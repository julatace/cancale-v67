// ════════════════════════════════════════════════════════════════════════════
//  BANC : L'ENVOI eBAY « COMME VINTED » (1er déc., lot `ebay-envoi`)
//         node scripts/bancs/ebay-envoi.cjs   (après `npm run build` ; BANC_PORT, BANC_DIST, SHOTS)
//  Base INVENTÉE (design-passe : 3 comptes Vinted) + des commandes eBay inventées (n° au format d'eBay) :
//    12-34567-89001  à poster, étiquette reçue par e-mail, DÉJÀ imprimée (`vrm_ebay_imprimes`) ⇒ cochable, pas cochée d'office
//    12-34567-89002  à poster, sans étiquette ⇒ « Ajouter l'étiquette » : le PDF qui porte SON n° est rangé, la case s'allume
//    12-34567-89003  à poster, sans étiquette ⇒ le PDF d'une AUTRE commande est refusé, rien n'est écrit
//    12-34567-89004  expédiée, eBay dit LIVRÉE (`ActualDeliveryTime` rangé) ⇒ « Livrée »
//    12-34567-89005  expédiée il y a 20 jours, n° lu, rien de dit ⇒ « En route » (jamais « livrée » par un délai)
//  À 390 tactile (clair), 1512 clair et 1512 sombre :
//    1. À envoyer : les trois commandes à poster, une fois chacune ; 89001 cochable mais pas cochée d'office ;
//    2. détail de 89003 : « Ajouter l'étiquette » + le PDF d'une autre commande ⇒ refusé (aucune écriture) ;
//    3. détail de 89002 : le PDF qui porte SON n° ⇒ UNE écriture `email_bordebay_12-34567-89002`, puis la case cochable ;
//    4. En route : 89004 « Livrée », 89005 pas livrée ;
//    5. aucun débordement, aucune erreur de page. Captures dans SHOTS (dsf 2).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const { PDFDocument, StandardFonts } = require('pdf-lib');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ebay-envoi');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, maint = Date.now();
const iso = (dj) => new Date(maint + dj * J).toISOString();
const ID = (n) => '12-34567-8900' + n;
const cmd = (id, o = {}) => ({
  orderId: id, creationDate: o.cree || iso(-1), orderPaymentStatus: 'PAID', orderFulfillmentStatus: o.st || 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shippingCarrierCode: 'MONDIAL_RELAY', shipTo: { contactAddress: { countryCode: 'FR' } } } }],
  pricingSummary: { priceSubtotal: { value: '80.00', currency: 'EUR' }, deliveryCost: { value: '6.50', currency: 'EUR' }, total: { value: '86.50', currency: 'EUR' } },
  paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' }, buyer: { username: 'acheteur_' + id.slice(-1) },
  // Le MÊME titre partout : seule l'identité (n° de commande) distingue.
  lineItems: [{ lineItemId: 'L' + id, title: 'eBay Nike Air Max 1 bleu 44', sku: '', legacyItemId: '55' + id.slice(-1), quantity: 1, lineItemCost: { value: '80.00', currency: 'EUR' },
    lineItemFulfillmentInstructions: { shipByDate: iso(o.dj == null ? 2 : o.dj) } }],
  ...(o.x || {}),
});
const PDF_MAIL = Buffer.from('%PDF-1.4\n% etiquette inventee\n%%EOF\n').toString('base64');
async function pdfAvec(texte) {
  const d = await PDFDocument.create(); const p = d.addPage([283, 425]); const f = await d.embedFont(StandardFonts.Helvetica);
  p.drawText('MONDIAL RELAY', { x: 20, y: 380, size: 14, font: f }); p.drawText(texte, { x: 20, y: 350, size: 10, font: f }); p.drawText('Etiquette inventee pour le banc', { x: 20, y: 330, size: 8, font: f });
  return Buffer.from(await d.save());
}
function baseEbay() {
  const b = base();
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: maint - 60000, orders: [
    cmd(ID(1), { dj: 3 }), cmd(ID(2), { dj: 4 }), cmd(ID(3), { dj: 5, x: { totalMarketplaceFee: undefined } }),
    cmd(ID(4), { st: 'FULFILLED', cree: iso(-6), x: { fulfillmentHrefs: ['x'] } }), cmd(ID(5), { st: 'FULFILLED', cree: iso(-20), x: { fulfillmentHrefs: ['x'] } }),
  ] } });
  b.rows.push({ id: 'ebay_suivis', data: { capturedAt: maint, parCommande: {
    [ID(4)]: { suivis: [{ numero: '87654321', transporteur: 'MONDIAL_RELAY', expedieLe: iso(-5) }], n: 1, lusAt: iso(-1), livreLe: iso(-2), livLusAt: iso(-0.1) },
    [ID(5)]: { suivis: [{ numero: '87650000', transporteur: 'MONDIAL_RELAY', expedieLe: iso(-19) }], n: 1, lusAt: iso(-1), livLusAt: iso(-0.1) },
  } } });
  b.rows.push({ id: 'email_bordebay_' + ID(1), data: { type: 'etiquette-ebay', orderId: ID(1), pdfB64: PDF_MAIL, filename: 'e.pdf', receivedAt: iso(0) } });
  return b;
}
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
  const cles = [...document.querySelectorAll('[data-vn-rang], [data-vn-route], [data-tt-ligne]')].filter(vis).map((e) => e.getAttribute('data-vn-rang') || e.getAttribute('data-vn-route') || e.getAttribute('data-tt-ligne'));
  const de = (id) => { const e = [...document.querySelectorAll(`[data-vn-rang="${id}"], [data-tt-ligne="${id}"]`)].filter(vis)[0]; if (!e) return null;
    const c = e.querySelector('input'); const p = e.querySelector('[data-vt-prix]') || e.querySelector('[data-tt-col="prix"]');
    return { coche: c ? !c.disabled : null, cochee: c ? !!c.checked : null, prix: p ? p.textContent.replace(/\s+/g, ' ').trim() : (e.innerText.match(/\d+\s?€|—/g) || []).join('|') }; };
  const route = (id) => { const e = [...document.querySelectorAll(`[data-vn-route="${id}"], [data-tt-ligne="${id}"]`)].filter(vis)[0]; return e ? (e.getAttribute('data-vt-statut') || (e.querySelector('[data-vt-statut]') || { getAttribute: () => '' }).getAttribute('data-vt-statut') || e.innerText.replace(/\s+/g, ' ')) : null; };
  return { cles, c1: de('e:principal:12-34567-89001'), c2: de('e:principal:12-34567-89002'), c3: de('e:principal:12-34567-89003'), r4: route('e:principal:12-34567-89004'), r5: route('e:principal:12-34567-89005'), deb: document.documentElement.scrollWidth - innerWidth };
});
const ouvrirDetail = async (pg, id) => {
  // Le volet de détail se charge à la demande (1er toucher plus lent) : un second toucher si rien n'est venu.
  for (let i = 0; i < 2; i++) {
    await pg.locator(`[data-vn-rang="e:principal:${id}"], [data-tt-ligne="e:principal:${id}"] [data-tt-col="article"]`).first().click({ timeout: 8000, position: { x: 140, y: 20 } }).catch(() => {});
    if (await attendre(pg, (k) => !!document.querySelector(`[data-vn-detail-tete="${k}"]`) && !!document.querySelector('[data-vn-geste="deposer-etiquette"], [data-vn-geste="imprimer"]'), 15000, 'e:principal:' + id)) return true;
  }
  return false;
};
const fermer = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); };
const deposer = async (pg, fichier) => {
  const g = pg.locator('[data-vn-geste="deposer-etiquette"]').first();
  if (!(await g.count())) return false;
  const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null), g.click({ timeout: 8000 }).catch(() => {})]);
  if (!fc) return false;
  await fc.setFiles(fichier); return true;
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ebay-pdf-'));
  const bon = path.join(dir, 'etiquette-bonne.pdf'), mauvais = path.join(dir, 'etiquette-autre.pdf');
  fs.writeFileSync(bon, await pdfAvec('Commande eBay 12-34567-89002 - suivi 24681357'));
  fs.writeFileSync(mauvais, await pdfAvec('Commande eBay 12-34567-89099 - suivi 13572468'));
  try {
    for (const [W, sombre] of [[390, false], [1512, false], [1512, true]]) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── Ventes · ${nom}`);
      const b = baseEbay();
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, url: '/?tab=ventes', dsf: 2 });
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_ebay_imprimes', JSON.stringify({ '12-34567-89001': '2026-11-30T08:00:00.000Z' })); } catch (_) {} });
      // Les écritures de l'app : gardées (et rangées dans la base du banc pour la relecture).
      const ecrits = [];
      await pg.route('**/rest/v1/app_data**', async (r) => {
        const req = r.request();
        if (req.method() !== 'POST') return r.fallback();
        let corps = null; try { corps = JSON.parse(req.postData() || 'null'); } catch (_) { corps = null; }
        const L = Array.isArray(corps) ? corps : corps ? [corps] : [];
        for (const l of L) if (l && /^email_bordebay_/.test(String(l.id || ''))) { ecrits.push({ id: l.id, prefer: req.headers()['prefer'] || '', verifiee: l.data && l.data.verifiee, pdf: !!(l.data && l.data.pdfB64) }); b.rows.push({ id: l.id, data: l.data }); }
        return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(pg, () => !!document.querySelector('[data-vn-rang="e:principal:12-34567-89002"], [data-tt-ligne="e:principal:12-34567-89002"]'), 40000);
      await pg.waitForTimeout(1500);
      const m = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `envoyer-${nom}.png`) });
      const n = (id) => m.cles.filter((c) => c === 'e:principal:' + id).length;
      dit(n(ID(1)) === 1 && n(ID(2)) === 1 && n(ID(3)) === 1, 'À envoyer : les trois commandes à poster, une fois chacune (même titre, n° différents)', m.cles.filter((c) => /^e:/.test(c)));
      dit(m.c1 && m.c1.coche === true && m.c1.cochee === false, '89001 (étiquette déjà imprimée) : cochable, PAS recochée d\'office', m.c1);
      // (revu avec #1608) Le prix de la rangée = l'argent REÇU (80 € dus − 10 € de frais = 70 €), jamais le brut ; frais inconnus ⇒ « — ».
      dit(m.c1 && /70\s?€/.test(m.c1.prix) && !/80\s?€/.test(m.c1.prix) && m.c3 && /—/.test(m.c3.prix) && !/€/.test(m.c3.prix), 'prix de la rangée eBay : l\'argent reçu (70 €), frais inconnus ⇒ « — »', [m.c1 && m.c1.prix, m.c3 && m.c3.prix]);
      dit(m.c2 && m.c2.coche !== true && m.c3 && m.c3.coche !== true, '89002 et 89003 (sans étiquette) : case grisée', [m.c2, m.c3]);

      // Le PDF d'une AUTRE commande sur 89003 : refusé, rien n'est écrit.
      dit(await ouvrirDetail(pg, ID(3)), 'détail de 89003 ouvert');
      const g3 = await pg.evaluate(() => { const e = document.querySelector('[data-vn-geste="deposer-etiquette"]'); return e ? e.innerText.replace(/\s+/g, ' ') : null; });
      dit(g3 && /Ajouter l’étiquette/.test(g3) && /PDF pris sur eBay/.test(g3), 'le geste « Ajouter l\'étiquette · Le PDF pris sur eBay » est dans le détail', g3);
      await pg.screenshot({ path: path.join(SHOTS, `detail-ajouter-${nom}.png`) });
      dit(await deposer(pg, mauvais), 'le sélecteur de fichier s\'ouvre au toucher');
      const refus = await attendre(pg, () => /autre commande/.test(document.body.innerText), 10000);
      await pg.screenshot({ path: path.join(SHOTS, `refus-autre-commande-${nom}.png`) });
      dit(refus && !ecrits.some((e) => e.id === 'email_bordebay_12-34567-89003'), 'le PDF d\'une autre commande est REFUSÉ, dit, et rien n\'est écrit', ecrits);
      await fermer(pg);

      // Le bon PDF sur 89002 : UNE écriture, sous SON n° de commande, vérifiée, jamais écrasante ; la case s'allume.
      dit(await ouvrirDetail(pg, ID(2)), 'détail de 89002 ouvert');
      await deposer(pg, bon);
      await attendre(pg, () => /Étiquette rangée/.test(document.body.innerText), 10000);
      const e2 = ecrits.filter((e) => e.id === 'email_bordebay_12-34567-89002');
      dit(e2.length === 1 && e2[0].verifiee === true && e2[0].pdf && /ignore-duplicates/.test(e2[0].prefer) && ecrits.length === 1, 'le PDF qui porte SON n° : UNE écriture `email_bordebay_12-34567-89002`, « vérifiée », sans écraser', ecrits);
      await pg.waitForTimeout(800);
      await pg.screenshot({ path: path.join(SHOTS, `depot-ok-${nom}.png`) });
      await fermer(pg);
      const ok2 = await attendre(pg, () => { const e = [...document.querySelectorAll('[data-vn-rang="e:principal:12-34567-89002"], [data-tt-ligne="e:principal:12-34567-89002"]')][0]; const c = e && e.querySelector('input'); return !!(c && !c.disabled); }, 20000);
      const m2 = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `envoyer-apres-${nom}.png`) });
      dit(ok2 && m2.c2 && m2.c2.coche === true && m2.c3 && m2.c3.coche !== true, 'après le dépôt : 89002 cochable pour « Imprimer N bordereaux » ; 89003 toujours grisée', [m2.c2, m2.c3]);
      dit(m2.deb <= 1, 'aucun débordement horizontal', m2.deb);

      // En route : livrée PAR eBAY, et une expédiée ancienne jamais « livrée » par un délai.
      await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(3000);
      // Le segment « En route » : touché quand il est là, retouché si la liste n'a pas changé (machine chargée).
      const SEG = '[data-vn="ventes"] .n-segmente button, [data-vn="ventes"] .n-segmente [role="tab"], .n-vt-segment .n-segmente button, .n-vt-segment .n-segmente [role="tab"]';
      for (let i = 0; i < 3; i++) {
        await pg.locator(SEG).nth(1).waitFor({ timeout: 20000 }).catch(() => {});
        await pg.locator(SEG).nth(1).click({ timeout: 8000 }).catch(() => {});
        if (await attendre(pg, () => !!document.querySelector('[data-vn-route="e:principal:12-34567-89004"], [data-tt-ligne="e:principal:12-34567-89004"]'), 15000)) break;
      }
      await pg.waitForTimeout(800);
      const r = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `route-${nom}.png`) });
      dit(r.r4 && /livree|Livrée/.test(r.r4), '89004 : « Livrée » (dit par eBay)', r.r4);
      dit(r.r5 && !/livree|Livrée/.test(r.r5), '89005 : expédiée il y a 20 jours, rien de dit ⇒ pas « Livrée »', r.r5);
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 300)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} banc ebay-envoi : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
