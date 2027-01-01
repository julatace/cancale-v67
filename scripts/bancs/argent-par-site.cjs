// ═══════════════════════════════════════════════════════════════════════════
// BANC : ARGENT · VENTES ET BÉNÉFICE PAR SITE (10 déc. 2026, lot argent-benefice)
//        npm run build && node scripts/bancs/argent-par-site.cjs   (BANC_CAPTURE=dossier ; BANC_MODES=0,2 ; BANC_PORT)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (capture d'Argent, Année, iPhone sombre) : « le bénéfice ici, l'argent généré au total et par plateforme ».
// Base INVENTÉE (le dépôt est public), à 390 px (tactile) et 1512 px, clair ET sombre, par le VRAI chemin : l'écran Ventes
// lit les ventes servies et publie `vrm_benefice_jours` ; Argent la lit.
//   Vinted : deux comptes + un compte EXCLU (99 999,99 €, nulle part) + une vente ANNULÉE (nulle part), des prix d'achat
//   manquants ; eBay : deux commandes (SKU VRM-n, frais lus) ; Leboncoin : une vente finalisée sans prix d'achat ;
//   une vente Vinted à six chiffres (123 456 €) pour la largeur.
//   P1 « Par site » : Vinted, Leboncoin, eBay ; la somme des sites = « Ventes » (data-*) ; Leboncoin « bénéfice — ».
//   P2 la rangée d'un site aux prix manquants est la porte de la saisie (data-v2-porte="prix").
//   P3 la base de la liste est dite (« Ventes finalisées, au jour de la vente ») ; le héros reste « Reçu ».
//   P4 aucun montant écrit deux fois dans la vue (texte visible) ; jamais « encaissé ».
//   P5 rien ne bouge au chargement : la liste « Ventes · … » garde sa place quand « Par site » arrive.
//   P6 Année : les mêmes règles ; le bénéfice n'est plus redit sous le reçu.
//   P7 1512 : « Gagné » montre le mois et l'année côte à côte.
// (10 déc. après-midi) Argent v4 refait (bénéfice en tête, graphique, ce qui sort) : la MÊME vue au téléphone et à l'ordinateur.
//   Ce banc juge toujours « Par site » et ses règles ; la liste « Ventes · … · Bénéfice » n'existe plus (les ventes = le total du
//   graphique, le bénéfice = le héros) : les contrôles la lisent là. Le reste de la vue : scripts/bancs/argent-graphiques.cjs.
//   cas extrêmes (390 sombre) : aucun prix d'achat connu (« bénéfice — » partout, la porte) ; une seule plateforme (rien).
//   partout : aucun débordement horizontal, aucune erreur d'app, cibles ≥ 44 px.
// (11 déc., lot confiance-argent) P14 « Par compte » (à côté de « Par site », la même publication) : atelier_sneak puis
//   paris_kicks, compte_exclu nulle part ; la somme des comptes = la rangée Vinted (ventes ET bénéfice, au centime) ;
//   couverture par compte ; aucun compte ne redit la rangée de son site ; Mois et Année. P4 juge le reste de la vue.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4677;
const CAP = process.env.BANC_CAPTURE || '';
process.env.TZ = 'Europe/Paris';
const maintenant = new Date();
const ceMois = (j, h = 12) => new Date(maintenant.getFullYear(), maintenant.getMonth(), Math.min(j, maintenant.getDate()), h);
const avant = (m, j) => new Date(maintenant.getFullYear(), maintenant.getMonth() - m, j, 12);
// Les ventes « d'avant » restent dans l'année civile (le banc tourne en décembre ; en janvier, elles tombent en Année d'avant).
const dansAnnee = (d) => d.getFullYear() === maintenant.getFullYear();
const iso = (d) => d.toISOString();
const accounts = [
  { id: 1, vinted_user_id: '111', login: 'atelier_sneak', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
  { id: 2, vinted_user_id: '222', login: 'paris_kicks', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
  { id: 3, vinted_user_id: '333', login: 'compte_exclu', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
];
// [compte, tx, prix, date de vente, état]
const VENTES = [
  ['111', '81001', 120, ceMois(1), 'fin'],     // N°31, achat 45
  ['111', '81002', 85, ceMois(1, 15), 'fin'],  // sans prix d'achat
  ['222', '81003', 64, ceMois(2), 'fin'],      // N°33, achat 70 : vendue à perte
  ['222', '81004', 500, ceMois(2, 14), 'annulee'],
  ['333', '81005', 99999.99, ceMois(1, 16), 'fin'],   // compte EXCLU
  ...(dansAnnee(avant(2, 10)) ? [['111', '81006', 123456, avant(2, 10), 'fin']] : []),   // six chiffres, l'année seulement (N°36, achat 100 000)
];
const vente = (v) => ({ transaction_id: Number(v[1]), id: Number(v[1]), item_id: Number(v[1]) + 500000, title: 'Baskets inventées ' + v[1], price: { amount: String(v[2]), currency_code: 'EUR' },
  status: v[4] === 'annulee' ? 'Commande annulée' : 'Commande finalisée', date: iso(v[3]) });
const rows = [];
for (const a of accounts) {
  const uid = a.vinted_user_id;
  rows.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: iso(maintenant), payload: { my_orders: VENTES.filter((v) => v[0] === uid).map(vente) } } });
  rows.push({ id: `harvest_${uid}_listings`, data: { capturedAt: iso(new Date(maintenant.getTime() - 60000)), payload: { items: [] } } });
  rows.push({ id: `harvest_${uid}_orders_purchased`, data: { capturedAt: iso(maintenant), payload: { my_orders: [] } } });
}
for (const v of VENTES) rows.push({ id: `harvest_${v[0]}_txn_${v[1]}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: Number(v[1]), item_id: Number(v[1]) + 500000,
  status: v[4] === 'annulee' ? 310 : 450, status_title: v[4] === 'annulee' ? 'Commande annulée' : 'Commande finalisée', status_updated_at: iso(v[3]) } } } });
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
const EBAY = [[150, ceMois(3), '34'], [90, ceMois(3, 15), '35']].map(([du, d, n], i) => ({ orderId: `27-5000${i}-6000${i}`, creationDate: iso(d), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED',
  paymentSummary: { totalDueSeller: money(du) }, totalMarketplaceFee: money(Math.round(du * 13) / 100), pricingSummary: { priceSubtotal: money(du), total: money(du + 7.9), deliveryCost: money(7.9) }, lineItems: [{ title: 'Paire inventée eBay ' + n, sku: 'VRM-' + n, legacyItemId: '77' + n }] }));
// (1er janv. 2027) La date de publication de ses annonces vendues (`ebay_marques.depuis`) : sans elle, aucun N° donc aucun prix d'achat (règle voulue, App.jsx `numEbayLu`).
rows.push({ id: 'ebay_marques', data: { marques: {}, depuis: { 7734: iso(avant(4, 5)), 7735: iso(avant(4, 5)) } } });
rows.push({ id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'ma_boutique_ebay', principal: true, deconnecteLe: null }] } });
rows.push({ id: 'ebay_orders', data: { rev: 1, orders: EBAY, total: EBAY.length, complet: true, capturedAt: iso(new Date(maintenant.getTime() - 60000)) } });
rows.push({ id: 'lbc_ventes', data: { ventes: { L71: { txId: 'L71', itemId: '701', isSeller: true, title: 'Paire inventée Leboncoin', price: 4700, parcelColor: 'finished', dateVente: iso(ceMois(2, 16)) } }, capturedAt: iso(maintenant) } });
const FICHES = {
  '581001': { numero: '31', title: 'Baskets inventées 81001', buyPrice: '45' },
  '581003': { numero: '33', title: 'Baskets inventées 81003', buyPrice: '70' },
  '581006': { numero: '36', title: 'Baskets inventées 81006', buyPrice: '100000' },
  e34: { numero: '34', title: 'Paire inventée eBay 34', buyPrice: '60' },
  e35: { numero: '35', title: 'Paire inventée eBay 35', buyPrice: '30' },
};
function projette(row, select) {
  if (!select || select === '*') return row;
  const out = {};
  for (const part of select.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const alias = m[1] || m[2].split('->').pop().replace(/^>/, ''); const src = m[2];
    if (src === 'id' || src === 'updated_at') { out[alias] = row[src]; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (/^data(->|->>)/.test(src)) { const reste = src.replace(/^data(->>|->)/, ''); let v = row.data;
      for (const seg of reste.split(/->>|->/)) v = (v == null ? null : v[seg]); out[alias] = (v == null) ? null : (/->>[^>]*$/.test(src) && typeof v === 'object' ? JSON.stringify(v) : v); continue; }
    out[alias] = row[src];
  }
  return out;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
async function page(b, T, opts = {}) {
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, timezoneId: 'Europe/Paris', colorScheme: T.sombre ? 'dark' : 'light', deviceScaleFactor: T.isMobile ? 2 : 1 });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    }
    if (/select=owner/.test(u)) return j([{ owner: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: opts.main || {} }, S)]);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => projette(r, S)));
    const inn = /id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map((r) => projette(r, S))); }
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, S))); }
    return j([]);
  });
  // (28 déc., bancs v18) Depuis le 27 déc. (bd411fb6d6), Argent attend l'offre LUE (`mode=abonnement`) : la vraie forme, le propriétaire.
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r2.request().url()) ? '{"ok":true,"proprietaire":true,"acces":true}' : '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs };
}
const aller = async (pg, tab) => { await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); };
const MODES = [
  { nom: '390 sombre', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: true },
  { nom: '390 clair', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: false },
  { nom: '1512 sombre', vp: { width: 1512, height: 950 }, sombre: true },
  { nom: '1512 clair', vp: { width: 1512, height: 950 }, sombre: false },
];
const MAIN0 = { vinted_regime: 'micro', vinted_accounts_hidden: ['333'], vinted_annonce_numeros: FICHES, vrm_visite_vue: true };
// Ce que la vue montre : les rangées « Par site », la liste, les montants visibles.
const lireVue = (pg, racine) => pg.evaluate((racine) => {
  const R = document.querySelector(racine); if (!R) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const sites = [...R.querySelectorAll('[data-arg-site]')].filter(vis).map((e) => ({ site: e.getAttribute('data-arg-site'), ca: e.getAttribute('data-arg-site-ca'), net: e.getAttribute('data-arg-site-net'), sur: e.getAttribute('data-arg-site-sur'),
    porte: e.getAttribute('data-v2-porte') === 'prix', bouton: e.tagName === 'BUTTON', h: Math.round(e.getBoundingClientRect().height), texte: e.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n/g, ' | ') }));
  const rep = R.querySelector('[data-arg-repartition]');
  // (28 déc., v18 « Chiffres ») le total des ventes s'écrit dans le carré Vendu (plus de total écrit sous un graphique).
  const ventes = R.querySelector('[data-arg-graphe-ecrit]') || document.querySelector('[data-q4-cle="vendu"] .q4-n');
  const venduC = (document.querySelector('[data-q4-cle="vendu"]') || { getAttribute: () => null }).getAttribute('data-q4-c');
  // Les montants VISIBLES (hors « Pourquoi ? » replié, hors barres), pour P4.
  // Le héros (« Reçu », daté au VERSEMENT) est une autre notion que « Ventes » (datées à la VENTE) : il peut tomber sur le même
  // nombre quand tout est versé (c'est le cas de ce jeu à l'année) ; les montants comparés sont ceux de la liste et des sites.
  const textes = []; const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const p = n.parentElement; if (!p || !vis(p) || p.closest('details:not([open]) > :not(summary)') || p.closest('[aria-hidden="true"]') || p.closest('.n-v4a-par-compte') || p.closest('[data-arg-panneau]') || p.closest('.n-v4a-sr') || p.closest('.n-v4-touche-val')) continue; textes.push(n.textContent); }
  const tout = textes.join(' ').replace(/[\u00a0\u202f]/g, ' ');
  const montants = (tout.match(/−?\d{1,3}(?: \d{3})*(?:,\d{2})? €/g) || []).map((x) => x.replace(/^−/, ''));
  const comptes = [...R.querySelectorAll('[data-arg-compte]')].filter(vis).map((e) => ({ cle: e.getAttribute('data-arg-compte'), ca: e.getAttribute('data-arg-compte-ca'), net: e.getAttribute('data-arg-compte-net'), sur: e.getAttribute('data-arg-compte-sur'),
    h: Math.round(e.getBoundingClientRect().height), coupe: [...e.querySelectorAll('b')].some((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > e.getBoundingClientRect().right + 1), texte: e.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n/g, ' | ') }));
  return { sites, comptes, venduC, ventes: ventes ? ventes.innerText.replace(/[\u00a0\u202f]/g, ' ') : null, base: !!R.querySelector('[data-arg-base="vente"]'), baseTexte: (R.querySelector('[data-arg-base="vente"]') || {}).textContent || '',
    heros: (R.querySelector('[data-arg-panneau="recu"], [data-arg-panneau="annee"]') || { innerText: '' }).innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n/g, ' | '),
    // (14 déc., chiffres-coherents) Reçu = vendu : la rangée « Reçu » est FONDUE dans le total du graphique (un nombre écrit une fois) ;
    // la marque cachée dit l'égalité, le total du graphique est le chiffre.
    recuFondu: !!R.querySelector('[data-arg-recu-fondu][data-arg-recu-egal-vendu="1"]'),
    montants, tout, parSite: (R.querySelector('[data-arg-par-site]') || { getAttribute: () => null }).getAttribute('data-arg-par-site'),
    repTop: rep ? Math.round(rep.getBoundingClientRect().top + window.scrollY) : null };
}, racine);
// La rangée Bénéfice : le montant en ligne principale, « N prix manquants » et « avant tes dépenses » chacun sur SA ligne.
const lireBenef = (pg, racine) => pg.evaluate((racine) => {
  const r = document.querySelector(racine + ' [data-arg-heros]');
  if (!r) return null;
  const gros = r.querySelector('[data-v4-gros]'); const prix = r.querySelector('[data-arg-couverture]'); const bouton = r.querySelector('button.n-v4a-manque[data-v2-porte="prix"]');
  const av = document.querySelector(racine + ' [data-arg-sortie="depenses"][data-v2-avant-depenses]');
  return { texte: r.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n/g, ' | '), principal: gros ? gros.textContent.replace(/[\u00a0\u202f]/g, ' ') : '', prix: prix ? prix.getAttribute('data-arg-couverture') : null, av: av ? av.innerText : null,
    prixSousLigne: !!(prix && gros && (prix.querySelector('.n-v4a-manque-pil') || prix).getBoundingClientRect().top > gros.getBoundingClientRect().bottom - 2), bouton: !!bouton, h: Math.round(r.getBoundingClientRect().height),
    dedans: (() => { const q = r.getBoundingClientRect(); const c = ((prix && prix.querySelector('.n-v4a-manque-pil')) || prix || r).getBoundingClientRect(); return c.top >= q.top - 1 && c.bottom <= q.bottom + 1; })() };
}, racine);
// (10 déc., décision de Julien) Plus de « ≥ » : ce que la vue écrit, et les lignes de couverture qui le remplacent.
const lireGe = (pg, racine) => pg.evaluate((racine) => {
  const R = document.querySelector(racine); if (!R) return null;
  const vis = (e) => !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const heros = R.querySelector('[data-arg-panneau="recu"]');
  const achats = [...R.querySelectorAll('[data-arg-repartition] .n-v4-r')].find((x) => /^Achats/.test(x.innerText));
  const parts = R.querySelector('[data-arg-par-site-parts]');
  return { ge: /≥/.test(R.innerText), auMoins: /au moins/i.test(R.innerText),
    herosPartiel: !!(heros && heros.getAttribute('data-arg-partiel') === '1'), herosCouv: heros && heros.querySelector('[data-arg-couverture]') ? heros.querySelector('[data-arg-couverture]').textContent : null,
    achatsCouv: achats ? achats.getAttribute('data-arg-couverture') : null, achatsPorte: !!(achats && achats.tagName === 'BUTTON'),
    segs: parts && vis(parts) ? [...parts.querySelectorAll('.n-v4a-ps-seg')].map((x) => Math.round(x.getBoundingClientRect().width)) : [],
    marges: [...R.querySelectorAll('[data-arg-site]')].map((x) => x.getAttribute('data-arg-site') + ':' + x.getAttribute('data-arg-site-marge') + ':' + Math.round(((x.querySelector('.n-v4a-ps-marge > i') || { getBoundingClientRect: () => ({ width: 0 }) }).getBoundingClientRect().width))) };
}, racine);
const sommeOk = (V) => V && V.sites.length && V.sites.every((s) => s.ca !== '');
// « 0 € » (frais nuls, rien en attente) n'est pas un nombre redit (10 déc. après-midi : ce qui sort et à venir sont des lignes).
const doublons = (L) => { const vus = new Map(); for (const x of L) if (x !== '0 €') vus.set(x, (vus.get(x) || 0) + 1); return [...vus].filter(([, n]) => n > 1).map(([x]) => x); };

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seuls = String(process.env.BANC_MODES || '').split(',').filter(Boolean).map(Number);
    for (const [iT, T] of MODES.entries()) {
      if (seuls.length && !seuls.includes(iT)) continue;
      console.log(`\n══ ${T.nom}${T.hasTouch ? ' (tactile)' : ''}`);
      const nomCap = T.nom.replace(' ', '-');
      try {
        const { ctx, pg, errs } = await page(b, T, { main: { ...MAIN0, vinted_dark: !!T.sombre } });
        // L'écran Ventes publie (le vrai chemin), puis Argent.
        await aller(pg, 'cat_ventes');
        await pg.waitForFunction(() => { try { const p = JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); return p && Number(p.v) >= 3 && Object.keys(p.jours || {}).length > 0; } catch (_) { return false; } }, null, { timeout: 60000 }).catch(() => {});
        const pub = await pg.evaluate(() => { try { const p = JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); return p ? { v: p.v, jours: Object.fromEntries(Object.entries(p.jours).map(([k, t]) => [k, t.length])), comptes: p.comptes ? Object.fromEntries(Object.entries(p.comptes).map(([m, o]) => [m, Object.keys(o)])) : null } : null; } catch (_) { return null; } });
        console.log('   publication', JSON.stringify(pub));
        // (28 déc.) v4 depuis le 14 déc. (6fa35fb1ff : + `versees`, au jour du versement) : la même règle, la version courante.
        dit(!!pub && Number(pub.v) === 4, 'la publication de Ventes passe en v: 4', JSON.stringify(pub));
        const tel = T.vp.width < 760;
        // P5 : la place de la liste, mesurée à chaque image pendant le chargement d'Argent.
        await pg.addInitScript(() => {});
        await aller(pg, 'compta');
        const racine = '[data-arg-v4]';   // (10 déc. après-midi) la même vue v4 au téléphone et à l'ordinateur
        {
          const tops = [];
          const fin = Date.now() + 20000;
          while (Date.now() < fin) {
            const t = await pg.evaluate(() => { const r = document.querySelector('[data-arg-v4] [data-arg-sorties]'); const s = document.querySelector('[data-arg-v4] [data-arg-par-site]');
              const y = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top + window.scrollY) : null; };
              const haut = document.querySelector('[data-arg-v4]');
              return { rep: r && haut ? Math.round(r.getBoundingClientRect().top - haut.getBoundingClientRect().top) : null, site: s ? s.getAttribute('data-arg-par-site') : null,
                trace: [y('[data-arg-v4]'), y('[data-arg-v4] [data-arg-pilules]'), y('[data-arg-v4] [data-arg-panneau]'), y('[data-arg-v4] .n-v4-barres'), y('[data-arg-base]'), document.querySelector('[data-arg-v4] [data-v4-gros]') ? document.querySelector('[data-arg-v4] [data-v4-gros]').textContent : ''].join('/') }; });
            if (process.env.BANC_TRACE) console.log('   trace', t.rep, t.trace);
            if (t.rep != null) tops.push(t.rep);
            if (t.site && /^\d+$/.test(t.site)) { await pg.waitForTimeout(600); const t2 = await pg.evaluate(() => { const r = document.querySelector('[data-arg-v4] [data-arg-sorties]'); const y = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top + window.scrollY) : null; };
              const haut = document.querySelector('[data-arg-v4]');
              return { rep: r && haut ? Math.round(r.getBoundingClientRect().top - haut.getBoundingClientRect().top) : null, trace: [y('[data-arg-v4]'), y('[data-arg-v4] [data-arg-pilules]'), y('[data-arg-v4] [data-arg-panneau]'), y('[data-arg-v4] .n-v4-barres'), y('[data-arg-base]'), (document.querySelector('main') || document.body).innerText.slice(0, 200).replace(/\n/g, ' | ')].join('/') }; });
            if (process.env.BANC_TRACE) console.log('   trace2', t2.rep, t2.trace); tops.push(t2.rep); break; }
            await pg.waitForTimeout(50);
          }
          const uniques = [...new Set(tops)];
          // (mesuré dans la vue d'Argent : la ligne « Vérification de tes données » de la coque, AU-DESSUS de la vue, n'est pas de ce lot)
          dit(tops.length > 1 && uniques.length === 1, 'P5 · dans la vue, « Ce qui sort » ne bouge pas au chargement (ni quand « Par site » arrive)', `${uniques.join(',')} sur ${tops.length} images`);
          // ── MOIS ──
          // (10 déc. après-midi) le voile de révélation de la coque (visibility: hidden quelques centaines de ms) : lire une fois VU.
          await pg.waitForFunction(() => { const e = document.querySelector('[data-arg-v4] [data-arg-site]'); return e && getComputedStyle(e).visibility === 'visible'; }, null, { timeout: 10000 }).catch(() => {});
          const V = await lireVue(pg, racine);
          console.log('   mois', JSON.stringify({ ...V, tout: undefined }));
          const s = Object.fromEntries((V ? V.sites : []).map((x) => [x.site, x]));
          dit(V && V.sites.map((x) => x.site).join(',') === 'Vinted,Leboncoin,eBay', 'P1 · Mois : Vinted, Leboncoin, eBay (compte exclu et annulée nulle part)', V && V.sites.map((x) => x.site).join(','));
          dit(s.Vinted && s.Vinted.ca === '26900' && s.Vinted.sur === '2/3', 'P1 · Vinted : 269 € (120 + 85 + 64), 2 sur 3 au prix connu', s.Vinted && `${s.Vinted.ca} ${s.Vinted.sur}`);
          dit(s.eBay && s.eBay.ca === '20880' && s.eBay.sur === '2/2' && !s.eBay.bouton, 'P1 · eBay : 208,80 € reçus (frais retirés, port hors), complet, pas une porte', s.eBay && `${s.eBay.ca} ${s.eBay.sur}`);
          dit(s.Leboncoin && s.Leboncoin.ca === '4700' && s.Leboncoin.net === '' && /bénéfice —/.test(s.Leboncoin.texte), 'P1 · Leboncoin : 47 €, « bénéfice — » (aucun prix d’achat, jamais 0)', s.Leboncoin && s.Leboncoin.texte);
          const somme = (V ? V.sites : []).reduce((t, x) => t + Number(x.ca), 0);
          const ventesTxt = V && V.ventes ? V.ventes.replace(/\s+/g, ' ') : '';
          dit(sommeOk(V) && somme === 52480 && V.venduC === '52480' && /524,80 €|525 €/.test(ventesTxt), 'P1 · la somme des sites = le carré Vendu, écrit ET data-* (524,80 €)', `${somme} · ${ventesTxt}`);
          dit(s.Vinted && s.Vinted.porte && s.Vinted.bouton && s.Leboncoin.porte, 'P2 · un site aux prix manquants est la porte de la saisie', s.Vinted && `${s.Vinted.porte} ${s.Leboncoin && s.Leboncoin.porte}`);
          // P3 (28 déc., les quatre carrés « sans phrase ») : la base de chaque nombre est dite dans SA feuille — Vendu « au jour de la
          // vente », Reçu « au jour où l'argent arrive » (finalisées) ; deux carrés, deux notions, jamais mêlées.
          const base = async (cle) => { await pg.locator(`[data-q4-cle="${cle}"]`).first().click().catch(() => {}); await pg.waitForSelector(`[data-q4-liste="${cle}"] .q4-dit`, { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(300);
            const t = await pg.evaluate((cle) => ((document.querySelector(`[data-q4-liste="${cle}"] .q4-dit`) || {}).textContent || ''), cle); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); return t; };
          const bV = await base('vendu'), bR = await base('recu');
          dit(/jour de la vente/.test(bV) && /finalisées/.test(bR) && /argent arrive/.test(bR), 'P3 · la base est dite : Vendu « au jour de la vente », Reçu « ventes finalisées, au jour où l’argent arrive »', `${bV} / ${bR}`);
          const dbl = V ? doublons(V.montants) : ['?'];
          dit(V && dbl.length === 0, 'P4 · Mois : aucun montant écrit deux fois', dbl.join(', ') + ' · ' + (V ? V.montants.join(' ; ') : ''));
          dit(V && !/encaiss/i.test(V.tout), 'P4 · jamais « encaissé »');
          dit(V && V.sites.every((x) => x.h >= 44), 'cibles ≥ 44 px (rangées des sites)', V && V.sites.map((x) => x.h).join(','));
          // P14 · Par compte (Mois)
          {
            const C = V ? V.comptes : [];
            dit(C.map((x) => x.cle).join(',') === 'Vinted|atelier_sneak,Vinted|paris_kicks', 'P14 · Mois · Par compte : atelier_sneak puis paris_kicks, compte_exclu nulle part', C.map((x) => x.cle).join(','));
            const sCa = C.reduce((t, x) => t + Number(x.ca), 0), sNet = C.reduce((t, x) => t + Number(x.net || 0), 0);
            dit(s.Vinted && sCa === Number(s.Vinted.ca) && C.every((x) => x.net !== '') && sNet === Number(s.Vinted.net), 'P14 · Mois : la somme des comptes = la rangée Vinted (ventes et bénéfice, au centime)', `${sCa}/${s.Vinted && s.Vinted.ca} · ${sNet}/${s.Vinted && s.Vinted.net}`);
            const sur = C.reduce((t, x) => { const [k, n] = String(x.sur).split('/').map(Number); return [t[0] + k, t[1] + n]; }, [0, 0]).join('/');
            dit(s.Vinted && sur === s.Vinted.sur, 'P14 · Mois : la couverture des comptes = celle de Vinted (prix connus k/n)', `${sur} / ${s.Vinted && s.Vinted.sur}`);
            dit(C.every((x) => !s.Vinted || x.ca !== s.Vinted.ca) && C.every((x) => !x.coupe) && C.every((x) => x.h >= 44), 'P14 · Mois : aucun compte ne redit la rangée de son site, aucun montant coupé, cibles ≥ 44 px', C.map((x) => x.texte).join(' ; '));
            dit(!/99 ?999|compte_exclu/.test(V ? V.tout + C.map((x) => x.texte).join(' ') : ''), 'P14 · le compte exclu (99 999,99 €) n’apparaît nulle part');
            if (CAP) { await pg.locator('[data-arg-par-compte-liste]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(CAP, `argent-par-compte-mois-${nomCap}.png`), fullPage: false }).catch(() => {}); }
          }
          const BM = await lireBenef(pg, racine);
          console.log('   bénéfice mois', JSON.stringify(BM));
          dit(BM && BM.bouton && BM.prix === '2 prix manquants' && BM.prixSousLigne && BM.dedans && !/≥|au moins/.test(BM.texte), 'P8 · Mois · Bénéfice : le montant, puis « 2 prix manquants » sur sa ligne (jamais « ≥ » : pas un plancher), la rangée est la porte, rien ne déborde de la rangée', BM && `${BM.texte} · h ${BM.h} · dedans ${BM.dedans}`);
          const GM = await lireGe(pg, racine);
          console.log('   sans ≥ mois', JSON.stringify(GM));
          dit(GM && !GM.ge && GM.achatsCouv === 'prix connu 4/6' && GM.achatsPorte, 'P12 · Mois : aucun « ≥ » ; Achats partiels disent « prix connu 4/6 » dessous et ouvrent la saisie', JSON.stringify(GM && { ge: GM.ge, achats: GM.achatsCouv }));
          dit(GM && GM.segs.length === 3 && GM.segs.every((w) => w >= 4) && GM.segs[0] > GM.segs[2] && GM.segs[2] > GM.segs[1], 'P13 · Mois : la barre empilée montre la part de chaque site (Vinted 269 > eBay 208,80 > Leboncoin 47)', GM && GM.segs.join(','));
          dit(GM && GM.marges.some((m) => /^eBay:44\.5:[1-9]/.test(m)) && GM.marges.some((m) => /^Leboncoin::0$/.test(m)), 'P13 · le trait de marge : eBay 44,5 % rempli, Leboncoin « — » vide', GM && GM.marges.join(' '));
          const pq = await pg.evaluate(() => (document.querySelector('[data-arg-v4] [data-arg-par-site-pourquoi]') || {}).textContent || '');
          dit(/Leboncoin : bénéfice — \(aucun prix d’achat connu/.test(pq), 'P9 · « Pourquoi ? » dit pourquoi Leboncoin est à « — »', pq.slice(-140));
          if (CAP) {
            await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll("*")) if (e.scrollTop > 0) e.scrollTop = 0; }); await pg.waitForTimeout(400);
            await pg.screenshot({ path: path.join(CAP, `argent-haut-mois-${nomCap}.png`), fullPage: false }).catch(() => {});
          }
          if (CAP) {
            await pg.locator('[data-arg-par-site-liste]').first().scrollIntoViewIfNeeded().catch(() => {});
            await pg.screenshot({ path: path.join(CAP, `argent-mois-${nomCap}.png`), fullPage: false }).catch(() => {});
            await pg.locator(racine).screenshot({ path: path.join(CAP, `argent-mois-entier-${nomCap}.png`) }).catch(() => {});
          }
          // ── ANNÉE ──
          await pg.locator('[data-arg-pilules] [data-section="annee"]').first().click().catch(() => {});
          await pg.waitForSelector('[data-arg-v4-vue="annee"] [data-arg-par-site]', { timeout: 15000 }).catch(() => {});
          await pg.waitForTimeout(500);
          const A = await lireVue(pg, '[data-arg-v4-vue="annee"]');
          console.log('   année', JSON.stringify({ ...A, tout: undefined }));
          const sa = Object.fromEntries((A ? A.sites : []).map((x) => [x.site, x]));
          const six = dansAnnee(avant(2, 10));
          dit(sa.Vinted && sa.Vinted.ca === (six ? '12372500' : '26900'), 'P6 · Année · Vinted : avec la vente à six chiffres (123 725 €)', sa.Vinted && sa.Vinted.texte);
          dit(A && !/bénéfice/i.test(A.heros), 'P6 · Année : le bénéfice n’est plus redit sous le reçu', A && A.heros);
          const dblA = A ? doublons(A.montants) : ['?'];
          dit(A && dblA.length === 0, 'P4 · Année : aucun montant écrit deux fois', dblA.join(', ') + ' · ' + (A ? A.montants.join(' ; ') : ''));
          // P14 · Par compte (Année)
          {
            const C = A ? A.comptes : [];
            const sCa = C.reduce((t, x) => t + Number(x.ca), 0), sNet = C.reduce((t, x) => t + Number(x.net || 0), 0);
            dit(C.length === 2 && sa.Vinted && sCa === Number(sa.Vinted.ca) && sNet === Number(sa.Vinted.net || 0), 'P14 · Année : deux comptes, leur somme = la rangée Vinted (ventes et bénéfice)', `${C.map((x) => x.texte).join(' ; ')} · ${sCa}/${sa.Vinted && sa.Vinted.ca} · ${sNet}/${sa.Vinted && sa.Vinted.net}`);
            dit(C.every((x) => !x.coupe), 'P14 · Année : montants des comptes pas coupés (six chiffres compris)', C.map((x) => x.texte).join(' ; '));
            if (CAP) { await pg.locator('[data-arg-v4-vue="annee"] [data-arg-par-compte-liste]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(CAP, `argent-par-compte-annee-${nomCap}.png`), fullPage: false }).catch(() => {}); }
          }
          const BA = await lireBenef(pg, '[data-arg-v4-vue="annee"]');
          console.log('   bénéfice année', JSON.stringify(BA));
          dit(BA && BA.bouton && /^\d+ prix manquants?$/.test(BA.prix || '') && BA.prixSousLigne && BA.dedans && !/≥|au moins/.test(BA.texte), 'P8 · Année · Bénéfice : la même rangée qu’au Mois (montant, « N prix manquants » sur sa ligne, porte)', BA && BA.texte);
          dit(BM && BA && !!BM.av === !!BA.av && !!BA.av, 'P10 · aucune dépense notée : « Dépenses — » dit au Mois ET à l’Année', `${BM && BM.av} / ${BA && BA.av}`);
          const GA = await lireGe(pg, '[data-arg-v4-vue="annee"]');
          console.log('   sans ≥ année', JSON.stringify(GA));
          dit(GA && !GA.ge && (!GA.herosPartiel || !!GA.herosCouv) && GA.achatsCouv && /^prix connu \d+\/\d+$/.test(GA.achatsCouv), 'P12 · Année : aucun « ≥ » ; un reçu partiel dit sa couverture sous le grand chiffre, Achats aussi', JSON.stringify(GA && { ge: GA.ge, partiel: GA.herosPartiel, couv: GA.herosCouv, achats: GA.achatsCouv }));
          const coupe = await pg.evaluate(() => [...document.querySelectorAll('[data-arg-v4-vue="annee"] [data-arg-site] b, [data-arg-v4-vue="annee"] [data-arg-site] small')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
          dit(coupe.length === 0, 'les montants des sites ne sont pas coupés (six chiffres compris)', coupe.join(' | '));
          if (CAP) {
            await pg.locator('[data-arg-v4-vue="annee"] [data-arg-par-site-liste]').first().scrollIntoViewIfNeeded().catch(() => {});
            await pg.screenshot({ path: path.join(CAP, `argent-annee-${nomCap}.png`), fullPage: false }).catch(() => {});
            await pg.locator('[data-arg-v4-vue="annee"]').screenshot({ path: path.join(CAP, `argent-annee-entier-${nomCap}.png`) }).catch(() => {});
            await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll("*")) if (e.scrollTop > 0) e.scrollTop = 0; }); await pg.waitForTimeout(400);
            await pg.screenshot({ path: path.join(CAP, `argent-haut-annee-${nomCap}.png`), fullPage: false }).catch(() => {});
          }
          // P11 : toucher la rangée Bénéfice (« N prix manquants ») ouvre la saisie des prix d'achat (la vraie : Annonces + la feuille).
          const etat = () => pg.evaluate(() => ({ argent: !!document.querySelector('[data-arg-v4-vue="annee"]:not([hidden])') && !!document.querySelector('[data-arg-v4-vue="annee"]').getClientRects().length,
            saisie: !!document.querySelector('[data-fillbuy-feuille], [data-cout-serie], [data-saisie-serie], [data-prix-achat-serie]'), ecran: (document.querySelector('[data-v2-ecran]') || { getAttribute: () => '' }).getAttribute('data-v2-ecran') }));
          const e0 = await etat();
          const porteB = pg.locator('[data-arg-v4-vue="annee"] .n-v4a-manque[data-v2-porte="prix"]').first();
          if (await porteB.count()) { await porteB.scrollIntoViewIfNeeded().catch(() => {}); await porteB.click().catch(() => {}); }
          await pg.waitForFunction(() => !!document.querySelector('[data-fillbuy-feuille], [data-cout-serie], [data-saisie-serie], [data-prix-achat-serie]'), null, { timeout: 8000 }).catch(() => {});
          const e1 = await etat();
          dit(e0.argent && !e0.saisie && e1.saisie, 'P11 · toucher « N prix manquants » (Année) ouvre la saisie des prix d’achat', JSON.stringify({ e0, e1 }));
        }
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, 'aucun débordement horizontal', `${deb}px`);
        dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, T.nom, String(e.message || e).slice(0, 200)); }
    }
    // ── LES CAS EXTRÊMES (390 sombre) : aucun prix d'achat connu ; une seule plateforme ──
    const casExtreme = async (nom, main, regler) => {
      if (seuls.length && !seuls.includes(4)) return;
      console.log(`\n══ cas : ${nom}`);
      const garde = rows.map((r) => ({ ...r, data: r.data })); regler();
      const T = MODES[0];
      try {
        const { ctx, pg, errs } = await page(b, T, { main: { ...main, vinted_dark: true } });
        await aller(pg, 'cat_ventes');
        await pg.waitForFunction(() => { try { const p = JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); return p && Number(p.v) >= 3 && Object.keys(p.jours || {}).length > 0; } catch (_) { return false; } }, null, { timeout: 60000 }).catch(() => {});
        await aller(pg, 'compta');
        await pg.waitForSelector('[data-arg-v4] [data-arg-par-site]', { state: 'attached', timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const V = await lireVue(pg, '[data-arg-v4]');
        const benef = await pg.evaluate(() => { const r = document.querySelector('[data-arg-v4] [data-arg-heros]'); return r ? r.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n/g, ' | ') : null; });
        console.log('   vue', JSON.stringify({ sites: V && V.sites.map((x) => x.texte), parSite: V && V.parSite, benef, montants: V && V.montants }));
        if (nom === 'sans prix') {
          dit(V && V.sites.length >= 2 && V.sites.every((x) => x.net === '' && /bénéfice —/.test(x.texte) && x.porte), 'aucun prix connu : chaque site « bénéfice — », porte de la saisie (jamais 0 €)', V && V.sites.map((x) => x.texte).join(' ; '));
          // (28 déc., bancs v18) Depuis la refonte du 27 déc. (e528cd2702, v4-argent.css), à l'ordinateur le « — » du bénéfice inconnu cède la place
          // à la porte pleine largeur « N prix manquants › » : aucun nombre écrit (ni 0 €), la raison et le geste dits. Au téléphone, le « — ».
          const porteSeule = await pg.evaluate(() => { const h = document.querySelector('[data-arg-v4] [data-arg-heros][data-arg-heros-inconnu]'); const p = h && h.querySelector('.n-v4a-manque'); return !!(p && p.getBoundingClientRect().width > 0 && !(h.querySelector('[data-arg-heros-cents]') || {}).textContent); });
          dit(!!benef && (/—/.test(benef) || porteSeule) && /prix manquants/.test(benef) && !/\b0 €/.test(benef) && !/\d,\d\d €/.test(benef.split('|').slice(0, 3).join('|')), 'aucun prix connu : le bénéfice en tête dit « — » (ou, à l’ordinateur, sa seule porte) et « N prix manquants », aucun montant', benef);
          dit(V && !/≥ 0 €/.test(V.tout) && /Achats —/.test(V.tout.replace(/\s+/g, ' ')), 'aucun prix connu : Achats « — », jamais « ≥ 0 € » (au moins 0 ne se dit jamais)', V && (V.tout.match(/Achats[^€—]*[€—]/) || [''])[0]);
        } else {
          dit(V && V.parSite === 'un' && V.sites.length === 0, 'une seule plateforme : pas de « Par site » (ses chiffres seraient ceux de Ventes et Bénéfice)', V && V.parSite);
        }
        const dbl = V ? doublons(V.montants) : ['?'];
        dit(V && dbl.length === 0, 'aucun montant écrit deux fois', dbl.join(', '));
        dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
        if (CAP) await pg.locator('[data-arg-v4]').screenshot({ path: path.join(CAP, `argent-cas-${nom.replace(/ /g, '-')}-390-sombre.png`) }).catch(() => {});
        await ctx.close();
      } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); }
      rows.splice(0, rows.length, ...garde);
    };
    await casExtreme('sans prix', { ...MAIN0, vinted_annonce_numeros: {} }, () => {});
    await casExtreme('un site', MAIN0, () => { for (const r of rows) { if (r.id === 'ebay_orders') r.data = { ...r.data, orders: [], total: 0 }; if (r.id === 'lbc_ventes') r.data = { ventes: {} }; } });
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ argent-par-site : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ argent-par-site : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
