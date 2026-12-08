// ════════════════════════════════════════════════════════════════════════════
//  BANC « ÉCRAN DE CHARGEMENT : LE MOT VRM ET SA BARRE » (8 déc. — Julien : « on fait une barre de progression », un
//  pourcentage, « lent au début puis vite », « ça doit pas rester trop longtemps », « le logo doit se fondre avec le fond »).
//  Les règles sont exécutées par scripts/audit-chargement-barre.cjs ; ce banc les MESURE dans un vrai navigateur.
//
//    node scripts/bancs/chargement-barre.cjs [dist] [port]
//    NAVIGATEURS=chromium,webkit (webkit sauté et DIT s'il n'est pas installé) · CAPTURES=<dossier> (défaut : /tmp/…)
//
//  390 × 844 @3 tactile, sombre (défaut de l'app) et clair (`vrm_apparence` = « clair »). Aucune base : la page
//  d'accueil s'ouvre (aucune ligne, aucune session). Deux ouvertures par thème :
//    lente  : le morceau principal de l'app retenu 1,6 s (l'écran de chargement se voit, la barre avance) ;
//    rapide : rien de retenu.
//  Relevé DANS LA PAGE à chaque image (requestAnimationFrame), sans libellé jugé :
//    R1 · avant 300 ms, ni le mot, ni la barre, ni le pourcentage ne se voient (opacité ≤ 0,01) ;
//    R2 · la barre (--vrm-boot-p) et le pourcentage écrit ne reculent jamais ;
//    R3 · 100 % n'est lu qu'après `finDemarrage` (window.__vrmDemarrage.fin) ;
//    R4 · de `finDemarrage` au départ de l'écran À L'ŒIL : ≤ 250 ms (retiré, ou effacé par le compositeur, `data-fin`) ;
//    R5 · aucun saut en entrant dans l'app : les blocs de #root ne bougent pas au départ de l'écran (position fixe,
//         rien dessous ne se recale), CLS (Chromium) = 0 sur la sortie ;
//    R6 · rapide : prête avant 300 ms ⇒ rien ne s'est montré (dit seulement si la machine a tenu ce temps) ;
//    R7 · lente : la barre et le pourcentage se sont vus (valeurs relevées rapportées) ;
//  Captures (à REGARDER) : lente à ~1,2 s, sombre et clair, par navigateur.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const NAVIGATEURS = String(process.env.NAVIGATEURS || 'chromium,webkit').split(',').filter(Boolean);
const CAPTURES = process.env.CAPTURES || path.join(os.tmpdir(), 'banc-chargement-barre');
const RETENUE_MS = 1600;
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(''); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(fs.readFileSync(p));
}).listen(PORT);

let ko = 0, lances = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail !== undefined && !bon ? ' — ' + JSON.stringify(detail) : ''}`); };

// Dans la page, avant tout script : un relevé par image
function sonde() {
  const M = { im: [], fin: null, parti: null, cls: [], avant: null, apres: null };
  window.__barre = M;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) M.cls.push({ t: e.startTime, v: e.value }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) { M.clsAbsent = true; }
  const op = (s) => { const e = document.querySelector('#vrm-demarrage ' + s); return e ? +getComputedStyle(e).opacity : null; };
  const blocs = () => { const r = document.getElementById('root'); if (!r) return []; return [...r.querySelectorAll('*')].slice(0, 120).map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)].join(','); }); };
  const pas = () => {
    const el = document.getElementById('vrm-demarrage');
    const t = performance.now();
    if (el) {
      M.vu = true;
      const pc = el.querySelector('[data-vrm-boot-pc]');
      M.im.push({ t: Math.round(t), mot: op('.vrm-boot-vrm'), rail: op('.vrm-boot-rail'), pc: op('.vrm-boot-pc'), p: parseFloat(el.style.getPropertyValue('--vrm-boot-p') || getComputedStyle(el).getPropertyValue('--vrm-boot-p')) || 0, txt: pc ? pc.textContent : '' });
      M.avant = blocs();
    }
    if (window.__vrmDemarrage && M.fin == null) M.fin = window.__vrmDemarrage.fin;
    if (!el && M.vu && M.parti == null && document.body) { M.parti = Math.round(t); M.apres = blocs(); }
    if (M.parti == null || t < M.parti + 600) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
  // le départ de l'écran, à l'instant même (pas à l'image suivante)
  const marquerFin = () => { const e = document.getElementById('vrm-demarrage'); if (e && e.hasAttribute('data-fin') && M.finCss == null) { const c = getComputedStyle(e); M.finCss = { t: Math.round(performance.now()), nom: c.animationName, delai: parseFloat(c.animationDelay) * 1000, duree: parseFloat(c.animationDuration) * 1000 }; } };
  // (un observateur posé sur la racine avant l'analyse de la page ne voit rien : il se pose sur l'écran lui-même)
  document.addEventListener('DOMContentLoaded', () => { const e = document.getElementById('vrm-demarrage'); if (e) new MutationObserver(marquerFin).observe(e, { attributes: true, attributeFilter: ['data-fin'] }); });
  const obs = new MutationObserver(() => { if (!document.getElementById('vrm-demarrage') && M.vu && M.parti == null && document.body) { M.parti = Math.round(performance.now()); M.apres = blocs(); } });
  document.addEventListener('DOMContentLoaded', () => obs.observe(document.body, { childList: true }));
}

async function ouvrir(nav, navNom, theme, mode) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: navNom !== 'firefox', hasTouch: true, colorScheme: theme === 'clair' ? 'light' : 'dark', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  if (theme === 'clair') await pg.addInitScript(() => { try { localStorage.setItem('vrm_apparence', '"clair"'); } catch (_) {} });
  await pg.addInitScript(sonde);
  await pg.route((u) => !u.href.startsWith(`http://127.0.0.1:${PORT}/`), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  let lacher = () => {}; const capturee = new Promise((ok) => { lacher = ok; });
  if (mode === 'lente') {
    const entree = (fs.readFileSync(path.join(DIST, 'index.html'), 'utf8').match(/<script type="module"[^>]*src="([^"]+)"/) || [])[1];
    // retenu au moins RETENUE_MS ET jusqu'à la capture faite (une capture attend la page : sans ça, elle tombait après)
    if (entree) await pg.route(`**${entree}`, async (r) => { await Promise.all([new Promise((ok) => setTimeout(ok, RETENUE_MS)), capturee]); r.continue(); });
  }
  await pg.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'commit' });
  let capture = null;
  if (mode === 'lente') {
    await pg.waitForFunction(() => performance.now() > 1200, null, { timeout: 15000 }).catch(() => {});
    capture = path.join(CAPTURES, `${navNom}-${theme}-1200ms.png`);
    // Chromium : l'image telle qu'elle est (CDP), sans attendre les polices ni le chargement de la page
    try {
      if (navNom === 'chromium') { const cdp = await ctx.newCDPSession(pg); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(capture, Buffer.from(data, 'base64')); }
      else await pg.screenshot({ path: capture, timeout: 5000 });
    } catch (e) { capture = 'capture ratée : ' + String(e.message).split('\n')[0].slice(0, 60); }
    const vu = await pg.evaluate(() => { const e = document.getElementById('vrm-demarrage'); return e ? { p: e.style.getPropertyValue('--vrm-boot-p'), pc: (e.querySelector('[data-vrm-boot-pc]') || {}).textContent } : null; });
    console.log(`  ·  à la capture : ${JSON.stringify(vu)}`);
  }
  lacher();
  await pg.waitForFunction(() => window.__barre && window.__barre.parti != null && performance.now() > window.__barre.parti + 650, null, { timeout: 30000 }).catch(() => {});
  const M = await pg.evaluate(() => window.__barre);
  await ctx.close();
  return { M, capture };
}

(async () => {
  await new Promise((ok) => srv.listening ? ok() : srv.once('listening', ok));
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ ${DIST}/index.html absent : npm run build d'abord`); process.exit(1); }
  for (const navNom of NAVIGATEURS) {
    let nav;
    try { nav = await pw[navNom].launch(navNom === 'chromium' ? { executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] } : {}); }
    catch (e) { console.log(`⚠️  ${navNom} : pas installé ici, sauté (${String(e.message).split('\n')[0].slice(0, 90)})`); continue; }
    lances++;
    for (const theme of ['sombre', 'clair']) for (const mode of ['lente', 'rapide']) {
      console.log(`\n· ${navNom} · ${theme} · ${mode}`);
      const { M, capture } = await ouvrir(nav, navNom, theme, mode);
      if (!M || !M.im.length) { dit(false, 'relevé', 'aucune image relevée'); continue; }
      const visible = (i) => (i.mot || 0) > 0.01 || (i.rail || 0) > 0.01 || (i.pc || 0) > 0.01;
      const tot = M.im.filter((i) => i.t < 300 && visible(i));
      dit(!tot.length, 'R1 rien ne se voit avant 300 ms', tot.slice(0, 3));
      const nb = (s) => { const m = /(\d+)/.exec(s || ''); return m ? +m[1] : null; };
      const ps = M.im.map((i) => i.p), cs = M.im.map((i) => nb(i.txt)).filter((x) => x != null);
      const recul = (a) => a.findIndex((v, k) => k && v < a[k - 1] - 1e-6);
      dit(recul(ps) < 0 && recul(cs) < 0, 'R2 la barre et le pourcentage ne reculent jamais', { p: recul(ps), pc: recul(cs) });
      const cent = M.im.filter((i) => nb(i.txt) === 100);
      dit(M.fin != null && cent.every((i) => i.t >= M.fin), 'R3 100 % seulement après finDemarrage', { fin: M.fin, cent: cent.slice(0, 2) });
      // l'écran a disparu À L'ŒIL quand il est retiré, ou quand l'effacement du compositeur (`data-fin`, index.html) se termine
      const finCss = M.finCss && M.finCss.nom === 'vrmBootPart' && M.fin != null ? M.finCss.t - M.fin + M.finCss.delai + M.finCss.duree : null;
      const sortie = M.fin != null && M.parti != null ? Math.min(M.parti - M.fin, finCss != null ? finCss : Infinity) : null;
      dit(sortie != null && sortie <= 250, `R4 sortie ≤ 250 ms (retrait ${M.parti != null && M.fin != null ? M.parti - M.fin : '—'} ms, effacement ${finCss != null ? Math.round(finCss) + ' ms' : 'aucun'})`);
      const bouge = (M.avant || []).filter((b, k) => M.apres && M.apres[k] != null && M.apres[k] !== b).length;
      const cls = M.cls.filter((c) => M.fin != null && c.t >= M.fin - 16 && c.t <= M.parti + 300).reduce((s, c) => s + c.v, 0);
      dit(bouge === 0 && cls === 0, `R5 aucun saut en entrant dans l'app (blocs déplacés : ${bouge}, CLS ${M.clsAbsent ? 'n/a' : cls.toFixed(4)})`);
      if (mode === 'rapide') {
        if (M.fin != null && M.fin < 300) dit(!M.im.some(visible), `R6 prête à ${M.fin} ms ⇒ rien ne s'est montré`);
        else console.log(`  ·  R6 pas jugé : la machine a mis ${M.fin} ms (≥ 300) — R1 tient la règle`);
      } else {
        const vus = M.im.filter((i) => (i.rail || 0) > 0.5);
        // (la montée entre jalons dépend de l'instant où l'app arrive : ici tout le retard est AVANT le premier jalon ; le glissé
        // est exécuté par audit-chargement-barre B1b) — on exige la barre vue et un pourcentage écrit, on rapporte la suite
        dit(vus.length > 0 && cs.length > 0 && cs[0] >= 12, `R7 la barre et le pourcentage se sont vus (${[...new Set(cs)].slice(0, 8).join(' → ')} %)`);
        console.log(`  📷 ${capture}  (fin ${M.fin} ms, parti ${M.parti} ms)`);
      }
    }
    await nav.close();
  }
  srv.close();
  if (!lances) dit(false, 'aucun navigateur lancé : rien n’est mesuré');
  console.log(`\n${ko ? '❌' : '✅'} banc chargement-barre : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
