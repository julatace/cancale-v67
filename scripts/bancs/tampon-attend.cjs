// ════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — L'ÉTIQUETTE ATTEND L'OFFRE ET LES N° (31 déc., Julien : « toujours pas les numéros sur mes bordereaux »)
//    node scripts/bancs/tampon-attend.cjs    (NAVIGATEUR=webkit · BANC_DIST=<dist> · SHOTS=<dossier> : PDF et captures · CAS=lot,ligne…)
//  390 px tactile, l'identité d'un iPhone (VRM prépare alors le PDF d'avance), données INVENTÉES (le monde de tout-imprimer). La réponse
//  de l'offre est TENUE jusqu'après le toucher ; le PDF est relu (pdf.js).
//   avance   rien n'est préparé avant l'offre ; après, le PDF préparé porte les cinq N° ;
//   lot      « Imprimer » touché avant l'offre ⇒ attente dite, puis l'aperçu, puis SON toucher : le PDF porte les cinq N° ;
//   ligne    « Imprimer » d'UNE rangée ⇒ après l'attente, « Ouvrir le PDF » (Safari refuse un partage hors du geste) : SON N° ;
//   directe  l'écran Ventes, « Imprimer » d'une vente (`imprimerBordereauVente`) ⇒ même attente, SON N° ;
//   douteux  (1er janv.) DEUX articles au même titre (N° 24 et 31), la transaction de la vente pas lue, un N° donné d'office (27) : ce N° n'est
//            écrit ni à l'écran ni sur un PDF ; « N° pas encore sûr » ; « Choisir l'article » ⇒ SON N° (24) ;
//   tardif   la même, la transaction arrive pendant l'attente ⇒ N° 24, sans question ;
//   perimee  une étiquette imprimée « 27 » (n:9204), l'article est le 24 ⇒ « L'étiquette porte 27, l'article est le 24 », UNE fois, et sur sa rangée ;
//   jamais   l'offre ne répond pas ⇒ 8 s, puis la question ; « Attendre » n'imprime rien, « Imprimer sans numéro » donne le titre ;
//   inconnu  un N° vraiment absent (aucune fiche) ⇒ aucune attente sans fin : l'étiquette dit « N° ? » avec le titre.
// ════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
// (11 nov., webkit-fiable) `NAVIGATEUR=webkit` : le même banc sous le moteur de Safari (_navigateur.cjs).
const { lancer, estWebkit } = require('./_navigateur.cjs');
const PW_NAV = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const { pathToFileURL } = require('url');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const PDFJS = fs.existsSync(path.join(NM, 'pdfjs-dist')) ? path.join(NM, 'pdfjs-dist') : '/opt/npm-tools/node_modules/pdfjs-dist';
const DIST = path.resolve(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'));
const PORT = Number(process.env.BANC_PORT || 4497);
const SHOTS = process.env.SHOTS || '';
const MAINTENANT = Date.now(), H = 3600000, J = 24 * H;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const dansJ = (j) => new Date(MAINTENANT + j * J).toISOString();
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
// tx, titre, suivi (sa forme dit le transporteur), N°, PDF présent
const V = [
  { tx: 9201, titre: 'Alpha Nike taille 42', suivi: '41234567', num: '21' },
  { tx: 9202, titre: 'Bravo Adidas taille 40', suivi: 'XW123456789TS', num: '22' },
  { tx: 9203, titre: 'Charlie Asics taille 41', suivi: '42234567', num: '23', aVerifier: true },
  { tx: 9204, titre: 'Delta Puma taille 39', suivi: '', num: '24' },
  { tx: 9205, titre: 'Echo Vans taille 38', suivi: 'XW223456789TS', num: '25' },
];
const TR = { 9201: 'mondialrelay', 9202: 'chronopost', 9203: 'mondialrelay', 9204: 'autres', 9205: 'chronopost', V1: 'chronopost' };
const VC_TITRE = 'Foxtrot Cabas cuir';

async function pdfInvente(code) {
  const { PDFDocument, StandardFonts } = require(path.join(NM, 'pdf-lib'));
  const d = await PDFDocument.create(); const p = d.addPage([288, 432]); const f = await d.embedFont(StandardFonts.Helvetica);
  p.drawText('ETIQUETTE ' + code, { x: 20, y: 400, size: 12, font: f });
  return Buffer.from(await d.save()).toString('base64');
}
async function pagesDuPdf(b64) {
  const pdfjs = await import(pathToFileURL(path.join(PDFJS, 'legacy', 'build', 'pdf.mjs')).href);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(Buffer.from(b64, 'base64')), verbosity: 0 }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' '));
  return out;
}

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


async function ouvrir(b, LIGNES, { offre = 'tenue', tab = 'cat_bord', ls = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: PW_NAV.devices['iPhone 13'].userAgent, colorScheme: 'dark' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('crash', () => { tombee = true; console.log('   !! la page du navigateur est tombée (crash)'); });
  // Les fiches N° sont DÉJÀ sur l'appareil (comme chez lui) : sans elles, une vente lue avant la ligne
  // `main` reçoit un numéro neuf (règle « une annonce sans numéro en reçoit un ») et le banc mesurerait la course.
  const mainData = LIGNES.find((r) => r.id === 'main').data;
  await pg.addInitScript((m) => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true');
      // (11 nov., arbitrage c) Le N°21 est rangé : Garage · Étagère du fond (le plan du Stock, sur l'appareil).
      localStorage.setItem('vrm_room_plan', JSON.stringify({ rooms: [{ id: 'r1', name: 'Garage', room: { w: 8, h: 6, wallH: 3 }, items: [{ id: 'm1', type: 'metal', name: 'Étagère du fond', x: 1, y: 0, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '4_0': ['21'] } }] }], active: 'r1' }));
      if (!sessionStorage.getItem('banc_init')) { sessionStorage.setItem('banc_init', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros)); } } catch (_) {}
    localStorage.setItem('vrm_imprimante', JSON.stringify('normale'));
    window.__partages = []; window.__ouverts = []; try { navigator.canShare = () => true; navigator.share = async (d) => { if (d && d.files && d.files[0]) window.__ouverts.push(d.files[0]); window.__partages.push({ n: d && d.files ? d.files.length : 0, geste: navigator.userActivation ? navigator.userActivation.isActive : null }); }; } catch (_) {}
    window.__pdfs = [];
    const o = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { try { if (blob && blob.type === 'application/pdf') window.__pdfs.push(blob); } catch (_) {} return o(blob); };
  }, mainData);
  await pg.addInitScript((o) => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, ls);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', (r) => {
    const n = path.basename(new URL(r.request().url()).pathname);
    const f = path.join(PDFJS, 'build', n.replace(/\.js$/, '.mjs'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
  });
  await pg.addInitScript((port) => { import(`http://localhost:${port}/__pdfjs/pdf.min.mjs`).then((m) => { window.pdfjsLib = { ...m, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } }; }).catch(() => {}); }, PORT);
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
    const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // (29 déc.) Vestiaire est « Bientôt » pour un client (décision du 22 déc., api/_lib/plateformes-ouvertes.js) : ce banc joue
  // Julien, le PROPRIÉTAIRE (il garde les quatre sites) — la réponse d'abonnement que son serveur rend, après la route générique.
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);
  let repondre = () => {}; const feu = new Promise((r) => { repondre = r; });
  await pg.route(/\/api\/compte\?[^#]*mode=abonnement/, async (r) => { if (offre === 'tenue') await feu; return r.fallback().catch(() => {}); });
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  if (tab === 'cat_ventes') await pg.waitForSelector('[data-fu-imprimer="9201"]', { timeout: 60000 }).catch(() => {});
  else await pg.waitForFunction(() => document.querySelectorAll('[data-vn-rang]').length >= 5 && [...document.querySelectorAll('[data-vn-plein]')].some((e) => e.getClientRects().length), null, { timeout: 60000 }).catch(() => {});
  return { ctx, pg, errs, repondre };
}
const nPdf = (pg) => pg.evaluate(() => window.__pdfs.length);
// Les pages des PDF composés (`__pdfs`) ou OUVERTS par lui (`__ouverts`, le fichier remis à iOS) : le lot, ses transporteurs et ses rangées
// préparées d'avance sont autant de PDF ; `tx` ⇒ seulement les pages de CE bordereau.
async function pagesDe(pg, nom, quoi = '__pdfs', tx = '') {
  const L = await pg.evaluate(async (quoi) => { const out = []; for (const bl of window[quoi]) { const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); out.push(btoa(s)); } return out; }, quoi);
  const out = []; let garde = null, g = 0;
  for (const b64 of L) { const P = (await pagesDuPdf(b64)).filter((t) => !tx || t.includes('ETIQUETTE ' + tx)); if (P.length > g) { g = P.length; garde = b64; } out.push(...P); }
  if (garde && SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `etiquettes-${nom}.pdf`), Buffer.from(garde, 'base64')); }
  return out;
}
const muettes = (pages) => pages.filter((t) => /ETIQUETTE/.test(t) && !/N° ?\d/.test(t)).map((t) => t.slice(0, 80));
const nums = (pages) => V.filter((v) => new RegExp(`N° ?${v.num}(\\D|$)`).test(pages.join(' ').replace(/ETIQUETTE \S+/g, ''))).map((v) => v.num);
const photo = async (pg, nom) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `etiquettes-${nom}.png`) }).catch(() => {}); } };
const texte = (pg) => pg.evaluate(() => document.body.innerText);
const taper = async (pg, sel) => { const l = pg.locator(sel).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {}); await l.tap({ timeout: 15000 }); };
// Un N° « à vérifier » (23) : la question du §5 passe avant ; on y répond comme il le ferait.
const verifier = (pg) => pg.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /J.ai vérifié, imprimer/.test(x.innerText)).pop(); if (b) { b.click(); return true; } return false; });
const attendreQue = async (pg, f, ms = 45000) => { for (const fin = Date.now() + ms; Date.now() < fin;) { if (await f()) return true; await pg.waitForTimeout(200); } return false; };

// Deux articles au même titre (« Delta Puma taille 39 » : N° 24 et 31), la vente 9204 dont la transaction n'a pas été lue, le N° 27 donné d'office.
const AUTO27 = { 9204: { numero: '27', autoAssigned: true, autoShip: true } }, DOUTE = { vinted_sale_overrides: JSON.stringify(AUTO27) };
const douteuse = (L) => L.filter((r) => r.id !== 'harvest_111_txn_9204').map((r) => (r.id !== 'main' ? r : { ...r, data: { ...r.data, vinted_used_numeros: [...r.data.vinted_used_numeros, 27, 31], vinted_sale_overrides: AUTO27,
  vinted_annonce_numeros: { ...r.data.vinted_annonce_numeros, i9299: { numero: '31', title: 'Delta Puma taille 39', auto: false, numberedAt: ilYaH(100) } } } }));
// (WebKit de Linux tombe parfois, avant comme après la correction) une page TOMBÉE se rejoue, deux fois au plus, et se dit ; un contrôle rouge, jamais.
let tombee = false;
const CAS = {
  async avance(b, L) {
    const { ctx, pg, errs, repondre } = await ouvrir(b, L);
    await pg.waitForTimeout(6000); const n = await nPdf(pg);
    dit(n === 0, 'avance : l’offre pas lue ⇒ aucun PDF préparé', String(n));
    repondre(); await attendreQue(pg, async () => (await nPdf(pg)) > n); await pg.waitForTimeout(1500);
    const p = await pagesDe(pg, 'avance'), v = nums(p);
    dit(v.length === 5 && !muettes(p).length, 'avance : l’offre lue ⇒ le PDF préparé porte les cinq N°', JSON.stringify({ v, muettes: muettes(p) }));
    dit(!errs.length, 'avance : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close();
  },
  async lot(b, L) {
    const { ctx, pg, errs, repondre } = await ouvrir(b, L);
    await pg.waitForTimeout(5000); await taper(pg, '[data-vn-plein]'); await pg.waitForTimeout(1500);
    const dite = /Lecture des numéros/.test(await texte(pg)); await photo(pg, 'lot-1-attente');
    dit(dite && (await nPdf(pg)) === 0, 'lot : l’attente est dite, rien n’est composé', JSON.stringify({ dite, n: await nPdf(pg) }));
    repondre();
    const pret = await attendreQue(pg, async () => (await verifier(pg), pg.evaluate(() => !!document.querySelector('[data-impr-apercu="pret"] [data-impr-apercu-imprimer]:not([disabled])'))));
    await photo(pg, 'lot-2-apercu'); dit(pret, 'lot : l’aperçu s’ouvre une fois l’offre lue');
    if (pret) await taper(pg, '[data-impr-apercu-imprimer]');
    await attendreQue(pg, async () => { await verifier(pg); return pg.evaluate(() => window.__partages.length > 0 || /Ouvrir le PDF/.test(document.body.innerText)); }, 30000);
    await photo(pg, 'lot-3-pdf');
    if (!(await pg.evaluate(() => window.__partages.length))) await pg.locator('button:has-text("Ouvrir le PDF"), a:has-text("Ouvrir le PDF")').filter({ visible: true }).first().tap({ timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(800); const q = await pg.evaluate(() => window.__partages);
    const p = await pagesDe(pg, 'lot', '__ouverts'), v = nums(p);
    dit(v.length === 5 && !muettes(p).length, 'lot : le PDF OUVERT porte les cinq N°', JSON.stringify({ v, muettes: muettes(p), pages: p.length }));
    dit(q.length >= 1 && q.every((x) => x.geste !== false), 'lot : le PDF s’ouvre dans SON toucher (le partage d’iPhone a son geste)', JSON.stringify(q));
    dit(!errs.length, 'lot : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close();
  },
  async ligne(b, L) {
    const { ctx, pg, errs, repondre } = await ouvrir(b, L);
    await pg.waitForTimeout(3000); await taper(pg, '[data-vn-rang*="9201"] [data-vn-imprimer-ligne], [data-vn-imprimer-ligne*="9201"]'); await pg.waitForTimeout(2500);
    dit((await nPdf(pg)) === 0, 'ligne : rien n’est composé avant l’offre', String(await nPdf(pg)));
    await pg.waitForTimeout(3500); repondre();   // le geste d'iPhone (5 s) est expiré quand le PDF arrive
    const bouton = await attendreQue(pg, async () => pg.evaluate(() => window.__partages.length > 0 || [...document.querySelectorAll('button, a')].some((x) => x.getClientRects().length && /Ouvrir le PDF/.test(x.innerText))));
    await photo(pg, 'ligne-1-ouvrir'); const av = await pg.evaluate(() => window.__partages);
    dit(bouton && av.length === 0, 'ligne : après l’attente, « Ouvrir le PDF » est montré (aucun partage hors du geste)', JSON.stringify({ bouton, av }));
    await pg.locator('button:has-text("Ouvrir le PDF"), a:has-text("Ouvrir le PDF")').filter({ visible: true }).first().tap({ timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(800);
    const q = await pg.evaluate(() => window.__partages); dit(q.length === 1 && q[0].geste !== false, 'ligne : SON toucher ouvre le PDF', JSON.stringify(q));
    const p = await pagesDe(pg, 'ligne', '__ouverts');
    dit(p.length === 1 && /ETIQUETTE 9201/.test(p[0]) && /N° ?21(\D|$)/.test(p[0]), 'ligne : l’étiquette OUVERTE est la sienne et porte SON N° (21)', JSON.stringify(p.map((x) => x.slice(0, 100))));
    const gi = await pg.evaluate(() => (JSON.parse(localStorage.getItem('vinted_bords_printed') || '{}'))['n:9201'] || null); dit(!!gi && gi.n === '21' && Date.parse(gi.at) > 0, 'ligne : le N° imprimé (21) et l’heure sont gardés', JSON.stringify(gi));
    dit(!errs.length, 'ligne : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close();
  },
  async directe(b, L) {
    const { ctx, pg, errs, repondre } = await ouvrir(b, L, { tab: 'cat_ventes', ls: { vrm_banc_dom_ancien: '1' } });   // la ligne de vente d'avant : le seul écran qui appelle encore cette route
    await pg.waitForTimeout(3000); await photo(pg, 'directe-0'); await taper(pg, '[data-fu-imprimer="9201"]'); await pg.waitForTimeout(2500);
    dit((await nPdf(pg)) === 0, 'directe : rien n’est composé avant l’offre', String(await nPdf(pg)));
    await pg.waitForTimeout(3500); repondre();
    const pret = await attendreQue(pg, async () => (await verifier(pg), pg.evaluate(() => window.__partages.length > 0 || [...document.querySelectorAll('button, a')].some((x) => x.getClientRects().length && /Ouvrir le PDF/.test(x.innerText)))));
    await photo(pg, 'directe-1-ouvrir'); const av = await pg.evaluate(() => window.__partages);
    if (!av.length) await pg.locator('button:has-text("Ouvrir le PDF"), a:has-text("Ouvrir le PDF")').filter({ visible: true }).first().tap({ timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(800); const q = await pg.evaluate(() => window.__partages);
    const p = await pagesDe(pg, 'directe', '__ouverts');
    dit(p.length === 1 && /ETIQUETTE 9201/.test(p[0]) && /N° ?21(\D|$)/.test(p[0]), 'directe : l’étiquette OUVERTE porte SON N° (21)', JSON.stringify({ p: p.map((x) => x.slice(0, 100)), composees: (await pagesDe(pg, 'directe-composee', '__pdfs', '9201')).map((x) => x.slice(0, 100)) }));
    dit(pret && q.length === 1 && q[0].geste !== false, 'directe : le PDF s’ouvre dans SON toucher', JSON.stringify({ pret, av, q }));
    dit(!errs.length, 'directe : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close();
  },
  async jamais(b, L) {
    const { ctx, pg, errs } = await ouvrir(b, L);
    await pg.waitForTimeout(3000); const t0 = Date.now(); await taper(pg, '[data-vn-imprimer-ligne*="9202"], [data-vn-rang*="9202"] [data-vn-imprimer-ligne]');
    const q = await attendreQue(pg, async () => /Ton abonnement se charge encore/.test(await texte(pg)), 25000), ms = Date.now() - t0; await photo(pg, 'jamais-1-question');
    dit(q && ms >= 7000 && ms < 20000 && (await nPdf(pg)) === 0, 'jamais : au bout de 8 s, la question ; rien d’imprimé', JSON.stringify({ q, ms }));
    await pg.evaluate(() => { const x = [...document.querySelectorAll('button')].filter((e) => e.innerText.trim() === 'Attendre').pop(); if (x) x.click(); }); await pg.waitForTimeout(1500);
    dit((await nPdf(pg)) === 0, 'jamais : « Attendre » n’imprime rien', String(await nPdf(pg)));
    await taper(pg, '[data-vn-imprimer-ligne*="9202"], [data-vn-rang*="9202"] [data-vn-imprimer-ligne]'); await attendreQue(pg, async () => /Ton abonnement se charge encore/.test(await texte(pg)), 25000);
    await pg.evaluate(() => { const x = [...document.querySelectorAll('button')].filter((e) => e.innerText.trim() === 'Imprimer sans numéro').pop(); if (x) x.click(); });
    await attendreQue(pg, async () => (await nPdf(pg)) > 0, 30000); const p = await pagesDe(pg, 'jamais', '__pdfs', '9202');
    dit(p.length && /Bravo/.test(p.join(' ')) && !/N°/.test(p.join(' ')), 'jamais : « Imprimer sans numéro » ⇒ le titre seul, demandé par lui', JSON.stringify(p.map((x) => x.slice(0, 100))));
    dit(!errs.length, 'jamais : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close();
  },
  async douteux(b, L) { const { ctx, pg, errs } = await ouvrir(b, douteuse(L), { offre: 'lue', ls: DOUTE });
    await pg.waitForTimeout(7000); await photo(pg, 'douteux-0');
    const rang = await pg.evaluate(() => { const r = document.querySelector('[data-vn-rang*="9204"]'); return r ? { num: r.getAttribute('data-vn-num') || '', t: r.innerText.replace(/\s+/g, ' ') } : null; });
    dit(!!rang && rang.num === '' && !/\b27\b/.test(rang.t) && /N° à vérifier/.test(rang.t), 'douteux : la rangée dit « N° à vérifier », jamais le 27 donné d’office', JSON.stringify(rang));
    dit(!/N° ?27/.test((await pagesDe(pg, 'douteux-avance', '__pdfs', '9204')).join(' ')), 'douteux : aucun PDF préparé d’avance ne porte ce N°');
    await taper(pg, '[data-vn-imprimer-ligne*="9204"], [data-vn-rang*="9204"] [data-vn-imprimer-ligne]');
    const q = await attendreQue(pg, async () => /N° pas encore sûr/.test(await texte(pg)), 25000); await photo(pg, 'douteux-1-question');
    dit(q && !(await pagesDe(pg, 'douteux', '__pdfs', '9204')).length, 'douteux : toujours pas lue ⇒ « N° pas encore sûr », rien d’imprimé', String(q));
    await pg.locator('[data-choix="choisir"]').tap({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(700); await photo(pg, 'douteux-2-choix');
    const ch = await pg.evaluate(() => [...document.querySelectorAll('[data-choix]')].map((x) => x.getAttribute('data-choix')));
    dit(ch.includes('24') && ch.includes('31') && !ch.includes('27'), 'douteux : les deux articles au même titre sont proposés, aucun n’est choisi à sa place', JSON.stringify(ch));
    await pg.locator('[data-choix="24"]').tap({ timeout: 8000 }).catch(() => {});
    await attendreQue(pg, async () => (await pagesDe(pg, 'douteux', '__pdfs', '9204')).length > 0, 40000); const p = await pagesDe(pg, 'douteux', '__pdfs', '9204');
    dit(p.length > 0 && p.every((x) => /N° ?24(\D|$)/.test(x)), 'douteux : SON choix ⇒ l’étiquette porte 24', JSON.stringify(p.map((x) => x.slice(0, 100))));
    dit(!errs.length, 'douteux : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close(); },
  async tardif(b, L) { const L2 = douteuse(L), { ctx, pg, errs } = await ouvrir(b, L2, { offre: 'lue', ls: DOUTE });
    await pg.waitForTimeout(7000); L2.push({ id: 'harvest_111_txn_9204', data: { capturedAt: ilYaH(0), payload: { transaction: { id: 9204, item_id: 'i9204' } } } });
    await taper(pg, '[data-vn-imprimer-ligne*="9204"], [data-vn-rang*="9204"] [data-vn-imprimer-ligne]');
    const ok1 = await attendreQue(pg, async () => (await pagesDe(pg, 'tardif', '__pdfs', '9204')).length > 0, 40000), p = await pagesDe(pg, 'tardif', '__pdfs', '9204');
    await photo(pg, 'tardif-1');
    dit(ok1 && p.every((x) => /N° ?24(\D|$)/.test(x)) && !/N° pas encore sûr/.test(await texte(pg)), 'tardif : la transaction lue pendant l’attente ⇒ N° 24, sans question', JSON.stringify({ p: p.map((x) => x.slice(0, 100)), ecran: ok1 ? '' : (await texte(pg)).replace(/\s+/g, ' ').slice(-420) }));
    // (1er janv.) La rangée suit : jamais le 27 d'avant gardé à l'écran (`memoVersion` ne relisait pas sa clé quand React rendait deux fois d'affilée).
    await attendreQue(pg, async () => (await pg.evaluate(() => (document.querySelector('[data-vn-rang*="9204"]') || { getAttribute: () => '' }).getAttribute('data-vn-num'))) === '24', 20000);
    const nr = await pg.evaluate(() => (document.querySelector('[data-vn-rang*="9204"]') || { getAttribute: () => null }).getAttribute('data-vn-num')); dit(nr === '24', 'tardif : la rangée affiche 24 elle aussi', String(nr));
    // (1er janv.) Deux PDF COMPOSÉS (le lot préparé d'avance, puis la page de la rangée qui en est extraite) ; il n'en REÇOIT qu'un, d'une page.
    const avant = await pg.evaluate(() => window.__ouverts.length), bt = pg.locator('button, a').filter({ hasText: /^\s*Ouvrir le PDF\s*$/, visible: true }).last();
    await bt.waitFor({ timeout: 20000 }).catch(() => {}); await bt.tap({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(2500);
    const o = await pg.evaluate(() => ({ remis: window.__ouverts.length, partages: window.__partages.length })), po = await pagesDe(pg, 'tardif-ouvert', '__ouverts');
    dit(avant === 0 && o.remis === 1 && o.partages === 1 && po.length === 1 && /ETIQUETTE 9204/.test(po[0]) && /N° ?24(\D|$)/.test(po[0]), 'tardif : un seul PDF lui est remis, une seule page (24)', JSON.stringify({ avant, ...o, pages: po.map((x) => x.slice(0, 80)) }));
    dit(!errs.length, 'tardif : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close(); },
  async perimee(b, L) { const at = ilYaH(1), R0 = { 9204: at, 'n:9204': { n: '27', at } };
    const L2 = L.map((r) => (r.id !== 'main' ? r : { ...r, data: { ...r.data, vinted_bords_printed: R0 } })), { ctx, pg, errs } = await ouvrir(b, L2, { offre: 'lue', ls: { vinted_bords_printed: JSON.stringify(R0) } });
    const re = /L.étiquette porte 27, l.article est le 24/, vu = await attendreQue(pg, async () => re.test(await texte(pg)), 30000); await photo(pg, 'perimee-1');
    dit(vu, 'perimee : « L’étiquette porte 27, l’article est le 24 »');
    await pg.evaluate(() => { const x = [...document.querySelectorAll('button')].filter((e) => e.innerText.trim() === 'Compris').pop(); if (x) x.click(); }); await pg.waitForTimeout(6000);
    const g = await pg.evaluate(() => JSON.parse(localStorage.getItem('vinted_bords_printed') || '{}'));
    dit(!(await pg.evaluate(() => [...document.querySelectorAll('[data-confirmation]')].some((e) => e.getClientRects().length))) && g['n:9204'] && g['n:9204'].dit === '24' && g['n:9204'].n === '27' && typeof g[9204] === 'string', 'perimee : dit UNE fois, rangé ; la date d’impression ne change pas', JSON.stringify(g));
    dit(!errs.length, 'perimee : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close(); },
  async inconnu(b, L) {
    const L2 = L.filter((r) => r.id !== 'harvest_111_txn_9204').map((r) => (r.id === 'main' ? { ...r, data: { ...r.data, vinted_annonce_numeros: {} } } : r));   // aucune fiche : VRM ne donne aucun N° d'office
    const { ctx, pg, errs } = await ouvrir(b, L2, { offre: 'lue' });
    await pg.waitForTimeout(6000); const n0 = await nPdf(pg); await taper(pg, '[data-vn-imprimer-ligne*="9204"], [data-vn-rang*="9204"] [data-vn-imprimer-ligne]');
    // Sa transaction jamais lue : au bout de 8 s VRM le DEMANDE ; il imprime quand même.
    await attendreQue(pg, async () => pg.evaluate((n) => { const x = [...document.querySelectorAll('button')].filter((e) => e.innerText.trim() === 'Imprimer sans numéro').pop(); if (x && !window.__sans) { window.__sans = 1; x.click(); } return window.__pdfs.length > n || window.__partages.length > 0; }, n0), 40000); await pg.waitForTimeout(1200); const p = await pagesDe(pg, 'inconnu', '__pdfs', '9204');
    dit(/Delta/.test(p.join(' ')) && /N° ?\?/.test(p.join(' ')), 'inconnu : un N° absent se DIT sur l’étiquette (« titre · N° ? »), sans attente sans fin', JSON.stringify(p.map((x) => x.slice(0, 120))));
    dit(!errs.length, 'inconnu : aucune erreur', errs.join(' | ').slice(0, 200)); await ctx.close();
  },
};
const OPTS = { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] };
let srvPret;
(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    const LIGNES = [
      { id: 'main', data: { vinted_used_numeros: [12, 21, 22, 23, 24, 25], vinted_annonce_numeros: Object.fromEntries(V.map((v) => [`i${v.tx}`, { numero: v.num, title: v.titre, auto: v.aVerifier ? undefined : false, numberedAt: v.aVerifier ? '2026-10-15T10:00:00.000Z' : ilYaH(200) }])) } },
      { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: V.map((v, i) => ({ transaction_id: v.tx, title: v.titre, price: { amount: '50', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: ilYaH(20 + i) })) } } },
      ...V.map((v) => ({ id: `harvest_111_txn_${v.tx}`, data: { capturedAt: ilYaH(1), payload: { transaction: { id: v.tx, item_id: `i${v.tx}` } } } })),
      ...await Promise.all(V.map(async (v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: '111', filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYaH(2), pdfB64: await pdfInvente(String(v.tx)), suivi: v.suivi } }))),
      { id: 'vc_ventes', data: { lectures: { 'a-expedier': { at: ilYaH(0.3), complet: true }, ventes: { at: ilYaH(0.3) } }, ventes: {
        V1: { productId: '71000001', aExpedier: true, limite: dansJ(3), date: ilYaH(5), titre: VC_TITRE, etat: 'ACTION_NEEDED', num: '12',
          montant: { valeur: 180.5, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost', suivi: 'XW000000001FR', etiquette: true, bordereau: { id: 'vc_label_71000001', at: ilYaH(1) } },
      } } },
      { id: 'vc_label_71000001', data: { b64: await pdfInvente('V1'), at: ilYaH(1) } },
    ];
    b = await lancer(PW_NAV, OPTS);
    for (const c of String(process.env.CAS || Object.keys(CAS).join(',')).split(',')) { console.log(`── ${c}`); for (let essai = 1; essai <= 3; essai++) try { tombee = false; await CAS[c](b, LIGNES); break; } catch (e) { if (tombee && essai < 3) { console.log(`   la page est tombée : le cas ${c} se rejoue (${essai + 1}/3)`); await b.close().catch(() => {}); b = await lancer(PW_NAV, OPTS); continue; } dit(false, `${c} : le cas s’exécute`, String(e && e.message).split('\n')[0].slice(0, 250)); break; } }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\nKO tampon-attend : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK tampon-attend : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
