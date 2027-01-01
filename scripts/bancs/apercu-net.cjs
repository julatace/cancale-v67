// ════════════════════════════════════════════════════════════════════════════
// Banc : L'APERÇU AVANT IMPRESSION EST NET (12 déc., lot apercu-net)
// ════════════════════════════════════════════════════════════════════════════
// Julien (iPhone, sombre) : « Aperçu avant impression » COMPLÈTEMENT FLOU, ni l'étiquette ni le N° lisibles ; au même
// moment, Aujourd'hui montrait « ••• » à la place des montants et des titres : le MODE STREAM était allumé (index.html :
// `[data-stream="1"][data-stream-bordereaux="1"] [data-stream-image="bordereau"] { filter: blur(14px) }`). Depuis le 9 déc.
// (v4) son interrupteur était montré à tous dans le Menu (rangée entière touchable), et au téléphone rien ne disait qu'il
// était allumé.
// L'app CONSTRUITE (dist/), 390 (iPhone tactile, 3×) et 1512 (souris), clair ET sombre, ventes et bordereaux INVENTÉS
// (_bordereaux-inventes.cjs).
//  N1 stream ÉTEINT : l'aperçu est NET — aucun `filter` sur la page dessinée ni sur ses parents, aucun `backdrop-filter`
//     entre elle et la feuille ; le canvas a au moins (taille CSS × min(dpr, 2)) pixels (la règle de dessinerPdf) ;
//     aucune note de flou ;
//  N2 stream ALLUMÉ : la feuille le DIT (« Mode stream : aperçu flouté. ») avec « Montrer » ; « Montrer » touché ⇒ la page
//     et les vignettes NETTES (mêmes mesures que N1), le mode reste allumé ailleurs (`vrm_stream` = '1') ;
//  N3 stream ALLUMÉ, au téléphone : une pastille « Stream » visible (≥ 44 px au doigt) ; touchée ⇒ le mode s'éteint
//     (`vrm_stream` = '0', plus de `data-stream="1"`) ; à l'ordinateur pas de pastille (l'outil « Stream » de la colonne) ;
//  N4 le Menu (390) : stream éteint et bouton pas choisi ⇒ AUCUN interrupteur Stream (décision du 6 nov.) ; allumé ⇒
//     l'interrupteur est là pour l'éteindre.
// SHOTS=dossier : captures. AB_VUES=390,1512 · AB_THEMES=clair,sombre.
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { pathToFileURL } = require('url');
const { lancer } = require('./_navigateur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { fabriquer } = require('./_bordereaux-inventes.cjs');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const PDFJS = path.join(NM, 'pdfjs-dist');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // (5 déc.) `BANC_DIST=…` : juger un autre build (avant / mutation)
const PORT = Number(process.env.BANC_PORT || (20000 + Math.floor(Math.random() * 20000)));
const SHOTS = process.env.SHOTS || '', VIDEO = process.env.VIDEO || '';
const VUES = process.env.AB_VUES ? process.env.AB_VUES.split(',') : ['1512', '390'];
const SOMBRE = !!process.env.AB_SOMBRE;
const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const FORMES = ['vinted-go', 'mondial-relay', 'relais-colis', 'chronopost', 'colissimo'];
const V = [
  { tx: 9501, titre: 'Nike Air Max 90 Infrared', num: '260' },
  { tx: 9502, titre: 'Adidas Handball Spezial marron gomme taille 38 édition limitée collection automne hiver', num: '261' },   // (5 déc.) un titre LONG : jamais coupé (D2)
  { tx: 9503, titre: 'New Balance 550 vert', num: '262' },
  { tx: 9504, titre: 'Asics Gel-Kayano 14 argent', num: '263' },
  { tx: 9505, titre: 'Salomon XT-6 noire', num: '264' },
];
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
async function lirePdf(b64) {
  const pdfjs = await import(pathToFileURL(path.join(PDFJS, 'legacy', 'build', 'pdf.mjs')).href);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(Buffer.from(b64, 'base64')), verbosity: 0 }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); const v = p.getViewport({ scale: 1 }); const t = new String((await p.getTextContent()).items.map((it) => it.str).join(' ')); t.taille = [v.width, v.height]; out.push(t); }
  return out;
}
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = f.startsWith('/__pdfjs/') ? path.join(PDFJS, 'build', path.basename(f)) : path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};
let PDFS = null;
// `sansNum` : les tx dont l'annonce n'a PAS de N° (la vente n'a pas encore son identité côté VRM).
async function donnees({ sansNum = [] } = {}) {
  if (!PDFS) PDFS = await fabriquer();
  const avecNum = V.filter((v) => !sansNum.includes(v.tx));
  return [
    { id: 'main', data: { vinted_used_numeros: avecNum.map((v) => +v.num), vinted_annonce_numeros: Object.fromEntries(avecNum.map((v) => [`i${v.tx}`, { numero: v.num, title: v.titre, auto: false, numberedAt: ilYaH(200) }])) } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: V.map((v, i) => ({ transaction_id: v.tx, title: v.titre, price: { amount: '80', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: ilYaH(20 + i) })) } } },
    // Sans identité : aucun détail de transaction (l'identifiant d'annonce manque) ⇒ aucun N° ne peut être relié.
    ...V.filter((v) => !sansNum.includes(v.tx)).map((v) => ({ id: `harvest_111_txn_${v.tx}`, data: { capturedAt: ilYaH(1), payload: { transaction: { id: v.tx, item_id: `i${v.tx}` } } } })),
    ...V.map((v, i) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: '111', filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYaH(2), pdfB64: Buffer.from(PDFS[FORMES[i]]).toString('base64'), suivi: '4' + v.tx } })),
  ];
}
let srvPret;
// `regle` : { tenir: tx → Promise (la lecture du PDF de cette vente attend), panne: Set(tx) (répond 503) }
async function ouvrir(b, { tactile, LIGNES, regle, video, papier = 'normale', numeroEcrit = false, stream = false, sombre = false, onglet = 'cat_bord' }) {
  const vue = tactile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: IPHONE } : { viewport: { width: 1512, height: 950 } };
  const ctx = await b.newContext({ ...vue, locale: 'fr-FR', ...(video ? { recordVideo: { dir: video, size: tactile ? { width: 390, height: 844 } : { width: 1512, height: 950 } } } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const mainData = LIGNES.find((r) => r.id === 'main').data;
  await pg.addInitScript(({ m, sombre, papier, numeroEcrit, stream }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); localStorage.setItem('vrm_langue', JSON.stringify('fr'));
      localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros));
        localStorage.setItem('vrm_imprimante', JSON.stringify(papier)); localStorage.removeItem('vrm_tampons');
        // « Il numérote lui-même » : VRM ne donne aucun N° neuf à une vente — sans identité d'annonce, elle reste sans N°.
        if (numeroEcrit) localStorage.setItem('vrm_numero_ecrit', JSON.stringify({ actif: true }));
        // Le mode stream, posé comme le pose son interrupteur (propre à l'appareil, `vrm_stream`) ; programme par défaut (tout caché).
        if (stream) localStorage.setItem('vrm_stream', '1'); else localStorage.removeItem('vrm_stream');
        localStorage.removeItem('vrm_stream_regles'); localStorage.removeItem('vrm_presentation');
      }
    } catch (_) {}
    window.__ouvertures = [];
    try { Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) }); } catch (_) {}
    try { Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { window.__ouvertures.push({ voie: 'partage', blob: d && d.files && d.files[0] }); return Promise.resolve(); } }); } catch (_) {}
    window.open = (u) => { window.__ouvertures.push({ voie: 'onglet', url: String(u) }); return null; };
    window.print = () => {};
  }, { m: mainData, sombre, papier, numeroEcrit, stream });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', (r) => {
    const n = path.basename(new URL(r.request().url()).pathname);
    const f = path.join(PDFJS, 'build', n.replace(/\.js$/, '.mjs'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
  });
  await pg.addInitScript((port) => { import(`http://localhost:${port}/__pdfjs/pdf.min.mjs`).then((m) => { m.GlobalWorkerOptions.workerSrc = `http://localhost:${port}/__pdfjs/pdf.worker.min.mjs`; window.pdfjsLib = { ...m, GlobalWorkerOptions: { workerSrc: '' }, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } }; }).catch(() => {}); }, PORT);
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    // La lecture d'UN PDF (`select=b:data->>pdfB64`) : tenue ou en panne selon le scénario.
    const pdfDe = /id=eq\.email\\?_bord\\?_(\d+)/.exec(u);
    if (pdfDe && /pdfB64/.test(u)) {
      if (regle && regle.panne && regle.panne.has(pdfDe[1])) return route.fulfill({ status: 503, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"indisponible"}' });
      if (regle && regle.tenir && regle.tenir[pdfDe[1]]) { regle.vu = (regle.vu || 0) + 1; await regle.tenir[pdfDe[1]]; }
    }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
    const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // (1er janv.) L'étiquette attend l'offre (audit-tampon-attend) : sans réponse d'abonnement, VRM demande « Offre pas encore lue » avant l'aperçu.
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, tactile };
}
let nShot = 0;
const shot = async (pg, nom) => { if (SHOTS) { try { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `net-${String(++nShot).padStart(2, '0')}-${nom}.png`), timeout: 60000 }); } catch (_) {} } };
const attendre = (pg, f, arg, ms = 30000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const toucher = async (o, sel) => { const l = o.pg.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 20000 }); if (o.tactile) await l.tap(); else await l.click(); };
const pdfOuvert = async (pg) => pg.evaluate(async () => {
  const f = document.querySelector('[data-visionneuse-cadre]'); let blob = null;
  if (f) { const r = await fetch(f.src); blob = await r.blob(); } else { const x = window.__ouvertures[window.__ouvertures.length - 1]; blob = x && x.blob; }
  if (!blob) return null; const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]); return btoa(s);
});
const toutPret = () => { const e = document.querySelector('[data-impr-apercu]'); return !!e && e.getAttribute('data-impr-apercu') === 'pret' && document.querySelectorAll('[data-impr-apercu-item] [data-tampons-scene][data-pret="1"]').length === document.querySelectorAll('[data-impr-apercu-item]').length && document.querySelectorAll('[data-impr-apercu-item]').length > 0; };
const etatAttente = (pg) => pg.evaluate(() => {
  const a = document.querySelector('[data-impr-attente]');
  return { a: a ? a.getAttribute('data-impr-attente') : null, cartes: [...document.querySelectorAll('[data-impr-attente-carte]')].map((e) => e.getAttribute('data-etat')), compteur: (document.querySelector('.vrm-apx-compteur-n') || {}).textContent || '', items: document.querySelectorAll('[data-impr-apercu-item]').length, ouv: window.__ouvertures.length };
});


const THEMES = process.env.AB_THEMES ? process.env.AB_THEMES.split(',') : ['clair', 'sombre'];
// La netteté, jugée sur la RÈGLE (styles calculés et pixels), jamais sur un libellé.
const nettete = (pg) => pg.evaluate(() => {
  const feuille = document.querySelector('[data-impr-apercu]');
  const items = [...document.querySelectorAll('[data-impr-apercu-item]')];
  const dpr = window.devicePixelRatio || 1, voulu = Math.min(2, dpr);
  const out = { n: items.length, flous: [], petits: [], vignettesFloues: 0, dpr };
  for (const it of items) {
    const c = it.querySelector('canvas.vrm-tampon-page'); if (!c) { out.flous.push('pas de canvas'); continue; }
    let dedans = true;
    for (let e = c; e && e.nodeType === 1; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.filter && s.filter !== 'none') out.flous.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} filter:${s.filter}`);
      const bf = s.backdropFilter || s.webkitBackdropFilter;
      if (dedans && e !== feuille && bf && bf !== 'none') out.flous.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} backdrop:${bf}`);
      if (e === feuille) dedans = false;
    }
    const r = c.getBoundingClientRect();
    if (!(r.width > 50) || c.width + 1 < Math.round(r.width * voulu) || c.height + 1 < Math.round(r.height * voulu)) out.petits.push(`${c.width}×${c.height} pour ${Math.round(r.width)}×${Math.round(r.height)} css`);
  }
  for (const im of document.querySelectorAll('[data-impr-apercu-vignette] img')) { const f = getComputedStyle(im).filter; if (f && f !== 'none') out.vignettesFloues++; }
  out.note = !!document.querySelector('[data-impr-apercu-stream]');
  out.montrer = !!document.querySelector('[data-impr-apercu-montrer]');
  return out;
});
const ouvrirApercu = async (o) => {
  await attendre(o.pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '5'; }, null, 60000);
  await o.pg.waitForTimeout(400);
  await toucher(o, '[data-impr-lot]');
  const vu = await attendre(o.pg, toutPret, null, 60000);
  await o.pg.waitForTimeout(400);
  return vu;
};

async function scenarioN(b, vue, theme) {
  const tactile = vue === '390', sombre = theme === 'sombre', nom = `${vue} ${theme}`;
  const LIGNES = await donnees();
  // N1 : stream éteint
  let o = await ouvrir(b, { tactile, LIGNES, regle: null, sombre });
  try {
    const vu = await ouvrirApercu(o);
    const m = await nettete(o.pg);
    dit(vu && m.n === 5 && m.flous.length === 0, `${nom} : N1 stream éteint ⇒ aucun filter / backdrop-filter sur la page ni ses parents`, JSON.stringify(m.flous.slice(0, 3)));
    dit(m.n === 5 && m.petits.length === 0, `${nom} : N1 le canvas a assez de pixels (CSS × min(dpr ${m.dpr}, 2))`, JSON.stringify(m.petits.slice(0, 2)));
    dit(!m.note && !m.montrer && m.vignettesFloues === 0, `${nom} : N1 aucune note de flou, vignettes nettes`);
    await shot(o.pg, `${vue}-${theme}-1-stream-eteint`);
    dit(o.errs.length === 0, `${nom} : N1 aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : N1 s'exécute`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-${theme}-erreur-n1`); }
  await o.ctx.close();
  // N2 + N3 : stream allumé
  o = await ouvrir(b, { tactile, LIGNES, regle: null, sombre, stream: true });
  try {
    const vu = await ouvrirApercu(o);
    const m0 = await nettete(o.pg);
    dit(vu && m0.note && m0.montrer, `${nom} : N2 stream allumé ⇒ la feuille dit « aperçu flouté » et offre « Montrer »`, JSON.stringify({ note: m0.note, montrer: m0.montrer, flous: m0.flous.length }));
    // N3 la pastille, regardée avant tout geste (elle est au-dessus de tout, feuilles comprises)
    const p = await o.pg.evaluate(() => { const e = document.querySelector('[data-pastille-stream]'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); const a = getComputedStyle(e, '::after'); return { h: r.height + (parseFloat(a.top) < 0 ? -2 * parseFloat(a.top) : 0), w: r.width, txt: e.textContent.trim(), nom: e.getAttribute('aria-label') }; });
    if (tactile) dit(!!p && p.h >= 44 && /Stream/.test(p.txt), `${nom} : N3 la pastille « Stream » se voit au téléphone (≥ 44 px au doigt)`, JSON.stringify(p));
    else dit(!p, `${nom} : N3 à l'ordinateur, pas de pastille (l'outil Stream de la colonne le dit)`);
    await shot(o.pg, `${vue}-${theme}-2-stream-flou-dit`);
    await toucher(o, '[data-impr-apercu-montrer]');
    await o.pg.waitForTimeout(300);
    const m1 = await nettete(o.pg);
    const etat = await o.pg.evaluate(() => ({ cle: localStorage.getItem('vrm_stream'), attr: document.documentElement.getAttribute('data-stream') }));
    dit(m1.n === 5 && m1.flous.length === 0 && m1.vignettesFloues === 0 && !m1.note, `${nom} : N2 « Montrer » ⇒ la page et les vignettes NETTES (aucun filter)`, JSON.stringify({ flous: m1.flous.slice(0, 3), vign: m1.vignettesFloues }));
    dit(m1.petits.length === 0, `${nom} : N2 le canvas a assez de pixels`, JSON.stringify(m1.petits.slice(0, 2)));
    dit(etat.cle === '1' && etat.attr === '1', `${nom} : N2 le mode stream reste allumé ailleurs (rien d'écrit)`, JSON.stringify(etat));
    await shot(o.pg, `${vue}-${theme}-3-stream-montre`);
    if (tactile) {
      await toucher(o, '[data-pastille-stream]');
      await o.pg.waitForTimeout(300);
      const apres = await o.pg.evaluate(() => ({ cle: localStorage.getItem('vrm_stream'), attr: document.documentElement.getAttribute('data-stream'), pastille: !!document.querySelector('[data-pastille-stream]') }));
      dit(apres.cle === '0' && apres.attr !== '1' && !apres.pastille, `${nom} : N3 la pastille touchée ⇒ le mode stream s'éteint`, JSON.stringify(apres));
      await shot(o.pg, `${vue}-${theme}-4-stream-eteint-par-pastille`);
    }
    dit(o.errs.length === 0, `${nom} : N2-N3 aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : N2-N3 s'exécutent`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-${theme}-erreur-n2`); }
  await o.ctx.close();
  // N4 le Menu (téléphone seulement : c'est là que vit l'interrupteur)
  if (tactile) {
    for (const stream of [false, true]) {
      o = await ouvrir(b, { tactile, LIGNES, regle: null, sombre, stream, onglet: 'menu' });
      try {
        await attendre(o.pg, () => !!document.querySelector('[data-n-menu-reglages]'), null, 60000);
        await o.pg.waitForTimeout(300);
        const r = await o.pg.evaluate(() => ({ stream: !!document.querySelector('[data-n-plus-entree="stream"]'), montants: !!document.querySelector('[data-n-plus-entree="montants"]'), onglets: !!document.querySelector('[data-n-menu-reglages] [data-n-plus-entree="onglets"]') }));
        // (17 déc., parametres-propres) « Cacher les montants » n'est plus au Menu qu'ALLUMÉ (doublon de Paramètres → Apparence) : le groupe
        // des réglages se reconnaît à « Onglets du bas », toujours là ; montants pas cachés ⇒ pas d'interrupteur montants non plus.
        if (!stream) { dit(r.onglets && !r.stream, `${nom} : N4 Menu, stream pas choisi ⇒ aucun interrupteur Stream (6 nov.)`, JSON.stringify(r));
          dit(r.onglets && !r.montants, `${nom} : N4 Menu, montants pas cachés ⇒ aucun interrupteur « Cacher les montants » (12 déc.)`, JSON.stringify(r)); }
        else dit(r.stream, `${nom} : N4 Menu, stream allumé ⇒ son interrupteur est là pour l'éteindre`, JSON.stringify(r));
        if (!stream) await shot(o.pg, `${vue}-${theme}-5-menu`);
      } catch (e) { dit(false, `${nom} : N4 s'exécute`, String(e.message).slice(0, 300)); }
      await o.ctx.close();
    }
  }
}

(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const v of VUES) for (const t of THEMES) await scenarioN(b, v, t);
  } catch (e) { dit(false, 'le banc tourne', String(e.stack || e).slice(0, 300)); }
  try { await b.close(); } catch (_) {}
  srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'} apercu-net : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
