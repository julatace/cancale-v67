#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UNE SEULE MARQUE DE SITE (15 déc., chantier « rendu-sites »).
//
//  Julien, 15 déc. : « Tu peux faire un meilleur visuel sur le rendu des plateformes, tu peux faire beaucoup mieux
//  partout. » Un site (Vinted, Leboncoin, eBay, Vestiaire) ne se dessine plus que par `src/plateformes/MarqueSite.jsx`
//  (`MarqueSite`, `PastilleSite`, `EtatSite`, `ApercuAnnonce`). Ce que l'audit refuse, dans `src/` (code et feuilles) :
//    U0 le composant existe et porte ses quatre formes ; `natif/LogoSite` et `SelecteurSites.LogoSite` lui délèguent ;
//    U1 un dessin de marque ailleurs : un import des tracés (`plateformes/marques.js`) dans un fichier qui rend (.jsx),
//       ou de l'ancien `plateformes/Marque.jsx` ;
//    U2 un fichier de marque chargé (`/brands/…svg` en masque, en fond ou en <img>), ou une adresse de logo posée en
//       ligne (`url(${…logo})`, `logoPlateforme(`) ;
//    U3 une couleur de marque de site (turquoise Vinted, orange Leboncoin, les quatre couleurs d'eBay) ;
//    U4 une lettre de site dans une tuile (« V », « lbc », « VC » comme `court:` d'une marque) ;
//    U5 une taille de `MarqueSite` hors de l'échelle 12 · 14 · 16 · 20 · 24 · 32 ;
//    U6 (22 déc.) le site d'un COMPTE sans son vrai logo en couleurs (`forme="badge"`, seule exception de couleur, MarqueSite.jsx).
//  Exceptions NOMMÉES (chacune sa raison) : le transporteur « Vinted Go » (une autre notion que le site) et le reçu d'achat
//  imprimé (un document) gardent leur couleur.
//  `--mutation` : chaque règle est réaffaiblie dans une copie de `src/` (un défaut posé exprès) — l'audit doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');

const ECHELLE = [12, 14, 16, 20, 24, 32];
// Les fichiers où une couleur ou un dessin de marque est permis, et pourquoi.
const PERMIS = {
  'src/plateformes/MarqueSite.jsx': 'le composant unique',
  'src/plateformes/marques.js': 'la source des tracés (module pur)',
  'src/plateformes.js': 'la table des sites (module pur)',
  'src/transporteursVisuels.js': 'Vinted Go est un TRANSPORTEUR (bordereaux), pas le site',
};
const COULEUR_PERMISE = { 'src/ecrans/Achats.jsx': 'le reçu d’achat imprimé (un document)',
  // (18 déc., proposition « identité des sites » — Julien choisit) la teinte de Vinted en halo / matière du bloc d'identité, jamais un accent d'action.
  'src/ecrans/espace-site.css': 'la teinte de Vinted dans le bloc d’identité de son espace (src/ecrans/IdentiteSite.jsx), décorative' };
// Une ligne qui nomme « Vinted Go » parle du TRANSPORTEUR (sa tuile de bordereau), pas du site.

function fichiers(dir, out = []) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name);
    if (n.isDirectory()) { if (!/^(i18n|node_modules)$/.test(n.name)) fichiers(p, out); }
    else if (/\.(jsx?|css)$/.test(n.name)) out.push(p);
  }
  return out;
}
// Les commentaires retirés, les lignes GARDÉES (un numéro de ligne rapporté reste le vrai).
const blancs = (c) => c.replace(/[^\n]/g, '');
const sansCommentaires = (s, css) => (css ? s.replace(/\/\*[\s\S]*?\*\//g, blancs) : s.replace(/\/\*[\s\S]*?\*\//g, blancs).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1'));

function juger(src) {
  const fautes = [];
  const rel = (p) => path.relative(path.dirname(src), p).split(path.sep).join('/');
  const lire = (r) => { try { return fs.readFileSync(path.join(src, r), 'utf8'); } catch (_) { return null; } };
  // U0
  const ms = lire('plateformes/MarqueSite.jsx');
  if (!ms) fautes.push({ r: 'U0', f: 'src/plateformes/MarqueSite.jsx', quoi: 'le composant unique n’existe pas' });
  // (16 déc.) `ApercuAnnonce` vit dans plateformes/ApercuSite.jsx (chargé à la demande avec « Publier ailleurs »).
  else for (const x of ['MarqueSite', 'PastilleSite', 'EtatSite', 'ApercuAnnonce']) if (!new RegExp(`export function ${x}\\b`).test(x === 'ApercuAnnonce' ? (lire('plateformes/ApercuSite.jsx') || '') : ms)) fautes.push({ r: 'U0', f: 'MarqueSite.jsx', quoi: `${x} manque` });
  const ls = lire('natif/LogoSite.jsx') || '';
  if (!/MarqueSite/.test(sansCommentaires(ls))) fautes.push({ r: 'U0', f: 'src/natif/LogoSite.jsx', quoi: 'ne délègue pas à MarqueSite' });
  const ss = sansCommentaires(lire('SelecteurSites.jsx') || '');
  const lsSel = (ss.match(/export function LogoSite[\s\S]*?\n}/) || [''])[0];
  if (!/<MarqueSite\b/.test(lsSel)) fautes.push({ r: 'U0', f: 'src/SelecteurSites.jsx', quoi: 'LogoSite ne délègue pas à MarqueSite' });
  // U6 (22 déc., design-final — Julien : « tu prends juste les vrais logos de chaque plateforme ») le site d'un COMPTE se dit par
  // son VRAI logo, en couleurs : `forme="badge"` (les quatre couleurs officielles, dans MarqueSite.jsx seulement), posé sur
  // l'avatar de chaque compte (CompteV4 `AvatarCompte`) et à côté du pseudo dans le choix du compte (ChoixCompte).
  const msS = sansCommentaires(ms || '');
  const coul = (msS.match(/export const COULEURS_MARQUE = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || ['', ''])[1];
  for (const [site, hex] of [['vinted', '#007782'], ['leboncoin', '#EC5A13'], ['ebay', '#E53238'], ['vestiaire', '#141414']]) {
    if (!new RegExp(site + ':[^\n]*' + hex, 'i').test(coul)) fautes.push({ r: 'U6', f: 'src/plateformes/MarqueSite.jsx', quoi: `la couleur officielle de ${site} manque au badge` });
  }
  if (!/forme === 'badge' && COULEURS_MARQUE\[site\]/.test(msS)) fautes.push({ r: 'U6', f: 'src/plateformes/MarqueSite.jsx', quoi: 'la forme « badge » n’est pas rendue' });
  const cv = sansCommentaires(lire('natif/CompteV4.jsx') || '');
  if (!/className="n-v4-av-site"[^\n]*<MarqueSite site=\{marque\} taille=\{12\} forme="badge"\/>/.test(cv)) fautes.push({ r: 'U6', f: 'src/natif/CompteV4.jsx', quoi: 'l’avatar d’un compte ne porte pas le vrai logo (badge)' });
  const cc = sansCommentaires(lire('natif/ChoixCompte.jsx') || '');
  if (!/<LogoSite site=\{choisi\.site\} taille=\{16\} badge\/>/.test(cc)) fautes.push({ r: 'U6', f: 'src/natif/ChoixCompte.jsx', quoi: 'le compte choisi n’a pas le vrai logo à côté de son pseudo' });
  if (fs.existsSync(path.join(src, 'plateformes/Marque.jsx'))) fautes.push({ r: 'U1', f: 'src/plateformes/Marque.jsx', quoi: 'l’ancien dessin de marque existe encore' });

  for (const p of fichiers(src)) {
    const r = rel(p), css = p.endsWith('.css');
    if (PERMIS[r]) continue;
    const brut = fs.readFileSync(p, 'utf8');
    const s = sansCommentaires(brut, css);
    const lignes = s.split('\n');
    const ou = (re) => { const out = []; lignes.forEach((l, i) => { if (re.test(l)) out.push(i + 1); }); return out; };
    // U1
    if (!css && /\.jsx$/.test(p)) for (const n of ou(/from\s+['"][^'"]*plateformes\/marques\.js['"]|from\s+['"]\.\/marques\.js['"]/)) fautes.push({ r: 'U1', f: r, l: n, quoi: 'les tracés des marques importés hors de MarqueSite' });
    for (const n of ou(/from\s+['"][^'"]*plateformes\/Marque(\.jsx)?['"]|from\s+['"]\.\/Marque(\.jsx)?['"]/)) fautes.push({ r: 'U1', f: r, l: n, quoi: 'l’ancien MarquePlateforme' });
    // U2
    for (const n of ou(/\/brands\/(vinted|leboncoin|ebay|vestiaire)\.svg/)) fautes.push({ r: 'U2', f: r, l: n, quoi: 'un fichier de marque chargé (masque, fond ou image)' });
    if (!css) {
      for (const n of ou(/url\(\s*["']?\$\{[^}]*logo/i)) fautes.push({ r: 'U2', f: r, l: n, quoi: 'une adresse de logo posée en ligne' });
      for (const n of ou(/\blogoPlateforme\s*\(/)) fautes.push({ r: 'U2', f: r, l: n, quoi: 'logoPlateforme() rendu' });
    }
    // U3
    lignes.forEach((l, i) => {
      if (!/#(09B1BA|EC5A13|ff6e14|E53238|0064D2|F5AF02)\b/i.test(l) && !/(bg|background|color|fill|fond)\s*:\s*LBC_ORANGE\b/.test(l) && !(/#007782\b/i.test(l))) return;
      if (COULEUR_PERMISE[r] || /Vinted Go/.test(l)) return;
      if (/^\s*const LBC_ORANGE\s*=/.test(l) && r === 'src/App.jsx') return;   // la constante seule, plus rendue nulle part
      fautes.push({ r: 'U3', f: r, l: i + 1, quoi: 'une couleur de marque de site' });
    });
    // U4
    for (const n of ou(/\bvinted:\s*['"]V['"]/)) fautes.push({ r: 'U4', f: r, l: n, quoi: 'une lettre par site (« V », « L », « e », « VC ») à la place de la marque' });
    for (const n of ou(/\bcourt:\s*['"](V|lbc|VC|eBay|LBC)['"].*\b(bg|fond|background):/)) fautes.push({ r: 'U4', f: r, l: n, quoi: 'une lettre de site dans une tuile' });
    // U5
    if (!css) for (const m of s.matchAll(/<MarqueSite\b[^>]*?\btaille=\{(\d+(?:\.\d+)?)\}/g)) {
      const t = Number(m[1]); if (!ECHELLE.includes(t)) fautes.push({ r: 'U5', f: r, l: s.slice(0, m.index).split('\n').length, quoi: `taille ${t} hors de l’échelle` });
    }
  }
  return fautes;
}

// ── Mutations : un défaut posé exprès dans une copie, l'audit doit le voir ──
const MUTATIONS = [
  ['U1', 'natif/Rangee.jsx', (s) => "import { MARQUES } from '../plateformes/marques.js';\n" + s],
  ['U2', 'natif/logo-site.css', (s) => s + '\n.x { mask: url("/brands/vinted.svg"); }\n'],
  ['U2', 'natif/Rangee.jsx', (s) => s + "\nconst X = ({ logo }) => <span style={{ '--l': `url(\"${logo}\")` }}/>;\n"],
  ['U3', 'natif/logo-site.css', (s) => s + '\n.x { background: #09B1BA; }\n'],
  ['U4', 'natif/Rangee.jsx', (s) => s + "\nconst Y = { vinted: { court: 'V', bg: '#000' } };\n"],
  ['U5', 'natif/Rangee.jsx', (s) => s + '\nconst Z = () => <MarqueSite site="vinted" taille={13}/>;\n'],
  ['U0', 'natif/LogoSite.jsx', () => "export function LogoSite() { return null; }\n"],
  ['U6', 'natif/CompteV4.jsx', (s) => s.replace('<MarqueSite site={marque} taille={12} forme="badge"/>', '<MarqueSite site={marque} taille={12}/>')],
  ['U6', 'plateformes/MarqueSite.jsx', (s) => s.replace("fond: '#EC5A13'", "fond: '#3D4B5B'")],
  ['U6', 'natif/ChoixCompte.jsx', (s) => s.replace('<LogoSite site={choisi.site} taille={16} badge/>', '<LogoSite site={choisi.site} taille={16}/>')],
];
function copie() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-marque-'));
  fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true, filter: (x) => !/[\\/]i18n[\\/]/.test(x) });
  return path.join(d, 'src');
}

if (process.argv.includes('--mutation')) {
  let ok = 0, ko = 0;
  for (const [regle, f, mut] of MUTATIONS) {
    const s = copie(); const p = path.join(s, f);
    fs.writeFileSync(p, mut(fs.readFileSync(p, 'utf8')));
    const vu = juger(s).some((x) => x.r === regle);
    console.log(`${vu ? '✅' : '❌'} mutation ${regle} (${f}) ${vu ? 'vue' : 'PAS vue'}`);
    if (vu) ok++; else ko++;
    fs.rmSync(path.dirname(s), { recursive: true, force: true });
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-marque-site-unique --mutation : ${ok} vue(s), ${ko} manquée(s)`);
  process.exit(ko ? 1 : 0);
}

const fautes = juger(path.join(RACINE, 'src'));
for (const f of fautes.slice(0, 80)) console.log(`❌ ${f.r} ${f.f}${f.l ? ':' + f.l : ''} — ${f.quoi}`);
if (fautes.length > 80) console.log(`… et ${fautes.length - 80} de plus`);
console.log(`\n${fautes.length ? '❌' : '✅'} audit-marque-site-unique : ${fautes.length} faute(s)`);
process.exit(fautes.length ? 1 : 0);
