// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'APP DIT « N° 117 RECONNU » ET « L'ANCIENNE ANNONCE EST ENCORE EN LIGNE » (16 déc., repub-reconnu)
//  Julien : « ce n'est pas l'extension qui republie, c'est également dans l'application ». La VRAIE île (src/natif/Ile.jsx) et
//  la VRAIE annonce (src/reconnu/annoncer.js), base INVENTÉE (outils/reconnu/banc.jsx) ; les événements ont la forme que la
//  numérotation produit (`repubReconnus`). 390 sombre et clair, 1512.
//   J1 « N° 117 reconnu » (+1), le robot inquiet ; l'avertissement RESTE jusqu'à son toucher ;
//   J2 dépliée : « L'ancienne annonce est encore en ligne · N° 117 · Supprime-la », « Voir l'ancienne », « Compris » ;
//      l'autre (son ancienne partie) : « Republiée sur Lucie · N° 103 », sans avertissement ;
//   J3 « Voir l'ancienne » ouvre SON annonce (rien n'est supprimé) ; une fois.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules')) ? path.join(RACINE, 'node_modules') : '/home/user/cancale-v67/node_modules';
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8979;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-repub-reconnu-ile');
const DOSSIER = path.join(os.tmpdir(), 'banc-repub-reconnu-ile-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'reconnu', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    } }] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'reconnu', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });


// Les événements tels que la numérotation les produit (`repubReconnus`, src/ecrans/Comptabilite.jsx — audit-repub-reconnu.cjs l'exécute).
const LOT = { repub: [
  { id: 'ancienne:30017:117', idReconnu: 'repub:30017:117', item: '30017', uid: '111', numero: '117', par: 'repub', ancien: '20017', titre: 'Nike Air Max 90 blanche 42', photo: 'PHOTO' },
  { id: 'repub:30003:103', idReconnu: 'repub:30003:103', item: '30003', uid: '111', numero: '103', par: 'repub', ancien: '', titre: 'Nike Air Max 90 blanche 42', photo: 'PHOTO' }] };
const LIRE = () => { const i = document.querySelector('.n-ile'); if (!i) return null; const r = i.getBoundingClientRect();
  return { n: i.getAttribute('data-reconnu-ile'), corps: (i.querySelector('[data-n-ile-corps]') || {}).textContent || '', titre: (i.querySelector('[data-n-ile-titre]') || {}).textContent || '', robot: (i.querySelector('[data-n-ile-robot]') || { getAttribute: () => '' }).getAttribute('data-n-ile-robot'),
    lignes: [...i.querySelectorAll('[data-reconnu-ligne]')].map((x) => ({ sorte: x.getAttribute('data-reconnu-ligne'), n: x.getAttribute('data-reconnu-numero'), txt: x.textContent.replace(/\s+/g, ' ').trim() })),
    gestes: [...i.querySelectorAll('[data-reconnu-ligne] button[data-n-ile-geste]')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent.trim(), h: Math.round(q.height), f: b.getAttribute('data-n-ile-geste') }; }),
    l: Math.round(r.width) }; };
async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `R${largeur}-${theme}`;
  await page.addInitScript(() => { window.open = (u) => { window.__ouvert = String(u); return null; }; });
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-pret]', { state: 'attached' });
  await page.evaluate(() => { window.__store.vrm_filigrane_explique = { at: '2026-12-01T00:00:00Z' }; });
  const n = await page.evaluate((l) => window.__annoncer({ ...l, repub: l.repub.map((r) => ({ ...r, photo: window.__photo })), presents: new Set(), nomCompte: (u) => ({ 111: 'Lucie' })[u] || '' }), LOT);
  await page.waitForSelector('.n-ile[data-reconnu-ile]', { timeout: 8000 });
  await page.waitForTimeout(1500);
  const pil = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-1-pilule.png`) });
  dit(n === 2 && pil && pil.n === '2' && /N° 117 reconnu/.test(pil.titre) && pil.robot === 'souci' && pil.corps === 'et 1 autre', `${nom} l’île : « N° 117 reconnu », « et 1 autre » (jamais un « +1 » muet), le robot inquiet`, pil);
  // Elle RESTE (l'avertissement ne part pas seul) : 9 s plus tard, toujours là.
  await page.waitForTimeout(8000);
  dit(await page.evaluate(() => !!document.querySelector('.n-ile')), `${nom} l’avertissement reste jusqu’à SON toucher`);
  await page.click('.n-ile-toucher');
  await page.waitForSelector('.n-ile [data-reconnu-ligne="ancienne"]', { timeout: 4000 });
  await page.waitForTimeout(500);
  const dep = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-2-depliee.png`) });
  const a = dep.lignes.find((x) => x.sorte === 'ancienne') || {}, r = dep.lignes.find((x) => x.sorte === 'repub') || {};
  dit(/L’ancienne annonce est encore en ligne|L'ancienne annonce est encore en ligne/.test(a.txt) && /N° 117/.test(a.txt) && /Supprime-la/.test(a.txt), `${nom} dépliée : « L’ancienne annonce est encore en ligne · N° 117 · Supprime-la »`, a);
  dit(/Republiée sur Lucie/.test(r.txt) && /N° 103/.test(r.txt) && !/ancienne/i.test(r.txt), `${nom} l’autre : « Republiée sur Lucie · N° 103 », sans avertissement`, r);
  const g = dep.gestes; dit(g.some((x) => /Voir l’ancienne|Voir l'ancienne/.test(x.t)) && g.filter((x) => x.f === 'plein').length === 1 && g.every((x) => x.h >= 44), `${nom} « Voir l’ancienne » et UN « Compris », 44 px`, g);
  const d = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `${nom} aucun débordement`, d);
  await page.click('[data-reconnu-ancienne]');
  const ouv = await page.evaluate(() => window.__ouvert || '');
  dit(ouv === 'https://www.vinted.fr/items/20017', `${nom} « Voir l’ancienne » ouvre SON annonce sur Vinted (rien n’est supprimé)`, ouv);
  const n2 = await page.evaluate((l) => window.__annoncer({ ...l, presents: new Set(), nomCompte: () => '' }), LOT);
  dit(n2 === 0, `${nom} une fois : redonné ⇒ rien`, n2);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}
(async () => {
  await construire();
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const p of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' }]) {
      console.log(`— ${p.largeur} ${p.theme}`); try { await passe(nav, p); } catch (e) { dit(false, `passe ${p.largeur} ${p.theme} : ${String(e.message || e).slice(0, 300)}`); }
    }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
