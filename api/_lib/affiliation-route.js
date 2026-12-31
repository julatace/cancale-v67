// ═══════════════════════════════════════════════════════════════════════════
// `/api/compte?mode=affiliation` — LA ROUTE DE L'AFFILIATION (23 déc. 2026). Aucune fonction `api/` de plus (12).
// ═══════════════════════════════════════════════════════════════════════════
// SANS session (page publique, visiteur) :
//   GET  quoi=code&c=CODE        ⇒ à qui est ce code (parrain / créateur), le code canonique, le nom d'un créateur ;
//   POST action=clic {code}       ⇒ +1 au nombre du jour de ce code (rien d'autre) ;
//   POST action=candidature {…}   ⇒ une candidature « Devenir créateur VRM » (piège à robot, une par adresse et par jour).
// AVEC session (le compte connecté, jamais un identifiant du corps) :
//   POST action=attribution {utm, lien} ⇒ la source du compte, UNE fois, à l'inscription ;
//   GET  quoi=mes-codes            ⇒ ses codes choisis et si « Choisir mon code » lui est ouvert ;
//   POST action=code {code, canal} ⇒ choisir son code (parrain : si Julien l'a ouvert aux utilisateurs) ;
//   POST action=code {j, code, canal} ⇒ le créateur, par son lien privé (toujours ouvert).
// JULIEN (propriétaire) ou son DÉLÉGUÉ « Gestion du parrainage » — liste blanche `actionPermise`, chaque geste au journal :
//   GET  quoi=tableau&q=&tri=&sorte= · quoi=fiche&sorte=&id= · quoi=candidatures
//   GET  quoi=releve&mois=AAAA-MM (CSV) · quoi=delegues · quoi=journal (propriétaire seul)
//   POST action=creer-createur · pause · code-admin · candidature-accepter · candidature-refuser
//   POST action=taux-lien · delegue-inviter · delegue-revoquer · code-perso-utilisateurs (propriétaire seul)
// ═══════════════════════════════════════════════════════════════════════════
import {
  resoudreCode, choisirCode, codesDe, rangerAttribution, compterClic, roleDe, journaliser, donneesTableau, tableauDepuis, ficheDepuis,
  csvReleve, deposerCandidature, listeCandidatures, candidature, marquerCandidature, invitationDelegue, poserDelegue, lireDelegues, lireJournal,
  lireAttributions, actionPermise, _lireT, _ecrire, REGLEMENT_VERSION, ORIGINE, virementsDuMois, repartirPaye, csvVirements,
} from './affiliation.js';
import { ligneIban, beneficiaireDe, cleIban, dechiffrer } from './affiliation-iban.js';
import { RE_MOIS } from './partenaires-regle.js';
import { jourParis } from './limite-envoi.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const moisParisDe = (ms) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(new Date(ms)).slice(0, 7);
// L'IBAN d'un bénéficiaire : posé par LUI (jamais relu en entier par lui). Rend { http, corps }.
async function poserIban(beneficiaire, corps) {
  if (corps && corps.retirer === true) {
    const w = await _ecrire('PATCH', `affiliation_iban?beneficiaire=eq.${encodeURIComponent(beneficiaire)}`, { chiffre: null, pays: null, fin4: null, maj: new Date().toISOString() });
    return w.ok ? { http: 200, corps: { ok: true, iban: null } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  const d = ligneIban({ beneficiaire, iban: corps && corps.iban, titulaire: corps && corps.titulaire });
  if (!d.ligne) return { http: d.raison === 'ferme' ? 409 : 400, corps: { ok: false, raison: d.raison } };
  const w = await _ecrire('POST', 'affiliation_iban?on_conflict=beneficiaire', [d.ligne], 'resolution=merge-duplicates,return=minimal');
  if (!w.ok) return { http: /PGRST205|42P01/.test(w.texte) ? 409 : 503, corps: { ok: false, raison: /PGRST205|42P01/.test(w.texte) ? 'sans-072' : 'ecriture' } };
  return { http: 200, corps: { ok: true, iban: { masque: `${d.ligne.pays}•• •••• ${d.ligne.fin4}` } } };
}
async function ibanMasqueDe(beneficiaire) {
  const r = await _lireT(`affiliation_iban?beneficiaire=eq.${encodeURIComponent(beneficiaire)}&select=pays,fin4&limit=1`);
  if (!r.ok) return r.absent ? { ok: true, iban: null, installe: false, ouvert: false } : { ok: false };
  const x = r.lignes[0];
  return { ok: true, iban: x && x.fin4 ? { masque: `${x.pays}•• •••• ${x.fin4}` } : null, installe: true, ouvert: !!cleIban() };
}
export const CLE_CODE_PERSO = 'parrainage_code_perso';   // '1' ⇒ « Choisir mon code » ouvert aux utilisateurs

async function codePersoOuvert() {
  const r = await _lireT(`vrm_reglages?cle=eq.${CLE_CODE_PERSO}&select=valeur&limit=1`);
  return r.ok ? !!(r.lignes[0] && r.lignes[0].valeur === '1') : null;
}

// deps : { utilisateurDe, lireCorpsJson, repondre, proprio: () => id|null, actionAdmin, partenaireDuJeton, envoyerMailAdresse }
export async function routeAffiliation(req, res, deps) {
  const { repondre } = deps;
  res.setHeader('Cache-Control', 'no-store');
  const q = req.query || {};
  const m = req.method;
  // ── Public ─────────────────────────────────────────────────────────────────
  if (m === 'GET' && q.quoi === 'code') {
    const r = await resoudreCode(String(q.c || '').slice(0, 40));
    if (!r.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    return repondre(res, 200, r.inconnu ? { ok: true, inconnu: true } : { ok: true, sorte: r.sorte, code: r.code, lien: r.lien, nom: r.sorte === 'partenaire' ? r.nom : null });
  }
  // (26 déc., promesses n° 153) Les candidatures sont-elles ouvertes ? La page le demande AVANT qu'on remplisse le formulaire (avant :
  // tout rempli, puis « bientôt »). `ouvert` : la table répond ; false : pas encore installée ; pas su ⇒ 503 (la page laisse essayer).
  if (m === 'GET' && q.quoi === 'candidatures-ouvertes') {
    const r = await _lireT('affiliation_candidatures?select=id&limit=1');
    return r.ok || r.absent ? repondre(res, 200, { ok: true, ouvert: r.ok === true }) : repondre(res, 503, { ok: false, raison: 'pas-su' });
  }
  const corps = m === 'POST' ? await deps.lireCorpsJson(req).catch(() => null) : null;
  if (m === 'POST' && corps && corps.action === 'clic') { const r = await compterClic(String(corps.code || '').slice(0, 40)); return repondre(res, r.http, r.corps); }
  if (m === 'POST' && corps && corps.action === 'candidature') { const r = await deposerCandidature(corps); return repondre(res, r.http, r.corps); }
  if (m === 'POST' && corps && corps.action === 'code' && typeof corps.j === 'string' && corps.j.length <= 64) {
    // Le créateur choisit son code par SON lien privé (toujours ouvert).
    const lu = await deps.partenaireDuJeton(corps.j);
    if (!lu.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    if (!lu.p) return repondre(res, 404, { ok: false, raison: 'lien' });
    const r = await choisirCode({ cible: { sorte: 'partenaire', id: lu.p.id }, brut: corps.code, canal: corps.canal || null, par: 'lui' });
    return repondre(res, r.http, r.corps);
  }
  if (m === 'POST' && corps && corps.action === 'iban' && typeof corps.j === 'string' && corps.j.length <= 64) {
    const lu = await deps.partenaireDuJeton(corps.j);
    if (!lu.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    if (!lu.p) return repondre(res, 404, { ok: false, raison: 'lien' });
    const r = await poserIban(beneficiaireDe('partenaire', lu.p.id), corps);
    return repondre(res, r.http, r.corps);
  }
  if (m === 'GET' && q.quoi === 'iban-createur' && typeof q.j === 'string' && q.j.length <= 64) {
    const lu = await deps.partenaireDuJeton(q.j);
    if (!lu.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    if (!lu.p) return repondre(res, 404, { ok: false, raison: 'lien' });
    const r = await ibanMasqueDe(beneficiaireDe('partenaire', lu.p.id));
    return r.ok ? repondre(res, 200, r) : repondre(res, 503, { ok: false, raison: 'pas-su' });
  }
  // ── Avec session ───────────────────────────────────────────────────────────
  const u = await deps.utilisateurDe(req);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (m === 'POST' && corps && corps.action === 'attribution') { const r = await rangerAttribution(u, corps); return repondre(res, r.http, r.corps); }
  if (m === 'POST' && corps && corps.action === 'iban') { const r = await poserIban(beneficiaireDe('parrain', u.id), corps); return repondre(res, r.http, r.corps); }
  if (m === 'GET' && q.quoi === 'mon-iban') { const r = await ibanMasqueDe(beneficiaireDe('parrain', u.id)); return r.ok ? repondre(res, 200, r) : repondre(res, 503, { ok: false, raison: 'pas-su' }); }
  if (m === 'GET' && q.quoi === 'mes-codes') {
    const [codes, ouvert] = await Promise.all([codesDe({ sorte: 'parrain', id: u.id }), codePersoOuvert()]);
    return repondre(res, 200, { ok: true, codes, ouvert, liens: Array.isArray(codes) ? codes.map((c) => ({ code: c.code, lien: `${ORIGINE}/?p=${c.code}` })) : null });
  }
  if (m === 'POST' && corps && corps.action === 'code') {
    const ouvert = await codePersoOuvert();
    if (ouvert === null) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    const role = ouvert ? null : await roleDe(u, await deps.proprio());
    if (!ouvert && role !== 'proprietaire') return repondre(res, 403, { ok: false, raison: 'ferme' });
    const r = await choisirCode({ cible: { sorte: 'parrain', id: u.id }, brut: corps.code, canal: corps.canal || null, par: 'lui' });
    return repondre(res, r.http, r.corps);
  }
  // ── Julien ou son délégué ──────────────────────────────────────────────────
  const role = await roleDe(u, await deps.proprio());
  if (role === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su' });
  const action = m === 'GET' ? String(q.quoi || '') : String((corps && corps.action) || '');
  if (!role || !actionPermise(role, action)) return repondre(res, 403, { ok: false, raison: 'role' });
  const noter = (cible) => journaliser(u.id, role, action, cible);
  if (m === 'GET') {
    if (action === 'tableau' || action === 'fiche' || action === 'classement') {
      const d = await donneesTableau();
      if (action === 'fiche') {
        d.attributions = await lireAttributions();
        const f = ficheDepuis(d, { sorte: String(q.sorte || ''), id: String(q.id || '') });
        return f ? repondre(res, 200, { ok: true, role, fiche: f }) : repondre(res, 404, { ok: false, raison: 'inconnu' });
      }
      const t = tableauDepuis(d, { q: String(q.q || '').slice(0, 80), tri: String(q.tri || 'genere'), sorte: ['createur', 'parrain', 'interne'].includes(q.sorte) ? q.sorte : 'tous' });
      return repondre(res, 200, { ok: true, role, installe: d.installe, ...t });
    }
    if (action === 'candidatures') { const c = await listeCandidatures(); return c === null ? repondre(res, 503, { ok: false, raison: 'pas-su' }) : repondre(res, 200, { ok: true, candidatures: c }); }
    if (action === 'releve') {
      const mois = String(q.mois || '');
      if (!RE_MOIS.test(mois)) return repondre(res, 400, { ok: false, raison: 'mois' });
      const d = await donneesTableau();
      if (d.partenaires === null || d.commissions === null || d.pVersements === null) return repondre(res, 503, { ok: false, raison: 'pas-su' });
      const texte = csvReleve({ mois, partenaires: d.partenaires, commissions: d.commissions, versements: d.pVersements });
      await noter(mois);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="vrm-releve-createurs-${mois}.csv"`);
      res.status(200);
      return res.end(texte);
    }
    if (action === 'virements') {
      const v = await lireVirements(deps);
      if (!v) return repondre(res, 503, { ok: false, raison: 'pas-su' });
      const mois = moisParisDe(Date.now());
      if (q.csv === '1') {
        await noter(`csv:${mois}`);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="vrm-virements-${mois}.csv"`);
        res.status(200);
        return res.end(csvVirements(v, mois));
      }
      return repondre(res, 200, { ok: true, mois, ibanOuvert: !!cleIban(), ...v });
    }
    if (action === 'delegue-inviter' || action === 'journal') {
      const [dl, jr] = await Promise.all([lireDelegues(), lireJournal()]);
      return repondre(res, 200, { ok: true, delegues: dl, journal: jr });
    }
    return repondre(res, 400, { ok: false, raison: 'quoi' });
  }
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  if (action === 'iban-voir') {
    // L'IBAN en entier, pour « Copier », à la demande, pour Julien seul ; chaque lecture au journal.
    const b = String(corps.beneficiaire || '');
    if (!/^(pr|pt)-[0-9a-f-]{36}$/i.test(b)) return repondre(res, 400, { ok: false, raison: 'beneficiaire' });
    const cle = cleIban();
    if (!cle) return repondre(res, 409, { ok: false, raison: 'ferme' });
    const r = await _lireT(`affiliation_iban?beneficiaire=eq.${encodeURIComponent(b)}&select=chiffre&limit=1`);
    if (!r.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    const x = r.lignes[0] && r.lignes[0].chiffre ? dechiffrer(r.lignes[0].chiffre, cle) : null;
    let o = null; try { o = x ? JSON.parse(x) : null; } catch (_) { o = null; }
    if (!o) return repondre(res, 404, { ok: false, raison: 'aucun' });
    await noter(b);
    res.setHeader('Cache-Control', 'no-store, private');
    return repondre(res, 200, { ok: true, iban: o.iban, titulaire: o.titulaire });
  }
  if (action === 'virement-paye') {
    // « Payé » coché par Julien (il a fait le virement depuis SA banque) : noté, puis le bénéficiaire prévenu (sa langue).
    const v = await lireVirements(deps);
    if (!v) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    const l = v.aPayer.find((x) => x.sorte === corps.sorte && x.id === String(corps.id || ''));
    if (!l) return repondre(res, 409, { ok: false, raison: 'rien-a-payer' });
    if (Number(corps.centimes) !== l.centimes) return repondre(res, 409, { ok: false, raison: 'montant-change', centimes: l.centimes });
    const le = jourParis(Date.now());   // (31 déc.) le jour de PARIS : noté le 1er janvier à 0 h 30, c'est janvier, pas l'année d'avant
    let ok = true, compte = null;
    if (l.sorte === 'createur') {
      const p = (v._createurs || []).find((x) => String(x.id) === l.id);
      const moisP = (p && p.chiffres && p.chiffres.mois) || [];
      const parts = repartirPaye(moisP, l.centimes);
      if (!parts) return repondre(res, 409, { ok: false, raison: 'montant-change' });
      // (31 déc.) `dejaVerse` : ce qui était versé pour ce mois dans la liste QU'ON VIENT DE LIRE — deux « Payé » simultanés visent la
      // même ligne, la base garde la première (comme le versement d'un parrain).
      for (const x of parts) { const r = await deps.actionAdmin({ action: 'verse', id: l.id, mois: x.mois, centimes: x.centimes, le, dejaVerse: (moisP.find((m) => m.mois === x.mois) || {}).verseCentimes || 0 });
        if (r.http === 409 && r.corps && r.corps.raison === 'deja-verse') return repondre(res, 409, { ok: false, raison: 'deja-verse' });
        if (r.http !== 200) { ok = false; break; } }
      compte = p && p.acces_compte;
    } else {
      const r = await deps.noterVerseParrain({ parrain: l.id, centimes: l.centimes, le });
      ok = r.http === 200; compte = l.id;
    }
    if (!ok) return repondre(res, 503, { ok: false, raison: 'ecriture' });
    await noter(`${l.beneficiaire}:${l.centimes}`);
    const mail = compte ? await deps.envoyerMailCompte(compte, 'aff.releve.sujet', 'aff.releve.texte', { centimes: l.centimes, mois: moisParisDe(Date.now()), code: l.code || '' }).catch(() => false) : false;
    return repondre(res, 200, { ok: true, mailEnvoye: !!mail });
  }
  if (action === 'creer-createur') {
    const r = await deps.actionAdmin({ action: 'creer', nom: corps.nom, code: corps.code || '', contact: corps.contact || '', type: 'createur' });
    if (r.http === 200) await noter(r.corps && r.corps.code);
    return repondre(res, r.http, r.corps);
  }
  if (action === 'pause') {
    const r = await deps.actionAdmin({ action: 'pause', id: corps.id, pause: corps.pause === true });
    if (r.http === 200) await noter(corps.id);
    return repondre(res, r.http, r.corps);
  }
  if (action === 'taux-lien') {
    const r = await deps.actionAdmin({ action: 'taux-lien', id: corps.id, pourcentage: corps.pourcentage });
    if (r.http === 200) await noter(`${corps.id}:${corps.pourcentage}`);
    return repondre(res, r.http, r.corps);
  }
  if (action === 'code-admin') {
    const r = await choisirCode({ cible: { sorte: corps.sorte === 'parrain' ? 'parrain' : 'partenaire', id: String(corps.id || '') }, brut: corps.code, canal: corps.canal || null, par: role === 'proprietaire' ? 'admin' : 'delegue' });
    if (r.http === 200) await noter(r.corps.code);
    return repondre(res, r.http, r.corps);
  }
  if (action === 'candidature-accepter' || action === 'candidature-refuser') {
    const lu = await candidature(corps.id);
    if (!lu.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    if (!lu.c) return repondre(res, 404, { ok: false, raison: 'inconnu' });
    if (lu.c.etat !== 'nouvelle') return repondre(res, 409, { ok: false, raison: 'deja-traitee' });
    if (action === 'candidature-refuser') {
      if (!(await marquerCandidature(lu.c.id, 'refusee', u.id))) return repondre(res, 503, { ok: false, raison: 'ecriture' });
      await deps.envoyerMailAdresse(lu.c.email, lu.c.langue, 'aff.candNon.sujet', 'aff.candNon.texte', { nom: lu.c.nom }).catch(() => false);
      await noter(lu.c.id);
      return repondre(res, 200, { ok: true, etat: 'refusee' });
    }
    // Accepter = le lien créateur (accès gratuit conditionnel, le mécanisme existant) + l'e-mail avec SON lien privé.
    const r = await deps.actionAdmin({ action: 'creer', nom: lu.c.nom, code: corps.code || '', contact: lu.c.email, type: 'createur' });
    if (r.http !== 200) return repondre(res, r.http, r.corps);
    await marquerCandidature(lu.c.id, 'acceptee', u.id, r.corps.id || null);
    const envoye = await deps.envoyerMailAdresse(lu.c.email, lu.c.langue, 'aff.candOk.sujet', 'aff.candOk.texte', { nom: lu.c.nom, lien: r.corps.lien, lienPrive: r.corps.lienPrive }).catch(() => false);
    await noter(lu.c.id);
    // Le lien privé est rendu à l'écran aussi (si l'e-mail n'est pas parti, Julien le transmet).
    return repondre(res, 200, { ok: true, etat: 'acceptee', code: r.corps.code, lien: r.corps.lien, lienPrive: r.corps.lienPrive, mailEnvoye: !!envoye });
  }
  if (action === 'delegue-inviter') {
    const i = await invitationDelegue(corps.email);
    if (!i.ok) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    if (!i.owner) return repondre(res, 404, { ok: false, raison: 'compte-inconnu' });
    if (!(await poserDelegue(i.owner))) return repondre(res, 503, { ok: false, raison: 'ecriture' });
    await noter(i.owner);
    return repondre(res, 200, { ok: true, owner: i.owner });
  }
  if (action === 'delegue-revoquer') {
    if (!UUID.test(String(corps.owner || ''))) return repondre(res, 400, { ok: false, raison: 'owner' });
    if (!(await poserDelegue(String(corps.owner), true))) return repondre(res, 503, { ok: false, raison: 'ecriture' });
    await noter(corps.owner);
    return repondre(res, 200, { ok: true });
  }
  if (action === 'code-perso-utilisateurs') {
    const v = corps.valeur === '1' ? '1' : '0';
    const w = await _ecrire('POST', 'vrm_reglages?on_conflict=cle', [{ cle: CLE_CODE_PERSO, valeur: v }], 'resolution=merge-duplicates,return=minimal');
    if (!w.ok) return repondre(res, 503, { ok: false, raison: 'ecriture' });
    await noter(v);
    return repondre(res, 200, { ok: true, ouvert: v === '1' });
  }
  return repondre(res, 400, { ok: false, raison: 'action' });
}
async function lireVirements(deps) {
  const [la, lv, ib] = await Promise.all([deps.listeAdmin(), deps.listeAVerser(), _lireT('affiliation_iban?beneficiaire=not.is.null&chiffre=not.is.null&select=beneficiaire,pays,fin4&limit=10000')]);
  if (!la || la.http !== 200 || !lv || lv.http !== 200 || (!ib.ok && !ib.absent)) return null;
  const createurs = la.corps.installe === false ? [] : (la.corps.partenaires || []);
  const parrains = lv.corps.installe === false ? [] : (lv.corps.parrains || []);
  const ibans = new Map(ib.ok ? ib.lignes.map((x) => [String(x.beneficiaire), x]) : []);
  // (31 déc.) Le seuil RÉGLÉ dans l'Administration (celui du virement automatique), pas le défaut.
  const seuil = la.corps.seuilCentimes;
  const v = virementsDuMois({ createurs, parrains, ibans, mois: moisParisDe(Date.now()), ...(Number.isInteger(seuil) && seuil > 0 ? { seuilCentimes: seuil } : {}) });
  Object.defineProperty(v, '_createurs', { value: createurs, enumerable: false });
  return v;
}
export { REGLEMENT_VERSION };
