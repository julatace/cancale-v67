// (31 déc. — Julien : « Je suis sur Vinted et ça me montre eBay ») VINTED ⇄ EBAY, DANS UN VRAI NAVIGATEUR : à chaque IMAGE, le site de ce qui est
// montré sur l'écran Ventes (la copie, l'aperçu du toucher, l'écran vrai) est celui de l'espace ouvert. À froid (aucune copie), à chaud (chacun
// la sienne, prête au toucher), app rouverte, et hors ligne. Base INVENTÉE ; rien ne sort.
//   BANC_DIST=<dist> [LARGEURS=390] [CAPTURES=<dossier>] node scripts/bancs/copie-aller-retour.cjs
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.BANC_LENT) process.env.BANC_LENT = '400';
process.env.BANC_DESIGN_V2 = 'defaut';
const P = require('./design-passe.cjs'); 
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
// Les ventes Vinted s'appellent « VINTSEUL … », les commandes eBay « EBAYSEUL … » (la même base que le banc espace-site-impose).
const { base } = P;
const T0 = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString();
const eur = (v) => ({ value: String(v), currency: 'EUR' });
const N_EBAY = 6;
const commande = (i, livraison, plus = {}) => ({ orderId: `07-22222-0000${i}`, creationDate: iso(T0 - (1 + i) * J), orderPaymentStatus: 'PAID', orderFulfillmentStatus: livraison, buyer: { username: 'acheteur_' + i },
  lineItems: [{ sku: 'VRM-' + (900 + i), title: `EBAYSEUL article ${i}`, quantity: 1, legacyItemId: '22000000000' + i }],
  pricingSummary: { total: eur('60.00'), priceSubtotal: eur('55.00') }, paymentSummary: { totalDueSeller: eur('57.00'), payments: [{ paymentStatus: 'PAID', amount: eur('60.00') }] }, totalMarketplaceFee: eur('3.00'), ...plus });
function donnees() {
  const b = base();
  const renomme = (o) => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (['title', 'item_title', 'titre', 'article'].includes(k) && typeof o[k] === 'string' && o[k]) o[k] = 'VINTSEUL ' + o[k]; else renomme(o[k]); } };
  for (const r of b.rows) if (/^(harvest_|email_)/.test(r.id)) renomme(r.data);
  b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  const at = iso(T0);
  Object.assign(b.main[0].data, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' } });
  delete b.main[0].data.vrm_barres; delete b.main[0].data.vrm_onglets_barre;
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { capturedAt: at, items: [] } },
    { id: 'ebay_orders', data: { capturedAt: at, orders: [commande(0, 'NOT_STARTED'), commande(1, 'NOT_STARTED'), commande(2, 'FULFILLED'), commande(3, 'FULFILLED'),
      commande(4, 'NOT_STARTED', { cancelStatus: { cancelState: 'CANCELED' } }), commande(5, 'FULFILLED', { orderPaymentStatus: 'FULLY_REFUNDED' })] } });
  return b;
}
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number), CAP = process.env.CAPTURES || '';
const sonde = () => { window.__vus = []; let der = '';
  const f = () => { try {
    const vis1 = (e) => { if (!e || !e.getClientRects().length || e.closest('[hidden],.vrm-attente-cache,[data-ecran-cache]')) return false; const r = e.getBoundingClientRect(); return r.height > 2 && r.bottom > 0 && r.top < innerHeight; };
    const esp = ((document.querySelector('[data-barre-espace]:not([data-copie-ecran] *)') || {}).getAttribute || (() => '')).call(document.querySelector('[data-barre-espace]:not([data-copie-ecran] *)'), 'data-barre-espace') || (document.querySelector('[data-n-laterale] [data-espace-site][aria-current="page"]') || { getAttribute: () => '' }).getAttribute('data-espace-site') || '';
    const S = new Set(); for (const c of [document.querySelector('#root'), document.getElementById('vrm-apercu'), document.getElementById('vrm-demarrage')]) { if (!c || !/(VINT|EBAY)SEUL/.test(c.textContent)) continue; const w = document.createTreeWalker(c, 4);
      for (let n = w.nextNode(); n; n = w.nextNode()) { const m = /(VINT|EBAY)SEUL/.exec(n.nodeValue); if (!m) continue; const e = n.parentElement; if (!vis1(e)) continue; S.add((e.closest('[data-apercu-instant]') ? 'aperçu' : e.closest('[data-copie-ecran]') ? 'copie' : 'vrai') + ':' + (m[1] === 'VINT' ? 'vinted' : 'ebay')); } }
    const L = [...S].sort();
    const s = JSON.stringify([esp, L]); if (s !== der) { der = s; window.__vus.push([Math.round(performance.now()), window.__etape || '', esp, L]); } } catch (_) {} requestAnimationFrame(f); }; requestAnimationFrame(f); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r)); let ko = 0; const dire = (ok, m) => { console.log((ok ? '✅ ' : '❌ ') + m); if (!ok) ko++; };
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  for (const W of LARGEURS) { const tel = W < 600;
    const o = await P.ouvrir(nav, { W, sombre: true, b: donnees(), url: '/manifest.webmanifest' }); const pg = o.pg;
    try {
      await pg.addInitScript(sonde); const URL = `http://localhost:${P.PORT}/`; const repere = tel ? '[data-n-onglets] [data-nav-entree="ebay"]' : '[data-n-laterale] [data-espace-site="ebay"]';
      const calme = async (ms) => pg.waitForTimeout(ms);
      const aller = async (site, onglet, nom, attente) => { await pg.evaluate((n) => { window.__etape = n; }, nom);
        const toucher = async (sel) => { const l = pg.locator(sel).filter({ visible: true }).first(); await l.waitFor({ timeout: 20000 }); await (tel ? l.tap() : l.click()); };
        if (tel) { const ret = pg.locator('[data-esp-retour]').filter({ visible: true }).first(); if (await ret.count()) { await ret.tap(); await calme(900); } await toucher(`[data-n-onglets] [data-nav-entree="${site}"]`); await calme(700); await toucher(`[data-n-onglets][data-barre-espace="${site}"] [data-nav-entree="${onglet}"]`); }
        else await pg.evaluate((q) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })), site === 'ebay' ? '?tab=plat_ebay&section=ventes' : '?tab=plat_vinted&section=ventes');   // à l'ordinateur la colonne replie l'autre site : le même `setTab`, sans l'aperçu (téléphone seulement)
        const t = await pg.evaluate(() => performance.now());
        if (CAP) { await calme(120); await pg.screenshot({ path: path.join(CAP, `ar-${W}-${nom.replace(/\W+/g, '-')}.png`) }).catch(() => {}); }
        await calme(attente); return t; };
      const juger = async (nom, site) => { const v = (await pg.evaluate(() => window.__vus)).filter((x) => x[1] === nom && x[2] === site); const faux = v.filter((x) => x[3].some((y) => y.split(':')[1] !== site)); const ex = v.some((x) => x[3].some((y) => y === 'vrai:' + site)); const cop = v.some((x) => x[3].some((y) => /^(copie|aperçu)/.test(y)));
        dire(!faux.length && ex, `${W} · ${nom} : ${faux.length ? 'MONTRÉ ' + JSON.stringify(faux[0]) : ex ? 'toujours ' + site + (cop ? ' (sa copie d\'abord)' : '') : 'écran vrai jamais atteint ' + JSON.stringify(v.slice(-2))}`); return cop; };
      await pg.goto(URL, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector(repere, { timeout: 90000, state: 'attached' }); await calme(6000);
      await aller('ebay', 'commandes', 'froid eBay', 9000); await juger('froid eBay', 'ebay');
      await aller('vinted', 'ventes', 'froid Vinted', 9000); await juger('froid Vinted', 'vinted');
      await aller('ebay', 'commandes', 'retour eBay', 7000); await juger('retour eBay', 'ebay');
      for (const [nom, hl] of [['rouverte', false], ['hors ligne', true]]) {
        if (hl) { await o.ctx.setOffline(true); await calme(1500); } else { await pg.goto(URL + '?tab=journee', { waitUntil: 'commit' }); await pg.waitForSelector(repere, { timeout: 90000, state: 'attached' }); await pg.waitForFunction(() => !document.getElementById('vrm-demarrage'), null, { timeout: 60000 }); await calme(2500); }
        await aller('vinted', 'ventes', nom + ' Vinted', 8000); const c1 = await juger(nom + ' Vinted', 'vinted'); if (!hl) { await pg.goto(URL + '?tab=journee', { waitUntil: 'commit' }); await pg.waitForSelector(repere, { timeout: 90000, state: 'attached' }); await pg.waitForFunction(() => !document.getElementById('vrm-demarrage'), null, { timeout: 60000 }); await calme(2500); } await aller('ebay', 'commandes', nom + ' eBay', 8000); const c2 = await juger(nom + ' eBay', 'ebay');
        if (!hl) dire(c1 && c2, `${W} · app rouverte : chaque site montre SA copie au toucher (sinon ce banc ne prouve rien)`); }
    } catch (e) { dire(false, `${W} · le banc a échoué : ${String(e.message || e).slice(0, 220)}`); if (CAP) await pg.screenshot({ path: path.join(CAP, `ar-${W}-echec.png`) }).catch(() => {}); }
    await o.ctx.close().catch(() => {});
  }
  await nav.close(); P.srv.close(); console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();
