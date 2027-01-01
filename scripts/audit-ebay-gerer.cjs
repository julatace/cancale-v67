// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT : eBAY → GÉRER (23 déc. 2026, lot ebay-gestion)          node scripts/audit-ebay-gerer.cjs [--mutations]
//  EXÉCUTE les vrais modules (src/ebay/gerer/regles.js, src/ebay/erreursClaires.js, api/_lib/ebay-gerer.js) avec des
//  réponses d'eBay À LA FORME DE LA DOCUMENTATION OFFICIELLE (Trading GetItem / GetBestOffers / GetMyeBaySelling,
//  Marketing item_promotion, Account fulfillment_policy, Analytics traffic_report, Post-Order return/search) — forgées
//  ici, aucune donnée réelle, AUCUN appel à eBay, aucune écriture en base (tout est servi par des doublures).
//    R  les règles : plancher jamais franchi (dégressif, refus, prix proposé), port jamais à 0, retour auto seulement
//       selon SA règle, suivi seulement par identité (n° de commande + bordereau lu), UUID stable, erreurs en clair ;
//    G  la route : aucune écriture sans `confirme: true` ; une lecture ratée n'écrit rien ; ce qui part chez eBay est
//       ce que la règle a dit (XML/JSON relus dans la doublure) ;
//    P  le passage horaire : retour accepté seulement règle allumée, une notification d'enchère par annonce ;
//    B  le branchement : actions `gerer*` dans /api/ebay, journalisées, analyses derrière la porte « compta » (19,99 €),
//       l'écran rendu dans l'espace eBay, 5 langues.
//  `--mutations` : chaque règle réaffaiblie dans une COPIE doit rendre ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return !!c; };
const L = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };
const imp = async (f) => { try { return await import('file://' + path.join(R, f) + '?t=' + Math.random()); } catch (e) { console.log('   (import ' + f + ' : ' + (e && e.message) + ')'); return null; } };

const MUTATIONS = {
  'degressif-sous-plancher': ['src/ebay/gerer/regles.js', "  if (sous) return { ok: false, raison: 'sous-plancher',", "  if (false) return { ok: false, raison: 'sous-plancher',"],
  'refus-sans-plancher': ['src/ebay/gerer/regles.js', "  if (!plancher || !Number.isInteger(plancher.c) || plancher.c <= 0) return { ok: false, raison: 'aucun-plancher' };", "  if (!plancher) return { ok: true, refuseC: 1, de: 'x' };"],
  'port-gratuit': ['src/ebay/gerer/regles.js', "  if (nat.c <= 0) return { ok: false, raison: 'gratuit' };", ''],
  'retour-sans-regle': ['src/ebay/gerer/regles.js', "  if (!r.actif || !retour || typeof retour !== 'object') return null;", "  if (!retour || typeof retour !== 'object') return null;"],
  'retour-etat': ['src/ebay/gerer/regles.js', "  if (String(retour.etat || '').toUpperCase() !== 'RETURN_REQUESTED') return null;", ''],
  'suivi-sans-identite': ['src/ebay/gerer/regles.js', "    if (!COMMANDE.test(orderId) || !/^[A-Z0-9]{8,40}$/.test(suivi)) continue;", "    if (!/^[A-Z0-9]{8,40}$/.test(suivi)) continue;"],
  'suivi-ebay-pas-lu': ['src/ebay/gerer/regles.js', "    if (!lu || !Array.isArray(lu.suivis)) { ecartes.push({ orderId: x.orderId, raison: 'ebay-pas-lu' }); continue; }", "    if (lu && !Array.isArray(lu.suivis)) continue;"],
  'uuid-hasard': ['src/ebay/gerer/regles.js', 'export function uuidPublication(cle) {', 'export function uuidPublication(cle) { cle = String(Math.random());'],
  'ecrit-sans-confirme': ['api/_lib/ebay-gerer.js', "(b && b.confirme === true ? f(b, ctx) :", "(true ? f(b, ctx) :"],
  'regler-lecture-ko': ['api/_lib/ebay-gerer.js', "const w = await d.modifierDonnee(LIGNE_GERER, ctx.owner, (x) => { if (x === undefined) return undefined;", "const w = await d.modifierDonnee(LIGNE_GERER, ctx.owner, (x) => { x = x || {};"],
  'passage-retour-eteint': ['api/_lib/ebay-gerer.js', '        if (r.retour.actif) {', '        if (true) {'],
  'enchere-deux-fois': ['api/_lib/ebay-gerer.js', 'neuves = aNotifierEncheres(fin, deja);', 'neuves = fin;'],
  'compta-ouverte': ['api/ebay.js', "if (ACTIONS_GERER_COMPTA.includes(action) || action === 'stats' || action === 'promorentable') {", 'if (false) {'],
  'argent-sommes-ouvertes': ['api/ebay.js', "return ouvert ? r : { ...r, body: fermerSommesArgent(r.body) }; },", "return r; },"],
  'sommes-a-zero': ['api/_lib/ebay-gerer.js', "{ n: d && Number.isFinite(d.n) ? d.n : null, total: null,", "{ n: d && Number.isFinite(d.n) ? d.n : null, total: 0,"],
  'csv-total-ferme': ['api/_lib/ebay-impayes-frais.js', "  if (!sansTotal) rangs.push(", "  rangs.push("],
  'ecran-sommes': ['src/ebay/EspaceEbay.jsx', "  const ferme = !!(a && a.sommesFermees);", "  const ferme = false;"],
  'erreur-488': ['src/ebay/erreursClaires.js', "  '488': ['doublonUuid', null],", "  '4880': ['doublonUuid', null],"],
};

// ── Les formes officielles (developer.ebay.com), forgées ───────────────────────────────────────────────────────────────
const XML = (appel, corps, ack = 'Success') => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>2026-12-23T10:00:00.000Z</Timestamp><Ack>${ack}</Ack><Version>1149</Version>${corps}</${appel}Response>`;
const getItem = ({ id = '110000000001', type = 'FixedPriceItem', prix = '100.00', qte = 3, vendus = 0, offres = true, refuse = null, accepte = null } = {}) => XML('GetItem',
  `<Item><ItemID>${id}</ItemID><Title>Article de test</Title><ListingType>${type}</ListingType><Quantity>${qte}</Quantity><SKU>VRM-12</SKU>`
  + `<StartPrice currencyID="EUR">${prix}</StartPrice><SellingStatus><CurrentPrice currencyID="EUR">${prix}</CurrentPrice><QuantitySold>${vendus}</QuantitySold><ListingStatus>Active</ListingStatus><BidCount>0</BidCount></SellingStatus>`
  + `<BestOfferDetails><BestOfferEnabled>${offres}</BestOfferEnabled></BestOfferDetails><ListingDetails><EndTime>2027-01-20T10:00:00.000Z</EndTime>`
  + (refuse ? `<MinimumBestOfferPrice currencyID="EUR">${refuse}</MinimumBestOfferPrice>` : '') + (accepte ? `<BestOfferAutoAcceptPrice currencyID="EUR">${accepte}</BestOfferAutoAcceptPrice>` : '')
  + `</ListingDetails><PictureDetails><PictureURL>https://i.ebayimg.com/images/g/x/s-l1600.jpg</PictureURL></PictureDetails><PrimaryCategory><CategoryID>15709</CategoryID></PrimaryCategory><ConditionID>3000</ConditionID>`
  + `<Description>Description</Description><SellerProfiles><SellerShippingProfile><ShippingProfileID>11</ShippingProfileID></SellerShippingProfile><SellerReturnProfile><ReturnProfileID>12</ReturnProfileID></SellerReturnProfile><SellerPaymentProfile><PaymentProfileID>13</PaymentProfileID></SellerPaymentProfile></SellerProfiles></Item>`);
const getBestOffers = (itemId) => XML('GetBestOffers', `<ItemBestOffersArray><ItemBestOffers><Item><ItemID>${itemId}</ItemID><Title>Article</Title></Item><BestOfferArray/><BestOffers>`
  + `<BestOffer><BestOfferID>5001</BestOfferID><ExpirationTime>2026-12-20T10:00:00.000Z</ExpirationTime><Price currencyID="EUR">80.00</Price><Status>Declined</Status><Quantity>1</Quantity></BestOffer>`
  + `<BestOffer><BestOfferID>5002</BestOfferID><ExpirationTime>2026-12-22T10:00:00.000Z</ExpirationTime><Price currencyID="EUR">92.00</Price><Status>Accepted</Status><Quantity>1</Quantity></BestOffer>`
  + `</BestOffers></ItemBestOffers></ItemBestOffersArray>`);
const getMyeBaySelling = (fin) => XML('GetMyeBaySelling', `<ActiveList><ItemArray>`
  + `<Item><ItemID>110000000002</ItemID><Title>Enchère qui finit</Title><ListingType>Chinese</ListingType><SellingStatus><CurrentPrice currencyID="EUR">40.00</CurrentPrice><BidCount>3</BidCount></SellingStatus><ListingDetails><EndTime>${fin}</EndTime></ListingDetails><WatchCount>4</WatchCount></Item>`
  + `<Item><ItemID>110000000001</ItemID><Title>Prix fixe</Title><ListingType>FixedPriceItem</ListingType><SellingStatus><CurrentPrice currencyID="EUR">100.00</CurrentPrice></SellingStatus><QuantityAvailable>3</QuantityAvailable><ListingDetails><EndTime>2027-01-20T10:00:00.000Z</EndTime></ListingDetails></Item>`
  + `</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages><TotalNumberOfEntries>2</TotalNumberOfEntries></PaginationResult></ActiveList>`);
const traffic = { header: { dimensionKeys: [{ key: 'DAY', dataType: 'STRING' }], metrics: [{ key: 'LISTING_IMPRESSION_TOTAL', dataType: 'INTEGER' }, { key: 'LISTING_VIEWS_TOTAL', dataType: 'INTEGER' }, { key: 'TRANSACTION', dataType: 'INTEGER' }] },
  records: [{ dimensionValues: [{ value: '20261221', applicable: true }], metricValues: [{ value: 120, applicable: true }, { value: 14, applicable: true }, { value: 0, applicable: true }] },
    { dimensionValues: [{ value: '20261222', applicable: true }], metricValues: [{ value: 90, applicable: true }, { value: 9, applicable: true }, { value: 1, applicable: true }] }] };

async function juger(racine) {
  const G = await imp('src/ebay/gerer/regles.js');
  const E = await imp('src/ebay/erreursClaires.js');
  const A = await imp('api/_lib/ebay-gerer.js');
  if (!dit(G && E && A, 'B0 les trois modules existent et se chargent')) return;

  // ── R : les règles ──
  const d1 = G.paliersDegressifs({ prixC: 10000, quantite: 3, paliers: [{ min: 2, pourcent: 5 }, { min: 3, pourcent: 10 }], plancherC: 9500 });
  dit(!d1.ok && d1.raison === 'sous-plancher', 'R1 dégressif : un palier sous le prix minimum ⇒ refusé', d1);
  dit(G.paliersDegressifs({ prixC: 10000, quantite: 3, paliers: [{ min: 2, pourcent: 5 }, { min: 3, pourcent: 10 }], plancherC: 9000 }).ok === true, 'R2 dégressif au-dessus du plancher ⇒ permis');
  dit(G.paliersDegressifs({ prixC: 10000, quantite: 3, paliers: [{ min: 2, pourcent: 5 }], plancherC: undefined }).raison === 'plancher-pas-su', 'R3 plancher pas su ⇒ rien (jamais « pas de plancher »)');
  dit(G.paliersDegressifs({ prixC: 10000, quantite: 1, paliers: [{ min: 2, pourcent: 5 }], plancherC: null }).ok === false, 'R4 un seul exemplaire ⇒ pas de dégressif');
  const corps = G.corpsPromotionVolume({ listingId: '110000000001', paliers: [{ min: 2, pourcent: 5 }], marketplace: 'EBAY_FR', nom: 'VRM', debut: Date.parse('2026-12-24T00:00:00Z') });
  dit(corps && corps.promotionType === 'VOLUME_DISCOUNT' && corps.inventoryCriterion && corps.inventoryCriterion.inventoryCriterionType === 'INVENTORY_BY_VALUE' && corps.discountRules[0].discountSpecification.minQuantity === 1, 'R5 corps de promotion : VOLUME_DISCOUNT, 1re règle à 1 exemplaire (doc Marketing)', corps);
  dit(G.refusDepuisPlancher({ plancher: null, prixC: 10000 }).raison === 'aucun-plancher' && G.refusDepuisPlancher({ plancher: undefined, prixC: 10000 }).raison === 'plancher-pas-su', 'R6 refus auto : sans prix minimum ⇒ rien, pas su ⇒ rien');
  const rf = G.refusDepuisPlancher({ plancher: { c: 8500, de: 'mini' }, prixC: 10000, accepteC: 9500 });
  dit(rf.ok && rf.refuseC === 8500, 'R7 refus auto = SON prix minimum', rf);
  dit(!G.refusDepuisPlancher({ plancher: { c: 9600, de: 'mini' }, prixC: 10000, accepteC: 9500 }).ok, 'R8 refus au-dessus du seuil d’acceptation ⇒ refusé (eBay le refuserait)');
  const oq = G.offreQuestion({ prixC: 8000, prixAnnonceC: 10000, plancherC: 8500 });
  dit(!oq.ok && oq.raison === 'sous-plancher', 'R9 prix proposé à une question : jamais sous le prix minimum', oq);
  const pp = G.politiqueParPays({ nom: 'VRM', marketplace: 'EBAY_FR', devise: 'EUR', national: { service: 'FR_ColiposteColissimo', prix: 0 }, pays: [] });
  dit(!pp.ok && pp.raison === 'gratuit', 'R10 port à 0 ⇒ refusé (§2.8 : l’acheteur paie le port)', pp);
  const pp2 = G.politiqueParPays({ nom: 'VRM', marketplace: 'EBAY_FR', devise: 'EUR', national: { service: 'FR_ColiposteColissimo', prix: 690 }, pays: [{ code: 'DE', service: 'FR_LaPosteInternational', prix: 1490 }] });
  dit(pp2.ok && G.corpsSansGratuit(pp2.corps) && JSON.stringify(pp2.corps).indexOf('"freeShipping":true') < 0, 'R11 politique par pays : aucun service gratuit dans le corps', pp2);
  dit(!G.politiqueParPays({ nom: 'x', marketplace: 'EBAY_FR', national: { service: 'a', prix: 500 }, pays: [1, 2, 3, 4, 5, 6].map((i) => ({ code: 'D' + String.fromCharCode(64 + i), service: 's', prix: 100 })) }).ok, 'R12 plus de 5 pays ⇒ refusé');
  const ret = { returnId: '5000000001', etat: 'RETURN_REQUESTED', motif: 'WRONG_SIZE', remboursementPrevu: { value: '40.00', currency: 'EUR' } };
  dit(G.decisionRetourAuto(ret, G.REGLE_RETOUR_DEFAUT) === null, 'R13 retour auto ÉTEINT par défaut ⇒ rien');
  dit(G.decisionRetourAuto(ret, { actif: false, motifs: ['WRONG_SIZE'], montantMaxC: 5000 }) === null, 'R13b règle posée mais éteinte ⇒ rien');
  dit(G.decisionRetourAuto({ ...ret, etat: 'ITEM_SHIPPED' }, { actif: true, motifs: ['WRONG_SIZE'], montantMaxC: 5000 }) === null, 'R14 retour pas « demandé » ⇒ rien (eBay ne l’accepte qu’à RETURN_REQUESTED)');
  dit(G.decisionRetourAuto({ ...ret, motif: 'NOT_AS_DESCRIBED' }, { actif: true, motifs: ['WRONG_SIZE'], montantMaxC: 5000 }) === null, 'R15 motif non coché ⇒ rien');
  dit(G.decisionRetourAuto({ ...ret, remboursementPrevu: { value: '60.00', currency: 'EUR' } }, { actif: true, motifs: ['WRONG_SIZE'], montantMaxC: 5000 }) === null, 'R16 au-dessus de SON maximum ⇒ rien');
  const dec = G.decisionRetourAuto(ret, { actif: true, motifs: ['WRONG_SIZE'], montantMaxC: 5000 });
  dit(dec && dec.decision === 'ACCEPT' && dec.returnId === '5000000001', 'R17 tout coché ⇒ ACCEPT, ce retour-là', dec);
  const tr = [{ code: 'Colissimo', label: 'Colissimo' }, { code: 'MondialRelay', label: 'Mondial Relay' }];   // forme `transporteurs` (GeteBayDetails ShippingCarrierDetails)
  const sv = G.suivisAEnvoyer({ transporteurs: tr, suivisEbay: { '12-34567-89012': { suivis: ['6A12345678901'] }, '23-45678-90123': { suivis: [] } },
    etiquettes: [{ orderId: '12-34567-89012', suivi: '6A12345678901', transporteur: 'Colissimo' }, { orderId: '', suivi: '6A99999999999', transporteur: 'Colissimo' }, { orderId: '23-45678-90123', suivi: '6A22222222222', transporteur: 'Colissimo' }, { orderId: '34-56789-01234', suivi: '6A33333333333', transporteur: 'Colissimo' }] });
  dit(sv.envois.length === 1 && sv.envois[0].orderId === '23-45678-90123' && sv.envois[0].shippingCarrierCode === 'Colissimo' && sv.ecartes.every((e) => e.orderId) && sv.ecartes.some((e) => e.orderId === '34-56789-01234' && e.raison === 'ebay-pas-lu'), 'R18 suivis : seulement la commande au bordereau lu, pas déjà connue d’eBay, jamais sans n° de commande', sv);
  const u1 = G.uuidPublication(G.cleEnvoiEbay({ numero: '12', title: 'A', price: '10', categoryId: '1', photos: ['p'] }, 'principal', Date.parse('2026-12-23T10:00:00Z')));
  const u2 = G.uuidPublication(G.cleEnvoiEbay({ numero: '12', title: 'A', price: '10', categoryId: '1', photos: ['p'] }, 'principal', Date.parse('2026-12-23T18:00:00Z')));
  const u3 = G.uuidPublication(G.cleEnvoiEbay({ numero: '13', title: 'A', price: '10', categoryId: '1', photos: ['p'] }, 'principal', Date.parse('2026-12-23T10:00:00Z')));
  dit(/^[0-9A-F]{32}$/.test(u1) && u1 === u2 && u1 !== u3, 'R19 UUID d’envoi : 32 hex, le même pour le même article le même jour, un autre pour un autre article', [u1, u2, u3]);
  const e1 = E.erreurEbayClaire({ ErrorCode: '488', SeverityCode: 'Error' }), e2 = E.erreurEbayClaire({ ErrorCode: '21919303' });
  dit(e1 && e1.cle === 'doublonUuid' && e2 && e2.cle === 'aspects' && E.erreurEbayClaire({ ErrorCode: '999999' }) === null, 'R20 erreurs d’eBay en clair (488, 21919303) ; un code inconnu ne s’invente pas', [e1, e2]);
  const lp = G.listePro({ facture: { siret: '73282932000074', forme: 'EI', regimeTva: 'franchise', email: 'a@b.fr' }, identite: undefined });
  dit(lp.lignes.find((l) => l.cle === 'siret').etat === 'ok' && lp.lignes.find((l) => l.cle === 'comptePro').etat === 'pas-su' && !lp.lignes.some((l) => l.cle === 'tva'), 'R21 liste pro : SIRET vérifié (Luhn), compte eBay pas lu ⇒ « pas su », pas de n° de TVA en franchise', lp);

  // ── G : la route, avec des doublures (aucun appel à eBay) ──
  const appels = [], fetchs = [];
  const fx = { GetItem: getItem({ prix: '100.00', refuse: null, accepte: '95.00' }) };
  let plancher = { c: 8500, de: 'mini' };
  const lignes = { ebay_suivis: { parCommande: { '23-45678-90123': { suivis: [] } } } };
  const g = A.creerGererEbay({
    jeton: async () => ({ ok: true, token: 'jeton-test' }),
    trading: async (t, appel, inner) => { appels.push({ appel, inner }); const xml = appel === 'GetItem' ? fx.GetItem : appel === 'GetBestOffers' ? getBestOffers('110000000001') : appel === 'GetMyeBaySelling' ? getMyeBaySelling(fx.fin) : XML(appel, '<ItemID>110000000001</ItemID>'); return { status: 200, ok: true, ack: 'Success', erreurs: [], xml }; },
    fetcher: async (url, o) => { fetchs.push({ url, o }); const corps = url.includes('traffic_report') ? traffic : {}; return { status: o && o.method === 'POST' ? 201 : 200, ok: true, text: async () => JSON.stringify(corps), headers: { get: (h) => (h === 'location' ? 'https://api.ebay.com/sell/marketing/v1/item_promotion/777' : null) } }; },
    apiOrigin: 'https://api.ebay.com', marche: () => ({ marketplace: 'EBAY_FR', devise: 'EUR', siteId: '71', pays: 'FR', langue: 'fr-FR' }),
    lireDonnee: async (id) => (id in lignes ? lignes[id] : null),
    modifierDonnee: async (id, o, f) => { if (lignes.__ko) { const r = f(undefined); return r !== undefined; } /* lecture ratée : une écriture rendue par f « réussit » (le cas qui détruit) */ const v = f(id in lignes ? lignes[id] : null); if (v === undefined) return false; lignes[id] = v; return true; },
    ligneDe: (b) => b, plancherDeListing: async () => plancher, plancherDeSku: async () => plancher,
    transporteurs: async () => ({ body: { ok: true, carriers: tr } }), expedier: async (b) => { appels.push({ appel: 'expedier', inner: JSON.stringify(b) }); return { body: { ok: true } }; },
    lireEtiquettes: async () => [{ orderId: '23-45678-90123', suivi: '6A22222222222', transporteur: 'Colissimo' }], listerCopies: async () => [],
    maintenant: () => Date.parse('2026-12-23T10:00:00Z'),
  });
  const ctx = { owner: 'proprietaire-test', compte: { principal: true } };
  const ecritures = () => appels.filter((a) => /^(Revise|Add|Set|End)/.test(a.appel)).length + fetchs.filter((f) => f.o && f.o.method && f.o.method !== 'GET').length;

  let r = await g.actions.gererrefusmini({ itemId: '110000000001' }, ctx);
  dit(r.status === 400 && r.body.reason === 'confirmation' && ecritures() === 0, 'G1 sans `confirme: true` : 400 et RIEN n’est envoyé à eBay', r);
  r = await g.actions.gererrefusmini({ itemId: '110000000001', confirme: true }, ctx);
  const rev = appels.find((a) => a.appel === 'ReviseFixedPriceItem');
  dit(r.status === 200 && rev && /<MinimumBestOfferPrice currencyID="EUR">85\.00<\/MinimumBestOfferPrice>/.test(rev.inner), 'G2 refus auto : MinimumBestOfferPrice = SON prix minimum (85,00), relu après', rev && rev.inner);
  dit(r.body.valeur === 'null', 'G3 le journal garde l’état d’avant (aucun refus) ⇒ « Annuler » possible', r.body);
  appels.length = 0; plancher = undefined;
  r = await g.actions.gererrefusmini({ itemId: '110000000001', confirme: true }, ctx);
  dit(r.status === 503 && ecritures() === 0, 'G4 prix minimum pas lu ⇒ 503, rien envoyé', r);
  plancher = { c: 9500, de: 'mini' }; appels.length = 0; fetchs.length = 0;
  r = await g.actions.gererdegressif({ itemId: '110000000001', prixVuC: 10000, paliers: [{ min: 2, pourcent: 5 }, { min: 3, pourcent: 10 }], confirme: true }, ctx);
  dit(r.status === 400 && r.body.reason === 'sous-plancher' && ecritures() === 0, 'G5 dégressif sous le prix minimum ⇒ refusé, rien envoyé', r);
  plancher = { c: 8000, de: 'mini' }; fetchs.length = 0;
  r = await g.actions.gererdegressif({ itemId: '110000000001', prixVuC: 10000, paliers: [{ min: 2, pourcent: 5 }, { min: 3, pourcent: 10 }], confirme: true }, ctx);
  const post = fetchs.find((f) => f.o && f.o.method === 'POST');
  dit(r.status === 200 && post && /\/sell\/marketing\/v1\/item_promotion$/.test(post.url) && JSON.parse(post.o.body).promotionType === 'VOLUME_DISCOUNT' && r.body.promotionId === '777', 'G6 dégressif permis : POST item_promotion VOLUME_DISCOUNT, id relu dans Location', r.body);
  appels.length = 0;
  r = await g.actions.gereroffres({ itemId: '110000000001', actives: false, confirme: true }, ctx);
  const rev2 = appels.find((a) => a.appel === 'ReviseFixedPriceItem');
  dit(r.status === 200 && rev2 && /<BestOfferEnabled>false<\/BestOfferEnabled>/.test(rev2.inner) && /DeletedField>Item\.ListingDetails\.BestOfferAutoAcceptPrice/.test(rev2.inner) && r.body.valeur === 'true', 'G7 prix ferme : offres coupées ET seuils retirés, l’état d’avant gardé', rev2 && rev2.inner);
  fetchs.length = 0;
  r = await g.actions.gererpolitiqueport({ nom: 'VRM', national: { service: 'FR_ColiposteColissimo', prix: 0 }, pays: [], confirme: true }, ctx);
  dit(r.status === 400 && r.body.reason === 'gratuit' && fetchs.length === 0, 'G8 politique de port à 0 ⇒ refusée avant tout appel', r);
  appels.length = 0;
  r = await g.actions.gerersuivis({ confirme: true }, ctx);
  const ex = appels.filter((a) => a.appel === 'expedier');
  dit(r.status === 200 && ex.length === 1 && JSON.parse(ex[0].inner).orderId === '23-45678-90123' && JSON.parse(ex[0].inner).trackingNumber === '6A22222222222', 'G9 suivis : la commande du bordereau, le n° lu dans le PDF, par la route d’expédition', ex);
  r = await g.actions.gerercourbe({ itemId: '110000000001' }, ctx);
  dit(r.status === 200 && r.body.courbe.vues.n === 23 && r.body.courbe.jours.length === 2 && /listing_ids%3A%7B110000000001%7D/.test(fetchs[fetchs.length - 1].url), 'G10 courbe d’UNE annonce : traffic_report par jour, filtrée sur SON listing_id', r.body);
  r = await g.actions.gereroffreshist({ itemId: '110000000001' }, ctx);
  dit(r.status === 200 && r.body.historique.total === 2 && r.body.historique.acceptees === 1 && r.body.historique.meilleureC === 9200 && !JSON.stringify(r.body).includes('Buyer'), 'G11 historique des offres : états et montants, aucun acheteur rendu', r.body);
  lignes.__ko = true;
  r = await g.actions.gererregler({ reglages: { suivi: true, retour: { actif: true, motifs: ['WRONG_SIZE'] } } }, ctx);
  dit(r.status === 503, 'G12 réglages : lecture ratée ⇒ rien écrit (503)', r);
  delete lignes.__ko;
  r = await g.actions.gererregler({ reglages: { retour: { actif: true, motifs: ['WRONG_SIZE'], montantMaxC: 5000 } } }, ctx);
  dit(r.status === 200 && lignes[A.LIGNE_GERER] && lignes[A.LIGNE_GERER].actif === true, 'G13 réglage de retour allumé ⇒ la ligne `ebay_gerer` est `actif` (le passage la visitera)', lignes[A.LIGNE_GERER]);

  // ── P : le passage horaire (doublures : comptes, jeton, eBay) ──
  const pushs = [], decisions = []; let recherches = 0;
  const finProche = new Date(Date.parse('2026-12-23T10:00:00Z') + 30 * 60000).toISOString();
  const lignesP = { [A.LIGNE_GERER]: { actif: true, comptes: { principal: { suivi: false, encheres: true, retour: { actif: true, motifs: ['WRONG_SIZE'], montantMaxC: 5000 } } } } };
  const fetchP = async (url, o) => {
    if (/ws\/api\.dll/.test(url)) { const appel = o.headers['X-EBAY-API-CALL-NAME']; return { status: 200, ok: true, text: async () => (appel === 'GetMyeBaySelling' ? getMyeBaySelling(finProche) : XML(appel, '')) }; }
    if (/return\/search/.test(url)) recherches++;
    if (/return\/search/.test(url)) return { status: 200, ok: true, text: async () => JSON.stringify({ members: [{ returnId: '5000000001', orderId: '12-34567-89012', state: 'RETURN_REQUESTED', creationInfo: { reason: 'WRONG_SIZE', item: { itemId: '110000000001' } }, sellerTotalRefund: { estimatedRefundAmount: { value: '40.00', currency: 'EUR' } } }, { returnId: '5000000002', orderId: '12-34567-89013', state: 'RETURN_REQUESTED', creationInfo: { reason: 'NOT_AS_DESCRIBED' }, sellerTotalRefund: { estimatedRefundAmount: { value: '40.00', currency: 'EUR' } } }], total: 2 }), headers: { get: () => null } };
    if (/return\/5000000001$/.test(url)) return { status: 200, ok: true, text: async () => JSON.stringify({ summary: { returnId: '5000000001', orderId: '12-34567-89012', state: 'RETURN_REQUESTED', creationInfo: { reason: 'WRONG_SIZE' } } }), headers: { get: () => null } };
    if (/return\/\d+\/decide/.test(url)) { decisions.push({ url, corps: o && o.body }); return { status: 200, ok: true, text: async () => '', headers: { get: () => null } }; }
    return { status: 200, ok: true, text: async () => JSON.stringify({ members: [] }), headers: { get: () => null } };
  };
  const dP = { lire: async () => [{ owner: 'proprietaire-test' }], lireDonnee: async (id) => (id in lignesP ? lignesP[id] : null),
    modifierDonnee: async (id, o, f) => { const v = f(id in lignesP ? lignesP[id] : null); if (v === undefined) return false; lignesP[id] = v; return true; },
    accessToken: async () => ({ ok: true, token: 'jeton-test' }), lireComptes: async () => ({ comptes: [] }), comptesActifs: () => [{ principal: true, suffixe: '', site: 'FR' }],
    lireProjection: async () => [], fetcher: fetchP, pousser: async (o, n) => { pushs.push(n); }, horloge: () => Date.parse('2026-12-23T10:00:00Z'), budgetMs: 60000 };
  let b = await A.passageGererEbay(dP);
  dit(b.fait && b.retours === 1 && decisions.length === 1 && /return\/5000000001\/decide/.test(decisions[0].url), 'P1 retour accepté : SEULEMENT celui du motif coché, sous le maximum', { b, decisions });
  dit(b.encheres === 1 && pushs.length === 1 && pushs[0].cat === 'action' && /30 min/.test(pushs[0].body), 'P2 enchère qui finit dans 30 min ⇒ une notification', pushs);
  b = await A.passageGererEbay(dP);
  dit(pushs.length === 1, 'P3 la même enchère ne notifie pas deux fois', pushs.length);
  lignesP[A.LIGNE_GERER].comptes.principal.retour.actif = false; decisions.length = 0; recherches = 0;
  b = await A.passageGererEbay(dP);
  dit(decisions.length === 0 && recherches === 0, 'P4 règle de retour éteinte ⇒ aucun retour lu ni accepté', { decisions, recherches });

  // P5-P7 (31 déc.) un vendeur en erreur n'arrête pas les suivants ; l'ordre tourne (sinon les derniers, coupés par le budget, ne passent jamais)
  {
    const A2 = await imp('api/_lib/ebay-automatismes.js'), noms = Array.from({ length: 8 }, (_, i) => 'vendeur-' + i);
    const lance = async (heure, plus) => { let t = Date.parse('2026-12-31T22:00:00Z') + heure * 3600000; const vus = [];
      const bb = await A.passageGererEbay({ ...dP, lire: async () => noms.map((owner) => ({ owner })), horloge: () => t, budgetMs: 25, comptesActifs: () => [], lireDonnee: async () => ({ comptes: {} }), lireComptes: async (o) => { vus.push(o); t += plus.pas || 0; if (plus.casse) { if (vus.length === 1) throw new Error('panne'); } return { comptes: [] }; } }).catch((e) => ({ leve: e.message }));
      return { vus, bb }; };
    const casse = await lance(0, { casse: true });
    dit(casse.vus.length === 8 && casse.bb.echecs === 1, 'P5 Gérer : le premier vendeur en erreur ⇒ compté, les 7 autres passent', { vus: casse.vus.length, b: casse.bb });
    const premiers = new Set(); for (let h = 0; h < 12; h++) premiers.add((await lance(h, { pas: 10 })).vus[0]);
    dit(premiers.size > 2, 'P6 Gérer : l’ordre tourne d’une heure à l’autre (budget court : pas toujours les mêmes servis)', [...premiers]);
    const vus = [];
    const ra = await A2.passageAutomatismesEbay({ lire: async () => noms.map((owner) => ({ owner })), lireReglageVendeur: async () => null, lireComptes: async (o) => { vus.push(o); if (vus.length === 1) throw new Error('panne'); return { comptes: [] }; }, comptesActifs: () => [], lireDonnee: async () => null }).catch((e) => ({ leve: e.message }));
    dit(vus.length === 8 && ra.echecs === 1, 'P7 automatismes : le premier vendeur en erreur ⇒ compté, les 7 autres passent', { vus: vus.length, ra });
  }

  // ── S : les sommes de l'argent eBay, fermées à 9,99 € (grille de Julien : le détail oui, les sommes à 19,99 €) ──
  const corpsArgent = { ok: true, solde: { dispo: { v: 10, c: 'EUR' } }, versements: [{ id: 'p1', date: '2026-12-20', montant: 50 }], commandes: { '12-34567-89012': { net: 40, frais: 5, devise: 'EUR', sur: true } }, horsVente: { EUR: { total: 6.4, n: 3, types: { AD_FEE: 4.5, INSERTION_FEE: 1.9 } } } };
  const fa = A.fermerSommesArgent ? A.fermerSommesArgent(corpsArgent) : null;
  dit(fa && fa.sommesFermees === true && fa.horsVente.EUR.total === null && fa.horsVente.EUR.types.AD_FEE === null && fa.horsVente.EUR.n === 3, 'S1 9,99 € : les totaux des frais hors vente sont fermés (null, jamais 0)', fa && fa.horsVente);
  dit(fa && fa.commandes['12-34567-89012'].frais === 5 && fa.versements.length === 1, 'S2 le détail par commande et chaque virement restent', fa && fa.commandes);
  dit(A.fermerSommesArgent && A.fermerSommesArgent({ ok: false, reason: 'scope' }).sommesFermees === undefined, 'S3 une panne passe telle quelle');
  const apiS = L('api/ebay.js') || '';
  dit(/argent: async \(ctx\) => \{ const r = await tableauEbay\.argent\(b, ctx\);[\s\S]{0,600}droitsDuPlan\(p\.plan\)\.compta === true[\s\S]{0,120}return ouvert \? r : \{ \.\.\.r, body: fermerSommesArgent\(r\.body\) \}/.test(apiS), 'S4 la route `argent` ferme les sommes selon le plan lu par le SERVEUR (pas lu ⇒ fermé)');
  const IF = await imp('api/_lib/ebay-impayes-frais.js');
  if (IF && IF.csvFrais) {
    const bil = { comptees: [{ date: Date.parse('2026-12-10T10:00:00Z'), orderId: '12-34567-89012', paye: 50, fvf: 5, fixe: 0.3, pub: 0, autres: 0, recu: 44.7, devise: 'EUR' }], aPart: [], totaux: { paye: 50, fvf: 5, fixe: 0.3, pub: 0, autres: 0, recu: 44.7 }, n: 1, sur: 1 };
    const c1 = IF.csvFrais(bil, { entetes: ['a'], total: 'TOTAL', sansTotal: true }), c2 = IF.csvFrais(bil, { entetes: ['a'], total: 'TOTAL' });
    dit(!/TOTAL/.test(c1) && /TOTAL/.test(c2) && /12-34567-89012/.test(c1), 'S5 CSV des frais à 9,99 € : chaque vente, sans la ligne de total');
  } else dit(false, 'S5 csvFrais introuvable');
  const espS = L('src/ebay/EspaceEbay.jsx') || '', ifS = L('src/ebay/ImpayesFraisEbay.jsx') || '';
  dit(/const ferme = !!\(a && a\.sommesFermees\)( \|\| sommes === false)?;/.test(espS) && (espS.match(/data-ebg-sommes-fermees/g) || []).length >= 2 && /sansTotal: sommes !== true,/.test(ifS) && /sommes === false \? \{ 'data-eif-total': 'ferme', 'data-ebg-sommes-fermees': 'frais' \} : \{ 'data-eif-total': 'pas-su' \}/.test(ifS) && /etat === 'lu' && sommes \?/.test(ifS), 'S6 l’écran dit « Sommes dans Tout VRM » (argent, frais du mois)');

  // ── B : le branchement ──
  const api = L('api/ebay.js') || '', app = L('src/App.jsx') || '', esp = L('src/ebay/espace.js') || '', ship = L('api/ship-reminders.js') || '';
  dit(/\.\.\.Object\.fromEntries\(Object\.entries\(gererEbay\.actions\)/.test(api) && /\.\.\.COMMERCIALES_GERER/.test(api), 'B1 les actions `gerer*` sont dans /api/ebay et leurs écritures journalisées (`commerciales`)');
  dit(/if \(ACTIONS_GERER_COMPTA\.includes\(action\) \|\| action === 'stats' \|\| action === 'promorentable'\) \{[\s\S]{0,700}droitsDuPlan\(pC\.plan\)\.compta !== true/.test(api), 'B2 les analyses (courbe, temps de réponse, statistiques) : offre Tout VRM, décidée par le SERVEUR');
  dit(A.ACTIONS_GERER_COMPTA.includes('gerercourbe') && A.ACTIONS_GERER_COMPTA.includes('gerertempsreponse') && !A.ACTIONS_GERER_COMPTA.includes('gererrefusmini'), 'B3 les gestes sans IA restent dans l’offre à 9,99 € (seules les analyses sont fermées)');
  dit((app.match(/<GererEbay /g) || []).length === 1 && /cle: 'gerer', sec: 'gerer'/.test(esp), 'B4 l’écran est rendu dans l’espace eBay (rubrique « Gérer »)');
  dit(/passageGererEbay\(\{/.test(ship), 'B5 le passage horaire `ebayauto` appelle le passage Gérer');
  const fr = (await imp('src/i18n/langues/fr/ebayGerer.js') || {}).default || {};
  const autres = await Promise.all(['en', 'es', 'it', 'de'].map(async (l) => ((await imp(`src/i18n/langues/${l}/ebayGerer.js`)) || {}).default || {}));
  dit(Object.keys(fr).length > 100 && autres.every((o) => Object.keys(fr).every((k) => k in o)), 'B6 cinq langues, les mêmes clés');
  const pasPaire = Object.values(fr).every((v) => !/\bpaires?\b/i.test(typeof v === 'string' ? v : JSON.stringify(v)));
  dit(pasPaire, 'B7 aucun « paire » dans les textes');
}

async function main() {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    const choix = process.env.MUT ? process.env.MUT.split(',') : null;   // MUT=a,b : seulement ces mutations
    const liste = Object.entries(MUTATIONS).filter(([k]) => !choix || choix.includes(k));
    for (const [nom, [fichier, avant, apres]] of liste) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebg-mut-'));
      fs.cpSync(path.join(R, 'api'), path.join(d, 'api'), { recursive: true });
      fs.mkdirSync(path.join(d, 'src', 'i18n', 'langues'), { recursive: true });
      fs.cpSync(path.join(R, 'src', 'ebay'), path.join(d, 'src', 'ebay'), { recursive: true });
      for (const l of ['fr', 'en', 'es', 'it', 'de']) fs.cpSync(path.join(R, 'src/i18n/langues', l), path.join(d, 'src/i18n/langues', l), { recursive: true });
      for (const f of ['src/App.jsx', 'package.json']) fs.copyFileSync(path.join(R, f), path.join(d, f));
      fs.cpSync(path.join(R, 'scripts', 'audit-ebay-gerer.cjs'), path.join(d, 'scripts', 'audit-ebay-gerer.cjs'));
      fs.symlinkSync(path.join(R, 'node_modules'), path.join(d, 'node_modules'));
      // Les modules partagés que les règles importent (hors src/ebay).
      for (const f of fs.readdirSync(path.join(R, 'src')).filter((x) => /\.js$/.test(x))) fs.copyFileSync(path.join(R, 'src', f), path.join(d, 'src', f));
      const p = path.join(d, fichier), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log('⚠️  mutation ' + nom + ' : motif absent'); rouges = -999; fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      let rouge = false;
      try { cp.execFileSync(process.execPath, [path.join(d, 'scripts/audit-ebay-gerer.cjs')], { env: { ...process.env, VRM_RACINE: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log((rouge ? '✅ mutation ' : '❌ mutation ') + nom + (rouge ? ' ⇒ rouge' : ' ⇒ reste VERTE (le contrôle ne la voit pas)'));
      if (rouge) rouges++;
      fs.rmSync(d, { recursive: true, force: true });
    }
    const n = liste.length;
    console.log(rouges === n ? `\n✅ ${n}/${n} mutations attrapées` : `\n❌ ${rouges}/${n} mutations attrapées`);
    process.exit(rouges === n ? 0 : 1);
  }
  await juger(R);
  console.log(ko ? `\n❌ audit-ebay-gerer : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-ebay-gerer : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
