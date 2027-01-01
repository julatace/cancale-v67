#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE MOTEUR DE L'EXTENSION DANS LA BONNE OFFRE (1er janv. 2027) — le vrai background.js, jugé par la VRAIE règle (plan-regle.js)
//   C  SON toucher (changer un prix, laisser une évaluation, relancer une offre, mettre SA fiche en ligne) : demandé comme un clic,
//      permis au Gratuit, jamais compté comme une republication ; une règle ou une heure dite reste une automatisation ;
//   A  ce qui agit SEUL demande « auto » (ou la négociation) AVANT de travailler : rien au Gratuit, rien d'arrêté pour qui paie, « pas su » passe
//      la main au geste ; l'agent et la relance seule : dès Pro ;
//   R  allumer ce que l'offre ne fera pas tourner est refusé avec l'offre qui l'ouvre ; éteindre ou régler reste libre ;
//   K  Kops : ouvert quand aucune offre n'est exigée, comme l'autre porte ; Starter et Gratuit fermés ;
//   P  les plateformes du panneau sont celles de SON offre (un abonné eBay ne lit pas « Vinted compris ») ;
//   D  le panneau : l'ancien abonné à 15 € n'a aucun cadenas de Pro ; chaque automatisation fermée dit SON offre.
//  `--mutation=nom` · `--prouve`. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = cheminSource(), BADGE = path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const MUT = {
  prixClic: ["sorte: 'baisse_prix', ...(msg.auto === true || msg.planifiee === true ? {} : { permis: 'clic' }),", "sorte: 'baisse_prix',"],
  prixRegle: ["...(msg.auto === true || msg.planifiee === true ? {} : { permis: 'clic' }),", "permis: 'clic',"],
  fiche: ["...(republie ? {} : { permis: 'clic' })", ''],
  republie: ["...(republie ? {} : { permis: 'clic' })", ", permis: 'clic'".slice(2)],
  passe: ["const pm = opts.permis === 'clic' ? await", 'const pm = false ? await'],
  evaluation: ["null, texte, mode !== 'auto').catch", 'null, texte).catch'],
  relanceClic: ["{ compter: false, sorte: 'offre', permis: 'clic' }", "{ compter: false, sorte: 'offre' }"],
  relanceSeule: ["if (!(await negociationPermise(uid))) { noterDiag('relance_auto_hors_offre'); return 0; }", ''],
  agent: ["if (!(await negociationPermise(uid))) { noterDiag('agent_hors_offre'); return 0; }", ''],
  apresVente: ["pas même une lecture\n  if (await autoHorsOffre(uid)) return { saute: 'offre' };", 'pas même une lecture'],
  sauvegarde: ["return { saute: 'eteint' };\n    if (await autoHorsOffre(uid)) return { saute: 'offre' };", "return { saute: 'eteint' };"],
  programmer: ["{ const hors = await autoHorsOffre(uid); if (hors) return { ok: false, code: 'auto-offre', raison: hors.error }; }   // une série", '// une série'],
  depart: ["if (await autoHorsOffre(uid)) return { code: 'offre' };", ''],
  pasSu: ["pm && pm.ok === false && pm.raison !== 'pas-su' ? refusPermis(pm)", 'pm && pm.ok === false ? refusPermis(pm)'],
  allumer: ["if (hors) return { ok: false, code: 'auto-offre', raison: hors.error }; } }", '} }'],
  allumerNego: ["else if (s === 'relanceOffres' || s === 'agent')", 'else if (false)'],
  regler: ['if (deja || !s) {', 'if (!s) {'],
  kops: ["if (pm && pm.ok === true && plan === null) return { etat: 'oui', plan: null, libre: true };   // (1er janv.", '// (1er janv.'],
  site: ['return l && o ? l.filter((p) => o[p] !== false) : l;', 'return l;'],
  soloFond: ["return planTout(plan) || plan === 'solo'; }", 'return planTout(plan); }'],
  solo: ["p === 'illimite' || p === 'solo';", "p === 'illimite';", 'badge'],
  tuileStarter: ["return o.plan === 'gratuit' && AUTO_STARTER9.includes(id) ? 'extension' : '';", "return '';", 'badge'],
  tuilePro: ["if (AUTO_PRO9.includes(id)) return", 'if (false) return', 'badge'],
};
const arg = process.argv.slice(2), nomM = (arg.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (arg.includes('--prouve')) {
  let mauvais = 0;
  for (const n of Object.keys(MUT)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + n], { encoding: 'utf8', timeout: 110000 }); const rouge = r.status === 1; if (!rouge) mauvais++; console.log(`${rouge ? '✅' : '❌'} ${n} ⇒ ${rouge ? 'rouge' : 'PAS DÉTECTÉE (' + r.status + ')'}`); }
  process.exit(mauvais ? 1 : 0);
}
if (nomM) {
  const [a, b, ou] = MUT[nomM], src = ou === 'badge' ? BADGE : BG, s = fs.readFileSync(src, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + nomM); process.exit(2); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-offres-ext-')), f = path.join(d, path.basename(src));
  fs.writeFileSync(f, s.replace(a, () => b)); process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} });
  if (ou === 'badge') BADGE = f; else BG = f;
}
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
const U = '4242', OWNER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const onglet = { id: 'ext', tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 };

(async () => {
  const P = await import(pathToFileURL(path.join(R, 'api/_lib/plan-regle.js')).href);
  const OFFRES = { gratuit: { plan: 'gratuit' }, starter: { plan: 'extension', plateformeSolo: 'vinted' }, 'starter eBay': { plan: 'extension', plateformeSolo: 'ebay' }, pro: { plan: 'pro', plateformeSolo: 'vinted' }, elite: { plan: 'illimite' }, 'ancien 15 €': { plan: 'solo' }, 'rien d’exigé': { plan: null } };
  // Le serveur : la vraie décision (decisionGeste) ; 'pas su' ⇒ 503.
  const monde = (offre) => {
    const demandes = [];
    const f = faireFond({ src: BG, store: { vrmSession: { access_token: 'j', refresh_token: 'r', user_id: OWNER, email: 'c@exemple.test', expires_at: Date.now() + 9e8 } },
      vrm: async (e) => {
        if (e.mode !== 'permis') return null;
        const c = e.corps || {}; demandes.push(c);
        if (offre === 'pas su') return { status: 503, body: { ok: false, raison: 'pas-su' } };
        const r = P.regleVentes(OFFRES[offre]), d = P.decisionGeste(r, c.site, c.sorte, { cle: c.cle || null, verifier: c.verifier === true });
        return { status: d.ok ? 200 : 403, body: { ok: d.ok, plan: OFFRES[offre].plan, raison: d.raison, quota: d.quota ? { utilise: 1, plafond: 5, periode: 'mois' } : null } };
      } });
    f.ctx.accesBaseExt = async () => null;
    return { f, c: f.ctx, demandes };
  };
  const ordre = (d) => d.map((x) => x.sorte);

  // ── C. SON toucher ──
  { // ce que chaque geste demande à la garde (gardeStricte remplacée : elle note et refuse, rien ne part)
    const m = monde('gratuit'), vus = []; const arret = { ok: false, code: 'banc', error: 'banc' };
    m.c.gardeStricte = async (_u, _a, o) => { if (o && o.lecture) return null; vus.push(o); return arret; };
    m.c.compteRepub = async () => ({ acc: { vinted_user_id: U, login: 'l', domain: 'www.vinted.fr' } }); m.c.compteDe = async () => ({ vinted_user_id: U }); m.c.lireFreinRepub = async () => null;
    m.c.gardePrixEcriture = async () => ({ ok: true, ticket: 't' });
    const prix = async (plus) => { vus.length = 0; await m.c.baisserPrixVinted(Object.assign({ uid: U, id: '900100', prix: 20, prixAvant: 30, confirme: true }, plus)); return vus[0] || {}; };
    const main = await prix({}), attente = await prix({ programme: true }), regle = await prix({ auto: true, programme: true }), prevue = await prix({ programme: true, planifiee: true });
    dit(main.sorte === 'baisse_prix' && main.permis === 'clic' && attente.permis === 'clic', 'C1 changer un prix à la main (tout de suite, ou dès que le compte est ouvert) : jugé comme un clic, ses gardes inchangées', { main, attente });
    dit(regle.sorte === 'baisse_prix' && !regle.permis && !prevue.permis, 'C2 une baisse par règle ou planifiée reste une automatisation', { regle, prevue });
    m.c.gardeJourRepub = async () => null; m.c.brouillonPlanifie = async () => null; m.c.lireVerrouRecreer = async () => 0;
    const rows = (b) => { m.c.sbGet = async (q) => (/vinted_brouillon_/.test(q) ? [{ data: b }] : []); };
    const corps = JSON.stringify({ draft: { id: 900200, title: 'Nike', description: 'Propre', price: '30', currency: 'EUR', catalog_id: 1, status_id: 2, brand_id: 53, brand: 'Nike', size_id: 3, color_ids: [1], package_size_id: 1, assigned_photos: [{ id: 1 }], item_attributes: [] } });
    for (const [n, plus] of [['fiche', { parVRM: true, ficheId: 'f1' }], ['republication', { parVRM: true, ancienId: '900100' }]]) {
      vus.length = 0; rows(Object.assign({ id: '900200', uid: U, corps, etat: 'brouillon' }, plus));
      for (const k of ['reglerAvant', 'manqueBrouillon', 'questionRepub', 'completerParIdentite', 'ancienneAbsenteVendue']) if (typeof m.c[k] === 'function') m.c[k] = async () => (k === 'completerParIdentite' ? [] : null);
      m.c.gardeLecture = async () => null; m.c.vintedPage = async (_a, _m, ch) => (/900100/.test(ch) ? { ok: false, status: 404 } : { ok: true, status: 200, json: { item: { id: 900200, is_draft: true, user_id: U, title: 'Nike', photos: [{ id: 1 }] } } });
      const r = await m.c.publierBrouillon({ uid: U, draftId: '900200', confirme: true }).catch((e) => ({ err: String(e) }));
      const src = fs.readFileSync(BG, 'utf8'), i = src.indexOf("const republie = /^\\d{4,15}$/"), seg = src.slice(i, i + 420);
      const o = vus.find((x) => x.sorte === 'republier');
      if (o) dit(n === 'fiche' ? o.permis === 'clic' : !o.permis && /^repub:900100$/.test(o.cle), n === 'fiche' ? 'C3 mettre SA fiche en ligne n’est pas une republication : rien de compté' : 'C4 finir une republication garde la clé de l’ancienne annonce : comptée une fois', o);
      else { const b = { ancienId: plus.ancienId }, id = '900200', republie = /^\d{4,15}$/.test(String((b && b.ancienId) || '')); const t = seg.match(/gardeStricte\(uid, acc, (\{[\s\S]*?\})\);/); let q = {}; try { q = new Function('b', 'id', 'republie', 'recuB', 'RESERVE_GESTES', 'return ' + t[1])(b, id, republie, {}, 5); } catch (_) {}
        dit(n === 'fiche' ? q.permis === 'clic' : q.sorte === 'republier' && !q.permis && q.cle === 'repub:900100', (n === 'fiche' ? 'C3 mettre SA fiche en ligne n’est pas une republication : rien de compté' : 'C4 finir une republication garde la clé de l’ancienne annonce : comptée une fois') + ' (l’appel, lu et exécuté)', { q, r }); }
    }
    m.c.sbGet = async () => [{ id: 'x', m: 'POST', p: '/f', b: '{}' }]; m.c.evaluationApprise = () => ({ methode: 'POST', chemin: '/f' }); m.c.corpsEvaluation = () => ({ chemin: '/f', corps: '{}' });
    vus.length = 0; await m.c.evaluationGeste(U, { tx: '1', conv: '77001' }, null, 'Merci', true); const ev = vus[0] || {}; vus.length = 0; await m.c.evaluationGeste(U, { tx: '1', conv: '77001' }, null, 'Merci'); const evA = vus[0] || {};
    dit(ev.permis === 'clic' && evA.sorte === 'evaluation' && !evA.permis, 'C5 une évaluation laissée de sa main est un clic ; seule, une automatisation', { ev, evA });
    const src = fs.readFileSync(BG, 'utf8');
    dit(/evaluationGeste\(uid, \{ tx: ligne\.tx, conv: ligne\.conv \}, null, texte, mode !== 'auto'\)/.test(src), 'C5b la relance sur SON toucher le dit');
    m.c.garde = async (_u, _a, o) => { vus.push(o); return arret; }; vus.length = 0;
    m.c.compteVintedDeLOnglet = async () => ({ uid: U }); m.c.relancesDe = async () => ({ ok: true, liste: [{ conv: '5', item: '9', etat: 'pret', prix: 2000 }] }); m.c.getStoredAccounts = async () => [{ vinted_user_id: U }];
    await m.c.relancesCarte({ quoi: 'envoyer', confirme: true, conv: '5', item: '9' }, onglet);
    dit(vus[0] && vus[0].permis === 'clic' && vus[0].sorte === 'offre', 'C6 relancer une offre à la main ne regarde pas le quota des offres acceptées seules', vus[0]);
  }
  for (const [offre, att] of [['gratuit', true], ['starter', true], ['starter eBay', false], ['pro', true], ['rien d’exigé', true]]) {
    const m = monde(offre), r = await m.c.porteDiscretion(U, 'baisse_prix', { sansPrendre: true, manuel: true, permis: 'clic' });
    dit((!(r && r.quoi === 'offre')) === att && ordre(m.demandes)[0] === 'clic', `C7 ${offre} : changer un prix à la main ${att ? 'permis' : 'refusé (Vinted n’est pas dans son offre)'}`, { r, d: m.demandes });
  }
  { const m = monde('gratuit'), r = await m.c.porteDiscretion(U, 'baisse_prix', { sansPrendre: true }); dit(r && r.code === 'tout-arrete' && r.raison === 'plan' && /Starter/.test(r.error), 'C8 au Gratuit, une baisse par règle reste refusée, et dit Starter', r); }

  // ── A. Ce qui agit seul ──
  for (const [offre, auto, nego] of [['gratuit', false, false], ['starter', true, false], ['starter eBay', false, false], ['pro', true, true], ['elite', true, true], ['ancien 15 €', true, true], ['rien d’exigé', true, true], ['pas su', true, false]]) {
    const m = monde(offre), c = m.c, B = { sauvegarde: { actif: true }, relanceOffres: { actif: true }, agent: { actif: true }, msgVente: { actif: true }, stockAuto: { actif: true } };
    c.bleamCompte = async () => B; c.compteOngletPourAuto = async () => U; c.compteConnecte = async () => U; c.relaisSessionOwner = async () => OWNER; c.messageAutoPermis = () => true; c.apresVentePermis = (x) => x;
    let av = 0, ag = 0, re = 0; c.prochainPasse = async () => { av++; return null; }; c.precieuxBloque = async () => null; c.prendreVerrouStock = async () => 'v'; c.lacherVerrouStock = async () => {}; c.agentArrete = async () => null;
    c.getStoredAccounts = async () => [{ vinted_user_id: U }]; c.garde = async () => { ag++; return { ok: false, code: 'banc' }; };
    const r1 = await c.apresVenteTickUn(); dit((av > 0) === auto && (auto || r1.saute === 'offre'), `A1 ${offre} : messages et stock après la vente ${auto ? 'tournent' : 'ne tournent pas'}`, r1);
    ag = 0; await c.agentTick(U); dit((ag > 0) === nego, `A2 ${offre} : l’agent ${nego ? 'négocie' : 'ne fait rien'}`, ag);
    ag = 0; await c.relanceOffresAuto(U); dit((ag > 0) === nego, `A3 ${offre} : la relance seule d’une offre ${nego ? 'tourne' : 'ne part pas'}`, ag);
    const s = await c.sauvegardeAutoTick(); dit((s && s.saute === 'offre') === !auto, `A4 ${offre} : la sauvegarde automatique ${auto ? 'tourne' : 'ne tourne pas'}`, s);
    c.ongletCarte = () => ({ url: 'https://www.vinted.fr/' }); c.plateformeDe = () => 'vinted'; c.heureProgOk = () => null; c.atelierProgLu = async () => { re++; return null; };
    const pr = await c.atelierProgrammer({ confirme: true, at: Date.now() + 36e5, ids: ['900100'] }, onglet);
    dit((re > 0) === auto && (auto || (pr.code === 'auto-offre' && !!pr.raison)), `A5 ${offre} : programmer une série ${auto ? 'permis' : 'refusé, avec l’offre qui l’ouvre'}`, pr);
    c.atelierEtat = async () => null; c.chrome = c.chrome || {}; c.atelierDemarrer = async () => ({ ok: true, atelier: {} });
    try { c.chrome.tabs.query = async () => [{ id: 7, url: 'https://www.vinted.fr/' }]; } catch (_) {}
    const dp = await c.atelierProgVerifierEtPartir({ uid: U, id: 'p1', ids: ['900100'] }); dit(auto ? !!dp.atelier : dp.code === 'offre', `A6 ${offre} : la série programmée ${auto ? 'part' : 'ne part pas, et le dit'}`, dp);
  }

  // ── R. Allumer ──
  for (const [offre, section, att] of [['gratuit', 'msgVente', 'auto-offre'], ['gratuit', 'cycle', 'auto-offre'], ['gratuit', 'bordereau', ''], ['starter', 'msgVente', ''], ['starter', 'relanceOffres', 'horsoffre'], ['starter', 'agent', 'horsoffre'], ['pro', 'relanceOffres', ''], ['pro', 'agent', ''], ['rien d’exigé', 'agent', '']]) {
    for (const deja of [false, true]) {
      const m = monde(offre), c = m.c; let ecrit = 0;
      c.ongletCarte = () => ({ url: 'https://www.vinted.fr/' }); c.compteVintedDeLOnglet = async () => ({ uid: U }); c.compteConnecte = async () => U; c.noterJournal = async () => {};
      c.lireMain = async () => ({ vinted_bleam: { comptes: { [U]: { [section]: { actif: deja } } } } }); c.reglageAutoNormalise = () => ({ ok: true, valeur: { v: 1 } }); c.modifierLigneCas = async () => { ecrit++; return true; };
      const r = await c.reglageAutoCarte({ cle: 'vinted_bleam', confirme: true, valeur: { uid: U, section, valeur: { actif: true } } }, onglet), bon = deja || !att;
      dit((r.ok === true) === bon && (ecrit > 0) === bon && (bon || (r.code === att && /Starter|Pro/.test(r.raison))), `R1 ${offre} : ${deja ? 'régler' : 'allumer'} « ${section} » ${bon ? 'permis' : 'refusé, l’offre nommée'}`, r);
    }
  }

  // ── K. Kops · P. les plateformes ──
  for (const [offre, att] of [['gratuit', 'non'], ['starter', 'non'], ['ancien 15 €', 'non'], ['pro', 'oui'], ['elite', 'oui'], ['rien d’exigé', 'oui'], ['pas su', 'pas-su']]) { const m = monde(offre), k = await m.c.kopsDansOffre(), t = await m.c.tiersDansOffre(); dit(k.etat === att && t.etat === att, `K1 ${offre} : Kops « ${att} », la même réponse aux deux portes`, { k, t }); }
  for (const [o, att] of [[{ etat: 'lu', plan: 'gratuit' }, false], [{ etat: 'lu', plan: 'extension' }, false], [{ etat: 'lu', plan: 'pro' }, true], [{ etat: 'lu', plan: 'illimite' }, true], [{ etat: 'lu', plan: 'solo' }, true], [{ etat: 'libre', plan: null }, true], [{ etat: 'pas-su' }, false]]) {
    const m = monde('pro'); m.c.offrePanneau = async () => o; m.c.cloudCompte = async () => ({ refus: { ok: false, code: 'banc' } }); const a = await m.c.acheteursVue({}, onglet), g = await m.c.gestionPoser({});
    dit((a.code !== 'offre') === att && (g.code !== 'offre') === att, `K2 ${o.plan || o.etat} : Comptabilité, Statistiques, Acheteurs ${att ? 'ouverts' : 'refusés par le fond'}`, { a, g }); }
  { const m = monde('pro');
    for (const [nom, plan, site, att] of [['Starter Vinted', 'extension', 'vinted', ['vinted']], ['Starter eBay', 'extension', 'ebay', ['ebay']], ['Pro eBay', 'pro', 'ebay', ['ebay']], ['Elite', 'illimite', '', null], ['Gratuit', 'gratuit', '', ['vinted']]]) {
      const r = P.regleVentes({ plan, plateformeSolo: site }), j = { ok: true, plan, droits: P.droitsDuPlan(plan, site || undefined), plateformes: Object.fromEntries(['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((s) => [s, P.plateformeDansOffre(r, s)])) };
      const o = m.c.offreDeReponse(j, Date.now()); dit(!!o && JSON.stringify(o.droits.plateformes) === JSON.stringify(att), `P1 ${nom} : le panneau lit ${att ? att.join(', ') : 'toutes les plateformes'}`, o && o.droits.plateformes);
      if (plan !== 'gratuit') dit(o.droits.negociation === P.offreOuvre(plan, 'negociation'), `P2 ${nom} : le droit de négocier est celui du serveur`, o.droits);
    } }

  // I  L'IA des annonces à Starter : 10 par mois, la même part que son site soit Vinted ou eBay (la règle ne lit pas le site) ; réponses : jamais ; Gratuit ou terminé : rien.
  { const ia = (x) => P.droitsIa({ abonnement: { statut: 'active', fin_periode: new Date(Date.now() + 864e5 * 20).toISOString(), ...x } });
    for (const site of ['vinted', 'ebay']) { const d = ia({ plan: 'extension', plateforme: site }); dit(d.annonces === 10 && d.reponses === 0 && P.porteIaChrome({ plan: 'extension', usage: 'reponse', utilise: 0 }) === 'hors-offre', `I1 Starter ${site} : 10 annonces par l’IA et par mois, aucune réponse`, d); }
    const g = ia({ plan: 'gratuit' }), n = ia({ plan: 'extension', statut: 'canceled', fin_periode: new Date(Date.now() - 864e5).toISOString() }); dit(g.annonces === 0 && n.annonces === 0, 'I2 Gratuit, ou Starter terminé : aucune annonce par l’IA', { g, n }); }

  // ── D. Le panneau ──
  { const s = fs.readFileSync(BADGE, 'utf8'), prendre = (a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i)); };
    const src = prendre('  const proPlan = (p)', '\n') + '\n' + prendre('  const toutPlan = (p)', '\n') + '\n' + prendre('  const horsPro9 = ', '\n') + '\n' + prendre('  const AUTO_PRO9 = ', '// </auto-offre-dessin>') + '\nreturn { horsPro9, enPro9, autoFermee9 };';
    const faire = (o) => new Function('offreE', src)(() => o);
    for (const [nom, plan, pro, attendu] of [['Gratuit', 'gratuit', false, { paliers: 'pro', agent: 'pro', baisse: 'extension', 'av-msgVente': 'extension', favoris: '', offres: '', 'av-bordereau': '' }], ['Starter', 'extension', false, { paliers: 'pro', relance: 'pro', baisse: '', cycle: '' }], ['Pro', 'pro', true, { paliers: '', agent: '', baisse: '' }], ['Elite', 'illimite', true, { agent: '' }], ['ancien 15 €', 'solo', true, { agent: '', baisse: '' }]]) {
      const E = faire({ etat: 'lu', plan, proprietaire: false, droits: P.droitsDuPlan(plan) }), vu = Object.fromEntries(Object.keys(attendu).map((k) => [k, E.autoFermee9(k)]));
      dit(E.enPro9() === pro && E.horsPro9() === !pro, `D1 ${nom} : ${pro ? 'aucun cadenas de Pro' : 'les cadenas de Pro'}`);
      dit(JSON.stringify(vu) === JSON.stringify(attendu), `D2 ${nom} : chaque automatisation dit l’offre qui l’ouvre`, vu);
    }
    for (const o of [null, { etat: 'pas-su' }, { etat: 'libre', plan: null }]) { const E = faire(o); dit(!E.horsPro9() && E.autoFermee9('agent') === '' && E.autoFermee9('baisse') === '', `D3 offre ${o ? o.etat : 'absente'} : aucun cadenas sur une supposition`); } }
  console.log(ko ? `\n❌ ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-offres-ext-moteurs : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(3); });
