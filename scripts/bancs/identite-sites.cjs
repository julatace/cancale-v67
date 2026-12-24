// ════════════════════════════════════════════════════════════════════════════
//  BANC « identite-sites » (18 déc.) — l'IDENTITÉ des quatre espaces de site (Vinted, Leboncoin, eBay, Vestiaire).
//  Julien : « quand tu arrives sur l'onglet Vinted, ça n'a pas d'identité ». La direction choisie
//    (src/ecrans/IdentiteSite.jsx) : A « Enseigne » (le grand chiffre et le logo en filigrane) ; B et C, proposées, sont retirées.
//  Base INVENTÉE (harnais `_ux-harnais.cjs` ; eBay : le faux eBay de `espace-ebay.cjs`), rien ne sort, aucune donnée réelle.
//  Il CAPTURE les quatre espaces et MESURE :
//   I1 le bloc d'identité est là, porte SA direction et SON site ; I2 il ne déborde pas de l'écran, garde la marge ;
//   I3 aucun bouton plein dans le bloc, cible ≥ 44 px quand il se touche ; I4 le texte du bloc ≥ 4,5:1 sur son fond ;
//   I5 « pas su » ne s'écrit jamais 0 (A : pas de grand chiffre quand on ne sait pas) ; I6 aucune erreur de page ;
//   I8 (A) aucune case vide : Annonces montre ses dernières annonces en photo, Achats son chiffre et la pile de ses achats ;
//   I8d chaque « — » dit sa raison sur la case ; I9 l'enseigne porte son chiffre, ou « — » et sa raison.
//  `VARIANTES=avant,a` (avant = aucun réglage posé : ce que la branche montre par défaut), `SITES=vinted,leboncoin,ebay,vestiaire`,
//  `THEMES=sombre`, `LARGEURS=390`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { metaVersData } = require('./_meta.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5600 + Math.floor(Math.random() * 300));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VARIANTES = liste('VARIANTES', 'a');
const SITES = liste('SITES', 'vinted,leboncoin,ebay,vestiaire');
const THEMES = liste('THEMES', 'sombre');
const LARGEURS = liste('LARGEURS', '390').map(Number);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const iso = H.iso;
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
// Les nouveautés déjà vues (sinon l'île « Nouveau » se pose sur le bloc) : la liste lue au lancement (src/nouveautes.js).
let VUES = {};
const dejaVu = () => ({ vrm_nouveau_feuille: { ids: Object.keys(VUES), at: iso(1) }, vrm_nouveautes_vues: { vues: VUES } });
const main = () => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: iso(0) }, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] }, ...dejaVu() });
// Leboncoin et Vestiaire RELIÉS (les lignes que lit `useComptesAutresSites`, src/comptesLies.js) : un compte inventé chacun.
const autresSites = () => [
  { id: 'lbc_accounts', data: { accounts: { '41000001': { id: '41000001', name: 'boutique_essai', type: 'particulier', sessionAt: lu(300e3), seenAt: lu(300e3) } } } },
  { id: 'lbc_listings', data: { lectures: { '41000001': { at: lu(300e3) } } } },
  { id: 'vc_session', data: { id: '5100001', at: lu(300e3), comptes: { '5100001': lu(300e3) } } },
  { id: 'vc_listings', data: { capturedAt: lu(300e3) } },
  { id: 'vc_ventes', data: { capturedAt: lu(300e3), ventes: {} } },
];

// Des photos d'exemple du dépôt (public/exemple, crédits dans CREDITS.md) : aucune photo réelle d'un vendeur.
const PH = ['nike-dunk-low-noire-blanche', 'adidas-samba-og-blanche', 'new-balance-550-blanche-bordeaux', 'nike-air-max-90-blanche', 'adidas-campus-00s-marron', 'new-balance-1906r-argent', 'puma-suede-noire', 'nike-cortez-blanche-rouge', 'adidas-sl-72-og-rouge', 'nike-zoom-vomero-5-argent', 'new-balance-574-grise', 'adidas-handball-spezial-noire'];
const photo = (i) => '/exemple/' + PH[i % PH.length] + '-400.webp';
const dv = (site, base, prix) => prix.map((p, i) => ({ cle: site + ':' + (base + i), site, ts: Date.now() - (i + 1) * 3600e3, prix: p + ',00 €', photo: photo(base + i), num: String(20 + base + i), marque: 'Exemple', titre: 'Article ' + (base + i) }));
const pubs = () => {
  const at = Date.now() - 600e3;
  return { vrm_dernieres_ventes: { parSite: { vinted: dv('vinted', 0, [65, 48, 120, 39]), leboncoin: dv('leboncoin', 4, [80, 55, 140]), vestiaire: dv('vestiaire', 7, [210, 160, 95, 130]) }, at },
    vrm_favoris_nouveaux: { n: 4, at }, vrm_republier_proposees: { n: 5, at }, vrm_colis_aposter: { total: 21, enRetard: 0, vinted: 18, ebay: null, leboncoin: 2, vestiaire: 1, at },
    vrm_colis_retirer: { total: 3, prets: 3, sansCode: 0, aVerifier: 0, urgents: 0, enVerification: 0, colis: [], verif: [], vus: [], vusTx: [], finis: [], at } };
};
const UIDV = '9001';
const lu = (msAgo) => new Date(Date.now() - msAgo).toISOString();
const moisson = () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ id: 7000 + i, title: 'Article ' + i, brand_title: 'Marque', size_title: '42', status: 'Très bon état',
    price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 1, view_count: 10, created_at_ts: lu((i + 1) * 86400e3),
    photo: { url: 'https://images1.vinted.net/t/' + (7000 + i) + '/f800/p.jpeg?s=abc', high_resolution: { timestamp: Math.floor((Date.now() - (i + 1) * 86400e3) / 1000) } } }));
  const convs = Array.from({ length: 8 }, (_, i) => ({ id: 8100 + i, unread: i < 3, updated_at: lu(i * 3600e3), opposite_user: { id: 9100 + i, login: 'acheteur' + i }, item_count: 1, description: 'Bonjour' }));
  return [
    { id: `harvest_${UIDV}_listings`, data: { capturedAt: lu(60e3), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } },
    { id: `harvest_${UIDV}_enligne`, data: { capturedAt: lu(60e3), complet: true, n: 12, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } },
    { id: `harvest_${UIDV}_orders_sold`, data: { capturedAt: lu(120e3), nItems: 3, payload: { my_orders: Array.from({ length: 3 }, (_, i) => ({ transaction_id: 6100 + i, item_id: 7100 + i, title: 'Vente ' + i, price: { amount: '40.0', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: lu(60e3 * (i + 1)) })) } } },
    // (18 déc. soir) Ses ACHATS : trois au point relais (la pile de la case Achats quand elle compte des retraits), deux en route.
    { id: `harvest_${UIDV}_orders_purchased`, data: { capturedAt: lu(120e3), nItems: 5, payload: { my_orders: Array.from({ length: 5 }, (_, i) => ({ transaction_id: 6300 + i, item_id: 7300 + i, title: 'Achat ' + i,
      price: { amount: '30.0', currency_code: 'EUR' }, status: i < 3 ? 'Le colis est arrivé au point relais' : 'Le colis est en route', date: lu(3600e3 * (i + 1)),
      photo: { url: 'https://images1.vinted.net/t/' + (7300 + i) + '/f800/p.jpeg?s=abc' } })) } } },
    { id: `harvest_${UIDV}_inbox`, data: { capturedAt: lu(60e3), payload: { conversations: convs, pagination: { current_page: 1 } } } },
  ];
};

// ── le faux eBay (repris de espace-ebay.cjs : mêmes formes) ──
const JOUR = 86400000, MAINT = Date.now();
const eur = (v, c) => ({ value: String(v), currency: c || 'EUR' });
const PHOTO_EBAY = (i) => `https://i.ebayimg.com/images/g/p${i}/s-l500.jpg`;
const CMD = (id, titre, sku, ful, ph) => ({ orderId: id, creationDate: iso(6), orderPaymentStatus: 'PAID', orderFulfillmentStatus: ful || 'NOT_STARTED', lineItems: [{ sku, title: titre, quantity: 1, legacyItemId: '110000000044', image: PHOTO_EBAY(ph) }], pricingSummary: { total: eur('106.50'), priceSubtotal: eur('98.00') }, paymentSummary: { totalDueSeller: eur('98.00') }, totalMarketplaceFee: eur('12.60') });
const lignesEbay = () => [
  { id: 'main', data: dejaVu() },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_exemple', type: 'particulier', site: 'FR' }] } },
  { id: 'ebay_listings', data: { items: [
    { itemId: '110000000001', title: 'Article 1', price: '95.0', sku: 'VRM-12', observateurs: 3, photo: PHOTO_EBAY(1) },
    { itemId: '110000000077', title: 'Article 2', price: '99.0', sku: '', observateurs: 5, photo: PHOTO_EBAY(2) },
    { itemId: '110000000078', title: 'Article 3', price: '80.0', sku: '', photo: PHOTO_EBAY(3) },
  ], capturedAt: MAINT } },
  { id: 'ebay_orders', data: { orders: [CMD('07-11111-22222', 'Article 1', 'VRM-12', null, 1), CMD('07-33333-44444', 'Article 4', 'VRM-13', 'FULFILLED', 4)], capturedAt: MAINT } },
  { id: 'ebay_messages', data: { nonLus: 3, complet: true, capturedAt: MAINT } },
];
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
const exemple = (i) => fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'exemple', PH[i % PH.length] + '-400.webp'));
async function ouvrirEbay(nav, W, sombre, variante) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [] }; pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  const rows = lignesEbay();
  await pg.addInitScript(([sombre, variante]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1'); localStorage.setItem('vrm_design_v2', '1');
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert', vues: Object.fromEntries('jour publier annonces offres commandes argent acheteurs retours auto messages sante trafic promo analyse'.split(' ').map((k) => [k, true])) }));
    localStorage.setItem('vrm_identite_banc', variante === 'avant' ? 'aucune' : variante);
    localStorage.setItem('vrm_onglets_barre', JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'ebay'], rev: 1, at: Date.now() }));
  } catch (_) {} }, [!!sombre, variante]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const m = /i\.ebayimg\.com\/images\/g\/p(\d+)\//.exec(r.request().url()); if (m) return r.fulfill({ status: 200, contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' }, body: exemple(+m[1] + 2) }); return r.abort(); });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_exemple', domain: 'www.vinted.fr', updated_at: iso(0) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(0), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_exemple', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINT, argent: { solde: { dispo: { v: 85.4, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 85.4, c: 'EUR' } }, versements: [] },
      trafic: { debut: iso(30), fin: iso(1), annonces: [], invisibles: { invisibles: [], sansChiffres: [] } }, sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] },
      offres: { n: 2, auMoins: false }, messages: { n: 3, auMoins: false, lu: MAINT } });
    return j({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, journal };
}

const sonde = (pg) => pg.evaluate(() => {
  const b = document.querySelector('[data-identite]');
  if (!b) return null;
  const z = b.getBoundingClientRect();
  const lum = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return 0; const srgb = /^color\(srgb/.test(String(c)); const [r, g, bb] = m.slice(0, 3).map((v) => { v = srgb ? +v : +v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bb; };
  const ratio = (a, c) => { const x = lum(a), y = lum(c); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 10) / 10; };
  const fondDe = (el) => { for (let e = el; e; e = e.parentElement) { const f = e.getAttribute && e.getAttribute('data-ids-fond'); if (f) return f; const bg = getComputedStyle(e).backgroundColor; if (bg && !/rgba?\(0, 0, 0, 0\)|transparent/.test(bg) && !/, 0\)$/.test(bg)) return bg; } return 'rgb(0,0,0)'; };
  const textes = [...b.querySelectorAll('[data-ids-texte]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ t: e.textContent.trim().slice(0, 40), r: ratio(getComputedStyle(e).color, fondDe(e)) }));
  return { variante: b.getAttribute('data-identite'), site: b.getAttribute('data-ids-site'), l: Math.round(z.left), r: Math.round(innerWidth - z.right), w: Math.round(z.width), h: Math.round(z.height),
    pleins: b.querySelectorAll('.sb-btn-plein,[data-n-variante="plein"]').length, cible: b.matches('button') ? Math.min(z.width, z.height) : null,
    chiffre: (b.querySelector('[data-ids-chiffre]') || { textContent: null }).textContent, raison: (b.querySelector('[data-ids-raison]') || { textContent: '' }).textContent.trim(), textes, horiz: document.documentElement.scrollWidth - innerWidth };
});

async function un(nav, site, variante, W, th) {
  const T = `[${site} ${variante} ${W} ${th}]`;
  let o;
  if (site === 'ebay') o = await ouvrirEbay(nav, W, th === 'sombre', variante);
  else {
    // La barre de Julien (sa capture du 18 déc.) : Aujourd'hui · Annonces · Ventes · <le site> · Plus.
    const local = { ...pubs(), vrm_identite_banc: variante === 'avant' ? 'aucune' : variante, vrm_onglets_barre: { v: 1, barre: ['journee', 'paires', 'ventes', site], rev: 1, at: Date.now() } };
    o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main(), ...moisson(), ...autresSites()], comptes: H.COMPTE, panne: null }, tab: 'espace_' + site, local, creeLe: iso(90) });
  }
  const pg = o.pg;
  // Les photos Vinted inventées (images1.vinted.net/t/<id>/…) : une photo d'exemple du dépôt, servie ici (rien ne sort). La route
  // posée après l'ouverture passe AVANT le refus général du harnais (Playwright prend la dernière) ; la page est relue pour elle.
  if (site !== 'ebay') {
    await pg.route(/images1\.vinted\.net\/t\/(\d+)\//, (r) => { const m = /\/t\/(\d+)\//.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/webp', body: exemple(Number(m[1])) }); });
    await pg.reload({ waitUntil: 'domcontentloaded' });
  }
  const sel = site === 'ebay' ? '[data-espace-ebay="jour"] [data-ebe-accueil]' : '[data-espace-site] .vrm-esc-case';
  await H.attendre(pg, () => pg.evaluate((s) => !!document.querySelector(s), sel), 30000);
  await pg.waitForTimeout(3500);
  await pg.mouse.move(2, 2).catch(() => {});
  await pg.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll('*')) if (el.scrollTop) el.scrollTop = 0; }).catch(() => {});
  await pg.waitForTimeout(400);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${variante}-${site}-${W}-${th}.png`) }).catch(() => {}); }
  const barre = await pg.evaluate(() => { const m = document.querySelector('.n-onglets [aria-current="page"] .vrm-marque-site'); if (!m) return null; const p = m.querySelector('path'); const b = m.closest('.n-onglets'); return { filtre: getComputedStyle(m).filter, marque: getComputedStyle(m).color, trace: p ? getComputedStyle(p).fill + '/' + getComputedStyle(p).stroke : '', fond: getComputedStyle(b).backgroundColor, libelle: getComputedStyle(m.closest('[aria-current]')).color }; }).catch(() => null);
  console.log('    barre ' + T + ' ' + JSON.stringify(barre));
  // La barre du bas n'existe qu'au téléphone (à l'ordinateur, la colonne de gauche) : I7 se juge là où elle est.
  if (W < 700) dit(!!barre && !/invert/.test(barre.filtre || ''), `${T} I7 la marque du site dans la barre du bas n'est pas inversée (noir sur noir)`, barre);
  const tete = await pg.evaluate(() => { const h = [...document.querySelectorAll('h1')].find((e) => e.getBoundingClientRect().width > 0); if (!h) return null; const z = h.getBoundingClientRect(); const ronds = [...document.querySelectorAll('[data-v4-rond], .n-barre-droite button, [data-n-coque-compte]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top < 140; }).map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-v4-rond') || e.getAttribute('aria-label'), Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }); let p = h; const chaine = []; for (let i = 0; i < 6 && p; i++, p = p.parentElement) chaine.push(p.tagName + '.' + String(p.className).split(' ').slice(0, 2).join('.')); return { titre: [Math.round(z.left), Math.round(z.top), Math.round(z.right), Math.round(z.bottom)], ronds, chaine }; }).catch(() => null);
  console.log('    tete ' + T + ' ' + JSON.stringify(tete));
  if (variante !== 'avant') {
    const x = await sonde(pg);
    dit(!!x && x.variante === variante && x.site === site, `${T} I1 le bloc d'identité porte sa direction et son site`, x);
    if (x) {
      dit(x.l >= 12 && x.r >= 12 && x.horiz <= 0, `${T} I2 dans l'écran, avec sa marge (${x.l} · ${x.r})`, x);
      dit(x.pleins === 0 && (x.cible == null || x.cible >= 44), `${T} I3 aucun plein, cible ≥ 44`, x);
      dit(x.textes.every((t) => t.r >= 4.5), `${T} I4 textes ≥ 4,5:1 (${x.textes.length} lus)`, x.textes);
      dit(x.chiffre == null || /^[\d\u202f\s]+$/.test(x.chiffre) || (x.chiffre === '—' && x.raison.length > 4), `${T} I5 le grand chiffre est un nombre lu, ou « — » avec sa raison (jamais 0 deviné)`, x);
      // I9 (18 déc. soir, revue des planches : « Leboncoin : le pseudo et un grand logo vide ») : l'enseigne dit toujours SON chiffre
      // une fois la lecture finie — le nombre, ou « — » et sa raison.
      if (x.variante === 'a' && site !== 'ebay') dit(x.chiffre != null && x.chiffre.trim() !== '', `${T} I9 l'enseigne porte son chiffre (ou « — » et sa raison)`, x);
      // (24 déc., propositions 27 et 29) eBay : « en ligne » est dans la bande en haut de l'onglet (le même nombre une fois) — l'enseigne ne le redit pas.
      if (x.variante === 'a' && site === 'ebay') { const bd = await pg.$eval('[data-ebe-bande-case="enligne"]', (e) => e.getAttribute('data-n')).catch(() => null); dit(x.chiffre == null && !!bd && bd !== 'en-cours', `${T} I9 eBay : « en ligne » dans la bande (${bd}), pas redit dans l'enseigne`, { x, bd }); }
    }
  }
  // I8 (18 déc. soir, « Achats et Annonces ont l'air vides ») : en A, aucune case sans contenu — la case Annonces (chiffre dans le bloc)
  // montre ses photos lues ; la case Achats son chiffre et la pile de ses achats au point relais ; jamais une case réduite à son libellé.
  if (variante === 'a' && site !== 'ebay') {
    const cs = await pg.evaluate(() => [...document.querySelectorAll('[data-espace-site] .vrm-esc-case')].map((b) => ({ cle: b.getAttribute('data-espace-site-rubrique'),
      vue: b.getAttribute('data-esc-vue'), photos: b.getAttribute('data-esc-photos'), imgs: [...b.querySelectorAll('img.vrm-esc-vg')].filter((i) => i.complete && i.naturalWidth > 0).length,
      chiffre: (b.querySelector('[data-esc-chiffre]') || { textContent: '' }).textContent.trim(), info: (b.querySelector('.vrm-esc-info') || { textContent: '' }).textContent.trim() })));
    const vides = cs.filter((c) => !c.chiffre && !c.imgs && c.vue !== 'ajour');
    dit(!vides.length, `${T} I8 aucune case vide (${cs.map((c) => c.cle + ':' + (c.chiffre || c.imgs + ' photo(s)' || c.vue)).join(' · ')})`, vides);
    // I8d : un « — » n'est jamais seul — chaque case pas sue dit sa raison sur elle (§5 : « pas su » se dit avec sa raison).
    const muets = cs.filter((c) => c.chiffre === '—' && c.info.length < 5);
    dit(!muets.length, `${T} I8d chaque « — » dit sa raison sur la case`, muets);
    if (site === 'vinted') {
      const an = cs.find((c) => c.cle === 'annonces'), ac = cs.find((c) => c.cle === 'achats');
      dit(!!an && an.vue === 'ailleurs' && an.imgs === 3, `${T} I8b Annonces : ses 3 dernières annonces en photo (le chiffre est dans le bloc)`, an);
      // (revue des planches) les photos sont celles des achats au point relais ⇒ leur nombre est su : « 3 », jamais « — » à côté.
      dit(!!ac && ac.chiffre === '3' && ac.imgs === 3, `${T} I8c Achats : 3 achats lus au point relais ⇒ « 3 » et leur pile de 3 photos`, ac);
    }
  }
  dit(!o.journal.erreurs.length, `${T} I6 aucune erreur de page`, o.journal.erreurs);
  if (SHOTS) {
    // Le défilement (défaut 6) : la page descend de 300 px, la tête doit fondre ce qui passe dessous.
    await pg.evaluate(() => { const sc = [document.scrollingElement, ...document.querySelectorAll('.vrm-main, main')].find((e) => e && e.scrollHeight > e.clientHeight + 10); if (sc) sc.scrollTop = 300; window.scrollTo(0, 300); }).catch(() => {});
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: path.join(SHOTS, `${variante}-${site}-${W}-${th}-defile.png`) }).catch(() => {});
  }
  await o.ctx.close();
}

(async () => {
  try { const { NOUVEAUTES } = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href); VUES = Object.fromEntries(NOUVEAUTES.map((n) => [n.id, iso(1)])); } catch (e) { console.log('    nouveautés pas lues : ' + String(e && e.message).slice(0, 120)); }
  // `BANC_EXTERNE=1` : l'app est déjà servie sur BANC_PORT (le serveur de développement, `npx vite --port …`) ; sinon dist/.
  const externe = process.env.BANC_EXTERNE === '1';
  if (!externe && !fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build d’abord'); process.exit(1); }
  const srv = externe ? { close() {} } : H.serveur(DIST); if (!externe) await new Promise((r) => srv.listen(PORT, r));
  const lancer = () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  // Un navigateur neuf par scénario ; un onglet tué par la machine (« Target crashed », mémoire partagée) se rejoue UNE fois.
  for (const v of VARIANTES) for (const W of LARGEURS) for (const th of THEMES) for (const s of SITES) {
    for (let essai = 0; essai < 2; essai++) {
      const nav = await lancer(); const avant = ko;
      try { await un(nav, s, v, W, th); await nav.close().catch(() => {}); break; } catch (e) {
        await nav.close().catch(() => {});
        if (essai === 0 && /crash|closed/i.test(String(e && e.message))) { ko = avant; continue; }
        dit(false, `[${s} ${v} ${W} ${th}] le scénario se joue`, String(e && e.message || e).split('\n')[0]);
      }
    }
  }
  srv.close();
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
