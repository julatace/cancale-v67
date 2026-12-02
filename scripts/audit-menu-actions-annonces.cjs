#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
// AUDIT « MENU ACTIONS D'ANNONCES » (1er déc., lot debutant-1) — la règle PURE src/natif/menuActionsAnnonces.js, EXÉCUTÉE :
//   R1 le premier niveau tient en 6 entrées au plus, avec « Nouvel article » et « Affichage » posés par l'écran (n ≤ 4) ;
//   R2 aucune action n'est perdue (chaque `cle` reçue est rangée UNE fois : publier, prix, republier ou avancé) ;
//   R3 un seul geste de prix au premier niveau (« Baisser le prix », sinon le prix partout) — jamais deux ;
//   R4 « Publier sur… » (l'assistant), « Republier à la main », le brouillon… sont sous « Avancé ».
//   `--mutation` : la règle affaiblie (copie temporaire) doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src');
const MUTATIONS = {
  'tout au premier niveau': ["(g ? out[g] : out.avance).push(avecTitre(x))", "(g ? out[g] : out.publier).push(avecTitre(x))"],
  'deux gestes de prix': ["export const PLACE_ACTION = Object.freeze({ partout: 'publier', baisser: 'prix', recreer: 'republier' });", "export const PLACE_ACTION = Object.freeze({ partout: 'publier', baisser: 'prix', prixSites: 'prix', recreer: 'republier' });"],
  'une action perdue': ["for (const x of l) {", "for (const x of l.slice(1)) {"],
};
async function charger(mut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-menu-'));
  fs.mkdirSync(path.join(dir, 'natif'), { recursive: true }); fs.mkdirSync(path.join(dir, 'i18n'), { recursive: true });
  let t = fs.readFileSync(path.join(SRC, 'natif', 'menuActionsAnnonces.js'), 'utf8');
  if (mut) { if (!t.includes(mut[0])) throw new Error('mutation introuvable : ' + mut[0]); t = t.replace(mut[0], mut[1]); }
  fs.writeFileSync(path.join(dir, 'natif', 'menuActionsAnnonces.js'), t);
  fs.writeFileSync(path.join(dir, 'i18n', 'index.js'), 'export const tr = (k) => "§" + k;');
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  try { return await import(pathToFileURL(path.join(dir, 'natif', 'menuActionsAnnonces.js')).href); }
  finally { setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }, 50); }
}
function juger(M) {
  const ok = [], ko = [];
  const v = (c, t, d) => (c ? ok : ko).push(t + (c ? '' : ' — ' + JSON.stringify(d)));
  // Les actions de l'écran Annonces (src/ecrans/AnnoncesEgalite.jsx), dans leur ordre, + celles de la vue (relierSurs).
  const cles = ['recreer', 'main', 'versBrouillon', 'enLigne', 'baisser', 'partout', 'agent', 'prixSites', 'pauseLbc', 'masse', 'relierSurs'];
  const r = M.rangerActions(cles.map((cle) => ({ cle, libelle: cle })));
  const ranges = [...r.publier, ...r.prix, ...r.republier, ...r.avance].map((x) => x.cle);
  v(r.n + 2 <= 6, 'R1 premier niveau ≤ 6 entrées (avec « Nouvel article » et « Affichage »)', r.n);
  v(ranges.length === cles.length && cles.every((k) => ranges.filter((x) => x === k).length === 1), 'R2 chaque action rangée une fois, aucune perdue', ranges);
  v(r.prix.length === 1 && r.prix[0].cle === 'baisser' && r.avance.some((x) => x.cle === 'prixSites'), 'R3 un seul geste de prix au premier niveau', r.prix.map((x) => x.cle));
  v(['agent', 'main', 'versBrouillon', 'enLigne', 'pauseLbc', 'relierSurs'].every((k) => r.avance.some((x) => x.cle === k)), 'R4 les gestes rares sous « Avancé »', r.avance.map((x) => x.cle));
  const sansBaisser = M.rangerActions(['recreer', 'prixSites', 'partout'].map((cle) => ({ cle })));
  v(sansBaisser.prix.length === 1 && sansBaisser.prix[0].cle === 'prixSites' && !sansBaisser.avance.length, 'R3b sans « Baisser », le prix partout prend la place', sansBaisser);
  v(r.publier[0].titreMenu === '§egm.partout' && r.avance.find((x) => x.cle === 'relierSurs').titreMenu === '§egm.relierSurs', 'R5 libellés simples par tr()', r.publier);
  v(M.rangerActions(null).n === 0 && M.rangerActions([]).avance.length === 0, 'R6 aucune action ⇒ menu vide (pas d’« Avancé » vide)');
  return { ok, ko };
}
(async () => {
  if (process.argv.includes('--mutation')) {
    const b = juger(await charger(null)); if (b.ko.length) { console.log('❌ départ pas vert', b.ko); process.exit(1); }
    let rate = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) { const r = juger(await charger(m)); if (r.ko.length) console.log(`  ✅ rouge — ${nom}`); else { console.log(`  ❌ reste VERT — ${nom}`); rate++; } }
    console.log(rate ? `❌ ${rate} mutation(s) vertes` : `✅ audit-menu-actions-annonces --mutation : ${Object.keys(MUTATIONS).length} mutations, toutes rouges`);
    process.exit(rate ? 1 : 0);
  }
  const r = juger(await charger(null));
  r.ok.forEach((x) => console.log('✅ ' + x)); r.ko.forEach((x) => console.log('❌ ' + x));
  console.log(`\n${r.ko.length ? '❌' : '✅'} audit-menu-actions-annonces : ${r.ok.length} verts, ${r.ko.length} rouge(s)`);
  process.exit(r.ko.length ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
