// Banc : UN ARTICLE PARTI SORT TOUT SEUL DU STOCK (27 octobre). Données INVENTÉES.
// Julien : « pour une vente où je ne suis pas allé dans le stock, enlever le
// numéro si l'article est expédié » — tranché : on libère la PLACE, on garde le
// NUMÉRO. Il exige, à 1512 px et à 390 px tactile :
//  1. N°41 (case, « Commande finalisée ») et N°45 (pile, « Colis livré ») sortent
//     du plan, au nuage ; leurs fiches gardent leur numéro ;
//  2. RESTENT : N°42 (« Le paiement a été validé » : à poster), N°43 (annulée),
//     N°44 (« En cours d'acheminement » mais son annonce est ENCORE en ligne),
//     N°46 (« Retour initié ») ;
//  3. le Stock dit « Sortis du stock car partis » avec les deux, et « Remettre »
//     la remet dans sa case ; elle n'est plus retirée au passage suivant ;
//  4. « pas su » : ventes illisibles ⇒ rien ne bouge.
//  5. (même jour) Leboncoin et eBay : N°48 (Leboncoin « Colis envoyé », relié à la
//     main) et N°49 (eBay « Expédiée », SKU VRM-49) sortent ; N°50 et N°51, à
//     envoyer, restent.
// ⚠️ (4 déc., sortis-remettre) PORTÉ sur le Stock 2D (« Mes meubles » : `vrm_meubles` / `vrm_slots` dans `main`) —
//    la pièce 3D (`vrm_room`) n'est plus à l'écran. Même règle, nouveau DOM, et la décision du 4 déc. :
//  3'. « Sortis car partis » se voit dans la vue du Stock qui s'ouvre (pas seulement « Articles ») ;
//      « Remettre » n'est JAMAIS proposé pour un article VENDU et pas annulé (N°41, 45, 48, 49 : chez leur acheteur) ;
//      N°53 (sorti, puis sa vente ANNULÉE) : « Remettre » le rend dans SA case ; N°54 (vente annulée, sa case prise
//      par N°42) : rien n'est posé par-dessus, il attend dans « À ranger » (`vrm_stock_garder`) ;
//      un article remis n'est plus jamais sorti tout seul.
// (14 déc., N° 213 — Julien : « elle doit l'enlever toute seule ») N°55 : « Le colis est prêt à être retiré au point
//    relais » (chez l'ACHETEUR, champ machine `waiting`) sort tout seul (avant : il restait, le statut n'était pas
//    « parti » pour le stock et la vente se bloquait elle-même) ; sa ligne dit « Sortie seule » et porte « Annuler »,
//    qui le rend à SA case (vendu compris) et le garde : plus jamais sorti tout seul. « 1 … sortie seule aujourd'hui ».
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7181;
const CHROME = '/opt/pw-browsers/chromium';
const now = Date.now();
const iso = (h) => new Date(now - h * 3600e3).toISOString();

// Étagère B : 5 rangées × 2 colonnes (cases 0 à 9) ; « Cartons au sol » : une pile d'une colonne.
const MEUBLES = [{ id: 'm1', name: 'Étagère B', type: 'etagere', rows: 6, cols: 2 }, { id: 'p1', name: 'Cartons au sol', type: 'pile', rows: 3, cols: 1 }];
const SLOTS = { '41': { m: 'm1', i: 0 }, '46': { m: 'm1', i: 1 }, '42': { m: 'm1', i: 2 }, '49': { m: 'm1', i: 3 }, '43': { m: 'm1', i: 4 }, '51': { m: 'm1', i: 5 },
  '44': { m: 'm1', i: 6 }, '48': { m: 'm1', i: 8 }, '50': { m: 'm1', i: 9 }, '45': { m: 'p1', i: 2 }, '47': { m: 'p1', i: 1 }, '55': { m: 'm1', i: 10 } };
// Déjà sortis tout seuls, puis leur vente ANNULÉE (vente 9007, 9008) : N°53 avait la case 7 (libre), N°54 la case 2 (prise par N°42).
const JOURNAL = {
  '53': { cle: '53', num: '53', titre: 'Paire cinquante-trois', source: 'meubles', meubleId: 'm1', i: 7, itemName: 'Étagère B', nom: 'rangée 4, colonne 2', statut: 'Colis livré', plateforme: 'Vinted', at: now - 5 * 3600e3 },
  '54': { cle: '54', num: '54', titre: 'Paire cinquante-quatre', source: 'meubles', meubleId: 'm1', i: 2, itemName: 'Étagère B', nom: 'rangée 2, colonne 1', statut: 'Colis livré', plateforme: 'Vinted', at: now - 6 * 3600e3 },
};
const vente = (tx, titre, status, item) => ({ transaction_id: tx, item_id: item, title: titre, status, price: { amount: '40.0', currency_code: 'EUR' }, date: iso(48) });
const VENTES = [vente(9001, 'Paire quarante et un', 'Commande finalisée', 7041), vente(9002, 'Paire quarante-deux', 'Le paiement a été validé', 7042),
  vente(9003, 'Paire quarante-trois', 'Commande annulée', 7043), vente(9004, 'Paire quarante-quatre', "En cours d'acheminement", 7044),
  vente(9005, 'Paire quarante-cinq', 'Colis livré', 7045), vente(9006, 'Paire quarante-six', 'Retour initié', 7046),
  vente(9007, 'Paire cinquante-trois', 'Commande annulée', 7053), vente(9008, 'Paire cinquante-quatre', 'Commande annulée', 7054),
  { ...vente(9009, 'Paire cinquante-cinq', 'Le colis est prêt à être retiré au point relais', 7055), transaction_user_status: 'waiting' }];
const OV = { '9001': { numero: '41' }, '9002': { numero: '42' }, '9003': { numero: '43' }, '9004': { numero: '44' }, '9005': { numero: '45' }, '9006': { numero: '46' }, '9007': { numero: '53' }, '9008': { numero: '54' }, '9009': { numero: '55' } };
const ANN = { id: 7044, title: 'Paire quarante-quatre', price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: null, status: 'Très bon état', nPhotos: 3 };
const FICHES = { '7041': { numero: '41' }, '7042': { numero: '42' }, '7043': { numero: '43' }, '7045': { numero: '45' }, '7046': { numero: '46' }, '7053': { numero: '53' }, '7054': { numero: '54' }, '7044': { numero: '44' }, '7047': { numero: '47' }, '7048': { numero: '48' }, '7049': { numero: '49' }, '7050': { numero: '50' }, '7051': { numero: '51' }, '7055': { numero: '55' } };
// Leboncoin : reliées à la main (`vrm_lbc_liens`) ; eBay : par le SKU VRM-{n°}.
const LBC = { L1: { txId: 'L1', id: 'L1', itemId: '601', isSeller: true, price: 5000, parcelStatus: 'in_transit', stepLabel: 'Colis envoyé', title: 'Paire quarante-huit LBC' },
  L2: { txId: 'L2', id: 'L2', itemId: '602', isSeller: true, price: 5000, stepLabel: 'À envoyer', title: 'Paire cinquante LBC' } };
const cmdEbay = (orderId, sku, ful) => ({ orderId, orderPaymentStatus: 'PAID', orderFulfillmentStatus: ful, creationDate: iso(30), pricingSummary: { total: { value: '60.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '55.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '5.00', currency: 'EUR' }, lineItems: [{ sku, legacyItemId: '9' + orderId.replace(/\D/g, ''), title: 'Paire ' + sku + ' eBay' }] });
const EBAY = [cmdEbay('E-49', 'VRM-49', 'FULFILLED'), cmdEbay('E-51', 'VRM-51', 'NOT_STARTED')];
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(0), created_at: iso(500) }];
const lignes = () => [
  { id: 'main', data: { vinted_annonce_numeros: FICHES, vinted_sale_overrides: OV, vrm_lbc_liens: { '601': '48', '602': '50' },
    vrm_meubles: MEUBLES, vrm_slots: JSON.parse(JSON.stringify(SLOTS)), vrm_stock_sortis: JSON.parse(JSON.stringify(JOURNAL)) } },
  { id: 'lbc_ventes', data: { ventes: LBC } },
  { id: 'ebay_orders', data: { orders: EBAY, capturedAt: iso(0.1) } },
  { id: 'harvest_111_listings', data: { uid: '111', capturedAt: iso(0.1), nItems: 1, payload: { items: [ANN], pagination: { total_entries: 1, total_pages: 1 } } } },
  // (4 déc.) Le DÉTAIL de chaque transaction (identité de l'annonce, §5) : sans lui une vente Vinted n'est reliée à aucune
  // annonce, et ni la preuve « vendu » du Stock ni « jamais remettre un vendu » ne se jugent.
  ...VENTES.map((v) => ({ id: 'harvest_111_txn_' + v.transaction_id, data: { uid: '111', capturedAt: iso(0.1), payload: { transaction: { id: v.transaction_id, item_id: v.item_id, status_title: v.status } } } })),
  { id: 'harvest_111_orders_sold', data: { uid: '111', capturedAt: iso(0.1), nItems: VENTES.length, payload: { my_orders: VENTES, pagination: { total_pages: 1 } } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

async function rendre(b, vp, { ventesKO = false } = {}) {
  const L = lignes();
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((clair) => { try { if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1'); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1');
    if (clair) { localStorage.setItem('vrm_apparence', JSON.stringify('clair')); localStorage.setItem('vinted_dark', 'false'); } } catch (_) {} }, process.env.BANC_THEME === 'clair');
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    if (process.env.BANC_TRACE && req.method() !== 'GET') console.log('TRACE', req.method(), u.slice(0, 200), (req.postData() || '').slice(0, 300));
    const j = (d, s = 200) => route.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    // (4 déc.) La ligne `main` se réécrit ENTIÈRE par un PATCH conditionnel sur `data.rev` (`ecrireMainCas`, `cloudPush`) :
    // servi comme Supabase (la ligne rendue = écriture faite). Un banc qui répond [] dit « devancé » à chaque fois.
    if (req.method() === 'PATCH' && /\/rest\/v1\/app_data/.test(u)) {
      const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1]; let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (_) {}
      const i = L.findIndex((x) => x.id === id);
      if (!id || i < 0 || !body || !body.data) return j([]);
      L[i] = { id, data: body.data };
      return j([{ id }]);
    }
    if (req.method() !== 'GET') {
      if (/\/rest\/v1\/app_data/.test(u)) { try { const body = JSON.parse(req.postData() || '[]'); for (const r of (Array.isArray(body) ? body : [body])) { if (!r || !r.id) continue; const i = L.findIndex((x) => x.id === r.id); if (i >= 0) L[i] = { id: r.id, data: r.data }; else L.push({ id: r.id, data: r.data }); } } catch (_) {} }
      return j([]);
    }
    // (4 déc.) La base CLOISONNÉE (colonne `owner`) : sans elle l'app n'envoie jamais `main` (`cloudPush`), et « au nuage »
    // ne se vérifiait pas — c'est la forme de la vraie base.
    if (/select=owner/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    if (ventesKO && /orders_sold|orders_\*|orders_%/.test(u)) return route.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: (r.data && r.data.capturedAt) || iso(0), cap: r.data && r.data.capturedAt });
    // (4 déc.) Les lectures GROUPÉES (`id=in.(…)`, couche des lectures partagées) : sans elles, Leboncoin n'était jamais lu.
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(L.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(L.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(L.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, L };
}
// Les N° posés : la copie du NUAGE (ligne `main` réécrite par l'app) — la vérité qu'un autre appareil relira.
const slotsNuage = (L) => (((L.find((r) => r.id === 'main') || {}).data) || {}).vrm_slots || {};
const poses = (L) => Object.keys(slotsNuage(L)).sort();
const posesDe = (sl) => Object.keys(sl || {}).sort();
const attendre = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (_) {} await new Promise((r) => setTimeout(r, 300)); } return false; };

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  for (const vp of [{ width: 1512, height: 900 }, { width: 390, height: 844 }]) {
    const T = ' [' + vp.width + ']';
    try {
      const { ctx, pg, errs, L } = await rendre(b, vp);
      const sorti = await attendre(() => { const p = poses(L); return !p.includes('41') && !p.includes('48') && !p.includes('49') && !p.includes('55'); }, 25000);
      await pg.waitForTimeout(800);
      const ps = poses(L);
      dit(sorti && !ps.includes('41'), 'N°41 (« Commande finalisée ») sort de sa case, au nuage' + T, ps.join(','));
      dit(!ps.includes('45') && ps.includes('47'), 'N°45 (« Colis livré ») sort de la pile, N°47 reste' + T, ps.join(','));
      dit(['42', '43', '44', '46'].every((n) => ps.includes(n)), 'restent : à poster (42), annulée (43), encore en ligne (44), retour (46)' + T, ps.join(','));
      dit(!ps.includes('48') && !ps.includes('49'), 'N°48 (Leboncoin « Colis envoyé ») et N°49 (eBay « Expédiée ») sortent' + T, ps.join(','));
      dit(ps.includes('50') && ps.includes('51'), 'restent : N°50 (Leboncoin à envoyer) et N°51 (eBay à expédier)' + T, ps.join(','));
      dit(!ps.includes('55'), 'N°55 (« prêt à être retiré au point relais » chez l’acheteur) sort tout seul' + T, ps.join(','));
      const main = (L.find((r) => r.id === 'main') || {}).data || {};
      dit(JSON.stringify((main.vinted_sale_overrides || OV)['9001']) === JSON.stringify({ numero: '41' }), 'la vente garde son numéro (41)' + T);
      // Le Stock 2D, dans la vue qui S'OUVRE (aucun clic de vue) : « Sortis car partis » est là.
      await pg.goto(`http://localhost:${PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' });
      // (14 déc.) Au téléphone (9 déc., Stock visuel v4) « Sortis car partis » vit derrière « ⋯ » → « Tout le stock ».
      if (vp.width < 600) {
        await pg.waitForSelector('[data-sm-v4]', { timeout: 30000 }).catch(() => {});
        await pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'garage' }, cancelable: true })); } catch (_) {} });
        await pg.waitForSelector('[data-v4st-vers-liste]', { timeout: 15000 }).catch(() => {});
        await pg.locator('[data-v4st-vers-liste]').first().click().catch(() => {});
      }
      const vu = await pg.waitForSelector('[data-stock-sortis-meubles]', { timeout: 30000 }).then(() => true).catch(() => false);
      const vue = await pg.$eval('[data-sr-vue]', (e) => e.getAttribute('data-sr-vue')).catch(() => '?');
      const liste = vu ? await pg.$$eval('[data-stock-sorti-meuble]', (els) => els.map((e) => e.getAttribute('data-stock-sorti-meuble')).sort().join(',')) : '';
      dit(vu, '« Sortis car partis » se voit dans la vue qui s’ouvre (' + vue + ')' + T);
      // Le geste d'abord : les articles qu'on PEUT remettre (53, 54) sont en tête, avant « Voir les autres ».
      const tete = vu ? await pg.$$eval('[data-stock-sorti-meuble]', (els) => els.slice(0, 2).map((e) => e.getAttribute('data-stock-sorti-meuble')).sort().join(',')) : '';
      dit(tete === '53,54', 'les articles à remettre passent en tête de la liste' + T, tete);
      // « Voir les autres » s'il y en a plus que montrés.
      const plus = await pg.$('[data-stock-sortis-tous]'); if (plus) await plus.click();
      const toute = vu ? await pg.$$eval('[data-stock-sorti-meuble]', (els) => els.map((e) => e.getAttribute('data-stock-sorti-meuble')).sort().join(',')) : '';
      dit(toute === '41,45,48,49,53,54,55', 'le Stock dit « Sortis car partis » : N°41, 45, 48, 49, et 53, 54 (sortis avant)' + T, toute || liste);
      const tE = vu ? await pg.$eval('[data-stock-sorti-meuble="49"]', (e) => e.innerText).catch(() => '') : '';
      const t53 = vu ? await pg.$eval('[data-stock-sorti-meuble="53"]', (e) => e.innerText).catch(() => '') : '';
      dit(/Étagère B/.test(t53) && /Colis livré/.test(t53), 'la ligne dit d’où il sort et ce que disait Vinted' + T, t53.replace(/\s+/g, ' '));
      // Capture (BANC_CAPTURES=dossier) : le groupe, dans la vue qui s'ouvre, à regarder.
      if (vu && process.env.BANC_CAPTURES) { await pg.$eval('[data-stock-sortis-meubles]', (e) => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(400);
        await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `${vp.width}-18-sortis-car-partis-${process.env.BANC_THEME === 'clair' ? 'clair' : 'sombre'}.png`) }); }
      // JAMAIS « Remettre » pour un article vendu et pas annulé.
      const vendusAvecBouton = vu ? await pg.$$eval('[data-stock-remettre-meuble]', (els) => els.map((e) => e.getAttribute('data-stock-remettre-meuble')).filter((k) => ['41', '45', '48', '49', '55'].includes(k))) : ['?'];
      dit(vu && !vendusAvecBouton.length, 'vendus et pas annulés (41, 45, 48, 49, 55) : aucun « Remettre »' + T, vendusAvecBouton.join(','));
      // (14 déc.) Sortis TOUT SEULS : la ligne le dit (« Sortie seule · … ») et porte « Annuler » (si VRM s'est trompé).
      dit(/Sortie seule/i.test(tE), 'la ligne d’un vendu sorti tout seul dit « Sortie seule »' + T, tE.replace(/\s+/g, ' '));
      const annul = vu ? await pg.$$eval('[data-stock-annuler-sortie]', (els) => els.map((e) => e.getAttribute('data-stock-annuler-sortie')).sort().join(',')) : '';
      dit(annul === '41,45,48,49,55', '« Annuler » sur chaque sortie seule, rien sur les autres' + T, annul);
      const jour = await pg.$eval('[data-stock-sortis-jour]', (e) => Number(e.getAttribute('data-stock-sortis-jour'))).catch(() => -1);
      const piedJ = await pg.$eval('[data-stock-sortis-meubles]', (e) => e.innerText).catch(() => '');
      // (14 déc., intégration) « article(s) », jamais « paire » (audit-article-pas-paire) : la phrase dit le NOMBRE du journal, pas un mot.
      dit(jour === 5 && /\b5 articles sortis seuls aujourd/.test(piedJ), 'une ligne discrète : « 5 articles sortis seuls aujourd’hui »' + T, String(jour) + ' · ' + piedJ);
      const h = vu ? await pg.$eval('[data-stock-remettre-meuble="53"]', (e) => e.getBoundingClientRect().height).catch(() => 0) : 0;
      dit(h >= 44, '« Remettre » (N°53, vente annulée) fait au moins 44 px' + T, String(h));
      if (h) await pg.click('[data-stock-remettre-meuble="53"]');
      const remise = await attendre(() => { const sl = slotsNuage(L)['53']; return sl && sl.m === 'm1' && Number(sl.i) === 7; }, 8000);
      dit(remise, '« Remettre » rend N°53 dans SA case (Étagère B, case 7), au nuage' + T, JSON.stringify(slotsNuage(L)['53'] || null));
      dit(!(await pg.$('[data-stock-sorti-meuble="53"]')), 'N°53 sort de la liste' + T);
      const h54 = await pg.$eval('[data-stock-remettre-meuble="54"]', (e) => e.getBoundingClientRect().height).catch(() => 0);
      if (h54) await pg.click('[data-stock-remettre-meuble="54"]');
      const garde54 = await attendre(() => !!(((L.find((r) => r.id === 'main') || {}).data || {}).vrm_stock_garder || {})['54'], 8000);
      const sl = slotsNuage(L);
      dit(h54 && garde54 && !sl['54'] && sl['42'] && sl['42'].i === 2, 'N°54 (sa case prise par N°42) : rien posé par-dessus, il attend dans « À ranger »' + T, JSON.stringify({ s54: sl['54'] || null, s42: sl['42'] || null, garde54 }));
      // (14 déc.) « Annuler » la sortie seule de N°55 : SA case (Étagère B, case 10), gardé.
      const h55 = await pg.$eval('[data-stock-annuler-sortie="55"]', (e) => e.getBoundingClientRect().height).catch(() => 0);
      dit(h55 >= 44, '« Annuler » (N°55) fait au moins 44 px' + T, String(h55));
      if (h55) await pg.click('[data-stock-annuler-sortie="55"]');
      const re55 = await attendre(() => { const m = ((L.find((r) => r.id === 'main') || {}).data) || {}; const x = (m.vrm_slots || {})['55']; return x && x.m === 'm1' && Number(x.i) === 10 && (m.vrm_stock_garder || {})['55']; }, 8000);
      dit(re55, '« Annuler » rend N°55 dans SA case et le garde (plus jamais sorti tout seul), au nuage' + T, JSON.stringify(slotsNuage(L)['55'] || null));
      if (vu && process.env.BANC_CAPTURES) { await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `${vp.width}-19-apres-annuler-${process.env.BANC_THEME === 'clair' ? 'clair' : 'sombre'}.png`) }); }
      // Remis, il n'est plus sorti tout seul : un nouveau passage sur Ventes le laisse.
      await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(6000);
      dit(poses(L).includes('53') && poses(L).includes('55') && ['42', '43', '44', '46', '47', '50', '51'].every((n) => poses(L).includes(n)), 'remis, il n’est plus retiré tout seul ; le reste ne bouge pas' + T, poses(L).join(','));
      dit(!errs.length, 'aucune erreur de page' + T, errs.join(' | '));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario a pu s’exécuter' + T, String(e && e.message || e).split('\n')[0]); }
  }
  // « pas su » : les ventes ne se lisent pas ⇒ rien ne bouge.
  try {
    const { ctx, pg, L } = await rendre(b, { width: 1512, height: 900 }, { ventesKO: true });
    await pg.waitForTimeout(9000);
    dit(poses(L).join(',') === posesDe(SLOTS).join(','), 'ventes illisibles : le stock ne bouge pas', poses(L).join(','));
    await ctx.close();
  } catch (e) { dit(false, 'le scénario « pas su » a pu s’exécuter', String(e && e.message || e).split('\n')[0]); }
  await b.close(); srv.close();
  console.log(ko ? `❌ stock-partis : ${ko} rouge(s)` : '✅ stock-partis : un article parti sort du stock, le reste ne bouge pas');
  process.exit(ko ? 1 : 0);
})();
