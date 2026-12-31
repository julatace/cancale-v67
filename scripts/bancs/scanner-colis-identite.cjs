require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SCANNER UN COLIS : L'IDENTITÉ SEULE » (21 déc., scanner-colis) — src/ScannerRetrouver.jsx, src/retrouverColis.js,
//  src/scanner/BoutonScannerColis.jsx, le Menu (App.jsx `scannerColis`), src/natif/ecrans/Ventes.jsx, AchatsV3.jsx.
//  Julien : « je vise le code-barres d'un colis, VRM me montre l'article ». Règle (§5) : le n° lu ÉGAL à un n° connu, sinon
//  « Aucun colis connu avec ce numéro », le n° lu, « Copier » ; jamais une ressemblance.
//
//  La FAUSSE caméra de scripts/bancs/scanner-lecture.cjs (`getUserMedia` rend un canvas) filme des étiquettes Mondial Relay
//  INVENTÉES (scripts/_etiquettes-inventees.cjs : code de tri + Code 128 de 26 chiffres, générés par zxing-cpp), lues par le
//  VRAI lecteur de l'app (worker WebAssembly du vrai `dist/`). Aucune donnée réelle : 50 ventes au MÊME titre et à la même
//  photo (N°100 à N°149), un achat au point relais.
//  Exige (data-* seulement) :
//   A 390 sombre · Ventes → « Scanner » dans l'en-tête « À envoyer » ⇒ l'étiquette de LA vente 23 parmi 50 identiques ⇒ SA
//     fiche (N°123, titre, photo), qui RESTE à l'écran ;
//   B 390 sombre · Menu → « Scanner colis » (à côté de « Scanner photo ») ⇒ l'étiquette d'un n° à UN chiffre de celui de la
//     vente 23 ⇒ « aucun » (le n° lu montré, aucune fiche) ; « Copier » met CE n° dans le presse-papiers ;
//   C 1512 sombre · Achats → le scanner de l'écran (le même, `ouvrirRetrouver('achats')`) ⇒ un n° inconnu ⇒ « aucun », le n° lu ;
//     (« À retirer » porte déjà SON bouton « Scanner un colis à retirer » — aucun doublon n'y est posé) ;
//   D 390 sombre · caméra refusée ⇒ une ligne qui dit quoi faire, la saisie ouverte ; le n° de la vente 23 TAPÉ ⇒ SA fiche ;
//     le n° voisin tapé ⇒ « aucun » ;
//   E 390 sombre · hors ligne : l'index fusionné de ce que Ventes puis Achats ont lu (`vrm_scan_index`, sans code de retrait)
//     reconnaît LA vente 23 et dit de quand datent les données.
//  Partout : cibles ≥ 44 px, rien ne déborde, aucune erreur d'app.
//  Lancer : BANC_DIST=<dist> node scripts/bancs/scanner-colis-identite.cjs ; SHOTS=<dossier> ; LETTRES=ABCDE.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs'), http = require('http');
let PW;
try { PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); }
catch (_) { PW = require('playwright'); }
const { lancer, estWebkit } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const { scene: dessiner, ETIQUETTES } = require('../_etiquettes-inventees.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4766);
const SHOTS = process.env.SHOTS || '';
const LETTRES = process.env.LETTRES || 'ABCDE';
const MS = Date.now(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const jourDans = (j) => { const d = new Date(MS + j * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); } };

// ── Les données (INVENTÉES) ──────────────────────────────────────────────────
const N = 50, K = 23;
const TITRE = 'Nike Dunk Low panda';
const TX = (k) => String(15193000000 + k);
const MR = (k) => String(46000000 + k * 13);                    // n° Mondial Relay (8 chiffres)
const VOISIN = MR(K).slice(0, -1) + String((Number(MR(K).slice(-1)) + 1) % 10);   // UN chiffre de différence
const INCONNU = '77777777';
if (Array.from({ length: N }, (_, k) => MR(k)).includes(VOISIN)) throw new Error('le voisin est le n° d’une autre vente');
const TX_A = '16000000301', MR_A = '52718281', CODE_A = '483920';
const PHOTO = 'https://images1.vinted.net/t/b1/f800/x1.jpeg?s=x';   // la MÊME photo pour les 50 (aucune ressemblance ne trie)
const vente = (k) => ({ transaction_id: Number(TX(k)), title: TITRE, size_title: '42', user_login: `acheteur_${k}`, price: { amount: '50', currency_code: 'EUR' },
  status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(MS - J - k * 60000), photo: { url: PHOTO } });
const VENTES = Array.from({ length: N }, (_, k) => vente(k));
const NUMS = Object.fromEntries(VENTES.map((v, k) => [String(v.transaction_id), { numero: String(100 + k) }]));
const ACHATS = [{ transaction_id: Number(TX_A), conversation_id: 7301, title: 'New Balance 530 grise', size_title: '40', user_login: 'vendeur_1', price: { amount: '40', currency_code: 'EUR' },
  status: 'Colis déposé en point relais', transaction_user_status: 'needs_action', date: iso(MS - 5 * J), photo: { url: 'https://images1.vinted.net/t/b9/f800/x9.jpeg?s=x' } }];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const LIGNES = [
  ...VENTES.map((v, k) => ({ id: 'email_bord_' + v.transaction_id, data: { transaction: String(v.transaction_id), uid: '111', filename: `b-${k}.pdf`, modele: TITRE, article: TITRE, receivedAt: iso(MS - 3600e3), suivi: MR(k), transporteur: 'mondialrelay', pdfB64: PDF_B64 } })),
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(MS), payload: { my_orders: VENTES } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(MS), payload: { my_orders: ACHATS } } },
  { id: `email_track_mondialrelay_${MR_A}`, data: { type: 'suivi', carrier: 'mondialrelay', suivi: MR_A, transaction: TX_A, status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: `Votre colis ${MR_A} est disponible`, receivedAt: iso(MS - 0.3 * J), emailAt: iso(MS - 0.3 * J), arriveLe: iso(MS - 0.3 * J), code: CODE_A,
    lieu: 'Point relais inventé, 35990 Cancale', limite: jourDans(4), consigne: false, account: 'compte_test' } },
];

// ── Le serveur de l'app ──────────────────────────────────────────────────────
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
const photoSvg = () => '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#dfe3e8"/><path d="M60 250 C80 190 150 175 190 200 C230 222 285 205 330 232 C352 246 346 282 306 284 L84 284 C62 284 52 268 60 250 Z" fill="rgba(30,34,40,.62)"/></svg>';

// ── La fausse caméra (dans la page), celle de scanner-lecture : un canvas qui montre `__scene` (vide puis l'étiquette).
function camera({ images, cw, ch, refus }) {
  window.__vibre = []; try { navigator.vibrate = (m) => { window.__vibre.push(m); return true; }; } catch (_) {}
  try { delete window.BarcodeDetector; } catch (_) {}
  window.__scene = 'vide';
  const donnees = {};
  const vers = (b64) => { const bin = atob(b64); const im = new ImageData(cw, ch); for (let i = 0; i < bin.length; i++) { const g = bin.charCodeAt(i), j = i * 4; im.data[j] = im.data[j + 1] = im.data[j + 2] = g; im.data[j + 3] = 255; } return im; };
  let toile = null, tic = 0;
  const peindre = () => {
    const c = toile.getContext('2d');
    const k = window.__scene; if (!donnees[k] && images[k]) donnees[k] = vers(images[k]);
    if (donnees[k]) c.putImageData(donnees[k], 0, 0);
    c.fillStyle = (tic++ % 2) ? '#5c5c5c' : '#5d5d5d'; c.fillRect(0, ch - 2, 2, 2);
  };
  const flux = () => { if (!toile) { toile = document.createElement('canvas'); toile.width = cw; toile.height = ch; peindre(); setInterval(peindre, 100); } return toile.captureStream(10); };
  const md = navigator.mediaDevices || {};
  if (!navigator.mediaDevices) { try { Object.defineProperty(navigator, 'mediaDevices', { value: md, configurable: true }); } catch (_) {} }
  window.__pistes = [];
  md.getUserMedia = async (k) => {
    if (refus) throw new DOMException('refusé', 'NotAllowedError');
    if (!k || !k.video) throw new DOMException('pas de vidéo', 'NotFoundError');
    const st = flux(); window.__pistes.push(...st.getTracks()); return st;
  };
  md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'banc', label: 'Caméra du banc', groupId: 'banc' }];
}

// `etatBase` : { horsLigne } — E : la page rechargée « hors ligne » (navigator.onLine faux, la base injoignable).
async function ouvrir(b, vp, sombre, cam, tab, etatBase = { horsLigne: false }) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, ...(tel ? { isMobile: !estWebkit, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ sombre: s, nums }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
      localStorage.setItem('vrm_numerotation', JSON.stringify({ archive: 'B', coupure: '2026-10-09T00:00:00Z' }));
      localStorage.setItem('vinted_sale_overrides', JSON.stringify(nums));
      localStorage.removeItem('vrm_scan_rafale');
      if (sessionStorage.getItem('banc_hors_ligne') === '1') Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false });
    } catch (_) {}
  }, { sombre: !!sombre, nums: NUMS });
  await pg.addInitScript(camera, cam);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (/images1\.vinted\.net\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg() });
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    if (/nominatim\.openstreetmap\.org/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    return ['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    if (etatBase.horsLigne) return route.abort('internetdisconnected');
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    // Règle §4 : une ligne lourde (bordereau avec PDF) n'est jamais lue en `select=data` par le scanner — noté ici.
    if (sel === 'data' && /email_bord_/.test(u)) window_selectData.push(u.slice(0, 160));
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
  await pg.route('**/api/**', (r) => (etatBase.horsLigne ? r.abort('internetdisconnected') : r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' })));
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const window_selectData = [];

function lireEtat() {
  const s = document.querySelector('[data-scan-r]');
  const a = (q, k) => { const e = document.querySelector(q); return e ? e.getAttribute(k) : null; };
  const f = document.querySelector('[data-scan-r-fiche]');
  return { ouvert: !!s, camera: s ? s.getAttribute('data-scan-r-camera') : null, resultat: a('[data-scan-r-resultat]', 'data-scan-r-resultat') || '',
    fiche: f ? f.getAttribute('data-scan-r-fiche') : null, num: f ? f.getAttribute('data-scan-r-num') : null,
    titre: f ? !!(f.querySelector('[data-scan-r-titre]') || {}).textContent : false, photo: f ? !!f.querySelector('.vrm-rtv-photo img, .vrm-rtv-photo svg, .vrm-rtv-photo [style*="background"]') : false,
    aucun: a('[data-scan-c-aucun]', 'data-scan-c-aucun'), copier: a('[data-scan-c-copier]', 'data-scan-c-copier'), copie: a('[data-scan-c-copier]', 'data-scan-c-copier-etat'),
    perime: a('[data-scan-c-perime]', 'data-scan-c-perime'), auto: a('[data-scan-u-auto]', 'data-scan-u-auto'),
    choix: [...document.querySelectorAll('[data-scan-r-choix]')].map((e) => e.getAttribute('data-scan-r-choix')) };
}
const etat = (pg) => pg.evaluate(lireEtat);
const attendre = (pg, f, ms = 30000, arg) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
// Un résultat stable : ni l'attente, ni la recherche dans les étiquettes, ni le petit « inconnu » de la caméra seul.
const attendreResultat = (pg, ms = 30000) => attendre(pg, () => { const r = document.querySelector('[data-scan-r-resultat]'); return (r && r.getAttribute('data-scan-r-resultat') !== 'attente') || !!document.querySelector('[data-scan-u-inconnu]'); }, ms);
const cibles = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-scan-r] button, [data-scan-r] input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
  .map((e) => ({ q: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24) || e.tagName, h: Math.round(e.getBoundingClientRect().height) })));
const deborde = (pg) => pg.evaluate(() => { const s = document.querySelector('[data-scan-r]'); const w = window.innerWidth;
  const hors = s ? [...s.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest('.vrm-rtv-vue') && !e.closest('.vrm-rtv-viseur'); }).map((e) => String(e.className).slice(0, 30)) : [];
  return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, hors: hors.slice(0, 4) }; });
// (21 déc., revue du design) Des tuiles, pas des capsules : aucun élément de la feuille (ni le bandeau du code lu, ni l'indice)
// au rayon > 12 px — sauf le rond de fermeture et les diodes (≤ 12 px de côté). Aucun numéro coupé (« … » ou texte qui
// dépasse sa boîte). LE numéro rapproché écrit UNE fois à l'écran (le code brut, s'il diffère, est sous « Pourquoi ? »).
const formes = (pg, numero) => pg.evaluate((num) => {
  const s = document.querySelector('[data-scan-r]'); if (!s) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const zone = [...s.querySelectorAll('.vrm-rtv-feuille, .vrm-rtv-feuille *, .vrm-rtv-lu-bandeau, .vrm-rtv-lu-bandeau *, .vrm-rtv-aide-txt.is-indice')].filter(vis);
  const ronds = zone.filter((e) => { const r = e.getBoundingClientRect(); if (Math.min(r.width, r.height) <= 12 || e.matches('.vrm-rtv-feuille')) return false;
    const cs = getComputedStyle(e); return Math.max(...[cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius].map((v) => parseFloat(v) || 0)) > 12; })
    .map((e) => String(e.className || e.tagName).slice(0, 40) + ':' + getComputedStyle(e).borderTopLeftRadius);
  const coupes = [...s.querySelectorAll('*')].filter(vis).filter((e) => !e.closest('.vrm-rtv-vue, .vrm-rtv-viseur')).filter((e) => {
    const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
    if (/\d\s*…|…\s*\d/.test(t)) return true;
    const cs = getComputedStyle(e); return /\d{5}/.test(e.textContent || '') && e.children.length === 0 && (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 1;
  }).map((e) => String(e.className || e.tagName).slice(0, 30) + ':' + (e.textContent || '').slice(0, 30));
  const fois = num ? (s.innerText.match(new RegExp('(^|\\D)' + num + '(?!\\d)', 'g')) || []).length : null;
  return { ronds: ronds.slice(0, 5), coupes: coupes.slice(0, 5), fois };
}, numero);
const communs = async (pg, nom, numero = null) => {
  const c = await cibles(pg);
  dit(c.length > 0 && c.every((x) => x.h >= 44), `${nom} : cibles ≥ 44 px`, JSON.stringify(c.filter((x) => x.h < 44)));
  const d = await deborde(pg);
  dit(d.page <= 1 && !d.hors.length, `${nom} : rien ne déborde`, JSON.stringify(d));
  const f = await formes(pg, numero);
  dit(f && !f.ronds.length, `${nom} : des tuiles, aucune capsule (rayon ≤ 12 px dans la feuille, hors fermeture et diodes)`, JSON.stringify(f && f.ronds));
  dit(f && !f.coupes.length, `${nom} : aucun numéro coupé`, JSON.stringify(f && f.coupes));
  if (numero) dit(f && f.fois === 1, `${nom} : le numéro rapproché ${numero} écrit une seule fois`, JSON.stringify({ fois: f && f.fois }));
};
// L'entrée « Scanner » : présente, 44 px au doigt, et elle ouvre LE scanner.
const toucherEntree = async (pg, q, nom, ouvre = '[data-scan-r]') => {
  const vu = await attendre(pg, (s) => { const e = document.querySelector(s); return !!(e && e.getBoundingClientRect().height > 0); }, 30000, q);
  const h = vu ? await pg.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().height), q) : 0;
  dit(vu && h >= 44, `${nom} : l’entrée ${q} est là (≥ 44 px)`, JSON.stringify({ vu, h }));
  if (!vu) throw new Error('entrée absente : ' + q);
  await pg.waitForTimeout(800);
  await pg.click(q);
  dit(await attendre(pg, (s) => !!document.querySelector(s), 10000, ouvre), `${nom} : elle ouvre ${ouvre === '[data-scan-r]' ? 'le scanner de colis' : 'le choix du scanner'}`);
};

async function scene(b, lettre, nom, vp, sombre, cam, tab, fn, etatBase) {
  if (!LETTRES.includes(lettre)) return;
  console.log(`\n— ${lettre} · ${nom}`);
  const shot = async (pg, q) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `scanner-colis-identite-${lettre}-${nom}-${q}.png`) }).catch(() => {}); } };
  let o = null;
  await essaie(`${lettre} ${nom}`, async () => { o = await ouvrir(b, vp, sombre, cam, tab, etatBase); await fn(o, shot); });
  if (o) { dit(o.errs.length === 0, `${lettre} : aucune erreur d’app`, o.errs.join(' | ').slice(0, 300)); await o.ctx.close(); }
}

async function images(lab, { portrait = true } = {}) {
  const t = portrait ? { Wf: 720, Hf: 1280, cy: 0.46 } : { Wf: 1280, Hf: 720, cy: 0.5 };
  const vide = await dessiner(lab, { ...t, pxmm: 6, sansCodes: true });
  const code = await dessiner(lab, { ...t, pxmm: 6 });
  return { cw: t.Wf, ch: t.Hf, images: { vide: Buffer.from(vide.gris).toString('base64'), code: Buffer.from(code.gris).toString('base64') } };
}
const montrerCode = (pg) => pg.evaluate(() => { window.__scene = 'code'; });
const attendreImage = (pg) => attendre(pg, () => { const s = document.querySelector('[data-scan-r]'); return s && s.classList.contains('a-image'); }, 20000);
const tape = async (pg, n) => { await pg.fill('[data-scan-r-saisie]', n); await pg.press('[data-scan-r-saisie]', 'Enter'); };

(async () => {
  let b = null;
  try {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ absent : npm run build');
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--autoplay-policy=no-user-gesture-required'] });
    const TEL = { width: 390, height: 844 }, ORDI = { width: 1512, height: 900 };
    const bonne = 'vente:v:' + TX(K);

    // A — Ventes → « Scanner » de « À envoyer » ⇒ LA vente 23 parmi 50 identiques ; la fiche reste.
    await scene(b, 'A', '390-sombre', TEL, true, await images(ETIQUETTES.mondialrelay(MR(K))), 'ventes', async ({ pg }, shot) => {
      await pg.waitForSelector('[data-scc-groupe="envoyer"]', { timeout: 30000 }).catch(() => {}); await shot(pg, '0-entree');
      // « Scanner » sur la ligne du titre « À envoyer », à droite (pas une ligne de plus).
      const ligne = await pg.evaluate(() => { const b = document.querySelector('[data-scc-groupe="envoyer"]'), l = b && b.closest('[data-vn-v4-section="envoyer"]') && b.closest('[data-vn-v4-section="envoyer"]').querySelector('.n-v4-lab');
        if (!b || !l) return null; const rb = b.getBoundingClientRect(), rl = l.getBoundingClientRect(); return { meme: rb.top < rl.bottom && rb.bottom > rl.top, adroite: rb.left >= rl.right - 1 }; });
      dit(ligne && ligne.meme && ligne.adroite, 'A : « Scanner » est sur la ligne de « À envoyer », à droite', JSON.stringify(ligne));
      await toucherEntree(pg, '[data-scc-groupe="envoyer"]', 'A');
      await attendreImage(pg); await montrerCode(pg);
      dit(await attendreResultat(pg), 'A : un résultat');
      const e = await etat(pg);
      dit(e.resultat === 'un' && e.fiche === bonne && e.num === String(100 + K), `A : l’étiquette de la vente ${K} ⇒ SA fiche (N°${100 + K}) parmi ${N} au même titre et à la même photo`, JSON.stringify(e));
      dit(e.titre && e.photo, 'A : la fiche montre le titre et la photo', JSON.stringify({ titre: e.titre, photo: e.photo }));
      await pg.waitForTimeout(2200);
      const r = await etat(pg);
      dit(r.ouvert && r.fiche === bonne && !r.auto, 'A : ouverte depuis « À envoyer », la fiche RESTE à l’écran (rien ne part seul)', JSON.stringify({ ouvert: r.ouvert, fiche: r.fiche, auto: r.auto }));
      await shot(pg, '1-trouve');
      await communs(pg, 'A', MR(K));
    });

    // B — Menu → « Scanner colis » ⇒ un n° à UN chiffre de la vente 23 ⇒ « aucun », le n° lu, « Copier ».
    await scene(b, 'B', '390-sombre', TEL, true, await images(ETIQUETTES.mondialrelay(VOISIN)), 'menu', async ({ pg }, shot) => {
      // (31 déc., menu rangé) Les deux scanners sont derrière UNE tuile « Scanner » du Menu : la feuille les propose ensemble.
      await toucherEntree(pg, '[data-menu-choix="scanner"]', 'B', '[data-scc-menu]');
      const voisins = await attendre(pg, () => !!document.querySelector('[data-scc-menu]') && !!document.querySelector('[data-fgs-menu]'), 30000);
      const ordre = voisins ? await pg.evaluate(() => { const a = document.querySelector('[data-scc-menu]'), f = document.querySelector('[data-fgs-menu]'); return a.parentElement === f.parentElement || a.closest('ul, [role="list"], section') === f.closest('ul, [role="list"], section'); }) : false;
      dit(voisins && ordre, 'B : « Scanner colis » est à côté de « Scanner photo » dans le Menu', JSON.stringify({ voisins, ordre }));
      await shot(pg, '0-menu');
      await toucherEntree(pg, '[data-scc-menu]', 'B');
      await attendreImage(pg); await montrerCode(pg);
      dit(await attendreResultat(pg), 'B : un résultat');
      const e = await etat(pg);
      dit(!e.fiche && !e.choix.length && e.aucun === VOISIN, `B : ${VOISIN} (un chiffre de ${MR(K)}) ⇒ « aucun colis connu », le n° lu montré, aucune fiche`, JSON.stringify(e));
      dit(e.copier === VOISIN, 'B : « Copier » porte le n° lu', JSON.stringify({ copier: e.copier }));
      await pg.click('[data-scan-c-copier]');
      const copie = await attendre(pg, () => document.querySelector('[data-scan-c-copier]') && document.querySelector('[data-scan-c-copier]').getAttribute('data-scan-c-copier-etat') === 'ok', 5000);
      const presse = await pg.evaluate(() => navigator.clipboard.readText().catch(() => null));
      dit(copie && presse === VOISIN, 'B : « Copier » met CE n° dans le presse-papiers', JSON.stringify({ copie, presse }));
      await shot(pg, '1-aucun');
      await communs(pg, 'B', VOISIN);
    });

    // C — 1512 : Achats → le scanner de l'écran ⇒ un n° inconnu ⇒ « aucun ».
    await scene(b, 'C', '1512-sombre', ORDI, true, await images(ETIQUETTES.mondialrelay(INCONNU), { portrait: false }), 'achats', async ({ pg }, shot) => {
      await toucherEntree(pg, '[data-scan-retrouver-bouton="achats"]', 'C');
      await attendreImage(pg); await montrerCode(pg);
      dit(await attendreResultat(pg), 'C : un résultat');
      const e = await etat(pg);
      dit(!e.fiche && !e.choix.length && e.aucun === INCONNU && e.copier === INCONNU, `C : ${INCONNU} ⇒ « aucun colis connu », le n° lu, « Copier »`, JSON.stringify(e));
      await shot(pg, '1-aucun');
      await communs(pg, 'C', INCONNU);
    });

    // D — caméra refusée ⇒ la ligne qui dit quoi faire, la saisie ; le bon n° tapé ⇒ SA fiche ; le voisin ⇒ « aucun ».
    await scene(b, 'D', '390-sombre', TEL, true, { images: {}, cw: 8, ch: 8, refus: true }, 'menu', async ({ pg }, shot) => {
      await toucherEntree(pg, '[data-menu-choix="scanner"]', 'D', '[data-scc-menu]');
      await toucherEntree(pg, '[data-scc-menu]', 'D');
      const sans = await attendre(pg, () => document.querySelector('[data-scan-r]') && document.querySelector('[data-scan-r]').getAttribute('data-scan-r-camera') === 'sans', 10000);
      const p = await pg.evaluate(() => { const x = document.querySelector('[data-scan-r-sans-camera]'); const s = x && x.querySelector('.vrm-rtv-sanscam-sous'); const i = document.querySelector('[data-scan-r-saisie]');
        const lignes = s ? Math.round(s.getBoundingClientRect().height / (parseFloat(getComputedStyle(s).lineHeight) || 20)) : 0;
        return { raison: x && x.getAttribute('data-scan-r-sans-camera'), sous: !!(s && s.textContent.trim()), lignes, saisie: !!(i && i.getBoundingClientRect().height > 0) }; });
      dit(sans && p.raison === 'refus' && p.sous && p.lignes <= 1 && p.saisie, 'D : caméra refusée ⇒ UNE ligne qui dit quoi faire, la saisie ouverte', JSON.stringify(p));
      await shot(pg, '1-refus');
      await communs(pg, 'D (refus)');
      await tape(pg, MR(K).slice(0, 4) + ' ' + MR(K).slice(4));
      dit(await attendreResultat(pg), 'D : un résultat');
      let e = await etat(pg);
      dit(e.resultat === 'un' && e.fiche === bonne, `D : le n° de la vente ${K} tapé (avec une espace) ⇒ SA fiche`, JSON.stringify(e));
      await shot(pg, '2-tape');
      await communs(pg, 'D (tapé)', MR(K));
      await pg.click('[data-scan-r-autre]');
      await attendre(pg, () => !document.querySelector('[data-scan-r-resultat]'), 5000);
      await tape(pg, VOISIN);
      dit(await attendreResultat(pg), 'D : un résultat (voisin)');
      e = await etat(pg);
      dit(!e.fiche && e.aucun === VOISIN, `D : ${VOISIN} tapé ⇒ « aucun », jamais la vente ${K}`, JSON.stringify(e));
      await shot(pg, '3-voisin');
    });

    // E — l'index fusionné (Ventes puis Achats), puis hors ligne : LA vente 23, avec la date des données.
    {
      const base = { horsLigne: false };
      await scene(b, 'E', '390-sombre', TEL, true, await images(ETIQUETTES.mondialrelay(MR(K))), 'ventes', async ({ pg }, shot) => {
        // E1 en ligne : Ventes, puis Achats (sans recharger : chaque écran a SES sources) ⇒ l'index les FUSIONNE (et jamais un code
        // de retrait). L'index se nourrit seul (sources relues 8 s après l'arrivée d'un écran, puis toutes les 45 s).
        const aDans = (mr) => { try { const v = JSON.parse(localStorage.getItem('vrm_scan_index') || 'null'); return !!(v && v.l && v.l.some((e) => (e.suivis || []).includes(mr))); } catch (_) { return false; } };
        await pg.waitForSelector('[data-scc-groupe="envoyer"]', { timeout: 30000 });
        await pg.waitForTimeout(800);
        await pg.click('[data-scc-groupe="envoyer"]'); await pg.waitForSelector('[data-scan-r]', { timeout: 10000 });
        const gardeV = await attendre(pg, aDans, 70000, MR(K));
        await pg.keyboard.press('Escape'); await attendre(pg, () => !document.querySelector('[data-scan-r]'), 5000);
        await pg.evaluate(() => { const t = [...document.querySelectorAll('a, button, [role="tab"]')].filter((e) => (e.textContent || '').trim() === 'Achats' && e.getBoundingClientRect().top > window.innerHeight - 140).pop(); if (t) t.click(); });   // l'onglet du bas
        await pg.waitForSelector('[data-scan-retrouver-bouton="achats"]', { timeout: 30000 });
        await pg.waitForTimeout(800);
        await pg.click('[data-scan-retrouver-bouton="achats"]'); await pg.waitForSelector('[data-scan-r]', { timeout: 10000 });
        const gardeA = await attendre(pg, aDans, 70000, MR_A);
        const idx = await pg.evaluate(() => localStorage.getItem('vrm_scan_index') || '');
        dit(gardeV && gardeA && await pg.evaluate(aDans, MR(K)), 'E1 : en ligne, l’index du scanner est gardé sur l’appareil (ventes ET achats lus, fusionnés)', JSON.stringify({ gardeV, gardeA, debut: idx.slice(0, 100) }));
        dit(idx && !idx.includes(CODE_A) && !/"code"\s*:/.test(idx) && !/"lieu"\s*:/.test(idx), 'E1 : l’index ne garde ni code de retrait ni lieu (le coffre chiffré les garde)', idx.slice(0, 120));
        const at = (() => { try { return JSON.parse(idx).at; } catch (_) { return null; } })();
        // E2 le réseau tombe, l'app ouverte (au point relais) : navigator.onLine faux, la base et /api injoignables. Sur Achats,
        // où la source des ventes n'est PAS montée : seule l'index peut reconnaître la vente 23.
        // (Un démarrage à froid hors ligne reste sur l'écran de chargement : la coque attend la base — hors de ce lot.)
        await pg.keyboard.press('Escape'); await attendre(pg, () => !document.querySelector('[data-scan-r]'), 5000);
        base.horsLigne = true;
        await pg.evaluate(() => { Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false }); window.dispatchEvent(new Event('offline')); });
        dit(await pg.evaluate(() => navigator.onLine === false), 'E2 : la page est hors ligne');
        await toucherEntree(pg, '[data-scan-retrouver-bouton="achats"]', 'E2');
        await attendreImage(pg); await montrerCode(pg);
        dit(await attendreResultat(pg, 20000), 'E2 : un résultat hors ligne');
        const e = await etat(pg);
        dit(e.resultat === 'un' && e.fiche === bonne && e.num === String(100 + K), `E2 : hors ligne, l’index reconnaît LA vente ${K} (N°${100 + K})`, JSON.stringify(e));
        const atApres = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_scan_index')).at; } catch (_) { return null; } });
        dit(!!e.perime && (Number(e.perime) === Number(at) || Number(e.perime) === Number(atApres)), 'E2 : la date des données est dite (celle de l’index gardé)', JSON.stringify({ perime: e.perime, at, atApres }));
        await shot(pg, '1-hors-ligne');
        await communs(pg, 'E2', MR(K));
      }, base);
    }
    dit(window_selectData.length === 0, 'aucune ligne de bordereau lue en select=data (§4)', window_selectData.slice(0, 2).join(' | '));
  } catch (e) { dit(false, 'banc', String(e && e.stack || e).slice(0, 400)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} scanner-colis-identite : ${ok} conformes, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
