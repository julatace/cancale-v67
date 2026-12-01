// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'APPARITION FLUIDE » (30 nov. — Julien, sur son iPhone : « ça bug encore, c'est pas fluide, les blocs
//  apparaissent bizarrement »). Récit : docs/passation/2026-11-30-apparition-fluide.md
//
//    node scripts/bancs/apparition-fluide.cjs <dist> [port]
//    SCENARIOS=froid,chaud,onglets,feuille · ECRANS=journee,ventes,annonces,achats,compta,messages · CPU=4 · DUREE=10000
//    PLANCHES=<dossier> PREFIXE=avant|apres (une planche par ouverture, une image toutes les 50 ms) · JSON=<fichier>
//    JUGE=clignote (ne juge que A2, A5, A6) · CONTRE=<JSON de main> (A2 + A5 ≤ main) · SEUIL_CLIGNOTEMENTS · SEUIL_FLOU (0) · LARGEUR=390|1512 (390 : iPhone tactile ; 1512 : ordinateur, souris) · THEME=sombre|clair (1er déc., style A)
//    SEUIL_CHAUD · SEUIL_RETOURS · SEUIL_RETOUR · SEUIL_FLASHS · SEUIL_APPARITIONS (par ouverture, facultatif) · NAV=chromium|webkit
//
//  ecran-immobile.cjs compte ce qui BOUGE (un bloc déjà là qui change de place). Ici on regarde ce qui APPARAÎT : on FILME
//  (vidéo de Playwright, extraite par ffmpeg à 20 images/s ; sans ffmpeg, la diffusion d'écran de Chromium rééchantillonnée
//  à 50 ms) et on compare les images successives, en niveaux de gris réduits (cases de 5 × 5 px). Aucune lecture du DOM :
//  le juge est ce que l'œil voit.
//    A1 · « apparitions » : après la PREMIÈRE PEINTURE UTILE (la première image qui montre l'écran — copie comprise), une
//         suite d'images qui changent (> 0,6 % des cases, la roue de 14 px de la copie n'y suffit pas) séparée de la
//         précédente par au moins une image immobile = UNE apparition. Un fondu de 150 ms = une ; des blocs qui
//         surgissent l'un après l'autre = autant d'apparitions. Au toucher d'un onglet ou d'une ligne : la réponse est la
//         première, on compte les suivantes ;
//    A2 · « flashs » : le FOND qui change d'un coup (luminance médiane de l'image qui saute de plus de 10 niveaux), ou une
//         image qui change beaucoup (> 20 %) puis revient presque à l'image d'avant dans les 200 ms ;
//    A3 · le temps jusqu'à la dernière apparition (l'écran est posé).
//  Base INVENTÉE (`_base-volume`), serveur simulé ; jamais la vraie base. Sombre (l'apparence par défaut), 390 × 844 @3,
//  tactile, processeur ×CPU, réseau lent. Juge : la somme des apparitions au chaud ≤ SEUIL_CHAUD, aux retours ≤ SEUIL_RETOURS
//  (et ≤ SEUIL_RETOUR chacun), les flashs ≤ SEUIL_FLASHS ; aucune erreur JS, chaque écran vu.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 600, achats: 300, annonces: 500 });
// (2e vidéo de Julien) UNE EXTENSION ANCIENNE vue il y a une minute sur un de ses navigateurs : la ligne « Extension ancienne
// 5.400.0 : installe la … » d'Aujourd'hui se décide APRÈS l'écran (sa lecture `ext_appareil_*` arrive tard) — le cas qui
// poussait tout l'écran vers le bas. Inventée, ici seulement (les autres bancs gardent leur base).
base.rows.push({ id: 'ext_appareil_banc_ordi', data: { ver: '5.400.0', atMs: Date.now() - 60000, appareil: { nav: 'Chrome', systeme: 'macOS' }, vus: {}, flux: {} } });
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const CPU = +(process.env.CPU || 4);
const RTT = 150, DEBIT = 9e6 / 8;
const SCENARIOS = String(process.env.SCENARIOS || 'froid,chaud,onglets,feuille').split(',').filter(Boolean);
const ECRANS = String(process.env.ECRANS || 'journee,ventes,annonces,achats,compta,messages').split(',').filter(Boolean);
const DUREE = +(process.env.DUREE || 10000);
const DUREE_GESTE = +(process.env.DUREE_GESTE || 3500);
const PLANCHES = process.env.PLANCHES || '';
const PREFIXE = process.env.PREFIXE || 'planche';
// Le juge (mesuré le 30 nov., même machine : voir la passation §3). Une ouverture seule varie d'une passe à l'autre (une
// photo qui arrive 50 ms plus tôt fait une apparition de plus ou de moins) : on juge des SOMMES, sur ce que le lot a réglé.
const SEUIL_CHAUD = +(process.env.SEUIL_CHAUD ?? 18);           // au chaud : la somme des 6 ouvertures (copie → écran vrai)
const SEUIL_RETOURS = +(process.env.SEUIL_RETOURS ?? 3);        // retours sur un onglet déjà vu : la somme (rien ne doit se rejouer)
const SEUIL_RETOUR = +(process.env.SEUIL_RETOUR ?? 2);          // … et chacun
const SEUIL_FLASHS = +(process.env.SEUIL_FLASHS ?? 1);          // flashs, toutes ouvertures
const SEUIL_APPARITIONS = process.env.SEUIL_APPARITIONS != null ? +process.env.SEUIL_APPARITIONS : Infinity;   // par ouverture : rapporté, jugé seulement si demandé
// (30 nov., copie fraîche) A4 « écran complet » : la première image à partir de laquelle TOUTES les suivantes ressemblent à
// l'écran posé (l'image de fin, à SEUIL_COMPLET près : les photos qui arrivent, une date qui change, pas un autre écran). Le
// logo, un squelette, un instantané d'une autre mise en page n'y sont pas. Juge : au chaud, Ma journée complète au plus
// SEUIL_COMPLET_CHAUD ms après la navigation (main : ~5 s, instantané puis écran vrai ; ou logo puis squelette jusqu'à 6,5 s),
// et complète au plus 500 ms après sa PREMIÈRE image (ce jalon-là ne dépend pas de la charge de la machine : sur une machine
// chargée, la première image elle-même recule — main : 2,7 à 5,5 s entre la première image et l'écran complet).
const SEUIL_COMPLET = +(process.env.SEUIL_COMPLET ?? 0.08);
const SEUIL_COMPLET_CHAUD = +(process.env.SEUIL_COMPLET_CHAUD ?? 2000);
const COMPLET_JUGES = String(process.env.COMPLET_JUGES || 'chaud-journee').split(',').filter(Boolean);
const NAV = process.env.NAV || 'chromium';
// (1er déc.) JUGE=clignote : ne juge que ce qui CLIGNOTE (A2 flashs, A5 clignotements, A6 flou ; plus les erreurs JS et
// « aucun écran vu ») — pas les temps (A3/A4) ni le nombre d'apparitions, qui dépendent de la charge de la machine.
const JUGE_CLIGNOTE = process.env.JUGE === 'clignote';
// (1er déc., style A) la largeur et l'apparence : le « clignotement » se juge aussi à l'ordinateur et en clair.
const LARGEUR = +(process.env.LARGEUR || 390), BUREAU = LARGEUR >= 760;
const HAUTEUR = BUREAU ? 950 : 844;
const CLAIR = /^(clair|light)$/i.test(process.env.THEME || '');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const TMP = fs.mkdtempSync(path.join(process.env.BANC_TMP || os.tmpdir(), 'apparition-'));
const FFMPEG = (() => { if (process.env.SANS_FFMPEG) return null; for (const c of ['ffmpeg', '/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg']) { try { if (spawnSync(c, ['-version']).status === 0) return c; } catch (_) {} } return null; })();
// Les cases de l'analyse : 78 × 169 (5 × 5 px de l'écran de 390 × 844).
const LW = Math.round(LARGEUR / 5), LH = Math.round(HAUTEUR / 5), PAS = 50;   // 390 × 844 ⇒ 78 × 169 (inchangé)
const SEUIL_CASE = 14, SEUIL_CHANGE = 0.006, SEUIL_GRAND = 0.20;
const SEUIL_CLIGNOTE = +(process.env.SEUIL_CLIGNOTE ?? 0.01);   // A5 : la part de l'écran qui clignote (1 % = une rangée)
// (1er déc.) A6 · « flou » : un `backdrop-filter` VISIBLE sur l'écran ouvert (barre de titre, barre d'onglets, rangée collée,
// plaque, fenêtre) — le verre fumé se recalcule à chaque image sous laquelle le contenu change (coûteux sur iPhone ; c'est lui
// qui clignotait). Jugé : au plus SEUIL_FLOU (0).
const SEUIL_FLOU = +(process.env.SEUIL_FLOU ?? 0);
const flous = (pg) => pg.evaluate(() => {
  const out = [];
  const voir = (el, pseudo) => { const cs = getComputedStyle(el, pseudo); const f = cs.backdropFilter || cs.webkitBackdropFilter || 'none';
    if (!f || f === 'none') return; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || +cs.opacity === 0) return;
    if (r.bottom < 0 || r.top > innerHeight) return;
    out.push(`${el.tagName.toLowerCase()}${el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : ''}${pseudo || ''}`); };
  for (const el of document.querySelectorAll('body *')) { voir(el); voir(el, '::before'); voir(el, '::after'); }
  return [...new Set(out)];
}).catch(() => []);
const SEUIL_CLIGNOTEMENTS = process.env.SEUIL_CLIGNOTEMENTS != null ? +process.env.SEUIL_CLIGNOTEMENTS : Infinity;   // A5 jugé si demandé (comparé à main)

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  const cache = /^\/assets\//.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (/javascript|css|html|json|svg/.test(t)) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': cache }); return r.end(gz.get(p));
  }
  r.writeHead(200, { 'content-type': t, 'cache-control': cache }); r.end(fs.readFileSync(p));
}).listen(PORT);

async function preparer(ctx) {
  const photosServies = new Set();   // le « cache » de CE contexte (un contexte neuf = un appareil neuf)
  await ctx.addInitScript((clair) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} }, CLAIR);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  // Les PHOTOS de Vinted : des dessins inventés (une couleur par annonce), servis après 250 à 700 ms comme un CDN —
  // une vignette qui arrive, puis qui doit RESTER au retour sur l'onglet.
  await ctx.route(/^https:\/\/images\d*\.vinted\.net\//i, async (r) => {
    const u = r.request().url(); let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    // Une route Playwright court-circuite le cache HTTP du navigateur : une photo déjà servie l'est tout de suite (comme le cache).
    if (!photosServies.has(u)) { photosServies.add(u); await attendre(250 + (h % 450)); }
    const t = h % 360, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${t},28%,72%)"/><path d="M40 270 Q120 170 230 180 Q300 120 360 210 L365 280 Q200 300 40 290Z" fill="hsl(${(t + 150) % 360},45%,32%)"/><rect x="40" y="285" width="325" height="22" rx="8" fill="#f2f0ea"/></svg>`;
    return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*' }, body: svg }).catch(() => {});
  });
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') { await attendre(RTT); return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }).catch(() => {}); }
    const h = await rq.allHeaders();
    const rep = repondre(rq.url(), h.range, base);
    const body = JSON.stringify(rep.body);
    await attendre(RTT + Math.round(body.length / DEBIT * 1000));
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body }).catch(() => {});
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }).catch(() => {}); });
}

const iphone = BUREAU
  ? { viewport: { width: LARGEUR, height: HAUTEUR }, screen: { width: LARGEUR, height: HAUTEUR }, deviceScaleFactor: 2, isMobile: false, hasTouch: false, locale: 'fr-FR', colorScheme: CLAIR ? 'light' : 'dark' }
  : { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: NAV !== 'firefox', hasTouch: true, locale: 'fr-FR', colorScheme: CLAIR ? 'light' : 'dark',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' };

let nav = null;
async function contexte(video) {
  const opts = { ...iphone, serviceWorkers: 'allow' };
  if (NAV === 'webkit') delete opts.isMobile;
  if (video && FFMPEG) opts.recordVideo = { dir: path.join(TMP, 'v' + Date.now()), size: { width: LARGEUR, height: HAUTEUR } };
  const ctx = await nav.newContext(opts);
  await preparer(ctx);
  return ctx;
}

// ── Le film d'une page : vidéo (ffmpeg) ou diffusion d'écran (Chromium) ──
async function filmer(ctx) {
  const pg = await ctx.newPage();
  const t0 = Date.now();
  const f = { pg, t0, cdp: null, ecran: [] };
  if (NAV === 'chromium') {
    f.cdp = await ctx.newCDPSession(pg);
    if (CPU > 1) await f.cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    if (!FFMPEG) {
      f.cdp.on('Page.screencastFrame', (x) => { f.ecran.push({ t: x.metadata.timestamp * 1000 - t0, data: x.data }); f.cdp.send('Page.screencastFrameAck', { sessionId: x.sessionId }).catch(() => {}); });
      await f.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 50, maxWidth: LARGEUR, maxHeight: HAUTEUR, everyNthFrame: 1 });
    }
  }
  return f;
}
// Rend [{ t (ms depuis la création de la page), gris: Uint8Array(LW*LH), jpeg: base64 }] toutes les 50 ms.
async function images(f) {
  const { pg } = f;
  if (FFMPEG && pg.video()) {
    const v = pg.video(); await pg.close(); const fichier = await v.path();
    const r = spawnSync(FFMPEG, ['-v', 'error', '-i', fichier, '-vf', `fps=${1000 / PAS},scale=${LW}:${LH}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
    const g = r.stdout || Buffer.alloc(0); const n = Math.floor(g.length / (LW * LH));
    let jpegs = [];
    if (PLANCHES) {
      const dj = path.join(TMP, 'j' + Date.now()); fs.mkdirSync(dj);
      spawnSync(FFMPEG, ['-v', 'error', '-i', fichier, '-vf', `fps=${1000 / PAS},scale=200:-1`, '-q:v', '6', path.join(dj, '%05d.jpg')]);
      jpegs = fs.readdirSync(dj).sort().map((x) => fs.readFileSync(path.join(dj, x)).toString('base64'));
      fs.rmSync(dj, { recursive: true, force: true });
    }
    fs.rmSync(fichier, { force: true });
    const out = [];
    for (let i = 0; i < n; i++) out.push({ t: i * PAS, gris: g.subarray(i * LW * LH, (i + 1) * LW * LH), jpeg: jpegs[i] || null });
    return out;
  }
  // Sans ffmpeg : les images de la diffusion, décodées dans une page (canvas), rééchantillonnées à 50 ms.
  if (f.cdp) await f.cdp.send('Page.stopScreencast').catch(() => {});
  await pg.close();
  const src = f.ecran; if (!src.length) return [];
  const fin = src[src.length - 1].t + 500, choix = [];
  for (let t = 0; t <= fin; t += PAS) { let im = null; for (const x of src) if (x.t <= t) im = x; if (im) choix.push({ t, data: im.data }); }
  const dec = await f.decodeur();
  const gris = await dec.evaluate(async ({ L, W, H }) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    const out = [];
    for (const d of L) { const im = new Image(); im.src = 'data:image/jpeg;base64,' + d; await im.decode(); x.drawImage(im, 0, 0, W, H); const p = x.getImageData(0, 0, W, H).data; const g = []; for (let i = 0; i < p.length; i += 4) g.push(Math.round(0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2])); out.push(g); }
    return out;
  }, { L: choix.map((c) => c.data), W: LW, H: LH });
  return choix.map((c, i) => ({ t: c.t, gris: Uint8Array.from(gris[i]), jpeg: c.data }));
}

// ── L'analyse ──
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > SEUIL_CASE) n++; return n / a.length; };
const mediane = (a) => { const h = new Array(256).fill(0); for (const v of a) h[v]++; let s = 0; for (let i = 0; i < 256; i++) { s += h[i]; if (s >= a.length / 2) return i; } return 0; };
// La première image qui MONTRE un écran : le contenu (cases qui s'écartent du fond) couvre plus de 6 % de l'image.
const contenu = (g) => { const m = mediane(g); let n = 0; for (const v of g) if (Math.abs(v - m) > 10) n++; return n / g.length; };
function analyser(imgs, { debut = 0, fin = Infinity, geste = false } = {}) {
  const L = imgs.filter((x) => x.t >= debut - PAS && x.t <= fin);
  const R = { apparitions: [], flashs: [], premiere: null, derniere: null, images: L.length };
  if (L.length < 3) return R;
  let i0 = 0;
  // (les premières images de la vidéo, avant la page — le gris ou le noir uni de Playwright, hors des gris du thème sombre — ne comptent pas)
  //  (en clair : le gris de Playwright avant la page ; une page vide, blanche ou non, n'a pas de contenu)
  const avantPage = (g) => { const m = mediane(g); return (CLAIR ? (m >= 100 && m < 200) : (m >= 100 || m < 24)) || contenu(g) < 0.06; };
  if (!geste) { while (i0 < L.length && avantPage(L[i0].gris)) i0++; if (i0 >= L.length) return R; R.premiere = L[i0].t; }
  const d = []; for (let i = 1; i < L.length; i++) d.push(diff(L[i - 1].gris, L[i].gris));
  // Les suites d'images qui changent, séparées par au moins une image immobile.
  const suites = []; let cur = null;
  for (let i = Math.max(1, i0 + 1); i < L.length; i++) {
    const v = d[i - 1];
    if (v >= SEUIL_CHANGE) { if (!cur) { cur = { de: L[i].t, a: L[i].t, max: v }; suites.push(cur); } else { cur.a = L[i].t; cur.max = Math.max(cur.max, v); } }
    else cur = null;
  }
  // Au toucher : la première suite est la réponse au geste (elle-même n'est pas comptée).
  if (geste && suites.length) { R.premiere = suites[0].de; suites.shift(); }
  R.apparitions = suites.map((s) => ({ t: s.de, duree: s.a - s.de + PAS, part: +(s.max * 100).toFixed(1) }));
  R.derniere = suites.length ? suites[suites.length - 1].a : R.premiere;
  if (!geste) {
    const fin = L[L.length - 1].gris; let k = L.length - 1;
    while (k > i0 && diff(L[k - 1].gris, fin) < SEUIL_COMPLET) k--;
    R.complet = L[k].t - debut;   // depuis la navigation
    R.completApres = L[k].t - R.premiere;   // depuis la première image : 0 = l'écran est COMPLET dès qu'il paraît (indépendant de la charge)
  }
  // Flashs : le fond qui saute, ou un grand changement qui revient.
  const debutFlash = geste ? 1 : Math.max(1, i0);
  for (let i = debutFlash; i < L.length; i++) {
    if (geste && R.premiere != null && L[i].t <= R.premiere) continue;   // la réponse au geste (un écran remplace l'autre) n'est pas un flash
    const m0 = mediane(L[i - 1].gris), m1 = mediane(L[i].gris);
    if (contenu(L[i - 1].gris) >= 0.02 && Math.abs(m1 - m0) > 10) { R.flashs.push({ t: L[i].t, quoi: `fond ${m0}→${m1}` }); continue; }
    const v = d[i - 1];
    if (v > SEUIL_GRAND) for (let k = 1; k <= 4 && i + k < L.length; k++) { const r = diff(L[i - 1].gris, L[i + k].gris); if (r < v * 0.4) { R.flashs.push({ t: L[i].t, quoi: `${(v * 100).toFixed(0)} % puis retour (${k * PAS} ms)` }); break; } }
  }
  // (1er déc., style A — « rien qui clignote ») A5 · « clignotements » : un MORCEAU de l'écran (≥ SEUIL_CLIGNOTE des cases,
  // une barre, une carte) qui change puis revient à l'image d'avant en ≤ 150 ms — ce que l'œil voit clignoter, même petit (A2
  // ne voit qu'un changement de plus de 20 % de l'image). Rapporté et jugé à part (SEUIL_CLIGNOTEMENTS).
  R.clignotements = [];
  for (let i = Math.max(1, debutFlash); i + 1 < L.length; i++) {
    if (geste && R.premiere != null && L[i].t <= R.premiere) continue;
    const v = d[i - 1]; if (v < SEUIL_CLIGNOTE) continue;
    for (let k = 1; k <= 3 && i + k < L.length; k++) { const r = diff(L[i - 1].gris, L[i + k].gris); if (r < v * 0.25) { R.clignotements.push({ t: L[i].t, quoi: `${(v * 100).toFixed(1)} % puis retour (${k * PAS} ms)` }); i += k; break; } }
  }
  return R;
}

// La planche : les images de l'ouverture, une toutes les 50 ms, SANS les répétitions (une image identique à la précédente
// gardée n'est pas redessinée : « ×n » dit combien de temps elle est restée). Encadré jaune : une apparition ; rouge : un flash.
async function planche(nom, imgs, debut, fin, R) {
  if (!PLANCHES) return;
  fs.mkdirSync(PLANCHES, { recursive: true });
  const de = (R.premiere != null ? Math.max(debut, R.premiere - 300) : debut), a = Math.min(fin, (R.derniere != null ? R.derniere : fin) + 600);
  const L = [];
  for (const c of imgs) {
    if (!c.jpeg || c.t < de || c.t > a) continue;
    const der = L[L.length - 1];
    if (der && diff(der.gris, c.gris) < SEUIL_CHANGE) { der.n++; continue; }
    L.push({ ...c, n: 1 });
  }
  const marque = new Set(R.apparitions.map((x) => x.t)), flash = new Set([...R.flashs, ...(R.clignotements || [])].map((x) => x.t));
  const p = await nav.newPage({ viewport: { width: 1250, height: 900 } });
  await p.setContent(`<body style="margin:0;background:#111;font:11px sans-serif;color:#ddd"><div style="padding:4px 6px;font-size:13px">${nom} · ${R.apparitions.length} apparition(s) · ${R.flashs.length} flash(s) · première ${R.premiere != null ? R.premiere - debut : '—'} ms · posé à ${R.derniere != null ? R.derniere - debut : '—'} ms (depuis le geste / la navigation)</div><div style="display:grid;grid-template-columns:repeat(6,200px);gap:6px">${L.map((c) => `<div style="outline:${flash.has(c.t) ? '3px solid #e33' : marque.has(c.t) ? '3px solid #fc3' : 'none'}"><img src="data:image/jpeg;base64,${c.jpeg}" style="width:200px;display:block"><div>${c.t - debut} ms${c.n > 1 ? ' ×' + c.n : ''}${marque.has(c.t) ? ' ● apparition' : ''}${flash.has(c.t) ? ' FLASH' : ''}</div></div>`).slice(0, 60).join('')}</div></body>`);
  await attendre(200);
  await p.screenshot({ path: path.join(PLANCHES, `${PREFIXE}-${nom}.png`), fullPage: true });
  await p.close();
}

const rapport = {}; const fautes = [];
const flousVus = {}, nonVus = [];
function noterFlou(nom, liste) { if (liste && liste.length) { flousVus[nom] = liste; console.log(`  ${nom.padEnd(26)} flou (A6) : ${liste.slice(0, 6).join(' · ')}`); } }
function noter(nom, R, erreurs = []) {
  rapport[nom] = { complet: R.complet != null ? R.complet : null, apparitions: R.apparitions.length, flashs: R.flashs.length, clignotements: (R.clignotements || []).length, clignotementsDetail: (R.clignotements || []).slice(0, 6), premiere: R.premiere, derniere: R.derniere, detail: R.apparitions.slice(0, 12), flashsDetail: R.flashs.slice(0, 6), erreurs };
  console.log(`  ${nom.padEnd(26)} première ${String(R.premiere ?? '—').padStart(5)} ms${R.complet != null ? ' · complet ' + String(R.complet).padStart(5) + ' ms' : ''} · ${R.apparitions.length} apparition(s) · ${R.flashs.length} flash(s) · posé ${R.derniere ?? '—'} ms`
    + (R.apparitions.length ? '\n      ' + R.apparitions.slice(0, 10).map((a) => `${a.t}+${a.duree}ms(${a.part}%)`).join(' ') : '')
    + (R.flashs.length ? '\n      flashs : ' + R.flashs.slice(0, 5).map((f) => `${f.t} ms ${f.quoi}`).join(' · ') : '')
    + ((R.clignotements || []).length ? '\n      clignotements : ' + R.clignotements.slice(0, 5).map((f) => `${f.t} ms ${f.quoi}`).join(' · ') : ''));
  if (R.premiere == null) { if (JUGE_CLIGNOTE) nonVus.push(nom); else fautes.push(`${nom} : aucun écran vu`); }
  if (!JUGE_CLIGNOTE && COMPLET_JUGES.includes(nom) && !(R.completApres != null && R.completApres <= 500)) fautes.push(`${nom} : l'écran n'est complet que ${R.completApres ?? '—'} ms après sa première image (> 500) — un logo, un squelette ou une autre mise en page d'abord`);
  if (!JUGE_CLIGNOTE && COMPLET_JUGES.includes(nom) && !(R.complet != null && R.complet <= SEUIL_COMPLET_CHAUD)) fautes.push(`${nom} : écran complet à ${R.complet ?? '—'} ms (> ${SEUIL_COMPLET_CHAUD}) — au chaud, les valeurs de la dernière fois se montrent tout de suite`);
  if (!JUGE_CLIGNOTE && R.apparitions.length > SEUIL_APPARITIONS) fautes.push(`${nom} : ${R.apparitions.length} apparitions (> ${SEUIL_APPARITIONS})`);
  if (!JUGE_CLIGNOTE && /^onglet-retour-/.test(nom) && R.apparitions.length > SEUIL_RETOUR) fautes.push(`${nom} : ${R.apparitions.length} apparitions au RETOUR (> ${SEUIL_RETOUR}) — un onglet déjà vu doit revenir tel quel`);
  for (const e of erreurs.slice(0, 2)) fautes.push(`${nom} : erreur JS ${e}`);
}
const surveiller = (pg) => { const e = []; pg.on('pageerror', (x) => e.push(x.message.slice(0, 140))); return e; };
const aller = (pg, id) => pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: e })), id).catch(() => {});
const pret = (pg, id, ms = 90000) => pg.waitForSelector(`[data-attente-ecran="${id}"][data-attente="pret"], [data-attente-ecran="${id}"][data-attente="plafond"]`, { timeout: ms }).catch(() => {});
// Aller sur un écran comme lui : l'onglet du bas s'il y est, sinon l'événement de la coque (Menu → écran).
async function toucherOnglet(pg, id) {
  const cle = { annonces: 'paires' }[id] || id;
  const b = await pg.$(`[data-n-onglet="${cle}"]`);
  if (b && await b.isVisible().catch(() => false)) { await (BUREAU ? b.click() : b.tap()).catch(() => b.click().catch(() => {})); return 'onglet'; }
  await aller(pg, id); return 'aller';
}

async function prechauffer(ctx) {
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pret(pg, 'journee');
  for (const id of ECRANS) {
    await aller(pg, id); await attendre(6000);
    // (2e vidéo de Julien) Achats quitté DÉFILÉ lors d'une séance d'avant : sa position est rangée sur l'appareil. Dans une
    // page neuve, le 1er passage par la barre sur Achats ne doit pas la reprendre au moment où son contenu arrive (le saut).
    if (id === 'achats') { await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 900; }).catch(() => {}); await attendre(1500); }
  }
  await attendre(3000); await pg.close();
}

(async () => {
  nav = await pw[NAV].launch(NAV === 'chromium' ? { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] } : {});
  const decodeurPage = FFMPEG ? null : await nav.newPage();
  console.log(`${BUREAU ? `ordinateur ${LARGEUR} × ${HAUTEUR} @2 · souris` : 'iPhone 390 × 844 @3 · tactile'} · ${CLAIR ? 'clair' : 'sombre'} · ${NAV}${NAV === 'chromium' ? ' CPU ×' + CPU : ''} · ${FFMPEG ? 'vidéo + ffmpeg' : 'diffusion d\'écran'} à ${PAS} ms · ${path.relative(process.cwd(), DIST) || DIST}`);
  const ouvrir = async (ctx, id, nom) => {
    const f = await filmer(ctx); f.decodeur = async () => decodeurPage;
    const err = surveiller(f.pg);
    const tNav = Date.now() - f.t0;
    await f.pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'commit', timeout: 120000 }).catch(() => {});
    await attendre(DUREE);
    noterFlou(nom, await flous(f.pg));
    const imgs = await images(f);
    const R = analyser(imgs, { debut: tNav });
    noter(nom, R, err);
    await planche(nom, imgs, tNav, tNav + DUREE, R);
  };
  try {
    if (SCENARIOS.includes('froid')) {
      console.log('— à froid (première visite : ni service worker, ni copie)');
      for (const id of ECRANS) { const ctx = await contexte(true); await ouvrir(ctx, id, `froid-${id}`); await ctx.close(); }
    }
    const besoinChaud = SCENARIOS.some((s) => s === 'chaud' || s === 'onglets' || s === 'feuille');
    if (besoinChaud) {
      const ctx = await contexte(true);
      await prechauffer(ctx);
      if (SCENARIOS.includes('chaud')) {
        console.log('— au chaud (service worker et copies d\'écran)');
        for (const id of ECRANS) await ouvrir(ctx, id, `chaud-${id}`);
      }
      if (SCENARIOS.includes('onglets')) {
        console.log('— changement d\'onglet (même page ; 1er passage puis retour sur un écran déjà vu)');
        const f = await filmer(ctx); f.decodeur = async () => decodeurPage; const err = surveiller(f.pg);
        await f.pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await pret(f.pg, 'journee'); await attendre(7000);
        const gestes = [];
        const suite = ECRANS.filter((e) => e !== 'journee');
        // Achats est quitté DÉFILÉ (900 px) : au retour par la barre, il revient à SA place tout de suite, ou en haut — jamais un
        // saut quand son contenu arrive (2e vidéo de Julien). Les autres sont quittés en haut.
        const ordre = [...suite, 'journee', suite[0], suite.includes('annonces') ? 'annonces' : null, suite.includes('achats') ? 'achats' : null].filter(Boolean);
        for (const id of ordre) {
          const t = Date.now() - f.t0; const par = await toucherOnglet(f.pg, id);
          gestes.push({ id, t, par, vu: gestes.some((g) => g.id === id) || id === 'journee' });
          await attendre(DUREE_GESTE + (gestes[gestes.length - 1].vu ? 0 : 2500));
          noterFlou(`onglet-${gestes[gestes.length - 1].vu ? 'retour-' : ''}${id}`, await flous(f.pg));
          if (id === 'achats' && !gestes[gestes.length - 1].vu) { gestes[gestes.length - 1].coupe = Date.now() - f.t0 - PAS; await f.pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 900; }).catch(() => {}); await attendre(600); }
        }
        const imgs = await images(f);
        gestes.forEach((g, i) => {
          const fin = g.coupe || (i + 1 < gestes.length ? gestes[i + 1].t - PAS : g.t + DUREE_GESTE);
          const nom = `onglet-${g.vu ? 'retour-' : ''}${g.id}`;
          const R = analyser(imgs, { debut: g.t, fin, geste: true }); noter(nom, R, i === 0 ? err : []);
          g.R = R; g.fin = fin; g.nom = nom;
        });
        for (const g of gestes) await planche(g.nom, imgs, g.t, g.fin, g.R);
      }
      if (SCENARIOS.includes('feuille')) {
        console.log('— ouverture d\'une feuille (fiche d\'un article)');
        for (const id of ['annonces', 'ventes']) {
          const f = await filmer(ctx); f.decodeur = async () => decodeurPage; const err = surveiller(f.pg);
          await f.pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
          await pret(f.pg, id); await attendre(6000);
          const ligne = await f.pg.$('.vrm-main [data-attente="pret"] [data-eg-article], .vrm-main [data-attente="pret"] [data-vn-rang], .vrm-main [data-attente="pret"] [data-fiche-ligne]');
          const t = Date.now() - f.t0;
          if (ligne) await (BUREAU ? ligne.click() : ligne.tap()).catch(() => ligne.click().catch(() => {}));
          await attendre(DUREE_GESTE);
          noterFlou(`feuille-${id}`, await flous(f.pg));
          const imgs = await images(f);
          const R = analyser(imgs, { debut: t, fin: t + DUREE_GESTE, geste: true });
          if (!ligne) R.premiere = null;
          noter(`feuille-${id}`, R, err);
          await planche(`feuille-${id}`, imgs, t, t + DUREE_GESTE, R);
        }
      }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ ...rapport, _flous: flousVus }, null, 1));
  const tot = Object.values(rapport).reduce((s, r) => s + r.apparitions, 0), fl = Object.values(rapport).reduce((s, r) => s + r.flashs, 0);
  console.log(`\nTotal : ${tot} apparition(s) et ${fl} flash(s) sur ${Object.keys(rapport).length} ouvertures`);
  const cl = Object.values(rapport).reduce((s, r) => s + (r.clignotements || 0), 0);
  console.log(`Clignotements (A5) : ${cl}`);
  // CONTRE=<JSON d'un passage de origin/main, même largeur, même apparence> : A2 + A5 jugés « pas plus que main » (la machine
  // et la base font les mêmes transitions des deux côtés ; un seuil absolu jugerait la charge du moment).
  const ref = process.env.CONTRE ? (() => { try { const j = JSON.parse(fs.readFileSync(process.env.CONTRE, 'utf8')); return Object.entries(j).filter(([k]) => !k.startsWith('_')).reduce((t, [, r]) => t + (r.flashs || 0) + (r.clignotements || 0), 0); } catch (_) { return null; } })() : null;
  if (ref != null) { console.log(`Flashs + clignotements : ${fl + cl} (main : ${ref})`); if (fl + cl > ref) fautes.push(`${fl + cl} flash(s) + clignotement(s) (> ${ref} sur main)`); }
  else if (fl > SEUIL_FLASHS) fautes.push(`${fl} flash(s) au total (> ${SEUIL_FLASHS})`);
  if (nonVus.length) console.log(`Non mesurées (aucune image d'écran dans la fenêtre : la charge de la machine) : ${nonVus.join(', ')}`);
  if (nonVus.length * 4 > Object.keys(rapport).length) fautes.push(`${nonVus.length} ouvertures sur ${Object.keys(rapport).length} non mesurées : trop peu vu pour juger`);
  const nFlou = Object.keys(flousVus).length;
  console.log(`Flou d'arrière-plan (A6) : ${nFlou} ouverture(s) sur ${Object.keys(rapport).length}${nFlou ? ' — ' + [...new Set(Object.values(flousVus).flat())].slice(0, 8).join(' · ') : ''}`);
  if (nFlou > SEUIL_FLOU) fautes.push(`${nFlou} ouverture(s) avec un flou d'arrière-plan visible (> ${SEUIL_FLOU}) : ${[...new Set(Object.values(flousVus).flat())].slice(0, 4).join(' · ')}`);
  if (ref == null && cl > SEUIL_CLIGNOTEMENTS) fautes.push(`${cl} clignotement(s) au total (> ${SEUIL_CLIGNOTEMENTS})`);
  const somme = (re) => Object.entries(rapport).filter(([k]) => re.test(k)).reduce((t, [, r]) => t + r.apparitions, 0);
  const chaud = somme(/^chaud-/), retours = somme(/^onglet-retour-/);
  console.log(`Au chaud : ${chaud} apparition(s) (seuil ${SEUIL_CHAUD}) · retours : ${retours} (seuil ${SEUIL_RETOURS})`);
  if (!JUGE_CLIGNOTE && SCENARIOS.includes('chaud') && chaud > SEUIL_CHAUD) fautes.push(`au chaud : ${chaud} apparitions (> ${SEUIL_CHAUD})`);
  if (!JUGE_CLIGNOTE && SCENARIOS.includes('onglets') && retours > SEUIL_RETOURS) fautes.push(`retours sur un onglet déjà vu : ${retours} apparitions (> ${SEUIL_RETOURS})`);
  for (const f of fautes) console.log('  ✗ ' + f);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} process.exit(2); });
