// AUDIT : eBay · analyse (9 déc., lot ebay-analyse) — « Pourquoi ça ne vend pas », « Ton niveau vendeur »,
// « Annonce plus visible ». La VRAIE route `api/ebay.js` est EXÉCUTÉE (§4.10) contre un FAUX eBay qui
// garde l'état d'une annonce et applique ReviseItem comme eBay (l'ensemble des caractéristiques fournies
// remplace l'ancien). Réponses INVENTÉES, à la forme de la documentation officielle :
//   getTrafficReport, findSellerStandardsProfiles, getCustomerServiceMetric, get_default_category_tree_id,
//   getItemAspectsForCategory, GetItem, ReviseItem.
//   node scripts/audit-ebay-analyse.cjs            (le dépôt)
//   node scripts/audit-ebay-analyse.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-analyse.cjs --avant    (l'arbre de départ doit rougir)
// On exige :
//   E. `entonnoir` : métriques lues par CLÉ (ordre de l'en-tête mélangé), `applicable:false` ⇒ null (jamais 0),
//      30 jours jusqu'à hier sur le marché du compte, enrichi par n° d'annonce, absentes dites, droit manquant ⇒
//      reason 'scope', lecture seule ;
//   G. le geste utile (règle pure) : peu vue ⇒ caractéristiques (ou titre si rien ne manque), peu cliquée ⇒
//      photo de couverture, vue sans achat ⇒ « revois ton prix » SANS AUCUN MONTANT ; trop tôt, pas su ;
//   N. `niveauvendeur` : niveau actuel et prévu, critères avec valeur, seuil et période d'eBay, « pour monter »
//      calculé sur SES nombres (incidents de trop, ventes qui manquent) ; une partie ratée ne vide pas l'autre ;
//   A. `aspectsannonces` + `remplissage` : la catégorie relue, ce qui manque (obligatoire / conseillé), ce qui est
//      faux ; la fiche remplit le CERTAIN, propose le probable, ne convertit jamais une pointure en US ;
//   C. `completeraspects` : sans clic ⇒ rien ; un PRIX (ou quantité, livraison…) dans la demande ⇒ rien ; le XML
//      envoyé ne porte que l'ID et les caractéristiques ; jamais une caractéristique remplie écrasée ; valeur hors
//      de la liste d'eBay ou hors catégorie ⇒ rien ; les autres caractéristiques restent ; relu après ; journalisé ;
//   U. l'écran n'appelle `completeraspects` qu'après SA confirmation, et la série n'envoie que le certain.
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;
const AVANT_REF = 'b0342d6b3';

let ROWS = {}, ECRITS = [], APPELS = [], EB = {}, ITEMS = {};
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_listings: { items: Array.from({ length: 14 }, (_, i) => ({ itemId: String(110000000001 + i), title: 'Annonce ' + (i + 1), sku: 'VRM-' + (i + 1), photo: 'https://i.ebayimg.com/p' + i + '.jpg', depuis: new Date(MAINTENANT - (i === 3 ? 2 : 40) * JOUR).toISOString() })) },
  };
  ITEMS = {};
  for (let i = 0; i < 14; i++) ITEMS[String(110000000001 + i)] = { titre: 'Annonce ' + (i + 1), specs: { Marque: ['Nike'] }, cat: '15709', statut: 'Active' };
  ITEMS['110000000002'].specs = { Marque: ['Nike'], Pointure: ['42'], Couleur: ['blanc cassé'] };
  ECRITS = []; APPELS = [];
  EB = { applique: true, trafic: 200, profil: 200, service: 200 };
};
// ── Les réponses à la forme de la documentation.
const TRAFIC = () => ({
  dimensionMetadata: [{ metadataHeader: { key: 'LISTING_ID' }, metadataRecords: [{ value: { value: '110000000001' }, metadataValues: [{ value: 'Nike Air Max 90' }] }] }],
  // L'ordre de l'en-tête N'EST PAS celui de METRIQUES_ENTONNOIR : lu par clé.
  header: { dimensionKeys: [{ key: 'LISTING_ID', dataType: 'STRING' }], metrics: [{ key: 'TRANSACTION', dataType: 'INTEGER' }, { key: 'LISTING_VIEWS_TOTAL', dataType: 'INTEGER' }, { key: 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE', dataType: 'INTEGER' }, { key: 'LISTING_IMPRESSION_TOTAL', dataType: 'INTEGER' }, { key: 'LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE', dataType: 'INTEGER' }] },
  records: [
    { dimensionValues: [{ value: '110000000001', applicable: true }], metricValues: [{ value: 0, applicable: true }, { value: 4, applicable: true }, { value: 30, applicable: true }, { value: 40, applicable: true }, { value: 2, applicable: true }] },
    { dimensionValues: [{ value: '110000000002', applicable: true }], metricValues: [{ value: 0, applicable: true }, { value: 12, applicable: true }, { value: 1500, applicable: true }, { value: 1800, applicable: true }, { value: 6, applicable: true }] },
    { dimensionValues: [{ value: '110000000003', applicable: true }], metricValues: [{ value: 0, applicable: true }, { value: 60, applicable: true }, { value: 900, applicable: true }, { value: 1200, applicable: true }, { value: 45, applicable: false }] },
  ],
  startDate: new Date(MAINTENANT - 30 * JOUR).toISOString(), endDate: new Date(MAINTENANT - JOUR).toISOString(), lastUpdatedDate: new Date(MAINTENANT - JOUR / 2).toISOString(),
});
const PROFIL = () => ({ standardsProfiles: [
  { program: 'PROGRAM_EU', standardsLevel: 'ABOVE_STANDARD', defaultProgram: true, evaluationReason: 'Seller level generated by standards monthly evaluation cycle', cycle: { cycleType: 'CURRENT', evaluationDate: '2026-11-20T07:00:00.000Z', evaluationMonth: '2026-11' },
    metrics: [
      { metricKey: 'DEFECTIVE_TRANSACTION_RATE', name: 'Transaction defect rate', type: 'RATE', level: 'ABOVE_STANDARD', value: { value: 0.012, numerator: 3, denominator: 250 }, thresholdUpperBound: { value: 0.005 }, lookbackStartDate: '2025-11-01T00:00:00.000Z', lookbackEndDate: '2026-10-31T23:59:59.000Z' },
      { metricKey: 'MIN_TXN_COUNT', name: 'Transactions', type: 'COUNT', level: 'ABOVE_STANDARD', value: { value: 60 }, thresholdLowerBound: { value: 100 }, lookbackStartDate: '2025-11-01T00:00:00.000Z', lookbackEndDate: '2026-10-31T23:59:59.000Z' },
      { metricKey: 'SHIPPING_MISS_RATE', name: 'Late shipment rate', type: 'RATE', level: 'TOP_RATED', value: { value: 0.01, numerator: 2, denominator: 200 }, thresholdUpperBound: { value: 0.03 }, lookbackStartDate: '2026-08-01T00:00:00.000Z', lookbackEndDate: '2026-10-31T23:59:59.000Z' },
    ] },
  { program: 'PROGRAM_EU', standardsLevel: 'TOP_RATED', defaultProgram: true, cycle: { cycleType: 'PROJECTED', evaluationDate: '2026-12-20T07:00:00.000Z', evaluationMonth: '2026-12' }, metrics: [] },
] });
const SERVICE = (note) => ({ dimensionMetrics: [{ dimension: { dimensionKey: 'LISTING_CATEGORY', name: 'Baskets', value: '15709' }, metrics: [{ metricKey: 'RATE_INR_DISTRIBUTION', value: 0.02, benchmark: { rating: note, metadata: { averageValue: 0.01 } } }] }], evaluationCycle: { evaluationType: 'CURRENT', startDate: '2025-10-01T00:00:00.000Z', endDate: '2026-09-30T00:00:00.000Z', evaluationDate: '2026-11-20T00:00:00.000Z' }, marketplaceId: 'EBAY_FR' });
const ASPECTS = { categoryTreeId: '71', aspects: [
  { localizedAspectName: 'Marque', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: true, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE' } },
  { localizedAspectName: 'Pointure', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'SELECTION_ONLY', aspectRequired: true, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE' }, aspectValues: ['40', '41', '42', '42,5', '43', '44'].map((v) => ({ localizedValue: v })) },
  { localizedAspectName: 'Couleur', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'SELECTION_ONLY', aspectRequired: false, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'MULTI' }, aspectValues: ['Blanc', 'Noir', 'Gris'].map((v) => ({ localizedValue: v })) },
  { localizedAspectName: 'Code de style', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: false, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE', aspectMaxLength: 30 } },
  { localizedAspectName: 'US Shoe Size', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: false, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE' } },
  { localizedAspectName: 'Matière', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: false, aspectUsage: 'OPTIONAL', itemToAspectCardinality: 'MULTI' } },
] };
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const itemXml = (id) => { const it = ITEMS[id]; return `<Item><ItemID>${id}</ItemID><Title>${esc(it.titre)}</Title><ListingType>FixedPriceItem</ListingType><PrimaryCategory><CategoryID>${it.cat}</CategoryID></PrimaryCategory><ConditionID>3000</ConditionID><SellingStatus><CurrentPrice currencyID="EUR">99.00</CurrentPrice><ListingStatus>${it.statut}</ListingStatus></SellingStatus><PictureDetails><PictureURL>https://i.ebayimg.com/x.jpg</PictureURL></PictureDetails><ItemSpecifics>${Object.entries(it.specs).map(([n, vs]) => `<NameValueList><Name>${esc(n)}</Name>${vs.map((v) => `<Value>${esc(v)}</Value>`).join('')}</NameValueList>`).join('')}</ItemSpecifics></Item>`; };
global.fetch = async (url, opts = {}) => {
  const u = String(url), ud = decodeURIComponent(u), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: /client_credentials/.test(String(opts.body)) ? 'APP' : 'AT', expires_in: 7200 });
  // (21 déc., offres finales) le CRM lit l'offre : vrm_acces rend un OBJET (la forme réelle) ; paiements pas exigés ⇒ plan libre.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      ECRITS.push({ id: lid, data: ligne && ligne.data }); if (lid && ligne && ligne.data) ROWS[lid] = ligne.data;
      return opts.method === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
    if (!id || !(id in ROWS)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of decodeURIComponent(sel).split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = ROWS[id][m[2]] == null ? null : String(ROWS[id][m[2]]); } return json([o]); }
    return json([{ data: ROWS[id] }]);
  }
  if (u.includes('/ws/api.dll')) {
    const nom = h['X-EBAY-API-CALL-NAME'] || '', corps = String(opts.body || '');
    APPELS.push({ hote: 'trading', nom, corps });
    const id = (/<ItemID>(\d+)<\/ItemID>/.exec(corps) || [])[1];
    if (nom === 'GetItem') return ITEMS[id] ? xml(`<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${itemXml(id)}</GetItemResponse>`) : xml('<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><ShortMessage>x</ShortMessage><LongMessage>Item not found</LongMessage><ErrorCode>17</ErrorCode><SeverityCode>Error</SeverityCode></Errors></GetItemResponse>');
    if (nom === 'ReviseItem') {
      const it = ITEMS[id];
      if (it && EB.applique) {
        const sp = /<ItemSpecifics>([\s\S]*?)<\/ItemSpecifics>/.exec(corps);
        if (sp) { const specs = {}; for (const m of sp[1].matchAll(/<NameValueList><Name>([\s\S]*?)<\/Name>([\s\S]*?)<\/NameValueList>/g)) specs[dexml(m[1])] = [...m[2].matchAll(/<Value>([\s\S]*?)<\/Value>/g)].map((x) => dexml(x[1])); it.specs = specs; }
      }
      return xml(`<ReviseItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>${id}</ItemID></ReviseItemResponse>`);
    }
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    APPELS.push({ hote: new URL(u).host, chemin: new URL(u).pathname, requete: ud.split('?')[1] || '', methode: opts.method || 'GET', marche: h['X-EBAY-C-MARKETPLACE-ID'] });
    if (u.includes('/sell/analytics/v1/traffic_report')) return EB.trafic === 200 ? json(TRAFIC()) : json({ errors: [{ errorId: 1100, message: 'Access denied' }] }, EB.trafic);
    if (u.includes('/sell/analytics/v1/seller_standards_profile')) return EB.profil === 200 ? json(PROFIL()) : EB.profil === 204 ? new Response(null, { status: 204 }) : json({}, EB.profil);
    if (u.includes('/sell/analytics/v1/customer_service_metric/')) return EB.service === 200 ? json(SERVICE(u.includes('ITEM_NOT_RECEIVED') ? 'HIGH' : 'LOW')) : json({}, EB.service);
    if (u.includes('/commerce/taxonomy/v1/get_default_category_tree_id')) return json({ categoryTreeId: '71', categoryTreeVersion: '130' });
    if (u.includes('/get_item_aspects_for_category')) return json(ASPECTS);
    return json({}, 404);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function charger(racine) {
  const mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random());
  return (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
}
const revisions = () => APPELS.filter((a) => a.nom === 'ReviseItem');
// Le code d'un fichier, commentaires retirés (§6.4 : juger la règle, pas un commentaire).
const code = (f) => fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  let route, R;
  try { route = await charger(racine); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  try { R = await import(pathToFileURL(path.join(racine, 'src', 'ebay', 'analyse.js')).href + '?t=' + Math.random()); } catch (e) { dit(false, 'src/ebay/analyse.js se charge', e.message); R = null; }
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };

  await essai('E', async () => {
    remettre();
    const r = await route({ action: 'entonnoir' });
    const b = r.corps || {}; const l = b.annonces || [];
    const a1 = l.find((x) => x.itemId === '110000000001') || {}, a3 = l.find((x) => x.itemId === '110000000003') || {};
    dit(b.ok === true && a1.affichages === 40 && a1.affichagesRecherche === 30 && a1.clicsRecherche === 2 && a1.vues === 4 && a1.ventes === 0, 'E1. métriques lues par CLÉ (en-tête dans un autre ordre)', JSON.stringify(a1));
    dit(a3.clicsRecherche === null && a3.affichages === 1200, 'E2. `applicable:false` ⇒ null (pas su), jamais 0', JSON.stringify(a3));
    dit(a1.photo === 'https://i.ebayimg.com/p0.jpg' && a1.sku === 'VRM-1' && a1.titre === 'Nike Air Max 90' && a1.enLigne === true, 'E3. enrichi par n° d’annonce (photo, SKU), le titre d’eBay gardé', JSON.stringify(a1));
    dit(Array.isArray(b.absentes) && b.absentes.length === 11 && !b.absentes.includes('110000000001'), 'E4. les annonces en ligne absentes du rapport sont DITES (11), pas « 0 »', JSON.stringify(b.absentes));
    const ap = APPELS.find((x) => /traffic_report/.test(x.chemin || '')) || {};
    const fin = new Date(MAINTENANT - JOUR).toISOString().slice(0, 10).replace(/-/g, ''), debut = new Date(MAINTENANT - 30 * JOUR).toISOString().slice(0, 10).replace(/-/g, '');
    dit(/dimension=LISTING/.test(ap.requete) && ap.requete.includes(`marketplace_ids:{EBAY_FR},date_range:[${debut}..${fin}]`) && ['LISTING_IMPRESSION_TOTAL', 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE', 'LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE', 'LISTING_VIEWS_TOTAL', 'TRANSACTION'].every((k) => ap.requete.includes(k)) && ap.marche === 'EBAY_FR', 'E5. 30 jours jusqu’à hier, marché du compte, les 5 métriques', ap.requete);
    dit(revisions().length === 0, 'E6. lecture seule : aucun ReviseItem');
    EB.trafic = 403;
    const r2 = await route({ action: 'entonnoir' });
    dit(r2.corps && r2.corps.ok === false && r2.corps.reason === 'scope' && !r2.corps.annonces, 'E7. jeton sans `sell.analytics.readonly` (403) ⇒ reason « scope » (« Reconnecte eBay »), jamais une liste vide', JSON.stringify(r2.corps));
  });

  if (R) await essai('G', async () => {
    const T = MAINTENANT;
    const vieux = new Date(T - 40 * JOUR).toISOString();
    const g1 = R.gesteUtile({ affichages: 40, affichagesRecherche: 30, clicsRecherche: 2, vues: 4, ventes: 0 }, { aspectsManquants: 3, debut: vieux, maintenant: T });
    const g1b = R.gesteUtile({ affichages: 40, vues: 4, ventes: 0 }, { aspectsManquants: 0, debut: vieux, maintenant: T });
    const g1c = R.gesteUtile({ affichages: 40, vues: 4, ventes: 0 }, { aspectsManquants: null, debut: vieux, maintenant: T });
    dit(g1.cle === 'aspects' && g1.n === 3 && g1b.cle === 'titre' && g1c.cle === 'aspects' && g1c.n === null, 'G1. peu vue ⇒ caractéristiques (3), rien ne manque ⇒ titre, pas lu ⇒ « à vérifier » (n null)', JSON.stringify([g1, g1b, g1c]));
    const g2 = R.gesteUtile({ affichages: 1800, affichagesRecherche: 1500, clicsRecherche: 6, vues: 12, ventes: 0 }, { debut: vieux, maintenant: T });
    dit(g2.cle === 'photo', 'G2. 1 500 affichages en recherche, 6 clics (0,4 %) ⇒ photo de couverture', JSON.stringify(g2));
    const g2b = R.gesteUtile({ affichages: 300, affichagesRecherche: 150, clicsRecherche: 1, vues: 3, ventes: 0 }, { debut: vieux, maintenant: T });
    dit(g2b.cle !== 'photo', 'G2b. 150 affichages en recherche seulement : le taux de clic ne se juge pas (pas « photo »)', JSON.stringify(g2b));
    const g3 = R.gesteUtile({ affichages: 1200, affichagesRecherche: 900, clicsRecherche: 45, vues: 60, ventes: 0 }, { debut: vieux, maintenant: T });
    dit(g3.cle === 'prix' && Object.keys(g3).join() === 'cle', 'G3. 60 vues sans vente ⇒ « revois ton prix », et AUCUN montant dans la réponse', JSON.stringify(g3));
    const g4 = R.gesteUtile({ affichages: 10, vues: 1, ventes: 0 }, { debut: new Date(T - 2 * JOUR).toISOString(), maintenant: T });
    const g5 = R.gesteUtile({ affichages: null, vues: null, ventes: null }, { debut: vieux, maintenant: T });
    const g6 = R.gesteUtile({ affichages: 10, vues: 1, ventes: 1 }, { debut: vieux, maintenant: T });
    dit(g4.cle === 'trop-tot' && g5.cle === 'pas-su' && g6.cle === 'vend', 'G4. en ligne depuis 2 jours ⇒ trop tôt ; rien lu ⇒ pas su ; une vente ⇒ « vend »', JSON.stringify([g4, g5, g6]));
    const c = R.classerEntonnoir([{ itemId: '1', affichages: 1200, affichagesRecherche: 900, clicsRecherche: 45, vues: 60, ventes: 0 }, { itemId: '2', affichages: 40, vues: 4, ventes: 0 }], { manquantsDe: (id) => (id === '2' ? 2 : 0), debutDe: () => vieux, maintenant: T });
    dit(c.annonces[0].itemId === '2' && c.aAgir === 2 && c.n.aspects === 1 && c.n.prix === 1, 'G5. classement : la caractéristique d’abord (l’entonnoir), 2 à agir', JSON.stringify(c.n));
    // Aucune fonction du module ne produit un « prix conseillé » : pas de nom de clé de prix dans ses sorties.
    const src = code(path.join(racine, 'src', 'ebay', 'analyse.js'));
    dit(!/prixConseill|prixSuggere|mediane|prixCible/i.test(src), 'G6. aucun prix conseillé, aucune médiane dans les règles (refus du 11 oct.)');
  });

  await essai('N', async () => {
    remettre();
    const r = await route({ action: 'niveauvendeur' });
    const b = r.corps || {}; const n = b.niveau || {};
    dit(b.ok === true && n.actuel && n.actuel.niveau === 'ABOVE_STANDARD' && n.prevu && n.prevu.niveau === 'TOP_RATED' && n.actuel.evalueLe === '2026-11-20T07:00:00.000Z', 'N1. niveau actuel, prévu, date d’évaluation d’eBay', JSON.stringify(n.actuel && [n.actuel.niveau, n.actuel.evalueLe, n.prevu && n.prevu.niveau]));
    const m = (n.actuel && n.actuel.metriques || []).find((x) => x.cle === 'DEFECTIVE_TRANSACTION_RATE') || {};
    dit(m.num === 3 && m.den === 250 && m.seuilHaut === 0.005 && m.debut === '2025-11-01T00:00:00.000Z' && m.fin && m.fin.startsWith('2026-10-31'), 'N2. un critère : valeur (3/250), seuil d’eBay, période lue', JSON.stringify(m));
    if (R && n.actuel) {
      const p = R.pourMonter(n.actuel);
      const d = p.bloquants.find((x) => x.cle === 'DEFECTIVE_TRANSACTION_RATE') || {}, t = p.bloquants.find((x) => x.cle === 'MIN_TXN_COUNT') || {};
      dit(p.vise === 'TOP_RATED' && d.trop === 2 && d.famille === 'defauts', 'N3. pour monter : 3 défauts sur 250 au seuil 0,5 % ⇒ 2 de trop (plancher(1,25) = 1)', JSON.stringify(d));
      dit(t.manque === 40 && t.famille === 'ventes', 'N4. 60 ventes, seuil 100 ⇒ il en manque 40', JSON.stringify(t));
      dit(!p.bloquants.some((x) => x.cle === 'SHIPPING_MISS_RATE'), 'N5. un critère déjà « Top » sous son seuil ne bloque pas', JSON.stringify(p.bloquants.map((x) => x.cle)));
    }
    dit(b.nonRecu && b.nonRecu.note === 'HIGH' && b.nonRecu.debut === '2025-10-01T00:00:00.000Z' && b.nonRecu.lignes[0].moyenne === 0.01, 'N6. réclamations « pas reçu » : note comparée, période, moyenne d’eBay', JSON.stringify(b.nonRecu));
    EB.service = 403;
    const r2 = await route({ action: 'niveauvendeur' });
    dit(r2.corps.ok === true && r2.corps.niveau.actuel && r2.corps.nonConforme.ko && r2.corps.nonConforme.ko.raison === 'scope', 'N7. une partie refusée (403) ne vide pas le niveau ; elle dit « scope »', JSON.stringify(r2.corps.nonConforme));
    EB.service = 200; EB.profil = 204;
    const r3 = await route({ action: 'niveauvendeur' });
    dit(r3.corps.niveau && r3.corps.niveau.actuel === null && !r3.corps.niveau.ko, 'N8. 204 (pas encore évalué) ⇒ « pas encore de niveau », pas une panne', JSON.stringify(r3.corps.niveau));
  });

  await essai('A', async () => {
    remettre();
    const r = await route({ action: 'aspectsannonces' });
    const b = r.corps || {};
    dit(b.ok === true && b.annonces.length === 10 && b.total === 14 && b.suite === 10, 'A1. 10 annonces par lecture, prises dans les annonces en ligne, la suite dite', JSON.stringify([b.ok, b.annonces && b.annonces.length, b.total, b.suite, b.error]));
    const r2 = await route({ action: 'aspectsannonces', depuis: 10 });
    dit(r2.corps.annonces.length === 4 && r2.corps.suite === null, 'A2. la suite : les 4 dernières, fin', JSON.stringify([r2.corps.annonces && r2.corps.annonces.length, r2.corps.suite]));
    const a = b.annonces[0] || {};
    dit(a.categorie === '15709' && Array.isArray(a.attributs) && a.attributs.some((x) => x.nom === 'Pointure' && x.requis && x.mode === 'SELECTION_ONLY') && JSON.stringify(a.specs) === '{"Marque":["Nike"]}', 'A3. la catégorie de l’annonce relue (Taxonomy) et ses caractéristiques (GetItem)', JSON.stringify(a).slice(0, 200));
    const cat = APPELS.filter((x) => /get_item_aspects_for_category/.test(x.chemin || ''));
    dit(cat.length === 2 && revisions().length === 0, 'A4. une lecture par catégorie (pas par annonce), aucune écriture', cat.length);
    if (R) {
      const rp = R.remplissage(a.attributs, a.specs, { marque: 'Nike', taille: '42', couleur: 'blanc', reference: 'dd1391-100' });
      dit(rp.certain.Pointure === '42' && rp.certain['Code de style'] === 'DD1391-100' && !('Marque' in rp.certain), 'A5. certain : Pointure 42 (dans la liste d’eBay), Code de style ; Marque déjà remplie n’est pas touchée', JSON.stringify(rp.certain));
      dit(rp.propose.Couleur === 'Blanc' && !('Couleur' in rp.certain), 'A6. « blanc » ≠ « Blanc » de la liste fermée : PROPOSÉ, jamais posé seul', JSON.stringify(rp.propose));
      dit(rp.aRemplir.includes('US Shoe Size') && !('US Shoe Size' in rp.certain) && !('US Shoe Size' in rp.propose), 'A7. la pointure EU ne remplit jamais « US Shoe Size » (pas de conversion devinée)', JSON.stringify(rp.aRemplir));
      const rp2 = R.remplissage(a.attributs, a.specs, { taille: '42.5' });
      dit(rp2.certain.Pointure === '42,5', 'A8. « 42.5 » de la fiche = « 42,5 » d’eBay (même pointure, écrite comme eBay)', JSON.stringify(rp2.certain));
      const b2 = (b.annonces || []).find((x) => x.itemId === '110000000002') || {};
      const rp3 = R.remplissage(b2.attributs, b2.specs, { couleur: 'Blanc' });
      dit(rp3.faux.some((x) => x.nom === 'Couleur' && x.cle === 'horsListe') && rp3.corriger.Couleur && rp3.corriger.Couleur.valeur === 'Blanc' && JSON.stringify(rp3.corriger.Couleur.avant) === '["blanc cassé"]', 'A9. « blanc cassé » hors liste : FAUX, correction proposée avec la valeur d’avant', JSON.stringify([rp3.faux, rp3.corriger]));
      const s = R.serieCertaine([{ itemId: a.itemId, remplissage: rp }, { itemId: b2.itemId, remplissage: rp3 }]);
      dit(s.length === 1 && JSON.stringify(s[0].aspects) === JSON.stringify(rp.certain), 'A10. la série « Compléter N annonces » n’emporte QUE le certain (ni proposé, ni correction)', JSON.stringify(s));
      const rp4 = R.remplissage(a.attributs, a.specs, null);
      dit(rp4.nCertain === 0 && rp4.aRemplir.includes('Pointure'), 'A11. sans fiche (N° porté par deux fiches, ou aucune) : rien de certain', JSON.stringify(rp4.certain));
    }
  });

  await essai('C', async () => {
    remettre();
    const id = '110000000001';
    const r0 = await route({ action: 'completeraspects', itemId: id, ajouts: { Pointure: '42' } });
    dit(r0.code === 400 && revisions().length === 0, 'C1. sans SON clic (confirme) : rien n’est envoyé', JSON.stringify(r0.corps));
    const rp = await route({ action: 'completeraspects', itemId: id, ajouts: { Pointure: '42' }, price: '10.00', confirme: true });
    const rp2 = await route({ action: 'completeraspects', itemId: id, ajouts: { Pointure: '42' }, quantity: 3, confirme: true });
    dit(rp.code === 400 && rp.corps.reason === 'hors-champ' && rp2.code === 400 && revisions().length === 0, 'C2. un PRIX (ou une quantité) dans la demande ⇒ refusé AVANT eBay', JSON.stringify([rp.corps, rp2.corps]));
    const r1 = await route({ action: 'completeraspects', itemId: id, ajouts: { Pointure: '42', 'Code de style': 'DD1391-100' }, confirme: true });
    const rv = revisions()[0] || {};
    const inner = (/<Item>([\s\S]*)<\/Item>/.exec(rv.corps || '') || [])[1] || '';
    const sansSpecs = inner.replace(/<ItemSpecifics>[\s\S]*<\/ItemSpecifics>/, '');
    dit(r1.corps && r1.corps.ok === true && r1.corps.relu === true && JSON.stringify(ITEMS[id].specs) === '{"Marque":["Nike"],"Pointure":["42"],"Code de style":["DD1391-100"]}', 'C3. ajoutées, Marque gardée (l’ensemble renvoyé), relues', JSON.stringify([r1.corps, ITEMS[id].specs]));
    dit(sansSpecs === `<ItemID>${id}</ItemID>` && !/Price|Quantity|Shipping|BestOffer|Title|Description|Picture/i.test(inner), 'C4. le XML envoyé : l’ID et les caractéristiques, RIEN d’autre (aucun prix)', inner.slice(0, 300));
    const j = (ROWS.ebay_agent_journal && (ROWS.ebay_agent_journal.entrees || ROWS.ebay_agent_journal.items || ROWS.ebay_agent_journal.journal)) || [];
    const jl = Array.isArray(j) ? j : []; const jj = jl[jl.length - 1] || jl[0] || {};
    dit(JSON.stringify(ROWS.ebay_agent_journal || {}).includes('completeraspects'), 'C5. journalisé dans « Ce que VRM a fait »', JSON.stringify(jj).slice(0, 200));
    const n = revisions().length;
    const r2 = await route({ action: 'completeraspects', itemId: id, ajouts: { Pointure: '43' }, confirme: true });
    dit(r2.corps.reason === 'deja-rempli' && revisions().length === n && ITEMS[id].specs.Pointure[0] === '42', 'C6. une caractéristique remplie n’est JAMAIS écrasée', JSON.stringify(r2.corps));
    const r3 = await route({ action: 'completeraspects', itemId: '110000000003', ajouts: { Couleur: 'Beige' }, confirme: true });
    dit(r3.corps.reason === 'refus-valeur' && revisions().length === n, 'C7. une valeur hors de la liste fermée d’eBay ⇒ rien', JSON.stringify(r3.corps));
    const r4 = await route({ action: 'completeraspects', itemId: '110000000003', ajouts: { Inventée: 'x' }, confirme: true });
    dit(r4.corps.reason === 'hors-categorie' && revisions().length === n, 'C8. une caractéristique que la catégorie n’a pas ⇒ rien', JSON.stringify(r4.corps));
    const r5 = await route({ action: 'completeraspects', itemId: '110000000002', remplacements: { Couleur: { avant: ['gris'], valeur: 'Blanc' } }, confirme: true });
    dit(r5.corps.reason === 'change' && revisions().length === n, 'C9. une correction dont la valeur d’AVANT n’est plus celle d’eBay ⇒ rien', JSON.stringify(r5.corps));
    const r6 = await route({ action: 'completeraspects', itemId: '110000000002', remplacements: { Couleur: { avant: ['blanc cassé'], valeur: 'Blanc' } }, confirme: true });
    dit(r6.corps.ok === true && JSON.stringify(ITEMS['110000000002'].specs.Couleur) === '["Blanc"]' && ITEMS['110000000002'].specs.Pointure[0] === '42', 'C10. correction sur SON toucher : avant vu = avant d’eBay ⇒ faite, le reste gardé', JSON.stringify(ITEMS['110000000002'].specs));
    EB.applique = false;
    const r7 = await route({ action: 'completeraspects', itemId: '110000000004', ajouts: { Pointure: '41' }, confirme: true });
    dit(r7.corps.ok === false && r7.corps.reason === 'pas-relu', 'C11. eBay accepte sans appliquer ⇒ « pas relu », jamais « fait »', JSON.stringify(r7.corps));
  });

  await essai('U', async () => {
    const f = path.join(racine, 'src', 'ebay', 'AnalyseEbay.jsx');
    if (!fs.existsSync(f)) { dit(false, 'U0. src/ebay/AnalyseEbay.jsx existe'); return; }
    const s = code(f);
    const appels = [...s.matchAll(/ecrire\(\s*'completeraspects'/g)].map((m) => m.index);
    dit(appels.length >= 1, 'U1. l’écran appelle `completeraspects`', appels.length);
    // Chaque appel est précédé, dans SA fonction, d'une confirmation attendue.
    const okConf = appels.every((i) => { const avant = s.slice(Math.max(0, i - 1600), i); const debut = Math.max(avant.lastIndexOf('async ('), avant.lastIndexOf('async function')); return debut >= 0 && /if\s*\(\s*!\s*\(\s*await\s+confirm\(/.test(avant.slice(debut)); });
    dit(okConf, 'U2. chaque envoi suit SA confirmation (`await confirm(`) dans la même fonction');
    const charges = appels.map((i) => s.slice(i, i + 220));
    dit(charges.every((c) => !/\b(price|prix|quantity|shipping)\s*:/.test(c)), 'U3. aucun prix, quantité ni livraison dans ce que l’écran envoie', charges.join(' | ').slice(0, 300));
    dit(/serieCertaine\(/.test(s), 'U4. la série « Compléter N annonces » est faite de `serieCertaine` (le certain seul)');
  });
  return { ko, out };
}

const MUTATIONS = {
  'sans-clic': ['api/_lib/ebay-analyse.js', "    if (b.confirme !== true) return echec(\"Confirme l'ajout", "    if (false) return echec(\"Confirme l'ajout"],
  'prix-accepte': ['api/_lib/ebay-analyse.js', '    if (interdit) return echec(', '    if (false) return echec('],
  'ecrase': ['api/_lib/ebay-analyse.js', "      if (liste(specs[n]).some((x) => String(x).trim())) return", '      if (false) return'],
  'hors-liste': ['api/_lib/ebay-analyse.js', '    if (pbs.length) return', '    if (false) return'],
  'hors-categorie': ['api/_lib/ebay-analyse.js', "      if (!par.has(n)) return echec(`« ${n} » n'est pas une caractéristique de cette catégorie eBay — rien n'a été envoyé.`, 409, 'hors-categorie');\n      if (liste(", "      if (liste("],
  'avant-change': ['api/_lib/ebay-analyse.js', '      if (!memes(liste(avant.specs[n]).map(String), x.avant)) return', '      if (false) return'],
  'specs-perdues': ['api/_lib/ebay-analyse.js', '    const specs = { ...avant.specs };', '    const specs = {};'],
  'sans-relecture': ['api/_lib/ebay-analyse.js', "    const apres = await getItem(a.token, itemId);\n    const manquent", "    const apres = { ...avant, specs };\n    const manquent"],
  'prix-dans-xml': ['api/_lib/ebay-analyse.js', '<Item><ItemID>${itemId}</ItemID>${xmlSpecs(specs)}</Item>', '<Item><ItemID>${itemId}</ItemID><StartPrice>99.00</StartPrice>${xmlSpecs(specs)}</Item>'],
  'pas-journal': ['api/ebay.js', "'corrigeraspects','completeraspects',", "'corrigeraspects',"],
  'par-position': ['src/ebay/analyse.js', 'const i = cles.indexOf(k); const x = i >= 0 ? vals[i] : null;', 'const i = METRIQUES_ENTONNOIR.indexOf(k); const x = i >= 0 ? vals[i] : null;'],
  'non-applicable-zero': ['src/ebay/analyse.js', "return x && x.applicable !== false ? nombre(x) : null; };\n    annonces.push", "return x ? (nombre(x) ?? 0) : null; };\n    annonces.push"],
  'scope-vide': ['api/_lib/ebay-analyse.js', "    if (t.ko) return { status: 200, body: { ok: false, reason: t.ko.raison, error: t.ko.erreur } };", "    if (t.ko) return { status: 200, body: { ok: true, annonces: [] } };"],
  'prix-avec-montant': ['src/ebay/analyse.js', "return { cle: 'prix' };", "return { cle: 'prix', cible: Math.round((a.vues || 0) * 0.9) };"],
  'photo-sans-seuil': ['src/ebay/analyse.js', 'a.affichagesRecherche >= seuils.affichagesRechercheMin && ', ''],
  'pointure-us': ['src/ebay/analyse.js', "'Numero di scarpa EU'],", "'Numero di scarpa EU', 'US Shoe Size'],"],
  'propose-pose': ['src/ebay/analyse.js', '    if (proche) propose[nom] = proche;', '    if (proche) certain[nom] = proche;'],
  'serie-avec-propose': ['src/ebay/analyse.js', "aspects: { ...x.remplissage.certain } }));", "aspects: { ...x.remplissage.certain, ...x.remplissage.propose } }));"],
  'trop-sans-plancher': ['src/ebay/analyse.js', 'if (m.num > max) out.trop = m.num - max;', 'if (m.num > 0) out.trop = m.num;'],
  'ecran-sans-confirm': ['src/ebay/AnalyseEbay.jsx', 'if (!(await confirm(', 'if (!(true || await confirm('],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-analyse-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/\.(png|jpe?g|webp|mp4|woff2?)$/i.test(s) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) { fs.rmSync(d, { recursive: true, force: true }); throw new Error(`ancre absente dans ${f}`); }
  fs.writeFileSync(p, t.split(a).join(b));
  return d;
}
function arbreAvant() {
  if (process.env.AVANT) return process.env.AVANT;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-analyse-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', AVANT_REF, 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) { const d = arbreAvant(); const { ko, out } = await verifier(d); out.forEach((l) => console.log(l)); if (!process.env.AVANT) fs.rmSync(d, { recursive: true, force: true }); console.log(`\nArbre de départ (${AVANT_REF}) : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`);
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = copie(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d);
    fs.rmSync(d, { recursive: true, force: true });
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
