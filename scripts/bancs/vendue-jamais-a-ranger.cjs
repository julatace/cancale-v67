// Banc : « UNE PAIRE VENDUE N'EST JAMAIS À RANGER » (4 déc. 2026) — données INVENTÉES (dépôt public).
//
// Julien : « ne me propose plus comme articles à ranger des articles que j'ai vendus, c'est un peu bête ».
// Base : N°1 rangé en ligne ; N°5 en ligne sur Vinted, sans case (le témoin : À RANGER) ; N°6 encore « en ligne » sur
// Vinted mais VENDU sur Leboncoin (annonce reliée à la main, `vrm_lbc_liens`) ; N°7 remis au stock à la main
// (`vrm_stock_garder`) puis VENDU sur eBay (SKU VRM-7) ; N°3 vendu et déjà rangé (il GARDE sa case).
// `vrm_stock_vendus` = { 6, 7, 3 } (la publication de Ma journée, par identité).
// Pour chaque rendu (390 tactile, 1512 souris ; nouveau design puis l'ancien) :
//   V1  « Ranger » (séance) ne compte que le N°5 (`data-sr-lancer` = 1) ; la liste « À ranger » n'a ni le 6 ni le 7 ; le 6
//       (vendu, sans case) est dans « Vendues, sans case », jamais dans « Dans une case » ;
//   V2  ancien design : la bande « À ranger » (`data-a-ranger`) = { 5 }, et son chiffre (`data-stock-n-a-ranger`) = 1 ;
//   V4  toucher la N°6 (vendue, sans case) ouvre SA feuille : la paire en grand, « Où est-elle ? On ne sait pas. » ;
//   V3  le N°3 vendu garde SA case (mA:2) ; `vrm_slots` et le pool des N° inchangés (rien déplacé, aucun N° changé) ;
//   Q   aucune erreur de page.
// Preuve : `BANC_DIST=<build d'origin/main>` ⇒ rouge ; chaque filtre « vendue » retiré (Stock.jsx `aRanger`, StockV2.jsx
// `nonRangeesVives`, le compte `nVenduesSansCase`) ⇒ rouge. Lancer : BANC_PORT=8973 node scripts/bancs/vendue-jamais-a-ranger.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

const MOD = { 1: 'Nike Air Max 90 noire 42', 3: 'Salomon XT-6 grise 43', 5: 'Asics Gel-Kayano 14 argent 44', 6: 'Nike Dunk Low panda 42', 7: 'Puma Speedcat rouge 39' };
const NUMEROS = Object.fromEntries(Object.entries(MOD).map(([n, t]) => [String(7000 + Number(n)), { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 20 * J) }]));
const MAIN = {
  vinted_annonce_numeros: NUMEROS,
  vinted_used_numeros: ['1', '3', '5', '6', '7'],
  vrm_meubles: [{ id: 'mA', name: 'Étagère entrée', cols: 4, rows: 2 }],
  vrm_slots: { '1': { m: 'mA', i: 0 }, '3': { m: 'mA', i: 2 } },
  vrm_lbc_liens: { L66: '6' },
  vrm_stock_garder: { '7': { at: iso(AUJ - 5 * J) } },
  vrm_stock_vendus: { nums: ['6', '7', '3'], at: AUJ },
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const enLigne = ['1', '5', '6'].map((n) => ({ id: 7000 + Number(n), title: MOD[n], is_closed: false, is_hidden: false, is_draft: false, price: { amount: '80.0', currency_code: 'EUR' }, photo: null, description: '' }));
const ligneEbay = { lineItemId: 'li7', legacyItemId: '9007', sku: 'VRM-7', title: MOD[7], quantity: 1, lineItemCost: { value: '90.00', currency: 'EUR' } };
const ROWS = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: enLigne.length, payload: { items: enLigne } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  { id: 'ebay_orders', data: { capturedAt: AUJ - 3600e3, orders: [{ orderId: 'E-7', creationDate: iso(AUJ - 2 * J), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', lineItems: [ligneEbay], pricingSummary: { total: { value: '90.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' } }] } },
  { id: 'lbc_ventes', data: { ventes: { T66: { txId: 'T66', itemId: 'L66', isSeller: true, title: MOD[6], price: 9000, dateVente: iso(AUJ - J), stepStatus: 'validation', stepLabel: 'Paiement effectué', account: 'lbc-banc' } } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const PORT = Number(process.env.BANC_PORT) || 0;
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

async function rendre(b, port, { tel, v2 }) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m, v2 }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    localStorage.setItem('vrm_design_v2', v2 ? '1' : '0'); localStorage.setItem('vrm_banc_dom_ancien', v2 ? '' : '1');
    localStorage.setItem('vrm_stock_v2_vue', 'articles'); localStorage.removeItem('vrm_stock_statut');
  } catch (_) {} }, { m: MAIN, v2 });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  // L'écran est là quand le témoin N°5 est proposé à ranger (l'une ou l'autre forme).
  await pg.waitForSelector(v2 ? '[data-sr-lancer], [data-sr-groupe="aranger"]' : '[data-a-ranger]', { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
}

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const tel of [true, false]) for (const v2 of [true, false]) {
      const nom = `${tel ? '390' : '1512'} ${v2 ? 'design actuel' : 'ancien design'}`;
      const r = await rendre(b, port, { tel, v2 });
      const g = await r.pg.evaluate(() => ({
        lancer: (document.querySelector('[data-sr-lancer]') || { getAttribute: () => null }).getAttribute('data-sr-lancer'),
        groupe: [...document.querySelectorAll('[data-sr-groupe="aranger"] [data-sr-ligne]')].map((e) => e.getAttribute('data-sr-ligne')),
        dansCase: [...document.querySelectorAll('[data-sr-groupe="rangees"] [data-sr-ligne]')].map((e) => e.getAttribute('data-sr-ligne')),
        venduesSansCase: [...document.querySelectorAll('[data-sr-groupe="vendues-sans-case"] [data-sr-ligne]')].map((e) => e.getAttribute('data-sr-ligne')),
        nBande: [...document.querySelectorAll('[data-stock-n-a-ranger]')].map((e) => e.getAttribute('data-stock-n-a-ranger')),
        bande: [...document.querySelectorAll('[data-a-ranger]')].map((e) => e.getAttribute('data-paire-a-ranger')),
        slots: localStorage.getItem('vrm_slots'), pool: localStorage.getItem('vinted_used_numeros'),
      }));
      if (v2) {
        dit(g.lancer === '1', `${nom} : V1 — « Ranger » ne compte que le N°5`, `data-sr-lancer=${g.lancer}`);
        dit(g.groupe.includes('5') && !g.groupe.includes('6') && !g.groupe.includes('7'), `${nom} : V1 — « À ranger » : le 5, jamais le 6 (vendu Leboncoin) ni le 7 (vendu eBay)`, JSON.stringify(g.groupe));
        dit(!g.dansCase.includes('6') && g.venduesSansCase.includes('6'), `${nom} : V1 — le N°6 vendu sans case n'est pas « dans une case » : groupe « Vendues, sans case »`, JSON.stringify({ dansCase: g.dansCase, vendues: g.venduesSansCase }));
      } else {
        dit(g.bande.length === 1 && g.bande[0] === '5', `${nom} : V2 — la bande « À ranger » = { 5 }`, JSON.stringify(g.bande));
        dit(g.nBande.length > 0 && g.nBande.every((x) => x === '1'), `${nom} : V2 — le chiffre « à ranger » de la bande = 1 (la vendue sans case n'y est pas)`, JSON.stringify(g.nBande));
      }
      if (v2) {
        // V4 — le toucher sur la vendue sans case ouvre SA feuille : « Où est-elle ? On ne sait pas. » ; rien n'est écrit.
        const l6 = r.pg.locator('[data-sr-groupe="vendues-sans-case"] [data-sr-ligne="6"]').first();
        if (await l6.count()) { await l6.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await l6.tap(); else await l6.click(); }
        await r.pg.waitForSelector('[data-vsc-feuille="6"] [data-vsc-ou="inconnu"]', { timeout: 5000 }).catch(() => {});
        await r.pg.waitForTimeout(500);
        const f = await r.pg.evaluate(() => { const e = document.querySelector('[data-vsc-feuille="6"]'); return e ? { ou: !!e.querySelector('[data-vsc-ou="inconnu"]'), txt: e.textContent.replace(/\s+/g, ' ').trim(), fiche: !!document.querySelector('[data-vsc-fiche="6"]'), fermer: !!document.querySelector('[data-vsc-fermer]') } : null; });
        dit(!!f && f.ou && /N°\s*6|\b6\b/.test(f.txt) && f.fermer, `${nom} : V4 — la vendue sans case ouvre sa feuille « on ne sait pas où elle est », N° en grand`, JSON.stringify(f));
        if (process.env.SHOT) await r.pg.screenshot({ path: `${process.env.SHOT}-${tel ? 390 : 1512}-feuille.png` }).catch(() => {});
        const fermer = r.pg.locator('[data-vsc-fermer]').first(); if (await fermer.count()) { if (tel) await fermer.tap(); else await fermer.click(); await r.pg.waitForTimeout(500); }
        g.slots = await r.pg.evaluate(() => localStorage.getItem('vrm_slots')); g.pool = await r.pg.evaluate(() => localStorage.getItem('vinted_used_numeros'));
      }
      dit(g.slots === JSON.stringify(MAIN.vrm_slots) && g.pool === JSON.stringify(MAIN.vinted_used_numeros), `${nom} : V3 — le N°3 vendu garde sa case ; cases et N° inchangés`, g.slots);
      dit(!r.errs.length, `${nom} : Q — aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
      if (process.env.SHOT) await r.pg.screenshot({ path: `${process.env.SHOT}-${tel ? 390 : 1512}-${v2 ? 'v2' : 'ancien'}.png` }).catch(() => {});
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nvendue-jamais-a-ranger : tout est vert');
  process.exit(ko ? 1 : 0);
})();
