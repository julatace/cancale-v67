// ════════════════════════════════════════════════════════════════════════════
//  CE QUE VRM LIT CHEZ eBAY, COMPARÉ À LA DOCUMENTATION D'eBAY (1er janv. 2027, lot v24-ebay-api)
//        node scripts/audit-ebay-documentation.cjs [--mutation=nom] [--prouve]
//  Données INVENTÉES, aucun appel réel (fetch simulé, base en mémoire). Sources : docs/passation/2027-01-01-ebay-api.md.
//   M  le motif d'une annulation : `getOrders` rend toujours `cancelRequests` vide, `getOrder` le remplit ⇒ VRM le lit
//      (M1), l'écran des annulées le dit (M2), la page suivante ne l'efface pas (M3), il n'est pas relu sans changement
//      (M4), une panne n'écrit rien et se rejoue (M5), une annulation retirée l'oublie (M6), 4 commandes au plus (M7) ;
//   E  l'étiquette fournie par eBay : seulement si eBay le dit (`shippingLabelProvidedBy: EBAY`), sinon rien (E1), dite
//      sur le colis à poster (E2), sans jamais acheter ;
//   R  aucune adresse ni aucun appel qu'eBay a ARRÊTÉ n'est encore appelé par `api/` (R1…).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
let RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUTS = {
  'motif-efface': ['api/_lib/ebay-synchronisation.js', '...garderMotifAnnulation(orders.get(o.orderId),o)', '...o'],
  'motif-relu': ['api/_lib/ebay-relecture.js', ' && o._annulationEtat !== etat(o)', ''],
  'sans-plafond': ['api/_lib/ebay-relecture.js', '.slice(0, MOTIFS_MAX)', ''],
  'etiquette-supposee': ['api/_lib/ebay-a-expedier.js', '  if (!v.length) return null;', "  if (!v.length) return 'ebay';"],
  'versements-anciens': ['api/_lib/ebay-tableau.js', '&limit=200`, token', '&limit=50&sort=payoutDate`, token'],
  'promues-une-page': ['api/_lib/ebay-apres-vente.js', 'page<10&&url', 'page<1&&url'],
  'gerer-une-page': ['api/_lib/ebay-gerer.js', 'Math.min(pages, 5)', 'Math.min(pages, 1)'],
  'appel-arrete': ['api/_lib/ebay-photo.js', "'https://apim.ebay.com/commerce/media/v1_beta/image'", "'https://api.ebay.com/ws/UploadSiteHostedPictures'"],
};
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = Object.keys(MUTS);
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (c === 1) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-doc-'));
  for (const d of ['api', 'src']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  const [f, a, b] = MUTS[MUT], p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); }
  fs.writeFileSync(p, s.replace(a, b)); RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);
const essaie = async (q, f) => { try { await f(); } catch (e) { dit(false, q + ' (a levé)', (e && e.message) || e); } };

const OWNER = '11111111-1111-4111-8111-111111111111';
process.env.SUPABASE_URL = 'https://banc.supabase.co'; process.env.SUPABASE_SERVICE_KEY = 'svc'; process.env.VRM_OWNER_UID = OWNER;

(async () => {
  // ── Une base en mémoire (PostgREST, le strict nécessaire) et un faux eBay ──
  const base = new Map(); const appels = []; let panne = false;
  const detail = {};
  globalThis.fetch = async (url, o = {}) => {
    const u = String(url), m = o.method || 'GET', js = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { 'content-type': 'application/json' } });
    if (u.startsWith('https://banc.supabase.co/rest/v1/app_data')) {
      const id = decodeURIComponent((/[?&]id=eq\.([^&]*)/.exec(u) || [])[1] || '');
      if (m === 'GET') return js(base.has(id) ? [{ id, data: base.get(id), owner: OWNER }] : []);
      const c = JSON.parse(o.body || '{}'), l = Array.isArray(c) ? c : [c];
      for (const x of l) if (x.data) base.set(x.id || id, x.data);
      return js(l.map((x) => ({ id: x.id || id, data: x.data })), m === 'POST' ? 201 : 200);
    }
    const g = /^https:\/\/api\.ebay\.com\/sell\/fulfillment\/v1\/order\/([^/?]+)$/.exec(u);
    if (g) { const id = decodeURIComponent(g[1]); appels.push(id); return panne ? js({}, 500) : detail[id] ? js(detail[id]) : js({}, 404); }
    return js({}, 404);
  };
  const jour = (n) => new Date(Date.now() - n * 86400000).toISOString();
  const cmd = (id, etat, requetes = [], n = 1) => ({ orderId: id, creationDate: jour(n), cancelStatus: { cancelState: etat, cancelRequests: requetes }, orderFulfillmentStatus: 'NOT_STARTED', orderPaymentStatus: 'FULLY_REFUNDED', pricingSummary: { total: { value: '40.0', currency: 'EUR' } }, lineItems: [{ title: 'Veste inventée', sku: 'VRM-9', legacyItemId: '1101' }] });
  const DEM = [{ cancelInitiator: 'Buyer', cancelReason: 'ORDER_MISTAKE', cancelRequestedDate: jour(1), cancelCompletedDate: jour(0.5), cancelRequestState: 'APPROVED' }];

  await essaie('M', async () => {
    const R = await imp('api/_lib/ebay-relecture.js'), S = await imp('api/_lib/ebay-synchronisation.js');
    const A = '12-00001-00001', N = '12-00002-00002';
    const page = { orders: [cmd(A, 'CANCELED'), cmd(N, 'NONE_REQUESTED')], total: 2, offset: 0 };
    base.set('ebay_orders', S.fusionPageCommandesEbay(null, page, 0, 1, 'g1'));
    detail[A] = cmd(A, 'CANCELED', DEM);
    const lire = () => (base.get('ebay_orders').orders.find((x) => x.orderId === A) || {});
    const passe = () => R.relireMotifsAnnulation({ owner: OWNER, token: 'AT', orders: base.get('ebay_orders').orders });
    panne = true; await passe(); panne = false;
    dit(!lire()._annulationEtat && (lire().cancelStatus.cancelRequests || []).length === 0 && appels.length === 1, 'M5 eBay en panne ⇒ rien d\'écrit, ce sera rejoué', JSON.stringify(lire().cancelStatus));
    appels.length = 0; await passe();
    dit(JSON.stringify(appels) === JSON.stringify([A]) && lire().cancelStatus.cancelRequests.length === 1, 'M1 la commande annulée est relue par getOrder (elle seule), son motif rangé', JSON.stringify([appels, lire().cancelStatus]));
    const V = await imp('src/ventesAnnulees.js');
    dit(/cancelInitiator/.test(fs.readFileSync(path.join(RACINE, 'src/ventesAnnulees.js'), 'utf8')) && !!V && lire().cancelStatus.cancelRequests[0].cancelInitiator === 'Buyer', 'M2 la forme rangée est celle que lit l\'écran des annulées (`cancelInitiator`)');
    base.set('ebay_orders', S.fusionPageCommandesEbay(base.get('ebay_orders'), page, 0, 2, 'g2'));
    dit((lire().cancelStatus.cancelRequests || []).length === 1, 'M3 la relecture suivante (cancelRequests vide, comme eBay le rend) n\'efface pas le motif', JSON.stringify(lire().cancelStatus));
    appels.length = 0; await passe();
    dit(appels.length === 0, 'M4 le même état d\'annulation n\'est pas relu à chaque passage (quota)', appels.join(','));
    base.set('ebay_orders', S.fusionPageCommandesEbay(base.get('ebay_orders'), { orders: [cmd(A, 'NONE_REQUESTED')], total: 1, offset: 0 }, 0, 3, 'g3'));
    dit((lire().cancelStatus.cancelRequests || []).length === 0, 'M6 plus aucune annulation ⇒ l\'ancien motif n\'est pas gardé');
    const beaucoup = Array.from({ length: 12 }, (_, i) => cmd('12-1000' + i + '-00001', 'CANCELED', [], i));
    dit(R.annulationsALire(beaucoup).length === 4 && R.annulationsALire(beaucoup)[0].orderId === beaucoup[0].orderId, 'M7 quatre commandes au plus par passage, les plus récentes d\'abord');
  });

  await essaie('E', async () => {
    const X = await imp('api/_lib/ebay-a-expedier.js');
    const o = (par) => ({ orderId: '12-00003-00003', creationDate: jour(1), cancelStatus: { cancelState: 'NONE_REQUESTED', cancelRequests: [] }, orderFulfillmentStatus: 'NOT_STARTED', orderPaymentStatus: 'PAID', lineItems: [{ title: 'Veste inventée', sku: 'VRM-9', legacyItemId: '1101', lineItemFulfillmentStatus: 'NOT_STARTED', ...(par ? { program: { ebayShipping: { shippingLabelProvidedBy: par } } } : {}) }], fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }] });
    dit(X.etiquetteDe(o('EBAY')) === 'ebay' && X.etiquetteDe(o(null)) === null && X.etiquetteDe(o('AUTRE')) === null, 'E1 « étiquette d\'eBay » seulement quand eBay le dit ; rien de lu ou valeur inconnue ⇒ rien d\'affirmé');
    const c = X.colisEbay([o('EBAY')]);
    dit(c.aPoster.length === 1 && c.aPoster[0].etiquette === 'ebay', 'E2 le colis à poster le porte', JSON.stringify(c.aPoster[0] && c.aPoster[0].etiquette));
    dit(/data-colis-ebay-etiquette=/.test(fs.readFileSync(path.join(RACINE, 'src/ebay/EnvoiHorsUE.jsx'), 'utf8')) && /<AvantDePosterEbay/.test(fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8')), 'E3 la ligne du colis eBay le dit');
  });

  // getPayouts : 200 par page au plus, 20 par défaut, du plus récent au plus ancien SAUF `sort=payoutDate` (croissant) — comme le dit la documentation.
  await essaie('V', async () => {
    const T = await imp('api/_lib/ebay-tableau.js'); const pages = [];
    const versements = Array.from({ length: 85 }, (_, i) => ({ payoutId: 'P' + i, payoutStatus: 'SUCCEEDED', payoutDate: jour(i), amount: { value: '10.00', currency: 'EUR' } }));
    const fetcher = async (url) => {
      const u = new URL(url), js = (x) => new Response(JSON.stringify(x), { status: 200 }), n = Number(u.searchParams.get('limit') || 20);
      if (/\/payout$/.test(u.pathname)) { const l = u.searchParams.get('sort') === 'payoutDate' ? versements.slice().reverse() : versements; return js({ payouts: l.slice(0, Math.min(200, n)), total: l.length }); }
      if (/\/transaction$/.test(u.pathname)) { pages.push(n); return js({ transactions: [], total: 0 }); }
      return js({ totalFunds: { value: '5', currency: 'EUR' }, availableFunds: { value: '5', currency: 'EUR' }, fundsOnHold: { value: '0', currency: 'EUR' }, processingFunds: { value: '0', currency: 'EUR' } });
    };
    const t = T.creerTableauEbay({ accessToken: async () => ({ ok: true, token: 'AT' }), tradingCall: async () => ({ ok: false, status: 0 }), lireXml: () => null, fetcher });
    const r = await t.lireArgent('AT');
    dit(Array.isArray(r.versements) && r.versements.some((x) => x.id === 'P0') && r.versements.length === 85, 'V1 85 versements en 90 jours : le dernier arrivé est lu, aucun ne manque', JSON.stringify([r.raison, (r.versements || []).length, ((r.versements || [])[0] || {}).id]));
    const p = await t.paiements({}, {});
    dit(JSON.stringify(p.body).includes('"P0"'), 'V2 l\'écran des paiements montre le dernier versement', JSON.stringify(p.body).slice(0, 200));
    dit(pages.length > 0 && pages.every((n) => n === 1000), 'V3 1 000 mouvements par page (le maximum documenté)', pages.join(','));
  });

  // getAds : 500 par page au plus, la suite par `next`. GetMyeBaySelling : 200 par page.
  await essaie('P', async () => {
    const A = await imp('api/_lib/ebay-apres-vente.js');
    const json = (x) => new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } });
    const ads = Array.from({ length: 620 }, (_, i) => ({ adId: 'a' + i, listingId: String(110000000000 + i), bidPercentage: '5.0', adStatus: 'ACTIVE' }));
    const fetcher = async (url) => {
      const u = new URL(url), o = Number(u.searchParams.get('offset') || 0);
      if (/\/ad_campaign$/.test(u.pathname)) return json({ total: 1, campaigns: [{ campaignId: 'C1', campaignName: 'Banc', campaignStatus: 'RUNNING', marketplaceId: 'EBAY_FR', fundingStrategy: { fundingModel: 'COST_PER_SALE', bidPercentage: '5.0' } }] });
      if (/\/ad$/.test(u.pathname)) return json({ total: 620, ads: ads.slice(o, o + 500), ...(o + 500 < 620 ? { next: `https://api.ebay.com${u.pathname}?limit=500&offset=${o + 500}` } : {}) });
      return json({});
    };
    const av = A.creerApresVenteEbay({ accessToken: async () => ({ ok: true, token: 'AT' }), tradingCall: async () => ({ ok: false }), apiOrigin: 'https://api.ebay.com', fetcher });
    const r = await av.promotion({}, { owner: OWNER });
    dit(((r.body && r.body.promues) || []).length === 620, 'P1 620 annonces promues : toutes lues, la 501e n\'est pas dite « sans promotion »', JSON.stringify([r.status, ((r.body && r.body.promues) || []).length]));
    const G = await imp('api/_lib/ebay-gerer.js'); const T = 205;
    const trading = async (t, appel, inner) => {
      const pg = Number((/<PageNumber>(\d+)/.exec(inner) || [])[1] || 1);
      const l = Array.from({ length: T }, (_, i) => i).slice((pg - 1) * 200, pg * 200).map((i) => `<Item><ItemID>${120000000000 + i}</ItemID><Title>Inventé ${i}</Title><ListingType>FixedPriceItem</ListingType><SellingStatus><CurrentPrice currencyID="EUR">10.00</CurrentPrice></SellingStatus><QuantityAvailable>1</QuantityAvailable></Item>`).join('');
      return { ok: true, status: 200, ack: 'Success', err: '', xml: `<?xml version="1.0"?><GetMyeBaySellingResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ActiveList><ItemArray>${l}</ItemArray><PaginationResult><TotalNumberOfPages>2</TotalNumberOfPages><TotalNumberOfEntries>${T}</TotalNumberOfEntries></PaginationResult></ActiveList></GetMyeBaySellingResponse>` };
    };
    const g = G.creerGererEbay({ jeton: async () => ({ ok: true, token: 'AT' }), trading, fetcher, apiOrigin: 'https://api.ebay.com', marche: () => ({ marketplace: 'EBAY_FR', devise: 'EUR', siteId: '71', pays: 'FR', langue: 'fr-FR' }), lireDonnee: async () => null, modifierDonnee: async () => false, ligneDe: (b) => b, plancherDeListing: async () => null, plancherDeSku: async () => null, transporteurs: async () => ({ body: {} }), expedier: async () => ({ body: {} }), lireEtiquettes: async () => [], listerCopies: async () => [], maintenant: () => Date.now() });
    const q = await g.actions.gererannonces({}, { owner: OWNER, compte: { principal: true } });
    dit(((q.body && q.body.annonces) || []).length === T && q.body.complet === true, 'P2 205 annonces en ligne : les 205 dans la liste « Gérer », dite complète', JSON.stringify([q.status, ((q.body && q.body.annonces) || []).length, q.body && q.body.complet]));
  });

  await essaie('R', async () => {
    const code = (d) => fs.readdirSync(path.join(RACINE, d), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? code(path.join(d, f.name)) : /\.js$/.test(f.name) ? [path.join(d, f.name)] : []));
    const sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    // Arrêtés par eBay (page « API deprecation status ») : plus aucune réponse utile.
    const MORTS = { 'UploadSiteHostedPictures (30 sept. 2026)': /UploadSiteHostedPictures/, 'Compliance API (30 mars 2026)': /\/sell\/compliance\//, 'Shopping API': /open\.api\.ebay\.com\/shopping/, 'Finding API': /svcs\.ebay\.com/ };
    const fichiers = code('api').map((f) => [f, sans(fs.readFileSync(path.join(RACINE, f), 'utf8'))]);
    for (const [nom, re] of Object.entries(MORTS)) { const ou = fichiers.filter(([, s]) => re.test(s)).map(([f]) => f); dit(ou.length === 0, `R plus aucun appel à ${nom}`, ou.join(', ')); }
  });
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
