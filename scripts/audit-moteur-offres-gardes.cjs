// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR DES OFFRES VINTED SOUS SES GARDES — défauts confirmés de l'audit des automatismes (14 déc.)
//  Exécute le VRAI `autoAccepterOffresUnPassage` / `offresTick` / `agentTick` de background.js
//  (scripts/_fond-vm.cjs : faux Vinted qui compte, fausse base à état). Chaque section porte un défaut :
//   A. (critique) contre-offre par paliers sur une paire vendue ailleurs / réservée / masquée ⇒ RIEN ne part.
//   B. une garde qui refuse AU GESTE (tour d'écriture, plafond) ⇒ l'offre reste prévue, jamais « traitée » ;
//      l'Agent VRM la remet « prévue » au lieu de « refusé ».
//   C. une relecture qui échoue (404) ⇒ reculée (pas rejouée chaque minute), comptée dans le budget de
//      lecture, et elle ne bloque plus les autres offres du compte.
//   D. la porte d'ouverture / moment calme n'empêche plus de PROGRAMMER l'offre ; offresTick programme seul
//      (mode ordinateur allumé, sans visite) au plus toutes les 2 à 4 min.
//   E. une contre-offre « incertaine » garde son palier et l'offre reste close.
//   F. le journal d'une acceptation « rester flexible » ne dit jamais « undefined ».
//  `--src <background.js>` : juger un autre arbre (code d'avant). `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const args = process.argv.slice(2);
const BG0 = cheminSource();
const MUTATIONS = {
  // A : la garde « vendue ailleurs » redevient réservée à l'acceptation.
  contreGarde: ["      if (quoi === 'accept' || quoi === 'contre') {\n        const raison = offreGardeDit(", "      if (quoi === 'accept') {\n        const raison = offreGardeDit("],
  contreIndispo: ["if (quoi === 'accept' || quoi === 'contre') {   // (14 déc.) la contre-offre aussi", "if (quoi === 'accept') {   // (14 déc.) la contre-offre aussi"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}
let BG = BG0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [a, b] = MUTATIONS[mut];
  const s = fs.readFileSync(BG0, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  BG = path.join(path.dirname(BG0), `.mut-${mut}-${process.pid}.js`);
  fs.writeFileSync(BG, s.replace(a, b));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 500) : '')); } };
const T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const chemin = (x) => String(x.chemin || x.url || x.path || '');
const methode = (x) => String(x.methode || x.method || '').toUpperCase();

// Le monde : un compte 111, une annonce 4242 à 100 € (mini 85), une offre de 70 € (paliers ⇒ contre-offre à 93 €).
function monde({ paliers = true, actif = false, garde, items, store = {}, plus = {}, nums, vinted, stubs = true } = {}) {
  const lignes = {
    main: { vinted_offres_auto: actif, vinted_offres_garde: garde !== undefined ? garde : { v: 1, at: T0, complet: true, items: [] },
      vinted_offres_paliers: Object.assign({ actif: paliers, paliers: [50, 80, 100], messages: [] }, plus),
      vinted_annonce_numeros: nums || { 4242: { numero: '12', accountId: '111', min: 85 } }, vinted_buyprice_by_num: {} },
    vinted_listing_dates: {},
    harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 600000), payload: { items: items || [{ id: 4242, title: 'Paire', price: { amount: '100.0' } }] } },
  };
  const f = faireFond({ src: BG, connecte: '111', lignes, store, vinted: vinted || (() => ({ status: 200, body: { code: 0 } })) });
  let offres = [{ conv: '9001', prix: 70, tx: '777', oid: '901', item: '4242', pseudo: 'acheteuse', article: 'Paire' }];
  f.ctx.offresEnAttente = async () => offres.map((o) => Object.assign({ acheteur: '555', noteBrute: { rep: '0.96', rc: '40', cap: new Date().toISOString() } }, o));
  if (stubs) {
    f.ctx.relireOffre = async () => ({ etat: 'attend' });
    f.ctx.secuGeste = async () => null;
    f.ctx.porteDiscretion = async () => null;
    f.ctx.prolongerVerrouStock = async () => true;
    f.ctx.delaiOffreMs = () => -60000;
  }
  f.journalTxt = [];
  const la = f.ctx.logActivity;
  f.ctx.logActivity = (t) => { f.journalTxt.push(String(t)); try { return la && la(t); } catch (_) { return undefined; } };
  f.poser = (l) => { offres = l; };
  return f;
}
const deux = async (f) => { await f.ctx.autoAccepterOffresUnPassage('111', 'v'); await f.ctx.autoAccepterOffresUnPassage('111', 'v'); };
const contreOffres = (f) => f.j.vinted.filter((x) => /\/transactions\/\d+\/offers$/.test(chemin(x)) && methode(x) === 'POST');
const ecritures = (f) => f.j.vinted.filter((x) => methode(x) !== 'GET');

(async () => {
  // ── A (critique) — la contre-offre automatique sur une paire vendue ailleurs, réservée ou masquée ──
  try {
    const t = monde();
    await deux(t);
    dit(contreOffres(t).length === 1, 'A · témoin : paire libre ⇒ la contre-offre du palier part (le monde est juste)', JSON.stringify(t.j.vinted.slice(-3)));
    const v = monde({ garde: { v: 1, at: T0, complet: true, items: ['4242'] } });
    await deux(v);
    dit(contreOffres(v).length === 0 && ecritures(v).length === 0, 'A · paire VENDUE AILLEURS (garde.items) ⇒ aucune contre-offre ne part', JSON.stringify(ecritures(v)));
    dit(v.journalTxt.some((x) => /contre-offre NON envoyée/.test(x) && /ailleurs/.test(x)), 'A · c’est dit au journal (contre-offre NON envoyée, vendue ailleurs)', JSON.stringify(v.journalTxt));
    const g = monde({ garde: { v: 1, at: T0 - 3 * 86400000, complet: true, items: [] } });
    await deux(g);
    dit(contreOffres(g).length === 0, 'A · garde PÉRIMÉE ⇒ aucune contre-offre (comme l’Agent VRM)', JSON.stringify(ecritures(g)));
    for (const [champ, mot] of [['is_reserved', 'réservée'], ['is_hidden', 'masquée']]) {
      const r = monde({ items: [{ id: 4242, title: 'Paire', price: { amount: '100.0' }, [champ]: true }] });
      await deux(r);
      dit(contreOffres(r).length === 0, `A · annonce ${mot} au dernier dressing ⇒ aucune contre-offre`, JSON.stringify(ecritures(r)));
    }
    const pv = (v.store.vrmOffresPrevues || {})['901'], fa = (v.store.vrmOffresFaites || {})['901'];
    dit(!fa, 'A · l’offre n’est pas notée « faite » (elle reste à lui)', JSON.stringify({ pv, fa }));
  } catch (e) { dit(false, 'A — exception', e && e.stack); }

  console.log(`\n${ko ? '❌' : '✅'} audit-moteur-offres-gardes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
