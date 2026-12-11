// ════════════════════════════════════════════════════════════════════════════
//  BANC « ÉCRAN D'OUVERTURE : LE MOT VRM, LA BARRE ET SON POURCENTAGE » (8 déc., #1864 ; repris en partie le 11 déc.,
//  lot interface-oublies : le pourcentage est la valeur de la barre écrite en CSS, aucun octet de JS).
//  Les règles du HTML sont jugées par scripts/audit-chargement-barre.cjs ; ce banc les MESURE dans Chromium.
//
//    node scripts/bancs/chargement-barre.cjs [dist] [port]      CAPTURES=<dossier>   MUTATION=fige|toujours
//
//  Le vrai build, sans base (aucune session : l'écran d'ouverture montre le mot, la barre, le pourcentage — le squelette
//  natif est pour une session ouverte). Le morceau principal de l'app est retenu 1,6 s pour que l'écran se voie.
//  Relevé à chaque image, dans la page (aucun libellé) : `--vrm-boot-p` (posé par src/demarrage.js aux jalons) et
//  `--vrm-boot-pc` CALCULÉ (le nombre que le compteur écrit) :
//    R1 · le chiffre n'est JAMAIS devant la barre : pc ≤ round(p × 100) à chaque image ;
//    R2 · il ne recule jamais ;
//    R3 · il n'écrit jamais 100 tant que l'écran est là ;
//    R4 · il SUIT les jalons : « réduire les animations » (aucun glissé), à CHAQUE image pc = round(p × 100), et il a
//         valu au moins deux jalons. (Avec les animations, le chiffre glisse comme la barre — .6 s — et l'app, qui prend
//         le fil principal dès le jalon « lancée », ne laisse souvent qu'une image : R1–R3 y suffisent.)
//    R5 · il se voit (opacité du pourcentage ≈ celle de la barre) ; sans `@property` il serait caché (audit P2).
//  Captures (à REGARDER) : 390 × 844 sombre et clair, 1512 × 945 sombre, à ~1,2 s.
//  MUTATION=fige (le chiffre ne suit plus la barre) ou toujours (il écrit 100) : le banc DOIT rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const CAPTURES = process.env.CAPTURES || path.join(os.tmpdir(), 'banc-chargement-barre');
const MUTATION = process.env.MUTATION || '';
const RETENUE_MS = 1600;
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const muter = (h) => MUTATION === 'fige' ? h.replace('--vrm-boot-pc:calc(var(--vrm-boot-p) * 100)', '--vrm-boot-pc:42')
  : MUTATION === 'toujours' ? h.replace('--vrm-boot-pc:calc(var(--vrm-boot-p) * 100)', '--vrm-boot-pc:100') : h;
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(''); }
  let corps = fs.readFileSync(p);
  if (f === '/index.html') corps = Buffer.from(muter(corps.toString('utf8')));
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(corps);
}).listen(PORT);

let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail !== undefined && !bon ? ' — ' + JSON.stringify(detail) : ''}`); };

function sonde() {
  const M = { im: [], parti: null };
  window.__barre = M;
  const pas = () => {
    const el = document.getElementById('vrm-demarrage');
    if (el) {
      const pc = el.querySelector('[data-vrm-boot-pc]'), rail = el.querySelector('.vrm-boot-rail');
      const cs = pc ? getComputedStyle(pc) : null;
      M.im.push({ t: Math.round(performance.now()), p: parseFloat(el.style.getPropertyValue('--vrm-boot-p') || getComputedStyle(el).getPropertyValue('--vrm-boot-p')) || 0,
        pc: cs ? parseInt(cs.getPropertyValue('--vrm-boot-pc'), 10) : null, opPc: cs ? +cs.opacity : null, opRail: rail ? +getComputedStyle(rail).opacity : null,
        cache: getComputedStyle(el.querySelector('.vrm-boot-centre')).display === 'none' });
    } else if (M.im.length && M.parti == null) M.parti = Math.round(performance.now());
    if (M.parti == null) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

async function ouvrir(nav, theme, largeur, hauteur, reduit) {
  const tel = largeur < 760;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: tel ? 3 : 2, isMobile: tel, hasTouch: tel, colorScheme: theme === 'clair' ? 'light' : 'dark', reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  if (theme === 'clair') await pg.addInitScript(() => { try { localStorage.setItem('vrm_apparence', '"clair"'); } catch (_) {} });
  await pg.addInitScript(sonde);
  await pg.route((u) => !u.href.startsWith(`http://127.0.0.1:${PORT}/`), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  let lacher = () => {}; const capturee = new Promise((ok) => { lacher = ok; });
  const entree = (fs.readFileSync(path.join(DIST, 'index.html'), 'utf8').match(/<script type="module"[^>]*src="([^"]+)"/) || [])[1];
  if (entree) await pg.route(`**${entree}`, async (r) => { await Promise.all([new Promise((ok) => setTimeout(ok, RETENUE_MS)), capturee]); r.continue(); });
  await pg.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'commit' });
  await pg.waitForFunction(() => performance.now() > 1200, null, { timeout: 15000 }).catch(() => {});
  let capture = path.join(CAPTURES, `ouverture-${largeur}-${theme}${reduit ? '-reduit' : ''}${MUTATION ? '-mutation-' + MUTATION : ''}.png`);
  try { const cdp = await ctx.newCDPSession(pg); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(capture, Buffer.from(data, 'base64')); }
  catch (e) { capture = 'capture ratée : ' + String(e.message).split('\n')[0].slice(0, 60); }
  lacher();
  await pg.waitForFunction(() => window.__barre && window.__barre.parti != null, null, { timeout: 30000 }).catch(() => {});
  // (la page peut se recharger d'elle-même — mise à jour, service : le relevé est alors perdu, la page rejouée une fois)
  const M = await pg.evaluate(() => window.__barre).catch(() => null);
  await ctx.close();
  return { M, capture };
}

(async () => {
  await new Promise((ok) => srv.listening ? ok() : srv.once('listening', ok));
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ ${DIST}/index.html absent : npm run build d'abord`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const [theme, l, h, reduit] of [['sombre', 390, 844], ['clair', 390, 844], ['sombre', 1512, 945], ['clair', 1512, 945], ['sombre', 390, 844, true]]) {
    console.log(`\n· ${l} · ${theme}${reduit ? ' · réduire les animations' : ''}${MUTATION ? ' · MUTATION ' + MUTATION : ''}`);
    let { M, capture } = await ouvrir(nav, theme, l, h, reduit);
    // une page où la sonde n'a vu AUCUNE image (machine chargée : aucune image peinte avant le départ) est rejouée une fois, et dite
    if (!(M && M.im && M.im.length)) { console.log('  ·  aucune image relevée : ouverture rejouée une fois'); ({ M, capture } = await ouvrir(nav, theme, l, h, reduit)); }
    if (process.env.DEBUG) console.log(JSON.stringify((M && M.im || []).filter((i, k, a) => !k || k === a.length - 1 || i.p !== a[k - 1].p || i.pc !== a[k - 1].pc || i.cache !== a[k - 1].cache)));
    const im = (M && M.im || []).filter((i) => !i.cache && i.pc != null && !Number.isNaN(i.pc));
    if (!im.length) { dit(false, 'relevé', { images: (M && M.im || []).length, cachees: (M && M.im || []).filter((i) => i.cache).length }); continue; }
    const devant = im.filter((i) => i.pc > Math.round(i.p * 100));
    dit(!devant.length, 'R1 le chiffre n’est jamais devant la barre (pc ≤ round(p × 100))', devant.slice(0, 3));
    const recul = im.findIndex((i, k) => k && i.pc < im[k - 1].pc);
    dit(recul < 0, 'R2 il ne recule jamais', recul < 0 ? undefined : im.slice(recul - 1, recul + 1));
    dit(!im.some((i) => i.pc >= 100), 'R3 jamais 100 tant que l’écran est là');
    const vals = [...new Set(im.map((i) => i.pc))], jalons = [...new Set(im.map((i) => Math.round(i.p * 100)))];
    if (reduit) {
      const ecart = im.filter((i) => i.pc !== Math.round(i.p * 100));
      dit(!ecart.length && jalons.filter((j) => vals.includes(j)).length >= 2, `R4 il suit les jalons à chaque image (barre : ${jalons.join(' → ')} ; chiffre : ${vals.join(' → ')})`, ecart.slice(0, 3));
    } else console.log(`  ·  barre : ${jalons.join(' → ')} ; chiffre : ${vals.slice(0, 12).join(' → ')} (${im.length} images)`);
    const vus = im.filter((i) => (i.opRail || 0) > 0.5);
    dit(vus.length > 0 && vus.every((i) => Math.abs((i.opPc || 0) - 1) < 0.01), 'R5 le pourcentage se voit avec la barre', vus.slice(0, 2));
    console.log(`  📷 ${capture}  (${im.length} images, écran parti à ${M.parti} ms)`);
  }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} banc chargement-barre : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
