// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES DE LA SEMAINE PAR SITE » (29 déc., Julien : « quand j'appuie sur la vente eBay ça me ramène sur Vinted, en plus
//  j'ai même pas vendu sur eBay »). Base INVENTÉE (`_base-quatre-sites-17dec.cjs`, aucune donnée réelle), vrai `dist/`
//  (`BANC_DIST`), 390 tactile clair et sombre.
//   C  une vente Vinted cette semaine + un e-mail eBay rangé « vente » sans n° de commande ni montant (la forme mesurée) + une
//      commande eBay du mois d'avant ⇒ la case eBay ne dit jamais « 1 » (0 ou absente) ;
//   C2 le même e-mail avec un titre seul (toujours ni commande ni montant) : pareil ;
//   T1 une vraie vente eBay cette semaine (commande payée) ⇒ eBay 1 ; toucher la case eBay ouvre Ventes · eBay (jamais Vinted) ;
//   T2 toucher la case Vinted ouvre Ventes · Vinted.
//  BANC_DIST=<dist d'avant> : rouge. BANC_CAPTURE=<dossier> : les captures.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const B = require('./_base-quatre-sites-17dec.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4793;
const CAP = process.env.BANC_CAPTURE || '';
const srv = B.serveur(DIST, PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
const ilYa = (h) => new Date(Date.now() - h * 3600e3);   // aujourd'hui : toujours dans la semaine en cours

function base(vraieEbay, titre = null) {
  const rows = B.lignes('complet').filter((r) => r.id !== 'ebay_orders');
  // une vente Vinted de cette semaine (compte 111)
  const sold = rows.find((r) => r.id === 'harvest_111_orders_sold');
  sold.data.payload.my_orders.push({ transaction_id: 81090, id: 81090, item_id: 581090, title: 'Baskets inventées 81090', price: { amount: '53', currency_code: 'EUR' }, status: 'Commande finalisée', date: B.iso(ilYa(2)) });
  rows.push({ id: 'harvest_111_txn_81090', data: { capturedAt: B.iso(new Date()), payload: { transaction: { id: 81090, item_id: 581090, status: 400, status_title: 'Colis livré', status_updated_at: B.iso(ilYa(2)) } } } });
  const cmd = (id, d, du, n) => ({ orderId: id, creationDate: B.iso(d), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', paymentSummary: { totalDueSeller: money(du) }, totalMarketplaceFee: money(Math.round(du * 13) / 100),
    pricingSummary: { priceSubtotal: money(du), total: money(du + 7.9), deliveryCost: money(7.9) }, lineItems: [{ title: 'Paire inventée eBay ' + n, sku: 'VRM-' + n, legacyItemId: '77' + n }] });
  const EBAY = [cmd('27-50001-60001', B.avant(1, 18), 90, '35')];
  if (vraieEbay) EBAY.push(cmd('27-50002-60002', ilYa(3), 120, '36'));
  rows.push({ id: 'ebay_orders', data: { rev: 1, orders: EBAY, total: EBAY.length, complet: true, capturedAt: B.iso(new Date(Date.now() - 60000)) } });
  // l'e-mail eBay rangé « vente » sans commande, sans titre, sans montant : un n° d'objet seul (la forme mesurée le 29 déc.)
  rows.push({ id: 'vente_email_ebay_a100000000001', data: { site: 'ebay', vente: true, issue: 'sure', venduLe: B.iso(ilYa(4)), annonce: '100000000001', commande: null, titre, sujet: null,
    montant: { net: null, prix: null, total: null }, evenements: { vente: B.iso(ilYa(4)) } } });
  return rows;
}
const lireCases = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-v4-sites]'); if (e) e.scrollIntoView({ block: 'center' }); return e ? e.getAttribute('data-v4-sites') : ''; });
const nCase = (s, site) => { const m = new RegExp('(?:^|,)' + site + ':(\\d*)').exec(s || ''); return m ? m[1] : null; };
const ecran = (pg) => pg.evaluate(() => ({ ecran: (document.querySelector('#vrm-contenu') || { dataset: {} }).dataset.ecran || null, espace: document.documentElement.getAttribute('data-vrm-espace'),
  site: ((document.querySelector('[data-fp="ventes"]') || { getAttribute: () => null }).getAttribute('data-fp-choix')) }));
async function ouvrir(b, T, rows) {
  const p = await B.page(b, T, rows, { main: { ...B.MAIN0 } });
  await p.pg.addInitScript(() => { try { localStorage.setItem('vrm_ordre_sites_cache', JSON.stringify({ ordre: ['vinted', 'ebay', 'leboncoin', 'vestiaire'], source: 'ventes', at: 1 })); } catch (_) {} });
  await B.demarrer(p.pg, PORT, 'journee');
  await p.pg.waitForSelector('[data-v4-journee]', { timeout: 30000 }).catch(() => {});
  await p.pg.waitForTimeout(6000);
  return p;
}

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const T of B.MODES.filter((m) => m.isMobile)) {
      console.log('— ' + T.nom);
      { const p = await ouvrir(b, T, base(false));
        const s = await lireCases(p.pg);
        const ne = nCase(s, 'ebay');
        dit(ne == null || ne === '0', 'C l’e-mail eBay sans commande ni montant ne fait pas « eBay 1 »', 'cases = ' + JSON.stringify(s));
        if (CAP) await p.pg.screenshot({ path: path.join(CAP, `semaine-site-C-${T.nom.replace(/ /g, '-')}.png`) }).catch(() => {});
        await p.ctx.close(); }
      { const p = await ouvrir(b, T, base(false, 'Paire inventée eBay 99'));   // un titre seul : toujours ni commande ni montant
        const ne = nCase(await lireCases(p.pg), 'ebay');
        dit(ne == null || ne === '0', 'C2 le même e-mail avec un titre seul ne fait pas « eBay 1 » non plus', 'eBay = ' + ne);
        await p.ctx.close(); }
      for (const site of ['ebay', 'vinted']) {
        const p = await ouvrir(b, T, base(true));
        const s = await lireCases(p.pg);
        if (site === 'ebay') dit(nCase(s, 'ebay') === '1' && nCase(s, 'vinted') === '1', 'T1 une vraie vente eBay cette semaine ⇒ eBay 1, Vinted 1', 'cases = ' + JSON.stringify(s));
        if (CAP && site === 'ebay') await p.pg.screenshot({ path: path.join(CAP, `semaine-site-T-${T.nom.replace(/ /g, '-')}.png`) }).catch(() => {});
        await p.pg.locator(`[data-v4-sites] [data-v4-site="${site}"]`).first().tap({ timeout: 5000 }).catch(() => p.pg.evaluate((x) => { const e = document.querySelector(`[data-v4-sites] [data-v4-site="${x}"]`); if (e) e.click(); }, site));
        await p.pg.waitForTimeout(3500);
        const e = await ecran(p.pg);
        const bon = site === 'ebay' ? e.ecran === 'ventes' && e.espace === 'ebay' : e.ecran === 'ventes' && e.espace === 'vinted';
        dit(bon, `T${site === 'ebay' ? 1 : 2} toucher la case ${site} ouvre Ventes · ${site}`, JSON.stringify(e));
        if (CAP) await p.pg.screenshot({ path: path.join(CAP, `semaine-site-apres-${site}-${T.nom.replace(/ /g, '-')}.png`) }).catch(() => {});
        await p.ctx.close();
      }
    }
  } finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(`\nsemaine-site-toucher : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
