#!/usr/bin/env node
// ÉVALUATION — CE QUE VRM PROPOSE SANS IA, PAR CHAMP (30 déc. 2026, lot creation-parfaite).
//   node scripts/eval-annonce-sans-ia.cjs           le tableau, champ par champ, catégorie par catégorie
// Julien : « publier n'importe quel article, peu importe la catégorie », « on ne peut pas se permettre la moindre erreur ».
// Un jeu INVENTÉ (aucune donnée de vendeur, rien de réel) : 24 articles dans 12 catégories. Pour chacun, ce que l'APPAREIL lit
// sur ses photos (le texte de l'étiquette par `TextDetector`, le code-barres par `BarcodeDetector`) et ce qui est attendu.
// On mesure la voie SANS IA, celle qui marche partout (src/publier/lecturesRegles.js, src/publier/isbn.js), sur un arbre de
// catégories INVENTÉ à la forme de celui de Vinted. Deux nombres par champ, jamais mélangés :
//   · JUSTE  : proposé et égal à l'attendu ;
//   · FAUX   : proposé et différent — le seul nombre qui doit rester à 0 (« mieux vaut un blanc qu'un faux », §5) ;
//   le reste est « laissé vide » (dit, à remplir par lui).
// ⚠️ L'IA (celle du navigateur, ou en ligne) n'est PAS mesurée ici : Chromium sans écran n'a pas le modèle de Chrome, et l'IA
//    en ligne vit sur le serveur, sur la clé de VRM (chaque appel coûte). Ce banc dit ce qu'il mesure, rien d'autre.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const NM = path.join(__dirname, '..', 'node_modules'), R = path.join(__dirname, '..');
const esbuild = require(path.join(NM, 'esbuild'));
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'eval-annonce-')), 'm.cjs');
fs.writeFileSync(out + '.entree.js', `export * from ${JSON.stringify(path.join(R, 'src/publier/lecturesRegles.js'))}; export * from ${JSON.stringify(path.join(R, 'src/publier/isbn.js'))};`);
esbuild.buildSync({ entryPoints: [out + '.entree.js'], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
const M = require(out);
let n = 0; const id = () => String(++n);
const F = (t) => ({ id: id(), t }), N = (t, e) => ({ id: id(), t, e });
const ARBRE = { racines: [
  N('Femmes', [N('Chaussures', [F('Baskets'), F('Bottes'), F('Sandales')]), N('Vêtements', [F('Robes'), F('Jeans'), F('Manteaux')]), N('Sacs', [F('Sacs à main')])]),
  N('Hommes', [N('Chaussures', [F('Baskets'), F('Mocassins')]), N('Vêtements', [F('T-shirts'), F('Sweats')]), N('Accessoires', [F('Montres')])]),
  N('Maison', [N('Cuisine', [F('Casseroles'), F('Vaisselle')]), N('Décoration', [F('Bougies'), F('Cadres')])]),
  N('Divertissement', [N('Livres', [F('Romans'), F('Bandes dessinées')]), N('Jeux vidéo', [F('Jeux'), F('Consoles')]), N('Musique', [F('Vinyles')])]),
  N('Électronique', [N('Téléphones', [F('Smartphones')]), N('Audio', [F('Casques')])]),
  N('Enfants', [N('Jouets', [F('Peluches'), F('Jeux de construction')])]),
] };
const MARQUES = ['Nike', 'Adidas', 'New Balance', 'Asics', 'Levi’s', 'Zara', 'Le Creuset', 'Sony', 'Apple', 'Nintendo', 'Lego', 'Casio', 'Yankee Candle', 'Gallimard', 'Dupuis'];
// ISBN valides INVENTÉS (clé de contrôle calculée) : 978-2-00000-001-? etc.
const cle13 = (b) => { let t = 0; for (let i = 0; i < 12; i++) t += Number(b[i]) * (i % 2 ? 3 : 1); return b + String((10 - (t % 10)) % 10); };
const I1 = cle13('978200000001'), I2 = cle13('979100000002'), I3 = cle13('978200000003');
const JEU = [
  { cat: 'Baskets', lu: 'NIKE AIR MAX 90 EU 42 US 8.5', a: { marque: 'Nike', taille: '42', categorie: 'Baskets' } },
  { cat: 'Baskets', lu: 'New Balance 550 made in vietnam pointure 41,5', a: { marque: 'New Balance', taille: '41,5', categorie: 'Baskets' } },
  { cat: 'Bottes', lu: 'bottes cuir taille 38', a: { marque: '', taille: '38', categorie: 'Bottes' } },
  { cat: 'Jeans', lu: "LEVI'S 501 W32 L34 jeans", a: { marque: 'Levi’s', taille: '', categorie: 'Jeans' } },
  { cat: 'Robes', lu: 'ZARA robe taille M 100% coton', a: { marque: 'Zara', taille: '', categorie: 'Robes' } },
  { cat: 'Manteaux', lu: 'manteau laine', a: { marque: '', taille: '', categorie: 'Manteaux' } },
  { cat: 'T-shirts', lu: 'adidas originals t-shirt size L', a: { marque: 'Adidas', taille: '', categorie: 'T-shirts' } },
  { cat: 'Sweats', lu: 'sweat capuche', a: { marque: '', taille: '', categorie: 'Sweats' } },
  { cat: 'Montres', lu: 'CASIO G-SHOCK montre water resist 200m', a: { marque: 'Casio', taille: '', categorie: 'Montres' } },
  { cat: 'Casseroles', lu: 'LE CREUSET casserole 20 cm', a: { marque: 'Le Creuset', taille: '', categorie: 'Casseroles' } },
  { cat: 'Bougies', lu: 'Yankee Candle bougie parfumée 623 g', a: { marque: 'Yankee Candle', taille: '', categorie: 'Bougies' } },
  { cat: 'Romans', lu: `roman Gallimard ISBN ${I1}`, codes: [I1], a: { marque: 'Gallimard', isbn: I1, categorie: 'Romans' } },
  { cat: 'Romans', lu: 'quatrième de couverture', codes: [I2], a: { isbn: I2, categorie: 'Romans' } },
  { cat: 'Bandes dessinées', lu: `Dupuis bande dessinée ISBN ${I3.slice(0, 3)}-${I3.slice(3)}`, a: { marque: 'Dupuis', isbn: I3, categorie: 'Bandes dessinées' } },
  { cat: 'Bandes dessinées', lu: 'ISBN 978-2-0000-0000-0', a: { isbn: '', categorie: 'Bandes dessinées' } },   // clé fausse ⇒ rien
  { cat: 'Jeux', lu: 'Nintendo Switch jeu PEGI 3', a: { marque: 'Nintendo', categorie: 'Jeux' } },
  { cat: 'Consoles', lu: 'console Sony 1TB', a: { marque: 'Sony', categorie: 'Consoles' } },
  { cat: 'Vinyles', lu: 'vinyle 33 tours', a: { marque: '', categorie: 'Vinyles' } },
  { cat: 'Smartphones', lu: 'Apple iPhone 12 128 Go smartphone', a: { marque: 'Apple', categorie: 'Smartphones' } },
  { cat: 'Casques', lu: 'SONY WH-1000XM4 casque', a: { marque: 'Sony', categorie: 'Casques' } },
  { cat: 'Peluches', lu: 'peluche ours', a: { marque: '', categorie: 'Peluches' } },
  { cat: 'Jeux de construction', lu: 'LEGO 10281 jeu de construction 8+', a: { marque: 'Lego', categorie: 'Jeux de construction' } },
  { cat: 'Sacs à main', lu: 'sac à main cuir', a: { marque: '', categorie: 'Sacs à main' } },
  { cat: 'Mocassins', lu: 'mocassins cuir pointure 43', a: { marque: '', taille: '43', categorie: 'Mocassins' } },
];
const champs = ['categorie', 'marque', 'taille', 'isbn'];
const t = Object.fromEntries(champs.map((c) => [c, { juste: 0, faux: 0, vide: 0, attendu: 0, fauxL: [] }]));
const cats = new Set();
for (const x of JEU) {
  cats.add(x.cat);
  const r = M.lecturesRegles({ texte: x.lu, arbre: ARBRE, marques: MARQUES });
  const p = { categorie: (r.categorie[0] || '').split(' > ').pop(), marque: r.marque, taille: r.taille, isbn: M.isbnDe({ texte: x.lu, codes: x.codes || [] }) };
  for (const c of champs) {
    if (!(c in x.a)) continue; const att = x.a[c] || ''; const o = t[c]; if (att) o.attendu++;
    if (!p[c]) { o.vide++; continue; }
    if (p[c] === att) o.juste++; else { o.faux++; o.fauxL.push(`${x.lu} ⇒ ${p[c]} (attendu « ${att} »)`); }
  }
}
console.log(`Jeu inventé : ${JEU.length} articles, ${cats.size} catégories. Voie SANS IA (texte et code-barres lus sur l’appareil).\n`);
console.log('champ        juste/attendus   faux   laissé vide');
for (const c of champs) { const o = t[c]; console.log(`${c.padEnd(12)} ${String(o.juste + '/' + o.attendu).padEnd(16)} ${String(o.faux).padEnd(6)} ${o.vide}`); for (const l of o.fauxL) console.log('   ✗ ' + l); }
const faux = champs.reduce((s, c) => s + t[c].faux, 0);
console.log(`\n${faux ? '❌' : '✅'} ${faux} valeur(s) fausse(s) proposée(s) — l’IA n’est pas mesurée ici (voir l’en-tête).`);
process.exit(faux ? 1 : 0);
