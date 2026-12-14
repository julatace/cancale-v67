#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « ANNONCES DISPARUES → REPUBLIÉE ? » — LA RÈGLE (src/republieeDisparue.js, 7 déc.)
//
//  §5 : « même avec 50 articles identiques, tu ne dois pas pouvoir te tromper ». On EXÉCUTE la vraie règle :
//   D1  50 paires IDENTIQUES disparues et 50 identiques republiées (même titre, marque, taille, prix, catégorie,
//       photos comptées) ⇒ pour CHACUNE : aucune identité ; les 50 candidates montrées, aucune « sûre »
//   D2  recreeDe sur UNE des 50 ⇒ cette annonce-là seulement est « sûre », les 49 autres restent de simples propositions
//   D3  photo EXACTE (même fichier) sur une seule ⇒ identité ; sur deux ⇒ plus d'identité
//   D4  marque différente ⇒ aucune suggestion ; taille différente ⇒ aucune ; aucun mot de modèle commun ⇒ aucune
//   D5  hors de la fenêtre (avant la lecture d'avant − 5 min, après + 30 min) ou date inconnue ⇒ aucune ;
//       « en vérification » (masquée) comprise
//   D6  SON « Non » retire la candidate ; la remplaçante prouvée d'une AUTRE annonce n'est jamais proposée
//   D7  SON « Oui » : le lien entre dans `vrm_repub_main` ; jamais par-dessus un lien vers une autre ; jamais deux
//       anciennes vers la même nouvelle
//   D8  N° à réécrire : seulement quand la nouvelle porte un N° posé à la main, différent
//   D9  l'écran n'écrit le lien que dans le geste de SON clic (source : aucune écriture de `vrm_repub_main` hors du clic)
//  `--prouve` : chaque mutation de la règle doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
let SRC = path.join(RACINE, 'src', 'republieeDisparue.js');
const MUTATIONS = {
  'ressemblance-identite': ["const identite = idents.length === 1 && !non[`${a}>${idents[0].id}`] ? idents[0].id : null;", "const identite = idents.length >= 1 ? idents[0].id : (annonces.length ? annonces[0].id : null);"],
  'marque-ignoree': ["if (differentSiConnus(anc.marque, x.marque)) continue;", ''],
  'taille-ignoree': ["if (differentSiConnus(anc.taille, x.taille)) continue;", ''],
  'sans-mot-commun': ["if (![...mx].some((w) => motsAnc.has(w))) continue;", ''],
  'sans-fenetre': ["if (!x.cree || x.cree < av - AVANT_MS || x.cree > t + APRES_MS) continue;", ''],
  'refus-ignore': ["    if (non[`${a}>${x.id}`]) continue;\n", ''],
  'lien-ecrase': ["if (cur && cur.nouvelId && String(cur.nouvelId) !== n) return null;", ''],
  'premiere-seulement': ["return { identite, pourquoi, candidates: out };", "return { identite, pourquoi, candidates: out.slice(0, 1) };"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ D\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let tmp = null;
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(SRC, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  tmp = path.join(os.tmpdir(), `republiee-${argMut}-${process.pid}.mjs`); fs.writeFileSync(tmp, s.split(M[0]).join(M[1])); SRC = tmp;
  process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };

(async () => {
  let src = SRC;
  if (!tmp) { src = path.join(os.tmpdir(), `republiee-${process.pid}.mjs`); fs.copyFileSync(SRC, src); process.on('exit', () => { try { fs.unlinkSync(src); } catch (_) {} }); }
  const R = await import('file://' + src);
  const T = Date.UTC(2026, 11, 7, 15, 0, 0), AV = T - 20 * 60e3;
  const ph = (k) => `https://images1.vinted.net/t/01_0${String(k).padStart(4, '0')}_Abcdefgh${String(k).padStart(4, '0')}/f800/1.jpeg`;
  const item = (id, o = {}) => ({ id, title: 'nike shox r4 noir', brand: 'Nike', size: '37,5', price: { amount: '49.0', currency_code: 'EUR' }, catalog_id: 1242, nPhotos: 6, created_at_ts: Math.floor((T + 60e3) / 1000), photos: [{ url: ph(id) }], ...o });
  const anc = (o = {}) => ({ titre: 'nike shox r4 noir', marque: 'Nike', taille: '37,5', prix: 49, categorie: '1242', nPhotos: 6, photos: [], ...o });
  const disp = (a) => ({ a: String(a), compte: '111', t: T, av: AV });

  console.log('D1 · 50 paires identiques');
  const nouvelles = Array.from({ length: 50 }, (_, i) => item(9000000 + i));
  let toutes = true, aucuneSure = true, aucuneIdent = true;
  for (let i = 0; i < 50; i++) {
    const r = R.republieeCandidates({ disparue: disp(8000000 + i), ancienne: anc(), dressing: nouvelles, recrees: {}, refus: {}, numeros: {} });
    if (r.candidates.length !== 50) toutes = false;
    if (r.candidates.some((c) => c.sure)) aucuneSure = false;
    if (r.identite !== null) aucuneIdent = false;
  }
  dit(aucuneIdent, 'D1 50 paires identiques ⇒ aucune identité pour aucune des 50 disparues');
  dit(aucuneSure && toutes, 'D1 les 50 candidates montrées à chaque fois, aucune « sûre », aucune élue');

  console.log('D2 · recreeDe');
  { const r = R.republieeCandidates({ disparue: disp(8000007), ancienne: anc(), dressing: nouvelles, recrees: { 9000031: '8000007' }, refus: {}, numeros: {} });
    dit(r.identite === '9000031' && r.pourquoi === 'recreeDe' && r.candidates[0].id === '9000031' && r.candidates.filter((c) => c.sure).length === 1, 'D2 recreeDe sur UNE ⇒ elle seule « sûre », en tête', JSON.stringify({ i: r.identite, n: r.candidates.length }));
    const r2 = R.republieeCandidates({ disparue: disp(8000008), ancienne: anc(), dressing: nouvelles, recrees: { 9000031: '8000007' }, refus: {}, numeros: {} });
    dit(r2.identite === null && !r2.candidates.some((c) => c.id === '9000031'), 'D2 la remplaçante prouvée de 8000007 n’est jamais proposée pour 8000008', JSON.stringify({ i: r2.identite, n: r2.candidates.length })); }

  console.log('D3 · photo exacte');
  { const d = nouvelles.map((x) => (x.id === 9000012 ? { ...x, photos: [{ url: ph(77) }] } : x));
    const r = R.republieeCandidates({ disparue: disp(8000001), ancienne: anc({ photos: [ph(77).replace('/f800/', '/f1600/')] }), dressing: d, recrees: {}, refus: {}, numeros: {} });
    dit(r.identite === '9000012' && r.pourquoi === 'photo', 'D3 le même fichier (autre taille) sur une seule ⇒ identité', JSON.stringify({ i: r.identite, p: r.pourquoi }));
    const d2 = d.map((x) => (x.id === 9000013 ? { ...x, photos: [{ url: ph(77) }] } : x));
    const r2 = R.republieeCandidates({ disparue: disp(8000001), ancienne: anc({ photos: [ph(77)] }), dressing: d2, recrees: {}, refus: {}, numeros: {} });
    dit(r2.identite === null && !r2.candidates.some((c) => c.sure), 'D3 le même fichier sur deux annonces ⇒ plus d’identité', JSON.stringify({ i: r2.identite })); }

  console.log('D4 · ce qui écarte');
  { const one = (o, a = {}) => R.republieeCandidates({ disparue: disp(8000002), ancienne: anc(a), dressing: [item(9100000, o)], recrees: {}, refus: {}, numeros: {} }).candidates.length;
    dit(one({ brand: 'Adidas' }) === 0, 'D4 marque différente ⇒ aucune suggestion');
    dit(one({ size: '42' }) === 0, 'D4 taille différente ⇒ aucune suggestion');
    dit(one({ title: 'Nike air max 90' }) === 0, 'D4 aucun mot de modèle commun (shox, r4 ≠ air, max, 90) ⇒ aucune suggestion');
    dit(one({ title: 'Nike Shox R4 black', price: { amount: '45.0' } }) === 1, 'D4 un mot de modèle commun, prix changé ⇒ proposée (le prix ne fait que ranger)'); }

  console.log('D5 · la fenêtre');
  { const one = (o) => R.republieeCandidates({ disparue: disp(8000003), ancienne: anc(), dressing: [item(9200000, o)], recrees: {}, refus: {}, numeros: {} }).candidates.length;
    dit(one({ created_at_ts: Math.floor((AV - 6 * 60e3) / 1000) }) === 0, 'D5 mise en ligne avant la lecture d’avant − 5 min ⇒ écartée');
    dit(one({ created_at_ts: Math.floor((T + 31 * 60e3) / 1000) }) === 0, 'D5 plus de 30 min après ⇒ écartée');
    dit(one({ created_at_ts: undefined }) === 0, 'D5 date inconnue ⇒ écartée (jamais devinée)');
    dit(one({ created_at_ts: Math.floor((T + 29 * 60e3) / 1000), is_hidden: true }) === 1, 'D5 « en vérification » (masquée) 29 min après ⇒ proposée'); }

  console.log('D6 · SON « Non »');
  { const r = R.republieeCandidates({ disparue: disp(8000004), ancienne: anc(), dressing: nouvelles.slice(0, 3), recrees: {}, refus: { '8000004>9000001': 'x' }, numeros: {} });
    dit(r.candidates.length === 2 && !r.candidates.some((c) => c.id === '9000001'), 'D6 « Non » retire CETTE candidate, les autres restent', JSON.stringify(r.candidates.map((c) => c.id))); }

  console.log('D7 · SON « Oui »');
  { const s = R.lienRepubliee({}, { ancienId: '8000005', nouvelId: '9000002', uid: '111', num: '247', at: 'X' });
    dit(s && s['8000005'] && s['8000005'].nouvelId === '9000002' && s['8000005'].num === '247' && s['8000005'].uid === '111', 'D7 le lien entre dans vrm_repub_main (uid, N°, nouvelle)', JSON.stringify(s));
    dit(R.lienRepubliee(s, { ancienId: '8000005', nouvelId: '9000003', uid: '111', num: '247' }) === null, 'D7 jamais par-dessus un lien vers une AUTRE annonce');
    dit(R.lienRepubliee(s, { ancienId: '8000006', nouvelId: '9000002', uid: '111', num: '250' }) === null, 'D7 jamais deux anciennes vers la même nouvelle'); }

  console.log('D8 · N° à réécrire');
  dit(JSON.stringify(R.numeroAReecrire({ numAncien: '247', ficheNouvelle: { numero: '312', manuelAt: 'x' } })) === '{"de":"247","vers":"312"}', 'D8 N° posé à la main, différent ⇒ « réécris »');
  dit(R.numeroAReecrire({ numAncien: '247', ficheNouvelle: { numero: '312', auto: true } }) === null, 'D8 N° automatique ⇒ rien (la reprise lui donne 247)');
  dit(R.numeroAReecrire({ numAncien: '247', ficheNouvelle: { numero: '0247', manuelAt: 'x' } }) === null, 'D8 le même N° ⇒ rien');

  console.log('D9 · l’écran');
  { const j = fs.readFileSync(path.join(RACINE, 'src', 'AlerteModeration.jsx'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const ecritures = (j.match(/save\(\s*CLE_LIENS/g) || []).length, dansClic = /const relier = \(/.test(j) && /onClick=\{\(\) => relier\(/.test(j);
    dit(ecritures === 1 && dansClic && !/useEffect\([^)]*CLE_LIENS/.test(j), 'D9 le lien n’est écrit que dans SON clic « Oui, c’est la même » (aucun effet ne l’écrit)', JSON.stringify({ ecritures, dansClic })); }

  console.log(ko ? `\n❌ republiée ? : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ republiée ? : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
