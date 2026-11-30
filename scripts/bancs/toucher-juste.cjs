// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE TOUCHER JUSTE » (30 nov. — Julien, sur son iPhone : « ça appuie sur des boutons tout seul quand j'appuie
//  dessus, ça bug dans tous les sens »).
//
//    node scripts/bancs/toucher-juste.cjs <dist> [port]
//    CPU=4 (processeur ×4, comme un iPhone) · ECRANS=journee,paires,… · SHOTS=<dossier> · DEBUG=1
//
//  COMME UN IPHONE : Chromium 390 × 844 @3, tactile, mobile, service worker permis (les copies d'écran et l'ouverture
//  instantanée existent), base INVENTÉE au volume de Julien (`_base-volume`) ; rien de réel, aucune écriture ne sort.
//  Un toucher est un VRAI doigt (CDP `Input.dispatchTouchEvent`) : posé, tenu ~90 ms, levé — le `click` que le
//  navigateur en tire part de sa propre décision, jamais d'un `el.click()`.
//
//  La règle jugée, pour chaque toucher (sondes posées dans la page avant tout script) :
//    R1 · le `click` (vrai, `isTrusted`) tombe sur l'élément ACTIONNABLE qui était sous le doigt au `pointerdown` (ou sur
//         un voisin à ≤ 22 px déjà là et pas bougé : le rattrapage du navigateur)
//         (bouton, lien, rangée `[data-fiche-ligne]`, onglet…) — jamais sur un autre ;
//    R2 · un toucher posé sur rien d'actionnable (une copie inerte, un fond) ne fait partir AUCUN clic sur un bouton ;
//    R3 · un défilement (doigt qui glisse) ne fait partir aucun clic, n'ouvre rien, ne change pas d'onglet ;
//    R4 · fermer une feuille (voile, croix, poignée) ne déclenche rien dessous (aucun clic hors de la feuille, aucune
//         autre feuille, aucun changement d'écran).
//    R5 · sur un écran POSÉ (et sur un onglet), la garde de l'app (src/toucherJuste.js) n'arrête aucun toucher : un
//         bouton tenu sous le doigt répond toujours.
//  Quatre temps : l'OUVERTURE (de la navigation à ~9 s, un toucher toutes les ~350 ms sur ce qui est dessiné — copie
//  comprise), APRÈS (écran posé : chaque bouton visible, puis on revient), les FEUILLES, et le PASSAGE D'ONGLET (un onglet puis, 120 à 600 ms après, l'écran qui arrive).
//  Il rapporte tout et sort en erreur (code 1) si une règle tombe.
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
const ECRANS = String(process.env.ECRANS || 'journee,paires,ventes,achats,compta,colis,messages,stock').split(',');
const SHOTS = process.env.SHOTS || '';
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

// ── Dans la page, avant tout script : les sondes du toucher ──
function sondes() {
  const T = { downs: 0, clics: [], fautes: [], ouvertures: 0 };
  window.__vrmToucher = T;
  const SEL = 'button, a[href], [role="button"], [role="tab"], [role="link"], [role="switch"], [role="checkbox"], [role="option"], [role="menuitem"], input, select, textarea, label, summary, [data-fiche-ligne], [data-n-onglet]';
  const act = (el) => { try { return el && el.closest ? el.closest(SEL) : null; } catch (_) { return null; } };
  const nom = (el) => {
    if (!el) return '(rien)';
    const d = [...el.attributes].filter((a) => /^data-|^aria-label$/.test(a.name)).slice(0, 2).map((a) => a.name + (a.value ? '=' + a.value.slice(0, 24) : '')).join(' ');
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    return el.localName + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : '') + (d ? '[' + d + ']' : '') + (txt ? ' « ' + txt + ' »' : '');
  };
  T.nom = nom;
  // Les voisins du doigt (≤ 22 px) à l'appui, avec leur place : le navigateur peut rattraper un doigt posé à côté d'un
  // bouton (Safari surtout) — un clic sur un voisin DÉJÀ LÀ et PAS BOUGÉ est le geste de la personne, pas un fantôme.
  const place = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  const meme = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) <= 3);
  const voisins = (x, y, a0) => { const m = new Map(); if (a0) m.set(a0, { p: place(a0), s: sig(a0) }); for (const dx of [0, -11, 11, -22, 22]) for (const dy of [0, -11, 11, -22, 22]) { const el = act(document.elementFromPoint(x + dx, y + dy)); if (el && !m.has(el)) m.set(el, { p: place(el), s: sig(el) }); } return m; };
  T.permis = (d, a) => { const v = d.voisins.get(a); if (v && meme(v.p, place(a))) return true; const s = sig(a), p = place(a); for (const [el, w] of d.voisins) if (!el.isConnected && w.s === s && meme(w.p, p)) return true; return false; };
  // La même signature que la garde de l'app (src/toucherJuste.js) : un bouton REDESSINÉ à l'identique (même balise, mêmes
  // attributs, même texte) sous le doigt est le même bouton pour la personne.
  const sig = (el) => { if (!el) return ''; try { const at = []; for (const a of el.attributes) if (/^(data-|aria-label$|href$|name$|type$|role$)/.test(a.name) && !/^data-(n-etat|appui|presse|actif)/.test(a.name)) at.push(a.name + '=' + a.value); return el.localName + '|' + at.sort().join('&') + '|' + String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80); } catch (_) { return ''; } };
  let dernier = null; const parId = new Map();
  addEventListener('pointerdown', (e) => {
    if (!e.isTrusted) return;
    T.downs++;
    const sous = document.elementFromPoint(e.clientX, e.clientY);
    // Ce qui est DESSINÉ sous le doigt (une copie inerte comprise : pointer-events coupé, on la cherche à la main).
    let dessine = null;
    try { for (const c of document.querySelectorAll('[data-copie-ecran], #vrm-apercu')) { const r = c.getBoundingClientRect(); if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && getComputedStyle(c).visibility !== 'hidden') { dessine = 'copie'; break; } } } catch (_) {}
    dernier = { t: performance.now(), x: e.clientX, y: e.clientY, cible: act(e.target), sig: sig(act(e.target)), voisins: voisins(e.clientX, e.clientY, act(e.target)), sous: act(sous), dessine, glisse: false, id: e.pointerId };
    parId.set(e.pointerId, dernier);
  }, true);
  addEventListener('pointermove', (e) => { const d = parId.get(e.pointerId); if (d && (Math.abs(e.clientX - d.x) > 12 || Math.abs(e.clientY - d.y) > 12)) d.glisse = true; }, true);
  addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const a = act(e.target);
    // Le clic de CE doigt : Chromium porte l'identifiant du pointeur sur le clic (PointerEvent) — jamais le doigt d'à côté.
    const pid = typeof e.pointerId === 'number' && e.pointerId > 0 ? e.pointerId : null;
    const d = pid != null ? (parId.get(pid) || null) : dernier; if (pid != null) parId.delete(pid); dernier = null;
    const c = { t: Math.round(performance.now()), x: Math.round(e.clientX), y: Math.round(e.clientY), cible: nom(a), down: d ? nom(d.cible) : '(pas de pointerdown)', dt: d ? Math.round(performance.now() - d.t) : null, dessine: d && d.dessine, pid, etape: T.etape || '' };
    // Le clic ARRÊTÉ par la garde de l'app (src/toucherJuste.js) n'a rien fait partir : on juge après la distribution.
    const g0 = window.__vrmToucherJuste ? window.__vrmToucherJuste.arretes : 0;
    const precedent = T.clicSync && performance.now() - T.clicSync.t < 50 ? T.clicSync.a : null;
    T.clicSync = { a, t: performance.now() };
    setTimeout(() => juger(e, a, d, c, g0, precedent), 0);
  }, true);
  const juger = (e, a, d, c, g0, precedent) => {
    if (window.__vrmToucherJuste && window.__vrmToucherJuste.arretes > g0) { c.arrete = true; T.arretes = (T.arretes || 0) + 1; T.clics.push(c); return; }
    T.clics.push(c);
    // une étiquette qui passe le clic à son champ (le navigateur) : pas un toucher
    try { if (!d && a && precedent && a.labels && [...a.labels].some((l) => l === precedent || l.contains(precedent))) return; } catch (_) {}
    if (!d) { if (a) T.fautes.push({ r: 'R2', ...c, pourquoi: 'clic sans pointerdown' }); return; }
    if (d.glisse && a) { T.fautes.push({ r: 'R3', ...c, pourquoi: 'un glissement a fait partir un clic' }); return; }
    if (a && T.permis(d, a)) return;   // voisin déjà là et pas bougé, ou redessiné à l'identique
    if (a && d.cible && d.cible.isConnected && a.contains(d.cible)) return;   // le parent commun (le navigateur)
    if (a && a !== d.cible) T.fautes.push({ r: d.cible ? 'R1' : 'R2', ...c, pourquoi: d.cible ? 'le clic est tombé sur un AUTRE élément que celui sous le doigt' : 'toucher posé sur rien d\'actionnable (' + (d.dessine || 'fond') + '), clic parti sur un bouton', remplace: d.cible ? !d.cible.isConnected : null });
  };
}

async function preparer(ctx) {
  await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await ctx.addInitScript(sondes);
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

async function page(ctx) {
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => { if (process.env.DEBUG) console.log('  (erreur page : ' + e.message.slice(0, 160) + ')'); });
  const cdp = await ctx.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  return { pg, cdp };
}
// Un vrai doigt : posé, tenu, levé (le navigateur décide seul du clic).
async function doigt(cdp, x, y, tenu = 90) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: 6, radiusY: 6, force: 1, id: 1 }] });
  await attendre(tenu);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function glisser(cdp, x, y0, y1, pas = 8) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0, id: 1 }] });
  for (let i = 1; i <= pas; i++) { await attendre(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / pas, id: 1 }] }); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
// Ce qui se TOUCHE dans la zone de l'écran (hors barre d'onglets et barre du haut), dessiné, copie comprise : centres.
async function cibles(pg, { copieAussi = true, max = 40 } = {}) {
  return pg.evaluate(([copieAussi, max]) => {
    const H = innerHeight, out = [];
    const SEL = 'button, a[href], [role="button"], [role="tab"], [data-fiche-ligne], summary, label';
    for (const el of document.querySelectorAll(SEL)) {
      if (el.closest('[data-n-onglets], .n-barre-onglets, header, .vrm-topbar, [data-vrm-entete]')) continue;
      if (!copieAussi && el.closest('[data-copie-ecran], #vrm-apercu, .vrm-attente-cache, [inert]')) continue;
      if (el.closest('.vrm-attente-cache')) continue;
      if (el.disabled) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 20 || r.height < 20 || r.top < 110 || r.bottom > H - 100 || r.left < 0 || r.right > innerWidth) continue;
      const st = getComputedStyle(el); if (st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
      const lib = ((el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 40);
      // Rien qui écrive, supprime, accepte, envoie, imprime ou paie : le banc touche, il ne fait rien d'irréversible.
      if (/supprim|effac|accept|envoy|imprim|pay|abonn|déconnect|deconnect|publier|retir|annuler la vente|valider|confirmer|vider|commander/i.test(lib)) continue;
      out.push({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + Math.min(r.height / 2, 22)), lib, copie: !!el.closest('[data-copie-ecran], #vrm-apercu') });
      if (out.length >= max) break;
    }
    return out;
  }, [copieAussi, max]).catch(() => []);
}
const etat = (pg) => pg.evaluate(() => ({
  url: location.search, feuilles: [...document.querySelectorAll('[data-n-feuille-couche]:not([data-n-etat="sortie"]), [data-n-poussee]:not([data-n-volet]):not([data-n-etat="sortie"]), [role="dialog"][aria-modal="true"]')].filter((e) => !(e.parentElement && e.parentElement.closest('[data-n-feuille-couche], [data-n-poussee], [role="dialog"][aria-modal="true"]'))).length,
  onglet: (document.querySelector('[data-n-onglet][aria-current="page"]') || {}).getAttribute?.('data-n-onglet') || '',
})).catch(() => ({}));
const poserEtape = (pg, e) => pg.evaluate((e) => { if (window.__vrmToucher) window.__vrmToucher.etape = e; }, e).catch(() => {});
// Revenir à l'écran posé : Échap puis l'adresse de départ si rien n'a suffi.
async function revenir(pg, id) {
  for (let i = 0; i < 3; i++) { const s = await etat(pg); if (!s.feuilles) break; await pg.keyboard.press('Escape').catch(() => {}); await attendre(250); }
  const s = await etat(pg);
  if (s.feuilles || !new RegExp('tab=' + id + '\\b').test(s.url || '')) {
    await pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: e })), id).catch(() => {}); await attendre(700);
    const s2 = await etat(pg); if (s2.feuilles) { await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await attendre(3000); }
  }
}
const rapport = { ouverture: {}, apres: {}, feuilles: {}, glisser: {}, onglets: {} };
const PLACES = {};
async function lire(pg) { return pg.evaluate(() => ({ downs: window.__vrmToucher.downs, clics: window.__vrmToucher.clics.length, arretes: window.__vrmToucher.arretes || 0, arretesDetail: window.__vrmToucher.clics.filter((c) => c.arrete), fautes: window.__vrmToucher.fautes })).catch(() => ({ downs: 0, clics: 0, arretes: 0, arretesDetail: [], fautes: [] })); }

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] });
  let toutes = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', serviceWorkers: 'allow' });
    await preparer(ctx);
    console.log(`iPhone 390 × 844 @3 · tactile · CPU ×${CPU} · ${path.relative(process.cwd(), DIST) || DIST}`);
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    // 0) une première visite de chaque écran : le service worker, les copies d'écran (ce que voit Julien en rouvrant)
    { const { pg } = await page(ctx);
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await pg.waitForSelector('[data-attente-ecran="journee"][data-attente="pret"], [data-attente-ecran="journee"][data-attente="plafond"]', { timeout: 90000 }).catch(() => {});
      for (const id of ECRANS) { await pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: e })), id).catch(() => {}); await attendre(6000); }
      await attendre(3000); await pg.close(); }

    for (const id of ECRANS) {
      // 1) L'OUVERTURE : page neuve sur cet écran. Dès que quelque chose est dessiné (la copie comprise), un doigt se pose
      //    toutes les 350 ms pendant 9 s sur ces places-là, SANS attendre que la page réponde (un vrai doigt n'attend pas
      //    le téléphone : posé, levé 90 ms après, la page traite quand elle peut — c'est là qu'un écran remplacé entre
      //    l'appui et le clic se voit).
      const { pg, cdp } = await page(ctx);
      await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'commit', timeout: 120000 });
      await poserEtape(pg, 'ouverture');
      const t0 = Date.now(); let n = 0, vusCopie = 0, places = [];
      while (Date.now() - t0 < 8000 && !places.length) { places = await cibles(pg, { copieAussi: true, max: 12 }); if (!places.length) await attendre(150); }
      vusCopie = places.filter((c) => c.copie).length;
      PLACES[id] = places;
      if (process.env.DEBUG) console.log(`    places à ${Date.now() - t0} ms : ` + places.map((c) => (c.copie ? 'copie:' : '') + c.lib).join(' | ').slice(0, 300));
      const envois = [];
      const t1 = Date.now();
      while (places.length && Date.now() - t1 < 9000) {
        const c = places[n++ % places.length];
        envois.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, radiusX: 6, radiusY: 6, force: 1, id: 1 }] }).catch(() => {}));
        await attendre(90);
        envois.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {}));
        if (SHOTS && n === 4) pg.screenshot({ path: path.join(SHOTS, `ouverture-${id}.png`) }).catch(() => {});
        await attendre(260);
      }
      await Promise.all(envois);
      await attendre(600);
      const o = await lire(pg);
      rapport.ouverture[id] = { touchers: n, placesSurCopie: vusCopie, clics: o.clics, arretes: o.arretes, fautes: o.fautes };
      await pg.waitForSelector(`[data-attente-ecran][data-attente="pret"], [data-attente-ecran][data-attente="plafond"]`, { timeout: 30000 }).catch(() => {});
      await attendre(2500);
      // 2) APRÈS : l'écran posé, chaque bouton visible (au plus 14), on revient après chacun
      await poserEtape(pg, 'apres');
      const avant = (await lire(pg)).fautes.length;
      const cs = await cibles(pg, { copieAussi: false, max: 14 });
      let doubles = 0;
      for (const c of cs) {
        const s0 = await etat(pg);
        await doigt(cdp, c.x, c.y); await attendre(700);
        const s1 = await etat(pg);
        if ((s1.feuilles || 0) - (s0.feuilles || 0) > 1) { doubles++; await pg.evaluate((l) => window.__vrmToucher.fautes.push({ r: 'R1', etape: 'apres', cible: l, pourquoi: 'un toucher a ouvert DEUX feuilles (double déclenchement)' }), c.lib).catch(() => {}); }
        // 4) LES FEUILLES : une feuille ouverte par ce toucher se ferme par la croix, la poignée ou le voile — rien dessous
        if ((s1.feuilles || 0) > (s0.feuilles || 0)) {
          const mode = ['voile', 'croix', 'poignee'][(rapport.feuilles[id] = (rapport.feuilles[id] || 0) + 1) % 3];
          if (SHOTS && rapport.feuilles[id] === 1) await pg.screenshot({ path: path.join(SHOTS, `feuille-${id}.png`) }).catch(() => {});
          const p = await pg.evaluate((mode) => {
            const couche = [...document.querySelectorAll('[data-n-feuille-couche]:not([data-n-etat="sortie"])')].pop();
            if (!couche) return null;
            const el = mode === 'voile' ? couche.querySelector('.n-voile') : mode === 'croix' ? couche.querySelector('.n-feuille-croix, .n-feuille-terminer') : couche.querySelector('.n-feuille-poignee');
            if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width) return null;
            return mode === 'voile' ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + 60), mode } : { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), mode };
          }, mode).catch(() => null);
          if (p) {
            await poserEtape(pg, 'fermer-' + p.mode);
            const avantF = await pg.evaluate(() => window.__vrmToucher.clics.length);
            await doigt(cdp, p.x, p.y); await attendre(900);
            const apresF = await pg.evaluate((a) => window.__vrmToucher.clics.slice(a), avantF);
            const s2 = await etat(pg);
            // R4 : rien ne s'ouvre ni ne change d'écran après la fermeture ; aucun clic hors de la feuille fermée
            if ((s2.feuilles || 0) > (s0.feuilles || 0) || s2.onglet !== s0.onglet) await pg.evaluate((x) => window.__vrmToucher.fautes.push({ r: 'R4', etape: 'fermer-' + x.mode, pourquoi: 'la fermeture a ouvert ou changé autre chose', avant: x.s0, apres: x.s2, clics: x.apresF }), { mode: p.mode, s0, s2, apresF }).catch(() => {});
            await poserEtape(pg, 'apres');
          }
        }
        await revenir(pg, id);
      }
      // 3) GLISSER : trois défilements sur la liste, un petit glissement sur la barre d'onglets
      await poserEtape(pg, 'glisser');
      const g0 = await etat(pg); const c0 = (await lire(pg)).clics;
      for (const [y0, y1] of [[600, 300], [300, 620], [650, 250]]) { await glisser(cdp, 195, y0, y1); await attendre(500); }
      const barre = await pg.evaluate(() => { const b = document.querySelector('[data-n-onglet]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }).catch(() => null);
      if (barre) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: barre.x, y: barre.y, id: 1 }] }); for (let i = 1; i <= 6; i++) { await attendre(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: barre.x + i * 14, y: barre.y - i * 3, id: 1 }] }); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await attendre(600); }
      const g1 = await etat(pg); const c1 = (await lire(pg)).clics;
      rapport.glisser[id] = { clics: c1 - c0, ouvert: (g1.feuilles || 0) - (g0.feuilles || 0), onglet: g0.onglet === g1.onglet ? 'même' : g0.onglet + '→' + g1.onglet };
      if ((g1.feuilles || 0) > (g0.feuilles || 0) || g1.onglet !== g0.onglet) await pg.evaluate((x) => window.__vrmToucher.fautes.push({ r: 'R3', etape: 'glisser', pourquoi: 'un glissement a ouvert ou changé quelque chose', ...x }), rapport.glisser[id]).catch(() => {});
      const fin = await lire(pg);
      // R5 : écran POSÉ, doigt tenu sur un bouton — la garde ne doit rien arrêter (sinon un bouton ne répond plus).
      for (const c of fin.arretesDetail.filter((c) => c.etape === 'apres' || /^fermer/.test(c.etape))) fin.fautes.push({ r: 'R5', etape: c.etape, pourquoi: 'la garde a arrêté un toucher sur un écran posé (bouton qui ne répond plus)', down: c.down, cible: c.cible, dt: c.dt });
      rapport.apres[id] = { touchers: cs.length, doubles, fautes: fin.fautes.slice(avant) };
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `apres-${id}.png`) }).catch(() => {});
      toutes = toutes.concat(fin.fautes.map((f) => ({ ecran: id, ...f })));
      const ouv = rapport.ouverture[id];
      console.log(`  ${id.padEnd(9)} ouverture : ${ouv.touchers} touchers (${ouv.placesSurCopie}/${Math.min(12, ouv.touchers)} places sur la copie), ${ouv.clics} clics (${ouv.arretes} arrêtés par la garde), ${ouv.fautes.length} faute(s) · après : ${cs.length} touchers, ${rapport.apres[id].fautes.length} faute(s) · feuilles fermées : ${rapport.feuilles[id] || 0} · glisser : ${rapport.glisser[id].clics} clic(s), ${rapport.glisser[id].onglet}`);
      await cdp.detach().catch(() => {}); await pg.close();
    }
    // 5) LE PASSAGE D'ONGLET : le doigt touche un onglet, puis, 120 / 300 / 600 ms après, une place de l'écran qui arrive
    //    (là où il était dessiné à l'ouverture) — sans attendre que le téléphone ait fini (le geste de tous les jours).
    { const { pg, cdp } = await page(ctx);
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await pg.waitForSelector('[data-attente-ecran="journee"][data-attente="pret"], [data-attente-ecran="journee"][data-attente="plafond"]', { timeout: 90000 }).catch(() => {});
      await attendre(3000); await poserEtape(pg, 'onglet');
      const ordre = ['paires', 'ventes', 'achats', 'compta', 'journee'].filter((x) => PLACES[x] && PLACES[x].length);
      let n = 0;
      for (const delai of [120, 300, 600]) for (const id of ordre) {
        const o = await pg.evaluate((cle) => { const b = document.querySelector(`[data-n-onglet="${cle}"]`); if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }, id).catch(() => null);
        if (!o) continue;
        const p = PLACES[id][(n++) % PLACES[id].length];
        const envois = [];
        const tap = async (x, y) => { envois.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: 6, radiusY: 6, force: 1, id: 1 }] }).catch(() => {})); await attendre(90); envois.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {})); };
        await tap(o.x, o.y); await attendre(delai); await tap(p.x, p.y);
        await Promise.all(envois); await attendre(1500);
        await revenir(pg, id);
      }
      const f = await lire(pg);
      for (const c of f.arretesDetail.filter((c) => /data-n-onglet/.test(c.down))) f.fautes.push({ r: 'R5', etape: 'onglet', pourquoi: 'la garde a arrêté le toucher d\'un onglet', down: c.down, cible: c.cible, dt: c.dt });
      rapport.onglets = { touchers: n * 2, clics: f.clics, arretes: f.arretes, fautes: f.fautes };
      toutes = toutes.concat(f.fautes.map((x) => ({ ecran: 'onglets', ...x })));
      console.log(`  passage d'onglet : ${n} onglets touchés puis l'écran qui arrive, ${f.clics} clics (${f.arretes} arrêtés par la garde), ${f.fautes.length} faute(s)`);
      await pg.close(); }
    await ctx.close();
  } finally { await nav.close(); srv.close(); }
  const parR = {}; for (const f of toutes) parR[f.r] = (parR[f.r] || 0) + 1;
  for (const f of toutes.slice(0, 30)) console.log(`  ✗ ${f.r} ${f.ecran} [${f.etape}] ${f.pourquoi} — doigt sur ${f.down || '?'} · clic sur ${f.cible || '?'}${f.dt != null ? ' · ' + f.dt + ' ms après l\'appui' : ''}${f.remplace ? ' · l\'élément du doigt a été REMPLACÉ' : ''}${f.dessine ? ' · dessiné : ' + f.dessine : ''}`);
  console.log(`\nRésumé : ${toutes.length} faute(s) ${JSON.stringify(parR)}`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ rapport, fautes: toutes }, null, 1));
  process.exit(toutes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
