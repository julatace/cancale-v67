// ════════════════════════════════════════════════════════════════════════════
//  eBAY MARKETING (9 déc. 2026, lot ebay-marketing) — la VRAIE route devant un FAUX eBay, EXÉCUTÉE (§4.10)
//        node scripts/audit-ebay-marketing.cjs [--src dossier] [--mutation=nom] [--sans-mutation]
//
//  La VRAIE route `api/ebay.js` (actions promotion · promouvoir · changertaux · marketinglire · marketingregler ·
//  promorentable · remiseapercu · poserremise) avec les VRAIES lectures / écritures (api/_lib/ebay.js), devant :
//    · un faux eBay à la forme DOCUMENTÉE — Marketing v1 (`ad_campaign`, `bulk_create_ads_by_listing_id` en 207
//      `responses[]`, `item_price_markdown`, `item_promotion` en 201 + `Location`), Finances v1 (`transaction` :
//      `transactionType` SALE / NON_SALE_CHARGE, `feeType` AD_FEE, `references[]` ORDER_ID / ITEM_ID,
//      `orderLineItems[].marketplaceFees[]`, `bookingEntry`, montants `{ value, currency }`) ;
//    · une fausse base PostgREST qui filtre par vendeur, projette (`select=`, `->>`) et compare-et-échange (`rev`).
//  Données INVENTÉES (dépôt public). Exigé :
//    A. sans réglage, la promotion est ÉTEINTE : `marketinglire` le dit, `promouvoir` confirmé ⇒ 409 « eteint » et
//       AUCUN appel d'écriture chez eBay ;
//    B. allumer exige SON plafond et SA confirmation (400 sinon, rien écrit) ; la ligne vit sous `ebay_tokens…` ;
//    C. un taux au-dessus de SON plafond ⇒ 409 « plafond », rien envoyé ; sous le plafond ⇒ la campagne créée est
//       COST_PER_SALE (Standard), jamais COST_PER_CLICK (Advanced) ;
//    D. SOLDES (−x % pendant N jours) : l'aperçu ÉCARTE et NOMME l'article qui passerait sous son plancher (prix mini,
//       sinon achat + 10 %), sans SKU, sans plancher ; `poserremise` n'envoie que les retenus, `applyFreeShipping:false` ;
//    E. REMISE MULTI-ARTICLES (dès 2) : jugée sur le palier le plus fort ; tous écartés ⇒ 409, RIEN envoyé ;
//       plancher périmé ⇒ tout écarté (« pas su » ne vaut pas « oui ») ;
//    F. « RENTABLE ? » : les frais AD_FEE (transaction à part OU dans la vente, crédit soustrait) ⇒ ventes promues,
//       coût, bénéfice après frais = reçu − promotion − achat du N° (SKU de la commande), « sur k/N » ; une vente non
//       promue n'y entre pas ; une autre devise est écartée et comptée, jamais additionnée ; lecture sur 2 pages ;
//    G. droit eBay manquant (403) ⇒ raison « scope » (l'écran dit « Reconnecter eBay ») ; réglage pas lu ⇒ 503, rien
//       envoyé ;
//    §2.8 aucun corps envoyé à eBay ne porte la livraison gratuite ni une étiquette.
//  Mutations (`--mutation=`) : `plancher` (le plancher n'est plus tenu), `defaut` (la promotion allumée par défaut),
//  `plafond` (le plafond n'est plus tenu), `garde` (la route ne passe plus par la garde). Sans `--mutation`, le banc
//  rejoue chaque mutation et exige qu'elle soit ROUGE (`--sans-mutation` pour ne pas le faire).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
let RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const SANS_MUTATION = process.argv.includes('--sans-mutation') || !!MUT;
const MUTATIONS = {
  plancher: ['src/ebay/marketing.js', "if (g.raisons.includes('zero') || g.raisons.includes('plancher'))", 'if (false)'],
  defaut: ['src/ebay/marketing.js', 'promo: Object.freeze({ actif: false, plafond: null })', 'promo: Object.freeze({ actif: true, plafond: 100 })'],
  plafond: ['src/ebay/marketing.js', 'if (t > r.promo.plafond) return', 'if (false) return'],
  campagnecoupee: ['api/_lib/ebay-marketing.js', '(hausse(b) ? await budget(ctx) : null)', '(await budget(ctx))'],
  garde: ['api/ebay.js', 'promouvoir:(ctx)=>marketingEbay.promouvoir(b,ctx),', 'promouvoir:(ctx)=>apresVenteEbay.promouvoir(b,ctx),'],
};
if (MUT) {
  const m = MUTATIONS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'emk-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const p = path.join(tmp, m[0]); const s = fs.readFileSync(p, 'utf8');
  if (!s.includes(m[1])) { console.log('mutation introuvable : ' + m[1]); process.exit(2); }
  fs.writeFileSync(p, s.replace(m[1], m[2]));
  RACINE = tmp;
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 300)); } };

const J = '11111111-1111-1111-1111-111111111111';
const JWT_J = 'eyJh.jeton-de-J.sig';
process.env.VRM_OWNER_UID = J;
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'secret-de-banc'; process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
delete process.env.EBAY_SIGNATURE_PRIVEE; delete process.env.EBAY_SIGNATURE_JWE;
const T0 = Date.now();
const A = '120000000001', B = '120000000002', C = '120000000003', D = '120000000004', E = '120000000005';

// ── la fausse base ──
let lignes = [], baseMarketingKO = false;
const ligne = (id) => lignes.find((r) => r.id === id && r.owner === J);
const donnee = (id) => (ligne(id) || {}).data || null;
const projette = (r, sel) => {
  if (!sel) return r;
  const out = {};
  for (const part of decodeURIComponent(sel).split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id' || src === 'owner') { out[alias] = r[src]; continue; }
    if (src === 'data') { out[alias] = r.data; continue; }
    let v = r.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (v != null && /->>[^>]*$/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
// Les planchers PUBLIÉS par l'app : N° → [prix mini, achat] en centimes. 41 : mini 80 € ; 43 : mini 80 € et achat 50 € ;
// 44 : achat seul 50 € (plancher 55 €).
const planchers = (plus = {}) => ({ v: 1, at: T0 - 3600000, parNum: { 41: [8000, 5000], 43: [8000, 5000], 44: [5500, 5000] }, presents: null, ...plus });   // (23 déc.) E : son prix mini 55 € (l'achat seul ne fait plus de plancher)
const remettre = (main = {}) => {
  baseMarketingKO = false;
  lignes = [
    { owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-de-J', saved_at: 1 } },
    { owner: J, id: 'main', data: { vrm_planchers_ebay: planchers(), ...main } },
    // (22 déc., lot ebay-complet) SON plafond de dépense pub du mois (1 000 €) : sans lui, aucune sponsorisation ne part.
    { owner: J, id: 'ebay_pub_budget', data: { plafondC: 100000 } },
    { owner: J, id: 'ebay_listings', data: { capturedAt: T0, items: [
      { itemId: A, sku: 'VRM-41', title: 'Paire inventée A', price: '100.00', currency: 'EUR', depuis: '2026-11-20T10:00:00Z' },   // −10 % = 90 ≥ 80
      { itemId: B, sku: 'VRM-43', title: 'Paire inventée B', price: '85.00', currency: 'EUR', depuis: '2026-11-20T10:00:00Z' },    // −10 % = 76,50 < 80
      { itemId: C, sku: '', title: 'Paire inventée C', price: '70.00', currency: 'EUR', depuis: '2026-11-20T10:00:00Z' },          // sans SKU
      { itemId: D, sku: 'VRM-99', title: 'Paire inventée D', price: '60.00', currency: 'EUR', depuis: '2026-11-20T10:00:00Z' },    // sans plancher
      { itemId: E, sku: 'VRM-44', title: 'Paire inventée E', price: '64.00', currency: 'EUR', depuis: '2026-11-20T10:00:00Z' },    // achat 50 ⇒ plancher 55 ; −10 % = 57,60 ; −15 % = 54,40
    ] } },
    { owner: J, id: 'ebay_orders', data: { capturedAt: T0, orders: [
      { orderId: '01-11111-11111', lineItems: [{ legacyItemId: A, sku: 'VRM-41' }] },
      { orderId: '02-22222-22222', lineItems: [{ legacyItemId: B, sku: 'VRM-43' }] },
      { orderId: '03-33333-33333', lineItems: [{ legacyItemId: D, sku: 'VRM-99' }] },
      { orderId: '05-55555-55555', lineItems: [{ legacyItemId: E, sku: 'VRM-44' }, { legacyItemId: '120000000077', sku: 'VRM-77' }] },
    ] } },
  ];
};

// ── le faux eBay (formes de la documentation) ──
let journal = [], campagnes = [], ads = [], refus403 = '', transactionsPages = null;
const money = (v, c = 'EUR') => ({ value: v, currency: c });
const TX = () => [
  // 1. vente promue, frais de promotion À PART (NON_SALE_CHARGE AD_FEE, références ORDER_ID et ITEM_ID)
  { transactionId: 'T1', orderId: '01-11111-11111', transactionType: 'SALE', transactionStatus: 'PAYOUT', bookingEntry: 'CREDIT', amount: money('88.00'), totalFeeBasisAmount: money('100.00'), totalFeeAmount: money('12.00'),
    orderLineItems: [{ lineItemId: 'L1', feeBasisAmount: money('100.00'), marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: money('11.65') }, { feeType: 'FINAL_VALUE_FEE_FIXED_PER_ORDER', amount: money('0.35') }] }], transactionDate: new Date(T0 - 5 * 864e5).toISOString() },
  { transactionId: 'T1A', transactionType: 'NON_SALE_CHARGE', transactionStatus: 'PAYOUT', bookingEntry: 'DEBIT', feeType: 'AD_FEE', amount: money('6.00'), transactionMemo: 'Promoted Listings fee',
    references: [{ referenceId: '01-11111-11111', referenceType: 'ORDER_ID' }, { referenceId: A, referenceType: 'ITEM_ID' }], transactionDate: new Date(T0 - 5 * 864e5).toISOString() },
  // 2. vente promue, frais de promotion DANS la vente (déjà déduits de `amount`)
  { transactionId: 'T2', orderId: '02-22222-22222', transactionType: 'SALE', transactionStatus: 'PAYOUT', bookingEntry: 'CREDIT', amount: money('80.00'), totalFeeBasisAmount: money('95.00'), totalFeeAmount: money('15.00'),
    orderLineItems: [{ lineItemId: 'L2', feeBasisAmount: money('95.00'), marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: money('11.00') }, { feeType: 'AD_FEE', amount: money('4.00') }] }], transactionDate: new Date(T0 - 4 * 864e5).toISOString() },
];
const TX2 = () => [
  // 3. vente NON promue : n'entre pas dans le tableau
  { transactionId: 'T3', orderId: '03-33333-33333', transactionType: 'SALE', bookingEntry: 'CREDIT', amount: money('50.00'), totalFeeAmount: money('7.00'), orderLineItems: [{ lineItemId: 'L3', marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: money('7.00') }] }], transactionDate: new Date(T0 - 3 * 864e5).toISOString() },
  // 4. frais de promotion en dollars : écartée, jamais additionnée
  { transactionId: 'T4', orderId: '04-44444-44444', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', amount: money('3.00', 'USD'), transactionDate: new Date(T0 - 2 * 864e5).toISOString() },
  // 5. une commande de DEUX articles promue : un lot ne se divise jamais (pas de prix d'achat)
  { transactionId: 'T5', orderId: '05-55555-55555', transactionType: 'SALE', bookingEntry: 'CREDIT', amount: money('110.00'), orderLineItems: [], transactionDate: new Date(T0 - 2 * 864e5).toISOString() },
  { transactionId: 'T5A', orderId: '05-55555-55555', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', amount: money('7.00'), transactionDate: new Date(T0 - 2 * 864e5).toISOString() },
  // 1 bis. eBay rend 1,00 € de frais de promotion sur la vente 1 (crédit) : soustrait
  { transactionId: 'T1C', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'CREDIT', feeType: 'AD_FEE', amount: money('1.00'), references: [{ referenceId: '01-11111-11111', referenceType: 'ORDER_ID' }], transactionDate: new Date(T0 - 1 * 864e5).toISOString() },
];
const rep = (corps, status = 200, h = {}) => new Response(corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json', ...h } });
const xmlRep = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
const XML_OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return String(h.Authorization || h.authorization || '') === 'Bearer ' + JWT_J ? rep({ id: J, email: 'j@exemple.test' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('ebay.com')) {
    if (u.includes('/identity/v1/oauth2/token')) return rep({ access_token: 'at-J', expires_in: 7200 });
    const corps = String(opts.body || '');
    journal.push({ u, m, corps, appel: h['X-EBAY-API-CALL-NAME'] || '' });
    if (refus403 && u.includes(refus403)) return rep({ errors: [{ errorId: 1100, message: 'Access denied', longMessage: 'Insufficient permissions to fulfill the request.' }] }, 403);
    if (h['X-EBAY-API-CALL-NAME'] === 'GetUser') return xmlRep(XML_OK('GetUser', '<User><UserID>julien_banc</UserID><EIASToken>EIAS-J-0000000001</EIASToken><Site>France</Site></User>'));
    if (h['X-EBAY-API-CALL-NAME']) return xmlRep(XML_OK(h['X-EBAY-API-CALL-NAME'], ''));
    const MK = '/sell/marketing/v1/';
    if (u.includes(MK + 'ad_campaign?')) return rep({ campaigns: campagnes, total: campagnes.length });
    if (u.endsWith(MK + 'ad_campaign') && m === 'POST') { const b = JSON.parse(corps); const id = '10000' + (campagnes.length + 1); campagnes.push({ campaignId: id, campaignName: b.campaignName, campaignStatus: 'RUNNING', marketplaceId: b.marketplaceId, fundingStrategy: b.fundingStrategy }); return rep(null, 201, { location: 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + id }); }
    const mAd = /ad_campaign\/(\d+)\/ad\?/.exec(u); if (mAd) return rep({ ads: ads.filter((x) => x.campagne === mAd[1]).map((x) => ({ adId: 'ad' + x.listingId, listingId: x.listingId, bidPercentage: x.taux, adStatus: 'ACTIVE' })), total: ads.length });
    const mB = /ad_campaign\/(\d+)\/(bulk_create_ads_by_listing_id|bulk_update_ads_bid_by_listing_id)$/.exec(u);
    if (mB) { const b = JSON.parse(corps); for (const q of b.requests) { const x = ads.find((y) => y.listingId === q.listingId); if (x) x.taux = q.bidPercentage; else ads.push({ campagne: mB[1], listingId: q.listingId, taux: q.bidPercentage }); } return rep({ responses: b.requests.map((q) => ({ listingId: q.listingId, statusCode: 201 })) }, 207); }
    if (u.endsWith(MK + 'item_price_markdown') && m === 'POST') return rep(null, 201, { location: 'https://api.ebay.com/sell/marketing/v1/item_price_markdown/5550001' });
    if (u.endsWith(MK + 'item_promotion') && m === 'POST') return rep(null, 201, { location: 'https://api.ebay.com/sell/marketing/v1/item_promotion/5550002' });
    if (u.includes('/sell/finances/v1/transaction')) {
      // (22 déc., lot ebay-complet) la dépense pub du MOIS (fenêtre d'un mois, `fraisventes`) : les deux ventes propres.
      const pl = /transactionDate:\[(.+?)\.\.(.+?)\]/.exec(decodeURIComponent(u));
      if (pl && Date.parse(pl[2]) - Date.parse(pl[1]) < 40 * 864e5) return rep({ transactions: TX(), total: 3, limit: 200, offset: 0 });
      const page2 = u.includes('offset=200');
      return rep(page2 ? { transactions: TX2(), total: 9, limit: 200, offset: 200 } : { transactions: TX(), total: 9, limit: 200, offset: 0, next: 'https://apiz.ebay.com/sell/finances/v1/transaction?limit=200&offset=200' });
    }
    return rep({});
  }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
  if (u.includes('/rest/v1/app_data')) {
    const q = decodeURIComponent(u);
    if (/select=owner&limit=1/.test(q)) return rep([]);
    const id = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1];
    const owner = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
    if (baseMarketingKO && (id === 'ebay_tokens_marketing' || (m === 'POST' && /ebay_tokens_marketing/.test(String(opts.body || ''))))) return rep({ message: 'panne' }, 503);
    if (m === 'POST') {
      let rows = []; try { rows = JSON.parse(opts.body || '[]'); } catch (_) {}
      for (const r of (Array.isArray(rows) ? rows : [rows])) { const i = lignes.findIndex((x) => x.id === r.id && x.owner === r.owner); if (i >= 0) lignes[i] = r; else lignes.push(r); }
      return rep('', 201);
    }
    if (m === 'PATCH') {
      let b = {}; try { b = JSON.parse(opts.body || '{}'); } catch (_) {}
      const rev = (/data->>rev=eq\.([^&]*)/.exec(q) || [])[1]; const sansRev = /data->>rev=is\.null/.test(q);
      const out = lignes.filter((r) => r.id === id && (!owner || r.owner === owner) && (sansRev ? r.data.rev == null : String(r.data.rev) === rev));
      for (const r of out) r.data = b.data;
      return rep(out.map((r) => ({ id: r.id })));
    }
    const sel = (/[?&]select=([^&]*)/.exec(q) || [])[1];
    return rep(lignes.filter((r) => (!id || r.id === id) && (!owner || r.owner === owner)).map((r) => projette(r, sel)));
  }
  return rep({});
};
const faireRes = () => { const x = { code: null, corps: null }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
const tousLesCorps = [];
const ecrituresMarketing = (j) => j.filter((x) => x.m === 'POST' && x.u.includes('/sell/marketing/'));

(async () => {
  let route;
  await essaie('chargement', async () => { route = await import('file://' + path.join(RACINE, 'api', 'ebay.js')); });
  if (!route) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const app = async (corps) => { journal = []; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: corps }, res); tousLesCorps.push(...journal.map((x) => x.corps)); return { code: res.code, j: res.corps || {}, journal: journal.slice() }; };
  const reset = () => { remettre(); journal = []; campagnes = []; ads = []; refus403 = ''; };
  const allumer = (plafond) => app({ action: 'marketingregler', reglages: { promo: { actif: true, plafond } }, confirme: true });

  await essaie('A. éteinte par défaut', async () => {
    reset();
    const l = await app({ action: 'marketinglire' });
    dit(l.code === 200 && l.j.reglages && l.j.reglages.promo.actif === false && l.j.reglages.promo.plafond === null, 'A1 sans réglage : la promotion est ÉTEINTE, aucun plafond', JSON.stringify({ c: l.code, j: l.j }));
    const p = await app({ action: 'promotion' });
    dit(p.code === 200 && p.j.reglages && p.j.reglages.promo.actif === false, 'A2 la lecture de la promotion porte SES réglages (l’écran éteint « Promouvoir »)', JSON.stringify(p.j).slice(0, 300));
    const r = await app({ action: 'promouvoir', listingId: A, taux: '5', confirme: true });
    dit(r.code === 409 && r.j.reason === 'eteint' && !ecrituresMarketing(r.journal).length, 'A3 promouvoir (confirmé) pendant qu’elle est éteinte ⇒ 409 « eteint », AUCUNE écriture chez eBay', JSON.stringify({ c: r.code, j: r.j, w: ecrituresMarketing(r.journal).map((x) => x.u) }));
  });
  await essaie('B. allumer : SON plafond et SA confirmation', async () => {
    reset();
    const r0 = await app({ action: 'marketingregler', reglages: { promo: { actif: true } }, confirme: true });
    dit(r0.code === 400 && r0.j.reason === 'plafond-absent' && !donnee('ebay_tokens_marketing'), 'B1 allumer sans plafond ⇒ 400, rien écrit', JSON.stringify(r0.j));
    const r1 = await app({ action: 'marketingregler', reglages: { promo: { actif: true, plafond: '8' } } });
    dit(r1.code === 400 && r1.j.reason === 'confirmation' && !donnee('ebay_tokens_marketing'), 'B2 allumer sans confirmer ⇒ 400 « confirmation », rien écrit', JSON.stringify(r1.j));
    const r2 = await allumer('8');
    const d = donnee('ebay_tokens_marketing');
    dit(r2.code === 200 && d && d.comptes.principal.promo.actif === true && d.comptes.principal.promo.plafond === 8, 'B3 confirmé ⇒ allumée, plafond 8 %, rangé sous le préfixe gardé `ebay_tokens…`', JSON.stringify({ j: r2.j, d }));
    const r3 = await app({ action: 'marketingregler', reglages: { promo: { plafond: '150' } } });
    dit(r3.code === 400 && donnee('ebay_tokens_marketing').comptes.principal.promo.plafond === 8, 'B4 un plafond hors bornes (150 %) ⇒ refusé, l’ancien reste', JSON.stringify(r3.j));
  });
  await essaie('C. le plafond tenu ; Standard seulement', async () => {
    reset(); await allumer('8');
    const r = await app({ action: 'promouvoir', listingId: A, taux: '12', confirme: true });
    dit(r.code === 409 && r.j.reason === 'plafond' && !ecrituresMarketing(r.journal).length, 'C1 taux 12 % au-dessus de SON plafond (8 %) ⇒ 409, rien envoyé', JSON.stringify({ c: r.code, j: r.j }));
    const r2 = await app({ action: 'promouvoir', listingId: A, taux: '6', confirme: true });
    const camp = r2.journal.find((x) => /\/ad_campaign$/.test(x.u) && x.m === 'POST');
    dit(r2.code === 200 && camp && JSON.parse(camp.corps).fundingStrategy.fundingModel === 'COST_PER_SALE' && JSON.parse(camp.corps).fundingStrategy.bidPercentage === '6.0', 'C2 taux 6 % ⇒ campagne COST_PER_SALE (Standard, payée à la vente) à 6 %', JSON.stringify({ c: r2.code, j: r2.j, camp: camp && camp.corps }));
    const r3 = await app({ action: 'changertaux', listingId: A, taux: '9', tauxVu: '6', confirme: true });
    dit(r3.code === 409 && r3.j.reason === 'plafond' && !ecrituresMarketing(r3.journal).length, 'C3 changer pour 9 % (au-dessus du plafond) ⇒ 409, rien envoyé', JSON.stringify(r3.j));
    const r4 = await app({ action: 'changertaux', listingId: A, taux: '7.5', tauxVu: '6', confirme: true });
    dit(r4.code === 200 && ads[0].taux === '7.5', 'C4 7,5 % (sous le plafond) ⇒ passé', JSON.stringify({ j: r4.j, ads }));
    const r5 = await app({ action: 'marketingregler', reglages: { promo: { actif: false } } });
    const r6 = await app({ action: 'promouvoir', listingId: B, taux: '5', confirme: true });
    dit(r5.code === 200 && r6.code === 409 && r6.j.reason === 'eteint', 'C5 éteindre ne demande rien ; éteinte ⇒ plus aucune promotion ne part', JSON.stringify([r5.j, r6.j]));
  });
  await essaie('C bis. SON plafond de DÉPENSE du mois (22 déc., lot ebay-complet)', async () => {
    reset(); await allumer('8');
    lignes = lignes.filter((r) => r.id !== 'ebay_pub_budget');
    const r = await app({ action: 'promouvoir', listingId: A, taux: '6', confirme: true });
    dit(r.code === 409 && r.j.reason === 'plafond-absent' && /plafond/.test(r.j.error) && !ecrituresMarketing(r.journal).length, 'C6 sans SON plafond de dépense ⇒ 409, AUCUNE écriture chez eBay', JSON.stringify({ c: r.code, j: r.j }));
    lignes.push({ owner: J, id: 'ebay_pub_budget', data: { plafondC: 900 } });   // 9 € ; dépensé ce mois : 6 € + 4 € = 10 €
    const r2 = await app({ action: 'promouvoir', listingId: A, taux: '6', confirme: true });
    dit(r2.code === 409 && r2.j.reason === 'plafond-atteint' && !ecrituresMarketing(r2.journal).length, 'C7 dépense du mois (10 €) ≥ SON plafond (9 €) ⇒ 409, rien envoyé', JSON.stringify({ c: r2.code, j: r2.j }));
    const r3 = await app({ action: 'pubbudgetlire' });
    dit(r3.code === 200 && r3.j.depenseC === 1000 && r3.j.plafondC === 900 && r3.j.refus === 'plafond-atteint', 'C8 la route rend la dépense lue et SON plafond', JSON.stringify(r3.j));
  });
  await essaie('C ter. une campagne qui tourne n’est jamais coupée faute de plafond', async () => {
    reset(); await allumer('8');
    const r0 = await app({ action: 'promouvoir', listingId: A, taux: '6', confirme: true });
    lignes = lignes.filter((r) => r.id !== 'ebay_pub_budget');   // le plafond retiré APRÈS : la campagne tourne
    const r1 = await app({ action: 'changertaux', listingId: A, taux: '5.5', tauxVu: '6', confirme: true });
    dit(r0.code === 200 && r1.code === 200 && ads[0] && ads[0].taux === '5.5', 'C9 sans plafond, BAISSER le taux d’une campagne qui tourne passe (jamais bloquée)', JSON.stringify({ r0: r0.j, r1: r1.j, ads }));
    const r2 = await app({ action: 'changertaux', listingId: A, taux: '7', tauxVu: '5.5', confirme: true });
    dit(r2.code === 409 && r2.j.reason === 'plafond-absent' && !ecrituresMarketing(r2.journal).length, 'C10 sans plafond, une HAUSSE (plus de dépense) ⇒ 409, rien envoyé', JSON.stringify(r2.j));
    const r3 = await app({ action: 'pubbudgetlire' });
    dit(r3.code === 200 && !ecrituresMarketing(r3.journal).length && ads.length === 1, 'C11 lire le plafond absent n’arrête ni ne modifie rien chez eBay', JSON.stringify({ j: r3.j, ads }));
  });
  await essaie('D. soldes : le plancher, jamais franchi', async () => {
    reset();
    const corps = { type: 'periode', listingIds: [A, B, C, D, E], debut: new Date(T0 + 120000).toISOString(), fin: new Date(T0 + 7 * 864e5).toISOString(), remise: 10 };
    const ap = await app({ action: 'remiseapercu', ...corps });
    const raisonDe = (id) => ((ap.j.ecartes || []).find((x) => x.itemId === id) || {}).raison;
    dit(ap.code === 200 && JSON.stringify(ap.j.retenus) === JSON.stringify([A, E]), 'D1 aperçu −10 % : A (90 ≥ 80) et E (57,60 ≥ son prix mini 55) retenus', JSON.stringify(ap.j));
    dit(raisonDe(B) === 'plancher' && raisonDe(C) === 'sans-numero' && raisonDe(D) === 'sans-plancher', 'D2 B (76,50 < 80) écarté « plancher » ; C sans SKU, D sans plancher : écartés et NOMMÉS', JSON.stringify(ap.j.ecartes));
    dit(!ecrituresMarketing(ap.journal).length, 'D3 l’aperçu n’envoie RIEN chez eBay', JSON.stringify(ap.journal.map((x) => x.u)));
    const r0 = await app({ action: 'poserremise', ...corps });
    dit(r0.code === 400 && r0.j.reason === 'confirmation' && !ecrituresMarketing(r0.journal).length, 'D4 poser sans confirmer ⇒ 400, rien envoyé', JSON.stringify(r0.j));
    const r = await app({ action: 'poserremise', ...corps, confirme: true });
    const w = r.journal.find((x) => /item_price_markdown$/.test(x.u));
    const b = w ? JSON.parse(w.corps) : {};
    const ids = (((b.selectedInventoryDiscounts || [])[0] || {}).inventoryCriterion || {}).listingIds || [];
    dit(r.code === 200 && JSON.stringify(ids) === JSON.stringify([A, E]) && (r.j.ecartes || []).length === 3, 'D5 confirmé ⇒ eBay ne reçoit QUE A et E ; les 3 écartés sont rendus à l’écran', JSON.stringify({ c: r.code, ids, j: r.j }));
    dit(b.applyFreeShipping === false && b.selectedInventoryDiscounts[0].discountBenefit.percentageOffItem === '10', 'D6 −10 %, `applyFreeShipping:false` (§2.8)', w && w.corps);
  });
  await essaie('E. remise sur plusieurs articles', async () => {
    reset();
    const corps = { type: 'quantite', listingIds: [A, E], debut: new Date(T0 + 120000).toISOString(), fin: new Date(T0 + 7 * 864e5).toISOString(), paliers: [5, 15] };
    const ap = await app({ action: 'remiseapercu', ...corps });
    dit(ap.code === 200 && JSON.stringify(ap.j.retenus) === JSON.stringify([A]) && ap.j.ecartes.length === 1 && ap.j.ecartes[0].itemId === E && ap.j.ecartes[0].apresC === 5440 && ap.j.ecartes[0].plancherC === 5500, 'E1 jugée sur le palier le plus fort (−15 %) : E (54,40 < 55) écarté, A (85 ≥ 80) retenu', JSON.stringify(ap.j));
    const r = await app({ action: 'poserremise', ...corps, confirme: true });
    const w = r.journal.find((x) => /item_promotion$/.test(x.u));
    const b = w ? JSON.parse(w.corps) : {};
    dit(r.code === 200 && b.promotionType === 'VOLUME_DISCOUNT' && JSON.stringify(b.inventoryCriterion.listingIds) === JSON.stringify([A]) && b.applyFreeShipping === false, 'E2 VOLUME_DISCOUNT envoyé pour A seul, `applyFreeShipping:false`', w && w.corps);
    dit(b.discountRules && b.discountRules.some((x) => x.discountSpecification.minQuantity === 2 && x.discountBenefit.percentageOffOrder === '5'), 'E3 « dès 2 articles : −5 % »', w && w.corps);
    const r2 = await app({ action: 'poserremise', ...corps, listingIds: [B, E], paliers: [20], confirme: true });
    dit(r2.code === 409 && r2.j.reason === 'plancher' && r2.j.ecartes.length === 2 && !ecrituresMarketing(r2.journal).length, 'E4 tous sous leur plancher ⇒ 409, RIEN envoyé, chacun dit', JSON.stringify(r2.j));
    const m = donnee('main'); m.vrm_planchers_ebay = planchers({ at: T0 - 5 * 864e5 });
    const r3 = await app({ action: 'remiseapercu', ...corps });
    dit(r3.code === 200 && !r3.j.retenus.length && r3.j.ecartes.every((x) => x.raison === 'plancher-pas-su'), 'E5 plancher publié il y a 5 jours (périmé) ⇒ tout écarté « plancher pas su »', JSON.stringify(r3.j));
  });
  await essaie('F. « promotion eBay rentable ? »', async () => {
    reset();
    const r = await app({ action: 'promorentable' });
    const L = Object.fromEntries((r.j.lignes || []).map((x) => [x.orderId, x]));
    dit(r.code === 200 && r.j.ok === true && r.j.n === 3 && r.j.ecartees === 1, 'F1 trois ventes promues en euros (1, 2, 5) ; la vente non promue (3) absente ; celle en dollars écartée et comptée', JSON.stringify({ c: r.code, n: r.j.n, e: r.j.ecartees, k: Object.keys(L) }));
    dit(L['01-11111-11111'] && L['01-11111-11111'].promoC === 500 && L['02-22222-22222'] && L['02-22222-22222'].promoC === 400 && L['05-55555-55555'] && L['05-55555-55555'].promoC === 700, 'F2 coût par vente : 6 € − 1 € rendu = 5 € ; 4 € dans la vente ; 7 €', JSON.stringify(r.j.lignes));
    dit(r.j.cout && r.j.cout.c === 1600 && r.j.cout.auMoins === false && r.j.complet === true, 'F3 coût total 16 € (lecture complète sur 2 pages ⇒ pas « au moins »)', JSON.stringify(r.j.cout));
    dit(L['01-11111-11111'].beneficeC === 3300 && L['02-22222-22222'].beneficeC === 3000 && L['05-55555-55555'].beneficeC === null, 'F4 bénéfice = reçu − promotion − achat : 88 − 5 − 50 = 33 € ; (80 + 4) − 4 − 50 = 30 € ; le lot de deux articles : « pas su », jamais divisé', JSON.stringify(r.j.lignes));
    dit(r.j.benefice && r.j.benefice.c === 6300 && r.j.benefice.sur === 2 && r.j.benefice.de === 3, 'F5 bénéfice après frais 63 €, « sur 2/3 »', JSON.stringify(r.j.benefice));
    dit(r.j.achats === 'ok' && !r.journal.some((x) => x.m !== 'GET'), 'F6 lecture seule : aucun appel d’écriture', JSON.stringify(r.journal.map((x) => x.m + ' ' + x.u)));
    const m = donnee('main'); delete m.vrm_planchers_ebay;
    const r2 = await app({ action: 'promorentable' });
    dit(r2.code === 200 && r2.j.achats === 'absent' && r2.j.benefice === null && r2.j.cout.c === 1600, 'F7 planchers pas publiés ⇒ coût dit, bénéfice « — » (jamais 0)', JSON.stringify({ a: r2.j.achats, b: r2.j.benefice }));
  });
  await essaie('G. droit manquant, réglage pas lu', async () => {
    reset(); refus403 = '/sell/finances/';
    const r = await app({ action: 'promorentable' });
    dit(r.j.ok === false && r.j.reason === 'scope' && /reconnecte/i.test(r.j.error || ''), 'G1 Finances 403 ⇒ raison « scope », le geste « reconnecte ton compte eBay »', JSON.stringify(r.j));
    reset(); refus403 = '/sell/marketing/';
    const p = await app({ action: 'promotion' });
    dit(p.j.ok === false && p.j.reason === 'scope', 'G2 Marketing 403 (droit sell.marketing absent) ⇒ « scope »', JSON.stringify(p.j));
    reset(); baseMarketingKO = true;
    const q = await app({ action: 'promouvoir', listingId: A, taux: '5', confirme: true });
    dit(q.code === 503 && !ecrituresMarketing(q.journal).length, 'G3 réglages pas lus ⇒ 503, rien envoyé (« pas su » ne vaut pas « oui »)', JSON.stringify({ c: q.code, j: q.j }));
  });
  dit(tousLesCorps.filter(Boolean).length >= 4 && !tousLesCorps.some((c) => /"applyFreeShipping"\s*:\s*true|FreeShipping"?\s*[:>]\s*"?true|shippingLabel|COST_PER_CLICK/i.test(String(c))), '§2.8 / Standard : aucun corps envoyé ne pose la livraison gratuite, une étiquette, ni le coût au clic', String(tousLesCorps.length));

  if (!SANS_MUTATION && ko === 0) {
    for (const nom of Object.keys(MUTATIONS)) {
      const x = spawnSync(process.execPath, [__filename, '--mutation=' + nom, ...(iSrc > 0 ? ['--src', RACINE] : [])], { encoding: 'utf8', timeout: 120000 });
      dit(x.status === 1, `M. mutation « ${nom} » ⇒ le banc est ROUGE`, (x.stdout || '').split('\n').filter((l) => l.startsWith('❌')).slice(0, 2).join(' | ') || String(x.status));
    }
  }
  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
