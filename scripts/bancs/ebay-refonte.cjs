// Banc : LA REFONTE DE L'ONGLET eBAY (20 déc.) — src/ecrans/EspaceEbay.jsx, src/ebay/espace-ebay.css. Rendu réel (dist/), FAUX eBay
// (la base inventée d'espace-ebay.cjs, recopiée ici telle quelle), données INVENTÉES, rien ne sort.
// Julien, sur son ordinateur (sombre) : « c'est un peu bizarre, c'est mal foutu, j'aime pas trop, fais quelque chose de mieux » ;
// « les boutons arrondis comme ça, j'aime pas trop ». On exige, à 1512 sombre, 1512 clair et 390 sombre :
//   R1 aucune erreur de page ;
//   R2 les blocs de l'accueil : la tête (1512 : marque eBay + titre), le bloc d'identité, le geste du moment, la GRILLE des six parties
//      (Ventes · Offres · Messages · Annonces · Chiffres · Automatismes, comme les autres sites), les dernières ventes, les outils ;
//   R3 chaque nombre une fois : à envoyer 1 · offres 2 · messages 3 · observateurs 8 · à venir 85,40 € ; les dernières ventes disent
//      l'argent REÇU (98 − 12,60 = 85,40 €, montantRecuEbay) ;
//   R4 au plus UN bouton plein visible (accueil et chaque partie) ;
//   R5 aucune CAPSULE : aucun bouton visible plus large que haut dont le rayon fait la moitié de la hauteur (le rond ≤ 44 px reste) ;
//      aucune tuile choisie blanche ;
//   R6 les formes permises seulement : chaque bouton visible est un des quatre (`sb-btn-plein`, `sb-touche`, `sb-rond`, `sb-lien`) ou
//      une rangée / une case / une tuile entière qui se touche ;
//   R7 aucun texte qui déborde (ni la page, ni un texte coupé sans « … ») ;
//   R8 les parties s'ouvrent par la rangée de tuiles, la choisie porte aria-pressed et sa diode ; « ‹ eBay » ramène à l'accueil ;
//   R9 aucune étiquette achetée, aucun « livraison gratuite », aucune réponse à une offre (§2.8, offres à SA main).
// Captures : BANC_CAPTURES (sinon scripts/bancs/captures/ebay-refonte-*.png) — à REGARDER (§6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-refonte.cjs
process.env.BANC_CONSEILS = '1';
// (24 déc., audit I1) au téléphone, le lien « ‹ eBay » est caché : le rond de la coque est LE retour.
const toucherRetourEbay = async (pg, sel) => { const v = await pg.$(sel); if (v && await v.isVisible()) return v.click(); return pg.click('[data-v3-retour]'); };
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.VITESSE_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7963;
//   C. Chiffres · Le mois : le graphique d'Argent (total écrit = somme des barres), TROIS nombres (Ventes · Frais · Reçu), ni « au
//      moins » ni « ≥ ».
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
let OBS_COMPLET = false;   // (20 déc.) toutes les annonces disent leur nombre d'observateurs ⇒ le nombre EXACT, sans « au moins »
let QUOTA = false;   // (12 déc., lot ebay) eBay limite les demandes : le tableau répond reason:'quota'   // (12 déc., lot ebay) aucun compte eBay relié : le registre est VIDE, eBay répond « pas connecté »
const remettre = () => {
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { items: [
      { itemId: '110000000001', title: 'Nike Air Max 90 blanche', price: '95.0', sku: 'VRM-12', observateurs: 3, photo: PHOTO_URL('p1') },
      { itemId: '110000000077', title: 'Nike Air Max 90 blanche', price: '99.0', sku: '', observateurs: 5, photo: PHOTO_URL('p2') },
      { itemId: '110000000078', title: 'Adidas Samba noire', price: '80.0', sku: '', photo: PHOTO_URL('p3'), ...(OBS_COMPLET ? { observateurs: 0 } : {}) },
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
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
const capt = async (pg, nom, plein = false) => { try {
  fs.mkdirSync(CAPT, { recursive: true });
  await pg.evaluate(() => { window.scrollTo(0, 0); }).catch(() => {});
  await pg.waitForTimeout(600);
  // La page défile dans la coque : pour une capture entière, la fenêtre prend la hauteur de l'écran eBay le temps de la photo.
  const vp = pg.viewportSize();
  const haut = plein ? await pg.evaluate(() => { const e = document.querySelector('[data-espace-ebay]'); const barre = document.querySelector('.n-onglets'); return e ? Math.ceil(e.getBoundingClientRect().bottom + (barre ? barre.getBoundingClientRect().height : 0) + 24) : 0; }).catch(() => 0) : 0;
  if (haut > vp.height) { await pg.setViewportSize({ width: vp.width, height: Math.min(haut, 5000) }); await pg.waitForTimeout(500); }
  await pg.screenshot({ path: path.join(CAPT, `ebay-refonte-${nom}.png`) });
  if (haut > vp.height) { await pg.setViewportSize(vp); await pg.waitForTimeout(200); }
} catch (_) {} };
// R4–R7, mesurés DANS l'écran eBay (la coque a ses propres boutons, jugés ailleurs).
const formes = (pg) => pg.evaluate(() => {
  const racine = document.querySelector('[data-espace-ebay]'); if (!racine) return { absent: true };
  const vis = (x) => { const r = x.getBoundingClientRect(); const st = getComputedStyle(x); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && !x.closest('[hidden], [aria-hidden="true"], dialog, [role="dialog"]'); };
  const lum = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 0; const [r, g, b, a = 1] = m[1].split(',').map(Number); if (a < .5) return 0; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
  const boutons = [...racine.querySelectorAll('button, a[role="button"], [role="radio"], [role="tab"]')].filter(vis);
  const PERMIS = /\b(sb-btn-plein|sb-touche|sb-rond|sb-lien)\b/;
  // Une rangée, une case ou une tuile entière qui se touche (§7) : les rangées de liste, les cases, les vignettes, les choix (tuiles).
  const ENTIER = /\b(n-v3-ligne|n-v3-ligne-corps|vrm-esc-case|n-inventaire-case|n-v4-ph|n-v3-pilule|n-v3-capsule-choix|n-v3-compteur|n-v4-case|n-v4a-|ebv-|vrm-eb|ebr-|ebe-|ebt-|eba-|ebc-|eimp-entree|n-segmente|n-ligne|n-rangee|n-v4-|vrm-ebay|vrm-plat|vrm-av|vrm-lbc|n-champ|n-interrupteur|n-bouton|vrm-market|vrm-ln|vrm-fu|vrm-a-|vrm-ui-afaire|vrm-ios-rangee|n-switch|vrm-ios-switch)/;
  const capsules = [], hors = [], blancs = [];
  for (const b of boutons) {
    const r = b.getBoundingClientRect(), st = getComputedStyle(b);
    const rad = parseFloat(st.borderTopLeftRadius) || 0;
    const fond = st.backgroundColor;
    const nom = (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 30) + ' [' + b.className.toString().slice(0, 40) + ']';
    if (r.width > r.height * 1.3 && rad >= r.height / 2 - 1 && lum(fond) > 0 && fond !== 'rgba(0, 0, 0, 0)') capsules.push(nom + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ' r' + rad);
    if ((b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true' || b.classList.contains('is-actif')) && lum(fond) > 0.8 && !/sb-btn-plein/.test(b.className)) blancs.push(nom);
    if (!PERMIS.test(b.className) && !ENTIER.test(b.className) && !b.closest('.n-v3-ligne, .vrm-esc-case, [data-ebay-annonce], [data-ebay-vente]')) hors.push(nom);
  }
  const pleins = [...racine.querySelectorAll('.sb-btn-plein, [data-n-variante="plein"]')].filter(vis).length;
  // R7 : la page ne défile pas de côté ; aucun texte coupé net (débordant sa boîte sans « … »).
  const coupes = [];
  for (const el of racine.querySelectorAll('*')) {
    if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!vis(el)) continue;
    const st = getComputedStyle(el);
    if (st.textOverflow === 'ellipsis' || el.clientWidth <= 1 || el.closest('.vrm-sr, .n-lu-seul, [class*="sr-only"], select, option')) continue;
    // un bouton ou une tuile dont le texte dépasse (même « visible ») chevauche son voisin : c'est un débordement.
    if (el.scrollWidth > el.clientWidth + 2 && (st.overflowX !== 'visible' || el.matches('button, button *')) && el.clientWidth > 0) coupes.push(el.textContent.trim().slice(0, 40) + ' ' + el.scrollWidth + '>' + el.clientWidth);
    const r = el.getBoundingClientRect(); if (r.right > window.innerWidth + 1) coupes.push('hors écran : ' + el.textContent.trim().slice(0, 40));
  }
  return { capsules, hors, blancs, pleins, coupes: coupes.slice(0, 8), horiz: document.documentElement.scrollWidth - window.innerWidth };
});
const juge = (nom, ou, f) => {
  dit(!f.absent, `${ou} ${nom} : l'écran eBay est rendu`);
  dit(f.pleins <= 1, `R4 ${ou} ${nom} : au plus un bouton plein`, f.pleins);
  dit(!f.capsules.length && !f.blancs.length, `R5 ${ou} ${nom} : aucune capsule, aucune tuile choisie blanche`, JSON.stringify({ capsules: f.capsules, blancs: f.blancs }));
  dit(!f.hors.length, `R6 ${ou} ${nom} : seulement les quatre formes de bouton (ou une rangée / case / tuile entière)`, f.hors.join(' | '));
  dit(f.horiz <= 0 && !f.coupes.length, `R7 ${ou} ${nom} : aucun texte qui déborde`, JSON.stringify(f.coupes) + ' horiz:' + f.horiz);
};

async function parcours(b, vp, sombre, nom) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' accueil', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-espace-ebay="jour"] .vrm-ebe-grille');
    await attendre(pg, '[data-ebe-bande-case="offres"]:not([data-n="en-cours"])');   // (24 déc.) les offres sont dans la bande
    await attendre(pg, '[data-ebe-case="chiffres"]:not([data-esc-etat="lecture"])');
    await pg.waitForTimeout(900);
    const blocs = await pg.evaluate(() => ({
      tete: !!document.querySelector('[data-ebe-titre-ordi] .vrm-ebe-marque') && getComputedStyle(document.querySelector('[data-ebe-titre-ordi]')).display !== 'none',
      identite: !!document.querySelector('[data-espace-ebay] .vrm-ids'),
      geste: (document.querySelector('[data-ebe-envoyer]') || {}).getAttribute ? document.querySelector('[data-ebe-envoyer]').getAttribute('data-ebe-envoyer') : null,
      cases: [...document.querySelectorAll('.vrm-ebe-grille [data-ebe-case]')].map((x) => x.getAttribute('data-ebe-case')),
      ventes: document.querySelectorAll('[data-ebe-dernieres] [data-ebe-vente]').length,
      outils: !!document.querySelector('[data-ebe-outils] [data-ebe-reglages]'),
    }));
    dit((vp.width < 900 || blocs.tete) && blocs.identite && blocs.geste === '07-11111-22222' && blocs.cases.join(',') === 'ventes,offres,messages,annonces,chiffres,auto' && blocs.ventes >= 1 && blocs.outils,
      `R2 ${nom} : tête (marque eBay), identité, geste du moment, grille des six parties, dernières ventes, outils`, JSON.stringify(blocs));
    const n = await pg.$$eval('.vrm-ebe-grille [data-ebe-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-case'), (x.querySelector('[data-esc-chiffre]') || {}).textContent.trim()])));
    const pied = await pg.$$eval('[data-ebe-dernieres] .n-v4-photos-pied span', (l) => l.map((x) => x.textContent.trim()).filter(Boolean));
    const bd = await pg.$$eval('[data-ebe-bande] [data-ebe-bande-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-bande-case'), x.getAttribute('data-n')])));
    const etc = await pg.$$eval('.vrm-ebe-grille [data-ebe-case]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-ebe-case'), x.getAttribute('data-esc-etat')])));
    dit(bd.expedier === '1' && bd.offres === '2' && etc.ventes === 'sans' && etc.offres === 'sans' && n.messages === '3' && n.annonces === '8' && /^85,40\s?€$/.test(n.chiffres) && pied.some((p) => /^85,40\s?€$/.test(p)) && pied.every((p) => /^85,40\s?€$/.test(p) || p === '—'),
      `R3 ${nom} : la bande : 1 à envoyer · 2 offres ; les cases : 3 messages · 8 observateurs · 85,40 € à venir (à envoyer et offres pas redits) ; dernières ventes = reçu (98 − 12,60), la commande en GBP « — »`, JSON.stringify({ bd, n, pied }));
    // (20 déc., coordinateur) la case des observateurs se titre « Observateurs · sur tes annonces » (pas « 8 Annonces » à côté de
    // « 3 en ligne ») ; une lecture partielle (2 annonces sur 3 disent leur nombre) le DIT en clair, jamais un « + » muet.
    const ob = await pg.$eval('[data-ebe-case="annonces"]', (x) => ({ lib: x.querySelector('.vrm-esc-libelle').textContent.trim(), unite: x.querySelector('.vrm-esc-unite').textContent.trim(), info: x.querySelector('.vrm-esc-info').textContent.trim(), partiel: x.getAttribute('data-partiel'), coupees: [...x.querySelectorAll('.vrm-esc-pied > span')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.trim()).concat(x.scrollHeight > x.clientHeight + 1 ? ['case rognée ' + x.scrollHeight + '>' + x.clientHeight] : []) }));
    dit(!ob.coupees.length && ob.lib === 'Observateurs' && ob.unite === 'sur tes annonces' && ob.partiel === '1' && /au moins/i.test(ob.info) && /\b2\b/.test(ob.info) && /\b3\b/.test(ob.info),
      `R3o ${nom} : « 8 Observateurs · sur tes annonces », et « au moins · 2 annonces sur 3 » dit EN ENTIER (lecture partielle, rien de coupé en « … »)`, JSON.stringify(ob));
    const dbl = await pg.evaluate(() => [...document.querySelectorAll('[data-ebe-accueil] .n-v3-ligne-valeur, [data-espace-ebay] [data-ebe-valeur-forte]')].length);
    dit(dbl === 0, `R3b ${nom} : aucun nombre redit au bout d'une rangée (les cases les portent)`, dbl);
    juge(nom, 'accueil', await formes(pg));
    await pg.waitForTimeout(4500);   // la bulle de notification de la coque passe
    await capt(pg, nom + '-accueil');
    if (vp.width < 900) await capt(pg, nom + '-accueil-entier', true);
  });
  for (const [k, sous] of [['ventes', null], ['annonces', null], ['echanges', null], ['chiffres', null]]) {
    await essaie(nom + ' ' + k, async () => {
      await pg.click(`[data-ebe-partie-choix="${k}"]`);
      await attendre(pg, `[data-ebe-partie="${k}"]`);
      await pg.waitForTimeout(1200);
      const nav = await pg.evaluate((k) => { const b = document.querySelector(`.vrm-ebe-nav [data-ebe-partie-choix="${k}"]`); return { presse: b && b.getAttribute('aria-pressed'), diode: b ? getComputedStyle(b, '::after').content : '', autres: [...document.querySelectorAll('.vrm-ebe-nav [aria-pressed="true"]')].length, retour: !!document.querySelector('[data-ebe-accueil-retour]') }; }, k);
      // (24 déc., audit I3) la diode tombait sur le mot : retirée ; la tuile choisie est plus claire (aria-pressed), une seule.
      dit(nav.presse === 'true' && nav.autres === 1 && !/""|''/.test(nav.diode) && nav.retour, `R8 ${nom} ${k} : la tuile choisie (aria-pressed, sans diode sur le mot), une seule, « ‹ eBay » dans la page`, JSON.stringify(nav));
      juge(nom, k, await formes(pg));
      await capt(pg, nom + '-' + k, true);
    });
  }
  await essaie(nom + ' retour', async () => {
    await toucherRetourEbay(pg, '[data-ebe-accueil-retour]');
    await attendre(pg, '.vrm-ebe-grille[data-ebe-parties="accueil"]');
    dit(true, `R8b ${nom} : « ‹ eBay » ramène à l'accueil`);
  });
  const interdits = envois.filter((x) => /etiquette|label|shipping/i.test(String(x.action || '')) || x.applyFreeShipping === true || x.freeShipping === true || x.action === 'repondreoffre');
  dit(!interdits.length, `R9 ${nom} : aucune étiquette achetée, aucun port offert, aucune réponse envoyée`, JSON.stringify(interdits));
  dit(!errs.length, `R1 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

// (20 déc.) toutes les annonces lues ⇒ le nombre exact, sans « au moins », sans « + ».
async function complet(b, vp, sombre, nom) {
  OBS_COMPLET = true; remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' complet', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-ebe-case="annonces"][data-esc-etat="lu"]');
    const ob = await pg.$eval('[data-ebe-case="annonces"]', (x) => ({ n: x.querySelector('[data-esc-chiffre]').textContent.trim(), lib: x.querySelector('.vrm-esc-libelle').textContent.trim(), info: x.querySelector('.vrm-esc-info').textContent.trim(), partiel: x.getAttribute('data-partiel') }));
    dit(ob.n === '8' && ob.lib === 'Observateurs' && !ob.partiel && !/au moins/i.test(ob.info), `R3p ${nom} : toutes les annonces lues ⇒ « 8 » exact, sans « au moins »`, JSON.stringify(ob));
    await capt(pg, nom + '-complet');
  });
  dit(!errs.length, `R1 ${nom} complet : aucune erreur de page`, errs.join(' | '));
  await ctx.close(); OBS_COMPLET = false;
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    await parcours(b, { width: 1512, height: 982 }, true, '1512-sombre');
    await parcours(b, { width: 1512, height: 982 }, false, '1512-clair');
    await parcours(b, { width: 390, height: 844 }, true, '390-sombre');
    await complet(b, { width: 1512, height: 982 }, true, '1512-sombre');
  } finally { await b.close(); srv.close(); console.log(`\n${ko ? 'KO' : 'OK'}  ebay-refonte : ${okc} verts, ${ko} rouges`); }
  process.exit(ko ? 1 : 0);
})();
