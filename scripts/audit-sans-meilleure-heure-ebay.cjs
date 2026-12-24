// ════════════════════════════════════════════════════════════════════════════
//  eBay SANS « MEILLEURE HEURE » (23 déc. 2026, lot ebay-innov)
//        node scripts/audit-sans-meilleure-heure-ebay.cjs           (+ mutations : le retour de chaque morceau ⇒ ROUGE)
//  Décision de Julien : AUCUNE suggestion « où » ni « quand » ça se vend. Côté eBay, ont été retirés : le module
//  src/ebay/meilleureHeure.js (heures de vente comptées, prochaine meilleure heure), le groupe « Tes heures de vente eBay »
//  de l'espace eBay et la case « Programmer à la meilleure heure » du formulaire. Ce qui en restait d'utile (l'heure de
//  Paris d'un instant, les commandes d'un compte) vit dans src/ebay/commandesCompte.js, sans aucun classement d'heures.
//  La programmation que LUI choisit (date et heure qu'il pose) n'est pas visée.
//  (24 déc., sans-meilleure-heure) Section V — VINTED, dans l'app : « meilleure heure » de « Programmer » (src/meilleureHeure/),
//  « meilleures heures » sous chaque compte de « Republier » (et leur ligne `vrm_heures_vente` pour le panneau), « Au meilleur
//  moment » (src/iaConseils/meilleuresHeures.js, mode « meilleur » de « Publier un groupe »), l'heure désignée de « Mes
//  chiffres ». Section D — l'écran « délai de vente par site » (src/VitesseSites.jsx : fiche, « Publier ailleurs », Argent).
//  Rien de tout cela ne doit revenir : ni module, ni composant, ni attribut, ni clé de texte, ni « Quoi de neuf ».
//  L'extension est gardée à part (audit-ext-conseils H7/H8, train ext 18).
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

// ── V · VINTED (app) : plus de « meilleure heure » ni de « meilleur moment » ──
const lireSc = (f) => { try { return sansCom(fs.readFileSync(f, 'utf8')); } catch (_) { return ''; } };
dit(!fs.existsSync(path.join(RACINE, 'src/meilleureHeure')) && lire('src/iaConseils/meilleuresHeures.js') === null, 'V1 ni src/meilleureHeure/ ni src/iaConseils/meilleuresHeures.js');
const MOTS_V = /\b(MeilleureHeure|useMeilleureHeure|HeuresCompte|useHeuresComptes|ChoixMeilleurMoment|meilleuresHeures|meilleureHeureCompte|meilleuresHeuresParCompte|prochainMomentParis|meilleureHeure)\b|vrm_heures_vente|data-mhc|data-ia3-mm|data-meilleure-heure|data-mh-|from\s+['"][^'"]*meilleureHeure\/|tr\(\s*['"`](mh|mhc|ia3\.mm)\.|ia3\.pg\.mode\.meilleur/;
const restesV = fichiers.filter((f) => /[\\/]src[\\/]/.test(f)).map((f) => { const m = lireSc(f).match(MOTS_V); return m ? `${path.relative(RACINE, f)} (${m[0]})` : null; }).filter(Boolean);
dit(!restesV.length, 'V2 aucun écran de l’app ne propose une « meilleure heure » (Programmer, Republier, Mes chiffres, IA)', restesV.join(', '));
const pg = lireSc(path.join(RACINE, 'src/iaConseils/publierGroupe.js'));
dit(/export const MODES = Object\.freeze\(\[/.test(pg) && !/export const MODES = Object\.freeze\(\[[^\]]*'meilleur'/.test(pg), 'V3 « Publier un groupe » n’a plus de mode « au meilleur moment »');
const rp = lireSc(path.join(RACINE, 'src/RepubProgramme.jsx'));
dit(/<input type="datetime-local" data-rp-heure=""/.test(rp), 'V4 « Programmer » garde SON champ date et heure');

// ── D · plus d'écran « délai de vente par site » ──
dit(lire('src/VitesseSites.jsx') === null && lire('src/vitesseSites.js') === null, 'D1 ni src/VitesseSites.jsx ni src/vitesseSites.js');
const MOTS_D = /\b(VitesseModele|VitesseModeleCoque|VitesseParSiteCarte|useSourcesVitesse|sourcesVitesse|vitessesParModele|vitesseDuModele)\b|data-stats-carte="vitesse-sites"|data-vit-|from\s+['"][^'"]*VitesseSites|tr\(\s*['"`]vit\./;
const restesD = fichiers.filter((f) => /[\\/]src[\\/]/.test(f)).map((f) => { const m = lireSc(f).match(MOTS_D); return m ? `${path.relative(RACINE, f)} (${m[0]})` : null; }).filter(Boolean);
dit(!restesD.length, 'D2 ni la fiche, ni « Publier ailleurs », ni Argent ne montrent un délai de vente par site', restesD.join(', '));

// ── L · les textes et « Quoi de neuf » ──
const textesFr = [];
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name === 'fr') w(p); } else if (/^fr[\w-]*\.js$/.test(f.name) || /[\\/]fr[\\/]/.test(p)) textesFr.push(p); } })(path.join(RACINE, 'src/i18n/langues'));
const CLES = /["'](mh|mhc|ia3\.mm|vit)\.[\w.-]+["']\s*:|["']ia3\.pg\.mode\.meilleur["']\s*:/;
const restesL = textesFr.map((f) => { const m = sansCom(fs.readFileSync(f, 'utf8')).match(CLES); return m ? `${path.relative(RACINE, f)} (${m[0]})` : null; }).filter(Boolean);
dit(!restesL.length, 'L1 aucune clé de texte « meilleure heure » / « délai de vente par site » en français', restesL.join(', '));
const nv = lireSc(path.join(RACINE, 'src/nouveautes.js'));
const idsRetires = ['heures-par-compte', 'vitesse-par-site'].filter((id) => nv.includes(`id: '${id}'`));
dit(nv.length > 0 && !idsRetires.length && !/titre: '[^']*meilleur moment/.test(nv), 'L2 « Quoi de neuf » n’annonce plus ces fonctions retirées', idsRetires.join(', '));

const MUTATIONS = {
  module: (d) => fs.writeFileSync(path.join(d, 'src/ebay/meilleureHeure.js'), 'export function heuresDeVente() { return null; }\n'),
  case: (d) => { const f = path.join(d, 'src/ecrans/Ebay.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const X = () => <label data-ebh-programmer="0"/>;\n'); },
  espace: (d) => { const f = path.join(d, 'src/ebay/EspaceEbay.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport function HeuresVenteEbay() { return null; }\n"); },
  import: (d) => { const f = path.join(d, 'src/ebay/EspaceEbay.jsx'); fs.writeFileSync(f, "import { heureJourParis } from './meilleureHeure.js';\n" + fs.readFileSync(f, 'utf8')); },
  classement: (d) => { const f = path.join(d, 'src/ebay/commandesCompte.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const meilleurCreneau = (c) => c;\n'); },
  'v-programmer': (d) => { const f = path.join(d, 'src/RepubProgramme.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport const X = (r) => <MeilleureHeure r={r}/>;\n"); },
  'v-comptes': (d) => { const f = path.join(d, 'src/natif/ecrans/RepublierPriorite.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const Y = () => <div data-mhc="ok"/>;\n'); },
  'v-module': (d) => { fs.mkdirSync(path.join(d, 'src/meilleureHeure'), { recursive: true }); fs.writeFileSync(path.join(d, 'src/meilleureHeure/meilleureHeure.js'), 'export const SEUIL_VENTES = 30;\n'); },
  'v-moment': (d) => { const f = path.join(d, 'src/iaConseils/IaConseils.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport function ChoixMeilleurMoment() { return <p>{tr('ia3.mm.titre')}</p>; }\n"); },
  'v-mode': (d) => { const f = path.join(d, 'src/iaConseils/publierGroupe.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("Object.freeze(['suite', ", "Object.freeze(['suite', 'meilleur', ")); },
  'v-chiffres': (d) => { const f = path.join(d, 'src/statsVendeur.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const meilleureHeure = (Q) => Q;\n'); },
  'v-champ': (d) => { const f = path.join(d, 'src/RepubProgramme.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<input type="datetime-local" data-rp-heure=""', '<input type="hidden" data-rp-heure=""')); },
  'd-argent': (d) => { const f = path.join(d, 'src/ecrans/Stats.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const Z = () => <VitesseParSiteCarte/>;\n'); },
  'd-fiche': (d) => { const f = path.join(d, 'src/PublierAilleurs.jsx'); fs.writeFileSync(f, "import { VitesseModele } from './VitesseSites.jsx';\n" + fs.readFileSync(f, 'utf8')); },
  'd-module': (d) => fs.writeFileSync(path.join(d, 'src/VitesseSites.jsx'), 'export default function VitesseParSiteCarte() { return null; }\n'),
  'l-cle': (d) => { fs.mkdirSync(path.join(d, 'src/i18n/langues/fr'), { recursive: true }); fs.writeFileSync(path.join(d, 'src/i18n/langues/fr/x.js'), 'export default {\n  "vit.carte.titre": "Délai de vente par site",\n};\n'); },
  'l-nouveaute': (d) => { const f = path.join(d, 'src/nouveautes.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("export const NOUVEAUTES = Object.freeze([\n", "export const NOUVEAUTES = Object.freeze([\n  { id: 'heures-par-compte', titre: 'x' },\n")); },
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
