// PLANCHE — LES SIX DESSINS DU « + » DE LA BARRE DU BAS, CÔTE À CÔTE
// (3 déc., photos-parcours — Julien : « améliore le bouton plus, c'est dégueulasse » ; « simple, minimaliste, beau »)
//
// L'app réelle (dist/), données INVENTÉES (aucune base : toutes les lectures rendent []). Pour chaque dessin 1–6
// (`data-n-plus-style`, src/natif/BarreOnglets.jsx `PLUS_STYLE`), le bas de l'écran à 390 px, tactile, deviceScaleFactor 2,
// sombre puis clair ; une planche numérotée : la rangée sombre, la rangée claire dessous.
// Ce n'est pas un contrôle : il rapporte (chaque dessin rendu, sa cible ≥ 44, au milieu, dans la barre) et écrit la planche.
//
// `PLANCHE=<fichier.png>` (défaut : planche-plus.png dans le dossier temporaire), `BANC_PORT` (défaut 7983).
'use strict';
require('./_porte-banc.cjs');
const path = require('path');
const fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7983;
const PLANCHE = process.env.PLANCHE || path.join(os.tmpdir(), 'planche-plus.png');
const NOMS = { 1: 'Galet carré', 2: 'Pilule « Nouveau »', 3: 'Onglet comme les autres', 4: 'Disque graphite', 5: 'Verre dépoli', 6: 'Cercle-plus au trait' };
const W = 390, H = 844, BAS = 132;

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — npm run build d\'abord'); process.exit(1); }
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const images = { sombre: {}, clair: {} };
  let ko = 0;
  try {
    for (const theme of ['sombre', 'clair']) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      await ctx.addInitScript((th) => { try { if (!localStorage.getItem('__banc_pose__')) { localStorage.setItem('__banc_pose__', '1'); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_prenom', JSON.stringify('Julien')); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: '2026-10-01T00:00:00Z' })); localStorage.setItem('vrm_apparence', JSON.stringify(th)); localStorage.setItem('vinted_dark', JSON.stringify(th === 'sombre')); } } catch (_) {} }, theme);
      await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      await ctx.route('**/rest/v1/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' }));
      await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => document.querySelector('nav[data-n-onglets] .n-onglet-plus'), null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(5000);
      for (let n = 1; n <= 6; n++) {
        const m = await pg.evaluate((k) => {
          const nav = document.querySelector('nav[data-n-onglets]'); if (!nav) return null;
          nav.setAttribute('data-n-plus-style', String(k));
          const d = nav.querySelector('.n-onglet-plus-disque').getBoundingClientRect(), r = nav.getBoundingClientRect();
          const tabs = [...nav.querySelectorAll(':scope > .n-onglet')].map((t) => t.getBoundingClientRect().width);
          return { cx: d.left + d.width / 2, vw: document.documentElement.clientWidth, w: d.width, h: d.height, dans: d.top >= r.top - 0.5 && d.bottom <= r.bottom + 0.5, minOnglet: Math.min(...tabs) };
        }, n);
        await pg.waitForTimeout(250);
        const bon = !!m && Math.abs(m.cx - m.vw / 2) <= 0.5 && m.w >= 44 && m.h >= 44 && m.dans && m.minOnglet >= 44;
        if (!bon) ko++;
        console.log(`${bon ? '  ✅' : '  ❌'} ${theme} ${n} · ${NOMS[n]} : ${m ? `${m.w.toFixed(0)} × ${m.h.toFixed(0)}, écart ${(m.cx - m.vw / 2).toFixed(2)} px, onglet le plus étroit ${m.minOnglet.toFixed(1)} px` : 'barre absente'}`);
        images[theme][n] = (await pg.screenshot({ clip: { x: 0, y: H - BAS, width: W, height: BAS } })).toString('base64');
      }
      await ctx.close();
    }
    // La planche : une page HTML qui pose les captures (deviceScaleFactor 2 : aucune perte).
    const cellule = (th, n) => `<figure><figcaption><b>${n}</b>${NOMS[n]}</figcaption><img src="data:image/png;base64,${images[th][n]}" width="${W}" height="${BAS}"></figure>`;
    const rangee = (th, titre) => `<h2>${titre}</h2><div class="r">${[1, 2, 3, 4, 5, 6].map((n) => cellule(th, n)).join('')}</div>`;
    const html = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;padding:28px 32px 36px;background:#16181C;font:500 15px/1.3 -apple-system,system-ui,sans-serif;color:#E9ECEF}
      h1{font:700 22px/1 system-ui,sans-serif;margin:0 0 6px;letter-spacing:-.3px} p{margin:0 0 18px;color:#9AA3AB;font-size:13px}
      h2{font:600 12px/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8C959D;margin:22px 0 10px}
      .r{display:grid;grid-template-columns:repeat(6,${W}px);gap:18px} figure{margin:0} img{display:block;border-radius:14px;box-shadow:0 0 0 1px rgb(255 255 255/.08)}
      figcaption{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:14px;color:#D5DADF}
      figcaption b{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#2E3339;color:#fff;font:700 13px/1 system-ui}
    </style><h1>Le « + » de la barre du bas — six dessins</h1><p>390 px, iPhone ×2, l'app réelle, données inventées. Onglet allumé : Aujourd'hui.</p>
    ${rangee('sombre', 'Sombre')}${rangee('clair', 'Clair')}`;
    const ctx = await b.newContext({ viewport: { width: 64 + 6 * W + 5 * 18, height: 470 }, deviceScaleFactor: 2 });
    const pg = await ctx.newPage();
    await pg.setContent(html);
    fs.mkdirSync(path.dirname(PLANCHE), { recursive: true });
    await pg.screenshot({ path: PLANCHE, fullPage: true });
    await ctx.close();
    console.log(`\nplanche : ${PLANCHE}`);
  } finally { await b.close(); srv.close(); }
  process.exit(ko ? 1 : 0);
})();
