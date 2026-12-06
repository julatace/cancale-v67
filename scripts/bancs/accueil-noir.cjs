// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA PAGE D'ACCUEIL, NOIRE ET COURTE » (4 déc., Julien : « l'écran d'accueil, là où les personnes arrivent,
//  n'a pas du tout bougé […] il est pas bien du tout » ; « le design est noir »)
//  Vrai `dist/`, 390 tactile et 1512, thème du système sombre, en français :
//   N1 la nuit, le fond de la page est le GRIS FONCÉ DE MA JOURNÉE (#22262B, ±6 par canal, lu sur les pixels) — jamais
//      noir (décision de Julien, 4 déc. 17 h 20 : « oublie totalement le design en noir ») ; il était #27272D (dégradé) ;
//   N2 les questions fréquentes sont REPLIÉES à l'arrivée (<details> fermés) et chacune s'ouvre d'un toucher ;
//   N3 la page tient en moins d'écrans au téléphone (hauteur ≤ 11 400 px à 390 ; 12 100 avant) ;
//   N4 les images de l'app sont celles du registre (public/accueil/captures.json) et aucune ne date d'avant le
//      design actuel : l'image du téléphone en haut est la capture `journee` du registre (empreinte relue).
//  Rapporte, ne meurt pas ; code de sortie 1 au premier rouge.
//    npm run build && node scripts/bancs/accueil-noir.cjs     (BANC_DIST=… pour juger un autre build)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), crypto = require('crypto');
require('./_porte-banc.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let p = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
let ko = 0;
const dit = (ok, m, d = '') => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const base = `http://localhost:${srv.address().port}/`;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  try {
    for (const [W, H, tel] of [[390, 844, true], [1512, 900, false]]) {
      const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: tel, hasTouch: tel, colorScheme: 'dark', locale: 'fr-FR' });
      const pg = await ctx.newPage();
      await pg.route(/supabase\.co|stripe|vercel-insights/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await pg.goto(base, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-accueil] h1', { timeout: 20000 });
      await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(1200);
      // N1 : le fond, lu sur les PIXELS (à gauche, sous la barre, là où il n'y a que la page)
      const png = await pg.screenshot({ clip: { x: 2, y: 220, width: 6, height: 6 } });
      const px = await pg.evaluate(async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = 6; c.height = 6; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(3, 3, 1, 1).data].slice(0, 3); }, png.toString('base64'));
      const gris = [0x22, 0x26, 0x2B];
      dit(px.every((v, i) => Math.abs(v - gris[i]) <= 6), `N1 ${W} · la nuit, le fond de la page est le gris de Ma journée (#22262B), pas le noir`, `rgb(${px.join(',')})`);
      // N2 : les questions repliées, puis ouvertes d'un toucher
      const q0 = await pg.evaluate(() => { const d = [...document.querySelectorAll('[data-faq] details[data-question]')]; return { n: d.length, ouvertes: d.filter((x) => x.open).length }; });
      dit(q0.n >= 6 && q0.ouvertes === 0, `N2 ${W} · ${q0.n} questions, toutes repliées à l'arrivée`, JSON.stringify(q0));
      const premiere = pg.locator('[data-faq] details[data-question] > summary').first();
      await premiere.scrollIntoViewIfNeeded().catch(() => {}); await premiere.click().catch(() => {}); await pg.waitForTimeout(300);
      const vue = await pg.evaluate(() => { const d = document.querySelector('[data-faq] details[data-question]'); const p = d && d.querySelector('p'); return !!(d && d.open && p && p.getClientRects().length && p.innerText.trim()); });
      dit(vue, `N2 ${W} · toucher une question montre sa réponse`);
      // N3 : la longueur au téléphone
      if (tel) {
        const h = await pg.evaluate(() => document.documentElement.scrollHeight);
        dit(h <= 11400, 'N3 390 · la page tient en moins d’écrans (≤ 11 400 px)', `${h} px`);
      }
      // N4 : l'image du téléphone en haut = la capture `journee` du registre
      const reg = JSON.parse(fs.readFileSync(path.join(RACINE, 'public', 'accueil', 'captures.json'), 'utf8'));
      const src = await pg.evaluate(() => { const i = document.querySelector('.av-tel-haut img'); return i ? i.currentSrc || i.src : ''; });
      const nom = (src.match(/accueil\/([^/?#]+\.webp)/) || [])[1] || '';
      const f = nom ? path.join(DIST, 'accueil', nom) : '';
      const sha = f && fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : '';
      dit(/^journee-(clair|sombre)\.webp$/.test(nom) && reg[nom] && reg[nom].sha256 === sha && reg[nom].modeExemple === true, `N4 ${W} · l'image du haut est la capture du registre (mode exemple)`, nom || '(aucune)');
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} accueil-noir : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
