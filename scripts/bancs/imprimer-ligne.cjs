// ════════════════════════════════════════════════════════════════════════════
// Banc : « IMPRIMER » SUR LA RANGÉE D'UNE VENTE (19 déc., clic-partout)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je voudrais le bouton imprimer à côté de l'article. Parce que là, je suis obligé de cliquer. Et quand j'appuie sur
// imprimer, ça reste sur l'onglet imprimé et les informations et je dois quitter cet onglet-là pour pouvoir voir le truc que je
// dois imprimer ». Le parcours RENDU, joué comme lui, sur les données INVENTÉES d'impression-simple (dépôt public).
//  T (390 tactile, iPhone) — chaque vente au bordereau prêt porte SA touche « Imprimer » (≥ 44 px) ; son PDF se prépare d'avance ;
//    le toucher ouvre la feuille de partage DANS le geste, un PDF d'UNE page (SON étiquette, SON N°) ; aucune feuille ni fiche
//    devant ; la rangée dit « Imprimé » ; « Imprimer » DANS la fiche ouvre aussi le partage dans le geste et referme la fiche ;
//    « Imprimer N bordereaux » marche toujours (l'aperçu du lot).
//  O (1512) — la touche « Imprimer » de la ligne du tableau (≥ 44 px) : la visionneuse s'ouvre avec CE bordereau et l'impression part
//    seule ; la ligne ne s'ouvre pas, aucune feuille ; « Imprimé » ensuite ; « Imprimer » du volet ouvre la visionneuse et ferme le volet.
// Lancer : construire dist/, puis BANC_PORT=… node scripts/bancs/imprimer-ligne.cjs   (IL_VUES=T,O,T-sombre,O-sombre ; BANC_DIST=… pour un autre dist)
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
const PORT = Number(process.env.BANC_PORT || 4637);
const SHOTS = process.env.SHOTS || '';
const VUES = process.env.IL_VUES ? process.env.IL_VUES.split(',') : ['T', 'O', 'T-sombre', 'O-sombre'];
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
  // (29 déc.) La réponse VRAIE de l'offre (`/api/compte?mode=abonnement`, la forme d'api/compte.js : le propriétaire). Depuis le
  // lot tampon2 (28 déc., 088ba91f90) une offre PAS LUE tamponne le titre seul (audit-tampon-sites) : servir `{"pret":true}` à
  // cette route mesurait une offre jamais lue, pas ce banc. La garantie reste : CE bordereau, tamponné de SON N°.
  await pg.route(/\/api\/compte\?(.*&)?mode=abonnement(&|$)/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true, statut: 'active', configure: true }) }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction((n) => { const t = document.body.innerText; return n.every((x) => t.includes('N°' + x)); }, V.map((v) => v.num), { timeout: 45000 }).catch(() => {});
  return { ctx, pg, errs, compte };
}
let nShot = 0;
const shot = async (pg, nom) => { if (SHOTS) { try { await pg.screenshot({ path: path.join(SHOTS, `imprimer-ligne-${String(++nShot).padStart(2, '0')}-${nom}.png`), timeout: 60000 }); } catch (_) {} } };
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

async function scenarioT(b, nom, sombre = false) {
  const LIGNES = await donnees();
  const o = { ...(await ouvrir(b, { tactile: true, sombre, imprimante: 'normale', LIGNES })), tactile: true, touchers: 0 };
  const { pg } = o;
  try {
    const la = await attendre(pg, (n) => n.every((tx) => !!document.querySelector(`[data-vn-imprimer-ligne="v:${tx}"]`)), V.map((v) => v.tx), 45000);
    const t0 = await taille(pg, touche(9301));
    dit(la, `${nom} : T1 chaque vente au bordereau prêt a SA touche « Imprimer » sur la rangée`, JSON.stringify(t0));
    dit(t0 && t0.w >= 44 && t0.h >= 44, `${nom} : T2 la touche fait au moins 44 × 44 px`, JSON.stringify(t0));
    // Compacte : elle laisse au titre de l'article sa place (une touche large le coupait à « Fo… »).
    const place = await pg.evaluate(() => { const r = document.querySelector('[data-vn-rang="v:9301"]'); const t = r && r.querySelector('.n-v3-ligne-titre'); const b = r && r.querySelector('[data-vn-imprimer-ligne]'); return t && b ? { titre: Math.round(t.getBoundingClientRect().width), touche: Math.round(b.getBoundingClientRect().width) } : null; });
    dit(place && place.touche <= 72 && place.titre >= 110, `${nom} : T2b compacte (≤ 72 px), le titre garde au moins 110 px`, JSON.stringify(place));
    // … et ne couvre aucun texte de la rangée (titre, prix, N° · limite, transporteur), sur CHAQUE rangée qui la porte.
    const chevauche = await pg.evaluate(() => {
      const coupe = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      const out = [];
      for (const r of document.querySelectorAll('[data-vn-rang]')) {
        const b = r.querySelector('[data-vn-imprimer-ligne]'); if (!b) continue;
        const bb = b.getBoundingClientRect();
        for (const t of r.querySelectorAll('.n-v3-ligne-titre, .n-v3-ligne-valeur, .n-v3-ligne-sous *, .n-v3-ligne-sous2 *')) {
          if (b.contains(t) || !t.getClientRects().length || !(t.textContent || '').trim()) continue;
          if ([...t.getClientRects()].some((x) => x.width > 0 && coupe(bb, x))) out.push(r.getAttribute('data-vn-rang') + ' ' + (t.className || t.tagName) + ' « ' + (t.textContent || '').trim().slice(0, 20) + ' »');
        }
      }
      return out;
    });
    dit(chevauche.length === 0, `${nom} : T2c la touche ne couvre aucun texte de sa rangée (titre, prix, N°, limite, transporteur)`, JSON.stringify(chevauche.slice(0, 4)));
    const pret = await attendre(pg, () => { const e = document.querySelector('[data-vn-imprimer-ligne="v:9301"]'); return e && e.getAttribute('data-impr-pret') === '1'; }, null, 30000);
    dit(pret, `${nom} : T3 son PDF est prêt AVANT le toucher (iPhone n'ouvre rien après une attente)`);
    await shot(pg, `${nom}-rangees`);
    await toucher(o, touche(9301));
    await attendre(pg, () => window.__ouvertures.length > 0, null, 8000);
    const ouv = await ouvertures(pg);
    dit(ouv.length === 1 && ouv[0].voie === 'partage' && ouv[0].geste === 'click', `${nom} : T4 un toucher ⇒ la feuille de partage s'ouvre DANS le geste`, JSON.stringify(ouv));
    const b64 = ouv.length ? await b64DePartage(pg, 0) : null;
    const cn = codesEtNums(b64 ? await lirePdf(b64) : []);
    dit(cn.length === 1 && cn[0].code === '9301' && cn[0].nums.length === 1 && cn[0].nums[0] === '21', `${nom} : T5 le PDF est CE bordereau seul, tamponné de SON N° (21)`, JSON.stringify(cn));
    await pg.waitForTimeout(900);
    const dv = await devant(pg);
    dit(!dv.length, `${nom} : T6 rien ne reste devant le PDF (ni feuille, ni fiche, ni aperçu)`, JSON.stringify(dv));
    const fait = await attendre(pg, () => { const e = document.querySelector('[data-vn-imprimer-ligne="v:9301"]'); return e && e.getAttribute('data-vn-imprime-ligne') === '1'; }, null, 5000);
    const t1 = await taille(pg, touche(9301));
    dit(fait && (await imprimes(pg)).includes('9301') && t1 && t1.mot === 'Imprimé' && !t1.occupe, `${nom} : T7 la rangée dit « Imprimé » (noté imprimé), la touche rendue (aucune roue qui tourne)`, JSON.stringify(t1));
    await shot(pg, `${nom}-imprime`);
  } catch (e) { dit(false, `${nom} : la touche de la rangée s'exécute`, String(e.message).slice(0, 200)); await shot(pg, `${nom}-erreur`); }
  // La FICHE (joué même sans touche sur la rangée : c'est le geste d'avant, celui dont il se plaint).
  try {
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    // La FICHE : « Imprimer » ouvre le PDF dans le geste et la referme.
    await attendre(pg, () => !!document.querySelector('[data-vn-rang="v:9302"]'), null, 45000);
    await toucher(o, '[data-vn-rang="v:9302"] .n-v3-ligne-corps');
    const fiche = await attendre(pg, () => [...document.querySelectorAll('[data-vn-geste="imprimer"]')].some((x) => x.getClientRects().length), null, 10000);
    await pg.waitForTimeout(500);
    const n0 = (await ouvertures(pg)).length;
    await pg.locator('[data-vn-geste="imprimer"]:visible').first().tap(); o.touchers++;
    await attendre(pg, (n) => window.__ouvertures.length > n, n0, 8000);
    const ouv2 = await ouvertures(pg);
    const b2 = ouv2.length > n0 ? await b64DePartage(pg, n0) : null;
    const cn2 = codesEtNums(b2 ? await lirePdf(b2) : []);
    dit(fiche && ouv2.length === n0 + 1 && ouv2[n0].voie === 'partage' && ouv2[n0].geste === 'click' && cn2.length === 1 && cn2[0].code === '9302', `${nom} : T8 « Imprimer » DANS la fiche ⇒ le partage s'ouvre dans le geste (CE bordereau)`, JSON.stringify({ fiche, ouv2, cn2 }));
    await pg.waitForTimeout(1200);
    const dv2 = await devant(pg);
    dit(!dv2.length, `${nom} : T9 … et la fiche s'est refermée : rien devant le PDF`, JSON.stringify(dv2));
    await shot(pg, `${nom}-apres-fiche`);
    // Le lot « Imprimer N bordereaux » marche toujours.
    await toucher(o, '[data-impr-lot]');
    const ap = await attendre(pg, () => !!document.querySelector('[data-impr-apercu]'), null, 15000);
    dit(ap, `${nom} : T10 « Imprimer N bordereaux » ouvre toujours l'aperçu du lot`);
    dit((await deborde(pg)) <= 1, `${nom} : rien ne déborde`);
    dit(o.errs.length === 0, `${nom} : aucune erreur d'app`, o.errs.join(' | ').slice(0, 200));
  } catch (e) { dit(false, `${nom} : le scénario T s'exécute`, String(e.message).slice(0, 200)); await shot(pg, `${nom}-erreur`); }
  await o.ctx.close();
}

async function scenarioO(b, nom, sombre = false) {
  const LIGNES = await donnees();
  const o = { ...(await ouvrir(b, { tactile: false, sombre, imprimante: 'normale', LIGNES })), tactile: false, touchers: 0 };
  const { pg } = o;
  try {
    const la = await attendre(pg, (n) => n.every((tx) => [...document.querySelectorAll(`[data-vn-imprimer-ligne="v:${tx}"]`)].some((x) => x.getClientRects().length)), V.map((v) => v.tx), 45000);
    const t0 = await taille(pg, touche(9301));
    dit(la, `${nom} : O1 chaque ligne au bordereau prêt a SA touche « Imprimer »`, JSON.stringify(t0));
    dit(t0 && t0.w >= 44 && t0.h >= 44, `${nom} : O2 la touche fait au moins 44 × 44 px`, JSON.stringify(t0));
    await shot(pg, `${nom}-tableau`);
    try {
    await pg.locator(touche(9301) + ':visible').first().click({ timeout: 15000 }); o.touchers++;
    const vis = await attendre(pg, () => !!document.querySelector('[data-visionneuse-pdf="pret"]'), null, 30000);
    const auto = await attendre(pg, () => { const v = document.querySelector('[data-visionneuse-pdf]'); return v && v.getAttribute('data-visionneuse-auto') === 'lancee'; }, null, 8000);
    dit(vis && auto, `${nom} : O3 un clic ⇒ la visionneuse s'ouvre avec le PDF et l'impression part seule`, JSON.stringify({ vis, auto }));
    const cn = codesEtNums((await b64DeVisionneuse(pg).then((x) => (x ? lirePdf(x) : []))));
    dit(cn.length === 1 && cn[0].code === '9301' && cn[0].nums[0] === '21', `${nom} : O4 le PDF est CE bordereau seul, tamponné de SON N°`, JSON.stringify(cn));
    const dv = await devant(pg);
    dit(!dv.length, `${nom} : O5 rien d'autre devant (la ligne ne s'ouvre pas, aucune feuille)`, JSON.stringify(dv));
    await shot(pg, `${nom}-visionneuse`);
    await toucher(o, '[data-visionneuse-fermer]');
    await pg.waitForTimeout(600);
    const dvF = await devant(pg);
    const t1 = await taille(pg, touche(9301));
    dit(!dvF.length && t1 && t1.fait === '1' && /Imprimé/.test(t1.mot) && !t1.occupe && (await imprimes(pg)).includes('9301'), `${nom} : O6 fermée : aucune feuille « Tout est sorti ? », la ligne dit « Imprimé »`, JSON.stringify({ dvF, t1 }));
    } catch (e) { dit(false, `${nom} : la touche de la ligne s'exécute`, String(e.message).slice(0, 200)); await shot(pg, `${nom}-erreur`); }
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    // Le VOLET : « Imprimer » ouvre la visionneuse et ferme le volet.
    await pg.locator('tr[data-vn-rang="v:9302"] [data-tt-col="article"]').first().click();
    const volet = await attendre(pg, () => !!document.querySelector('[data-vn-detail] [data-vn-geste="imprimer"]'), null, 10000);
    const nPdf = await pg.evaluate(() => window.__pdfs.length);
    await pg.locator('[data-vn-detail] [data-vn-geste="imprimer"]').first().click(); o.touchers++;
    const vis2 = await attendre(pg, (n) => !!document.querySelector('[data-visionneuse-pdf="pret"]') && window.__pdfs.length > n, nPdf, 30000);
    const cn2 = codesEtNums((await b64DeVisionneuse(pg).then((x) => (x ? lirePdf(x) : []))));
    const dv2 = await devant(pg);
    dit(volet && vis2 && cn2.length === 1 && cn2[0].code === '9302' && !dv2.length, `${nom} : O7 « Imprimer » du volet ⇒ la visionneuse (CE bordereau), le volet fermé, rien d'autre devant`, JSON.stringify({ volet, vis2, cn2, dv2 }));
    await shot(pg, `${nom}-volet`);
    await toucher(o, '[data-visionneuse-fermer]');
    dit((await deborde(pg)) <= 1, `${nom} : rien ne déborde`);
    dit(o.errs.length === 0, `${nom} : aucune erreur d'app`, o.errs.join(' | ').slice(0, 200));
  } catch (e) { dit(false, `${nom} : le scénario O s'exécute`, String(e.message).slice(0, 200)); await shot(pg, `${nom}-erreur`); }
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
      if (v === 'T') await scenarioT(b, '390');
      else if (v === 'O') await scenarioO(b, '1512');
      else if (v === 'T-sombre') await scenarioT(b, '390-sombre', true);
      else if (v === 'O-sombre') await scenarioO(b, '1512-sombre', true);
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.stack || e.message || e).slice(0, 300)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\nKO imprimer-ligne : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK imprimer-ligne : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
