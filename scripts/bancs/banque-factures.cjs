// Banc : Argent → Factures — relevé bancaire, rapprochement, factures reçues (28 nov., lot banque-factures).
//   node scripts/bancs/banque-factures.cjs        (BANC_PORT=4951 par défaut ; captures dans $CAPTURES)
//
// Données INVENTÉES (le dépôt est public). À 390 px (tactile) et 1512 px, clair et sombre, il exige :
//   A. la carte « Relevé bancaire » est là ; un relevé CSV inventé (Windows-1252, « ; ») déposé
//      ⇒ la feuille d'aperçu (format, période, entrées/sorties) ⇒ « Ranger » ⇒ la ligne
//      `vrm_banque_releve` est ÉCRITE (lire-fusionner-réécrire : relue puis écrite) ;
//   B. le virement eBay du même montant que la commande eBay versée est PROPOSÉ (un seul) ;
//      les deux virements Vinted de 20 € face à deux retraits de 20 € ⇒ « plusieurs », rien
//      pré-choisi ; AUCUN lien tant qu'il n'a pas touché « Relier » ; après son toucher, 1 lien ;
//   C. le même fichier déposé une 2e fois ⇒ refusé (aucune ligne en plus) ;
//   D. une facture fournisseur UBL inventée déposée ⇒ lue et rangée (`vrm_factures_recues`) ;
//   E. le bloc « ce qui change » est là ; aucun débordement horizontal ; aucune erreur d'app.
// On juge des data-* et des données écrites, jamais un libellé (§6.4).
const path = require('path');
const fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const { allerSegment, ouvrirFacturationElectronique } = require('./_compta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4951;
const CAPT = process.env.CAPTURES || os.tmpdir();

const auj = new Date();
const iso = (decalJours) => new Date(auj.getTime() + decalJours * 86400000).toISOString();
const jjmmaaaa = (decalJours) => { const d = new Date(auj.getTime() + decalJours * 86400000); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const EBAY = [{ orderId: 'E9', orderPaymentStatus: 'PAID', creationDate: iso(-6), pricingSummary: { total: { value: '66.50', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '65.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '5.00', currency: 'EUR' }, lineItems: [{ title: 'Baskets test ebay' }] }];
const PAYOUTS = [
  { entity_type: 'payout', type: 'credit', id: 1, entity_id: 'P1', amount: { amount: '20.0', currency_code: 'EUR' }, date: iso(-5), pending: false, title: 'x', subtitle: 'x' },
  { entity_type: 'payout', type: 'credit', id: 2, entity_id: 'P2', amount: { amount: '20.0', currency_code: 'EUR' }, date: iso(-5), pending: false, title: 'x', subtitle: 'x' },
];
// Le relevé inventé, en Windows-1252, séparateur « ; », avec un préambule comme le Crédit Agricole.
const RELEVE = Buffer.from([
  'Téléchargement du ' + jjmmaaaa(0), '', 'Date;Libellé;Débit euros;Crédit euros;',
  `${jjmmaaaa(-4)};VIREMENT EBAY S.A R.L. PAYOUT;;60,00;`,
  `${jjmmaaaa(-3)};VIREMENT VINTED UAB;;20,00;`,
  `${jjmmaaaa(-3)};VIREMENT VINTED UAB;;20,00;`,
  `${jjmmaaaa(-2)};CARTE BOULANGERIE CRÉTEIL;4,20;;`,
  `${jjmmaaaa(-1)};VIR SALAIRE EXEMPLE;;1 000,00;`,
].join('\r\n') + '\r\n', 'latin1');
const UBL = `<?xml version="1.0" encoding="UTF-8"?><Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:ID>INV-TEST-1</cbc:ID><cbc:IssueDate>${iso(-2).slice(0, 10)}</cbc:IssueDate><cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode><cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode><cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>Grossiste Fictif SAS</cbc:RegistrationName><cbc:CompanyID>123456789</cbc:CompanyID></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty><cac:LegalMonetaryTotal><cbc:TaxInclusiveAmount currencyID="EUR">300.00</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="EUR">300.00</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount currencyID="EUR">300.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>Lot de paires test</cbc:Name></cac:Item></cac:InvoiceLine></Invoice>`;

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const brancher = async (pg, rows, ecrits) => {
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, extra = {}) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...extra }, body: JSON.stringify(d) }).catch(() => {});
    const idEq = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
    if (req.method() === 'POST' && /\/rest\/v1\/app_data/.test(u)) {
      let corps = []; try { corps = JSON.parse(req.postData() || '[]'); } catch (_) {}
      const liste = Array.isArray(corps) ? corps : [corps];
      for (const x of liste) { if (!x || !x.id) continue; const i = rows.findIndex((r) => r.id === x.id); if (i >= 0) rows[i] = { ...rows[i], data: x.data }; else rows.push({ id: x.id, data: x.data }); ecrits.push(x.id); }
      return j(liste);
    }
    if (req.method() === 'PATCH' && idEq) {
      let corps = {}; try { corps = JSON.parse(req.postData() || '{}'); } catch (_) {}
      const i = rows.findIndex((r) => r.id === idEq);
      if (i < 0) return j([]);
      const g = /data->>rev=(eq\.(\d+)|is\.null)/.exec(u);
      const rev = rows[i].data && Number.isSafeInteger(rows[i].data.rev) ? rows[i].data.rev : null;
      if (g && (g[2] != null ? Number(g[2]) !== rev : rev != null)) return j([]);
      if (corps.data) rows[i] = { ...rows[i], data: corps.data };
      ecrits.push(idEq);
      return j([{ id: idEq }]);
    }
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sv = servir(rows.map((r) => ({ ...r, updated_at: auj.toISOString() })), u.replace(/[?&]owner=eq\.[^&]*/, (m) => (m[0] === '?' ? '?' : '')).replace('?&', '?').replace(/\+/g, ' ').replace(/#/g, '%23'), req.headers());
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': sv.range }, body: JSON.stringify(sv.body) }).catch(() => {});
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
};

const lire = (pg) => pg.evaluate(() => {
  const at = (s, a) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; };
  return {
    banque: !!document.querySelector('[data-banque]'), deposer: !!document.querySelector('[data-banque-deposer]'),
    releves: at('[data-banque-releves]', 'data-banque-releves'), apercu: at('[data-banque-apercu]', 'data-banque-apercu'),
    proposes: at('[data-banque-proposes]', 'data-banque-proposes'), plusieurs: at('[data-banque-plusieurs]', 'data-banque-plusieurs'), relies: at('[data-banque-relies]', 'data-banque-relies'),
    frecues: at('[data-frecues-n]', 'data-frecues-n'), reforme: !!document.querySelector('[data-reforme]'),
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  };
});
const attendre = async (pg, f, ms = 12000) => { const t0 = Date.now(); for (;;) { const r = await lire(pg); if (f(r) || Date.now() - t0 > ms) return r; await pg.waitForTimeout(250); } };

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, true], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false]]) {
      const nom = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`── ${nom}`);
      const rows = [
        { id: 'lbc_ventes', data: { ventes: {} } },
        { id: 'ebay_orders', data: { orders: EBAY } },
        { id: 'harvest_111_billing', data: { capturedAt: auj.toISOString(), payload: { balance: { amount: '0', currency_code: 'EUR' }, invoice_lines: PAYOUTS } } },
        { id: 'harvest_111_orders_sold', data: { capturedAt: auj.toISOString(), payload: { my_orders: [] } } },
      ];
      const ecrits = [];
      const ctx = await b.newContext({ viewport: vp, colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
      const pg = await ctx.newPage();
      pg.setDefaultTimeout(6000);
      const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, sombre);
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
      await brancher(pg, rows, ecrits);
      await pg.goto(`http://localhost:${PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
      await allerSegment(pg, 'factures');
      const r0 = await attendre(pg, (r) => r.banque && r.deposer, 25000);
      dit(r0.banque && r0.deposer, 'A la carte « Relevé bancaire » et son dépôt sont là');
      // (2 déc., lot argent-v2) « ce qui change » vit sous « En savoir plus » de la feuille Facturation électronique.
      await ouvrirFacturationElectronique(pg);
      const rRef = await attendre(pg, (r) => r.reforme, 10000);
      dit(rRef.reforme, 'E le bloc « ce qui change » est là (feuille Facturation électronique)');
      await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForFunction(() => !document.querySelector('[data-fe-feuille]'), null, { timeout: 8000 }).catch(() => {});
      // A. dépôt du relevé
      await pg.setInputFiles('[data-banque-fichier]', { name: 'releve-test.csv', mimeType: 'text/csv', buffer: RELEVE });
      const r1 = await attendre(pg, (r) => r.apercu === 'ok' || r.apercu === 'refus');
      dit(r1.apercu === 'ok', 'A la feuille d’aperçu s’ouvre (fichier lu)', r1.apercu);
      await pg.waitForTimeout(500);
      await pg.screenshot({ path: path.join(CAPT, `banque-apercu-${nom}.png`) });
      try { await pg.click('[data-banque-ranger]'); } catch (e) { dit(false, 'A « Ranger » se touche', e.message.slice(0, 80)); }
      const r2 = await attendre(pg, (r) => r.releves === '1' && r.proposes != null, 15000);
      const ligne = rows.find((x) => x.id === 'vrm_banque_releve');
      dit(r2.releves === '1' && ligne && ligne.data && ligne.data.lignes.length === 5, 'A le relevé est rangé (5 mouvements écrits)', `${r2.releves} · ${ligne ? ligne.data.lignes.length : 'aucune ligne'}`);
      // B. propositions
      const r3 = await attendre(pg, (r) => r.proposes === '1' && r.plusieurs === '2', 15000);
      dit(r3.proposes === '1', 'B le virement eBay est proposé (un seul)', r3.proposes);
      dit(r3.plusieurs === '2', 'B les deux virements Vinted de 20 € ⇒ « plusieurs », rien pré-choisi', r3.plusieurs);
      dit(r3.relies === '0' && !Object.keys((ligne && ligne.data.liens) || {}).length, 'B aucun lien sans son clic', r3.relies);
      await pg.evaluate(() => { const e = document.querySelector('[data-banque-proposes]'); if (e) e.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(CAPT, `banque-rapprochement-${nom}.png`), fullPage: false });
      try { await pg.click('[data-banque-relier]'); } catch (e) { dit(false, 'B « Relier » se touche', e.message.slice(0, 80)); }
      const r4 = await attendre(pg, (r) => r.relies === '1');
      const l2 = rows.find((x) => x.id === 'vrm_banque_releve');
      dit(r4.relies === '1' && Object.values(l2.data.liens || {}).filter((x) => x && x.versement === 'ebay:E9' && x.par === 'clic').length === 1, 'B après SON toucher : un lien, vers la commande eBay', r4.relies);
      // C. le même fichier une 2e fois
      await pg.setInputFiles('[data-banque-fichier]', { name: 'releve-test.csv', mimeType: 'text/csv', buffer: RELEVE });
      await attendre(pg, (r) => r.apercu === 'ok');
      try { await pg.click('[data-banque-ranger]'); } catch (_) {}
      await pg.waitForTimeout(1200);
      const l3 = rows.find((x) => x.id === 'vrm_banque_releve');
      dit(l3.data.lignes.length === 5 && l3.data.releves.length === 1, 'C le même fichier deux fois ⇒ refusé, rien en plus', `${l3.data.lignes.length} · ${l3.data.releves.length}`);
      // D. facture reçue
      await pg.setInputFiles('[data-frecues-fichier]', { name: 'facture.xml', mimeType: 'application/xml', buffer: Buffer.from(UBL) });
      const r5 = await attendre(pg, (r) => r.frecues === '1');
      const fr = rows.find((x) => x.id === 'vrm_factures_recues');
      dit(r5.frecues === '1' && fr && fr.data.factures[0].numero === 'INV-TEST-1' && fr.data.factures[0].ttc === 30000 && !fr.data.factures[0].achat, 'D la facture UBL est lue et rangée, sans lien', r5.frecues);
      await pg.evaluate(() => { const e = document.querySelector('[data-frecues]'); if (e) e.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(CAPT, `banque-factures-recues-${nom}.png`) });
      const r6 = await lire(pg);
      dit(r6.sw <= r6.cw + 1, 'E aucun débordement horizontal', `${r6.sw} / ${r6.cw}`);
      dit(!errs.length, 'E aucune erreur d’app', errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.message).slice(0, 200)); }
  finally { try { if (b) await b.close(); } catch (_) {} srv.close(); }
  console.log(ko ? `\n✗ banque-factures : ${ko} rouge(s) — captures dans ${CAPT}` : `\n✓ banque-factures : tout est vert — captures dans ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
