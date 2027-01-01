// ═══════════════════════════════════════════════════════════════════════════
// BASE INVENTÉE « QUATRE SITES » (17 déc., objectif-mois-17dec et recap-pdf-17dec)
// ═══════════════════════════════════════════════════════════════════════════
// Le dépôt est PUBLIC : aucun pseudo, montant ou article réel. Des DONNÉES (ventes, transactions, commandes) que l'app lit et
// calcule par ses propres règles — les bancs comparent ce que l'app écrit à l'écran, dans l'anneau et dans le PDF.
//   Vinted : deux comptes (111, 222) + un compte EXCLU (333, 9 999,99 € qui ne doit entrer dans AUCUN total) + une vente ANNULÉE ;
//   eBay : deux commandes (frais lus) ; Leboncoin : une vente finalisée ; Vestiaire : une vente au montant sûr.
//   `partiel` : + une vente Vinted au prix ILLISIBLE (comptée nulle part, nommée : le total devient partiel).
//   `vide` : aucune vente nulle part (les quatre sites lus) — « 0 », jamais « — ».
// Les ventes du mois sont posées du 1er à aujourd'hui (jamais dans le futur) ; deux ventes du mois d'avant pour le trimestre/l'année.
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { metaVersData } = require('./_meta.cjs');

process.env.TZ = 'Europe/Paris';
const maintenant = new Date();
const ceMois = (j, h = 12) => { const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), Math.min(j, maintenant.getDate()), h); return d > maintenant ? new Date(Math.max(new Date(maintenant.getFullYear(), maintenant.getMonth(), 1).getTime(), maintenant.getTime() - 3600000)) : d; };
const avant = (m, j, h = 12) => new Date(maintenant.getFullYear(), maintenant.getMonth() - m, j, h);
const iso = (d) => new Date(d).toISOString();
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7';   // un vendeur inventé (le même que scripts/bancs/design-passe.cjs)
const SESSION = { access_token: 'jeton-banc', refresh_token: 'r', totp: [], user: { id: UID, email: 'vendeur.exemple@exemple.test', totp: [], user_metadata: { full_name: 'Camille Exemple' } } };
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
const accounts = [
  { id: 1, vinted_user_id: '111', login: 'atelier_sneak', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
  { id: 2, vinted_user_id: '222', login: 'paris_kicks', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
  { id: 3, vinted_user_id: '333', login: 'compte_exclu', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
];
// [compte, tx, prix, date de vente, état, date de versement]
function ventesVinted(cas) {
  if (cas === 'vide') return [];
  const L = [
    ['111', '81001', 120, ceMois(1, 10), 'fin', ceMois(2, 9)],
    ['111', '81002', 85, ceMois(1, 15), 'fin', ceMois(3, 9)],
    ['222', '81003', 64, ceMois(2, 11), 'fin', null],          // finalisée, versement pas encore lu : « à dater »
    ['222', '81004', 500, ceMois(2, 14), 'annulee', null],     // annulée : nulle part
    ['333', '81005', 9999.99, ceMois(1, 16), 'fin', ceMois(2, 10)],   // compte EXCLU : nulle part
    ['111', '81006', 47.5, avant(1, 12), 'fin', avant(1, 20)],  // le mois d'avant
  ];
  if (cas === 'partiel') L.push(['222', '81007', null, ceMois(1, 17), 'fin', null]);   // prix illisible
  return L;
}
const venteV = (v) => ({ transaction_id: Number(v[1]), id: Number(v[1]), item_id: Number(v[1]) + 500000, title: 'Baskets inventées ' + v[1],
  price: { amount: v[2] == null ? '' : String(v[2]), currency_code: 'EUR' }, status: v[4] === 'annulee' ? 'Commande annulée' : 'Commande finalisée', date: iso(v[3]) });

function lignes(cas = 'complet') {
  const V = ventesVinted(cas);
  const rows = [];
  for (const a of accounts) {
    const uid = a.vinted_user_id;
    rows.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: iso(maintenant), payload: { my_orders: V.filter((v) => v[0] === uid).map(venteV) } } });
    rows.push({ id: `harvest_${uid}_listings`, data: { capturedAt: iso(new Date(maintenant.getTime() - 60000)), payload: { items: [] } } });
    rows.push({ id: `harvest_${uid}_orders_purchased`, data: { capturedAt: iso(maintenant), payload: { my_orders: [] } } });
  }
  for (const v of V) rows.push({ id: `harvest_${v[0]}_txn_${v[1]}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: Number(v[1]), item_id: Number(v[1]) + 500000,
    status: v[4] === 'annulee' ? 310 : v[5] ? 450 : 400, status_title: v[4] === 'annulee' ? 'Commande annulée' : v[5] ? 'Commande finalisée' : 'Colis livré', status_updated_at: iso(v[5] || v[3]) } } } });
  const EBAY = cas === 'vide' ? [] : [[150, ceMois(3, 9), '34'], [90, avant(1, 18), '35']].map(([du, d, n], i) => ({ orderId: `27-5000${i}-6000${i}`, creationDate: iso(d), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED',
    paymentSummary: { totalDueSeller: money(du) }, totalMarketplaceFee: money(Math.round(du * 13) / 100), pricingSummary: { priceSubtotal: money(du), total: money(du + 7.9), deliveryCost: money(7.9) },
    lineItems: [{ title: 'Paire inventée eBay ' + n, sku: 'VRM-' + n, legacyItemId: '77' + n }] }));
  rows.push({ id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'ma_boutique_ebay', principal: true, deconnecteLe: null }] } });
  rows.push({ id: 'ebay_orders', data: { rev: 1, orders: EBAY, total: EBAY.length, complet: true, capturedAt: iso(new Date(maintenant.getTime() - 60000)) } });
  rows.push({ id: 'lbc_ventes', data: { ventes: cas === 'vide' ? {} : { L71: { txId: 'L71', itemId: '701', isSeller: true, title: 'Paire inventée Leboncoin', price: 4700, parcelColor: 'finished', dateVente: iso(ceMois(2, 16)) } }, capturedAt: iso(maintenant) } });
  rows.push({ id: 'vc_ventes', data: { capturedAt: iso(maintenant), ventes: cas === 'vide' ? {} : { 72900001: { productId: '72900001', etat: 'COMPLETED', date: iso(ceMois(1, 13)), titre: 'Paire inventée Vestiaire',
    montant: { cle: 'sellerEarning', devise: 'EUR', valeur: 203.23 }, etapesVc: { sellerPayment: 'done' }, compte: '' } } } });
  return rows;
}
const FICHES = {
  '581001': { numero: '31', title: 'Baskets inventées 81001', buyPrice: '45' },
  '581002': { numero: '32', title: 'Baskets inventées 81002', buyPrice: '40' },
  e34: { numero: '34', title: 'Paire inventée eBay 34', buyPrice: '60' },
};
const MAIN0 = { vinted_regime: 'micro', vinted_accounts_hidden: ['333'], vinted_annonce_numeros: FICHES, vrm_visite_vue: true };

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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
function serveur(DIST, PORT) {
  const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
    const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
  srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
  srv.listen(PORT);
  return srv;
}
// Une page servie par la base inventée. `opts.main` est GARDÉ à chaque écriture de `main` (un réglage posé revient, §6.3) ;
// `opts.ecrits` reçoit chaque ligne écrite.
async function page(b, T, rows, opts = {}) {
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, timezoneId: 'Europe/Paris', locale: 'fr-FR', colorScheme: T.sombre ? 'dark' : 'light', deviceScaleFactor: T.isMobile ? 2 : 1, acceptDownloads: true, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('dialog', (d) => d.dismiss().catch(() => {}));
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  // L'écran SERVI (`vrm_banc_dom_ancien` retiré : la porte des bancs pose le DOM d'avant le 17 nov.), avec une SESSION inventée (comme scripts/bancs/design-passe.cjs) : sans elle, l'accès direct montre l'app locale
  // d'avant (une autre Ma journée, un autre Argent).
  await pg.addInitScript(([sess, sombre]) => { try { localStorage.removeItem('vrm_banc_dom_ancien'); if (!sessionStorage.getItem('banc_init')) {
    localStorage.setItem('vrm_banc_vends', '1'); localStorage.setItem('vrm_session', JSON.stringify(sess)); localStorage.setItem('vrm_local_owner', sess.user.id);
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
    localStorage.setItem('vrm_aide_installation_vue', '1'); localStorage.setItem('vrm_aide_installation', JSON.stringify({ vue: true, visites: 99 })); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_langue', 'fr');
    sessionStorage.setItem('banc_init', '1'); } } catch (_) {} }, [{ ...SESSION, expires_at: Date.now() + 3600e3 }, !!T.sombre]);
  // Rien ne sort : l'authentification répond la session inventée (comme design-passe.cjs), le reste est coupé (la base : plus bas).
  const externe = (r) => {
    const u = r.request().url();
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true } }) });
    if (/\/auth\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: { ...SESSION.user, factors: [] }, id: UID, email: SESSION.user.email, factors: [] }) });
    if (/\/rest\/v1\//.test(u)) return r.fallback();
    return r.abort();
  };
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, externe);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, externe);
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    const eq0 = /id=eq\.([^&]*)/.exec(u);
    if (route.request().method() !== 'GET' && route.request().method() !== 'HEAD') {
      const m = route.request().method();
      try { const corps = JSON.parse(route.request().postData() || 'null'); const parUrl = /id=eq\.main\b/.test(u);
        for (const x of [].concat(corps || [])) { const id = (x && x.id) || (parUrl ? 'main' : (eq0 ? eq0[1] : ''));
          if (id === 'main' && x && x.data && typeof x.data === 'object') opts.main = x.data; if (id && opts.ecrits) opts.ecrits.push(id); } } catch (_) {}
      return route.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: m === 'PATCH' ? '[{"id":"main"}]' : '[]' });
    }
    if (/select=owner/.test(u)) return j([{ owner: UID }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/rpc\//.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts.map((a) => ({ ...a, owner: UID })));
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', owner: UID, data: opts.main || {} }, S)]);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => projette(r, S)));
    const inn = /id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map((r) => projette(r, S))); }
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, S))); }
    return j([]);
  });
  // (29 déc., coutures-sites-bientot) « Quatre sites » : la vue du PROPRIÉTAIRE, qui a les quatre (le serveur le dit). Sans cette réponse, le
  // compte « pas su » est un client (Vinted, eBay) : Leboncoin et Vestiaire n'entrent plus dans ses totaux (`lbcOuvertCoque`, src/App.jsx).
  await pg.route('**/api/**', (r2) => { const u = r2.request().url(); r2.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(u) ? '{"ok":true,"acces":true,"statut":"active","configure":true,"proprietaire":true,"ouvertes":["vinted","leboncoin","vestiaire","ebay"]}' : /mode=proprietaire/.test(u) ? '{"ok":true,"proprietaire":true}' : /mode=equipe/.test(u) ? '{"ok":true,"equipe":[],"invitations":[],"membreDe":[],"aBoutique":true}' : '{"pret":true,"devices":1}' }); });
  return { ctx, pg, errs };
}
const MODES = [
  { nom: '390 sombre', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: true },
  { nom: '390 clair', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: false },
  { nom: '1512 sombre', vp: { width: 1512, height: 950 }, sombre: true },
  { nom: '1512 clair', vp: { width: 1512, height: 950 }, sombre: false },
];
// Ce que les règles de l'app doivent trouver, calculé ICI à partir des mêmes données (centimes) : le VENDU du mois (date de
// vente, les quatre sites, les comptes choisis, sans l'annulée ni le compte exclu).
function venduAttendu(cas, de, a) {
  const dans = (d) => d >= de && d < a;
  let c = 0, n = 0;
  for (const v of ventesVinted(cas)) if (v[0] !== '333' && v[4] !== 'annulee' && v[2] != null && dans(v[3])) { c += Math.round(v[2] * 100); n++; }
  if (cas !== 'vide') {
    for (const [du, d] of [[150, ceMois(3, 9)], [90, avant(1, 18)]]) if (dans(d)) { c += Math.round(du * 100) - Math.round(du * 13); n++; }
    if (dans(ceMois(2, 16))) { c += 4700; n++; }
    if (dans(ceMois(1, 13))) { c += 20323; n++; }
  }
  return { c, n };
}
// Ouvrir l'app comme lui : Ventes d'abord (l'écran qui publie la ligne URSSAF et le relevé — « ouvre Ventes une fois »), puis l'onglet.
async function demarrer(pg, PORT, tab) {
  const attendre = async () => {
    await pg.waitForSelector('.vrm-main, main', { timeout: 60000 }).catch(() => {});
    await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie') || getComputedStyle(d).opacity === '0'; }, null, { timeout: 60000 }).catch(() => {});
  };
  await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' }); await attendre(); await pg.waitForTimeout(5000);
  await pg.evaluate((t) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })); } catch (_) {} }, tab);
  await pg.waitForTimeout(3000);
}
module.exports = { demarrer, maintenant, ceMois, avant, iso, accounts, lignes, MAIN0, FICHES, page, serveur, MODES, venduAttendu, ventesVinted };
