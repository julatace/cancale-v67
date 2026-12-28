// ════════════════════════════════════════════════════════════════════════════
//  LA FLUIDITÉ PENDANT L'USAGE (28 déc., lot fluide2 — Julien, sur iPhone : « il faut que ce soit encore plus fluide,
//  c'est pas du tout assez fluide »). Récit : docs/passation/2026-12-28-fluidite-usage.md.
//
//    node scripts/bancs/fluidite-usage.cjs <dist> [port]
//      ECRANS=journee,ventes,achats,annonces,messages,favoris,garage,compta · CPU=4 · JSON=<fichier> · TOURS=3
//      MUTATION=1 : la page reçoit un gestionnaire de défilement et de toucher qui bloque 160 ms (preuve : rouge attendu)
//
//  Comme chez lui : 390 × 844, densité 3, tactile, processeur ×4. Base INVENTÉE (`_base-volume`, rien de réel) :
//  1 500 ventes, 800 achats, 600 annonces, ~190 conversations par compte, 7 comptes.
//  Pour chaque écran, une fois prêt et calme, il JUGE :
//    D. un défilement au doigt de 3 s : aucune tâche longue > 100 ms ; les images perdues sont rapportées ;
//    T. chaque geste : du doigt posé (ou de la touche) à l'image QUI SUIT la réponse (rAF puis la tâche d'après : la peinture
//       a eu lieu) — segment, toucher d'une rangée (feuille ou fiche qui s'ouvre), fermeture (Échap), saisie dans la
//       recherche (chaque touche) : < 200 ms (SEUIL_INP). L'Event Timing (`interactionId`) est pris aussi : le plus grand des deux.
//    O. changement d'onglet par la barre du bas, écran gardé, données déjà là (tours 2 et suivants) : contenu utile
//       (`data-attente="pret"` visible) < 300 ms (médiane), toucher < 200 ms.
//  Rapporte aussi : qui coûte pendant le défilement (profil CPU, PROFIL=1), le nombre d'images perdues.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 1500, achats: 800, annonces: 600, ventesNumerotees: true });
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || 24000 + Math.floor(Math.random() * 5000));
const CPU = +(process.env.CPU || 4);
const ECRANS = String(process.env.ECRANS || 'journee,ventes,achats,annonces,messages,favoris,garage,compta').split(',');
const ONGLETS = String(process.env.ONGLETS || 'journee,annonces,ventes,achats,compta').split(',');
const SEUIL_INP = +(process.env.SEUIL_INP || 200), SEUIL_LONGUE = +(process.env.SEUIL_LONGUE || 100), SEUIL_ONGLET = +(process.env.SEUIL_ONGLET || 300);
const TOURS = +(process.env.TOURS || 3);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0; const KO = []; const sortie = { ecrans: {}, onglets: {} };
const dit = (bon, quoi) => { if (bon) ok++; else { ko++; KO.push(quoi); } console.log((bon ? '  ✅ ' : '  ❌ ') + quoi); };
const PHOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGOs6FnAQApgIkn1qIZRDUNKAwA3KwHEWgvY/wAAAABJRU5ErkJggg==', 'base64');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webp': 'image/webp' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 1 })); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); return r.end(gz.get(p)); }
  r.writeHead(200, { 'content-type': t }); r.end(fs.readFileSync(p));
}).listen(PORT);

// Dans la page : les mesures. Un geste = du doigt posé / de la touche enfoncée à la tâche qui suit l'image de la réponse.
function sondes(mutation) {
  try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {}
  const W = window; W.__fu = { gestes: [], inter: [], longues: [] };
  const apresImage = (t0, sorte) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => W.__fu.gestes.push({ sorte, d: Math.round(performance.now() - t0) }); c.port2.postMessage(0); });
  let tDown = 0;
  addEventListener('pointerdown', () => { tDown = performance.now(); }, true);
  addEventListener('click', () => { apresImage(tDown || performance.now(), 'toucher'); tDown = 0; }, true);
  addEventListener('keydown', () => apresImage(performance.now(), 'touche'), true);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) W.__fu.inter.push({ d: Math.round(e.duration), nom: e.name }); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) W.__fu.longues.push({ t: e.startTime, d: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  if (mutation) {
    // La preuve : un gestionnaire coûteux (ce que le lot a retiré, en pire) — le banc doit le voir.
    const bloquer = (ms) => { const t = performance.now(); while (performance.now() - t < ms) { /* occupé */ } };
    let dernier = 0;
    document.addEventListener('scroll', () => { const n = performance.now(); if (n - dernier > 400) { dernier = n; bloquer(160); } }, { capture: true, passive: true });
    addEventListener('click', () => bloquer(160), true);
    addEventListener('keydown', () => bloquer(160), true);
  }
}

async function preparer(ctx) {
  await ctx.addInitScript(sondes, process.env.MUTATION === '1');
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route(/^https:\/\/images\d*\.vinted\.net\//i, (r) => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO }).catch(() => {}));
  await ctx.route('**/rest/v1/**', async (route) => { const rq = route.request();
    if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }).catch(() => {});
    const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, base); await attendre(40);
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {}); });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true, plan: null } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }).catch(() => {}); });
}

const ATTENTE = { favoris: 'messages', annonces: 'annonces' };
const pret = (pg, id, ms = 90000) => pg.waitForFunction((id) => [...document.querySelectorAll(`[data-attente-ecran="${id}"][data-attente="pret"],[data-attente-ecran="${id}"][data-attente="plafond"]`)].some((x) => x.getClientRects().length && x.getBoundingClientRect().height > 40 && !x.closest('[data-copie-ecran],.vrm-attente-cache,[hidden]')), ATTENTE[id] || id, { timeout: ms, polling: 250 }).then(() => true).catch(() => false);
const calme = (pg, sans = 1500, max = 25000) => pg.evaluate(([sans, max]) => new Promise((ok) => { const t0 = performance.now(); const iv = setInterval(() => { const L = window.__fu.longues; const der = L.length ? L[L.length - 1].t + L[L.length - 1].d : 0; if (performance.now() - der > sans || performance.now() - t0 > max) { clearInterval(iv); ok(); } }, 100); }), [sans, max]).catch(() => {});
const vider = (pg) => pg.evaluate(() => { window.__fu.gestes = []; window.__fu.inter = []; }).catch(() => {});
const lireGeste = (pg) => pg.evaluate(() => { const F = window.__fu; const a = F.gestes.map((x) => x.d), b = F.inter.map((x) => x.d); return { max: Math.max(0, ...a, ...b), n: a.length + b.length, a, b }; }).catch(() => ({ max: null, n: 0 }));
const feuilleOuverte = (pg) => pg.locator('.n-feuille:visible, [role="dialog"][aria-modal="true"]:visible, .vrm-fiche-plein:visible').count().catch(() => 0);
async function fermerFeuilles(pg) { for (let k = 0; k < 3; k++) { if (!(await feuilleOuverte(pg))) return; await pg.keyboard.press('Escape').catch(() => {}); await attendre(500); } }
const selOnglet = (o) => (o === 'annonces' ? '[data-n-onglet="paires"]:visible, [data-n-onglet="annonces"]:visible' : `[data-n-onglet="${o}"]:visible`);

async function profiler(cdp, fn) {
  if (!process.env.PROFIL) return fn();
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  const r = await fn();
  const { profile } = await cdp.send('Profiler.stop'); const parId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas || []; const cnt = new Map(); (profile.samples || []).forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
  const parent = new Map(); for (const n of profile.nodes) for (const c of (n.children || [])) parent.set(c, n);
  const self = new Map(), tot = new Map();
  for (const [id, us] of cnt) { const n = parId.get(id); const f = n.callFrame; const k = (f.functionName || '(anon)') + ' ' + String(f.url || '').split('/').pop() + ':' + f.lineNumber + ':' + f.columnNumber; self.set(k, (self.get(k) || 0) + us);
    let p = n; const ch = []; for (let j = 0; j < 6 && p; j++) { const g = p.callFrame; if (g.functionName || g.url) ch.push((g.functionName || '(anon)') + '@' + String(g.url || '').split('/').pop() + ':' + g.lineNumber + ':' + g.columnNumber); p = parent.get(p.id); } const kk = ch.join(' ← '); tot.set(kk, (tot.get(kk) || 0) + us); }
  console.log('      profil : ' + [...self.entries()].filter(([k]) => !/^\((idle|program|root)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, us]) => Math.round(us / 1000) + 'ms ' + k).join(' | '));
  console.log('      chaînes : ' + [...tot.entries()].filter(([k]) => k && !/^\((idle|program|root)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, us]) => Math.round(us / 1000) + 'ms ' + k).join(' || '));
  return r;
}

async function defiler(pg, cdp) {
  await pg.evaluate(() => { const F = window.__fu; F.images = []; F.on = true; let der = performance.now(); const f = (t) => { if (!F.on) return; F.images.push(t - der); der = t; requestAnimationFrame(f); }; requestAnimationFrame(f); F.t0 = performance.now(); });
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < 3000) { const bas = k++ % 4 !== 3; await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: bas ? 640 : 260, yDistance: bas ? -420 : 420, speed: 1400, gestureSourceType: 'touch', repeatCount: 1 }).catch(() => {}); }
  return pg.evaluate(() => { const F = window.__fu; F.on = false; const L = F.longues.filter((x) => x.t >= F.t0 - 5).map((x) => x.d); const I = F.images.slice(1);
    const perdues = I.reduce((s, d) => s + Math.max(0, Math.round(d / 16.7) - 1), 0); const dur = I.reduce((s, d) => s + d, 0);
    const m = document.querySelector('.n-coque-ecran') || document.querySelector('.vrm-main');
    return { longueMax: L.length ? Math.max(...L) : 0, longues: L.length, totalLongues: L.reduce((s, d) => s + d, 0), images: I.length, perdues, ips: Math.round(I.length / (dur / 1000 || 1)), haut: Math.round((m && m.scrollTop) || scrollY) }; });
}

async function gestesEcran(pg, id, rap) {
  // Segment (un autre que l'actif), puis retour.
  const segs = pg.locator('.vrm-main [role="radio"]:visible, .vrm-main .n-segmente button:visible, .vrm-main [data-vn-segment]:visible, .vrm-main [data-eg-segment]:visible');
  const nS = await segs.count().catch(() => 0);
  if (nS > 1) {
    for (const i of [1, 0]) { await vider(pg); await segs.nth(i).tap({ timeout: 5000 }).catch(() => {}); await attendre(300); await calme(pg, 600, 6000); const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'segment ' + i, d: g.max }); }
  }
  // Toucher d'une rangée : ce qui s'ouvre (feuille, fiche), puis Échap.
  const rangs = pg.locator('.vrm-main button.n-rangee-corps:visible, .vrm-main [data-fiche-ligne]:visible, .vrm-main a.n-rangee-corps:visible');
  const nR = await rangs.count().catch(() => 0);
  if (nR) {
    const avant = await pg.evaluate(() => location.href);
    await vider(pg); await rangs.nth(Math.min(1, nR - 1)).tap({ timeout: 5000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 8000);
    const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'rangée', d: g.max });
    if (await feuilleOuverte(pg)) { await vider(pg); await pg.keyboard.press('Escape').catch(() => {}); await attendre(400); await calme(pg, 600, 6000); const g2 = await lireGeste(pg); if (g2.n) rap.push({ geste: 'fermer', d: g2.max }); }
    else if ((await pg.evaluate(() => location.href)) !== avant) { await vider(pg); await pg.goBack({ timeout: 8000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 6000); }
    await fermerFeuilles(pg);
  }
  // Saisie dans la recherche (celle de l'écran, sinon la loupe).
  let champ = pg.locator('.vrm-main input[type="search"]:visible').first();
  if (!(await champ.count().catch(() => 0))) {
    const loupe = pg.locator('[data-recherche-loupe]:visible, [data-vn-v4-chercher]:visible').first();
    if (await loupe.count().catch(() => 0)) { await vider(pg); await loupe.tap({ timeout: 5000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 6000); const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'loupe', d: g.max }); }
    champ = pg.locator('input[type="search"]:visible, [data-recherche-champ]:visible').first();
  }
  if (await champ.count().catch(() => 0)) {
    await champ.focus().catch(() => {}); await attendre(300); await vider(pg);
    for (const c of 'nike 42') { await pg.keyboard.press(c === ' ' ? 'Space' : c).catch(() => {}); await attendre(90); }
    await attendre(500); await calme(pg, 600, 8000);
    const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'saisie', d: g.max });
    await pg.keyboard.press('Escape').catch(() => {}); await attendre(300); await fermerFeuilles(pg);
  }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] });
  console.log(`Banc fluidite-usage · ${path.relative(process.cwd(), DIST) || DIST} · 390 tactile · CPU ×${CPU}${process.env.MUTATION === '1' ? ' · MUTATION' : ''}`);
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', serviceWorkers: 'block' });
  await preparer(ctx);
  let pg = await ctx.newPage(); let cdp = null;
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const brancher = async () => { cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); };
  try {
    await brancher();
    // ── Écran par écran : défilement, gestes ──
    for (const id of ECRANS) {
      let pretOk = false;
      for (let essai = 0; essai < 2 && !pretOk; essai++) {
        if (pg.isClosed()) { pg = await ctx.newPage(); pg.on('pageerror', (e) => erreurs.push(String(e.message || e))); await brancher(); }
        await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
        pretOk = await pret(pg, id);
      }
      if (!pretOk) { dit(false, `${id} : écran pas prêt en 90 s`); continue; }
      await calme(pg, 2500, 40000); await attendre(1500); await calme(pg, 1500, 15000);
      const d = await profiler(cdp, () => defiler(pg, cdp));
      await calme(pg, 800, 8000);
      await pg.evaluate(() => { const m = document.querySelector('.n-coque-ecran'); if (m) m.scrollTop = 0; const v = document.querySelector('.vrm-main'); if (v) v.scrollTop = 0; scrollTo(0, 0); }).catch(() => {});
      await attendre(400); await calme(pg, 800, 6000);
      const gestes = []; await gestesEcran(pg, id, gestes).catch((e) => console.log('      gestes interrompus : ' + String(e.message).slice(0, 120)));
      sortie.ecrans[id] = { defilement: d, gestes };
      console.log(`  · ${id} : défilement ${d.images} images (${d.ips}/s), ${d.perdues} perdues, ${d.longues} tâches longues (max ${d.longueMax} ms, total ${d.totalLongues} ms), descendu à ${d.haut}px · gestes ${gestes.map((g) => g.geste + ' ' + g.d + ' ms').join(', ') || 'aucun'}`);
      dit(d.longueMax <= SEUIL_LONGUE, `${id} D défilement 3 s : plus longue tâche ${d.longueMax} ms ≤ ${SEUIL_LONGUE}`);
      for (const g of gestes) dit(g.d < SEUIL_INP, `${id} T ${g.geste} : ${g.d} ms < ${SEUIL_INP}`);
    }
    // ── Changement d'onglet (écrans gardés, données déjà là) ──
    await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
    await pret(pg, 'journee'); await calme(pg, 2500, 40000);
    const T = {};
    for (let tour = 0; tour <= TOURS; tour++) for (const o of ONGLETS) {
      await fermerFeuilles(pg); await vider(pg);
      const t0 = await pg.evaluate(() => performance.now());
      await pg.locator(selOnglet(o)).first().tap({ timeout: 20000 }).catch(() => {});
      const tU = await pg.evaluate((id) => new Promise((ok) => { const t0 = performance.now(); const v = () => { const m = document.getElementById('vrm-contenu') || document.querySelector('#root .vrm-main'); const e = m && m.getAttribute('data-ecran'); const vise = id === 'annonces' ? /annonces|paires/ : id === 'compta' ? /compta|argent|dashboard/ : new RegExp(id); if (!e || !vise.test(e)) { if (performance.now() - t0 > 8000) return ok(null); return requestAnimationFrame(v); } const att = m.querySelector(`[data-attente-ecran="${e}"][data-attente="pret"], [data-attente-ecran="${e}"][data-attente="plafond"]`); const gardes = [...m.querySelectorAll('.vrm-ecran-vivant')].filter((x) => x.getClientRects().length); const a = (att && [...att.children].reverse().find((c) => !c.classList.contains('vrm-attente-cache'))) || gardes.find((x) => x.getBoundingClientRect().height > 50); const r = a && a.getBoundingClientRect(); if (r && r.height > 50 && r.top < innerHeight && r.bottom > 0) return ok(performance.now()); if (performance.now() - t0 > 8000) return ok(null); requestAnimationFrame(v); }; v(); }), o);
      await calme(pg, 800, 8000);
      const g = await lireGeste(pg);
      if (tour > 0) (T[o] = T[o] || []).push({ toucher: g.n ? g.max : null, contenu: tU == null ? null : Math.round(tU - t0) });
    }
    const med = (L) => { const a = L.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
    for (const o of ONGLETS) { const L = T[o] || []; const mt = med(L.map((x) => x.toucher)), mc = med(L.map((x) => x.contenu));
      sortie.onglets[o] = { toucher: mt, contenu: mc, tours: L };
      console.log(`  · onglet ${o} : toucher ${L.map((x) => x.toucher).join('/')} ms · contenu ${L.map((x) => x.contenu).join('/')} ms`);
      dit(mt != null && mt < SEUIL_INP, `onglet ${o} O toucher (médiane de ${L.length}) ${mt} ms < ${SEUIL_INP}`);
      dit(mc != null && mc < SEUIL_ONGLET, `onglet ${o} O contenu (médiane de ${L.length}) ${mc} ms < ${SEUIL_ONGLET}`);
    }
  } catch (e) { dit(false, 'banc interrompu : ' + String(e && e.stack || e).slice(0, 300)); }
  if (erreurs.length) console.log('  erreurs de la page : ' + [...new Set(erreurs)].slice(0, 5).join(' | ').slice(0, 600));
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(sortie, null, 1));
  await nav.close().catch(() => {}); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} banc fluidite-usage : ${ok} OK · ${ko} KO`);
  if (KO.length) console.log(KO.map((x) => '   · ' + x).join('\n'));
  process.exit(ko ? 1 : 0);
})();
