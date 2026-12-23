// ════════════════════════════════════════════════════════════════════════════
//  eBay SANS « MEILLEURE HEURE » (23 déc. 2026, lot ebay-innov)
//        node scripts/audit-sans-meilleure-heure-ebay.cjs           (+ mutations : le retour de chaque morceau ⇒ ROUGE)
//  Décision de Julien : AUCUNE suggestion « où » ni « quand » ça se vend. Côté eBay, ont été retirés : le module
//  src/ebay/meilleureHeure.js (heures de vente comptées, prochaine meilleure heure), le groupe « Tes heures de vente eBay »
//  de l'espace eBay et la case « Programmer à la meilleure heure » du formulaire. Ce qui en restait d'utile (l'heure de
//  Paris d'un instant, les commandes d'un compte) vit dans src/ebay/commandesCompte.js, sans aucun classement d'heures.
//  La programmation que LUI choisit (date et heure qu'il pose) n'est pas visée.
//  Le code est jugé SANS ses commentaires.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };
const sansCom = (s) => String(s || '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const fichiers = [];
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'langues') w(p); } else if (/\.(jsx?|mjs)$/.test(f.name)) fichiers.push(p); } })(path.join(RACINE, 'src'));
fichiers.push(path.join(RACINE, 'api', 'ebay.js'));

dit(lire('src/ebay/meilleureHeure.js') === null, 'M1 le module src/ebay/meilleureHeure.js n’existe plus');
const imports = fichiers.filter((f) => fs.existsSync(f) && /from\s+['"][^'"]*ebay\/meilleureHeure(\.js)?['"]|from\s+['"]\.\.?\/meilleureHeure\.js['"]/.test(sansCom(fs.readFileSync(f, 'utf8'))) && /[\\/]ebay[\\/]|Ebay/.test(f));
dit(!imports.length, 'M2 aucun fichier eBay n’importe une « meilleure heure »', imports.map((f) => path.relative(RACINE, f)).join(', '));
const MOTS = /\b(heuresDeVente|prochaineMeilleureHeure|HeuresVenteEbay|heureAuto|analyseHeures)\b|data-ebh-(programmer|meilleure|heure|rien|peu)|tr\(\s*'ebh\.(meilleureHeure|meilleurJour|programmer|peu|peuForm|aucune|creneau|titre|pied)'/;
const ecrans = ['src/ecrans/Ebay.jsx', 'src/ebay/EspaceEbay.jsx'];
for (const e of ecrans) {
  const s = lire(e);
  const m = s && sansCom(s).match(MOTS);
  dit(s !== null && !m, `M3 ${e} : ni heures de vente classées, ni case « Programmer à la meilleure heure »`, m && m[0]);
}
const ailleurs = fichiers.filter((f) => /[\\/]src[\\/]ebay[\\/]/.test(f) && fs.existsSync(f) && MOTS.test(sansCom(fs.readFileSync(f, 'utf8'))));
dit(!ailleurs.length, 'M4 aucun autre écran eBay ne les remet', ailleurs.map((f) => path.relative(RACINE, f)).join(', '));
const cc = lire('src/ebay/commandesCompte.js');
dit(cc && /export function heureJourParis/.test(cc) && /export function commandesDuCompte/.test(cc) && !/seuleEnTete|enTete\(|meilleur/i.test(sansCom(cc)), 'M5 ce qui reste (heure de Paris, commandes d’un compte) ne classe aucune heure');

const MUTATIONS = {
  module: (d) => fs.writeFileSync(path.join(d, 'src/ebay/meilleureHeure.js'), 'export function heuresDeVente() { return null; }\n'),
  case: (d) => { const f = path.join(d, 'src/ecrans/Ebay.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const X = () => <label data-ebh-programmer="0"/>;\n'); },
  espace: (d) => { const f = path.join(d, 'src/ebay/EspaceEbay.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport function HeuresVenteEbay() { return null; }\n"); },
  import: (d) => { const f = path.join(d, 'src/ebay/EspaceEbay.jsx'); fs.writeFileSync(f, "import { heureJourParis } from './meilleureHeure.js';\n" + fs.readFileSync(f, 'utf8')); },
  classement: (d) => { const f = path.join(d, 'src/ebay/commandesCompte.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const meilleurCreneau = (c) => c;\n'); },
};
if (!process.env.RACINE) {
  for (const [nom, f] of Object.entries(MUTATIONS)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'smh-'));
    try {
      fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/[\\/]langues[\\/]/.test(s) });
      fs.mkdirSync(path.join(d, 'api')); fs.copyFileSync(path.join(RACINE, 'api/ebay.js'), path.join(d, 'api/ebay.js'));
      fs.mkdirSync(path.join(d, 'scripts')); fs.copyFileSync(__filename, path.join(d, 'scripts', path.basename(__filename)));
      f(d);
      let rouge = false;
      try { execFileSync(process.execPath, [path.join(d, 'scripts', path.basename(__filename))], { env: { ...process.env, RACINE: d }, stdio: 'ignore' }); } catch (_) { rouge = true; }
      dit(rouge, `mutation « ${nom} » ⇒ ROUGE`);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
}
console.log(`\n${ko ? '❌' : '✅'} audit-sans-meilleure-heure-ebay : ${n - ko}/${n} verts`);
process.exit(ko ? 1 : 0);
