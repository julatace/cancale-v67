// ════════════════════════════════════════════════════════════════════════════
//  SANS « DÉLAI DE VENTE PAR SITE » (23 déc. 2026, lot finitions-ebay — décision de Julien, « oui fais tout »)
//        node scripts/audit-sans-vitesse-sites.cjs           (+ mutations : le retour de chaque morceau ⇒ ROUGE)
//  Retirés : src/vitesseSites.js (la règle), src/VitesseSites.jsx (la carte d'Argent → Statistiques, « Délai de vente de
//  ce modèle » de la fiche et de « Publier ailleurs »), src/vitesse-sites.css, leurs textes (vit.*) dans les 5 langues et
//  leur « Quoi de neuf ». Aucune suggestion de l'endroit où un modèle se vend le mieux ou le plus vite.
//  Ce qui reste n'est pas visé : Statistiques (temps pour vendre, taux de vente) et la calculette « Où vendre cet
//  article ? » (src/ouVendre.js : au prix qu'IL saisit, ce qu'il touche après les frais de chaque site — un calcul de
//  frais, pas un classement tiré des ventes).
//  Le code est jugé SANS ses commentaires.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };
const sansCom = (s) => String(s || '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const rel = (f) => path.relative(RACINE, f);
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const fichiers = [];
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'langues') w(p); } else if (/\.(jsx?|mjs|css)$/.test(f.name)) fichiers.push(p); } })(path.join(RACINE, 'src'));
const code = new Map(fichiers.map((f) => [f, sansCom(fs.readFileSync(f, 'utf8'))]));

// V1 les fichiers n'existent plus
const presents = ['src/vitesseSites.js', 'src/VitesseSites.jsx', 'src/vitesse-sites.css', ...LANGUES.map((l) => `src/i18n/langues/${l}/vitesseSites.js`)].filter((f) => fs.existsSync(path.join(RACINE, f)));
dit(!presents.length, 'V1 la règle, la carte, son style et ses textes n’existent plus', presents.join(', '));
// V2 personne ne les importe (écrans, fiche, Publier ailleurs, Statistiques, registres de langue)
const imports = [...code].filter(([, s]) => /(from\s+|import\()\s*['"][^'"]*[\\/](vitesseSites|VitesseSites|vitesse-sites)(\.jsx?|\.css)?['"]/.test(s)).map(([f]) => rel(f));
const registres = LANGUES.filter((l) => /vitesseSites|ecran_vitesse_sites/.test(sansCom(lire(`src/i18n/langues/${l}.js`) || '')));
dit(!imports.length && !registres.length, 'V2 aucun écran ni registre de langue ne les importe', [...imports, ...registres].join(', '));
// V3 aucun reste : composants, règles, attributs de la carte
const MOTS = /\b(VitesseModele|VitesseModeleCoque|VitesseParSiteCarte|useSourcesVitesse|sourcesVitesse|vitesseDuModele|vitessesParModele|phraseVitesse)\b|data-(vitesse-(carte|modele|modeles|cle|n|echantillon|pourquoi)|vit-(site|col|mediane|modele|n|su|assez))\b|tr\(\s*['"]vit\./;
const restes = [...code].map(([f, s]) => { const m = s.match(MOTS); return m ? `${rel(f)} (${m[0]})` : null; }).filter(Boolean);
dit(!restes.length, 'V3 aucune suggestion « où ce modèle part le plus vite » dans src/', restes.join(', '));
// V4 les trois endroits où elle s'affichait
for (const [f, quoi] of [['src/PublierAilleurs.jsx', '« Publier ailleurs »'], ['src/ecrans/Stats.jsx', 'Argent → Statistiques'], ['src/App.jsx', 'la fiche d’un article']]) {
  const s = lire(f);
  dit(s !== null && !/Vitesse(Modele|ParSite|Sites)/.test(sansCom(s)), `V4 ${quoi} (${f}) : plus de « délai de vente par site »`);
}
// V5 ni textes, ni « Quoi de neuf »
const cles = LANGUES.map((l) => { const d = path.join(RACINE, 'src/i18n/langues', l); return fs.existsSync(d) ? fs.readdirSync(d).map((f) => fs.readFileSync(path.join(d, f), 'utf8')).join('\n') : ''; }).join('\n');
const cle = cles.match(/^\s*"vit\.[^"]*"/m);
dit(!cle, 'V5 aucun texte vit.* dans les 5 langues', cle && cle[0]);
const nv = sansCom(lire('src/nouveautes.js') || '') + sansCom(lire('src/nouveautesLangues.js') || '');
dit(nv.length > 0 && !/'vitesse-par-site'/.test(nv), 'V5 aucun « Quoi de neuf » ne l’annonce encore');

const MUTATIONS = {
  regle: (d) => fs.writeFileSync(path.join(d, 'src/vitesseSites.js'), 'export const SEUIL = 3;\n'),
  carte: (d) => fs.writeFileSync(path.join(d, 'src/VitesseSites.jsx'), 'export default function C() { return null; }\n'),
  textes: (d) => fs.writeFileSync(path.join(d, 'src/i18n/langues/fr/vitesseSites.js'), 'export default {};\n'),
  import: (d) => { const f = path.join(d, 'src/ecrans/Stats.jsx'); fs.writeFileSync(f, "import V from './vitesseSites.js';\n" + fs.readFileSync(f, 'utf8')); },
  registre: (d) => { const f = path.join(d, 'src/i18n/langues/de.js'); fs.writeFileSync(f, "import ecran_vitesse_sites from './de/x.js';\n" + fs.readFileSync(f, 'utf8')); },
  publier: (d) => { const f = path.join(d, 'src/PublierAilleurs.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const Z = () => <VitesseModele titre=""/>;\n'); },
  attribut: (d) => { const f = path.join(d, 'src/OuVendre.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + '\nexport const W = () => <p data-vit-mediane="3"/>;\n'); },
  texte: (d) => { const f = path.join(d, 'src/i18n/langues/it/conseils.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('export default {', 'export default {\n  "vit.titre": "x",')); },
  nouveaute: (d) => { const f = path.join(d, 'src/nouveautes.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8') + "\nexport const Y = [{ id: 'vitesse-par-site' }];\n"); },
};
if (!process.env.RACINE) {
  console.log('\n── mutations (chacune doit rougir) ──');
  for (const [nom, f] of Object.entries(MUTATIONS)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'svs-'));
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
console.log(`\n${ko ? '❌' : '✅'} audit-sans-vitesse-sites : ${n - ko}/${n} verts`);
process.exit(ko ? 1 : 0);
