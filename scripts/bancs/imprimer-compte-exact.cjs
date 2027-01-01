// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE BOUTON « IMPRIMER » COMPTE EXACTEMENT CE QUI EST COCHÉ ET CE QUI PART (17 nov., chasse-bugs)
//        node scripts/bancs/imprimer-compte-exact.cjs — après `npm run build` (BANC_PORT, BANC_DIST, SHOTS)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, capture de Ventes à l'ordinateur : « regarde ici il y a 4 bordereaux de sélectionné » — trois ventes
// et un RETOUR cochés, le bouton disait « Imprimer les 3 bordereaux » (+ une pastille « + 1 retour ») et
// « 2 colis n'y sont pas · Choisir » sans dire lesquels. Les quatre partaient dans le même PDF.
// Données INVENTÉES (dépôt public), forme du banc impression-retours :
//   · 3 ventes à poster AVEC bordereau (N°40, 41, 42), 1 vente SANS bordereau (N°43, décochée d'office) ;
//   · 1 retour d'achat (9501, N°31) avec son bordereau, coché d'office.
// Exige, à 1512 (clair) et 390 tactile (clair) :
//   C1 le nombre écrit sur le bouton « Imprimer » = ventes cochées + retours cochés (4), et « dont 1 retour » ;
//   C2 (1512) ce nombre = les cases cochées à l'écran ;
//   C3 le lien « Choisir » NOMME ce qui n'y est pas : « N°43 attend son bordereau » ;
//   C4 un toucher ⇒ le PDF porte exactement ce nombre d'étiquettes (4) ;
//   C5 Ma journée (même base) : « Imprimer les 4 bordereaux · dont 1 retour ».
const path = require('path');
const fs = require('fs'), http = require('http'), os = require('os');
const { pathToFileURL } = require('url');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const PDFJS = fs.existsSync(path.join(NM, 'pdfjs-dist')) ? path.join(NM, 'pdfjs-dist') : '/opt/npm-tools/node_modules/pdfjs-dist';
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (4700 + Math.floor(Math.random() * 600));
const SHOTS = process.env.SHOTS || '';
const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const dansH = (h) => new Date(MAINTENANT + h * H).toISOString();
const PH = (c) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${c}"/></svg>`);
const T = 'Nike Dunk Low noir taille 42', TV = 'Asics Gel 1130 43';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).replace(/\s+/g, ' ').slice(0, 3000)); } };

async function lignes() {
  const { PDFDocument, StandardFonts, rgb } = require(path.join(NM, 'pdf-lib'));
  const pdf = async (t) => { const d = await PDFDocument.create(); const p = d.addPage([595.28, 841.89]); const f = await d.embedFont(StandardFonts.Helvetica);
    p.drawRectangle({ x: 300, y: 430, width: 260, height: 380, borderWidth: 1, borderColor: rgb(0, 0, 0), color: rgb(1, 1, 1) }); p.drawText('ETIQUETTE ' + t, { x: 320, y: 780, size: 14, font: f }); p.drawText('Mondial Relay', { x: 320, y: 760, size: 10, font: f });
    return Buffer.from(await d.save()).toString('base64'); };
  const achat = (tx, title, eur, status, h, extra = {}) => ({ transaction_id: tx, title, price: { amount: String(eur), currency_code: 'EUR' }, status, transaction_user_status: 'completed', date: ilYaH(h), photo: { url: PH('#636366') }, ...extra });
  const vente = (tx, title, h) => ({ transaction_id: tx, title, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', conversation_id: '2461867' + tx, date: ilYaH(h), price: { amount: '70.0', currency_code: 'EUR' },
    // (9 déc.) Une photo qui ne vient pas (adresse absente du serveur) : la vignette d'Aujourd'hui v4 doit porter le N°, jamais rester vide.
    ...(tx === 9421 ? { photo: { url: `http://localhost:${PORT}/__photo-absente.jpg` } } : {}) });
  const V = [[9420, 'Asics Gel 1130 43', '40'], [9421, 'Puma Suede bleu 41', '41'], [9422, 'Converse Chuck 70 noir 40', '42'], [9423, 'Vans Old Skool 39', '43']];
  const nums = { i9501: { numero: '31', title: T, auto: false, buyFromId: '9501' } };
  for (const [tx, ti, n] of V) nums['i' + tx] = { numero: n, title: ti, auto: false };
  const L = [
    { id: 'main', data: { vinted_annonce_numeros: nums, vinted_used_numeros: [31, 40, 41, 42, 43] } },
    { id: 'harvest_111_orders_purchased', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [achat(9501, T, 45.9, 'Retour initié', 120, { seller: 'vendeuse_dunk' })] } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: V.map(([tx, ti], i) => vente(tx, ti, 10 + i)) } } },
    { id: 'harvest_111_listings', data: { capturedAt: ilYaH(0.2), payload: { items: [], pagination: { total_entries: 0 } } } },
    { id: 'email_bordretour_9501', data: { type: 'bordereau-retour', sens: 'achat', transaction: '9501', suivi: '82000501', dateLimite: '', dateLimiteIso: dansH(30), article: T, uid: '111', account: 'compte_a', filename: 'Bon-Retour-Vinted-9501.pdf', pdfB64: await pdf('RETOUR9501'), receivedAt: ilYaH(20) } },
    { id: 'transp_mondialrelay_82000501', data: { suivi: '82000501', carrier: 'mondialrelay', etat: 'en_route', libelle: 'Étiquette créée', etatAt: ilYaH(3), lu: ilYaH(2) } },
  ];
  for (const [tx, ti] of V) {
    L.push({ id: 'harvest_111_txn_' + tx, data: { capturedAt: ilYaH(1), payload: { transaction: { id: tx, item_id: 'i' + tx } } } });
    if (tx !== 9423) L.push({ id: 'email_bord_' + tx, data: { transaction: String(tx), uid: '111', filename: `bordereau-${tx}.pdf`, modele: ti, article: ti, receivedAt: ilYaH(2), pdfB64: await pdf(String(tx)), suivi: '81000' + String(tx).slice(1) } });
  }
  return L;
}

async function lirePdf(b64) {
  const pdfjs = await import(pathToFileURL(path.join(PDFJS, 'legacy', 'build', 'pdf.mjs')).href);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(Buffer.from(b64, 'base64')), verbosity: 0 }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); out.push((await p.getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' ')); }
  return out;
}
// Le texte qui accompagne une étiquette : sa page, et la fiche qui la suit (une page sans ETIQUETTE).
const blocDe = (pages, code) => { const i = pages.findIndex((t) => t.includes('ETIQUETTE ' + code)); if (i < 0) return null; const suite = pages[i + 1] && !/ETIQUETTE/.test(pages[i + 1]) ? pages[i + 1] : ''; return (pages[i] + ' ' + suite).replace(/ETIQUETTE \S+/g, ''); };

const RENDU = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#888"><div id="p" style="display:flex;gap:12px;padding:12px;flex-wrap:wrap"></div>
<script type="module">import * as m from '/__pdfjs/pdf.min.mjs'; m.GlobalWorkerOptions.workerSrc='/__pdfjs/pdf.worker.min.mjs';
window.rendre = async (b64) => { const o = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const d = await m.getDocument({ data: o }).promise;
for (let i = 1; i <= d.numPages; i++) { const pg = await d.getPage(i); const v = pg.getViewport({ scale: 1.1 }); const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.style.background = '#fff';
document.getElementById('p').appendChild(c); await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; } return d.numPages; }; window.pret = true;</script>`;
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/__rendu') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(RENDU); }
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = f.startsWith('/__pdfjs/') ? path.join(PDFJS, 'build', path.basename(f)) : path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let x = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg];
    out[alias] = x == null ? null : (/->>/.test(src) && typeof x !== 'object' ? String(x) : x);
  }
  return out;
};
const reDe = (motif) => new RegExp('^' + motif.replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');

// `ios` : l'iPhone de Julien (Safari) — l'app y prend SES chemins (`estIOS` : aucune visionneuse réservée au toucher, le PDF
// s'ouvre par le bouton de la modale).
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
async function ouvrir(b, { vp, sombre = false, ROWS, tab = 'ventes', graines = null, brut = null, ios = false, retrait = null, colis = null }) {
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: vp, colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), ...(ios ? { userAgent: UA_IPHONE, deviceScaleFactor: 3 } : {}) });
  const pg = await ctx.newPage();
  if (Number(process.env.IC_CPU) > 1) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.IC_CPU) }); }
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const main = ROWS.find((r) => r.id === 'main').data;
  await pg.addInitScript(({ s, m, g, r }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair'));
      if (!sessionStorage.getItem('banc_init')) { sessionStorage.setItem('banc_init', '1'); localStorage.setItem('vrm_imprimante', JSON.stringify('normale'));
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros));
        for (const [k, v] of Object.entries(g || {})) localStorage.setItem(k, JSON.stringify(v));
        for (const [k, v] of Object.entries(r || {})) localStorage.setItem(k, String(v));
        // le design de l'app (pas le DOM d'avant que _garde-reseau sert aux bancs sans choix) : la garde a déjà parlé pour CE chargement
        if (r && r.vrm_design_v2 === '1') localStorage.removeItem('vrm_banc_dom_ancien'); }
    } catch (_) {}
    window.open = () => null; window.print = () => {};
  }, { s: sombre, m: main, g: graines, r: brut });
  // (11 déc.) La liste « retirer partout » posée par le banc (la chaîne d'identité est jugée par audit-retirer-partout*) ; une
  // publication de l'app ne la remplace pas.
  if (retrait) await pg.addInitScript((l) => { try { const S = Storage.prototype, poser = S.setItem; S.setItem = function (k, v) { if (k === 'vrm_retirer_partout' && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); }; poser.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l)); localStorage.removeItem('vrm_retrait_fini_vu'); } catch (_) {} }, retrait);
  // (20 déc.) La publication des colis À EXPÉDIER de Ventes (`vrm_colis_aposter`, §11) posée par le banc : « Imprimer le bordereau »
  // de la feuille « Retirée partout » ne vient que pour un N° qui y est (src/retrait/aMontrer.js `impressionProposee`).
  if (colis) await pg.addInitScript((c) => { try { const S = Storage.prototype, poser = S.setItem; S.setItem = function (k, v) { if (k === 'vrm_colis_aposter' && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); }; poser.call(localStorage, 'vrm_colis_aposter', JSON.stringify(c)); } catch (_) {} }, colis);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /vinted\.(net|fr|com)/i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', (r) => {
    const n = path.basename(new URL(r.request().url()).pathname);
    const f = path.join(PDFJS, 'build', n.replace(/\.js$/, '.mjs'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
  });
  await pg.addInitScript((port) => { import(`http://localhost:${port}/__pdfjs/pdf.min.mjs`).then((m) => { m.GlobalWorkerOptions.workerSrc = `http://localhost:${port}/__pdfjs/pdf.worker.min.mjs`; window.pdfjsLib = { ...m, GlobalWorkerOptions: { workerSrc: '' }, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } }; }).catch(() => {}); }, PORT);
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const ou = /[?&]or=\(([^)]*)\)/.exec(u);
    if (ou && /id\.like\./.test(ou[1])) { const res = ou[1].split(',').map((x) => /^id\.like\.(.+)$/.exec(x.trim())).filter(Boolean).map((m) => reDe(m[1])); return j(ROWS.filter((r) => res.some((re) => re.test(r.id))).map(forme)); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = reDe(lk[1]); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // (1er janv. 2027) L'offre est LUE : depuis le 31 déc. (a33208ad28, « une étiquette n'imprime JAMAIS un N° pas sûr : elle attend puis demande »), sans
  // offre lue l'impression demande d'abord — jugé par audit-tampon-attend. Ce banc-ci juge ce qui part, chez un vendeur dont l'offre est connue.
  await pg.route(/\/api\/.*mode=abonnement/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, acces: true, statut: 'active', configure: true, plan: 'illimite', droits: { calculs: true } }) }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded', timeout: 120000 });   // machine chargée : une ouverture lente n'est pas un défaut
  if (tab === 'ventes') await pg.waitForFunction(() => document.body.innerText.includes('N°40'), null, { timeout: 45000 }).catch(() => {});
  // Les compteurs publiés par l'écran (`vrm_colis_prets`, `vrm_colis_aposter`) et le bouton : attendus, jamais lus trop tôt.
  await pg.waitForFunction(() => !!localStorage.getItem('vrm_colis_prets') && !!localStorage.getItem('vrm_colis_aposter') && !!document.querySelector('[data-colis-barre-btn="imprimer"]'), null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
}
const compteurs = (pg) => pg.evaluate(() => {
  const lis = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const b = [...document.querySelectorAll('[data-colis-barre-btn="imprimer"]')].map((x) => x.getAttribute('data-impr-lot'));
  const p = lis('vrm_colis_prets'), a = lis('vrm_colis_aposter');
  return { boutons: b.join(','), lot: p && p.lot, prets: p && p.prets, total: p && p.total, aposter: a == null ? null : JSON.stringify(a && (a.n != null ? a.n : a.total != null ? a.total : a)) };
});
const rougeIci = (pg, sel) => pg.evaluate((s) => {
  const el = document.querySelector(s); if (!el) return null;
  const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c) || [, ''])[1].split(',').map((x) => parseFloat(x));
  return [...el.querySelectorAll('*'), el].some((x) => { const cs = getComputedStyle(x); return [cs.color, cs.backgroundColor, cs.borderTopColor].some((c) => { const [r, g, b2, a] = rgb(c); return a !== 0 && r > 190 && g < 90 && b2 < 90; }); });
}, sel);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = async (pg, nom) => { if (SHOTS) { try { await pg.screenshot({ path: path.join(SHOTS, `imprimer-compte-${nom}.png`), fullPage: false, timeout: 60000 }); } catch (_) {} } };

// Ce qui est au point du clic d'un bouton (le centre), et ses ancêtres `inert` / désactivés.
const quiCouvre = (pg, sel) => pg.evaluate((s) => {
  const b = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length); if (!b) return { bouton: null };
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const nomDe = (e) => e ? (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 4).join('.') : '') + [...e.attributes].filter((a) => /^data-/.test(a.name)).slice(0, 4).map((a) => `[${a.name}=${a.value.slice(0, 30)}]`).join('')) : null;
  const ici = document.elementFromPoint(x, y);
  let inert = null; for (let e = b; e; e = e.parentElement) if (e.inert || e.hasAttribute('inert')) { inert = nomDe(e); break; }
  const pile = []; for (let e = ici; e && pile.length < 6; e = e.parentElement) pile.push(nomDe(e) + ' z=' + getComputedStyle(e).zIndex + ' pe=' + getComputedStyle(e).pointerEvents);
  return { rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vue: [innerWidth, innerHeight], dedans: !!ici && (ici === b || b.contains(ici)), ici: pile, inert, desactive: b.disabled, pe: getComputedStyle(b).pointerEvents };
}, sel);
// Le bouton se touche-t-il PARTOUT ? Cinq points (le centre, les milieux des bords haut et bas rentrés de 4 px, les milieux des
// côtés rentrés d'une demi-hauteur — un bouton rond ne se touche pas dans ses coins) : ce qui est au point doit être le bouton ou
// un de ses enfants. Rend la liste de ce qui le recouvre (vide = touchable partout).
const recouvert = (pg, sel) => pg.evaluate((s) => {
  const b = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length); if (!b) return ['(pas de bouton)'];
  const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.min(r.height / 2, r.width / 4);
  const pts = [[cx, cy], [cx, r.top + 4], [cx, r.bottom - 4], [r.left + d, cy], [r.right - d, cy]];
  const out = [];
  for (const [x, y] of pts) { const e = document.elementFromPoint(x, y); if (!e || !(e === b || b.contains(e))) out.push(e ? (e.tagName.toLowerCase() + '.' + String(e.className || '').trim().split(/\s+/).slice(0, 2).join('.') + (e.closest('[role="status"]') ? '[status]' : '')) : '(hors écran)'); }
  return [...new Set(out)];
}, sel);
// (11 déc.) Une pastille d'état (« 15 changements en attente », `role=status`, fixe) visible pendant que l'aperçu est ouvert :
// au point de son centre, c'est l'aperçu (ou son voile) qu'on doit toucher, jamais la pastille. Rend ce qui est dessus.
const pastilleDevant = (pg) => pg.evaluate(() => {
  const out = [];
  for (const p of document.querySelectorAll('.n-v4-pastille, .vrm-maj')) {
    const r = p.getBoundingClientRect(); if (!r.width || getComputedStyle(p).visibility === 'hidden') continue;
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (e && (e === p || p.contains(e))) out.push(p.className + ' « ' + p.textContent.trim().slice(0, 40) + ' »');
  }
  return out;
});
const nombreDe = (s) => { const m = /(\d+)/.exec(String(s || '')); return m ? Number(m[1]) : null; };
(async () => {
  let b;
  try {
    await new Promise((r) => srv.listen(PORT, r));
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    b = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const ROWS = await lignes();
    for (const vp of [{ width: 1512, height: 950 }, { width: 390, height: 844 }]) {
      const nom = String(vp.width);
      if (process.env.IC_VUES && !process.env.IC_VUES.split(',').includes(nom)) continue;
      console.log('── ' + nom);
      const o = await ouvrir(b, { vp, ROWS });
      const { pg } = o;
      await pg.waitForSelector('[data-lot-retour]', { timeout: 20000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      await shot(pg, `${nom}-avant`);
      // (24 nov., main-vert) Ventes natif (src/natif/ecrans/Ventes.jsx) : le bouton « Imprimer » porte ses nombres en data-*
      // (`data-impr-lot` ventes, `data-impr-retours-coches` retours) ; cases `data-vn-coche` (`data-vn-coche-on`) et `data-retour-coche`.
      const sel = vp.width > 600 ? '[data-vv-pied] [data-colis-barre-btn="imprimer"], [data-colis-barre-btn="imprimer"][data-impr-retours-coches]' : '[data-colis-barre-btn="imprimer"]';
      const m = await pg.evaluate((s) => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const bt = [...document.querySelectorAll(s)].find(vis);
        const choisir = [...document.querySelectorAll('[data-lot-ouvrir]')].find(vis);
        return { texte: bt ? bt.innerText.replace(/\s+/g, ' ').trim() : null, ventesCochees: [...document.querySelectorAll('[data-vv-coche-on="1"], [data-vn-coche-on="1"]')].filter(vis).length,
          retoursCoches: [...document.querySelectorAll('[data-lot-retour][data-coche="1"]')].filter(vis).length + [...document.querySelectorAll('[data-retour-coche]')].filter((c) => vis(c) && (c.checked || (c.querySelector && c.querySelector('input:checked')))).length,
          cases: document.querySelectorAll('[data-vv-coche], [data-vn-coche]').length,
          nRetoursBouton: bt ? bt.getAttribute('data-impr-retours-coches') : null,
          choisir: choisir ? choisir.innerText.replace(/\s+/g, ' ').trim() : null };
      }, sel);
      const n = nombreDe(m.texte);
      dit(n === 4 && (/dont 1 retour/.test(m.texte || '') || m.nRetoursBouton === '1'), `${nom} : C1 le bouton compte les 3 ventes ET le retour cochés (« 4 … dont 1 retour »)`, JSON.stringify(m));
      if (m.cases) dit(n === m.ventesCochees + m.retoursCoches, `${nom} : C2 le nombre du bouton = les cases cochées à l’écran (${m.ventesCochees} + ${m.retoursCoches})`, JSON.stringify(m));
      // (24 nov., main-vert) Ventes natif : « Choisir » est une rangée du menu « ⋯ » (`data-vn-plus`, gestes rangés) ; on l'ouvre,
      // on lit la rangée, on la referme (attendue partie, jamais un délai seul).
      if (vp.width > 600 && !m.choisir && await pg.locator('[data-vn-plus]').filter({ visible: true }).count()) {
        await pg.locator('[data-vn-plus]').filter({ visible: true }).first().click().catch(() => {});
        await pg.waitForFunction(() => [...document.querySelectorAll('[data-lot-ouvrir]')].some((e) => e.getClientRects().length), null, { timeout: 8000 }).catch(() => {});
        m.choisir = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-lot-ouvrir]')].find((x) => x.getClientRects().length); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; });
        await pg.keyboard.press('Escape').catch(() => {});
        await pg.waitForFunction(() => ![...document.querySelectorAll('[data-lot-ouvrir]')].some((e) => e.getClientRects().length), null, { timeout: 8000 }).catch(() => {});
      }
      if (vp.width > 600) dit(/N°43 attend son bordereau/.test(m.choisir || ''), `${nom} : C3 « Choisir » nomme ce qui n’y est pas (N°43 attend son bordereau)`, JSON.stringify(m.choisir));
      await essaie(`${nom} : C4 ce qui part`, async () => {
        const bt = pg.locator(sel).filter({ visible: true }).first();
        await bt.scrollIntoViewIfNeeded().catch(() => {});
        if (vp.width < 600) await bt.tap(); else await bt.click();
        const ap = await pg.waitForSelector('[data-impr-apercu="pret"] [data-impr-apercu-imprimer]:not([disabled])', { timeout: 60000 }).then(() => true).catch(() => false);
        // (11 déc.) Un clic refusé DIT ce qui recouvre le bouton (l'élément au point du clic, `inert`, désactivé) — en CI on
        // ne voyait que « visible, enabled and stable - s… ».
        if (ap) { const pd = await pastilleDevant(pg); dit(!pd.length, `${nom} : C4 l’aperçu ouvert passe devant la pastille d’état (elle ne prend pas le doigt)`, JSON.stringify(pd)); }
        if (ap) { const rc = await recouvert(pg, '[data-impr-apercu-imprimer]'); dit(!rc.length, `${nom} : C4 « Imprimer » de l’aperçu se touche partout (rien posé dessus)`, JSON.stringify(rc)); }
        if (ap) { try { await pg.click('[data-impr-apercu-imprimer]', { timeout: 30000 }); } catch (e) { await shot(pg, `${nom}-clic-refuse`); throw new Error(e.message + ' ‖ au point du clic : ' + JSON.stringify(await quiCouvre(pg, '[data-impr-apercu-imprimer]'))); } }
        await pg.waitForSelector('[data-visionneuse-pdf="pret"]', { timeout: 30000 }).catch(() => {});
        const b64 = await pg.evaluate(async () => { const f = document.querySelector('[data-visionneuse-cadre]'); if (!f) return null; const r = await fetch(f.src); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]); return btoa(s); });
        dit(!!b64, `${nom} : C4 le PDF du lot s’ouvre`);
        if (!b64) return;
        const pages = await lirePdf(b64);
        const etiquettes = pages.filter((t) => /ETIQUETTE \S+/.test(t)).length;
        dit(etiquettes === n, `${nom} : C4 le PDF porte autant d’étiquettes que le bouton le disait (${etiquettes} pour ${n})`, JSON.stringify(pages.map((t) => (/ETIQUETTE \S+/.exec(t) || [''])[0])));
        await shot(pg, `${nom}-pdf`);
      });
      dit(!o.errs.length, `${nom} : aucune erreur de page`, o.errs.join(' | ').slice(0, 300));
      await o.ctx.close();
      // C5 Ma journée (même base, le même nombre).
      const j = await ouvrir(b, { vp, ROWS, tab: 'journee' });
      await j.pg.waitForSelector('[data-sj-imprimer]', { timeout: 30000 }).catch(() => {});
      await j.pg.waitForTimeout(1500);
      const tj = await j.pg.evaluate(() => { const e = [...document.querySelectorAll('[data-sj-imprimer]')].find((x) => x.getClientRects().length); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; });
      dit(nombreDe(tj) === 4 && /dont 1 retour/.test(tj || ''), `${nom} : C5 Ma journée dit le même nombre (« Imprimer les 4 bordereaux · dont 1 retour »)`, JSON.stringify(tj));
      await shot(j.pg, `${nom}-journee`);
      await j.ctx.close();
      {
        // Le design v4 (`vrm_design_v2`, posé comme chez Julien) en SOMBRE : l'écran qu'il a capturé.
        const v4 = await ouvrir(b, { vp, ROWS, tab: 'journee', sombre: true, brut: { vrm_design_v2: '1' }, ios: vp.width < 600 });
        const j = v4;
        await v4.pg.waitForSelector('[data-v4-journee], .n-laterale', { timeout: 30000 }).catch(() => {}); await v4.pg.waitForTimeout(3000);
        if (vp.width < 600) {
        // (9 déc., capture iPhone de Julien sur Aujourd'hui v4) C6 LE bouton blanc dit « Imprimer N » avec le MÊME N que Ventes,
        // jamais « Aucun bordereau à imprimer » quand il y en a de prêts.
        await j.pg.waitForSelector('[data-v4-journee] [data-v2-geste-jour="imprimer"]', { timeout: 20000 }).catch(() => {});
        const b4 = await j.pg.evaluate(() => { const e = document.querySelector('[data-v4-journee] [data-v2-geste-jour]'); return e ? { geste: e.getAttribute('data-v2-geste-jour'), texte: e.innerText.replace(/\s+/g, ' ').trim(), n: e.getAttribute('data-v2-principal') } : null; });
        dit(!!b4 && b4.geste === 'imprimer' && nombreDe(b4.texte) === n && b4.n === String(n), `${nom} : C6 Aujourd’hui v4 : « Imprimer ${n} » (le nombre de Ventes), jamais « Aucun »`, JSON.stringify(b4));
        // C7 Chaque « Dernières ventes » montre une photo CHARGÉE ou la vignette sobre (N°, initiale) — jamais un carré vide.
        await j.pg.waitForTimeout(2500);
        const vig = await j.pg.evaluate(() => [...document.querySelectorAll('[data-v4-journee] [data-v3-photos] [data-v2-vente]')].map((c) => {
          const im = [...c.querySelectorAll('img')].find((x) => x.getClientRects().length && x.complete && x.naturalWidth > 0);
          const re = c.querySelector('.n-v4-repli'); const sil = re ? re.querySelector('.n-v4-silhouette') : null; return { cle: c.getAttribute('data-v2-vente'), photo: !!im, sil: !!(sil && sil.getClientRects().length), repli: re ? re.textContent.trim() : '' }; }));
        dit(vig.length === 4 && vig.every((v) => v.photo || v.sil), `${nom} : C7 « Dernières ventes » : aucune vignette vide (photo chargée, sinon la silhouette — 17 déc., plus de lettre)`, JSON.stringify(vig));
        dit(vig.some((v) => /^N° 41$/.test(v.repli)), `${nom} : C7 la vente à la photo absente porte SON N° (41)`, JSON.stringify(vig));
        }
        await shot(v4.pg, `${nom}-v4-sombre`);
        // C9 (11 déc., Julien sur iPhone, sombre : « le bouton imprimer dans ma journée ne marche pas ») LE parcours réel :
        // Ma journée v4 → « Imprimer N bordereaux » → l'aperçu → « Imprimer » → le PDF des N étiquettes. Au doigt à 390.
        await essaie(`${nom} : C9 Ma journée v4 sombre, « Imprimer » mène au PDF`, async () => {
          const pg = v4.pg;
          const selJ = vp.width < 600 ? '[data-v4-journee] button[data-v2-geste-jour="imprimer"]' : '[data-v2-geste-jour="imprimer"] [data-v2-principal], button[data-v2-geste-jour="imprimer"]';
          await pg.evaluate(() => { const e = document.querySelector('.vrm-main, main'); if (e) e.scrollTop = 0; window.scrollTo(0, 0); });
          const bj = pg.locator(selJ).filter({ visible: true }).first();
          await bj.waitFor({ timeout: 20000 });
          await bj.scrollIntoViewIfNeeded().catch(() => {});
          try { if (vp.width < 600) await bj.tap({ timeout: 15000 }); else await bj.click({ timeout: 15000 }); }
          catch (e) { await shot(pg, `${nom}-c9-journee-refuse`); throw new Error(e.message + ' ‖ au point du clic : ' + JSON.stringify(await quiCouvre(pg, selJ))); }
          const ap = await pg.waitForSelector('[data-impr-apercu="pret"] [data-impr-apercu-imprimer]:not([disabled])', { timeout: 60000 }).then(() => true).catch(() => false);
          dit(ap, `${nom} : C9 l’aperçu s’ouvre prêt après le toucher de Ma journée`);
          if (!ap) { await shot(pg, `${nom}-c9-sans-apercu`); return; }
          await shot(pg, `${nom}-c9-apercu`);
          const pd = await pastilleDevant(pg);
          dit(!pd.length, `${nom} : C9 l’aperçu ouvert passe devant la pastille d’état`, JSON.stringify(pd));
          const rc = await recouvert(pg, '[data-impr-apercu-imprimer]');
          dit(!rc.length, `${nom} : C9 « Imprimer » de l’aperçu se touche partout (rien posé dessus)`, JSON.stringify(rc));
          const bi = pg.locator('[data-impr-apercu-imprimer]').filter({ visible: true }).first();
          try { if (vp.width < 600) await bi.tap({ timeout: 15000 }); else await bi.click({ timeout: 15000 }); }
          catch (e) { await shot(pg, `${nom}-c9-clic-refuse`); throw new Error(e.message + ' ‖ au point du clic : ' + JSON.stringify(await quiCouvre(pg, '[data-impr-apercu-imprimer]'))); }
          // Ordinateur : la visionneuse dans VRM ; iPhone (`estIOS`) : la feuille « Ton PDF est prêt » et son « Ouvrir le PDF » (un lien).
          const vu = await pg.waitForSelector('[data-visionneuse-pdf="pret"], a[data-impr-ouvrir][href]', { timeout: 30000 }).then(() => true).catch(() => false);
          // (la feuille monte du bas : on attend qu'elle soit posée, le lien à l'écran, avant de juger)
          if (vu && vp.width < 600) { await pg.locator('a[data-impr-ouvrir]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForFunction(() => { const a = document.querySelector('a[data-impr-ouvrir]'); if (!a) return false; const r = a.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, null, { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(400); }
          if (vu && vp.width < 600) { const rc2 = await recouvert(pg, 'a[data-impr-ouvrir]'); dit(!rc2.length, `${nom} : C9 « Ouvrir le PDF » (iPhone) se touche partout`, JSON.stringify(rc2)); }
          const b64 = vu ? await pg.evaluate(async () => { const f = document.querySelector('[data-visionneuse-cadre]') || document.querySelector('a[data-impr-ouvrir][href]'); if (!f) return null; const r = await fetch(f.src || f.href); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]); return btoa(s); }) : null;
          const pages = b64 ? await lirePdf(b64) : [];
          const nEt = pages.filter((t) => /ETIQUETTE \S+/.test(t)).length;
          dit(nEt === 4, `${nom} : C9 « Imprimer » de l’aperçu ouvre le PDF des 4 étiquettes`, JSON.stringify({ visionneuse: vu, etiquettes: nEt }));
          await shot(pg, `${nom}-c9-pdf`);
        });
        await v4.pg.evaluate(() => { const e = document.querySelector('.vrm-main, main'); if (e) e.scrollTop = 99999; window.scrollTo(0, 99999); }); await v4.pg.waitForTimeout(500);
        await shot(v4.pg, `${nom}-v4-sombre-bas`);
        await v4.ctx.close();
      }
      // C10 (11 déc., feuille « Retirée partout » de Julien) N°40 vendue sur Vinted, son annonce d'ailleurs retirée : la feuille
      // ⇒ « Imprimer le bordereau » IMPRIME le bordereau de CETTE paire (aperçu d'UN bordereau, puis le PDF de son étiquette) — avant,
      // il menait à Colis sans rien imprimer. (20 déc., Julien : « ça fait que me proposer ça tout en haut […] faut que je mette
      // fait ») Une vente retirée partout n'a plus de carte en tête de Ma journée : sa feuille s'ouvre par la notification
      // (`cible=retirerpartout`), et « Imprimer » n'y vient que parce que N°40 est un colis À EXPÉDIER (publication de Ventes).
      {
        const LISTE = { v: 1, at: Date.now(), complet: true, banc: true, ambigus: 0, pasSurs: [], items: [
          // (29 déc.) Julien le 28 déc. : « Enlève Le Bon Coin et Vestiaire Collective » — « Retirée partout » ne montre que les sites
          // OUVERTS (api/_lib/retrait-guide.js `sitesGuideMontres`) : l'annonce d'ailleurs est donc sur eBay, terminée (même garantie).
          { site: 'ebay', id: '330000000040', compte: 'aaaaaaaa-1111-4222-8333-444444444444', compteNom: 'Toto la sneaker du dimanche', num: '40', venduSur: 'Vinted', enLigne: false, titre: 'Asics Gel 1130', taille: '43', prixC: 7000, venteC: 7000, lien: 'https://www.ebay.fr/itm/330000000040' }] };
        const COLIS = { banc: true, at: Date.now(), total: 1, vinted: 1, liste: [{ nom: 'Asics Gel 1130', num: '40', jour: '', heure: '', estimee: true, retard: false }] };
        const r = await ouvrir(b, { vp, ROWS, tab: 'journee&cible=retirerpartout&num=40', sombre: true, brut: { vrm_design_v2: '1' }, ios: vp.width < 600, retrait: LISTE, colis: COLIS });
        await essaie(`${nom} : C10 « Retirée partout » ⇒ « Imprimer le bordereau »`, async () => {
          const pg = r.pg;
          await pg.waitForSelector('[data-rpg-feuille="40"][data-rpg-fini="1"] [data-rpg-imprimer]', { timeout: 20000 });
          const ft = await pg.evaluate(() => ({ titre: (document.querySelector('[data-rpg-feuille="40"] .rpg-fin-titre') || {}).textContent || '', cartes: document.querySelectorAll('[data-rpg-carte-num]').length }));
          dit(/Vendue sur Vinted/.test(ft.titre) && !/Retirée partout/.test(ft.titre) && ft.cartes === 0, `${nom} : C10 la feuille dit « Vendue sur Vinted » (jamais « Retirée partout » seul) ; plus aucune carte en tête (rien à faire ailleurs)`, JSON.stringify(ft));
          await pg.waitForTimeout(900);
          await shot(pg, `${nom}-c10-retiree`);
          const bi = pg.locator('[data-rpg-imprimer]').filter({ visible: true }).first();
          const rc = await recouvert(pg, '[data-rpg-imprimer]');
          dit(!rc.length, `${nom} : C10 « Imprimer le bordereau » se touche partout`, JSON.stringify(rc));
          if (vp.width < 600) await bi.tap(); else await bi.click();
          const ap = await pg.waitForSelector('[data-impr-apercu="pret"] [data-impr-apercu-imprimer]:not([disabled])', { timeout: 60000 }).then(() => true).catch(() => false);
          const nAp = ap ? await pg.evaluate(() => document.querySelectorAll('[data-impr-apercu-item]').length) : 0;
          dit(ap && nAp === 1, `${nom} : C10 l’aperçu s’ouvre avec LE bordereau de N°40 seul`, JSON.stringify({ apercu: ap, bordereaux: nAp }));
          if (!ap) { await shot(pg, `${nom}-c10-sans-apercu`); return; }
          await shot(pg, `${nom}-c10-apercu`);
          const bj = pg.locator('[data-impr-apercu-imprimer]').filter({ visible: true }).first();
          if (vp.width < 600) await bj.tap({ timeout: 15000 }); else await bj.click({ timeout: 15000 });
          const vu = await pg.waitForSelector('[data-visionneuse-pdf="pret"], a[data-impr-ouvrir][href]', { timeout: 30000 }).then(() => true).catch(() => false);
          const b64 = vu ? await pg.evaluate(async () => { const f = document.querySelector('[data-visionneuse-cadre]') || document.querySelector('a[data-impr-ouvrir][href]'); if (!f) return null; const q = await fetch(f.src || f.href); const u = new Uint8Array(await q.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]); return btoa(s); }) : null;
          const pages = b64 ? await lirePdf(b64) : [];
          const et = pages.map((t) => (/ETIQUETTE (\S+)/.exec(t) || [])[1]).filter(Boolean);
          dit(et.length === 1 && et[0] === '9420', `${nom} : C10 le PDF porte l’étiquette de N°40 (9420), et elle seule`, JSON.stringify(et));
        });
        await r.ctx.close();
      }
      if (vp.width > 600) {
        // C8 (9 déc.) La publication des bordereaux prêts se RAFRAÎCHIT même sans changement : Ventes rouvert avec la même
        // publication vieille de 13 h la redate (avant : jamais réécrite, Aujourd'hui la croyait périmée et ne disait plus rien).
        const pubAvant = await (async () => { const o2 = await ouvrir(b, { vp, ROWS }); const v = await o2.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_colis_prets') || 'null'); } catch (_) { return null; } }); await o2.ctx.close(); return v; })();
        if (pubAvant) {
          const vieux = { ...pubAvant, at: MAINTENANT - 13 * H };
          const o3 = await ouvrir(b, { vp, ROWS, graines: { vrm_colis_prets: vieux } });
          await o3.pg.waitForFunction((t) => { try { const v = JSON.parse(localStorage.getItem('vrm_colis_prets') || 'null'); return !!v && v.at > t; } catch (_) { return false; } }, MAINTENANT - 13 * H + 1000, { timeout: 30000 }).catch(() => {});
          const apres = await o3.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_colis_prets') || 'null'); } catch (_) { return null; } });
          dit(!!apres && Date.now() - Number(apres.at) < 3600000, `${nom} : C8 Ventes redate la publication des bordereaux prêts (même nombre, vieille de 13 h)`, JSON.stringify(apres));
          await o3.ctx.close();
        } else dit(false, `${nom} : C8 Ventes publie les bordereaux prêts`);
      }
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.stack || e).slice(0, 500)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'} imprimer-compte-exact : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
