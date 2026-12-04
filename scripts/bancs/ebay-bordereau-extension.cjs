// ════════════════════════════════════════════════════════════════════════════
//  BANC : LE BORDEREAU eBAY RÉCUPÉRÉ PAR L'EXTENSION, DANS COLIS (4 déc., chantier F3 `bordereau-ebay`, ext. 5.528)
//         node scripts/bancs/ebay-bordereau-extension.cjs   (après `npm run build` ; BANC_PORT, BANC_DIST, SHOTS)
//  §2.8 : l'acheteur a payé le port à eBay, eBay fournit l'étiquette ; VRM la RÉCUPÈRE, ne l'achète jamais.
//  Base INVENTÉE (design-passe) + trois commandes eBay inventées, à poster :
//    A  12-34567-89001  étiquette rangée par l'EXTENSION (`ebay_label_…`)      ⇒ cochable, « Imprimer » lit CETTE ligne
//    B  12-34567-89002  aucune étiquette                                       ⇒ grisée ; « Récupérer le bordereau »
//    C  12-34567-89003  e-mail ET extension                                    ⇒ l'e-mail d'abord
//  Le pont de l'extension est simulé dans la page (version 5.528.0, ou 5.521.0 « sans la capacité »).
//  Il exige, à 390 tactile et 1512 :
//    1. A et C cochables (l'étiquette de l'extension compte comme celle de l'e-mail), B grisée ;
//    2. « Imprimer » sur A lit `ebay_label_12-34567-89001`, sur C `email_bordebay_12-34567-89003` ;
//    3. B : « Récupérer le bordereau » envoie `etiquetteEbay` pour CE n° (domaine eBay.fr), jamais pour A ou C ;
//       quand l'extension a rangé la ligne, B devient cochable sans recharger ;
//    4. extension 5.521 (sans `etiquetteebay`) : aucun bouton « Récupérer » (le lien vers eBay reste) ;
//    5. aucun débordement, aucune erreur de page. Captures dans SHOTS.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ebay-bordereau-extension');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, maint = Date.now();
const iso = (dj) => new Date(maint + dj * J).toISOString();
const PDF = Buffer.from('%PDF-1.4\n% etiquette inventee\n%%EOF\n').toString('base64');
const A = '12-34567-89001', B = '12-34567-89002', C = '12-34567-89003';
const cle = (o) => 'e:principal:' + o;
const cmd = (id, dj) => ({
  orderId: id, creationDate: iso(-1), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shippingCarrierCode: 'MONDIAL_RELAY', shipTo: { contactAddress: { countryCode: 'FR' } } } }],
  pricingSummary: { priceSubtotal: { value: '80.00', currency: 'EUR' }, deliveryCost: { value: '6.50', currency: 'EUR' }, total: { value: '86.50', currency: 'EUR' } },
  paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' }, buyer: { username: 'acheteur_' + id.slice(-1) },
  lineItems: [{ lineItemId: 'L' + id, title: 'eBay Nike Air Max 1 bleu 44', sku: '', legacyItemId: '55' + id.slice(-1), quantity: 1, lineItemCost: { value: '80.00', currency: 'EUR' },
    lineItemFulfillmentInstructions: { shipByDate: iso(dj) } }],
});
function baseEbay() {
  const b = base();
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: maint - 60000, orders: [cmd(A, 3), cmd(B, 4), cmd(C, 5)] } });
  b.rows.push({ id: 'ebay_label_' + A, data: { type: 'etiquette-ebay', source: 'extension', orderId: A, pdfB64: PDF, filename: 'a.pdf', capturedAt: maint } });
  b.rows.push({ id: 'email_bordebay_' + C, data: { type: 'etiquette-ebay', orderId: C, pdfB64: PDF, filename: 'c.pdf', receivedAt: iso(0) } });
  b.rows.push({ id: 'ebay_label_' + C, data: { type: 'etiquette-ebay', source: 'extension', orderId: C, pdfB64: PDF, filename: 'c2.pdf', capturedAt: maint } });
  return b;
}
// Le pont de l'extension, simulé. `etiquetteEbay` : accepté, puis l'extension « range » la ligne (dans la base du banc,
// `__bancRanger`) et dit « fait » par un évènement `cmd` (comme `majCmd`).
const PONT = ({ version }) => {
  window.__cmds = [];
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version, id: 'ext-banc' });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, ext: 'ext-banc', vrm: { ok: true, connecte: true, email: '' }, vinted: null, cmds: {} } });
    if (d.__vmr === 'cmd') {
      const c = Object.fromEntries(Object.entries(d).filter(([k]) => !['__vmr', 'reqId'].includes(k)));
      window.__cmds.push(c);
      if (d.cmd !== 'etiquetteEbay') { post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: false, code: 'inconnue', raison: 'commande inconnue' } }); return; }
      const jobId = 'etiqebay:' + d.orderId;
      post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, jobId, etape: 'file', apprendre: false } });
      setTimeout(() => Promise.resolve(window.__bancRanger && window.__bancRanger(String(d.orderId))).then(() =>
        post({ __vmr: 'evt', evt: { type: 'cmd', jobId, etape: 'fait', at: Date.now() } })), 700);
    }
  });
  post({ __vmr: 'ready', version, id: 'ext-banc' });
};
const lire = (pg, cles) => pg.evaluate((cles) => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
  const de = (id) => { const e = [...document.querySelectorAll(`[data-vn-rang="${id}"], [data-tt-ligne="${id}"]`)].filter(vis)[0]; if (!e) return null;
    const c = e.querySelector('input'); return { coche: c ? !c.disabled : null }; };
  return { r: Object.fromEntries(cles.map((k) => [k, de(k)])), deb: document.documentElement.scrollWidth - innerWidth };
}, cles);
const ouvrirDetail = async (pg, k) => {
  await pg.locator(`[data-vn-rang="${k}"], [data-tt-ligne="${k}"] [data-tt-col="article"]`).first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1200);
};
const fermer = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.goBack().catch(() => {}); await pg.waitForTimeout(800); };
const visible = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length > 0), sel);

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const [W, version] of [[390, '5.528.0'], [1512, '5.528.0'], [1512, '5.521.0']]) {
      const sansCap = version !== '5.528.0';
      console.log(`\n── Colis · ${W} · extension ${version}`);
      const b = baseEbay();
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=ventes' });
      const lus = [];
      pg.on('request', (q) => { const u = decodeURIComponent(q.url()); const m = /id=eq\.((?:email_bordebay_|ebay_label_)[0-9-]+)/.exec(u); if (m && /pdfB64|data/.test(u)) lus.push(m[1]); });
      await pg.exposeFunction('__bancRanger', (o) => { b.rows.push({ id: 'ebay_label_' + o, data: { type: 'etiquette-ebay', source: 'extension', orderId: o, pdfB64: PDF, filename: 'b.pdf', capturedAt: Date.now() } }); return true; });
      await pg.addInitScript(PONT, { version });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(pg, (k) => !!document.querySelector(`[data-vn-rang="${k}"], [data-tt-ligne="${k}"]`), 40000, cle(A));
      await attendre(pg, (k) => { const e = document.querySelector(`[data-vn-rang="${k}"] input, [data-tt-ligne="${k}"] input`); return !!e && !e.disabled; }, 15000, cle(A));
      await pg.waitForTimeout(1000);
      const m = await lire(pg, [cle(A), cle(B), cle(C)]);
      await pg.screenshot({ path: path.join(SHOTS, `colis-${W}-${version}.png`) });
      dit(m.r[cle(A)] && m.r[cle(A)].coche === true, 'A (étiquette rangée par l’extension) : cochable pour « Imprimer N »', m.r);
      dit(m.r[cle(C)] && m.r[cle(C)].coche === true, 'C (e-mail et extension) : cochable', m.r);
      dit(m.r[cle(B)] && m.r[cle(B)].coche !== true, 'B (aucune étiquette) : grisée', m.r);
      dit(m.deb <= 1, 'aucun débordement horizontal', m.deb);
      if (!sansCap) {
        // 2. « Imprimer » lit LA ligne qui porte le PDF.
        for (const [o, id] of [[A, 'ebay_label_' + A], [C, 'email_bordebay_' + C]]) {
          await ouvrirDetail(pg, cle(o));
          lus.length = 0;
          await pg.locator('[data-vn-geste="imprimer"]').first().click({ timeout: 6000 }).catch(() => {});
          await attendre(pg, () => false, 2500);
          dit(lus.includes(id) && lus.every((x) => x === id), `« Imprimer » sur ${o === A ? 'A' : 'C'} lit ${id}`, lus);
          dit(!(await visible(pg, '[data-vn-geste="recuperer-ebay"]')), `${o === A ? 'A' : 'C'} : pas de « Récupérer le bordereau » (il est déjà là)`);
          await fermer(pg);
          for (const p of pg.context().pages()) if (p !== pg) await p.close().catch(() => {});
          if (!(await pg.locator(`[data-vn-rang="${cle(B)}"], [data-tt-ligne="${cle(B)}"]`).count())) { await pg.goto(`http://localhost:${PORT}/?tab=ventes`); await pg.waitForTimeout(4000); }
        }
      }
      // 3. / 4. B
      await ouvrirDetail(pg, cle(B));
      const aBouton = await visible(pg, '[data-vn-geste="recuperer-ebay"]');
      const lien = await pg.evaluate(() => { const a = document.querySelector('[data-vn-geste="lien"]'); return a ? (a.getAttribute('href') || (a.querySelector('a') || { getAttribute: () => '' }).getAttribute('href')) : null; });
      await pg.screenshot({ path: path.join(SHOTS, `detail-B-${W}-${version}.png`) });
      if (sansCap) {
        dit(!aBouton, 'extension 5.521 (sans la capacité) : aucun « Récupérer le bordereau »');
        dit(lien && /ebay\.fr\/ship\/single\/12-34567-89002$/.test(lien), 'le lien vers la page d’expédition eBay reste', lien);
      } else {
        dit(aBouton, 'B : « Récupérer le bordereau » est là (extension 5.528)');
        await pg.locator('[data-vn-geste="recuperer-ebay"]').first().click({ timeout: 6000 }).catch(() => {});
        await attendre(pg, () => (window.__cmds || []).some((c) => c.cmd === 'etiquetteEbay'), 8000);
        await pg.waitForTimeout(1500);
        const cmds = await pg.evaluate(() => (window.__cmds || []).filter((c) => c.cmd === 'etiquetteEbay'));
        dit(cmds.length === 1 && cmds[0].cmd === 'etiquetteEbay' && cmds[0].orderId === B && cmds[0].domaine === 'www.ebay.fr', 'la commande `etiquetteEbay` part pour CE n° de commande, une fois', cmds);
        await fermer(pg);
        if (!(await pg.locator(`[data-vn-rang="${cle(B)}"], [data-tt-ligne="${cle(B)}"]`).count())) { await pg.goto(`http://localhost:${PORT}/?tab=ventes`); await pg.waitForTimeout(4000); }
        const devenu = await attendre(pg, (k) => { const e = document.querySelector(`[data-vn-rang="${k}"] input, [data-tt-ligne="${k}"] input`); return !!e && !e.disabled; }, 20000, cle(B));
        await pg.screenshot({ path: path.join(SHOTS, `apres-${W}.png`) });
        dit(devenu, 'B devient cochable dès que l’extension a rangé son étiquette');
      }
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 300)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} banc ebay-bordereau-extension : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
