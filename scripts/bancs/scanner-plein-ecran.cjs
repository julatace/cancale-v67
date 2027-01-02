require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SCANNER PLEIN ÉCRAN » (8 déc.) — src/ScannerRetrouver.jsx, src/design/scanner-retrouver.css.
//  Julien (capture iPhone, 390 pt) : « Regarde c'est pas ouf et ne mets pas le logo en haut de la caméra » —
//  la vidéo dans une boîte étroite entourée de noir, des coins plus larges que la vidéo, une phrase dessus.
//
//  Une FAUSSE caméra (un flux de `canvas.captureStream` rendu par `getUserMedia` : une table, une étiquette, des
//  barres — le même chemin sous WebKit, le moteur de l'iPhone, et sous Chromium), vrai `dist/`, iPhone 390 × 844
//  tactile, clair et sombre. Aucune donnée réelle. Exige (data-* et boîtes mesurées) :
//   P1 la vidéo couvre TOUT l'écran, ET l'image qu'elle montre aussi : sa boîte a le rapport de l'image (aucune
//      bande, même si `object-fit` n'est pas appliqué) — caméra portrait (iPhone 720 × 1280) et paysage (1280 × 720) ;
//   P2 UNE fenêtre de lecture, centrée, en paysage (plus large que haute) ;
//   P3 la fenêtre À L'ÉCRAN = la zone que le lecteur DÉCOUPE vraiment dans l'image (`createImageBitmap` /
//      `drawImage` sur la vidéo, lecteur WebAssembly) : ±3 px ;
//   P4 aucun logo, aucune image, aucun titre au-dessus de la caméra (tête : la croix seule) ;
//   P5 mots visibles ≤ 6 ; P6 chaque bouton ≥ 44 px ; P7 lampe absente ⇒ aucun bouton lampe ; lampe et zoom
//      présents ⇒ leurs pilules ;
//   P8 un code lu et trouvé ⇒ une vibration courte et la fenêtre qui s'allume (`data-scan-r-flash`) ;
//   P9 « Contour actif » (Julien) : chaque pilule inactive est un CONTOUR (fond presque transparent, filet visible),
//      l'active (aria-pressed) est REMPLIE d'encre opaque ;
//   P10 la croix : en haut à droite, entière à l'écran, rien par-dessus, et la toucher ferme ;
//   P11 les zones sûres : la tête suit `safe-area-inset-top`, le bas `safe-area-inset-bottom` (règle lue dans le CSSOM) ;
//   P9b la maquette v3 validée : pilule visible 34 px, ronde, filet 1 px discret, texte 13 px, zone de toucher 44 px ;
//   P12 aucun décalage : vidéo, fenêtre, croix et pilules gardent leur boîte (1,5 s après, et lampe + 2× allumés).
//   P13 (31 déc.) la caméra change de taille en s'allumant ⇒ une seule taille VUE, noir avant, jamais la pastille « Ouverture… ».
//  Moteur : `NAVIGATEUR=webkit` (l'iPhone ; la CI, job « Bancs sous WebKit ») ou Chromium (défaut, ce conteneur
//  ne peut pas télécharger WebKit).
//  Lancer : BANC_DIST=<dist> node scripts/bancs/scanner-plein-ecran.cjs ; SHOTS=<dossier> pour les captures.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs'), http = require('http');
let PW;
try { PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); }
catch (_) { PW = require('playwright'); }
const { lancer } = require('./_navigateur.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4743);
const SHOTS = process.env.SHOTS || '';
const SCENES = process.env.SCENES || 'ABCD';
const MS = Date.now();
const iso = (t) => new Date(t).toISOString();

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 240)); } };

const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const FICHES = { it124: { numero: '124', title: 'Nike Dunk Low panda', accountId: '111' } };

// La fausse caméra : `getUserMedia` rend le flux d'un canvas (une table, une étiquette blanche, des barres noires),
// en portrait (l'iPhone) ou en paysage — le même chemin sous WebKit et sous Chromium. La piste dit les capacités
// voulues (lampe, zoom) ; chaque découpe de la vidéo par le lecteur (`createImageBitmap`, `drawImage`) est notée.
// `saute` : elle s'allume en 320 × 320 puis passe à sa vraie taille 420 ms plus tard (ce que fait l'iPhone).
function camera({ cw, ch, lampe, zoom, detecteur, rafale, saute }) {
  // P13 : chaque image de l'écran, la taille de la vidéo et sa boîte TANT QU'ELLE EST VUE ; et ce qui attend le scanner.
  window.__vues = []; window.__attentes = [];
  const relever = () => { const v = document.querySelector('[data-scan-r-video]');
    if (v && v.videoWidth && Number(getComputedStyle(v).opacity) > 0.01) { const b = v.getBoundingClientRect(); window.__vues.push(v.videoWidth + 'x' + v.videoHeight + '@' + [b.left, b.top, b.width, b.height].map(Math.round).join(',')); }
    const p = document.querySelector('.vrm-morceau-pastille'); if (p) window.__attentes.push('pastille'); const n = document.querySelector('[data-attente-noire]'); if (n) window.__attentes.push('noir:' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height));
    requestAnimationFrame(relever); };
  requestAnimationFrame(relever);
  if (rafale) { try { localStorage.setItem('vrm_scan_rafale', '1'); } catch (_) {} }
  window.__decoupes = []; window.__vibre = [];
  try { navigator.vibrate = (m) => { window.__vibre.push(m); return true; }; } catch (_) {}
  if (detecteur) {
    let n = 0;
    window.BarcodeDetector = class { static async getSupportedFormats() { return ['code_128', 'qr_code']; } async detect() { n += 1; return n > 8 ? [{ rawValue: detecteur }] : []; } };
  } else { try { delete window.BarcodeDetector; } catch (_) {} }
  const estVideo = (x) => x && x.tagName === 'VIDEO';
  const cib = window.createImageBitmap;
  if (cib) window.createImageBitmap = function (src, ...a) { if (estVideo(src) && a.length >= 4) window.__decoupes.push({ sx: a[0], sy: a[1], sw: a[2], sh: a[3], W: src.videoWidth, H: src.videoHeight }); return cib.call(this, src, ...a); };
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (src, ...a) { if (estVideo(src) && a.length >= 8) window.__decoupes.push({ sx: a[0], sy: a[1], sw: a[2], sh: a[3], W: src.videoWidth, H: src.videoHeight }); return di.call(this, src, ...a); };
  // Le flux : un canvas redessiné 10 fois par seconde (un flux de canvas n'émet que quand il change).
  let toile = null, tic = 0;
  const peindre = () => {
    const c = toile.getContext('2d'); c.setTransform(toile.width / cw, 0, 0, toile.height / ch, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#5f5f5f'); g.addColorStop(1, '#323232');
    c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    const ew = Math.round(Math.min(cw, ch) * 0.6), eh = Math.round(ew * 0.62), ex = (cw - ew) >> 1, ey = (ch - eh) >> 1;
    c.fillStyle = '#f0f0f0'; c.fillRect(ex, ey, ew, eh);
    c.fillStyle = '#181818';
    let x = ex + Math.round(ew * 0.08), k = 7; const by = ey + Math.round(eh * 0.3), bh = Math.round(eh * 0.4);
    while (x < ex + ew * 0.92) { const w = 2 + (k % 4) * 2; c.fillRect(x, by, w, bh); x += w + 2 + ((k * 3) % 5); k = (k * 13 + 5) % 97; }
    c.fillStyle = (tic++ % 2) ? '#323233' : '#323232'; c.fillRect(0, ch - 2, 2, 2);   // un pixel qui change : une image neuve
  };
  const flux = () => {
    if (!toile) { toile = document.createElement('canvas'); toile.width = saute ? 320 : cw; toile.height = saute ? 320 : ch; peindre(); setInterval(peindre, saute ? 40 : 100); if (saute) setTimeout(() => { toile.width = cw; toile.height = ch; peindre(); }, 420); }
    return toile.captureStream(saute ? 25 : 10);
  };
  const md = navigator.mediaDevices || {};
  if (!navigator.mediaDevices) { try { Object.defineProperty(navigator, 'mediaDevices', { value: md, configurable: true }); } catch (_) {} }
  const gum0 = md.getUserMedia ? md.getUserMedia.bind(md) : null;
  // Un moteur sans flux de canvas (`captureStream`) : la caméra factice du moteur lui-même (WebKit de Playwright en a une).
  md.getUserMedia = async (k) => { if (!k || !k.video) throw new DOMException('pas de vidéo', 'NotFoundError'); if (typeof HTMLCanvasElement.prototype.captureStream !== 'function' && gum0) { window.__cameraMoteur = true; return gum0(k); } return flux(); };
  md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'banc', label: 'Caméra du banc', groupId: 'banc' }];
  const caps = {}; if (lampe) caps.torch = true; if (zoom) caps.zoom = { min: 1, max: 5, step: 0.1 };
  const reg = { zoom: 1, torch: false };
  const P = MediaStreamTrack.prototype;
  const gc0 = P.getCapabilities, gs0 = P.getSettings, ac0 = P.applyConstraints;
  P.getCapabilities = function () { const c = gc0 ? (() => { try { return gc0.call(this); } catch (_) { return {}; } })() : {}; const o = { ...c }; delete o.torch; delete o.zoom; return this.kind === 'video' ? { ...o, ...caps } : c; };
  P.getSettings = function () { const s = gs0 ? (() => { try { return gs0.call(this); } catch (_) { return {}; } })() : {}; return this.kind === 'video' ? { ...s, width: cw, height: ch, ...(zoom ? { zoom: reg.zoom } : {}), ...(lampe ? { torch: reg.torch } : {}) } : s; };
  P.applyConstraints = async function (k) { const a = (k && k.advanced && k.advanced[0]) || {}; if (this.kind === 'video' && ('zoom' in a || 'torch' in a)) { if ('zoom' in a) reg.zoom = a.zoom; if ('torch' in a) reg.torch = a.torch; return; } try { return await ac0.call(this, k); } catch (_) { return undefined; } };
}

async function ouvrir(b, sombre, cam) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ sombre: s, fiches }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
      localStorage.setItem('vinted_annonce_numeros', JSON.stringify(fiches));
      localStorage.setItem('vinted_used_numeros', JSON.stringify([124]));
      localStorage.setItem('vrm_numerotation', JSON.stringify({ archive: 'B', coupure: '2026-10-09T00:00:00Z' }));
      localStorage.removeItem('vrm_scan_rafale');
    } catch (_) {}
  }, { sombre: !!sombre, fiches: FICHES });
  await pg.addInitScript(camera, cam);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(route.request().url());
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-n-tete-scanner]', { timeout: 30000 }); await pg.waitForTimeout(1200);
  // Le bouton de la tête peut être couvert un instant (feuille d'accueil, chargement) : un toucher par son handler.
  try { await pg.click('[data-n-tete-scanner]', { timeout: 8000 }); }
  catch (e) {
    const qui = await pg.evaluate(() => { const b = document.querySelector('[data-n-tete-scanner]'); const r = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { r: [r.left, r.top, r.width, r.height].map(Math.round), dessus: h ? h.tagName + '.' + String(h.className).slice(0, 60) : null }; });
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, 'clic-rate.png') }).catch(() => {}); }
    throw new Error('le bouton Scanner ne se touche pas : ' + JSON.stringify(qui) + ' — ' + String(e.message).split('\n').slice(-3).join(' '));
  }
  await pg.waitForSelector('[data-scan-r]', { timeout: 10000 });
  const pret = await pg.waitForFunction(() => { const s = document.querySelector('[data-scan-r]'); const v = s && s.querySelector('video'); return s && s.getAttribute('data-scan-r-camera') === 'active' && v && v.videoWidth > 0; }, null, { timeout: 20000 }).then(() => true, () => false);
  if (!pret) {
    // Ce qui manque, dit (un moteur sans flux de canvas, un lecteur pas chargé, une vidéo qui ne joue pas).
    const etat = await pg.evaluate(() => { const s = document.querySelector('[data-scan-r]'); const v = s && s.querySelector('video'); const t = v && v.srcObject && v.srcObject.getVideoTracks ? v.srcObject.getVideoTracks()[0] : null;
      return { camera: s && s.getAttribute('data-scan-r-camera'), raison: (s && s.querySelector('[data-scan-r-sans-camera]') || {}).getAttribute ? s.querySelector('[data-scan-r-sans-camera]').getAttribute('data-scan-r-sans-camera') : null,
        captureStream: typeof HTMLCanvasElement.prototype.captureStream, flux: !!(v && v.srcObject), piste: t ? t.readyState : null, readyState: v && v.readyState, paused: v && v.paused, vw: v && v.videoWidth, wasm: typeof WebAssembly, rvfc: !!(v && v.requestVideoFrameCallback) }; });
    throw new Error('caméra du banc pas prête : ' + JSON.stringify(etat));
  }
  await pg.waitForTimeout(900);
  return { ctx, pg, errs };
}

// Ce qui se voit, mesuré.
const mesure = (pg) => pg.evaluate(() => {
  const s = document.querySelector('[data-scan-r]');
  const vw = innerWidth, vh = innerHeight;
  const v = s.querySelector('video'); const rv = v.getBoundingClientRect();
  const visible = (e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05; };
  // La fenêtre : l'élément qui porte les coins.
  const f = s.querySelector('[data-scan-r-fenetre]') || s.querySelector('.vrm-rtv-viseur');
  const rf = f ? f.getBoundingClientRect() : null;
  // Le contenu de la vidéo à l'écran (object-fit : cover ⇒ l'image agrandie et centrée dans la boîte).
  const fit = getComputedStyle(v).objectFit;
  const W = v.videoWidth, H = v.videoHeight;
  let cont;
  if (fit === 'cover' || fit === 'contain') { const k = (fit === 'cover' ? Math.max : Math.min)(rv.width / W, rv.height / H); cont = { x: rv.left + (rv.width - W * k) / 2, y: rv.top + (rv.height - H * k) / 2, w: W * k, h: H * k }; }
  else cont = { x: rv.left, y: rv.top, w: rv.width, h: rv.height };   // fill : déformée
  // Les mots visibles (lettres seulement : « 2× » n'est pas un mot).
  const txt = []; const tw = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const e = n.parentElement; if (!e || !visible(e) || e.closest('[aria-hidden="true"]:not(.vrm-rtv-aide)') && !e.closest('button')) continue; if (e.closest('.sr-only, .vrm-rtv-cache')) continue; const t = n.textContent.trim(); if (t) txt.push(t); }
  const mots = txt.join(' ').split(/\s+/).filter((w) => /\p{L}/u.test(w));
  // Au-dessus de la caméra : tout élément visible (hors la fenêtre, ses coins et la vidéo) dont la boîte est dans le premier quart.
  const dessus = [...s.querySelectorAll('img, svg image, picture, [class*="logo" i], [data-logo], h1, h2')].filter(visible).map((e) => e.tagName + '.' + String(e.className).slice(0, 30));
  const boutons = [...s.querySelectorAll('button, input, a[href]')].filter(visible).map((e) => { const r = e.getBoundingClientRect(); return { q: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height), actif: e.getAttribute('aria-pressed'), ...(() => { const pv = e.querySelector('.vrm-rtv-pil') || e; const st = getComputedStyle(pv); const rp = pv.getBoundingClientRect(); return { fond: st.backgroundColor, bord: st.borderTopColor, bordL: parseFloat(st.borderTopWidth) || 0, pilH: Math.round(rp.height * 10) / 10, pilR: parseFloat(st.borderTopLeftRadius) || 0, pilTexte: parseFloat(st.fontSize) || 0 }; })(), pilule: !!e.closest('.vrm-rtv-outils') && (e.classList.contains('vrm-rtv-rond') || e.classList.contains('vrm-rtv-touche')), croix: e.hasAttribute('data-scan-r-fermer'), lampe: e.hasAttribute('data-scan-r-lampe'), zoom: e.hasAttribute('data-scan-r-zoom') }; });
  // Les éléments au-dessus du scanner, hors de lui (un logo de l'app posé par-dessus).
  const pts = [[vw / 2, 30], [40, 30], [vw - 40, 30], [vw / 2, 70], [vw / 2, vh / 2]];
  const etrangers = pts.map(([x, y]) => document.elementFromPoint(x, y)).filter((e) => e && !s.contains(e)).map((e) => e.tagName + '.' + String(e.className).slice(0, 30));
  // La croix : sa boîte, et ce qui est touché en son centre.
  const x = s.querySelector('[data-scan-r-fermer]'); const rx = x ? x.getBoundingClientRect() : null;
  const auCentre = rx ? document.elementFromPoint(rx.left + rx.width / 2, rx.top + rx.height / 2) : null;
  const tete = x && x.parentElement; const rt = tete && tete.getBoundingClientRect(); const stT = tete && getComputedStyle(tete), stX = x && getComputedStyle(x);
  const croix = rx && { l: rx.left, t: rx.top, r: rx.right, b: rx.bottom, w: rx.width, h: rx.height, dessus: !!(auCentre && x.contains(auCentre)), tete: rt && [rt.top, rt.height, stT.paddingTop, stT.paddingBottom, stT.marginTop].join('/'), marge: stX && [stX.marginTop, stX.transform, stX.position, stX.top].join('/') };
  // Les zones sûres, lues dans les règles du CSS (env() n'a pas de valeur hors d'un iPhone : on lit la règle).
  const regles = []; for (const f of document.styleSheets) { let rs; try { rs = f.cssRules; } catch (_) { continue; } const tour = (l) => { for (const r of l) { if (r.cssRules && !r.selectorText) tour(r.cssRules); else if (r.selectorText) regles.push(r); } }; tour(rs); }
  const sur = (sel, mot) => regles.some((r) => r.selectorText.split(',').map((t) => t.trim()).includes(sel) && r.style.cssText.includes(mot));
  const zonesSures = { haut: sur('.vrm-rtv-tete', 'safe-area-inset-top'), droite: sur('.vrm-rtv-tete', 'safe-area-inset-right'), bas: sur('.vrm-rtv-bas', 'safe-area-inset-bottom') };
  return { croix, zonesSures, vw, vh, rv: { l: rv.left, t: rv.top, r: rv.right, b: rv.bottom, w: rv.width, h: rv.height }, W, H, fit, cont, rf: rf && { l: rf.left, t: rf.top, w: rf.width, h: rf.height }, mots, dessus, boutons, etrangers, zone: s.getAttribute('data-scan-r-zone') };
});

const verifier = async (pg, nom, attenduLampe) => {
  const m = await mesure(pg);
  const couvre = m.cont.x <= 0.5 && m.cont.y <= 0.5 && m.cont.x + m.cont.w >= m.vw - 0.5 && m.cont.y + m.cont.h >= m.vh - 0.5;
  const boite = m.rv.l <= 0.5 && m.rv.t <= 0.5 && m.rv.r >= m.vw - 0.5 && m.rv.b >= m.vh - 0.5;
  dit(boite && couvre, `${nom} P1 : la vidéo et son image couvrent tout l’écran (aucune bande)`, JSON.stringify({ rv: m.rv, cont: m.cont, fit: m.fit, W: m.W, H: m.H }));
  // Sans object-fit (un moteur qui l'oublie), l'image remplit sa boîte : la boîte doit déjà avoir le rapport de l'image.
  const rapport = Math.abs(m.rv.w / m.rv.h - m.W / m.H) / (m.W / m.H);
  dit(rapport < 0.01, `${nom} P1b : la boîte de la vidéo a le rapport de l’image (rien ne dépend d’object-fit)`, JSON.stringify({ boite: (m.rv.w / m.rv.h).toFixed(3), image: (m.W / m.H).toFixed(3) }));
  const f = m.rf;
  dit(!!f && Math.abs(f.l + f.w / 2 - m.vw / 2) <= 2 && f.w > f.h * 1.6 && f.w >= m.vw * 0.7 && f.w <= m.vw - 24, `${nom} P2 : une fenêtre centrée, en paysage`, JSON.stringify(f));
  // P3 : la zone découpée par le lecteur, ramenée à l'écran.
  // Le lecteur WebAssembly lit à son rythme (lent sous swiftshader) : on attend qu'il ait fait le tour de ses zones.
  const cont = m.cont, k = cont.w / m.W;
  const egal = (a, b) => b && Math.abs(a.l - b.l) <= 3 && Math.abs(a.t - b.t) <= 3 && Math.abs(a.w - b.w) <= 3 && Math.abs(a.h - b.h) <= 3;
  let d = [], ecran = [];
  for (let i = 0; i < 40; i++) {
    d = await pg.evaluate(() => (window.__decoupes || []).slice());
    ecran = d.map((z) => ({ l: cont.x + z.sx * k, t: cont.y + z.sy * k, w: z.sw * k, h: z.sh * k }));
    if (d.length >= 4 && ecran.some((z) => egal(z, f))) break;
    await pg.waitForTimeout(500);
  }
  dit(d.length > 0 && ecran.some((z) => egal(z, f)), `${nom} P3 : la fenêtre à l’écran = la zone que le lecteur découpe (±3 px)`, JSON.stringify({ fenetre: f, zones: ecran.slice(0, 4).map((z) => Object.fromEntries(Object.entries(z).map(([a, b]) => [a, Math.round(b)]))) }));
  // Et aucune zone découpée ne déborde de ce qu'il voit (ce qu'on lit est à l'écran).
  dit(ecran.length > 0 && ecran.every((z) => (z.l >= -3 && z.t >= -3 && z.l + z.w <= m.vw + 3 && z.t + z.h <= m.vh + 3)
    // (1er janv. 2027) sauf la bande de la fenêtre, sur toute la largeur de l'image : un long code-barres qui la traverse et dépasse de l'écran.
    || (Math.abs(z.t - f.t) <= 3 && Math.abs(z.h - f.h) <= 3)), `${nom} P3b : rien n’est lu hors de l’écran, sauf ce qui traverse la fenêtre`, JSON.stringify(ecran.slice(0, 4)));
  dit(!m.dessus.length && !m.etrangers.length, `${nom} P4 : aucun logo, image ni titre au-dessus de la caméra`, JSON.stringify({ dessus: m.dessus, etrangers: m.etrangers }));
  dit(m.mots.length <= 6, `${nom} P5 : mots visibles ≤ 6`, `${m.mots.length} : ${m.mots.join(' ')}`);
  dit(m.boutons.length > 0 && m.boutons.every((x) => x.w >= 44 && x.h >= 44), `${nom} P6 : chaque bouton ≥ 44 px`, JSON.stringify(m.boutons.filter((x) => x.w < 44 || x.h < 44)));
  const lampe = m.boutons.filter((x) => x.lampe).length;
  dit(attenduLampe ? lampe === 1 : lampe === 0, `${nom} P7 : bouton lampe ${attenduLampe ? 'présent (lampe sue)' : 'absent (pas de lampe)'}`, JSON.stringify(m.boutons.map((x) => x.q)));
  const c = m.croix;
  dit(!!c && c.l >= 0 && c.t >= 0 && c.r <= m.vw && c.b <= m.vh && c.l > m.vw / 2 && c.t < m.vh * 0.15 && c.w >= 44 && c.h >= 44 && c.dessus, `${nom} P10 : la croix en haut à droite, entière, ≥ 44 px, rien par-dessus`, JSON.stringify(c));
  dit(m.zonesSures.haut && m.zonesSures.bas && m.zonesSures.droite, `${nom} P11 : la tête suit la zone sûre du haut (et de droite), le bas celle du bas`, JSON.stringify(m.zonesSures));
  contourActif(m, nom);
  return m;
};
const rgba = (c) => { const x = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!x) return null; return { r: +x[1], g: +x[2], b: +x[3], a: x[4] == null ? 1 : +x[4] }; };
// P9 « Contour actif » : les pilules (ronds et « Taper le n° ») — inactive = contour (fond ≤ 25 % d'opacité, filet
// ≥ 1 px à ≥ 40 %), active = remplie d'encre (fond ≥ 90 %, différent du fond des inactives).
const contourActif = (m, nom) => {
  const pil = m.boutons.filter((x) => x.pilule);
  const ina = pil.filter((x) => x.actif !== 'true'), act = pil.filter((x) => x.actif === 'true');
  const contour = (x) => { const f = rgba(x.fond), b = rgba(x.bord); return f && b && f.a <= 0.25 && Math.abs(x.bordL - 1) < 0.01 && b.a >= 0.2 && b.a <= 0.5; };
  dit(ina.length > 0 && ina.every(contour), `${nom} P9 : chaque pilule inactive est un contour`, JSON.stringify(ina.filter((x) => !contour(x))));
  if (act.length) {
    const plein = (x) => { const f = rgba(x.fond); return f && f.a >= 0.9; };
    dit(act.every(plein), `${nom} P9 : l’active est remplie d’encre (opaque)`, JSON.stringify(act));
  }
  // La maquette v3 : la pilule visible fait 34 px, ronde (rayon ≥ moitié), texte 13 px ; la croix comprise.
  const v3 = (x) => Math.abs(x.pilH - 34) <= 0.5 && x.pilR >= 17 && Math.abs(x.pilTexte - 13) < 0.01;
  const toutes = m.boutons.filter((x) => x.pilule || x.croix);
  dit(toutes.length > 0 && toutes.every(v3), `${nom} P9b : pilules v3 (34 px visibles, rondes, texte 13 px) dans une zone de 44 px`, JSON.stringify(toutes.filter((x) => !v3(x))));
};
// P12 aucun décalage : les boîtes de la vidéo, de la fenêtre, de la croix et des pilules ne bougent pas (ni avec le
// temps, ni quand une pilule s'allume). Mesuré à la main (WebKit n'a pas l'API layout-shift).
const boites = (pg) => pg.evaluate(() => {
  const s = document.querySelector('[data-scan-r]'); const o = {};
  const r = (k, e) => { if (!e) return; const b = e.getBoundingClientRect(); o[k] = [b.left, b.top, b.width, b.height].map((n) => Math.round(n * 10) / 10).join(','); };
  r('video', s.querySelector('video')); r('fenetre', s.querySelector('[data-scan-r-fenetre]')); r('croix', s.querySelector('[data-scan-r-fermer]'));
  [...s.querySelectorAll('.vrm-rtv-outils button')].forEach((e, i) => { r('outil' + i, e); r('pil' + i, e.querySelector('.vrm-rtv-pil')); });
  return o;
});
const sansDecalage = (nom, a, b) => { const d = Object.keys(a).filter((k) => a[k] !== b[k]); dit(Object.keys(a).length >= 4 && d.length === 0, `${nom} P12 : aucun décalage (${Object.keys(a).length} boîtes)`, JSON.stringify(d.map((k) => [k, a[k], b[k]]))); };

async function scene(nom, sombre, cam, fn) {
  if (!SCENES.includes(nom[0])) return;
  console.log(`\n— ${nom}`);
  const b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const o = await ouvrir(b, sombre, cam);
    await essaie(nom, () => fn(o));
    dit(o.errs.length === 0, `${nom} : aucune erreur d’app`, o.errs.join(' | ').slice(0, 300));
    await o.ctx.close();
  } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); }
  finally { await b.close(); }
}
const shot = async (pg, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, n + '.png'), timeout: 20000 }).catch((e) => console.log('  (capture ratée : ' + String(e.message).slice(0, 300) + ')')); } };

(async () => {
  try {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ absent : npm run build');
    // A — iPhone : la caméra arrière en PORTRAIT (720 × 1280), ni lampe ni zoom, sombre.
    await scene('A · 390 sombre · caméra portrait, sans lampe', true, { cw: 720, ch: 1280, lampe: false, zoom: false }, async ({ pg }) => {
      const b0 = await boites(pg);
      await verifier(pg, 'A', false);
      await pg.waitForTimeout(1500);
      sansDecalage('A (1,5 s plus tard)', b0, await boites(pg));
      await shot(pg, 'scanner-390-sombre');
      await pg.tap('[data-scan-r-fermer]');
      const ferme = await pg.waitForFunction(() => !document.querySelector('[data-scan-r]'), null, { timeout: 5000 }).then(() => true, () => false);
      dit(ferme, 'A P10 : toucher la croix ferme le scanner');
    });
    // B — caméra PAYSAGE (1280 × 720), lampe et zoom, clair : les ronds enfoncés, jamais une bulle blanche.
    await scene('B · 390 clair · caméra paysage, lampe et zoom', false, { cw: 1280, ch: 720, lampe: true, zoom: true }, async ({ pg }) => {
      await verifier(pg, 'B', true);
      await shot(pg, 'scanner-390-clair');
      const z = await pg.$('[data-scan-r-zoom]');
      dit(!!z, 'B P7 : le zoom présent (la caméra en a un)');
      const b0 = await boites(pg);
      if (await pg.$('[data-scan-r-lampe]')) { await pg.tap('[data-scan-r-lampe]', { force: true }); await pg.waitForTimeout(400); }
      if (z) { await pg.tap('[data-scan-r-zoom]', { force: true }); await pg.waitForTimeout(400); }
      // (1er janv. 2027) Les pilules ont fini de se remplir (un fondu) avant d'être jugées : 5 s au plus, jamais un délai fixe.
      await pg.waitForFunction(() => { const r = document.querySelector('[data-scan-r]'); return !!r && !r.getAnimations({ subtree: true }).some((x) => x.playState === 'running' && x.effect && Number.isFinite(x.effect.getComputedTiming().endTime)); }, null, { timeout: 5000 }).catch(() => {});
      sansDecalage('B (lampe et 2× allumés)', b0, await boites(pg));
      const m = await mesure(pg);
      const lampeB = m.boutons.find((x) => x.lampe);
      dit(!!lampeB && lampeB.actif === 'true', 'B P7 : la lampe touchée est active (aria-pressed)', JSON.stringify(lampeB));
      contourActif(m, 'B (lampe allumée)');
      await shot(pg, 'scanner-390-clair-lampe');
    });
    // C — un code lu et trouvé (la paire N°124), en rafale (rien ne s'ouvre seul : la capture voit l'éclair) : vibration courte, la fenêtre s'allume.
    await scene('C · 390 sombre · un code trouvé', true, { cw: 720, ch: 1280, lampe: false, zoom: false, detecteur: 'VRM-124', rafale: true }, async ({ pg }) => {
      const vu = await pg.waitForFunction(() => { const f = document.querySelector('[data-scan-r-flash]'); return f && f.getAttribute('data-scan-r-flash') === '1'; }, null, { timeout: 15000, polling: 20 }).then(() => true, () => false);
      await shot(pg, 'scanner-390-sombre-trouve');
      const v = await pg.evaluate(() => window.__vibre.slice());
      dit(vu, 'C P8 : la fenêtre s’allume au code trouvé');
      dit(v.length >= 1 && (typeof v[0] === 'number' ? v[0] <= 60 : false), 'C P8 : une vibration courte', JSON.stringify(v));
    });
    // D — (31 déc., Julien : « ça fait un petit carré, après ça zoome, ça fait un gros carré dégueulasse ») la caméra change de taille en
    // s'allumant : à l'écran, UNE seule taille et UNE seule boîte, dès la première image vue ; rien d'autre que du noir avant.
    await scene('D · 390 sombre · la caméra change de taille en s’allumant', true, { cw: 720, ch: 1280, lampe: false, zoom: false, saute: true }, async ({ pg }) => {
      await pg.waitForFunction(() => window.__vues.length > 8, null, { timeout: 25000 }).catch(() => {});
      await pg.waitForTimeout(700);
      const d = await pg.evaluate(() => ({ vues: [...new Set(window.__vues)], n: window.__vues.length, attentes: [...new Set(window.__attentes)], fond: getComputedStyle(document.querySelector('.vrm-rtv-vue')).backgroundColor }));
      dit(d.n > 8 && d.vues.length === 1 && /^720x1280@/.test(d.vues[0]), 'D P13 : une seule taille vue, dès la première image', JSON.stringify(d));
      dit(d.fond === 'rgb(0, 0, 0)' && !d.attentes.includes('pastille'), 'D P13 : du noir pendant l’allumage, jamais la petite pastille « Ouverture… »', JSON.stringify(d));
      await shot(pg, 'scanner-390-allumage-fini');
    });
  } catch (e) { dit(false, 'banc', String(e.message || e)); }
  console.log(`\n${ok} ✅  ${ko} ❌`);
  srv.close();
  process.exit(ko ? 1 : 0);
})();
