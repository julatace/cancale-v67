// Exporte les démos « Voir comment ça marche » (src/demos/) en vidéo : WebM (Playwright) puis MP4 (ffmpeg, s'il est là).
// C'est le MÊME lecteur que dans l'app (`?demo-video=<id>`, src/demos/DemoVideo.jsx), sur les mêmes données inventées,
// joué en temps réel et filmé par le navigateur.
// Lancer (après `npm run build`) :
//   OUT=/un/dossier node scripts/demos-video.cjs            → <id>-clair.webm/.mp4 et <id>-sombre.webm/.mp4
//   DEMOS=vente,achat   THEMES=sombre   ECHELLE=2 (défaut 2 : le film de 400×640 agrandi deux fois, filmé en 800×1280 — `&echelle=` de DemoVideo)
// ⚠️ Les vidéos ne montent JAMAIS dans le dépôt (poids) : elles se régénèrent après chaque changement d'une démo.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const OUT = process.env.OUT;
if (!OUT) { console.log('Indique le dossier de sortie : OUT=/chemin node scripts/demos-video.cjs'); process.exit(1); }
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('Lance d\'abord npm run build.'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const DEMOS = liste('DEMOS', 'brancher,publier,republier,favoris,vente,achat,argent,scanner');
const THEMES = liste('THEMES', 'clair,sombre');
const K = Number(process.env.ECHELLE) || 2;
const W = 400, H = 640;
const TYPES = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(DIST, p);
  if (f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); return r.end(fs.readFileSync(f)); }
  r.writeHead(200, { 'content-type': 'text/html' }); r.end(fs.readFileSync(path.join(DIST, 'index.html')));
});
const ffmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch (_) { return false; } })();
srv.listen(0, '127.0.0.1', async () => {
  const racine = 'http://127.0.0.1:' + srv.address().port;
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const faits = [];
  for (const id of DEMOS) for (const theme of THEMES) {
    const dossier = path.join(OUT, '.brut-' + id + '-' + theme); fs.mkdirSync(dossier, { recursive: true });
    const ctx = await nav.newContext({ viewport: { width: W * K, height: H * K }, deviceScaleFactor: 1, colorScheme: theme === 'sombre' ? 'dark' : 'light', locale: 'fr-FR', recordVideo: { dir: dossier, size: { width: W * K, height: H * K } } });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    const pg = await ctx.newPage();
    await pg.goto(`${racine}/?demo-video=${id}${theme === 'sombre' ? '&sombre=1' : ''}${K > 1 ? '&echelle=' + K : ''}`, { waitUntil: 'domcontentloaded' });
    let ok = await pg.waitForSelector('[data-demo-video][data-demo-fini="1"]', { timeout: 60000 }).then(() => true).catch(() => false);
    await pg.waitForTimeout(1200);   // la dernière image tient un instant
    // Le film REMPLIT l'image filmée (rouge si le film reste petit dans un coin de la vidéo).
    const couvre = await pg.evaluate(() => { const e = document.querySelector('[data-demo-video] > div'); const b = e && e.getBoundingClientRect(); return b ? b.width / window.innerWidth : 0; });
    if (couvre < 0.6) ok = false, console.log(`KO  ${id} ${theme} : le film ne couvre que ${Math.round(couvre * 100)} % de la largeur filmée`);
    const v = pg.video(); await ctx.close();
    const brut = await v.path();
    const webm = path.join(OUT, `${id}-${theme}.webm`);
    fs.renameSync(brut, webm); fs.rmSync(dossier, { recursive: true, force: true });
    let mp4 = '';
    if (ffmpeg) {
      mp4 = path.join(OUT, `${id}-${theme}.mp4`);
      try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', mp4]); } catch (e) { mp4 = ''; }
    }
    const taille = (f) => (f && fs.existsSync(f) ? Math.round(fs.statSync(f).size / 1024) + ' Ko' : '—');
    console.log(`${ok ? 'OK  ' : 'KO  '}${id} ${theme} : ${webm} (${taille(webm)})${mp4 ? ` · ${mp4} (${taille(mp4)})` : ''}`);
    faits.push(ok);
  }
  await nav.close(); srv.close();
  if (faits.some((x) => !x)) process.exit(1);
});
