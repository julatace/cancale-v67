// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : UNE CLÉ HORS DU DÉMARRAGE S'AFFICHE QUAND MÊME, EN FRANÇAIS ET EN ANGLAIS
//         node scripts/audit-dico-demarrage.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (21 déc., dico-demarrage — docs/passation/2026-12-21-dico-demarrage.md)
// La part du démarrage du français est celle que le build livre (`analyserCommeLeBuild`,
// scripts/_francais-differe.cjs) : le français d'une section de Comptabilite part avec elle, celui d'un écran
// à la demande avec lui. Cet audit EXÉCUTE la vraie analyse et le vrai src/i18n/index.js, et rejoue ce que
// le navigateur fait :
//   1. le français du démarrage est posé (`ajouterSourceApp(base)`), comme App.jsx au build ;
//   2. une clé hors du démarrage n'y est PAS (sinon elle ne prouve rien) ;
//   3. la part de SA section / de SON écran est posée (`ajouterSourceSection`), comme le morceau au build :
//      t(clé) rend la phrase française, jamais la clé brute ;
//   4. en anglais (en.js, chargé entier) t(clé) rend la phrase anglaise ;
//   (30 déc., v18-allege) une clé de la part de Comptabilite (src : scripts/_francais-differe.cjs `baseCompta`) aussi ;
//   5. les phrases « refusé » de la frise Vestiaire (`….refuse`) ne sont plus gardées au démarrage par une table
//      locale (src/parcoursVestiaire.js) et arrivent avec leur écran.
// `--prouve` : la clé retirée de sa part ⇒ rouge ; la clé laissée au démarrage (elle ne prouverait rien) ⇒ rouge.
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const F = require('./_francais-differe.cjs');

const imp = (rel) => import(pathToFileURL(path.join(R, rel)).href + '?t=' + Math.random());

// La part (section ou écran) qui porte la clé — telle que le build la poserait.
function partDe(r, k) {
  // (30 déc., v18-allege) la part de Comptabilite (posée en tête de son morceau, `ajouterSourceSection`)
  if (r.a.baseCompta && r.a.baseCompta[k] != null) return { ou: 'la part de Comptabilite', d: r.a.baseCompta };
  for (const [f, d] of r.francaisSections) if (d[k] != null) return { ou: path.basename(f), d };
  for (const [f, d] of r.a.parEntree) if (d[k] != null) return { ou: path.relative(R, f), d };
  return null;
}

async function juger(dire, mut = {}) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  const fr = await F.dictionnaire(R);
  const en = (await imp('src/i18n/langues/en.js')).default;
  const r = F.analyserCommeLeBuild(R, fr);
  const base = r.a.base;
  // Les témoins : des clés RÉELLES que le build ne met plus au démarrage (une par sorte), choisies par la règle.
  const horsBase = (re) => Object.keys(fr).filter((k) => re.test(k) && !(k in base) && typeof fr[k] === 'string' && en[k] && partDe(r, k));
  const temoins = [
    ...horsBase(/^annonces\./).slice(0, 1),   // une section (Annonces) de Comptabilite
    ...horsBase(/^achats\./).slice(0, 1),     // une section (Achats)
    ...horsBase(/\.refuse$/).slice(0, 1),     // la frise Vestiaire (l'ancien faux suffixe)
    ...Object.keys(r.a.baseCompta || {}).filter((k) => typeof fr[k] === 'string' && en[k]).slice(0, 1),   // (30 déc.) la part de Comptabilite
  ];
  dit(temoins.length === 4, `des clés témoins hors du démarrage, chacune dans une part (${temoins.join(', ')})`);
  for (const k of temoins) {
    const p = partDe(r, k);
    if (mut.retirer) delete p.d[k];
    const I = await imp('src/i18n/index.js');
    I.ajouterSourceApp(mut.auDemarrage ? { ...base, [k]: fr[k] } : base);
    const avant = I.t(k);
    I.ajouterSourceSection(p.d);
    const apres = I.t(k);
    dit(avant === k && apres === fr[k] && apres !== k, `« ${k} » arrive avec ${p.ou} et s'affiche en français`, JSON.stringify(String(apres).slice(0, 50)));
    await I.chargerLangue('en');
    dit(typeof en[k] === 'string' && en[k] !== k && en[k].trim() !== '', `« ${k} » s'affiche en anglais (en.js entier)`, JSON.stringify(String(en[k]).slice(0, 50)));
  }
  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const MUTS = [['la clé retirée de sa part', { retirer: true }], ['la clé laissée au démarrage', { auDemarrage: true }]];
    let rouges = 0;
    for (const [nom, m] of MUTS) { const ko = await juger(false, m); console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${ko ? 'rouge (' + ko + ')' : 'VERT'}`); if (ko) rouges++; }
    console.log(rouges === MUTS.length ? `\n✅ audit-dico-demarrage --prouve : ${rouges}/${MUTS.length}` : '\n❌ audit-dico-demarrage --prouve');
    process.exit(rouges === MUTS.length ? 0 : 1);
  }
  const ko = await juger(true);
  console.log(ko ? `\n❌ audit-dico-demarrage : ${ko} rouge(s)` : '\n✅ audit-dico-demarrage : une clé hors du démarrage s’affiche avec son écran, en français et en anglais');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
