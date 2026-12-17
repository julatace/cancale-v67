// ════════════════════════════════════════════════════════════════════════
//  BANC « L'ÎLE N'EST JAMAIS UNE PILULE VIDE » (15 déc., revue-parfaite-a — trouvé par la revue B à 1512, clair)
//
//  Le défaut : à la fin de sa vie, l'île se resserre en capsule (`ferme`, 440 ms) puis s'efface (`parti`, 180 ms) ; son
//  CONTENU, lui, disparaît en 0,12 s. Pendant ~0,5 s, une pilule BLANCHE VIDE (le fond = --n-carte en clair) restait en
//  haut de la page. Même chose à sa naissance (capsule opaque, contenu posé 0,17 s après).
//  Le VRAI composant (src/natif/Ile.jsx + ile.js + ile.css, assemblés par esbuild), données SYNTHÉTIQUES. Il juge, image par
//  image (requestAnimationFrame), de la naissance au départ, à 1512 souris clair, 1512 sombre et 390 tactile clair :
//    V1 aucune image où la pilule se voit (opacité > 0,35) alors que son contenu ne se voit pas (opacité < 0,35) ;
//    V2 l'île s'ouvre bien (phase « ouvert » vue, contenu lisible) et part (plus de `.n-ile` à la fin) — le banc mesure une vraie vie.
//  Sur le code d'avant : V1 rouge (≈ 25 images de pilule vide à la fermeture).
// ════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(__dirname, '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d != null && d !== '' ? '  → ' + String(d).slice(0, 400) : '')); } };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ile-vide-')); const out = path.join(dir, 'out'); fs.mkdirSync(out);
  const S = (f) => JSON.stringify(path.join(RACINE, 'src', ...f.split('/')));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Ile } from ${S('natif/Ile.jsx')};
import { montrerIle } from ${S('natif/ile.js')};
import { ajouterSourceApp } from ${S('i18n/index.js')};
import frApp from ${S('i18n/langues/fr.js')};
ajouterSourceApp(frApp);
window.__montrer = () => montrerIle({ cle: 'toast:banc', t1: 'Réglage enregistré', icone: 'check', sorte: 'toast', duree: 1500 });
createRoot(document.getElementById('r')).render(<main><h1>Aujourd’hui</h1><Ile/></main>);
`);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: out, format: 'esm', jsx: 'automatic', external: ['/brands/*'],
    loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl', '.webp': 'dataurl' }, nodePaths: [NM], logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false}' } });
  const natif = ['jetons.css'].map((f) => path.join(RACINE, 'src', 'natif', f)).filter((f) => fs.existsSync(f));
  natif.forEach((f, i) => fs.copyFileSync(f, path.join(out, `natif${i}.css`)));
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${natif.map((f, i) => `<link rel="stylesheet" href="/natif${i}.css">`).join('')}${fs.existsSync(path.join(out, 'entree.css')) ? '<link rel="stylesheet" href="/entree.css">' : ''}<style>body{margin:0;background:var(--n-fond,#DFE1E5)}main{padding:80px 20px}</style></head><body><div id="r"></div><script type="module" src="/entree.js"></script></body></html>`);
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/') f = '/index.html'; const p = path.join(out, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, theme] of [[1512, 'light'], [1512, 'dark'], [390, 'light']]) {
      const tel = W < 600;
      const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, isMobile: tel, hasTouch: tel, colorScheme: theme, reducedMotion: 'no-preference' });
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${PORT}/`); await pg.waitForSelector('main');
      await pg.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); }, theme);
      const r = await pg.evaluate(() => new Promise((fin) => {
        const vu = { ex: [], vides: 0, ouvert: false, lisible: false, images: 0, phases: [] };
        window.__montrer();
        const t0 = performance.now();
        const pas = () => {
          const il = document.querySelector('.n-ile');
          if (il) {
            vu.images++;
            const c = il.querySelector('.n-ile-contenu');
            const oP = Number(getComputedStyle(il).opacity), oC = c ? Number(getComputedStyle(c).opacity) : 0;
            const ph = il.getAttribute('data-n-ile-phase');
            if (vu.phases[vu.phases.length - 1] !== ph) vu.phases.push(ph);
            if (ph === 'ouvert') vu.ouvert = true;
            if (oC > 0.9) vu.lisible = true;
            if (oP > 0.35 && oC < 0.35) { vu.vides++; if (vu.ex.length < 6) vu.ex.push(ph + ' ' + oP.toFixed(2) + '/' + oC.toFixed(2)); }
          }
          if (performance.now() - t0 < 5000) requestAnimationFrame(pas); else fin({ ...vu, reste: !!document.querySelector('.n-ile') });
        };
        requestAnimationFrame(pas);
      }));
      const nom = `${W} ${theme === 'dark' ? 'sombre' : 'clair'}`;
      dit(r.vides === 0, `V1 ${nom} : aucune image de pilule vide (${r.vides} sur ${r.images})`, r.phases.join(' → ') + ' ; ' + r.ex.join(', '));
      dit(r.ouvert && r.lisible && !r.reste, `V2 ${nom} : l'île s'ouvre, se lit, puis part (${r.phases.join(' → ')})`);
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ ile-jamais-vide : ${ko} rouge(s), ${ok} verts` : `\n✅ ile-jamais-vide : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
