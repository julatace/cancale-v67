// ════════════════════════════════════════════════════════════════════════════
//  VINTED SANS « MEILLEURE HEURE » (23 déc. 2026, lot finitions-ebay — décision de Julien, « oui fais tout »)
//        node scripts/audit-sans-meilleure-heure.cjs           (+ mutations : le retour de chaque morceau ⇒ ROUGE)
//  Retirés de l'app : src/meilleureHeure/ (la « meilleure heure » sous « Programmer », les heures PAR COMPTE de
//  « Republier » et la ligne `vrm_heures_vente` publiée pour le panneau), src/iaConseils/meilleuresHeures.js
//  (« Au meilleur moment », et le mode « meilleur » de « Publier un groupe »), leurs textes et leurs « Quoi de neuf ».
//  Ce qui RESTE (et que cet audit exige) : le champ date et heure de la republication programmée — SON choix.
//  L'extension (panneau « Choisir » sous « Programmer », `heuresVenteCarte`) se retire dans le train ext 18 : elle n'est
//  pas jugée ici tant qu'elle n'est pas servie sans (l'agent du train l'ajoutera).
//  Le code est jugé SANS ses commentaires. Pendant eBay : scripts/audit-sans-meilleure-heure-ebay.cjs.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };
const sansCom = (s) => String(s || '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const rel = (f) => path.relative(RACINE, f);
const fichiers = [];
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'langues') w(p); } else if (/\.(jsx?|mjs)$/.test(f.name)) fichiers.push(p); } })(path.join(RACINE, 'src'));
const code = new Map(fichiers.map((f) => [f, sansCom(fs.readFileSync(f, 'utf8'))]));

// M1 les modules n'existent plus
dit(!fs.existsSync(path.join(RACINE, 'src/meilleureHeure')), 'M1 le dossier src/meilleureHeure/ n’existe plus');
dit(lire('src/iaConseils/meilleuresHeures.js') === null, 'M1 le module src/iaConseils/meilleuresHeures.js n’existe plus');
// M2 personne ne les importe
const imports = [...code].filter(([, s]) => /from\s+['"][^'"]*(\/meilleureHeure\/|\/meilleuresHeures(\.js)?['"])/.test(s)).map(([f]) => rel(f));
dit(!imports.length, 'M2 aucun fichier n’importe une « meilleure heure » de la republication', imports.join(', '));
// M3 aucun reste, nulle part dans l'app (noms des composants, des règles, attributs, ligne publiée)
const MOTS = /\b(MeilleureHeure|useMeilleureHeure|ChoixMeilleurMoment|meilleuresHeures|meilleuresHeuresParCompte|meilleureHeureCompte|useHeuresComptes|HeuresCompte|resumeHeures|prochainMomentParis|momentDansCreneau)\b|data-(mhc|meilleure-heure|mh-choisir|ia3-mm)\b|vrm_heures_vente|tr\(\s*['"](mh|mhc|ia3\.mm)\./;
const restes = [...code].map(([f, s]) => { const m = s.match(MOTS); return m ? `${rel(f)} (${m[0]})` : null; }).filter(Boolean);
dit(!restes.length, 'M3 aucune suggestion d’heure (composant, règle, attribut, ligne `vrm_heures_vente`) dans src/', restes.join(', '));
// M4 « Programmer » garde SON choix de l'heure, et lui seul
const rp = lire('src/RepubProgramme.jsx');
dit(rp !== null && /type="datetime-local"/.test(sansCom(rp)) && !/meilleur/i.test(sansCom(rp)), 'M4 « Programmer » : le champ date et heure reste (SON choix), aucune heure proposée à côté');
// M5 « Publier un groupe » : plus de mode « au meilleur moment »
const pg = lire('src/iaConseils/publierGroupe.js');
const modes = pg && /export const MODES = Object\.freeze\(\[([^\]]*)\]\)/.exec(sansCom(pg));
dit(modes && !/'meilleur'/.test(modes[1]) && /'date'/.test(modes[1]) && !/creneaux/.test(sansCom(pg)), 'M5 « Publier un groupe » : ni « au meilleur moment » ni créneaux tirés des ventes (« à une date » reste)', modes && modes[1]);
// M6 « Republier » : aucune heure sous les comptes
const prio = lire('src/natif/ecrans/RepublierPriorite.jsx'), ae = lire('src/ecrans/AnnoncesEgalite.jsx');
dit(prio !== null && ae !== null && !/\bheures\b/.test(sansCom(prio)) && !/heuresPrio|LiveStatsHeures/.test(sansCom(ae)), 'M6 « Republier » : aucune « meilleure heure » sous chaque compte');
// M7 ni textes, ni « Quoi de neuf »
const cles = ['fr', 'en', 'es', 'it', 'de'].map((l) => { const d = path.join(RACINE, 'src/i18n/langues', l); return fs.existsSync(d) ? fs.readdirSync(d).map((f) => fs.readFileSync(path.join(d, f), 'utf8')).join('\n') : ''; }).join('\n');
const clesRestes = cles.match(/^\s*"(mh|mhc|ia3\.mm)\.[^"]*"/m);
dit(!clesRestes, 'M7 aucun texte « meilleure heure » (mh.*, mhc.*, ia3.mm.*) dans les 5 langues', clesRestes && clesRestes[0]);
const nv = sansCom(lire('src/nouveautes.js') || '') + sansCom(lire('src/nouveautesLangues.js') || '');
dit(nv.length > 0 && !/'(meilleure-heure-republier|heures-par-compte)'/.test(nv) && !/meilleur moment/i.test(nv), 'M7 aucun « Quoi de neuf » ne l’annonce encore');

const MUTATIONS = {
  module: (d) => { fs.mkdirSync(path.join(d, 'src/meilleureHeure'), { recursive: true }); fs.writeFileSync(path.join(d, 'src/meilleureHeure/meilleureHeure.js'), 'export const x = 1;\n'); },
  conseil: (d) => fs.writeFileSync(path.join(d, 'src/iaConseils/meilleuresHeures.js'), 'export const x = 1;\n'),
  import: (d) => { const f = path.join(d, 'src/RepubProgramme.jsx'); fs.writeFileSync(f, "import { x } from './iaConseils/meilleuresHeures.js';\n" + fs.readFileSync(f, 'utf8')); },
  composant: (d) => { const f = path.join(d, 'src/iaConseils/IaConseils.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport function ChoixMeilleurMoment() { return null; }\n'); },
  ligne: (d) => { const f = path.join(d, 'src/statsVentes.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport const L = 'app_data?id=eq.vrm_heures_vente';\n"); },
  champ: (d) => { const f = path.join(d, 'src/RepubProgramme.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('type="datetime-local"').join('type="text"')); },
  mode: (d) => { const f = path.join(d, 'src/iaConseils/publierGroupe.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("Object.freeze(['suite', ", "Object.freeze(['suite', 'meilleur', ")); },
  compte: (d) => { const f = path.join(d, 'src/natif/ecrans/RepublierPriorite.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(', porte = null }', ', porte = null, heures = undefined }')); },
  texte: (d) => { const f = path.join(d, 'src/i18n/langues/fr/conseils.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('export default {', 'export default {\n  "mhc.phrase": "Ventes surtout le {jour}",')); },
  nouveaute: (d) => { const f = path.join(d, 'src/nouveautes.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport const Y = [{ id: 'heures-par-compte' }];\n"); },
};
if (!process.env.RACINE) {
  console.log('\n── mutations (chacune doit rougir) ──');
  for (const [nom, f] of Object.entries(MUTATIONS)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'smhv-'));
    try {
      fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true });
      fs.mkdirSync(path.join(d, 'scripts')); fs.copyFileSync(__filename, path.join(d, 'scripts', path.basename(__filename)));
      f(d);
      let rouge = false;
      try { execFileSync(process.execPath, [path.join(d, 'scripts', path.basename(__filename))], { env: { ...process.env, RACINE: d }, stdio: 'ignore' }); } catch (_) { rouge = true; }
      dit(rouge, `mutation « ${nom} » ⇒ ROUGE`);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
}
console.log(`\n${ko ? '❌' : '✅'} audit-sans-meilleure-heure : ${n - ko}/${n} verts`);
process.exit(ko ? 1 : 0);
