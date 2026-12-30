// ════════════════════════════════════════════════════════════════════════════
//  « OFFRES ACCEPTÉES SEULES » — UN écran, un interrupteur par site (4 déc. 2026, chantier F1)
//        node scripts/audit-offres-un-ecran.cjs [--prouve]
//
//  On EXÉCUTE la règle de l'écran (src/offres/offresUnEcran.js) et on enchaîne ce qu'elle écrit sur la VRAIE décision
//  du moteur Leboncoin / Vestiaire (`oasDecision`, src/offresAutoSites.js) et sur le VRAI réglage eBay (`reglagesCompte`) :
//   U1 tout ÉTEINT par défaut (Vinted, chaque compte Leboncoin / Vestiaire, chaque compte eBay)
//   U2 allumer exige SA confirmation ; éteindre ne demande rien
//   U3 Vinted ⇒ `vinted_offres_auto` ; Leboncoin / Vestiaire ⇒ `vrm_offres_auto_sites` du SEUL compte touché, « au prix mini »
//   U4 eBay ⇒ le moteur `seuil` du compte, confirmation portée jusqu'à la route
//   U5 un état pas lu (null) ou en cours ne se bascule jamais ; un compte Vestiaire non identifié non plus
//   U6 bout à bout : allumé par l'écran ⇒ une offre ≥ prix mini est acceptée, sous le prix mini ou sans prix mini ⇒ rien
//   U7 l'écran est monté : Réglages › Ventes et colis, clé synchronisée, capacité 5.535.0, quoi de neuf
//  Données inventées (dépôt public). `--prouve` : chaque mutation de la règle ⇒ au moins un rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = process.env.RACINE_OAS || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 500) : '')); } };

(async () => {
  let E, O, A;
  try {
    E = await import('file://' + path.join(RACINE, 'src', 'offres', 'offresUnEcran.js'));
    O = await import('file://' + path.join(RACINE, 'src', 'offresAutoSites.js'));
    A = await import('file://' + path.join(RACINE, 'src', 'ebay', 'automatismes.js'));
  } catch (e) { dit(false, 'chargement de la règle de l’écran', e && e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }
  const LBC = [{ id: 'lbc-account:7a1', nom: 'CompteA' }, { id: 'lbc-account:7b2', nom: '' }];
  const VC = [{ id: '4410', nom: '' }, { id: '__sans_compte__', nonIdentifie: true }];
  const EB = [{ ref: 'principal', principal: true, nom: 'banc_eb' }, { ref: 'aaaaaaaaaaaaaaa1', nom: '' }];
  const lignes = (o = {}) => E.lignesOffresAuto(Object.assign({ vinted: false, oas: {}, comptesLbc: LBC, comptesVc: VC, comptesEbay: EB, ebay: { principal: {}, aaaaaaaaaaaaaaa1: {} } }, o));
  const L0 = lignes();
  dit(L0.length === 7 && L0.every((l) => l.actif === false), 'U1 défaut : 7 interrupteurs (Vinted, 2 Leboncoin, 2 Vestiaire, 2 eBay), tous ÉTEINTS', JSON.stringify(L0.map((l) => [l.site, l.cle, l.actif])));
  const lbc = L0.find((l) => l.cle === 'lbc:7a1'), vc = L0.find((l) => l.cle === 'vc:4410'), vin = L0[0], eb = L0.find((l) => l.cle === 'ebay:aaaaaaaaaaaaaaa1');
  dit(!!lbc && !!vc && !!eb, 'U1b chaque compte a SA clé (lbc:{id}, vc:{id}, ebay:{ref})', JSON.stringify(L0.map((l) => l.cle)));
  dit(E.gesteOffresAuto(vin, true, {}).refus === 'confirmer' && E.gesteOffresAuto(lbc, true, { oas: {} }).refus === 'confirmer' && E.gesteOffresAuto(eb, true, {}).refus === 'confirmer', 'U2 allumer SANS sa confirmation ⇒ refusé, rien à écrire (Vinted, Leboncoin, eBay)');
  const gv = E.gesteOffresAuto(vin, true, { confirme: true });
  dit(gv.cle === 'vinted_offres_auto' && gv.valeur === true, 'U3 Vinted confirmé ⇒ vinted_offres_auto = true', JSON.stringify(gv));
  const gl = E.gesteOffresAuto(lbc, true, { oas: {}, confirme: true });
  const C = gl.valeur && gl.valeur.comptes || {};
  dit(gl.cle === 'vrm_offres_auto_sites' && C['lbc:7a1'] && C['lbc:7a1'].accepter.actif === true && C['lbc:7a1'].accepter.pct === 100 && !C['lbc:7b2'] && !C['vc:4410'], 'U3b Leboncoin ⇒ SEUL le compte touché est allumé, « au prix mini » (pct 100)', JSON.stringify(gl));
  const L1 = lignes({ oas: gl.valeur, vinted: true });
  dit(L1.find((l) => l.cle === 'lbc:7a1').actif === true && L1.find((l) => l.cle === 'lbc:7b2').actif === false && L1[0].actif === true, 'U3c l’écran relit ce qu’il a écrit : Leboncoin A allumé, B éteint, Vinted allumé');
  const go = E.gesteOffresAuto(L1.find((l) => l.cle === 'lbc:7a1'), false, { oas: gl.valeur });
  dit(go.cle === 'vrm_offres_auto_sites' && go.valeur.comptes['lbc:7a1'].accepter.actif === false, 'U2b éteindre ne demande rien', JSON.stringify(go));
  const gve = E.gesteOffresAuto(vc, true, { oas: gl.valeur, confirme: true });
  dit(gve.valeur && gve.valeur.comptes['vc:4410'].accepter.actif === true && gve.valeur.comptes['lbc:7a1'].accepter.actif === true, 'U3d Vestiaire allumé à côté, Leboncoin gardé', JSON.stringify(gve));
  const ge = E.gesteOffresAuto(eb, true, { confirme: true });
  dit(ge.ebay && ge.ebay.compte === 'aaaaaaaaaaaaaaa1' && ge.ebay.confirme === true && A.reglagesCompte(A.avecReglages({}, ge.ebay.reglages)).seuil.actif === true && A.allumes({}, A.avecReglages({}, ge.ebay.reglages)).includes('seuil'), 'U4 eBay ⇒ le moteur `seuil` de CE compte, confirmation portée (la route l’exige : `allumes` le voit)', JSON.stringify(ge));
  dit(A.reglagesCompte({}).seuil.actif === false && A.unAllume({}) === false, 'U4b eBay : le seuil est éteint par défaut');
  const Lp = lignes({ vinted: null, oas: null, ebay: { principal: null } });
  dit(Lp[0].actif === null && E.gesteOffresAuto(Lp[0], true, { confirme: true }).refus === 'pas-su' && Lp.find((l) => l.cle === 'lbc:7a1').actif === null && E.gesteOffresAuto(Lp.find((l) => l.cle === 'lbc:7a1'), true, { confirme: true }).refus === 'pas-su', 'U5 pas lu ⇒ jamais basculé (Vinted, Leboncoin)', JSON.stringify(Lp.map((l) => l.actif)));
  dit(Lp.find((l) => l.cle === 'ebay:principal').actif === null && Lp.find((l) => l.cle === 'ebay:aaaaaaaaaaaaaaa1').actif === undefined && E.gesteOffresAuto(Lp.find((l) => l.cle === 'ebay:aaaaaaaaaaaaaaa1'), true, { confirme: true }).refus === 'pas-su', 'U5b eBay pas lu / en cours ⇒ jamais basculé');
  const nid = L0.find((l) => l.site === 'vestiaire' && l.nonIdentifie);
  dit(!!nid && nid.cle === '' && E.gesteOffresAuto(nid, true, { confirme: true }).refus, 'U5c un compte Vestiaire non identifié ne s’allume pas', JSON.stringify(nid));
  const La = lignes({ comptesLbc: undefined, comptesVc: null, comptesEbay: [] });
  dit(La.find((l) => l.site === 'leboncoin').actif === undefined && La.find((l) => l.site === 'vestiaire').actif === null && La.find((l) => l.site === 'ebay').aucun === true, 'U5d comptes en cours / pas lus / aucun : dits, jamais « éteint » à la place de « pas su »', JSON.stringify(La));
  // U6 bout à bout : ce que l'écran écrit, lu par la VRAIE décision du moteur.
  const R = O.oasReglage(gve.valeur, 'vc:4410');
  const d = (offreC, plancherC, plancherDe) => O.oasDecision({ offreC, prixC: 25000, plancherC, plancherDe, R }).quoi;
  dit(d(21000, 21000, 'mini') === 'accepter' && d(20999, 21000, 'mini') === null && d(24000, 21000, 'achat') === null && d(24000, null) === null, 'U6 allumé par l’écran : ≥ prix mini ⇒ accepté ; sous le mini, achat seul ou rien ⇒ jamais', JSON.stringify([d(21000, 21000, 'mini'), d(20999, 21000, 'mini'), d(24000, 21000, 'achat'), d(24000, null)]));
  // U7 monté et branché.
  const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
  const reg = lire('src/ecrans/Reglages.jsx'), cat = lire('src/parametres/categories.js'), app = lire('src/App.jsx'), nv = lire('src/nouveautes.js');
  dit(/id:'offres-auto-sites', type:'panneau'/.test(reg) && /<OffresAutoUnEcran /.test(reg) && /import\('\.\.\/offres\/OffresAutoUnEcran\.jsx'\)/.test(reg), 'U7 Réglages porte la rangée « offres-auto-sites » et monte l’écran');
  // (6 déc., Julien : « réorganise ») les offres acceptées seules sont un automatisme : « Extension et automatismes ».
  // (23 déc., parametres-coherence — Julien) « Prix et offres » range ce qui décide d'un prix : les offres acceptées seules y sont,
  // UNE fois (plus dans Automatismes : la rangée en double est retirée au train app 7).
  dit(/id: 'prix', (?:titre: '[\w.-]+', )?items: \[[^\]]*'offres-auto-sites'/.test(cat) && (cat.match(/items: \[[^\]]*'offres-auto-sites'/g) || []).length === 1, 'U7b rangée UNE fois, dans Prix et offres (src/parametres/categories.js)');
  const sk = (/const SYNC_KEYS = \[([\s\S]*?)\n\];/.exec(app) || [])[1] || '';
  dit(/'vrm_offres_auto_sites'/.test(sk) && /'vinted_offres_auto'/.test(sk), 'U7c les deux clés sont synchronisées (l’extension les lit dans main)');
  dit(/offresautosites: '5\.535\.0'/.test(app), 'U7d capacité `offresautosites` arrivée en 5.535.0 (EXT_CAPACITES)');
  dit(/id: 'offres-acceptees-seules'/.test(nv), 'U7e « Quoi de neuf » le dit');
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko || process.exitCode ? 1 : 0);
})();

async function prouver() {
  const M = [
    ['confirmation', 'src/offres/offresUnEcran.js', "if (allumer && confirme !== true) return { refus: 'confirmer' };", ''],
    ['pas-su', 'src/offres/offresUnEcran.js', "if (typeof l.actif !== 'boolean') return { refus: 'pas-su' };", ''],
    ['au-prix-mini', 'src/offres/offresUnEcran.js', "allumer ? { actif: true, pct: 100 }", "allumer ? { actif: true, pct: 10 }"],
    ['mini-exige', 'src/offresAutoSites.js', "if (R.accepter.actif && pl != null && plancherDe === 'mini') {", 'if (R.accepter.actif && pl != null) {'],
    ['seuil-defaut', 'src/ebay/automatismes.js', 'seuil: { actif: se.actif === true },', 'seuil: { actif: se.actif !== false },'],
  ];
  let rouges = 0;
  for (const [nom, f, a, b] of M) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oas1-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation ' + nom + ' : motif introuvable'); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { RACINE_OAS: tmp, SILENCE: '1' }), encoding: 'utf8' });
    if (r.status !== 0) rouges++;
    console.log((r.status !== 0 ? '✅' : '❌') + ' mutation ' + nom + (r.status !== 0 ? ' ⇒ rouge' : ' ⇒ RESTE VERT'));
  }
  console.log(`--prouve : ${rouges}/${M.length} mutations rouges`);
  if (rouges !== M.length) process.exitCode = 1;
}
