#!/usr/bin/env node
// UNE RÈGLE « LE MÊME ARTICLE » (1er janv. 2027, CLAUDE.md §5) : même N° ou même FICHIER photo = un article, partout où VRM en compte
// (Aujourd'hui, Annonces, Stock, valeur du stock, inventaire, autres sites). Les vrais modules sont exécutés ; `mutations` : la règle affaiblie rougit.
'use strict';
const path = require('path'), fs = require('fs'), esbuild = require('esbuild');
const R = path.join(__dirname, '..');
let ko = 0, muet = false; const dit = (c, t, d) => { if (!c) ko++; if (!muet) console.log(`${c ? '✅' : '❌'} ${t}${c || d === undefined ? '' : ' — ' + JSON.stringify(d)}`); };
async function charger(mut) {
  const plugins = mut ? [{ name: 'm', setup(b) { b.onLoad({ filter: /memeArticle\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'), t = s.replace(mut[0], mut[1]); if (s === t) throw new Error('mutation sans effet'); return { contents: t, loader: 'js' }; }); } }] : [];
  const r = await esbuild.build({ stdin: { contents: ['articles/memeArticle', 'articles/modele', 'stockAnnonces', 'stockRegles', 'stockValeurAffiche', 'vuesFavoris', 'enLigneSites', 'coutVente'].map((f) => `export * from './src/${f}.js';`).join('\n'), resolveDir: R }, bundle: true, format: 'cjs', write: false, platform: 'node', logLevel: 'error', plugins });
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}
const cle = (n) => String(n || '').trim().toUpperCase(), clePhoto = (u) => (u ? String(u).split('?')[0] : '');
function juger(M) {
  const u = (k) => `https://photos.invalide/${k}.jpg?s=1`;
  // A même N° · B deux N° · C sans N° · D il a dit « pas un doublon » · E N° posé en plusieurs exemplaires · F même modèle, autre fichier · G même N°, deux photos.
  const L = [['1', 'A', '501', 'x'], ['2', 'A', '501', 'y'], ['3', 'B', '502', 'x'], ['4', 'B', '503', 'y'], ['5', 'C', '', 'x'], ['6', 'C', '', 'y'], ['7', 'D', '504', 'x'], ['8', 'D', '505', 'y'], ['9', 'E', '506', 'x'], ['10', 'E', '507', 'y'], ['11', 'F1', '508', 'x'], ['12', 'F2', '509', 'x'], ['13', 'G1', '510', 'x'], ['14', 'G2', '510', 'y']];
  const opts = { cle, refus: { '7,8': '2026-12-30' }, exemplaires: new Set(['506', '507']) }, VRAI = 10;
  const fiches = Object.fromEntries(L.filter((l) => l[2]).map(([id, , n]) => [id, { numero: n }]));
  dit(new Set(M.clesMemeArticle(L.map(([id, p, n]) => ({ id, numero: n, photos: [p] })), opts)).size === VRAI, '14 annonces, 10 articles : même N° ou même fichier, sauf ce qu’il a dit');
  const mod = M.construireArticles({ annonces: L.map(([id, p, , c]) => ({ site: 'vinted', id, compte: c, etat: 'enligne', prix: 10, photo: u(p), titre: 'Le même titre' })), fiches, aVinted: true, clePhoto, ...opts });
  const C = M.compterArticles(mod.articles, { cle });
  dit(C.tous.enligne === VRAI && C.vinted.enligne === VRAI, 'Annonces : 10 en ligne', C.tous.enligne);
  dit(C.tous.enligneAnnonces === 14, 'Annonces : les 14 annonces restent dites à côté', C.tous.enligneAnnonces);
  dit(mod.articles.some((a) => a.numero === '502') && mod.articles.some((a) => a.numero === '503'), 'les deux N° d’un même fichier gardent chacun leur rangée (deux cartons possibles)');
  const V = M.valeurStockAffiche(mod.articles); dit(V.n === VRAI && V.centimes === VRAI * 1000, 'valeur en vente : un article compte une fois', V);
  const it = ([id, p]) => ({ id, title: 'Le même titre', photo: u(p), price: { amount: '10' } });
  const aa = M.annoncesActuelles({ vinted: ['x', 'y'].map((c) => ({ uid: c, nom: c, ok: true, enLigne: L.filter((l) => l[3] === c).map(it), aConfirmer: [], masquees: [] })), numeros: fiches, ebay: { liste: [], illisibles: [] }, lbc: [], vendus: new Set(), clePhoto, ...opts });
  dit(M.partagerParEtat(aa.articles).enLigne.length === VRAI, 'Stock : 10 articles en ligne', aa.articles.length);
  const su = M.unParArticle(L.filter((l) => l[2]).map(([id, p, n]) => ({ id, numero: n, photo: u(p) })), { clePhoto, ...opts }); dit(su.length === VRAI - 1, 'Stock, à ranger : les 9 numérotés', su.length);
  const eb = M.construireArticles({ annonces: [1, 2].map((i) => ({ site: 'ebay', id: 'e' + i, compte: 'e', etat: 'enligne', prix: 10, photo: u('Z') })), clePhoto, cle });
  const pub = { ...M.vuesFavorisEnLigne(eb.articles, null, { manqueSites: [] }), at: Date.now() }; dit(M.enLigneTousSites({ vinted: VRAI, pub }).valeur === VRAI + 1, 'Aujourd’hui : deux annonces eBay au même fichier = 1 de plus', M.enLigneTousSites({ vinted: VRAI, pub }));
  const un = M.unParMemeArticle(L, ([id, p, n]) => ({ id, numero: n, photos: [p] }), opts, (l) => l[0] === '4'); dit(un.length === VRAI && un.some((l) => l[0] === '4'), 'inventaire : un article une fois, représenté par la fiche au prix d’achat connu', un.length);
  dit(M.clesMemeArticle([{ id: '1' }, { id: '2' }, { id: '3', photos: [''] }], opts).length === 3 && new Set(M.clesMemeArticle([{ id: '1' }, { id: '2' }, { id: '3', photos: [''] }], opts)).size === 3, 'sans N° ni photo lue : rien n’est réuni (jamais par ressemblance)');
}
(async () => {
  juger(await charger());
  const src = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'); dit(/online=new Set\(clesMemeArticle\(enLigneLues,memeOpts\)\)\.size/.test(src), 'la coque (Aujourd’hui, widget) compte par la même règle');
  for (const [nom, a, b] of [['la photo ne réunit plus', "lie(i, j); if (!non.length) break;", ''], ['le N° ne réunit plus', 'if (parNum.has(k)) lie(i, parNum.get(k)); else parNum.set(k, i);', ''], ['ses refus oubliés', 'if (!refuse(x, A[j]))', 'if (true)'], ['ses exemplaires oubliés', 'if (plusieurs(x)) return;', '']]) {
    const avant = ko; muet = true; juger(await charger([a, b])); muet = false; const rouges = ko - avant; ko = avant; dit(rouges > 0, `mutation « ${nom} » ⇒ rouge (${rouges})`);
  }
  console.log(ko ? `❌ ${ko} rouge(s)` : '✅ une seule règle'); process.exit(ko ? 1 : 0);
})();
