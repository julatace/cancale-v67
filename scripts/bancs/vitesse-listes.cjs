// ════════════════════════════════════════════════════════════════════════════
//  VITESSE DES LONGUES LISTES (28 déc., lot vitesse-listes — Julien : « beaucoup, beaucoup trop lent »)
//  Récit : docs/passation/2026-12-28-vitesse-listes.md.
//
//    node scripts/bancs/vitesse-listes.cjs <distA>[,<distB>]
//      LARGEURS=390,1512 · PASSES=3 · ECRANS=paires,ventes,achats,garage,messages,cat_bord
//      CPU=4 (390 px) · CPU_ORDI=1 (1512 px) · CAPTURES=<dossier> (une capture par écran, clair puis sombre)
//
//  Base INVENTÉE (`_base-volume`, rien de réel) au volume d'un gros vendeur : 1 500 ventes, 600 annonces, 800 achats
//  (7 comptes). Aucune écriture ne sort. Réseau presque nul (20 ms) : on mesure le RENDU, pas la base.
//  Mesuré DANS la page (`performance.now()`), du geste (un retour d'historique vers l'écran : un SIMPLE changement d'onglet,
//  comme un toucher de la barre ou du menu — un écran gardé revient tel quel, src/ecransGardes.jsx) :
//    pret   : à la première image où l'écran visé est PRÊT et visible (`[data-attente-ecran][data-attente=pret]`) ;
//    stable : à la fin de la dernière tâche longue (> 50 ms) qui suit le geste (le fil libre 1,2 s) — ce que le
//             doigt ressent : tant qu'une tâche longue tourne, le défilement et le toucher attendent ;
//    longues: le total des tâches longues du geste ; noeuds : les éléments posés dans l'écran.
//  1re visite (écran monté pour la 1re fois) puis 2 tours (écran déjà vu). AB : les builds alternés passe par passe,
//  médianes par build. Il RAPPORTE ; il ne juge que l'absence d'erreur de page et un écran atteint.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 1500, achats: 800, annonces: 600 });
// `<dist>` ou `<dist>@<écrans gardés>` (ex. `dist@journee+achats+ventes+annonces+compta+messages`) : la même construction avec une
// autre liste d'écrans gardés (`window.__VRM_ECRANS_GARDABLES`, src/ecransGardes.jsx), pour juger un réglage sans reconstruire.
const ENTREES = String(process.argv[2] || path.join(RACINE, 'dist')).split(',').map((x) => { const [d, g] = x.split('@'); return { dist: path.resolve(d), gardes: g ? g.split('+') : null, nom: path.basename(d) + (g ? '@' + g.split('+').length : '') }; });
const DISTS = ENTREES.map((e) => e.dist);
const PORT = +(process.env.BANC_PORT || 22000 + Math.floor(Math.random() * 6000));
const PASSES = +(process.env.PASSES || 3);
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = String(process.env.ECRANS || 'paires,ventes,achats,garage,messages,cat_bord').split(',');
const RTT = 20;
const PHOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGOs6FnAQApgIkn1qIZRDUNKAwA3KwHEWgvY/wAAAABJRU5ErkJggg==', 'base64');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp' };
const gz = new Map();
const serveur = (dist, port) => http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f); if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 1 })); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); return r.end(gz.get(p)); }
  r.writeHead(200, { 'content-type': t }); r.end(fs.readFileSync(p));
}).listen(port);
const SRVS = DISTS.map((d, i) => serveur(d, PORT + i));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const borne = (p, ms, v = null) => Promise.race([p, new Promise((r) => setTimeout(() => r(v), ms))]);
const T0 = Date.now(); const journal = (m) => { if (process.env.JOURNAL) console.log(`    [${Math.round((Date.now() - T0) / 1000)} s] ${m}`); };
const med = (L) => { const a = L.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };

async function contexte(nav, W, theme, gardes = null) {
  const tel = W < 700;
  const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, deviceScaleFactor: +(process.env.DSF || 1), isMobile: tel, hasTouch: tel, locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.addInitScript((theme) => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); if (theme) localStorage.setItem('vrm_apparence', theme); } catch (_) {}
    window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    window.__pretVisible = (id) => [...document.querySelectorAll(`[data-attente-ecran="${id}"][data-attente="pret"],[data-attente-ecran="${id}"][data-attente="plafond"]`)]
      .some((x) => x.getClientRects().length && x.getBoundingClientRect().height > 40 && !x.closest('[data-copie-ecran],.vrm-attente-cache,[hidden]'));
  }, theme || '');
  if (gardes) await ctx.addInitScript((l) => { window.__VRM_ECRANS_GARDABLES = l; window.__VRM_MAX_GARDES = l.length; }, gardes);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route(/^https:\/\/images\d*\.vinted\.net\//i, (r) => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO }).catch(() => {}));
  await ctx.route('**/rest/v1/**', async (route) => { const rq = route.request();
    if (rq.method() !== 'GET') { await attendre(RTT); return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }).catch(() => {}); }
    const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, base);
    await attendre(RTT); return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {}); });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true, plan: null /* (28 déc.) paiements pas exigés : Argent ouvert, mesuré */ } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }).catch(() => {}); });
  return ctx;
}
// L'écran visé est-il prêt et visible ? (la copie d'écran ne compte pas : on attend l'écran vrai)
function pretVisible(id) {
  return [...document.querySelectorAll(`[data-attente-ecran="${id}"][data-attente="pret"],[data-attente-ecran="${id}"][data-attente="plafond"]`)]
    .some((x) => x.getClientRects().length && x.getBoundingClientRect().height > 40 && !x.closest('[data-copie-ecran],.vrm-attente-cache,[hidden]'));
}
const calme = (pg, sans = 1200, max = 20000) => borne(pg.evaluate(([sans, max]) => new Promise((ok) => { const t0 = performance.now();
  const iv = setInterval(() => { const L = window.__lt; const der = L.length ? Math.max(t0, ...L.slice(-5).map((x) => x[0] + x[1])) : t0; if (performance.now() - der > sans || performance.now() - t0 > max) { clearInterval(iv); ok(); } }, 100); }), [sans, max]).catch(() => {}), max + 30000);
// Un geste : `vrm:aller` vers l'écran, puis pret (1re image prête) et stable (fin de la dernière tâche longue).
async function geste(pg, id) {
  await calme(pg, 1000, 15000);
  journal('geste ' + id);
  const pret = await borne(pg.evaluate((id) => new Promise((ok) => { const f = window.__pretVisible;
    window.__t0 = performance.now(); window.__n0 = window.__lt.length;
    try { history.pushState({ ...(history.state || {}), vrmTab: id }, ''); } catch (_) {} window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: id } }));
    const v = () => { const t = performance.now() - window.__t0; let b = false; try { b = f(id); } catch (_) {} if (b) return ok(Math.round(t)); if (t > 30000) return ok(null); requestAnimationFrame(v); }; requestAnimationFrame(v); }), id).catch((e) => { console.log('    (geste : ' + String(e.message || e).slice(0, 200) + ')'); return null; }), 90000);
  journal('prêt ' + id + ' ' + pret);
  await calme(pg, 1200, 20000);
  const r = await borne(pg.evaluate(() => { const L = window.__lt.slice(window.__n0).filter((x) => x[0] >= window.__t0 - 5);
    const m = document.querySelector('#root .vrm-main');
    return { stable: Math.round(L.length ? Math.max(...L.map((x) => x[0] + x[1])) - window.__t0 : 0), longues: Math.round(L.reduce((a, x) => a + x[1], 0)), noeuds: m ? m.getElementsByTagName('*').length : 0 }; }).catch(() => ({})), 60000, {});
  return { pret, stable: pret == null ? null : Math.max(pret, r.stable || 0), longues: r.longues, noeuds: r.noeuds };
}

// La machine du banc est partagée : une page tuée faute de mémoire (« Target crashed ») n'est pas une mesure — la passe
// est rejouée (3 fois au plus), après avoir attendu que la mémoire revienne. Rien d'une passe ratée n'est gardé.
const memoireLibreGo = () => { try { return +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch (_) { return 99; } };
async function attendreMemoire() { for (let i = 0; i < 120 && memoireLibreGo() < +(process.env.MEMOIRE_GO || 3); i++) await attendre(5000); }
async function passe(nav, dist, port, W, R, gardes) {
  const ESSAIS = +(process.env.ESSAIS || 6);
  for (let essai = 1; essai <= ESSAIS; essai++) { await attendreMemoire(); const R1 = {};
    // Un navigateur neuf par passe : un processus tué ailleurs ne ferme pas la suivante.
    const nav1 = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
    const ok = await passeUne(nav1, dist, port, W, R1, gardes).catch((e) => { console.log('    (' + String(e.message || e).split('\n')[0].slice(0, 120) + ')'); return false; });
    await nav1.close().catch(() => {});
    if (ok) { for (const [k, v] of Object.entries(R1)) R[k] = (R[k] || []).concat(v); return; }
    console.log(`  (passe ${path.basename(dist)} ${W} : page tuée — rejouée, essai ${essai + 1})`); }
  R.__ko = [].concat(R.__ko || [], [1]);
}
async function passeUne(nav, dist, port, W, R, gardes) {
  const ctx = await contexte(nav, W, '', gardes); const pg = await ctx.newPage(); let tuee = false; pg.on('crash', () => { tuee = true; });
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: W < 700 ? +(process.env.CPU || 4) : +(process.env.CPU_ORDI || 1) });
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  journal('ouverture'); await pg.goto(`http://localhost:${port}/?tab=journee`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
  await pg.waitForFunction((id) => window.__pretVisible(id), 'journee', { timeout: 120000, polling: 500 }).catch(() => {});
  journal('journée prête'); await calme(pg, 2500, 40000); journal('calme');
  if (tuee) { await ctx.close().catch(() => {}); return false; }
  for (const tour of [1, 2, 3]) for (const id of ECRANS) {
    const g = await geste(pg, id);
    const cle = `${W}:${id}:${tour === 1 ? 'visite1' : 'retour'}`;
    (R[cle] = R[cle] || []).push(g);
    console.log(`  ${path.basename(dist)} ${W} ${id.padEnd(9)} ${tour === 1 ? '1re visite' : 'retour ' + (tour - 1)}  prêt ${g.pret ?? 'PAS ATTEINT'} · stable ${g.stable ?? '—'} · longues ${g.longues} ms · ${g.noeuds} nœuds`);
    if (tuee) { await ctx.close().catch(() => {}); return false; }
    if (g.pret == null) R.__ko = [(R.__ko || [0])[0] + 1];
    if (tour === 1) await geste(pg, 'journee');
  }
  if (erreurs.length) { R.__erreurs = erreurs; }
  await ctx.close();
  return !tuee;
}
async function captures(nav0, dist, port, dossier) {
  fs.mkdirSync(dossier, { recursive: true });
  for (const theme of ['clair', 'sombre']) for (const W of LARGEURS) {
    await attendreMemoire(); const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
    const ctx = await contexte(nav, W, theme); const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${port}/?tab=journee`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
    await pg.waitForFunction((id) => window.__pretVisible(id), 'journee', { timeout: 90000, polling: 200 }).catch(() => {}); await calme(pg, 1500, 30000);
    for (const id of ECRANS) { await geste(pg, id); await attendre(600);
      await pg.screenshot({ path: path.join(dossier, `${path.basename(dist)}-${theme}-${W}-${id}.png`) }).catch(() => {}); }
    await ctx.close().catch(() => {}); await nav.close().catch(() => {});
  }
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const R = DISTS.map(() => ({}));
  for (let p = 0; p < PASSES; p++) for (const W of LARGEURS) {
    const ordre = p % 2 ? [...DISTS.keys()].reverse() : [...DISTS.keys()];
    for (const i of ordre) await passe(nav, ENTREES[i].nom, PORT + i, W, R[i], ENTREES[i].gardes);
  }
  if (process.env.CAPTURES) for (const i of DISTS.keys()) await captures(nav, DISTS[i], PORT + i, process.env.CAPTURES);
  await nav.close(); SRVS.forEach((s) => s.close());
  let ko = 0;
  console.log('\nMÉDIANES (ms) — prêt / stable / tâches longues / nœuds');
  for (const W of LARGEURS) for (const id of ECRANS) for (const v of ['visite1', 'retour']) {
    const cle = `${W}:${id}:${v}`;
    console.log(`${String(W).padEnd(5)} ${id.padEnd(9)} ${v.padEnd(8)} ` + ENTREES.map((e, i) => { const L = R[i][cle] || []; return `${e.nom}: ${med(L.map((x) => x.pret))} / ${med(L.map((x) => x.stable))} / ${med(L.map((x) => x.longues))} / ${med(L.map((x) => x.noeuds))}`; }).join('   |   '));
  }
  R.forEach((r, i) => { if (r.__ko && [].concat(r.__ko).reduce((a, b) => a + b, 0)) { ko++; console.log(`KO ${ENTREES[i].nom} : ${[].concat(r.__ko).reduce((a, b) => a + b, 0)} écran(s) ou passe(s) jamais prêt(s)`); } if (r.__erreurs) { ko++; console.log(`KO ${ENTREES[i].nom} : erreurs de page : ${[...new Set(r.__erreurs)].slice(0, 5).join(' | ')}`); } });
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(R, null, 1));
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
