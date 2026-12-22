require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA PAGE PUBLIQUE vrm.center/nouveautes (1er déc., lot nouveautes-publique)
//  Le VRAI build (dist/), les réécritures de vercel.json, aucune donnée lue.
//   N1 /nouveautes répond la page générée (aux deux tailles, clair et sombre) : des semaines,
//      la plus récente en haut, chaque nouveauté avec son titre ; aucune ligne du
//      propriétaire, aucun n° de version d'extension ; aucune erreur de page ;
//   N2 rien ne déborde (320, 390, 1512) ; « Ouvrir VRM » et la marque font 44 px ;
//   N3 le sombre est sombre (fond rendu foncé), le clair est clair ;
//   N4 le pied de la page d'accueil porte le lien « Nouveautés », et le toucher y mène.
//  CAPTURES=dossier : 390 et 1512, clair et sombre — à REGARDER (§6.2).
//  BANC_DIST=chemin d'un autre build (preuve sur le code d'avant). BANC_PORT=… (défaut aléatoire).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || (14000 + Math.floor(Math.random() * 4000));
const CAPT = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };

const REECRIT = (() => { try { return (JSON.parse(fs.readFileSync(path.join(RACINE, 'vercel.json'), 'utf8')).rewrites || []).filter((r) => !/^\/api\//.test(r.source)); } catch (_) { return []; } })();
const fichierDe = (url) => {
  const p = url.split('?')[0].split('#')[0];
  for (const r of REECRIT) { const m = new RegExp('^' + r.source + '$').exec(p); if (m) return r.destination.replace(/\$(\d)/g, (_, i) => m[Number(i)]); }
  return p;
};
// (21 déc.) Comme Vercel : le fichier du build d'abord, la réécriture ensuite (sinon « /assets/(.*) » envoie les scripts à l'API).
const existe = (rel) => { const p = path.join(DIST, rel); return p.startsWith(DIST) && fs.existsSync(p) && fs.statSync(p).isFile(); };
const srv = http.createServer((q, r) => {
  const brut = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
  let f = brut !== '/' && existe(brut) ? brut : fichierDe(q.url);
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});

(async () => {
  await new Promise((ok_) => srv.listen(PORT, ok_));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu-compositing'] });
  // Les ids du propriétaire, lus dans la vraie liste.
  const { NOUVEAUTES } = await import('file://' + path.join(RACINE, 'src', 'nouveautes.js'));
  const proprio = NOUVEAUTES.filter((n) => n.pour === 'proprietaire').map((n) => n.id);
  try {
    for (const [nom, largeur, hauteur, mobile] of [['390', 390, 844, true], ['1512', 1512, 900, false]]) {
      for (const sombre of [false, true]) {
        const t = `${nom}${sombre ? ' sombre' : ''}`;
        const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, colorScheme: sombre ? 'dark' : 'light', reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'fr-FR' });
        await ctx.route(/^https?:\/\/(?!localhost)/, (rt) => rt.abort());
        const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
        const rep = await pg.goto(`http://localhost:${PORT}/nouveautes`, { waitUntil: 'load', timeout: 60000 });
        const v = await pg.evaluate((proprio) => {
          const sem = [...document.querySelectorAll('[data-semaine]')].map((s) => ({ lundi: s.getAttribute('data-semaine'), n: s.querySelectorAll('[data-nouveaute]').length, titres: [...s.querySelectorAll('[data-nouveaute] b')].filter((b) => b.textContent.trim()).length }));
          const ids = [...document.querySelectorAll('[data-nouveaute]')].map((l) => l.getAttribute('data-nouveaute'));
          const lum = (s) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(s || ''); return m ? (Number(m[1]) * 0.2126 + Number(m[2]) * 0.7152 + Number(m[3]) * 0.0722) / 255 : null; };
          const h = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().height : 0; };
          return {
            page: document.body.hasAttribute('data-nouveautes-publiques'), sem, ids, proprioVu: ids.filter((i) => proprio.includes(i)),
            version: /Extension \d+\.\d+/i.test(document.body.innerText),
            deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
            fond: lum(getComputedStyle(document.querySelector('main') || document.body).backgroundColor),
            ouvrir: h('.ouvrir'), marque: h('.marque'),
          };
        }, proprio);
        dit(rep && rep.status() === 200 && v.page, `${t} N1 /nouveautes répond la page générée`, `statut ${rep && rep.status()}`);
        const tri = v.sem.every((s, i) => i === 0 || s.lundi < v.sem[i - 1].lundi);
        dit(v.sem.length >= 1 && tri && v.sem.every((s) => s.n >= 1 && s.titres === s.n), `${t} N1 ${v.sem.length} semaines, la plus récente en haut, chaque nouveauté titrée`, JSON.stringify(v.sem.slice(0, 3)));
        dit(v.proprioVu.length === 0 && !v.version, `${t} N1 aucune ligne du propriétaire, aucun n° de version`, JSON.stringify(v.proprioVu));
        dit(erreurs.length === 0, `${t} N1 aucune erreur de page`, erreurs.join(' | '));
        dit(!v.deborde, `${t} N2 rien ne déborde`);
        dit(v.ouvrir >= 44 && v.marque >= 44, `${t} N2 « Ouvrir VRM » et la marque : 44 px`, `${v.ouvrir} · ${v.marque}`);
        dit(v.fond != null && (sombre ? v.fond < 0.3 : v.fond > 0.7), `${t} N3 le fond suit le thème`, String(v.fond));
        if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `nouveautes-${nom}${sombre ? '-sombre' : ''}.png`), fullPage: false }); }
        if (nom === '390' && !sombre) {
          await pg.setViewportSize({ width: 320, height: 700 });
          dit(!(await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), '320 N2 rien ne déborde');
        }
        await ctx.close();
      }
    }
    // N4 le pied de l'accueil.
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'fr-FR' });
    await ctx.route(/^https?:\/\/(?!localhost)/, (rt) => rt.abort());
    await ctx.route(/supabase\.co|\/api\//, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const lien = pg.locator('footer [data-lien-nouveautes]');
    await lien.waitFor({ timeout: 45000 }).catch(() => {});
    const n = await lien.count();
    dit(n === 1 && (await lien.getAttribute('href')) === '/nouveautes', 'N4 le pied de l’accueil porte « Nouveautés » ⇒ /nouveautes');
    if (n === 1) {
      if (CAPT) { await lien.scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(CAPT, 'accueil-pied-390.png') }); }
      await lien.click();
      await pg.waitForLoadState('load');
      dit(await pg.evaluate(() => document.body.hasAttribute('data-nouveautes-publiques')), 'N4 le toucher mène à la page des nouveautés');
    }
    await ctx.close();
  } catch (e) { dit(false, 'le banc a levé', String(e && e.message || e).slice(0, 300)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
