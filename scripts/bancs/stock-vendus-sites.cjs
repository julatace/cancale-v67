// Banc : LE HALO « VENDUE » DU STOCK SUR CHAQUE SITE (1er déc. 2026, lot tout-compter-2, src/stockVendus.js)
//
// Rendu réel, données INVENTÉES (dépôt public), 390 tactile et 1512 souris, clair et sombre :
//   A  Ma journée publie `vrm_stock_vendus` : Vinted (aucune vente ici) ∪ eBay ∪ Leboncoin ∪ Vestiaire, PAR IDENTITÉ :
//      · une commande eBay au SKU « VRM-40 » (après la coupure) ⇒ 40 ;
//      · une commande eBay au SKU « VRM-230 » passée AVANT la coupure du 11 oct. (archive « B ») ⇒ B230, JAMAIS la
//        nouvelle 230 (une autre paire, sur l'étagère) ;
//      · une vente Leboncoin dont l'annonce est reliée à la main (`vrm_lbc_liens`) ⇒ 45 ;
//      · une vente Vestiaire dont le produit est relié (`liens`) ⇒ 58 ; une autre ANNULÉE ⇒ rien ;
//      · 50 commandes eBay au MÊME titre « … n12 », sans SKU ⇒ AUCUN halo (la paire 12 reste sans halo) ;
//   B  le Stock (vue meubles) : la plaque N°40 / B230 / 45 / 58 porte `data-vendue`, la 230 et la 12 NON ;
//   C  aucune erreur de page, aucun débordement horizontal ; captures regardées.
// Lancer : npm run build ; BANC_DIST=<dist> BANC_PORT=103xx SHOT=<dossier> node scripts/bancs/stock-vendus-sites.cjs
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10377;
const SHOT = process.env.SHOT || '';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();
const COUPURE = iso(AUJ - 50 * J);
const fiche = (numero, title, extra = {}) => ({ numero, title, accountId: '111', numberedAt: iso(AUJ - 20 * J), ...extra });
const MAIN = {
  vrm_numerotation: { version: 2, archive: 'B', coupure: COUPURE, ebayAnnonces: {}, lbcAnnonces: {} },
  vinted_annonce_numeros: {
    '1040': fiche('40', 'Paire inventée quarante'), '1230': fiche('230', 'Paire inventée deux-cent-trente (la nouvelle)'),
    '1231': fiche('B230', 'Vieille paire inventée B230', { numberedAt: iso(AUJ - 80 * J), auto: false }),
    '1045': fiche('45', 'Paire inventée quarante-cinq'), '1058': fiche('58', 'Paire inventée cinquante-huit'), '1012': fiche('12', 'Paire inventée douze'),
  },
  vinted_used_numeros: [12, 40, 45, 58, 230, 'B230'],
  vrm_meubles: [{ id: 'mA', name: 'Étagère banc', cols: 3, rows: 2 }],
  vrm_slots: { '40': { m: 'mA', i: 0 }, '230': { m: 'mA', i: 1 }, 'B230': { m: 'mA', i: 2 }, '45': { m: 'mA', i: 3 }, '58': { m: 'mA', i: 4 }, '12': { m: 'mA', i: 5 } },
  vrm_lbc_liens: { 'L77': '45' },
  vrm_stock_vendus: { nums: [], at: AUJ - 3600e3 },
};
const ligne = (sku, itemId, titre) => ({ lineItemId: 'li' + itemId, legacyItemId: itemId, sku, title: titre, quantity: 1, lineItemCost: { value: '90.00', currency: 'EUR' } });
const cmd = (id, t, l) => ({ orderId: id, creationDate: iso(t), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', lineItems: [l], pricingSummary: { total: { value: '90.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' } });
const ORDERS = [
  cmd('E-40', AUJ - 3 * J, ligne('VRM-40', '9040', 'Paire inventée quarante')),
  cmd('E-230', AUJ - 55 * J, ligne('VRM-230', '9230', 'Vieille paire inventée')),
  ...Array.from({ length: 50 }, (_, i) => cmd('E-T' + i, AUJ - 4 * J, ligne('', String(95000 + i), 'Paire inventée identique n12'))),
];
const dVc = (t) => iso(t).slice(0, 19).replace('T', ' ');
const ROWS = () => [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: 0, payload: { items: [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  { id: 'ebay_orders', data: { capturedAt: AUJ - 3600e3, orders: ORDERS } },
  { id: 'lbc_ventes', data: { ventes: { T77: { txId: 'T77', itemId: 'L77', isSeller: true, title: 'Paire inventée identique n12', price: 9000, dateVente: iso(AUJ - 2 * J), stepStatus: 'validation', stepLabel: 'Paiement effectué', account: 'lbc-banc' } } } },
  // Le lien produit → N° vit sur `vc_listings.liens` (la ligne que l'app lit avec les ventes, `lireVentesVestiaire`).
  { id: 'vc_listings', data: { capturedAt: dVc(AUJ - 3600e3), items: {}, liens: { P9: '58', P10: '12' } } },
  { id: 'vc_ventes', data: { capturedAt: dVc(AUJ - 3600e3), ventes: {
    V1: { productId: 'P9', date: dVc(AUJ - 2 * J), etat: 'COMPLETED', statutVc: 'paymentComplete', titre: 'Paire inventée identique n12' },
    V2: { productId: 'P10', date: dVc(AUJ - 2 * J), etat: 'CANCELLED', statutVc: 'cancelled', titre: 'Paire inventée identique n12' },
  } } },
];
const ATTENDU = { oui: ['40', 'B230', '45', '58'], non: ['230', '12'] };

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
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
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};

async function rendre(b, { tel, sombre, tab }) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS().filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS().filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS().filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m, sombre }) => {
    try {
      if (sessionStorage.getItem('banc_pose')) return;
      sessionStorage.setItem('banc_pose', '1');
      localStorage.setItem('vrm_acces_direct', '1');
      for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
      localStorage.setItem('vinted_dark', JSON.stringify(!!sombre));
      localStorage.setItem('vinted_garage_view', JSON.stringify('meubles'));
    } catch (_) {}
  }, { m: MAIN, sombre });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [tel, sombre] of [[true, false], [true, true], [false, false], [false, true]]) {
      const t = `${tel ? '390 tactile' : '1512'} ${sombre ? 'sombre' : 'clair'}`;
      const { ctx, pg, errs } = await rendre(b, { tel, sombre, tab: 'journee' });
      // A — la publication (Ma journée monte Comptabilité, qui publie `vrm_stock_vendus`).
      await pg.waitForFunction((n) => { try { const v = JSON.parse(localStorage.getItem('vrm_stock_vendus') || 'null'); return v && Array.isArray(v.nums) && n.every((x) => v.nums.includes(x)); } catch (_) { return false; } }, ATTENDU.oui, { timeout: 30000 }).catch(() => {});
      const pub = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_stock_vendus') || 'null'); } catch (_) { return null; } });
      const nums = (pub && pub.nums) || [];
      dit(ATTENDU.oui.every((x) => nums.includes(x)), `${t} : A — eBay (SKU), eBay d'avant la coupure (B230), Leboncoin (lien posé), Vestiaire (produit relié) publiés`, JSON.stringify(nums));
      dit(!nums.includes('230'), `${t} : A — le SKU VRM-230 d'avant la coupure ne désigne JAMAIS la nouvelle 230`, JSON.stringify(nums));
      dit(!nums.includes('12'), `${t} : A — 50 commandes eBay + Leboncoin + Vestiaire « … n12 » sans identité, et la vente Vestiaire annulée : aucun halo sur la 12`, JSON.stringify(nums));
      // B — le Stock.
      await pg.goto(`http://localhost:${PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-case-n="40"]', { timeout: 25000 }).catch(() => {});
      await pg.waitForTimeout(800);
      const plaques = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-case-n]')].map((e) => [e.getAttribute('data-case-n'), e.getAttribute('data-vendue') === '1'])));
      dit(ATTENDU.oui.every((x) => plaques[x] === true), `${t} : B — halo « vendue » sur 40, B230, 45, 58`, JSON.stringify(plaques));
      dit(ATTENDU.non.every((x) => plaques[x] === false), `${t} : B — pas de halo sur la nouvelle 230 ni sur la 12`, JSON.stringify(plaques));
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(deb <= 1, `${t} : C — aucun débordement horizontal`, `${deb}px`);
      dit(errs.length === 0, `${t} : C — aucune erreur de page`, errs.join(' | ').slice(0, 300));
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await pg.screenshot({ path: path.join(SHOT, `stock-${tel ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}.png`) }); }
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    await b.close(); srv.close();
    console.log(ko ? `\n❌ stock-vendus-sites : ${ko} rouge(s)` : '\n✅ stock-vendus-sites : tout est vert');
    process.exit(ko ? 1 : 0);
  }
})();
