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
  lireAttributions, actionPermise, _lireT, _ecrire, REGLEMENT_VERSION, ORIGINE,
} from './affiliation.js';
import { RE_MOIS } from './partenaires-regle.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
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
  // ── Avec session ───────────────────────────────────────────────────────────
  const u = await deps.utilisateurDe(req);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (m === 'POST' && corps && corps.action === 'attribution') { const r = await rangerAttribution(u, corps); return repondre(res, r.http, r.corps); }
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
    if (action === 'delegue-inviter' || action === 'journal') {
      const [dl, jr] = await Promise.all([lireDelegues(), lireJournal()]);
      return repondre(res, 200, { ok: true, delegues: dl, journal: jr });
    }
    return repondre(res, 400, { ok: false, raison: 'quoi' });
  }
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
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
export { REGLEMENT_VERSION };
