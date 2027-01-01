// Banc : eBay › STATISTIQUES (22 déc., lot ebay-stats — src/ebay/stats/StatsEbay.jsx, docs/etudes/stats-ebay.md).
// Rendu réel (dist/, ou BANC_DIST), base et route eBay FAUSSES, données INVENTÉES (aucune donnée réelle). 390 px tactile et
// 1512 px, clair et sombre ; captures dans BANC_CAPT (défaut scripts/bancs/captures/) — à REGARDER (§6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-stats.cjs
// On exige :
//   E. Ensemble : vendu = Σ dû au vendeur (frais compris, `ca` de ventesDeclarables), reçu = Σ (dû − frais), 6 commandes ; bénéfice « — » tant
//      qu'aucun prix d'achat n'est relié (jamais 0) ; la phrase « 6 ventes sans prix d'achat » mène au geste ;
//   T. Trafic : impressions 1 000, vues 50, clic 5 %, conversion 4 % (recalculés), « au moins » quand un compte manque ;
//      sources en barres ; tableau par annonce ;
//   O. Offres : 60 % acceptées (6 sur 10), remise 15 % ; aucun pseudo d'acheteur à l'écran ;
//   G. Porte de plan : `stats` répond 402 « offre » ⇒ Ensemble reste, les autres vues disent « à partir de 20 € » ;
//   P. Panne : la route stats « injoignable » ⇒ « — » et la raison, jamais 0 ;
//   M. 390 : aucun défilement horizontal, cibles ≥ 44 px, au plus un bouton plein ; aucune erreur de page ; CSV téléchargé.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7987;
const MAINTENANT = Date.parse('2026-12-22T09:00:00.000Z');
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const SESSION = { access_token: 'aaa.bbb.banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'banc@exemple.fr' } };
const e = (v, c = 'EUR') => ({ value: String(v), currency: c });

// Commandes INVENTÉES : 6 dans les 30 derniers jours (2 pays, 2 acheteurs revenus), 2 avant (période précédente).
const MODELES = ['Nike Dunk Low Panda 42', 'Adidas Samba OG noire 41', 'New Balance 550 blanche 43', 'Nike Air Max 90 44'];
const CMD = [
  [3, 80, 10, 'FR', 'acheteur_a', true], [5, 120, 15, 'DE', 'acheteur_b', false], [8, 60, 8, 'FR', 'acheteur_c', false],
  [12, 95, 12, 'FR', 'acheteur_a', true], [17, 70, 9, 'BE', 'acheteur_d', false], [25, 110, 14, 'FR', 'acheteur_e', false],
  [36, 50, 7, 'FR', 'acheteur_b', false], [44, 65, 8, 'FR', 'acheteur_f', false],
];
const ORDERS = CMD.map(([j, du, fr, pays, qui, offre], i) => ({
  orderId: '07-9' + String(i).padStart(4, '0') + '-00000', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', creationDate: iso(MAINTENANT - j * JOUR - 3600e3 * (i + 2)),
  buyer: { username: qui }, lineItems: [{ legacyItemId: String(1200000000 + i), sku: 'VRM-' + (40 + i), title: MODELES[i % 4], quantity: 1, lineItemCost: e(du), purchaseMarketplaceId: pays === 'DE' ? 'EBAY_DE' : 'EBAY_FR', properties: { fromBestOffer: offre, soldViaAdCampaign: i === 1 } }],
  fulfillmentStartInstructions: [{ shippingStep: { shipTo: { contactAddress: { countryCode: pays } } } }],
  paymentSummary: { totalDueSeller: e(du.toFixed(2)) }, totalMarketplaceFee: e(fr.toFixed(2)),
}));
const RECENTES = CMD.filter(([j]) => j < 30);
const VENDU = RECENTES.reduce((s, c) => s + c[1], 0), RECU = RECENTES.reduce((s, c) => s + c[1] - c[2], 0);
const FINANCES = Object.fromEntries(ORDERS.map((o, i) => [o.orderId, { net: 0, frais: 0, devise: 'EUR', versement: iso(Date.parse(o.creationDate) + 3 * JOUR), statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: i === 1 ? 4.5 : 0 }]));
const LISTINGS = [0, 1, 2, 3, 4].map((i) => ({ itemId: String(1300000000 + i), title: MODELES[i % 4] + ' bis', price: String(60 + i * 10), currency: 'EUR', qty: i === 4 ? '0' : '1', depuis: iso(MAINTENANT - (20 + i * 25) * JOUR), sku: 'VRM-' + (60 + i) }));
// Le trafic (forme de lireRapportTrafic) : 30 jours, 1 000 impressions dont 800 en recherche, 40 vues de la recherche (5 %).
const jourCle = (t) => new Date(t).toISOString().slice(0, 10);
const TRAFIC = { lignes: Array.from({ length: 30 }, (_, k) => ({ cle: jourCle(MAINTENANT - (30 - k) * JOUR), impressions: k < 20 ? 40 : 20, impressionsRecherche: k < 20 ? 32 : 16, impressionsBoutique: 4, vues: k < 10 ? 2 : k < 20 ? 2 : 1, vuesRecherche: k < 20 ? 2 : 0, vuesBoutique: 0, vuesDirect: 0, vuesHorsEbay: 0, vuesAutres: k < 20 ? 0 : 1, ventes: k % 5 === 0 ? 1 : 0 })), majLe: iso(MAINTENANT) };
const ANNONCES_T = { lignes: LISTINGS.map((a, i) => ({ cle: a.itemId, titre: a.title, impressions: [400, 300, 200, 100, 0][i], impressionsRecherche: [320, 240, 160, 80, 0][i], vues: [20, 15, 10, 5, 0][i], vuesRecherche: [16, 12, 8, 4, 0][i], ventes: [2, 0, 0, 0, 0][i] })) };
const OFFRES = { n: 12, parEtat: { Accepted: 6, Declined: 2, Expired: 1, Countered: 1, Active: 2, Pending: 0, autre: 0 }, remises: [0.1, 0.2, 0.15], complet: true };
const statsRep = () => ({ ok: true, cache: false, at: MAINTENANT, periode: { jours: 30 }, trafic: TRAFIC, precedent: { lignes: TRAFIC.lignes.map((l) => ({ ...l, vues: 1 })) }, annonces: ANNONCES_T, offres: OFFRES });
const RELEVE = { l: [0, 1, 2, 3, 4, 5].map((i) => ['Vinted', 'compte_test', 9100 + i, MAINTENANT - (3 + i * 4) * JOUR, 55 + i * 5, null, null, MODELES[i % 4]]), at: MAINTENANT };

let SC = {};
const rows = () => [
  { id: 'main', data: { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' } } },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
  { id: 'ebay_orders', data: { orders: ORDERS, capturedAt: MAINTENANT } },
  { id: 'ebay_listings', data: { items: LISTINGS, capturedAt: MAINTENANT } },
  { id: 'ebay_versements', data: { dates: {}, commandes: FINANCES, horsVente: { EUR: { total: 6.4, n: 3, types: { AD_FEE: 4.5, INSERTION_FEE: 1.9 } } }, capturedAt: MAINTENANT } },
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
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', acceptDownloads: true, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (er) => errs.push(er.message));
  const appels = [];
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, rel]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    localStorage.setItem('vrm_stats_ventes', JSON.stringify(rel)); localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert' }));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); if (sombre) localStorage.setItem('vrm_bascule_mineral_v1', '1');
  } catch (_) {} }, [!!sombre, RELEVE]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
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
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url())
    ? JSON.stringify({ ok: true, acces: true, statut: 'active', plan: 'illimite', configure: true, proprietaire: true, ouvertes: ['vinted', 'ebay', 'leboncoin', 'vestiaire'] }) : '{"pret":true}' }));   // (31 déc.) sans l'offre lue, eBay reste fermé : le banc ne voyait plus aucun écran
  await pg.route('**/api/ebay**', (route) => {
    const q = route.request(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (_) {}
    appels.push(b.action || '');
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (q.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    if (b.action === 'stats') return SC.offre ? j({ ok: false, reason: 'offre', error: 'offre' }, 402) : SC.panne ? j({ ok: false, reason: 'injoignable', error: 'panne' }, 502) : j(statsRep());
    if (b.action === 'pubrapport') return j({ ok: true, annonces: [{ listingId: '1200000001', sku: 'VRM-41', ventes: 1, pub: 4.5, recu: 105, commandes: ['07-90001-00000'] }], sansAnnonce: 0 });
    if (b.action === 'retours') return j({ ok: true, retours: [{ returnId: 'r1', orderId: '07-90002-00000', motif: 'WRONG_SIZE', date: iso(MAINTENANT - 4 * JOUR), etat: 'OPEN' }] });
    if (b.action === 'sante') return j({ ok: true, niveau: { niveau: 'ABOVE_STANDARD', programme: 'PROGRAM_FR', evalueLe: iso(MAINTENANT - 2 * JOUR), prevu: 'TOP_RATED', metriques: [{ cle: 'DEFECTIVE_TRANSACTION_RATE', nom: 'Taux de transactions problématiques', valeur: 0.4, seuil: 2, niveau: 'TOP_RATED' }, { cle: 'SHIPPING_MISS_RATE', nom: 'Envois en retard', valeur: 1.2, seuil: 3, niveau: 'ABOVE_STANDARD' }] } });
    if (b.action === 'evaluationsrecues') return j({ ok: true, score: 214, pourcent: 99.5, an: { positives: 41, neutres: 1, negatives: 0 }, dernieres: [] });
    if (b.action === 'litiges') return j({ ok: true, paiement: [], reclamations: [], cas: [] });
    return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
  });
  return { ctx, pg, errs, appels };
}
const capt = async (pg, nom) => { try { await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-stats-${nom}.png`) }); } catch (_) {} };
// (23 déc., train eBay) `?tab=plat_ebay&section=stats` ouvre maintenant Ventes filtré sur eBay (une-verite, 12 déc. : une section
// inconnue de PLACE_SECTION n'est pas une place). Le chemin du vendeur : l'onglet eBay, la feuille du « ⋯ », la rubrique « Statistiques »
// (« Tous les outils eBay »).
// (1er janv.) Les bulles de la première visite (« Suivant », « Compris ») arrivent juste après l'écran et couvraient parfois la touche visée :
// le banc les attend et les ferme par LEUR bouton, comme le vendeur, avant de toucher.
const fermerBulles = async (pg) => { let ok = await pg.waitForSelector('[data-eba-bulle-ok]', { timeout: 4000 }).catch(() => null); for (let k = 0; ok && k < 8; k++) { await ok.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(250); ok = await pg.$('[data-eba-bulle-ok]'); } };
const aller = async (pg) => {
  const u = `http://localhost:${PORT}/?tab=ebay`;
  try { await pg.goto(u, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(u, { waitUntil: 'domcontentloaded' }); }
  await pg.waitForSelector('[data-ebe-reglages]', { timeout: 30000 });
  await fermerBulles(pg);
  await pg.click('[data-ebe-reglages]');   // « Tous les outils eBay » ⇒ la feuille des rubriques
  await pg.click('[data-ebe-rubrique="stats"]', { timeout: 15000 });
  // La bulle d'accompagnement (une fois, « Compris ») de la rubrique : le vendeur la ferme, le banc aussi.
  try { await pg.waitForSelector('[data-ebst-mur], [data-ebst-offre]', { timeout: 30000 }); const ok = await pg.waitForSelector('[data-eba-bulle-ok]', { timeout: 2500 }).catch(() => null); if (ok) { await ok.click(); await pg.waitForTimeout(300); } } catch (_) { /* le contrôle suivant le dira */ }
};
const vue = async (pg, v) => { await pg.click(`[data-ebst-vue="${v}"]`); await pg.waitForSelector(`[data-ebst-vue-active="${v}"]`, { timeout: 10000 }); await pg.waitForTimeout(500); };
const tuile = (pg, k) => pg.$eval(`[data-ebst-tuile="${k}"]`, (x) => ({ n: x.getAttribute('data-n'), t: x.textContent })).catch(() => null);
const mesures = (pg) => pg.evaluate(() => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], pleins: 0 };
  for (const x of document.querySelectorAll('[data-ebst] button, [data-ebst] a, [data-ebst] select')) { const b = x.getBoundingClientRect(); const el = x.closest('.n-v3-pilule') || x; const h = el.getBoundingClientRect().height; if (b.width && h < 43.5) r.petits.push(((x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30)) + ':' + Math.round(h)); }
  r.pleins = [...document.querySelectorAll('.sb-btn-plein, [data-variante="plein"]')].filter((x) => x.getBoundingClientRect().width > 0).length;
  return r;
});
const prix = (t) => { const m = /(\d[\d\s\u202f\u00a0]*,\d{2})/.exec(t || ''); return m ? Number(m[1].replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')) : null; };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build (ou BANC_DIST)'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, false, '1512-clair'], [{ width: 1512, height: 982 }, true, '1512-sombre']]) {
      SC = {};
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie(nom, async () => {
        await aller(pg);
        // (31 déc., Julien : « les mêmes statistiques et les mêmes graphiques que Vinted ») L'Ensemble est le MUR COMMUN (src/graphes/),
        // sur eBay seul ; les tuiles de la période (vendu, reçu, commandes, bénéfice) sont dans la vue Argent, mêmes comptes.
        await pg.waitForSelector('[data-ebst-mur]', { timeout: 30000 });
        await pg.waitForTimeout(800);
        const mur = await pg.evaluate(() => { const x = document.querySelector('[data-gx-mur]'); return x ? { site: x.getAttribute('data-gx-site'), n: Number(x.getAttribute('data-gx-n')) } : null; });
        dit(mur && mur.site === 'eBay' && mur.n > 0, 'E0. Ensemble : les graphiques communs, sur eBay seul', JSON.stringify(mur));
        await capt(pg, nom + '-ensemble');
        await vue(pg, 'argent');
        const ca = await tuile(pg, 'ca'), recu = await tuile(pg, 'recu'), ben = await tuile(pg, 'benefice'), n = await tuile(pg, 'commandes');
        dit(ca && Math.abs(prix(ca.t) - VENDU) < 0.01, `E1. vendu = ${VENDU} € (dû au vendeur, frais compris, 6 commandes de 30 j)`, ca && ca.t);
        dit(recu && Math.abs(prix(recu.t) - RECU) < 0.01, `E2. reçu = ${RECU} € (dû − frais)`, recu && recu.t);
        dit(n && n.n === '6', 'E3. 6 commandes', n && n.t);
        dit(ben && ben.n === 'pas-su' && /—/.test(ben.t) && /sur 0/.test(ben.t), 'E4. bénéfice « — » sur 0 / 6 sans prix d’achat (jamais 0)', ben && ben.t);
        dit(!!(await pg.$('[data-ebst-conseil="achat"] button')), 'E5. la phrase « ventes sans prix d’achat » a son geste');
        if (nom === '390-clair') {
          const m = await mesures(pg);
          dit(m.horiz <= 0 && !m.petits.length && m.pleins <= 1, 'M1. 390 : aucun défilement horizontal, cibles ≥ 44 px, au plus un plein', JSON.stringify(m));
          const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }), pg.click('[data-ebst-csv]')]);
          const p = await dl.path(); const csv = p ? fs.readFileSync(p, 'utf8') : '';
          dit(csv.trim().split(/\r?\n/).length === 7 && /;/.test(csv), 'M2. CSV : un en-tête + 6 commandes, « ; »', String(csv.split(/\r?\n/).length));
        }
        await vue(pg, 'trafic');
        await pg.waitForSelector('[data-ebst-tuile="impressions"]', { timeout: 15000 });
        const im = await tuile(pg, 'impressions'), cl = await tuile(pg, 'clic'), co = await tuile(pg, 'conversion');
        dit(im && /1\s?000/.test(im.t.replace(/[\u202f\u00a0]/g, ' ')), 'T1. impressions 1 000', im && im.t);
        dit(cl && /5\s?%/.test(cl.t.replace(/[\u202f\u00a0]/g, ' ')), 'T2. taux de clic 5 % (40 ÷ 800, recalculé)', cl && cl.t);
        dit(co && /12\s?%/.test(co.t.replace(/[\u202f\u00a0]/g, ' ')), 'T3. conversion 12 % (6 ventes ÷ 50 vues)', co && co.t);
        dit(!!(await pg.$('[data-ebst-classement="sources"]')) && !!(await pg.$('[data-ebst-annonce]')), 'T4. sources et tableau par annonce');
        await capt(pg, nom + '-trafic');
        for (const v of ['ventes', 'argent', 'stock', 'acheteurs', 'service']) { await vue(pg, v); await capt(pg, nom + '-' + v); }
        await vue(pg, 'offres');
        const ta = await tuile(pg, 'taux'), re = await tuile(pg, 'remise');
        dit(ta && /60\s?%/.test(ta.t.replace(/[\u202f\u00a0]/g, ' ')), 'O1. 60 % acceptées (6 sur 10 tranchées)', ta && ta.t);
        dit(re && /15\s?%/.test(re.t.replace(/[\u202f\u00a0]/g, ' ')), 'O2. remise moyenne 15 %', re && re.t);
        const tout = await pg.$eval('[data-ebst]', (x) => x.textContent);
        dit(!/acheteur_[a-f]/.test(tout), 'O3. aucun pseudo d’acheteur à l’écran');
        await capt(pg, nom + '-offres');
        dit(!(await pg.$('[data-ebst-vue="sites"]')), 'S1. plus de vue « Vinted et eBay » : un écran eBay ne montre qu’eBay (31 déc.)');
        dit(!errs.length, `M3. ${nom} : aucune erreur de page`, errs.join(' | '));
      });
      await ctx.close();
    }
    SC = { offre: true };
    let { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false);
    await essaie('porte de plan', async () => {
      await aller(pg); await pg.waitForSelector('[data-ebst-mur]', { timeout: 30000 }); await pg.waitForTimeout(800);
      dit(!!(await pg.$('[data-ebst-offre]')), 'G1. 402 « offre » ⇒ Ensemble montré, « à partir de 20 € » dit');
      await vue(pg, 'trafic');
      dit(!!(await pg.$('[data-ebst-offre]')) && !(await pg.$('[data-ebst-tuile="impressions"]')), 'G2. Trafic fermé : « à partir de 20 € », aucun chiffre');
      await capt(pg, '390-offre');
    });
    await ctx.close();
    SC = { panne: true };
    ({ ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, true));
    await essaie('panne', async () => {
      await aller(pg); await pg.waitForSelector('[data-ebst-mur]', { timeout: 30000 });
      await vue(pg, 'trafic');
      const p = await pg.$eval('[data-ebst-pas-su]', (x) => ({ r: x.getAttribute('data-ebst-pas-su'), t: x.textContent })).catch(() => null);
      dit(p && p.r === 'injoignable' && /—/.test(p.t), 'P1. stats injoignable ⇒ « — » et la raison, jamais 0', JSON.stringify(p));
      await vue(pg, 'offres');
      const ta = await tuile(pg, 'taux');
      dit(ta && ta.n === 'pas-su' && /—/.test(ta.t), 'P2. offres pas lues ⇒ « — »', ta && ta.t);
      await capt(pg, '390-sombre-panne');
    });
    await ctx.close();
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'}  ebay-stats : ${okc} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
