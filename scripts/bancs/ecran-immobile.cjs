// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN IMMOBILE » (30 nov. — Julien, sur son iPhone : « Tout prend trop de temps à charger et ça vibre de
//  partout c'est pas ouf », « ça fait pas qualité »). Récit : docs/passation/2026-11-30-bugs-iphone.md
//
//    node scripts/bancs/ecran-immobile.cjs <dist> [port]
//    CPU=4 · ECRANS=journee,paires,… · DUREE=15000 · MESURER=achats (tous visités, un seul mesuré) · FILM=<dossier> (planche d'images 0–15 s par écran) · JSON=<fichier>
//    SEUIL_BOUGES=<n> (défaut 0) · SEUIL_CLS=<x> (défaut 0.05)
//
//  COMME UN IPHONE (le même réglage que toucher-juste.cjs) : Chromium 390 × 844 @3, tactile, processeur ×4, réseau lent,
//  service worker et copies d'écran actifs (une première visite de chaque écran les fabrique), base INVENTÉE au volume de
//  Julien (`_base-volume`). Personne ne touche ni ne défile : tout ce qui bouge bouge TOUT SEUL.
//
//  Pour chaque écran, ouvert à froid de page (au chaud du service worker), pendant DUREE ms, mesuré dans la page :
//    I1 · « bouges » : un bloc visible (texte, bouton, rangée, image, carte) déjà affiché qui CHANGE DE PLACE ou DE TAILLE
//         (> 2 px) sans que personne n'ait défilé — compté après la PREMIÈRE apparition de l'écran (copie comprise) ;
//    I2 · CLS (layout-shift, la mesure de Chrome), hors entrées nées d'un geste ;
//    I3 · squelettes qui CLIGNOTENT : une brique d'attente (.n-os, .vrm-sq-barre, .vrm-skeleton) qui apparaît APRÈS que
//         du contenu a été montré (le contenu a cédé la place à un chargement) ;
//    I4 · le premier contenu montré, le moment où l'écran vrai prend la place de la copie, le DERNIER mouvement.
//  Juge : I1 ≤ SEUIL_BOUGES par écran, I2 ≤ SEUIL_CLS, I3 = 0. Il rapporte tout (les 12 pires bouges, avec leur élément) et
//  sort en erreur (code 1) si une règle tombe.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 600, achats: 300, annonces: 500 });
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const CPU = +(process.env.CPU || 4);
const RTT = 150, DEBIT = 9e6 / 8;
// (1er janv. 2027) `garage` = le Stock : `?tab=stock` n'existe pas, le banc mesurait Aujourd'hui une seconde fois sous ce nom.
const ECRANS = String(process.env.ECRANS || 'journee,paires,ventes,achats,compta,colis,messages,garage').split(',');
const DUREE = +(process.env.DUREE || 15000);
const FILM = process.env.FILM || '';
const SEUIL_BOUGES = +(process.env.SEUIL_BOUGES || 0);
const SEUIL_CLS = +(process.env.SEUIL_CLS || 0.05);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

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

// ── Dans la page, avant tout script : le relevé de ce qui bouge ──
function sondes() {
  const M = { t0: performance.now(), shifts: [], bouges: [], clignotes: [], premierContenu: null, copieVue: null, copiePartie: null, dernierBouge: null, echantillons: 0, textes: 0 };
  window.__vrmImmobile = M;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) M.shifts.push({ t: Math.round(e.startTime), v: e.value, src: (e.sources || []).slice(0, 2).map((s) => { const n = s.node; return n && n.nodeType === 1 ? n.localName + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/)[0] : '') : n ? '#texte' : '?'; }).join(' ') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const SEL = 'h1,h2,h3,p,button,a[href],[role="button"],[role="tab"],li,img,[data-fiche-ligne],.n-rangee,.n-groupe,.n-tuile,section,article,details,summary';
  const BRIQUES = '.n-os, .vrm-sq-barre, .vrm-skeleton, .vrm-boot-sq i';   // (1er janv.) `.vrm-boot-sq i` : les briques de la forme de démarrage, gardée par l'écran vrai — une rangée grise reste une brique, avant comme après
  const nom = (el) => {
    const d = [...el.attributes].filter((a) => /^data-/.test(a.name)).slice(0, 1).map((a) => a.name).join('');
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    return el.localName + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '') + (d ? '[' + d + ']' : '') + (txt ? ' « ' + txt + ' »' : '');
  };
  let prec = new Map();
  let contenuMontre = false;
  let briquesAvant = 0;
  const H = () => innerHeight, W = () => innerWidth;
  const dansCopie = (el) => !!el.closest('[data-copie-ecran], #vrm-apercu');
  const echantillon = () => {
    const t = Math.round(performance.now() - M.t0);
    M.echantillons++;
    const sy = scrollY;
    const main = document.querySelector('.vrm-main') || document.body;
    const vu = new Map();
    let n = 0;
    for (const el of main.querySelectorAll(SEL)) {
      if (n > 600) break;
      if (el.closest('.vrm-attente-cache, [hidden]')) continue;
      // l'écran de démarrage (logo, barre) n'est pas l'écran : seule la copie qu'il porte (#vrm-apercu) l'est
      if (el.closest('#vrm-demarrage, .vrm-demarrage') && !el.closest('#vrm-apercu')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= H() || r.right <= 0 || r.left >= W()) continue;
      n++;
      // la part VISIBLE : un bloc qui grandit sous le bas de l'écran ne fait rien bouger de ce qu'on voit
      vu.set(el, [r.left, r.top + sy, r.width, Math.min(r.bottom, H()) - Math.max(r.top, 0)]);
    }
    const copie = document.querySelector('[data-copie-ecran], #vrm-apercu');
    const copieVisible = !!(copie && copie.getBoundingClientRect().height > 0 && getComputedStyle(copie).visibility !== 'hidden' && getComputedStyle(copie).opacity !== '0');
    if (copieVisible && M.copieVue == null) M.copieVue = t;
    if (!copieVisible && M.copieVue != null && M.copiePartie == null) M.copiePartie = t;
    const aContenu = [...vu.keys()].some((el) => /\S/.test(el.textContent || '') && !el.closest(BRIQUES));
    if (aContenu && M.premierContenu == null) M.premierContenu = t;
    // I3 : briques d'attente visibles APRÈS du contenu montré
    let briques = 0; const quelles = [];
    // (1er janv. 2027) Une brique de largeur nulle ne se voit pas : celle de la ligne de fraîcheur, gardée pour les seuls lecteurs d'écran (boîte de 1 px
    // découpée, src/styles-systeme.css §3.2), passait pour un squelette revenu sur les huit écrans. `BRIQUE_TEMOIN=1` en pose une vraie : rouge exigé.
    for (const b of main.querySelectorAll(BRIQUES)) { const r = b.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.top < H() && r.bottom > 0 && !b.closest('.vrm-attente-cache')) { briques++; if (quelles.length < 3) quelles.push(nom(b) + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + (dansCopie(b) ? ' (copie)' : '') + ' dans ' + nom(b.parentElement).slice(0, 60)); } }
    // I4 (1er janv. 2027) : les rangées grises gardent leur colonne d'un dessin à l'autre (forme de démarrage → écran vrai → liste) ; les éléments
    // changent, l'œil voit la même rangée : on compare le bord gauche et la largeur de la plus haute carte grise, tant qu'elles se suivent.
    { const c = [...main.querySelectorAll('.vrm-boot-sq [data-sq-repere="rangee"], .n-ar-os')].filter((x) => !x.closest('.vrm-attente-cache')).map((x) => x.getBoundingClientRect()).filter((r) => r.width > 100 && r.top < H() && r.bottom > 0).sort((a, b) => a.top - b.top)[0];
      const g = c ? [c.left, c.top, c.width].map(Math.round) : null;
      if (g && M.grise && Math.max(...g.map((v, i) => Math.abs(v - M.grise[i]))) > 2) M.bouges.push({ t, cause: '(rangée grise)', el: 'rangée grise ' + M.grise.join(',') + ' → ' + g.join(','), copie: false, dx: g[0] - M.grise[0], dy: g[1] - M.grise[1], dw: g[2] - M.grise[2], dh: 0 });
      M.grise = g; }
    if (contenuMontre && briques > briquesAvant) M.clignotes.push({ t, briques, avant: briquesAvant, quelles });
    briquesAvant = briques;
    if (aContenu) contenuMontre = true;
    // I1 : un bloc déjà affiché qui change de place ou de taille
    let cause = null;
    if (contenuMontre) for (const [el, r] of vu) {
      const p = prec.get(el); if (!p) continue;
      const dx = Math.abs(r[0] - p[0]), dy = Math.abs(r[1] - p[1]), dw = Math.abs(r[2] - p[2]), dh = Math.abs(r[3] - p[3]);
      if (dx > 2 || dy > 2 || dw > 2 || dh > 2) {
        // un parent qui bouge entraîne ses enfants : on ne compte que le plus haut qui bouge
        let parent = el.parentElement, couvert = false;
        while (parent && parent !== main) { const pp = prec.get(parent), pr = vu.get(parent); if (pp && pr && (Math.abs(pr[1] - pp[1]) > 2 || Math.abs(pr[0] - pp[0]) > 2)) { couvert = true; break; } parent = parent.parentElement; }
        if (couvert) continue;
        if (!cause) { let best = null; for (const [e2, r2] of vu) if (!prec.has(e2) && r2[1] <= r[1] + 1 && (!best || r2[3] * r2[2] > best[1][3] * best[1][2])) best = [e2, r2]; cause = best ? nom(best[0]).slice(0, 70) + ' (' + Math.round(best[1][3]) + ' px)' : '(rien de neuf au-dessus)'; let cl = best ? best[0] : null; const ch = []; while (cl && cl !== main && ch.length < 4) { ch.push(cl.localName + (typeof cl.className === 'string' && cl.className.trim() ? '.' + cl.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); cl = cl.parentElement; } cause += ' ⟵ ' + ch.join(' < '); }
        M.bouges.push({ t, cause, el: nom(el), copie: dansCopie(el), dx: Math.round(r[0] - p[0]), dy: Math.round(r[1] - p[1]), dw: Math.round(r[2] - p[2]), dh: Math.round(r[3] - p[3]) });
        M.dernierBouge = t;
      }
    }
    prec = vu;
    if (window.__vrmSuivre) { try { const v = window.__vrmSuivre(); if (v !== M.suiviDernier) { (M.suivi = M.suivi || []).push({ t, v }); M.suiviDernier = v; } } catch (_) {} }
  };
  // Les blocs AJOUTÉS (ou remplacés) dans la page : la cause d'un décalage (relevé à part, DEBUG).
  M.ajouts = [];
  try { new MutationObserver((ms) => { const t = Math.round(performance.now() - M.t0); for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1 || M.ajouts.length > 400) continue; requestAnimationFrame(() => { try { if (!n.isConnected || n.closest('.vrm-attente-cache')) return; const r = n.getBoundingClientRect(); if (r.height < 20 || r.top >= innerHeight || r.bottom <= 0) return; const ch = []; let c = n; while (c && c !== document.body && ch.length < 5) { ch.push(c.localName + (typeof c.className === 'string' && c.className.trim() ? '.' + c.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); c = c.parentElement; } M.ajouts.push({ t, h: Math.round(r.height), y: Math.round(r.top), txt: (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50), ch: ch.join(' < ') }); } catch (_) {} }); } }).observe(document, { childList: true, subtree: true }); } catch (_) {}
  const boucle = () => { try { echantillon(); } catch (_) {} requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle);
}

async function preparer(ctx) {
  await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await ctx.addInitScript(sondes);
  if (process.env.BRIQUE_TEMOIN) await ctx.addInitScript(() => setTimeout(() => { const e = document.createElement('div'); e.className = 'n-os'; e.style.cssText = 'width:120px;height:12px'; const m = document.querySelector('.vrm-main'); if (m) m.prepend(e); }, 9000));
  if (process.env.SUIVRE) await ctx.addInitScript(`window.__vrmSuivre = () => (${process.env.SUIVRE});`);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') { await attendre(RTT); return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }); }
    const h = await rq.allHeaders();
    const rep = repondre(rq.url(), h.range, base);
    const body = JSON.stringify(rep.body);
    await attendre(RTT + Math.round(body.length / DEBIT * 1000));
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body }).catch(() => {});
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] });
  const rapport = {}; const fautes = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', serviceWorkers: 'allow' });
    await preparer(ctx);
    console.log(`iPhone 390 × 844 @3 · tactile · CPU ×${CPU} · ${DUREE} ms par écran · ${path.relative(process.cwd(), DIST) || DIST}`);
    if (FILM) fs.mkdirSync(FILM, { recursive: true });
    { const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await pg.waitForSelector('[data-attente-ecran="journee"][data-attente="pret"], [data-attente-ecran="journee"][data-attente="plafond"]', { timeout: 90000 }).catch(() => {});
      for (const id of ECRANS) { await pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: e })), id).catch(() => {}); await attendre(6000); }
      await attendre(3000); await pg.close(); }
    for (const id of ECRANS.filter((e) => !process.env.MESURER || process.env.MESURER.split(',').includes(e))) {
      const pg = await ctx.newPage();
      const erreurs = [];
      pg.on('pageerror', (e) => erreurs.push(e.message.slice(0, 160)));
      pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erreurs.push('console: ' + m.text().slice(0, 160)); });
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
      const images = [];
      if (FILM) {
        cdp.on('Page.screencastFrame', (f) => { images.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 40, maxWidth: 390, maxHeight: 844, everyNthFrame: 1 });
      }
      const tNav = Date.now() / 1000;
      await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'commit', timeout: 120000 });
      await attendre(DUREE);
      const M = await pg.evaluate(() => { const M = window.__vrmImmobile; return { ...M, cls: M.shifts.reduce((s, x) => s + x.v, 0) }; }).catch(() => null);
      if (FILM) { await cdp.send('Page.stopScreencast').catch(() => {}); }
      if (!M) { console.log(`  ${id}: pas de relevé`); await pg.close(); continue; }
      const bougesApres = M.bouges.filter((b) => M.premierContenu != null && b.t >= M.premierContenu);
      rapport[id] = { premierContenu: M.premierContenu, copieVue: M.copieVue, copiePartie: M.copiePartie, dernierBouge: M.dernierBouge, bouges: bougesApres.length, cls: +M.cls.toFixed(3), clignotes: M.clignotes.length, erreurs, pires: bougesApres.slice(0, 40), shifts: M.shifts.slice(0, 20), clignotesDetail: M.clignotes.slice(0, 10) };
      const r = rapport[id];
      console.log(`  ${id.padEnd(9)} contenu à ${r.premierContenu} ms · copie ${r.copieVue != null ? r.copieVue + '→' + (r.copiePartie ?? '…') : 'aucune'} · ${r.bouges} bouge(s), dernier à ${r.dernierBouge ?? '—'} ms · CLS ${r.cls} · ${r.clignotes} squelette(s) revenu(s) · ${erreurs.length} erreur(s)`);
      const grouper = new Map();
      for (const b of bougesApres) { const k = b.el; const g = grouper.get(k) || { n: 0, t: [], ex: b }; g.n++; g.t.push(b.t); grouper.set(k, g); }
      for (const [k, g] of [...grouper].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.DETAIL || 8))) console.log(`      ${g.n}× ${k}${g.ex.copie ? ' (copie)' : ''} · dx ${g.ex.dx} dy ${g.ex.dy} dw ${g.ex.dw} dh ${g.ex.dh} · à ${g.t.slice(0, 6).join(', ')} ms${process.env.CAUSE ? '\n         cause : ' + g.ex.cause : ''}`);
      for (const c of M.clignotes.slice(0, 3)) console.log(`      ◌ ${c.t} ms · ${c.avant} → ${c.briques} brique(s) : ${(c.quelles || []).join(' | ')}`);
      if (process.env.SUIVRE) { const S = await pg.evaluate(() => window.__vrmImmobile.suivi || []).catch(() => []); for (const x of S.slice(0, 40)) console.log(`      ~ ${x.t} ms · ${String(x.v).slice(0, +(process.env.SUIVRE_L || 200))}`); }
      if (process.env.SONDE_JS) console.log('      sonde : ' + JSON.stringify(await pg.evaluate(process.env.SONDE_JS).catch((e) => 'ERR ' + e.message)).slice(0, 3000));
      if (process.env.CAUSE) { const A = await pg.evaluate(() => window.__vrmImmobile.ajouts).catch(() => []); for (const a of A.filter((a) => a.t > (M.premierContenu || 0) + 500).slice(0, 25)) console.log(`      + ${a.t} ms · ${a.h} px à y=${a.y} · ${a.ch} « ${a.txt} »`); }
      for (const e of erreurs.slice(0, 3)) console.log('      ✗ ' + e);
      if (r.bouges > SEUIL_BOUGES) fautes.push(`${id} : ${r.bouges} bouge(s) après l'apparition`);
      if (r.cls > SEUIL_CLS) fautes.push(`${id} : CLS ${r.cls}`);
      if (r.clignotes) fautes.push(`${id} : ${r.clignotes} squelette(s) revenu(s) après le contenu`);
      if (erreurs.length) fautes.push(`${id} : ${erreurs.length} erreur(s) JS`);
      if (FILM && images.length) {
        // La planche : une image toutes les ~500 ms de 0 à DUREE (la dernière image reçue avant chaque instant).
        const pas = +(process.env.PAS || 500), fin = +(process.env.FIN || DUREE), cases = [];
        for (let t = +(process.env.DEBUT || 0); t <= fin; t += pas) { const lim = tNav + t / 1000; let im = null; for (const x of images) if (x.t <= lim) im = x; if (im) cases.push({ t, data: im.data }); }
        const planche = await ctx.newPage();
        await planche.setViewportSize({ width: 1300, height: 900 });
        await planche.setContent(`<body style="margin:0;background:#111;font:11px sans-serif;color:#eee;display:grid;grid-template-columns:repeat(8,160px);gap:2px">${cases.map((c) => `<div><img src="data:image/jpeg;base64,${c.data}" style="width:160px;display:block"><div>${(c.t / 1000).toFixed(1)} s</div></div>`).join('')}</body>`);
        await attendre(300);
        await planche.screenshot({ path: path.join(FILM, `planche-${id}.png`), fullPage: true });
        await planche.close();
      }
      await cdp.detach().catch(() => {}); await pg.close();
    }
    await ctx.close();
  } finally { await nav.close(); srv.close(); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rapport, null, 1));
  const tot = Object.values(rapport).reduce((s, r) => s + r.bouges, 0);
  console.log(`\nTotal : ${tot} bouge(s) sur ${Object.keys(rapport).length} écrans · CLS max ${Math.max(0, ...Object.values(rapport).map((r) => r.cls))}`);
  for (const f of fautes) console.log('  ✗ ' + f);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
