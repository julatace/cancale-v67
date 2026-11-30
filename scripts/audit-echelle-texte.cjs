// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « L'ÉCHELLE DU TEXTE EST LUE UNE FOIS » (30 nov., lot S2c — docs/passation/2026-11-30-structure-s2c.md)
//    node scripts/audit-echelle-texte.cjs            le VRAI src/grandTexte.js exécuté sur un faux document
//    node scripts/audit-echelle-texte.cjs --prouve   + chaque mutation doit le rendre rouge
//  Mesurer l'échelle de l'appareil force un recalcul de style de toute la page (`getComputedStyle` sur <html>) : au montage
//  de la coque, ~100 ms au banc iphone-rapide (390 ×4). Elle est lue au chargement du module puis gardée jusqu'au prochain
//  redimensionnement / retour au premier plan.
//    E1  la mesure est juste (racine 24 px ⇒ 1,5 ; 16 px ⇒ 1 ; au-delà de 1,6 ⇒ 1,6) ;
//    E2  lue au chargement du module (une mesure), puis un 2ᵉ appel ne relit PAS le style ;
//    E3  après `resize`, `orientationchange`, `pageshow` ou un retour au premier plan, l'appel suivant relit (nouvelle valeur) ;
//    E4  un `doc` passé est toujours mesuré, et ne change pas la valeur gardée ;
//    E5  App.jsx mesure toujours par `echelleTexte()` dans `applyZoom` (le banc grand texte de `finition` reste valable).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(RACINE, 'src', 'grandTexte.js'), 'utf8');
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');

function fauxMonde(px) {
  const ecoutes = {}; const ecoutesDoc = {};
  const etat = { px, lectures: 0, visible: 'visible' };
  const style = { _v: '', getPropertyValue: () => style._v, getPropertyPriority: () => '', removeProperty: () => { style._v = ''; }, setProperty: (k, v) => { style._v = v; } };
  const html = { style, setAttribute() {}, removeAttribute() {} };
  const document = {
    documentElement: html, body: { appendChild() {} },
    get visibilityState() { return etat.visible; },
    addEventListener: (t, f) => { (ecoutesDoc[t] = ecoutesDoc[t] || []).push(f); },
    createElement: () => ({ setAttribute() {}, style: {}, remove() {} }),
  };
  const window = {
    addEventListener: (t, f) => { (ecoutes[t] = ecoutes[t] || []).push(f); },
    getComputedStyle: () => { etat.lectures++; return { fontSize: etat.px + 'px' }; },
    CSS: { supports: () => false },
  };
  document.defaultView = window;
  const lancer = (t) => (ecoutes[t] || []).forEach((f) => f({ type: t }));
  const lancerDoc = (t) => (ecoutesDoc[t] || []).forEach((f) => f({ type: t }));
  return { window, document, etat, lancer, lancerDoc };
}

async function charger(source, monde) {
  global.window = monde.window; global.document = monde.document;
  const f = path.join(os.tmpdir(), `vrm-grand-texte-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, source);
  try { return await import('file://' + f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

async function verifier(source, app) {
  const r = [];
  const dit = (c, m) => r.push([!!c, m]);
  // E1
  for (const [px, att] of [[24, 1.5], [16, 1], [40, 1.6]]) {
    const w = fauxMonde(px); const m = await charger(source, w);
    dit(m.echelleTexte() === att, `E1 racine ${px} px ⇒ ${att}`);
  }
  // E2 / E3 / E4
  const w = fauxMonde(24); const m = await charger(source, w);
  const apresChargement = w.etat.lectures;
  dit(apresChargement === 1, `E2 une mesure au chargement du module (${apresChargement})`);
  m.echelleTexte(); m.echelleTexte();
  dit(w.etat.lectures === 1, `E2 les appels suivants ne relisent pas le style (${w.etat.lectures})`);
  for (const [nom, geste] of [['resize', () => w.lancer('resize')], ['orientationchange', () => w.lancer('orientationchange')], ['pageshow', () => w.lancer('pageshow')], ['retour au premier plan', () => w.lancerDoc('visibilitychange')]]) {
    w.etat.px = w.etat.px === 24 ? 20 : 24; const att = w.etat.px === 24 ? 1.5 : 1.25;
    geste();
    dit(m.echelleTexte() === att, `E3 après ${nom}, la nouvelle échelle (${att})`);
  }
  const avant = w.etat.lectures; const x = m.echelleTexte();
  const autre = fauxMonde(32);
  dit(m.echelleTexte(autre.document) === 1.6 && autre.etat.lectures === 1, 'E4 un autre document est mesuré');
  dit(m.echelleTexte() === x && w.etat.lectures === avant, 'E4 … sans changer la valeur gardée');
  dit(/const g = echelleTotale\(echelleTexte\(\), lireTailleTexte\(\)\); marquerGrandTexte\(g\);/.test(app), 'E5 applyZoom mesure par echelleTexte()');
  return r;
}

const MUTATIONS = [
  ['jamais gardée', (s) => s.replace('if (!doc && _echelle != null) return _echelle;', '')],
  ['jamais oubliée au redimensionnement', (s) => s.replace("window.addEventListener('resize', _oublier, true);", '')],
  ['pas oubliée au retour au premier plan', (s) => s.replace("if (document.visibilityState === 'visible') _oublier();", '')],
  ['un autre document écrase la valeur', (s) => s.replace('if (!doc) _echelle = v;', '_echelle = v;')],
  ['pas lue au chargement', (s) => s.replace('try { if (typeof document !== \'undefined\' && document.body) echelleTexte(); } catch (_) {}', '')],
];

(async () => {
  const r = await verifier(SRC, APP);
  let ko = 0; for (const [c, m] of r) { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m); }
  if (process.argv.includes('--prouve')) {
    for (const [nom, f] of MUTATIONS) {
      const s = f(SRC); if (s === SRC) { console.log(`  ❌ mutation « ${nom} » : texte introuvable`); ko++; continue; }
      const rr = await verifier(s, APP); const rouges = rr.filter(([c]) => !c).length;
      console.log(`  ${rouges ? '✅' : '❌'} mutation « ${nom} » : ${rouges} rouge(s)`); if (!rouges) ko++;
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-echelle-texte : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
