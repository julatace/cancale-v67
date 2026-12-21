require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE SCANNER LIT LES COLIS » (18 déc., lot scanner-colis) — src/ScannerRetrouver.jsx, src/ScannerColis.jsx,
//  src/lecteurCodes.worker.js, src/lecteurCodesOptions.js, src/design/scanner-retrouver.css.
//  Julien (vidéo iPhone, Aujourd'hui → icône scanner) : « c'est moche et en plus ça ne reconnaît pas les codes de retrait
//  et les numéros de suivi sur les colis » — l'image noire, puis une petite boîte, puis floue ; rien de lu.
//
//  Une FAUSSE caméra (`getUserMedia` rend le flux d'un canvas : le même chemin sous Chromium et sous WebKit) qui filme des
//  étiquettes INVENTÉES dessinées par scripts/_etiquettes-inventees.cjs (codes générés par zxing-cpp, n° inventés), lues
//  par le VRAI lecteur de l'app (worker WebAssembly du vrai `dist/`). Données inventées : une vente, deux achats.
//  Exige (data-* et styles calculés) :
//   A 390 sombre · avant l'image, la vidéo est cachée (aucun noir ni petite boîte) puis montrée ; l'étiquette d'un
//     transporteur (DataMatrix de tri À CÔTÉ du Code 128 S10) ⇒ LA vente de ce n° ; coche + vibration ;
//   B 390 clair · le code de retrait en QR affiché EN NÉGATIF (téléphone en mode sombre) ⇒ L'achat de ce code (pas son sosie) ;
//   C 390 sombre · la découpe `createImageBitmap` de la vidéo rend une image NOIRE (défaut de moteur) ⇒ le lecteur passe
//     par le canvas et lit quand même : le Code 128 Mondial Relay (26 chiffres, code de tri au-dessus) ⇒ L'achat ;
//   D 390 clair · caméra refusée ⇒ le panneau (raison, geste, « Réessayer »), la saisie ouverte qui accepte le code de
//     retrait ⇒ l'achat ;
//   E/F 1512 sombre et clair · l'étiquette du transporteur ⇒ la vente.
//  Partout : cibles ≥ 44 px, rien ne déborde, aucun orange, aucune erreur d'app.
//  Lancer : BANC_DIST=<dist> node scripts/bancs/scanner-lecture.cjs ; SHOTS=<dossier> pour les captures ; LETTRES=ABC ;
//  BANC_CPU=6 ralentit le processeur de la page (CDP) comme un téléphone lent ou une machine de CI chargée.
//  (21 déc.) Une VENTE trouvée s'ouvre seule au bout d'1 s (OUVERTURE_MS, voulu : entrée universelle) sauf « Rester ici ».
//  Le banc touchait « Rester ici » par un clic Playwright APRÈS avoir vu le résultat : sur une CI chargée, plus d'1 s passait
//  entre les deux, la fiche partait, le scanner se fermait, et A tombait (3 rouges). Désormais : « Rester ici » est touché
//  DANS la page dès qu'il paraît (observateur de mutations, avant tout minuteur), et l'état du résultat est relevé à
//  l'INSTANT où il paraît — plus aucune course contre l'horloge (règle 5).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs'), http = require('http');
let PW;
try { PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); }
catch (_) { PW = require('playwright'); }
const { lancer, estWebkit } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const { scene: dessiner, ETIQUETTES, s10 } = require('../_etiquettes-inventees.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4762);
const SHOTS = process.env.SHOTS || '';
const LETTRES = process.env.LETTRES || 'ABCDEF';
const CPU = Number(process.env.BANC_CPU || 1);
const MS = Date.now(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const jourDans = (j) => { const d = new Date(MS + j * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); } };

// ── Les données (INVENTÉES) ──────────────────────────────────────────────────
const TX_V = '15193000777', S10_V = s10('20481736');                  // une vente, son bordereau Chronopost (S10 inventé)
const TX_A1 = '16000000301', MR_A1 = '52718281', CODE_A1 = '483920';  // un achat Mondial Relay au point, son code de retrait
const TX_A2 = '16000000302', MR_A2 = '52718282', CODE_A2 = '483921';  // son SOSIE (code voisin d'un chiffre)
const url = (k) => `https://images1.vinted.net/t/b${k}/f800/x${k}.jpeg?s=x`;
const VENTES = [{ transaction_id: Number(TX_V), title: 'Nike Dunk Low panda', size_title: '42', user_login: 'acheteur_1', price: { amount: '80', currency_code: 'EUR' },
  status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(MS - J), photo: { url: url(1) } }];
const achat = (tx, titre, k) => ({ transaction_id: Number(tx), conversation_id: 7300 + k, title: titre, size_title: '40', user_login: 'vendeur_' + k, price: { amount: '40', currency_code: 'EUR' },
  status: 'Colis déposé en point relais', transaction_user_status: 'needs_action', date: iso(MS - 5 * J), photo: { url: url(10 + k) } });
const ACHATS = [achat(TX_A1, 'New Balance 530 grise', 1), achat(TX_A2, 'New Balance 530 grise', 2)];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const suivi = (mr, tx, code) => ({ id: `email_track_mondialrelay_${mr}`, data: { type: 'suivi', carrier: 'mondialrelay', suivi: mr, transaction: tx, status: 'available', statusLabel: 'Arrivé au point de retrait',
  subject: `Votre colis ${mr} est disponible`, receivedAt: iso(MS - 0.3 * J), emailAt: iso(MS - 0.3 * J), arriveLe: iso(MS - 0.3 * J), code,
  lieu: 'Point relais inventé, 35260 Cancale', limite: jourDans(4), consigne: false, account: 'compte_test' } });
const LIGNES = [
  { id: 'email_bord_' + TX_V, data: { transaction: TX_V, uid: '111', filename: 'b-1.pdf', modele: 'Nike Dunk Low panda', article: 'Nike Dunk Low panda', receivedAt: iso(MS - 3600e3), suivi: S10_V, transporteur: 'chronopost', pdfB64: PDF_B64 } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(MS), payload: { my_orders: VENTES } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(MS), payload: { my_orders: ACHATS } } },
  suivi(MR_A1, TX_A1, CODE_A1), suivi(MR_A2, TX_A2, CODE_A2),
];

// ── Le serveur de l'app et de la base ────────────────────────────────────────
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#dfe3e8"/><path d="M60 250 C80 190 150 175 190 200 C230 222 285 205 330 232 C352 246 346 282 306 284 L84 284 C62 284 52 268 60 250 Z" fill="rgba(30,34,40,.62)"/><text x="200" y="120" font-size="90" text-anchor="middle" fill="rgba(0,0,0,.35)" font-family="sans-serif">${k}</text></svg>`;

// ── La fausse caméra (dans la page) : `getUserMedia` rend un canvas qui montre l'image `__scene` (vide puis l'étiquette).
function camera({ images, cw, ch, refus, noir, delai }) {
  window.__vibre = []; try { navigator.vibrate = (m) => { window.__vibre.push(m); return true; }; } catch (_) {}
  try { delete window.BarcodeDetector; } catch (_) {}
  window.__scene = 'vide';
  // C : la découpe `createImageBitmap` d'une VIDÉO rend une image noire (le défaut simulé) ; le reste est intact.
  if (noir) {
    const cib = window.createImageBitmap.bind(window);
    window.__noirs = 0;
    window.createImageBitmap = function (src, ...a) { if (src && src.tagName === 'VIDEO') { window.__noirs += 1; const w = Math.max(1, Math.round(a[2] || src.videoWidth)), h = Math.max(1, Math.round(a[3] || src.videoHeight)); return cib(new ImageData(w, h)); } return cib(src, ...a); };
  }
  const donnees = {};
  const vers = (b64) => { const bin = atob(b64); const im = new ImageData(cw, ch); for (let i = 0; i < bin.length; i++) { const g = bin.charCodeAt(i), j = i * 4; im.data[j] = im.data[j + 1] = im.data[j + 2] = g; im.data[j + 3] = 255; } return im; };
  let toile = null, tic = 0;
  const peindre = () => {
    const c = toile.getContext('2d');
    const k = window.__scene; if (!donnees[k] && images[k]) donnees[k] = vers(images[k]);
    if (donnees[k]) c.putImageData(donnees[k], 0, 0);
    c.fillStyle = (tic++ % 2) ? '#5c5c5c' : '#5d5d5d'; c.fillRect(0, ch - 2, 2, 2);   // une image neuve à chaque fois
  };
  const flux = () => { if (!toile) { toile = document.createElement('canvas'); toile.width = cw; toile.height = ch; peindre(); setInterval(peindre, 100); } return toile.captureStream(10); };
  const md = navigator.mediaDevices || {};
  if (!navigator.mediaDevices) { try { Object.defineProperty(navigator, 'mediaDevices', { value: md, configurable: true }); } catch (_) {} }
  const gum0 = md.getUserMedia ? md.getUserMedia.bind(md) : null;
  window.__pistes = []; window.__gum = 0;
  md.getUserMedia = async (k) => {
    window.__gum += 1;
    if (refus) throw new DOMException('refusé', 'NotAllowedError');
    if (!k || !k.video) throw new DOMException('pas de vidéo', 'NotFoundError');
    if (delai) await new Promise((r) => setTimeout(r, delai));
    const st = typeof HTMLCanvasElement.prototype.captureStream !== 'function' && gum0 ? await gum0(k) : flux();
    window.__pistes.push(...st.getTracks()); return st;
  };
  md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'banc', label: 'Caméra du banc', groupId: 'banc' }];
}

async function ouvrir(b, vp, sombre, cam) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, ...(tel ? { isMobile: !estWebkit, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  if (CPU > 1 && !estWebkit) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); }
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ sombre: s }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
      localStorage.setItem('vrm_numerotation', JSON.stringify({ archive: 'B', coupure: '2026-10-09T00:00:00Z' }));
      localStorage.removeItem('vrm_scan_rafale');
    } catch (_) {}
  }, { sombre: !!sombre });
  await pg.addInitScript(camera, cam);
  await pg.addInitScript((c) => { window.__codeRetrait = c; }, CODE_A1);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    const m = /images1\.vinted\.net\/t\/b(\d+)\//.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(Number(m[1])) });
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    // (18 déc., train) le repli du géocodage (Nominatim) : servi vide ici aussi, jamais le vrai hôte (garde réseau).
    if (/nominatim\.openstreetmap\.org/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    return ['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MS), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => (r.data[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  if (tel) { await pg.waitForSelector('[data-n-tete-scanner]', { timeout: 30000 }); await pg.waitForTimeout(1500); await pg.click('[data-n-tete-scanner]'); }
  else {
    await pg.waitForSelector('[data-n-laterale] [data-nav-compte]', { timeout: 30000 }); await pg.waitForTimeout(1500);
    await pg.click('[data-n-laterale] [data-nav-compte]'); await pg.waitForSelector('[data-n-menu-compte] [data-n-tete-scanner]', { timeout: 8000 });
    await pg.click('[data-n-menu-compte] [data-n-tete-scanner]');
  }
  await pg.waitForSelector('[data-scan-r]', { timeout: 10000 });
  return { ctx, pg, errs };
}

function lireEtat() {
  const s = document.querySelector('[data-scan-r]');
  const a = (q, k) => { const e = document.querySelector(q); return e ? e.getAttribute(k) : null; };
  const v = s && s.querySelector('video');
  return { ouvert: !!s, camera: s ? s.getAttribute('data-scan-r-camera') : null, resultat: a('[data-scan-r-resultat]', 'data-scan-r-resultat') || '',
    fiche: a('[data-scan-r-fiche]', 'data-scan-r-fiche'), achat: a('[data-scan-a-fiche]', 'data-scan-a-fiche') || a('[data-scan-r-cle]', 'data-scan-r-cle'),
    code: a('[data-scan-r-code]', 'data-scan-r-code'),
    // (18 déc., Julien : « ça ne sert à rien de montrer le code de retrait si on scanne le colis ») : ce que la FICHE montre du retrait.
    retraitMontre: (() => { const f = document.querySelector('[data-scan-r-fiche]'); if (!f) return null;
      const r = []; if (f.querySelector('[data-scan-r-code], [data-scan-r-retrait]')) r.push('bloc'); if (f.querySelector('[data-scan-r-bandeau="afaire"]')) r.push('a-retirer');
      const vis = [...f.querySelectorAll('*')].filter((x) => !x.children.length && x.offsetParent !== null).map((x) => x.textContent || '').join(' ');
      if (vis.replace(/\s/g, '').includes(window.__codeRetrait || '\u0000')) r.push('code-ecrit'); return r; })(),
    image: !!(s && s.classList.contains('a-image')), opaciteVideo: v ? Number(getComputedStyle(v).opacity) : null,
    flash: a('[data-scan-r-flash]', 'data-scan-r-flash'), coche: (() => { const c = s && s.querySelector('.vrm-rtv-coche'); return c ? Number(getComputedStyle(c).opacity) : null; })(),
    vibre: (window.__vibre || []).length, noirs: window.__noirs || 0,
    gum: window.__gum || 0, vivantes: (window.__pistes || []).filter((t) => t.readyState === 'live').length };
}
const etat = (pg) => pg.evaluate(lireEtat);
// L'état relevé à l'INSTANT où le résultat paraît (observateur de mutations : il passe avant tout minuteur de l'app) ;
// `rester` : « Rester ici » touché dès qu'il paraît, comme un doigt déjà posé — la fiche ne part pas seule.
const guetterResultat = (pg, rester) => pg.evaluate(({ lire, rester: r }) => {
  const lireEtat = (0, eval)('(' + lire + ')');
  window.__instant = null; window.__resteTouche = false; window.__flashVu = null;
  const voir = () => {
    const x = document.querySelector('[data-scan-r-resultat]');
    if (!window.__instant && x && x.getAttribute('data-scan-r-resultat') !== 'attente') window.__instant = lireEtat();
    // Le cadre qui s'allume (l'effet qui suit le résultat, 650 ms) : relevé quand il s'allume, pas après.
    if (!window.__flashVu && window.__instant && document.querySelector('[data-scan-r-flash="1"]')) window.__flashVu = lireEtat();
    const b = r && !window.__resteTouche && document.querySelector('[data-scan-u-rester]');
    if (b) { window.__resteTouche = true; b.click(); }
  };
  const obs = new MutationObserver(voir); obs.observe(document.documentElement, { subtree: true, childList: true, attributes: true });
  window.__finGuet = () => obs.disconnect();
}, { lire: lireEtat.toString(), rester: !!rester });
const ficheEnMain = (e, lettre) => dit(Array.isArray(e.retraitMontre) && e.retraitMontre.length === 0, `${lettre} : colis d'achat scanné ⇒ ni code de retrait, ni point, ni « à retirer » sur la fiche`, JSON.stringify(e.retraitMontre));
const attendre = (pg, f, ms = 30000) => pg.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
const attendreResultat = (pg, ms = 30000) => attendre(pg, () => { const r = document.querySelector('[data-scan-r-resultat]'); return r && r.getAttribute('data-scan-r-resultat') !== 'attente'; }, ms);
const cibles = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-scan-r] button, [data-scan-r] input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
  .map((e) => ({ q: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24) || e.tagName, h: Math.round(e.getBoundingClientRect().height) })));
const deborde = (pg) => pg.evaluate(() => { const s = document.querySelector('[data-scan-r]'); const w = window.innerWidth;
  const hors = s ? [...s.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest('.vrm-rtv-vue') && !e.closest('.vrm-rtv-viseur'); }).map((e) => String(e.className).slice(0, 30)) : [];
  return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, hors: hors.slice(0, 4) }; });
const sansOrange = (pg) => pg.evaluate(() => {
  const hsl = (c) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m || (m[4] != null && Number(m[4]) < 0.05)) return null; const [r, g, b] = [m[1], m[2], m[3]].map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2, d = mx - mn; if (d < 0.08) return null; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return { h, s }; };
  const out = [];
  for (const e of document.querySelectorAll('[data-scan-r] *')) { const st = getComputedStyle(e); for (const k of ['color', 'backgroundColor', 'borderTopColor']) { const x = hsl(st[k]); if (x && x.s > 0.35 && ((x.h >= 20 && x.h <= 50) || (x.h >= 260 && x.h <= 300))) out.push(k + ':' + st[k] + ' ' + String(e.className).slice(0, 24)); } }
  return out.slice(0, 4);
});
const communs = async (pg, nom) => {
  const c = await cibles(pg);
  dit(c.length > 0 && c.every((x) => x.h >= 44), `${nom} : cibles ≥ 44 px`, JSON.stringify(c.filter((x) => x.h < 44)));
  const d = await deborde(pg);
  dit(d.page <= 1 && !d.hors.length, `${nom} : rien ne déborde`, JSON.stringify(d));
  const o = await sansOrange(pg);
  dit(!o.length, `${nom} : ni orange ni violet`, JSON.stringify(o));
};

async function scene(b, lettre, nom, vp, sombre, cam, fn) {
  if (!LETTRES.includes(lettre)) return;
  console.log(`\n— ${lettre} · ${nom}`);
  const shot = async (pg, q) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `scanner-lecture-${lettre}-${nom}-${q}.png`) }).catch(() => {}); } };
  let o = null;
  await essaie(`${lettre} ${nom}`, async () => {
    o = await ouvrir(b, vp, sombre, cam);
    await fn(o, shot);
  });
  if (o) { dit(o.errs.length === 0, `${lettre} : aucune erreur d’app`, o.errs.join(' | ').slice(0, 300)); await o.ctx.close(); }
}

// Les images de la caméra (gris, base64) : portrait 720 × 1280 (téléphone), paysage 1280 × 720 (ordinateur).
async function images(lab, { portrait = true, inverse = false } = {}) {
  const t = portrait ? { Wf: 720, Hf: 1280, cy: 0.46 } : { Wf: 1280, Hf: 720, cy: 0.5 };
  const vide = await dessiner(lab, { ...t, pxmm: 6, sansCodes: true, inverse });
  const code = await dessiner(lab, { ...t, pxmm: 6, inverse });
  return { cw: t.Wf, ch: t.Hf, images: { vide: Buffer.from(vide.gris).toString('base64'), code: Buffer.from(code.gris).toString('base64') } };
}
const montrerCode = (pg) => pg.evaluate(() => { window.__scene = 'code'; });

(async () => {
  let b = null;
  try {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ absent : npm run build');
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--autoplay-policy=no-user-gesture-required'] });
    const TEL = { width: 390, height: 844 }, ORDI = { width: 1512, height: 900 };
    const transp = ETIQUETTES.transporteur(S10_V);

    const vise = async (o, shot, nom) => {
      const { pg } = o;
      // (le fondu dure 0,32 s : la vidéo doit finir opaque)
      const montre = await attendre(pg, () => { const s = document.querySelector('[data-scan-r]'); const v = s && s.querySelector('video'); return s && s.classList.contains('a-image') && v && Number(getComputedStyle(v).opacity) > 0.95; }, 20000);
      const e = await etat(pg);
      dit(montre && e.opaciteVideo > 0.95, `${nom} : l’image arrivée, la vidéo se montre`, JSON.stringify(e));
      await pg.waitForTimeout(500); await shot(pg, '1-vise');
      await communs(pg, nom + ' (vise)');
    };
    const trouveVente = async (o, shot, nom, rester = false) => {
      const { pg } = o;
      await guetterResultat(pg, rester);
      await montrerCode(pg);
      dit(await attendreResultat(pg), `${nom} : un résultat`);
      // L'état à l'instant du résultat (avant que la fiche d'une vente parte seule, 1 s plus tard, si on n'est pas resté).
      const e = (await attendre(pg, () => !!window.__instant, 5000)) ? await pg.evaluate(() => window.__instant) : await etat(pg);
      dit(e.resultat === 'un' && e.fiche === 'vente:v:' + TX_V, `${nom} : DataMatrix de tri + Code 128 S10 ⇒ LA vente de ce n°`, JSON.stringify(e));
      const fl = (await attendre(pg, () => !!window.__flashVu, 5000)) ? await pg.evaluate(() => window.__flashVu) : await etat(pg);
      const vibre = (await etat(pg)).vibre;
      dit(vibre >= 1 && fl.fiche === 'vente:v:' + TX_V && (fl.flash === '1' || fl.coche > 0.5), `${nom} : retour net (vibration, cadre allumé, coche)`, JSON.stringify({ vibre, flash: fl.flash, coche: fl.coche }));
      if (rester) {
        // « Rester ici » touché ⇒ la fiche ne part plus : le scanner reste ouvert sur LA vente, même après le délai d'ouverture.
        await pg.waitForTimeout(1500);
        const r = await etat(pg);
        dit(await pg.evaluate(() => window.__resteTouche) && r.ouvert && r.fiche === 'vente:v:' + TX_V, `${nom} : « Rester ici » ⇒ le scanner reste sur la vente`, JSON.stringify({ ouvert: r.ouvert, fiche: r.fiche }));
      }
      await pg.evaluate(() => window.__finGuet && window.__finGuet());
      await pg.waitForTimeout(450); await shot(pg, '2-trouve');
    };

    // A — 390 sombre : rien avant l'image (caméra lente), puis l'étiquette du transporteur ⇒ la vente.
    {
      const im = await images(transp);
      await scene(b, 'A', '390-sombre', TEL, true, { ...im, delai: 1500 }, async (o, shot) => {
        const { pg } = o;
        await pg.waitForTimeout(400);
        const avant = await etat(pg);
        dit(!avant.image && avant.opaciteVideo === 0, 'A : avant l’image, la vidéo est cachée (ni noir ni petite boîte)', JSON.stringify(avant));
        await shot(pg, '0-demarrage');
        await vise(o, shot, 'A');
        // L'app dessous vit (données, onglets) : le scanner ne doit PAS rouvrir la caméra à chaque rendu.
        await pg.waitForTimeout(2500);
        const g = await etat(pg);
        dit(g.gum === 1 && g.vivantes === 1, 'A : UN seul flux de caméra pendant la visée (jamais rouvert)', JSON.stringify({ gum: g.gum, vivantes: g.vivantes }));
        // L'app passe en arrière-plan : la caméra est rendue au système ; au retour, elle revient.
        await pg.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
        await pg.waitForTimeout(600);
        const h = await etat(pg);
        dit(h.vivantes === 0, 'A : app en arrière-plan ⇒ aucune piste de caméra vivante', JSON.stringify({ vivantes: h.vivantes }));
        await pg.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
        const revenue = await attendre(pg, () => (window.__pistes || []).filter((t) => t.readyState === 'live').length === 1, 10000);
        dit(revenue, 'A : de retour au premier plan ⇒ la caméra revient (une piste)', JSON.stringify((await etat(pg)).vivantes));
        await trouveVente(o, shot, 'A', true);
        const t = await etat(pg);
        dit(t.vivantes === 0, 'A : un code lu et trouvé ⇒ la caméra est coupée (l’image figée reste)', JSON.stringify({ vivantes: t.vivantes }));
        await pg.click('[data-scan-r-autre]');
        const rouverte = await attendre(pg, () => (window.__pistes || []).filter((t) => t.readyState === 'live').length === 1, 10000);
        dit(rouverte, 'A : « Scanner un autre colis » ⇒ la caméra reprend');
        await pg.click('[data-scan-r-fermer]');
        await attendre(pg, () => !document.querySelector('[data-scan-r]'), 5000);
        await pg.waitForTimeout(400);
        const f = await etat(pg);
        dit(!f.ouvert && f.vivantes === 0, 'A : la croix ⇒ aucune piste de caméra vivante (le témoin de l’iPhone s’éteint)', JSON.stringify({ ouvert: f.ouvert, vivantes: f.vivantes, pistes: f.gum }));
      });
    }
    // B — 390 clair : le code de retrait en QR NÉGATIF ⇒ l'achat de ce code (jamais son sosie).
    {
      const im = await images(ETIQUETTES.retrait(CODE_A1), { inverse: true });
      await scene(b, 'B', '390-clair', TEL, false, im, async (o, shot) => {
        const { pg } = o;
        await vise(o, shot, 'B');
        await montrerCode(pg);
        dit(await attendreResultat(pg), 'B : un résultat');
        const e = await etat(pg);
        dit(e.resultat === 'un' && /a:16000000301/.test(e.fiche || e.achat || '') && !/16000000302/.test(JSON.stringify(e)), 'B : code de retrait en QR négatif ⇒ L’achat de ce code, pas son sosie', JSON.stringify(e));
        ficheEnMain(e, 'B');
        await pg.waitForTimeout(450); await shot(pg, '2-trouve');
        await communs(pg, 'B (trouvé)');
      });
    }
    // C — 390 sombre : `createImageBitmap(video)` rend du noir ⇒ le canvas prend le relais ; Mondial Relay ⇒ l'achat.
    {
      const im = await images(ETIQUETTES.mondialrelay(MR_A1));
      await scene(b, 'C', '390-sombre', TEL, true, { ...im, noir: true }, async (o, shot) => {
        const { pg } = o;
        await attendre(pg, () => { const s = document.querySelector('[data-scan-r]'); return s && s.classList.contains('a-image'); }, 20000);
        await montrerCode(pg);
        dit(await attendreResultat(pg, 30000), 'C : un résultat malgré la découpe noire');
        const e = await etat(pg);
        dit(e.resultat === 'un' && /a:16000000301/.test(e.fiche || e.achat || ''), 'C : Code 128 Mondial Relay (26 chiffres) ⇒ L’achat de ce n°', JSON.stringify(e));
        ficheEnMain(e, 'C');
        await pg.waitForTimeout(450); await shot(pg, '2-trouve');
      });
    }
    // D — 390 clair : caméra refusée ⇒ le panneau ; la saisie accepte le code de retrait ⇒ l'achat.
    await scene(b, 'D', '390-clair', TEL, false, { images: {}, cw: 8, ch: 8, refus: true }, async (o, shot) => {
      const { pg } = o;
      const sans = await attendre(pg, () => document.querySelector('[data-scan-r]') && document.querySelector('[data-scan-r]').getAttribute('data-scan-r-camera') === 'sans', 10000);
      const p = await pg.evaluate(() => { const x = document.querySelector('[data-scan-r-sans-camera]'); const i = document.querySelector('[data-scan-r-saisie]');
        return { raison: x && x.getAttribute('data-scan-r-sans-camera'), titre: x && (x.querySelector('.vrm-rtv-sanscam-titre') || {}).textContent, reessayer: !!document.querySelector('[data-scan-r-reessayer]'), saisie: !!i, place: i && i.getAttribute('placeholder') }; });
      dit(sans && p.raison === 'refus' && p.titre && p.titre.split(/\s+/).length <= 8 && p.reessayer && p.saisie, 'D : caméra refusée ⇒ ce qui se passe, le geste, « Réessayer », la saisie ouverte', JSON.stringify(p));
      await pg.waitForTimeout(300); await shot(pg, '1-refus');
      await communs(pg, 'D (refus)');
      await pg.fill('[data-scan-r-saisie]', CODE_A1); await pg.press('[data-scan-r-saisie]', 'Enter');
      dit(await attendreResultat(pg), 'D : un résultat');
      const e = await etat(pg);
      dit(e.resultat === 'un' && /a:16000000301/.test(e.fiche || e.achat || ''), 'D : le code de retrait TAPÉ ⇒ l’achat', JSON.stringify(e));
      ficheEnMain(e, 'D');
      await shot(pg, '2-tape');
    });
    // E/F — 1512 sombre et clair : l'étiquette du transporteur (webcam en paysage) ⇒ la vente.
    {
      const im = await images(transp, { portrait: false });
      for (const [l, sombre] of [['E', true], ['F', false]]) {
        await scene(b, l, '1512-' + (sombre ? 'sombre' : 'clair'), ORDI, sombre, im, async (o, shot) => { await vise(o, shot, l); await trouveVente(o, shot, l); });
      }
    }
  } catch (e) { dit(false, 'banc', String(e && e.stack || e).slice(0, 400)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} scanner-lecture : ${ok} conformes, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
