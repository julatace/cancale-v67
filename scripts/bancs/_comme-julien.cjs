// ════════════════════════════════════════════════════════════════════════════
//  « COMME JULIEN » — LE RÉGLAGE DE CAPTURE PAR DÉFAUT (17 déc.)
//
//  Julien (17 déc., capture de SON iPhone) : chaque capture qu'on lui montre a la même mise en page générique (barre du bas
//  « … Achats · Argent », carrés gris en guise de photos) au lieu de ce qu'il a VRAIMENT. Ce module reproduit SA configuration
//  — SANS AUCUNE DONNÉE RÉELLE (le dépôt est public : aucun pseudo, aucun montant, aucune photo, aucun article réels) :
//
//    · la barre du bas qu'il a choisie : Aujourd'hui · Annonces · Ventes · Vinted · Plus (`vrm_onglets_barre`, synchronisée
//      dans `main`, la même forme que l'app écrit : { v, barre, rev, at }, src/ongletsChoix.js) ;
//    · le mode SOMBRE (`vinted_dark`, posé par design-passe avec `sombre: true`) ;
//    · PLUSIEURS comptes Vinted (3), chacun avec son porte-monnaie lu À LA VRAIE FORME (`balance` / `pending_balance`
//      { amount, currency_code }, mesurée sur la base le 17 déc. : projection des seules clés, aucune valeur lue) ;
//    · Vinted + Leboncoin + eBay dans ses plateformes, 12 conversations non lues, une vente Vinted encore en ligne sur
//      Leboncoin (la carte « Vendue sur Vinted » en tête d'Aujourd'hui, `vrm_retirer_partout`) ;
//    · des PHOTOS de baskets dessinées ici (SVG : semelle, tige, bandes, lacets, sur un fond béton gris comme ses photos),
//      jamais des carrés gris, jamais une vraie photo.
//  Les ventes, transactions, bordereaux et achats viennent de la base de démonstration v4 (`_base-demo-v4.cjs`) : l'app
//  calcule tout par ses propres règles.
//
//  Usage (design-passe) :
//    const J = require('./_comme-julien.cjs');
//    const o = await P.ouvrir(nav, { W: 390, sombre: true, dsf: 2, b: J.base(), ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390), api: B.apiVolume, url: '/manifest.webmanifest' });
//  `J.ouvrir(P, nav, { W, ls })` fait la même chose en une ligne. Toujours avec `BANC_DESIGN_V2=defaut`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const { fabriquerDemo } = require('./_base-demo-v4.cjs');

const BARRE = ['journee', 'paires', 'ventes', 'vinted'];   // + « Plus » (posé par l'app : la barre ne contient pas les cinq par défaut)
const COMPTES = [
  { uid: '3150000000', login: 'atelier_sneakers', attente: '212.0', dispo: '84.0' },   // le compte de la base v4
  { uid: '3150000011', login: 'boutique_runner', attente: '96.5', dispo: '41.2' },
  { uid: '3150000022', login: 'stock_baskets', attente: '58.0', dispo: '0.0' },
];

// ── Les photos : une basket dessinée, couleurs tirées de l'adresse (la même photo pour la même adresse) ──────────────────────
const COLORIS = [
  // [tige, bandes/détails, semelle]
  ['#2F6B47', '#F2F0EA', '#B98A5A'],   // vert, bandes blanches, semelle gomme
  ['#ECEAE4', '#1C1C1E', '#F4F2EC'],   // blanc cassé, détails noirs
  ['#22252B', '#ECECEC', '#ECECEC'],   // noir, bandes blanches
  ['#8C9BAA', '#E9E5DC', '#F1EEE6'],   // gris-bleu
  ['#B44A3A', '#F3F0E8', '#C79B6A'],   // rouge brique, semelle gomme
  ['#D8C7A6', '#6B5641', '#F2EDE2'],   // beige daim
  ['#3D4E7A', '#F2F0EA', '#F2F0EA'],   // marine
  ['#C9CBCF', '#5A5D63', '#2B2D31'],   // gris clair, semelle sombre
];
function vignette(graine) {
  let h = 0; for (const c of String(graine)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [tige, bande, sem] = COLORIS[h % COLORIS.length];
  const fond = 92 + (h % 18), fond2 = fond + 22;       // béton gris, comme ses photos posées au sol
  const sens = (h >> 3) % 2 ? '' : ' transform="translate(400 0) scale(-1 1)"';
  const dy = (h >> 5) % 30;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
<defs><radialGradient id="f" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="rgb(${fond2},${fond2},${fond2 + 2})"/><stop offset="1" stop-color="rgb(${fond},${fond},${fond + 3})"/></radialGradient>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
<rect width="400" height="400" fill="url(#f)"/>
<g${sens}><g transform="translate(0 ${dy})">
<ellipse cx="205" cy="283" rx="150" ry="14" fill="#000" opacity=".22"/>
<path d="M52 258 C52 238 66 228 88 224 L150 214 C178 196 196 168 214 150 C226 138 246 136 258 146 L286 168 C306 182 330 190 346 204 C360 216 360 238 352 252 L352 262 L52 262 Z" fill="${tige}"/>
<path d="M52 258 C52 238 66 228 88 224 L150 214 C178 196 196 168 214 150 C226 138 246 136 258 146 L286 168 C306 182 330 190 346 204 C360 216 360 238 352 252 L352 262 L52 262 Z" fill="url(#t)"/>
<path d="M52 250 C52 236 64 228 84 225 L132 218 C122 232 118 244 118 256 L52 258 Z" fill="${bande}" opacity=".9"/>
<g stroke="${bande}" stroke-width="10" stroke-linecap="round" opacity=".95"><path d="M196 238 L232 168"/><path d="M220 240 L254 176"/><path d="M244 242 L276 186"/></g>
<g stroke="${bande}" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M226 158 L250 172"/><path d="M214 172 L240 186"/><path d="M202 186 L228 200"/></g>
<path d="M300 176 C318 168 334 172 340 186 L346 204 C330 196 314 188 300 176 Z" fill="${bande}" opacity=".55"/>
<path d="M44 258 L360 258 C362 270 356 280 344 282 L62 282 C50 282 42 272 44 258 Z" fill="${sem}"/>
<path d="M46 266 L358 266" stroke="#000" stroke-opacity=".14" stroke-width="2"/>
</g></g></svg>`;
}

// ── La base : celle de la v4, avec SES réglages et trois comptes Vinted ───────────────────────────────────────────────────
function base() {
  const b = fabriquerDemo();
  const at = new Date(Date.now() - 3 * 86400000).toISOString();
  const frais = (ms) => new Date(Date.now() - ms).toISOString();
  // Le porte-monnaie de chaque compte, à la VRAIE forme (l'extension écrit `balance` / `pending_balance`, plus `main` / `escrow`).
  b.rows = b.rows.filter((r) => !/^harvest_\d+_billing$/.test(r.id));
  for (const c of COMPTES) {
    b.rows.push({ id: `harvest_${c.uid}_billing`, data: { capturedAt: frais(5 * 60000), payload: {
      balance: { amount: c.dispo, currency_code: 'EUR' }, pending_balance: { amount: c.attente, currency_code: 'EUR' }, has_payments_account: true, invoice_lines: [] } } });
  }
  // Les deux autres comptes : relié, profil, dressing (quelques annonces), lus il y a peu.
  const base0 = b.accounts[0];
  for (const c of COMPTES.slice(1)) {
    b.accounts.push({ ...base0, id: base0.id + b.accounts.length, vinted_user_id: c.uid, login: c.login });
    b.rows.push({ id: `harvest_${c.uid}_profile`, data: { capturedAt: frais(120000), payload: { user: { id: Number(c.uid), login: c.login, feedback_reputation: 1 } } } });
    const items = [];
    for (let i = 0; i < 24; i++) {
      const id = Number(c.uid.slice(-2)) * 1e6 + 8100000000 + i;
      items.push({ id, title: ['Nike Dunk Low', 'Adidas Gazelle', 'New Balance 530', 'Asics Gel-NYC'][i % 4] + ' taille ' + (38 + (i % 7)), brand_title: ['Nike', 'Adidas', 'New Balance', 'Asics'][i % 4], size_title: String(38 + (i % 7)),
        status: 'Très bon état', price: { amount: String(45 + (i * 7) % 60) + '.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: i % 5, view_count: 20 + i,
        photo: { url: `https://images1.vinted.net/t/${id}/f800/p.jpeg?s=demo` } });
    }
    b.rows.push({ id: `harvest_${c.uid}_listings`, data: { capturedAt: frais(90000), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } });
    b.rows.push({ id: `harvest_${c.uid}_enligne`, data: { capturedAt: frais(90000), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } });
  }
  // L'extension voit les trois comptes.
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  if (ext) for (const c of COMPTES) ext.data.vus.vinted[c.uid] = Date.now() - 120000;
  // 12 conversations non lues (la pastille de la tête).
  const inbox = b.rows.find((r) => r.id === `harvest_${COMPTES[0].uid}_inbox`);
  if (inbox) inbox.data.payload.conversations.forEach((cv, i) => { cv.unread = i < 12; });
  const m = b.main[0].data;
  m.vrm_onglets_barre = { v: 1, barre: [...BARRE], rev: 3, at: Date.parse(at) };
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay'], at };
  // Une vente Vinted encore en ligne sur Leboncoin : la liste que l'app publie (`vrm_retirer_partout`, src/retirerPartout.js),
  // une annonce Leboncoin inventée, le N° de la vente.
  m.vrm_retirer_partout = { v: 1, at: Date.now() - 60000, complet: true, items: [
    { site: 'leboncoin', id: '2890000001', num: '7', venduSur: 'Vinted', titre: 'Adidas Spezial vert', taille: '39,5', compte: 'lbc_demo', compteNom: 'Boutique',
      photo: 'https://images1.vinted.net/t/spezial_demo/f800/p.jpeg?s=demo', prixC: 6500 },
  ] };
  return b;
}

// Les préférences de CET appareil (son iPhone) : aucune aide d'installation, langue française.
const ls = (en = {}) => ({ vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }), ...en });

// L'iPhone : l'agent utilisateur d'un iPhone (Playwright « iPhone 13 »), échelle 2.
function contexte(W, pw = null) {
  if (W >= 600) return null;
  let ua = '';
  try { const p = pw || require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright')); ua = (p.devices && p.devices['iPhone 13'] && p.devices['iPhone 13'].userAgent) || ''; } catch (_) {}
  return ua ? { userAgent: ua, deviceScaleFactor: 2 } : { deviceScaleFactor: 2 };
}

// En une ligne : P = require('./design-passe.cjs') ; `api` = la fausse route /api du banc (B.apiVolume par défaut).
function ouvrir(P, nav, { W = 390, ls: lsEnPlus = {}, api = null, b = null } = {}) {
  const B = require('./_base-messages-stock.cjs');
  return P.ouvrir(nav, { W, sombre: true, dsf: 2, b: b || base(), url: '/manifest.webmanifest', api: api || B.apiVolume, ls: ls(lsEnPlus), vignette, contexte: contexte(W) });
}

module.exports = { base, ls, vignette, contexte, ouvrir, BARRE, COMPTES };
