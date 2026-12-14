// ════════════════════════════════════════════════════════════════════════════
//  LE CSS MORT DE LA FEUILLE DU DÉMARRAGE (10 déc. 2026, lot chargement-rapide)
//
//  Mesuré (scripts/bancs/_css-par-fichier.cjs) : `App.css` portait 4,3 Mo de règles, dont 11 % servent au premier écran ; le
//  plus lourd venait des designs ABANDONNÉS (fusion, minéral, premium, verre, studio…) — v4 est le seul design.
//
//  Méthode (prudente, en trois temps) :
//   1. `--liste` : les fichiers source qui forment `App-*.css` (lus dans un build `VRM_CARTES=1`, `--vrm-src`) ; chaque sélecteur
//      de leurs règles est ÉLARGI (scripts/_css-selecteurs.cjs : état, survol, structure, racine, attributs retirés ; une classe
//      par composé ; classes posées par du code jamais exigées) ;
//   2. les ROBOTS de l'app tournent avec `-r scripts/bancs/_css-collecte.cjs` (chaque écran, sous-page, feuille, bouton, 390 et
//      1512, sombre et clair…) : l'union des sélecteurs élargis qui ont trouvé un élément est gardée (CSS_VUS) ;
//   3. `--ecrire FICHIER=src/x.css` : une règle dont AUCUN sélecteur élargi n'a été vu est retirée ; dans une liste (« a, b »),
//      un sélecteur jamais vu est retiré seul, sauf si la liste porte un préfixe de moteur (-webkit-…) : une liste qu'un moteur
//      refuse est jetée en entier, la raccourcir la ferait revivre. @keyframes, @font-face… : jamais touchés.
//  Rien n'est jugé sur le texte : `styles-identiques` (styles calculés avant/après, chaque écran, 390/1512, clair/sombre) et
//  l'écart de pixels des captures sont la preuve.
//    node scripts/css-morte.cjs --liste <dist-cartes> <sortie-dir>
//    CSS_VUS=<vus.json>[,<vus2.json>] node scripts/css-morte.cjs --rapport <sortie-dir>
//    CSS_VUS=… FICHIER=src/design/fusion.css node scripts/css-morte.cjs --ecrire <sortie-dir>
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const S = require('./_css-selecteurs.cjs');
const RACINE = S.RACINE;
const [mode, a1, a2] = process.argv.slice(2);

function fichiersApp(distCartes) {
  const dir = path.join(distCartes, 'assets');
  const app = fs.readdirSync(dir).filter((f) => /^App-[\w-]+\.css$/.test(f));
  const out = [];
  for (const f of app) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/--vrm-src:\s*"([^"]+)"/g)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

if (mode === '--liste') {
  const sortie = a2; fs.mkdirSync(sortie, { recursive: true });
  const fichiers = fichiersApp(a1).filter((f) => fs.existsSync(path.join(RACINE, f)));
  const imper = S.classesImperatives();
  const uniques = new Set(); const regles = [];
  for (const f of fichiers) { const { regles: r } = S.reglesDe(path.join(RACINE, f), imper); for (const x of r) { regles.push(x); for (const s of x.sels) uniques.add(s.g); } }
  fs.writeFileSync(path.join(sortie, 'fichiers.json'), JSON.stringify(fichiers, null, 1));
  fs.writeFileSync(path.join(sortie, 'selecteurs.json'), JSON.stringify([...uniques]));
  const octets = regles.reduce((a, r) => a + r.octets, 0);
  console.log(`${fichiers.length} fichiers dans App.css · ${regles.length} règles (${Math.round(octets / 1024)} Ko de source) · ${uniques.size} sélecteurs élargis · ${imper.size} classes/attributs posés par du code`);
  process.exit(0);
}

const vus = new Set();
for (const f of String(process.env.CSS_VUS || '').split(',').filter(Boolean)) for (const s of JSON.parse(fs.readFileSync(f, 'utf8'))) vus.add(s);
const sortie = a1;
const fichiers = JSON.parse(fs.readFileSync(path.join(sortie, 'fichiers.json'), 'utf8'));
const imper = S.classesImperatives();
const MOTEUR = /-(webkit|moz|ms|o)-/i;
// Le design EN SERVICE (v4, bâti sur natif / v3 / v2) : un oubli du balayage y coûterait un écran abîmé. On n'y retire une règle
// que si elle est AUSSI morte au texte : elle exige une classe qu'AUCUN fichier de code n'écrit (ni entière, ni par un préfixe
// construit). Les anciens designs abandonnés (fusion, minéral, premium, verre, studio…) suivent le balayage seul.
// Seules les feuilles des DIRECTIONS ABANDONNÉES (nommées ci-dessous, d'après leur en-tête : Fusion 2 nov., Minéral, Premium 8 nov.,
// Design 2026 7 nov., Vitrine 31 oct., v36 visuel 6 nov., Système 13 nov., refontes du 14 nov., Studio bleu clair 14 nov., Verre
// dépoli 15 nov. — toutes remplacées par « VRM natif » le 19 nov., puis v4 le 9 déc.) suivent le balayage seul. Toute autre feuille
// (un écran, une fonction : e-mails, dépôt, scanner, facture…) est protégée comme le design en service.
const ANCIENNES = [
  /^src\/design\/(fusion|jetons|favoris|studio-[\w-]+|verre-[\w-]+|ventes-verre)\.css$/,
  /^src\/styles-(mineral|premium|design-2026|mobile-studio|captures|visuel|visuel-2|vitrine|finition|journee-mieux|systeme|refonte-ms|listes|journee-v2|ventes-achats-visuel)\.css$/,
  /^src\/plateformes\/plateformes\.css$/,
];
const PROTEGE = (f) => process.env.TOUT_PROTEGE === '1' || !ANCIENNES.some((re) => re.test(f));
const jetons = (() => {
  const s = new Set();
  const fichiers = [...S.marcher(path.join(RACINE, 'src'), /\.(jsx?|mjs|tsx?|html)$/), ...S.marcher(path.join(RACINE, 'public'), /\.(js|mjs|html)$/), path.join(RACINE, 'index.html'), path.join(RACINE, 'vite.config.js'), ...S.marcher(path.join(RACINE, 'scripts'), /^_?(sections-differees|selecteurs-ranges|decouper-app).*\.cjs$/)].filter((f) => fs.existsSync(f));
  for (const f of fichiers) for (const m of fs.readFileSync(f, 'utf8').matchAll(/[A-Za-z_][\w-]*/g)) s.add(m[0]);
  return s;
})();
const prefixes = [...imper].filter((x) => x[0] === '^').map((x) => x.slice(1)).concat(['vrm-', 'n-', 'is-']).filter((p) => p.length >= 2);
// classes EXIGÉES par le sélecteur d'origine (hors :not/:is/:where/:has…, hors attributs)
function exigees(sel) { let s = sel.replace(/\[[^\]]*\]/g, ' '); let p; do { p = s; s = s.replace(/:[a-z-]+\([^()]*\)/gi, ' '); } while (s !== p); return [...s.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((m) => m[1]); }
// mort AU TEXTE : une classe exigée n'est écrite nulle part dans le code, même par un préfixe construit EXPLICITE (« vrm-day- » + x).
// (Les préfixes trop larges « vrm- », « n- » ne sauvent rien ici : seul un préfixe vu collé à une variable compte, sauf eux.)
// (10 déc. nuit) Une classe d'ÉTAT (is-…, sans-…, actif…) n'en décide jamais : elle se construit souvent d'un préfixe trop large
// pour être suivi (`is-${x.cle}` de CascadeVente.jsx : is-frais, is-emballage, is-benefice — trois règles retirées à tort, vues
// par `audit-cout-vente` E5). Seule une classe de COMPOSANT absente du code rend une règle morte au texte.
const morteAuTexte = (sel) => exigees(sel).some((c) => !S.ETAT.test(c) && !jetons.has(c) && !prefixes.filter((p) => !['vrm-', 'n-', 'is-'].includes(p)).some((p) => c.startsWith(p)));

// Les classes VUES dans le balayage (au moins) : chaque classe d'un sélecteur élargi qui a trouvé un élément était dans la page.
const classesVues = new Set();
for (const g of vus) for (const m of g.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classesVues.add(m[1]);
// (10 déc.) Garde des feuilles anciennes : une règle d'une direction abandonnée peut encore habiller un composant VIVANT que le
// balayage n'a pas fait apparaître (ex. la carte « Sans achat relié », `vrm-aar-*`, qui n'existe qu'avec une file de ventes
// sans prix d'achat). Une règle qui exige une classe ÉCRITE dans le code mais JAMAIS vue au balayage est donc gardée : on ne
// retire que les combinaisons de composants vus (un ancien habillage autour d'eux) et ce que le code n'écrit plus.
const composantJamaisVu = (sel) => exigees(sel).some((c) => !classesVues.has(c) && (jetons.has(c) || prefixes.filter((p) => !['vrm-', 'n-', 'is-'].includes(p)).some((p) => c.startsWith(p))));

function trier(fichier, ecrire) {
  const abs = path.join(RACINE, fichier);
  const { racine } = S.reglesDe(abs, imper);
  let mortes = 0, partielles = 0;
  racine.walkRules((r) => {
    if (r.parent && r.parent.type === 'atrule' && /keyframes$/i.test(r.parent.name)) return;
    const sels = r.selectors || [];
    const vivants = sels.filter((s) => { let g; try { g = S.elargir(s, imper); } catch (_) { g = '*'; } return g === '*' || vus.has(g) || (PROTEGE(fichier) ? !morteAuTexte(s) : composantJamaisVu(s)); });
    if (vivants.length === sels.length) return;
    if (!vivants.length) { mortes++; r.remove(); return; }
    if (sels.some((s) => MOTEUR.test(s))) return;
    partielles++; r.selectors = vivants;
  });
  // @media/@supports/@container vidés.
  // (un @layer vidé RESTE : la première apparition d'une couche fixe son rang dans la cascade)
  let vide = true; while (vide) { vide = false; racine.walkAtRules((x) => { if (/^(media|supports|container)$/i.test(x.name) && x.nodes && !x.nodes.some((n) => n.type !== 'comment')) { x.remove(); vide = true; } }); }
  const avant = fs.readFileSync(abs, 'utf8'), apres = racine.toString();
  if (ecrire && apres !== avant) fs.writeFileSync(abs, apres);
  return { fichier, avant: avant.length, apres: apres.length, mortes, partielles };
}

if (mode === '--rapport' || mode === '--ecrire') {
  if (!vus.size) { console.log('CSS_VUS vide : rien ne peut être jugé'); process.exit(2); }
  const cibles = mode === '--ecrire' ? String(process.env.FICHIER || '').split(',').filter(Boolean) : fichiers;
  if (mode === '--ecrire' && !cibles.length) { console.log('FICHIER=src/… exigé'); process.exit(2); }
  const l = cibles.map((f) => trier(f, mode === '--ecrire'));
  l.sort((a, b) => (b.avant - b.apres) - (a.avant - a.apres));
  for (const r of l.slice(0, Number(process.env.TOP || 400))) if (r.avant !== r.apres) console.log(`${String(Math.round((r.avant - r.apres) / 1024)).padStart(5)} / ${String(Math.round(r.avant / 1024)).padStart(4)} Ko  ${String(Math.round(100 * (r.avant - r.apres) / r.avant)).padStart(3)} %  ${r.fichier}  (${r.mortes} règles, ${r.partielles} listes raccourcies)`);
  const A = l.reduce((x, r) => x + r.avant, 0), B = l.reduce((x, r) => x + r.apres, 0);
  console.log(`\n${l.length} fichiers · source ${Math.round(A / 1024)} Ko → ${Math.round(B / 1024)} Ko · ${vus.size} sélecteurs élargis vus`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(l, null, 1));
}
