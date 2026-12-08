// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES CASES FIXES » (8 déc. — Julien : « quand je charge les onglets, quand les cases chargent elles changent
//  de taille et se déforment, elles ne sont pas fixes et ça me dérange »).
//
//    node scripts/bancs/cases-fixes.cjs [<dist>] [port]
//    ECRANS=journee,annonces,… · LARGEURS=390,1512 · CAPTURES=<dossier> (planche d'images par écran) · JSON=<fichier>
//    SEUIL_CLS=<x> (0.01) · SEUIL_PX=<n> (1) · DETAIL=1 (les sauts et les cases qui bougent, avec leur élément)
//
//  Vrai `dist/`, base INVENTÉE au volume de Julien (`_base-volume`, rien de réel), thème par défaut (sombre). Chaque
//  lecture de la base est TENUE 300 à 1 500 ms (une durée fixe par adresse, étalée : les blocs arrivent l'un après
//  l'autre, comme chez lui) ; les photos arrivent elles aussi en retard, à leur vraie taille (600 × 800).
//  Téléphone (390 × 844, tactile) puis ordinateur (1512 × 945). Un premier tour visite chaque écran (l'appareil de tous
//  les jours : les places mesurées, `vrm_place_*`, sont rangées) ; puis chaque écran est ouvert de page, seul, et on
//  regarde, dans la page, de la fin de l'écran de démarrage (la première image de l'app) jusqu'au calme :
//    C1 · CLS : la somme des décalages (`layout-shift`, hors geste) vus après la première image de l'app ;
//    C2 · cases : chaque case visible à la PREMIÈRE image où l'écran a du contenu (carte, tuile, rangée, groupe, héros,
//         section, image…) est relevée (place dans la page, largeur, hauteur visible) ; au calme, la même case, si elle
//         est encore là, ne doit pas avoir bougé ni changé de taille de plus de SEUIL_PX ;
//    C3 · aucune erreur JS.
//  Juge : C1 < SEUIL_CLS, C2 = 0, C3 = 0, par écran et par largeur. Il rapporte tout et sort en erreur (code 1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true });
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const ECRANS = String(process.env.ECRANS || 'journee,annonces,garage,achats,ventes,compta,messages,settings').split(',');
const SCENARIOS = String(process.env.SCENARIOS || 'froid,onglet,chaud').split(',');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const SEUIL_CLS = +(process.env.SEUIL_CLS || 0.01);
const SEUIL_PX = +(process.env.SEUIL_PX || 1);
const CAPTURES = process.env.CAPTURES ? path.resolve(process.env.CAPTURES) : '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Le délai d'une lecture : 300 à 1 500 ms, le même pour la même adresse (d'un passage à l'autre : pas de hasard) ──
const delaiDe = (u) => { let h = 2166136261; for (let i = 0; i < u.length; i++) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 300 + (h % 1201); };

// ── Une photo de 600 × 800 (PNG uni, fabriqué ici) ──
function png(w, h) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const ligne = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { ligne[1 + x * 3] = 120; ligne[2 + x * 3] = 128; ligne[3 + x * 3] = 140; }
  const brut = Buffer.concat(Array.from({ length: h }, () => ligne));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
const PHOTO = png(600, 800);

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': 'no-cache' }); return r.end(gz.get(p));
  }
  r.writeHead(200, { 'content-type': t, 'cache-control': 'no-cache' }); r.end(fs.readFileSync(p));
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(2); });

// ── Dans la page, avant tout script ──
function sonde() {
  const S = window.__cases = { shifts: [], t0: null, premiere: null, cases: null, vise: null };
  // (onglet) `__casesViser(id)` : la mesure repart au toucher de l'onglet ; la 1re image est celle où l'écran visé est posé
  window.__casesViser = (id) => { S.vise = id; S.t0 = null; S.cases = null; S.premiere = null; S.depuis = Math.round(performance.now()); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) S.shifts.push({ t: Math.round(e.startTime), v: e.value, src: (e.sources || []).slice(0, 3).map((s) => { const n = s.node; const el = n && (n.nodeType === 1 ? n : n.parentElement); if (!el) return '?'; const d = [...el.attributes].filter((a) => /^data-/.test(a.name)).slice(0, 1).map((a) => '[' + a.name + ']').join(''); return el.localName + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + d + ' ' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y) + ' h' + Math.round(s.previousRect.height) + '→' + Math.round(s.currentRect.height); }) }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const SEL = '.n-groupe,.n-tuile,.n-tuile-paire,.n-tuiles,.n-rangee,.n-heros,.n-carte,.n-faits,.n-fait,.n-graphe,.n-courbe,.n-vignette,.n-segmente,.n-recherche,.n-page-contenu > *,[data-fiche-ligne],section,article,img,h1,h2';
  const nom = (el) => { const d = [...el.attributes].filter((a) => /^data-/.test(a.name)).slice(0, 1).map((a) => '[' + a.name + ']').join(''); const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30); return el.localName + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + d + (txt ? ' « ' + txt + ' »' : ''); };
  const releve = () => {
    const main = document.querySelector('.vrm-main') || document.body; const m = new Map(); const H = innerHeight, W = innerWidth;
    for (const el of main.querySelectorAll(SEL)) {
      if (m.size > 500) break;
      if (el.closest('.vrm-attente-cache, [hidden], [data-ecran-cache], #vrm-demarrage, .n-feuille, [role="dialog"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
      m.set(el, [r.left, r.top + scrollY, r.width, Math.min(r.bottom, H) - Math.max(r.top, 0)]);
    }
    return m;
  };
  const tour = () => {
    try {
      if (S.t0 == null && window.__vrmDemarrage && !document.getElementById('vrm-demarrage')) {
        const ecr = [...document.querySelectorAll('[data-attente-ecran]')].find((x) => !x.closest('[hidden],[data-ecran-cache]') && x.getClientRects().length);
        if (!S.vise || (ecr && ecr.getAttribute('data-attente-ecran') === S.vise)) S.t0 = Math.round(performance.now());
      }
      if (S.t0 != null && S.cases == null) {
        const m = releve(); const main = document.querySelector('.vrm-main');
        // la première image où l'écran a du contenu (un texte visible hors briques d'attente)
        if (main && [...m.keys()].some((el) => /\S/.test(el.textContent || '') && !el.closest('.n-os,.vrm-sq-barre,.vrm-skeleton'))) { S.cases = m; S.premiere = Math.round(performance.now()); }
      }
    } catch (_) {}
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
  window.__casesBilan = (px) => {
    const apres = releve(); const bouges = [];
    if (S.cases) for (const [el, a] of S.cases) {
      if (!el.isConnected) continue; const b = apres.get(el); if (!b) continue;
      const d = b.map((v, i) => Math.round(v - a[i]));
      if (d.some((v) => Math.abs(v) > px)) {
        // un parent qui bouge entraîne ses enfants : on ne compte que le plus haut
        let p = el.parentElement, couvert = false;
        while (p) { const pa = S.cases.get(p), pb = apres.get(p); if (pa && pb && pb.some((v, i) => Math.abs(v - pa[i]) > px)) { couvert = true; break; } p = p.parentElement; }
        if (!couvert) bouges.push({ el: nom(el), dx: d[0], dy: d[1], dw: d[2], dh: d[3], y: Math.round(a[1]) });
      }
    }
    const t0 = S.t0 == null ? Infinity : (S.depuis != null ? S.depuis : S.t0 - 1);
    const vus = S.shifts.filter((s) => s.t >= t0);
    return { depuis: S.depuis, dbg: { d: window.__vrmDemarrage || null, el: !!document.getElementById('vrm-demarrage'), main: !!document.querySelector('.vrm-main') }, t0: S.t0, premiere: S.premiere, nCases: S.cases ? S.cases.size : 0, cls: Math.round(vus.reduce((a, s) => a + s.v, 0) * 10000) / 10000, sauts: vus.filter((s) => s.v > 0.0005).map((s) => ({ t: s.t, v: Math.round(s.v * 10000) / 10000, src: s.src })), bouges };
  };
}

async function preparer(ctx, suivi) {
  await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {} });
  await ctx.addInitScript(sonde);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const rq = r.request();
    if (rq.resourceType() === 'image') { await attendre(delaiDe(rq.url())); return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO }).catch(() => {}); }
    return r.abort();
  });
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') { await attendre(300); return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }).catch(() => {}); }
    suivi.en++; suivi.der = Date.now();
    try {
      const h = await rq.allHeaders();
      const rep = repondre(rq.url(), h.range, base);
      await attendre(delaiDe(rq.url() + '|' + (h.range || '')));
      await route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
    } finally { suivi.en--; suivi.der = Date.now(); }
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
}

// le calme : l'écran dit « prêt » (`data-attente`), aucune lecture en cours depuis 2,5 s, au moins 6 s après l'ouverture,
// 45 s au plus
const pretDe = (pg) => pg.evaluate(() => { if (document.getElementById('vrm-demarrage')) return false; const e = [...document.querySelectorAll('[data-attente-ecran]')].find((x) => !x.closest('[hidden],[data-ecran-cache]') && x.getClientRects().length); return !e || /pret|plafond/.test(e.getAttribute('data-attente') || ''); }).catch(() => false);
async function calme(suivi, t0, pg) {
  while (Date.now() - t0 < 45000) { await attendre(250); if (Date.now() - t0 > 6000 && suivi.en === 0 && Date.now() - suivi.der > 2500 && await pretDe(pg)) return; }
}

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const rapport = {}; const fautes = [];
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  console.log(`CASES FIXES — ${path.relative(process.cwd(), DIST) || DIST} · lectures tenues 300–1 500 ms · seuils CLS < ${SEUIL_CLS}, cases ≤ ${SEUIL_PX} px`);
  try {
    for (const L of LARGEURS) {
      const tel = L < 600;
      const suivi = { en: 0, der: 0 };
      const contexte = async () => { const ctx = await nav.newContext({ viewport: { width: L, height: tel ? 844 : 945 }, deviceScaleFactor: tel ? 2 : 1, isMobile: tel, hasTouch: tel, locale: 'fr-FR', colorScheme: 'dark', serviceWorkers: 'block' }); await preparer(ctx, suivi); return ctx; };
      // une mesure : `ouvrir(pg)` lance l'écran ; on attend le calme et on juge
      const mesurer = async (sc, id, ctx, pg, ouvrir) => {
        const erreurs = []; const surErr = (e) => erreurs.push(e.message.slice(0, 160)); pg.on('pageerror', surErr);
        const images = []; let cdp = null;
        if (CAPTURES) {
          cdp = await ctx.newCDPSession(pg);
          cdp.on('Page.screencastFrame', (f) => { images.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
          await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 50, maxWidth: L, maxHeight: 945, everyNthFrame: 1 });
        }
        const t0 = Date.now(); suivi.der = t0; const tNav = t0 / 1000;
        await ouvrir();
        await calme(suivi, t0, pg);
        const M = await pg.evaluate((px) => window.__casesBilan(px), SEUIL_PX).catch((e) => ({ erreur: String(e) }));
        if (cdp) await cdp.send('Page.stopScreencast').catch(() => {});
        pg.off('pageerror', surErr);
        const cle = `${sc}:${id}@${L}`; rapport[cle] = { ...M, erreurs };
        const f = [];
        if (M.erreur || M.t0 == null) f.push('écran jamais montré ' + JSON.stringify(M.dbg || M.erreur));
        if (M.cls >= SEUIL_CLS) f.push(`CLS ${M.cls}`);
        if (M.bouges && M.bouges.length) f.push(`${M.bouges.length} case(s) qui bougent`);
        if (erreurs.length) f.push(`${erreurs.length} erreur(s) JS`);
        console.log(`${f.length ? '  ❌' : '  ✅'} ${sc.padEnd(6)} ${id.padEnd(9)} ${String(L).padStart(4)} px · CLS ${String(M.cls).padEnd(6)} · ${(M.sauts || []).length} saut(s) · ${M.nCases} cases · ${(M.bouges || []).length} bougent · contenu à ${M.premiere != null ? M.premiere - (M.depuis || 0) : '—'} ms`);
        if (process.env.DETAIL || f.length) {
          for (const x of (M.sauts || []).slice(0, +(process.env.DETAIL_N || 6))) console.log(`       saut ${x.v} à ${x.t} ms ← ${x.src.join(' | ')}`);
          for (const x of (M.bouges || []).slice(0, +(process.env.DETAIL_N || 6))) console.log(`       case ${x.el} (y ${x.y}) · dx ${x.dx} dy ${x.dy} dw ${x.dw} dh ${x.dh}`);
          for (const e of erreurs.slice(0, 3)) console.log('       ✗ ' + e);
        }
        if (f.length) fautes.push(`${cle} : ${f.join(', ')}`);
        if (CAPTURES && images.length) {
          // la planche : une image toutes les 250 ms pendant 4 s depuis l'ouverture (ou le toucher), puis la dernière
          const cases = [];
          for (let t = 0; t <= 4000; t += 250) { let im = null; for (const x of images) if (x.t <= tNav + t / 1000) im = x; if (im) cases.push({ t, data: im.data }); }
          cases.push({ t: 'calme', data: images[images.length - 1].data });
          const w = tel ? 156 : 300, col = tel ? 9 : 5;
          const planche = await ctx.newPage(); await planche.setViewportSize({ width: (w + 4) * col, height: 900 });
          await planche.setContent(`<body style="margin:0;background:#111;font:11px sans-serif;color:#eee;display:grid;grid-template-columns:repeat(${col},${w}px);gap:4px">${cases.map((c) => `<div><img src="data:image/jpeg;base64,${c.data}" style="width:${w}px;display:block"><div>${typeof c.t === 'number' ? '+' + c.t + ' ms' : c.t}</div></div>`).join('')}</body>`);
          await attendre(200); await planche.screenshot({ path: path.join(CAPTURES, `planche-${sc}-${id}-${L}.png`), fullPage: true }); await planche.close();
        }
        if (cdp) await cdp.detach().catch(() => {});
      };
      // FROID : l'appareil neuf (rien de rangé), chaque écran ouvert de page
      if (SCENARIOS.includes('froid')) for (const id of ECRANS) {
        const ctx = await contexte(); const pg = await ctx.newPage();
        await mesurer('froid', id, ctx, pg, () => pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', timeout: 120000 }));
        await ctx.close();
      }
      const ctx = await contexte();
      // ONGLET : l'app ouverte sur Aujourd'hui, on passe d'un onglet à l'autre (le geste de Julien)
      { const pg = await ctx.newPage(); const t0 = Date.now();
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await calme(suivi, t0, pg);
        const suite = ECRANS.filter((x) => x !== 'journee').concat(ECRANS.includes('journee') ? ['journee'] : []);
        for (const id of suite) {
          if (!SCENARIOS.includes('onglet')) { const t1 = Date.now(); await pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + e })), id).catch(() => {}); await calme(suivi, t1, pg); continue; }
          await mesurer('onglet', id, ctx, pg, () => pg.evaluate((e) => { window.__casesViser(e); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + e })); }, id));
        }
        await pg.close(); }
      // CHAUD : l'appareil de tous les jours (places et copies rangées par le tour d'avant), chaque écran rouvert de page
      if (SCENARIOS.includes('chaud')) for (const id of ECRANS) {
        const pg = await ctx.newPage();
        await mesurer('chaud', id, ctx, pg, () => pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', timeout: 120000 }));
        await pg.close();
      }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rapport, null, 1));
  console.log('\nCLS (' + LARGEURS.join(' / ') + ' px) :');
  for (const sc of SCENARIOS) console.log('  ' + sc.padEnd(6) + ' ' + ECRANS.map((id) => `${id} ${LARGEURS.map((L) => (rapport[`${sc}:${id}@${L}`] || {}).cls ?? '—').join('/')}`).join(' · '));
  for (const f of fautes) console.log('  ✗ ' + f);
  console.log(fautes.length ? `❌ ${fautes.length} écran(s) dont les cases bougent au chargement` : '✅ chaque case garde sa taille du premier affichage au calme');
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
