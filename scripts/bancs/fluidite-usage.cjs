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
// Comme vitesse-egalite : les ventes « paiement validé » sont À EXPÉDIER (Ventes s'ouvre sur une vraie liste, pas sur « rien à envoyer »).
const enrichir = (b) => { for (const r of b.rows) { const t = r.data && r.data.payload && r.data.payload.transaction; if (/_txn_\d+$/.test(r.id) && t && t.status_title === 'Le paiement a été validé') t.shipment = { status_title: '' }; } return b; };
const base = enrichir(fabriquer({ volumeReel: true, qr: true, ventes: 1500, achats: 800, annonces: 600, ventesNumerotees: true }));
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || 24000 + Math.floor(Math.random() * 5000));
const CPU = +(process.env.CPU || 4);
const ECRANS = String(process.env.ECRANS ?? 'journee,ventes,achats,annonces,messages,favoris,garage,compta').split(',').filter(Boolean);
const ONGLETS = String(process.env.ONGLETS ?? 'annonces,ventes,achats,messages,favoris').split(',');   // la barre du bas au téléphone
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
  // Les longues images (LoAF) : qui a travaillé pendant l'image (script, son déclencheur, le style et la mise en page forcés).
  W.__fu.loaf = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { W.__fu.loaf.push({ t: e.startTime, d: Math.round(e.duration), rendu: Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), stylePage: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0),
    scripts: (e.scripts || []).map((x) => ({ d: Math.round(x.duration), force: Math.round(x.forcedStyleAndLayoutDuration || 0), qui: (x.invoker || '') + ' ' + (x.sourceFunctionName || '') + ' ' + String(x.sourceURL || '').split('/').pop() + ':' + (x.sourceCharPosition ?? '') })) }); if (W.__fu.loaf.length > 400) W.__fu.loaf.splice(0, 100); } }).observe({ type: 'long-animation-frame', buffered: true }); } catch (_) {}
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
  // (essai) CSS_ESSAI=<règles> : une feuille posée par le banc, pour mesurer une piste sans reconstruire.
  if (process.env.CSS_ESSAI) await ctx.addInitScript((css) => { const f = () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }; if (document.head) f(); else document.addEventListener('DOMContentLoaded', f); }, process.env.CSS_ESSAI);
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
const ECRAN_VISE = { annonces: 'annonces|paires', compta: 'compta|argent|dashboard', favoris: 'messages|favoris' };

async function profiler(cdp, fn, actif = !!process.env.PROFIL, nom = '') {
  if (!actif || !cdp) return fn();
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  const r = await fn();
  const { profile } = await cdp.send('Profiler.stop'); const parId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas || []; const cnt = new Map(); (profile.samples || []).forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
  const parent = new Map(); for (const n of profile.nodes) for (const c of (n.children || [])) parent.set(c, n);
  const self = new Map(), tot = new Map();
  for (const [id, us] of cnt) { const n = parId.get(id); const f = n.callFrame; const k = (f.functionName || '(anon)') + ' ' + String(f.url || '').split('/').pop() + ':' + f.lineNumber + ':' + f.columnNumber; self.set(k, (self.get(k) || 0) + us);
    let p = n; const ch = []; for (let j = 0; j < 6 && p; j++) { const g = p.callFrame; if (g.functionName || g.url) ch.push((g.functionName || '(anon)') + '@' + String(g.url || '').split('/').pop() + ':' + g.lineNumber + ':' + g.columnNumber); p = parent.get(p.id); } const kk = ch.join(' ← '); tot.set(kk, (tot.get(kk) || 0) + us); }
  console.log('      profil ' + nom + ' : ' + [...self.entries()].filter(([k]) => !/^\((idle|program|root)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, us]) => Math.round(us / 1000) + 'ms ' + k).join(' | '));
  console.log('      chaînes : ' + [...tot.entries()].filter(([k]) => k && !/^\((idle|program|root)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, us]) => Math.round(us / 1000) + 'ms ' + k).join(' || '));
  return r;
}

async function defiler(pg, cdp) {
  await pg.evaluate(() => { const F = window.__fu; F.images = []; F.on = true; let der = performance.now(); const f = (t) => { if (!F.on) return; F.images.push(t - der); der = t; requestAnimationFrame(f); }; requestAnimationFrame(f); F.t0 = performance.now(); });
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < 3000) { const bas = k++ % 4 !== 3; await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: bas ? 640 : 260, yDistance: bas ? -420 : 420, speed: 1400, gestureSourceType: 'touch', repeatCount: 1 }).catch(() => {}); }
  return pg.evaluate(() => { const F = window.__fu; F.on = false; const L = F.longues.filter((x) => x.t >= F.t0 - 5).map((x) => x.d); const I = F.images.slice(1);
    const perdues = I.reduce((s, d) => s + Math.max(0, Math.round(d / 16.7) - 1), 0); const dur = I.reduce((s, d) => s + d, 0);
    const m = [document.querySelector('.vrm-main'), ...document.querySelectorAll('.n-coque-ecran')].find((x) => x && x.scrollTop > 0) || document.querySelector('.vrm-main');
    return { longueMax: L.length ? Math.max(...L) : 0, longues: L.length, totalLongues: L.reduce((s, d) => s + d, 0), images: I.length, perdues, ips: Math.round(I.length / (dur / 1000 || 1)), haut: Math.round((m && m.scrollTop) || scrollY) }; });
}

let CDP = null; const PG = !!process.env.PROFIL_GESTES;
async function gestesEcran(pg, id, rap) {
  // Segment (un autre que l'actif), puis retour.
  const segs = pg.locator('.vrm-main [role="radio"]:visible, .vrm-main .n-segmente button:visible, .vrm-main [data-vn-segment]:visible, .vrm-main [data-eg-segment]:visible');
  const nS = await segs.count().catch(() => 0);
  if (nS > 1) {
    for (const i of [1, 2, 3, 0].filter((k) => k < Math.min(nS, 4))) { await vider(pg); await profiler(CDP, async () => { await segs.nth(i).tap({ timeout: 5000 }).catch(() => {}); await attendre(300); await calme(pg, 600, 6000); }, PG, id + ' segment ' + i); const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'segment ' + i, d: g.max }); }
  }
  // Toucher d'une rangée : ce qui s'ouvre (feuille, fiche), puis Échap.
  const rangs = pg.locator('.vrm-main button.n-rangee-corps:visible, .vrm-main [data-fiche-ligne]:visible, .vrm-main a.n-rangee-corps:visible');
  const nR = await rangs.count().catch(() => 0);
  if (nR) {
    const avant = await pg.evaluate(() => location.href);
    await vider(pg); await profiler(CDP, async () => { await rangs.nth(Math.min(1, nR - 1)).tap({ timeout: 5000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 8000); }, PG, id + ' rangée');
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
    await profiler(CDP, async () => { for (const c of 'nike 42') { await pg.keyboard.press(c === ' ' ? 'Space' : c).catch(() => {}); await attendre(90); } }, PG, id + ' saisie');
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
  let pg = await ctx.newPage(); let cdp = null; pg.on('crash', () => console.log('      la page est tombée (crash)'));
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const brancher = async () => { cdp = CDP = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); };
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
    // Une page neuve (celle des écrans a pu être tuée par la machine : « Target crashed » déjà vu au Stock), ouverte sur Ventes.
    if (ONGLETS.length && ONGLETS[0]) { await pg.close().catch(() => {}); pg = await ctx.newPage(); pg.on('pageerror', (e) => erreurs.push(String(e.message || e))); pg.on('crash', () => console.log('      la page est tombée (crash)')); await brancher();
      await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
      await pret(pg, 'ventes'); await calme(pg, 2500, 40000); }
    const T = {};
    for (let tour = 0; tour <= TOURS; tour++) for (const o of ONGLETS.filter(Boolean)) {
      await fermerFeuilles(pg); await vider(pg);
      const t0 = await pg.evaluate(() => performance.now());
      const PO = !!process.env.PROFIL_ONGLETS && tour > 0; let tU = null, tI = null;
      const metr = async () => { try { await cdp.send('Performance.enable'); const { metrics } = await cdp.send('Performance.getMetrics'); const m = Object.fromEntries(metrics.map((x) => [x.name, x.value])); return { style: m.RecalcStyleDuration || 0, page: m.LayoutDuration || 0, script: m.ScriptDuration || 0, nl: m.LayoutCount || 0, ns: m.RecalcStyleCount || 0, noeuds: m.Nodes || 0 }; } catch (_) { return null; } };
      const m0 = await metr();
      const TR = process.env.TRACE_STYLE && tour === 1 && String(process.env.TRACE_STYLE).split(',').includes(o);
      let evts = null; const surDonnees = (e) => { if (evts) evts.push(...e.value); };
      if (TR) { evts = []; cdp.on('Tracing.dataCollected', surDonnees); await cdp.send('Tracing.start', { categories: 'disabled-by-default-blink.debug,blink,devtools.timeline', transferMode: 'ReportEvents' }); }
      await profiler(cdp, async () => {
      // L'image où l'onglet touché est ALLUMÉ (aria-current) et celle où le cadre du nouvel écran est posé (`data-ecran`) : une seule
      // boucle d'images, partie au doigt posé, sur des éléments relus une fois (la mesure ne doit rien coûter à la page).
      await pg.evaluate(([id, vise]) => { const F = window.__fu; F.allumeT = null; F.cadreT = null; F.tDoigt = null;
        const bouton = document.querySelector(`[data-n-onglet="${id}"]`); const main = document.querySelector('#root .vrm-main'); const re = new RegExp(vise);
        const once = () => { removeEventListener('pointerdown', once, true); F.tDoigt = performance.now();
          const f = (t) => { if (F.allumeT == null && bouton && bouton.getAttribute('aria-current') === 'page') F.allumeT = t;
            const e = main && main.isConnected ? main.getAttribute('data-ecran') : ((document.querySelector('#root .vrm-main') || {}).getAttribute || (() => ''))('data-ecran');
            if (F.cadreT == null && e && re.test(e)) F.cadreT = t;
            if ((F.allumeT == null || F.cadreT == null) && performance.now() - F.tDoigt < 8000) requestAnimationFrame(f); };
          requestAnimationFrame(f); };
        addEventListener('pointerdown', once, true); }, [o, ECRAN_VISE[o] || o]).catch(() => {});
      await pg.locator(selOnglet(o)).first().tap({ timeout: 20000 }).catch(() => {});
      tU = await pg.evaluate((id) => new Promise((ok) => { const t0 = performance.now(); const v = () => { const m = document.getElementById('vrm-contenu') || document.querySelector('#root .vrm-main'); const e = m && m.getAttribute('data-ecran'); const vise = new RegExp(id); if (!e || !vise.test(e)) { if (performance.now() - t0 > 8000) return ok(null); return requestAnimationFrame(v); } const att = m.querySelector(`[data-attente-ecran="${e}"][data-attente="pret"], [data-attente-ecran="${e}"][data-attente="plafond"]`); const gardes = [...m.querySelectorAll('.vrm-ecran-vivant')].filter((x) => x.getClientRects().length); const a = (att && [...att.children].reverse().find((c) => !c.classList.contains('vrm-attente-cache'))) || gardes.find((x) => x.getBoundingClientRect().height > 50); const r = a && a.getBoundingClientRect(); if (r && r.height > 50 && r.top < innerHeight && r.bottom > 0) return ok(performance.now()); if (performance.now() - t0 > 8000) return ok(null); requestAnimationFrame(v); }; v(); }), ECRAN_VISE[o] || o);
      if (process.env.LOAF && tour > 0) { const r = await pg.evaluate(() => { const F = window.__fu; const L = F.loaf.filter((x) => x.t + x.d >= F.tDoigt - 5); const par = new Map();
          for (const f of L) for (const x of f.scripts) { const v = par.get(x.qui) || { d: 0, force: 0, n: 0 }; v.d += x.d; v.force += x.force; v.n++; par.set(x.qui, v); }
          return { images: L.map((f) => Math.round(f.t - F.tDoigt) + '+' + f.d + '(rendu ' + f.rendu + ', style/page ' + f.stylePage + ')').join(' '), top: [...par.entries()].sort((a, b) => b[1].d - a[1].d).slice(0, 12).map(([k, v]) => v.d + 'ms(forcé ' + v.force + ')×' + v.n + ' ' + k).join('\n          ') }; }).catch(() => null);
        if (r) console.log(`      LoAF ${o} : ${r.images}\n          ${r.top}`); }
      tI = await pg.evaluate(() => { const F = window.__fu; return { allume: F.allumeT == null ? null : Math.round(F.allumeT - F.tDoigt), cadre: F.cadreT == null ? null : Math.round(F.cadreT - F.tDoigt), doigt: F.tDoigt }; }).catch(() => null);
      await calme(pg, 800, 8000);
      }, PO, 'onglet ' + o);
      const g = await lireGeste(pg);
      const contenu = tU == null ? null : Math.round(tU - (tI && tI.doigt ? tI.doigt : t0));
      const m1 = await metr();
      if (TR) { const fin = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await fin; cdp.off('Tracing.dataCollected', surDonnees);
        const parSel = new Map(); let n = 0;
        for (const e of evts) { const st = e.args && e.args.selector_stats && e.args.selector_stats.selector_timings; if (!st) continue; n++;
          for (const x of st) { const k = x.selector + '  ⟨' + (x.style_sheet_id || '') + '⟩'; const v = parSel.get(k) || { us: 0, essais: 0, ok: 0 }; v.us += x['elapsed (us)'] || 0; v.essais += x.match_attempts || 0; v.ok += x.match_count || 0; parSel.set(k, v); } }
        const tot = [...parSel.values()].reduce((a, v) => a + v.us, 0);
        console.log(`      sélecteurs (${o}, ${n} relevés, ${Math.round(tot / 1000)} ms au total) :\n` + [...parSel.entries()].sort((a, b) => b[1].us - a[1].us).slice(0, +(process.env.TRACE_N || 40)).map(([k, v]) => `        ${Math.round(v.us / 1000)} ms · ${v.essais} essais · ${v.ok} ok · ${k.slice(0, 220)}`).join('\n'));
        if (process.env.TRACE_JSON) fs.writeFileSync(process.env.TRACE_JSON + '-' + o + '.json', JSON.stringify([...parSel.entries()].sort((a, b) => b[1].us - a[1].us)));
      }
      if (m0 && m1) console.log(`      ${o} tour ${tour} : style ${Math.round((m1.style - m0.style) * 1000)} ms (${m1.ns - m0.ns}×) · mise en page ${Math.round((m1.page - m0.page) * 1000)} ms (${m1.nl - m0.nl}×) · script ${Math.round((m1.script - m0.script) * 1000)} ms · ${m1.noeuds} nœuds · allumé ${tI && tI.allume} · cadre ${tI && tI.cadre} · contenu ${contenu}`);
      (T[o] = T[o] || []).push({ tour, toucher: g.n ? g.max : null, allume: tI && tI.allume, cadre: tI && tI.cadre, contenu });
    }
    const med = (L) => { const a = L.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
    for (const o of ONGLETS.filter(Boolean)) { const P = (T[o] || []).filter((x) => x.tour === 0)[0] || {}; const L = (T[o] || []).filter((x) => x.tour > 0);
      const mt = med(L.map((x) => x.toucher)), mc = med(L.map((x) => x.contenu)), ma = med(L.map((x) => x.allume)), mf = med(L.map((x) => x.cadre));
      sortie.onglets[o] = { toucher: mt, allume: ma, cadre: mf, contenu: mc, premiere: P, tours: L };
      console.log(`  · onglet ${o} : 1re visite allumé ${P.allume} · cadre ${P.cadre} · contenu ${P.contenu} ms ; retours : toucher ${L.map((x) => x.toucher).join('/')} · allumé ${L.map((x) => x.allume).join('/')} · cadre ${L.map((x) => x.cadre).join('/')} · contenu ${L.map((x) => x.contenu).join('/')} ms`);
      dit(ma != null && ma < 100 && mf != null && mf < 100, `onglet ${o} O allumé ${ma} ms et cadre du nouvel écran ${mf} ms à l'image suivante (< 100, médiane des retours)`);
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
