// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT : eBAY, LES AUTOMATISMES DU LANCEMENT (24 déc. 2026, lot ebay-lancement)
//  node scripts/audit-ebay-lancement.cjs [--mutations]          (VRM_RACINE=<arbre> pour juger un autre arbre)
//  EXÉCUTE les vrais modules (src/ebay/gerer/regles.js, api/_lib/ebay-gerer.js, api/_lib/gestes-auto-textes.js,
//  api/_lib/ebay-reglages-vente.js) avec des réponses d'eBay À LA FORME DE LA DOCUMENTATION OFFICIELLE (Post-Order
//  cancellation/search et cancellation/{id}, Fulfillment getOrder, Trading GetMyeBaySelling UnsoldList / GetItem /
//  AddFixedPriceItem / GetUserPreferences) — forgées ici, AUCUN appel à eBay, aucune écriture en base (doublures).
//    R  les règles pures : annulation acceptée SEULEMENT si demandée par l'acheteur, attendue, rien d'expédié, aucun
//       bordereau ; enchère à prix fixe au prix de SA règle, jamais sous le plancher, « pas su » ⇒ rien ;
//    G  la route : allumer exige SA confirmation ; une enchère repart une fois (noté AVANT, UUID stable), aucun champ de
//       livraison (§2.8) ; un plancher venu du navigateur est ignoré ;
//    P  le passage horaire : annulation acceptée une fois, la commande expédiée jamais ; enchère remise à prix fixe ;
//       éteint ⇒ rien lu ; « fait seul » transmis au registre `vrm_auto_dit` ;
//    N  la notification « fait seul » (5 langues, jamais « paire ») ;
//    I  les impayés : le réglage NATIF d'eBay (lu, posé, délais documentés) ;
//    B  le branchement (route, cron, écran, 5 langues).
//  `--mutations` : chaque règle réaffaiblie dans une COPIE doit rendre ROUGE.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } return !!c; };
const L = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };
const imp = async (f) => { try { return await import('file://' + path.join(R, f) + '?t=' + Math.random()); } catch (e) { console.log('   (import ' + f + ' : ' + (e && e.message) + ')'); return null; } };

const MUTATIONS = {
  'annul-eteinte': ['src/ebay/gerer/regles.js', "  if (!regleAnnulationPropre(regle).actif) return { ok: false, raison: 'eteint' };", ''],
  'annul-vendeur': ['src/ebay/gerer/regles.js', "  if (String(annulation.demandeur || '').toUpperCase() !== 'BUYER') return { ok: false, raison: 'pas-acheteur' };", ''],
  'annul-expediee': ['src/ebay/gerer/regles.js', "  if (String(commande.orderFulfillmentStatus || '').toUpperCase() !== 'NOT_STARTED') return { ok: false, raison: 'deja-parti' };", ''],
  'annul-bordereau': ['src/ebay/gerer/regles.js', "  if (bordereaux.some((b) => String(b || '') === orderId || String(b || '') === String(commande.orderId || ''))) return { ok: false, raison: 'bordereau' };", ''],
  'annul-commande-pas-lue': ['src/ebay/gerer/regles.js', "  if (!commande || typeof commande !== 'object') return { ok: false, raison: 'commande-pas-lue' };", "  if (!commande) commande = { orderId, orderFulfillmentStatus: 'NOT_STARTED' };"],
  'enchere-sous-plancher': ['src/ebay/gerer/regles.js', "  if (Number.isInteger(plancherC) && choisi < plancherC) return { ok: false, raison: 'sous-plancher', plancherC };", ''],
  'enchere-plancher-pas-su': ['src/ebay/gerer/regles.js', "  if (plancherC === undefined) return { ok: false, raison: 'plancher-pas-su' };\n  const choisi = r.prix", "  const choisi = r.prix"],
  'enchere-avec-encheres': ['src/ebay/gerer/regles.js', "  if (a.encheres !== 0) return { ok: false, raison: a.encheres == null ? 'encheres-pas-lues' : 'a-des-encheres' };", ''],
  'enchere-deja-remise': ['src/ebay/gerer/regles.js', "  if (a.relisteId) return { ok: false, raison: 'deja-remise' };", ''],
  'enchere-note-apres': ['api/_lib/ebay-gerer.js', "    if ((await noter('en-cours')) !== true) return echec(503, 'note',", "    if (false) return echec(503, 'note',"],
  'enchere-plancher-navigateur': ['api/_lib/ebay-gerer.js', "    const auto = !!(ctx && ctx.passage === true && b.auto === true);", "    const auto = b.auto === true;"],
  'enchere-deux-fois': ['api/_lib/ebay-gerer.js', "    if (note0 && (note0.etat === 'fait' || note0.etat === 'en-cours' ||", "    if (note0 && (false ||"],
  'regler-sans-confirme': ['api/_lib/ebay-gerer.js', "    if ((allume('annulation') || allume('enchereFixe')) && b.confirme !== true)", "    if (false)"],
  'passage-actif-oublie': ['api/_lib/ebay-gerer.js', " || (c.annulation && c.annulation.actif === true) || (c.enchereFixe && c.enchereFixe.actif === true)));", "));"],
  'passage-sans-notif': ['api/_lib/ebay-gerer.js', "      if (typeof d.notifierGestes === 'function') {", "      if (false) {"],
  'texte-annulation': ['api/_lib/gestes-auto-textes.js', " annulation: 'annulation_acceptee',", ''],
  'relais-tout-code': ['api/_lib/ebay-a-expedier.js', "  return c ? { relais: true, service: c.slice(0, 60) } : { relais: false, service: codes[0].slice(0, 60) };", "  return { relais: true, service: codes[0].slice(0, 60) };"],
  'relais-pas-su-oui': ['api/_lib/ebay-a-expedier.js', "  if (!codes.length) return { relais: null, service: null };", "  if (!codes.length) return { relais: true, service: null };"],
  'impayes-delai-libre': ['src/ebay/gerer/regles.js', "  if (!IMPAYES_DELAIS.includes(d) || typeof v.remettre !== 'boolean') return null;", "  if (typeof v.remettre !== 'boolean') return null;"],
};

// ── Les formes officielles (developer.ebay.com), forgées ────────────────────────────────────────────────────────────
const T0 = Date.parse('2026-12-24T10:00:00Z');
const XML = (appel, corps, ack = 'Success') => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>2026-12-24T10:00:00.000Z</Timestamp><Ack>${ack}</Ack><Version>1149</Version>${corps}</${appel}Response>`;
const getItemEnchere = ({ id = '120000000001', bids = 0, reserve = '45.00', depart = '1.00', fin = '2026-12-23T18:00:00.000Z', relist = '', statut = 'Completed', sku = 'VRM-12', devise = 'EUR' } = {}) => XML('GetItem',
  `<Item><ItemID>${id}</ItemID><Title>Article de test</Title><ListingType>Chinese</ListingType><Quantity>1</Quantity><SKU>${sku}</SKU>`
  + `<StartPrice currencyID="${devise}">${depart}</StartPrice>${reserve ? `<ReservePrice currencyID="${devise}">${reserve}</ReservePrice>` : ''}<SellingStatus><CurrentPrice currencyID="${devise}">${depart}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>${statut}</ListingStatus><BidCount>${bids}</BidCount></SellingStatus>`
  + `<ListingDetails><EndTime>${fin}</EndTime>${relist ? `<RelistedItemID>${relist}</RelistedItemID>` : ''}</ListingDetails>`
  + `<PictureDetails><PictureURL>https://i.ebayimg.com/images/g/x/s-l1600.jpg</PictureURL></PictureDetails><PrimaryCategory><CategoryID>15709</CategoryID></PrimaryCategory><ConditionID>3000</ConditionID>`
  + `<Description>Description</Description><SellerProfiles><SellerShippingProfile><ShippingProfileID>11</ShippingProfileID></SellerShippingProfile><SellerReturnProfile><ReturnProfileID>12</ReturnProfileID></SellerReturnProfile><SellerPaymentProfile><PaymentProfileID>13</PaymentProfileID></SellerPaymentProfile></SellerProfiles></Item>`);
const unsold = (items) => XML('GetMyeBaySelling', `<UnsoldList><ItemArray>${items.map((i) => `<Item><ItemID>${i.id}</ItemID><ListingType>${i.type || 'Chinese'}</ListingType><SKU>${i.sku || 'VRM-12'}</SKU><SellingStatus><BidCount>${i.bids == null ? 0 : i.bids}</BidCount></SellingStatus><StartTime>2026-12-16T18:00:00.000Z</StartTime></Item>`).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages><TotalNumberOfEntries>${items.length}</TotalNumberOfEntries></PaginationResult></UnsoldList>`);
const addOk = (id) => XML('AddFixedPriceItem', `<ItemID>${id}</ItemID><StartTime>2026-12-24T10:00:01.000Z</StartTime><Fees/>`);
const annulation = (id, orderId, { etat = 'CANCEL_REQUESTED', par = 'BUYER' } = {}) => ({ cancelId: id, legacyOrderId: orderId, buyerLoginName: 'acheteur', requestorType: par, cancelState: etat, cancelStatus: 'CANCEL_REQUESTED', cancelReason: 'BUYER_CANCEL_ORDER', cancelRequestDate: { value: '2026-12-24T08:00:00.000Z' }, requestRefundAmount: { value: '45.00', currency: 'EUR' } });
const commande = (orderId, statut = 'NOT_STARTED', hrefs = []) => ({ orderId, legacyOrderId: orderId, orderFulfillmentStatus: statut, fulfillmentHrefs: hrefs, orderPaymentStatus: 'PAID' });

async function juger() {
  const G = await imp('src/ebay/gerer/regles.js');
  const A = await imp('api/_lib/ebay-gerer.js');
  // (24 déc.) la notification « fait seul » (api/_lib/gestes-auto-textes.js) arrive avec le train ext 18 (ext-bravo-bilan) : absente, son
  // bloc N n'est PAS jugé (et le dit) ; tout le reste l'est.
  const TX = fs.existsSync(path.join(R, 'api/_lib/gestes-auto-textes.js')) ? await imp('api/_lib/gestes-auto-textes.js') : 'absent';
  const RV = await imp('api/_lib/ebay-reglages-vente.js');
  if (!dit(G && A && RV && typeof G.decisionAnnulationAuto === 'function' && typeof G.enchereVersPrixFixe === 'function', 'B0 les modules existent, avec les règles du lancement')) return;

  // ── R : les règles pures ──
  const on = { actif: true }, an = G.annulationsEbay ? null : null; void an;
  const a1 = { cancelId: '5000000001', orderId: '12-34567-89012', demandeur: 'BUYER', etat: 'CANCEL_REQUESTED' };
  const c1 = commande('12-34567-89012');
  dit(G.decisionAnnulationAuto(a1, c1, { actif: false }, { bordereaux: [] }).ok === false && G.REGLE_ANNULATION_DEFAUT.actif === false, 'R1 annulation : éteinte par défaut, et éteinte ⇒ rien');
  dit(G.decisionAnnulationAuto(a1, c1, on, { bordereaux: [] }).ok === true, 'R2 demande de l’acheteur, attendue, rien d’expédié, aucun bordereau ⇒ acceptée');
  dit(G.decisionAnnulationAuto({ ...a1, demandeur: 'SELLER' }, c1, on, { bordereaux: [] }).raison === 'pas-acheteur', 'R3 une annulation qui ne vient pas de l’acheteur ⇒ rien');
  dit(G.decisionAnnulationAuto(a1, commande('12-34567-89012', 'IN_PROGRESS'), on, { bordereaux: [] }).raison === 'deja-parti'
    && G.decisionAnnulationAuto(a1, commande('12-34567-89012', 'NOT_STARTED', ['https://api.ebay.com/sell/fulfillment/v1/order/x/shipping_fulfillment/1']), on, { bordereaux: [] }).raison === 'deja-parti', 'R4 commande en cours d’envoi, ou un envoi déclaré ⇒ jamais acceptée');
  dit(G.decisionAnnulationAuto(a1, c1, on, { bordereaux: ['12-34567-89012'] }).raison === 'bordereau', 'R5 un bordereau connu de VRM pour cette commande ⇒ rien (il a peut-être emballé)');
  dit(G.decisionAnnulationAuto(a1, null, on, { bordereaux: [] }).raison === 'commande-pas-lue' && G.decisionAnnulationAuto(a1, c1, on, { bordereaux: null }).raison === 'bordereaux-pas-lus', 'R6 « pas su » (commande ou bordereaux pas lus) ⇒ rien');
  dit(G.decisionAnnulationAuto({ ...a1, etat: 'CANCEL_CLOSED_WITH_REFUND' }, c1, on, { bordereaux: [] }).raison === 'pas-attendue' && G.decisionAnnulationAuto(a1, commande('99-99999-99999'), on, { bordereaux: [] }).raison === 'commande-autre', 'R7 une demande close, ou une autre commande ⇒ rien');
  const e0 = { itemId: '120000000001', type: 'Chinese', statut: 'Completed', encheres: 0, relisteId: null, fin: '2026-12-23T18:00:00.000Z', devise: 'EUR', reserveC: 4500, departC: 100 };
  const opt = (plancherC) => ({ plancherC, devise: 'EUR', maintenant: T0 });
  dit(G.REGLE_ENCHERE_FIXE_DEFAUT.actif === false && G.enchereVersPrixFixe(e0, {}, opt(4000)).raison === 'eteint', 'R8 enchère ⇒ prix fixe : éteinte par défaut');
  const ok1 = G.enchereVersPrixFixe(e0, { actif: true, prix: 'reserve' }, opt(4000));
  dit(ok1.ok && ok1.prixC === 4500, 'R9 prix de réserve (le sien) au-dessus du plancher ⇒ 45,00', ok1);
  dit(G.enchereVersPrixFixe(e0, { actif: true, prix: 'reserve' }, opt(5000)).raison === 'sous-plancher', 'R10 jamais sous le plancher (prix mini, sinon SA règle générale — sans-achat-10, 23 déc. : le prix d’achat ne sert jamais de plancher)');
  dit(G.enchereVersPrixFixe(e0, { actif: true, prix: 'reserve' }, opt(undefined)).raison === 'plancher-pas-su', 'R11 plancher PAS SU ⇒ rien');
  dit(G.enchereVersPrixFixe(e0, { actif: true, prix: 'depart' }, opt(null)).raison === 'sans-plancher' && G.enchereVersPrixFixe(e0, { actif: true, prix: 'reserve' }, opt(null)).ok === true, 'R12 sans plancher connu : seulement SA réserve, jamais le prix de départ');
  dit(G.enchereVersPrixFixe({ ...e0, departC: 100 }, { actif: true, prix: 'depart' }, opt(4000)).raison === 'sous-plancher', 'R13 un départ à 1 € ne repart jamais à 1 €');
  dit(G.enchereVersPrixFixe({ ...e0, encheres: 2 }, { actif: true }, opt(4000)).raison === 'a-des-encheres' && G.enchereVersPrixFixe({ ...e0, encheres: null }, { actif: true }, opt(4000)).raison === 'encheres-pas-lues', 'R14 une enchère qui a reçu des offres (ou pas lue) ⇒ rien');
  dit(G.enchereVersPrixFixe({ ...e0, relisteId: '120000000009' }, { actif: true }, opt(4000)).raison === 'deja-remise' && G.enchereVersPrixFixe({ ...e0, statut: 'Active' }, { actif: true }, opt(4000)).raison === 'pas-finie', 'R15 déjà remise en vente, ou pas finie ⇒ rien');
  dit(G.enchereVersPrixFixe({ ...e0, fin: '2026-12-10T18:00:00.000Z' }, { actif: true }, opt(4000)).raison === 'trop-ancienne' && G.enchereVersPrixFixe({ ...e0, devise: 'GBP' }, { actif: true }, opt(4000)).raison === 'devise', 'R16 finie depuis plus de 7 jours, ou autre devise ⇒ rien');
  dit(G.enchereVersPrixFixe({ ...e0, reserveC: null }, { actif: true, prix: 'reserve' }, opt(4000)).raison === 'sans-reserve' && G.enchereVersPrixFixe({ ...e0, type: 'FixedPriceItem' }, { actif: true }, opt(4000)).raison === 'pas-enchere', 'R17 sans réserve, ou pas une enchère ⇒ rien (aucun prix inventé)');
  dit(G.impayesAutoVoulu({ actif: true, delai: 5, remettre: true }) === null && G.impayesAutoVoulu({ actif: true, delai: 7, remettre: true }).delai === 7 && G.impayesAutoVoulu({ actif: false }).actif === false && G.IMPAYES_DELAIS.every((d) => d >= 4 && d <= 30), 'R18 impayés : seulement des délais de la plage documentée (4 à 30 j)');

  // ── G : la route (doublures) ──
  const lignes = {}, journal = [];
  let fx = { getItem: getItemEnchere(), add: addOk('120000000099'), addKo: false };
  let plancherRoute = { c: 4000 }, noteKo = false;
  const g = A.creerGererEbay({
    jeton: async () => ({ ok: true, token: 'jeton-test' }),
    trading: async (t, appel, inner) => { journal.push({ k: 'trading', appel, inner }); return { status: 200, ok: !(appel === 'AddFixedPriceItem' && fx.addKo), ack: 'Success', xml: appel === 'GetItem' ? fx.getItem : appel === 'AddFixedPriceItem' ? fx.add : XML(appel, ''), erreurs: [] }; },
    fetcher: async () => ({ status: 200, ok: true, text: async () => '{}', headers: { get: () => null } }),
    apiOrigin: 'https://api.ebay.com', marche: () => ({ marketplace: 'EBAY_FR', devise: 'EUR', siteId: '71', pays: 'FR', langue: 'fr-FR' }),
    lireDonnee: async (id) => (id in lignes ? lignes[id] : null),
    modifierDonnee: async (id, o, f) => { journal.push({ k: 'note', id }); if (noteKo && id.startsWith('ebay_gerer_fixe')) return false; const v = f(id in lignes ? lignes[id] : null); if (v === undefined) return false; lignes[id] = v; return true; },
    ligneDe: (b) => b, plancherDeListing: async () => plancherRoute, plancherDeSku: async () => plancherRoute,
    transporteurs: async () => ({ body: { ok: true, carriers: [] } }), expedier: async () => ({ body: { ok: true } }), lireEtiquettes: async () => [], listerCopies: async () => [],
    maintenant: () => T0,
  });
  const ctx = { owner: 'proprietaire-test', compte: { principal: true } };
  const adds = () => journal.filter((x) => x.k === 'trading' && x.appel === 'AddFixedPriceItem');
  let r = await g.actions.gererencherefixe({ itemId: '120000000001', prix: 'reserve' }, ctx);
  dit(r.status === 400 && r.body.reason === 'confirmation' && adds().length === 0, 'G1 sans `confirme: true` : 400, rien envoyé', r.body);
  r = await g.actions.gererencherefixe({ itemId: '120000000001', prix: 'reserve', confirme: true }, ctx);
  const add = adds()[0];
  dit(r.status === 200 && r.body.prixC === 4500 && add && /<StartPrice currencyID="EUR">45\.00<\/StartPrice>/.test(add.inner) && /<ListingType>FixedPriceItem<\/ListingType>/.test(add.inner) && /<ListingDuration>GTC<\/ListingDuration>/.test(add.inner) && /<SKU>VRM-12<\/SKU>/.test(add.inner) && /<Quantity>1<\/Quantity>/.test(add.inner), 'G2 l’enchère repart à prix fixe : 45,00 € (SA réserve), GTC, même SKU (même N°), quantité 1', add && add.inner.slice(0, 600));
  dit(add && !/ShippingDetails|FreeShipping|ShippingService|ShippingServiceCost/.test(add.inner) && /<ShippingProfileID>11<\/ShippingProfileID>/.test(add.inner), 'G3 §2.8 : aucun champ de livraison — SA politique d’expédition (l’acheteur paie le port)');
  const iNote = journal.findIndex((x) => x.k === 'note' && x.id === 'ebay_gerer_fixe'), iAdd = journal.indexOf(add);
  dit(iNote >= 0 && iNote < iAdd && lignes.ebay_gerer_fixe.items['120000000001'].etat === 'fait' && lignes.ebay_gerer_fixe.items['120000000001'].nouvelle === '120000000099', 'G4 noté « en cours » AVANT l’envoi, « fait » après (nouvelle annonce relue)');
  const u1 = (/<UUID>([0-9A-F]{32})<\/UUID>/.exec(add.inner) || [])[1];
  r = await g.actions.gererencherefixe({ itemId: '120000000001', prix: 'reserve', confirme: true }, ctx);
  dit(r.status === 200 && r.body.deja === true && adds().length === 1 && /^[0-9A-F]{32}$/.test(u1 || ''), 'G5 une enchère ne repart qu’UNE fois (note relue ; UUID stable en cas de rejeu)', r.body);
  delete lignes.ebay_gerer_fixe; journal.length = 0; plancherRoute = { c: 6000 };
  r = await g.actions.gererencherefixe({ itemId: '120000000001', prix: 'reserve', confirme: true, auto: true, plancherC: 100 }, ctx);
  dit(r.status === 409 && r.body.reason === 'sous-plancher' && adds().length === 0, 'G6 un plancher envoyé par le navigateur est IGNORÉ : le sien (60 €) refuse 45 €, rien envoyé', r.body);
  plancherRoute = undefined; journal.length = 0;
  r = await g.actions.gererencherefixe({ itemId: '120000000001', prix: 'reserve', confirme: true }, ctx);
  dit(r.status === 409 && r.body.reason === 'plancher-pas-su' && adds().length === 0, 'G7 plancher pas su ⇒ rien envoyé', r.body);
  plancherRoute = { c: 4000 }; noteKo = true; journal.length = 0;
  r = await g.actions.gererencherefixe({ itemId: '120000000001', prix: 'reserve', confirme: true }, ctx);
  dit(r.status === 503 && adds().length === 0, 'G8 la note « en cours » ratée ⇒ rien n’est envoyé à eBay', r.body);
  noteKo = false;
  r = await g.actions.gererregler({ reglages: { annulation: { actif: true } } }, ctx);
  dit(r.status === 400 && r.body.reason === 'confirmation' && !(lignes[A.LIGNE_GERER] && lignes[A.LIGNE_GERER].actif), 'G9 allumer l’annulation automatique sans SA confirmation ⇒ refusé, rien allumé', r.body);
  r = await g.actions.gererregler({ reglages: { annulation: { actif: true } }, confirme: true }, ctx);
  dit(r.status === 200 && lignes[A.LIGNE_GERER].actif === true && r.body.reglages.annulation.actif === true && r.body.reglages.enchereFixe.actif === false, 'G10 confirmée ⇒ allumée, la ligne `ebay_gerer` est `actif` (le passage la visitera) ; l’autre reste éteinte');
  r = await g.actions.gererregler({ reglages: { annulation: { actif: false } } }, ctx);
  dit(r.status === 200 && lignes[A.LIGNE_GERER].actif === false, 'G11 éteindre : sans question');

  // ── P : le passage horaire ──
  const appr = [], adds2 = [], notifs = [], lus = { cancel: 0 };
  const lignesP = { [A.LIGNE_GERER]: { actif: true, comptes: { principal: { suivi: false, encheres: false, retour: { actif: false }, annulation: { actif: true }, enchereFixe: { actif: true, prix: 'reserve' } } } } };
  const ordres = { '12-34567-89012': commande('12-34567-89012'), '12-34567-89013': commande('12-34567-89013', 'IN_PROGRESS'), '12-34567-89014': commande('12-34567-89014') };
  const annuls = [annulation('5000000001', '12-34567-89012'), annulation('5000000002', '12-34567-89013'), annulation('5000000003', '12-34567-89014', { par: 'SELLER' })];
  const fetchP = async (url, o) => {
    const rep = (j, s = 200) => ({ status: s, ok: s < 300, text: async () => (j == null ? '' : JSON.stringify(j)), headers: { get: () => null } });
    if (/ws\/api\.dll/.test(url)) { const appel = o.headers['X-EBAY-API-CALL-NAME']; const body = String(o.body || '');
      if (appel === 'GetMyeBaySelling') return { status: 200, ok: true, text: async () => unsold([{ id: '120000000001' }, { id: '120000000002', bids: 3 }, { id: '120000000003', type: 'FixedPriceItem' }]) };
      if (appel === 'GetItem') return { status: 200, ok: true, text: async () => getItemEnchere() };
      if (appel === 'AddFixedPriceItem') { adds2.push(body); return { status: 200, ok: true, text: async () => addOk('120000000099') }; }
      return { status: 200, ok: true, text: async () => XML(appel, '') }; }
    if (/cancellation\/search/.test(url)) { lus.cancel++; return rep({ cancellations: annuls, total: annuls.length }); }
    let m = /cancellation\/(\d+)\/approve$/.exec(url); if (m) { appr.push(m[1]); return rep(null, 200); }
    m = /cancellation\/(\d+)$/.exec(url); if (m) return rep({ cancelDetail: annuls.find((x) => x.cancelId === m[1]) });
    m = /sell\/fulfillment\/v1\/order\/([^/?]+)$/.exec(url); if (m) { const k = decodeURIComponent(m[1]); return ordres[k] ? rep(ordres[k]) : rep({ errors: [{}] }, 404); }
    return rep({});
  };
  const dP = { lire: async () => [{ owner: 'proprietaire-test' }], lireDonnee: async (id) => (id in lignesP ? lignesP[id] : null),
    modifierDonnee: async (id, o, f) => { const v = f(id in lignesP ? lignesP[id] : null); if (v === undefined) return false; lignesP[id] = v; return true; },
    accessToken: async () => ({ ok: true, token: 'jeton-test' }), lireComptes: async () => ({ comptes: [] }), comptesActifs: () => [{ principal: true, suffixe: '', site: 'FR' }],
    lireProjection: async () => [{ orderId: '12-99999-99999', suivi: '', transporteur: '' }], fetcher: fetchP, pousser: async () => {}, horloge: () => T0, budgetMs: 60000,
    lireReglageVendeur: async (k) => (k === 'vrm_planchers_ebay' ? JSON.stringify({ v: 1, at: T0 - 3600000, parNum: { '12': [4000, null] } }) : k === 'vrm_numerotation' ? JSON.stringify({}) : null),
    notifierGestes: async (o, j) => { notifs.push(j); return { envoye: true, n: j.length }; } };
  let b = await A.passageGererEbay(dP);
  dit(b.fait && b.annulations === 1 && appr.length === 1 && appr[0] === '5000000001', 'P1 une annulation acceptée : celle de l’acheteur, rien d’expédié — jamais l’expédiée ni celle du vendeur', { b, appr });
  dit(b.encheresFixe === 1 && adds2.length === 1 && /<StartPrice currencyID="EUR">45\.00<\/StartPrice>/.test(adds2[0]), 'P2 l’enchère finie sans offre repart à prix fixe (45 €, plancher 40 €) ; celle qui a eu des enchères, non', { b, n: adds2.length });
  dit(notifs.length === 1 && notifs[0].some((e) => e.moteur === 'annulation' && e.etat === 'fait') && notifs[0].some((e) => e.moteur === 'enchereFixe' && e.apresC === 4500 && e.num === '12'), 'P3 « fait seul » : UNE notification par passage, transmise au registre (moteurs annulation et enchereFixe)', notifs);
  const jn = lignesP.ebay_agent_journal && lignesP.ebay_agent_journal.items;
  dit(Array.isArray(jn) && jn.some((x) => x.action === 'auto-annulation') && jn.some((x) => x.action === 'auto-enchereFixe'), 'P4 le journal « Ce qu’ils ont fait » garde chaque geste fait seul');
  annuls[0].cancelState = 'CANCEL_CLOSED_WITH_REFUND';
  b = await A.passageGererEbay(dP);
  dit(appr.length === 1 && adds2.length === 1, 'P5 au passage suivant : rien n’est refait (annulation close, enchère déjà remise)', { appr, adds: adds2.length });
  annuls[0].cancelState = 'CANCEL_REQUESTED'; delete lignesP.ebay_gerer_fixe;
  dP.lireProjection = async () => null; appr.length = 0; adds2.length = 0;
  b = await A.passageGererEbay(dP);
  dit(appr.length === 0, 'P6 bordereaux pas lus ⇒ aucune annulation acceptée (« pas su »)', appr);
  dP.lireProjection = async () => []; dP.lireReglageVendeur = async () => null; delete lignesP.ebay_gerer_fixe; adds2.length = 0;
  b = await A.passageGererEbay(dP);
  dit(adds2.length === 0, 'P7 planchers pas publiés ⇒ aucune enchère remise (« pas su »)', adds2.length);
  lignesP[A.LIGNE_GERER] = { actif: false, comptes: { principal: { suivi: false, encheres: false, annulation: { actif: true } } } };
  const ap0 = lus.cancel;
  dP.lire = async (q) => (/data->>actif=eq\.true/.test(q) ? (lignesP[A.LIGNE_GERER].actif ? [{ owner: 'proprietaire-test' }] : []) : []);
  b = await A.passageGererEbay(dP);
  dit(lus.cancel === ap0 && b.vendeurs === 0, 'P8 toutes éteintes ⇒ le vendeur n’est pas visité (rien lu chez eBay)');
  dit(A.actifDe({ principal: { enchereFixe: { actif: true } } }) === true && A.actifDe({ principal: { annulation: { actif: false } } }) === false, 'P9 `actif` suit chaque règle allumée');

  // ── N : la notification « fait seul » ──
  const jN = [{ moteur: 'annulation', etat: 'fait', at: T0, compte: 'principal' }, { moteur: 'enchereFixe', etat: 'fait', at: T0 + 1, itemId: '1', apresC: 4500, devise: 'EUR', num: '12' }, { moteur: 'retour', etat: 'fait', at: T0 + 2, itemId: '2' }, { moteur: 'relance', etat: 'fait', at: T0 + 3, itemId: '3', apresC: 3000, devise: 'EUR' }, { moteur: 'annulation', etat: 'refuse', at: T0 + 4 }];
  if (TX === 'absent') { console.log('⏸  N (notification « fait seul ») : api/_lib/gestes-auto-textes.js arrive avec le train ext 18 — NON jugé ici'); } else {
  const neufs = TX.gestesEbayNeufs({ journal: jN, dits: {}, maintenant: T0 + 10 });
  dit(neufs.length === 4, 'N1 seuls les gestes « fait » comptent (un refus n’est pas dit fait)', neufs.length);
  const dejaDits = Object.fromEntries(neufs.map((x) => [x.k, T0]));
  dit(TX.gestesEbayNeufs({ journal: jN, dits: dejaDits, maintenant: T0 + 10 }).length === 0, 'N2 chaque geste n’est dit qu’une fois (registre vrm_auto_dit)');
  const textes = ['fr', 'en', 'es', 'it', 'de'].map((l) => [TX.redigerGestesAuto({ gestes: neufs.map(TX.donneeEbay) }, l), TX.redigerGestesAuto({ gestes: [TX.donneeEbay(jN[1])] }, l), TX.redigerGestesAuto({ gestes: [TX.donneeEbay(jN[0])] }, l)]);
  dit(textes.every((t) => t.every((x) => x && x.title && x.body)) && /45/.test(textes[0][1].title) && /N° 12/.test(textes[0][1].body) && /annulation/i.test(textes[0][2].title), 'N3 cinq langues : un geste (prix, N°) et un lot', textes[0]);
  dit(textes.every((t) => t.every((x) => !/\bpaires?\b/i.test(x.title + ' ' + x.body))), 'N4 jamais « paire »');
  dit(TX.donneeEbay({ moteur: 'enchereFixe', etat: 'fait', apresC: 4500, devise: 'GBP' }).vers === undefined, 'N5 un prix dans une autre devise n’est jamais converti (absent du texte)');
  }

  // ── I : les impayés (réglage natif) ──
  const lu = RV.lireImpayesAuto(XML('GetUserPreferences', '<UnpaidItemAssistancePreferences><DelayBeforeOpeningDispute>7</DelayBeforeOpeningDispute><OptInStatus>true</OptInStatus><AutoRelist>true</AutoRelist></UnpaidItemAssistancePreferences>'));
  dit(lu && lu.actif === true && lu.delai === 7 && lu.remettre === true, 'I1 lu chez eBay : annulation auto, 7 jours, remise en vente par eBay', lu);
  dit(RV.lireImpayesAuto(XML('GetUserPreferences', '')) === null, 'I2 conteneur absent ⇒ « pas su » (null), jamais « éteint »');
  dit(RV.xmlImpayesAuto({ actif: true, delai: 7, remettre: false }) === '<UnpaidItemAssistancePreferences><OptInStatus>true</OptInStatus><DelayBeforeOpeningDispute>7</DelayBeforeOpeningDispute><AutoRelist>false</AutoRelist></UnpaidItemAssistancePreferences>', 'I3 ce qui part chez eBay : SES trois valeurs, rien d’autre');

  // ── B : le branchement ──
  const api = L('api/ebay.js') || '', ship = L('api/ship-reminders.js') || '';
  dit(/impayeslire: \(ctx\) => reglagesVente\.impayesLire\(b, ctx\)/.test(api) && /'impayesregler',/.test(api) && A.COMMERCIALES_GERER.includes('gererencherefixe') && A.CREENT_ANNONCE_GERER.includes('gererencherefixe'), 'B1 la route : impayés lus/posés (écriture journalisée), enchère ⇒ prix fixe confirmée et gardée comme une création d’annonce');
  // (24 déc., ebay-audits) Le registre « fait seul » (`notifierGestesEbay`) n'existe pas encore sur ce train : le cron ne lit
  // aucun nom absent (audit-portee-modules) ; il se branchera par `notifierGestes` avec la route du train ext 18.
  dit(/passageGererEbay\(\{[\s\S]{0,1200}lireReglageVendeur: lireReglageEbay,/.test(ship) && (/\bnotifierGestesEbay\b/.test(ship) ? /(?:function|const|let|import)[^\n]*\bnotifierGestesEbay\b/.test(ship) : true), 'B2 le cron horaire donne au passage le plancher ; le registre « fait seul » seulement par un nom déclaré (train ext 18)');
  const ecran = L('src/ebay/gerer/GererEbay.jsx') || '';
  dit(/data-ebg-reglage="?'?annulation/.test(ecran.replace(/'annulation'/g, '"annulation"')) || /'data-ebg-reglage': 'annulation'/.test(ecran), 'B3 l’écran Gérer → Réglages montre l’annulation automatique');
  dit(/'data-ebg-reglage': 'enchereFixe'/.test(ecran) && /'data-ebg-reglage': 'impayes'/.test(ecran), 'B4 … l’enchère à prix fixe et les impayés d’eBay');
  const fr = (await imp('src/i18n/langues/fr/ebayLancement.js') || {}).default || {};
  const autres = await Promise.all(['en', 'es', 'it', 'de'].map(async (l) => ((await imp(`src/i18n/langues/${l}/ebayLancement.js`)) || {}).default || {}));
  dit(Object.keys(fr).length >= 10 && autres.every((o) => Object.keys(fr).every((k) => k in o)), 'B5 cinq langues, les mêmes clés', Object.keys(fr).length);
  dit(Object.values(fr).every((v) => !/\bpaires?\b/i.test(String(v))), 'B6 aucun « paire » dans les textes');
  // ── X : le point relais (Fulfillment getOrder, shippingStep.shippingServiceCode) ──
  const EX = await imp('api/_lib/ebay-a-expedier.js');
  const ord = (code) => ({ orderId: '12-34567-89012', orderFulfillmentStatus: 'NOT_STARTED', orderPaymentStatus: 'PAID', cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ title: 'Article', sku: 'VRM-12', legacyItemId: '1' }], fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: code == null ? { shipTo: { contactAddress: { countryCode: 'FR' } } } : { shippingServiceCode: code, shipTo: { fullName: 'Nom Acheteur', contactAddress: { countryCode: 'FR', addressLine1: '1 rue X' } } } }] });
  const r1 = EX.relaisEbay(ord('FR_MondialRelay')), r2 = EX.relaisEbay(ord('FR_ColiposteColissimo')), r3 = EX.relaisEbay(ord(null));
  dit(r1.relais === true && r1.service === 'FR_MondialRelay' && r2.relais === false && r3.relais === null, 'X1 point relais : code de retrait ⇒ oui ; autre code ⇒ non ; aucun code ⇒ « pas su » (rien dit)', [r1, r2, r3]);
  const cx = EX.colisEbay([ord('FR_MondialRelay')], T0);
  dit(cx && cx.aPoster.length === 1 && cx.aPoster[0].relais.relais === true && !/Nom Acheteur|1 rue X/.test(JSON.stringify(cx.aPoster[0].relais)), 'X2 le colis à poster porte son point relais — le code du service seulement, jamais le nom ni l’adresse');
  // (1er janv. 2027) la ligne vit dans src/ebay/EnvoiHorsUE.jsx (`AvantDePosterEbay`), rendue par Ventes et la fiche ; Comptabilite l'importe.
  const compta = /AvantDePosterEbay/.test(L('src/ecrans/Comptabilite.jsx') || '') ? L('src/ebay/EnvoiHorsUE.jsx') || '' : '';
  dit(/data-colis-ebay-relais=\{rl\.service/.test(compta) && /const rl = x\.relais && x\.relais\.relais === true \? x\.relais : null;/.test(compta) && /\{rl \? <div data-colis-ebay-relais/.test(compta), 'X3 la ligne du colis eBay le dit (seulement quand c’est un relais LU)');
  dit(/data-ebg-lien': 'releves'/.test(ecran) && /data-ebg-lien': 'brouillons'/.test(ecran), 'X4 ce qu’eBay garde pour son site (relevés, brouillons) : la page exacte, d’un toucher');
}

async function main() {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    const choix = process.env.MUT ? process.env.MUT.split(',') : null;
    const liste = Object.entries(MUTATIONS).filter(([k]) => !choix || choix.includes(k));
    for (const [nom, [fichier, avant, apres]] of liste) {
      if (!fs.existsSync(path.join(R, fichier))) { console.log('⏸  mutation ' + nom + ' : ' + fichier + ' absent (train ext 18) — non jouée'); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebl-mut-'));
      fs.cpSync(path.join(R, 'api'), path.join(d, 'api'), { recursive: true });
      fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/\/src\/(ecrans|natif|assets)\//.test(s) || /\.js$/.test(s) });
      fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
      fs.copyFileSync(path.join(R, 'scripts', 'audit-ebay-lancement.cjs'), path.join(d, 'scripts', 'audit-ebay-lancement.cjs'));
      fs.copyFileSync(path.join(R, 'package.json'), path.join(d, 'package.json'));
      fs.symlinkSync(path.join(R, 'node_modules'), path.join(d, 'node_modules'));
      const p = path.join(d, fichier), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log('⚠️  mutation ' + nom + ' : motif absent'); rouges = -999; fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      let rouge = false;
      try { cp.execFileSync(process.execPath, [path.join(d, 'scripts/audit-ebay-lancement.cjs')], { env: { ...process.env, VRM_RACINE: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log((rouge ? '✅ mutation ' : '❌ mutation ') + nom + (rouge ? ' ⇒ rouge' : ' ⇒ reste VERTE (le contrôle ne la voit pas)'));
      if (rouge) rouges++;
      fs.rmSync(d, { recursive: true, force: true });
    }
    const n = liste.filter(([, [f]]) => fs.existsSync(path.join(R, f))).length;
    console.log(rouges === n ? `\n✅ ${n}/${n} mutations attrapées` : `\n❌ ${rouges}/${n} mutations attrapées`);
    process.exit(rouges === n ? 0 : 1);
  }
  await juger();
  console.log(ko ? `\n❌ audit-ebay-lancement : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-ebay-lancement : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
