// LE PAQUET RAPIDE (26 déc.) — l'app regroupée par esbuild en quelques secondes et ~500 Mo (le build complet : plusieurs minutes et 5 Go), pour
// REGARDER des écrans pendant qu'on dessine. Jamais livré, jamais une preuve de build : les bancs gardent `npm run build`.
//   node scripts/bancs/outils/paquet-rapide.mjs <dossier> [port]      (avec un port : le sert aussi ; une requête sur /__refaire regroupe)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, rmSync, renameSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const [, , D, PORT] = process.argv; const FINAL = path.resolve(D), DOS = FINAL + '.neuf';   // regroupé à côté, puis échangé : une page ouverte pendant ce temps garde l'ancien
const polices = { '.woff2': 'file', '.woff': 'file', '.ttf': 'file', '.png': 'file', '.webp': 'file', '.jpg': 'file', '.svg': 'file', '.wasm': 'file', '.mp4': 'file' };
// Une adresse « /… » dans une feuille est un fichier du site (public/), laissée telle quelle ; un @import relatif est mis dans la feuille, comme Vite
// (`external: ['/*']` écartait aussi son chemin absolu : la feuille importée manquait, sans erreur).
const adressesDuSite = { name: 'adresses-du-site', setup(b) { b.onResolve({ filter: /^\// }, (a) => (a.kind === 'url-token' ? { path: a.path, external: true } : undefined)); } };
const vite = {
  name: 'comme-vite', setup(b) {
    b.onResolve({ filter: /\?(url|copie-page|raw|worker&url)$/ }, async (a) => { const [p, q] = a.path.split('?'); const r = await b.resolve(p, { resolveDir: a.resolveDir, kind: a.kind, importer: a.importer }); return q === 'raw' ? { path: r.path, namespace: 'brut' } : q === 'worker&url' ? { path: r.path, namespace: 'ouvrier' } : q === 'url' ? { path: r.path, namespace: 'adresse' } : r; });
    b.onResolve({ filter: /^(node:)?(crypto|fs|path|zlib|http|https|url|os|stream|buffer|util|tls|net|child_process)$/ }, () => ({ path: 'vide', namespace: 'noeud' }));
    b.onLoad({ filter: /.*/, namespace: 'noeud' }, () => ({ contents: 'module.exports = {};', loader: 'js' }));
    b.onLoad({ filter: /.*/, namespace: 'brut' }, (a) => ({ contents: readFileSync(a.path, 'utf8'), loader: 'text' }));
    b.onLoad({ filter: /.*/, namespace: 'ouvrier' }, async (o) => { const r = await build({ entryPoints: [o.path], bundle: true, write: false, format: 'esm', minify: true, logLevel: 'error' }); return { contents: r.outputFiles[0].contents, loader: 'file' }; });   // l'ouvrier de la carte, avec ses morceaux
    b.onLoad({ filter: /.*/, namespace: 'adresse' }, (a) => ({ contents: readFileSync(a.path), loader: 'file' }));
    // Une feuille se pose quand son module s'évalue, dans l'ordre des imports : comme le serveur de développement.
    b.onLoad({ filter: /\.css$/ }, async (a) => { const r = await build({ entryPoints: [a.path], bundle: true, write: false, outdir: DOS + '/a', assetNames: '[name]-[hash]', publicPath: '/a', loader: polices, plugins: [adressesDuSite], logLevel: 'error' });
      let css = ''; for (const f of r.outputFiles) { if (f.path.endsWith('.css')) css = f.text; else { mkdirSync(path.dirname(f.path), { recursive: true }); writeFileSync(f.path, f.contents); } }
      return { contents: `const s=document.createElement('style');s.dataset.f=${JSON.stringify(path.relative(RACINE, a.path))};s.textContent=${JSON.stringify(css)};document.head.appendChild(s);export default '';`, loader: 'js' }; });
    b.onLoad({ filter: /[\\/]src[\\/].*\.jsx?$/ }, (a) => { const s = readFileSync(a.path, 'utf8'); if (!s.includes('import.meta.glob')) return null;
      const t = s.replace(/import\.meta\.glob\(\s*(\[[^\]]*\]|'[^']*')\s*(,\s*\{[^}]*\})?\s*\)/g, (m, p, o) => { const L = [...p.matchAll(/'([^']*)'/g)].map((x) => x[1]).filter((x) => !x.includes('*') && existsSync(path.resolve(path.dirname(a.path), x)));
        return '({' + L.map((x) => JSON.stringify(x) + ': ' + (/eager:\s*true/.test(o || '') ? `require(${JSON.stringify(x)})` : `() => import(${JSON.stringify(x)})`)).join(',') + '})'; });
      return { contents: t, loader: a.path.endsWith('x') ? 'jsx' : 'js', resolveDir: path.dirname(a.path) }; });
  } };
let encours = null;
const regrouper = () => encours || (encours = (async () => { const t = Date.now(); rmSync(DOS, { recursive: true, force: true }); mkdirSync(DOS, { recursive: true });
  await build({ absWorkingDir: RACINE, entryPoints: { index: 'src/main.jsx' }, bundle: true, splitting: true, format: 'esm', outdir: DOS + '/a', entryNames: '[name]', chunkNames: 'c/[name]-[hash]', assetNames: '[name]-[hash]', publicPath: '/a', jsx: 'automatic', target: 'es2022', loader: { ...polices, '.js': 'jsx' },
    define: { 'import.meta.env': '{"PROD":true,"DEV":false,"MODE":"production","BASE_URL":"/"}', 'process.env.NODE_ENV': '"production"', __BUILD__: JSON.stringify(new Date().toISOString()) }, minifySyntax: true, legalComments: 'none', logLevel: 'error', plugins: [vite] });
  writeFileSync(DOS + '/index.html', readFileSync(RACINE + '/index.html', 'utf8').replace('/src/main.jsx', '/a/index.js'));
  const vieux = FINAL + '.vieux'; rmSync(vieux, { recursive: true, force: true }); if (existsSync(FINAL)) renameSync(FINAL, vieux); renameSync(DOS, FINAL); setTimeout(() => rmSync(vieux, { recursive: true, force: true }), 120000).unref();
  console.log('regroupé en', ((Date.now() - t) / 1000).toFixed(1), 's'); })().finally(() => { encours = null; }));
await regrouper();
if (PORT) { const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
  http.createServer(async (q, r) => { let f = decodeURIComponent(q.url.split('?')[0]);
    if (f === '/__refaire') { try { await regrouper(); r.end('ok\n'); } catch (e) { r.writeHead(500); r.end(String(e.message).slice(0, 2000)); } return; }
    if (f === '/' || !path.extname(f)) f = '/index.html';
    const p = [path.join(FINAL, f), path.join(FINAL + '.vieux', f), path.join(RACINE, 'public', f)].find((x) => existsSync(x) && statSync(x).isFile()); if (!p) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); }).listen(Number(PORT), '127.0.0.1', () => console.log('servi sur', PORT)); }
