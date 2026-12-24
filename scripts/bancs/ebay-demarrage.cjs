// Banc : « BIEN DÉMARRER SUR eBAY » EN 3 ÉTAPES et « eBAY À JOUR » (23 déc., lot ebay-bases — src/ebay/Demarrage.jsx).
// Rendu réel (dist/), FAUX eBay (la route de l'app sert l'import page par page et range ses lignes comme le vrai module :
// api/_lib/ebay-import-annonces.js et api/_lib/ebay-historique.js, déjà exécutés par leurs audits), données INVENTÉES.
// 390 tactile clair, Samsung 360 × 780 tactile sombre, 1512 sombre ; captures scripts/bancs/captures/ebay-demarrage-*.png — à REGARDER.
// On exige :
//   D1 rien d'importé ⇒ la carte « Bien démarrer » : relier fait ; l'import part seul, UN appel à la fois : `importannonces` puis
//      `historique`, pour le compte principal (aucune clé de compte dans le corps) ;
//   D2 fini ⇒ l'étape « importer » faite, 1 200 annonces, « depuis le » = la borne lue (data-depuis), aucun 0 inventé ;
//   D3 « eBay à jour il y a 2 min » (data-ebay-fraiche="2") ; « Actualiser » envoie `sync` ;
//   D4 deux comptes, le second en pause ⇒ « Réessayer » relance CE compte (sa clé dans le corps) ;
//   D5 tout fait (règles comprises) ⇒ la carte se retire ;
//   M  rien ne déborde (360 et 390), rangées de 44 px au moins, aucune erreur de page, aucun achat d'étiquette.
process.env.BANC_CONSEILS = '1';   // (12 déc.) ce banc juge les conseils : _porte-banc.cjs ne les tait pas
// (24 déc., audit I1) au téléphone, le lien « ‹ eBay » est caché : le rond de la coque est LE retour.
const toucherRetourEbay = async (pg, sel) => { const v = await pg.$(sel); if (v && await v.isVisible()) return v.click(); return pg.click('[data-v3-retour]'); };
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.VITESSE_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7983;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const eur = (v, c) => ({ value: String(v), currency: c || 'EUR' });
// (10 déc.) Des PHOTOS d'articles INVENTÉES (dessinées ici, aucune vraie photo) : une chaussure de profil sur un fond studio, une
// couleur par article — les vignettes de l'écran ne sont plus des silhouettes vides sur les captures.
const PHOTOS = { p1: ['#E9E7E3', '#F7F7F5', '#C8C3BA'], p2: ['#DCE6EF', '#FFFFFF', '#2F5D8A'], p3: ['#ECE4DA', '#1E1E1E', '#F2F2F2'], p4: ['#E4ECE6', '#7FA88A', '#FFFFFF'], p5: ['#EFE6E1', '#B9503E', '#F4EEE8'], p6: ['#E7E3EE', '#3B3550', '#E9E4F2'] };
const svgChaussure = (k) => { const [fond, tige, sem] = PHOTOS[k] || PHOTOS.p1; return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
<defs><radialGradient id="f" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="${fond}" stop-opacity="1"/></radialGradient>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tige}"/><stop offset="1" stop-color="${tige}" stop-opacity=".82"/></linearGradient></defs>
<rect width="400" height="400" fill="${fond}"/><rect width="400" height="400" fill="url(#f)"/>
<ellipse cx="205" cy="292" rx="150" ry="14" fill="#000" opacity=".13"/>
<path d="M62 262 C60 228 78 214 104 206 L150 168 C162 158 178 156 190 166 L214 186 C236 200 268 208 300 214 C330 220 346 236 346 258 L346 266 Z" fill="url(#t)" stroke="#000" stroke-opacity=".18" stroke-width="2"/>
<path d="M150 170 L170 198 M166 160 L188 190 M184 158 L204 184" stroke="${sem}" stroke-width="7" stroke-linecap="round" opacity=".9"/>
<path d="M118 214 C170 230 250 236 318 228" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>
<path d="M56 262 L350 262 C352 276 346 284 334 286 L72 286 C60 286 54 276 56 262 Z" fill="${sem}" stroke="#000" stroke-opacity=".15" stroke-width="2"/>
<path d="M60 274 L348 274" stroke="#000" stroke-opacity=".1" stroke-width="2"/></svg>`); };
const PHOTO_URL = (k) => `https://i.ebayimg.com/images/g/${k}/s-l500.jpg`;
const CMD = (id, titre, sku, ful, c, ph) => ({ orderId: id, creationDate: iso(MAINTENANT - 6 * JOUR), orderPaymentStatus: 'PAID', orderFulfillmentStatus: ful || 'NOT_STARTED', lineItems: [{ sku, title: titre, quantity: 1, legacyItemId: '110000000044', image: PHOTO_URL(ph || 'p1') }], pricingSummary: { total: eur('106.50', c), priceSubtotal: eur('98.00', c) }, paymentSummary: { totalDueSeller: eur('98.00', c) }, totalMarketplaceFee: eur('12.60', c) });
const OFFRES = [
  { id: '9100000001', itemId: '110000000001', titre: 'Nike Air Max 90 blanche', buyer: 'acheteur_un', price: '70.00', currency: 'EUR', quantity: 1, status: 'Pending', expiresAt: iso(MAINTENANT + 2 * JOUR), message: 'Bonjour, possible ?' },
  { id: '9100000002', itemId: '110000000077', titre: 'Nike Air Max 90 blanche', buyer: 'acheteur_deux', price: '88.00', currency: 'EUR', quantity: 1, status: 'Pending', expiresAt: iso(MAINTENANT + 2 * JOUR), message: '' },
];

let rows = [], envois = [];
let NEUF = false;   // (11 déc. nuit) un vendeur NEUF : aucune annonce, aucune vente, rien chez eBay
let PAS_RELIE = false;
let QUOTA = false;   // (12 déc., lot ebay) eBay limite les demandes : le tableau répond reason:'quota'   // (12 déc., lot ebay) aucun compte eBay relié : le registre est VIDE, eBay répond « pas connecté »
const remettre = () => {
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { items: [
      { itemId: '110000000001', title: 'Nike Air Max 90 blanche', price: '95.0', sku: 'VRM-12', observateurs: 3, photo: PHOTO_URL('p1') },
      { itemId: '110000000077', title: 'Nike Air Max 90 blanche', price: '99.0', sku: '', observateurs: 5, photo: PHOTO_URL('p2') },
      { itemId: '110000000078', title: 'Adidas Samba noire', price: '80.0', sku: '', photo: PHOTO_URL('p3') },
    ], capturedAt: MAINTENANT } },
    { id: 'ebay_orders', data: { orders: [CMD('07-11111-22222', 'Nike Air Max 90 blanche', 'VRM-12'), CMD('07-33333-44444', 'Adidas Samba noire', 'VRM-13', 'FULFILLED', null, 'p3'), CMD('07-55555-66666', 'New Balance 550', '', 'FULFILLED', 'GBP', 'p4'), { ...CMD('07-77777-88888', 'Asics Gel-Kayano 14', 'VRM-14', null, null, 'p5'), cancelStatus: { cancelState: 'CANCELED' } }, { ...CMD('07-99999-00000', 'Salomon XT-6', 'VRM-15', 'FULFILLED', null, 'p6'), orderPaymentStatus: 'PARTIALLY_REFUNDED' }], capturedAt: MAINTENANT } },
    { id: 'ebay_messages', data: { nonLus: 3, complet: true, capturedAt: MAINTENANT } },
  ];
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vinted_annonce_numeros', JSON.stringify({ '7012': { numero: '12', title: 'Nike Air Max 90 blanche', min: 80, buyPrice: 45 } }));
    localStorage.setItem('vrm_ebay_liens', JSON.stringify({ '110000000001': { numero: '12', propre: true } }));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
    // L'accompagnement (9 déc.) a son banc : ici, mode expert (toutes les rubriques) et chaque bulle déjà vue.
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert', vues: Object.fromEntries('jour publier annonces offres commandes argent acheteurs retours auto messages sante trafic promo analyse'.split(' ').map((k) => [k, true])) }));
  } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const m = /i\.ebayimg\.com\/images\/g\/(p\d)\//.exec(r.request().url()); if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: svgChaussure(m[1]) }); return ['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort(); });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (24 déc.) eBay est fermé à tous : le banc joue le propriétaire (sites ouverts)
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status' && PAS_RELIE) return j({ ok: true, connected: false, comptes: [] });
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    if (body.action === 'tableau' && QUOTA) return j({ ok: false, reason: 'quota', error: "eBay limite pour l'instant le nombre d'appels de VRM. Réessaie dans une heure ; ce qui est déjà fait chez eBay reste fait.", detail: 'Too many requests.' });
    if (body.action === 'tableau' && NEUF) return j({ ok: true, capturedAt: MAINTENANT, argent: { solde: { dispo: { v: 0, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 0, c: 'EUR' } }, versements: [] },
      trafic: { debut: iso(MAINTENANT - 30 * JOUR), fin: iso(MAINTENANT - JOUR), annonces: [], invisibles: { invisibles: [], sansChiffres: [] } },
      sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] },
      offres: { n: 0, auMoins: false }, messages: { n: 0, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT, argent: { solde: { dispo: { v: 85.4, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 85.4, c: 'EUR' } }, versements: [] },
      trafic: { debut: iso(MAINTENANT - 30 * JOUR), fin: iso(MAINTENANT - JOUR), annonces: [], invisibles: { invisibles: [], sansChiffres: [] } },
      sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] },
      offres: { n: 2, auMoins: false }, messages: { n: 3, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'offresrecues') return j({ ok: true, offres: OFFRES, page: 1, totalPages: 1 });
    if (body.action === 'offreinfo') return j({ ok: true, eligibles: ['110000000001', '110000000077'], complet: true, enCours: {} });
    if (body.action === 'argent') return j({ ok: true, solde: { dispo: { v: 85.4, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 85.4, c: 'EUR' } }, versements: [{ id: 'P1', statut: 'SUCCEEDED', date: '2026-12-05T03:00:00.000Z', montant: { v: 85.4, c: 'EUR' }, n: 1, vers: 'BANK •••• 4321' }], complet: true, depuis: iso(MAINTENANT - 90 * JOUR),
      commandes: { '07-33333-44444': { net: 85.4, frais: 12.6, devise: 'EUR', versement: '2026-12-05T03:00:00.000Z', statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: 0 } }, horsVente: {} });
    if (body.action === 'importannonces' || body.action === 'historique') return IMPORT(body, j);
    if (body.action === 'sync') { const r = rows.find((x) => x.id === 'ebay_listings'); if (r) r.data.capturedAt = MAINTENANT; return j({ ok: true, lu: { annonces: true }, complet: { annonces: true, commandes: true } }); }
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
// (10 déc.) L'écran défile dans la coque : une capture de partie se pose sur les parties (« Pour bien réussir » est au-dessus).
// (10 déc. soir, coordinateur : « deux captures prises au milieu du défilement ») Une capture de partie se prend EN HAUT DE L'ÉCRAN,
// toute la hauteur : la fenêtre est agrandie à la hauteur du contenu le temps de la capture (rien n'est coupé, rien ne glisse sous la
// tête), puis rendue. L'accueil reste à la taille de l'écran (ce que voit Julien en ouvrant l'onglet).
const capt = async (pg, nom) => { try {
  const vp = pg.viewportSize();
  await pg.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll('*')) if (el.scrollTop) el.scrollTop = 0; }).catch(() => {});
  // La hauteur = le bas de l'écran eBay (en haut du défilement) + la barre du bas ; jamais moins que l'écran.
  const haut = /accueil|vide/.test(nom) ? vp.height : await pg.evaluate(() => {
    const e = document.querySelector('[data-espace-ebay]'); if (!e) return window.innerHeight;
    const barre = document.querySelector('.n-onglets'); const hb = barre ? barre.getBoundingClientRect().height : 0;
    return Math.ceil(e.getBoundingClientRect().bottom + hb + 24);
  }).catch(() => vp.height);
  if (haut > vp.height) await pg.setViewportSize({ width: vp.width, height: Math.min(haut + 40, 6000) });
  await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true });
  await pg.screenshot({ path: path.join(CAPT, `ebay-demarrage-${nom}.png`) });
  if (haut > vp.height) { await pg.setViewportSize(vp); await pg.waitForTimeout(200); }
} catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
const mesures = (pg) => pg.evaluate(() => ({
  horiz: document.documentElement.scrollWidth - window.innerWidth,
  pleins: [...document.querySelectorAll('.sb-btn-plein')].filter((x) => x.getBoundingClientRect().width > 0).length,
}));
// (10 déc.) T : les textes visibles de plus de 12 mots, hors « ? » (details), feuille (dialog) et lecteur d'écran.
const textesLongs = (pg) => pg.evaluate(() => {
  const out = [];
  const w = document.createTreeWalker(document.querySelector('[data-espace-ebay]') || document.body, NodeFilter.SHOW_TEXT);
  const vus = new Set();
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const el = n.parentElement; if (!el || vus.has(el)) continue;
    if (el.closest('details, dialog, [role="dialog"], .vrm-sr, .n-lu-seul, .n-v4a-sr, [aria-hidden="true"], table, script, style, option, select')) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const st = getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none') continue;
    vus.add(el);
    const t = [...el.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join(' ').replace(/\s+/g, ' ').trim();
    const mots = t ? t.split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)).length : 0;
    if (mots > 12) out.push(mots + ' : ' + t.slice(0, 90));
  }
  return out;
});
const interdits = () => envois.filter((b) => /etiquette|label|shipping/i.test(String(b.action || '')) || b.applyFreeShipping === true || b.freeShipping === true || b.action === 'repondreoffre');
const ouvrirRubrique = async (pg, cle) => { await pg.click(`[data-ebe-rubrique="${cle}"]`); await attendre(pg, `[data-espace-ebay="${cle}"]`); };
const retour = async (pg) => { await toucherRetourEbay(pg, '[data-ebe-retour]'); await attendre(pg, '[data-espace-ebay="jour"]'); };

const partie = async (pg, k) => { await pg.click(`[data-ebe-partie-choix="${k}"]`); await attendre(pg, `[data-ebe-partie="${k}"]`); };
// (11 déc. nuit) L'accueil d'abord : les cases, UN plein « Publier un article », puis les rangées ; une partie a « ‹ eBay ».
const accueil = async (pg) => { if (await pg.$('[data-ebe-accueil-retour]')) await toucherRetourEbay(pg, '[data-ebe-accueil-retour]'); await attendre(pg, '[data-ebe-parties="accueil"][data-ebe-accueil]'); };

const K2 = 'bbbbbbbbbbbbbbbb';
let MODE = 'neuf';
const IMPORT = (body, j) => {
  const k = body.compte || 'principal', suf = k === 'principal' ? '' : '_' + k;
  if (body.action === 'importannonces') {
    if (MODE === 'pause' && k === K2 && !body.__) { rows = rows.filter((r) => r.id !== 'import_ebay_annonces' + suf); rows.push({ id: 'import_ebay_annonces' + suf, data: { v: 1, fini: true, complet: true, lues: 40, total: 40 } }); return j({ ok: true, etat: { fini: true, lues: 40 } }); }
    rows = rows.filter((r) => r.id !== 'import_ebay_annonces' + suf);
    rows.push({ id: 'import_ebay_annonces' + suf, data: { v: 1, fini: true, complet: true, lues: 1200, total: 1200, items: [] } });
    return j({ ok: true, pages: 6, etat: { fini: true, complet: true, lues: 1200, total: 1200, etat: 'fini' } });
  }
  rows = rows.filter((r) => r.id !== 'import_ebay' + suf);
  rows.push({ id: 'import_ebay' + suf, data: { v: 1, ventes: { fini: true, lus: 450 }, borne: '2024-03-01T00:00:00.000Z', raisonFin: 'ebay' } });
  return j({ ok: true, etat: { etat: 'fini', ventes: { fini: true, lus: 450 } } });
};
const appelsImport = () => envois.filter((b) => b.action === 'importannonces' || b.action === 'historique');
async function scenario(b, vp, sombre, nom) {
  remettre(); MODE = 'neuf';
  rows.find((r) => r.id === 'ebay_listings').data.capturedAt = MAINTENANT - 125000;
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' D1-D3', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-ebay-demarrage]');
    await capt(pg, nom + '-accueil-depart');
    await attendre(pg, '[data-ebay-etape="importer"][data-etat="fait"]', 20000).catch(() => null);
    const seq = appelsImport().map((x) => x.action + ':' + (x.compte || 'p'));
    dit(seq.join(',') === 'importannonces:p,historique:p', `D1 ${nom} : l'import part seul, un appel à la fois, annonces puis ventes, compte principal`, seq.join(','));
    const e = await pg.$eval('[data-ebay-etape="importer"]', (x) => ({ etat: x.getAttribute('data-etat'), n: x.getAttribute('data-n'), depuis: x.getAttribute('data-depuis'), texte: x.textContent })).catch(() => null);
    dit(e && e.etat === 'fait' && e.n === '1200' && e.depuis === '2024-03-01T00:00:00.000Z' && /1\s?200/.test(e.texte) && /2024/.test(e.texte), `D2 ${nom} : importé — 1 200 annonces, ventes « depuis le » 1er mars 2024`, JSON.stringify(e));
    // (24 déc., audit train 7 I4) le détail de l'import SOUS le titre, entier (à 360 il était coupé à droite), « Fait » à droite ;
    // la carte ne dépasse pas la colonne d'eBay à l'ordinateur (I7).
    const sousI = await pg.$eval('[data-ebay-etape="importer"]', (x) => { const s = x.querySelector('.n-v3-ligne-sous'); const v = x.querySelector('.n-v3-ligne-valeur');
      const coupe = (el) => !!el && el.scrollWidth > el.clientWidth + 1;
      const carte = document.querySelector('.ebd'); const grille = document.querySelector('[data-ebe-geste].n-v3-liste, .vrm-ebe-grille');
      return { sous: s ? s.textContent : '', valeur: v ? v.textContent : '', coupeSous: coupe(s), coupeTitre: coupe(x.querySelector('.n-v3-ligne-titre')), l: carte ? Math.round(carte.getBoundingClientRect().width) : 0, lg: grille ? Math.round(grille.getBoundingClientRect().width) : 0 }; }).catch(() => null);
    dit(sousI && /1\s?200/.test(sousI.sous) && /2024/.test(sousI.sous) && sousI.valeur === 'Fait' && !sousI.coupeSous && !sousI.coupeTitre && (!sousI.lg || sousI.l <= sousI.lg + 1),
      `D2c ${nom} : « 1 200 · depuis le 1 mars 2024 » sous le titre, rien de coupé, « Fait » à droite, carte pas plus large que la colonne`, JSON.stringify(sousI));
    const r = await pg.$eval('[data-ebay-etape="relier"]', (x) => x.getAttribute('data-etat')).catch(() => null);
    dit(r === 'fait', `D2b ${nom} : relier fait`, r);
    const f = await pg.$eval('[data-ebay-fraiche]', (x) => ({ v: x.getAttribute('data-ebay-fraiche'), t: x.textContent })).catch(() => null);
    dit(f && f.v === '2' && /2 min/.test(f.t), `D3 ${nom} : « eBay à jour il y a 2 min »`, JSON.stringify(f));
    const n0 = envois.length;
    await pg.click('[data-ebay-actualiser-accueil]');
    await pg.waitForFunction((n) => true, n0, { timeout: 500 }).catch(() => {});
    await pg.waitForTimeout(800);
    dit(envois.slice(n0).some((x) => x.action === 'sync'), `D3b ${nom} : « Actualiser » envoie la synchro`, JSON.stringify(envois.slice(n0).map((x) => x.action)));
    const m = await pg.evaluate(() => ({ horiz: document.documentElement.scrollWidth - window.innerWidth,
      petites: [...document.querySelectorAll('[data-ebay-demarrage] [data-ebay-etape], [data-ebay-actualiser-accueil]')].map((x) => Math.round(x.getBoundingClientRect().height)).filter((h) => h > 0 && h < 44) }));
    dit(m.horiz <= 0 && !m.petites.length, `M ${nom} : rien ne déborde, cibles de 44 px au moins`, JSON.stringify(m));
    await capt(pg, nom + '-accueil-importe');
    const tl = await textesLongs(pg); dit(!tl.length, `T ${nom} : aucun texte de plus de 12 mots`, tl.join(' | '));
  });
  await essaie(nom + ' D4', async () => {
    remettre(); MODE = 'pause';
    rows.find((r) => r.id === 'ebay_comptes').data.comptes.push({ principal: false, cle: K2, pseudo: 'second', type: 'particulier', site: 'FR' });
    rows.push({ id: 'import_ebay_annonces', data: { v: 1, fini: true, complet: true, lues: 1200, total: 1200 } }, { id: 'import_ebay', data: { v: 1, ventes: { fini: true, lus: 450 }, borne: '2024-03-01T00:00:00.000Z', raisonFin: 'ebay' } });
    rows.push({ id: 'import_ebay_annonces_' + K2, data: { v: 1, fini: false, lues: 0, cause: 'ebay-freine' } });
    rows.push({ id: 'ebay_listings_' + K2, data: { items: [], capturedAt: MAINTENANT } });
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-ebay-etape="importer"][data-etat="pause"]').catch(async (e) => { console.log('D4 vu :', await pg.evaluate(() => location.search + ' · ' + document.body.innerText.slice(0, 300).replace(/\s+/g, ' '))); throw e; });
    dit(appelsImport().length === 0, `D4 ${nom} : un compte en pause n'est pas relancé tout seul`, JSON.stringify(appelsImport()));
    await capt(pg, nom + '-pause');
    await pg.click('[data-ebay-etape="importer"]');
    await pg.waitForTimeout(1500);
    const a = appelsImport()[0];
    dit(a && a.action === 'importannonces' && a.compte === K2, `D4b ${nom} : « Réessayer » relance CE compte (sa clé)`, JSON.stringify(appelsImport()));
  });
  await essaie(nom + ' D5', async () => {
    remettre(); MODE = 'neuf';
    rows.push({ id: 'import_ebay_annonces', data: { v: 1, fini: true, complet: true, lues: 3, total: 3 } }, { id: 'import_ebay', data: { v: 1, ventes: { fini: true, lus: 3 }, borne: '2024-03-01T00:00:00.000Z', raisonFin: 'ebay' } });
    await pg.addInitScript(() => { try { sessionStorage.setItem('vrm_ebe_politiques', JSON.stringify({ retour: [{ id: 'r' }], expedition: [{ id: 'e' }], activees: true })); } catch (_) {} });
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-ebay-fraiche]');
    await pg.waitForTimeout(1200);
    dit(!(await pg.$('[data-ebay-demarrage]')), `D5 ${nom} : tout fait ⇒ la carte se retire`);
  });
  dit(!errs.length, `E ${nom} : aucune erreur de page`, errs.join(' | '));
  dit(!interdits().length, `E2 ${nom} : aucun achat d'étiquette, aucune livraison gratuite, aucune réponse d'offre`, JSON.stringify(interdits()));
  await ctx.close();
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390'], [{ width: 360, height: 780 }, true, '360'], [{ width: 1512, height: 900 }, true, '1512']]) await scenario(b, vp, sombre, nom);
  } finally { await b.close(); srv.close(); }
  console.log(`\n${okc} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
