#!/usr/bin/env node
'use strict';
// ════════════════════════════════════════════════════════════════════════════
// audit-ebay-complet — api/_lib/ebay-complet.js EXÉCUTÉ (22 déc. 2026, lot ebay-complet)
// ════════════════════════════════════════════════════════════════════════════
// Le module est chargé tel quel et joué contre un faux eBay à la forme de la documentation officielle (Trading XML :
// ReviseInventoryStatus, GetAllBidders, AddSecondChanceItem, GetUserPreferences, SetUserPreferences ; REST :
// Recommendation `listingRecommendations`, Stores `name`/`url` (contrats OpenAPI officiels, lus le 22 déc.), Catalog `productSummaries`, Analytics
// `standardsProfiles`, Fulfillment `shipping_fulfillment`). Aucun appel réel.
// Les gardes jugées : plancher (jamais un prix dessous, « pas su » ⇒ aucun prix), lots de 4 et 80 par requête, aucune
// quantité plafonnée par VRM, confirmation avant tout geste, seconde chance sous le plancher refusée AVANT eBay, colis
// jamais au-delà du reste, port combiné sans montant ni livraison gratuite (§2.8), budget pub (absent / atteint /
// incomplet ⇒ refus), rupture marquée « estimée ».
// Mutations : `node scripts/audit-ebay-complet.cjs` les joue toutes (chacune doit rendre ROUGE).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const F = 'api/_lib/ebay-complet.js';
const MUTATIONS = {
  plancher: [F, "if (p < a.plancher) { exclues.push", "if (false) { exclues.push"],
  plancherpassu: [F, "if (planchers === undefined) { exclues.push({ itemId, raison: 'plancher-pas-su' }); continue; }", ''],
  lot: [F, 'export const PAR_APPEL_TRADING = 4;', 'export const PAR_APPEL_TRADING = 40;'],
  confirme: [F, "if (b.confirme !== true) return echec('Modification non confirmée", "if (false) return echec('Modification non confirmée"],
  plafondqte: [F, 'return n != null && n >= 1 && n <= QUANTITE_TYPE_EBAY ? n : null;', 'return n != null && n >= 1 && n <= 999 ? n : null;'],
  secondechance: [F, "if (offreMaxC < plancherC) return 'sous-plancher';", ''],
  colis: [F, "if (r == null || r < q) return { ok: false, raison: 'trop' };", ''],
  budget: [F, "if (dep.depenseC >= plafondC) return 'plafond-atteint';", ''],
  incomplet: [F, "if (!dep.complet) return 'depense-incomplete';", ''],
  estime: [F, 'ruptureLe, estime: true,', 'ruptureLe, estime: false,'],
  gratuit: [F, "<CombinedPaymentOption>${option}</CombinedPaymentOption></CombinedPaymentPreferences>", "<CombinedPaymentOption>${option}</CombinedPaymentOption><ShippingServiceCost>0.00</ShippingServiceCost></CombinedPaymentPreferences>"],
  niveau: [F, 'perte: projete != null && RANG[projete] < RANG[cur.standardsLevel]', 'perte: false'],
  formule: ['src/ebay/complet.js', "if (/^[=+\\-@\\t\\r]/.test(s)) s = \"'\" + s;", ''],
  lotecran: ['src/ebay/complet.js', 'export const LOT = 80;', 'export const LOT = 800;'],
  droitboutique: [F, 'if (r.status === 401 || r.status === 403) return succes({ boutique: null, droit: false });', 'if (r.status === 401 || r.status === 403) return succes({ boutique: false });'],
  outilsplan: ['api/_lib/ebay-outils-plan.js', "  'secondechancelire', 'secondechanceoffrir', 'colismultiples',", "  'secondechancelire', 'colismultiples',"],
  outilssansebay: ['api/_lib/ebay-outils-plan.js', "if (o.plateformeEbay !== true) return", "if (false) return"],
  ecartees: ['src/ebay/complet.js', "if (l.ecart) { ecartees++; continue; }", ''],
};
const FE = 'src/ebay/complet.js';

if (!MUT) {
  // Le passage normal, puis chaque mutation dans un processus à part (rouge attendu).
  const r = spawnSync(process.execPath, [__filename, '--mutation=aucune'], { encoding: 'utf8' });
  process.stdout.write(r.stdout);
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const m = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8' });
    const rouge = m.status !== 0 && !/mutation introuvable/.test(m.stdout);
    if (rouge) rouges++;
    console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'ROUGE' : 'VERTE (le contrôle ne la voit pas)' + (m.stdout.match(/mutation introuvable.*/) || [''])[0]));
  }
  const tout = r.status === 0 && rouges === Object.keys(MUTATIONS).length;
  console.log(tout ? `\n✅ audit-ebay-complet : vert, ${rouges}/${Object.keys(MUTATIONS).length} mutations rouges` : '\n❌ audit-ebay-complet : rouge');
  process.exit(tout ? 0 : 1);
}

const FP = 'api/_lib/ebay-outils-plan.js';
let fichier = path.join(RACINE, F), fichierEcran = path.join(RACINE, FE), fichierPlan = path.join(RACINE, FP);
if (MUT !== 'aucune') {
  const m = MUTATIONS[MUT];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ecomplet-'));
  const s = fs.readFileSync(path.join(RACINE, m[0]), 'utf8');
  if (!s.includes(m[1])) { console.log('mutation introuvable : ' + m[1]); process.exit(0); }
  const cible = path.join(tmp, m[0] === F ? 'ebay-complet.mjs' : m[0] === FP ? 'outils-plan.mjs' : 'complet.mjs');
  fs.writeFileSync(cible, s.replace(m[1], m[2]));
  if (m[0] === F) fichier = cible; else if (m[0] === FP) fichierPlan = cible; else fichierEcran = cible;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (MUT === 'aucune' || !c) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 300)); } };

const OWNER = '11111111-1111-1111-1111-111111111111';
const A = '120000000001', B = '120000000002', C = '120000000003', D = '120000000004', E = '120000000005';
const XML = (appel, inner, ack = 'Success') => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>${ack}</Ack>${inner || ''}</${appel}Response>`;

(async () => {
  const M = await import('file://' + fichier);
  const T0 = Date.parse('2026-12-22T12:00:00Z');
  const planchers = new Map([[A, { plancher: 8000, prixC: 10000, devise: 'EUR' }], [B, { plancher: 5500, prixC: 6000, devise: 'EUR' }], [C, { plancher: null, prixC: 7000, devise: 'EUR' }], [D, { plancher: 3000, prixC: 4000, devise: 'GBP' }], [E, { plancher: 2000, prixC: 3000, devise: 'EUR' }]]);

  await essaie('A. modification en masse, jugée', async () => {
    const j = M.jugerMasse([{ itemId: A, prix: '79.99' }, { itemId: B, prix: '60', quantite: 5 }, { itemId: C, prix: '50' }, { itemId: D, prix: '40' }, { itemId: E, quantite: '250000' }, { itemId: E, quantite: 3 }, { itemId: 'x', prix: 1 }, { itemId: '120000000009' }], planchers);
    const r = Object.fromEntries(j.exclues.map((x) => [x.itemId + (x.raison === 'doublon' ? '#2' : ''), x.raison]));
    dit(r[A] === 'sous-plancher' && !j.envoyer.some((x) => x.itemId === A), 'A1 un prix sous le plancher exclut l’annonce, dite (79,99 < 80)', JSON.stringify(j));
    dit(r[C] === 'sans-plancher' && r[D] === 'devise', 'A2 sans plancher ⇒ exclue ; autre devise ⇒ exclue, jamais convertie', JSON.stringify(r));
    dit(j.envoyer.find((x) => x.itemId === E).quantite === 250000 && r[E + '#2'] === 'doublon', 'A3 quantité 250 000 acceptée : AUCUN plafond VRM (seule la limite d’eBay) ; un doublon est écarté', JSON.stringify(j.envoyer));
    dit(j.envoyer.find((x) => x.itemId === B).prixC === 6000 && j.envoyer.find((x) => x.itemId === B).quantite === 5, 'A4 prix ≥ plancher et quantité ensemble passent', '');
    const ps = M.jugerMasse([{ itemId: A, prix: '120' }, { itemId: B, quantite: 2 }], undefined);
    dit(ps.envoyer.length === 1 && ps.envoyer[0].itemId === B && ps.exclues[0].raison === 'plancher-pas-su', 'A5 planchers pas relus ⇒ AUCUN prix ne part, les quantités oui', JSON.stringify(ps));
    dit(M.quantiteValide('0') === null && M.quantiteValide('2,5') === null && M.quantiteValide(1) === 1 && M.quantiteValide('9000000') === 9000000, 'A6 quantité : un entier ≥ 1, sans plafond', '');
    const gros = M.jugerMasse(Array.from({ length: 80 }, (_, i) => ({ itemId: String(130000000000 + i), quantite: 1 })), new Map());
    dit(gros.lots.length === 20 && gros.lots.every((l) => l.length <= 4) && M.LOT_MAX === 80, 'A7 80 annonces = 20 appels de 4 (ReviseInventoryStatus), sous les 150 appels du passage', gros.lots.length);
    const corps = M.corpsReviseLot([{ itemId: A, prixC: 9050 }, { itemId: B, quantite: 7 }]);
    dit(/<ItemID>120000000001<\/ItemID><StartPrice>90\.50<\/StartPrice>/.test(corps) && /<ItemID>120000000002<\/ItemID><Quantity>7<\/Quantity>/.test(corps) && !/Shipping/i.test(corps), 'A8 le corps Trading : prix en euros, quantité, aucun champ de livraison', corps);
  });

  // Le faux eBay : Trading et REST, à la forme documentée.
  let journal = [], trading = [], lignes = {}, ecritures = 0;
  const enchere = `<BidArray><Offer><Action>Bid</Action><MaxBid currencyID="EUR">95.00</MaxBid><User><UserID>gagnant_1</UserID></User></Offer><Offer><MaxBid currencyID="EUR">70.00</MaxBid><User><UserID>second_2</UserID></User></Offer><Offer><MaxBid currencyID="EUR">85.00</MaxBid><User><UserID>troisieme_3</UserID></User></Offer></BidArray>`;
  let quota = false;
  const tradingCall = async (token, appel, inner) => {
    trading.push({ appel, inner });
    if (quota) return { status: 429, ok: false, erreurs: [{ code: '518', severite: 'Error' }], xml: '' };
    if (appel === 'ReviseInventoryStatus') {
      const ids = [...inner.matchAll(/<ItemID>(\d+)<\/ItemID>/g)].map((m) => m[1]);
      const faits = ids.filter((x) => x !== '130000000003');
      return { status: 200, ok: true, xml: XML(appel, faits.map((i) => `<InventoryStatus><ItemID>${i}</ItemID></InventoryStatus>`).join('') + (faits.length < ids.length ? '<Errors><ShortMessage>Quantité refusée</ShortMessage><LongMessage>La quantité dépasse ta limite de vente eBay.</LongMessage><SeverityCode>Error</SeverityCode></Errors>' : ''), faits.length < ids.length ? 'PartialFailure' : 'Success') };
    }
    if (appel === 'GetAllBidders') return { status: 200, ok: true, xml: XML(appel, enchere) };
    if (appel === 'AddSecondChanceItem') return { status: 200, ok: true, xml: XML(appel, '<ItemID>120000000777</ItemID>') };
    if (appel === 'GetUserPreferences') return { status: 200, ok: true, xml: XML(appel, `<CombinedPaymentPreferences><CombinedPaymentOption>${lignes.groupe ? 'DiscountSpecified' : 'NoCombinedPayment'}</CombinedPaymentOption></CombinedPaymentPreferences>`) };
    if (appel === 'GetShippingDiscountProfiles') return { status: 200, ok: true, xml: XML(appel, '<CombinedDuration>Days_14</CombinedDuration><CurrencyID>EUR</CurrencyID><FlatShippingDiscount><DiscountName>EachAdditionalAmountOff</DiscountName></FlatShippingDiscount>') };
    if (appel === 'SetUserPreferences') { lignes.groupe = /DiscountSpecified/.test(inner); return { status: 200, ok: true, xml: XML(appel) }; }
    return { status: 200, ok: true, xml: XML(appel) };
  };
  const rep = (corps, status = 200) => new Response(corps == null ? null : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  const fetcher = async (url, init = {}) => {
    journal.push({ url: String(url), m: init.method || 'GET', corps: init.body || '' });
    const u = String(url);
    if (u.includes('/sell/recommendation/v1/find')) return rep({ listingRecommendations: [{ listingId: A, marketing: { ad: { promoteWithAd: 'RECOMMENDED', bidPercentages: [{ basis: 'TRENDING', value: '4.5' }] } } }, { listingId: B, marketing: { ad: { promoteWithAd: 'UNDETERMINED', bidPercentages: [] } } }] });
    if (u.endsWith('/sell/stores/v1/store') && global.__storesRefus) return rep({ errors: [{ errorId: 1100, message: 'Insufficient permissions' }] }, 403);
    if (u.endsWith('/sell/stores/v1/store')) return rep({ name: 'Boutique inventée', url: 'https://www.ebay.fr/str/inventee', urlPath: 'inventee', description: 'x' });
    if (u.endsWith('/sell/stores/v1/store/categories')) return rep({ storeCategories: [{ categoryId: '1', categoryName: 'Baskets' }] });
    if (u.includes('/commerce/catalog/')) return lignes.catalogue403 ? rep({ errors: [{ errorId: 1100 }] }, 403) : rep({ productSummaries: [{ epid: '19033412345', title: 'Modèle inventé', image: { imageUrl: 'https://i.ebayimg.com/x.jpg' }, aspects: [{ localizedName: 'Marque', localizedValues: ['Inventée'] }] }], total: 1 });
    if (u.includes('/seller_standards_profile')) return rep({ standardsProfiles: [
      { program: 'PROGRAM_EU', standardsLevel: 'TOP_RATED', cycle: { cycleType: 'CURRENT' }, metrics: [{ metricKey: 'DEFECTIVE_TRANSACTION_RATE', name: 'Taux de transactions défectueuses', value: { value: 0.45 }, thresholdUpperBound: { value: 0.5 } }, { metricKey: 'LATE_SHIPMENT_RATE', value: { value: 1 }, thresholdUpperBound: { value: 3 } }] },
      { program: 'PROGRAM_EU', standardsLevel: 'ABOVE_STANDARD', cycle: { cycleType: 'PROJECTED' }, metrics: [] }] });
    if (u.includes('/shipping_fulfillment') && init.method === 'POST') { ecritures++; return rep(null, 201); }
    if (u.includes('/payment_policy')) return rep({ paymentPolicies: [{ paymentPolicyId: '6', name: 'Paiement immédiat', immediatePay: true }], total: 1 });
    return rep({}, 404);
  };
  const base = { ebay_listings: { capturedAt: T0, items: [
    { itemId: A, sku: 'VRM-41', title: 'Article inventé A', price: '100.00', currency: 'EUR', qty: '12', vendus: '30' },
    { itemId: B, sku: 'VRM-43', title: 'Article inventé B', price: '60.00', currency: 'EUR', qty: '2' },
    ...Array.from({ length: 450 }, (_, i) => ({ itemId: String(140000000000 + i), sku: 'VRM-' + (1000 + i), title: 'Lot ' + i, price: '10.00', currency: 'EUR', qty: '1' })),
  ] } };
  const jours = (n) => new Date(T0 - n * 86400000).toISOString();
  const commandes = [
    { orderId: '01-1', creationDate: jours(2), lineItems: [{ sku: 'VRM-41', quantity: 3, title: 'Article inventé A' }] },
    { orderId: '01-2', creationDate: jours(10), lineItems: [{ sku: 'VRM-41', quantity: 3 }] },
    { orderId: '01-3', creationDate: jours(20), lineItems: [{ sku: 'VRM-41', quantity: 3 }, { sku: 'VRM-43', quantity: 1 }] },
    { orderId: '01-4', creationDate: jours(5), cancelStatus: { cancelState: 'CANCELED' }, lineItems: [{ sku: 'VRM-41', quantity: 50 }] },
    { orderId: '01-5', creationDate: jours(80), lineItems: [{ sku: 'VRM-41', quantity: 99 }] },
  ];
  let budget = { plafondC: 5000 }, frais = { ok: true, complet: true, lignes: [{ orderId: 'x', pub: 12.5, ecart: '' }, { orderId: 'y', pub: 7, ecart: '' }] }, budgetKO = false;
  const mod = M.creerEbayComplet({ fetcher, tradingCall, apiOrigin: 'https://api.ebay.com', marketplace: () => 'EBAY_FR', maintenant: () => T0,
    accessToken: async () => ({ ok: true, token: 'jeton' }),
    lireDonnee: async (id) => (id === 'ebay_pub_budget' ? (budgetKO ? undefined : budget) : base[id]),
    modifierDonnee: async (id, owner, fn) => { ecritures++; if (id === 'ebay_pub_budget') budget = fn(budget); return true; },
    ligneDe: (b) => b, lirePlanchers: async () => lignes.planchersKO ? undefined : planchers, lireCommandes: async () => commandes,
    fraisMois: async () => ({ status: 200, body: frais }),
    lireRestant: async () => lignes.restantKO ? undefined : [{ lineItemId: 'L1', quantity: 3 }, { lineItemId: 'L2', quantity: 1 }] });
  const ctx = { owner: OWNER, compte: { suffixe: '' } };
  const act = (b) => mod.actions(b);

  await essaie('B. masse exécutée', async () => {
    trading = [];
    const s = await act({ lignes: [{ itemId: A, prix: '90' }], confirme: false }).masseappliquer(ctx);
    dit(s.status === 400 && s.body.reason === 'confirmation' && trading.length === 0, 'B1 sans confirmation ⇒ rien envoyé', JSON.stringify(s));
    const ap = await act({ lignes: [{ itemId: A, prix: '70' }, { itemId: B, quantite: 4 }] }).masseapercu(ctx);
    dit(ap.body.ok && ap.body.envoyer === 1 && ap.body.exclues[0].raison === 'sous-plancher' && trading.length === 0, 'B2 l’aperçu juge sans rien envoyer', JSON.stringify(ap.body));
    const l = Array.from({ length: 9 }, (_, i) => ({ itemId: String(130000000000 + i), quantite: 100000 + i }));
    const r = await act({ lignes: l, confirme: true }).masseappliquer(ctx);
    const revs = trading.filter((x) => x.appel === 'ReviseInventoryStatus');
    dit(revs.length === 3 && revs.every((x) => (x.inner.match(/<InventoryStatus>/g) || []).length <= 4), 'B3 9 annonces ⇒ 3 appels de 4 au plus', revs.length);
    const refusee = r.body.resultats.find((x) => x.itemId === '130000000003');
    dit(r.body.faits === 8 && refusee && refusee.fait === false && /limite de vente/.test(refusee.erreur), 'B4 réponse partielle : 8 faites, la refusée porte le message d’eBay (sa limite, jamais celle de VRM)', JSON.stringify(r.body).slice(0, 300));
    const trop = await act({ lignes: Array.from({ length: 81 }, (_, i) => ({ itemId: String(130000000000 + i), quantite: 1 })), confirme: true }).masseappliquer(ctx);
    dit(trop.status === 400 && trop.body.reason === 'lot', 'B5 plus de 80 dans une requête ⇒ refusé : l’écran envoie la suite après une pause', JSON.stringify(trop.body));
    trading = []; quota = true;
    const q = await act({ lignes: l, confirme: true }).masseappliquer(ctx); quota = false;
    dit(q.body.quota === true && trading.length === 1 && q.body.resultats.every((x) => x.fait === false), 'B6 un 429 / 518 ⇒ arrêt du lot, la suite n’est PAS envoyée', JSON.stringify({ n: trading.length, q: q.body.quota }));
    lignes.planchersKO = true; trading = [];
    const pk = await act({ lignes: [{ itemId: A, prix: '150' }], confirme: true }).masseappliquer(ctx); lignes.planchersKO = false;
    dit(pk.body.faits === 0 && trading.length === 0, 'B7 plancher pas relu ⇒ aucun prix envoyé', JSON.stringify(pk.body));
  });

  await essaie('C. seconde chance', async () => {
    trading = [];
    const l = await act({ itemId: A }).secondechancelire(ctx);
    dit(l.body.ok && l.body.encherisseurs.length === 3 && l.body.plancherC === 8000, 'C1 les enchérisseurs et le plancher, lus', JSON.stringify(l.body));
    const sous = await act({ itemId: A, pseudo: 'second_2', duree: 3, confirme: true }).secondechanceoffrir(ctx);
    dit(sous.status === 409 && sous.body.reason === 'sous-plancher' && !trading.some((x) => x.appel === 'AddSecondChanceItem'), 'C2 offre max 70 € < plancher 80 € ⇒ refusé AVANT eBay', JSON.stringify(sous.body));
    const nc = await act({ itemId: A, pseudo: 'troisieme_3', duree: 3 }).secondechanceoffrir(ctx);
    dit(nc.body.reason === 'confirmation', 'C3 sans confirmation ⇒ rien', '');
    const okk = await act({ itemId: A, pseudo: 'troisieme_3', duree: 3, confirme: true }).secondechanceoffrir(ctx);
    const add = trading.find((x) => x.appel === 'AddSecondChanceItem');
    dit(okk.body.fait === true && okk.body.prixC === 8500 && add && /<Duration>Days_3<\/Duration>/.test(add.inner) && !/Price/.test(add.inner), 'C4 offre à 85 € (son offre max, fixée par eBay) : fait, relu par l’ItemID rendu', JSON.stringify(okk.body));
    const inc = await act({ itemId: A, pseudo: 'inconnu', duree: 3, confirme: true }).secondechanceoffrir(ctx);
    dit(inc.body.reason === 'encherisseur', 'C5 un pseudo absent de l’enchère ⇒ refusé', '');
  });

  await essaie('D. colis multiples', async () => {
    ecritures = 0;
    const trop = await act({ orderId: '12-34567-89012', confirme: true, colis: [{ suivi: '6A12345678901', transporteur: 'Colissimo', lignes: [{ lineItemId: 'L1', quantite: 2 }] }, { suivi: '6A12345678902', transporteur: 'Colissimo', lignes: [{ lineItemId: 'L1', quantite: 2 }] }] }).colismultiples(ctx);
    dit(trop.body.reason === 'trop' && ecritures === 0, 'D1 4 pièces pour 3 restantes ⇒ rien envoyé', JSON.stringify(trop.body));
    const bon = await act({ orderId: '12-34567-89012', confirme: true, colis: [{ suivi: '6a1234 5678901', transporteur: 'Colissimo', lignes: [{ lineItemId: 'L1', quantite: 2 }] }, { suivi: '6A12345678902', transporteur: 'Colissimo', lignes: [{ lineItemId: 'L1', quantite: 1 }, { lineItemId: 'L2', quantite: 1 }] }] }).colismultiples(ctx);
    const posts = journal.filter((x) => x.url.includes('shipping_fulfillment') && x.m === 'POST').slice(-2).map((x) => JSON.parse(x.corps));
    dit(bon.body.tous === true && posts.length === 2 && posts[0].trackingNumber === '6A12345678901' && posts[1].lineItems.length === 2, 'D2 deux colis ⇒ deux expéditions, chacune SON suivi et SES lignes', JSON.stringify(posts));
    lignes.restantKO = true;
    const ps = await act({ orderId: '12-34567-89012', confirme: true, colis: [{ suivi: '6A12345678901', transporteur: 'Colissimo', lignes: [{ lineItemId: 'L1', quantite: 1 }] }, { suivi: '6A12345678902', transporteur: 'Colissimo', lignes: [{ lineItemId: 'L2', quantite: 1 }] }] }).colismultiples(ctx); lignes.restantKO = false;
    dit(ps.status === 503 && ps.body.reason === 'restant-pas-su', 'D3 reste à expédier pas relu ⇒ rien envoyé', JSON.stringify(ps.body));
  });

  await essaie('E. port combiné (§2.8)', async () => {
    trading = [];
    const nc = await act({ groupe: true }).portcombineregler(ctx);
    dit(nc.body.reason === 'confirmation' && !trading.length, 'E1 sans confirmation ⇒ rien', '');
    const r = await act({ groupe: true, confirme: true }).portcombineregler(ctx);
    const set = trading.find((x) => x.appel === 'SetUserPreferences');
    dit(r.body.fait === true && r.body.relu.duree === 14 && set && set.inner === '<CombinedPaymentPreferences><CombinedPaymentOption>DiscountSpecified</CombinedPaymentOption></CombinedPaymentPreferences>' && !trading.some((x) => x.appel === 'SetShippingDiscountProfiles'), 'E2 paiement groupé accepté (CombinedPaymentOption SEUL, comme la doc), durée LUE dans CombinedDuration ; aucun montant ni profil de port touché', set && set.inner);
  });

  await essaie('F. lectures', async () => {
    const c = await act({ itemIds: [A, B, 'x'] }).conseilslire(ctx);
    dit(c.body.ok && c.body.source === 'ebay' && c.body.conseils[0].sponsoriser === true && c.body.conseils[0].tauxTendance === 4.5 && c.body.conseils[1].sponsoriser === false, 'F1 conseils d’eBay lus et marqués « source eBay »', JSON.stringify(c.body));
    const reco = journal.filter((x) => x.url.includes('recommendation')).pop();
    dit(reco && JSON.parse(reco.corps).listingIds.length === 2, 'F2 seules des annonces valides sont envoyées', reco && reco.corps);
    const bq = await act({}).boutiquelire(ctx);
    dit(bq.body.boutique === true && bq.body.nom === 'Boutique inventée' && bq.body.url === 'https://www.ebay.fr/str/inventee' && bq.body.categories.length === 1, 'F3 boutique lue', JSON.stringify(bq.body));
    global.__storesRefus = true; const bd = await act({}).boutiquelire(ctx); global.__storesRefus = false;
    dit(bd.body.ok && bd.body.droit === false && bd.body.boutique === null, 'F3b droit `sell.stores` absent ⇒ dit, jamais « pas de boutique »', JSON.stringify(bd.body));
    const ca = await act({ q: 'Modèle' }).cataloguechercher(ctx);
    lignes.catalogue403 = true; const cr = await act({ q: 'Modèle' }).cataloguechercher(ctx); lignes.catalogue403 = false;
    dit(ca.body.produits[0].epid === '19033412345' && cr.body.acces === 'restreint' && cr.body.produits === null, 'F4 catalogue lu ; accès refusé ⇒ « restreint », jamais un produit inventé', JSON.stringify(cr.body));
    const n = await act({}).niveaualerte(ctx);
    dit(n.body.alerte.perte === true && n.body.alerte.projete === 'ABOVE_STANDARD' && n.body.alerte.proches.length === 1 && n.body.alerte.proches[0].cle === 'DEFECTIVE_TRANSACTION_RATE', 'F5 niveau : la perte projetée par eBay ET la mesure à moins de 20 % de son seuil', JSON.stringify(n.body.alerte));
    const v = await act({ jours: 30 }).vitesse(ctx);
    const a = v.body.articles.find((x) => x.cle === 'VRM-41'), b2 = v.body.articles.find((x) => x.cle === 'VRM-43');
    dit(a && a.vendus === 9 && a.parJour === 0.3 && a.restant === 12 && a.ruptureLe === '2027-01-31' && a.estime === true, 'F6 vitesse : 9 vendus / 30 j (annulée et hors fenêtre écartées), 12 restants ⇒ rupture ESTIMÉE au 31 janv.', JSON.stringify(a));
    dit(b2 && b2.parJour === null && b2.ruptureLe === null && b2.raison === 'peu-de-ventes', 'F7 une seule vente ⇒ aucune date inventée', JSON.stringify(b2));
    const e0 = await act({ page: 0 }).exporter(ctx), e2 = await act({ page: 2 }).exporter(ctx);
    dit(e0.body.total === 452 && e0.body.items.length === 200 && e0.body.suite === true && e2.body.items.length === 52 && e2.body.suite === false, 'F8 export paginé (200 par page), sans appel eBay', JSON.stringify({ t: e0.body.total, n2: e2.body.items.length }));
    const p = await act({}).paiementlire(ctx);
    dit(p.body.regles[0].immediat === true, 'F9 règles de paiement lues (Account API)', JSON.stringify(p.body));
  });

  await essaie('G. budget pub', async () => {
    dit(M.jugerBudget(null, { depenseC: 0, complet: true }) === 'plafond-absent', 'G1 plafond absent ⇒ refus', '');
    let r = await mod.refusBudget(ctx);
    dit(r === null, 'G2 19,50 € dépensés sur 50 € ⇒ permis', JSON.stringify(r));
    budget = { plafondC: 1900 }; r = await mod.refusBudget(ctx);
    dit(r && r.body.reason === 'plafond-atteint', 'G3 19,50 € sur 19 € ⇒ refusé', JSON.stringify(r));
    budget = { plafondC: 5000 }; frais = { ok: true, complet: true, lignes: [{ pub: 1, ecart: '' }, { pub: 3, ecart: 'frais-inconnus' }] }; r = await mod.refusBudget(ctx);
    dit(r && r.body.reason === 'depense-incomplete', 'G4 une ligne de frais écartée ⇒ dépense « au moins » ⇒ refusé (« pas su » ne vaut pas « oui »)', JSON.stringify(r));
    budgetKO = true; r = await mod.refusBudget(ctx); budgetKO = false;
    dit(r && r.status === 503, 'G5 plafond pas relu ⇒ refusé', JSON.stringify(r));
    budget = {}; r = await mod.refusBudget(ctx);
    dit(r && r.body.reason === 'plafond-absent', 'G6 sans SON plafond ⇒ aucune sponsorisation', JSON.stringify(r));
    const nc = await act({ plafond: '30' }).pubbudgetregler(ctx);
    const okk = await act({ plafond: '30', confirme: true }).pubbudgetregler(ctx);
    dit(nc.body.reason === 'confirmation' && okk.body.plafondC === 3000 && budget.plafondC === 3000, 'G7 SON plafond posé sur SA confirmation', JSON.stringify(okk.body));
  });

  await essaie('I. écran : CSV, lots, pages, frais', async () => {
    const E = await import('file://' + fichierEcran);
    const c = E.lireCsv('\ufeffItem ID;Prix;Quantité\n120000000001;89,90;12\n120000000002;;50000\nabc;1;1\n120000000003;12,345;\n"120000000004";"1 299,00 €";\n');
    dit(c.lignes.length === 3 && c.lignes[0].prix === '89.90' && c.lignes[1].quantite === 50000 && c.lignes[2].prix === '1299.00' && JSON.stringify(c.illisibles) === '[4,5]', 'I1 import : en-têtes reconnus, prix à virgule, 50 000 accepté, lignes illisibles DITES (jamais devinées)', JSON.stringify(c));
    dit(E.lireCsv('a;b\n1;2').erreur === 'colonnes' && E.lireCsv('x').erreur === 'vide', 'I2 sans colonne itemId ⇒ refusé, dit', '');
    const csv = E.versCsv([{ itemId: '1', titre: '=HYPERLINK("x")', prix: '10.00', sku: 'VRM-1' }, { itemId: '2', titre: 'Nike "Air"; 42' }]);
    dit(/'=HYPERLINK/.test(csv) && /"Nike ""Air""; 42"/.test(csv) && csv.startsWith('\ufeff'), 'I3 export : aucune formule exécutée par le tableur, guillemets et ; échappés', csv);
    const lots = E.enLots(Array.from({ length: 10001 }, (_, i) => i));
    dit(lots.length === 126 && lots.every((l) => l.length <= 80) && E.LOT === 80, 'I4 10 001 lignes ⇒ 126 lots de 80 au plus (la borne de la route)', lots.length);
    const b = E.bilanLots([{ fait: true }, { fait: false, raison: 'quota' }, { fait: false, erreur: 'x' }, { fait: null }], 10);
    dit(b.faits === 1 && b.refuses === 1 && b.incertains === 1 && b.pasEnvoyes === 7, 'I5 bilan : un quota n’est pas un refus, le reste « pas envoyé », jamais « fait »', JSON.stringify(b));
    const pg = E.page(Array.from({ length: 1000 }, (_, i) => i), 99);
    dit(pg.items.length === 50 && pg.page === 19 && pg.pages === 20, 'I6 1 000 lignes ⇒ pages de 50 (jamais 1 000 rangées dans l’écran)', JSON.stringify({ n: pg.items.length, p: pg.page }));
    const f = E.fraisParSorte([{ fvf: 11.65, fixe: 0.35, pub: 6, autres: 0, ecart: '' }, { fvf: 99, ecart: 'frais-inconnus' }]);
    dit(f.total === 1800 && f.ecartees === 1 && f.complet === false, 'I7 frais du mois : 18 € comptés, la ligne écartée à part ⇒ « au moins »', JSON.stringify(f));
    dit(JSON.stringify(E.moisRecents(Date.parse('2026-01-10T12:00:00Z'), 3)) === '["2026-01","2025-12","2025-11"]', 'I8 mois de Paris, l’année passée comprise', '');
  });

  await essaie('P. outils eBay et offre (9,99 € sans IA, plateforme eBay)', async () => {
    const P = await import('file://' + fichierPlan);
    const ctr = M.creerEbayComplet({ lirePlanchers: async () => new Map(), lireCommandes: async () => [], fraisMois: async () => null, lireRestant: async () => null });
    const noms = Object.keys(ctr.actions({}));
    const manquent = noms.filter((n) => !P.ACTIONS_EBAY_OUTILS.includes(n));
    dit(noms.length >= 16 && !manquent.length, 'P1 chaque action du lot est dans la liste permise des outils (plan extension compris)', manquent.join(','));
    const ext = { payant: true, plateformeEbay: true, avecIA: false };
    dit(['masseappliquer', 'secondechanceoffrir', 'pubbudgetregler', 'fraisventes', 'quantiteslire', 'boutiquelire', 'cataloguechercher', 'exporter', 'niveaualerte'].every((a) => P.decisionOutilEbay(ext, a).ok === true), 'P2 9,99 € (extension) avec eBay comme plateforme ⇒ tous les outils ouverts', '');
    dit(P.decisionOutilEbay({ payant: true, plateformeEbay: false }, 'masseappliquer').raison === 'plateforme' && P.decisionOutilEbay({ payant: false, plateformeEbay: true }, 'exporter').raison === 'plan', 'P3 eBay hors de son offre ⇒ « plateforme » ; gratuit ⇒ « plan »', '');
    dit(P.decisionOutilEbay(ext, 'crmecrire') === null && P.ACTIONS_EBAY_IA.length === 0 && P.ACTIONS_EBAY_OUTILS.every((a) => !/^ia|redig/.test(a)), 'P4 une action hors liste ne regarde pas ce module ; aucune action d’IA parmi les outils', '');
    const src = fs.readFileSync(fichierPlan, 'utf8').replace(/\/\/.*$/gm, '');
    const route = fs.readFileSync(path.join(RACINE, 'api/ebay.js'), 'utf8');
    const absentes = P.ACTIONS_EBAY_OUTILS.filter((a) => !noms.includes(a) && !new RegExp('^\\s*' + a + '\\s*:\\s*(?:async\\s*)?\\(', 'm').test(route));
    dit(!absentes.length, 'P6 chaque outil listé est une vraie action de la route', absentes.join(','));
    dit(!/^\s*import\s/m.test(src), 'P5 module sans dépendance (importable par plan-regle.js sans boucle)', '');
  });

  await essaie('H. route', async () => {
    const src = fs.readFileSync(path.join(RACINE, 'api/ebay.js'), 'utf8').replace(/\/\/.*$/gm, '');
    dit(/\.\.\.ebayComplet\.actions\(b\)/.test(src) && /new Set\(\[\.\.\.GESTES_COMPLET,/.test(src), 'H1 les actions branchées sur la route, les gestes journalisés (commerciales)', '');
    dit(/refusBudget:\(ctx\)=>ebayComplet\.refusBudget\(ctx\)/.test(src), 'H2 le plafond de dépense passe avant toute sponsorisation (marketing)', '');
    const n = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js')).length;
    dit(n <= 12, 'H3 toujours 12 fonctions api/ au plus', n);
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
