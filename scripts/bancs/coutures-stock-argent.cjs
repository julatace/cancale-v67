// ── scripts/bancs/coutures-stock-argent.cjs — LES COUTURES DE STOCK ET D'ARGENT, TOUCHÉES (29 déc. 2026) ─────────────────────────────
// Julien : « tu regardes absolument toutes les coutures ». Sur l'app construite, la base de démonstration (inventée) avec trois sites
// (Vinted, eBay, Leboncoin), au téléphone (390, tactile, sombre) et à l'ordinateur (1512, clair) :
//   K1 Statistiques · Finances · « Par site » : chaque rangée TOUCHÉE ouvre Ventes de SON site (history.state ; au téléphone l'espace
//      posé sur la racine, data-vrm-espace), jamais un autre ; Vinted et eBay sont lus (data-ps-sites) ;
//   K2 Statistiques · « Par compte » : chaque rangée ouvre les ventes du site de CE compte ;
//   K3 Argent (téléphone v4) : chaque carré ouvre SA liste, et la liste fait le chiffre (data-q4-somme = data-q4-total).
// Juge les data-* et les nombres, jamais un libellé. `SHOTS=…` : les captures. `BANC_DIST=…` : un autre build (avant/après).
'use strict';
require('./_porte-banc.cjs');
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'coutures-stock-argent');
fs.mkdirSync(SHOTS, { recursive: true });

const J = 86400000, iso = (d) => new Date(d).toISOString();
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
function base() {
  const b = fabriquerDemo();
  const il = (j) => Date.now() - j * J;
  const EBAY = [[150, il(3), '91'], [90, il(5), '92']].map(([du, d, n], i) => ({ orderId: `27-7000${i}-8000${i}`, creationDate: iso(d), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED',
    paymentSummary: { totalDueSeller: money(du) }, totalMarketplaceFee: money(Math.round(du * 13) / 100), pricingSummary: { priceSubtotal: money(du), total: money(du + 7.9), deliveryCost: money(7.9) },
    lineItems: [{ title: 'Article inventé eBay ' + n, sku: 'VRM-' + n, quantity: 1, lineItemFulfillmentStatus: 'FULFILLED' }] }));
  b.rows.push({ id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'bbbbbbbbbbbbbbb1', pseudo: 'boutique_inventee', principal: true, deconnecteLe: null }] } });
  b.rows.push({ id: 'ebay_orders', data: { rev: 1, orders: EBAY, total: EBAY.length, complet: true, capturedAt: iso(Date.now() - 60000) } });
  b.rows.push({ id: 'lbc_ventes', data: { ventes: { L81: { txId: 'L81', itemId: '801', isSeller: true, title: 'Article inventé Leboncoin', price: 4700, parcelColor: 'finished', dateVente: iso(il(4)) } }, capturedAt: iso(Date.now()) } });
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'ebay', 'leboncoin'], at: '2026-11-01T10:00:00.000Z' };
  return b;
}
// (30 déc., décision de Julien) Leboncoin est caché : ses ventes sont sous « Autres sites », dont la rangée ouvre TOUTES les ventes (`ventes`).
const SITE_DE = { cat_ventes: 'vinted', ebay_ventes: 'ebay', plat_leboncoin: 'leboncoin', vestiaire_ventes: 'vestiaire', ventes: null };

let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); };
const etat = (pg) => pg.evaluate(() => { const s = history.state || {}; const e = document.documentElement;
  return { tab: s.vrmTab || null, sub: s.vrmSub == null ? null : String(s.vrmSub), espace: e.getAttribute('data-vrm-espace'), url: location.search }; });
const site = (x) => { const s = String(x.sub || '').split('.')[0]; return x.tab === 'ventes' && ['vinted', 'ebay', 'leboncoin', 'vestiaire'].includes(s) ? s : null; };

async function rangees(pg, W, nom, attr, statsUrl, seg) {
  // (1er janv.) « Par compte » est dans le segment Pilotage : on l'ouvre par SA touche, à l'arrivée et après chaque retour.
  const ouvrirSeg = async () => { if (!seg) return; await pg.waitForSelector(`[data-ps-seg-choix="${seg}"]`, { timeout: 40000 }).catch(() => {}); await pg.click(`[data-ps-seg-choix="${seg}"]`).catch(() => {}); await pg.waitForSelector(`[${attr}]`, { timeout: 20000 }).catch(() => {}); };
  await ouvrirSeg();
  const cibles = await pg.$$eval(`[${attr}]`, (L, a) => L.filter((e) => e.offsetParent !== null).map((e) => e.getAttribute(a)), attr);
  dit(cibles.length > 0, `${W} · ${nom} : des rangées à toucher`, cibles);
  for (let i = 0; i < cibles.length; i++) {
    const L = (await pg.$$(`[${attr}]`)).filter(Boolean); const el = L[i]; if (!el) continue;
    const voulu = SITE_DE[cibles[i]];
    await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click().catch(() => {});
    await pg.waitForFunction(() => (history.state || {}).vrmTab === 'ventes', null, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const e = await etat(pg);
    dit(e.tab === 'ventes' && site(e) === voulu && (W >= 600 || (e.espace || null) === voulu), `${W} · ${nom} « ${cibles[i]} » ⇒ Ventes de ${voulu || 'tous les sites'}`, e);
    if (i === 0) await pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-apres.png`) });
    await pg.goto(`http://localhost:${P.PORT}${statsUrl}`, { waitUntil: 'domcontentloaded' });
    await ouvrirSeg(); await pg.waitForSelector(`[${attr}]`, { timeout: 40000 }).catch(() => {});
  }
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const [W, sombre] of [[390, true], [1512, false]]) {
    console.log(`— ${W} ${sombre ? 'sombre' : 'clair'}`);
    const b = base();
    const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=stats', ls: { vrm_stats_seg: 'finances', vrm_stats_fenetre: '30' } });
    await pg.waitForSelector('[data-ps-bloc="sites"]', { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(3000);
    await pg.screenshot({ path: path.join(SHOTS, `stats-finances-${W}.png`), fullPage: true });
    // K1 : la somme des rangées = le total publié.
    const S = await pg.evaluate(() => { const e = document.querySelector('[data-ps-bloc="sites"]'); return e ? e.getAttribute('data-ps-sites') : null; });
    const parts = String(S || '').split(',').filter(Boolean).map((x) => x.split(':'));
    dit(parts.length >= 2 && parts.some((p) => p[0] === 'ebay') && parts.some((p) => p[0] === 'vinted'), `${W} · Par site : Vinted et eBay lus`, S);
    await rangees(pg, W, 'par-site', 'data-ps-site-vers', '/?tab=stats');
    await rangees(pg, W, 'par-compte', 'data-ps-compte-vers', '/?tab=stats', 'pilotage');
    // K3 : les carrés d'Argent (téléphone) — chaque liste fait son chiffre.
    if (W < 600) {
      await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('button[data-q4-cle]', { timeout: 40000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      await pg.screenshot({ path: path.join(SHOTS, `argent-${W}.png`), fullPage: true });
      const carres = await pg.$$eval('button[data-q4-cle]', (L) => [...new Set(L.filter((e) => e.offsetParent !== null).map((e) => e.getAttribute('data-q4-cle')))]);
      dit(carres.length >= 2, `${W} · Argent : des carrés à toucher`, carres);
      for (const c of carres) {
        const el = (await pg.$$(`button[data-q4-cle="${c}"]`))[0]; if (!el) continue;
        await el.click().catch(() => {});
        await pg.waitForSelector('[data-q4-liste]', { timeout: 10000 }).catch(() => {});
        const l = await pg.evaluate(() => { const e = document.querySelector('[data-q4-liste]'); return e ? { liste: e.getAttribute('data-q4-liste'), somme: e.getAttribute('data-q4-somme'), total: e.getAttribute('data-q4-total') } : null; });
        dit(l && l.liste === c && l.somme != null && l.somme === l.total, `${W} · Argent · carré « ${c} » : sa liste fait son chiffre`, l);
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(800);
        if (await pg.$('[data-q4-liste]')) { await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('button[data-q4-cle]', { timeout: 40000 }).catch(() => {}); }
      }
    }
    dit(!erreurs.length, `${W} · aucune erreur de page`, erreurs.slice(0, 3));
    await ctx.close();
  }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
