// Banc : L'ONGLET eBAY (9 déc., lot espace-ebay, src/ecrans/EspaceEbay.jsx). Rendu réel (dist/), FAUX eBay, données INVENTÉES.
// 390 px tactile clair et 1512 px sombre ; captures dans BANC_CAPTURES (sinon scripts/bancs/captures/espace-ebay-*.png) — à REGARDER (§6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/espace-ebay.cjs
// (10 déc., Julien : « un onglet eBay dédié » ; « ventes annulées, en cours, litige, retour ») L'accueil = QUATRE cases (En ligne ·
// À envoyer · Offres et messages · Versé ce mois) puis QUATRE parties (Annonces · Ventes · Messages · Chiffres), chacune ses pilules.
// On exige :
//   J. `?tab=ebay` : En ligne 3 (les annonces lues), Offres et messages 5 (2 + 3), À envoyer, Versé ce mois ; la partie Ventes ouverte
//      d'emblée (rien ne saute) ; « Plus » ne redit pas une partie ; aucune requête d'achat d'étiquette, aucun « livraison gratuite » ;
//   V. Ventes : En cours 1 · Terminées 2 · Annulées 1 · Retours et litiges 1 (chaque commande dans UNE case) ; Retours et litiges
//      montre aussi les retours lus chez eBay et la rangée « Litiges eBay » ;
//   N. Annonces : En ligne (la liste), Brouillons, Terminées ; chaque case ouvre sa partie ;
//   O. Offres : à côté de l'offre sur l'annonce reliée au N° 12, mini 80 € et achat 45 € (par identité) ; l'annonce non reliée ⇒
//      « pas de N° » ; aucune réponse envoyée sans SON toucher (aucun `repondreoffre` à l'ouverture) ;
//   A. Argent : « Reçu par commande » = 98 − 12,60 = 85,40 € par commande (montantRecuEbay), la commande en GBP ÉCARTÉE et dite,
//      total « au moins » ; date de versement lue ;
//   R. Retours et litiges : la rangée « Litiges eBay » ouvre Retours et litiges filtré sur eBay ;
//   M. 390 : rien ne déborde, au plus un plein ; aucune erreur de page.
// (10 déc. fin d'après-midi — Julien : « trop d'écriture », coordinateur : « plus visuel, plus pratique ») On exige EN PLUS :
//   T. aucun texte visible de plus de 12 mots hors d'un « ? » ou d'une feuille, sur l'accueil et dans chaque partie ;
//   K. les cases portent une petite tendance (À expédier : ventes des 14 jours) ; au 390 × 844, les 4 cases, l'anneau et les 3
//      prochaines étapes tiennent sur le premier écran (au-dessus de la barre du bas) ;
//   L. la pile « Plus » (Acheteurs, Automatismes…) n'est PAS sous les parties : elle est dans la feuille du « ⋯ », une fois ;
//   N3. Annonces : rangées v4 (vignette, prix ÉCRIT avec €), « Relier » en touche au rayon 8–14 (20 déc. : plus de capsule), aucun bouton carré dans la barre ;
//   I3. Intéressés : « 2 annonces suivies », aucune phrase d'explication posée, UN bouton plein « Faire une offre à 2 » ;
//   C. Chiffres · Le mois : le graphique d'Argent (total écrit = somme des barres), TROIS nombres (Ventes · Frais · Reçu), ni « au
//      moins » ni « ≥ ».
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
  await pg.screenshot({ path: path.join(CAPT, `espace-ebay-${nom}.png`) });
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
async function parcours(b, vp, sombre, nom) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' J', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-espace-ebay="jour"] .vrm-ebe-grille');
    const premiere = await pg.$eval('[data-ebe-parties]', (x) => x.getAttribute('data-ebe-parties'));
    // (20 déc., refonte — Julien : « c'est mal foutu ») Chaque nombre UNE fois, dans SA case de la grille (comme les autres sites) :
    // 1 à envoyer (la case du geste) · 2 offres · 3 messages · observateurs (case Annonces) · à venir 85,40 € lu (case Chiffres) ;
    // « 3 en ligne » est dans le bloc d'identité ; plus aucun nombre au bout d'une rangée. Le geste du moment ouvre CETTE vente.
    // (24 déc., propositions 27 et 29) La BANDE en haut porte En ligne · À envoyer · Offres · Ventes ce mois ; les cases ne les redisent plus.
    await attendre(pg, '[data-ebe-bande-case="offres"]:not([data-n="en-cours"])');
    await attendre(pg, '[data-ebe-case="annonces"]:not([data-esc-etat="lecture"])');
    const ch = await pg.$$eval('[data-ebt-chiffre]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebt-chiffre'), x.getAttribute('data-n')])));
    dit(Object.keys(ch).join(',') === 'observateurs,avenir' && ch.avenir === '85.4' && !Object.values(ch).includes('pas-su'), `J1 ${nom} : les chiffres lus vont dans LEUR case : Observateurs (Annonces) · À venir 85,40 € (Chiffres) ; aucune case « — »`, JSON.stringify(ch));
    const val = await pg.$$eval('.vrm-ebe-grille [data-ebe-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-case'), x.getAttribute('data-esc-n') || ''])));
    const forte = await pg.$$eval('.vrm-ebe-grille [data-esc-action]', (l) => l.map((x) => x.getAttribute('data-ebe-case')));
    const bouts = await pg.$$eval('[data-ebe-accueil] .n-v3-ligne-valeur, [data-ebe-outils] .n-v3-ligne-valeur', (l) => l.length);
    const bande = await pg.$$eval('[data-ebe-bande] [data-ebe-bande-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-bande-case'), x.getAttribute('data-n')])));
    const idsN = await pg.$$eval('[data-espace-ebay] .vrm-ids [data-ids-chiffre]', (l) => l.length);
    dit(JSON.stringify(bande) === JSON.stringify({ enligne: '3', expedier: '1', offres: '2', mois: bande.mois }) && /^\d+$/.test(bande.mois || '') && val.ventes === '' && val.offres === '' && val.messages === '3' && forte.join() === 'ventes' && bouts === 0 && idsN === 0,
      `J2 ${nom} : la bande : 3 en ligne · 1 à envoyer · 2 offres · ventes ce mois ; les cases ne les redisent pas (3 messages reste dans SA case), l'enseigne non plus ; rien au bout d'une rangée`, JSON.stringify({ bande, val, forte, bouts, idsN }));
    // B : chaque case de la bande ouvre SA partie ; dans une partie, la MÊME bande est en haut (avant la navigation), rien d'autre de l'accueil.
    for (const [cle, p] of [['enligne', 'annonces'], ['expedier', 'ventes'], ['offres', 'echanges'], ['mois', 'ventes']]) {   // (29 déc., coutures) « Ventes ce mois » ⇒ SES ventes (Chiffres compte les versements)
      await pg.click(`[data-ebe-bande] [data-ebe-bande-case="${cle}"]`);
      const ok = await pg.waitForSelector(`[data-ebe-partie="${p}"]`, { timeout: 15000 }).then(() => true, () => false);
      const haut = await pg.evaluate(() => { const b = document.querySelector('[data-ebe-bande]'), n = document.querySelector('.vrm-ebe-nav'); return { bande: !!b, avant: !!(b && n && (b.compareDocumentPosition(n) & 4)), grille: !!document.querySelector('.vrm-ebe-grille'), enseigne: !!document.querySelector('[data-espace-ebay] .vrm-ids'), nb: document.querySelectorAll('[data-ebe-bande]').length }; });
      const n2 = await pg.$$eval('[data-ebe-bande] [data-ebe-bande-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-bande-case'), x.getAttribute('data-n')]))).catch(() => ({}));
      dit(ok && haut.bande && haut.nb === 1 && haut.avant && !haut.grille && !haut.enseigne && n2.enligne === '3' && n2.offres === '2', `B1 ${nom} : « ${cle} » ouvre ${p} ; la même bande en haut (avant la navigation), ni grille ni enseigne au-dessus de la partie`, JSON.stringify({ ok, haut, n2 }));
      if (cle === 'expedier') await capt(pg, nom + '-bande-partie');
      await accueil(pg);
    }
    const gst = await pg.$$eval('[data-ebe-envoyer]', (l) => l.map((x) => x.getAttribute('data-ebe-envoyer')));
    dit(gst.join() === '07-11111-22222', `J9 ${nom} : le geste du moment : « Imprimer le bordereau » (la vente à envoyer), avant la grille`, gst.join());
    const tr0 = await pg.$$eval('.vrm-ebe-grille [data-v4-trace]', (l) => l.length);
    dit(tr0 === 0, `K1 ${nom} : aucune petite courbe dans les cases (elle n'apprenait rien)`, tr0);
    dit(premiere === 'accueil', `J3 ${nom} : l'ACCUEIL d'abord (identité, grille, dernières ventes), aucune partie dépliée dessous`, premiere);
    const parts = [...new Set(await pg.$$eval('.vrm-ebe-grille [data-ebe-partie-choix]', (l) => l.map((x) => x.getAttribute('data-ebe-partie-choix'))))];
    const cases = await pg.$$eval('.vrm-ebe-grille [data-ebe-case]', (l) => l.map((x) => x.getAttribute('data-ebe-case')));
    dit(parts.join(',') === 'ventes,echanges,annonces,chiffres' && cases.join(',') === 'ventes,offres,messages,annonces,chiffres,auto' && !!(await pg.$('[data-ebe-outils] [data-ebe-reglages]')), `J4 ${nom} : la grille Ventes · Offres · Messages · Annonces · Chiffres · Automatismes, puis « Tous les outils »`, cases.join(',') + ' / ' + parts.join(','));
    // LE plein « Publier un article » : dans la tête à l'ordinateur ; au téléphone, le « + » de la tête de la coque et la rangée « Publier un article ».
    const pl = await pg.evaluate(() => { const v = (x) => !!x && x.getClientRects().length > 0; return { pleins: [...document.querySelectorAll('[data-espace-ebay] [data-n-variante="plein"], [data-espace-ebay] .sb-btn-plein')].filter(v).length, publier: v(document.querySelector('[data-ebe-titre-ordi] [data-ebe-publier-plein] [data-ebe-publier]')), ligne: v(document.querySelector('[data-ebe-publier-ligne]')), corps: !!document.querySelector('[data-ebe-corps]') }; });
    dit((vp.width >= 900 ? pl.publier && pl.pleins === 1 && !pl.ligne : pl.ligne && pl.pleins === 0) && !pl.corps, `J6 ${nom} : « Publier un article » une fois (plein dans la tête à l'ordinateur, rangée au téléphone), aucune partie dessous`, JSON.stringify(pl));
    await capt(pg, nom + '-accueil-haut');
    // (11 déc. nuit, fusion de ebay-publier) « Publier un article » ⇒ le FORMULAIRE complet (Annonces · Brouillons), celui du
    // récapitulatif avant « Publier » : un seul parcours.
    await pg.click(vp.width >= 900 ? '[data-ebe-titre-ordi] [data-ebe-publier-plein] [data-ebe-publier]' : '[data-ebe-publier-ligne]');
    const j8 = await pg.waitForSelector(vp.width >= 900 ? '[data-ebe-partie="annonces"] [data-publier-brouillon-id]' : '[data-ebay-vendre-page] [data-publier-brouillon-id]', { timeout: 15000 })   // au téléphone : une page poussée
      .then(() => true, () => false);
    const sousA = await pg.$eval('[data-ebe-annonces]', (x) => x.getAttribute('data-ebe-annonces')).catch(() => '');
    dit(j8 && sousA === 'brouillons', `J8 ${nom} : « Publier un article » ouvre le formulaire complet (Annonces · Brouillons), celui du récapitulatif`, sousA);
    if (j8) await capt(pg, nom + '-publier-formulaire');
    // (1er janv. 2027) « Retour » referme le formulaire pour de bon : il se rouvrait seul dans les 4 secondes.
    if (vp.width < 900 && j8) {
      await pg.click('[data-ebay-vendre-page] .n-barre-retour');
      await pg.waitForSelector('[data-ebay-vendre-page]', { state: 'detached', timeout: 1500 }).catch(() => {});
      let rouvert = false; for (let i = 0; i < 15 && !rouvert; i++) { await pg.waitForTimeout(150); rouvert = i > 2 && !!(await pg.$('[data-ebay-vendre-page][data-n-etat="ouverte"]')); }
      dit(!rouvert, `J8b ${nom} : « Retour » referme le formulaire, il ne se rouvre pas seul`, rouvert);
    }
    await pg.click('[data-ebe-annonces-choix="enligne"]', { timeout: 5000 }).catch(() => {});
    await accueil(pg);
    // (11 déc. soir, coordination robot) LE robot qui conseille, par la SEULE voie : la ligne du moteur (src/conseils/), posée
    // par la coque sous le titre. UN conseil, le plus pressé (1 vente à envoyer), sa preuve ; « Pas maintenant » ⇒ le suivant
    // (2 offres) ; toucher la ligne ouvre SA partie (Messages). Jamais deux lignes, jamais un second robot. Jugé sur les data-*.
    // Un robot absent ne coupe pas le reste du parcours (un banc ne meurt pas, il rapporte).
    // (11 déc. nuit) Le robot ne redit pas ce que l'accueil montre (à envoyer, offres) : jamais deux fois le même nombre.
    await pg.waitForTimeout(1500);
    const vis = (sel) => pg.$$eval(sel, (l) => l.filter((x) => x.getClientRects().length).length);
    const redit = await pg.$$eval('[data-robot-conseil]', (l) => l.filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-robot-conseil')));
    dit(!redit.some((c) => /^ebay-(envoyer|offres)$/.test(c)), `C1 ${nom} : la ligne du robot ne redit ni la vente à envoyer ni les offres (l'accueil les montre)`, JSON.stringify(redit));
    const deux = { lignes: await vis('[data-robot-ligne]'), econ: await vis('[data-econ]'), places: await pg.$$eval('[data-robot-ici="ebay"]', (l) => l.length), robots: await vis('.econ, [data-econ-portes]') };
    dit(deux.lignes <= 1 && deux.econ === 0 && deux.robots === 0 && deux.places <= 1, `C0 ${nom} : au plus UNE ligne de conseil (aucune ligne eBay à part, une seule place)`, JSON.stringify(deux));
    // « Imprimer le bordereau » ouvre CETTE vente (sa commande seule), et « ‹ eBay » ramène.
    await pg.click('[data-ebe-envoyer]');
    await attendre(pg, '[data-ebe-partie="ventes"] [data-ebay-vente="07-11111-22222"]');
    const seules = await pg.$$eval('[data-ebe-partie="ventes"] [data-ebay-vente]', (l) => l.map((x) => x.getAttribute('data-ebay-vente')));
    dit(seules.join() === '07-11111-22222', `J10 ${nom} : « Imprimer le bordereau » ouvre CETTE vente`, seules.join());
    await capt(pg, nom + '-envoyer-vente');
    await accueil(pg);
    const dessous = await pg.$$eval('[data-ebe-rubrique]', (l) => l.filter((x) => x.getClientRects().length).length);
    dit(dessous === 0, `L1 ${nom} : la pile « Plus » n'est pas répétée sous les parties`, dessous);
    if (vp.width < 600) await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ebay' }, cancelable: true })));
    else await pg.click('[data-ebe-plus-ordi]');
    await attendre(pg, '[data-ebe-feuille] [data-ebe-rubrique]');
    const rub = await pg.$$eval('[data-ebe-feuille] [data-ebe-rubrique]', (l) => l.map((x) => x.getAttribute('data-ebe-rubrique')));
    dit(!rub.some((r) => ['annonces', 'commandes', 'offres', 'messages', 'argent', 'retours'].includes(r)) && rub.includes('acheteurs') && rub.includes('auto'), `J5 ${nom} : la feuille du « ⋯ » porte Acheteurs, Automatismes… sans redire une partie`, rub.join(','));
    await pg.keyboard.press('Escape'); await pg.waitForSelector('[data-ebe-feuille]', { state: 'detached', timeout: 5000 }).catch(() => {});
    await pg.evaluate(() => { try { document.activeElement && document.activeElement.blur(); } catch (_) {} });
    dit(!(await pg.$('[data-ebe-feuille]')), `L2 ${nom} : la feuille du « ⋯ » se ferme (Échap)`);
    // L3 : une rubrique de la feuille OUVRE sa page (la feuille se ferme), et « ‹ eBay » ramène à l'accueil.
    if (vp.width < 600) await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ebay' }, cancelable: true })));
    else await pg.click('[data-ebe-plus-ordi]');
    await attendre(pg, '[data-ebe-feuille] [data-ebe-rubrique="acheteurs"]');
    await pg.click('[data-ebe-feuille] [data-ebe-rubrique="acheteurs"]');
    const l3 = await pg.waitForSelector('[data-espace-ebay="acheteurs"]', { timeout: 15000 }).then(() => true, () => false);
    dit(l3 && !(await pg.$('[data-ebe-feuille]')), `L3 ${nom} : « Acheteurs » touché dans la feuille ouvre sa page`, l3);
    if (l3) await retour(pg);
    const v4 = await pg.evaluate(() => ({ logo: !!document.querySelector('[data-espace-ebay] .ss-tete-hote, [data-espace-ebay] .ss-tete'), resume: document.querySelectorAll('[data-espace-ebay] .vrm-plat-resume, [data-espace-ebay] [data-plat-resume]').length }));
    dit(!v4.logo && !v4.resume, `V1 ${nom} : ni logo, ni « Ventes payées » redit sous les cases`, JSON.stringify(v4));
    if (vp.width < 600) { const m = await mesures(pg); dit(m.horiz <= 0 && m.pleins <= 1, `M1 ${nom} : rien ne déborde, au plus un plein`, JSON.stringify(m)); }
  });
  await essaie(nom + ' S', async () => {
    // (10 déc., Julien : « avec tout pour bien réussir dedans ») huit points lus ; « — » pour ce qu'eBay ne dit pas ; aucun 0 inventé.
    // (11 déc. nuit, « 3 gros blocs au plus ») les étapes de départ toutes faites ⇒ « Pour bien réussir » n'est plus sur l'accueil
    // (envois, offres, messages : les cases et la ligne du robot). Les huit points restent jugés par audit-ebay-reussir.
    await attendre(pg, '[data-ebt-chiffre="avenir"]:not([data-n="en-cours"])');
    await pg.waitForTimeout(400);
    const ebr = await pg.$$eval('[data-ebe-reussir]', (l) => l.length);
    dit(ebr === 0, `S1 ${nom} : départ fait (relié, 3 en ligne, conformes) ⇒ pas de « Pour bien réussir » sur l'accueil : cases, Publier, rangées`, ebr);
    const vides = await pg.$$eval('.vrm-ebe-grille [data-ebe-case]', (l) => l.filter((x) => x.getAttribute('data-esc-etat') === 'passu').length);
    dit(vides === 0 && !(await pg.$('[data-ebt-chiffre="mois"]')), `S3 ${nom} : aucun versement lu ⇒ pas de case « — Versé · rien lu » en tête d'écran`, vides);
    if (vp.width < 600) {
      const ronds = await pg.$$eval('button', (l) => l.filter((x) => { if (x.closest('[data-robot-ligne]')) return false; const r = x.getBoundingClientRect(); return x.getClientRects().length && r.top >= 0 && r.top < 90 && r.left > 180 && r.width <= 60; }).length).catch(() => -1);
      // (10 déc. soir, train) + le rond « grille » (le Menu) que la coque pose sur chaque onglet de la barre (décision de Julien du 10 déc.).
      const grille = !!(await pg.$('[data-v4-grille-menu]'));
      // (23 déc., train eBay) Depuis le 19 déc. (« un site n'entre JAMAIS dans la barre », audit-onglets-sites), l'écran eBay du
      // téléphone est une page poussée depuis le Menu : la tête porte « Retour vers Menu » et aucun rond de barre. Rouge sur main aussi.
      const retour = !!(await pg.$('[data-n-retour-menu]'));
      dit(ronds >= 0 && ronds <= 3 && (grille ? ronds >= 1 : retour), `S4 ${nom} : trois ronds au plus dans la tête (onglet : « + », « ⋯ », grille ; page du Menu : le retour)`, ronds + ' grille:' + grille + ' retour:' + retour);
    } else dit(!!(await pg.$('[data-ebe-titre-ordi] h1')), `S4 ${nom} : à l'ordinateur, le grand titre « eBay » et le compte`);
    // K1 (la courbe) est jugé dans J.
    if (vp.width < 600) {
      const bas = await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-ebr-suivant]')]; const barre = document.querySelector('.n-onglets, nav[aria-label]'); return { n: l.length, bas: l.length ? Math.round(l[l.length - 1].getBoundingClientRect().bottom) : 9999, barre: barre ? Math.round(barre.getBoundingClientRect().top) : window.innerHeight }; });
      // (11 déc. soir) envois, offres, messages sont les cases : jamais redits dessous (seules les étapes de départ, ici aucune).
      dit(bas.n === 0, `K2 ${nom} : sous les cases, aucune redite d'envois, d'offres ni de messages`, JSON.stringify(bas));
    }
    const tl = await textesLongs(pg); dit(!tl.length, `T1 ${nom} : accueil, aucun texte de plus de 12 mots`, tl.join(' | '));
    await capt(pg, nom + '-accueil');
  });
  await essaie(nom + ' V', async () => {
    await partie(pg, 'ventes');
    const rt = !!(await pg.$('[data-ebe-accueil-retour]')) && !(await pg.$('.vrm-ebe-grille'));
    dit(rt, `J7 ${nom} : une partie ouverte seule, « ‹ eBay » pour revenir (pas l'accueil répété au-dessus)`, rt);
    await attendre(pg, '[data-ebe-ventes-etats]');
    const n = await pg.$$eval('[data-ebe-ventes-etat]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-ventes-etat'), x.getAttribute('data-n')])));
    dit(n.encours === '1' && n.terminees === '2' && n.annulees === '1' && n.retours === '1', `V2 ${nom} : En cours 1 · Terminées 2 · Annulées 1 · Retours et litiges 1`, JSON.stringify(n));
    const en = await pg.$$eval('[data-ebay-vente]', (l) => l.map((x) => x.getAttribute('data-ebay-vente')));
    dit(en.join(',') === '07-11111-22222', `V3 ${nom} : En cours montre la vente à expédier`, en.join(','));
    const tlV = await textesLongs(pg); dit(!tlV.length, `T5 ${nom} : Ventes, aucun texte de plus de 12 mots`, tlV.join(' | '));
    await capt(pg, nom + '-ventes-encours');
    for (const [k, att] of [['terminees', '07-33333-44444,07-55555-66666'], ['annulees', '07-77777-88888'], ['retours', '07-99999-00000']]) {
      await pg.click(`[data-ebe-ventes-etat="${k}"]`); await attendre(pg, `[data-ebe-ventes-etats="${k}"]`);
      const l = await pg.$$eval('[data-ebay-vente]', (x) => x.map((y) => y.getAttribute('data-ebay-vente')).sort());
      dit(l.join(',') === att, `V4 ${nom} : ${k} ⇒ ${att}`, l.join(','));
      await capt(pg, nom + '-ventes-' + k);
    }
    dit(!!(await pg.$('[data-ebe-ventes-retours-lus] [data-ebe-litiges]')), `V5 ${nom} : Retours et litiges porte les retours lus chez eBay et « Litiges eBay »`);
    dit(!interdits().length, `V6 ${nom} : aucune étiquette achetée, aucun port offert, aucune réponse envoyée`, JSON.stringify(interdits()));
    await pg.click('[data-ebe-ventes-etat="encours"]');
  });
  await essaie(nom + ' N', async () => {
    await partie(pg, 'annonces');
    await attendre(pg, '[data-ebay-annonce]');
    const a = await pg.$$eval('[data-ebay-annonce]', (l) => l.length);
    dit(a === 3, `N1 ${nom} : Annonces · En ligne liste les 3 annonces`, a);
    const r4 = await pg.evaluate(() => ({
      v4: document.querySelectorAll('[data-ebe-annonce-v4]').length,
      prix: [...document.querySelectorAll('[data-ebe-annonce-v4] .ebv-c-montant')].map((x) => x.textContent.trim()),
      relier: [...document.querySelectorAll('[data-ebe-annonce-v4] .ebe-a-relier')].map((x) => { const r = x.getBoundingClientRect(); const ra = Math.round(parseFloat(getComputedStyle(x).borderTopLeftRadius)); return ra >= Math.floor(r.height / 2) - 1 ? 'capsule' : ra >= 8 && ra <= 14 ? 'tuile' : 'carre'; }),
      carres: [...document.querySelectorAll('.vrm-ebay-annonces .vrm-icon-control, .vrm-ebay-annonces .vrm-ebay-serie, .vrm-ebay-annonces [data-ebay-carte-plus]')].filter((x) => x.getClientRects().length).length,
      vignettes: document.querySelectorAll('[data-ebe-annonce-v4] .n-v4-vig, [data-ebe-annonce-v4] img, [data-ebe-annonce-v4] [class*="vignette"], [data-ebe-annonce-v4] [class*="n-v4-v"]').length,
    }));
    dit(r4.v4 === 3 && r4.prix.every((x) => /€/.test(x)) && r4.relier.length === 2 && r4.relier.every((x) => x === 'tuile') && r4.carres === 0,
      `N3 ${nom} : rangées v4, prix avec €, « Relier » en touche au rayon 8–14 (2 ; ni capsule ni carré — 20 déc., Julien : « les boutons arrondis comme ça, j'aime pas »), aucun bouton carré`, JSON.stringify(r4));
    const tlA = await textesLongs(pg); dit(!tlA.length, `T2 ${nom} : Annonces, aucun texte de plus de 12 mots (l'avertissement Vinted est une ligne courte)`, tlA.join(' | '));
    await capt(pg, nom + '-annonces');
    await pg.click('[data-ebe-annonces-choix="brouillons"]'); await attendre(pg, '[data-ebe-annonces="brouillons"]');
    dit(!(await pg.$('[data-ebay-annonce]')), `N2 ${nom} : Brouillons ne redit pas la liste en ligne`);
    await capt(pg, nom + '-annonces-brouillons');
    await pg.click('[data-ebe-annonces-choix="terminees"]'); await attendre(pg, '[data-ebe-annonces="terminees"]');
    await capt(pg, nom + '-annonces-terminees');
    await pg.click('[data-ebe-annonces-choix="enligne"]');
  });
  await essaie(nom + ' O', async () => {
    await accueil(pg);
    await partie(pg, 'echanges');
    await attendre(pg, '[data-ebay-offre-reperes]');
    const r = await pg.$$eval('[data-ebay-offre-reperes]', (l) => l.map((x) => [x.getAttribute('data-ebay-offre-reperes'), x.getAttribute('data-mini'), x.getAttribute('data-achat'), x.textContent.trim()]));
    dit(r.length === 2 && r[0][0] === '12' && r[0][1] === '8000' && r[0][2] === '4500', `O1 ${nom} : la case « Offres et messages » ouvre les offres ; N° 12 : mini 80 €, achat 45 €`, JSON.stringify(r));
    dit(r[1] && r[1][0] === 'sans-num', `O2 ${nom} : la jumelle au même titre, pas reliée ⇒ pas de N° (identité, jamais le titre)`, JSON.stringify(r[1]));
    dit(!interdits().length, `O3 ${nom} : aucune réponse à une offre envoyée sans SON toucher`, JSON.stringify(interdits()));
    await capt(pg, nom + '-offres');
    await pg.click('[data-ebe-echanges-choix="messages"]'); await attendre(pg, '[data-ebe-echanges="messages"]');
    await capt(pg, nom + '-messages');
    // (10 déc., Julien : « pareil pour eBay ») Intéressés : les annonces qu'eBay peut proposer, chacune avec SON plancher ; la feuille
    // en quatre temps s'ouvre, RIEN ne part sans son clic.
    await pg.click('[data-ebe-echanges-choix="interesses"]'); await attendre(pg, '[data-ebe-interesses]');
    const it = await pg.$$eval('[data-ebe-interesse]', (l) => l.map((x) => x.getAttribute('data-ebe-interesse') + ':' + x.getAttribute('data-remise-max')));
    dit(it.length === 2 && it.includes('110000000001:15'), `I1 ${nom} : 2 annonces intéressées ; N° 12 (95 €, mini 80 €) ⇒ « jusqu'à 15 % »`, JSON.stringify(it));
    const i3 = await pg.evaluate(() => ({ tete: (document.querySelector('[data-ebe-interesses-tete] .n-v4-lab') || {}).textContent || '', explique: !!document.querySelector('[data-ebe-interesses-explique]'),
      plein: [...document.querySelectorAll('.n-v4-plein[data-ebe-interesses-ouvrir]')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()) }));
    dit(/^2 annonces suivies$/.test(i3.tete.trim()) && !i3.explique && i3.plein.length === 1 && i3.plein[0] === 'Faire une offre à 2', `I3 ${nom} : « 2 annonces suivies », aucune phrase posée, UN bouton plein « Faire une offre à 2 »`, JSON.stringify(i3));
    const tlI = await textesLongs(pg); dit(!tlI.length, `T3 ${nom} : Intéressés, aucun texte de plus de 12 mots`, tlI.join(' | '));
    await capt(pg, nom + '-interesses');
    await pg.click('[data-ebe-interesses-ouvrir]'); await attendre(pg, '[data-ebay-serie="offres"] [data-ebay-serie-message]');
    dit(!envois.some((b) => b.action === 'offre'), `I2 ${nom} : la feuille s'ouvre (remise et message) ; aucune offre envoyée sans son clic`);
    await capt(pg, nom + '-interesses-feuille');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  });
  await essaie(nom + ' A', async () => {
    await accueil(pg);
    await pg.click('[data-ebt-chiffre="avenir"]'); await attendre(pg, '[data-ebe-partie="chiffres"]');
    // « À venir » ouvre « Par commande » (le détail de CE nombre) ; « Le mois » est la pilule d'à côté.
    const venir = await pg.getAttribute('[data-ebe-chiffres]', 'data-ebe-chiffres').catch(() => null);
    dit(venir === 'commandes', `A0 ${nom} : « À venir » ouvre Chiffres · Par commande, le détail de ce nombre`, venir);
    await pg.click('[data-ebe-chiffres-choix="mois"]');
    await attendre(pg, '[data-ebc-bloc="mois-v4"][data-etat="lu"]');
    const c = await pg.evaluate(() => {
      const g = document.querySelector('[data-ebc-bloc="mois-v4"] [data-arg-graphe]');
      const zone = document.querySelector('[data-ebe-partie="chiffres"]');
      return { graphe: !!g, total: g && g.getAttribute('data-arg-graphe-total'), somme: g && g.getAttribute('data-arg-graphe-somme'),
        trois: [...document.querySelectorAll('[data-ebc-trois] > [data-ebc-chiffre]')].map((x) => x.getAttribute('data-ebc-chiffre') + '=' + x.querySelector('b').textContent.trim()),
        auMoins: /au moins|≥/i.test(zone ? zone.innerText : ''), blocs: document.querySelectorAll('[data-ebe-partie="chiffres"] [data-ebc-bloc]').length };
    });
    dit(c.graphe && c.total !== '' && c.total === c.somme && c.trois.length === 2 && c.trois[0].startsWith('ventes=') && c.trois[1].startsWith('frais=') && !c.auMoins && c.blocs === 1,
      `C1 ${nom} : Chiffres · Le mois = le graphique d'Argent (total = somme des barres) et DEUX nombres (le reçu est le montant du graphique, écrit une fois), sans « au moins » ni « ≥ »`, JSON.stringify(c));
    const tlC = await textesLongs(pg); dit(!tlC.length, `T4 ${nom} : Chiffres, aucun texte de plus de 12 mots`, tlC.join(' | '));
    await capt(pg, nom + '-chiffres-mois');
    await pg.click('[data-ebe-chiffres-choix="commandes"]');
    await attendre(pg, '[data-ebe-recu]');
    const lignes = await pg.$$eval('[data-ebe-recu-ligne]', (l) => l.map((x) => x.getAttribute('data-ebe-recu-ligne') + '=' + x.getAttribute('data-eur')));
    const ec = await pg.$$eval('[data-ebe-ecartee]', (l) => l.map((x) => x.getAttribute('data-ebe-ecartee') + ':' + x.textContent.trim().slice(0, 80)));
    dit(lignes.includes('07-11111-22222=85.4') && lignes.includes('07-33333-44444=85.4') && !lignes.some((x) => x.startsWith('07-77777')), `A1 ${nom} : reçu = 98 − 12,60 = 85,40 € par commande ; l'annulée jamais comptée`, JSON.stringify(lignes));
    dit(ec.some((x) => /^07-55555-66666:/.test(x) && /GBP/.test(x)), `A2 ${nom} : la commande en GBP écartée et dite`, JSON.stringify(ec));
    await capt(pg, nom + '-chiffres-commandes');
  });
  await essaie(nom + ' R', async () => {
    await partie(pg, 'ventes');
    await pg.click('[data-ebe-ventes-etat="retours"]');
    await pg.click('[data-ebe-litiges]');
    // (10 déc.) « Tout voir » vit dans la tête à l'ordinateur ; au téléphone (v4) il n'est pas posé : on juge le FILTRE (seule la
    // rangée eBay de « Ce que VRM lit », aucun autre site), pas le bouton.
    try { await attendre(pg, '[data-litiges-site="ebay"]', 60000); } catch (e) { await capt(pg, nom + '-R-echec'); throw e; }
    const sites = await pg.$$eval('[data-litiges-site]', (l) => l.map((x) => x.getAttribute('data-litiges-site')));
    dit(sites.join(',') === 'ebay', `R1 ${nom} : « Litiges eBay » ouvre Retours et litiges filtré sur eBay`, sites.join(','));
  });
  dit(!errs.length, `M2 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

// Pire cas : 200 ventes à envoyer, titres très longs, montants à 6 chiffres ; puis zéro vente.
async function pireCas(b, vp, sombre, nom) {
  remettre();
  const long = 'Nike Air Jordan 1 Retro High OG Chicago Lost and Found édition 2022 neuve jamais portée boîte d’origine double lacets';
  const cmds = Array.from({ length: 200 }, (_, i) => ({ ...CMD('09-' + String(10000 + i) + '-' + String(20000 + i), long + ' ' + i, 'VRM-' + (100 + i)), pricingSummary: { total: eur('123456.00'), priceSubtotal: eur('123456.00') }, paymentSummary: { totalDueSeller: eur('123456.00') } }));
  rows = rows.map((r) => (r.id === 'ebay_orders' ? { id: 'ebay_orders', data: { orders: cmds, capturedAt: MAINTENANT } } : r));
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' P', async () => {
    await aller(pg, 'tab=ebay');
    await partie(pg, 'ventes');
    await attendre(pg, '[data-ebe-ventes-etat="encours"]:not([data-n="0"])');
    const n = await pg.$eval('[data-ebe-ventes-etat="encours"]', (x) => x.getAttribute('data-n'));
    const lignes = await pg.$$eval('[data-ebe-ventes-liste] [data-ebay-vente]', (l) => l.map((x) => Math.round(x.getBoundingClientRect().height)));
    const m = await mesures(pg);
    dit(n === '200' && lignes.length === 60 && !!(await pg.$('[data-ebe-voir-plus]')), `P1 ${nom} : 200 ventes ⇒ 60 rangées puis « Voir plus »`, n + ' / ' + lignes.length);
    dit(m.horiz <= 0 && Math.max(...lignes) <= 140, `P2 ${nom} : titres très longs, 123 456 € : rien ne déborde, rangées ≤ 140 px`, JSON.stringify({ m, max: Math.max(...lignes) }));
    await capt(pg, nom + '-pire-200');
  });
  dit(!errs.length, `P3 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
  await neuf(b, vp, sombre, nom);
}

// (11 déc. nuit, coordinateur : « regarde l'accueil d'un vendeur NEUF ») aucune annonce, aucune vente, rien chez eBay : une phrase,
// UN plein « Publier un article », aucune case vide, aucun geste du moment ; Ventes dit sa phrase et SON geste.
async function neuf(b, vp, sombre, nom) {
  remettre(); NEUF = true;
  rows = rows.map((r) => (r.id === 'ebay_orders' ? { id: 'ebay_orders', data: { orders: [], capturedAt: MAINTENANT } } : r.id === 'ebay_listings' ? { id: 'ebay_listings', data: { items: [], capturedAt: MAINTENANT } } : r.id === 'ebay_messages' ? { id: 'ebay_messages', data: { nonLus: 0, complet: true, capturedAt: MAINTENANT } } : r));
  const o2 = await ouvrir(b, vp, sombre);
  await essaie(nom + ' Z', async () => {
    await aller(o2.pg, 'tab=ebay');
    await attendre(o2.pg, '[data-ebe-neuf]');
    await o2.pg.waitForTimeout(800);
    const z = await o2.pg.evaluate(() => ({ pleins: [...document.querySelectorAll('[data-espace-ebay] [data-n-variante="plein"], [data-espace-ebay] .sb-btn-plein')].filter((x) => x.getClientRects().length).length,
      publier: !!document.querySelector('[data-ebe-neuf] ~ [data-ebe-publier-plein] [data-ebe-publier]'), cases: document.querySelectorAll('.vrm-ebe-grille').length, geste: document.querySelectorAll('[data-ebe-geste]').length, reussir: document.querySelectorAll('[data-ebe-reussir]').length,
      valeurs: [...document.querySelectorAll('[data-ebe-accueil] .n-v3-ligne-valeur')].map((x) => x.textContent) }));
    dit(z.publier && z.pleins === 1 && z.cases === 0 && z.geste === 0 && z.reussir === 0 && !z.valeurs.length, `Z1 ${nom} : vendeur neuf ⇒ une phrase, UN plein « Publier un article », aucune case vide, rien d'inventé au bout des rangées`, JSON.stringify(z));
    await capt(o2.pg, nom + '-neuf-accueil');
    await partie(o2.pg, 'ventes');
    await attendre(o2.pg, '[data-ebe-ventes-vide="encours"]');
    dit(!!(await o2.pg.$('[data-ebe-ventes-vide="encours"] [data-ebe-vide-geste="publier"]')), `Z2 ${nom} : zéro vente ⇒ une phrase utile et UN geste (Publier un article)`);
  });
  dit(!o2.errs.length, `Z3 ${nom} : aucune erreur de page`, o2.errs.join(' | '));
  await o2.ctx.close();
  NEUF = false;
}

// (12 déc., lot ebay — coordinateur : « ?tab=ebay n'était que « Relier mon compte eBay » sur une page vide ») UN VENDEUR SANS
// COMPTE eBAY RELIÉ : registre vide (la forme projetée `comptes:data->comptes` rend `[{comptes: []}]`).
//   P1 la page dit ce qu'eBay apporte (≥ 3 points) et porte UN plein « Relier mon compte eBay », rien d'autre de plein ;
//   P2 aucun texte visible de plus de 8 mots hors « Pourquoi ? » ; P3 le plein ≥ 44 px ;
//   P4 le toucher demande UNE adresse de connexion eBay (`authurl`) tout de suite (24 déc. : plus de détour par Comptes et sites).
async function pasRelie(b, vp, sombre, nom) {
  remettre(); PAS_RELIE = true;
  rows = rows.map((r) => (r.id === 'ebay_comptes' ? { id: 'ebay_comptes', data: { comptes: [] } } : r)).filter((r) => !/^ebay_(listings|orders|messages)$/.test(r.id));
  const o = await ouvrir(b, vp, sombre);
  await essaie(nom + ' P', async () => {
    await aller(o.pg, 'tab=ebay');
    await attendre(o.pg, '[data-ebe-etat="pas-relie"]');
    await o.pg.waitForTimeout(800);
    const p = await o.pg.evaluate(() => {
      const zone = document.querySelector('[data-espace-ebay]');
      const vis = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
      const pleins = [...document.querySelectorAll('[data-n-variante="plein"], .sb-btn-plein')].filter(vis);
      const plein = zone && zone.querySelector('[data-ebe-relier-plein]');
      const r = plein && plein.getBoundingClientRect();
      const longs = [];
      for (const el of zone ? zone.querySelectorAll('p, b, span, li, h1, h2, h3') : []) {
        if (!vis(el) || el.closest('details:not([open]), [role="dialog"], .sr-only, .vrm-sr')) continue;
        if ([...el.children].some((c) => /^(P|LI|SPAN|B)$/.test(c.tagName))) continue;
        const t = (el.textContent || '').trim(); const n = t.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
        if (n > 8) longs.push(t.slice(0, 80));
      }
      const coupees = [...(zone ? zone.querySelectorAll('[data-ebe-apport] *') : [])].filter((x) => vis(x) && !x.children.length && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent);
      // P7 (ordinateur) une colonne lisible, le plein pas en travers ; P8 (téléphone) la phrase sous le grand titre, sans place vide ;
      // P9 aucun dessin de chaussure (un article n'est pas une chaussure) — le tracé de `chaussure` (src/natif/v3.jsx).
      const bloc = document.querySelector('[data-ebe-pas-relie]'), tete = document.querySelector('[data-ebe-pas-relie-tete]');
      const bb = bloc ? bloc.getBoundingClientRect() : null;
      const titres = [...document.querySelectorAll('h1')].filter((h) => vis(h) && tete && h.getBoundingClientRect().bottom <= tete.getBoundingClientRect().top + 1);
      const basTitre = titres.length ? Math.max(...titres.map((h) => h.getBoundingClientRect().bottom)) : null;
      const chaussures = [...(zone ? zone.querySelectorAll('svg path') : [])].filter((x) => /^M3 17\.5V12l3\.2/.test(x.getAttribute('d') || '')).length;
      const blocs = bloc ? [...bloc.children].filter((x) => vis(x) && !x.matches('.vrm-ebe-titre-ordi, .n-pourquoi, details') && x.getBoundingClientRect().height > 1).map((x) => Math.round(x.getBoundingClientRect().width)) : [];
      const min = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches ? 36 : 44;   // 44 px au doigt ; à la souris, la cible du design (36)
      return { min, blocs, largeurBloc: blocs.length ? Math.max(...blocs) : 0, largeurPlein: r ? Math.round(r.width) : 0, ecart: basTitre == null || !tete ? null : Math.round(tete.getBoundingClientRect().top - basTitre), chaussures, coupees, points: zone ? zone.querySelectorAll('[data-ebe-apport]').length : 0, pleins: pleins.length, plein: !!plein, h: r ? Math.round(r.height) : 0, longs };
    });
    dit(p.plein && p.pleins === 1 && p.points >= 3, `P1 ${nom} : pas relié ⇒ ce qu'eBay apporte (${p.points}) et UN plein « Relier mon compte eBay »`, JSON.stringify(p));
    dit(!p.longs.length, `P2 ${nom} : aucun texte visible de plus de 8 mots`, p.longs.join(' | '));
    dit(!p.coupees.length, `P6 ${nom} : aucune rangée « ce qu'eBay apporte » coupée`, p.coupees.join(' | '));
    if (vp.width >= 900) dit(p.largeurBloc > 0 && p.largeurBloc <= 720 && p.blocs[0] === p.blocs[1] && p.largeurPlein < p.largeurBloc, `P7 ${nom} : une colonne lisible (≤ 720 px : 26 déc., refonte-ordi.css), la tête et la liste de la même largeur, le plein pas en travers`, `blocs ${p.blocs.join(',')} · plein ${p.largeurPlein}`);
    else dit(p.ecart != null && p.ecart <= 40, `P8 ${nom} : la phrase suit le grand titre (≤ 40 px), aucune place vide`, p.ecart);
    dit(p.chaussures === 0, `P9 ${nom} : aucun dessin de chaussure (un article, pas une chaussure)`, p.chaussures);
    dit(p.h >= p.min, `P3 ${nom} : le plein fait au moins 44 px au doigt (36 à la souris)`, p.h);
    await capt(o.pg, nom + '-pas-relie-accueil');
    if (p.plein) {
      // (24 déc., audit qualité) le toucher demande TOUT DE SUITE l'adresse de connexion d'eBay (`authurl`, une fois) — plus de détour par
      // « Comptes et sites » où il fallait encore toucher « Connecter ».
      const avantAuth = envois.filter((e) => e && e.action === 'authurl').length;
      await o.pg.click('[data-ebe-relier-plein]');
      const ok = await (async () => { for (let k = 0; k < 30; k++) { if (envois.filter((e) => e && e.action === 'authurl').length === avantAuth + 1) return true; await o.pg.waitForTimeout(300); } return false; })();   // (1er janv. 2027) attendait d'abord la page 100 ms au plus : une machine chargée rendait rouge sans rien juger
      if (!ok) await capt(o.pg, nom + '-pas-relie-apres-toucher');   // un banc rapporte : où le toucher a mené
      dit(ok, `P4 ${nom} : le toucher mène à la connexion eBay`, ok ? '' : await o.pg.evaluate(() => location.search + ' · ' + document.body.innerText.slice(0, 160).replace(/\s+/g, ' ')));
    } else dit(false, `P4 ${nom} : le toucher mène à la connexion eBay`, 'aucun plein');
  });
  dit(!o.errs.length, `P5 ${nom} : aucune erreur de page`, o.errs.join(' | '));
  await o.ctx.close();
  PAS_RELIE = false;
}

// (12 déc., lot ebay) eBAY LIMITE LES DEMANDES : la carte « quota » (texte + geste, dans la langue), l'accueil reste (Publier).
//   Q1 la carte dit quota (jamais « eBay n'a pas répondu ») et son geste ; Q2 en anglais, le texte anglais ; Q3 aucune erreur.
async function quota(b, vp, sombre, nom, langue) {
  remettre(); QUOTA = true;
  const o = await ouvrir(b, vp, sombre);
  if (langue) await o.pg.addInitScript((l) => { try { localStorage.setItem('vrm_langue', l); } catch (_) {} }, langue);
  await essaie(nom + ' Q', async () => {
    await aller(o.pg, 'tab=ebay');
    await attendre(o.pg, '[data-ebt-panne]');
    await o.pg.waitForTimeout(600);
    const q = await o.pg.evaluate(() => { const p = document.querySelector('[data-ebt-panne]'); return { boutons: p ? p.querySelectorAll('button').length : -1, cle: p && p.getAttribute('data-ebt-panne'), texte: p ? p.innerText.replace(/\s+/g, ' ') : '', publier: !!document.querySelector('[data-ebe-publier]') }; });
    const attendu = langue === 'en' ? /limiting requests.*Try again in an hour/i : /limite les demandes.*Réessaie dans une heure/;
    dit(q.cle === 'quota' && attendu.test(q.texte) && q.publier && q.boutons === 0, `Q1 ${nom} : eBay limite ⇒ la carte « quota » et son geste, l'accueil reste, aucun « Réessayer » tout de suite`, JSON.stringify(q));
    await capt(o.pg, nom + '-quota-accueil');
  });
  dit(!o.errs.length, `Q3 ${nom} : aucune erreur de page`, o.errs.join(' | '));
  await o.ctx.close();
  QUOTA = false;
}

// (10 déc. soir) UN MOIS PLEIN : 46 ventes eBay en novembre (1 à 3 par jour, 60 à 240 €), payées, versées ; Chiffres · Le mois
// choisi sur novembre : les barres de chaque jour, total écrit = somme des barres = Reçu ; 1024 et 1512 : titre, tableau.
async function moisPlein(b, vp, sombre, nom) {
  remettre();
  const cmds = [], joursVendus = new Set();
  let k = 0;
  for (let j = 1; j <= 30; j++) for (let x = 0; x < 1 + ((j * 7) % 3); x++) {
    if (k >= 46) break;
    joursVendus.add(j);
    const prix = 60 + ((k * 37) % 180), frais = Math.round(prix * 13) / 100;
    const t = Date.parse(`2026-11-${String(j).padStart(2, '0')}T${String(9 + x * 3).padStart(2, '0')}:00:00.000Z`);
    cmds.push({ ...CMD('11-' + String(10000 + k) + '-' + String(20000 + k), ['Nike Dunk Low Panda', 'Adidas Samba OG', 'New Balance 2002R', 'Salomon XT-6', 'Asics Gel-Kayano 14', 'Nike Air Max 90'][k % 6], 'VRM-' + (200 + k), 'FULFILLED', null, 'p' + (1 + (k % 6))),
      creationDate: iso(t), pricingSummary: { total: eur(String(prix + 6)), priceSubtotal: eur(String(prix)) }, paymentSummary: { totalDueSeller: eur(String(prix)) }, totalMarketplaceFee: eur(String(frais)) });
    k++;
  }
  rows = rows.map((r) => (r.id === 'ebay_orders' ? { id: 'ebay_orders', data: { orders: [...cmds, ...r.data.orders], capturedAt: MAINTENANT } } : r));
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' F', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '.vrm-ebe-grille');
    await capt(pg, nom + '-plein-accueil');
    await partie(pg, 'ventes');
    await attendre(pg, '[data-ebe-ventes-etats]');
    await pg.click('[data-ebe-ventes-etat="terminees"]'); await attendre(pg, '[data-ebe-ventes-etats="terminees"]');
    const nT = await pg.$eval('[data-ebe-ventes-etat="terminees"]', (x) => x.getAttribute('data-n'));
    dit(nT === '48', `F1 ${nom} : 46 ventes de novembre + 2 ⇒ Terminées 48`, nT);
    if (vp.width >= 1000) {
      const cols = await pg.$$eval('.ebv-tete > span', (l) => l.filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.textContent.trim()).filter(Boolean));
      dit(cols.join('|') === 'Article|N°|Acheteur|Date|État|Tu reçois', `F2 ${nom} : à l'ordinateur, le tableau des ventes (Article · N° · Acheteur · Date · État · Montant)`, cols.join('|'));
    }
    await capt(pg, nom + '-plein-ventes');
    await pg.click('[data-ebe-partie-choix="chiffres"]'); await attendre(pg, '[data-ebc-bloc="mois-v4"][data-etat="lu"]');
    await pg.click('[data-ebc-mois-pilule="2026-11"]'); await attendre(pg, '[data-ebc-bloc="mois-v4"][data-ebc-mois="2026-11"]');
    const c = await pg.evaluate(() => { const g = document.querySelector('[data-ebc-bloc="mois-v4"] [data-arg-graphe]'); return { total: g.getAttribute('data-arg-graphe-total'), somme: g.getAttribute('data-arg-graphe-somme'), jours: g.getAttribute('data-arg-graphe-n'), barres: g.querySelectorAll('.n-v4a-gr-barres > span.is-plein').length, recu: document.querySelector('[data-ebc-bloc="mois-v4"]').getAttribute('data-ebc-recu'), n: document.querySelector('[data-ebc-chiffre="ventes"]').getAttribute('data-n') }; });
    dit(c.total === c.somme && c.total === c.recu && c.n === '46' && c.barres === joursVendus.size, `F3 ${nom} : novembre plein — 46 ventes, une barre par jour vendu, total écrit = somme des barres = Reçu`, JSON.stringify({ ...c, joursVendus: joursVendus.size }));
    await capt(pg, nom + '-plein-chiffres');
  });
  dit(!errs.length, `F4 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    if (process.env.BANC_SEUL === '390') { await parcours(b, { width: 390, height: 844 }, true, '390-sombre'); return; }
    if (process.env.BANC_SEUL === '390-tous') { await parcours(b, { width: 390, height: 844 }, false, '390-clair'); await parcours(b, { width: 390, height: 844 }, true, '390-sombre'); return; }
    if (process.env.BANC_SEUL === 'quota') { await quota(b, { width: 390, height: 844 }, true, '390-sombre'); await quota(b, { width: 1512, height: 982 }, true, '1512-sombre'); await quota(b, { width: 390, height: 844 }, false, '390-clair-en', 'en'); await quota(b, { width: 1512, height: 982 }, false, '1512-clair'); return; }
    if (process.env.BANC_SEUL === 'pasrelie') { for (const [vp, sb, n] of [[{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, true, '1512-sombre'], [{ width: 390, height: 844 }, false, '390-clair'], [{ width: 1512, height: 982 }, false, '1512-clair']]) await pasRelie(b, vp, sb, n); return; }
    if (process.env.BANC_SEUL === 'neuf') { await neuf(b, { width: 390, height: 844 }, true, '390-sombre'); await neuf(b, { width: 1512, height: 982 }, true, '1512-sombre'); return; }
    if (process.env.BANC_SEUL === '1512-tous') { await parcours(b, { width: 1512, height: 982 }, false, '1512-clair'); await parcours(b, { width: 1512, height: 982 }, true, '1512-sombre'); return; }
    if (process.env.BANC_SEUL === 'plein') { await moisPlein(b, { width: 390, height: 844 }, true, '390-sombre'); await moisPlein(b, { width: 1512, height: 982 }, true, '1512-sombre'); await moisPlein(b, { width: 1024, height: 768 }, true, '1024-sombre'); return; }
    await parcours(b, { width: 390, height: 844 }, false, '390-clair');
    await parcours(b, { width: 1512, height: 982 }, true, '1512-sombre');
    await parcours(b, { width: 1512, height: 982 }, false, '1512-clair');
    await parcours(b, { width: 390, height: 844 }, true, '390-sombre');
    await pireCas(b, { width: 390, height: 844 }, true, '390-sombre');
    await pasRelie(b, { width: 390, height: 844 }, true, '390-sombre');
    await pasRelie(b, { width: 1512, height: 982 }, false, '1512-clair');
    await quota(b, { width: 390, height: 844 }, true, '390-sombre');
    await quota(b, { width: 1512, height: 982 }, false, '1512-clair-en', 'en');
    await pireCas(b, { width: 1512, height: 982 }, false, '1512-clair');
    await moisPlein(b, { width: 390, height: 844 }, true, '390-sombre');
    await moisPlein(b, { width: 1512, height: 982 }, true, '1512-sombre');
    await moisPlein(b, { width: 1024, height: 768 }, false, '1024-clair');
  } finally { await b.close(); srv.close(); console.log(`\n${ko ? 'KO' : 'OK'}  espace-ebay : ${okc} verts, ${ko} rouges`); }
  process.exit(ko ? 1 : 0);
})();
