// ═══════════════════════════════════════════════════════════════════════════
//  BANC — eBAY COMME VINTED DANS ANNONCES ET VENTES (1er déc. 2026, docs/passation/2026-12-01-ebay-parite.md)
//
//  Julien (1er déc.) : « les annonces : je dois pouvoir voir celles d'eBay dans l'onglet Annonces aussi. Je veux
//  vraiment que tout soit comme Vinted pour eBay. » Sur l'APP CONSTRUITE (dist/), base INVENTÉE servie dans la
//  VRAIE forme (projection `select=`, `data->>capturedAt` rendu en TEXTE comme PostgREST, millisecondes écrites
//  par api/ebay.js) — 390 tactile et 1512, clair et sombre :
//   A1. l'annonce eBay en ligne (lue il y a 1 min) est EN LIGNE, comptée avec les annonces en ligne — jamais « à confirmer » ;
//   A2. l'annonce eBay TERMINÉE sans vente (`ebay_inactives`) est dans « Retirées » ;
//   A3. l'annonce eBay VENDUE (commande engagée, `ebay_orders`) est dans « Vendues » ;
//   A4. chacune porte SON N° (SKU VRM-{n°}) — 2 annonces au MÊME titre restent deux ;
//   V1. Ventes : la commande à poster dit « À envoyer » (le mot de Vinted), l'autre « Expédiée » ;
//   V2. Ventes : le montant d'une vente eBay = ce qu'elle rapporte (159 − 9 port − 19,50 frais = 130,50 €), jamais le
//       prix brut ; frais pas lus ⇒ « — » et la raison ;
//   V3. (22 déc., ebay-niveau) « À envoyer » et « En route » disent le MÊME montant que « Toutes » (130,50 €, jamais
//       150 € brut) ; la vente ouverte (1512) : « Vendu » 150,00 € (les articles), « Pour toi » 130,50 € ; frais pas lus
//       ⇒ jamais 150 sur « En route ». Rouge sur le code d'avant le 22 déc.
//   Z. aucune erreur d'app, aucun débordement.
//  SHOTS : le dossier des captures (défaut : os.tmpdir()/banc-ebay-parite).
// ═══════════════════════════════════════════════════════════════════════════
require('../_source-app.cjs').brancher();
try { require(require('path').join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 5893;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ebay-parite');
fs.mkdirSync(SHOTS, { recursive: true });
const now = Date.now();
const iso = (h) => new Date(now - h * 3600e3).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_vinted', domain: 'www.vinted.fr', updated_at: iso(0), created_at: iso(500) }];
const ann = (id, title, o) => Object.assign({ id, title, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false,
  photo: null, brand_title: 'Marque', size_title: '42', status: 'Très bon état', view_count: 3, favourite_count: 0, nPhotos: 4 }, o);
const dressing = (uid, items) => ({ id: `harvest_${uid}_listings`, data: { uid, capturedAt: new Date(now - 5 * 60e3).toISOString(), nItems: items.length,
  payload: { items, pagination: { total_entries: items.length, total_pages: 1 } } } });
const CAP = now - 60e3;   // lue il y a une minute, en MILLISECONDES (la forme écrite par api/ebay.js)
const ligne = (id, title, sku, prix, o) => Object.assign({ itemId: id, title, sku, price: prix, currency: 'EUR', depuis: iso(240), fin: new Date(now + 20 * 86400e3).toISOString(), qty: 1, vendus: 0, observateurs: 3, vues: 41, photo: '' }, o);
const commande = (id, item, title, sku, o) => Object.assign({ orderId: id, creationDate: iso(20), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
  lineItems: [{ legacyItemId: item, title, sku, lineItemCost: { value: '150.00', currency: 'EUR' } }],
  pricingSummary: { priceSubtotal: { value: '150.00', currency: 'EUR' }, deliveryCost: { value: '9.00', currency: 'EUR' } },
  paymentSummary: { totalDueSeller: { value: '159.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '19.50', currency: 'EUR' } }, o);
const BASE = [
  // Les fiches de SES paires (N° posés AVANT la mise en ligne eBay) : un SKU VRM-{n°} ne vaut que si UNE fiche porte ce N° (numEbayLu).
  { id: 'main', data: { vinted_annonce_numeros: Object.assign({ '7001': { numero: '11', title: 'Zeta Vinted Alpha 42', numberedAt: iso(900) } },
    ...['31', '32', '33', '34', '35'].map((n) => ({ ['9' + n]: { numero: n, title: 'Zeta paire ' + n, numberedAt: iso(2000), accountId: '111' } }))) } },
  { id: 'ebay_comptes', data: { rev: 1, maj: now, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'vendeur_ebay', principal: true, ajouteLe: 1, site: 'EBAY_FR' }] } },
  dressing('111', [ann(7001, 'Zeta Vinted Alpha 42')]),
  { id: 'ebay_listings', data: { items: [ligne('110000000001', 'Zeta Ebay Jumelle 42', 'VRM-31', '120.0'), ligne('110000000005', 'Zeta Ebay Jumelle 42', 'VRM-35', '125.0')], ack: 'Success', status: 200, complet: true, capturedAt: CAP } },
  { id: 'ebay_inactives', data: { items: [{ itemId: '110000000002', title: 'Zeta Ebay Terminee 41', sku: 'VRM-32', price: '90.0', currency: 'EUR', depuis: iso(900), fin: iso(72), observateurs: 0, photo: '' }], complet: true, jours: 60, capturedAt: CAP } },
  { id: 'ebay_orders', data: { orders: [
    commande('01-00000-00001', '110000000003', 'Zeta Ebay Vendue 43', 'VRM-33'),
    commande('01-00000-00002', '110000000004', 'Zeta Ebay Sansfrais 44', 'VRM-34', { orderFulfillmentStatus: 'FULFILLED', totalMarketplaceFee: undefined, creationDate: iso(50) }),
  ], status: 200, complet: true, lues: 2, total: 2, capturedAt: CAP } },
  { id: 'ebay_programmees', data: { items: [], enLigne: [], complet: true, capturedAt: CAP } },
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
    out[alias] = v == null ? null : (src.includes('->>') ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);   // la VRAIE forme : ->> rend du TEXTE (§6.3)
  }
  return out;
};
// Les ponts d'extension, dans la vraie forme (`ping` → `ready {version[, id]}`).
// Par défaut UN pont à jour (les états « ok » de la phrase) ; `[]` : aucune
// extension (téléphone) ; deux ponts d'identifiants différents : deux extensions.
// La VRAIE forme de l'état (§6.3) : à partir de `CODE_DANS_ETAT` (lu dans la
// source), une extension joint `code` — sans lui, l'app la dit « périmée ».
const PONTS = ({ ponts, codeDansEtat }) => {
  const post = (m) => window.postMessage(m, '*');
  const vn = (v) => String(v || '').split('.').map((x) => parseInt(x, 10) || 0);
  const auMoins = (v, r) => { const a = vn(v), b = vn(r); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
  ponts.forEach((p) => {
    const ready = () => post(Object.assign({ __vmr: 'ready', version: p.version }, p.id ? { id: p.id } : {}));
    window.addEventListener('message', (e) => {
      const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
      if (d.__vmr === 'ping') ready();
      if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: Object.assign({ ok: true, version: p.version, vrm: { ok: true, connecte: true, email: 'banc@vrm.test', user_id: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' /* la session de banc (_porte-banc.cjs) */ }, vinted: null, cmds: {} }, codeDansEtat && auMoins(p.version, codeDansEtat) ? { code: p.version } : {}) });
    });
    ready();
  });
};
// « À jour » = la version que l'app ATTEND (EXT_ATTENDUE, lue dans la source) :
// une version écrite ici vieillirait au prochain numéro et ferait passer l'état
// « ok » pour « en retard » (la relecture des autres comptes arrive en 5.167).
const VERSION_A_JOUR = (fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8').match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1];
const CODE_DANS_ETAT = (fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8').match(/const CODE_DANS_ETAT = '([\d.]+)'/) || [])[1] || '';
if (!VERSION_A_JOUR) { console.log('KO EXT_ATTENDUE introuvable dans src/App.jsx'); process.exit(1); }
const UN_PONT0 = [{ version: VERSION_A_JOUR, id: 'ext1' }];

async function rendre(b, { lignes, suppKO = false, tel = false, mobile, onglet = 'annonces', etat = {}, ponts = UN_PONT0, accs, section, sombre = false }) {
  const vp = tel ? { width: 390, height: 844 } : { width: 1512, height: 950 };
  const mob = mobile === undefined ? tel : mobile;
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, colorScheme: sombre ? 'dark' : 'light', ...(mob ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', JSON.stringify(!!s)); } catch (_) {} }, sombre);
  await pg.addInitScript(PONTS, { ponts, codeDansEtat: CODE_DANS_ETAT });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accs || ACCS);
    // La ligne des suppressions ILLISIBLE (522 Cloudflare, en HTML), la base debout par ailleurs.
    if ((suppKO || etat.suppKO) && /_supprimees/.test(u)) return route.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
    const L = etat.lignes || lignes;
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(0), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(L.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(L.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  // Le relais Vinted en panne : l'app ne doit vivre que de la moisson.
  await pg.route('**/api/**', (r) => (/vinted-proxy/.test(r.request().url())
    ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"erreur":"pas-su"}' })
    : r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' })));
  await pg.goto(`http://localhost:${PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
  // Sous charge (plusieurs bancs à la fois), le premier rendu peut dépasser
  // 4,5 s : on attend que l'écran ait DIT quelque chose (une carte, le chiffre du
  // tableau de bord, la file) — au plus 25 s. Un écran qui ne rend jamais reste
  // rouge : l'attente ne cache rien, elle évite de mesurer la charge du banc.
  await pg.waitForFunction(() => /Zeta/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2000);
  if (section) { await pg.click(`[data-section="${section}"]`); await pg.waitForTimeout(2500); }
  return { ctx, pg, errs };
}

// « Statut » ⇒ « Tout afficher » : chaque rangée dit SON statut (`data-tt-statut-ligne`, la règle `statutTableau`).
async function toutAfficher(pg) {
  await pg.click('[data-tt-ouvre="statut"], [data-tt-ouvre="filtres"]').catch(() => {}); await pg.waitForTimeout(500);
  const tous = await pg.$('[data-tt-statuts-tous]');
  if (tous) await tous.click(); else for (const c of await pg.$$('[data-tt-statut] input:not(:checked), [data-tt-statut][aria-checked="false"]')) await c.click().catch(() => {});
  await pg.waitForTimeout(500); await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
}
const lireLignes = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-tt-ligne]')].map((e) => ({ cle: e.getAttribute('data-tt-ligne'), statut: e.getAttribute('data-tt-statut-ligne'), t: e.innerText.replace(/\s+/g, ' ').slice(0, 140) })));
const lirePage = (pg) => pg.evaluate(() => ({
  texte: document.body.innerText,
  articles: [...document.querySelectorAll('[data-eg-article]')].map((e) => ({ cle: e.getAttribute('data-eg-article'), sites: e.getAttribute('data-eg-sites'), num: e.getAttribute('data-eg-numero'), t: e.innerText.replace(/\s+/g, ' ').slice(0, 160) })),
  etat: document.querySelector('[data-eg-ecran]') ? document.querySelector('[data-eg-ecran]').getAttribute('data-eg-etat') : null,
  sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
}));
(async () => {
  let b;
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : le scénario a tourné jusqu’au bout', String(e && e.message).slice(0, 600)); } };
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    if (process.env.SONDE) { const r = await rendre(b, { lignes: BASE, tel: process.env.SONDE === 'tel', onglet: process.env.ONGLET || 'annonces' }); await r.pg.waitForTimeout(3000); const p = await lirePage(r.pg); console.log(JSON.stringify(p.articles, null, 1).slice(0, 3000)); await toutAfficher(r.pg); console.log(JSON.stringify(await lireLignes(r.pg), null, 1)); await r.pg.screenshot({ path: path.join(SHOTS, 'sonde.png') }); console.log(r.errs); await r.ctx.close(); return; }
    for (const tel of [false, true]) for (const sombre of [false, true]) {
      const t = (tel ? '390 tactile' : '1512') + (sombre ? ' · sombre' : ' · clair'), suf = (tel ? '390' : '1512') + (sombre ? '-sombre' : '-clair');
      await essaie('Annonces ' + t, async () => {
        const r = await rendre(b, { lignes: BASE, tel, sombre });
        await r.pg.waitForFunction(() => /Zeta Ebay Jumelle/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
        await r.pg.waitForTimeout(1500);
        await r.pg.screenshot({ path: path.join(SHOTS, `annonces-${suf}.png`) });
        const p = await lirePage(r.pg);
        const ebay = p.articles.filter((a) => /^ebay#/.test(a.cle));
        // A1 — par défaut (« En ligne ») : les DEUX annonces eBay en ligne sont là, chacune avec SON N°, et rien de vendu/terminé.
        dit(ebay.some((a) => a.cle === 'ebay#110000000001' && a.num === '31') && ebay.some((a) => a.cle === 'ebay#110000000005' && a.num === '35'),
          `A1/A4 ${t} : les 2 annonces eBay en ligne (même titre) sont deux rangées, N°31 et N°35 (SKU)`, JSON.stringify(ebay.map((a) => [a.cle, a.num])));
        dit(!/[àÀ] confirmer/i.test(ebay.map((a) => a.t).join(' ')), `A1 ${t} : aucune annonce eBay lue il y a 1 min n'est « à confirmer »`, ebay.map((a) => a.t).join(' | ').slice(0, 300));
        if (!tel) {
          await toutAfficher(r.pg);
          const L = await lireLignes(r.pg);
          const st = (id) => (L.find((l) => l.cle.startsWith('ebay#' + id)) || {}).statut || null;
          dit(st('110000000001') === 'enligne' && st('110000000005') === 'enligne', `A1 ${t} : statut « en ligne » (tableau)`, JSON.stringify(L.map((l) => [l.cle, l.statut])));
          dit(st('110000000002') === 'retiree', `A2 ${t} : l'annonce eBay TERMINÉE sans vente est « Retirée »`, JSON.stringify(L.map((l) => [l.cle, l.statut])));
          dit(st('110000000003') === 'vendue' && st('110000000004') === 'vendue', `A3 ${t} : les annonces eBay VENDUES (commande engagée) sont « Vendue »`, JSON.stringify(L.map((l) => [l.cle, l.statut])));
          await r.pg.screenshot({ path: path.join(SHOTS, `annonces-tout-${suf}.png`) });
          // Les gestes eBay : une rangée cochée ⇒ ses actions ; « Terminer sur eBay » (en ligne) et « Remettre en vente » (terminée).
          const envois = []; r.pg.on('request', (q) => { if (/\/api\/ebay/.test(q.url()) && q.method() === 'POST') { try { envois.push(JSON.parse(q.postData() || '{}').action); } catch (_) {} } });
          const geste = async (id, k) => {
            await r.pg.evaluate(() => { const d = document.querySelector('[data-tt-deselect]'); if (d) d.click(); }); await r.pg.waitForTimeout(300);
            await r.pg.click(`[data-tt-ligne^="ebay#${id}"] input.n-tt-coche`); await r.pg.waitForTimeout(500);
            let el = await r.pg.$(`[data-tt-action-directe="${k}"]`);
            if (!el || !(await el.isVisible())) { await r.pg.click('[data-tt-ouvre="action-bas"]').catch(() => {}); await r.pg.waitForTimeout(400); el = await r.pg.$(`[data-tt-action="${k}"]`); }
            if (!el) return { la: false };
            const off = await el.evaluate((e) => e.getAttribute('aria-disabled') === 'true' || e.disabled === true || e.getAttribute('data-n-indisponible') === '1');
            return { la: true, off, el };
          };
          const g1 = await geste('110000000001', 'terminerEbay');
          dit(g1.la && !g1.off, `E1 ${t} : l'annonce eBay en ligne cochée ⇒ « Terminer sur eBay » disponible`, JSON.stringify({ la: g1.la, off: g1.off }));
          if (g1.la && !g1.off) {
            await g1.el.click(); await r.pg.waitForTimeout(700);
            await r.pg.screenshot({ path: path.join(SHOTS, `annonces-terminer-confirmer-${suf}.png`) });
            const dlg = await r.pg.evaluate(() => /Terminer cette annonce sur eBay/.test(document.body.innerText));
            dit(dlg && envois.length === 0, `E2 ${t} : SA confirmation d'abord, rien n'est parti`, JSON.stringify({ dlg, envois }));
            await r.pg.keyboard.press('Escape'); await r.pg.waitForTimeout(600);
            dit(!envois.includes('terminerannonce'), `E3 ${t} : refusée ⇒ aucune route « terminerannonce »`, JSON.stringify(envois));
          }
          const g2 = await geste('110000000002', 'remettreEbay');
          dit(g2.la && !g2.off, `E4 ${t} : l'annonce eBay terminée cochée ⇒ « Remettre en vente » disponible`, JSON.stringify({ la: g2.la, off: g2.off }));
          await r.pg.screenshot({ path: path.join(SHOTS, `annonces-actions-${suf}.png`) });
          const vendueCochable = await r.pg.evaluate(() => { const i = document.querySelector('[data-tt-ligne^="ebay#110000000003"] input.n-tt-coche'); return i ? !i.disabled : null; });
          dit(vendueCochable === false, `E5 ${t} : une annonce eBay VENDUE ne se coche pour aucun geste (jamais remise en vente)`, String(vendueCochable));
        }
        dit(p.sw <= p.cw + 1, `Z ${t} : aucun débordement`, `${p.sw} > ${p.cw}`);
        dit(r.errs.length === 0, `Z ${t} : aucune erreur d'app`, r.errs.join(' | ').slice(0, 200));
        await r.ctx.close();
      });
      await essaie('Ventes ' + t, async () => {
        const r = await rendre(b, { lignes: BASE, tel, sombre, onglet: 'ventes' });
        await r.pg.waitForTimeout(1500);
        await r.pg.click('[data-colis-onglet-choix="toutes"]').catch(() => {});
        await r.pg.waitForFunction(() => /Zeta Ebay Sansfrais/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
        await r.pg.waitForTimeout(1200);
        await r.pg.screenshot({ path: path.join(SHOTS, `ventes-toutes-${suf}.png`) });
        const v = await r.pg.evaluate(() => {
          const lignes = [...document.querySelectorAll('[data-tt-ligne], [data-toutes-ligne], .n-rangee, tr, [data-vn-rang], [data-vn-route], [data-vt-rang], [data-toutes-vente], [role="row"]')].map((e) => e.innerText.replace(/\s+/g, ' ')).filter((x) => /Zeta Ebay/.test(x));
          const de = (re) => lignes.filter((x) => re.test(x)).sort((a, b) => a.length - b.length)[0] || '';
          return { vendue: de(/Zeta Ebay Vendue/), sans: de(/Zeta Ebay Sansfrais/), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
        });
        dit(/130,50/.test(v.vendue) && !/150[,.]00?\s?€|150 €/.test(v.vendue), `V2 ${t} : la vente eBay vaut ce qu'elle rapporte (130,50 €), jamais le prix brut`, v.vendue);
        dit(/À envoyer|À expédier/.test(v.vendue), `V1 ${t} : la commande à poster dit « À envoyer »`, v.vendue);
        dit(/Expédiée/.test(v.sans) && !/150/.test(v.sans), `V1/V2 ${t} : l'autre « Expédiée », montant « — » (frais pas lus), jamais 150`, v.sans);
        // V3 — « À envoyer » puis « En route » : le montant de « Toutes », jamais le prix brut.
        const rangee = (re) => r.pg.evaluate((src) => { const re2 = new RegExp(src); const l = [...document.querySelectorAll('[data-vn-rang], [data-vn-route], tr, [role="row"]')].filter((e) => e.getBoundingClientRect().width > 0 && re2.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' ')).sort((x, y) => x.length - y.length); return l.length ? l[0] : ''; }, re.source);
        await r.pg.click('[data-colis-onglet-choix="envoyer"]').catch(() => {});
        await r.pg.waitForFunction(() => [...document.querySelectorAll('[data-vn-rang]')].some((e) => /Zeta Ebay Vendue/.test(e.innerText)), null, { timeout: 20000 }).catch(() => {});
        await r.pg.waitForTimeout(800);
        const aenv = await rangee(/Zeta Ebay Vendue/);
        await r.pg.screenshot({ path: path.join(SHOTS, `ventes-aenvoyer-${suf}.png`) });
        dit(/130,50/.test(aenv) && !/150[,.]00/.test(aenv), `V3 ${t} : « À envoyer » dit 130,50 € (comme « Toutes »), jamais 150 € brut`, aenv);
        if (!tel && aenv) {
          await r.pg.locator('[data-vn-rang]').filter({ hasText: 'Zeta Ebay Vendue' }).filter({ visible: true }).first().click().catch(() => {});
          await r.pg.waitForSelector('[data-vn-detail-tete]', { timeout: 10000 }).catch(() => {});
          await r.pg.waitForTimeout(600);
          const fiche = await r.pg.evaluate(() => { const t = document.querySelector('[data-vn-detail-tete]'); let e = t; for (let i = 0; e && i < 6; i++) e = e.parentElement; return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
          await r.pg.screenshot({ path: path.join(SHOTS, `ventes-aenvoyer-fiche-${suf}.png`) });
          dit(/Vendu\s*150,00/.test(fiche) && /Pour toi\s*130,50/.test(fiche), `V3 ${t} : la vente ouverte : « Vendu » 150,00 € (les articles), « Pour toi » 130,50 €`, fiche.slice(0, 300));
          await r.pg.keyboard.press('Escape').catch(() => {}); await r.pg.waitForTimeout(400);
        }
        await r.pg.click('[data-colis-onglet-choix="envoyes"]').catch(() => {});
        await r.pg.waitForFunction(() => [...document.querySelectorAll('[data-vn-rang], [data-vn-route], tr, [role="row"]')].some((e) => /Zeta Ebay Sansfrais/.test(e.innerText)), null, { timeout: 20000 }).catch(() => {});
        await r.pg.waitForTimeout(800);
        const route = await rangee(/Zeta Ebay Sansfrais/);
        await r.pg.screenshot({ path: path.join(SHOTS, `ventes-enroute-${suf}.png`) });
        dit(!!route && !/150[,.]00/.test(route), `V3 ${t} : « En route », frais pas lus ⇒ jamais 150 € brut`, route || '(rangée absente)');
        dit(v.sw <= v.cw + 1, `Z ${t} : Ventes sans débordement`, `${v.sw} > ${v.cw}`);
        dit(r.errs.length === 0, `Z ${t} : Ventes sans erreur d'app`, r.errs.join(' | ').slice(0, 200));
        await r.ctx.close();
      });
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ banc ebay-parite : ${ko} rouge(s) — captures : ${SHOTS}` : `\n✅ banc ebay-parite : vert — captures : ${SHOTS}`);
  process.exitCode = ko ? 1 : 0;
})();
