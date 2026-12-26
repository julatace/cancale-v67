// ── scripts/audit-offres-sans.cjs — la ligne « Sans … » d'une offre se DÉDUIT de LIMITES_OFFRES (23 déc. 2026) ──────────────────
// Décision de Julien (relayée) : plus aucun texte « Sans … » écrit à la main. On monte la vraie fonction `ligneSans`
// (src/abonnement/OffresV3.jsx, empaquetée par esbuild) et on BASCULE chaque droit : la ligne doit changer à chaque bascule.
// Mutation : remettre un texte fixe ⇒ S2 rouge.  Lancer : node scripts/audit-offres-sans.cjs
const path = require('path'); const fs = require('fs'); const os = require('os');
const racine = path.join(__dirname, '..');
const esbuild = require(path.join(racine, 'node_modules', 'esbuild'));
let rouges = 0; const dit = (ok, m, d) => { console.log((ok ? '✅ ' : '❌ ') + m + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d))); if (!ok) rouges++; };
const src = fs.readFileSync(path.join(racine, 'src/abonnement/OffresV3.jsx'), 'utf8');
dit(!/o3\.sans\.extension/.test(src), 'S1 aucun texte « Sans … » écrit à la main (o3.sans.extension retiré)');
const sortie = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'osans-')), 'b.cjs');
esbuild.buildSync({ entryPoints: [path.join(racine, 'src/abonnement/OffresV3.jsx')], bundle: true, platform: 'node', format: 'cjs', outfile: sortie,
  loader: { '.jsx': 'jsx', '.js': 'jsx', '.css': 'empty', '.svg': 'empty', '.png': 'empty' }, jsx: 'automatic', logLevel: 'silent',
  define: { 'import.meta.env': '{}' } });
const M = require(sortie);
const { ligneSans, DROITS_SANS } = M;
const { LIMITES_OFFRES } = require(path.join(racine, 'api/_lib/plan-offres.js'));
dit(typeof ligneSans === 'function' && Array.isArray(DROITS_SANS), 'S0 ligneSans et DROITS_SANS exportés');
const base = { ...LIMITES_OFFRES.extension }; const tout = {}; DROITS_SANS.forEach((k) => { tout[k] = true; });
dit(ligneSans('extension', { extension: { ...base, ...tout } }) === '', 'S2 tous les droits à true ⇒ aucune ligne');
const vues = new Set();
for (const k of DROITS_SANS) {
  const l = ligneSans('extension', { extension: { ...base, ...tout, [k]: false } });
  dit(l && !vues.has(l), `S3 ${k} à false ⇒ une ligne qui lui est propre`, l); vues.add(l);
}
const reel = ligneSans('extension');
const attendus = DROITS_SANS.filter((k) => LIMITES_OFFRES.extension[k] === false).length;
dit(attendus === 0 ? reel === '' : !!reel, `S4 la vraie règle (${attendus} droit(s) à false) ⇒ ${reel || '(pas de ligne)'}`);
// S5 (24 déc.) les icônes des offres hors de l'app (/tarifs) : chaque tracé est IDENTIQUE à celui d'ICON_PATHS de l'app.
{
  const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
  const bloc = app.slice(app.indexOf('const ICON_PATHS = {'), app.indexOf('\n};', app.indexOf('const ICON_PATHS = {')));
  const pub = fs.readFileSync(path.join(racine, 'src/abonnement/iconesOffres.jsx'), 'utf8');
  const entrees = [...pub.matchAll(/^  ([A-Za-z0-9]+): (.+)$/gm)];
  const ecarts = entrees.filter(([, n, d]) => !bloc.includes('\n  ' + n + ': ' + d)).map(([, n]) => n);
  dit(entrees.length >= 10 && ecarts.length === 0, `S5 ${entrees.length} icônes des offres, chacune identique à l'app`, ecarts);
  const ts = fs.readFileSync(path.join(racine, 'src/tarifs/Tarifs.jsx'), 'utf8');
  dit(/poserIcone\(IconeOffres\)/.test(ts), 'S6 /tarifs pose ces icônes (sans app, les ronds étaient vides)');
}
console.log(rouges ? `❌ audit-offres-sans : ${rouges} rouge(s)` : '✅ audit-offres-sans : vert'); process.exit(rouges ? 1 : 0);
