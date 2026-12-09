// ════════════════════════════════════════════════════════════════════════════
// Banc : BORDEREAUX v4 — la génération au rythme RÉEL et le N° qu'on déplace (9 déc., lot v4-bordereaux)
// ════════════════════════════════════════════════════════════════════════════
// Julien a validé l'animation (scratchpad animations/01-bordereau-propose) et le geste (02-numero-propose). Ce banc juge
// la RÈGLE, sur l'app CONSTRUITE (dist/, ou BANC_DIST=… pour un autre build), 1512 (souris) et 390 (iPhone, vrais
// événements tactiles), cinq ventes INVENTÉES (bordereaux fabriqués par pdf-lib, _bordereaux-inventes.cjs).
//  V1 lectures TENUES (la 3ᵉ et la 5ᵉ requête du PDF retenues, jamais un délai fixe, §6.5) ⇒ « 2 sur 5 » : n = le
//     nombre de PDF que la base a RÉELLEMENT servis, 2 étiquettes arrivées, le bouton blanc présent et ÉTEINT ;
//  V2 rien ne bouge pendant la tenue : bouton et compteur à la même place, même chiffre, aucune animation finie qui
//     tourne (seule la respiration) — aucune progression inventée ;
//  V3 la 3ᵉ relâchée ⇒ « 4 sur 5 » (la 4ᵉ n'est pas tenue, la 5ᵉ l'est), jamais 5 ;
//  V4 la 5ᵉ relâchée ⇒ chaque étiquette tamponnée de SON N°, puis la coche, puis la feuille A4, puis l'aperçu, et
//     SEULEMENT ensuite le bouton « Imprimer 5 bordereaux » s'allume ; le chiffre n'a fait que monter ;
//  R  prefers-reduced-motion : aucune animation pendant l'attente, l'aperçu sans coche ni vol ;
//  K  le PDF de la 3ᵉ vente répond 503 ⇒ SON étiquette dit « N°262 » et ≤ 5 mots (quoi faire) ; n ne la compte pas ;
//  G1 le N° suit le doigt 1:1 (transform, aucune propriété de mise en page touchée, aucun état React par image) ;
//  G2 tiré loin dehors : il résiste (élastique borné) puis se pose DANS le cadre permis (`data-cadre`) ;
//  G3 posé sur le QR : refusé (indice dit), il revient à sa place ;
//  G4 posé ailleurs : « Annuler » le ramène ; reposé : le PDF imprimé porte le N° EXACTEMENT là ;
//  G5 la poignée tirée vers l'intérieur : jamais moins de 12 mm de chiffre (`data-tn` ≥ 48,6 pt).
//  (9 déc., choix de l'orchestrateur) V1 chaque bordereau tamponné dès que SON PDF arrive (pendant la lecture tenue) ;
//  « Enregistrer » éteint pendant l'attente, allumé avec le bouton blanc ; K aucune étiquette dessinée pour le raté, une
//  carte « N°262 · PDF pas reçu » puis « Imprimer 4 bordereaux » + « Réessayer » ; G0 « Glisse le N° » au premier usage,
//  effacé au premier geste et retenu ; G6 à l'ordinateur −/+ et la molette (jamais sous 12 mm), au téléphone aucun −/+.
//  PARTOUT : aucune erreur d'app. SHOTS=dossier : captures ; VIDEO=dossier : vidéo de V.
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
async function ouvrir(b, { tactile, LIGNES, regle, video, papier = 'normale', numeroEcrit = false, reduit = false }) {
  const vue = tactile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: IPHONE } : { viewport: { width: 1512, height: 950 } };
  const ctx = await b.newContext({ ...vue, locale: 'fr-FR', ...(reduit ? { reducedMotion: 'reduce' } : {}), ...(video ? { recordVideo: { dir: video, size: tactile ? { width: 390, height: 844 } : { width: 1512, height: 950 } } } : {}) });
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
      if (regle) regle.servis = (regle.servis || 0) + 1;   // un PDF RÉELLEMENT servi (ce que n doit compter)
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
const shot = async (pg, nom) => { if (SHOTS) { try { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `bx-${String(++nShot).padStart(2, '0')}-${nom}${SOMBRE ? '-sombre' : ''}.png`), timeout: 60000 }); } catch (_) {} } };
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
  return { a: a ? a.getAttribute('data-impr-attente') : null, cartes: [...document.querySelectorAll('[data-impr-attente-carte]')].map((e) => e.getAttribute('data-etat')), compteur: a ? `${a.getAttribute('data-impr-attente-fait')}/${a.getAttribute('data-impr-attente-total')}` : '', items: document.querySelectorAll('[data-impr-apercu-item]').length, ouv: window.__ouvertures.length };
});


// ── Ce banc ──────────────────────────────────────────────────────────────────
async function lirePdfPos(b64) {
  const pdfjs = await import(pathToFileURL(path.join(PDFJS, 'legacy', 'build', 'pdf.mjs')).href);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(Buffer.from(b64, 'base64')), verbosity: 0 }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i); const v = p.getViewport({ scale: 1 });
    out.push((await p.getTextContent()).items.map((it) => { const m = pdfjs.Util.transform(v.transform, it.transform); return { s: it.str, x: m[4], y: m[5], t: Math.hypot(m[2], m[3]) }; }));
  }
  return out;
}
const lotPret = (pg) => attendre(pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '5'; }, null, 60000);
const apercuStable = async (pg) => { await pg.waitForTimeout(300); await attendre(pg, () => { const e = document.querySelector('[data-impr-apercu]'); return e && e.getAttribute('data-impr-apercu') === 'pret' && document.querySelectorAll('[data-impr-apercu-item] [data-tampons-scene][data-pret="1"] [data-tampon-el="n"]').length === document.querySelectorAll('[data-impr-apercu-item]').length; }, null, 60000); };
// Le journal de l'attente, tenu DANS la page par un observateur (chaque changement du DOM, aucun échantillonnage) :
// chaque valeur de n, chaque N° tamponné, chaque texte d'échec, et l'instant de la coche, de la feuille, de l'aperçu et
// du bouton allumé.
const installerJournal = (pg) => pg.evaluate(() => {
  const J = window.__bx = { faits: [], tampons: {}, ko: [], t: {} };
  const t0 = performance.now();
  const voir = () => {
    const a = document.querySelector('[data-impr-attente]');
    if (a) { const f = +a.getAttribute('data-impr-attente-fait'); if (J.faits[J.faits.length - 1] !== f) J.faits.push(f); }
    document.querySelectorAll('[data-impr-attente-tampon]').forEach((e) => { J.tampons[e.getAttribute('data-impr-attente-tampon')] = 1; });
    document.querySelectorAll('[data-impr-attente-ko]').forEach((k) => { const s = { num: ((k.querySelector('b') || {}).textContent || '').trim(), raison: ((k.querySelector('span') || {}).textContent || '').trim() }; if (!J.ko.some((x) => x.num === s.num && x.raison === s.raison)) J.ko.push(s); });
    const marque = (k, c) => { if (c && J.t[k] == null) J.t[k] = Math.round(performance.now() - t0); };
    marque('tampon', document.querySelector('[data-impr-attente-tampon]'));
    marque('coche', document.querySelector('[data-impr-attente] [data-coche]'));
    marque('feuille', document.querySelector('[data-impr-attente] .vrm-bx-feuille[data-on]'));
    marque('apercu', document.querySelector('[data-impr-apercu-item]'));
    const b = document.querySelector('[data-impr-apercu-imprimer]'); marque('bouton', b && !b.disabled);
  };
  new MutationObserver(voir).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  voir();
});
const journal = (pg) => pg.evaluate(() => window.__bx);
const mesure = (pg) => pg.evaluate(() => {
  const a = document.querySelector('[data-impr-attente]'), b = document.querySelector('[data-impr-apercu-imprimer]'), c = document.querySelector('[data-impr-attente] [role="status"]'), n = document.querySelector('[data-impr-attente-n]');
  const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height].map((v) => Math.round(v * 10) / 10).join(','); };
  const anims = document.getAnimations().filter((an) => an.playState === 'running' && an.effect && an.effect.target && a && a.contains(an.effect.target));
  return {
    phase: a && a.getAttribute('data-impr-attente'), fait: a ? +a.getAttribute('data-impr-attente-fait') : null, total: a ? +a.getAttribute('data-impr-attente-total') : null,
    chiffre: n && n.lastElementChild ? n.lastElementChild.textContent.trim() : null, compteur: c ? c.textContent.replace(/\s+/g, ' ').trim() : '',
    lus: document.querySelectorAll('[data-impr-attente-carte][data-etat="lu"]').length, poses: a ? +a.getAttribute('data-impr-attente-poses') : null, enregistrer: (() => { const x = document.querySelector('[data-impr-apercu-enregistrer]'); return x ? (x.disabled ? 'eteint' : 'allume') : 'absent'; })(), cartes: document.querySelectorAll('[data-impr-attente-carte]').length,
    bouton: b ? { eteint: b.disabled, boite: r(b), txt: b.textContent.trim() } : null, boiteCompteur: r(c), apercu: document.querySelectorAll('[data-impr-apercu-item]').length,
    finies: anims.filter((an) => { const t = an.effect.getComputedTiming(); return t.iterations !== Infinity; }).map((an) => an.animationName || 'transition').join(','),
    boucles: anims.filter((an) => an.effect.getComputedTiming().iterations === Infinity).map((an) => an.animationName || '?').join(','),
    toutes: anims.length,
  };
});

async function scenarioV(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  const LIGNES = await donnees();
  let r3, r5; const regle = { tenir: { 9503: new Promise((r) => { r3 = r; }), 9505: new Promise((r) => { r5 = r; }) } };
  const o = await ouvrir(b, { tactile, LIGNES, regle, video: VIDEO ? path.join(VIDEO, `${vue}${SOMBRE ? '-sombre' : ''}`) : '' });
  const { pg } = o;
  try {
    await lotPret(pg); await pg.waitForTimeout(400);
    await installerJournal(pg);
    await toucher(o, '[data-impr-lot]');
    const t1 = await attendre(pg, () => { const a = document.querySelector('[data-impr-attente]'); return a && a.getAttribute('data-impr-attente-fait') === '2' && document.querySelectorAll('[data-impr-attente-carte]').length === 2; }, null, 60000);
    // la feuille fini d'entrer (machine chargée : son glissement peut dépasser 700 ms) — le bouton à la même place deux fois
    let e1 = await mesure(pg);
    for (let i = 0; i < 16; i++) { await pg.waitForTimeout(250); const e = await mesure(pg); const pareil = e.bouton && e1.bouton && e.bouton.boite === e1.bouton.boite; e1 = e; if (pareil && i >= 2) break; }
    dit(t1 && e1.phase === 'lecture' && e1.fait === 2 && e1.fait === regle.servis && e1.chiffre === '2' && e1.total === 5 && /5/.test(e1.compteur) && e1.cartes === 2 && e1.apercu === 0,
      `${nom} : V1 lectures tenues ⇒ « 2 sur 5 » = les PDF réellement servis (${regle.servis}), 2 étiquettes, pas d'aperçu`, JSON.stringify(e1));
    dit(!!e1.bouton && e1.bouton.eteint && /^Imprimer 5 bordereaux$/.test(e1.bouton.txt), `${nom} : V1 le bouton « Imprimer 5 bordereaux » est là dès l'attente, ÉTEINT`, JSON.stringify(e1.bouton));
    // Au fil de l'eau : les 2 PDF reçus sont TAMPONNÉS pendant que la 3ᵉ lecture est tenue (on n'attend pas la dernière).
    const auFil = await attendre(pg, () => { const a = document.querySelector('[data-impr-attente]'); return a && a.getAttribute('data-impr-attente-poses') === '2'; }, null, 20000);
    const Jf = await journal(pg);
    dit(auFil && regle.servis === 2 && Jf.tampons['260'] && Jf.tampons['261'], `${nom} : V1 chaque bordereau tamponné dès que SON PDF arrive (N°260 et N°261 posés, la 3ᵉ lecture encore tenue)`, `poses ${auFil} · servis ${regle.servis} · ${Object.keys(Jf.tampons).join(',')}`);
    dit(e1.enregistrer === 'eteint', `${nom} : V1 « Enregistrer » est là, éteint pendant l'attente`, e1.enregistrer);
    await shot(pg, `${vue}-attente-2`);
    await pg.waitForTimeout(1500);
    const e2 = await mesure(pg);
    dit(e2.fait === 2 && e2.chiffre === '2' && e2.cartes === 2 && e2.bouton && e2.bouton.boite === e1.bouton.boite && e2.boiteCompteur === e1.boiteCompteur && e2.bouton.eteint,
      `${nom} : V2 rien ne bouge pendant la tenue (bouton et compteur à leur place, même chiffre)`, `${e1.bouton.boite} → ${e2.bouton && e2.bouton.boite} · ${e1.boiteCompteur} → ${e2.boiteCompteur}`);
    dit(e2.finies === '' && /respire|souffle/.test(e2.boucles) && e2.boucles.split(',').every((x) => /respire|souffle/.test(x)), `${nom} : V2 aucune animation finie pendant la tenue, seule la respiration`, `finies=[${e2.finies}] boucles=[${e2.boucles}]`);
    r3();
    const t3 = await attendre(pg, () => { const a = document.querySelector('[data-impr-attente]'); return a && a.getAttribute('data-impr-attente-fait') === '4'; }, null, 60000);
    await pg.waitForTimeout(900);
    const e3 = await mesure(pg);
    dit(t3 && e3.fait === 4 && e3.fait === regle.servis && e3.chiffre === '4' && e3.cartes === 4 && e3.bouton && e3.bouton.eteint && e3.apercu === 0, `${nom} : V3 la 3ᵉ relâchée ⇒ « 4 sur 5 » (la 5ᵉ toujours tenue), bouton éteint`, JSON.stringify(e3));
    await shot(pg, `${vue}-attente-4`);
    r5();
    const allume = await attendre(pg, () => { const b = document.querySelector('[data-impr-apercu-imprimer]'); return b && !b.disabled; }, null, 90000);
    await pg.waitForTimeout(300);
    const J = await journal(pg);
    const monte = J.faits.every((f, i) => i === 0 || f >= J.faits[i - 1]);
    dit(monte && J.faits.includes(2) && J.faits.includes(4) && J.faits[J.faits.length - 1] === 5 && regle.servis === 5, `${nom} : V4 n n'a fait que monter, au rythme des PDF servis`, J.faits.join('→'));
    dit(V.every((v) => J.tampons[v.num]), `${nom} : V4 chaque étiquette tamponnée de SON N°`, Object.keys(J.tampons).join(','));
    const t = J.t;
    dit(allume && t.tampon != null && t.coche != null && t.feuille != null && t.apercu != null && t.tampon < t.coche && t.coche < t.feuille && t.feuille <= t.apercu && t.apercu <= t.bouton,
      `${nom} : V4 tampons → coche → feuille → aperçu → bouton allumé, dans cet ordre`, JSON.stringify(t));
    const e4 = await mesure(pg);
    dit(e4.bouton && !e4.bouton.eteint && e4.bouton.txt === 'Imprimer 5 bordereaux' && e4.apercu === 5, `${nom} : V4 l'aperçu des 5, « Imprimer 5 bordereaux » allumé`, JSON.stringify(e4.bouton));
    dit(e4.enregistrer === 'allume', `${nom} : V4 « Enregistrer » allumé à côté du bouton blanc`, e4.enregistrer);
    await apercuStable(pg);
    const brutes = await pg.evaluate(() => (document.body.innerText.match(/\btampons\.[a-z][\w.]*/g) || []).join(','));
    dit(!brutes, `${nom} : V4 aucune clé de traduction brute à l'écran (indice compris)`, brutes);
    await shot(pg, `${vue}-apercu`);
    dit((await deborde(pg)) <= 1, `${nom} : V rien ne déborde`);
    dit(o.errs.length === 0, `${nom} : V aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario V s'exécute`, String(e.message).slice(0, 300)); await shot(pg, `${vue}-erreur-v`); }
  try { r3(); r5(); } catch (_) {}
  const v = pg.video ? pg.video() : null;
  await o.ctx.close();
  if (v && VIDEO) { try { const p = await v.path(); const cible = path.join(VIDEO, `bordereaux-v4-${vue}${SOMBRE ? '-sombre' : ''}.webm`); fs.renameSync(p, cible); console.log('    vidéo : ' + cible); } catch (_) {} }
}

async function scenarioR(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''} mouvement réduit`;
  const LIGNES = await donnees();
  let r3; const regle = { tenir: { 9503: new Promise((r) => { r3 = r; }) } };
  const o = await ouvrir(b, { tactile, LIGNES, regle, reduit: true });
  const { pg } = o;
  try {
    await lotPret(pg); await pg.waitForTimeout(400);
    await installerJournal(pg);
    await toucher(o, '[data-impr-lot]');
    await attendre(pg, () => { const a = document.querySelector('[data-impr-attente]'); return a && a.getAttribute('data-impr-attente-fait') === '2'; }, null, 60000);
    await pg.waitForTimeout(200);
    const e1 = await mesure(pg);
    dit(e1.fait === 2 && e1.toutes === 0, `${nom} : R aucune animation pendant l'attente (états fixes), « 2 sur 5 »`, `${e1.fait} · ${e1.toutes} animation(s) : ${e1.finies} ${e1.boucles}`);
    r3();
    const allume = await attendre(pg, () => { const b = document.querySelector('[data-impr-apercu-imprimer]'); return b && !b.disabled; }, null, 90000);
    const J = await journal(pg);
    dit(allume && J.t.coche == null && J.t.feuille == null && J.t.apercu != null, `${nom} : R l'aperçu sans coche ni vol`, JSON.stringify(J.t));
    dit(o.errs.length === 0, `${nom} : R aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario R s'exécute`, String(e.message).slice(0, 300)); }
  try { r3(); } catch (_) {}
  await o.ctx.close();
}

async function scenarioK(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  const LIGNES = await donnees();
  let r4; const regle = { panne: new Set(['9503']), tenir: { 9504: new Promise((r) => { r4 = r; }) } };
  const o = await ouvrir(b, { tactile, LIGNES, regle });
  const { pg } = o;
  try {
    await lotPret(pg); await pg.waitForTimeout(400);
    await installerJournal(pg);
    await toucher(o, '[data-impr-lot]');
    // pendant la tenue de 9504 : la case de 9503 est « ko » (contour), aucune étiquette inventée, aucune carte encore.
    const vu = await attendre(pg, () => !!document.querySelector('[data-impr-attente] .vrm-bx-segs i[data-etat="ko"]'), null, 60000);
    await pg.waitForTimeout(500);
    const k = await pg.evaluate(() => { const a = document.querySelector('[data-impr-attente]');
      return a ? { fait: +a.getAttribute('data-impr-attente-fait'), segKo: document.querySelectorAll('[data-impr-attente] .vrm-bx-segs i[data-etat="ko"]').length,
        kosPendant: document.querySelectorAll('[data-impr-attente-ko]').length, cartePile: document.querySelectorAll('[data-impr-attente-carte="9503"]').length, pile: [...document.querySelectorAll('[data-impr-attente-carte]')].map((e) => e.getAttribute('data-impr-attente-carte')) } : null; });
    dit(vu && k && k.segKo === 1 && k.kosPendant === 0, `${nom} : K pendant la préparation, la case du raté reste vide (aucune carte avant la fin)`, JSON.stringify(k));
    dit(k && k.cartePile === 0 && k.pile.length === 2, `${nom} : K aucune étiquette inventée pour le PDF pas reçu (la pile n'a que les 2 reçus)`, k && k.pile.join(','));
    dit(k && k.fait === 2, `${nom} : K n ne compte pas le PDF en panne (2 reçus)`, String(k && k.fait));
    await shot(pg, `${vue}-echec`);
    r4();
    await attendre(pg, () => { const b = document.querySelector('[data-impr-apercu-imprimer]'); return b && !b.disabled; }, null, 90000);
    await pg.waitForTimeout(300);
    const J = await journal(pg);
    const ko = (J.ko || [])[0] || null, raison = ko ? ko.raison.replace(/^\s*·\s*/, '').trim() : '';
    const mots = ko ? raison.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length : 99;
    dit(ko && ko.num === 'N°262' && mots >= 2 && mots <= 5 && J.ko.length === 1, `${nom} : K la préparation finie, la carte dit « N°262 · ${raison} » (≤ 5 mots)`, JSON.stringify(J.ko));
    dit(J.faits.every((f, i) => i === 0 || f >= J.faits[i - 1]) && Math.max(...J.faits) === 4, `${nom} : K n ne recule jamais et finit à 4`, J.faits.join(','));
    const m = await pg.evaluate(() => ({ manque: [...document.querySelectorAll('[data-impr-apercu-manque-cle]')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()), btn: (document.querySelector('[data-impr-apercu-imprimer]') || {}).textContent }));
    dit(m.manque.length === 1 && /N°262/.test(m.manque[0]) && /PDF/.test(m.manque[0]) && !!(await pg.$('[data-impr-apercu-reessayer]')) && /Imprimer les 4/.test(m.btn || ''),
      `${nom} : K l'aperçu : « Imprimer les 4 » tout de suite + la carte N°262 et « Réessayer »`, JSON.stringify(m));
    await apercuStable(pg);
    await shot(pg, `${vue}-echec-apercu`);
    dit(o.errs.length === 0, `${nom} : K aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario K s'exécute`, String(e.message).slice(0, 300)); }
  try { r4(); } catch (_) {}
  await o.ctx.close();
}

// ── Le doigt (ou la souris), image par image ─────────────────────────────────
function doigt(o) {
  if (!o.tactile) return { bas: (x, y) => o.pg.mouse.move(x, y).then(() => o.pg.mouse.down()), va: (x, y) => o.pg.mouse.move(x, y), haut: () => o.pg.mouse.up() };
  const c = () => o.cdp || (o.cdp = o.ctx.newCDPSession(o.pg));
  return {
    bas: async (x, y) => (await c()).send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }),
    va: async (x, y) => (await c()).send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] }),
    haut: async () => (await c()).send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
  };
}
const deuxImages = (pg) => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

async function scenarioG(b, vue) {
  const tactile = vue === '390', nom = `${vue}${SOMBRE ? ' sombre' : ''}`;
  const LIGNES = await donnees();
  const o = await ouvrir(b, { tactile, LIGNES, regle: null });
  const { pg } = o;
  const D = doigt(o);
  try {
    await lotPret(pg); await pg.waitForTimeout(400);
    await toucher(o, '[data-impr-lot]');
    await attendre(pg, () => { const b = document.querySelector('[data-impr-apercu-imprimer]'); return b && !b.disabled; }, null, 90000);
    await apercuStable(pg);
    const it0 = await pg.evaluate(() => document.querySelector('[data-impr-apercu-item]').getAttribute('data-impr-apercu-item'));
    const S = `[data-impr-apercu-item="${it0}"] [data-tampons-scene]`, N = `${S} [data-tampon-el="n"]`;
    await pg.locator(N).scrollIntoViewIfNeeded();
    await pg.waitForTimeout(400);
    const lire = () => pg.evaluate(([s, n]) => {
      const sc = document.querySelector(s), e = document.querySelector(n); if (!sc || !e) return null;
      const r = e.getBoundingClientRect(), R = sc.getBoundingClientRect(), k = +sc.getAttribute('data-ppt');
      const g = [...sc.querySelectorAll('[data-tampon-guide]')].some((x) => parseFloat(getComputedStyle(x).opacity) > 0.01);
      const f = document.querySelector('[data-impr-apercu-fente]');
      return { k, cadre: (sc.getAttribute('data-cadre') || '').split(',').map(Number), x: +e.dataset.x, y: +e.dataset.y, w: +e.dataset.w, h: +e.dataset.h, tn: +e.getAttribute('data-tn'),
        r: { l: r.left, t: r.top, w: r.width, h: r.height }, R: { l: R.left, t: R.top }, vu: { x: (r.left - R.left) / k, y: (r.top - R.top) / k, w: r.width / k, h: r.height / k },
        left: e.style.left, top: e.style.top, width: e.style.width, tr: e.style.transform, refus: e.classList.contains('is-refus'), guide: g, geste: sc.getAttribute('data-geste'),
        indice: f ? f.getAttribute('data-indice') : null, refusDit: f ? f.getAttribute('data-tampons-refus') : null, toast: !!document.querySelector('[data-impr-apercu-annuler-toast][data-on="1"]') };
    }, [S, N]);
    const a0 = await lire();
    const [cx, cy, cw, ch] = a0.cadre;
    dit(a0 && a0.cadre.length === 4 && a0.cadre.every(Number.isFinite) && a0.tn >= 48.5, `${nom} : G0 le N° porte son cadre permis et un corps ≥ 12 mm`, a0 && `${a0.cadre.join(',')} · tn ${a0.tn}`);
    // G1 — 1:1 : six petits pas vers le centre du cadre, mesurés à chaque image.
    const x0 = a0.r.l + a0.r.w * 0.4, y0 = a0.r.t + a0.r.h * 0.5;
    const versX = Math.sign((cx + cw / 2) - (a0.x + a0.w / 2)) || 1, versY = Math.sign((cy + ch / 2) - (a0.y + a0.h / 2)) || -1;
    await D.bas(x0, y0); await deuxImages(pg);
    const ecarts = []; let mise = true, sansGuide = 0, etat = true;
    for (let i = 1; i <= 6; i++) {
      const dx = versX * 4 * i, dy = versY * 3 * i;
      await D.va(x0 + dx, y0 + dy); await deuxImages(pg);
      const m = await lire();
      if (m.left !== a0.left || m.top !== a0.top || m.width !== a0.width) mise = false;
      if (m.x !== a0.x || m.y !== a0.y) etat = false;
      if (!m.guide) { sansGuide++; ecarts.push(Math.max(Math.abs((m.r.l - a0.r.l) - dx), Math.abs((m.r.t - a0.r.t) - dy))); }
    }
    const pire = ecarts.length ? Math.max(...ecarts) : 99;
    const vuGlisse = await pg.evaluate(() => { try { return localStorage.getItem('vrm_bx_glisse_vu'); } catch (_) { return null; } });
    const mG = await lire();
    dit(a0.indice === 'glisse' && mG.indice !== 'glisse' && vuGlisse === '1', `${nom} : G0 1er usage : « Glisse le N° » dit, effacé au premier geste et retenu`, `avant ${a0.indice} · pendant ${mG.indice} · retenu ${vuGlisse}`);
    dit(sansGuide >= 3 && pire <= 1.5, `${nom} : G1 le N° suit le doigt 1:1 (écart max ${pire.toFixed(2)} px sur ${sansGuide} images sans aimant)`, ecarts.map((e) => e.toFixed(2)).join(' '));
    dit(mise && etat, `${nom} : G1 pendant le geste : seule la transformation change (left/top/width et la place rangée intacts)`, `mise=${mise} etat=${etat}`);
    // G2 — loin dehors : élastique borné, puis posé dedans.
    const loinX = a0.R.l + (cx - 120) * a0.k - 300, loinY = a0.R.t + (cy - 120) * a0.k - 300;
    for (let i = 1; i <= 4; i++) { await D.va(x0 + (loinX - x0) * i / 4, y0 + (loinY - y0) * i / 4); await deuxImages(pg); }
    const m2 = await lire();
    const marge = 15 * 72 / 25.4 + 1;
    // (9 déc.) Le N° d'origine posé À CÔTÉ de l'étiquette : sous le doigt, la zone souple va de sa place à l'étiquette
    // (pas de saut à la prise) ; au-delà, l'élastique ; lâché, il est DANS l'étiquette (G2 suivant).
    const sx0 = Math.min(cx, a0.x), sy0 = Math.min(cy, a0.y);
    const resiste = m2.vu.x >= sx0 - marge && m2.vu.y >= sy0 - marge && (m2.r.l - a0.r.l) > (loinX - x0) + 20;
    dit(resiste, `${nom} : G2 tiré loin dehors : il résiste (élastique ≤ 15 mm hors de l'étiquette ou de sa place)`, `vu ${m2.vu.x.toFixed(1)},${m2.vu.y.toFixed(1)} · souple ${sx0},${sy0} · cadre ${cx},${cy}`);
    await shot(pg, `${vue}-glisse-dehors`);
    await D.haut();
    // le toast dure 4 s : on le guette dès le lâcher (machine chargée : la recomposition du PDF peut durer plus)
    const toastVu = await attendre(pg, () => !!document.querySelector('[data-impr-apercu-annuler-toast][data-on="1"]'), null, 3500).catch(() => false);
    await deuxImages(pg);
    const m3 = await lire();
    const dedans = m3.x >= cx - 0.6 && m3.y >= cy - 0.6 && m3.x + m3.w <= cx + cw + 0.6 && m3.y + m3.h <= cy + ch + 0.6;
    dit(dedans && (m3.x !== a0.x || m3.y !== a0.y), `${nom} : G2 lâché : posé DANS le cadre permis`, `${m3.x.toFixed(1)},${m3.y.toFixed(1)} ${m3.w.toFixed(1)}×${m3.h.toFixed(1)} · cadre ${a0.cadre.join(',')}`);
    // G4a — Annuler le ramène
    dit(toastVu && m3.toast, `${nom} : G4 « Déplacé · Annuler » s'affiche`);
    await toucher(o, '[data-impr-apercu-annuler]');
    await attendre(pg, ([n, x, y]) => { const e = document.querySelector(n); return e && Math.abs(+e.dataset.x - x) < 0.6 && Math.abs(+e.dataset.y - y) < 0.6; }, [N, a0.x, a0.y], 20000);
    await apercuStable(pg);
    const m4 = await lire();
    dit(Math.abs(m4.x - a0.x) < 0.6 && Math.abs(m4.y - a0.y) < 0.6, `${nom} : G4 « Annuler » ⇒ le N° revient à sa place`, `${m4.x},${m4.y} ← ${a0.x},${a0.y}`);
    // G3 — sur le QR : refusé, revient
    await pg.locator(N).scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
    const a1 = await lire();
    const qr = await pg.evaluate((s) => { const z = document.querySelector(`${s} [data-tampon-interdit="qr"]`); if (!z) return null; const r = z.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, S);
    if (qr) {
      const sx = a1.r.l + a1.r.w / 2, sy = a1.r.t + a1.r.h / 2;
      await D.bas(sx, sy); await deuxImages(pg);
      for (let i = 1; i <= 8; i++) { await D.va(sx + (qr.x - sx) * i / 8, sy + (qr.y - sy) * i / 8); await deuxImages(pg); }
      const m5 = await lire();
      dit(m5.refus && m5.indice === 'qr', `${nom} : G3 au-dessus du QR : refusé pendant le geste, l'indice le dit`, `refus=${m5.refus} indice=${m5.indice}`);
      await shot(pg, `${vue}-refus-qr`);
      await D.haut();
      await attendre(pg, (n) => { const e = document.querySelector(n); return e && !e.classList.contains('is-refus'); }, N, 5000);
      const m6 = await lire();
      dit(Math.abs(m6.x - a1.x) < 0.6 && Math.abs(m6.y - a1.y) < 0.6 && !m6.refus, `${nom} : G3 lâché sur le QR : il revient à sa place`, `${m6.x},${m6.y} ← ${a1.x},${a1.y}`);
    } else dit(false, `${nom} : G3 la zone du QR est dessinée`);
    // G5 — la poignée vers l'intérieur : plancher 12 mm
    const a2 = await lire();
    const poig = await pg.evaluate((n) => { const p = document.querySelector(`${n} [data-tampon-poignee]`); if (!p) return null; const r = p.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, cote: p.getAttribute('data-poignee-cote') }; }, N);
    if (poig) {
      const gauche = /gauche/.test(poig.cote), dir = gauche ? 1 : -1;
      await D.bas(poig.x, poig.y); await deuxImages(pg);
      for (let i = 1; i <= 6; i++) { await D.va(poig.x + dir * 40 * i, poig.y); await deuxImages(pg); }
      const m7 = await lire();
      dit(m7.indice === 'mini' && m7.vu.w >= a2.w * (48.5 / a2.tn) - 0.6, `${nom} : G5 réduit au plus petit : il s'arrête à 12 mm, l'indice le dit`, `vu ${m7.vu.w.toFixed(1)} pt · indice ${m7.indice}`);
      await D.haut();
      await pg.waitForTimeout(900); await apercuStable(pg);
      const m8 = await lire();
      dit(m8.tn >= 48.5, `${nom} : G5 posé : le chiffre garde ≥ 12 mm (corps ${m8.tn.toFixed(1)} pt)`);
      if (m8.toast) { await toucher(o, '[data-impr-apercu-annuler]'); await pg.waitForTimeout(600); await apercuStable(pg); }
    } else dit(false, `${nom} : G5 la poignée du N° est là`);
    // G6 — à l'ordinateur : −/+ (et la molette) changent la taille, jamais sous 12 mm ; au téléphone, pas de −/+ (le pincement)
    const tailleBtns = await pg.$('[data-impr-apercu-plus]');
    if (!tactile) {
      const t0 = await lire();
      await toucher(o, '[data-impr-apercu-plus]'); await toucher(o, '[data-impr-apercu-plus]');
      await pg.waitForTimeout(700); await apercuStable(pg);
      const t1 = await lire();
      dit(t1.w > t0.w * 1.12 && t1.tn > t0.tn, `${nom} : G6 « + » ×2 ⇒ le N° grandit (${t0.w.toFixed(1)} → ${t1.w.toFixed(1)} pt)`);
      for (let i = 0; i < 12; i++) await pg.click('[data-impr-apercu-moins]');
      await pg.waitForTimeout(700); await apercuStable(pg);
      const t2 = await lire();
      dit(t2.tn >= 48.5 && t2.w < t1.w, `${nom} : G6 « − » ×12 ⇒ il rapetisse mais garde ≥ 12 mm (corps ${t2.tn.toFixed(1)} pt)`);
      await pg.locator(N).hover();
      await pg.mouse.wheel(0, -240); await pg.waitForTimeout(800); await apercuStable(pg);
      const t3 = await lire();
      dit(t3.w > t2.w + 0.5, `${nom} : G6 la molette sur le N° l'agrandit (${t2.w.toFixed(1)} → ${t3.w.toFixed(1)} pt)`);
      await toucher(o, `[data-impr-apercu-origine]`); await pg.waitForTimeout(700); await apercuStable(pg);
    } else dit(!tailleBtns, `${nom} : G6 au téléphone, pas de −/+ (le pincement suffit)`);
    // G4b — posé ailleurs, puis imprimé : exactement là
    await pg.locator(N).scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
    const a3 = await lire();
    const vx = Math.sign((cx + cw / 2) - (a3.x + a3.w / 2)) || 1, vy = Math.sign((cy + ch / 2) - (a3.y + a3.h / 2)) || -1;
    const px = a3.r.l + a3.r.w * 0.4, py = a3.r.t + a3.r.h * 0.5;
    await D.bas(px, py); await deuxImages(pg);
    // vers un blanc sûr : le long de l'étiquette (sur le code, le refus est juste — c'est G3) ; aucune zone touchée
    const zonesG4 = await pg.evaluate((sc) => [...document.querySelectorAll(`${sc} [data-tampon-interdit]`)].map((z) => { const r = z.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }), S);
    const libreG4 = (dx, dy) => !zonesG4.some(([l, t, r, b]) => a3.r.l + dx < r && a3.r.l + a3.r.w + dx > l && a3.r.t + dy < b && a3.r.t + a3.r.h + dy > t);
    const pasG4 = [[vx * 5, vy * 9], [vx * 5, 0], [-vx * 5, 0], [0, -vy * 5]].find(([dx, dy]) => libreG4(dx * 6, dy * 6)) || [vx * 5, vy * 9];
    for (let i = 1; i <= 6; i++) { await D.va(px + pasG4[0] * i, py + pasG4[1] * i); await deuxImages(pg); }
    await D.haut();
    await pg.waitForTimeout(900); await apercuStable(pg);
    const bx = await lire();
    dit(bx.x !== a3.x || bx.y !== a3.y, `${nom} : G4 reposé ailleurs`, `${a3.x},${a3.y} → ${bx.x},${bx.y}`);
    await shot(pg, `${vue}-pose`);
    await toucher(o, '[data-impr-apercu-imprimer]');
    await attendre(pg, () => !!document.querySelector('[data-visionneuse-cadre]') || window.__ouvertures.length > 0, null, 40000);
    await pg.waitForTimeout(1200);
    const b64 = await pdfOuvert(pg);
    const pages = b64 ? await lirePdfPos(b64) : [];
    const n1 = pages[0] && pages[0].find((i) => /^N° 260/.test(i.s));
    const ecart = n1 ? Math.hypot(n1.x - (bx.x + 3), (n1.y - n1.t * 0.8) - bx.y) : 999;
    dit(pages.length === 5 && ecart <= 6, `${nom} : G4 le PDF imprimé porte le N° à la place choisie (écart ${ecart.toFixed(1)} pt)`, n1 ? `${n1.x.toFixed(1)},${n1.y.toFixed(1)} t${n1.t.toFixed(1)} · choisi ${bx.x.toFixed(1)},${bx.y.toFixed(1)}` : '—');
    dit(o.errs.length === 0, `${nom} : G aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario G s'exécute`, String(e.message).slice(0, 300)); await shot(pg, `${vue}-erreur-g`); }
  await o.ctx.close();
}

(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seul = (x) => !process.env.BX_SEUL || process.env.BX_SEUL.includes(x);
    for (const v of VUES) {
      if (seul('V')) await scenarioV(b, v);
      if (seul('R')) await scenarioR(b, v);
      if (seul('K')) await scenarioK(b, v);
      if (seul('G')) await scenarioG(b, v);
    }
  } catch (e) { dit(false, 'le banc tourne', String(e.stack || e).slice(0, 300)); }
  try { await b.close(); } catch (_) {}
  srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'} bordereaux-v4 : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
