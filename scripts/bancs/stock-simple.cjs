// Banc : LE STOCK « TOUT PERSONNALISABLE » ET ACCOMPAGNÉ (4 déc. 2026, lot stock-simple) — données INVENTÉES (dépôt public).
//
// Julien : « je veux que tout soit personnalisable » ; « plusieurs étages, portants, etc. » ; « même quand on vend un
// article, on doit avoir l'article en surbrillance » ; « on doit être parfaitement accompagné ».
// Base : Garage · Étagère A (case 2-1 divisée en 2, grande case 3-1, case 3-4 hors service), Chambre · Portant (2 barres)
// et Pulls (cases de 6) ; N°3 vendu et rangé ; N°6 vendu sans case ; N°14 rangé dans Pulls rangée 2.
// Pour 390 tactile et 1512 souris :
//   R1  la vue de loin : 2 pièces au sélecteur, le portant dessiné en barres, la case hors service, la grande case, la case
//       divisée, « 3/6 », la vendue N°3 encadrée « à sortir » ;
//   R2  « Où est le N° 13 ? » : « Garage · Étagère A · 2e rangée, 1re case » ;
//   R3  l'éditeur : une case des Pulls passe de 6 à 3 articles, une autre divisée en 2 ⇒ `vrm_meubles` les porte, les cases rangées
//       ne bougent pas ;
//   R4  réduire les Pulls à 1 rangée : la confirmation NOMME le N°14 ; « Oui » ⇒ N°14 perd sa case (dans « À ranger »),
//       aucun N° changé, aucun autre article bougé ;
//   R5  « 1 vendue à sortir · Aller chercher » : la séance montre la place, « C'est sorti » ⇒ la case du N°3 se libère ;
//   R6  (390) sans meuble, « Installer mon stock » (le geste de l'écran vide) : 1 étagère + 1 portant, 2 barres ⇒ 2 meubles créés, « Ranger ma première paire » ;
// ⚠️ (1er janv. 2027) AU TÉLÉPHONE, l'écran est celui du 27 déc. (src/stockV2/StockV4.jsx, EtagerePhotos.jsx — « je veux vraiment qu'on voit
// visuellement le meuble ») : le meuble dessiné, un à la fois (R1, « dessin »), la loupe (R2), « ⋯ » → « Mes meubles » pour le réglage (R3, R4), et
// la page d'avant ENTIÈRE sous « ⋯ » → « Tout le stock » (R1, R2, R5 y sont jugés AUSSI, tels quels). R6 : le geste de l'écran vide est « Créer un
// meuble » ; l'installation guidée se lance de l'aide (« ⋯ » → aide → « Refaire l'installation »).
//   Q   aucune erreur de page, aucun défilement de côté.
// Rouge sur le build d'origin/main (rien de tout cela n'existe). `SHOT=prefixe` : captures (jamais commitées).
// Lancer : npm run build && BANC_PORT=8974 node scripts/bancs/stock-simple.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

const MOD = { 1: 'Nike Air Max 90 noire 42', 3: 'Salomon XT-6 grise 43', 5: 'Asics Gel-Kayano 14 argent 44', 6: 'Nike Dunk Low panda 42', 7: 'Puma Speedcat rouge 39', 8: 'Veste en jean bleue M', 9: 'Pull col roulé gris L', 10: 'Pull marin M', 11: 'Pull laine L', 12: 'Gilet beige S', 13: 'Vans Old Skool 41', 14: 'Pull vert XL' };
const BASE_NUMEROS = Object.fromEntries(Object.entries(MOD).map(([n, t]) => [String(7000 + Number(n)), { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 20 * J) }]));
const MAIN = {
  vinted_annonce_numeros: BASE_NUMEROS,
  vinted_used_numeros: ['1', '3', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'],
  vrm_meubles: [
    { id: 'mA', name: 'Étagère A', cols: 4, rows: 3, type: 'etagere', piece: 'Garage', divisions: { '2:1': 2 }, hors: ['3:4'], fusions: ['3:1'] },
    { id: 'mB', name: 'Portant', cols: 6, rows: 2, type: 'portant', piece: 'Chambre' },
    { id: 'mC', name: 'Pulls', cols: 2, rows: 2, type: 'etagere', piece: 'Chambre', places: { '1:1': 6, '1:2': 6, '2:1': 6, '2:2': 6 } }],
  vrm_slots: { '1': { m: 'mA', i: 0 }, '3': { m: 'mA', i: 2 }, '8': { m: 'mB', i: 1 }, '9': { m: 'mB', i: 9 }, '10': { m: 'mC', i: 0 }, '11': { m: 'mC', i: 0 }, '12': { m: 'mC', i: 0 }, '13': { m: 'mA', i: 4 }, '14': { m: 'mC', i: 2 } },
  vrm_lbc_liens: { L66: '6' },
  vrm_stock_garder: { '7': { at: iso(AUJ - 5 * J) } },
  vrm_stock_vendus: { nums: ['6', '7', '3'], at: AUJ },
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const enLigne = ['1', '3', '5', '6', '8', '9', '10', '11', '12', '13', '14'].map((n) => ({ id: 7000 + Number(n), title: MOD[n], is_closed: false, is_hidden: false, is_draft: false, price: { amount: '80.0', currency_code: 'EUR' }, photo: null, description: '' }));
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

async function rendre(b, port, { tel, v2, sansMeubles = false }) {
  const LIGNES = sansMeubles ? ROWS.map((r) => (r.id === 'main' ? { ...r, data: { ...r.data, vrm_meubles: [], vrm_slots: {} } } : r)) : ROWS;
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
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m, v2 }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    localStorage.setItem('vrm_design_v2', v2 ? '1' : '0'); localStorage.setItem('vrm_banc_dom_ancien', v2 ? '' : '1');
    localStorage.setItem('vrm_stock_v2_vue', 'meubles'); localStorage.removeItem('vrm_stock_statut');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); if (m.vrm_meubles && m.vrm_meubles.length) localStorage.setItem('vrm_stock_installation_vue', '1'); else localStorage.removeItem('vrm_stock_installation_vue');
  } catch (_) {} }, { m: sansMeubles ? { ...MAIN, vrm_meubles: [], vrm_slots: {} } : MAIN, v2 });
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
    for (const tel of [true, false]) {
      const W = tel ? 390 : 1512;
      const r = await rendre(b, port, { tel, v2: true }); const pg = r.pg;
      const tap = async (sel) => { const l = pg.locator(sel).locator('visible=true').first(); try { await l.waitFor({ state: 'visible', timeout: 8000 }); } catch (_) { return false; } await l.scrollIntoViewIfNeeded().catch(() => {}); try { if (tel) await l.tap({ timeout: 5000 }); else await l.click({ timeout: 5000 }); } catch (_) { return false; } await pg.waitForTimeout(300); return true; };
      const sh = async (n) => { if (process.env.SHOT) await pg.screenshot({ path: `${process.env.SHOT}-${W}-${n}.png` }).catch(() => {}); };
      const ls = (k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
      const menu = async (entree) => { await tap('[data-v4-rond="menu"]'); const ok = await tap(entree); await pg.waitForTimeout(700); return ok; };
      const fermerTout = async () => { for (let k = 0; k < 4 && await pg.evaluate(() => !!document.querySelector('[data-v4st-liste], [data-v4st-mes-meubles]')); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); } };
      await pg.waitForSelector(tel ? '.ro-ep [data-v4st-case]' : '[data-sm-tuile]', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(800);
      const numeros0 = JSON.stringify(await ls('vinted_annonce_numeros')), pool0 = JSON.stringify(await ls('vinted_used_numeros'));
      // R1 et R2 au téléphone : le meuble dessiné, puis la loupe.
      if (tel) {
        const d = {};
        for (const m of ['mA', 'mB', 'mC']) { await tap(`[data-ro-ep-meuble="${m}"]`); await pg.waitForTimeout(300);
          d[m] = await pg.evaluate((m) => { const f = document.querySelector(`.ro-ep [data-mf="${m}"]`); if (!f) return null; const c = (i) => f.querySelector(`[data-v4st-i="${i}"]`); const L = (e) => (e ? Math.round(e.getBoundingClientRect().width) : 0);
            return { type: f.closest('[data-v4st-type]').getAttribute('data-v4st-type'), rangs: f.querySelectorAll('[data-mf-rang]').length, tringles: [...f.querySelectorAll('.mf-tringle')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().height > 0).length, hors: (c(11) || { getAttribute: () => null }).getAttribute('data-v4st-etat'), absorbee: !!c(9), large: L(c(8)) / (L(c(10)) || 1),
              div: c(4) ? [c(4).querySelector('[data-mf-n]').getAttribute('data-mf-n'), (c(4).querySelector('.mf-cap') || {}).textContent] : null, cap: c(0) && (c(0).querySelector('.mf-cap') || {}).textContent, nums: c(0) && c(0).getAttribute('data-v4st-nums'),
              vendus: [...f.querySelectorAll('[data-mf-vendu]')].map((x) => x.getAttribute('data-v4st-nums')).join(), legende: !!document.querySelector('.ro-ep [data-mf-legende="sortir"]') }; }, m); await sh('r1-' + m); }
        const A = d.mA || {}, B = d.mB || {}, P = d.mC || {};
        dit(A.hors === 'hors' && !A.absorbee && A.large > 1.9 && A.div && A.div.join() === '2,1/2' && A.vendus === '3' && A.legende && B.type === 'portant' && B.tringles === 2 && B.rangs === 2 && P.cap === '3/6' && P.nums === '10,11,12' && !P.legende,
          `${W} : R1 — dessin : case hors service, grande case, case divisée, N°3 vendu « à sortir », portant à 2 barres, « 3/6 »`, JSON.stringify(d));
        await tap('[data-v4st-loupe]'); await pg.fill('[data-v4st-cherche]', '13', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(900);
        const c13 = await pg.evaluate(() => [...document.querySelectorAll('[data-v4st-res-paire]')].map((x) => x.getAttribute('data-v4st-res-paire') + ':' + (x.querySelector('[data-v4st-plaque]') || x).getAttribute('data-v4st-plaque')).join());
        await sh('r2-loupe'); await pg.press('[data-v4st-cherche]', 'Enter', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(900);
        const o13 = await pg.evaluate(() => { const o = document.querySelector('[data-v4st-ouvert]'); return o && [o.getAttribute('data-v4st-ouvert'), [...o.querySelectorAll('[data-v4st-etat="choisie"]')].map((x) => x.getAttribute('data-v4st-i') + '/' + x.getAttribute('data-v4st-nums')).join()].join(' '); });
        dit(c13 === '13:A5' && o13 === 'mA 4/13', `${W} : R2 — la loupe : « 13 » ⇒ N°13 seul, sa case A5 ; Entrée ⇒ son meuble ouvert, sa case allumée`, JSON.stringify([c13, o13]));
        // Le MÊME meuble ouvert de face : la grande case 3-1 (A9 + A10) y est UNE case aussi, jamais « A10 hors service ».
        const g13 = await pg.evaluate(() => { const o = document.querySelector('[data-v4st-ouvert="mA"]'); const c = (i) => o && o.querySelector(`[data-v4st-i="${i}"]`); const l = (e) => (e ? Math.round(e.getBoundingClientRect().width) : 0); return { a10: c(9) ? c(9).getAttribute('data-v4st-etat') : null, a9: l(c(8)), a11: l(c(10)), a12: c(11) && c(11).getAttribute('data-v4st-etat') }; });
        dit(!g13.a10 && g13.a9 > 1.9 * g13.a11 && g13.a12 === 'hors', `${W} : R1 — le meuble ouvert : la grande case est UNE case large, la hors service reste barrée`, JSON.stringify(g13));
        await sh('r2-ouvert'); await tap('[data-v4st-retour]'); await pg.waitForTimeout(400); if (await pg.$('[data-v4st-cherche]')) await tap('[data-v4st-retour]');
        await menu('[data-v4st-vers-liste]'); await pg.waitForSelector('[data-v4st-liste] [data-sm-tuile]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
        await pg.locator('[data-v4st-liste] [data-sr-cherche]').fill('', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(600);   // la recherche de la loupe y est gardée
      }
      // R1
      const g = await pg.evaluate(() => ({
        pieces: (document.querySelector('[data-stp-pieces]') || { getAttribute: () => null }).getAttribute('data-stp-pieces'),
        portant: !!document.querySelector('[data-sm-meuble="mB"][data-sm-forme="portant"] .sm-tringle'),
        hors: !!document.querySelector('[data-sm-meuble="mA"] [data-sm-case="mA:11"][data-sm-hors]'),
        grande: !!document.querySelector('[data-sm-meuble="mA"] [data-sm-case="mA:8"][data-sm-grande]') && !document.querySelector('[data-sm-meuble="mA"] [data-sm-case="mA:9"]'),
        div: !!document.querySelector('[data-sm-meuble="mA"] [data-sm-case="mA:4"] [data-sm-div="2"]'),
        cap: (document.querySelector('[data-sm-meuble="mC"] [data-sm-case="mC:0"] [data-sm-cap]') || { getAttribute: () => null }).getAttribute('data-sm-cap'),
        sortir: !!document.querySelector('[data-sm-meuble="mA"] [data-sm-case="mA:2"].is-a-sortir [data-sm-a-sortir]'),
        sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(g.pieces === '2' && g.portant && g.hors && g.grande && g.div && g.cap === '3/6' && g.sortir, `${W} : R1 — pièces, portant en barres, hors service, grande case, case divisée, « 3/6 », vendue « à sortir »`, JSON.stringify(g));
      await sh('r1');
      // R2
      const champ = pg.locator('[data-sr-cherche]').first(); await champ.fill('13', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(900);
      const phrase = await pg.evaluate(() => { const e = document.querySelector('[data-stp-phrase]'); return e ? e.getAttribute('data-stp-phrase') : null; });
      dit(phrase && /^Garage · Étagère A · 2e rangée, 1re case/.test(phrase), `${W} : R2 — « Où est le N° 13 ? » dit la pièce, le meuble, la rangée et la case`, String(phrase));
      await sh('r2'); await champ.fill('', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500);
      // R3
      const slots0 = JSON.stringify(await ls('vrm_slots'));
      const regler = async () => (tel ? tap('[data-v4st-config-meuble="mC"]') : tap('[data-sm-perso-ouvrir="mC"]'));
      if (tel) { await fermerTout(); await menu('[data-v4st-vers-meubles]'); } else await tap('[data-sm-tuile="mC"]');
      await regler();
      await tap('[data-stp-apercu] [data-sm-case="mC:1"]');
      for (let k = 0; k < 3; k++) await tap('[data-stp-case="1"] [data-stp-moins="case-places"]');
      await tap('[data-stp-apercu] [data-sm-case="mC:3"]'); await tap('[data-stp-case="3"] [data-stp-diviser="2"]');
      await sh('r3-editeur');
      await tap('[data-stp-enregistrer="mC"]'); await pg.waitForTimeout(800);
      const mC = ((await ls('vrm_meubles')) || []).find((m) => m.id === 'mC') || {};
      dit(mC.places && mC.places['1:2'] === 3 && mC.divisions && mC.divisions['2:2'] === 2 && JSON.stringify(await ls('vrm_slots')) === slots0, `${W} : R3 — 3 articles dans une case, une case divisée en 2 ; aucune case rangée ne bouge`, JSON.stringify({ places: mC.places && mC.places['1:2'], div: mC.divisions }));
      // R4
      await regler(); await tap('[data-stp-moins="rangees"]'); await tap('[data-stp-enregistrer="mC"]'); await pg.waitForTimeout(500);
      const conf = await pg.evaluate(() => document.body.innerText);
      dit(/n'aura plus de case|n’aura plus de case/.test(conf) && /14/.test(conf), `${W} : R4 — la réduction NOMME le N°14 avant d'écrire`, '');
      await sh('r4-confirmation');
      const ok = pg.getByRole('button', { name: 'Enregistrer quand même' }).first(); try { if (await ok.count()) { if (tel) await ok.tap({ timeout: 5000 }); else await ok.click({ timeout: 5000 }); } } catch (_) {}
      await pg.waitForTimeout(6500);
      const s4 = (await ls('vrm_slots')) || {}; const mC4 = ((await ls('vrm_meubles')) || []).find((m) => m.id === 'mC') || {};
      const autres = Object.keys(JSON.parse(slots0)).filter((k) => k !== '14').every((k) => JSON.stringify(s4[k]) === JSON.stringify(JSON.parse(slots0)[k]));
      dit(mC4.rows === 1 && !s4['14'] && autres, `${W} : R4 — « Oui » ⇒ N°14 sans case, les autres à leur place`, JSON.stringify({ rows: mC4.rows, n14: s4['14'] || null, autres }));
      dit(JSON.stringify(await ls('vinted_annonce_numeros')) === numeros0 && JSON.stringify(await ls('vinted_used_numeros')) === pool0, `${W} : R4 — aucun N° changé`, '');
      if (tel) { await fermerTout(); await pg.waitForTimeout(400); } else { await tap('[data-sm-dezoom]'); await pg.waitForTimeout(400); }
      const r14 = await pg.evaluate((tel) => tel ? !document.querySelector('[data-v4st-liste]') && !!document.querySelector('[data-ar-ligne="14"]') : !!document.querySelector('[data-sr-groupe="aranger"] [data-sr-ligne="14"], [data-sr-ligne="14"][data-sr-ligne-place="non-range"]'), tel);
      dit(r14, `${W} : R4 — N°14 revient dans « À ranger »`, '');
      // R5
      if (tel) { await menu('[data-v4st-vers-liste]'); await pg.waitForSelector('[data-stp-a-sortir]', { timeout: 8000 }).catch(() => {}); }
      const n5 = await pg.evaluate(() => (document.querySelector('[data-stp-a-sortir]') || { getAttribute: () => null }).getAttribute('data-stp-a-sortir'));
      await tap('[data-stp-a-sortir]');
      const ou5 = await pg.evaluate(() => (document.querySelector('[data-stp-chercher-ou]') || { getAttribute: () => null }).getAttribute('data-stp-chercher-ou'));
      await sh('r5-chercher');
      await tap('[data-stp-sorti="3"]'); await pg.waitForTimeout(6500);
      const s5 = (await ls('vrm_slots')) || {};
      dit(n5 === '1' && /Étagère A · 1re rangée, 3e case/.test(String(ou5)) && !s5['3'], `${W} : R5 — « Aller chercher » : la place dite, « C'est sorti » libère la case du N°3`, JSON.stringify({ n5, ou5, s3: s5['3'] || null }));
      const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(!r.errs.length && q.sw <= q.iw, `${W} : Q — aucune erreur, aucun défilement de côté`, JSON.stringify({ errs: r.errs.slice(0, 2), ...q }));
      await r.ctx.close();
      // R6
      if (tel) {
        const r6 = await rendre(b, port, { tel, v2: true, sansMeubles: true }); const p6 = r6.pg;
        const t6 = async (sel) => { const l = p6.locator(sel).locator('visible=true').first(); try { await l.waitFor({ state: 'visible', timeout: 8000 }); } catch (_) { return false; } try { await l.tap({ timeout: 5000 }); } catch (_) { return false; } await p6.waitForTimeout(300); return true; };
        await p6.waitForSelector('[data-v4-vide-geste]', { timeout: 30000 }).catch(() => {});
        const creer = await p6.evaluate(() => { const e = [...document.querySelectorAll('[data-v4-vide-geste]')].filter((x) => x.getClientRects().length); return e.length === 1 && e[0].innerText.trim(); });
        dit(creer === 'Créer un meuble', `${W} : R6 — l'écran sans meuble a UN geste : « Créer un meuble »`, String(creer));
        if (process.env.SHOT) await p6.screenshot({ path: `${process.env.SHOT}-390-r6-vide.png` }).catch(() => {});
        await t6('[data-v4-rond="menu"]'); await t6('[data-stp-aide-ouvrir="v4"]'); await p6.waitForTimeout(600); await t6('[data-stp-aide-installer]'); await p6.waitForTimeout(700);
        const vu = await p6.waitForSelector('[data-stp-installation="0"]', { timeout: 8000 }).then(() => true).catch(() => false);
        await t6('[data-stp-inst-plus="etagere"]'); await t6('[data-stp-inst-plus="portant"]'); await t6('[data-stp-inst-suivant="0"]');
        await t6('[data-stp-inst-suivant="1"]'); await t6('[data-stp-inst-plus="rangees"]'); await t6('[data-stp-inst-creer]');
        const fin = await p6.waitForSelector('[data-stp-inst-ranger]', { timeout: 5000 }).then(() => true).catch(() => false);
        if (process.env.SHOT) await p6.screenshot({ path: `${process.env.SHOT}-390-r6.png` }).catch(() => {});
        await p6.waitForTimeout(1500);   // l'appareil est écrit 500 ms après le geste (`save`)
        const ms = await p6.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_meubles') || '[]'); } catch (_) { return []; } });
        dit(vu && fin && ms.length === 2 && ms.some((m) => m.type === 'etagere') && ms.some((m) => m.type === 'portant' && m.rows === 2), `${W} : R6 — l'installation guidée crée l'étagère et le portant (2 barres), puis propose la première paire`, JSON.stringify(ms.map((m) => [m.type, m.cols, m.rows])));
        dit(!r6.errs.length, `${W} : R6 — aucune erreur`, r6.errs.slice(0, 2).join(' | '));
        await r6.ctx.close();
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-simple : tout est vert');
  process.exit(ko ? 1 : 0);
})();
