// Banc : LES COUTURES DE L'ONGLET eBAY (29 déc., Julien : « tu regardes absolument toutes les coutures, tout doit être irréprochable »,
// après la case eBay d'Aujourd'hui qui comptait une fausse vente et ouvrait Vinted). Rendu réel (dist/), FAUX eBay, données INVENTÉES.
// Une COUTURE : un endroit où un écran en passe à un autre, ou un nombre qui résume une liste. On touche CHAQUE élément de l'onglet
// eBay (bande, cases, dernières ventes, geste du moment, parties, pilules, rubriques du « ⋯ », « Publier » des écrans vides) et on exige :
//   D. la destination (data-espace-ebay, data-ebe-partie, pilule / filtre) — jamais un autre onglet, jamais l'espace d'un autre site ;
//   N. chaque nombre = la longueur (ou la somme) de SA liste d'arrivée, avec les mêmes filtres (mois de Paris, compte, « à poster ») ;
//   I. une vente touchée ouvre CETTE vente (son n° ET son compte — l'identité, jamais le titre).
// 390 tactile sombre + 1512 clair ; captures dans BANC_CAPTURES (sinon scripts/bancs/captures/coutures-ebay-*.png) — à REGARDER.
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/coutures-ebay.cjs
// Les données : 7 commandes au 9 déc. (Paris). A (3 déc., payée, à poster) · B (3 déc., livrée) · C (20 nov., payée, À POSTER : à envoyer
// mais pas « ce mois ») · D (25 nov., livrée) · E (2 déc., annulée) · F (5 déc., remboursée en partie) · G0 (6 déc., paiement en attente :
// « En cours » mais ni à poster ni vente — « À envoyer » ne peut donc pas tomber juste par hasard sur la pilule En cours). À envoyer = A, C (2) ; Ventes
// ce mois = A, B (2 : F remboursée n'est pas engagée) ; un 2e compte eBay (vendeur_deux) a SA vente G (4 déc., à poster).
process.env.BANC_CONSEILS = '1';   // (12 déc.) ce banc juge les conseils : _porte-banc.cjs ne les tait pas
// (24 déc., audit I1) au téléphone, le lien « ‹ eBay » est caché : le rond de la coque est LE retour.
const toucherRetourEbay = async (pg, sel) => { const v = await pg.$(sel); if (v && await v.isVisible()) return v.click(); return pg.click('[data-v3-retour]'); };
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.VITESSE_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7961;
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
let NEUF = false, PAS_RELIE = false, QUOTA = false;
const CLE2 = 'bbbbbbbbbbbbbbbb';
const DATEE = (o, jours) => ({ ...o, creationDate: iso(MAINTENANT - jours * JOUR) });
let DEUX = false;   // le 2e compte eBay (scénario I)
const remettre = (deux = false) => {
  DEUX = deux;
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }].concat(deux ? [{ cle: CLE2, pseudo: 'vendeur_deux', type: 'particulier', site: 'FR' }] : []) } },
    { id: 'ebay_listings', data: { items: [
      { itemId: '110000000001', title: 'Nike Air Max 90 blanche', price: '95.0', sku: 'VRM-12', observateurs: 3, photo: PHOTO_URL('p1') },
      { itemId: '110000000077', title: 'Nike Air Max 90 blanche', price: '99.0', sku: '', observateurs: 5, photo: PHOTO_URL('p2') },
      { itemId: '110000000078', title: 'Adidas Samba noire', price: '80.0', sku: '', photo: PHOTO_URL('p3') },
    ], capturedAt: MAINTENANT } },
    { id: 'ebay_listings_' + CLE2, data: { items: [{ itemId: '120000000001', title: 'Puma Suede', price: '70.0', sku: '', photo: PHOTO_URL('p6') }], capturedAt: MAINTENANT } },
    { id: 'ebay_orders', data: { orders: [
      DATEE(CMD('07-11111-22222', 'Nike Air Max 90 blanche', 'VRM-12'), 6),
      DATEE(CMD('07-33333-44444', 'Adidas Samba noire', 'VRM-13', 'FULFILLED', null, 'p3'), 6),
      DATEE(CMD('07-12121-21212', 'New Balance 550 grise', 'VRM-16', null, null, 'p4'), 19),
      DATEE(CMD('07-34343-43434', 'Asics Gel-1130', 'VRM-17', 'FULFILLED', null, 'p2'), 14),
      { ...DATEE(CMD('07-77777-88888', 'Asics Gel-Kayano 14', 'VRM-14', null, null, 'p5'), 7), cancelStatus: { cancelState: 'CANCELED' } },
      { ...DATEE(CMD('07-99999-00000', 'Salomon XT-6', 'VRM-15', 'FULFILLED', null, 'p6'), 4), orderPaymentStatus: 'PARTIALLY_REFUNDED' },
      { ...DATEE(CMD('07-56565-65656', 'Vans Old Skool', 'VRM-18', null, null, 'p2'), 3), orderPaymentStatus: 'PENDING' },   // G0 : paiement pas encore reçu (En cours, ni à poster ni vente du mois)
    ], capturedAt: MAINTENANT } },
    { id: 'ebay_orders_' + CLE2, data: { orders: [DATEE(CMD('08-55555-66666', 'Puma Suede', '', null, null, 'p6'), 5)], capturedAt: MAINTENANT } },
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
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }].concat(DEUX ? [{ cle: CLE2, pseudo: 'vendeur_deux', principal: false, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] : []) });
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
    if (body.action === 'gererannonces') return j({ ok: true, annonces: [], encheresFin: [] });   // Gérer sans annonce : « Publier » (D4)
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
  await pg.screenshot({ path: path.join(CAPT, `coutures-ebay-${nom}.png`) });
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

// ── Les mesures des coutures ─────────────────────────────────────────────────────────────────────────────────────────────────
const bandeN = (pg) => pg.$$eval('[data-ebe-bande] [data-ebe-bande-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-bande-case'), x.getAttribute('data-n')]))).catch(() => ({}));
// Où l'on est : l'onglet eBay (et sa page), la partie, ses pilules ; un autre espace de site ou un autre écran est dit.
const ou = (pg) => pg.evaluate(() => {
  const e = document.querySelector('[data-espace-ebay]');
  const p = document.querySelector('[data-ebe-partie]');
  const q = (s, a) => { const x = document.querySelector(s); return x ? x.getAttribute(a) : null; };
  return { ebay: e ? e.getAttribute('data-espace-ebay') : null, partie: p ? p.getAttribute('data-ebe-partie') : null,
    annonces: q('[data-ebe-annonces]', 'data-ebe-annonces'), echanges: q('[data-ebe-echanges]', 'data-ebe-echanges'), chiffres: q('[data-ebe-chiffres]', 'data-ebe-chiffres'),
    etat: q('[data-ebe-ventes-etats]', 'data-ebe-ventes-etats'), filtre: q('[data-ebe-ventes-filtre]', 'data-ebe-ventes-filtre'), filtreN: q('[data-ebe-ventes-filtre]', 'data-n') };
});
const lignesVentes = (pg) => pg.$$eval('[data-ebe-ventes-liste] [data-ebay-vente]', (l) => l.map((x) => x.getAttribute('data-ebay-compte') + ':' + x.getAttribute('data-ebay-vente')).sort()).catch(() => []);
const ID = { A: 'principal:07-11111-22222', B: 'principal:07-33333-44444', C: 'principal:07-12121-21212', D: 'principal:07-34343-43434', E: 'principal:07-77777-88888', F: 'principal:07-99999-00000' };
// Un vrai toucher ; s'il est refusé (élément couvert, hors écran), c'est un ROUGE dit (et capturé), puis le geste est rejoué par le DOM
// pour que le reste du parcours soit quand même jugé.
let nomCourant = '';
const toucher = async (pg, sel) => {
  const el = await pg.waitForSelector(sel, { timeout: 15000 }); await el.scrollIntoViewIfNeeded().catch(() => {});
  try { await el.click({ timeout: 10000 }); } catch (e) {
    dit(false, `T ${nomCourant} : « ${sel} » se touche`, String((e && e.message) || e).split('\n')[0].slice(0, 160));
    await capt(pg, nomCourant + '-toucher-refuse'); await el.evaluate((x) => x.click());
  }
};
const attendreVentes = async (pg) => { await attendre(pg, '[data-ebe-partie="ventes"]'); await pg.waitForFunction(() => document.querySelector('[data-ebe-ventes-liste], [data-ebe-ventes-vide]'), null, { timeout: 15000 }); await pg.waitForTimeout(200); };

async function parcours(b, vp, sombre, nom) {
  remettre(false); nomCourant = nom;
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' accueil', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-espace-ebay="jour"] .vrm-ebe-grille', 70000).catch(async (e) => { const etat = await pg.evaluate(() => ({ ebay: [...document.querySelectorAll('[data-espace-ebay]')].map((x) => x.getAttribute('data-espace-ebay')), parties: [...document.querySelectorAll('[data-ebe-parties]')].map((x) => x.getAttribute('data-ebe-parties')), texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) })).catch(() => null); console.log('    état : ' + JSON.stringify(etat)); await capt(pg, nom + '-accueil-rate'); throw e; });
    await pg.waitForFunction(() => { const l = [...document.querySelectorAll('[data-ebe-bande] [data-ebe-bande-case]')]; return l.length === 4 && l.every((x) => x.getAttribute('data-n') !== 'en-cours'); }, null, { timeout: 20000 });
    await capt(pg, nom + '-accueil');
    const bd = await bandeN(pg);
    dit(bd.enligne === '3' && bd.expedier === '2' && bd.offres === '2' && bd.mois === '2', `N0 ${nom} : la bande lit 3 en ligne · 2 à envoyer (A, C) · 2 offres · 2 ventes ce mois (A, B)`, JSON.stringify(bd));

    // ── N1 « À envoyer » : une autre visite a laissé la pilule « Terminées » ; le toucher ouvre LA liste de son nombre.
    await toucher(pg, '[data-ebe-bande] [data-ebe-bande-case="ventes"], [data-ebe-case="ventes"]');
    await attendreVentes(pg);
    if (await pg.$('[data-ebe-ventes-etat="terminees"]')) { await pg.click('[data-ebe-ventes-etat="terminees"]'); await attendre(pg, '[data-ebe-ventes-etats="terminees"]'); }
    await accueil(pg);
    await toucher(pg, '[data-ebe-bande] [data-ebe-bande-case="expedier"]');
    await attendreVentes(pg);
    let o = await ou(pg), l = await lignesVentes(pg);
    dit(o.ebay === 'jour' && o.partie === 'ventes' && JSON.stringify(l) === JSON.stringify([ID.C, ID.A].sort()) && l.length === Number(bd.expedier),
      `N1 ${nom} : « À envoyer ${bd.expedier} » ouvre Ventes sur SES ${bd.expedier} commandes à poster (A, C), pas la pilule retenue « Terminées »`, JSON.stringify({ o, l }));
    const cour = await pg.$$eval('[data-ebe-bande] [aria-current="page"]', (x) => x.map((y) => y.getAttribute('data-ebe-bande-case'))).catch(() => []);
    dit(cour.join() === 'expedier', `N1c ${nom} : dans la liste « À envoyer », seule la case « À envoyer » de la bande est « la page »`, cour.join());
    await capt(pg, nom + '-a-envoyer');
    if (await pg.$('[data-ebe-filtre-toutes]')) { await pg.click('[data-ebe-filtre-toutes]'); await attendre(pg, '[data-ebe-ventes-etats]'); }
    o = await ou(pg);
    dit(o.partie === 'ventes' && !!o.etat && !o.filtre, `N1b ${nom} : « ‹ Toutes les ventes » rend les pilules d'état`, JSON.stringify(o));

    // ── N2 les pilules d'état : chaque nombre = les rangées de SA liste ; chaque commande dans UNE case (6 en tout).
    const pil = await pg.$$eval('[data-ebe-ventes-etat]', (x) => x.map((y) => [y.getAttribute('data-ebe-ventes-etat'), y.getAttribute('data-n')])).catch(() => []);
    let somme = 0, ecarts = [];
    for (const [k, n] of pil) {
      await pg.click(`[data-ebe-ventes-etat="${k}"]`); await attendre(pg, `[data-ebe-ventes-etats="${k}"]`); await pg.waitForTimeout(150);
      const r = await lignesVentes(pg); somme += Number(n);
      if (r.length !== Number(n)) ecarts.push(k + ' ' + n + '≠' + r.length);
    }
    dit(pil.length === 4 && !ecarts.length && somme === 7, `N2 ${nom} : En cours · Terminées · Annulées · Retours — chaque nombre = sa liste, 7 commandes en tout`, JSON.stringify({ pil, ecarts, somme }));

    // ── N3 « Ventes ce mois » : Ventes filtrée sur les ventes CRÉÉES ce mois (Paris), payées et engagées — le même nombre.
    await accueil(pg);
    await toucher(pg, '[data-ebe-bande] [data-ebe-bande-case="mois"]');
    await pg.waitForTimeout(400);
    o = await ou(pg);
    if (o.partie === 'ventes') { await attendreVentes(pg); l = await lignesVentes(pg); } else l = [];
    dit(o.ebay === 'jour' && o.partie === 'ventes' && o.filtre === 'mois' && JSON.stringify(l) === JSON.stringify([ID.A, ID.B].sort()) && l.length === Number(bd.mois),
      `N3 ${nom} : « Ventes ce mois ${bd.mois} » ouvre SES ${bd.mois} ventes (A, B) — pas Chiffres, où « Ventes » compte les versements`, JSON.stringify({ o, l }));
    await capt(pg, nom + '-ventes-mois');

    // ── N4 « En ligne » : Annonces · En ligne, le même nombre d'annonces.
    await accueil(pg);
    await toucher(pg, '[data-ebe-bande] [data-ebe-bande-case="enligne"]');
    await attendre(pg, '[data-ebe-partie="annonces"]');
    await pg.waitForFunction(() => document.querySelectorAll('[data-ebe-partie="annonces"] [data-ebay-annonce]').length > 0, null, { timeout: 15000 }).catch(() => {});
    o = await ou(pg);
    const nA = await pg.$$eval('[data-ebe-partie="annonces"] [data-ebay-annonce]', (x) => new Set(x.map((y) => y.getAttribute('data-ebay-annonce'))).size);
    dit(o.ebay === 'jour' && o.partie === 'annonces' && o.annonces === 'enligne' && nA === Number(bd.enligne), `N4 ${nom} : « En ligne ${bd.enligne} » ouvre Annonces · En ligne : ${nA} annonces`, JSON.stringify({ o, nA }));

    // ── N5 « Offres » : Échanges · Offres, la liste des offres a le même nombre.
    await accueil(pg);
    await toucher(pg, '[data-ebe-bande] [data-ebe-bande-case="offres"]');
    await attendre(pg, '[data-ebe-partie="echanges"]');
    await pg.waitForSelector('.vrm-ebay-offers[data-ebt-n]:not([data-ebt-n="attente"])', { timeout: 15000 }).catch(() => {});
    o = await ou(pg);
    const nO = await pg.$eval('.vrm-ebay-offers', (x) => x.getAttribute('data-ebt-n')).catch(() => null);
    dit(o.ebay === 'jour' && o.partie === 'echanges' && o.echanges === 'offres' && nO === bd.offres, `N5 ${nom} : « Offres ${bd.offres} » ouvre Offres : ${nO} offres`, JSON.stringify({ o, nO }));

    // ── D1 les cases de la grille : chacune ouvre SA partie (ou SA rubrique), dans l'onglet eBay.
    const attendu = { ventes: ['ventes'], offres: ['echanges', 'offres'], messages: ['echanges', 'messages'], annonces: ['annonces', 'enligne'], chiffres: ['chiffres', 'commandes'], auto: ['rub', 'auto'] };
    await accueil(pg);
    const cles = await pg.$$eval('.vrm-ebe-grille [data-ebe-case]', (x) => x.map((y) => y.getAttribute('data-ebe-case')));
    const faux = [];
    for (const k of cles) {
      await accueil(pg);
      await toucher(pg, `.vrm-ebe-grille [data-ebe-case="${k}"]`);
      await pg.waitForTimeout(500);
      const a = attendu[k]; o = await ou(pg);
      const bon = !a ? false : a[0] === 'rub' ? o.ebay === a[1] : o.ebay === 'jour' && o.partie === a[0] && (!a[1] || o[a[0]] === a[1]);
      if (!bon) faux.push(k + ' → ' + JSON.stringify(o));
      if (o.ebay && o.ebay !== 'jour') { await toucherRetourEbay(pg, '[data-ebe-retour]'); await attendre(pg, '[data-espace-ebay="jour"]'); }
    }
    dit(cles.length === 6 && !faux.length, `D1 ${nom} : chaque case de la grille ouvre SA partie (l'argent « À venir » ⇒ Par commande, où il est lu)`, JSON.stringify({ cles, faux }));
    await accueil(pg);
    await toucher(pg, '.vrm-ebe-grille [data-ebe-case="chiffres"]');
    await attendre(pg, '[data-ebe-partie="chiffres"]'); await pg.waitForTimeout(600);
    const argent = await pg.evaluate(() => ({ dispo: !!document.querySelector('[data-ebe-partie="chiffres"] [data-ebt-chiffre="dispo"]'), mois: !!document.querySelector('[data-ebe-partie="chiffres"] [data-ebc-bloc="mois-v4"]') }));
    dit(argent.dispo && !argent.mois, `N6 ${nom} : la case « À venir » mène là où le solde eBay est écrit (Argent : disponible)`, JSON.stringify(argent));

    // ── I1 « Imprimer le bordereau » (2 à envoyer) : Ventes filtrée sur LES deux ; I2 une dernière vente : CETTE vente.
    await accueil(pg);
    const geste = await pg.$eval('[data-ebe-envoyer]', (x) => x.getAttribute('data-ebe-envoyer')).catch(() => null);
    if (geste) { await toucher(pg, '[data-ebe-envoyer]'); await attendreVentes(pg); }
    l = await lignesVentes(pg); o = await ou(pg);
    dit(geste === 'toutes' && o.partie === 'ventes' && JSON.stringify(l) === JSON.stringify([ID.C, ID.A].sort()), `I1 ${nom} : le geste du moment « envoyer » (2 ventes) ouvre les 2 ventes à poster`, JSON.stringify({ geste, o, l }));
    await accueil(pg);
    const dv = await pg.$$eval('[data-ebe-vente]', (x) => x.map((y) => y.getAttribute('data-ebe-vente')));
    if (dv.length) { await toucher(pg, `[data-ebe-vente="${dv[0]}"]`); await attendre(pg, '[data-ebe-partie="ventes"]'); await pg.waitForTimeout(600); }
    const cible = await pg.$$eval('[data-ebe-partie="ventes"] [data-ebay-vente]', (x) => x.map((y) => y.getAttribute('data-ebay-compte') + ':' + y.getAttribute('data-ebay-vente')));
    dit(dv.length && JSON.stringify(cible) === JSON.stringify(['principal:' + dv[0]]), `I2 ${nom} : une dernière vente touchée ouvre CETTE vente (son n° et son compte)`, JSON.stringify({ dv, cible }));

    // ── D2 la navigation des parties et leurs pilules : chaque toucher reste dans l'onglet eBay, sur SA pilule.
    await accueil(pg);
    await toucher(pg, '.vrm-ebe-grille [data-ebe-case="ventes"]'); await attendre(pg, '[data-ebe-partie="ventes"]');
    const nav = [];
    for (const k of ['annonces', 'ventes', 'echanges', 'chiffres']) {
      await toucher(pg, `nav [data-ebe-partie-choix="${k}"]`); await attendre(pg, `[data-ebe-partie="${k}"]`);
      for (const [attr, sous] of [['data-ebe-annonces', ['enligne', 'brouillons', 'terminees']], ['data-ebe-echanges', ['offres', 'messages', 'interesses']], ['data-ebe-chiffres', ['mois', 'commandes']]]) {
        if (!(await pg.$(`[${attr}]`))) continue;
        for (const s of sous) { await toucher(pg, `[${attr}-choix="${s}"]`); await pg.waitForTimeout(250); o = await ou(pg); if (o.ebay !== 'jour' || o.partie !== k || o[attr.replace('data-ebe-', '')] !== s) nav.push(k + '/' + s + ' → ' + JSON.stringify(o)); }
      }
    }
    dit(!nav.length, `D2 ${nom} : les 4 parties et leurs 8 pilules, chacune à sa place dans l'onglet eBay`, nav.join(' | '));

    // ── D3 les rubriques du « ⋯ » : chacune ouvre SA page de l'onglet eBay, « ‹ eBay » ramène à l'accueil.
    await accueil(pg);
    await toucher(pg, '[data-ebe-reglages]'); await attendre(pg, '[data-ebe-feuille] [data-ebe-rubrique]');
    const rubs = await pg.$$eval('[data-ebe-feuille] [data-ebe-rubrique]', (x) => x.map((y) => y.getAttribute('data-ebe-rubrique')));
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    const rfaux = [];
    for (const k of rubs) { try {
      if (!(await pg.$('[data-ebe-feuille]'))) { await accueil(pg); await toucher(pg, '[data-ebe-reglages]'); await attendre(pg, `[data-ebe-feuille] [data-ebe-rubrique="${k}"]`); }
      await toucher(pg, `[data-ebe-feuille] [data-ebe-rubrique="${k}"]`);
      const ok = await pg.waitForSelector(`[data-espace-ebay="${k}"]`, { timeout: 8000 }).then(() => true, () => false);
      if (!ok) rfaux.push(k + ' → ' + JSON.stringify(await ou(pg)));
      // ── D4 « Publier » de Gérer sans annonce : le formulaire de l'onglet eBay, jamais l'écran Annonces de tous les sites.
      if (ok && k === 'gerer') {
        const vide = await pg.waitForSelector('[data-ebg-vide-publier]', { timeout: 8000 }).then(() => true, () => false);
        if (vide) {
          await toucher(pg, '[data-ebg-vide-publier]'); await pg.waitForTimeout(900);
          o = await ou(pg);
          dit(o.ebay === 'jour' && o.partie === 'annonces' && o.annonces === 'brouillons', `D4 ${nom} : Gérer sans annonce · « Publier » ouvre le formulaire de l'onglet eBay (Annonces · Brouillons)`, JSON.stringify(o));
          continue;
        } else dit(false, `D4 ${nom} : Gérer sans annonce montre « Publier »`, 'absent');
      }
      if (ok) { await toucherRetourEbay(pg, '[data-ebe-retour]'); await attendre(pg, '[data-espace-ebay="jour"]', 10000); }
    } catch (e) { rfaux.push(k + ' a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 120) + ' ' + JSON.stringify(await ou(pg))); await capt(pg, nom + '-rubrique-' + k); await aller(pg, 'tab=ebay'); await attendre(pg, '[data-espace-ebay="jour"]').catch(() => {}); } }
    dit(rubs.length >= 5 && !rfaux.length, `D3 ${nom} : les ${rubs.length} rubriques du « ⋯ » ouvrent chacune SA page de l'onglet eBay`, JSON.stringify({ rubs, rfaux }));
  });
  dit(!errs.length, `E ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

// ── I3 UN 2e COMPTE eBAY : la dernière vente du compte vu s'ouvre sur SON compte (`_compte`), jamais « principal » deviné.
async function deuxComptes(b, vp, sombre, nom) {
  remettre(true); nomCourant = nom;
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await pg.addInitScript(([c]) => { try { localStorage.setItem('vrm_ebay_vue', JSON.stringify(c)); } catch (_) {} }, [CLE2]);
  await essaie(nom + ' deux', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-espace-ebay="jour"]', 70000);
    const vu = await pg.waitForSelector('[data-ebe-vente="08-55555-66666"]', { timeout: 30000 }).then(() => true, () => false);
    if (vu) { await toucher(pg, '[data-ebe-vente="08-55555-66666"]'); await attendre(pg, '[data-ebe-partie="ventes"]'); await pg.waitForTimeout(800); }
    const cible = await pg.$$eval('[data-ebe-partie="ventes"] [data-ebay-vente]', (x) => x.map((y) => y.getAttribute('data-ebay-compte') + ':' + y.getAttribute('data-ebay-vente'))).catch(() => []);
    dit(vu && JSON.stringify(cible) === JSON.stringify([CLE2 + ':08-55555-66666']), `I3 ${nom} : la vente du 2e compte s'ouvre sur SON compte (${CLE2.slice(0, 4)}…), pas sur « principal »`, JSON.stringify({ vu, cible }));
    await capt(pg, nom + '-deux-comptes');
  });
  dit(!errs.length, `E ${nom} : aucune erreur de page (deux comptes)`, errs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const seul = process.env.BANC_SEUL || '';   // '390' · '1512' · 'deux' : un morceau (CI, débogage)
    if (!seul || seul === '390') await parcours(b, { width: 390, height: 844 }, true, '390-sombre');
    if (!seul || seul === '1512') await parcours(b, { width: 1512, height: 982 }, false, '1512-clair');
    if (!seul || seul === 'deux') { await deuxComptes(b, { width: 390, height: 844 }, true, '390-sombre'); await deuxComptes(b, { width: 1512, height: 982 }, false, '1512-clair'); }
  } finally { await b.close(); srv.close(); console.log(`\n${ko ? 'KO' : 'OK'}  coutures-ebay : ${okc} verts, ${ko} rouges`); }
  process.exit(ko ? 1 : 0);
})();
