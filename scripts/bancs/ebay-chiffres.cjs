// Banc : Ventes · eBay → CHIFFRES (9 déc., lot ebay-chiffres — docs/passation/2026-12-09-ebay-chiffres.md).
// Rendu réel (dist/), base et route eBay FAUSSES, données INVENTÉES (aucune donnée réelle). 390 px tactile clair et
// sombre, 1512 px sombre ; captures dans BANC_CAPT (défaut scripts/bancs/captures/) — à REGARDER (§6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-chiffres.cjs
// On exige :
//   O. « Où cette paire te rapporte le plus » : la calculette existante, le port payé par l'acheteur dit, aucun prix proposé ;
//   V. « Ce qui part vite » : médiane eBay par les annonces DATÉES (date de mise en ligne lue par leur n°), ventes non
//      datées comptées ; un petit échantillon dit « pas assez pour comparer », jamais un verdict ;
//   R. le relevé de novembre : ventes, frais, sponsorisation, reçu = CA déclaré ; la vente en USD MISE À PART (« au moins ») ;
//      l'accord avec Argent dit (« = Argent ») ; un centime d'écart publié ⇒ « écart » ; CSV téléchargé, une ligne par vente ;
//   P. panne : `ebay_versements` illisible ⇒ « — » et la raison, jamais 0 ;
//   M. 390 px : aucun défilement horizontal, cibles ≥ 44 px, au plus un bouton plein ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7961;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const SESSION = { access_token: 'aaa.bbb.banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'banc@exemple.fr' } };

// Commandes INVENTÉES : novembre (versées en novembre), une vendue en octobre versée en novembre, une en USD, une remboursée
// en partie, une annulée, décembre.
const e = (v, c = 'EUR') => ({ value: String(v), currency: c });
const T_NOV = Date.parse('2026-11-01T10:00:00Z');
const MODELES = ['Nike Dunk Low Panda 42', 'Adidas Samba OG noire 41', 'New Balance 550 blanche 43', 'Nike Air Max 90 44'];
const COMMANDES = [];
for (let i = 0; i < 14; i++) {
  const t = T_NOV + (2 + i * 2) * JOUR;
  COMMANDES.push({ orderId: '07-1' + String(i).padStart(4, '0') + '-00000', orderPaymentStatus: 'PAID', creationDate: iso(t), _v: iso(t + 3 * JOUR).slice(0, 10),
    lineItems: [{ legacyItemId: String(1100000000 + i), sku: 'VRM-' + (20 + i), title: MODELES[i % 4], quantity: 1 }],
    paymentSummary: { totalDueSeller: e((70 + i * 3.15).toFixed(2)) }, totalMarketplaceFee: e((8.1 + i * 0.37).toFixed(2)) });
}
COMMANDES.push({ orderId: '07-20000-00000', orderPaymentStatus: 'PAID', creationDate: '2026-10-29T10:00:00Z', _v: '2026-11-02', lineItems: [{ legacyItemId: '1100000100', title: MODELES[0] }], paymentSummary: { totalDueSeller: e('99.90') }, totalMarketplaceFee: e('11.20') });
COMMANDES.push({ orderId: '07-30000-00000', orderPaymentStatus: 'PAID', creationDate: '2026-11-12T10:00:00Z', lineItems: [{ legacyItemId: '1100000200', title: MODELES[1] }], paymentSummary: { totalDueSeller: e('80.00', 'USD') }, totalMarketplaceFee: e('9.00', 'USD') });
COMMANDES.push({ orderId: '07-40000-00000', orderPaymentStatus: 'PARTIALLY_REFUNDED', creationDate: '2026-11-14T10:00:00Z', lineItems: [{ legacyItemId: '1100000300', title: MODELES[2] }], paymentSummary: { totalDueSeller: e('60.00') }, totalMarketplaceFee: e('7.00') });
COMMANDES.push({ orderId: '07-50000-00000', orderPaymentStatus: 'PAID', creationDate: '2026-11-16T10:00:00Z', cancelStatus: { cancelState: 'CANCELED' }, lineItems: [{ legacyItemId: '1100000400', title: MODELES[3] }], paymentSummary: { totalDueSeller: e('50.00') }, totalMarketplaceFee: e('6.00') });
COMMANDES.push({ orderId: '07-60000-00000', orderPaymentStatus: 'PAID', creationDate: '2026-12-03T10:00:00Z', _v: '2026-12-06', lineItems: [{ legacyItemId: '1100000500', title: MODELES[0] }], paymentSummary: { totalDueSeller: e('105.00') }, totalMarketplaceFee: e('12.00') });
const ORDERS = COMMANDES.map(({ _v, ...o }) => o);
const DATES = Object.fromEntries(COMMANDES.filter((c) => c._v).map((c) => [c.orderId, c._v]));
const FINANCES = Object.fromEntries(COMMANDES.filter((c) => c._v).map((c, i) => [c.orderId, { net: 0, frais: 0, devise: 'EUR', versement: c._v + 'T03:00:00.000Z', statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: i % 3 === 0 ? 2.4 : 0 }]));
// Dates de mise en ligne LUES : 6 des 14 annonces de novembre (les autres, vendues, ne sont plus dans les annonces).
const LISTINGS = COMMANDES.slice(0, 6).map((c, i) => ({ itemId: c.lineItems[0].legacyItemId, title: c.lineItems[0].title, depuis: iso(Date.parse(c.creationDate) - (4 + i * 3) * JOUR) }));

// Ce qu'Argent publierait (`vinted_urssaf_mois`) pour eBay : la règle refaite à la main ICI (reçu = dû − frais, daté au
// versement sinon à la commande, heure de Paris) — l'écran lit la vraie règle ; l'accord des deux est jugé (R).
const ymParis = (t) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(new Date(t)).slice(0, 7);
function publication(decalCts = 0) {
  const par = {};
  for (const c of COMMANDES) {
    if (c.orderPaymentStatus !== 'PAID' || c.cancelStatus || c.paymentSummary.totalDueSeller.currency !== 'EUR') continue;
    const ym = c._v ? c._v.slice(0, 7) : ymParis(Date.parse(c.creationDate));
    const p = par[ym] || (par[ym] = { n: 0, c: 0 });
    p.n++; p.c += Math.round(Number(c.paymentSummary.totalDueSeller.value) * 100) - Math.round(Number(c.totalMarketplaceFee.value) * 100);
  }
  if (par['2026-11']) par['2026-11'].c += decalCts;
  return { mois: Object.entries(par).map(([ym, p]) => ({ ym, n: p.n, ca: p.c / 100, par: { eBay: { n: p.n, ca: p.c / 100 } } })), sources: { Vinted: 'lu', eBay: 'lu' }, at: MAINTENANT };
}
const NOV = publication().mois.find((m) => m.ym === '2026-11');
// Le relevé Vinted (`vrm_stats_ventes`) : 3 ventes du même modèle — trop peu pour comparer.
const RELEVE = { l: [0, 1, 2].map((i) => ['Vinted', 'compte_test', 9000 + i, T_NOV + (5 + i) * JOUR, 60 + i, null, null, MODELES[0]]), at: MAINTENANT };

let SC = {};
const rows = () => [
  { id: 'main', data: {} },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
  ...(SC.commandesKO ? [] : [{ id: 'ebay_orders', data: { orders: ORDERS, capturedAt: MAINTENANT } }]),
  { id: 'ebay_listings', data: { items: LISTINGS, capturedAt: MAINTENANT } },
  ...(SC.versementsKO ? [] : [{ id: 'ebay_versements', data: { dates: DATES, commandes: FINANCES, capturedAt: MAINTENANT } }]),
];
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (er) { dit(false, quoi, 'a levé : ' + String((er && er.message) || er).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (er) => { console.log('KO  le port ' + PORT + ' est pris (' + er.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre, publie) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', acceptDownloads: true, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (er) => errs.push(er.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, s, pub, rel]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    localStorage.setItem('vinted_urssaf_mois', JSON.stringify(pub)); localStorage.setItem('vrm_stats_ventes', JSON.stringify(rel));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); if (sombre) localStorage.setItem('vrm_bascule_mineral_v1', '1');
    void s; } catch (_) {} }, [!!sombre, SESSION, publie, RELEVE]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    if ((SC.versementsKO && /id=eq\.ebay_versements/.test(u)) || (SC.commandesKO && /id=eq\.ebay_orders/.test(u))) return j({ message: 'panne' }, 500);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const R = rows();
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(R.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(R.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(R.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (1er janv. 2027) les chiffres et Argent attendent l'offre LUE : le banc joue le propriétaire abonné
  await pg.route('**/api/ebay**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(route.request().method() === 'POST'
    ? { ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] }
    : { ok: true, ready: true, canConsent: true }) }));
  return { ctx, pg, errs };
}
// L'app défile dans son propre conteneur : une capture « pleine page » ne montre que le haut. On capture l'écran,
// puis chaque bloc (la capture d'élément l'amène à l'écran).
const capt = async (pg, nom, blocs = true) => { try {
  await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true });
  await pg.screenshot({ path: path.join(CAPT, `ebay-chiffres-${nom}.png`) });
  if (blocs) for (const k of ['ouvendre', 'vite', 'releve']) { const el = await pg.$(`[data-ebc-bloc="${k}"]`); if (el) await el.screenshot({ path: path.join(CAPT, `ebay-chiffres-${nom}-${k}.png`) }); }
} catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const mesures = (pg) => pg.evaluate(() => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], pleins: 0 };
  for (const x of document.querySelectorAll('[data-ebc] button, [data-ebc] a, [data-ebc] select, [data-ebc] summary')) { const b = x.getBoundingClientRect(); if (b.width && b.height < 43.5) r.petits.push((x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30) + ' ' + Math.round(b.height)); }
  r.pleins = [...document.querySelectorAll('.sb-btn-plein, [data-variante="plein"]')].filter((x) => x.getBoundingClientRect().width > 0).length;
  return r;
});
const lu = (pg) => pg.waitForSelector('[data-ebc-bloc="releve"][data-etat="lu"]', { timeout: 30000 });

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    SC = {};
    let { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false, publication());
    await essaie('390 clair', async () => {
      await aller(pg, 'tab=plat_ebay&section=chiffres');
      await lu(pg);
      await pg.waitForTimeout(800);
      // O.
      const ov = await pg.$('[data-ebc-bloc="ouvendre"] [data-ou-vendre]');
      dit(!!ov, 'O1. « Où cette paire te rapporte le plus » : la calculette existante (src/OuVendre.jsx)');
      dit(!!(await pg.$('[data-ebc-bloc="ouvendre"] [data-ou-vendre-port]')), 'O2. le port payé par l’acheteur est dit');
      const txt = await pg.$eval('[data-ebc]', (x) => x.textContent);
      dit(!/conseill|sugg[eé]r|recommand/i.test(txt), 'O3. aucun prix proposé ni conseillé à l’écran');
      // V.
      const v = await pg.$eval('[data-ebc-bloc="vite"]', (x) => ({ etat: x.getAttribute('data-etat'), verdict: x.getAttribute('data-ebc-verdict'), e: x.querySelector('[data-ebc-site="ebay"]') && x.querySelector('[data-ebc-site="ebay"]').getAttribute('data-n'), ph: (x.querySelector('[data-ebc-phrase]') || x.querySelector('[data-ebc-raison]') || {}).textContent }));
      dit(v.etat === 'lu' ? (v.e === '6' && (v.verdict === 'peu' || v.verdict === 'seul') && /pas assez/.test(v.ph || '')) : /Vinted|—/.test(v.ph || ''),
        'V1. eBay : 6 ventes datées par LEUR annonce ; Vinted trop peu ⇒ « pas assez pour comparer » (ou Vinted pas su, dit)', JSON.stringify(v));
      // R.
      const R = await pg.$eval('[data-ebc-bloc="releve"]', (x) => ({ mois: x.getAttribute('data-ebc-mois'), recu: x.getAttribute('data-ebc-recu'), accord: x.getAttribute('data-ebc-accord'), apart: (x.querySelector('[data-ebc-apart]') || { getAttribute: () => null }).getAttribute('data-ebc-apart'), lignes: (x.querySelector('[data-ebc-lignes]') || { getAttribute: () => null }).getAttribute('data-ebc-lignes') }));
      dit(R.mois === '2026-12', 'R0. le relevé s’ouvre sur le mois courant (décembre)', JSON.stringify(R));
      await capt(pg, '390-clair');
      await pg.selectOption('[data-ebc-choix-mois]', '2026-11');
      await pg.waitForTimeout(400);
      const N = await pg.$eval('[data-ebc-bloc="releve"]', (x) => ({ recu: x.getAttribute('data-ebc-recu'), accord: x.getAttribute('data-ebc-accord'), n: (x.querySelector('[data-ebc-chiffre="ventes"]') || {}).textContent, apart: (x.querySelector('[data-ebc-apart]') || { getAttribute: () => null }).getAttribute('data-ebc-apart'), sansMois: (x.querySelector('[data-ebc-sans-mois]') || { getAttribute: () => null }).getAttribute('data-ebc-sans-mois'), lignes: x.querySelectorAll('[data-ebc-ligne]').length, recuTxt: (x.querySelector('[data-ebc-chiffre="recu"]') || {}).textContent }));
      dit(Number(N.recu) === Math.round(NOV.ca * 100) && N.accord === '1', `R1. novembre : reçu ${(NOV.ca).toFixed(2)} € = Argent (« = Argent »)`, JSON.stringify(N));
      dit(N.apart === '1' && /au moins/i.test(N.recuTxt || '') && N.sansMois === '1', 'R2. la vente en USD à part (« au moins »), le remboursement partiel dit hors de tout mois', JSON.stringify(N));
      dit(N.lignes >= Math.min(NOV.n, 20), `R3. une ligne par vente (${NOV.n} ; 20 d’abord)`, String(N.lignes));
      await capt(pg, '390-clair-novembre');
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }), pg.click('[data-ebc-export-csv]')]);
      const p = await dl.path(); const csv = p ? fs.readFileSync(p, 'utf8') : '';
      dit(csv.split(/\r?\n/).filter((l) => /^2026-1[01]-/.test(l)).length === NOV.n && /au moins/i.test(csv), `R4. le CSV : ${NOV.n} lignes de vente, « au moins » quand une vente est à part`, String(csv.split(/\r?\n/).length));
      const m = await mesures(pg);
      dit(m.horiz <= 0 && !m.petits.length && m.pleins <= 1, 'M1. 390 : aucun défilement horizontal, cibles ≥ 44 px, au plus un plein', JSON.stringify(m));
      dit(!errs.length, 'M2. aucune erreur de page', errs.join(' | '));
    });
    await ctx.close();

    // Un centime d'écart publié ⇒ « écart » dit.
    ({ ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, true, publication(1)));
    await essaie('390 sombre écart', async () => {
      await aller(pg, 'tab=plat_ebay&section=chiffres');
      await lu(pg);
      await pg.selectOption('[data-ebc-choix-mois]', '2026-11');
      await pg.waitForTimeout(400);
      const a = await pg.getAttribute('[data-ebc-bloc="releve"]', 'data-ebc-accord');
      dit(a === '0', 'R5. un centime d’écart avec Argent ⇒ « écart » dit, jamais lissé', a);
      await capt(pg, '390-sombre-ecart');
    });
    await ctx.close();

    // 1512 sombre.
    ({ ctx, pg, errs } = await ouvrir(b, { width: 1512, height: 982 }, true, publication()));
    await essaie('1512 sombre', async () => {
      await aller(pg, 'tab=plat_ebay&section=chiffres');
      await lu(pg);
      await pg.selectOption('[data-ebc-choix-mois]', '2026-11');
      await pg.waitForTimeout(400);
      await capt(pg, '1512-sombre');
      await pg.evaluate(() => { localStorage.setItem('vinted_dark', 'false'); });
      dit(!errs.length, 'M3. 1512 : aucune erreur de page', errs.join(' | '));
    });
    await ctx.close();
    ({ ctx, pg, errs } = await ouvrir(b, { width: 1512, height: 982 }, false, publication()));
    await essaie('1512 clair', async () => { await aller(pg, 'tab=plat_ebay&section=chiffres'); await lu(pg); await pg.selectOption('[data-ebc-choix-mois]', '2026-11'); await capt(pg, '1512-clair'); });
    await ctx.close();

    // P. pannes
    SC = { commandesKO: true };
    ({ ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false, publication()));
    await essaie('panne commandes', async () => {
      await aller(pg, 'tab=plat_ebay&section=chiffres');
      await pg.waitForSelector('[data-ebc-bloc="releve"][data-etat="pas-su"]', { timeout: 30000 });
      const t = await pg.$eval('[data-ebc-bloc="releve"]', (x) => x.textContent);
      dit(!!(await pg.$('[data-ebc-raison="commandes"]')) && !/\b0,00\s?€/.test(t), 'P1. commandes illisibles ⇒ la raison dite, jamais 0,00 €', t.slice(0, 160));
      await capt(pg, '390-panne');
    });
    await ctx.close();
    SC = { versementsKO: true };
    ({ ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false, publication()));
    await essaie('panne versements', async () => {
      await aller(pg, 'tab=plat_ebay&section=chiffres');
      await lu(pg);
      await pg.selectOption('[data-ebc-choix-mois]', '2026-11').catch(() => {});
      await pg.waitForTimeout(400);
      const pub = await pg.$eval('[data-ebc-chiffre="pub"]', (x) => ({ c: x.getAttribute('data-c'), t: x.textContent }));
      dit(pub.c === 'pas-su' && /—/.test(pub.t), 'P2. Finances pas lues ⇒ sponsorisation « — », jamais 0', JSON.stringify(pub));
    });
    await ctx.close();
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'}  ebay-chiffres : ${okc} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
