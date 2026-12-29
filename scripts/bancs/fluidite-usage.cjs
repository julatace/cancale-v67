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
  // (diagnostic) GARDE_DEBUG=1 : l'écart qui empêche un écran gardé de revenir tel quel (`__vrmGardeEcarts`) et la clé qui l'a périmé (`__vrmPerimes`).
  if (process.env.GARDE_DEBUG) await ctx.addInitScript(() => { window.__vrmGardeDebug = true; });
  // (diagnostic) SONDE_FORCE=1 : chaque lecture de mise en page qui FORCE le style et la mise en page (> 3 ms), avec qui l'a demandée.
  if (process.env.SONDE_FORCE) await ctx.addInitScript(() => { const L = window.__fuForce = [];
    const noter = (t0, nom) => { const d = performance.now() - t0; if (d > 3) { const pile = String(new Error().stack || '').split('\n').slice(3, 6).map((x) => x.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/assets\//, '')).join(' ← '); L.push({ t: Math.round(t0), d: Math.round(d), nom, pile: pile.slice(0, 300) }); if (L.length > 600) L.splice(0, 200); } };
    for (const [proto, noms] of [[Element.prototype, ['getBoundingClientRect', 'getClientRects']]]) for (const n of noms) { const f = proto[n]; proto[n] = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { noter(t0, n); } }; }
    for (const [proto, noms] of [[Element.prototype, ['scrollWidth', 'scrollHeight', 'clientWidth', 'clientHeight', 'scrollTop']], [HTMLElement.prototype, ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft']]]) for (const n of noms) { const d = Object.getOwnPropertyDescriptor(proto, n); if (!d || !d.get) continue; Object.defineProperty(proto, n, { ...d, get() { const t0 = performance.now(); try { return d.get.call(this); } finally { noter(t0, n); } } }); }
    const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { const t0 = performance.now(); const r = gcs.apply(this, a); return r; };
  });
  // (diagnostic) SONDE_RACINE=1 : les attributs posés sur les ancêtres de l'écran (html, body, #root, la coque, .vrm-main, l'hôte des écrans gardés)
  // — un attribut changé sur un ancêtre peut faire recalculer le style de TOUT l'écran.
  if (process.env.SONDE_RACINE) await ctx.addInitScript(() => { const L = window.__fuRacine = [];
    const mo = new MutationObserver((ms) => { const t = performance.now(); for (const m of ms) { const x = m.target; if (!x || x.nodeType !== 1) continue;
      if (!(x === document.documentElement || x === document.body || x.id === 'root' || (x.matches && x.matches('.vrm-app-shell, .vrm-main, .vrm-ecrans-gardes, .vrm-ecran-vivant, #vrm-contenu')))) continue;
      let de = String(m.oldValue), a2 = String(x.getAttribute(m.attributeName));
      if (m.attributeName === 'style') { const d = (v) => new Map(String(v || '').split(';').map((z) => z.trim()).filter(Boolean).map((z) => [z.split(':')[0].trim(), z.slice(z.indexOf(':') + 1).trim()])); const A = d(de), B = d(a2); const ch = []; for (const k of new Set([...A.keys(), ...B.keys()])) if (A.get(k) !== B.get(k)) ch.push(k + ' ' + (A.get(k) ?? '∅') + '→' + (B.get(k) ?? '∅')); de = ch.join(', '); a2 = ''; }
      L.push({ t: Math.round(t), qui: x === document.documentElement ? 'html' : x === document.body ? 'body' : (x.id ? '#' + x.id : '.' + String(x.className).split(' ')[0]), a: m.attributeName, de: de.slice(0, 120), a2: a2.slice(0, 40) }); if (L.length > 800) L.splice(0, 300); } })
    const go = () => { if (!document.documentElement) return setTimeout(go, 5); mo.observe(document.documentElement, { attributes: true, subtree: true, attributeOldValue: true }); }; go(); });
  // (diagnostic) SONDE_STYLE=1 : au changement d'écran (`data-ecran` de .vrm-main), juste après la validation de React, le coût du style et
  // de la mise en page de la page (forcés une fois : l'image suivante ne les refait pas) et le nombre d'éléments de l'écran montré.
  if (process.env.SONDE_STYLE) await ctx.addInitScript(() => { const L = window.__fuStyle = [];
    const go = () => {
      new MutationObserver((ms) => { const m = ms.map((x) => x.target).find((x) => x.matches && x.matches('#root .vrm-main')); if (!m) return; const t = performance.now(); void document.body.getBoundingClientRect(); const s = performance.now() - t;
        const v = [...m.querySelectorAll(':scope .vrm-ecran-vivant')].find((x) => x.isConnected); const tous = document.getElementsByTagName('*').length;
        L.push({ e: m.getAttribute('data-ecran'), styleEtPage: Math.round(s), elementsEcran: v ? v.getElementsByTagName('*').length : null, elementsPage: tous }); }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-ecran'] }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); });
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
// (28 déc.) LARGEUR=1512 : l'ordinateur (souris, pas de toucher) — les onglets sont les entrées de la colonne (`data-nav-entree`).
const ORDI = +(process.env.LARGEUR || 390) >= 1024;
const selOnglet = (o) => (ORDI ? (o === 'annonces' ? '[data-nav-entree="annonces"]:visible, [data-nav-entree="paires"]:visible' : `[data-nav-entree="${o}"]:visible`)
  : o === 'annonces' ? '[data-n-onglet="paires"]:visible, [data-n-onglet="annonces"]:visible' : `[data-n-onglet="${o}"]:visible`);
const toucher = (loc, opts) => (ORDI ? loc.click(opts) : loc.tap(opts));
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
    for (const i of [1, 2, 3, 0].filter((k) => k < Math.min(nS, 4))) { await vider(pg); await profiler(CDP, async () => { await toucher(segs.nth(i), { timeout: 5000 }).catch(() => {}); await attendre(300); await calme(pg, 600, 6000); }, PG, id + ' segment ' + i); const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'segment ' + i, d: g.max }); }
  }
  // Toucher d'une rangée : ce qui s'ouvre (feuille, fiche), puis Échap.
  const rangs = pg.locator('.vrm-main button.n-rangee-corps:visible, .vrm-main [data-fiche-ligne]:visible, .vrm-main a.n-rangee-corps:visible');
  const nR = await rangs.count().catch(() => 0);
  if (nR) {
    const avant = await pg.evaluate(() => location.href);
    await vider(pg); await profiler(CDP, async () => { await toucher(rangs.nth(Math.min(1, nR - 1)), { timeout: 5000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 8000); }, PG, id + ' rangée');
    const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'rangée', d: g.max });
    if (await feuilleOuverte(pg)) { await vider(pg); await pg.keyboard.press('Escape').catch(() => {}); await attendre(400); await calme(pg, 600, 6000); const g2 = await lireGeste(pg); if (g2.n) rap.push({ geste: 'fermer', d: g2.max }); }
    else if ((await pg.evaluate(() => location.href)) !== avant) { await vider(pg); await pg.goBack({ timeout: 8000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 6000); }
    await fermerFeuilles(pg);
  }
  // Saisie dans la recherche (celle de l'écran, sinon la loupe).
  let champ = pg.locator('.vrm-main input[type="search"]:visible').first();
  if (!(await champ.count().catch(() => 0))) {
    const loupe = pg.locator('[data-recherche-loupe]:visible, [data-vn-v4-chercher]:visible').first();
    if (await loupe.count().catch(() => 0)) { await vider(pg); await toucher(loupe, { timeout: 5000 }).catch(() => {}); await attendre(400); await calme(pg, 600, 6000); const g = await lireGeste(pg); if (g.n) rap.push({ geste: 'loupe', d: g.max }); }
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
  console.log(`Banc fluidite-usage · ${path.relative(process.cwd(), DIST) || DIST} · ${ORDI ? process.env.LARGEUR + ' souris' : '390 tactile'} · CPU ×${CPU}${process.env.MUTATION === '1' ? ' · MUTATION' : ''}`);
  const ctx = ORDI ? await nav.newContext({ viewport: { width: +process.env.LARGEUR, height: 945 }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' })
    : await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', serviceWorkers: 'block' });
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
      // (diagnostic) TRACE_ONGLET=<onglets> : la frise du fil principal au retour (tour 1) — chaque tâche > 4 ms, ce qu'elle a fait (script, style
      // et son nombre d'éléments, mise en page, peinture), depuis le doigt posé.
      const TL = process.env.TRACE_ONGLET && tour === 1 && String(process.env.TRACE_ONGLET).split(',').includes(o);
      let evtsTL = null; const surTL = (e) => { if (evtsTL) evtsTL.push(...e.value); };
      // (diagnostic) TRACE_INVAL=<onglets> : au retour (tour 1), chaque recalcul de style (nombre d'éléments) et ce qui l'a demandé (le suivi
      // des invalidations de Blink : l'attribut, la classe, le nœud), du doigt posé jusqu'au contenu.
      const TI = process.env.TRACE_INVAL && tour === 1 && String(process.env.TRACE_INVAL).split(',').includes(o);
      let evtsTI = null; const surTI = (e) => { if (evtsTI) evtsTI.push(...e.value); };
      // (diagnostic) SELECTEURS=1 avec TRACE_INVAL : le coût de chaque sélecteur dans ces recalculs (les statistiques de Blink).
      if (TI) { evtsTI = []; cdp.on('Tracing.dataCollected', surTI); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking' + (process.env.SELECTEURS === '1' ? ',disabled-by-default-blink.debug' : ''), transferMode: 'ReportEvents' }); }
      if (TL) { evtsTL = []; cdp.on('Tracing.dataCollected', surTL); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing', transferMode: 'ReportEvents' }); }
      let evts = null; const surDonnees = (e) => { if (evts) evts.push(...e.value); };
      if (TR) { evts = []; cdp.on('Tracing.dataCollected', surDonnees); await cdp.send('Tracing.start', { categories: 'disabled-by-default-blink.debug,blink,devtools.timeline', transferMode: 'ReportEvents' }); }
      await profiler(cdp, async () => {
      // L'image où l'onglet touché est ALLUMÉ (aria-current) et celle où le cadre du nouvel écran est posé (`data-ecran`) : une seule
      // boucle d'images, partie au doigt posé, sur des éléments relus une fois (la mesure ne doit rien coûter à la page).
      await pg.evaluate(([id, vise]) => { const F = window.__fu; F.allumeT = null; F.cadreT = null; F.tDoigt = null;
        const bouton = [...document.querySelectorAll(`[data-n-onglet="${id}"], [data-nav-entree="${id}"]`)].find((x) => x.getClientRects().length) || null; const main = document.querySelector('#root .vrm-main'); const re = new RegExp(vise);
        const once = () => { removeEventListener('pointerdown', once, true); F.tDoigt = performance.now();
          // (28 déc.) L'HEURE RÉELLE de l'image (`performance.now()` dans le rappel), jamais l'horodatage passé au rappel : c'est le début
          // théorique de l'image, posé AVANT la tâche qui la retenait — une validation de 900 ms y était comptée 150 ms.
          const f = () => { const t = performance.now(); if (F.allumeT == null && bouton && bouton.getAttribute('aria-current') === 'page') F.allumeT = t;
            const e = main && main.isConnected ? main.getAttribute('data-ecran') : ((document.querySelector('#root .vrm-main') || {}).getAttribute || (() => ''))('data-ecran');
            if (F.cadreT == null && e && re.test(e)) F.cadreT = t;
            if ((F.allumeT == null || F.cadreT == null) && performance.now() - F.tDoigt < 8000) requestAnimationFrame(f); };
          requestAnimationFrame(f); };
        addEventListener('pointerdown', once, true); }, [o, ECRAN_VISE[o] || o]).catch(() => {});
      await toucher(pg.locator(selOnglet(o)).first(), { timeout: 20000 }).catch(() => {});
      tU = await pg.evaluate((id) => new Promise((ok) => { const t0 = performance.now(); const v = () => { const m = document.getElementById('vrm-contenu') || document.querySelector('#root .vrm-main'); const e = m && m.getAttribute('data-ecran'); const vise = new RegExp(id); if (!e || !vise.test(e)) { if (performance.now() - t0 > 8000) return ok(null); return requestAnimationFrame(v); } const att = m.querySelector(`[data-attente-ecran="${e}"][data-attente="pret"], [data-attente-ecran="${e}"][data-attente="plafond"]`); const gardes = [...m.querySelectorAll('.vrm-ecran-vivant')].filter((x) => x.getClientRects().length); const a = (att && [...att.children].reverse().find((c) => !c.classList.contains('vrm-attente-cache'))) || gardes.find((x) => x.getBoundingClientRect().height > 50); const r = a && a.getBoundingClientRect(); if (r && r.height > 50 && r.top < innerHeight && r.bottom > 0) return ok(performance.now()); if (performance.now() - t0 > 8000) return ok(null); requestAnimationFrame(v); }; v(); }), ECRAN_VISE[o] || o);
      if (process.env.LOAF && tour > 0) { const r = await pg.evaluate(() => { const F = window.__fu; const L = F.loaf.filter((x) => x.t + x.d >= F.tDoigt - 5); const par = new Map();
          for (const f of L) for (const x of f.scripts) { const v = par.get(x.qui) || { d: 0, force: 0, n: 0 }; v.d += x.d; v.force += x.force; v.n++; par.set(x.qui, v); }
          return { images: L.map((f) => Math.round(f.t - F.tDoigt) + '+' + f.d + '(rendu ' + f.rendu + ', style/page ' + f.stylePage + ')').join(' '), top: [...par.entries()].sort((a, b) => b[1].d - a[1].d).slice(0, 12).map(([k, v]) => v.d + 'ms(forcé ' + v.force + ')×' + v.n + ' ' + k).join('\n          ') }; }).catch(() => null);
        if (r) console.log(`      LoAF ${o} : ${r.images}\n          ${r.top}`); }
      if (TI) { const fin = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await fin; cdp.off('Tracing.dataCollected', surTI);
        const E = evtsTI.sort((a, b) => a.ts - b.ts); const doigt = E.find((e) => e.name === 'EventDispatch' && e.args && e.args.data && /pointerdown|touchstart/.test(e.args.data.type)); const t0 = doigt ? doigt.ts : (E[0] ? E[0].ts : 0);
        const tid = doigt ? doigt.tid : null; let raisons = new Map(); const lignes = [];
        for (const e of E) { if (tid != null && e.tid !== tid) continue;
          if (/InvalidationTracking/.test(e.name)) { const d = (e.args && e.args.data) || {}; const k = e.name.replace('InvalidationTracking', '') + ' · ' + (d.reason || '') + ' · ' + (d.changedAttribute || d.changedClass || d.changedId || d.changedPseudo || (d.extraData || '')) + ' @ ' + String(d.nodeName || '').slice(0, 60); raisons.set(k, (raisons.get(k) || 0) + 1); continue; }
          if (e.name === 'UpdateLayoutTree' && e.ph === 'X') { const n = (e.args && (e.args.elementCount || (e.args.beginData && e.args.beginData.elementCount))) || 0;
            if (e.dur > 20000 || n > 1500) lignes.push(`        +${Math.round((e.ts - t0) / 1000)} style ${Math.round(e.dur / 1000)} ms · ${n} él. ← ` + [...raisons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => v + '× ' + k).join(' | ').slice(0, 700));
            raisons = new Map(); }
          if (e.name === 'Layout' && e.ph === 'X' && e.dur > 20000) lignes.push(`        +${Math.round((e.ts - t0) / 1000)} mise en page ${Math.round(e.dur / 1000)} ms`); }
        console.log(`      invalidations ${o} :\n` + lignes.join('\n'));
        if (process.env.SELECTEURS === '1') { const cout = new Map(); let nStats = 0;
          for (const e of E) { const st = e.args && (e.args.selector_stats || (e.args.data && e.args.data.selector_stats)); const L = st && (st.selector_timings || st);
            if (!Array.isArray(L)) continue; nStats++;
            for (const x of L) { const k = x.selector || x.style_sheet_id || '?'; const c = cout.get(k) || { us: 0, essais: 0, ok: 0 }; c.us += +(x['elapsed (us)'] || x.elapsed_us || 0); c.essais += +(x.match_attempts || 0); c.ok += +(x.match_count || 0); cout.set(k, c); } }
          const top = [...cout.entries()].sort((a, b) => b[1].us - a[1].us).slice(0, 40);
          console.log(`      sélecteurs ${o} (${nStats} recalculs suivis, ${Math.round([...cout.values()].reduce((s, c) => s + c.us, 0) / 1000)} ms en tout) :\n` + top.map(([k, c]) => `        ${Math.round(c.us / 1000)} ms · ${c.essais} essais · ${c.ok} · ${k.slice(0, 220)}`).join('\n')); } }
      tI = await pg.evaluate(() => { const F = window.__fu; return { allume: F.allumeT == null ? null : Math.round(F.allumeT - F.tDoigt), cadre: F.cadreT == null ? null : Math.round(F.cadreT - F.tDoigt), doigt: F.tDoigt }; }).catch(() => null);
      await calme(pg, 800, 8000);
      }, PO, 'onglet ' + o);
      if (process.env.SONDE_RACINE) { const d = await pg.evaluate(() => { const F = window.__fu; return (window.__fuRacine || []).splice(0).filter((x) => x.t >= F.tDoigt - 2).map((x) => '+' + Math.round(x.t - F.tDoigt) + ' ' + x.qui + ' ' + x.a + ' : ' + x.de + ' → ' + x.a2); }).catch(() => null); if (d) console.log(`      racine ${o} (${d.length}) :\n        ` + d.slice(0, 40).join('\n        ')); }
      if (process.env.SONDE_FORCE) { const d = await pg.evaluate(() => { const F = window.__fu; const L = (window.__fuForce || []).splice(0).filter((x) => x.t >= F.tDoigt - 2); return L.map((x) => '+' + Math.round(x.t - F.tDoigt) + ' ' + x.d + 'ms ' + x.nom + ' ← ' + x.pile); }).catch(() => null); if (d) console.log(`      forcé ${o} (${d.length}) :\n        ` + d.slice(0, 25).join('\n        ')); }
      if (process.env.SONDE_STYLE) { const d = await pg.evaluate(() => (window.__fuStyle || []).splice(0)).catch(() => null); if (d) console.log(`      sonde ${o} : ${JSON.stringify(d)}`); }
      if (process.env.GARDE_DEBUG) { const d = await pg.evaluate(() => { const r = { ecarts: (window.__vrmGardeEcarts || []).splice(0), perimes: (window.__vrmPerimes || []).splice(0), gardes: (document.querySelector('[data-ecrans-gardes]') || { getAttribute: () => '' }).getAttribute('data-ecrans-gardes') }; return r; }).catch(() => null);
        if (d) console.log(`      garde ${o} : gardés « ${d.gardes} » · écarts ${JSON.stringify(d.ecarts).slice(0, 600)} · périmé par ${JSON.stringify(d.perimes).slice(0, 300)}`); }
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
      if (TL) { const fin = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await fin; cdp.off('Tracing.dataCollected', surTL);
        const main = evtsTL.filter((e) => e.name === 'RunTask' && e.ph === 'X' && e.dur > 4000);
        const doigt = evtsTL.find((e) => e.name === 'EventDispatch' && e.args && e.args.data && e.args.data.type === 'pointerdown');
        const tid = doigt ? doigt.tid : (main[0] && main[0].tid); const t0us = doigt ? doigt.ts : (main[0] ? main[0].ts : 0);
        const dans = (t, e) => e.tid === t.tid && e.ts >= t.ts && e.ts < t.ts + t.dur;
        const lignes = [];
        for (const t of main.filter((x) => x.tid === tid && x.ts >= t0us - 2000 && x.ts < t0us + 6e6)) {
          const sous = evtsTL.filter((e) => e.ph === 'X' && dans(t, e) && e !== t);
          const som = (n) => Math.round(sous.filter((e) => e.name === n).reduce((a, e) => a + e.dur, 0) / 1000);
          const el = sous.filter((e) => e.name === 'UpdateLayoutTree').reduce((a, e) => a + ((e.args && e.args.elementCount) || (e.args && e.args.data && e.args.data.elementCount) || 0), 0);
          const fc = sous.filter((e) => e.name === 'FunctionCall' || e.name === 'TimerFire' || e.name === 'FireAnimationFrame' || e.name === 'EventDispatch' || e.name === 'FireIdleCallback').map((e) => e.name + (e.args && e.args.data ? ('(' + (e.args.data.type || e.args.data.functionName || '') + ' ' + String(e.args.data.url || '').split('/').pop() + ':' + (e.args.data.lineNumber ?? '') + ':' + (e.args.data.columnNumber ?? '') + ')') : '') + ' ' + Math.round(e.dur / 1000));
          lignes.push(`        +${Math.round((t.ts - t0us) / 1000)} ${Math.round(t.dur / 1000)}ms · style ${som('UpdateLayoutTree')}ms/${el} él. · page ${som('Layout')}ms · peint ${som('Paint')}ms · ${fc.slice(0, 4).join(' | ').slice(0, 260)}`); }
        console.log(`      frise ${o} :\n` + lignes.join('\n')); }
      if (m0 && m1) console.log(`      ${o} tour ${tour} : style ${Math.round((m1.style - m0.style) * 1000)} ms (${m1.ns - m0.ns}×) · mise en page ${Math.round((m1.page - m0.page) * 1000)} ms (${m1.nl - m0.nl}×) · script ${Math.round((m1.script - m0.script) * 1000)} ms · ${m1.noeuds} nœuds · allumé ${tI && tI.allume} · cadre ${tI && tI.cadre} · contenu ${contenu}`);
      (T[o] = T[o] || []).push({ tour, toucher: g.n ? g.max : null, allume: tI && tI.allume, cadre: tI && tI.cadre, contenu });
    }
    // (diagnostic) SONDE_INVAL=1 : ce que coûte, sur l'écran montré, chaque attribut posé sur un ancêtre (le style et la mise en page forcés
    // juste après, puis l'attribut remis) — ce qui, posé APRÈS l'écran, lui fait refaire tout son style.
    if (process.env.SONDE_INVAL) { const r = await pg.evaluate(() => { const force = () => { const t = performance.now(); void document.body.getBoundingClientRect(); return Math.round(performance.now() - t); };
        const m = document.getElementById('vrm-contenu'); const c = document.querySelector('.n-coque'); const h = document.documentElement; const out = [];
        const essai = (nom, faire, defaire) => { force(); let a = 0, b = 0; for (let k = 0; k < 3; k++) { faire(); a += force(); defaire(); b += force(); } out.push(nom + ' ' + Math.round(a / 3) + '/' + Math.round(b / 3) + ' ms'); };
        essai('rien', () => {}, () => {});
        essai('html[data-etat-flotte]', () => h.toggleAttribute('data-etat-flotte'), () => h.toggleAttribute('data-etat-flotte'));
        essai('html --vrm-etat-flotte-h', () => h.style.setProperty('--vrm-etat-flotte-h', '51px'), () => h.style.removeProperty('--vrm-etat-flotte-h'));
        essai('html --vrm-x (inutilisée)', () => h.style.setProperty('--vrm-x-sonde', '1px'), () => h.style.removeProperty('--vrm-x-sonde'));
        essai('html[data-vrm-preparations]', () => h.setAttribute('data-vrm-preparations', 'x'), () => h.removeAttribute('data-vrm-preparations'));
        if (m) { essai('main[data-espace]', () => { m.__e = m.getAttribute('data-espace'); m.setAttribute('data-espace', 'autres'); }, () => m.setAttribute('data-espace', m.__e));
          for (const n of [...m.attributes].map((x) => x.name).filter((x) => /^data-vrm-d\d+$/.test(x)).slice(0, 6)) essai('main[' + n + ']', () => m.removeAttribute(n), () => m.setAttribute(n, ''));
          for (const n of ['data-vrm-d5', 'data-vrm-d10']) if (!m.hasAttribute(n)) essai('main[+' + n + ']', () => m.setAttribute(n, ''), () => m.removeAttribute(n)); }
        if (c) { for (const n of [...c.attributes].map((x) => x.name).filter((x) => /^data-vrm-d\d+$/.test(x)).slice(0, 6)) essai('coque[' + n + ']', () => c.removeAttribute(n), () => c.setAttribute(n, ''));
          for (const n of ['data-vrm-d6', 'data-vrm-d30']) if (!c.hasAttribute(n)) essai('coque[+' + n + ']', () => c.setAttribute(n, ''), () => c.removeAttribute(n)); }
        return { ecran: m && m.getAttribute('data-ecran'), out }; }).catch((e) => ({ out: [String(e)] }));
      console.log(`      invalidations (${r.ecran}) : ${r.out.join(' · ')}`); }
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
