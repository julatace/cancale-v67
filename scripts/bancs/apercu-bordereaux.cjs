// ════════════════════════════════════════════════════════════════════════════
// Banc : L'APERÇU DES BORDEREAUX REFAIT — l'attente qui suit les étapes réelles, l'étiquette en grand (1er déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je veux que tu fasses une animation le temps que la génération du bordereau soit finie, je veux que tout
// soit parfait parce que là je n'aime pas le design ».
// L'app CONSTRUITE (dist/), 1512 (souris) et 390 (iPhone tactile), clair et sombre (AB_SOMBRE=1). Cinq ventes
// INVENTÉES, chacune avec un bordereau de forme réaliste fabriqué par pdf-lib (_bordereaux-inventes.cjs : Vinted Go,
// Mondial Relay, Relais Colis, Chronopost, Colissimo — consignes du transporteur + étiquette, adresse inventée).
//  A1 « Imprimer (5) » ⇒ la feuille s'ouvre AU TOUCHER sur l'attente : la lecture du 4ᵉ PDF est TENUE (requête
//     retenue, jamais un délai fixe, §6.5) ⇒ 3 feuillets « lus », 2 en attente, compteur « 3/5 », aucun aperçu encore ;
//  A2 rien ne bouge tant que la requête est tenue (aucune progression simulée) ;
//  A3 relâchée ⇒ chaque feuillet tamponné puis l'aperçu : 5 diapositives, la 1ʳᵉ cadrée sur l'ÉTIQUETTE, le ruban de 5
//     vignettes avec leur N°, UNE phrase visible, UN bouton plein « Imprimer 5 bordereaux » ; rien d'ouvert ;
//  A4 une vignette touchée ⇒ ce bordereau ; « Page entière » ⇒ la page avec les consignes ;
//  A5 « Imprimer » ⇒ le PDF : 5 pages, chacune SON N° ;
//  B1 le PDF de la 3ᵉ vente répond 503 ⇒ l'aperçu des 4 autres et « 1 bordereau manque : N°262 … la base n'a pas
//     répondu » avec « Réessayer » ; Réessayer (la base répond) ⇒ 5 ;
//  (2 déc., lot bordereau-format — Julien : « Pourquoi ici j'ai un bordereau d'imprimante thermique alors que j'ai
//  sélectionné classique ? ») A3 la diapositive montre la FEUILLE ENTIÈRE (ce qui sort de l'imprimante), la pastille
//  « Classique · A4 » rappelle le papier ; A5 chaque page du PDF est une A4 (595×842) — la Colissimo 10×15 comprise ;
//  C1 une vente sans identité d'annonce (aucun N°) : sa vignette dit « N° ? » (14 déc. ; « Attente Vinted » avant, jamais « — ») ; C2 la pastille
//     touchée ⇒ le choix du papier ; « Thermique » ⇒ l'aperçu refait, pastille « Thermique · 10×15 », et le PDF :
//     chaque page 100×150 mm (283×425 pt).
//  PARTOUT : aucune erreur d'app, rien ne déborde. SHOTS=dossier : captures ; VIDEO=dossier : vidéo de A (attente puis aperçu).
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
  { tx: 9505, titre: 'Salomon XT-6 noire gomme taille 44 édition collection hiver', num: '264' },   // (14 déc.) sans N° : « <titre coupé> · N° ? »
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
async function ouvrir(b, { tactile, LIGNES, regle, video, papier = 'normale', numeroEcrit = false }) {
  const vue = tactile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: IPHONE } : { viewport: { width: 1512, height: 950 } };
  const ctx = await b.newContext({ ...vue, locale: 'fr-FR', ...(video ? { recordVideo: { dir: video, size: tactile ? { width: 390, height: 844 } : { width: 1512, height: 950 } } } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const mainData = LIGNES.find((r) => r.id === 'main').data;
  await pg.addInitScript(({ m, sombre, papier, numeroEcrit }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); localStorage.setItem('vrm_langue', JSON.stringify('fr'));
      localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros));
        localStorage.setItem('vrm_imprimante', JSON.stringify(papier)); localStorage.removeItem('vrm_tampons');
        // « Il numérote lui-même » : VRM ne donne aucun N° neuf à une vente — sans identité d'annonce, elle reste sans N°.
        if (numeroEcrit) localStorage.setItem('vrm_numero_ecrit', JSON.stringify({ actif: true }));
      }
    } catch (_) {}
    window.__ouvertures = [];
    try { Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) }); } catch (_) {}
    try { Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { window.__ouvertures.push({ voie: 'partage', blob: d && d.files && d.files[0] }); return Promise.resolve(); } }); } catch (_) {}
    window.open = (u) => { window.__ouvertures.push({ voie: 'onglet', url: String(u) }); return null; };
    window.print = () => {};
  }, { m: mainData, sombre: SOMBRE, papier, numeroEcrit });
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
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, tactile };
}
let nShot = 0;
const shot = async (pg, nom) => { if (SHOTS) { try { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `apercu-${String(++nShot).padStart(2, '0')}-${nom}${SOMBRE ? '-sombre' : ''}.png`), timeout: 60000 }); } catch (_) {} } };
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

async function scenarioA(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  const LIGNES = await donnees();
  let relacher; const regle = { tenir: { 9504: new Promise((r) => { relacher = r; }) } };
  const o = await ouvrir(b, { tactile, LIGNES, regle, video: VIDEO ? path.join(VIDEO, `${vue}${SOMBRE ? '-sombre' : ''}`) : '' });
  const { pg } = o;
  try {
    await attendre(pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '5'; }, null, 60000);
    await pg.waitForTimeout(400);
    await toucher(o, '[data-impr-lot]');
    const tenu = await attendre(pg, () => document.querySelectorAll('[data-impr-attente-carte][data-etat="lu"]').length === 3, null, 60000);
    await pg.waitForTimeout(350);
    const e1 = await etatAttente(pg);
    dit(tenu && e1.a === 'lecture' && e1.cartes.filter((x) => x === 'lu').length === 3 && e1.cartes.filter((x) => x === 'attente').length === 2 && /^3\/5$/.test(e1.compteur.replace(/\s/g, '')) && e1.items === 0 && e1.ouv === 0,
      `${nom} : A1 l'attente suit la lecture réelle : 3 lus, 2 en attente, « 3/5 », pas encore d'aperçu, rien d'ouvert`, JSON.stringify(e1));
    await shot(pg, `${vue}-attente`);
    await pg.waitForTimeout(1500);
    const e2 = await etatAttente(pg);
    dit(JSON.stringify(e2.cartes) === JSON.stringify(e1.cartes) && e2.compteur === e1.compteur, `${nom} : A2 rien n'avance tant que le 4ᵉ PDF est tenu (aucune progression simulée)`, JSON.stringify(e2));
    const t0 = Date.now();
    relacher();
    const vu = await attendre(pg, toutPret, null, 60000);
    const dt = Date.now() - t0;
    await pg.waitForTimeout(300);
    const e3 = await pg.evaluate(() => ({
      n: document.querySelectorAll('[data-impr-apercu-item]').length,
      cadres: [...document.querySelectorAll('[data-impr-apercu-item] [data-impr-apercu-cadre]')].map((e) => e.getAttribute('data-impr-apercu-cadre')),
      papier: ((document.querySelector('[data-impr-apercu-format]') || {}).textContent || '').replace(/[▾\s]+$/, '').trim(),
      bascule: !!document.querySelector('[data-impr-apercu-vue-btn]'),
      vignettes: [...document.querySelectorAll('[data-impr-apercu-vignette]')].map((e) => e.textContent.trim()),
      pleins: [...document.querySelectorAll('[data-impr-apercu] [data-impr-apercu-imprimer]')].map((e) => e.textContent.trim()),
      phrase: (document.querySelector('.vrm-apx-phrase') || {}).textContent || '',
      pourquoiOuvert: !!document.querySelector('[data-impr-apercu-pourquoi][open]'),
      ancienne: !!Array.from(document.querySelectorAll('[data-impr-apercu] p')).find((p) => /Déplace un tampon/.test(p.textContent)),
      ouv: window.__ouvertures.length,
    }));
    dit(vu && e3.n === 5, `${nom} : A3 relâché ⇒ l'aperçu des 5 bordereaux`, `${dt} ms après la réponse`);
    dit(e3.cadres.length === 5 && e3.cadres.every((c) => c === 'page') && !e3.bascule, `${nom} : A3 chaque diapositive montre la FEUILLE ENTIÈRE (ce qui sort de l'imprimante), sans bascule « Étiquette »`, e3.cadres.join(','));
    dit(e3.papier === 'Classique · A4', `${nom} : A3 la pastille rappelle le papier « Classique · A4 »`, e3.papier);
    dit(e3.vignettes.length === 5 && e3.vignettes.join(',') === V.map((v) => `N°${v.num}`).join(','), `${nom} : A3 le ruban : 5 vignettes avec leur N°`, e3.vignettes.join(','));
    dit(e3.pleins.length === 1 && e3.pleins[0] === 'Imprimer 5 bordereaux', `${nom} : A3 UN bouton plein « Imprimer 5 bordereaux »`, JSON.stringify(e3.pleins));
    dit(e3.phrase.split(/\s+/).filter(Boolean).length <= 8 && !e3.pourquoiOuvert && !e3.ancienne, `${nom} : A3 une phrase (≤ 8 mots), le reste sous « Pourquoi ? »`, e3.phrase);
    dit(e3.ouv === 0, `${nom} : A3 rien n'est ouvert ni imprimé avant « Imprimer »`);
    await shot(pg, `${vue}-apercu`);
    await toucher(o, '[data-impr-apercu-vignette] >> nth=3');
    const act = await attendre(pg, () => document.querySelector('[data-impr-apercu-actif]') && document.querySelector('[data-impr-apercu-actif]').getAttribute('data-impr-apercu-actif') === '3', null, 5000);
    await attendre(pg, () => { const p = document.querySelector('.vrm-apx-piste'); const it = document.querySelectorAll('[data-impr-apercu-item]')[3]; return p && it && Math.abs(p.getBoundingClientRect().left - it.getBoundingClientRect().left) < 4; }, null, 4000);
    const vis = await pg.evaluate(() => { const p = document.querySelector('.vrm-apx-piste'); const it = document.querySelectorAll('[data-impr-apercu-item]')[3]; if (!p || !it) return null; const a = p.getBoundingClientRect(), c = it.getBoundingClientRect(); return Math.abs(a.left - c.left); });
    dit(act && vis != null && vis < 4, `${nom} : A4 la 4ᵉ vignette touchée ⇒ son bordereau à l'écran`, String(vis));
    await shot(pg, `${vue}-quatrieme`);
    await toucher(o, '[data-impr-apercu-vignette] >> nth=4');
    await attendre(pg, () => { const p = document.querySelector('.vrm-apx-piste'); const it = document.querySelectorAll('[data-impr-apercu-item]')[4]; return p && it && Math.abs(p.getBoundingClientRect().left - it.getBoundingClientRect().left) < 4; }, null, 4000);
    await pg.waitForTimeout(300);
    await shot(pg, `${vue}-colissimo-a4`);   // la Colissimo 10×15 d'origine, sur sa feuille A4
    dit((await deborde(pg)) <= 1, `${nom} : rien ne déborde`);
    await toucher(o, '[data-impr-apercu-imprimer]');
    await attendre(pg, () => !!document.querySelector('[data-visionneuse-cadre]') || window.__ouvertures.length > 0, null, 40000);
    await pg.waitForTimeout(1200);
    const b64 = await pdfOuvert(pg);
    const pages = b64 ? await lirePdf(b64) : [];
    dit(pages.length === 5 && V.every((v, i) => pages[i].includes(`N° ${v.num}`)), `${nom} : A5 « Imprimer » ⇒ le PDF : 5 pages, chacune SON N°`, pages.map((p) => (/N° \d+/.exec(p) || ['—'])[0]).join(','));
    dit(pages.length === 5 && pages.every((p) => { const [w, h] = p.taille; return (Math.abs(w - 595.28) < 1 && Math.abs(h - 841.89) < 1) || (Math.abs(w - 841.89) < 1 && Math.abs(h - 595.28) < 1); }), `${nom} : A5 papier classique ⇒ chaque page imprimée est une A4 (la Colissimo 10×15 comprise)`, pages.map((p) => p.taille.map(Math.round).join('×')).join(', '));
    dit(o.errs.length === 0, `${nom} : aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario A s'exécute`, String(e.message).slice(0, 300)); await shot(pg, `${vue}-erreur-a`); }
  try { relacher(); } catch (_) {}
  const v = pg.video ? pg.video() : null;
  await o.ctx.close();
  if (v && VIDEO) { try { const p = await v.path(); const cible = path.join(VIDEO, `apercu-bordereaux-${vue}${SOMBRE ? '-sombre' : ''}.webm`); fs.renameSync(p, cible); console.log('    vidéo : ' + cible); } catch (_) {} }
}

async function scenarioB(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  const LIGNES = await donnees();
  const regle = { panne: new Set(['9503']) };
  const o = await ouvrir(b, { tactile, LIGNES, regle });
  const { pg } = o;
  try {
    await attendre(pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '5'; }, null, 60000);
    await pg.waitForTimeout(400);
    await toucher(o, '[data-impr-lot]');
    await attendre(pg, toutPret, null, 60000);
    await pg.waitForTimeout(300);
    const e = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-impr-apercu-item]').length, manque: [...document.querySelectorAll('[data-impr-apercu-manque-cle]')].map((x) => x.textContent), raison: [...document.querySelectorAll('[data-impr-apercu-manque-cle]')].map((x) => x.getAttribute('data-raison')), re: !!document.querySelector('[data-impr-apercu-reessayer]'), btn: (document.querySelector('[data-impr-apercu-imprimer]') || {}).textContent }));
    dit(e.n === 4 && e.manque.length === 1 && /N°262/.test(e.manque[0]) && e.raison[0] === 'pasLu' && e.re && e.btn === 'Imprimer 4 bordereaux', `${nom} : B1 un PDF en panne ⇒ 4 en aperçu, « N°262 » nommé avec sa raison, « Réessayer »`, JSON.stringify(e));
    await pg.locator('[data-impr-apercu-manque]').scrollIntoViewIfNeeded().catch(() => {});
    await shot(pg, `${vue}-manque`);
    regle.panne.clear();
    await toucher(o, '[data-impr-apercu-reessayer]');
    const cinq = await attendre(pg, () => document.querySelectorAll('[data-impr-apercu-item]').length === 5, null, 60000);
    await attendre(pg, toutPret, null, 60000);
    dit(cinq && !(await pg.$('[data-impr-apercu-manque]')), `${nom} : B1 « Réessayer » (la base répond) ⇒ les 5`);
    dit(o.errs.length === 0, `${nom} : B aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario B s'exécute`, String(e.message).slice(0, 300)); await shot(pg, `${vue}-erreur-b`); }
  await o.ctx.close();
}

async function scenarioC(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  // La 5ᵉ vente : aucune identité d'annonce (pas de détail de transaction) et aucun N° neuf (il numérote lui-même) — le
  // cas des « — » de Julien.
  const LIGNES = await donnees({ sansNum: [9505] });
  const o = await ouvrir(b, { tactile, LIGNES, regle: null, numeroEcrit: true });
  const { pg } = o;
  try {
    await attendre(pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '5'; }, null, 60000);
    await pg.waitForTimeout(400);
    await toucher(o, '[data-impr-lot]');
    await attendre(pg, toutPret, null, 60000);
    await pg.waitForTimeout(300);
    const v1 = await pg.evaluate(() => ({ vignettes: [...document.querySelectorAll('[data-impr-apercu-vignette]')].map((e) => e.textContent.trim()), attente: [...document.querySelectorAll('[data-impr-apercu-attente-vinted]')].length }));
    dit(v1.vignettes.length === 5 && v1.vignettes[4] === 'N° ?' && v1.attente === 1 && !v1.vignettes.includes('—') && !v1.vignettes.includes('Attente Vinted'), `${nom} : C1 la vente sans identité d'annonce : sa vignette dit « N° ? », jamais « — » ni « Attente Vinted »`, v1.vignettes.join(','));
    await shot(pg, `${vue}-classique`);
    // La Colissimo (une page 10×15 d'origine) : posée sur sa feuille A4, à taille réelle.
    await toucher(o, '[data-impr-apercu-vignette] >> nth=4');
    await attendre(pg, () => { const p = document.querySelector('.vrm-apx-piste'); const it = document.querySelectorAll('[data-impr-apercu-item]')[4]; return p && it && Math.abs(p.getBoundingClientRect().left - it.getBoundingClientRect().left) < 4; }, null, 4000);
    await pg.waitForTimeout(300);
    await shot(pg, `${vue}-classique-colissimo`);
    await toucher(o, '[data-impr-apercu-format]');
    const choix = await attendre(pg, () => !!document.querySelector('[data-impr-papier-choix="thermique"]'), null, 15000);
    dit(choix, `${nom} : C2 la pastille touchée ⇒ le choix du papier`);
    await toucher(o, '[data-impr-papier-choix="thermique"]');
    const th = await attendre(pg, () => { const f = document.querySelector('[data-impr-apercu-format]'); return !!f && f.getAttribute('data-impr-apercu-format') === 'thermique'; }, null, 60000);
    await attendre(pg, toutPret, null, 60000);
    await pg.waitForTimeout(400);
    const p2 = await pg.evaluate(() => ((document.querySelector('[data-impr-apercu-format]') || {}).textContent || '').replace(/[▾\s]+$/, '').trim());
    dit(th && p2 === 'Thermique · 10×15', `${nom} : C2 « Thermique » ⇒ l'aperçu refait, pastille « Thermique · 10×15 »`, p2);
    await shot(pg, `${vue}-thermique`);
    await toucher(o, '[data-impr-apercu-imprimer]');
    await attendre(pg, () => !!document.querySelector('[data-visionneuse-cadre]') || window.__ouvertures.length > 0, null, 40000);
    await pg.waitForTimeout(1200);
    const b64 = await pdfOuvert(pg);
    const pages = b64 ? await lirePdf(b64) : [];
    dit(pages.length >= 5 && pages.every((p) => Math.abs(p.taille[0] - 283.46) < 1 && Math.abs(p.taille[1] - 425.2) < 1), `${nom} : C2 papier thermique ⇒ chaque page imprimée est une étiquette 100×150 mm`, pages.map((p) => p.taille.map(Math.round).join('×')).join(', '));
    dit((await deborde(pg)) <= 1, `${nom} : C rien ne déborde`);
    dit(o.errs.length === 0, `${nom} : C aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario C s'exécute`, String(e.message).slice(0, 300)); await shot(pg, `${vue}-erreur-c`); }
  await o.ctx.close();
}

// (5 déc., Julien : « reconnaissance par le numéro d'identifiant de l'annonce, jamais par le titre ») SCÉNARIO D, papier
// CLASSIQUE (le réglage par défaut écrit N° + titre) :
//  D1 (14 déc., Julien : « attente Vinted ça veut rien dire ») la vente sans identité d'annonce (aucun N°) : son tampon IMPRIMÉ
//     dit « <titre de CETTE vente, coupé à un mot> · N° ? » — jamais « Attente Vinted », jamais le titre seul sans « N° ? » ;
//  D2 un titre long à côté de son N° est écrit EN ENTIER (deux lignes, police réduite), jamais « … » ;
//  D3 l'aperçu le dit : « <titre> · N° ? — Le N° se pose dès que VRM lit cette vente. » sous la diapositive de cette vente ;
//  D4 la poignée du N° reste dans la page montrée.
async function scenarioD(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  const LIGNES = await donnees({ sansNum: [9505] });
  const o = await ouvrir(b, { tactile, LIGNES, regle: null, numeroEcrit: true });
  const { pg } = o;
  try {
    await attendre(pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '5'; }, null, 60000);
    await pg.waitForTimeout(400);
    await toucher(o, '[data-impr-lot]');
    await attendre(pg, toutPret, null, 60000);
    await pg.waitForTimeout(300);
    await toucher(o, '[data-impr-apercu-vignette] >> nth=4');
    await attendre(pg, () => { const p = document.querySelector('.vrm-apx-piste'); const it = document.querySelectorAll('[data-impr-apercu-item]')[4]; return p && it && Math.abs(p.getBoundingClientRect().left - it.getBoundingClientRect().left) < 4; }, null, 40000);
    await pg.waitForTimeout(400);
    const note = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-impr-apercu-sans-num] .vrm-apx-note')].find((x) => x.getClientRects().length); return e ? e.textContent.trim() : null; });
    dit(!!note && /^Salomon XT-6 noire gomme… · N° \? — /.test(note) && !/Attente Vinted/.test(note), `${nom} : D3 l'aperçu de la vente sans N° dit « <titre coupé> · N° ? — … » (ce que le tampon écrit)`, String(note));
    // D3 (décision du 2 déc., gardée) : une vente VINTED sans N° n'a PAS de bouton « Relier » (le N° vient seul de son identité).
    dit(!(await pg.$('[data-impr-apercu-relier]')), `${nom} : D3 Vinted sans N° : aucun bouton « Relier »`);
    await shot(pg, `${vue}-sans-num`);
    const poignees = await pg.evaluate(() => [...document.querySelectorAll('.vrm-apx-fenetre')].filter((f) => f.getClientRects().length).map((f) => { const F = f.getBoundingClientRect();
      return [...f.querySelectorAll('[data-tampon-poignee]')].map((h) => { const r = h.getBoundingClientRect(), d = (h.querySelector('i') || h).getBoundingClientRect(), B = h.closest('[data-tampon-el]').getBoundingClientRect();
        const recouvre = Math.max(0, Math.min(d.right, B.right) - Math.max(d.left, B.left)) * Math.max(0, Math.min(d.bottom, B.bottom) - Math.max(d.top, B.top));
        return { dedans: r.left >= F.left - 1 && r.right <= F.right + 1 && r.top >= F.top - 1 && r.bottom <= F.bottom + 1, recouvre: Math.round(recouvre), cote: h.getAttribute('data-poignee-cote') }; }); }).flat());
    dit(poignees.length > 0 && poignees.every((x) => x.dedans), `${nom} : D4 chaque poignée de N° reste dans la page montrée`, JSON.stringify(poignees.slice(0, 5)));
    dit(poignees.length > 0 && poignees.every((x) => x.recouvre <= 2), `${nom} : D4 le rond de la poignée ne couvre pas le tampon (aucun texte caché)`, JSON.stringify(poignees.slice(0, 5)));
    await toucher(o, '[data-impr-apercu-imprimer]');
    await attendre(pg, () => !!document.querySelector('[data-visionneuse-cadre]') || window.__ouvertures.length > 0, null, 40000);
    await pg.waitForTimeout(1200);
    const b64 = await pdfOuvert(pg);
    const pages = b64 ? await lirePdf(b64) : [];
    const p5 = pages[4] ? String(pages[4]) : '';
    const p5n = p5.replace(/\s+/g, ' ');
    dit(pages.length === 5 && /Salomon XT-6 noire gomme… · N° \?/.test(p5n) && !/Attente Vinted/.test(p5n) && !/collection hiver/.test(p5n), `${nom} : D1 la vente sans N° : son tampon imprimé dit « <titre coupé> · N° ? », jamais « Attente Vinted »`, p5n.slice(0, 300));
    const p2 = pages[1] ? String(pages[1]).replace(/\s+/g, ' ') : '';
    dit(/N° 261/.test(p2) && /Adidas Handball Spezial marron/.test(p2) && /hiver/.test(p2) && !/…/.test(p2), `${nom} : D2 le titre long est imprimé EN ENTIER à côté de son N° (jamais « … »)`, p2.slice(Math.max(0, p2.indexOf("N° 261") - 20), p2.indexOf("N° 261") + 200));
    dit(o.errs.length === 0, `${nom} : D aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario D s'exécute`, String(e.message).slice(0, 300)); await shot(pg, `${vue}-erreur-d`); }
  await o.ctx.close();
}

(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const v of VUES) { if (!process.env.AB_SEUL || process.env.AB_SEUL.includes('A')) await scenarioA(b, v); if (!process.env.AB_SEUL || process.env.AB_SEUL.includes('B')) await scenarioB(b, v); if (!process.env.AB_SEUL || process.env.AB_SEUL.includes('C')) await scenarioC(b, v); if (!process.env.AB_SEUL || process.env.AB_SEUL.includes('D')) await scenarioD(b, v); }
  } catch (e) { dit(false, 'le banc tourne', String(e.stack || e).slice(0, 300)); }
  try { await b.close(); } catch (_) {}
  srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'} apercu-bordereaux : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
