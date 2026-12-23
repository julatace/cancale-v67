// ════════════════════════════════════════════════════════════════════════════
// Banc : LA CARTE « UNE SEULE FACE », UNE SEULE FOIS (22 déc., sans-recto-verso)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand j'imprime, ça met recto verso d'office […] Je veux pas de recto verso. » Le PDF demande une seule face
// (audit-impression-une-face) ; ce qu'il ne peut pas forcer se règle UNE fois dans la fenêtre d'impression. Joué comme lui,
// sur les données INVENTÉES d'imprimer-ligne (dépôt public) :
//  O (1512, clair et sombre) — 1er « Imprimer » : la carte s'ouvre AVANT l'impression (aucun print() sous elle), dit le geste
//    (« Plus de paramètres », « Recto verso », la case dessinée), UN bouton plein ≥ 44 px, aucune question oui/non ; son
//    « Imprimer » lance l'impression (1 print) ; 2e « Imprimer » : aucune carte, l'impression part ; après un RECHARGEMENT :
//    toujours aucune carte ; Réglages → Imprimante : « Revoir l'aide » rouvre la carte (« Compris »), sans imprimer.
//  T (390 tactile, iPhone) — 1er « Imprimer » de la rangée : la carte (texte iPhone) avant le partage ; son bouton ouvre le
//    partage DANS le geste ; 2e : le partage tout de suite, aucune carte.
// Lancer : construire dist/, puis BANC_PORT=… node scripts/bancs/aide-recto-une-fois.cjs   (AR_VUES=O,O-sombre,T ; BANC_DIST=…)
'use strict';
const path = require('path');
const fs = require('fs'), http = require('http');
const { pathToFileURL } = require('url');
const { lancer } = require('./_navigateur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const PDFJS = fs.existsSync(path.join(NM, 'pdfjs-dist')) ? path.join(NM, 'pdfjs-dist') : '/opt/npm-tools/node_modules/pdfjs-dist';
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4652);
const SHOTS = process.env.SHOTS || '';
const VUES = process.env.AR_VUES ? process.env.AR_VUES.split(',') : ['O', 'O-sombre', 'T'];
const MAINTENANT = Date.now(), H = 3600000, J = 24 * H;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const dansJ = (j) => new Date(MAINTENANT + j * J).toISOString();
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const V = [
  { tx: 9301, titre: 'Alpha Nike taille 42', suivi: '41234567', num: '21' },
  { tx: 9302, titre: 'Bravo Adidas taille 40', suivi: 'XW123456789TS', num: '22' },
  { tx: 9303, titre: 'Charlie Asics taille 41', suivi: '42234567', num: '23' },
  { tx: 9304, titre: 'Delta Puma taille 39', suivi: 'XW223456789TS', num: '24' },
];
const VC_TITRE = 'Foxtrot Cabas cuir';
const TEST_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();

async function pdfDeTest(code) {
  const { PDFDocument, StandardFonts } = require(path.join(NM, 'pdf-lib'));
  const d = await PDFDocument.load(Buffer.from(TEST_B64, 'base64'));
  const f = await d.embedFont(StandardFonts.Helvetica);
  d.getPages()[0].drawText('ETIQUETTE ' + code, { x: 40, y: 760, size: 14, font: f });
  return Buffer.from(await d.save()).toString('base64');
}
async function lirePdf(b64) {
  const pdfjs = await import(pathToFileURL(path.join(PDFJS, 'legacy', 'build', 'pdf.mjs')).href);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(Buffer.from(b64, 'base64')), verbosity: 0 }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); const v = p.getViewport({ scale: 1 }); out.push({ w: Math.round(v.width), h: Math.round(v.height), texte: (await p.getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' ') }); }
  return out;
}
// Une page « porte » un bordereau : son ETIQUETTE, et le N° (texte du tampon, `N° 21`) sur elle ou la fiche qui la suit.
const codesEtNums = (pages) => {
  const r = [];
  pages.forEach((p, i) => { const m = /ETIQUETTE (\d+)/.exec(p.texte); if (!m) return; const suite = pages[i + 1] && !/ETIQUETTE/.test(pages[i + 1].texte) ? pages[i + 1].texte : ''; const z = (p.texte + ' ' + suite).replace(/ETIQUETTE \d+/g, ''); const nums = [...z.matchAll(/N°\s*(\d+)/g)].map((x) => x[1]); r.push({ code: m[1], nums }); });
  return r;
};

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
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
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};

async function donnees({ aVerifier = null } = {}) {
  return [
    { id: 'main', data: { vinted_used_numeros: [12, 21, 22, 23, 24], vinted_annonce_numeros: Object.fromEntries(V.map((v) => [`i${v.tx}`, { numero: v.num, title: v.titre, auto: v.num === aVerifier ? undefined : false, numberedAt: v.num === aVerifier ? '2026-10-15T10:00:00.000Z' : ilYaH(200) }])) } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: V.map((v, i) => ({ transaction_id: v.tx, title: v.titre, price: { amount: '50', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: ilYaH(20 + i) })) } } },
    ...V.map((v) => ({ id: `harvest_111_txn_${v.tx}`, data: { capturedAt: ilYaH(1), payload: { transaction: { id: v.tx, item_id: `i${v.tx}` } } } })),
    ...await Promise.all(V.map(async (v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: '111', filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYaH(2), pdfB64: await pdfDeTest(String(v.tx)), suivi: v.suivi } }))),
    // Le bordereau Vestiaire est ANNONCÉ (rangé) mais sa ligne n'a pas de PDF : il doit être DIT, jamais sauté.
    { id: 'vc_ventes', data: { lectures: { 'a-expedier': { at: ilYaH(0.3), complet: true }, ventes: { at: ilYaH(0.3) } }, ventes: {
      V1: { productId: '71000001', aExpedier: true, limite: dansJ(3), date: ilYaH(5), titre: VC_TITRE, etat: 'ACTION_NEEDED', num: '12',
        montant: { valeur: 180.5, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost', suivi: 'XW000000001FR', etiquette: true, bordereau: { id: 'vc_label_71000001', at: ilYaH(1) } },
    } } },
  ];
}

async function ouvrir(b, { tactile, sombre = false, imprimante = null, LIGNES }) {
  const vue = tactile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: IPHONE } : { viewport: { width: 1512, height: 950 } };
  const ctx = await b.newContext({ ...vue, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const compte = { pdf: 0 };   // les lectures de PDF dans la base (la ligne lourde, §4.4)
  const mainData = LIGNES.find((r) => r.id === 'main').data;
  await pg.addInitScript(({ m, sombre: s, impr }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); localStorage.setItem('vinted_dark', JSON.stringify(s));
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros));
        if (impr) localStorage.setItem('vrm_imprimante', JSON.stringify(impr)); else localStorage.removeItem('vrm_imprimante');
      }
    } catch (_) {}
    // Ce que le navigateur ouvre, et SI c'est dans le geste : `window.event` est le toucher en cours, ou rien (après
    // une attente). Safari d'iPhone n'ouvre la feuille de partage / une fenêtre que dans le geste.
    window.__ouvertures = []; window.__pdfs = [];
    const o = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { const u = o(blob); try { if (blob && blob.type === 'application/pdf') window.__pdfs.push({ u, blob }); } catch (_) {} return u; };
    const geste = () => (window.event && /^(click|pointerup|touchend|keydown|keyup|mouseup)$/.test(window.event.type)) ? window.event.type : '';
    try { Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) }); } catch (_) {}
    try { Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { window.__ouvertures.push({ voie: 'partage', geste: geste(), at: Date.now(), blob: d && d.files && d.files[0] }); return Promise.resolve(); } }); } catch (_) {}
    window.open = (u) => { window.__ouvertures.push({ voie: 'onglet', geste: geste(), at: Date.now(), url: String(u) }); return null; };
    window.print = () => {};
    // (22 déc.) CE banc juge la carte « une seule face » : la marque posée par _porte-banc est retirée au 1er chargement
    // de l'onglet, et vrm_banc_aide_recto la retient ensuite (l'état « vu » rangé par l'APP fait foi aux rechargements).
    try { if (localStorage.getItem('vrm_banc_aide_recto') !== '1') { localStorage.removeItem('vrm_aide_recto_vue'); localStorage.setItem('vrm_banc_aide_recto', '1'); } } catch (_) {}
    // Le PDF du cadre n'est pas une page qu'on peut épier : le `print()` que VRM appelle sur le cadre de la visionneuse est
    // compté ici (window.__prints), avec l'état de la carte à cet instant (ouverte ⇒ l'impression serait partie SOUS elle).
    window.__prints = [];
    try {
      const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
      Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { configurable: true, get() {
        const w = d.get.call(this);
        if (!this.hasAttribute('data-visionneuse-cadre')) return w;
        return { focus() {}, addEventListener() {}, removeEventListener() {}, print() { window.__prints.push({ at: Date.now(), carte: !!document.querySelector('[data-aide-recto]') }); } };
      } });
    } catch (_) {}
  }, { m: mainData, sombre, impr: imprimante });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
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
    if (/select=(b:data->>pdfB64|b64:data->>b64)/.test(u)) { compte.pdf++; if (process.env.IS_DIAG) console.log('    (lecture) ' + u.slice(0, 200)); }
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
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
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction((n) => { const t = document.body.innerText; return n.every((x) => t.includes('N°' + x)); }, V.map((v) => v.num), { timeout: 45000 }).catch(() => {});
  return { ctx, pg, errs, compte };
}
let nShot = 0;
const shot = async (pg, nom) => { if (SHOTS) { try { await pg.screenshot({ path: path.join(SHOTS, `aide-recto-${String(++nShot).padStart(2, '0')}-${nom}.png`), timeout: 60000 }); } catch (_) {} } };
// UN TOUCHER : au doigt (tap) en tactile, au clic sinon — compté.
const toucher = async (o, sel) => { const l = o.pg.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 15000 }); if (o.tactile) await l.tap(); else await l.click(); o.touchers++; };
// (16 nov., lot tampons-parametres — Julien : « je sélectionne ce que je veux imprimer, et après ça m'ouvre une vignette […] et
// quand je touche Imprimer, les réglages sont appliqués ») La sélection ouvre l'APERÇU AVANT IMPRESSION : un toucher de plus,
// son « Imprimer » ouvre le PDF (dans le geste : préparé pendant l'aperçu). Banc de l'aperçu lui-même : tampons-apercu.
const passerApercu = async (o) => { await o.pg.waitForSelector('[data-impr-apercu="pret"] [data-impr-apercu-imprimer]:not([disabled])', { timeout: 60000 }); await toucher(o, '[data-impr-apercu-imprimer]'); };
const attendre = (pg, f, arg, ms = 20000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const ouvertures = (pg) => pg.evaluate(() => window.__ouvertures.map((x) => ({ voie: x.voie, geste: x.geste })));
const b64DePartage = (pg, i) => pg.evaluate(async (k) => { const x = window.__ouvertures[k]; if (!x || !x.blob) return null; const u = new Uint8Array(await x.blob.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]); return btoa(s); }, i);
const b64DeVisionneuse = (pg) => pg.evaluate(async () => { const f = document.querySelector('[data-visionneuse-cadre]'); if (!f) return null; const r = await fetch(f.src); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]); return btoa(s); });
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const petitesDans = (pg, racine) => pg.evaluate((r) => [...document.querySelectorAll(`${r} button, ${r} a`)].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !e.disabled; }).map((e) => ({ q: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44), racine);
// (12 déc., bancs-impression) Le bouton plein du design v4 porte `data-n-variante="plein"` (src/natif/Bouton.jsx) ; l'ancien
// `.vrm-b-primaire` reste compté. Toujours exactement UN exigé.
const pleinsDans = (pg, racine) => pg.evaluate((r) => [...document.querySelectorAll(`${r} .vrm-b-primaire, ${r} [data-n-variante="plein"]`)].filter((e) => e.getBoundingClientRect().width > 0).length, racine);


// Ce qui est DEVANT le PDF : une feuille VRM, la fiche d'une vente, l'aperçu, le volet du détail (la visionneuse elle-même exclue).
const devant = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-impr-feuille], [data-impr-apercu], [data-bord-pret], .n-feuille, .n-pousse, [data-vn-detail], [role="dialog"], [aria-modal="true"]')]
  .filter((x) => !x.closest('[data-visionneuse-pdf]') && !x.hasAttribute('data-visionneuse-pdf') && x.getClientRects().length && x.getBoundingClientRect().height > 40 && getComputedStyle(x).visibility !== 'hidden')
  .map((x) => (x.getAttribute('data-vn-detail') != null ? 'detail:' : '') + (x.className && typeof x.className === 'string' ? x.className.split(' ')[0] : x.tagName) + (x.getAttribute('data-impr-feuille') ? ':' + x.getAttribute('data-impr-feuille') : '')));
const touche = (tx) => `[data-vn-imprimer-ligne="v:${tx}"]`;
const taille = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), mot: e.innerText.trim(), fait: e.getAttribute('data-vn-imprime-ligne'), occupe: e.hasAttribute('data-occupe') }; }, sel);
const imprimes = (pg) => pg.evaluate(() => { try { return Object.keys(JSON.parse(localStorage.getItem('vinted_bords_printed') || '{}')); } catch (_) { return []; } });


const carteLa = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-aide-recto]'); return c ? c.getAttribute('data-aide-recto') : null; });
const prints = (pg) => pg.evaluate(() => window.__prints.slice());
// Pendant `ms`, la carte apparaît-elle ? (jamais un délai fixe pour conclure « absente » trop tôt : on observe tout le temps)
const carteApparait = (pg, ms) => attendre(pg, () => !!document.querySelector('[data-aide-recto]'), null, ms);
const questions = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-aide-recto]'); if (!c) return null; return [...c.querySelectorAll('button, a, input')].filter((e) => e.getClientRects().length).map((e) => (e.textContent || '').trim()); });
const boutonCarte = (pg) => pg.evaluate(() => { const b = document.querySelector('[data-aide-recto-continuer]'); if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), mot: b.textContent.trim(), focus: document.activeElement === b }; });

async function scenarioO(b, nom, sombre = false) {
  const LIGNES = await donnees();
  const o = { ...(await ouvrir(b, { tactile: false, sombre, imprimante: 'normale', LIGNES })), tactile: false, touchers: 0 };
  const { pg } = o;
  try {
    await attendre(pg, (n) => n.every((tx) => [...document.querySelectorAll(`[data-vn-imprimer-ligne="v:${tx}"]`)].some((x) => x.getClientRects().length)), V.map((v) => v.tx), 45000);
    dit(await pg.evaluate(() => localStorage.getItem('vrm_aide_recto_vue') == null), `${nom} : O0 appareil neuf : l'aide n'a jamais été vue`);
    // 1er « Imprimer »
    await pg.locator(touche(9301) + ':visible').first().click({ timeout: 15000 });
    const vis = await attendre(pg, () => !!document.querySelector('[data-visionneuse-pdf="pret"]'), null, 30000);
    const carte = await carteApparait(pg, 10000);
    dit(vis && carte && (await carteLa(pg)) === 'impression', `${nom} : O1 1er « Imprimer » ⇒ la carte « une seule face » s'ouvre`, JSON.stringify({ vis, carte }));
    await pg.waitForTimeout(700);
    dit((await prints(pg)).length === 0, `${nom} : O2 … AVANT l'impression (aucun print() lancé sous elle)`, JSON.stringify(await prints(pg)));
    const texte = await pg.evaluate(() => (document.querySelector('[data-aide-recto-texte]') || {}).textContent || '');
    const demo = await pg.evaluate(() => { const d = document.querySelector('[data-aide-recto-demo]'); return d ? { case: !!d.querySelector('.vrm-recto-demo-case'), mots: d.textContent } : null; });
    dit(/Plus de paramètres/.test(texte) && /Recto verso/.test(texte) && /une fois/.test(texte) && /souviendra/.test(texte), `${nom} : O3 elle dit le geste (Plus de paramètres → Recto verso, une fois, Chrome s'en souvient)`, texte);
    dit(demo && demo.case && /Recto verso/.test(demo.mots), `${nom} : O4 la case « Recto verso » est dessinée (image fictive)`, JSON.stringify(demo));
    const q = await questions(pg), bc = await boutonCarte(pg);
    dit(q && q.length === 1 && !/\b(oui|non)\b/i.test(q.join(' ')), `${nom} : O5 aucune question oui/non : UN seul bouton`, JSON.stringify(q));
    dit(bc && bc.w >= 44 && bc.h >= 44 && bc.mot === 'Imprimer' && bc.focus, `${nom} : O6 « Imprimer » ≥ 44 px, le focus dessus`, JSON.stringify(bc));
    dit((await pleinsDans(pg, '[data-aide-recto]')) <= 1, `${nom} : O7 au plus un bouton plein dans la carte`);
    dit(await pg.evaluate(() => !!localStorage.getItem('vrm_aide_recto_vue')), `${nom} : O8 vue dès qu'elle s'ouvre (jamais deux fois)`);
    await shot(pg, `${nom}-carte`);
    await pg.locator('[data-aide-recto-continuer]').click();
    const lance = await attendre(pg, () => window.__prints.length === 1, null, 5000);
    const p1 = await prints(pg);
    dit(lance && !(await carteLa(pg)) && p1.length === 1 && !p1[0].carte, `${nom} : O9 son « Imprimer » ferme la carte et lance l'impression (1 print)`, JSON.stringify(p1));
    await toucher(o, '[data-visionneuse-fermer]'); await pg.waitForTimeout(500);
    // 2e « Imprimer » : aucune carte, l'impression part seule.
    await pg.locator(touche(9302) + ':visible').first().click({ timeout: 15000 });
    await attendre(pg, () => !!document.querySelector('[data-visionneuse-pdf="pret"]'), null, 30000);
    const p2ok = await attendre(pg, () => window.__prints.length >= 2, null, 8000);
    const vue2 = await carteApparait(pg, 1500);
    dit(p2ok && !vue2, `${nom} : O10 2e « Imprimer » : l'impression part, AUCUNE carte`, JSON.stringify({ p2ok, vue2, prints: await prints(pg) }));
    await shot(pg, `${nom}-deuxieme`);
    await toucher(o, '[data-visionneuse-fermer]'); await pg.waitForTimeout(400);
    // Rechargement : l'état « vu » de l'APP tient.
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await attendre(pg, () => [...document.querySelectorAll('[data-vn-imprimer-ligne="v:9303"]')].some((x) => x.getClientRects().length), null, 45000);
    await pg.locator(touche(9303) + ':visible').first().click({ timeout: 15000 });
    await attendre(pg, () => !!document.querySelector('[data-visionneuse-pdf="pret"]'), null, 30000);
    const p3ok = await attendre(pg, () => window.__prints.length >= 1, null, 8000);
    const vue3 = await carteApparait(pg, 1500);
    dit(p3ok && !vue3, `${nom} : O11 après un rechargement : toujours aucune carte, l'impression part`, JSON.stringify({ p3ok, vue3 }));
    await toucher(o, '[data-visionneuse-fermer]'); await pg.waitForTimeout(400);
    // Réglages → Imprimante : « Revoir l'aide ».
    await pg.goto(`http://localhost:${PORT}/?tab=settings&reglage=imprimante`, { waitUntil: 'domcontentloaded' });
    await pg.locator('[data-imprimante-reglage]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
    if (!(await pg.locator('[data-imprimante-reglage]').first().isVisible().catch(() => false))) { await pg.getByText('Imprimante et bordereaux', { exact: false }).first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(800); }
    const lien = pg.locator('[data-aide-recto-revoir]').first();
    const lienVu = await lien.waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false);
    const pourquoi = await pg.evaluate(() => (document.querySelector('[data-imprimante-phrase]') || {}).textContent || '');
    dit(lienVu, `${nom} : O12 Réglages → Imprimante : « Revoir l'aide » est là`, pourquoi.slice(0, 120));
    const nP = (await prints(pg)).length;
    if (lienVu) await lien.click();
    const revoir = await attendre(pg, () => { const c = document.querySelector('[data-aide-recto]'); return c && c.getAttribute('data-aide-recto') === 'revoir'; }, null, 5000);
    const bc2 = await boutonCarte(pg);
    dit(revoir && bc2 && bc2.mot === 'Compris', `${nom} : O13 … elle rouvre la carte (« Compris »)`, JSON.stringify(bc2));
    await shot(pg, `${nom}-revoir`);
    await pg.keyboard.press('Escape');
    const fermee = await attendre(pg, () => !document.querySelector('[data-aide-recto]'), null, 3000);
    dit(fermee && (await prints(pg)).length === nP, `${nom} : O14 Échap la ferme, rien n'est imprimé`);
    dit((await deborde(pg)) <= 1, `${nom} : rien ne déborde`);
    dit(o.errs.length === 0, `${nom} : aucune erreur d'app`, o.errs.join(' | ').slice(0, 200));
  } catch (e) { dit(false, `${nom} : le scénario O s'exécute`, String(e.message).slice(0, 200)); await shot(pg, `${nom}-erreur`); }
  await o.ctx.close();
}

async function scenarioT(b, nom) {
  const LIGNES = await donnees();
  const o = { ...(await ouvrir(b, { tactile: true, imprimante: 'normale', LIGNES })), tactile: true, touchers: 0 };
  const { pg } = o;
  try {
    await attendre(pg, () => { const e = document.querySelector('[data-vn-imprimer-ligne="v:9301"]'); return e && e.getAttribute('data-impr-pret') === '1'; }, null, 45000);
    await toucher(o, touche(9301));
    const carte = await carteApparait(pg, 8000);
    const texte = await pg.evaluate(() => (document.querySelector('[data-aide-recto-texte]') || {}).textContent || '');
    dit(carte && (await ouvertures(pg)).length === 0, `${nom} : T1 1er « Imprimer » ⇒ la carte, avant le partage`, JSON.stringify(await ouvertures(pg)));
    dit(/options d’impression/.test(texte) && /Recto verso/.test(texte), `${nom} : T2 le geste de l'iPhone (options d'impression → Recto verso)`, texte);
    const bc = await boutonCarte(pg);
    dit(bc && bc.w >= 44 && bc.h >= 44, `${nom} : T3 son bouton fait au moins 44 px`, JSON.stringify(bc));
    dit((await deborde(pg)) <= 1, `${nom} : rien ne déborde`);
    await shot(pg, `${nom}-carte`);
    await pg.locator('[data-aide-recto-continuer]').tap();
    await attendre(pg, () => window.__ouvertures.length > 0, null, 8000);
    const ouv = await ouvertures(pg);
    dit(ouv.length === 1 && ouv[0].voie === 'partage' && ouv[0].geste === 'click', `${nom} : T4 son bouton ouvre le partage DANS le geste`, JSON.stringify(ouv));
    await pg.waitForTimeout(1200);
    await attendre(pg, () => { const e = document.querySelector('[data-vn-imprimer-ligne="v:9302"]'); return e && e.getAttribute('data-impr-pret') === '1'; }, null, 30000);
    await toucher(o, touche(9302));
    await attendre(pg, () => window.__ouvertures.length > 1, null, 8000);
    const vue2 = await carteApparait(pg, 1200);
    const ouv2 = await ouvertures(pg);
    dit(!vue2 && ouv2.length === 2 && ouv2[1].voie === 'partage' && ouv2[1].geste === 'click', `${nom} : T5 2e « Imprimer » : le partage tout de suite, aucune carte`, JSON.stringify({ vue2, ouv2 }));
    dit(o.errs.length === 0, `${nom} : aucune erreur d'app`, o.errs.join(' | ').slice(0, 200));
  } catch (e) { dit(false, `${nom} : le scénario T s'exécute`, String(e.message).slice(0, 200)); await shot(pg, `${nom}-erreur`); }
  await o.ctx.close();
}

let srvPret;
(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const v of VUES) {
      console.log('\n— ' + v);
      if (v === 'O') await scenarioO(b, '1512');
      else if (v === 'O-sombre') await scenarioO(b, '1512-sombre', true);
      else if (v === 'T') await scenarioT(b, '390');
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.stack || e.message || e).slice(0, 300)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\nKO aide-recto-une-fois : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK aide-recto-une-fois : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
