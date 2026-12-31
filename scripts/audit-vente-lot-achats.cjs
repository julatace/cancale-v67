#!/usr/bin/env node
// ── AUDIT : UN LOT, UN ACHAT PAR ARTICLE (30 déc., v18-lotapp2) ──
// Julien, sur la maquette 1 de la fiche d'un lot : « Ok pour le lot et on doit pouvoir relier chaque article à un achat ».
// Exécute le VRAI code de l'écran (les fonctions de src/ecrans/Comptabilite.jsx extraites telles quelles) et RENDS les vrais
// composants (src/natif/FicheLot.jsx), données INVENTÉES, deux puis trois articles au MÊME titre :
//   A1 la fiche d'un article est trouvée par SON identité (identifiant d'annonce) : deux articles identiques ⇒ deux fiches, deux achats
//   A2 « Relier un achat » sur un article ouvre la feuille sur la fiche de CET article (`id` = son annonce), jamais une autre ; la feuille
//      se referme sur lui (`_lot`, pas d'enchaînement)
//   A3 un achat relié depuis la ligne d'un article SANS N° compte (fiche sans N°) ; une fiche qui porte un AUTRE N° ne compte pas
//   A4 la couverture : « 1/2 achats reliés », jamais un bénéfice partiel présenté complet ; tous connus ⇒ le coût du lot = la somme ;
//      un achat relié sans prix (« prix à saisir ») n'invente aucun montant
//   A5 un lien posé AVANT sur la vente elle-même reste visible (« Relié au lot »), rattaché à aucun article
//   A6 le rendu : chaque rangée dit SON achat (« Acheté 30,00 € ») et porte SON identité (`data-fl-relier`), le héros la couverture
//   A7 branché : plus de « Relier un achat » global sur un lot (`achatNatifDe`), la feuille ne saute pas à une autre vente (`_lot`)
// `--mutation` : la fiche d'un article cherchée par son TITRE ⇒ les deux articles tombent sur la même fiche ⇒ doit virer au rouge.
// Rouge sur le code d'avant (src/natif/FicheLot.jsx et `ficheCleArticle` n'existaient pas ; une fiche sans N° ne comptait pas).
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
let rouges = 0, verts = 0;
const dit = (ok, msg, detail) => { if (ok) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (detail ? ' — ' + String(detail).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Une fonction `const nom = (…) => { … };` de l'écran, extraite TELLE QUELLE (indentation de deux espaces).
const extraire = (src, nom) => { const m = new RegExp(`\\n  const ${nom} = \\([^)]*\\) => \\{[\\s\\S]*?\\n  \\};\\n`).exec(src); return m ? m[0] : ''; };

const MEME = 'Nike Air Max 90 blanche';
const art = (id, prix, taille) => ({ id, title: MEME, price: { amount: String(prix), currency_code: 'EUR' }, size_title: taille, photos: [{ url: `https://images1.vinted.net/t/a${id}.jpg` }] });
const tx = (items) => ({ transaction: { items_count: items.length, order: { items } } });

async function charger() {
  const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
  const entree = `
    export * from './natif/FicheLot.jsx';
    export { resumeVenteLot } from './venteLot.js';
    export { achatsArticlesLot } from './venteLotVue.js';
    export { fusionEntreeVente } from './fichePaire.js';
    export { centimes } from './beneficePaire.js';
    export { tr, ajouterSourceApp } from './i18n/index.js';
    export { default as FR } from './i18n/langues/fr.js';`;
  const sortie = path.join(R, 'src', `__audit-vente-lot-achats-${process.pid}.cjs`);   // jamais écrit : compilé en mémoire
  const res = await esbuild.build({
    stdin: { contents: entree, resolveDir: path.join(R, 'src'), sourcefile: 'entree.jsx', loader: 'jsx' },
    bundle: true, write: false, platform: 'node', format: 'cjs', outfile: sortie, jsx: 'automatic',
    loader: { '.css': 'empty', '.png': 'empty', '.svg': 'empty', '.woff2': 'empty' }, external: ['react', 'react-dom'], logLevel: 'silent',
    nodePaths: [path.join(R, 'node_modules')],
  });
  const store = {};
  global.localStorage = global.localStorage || { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  global.window = global.window || { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), innerWidth: 390, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, localStorage: global.localStorage };
  if (typeof navigator === 'undefined') global.navigator = { languages: ['fr-FR'], language: 'fr-FR' };
  const Module = require('module');
  const mod = new Module(sortie, module);
  mod.filename = sortie; mod.paths = Module._nodeModulePaths(R);
  mod._compile(res.outputFiles[0].text, sortie);
  return mod.exports;
}
const texte = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '\'').replace(/&amp;/g, '&').replace(/&nbsp;|&#160;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

(async () => {
  const C = lire('src/ecrans/Comptabilite.jsx');
  let M = null;
  try { M = await charger(); } catch (e) { dit(false, 'A0 la fiche d’un lot (src/natif/FicheLot.jsx) se compile et se charge', String((e && e.errors && e.errors[0] && e.errors[0].text) || e).slice(0, 200)); }
  const fns = ['ficheCleArticle', 'achatArticleLot', 'lienAchatArticle', 'relierAchatArticleLot', 'lotPourVue'].map((n) => [n, extraire(C, n)]);
  const manque = fns.filter(([, s]) => !s).map(([n]) => n);
  dit(!manque.length, 'A0 l’écran porte la règle de l’achat d’un article (ficheCleArticle, lienAchatArticle, relierAchatArticleLot, lotPourVue)', manque.join(', '));
  if (!M || manque.length) { console.log(`\n${verts} ✅ · ${rouges} ❌`); process.exit(1); }
  try { M.ajouterSourceApp(M.FR); } catch (_) {}

  // Le bac d'essai : les VRAIES fonctions de l'écran, sur des fiches et des ventes inventées.
  const monter = ({ numeros, buyByNum = {}, saleOv = {}, lot }) => {
    const ouverts = [];
    const corps = fns.map(([n, s]) => s).join('\n');
    const mut = MUTATION ? `const ficheCleArticle = (a) => { const k = Object.keys(numeros).find((x) => numeros[x] && numeros[x].title === a.titre); return k || (a && a.item ? String(a.item) : null); };\n` : '';
    const src = `
      const cleNum = (n) => String(n == null ? '' : n).trim().toUpperCase();
      const entryKeyByPhoto = () => null;
      const openPicker = (c) => { ouverts.push(c); };
      const lotDeVente = () => lot;
      ${MUTATION ? corps.replace(/\n  const ficheCleArticle = [\s\S]*?\n  \};\n/, '\n') : corps}
      ${mut}
      return { ficheCleArticle, achatArticleLot, lienAchatArticle, relierAchatArticleLot, lotPourVue };`;
    // eslint-disable-next-line no-new-func
    const F = new Function('numeros', 'buyByNum', 'saleOv', 'lot', 'ouverts', 'fusionEntreeVente', 'centimes', src);
    return { ...F(numeros, buyByNum, saleOv, lot, ouverts, M.fusionEntreeVente, M.centimes), ouverts };
  };
  const optsNum = (fiches) => ({ numeroDeItem: (id) => (fiches[id] && fiches[id].numero) || null, numeroDePhoto: () => null, liens: null, cle: (n) => String(n).trim().toUpperCase() });

  // ── A1/A2 : deux articles IDENTIQUES, chacun SON achat ──
  const N2 = { 900001: { numero: '237', title: MEME, buyFromId: 'tx-achat-A', buyPrice: '30' }, 900002: { numero: '273', title: MEME, buyFromId: 'tx-achat-B', buyPrice: '25' } };
  const l2 = M.resumeVenteLot(tx([art(900001, 45, '42'), art(900002, 35, '43')]), 8000, { ...optsNum(N2), achatDe: () => null });
  const B2 = monter({ numeros: N2, lot: l2 });
  const vente = { transaction_id: 'tx-vente-1', title: 'Lot 2 articles', date: '2026-12-30T10:00:00Z', _acc: { vinted_user_id: 1 } };
  const V2 = B2.lotPourVue(vente);
  const ach = V2 ? V2.articles.map((a) => a.achatLien) : [];
  dit(ach.length === 2 && ach[0].cle === '900001' && ach[1].cle === '900002' && ach[0].achat === 3000 && ach[1].achat === 2500 && ach[0].relie && ach[1].relie,
    'A1 deux articles au même titre : chacun SA fiche (son identifiant d’annonce) et SON achat (30 € et 25 €)', JSON.stringify(ach));
  V2.articles.forEach((a) => B2.relierAchatArticleLot(vente, a));
  const ids = B2.ouverts.map((c) => c.id);
  dit(ids.join() === '900001,900002' && B2.ouverts.every((c) => c._lot === 'tx-vente-1' && !c._saleTx),
    'A2 « Relier un achat » d’un article ouvre la feuille sur la fiche de CET article, et se referme sur lui (`_lot`)', JSON.stringify(B2.ouverts.map((c) => ({ id: c.id, _lot: c._lot }))));

  // ── A3 : une fiche SANS N° (achat relié depuis la ligne) compte ; une fiche à un AUTRE N° non ──
  const N3 = { 900011: { numero: '301', title: MEME, buyFromId: 'tx-achat-C', buyPrice: '20' }, 900012: { title: MEME, buyFromId: 'tx-achat-D', buyPrice: '18' }, 900013: { numero: '999', title: MEME, buyPrice: '50' } };
  const l3 = M.resumeVenteLot(tx([art(900011, 30, '41'), art(900012, 30, '41'), art(900013, 30, '41')]), 9000, { numeroDeItem: (id) => ({ 900011: '301', 900013: '303' }[id] || null), numeroDePhoto: () => null, liens: null, cle: (n) => String(n).trim().toUpperCase(), achatDe: () => null });
  const B3 = monter({ numeros: N3, lot: l3 });
  const a3 = (B3.lotPourVue({ ...vente, transaction_id: 'tx-vente-2' }) || { articles: [] }).articles.map((a) => a.achatLien.achat);
  dit(a3[0] === 2000 && a3[1] === 1800 && a3[2] === null, 'A3 un achat relié à un article sans N° compte (18 €) ; une fiche qui porte un autre N° (999 ≠ 303) ne compte pas', JSON.stringify(a3));

  // ── A4 : la couverture, jamais un total partiel présenté complet ; « prix à saisir » n'invente rien ──
  const N4 = { 900001: { numero: '237', title: MEME, buyFromId: 'tx-achat-A', buyPrice: '30' }, 900002: { numero: '273', title: MEME } };
  const B4 = monter({ numeros: N4, lot: M.resumeVenteLot(tx([art(900001, 45, '42'), art(900002, 35, '43')]), 8000, { ...optsNum(N4), achatDe: () => null }) });
  // le coût du lot passe par `achatLot` (la vraie règle) avec l'achat de CHAQUE article lu par l'écran
  const lA = M.resumeVenteLot(tx([art(900001, 45, '42'), art(900002, 35, '43')]), 8000, { ...optsNum(N4), achatDe: (a) => B4.achatArticleLot(a) });
  const V4 = monter({ numeros: N4, lot: lA }).lotPourVue(vente);
  const A4 = M.achatsArticlesLot(V4);
  dit(A4 && A4.couverture.relies === 1 && A4.couverture.n === 2 && A4.couverture.complet === false && A4.coutLot === null, 'A4 un article sur deux relié : « 1/2 », coût du lot « pas su » (jamais 30 € présenté comme le coût du lot)', JSON.stringify(A4 && A4.couverture));
  const lB = M.resumeVenteLot(tx([art(900001, 45, '42'), art(900002, 35, '43')]), 8000, { ...optsNum(N2), achatDe: (a) => B2.achatArticleLot(a) });
  const AB = M.achatsArticlesLot(monter({ numeros: N2, lot: lB }).lotPourVue(vente));
  dit(AB && AB.couverture.complet === true && AB.coutLot === 5500, 'A4b les deux reliés : le coût du lot = 30 + 25 = 55 € (la somme, jamais un achat divisé)', JSON.stringify(AB && { c: AB.couverture, cout: AB.coutLot }));
  const N5 = { 900001: { numero: '237', title: MEME, buyFromId: 'tx-lot-achete' }, 900002: { numero: '273', title: MEME, buyFromId: 'tx-lot-achete' } };
  const A5 = M.achatsArticlesLot(monter({ numeros: N5, lot: M.resumeVenteLot(tx([art(900001, 45, '42'), art(900002, 35, '43')]), 8000, { ...optsNum(N5), achatDe: () => null }) }).lotPourVue(vente));
  dit(A5 && A5.articles.every((a) => a.etat === 'aSaisir' && a.achat === null) && A5.couverture.relies === 2 && !A5.couverture.complet, 'A4c un achat en lot relié sans prix : « prix à saisir », aucun montant inventé ni divisé', JSON.stringify(A5 && A5.articles));

  // ── A5 : le lien d'AVANT, posé sur la vente ──
  const BL = monter({ numeros: {}, saleOv: { 'tx-vente-1': { buyFromId: 'tx-ancien', buyPrice: '60' } }, lot: l2 });
  const VL = BL.lotPourVue(vente); const AL = M.achatsArticlesLot(VL);
  dit(AL && AL.lotRelie && AL.lotRelie.achat === 6000 && AL.articles.every((a) => a.etat === 'libre'), 'A5 un lien posé avant sur la vente reste visible (« Relié au lot · 60 € »), attribué à aucun article', JSON.stringify(AL && AL.lotRelie));

  // ── A6 : le rendu ──
  const React = require(path.join(R, 'node_modules', 'react'));
  const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
  const rendre = (Comp, p) => { const e0 = console.error; console.error = () => {}; try { return RDS.renderToStaticMarkup(React.createElement(Comp, p)); } finally { console.error = e0; } };
  const Numero = ({ n }) => React.createElement('b', { 'data-plaque': n }, 'N° ' + n);
  const r4 = { cle: 'v:1', titre: 'Lot · 2 articles', lot: { ...V4, relierAchat: () => {} } };
  const h = rendre(M.ColisLot, { r: r4, Numero });
  const lignes = h.split('<li ').slice(1);
  const l0 = lignes[0] || '', l1 = lignes[1] || '';
  dit(/data-fl-relier="900001"/.test(l0) && /data-fl-relier="900002"/.test(l1) && /data-fl-art-achat="achete"/.test(l0) && /data-fl-art-achat="libre"/.test(l1),
    'A6 chaque rangée porte SON identité (`data-fl-relier`) et SON état d’achat', lignes.map((x) => x.slice(0, 200)).join(' | '));
  dit(/Acheté 30,00 €/.test(texte(l0)) && !/Acheté/.test(texte(l1)) && /data-plaque="237"/.test(l0) && /data-plaque="273"/.test(l1) && (h.match(/data-plaque="237"/g) || []).length === 1,
    'A6b « Acheté 30,00 € » sous l’article 237 seulement ; chaque N° écrit une fois, sur SA rangée', texte(h).slice(0, 300));
  const hh = rendre(M.HerosLot, { r: r4, prix: '80,00', meta: 'Vendue le 30 déc.', etat: '' });
  dit(/1\/2 achats reliés/.test(texte(hh)) && /data-fl-couverture="1\/2"/.test(hh) && /Lot · 2 articles/.test(texte(hh)) && /80,00/.test(texte(hh)), 'A6c le héros : « Lot · 2 articles », le total, « 1/2 achats reliés »', texte(hh));
  const hl = rendre(M.ColisLot, { r: { cle: 'v:2', titre: 'Lot · 2 articles', lot: { ...VL, relierAchat: () => {} } }, Numero });
  dit(/Achat relié au lot · 60,00 €/.test(texte(hl)), 'A6d « Achat relié au lot · 60,00 € » sous la liste', texte(hl).slice(0, 300));

  // ── A7 : branché (le source, commentaires retirés) ──
  const Cs = sansCom(C);
  const an = (Cs.split('const achatNatifDe = (o) => {')[1] || '').split('let e = null; try { e = effEntry(o)')[0];
  dit(/const lotA = o \? lotPourVue\(o\) : null;/.test(an) && /voir: null, ouvrir: null/.test(an) && /couverture: \{ relies: lotA\.achatsRelies/.test(an), 'A7 un lot n’a plus de « Relier un achat » global : la couverture remplace le lien unique');
  dit(/if \(ok && !cible\._autre && !cible\._lot && ouvrirSuite\(cible, a\)\) return;/.test(Cs), 'A7b la feuille ouverte sur un article du lot ne saute pas à une autre vente');
  dit(/lot: lotPourVue\(o\), relierLot:/.test(Cs) && /lot: x\.site === 'vinted' && o \? lotPourVue\(o\) : null/.test(Cs), 'A7c « À envoyer » et « En route » portent l’achat de chaque article');
  const lv = sansCom(lire('src/natif/ecrans/liensVente.jsx'));
  dit(/const a = r\.achat && !r\.achat\.lot \? r\.achat : null;/.test(lv), 'A7d le volet ne redit pas un « Achat » global pour un lot');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const s = lire(`src/i18n/langues/${l}/venteLot29.js`);
    const k = ['lot30.colis', 'lot30.achete', 'lot30.aSaisir', 'lot30.couverture', 'lot30.relieLot', 'lot30.relieLotPrix', 'lot30.pourquoi', 'lot30.prorata', 'lot30.egal', 'lot30.poserNum'].filter((x) => !s.includes(`"${x}"`));
    dit(!k.length && /"lot30\.n": \{"one"/.test(s), `A8 textes de la fiche d’un lot en ${l}`, k.join(', '));
  }
  console.log(`\n${verts} ✅ · ${rouges} ❌`);
  process.exit(rouges ? 1 : 0);
})();
