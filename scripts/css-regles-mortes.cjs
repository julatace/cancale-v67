// ════════════════════════════════════════════════════════════════════════════
//  LES RÈGLES CSS MORTES (5 déc., allègement de la feuille de style — mesure : docs/passation/2026-12-05-vitesse-ventes.md)
//  Une règle est MORTE quand un jeton qu'elle EXIGE (classe, id, attribut data-*, hors de toute parenthèse — :is/:where/
//  :not/:has sont des alternatives ou des négations) n'existe nulle part :
//    1. ni dans le code de l'app (src/ en .js/.jsx, index.html, public/*.js|html), nom construit compris : un préfixe suivi
//       de `${` ou d'une concaténation (`'vrm-x-' + …`) garde la règle (« à nom construit ») ;
//    2. ni dans le JS CONSTRUIT (dist/assets/*.js : bibliothèques comprises — MapLibre pose ses propres classes) ;
//    et ce n'est pas un drapeau de racine `data-vrm-<m>` de src/drapeauxRacine.table.js (posé au rendu).
//  Les deux, sinon la règle reste. Une règle à plusieurs sélecteurs n'est morte que si TOUS le sont.
//    node scripts/css-regles-mortes.cjs                       → le rapport, fichier par fichier (dist/ doit être construit)
//    node scripts/css-regles-mortes.cjs --retirer <fichier>   → retire de CE fichier ses règles mortes (postcss : le reste
//                                                               du fichier est réécrit à l'identique)
//  Retirer ne se fait jamais sans la preuve du rendu : scripts/bancs/css-identique.cjs (captures identiques au pixel).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const postcss = require(path.join(R, 'node_modules', 'postcss'));

const fichiers = [], code = [];
const parcourir = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (/\.css$/.test(e.name)) fichiers.push(p); else if (/\.(jsx?|mjs|cjs|html|tsx?)$/.test(e.name)) code.push(fs.readFileSync(p, 'utf8')); } };
parcourir(path.join(R, 'src'));
if (fs.existsSync(path.join(R, 'index.html'))) code.push(fs.readFileSync(path.join(R, 'index.html'), 'utf8'));
{ const pd = path.join(R, 'public'); if (fs.existsSync(pd)) for (const e of fs.readdirSync(pd)) if (/\.(js|html)$/.test(e)) code.push(fs.readFileSync(path.join(pd, e), 'utf8')); }
// Les classes d'un CONTRAT de design (audit-studio : « la classe .sb-barre est définie ») vivent même sans usage.
{ const c = path.join(R, 'scripts', 'audit-studio.cjs'); if (fs.existsSync(c)) code.push(fs.readFileSync(c, 'utf8')); }
const CODE = code.join('\n');
const dossierDist = path.join(R, 'dist', 'assets');
if (!fs.existsSync(dossierDist)) { console.error('❌ dist/ absent : `npm run build` d\'abord (deuxième confirmation sur le JS construit).'); process.exit(2); }
const DIST = fs.readdirSync(dossierDist).filter((f) => /\.js$/.test(f)).map((f) => fs.readFileSync(path.join(dossierDist, f), 'utf8')).join('\n');

// Les drapeaux de racine (`data-vrm-<m>`, posés au rendu par src/drapeauxRacine.js d'après sa table générée) : vivants.
const DRAPEAUX = new Set();
{ const t = path.join(R, 'src', 'drapeauxRacine.table.js'); if (fs.existsSync(t)) for (const m of fs.readFileSync(t, 'utf8').matchAll(/"m"\s*:\s*"([\w-]+)"/g)) DRAPEAUX.add('data-vrm-' + m[1]); }
const echap = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const vu = new Map();
// 'oui' (écrit tel quel) · 'dyn' (construit) · 'non'
function present(tok) {
  if (vu.has(tok)) return vu.get(tok);
  if (DRAPEAUX.has(tok)) { vu.set(tok, 'drapeau'); return 'drapeau'; }
  let r = new RegExp('(^|[^A-Za-z0-9_-])' + echap(tok) + '($|[^A-Za-z0-9_-])').test(CODE) ? 'oui' : null;
  if (!r) for (let k = tok.length - 1; k >= 3 && !r; k--) {
    if (tok[k - 1] !== '-' && tok[k - 1] !== '_') continue;
    if (new RegExp('(^|[^A-Za-z0-9_-])' + echap(tok.slice(0, k)) + "(\\$\\{|['\"`]\\s*\\+)").test(CODE)) r = 'dyn';
  }
  if (!r && /^data-/.test(tok)) { const camel = tok.slice(5).replace(/-([a-z])/g, (m, c) => c.toUpperCase()); if (new RegExp('dataset\\.' + camel + '\\b|dataset\\[[\'"]' + camel).test(CODE)) r = 'oui'; }
  if (!r && (DIST.includes(tok) || (/^data-/.test(tok) && DIST.includes(tok.slice(5).replace(/-([a-z])/g, (m, c) => c.toUpperCase()))))) r = 'dist';
  vu.set(tok, r || 'non'); return r || 'non';
}
function requis(sel) {
  let s = '', prof = 0;
  for (const c of sel) { if (c === '(') prof++; else if (c === ')') prof--; else if (prof === 0) s += c; }
  s = s.replace(/"[^"]*"|'[^']*'/g, '');
  const t = [];
  for (const m of s.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) t.push(m[1]);
  for (const m of s.matchAll(/#([A-Za-z_][\w-]*)/g)) t.push(m[1]);
  for (const m of s.matchAll(/\[\s*(data-[\w-]+)/g)) t.push(m[1]);
  return t;
}
const morte = (r) => {
  if (r.parent && r.parent.type === 'atrule' && /keyframes/i.test(r.parent.name)) return false;
  const sels = r.selectors || [r.selector];
  return sels.every((s) => requis(s).some((t) => present(t) === 'non'));
};

const retirer = process.argv.indexOf('--retirer');
if (retirer > 0) {
  const f = path.resolve(process.argv[retirer + 1] || '');
  if (!fs.existsSync(f)) { console.error('❌ fichier introuvable'); process.exit(2); }
  const racine = postcss.parse(fs.readFileSync(f, 'utf8'), { from: f });
  let n = 0;
  racine.walkRules((r) => { if (morte(r)) { r.remove(); n++; } });
  // Un bloc @media / @supports / @layer vidé par le retrait part avec ses règles.
  let vides; do { vides = 0; racine.walkAtRules((a) => { if (/^(media|supports|layer|container)$/i.test(a.name) && a.nodes && !a.nodes.some((x) => x.type !== 'comment')) { a.remove(); vides++; } }); } while (vides);
  fs.writeFileSync(f, racine.toString());
  console.log(`${path.relative(R, f)} : ${n} règle(s) morte(s) retirée(s)`);
  process.exit(0);
}

let total = 0, mortes = 0, octets = 0;
const par = [];
for (const f of fichiers) {
  let racine; try { racine = postcss.parse(fs.readFileSync(f, 'utf8')); } catch (_) { continue; }
  let n = 0, nm = 0, om = 0; const ex = [];
  racine.walkRules((r) => { if (r.parent && r.parent.type === 'atrule' && /keyframes/i.test(r.parent.name)) return; n++; if (morte(r)) { nm++; om += r.toString().length; if (ex.length < 3) ex.push(r.selector.slice(0, 90)); } });
  total += n; mortes += nm; octets += om;
  if (nm) par.push({ f: path.relative(R, f), n, nm, om, ex });
}
par.sort((a, b) => b.om - a.om);
console.log(`${fichiers.length} fichiers · ${total} règles · MORTES (absentes du code ET du JS construit) : ${mortes} règles, ${Math.round(octets / 1024)} Ko`);
for (const x of par.slice(0, Number(process.env.TOP || 40))) console.log(`  ${String(Math.round(x.om / 1024)).padStart(3)} Ko · ${String(x.nm).padStart(4)}/${String(x.n).padEnd(4)} · ${x.f}   ex. ${x.ex[0] || ''}`);
