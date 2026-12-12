require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE SOMBRE INTACT (12 déc., lot « mode-clair ») : les corrections du mode clair passent par les jetons du CLAIR ; le
//  sombre (l'apparence par défaut) ne doit pas bouger d'un pixel. Ce banc rend un échantillon d'écrans en SOMBRE avec deux
//  builds — `AVANT=<dist d'avant>` et `BANC_DIST` (défaut : dist/) — sur la même base inventée, la même horloge, animations
//  coupées, et compare les captures pixel par pixel (décodées dans la page). Rouge si un pixel diffère au-delà d'un bruit
//  d'anticrénelage (≤ 0,05 % des pixels, écart ≤ 24 par canal ignoré).
//  `ECRANS=a,b` (paramètres d'URL `tab`), `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const AVANT = process.env.AVANT;
if (!AVANT || !fs.existsSync(AVANT)) { console.log('⚠️ AVANT=<dist d’avant> manquant — banc non lancé'); process.exit(0); }
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const ECRANS = String(process.env.ECRANS || 'journee,annonces,ventes,achats,compta,garage,messages,settings').split(',');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-sombre-intact');
fs.mkdirSync(SHOTS, { recursive: true });
// Un second serveur pour le build d'avant (même code de service que design-passe).
const PORT2 = PORT + 1;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv2 = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(AVANT, f);
  if (!p.startsWith(AVANT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const FIGER = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}.n-ile-zone{display:none!important}';

async function capture(nav, W, port, url, b) {
  const sauve = process.env.BANC_URL; process.env.BANC_URL = `http://localhost:${port}`;
  const { ctx, pg } = await P.ouvrir(nav, { W, sombre: true, b, url });
  if (sauve === undefined) delete process.env.BANC_URL; else process.env.BANC_URL = sauve;
  try {
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
    await pg.addStyleTag({ content: FIGER }).catch(() => {});
    await pg.waitForTimeout(5000);
    await pg.addStyleTag({ content: FIGER }).catch(() => {});
    await pg.evaluate(() => { for (const e of document.querySelectorAll('*')) if (e.scrollTop) e.scrollTop = 0; });
    await pg.waitForTimeout(300);
    return await pg.screenshot();
  } finally { await ctx.close(); }
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r)); await new Promise((r) => srv2.listen(PORT2, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const juge = await (await nav.newContext()).newPage();
  try {
    for (const W of LARGEURS) for (const e of ECRANS) {
      // Un état passager (« Enregistré », une île) peut tomber dans une seule des deux prises : un écart ⇒ deux nouvelles
      // prises ; seul un écart qui REVIENT est rouge (une couleur changée revient à chaque fois).
      let d = null;
      for (let essai = 0; essai < 2 && !(d && !d.taille && d.diff / d.total <= 0.0005); essai++) {
      const b = base();
      const a = await capture(nav, W, PORT2, '/?tab=' + e, b);
      const n = await capture(nav, W, PORT, '/?tab=' + e, b);
      fs.writeFileSync(path.join(SHOTS, `${e}-${W}-avant.png`), a); fs.writeFileSync(path.join(SHOTS, `${e}-${W}-apres.png`), n);
      d = await juge.evaluate(async ([x, y]) => {
        const img = async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
        const A = await img(x), B = await img(y); if (A.width !== B.width || A.height !== B.height) return { taille: true };
        let diff = 0; for (let i = 0; i < A.data.length; i += 4) { if (Math.abs(A.data[i] - B.data[i]) > 24 || Math.abs(A.data[i + 1] - B.data[i + 1]) > 24 || Math.abs(A.data[i + 2] - B.data[i + 2]) > 24) diff++; }
        return { diff, total: A.data.length / 4 };
      }, [a.toString('base64'), n.toString('base64')]);
      }
      dit(!d.taille && d.diff / d.total <= 0.0005, `${e} ${W} : le sombre est le même, pixel pour pixel`, d);
    }
  } finally { await nav.close(); srv.close(); srv2.close(); }
  console.log(`\n${ko ? '❌' : '✅'} sombre-intact : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
