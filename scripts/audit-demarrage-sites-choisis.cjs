// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE DÉMARRAGE NE PROPOSE QUE LES SITES COCHÉS (30 déc., Julien : « ça me propose un pop-up pour voir
//  comment vendre sur eBay, alors que j'ai pas sélectionné eBay »).
//  Le VRAI src/parcoursNouveau/Demarrage.jsx, rendu côté serveur (esbuild + react-dom/server, aucun navigateur : la
//  machine n'a pas toujours la mémoire d'un build), à l'étape « extension » :
//   A  Vinted seul coché : aucune rangée `data-dm-sans="ebay"`, aucun « eBay » dans la page ; « Importer » reste ;
//   B  Vinted + eBay : la rangée eBay est là (la règle ne tait pas tout) ;
//   C  eBay seul : l'étape extension est sautée par le parcours (`etapesMontrees`), rien à juger ici ;
//   D  la page « Tu vends où ? » (avant tout choix) : seule page du démarrage qui nomme tous les sites, c'est le choix.
//  Le banc navigateur `scripts/bancs/demarrage-sites-choisis.cjs` joue le même parcours dans l'app entière.
//  Doit ÉCHOUER sur le code d'avant (A) : `git archive origin/main`, copier ce fichier, le lancer depuis cet arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };

(async () => {
  const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'audit-demarrage-sites-'));
  const entree = path.join(TMP, 'e.jsx');
  fs.writeFileSync(entree, `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
import fr from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
import Demarrage from ${JSON.stringify(path.join(R, 'src/parcoursNouveau/Demarrage.jsx'))};
ajouterSourceApp(fr);
const rien = () => {};
export function rendre(etape, sites) {
  return renderToStaticMarkup(React.createElement(Demarrage, { etape, sites, plateformesDepart: sites, etats: {}, captes: {}, ext: { etat: 'afaire' }, navExt: null,
    inst: { nav: 'chrome', mode: 'chrome', lien: '' }, pageExt: '', onAller: rien, onPlusTard: rien, onFin: rien, onEbay: rien, onImporter: rien, onDetailsExtension: rien, email: 'exemple@exemple.test' }));
}`);
  const sortie = path.join(TMP, 'e.cjs');
  try {
    await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: sortie, jsx: 'automatic', nodePaths: [path.join(R, 'node_modules')],
      loader: { '.js': 'jsx', '.css': 'empty', '.png': 'empty', '.svg': 'empty', '.jpg': 'empty', '.webp': 'empty', '.woff2': 'empty', '.mp3': 'empty' },
      define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"', 'import.meta.env': '{}' }, logLevel: 'error' });
  } catch (e) { dit(false, 'Demarrage.jsx se construit seul', e.message); console.log(`\n${ok} OK · ${ko} KO`); process.exit(1); }
  // Un rendu serveur n'a ni fenêtre ni stockage : le minimum que lisent les modules au chargement.
  global.window = global.window || { addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, matchMedia: () => ({ matches: false, addEventListener() {} }), navigator: { userAgent: 'Chrome' } };
  global.localStorage = global.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
  global.document = global.document || { documentElement: { getAttribute: () => null, setAttribute() {}, lang: 'fr' }, addEventListener() {}, createElement: () => ({ style: {} }) };
  let rendre;
  try { ({ rendre } = require(sortie)); } catch (e) { dit(false, 'Demarrage.jsx se charge', e.message); console.log(`\n${ok} OK · ${ko} KO`); process.exit(1); }
  const sans = (html) => [...html.matchAll(/data-dm-sans="([a-z]+)"/g)].map((m) => m[1]);
  const texte = (html) => html.replace(/<[^>]+>/g, ' ');
  // A
  const a = rendre('extension', ['vinted']);
  dit(!sans(a).includes('ebay'), 'A Vinted seul : aucune rangée « Sans l\'extension, déjà · eBay »', sans(a));
  dit(!/\beBay\b/.test(texte(a)), 'A Vinted seul : la page de l\'extension ne nomme pas eBay', (texte(a).match(/.{0,40}eBay.{0,40}/) || [''])[0]);
  dit(sans(a).includes('importer'), 'A « Importer mon stock » reste proposé', sans(a));
  // B
  const b = rendre('extension', ['vinted', 'ebay']);
  dit(sans(b).includes('ebay'), 'B Vinted + eBay : la rangée eBay est proposée', sans(b));
  // D
  const d = rendre('plateformes', ['vinted']);
  dit(/data-pn-site="ebay"/.test(d), 'D « Tu vends où ? » montre eBay à cocher (le choix lui-même)');
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
