// ════════════════════════════════════════════════════════════════════════════
//  eBAY EN DIRECT (4 déc. 2026, lot ebay-temps-reel), EXÉCUTÉ.
//        node scripts/audit-ebay-temps-reel.cjs [--src dossier] [--sans-mutation]
//
//  La VRAIE route (`api/ebay.js`, `?mode=direct`) est chargée et appelée avec des notifications eBay à la forme
//  DOCUMENTÉE (enveloppe SOAP, `<ebl:NotificationSignature>` dans l'en-tête, GetItemTransactionsResponse /
//  GetBestOffersResponse / GetMemberMessagesResponse dans le corps). La signature est CALCULÉE ici comme eBay la
//  calcule : Base64(MD5(Timestamp + DevID + AppID + CertID)). Autour : une fausse base PostgREST à état (lignes
//  owner/id/data, PATCH conditionnel sur `data->>rev`, POST avec ou sans `on_conflict`). Données INVENTÉES.
//
//  Exigé :
//    A. une vente signée ⇒ 200, rangée chez LE BON vendeur (par l'EIASToken), sa notification « Vendu ! » rangée
//       UNE fois (push_journal) et son tag réservé (push_dedup) ; l'autre vendeur n'a pas bougé ;
//    B. la même livraison rejouée, puis AuctionCheckoutComplete de la même commande ⇒ 200 « doublon », la base
//       n'a pas bougé d'un octet, aucune seconde notification ;
//    C. sans signature, signature fausse, horodatage périmé ⇒ 412 et la base n'a pas bougé ;
//    D. une offre ⇒ chez l'AUTRE vendeur (son EIASToken), clé `o:{id}` posée dans le mémo de SA veille ;
//    E. une question sans EIASToken ⇒ par le pseudo (sans casse), chez le bon vendeur ;
//    F. un destinataire inconnu, un compte déconnecté ⇒ 200 « ignoré », rien d'écrit ;
//    G. l'écriture refusée ⇒ 503 (eBay renvoie), rien rangé ; rejouée ensuite ⇒ 200, traitée une fois ;
//       la table de routage illisible ⇒ 503 ; les clés de l'application absentes ⇒ 503 ;
//    H. l'abonnement (SON clic) : sans confirmation ⇒ 400 et rien envoyé ; activé ⇒ SetNotificationPreferences
//       porte l'adresse /api/ebay-direct et les 4 événements « Enable », la route est écrite chez le NEUTRE ;
//       coupé ⇒ aucun ApplicationDeliveryPreferences (on ne coupe jamais les autres vendeurs), « Disable » ;
//    R. À DÉFAUT du direct, la relecture rapprochée (15 min) : un compte en direct sauté, les autres relus ; état du
//       direct pas lu ⇒ relu ; la veille de l'heure relit tout ; quota du passage ; le workflow GitHub l'appelle ;
//    M. MUTATIONS : la même batterie, rejouée sur une copie de `api/` où la vérification de signature, le 5xx
//       sur écriture ratée, le doublon ou le routage par identité sont affaiblis ⇒ au moins un contrôle ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SANS_MUTATION = process.argv.includes('--sans-mutation');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

const V1 = '11111111-1111-4111-8111-111111111111';
const V2 = '22222222-2222-4222-8222-222222222222';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const DEV = 'dev-de-banc', APP = 'app-de-banc', CERT = 'cert-de-banc';
process.env.EBAY_APP_ID = APP; process.env.EBAY_CERT_ID = CERT; process.env.EBAY_DEV_ID = DEV;
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
delete process.env.VAPID_PRIVATE_KEY;

const cleDe = (eias) => crypto.createHash('sha256').update('vrm-ebay-compte|' + String(eias)).digest('hex').slice(0, 16);
const EIAS1 = 'nY+sHZ2PrBmdj6wVnY+sEZ2PrA2dj6wFk4GlAJeEoQ2dj6x9nY+seQ==', EIAS2 = 'nY+sHZ2PrBmdj6wVnY+sEZ2PrA2dj6wFk4GlCJmGpQ6dj6x9nY+seQ==';
const CLE1 = cleDe(EIAS1), CLE2 = cleDe(EIAS2);

// ── LA FORME DOCUMENTÉE D'UNE NOTIFICATION ──────────────────────────────────
const sig = (ts, dev = DEV, app = APP, cert = CERT) => crypto.createHash('md5').update(ts + dev + app + cert).digest('base64');
const enveloppe = (corps, { ts, signature }) => '<?xml version="1.0" encoding="UTF-8"?>'
  + '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
  + '<soapenv:Header><ebl:RequesterCredentials soapenv:mustUnderstand="0" xmlns:ns="urn:ebay:apis:eBLBaseComponents" xmlns:ebl="urn:ebay:apis:eBLBaseComponents">'
  + (signature === null ? '' : `<ebl:NotificationSignature xmlns:ebl="urn:ebay:apis:eBLBaseComponents">${signature == null ? sig(ts) : signature}</ebl:NotificationSignature>`)
  + '</ebl:RequesterCredentials></soapenv:Header><soapenv:Body>' + corps.replace('{TS}', ts) + '</soapenv:Body></soapenv:Envelope>';
const vente = ({ evenement = 'FixedPriceTransaction', pseudo = 'vendeur_un', eias = EIAS1, order = '12-34567-89012', item = '110012345678', tx = '2900123456001' } = {}) =>
  '<GetItemTransactionsResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>{TS}</Timestamp><Ack>Success</Ack><CorrelationID>1</CorrelationID><Version>1149</Version><Build>E1149_CORE</Build>'
  + `<NotificationEventName>${evenement}</NotificationEventName><RecipientUserID>${pseudo}</RecipientUserID>${eias ? `<EIASToken>${eias}</EIASToken>` : ''}`
  + '<PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages><TotalNumberOfEntries>1</TotalNumberOfEntries></PaginationResult><HasMoreTransactions>false</HasMoreTransactions><TransactionsPerPage>100</TransactionsPerPage><PageNumber>1</PageNumber><ReturnedTransactionCountActual>1</ReturnedTransactionCountActual>'
  + `<Item><ItemID>${item}</ItemID><Title>Nike Air Max 90 blanc taille 42</Title><Seller><UserID>${pseudo}</UserID><EIASToken>AUTRE-EIAS-SELLER-BLOC</EIASToken></Seller><SKU>VRM-17</SKU></Item>`
  + `<TransactionArray><Transaction><Buyer><EIASToken>EIAS-ACHETEUR-NE-PAS-PRENDRE</EIASToken><UserID>acheteur_x</UserID></Buyer><CreatedDate>2026-12-04T09:00:00.000Z</CreatedDate>`
  + `<QuantityPurchased>1</QuantityPurchased><TransactionID>${tx}</TransactionID><TransactionPrice currencyID="EUR">74.5</TransactionPrice>`
  + `<ContainingOrder><OrderID>${order}</OrderID><OrderStatus>Completed</OrderStatus></ContainingOrder></Transaction></TransactionArray></GetItemTransactionsResponse>`;
const offre = ({ pseudo = 'vendeur_deux', eias = EIAS2, id = '5012345678' } = {}) =>
  '<GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>{TS}</Timestamp><Ack>Success</Ack><Version>1149</Version>'
  + `<NotificationEventName>BestOffer</NotificationEventName><RecipientUserID>${pseudo}</RecipientUserID>${eias ? `<EIASToken>${eias}</EIASToken>` : ''}`
  + `<BestOfferArray><BestOffer><BestOfferID>${id}</BestOfferID><ExpirationTime>2026-12-06T09:00:00.000Z</ExpirationTime><Buyer><UserID>acheteur_y</UserID></Buyer>`
  + '<Price currencyID="EUR">60.0</Price><Status>Pending</Status><Quantity>1</Quantity><BestOfferCodeType>BuyerBestOffer</BestOfferCodeType></BestOffer></BestOfferArray>'
  + '<Item><ItemID>110099999999</ItemID><Title>Adidas Samba noir 41</Title><BuyItNowPrice currencyID="EUR">80.0</BuyItNowPrice></Item></GetBestOffersResponse>';
const question = ({ pseudo = 'VENDEUR_UN', eias = '', id = '1234567890' } = {}) =>
  '<GetMemberMessagesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>{TS}</Timestamp><Ack>Success</Ack><Version>1149</Version>'
  + `<NotificationEventName>AskSellerQuestion</NotificationEventName><RecipientUserID>${pseudo}</RecipientUserID>${eias ? `<EIASToken>${eias}</EIASToken>` : ''}`
  + `<MemberMessage><MemberMessageExchange><Item><ItemID>110012345678</ItemID><Title>Nike Air Max 90 blanc taille 42</Title></Item>`
  + `<Question><MessageType>AskSellerQuestion</MessageType><QuestionType>General</QuestionType><SenderID>acheteur_z</SenderID><RecipientID>${pseudo}</RecipientID>`
  + `<Subject>Question</Subject><Body>Bonjour, la boîte est-elle fournie ?</Body><MessageID>${id}</MessageID></Question>`
  + '<MessageStatus>Unanswered</MessageStatus><CreationDate>2026-12-04T09:01:00.000Z</CreationDate></MemberMessageExchange></MemberMessage></GetMemberMessagesResponse>';

// ── LA FAUSSE BASE ──────────────────────────────────────────────────────────
let lignes = [], mode = {}, appelsEbay = [];
const copie = (x) => JSON.parse(JSON.stringify(x));
const etatInitial = () => [
  { owner: NEUTRE, id: 'ebay_direct_routes', data: { routes: {
    ['k:' + CLE1]: { owner: V1, cle: CLE1, pseudo: 'vendeur_un', at: 1 }, 'u:vendeur_un': { owner: V1, cle: CLE1, pseudo: 'vendeur_un', at: 1 },
    ['k:' + CLE2]: { owner: V2, cle: CLE2, pseudo: 'vendeur_deux', at: 1 }, 'u:vendeur_deux': { owner: V2, cle: CLE2, pseudo: 'vendeur_deux', at: 1 },
  }, rev: 1 } },
  { owner: V1, id: 'ebay_comptes', data: { comptes: [{ cle: CLE1, pseudo: 'vendeur_un', principal: true, ajouteLe: 1 }], rev: 1 } },
  { owner: V2, id: 'ebay_comptes', data: { comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'deux_principal', principal: true, ajouteLe: 1 }, { cle: CLE2, pseudo: 'vendeur_deux', principal: false, ajouteLe: 1 }], rev: 1 } },
];
const ligne = (owner, id) => lignes.find((r) => r.owner === owner && r.id === id);
const empreinte = () => JSON.stringify([...lignes].filter((r) => !/^push_/.test(r.id)).sort((a, b) => (a.owner + a.id).localeCompare(b.owner + b.id)));
const chemin = (r, src) => { if (src === 'id' || src === 'owner') return r[src]; if (src === 'data') return r.data; let v = r.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s]; return v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v); };
const filtrer = (sp) => lignes.filter((r) => { for (const [k, v] of sp.entries()) { if (['select', 'order', 'on_conflict', 'limit'].includes(k)) continue; const m = /^(eq|is)\.(.*)$/s.exec(v); if (!m) return false; const x = chemin(r, k); if (m[1] === 'eq' && !(x != null && String(x) === m[2])) return false; if (m[1] === 'is' && !(m[2] === 'null' && x == null)) return false; } return true; });
const projette = (r, sel) => { if (!sel) return r; const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?(.+)$/.exec(p.trim()); o[m[1] || m[2].split(/->>|->/).pop()] = copie(chemin(r, m[2]) === undefined ? null : chemin(r, m[2])); } return o; };
const rep = (c, s = 200) => new Response(c == null ? null : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url)); const m = (o.method || 'GET').toUpperCase();
  if (u.hostname.endsWith('ebay.com')) { appelsEbay.push(u.pathname); return rep({ errors: [{ message: 'non servi' }] }, 500); }
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname.startsWith('/rest/v1/rpc/')) return rep(null, 404);
  if (u.pathname !== '/rest/v1/app_data') return rep([], 200);
  const sp = u.searchParams;
  if (m === 'GET') {
    const id = (sp.get('id') || '').replace(/^eq\./, '');
    if (mode.routesKo && id === 'ebay_direct_routes') return rep({ message: 'panne' }, 503);
    return rep(filtrer(sp).map((r) => projette(r, sp.get('select'))));
  }
  if (mode.ecritureKo && !/^push_/.test(sp.get('id') || '') && !/push_/.test(String(o.body || '').slice(0, 200))) return rep({ message: 'refus' }, 503);
  if (m === 'PATCH') { const l = filtrer(sp); const c = JSON.parse(o.body); for (const r of l) r.data = c.data; return rep(l.map((r) => ({ id: r.id }))); }
  if (m === 'POST') {
    const rows = JSON.parse(o.body); const fusion = sp.get('on_conflict') === 'owner,id'; const ignore = /ignore-duplicates/.test(String((o.headers || {}).Prefer || ''));
    const out = [];
    for (const nv of rows) { const ex = ligne(nv.owner, nv.id); if (ex && !fusion) return rep({ message: 'duplicate' }, 409); if (ex && ignore) continue; if (ex) ex.data = nv.data; else lignes.push({ owner: nv.owner, id: nv.id, data: nv.data }); out.push({ id: nv.id }); }
    return /return=representation/.test(String((o.headers || {}).Prefer || '')) ? rep(out, 201) : rep(null, 201);
  }
  return rep(null, 405);
};

const fauxRes = () => { const r = { code: 0, corps: null, status(n) { r.code = n; return r; }, json(b) { r.corps = b; return r; }, setHeader() {}, end() { return r; } }; return r; };
const journal = (owner) => { const d = (ligne(owner, 'push_journal') || {}).data; const l = d && (d.entrees || d.items || d.liste || d.notifs); return Array.isArray(l) ? l : []; };
const dedup = (owner) => ((ligne(owner, 'push_dedup') || {}).data || {}).keys || [];
const vus = (owner) => Object.keys((((ligne(owner, 'ebay_direct') || {}).data) || {}).vus || {});

async function main() {
  const api = await import(pathToFileURL(path.join(RACINE, 'api/ebay.js')).href);
  let TR = null; try { TR = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-temps-reel.js')).href); } catch (_) {}
  const envoyer = async (corps, opt = {}) => {
    // (29 déc.) une notification d'eBay = un horodatage à la milliseconde : deux envois du banc dans la même milliseconde
    // porteraient la même signature (et la route refuse maintenant un autre corps sous une signature déjà vue).
    const ts = opt.ts || new Date(Math.max(Date.now(), (envoyer.dernier || 0) + 1)).toISOString();
    if (!opt.ts) envoyer.dernier = Date.parse(ts);
    const res = fauxRes();
    await api.default({ method: 'POST', query: { mode: 'direct' }, headers: { 'content-type': 'text/xml; charset=utf-8', soapaction: '"' + 'x' + '"' }, body: enveloppe(corps, { ts, signature: opt.signature }) }, res);
    return res;
  };
  lignes = copie(etatInitial());

  // A. une vente signée
  let r = await envoyer(vente());
  dit(r.code === 200 && r.corps && r.corps.ok === true, 'A. vente signée ⇒ 200', `${r.code} ${JSON.stringify(r.corps).slice(0, 160)}`);
  dit(vus(V1).some((k) => /v:12-34567-89012$/.test(k)), 'A. rangée chez le vendeur du compte (EIASToken), clé de la commande', JSON.stringify(vus(V1)));
  dit(!ligne(V2, 'ebay_direct'), 'A. l\'autre vendeur n\'a rien reçu');
  dit(dedup(V1).includes('vendu-ebay-12-34567-89012'), 'A. le tag « Vendu ! » de la commande est réservé (le passage de 15 min se taira)', JSON.stringify(dedup(V1)));
  const nJ = journal(V1).length;
  dit(nJ === 1, 'A. une notification rangée (push_journal) chez CE vendeur', `n=${nJ}`);
  dit(journal(V2).length === 0, 'A. aucune notification chez l\'autre vendeur');

  // B. doublons
  let avant = empreinte();
  r = await envoyer(vente());
  dit(r.code === 200 && r.corps && r.corps.doublon === true && empreinte() === avant, 'B. la même vente rejouée ⇒ 200 doublon, base inchangée', `${r.code} ${JSON.stringify(r.corps)}`);
  r = await envoyer(vente({ evenement: 'AuctionCheckoutComplete' }));
  dit(r.code === 200 && r.corps && r.corps.doublon === true && empreinte() === avant, 'B. AuctionCheckoutComplete de la même commande ⇒ doublon');
  dit(journal(V1).length === 1, 'B. toujours UNE notification', `n=${journal(V1).length}`);

  // C. signatures
  avant = empreinte();
  r = await envoyer(vente({ order: '12-00000-00001' }), { signature: null });
  dit(r.code === 412 && empreinte() === avant, 'C. sans signature ⇒ 412, rien écrit', String(r.code));
  r = await envoyer(vente({ order: '12-00000-00002' }), { signature: sig(new Date().toISOString(), DEV, APP, 'autre-cert') });
  dit(r.code === 412 && empreinte() === avant, 'C. signature fausse ⇒ 412, rien écrit', String(r.code));
  const vieux = new Date(Date.now() - 20 * 60000).toISOString();
  r = await envoyer(vente({ order: '12-00000-00003' }), { ts: vieux, signature: sig(vieux) });
  dit(r.code === 412 && empreinte() === avant, 'C. signature juste mais horodatage de 20 min ⇒ 412 (pas de rejeu)', String(r.code));
  // (29 déc., revue sécurité v18) la signature ne couvre que l'horodatage : un AUTRE corps sous une signature déjà vue ⇒ 412.
  { const ts1 = new Date().toISOString();
    const r1 = await envoyer(vente({ order: '12-00000-00009' }), { ts: ts1, signature: sig(ts1) });
    const apres1 = empreinte();
    const r2 = await envoyer(vente({ order: '12-66666-00009' }), { ts: ts1, signature: sig(ts1) });
    const r3 = await envoyer(vente({ order: '12-00000-00009' }), { ts: ts1, signature: sig(ts1) });
    dit(r1.code === 200 && r2.code === 412 && r2.corps && r2.corps.detail === 'rejeu' && r3.code === 200 && empreinte() === apres1, 'C. une signature déjà vue portant un AUTRE corps ⇒ 412 « rejeu » ; le MÊME corps renvoyé passe (doublon)', `${r1.code}/${r2.code}/${r3.code}`);
    avant = empreinte(); }
  const res0 = fauxRes(); await api.default({ method: 'POST', query: { mode: 'direct' }, headers: {}, body: '' }, res0);
  dit(res0.code === 412 && empreinte() === avant, 'C. corps vide ⇒ 412', String(res0.code));

  // D. une offre chez l'autre vendeur
  r = await envoyer(offre());
  dit(r.code === 200 && vus(V2).some((k) => /o:5012345678$/.test(k)) && !vus(V1).some((k) => /o:/.test(k)), 'D. offre ⇒ chez le vendeur de CE compte eBay (2e compte)', `${r.code} ${JSON.stringify(vus(V2))}`);
  const veille2 = (ligne(V2, 'ebay_veille_' + CLE2) || {}).data;
  dit(!!(veille2 && veille2.vus && veille2.vus['o:5012345678']), 'D. la veille de l\'heure se taira (o:{id} dans SON mémo, suffixe du compte)', JSON.stringify(veille2 || null).slice(0, 120));
  dit(journal(V2).length === 1, 'D. une notification d\'offre chez lui', `n=${journal(V2).length}`);
  // EIASToken d'un autre vendeur mais pseudo du premier : l'identité stable gagne.
  r = await envoyer(offre({ pseudo: 'vendeur_un', eias: EIAS2, id: '5012345679' }));
  dit(r.code === 200 && vus(V2).some((k) => /o:5012345679$/.test(k)) && !vus(V1).some((k) => /o:5012345679$/.test(k)), 'D. l\'EIASToken décide avant le pseudo');

  // E. question sans EIASToken ⇒ par le pseudo, sans casse
  r = await envoyer(question());
  dit(r.code === 200 && vus(V1).some((k) => /m:1234567890$/.test(k)), 'E. question sans EIASToken ⇒ par le pseudo (VENDEUR_UN = vendeur_un)', `${r.code} ${JSON.stringify(r.corps)}`);

  // F. inconnus
  avant = empreinte();
  r = await envoyer(vente({ pseudo: 'quelqu_un', eias: 'EIAS-INCONNU-0000000000', order: '12-99999-00001' }));
  dit(r.code === 200 && r.corps.ignore === 'inconnu' && empreinte() === avant, 'F. destinataire inconnu ⇒ 200 ignoré, rien écrit', `${r.code} ${JSON.stringify(r.corps)}`);
  ligne(V2, 'ebay_comptes').data.comptes[1].deconnecteLe = 5;
  avant = empreinte();
  r = await envoyer(offre({ id: '5099999999' }));
  dit(r.code === 200 && r.corps.ignore === 'compte-parti' && empreinte() === avant, 'F. compte déconnecté depuis ⇒ 200 ignoré, rien écrit', `${r.code} ${JSON.stringify(r.corps)}`);
  ligne(V2, 'ebay_comptes').data.comptes[1].deconnecteLe = null;

  // G. pannes
  avant = empreinte(); const j0 = journal(V1).length;
  mode = { ecritureKo: true };
  r = await envoyer(vente({ order: '12-55555-00001', tx: '2900123456002' }));
  dit(r.code >= 500 && empreinte() === avant && journal(V1).length === j0, 'G. écriture refusée ⇒ 5xx, rien rangé, rien sonné', `${r.code}`);
  mode = {};
  r = await envoyer(vente({ order: '12-55555-00001', tx: '2900123456002' }));
  dit(r.code === 200 && vus(V1).some((k) => /v:12-55555-00001$/.test(k)) && journal(V1).length === j0 + 1, 'G. rejouée après la panne ⇒ 200, traitée une fois', `${r.code}`);
  mode = { routesKo: true }; avant = empreinte();
  r = await envoyer(vente({ order: '12-55555-00002' }));
  dit(r.code >= 500 && empreinte() === avant, 'G. table de routage illisible ⇒ 5xx', `${r.code}`);
  mode = {};
  delete process.env.EBAY_DEV_ID; avant = empreinte();
  r = await envoyer(vente({ order: '12-55555-00003' }));
  dit(r.code >= 500 && empreinte() === avant, 'G. clés de l\'application absentes ⇒ 5xx (rien ne peut être prouvé)', `${r.code}`);
  process.env.EBAY_DEV_ID = DEV;

  // H. l'abonnement (factory réelle, faux eBay)
  if (!TR || typeof TR.creerAbonnementDirect !== 'function') dit(false, 'H. creerAbonnementDirect absent');
  else {
    const envois = [];
    let prefsServies = 'Enable';
    const E = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay.js')).href);
    const ab = TR.creerAbonnementDirect({
      jeton: async () => ({ ok: true, token: 'jeton-v1' }),
      tradingCall: async (t, appel, inner) => { envois.push({ appel, inner }); if (appel === 'GetNotificationPreferences') return { ok: true, ack: 'Success', xml: `<GetNotificationPreferencesResponse>${['FixedPriceTransaction', 'AuctionCheckoutComplete', 'BestOffer', 'AskSellerQuestion'].map((e) => `<NotificationEnable><EventType>${e}</EventType><EventEnable>${prefsServies}</EventEnable></NotificationEnable>`).join('')}</GetNotificationPreferencesResponse>` }; return { ok: true, ack: 'Success', xml: '<Ack>Success</Ack>' }; },
      identiteEbay: async () => ({ cle: CLE1, pseudo: 'vendeur_un' }),
      lireDonnee: E.lireDonnee, modifierDonnee: E.modifierDonnee, lireComptes: E.lireComptes, comptesActifs: E.comptesActifs, urlDirect: () => 'https://vrm.center/api/ebay-direct',
    });
    const ctx = { owner: V1, compte: { cle: '', principal: true, suffixe: '' } };
    let x = await ab.regler({ actif: true }, ctx);
    dit(x.status === 400 && envois.length === 0, 'H. sans SA confirmation ⇒ 400, rien envoyé à eBay');
    // Un AUTRE vendeur avait ce compte eBay : sa route est remplacée.
    ligne(NEUTRE, 'ebay_direct_routes').data.routes['k:' + CLE1] = { owner: V2, cle: CLE1, pseudo: 'vendeur_un', at: 1 };
    x = await ab.regler({ actif: true, confirme: true }, ctx);
    const set = envois.find((e) => e.appel === 'SetNotificationPreferences');
    dit(x.status === 200 && x.body.relu === true, 'H. activé ⇒ 200, relu chez eBay', JSON.stringify(x.body));
    dit(!!set && /<ApplicationURL>https:\/\/vrm\.center\/api\/ebay-direct<\/ApplicationURL>/.test(set.inner) && /<ApplicationEnable>Enable<\/ApplicationEnable>/.test(set.inner), 'H. l\'adresse de VRM posée chez eBay');
    dit(!!set && ['FixedPriceTransaction', 'AuctionCheckoutComplete', 'BestOffer', 'AskSellerQuestion'].every((e) => new RegExp(`<EventType>${e}</EventType><EventEnable>Enable</EventEnable>`).test(set.inner)), 'H. les 4 événements « Enable »');
    const rt = ligne(NEUTRE, 'ebay_direct_routes').data.routes;
    dit(rt['k:' + CLE1] && rt['k:' + CLE1].owner === V1 && rt['u:vendeur_un'].owner === V1 && rt['k:' + CLE2].owner === V2, 'H. la route est écrite chez le NEUTRE, à CE vendeur ; les autres routes restent');
    envois.length = 0; prefsServies = 'Disable';
    x = await ab.regler({ actif: false, confirme: true }, ctx);
    const set2 = envois.find((e) => e.appel === 'SetNotificationPreferences');
    dit(x.status === 200 && !!set2 && !/ApplicationDeliveryPreferences/.test(set2.inner) && /<EventEnable>Disable<\/EventEnable>/.test(set2.inner), 'H. coupé ⇒ « Disable » pour CE compte, jamais l\'application entière');
    const rt2 = ligne(NEUTRE, 'ebay_direct_routes').data.routes;
    dit(!rt2['k:' + CLE1] && !rt2['u:vendeur_un'] && rt2['k:' + CLE2], 'H. sa route retirée, les autres gardées');
    // Le compte absent du registre ⇒ refus, rien envoyé.
    envois.length = 0;
    const ab2 = TR.creerAbonnementDirect({ jeton: async () => ({ ok: true, token: 't' }), tradingCall: async (t, a) => { envois.push(a); return { ok: true, ack: 'Success', xml: '' }; }, identiteEbay: async () => ({ cle: 'bbbbbbbbbbbbbbbb', pseudo: 'x' }),
      lireDonnee: E.lireDonnee, modifierDonnee: E.modifierDonnee, lireComptes: E.lireComptes, comptesActifs: E.comptesActifs, urlDirect: () => 'https://vrm.center/api/ebay-direct' });
    x = await ab2.regler({ actif: true, confirme: true }, ctx);
    dit(x.status === 409 && envois.length === 0, 'H. compte pas dans SON registre ⇒ 409, rien envoyé à eBay', String(x.status));
  }
  dit(appelsEbay.length === 0, 'Aucune requête vers eBay pendant la réception', appelsEbay.join(','));

  // R. À DÉFAUT DU DIRECT : la relecture rapprochée (api/_lib/ebay-veille.js `passerComptes`, exécutée).
  let VE = null; try { VE = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-veille.js')).href); } catch (_) {}
  if (!VE || typeof VE.passerComptes !== 'function') dit(false, 'R. la relecture rapprochée existe (passerComptes)');
  else {
    const A = { principal: true, cle: CLE1, suffixe: '' }, B = { cle: CLE2, suffixe: '_2' }, C = { cle: 'cccccccccccccccc', suffixe: '_3' };
    const direct = { abonnements: { principal: { actif: true, at: 1 }, [CLE2]: { actif: false, at: 2 } } };
    const relus = [];
    const passer = async (c) => { relus.push(c.cle); return { commandes: true, poussees: 0 }; };
    let out = await VE.passerComptes({ comptes: [A, B, C], passer, rapide: true, direct });
    dit(relus.join() === [CLE2, 'cccccccccccccccc'].join() && out[0].raison === 'direct', 'R. 15 min : le compte EN DIRECT est sauté, les autres (coupé, jamais abonné) sont relus', relus.join());
    relus.length = 0;
    await VE.passerComptes({ comptes: [A, B, C], passer, rapide: true, direct: undefined });
    dit(relus.length === 3, 'R. état du direct PAS LU ⇒ tous relus (« pas su » ne vaut pas « en direct »)', String(relus.length));
    relus.length = 0;
    await VE.passerComptes({ comptes: [A, B, C], passer, rapide: false, direct });
    dit(relus.length === 3, 'R. la veille de l\'heure relit TOUS les comptes, en direct compris (le filet)', String(relus.length));
    relus.length = 0;
    let places = 1;
    out = await VE.passerComptes({ comptes: [B, C], passer, rapide: true, direct: null, quota: () => places-- > 0 });
    dit(relus.length === 1 && out[1].raison === 'quota', 'R. au-delà du quota du passage ⇒ le compte attend l\'heure (dit « quota »)', relus.join());
    dit(VE.compteEnDirect({ abonnements: { principal: { actif: 'true' } } }, A) === false && VE.compteEnDirect(null, A) === false, 'R. « en direct » seulement sur un actif:true lu');
    const wf = path.join(RACINE, '.github/workflows/ebay-veille-rapide.yml');
    const y = fs.existsSync(wf) ? fs.readFileSync(wf, 'utf8') : '';
    const sr = fs.readFileSync(path.join(RACINE, 'api/ship-reminders.js'), 'utf8');
    // (12 déc., crons-supabase) La cadence vit dans la base (pg_cron `vrm-ebayveille`, migration 061) ; GitHub en garde.
    const m061p = path.join(RACINE, 'supabase/migrations/061-crons-supabase.sql');
    const m061 = fs.existsSync(m061p) ? fs.readFileSync(m061p, 'utf8') : '';
    dit(/cron\.schedule\('vrm-ebayveille', '8,38,53 \* \* \* \*', \$\$select vrm_cron\.appeler\('\/api\/ship-reminders\?moment=ebayveille'/.test(m061) && /moment=ebayveille/.test(y) && /moment === 'ebayveille'/.test(sr) && /passageVeilleEbay\(\{ rapide: true \}\)/.test(sr),
      'R. pg_cron appelle la relecture rapprochée aux minutes 8, 38, 53 (23 = la veille de l\'heure) ; GitHub en garde');
  }
}

// ── M. LES MUTATIONS ────────────────────────────────────────────────────────
const MUTATIONS = [
  ['signature non exigée', "if (!v.ok) return rep(412", "if (false) return rep(412"],
  ['écriture ratée acquittée', "if (w !== true || !choix) return rep(503", "if (!choix) return rep(503"],
  ['doublon non reconnu', "if (vus[k]) return { doublon: true };", ''],
  ['routage par le pseudo d\'abord', "if (destinataire && destinataire.eias) return ok(r['k:' + cleCompteDe(destinataire.eias)]);", ''],
  ['horodatage non vérifié', 'if (Math.abs(maintenant - t) > FENETRE_MS)', 'if (false)'],
  ['relecture rapprochée qui saute tout', "if (rapide && compteEnDirect(direct, c))", "if (rapide)", 'api/_lib/ebay-veille.js'],
  ['« pas su » pris pour « en direct »', "if (!direct || typeof direct !== 'object' || !direct.abonnements || typeof direct.abonnements !== 'object') return false;", "if (!direct || typeof direct !== 'object' || !direct.abonnements || typeof direct.abonnements !== 'object') return true;", 'api/_lib/ebay-veille.js'],
  ['le direct saute aussi la veille de l\'heure', "if (rapide && compteEnDirect(direct, c))", "if (compteEnDirect(direct, c))", 'api/_lib/ebay-veille.js'],
];
function mutations() {
  const src = path.join(__dirname, '..');
  for (const [nom, de, vers, fichier = 'api/_lib/ebay-temps-reel.js'] of MUTATIONS) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-direct-'));
    try {
      fs.cpSync(path.join(src, 'api'), path.join(dir, 'api'), { recursive: true });
      fs.symlinkSync(path.join(src, 'src'), path.join(dir, 'src'));
      fs.symlinkSync(fs.realpathSync(path.join(src, 'node_modules')), path.join(dir, 'node_modules'));
      fs.copyFileSync(path.join(src, 'package.json'), path.join(dir, 'package.json'));
      fs.mkdirSync(path.join(dir, '.github'), { recursive: true });
      fs.cpSync(path.join(src, '.github/workflows'), path.join(dir, '.github/workflows'), { recursive: true });
      const f = path.join(dir, fichier);
      const t = fs.readFileSync(f, 'utf8');
      if (!t.includes(de)) { dit(false, `M. mutation « ${nom} » introuvable`); continue; }
      fs.writeFileSync(f, t.split(de).join(vers));
      const r = spawnSync(process.execPath, [__filename, '--src', dir, '--sans-mutation'], { encoding: 'utf8', timeout: 120000 });
      const rouges = (String(r.stdout).match(/^❌/gm) || []).length;
      dit(r.status !== 0 && rouges > 0, `M. mutation « ${nom} » ⇒ l'audit passe au rouge`, `${rouges} contrôle(s) rouge(s)`);
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  }
}

main().then(() => { if (!SANS_MUTATION) mutations(); }).catch((e) => dit(false, 'l\'audit a levé', String((e && e.stack) || e).slice(0, 400))).finally(() => {
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
});
