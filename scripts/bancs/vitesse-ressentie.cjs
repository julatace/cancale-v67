// ════════════════════════════════════════════════════════════════════════════
//  LA VITESSE RESSENTIE SUR UN VRAI COMPTE (31 déc., lot v18-vite — Julien : « l'application est encore beaucoup trop lente »,
//  « beaucoup plus vite »). Récit : docs/passation/2026-12-31-vitesse-ressentie.md.
//
//    node scripts/bancs/vitesse-ressentie.cjs <distA>[,<distB>]
//      LARGEURS=390,1512 · ECRANS=journee,ventes,annonces,achats,messages · PASSES=2 · LISTES=ventes,annonces,achats
//      SEUL=demarrage|listes|tour · JSON=<fichier>
//      SEUL=tour (31 déc., v19-vitesse) : une app déjà ouverte, on touche chaque onglet comme au doigt, deux fois (TOUR=…), puis une fiche.
//        Par toucher : `image` (premier changement montré), `pret` (l'écran visé prêt, hors copie et aperçu), la pire tâche longue, le
//        processeur (script, style, mise en page : `Performance.getMetrics`), les lectures. PROFIL=<dossier> : un .cpuprofile par toucher.
//      REEL=<base.json hors dépôt> : ses vraies données (copie locale).
//
//  Base INVENTÉE (`_base-volume`, rien de réel) à l'échelle de Julien : 7 comptes, 3 000 ventes, 1 500 annonces, 1 200 achats,
//  ~1 300 conversations, ~200 e-mails de bordereaux avec PDF. Aucune écriture ne sort.
//  390 : tactile, CPU ×4, réseau « Slow 4G / Fast 3G » (1,6 Mb/s, 150 ms) pour les fichiers ET la base.
//  1512 : CPU ×1, réseau de bureau (20 Mb/s, 40 ms).
//  Mesuré dans la page (`performance.now()`, depuis la navigation) :
//    vu    : l'écran de démarrage parti (quelque chose de l'écran est montré : copie, squelette ou contenu) ;
//    copie : la dernière copie connue montrée (`[data-copie-ecran]` ou instantané) — « — » s'il n'y en a pas ;
//    pret  : l'écran VRAI prêt et visible (`[data-attente-ecran=<écran>][data-attente=pret|plafond]`, hors copie) ;
//  à FROID (navigateur neuf) puis au RETOUR (même navigateur rouvert, 9 s après : cache HTTP, IndexedDB, copies).
//  Listes (écran retour, prêt et calme) : défilement à la molette 3 s (images > 50 ms, p95 de l'intervalle entre images, tâches
//  longues) et frappe « samba 42 » dans la recherche (la plus longue interaction Event Timing, tâches longues, temps jusqu'au calme).
//  Il RAPPORTE (médianes) ; il ne juge que l'absence d'erreur de page et un écran atteint.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// ⚠️ (31 déc.) L'APP COMME SERVIE : sans ceci, la porte des bancs rend le DOM d'avant le 17 nov. (`vrm_banc_dom_ancien`, _garde-reseau.cjs) — ce banc mesurait un autre
// écran que celui du vendeur (Achats y montait trois moteurs ensemble, l'app en montre deux).
process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
// Rien ne sort : ni le navigateur (règles de noms plus bas), ni un outil lancé d'ici — un mandataire hérité de la machine est remplacé par un port mort.
for (const k of ['HTTPS_PROXY', 'HTTP_PROXY', 'https_proxy', 'http_proxy', 'ALL_PROXY', 'all_proxy']) if (process.env[k]) process.env[k] = 'http://127.0.0.1:9';
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
// REEL=<copie datée, HORS du dépôt> : la même mesure sur sa vraie base (outils/_base-reelle.cjs) — jamais un nom ni un montant dans le rapport.
const REELLE = require('./outils/_base-reelle.cjs');
const base = REELLE.baseReelle() || fabriquer({ volumeReel: !process.env.PETITE, qr: true, ventes: 3000 / (+process.env.PETITE || 1), achats: 1200 / (+process.env.PETITE || 1), annonces: 1500 / (+process.env.PETITE || 1) });
// Une lecture identique rend le même texte : gardé (la base du banc ne change jamais), sinon c'est le serveur du banc qu'on mesure.
const REPONSES = new Map();
const lire = (url, range) => { const k = url + '|' + (range || ''); let r = REPONSES.get(k);
  if (!r) { const b = process.env.REEL ? { ...base, rows: REELLE.lignesUtiles(base.rows, url), main: REELLE.lignesUtiles(base.main, url) } : base; const x = repondre(url, range, b); r = { status: x.status, headers: x.headers || {}, corps: JSON.stringify(x.body) }; REPONSES.set(k, r); }
  return r; };
const DISTS = String(process.argv[2] || path.join(RACINE, 'dist')).split(',').map((d) => path.resolve(d));
const PORT = +(process.env.BANC_PORT || 21000 + Math.floor(Math.random() * 8000));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const ECRANS = String(process.env.ECRANS || 'journee,ventes,annonces,achats,messages').split(',').filter(Boolean);
const LISTES = String(process.env.LISTES || 'ventes,annonces,achats').split(',').filter(Boolean);
const PASSES = +(process.env.PASSES || 2), SEUL = process.env.SEUL || '';
const RESEAU = { 390: { rtt: +(process.env.RTT || 150), debit: +(process.env.MBITS || 1.6) * 1e6 / 8, cpu: +(process.env.CPU || 4) }, 1512: { rtt: 40, debit: 20e6 / 8, cpu: +(process.env.CPU_ORDI || 1) } };
const reseau = (W) => RESEAU[W] || (W < 700 ? RESEAU[390] : RESEAU[1512]);
const PHOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGOs6FnAQApgIkn1qIZRDUNKAwA3KwHEWgvY/wAAAABJRU5ErkJggg==', 'base64');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp' };
function serveur(dist, port) {
  const gz = new Map();
  return http.createServer((q, r) => {
    let f = q.url.split('?')[0];
    if (/^\/api\//.test(f)) { const u = q.url;
      const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, proprietaire: !!process.env.REEL, acces: true, statut: 'active', configure: true, plan: null } : { pret: true, devices: 1 };
      r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return r.end(JSON.stringify(corps)); }
    if (f === '/' || !path.extname(f)) f = '/index.html';
    const p = path.join(dist, f); if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    const t = types[path.extname(p)] || 'application/octet-stream'; const cache = /^\/assets\//.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache';
    if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 })); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': cache }); return r.end(gz.get(p)); }
    r.writeHead(200, { 'content-type': t, 'cache-control': cache }); r.end(fs.readFileSync(p));
  }).listen(port);
}
const SRVS = DISTS.map((d, i) => serveur(d, PORT + i));
// ⚠️ LA BASE EST UN VRAI SERVEUR (https, certificat jetable), PAS `page.route` : dès qu'une route est posée, Playwright coupe le
// cache HTTP du navigateur (`Network.setCacheDisabled`, playwright-core) — un « retour » y retéléchargeait tout le JS (mesuré :
// 2,5 Mo retransférés). Le navigateur envoie la base (*.supabase.co) et les photos (*.vinted.net) à ce serveur
// (`--host-resolver-rules`) et tout autre hôte nulle part ; le réseau (latence, débit) est celui du profil, pour tout.
const NB_LECTURES = { n: 0, o: 0 };
// VAGUES=1 (31 déc.) : le journal de la base — départ et fin de chaque lecture. `bilanVagues` : combien, combien d'octets, les adresses demandées
// plusieurs fois (dates mises à part), et les VAGUES : les fenêtres d'un aller-retour (150 ms, la latence du profil 390) où au moins une
// lecture part — tout demandé d'un coup en ferait une.
const FENETRE_VAGUE = 150;
const JOURNAL = [];
const adresse = (u) => { let x = u; try { x = decodeURIComponent(u); } catch (_) {} return x.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, 'DATE').replace(/^\/rest\/v1\//, ''); };
const familleDe = (a) => (/[?&]id=(?:eq|like|in)\.\(?"?([^&"]{1,60})/.exec(a) || [])[1]?.replace(/\d{4,}/g, 'N') || a.slice(0, 40);
function bilanVagues(depuis, jusqua = Infinity) { const L = JOURNAL.filter((x) => x.d >= depuis && x.d <= jusqua).sort((a, b) => a.d - b.d); let vagues = 0, t0 = -1e9; for (const x of L) if (x.d - t0 >= FENETRE_VAGUE) { vagues++; t0 = x.d; }
  const m = new Map(); for (const x of L) { const k = x.a + '|' + x.r; m.set(k, (m.get(k) || 0) + 1); } const doubles = [...m.entries()].filter(([, n]) => n > 1); const F = new Map(); for (const x of L) { const k = familleDe(x.a); const e = F.get(k) || { n: 0, o: 0 }; e.n++; e.o += x.o; F.set(k, e); }
  return { lectures: L.length, ko: Math.round(L.reduce((s, x) => s + x.o, 0) / 1024), vagues, enTrop: doubles.reduce((s, [, n]) => s + n - 1, 0), duree: L.length ? Math.round(Math.max(...L.map((x) => x.f || x.d)) - L[0].d) : 0, familles: [...F.entries()].sort((a, b) => b[1].o - a[1].o).slice(0, 14).map(([k, e]) => `${k} ×${e.n} ${Math.round(e.o / 1024)} Ko`), doubles: doubles.sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `×${n} ${k.slice(0, 130)}`) }; }
const PORT_BASE = PORT + 50;
const CERT = (() => { const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vrm-vite-cert-'));
  require('child_process').execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(d, 'k.pem'), '-out', path.join(d, 'c.pem'), '-days', '1', '-subj', '/CN=banc'], { stdio: 'ignore' });
  const c = { key: fs.readFileSync(path.join(d, 'k.pem')), cert: fs.readFileSync(path.join(d, 'c.pem')) }; fs.rmSync(d, { recursive: true, force: true }); return c; })();
const SRV_BASE = require('https').createServer(CERT, (q, r) => {
  const cors = { 'access-control-allow-origin': q.headers.origin || '*', 'access-control-allow-headers': q.headers['access-control-request-headers'] || '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': 'content-range', 'access-control-max-age': '86400' };
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
  if (/vinted\.net$/.test(String(q.headers.host || '').split(':')[0])) { r.writeHead(200, { ...cors, 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' }); return r.end(PHOTO); }
  if (!/\/rest\/v1\//.test(q.url)) { r.writeHead(404, cors); return r.end(); }
  if (q.method !== 'GET') { q.resume(); r.writeHead(201, { ...cors, 'content-type': 'application/json' }); return r.end('[]'); }
  NB_LECTURES.n++; const note = { a: adresse(q.url), r: q.headers.range || '', d: performance.now(), f: 0, o: 0 }; JOURNAL.push(note); r.on('finish', () => { note.f = performance.now(); }); const rep = lire('https://' + q.headers.host + q.url, q.headers.range); NB_LECTURES.o += rep.corps.length; note.o = rep.corps.length;
  r.writeHead(rep.status, { ...cors, 'content-type': 'application/json', ...rep.headers }); r.end(rep.corps);
}).listen(PORT_BASE);
const ARGS_NAV = ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=MAP *.supabase.co 127.0.0.1:${PORT_BASE}, MAP *.vinted.net 127.0.0.1:${PORT_BASE}, MAP * ~NOTFOUND, EXCLUDE localhost`];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const borne = (p, ms, v = null) => Promise.race([p, new Promise((r) => setTimeout(() => r(v), ms))]);
const med = (L) => { const a = L.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };

// Un PROFIL sur disque par mesure (comme un vrai navigateur : cache HTTP sur disque). Un contexte « incognito » garde son cache
// en mémoire, petit : les grosses réponses de la base y chassaient le JS, et le « retour » retéléchargeait l'app.
async function contexte(W) {
  const tel = W < 700;
  const dossier = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vrm-vite-profil-'));
  const ctx = await chromium.launchPersistentContext(dossier, { executablePath: '/opt/pw-browsers/chromium', args: ARGS_NAV, ignoreHTTPSErrors: true,
    viewport: { width: W, height: tel ? 844 : 950 }, deviceScaleFactor: 1, isMobile: tel, hasTouch: tel, locale: 'fr-FR', serviceWorkers: process.env.SANS_SW ? 'block' : 'allow' });
  ctx.__dossier = dossier;
  // DRAPEAUX_VERIF=1 : chaque passe ciblée des drapeaux de racine est suivie de la passe complète (src/drapeauxRacine.js) ; ses écarts
  // sont rapportés (`drapeaux` : doit rester 0). Mesure de JUSTESSE seulement (le temps mesuré n'est plus celui de l'app).
  if (process.env.DRAPEAUX_VERIF) await ctx.addInitScript(() => { window.__VRM_DRAPEAUX_VERIF = true; });
  // SONDE=1 : chaque `useMemo` du moteur (src/poseEgale.js, src/calculParesseux.js `__vrmSondeMemos`) : combien de fois, combien de temps, et combien
  // de ce temps refait un calcul DÉJÀ fait aux mêmes entrées par un autre moteur monté (`double`). Imprimé par toucher.
  // CAUSES=1|2|3 : ce qui redessine le moteur, par toucher (`_causes-rendus.cjs`) ; 2 : chaque rendu ; 3 : avec la coque.
  if (process.env.CAUSES) await ctx.addInitScript(require('./_causes-rendus.cjs').crochet);
  if (process.env.SONDE) await ctx.addInitScript(() => { const T = window.__memos = new Map(); window.__vrmSondeMemos = (f, deps, ms, premier, nom) => { const k = nom ? 'P:' + nom : String(f).slice(0, 110); let e = T.get(k); if (!e) T.set(k, e = { n: 0, ms: 0, double: 0, msDouble: 0, D: [] }); e.n++; e.ms += ms;
    if (e.D.some((d) => d.length === deps.length && d.every((x, i) => Object.is(x, deps[i])))) { e.double++; e.msDouble += ms; } else { e.D.unshift(deps.slice()); if (e.D.length > 6) e.D.pop(); } };
    window.__memosLire = (n = 14) => { const L = [...T.entries()].map(([k, e]) => [k, e]); const tot = L.reduce((s, x) => s + x[1].ms, 0), dbl = L.reduce((s, x) => s + x[1].msDouble, 0); const o = [`total ${Math.round(tot)} ms, refait aux mêmes entrées ${Math.round(dbl)} ms`, ...L.sort((a, b) => b[1].ms - a[1].ms).slice(0, n).map(([k, e]) => `${Math.round(e.ms)} ms ×${e.n} (double ×${e.double} ${Math.round(e.msDouble)} ms) ${k.replace(/\s+/g, ' ')}`)]; T.clear(); return o; }; });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {}
    window.__vrmRendusMoteur = [];
    window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    window.__ev = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ev.push([e.startTime, e.duration, e.name]); }).observe({ type: 'event', buffered: true, durationThreshold: 16 }); } catch (_) {}
    const id = new URLSearchParams(location.search).get('tab') || 'journee';
    window.__m = { vu: null, copie: null, pret: null };
    const v = () => { const t = performance.now(); const M = window.__m;
      const dem = document.getElementById('vrm-demarrage');
      if (M.vu == null && !dem && document.querySelector('#root .vrm-main')) M.vu = t;
      if (M.copie == null && !dem && document.querySelector('[data-copie-ecran], [data-attente="instantane"]')) M.copie = t;
      const ok = !dem && [...document.querySelectorAll(`[data-attente-ecran="${id}"][data-attente="pret"],[data-attente-ecran="${id}"][data-attente="plafond"]`)]
        .some((x) => x.getClientRects().length && x.getBoundingClientRect().height > 40 && !x.closest('[data-copie-ecran],.vrm-attente-cache,[hidden]'));
      if (ok) { M.pret = t; if (M.vu == null) M.vu = t; return; }
      if (t < 120000) requestAnimationFrame(v); };
    requestAnimationFrame(v);
  });
  return ctx;
}
const calme = (pg, sans = 1200, max = 20000) => borne(pg.evaluate(([sans, max]) => new Promise((ok) => { const t0 = performance.now();
  const iv = setInterval(() => { const L = window.__lt; const der = L.length ? Math.max(t0, ...L.slice(-5).map((x) => x[0] + x[1])) : t0; if (performance.now() - der > sans || performance.now() - t0 > max) { clearInterval(iv); ok(); } }, 100); }), [sans, max]).catch(() => {}), max + 5000);

async function ouvrir(pg, port, id) {
  await pg.goto(`http://localhost:${port}/?tab=${id}`, { waitUntil: 'commit', timeout: 120000 }).catch(() => {});
  const f = Date.now() + 120000; let m = null;
  while (Date.now() < f) { m = await borne(pg.evaluate(() => window.__m).catch(() => null), 5000); if (m && m.pret != null) break; await attendre(100); }
  if ((!m || m.pret == null) && process.env.CAPTURES) await borne(pg.screenshot({ path: path.join(process.env.CAPTURES, `vite-pas-atteint-${id}-${Date.now()}.png`) }).catch(() => {}), 15000);
  const r = m || {}; const rd = (x) => (x == null ? null : Math.round(x));
  const ko = await borne(pg.evaluate(() => Math.round(performance.getEntriesByType('resource').filter((x) => /\.(js|css)(\?|$)/.test(x.name)).reduce((a, x) => a + (x.transferSize || 0), 0) / 1024)).catch(() => null), 5000);
  return { vu: rd(r.vu), copie: rd(r.copie), pret: rd(r.pret), jsKo: ko };
}

// Le défilement : 3 s de molette (60 crans de 120 px) au milieu de l'écran ; on compte les images.
async function defiler(pg, W) {
  await pg.evaluate(() => { window.__fr = []; window.__n0 = window.__lt.length; window.__t0 = performance.now(); let p = performance.now(); window.__frOn = true;
    const f = (t) => { window.__fr.push(t - p); p = t; if (window.__frOn) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await pg.mouse.move(W / 2, 500);
  for (let i = 0; i < 60; i++) { await pg.mouse.wheel(0, 120); await attendre(50); }
  await attendre(400);
  return pg.evaluate(() => { window.__frOn = false; const F = window.__fr.slice(1).sort((a, b) => a - b); const L = window.__lt.slice(window.__n0).filter((x) => x[0] >= window.__t0);
    const y = (document.scrollingElement || document.documentElement).scrollTop; const sc = [...document.querySelectorAll('.vrm-main, .vrm-main *')].filter((e) => e.scrollTop > 0).reduce((a, e) => Math.max(a, e.scrollTop), 0);
    return { images: F.length, p95: Math.round(F[Math.floor(F.length * 0.95)] || 0), lentes: F.filter((x) => x > 50).length, longues: Math.round(L.reduce((a, x) => a + x[1], 0)), defile: Math.round(Math.max(y, sc)) }; });
}
// La frappe : « samba 42 » dans le champ de recherche visible de l'écran (ouvert par sa loupe s'il le faut).
async function taper(pg) {
  const champ = async () => pg.evaluateHandle(() => [...document.querySelectorAll('#root .vrm-main input[type="search"], #root .vrm-main input[name="recherche"]')].find((e) => e.getClientRects().length && !e.closest('[data-copie-ecran],.vrm-attente-cache')) || null);
  let h = await champ(); let el = h.asElement();
  if (!el) { const b = await pg.$('#root .vrm-main [aria-label*="echerch" i]:not(input), #root .vrm-main [aria-label*="hercher" i]:not(input)'); if (b) { await b.click().catch(() => {}); await attendre(500); h = await champ(); el = h.asElement(); } }
  if (!el) return null;
  await pg.evaluate(() => window.scrollTo(0, 0)); await el.click().catch(() => {}); await attendre(300); await calme(pg, 800, 8000);
  await pg.evaluate(() => { window.__e0 = window.__ev.length; window.__n0 = window.__lt.length; window.__t0 = performance.now(); });
  await pg.keyboard.type('samba 42', { delay: 110 });
  const tFin = await pg.evaluate(() => performance.now());
  await calme(pg, 600, 10000);
  const r = await pg.evaluate((tFin) => { const E = window.__ev.slice(window.__e0).filter((e) => /key|input|beforeinput/.test(e[2]));
    const L = window.__lt.slice(window.__n0).filter((x) => x[0] >= window.__t0); const der = L.length ? Math.max(...L.map((x) => x[0] + x[1])) : tFin;
    const D = E.map((e) => e[1]).sort((a, b) => a - b);
    return { pire: Math.round(D[D.length - 1] || 0), mediane: Math.round(D[Math.floor((D.length - 1) / 2)] || 0), longues: Math.round(L.reduce((a, x) => a + x[1], 0)), calme: Math.round(Math.max(0, der - tFin)) }; }, tFin);
  await el.fill('').catch(() => {});
  return r;
}

// ── LE TOUR : `ouvrir()` une fois, puis chaque toucher de la barre, mesuré dans la page. ──
// Une séance d'AVANT (chaque écran vu une fois : service worker, copies d'écran, comme son téléphone un jour de travail), l'app rouverte,
// puis VISITES passages sur chaque onglet : ceux de l'espace Vinted, puis le niveau 1. Rapporté : la 1re, la 2e et la dernière visite.
const VISITES = +(process.env.VISITES || 5);
const T_VINTED = String(process.env.ONGLETS_VINTED || 'ventes,achats,annonces,messages').split(',').filter(Boolean), T_N1 = String(process.env.ONGLETS_N1 || 'garage,compta,journee').split(',').filter(Boolean);
const suiteDe = (L, n) => Array.from({ length: n }, () => L).flat();
const entrer = (L, porte) => L.map((x, i) => (i === 0 && porte ? porte + '>' + x : x));
const TOUR = process.env.TOUR ? process.env.TOUR.split(',') : [...entrer(suiteDe(T_VINTED, VISITES), 'vinted'), ...entrer(suiteDe(T_N1, VISITES), T_VINTED.length ? '‹' : '')];
const TOUR_AVANT = [...entrer(T_VINTED, 'vinted'), ...entrer(T_N1, T_VINTED.length ? '‹' : '')];
async function toucher(pg, cdp, W, etape, nom, i, muet = false) {
  const [avant, vise] = etape.includes('>') ? etape.split('>') : [null, etape];
  const barre = W < 700 ? '[data-n-onglets]' : '[data-n-laterale]';
  const cible = (id) => (id === '‹' ? pg.locator('[data-esp-retour]').first() : pg.locator(`${barre} [data-nav-entree="${id}"], ${barre} [data-nav-entree$=":${id}"]`).first());
  const met = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const g = (n) => (m.find((x) => x.name === n) || {}).value || 0; return { script: g('ScriptDuration'), style: g('RecalcStyleDuration'), page: g('LayoutDuration'), tache: g('TaskDuration') }; };
  const taper1 = async (id) => { const l = cible(id); if (!(await l.count())) return false; await (W < 700 ? l.tap({ timeout: 8000 }) : l.click({ timeout: 8000 })).catch(() => {}); return true; };
  if (avant) { await taper1(avant); await attendre(1500); await calme(pg, 1500, 15000); }
  if (!(await cible(vise).count())) return { nom: etape, absent: true };
  await pg.evaluate((id) => { const S = window.__tc = { suite: [], t0: null, allume: null, donnees: null, image: null, pret: null, n0: window.__lt.length, ev: 0 };
    const vis = (e) => e.getClientRects().length && !e.closest('[hidden],[data-copie-ecran],.vrm-attente-cache,[data-apercu-instant],[data-ecran-cache]');
    const sig = () => [...document.querySelectorAll('.vrm-main [data-attente-ecran]')].filter(vis).map((e) => e.getAttribute('data-attente-ecran')).join(',') + '|' + ((document.querySelector('.vrm-main h1') || {}).textContent || '') + '|' + [...document.querySelectorAll('[data-apercu-instant]')].length;
    const s0 = sig();
    // Les données de l'écran visé sont là : l'écran vrai prêt, sa copie gardée (dans l'app) ou l'aperçu qui la porte — jamais une forme grise.
    const copieLa = () => [...document.querySelectorAll(`[data-copie-ecran="${id}"],[data-apercu-instant="${id}"][data-apercu-copie]`)].some((e) => { const r = e.getBoundingClientRect(); return r.height > 40 && r.bottom > 0 && r.top < innerHeight; });
    const allume = () => [...document.querySelectorAll('[data-nav-entree]')].some((e) => e.getClientRects().length && String(e.getAttribute('data-nav-entree')).split(':').pop() === id && e.getAttribute('aria-current') === 'page');
    addEventListener('pointerdown', (e) => { S.t0 = e.timeStamp; const f = () => { const t = performance.now(); if (S.image == null && sig() !== s0) S.image = t - S.t0;
      const ok = [...document.querySelectorAll(`[data-attente-ecran="${id}"]`)].some((x) => vis(x) && /^(pret|plafond)$/.test(x.getAttribute('data-attente') || '') && x.getBoundingClientRect().height > 40) && !document.querySelector('[data-apercu-instant]:not([data-part])');
      if (!S.diag) { const k = document.querySelector(`[data-attente-ecran="${id}"] [data-copie-ecran="${id}"]`); if (k && k.getBoundingClientRect().height < 40) { const L = []; for (let p = k; p && !p.matches('.vrm-main'); p = p.parentElement) L.push(p.tagName + '.' + p.className + ' ' + getComputedStyle(p).display + ' ' + [...p.attributes].filter((x) => x.name !== 'class' && x.name !== 'style').map((x) => x.name + '=' + x.value.slice(0, 20)).join(',') + ' style=' + (p.getAttribute('style') || '')); const c = k; L.push('  HTML ' + k.innerHTML.length + ' ' + k.innerHTML.slice(0, 700)); if (c) for (const e of [...c.querySelectorAll('*')].slice(0, 12)) L.push('  dedans ' + e.tagName + '.' + String(e.className).slice(0, 80) + ' ' + getComputedStyle(e).display + ' h' + Math.round(e.getBoundingClientRect().height) + ' ' + (e.textContent || '').slice(0, 40)); const R = []; const cible = L.length && [...(function* () { for (let p = k; p && !p.matches('.vrm-main'); p = p.parentElement) yield p; })()].reverse().find((p) => getComputedStyle(p).display === 'none'); if (cible) for (const f of document.styleSheets) { const voir = (rs) => { for (const r of rs) { if (r.cssRules && r.cssRules.length && !r.selectorText) voir(r.cssRules); else if (r.selectorText && r.style && r.style.display === 'none') { try { if (cible.matches(r.selectorText)) R.push(r.selectorText.slice(0, 300)); } catch (_) {} } } }; try { voir(f.cssRules); } catch (_) {} } S.diag = L.join('\n') + '\nREGLES ' + R.join('\n'); } }
      if (S.plein == null && S.pret != null && ![...document.querySelectorAll('.vrm-main .n-os, .vrm-main .vrm-sq-barre')].some((b) => { if (!vis(b)) return false; const r = b.getBoundingClientRect(); return r.height > 0 && r.width > 0 && r.top < innerHeight && r.bottom > 0; })) S.plein = t - S.t0;
      if (S.allume == null && allume()) S.allume = t - S.t0; if (ok && S.pret == null) S.pret = t - S.t0; if (S.donnees == null && (S.pret != null || copieLa())) S.donnees = t - S.t0; const q = document.querySelector(`[data-attente-ecran="${id}"]`); const mq = q ? (q.getAttribute('data-attente') || '') + ':' + (q.getAttribute('data-attente-manque') || '') + ' {' + [...q.children].map((c) => { const r = c.getBoundingClientRect(); const k = c.matches('[data-copie-ecran]') ? c : c.querySelector('[data-copie-ecran]'); return String(c.className).slice(0, 34) + '@' + Math.round(r.top) + '+' + Math.round(r.height) + (k ? ' copie=' + k.getAttribute('data-copie-ecran') + '+' + Math.round(k.getBoundingClientRect().height) : ''); }).join(' | ') + '}' : 'pas monté'; if (!S.suite.length || S.suite[S.suite.length - 1][1] !== mq) S.suite.push([Math.round(t - S.t0), mq]);
      if (S.plein == null && t - S.t0 < 30000) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { capture: true, once: true }); }, vise);
  if (process.env.PROFIL && !muet) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  if (process.env.PROFIL && !muet) await pg.evaluate(() => addEventListener('pointerdown', (e) => { window.__marque = [e.timeStamp, performance.now()]; }, { capture: true, once: true })); /* MARQUE */
  const a = await met(); const l0 = NB_LECTURES.n, j0 = performance.now(); const rendus0 = await pg.evaluate(() => (window.__vrmRendusMoteur || []).length).catch(() => 0); if (process.env.CAUSES) await pg.evaluate(() => { window.__causes.length = 0; }).catch(() => {}); await taper1(vise);
  for (let k = 0; k < 300; k++) { const p = await borne(pg.evaluate(() => window.__tc.pret).catch(() => null), 5000); if (p != null) break; await attendre(100); }
  const jPret = performance.now();
  await calme(pg, 1500, 20000); const b = await met();
  if (process.env.CAUSES && !muet) console.log(require('./_causes-rendus.cjs').bilan(await pg.evaluate(() => window.__causes), +process.env.CAUSES - 1).map((x) => '      ' + x).join('\n'));
  if (process.env.VAGUES && !muet) direVagues(vise, bilanVagues(j0, jPret), bilanVagues(j0), await pg.evaluate((n) => (window.__vrmRendusMoteur || []).slice(n), rendus0).catch(() => []));
  if (process.env.PROFIL && !muet) { const { profile } = await cdp.send('Profiler.stop'); fs.mkdirSync(process.env.PROFIL, { recursive: true }); fs.writeFileSync(path.join(process.env.PROFIL, `${nom}-${W}-${String(i).padStart(2, '0')}-${vise}.cpuprofile`), JSON.stringify(profile)); console.log('      retard du doigt ' + vise + ' : ' + JSON.stringify(await pg.evaluate(() => [window.__marque && Math.round(window.__marque[1] - window.__marque[0]), window.__lt.slice(-60).filter((x) => { const t = window.__marque[0]; const d = x.startTime ?? x[0]; const l = x.duration ?? x[1]; return d + l > t - 400 && d < t + 500; }).map((x) => [Math.round((x.startTime ?? x[0]) - window.__marque[0]), Math.round(x.duration ?? x[1])])]).catch((e) => String(e)))); }
  if (process.env.INVENTAIRE && process.env.PROFIL && !muet) console.log(require('./_profil-inventaire.cjs').inventaire(path.join(process.env.PROFIL, `${nom}-${W}-${String(i).padStart(2, '0')}-${vise}.cpuprofile`), path.resolve(DISTS[DISTS.findIndex((d) => path.basename(d) === nom)]), await pg.evaluate(() => window.__tc.pret).catch(() => null)));
  if (process.env.ARBRE && process.env.PROFIL && !muet) console.log(require('./_profil-arbre.cjs').arbre(path.join(process.env.PROFIL, `${nom}-${W}-${String(i).padStart(2, '0')}-${vise}.cpuprofile`), path.resolve(DISTS[DISTS.findIndex((d) => path.basename(d) === nom)]), +process.env.ARBRE));
  if (process.env.CAPTURES && !muet) await borne(pg.screenshot({ path: path.join(process.env.CAPTURES, `tour-${nom}-${W}-${String(i).padStart(2, '0')}-${vise}.png`) }).catch(() => {}), 15000);
  const r = await pg.evaluate(() => { const S = window.__tc; const L = window.__lt.slice(S.n0).filter((x) => S.t0 != null && x[0] >= S.t0 - 5); return { allume: S.allume, donnees: S.donnees, image: S.image, pret: S.pret, plein: S.plein, pire: L.length ? Math.max(...L.map((x) => x[1])) : 0, longues: L.reduce((s, x) => s + x[1], 0) }; });
  if (process.env.ATTENTES && !muet) console.log(await pg.evaluate(() => window.__tc.diag || '').catch(() => ''));
  if (process.env.ATTENTES && !muet) console.log('      attente ' + vise + ' : ' + (await pg.evaluate(() => window.__tc.suite.map((x) => x.join(' ')).join(' → ')).catch(() => '')));
  const rd = (x) => (x == null ? null : Math.round(x));
  return { nom: `${i}:${vise}`, allume: rd(r.allume), donnees: rd(r.donnees), image: rd(r.image), pret: rd(r.pret), plein: rd(r.plein), pire: rd(r.pire), longues: rd(r.longues), script: rd((b.script - a.script) * 1000), style: rd((b.style - a.style) * 1000), page: rd((b.page - a.page) * 1000), lectures: NB_LECTURES.n - l0 };
}
// Les moteurs montés ensemble se rendent dans la MÊME validation (leurs durées se recouvrent) : l'union des intervalles, jamais leur somme.
const duree = (R) => { let s = 0, f = -1; for (const [a, b] of R.filter(Array.isArray).sort((x, y) => x[0] - y[0])) { if (b > f) { s += b - Math.max(a, f); f = b; } } return Math.round(s); };
function direVagues(nom, avant, tout, rendus) { console.log(`      ${nom} : jusqu'à l'écran prêt ${avant.lectures} lectures en ${avant.vagues} vagues (${avant.ko} Ko, ${avant.duree} ms, ${avant.enTrop} en double) ; en tout ${tout.lectures} en ${tout.vagues} vagues (${tout.ko} Ko, ${tout.enTrop} en double) ; moteur rendu ${rendus.length} fois, ${duree(rendus)} ms`); for (const x of tout.familles) console.log('          ' + x); for (const x of tout.doubles) console.log('          double ' + x); }
async function faireTour(dist, port, W, R, erreurs) {   // une page tuée faute de mémoire n'est pas une mesure : rejouée, rien d'elle n'est gardé
  for (let e = 1; e <= +(process.env.ESSAIS || 4); e++) { const r = {}; if (await unTour(dist, port, W, r, erreurs)) { for (const [k, v] of Object.entries(r)) R[k] = (R[k] || []).concat(v); return; } console.log(`    (tour rejoué, essai ${e})`); await attendre(15000); }
}
async function unTour(dist, port, W, R, erreurs) {
  let tuee = false; const casse = async (ctx) => { await borne(ctx.close().catch(() => {}), 10000); try { fs.rmSync(ctx.__dossier, { recursive: true, force: true }); } catch (_) {} return false; };
  const nom = path.basename(dist); await attendreMemoire(); const ctx = await contexte(W); const pg = ctx.pages()[0] || await ctx.newPage();
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 160))); pg.on('crash', () => { tuee = true; console.log('    (page tuée faute de mémoire)'); });
  const N = reseau(W); const cdp = await ctx.newCDPSession(pg); await cdp.send('Network.enable'); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });   // le temps du PROCESSEUR : une machine partagée ne le gonfle pas
  await ouvrir(pg, port, 'journee'); console.log('    design : ' + (await pg.evaluate(() => document.documentElement.getAttribute('data-design')).catch(() => '?'))); await calme(pg, 3000, 40000); await attendre(18000);   // le service worker range l'app (15 s)
  if (!process.env.TOUR) for (const e of TOUR_AVANT) { const r = await borne(toucher(pg, cdp, W, e, 'avant', 0, true).catch((x) => ({ err: String(x.message || x) })), 90000, { err: 'trop long' }); if (tuee) return casse(ctx); if (r.err || r.absent) console.log(`    (séance d'avant : ${e} ${r.absent ? 'absent' : r.err})`); await attendre(2500); }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: N.cpu }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: N.rtt, downloadThroughput: N.debit, uploadThroughput: N.debit / 2 });
  const prof = async (quoi) => { if (!process.env.PROFIL) return; if (quoi) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); } else { const { profile } = await cdp.send('Profiler.stop'); fs.mkdirSync(process.env.PROFIL, { recursive: true }); fs.writeFileSync(path.join(process.env.PROFIL, `${nom}-${W}-ouverture.cpuprofile`), JSON.stringify(profile)); } };
  const jO = performance.now(); await prof(1); const r0 = await ouvrir(pg, port, 'journee'); const jP = performance.now(); if (process.env.VAGUES) { await calme(pg, 3000, 40000); direVagues('ouverture', bilanVagues(jO, jP), bilanVagues(jO), await pg.evaluate(() => window.__vrmRendusMoteur || []).catch(() => [])); } if (process.env.PROFIL) await calme(pg, 2000, 20000); await prof(0); if (process.env.SONDE) console.log((await pg.evaluate(() => window.__memosLire(25)).catch(() => [])).map((x) => '        ' + x).join('\n')); if (process.env.INVENTAIRE) console.log(require('./_profil-inventaire.cjs').inventaire(path.join(process.env.PROFIL, `${nom}-${W}-ouverture.cpuprofile`), path.resolve(dist), jP - jO, { n: 60, propres: 40 })); if (process.env.ARBRE) console.log(require('./_profil-arbre.cjs').arbre(path.join(process.env.PROFIL, `${nom}-${W}-ouverture.cpuprofile`), path.resolve(dist), +process.env.ARBRE)); console.log(`  ${nom} ${W} retour journee vu ${r0.vu} · copie ${r0.copie ?? '—'} · prêt ${r0.pret}`); await calme(pg, 3000, 40000); await attendre(4000);
  for (let i = 0; i < TOUR.length; i++) { const r = await borne(toucher(pg, cdp, W, TOUR[i], nom, i).catch((e) => ({ nom: TOUR[i], err: String(e.message || e).slice(0, 120) })), 90000, { nom: TOUR[i], err: 'trop long' });
    if (tuee) return casse(ctx);
    (R[`${W}:tour:${i}:${TOUR[i]}`] = R[`${W}:tour:${i}:${TOUR[i]}`] || []).push(r);
    console.log(`  ${nom} ${W} ${String(r.nom).padEnd(12)} ${r.absent ? 'ABSENT' : r.err ? 'ÉCHEC ' + r.err : `allumé ${r.allume} · données ${r.donnees} · image ${r.image} · prêt ${r.pret} · sans gris ${r.plein} · pire tâche ${r.pire} · longues ${r.longues} · script ${r.script} · style ${r.style} · page ${r.page} · lectures ${r.lectures}`}`); if (process.env.SONDE) console.log((await pg.evaluate(() => window.__memosLire()).catch(() => [])).map((x) => '        ' + x).join('\n')); }
  if (process.env.EVAL) console.log('  EVAL', await pg.evaluate(process.env.EVAL).catch((e) => String(e)));
  await ctx.close().catch(() => {}); try { fs.rmSync(ctx.__dossier, { recursive: true, force: true }); } catch (_) {}
  return true;
}

// SEUL=gestes (1er janv. — vraies mesures : « c'est la QUEUE qui gêne ») : sur chaque écran (ECRANS), chaque SORTE de bouton, rangée ou champ visible est touchée
// une fois, comme au doigt, l'écran au calme ; rapporté : sa durée (Event Timing, la mesure du terrain), sa pire tâche et ce qui la remplit (> SEUIL_GESTE ms).
// PENDANT=300,1000,2000 : un toucher posé PENDANT l'ouverture de l'écran, à ces instants.
const SEUIL_GESTE = +(process.env.SEUIL_GESTE || 300);
// TRACE=1 : le même geste rejoué sous la trace du navigateur — style, mise en page, peinture, script, combien d'éléments restylés, et les sélecteurs les plus chers.
async function traceGeste(cdp, faire) {
  const E = []; const surD = (e) => { for (const x of e.value) E.push(x); }; cdp.on('Tracing.dataCollected', surD);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', ...(process.env.TRACE === '2' ? ['disabled-by-default-devtools.timeline.invalidationTracking'] : ['disabled-by-default-blink.debug'])] } });
  await faire(); const fini = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await borne(fini, 30000); cdp.off('Tracing.dataCollected', surD);
  const inv = new Map(); for (const e of E) { const d = e.args && e.args.data; if (!d) continue; const q = e.name === 'ScheduleStyleInvalidationTracking' ? `prévu ${d.nodeName} ${d.changedClass ? '.' + d.changedClass : ''}${d.changedAttribute ? '[' + d.changedAttribute + ']' : ''}${d.changedPseudo ? ':' + d.changedPseudo : ''}${d.changedId ? '#' + d.changedId : ''}` : e.name === 'StyleRecalcInvalidationTracking' ? `restylé ${d.nodeName} ${d.reason} ${d.extraData || ''}${d.subtree ? ' TOUT DESSOUS' : ''}` : ''; if (q) { const k = q.slice(0, 200); inv.set(k, (inv.get(k) || 0) + 1); } }
  const S = new Map(), sel = new Map(); const pl = (k, d, n = 0) => { const e = S.get(k) || { ms: 0, n: 0, el: 0, max: 0 }; e.ms += d; e.n++; e.el += n; e.max = Math.max(e.max, d); S.set(k, e); };
  for (const e of E) { const d = (e.dur || 0) / 1000; if (e.ph === 'X' && /^(UpdateLayoutTree|Layout|PrePaint|Paint|Layerize|Commit|FunctionCall|EventDispatch|TimerFire|FireAnimationFrame|RunMicrotasks|HitTest|MajorGC|MinorGC|ParseHTML)$/.test(e.name)) pl(e.name, d, (e.args && (e.args.elementCount || (e.args.beginData && e.args.beginData.dirtyObjects))) || 0);
    const T = e.args && e.args.selector_stats && e.args.selector_stats.selector_timings; if (T) for (const t of T) { const k = String(t.selector).slice(0, 170); const x = sel.get(k) || { us: 0, essais: 0, ok: 0 }; x.us += +t['elapsed (us)'] || 0; x.essais += +t.match_attempts || 0; x.ok += +t.match_count || 0; sel.set(k, x); } }
  const o = ['      TRACE ' + [...S.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 10).map(([k, v]) => `${k} ${Math.round(v.ms)} ms (${v.n}×, max ${Math.round(v.max)}${v.el ? ', ' + v.el + ' éléments' : ''})`).join(' · ')];
  const tot = [...sel.values()].reduce((s, x) => s + x.us, 0); o.push(`      sélecteurs : ${sel.size}, ${Math.round(tot / 1000)} ms ; les plus chers :`); for (const [k, x] of [...sel.entries()].sort((a, b) => b[1].us - a[1].us).slice(0, 14)) o.push(`        ${(x.us / 1000).toFixed(1)} ms · ${x.essais} essais, ${x.ok} vrais · ${k}`);
  if (inv.size) { o.length = 1; for (const [k, n] of [...inv.entries()].sort((a, b) => (/TOUT DESSOUS|HTML|BODY/.test(b[0]) - /TOUT DESSOUS|HTML|BODY/.test(a[0])) || b[1] - a[1]).slice(0, 40)) o.push(`        ${n}× ${k}`); for (const e of E.filter((x) => x.name === 'UpdateLayoutTree' && x.dur > 20000)) o.push(`        style ${Math.round(e.dur / 1000)} ms, ${e.args.elementCount} éléments`); }
  return o.join('\n');
}
async function lesGestes(dist, port, W) {
  const ctx = await contexte(W); const pg = ctx.pages()[0] || await ctx.newPage(); const nom = path.basename(dist), N = reseau(W); const cdp = await ctx.newCDPSession(pg); ctx.on('page', (x) => x.close().catch(() => {}));
  pg.on('dialog', (d) => d.dismiss().catch(() => {}));
  await pg.addInitScript(() => { window.__gev = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__gev.push([e.startTime, e.duration, e.name, e.processingStart - e.startTime, e.processingEnd - e.processingStart]); }).observe({ type: 'event', buffered: true, durationThreshold: 16 }); } catch (_) {} });
  await ouvrir(pg, port, 'journee'); await calme(pg, 3000, 40000); await attendre(18000); for (const e of TOUR_AVANT) { await borne(toucher(pg, cdp, W, e, 'avant', 0, true).catch(() => null), 90000); await attendre(2000); }
  await cdp.send('Network.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: N.cpu }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: N.rtt, downloadThroughput: N.debit, uploadThroughput: N.debit / 2 }); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const sorte = `(e) => { const a = [...e.attributes].map((x) => x.name).filter((x) => /^data-/.test(x) && !/^data-(n-|vrm-|toucher|pret|presse|vu)/.test(x)).sort().slice(0, 3).join(','); return (e.tagName + '.' + String(e.className && e.className.baseVal === undefined ? e.className : '').split(/\\s+/)[0] + '[' + a + ']' + (a ? '' : (e.getAttribute('aria-label') || e.textContent || '').replace(/[\\d.,€%]+/g, '#').trim().slice(0, 26))); }`;
  const liste = () => pg.evaluate((src) => { const S = eval(src), vu = new Set(), out = []; for (const e of document.querySelectorAll('#root button, #root [role="button"], #root a[href], #root input:not([type=hidden]), #root textarea, #root summary, #root [role="tab"], body > * [role="dialog"] button')) { if (!e.getClientRects().length || e.disabled || e.closest('[data-copie-ecran],.vrm-attente-cache,[hidden],[inert],[data-n-onglets]')) continue; const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue; const k = S(e); if (vu.has(k)) continue; vu.add(k); out.push(k); } return out; }, sorte).catch(() => []);
  const aller = async (id) => { await pg.goto(`http://localhost:${port}/?tab=${id}`, { waitUntil: 'commit', timeout: 120000 }).catch(() => {}); for (let i = 0; i < 600; i++) { const m = await borne(pg.evaluate(() => window.__m).catch(() => null), 5000); if (m && m.pret != null) break; await attendre(100); } await calme(pg, 2000, 30000); };
  const unGeste = async (k, id, n) => { const p = await pg.evaluate(([src, k]) => { const S = eval(src); const e = [...document.querySelectorAll('#root button, #root [role="button"], #root a[href], #root input, #root textarea, #root summary, #root [role="tab"]')].find((x) => x.getClientRects().length && !x.closest('[data-copie-ecran],.vrm-attente-cache,[hidden],[inert]') && S(x) === k); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + Math.min(r.width / 2, 60), y: r.y + r.height / 2, champ: /INPUT|TEXTAREA/.test(e.tagName) && !/checkbox|radio|button|file|date/.test(e.type || '') }; }, [sorte, k]).catch(() => null);
    if (!p) return null; await attendre(350); await pg.evaluate(() => { window.__gt = performance.now(); window.__gn = window.__lt.length; }); const met = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const g = (q) => ((m.find((x) => x.name === q) || {}).value || 0) * 1000; return { script: g('ScriptDuration'), style: g('RecalcStyleDuration'), page: g('LayoutDuration') }; };
    const faire = async () => { await (W < 700 ? pg.touchscreen.tap(p.x, p.y) : pg.mouse.click(p.x, p.y)).catch(() => {}); if (p.champ) { await attendre(300); await pg.keyboard.type('sam', { delay: 120 }).catch(() => {}); } await attendre(300); await calme(pg, 700, 9000); };
    let trace = ''; const m0 = await met(); if (process.env.TRACE) trace = await traceGeste(cdp, faire); else await cdp.send('Profiler.start'); if (!process.env.TRACE) await faire(); const m1 = await met();
    const { profile } = process.env.TRACE ? {} : await cdp.send('Profiler.stop'); const r = await pg.evaluate(() => { const E = window.__gev.filter((e) => e[0] >= window.__gt - 60); const P = E.sort((a, b) => b[1] - a[1])[0]; return { inp: P ? Math.round(P[1]) : 0, attente: P ? Math.round(P[3]) : 0, code: P ? Math.round(P[4]) : 0, pire: Math.round(Math.max(0, ...window.__lt.slice(window.__gn).map((x) => x[1]))) }; }).catch(() => ({ inp: -1, attente: 0, code: 0, pire: 0 }));
    for (const k2 of ['script', 'style', 'page']) r[k2] = Math.round(m1[k2] - m0[k2]); let quoi = trace; if (profile && Math.max(r.inp, r.pire) > SEUIL_GESTE) { const f = path.join(require('os').tmpdir(), `geste-${process.pid}.cpuprofile`); fs.writeFileSync(f, JSON.stringify(profile)); quoi = require('./_profil-inventaire.cjs').inventaire(f, dist, null, { seulTaches: true }); fs.rmSync(f, { force: true }); } return { k, ...r, quoi }; };
  for (const id of ECRANS) { await aller(id); const K = (await liste()).filter((x) => !process.env.GESTES_SEULS || new RegExp(process.env.GESTES_SEULS).test(x)).slice(0, +(process.env.GESTES_MAX || 40)); const R = []; console.log(`\n  ══ ${nom} ${W} ${id} : ${K.length} sortes de gestes`);
    for (const k of K) { const r = await borne(unGeste(k, id).catch((e) => ({ k, err: String(e.message).slice(0, 80) })), 60000, { k, err: 'trop long' }); if (r) R.push(r); await pg.keyboard.press('Escape').catch(() => {}); await attendre(250); const ici = await liste(); if (process.env.GESTES_SEULS || K.filter((x) => ici.includes(x)).length < K.length * 0.8 || ici.length > K.length * 1.4) await aller(id); }
    R.sort((a, b) => Math.max(b.inp || 0, b.pire || 0) - Math.max(a.inp || 0, a.pire || 0)); for (const r of R) console.log(`    ${r.err ? 'ÉCHEC ' + r.err : `inp ${r.inp} (attente ${r.attente}, code ${r.code}) · pire tâche ${r.pire} · script ${r.script} · style ${r.style} · mise en page ${r.page}`}  ${r.k}`); for (const r of R.slice(0, 8)) if (r.quoi) console.log(`   ── ${r.k}\n${r.quoi}`); }
  // Un toucher pendant l'ouverture : l'onglet, puis un doigt sur l'écran à chaque instant demandé (une visite neuve par instant).
  for (const d of String(process.env.PENDANT || '').split(',').filter(Boolean).map(Number)) for (const id of ECRANS.filter((x) => x !== 'journee')) { await aller('journee'); const t = T_VINTED.includes(id) ? 'vinted>' + id : id; const [av, v] = t.includes('>') ? t.split('>') : [null, t]; const b = W < 700 ? '[data-n-onglets]' : '[data-n-laterale]'; const c = (q) => pg.locator(`${b} [data-nav-entree="${q}"], ${b} [data-nav-entree$=":${q}"]`).first(); if (av) { await c(av).tap().catch(() => {}); await attendre(1500); await calme(pg, 1500, 15000); }
    await c(v).tap().catch(() => {}); await attendre(d); await pg.evaluate(() => { window.__gt = performance.now(); }).catch(() => {}); const t0 = performance.now(); pg.touchscreen.tap(W / 2, 620).catch(() => {}); await attendre(300); await calme(pg, 1500, 20000); const r = await pg.evaluate(() => { const E = window.__gev.filter((e) => /pointer|click/.test(e[2])).slice(-6); return Math.round(Math.max(0, ...E.map((e) => e[1]))); }).catch(() => -1); console.log(`    PENDANT ${id} +${d} ms : inp ${r}`); }
  await ctx.close().catch(() => {}); try { fs.rmSync(ctx.__dossier, { recursive: true, force: true }); } catch (_) {}
}

// La machine est partagée : une page tuée faute de mémoire (« crash ») n'est pas une mesure — rejouée, rien d'elle n'est gardé.
// MEMOIRE_CG=<dossier du cgroup mémoire> : la marge du cgroup (limite − usage) ; sinon MemAvailable de la machine.
const libreCg = () => { try { const d = process.env.MEMOIRE_CG; if (d) return (+fs.readFileSync(path.join(d, 'memory.limit_in_bytes'), 'utf8') - +fs.readFileSync(path.join(d, 'memory.usage_in_bytes'), 'utf8')) / 1e9;
  return +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch (_) { return 99; } };
async function attendreMemoire() { for (let i = 0; i < 120 && libreCg() < +(process.env.MEMOIRE_GO || 2.5); i++) await attendre(5000); }
async function passe(dist, port, W, R, erreurs) {
  try {
    for (const id of ECRANS) for (let essai = 1; essai <= 4; essai++) {
      if (SEUL === 'listes' && !LISTES.includes(id)) break;
      await attendreMemoire();
      const R0 = R; R = {}; let tuee = false;
      const ctx = await contexte(W); const pg = ctx.pages()[0] || await ctx.newPage(); pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 160))); pg.on('crash', () => { tuee = true; console.log('    (page tuée faute de mémoire : ' + id + ' ' + W + ', rejouée)'); });
      const N = reseau(W); const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: N.cpu }); await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: N.rtt, downloadThroughput: N.debit, uploadThroughput: N.debit / 2 });
      const k = `${W}:${id}`; const nom = path.basename(dist);
      if (SEUL !== 'listes') {
        const froid = await ouvrir(pg, port, id); (R[k + ':froid'] = R[k + ':froid'] || []).push(froid);
        await calme(pg, 2500, 30000); await attendre(9000);
        const retour = await ouvrir(pg, port, id); (R[k + ':retour'] = R[k + ':retour'] || []).push(retour);
        console.log(`  ${nom} ${W} ${id.padEnd(9)} froid vu ${froid.vu} · copie ${froid.copie ?? '—'} · prêt ${froid.pret ?? 'PAS ATTEINT'} (${froid.jsKo} Ko)   |  retour vu ${retour.vu} · copie ${retour.copie ?? '—'} · prêt ${retour.pret ?? 'PAS ATTEINT'} (${retour.jsKo} Ko)`);
      } else { await ouvrir(pg, port, id); await calme(pg, 2500, 30000); await attendre(6000); await ouvrir(pg, port, id); }
      if (SEUL !== 'demarrage' && LISTES.includes(id)) {
        await calme(pg, 2000, 30000);
        const d = await borne(defiler(pg, W).catch(() => null), 60000); (R[k + ':defile'] = R[k + ':defile'] || []).push(d);
        await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await calme(pg, 1200, 15000);
        const t = await borne(taper(pg).catch(() => null), 60000); (R[k + ':frappe'] = R[k + ':frappe'] || []).push(t);
        if (process.env.DRAPEAUX_VERIF) console.log(`  ${nom} ${W} ${id} drapeaux : ${JSON.stringify(await borne(pg.evaluate(() => (window.__vrmDrapeaux ? window.__vrmDrapeaux() : null)).catch(() => null), 5000))}`);
        console.log(`  ${nom} ${W} ${id.padEnd(9)} défilement ${d ? `${d.images} images · p95 ${d.p95} ms · ${d.lentes} > 50 ms · longues ${d.longues} ms · ${d.defile} px` : '—'}  |  frappe ${t ? `pire ${t.pire} · médiane ${t.mediane} ms · longues ${t.longues} · calme +${t.calme} ms` : 'pas de champ'}`);
      }
      await ctx.close().catch(() => {}); try { fs.rmSync(ctx.__dossier, { recursive: true, force: true }); } catch (_) {}
      if (!tuee) { for (const [k, v] of Object.entries(R)) R0[k] = (R0[k] || []).concat(v); R = R0; break; }
      R = R0;
    }
  } finally { /* chaque mesure ferme son navigateur */ }
}

(async () => {
  const RES = DISTS.map(() => ({})); const erreurs = [];
  for (let p = 0; p < PASSES; p++) for (const W of LARGEURS) for (let i = 0; i < DISTS.length; i++) await (SEUL === 'gestes' ? lesGestes : SEUL === 'tour' ? faireTour : passe)(DISTS[i], PORT + i, W, RES[i], erreurs);
  const resume = (L, ch) => med((L || []).map((x) => x && x[ch]));
  console.log('\nMÉDIANES (ms)');
  const sortie = {};
  if (SEUL === 'tour') for (const W of LARGEURS) for (const o of [...T_VINTED, ...T_N1]) { const ks = TOUR.map((e, i) => (e.split('>').pop() === o ? `${W}:tour:${i}:${e}` : null)).filter(Boolean);
    for (const [q, k] of [['1re', ks[0]], ['2e', ks[1]], [`${ks.length}e`, ks[ks.length - 1]]].filter((x, i, L) => x[1] && L.findIndex((y) => y[1] === x[1]) === i)) for (let i = 0; i < DISTS.length; i++) console.log(`  ${W} ${o.padEnd(9)} ${q.padEnd(4)} ${path.basename(DISTS[i]).padEnd(12)} ${['allume', 'donnees', 'pret', 'plein', 'pire', 'longues', 'script', 'style', 'lectures'].map((c) => c + ' ' + (resume(RES[i][k], c) ?? '—')).join(' · ')}`); }
  for (let i = 0; i < DISTS.length; i++) {
    const nom = path.basename(DISTS[i]); const R = RES[i]; sortie[nom] = {}; if (SEUL === 'tour' || SEUL === 'gestes') continue;
    for (const W of LARGEURS) for (const id of ECRANS) {
      const k = `${W}:${id}`; const o = {};
      for (const s of ['froid', 'retour']) if (R[k + ':' + s]) o[s] = { vu: resume(R[k + ':' + s], 'vu'), copie: resume(R[k + ':' + s], 'copie'), pret: resume(R[k + ':' + s], 'pret') };
      if (R[k + ':defile']) o.defile = { p95: resume(R[k + ':defile'], 'p95'), lentes: resume(R[k + ':defile'], 'lentes'), longues: resume(R[k + ':defile'], 'longues') };
      if (R[k + ':frappe']) o.frappe = { pire: resume(R[k + ':frappe'], 'pire'), mediane: resume(R[k + ':frappe'], 'mediane'), longues: resume(R[k + ':frappe'], 'longues'), calme: resume(R[k + ':frappe'], 'calme') };
      sortie[nom][k] = o; console.log(`  ${nom} ${k.padEnd(14)} ${JSON.stringify(o)}`);
    }
  }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ sortie, RES }, null, 1));
  console.log(erreurs.length ? `❌ erreurs de page : ${[...new Set(erreurs)].slice(0, 4).join(' | ')}` : '✅ aucune erreur de page');
  SRVS.forEach((s) => s.close()); SRV_BASE.close();
  process.exitCode = erreurs.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
