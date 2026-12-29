// ════════════════════════════════════════════════════════════════════════════
//  LA ROUTE eBAY, EXÉCUTÉE : qui pilote QUEL compte eBay, et ce qui part chez
//  eBay quand on publie, vérifie, programme, annule ou déplace.
//        node scripts/audit-ebay-route.cjs [--src dossier]
//
//  Mesuré le 5 octobre : `/api/ebay` n'exigeait AUCUNE session, et le compte
//  eBay de Julien est connecté en production (une ligne `ebay_tokens` avec son
//  jeton de renouvellement). N'importe qui sur Internet pouvait donc lister ses
//  commandes, publier sur SON compte, ou remplacer sa connexion par la sienne.
//
//  ── CHAQUE VENDEUR SON eBAY (5 octobre, suite) ─────────────────────────────
//  Julien : « tout doit être adaptable en fonction de la personne en face ».
//  `ebay_tokens` et les lignes `ebay_*` étaient celles de L'INSTALLATION : la
//  route refusait tout autre vendeur (403), et le jour où elle l'aurait laissé
//  passer, il aurait lu les jetons de Julien. On exige maintenant, sur une base
//  cloisonnée :
//    · un vendeur B connecté relie SON eBay (le `state` signé PORTE son
//      identifiant, ses jetons sont rangés `owner = B`) ;
//    · B ne lit jamais les jetons ni les lignes de Julien : toutes ses lectures
//      sont filtrées `owner=eq.B`, et ses appels à eBay partent avec SON jeton ;
//    · un `state` falsifié (le vendeur remplacé, la signature d'un autre) est
//      refusé : aucun échange, aucun jeton rangé ;
//    · la ligne d'avant de Julien (owner = VRM_OWNER_UID) marche sans rien
//      refaire ;
//    · un abonnement coupé ⇒ 402, zéro appel eBay ;
//    · base PAS ENCORE cloisonnée ⇒ exactement comme avant (un seul jeu de
//      données, seul le propriétaire de l'installation) — rejoué dans un
//      second processus, la sonde de schéma étant mémorisée par instance.
//
//  ── LES FRAIS ET LES ERREURS (corrigés le 5 octobre) ───────────────────────
//    · les frais sont lus PAR NOM : `ListingFee` EST le total (guide Trading
//      « Fees ») — l'ancien `totalFrais` additionnait tout et doublait ;
//      absent ⇒ null (« pas su »), jamais 0 ;
//    · toutes les <Errors> sont gardées : un Warning puis une Error ⇒ c'est
//      l'Error qui est rendue.
//
//  ── LE PLANIFICATEUR (programmer · programmees · deprogrammer ·
//     reprogrammer · limites) ────────────────────────────────────────────────
//    · ce qui engage exige `confirme:true` ET une heure, un N°, un état, un
//      UUID, des frais vus valides — refusés AVANT tout appel à eBay ;
//    · ordre : relecture des annonces → vérification à blanc (SANS UUID) →
//      ajout (AVEC UUID) ; même <Item> hors <UUID> ; <ScheduleTime> UTC DANS
//      <Item> ;
//    · une paire déjà programmée / déjà en ligne (SKU) ⇒ 409, rien d'envoyé ;
//      liste illisible ⇒ 503 ;
//    · frais plus chers que vus ⇒ 409 ; frais inconnus ⇒ refus ;
//    · coupure ⇒ « incertain » ; un second envoi avec le MÊME UUID ne crée pas
//      une seconde annonce ; 488 confirmé par GetItem (même SKU) seulement ;
//    · eBay qui ignore l'heure ⇒ `enLigneMaintenant` ;
//    · GetMyeBaySelling découpé par conteneur, paginé ;
//    · annuler : la réponse d'eBay remonte telle quelle ; déplacer : refusé
//      dans la dernière heure ;
//    · limites : des nombres lus, jamais un 0 inventé.
// ════════════════════════════════════════════════════════════════════════════
process.env.VRM_EBAY_APPELS_BANC = '1';   // (22 déc.) 559 scénarios pour le même vendeur fictif : les fenêtres heure/jour d'ebay-appels.js relevées (le plafond par requête reste)
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const cp = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const NON_CLOISONNEE = process.argv.includes('--non-cloisonnee');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'le contrôle a levé : ' + String(e && e.message || e).slice(0, 160)); } };

const J = '11111111-1111-1111-1111-111111111111';   // Julien, propriétaire de l'installation
const B = '22222222-2222-2222-2222-222222222222';   // un autre vendeur
const C = '33333333-3333-3333-3333-333333333333';   // un vendeur dont l'abonnement est coupé
// Un JWT a trois morceaux : le contrôle de forme du serveur l'exige.
const EBAY_OUVERT_B = { v: false };
// (23 déc., fusion de main dans le train eBay) Le compte B ne joue le CLIENT (eBay « Bientôt ») que dans l'essai « B client » :
// partout ailleurs, la forme du train eBay (plus bas : J et B passent la porte, C reste un client) juge le cloisonnement.
const B_CLIENT = { v: false };
const JWT_J = 'eyJh.jeton-de-J.sig', JWT_B = 'eyJh.jeton-de-B.sig', JWT_C = 'eyJh.jeton-de-C.sig';

process.env.VRM_OWNER_UID = J;
process.env.EBAY_APP_ID = 'app-de-banc';
process.env.EBAY_CERT_ID = 'secret-de-banc';
process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
// La relecture différée après une révision (règle d'offre) : 20 ms au banc.
process.env.EBAY_RELECTURE_MS = '20';

const MIN = 60 * 1000, H = 60 * MIN, JOUR = 24 * H;
const iso = (t) => new Date(Math.round(t / MIN) * MIN).toISOString();

// ── LA FAUSSE BASE : des lignes (owner, id), et elle sait filtrer ────────────
// ⚠️ §6.3 : l'ancienne fausse base rendait `ebay_tokens` à QUICONQUE le
// demandait, filtre ou pas — elle ne pouvait pas voir un vendeur lire les
// jetons d'un autre. Celle-ci honore `owner=eq.` et la projection `select=`.
let lignes = [];
const remettreBase = () => { lignes = [{ owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-de-J', saved_at: 1 } }]; };
remettreBase();
const projette = (r, sel) => {
  if (!sel) return r;
  const out = {};
  for (const part of decodeURIComponent(sel).split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id' || src === 'owner') { out[alias] = r[src]; continue; }
    if (src === 'data') { out[alias] = r.data; continue; }
    let v = r.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    // `->>` rend du TEXTE chez PostgREST (un objet arrive en JSON, un booléen
    // en « true ») — la forme que lit la route (§6.3).
    if (v != null && /->>[^>]*$/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};

// ── LE FAUX eBAY : un compte par jeton (Julien et B n'ont pas le même eBay) ──
// Données INVENTÉES (le dépôt est public).
const annonce = (itemId, title, sku, prix, debut, extra) => ({ itemId, title, sku, prix, debut, ...(extra || {}) });
const ANNONCES_J = () => [
  annonce('110000000001', 'Adidas Gazelle bleu taille 40', 'VRM-22', '80.0', '2026-09-20T10:00:00.000Z', { watch: 3 }),
  annonce('110000000002', 'Nike Dunk Low panda taille 42', '', '100.0', '2026-09-21T10:00:00.000Z', { variantes: '<Variations><Variation><SKU>VAR-42</SKU></Variation></Variations>' }),
];
let ebay = {};
const remettreEbay = () => { ebay = { 'at-J': { actives: ANNONCES_J(), programmees: [], invendues: [], pagesProg: 1 }, 'at-B': { actives: [], programmees: [], invendues: [], pagesProg: 1 }, 'at-A2': { actives: [], programmees: [], invendues: [], pagesProg: 1 }, 'at-A3': { actives: [], programmees: [], invendues: [], pagesProg: 1 } }; };
// ── QUI EST DERRIÈRE CHAQUE JETON (9 octobre, plusieurs comptes eBay) ────────
// GetUser rend le compte APPELANT : son pseudo et son identifiant stable
// (EIASToken). Julien a DEUX comptes eBay (particulier `at-J`, pro `at-A2`) ;
// B a le sien. Données INVENTÉES.
const SITES_GETUSER = {};   // (26 oct.) jeton → <Site> rendu par GetUser
const IDENTITES = { 'at-J': ['julien_part', 'EIAS-JULIEN-PART-000000001'], 'at-A2': ['julien_pro', 'EIAS-JULIEN-PRO-000000002'], 'at-A3': ['julien_trois', 'EIAS-JULIEN-TROIS-00000003'], 'at-B': ['vendeur_b', 'EIAS-VENDEUR-B-0000000004'] };
remettreEbay();
let prochainId = 110000000777;
// (23 octobre) `photo` (PictureDetails/GalleryURL) et `relist`
// (ListingDetails/RelistedItemID) : seulement quand l'annonce inventée les porte —
// les annonces d'avant rendent exactement le même XML.
const itemFake = (a) => `<Item><ItemID>${a.itemId}</ItemID><Title>${a.title}</Title>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}${a.watch != null ? `<WatchCount>${a.watch}</WatchCount>` : ''}<QuantityAvailable>1</QuantityAvailable>${a.variantes || ''}<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold></SellingStatus>${a.photo ? `<PictureDetails><GalleryURL>${a.photo}</GalleryURL></PictureDetails>` : ''}<ListingDetails><StartTime>${a.debut}</StartTime>${a.fin ? `<EndTime>${a.fin}</EndTime>` : ''}${a.relist ? `<RelistedItemID>${a.relist}</RelistedItemID>` : ''}<ViewItemURL>https://www.ebay.fr/itm/${a.itemId}</ViewItemURL></ListingDetails></Item>`;
function repListe(compte, corps) {
  const veutA = /<ActiveList>/.test(corps), veutS = /<ScheduledList>/.test(corps);
  const pageS = Number((/<ScheduledList>[\s\S]*?<PageNumber>(\d+)<\/PageNumber>/.exec(corps) || [])[1] || 1);
  let x = '<?xml version="1.0" encoding="UTF-8"?><GetMyeBaySellingResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>';
  // eBay n'émet pas un conteneur vide (forme supposée, et servie ainsi exprès :
  // la route doit le lire « vide », jamais « pas su »).
  if (veutA && compte.actives.length) x += `<ActiveList><ItemArray>${compte.actives.map(itemFake).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>`;
  if (veutS && compte.programmees.length) {
    const n = compte.pagesProg, par = Math.ceil(compte.programmees.length / n);
    const page = compte.programmees.slice((pageS - 1) * par, pageS * par);
    x += `<ScheduledList><ItemArray>${page.map(itemFake).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>${n}</TotalNumberOfPages></PaginationResult></ScheduledList>`;
  }
  // (23 octobre) Les INACTIVES (`UnsoldList`), seulement si elles sont DEMANDÉES.
  // Les DEUX formes d'une liste sans entrée (non mesurées chez eBay) sont servies :
  // `mode.invendues` = 'ok' (conteneur seulement s'il y a des entrées, comme les
  // deux autres listes) · 'vide' (conteneur présent, 0 entrée) · 'autoferme'
  // (`<UnsoldList/>`) · 'absent' (jamais émis) · 'pages2' (eBay en a une 2ᵉ page).
  const veutU = /<UnsoldList>/.test(corps);
  const inv = compte.invendues || [];
  if (veutU && mode.invendues !== 'absent') {
    if (mode.invendues === 'autoferme' && !inv.length) x += '<UnsoldList/>';
    else if (inv.length || mode.invendues === 'vide' || mode.invendues === 'pages2') x += `<UnsoldList><ItemArray>${inv.map(itemFake).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>${mode.invendues === 'pages2' ? 2 : 1}</TotalNumberOfPages><TotalNumberOfEntries>${inv.length}</TotalNumberOfEntries></PaginationResult></UnsoldList>`;
  }
  return x + '</GetMyeBaySellingResponse>';
}
const XML_OK = (inner) => `<?xml version="1.0"?><R xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</R>`;
const XML_ECHEC = (errs) => `<?xml version="1.0"?><R xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack>${errs}</R>`;
const XML_WARN = (errs) => `<?xml version="1.0"?><R xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Warning</Ack>${errs}</R>`;
// (9 octobre) 5ᵉ argument facultatif : la CLASSE de l'erreur (RequestError /
// SystemError) — les appels d'avant ne changent pas.
const ERR = (code, sev, msg, params, classe) => `<Errors><ShortMessage>x</ShortMessage><LongMessage>${msg}</LongMessage><ErrorCode>${code}</ErrorCode><SeverityCode>${sev}</SeverityCode>${(params || []).map((p, i) => `<ErrorParameters ParamID="${i}"><Value>${p}</Value></ErrorParameters>`).join('')}${classe ? `<ErrorClassification>${classe}</ErrorClassification>` : ''}</Errors>`;
const XML_REFUS = XML_ECHEC(ERR('1047', 'Error', 'Cette annonce est déjà terminée. v^1.1#SECRET-QUI-FUIRAIT'));
const fee = (n, v) => `<Fee><Name>${n}</Name><Fee currencyID="EUR">${v}</Fee></Fee>`;
const ELIGIBLE = '110000000002';
let mode = {};
// (11 nov.) 450 commandes inventées sur 600 jours, avec un acheteur et une adresse (qui ne doivent PAS être gardés).
const HISTO = Array.from({ length: 450 }, (_, i) => ({ orderId: 'H-' + String(i).padStart(4, '0'), creationDate: new Date(Date.now() - 3600000 - i * (600 / 450) * 86400000).toISOString(),
  orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', buyer: { username: 'acheteur_' + i, buyerRegistrationAddress: { fullName: 'Nom Inventé' } },
  paymentSummary: { totalDueSeller: { value: '50.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '6.00', currency: 'EUR' },
  fulfillmentStartInstructions: [{ shippingStep: { shipTo: { fullName: 'Nom Inventé', contactAddress: { addressLine1: '1 rue Inventée' } }, shippingCarrierCode: 'X' } }],
  lineItems: [{ lineItemId: 'L' + i, sku: 'VRM-' + (i + 1), legacyItemId: String(110000100000 + i), title: 'Paire ' + i }] }));
const HISTO_JOURNAL = [];
const uuidsVus = new Map();       // UUID déjà utilisé → ItemID (comme eBay : 488)
// La règle d'offre d'une annonce, avant la dernière révision (« ancien-puis-nouveau »).
const avantRevision = new Map();
let ecrituresOffres = 0, getEnVol = 0, maxGetEnVol = 0;
const remettre = () => { mode = { liste: 'ok', commandes: 'ok', eligibles: 'ok', envoi: 'ok', trading: 'ok', verif: 'ok', add: 'ok', end: 'ok', revise: 'ok', priv: 'ok', getitem: 'ok', mainKo: false, journalKo: false, listingsKo: false, getuser: 'ok', listeKoPour: '', comptesKo: false,
  regle: 'ok', getitemApres: '', prix: 'efface', offresKo: false, offresEcritureKo: false, offresEcritureKoApres: false, getitemKoPour: '', getitemLent: false, invendues: 'ok' }; remettreEbay(); /* (23 nov.) le journal des offres envoyées (48 h) ne survit pas d'un cas à l'autre */ lignes = lignes.filter((r) => !/^ebay_offres_envoyees/.test(r.id)); uuidsVus.clear(); avantRevision.clear(); ecrituresOffres = 0; getEnVol = 0; maxGetEnVol = 0; };
remettre();
// ── LA RÈGLE D'OFFRE CHEZ LE FAUX eBAY (9 octobre) ──────────────────────────
// Une annonce peut porter `regle: { actives: true|false|null, accepte, refuse,
// offresFaites }`, un `type` (défaut FixedPriceItem), un `statut` (défaut
// Active), une `devise` (défaut EUR). GetItem rend une annonce COMPLÈTE au
// compte qui la possède (seuils compris) ; à un AUTRE compte, sans les seuils
// (doc eBay : seul le vendeur les voit).
const ouEst = (id) => { for (const [jeton, c] of Object.entries(ebay)) { const a = [...c.actives, ...c.programmees].find((x) => x.itemId === id); if (a) return { jeton, a }; } return null; };
const regleDe = (a) => a.regle || (a.regle = { actives: false, accepte: null, refuse: null, offresFaites: null });
function itemComplet(a, avecSeuils, sansBestOffer, rg) {
  const r = rg || regleDe(a); const dev = a.devise || 'EUR';
  const bo = (sansBestOffer || r.actives === null) ? '' : `<BestOfferDetails><BestOfferEnabled>${r.actives ? 'true' : 'false'}</BestOfferEnabled>${r.offresFaites != null ? `<BestOfferCount>${r.offresFaites}</BestOfferCount>` : ''}</BestOfferDetails>`;
  const seuils = avecSeuils ? `${r.accepte != null ? `<BestOfferAutoAcceptPrice currencyID="${dev}">${r.accepte}</BestOfferAutoAcceptPrice>` : ''}${r.refuse != null ? `<MinimumBestOfferPrice currencyID="${dev}">${r.refuse}</MinimumBestOfferPrice>` : ''}` : '';
  return `<Item><ItemID>${a.itemId}</ItemID>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<Quantity>${a.quantity ?? 1}</Quantity><ListingType>${a.type || 'FixedPriceItem'}</ListingType><Currency>${dev}</Currency><StartPrice currencyID="${dev}">${a.prix}</StartPrice>`
    + `<SellingStatus><CurrentPrice currencyID="${dev}">${a.prix}</CurrentPrice><ConvertedCurrentPrice currencyID="EUR">1.0</ConvertedCurrentPrice><QuantitySold>${a.sold ?? 0}</QuantitySold><ListingStatus>${a.statut || 'Active'}</ListingStatus></SellingStatus>`
    + bo + `<ListingDetails><StartTime>${a.debut}</StartTime>${a.fin ? `<EndTime>${a.fin}</EndTime>` : ''}${seuils}</ListingDetails><Description>x</Description></Item>`;
}
const baliseA = (s, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([^<]*)</' + t + '>').exec(s || ''); return m ? m[1] : null; };

const journal = [];       // ce qui part chez eBay, ce qui s'écrit en base, avec quel jeton
let seq = 0;              // numéro d'ordre commun (base + eBay) : « le marqueur AVANT la révision »
const rep = (corps, status = 200) => new Response(status === 204 ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
const balise = (s, t) => (new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
global.fetch = async (url, opts = {}) => {
  const u = String(url);
  const m = (opts.method || 'GET').toUpperCase();
  const h = opts.headers || {};
  // (22 déc., Julien : eBay « Bientôt » pour les clients — api/_lib/plateformes-ouvertes.js) L'accès de la session (`vrm_acces`) :
  // B est un CLIENT (eBay fermé) tant que `EBAY_OUVERT_B.v` est faux ; les essais d'isolement des jetons le jouent sur un compte
  // où eBay est ouvert (le propriétaire de son installation) — l'isolement reste jugé, la porte « Bientôt » l'est ici et dans
  // audit-plateformes-bientot.
  if (B_CLIENT.v && /\/rest\/v1\/rpc\/vrm_acces(\?|$)/.test(u)) {
    const a = String((h.Authorization || h.authorization) || '');
    return rep({ proprietaire: a === 'Bearer ' + JWT_J || (a === 'Bearer ' + JWT_B && EBAY_OUVERT_B.v), obligatoire: false });
  }
  if (u.includes('/auth/v1/user')) {
    const a = String((h.Authorization || h.authorization) || '');
    if (a === 'Bearer ' + JWT_J) return rep({ id: J, email: 'j@exemple.test' });
    if (a === 'Bearer ' + JWT_B) return rep({ id: B, email: 'b@exemple.test' });
    if (a === 'Bearer ' + JWT_C) return rep({ id: C, email: 'c@exemple.test' });
    return rep({ msg: 'invalid' }, 401);
  }
  if (u.includes('ebay.com')) {
    const appel = h['X-EBAY-API-CALL-NAME'] || '';
    const jeton = h['X-EBAY-API-IAF-TOKEN'] || String(h.Authorization || '').replace(/^Bearer\s+/, '') || '';
    const corps = String(opts.body || '');
    journal.push({ ou: 'ebay', m, u: u.replace(/\?.*$/, ''), appel, corps, jeton, marche: h['X-EBAY-C-MARKETPLACE-ID'] || '', site: h['X-EBAY-API-SITEID'] || '', url: u, seq: ++seq });
    if (u.includes('/identity/v1/oauth2/token')) {
      // Le jeton d'accès dépend du refresh_token : c'est ce qui montre QUEL
      // compte eBay sert chaque appel.
      const rt = decodeURIComponent((/refresh_token=([^&]*)/.exec(corps) || [])[1] || '');
      const code = decodeURIComponent((/code=([^&]*)/.exec(corps) || [])[1] || '');
      if (/grant_type=authorization_code/.test(corps)) {
        // Chaque code dit QUEL compte eBay vient de consentir (son jeton d'accès).
        const PAR_CODE = { 'code-de-B': ['rt-de-B', 'at-B'], 'code-A2': ['rt-A2', 'at-A2'], 'code-A3': ['rt-A3', 'at-A3'], 'code-J-part': ['rt-neuf-de-J', 'at-J'] };
        const [rtn, atn] = PAR_CODE[code] || ['rt-neuf-de-J', 'at-neuf'];
        return rep({ access_token: atn, expires_in: 7200, refresh_token: rtn, refresh_token_expires_in: 47304000 });
      }
      if (rt === 'rt-de-J' || rt === 'rt-neuf-de-J') return rep({ access_token: 'at-J', expires_in: 7200 });
      if (rt === 'rt-de-B') return rep({ access_token: 'at-B', expires_in: 7200 });
      if (rt === 'rt-A2') return rep({ access_token: 'at-A2', expires_in: 7200 });
      if (rt === 'rt-A3') return rep({ access_token: 'at-A3', expires_in: 7200 });
      return rep({ error: 'invalid_grant' }, 400);
    }
    if (u.includes('/ws/api.dll')) {
      const xml=s=>new Response(s.replace(/<R(?=\s|>)/,'<'+appel+'Response').replace(/<\/R>/,'</'+appel+'Response>'),{status:200,headers:{'content-type':'text/xml'}});
      const compte = ebay[jeton] || { actives: [], programmees: [], invendues: [], pagesProg: 1 };
      if (appel === 'GetUser') {
        const idn = IDENTITES[jeton];
        if (mode.getuser === 'ko' || !idn) return xml(mode.getuser === 'ko' ? XML_REFUS : XML_OK(''));
        return xml(XML_OK(`<User><UserID>${idn[0]}</UserID><EIASToken>${idn[1]}</EIASToken><Status>Confirmed</Status>${SITES_GETUSER[jeton] ? `<Site>${SITES_GETUSER[jeton]}</Site>` : ''}</User>`));
      }
      // (9 déc.) l'option « en rupture de stock » du vendeur : servie seulement quand le banc la demande (sinon absente : pas sue).
      if (appel === 'GetUserPreferences') return xml(XML_OK(mode.rupture ? `<OutOfStockControlPreference>${mode.rupture}</OutOfStockControlPreference>` : ''));
      if (appel === 'GetMyeBaySelling') {
        if (mode.liste === 'ko' || (mode.listeKoPour && mode.listeKoPour === jeton)) return xml(XML_REFUS);
        if (mode.liste === 'reseau') throw new Error('ECONNRESET');
        return xml(repListe(compte, corps));
      }
      if (appel === 'GetItem') {
        const id = balise(corps, 'ItemID');
        if (mode.getitem === 'autre') return xml(XML_OK(`<Item><ItemID>${id}</ItemID><SKU>VRM-999</SKU><ListingDetails><StartTime>2026-11-01T10:00:00.000Z</StartTime></ListingDetails></Item>`));
        // (9 octobre) Les GetItem qui SUIVENT une révision de la règle d'offre.
        const apres = avantRevision.get(id);
        if (mode.getitemLent) { getEnVol++; maxGetEnVol = Math.max(maxGetEnVol, getEnVol); await new Promise((ok) => setTimeout(ok, 5)); getEnVol--; }
        if (apres && mode.getitemApres === 'ko') return xml(XML_REFUS);
        if (mode.getitem === 'ko' || (mode.getitemKoPour && mode.getitemKoPour === id)) return xml(XML_REFUS);
        if (mode.getitem === 'reseau') throw new Error('ECONNRESET');
        if (mode.getitem === 'sansdebut') { const o0 = ouEst(id); return xml(XML_OK(`<Item><ItemID>${id}</ItemID>${o0 && o0.a.sku ? `<SKU>${o0.a.sku}</SKU>` : ''}<Description>x</Description></Item>`)); }
        if (mode.getitem === 'tronque') return xml(XML_OK(`<Item><ItemID>${id}</ItemID><Description>x</Description></Item>`));
        const ou = ouEst(id);
        if (!ou) return xml(XML_OK('<Item><Description>x</Description></Item>'));
        let rg = null;
        if(apres && mode.getitemApres==='toujours-ancien')rg=apres.regle;
        if (apres && mode.getitemApres === 'ancien-puis-nouveau' && !apres.servi) { apres.servi = true; rg = apres.regle; }
        const sansBo = mode.getitem === 'sans-bestoffer' || (!!apres && mode.getitemApres === 'sans-bestoffer');
        const item=itemComplet(ou.a,ou.jeton===jeton,sansBo,rg);return xml(XML_OK(mode.getitem==='description-piegee'?item.replace('<Description>x</Description>','').replace('</ItemID>','</ItemID><Description><![CDATA[<SellingStatus><CurrentPrice currencyID="EUR">0.01</CurrentPrice></SellingStatus><ListingDetails><BestOfferAutoAcceptPrice currencyID="EUR">0.01</BestOfferAutoAcceptPrice></ListingDetails>]]></Description>'):item));
      }
      if (appel === 'VerifyAddFixedPriceItem') {
        if (mode.verif === 'refus') return xml(XML_ECHEC(ERR('21916672', 'Error', 'La photo est trop petite.')));
        const prog = /<ScheduleTime>/.test(corps);
        const sched = prog ? '0.2' : '0.0';
        if (mode.verif === 'sansTotal') return xml(XML_OK(`<Fees>${fee('InsertionFee', '0.0')}${fee('SchedulingFee', sched)}</Fees>`));
        const tot = mode.verif === 'cher' ? '0.55' : (prog ? '0.2' : '0.0');
        const ins = mode.verif === 'cher' ? '0.35' : '0.0';
        return xml(XML_OK(`<Fees>${fee('BoldFee', '0.0')}${fee('InsertionFee', ins)}${fee('ListingFee', tot)}${fee('SchedulingFee', sched)}${fee('SubtitleFee', '0.0')}</Fees>`));
      }
      if (appel === 'AddFixedPriceItem') {
        if (mode.trading === 'reseau') throw new Error('ECONNRESET');
        if (mode.trading === 'refus') return xml(XML_REFUS);
        if (mode.add === 'deuxErreurs') return xml(XML_ECHEC(ERR('21917091', 'Warning', 'Le titre est long, il sera peut-être coupé.') + ERR('21916672', 'Error', 'La catégorie ne convient pas à cet objet.')));
        const uuid = balise(corps, 'UUID');
        if (uuid && uuidsVus.has(uuid)) {
          const id0 = uuidsVus.get(uuid);
          return xml(XML_ECHEC(ERR('488', 'Error', `The specified UUID has already been used; ListedByRequestAppId=1, item ID=${id0}.`, [id0])));
        }
        const id = String(prochainId++);
        const quand = balise(corps, 'ScheduleTime');
        const debut = mode.add === 'maintenant' || !quand ? iso(Date.now()) : (mode.add === 'decale' ? iso(Date.parse(quand) + 15 * MIN) : quand);
        const a = annonce(id, balise(corps, 'Title'), balise(corps, 'SKU'), balise(corps, 'StartPrice'), debut, { fin: iso(Date.parse(debut) + 30 * JOUR) });
        // (9 octobre) Une annonce créée AVEC sa règle d'offre la garde.
        if (/<BestOfferEnabled>true<\/BestOfferEnabled>/.test(corps)) a.regle = { actives: true, accepte: baliseA(corps, 'BestOfferAutoAcceptPrice'), refuse: baliseA(corps, 'MinimumBestOfferPrice'), offresFaites: null };
        if (quand && mode.add !== 'maintenant') compte.programmees.push(a); else compte.actives.push(a);
        if (uuid) uuidsVus.set(uuid, id);
        // Le réseau tombe APRÈS qu'eBay a créé l'annonce : la réponse se perd.
        if (mode.add === 'reseau-apres') throw new Error('ECONNRESET');
        // La passerelle d'eBay répond 503 en HTML APRÈS avoir créé l'annonce :
        // aucun <Ack>, eBay n'a rien dit de ce qu'il a fait (revue du 6 octobre).
        if (mode.add === '503-apres') return new Response('<html><body>503 Service Unavailable</body></html>', { status: 503, headers: { 'content-type': 'text/html' } });
        if (mode.add === '488') return xml(XML_ECHEC(ERR('488', 'Error', `The specified UUID has already been used; ListedByRequestAppId=1, item ID=${id}.`, [id])));
        return xml(XML_OK(`<ItemID>${id}</ItemID><StartTime>${a.debut}</StartTime><EndTime>${a.fin}</EndTime><Fees>${fee('ListingFee', quand ? '0.2' : '0.0')}</Fees>`));
      }
      if (appel === 'EndFixedPriceItem') {
        if (mode.trading === 'reseau') throw new Error('ECONNRESET');
        if (mode.trading === 'refus' || mode.end === 'refus') return xml(mode.end === 'refus' ? XML_ECHEC(ERR('1047', 'Error', 'Une annonce programmée ne peut pas être terminée par cet appel.')) : XML_REFUS);
        const id = balise(corps, 'ItemID');
        if (mode.end !== 'reste') { compte.programmees = compte.programmees.filter((x) => x.itemId !== id); compte.actives = compte.actives.filter((x) => x.itemId !== id); }
        if (mode.end === '503-apres') return new Response('<html>503</html>', { status: 503, headers: { 'content-type': 'text/html' } });
        return xml(XML_OK('<EndTime>2026-10-05T12:00:00.000Z</EndTime>'));
      }
      if (appel === 'ReviseFixedPriceItem') {
        if (mode.trading === 'reseau') throw new Error('ECONNRESET');
        if (mode.trading === 'refus') return xml(XML_REFUS);
        const id = balise(corps, 'ItemID'); const st = balise(corps, 'ScheduleTime');
        const price=baliseA(corps,'StartPrice'),quantity=balise(corps,'Quantity');
        if(price || quantity){
          const a=compte.actives.find(x=>x.itemId===id);if(!a)return xml(XML_ECHEC(ERR('21916590','Error','Objet non détenu',[],'RequestError')));
          if(price){const change=Number(a.prix)!==Number(price);a.prix=price;if(change && mode.prix==='efface' && a.regle){a.regle.accepte=null;a.regle.refuse=null;}}
          if(quantity)a.quantity=Number(quantity);
          return xml(XML_OK());
        }
        // (9 octobre) LA RÈGLE D'OFFRE : seuils, activation, champs supprimés.
        const enAcc = baliseA(corps, 'BestOfferAutoAcceptPrice'), enMin = baliseA(corps, 'MinimumBestOfferPrice'), enBo = baliseA(corps, 'BestOfferEnabled');
        const dels = []; { const re = /<DeletedField>([^<]*)<\/DeletedField>/g; let mm; while ((mm = re.exec(corps))) dels.push(mm[1]); }
        if (enAcc != null || enMin != null || enBo != null || dels.length) {
          const a0 = [...compte.actives, ...compte.programmees].find((x) => x.itemId === id);
          if (!a0) return xml(XML_ECHEC(ERR('21916590', 'Error', "Tu n'es pas le vendeur de cet objet (message inventé).", [], 'RequestError')));
          const r0 = regleDe(a0);
          avantRevision.set(id, { regle: { ...r0 }, servi: false });
          const appliquer = (partiel) => {
            if (enBo === 'true') r0.actives = true;
            if (partiel) return;
            if (enAcc != null) r0.accepte = enAcc;
            if (enMin != null && mode.regle !== 'warning-21992') r0.refuse = enMin;
            if (mode.regle === 'warning-21992') r0.refuse = null;
            if (dels.includes('Item.ListingDetails.BestOfferAutoAcceptPrice')) r0.accepte = null;
            if (dels.includes('Item.ListingDetails.MinimumBestOfferPrice')) r0.refuse = null;
          };
          const html503 = () => new Response('<html><body>503 Service Unavailable</body></html>', { status: 503, headers: { 'content-type': 'text/html' } });
          switch (mode.regle) {
            case 'refus-prix': return xml(XML_ECHEC(ERR('23004', 'Error', 'Invalid AutoAccept price. The Best Offer Auto Accept Price must be less than the Buy It Now price. Bearer at-J v^1.1#SECRET-QUI-FUIRAIT', [], 'RequestError')));
            case 'warning-21992': appliquer(); return xml(XML_WARN(ERR('21992', 'Warning', 'AutoDecline has been disabled or is no longer available.')));
            case 'warning-partiel': appliquer(true); return xml(XML_WARN(ERR('21920000', 'Warning', 'Best Offer auto accept is not supported in this category (message inventé).')));
            // eBay garde les MONTANTS mais coupe les offres : le seuil ne joue pas.
            case 'montant-sans-offres': appliquer(); r0.actives = false; return xml(XML_WARN(ERR('21920001', 'Warning', 'Best Offer is not available for this item (message inventé).')));
            case '503-apres': appliquer(); return html503();
            case '503-avant': return html503();
            case 'reseau-apres': appliquer(); throw new Error('ECONNRESET');
            case 'failure-systeme-applique': appliquer(); return xml(XML_ECHEC(ERR('10007', 'Error', 'Internal error to the application.', [], 'SystemError')));
            case 'failure-systeme': return xml(XML_ECHEC(ERR('10007', 'Error', 'Internal error to the application.', [], 'SystemError')));
            case 'failure-sans-classe': return xml(XML_ECHEC(ERR('10007', 'Error', 'Internal error to the application.')));
            case 'ignore': return xml(XML_OK());
            default: appliquer(); return xml(XML_OK());
          }
        }
        const a = compte.programmees.find((x) => x.itemId === id);
        if (st && a) a.debut = st;
        if (mode.revise === '503-apres') return new Response('<html>503</html>', { status: 503, headers: { 'content-type': 'text/html' } });
        return xml(XML_OK());
      }
      if (appel === 'ReviseInventoryStatus') {
        if (mode.trading === 'reseau') throw new Error('ECONNRESET');
        if (mode.trading === 'refus') return xml(XML_REFUS);
        if (mode.prix === 'refus-23004') return xml(XML_ECHEC(ERR('23004', 'Error', 'Invalid AutoAccept price. The Best Offer Auto Accept Price must be less than the Buy It Now price.', [], 'RequestError')));
        const id = balise(corps, 'ItemID'); const p = balise(corps, 'StartPrice');
        const a = [...compte.actives, ...compte.programmees].find((x) => x.itemId === id);
        if (a && p) {
          const change = Number(p) !== Number(a.prix);
          a.prix = p;
          // Ce qu'eBay fait des seuils quand le prix change : non documenté pour
          // cet appel — les deux issues sont servies (« efface » par défaut).
          if (change && mode.prix === 'efface' && a.regle) { a.regle.accepte = null; a.regle.refuse = null; }
        }
        return xml(XML_OK());
      }
      if (mode.trading === 'reseau') throw new Error('ECONNRESET');
      if (mode.trading === 'refus') return xml(XML_REFUS);
      return xml(XML_OK());
    }
    if (u.includes('/sell/account/v1/privilege')) {
      if (mode.priv === '403') return rep({ errors: [{ errorId: 1100 }] }, 403);
      if (mode.priv === '500') return rep({ errors: [{ errorId: 2003 }] }, 500);
      if (mode.priv === 'vide') return rep({ sellerRegistrationCompleted: true });
      return rep({ sellerRegistrationCompleted: true, sellingLimit: { amount: { currency: 'EUR', value: '500.0' }, quantity: 10 } });
    }
    if (u.includes('/sell/negotiation/v1/find_eligible_items')) {
      if (mode.eligibles === '204') return rep(null, 204);
      if (mode.eligibles === 'ko') return rep({ errors: [{ errorId: 150000, message: 'System error' }] }, 500);
      return rep({ eligibleItems: [{ listingId: ELIGIBLE }], total: 1, limit: 200, offset: 0 });
    }
    if (u.includes('/sell/negotiation/v1/send_offer_to_interested_buyers')) {
      if (mode.envoi === 'refus') return rep({ errors: [{ errorId: 150020, longMessage: 'Offre refusée par eBay. Bearer at-J v^1.1#SECRET-QUI-FUIRAIT' }] }, 400);
      return rep({ offers: [{ offerId: 'o1', offerStatus: 'PENDING' }, { offerId: 'o2', offerStatus: 'PENDING' }] });
    }
    // (11 nov., import-historique-sites) L'HISTORIQUE : une fenêtre `creationdate:[de..a]`,
    // servie depuis `HISTO` (inventé) ; plus ancienne que 2 ans ⇒ eBay refuse (400).
    if (u.includes('/sell/fulfillment/v1/order') && /filter=creationdate/.test(u)) {
      const q = new URL(u).searchParams, m = /creationdate:\[([^.]+\.\d+Z)\.\.([^\]]+)\]/.exec(q.get('filter') || '');
      HISTO_JOURNAL.push(u);
      if (!m) return rep({ errors: [{ errorId: 30700, message: 'Invalid filter' }] }, 400);
      const de = Date.parse(m[1]), a = Date.parse(m[2]);
      if (mode.histo === 'ko') return rep({ errors: [{ errorId: 2003 }] }, 500);
      if (mode.histo === 'forme') return rep({ commandes: [] });
      if (de < Date.now() - 730 * JOUR) return rep({ errors: [{ errorId: 30850, message: 'The creationdate filter range is too old.' }] }, 400);
      const dans = HISTO.filter((o) => { const t = Date.parse(o.creationDate); return t >= de && t <= a; });
      const off = Number(q.get('offset')), lim = Number(q.get('limit'));
      return rep({ orders: dans.slice(off, off + lim), total: dans.length, offset: off, limit: lim });
    }
    if (u.includes('/sell/fulfillment/v1/order')) return mode.commandes === 'ko' ? rep({ errors: [] }, 500) : rep({ orders: [{ orderId: '01-0001', lineItems: [{ sku: 'VRM-24' }] }], total: 1 });
    return rep({ orders: [], inventoryItems: [], total: 0 });
  }
  // (22 déc., lancement Vinted seul) `vrm_acces` dans SA vraie forme (un objet). La porte « bientôt » (eBay au propriétaire
  // seul) est jugée par audit-vinted-seul ; ICI, le cloisonnement ENTRE vendeurs, tel qu'il doit tenir le jour où eBay
  // s'ouvre à tous : J et B passent la porte, C (abonnement coupé) reste un client.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('/rest/v1/rpc/vrm_acces_pour')) {
    const a = String((h.Authorization || h.authorization) || '');
    return rep({ proprietaire: a !== 'Bearer ' + JWT_C, obligatoire: false });
  }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) {
    let qui = ''; try { qui = JSON.parse(opts.body || '{}').u; } catch (_) {}
    return rep(qui !== C);
  }
  if (mode.abo && u.includes('/rest/v1/abonnements')) return rep([mode.abo]);
  if (u.includes('/rest/v1/app_data')) {
    const q = decodeURIComponent(u);
    if (/select=owner&limit=1/.test(q)) return NON_CLOISONNEE ? rep({ message: 'column app_data.owner does not exist' }, 400) : rep([]);
    if (m !== 'GET') {
      let rows = []; try { rows = [].concat(JSON.parse(opts.body || '[]')); } catch (_) {}
      // Un PATCH porte `{data}` sans identifiant (il est dans l'adresse) : on le
      // journalise sous la forme d'une écriture `[{id, owner, data}]`, pour que
      // les contrôles qui cherchent « ce qui a été écrit dans ebay_offres »
      // lisent la même chose quelle que soit la forme (POST ou PATCH).
      if (m === 'PATCH') {
        const pid0 = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1], pown0 = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
        rows = rows.map((r) => ({ id: pid0, ...(pown0 ? { owner: pown0 } : {}), ...r }));
      }
      // (9 octobre) Une ÉCRITURE de `ebay_offres*` qui échoue (toujours, ou
      // après la première) : la base debout par ailleurs.
      if (rows.some((r) => /^ebay_offres/.test(String(r.id || ''))) || /[?&]id=eq\.ebay_offres/.test(q)) {
        ecrituresOffres++;
        if (mode.offresEcritureKo || (mode.offresEcritureKoApres && ecrituresOffres > 1)) { journal.push({ ou: 'base-ko', m, u: q, corps: m === 'PATCH' ? JSON.stringify(rows) : String(opts.body || ''), seq: ++seq }); return rep({ message: 'boom' }, 500); }
      }
      journal.push({ ou: 'base', m, u: q, corps: m === 'PATCH' ? JSON.stringify(rows) : String(opts.body || ''), seq: ++seq });
      // (11 octobre) LES DEUX FORMES DU COMPARER-ET-ÉCHANGER (§6.3 : servir la
      // forme que le code envoie). PATCH filtré (id, owner, `data->>rev`) : ne
      // touche que la ligne dont la version est celle LUE, rend les lignes
      // modifiées. POST SANS `on_conflict` : insertion seule, 409 si la ligne
      // existe déjà (la vraie base répond 23505).
      if (m === 'PATCH') {
        const pid = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1];
        const pown = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
        const revEq = (/[?&]data->>rev=eq\.([^&]*)/.exec(q) || [])[1];
        const revNul = /[?&]data->>rev=is\.null/.test(q);
        const corps = { data: rows[0] && rows[0].data };
        const touche = lignes.filter((x) => x.id === pid && (!pown || x.owner === pown)
          && (revNul ? (x.data == null || x.data.rev == null) : (revEq === undefined || (x.data && x.data.rev != null && String(x.data.rev) === revEq))));
        for (const x of touche) Object.assign(x, corps);
        return rep(touche.map((x) => ({ id: x.id })));
      }
      if (m === 'POST' && !/on_conflict=/.test(q)) {
        const doublon = rows.some((r) => lignes.some((x) => x.id === r.id && (NON_CLOISONNEE || x.owner === r.owner)));
        if (doublon) return rep({ code: '23505', message: 'duplicate key value violates unique constraint' }, 409);
      }
      for (const r of rows) {
        const cle = NON_CLOISONNEE ? (x) => x.id === r.id : (x) => x.id === r.id && x.owner === r.owner;
        const i = lignes.findIndex(cle);
        if (i >= 0) lignes[i] = { ...lignes[i], ...r }; else lignes.push({ ...r });
      }
      return rep('', 201);
    }
    journal.push({ ou: 'lecture', m, u: q });
    const id = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1];
    const owner = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
    const sel = (/[?&]select=([^&]*)/.exec(q) || [])[1];
    // Une lecture qui échoue, ligne par ligne (retrait automatique, 6 octobre).
    if (id === 'main' && mode.mainKo) return rep({ message: 'boom' }, 500);
    if (id === 'ebay_retraits_auto' && mode.journalKo) return rep({ message: 'boom' }, 500);
    if (id === 'ebay_listings' && mode.listingsKo) return rep({ message: 'boom' }, 500);
    if (id === 'ebay_orders' && mode.ordersKo) return rep({ message: 'boom' }, 500);   // (11 nov.) l'historique ne peut pas fusionner
    if (id === 'ebay_comptes' && mode.comptesKo) return rep({ message: 'boom' }, 500);
    if (/^ebay_offres/.test(String(id || '')) && mode.offresKo) return rep({ message: 'boom' }, 500);
    const out = lignes.filter((r) => (!id || r.id === id) && (!owner || r.owner === owner));
    return rep(out.map((r) => projette(r, sel)));
  }
  return rep({});
};
const faireRes = () => {
  const x = { code: null, corps: null, entetes: {} };
  x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; };
  x.setHeader = (k, v) => { x.entetes[String(k).toLowerCase()] = v; }; x.end = () => x; return x;
};

// ── LA RÈGLE DE L'APP (extraite d'App.jsx, exécutée) — §11 ────────────────────
function extraire(src, nom) {
  const re = new RegExp(`^(?:async )?function ${nom}\\(|^const ${nom} = `, 'm');
  const m = re.exec(src);
  if (!m) return '';
  let i = m.index, prof = 0, vuCorps = false;
  const estFn = /function/.test(m[0]);
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '(' || c === '[' || c === '{') { prof++; if (c === '{') vuCorps = true; }
    else if (c === ')' || c === ']' || c === '}') {
      prof--;
      if (estFn && vuCorps && prof === 0 && c === '}') return src.slice(m.index, i + 1);
    } else if (!estFn && c === ';' && prof === 0) return src.slice(m.index, i + 1);
  }
  return '';
}
const APP = (() => { try { return require("./_source-app.cjs").sourceAppDe(path.join(RACINE, 'src', 'App.jsx')); } catch (_) { return ''; } })();
const RA = {};
{
  const noms = ['cleNum', 'NUM_OK', 'numDeSkuEbay', 'skuEbayDe'];
  const srcs = noms.map((n) => extraire(APP, n));
  if (srcs.every(Boolean)) {
    const ctx = {}; vm.createContext(ctx);
    try { vm.runInContext(srcs.join('\n') + '\n;this.R = { cleNum, NUM_OK, numDeSkuEbay, skuEbayDe };', ctx); Object.assign(RA, ctx.R || {}); } catch (_) {}
  }
  const suf = extraire(APP, 'suffixeCompteEbay'), cle = extraire(APP, 'CLE_COMPTE_EBAY');
  if (suf && cle) { const c2 = {}; vm.createContext(c2); try { vm.runInContext(cle + '\n' + suf + '\n;this.f = suffixeCompteEbay;', c2); RA.suffixeCompteEbay = c2.f; } catch (_) {} }
}

(async () => {
  let route;
  await essaie('chargement', async () => { route = await import('file://' + path.join(RACINE, 'api', 'ebay.js')); });
  if (!route) { console.log('\n❌ audit-ebay-route : la route n\'a pas pu être chargée'); process.exit(1); }
  // (24 déc., prop. 43) Le frein PAR VENDEUR de la route (api/_lib/debit-vendeur.js, `ebay` : 120 / min) : ce banc joue des
  // centaines de scénarios pour les mêmes vendeurs fictifs dans le même processus — vidé avant chaque appel (il a son propre
  // banc : audit-debit-routes R7).
  let viderDebits = () => {}; try { viderDebits = (await import('file://' + path.join(RACINE, 'api', '_lib', 'debit-vendeur.js')))._viderDebits || viderDebits; } catch (_) {}
  const app = async (jwt, corps) => {
    viderDebits();
    journal.length = 0;
    const res = faireRes();
    await route.default({ method: 'POST', query: {}, headers: jwt ? { authorization: 'Bearer ' + jwt } : {}, body: corps }, res);
    return { code: res.code, corps: res.corps, journal: journal.slice(), entetes: res.entetes };
  };
  // Le retour d'eBay, tel que le NAVIGATEUR le fait : avec ses cookies (le
  // nonce posé par `authurl`), ou sans (le navigateur de quelqu'un d'autre).
  const retourEbay = async (query, cookie) => {
    journal.length = 0;
    const res = faireRes();
    await route.default({ method: 'GET', query: { mode: 'callback', ...query }, headers: cookie ? { cookie } : {} }, res);
    return { code: res.code, loc: res.entetes.location || '', journal: journal.slice(), cookie: String(res.entetes['set-cookie'] || '') };
  };
  // Le cookie que le navigateur renverra, lu dans le Set-Cookie d'`authurl`.
  const cookieDe = (d) => { const m = /^(vrm_ebay_etat=[^;]*)/.exec(String((d && d.entetes && d.entetes['set-cookie']) || '')); return m ? m[1] : ''; };
  let cookieB = '', cookieJ = '';
  const chezEbay = (j) => j.filter((x) => x.ou === 'ebay');
  // Ce qui part chez eBay SANS compter le renouvellement du jeton (qui ne fait
  // rien au compte) : les vrais appels au compte eBay.
  const auCompte = (j) => chezEbay(j).filter((x) => !/oauth2\/token/.test(x.u));
  const appels = (j) => auCompte(j).map((x) => x.appel || x.u.replace(/^.*\/v1\//, '')).join(',');
  const ecritJetons = (j) => j.some((x) => x.ou === 'base' && /ebay_tokens|rt-de-B|rt-neuf/.test(x.u + ' ' + x.corps));
  const sansJeton = (o) => !/at-J|at-B|rt-de-|rt-neuf|v\^1\.1#|Bearer/.test(JSON.stringify(o && o.corps || {}));
  const ecrit = (j, id) => {
    const w = j.filter((x) => x.ou === 'base' && x.corps.includes(`"id":"${id}"`));
    if (!w.length) return null;
    try { return [].concat(JSON.parse(w[w.length - 1].corps)).find((r) => r.id === id) || null; } catch (_) { return null; }
  };

  // ════ BASE PAS ENCORE CLOISONNÉE : exactement comme avant (processus fils) ══
  if (NON_CLOISONNEE) {
    await essaie('np propriétaire', async () => {
      const o = await app(JWT_J, { action: 'status' });
      // (24 déc., ebay-quota) le compteur de TOUT VRM (`ebay_tokens_quota_app`, propriétaire NEUTRE, aucun jeton) n'est pas une lecture de jetons
      const lec = o.journal.filter((x) => x.ou === 'lecture' && /ebay_tokens(?!_quota_app)/.test(x.u));
      dit(o.code === 200 && o.corps && o.corps.connected === true && lec.length && lec.every((x) => new URL(x.u).searchParams.get('owner') === 'eq.' + J),
        'schéma ancien : la lecture eBay reste filtrée sur son propriétaire', `HTTP ${o.code} · ${lec.map((x) => x.u).join(' ')}`);
    });
    await essaie('np autre vendeur', async () => {
      for (const action of ['commandessuite','sync', 'status', 'authurl', 'programmer', 'regleoffre', 'regleoffrelire']) {
        const o = await app(JWT_B, { action, confirme: true, itemId: '110000000001', accepte: 70, prixVu: 80, attendu: 'inconnu', itemIds: ['110000000001'] });
        dit(o.code === 403 && chezEbay(o.journal).length === 0,
          `base non cloisonnée : un autre vendeur ne pilote pas « ${action} » (un seul jeu de données, celui de l'installation)`, `HTTP ${o.code} · ${chezEbay(o.journal).length} appel(s) eBay`);
      }
    });
    await essaie('np plusieurs comptes', async () => {
      const a = await app(JWT_J, { action: 'authurl', ajout: true });
      const s = await app(JWT_J, { action: 'sync', compte: 'a'.repeat(16) });
      dit(a.code === 409 && s.code === 404 && chezEbay(s.journal).length === 0,
        "base non cloisonnée : un seul compte eBay, comme avant (« connecter un autre compte » refusé, un `compte` ne désigne rien)", `${a.code}/${s.code}`);
      const d = await app(JWT_J, { action: 'authurl' });
      const etat = decodeURIComponent((/[?&]state=([^&]+)/.exec((d.corps && d.corps.url) || '') || [])[1] || '');
      const r = await retourEbay({ code: 'code-A2', state: etat }, cookieDe(d));
      const getUser = chezEbay(r.journal).some((x) => x.appel === 'GetUser');
      const w = r.journal.find((x) => x.ou === 'base' && /ebay_tokens/.test(x.corps));
      dit(/ebay=connecte/.test(r.loc) && !getUser && w && /"id":"ebay_tokens"/.test(w.corps) && !r.journal.some((x) => x.ou === 'base' && /ebay_comptes/.test(x.corps)),
        'base non cloisonnée : le retour range dans ebay_tokens comme avant — ni GetUser, ni registre', `${r.loc} · GetUser=${getUser}`);
    });
    await essaie('np écriture', async () => {
      const o = await app(JWT_J, { action: 'sync' });
      const w = o.journal.find((x) => x.ou === 'base' && /ebay_listings/.test(x.corps));
      // (29 déc., revue eBay) la synchro range la liste COMPLÈTE par comparer-et-échanger (`modifierDonnee` : création
      // POST /app_data, ligne au propriétaire) : la règle tenue est la même — l'écriture porte le propriétaire de l'installation.
      dit(!!w && (/on_conflict=owner,id/.test(w.u) || /\/rest\/v1\/app_data$/.test(w.u)) && /"owner":"11111111/.test(w.corps),
        'base non cloisonnée : l\'écriture garde la forme d\'avant (VRM_OWNER_UID, cible owner,id)', w ? w.u : 'aucune écriture');
    });
    console.log(`NC ok=${ok} ko=${ko}`);
    process.exit(ko ? 1 : 0);
  }

  // ── 1. Session obligatoire ─────────────────────────────────────────────────
  const TOUTES = ['historique','commandessuite','message','offredetail','sync', 'finances', 'publish', 'revise', 'sku', 'offreinfo', 'offre', 'retirer', 'programmer', 'programmees', 'deprogrammer', 'reprogrammer', 'limites', 'regleoffre', 'regleoffrelire','commande','transporteurs','expedier','messageacheteur','messages','repondre','offresrecues','repondreoffre','modifierannonce','terminerannonce'];
  for (const action of TOUTES) {
    await essaie('sans session : ' + action, async () => {
      const o = await app('', { action, item: { title: 'x' }, itemId: '110000000001', listingId: ELIGIBLE, numero: '22', remise: 10, confirme: true, price: '10' });
      dit(o.code === 401 && chezEbay(o.journal).length === 0,
        `sans session, « ${action} » est refusé et rien ne part chez eBay`,
        `HTTP ${o.code} · ${chezEbay(o.journal).length} appel(s) eBay`);
    });
  }
  await essaie('jeton falsifié', async () => {
    const o = await app('eyJh.faux.sig', { action: 'finances' });
    dit(o.code === 401 && chezEbay(o.journal).length === 0, 'un jeton que le service d\'identité ne reconnaît pas est refusé', `HTTP ${o.code}`);
  });
  await essaie('abonnement coupé', async () => {
    for (const action of ['historique','commandessuite','status', 'sync', 'programmer', 'authurl']) {
      const o = await app(JWT_C, { action, confirme: true });
      dit(o.code === 402 && chezEbay(o.journal).length === 0,
        `un vendeur dont l'abonnement est coupé ne pilote pas « ${action} » (402, zéro appel eBay)`, `HTTP ${o.code}`);
    }
  });

  // ── 2. CHAQUE VENDEUR SON eBAY ─────────────────────────────────────────────
  await essaie('Julien, ligne d\'avant', async () => {
    remettreBase(); remettre();
    const o = await app(JWT_J, { action: 'status' });
    const lec = o.journal.filter((x) => x.ou === 'lecture' && /ebay_tokens/.test(x.u));
    dit(o.code === 200 && o.corps && o.corps.connected === true,
      "la ligne d'avant de Julien (owner = VRM_OWNER_UID) marche sans rien refaire : son compte eBay est relié", `HTTP ${o.code} ${JSON.stringify(o.corps)}`);
    dit(lec.length > 0 && lec.every((x) => /owner=eq\.11111111-1111-1111-1111-111111111111/.test(x.u)),
      'et ses jetons sont lus filtrés sur LUI (owner=eq.J), jamais « la première ligne venue »', lec.map((x) => x.u.replace(/^.*app_data/, '')).join(' '));
  });
  await essaie('B pas encore relié', async () => {
    remettreBase(); remettre();
    const s = await app(JWT_B, { action: 'status' });
    dit(s.code === 200 && s.corps && s.corps.connected === false,
      "un autre vendeur connecté voit SON état : pas de compte eBay relié (jamais celui de Julien)", `HTTP ${s.code} ${JSON.stringify(s.corps)}`);
    for (const action of ['historique','commandessuite','sync', 'sku', 'offreinfo', 'offre', 'retirer', 'programmees', 'limites']) {
      const o = await app(JWT_B, { action, itemId: '110000000001', listingId: ELIGIBLE, numero: '22', remise: 10, confirme: true, prixVu: '100' });
      const jetonJ = chezEbay(o.journal).some((x) => /rt-de-J/.test(x.corps) || x.jeton === 'at-J');
      dit(o.code === 401 && o.corps && o.corps.reason === 'not-connected' && auCompte(o.journal).length === 0 && !jetonJ,
        `B, sans eBay relié, ne pilote pas « ${action} » sur le compte de Julien : « aucun compte eBay relié », zéro appel, jamais le jeton de Julien`,
        `HTTP ${o.code} · ${o.corps && o.corps.reason} · ${auCompte(o.journal).length} appel(s) · jeton de J : ${jetonJ}`);
    }
  });
  let etatB = '', etatJ = '';
  // ⚠️⚠️ LE LIEN D'UN AUTRE (revue du 6 octobre) : B envoie SON lien de
  // consentement à Julien ; Julien accepte chez eBay ; SON navigateur revient
  // avec SON code et le state de B — mais sans le nonce de B. Rien ne doit
  // être rangé, chez personne.
  await essaie('le lien d\'un autre', async () => {
    remettreBase(); remettre();
    const d = await app(JWT_B, { action: 'authurl' });
    const etat = decodeURIComponent((/[?&]state=([^&]+)/.exec((d.corps && d.corps.url) || '') || [])[1] || '');
    const avant = JSON.stringify(lignes);
    const sansCookie = await retourEbay({ code: 'CODE-DE-LA-VICTIME', state: etat });
    const dJ = await app(JWT_J, { action: 'authurl' });
    const autreNonce = await retourEbay({ code: 'CODE-DE-LA-VICTIME', state: etat }, cookieDe(dJ));
    const n = chezEbay(sansCookie.journal).length + chezEbay(autreNonce.journal).length;
    dit(n === 0 && !ecritJetons(sansCookie.journal) && !ecritJetons(autreNonce.journal) && JSON.stringify(lignes) === avant && /ebay=erreur/.test(sansCookie.loc) && /ebay=erreur/.test(autreNonce.loc),
      'le lien de B ouvert dans le navigateur de Julien (sans le nonce de B, ou avec le sien) : aucun échange, aucun jeton rangé chez B', `${n} appel(s) eBay · ${sansCookie.loc}`);
    const jb = lignes.find((x) => x.owner === B && x.id === 'ebay_tokens');
    dit(!jb, 'et B n\'a toujours aucun eBay relié', jb ? JSON.stringify(jb.data) : 'aucun');
  });
  // (24 déc., OUVERTURE d'eBay — PLATEFORMES_POUR_TOUS = ['vinted', 'ebay']) un client relie eBay comme le propriétaire ; la porte
  // reste jugée par audit-vinted-seul et audit-plateformes-bientot sur Leboncoin et Vestiaire.
  await essaie('B client : eBay ouvert', async () => {
    remettreBase(); remettre();
    B_CLIENT.v = true;
    const d = await app(JWT_B, { action: 'authurl' });
    dit(d.code === 200 && d.corps && d.corps.ok === true && /^https:\/\/auth\.(sandbox\.)?ebay\.com\//.test(String(d.corps.url || '')), '(24 déc.) eBay ouvert : un CLIENT reçoit l’adresse de connexion eBay', `HTTP ${d.code} ${JSON.stringify(d.corps).slice(0, 160)}`);
    EBAY_OUVERT_B.v = true; B_CLIENT.v = false;
  });
  await essaie('B relie SON eBay', async () => {
    remettreBase(); remettre();
    const d = await app(JWT_B, { action: 'authurl' });
    etatB = decodeURIComponent((/[?&]state=([^&]+)/.exec((d.corps && d.corps.url) || '') || [])[1] || '');
    dit(d.code === 200 && etatB.includes(B), 'B demande la connexion : le state signé PORTE son identifiant', etatB || `HTTP ${d.code}`);
    cookieB = cookieDe(d);
    const sc = String((d.entetes || {})['set-cookie'] || '');
    dit(/^vrm_ebay_etat=[0-9a-f]{32};/.test(sc) && /HttpOnly/.test(sc) && /Secure/.test(sc) && /SameSite=Lax/.test(sc) && /Path=\/api\//.test(sc) && !(d.corps && JSON.stringify(d.corps).includes(cookieB.split('=')[1] || '§')),
      'et la demande pose un NONCE dans un cookie HttpOnly, Secure, SameSite=Lax (jamais dans la réponse lisible par la page)', sc || 'aucun cookie');
    const r = await retourEbay({ code: 'code-de-B', state: etatB }, cookieB);
    dit(/vrm_ebay_etat=;/.test(r.cookie) && /Max-Age=0/.test(r.cookie), 'le retour EFFACE le nonce (un lien, un seul retour)', r.cookie || 'cookie gardé');
    const w = r.journal.filter((x) => x.ou === 'base' && /ebay_tokens/.test(x.corps));
    let ligne = null; try { ligne = [].concat(JSON.parse((w[0] || {}).corps || '[]'))[0]; } catch (_) {}
    dit(/ebay=connecte/.test(r.loc) && ligne && ligne.owner === B && ligne.data && ligne.data.refresh_token === 'rt-de-B' && /on_conflict=owner,id/.test((w[0] || {}).u || ''),
      'au retour, les jetons de B sont rangés CHEZ B (owner = B, cible owner,id)', `${r.loc} · ${ligne ? 'owner=' + ligne.owner : 'rien rangé'}`);
    const j = lignes.find((x) => x.owner === J && x.id === 'ebay_tokens');
    dit(j && j.data.refresh_token === 'rt-de-J', 'et la connexion eBay de Julien n\'a pas bougé', j ? j.data.refresh_token : 'disparue');
  });
  await essaie('B pilote SON eBay', async () => {
    remettre();
    const o = await app(JWT_B, { action: 'sync' });
    const parti = auCompte(o.journal);
    dit(o.code === 200 && parti.length > 0 && parti.every((x) => x.jeton === 'at-B'),
      'la synchro de B part chez eBay avec SON jeton (at-B), jamais celui de Julien', parti.map((x) => x.jeton).join(','));
    const L = ecrit(o.journal, 'ebay_listings');
    dit(L && L.owner === B && L.data && Array.isArray(L.data.items) && L.data.items.length === 0,
      'et elle range SES annonces chez lui (owner = B, ses 0 annonces) — pas celles de Julien', L ? `owner=${L.owner} · ${L.data.items.length} annonce(s)` : 'rien rangé');
    const lec = o.journal.filter((x) => x.ou === 'lecture' && /app_data\?id=eq/.test(x.u));
    dit(lec.length > 0 && lec.every((x) => /owner=eq\.22222222/.test(x.u)), 'toutes les lectures de B sont filtrées sur B', lec.map((x) => x.u.replace(/^.*app_data/, '')).join(' '));
    const oJ = await app(JWT_J, { action: 'sync' });
    const LJ = ecrit(oJ.journal, 'ebay_listings');
    dit(auCompte(oJ.journal).every((x) => x.jeton === 'at-J') && LJ && LJ.owner === J && LJ.data.items.length === 2,
      'pendant ce temps, la synchro de Julien lit SON eBay et range chez LUI (2 annonces)', LJ ? `owner=${LJ.owner} · ${LJ.data.items.length}` : 'rien rangé');
  });
  await essaie('state falsifié', async () => {
    remettre();
    const d = await app(JWT_J, { action: 'authurl' });
    etatJ = decodeURIComponent((/[?&]state=([^&]+)/.exec((d.corps && d.corps.url) || '') || [])[1] || '');
    cookieJ = cookieDe(d);
    const [ts, , mac] = etatJ.split('.');
    // Le state de Julien, dont on remplace le vendeur par B : la signature ne colle plus.
    const forge = [ts, B, mac].join('.');
    const avant = JSON.stringify(lignes);
    const r1 = await retourEbay({ code: 'code-d-un-inconnu', state: forge }, cookieJ);
    const r2 = await retourEbay({ code: 'code-d-un-inconnu', state: ts + '.' + J + '.' + '0'.repeat(40) }, cookieJ);
    const r3 = await retourEbay({ code: 'code-d-un-inconnu', state: 'vrm' }, cookieJ);
    const r4 = await retourEbay({ code: 'code-d-un-inconnu' }, cookieJ);
    const n = [r1, r2, r3, r4].reduce((s, r) => s + chezEbay(r.journal).length, 0);
    dit(n === 0 && ![r1, r2, r3, r4].some((r) => ecritJetons(r.journal)) && JSON.stringify(lignes) === avant,
      'un state falsifié (vendeur remplacé, signature au hasard, « vrm », absent) : aucun échange, aucun jeton rangé chez personne', `${n} appel(s) eBay`);
  });
  await essaie('retour expiré', async () => {
    const vrai = Date.now;
    try {
      Date.now = () => vrai() + 31 * MIN;
      const o = await retourEbay({ code: 'code-de-B', state: etatB }, cookieB);
      dit(chezEbay(o.journal).length === 0, 'une demande de plus de 30 minutes ne sert plus', `${chezEbay(o.journal).length} appel(s) eBay`);
    } finally { Date.now = vrai; }
  });
  await essaie('retour valide de Julien', async () => {
    remettreBase();
    const o = await retourEbay({ code: 'code-de-julien', state: etatJ }, cookieJ);
    const w = o.journal.find((x) => x.ou === 'base' && /ebay_tokens/.test(x.corps));
    dit(/ebay=connecte/.test(o.loc) && w && /"owner":"11111111/.test(w.corps), "l'autre sens : la connexion que Julien a lui-même demandée aboutit, chez lui", o.loc);
  });

  // ── 3. CE QUI ENGAGE EXIGE `confirme:true` — vérifié AVANT eBay ────────────
  remettreBase();
  for (const [action, corps] of [['retirer', { itemId: '110000000001' }], ['offre', { listingId: ELIGIBLE, remise: 10 }],
    ['retirer', { itemId: '110000000001', confirme: 'true' }], ['offre', { listingId: ELIGIBLE, remise: 10, confirme: 1 }],
    ['programmer', { item: {}, uuid: 'A'.repeat(32), fraisVus: 0.2 }], ['deprogrammer', { itemId: '110000000001' }], ['reprogrammer', { itemId: '110000000001', scheduleTime: iso(Date.now() + 2 * JOUR) }]]) {
    await essaie('confirmation ' + action, async () => {
      remettre();
      const o = await app(JWT_J, { action, ...corps });
      dit(o.code === 400 && o.corps && o.corps.reason === 'confirmation' && chezEbay(o.journal).length === 0,
        `« ${action} » sans confirmation explicite (${JSON.stringify(corps.confirme)}) est refusé, zéro appel eBay`,
        `HTTP ${o.code} · ${o.corps && (o.corps.reason || o.corps.error)} · ${chezEbay(o.journal).length} appel(s) eBay`);
    });
  }
  // ── 4. VALIDATION : remise, identifiants, numéro — zéro appel eBay ─────────
  for (const remise of [4, 51, 10.5, '12abc', null]) {
    await essaie('remise ' + remise, async () => {
      const o = await app(JWT_J, { action: 'offre', listingId: ELIGIBLE, remise, confirme: true });
      dit(o.code === 400 && o.corps && o.corps.reason === 'remise' && chezEbay(o.journal).length === 0,
        `une remise de ${JSON.stringify(remise)} % est refusée (entre 5 et 50, entière), zéro appel eBay`, `HTTP ${o.code}`);
    });
  }
  for (const [action, corps] of [['retirer', { itemId: '12a', confirme: true }], ['retirer', { itemId: '110</ItemID><X>', confirme: true }],
    ['sku', { itemId: '1 2', numero: '22' }], ['offre', { listingId: '1;2', remise: 10, confirme: true }], ['offre', { listingId: '', remise: 10, confirme: true }],
    ['deprogrammer', { itemId: '11a', confirme: true }]]) {
    await essaie('identifiant ' + action, async () => {
      const o = await app(JWT_J, { action, ...corps });
      dit(o.code === 400 && /annonce eBay invalide/.test((o.corps && o.corps.error) || '') && chezEbay(o.journal).length === 0,
        `« ${action} » refuse un identifiant qui n'est pas que des chiffres (${JSON.stringify(corps.itemId || corps.listingId)}), zéro appel eBay`, `HTTP ${o.code}`);
    });
  }
  for (const numero of ['zz', '', 'B1234567', '1234567', 'ABCD1', null]) {
    await essaie('numéro ' + numero, async () => {
      const o = await app(JWT_J, { action: 'sku', itemId: '110000000002', numero });
      dit(o.code === 400 && o.corps && o.corps.reason === 'numero' && chezEbay(o.journal).length === 0,
        `« sku » refuse un numéro illisible (${JSON.stringify(numero)}), zéro appel eBay`, `HTTP ${o.code}`);
    });
  }
  await essaie('message trop long', async () => {
    const o = await app(JWT_J, { action: 'offre', listingId: ELIGIBLE, remise: 10, confirme: true, message: 'x'.repeat(2001) });
    dit(o.code === 400 && o.corps && o.corps.reason === 'message' && chezEbay(o.journal).length === 0, 'un message de plus de 2 000 caractères est refusé, zéro appel eBay', `HTTP ${o.code}`);
  });

  // ── 5. CE QUI PART CHEZ eBAY (publier, relier, offre, retirer) ─────────────
  await essaie('règle de l\'app chargée', async () => {
    dit(typeof RA.skuEbayDe === 'function' && typeof RA.numDeSkuEbay === 'function',
      "la règle du SKU existe dans l'app (`skuEbayDe`, `numDeSkuEbay`) et se charge", Object.keys(RA).join(',') || 'absente');
  });
  for (const numero of ['22', '007', 'b125', ' B-125 ', 'c 12', 'AB3']) {
    await essaie('sku ' + numero, async () => {
      remettre();
      const o = await app(JWT_J, { action: 'sku', itemId: '110000000002', numero });
      const a = auCompte(o.journal);
      const corps = (a[0] && a[0].corps) || '';
      const skuEnvoye = (/<SKU>([^<]*)<\/SKU>/.exec(corps) || [])[1] || '';
      const attendu = RA.skuEbayDe ? RA.skuEbayDe(numero) : '(règle de l\'app absente)';
      dit(o.code === 200 && a.length === 1 && a[0].appel === 'ReviseFixedPriceItem'
          && /<Item><ItemID>110000000002<\/ItemID><SKU>/.test(corps) && skuEnvoye === attendu && o.corps.sku === attendu,
        `« sku » ${JSON.stringify(numero)} ⇒ ReviseFixedPriceItem pose ${attendu} — la même règle que l'app`, `HTTP ${o.code} · envoyé ${skuEnvoye || '∅'}`);
      dit(!!RA.numDeSkuEbay && RA.numDeSkuEbay(skuEnvoye) === RA.cleNum(numero),
        `et l'app relit ${skuEnvoye || '∅'} comme le N°${RA.cleNum ? RA.cleNum(numero) : '?'} (aller-retour sans perte)`);
    });
  }
  await essaie('lecture stricte du SKU', async () => {
    const cas = { 'VRM-22': '22', 'vrm-b125': 'B125', 'VRM 7': '7', '12345-ABC': '', 'VRM-22X': '', 'XVRM-22': '', '22': '', 'VAR-42': '' };
    const faux = RA.numDeSkuEbay ? Object.entries(cas).filter(([s, n]) => RA.numDeSkuEbay(s) !== n) : [['(absente)', '']];
    dit(faux.length === 0, "l'app ne lit un numéro QUE dans un SKU « VRM-… » entier", faux.map(([s]) => s).join(' · '));
  });
  const item = { title: 'Nike Dunk Low panda T42', categoryId: '15709', price: '100', conditionId: '3000', photos: ['https://img.test/1.jpg'], aspects: { Marque: 'Nike' }, ebayGere: true };
  await essaie('publish avec numéro', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '401' } });
    const add = auCompte(o.journal).find((x) => x.appel === 'AddFixedPriceItem');
    dit(o.code === 200 && add && /<SKU>VRM-401<\/SKU>/.test(add.corps) && o.corps.sku === 'VRM-401', 'une paire publiée part avec son SKU VRM-401', `HTTP ${o.code}`);
  });
  await essaie('publish : rien de recopié du navigateur', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, sku: 'EVIL-1', scheduleTime: iso(Date.now() + 2 * JOUR), uuid: 'B'.repeat(32) } });
    const add = auCompte(o.journal).find((x) => x.appel === 'AddFixedPriceItem');
    dit(o.code === 200 && add && !/<SKU>/.test(add.corps) && !/<ScheduleTime>/.test(add.corps) && !/<UUID>/.test(add.corps),
      "sans numéro, aucun SKU — et un `sku`, une heure ou un UUID glissés dans `item` ne sont jamais recopiés", add ? add.corps.slice(0, 80) : 'aucun appel');
  });
  await essaie('pubverify avec numéro', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'pubverify', item: { ...item, numero: 'b7' } });
    const v = auCompte(o.journal).find((x) => x.appel === 'VerifyAddFixedPriceItem');
    dit(o.code === 200 && v && /<SKU>VRM-B7<\/SKU>/.test(v.corps), 'la vérification à blanc porte le MÊME SKU que la publication (VRM-B7)');
  });
  await essaie('publish numéro illisible', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: 'zz' } });
    dit(o.code === 400 && auCompte(o.journal).length === 0, 'un numéro de paire illisible ⇒ rien n\'est publié (pas de faux lien)', `HTTP ${o.code}`);
  });
  await essaie('offreinfo', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'offreinfo' });
    const e = auCompte(o.journal)[0] || {};
    dit(o.code === 200 && o.corps && JSON.stringify(o.corps.eligibles) === JSON.stringify([ELIGIBLE]) && /find_eligible_items/.test(e.u) && e.marche === 'EBAY_FR',
      '« offreinfo » lit find_eligible_items (marché EBAY_FR) et rend les annonces éligibles', `HTTP ${o.code}`);
    mode.eligibles = '204';
    const o2 = await app(JWT_J, { action: 'offreinfo' });
    dit(o2.code === 200 && o2.corps && Array.isArray(o2.corps.eligibles) && o2.corps.eligibles.length === 0, 'eBay répond 204 ⇒ « lu, aucune », pas une panne', `HTTP ${o2.code}`);
    mode.eligibles = 'ko';
    const o3 = await app(JWT_J, { action: 'offreinfo' });
    dit(o3.code >= 500 && o3.corps && o3.corps.ok === false && !('eligibles' in o3.corps), 'eBay en panne ⇒ « pas su » — jamais « aucun observateur »', `HTTP ${o3.code}`);
  });
  await essaie('offre éligible', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'offre', listingId: ELIGIBLE, remise: 15, confirme: true, prixVu: '100', message: 'Toujours dispo, envoi rapide.' });
    const a = auCompte(o.journal);
    const post = a.find((x) => /send_offer_to_interested_buyers/.test(x.u));
    let corps = null; try { corps = JSON.parse(post && post.corps); } catch (_) {}
    dit(o.code === 200 && o.corps && o.corps.envoyees === 2, 'une offre confirmée sur une annonce éligible part, et la réponse dit à combien de personnes', `HTTP ${o.code}`);
    // (23 nov.) Entre l'éligibilité et l'envoi, l'annonce est RELUE (GetItem : le prix vu, §2.8) — audit-ebay-offre-prix.cjs.
    const iPost = a.indexOf(post);
    dit(/find_eligible_items/.test(a[0].u) && post && post.m === 'POST' && a.slice(0, iPost).some((x) => x.appel === 'GetItem') && a.length === 3, "l'éligibilité est REVÉRIFIÉE chez eBay juste avant l'envoi (puis l'annonce relue)", a.map((x) => x.appel || x.u.split('/').pop()).join(','));
    dit(!!corps && corps.offeredItems && corps.offeredItems[0].discountPercentage === '15' && corps.allowCounterOffer === false && corps.offerDuration.value === 2, 'le corps envoyé à eBay est celui attendu (remise « 15 », 48 h, pas de contre-offre)', JSON.stringify(corps));
  });
  await essaie('offre non éligible', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'offre', listingId: '110000000099', remise: 10, confirme: true, prixVu: '100' });
    dit(o.code === 409 && !auCompte(o.journal).some((x) => /send_offer/.test(x.u)), 'une annonce non éligible ⇒ refusée, RIEN n\'est posté', `HTTP ${o.code}`);
  });
  await essaie('offre vérification en panne', async () => {
    remettre(); mode.eligibles = 'ko';
    const o = await app(JWT_J, { action: 'offre', listingId: ELIGIBLE, remise: 10, confirme: true, prixVu: '100' });
    dit(o.code >= 500 && !auCompte(o.journal).some((x) => /send_offer/.test(x.u)), "la vérification d'éligibilité échoue ⇒ RIEN n'est posté", `HTTP ${o.code}`);
  });
  await essaie('offre refusée par eBay', async () => {
    remettre(); mode.envoi = 'refus';
    const o = await app(JWT_J, { action: 'offre', listingId: ELIGIBLE, remise: 10, confirme: true, prixVu: '100' });
    dit(o.code === 400 && /Offre refusée par eBay/.test((o.corps && o.corps.error) || '') && sansJeton(o), "un refus d'eBay remonte avec SON message — sans aucun jeton dedans", `HTTP ${o.code}`);
  });
  await essaie('retirer', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    const e = auCompte(o.journal);
    dit(o.code === 200 && e.length === 1 && e[0].appel === 'EndFixedPriceItem' && /<ItemID>110000000001<\/ItemID><EndingReason>NotAvailable<\/EndingReason>/.test(e[0].corps),
      '« retirer » confirmé ⇒ EndFixedPriceItem (ItemID, raison NotAvailable), un seul appel', `HTTP ${o.code} · ${appels(o.journal)}`);
    mode.trading = 'refus';
    const o2 = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    dit(o2.code >= 400 && /déjà terminée/.test((o2.corps && o2.corps.error) || '') && sansJeton(o2), "un refus d'eBay remonte avec son message, sans jeton", `HTTP ${o2.code}`);
    mode.trading = 'reseau';
    const o3 = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    dit(o3.code === 504 && o3.corps && o3.corps.reason === 'incertain', 'eBay ne répond pas ⇒ « je ne sais pas si elle a été retirée »', `HTTP ${o3.code}`);
  });
  // L'annonce terminée sort de la liste rangée TOUT DE SUITE (revue du 6
  // octobre) : sinon l'alerte « à retirer » restait, et le retrait automatique
  // reprenait la même annonce à chaque ouverture. Lecture ratée ⇒ rien d'écrit.
  await essaie('retirer : la liste rangée suit', async () => {
    remettre(); remettreBase();
    lignes.push({ owner: J, id: 'ebay_listings', data: { items: [{ itemId: '110000000001', sku: 'VRM-22' }, { itemId: '110000000002', sku: '' }], capturedAt: 5 } });
    const o = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    const L = lignes.find((x) => x.owner === J && x.id === 'ebay_listings');
    const ids = L && L.data && Array.isArray(L.data.items) ? L.data.items.map((x) => x.itemId) : [];
    dit(o.code === 200 && o.corps.listes === true && ids.length === 1 && ids[0] === '110000000002' && L.data.capturedAt === 5,
      'après un retrait réussi, l\'annonce terminée sort de ebay_listings (les autres et la date de capture restent)', `HTTP ${o.code} · listes=${o.corps && o.corps.listes} · ${ids.join(',')}`);
    remettre(); remettreBase();
    lignes.push({ owner: J, id: 'ebay_listings', data: { items: [{ itemId: '110000000001', sku: 'VRM-22' }, { itemId: '110000000002', sku: '' }], capturedAt: 5 } });
    mode.listingsKo = true;
    const o2 = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    const ecritL = o2.journal.some((x) => x.ou === 'base' && /ebay_listings/.test(x.corps));
    dit(o2.code === 200 && o2.corps.listes === null && !ecritL, 'liste rangée illisible ⇒ le retrait est dit fait, la liste n\'est PAS réécrite depuis une lecture ratée', `listes=${o2.corps && o2.corps.listes} · écrite=${ecritL}`);
    // (17 octobre) Deux retraits qui se croisent : lire-fusionner-réécrire la
    // liste entière faisait revenir l'annonce terminée par l'autre. Latence sur
    // la base pour que les deux lectures précèdent les deux écritures.
    const f0 = global.fetch, fautesC = [];
    global.fetch = async (url, opts = {}) => { if (/ebay_listings/.test(decodeURIComponent(String(url)) + String(opts.body || ''))) await new Promise((r) => setTimeout(r, 120)); return f0(url, opts); };
    try {
      for (const ecart of [0, 60]) {
        remettre(); remettreBase();
        lignes.push({ owner: J, id: 'ebay_listings', data: { items: [{ itemId: '110000000001', sku: 'VRM-22' }, { itemId: '110000000002', sku: '' }, { itemId: '110000000003', sku: '' }], capturedAt: 5 } });
        const [a, b] = await Promise.all([
          app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true }),
          new Promise((r) => setTimeout(r, ecart)).then(() => app(JWT_J, { action: 'retirer', itemId: '110000000002', confirme: true })),
        ]);
        const L2 = lignes.find((x) => x.owner === J && x.id === 'ebay_listings');
        const ids2 = L2 && L2.data && Array.isArray(L2.data.items) ? L2.data.items.map((x) => x.itemId) : [];
        if (a.code !== 200 || b.code !== 200 || ids2.join(',') !== '110000000003') fautesC.push(`à ${ecart} ms : ${a.code}/${b.code} · reste ${ids2.join(',')}`);
      }
    } finally { global.fetch = f0; }
    dit(fautesC.length === 0, 'deux retraits simultanés : les DEUX annonces terminées sortent de ebay_listings (aucune ne revient)', fautesC.join(' ; '));
  });
  await essaie('modifier : réponse sans Ack', async () => {
    remettre(); mode.trading = 'reseau';
    const o = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '70', prixVu: '80' });
    dit(o.code === 504 && o.corps.reason === 'incertain', 'changer un prix, réseau coupé ⇒ « incertain », jamais « eBay a refusé »', `HTTP ${o.code} · ${o.corps && o.corps.error}`);
    remettre(); mode.trading = 'refus';
    const o2 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '70', prixVu: '80' });
    dit(o2.code !== 504 && o2.corps.ok === false && o2.corps.reason !== 'incertain', 'l\'autre sens : un vrai refus (Ack Failure) reste un refus', `HTTP ${o2.code}`);
  });

  // ── 5 bis. LE RETRAIT AUTOMATIQUE (proposition 8, 6 octobre) ──────────────
  //    L'interrupteur est relu PAR LA ROUTE dans SA ligne `main` ; le SKU de
  //    l'annonce est redemandé à eBay et doit être celui de la paire vendue.
  await essaie('retrait automatique', async () => {
    const fin = (o) => auCompte(o.journal).some((x) => x.appel === 'EndFixedPriceItem');
    const AUTO = { action: 'retirer', itemId: '110000000001', confirme: true, auto: true, sku: 'VRM-22', titre: 'Adidas Gazelle bleu taille 40', venduLe: '2026-10-01T10:00:00.000Z' };
    remettre(); remettreBase();
    let o = await app(JWT_J, AUTO);
    // (9 déc., décision de Julien « tu enlèves sur eBay, ou alors tu mets en pause ») jamais posé ⇒ ALLUMÉ par défaut.
    dit(o.code === 200 && fin(o), 'automatique, interrupteur jamais posé ⇒ allumé par défaut (9 déc.) : l\'option « en rupture » pas lue ⇒ l\'annonce est terminée', `HTTP ${o.code} · ${appels(o.journal)}`);
    // L'option « en rupture » LUE ⇒ quantité 0 (en pause jusqu'à SON accord), jamais la fin ; l'annonce reste dans sa liste ; notée « pause ».
    remettre(); remettreBase(); mode.rupture = 'true';
    o = await app(JWT_J, AUTO);
    const revP = auCompte(o.journal).find((x) => x.appel === 'ReviseInventoryStatus');
    const jrP = lignes.find((r) => r.id === 'ebay_retraits_auto' && r.owner === J);
    const eP = jrP && jrP.data && Array.isArray(jrP.data.items) ? jrP.data.items.find((x) => x.itemId === '110000000001') : null;
    dit(o.code === 200 && !fin(o) && revP && /<Quantity>0<\/Quantity>/.test(revP.corps) && eP && eP.mode === 'pause' && eP.quantiteAvant === 1 && eP.rupture === true,
      '[RA-pause] option « en rupture » lue ⇒ quantité 0, l\'annonce n\'est PAS terminée, le journal dit « pause » et sa quantité d\'avant', `HTTP ${o.code} · ${appels(o.journal)} · ${JSON.stringify(eP)}`);
    // Vente annulée : la remise rend SA quantité, seulement depuis une pause notée de VRM, et le journal le dit.
    const oR = await app(JWT_J, { action: 'remettreretrait', itemId: '110000000001', confirme: true });
    const revR = auCompte(oR.journal).find((x) => x.appel === 'ReviseInventoryStatus');
    const eR = (lignes.find((r) => r.id === 'ebay_retraits_auto' && r.owner === J).data.items || []).find((x) => x.itemId === '110000000001' && x.mode === 'pause');
    dit(oR.code === 200 && revR && /<Quantity>1<\/Quantity>/.test(revR.corps) && eR && eR.remisAt > 0, '[RA-remise] vente annulée ⇒ la pause de VRM est remise à SA quantité, notée « remise »', `HTTP ${oR.code} · ${appels(oR.journal)}`);
    remettre(); remettreBase(); mode.rupture = 'true';
    const oR2 = await app(JWT_J, { action: 'remettreretrait', itemId: '110000000001', confirme: true });
    dit(oR2.code >= 400 && !auCompte(oR2.journal).some((x) => x.appel === 'ReviseInventoryStatus'), '[RA-remise] aucune pause de VRM au journal ⇒ rien n\'est remis', `HTTP ${oR2.code} · ${appels(oR2.journal)}`);
    // (11 déc., lot ebay-apres-vente) [RA-pause-defaite] Le journal dit « en pause par VRM », mais la quantité a été REMISE chez
    // eBay (pause défaite, annonce révisée) : l'annonce est ACHETABLE. Avant, la route répondait « déjà fait » sans relire eBay.
    // Maintenant : la quantité est relue (GetItem) ; ≥ 1 ⇒ la pause repart ; 0 ⇒ « déjà fait », rien n'est renvoyé.
    {
      const PAUSE_VRM = { itemId: '110000000001', sku: 'VRM-22', at: 1, ou: 'Vinted', mode: 'pause', quantiteAvant: 1, rupture: true, par: 'auto' };
      for (const corps of [AUTO, { action: 'retirer', itemId: '110000000001', confirme: true, pause: true, sku: 'VRM-22', ou: 'Leboncoin' }]) {
        remettre(); remettreBase(); mode.rupture = 'true';
        lignes.push({ owner: J, id: 'ebay_retraits_auto', data: { items: [{ ...PAUSE_VRM }] } });
        const oD = await app(JWT_J, corps);
        const revD = auCompte(oD.journal).find((x) => x.appel === 'ReviseInventoryStatus');
        dit(oD.code === 200 && oD.corps.deja !== true && oD.corps.mode === 'pause' && revD && /<Quantity>0<\/Quantity>/.test(revD.corps) && auCompte(oD.journal).some((x) => x.appel === 'GetItem'),
          '[RA-pause-defaite] ' + (corps.auto ? 'automatique' : 'SON « Retirer »') + ' : journal « en pause » mais quantité 1 relue chez eBay ⇒ remise à 0 (jamais « déjà fait » sur la foi du journal)', `HTTP ${oD.code} · ${JSON.stringify(oD.corps)} · ${appels(oD.journal)}`);
        remettre(); remettreBase(); mode.rupture = 'true'; ebay['at-J'].actives[0].quantity = 0;
        lignes.push({ owner: J, id: 'ebay_retraits_auto', data: { items: [{ ...PAUSE_VRM }] } });
        const oZ = await app(JWT_J, corps);
        dit(oZ.code === 200 && oZ.corps.deja === true && oZ.corps.verifie === true && !auCompte(oZ.journal).some((x) => x.appel === 'ReviseInventoryStatus' || x.appel === 'EndFixedPriceItem'),
          '[RA-pause-defaite] quantité 0 relue ⇒ « déjà en pause », rien n\'est renvoyé', `HTTP ${oZ.code} · ${JSON.stringify(oZ.corps)} · ${appels(oZ.journal)}`);
        remettre(); remettreBase(); mode.rupture = 'true'; mode.getitemKoPour = '110000000001';
        lignes.push({ owner: J, id: 'ebay_retraits_auto', data: { items: [{ ...PAUSE_VRM }] } });
        const oK = await app(JWT_J, corps);
        const geste = auCompte(oK.journal).some((x) => x.appel === 'ReviseInventoryStatus' || x.appel === 'EndFixedPriceItem');
        dit(!geste && (corps.auto ? oK.code === 503 : (oK.code === 200 && oK.corps.deja === true && oK.corps.verifie === false)),
          '[RA-pause-defaite] quantité PAS relue ⇒ aucun geste chez eBay' + (corps.auto ? ' (l\'automatique s\'arrête avant, SKU pas su)' : ', « déjà en pause » dit non vérifié'), `HTTP ${oK.code} · ${JSON.stringify(oK.corps)} · ${appels(oK.journal)}`);
      }
    }
    mode.rupture = null;
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: false } });
    o = await app(JWT_J, AUTO);
    dit(o.code === 403 && !fin(o), 'interrupteur éteint ⇒ rien n\'est envoyé', `HTTP ${o.code}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } }); mode.mainKo = true;
    o = await app(JWT_J, AUTO);
    dit(o.code === 503 && o.corps.reason === 'reglage-pas-su' && !fin(o), 'réglage illisible ⇒ « pas su » ne vaut pas « allumé » : rien n\'est envoyé', `HTTP ${o.code}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } });
    o = await app(JWT_J, { ...AUTO, sku: '' });
    dit(o.code === 400 && !fin(o), 'automatique sans SKU de paire ⇒ refusé avant eBay', `HTTP ${o.code}`);
    mode.getitem = 'autre';
    o = await app(JWT_J, AUTO);
    dit(o.code === 409 && o.corps.reason === 'sku-change' && !fin(o), 'l\'annonce eBay ne porte plus ce SKU ⇒ 409, rien n\'est retiré (identité, §5)', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } });
    o = await app(JWT_J, AUTO);
    const ordre = auCompte(o.journal).map((x) => x.appel).filter(Boolean);
    const jr = lignes.find((r) => r.id === 'ebay_retraits_auto' && r.owner === J);
    dit(o.code === 200 && ordre.indexOf('GetItem') >= 0 && ordre.indexOf('GetItem') < ordre.indexOf('EndFixedPriceItem'), 'allumé et même SKU ⇒ eBay est relu PUIS l\'annonce est terminée', `HTTP ${o.code} · ${ordre.join(',')}`);
    dit(jr && jr.data && Array.isArray(jr.data.items) && jr.data.items[0].sku === 'VRM-22' && o.corps.journal === true, 'et le retrait est NOTÉ (il peut relire ce qui a été fait en son nom)', JSON.stringify(jr && jr.data));
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } }, { owner: J, id: 'ebay_retraits_auto', data: { items: [{ itemId: '1', sku: 'VRM-1', at: 1 }] } }); mode.journalKo = true;
    o = await app(JWT_J, AUTO);
    const jr2 = lignes.find((r) => r.id === 'ebay_retraits_auto' && r.owner === J);
    dit(o.code === 200 && o.corps.journal === false && jr2.data.items.length === 1 && jr2.data.items[0].sku === 'VRM-1', 'journal illisible ⇒ il n\'est PAS réécrit depuis le vide (son historique reste)', JSON.stringify(jr2 && jr2.data));
    // ── (31 octobre) La date de mise en ligne, relue CHEZ eBay : une annonce
    //    publiée APRÈS la vente Vinted n'est pas la paire vendue.
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } });
    o = await app(JWT_J, { ...AUTO, venduLe: '' });
    dit(o.code === 400 && o.corps.reason === 'date-vente' && !fin(o) && !auCompte(o.journal).some((x) => x.appel === 'GetItem'), '[RA-date] automatique sans date de vente ⇒ 400, rien ne part chez eBay', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } });
    o = await app(JWT_J, { ...AUTO, venduLe: '2026-09-15T10:00:00.000Z' });
    dit(o.code === 409 && o.corps.reason === 'ebay-apres-vente' && !fin(o), '[RA-date] annonce eBay mise en ligne (20/09) APRÈS la vente Vinted (15/09) ⇒ 409, rien n\'est retiré', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } }); mode.getitem = 'sansdebut';
    o = await app(JWT_J, AUTO);
    dit(o.code === 503 && o.corps.reason === 'debut-pas-su' && !fin(o), '[RA-date] eBay ne dit pas la date de mise en ligne ⇒ « pas su », rien n\'est retiré', `HTTP ${o.code} · ${appels(o.journal)}`);
    // ── (31 octobre) Deux retraits automatiques simultanés : le journal garde
    //    les DEUX lignes (avant : lire-ajouter-réécrire, la seconde effaçait la première).
    {
      const f0 = global.fetch;
      global.fetch = async (url, opts = {}) => { if (/ebay_retraits_auto/.test(decodeURIComponent(String(url)) + String(opts.body || ''))) await new Promise((r) => setTimeout(r, 120)); return f0(url, opts); };
      const fautesJ = [];
      try {
        for (const ecart of [0, 60]) {
          remettre(); remettreBase();
          ebay['at-J'].actives[1].sku = 'VRM-23';
          lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true } }, { owner: J, id: 'ebay_retraits_auto', data: { items: [{ itemId: '1', sku: 'VRM-1', at: 1 }] } });
          const [a, c] = await Promise.all([
            app(JWT_J, AUTO),
            new Promise((r) => setTimeout(r, ecart)).then(() => app(JWT_J, { ...AUTO, itemId: '110000000002', sku: 'VRM-23' })),
          ]);
          const jj = lignes.find((x) => x.owner === J && x.id === 'ebay_retraits_auto');
          const ids = jj && jj.data && Array.isArray(jj.data.items) ? jj.data.items.map((x) => x.itemId).sort().join(',') : '';
          if (a.code !== 200 || c.code !== 200 || a.corps.journal !== true || c.corps.journal !== true || ids !== '1,110000000001,110000000002') fautesJ.push(`à ${ecart} ms : ${a.code}/${c.code} journal ${a.corps && a.corps.journal}/${c.corps && c.corps.journal} · ${ids}`);
        }
      } finally { global.fetch = f0; }
      dit(fautesJ.length === 0, '[RA-journal] deux retraits automatiques simultanés : le journal garde les DEUX (et l\'ancien)', fautesJ.join(' ; '));
    }
    remettre(); remettreBase();
    o = await app(JWT_B, AUTO);
    dit(!fin(o), 'un AUTRE vendeur ne retire rien chez Julien, même en « automatique »', `HTTP ${o.code}`);
    // ── La remise à zéro des numéros (migration 013, 10 octobre) : l'annonce qui
    //    portait « VRM-22 » à la coupure est l'ANCIENNE paire (B22). La vente de
    //    la NOUVELLE 22 sur Vinted ne doit pas la retirer.
    // Le marqueur garde, PAR ANNONCE, le numéro qu'elle portait à la coupure et ce qu'il devient.
    const MK = { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00.000Z', ebayAnnonces: { 110000000001: { 22: 'B22' } }, renum: {} };
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: MK } });
    o = await app(JWT_J, AUTO);
    dit(o.code === 409 && o.corps.reason === 'sku-change' && !fin(o), 'remise à zéro : « VRM-22 » d\'une annonce d\'avant la coupure est la B22 — la vente de la NOUVELLE 22 ne la retire pas', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: MK } });
    o = await app(JWT_J, { ...AUTO, sku: 'VRM-B22' });
    dit(o.code === 200 && fin(o), 'et l\'autre sens : l\'ANCIENNE paire (B22) prouvée vendue la retire bien', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: { ...MK, ebayAnnonces: { 110000000999: { 22: 'B22' } } } } });
    o = await app(JWT_J, AUTO);
    dit(o.code === 200 && fin(o), 'une annonce mise en ligne APRÈS la coupure (absente de la liste) : « VRM-22 » est bien la nouvelle 22', `HTTP ${o.code}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: { ...MK, annule: true } } });
    o = await app(JWT_J, AUTO);
    dit(o.code === 200 && fin(o), 'remise à zéro ANNULÉE (retour arrière) : les SKU se relisent comme avant', `HTTP ${o.code}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: 'illisible{' } });
    o = await app(JWT_J, AUTO);
    dit(o.code === 503 && o.corps.reason === 'numerotation-pas-su' && !fin(o), 'marqueur illisible ⇒ « pas su » ne vaut pas « aucune coupure » : rien n\'est retiré', `HTTP ${o.code}`);
    // ── (relecture du 11 octobre) Sa forme réelle : ses annonces eBay portent un
    //    numéro PROVISOIRE donné après la coupure (« VRM-553 », devenu 3). Lu
    //    « B553 » — une paire qui n'existe pas —, la vente de la 3 ne la retirait
    //    pas (409 sku-change).
    const MK3 = { ...MK, renum: { 553: '3' }, ebayAnnonces: { 110000000001: { 553: '3' } } };
    remettre(); remettreBase(); ebay['at-J'].actives[0].sku = 'VRM-553';
    lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: MK3 } });
    o = await app(JWT_J, { ...AUTO, sku: 'VRM-3' });
    dit(o.code === 200 && fin(o), 'l\'annonce « VRM-553 » (numéro provisoire devenu 3) : la vente de la paire 3 la retire', `HTTP ${o.code} · ${appels(o.journal)}`);
    // ── Une annonce d'avant RELIÉE après la coupure à une nouvelle paire (son SKU
    //    réécrit) se lit telle quelle : la vente de l'ANCIENNE paire du même
    //    chiffre ne la termine pas (avant : « VRM-B22 » la terminait).
    remettre(); remettreBase(); ebay['at-J'].actives[0].sku = 'VRM-3';
    lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: MK } });
    o = await app(JWT_J, { ...AUTO, sku: 'VRM-B3' });
    dit(o.code === 409 && !fin(o), 'annonce reliée APRÈS la coupure (« VRM-22 » → « VRM-3 ») : la vente de la B3 ne la retire PAS', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); remettreBase(); ebay['at-J'].actives[0].sku = 'VRM-3';
    lignes.push({ owner: J, id: 'main', data: { vrm_ebay_retrait_auto: true, vrm_numerotation: MK } });
    o = await app(JWT_J, { ...AUTO, sku: 'VRM-3' });
    dit(o.code === 200 && fin(o), 'et la vente de la NOUVELLE 3 la retire', `HTTP ${o.code}`);
    remettre(); remettreBase();
  });
  // ── (relecture du 11 octobre) RELIER une annonce d'avant à la nouvelle paire
  //    du MÊME chiffre réécrirait le même SKU : plus rien ne distinguerait la
  //    nouvelle 22 de l'ancienne B22. Refusé avant eBay, avec la raison.
  await essaie('relier après la coupure', async () => {
    const MK = { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00.000Z', ebayAnnonces: { 110000000001: { 22: 'B22' } }, renum: {} };
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_numerotation: MK } });
    let o = await app(JWT_J, { action: 'sku', itemId: '110000000001', numero: '22' });
    dit(o.code === 409 && o.corps.reason === 'numero-ambigu' && !auCompte(o.journal).some((x) => x.appel === 'ReviseFixedPriceItem'),
      'relier l\'annonce « VRM-22 » d\'avant à la NOUVELLE 22 : refusé, rien n\'est envoyé à eBay', `HTTP ${o.code} · ${o.corps && o.corps.error}`);
    remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_numerotation: MK } });
    o = await app(JWT_J, { action: 'sku', itemId: '110000000001', numero: '3' });
    dit(o.code === 200 && auCompte(o.journal).some((x) => x.appel === 'ReviseFixedPriceItem'), 'la relier à une AUTRE paire (3) : envoyé', `HTTP ${o.code}`);
    remettre(); remettreBase(); mode.mainKo = true;
    o = await app(JWT_J, { action: 'sku', itemId: '110000000001', numero: '3' });
    dit(o.code === 503 && !auCompte(o.journal).some((x) => x.appel === 'ReviseFixedPriceItem'), 'numérotation illisible : rien n\'est envoyé', `HTTP ${o.code}`);
    remettre(); remettreBase();
  });
  // ── (relecture du 11 octobre) PUBLIER / PROGRAMMER lisent le marqueur.
  await essaie('publier après la coupure', async () => {
    const MK = { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00.000Z', ebayAnnonces: { 110000000001: { 22: 'B22' }, 110000000900: { 553: '3' } }, renum: { 553: '3' } };
    const base = () => { remettre(); remettreBase(); lignes.push({ owner: J, id: 'main', data: { vrm_numerotation: MK } }); };
    base();
    let o = await app(JWT_J, { action: 'publish', confirme: true, numerotation: 2, item: { ...item, numero: '22' } });
    dit(o.code === 200 && o.corps.ok === true, 'publier la NOUVELLE 22 pendant que l\'annonce d\'avant « VRM-22 » (la B22) est en ligne : elle part', `HTTP ${o.code} · ${o.corps && (o.corps.reason || o.corps.error)}`);
    base(); ebay['at-J'].actives.push(annonce('110000000900', 'Autry', 'VRM-553', '60.0', '2026-10-10T08:10:00.000Z'));
    o = await app(JWT_J, { action: 'publish', confirme: true, numerotation: 2, item: { ...item, numero: '3' } });
    dit(o.code === 409 && o.corps.reason === 'deja-en-ligne' && o.corps.itemId === '110000000900' && !auCompte(o.journal).some((x) => /AddFixed/.test(x.appel)),
      'publier la 3 pendant que « VRM-553 » (numéro provisoire devenu 3) est en ligne : 409, pas de seconde annonce', `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    base();
    o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '553' } });
    dit(o.code === 409 && o.corps.reason === 'numerotation-perimee' && chezEbay(o.journal).length === 0,
      'un écran d\'AVANT la remise à zéro (aucune version, numéro provisoire 553) : refusé, rien ne part chez eBay', `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    base();
    o = await app(JWT_J, { action: 'programmer', confirme: true, uuid: 'A'.repeat(32), fraisVus: 0.2, scheduleTime: iso(Date.now() + 2 * JOUR), item: { ...item, numero: '30' }, numerotation: 1 });
    dit(o.code === 409 && o.corps.reason === 'numerotation-perimee' && chezEbay(o.journal).length === 0, 'programmer depuis un écran d\'une autre version : refusé, rien ne part', `HTTP ${o.code}`);
    base(); mode.mainKo = true;
    o = await app(JWT_J, { action: 'publish', confirme: true, numerotation: 2, item: { ...item, numero: '30' } });
    dit(o.code === 503 && o.corps.reason === 'numerotation-pas-su' && chezEbay(o.journal).length === 0, 'numérotation illisible : rien n\'est publié', `HTTP ${o.code}`);
    remettre(); remettreBase();                        // les blocs suivants partent d'une base sans marqueur
  });

  // ── 6. LES FRAIS, PAR NOM ; LES ERREURS, TOUTES ────────────────────────────
  await essaie('frais par nom', async () => {
    remettre(); mode.verif = 'cher';
    const o = await app(JWT_J, { action: 'pubverify', item: { ...item, numero: '22' } });
    const f = (o.corps && o.corps.frais) || {};
    dit(o.code === 200 && o.corps.fees === 0.55 && f.total === 0.55 && f.insertion === 0.35,
      'les frais sont lus PAR NOM : total = ListingFee 0,55 € (tout additionner donnait 0,90 €)', `fees=${o.corps && o.corps.fees} · ${JSON.stringify({ total: f.total, insertion: f.insertion })}`);
    mode.verif = 'sansTotal';
    const o2 = await app(JWT_J, { action: 'pubverify', item: { ...item, numero: '22' } });
    dit(o2.code === 200 && o2.corps && o2.corps.fees === null && o2.corps.frais && o2.corps.frais.total === null,
      'ListingFee absent ⇒ total « pas su » (null) — jamais 0', `fees=${o2.corps && o2.corps.fees}`);
  });
  await essaie('frais de programmation', async () => {
    remettre();
    const quand = iso(Date.now() + 2 * JOUR);
    const o = await app(JWT_J, { action: 'pubverify', item: { ...item, numero: '22' }, scheduleTime: quand });
    const v = auCompte(o.journal).find((x) => x.appel === 'VerifyAddFixedPriceItem');
    dit(o.code === 200 && o.corps.frais && o.corps.frais.programmation === 0.2 && o.corps.programme === quand && v && new RegExp(`<Item>[\\s\\S]*<ScheduleTime>${quand}</ScheduleTime>[\\s\\S]*</Item>`).test(v.corps) && !/<UUID>/.test(v.corps),
      'vérifier avec une heure ⇒ <ScheduleTime> dans <Item>, frais de programmation lu par nom (0,20 €), aucun UUID', `prog=${o.corps && o.corps.frais && o.corps.frais.programmation}`);
    const o2 = await app(JWT_J, { action: 'pubverify', item: { ...item, numero: '22' }, scheduleTime: '2026-10-11 18:00' });
    dit(o2.code === 400 && o2.corps.reason === 'heure' && auCompte(o2.journal).length === 0, 'une heure mal formée à la vérification ⇒ 400, zéro appel eBay', `HTTP ${o2.code}`);
  });
  await essaie('toutes les erreurs', async () => {
    remettre(); mode.add = 'deuxErreurs';
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '23' } });
    dit(o.code >= 400 && /catégorie ne convient pas/.test((o.corps && o.corps.error) || '') && !/titre est long/.test((o.corps && o.corps.error) || ''),
      'deux <Errors> (un Warning PUIS une Error) ⇒ c\'est le message de l\'ERREUR qui est rendu', `HTTP ${o.code} · ${o.corps && o.corps.error}`);
  });

  // ── 7. PROGRAMMER ──────────────────────────────────────────────────────────
  const UUID1 = 'ABCDEF0123456789ABCDEF0123456789';
  const prog = (extra) => ({ action: 'programmer', confirme: true, uuid: UUID1, fraisVus: 0.2, scheduleTime: iso(Date.now() + 2 * JOUR), item: { ...item, numero: '30' }, ...(extra || {}) });
  for (const [nom, st] of [['format', '2026-10-11 18:00'], ['passée', iso(Date.now() - H)], ['+5 min', iso(Date.now() + 5 * MIN)], ['+22 jours', iso(Date.now() + 22 * JOUR)], ['date impossible', '2026-02-30T10:00:00.000Z']]) {
    await essaie('heure ' + nom, async () => {
      remettre();
      const o = await app(JWT_J, prog({ scheduleTime: st }));
      dit(o.code === 400 && o.corps && o.corps.reason === 'heure' && chezEbay(o.journal).length === 0, `programmer avec une heure ${nom} (${st}) ⇒ 400 « heure », zéro appel eBay`, `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    });
  }
  await essaie('programmer sans numéro', async () => {
    remettre();
    const o = await app(JWT_J, prog({ item: { ...item } }));
    dit(o.code === 400 && o.corps.reason === 'numero' && chezEbay(o.journal).length === 0, 'programmer EXIGE un N° (sans lui, une paire vendue ailleurs ne se retrouve pas) — 400, zéro appel', `HTTP ${o.code}`);
  });
  await essaie('programmer sans état', async () => {
    remettre();
    const it2 = { ...item, numero: '30' }; delete it2.conditionId;
    const o = await app(JWT_J, prog({ item: it2 }));
    dit(o.code === 400 && o.corps.reason === 'champs' && chezEbay(o.journal).length === 0 && !auCompte(o.journal).some((x) => /<ConditionID>3000/.test(x.corps)),
      "programmer sans l'état de l'objet ⇒ 400 « champs » (plus d'« Occasion » posé en silence)", `HTTP ${o.code}`);
  });
  await essaie('programmer uuid / frais vus', async () => {
    remettre();
    const o = await app(JWT_J, prog({ uuid: 'abc' }));
    const o2 = await app(JWT_J, prog({ fraisVus: undefined }));
    const o3 = await app(JWT_J, prog({ fraisVus: '0.2' }));
    dit(o.code === 400 && o.corps.reason === 'uuid' && o2.code === 400 && o2.corps.reason === 'frais-vus' && o3.code === 400 && chezEbay([...o.journal, ...o2.journal, ...o3.journal]).length === 0,
      'un UUID mal formé, ou des frais vus absents ⇒ 400, zéro appel eBay', `${o.code}/${o2.code}/${o3.code}`);
  });
  let addCorps = '', verifCorps = '';
  await essaie('programmer : l\'ordre et le corps', async () => {
    remettre();
    const p = prog({ item: { ...item, numero: 'b 125', sku: 'VRM-999' } });
    const o = await app(JWT_J, p);
    const a = auCompte(o.journal);
    const v = a.find((x) => x.appel === 'VerifyAddFixedPriceItem'), ad = a.find((x) => x.appel === 'AddFixedPriceItem');
    verifCorps = (v && v.corps) || ''; addCorps = (ad && ad.corps) || '';
    dit(o.code === 200 && o.corps.ok === true && a.map((x) => x.appel).join(',') === 'GetMyeBaySelling,VerifyAddFixedPriceItem,AddFixedPriceItem',
      'programmer ⇒ relire ses annonces, PUIS vérifier à blanc, PUIS ajouter — dans cet ordre', `HTTP ${o.code} · ${appels(o.journal)}`);
    dit(/<SKU>VRM-B125<\/SKU>/.test(addCorps) && !/VRM-999/.test(addCorps), 'le SKU vient du N° (« b 125 » ⇒ VRM-B125), jamais du `sku` du navigateur', (/<SKU>[^<]*<\/SKU>/.exec(addCorps) || ['∅'])[0]);
    const itemDe = (s) => (/<Item>[\s\S]*<\/Item>/.exec(s) || [''])[0];
    dit(/<UUID>ABCDEF0123456789ABCDEF0123456789<\/UUID>/.test(itemDe(addCorps)) && !/<UUID>/.test(verifCorps),
      "l'UUID part à l'AJOUT (dans <Item>) et jamais à la vérification");
    dit(itemDe(addCorps).replace(/<UUID>[^<]*<\/UUID>/, '') === itemDe(verifCorps),
      "la vérification et l'ajout envoient le MÊME <Item>, à l'UUID près");
    dit(new RegExp(`<Item>[\\s\\S]*<ScheduleTime>${p.scheduleTime}</ScheduleTime>[\\s\\S]*</Item>`).test(addCorps), `<ScheduleTime> part en UTC DANS <Item> (${p.scheduleTime})`);
    dit(o.corps.debut === p.scheduleTime && /^\d+$/.test(o.corps.itemId) && o.corps.enLigneMaintenant === false && o.corps.frais && o.corps.frais.programmation === 0.2,
      "la réponse rend l'ItemID et l'heure RETENUE par eBay, et les frais lus par nom", JSON.stringify({ id: o.corps.itemId, debut: o.corps.debut }));
    const lg = /<GetMyeBaySellingRequest[\s\S]*<ActiveList><Include>true<\/Include>[\s\S]*<ScheduledList><Include>true<\/Include>/.test((a[0] || {}).corps || '');
    dit(lg, 'la relecture demande les annonces EN LIGNE et PROGRAMMÉES (<ScheduledList><Include>true)');
    dit(!o.journal.some((x) => x.ou === 'base'), "programmer n'écrit rien en base (la vérité est chez eBay)");
  });
  await essaie('programmer : une paire, une annonce', async () => {
    remettre();
    ebay['at-J'].programmees.push(annonce('110000000500', 'Salomon XT-6', 'VRM-30', '120.0', iso(Date.now() + 3 * JOUR)));
    const o = await app(JWT_J, prog());
    dit(o.code === 409 && o.corps.reason === 'deja-programmee' && o.corps.itemId === '110000000500' && !auCompte(o.journal).some((x) => /Verify|AddFixed/.test(x.appel)),
      'la paire N°30 déjà PROGRAMMÉE sur eBay ⇒ 409, ni vérification ni ajout', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre();
    ebay['at-J'].actives.push(annonce('110000000501', 'Salomon XT-6', 'VRM-30', '120.0', '2026-09-01T10:00:00.000Z'));
    const o2 = await app(JWT_J, prog());
    dit(o2.code === 409 && o2.corps.reason === 'deja-en-ligne' && !auCompte(o2.journal).some((x) => /AddFixed/.test(x.appel)),
      'la paire déjà EN LIGNE sur eBay ⇒ 409 « déjà en vente », rien d\'ajouté', `HTTP ${o2.code}`);
    remettre(); mode.liste = 'ko';
    const o3 = await app(JWT_J, prog());
    dit(o3.code === 503 && o3.corps.reason === 'pas-su' && !auCompte(o3.journal).some((x) => /AddFixed|Verify/.test(x.appel)),
      'ses annonces illisibles ⇒ 503 « pas su », rien n\'est programmé', `HTTP ${o3.code}`);
    // Plus de 5 pages de programmées : la liste est INCOMPLÈTE, l'absence de la
    // paire n'est pas prouvée.
    remettre();
    for (let k = 0; k < 7; k++) ebay['at-J'].programmees.push(annonce('11000000097' + k, 'P' + k, 'VRM-6' + k, '10.0', iso(Date.now() + JOUR)));
    ebay['at-J'].pagesProg = 7;
    const o4 = await app(JWT_J, prog());
    const lectures = auCompte(o4.journal).filter((x) => x.appel === 'GetMyeBaySelling').length;
    dit(o4.code === 503 && o4.corps.reason === 'pas-su' && lectures === 5 && !auCompte(o4.journal).some((x) => /AddFixed|Verify/.test(x.appel)),
      'plus de 5 pages de programmées ⇒ liste incomplète (5 pages lues) : l\'absence n\'est pas prouvée, rien n\'est programmé', `HTTP ${o4.code} · ${lectures} page(s)`);
  });
  // « VRM-030 », « vrm-30 », « VRM 30 » (retapé dans le Seller Hub) désignent
  // la N°30 — la même lecture que l'app (revue du 6 octobre).
  await essaie('une paire, une annonce : formes du SKU', async () => {
    for (const forme of ['VRM-030', 'vrm-30', 'VRM 30', 'VRM30']) {
      remettre();
      ebay['at-J'].programmees.push(annonce('110000000510', 'Salomon XT-6', forme, '120.0', iso(Date.now() + 3 * JOUR)));
      const o = await app(JWT_J, prog());
      remettre();
      ebay['at-J'].actives.push(annonce('110000000511', 'Salomon XT-6', forme, '120.0', '2026-09-01T10:00:00.000Z'));
      const o2 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
      dit(o.code === 409 && o.corps.reason === 'deja-programmee' && o2.code === 409 && o2.corps.reason === 'deja-en-ligne' && ![o, o2].some((x) => auCompte(x.journal).some((y) => /AddFixed/.test(y.appel))),
        `une annonce sous « ${forme} » est la N°30 : programmer et publier la refusent (409), rien d'ajouté`, `programmer HTTP ${o.code} · publier HTTP ${o2.code}`);
    }
    remettre();
    ebay['at-J'].actives.push(annonce('110000000512', 'Autre', 'VRM-300', '50.0', '2026-09-01T10:00:00.000Z'));
    const o3 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
    dit(o3.code === 200 && o3.corps.ok === true, 'l\'autre sens : « VRM-300 » n\'est PAS la N°30 — la publication part', `HTTP ${o3.code}`);
  });
  // « Publier » avait AUCUNE garde : une paire déjà en vente ou programmée
  // repartait en seconde annonce (revue du 6 octobre, prouvé).
  await essaie('publier : une paire, une annonce', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '22' } });
    const n = ebay['at-J'].actives.filter((x) => x.sku === 'VRM-22').length;
    dit(o.code === 409 && o.corps.reason === 'deja-en-ligne' && n === 1 && !auCompte(o.journal).some((x) => /AddFixed/.test(x.appel)),
      'publier la N°22, déjà EN LIGNE ⇒ 409, eBay n\'a toujours qu\'une annonce VRM-22', `HTTP ${o.code} · ${n} annonce(s)`);
    remettre();
    ebay['at-J'].programmees.push(annonce('110000000777', 'Salomon XT-6', 'VRM-30', '120.0', iso(Date.now() + JOUR)));
    const o2 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
    const n2 = [...ebay['at-J'].actives, ...ebay['at-J'].programmees].filter((x) => x.sku === 'VRM-30').length;
    dit(o2.code === 409 && o2.corps.reason === 'deja-programmee' && o2.corps.itemId === '110000000777' && n2 === 1,
      'publier la N°30, PROGRAMMÉE pour demain ⇒ 409 « déjà programmée », une seule annonce VRM-30', `HTTP ${o2.code} · ${n2} annonce(s)`);
    remettre(); mode.liste = 'ko';
    const o3 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
    dit(o3.code === 503 && o3.corps.reason === 'pas-su' && !auCompte(o3.journal).some((x) => /AddFixed/.test(x.appel)),
      'ses annonces illisibles ⇒ 503 « pas su », rien n\'est publié', `HTTP ${o3.code}`);
    remettre();
    const o4 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item } });
    dit(o4.code === 200 && o4.corps.ok === true && !auCompte(o4.journal).some((x) => x.appel === 'GetMyeBaySelling'),
      'l\'autre sens : une annonce SANS N° (pas de SKU, rien à comparer) part comme avant', `HTTP ${o4.code} · ${appels(o4.journal)}`);
  });
  // Une passerelle 5xx sans <Ack> APRÈS qu'eBay a agi : « incertain », jamais
  // « refusé » (sinon le brouillon reste à republier — une seconde annonce).
  await essaie('eBay sans réponse claire', async () => {
    remettre(); uuidsVus.clear(); mode.add = '503-apres';
    const o = await app(JWT_J, prog());
    const n = ebay['at-J'].programmees.filter((x) => x.sku === 'VRM-30').length;
    dit(o.code === 504 && o.corps.reason === 'incertain' && n === 1, 'programmer : eBay crée l\'annonce puis répond 503 en HTML ⇒ 504 « incertain », jamais « refusée »', `HTTP ${o.code} · ${o.corps && o.corps.error}`);
    remettre(); mode.add = '503-apres';
    const o2 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '401' } });
    dit(o2.code === 504 && o2.corps.reason === 'incertain', 'publier : même cas ⇒ 504 « incertain »', `HTTP ${o2.code}`);
    const avecProg0 = (dans) => { remettre(); ebay['at-J'].programmees.push(annonce('110000000900', 'Salomon XT-6', 'VRM-30', '120.0', iso(Date.now() + dans))); };
    avecProg0(2 * JOUR); mode.end = '503-apres';
    const o3 = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000900', confirme: true });
    dit(o3.code === 504 && o3.corps.reason === 'incertain', 'annuler : eBay annule puis répond 503 ⇒ « incertain », jamais « eBay a refusé »', `HTTP ${o3.code}`);
    avecProg0(3 * JOUR); mode.revise = '503-apres';
    const o4 = await app(JWT_J, { action: 'reprogrammer', itemId: '110000000900', scheduleTime: iso(Date.now() + 4 * JOUR), confirme: true });
    dit(o4.code === 504 && o4.corps.reason === 'incertain', 'déplacer : même cas ⇒ « incertain »', `HTTP ${o4.code}`);
    remettre(); mode.end = '503-apres';
    const o5 = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    dit(o5.code === 504 && o5.corps.reason === 'incertain', 'retirer : même cas ⇒ « incertain »', `HTTP ${o5.code}`);
    remettre(); mode.end = 'refus';
    const o6 = await app(JWT_J, { action: 'retirer', itemId: '110000000001', confirme: true });
    dit(o6.code !== 504 && o6.corps.ok === false && o6.corps.reason !== 'incertain', 'l\'autre sens : un VRAI refus d\'eBay (Ack Failure) reste un refus', `HTTP ${o6.code}`);
  });
  await essaie('programmer : les frais', async () => {
    remettre(); mode.verif = 'cher';
    const o = await app(JWT_J, prog({ fraisVus: 0.2 }));
    dit(o.code === 409 && o.corps.reason === 'frais' && !auCompte(o.journal).some((x) => x.appel === 'AddFixedPriceItem'),
      'eBay annonce 0,55 € quand il en a vu 0,20 € ⇒ 409 « frais », AUCUN ajout', `HTTP ${o.code}`);
    remettre(); mode.verif = 'sansTotal';
    const o2 = await app(JWT_J, prog());
    dit(o2.code === 502 && o2.corps.reason === 'frais-pas-su' && !auCompte(o2.journal).some((x) => x.appel === 'AddFixedPriceItem'),
      'eBay n\'annonce pas son total ⇒ rien n\'est programmé sans connaître les frais', `HTTP ${o2.code}`);
    remettre(); mode.verif = 'refus';
    const o3 = await app(JWT_J, prog());
    dit(o3.code === 200 && o3.corps.ok === false && o3.corps.etape === 'verif' && /trop petite/.test(o3.corps.error || '') && !auCompte(o3.journal).some((x) => x.appel === 'AddFixedPriceItem'),
      'eBay refuserait à la vérification ⇒ son message remonte, rien n\'est ajouté', `HTTP ${o3.code}`);
  });
  await essaie('programmer : eBay ignore ou décale l\'heure', async () => {
    remettre(); mode.add = 'decale';
    const p = prog();
    const o = await app(JWT_J, p);
    dit(o.code === 200 && o.corps.debut === iso(Date.parse(p.scheduleTime) + 15 * MIN) && o.corps.demande === p.scheduleTime,
      "eBay retient un quart d'heure plus tard ⇒ c'est SON heure qui est rendue (`debut`), à côté de la demande", `debut=${o.corps && o.corps.debut}`);
    remettre(); mode.add = 'maintenant';
    const o2 = await app(JWT_J, prog());
    dit(o2.code === 200 && o2.corps.enLigneMaintenant === true, "eBay l'a mise en ligne TOUT DE SUITE ⇒ `enLigneMaintenant`, jamais « programmée »", `enLigneMaintenant=${o2.corps && o2.corps.enLigneMaintenant}`);
  });
  await essaie('programmer : coupure puis second envoi', async () => {
    remettre(); uuidsVus.clear(); mode.add = 'reseau-apres';
    const o = await app(JWT_J, prog());
    dit(o.code === 504 && o.corps.reason === 'incertain', 'le réseau tombe après l\'ajout ⇒ « incertain », jamais « refusée »', `HTTP ${o.code}`);
    mode.add = 'ok';
    const o2 = await app(JWT_J, prog());
    const n = ebay['at-J'].programmees.filter((x) => x.sku === 'VRM-30').length;
    dit(o2.code === 409 && o2.corps.reason === 'deja-programmee' && n === 1,
      'le second envoi trouve la paire déjà programmée (relue par SKU) ⇒ eBay n\'a qu\'UNE annonce pour elle', `HTTP ${o2.code} · ${n} annonce(s)`);
  });
  await essaie('programmer : 488', async () => {
    remettre(); uuidsVus.clear(); mode.add = '488';
    const o = await app(JWT_J, prog());
    dit(o.code === 200 && o.corps.ok === true && o.corps.deja === true && /^\d+$/.test(o.corps.itemId) && auCompte(o.journal).some((x) => x.appel === 'GetItem'),
      '488 « UUID déjà utilisé » CONFIRMÉ par GetItem (même SKU) ⇒ « déjà programmée », avec son ItemID', `HTTP ${o.code} · ${appels(o.journal)}`);
    remettre(); uuidsVus.clear(); mode.add = '488'; mode.getitem = 'autre';
    const o2 = await app(JWT_J, prog());
    dit(o2.code === 504 && o2.corps.reason === 'incertain' && o2.corps.ok === false, '488 dont l\'annonce porte un AUTRE SKU ⇒ « incertain », jamais ok', `HTTP ${o2.code}`);
  });
  await essaie('programmer tout de suite', async () => {
    remettre();
    const o = await app(JWT_J, prog({ scheduleTime: '', fraisVus: 0 }));
    const ad = auCompte(o.journal).find((x) => x.appel === 'AddFixedPriceItem');
    dit(o.code === 200 && ad && !/<ScheduleTime>/.test(ad.corps) && /<UUID>/.test(ad.corps),
      'sans heure (« tout de suite ») : aucun <ScheduleTime>, mais toujours l\'UUID et la relecture', `HTTP ${o.code}`);
  });
  await essaie('programmer : rien ne fuit', async () => {
    remettre(); mode.add = 'deuxErreurs';
    const o = await app(JWT_J, prog());
    dit(o.code === 422 && sansJeton(o) && !/<\?xml|<Errors>/.test(JSON.stringify(o.corps)), 'un refus rend le message d\'eBay — ni jeton, ni XML brut', `HTTP ${o.code}`);
  });

  // ── 8. LIRE LES PROGRAMMÉES · LA SYNCHRO DÉCOUPÉE PAR CONTENEUR ────────────
  await essaie('programmees', async () => {
    remettre();
    ebay['at-J'].programmees.push(annonce('110000000600', 'New Balance 550', 'VRM-24', '90.0', iso(Date.now() + JOUR)));
    const o = await app(JWT_J, { action: 'programmees' });
    const w = ecrit(o.journal, 'ebay_programmees');
    dit(o.code === 200 && o.corps.items.length === 1 && o.corps.items[0].sku === 'VRM-24' && o.corps.items[0].debut && w && w.owner === J && w.data.items.length === 1,
      '« programmees » lit la liste des programmées et la range chez le vendeur', `HTTP ${o.code} · ${w ? w.owner : 'rien rangé'}`);
    dit(Array.isArray(o.corps.enLigne) && o.corps.enLigne.some((x) => x.sku === 'VRM-22'), 'et rend les identités EN LIGNE (ce qui dit qu\'une programmée est bien partie)');
    mode.liste = 'ko';
    const o2 = await app(JWT_J, { action: 'programmees' });
    dit(o2.code >= 500 && ecrit(o2.journal, 'ebay_programmees') === null,
      'eBay ne répond pas ⇒ 5xx et AUCUNE écriture : la dernière capture reste (« rien lu » ne vaut pas « rien »)', `HTTP ${o2.code}`);
  });
  await essaie('pagination des programmées', async () => {
    remettre();
    ebay['at-J'].programmees.push(annonce('110000000701', 'A', 'VRM-41', '10.0', iso(Date.now() + JOUR)), annonce('110000000702', 'B', 'VRM-42', '10.0', iso(Date.now() + JOUR)));
    ebay['at-J'].pagesProg = 2;
    const o = await app(JWT_J, { action: 'programmees' });
    const ls = auCompte(o.journal).filter((x) => x.appel === 'GetMyeBaySelling');
    dit(o.code === 200 && o.corps.items.length === 2 && ls.length === 2 && /<ScheduledList>[\s\S]*<PageNumber>2<\/PageNumber>/.test(ls[1].corps) && !/<ActiveList>/.test(ls[1].corps),
      'deux pages de programmées ⇒ la page 2 est lue (et seulement la liste qui en a une)', `${o.corps && o.corps.items.length} programmée(s) · ${ls.length} appel(s)`);
  });
  await essaie('sync découpée par conteneur', async () => {
    remettre();
    ebay['at-J'].actives = [ANNONCES_J()[0]];
    ebay['at-J'].programmees = [annonce('110000000800', 'Asics Gel', 'VRM-25', '70.0', iso(Date.now() + 2 * JOUR))];
    const o = await app(JWT_J, { action: 'sync' });
    const L = ecrit(o.journal, 'ebay_listings'), P = ecrit(o.journal, 'ebay_programmees');
    dit(L && L.data.items.length === 1 && L.data.items[0].itemId === '110000000001' && P && P.data.items.length === 1 && P.data.items[0].itemId === '110000000800',
      'la synchro range 1 annonce EN LIGNE et 1 PROGRAMMÉE, chacune à sa place (une programmée n\'est jamais « en ligne »)',
      `en ligne : ${L ? L.data.items.map((x) => x.itemId).join(',') : '∅'} · programmées : ${P ? P.data.items.map((x) => x.itemId).join(',') : '∅'}`);
  });
  await essaie('sync', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'sync' });
    const L = ecrit(o.journal, 'ebay_listings');
    const a1 = L && L.data.items.find((x) => x.itemId === '110000000001');
    const a2 = L && L.data.items.find((x) => x.itemId === '110000000002');
    dit(o.code === 200 && !!a1 && a1.sku === 'VRM-22', 'la synchro range le SKU de chaque annonce (VRM-22)', a1 ? 'sku=' + a1.sku : 'rien rangé');
    dit(!!a2 && a2.sku === '', "le SKU d'une VARIANTE ne devient pas celui de l'annonce", a2 ? 'sku=' + JSON.stringify(a2.sku) : 'absente');
    dit(!!a1 && a1.observateurs === 3 && a1.vues === '3' && !!a2 && a2.observateurs === null, 'les observateurs sont rangés en nombre — absents ⇒ null, jamais 0');
    dit(sansJeton(o), 'la réponse de la synchro ne transporte aucun jeton');
  });
  await essaie('sync annonces illisibles', async () => {
    remettre(); mode.liste = 'ko';
    const o = await app(JWT_J, { action: 'sync' });
    dit(ecrit(o.journal, 'ebay_listings') === null && ecrit(o.journal, 'ebay_programmees') === null,
      'eBay ne rend pas les annonces ⇒ annonces ET programmées gardent leur dernière capture');
  });
  await essaie('curseur commandes projeté', async () => {
    remettre();
    lignes=lignes.filter(x=>x.id!=='ebay_orders' || (x.owner!==J && x.owner!==B));
    const ancien = {orderId:'ancien',lineItems:[{sku:'historique'}]};
    lignes.push({owner:J,id:'ebay_orders',data:{rev:4,capturedAt:1,orders:[ancien],pagination:{generation:'lecture-test',nextOffset:0,complete:false,lues:0,total:1,ids:[]}}});
    lignes.push({owner:B,id:'ebay_orders',data:{rev:9,orders:[{orderId:'autre-vendeur'}]}});
    const o = await app(JWT_J,{action:'commandessuite'});
    const lectures = o.journal.filter(x=>x.ou==='lecture' && /id=eq.ebay_orders/.test(x.u));
    dit(o.code===200 && o.corps.ok===true,'la page suivante fonctionne à partir du seul résumé sauvegardé');
    dit(lectures.length===2 && /select=rev:data->rev/.test(lectures[0].u) && /select=data$/.test(lectures[1].u),'une projection de curseur puis une seule lecture complète pour fusionner');
    dit(lectures.every(x=>x.u.includes('owner=eq.'+J)),'le résumé et la fusion restent limités au vendeur connecté');
    const saved=lignes.find(x=>x.owner===J && x.id==='ebay_orders')?.data;
    dit(saved?.orders?.some(x=>x.orderId==='ancien') && saved.orders.some(x=>x.orderId==='01-0001'),'la lecture projetée conserve les commandes historiques pendant la fusion');
    dit(lignes.find(x=>x.owner===B && x.id==='ebay_orders')?.data.rev===9,'les commandes de l’autre vendeur restent intactes');
  });
  await essaie('résumé commandes trois états', async () => {
    const {lireResumeCommandes} = await import('file://' + path.join(RACINE,'api','_lib','ebay.js'));
    dit(await lireResumeCommandes('ebay_orders_absente',J)===null,'un résumé absent reste distinct d’une lecture échouée');
    lignes.push({owner:J,id:'ebay_orders_legacy',data:{orders:[{orderId:'ancien'}]}});
    const legacy=await lireResumeCommandes('ebay_orders_legacy',J);
    dit(legacy && !legacy.pagination && !legacy.orders,'une ancienne capture sans curseur démarre sans charger ses commandes');
    const originalFetch=global.fetch;let lectures=0;
    try {
      global.fetch=async(u,opts)=>{if(String(u).includes('id=eq.ebay_orders_erreur')){lectures++;return rep({message:'indisponible'},503);}return originalFetch(u,opts);};
      dit(await lireResumeCommandes('ebay_orders_erreur',J)===undefined,'un échec de base ne devient pas un historique vide');
      dit(await lireResumeCommandes('main',J)===undefined && lectures===1,'la projection de commandes refuse les autres lignes avant le réseau');
    } finally {global.fetch=originalFetch;}
  });
  await essaie('sync commandes illisibles', async () => {
    remettre(); mode.commandes = 'ko';
    const o = await app(JWT_J, { action: 'sync' });
    dit(ecrit(o.journal, 'ebay_orders') === null && ecrit(o.journal, 'ebay_listings') !== null,
      'eBay ne rend pas les commandes ⇒ elles gardent leur dernière capture, les annonces lues sont rangées quand même');
  });

  // ── HISTORIQUE eBAY (11 nov., lot import-historique-sites) ────────────────
  await essaie('historique eBay', async () => {
    remettre(); HISTO_JOURNAL.length = 0;
    lignes = lignes.filter((x) => !(x.owner === J && (x.id === 'ebay_orders' || x.id === 'import_ebay')));
    const deja = { ...HISTO[3], buyer: { username: 'garde_moi' }, _deSync: true };
    lignes.push({ owner: J, id: 'ebay_orders', data: { rev: 2, orders: [deja], pagination: { generation: 'g', nextOffset: null, complete: true, lues: 1, total: 1, ids: ['H-0003'] } } });
    const o1 = await app(JWT_J, { action: 'historique' });
    const n1 = HISTO_JOURNAL.length;
    dit(o1.code === 200 && o1.corps.ok === true && n1 === 3, 'un appel = une étape bornée (3 pages chez eBay au plus)', `HTTP ${o1.code} · ${n1} page(s)`);
    dit(HISTO_JOURNAL.every((u) => /limit=200/.test(u) && /creationdate/.test(decodeURIComponent(u))), 'fenêtres `creationdate:[de..a]`, 200 par page');
    const fen = HISTO_JOURNAL.map((u) => /creationdate:\[([^.]+)/.exec(decodeURIComponent(u))[1]);
    dit(Date.parse(fen[0]) > Date.parse(fen[1]) && Date.parse(fen[1]) > Date.parse(fen[2]), 'de la plus récente à la plus ancienne', fen.join(' '));
    let tours = 0;
    while (tours++ < 15) { const o = await app(JWT_J, { action: 'historique' }); if (!o.corps || !o.corps.etat || o.corps.etat.etat === 'fini') break; }
    const d = lignes.find((x) => x.owner === J && x.id === 'ebay_orders').data;
    const ids = d.orders.map((x) => x.orderId);
    dit(HISTO.every((x) => ids.includes(x.orderId)) && new Set(ids).size === ids.length, 'les 450 commandes rangées dans `ebay_orders`, chacune une fois', `${ids.length} / ${new Set(ids).size}`);
    const h3 = d.orders.find((x) => x.orderId === 'H-0003');
    dit(h3 && h3._deSync === true && h3.buyer && h3.buyer.username === 'garde_moi', 'une commande déjà rangée n’est jamais remplacée');
    const neuve = d.orders.find((x) => x.orderId === 'H-0100');
    dit(neuve && !neuve.buyer && !JSON.stringify(neuve).includes('Inventée') && neuve.paymentSummary.totalDueSeller.value === '50.00' && neuve.lineItems[0].sku === 'VRM-101' && neuve._historique === true,
      'une commande de l’historique entre SANS acheteur ni adresse, avec montant, frais et SKU', JSON.stringify(neuve).slice(0, 160));
    const st = lignes.find((x) => x.owner === J && x.id === 'import_ebay').data;
    dit(st.etat === 'fini' && st.raisonFin === 'ebay' && st.ventes.lus === 450 && st.ventes.total === 450 && st.achats.limiteJours === 60, '« fini » quand eBay refuse la fenêtre trop ancienne (sa limite) ; 450 lues ; achats : 60 jours dits', JSON.stringify({ e: st.etat, r: st.raisonFin, v: st.ventes }));
    const avant = HISTO_JOURNAL.length;
    const o2 = await app(JWT_J, { action: 'historique' });
    dit(o2.code === 200 && o2.corps.deja === true && HISTO_JOURNAL.length === avant && auCompte(o2.journal).length === 0, 'fini : aucun appel à eBay', `${HISTO_JOURNAL.length - avant} page(s)`);
    const o3 = await app(JWT_J, { action: 'historique', depuisDebut: true });
    dit(o3.code === 200 && HISTO_JOURNAL.length === avant + 3 && Date.parse(/creationdate:\[[^.]+\.\d+Z\.\.([^\]]+)/.exec(decodeURIComponent(HISTO_JOURNAL[avant]))[1]) > Date.now() - 60000, '« Tout récupérer » : repart de maintenant');
  });
  await essaie('historique eBay refus', async () => {
    remettre(); HISTO_JOURNAL.length = 0;
    lignes = lignes.filter((x) => !(x.owner === J && (x.id === 'ebay_orders' || x.id === 'import_ebay')));
    mode.histo = 'ko';
    const o = await app(JWT_J, { action: 'historique' });
    const st = (lignes.find((x) => x.owner === J && x.id === 'import_ebay') || {}).data;
    dit(o.code === 200 && st && st.etat === 'pause' && st.ventes.lus === 0 && st.curseur.offset === 0 && HISTO_JOURNAL.length === 1 && !lignes.some((x) => x.owner === J && x.id === 'ebay_orders'), 'eBay en panne : la série s’arrête, rien n’avance, rien n’est écrit', JSON.stringify(st && { e: st.etat, c: st.cause }));
    mode.histo = 'forme';
    await app(JWT_J, { action: 'historique' });
    const st2 = (lignes.find((x) => x.owner === J && x.id === 'import_ebay') || {}).data;
    dit(st2 && st2.cause === 'forme' && st2.ventes.pages === 0 && !lignes.some((x) => x.owner === J && x.id === 'ebay_orders'), 'une réponse d’une forme inconnue n’écrit rien et n’avance pas');
    mode.histo = 'ok'; mode.ordersKo = true;
    await app(JWT_J, { action: 'historique' });
    const st3 = (lignes.find((x) => x.owner === J && x.id === 'import_ebay') || {}).data;
    dit(st3 && st3.cause === 'base' && st3.ventes.pages === 0 && st3.ventes.lus === 0, 'notre base ne prend pas la page : rien n’avance (relue à l’appel suivant)', JSON.stringify(st3 && st3.ventes));
    mode.ordersKo = false;
    const base = lignes.find((x) => x.owner === J && x.id === 'import_ebay');
    const lec0 = lignes.slice();
    lignes = lignes.filter((x) => x !== base);
    lignes.push({ owner: J, id: 'import_ebay', data: { v: 1, ventes: { lus: 0, pages: 0, fini: false }, curseur: { fin: new Date().toISOString(), offset: 0, fenetres: 0 }, debut: 1, rev: 3 } });
    dit(lec0.length > 0, 'reprise posée');
    const B0 = await app(JWT_B, { action: 'historique' });
    dit(B0.code === 401 && !lignes.some((x) => x.owner === B && x.id === 'import_ebay'), 'un autre vendeur sans eBay : rien lu, rien écrit chez lui ni chez Julien', `HTTP ${B0.code}`);
  });

  // ── 9. ANNULER · DÉPLACER ──────────────────────────────────────────────────
  const avecProg = (debutDans) => { remettre(); ebay['at-J'].programmees.push(annonce('110000000900', 'Salomon XT-6', 'VRM-30', '120.0', iso(Date.now() + debutDans))); };
  await essaie('annuler', async () => {
    avecProg(2 * JOUR);
    const o = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000900', confirme: true });
    dit(o.code === 200 && o.corps.ok === true && o.corps.verifie === true && appels(o.journal) === 'GetMyeBaySelling,EndFixedPriceItem,GetMyeBaySelling',
      'annuler une programmée ⇒ relire, EndFixedPriceItem, relire : elle a disparu (verifie:true)', `HTTP ${o.code} · ${appels(o.journal)}`);
    avecProg(2 * JOUR); mode.end = 'refus';
    const o2 = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000900', confirme: true });
    dit(o2.code === 422 && o2.corps.reason === 'refus' && /ne peut pas être terminée/.test(o2.corps.error || ''),
      "eBay refuse l'annulation ⇒ SA réponse remonte telle quelle (l'écran renvoie au Seller Hub)", `HTTP ${o2.code} · ${o2.corps && o2.corps.error}`);
    avecProg(2 * JOUR); mode.end = 'reste';
    const o3 = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000900', confirme: true });
    dit(o3.code === 409 && o3.corps.reason === 'toujours-programmee', 'eBay dit « fait » mais elle est toujours programmée ⇒ on le dit (409), jamais « annulée »', `HTTP ${o3.code}`);
    remettre();
    const o4 = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000001', confirme: true });
    dit(o4.code === 409 && o4.corps.reason === 'pas-programmee' && o4.corps.enLigne === true && !auCompte(o4.journal).some((x) => x.appel === 'EndFixedPriceItem'),
      'une annonce déjà EN LIGNE n\'est pas « annulée » ici (409, renvoi vers « Retirer d\'eBay »), zéro End', `HTTP ${o4.code}`);
    remettre(); mode.liste = 'ko';
    const o5 = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000900', confirme: true });
    dit(o5.code === 503 && !auCompte(o5.journal).some((x) => x.appel === 'EndFixedPriceItem'), 'liste illisible ⇒ 503, on ne termine jamais à l\'aveugle', `HTTP ${o5.code}`);
  });
  await essaie('déplacer', async () => {
    avecProg(3 * H);
    const nouv = iso(Date.now() + 2 * JOUR);
    const o = await app(JWT_J, { action: 'reprogrammer', itemId: '110000000900', scheduleTime: nouv, confirme: true });
    const rv = auCompte(o.journal).find((x) => x.appel === 'ReviseFixedPriceItem');
    dit(o.code === 200 && rv && new RegExp(`<Item><ItemID>110000000900</ItemID><ScheduleTime>${nouv}</ScheduleTime></Item>`).test(rv.corps) && o.corps.debut === nouv,
      'déplacer à plus d\'1 h du départ ⇒ ReviseFixedPriceItem avec la nouvelle heure UTC, relue chez eBay', `HTTP ${o.code} · debut=${o.corps && o.corps.debut}`);
    avecProg(40 * MIN);
    const o2 = await app(JWT_J, { action: 'reprogrammer', itemId: '110000000900', scheduleTime: nouv, confirme: true });
    dit(o2.code === 409 && o2.corps.reason === 'derniere-heure' && !auCompte(o2.journal).some((x) => x.appel === 'ReviseFixedPriceItem'),
      'à moins d\'1 h du départ (relu chez eBay) ⇒ 409 « dernière heure », zéro Revise', `HTTP ${o2.code}`);
    avecProg(3 * H);
    const o3 = await app(JWT_J, { action: 'reprogrammer', itemId: '110000000900', scheduleTime: iso(Date.now() + 22 * JOUR), confirme: true });
    dit(o3.code === 400 && o3.corps.reason === 'heure' && chezEbay(o3.journal).length === 0, 'une nouvelle heure à plus de 3 semaines ⇒ 400, zéro appel', `HTTP ${o3.code}`);
  });

  // ── 10. LIMITES DE VENTE ───────────────────────────────────────────────────
  await essaie('limites', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'limites' });
    const e = auCompte(o.journal)[0] || {};
    dit(o.code === 200 && o.corps.quantite === 10 && o.corps.montant === 500 && o.corps.devise === 'EUR' && /sell\/account\/v1\/privilege/.test(e.u),
      '« limites » lit /sell/account/v1/privilege : 10 annonces, 500 € par mois', JSON.stringify(o.corps));
    mode.priv = 'vide';
    const o2 = await app(JWT_J, { action: 'limites' });
    dit(o2.code === 200 && o2.corps.quantite === null && o2.corps.montant === null, 'aucune limite dans la réponse ⇒ null (« pas su »), jamais 0', JSON.stringify(o2.corps));
    mode.priv = '403';
    const o3 = await app(JWT_J, { action: 'limites' });
    dit(o3.corps && o3.corps.ok === false && o3.corps.reason === 'scope' && !('quantite' in o3.corps), 'droit refusé ⇒ « scope », aucun nombre');
    mode.priv = '500';
    const o4 = await app(JWT_J, { action: 'limites' });
    dit(o4.code >= 500 && o4.corps.ok === false && !('quantite' in o4.corps), 'eBay en panne ⇒ échec dit, aucun nombre inventé', `HTTP ${o4.code}`);
  });

  // ── 12. PLUSIEURS COMPTES eBAY PAR VENDEUR (9 octobre) ─────────────────────
  //    Julien : « donne la possibilité d'avoir plusieurs comptes eBay connectés,
  //    si c'est possible uniquement avec la connexion ». Deux comptes chez lui
  //    (julien_part = le principal d'aujourd'hui, julien_pro = A2), un chez B.
  const crypto = require('crypto');
  const cleDe = (eias) => crypto.createHash('sha256').update('vrm-ebay-compte|' + eias).digest('hex').slice(0, 16);
  const CLE_A1 = cleDe(IDENTITES['at-J'][1]), CLE_A2 = cleDe(IDENTITES['at-A2'][1]), CLE_A3 = cleDe(IDENTITES['at-A3'][1]);
  const registre = (owner) => { const l = lignes.find((x) => x.owner === owner && x.id === 'ebay_comptes'); return l && l.data && Array.isArray(l.data.comptes) ? l.data.comptes : null; };
  const jetons = (owner, id) => { const l = lignes.find((x) => x.owner === owner && x.id === id); return l && l.data ? l.data.refresh_token : undefined; };
  const etatDe = (d) => decodeURIComponent((/[?&]state=([^&]+)/.exec((d.corps && d.corps.url) || '') || [])[1] || '');
  // Le vrai parcours : l'app demande l'adresse, eBay renvoie le navigateur
  // (avec son cookie) et un code — le code dit QUEL compte eBay a consenti.
  const connecter = async (jwt, code, ajout) => {
    const d = await app(jwt, { action: 'authurl', ...(ajout ? { ajout: true } : {}) });
    return retourEbay({ code, state: etatDe(d) }, cookieDe(d));
  };
  const avecDeuxComptes = async () => {
    remettre(); remettreBase();
    await app(JWT_J, { action: 'status' });                 // apprend le principal
    return connecter(JWT_J, 'code-A2', true);               // ajoute julien_pro
  };
  await essaie('multi : le principal apprend son identité', async () => {
    remettre(); remettreBase();
    const o = await app(JWT_J, { action: 'status' });
    const reg = registre(J);
    dit(o.code === 200 && reg && reg.length === 1 && reg[0].principal === true && reg[0].pseudo === 'julien_part' && reg[0].cle === CLE_A1,
      "la ligne d'avant de Julien reste son PREMIER compte : à l'ouverture, eBay dit qui il est (GetUser) et c'est rangé — pseudo julien_part, clé tirée de l'identifiant stable",
      reg ? JSON.stringify(reg.map((x) => [x.pseudo, x.principal])) : `aucun registre · HTTP ${o.code}`);
    dit(o.corps && Array.isArray(o.corps.comptes) && o.corps.comptes.length === 1 && o.corps.comptes[0].pseudo === 'julien_part' && o.corps.comptes[0].relie === true,
      "« status » rend ses comptes (pseudo, relié) — un seul compte, rien ne change pour lui", JSON.stringify(o.corps && o.corps.comptes));
    const l = lignes.find((x) => x.owner === J && x.id === 'ebay_comptes');
    dit(l && !/rt-|at-|refresh|access|EIAS/i.test(JSON.stringify(l.data)) && sansJeton(o),
      'le registre (lisible par l\'app) ne porte AUCUN jeton ni l\'identifiant brut d\'eBay — pseudo, clé hachée, dates', l ? Object.keys(l.data.comptes[0]).join(',') : 'absent');
    dit(jetons(J, 'ebay_tokens') === 'rt-de-J', 'et ses jetons d\'avant n\'ont pas bougé (mêmes lignes, mêmes ids)');
  });
  await essaie('multi : « connecter un autre compte »', async () => {
    remettre(); remettreBase();
    const d = await app(JWT_J, { action: 'authurl', ajout: true });
    const d0 = await app(JWT_J, { action: 'authurl' });
    dit(d.code === 200 && /[?&]prompt=login(&|$)/.test(d.corps.url) && /\.a$/.test(etatDe(d)),
      "« Connecter un AUTRE compte eBay » ⇒ prompt=login (sinon eBay reconnecte en silence le compte déjà ouvert), et l'intention est signée dans le state", (d.corps && d.corps.url || '').replace(/^.*\?/, '').slice(0, 120));
    dit(d0.code === 200 && !/prompt=login/.test(d0.corps.url) && !/\.a$/.test(etatDe(d0)), "l'autre sens : la connexion d'avant ne change pas (pas de prompt, state d'avant)");
    // L'intention ne se retourne pas en route : le state d'un ajout privé de son « .a » est refusé.
    const avant = JSON.stringify(lignes);
    const r = await retourEbay({ code: 'code-A2', state: etatDe(d).replace(/\.a$/, '') }, cookieDe(d));
    dit(/ebay=erreur/.test(r.loc) && JSON.stringify(lignes) === avant && chezEbay(r.journal).length === 0, "et l'intention fait partie de ce qui est signé : la retirer du state ⇒ refusé, rien rangé", r.loc);
  });
  await essaie('multi : un 2e compte est AJOUTÉ', async () => {
    const r = await avecDeuxComptes();
    const reg = registre(J) || [];
    const a2 = reg.find((x) => x.cle === CLE_A2);
    dit(/ebay=connecte/.test(r.loc) && /compte=julien_pro/.test(r.loc) && /nouveau=1/.test(r.loc) && reg.length === 2 && a2 && a2.principal === false && a2.pseudo === 'julien_pro',
      'au retour, eBay dit que c\'est un AUTRE compte (julien_pro) ⇒ il est ajouté au registre, à côté du premier', `${r.loc} · ${reg.map((x) => x.pseudo).join(',')}`);
    dit(jetons(J, 'ebay_tokens_' + CLE_A2) === 'rt-A2' && jetons(J, 'ebay_tokens') === 'rt-de-J',
      'ses jetons sont rangés dans SA ligne (ebay_tokens_{clé}) — ceux du premier compte ne sont pas touchés', `A2=${jetons(J, 'ebay_tokens_' + CLE_A2)} · A1=${jetons(J, 'ebay_tokens')}`);
    const s = await app(JWT_J, { action: 'status' });
    dit(s.corps && s.corps.comptes && s.corps.comptes.length === 2 && s.corps.comptes.every((c) => c.relie === true) && sansJeton(s),
      '« status » rend les deux comptes, chacun relié, sans jeton', JSON.stringify(s.corps && s.corps.comptes && s.corps.comptes.map((c) => c.pseudo)));
  });
  await essaie('multi : même compte reconnecté ⇒ pas de doublon', async () => {
    await avecDeuxComptes();
    const r = await connecter(JWT_J, 'code-A2', true);
    const reg = registre(J) || [];
    dit(/ebay=connecte/.test(r.loc) && !/nouveau=1/.test(r.loc) && reg.length === 2 && reg.filter((x) => x.cle === CLE_A2).length === 1,
      'julien_pro reconnecté ⇒ SES jetons sont rafraîchis, aucun doublon au registre', `${r.loc} · ${reg.length} compte(s)`);
    const r2 = await connecter(JWT_J, 'code-J-part', true);
    const reg2 = registre(J) || [];
    dit(/ebay=connecte/.test(r2.loc) && reg2.length === 2 && jetons(J, 'ebay_tokens') === 'rt-neuf-de-J' && jetons(J, 'ebay_tokens_' + CLE_A2) === 'rt-A2',
      'le premier compte (julien_part), même par « connecter un autre compte », retrouve SA ligne — pas de doublon, A2 intact', `${reg2.length} compte(s) · A1=${jetons(J, 'ebay_tokens')}`);
  });
  // (26 déc., relecture des accès) LES PLACES DE L'OFFRE : 5 comptes eBay à 9,99 € (CGV), le 6e n'est pas rangé ; à 19,99 € pas de limite ;
  // un compte déjà connu se relie toujours ; offre pas lue ⇒ pas de limite.
  await essaie('places : 5 comptes eBay à 9,99 €', async () => {
    const prep = async (plan) => { remettre(); lignes = []; mode.getuser = 'ok'; await connecter(JWT_B, 'code-de-B', false);
      const l = lignes.find((x) => String(x.owner) === B && x.data && Array.isArray(x.data.comptes)); const un = l.data.comptes[0];
      for (let i = 1; i < 5; i++) l.data.comptes.push({ ...un, cle: String(un.cle).slice(0, -1) + 'abcdefgh'.replace(String(un.cle).slice(-1), '')[i], pseudo: 'banc_' + i, principal: false });
      mode.abo = plan ? { statut: 'active', plan, comptes_vendeurs: { plateforme: 'ebay' } } : null; };
    await prep('extension'); const avant = JSON.stringify(lignes); const r = await connecter(JWT_B, 'code-A2', true);
    dit(/trop-de-comptes/.test(r.loc) && JSON.stringify(lignes) === avant, '9,99 € : le 6e compte eBay est refusé, rien rangé', r.loc);
    const r1 = await connecter(JWT_B, 'code-de-B', true);
    dit(/ebay=connecte/.test(r1.loc), '9,99 € : relier à nouveau un de ses 5 comptes passe', r1.loc);
    await prep('pro'); const r2 = await connecter(JWT_B, 'code-A2', true);
    dit(/ebay=connecte/.test(r2.loc) && (registre(B) || []).length === 6, '19,99 € : pas de limite', r2.loc);
    await prep(null); const r3 = await connecter(JWT_B, 'code-A2', true);
    dit(/ebay=connecte/.test(r3.loc), 'offre pas lue : pas de limite', r3.loc);
    mode.abo = null;
  });
  await essaie('multi : identité illisible ⇒ refus, rien rangé', async () => {
    await avecDeuxComptes();
    mode.getuser = 'ko';
    const avant = JSON.stringify(lignes);
    const r = await connecter(JWT_J, 'code-A3', true);
    const r2 = await connecter(JWT_J, 'code-A3', false);
    dit(/ebay=erreur/.test(r.loc) && /identite-illisible/.test(r.loc) && /ebay=erreur/.test(r2.loc) && JSON.stringify(lignes) === avant && !ecritJetons(r.journal) && !ecritJetons(r2.journal),
      'GetUser en échec pour un compte SUPPLÉMENTAIRE (ajout, ou reconnexion avec deux comptes) ⇒ refus, AUCUNE écriture : jamais un jeton qui écrase celui d\'un autre compte', `${r.loc} · ${r2.loc}`);
    remettre(); lignes = []; mode.getuser = 'ko';
    const r3 = await connecter(JWT_B, 'code-de-B', false);
    dit(/ebay=connecte/.test(r3.loc) && jetons(B, 'ebay_tokens') === 'rt-de-B',
      "l'autre sens : le TOUT PREMIER compte d'un vendeur garde le comportement d'avant (principal), même sans identité", r3.loc);
  });
  await essaie('multi : principal illisible ⇒ on n\'ajoute pas', async () => {
    remettre(); remettreBase();
    lignes.find((x) => x.owner === J && x.id === 'ebay_tokens').data.refresh_token = 'rt-mort';
    const avant = JSON.stringify(lignes);
    const r = await connecter(JWT_J, 'code-A2', true);
    dit(/ebay=erreur/.test(r.loc) && /principal-inconnu/.test(r.loc) && JSON.stringify(lignes) === avant,
      "l'identité du premier compte est inconnue et ne peut pas être apprise (jeton mort) ⇒ on n'ajoute pas un second compte (on ne saurait pas si c'est le même)", r.loc);
    remettre(); remettreBase(); mode.comptesKo = true;
    const avant2 = JSON.stringify(lignes);
    const r2 = await connecter(JWT_J, 'code-A2', true);
    dit(/ebay=erreur/.test(r2.loc) && JSON.stringify(lignes) === avant2 && !chezEbay(r2.journal).some((x) => /oauth2\/token/.test(x.u)),
      'registre illisible ⇒ refus AVANT même d\'échanger le code (« pas su » ne range rien)', r2.loc);
  });
  await essaie('multi : chaque action part sur SON compte', async () => {
    await avecDeuxComptes();
    const o = await app(JWT_J, { action: 'sync', compte: CLE_A2 });
    const parti = auCompte(o.journal);
    const L = ecrit(o.journal, 'ebay_listings_' + CLE_A2);
    dit(o.code === 200 && parti.length > 0 && parti.every((x) => x.jeton === 'at-A2') && L && L.owner === J && ecrit(o.journal, 'ebay_listings') === null,
      'la synchro du compte julien_pro part avec SON jeton et range dans SES lignes (ebay_listings_{clé}) — jamais dans celles du premier', `${parti.map((x) => x.jeton).join(',')} · ${L ? 'ebay_listings_' + CLE_A2 : 'rien'}`);
    const o2 = await app(JWT_J, { action: 'sync' });
    dit(auCompte(o2.journal).every((x) => x.jeton === 'at-J') && ecrit(o2.journal, 'ebay_listings') && ecrit(o2.journal, 'ebay_listings_' + CLE_A2) === null,
      'sans `compte` ⇒ le principal, avec ses lignes d\'avant (rétrocompatible)');
    for (const action of ['finances', 'programmees', 'limites', 'offreinfo']) {
      const x = await app(JWT_J, { action, compte: CLE_A2 });
      const ps = auCompte(x.journal);
      dit(ps.length > 0 && ps.every((y) => y.jeton === 'at-A2'), `« ${action} » sur julien_pro part avec SON jeton`, ps.map((y) => y.jeton).join(','));
    }
  });
  await essaie('multi : le compte d\'un autre vendeur ne désigne rien', async () => {
    await avecDeuxComptes();
    for (const action of ['sync', 'publish', 'retirer', 'programmer', 'finances', 'deconnecter']) {
      const o = await app(JWT_B, { action, compte: CLE_A2, confirme: true, itemId: '110000000001', item: { ...item, numero: '30' }, uuid: 'C'.repeat(32), fraisVus: 0.2 });
      dit((o.code === 404 || o.code === 403) && chezEbay(o.journal).length === 0 && !auCompte(o.journal).some((x) => x.jeton === 'at-A2'),
        `B désigne le compte eBay de Julien (« ${action} ») ⇒ ${o.code}, zéro appel eBay`, `HTTP ${o.code} · ${chezEbay(o.journal).length} appel(s)`);
    }
    const inc = await app(JWT_J, { action: 'sync', compte: 'f'.repeat(16) });
    const mal = await app(JWT_J, { action: 'sync', compte: '../ebay_tokens' });
    dit(inc.code === 404 && mal.code === 400 && chezEbay(inc.journal).length === 0 && chezEbay(mal.journal).length === 0,
      'une clé inconnue ⇒ 404, une clé mal formée ⇒ 400 — zéro appel eBay', `${inc.code}/${mal.code}`);
    mode.comptesKo = true;
    const pk = await app(JWT_J, { action: 'sync', compte: CLE_A2 });
    dit(pk.code === 503 && chezEbay(pk.journal).length === 0, 'registre illisible ⇒ 503, zéro appel (« pas su » ne désigne aucun compte)', `HTTP ${pk.code}`);
  });
  const VRM30 = () => annonce('110000000930', 'Salomon XT-6 noir T43', 'VRM-30', '120.0', '2026-09-01T10:00:00.000Z');
  await essaie('multi : une paire en vente sur A1 ne part pas sur A2', async () => {
    await avecDeuxComptes();
    ebay['at-J'].actives.push(VRM30());
    const o = await app(JWT_J, { action: 'publish', confirme: true, compte: CLE_A2, item: { ...item, numero: '30' } });
    dit(o.code === 409 && o.corps.reason === 'deja-en-ligne' && o.corps.autreCompte === true && /julien_part/.test(o.corps.error || '') && !auCompte(o.journal).some((x) => x.appel === 'AddFixedPriceItem'),
      'publier VRM-30 sur julien_pro alors qu\'elle est en vente sur julien_part ⇒ 409, le compte est nommé, aucune annonce créée', `HTTP ${o.code} · ${o.corps && o.corps.error}`);
    const lus = auCompte(o.journal).filter((x) => x.appel === 'GetMyeBaySelling').map((x) => x.jeton);
    dit(lus.includes('at-J'), "c'est l'AUTRE compte (julien_part) qui a été relu chez eBay, avec SON jeton", lus.join(','));
    const p = await app(JWT_J, { action: 'programmer', compte: CLE_A2, confirme: true, uuid: 'D'.repeat(32), fraisVus: 0.2, scheduleTime: iso(Date.now() + 2 * JOUR), item: { ...item, numero: '30' } });
    dit(p.code === 409 && !auCompte(p.journal).some((x) => /Verify|AddFixed/.test(x.appel)), 'programmer VRM-30 sur julien_pro ⇒ 409 aussi, ni vérification ni ajout', `HTTP ${p.code}`);
    ebay['at-J'].actives = ebay['at-J'].actives.filter((x) => x.sku !== 'VRM-30');
    ebay['at-A2'].programmees.push(annonce('110000000931', 'Salomon XT-6 noir T43', 'VRM-30', '120.0', iso(Date.now() + 3 * JOUR)));
    const o2 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
    dit(o2.code === 409 && o2.corps.reason === 'deja-programmee' && !auCompte(o2.journal).some((x) => x.appel === 'AddFixedPriceItem'),
      'et dans l\'autre sens : programmée sur julien_pro ⇒ elle ne part pas sur le premier compte', `HTTP ${o2.code}`);
    remettre(); await avecDeuxComptes();
    const o3 = await app(JWT_J, { action: 'publish', confirme: true, compte: CLE_A2, item: { ...item, numero: '31' } });
    const add = auCompte(o3.journal).find((x) => x.appel === 'AddFixedPriceItem');
    dit(o3.code === 200 && add && add.jeton === 'at-A2' && o3.corps.compte === 'julien_pro', "l'autre sens : une paire libre partout part sur julien_pro, avec SON jeton", `HTTP ${o3.code}`);
  });
  await essaie('multi : un compte illisible ⇒ rien ne part', async () => {
    await avecDeuxComptes();
    mode.listeKoPour = 'at-J';
    const o = await app(JWT_J, { action: 'publish', confirme: true, compte: CLE_A2, item: { ...item, numero: '32' } });
    dit(o.code === 503 && o.corps.reason === 'pas-su' && /julien_part/.test(o.corps.error || '') && !auCompte(o.journal).some((x) => x.appel === 'AddFixedPriceItem'),
      'la liste de julien_part illisible ⇒ publier sur julien_pro est refusé « pas su », en nommant le compte qui manque', `HTTP ${o.code} · ${o.corps && o.corps.error}`);
    mode.listeKoPour = '';
    lignes.find((x) => x.owner === J && x.id === 'ebay_tokens').data.refresh_token = 'rt-mort';
    const o2 = await app(JWT_J, { action: 'publish', confirme: true, compte: CLE_A2, item: { ...item, numero: '32' } });
    dit(o2.code === 503 && !auCompte(o2.journal).some((x) => x.appel === 'AddFixedPriceItem'), 'le jeton de julien_part mort ⇒ pareil, rien ne part sur julien_pro', `HTTP ${o2.code}`);
  });
  await essaie('multi : déconnecter UN compte', async () => {
    await avecDeuxComptes();
    const sans = await app(JWT_J, { action: 'deconnecter', compte: CLE_A2 });
    dit(sans.code === 400 && jetons(J, 'ebay_tokens_' + CLE_A2) === 'rt-A2', 'déconnecter sans confirmation ⇒ 400, rien ne change');
    const o = await app(JWT_J, { action: 'deconnecter', compte: CLE_A2, confirme: true });
    const a2 = (registre(J) || []).find((x) => x.cle === CLE_A2);
    dit(o.code === 200 && jetons(J, 'ebay_tokens_' + CLE_A2) === '' && a2 && a2.deconnecteLe > 0 && jetons(J, 'ebay_tokens') === 'rt-de-J' && chezEbay(o.journal).length === 0,
      'déconnecter julien_pro (confirmé) ⇒ SES jetons sont vidés, il est marqué déconnecté — le premier compte n\'est pas touché', `HTTP ${o.code}`);
    const x = await app(JWT_J, { action: 'sync', compte: CLE_A2 });
    dit(x.code === 409 && chezEbay(x.journal).length === 0, 'une action sur le compte déconnecté ⇒ 409, zéro appel eBay', `HTTP ${x.code}`);
    const s = await app(JWT_J, { action: 'status' });
    dit(s.corps && s.corps.comptes && s.corps.comptes.length === 1 && s.corps.comptes[0].pseudo === 'julien_part', '« status » ne le rend plus (il sort du sélecteur)', JSON.stringify(s.corps && s.corps.comptes && s.corps.comptes.map((c) => c.pseudo)));
    ebay['at-A2'].actives.push(VRM30());
    const p = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
    dit(p.code === 200 && !auCompte(p.journal).some((x) => x.jeton === 'at-A2'), 'un compte déconnecté n\'est plus relu (aucun appel avec son jeton)', `HTTP ${p.code}`);
    const r = await connecter(JWT_J, 'code-A2', true);
    const a2b = (registre(J) || []).find((x) => x.cle === CLE_A2);
    dit(/ebay=connecte/.test(r.loc) && a2b && !a2b.deconnecteLe && (registre(J) || []).length === 2 && jetons(J, 'ebay_tokens_' + CLE_A2) === 'rt-A2',
      'le reconnecter le retrouve TEL QUEL (même clé, mêmes lignes), sans doublon', r.loc);
  });
  await essaie('multi : B n\'a jamais les comptes de Julien', async () => {
    await avecDeuxComptes();
    const s = await app(JWT_B, { action: 'status' });
    dit(s.code === 200 && s.corps.connected === false && (!s.corps.comptes || s.corps.comptes.length === 0), 'B ne voit aucun des comptes eBay de Julien', JSON.stringify(s.corps));
  });
  await essaie('multi : la règle du suffixe, app = serveur', async () => {
    const lib = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay.js'));
    const cas = [{ cle: CLE_A2, principal: false }, { cle: CLE_A1, principal: true }, { cle: '', principal: true }, { cle: 'ZZ', principal: false }, { cle: CLE_A3 }, null];
    const app2 = RA.suffixeCompteEbay;
    const ecarts = cas.filter((c) => !app2 || app2(c) !== lib.suffixeCompte(c));
    dit(typeof app2 === 'function' && ecarts.length === 0, "le suffixe des lignes d'un compte se calcule PAR LA MÊME RÈGLE dans l'app et sur le serveur (§11)", ecarts.map((c) => JSON.stringify(c)).join(' · ') || (app2 ? '' : 'absente de l\'app'));
  });

  // ══ 13. LA RÈGLE D'OFFRE — c'est eBAY qui accepte, au seuil fixé (9 octobre) ═
  //    Julien : « je veux juste définir une règle sur chaque annonce et à chaque
  //    offre au-dessus ça accepte ». Le réglage NATIF d'eBay, posé sur SON
  //    clic : VRM n'appelle jamais une route d'acceptation. Chaque message porte
  //    son repère [R-…] : `prouve-regle-offre.cjs` exige que la bonne ligne
  //    passe au rouge sous chaque mutation. Données INVENTÉES.
  const DR = '2026-09-20T10:00:00.000Z';
  const R1 = () => annonce('110000000301', 'Nike Air Max 1 bleu taille 44', 'VRM-41', '80.0', DR, { regle: { actives: false, accepte: null, refuse: null, offresFaites: null } });
  const R2 = () => annonce('110000000302', 'Adidas Samba blanc taille 42', 'VRM-42', '90.0', DR, { regle: { actives: true, accepte: '70.0', refuse: '50.0', offresFaites: 2 } });
  const R3 = () => annonce('110000000303', 'Salomon XT-6 noir taille 43', '', '120.0', DR, { type: 'Chinese' });
  const R4 = () => annonce('110000000304', 'Puma Suede gris taille 42', 'VRM-44', '60.0', DR, { statut: 'Completed' });
  const R5 = () => annonce('110000000305', 'Vans Old Skool noir taille 41', 'VRM-45', '50.0', DR, { devise: 'USD' });
  const R6 = () => annonce('120000000306', 'Asics Gel 1130 argent taille 39', 'VRM-46', '70.0', DR);
  const R7 = () => annonce('110000000307', 'New Balance 550 gris taille 44', 'VRM-47', '100.0', iso(Date.now() + 2 * JOUR));
  const pousserR = () => { ebay['at-J'].actives.push(R1(), R2(), R3(), R4(), R5()); ebay['at-J'].programmees.push(R7()); ebay['at-A2'].actives.push(R6()); };
  const avecR = () => { remettre(); remettreBase(); pousserR(); };
  const RA_ = (id) => [...ebay['at-J'].actives, ...ebay['at-J'].programmees, ...ebay['at-A2'].actives].find((x) => x.itemId === id);
  const POSE = (itemId, accepte, prixVu, attendu, extra) => ({ action: 'regleoffre', itemId, accepte, prixVu, attendu, confirme: true, ...(extra || {}) });
  const NUL = { accepte: null, refuse: null };
  const offresDe = (owner, suffixe) => { const l = lignes.find((x) => x.owner === owner && x.id === 'ebay_offres' + (suffixe || '')); return l && l.data ? (l.data.items || {}) : null; };
  const revs = (j) => auCompte(j).filter((x) => x.appel === 'ReviseFixedPriceItem');
  const innerRev = (j) => { const r = revs(j)[0]; return r ? ((/<ReviseFixedPriceItemRequest[^>]*>([\s\S]*)<\/ReviseFixedPriceItemRequest>/.exec(r.corps) || [])[1] || '') : ''; };
  const getsApres = (j) => { const a = auCompte(j); const i = a.findIndex((x) => x.appel === 'ReviseFixedPriceItem'); return i < 0 ? 0 : a.slice(i + 1).filter((x) => x.appel === 'GetItem').length; };
  const zero = (o) => chezEbay(o.journal).length === 0;

  await essaie('[R-conf]', async () => {
    for (const corps of [{ itemId: '110000000301', accepte: 72, prixVu: 80, attendu: NUL }, { itemId: '110000000302', accepte: null, refuse: null }]) {
      for (const confirme of [undefined, 'true', 1]) {
        avecR();
        const o = await app(JWT_J, { action: 'regleoffre', ...corps, ...(confirme === undefined ? {} : { confirme }) });
        dit(o.code === 400 && o.corps && o.corps.reason === 'confirmation' && zero(o),
          `[R-conf] ${corps.accepte === null ? 'retrait' : 'pose'} sans confirmation explicite (${JSON.stringify(confirme)}) ⇒ 400, zéro appel eBay`, `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
      }
    }
  });
  await essaie('[R-id]', async () => {
    for (const itemId of ['12a', '110</ItemID><X>', '']) {
      avecR();
      const o = await app(JWT_J, POSE(itemId, 72, 80, NUL));
      dit(o.code === 400 && /annonce eBay invalide/.test((o.corps && o.corps.error) || '') && zero(o), `[R-id] identifiant ${JSON.stringify(itemId)} ⇒ 400 « annonce eBay invalide », zéro appel`, `HTTP ${o.code}`);
    }
  });
  await essaie('[R-mont]', async () => {
    const cas = [[{ accepte: 0 }, 'montant'], [{ accepte: -5 }, 'montant'], [{ accepte: '72' }, 'montant'], [{ accepte: 72.555 }, 'montant'], [{ accepte: 1e9 }, 'montant'], [{ accepte: undefined }, 'montant'],
      [{ accepte: null, refuse: 60 }, 'refuse-seul'], [{ accepte: 60, refuse: 60 }, 'refuse'], [{ accepte: 60, refuse: 70 }, 'refuse'], [{ accepte: 72, refuse: 0 }, 'refuse-montant'],
      // (11 octobre, revue — tour 2) des montants qui s'arrondissent à 0 : « > 0 »
      // les laissait passer, et eBay recevait « 0.00 ».
      [{ accepte: 1e-9, sousMoitie: true }, 'montant'], [{ accepte: 5e-324, sousMoitie: true }, 'montant'], [{ accepte: 0.004 }, 'montant'], [{ accepte: 72, refuse: 1e-9 }, 'refuse-montant'], [{ accepte: 72, refuse: 5e-324 }, 'refuse-montant']];
    for (const [m, code] of cas) {
      avecR();
      const corps = { action: 'regleoffre', itemId: '110000000301', prixVu: 80, attendu: NUL, confirme: true, ...m };
      if (m.accepte === undefined) delete corps.accepte;
      const o = await app(JWT_J, corps);
      dit(o.code === 400 && o.corps && o.corps.reason === code && zero(o), `[R-mont] ${JSON.stringify(m)} ⇒ 400 « ${code} », zéro appel eBay`, `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    }
  });
  await essaie('[R-prixvu]', async () => {
    for (const pv of [undefined, '80', 0]) {
      avecR();
      const c = POSE('110000000301', 72, pv, NUL); if (pv === undefined) delete c.prixVu;
      const o = await app(JWT_J, c);
      dit(o.code === 400 && o.corps && o.corps.reason === 'prix-vu' && zero(o), `[R-prixvu] prixVu ${JSON.stringify(pv)} ⇒ 400 « prix-vu », zéro appel`, `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    }
    avecR(); RA_('110000000301').prix = '120.0';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o.code === 409 && o.corps.reason === 'prix-change' && o.corps.prix === 120 && o.corps.lecture && o.corps.lecture.prix === 120 && appels(o.journal) === 'GetMyeBaySelling,GetItem' && revs(o.journal).length === 0,
      '[R-prixvu] le prix a changé chez eBay (120 € quand il voyait 80 €) ⇒ 409 « prix-change », la lecture rendue, AUCUNE révision', `HTTP ${o.code} · ${appels(o.journal)}`);
  });
  await essaie('[R-sous-moitie]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000301', 7, 80, NUL));
    dit(o.code === 400 && o.corps.reason === 'sous-moitie' && zero(o), '[R-sous-moitie] 7 € sur une annonce à 80 € sans confirmation explicite ⇒ 400, zéro appel', `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    avecR();
    const o2 = await app(JWT_J, POSE('110000000301', 7, 80, NUL, { sousMoitie: true }));
    dit(o2.code === 200 && /<BestOfferAutoAcceptPrice currencyID="EUR">7\.00<\/BestOfferAutoAcceptPrice>/.test(innerRev(o2.journal)), '[R-sous-moitie] confirmé (sousMoitie:true) ⇒ la révision part avec 7.00', `HTTP ${o2.code}`);
    avecR();
    const o3 = await app(JWT_J, POSE('110000000301', 40, 80, NUL));
    dit(o3.code === 200 && revs(o3.journal).length === 1, '[R-sous-moitie] 40 € sur 80 € (50 % pile) n\'est PAS « trop bas » ⇒ passe sans drapeau', `HTTP ${o3.code} · ${o3.corps && o3.corps.reason}`);
  });
  await essaie('[R-attendu]', async () => {
    for (const at of [undefined, 'x', { accepte: '70' }]) {
      avecR();
      const c = POSE('110000000302', 75, 90, at); if (at === undefined) delete c.attendu;
      const o = await app(JWT_J, c);
      dit(o.code === 400 && o.corps.reason === 'attendu' && zero(o), `[R-attendu] attendu ${JSON.stringify(at)} ⇒ 400 « attendu », zéro appel`, `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    }
    avecR();
    const o = await app(JWT_J, POSE('110000000302', 75, 90, NUL));
    dit(o.code === 409 && o.corps.reason === 'regle-changee' && o.corps.lecture && o.corps.lecture.accepte === 70 && revs(o.journal).length === 0,
      '[R-attendu] il voyait « aucune règle », eBay en a une (70/50) ⇒ 409 « regle-changee », la lecture rendue, aucune révision', `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    avecR();
    const o2 = await app(JWT_J, POSE('110000000302', 75, 90, 'inconnu'));
    dit(o2.code === 409 && o2.corps.reason === 'regle-existante' && revs(o2.journal).length === 0, '[R-attendu] règle « pas lue » et eBay en a une ⇒ 409 « regle-existante », rien n\'est remplacé', `HTTP ${o2.code} · ${o2.corps && o2.corps.reason}`);
    avecR();
    const o3 = await app(JWT_J, POSE('110000000301', 72, 80, 'inconnu'));
    dit(o3.code === 200 && revs(o3.journal).length === 1, '[R-attendu] règle « pas lue » et eBay n\'en a aucune ⇒ la pose part', `HTTP ${o3.code}`);
    avecR();
    const o4 = await app(JWT_J, POSE('110000000302', 70, 90, 'inconnu', { refuse: 50 }));
    dit(o4.code === 200 && o4.corps.inchange === true && revs(o4.journal).length === 0, '[R-attendu] la même règle déjà chez eBay ⇒ 200 « inchangée » (l\'idempotence passe avant)', `HTTP ${o4.code}`);
  });
  await essaie('[R-prix]', async () => {
    for (const a of [80, 80.01]) {
      avecR();
      const o = await app(JWT_J, POSE('110000000301', a, 80, NUL));
      dit(o.code === 409 && o.corps.reason === 'seuil-prix' && o.corps.prix === 80 && appels(o.journal) === 'GetMyeBaySelling,GetItem',
        `[R-prix] un seuil de ${a} € sur une annonce à 80 € (relu chez eBay) ⇒ 409 « seuil-prix », aucune révision`, `HTTP ${o.code} · ${o.corps && o.corps.reason} · ${appels(o.journal)}`);
    }
    avecR();
    const o = await app(JWT_J, POSE('110000000301', 79.99, 80, NUL));
    dit(o.code === 200 && revs(o.journal).length === 1, '[R-prix] 79,99 € sur 80 € passe', `HTTP ${o.code}`);
  });
  await essaie('[R-pose]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const exact = '<Item><ItemID>110000000301</ItemID><BestOfferDetails><BestOfferEnabled>true</BestOfferEnabled></BestOfferDetails><ListingDetails><BestOfferAutoAcceptPrice currencyID="EUR">72.00</BestOfferAutoAcceptPrice></ListingDetails></Item>';
    dit(appels(o.journal) === 'GetMyeBaySelling,GetItem,ReviseFixedPriceItem,GetItem', '[R-pose] relire la liste, relire l\'annonce, réviser, relire — dans cet ordre', appels(o.journal));
    dit(innerRev(o.journal) === exact && !/DeletedField/.test(innerRev(o.journal)), '[R-pose] le corps de la révision est EXACTEMENT celui attendu (offres activées + seuil 72.00 EUR)', innerRev(o.journal).slice(0, 220));
    dit(o.code === 200 && o.corps.ok === true && o.corps.verifie === true && o.corps.lecture && o.corps.lecture.accepte === 72, '[R-pose] 200, vérifiée par la relecture (eBay accepte dès 72 €)', `HTTP ${o.code} · verifie=${o.corps && o.corps.verifie}`);
    const it = (offresDe(J) || {})['110000000301'];
    dit(!!it && it.lu === true && it.accepte === 72 && it.offresActives === true && it.par === 'regle', '[R-pose] rangée dans ebay_offres (owner J) : la lecture d\'eBay, par « regle »', JSON.stringify(it));
  });
  await essaie('[R-marque]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const marque = o.journal.find((x) => x.ou === 'base' && /ebay_offres/.test(x.corps) && /en-cours/.test(x.corps));
    const rev = revs(o.journal)[0];
    dit(!!marque && !!rev && marque.seq < rev.seq, '[R-marque] la base est marquée « en cours » AVANT l\'écriture chez eBay', `marque=${marque && marque.seq} · révision=${rev && rev.seq}`);
    avecR(); mode.offresEcritureKo = true;
    const o2 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o2.code === 503 && o2.corps.reason === 'note' && revs(o2.journal).length === 0, '[R-marque] le marqueur ne s\'écrit pas ⇒ 503 « note », AUCUNE révision chez eBay', `HTTP ${o2.code} · ${o2.corps && o2.corps.reason}`);
    avecR(); lignes.push({ owner: J, id: 'ebay_offres', data: { items: { '110000000302': { lu: true, offresActives: true, accepte: 70, refuse: 50, devise: 'EUR', prix: 90, lueA: 5, par: 'sync' } }, capturedAt: 5 } });
    const avant = JSON.stringify(lignes.find((x) => x.id === 'ebay_offres'));
    mode.offresKo = true;
    const o3 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o3.code === 503 && o3.corps.reason === 'note' && revs(o3.journal).length === 0 && JSON.stringify(lignes.find((x) => x.id === 'ebay_offres')) === avant,
      '[R-marque] la ligne ebay_offres illisible ⇒ 503 « note », aucune révision, et la ligne n\'est PAS réécrite depuis le vide', `HTTP ${o3.code}`);
  });
  await essaie('[R-refus]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL, { refuse: 60 }));
    dit(o.code === 200 && /<ListingDetails><BestOfferAutoAcceptPrice currencyID="EUR">72\.00<\/BestOfferAutoAcceptPrice><MinimumBestOfferPrice currencyID="EUR">60\.00<\/MinimumBestOfferPrice><\/ListingDetails>/.test(innerRev(o.journal)),
      '[R-refus] le refus part DANS ListingDetails, après l\'acceptation', innerRev(o.journal).slice(0, 220));
  });
  await essaie('[R-actif]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000302', 75, 90, { accepte: 70, refuse: 50 }, { refuse: 50 }));
    dit(o.code === 200 && revs(o.journal).length === 1 && !/BestOfferDetails/.test(innerRev(o.journal)), '[R-actif] offres déjà actives ⇒ pas de <BestOfferDetails> (eBay le verrouille quand des offres attendent)', innerRev(o.journal).slice(0, 200));
  });
  await essaie('[R-idem]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000302', 70, 90, { accepte: 70, refuse: 50 }, { refuse: 50 }));
    dit(o.code === 200 && o.corps.inchange === true && revs(o.journal).length === 0, '[R-idem] la même règle déjà posée ⇒ 200 « inchangée », AUCUNE révision', `HTTP ${o.code} · ${appels(o.journal)}`);
    avecR(); mode.getitem = 'sans-bestoffer';
    const o2 = await app(JWT_J, POSE('110000000302', 70, 90, { accepte: 70, refuse: 50 }, { refuse: 50 }));
    dit(o2.code === 200 && !o2.corps.inchange && revs(o2.journal).length === 1, '[R-idem] offres actives NON prouvées (pas de BestOfferDetails) ⇒ l\'idempotence ne joue pas : la révision part', `HTTP ${o2.code} · inchange=${o2.corps && o2.corps.inchange}`);
  });
  await essaie('[R-retrait]', async () => {
    avecR();
    const o = await app(JWT_J, { action: 'regleoffre', itemId: '110000000302', accepte: null, refuse: null, confirme: true });
    dit(innerRev(o.journal) === '<Item><ItemID>110000000302</ItemID></Item><DeletedField>Item.ListingDetails.BestOfferAutoAcceptPrice</DeletedField><DeletedField>Item.ListingDetails.MinimumBestOfferPrice</DeletedField>' && !/BestOfferEnabled/.test(innerRev(o.journal)),
      '[R-retrait] retirer ⇒ DeletedField des deux seuils, sans toucher aux offres (aucun BestOfferEnabled)', innerRev(o.journal));
    dit(o.code === 200 && o.corps.verifie === true && o.corps.lecture && o.corps.lecture.accepte === null, '[R-retrait] relue « aucune règle » ⇒ vérifiée', `HTTP ${o.code} · verifie=${o.corps && o.corps.verifie}`);
  });
  await essaie('[R-garde-refus]', async () => {
    avecR();
    const o = await app(JWT_J, POSE('110000000302', 72, 90, { accepte: 70, refuse: 50 }));
    dit(o.code === 200 && /<MinimumBestOfferPrice currencyID="EUR">50\.00<\/MinimumBestOfferPrice>/.test(innerRev(o.journal)) && !/DeletedField/.test(innerRev(o.journal)) && o.corps.verifie === true,
      '[R-garde-refus] sans clé « refuse », le refus d\'eBay (50 €) est RENVOYÉ dans le même appel, rien n\'est effacé', `HTTP ${o.code} · ${innerRev(o.journal).slice(0, 200)}`);
    avecR(); mode.regle = 'warning-21992';
    const o2 = await app(JWT_J, POSE('110000000302', 72, 90, { accepte: 70, refuse: 50 }));
    dit(o2.code === 200 && o2.corps.verifie === false && (o2.corps.avertissements || []).some((x) => /AutoDecline/.test(x)), '[R-garde-refus] eBay fait sauter le refus (21992) ⇒ « pas vérifiée », et l\'avertissement est rendu', `verifie=${o2.corps && o2.corps.verifie}`);
    avecR(); Object.assign(RA_('110000000302').regle, { accepte: '80.0', refuse: '75.0' });
    const o3 = await app(JWT_J, POSE('110000000302', 72, 90, { accepte: 80, refuse: 75 }));
    dit(o3.code === 409 && o3.corps.reason === 'refuse-existant' && revs(o3.journal).length === 0, '[R-garde-refus] eBay refuse déjà sous 75 € et la règle demandée est 72 € ⇒ 409, aucune révision', `HTTP ${o3.code} · ${o3.corps && o3.corps.reason}`);
  });
  await essaie('[R-ack]', async () => {
    avecR(); mode.regle = '503-apres';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it = (offresDe(J) || {})['110000000301'];
    dit(o.code === 200 && o.corps.verifie === true && o.corps.apresIncertain === true && it && it.lu === true && it.accepte === 72, '[R-ack] 503 en HTML APRÈS avoir écrit, relu « posée » ⇒ 200 vérifiée (apresIncertain), la lecture rangée', `HTTP ${o.code}`);
    avecR(); mode.regle = '503-avant';
    const o2 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it2 = (offresDe(J) || {})['110000000301'];
    dit(o2.code === 504 && o2.corps.reason === 'incertain' && o2.corps.lecture && o2.corps.lecture.lu===false && it2?.lu===false && it2?.observee?.accepte===null, '[R-ack] 503 AVANT d\'écrire ⇒ 504 « incertain » conservé incertain avec la dernière observation — jamais « refusé »', `HTTP ${o2.code}`);
    for (const r of ['503-apres', 'reseau-apres']) {
      avecR(); mode.regle = r; mode.getitemApres = 'ko';
      const o3 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
      const it3 = (offresDe(J) || {})['110000000301'];
      dit(o3.code === 504 && it3 && it3.lu === false && it3.raison === 'incertain', `[R-ack] ${r} et relecture ratée ⇒ 504, rangé « incertain » (jamais 422, jamais l'ancienne lecture)`, `HTTP ${o3.code} · ${JSON.stringify(it3)}`);
    }
  });
  await essaie('[R-systeme]', async () => {
    avecR(); mode.regle = 'failure-systeme-applique';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o.code === 200 && o.corps.verifie === true, '[R-systeme] eBay écrit PUIS répond « panne interne » (SystemError) ⇒ relu posé : 200 vérifiée — jamais « rien n\'a changé »', `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    avecR(); mode.regle = 'failure-systeme';
    const o2 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o2.code === 504 && o2.corps.reason === 'incertain' && o2.corps.lecture && (o2.corps.erreurs || [])[0] && o2.corps.erreurs[0].classe === 'SystemError', '[R-systeme] panne d\'eBay sans écriture ⇒ 504 « incertain » avec la lecture, et la classe de l\'erreur rendue', `HTTP ${o2.code}`);
    avecR(); mode.regle = 'failure-sans-classe';
    const o3 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o3.code === 504 && o3.corps.reason === 'incertain', '[R-systeme] un échec sans classe ⇒ « incertain », jamais « refusé »', `HTTP ${o3.code}`);
  });
  await essaie('[R-ebay-refus]', async () => {
    avecR(); mode.regle = 'refus-prix';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it = (offresDe(J) || {})['110000000301'];
    dit(o.code === 422 && o.corps.reason === 'refus' && (o.corps.erreurs || [])[0] && o.corps.erreurs[0].code === '23004' && o.corps.erreurs[0].classe === 'RequestError' && sansJeton(o),
      '[R-ebay-refus] eBay refuse (RequestError 23004) ⇒ 422, son message et son code — sans aucun jeton', `HTTP ${o.code}`);
    dit(!!it && it.lu === true && it.accepte === null && it.raison !== 'en-cours', '[R-ebay-refus] la ligne rangée est la relecture (rien n\'a changé), jamais le marqueur « en cours »', JSON.stringify(it));
    avecR(); mode.regle = 'refus-prix'; mode.getitemApres = 'ko';
    const o2 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it2 = (offresDe(J) || {})['110000000301'];
    dit(o2.code === 422 && it2 && it2.lu === true && it2.accepte === null, '[R-ebay-refus] relecture ratée ⇒ ce qu\'on avait lu AVANT (lu, valeurs d\'avant)', JSON.stringify(it2));
  });
  await essaie('[R-warning]', async () => {
    avecR(); mode.regle = 'warning-21992';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL, { refuse: 60 }));
    dit(o.code === 200 && o.corps.ok === true && (o.corps.avertissements || []).some((x) => /AutoDecline/.test(x)) && o.corps.verifie === false, '[R-warning] Ack Warning ⇒ 200, l\'avertissement d\'eBay rendu, « pas vérifiée » (le refus a sauté)', `verifie=${o.corps && o.corps.verifie}`);
  });
  await essaie('[R-partiel]', async () => {
    avecR(); mode.regle = 'warning-partiel';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it = (offresDe(J) || {})['110000000301'];
    dit(o.code === 200 && o.corps.verifie === false && it?.lu===false && it?.observee?.offresActives===true && it?.observee?.accepte===null, '[R-partiel] eBay active les offres mais ignore le montant ⇒ « pas vérifiée », conservé incertain avec la dernière observation', JSON.stringify(it));
  });
  // L'autre moitié : les MONTANTS sont là, mais les offres sont COUPÉES — le
  // seuil ne joue pas. Des montants conformes ne suffisent pas à « vérifiée ».
  await essaie('[R-partiel] offres coupées', async () => {
    avecR(); mode.regle = 'montant-sans-offres';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it = (offresDe(J) || {})['110000000301'];
    dit(o.code === 200 && o.corps.verifie === false && it?.lu===false && it?.observee?.offresActives===false && it?.observee?.accepte===72, '[R-partiel] eBay garde le montant mais coupe les offres ⇒ « pas vérifiée » (le seuil ne joue pas), conservé incertain avec la dernière observation', `verifie=${o.corps && o.corps.verifie} · ${JSON.stringify(it)}`);
  });
  await essaie('[R-ecart]', async () => {
    avecR(); mode.regle = 'ignore';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it = (offresDe(J) || {})['110000000301'];
    dit(o.code === 200 && o.corps.verifie === false && o.corps.lecture && o.corps.lecture.lu===false && it?.lu===false && it?.observee?.accepte===null && getsApres(o.journal) === 2,
      '[R-ecart] eBay dit « fait » mais n\'a rien appliqué ⇒ « pas vérifiée », après une relecture DIFFÉRÉE (2 GetItem)', `verifie=${o.corps && o.corps.verifie} · ${getsApres(o.journal)} GetItem après`);
  });
  await essaie('[Suite-incertain]',async()=>{
    for(const modeEcriture of ['success','503-apres']){
      avecR();mode.getitemApres='toujours-ancien';mode.regle=modeEcriture;
      const o=await app(JWT_J,POSE('110000000301',72,80,NUL));const range=offresDe(J)?.['110000000301'];
      dit(Number(RA_('110000000301').regle.accepte)===72 && range?.lu===false && ['incertain','apres-ecriture'].includes(range.raison) && o.corps.lecture?.lu===false,'[Suite-incertain] eBay tient 72 mais deux lectures restent anciennes : le doute est conservé en base et dans la réponse ('+modeEcriture+')');
    }
    avecR();mode.getitem='description-piegee';
    const o=await app(JWT_J,POSE('110000000301',72,80,NUL));
    dit(o.code===200 && o.corps.verifie===true && o.corps.lecture.prix===80,'[Suite-XML] les balises financières dans une description CDATA ne deviennent pas des prix ou seuils');
  });
  await essaie('[R-delai]', async () => {
    avecR(); mode.getitemApres = 'ancien-puis-nouveau';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o.code === 200 && o.corps.verifie === true && getsApres(o.journal) === 2, '[R-delai] eBay montre la révision un instant plus tard ⇒ la 2ᵉ relecture la voit : vérifiée', `verifie=${o.corps && o.corps.verifie} · ${getsApres(o.journal)} GetItem après`);
  });
  await essaie('[R-offres-inconnues]', async () => {
    avecR(); mode.getitemApres = 'sans-bestoffer';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    dit(o.code === 200 && o.corps.verifie === null && o.corps.lecture && o.corps.lecture.offresActives === null, '[R-offres-inconnues] montant relu mais offres activées ou non : pas lu ⇒ « pas vérifiée » (null), jamais « vérifiée »', `verifie=${o.corps && o.corps.verifie}`);
  });
  await essaie('[R-relu-ko]', async () => {
    avecR(); mode.getitemApres = 'ko';
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it = (offresDe(J) || {})['110000000301'];
    dit(o.code === 200 && o.corps.verifie === null && it && it.lu === false && it.raison === 'apres-ecriture', '[R-relu-ko] eBay a dit « fait », la relecture rate ⇒ verifie null, rangé « pas relue » — jamais « aucune »', JSON.stringify(it));
  });
  await essaie('[R-ordre]', async () => {
    avecR();
    const futur = Date.now() + H;
    lignes.push({ owner: J, id: 'ebay_offres', data: { items: { '110000000302': { lu: true, offresActives: true, accepte: 66, refuse: null, devise: 'EUR', prix: 90, lueA: futur, par: 'regle' } }, capturedAt: futur } });
    const o = await app(JWT_J, { action: 'regleoffrelire', itemIds: ['110000000302'] });
    const it = (offresDe(J) || {})['110000000302'];
    dit(o.code === 200 && it && it.accepte === 66 && it.lueA === futur, '[R-ordre] une lecture plus ANCIENNE n\'écrase pas une entrée plus récente', JSON.stringify(it));
    const o2 = await app(JWT_J, POSE('110000000302', 75, 90, { accepte: 70, refuse: 50 }, { refuse: 50 }));
    const it2 = (offresDe(J) || {})['110000000302'];
    dit(o2.code === 200 && it2 && it2.accepte === 75 && it2.par === 'regle', '[R-ordre] une pose (marqueur forcé) la remplace bien', JSON.stringify(it2));
  });
  await essaie('[R-avant]', async () => {
    const cas = [
      ['GetItem avant KO', () => { mode.getitem = 'ko'; }, POSE('110000000301', 72, 80, NUL), 503, 'pas-su'],
      ['GetItem tronqué', () => { mode.getitem = 'tronque'; }, POSE('110000000301', 72, 80, NUL), 503, 'pas-su'],
      ['liste KO', () => { mode.liste = 'ko'; }, POSE('110000000301', 72, 80, NUL), 503, 'pas-su'],
      ['programmée (pose)', () => {}, POSE('110000000307', 70, 100, NUL), 409, 'programmee'],
      ['programmée (retrait)', () => {}, { action: 'regleoffre', itemId: '110000000307', accepte: null, refuse: null, confirme: true }, 409, 'programmee'],
      ['absente d\'une liste complète', () => {}, POSE('990000000001', 70, 100, NUL), 409, 'pas-sur-ce-compte'],
      ['terminée (R4)', () => {}, POSE('110000000304', 40, 60, NUL), 409, 'plus-en-vente'],
      ['enchère (R3)', () => {}, POSE('110000000303', 90, 120, NUL), 409, 'format'],
      ['dollars (R5)', () => {}, POSE('110000000305', 40, 50, NUL), 409, 'devise'],
    ];
    for (const [nom, prep, corps, code, reason] of cas) {
      avecR(); prep();
      const o = await app(JWT_J, corps);
      dit(o.code === code && o.corps && o.corps.reason === reason && revs(o.journal).length === 0, `[R-avant] ${nom} ⇒ ${code} « ${reason} », aucune révision`, `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
      if (nom === 'programmée (retrait)') dit(/annule sa programmation/.test(o.corps.error || ''), '[R-avant] et le message du retrait parle d\'annuler la programmation', o.corps.error);
    }
  });
  await essaie('[R-range]', async () => {
    avecR(); lignes.push({ owner: J, id: 'ebay_offres', data: { items: { '110000000302': { lu: true, offresActives: true, accepte: 70, refuse: 50, devise: 'EUR', prix: 90, lueA: 5, par: 'sync' } }, capturedAt: 5 } });
    const o = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const its = offresDe(J) || {};
    dit(o.code === 200 && its['110000000302'] && its['110000000302'].accepte === 70 && its['110000000301'] && its['110000000301'].accepte === 72, '[R-range] la ligne est FUSIONNÉE : l\'entrée de 302 est gardée, celle de 301 ajoutée', Object.keys(its).join(','));
    avecR(); mode.offresEcritureKoApres = true;
    const o2 = await app(JWT_J, POSE('110000000301', 72, 80, NUL));
    const it2 = (offresDe(J) || {})['110000000301'];
    dit(o2.code === 200 && o2.corps.range === false && it2 && it2.lu === false && it2.raison === 'en-cours', '[R-range] eBay a posé mais VRM n\'a pas pu le noter ⇒ range:false, et la base garde « en cours » (jamais l\'ancien « aucune »)', `range=${o2.corps && o2.corps.range} · ${JSON.stringify(it2)}`);
  });
  await essaie('[R-compte]', async () => {
    await avecDeuxComptes(); pousserR();
    const o = await app(JWT_J, POSE('120000000306', 60, 70, NUL, { compte: CLE_A2 }));
    const parti = auCompte(o.journal);
    const wA2 = o.journal.filter((x) => x.ou === 'base' && x.corps.includes(`"id":"ebay_offres_${CLE_A2}"`));
    const wJ = o.journal.filter((x) => x.ou === 'base' && x.corps.includes('"id":"ebay_offres"'));
    dit(o.code === 200 && parti.length > 0 && parti.every((x) => x.jeton === 'at-A2') && wA2.length > 0 && wJ.length === 0,
      '[R-compte] l\'annonce de julien_pro ⇒ tout part avec SON jeton, rangé dans ebay_offres_{clé} (jamais la ligne du premier compte)', `HTTP ${o.code} · ${parti.map((x) => x.jeton).join(',')}`);
    await avecDeuxComptes(); pousserR();
    const o2 = await app(JWT_J, POSE('120000000306', 60, 70, NUL));
    dit(o2.code === 409 && o2.corps.reason === 'pas-sur-ce-compte' && revs(o2.journal).length === 0, '[R-compte] la même annonce SANS son compte (donc sur le premier) ⇒ 409 « pas sur ce compte », aucune révision', `HTTP ${o2.code} · ${o2.corps && o2.corps.reason}`);
    await avecDeuxComptes(); pousserR();
    const o3 = await app(JWT_B, POSE('120000000306', 60, 70, NUL, { compte: CLE_A2 }));
    dit((o3.code === 404 || o3.code === 403) && zero(o3), '[R-compte] B désigne le compte de Julien ⇒ 404/403, zéro appel eBay', `HTTP ${o3.code}`);
  });
  await essaie('[R-lire]', async () => {
    avecR(); mode.getitemLent = true;
    const o = await app(JWT_J, { action: 'regleoffrelire', itemIds: ['110000000301', '110000000302', '990000000001'] });
    const its = offresDe(J) || {};
    dit(o.code === 200 && o.corps.lectures['110000000301'].lu === true && o.corps.lectures['110000000302'].offresFaites === 2 && its['110000000301'] && its['110000000302'] && its['110000000302'].par === 'relire',
      '[R-lire] 301 et 302 relus et rangés (302 : 2 offres faites)', JSON.stringify(Object.keys(its)));
    dit(o.corps.lectures['990000000001'] && o.corps.lectures['990000000001'].raison === 'pas-sur-ce-compte' && !its['990000000001'], '[R-lire] une annonce qui n\'est pas sur ce compte : dite, jamais rangée');
    dit(maxGetEnVol === 1, '[R-lire] les GetItem partent l\'un après l\'autre', `max en vol ${maxGetEnVol}`);
    for (const ids of [Array.from({ length: 21 }, (_, i) => String(110000000400 + i)), '110000000301', ['110000000301', 'abc']]) {
      avecR();
      const x = await app(JWT_J, { action: 'regleoffrelire', itemIds: ids });
      dit(x.code === 400 && x.corps.reason === 'annonces' && zero(x), `[R-lire] liste invalide (${Array.isArray(ids) ? ids.length + ' ids' : 'pas un tableau'}) ⇒ 400, zéro appel`, `HTTP ${x.code}`);
    }
    avecR(); mode.liste = 'ko';
    const o2 = await app(JWT_J, { action: 'regleoffrelire', itemIds: ['110000000301'] });
    dit(o2.code === 503 && !o2.journal.some((x) => x.ou === 'base' && /ebay_offres/.test(x.corps)), '[R-lire] liste illisible ⇒ 503, rien n\'est rangé');
    avecR(); mode.getitem = 'tronque';
    const o3 = await app(JWT_J, { action: 'regleoffrelire', itemIds: ['110000000301'] });
    dit(o3.code === 200 && o3.corps.lectures['110000000301'].lu === false && o3.corps.lectures['110000000301'].raison === 'lecture-ratee', '[R-lire] une réponse tronquée ⇒ « lecture ratée », jamais « aucune »', JSON.stringify(o3.corps.lectures));
  });
  await essaie('[R-sync]', async () => {
    avecR();
    const o = await app(JWT_J, { action: 'sync' });
    const nAct = ebay['at-J'].actives.length;
    const nGet = auCompte(o.journal).filter((x) => x.appel === 'GetItem').length;
    const w = ecrit(o.journal, 'ebay_offres');
    const L = ecrit(o.journal, 'ebay_listings');
    dit(nGet === Math.min(20, nAct), '[R-sync] la synchro fait autant de GetItem qu\'avant (un par annonce en ligne, 20 au plus) — aucun appel de plus', `${nGet} GetItem pour ${nAct} annonce(s)`);
    dit(!!w && w.data.items['110000000301'] && w.data.items['110000000301'].accepte === null && w.data.items['110000000302'] && w.data.items['110000000302'].accepte === 70 && w.data.items['110000000302'].par === 'sync',
      '[R-sync] la règle de chaque annonce est rangée dans ebay_offres (R1 aucune, R2 70 €)', w ? Object.keys(w.data.items).join(',') : 'rien');
    dit(!!L && L.data.items.every((x) => !x.detail || (!('_regle' in x.detail) && !('regle' in x.detail))), '[R-sync] ebay_listings ne porte AUCUNE règle (une ligne, un propriétaire)');
    dit(o.corps.lu && o.corps.lu.regles === true, '[R-sync] la réponse dit que les règles ont été rangées');
    avecR(); mode.offresKo = true;
    const o2 = await app(JWT_J, { action: 'sync' });
    dit(ecrit(o2.journal, 'ebay_listings') !== null && ecrit(o2.journal, 'ebay_offres') === null && o2.corps.lu.regles === false, '[R-sync] ligne des règles illisible ⇒ annonces rangées, règles NON réécrites');
    avecR(); mode.getitemKoPour = '110000000302';
    const o3 = await app(JWT_J, { action: 'sync' });
    const w3 = ecrit(o3.journal, 'ebay_offres');
    dit(!!w3 && w3.data.items['110000000302'] && w3.data.items['110000000302'].lu === false, '[R-sync] GetItem raté pour une annonce ⇒ son entrée « pas lue »', w3 ? JSON.stringify(w3.data.items['110000000302']) : 'rien');
  });
  // (16 nov., H24 de la revue serveur) Les GetItem de la synchro partent 4 à la fois (plus en série :
  // 20 × 25 s dépassaient le temps de la route, commandes et règles n'étaient jamais rangées).
  await essaie('[R-sync-parallele]', async () => {
    avecR(); mode.getitemLent = true;
    for (let i = 0; i < 9; i++) ebay['at-J'].actives.push(annonce(String(110000000500 + i), 'Paire ' + i, 'VRM-5' + i, '50.00', '2026-11-01T10:00:00.000Z'));
    const o = await app(JWT_J, { action: 'sync' });
    const nAct = ebay['at-J'].actives.length;
    const nGet = auCompte(o.journal).filter((x) => x.appel === 'GetItem').length;
    const L = ecrit(o.journal, 'ebay_listings');
    dit(o.code === 200 && nGet === Math.min(20, nAct) && maxGetEnVol > 1 && maxGetEnVol <= 4,
      '[R-sync-parallele] H24 : les GetItem de la synchro partent à plusieurs (4 au plus), un par annonce', `${nGet} GetItem pour ${nAct} · max en vol ${maxGetEnVol}`);
    dit(!!L && L.data.items.filter((x) => x.detail).length === Math.min(20, nAct), '[R-sync-parallele] … et chaque annonce garde SON détail (aucun mélange)', L ? String(L.data.items.filter((x) => x.detail).length) : 'rien');
  });
  await essaie('[R-prix-change]', async () => {
    const regleR2 = () => lignes.push({ owner: J, id: 'ebay_offres', data: { items: { '110000000302': { lu: true, offresActives: true, accepte: 70, refuse: 50, devise: 'EUR', prix: 90, lueA: Date.now() - H, par: 'sync' }, '110000000301': { lu: true, offresActives: false, accepte: null, refuse: null, devise: 'EUR', prix: 80, lueA: Date.now() - H, par: 'sync' } }, capturedAt: 5 } });
    avecR(); regleR2();
    const o = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '95', prixVu: '90' });
    const marque = o.journal.find((x) => x.ou === 'base' && /ebay_offres/.test(x.corps) && /en-cours/.test(x.corps));
    const rev = auCompte(o.journal).find((x) => x.appel === 'ReviseInventoryStatus');
    dit(!!marque && !!rev && marque.seq < rev.seq, '[R-prix-change] une annonce à règle : marquée « en cours » AVANT le changement de prix', `${marque && marque.seq} < ${rev && rev.seq}`);
    const it = (offresDe(J) || {})['110000000302'];
    dit(o.code === 200 && o.corps.regle && o.corps.regle.tombee === true && o.corps.regle.avant && o.corps.regle.avant.accepte === 70 && it && it.accepte === null,
      '[R-prix-change] eBay a fait tomber la règle ⇒ « tombée », ce qu\'elle était, et l\'entrée relue (aucune)', JSON.stringify(o.corps.regle));
    avecR(); regleR2(); mode.prix = 'garde';
    const o2 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '95', prixVu: '90' });
    dit(o2.code === 200 && o2.corps.regle.tombee === false && o2.corps.regle.lecture.accepte === 70 && o2.corps.regle.lecture.prix === 95, '[R-prix-change] eBay l\'a gardée ⇒ « pas tombée », relue à 70 € sur un prix de 95 €', JSON.stringify(o2.corps.regle));
    avecR(); regleR2(); mode.prix = 'refus-23004';
    const o3 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '65', prixVu: '90' });
    const it3 = (offresDe(J) || {})['110000000302'];
    dit(o3.code === 422 && (o3.corps.erreurs || [])[0] && o3.corps.erreurs[0].code === '23004' && it3 && it3.lu === true && it3.accepte === 70, '[R-prix-change] eBay refuse le prix (23004) ⇒ 422 avec son code, l\'entrée = la relecture (jamais « en cours »)', JSON.stringify(it3));
    avecR(); regleR2(); mode.trading = 'reseau';
    const o4 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '95', prixVu: '90' });
    const it4 = (offresDe(J) || {})['110000000302'];
    dit(o4.code === 504 && it4 && it4.lu === false && it4.raison === 'incertain', '[R-prix-change] réseau coupé ⇒ 504, l\'entrée « incertaine »', JSON.stringify(it4));
    avecR(); regleR2(); mode.offresEcritureKo = true;
    const o5 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '95', prixVu: '90' });
    dit(o5.code === 503 && o5.corps.reason === 'note' && !auCompte(o5.journal).some((x) => x.appel === 'ReviseInventoryStatus'), '[R-prix-change] le marqueur ne s\'écrit pas ⇒ 503, le prix n\'est PAS changé', `HTTP ${o5.code}`);
    avecR(); regleR2();
    const o6 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000301', price: '85', prixVu: '80' });
    dit(o6.code === 200 && o6.corps.regle.tombee === false && !o6.journal.some((x) => x.ou === 'base' && /en-cours/.test(x.corps)), '[R-prix-change] une annonce SANS règle connue ⇒ « pas tombée », aucun marqueur', JSON.stringify(o6.corps.regle));
    avecR();
    const o7 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '95', prixVu: '90' });
    dit(o7.code === 200 && o7.corps.regle.tombee === null && (offresDe(J) || {})['110000000302'], '[R-prix-change] une annonce sans entrée ⇒ « pas su » (null), la lecture rangée', JSON.stringify(o7.corps.regle));
    avecR(); regleR2(); mode.offresKo = true;
    const o8 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', price: '95', prixVu: '90' });
    dit(o8.code === 200 && o8.corps.regle.tombee === null, '[R-prix-change] ligne des règles illisible ⇒ « pas su » (null), jamais « pas tombée »', JSON.stringify(o8.corps.regle));
    avecR(); regleR2();
    const o9 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000302', quantity: '2' });
    dit(o9.code === 200 && !auCompte(o9.journal).some((x) => x.appel === 'GetItem') && !o9.journal.some((x) => x.ou === 'base' && /ebay_offres/.test(x.corps)), '[R-prix-change] le stock seul ⇒ aucun GetItem, rien n\'est écrit dans ebay_offres');
  });
  // ── [R-concurrence] (11 octobre, revue) DEUX GESTES SUR DEUX CARTES DU MÊME
  // COMPTE qui se croisent. `rangerReglesOffre` lisait la ligne, fusionnait et
  // la réécrivait ENTIÈRE : le second écrit remettait la copie périmée de
  // l'autre annonce — la base disait « aucune » sur une annonce qu'eBay vendait
  // dès 72 €, les deux réponses disant « rangé ». Latences simulées (eBay
  // 150 ms, base 120 ms sur `ebay_offres`) pour que les requêtes se
  // chevauchent comme en vrai ; on juge la BASE contre ce qu'eBay tient.
  await essaie('[R-concurrence]', async () => {
    const f0 = global.fetch, relecture0 = process.env.EBAY_RELECTURE_MS;
    global.fetch = async (url, opts = {}) => {
      const q = decodeURIComponent(String(url));
      if (/app_data/.test(q) && /ebay_offres/.test(q + String(opts.body || ''))) await new Promise((r) => setTimeout(r, 120));
      if (/ebay\.com\/ws/.test(q)) await new Promise((r) => setTimeout(r, 150));
      return f0(url, opts);
    };
    process.env.EBAY_RELECTURE_MS = '20';
    const ecartBase = (id) => {
      const e = (offresDe(J) || {})[id], r = RA_(id).regle, eb = r && r.accepte != null ? Number(r.accepte) : null;
      return (e && e.lu === true && (e.accepte == null ? null : Number(e.accepte)) === eb) ? '' : `${id} eBay ${eb == null ? 'aucune' : 'dès ' + eb} · base ${e ? JSON.stringify({ lu: e.lu, accepte: e.accepte, raison: e.raison }) : 'absente'}`;
    };
    try {
      const t0 = Date.now() - 60000;
      const ligne = (r2) => ({ owner: J, id: 'ebay_offres', data: { items: {
        '110000000301': { lu: true, offresActives: false, accepte: null, refuse: null, devise: 'EUR', prix: 80, lueA: t0, par: 'sync' },
        '110000000302': r2 } } });
      const fautes = [], reponses = [];
      for (const ecart of [0, 50, 100, 200]) {
        avecR(); lignes.push(ligne({ lu: true, offresActives: true, accepte: 70, refuse: 50, devise: 'EUR', prix: 90, lueA: t0, par: 'sync' }));
        const [a, b] = await Promise.all([
          app(JWT_J, POSE('110000000301', 72, 80, NUL)),
          new Promise((r) => setTimeout(r, ecart)).then(() => app(JWT_J, { action: 'regleoffre', itemId: '110000000302', accepte: null, refuse: null, confirme: true })),
        ]);
        reponses.push(`${a.code}/${b.code} range ${a.corps.range}/${b.corps.range}`);
        for (const id of ['110000000301', '110000000302']) { const f = ecartBase(id); if (f) fautes.push(`pose+retrait à ${ecart} ms : ${f}`); }
      }
      dit(fautes.length === 0, '[R-concurrence] « poser » sur une carte et « retirer » sur une autre du même compte, à 0-200 ms : la base garde LES DEUX (ce qu\'eBay tient)', fautes.join(' ; ') || reponses.join(' · '));
      const fautes2 = [];
      for (const ecart of [0, 100, 250, 400]) {
        avecR(); RA_('110000000302').regle = { actives: false, accepte: null, refuse: null, offresFaites: null };
        lignes.push(ligne({ lu: true, offresActives: false, accepte: null, refuse: null, devise: 'EUR', prix: 90, lueA: t0, par: 'sync' }));
        await Promise.all([
          app(JWT_J, POSE('110000000301', 72, 80, NUL)),
          new Promise((r) => setTimeout(r, ecart)).then(() => app(JWT_J, POSE('110000000302', 80, 90, NUL))),
        ]);
        for (const id of ['110000000301', '110000000302']) { const f = ecartBase(id); if (f) fautes2.push(`deux poses à ${ecart} ms : ${f}`); }
      }
      dit(fautes2.length === 0, '[R-concurrence] deux poses sur deux cartes du même compte, à 0-400 ms : aucune n\'efface l\'autre, ni ne laisse un « en cours » périmé', fautes2.join(' ; '));
      // La ligne n'existe pas encore (premier geste du compte) : deux créations
      // concurrentes — l'une crée, l'autre reçoit 409, relit et fusionne.
      const fautes3 = [];
      for (const ecart of [0, 60]) {
        avecR(); RA_('110000000302').regle = { actives: false, accepte: null, refuse: null, offresFaites: null };
        await Promise.all([
          app(JWT_J, POSE('110000000301', 72, 80, 'inconnu')),
          new Promise((r) => setTimeout(r, ecart)).then(() => app(JWT_J, POSE('110000000302', 80, 90, 'inconnu'))),
        ]);
        for (const id of ['110000000301', '110000000302']) { const f = ecartBase(id); if (f) fautes3.push(`ligne absente, deux poses à ${ecart} ms : ${f}`); }
        if (lignes.filter((x) => x.owner === J && x.id === 'ebay_offres').length !== 1) fautes3.push(`ligne absente : ${lignes.filter((x) => x.owner === J && x.id === 'ebay_offres').length} lignes ebay_offres`);
      }
      dit(fautes3.length === 0, '[R-concurrence] la ligne n\'existe pas encore : deux premières poses concurrentes donnent UNE ligne qui porte les deux', fautes3.join(' ; '));
    } finally {
      global.fetch = f0;
      if (relecture0 === undefined) delete process.env.EBAY_RELECTURE_MS; else process.env.EBAY_RELECTURE_MS = relecture0;
    }
  });
  // ── [R-lecture-ratee] (11 octobre, revue — tour 2) UNE LECTURE RATÉE NE
  // REMPLACE RIEN. Un GetItem qui hoquette (synchro ou « Relire chez eBay »)
  // rangeait « pas lue » PAR-DESSUS une règle connue (plus récente, donc
  // gagnante) : VRM oubliait une règle qu'eBay appliquait toujours — plus
  // comptée active, plus de relecture des ventes eBay pour ce compte.
  await essaie('[R-lecture-ratee]', async () => {
    const poser1 = (e) => lignes.push({ owner: J, id: 'ebay_offres', data: { rev: 4, items: { '110000000301': e } } });
    for (const action of ['sync', 'regleoffrelire']) {
      avecR();
      RA_('110000000301').regle = { actives: true, accepte: '72.00', refuse: null, offresFaites: null };
      poser1({ lu: true, offresActives: true, accepte: 72, refuse: null, devise: 'EUR', prix: 80, offresFaites: null, lueA: Date.now() - JOUR, par: 'sync' });
      mode.getitemKoPour = '110000000301';
      const o = await app(JWT_J, action === 'sync' ? { action: 'sync' } : { action: 'regleoffrelire', itemIds: ['110000000301'] });
      mode.getitemKoPour = '';
      const e = (offresDe(J) || {})['110000000301'];
      dit(o.code === 200 && !!e && e.lu === true && e.accepte === 72 && e.offresActives === true, `[R-lecture-ratee] ${action} : le GetItem de l'annonce rate ⇒ la règle CONNUE (72 €, offres actives) reste dans la base, jamais remplacée par « pas lue »`, JSON.stringify(e));
      if (action === 'regleoffrelire') dit(!!(o.corps.lectures && o.corps.lectures['110000000301']) && o.corps.lectures['110000000301'].raison === 'lecture-ratee', '[R-lecture-ratee] la réponse, elle, dit que la relecture a raté', JSON.stringify(o.corps.lectures));
    }
    // Une écriture INCERTAINE (le risque qu'une règle soit active) n'est pas
    // effacée non plus par une lecture ratée.
    avecR();
    poser1({ lu: false, raison: 'incertain', lueA: Date.now() - H, par: 'regle' });
    mode.getitemKoPour = '110000000301';
    await app(JWT_J, { action: 'sync' });
    mode.getitemKoPour = '';
    const e2 = (offresDe(J) || {})['110000000301'];
    dit(!!e2 && e2.lu === false && e2.raison === 'incertain', '[R-lecture-ratee] une écriture incertaine n\'est pas effacée par une lecture ratée (le risque reste dit)', JSON.stringify(e2));
    // Sur une place VIDE, la lecture ratée se range : « pas lue », jamais « aucune ».
    avecR(); mode.getitemKoPour = '110000000301';
    await app(JWT_J, { action: 'sync' });
    mode.getitemKoPour = '';
    const e3 = (offresDe(J) || {})['110000000301'];
    dit(!!e3 && e3.lu === false && e3.raison === 'lecture-ratee', '[R-lecture-ratee] sur une place vide, la lecture ratée est rangée « pas lue »', JSON.stringify(e3));
  });
  // ── [R-course] (11 octobre, revue — tour 2) UNE LECTURE PARTIE AVANT UNE
  // POSE ET RANGÉE APRÈS. `lueA` était l'heure de la RÉPONSE : une lecture lente
  // se croyait plus fraîche que la relecture de la pose et la réécrivait
  // (« aucune » sur une annonce qu'eBay vend dès 72 €) ; et `garder` (la liste
  // d'une synchro) effaçait la règle d'une annonce publiée APRÈS que la liste
  // avait été lue. La lecture part sur une requête TENUE, jamais un délai.
  await essaie('[R-course]', async () => {
    const f0 = global.fetch;
    try {
      for (const variante of ['sync', 'relire']) {
        avecR();
        lignes.push({ owner: J, id: 'ebay_offres', data: { items: { '110000000301': { lu: true, offresActives: false, accepte: null, refuse: null, devise: 'EUR', prix: 80, lueA: Date.now() - 60000, par: 'sync' } } } });
        let lancer, fini; const pret = new Promise((r) => { lancer = r; }); const fin = new Promise((r) => { fini = r; });
        let tenu = false;
        global.fetch = async (url, opts = {}) => {
          const h = opts.headers || {}; const corps = String(opts.body || '');
          if (!tenu && /ebay\.com\/ws/.test(String(url)) && h['X-EBAY-API-CALL-NAME'] === 'GetItem' && /110000000301/.test(corps) && (variante === 'sync' ? /ReturnAll/.test(corps) : true)) {
            tenu = true;
            const rep0 = await f0(url, opts); const txt = await rep0.text();   // eBay lit l'annonce MAINTENANT (avant la pose)
            lancer(); await fin;                                               // la réponse arrive APRÈS la pose
            return new Response(txt, { status: rep0.status, headers: { 'content-type': 'text/xml' } });
          }
          return f0(url, opts);
        };
        const pL = variante === 'sync' ? app(JWT_J, { action: 'sync' }) : app(JWT_J, { action: 'regleoffrelire', itemIds: ['110000000301'] });
        await pret;
        // La pose part APRÈS la lecture tenue : au moins une milliseconde plus
        // tard (dans le faux, tout tient dans la même milliseconde — deux heures
        // de départ égales ne disent pas laquelle est la plus récente, et le
        // contrôle tombait une fois sur quelques-unes sur un code intact).
        await new Promise((r) => setTimeout(r, 3));
        const res = faireRes();
        viderDebits(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: POSE('110000000301', 72, 80, NUL) }, res);
        fini(); await pL; global.fetch = f0;
        const e = (offresDe(J) || {})['110000000301'], eb = RA_('110000000301').regle;
        dit(res.code === 200 && eb.accepte != null && !!e && e.lu === true && e.accepte === 72, `[R-course] ${variante} : sa lecture de la Nike part AVANT une pose et revient APRÈS ⇒ la base garde la règle posée (eBay accepte dès ${eb.accepte}), jamais « aucune »`, JSON.stringify(e));
      }
      // Une publication avec règle pendant une synchro dont la LISTE a été lue avant elle.
      avecR();
      let lancer2, fini2; const pret2 = new Promise((r) => { lancer2 = r; }); const fin2 = new Promise((r) => { fini2 = r; });
      let tenu2 = false;
      global.fetch = async (url, opts = {}) => {
        const h = opts.headers || {}; const corps = String(opts.body || '');
        if (!tenu2 && /ebay\.com\/ws/.test(String(url)) && h['X-EBAY-API-CALL-NAME'] === 'GetItem' && /ReturnAll/.test(corps)) { tenu2 = true; lancer2(); await fin2; }
        return f0(url, opts);
      };
      const pS = app(JWT_J, { action: 'sync' });
      await pret2;
      const res2 = faireRes();
      const itemP = { title: 'Nike Air Max 1 bleu taille 44', categoryId: '15709', price: '74', conditionId: '3000', photos: ['https://img.test/1.jpg'], aspects: { Marque: 'Nike' }, ebayGere: true, numero: '77', offre: { accepte: 66 } };
      viderDebits(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: { action: 'publish', confirme: true, item: itemP } }, res2);
      const id = res2.corps && res2.corps.itemId;
      fini2(); const sy = await pS; global.fetch = f0;
      const e2 = id ? (offresDe(J) || {})[String(id)] : null;
      dit(res2.code === 200 && sy.code === 200 && !!e2 && e2.lu === true && e2.accepte === 66, '[R-course] une annonce publiée avec règle (66 €) PENDANT une synchro dont la liste a été lue avant elle : sa règle reste dans la base (une liste plus ancienne ne prouve pas son absence)', `HTTP ${res2.code}/${sy.code} · ${JSON.stringify(e2)}`);
      // …et l'AUTRE sens : une annonce terminée dont l'entrée est plus ancienne
      // que la liste en sort bien (sinon on garderait les règles d'annonces mortes).
      avecR();
      lignes.push({ owner: J, id: 'ebay_offres', data: { items: { '110000000999': { lu: true, offresActives: true, accepte: 40, refuse: null, devise: 'EUR', prix: 50, lueA: Date.now() - JOUR, par: 'sync' } } } });
      await app(JWT_J, { action: 'sync' });
      dit(!(offresDe(J) || {})['110000000999'], '[R-course] une annonce absente d\'une liste COMPLÈTE, rangée avant elle, en sort toujours');
    } finally { global.fetch = f0; }
  });
  const BLOC66 = '<BestOfferDetails><BestOfferEnabled>true</BestOfferEnabled></BestOfferDetails><ListingDetails><BestOfferAutoAcceptPrice currencyID="EUR">66.00</BestOfferAutoAcceptPrice></ListingDetails>';
  const itemC = { title: 'Nike Air Max 1 bleu taille 44', categoryId: '15709', price: '74', conditionId: '3000', photos: ['https://img.test/1.jpg'], aspects: { Marque: 'Nike' }, ebayGere: true };
  await essaie('[R-crea]', async () => {
    avecR();
    const o = await app(JWT_J, { action: 'pubverify', item: { ...itemC, offre: { accepte: 66, refuse: null } } });
    const v = auCompte(o.journal).find((x) => x.appel === 'VerifyAddFixedPriceItem');
    dit(o.code === 200 && v && v.corps.includes(BLOC66), '[R-crea] « Vérifier » avec une règle (66 € sur 74 €) : le <Item> porte les offres et le seuil', v ? v.corps.slice(-400) : `HTTP ${o.code}`);
    for (const [nom, it, reason] of [['seuil = prix', { ...itemC, offre: { accepte: 74 } }, 'offre'], ['prix illisible', { ...itemC, price: 'abc', offre: { accepte: 66 } }, 'prix'], ['sous la moitié', { ...itemC, offre: { accepte: 7 } }, 'sous-moitie']]) {
      avecR();
      const x = await app(JWT_J, { action: 'pubverify', item: it });
      dit(x.code === 400 && x.corps.reason === reason && zero(x), `[R-crea] ${nom} ⇒ 400 « ${reason} », zéro appel eBay`, `HTTP ${x.code} · ${x.corps && x.corps.reason}`);
    }
    // (11 octobre, revue — tour 2) Un montant qui s'arrondit à 0 ne part JAMAIS
    // (« BestOfferAutoAcceptPrice 0.00 » / « MinimumBestOfferPrice 0.00 ») —
    // ni à la vérification, ni à la publication, confirmé ou non.
    for (const action of ['pubverify', 'publish']) {
      for (const [nom, offre] of [['seuil 1e-9 confirmé', { accepte: 1e-9, sousMoitie: true }], ['seuil 5e-324 confirmé', { accepte: 5e-324, sousMoitie: true }], ['refus 1e-9', { accepte: 66, refuse: 1e-9 }]]) {
        avecR();
        const x = await app(JWT_J, { action, confirme: true, item: { ...itemC, offre } });
        const parti = auCompte(x.journal).find((y) => /AddFixed|VerifyAdd/.test(y.appel));
        dit(x.code === 400 && x.corps.reason === 'offre' && zero(x), `[R-crea] ${action} ${nom} ⇒ 400 « offre », zéro appel eBay (jamais « 0.00 » chez eBay)`, `HTTP ${x.code} · ${parti ? (parti.corps.match(/<(?:BestOfferAutoAcceptPrice|MinimumBestOfferPrice)[^>]*>[^<]*</g) || []).join(' ') : 'rien parti'}`);
      }
    }
    avecR();
    const o2 = await app(JWT_J, { action: 'pubverify', item: { ...itemC, offre: { accepte: 7, sousMoitie: true } } });
    const v2 = auCompte(o2.journal).find((x) => x.appel === 'VerifyAddFixedPriceItem');
    dit(o2.code === 200 && v2 && /<BestOfferAutoAcceptPrice currencyID="EUR">7\.00</.test(v2.corps), '[R-crea] sous la moitié mais confirmé ⇒ le bloc part');
    avecR();
    const o3 = await app(JWT_J, { action: 'pubverify', item: { ...itemC, regleOffre: { accepte: 1 } } });
    const v3 = auCompte(o3.journal).find((x) => x.appel === 'VerifyAddFixedPriceItem');
    dit(o3.code === 200 && v3 && !/BestOffer|ListingDetails/.test(v3.corps), '[R-crea] un `regleOffre` glissé par le navigateur n\'est JAMAIS recopié');
    avecR();
    const p = await app(JWT_J, { action: 'programmer', confirme: true, uuid: 'C0FFEE0123456789ABCDEF0123456789', fraisVus: 0.2, scheduleTime: iso(Date.now() + 2 * JOUR), item: { ...itemC, numero: '61', offre: { accepte: 66, refuse: null } } });
    const pv = auCompte(p.journal).find((x) => x.appel === 'VerifyAddFixedPriceItem'), pa = auCompte(p.journal).find((x) => x.appel === 'AddFixedPriceItem');
    const iA = auCompte(p.journal).findIndex((x) => x.appel === 'AddFixedPriceItem');
    dit(p.code === 200 && pv && pa && pv.corps.includes(BLOC66) && pa.corps.includes(BLOC66) && p.corps.offre && p.corps.offre.envoyee && p.corps.offre.envoyee.accepte === 66 && !auCompte(p.journal).slice(iA + 1).some((x) => x.appel === 'GetItem'),
      '[R-crea] programmer : vérification ET ajout portent le même bloc, la réponse dit ce qui a été ENVOYÉ, aucune relecture d\'une annonce pas commencée', `HTTP ${p.code} · ${appels(p.journal)}`);
    avecR();
    const q = await app(JWT_J, { action: 'publish', confirme: true, item: { ...itemC, offre: { accepte: 66, refuse: null } } });
    const iQ = auCompte(q.journal).findIndex((x) => x.appel === 'AddFixedPriceItem');
    dit(q.code === 200 && q.corps.offre && q.corps.offre.verifie === true && auCompte(q.journal).slice(iQ + 1).filter((x) => x.appel === 'GetItem').length === 1, '[R-crea] publier avec une règle ⇒ UNE relecture après l\'ajout, « vérifiée »', `HTTP ${q.code} · ${appels(q.journal)}`);
  });
  // (29 octobre) L'AGENT eBAY QUI DEMANDE : une publication marquée `agent`
  // n'existe que sur SON oui — la route le revérifie (jamais le navigateur seul),
  // passe par les mêmes gardes que « Publier », et l'inscrit au journal.
  // (2 nov., audit « plateformes » P12) Publier et changer un prix exigent la
  // confirmation que l'app ne pose qu'après le clic : sans elle, rien ne part.
  await essaie('[P12]', async () => {
    for (const [nom, corps] of [['publier sans confirmation', { action: 'publish', item: { ...itemC, numero: '64' } }], ['changer le prix sans confirmation', { action: 'revise', itemId: '110000000302', price: '95', prixVu: '90' }], ['confirme « true » en texte', { action: 'publish', confirme: 'true', item: { ...itemC, numero: '64' } }]]) {
      avecR();
      const x = await app(JWT_J, corps);
      dit(x.code === 400 && x.corps.reason === 'confirmation' && zero(x), `[P12] ${nom} ⇒ 400 « confirmation », zéro appel eBay`, `HTTP ${x.code} · ${x.corps && x.corps.reason}`);
    }
  });
  // (5 nov.) L'AGENT EST ARRÊTÉ (Julien : « le bot eBay, arrête-le, c'est nul ») :
  // une publication « par l'agent » (un ancien onglet) ne crée plus RIEN, même
  // confirmée — 410 `agent-arrete`, zéro appel eBay, aucune ligne au journal.
  await essaie('[R-agent]', async () => {
    for (const [nom, extra] of [['sans confirmation', {}], ['confirme « true » en texte', { confirme: 'true' }], ['confirmée', { confirme: true }]]) {
      avecR();
      const x = await app(JWT_J, { action: 'publish', agent: true, ...extra, item: { ...itemC, numero: '63' } });
      dit((x.code === 410 && x.corps.reason === 'agent-arrete' || x.code === 400 && x.corps.reason === 'confirmation') && zero(x), `[R-agent] « par l'agent » ${nom} ⇒ refusée (410 agent arrêté, ou 400 confirmation), zéro appel eBay`, `HTTP ${x.code} · ${x.corps && x.corps.reason}`);
      if (extra.confirme === true) dit(x.code === 410 && x.corps.reason === 'agent-arrete', '[R-agent] confirmée ⇒ 410 « agent-arrete » (rien n\'est publié)', `HTTP ${x.code}`);
    }
    const jr = lignes.find((l) => /^ebay_agent_journal/.test(l.id));
    const ent = jr && JSON.stringify(jr.data || {});
    dit(!(ent && /agentpublie/.test(ent)), '[R-agent] rien n\'est inscrit « Publiée par l\'agent » au journal', ent ? ent.slice(0, 200) : 'aucune ligne');
    // (29 oct., revue) L'identifiant d'envoi : un second essai après un
    // résultat incertain ne peut plus créer une seconde annonce.
    const U = 'ABCDEF0123456789ABCDEF0123456789';
    avecR(); uuidsVus.clear();
    const u1 = await app(JWT_J, { action: 'publish', confirme: true, uuid: U, item: { ...itemC, numero: '64' } });
    const add1 = auCompte(u1.journal).find((y) => y.appel === 'AddFixedPriceItem');
    dit(u1.code === 200 && add1 && new RegExp('<UUID>' + U + '</UUID>').test(add1.corps || ''), '[R-agent] l\'identifiant d\'envoi part dans <UUID> de l\'ajout', `HTTP ${u1.code}`);
    const ver1 = auCompte(u1.journal).filter((y) => y.appel === 'VerifyAddFixedPriceItem');
    dit(!ver1.some((y) => /<UUID>/.test(y.corps || '')), '[R-agent] jamais d\'UUID dans une vérification à blanc');
    avecR(); uuidsVus.clear(); mode.add = '488';
    const u2 = await app(JWT_J, { action: 'publish', confirme: true, uuid: U, item: { ...itemC, numero: '65' } });
    dit(u2.code === 200 && u2.corps.ok === true && u2.corps.deja === true && auCompte(u2.journal).some((y) => y.appel === 'GetItem'), '[R-agent] 488 (cet envoi a DÉJÀ créé l\'annonce) CONFIRMÉ par GetItem ⇒ publiée, pas une seconde annonce', `HTTP ${u2.code} · ${appels(u2.journal)}`);
    avecR(); uuidsVus.clear(); mode.add = '488'; mode.getitem = 'autre';
    const u3 = await app(JWT_J, { action: 'publish', confirme: true, uuid: U, item: { ...itemC, numero: '66' } });
    dit(u3.code === 504 && u3.corps.reason === 'incertain' && u3.corps.ok === false, '[R-agent] 488 dont l\'annonce porte un AUTRE SKU ⇒ « incertain », jamais ok', `HTTP ${u3.code}`);
    avecR(); uuidsVus.clear();
    const u4 = await app(JWT_J, { action: 'publish', confirme: true, item: { ...itemC, numero: '67', uuid: U } });
    const add4 = auCompte(u4.journal).find((y) => y.appel === 'AddFixedPriceItem');
    dit(add4 && !/<UUID>/.test(add4.corps || ''), '[R-agent] « Publier » sans identifiant d\'envoi (et un uuid glissé dans `item` est ignoré) : le XML d\'avant', add4 ? 'sans UUID' : 'aucun ajout');
  });
  await essaie('[R-vide]', async () => {
    const st = iso(Date.now() + 2 * JOUR);
    const corpsDe = async (offre) => {
      const out = [];
      for (const corps of [{ action: 'pubverify', item: { ...itemC, ...offre } }, { action: 'publish', confirme: true, item: { ...itemC, ...offre } }, { action: 'programmer', confirme: true, uuid: 'D0FFEE0123456789ABCDEF0123456789', fraisVus: 0.2, scheduleTime: st, item: { ...itemC, numero: '62', ...offre } }]) {
        remettre(); remettreBase(); prochainId = 110000000777;
        const o = await app(JWT_J, corps);
        out.push(auCompte(o.journal).filter((x) => /AddFixed|VerifyAdd/.test(x.appel)).map((x) => x.corps).join('\n'));
      }
      return out;
    };
    const sans = await corpsDe({}), nul = await corpsDe({ offre: null });
    dit(sans.every((s, i) => s && s === nul[i]) && sans.every((s) => !/BestOffer|ListingDetails|MinimumBestOffer/.test(s)), '[R-vide] sans règle (absente ou null) : le XML est identique, sans aucun bloc d\'offre', sans.map((s) => s.length).join('/'));
  });
  await essaie('[R-§11]', async () => {
    const lib = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay.js'));
    const noms = ['MONTANT_MAX', 'montantOk', 'valideRegleOffre', 'seuilTropBas'];
    const srcs = noms.map((n) => extraire(APP, n));
    let A = null;
    if (srcs.every(Boolean)) { const c3 = {}; vm.createContext(c3); try { vm.runInContext(srcs.join('\n') + '\n;this.R = { valideRegleOffre, seuilTropBas };', c3); A = c3.R; } catch (_) {} }
    dit(!!A && typeof A.valideRegleOffre === 'function', '[R-§11] la règle d\'offre existe dans l\'app (`valideRegleOffre`, `seuilTropBas`) et se charge', srcs.map((s, i) => s ? '' : noms[i]).filter(Boolean).join(','));
    const cas = [{ accepte: 72, prix: 80 }, { accepte: 80, prix: 80 }, { accepte: 79.995, prix: 80 }, { accepte: 0 }, { accepte: -1 }, { accepte: '72' }, { accepte: 72.5, refuse: 72.5 }, { accepte: 72, refuse: 60 }, { accepte: null, refuse: 60 }, { accepte: null, refuse: null }, { accepte: 72, refuse: undefined }, { accepte: 1e6 }, { accepte: NaN }, { accepte: 72.555 },
      { accepte: 1e-9 }, { accepte: 5e-324 }, { accepte: 0.004 }, { accepte: 0.01 }, { accepte: 72, refuse: 1e-9 }];
    const ecarts = A ? cas.filter((c) => JSON.stringify(A.valideRegleOffre({ prix: null, ...c })) !== JSON.stringify(lib.valideRegleOffre({ prix: null, ...c }))) : cas;
    dit(ecarts.length === 0, '[R-§11] `valideRegleOffre` rend la MÊME chose dans l\'app et sur le serveur', ecarts.map((c) => JSON.stringify(c)).join(' · '));
    const cs = [[7, 80], [40, 80], [39.99, 80], [0.03, 0.05], [72, null], [NaN, 80]];
    const e2 = A ? cs.filter(([a, p]) => A.seuilTropBas(a, p) !== lib.seuilTropBas(a, p)) : cs;
    dit(e2.length === 0, '[R-§11] `seuilTropBas` aussi', e2.map((c) => JSON.stringify(c)).join(' · '));
  });

  // ══ (11 octobre, revue — tour 3) ═════════════════════════════════════════
  // [R-prog-regle] Une annonce PROGRAMMÉE part avec sa règle : la route la
  // RANGE (relue si elle est en ligne maintenant, « programmee » sinon). Elle
  // n'était ni rangée ni relue : une fois partie, VRM ne la voyait nulle part.
  await essaie('[R-prog-regle]', async () => {
    const corpsP = (uuid, numero, scheduleTime) => ({ action: 'programmer', confirme: true, uuid, fraisVus: 0.2, scheduleTime, item: { ...itemC, numero, offre: { accepte: 66, refuse: null } } });
    avecR();
    const o = await app(JWT_J, corpsP('C1FFEE0123456789ABCDEF0123456789', '63', ''));
    const id = o.corps && String(o.corps.itemId || '');
    const e = (offresDe(J) || {})[id];
    const iA = auCompte(o.journal).findIndex((x) => x.appel === 'AddFixedPriceItem');
    const nGet = iA < 0 ? 0 : auCompte(o.journal).slice(iA + 1).filter((x) => x.appel === 'GetItem').length;
    dit(o.code === 200 && !!e && e.lu === true && e.accepte === 66 && e.par === 'programmation' && nGet === 1 && !!o.corps.offre && o.corps.offre.range === true && !!o.corps.offre.lecture,
      '[R-prog-regle] programmer « maintenant » avec une règle (66 €) ⇒ relue chez eBay après l\'ajout et RANGÉE, comme une publication', `HTTP ${o.code} · ${JSON.stringify(e)} · ${nGet} GetItem après`);
    avecR();
    const p = await app(JWT_J, corpsP('C2FFEE0123456789ABCDEF0123456789', '64', iso(Date.now() + 2 * JOUR)));
    const e2 = (offresDe(J) || {})[p.corps && String(p.corps.itemId || '')];
    dit(p.code === 200 && !!e2 && e2.lu === false && e2.raison === 'programmee' && e2.accepte === 66 && !!p.corps.offre && p.corps.offre.programmee === true && p.corps.offre.range === true,
      '[R-prog-regle] programmée pour plus tard ⇒ rangée « programmee » avec le seuil ENVOYÉ (66 €) — l\'app la compte comme une règle qu\'eBay tiendra', `HTTP ${p.code} · ${JSON.stringify(e2)}`);
    avecR(); mode.add = 'maintenant';
    const q = await app(JWT_J, corpsP('C3FFEE0123456789ABCDEF0123456789', '65', iso(Date.now() + 2 * JOUR)));
    const e3 = (offresDe(J) || {})[q.corps && String(q.corps.itemId || '')];
    dit(q.code === 200 && q.corps.enLigneMaintenant === true && !!e3 && e3.lu === true && e3.accepte === 66,
      '[R-prog-regle] eBay a ignoré l\'heure (en ligne MAINTENANT) ⇒ la règle est relue et rangée tout de suite', `HTTP ${q.code} · ${JSON.stringify(e3)}`);
  });
  // [R-retire-regle] Une annonce terminée (retirée, programmation annulée) sort
  // aussi des règles rangées — la déconnexion la comptait encore.
  await essaie('[R-retire-regle]', async () => {
    const regles2 = () => lignes.push({ owner: J, id: 'ebay_offres', data: { rev: 1, items: {
      '110000000301': { lu: true, offresActives: true, accepte: 72, refuse: null, devise: 'EUR', prix: 80, lueA: Date.now() - H, par: 'sync' },
      '110000000302': { lu: true, offresActives: true, accepte: 70, refuse: 50, devise: 'EUR', prix: 90, lueA: Date.now() - H, par: 'sync' },
      '110000000307': { lu: false, raison: 'programmee', accepte: 90, refuse: null, lueA: Date.now() - H, par: 'programmation' } } } });
    avecR(); regles2();
    const o = await app(JWT_J, { action: 'retirer', itemId: '110000000301', confirme: true });
    const its = offresDe(J) || {};
    dit(o.code === 200 && o.corps.regles === true && !its['110000000301'] && !!its['110000000302'], '[R-retire-regle] retirer une annonce ⇒ sa règle SORT de ebay_offres (les autres restent)', `HTTP ${o.code} · ${Object.keys(its).join(',')}`);
    avecR(); regles2();
    const d = await app(JWT_J, { action: 'deprogrammer', itemId: '110000000307', confirme: true });
    const its2 = offresDe(J) || {};
    dit(d.code === 200 && d.corps.verifie === true && !its2['110000000307'] && !!its2['110000000301'], '[R-retire-regle] annuler une programmation ⇒ sa règle « programmee » sort aussi', `HTTP ${d.code} · ${Object.keys(its2).join(',')}`);
    avecR(); regles2(); mode.offresKo = true;
    const o3 = await app(JWT_J, { action: 'retirer', itemId: '110000000301', confirme: true });
    mode.offresKo = false;
    dit(o3.code === 200 && o3.corps.regles === false && ecrit(o3.journal, 'ebay_offres') === null, '[R-retire-regle] ligne des règles illisible ⇒ rien n\'est réécrit (et la réponse le dit)', `HTTP ${o3.code} · regles=${o3.corps.regles}`);
  });
  // [R-lire-absente] « Relire chez eBay » sur une liste COMPLÈTE : une annonce
  // qui n'est plus sur ce compte voit sa règle sortir (la règle de la synchro :
  // seulement une entrée plus ancienne que la liste).
  await essaie('[R-lire-absente]', async () => {
    avecR();
    lignes.push({ owner: J, id: 'ebay_offres', data: { rev: 1, items: {
      '110000000999': { lu: true, offresActives: true, accepte: 40, refuse: null, devise: 'EUR', prix: 60, lueA: Date.now() - JOUR, par: 'sync' },
      '110000000302': { lu: true, offresActives: true, accepte: 70, refuse: 50, devise: 'EUR', prix: 90, lueA: Date.now() - H, par: 'sync' } } } });
    const o = await app(JWT_J, { action: 'regleoffrelire', itemIds: ['110000000999'] });
    const its = offresDe(J) || {};
    dit(o.code === 200 && o.corps.lectures['110000000999'].raison === 'pas-sur-ce-compte' && !its['110000000999'] && !!its['110000000302'],
      '[R-lire-absente] eBay ne la montre plus sur ce compte (liste complète) ⇒ dite, et sa règle rangée SORT (les autres restent)', `HTTP ${o.code} · ${Object.keys(its).join(',')}`);
  });
  // [R-engage] (app) UNE règle pour « eBay tient — peut-être — une règle » :
  // `regleEngage` sur `etatRegleOffre`, et `reglesEngagees` (déconnexion,
  // fermeture, relecture des ventes) — exécutées, jamais relues.
  await essaie('[Suite-edition]',async()=>{
    avecR();const body={action:'modifierannonce',itemId:'110000000302',price:'95',expectedPrice:'90',confirme:true};
    const o=await app(JWT_J,body);dit(o.code===200 && o.corps.ok && Number(RA_('110000000302').prix)===95 && o.corps.regle.lecture.prix===95,'[Suite-edition] l’édition complète conserve la relecture de la règle après changement de prix',JSON.stringify({code:o.code,body:o.corps,prix:RA_('110000000302').prix}));
    avecR();const old=await app(JWT_J,{...body,expectedPrice:'85'});dit(old.code===409 && revs(old.journal).length===0 && Number(RA_('110000000302').prix)===90,'[Suite-edition] un prix périmé est refusé sans aucune révision');
    avecR();RA_('110000000301').sold=2;RA_('110000000301').quantity=3;
    const stock=await app(JWT_J,{action:'modifierannonce',itemId:'110000000301',quantity:'2',expectedQuantity:1,confirme:true});
    dit(stock.code===200 && RA_('110000000301').quantity===4 && Number(RA_('110000000301').prix)===80,'[Suite-edition] le stock disponible tient compte des unités vendues, sans modifier le prix');
    avecR();const refusal=await app(JWT_J,{...body,confirme:false});dit(refusal.code===400 && auCompte(refusal.journal).length===0,'[Suite-edition] annuler ou omettre la confirmation ne contacte pas eBay');
  });
  await essaie('[Suite-devises]',async()=>{
    const context={};vm.createContext(context);vm.runInContext(extraire(APP,'commandeEbayEngagee')+';'+extraire(APP,'montantRecuEbay')+';'+extraire(APP,'caEbayPayees')+';this.ca=caEbayPayees;',context);
    // (20 oct.) Le montant compté est l'argent REÇU (dû au vendeur − frais), jamais le total acheteur (port compris).
    const order=(value,currency)=>({orderPaymentStatus:'PAID',pricingSummary:{total:{value:'999',currency:'EUR'}},paymentSummary:{totalDueSeller:{value,currency}},totalMarketplaceFee:{value:'0',currency:'EUR'}});
    dit(context.ca([order('25','EUR'),order('50','EUR')])===75,'[Suite-devises] les commandes payées en EUR donnent le montant exact');
    dit(context.ca([order('25','EUR'),order('50','USD')])===null && context.ca([order('25',undefined)])===null && context.ca([order('inconnu','EUR')])===null,'[Suite-devises] ni dollars ni devise ou montant inconnus ne deviennent des euros');
  });
  await essaie('[R-engage]', async () => {
    const noms = ['REGLE_ANCIENNE_MS', 'etatRegleOffre', 'regleEngage', 'reglesEngagees'];
    const srcs = noms.map((n) => extraire(APP, n));
    let A = null;
    if (srcs.every(Boolean)) { const c3 = {}; vm.createContext(c3); try { vm.runInContext(srcs.join('\n') + '\n;this.R = { etatRegleOffre, regleEngage, reglesEngagees };', c3); A = c3.R; } catch (_) {} }
    dit(!!A, '[R-engage] la règle existe dans l\'app (`regleEngage`, `reglesEngagees`) et se charge', srcs.map((s, i) => s ? '' : noms[i]).filter(Boolean).join(','));
    if (!A) return;
    const now = Date.now();
    const lu = (o) => ({ lu: true, devise: 'EUR', lueA: now - H, offresFaites: null, prix: 80, ...o });
    const cas = [
      ['connue', lu({ offresActives: true, accepte: 72 }), 'oui'],
      ['offres-inconnues', lu({ offresActives: null, accepte: 72 }), 'peut-etre'],
      ['incertain', { lu: false, raison: 'incertain', lueA: now }, 'peut-etre'],
      ['en-cours', { lu: false, raison: 'en-cours', lueA: now }, 'peut-etre'],
      ['apres-ecriture', { lu: false, raison: 'apres-ecriture', lueA: now }, 'peut-etre'],
      ['programmee', { lu: false, raison: 'programmee', accepte: 70, lueA: now }, 'peut-etre'],
      ['prix changé sur une règle', lu({ offresActives: true, accepte: 72, prix: 90 }), 'peut-etre'],
      ['aucune', lu({ offresActives: true, accepte: null }), null],
      ['offres coupées', lu({ offresActives: false, accepte: 72 }), null],
      ['lecture ratée', { lu: false, raison: 'lecture-ratee', lueA: now }, null],
      ['autre devise', lu({ offresActives: true, accepte: 72, devise: 'USD' }), 'oui'],
    ];
    const faux = cas.filter(([, e, k]) => A.regleEngage(A.etatRegleOffre({ itemId: '1', price: '80' }, new Map([['principal:1', e]]), null, now)) !== k);
    dit(!faux.length, '[R-engage] connue ⇒ « oui » ; seuil relu sans l\'état des offres, incertaine, en cours, posée pas relue, programmée, prix changé ⇒ « peut-être » ; aucune, offres coupées, lecture ratée, autre devise ⇒ rien', faux.map((c) => c[0]).join(' · '));
    const local=extraire(APP,'localApresRegle');const context={Date,Number};vm.createContext(context);vm.runInContext(local+';this.local=localApresRegle;',context);
    const e=context.local({issue:'ecart',lecture:{lu:false,raison:'apres-ecriture'}}).entree;
    dit(e.lu===false && A.regleEngage(A.etatRegleOffre({itemId:'1',price:80},new Map([['principal:1',e]]),null,now))==='peut-etre','[Suite-carte] une lecture incertaine ne devient pas « aucune règle » sur la carte');
    const E = (o) => lu({ offresActives: true, accepte: 60, ...o });
    const base = (o) => ({ ref: 'principal', entrees: { '1': E({}), '2': E({ lueA: now - 2 * JOUR }), '3': E({ lueA: now }), '4': { lu: false, raison: 'apres-ecriture', lueA: now - 2 * JOUR } }, annonces: [{ itemId: '1', price: '80' }], programmees: [], cap: now - H / 2, complet: true, ...o });
    const r1 = A.reglesEngagees([base({})], now);
    dit(r1.oui === 2 && r1.peutEtre === 0, '[R-engage] liste complète lue APRÈS : une règle d\'annonce terminée (2) ne compte plus ; une règle plus récente que la liste (3) compte ; une écriture pas relue d\'une annonce terminée (4) non plus', JSON.stringify(r1));
    const r2 = A.reglesEngagees([base({ complet: false })], now), r3 = A.reglesEngagees([base({ annonces: null })], now);
    dit(r2.oui === 3 && r2.peutEtre === 1 && r3.oui === 3 && r3.peutEtre === 1, '[R-engage] liste incomplète ou illisible ⇒ rien n\'est écarté (« pas su » ne cache rien)', `${JSON.stringify(r2)} · ${JSON.stringify(r3)}`);
    const r4 = A.reglesEngagees([{ ref: 'principal', entrees: { '1': E({ prix: 80 }) }, annonces: [{ itemId: '1', price: '95' }], programmees: [], cap: now, complet: true }], now);
    dit(r4.oui === 0 && r4.peutEtre === 1, '[R-engage] le prix de la liste juge « prix changé » ⇒ peut-être (comme la carte)', JSON.stringify(r4));
  });
  // [R-apres-prix] (app) Après un changement de prix, « ✓ … reste à » ne
  // s'écrit que si la carte dit « connue » sur la MÊME lecture.
  await essaie('[R-apres-prix]', async () => {
    const noms = ['eurEbay', 'seuilTropBas', 'etatEnClair', 'REGLE_ANCIENNE_MS', 'etatRegleOffre', 'regleApresPrix'];
    const srcs = noms.map((n) => extraire(APP, n));
    let A = null;
    if (srcs.every(Boolean)) { const c3 = {}; vm.createContext(c3); try { vm.runInContext(srcs.join('\n') + '\n;this.R = { regleApresPrix };', c3); A = c3.R; } catch (_) {} }
    dit(!!A, '[R-apres-prix] `regleApresPrix` se charge', srcs.map((s, i) => s ? '' : noms[i]).filter(Boolean).join(','));
    if (!A) return;
    const L = (o) => ({ lecture: { lu: true, accepte: 72, refuse: 60, devise: 'EUR', prix: 85, offresFaites: 2, lueA: Date.now(), ...o }, tombee: false, avant: { accepte: 72, refuse: 60 } });
    const r0 = A.regleApresPrix(L({ offresActives: true }), []), rN = A.regleApresPrix(L({ offresActives: null }), []), rF = A.regleApresPrix(L({ offresActives: false }), []);
    dit(r0.ton === 'ok' && /^✓/.test(r0.msg) && rN.ton === 'warn' && !/✓/.test(rN.msg) && rF.ton === 'warn' && !/✓/.test(rF.msg),
      '[R-apres-prix] offres actives ⇒ « ✓ … reste à 72 € » ; offres activées ou non pas montré, ou coupées ⇒ ambre, sans ✓', `${r0.ton}/${rN.ton}/${rF.ton} · « ${rN.msg} »`);
  });
  // [R-publie-offre] (app) Ce que la publication dit de la règle vient de la
  // MÊME classification que la carte (`resultatRegleOffre`).
  await essaie('[R-publie-offre]', async () => {
    const noms = ['eurEbay', 'etatEnClair', 'resultatRegleOffre', 'messageOffreCreation'];
    const srcs = noms.map((n) => extraire(APP, n));
    let A = null;
    if (srcs.every(Boolean)) { const c3 = {}; vm.createContext(c3); try { vm.runInContext(srcs.join('\n') + '\n;this.R = { messageOffreCreation };', c3); A = c3.R; } catch (_) {} }
    dit(!!A, '[R-publie-offre] `messageOffreCreation` se charge', srcs.map((s, i) => s ? '' : noms[i]).filter(Boolean).join(','));
    if (!A) return;
    const lec = (o) => ({ lu: true, accepte: 66, refuse: null, devise: 'EUR', prix: 74, lueA: Date.now(), ...o });
    const a = A.messageOffreCreation({ verifie: null, lecture: lec({ offresActives: null }), range: true }, { accepte: 66 });
    const b0 = A.messageOffreCreation({ verifie: null, lecture: null, range: false }, { accepte: 66 });
    const c = A.messageOffreCreation({ verifie: true, lecture: lec({ offresActives: true }), range: false }, { accepte: 66 });
    const d = A.messageOffreCreation({ verifie: true, lecture: lec({ offresActives: true }), range: true }, { accepte: 66 });
    dit(a.issue === 'offres-inconnues' && !a.ok && /66,00/.test(a.msg) && !/pas encore relue/.test(a.msg) && b0.issue === 'non-relu' && !b0.ok && c.issue === 'ok' && !c.ok && d.ok === true,
      '[R-publie-offre] seuil relu sans l\'état des offres ⇒ « eBay montre ton seuil », jamais « pas encore relue » ; rien relu ⇒ pas relue ; posée mais pas notée ⇒ pas « ok »', JSON.stringify([a.issue, b0.issue, c.ok, d.ok]));
  });

  // ── 13. L'ARGENT (revue adverse du 19 octobre) ─────────────────────────────
  // Julien : « la moindre erreur peut me faire perdre de l'argent ». Chaque
  // contrôle ci-dessous a été ROUGE sur le code d'avant (méthode §6.1).
  //  [ARG-prix]  le prix envoyé à eBay est EXACTEMENT celui tapé : « 1.250 »
  //              partait en 1,25 €, « 74,999 » en 75,00 €, « 74 € » en NaN.
  //              Une saisie qui n'est pas « 74 » / « 74,50 » ne part pas.
  //  [ARG-port]  aucun chemin ne pose « livraison gratuite » (§2.8) : un `item`
  //              sans `ebayGere` partait avec un port à 0,00 €.
  //  [ARG-vu]    baisser un prix (`revise`) vérifie chez eBay que le prix de
  //              départ est celui que l'écran a montré, en euros — sinon rien.
  //  [ARG-colis] une commande payée pas encore partie n'est jamais cachée.
  const AJOUTS = (j) => auCompte(j).filter((x) => /^(AddFixedPriceItem|VerifyAddFixedPriceItem)$/.test(x.appel));
  for (const [prix, attendu] of [['1.250', null], ['74,999', null], ['74 €', null], ['0', null], ['-5', null], ['1e3', null], ['74,5', '74.50'], ['74', '74.00'], [74.5, '74.50']]) {
    await essaie('[ARG-prix] publish ' + prix, async () => {
      remettre();
      const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, price: prix } });
      const add = AJOUTS(o.journal);
      const envoye = add.map((x) => (/<StartPrice>([^<]*)<\/StartPrice>/.exec(x.corps) || [])[1]);
      if (attendu == null) dit(o.code === 400 && add.length === 0, `[ARG-prix] publier au prix ${JSON.stringify(prix)} ⇒ 400, rien n'est envoyé à eBay (jamais un autre montant)`, `HTTP ${o.code} · envoyé ${envoye.join(',') || '∅'}`);
      else dit(o.code === 200 && envoye.length === 1 && envoye[0] === attendu, `[ARG-prix] publier au prix ${JSON.stringify(prix)} ⇒ StartPrice ${attendu}`, `HTTP ${o.code} · envoyé ${envoye.join(',') || '∅'}`);
    });
  }
  await essaie('[ARG-prix] vérifier, programmer, baisser', async () => {
    remettre();
    const v = await app(JWT_J, { action: 'pubverify', item: { ...item, price: '1.250' } });
    const p = await app(JWT_J, prog({ item: { ...item, numero: '30', price: '1.250' } }));
    const r = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '1.250', prixVu: '80' });
    dit(v.code === 400 && AJOUTS(v.journal).length === 0 && p.code === 400 && AJOUTS(p.journal).length === 0 && r.code === 400 && !auCompte(r.journal).some((x) => x.appel === 'ReviseInventoryStatus'),
      '[ARG-prix] « 1.250 » refusé aussi à la vérification, à la programmation et au changement de prix — rien n\'est envoyé', `${v.code}/${p.code}/${r.code}`);
  });
  await essaie('[ARG-prix] règle d\'offre sur un prix illisible', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, price: '1.250', offre: { accepte: 1 } } });
    dit(o.code === 400 && AJOUTS(o.journal).length === 0, '[ARG-prix] un seuil d\'offre ne se juge pas contre un prix mal lu (1,25 au lieu de 1 250) — 400, rien ne part', `HTTP ${o.code}`);
  });
  await essaie('[ARG-port] item sans ebayGere', async () => {
    remettre();
    const it2 = { ...item }; delete it2.ebayGere;
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: it2 });
    const add = AJOUTS(o.journal);
    const port = add.map((x) => (/<ShippingServiceCost>([^<]*)<\/ShippingServiceCost>/.exec(x.corps) || [])[1]).filter((x) => x != null);
    dit(o.code === 200 && add.length === 1 && !add.some((x) => /<ShippingDetails>/.test(x.corps)) && !port.length, '[ARG-port] un item sans `ebayGere` part en livraison gérée par eBay — jamais un port posé par VRM (encore moins 0,00 €)', `HTTP ${o.code} · port ${port.join(',') || '∅'}`);
  });
  for (const cout of [undefined, '0', '0,00', 'abc']) {
    await essaie('[ARG-port] tarif fixe ' + cout, async () => {
      remettre();
      const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, ebayGere: false, ...(cout === undefined ? {} : { shippingCost: cout }) } });
      dit(o.code === 400 && AJOUTS(o.journal).length === 0, `[ARG-port] tarif fixe avec un port ${JSON.stringify(cout)} ⇒ 400 : VRM ne pose jamais « livraison gratuite »`, `HTTP ${o.code}`);
    });
  }
  await essaie('[ARG-port] tarif fixe explicite', async () => {
    remettre();
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, ebayGere: false, shippingCost: '5,90' } });
    const add = AJOUTS(o.journal);
    dit(o.code === 200 && add.length === 1 && /<ShippingServiceCost>5\.90<\/ShippingServiceCost>/.test(add[0].corps), '[ARG-port] l\'autre sens : un port explicite (5,90 €) part tel quel', `HTTP ${o.code}`);
  });
  await essaie('[ARG-vu] prix changé chez eBay', async () => {
    remettre();
    const a = ebay['at-J'].actives.find((x) => x.itemId === '110000000001'); a.prix = '90.0';
    const o = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '53', prixVu: '80' });
    dit(o.code === 409 && !auCompte(o.journal).some((x) => x.appel === 'ReviseInventoryStatus') && a.prix === '90.0',
      '[ARG-vu] l\'écran montrait 80 €, eBay est à 90 € ⇒ 409, le prix n\'est PAS changé', `HTTP ${o.code} · prix chez eBay ${a.prix}`);
    const o2 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '53' });
    dit(o2.code === 400 && !auCompte(o2.journal).some((x) => x.appel === 'ReviseInventoryStatus'), '[ARG-vu] sans le prix vu ⇒ 400, rien n\'est envoyé', `HTTP ${o2.code}`);
    // (22 nov., 5.432) 90 → 53 = −41 % : plus que le seuil de la garde (40 %) ⇒ 409 sans SA confirmation du chiffre exact.
    const o3a = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '53', prixVu: '90' });
    dit(o3a.code === 409 && Number(a.prix) === 90, '[ARG-vu] garde du prix : −41 % sans SA confirmation du chiffre ⇒ 409, rien n\'est changé', `HTTP ${o3a.code} · ${a.prix}`);
    const o3 = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '53', prixVu: '90', gardeConfirmeC: 5300 });
    dit(o3.code === 200 && a.prix === '53.00', '[ARG-vu] l\'autre sens : le prix vu est celui d\'eBay ⇒ changé (53 € confirmés)', `HTTP ${o3.code} · ${a.prix}`);
  });
  await essaie('[ARG-vu] autre devise', async () => {
    remettre();
    const a = ebay['at-J'].actives.find((x) => x.itemId === '110000000001'); a.devise = 'USD';
    const o = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '53', prixVu: '80' });
    dit(o.code === 409 && !auCompte(o.journal).some((x) => x.appel === 'ReviseInventoryStatus'), '[ARG-vu] une annonce en USD ⇒ rien n\'est changé (VRM écrit des euros)', `HTTP ${o.code}`);
  });
  await essaie('[ARG-vu] relecture ratée', async () => {
    remettre(); mode.getitem = 'ko';
    const o = await app(JWT_J, { action: 'revise', confirme: true, itemId: '110000000001', price: '53', prixVu: '80' });
    dit(o.code === 503 && !auCompte(o.journal).some((x) => x.appel === 'ReviseInventoryStatus'), '[ARG-vu] eBay ne rend pas l\'annonce ⇒ 503, rien n\'est changé (« pas su »)', `HTTP ${o.code}`);
  });
  await essaie('[ARG-colis] payée, remboursée en partie, pas partie', async () => {
    const m = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay-a-expedier.js'));
    const cmd = (id, o) => ({ orderId: id, creationDate: '2026-10-18T10:00:00.000Z', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ title: 'Paire ' + id, sku: 'VRM-1' }], ...(o || {}) });
    const c = m.colisEbay([cmd('A'), cmd('B', { orderPaymentStatus: 'PARTIALLY_REFUNDED' }), cmd('C', { orderFulfillmentStatus: '' }), cmd('D', { cancelStatus: { cancelState: 'CANCELED' } }), cmd('E', { orderPaymentStatus: 'FULLY_REFUNDED' }), cmd('F', { orderFulfillmentStatus: 'FULFILLED', orderPaymentStatus: 'PARTIALLY_REFUNDED' })]);
    const ids = (l) => (l || []).map((x) => x.orderId).join(',');
    dit(ids(c.aPoster) === 'A' && Array.isArray(c.aVerifier) && ids(c.aVerifier) === 'B,C',
      '[ARG-colis] une commande payée qui n\'est pas partie n\'est jamais cachée : remboursée en partie (B) ou d\'état d\'expédition inconnu (C) ⇒ « à vérifier » ; annulée, remboursée en entier ou déjà partie ⇒ nulle part', `aPoster=${ids(c.aPoster)} · aVerifier=${ids(c.aVerifier)}`);
  });

  // ── 14. INACTIVES : les annonces TERMINÉES SANS VENTE (23 octobre) ──────────
  //    Lecture seule. `UnsoldList` est demandé dans le MÊME GetMyeBaySelling que
  //    les annonces en ligne, par la synchro et la relecture SEULEMENT ; rangé
  //    dans une ligne DÉDIÉE par compte (`ebay_inactives{_clé}`), chez le vendeur
  //    de la session ; un conteneur absent ou une réponse ratée n'écrit RIEN ;
  //    aucune remise en vente (Relist*, AddItem) n'est jamais envoyée ; une
  //    inactive ne bloque jamais une publication (elle n'est pas en vente).
  // (revue du 23 octobre) Les photos de ces fixtures RESSEMBLENT à eBay sans
  // l'être : une adresse sur un autre hôte (`evil.test`) ne départageait pas une
  // règle ancrée d'une règle qui ne l'est pas (`/i\.ebayimg\.com/` passait vert).
  // ⚠️ Les fins sont RELATIVES : la route ne range que les annonces terminées
  // dans les 60 derniers jours.
  const ilYa = (j) => new Date(Date.now() - j * 86400000).toISOString();
  const FINS = { a: ilYa(22), b: ilYa(21), c: ilYa(20), d: ilYa(19) };
  const INACTIVE_A = () => ({ ...annonce('110000000930', 'Asics Gel 1130 argent T39', 'VRM-30', '75.0', '2026-09-01T10:00:00.000Z', { watch: 2, fin: FINS.a, photo: 'https://i.ebayimg.com/images/g/aaa/s-l225.jpg' }) });
  const INACTIVE_B = () => ({ ...annonce('110000000931', 'Puma Suede rouge T42', '', '60.0', '2026-09-02T10:00:00.000Z', { fin: FINS.b, photo: 'https://i.ebayimg.com.evil.test/traceur.gif', relist: '110000000999', variantes: '<Variations><Variation><SKU>VAR-1</SKU></Variation></Variations>' }) });
  const INACTIVE_C = () => ({ ...annonce('110000000932', 'Vans Old Skool noir T40', '', '40.0', '2026-09-03T10:00:00.000Z', { fin: FINS.c, photo: 'http://i.ebayimg.com/images/g/ccc/s-l225.jpg' }) });
  const INACTIVE_D = () => ({ ...annonce('110000000933', 'Nike Air Max 90 blanc T42', '', '70.0', '2026-09-04T10:00:00.000Z', { fin: FINS.d, photo: 'https://evil.test/?u=i.ebayimg.com/x.gif' }) });
  const CLES_INACTIVE = ['itemId', 'sku', 'title', 'price', 'currency', 'fin', 'depuis', 'observateurs', 'photo', 'relanceeEn'];
  const listesDe = (j) => auCompte(j).filter((x) => x.appel === 'GetMyeBaySelling');
  await essaie('[INA] la synchro demande les inactives dans le MÊME appel', async () => {
    for (const action of ['sync', 'relire']) {
      remettre(); remettreBase();
      ebay['at-J'].invendues = [INACTIVE_A(), INACTIVE_B(), INACTIVE_C(), INACTIVE_D()];
      const o = await app(JWT_J, { action });
      const ls = listesDe(o.journal);
      const corps = ls[0] ? ls[0].corps : '';
      const jours = Number((/<UnsoldList>[\s\S]*?<DurationInDays>(\d+)<\/DurationInDays>/.exec(corps) || [])[1]);
      dit(ls.length === 1 && /<ActiveList>/.test(corps) && /<ScheduledList>/.test(corps) && /<UnsoldList><Include>true<\/Include>/.test(corps) && jours > 0 && jours <= 60,
        `[INA] « ${action} » : UN SEUL GetMyeBaySelling, qui demande en ligne + programmées + INACTIVES (UnsoldList, DurationInDays ≤ 60) — aucun appel eBay de plus`, `${ls.length} appel(s) · jours=${jours}`);
      const w = ecrit(o.journal, 'ebay_inactives');
      const wb = o.journal.filter((x) => x.ou === 'base' && x.corps.includes('"id":"ebay_inactives"'));
      // (revue du 23 octobre) L'écriture est un COMPARER-ET-ÉCHANGER
      // (`modifierDonnee`) : une insertion sans `on_conflict` (409 si la ligne
      // existe), ou un PATCH filtré sur sa version — jamais un upsert aveugle.
      const casOk = wb.length === 1 && ((wb[0].m === 'POST' && !/on_conflict=/.test(wb[0].u)) || (wb[0].m === 'PATCH' && /data->>rev=/.test(wb[0].u) && /owner=eq\./.test(wb[0].u)));
      dit(o.code === 200 && !!w && w.owner === J && casOk && Array.isArray(w.data.items) && w.data.items.length === 4 && w.data.complet === true && w.data.jours === 60 && Number(w.data.capturedAt) > 0,
        `[INA] « ${action} » : les 4 inactives sont rangées dans la ligne DÉDIÉE ebay_inactives, chez le vendeur de la session (owner), par comparer-et-échanger, avec complet/jours/capturedAt`, w ? `owner=${w.owner} · ${w.data.items && w.data.items.length} · ${wb[0] && wb[0].m} ${wb[0] && wb[0].u}` : `rien rangé · HTTP ${o.code}`);
      const a = w && w.data.items.find((x) => x.itemId === '110000000930'), b = w && w.data.items.find((x) => x.itemId === '110000000931');
      const c = w && w.data.items.find((x) => x.itemId === '110000000932'), d = w && w.data.items.find((x) => x.itemId === '110000000933');
      const clesOk = !!w && w.data.items.every((x) => Object.keys(x).every((k) => CLES_INACTIVE.includes(k)));
      dit(clesOk && a && a.sku === 'VRM-30' && a.price === '75.0' && a.currency === 'EUR' && a.fin === FINS.a && a.observateurs === 2 && a.photo === 'https://i.ebayimg.com/images/g/aaa/s-l225.jpg'
        && b && b.sku === '' && b.photo === '' && b.relanceeEn === '110000000999' && b.observateurs === null,
        `[INA] « ${action} » : seuls les scalaires utiles sont rangés (§4.4 — ni détail, ni « vues » brut), le SKU d'une variante n'est pas celui de l'annonce, la remise en vente déjà faite (RelistedItemID) est gardée`, w ? JSON.stringify(w.data.items) : '∅');
      dit(!!w && b && c && d && b.photo === '' && c.photo === '' && d.photo === '' && a && a.photo !== '',
        `[INA] « ${action} » : une photo qui RESSEMBLE à eBay sans l'être est VIDÉE (i.ebayimg.com.evil.test, http://, i.ebayimg.com cité dans une autre adresse) — seule https://i.ebayimg.com/… reste`, w ? JSON.stringify([a && a.photo, b && b.photo, c && c.photo, d && d.photo]) : '∅');
      dit(o.corps && o.corps.lu && o.corps.lu.inactives === true, `[INA] « ${action} » : la réponse dit les inactives LUES (lu.inactives)`, JSON.stringify(o.corps && o.corps.lu));
      const L = ecrit(o.journal, 'ebay_listings');
      dit(!L || !L.data.items.some((x) => /^11000000093[01]$/.test(String(x.itemId))), `[INA] « ${action} » : aucune inactive dans ebay_listings (elles ne sont pas en vente)`, L ? L.data.items.map((x) => x.itemId).join(',') : 'ebay_listings non réécrite');
      const P = ecrit(o.journal, 'ebay_programmees');
      dit(!P || !JSON.stringify(P.data).includes('11000000093'), `[INA] « ${action} » : ni dans ebay_programmees (en ligne / programmées)`);
    }
  });
  await essaie('[INA] liste lue VIDE (deux formes) ⇒ rangée vide', async () => {
    for (const forme of ['vide', 'autoferme']) {
      remettre(); remettreBase(); mode.invendues = forme;
      lignes.push({ owner: J, id: 'ebay_inactives', data: { items: [{ itemId: '110000000111' }], complet: true, jours: 60, capturedAt: 1 } });
      const o = await app(JWT_J, { action: 'sync' });
      const w = ecrit(o.journal, 'ebay_inactives');
      dit(!!w && Array.isArray(w.data.items) && w.data.items.length === 0 && w.data.complet === true,
        `[INA] eBay rend la liste sans entrée (${forme === 'vide' ? '<UnsoldList> présent, 0 entrée' : '<UnsoldList/>'}) ⇒ « lue vide » est rangée (l'ancienne capture remplacée par la vraie liste)`, w ? JSON.stringify(w.data) : 'rien rangé');
    }
  });
  await essaie('[INA] pas lu ⇒ rien n\'est écrasé', async () => {
    const seme = () => lignes.push({ owner: J, id: 'ebay_inactives', data: { items: [{ itemId: '110000000111', title: 'Capture d\'avant' }], complet: true, jours: 60, capturedAt: 1 } });
    const cas = [
      ['conteneur ABSENT de la réponse', () => { mode.invendues = 'absent'; ebay['at-J'].invendues = [INACTIVE_A()]; }, 'sync'],
      ['conteneur ABSENT (relecture)', () => { mode.invendues = 'absent'; }, 'relire'],
      ['GetMyeBaySelling refusé', () => { mode.liste = 'ko'; }, 'sync'],
      ['GetMyeBaySelling refusé (relecture)', () => { mode.liste = 'ko'; }, 'relire'],
      ['réseau coupé', () => { mode.liste = 'reseau'; }, 'sync'],
    ];
    for (const [nom, poser, action] of cas) {
      remettre(); remettreBase(); seme(); poser();
      const avant = JSON.stringify(lignes.find((x) => x.owner === J && x.id === 'ebay_inactives'));
      const o = await app(JWT_J, { action });
      const apres = JSON.stringify(lignes.find((x) => x.owner === J && x.id === 'ebay_inactives'));
      dit(ecrit(o.journal, 'ebay_inactives') === null && avant === apres && !(o.corps && o.corps.lu && o.corps.lu.inactives === true),
        `[INA] ${nom} (« ${action} ») ⇒ AUCUNE écriture, la dernière capture reste (« pas lu » ne vaut pas « aucune »)`, `HTTP ${o.code} · ${apres && apres.slice(0, 80)}`);
    }
  });
  await essaie('[INA] une seule page lue', async () => {
    remettre(); remettreBase(); mode.invendues = 'pages2';
    ebay['at-J'].invendues = [INACTIVE_A()];
    const o = await app(JWT_J, { action: 'sync' });
    const ls = listesDe(o.journal);
    const w = ecrit(o.journal, 'ebay_inactives');
    dit(ls.length === 1 && w && w.data.complet === false && w.data.items.length === 1,
      '[INA] eBay a une 2ᵉ page d\'inactives ⇒ toujours UN appel (pas de page 2 demandée), rangée avec complet:false (jamais présentée comme entière)', `${ls.length} appel(s) · complet=${w && w.data.complet}`);
  });
  await essaie('[INA] chaque compte eBay, chaque vendeur, sa ligne', async () => {
    await avecDeuxComptes();
    ebay['at-A2'].invendues = [INACTIVE_A()];
    const o = await app(JWT_J, { action: 'sync', compte: CLE_A2 });
    const w = ecrit(o.journal, 'ebay_inactives_' + CLE_A2);
    const ls = listesDe(o.journal);
    dit(!!w && w.owner === J && w.data.items.length === 1 && ecrit(o.journal, 'ebay_inactives') === null && ls.length === 1 && ls.every((x) => x.jeton === 'at-A2'),
      '[INA] compte julien_pro : lu avec SON jeton, rangé dans ebay_inactives_{clé} — rien dans la ligne du premier compte', w ? `ebay_inactives_${CLE_A2} · ${ls.map((x) => x.jeton).join(',')}` : 'rien rangé');
    const o2 = await app(JWT_J, { action: 'relire', compte: CLE_A2 });
    const w2 = ecrit(o2.journal, 'ebay_inactives_' + CLE_A2);
    dit(!!w2 && w2.owner === J && ecrit(o2.journal, 'ebay_inactives') === null, '[INA] la relecture du compte julien_pro range aussi dans SA ligne', w2 ? 'ok' : 'rien');
    remettre(); remettreBase();
    lignes.push({ owner: J, id: 'ebay_inactives', data: { items: [{ itemId: '110000000111' }], complet: true, jours: 60, capturedAt: 1 } });
    lignes.push({ owner: B, id: 'ebay_tokens', data: { refresh_token: 'rt-de-B', saved_at: 1 } });
    ebay['at-B'].invendues = [INACTIVE_A()];
    const avantJ = JSON.stringify(lignes.find((x) => x.owner === J && x.id === 'ebay_inactives'));
    const o3 = await app(JWT_B, { action: 'sync' });
    const ecritures = o3.journal.filter((x) => x.ou === 'base' && /ebay_inactives/.test(x.corps));
    const lectures = o3.journal.filter((x) => x.ou === 'lecture' && /id=eq\.ebay_/.test(x.u));
    dit(ecritures.length === 1 && [].concat(JSON.parse(ecritures[0].corps)).every((r) => r.owner === B) && JSON.stringify(lignes.find((x) => x.owner === J && x.id === 'ebay_inactives')) === avantJ
      && lectures.every((x) => x.u.includes('owner=eq.' + B)) && listesDe(o3.journal).every((x) => x.jeton === 'at-B'),
      '[INA] la synchro du vendeur B range SES inactives chez B (owner=B), lit filtré owner=eq.B, avec SON jeton — la ligne de Julien n\'est pas touchée', `${ecritures.length} écriture(s) · lectures ${lectures.length}`);
  });
  await essaie('[INA] une inactive ne bloque jamais une publication', async () => {
    remettre(); remettreBase();
    ebay['at-J'].invendues = [INACTIVE_A()];          // VRM-30, terminée sans vente
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '30' } });
    dit(o.code === 200 && o.corps.ok === true && !listesDe(o.journal).some((x) => /<UnsoldList>/.test(x.corps)),
      '[INA] la N°30 n\'existe chez eBay QUE terminée sans vente ⇒ la publier part (200) — la garde ne demande même pas les inactives', `HTTP ${o.code} · ${o.corps && o.corps.reason}`);
    remettre(); remettreBase();
    ebay['at-J'].invendues = [INACTIVE_A()];          // (la publication ci-dessus l'a mise en ligne : on repart de zéro)
    const o2 = await app(JWT_J, prog());
    dit(o2.code === 200 && !listesDe(o2.journal).some((x) => /<UnsoldList>/.test(x.corps)), '[INA] la programmer aussi', `HTTP ${o2.code} · ${o2.corps && o2.corps.reason}`);
  });
  await essaie('[INA] aucune charge de plus ailleurs', async () => {
    remettre(); remettreBase();
    ebay['at-J'].invendues = [INACTIVE_A()];
    for (const corps of [{ action: 'programmees' }, { action: 'regleoffrelire', itemIds: ['110000000001'] }]) {
      const o = await app(JWT_J, corps);
      dit(!listesDe(o.journal).some((x) => /<UnsoldList>/.test(x.corps)) && ecrit(o.journal, 'ebay_inactives') === null,
        `[INA] « ${corps.action} » ne demande pas les inactives (aucune charge en plus, rien d'écrit)`, listesDe(o.journal).length + ' appel(s)');
    }
  });
  await essaie('[INA] jamais de remise en vente', async () => {
    remettre(); remettreBase();
    ebay['at-J'].invendues = [INACTIVE_A(), INACTIVE_B()];
    const j1 = (await app(JWT_J, { action: 'sync' })).journal, j2 = (await app(JWT_J, { action: 'relire' })).journal;
    const tous = [...auCompte(j1), ...auCompte(j2)];
    dit(tous.length > 0 && !tous.some((x) => /Relist|^AddItem$/.test(x.appel || '') || /<RelistFixedPriceItem|<RelistItem|<AddItem/.test(x.corps || '')),
      '[INA] synchro + relecture : aucune remise en vente envoyée à eBay (ni Relist*, ni AddItem)', tous.map((x) => x.appel).filter(Boolean).join(','));
    const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    const fichiers = [path.join(RACINE, 'api', 'ebay.js'), ...fs.readdirSync(path.join(RACINE, 'api', '_lib')).filter((f) => /\.js$/.test(f)).map((f) => path.join(RACINE, 'api', '_lib', f))];
    // (5 nov.) Depuis le 3-4 nov. (1a81a91c, chantier choisi par Julien) VRM SAIT
    // remettre une inactive en vente — sur SON clic confirmé, rien d'autre
    // (`relanceverif` / `relancer`, `handleRelance`, règle api/_lib/ebay-relance.js).
    // La règle jugée reste « jamais de remise en vente qu'il n'a pas demandée » :
    // un appel Relist*/AddItem n'existe QUE dans `handleRelance`, qui refuse
    // tout `relancer` sans `confirme:true`, et le vrai Relist n'y part qu'APRÈS
    // la branche « vérifier seulement ». Un champ de réponse (`RelistedItemID`)
    // n'est pas un appel.
    const APPEL = /['"`](?:(?:Verify)?Relist(?!ed)\w*|AddItem)['"`]/g;
    const fautifs = [];
    for (const f of fichiers) {
      const t = sansCommentaires(fs.readFileSync(f, 'utf8'));
      const d = path.basename(f) === 'ebay.js' ? t.indexOf('async function handleRelance(') : -1;
      const fin = d < 0 ? -1 : (() => { const r = /\n(?:async )?function /g; r.lastIndex = d + 10; const m = r.exec(t); return m ? m.index : t.length; })();
      let m; APPEL.lastIndex = 0;
      // (11 nov., ebay-complet) Une ENCHÈRE se crée par AddItem (AddFixedPriceItem ne
      // sait faire que le prix fixe) : le nom n'est permis QUE dans `appelTrading`
      // d'ebay-parametres.js, et seulement pour `format: 'enchere'` (vérifié juste dessous).
      const dP = path.basename(f) === 'ebay-parametres.js' ? t.indexOf('export function appelTrading(') : -1;
      const finP = dP < 0 ? -1 : t.indexOf('\n}', dP);
      // (28 nov., lot ebay-automatismes, E4 — demande de Julien : « copie tous les concurrents, fais pareil pour eBay »)
      // La REMISE EN VENTE AUTOMATIQUE des invendus : permise SEULEMENT dans le bloc du moteur `relance` de `passageCompte`
      // (éteint par défaut, allumé sur SA confirmation), qui passe par la MÊME règle `jugerRelance`, exige la paire prouvée
      // chez lui (`presente`) et ne lance le vrai Relist qu'après la vérification des frais. Tenu par audit-ebay-automatismes.
      const dA = path.basename(f) === 'ebay-automatismes.js' ? t.indexOf('if (R.relance.actif && Array.isArray(invendues)') : -1;
      const finA = dA < 0 ? -1 : t.indexOf("for (const m of ['baisse', 'offres', 'paliers'])", dA);
      const blocA = dA >= 0 && finA > dA ? t.slice(dA, finA) : '';
      const okA = !!blocA && /jugerRelance\(/.test(blocA) && /presente\(/.test(blocA) && blocA.indexOf("'VerifyRelistFixedPriceItem'") < blocA.indexOf("'RelistFixedPriceItem'");
      // (9 déc., lot ebay-reglages-vente) Passer UNE annonce à prix fixe aux ENCHÈRES, sur SON clic : `AddItem` permis
      // SEULEMENT dans `enchereLancer` d'ebay-reglages-vente.js, APRÈS son `confirme`, la vérification des frais
      // (`VerifyAddItem`) et la fin de l'annonce fixe (`d.terminer`). Tenu en détail par audit-ebay-reglages-vente.
      const dV = path.basename(f) === 'ebay-reglages-vente.js' ? t.indexOf('async function enchereLancer(') : -1;
      const finV = dV < 0 ? -1 : t.indexOf('\n  }\n', dV);
      const blocV = dV >= 0 && finV > dV ? t.slice(dV, finV) : '';
      const iAddV = blocV.indexOf("'AddItem'");
      const okV = iAddV > 0 && blocV.indexOf("if (b.confirme !== true) return") >= 0 && blocV.indexOf("if (b.confirme !== true) return") < blocV.indexOf("'VerifyAddItem'") && blocV.indexOf("'VerifyAddItem'") < blocV.indexOf('d.terminer(') && blocV.indexOf('d.terminer(') < iAddV;
      // (9 déc., lot ebay-dormantes-groupe — Julien : « Vas-y fais tout ») RECRÉER une annonce qui dort : permis SEULEMENT dans
      // `recreer` d'ebay-dormantes.js, sur SON toucher (`confirme !== true` refusé AVANT eBay), jugé par `jugerRelance`
      // (identité, prix vu, livraison gratuite), marqué « en cours » AVANT, et le Relist APRÈS la fin d'annonce
      // (EndFixedPriceItem). Tenu par audit-ebay-dormantes-groupe.
      const dD = path.basename(f) === 'ebay-dormantes.js' ? t.indexOf('async function recreer(') : -1;
      const finD = dD < 0 ? -1 : t.indexOf('\n  }\n', dD);
      const blocD = dD >= 0 && finD > dD ? t.slice(dD, finD) : '';
      const okD = !!blocD && blocD.indexOf("b.confirme !== true") >= 0 && blocD.indexOf("b.confirme !== true") < blocD.indexOf('trading(') && /jugerRelance\(/.test(blocD)
        && blocD.indexOf("'en-cours'") < blocD.indexOf("'EndFixedPriceItem'") && blocD.indexOf("'EndFixedPriceItem'") < blocD.indexOf("'RelistFixedPriceItem'") && /xmlRelance\(id\)/.test(blocD);
      // (24 déc., ebay-audits) Deux VÉRIFICATIONS À BLANC (rien terminé ni créé) : `recreerFrais` d'ebay-dormantes.js lit les
      // frais d'une recréation — `VerifyRelistFixedPriceItem` seul, aucun vrai Relist dans le bloc ; et la remise en vente d'un
      // RETOUR (ebay-retour-revente.js) : `verifier` à blanc seulement, `revendre` sur SON clic (`confirme !== true` refusé AVANT
      // eBay), frais vérifiés à blanc, « en cours » noté, puis seulement le vrai Relist.
      const blocDe = (nom) => { const i = t.indexOf(nom); const j = i < 0 ? -1 : t.indexOf('\n  }\n', i); return i >= 0 && j > i ? { i, j, b: t.slice(i, j) } : null; };
      const fF = path.basename(f) === 'ebay-dormantes.js' ? blocDe('async function recreerFrais(') : null;
      const okF = !!fF && fF.b.indexOf("'VerifyRelistFixedPriceItem'") >= 0 && fF.b.indexOf("'RelistFixedPriceItem'") < 0;
      const rV = path.basename(f) === 'ebay-retour-revente.js' ? blocDe('async function verifier(') : null;
      const okRV = !!rV && rV.b.indexOf("'VerifyRelistFixedPriceItem'") >= 0 && rV.b.indexOf("'RelistFixedPriceItem'") < 0;
      const rR = path.basename(f) === 'ebay-retour-revente.js' ? blocDe('async function revendre(') : null;
      const okRR = !!rR && rR.b.indexOf('b.confirme !== true') >= 0 && rR.b.indexOf('b.confirme !== true') < rR.b.indexOf('tradingCall(')
        && rR.b.indexOf("'VerifyRelistFixedPriceItem'") < rR.b.indexOf("etat: 'en-cours'") && rR.b.indexOf("etat: 'en-cours'") < rR.b.indexOf("'RelistFixedPriceItem'");
      const dansBloc = (ok, x) => ok && x && m.index > x.i && m.index < x.j;
      while ((m = APPEL.exec(t))) if (!(d >= 0 && m.index > d && m.index < fin) && !(okA && m.index > dA && m.index < finA) && !(okD && m.index > dD && m.index < finD) && !(dP >= 0 && m[0] === "'AddItem'" && m.index > dP && m.index < finP) && !(okV && m[0] === "'AddItem'" && m.index > dV && m.index < finV) && !dansBloc(okF, fF) && !dansBloc(okRV, rV) && !dansBloc(okRR, rR)) fautifs.push(`${path.basename(f)}:${t.slice(0, m.index).split('\n').length} ${m[0]}`);
    }
    try {
      const { appelTrading } = await import(require('url').pathToFileURL(path.join(RACINE, 'api', '_lib', 'ebay-parametres.js')).href);
      const v = [appelTrading(null, false), appelTrading(null, true), appelTrading({ format: 'fixe' }, false), appelTrading({ format: 'enchere' }, false), appelTrading({ format: 'enchere' }, true)];
      dit(v.join(',') === 'AddFixedPriceItem,VerifyAddFixedPriceItem,AddFixedPriceItem,AddItem,VerifyAddItem', '[INA] AddItem seulement pour une ENCHÈRE demandée (sinon AddFixedPriceItem, comme avant)', v.join(','));
    } catch (e) { dit(false, '[INA] appelTrading se charge', e.message); }
    dit(fautifs.length === 0, '[INA] aucun appel Relist*/AddItem dans api/ hors de la remise en vente sur son clic (lu sans les commentaires)', fautifs.join(','));
    const ebayTxt = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api', 'ebay.js'), 'utf8'));
    const iR = ebayTxt.indexOf('async function handleRelance(');
    const corpsR = iR < 0 ? '' : ebayTxt.slice(iR, ebayTxt.indexOf('\nasync function ', iR + 10));
    const gardeConf = corpsR.indexOf("if (!seulementVerifier && b.confirme !== true) return");
    const brancheVerif = corpsR.indexOf('if (seulementVerifier) {'), vraiRelist = corpsR.indexOf("'RelistFixedPriceItem'");
    const appelants = [...ebayTxt.matchAll(/(\w+): \(ctx\) => handleRelance\(b, ctx, (true|false)\)/g)].map((x) => x[1] + '=' + x[2]);
    dit(gardeConf > 0 && gardeConf < corpsR.indexOf('tradingCall') && brancheVerif > 0 && vraiRelist > brancheVerif && appelants.join(',') === 'relanceverif=true,relancer=false',
      '[INA] la remise en vente : seulement `relancer`, `confirme:true` exigé avant tout appel à eBay, Relist après la vérification à blanc', appelants.join(','));
  });

  // ── 14 bis. (revue du 23 octobre) LA FENÊTRE, LA COURSE, LA COHÉRENCE ──────
  await essaie('[INA-fenetre] seulement les 60 derniers jours', async () => {
    remettre(); remettreBase();
    // eBay rend (au-delà de ce qui est demandé) une annonce terminée il y a
    // 70 jours, une il y a 10 jours, et une SANS date de fin.
    const vieille = { ...INACTIVE_A(), itemId: '110000000941', sku: '', fin: ilYa(70) };
    const recente = { ...INACTIVE_A(), itemId: '110000000942', sku: '', fin: ilYa(10) };
    const sansFin = { ...INACTIVE_A(), itemId: '110000000943', sku: '' }; delete sansFin.fin;
    ebay['at-J'].invendues = [vieille, recente, sansFin];
    const o = await app(JWT_J, { action: 'sync' });
    const w = ecrit(o.journal, 'ebay_inactives');
    const ids = w ? w.data.items.map((x) => x.itemId).sort().join(',') : '';
    dit(ids === '110000000942,110000000943',
      '[INA-fenetre] une annonce terminée il y a 70 jours (hors de la fenêtre de 60 jours) n\'est PAS rangée ; celle d\'il y a 10 jours l\'est ; une fin illisible est gardée (mieux vaut un blanc qu\'un faux)', ids || 'rien rangé');
  });
  await essaie('[INA-course] synchro lente / relecture', async () => {
    remettre(); remettreBase();
    const fin5 = ilYa(5);
    ebay['at-J'].invendues = [{ ...INACTIVE_A(), itemId: '110000000950', sku: '', fin: fin5 }];
    const vraiFetch = global.fetch;
    let lacher; const porte = new Promise((ok) => { lacher = ok; });
    let tenus = 0;
    global.fetch = async (url, opts = {}) => {
      const h = (opts && opts.headers) || {};
      if (String(url).includes('/ws/api.dll') && h['X-EBAY-API-CALL-NAME'] === 'GetItem') { tenus++; await porte; }
      return vraiFetch(url, opts);
    };
    let apresRelire = null, fin = null;
    try {
      const pSync = app(JWT_J, { action: 'sync' });
      // La synchro a lu sa liste ; elle attend ses GetItem. Pendant ce temps,
      // l'annonce est REMISE EN VENTE sur eBay et la relecture passe.
      for (let i = 0; i < 100 && !tenus; i++) await new Promise((ok) => setTimeout(ok, 5));
      ebay['at-J'].invendues = [{ ...INACTIVE_A(), itemId: '110000000950', sku: '', fin: fin5, relist: '110000000951' }];
      await new Promise((ok) => setTimeout(ok, 3));
      await app(JWT_J, { action: 'relire' });
      apresRelire = JSON.parse(JSON.stringify(lignes.find((x) => x.owner === J && x.id === 'ebay_inactives') || null));
      lacher();
      await pSync;
      fin = lignes.find((x) => x.owner === J && x.id === 'ebay_inactives') || null;
    } finally { lacher(); global.fetch = vraiFetch; }
    const it0 = (l) => (l && l.data && Array.isArray(l.data.items) ? l.data.items[0] || {} : {});
    dit(tenus > 0 && apresRelire && it0(apresRelire).relanceeEn === '110000000951' && fin && it0(fin).relanceeEn === '110000000951' && Number(fin.data.capturedAt) === Number(apresRelire.data.capturedAt),
      '[INA-course] une synchro lente (liste lue AVANT la relecture) ne remplace pas la capture plus récente de la relecture — ni ses données, ni sa date', `GetItem tenus=${tenus} · après relire relanceeEn=${it0(apresRelire).relanceeEn} · à la fin relanceeEn="${it0(fin).relanceeEn}" · capturedAt ${apresRelire && apresRelire.data.capturedAt} → ${fin && fin.data.capturedAt}`);
  });
  // L'autre ordre : la relecture part la PREMIÈRE et écrit avant une synchro
  // partie APRÈS elle (donc plus fraîche). Daté à l'écriture, le rangement de la
  // relecture porterait une date plus récente que le départ de la synchro, qui
  // serait refusée : la donnée la plus ANCIENNE gagnerait.
  await essaie('[INA-course2] relecture partie avant, écrite avant', async () => {
    remettre(); remettreBase();
    const fin6 = ilYa(6);
    ebay['at-J'].invendues = [{ ...INACTIVE_A(), itemId: '110000000960', sku: '', fin: fin6 }];
    const vraiFetch = global.fetch;
    let lacherM, lacherG; const porteM = new Promise((ok) => { lacherM = ok; }), porteG = new Promise((ok) => { lacherG = ok; });
    let listes = 0, messages = 0, getitems = 0;
    global.fetch = async (url, opts = {}) => {
      const h = (opts && opts.headers) || {};
      const appel = String(url).includes('/ws/api.dll') ? h['X-EBAY-API-CALL-NAME'] : '';
      if (appel === 'GetMyeBaySelling') listes++;
      if (appel === 'GetMemberMessages') { messages++; await porteM; }
      if (appel === 'GetItem') { getitems++; await porteG; }
      return vraiFetch(url, opts);
    };
    let fin = null;
    try {
      const pR = app(JWT_J, { action: 'relire' });
      for (let i = 0; i < 200 && !(listes >= 1 && messages >= 1); i++) await new Promise((ok) => setTimeout(ok, 5));
      // La relecture a lu sa liste. L'annonce est remise en vente PUIS la
      // synchro part (plus tard) et lit la liste à jour.
      ebay['at-J'].invendues = [{ ...INACTIVE_A(), itemId: '110000000960', sku: '', fin: fin6, relist: '110000000961' }];
      await new Promise((ok) => setTimeout(ok, 3));
      const pS = app(JWT_J, { action: 'sync' });
      for (let i = 0; i < 200 && !getitems; i++) await new Promise((ok) => setTimeout(ok, 5));
      await new Promise((ok) => setTimeout(ok, 3));
      lacherM(); await pR;           // la relecture (partie avant) écrit d'abord
      lacherG(); await pS;           // puis la synchro (partie après)
      fin = lignes.find((x) => x.owner === J && x.id === 'ebay_inactives') || null;
    } finally { lacherM(); lacherG(); global.fetch = vraiFetch; }
    const it0 = (l) => (l && l.data && Array.isArray(l.data.items) ? l.data.items[0] || {} : {});
    dit(listes >= 2 && messages >= 1 && getitems > 0 && fin && it0(fin).relanceeEn === '110000000961',
      '[INA-course2] relecture partie AVANT une synchro mais écrite avant elle ⇒ la synchro (plus fraîche) la remplace : la capture est datée de son DÉPART, jamais de son écriture', `listes=${listes} messages=${messages} getitems=${getitems} · à la fin relanceeEn="${it0(fin).relanceeEn}"`);
  });
  await essaie('[INA-coherence] pas d\'inactives sans les annonces en ligne du même appel', async () => {
    remettre(); remettreBase();
    lignes.push({ owner: J, id: 'ebay_listings', data: { items: [{ itemId: '110000000930', title: 'Asics', sku: 'VRM-30' }], capturedAt: 1 } });
    ebay['at-J'].invendues = [INACTIVE_A()];   // l'annonce 930 est terminée chez eBay
    mode.listingsKo = true;                    // la relecture ne peut pas relire l'ANCIENNE ligne des annonces : elle ne la réécrit pas
    const o = await app(JWT_J, { action: 'relire' });
    dit(ecrit(o.journal, 'ebay_listings') === null && ecrit(o.journal, 'ebay_inactives') === null && !(o.corps && o.corps.lu && o.corps.lu.inactives),
      '[INA-coherence] la relecture n\'a pas pu réécrire les annonces en ligne ⇒ elle ne range pas non plus les inactives (sinon la MÊME annonce serait « en ligne » dans l\'ancienne liste ET « inactive » dans la nouvelle)', JSON.stringify(o.corps && o.corps.lu));
  });

  // ── 10 ter. LES MARCHÉS eBAY (26 octobre) : eBay.fr, .co.uk, .com ─────────
  //    Julien : « lance eBay UK et US ». Chaque compte parle à SON site, dans SA
  //    devise ; un site inconnu ou illisible ne publie jamais en France.
  await essaie('[MKT] compte UK : publication sur eBay.co.uk en GBP', async () => {
    remettre(); remettreBase();
    SITES_GETUSER['at-J'] = 'France'; SITES_GETUSER['at-A2'] = 'UK';
    try {
      await app(JWT_J, { action: 'status' });
      await connecter(JWT_J, 'code-A2', true);
      const reg = registre(J) || [];
      const a2 = reg.find((x) => x.cle === CLE_A2), a1 = reg.find((x) => x.principal);
      dit(a2 && a2.site === 'GB' && a1 && a1.site === 'FR', '[MKT] le registre retient le site lu chez eBay (UK ⇒ GB, France ⇒ FR)', JSON.stringify(reg.map((x) => [x.pseudo, x.site])));
      const st = await app(JWT_J, { action: 'status' });
      const c2 = (st.corps.comptes || []).find((x) => x.cle === CLE_A2) || {};
      dit(c2.site === 'GB' && c2.marche && c2.marche.devise === 'GBP' && c2.marche.domaine === 'www.ebay.co.uk', '[MKT] « status » dit à l\'app le marché de chaque compte (devise, domaine)', JSON.stringify(c2.marche));
      const o = await app(JWT_J, { action: 'publish', confirme: true, compte: CLE_A2, item: { ...item, numero: '401' } });
      const add = chezEbay(o.journal).find((x) => x.appel === 'AddFixedPriceItem');
      dit(o.code === 200 && add && add.site === '3' && /<Currency>GBP<\/Currency>/.test(add.corps) && /<Country>GB<\/Country>/.test(add.corps) && !/EUR/.test(add.corps),
        '[MKT] l\'annonce part sur eBay.co.uk (SiteID 3), en livres, pays GB — jamais en euros', add ? `site=${add.site}` : `HTTP ${o.code}`);
      dit(o.corps && /ebay\.co\.uk\/itm\//.test(o.corps.url || ''), '[MKT] le lien rendu est celui d\'eBay.co.uk', o.corps && o.corps.url);
      const p = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '402' } });
      const addP = chezEbay(p.journal).find((x) => x.appel === 'AddFixedPriceItem');
      dit(p.code === 200 && addP && addP.site === '71' && /<Currency>EUR<\/Currency>/.test(addP.corps), '[MKT] le compte français, lui, reste sur eBay.fr en euros', addP ? `site=${addP.site}` : `HTTP ${p.code}`);
      const pi = await app(JWT_J, { action: 'pubinfo', compte: CLE_A2, title: 'Nike Dunk' });
      const tx = chezEbay(pi.journal).find((x) => /taxonomy/.test(x.u));
      dit(!!tx && /marketplace_id=EBAY_GB/.test(tx.url || ''), '[MKT] les catégories sont demandées au marché EBAY_GB', tx ? tx.u : 'aucun appel');
    } finally { delete SITES_GETUSER['at-J']; delete SITES_GETUSER['at-A2']; }
  });
  await essaie('[MKT] site non géré : rien ne part', async () => {
    remettre(); remettreBase();
    SITES_GETUSER['at-A2'] = 'Australia';
    try {
      await app(JWT_J, { action: 'status' });
      await connecter(JWT_J, 'code-A2', true);
      const a2 = (registre(J) || []).find((x) => x.cle === CLE_A2);
      const o = await app(JWT_J, { action: 'publish', confirme: true, compte: CLE_A2, item: { ...item, numero: '403' } });
      dit(a2 && a2.site === '?' && o.code === 409 && o.corps.reason === 'marche-non-gere' && chezEbay(o.journal).length === 0,
        '[MKT] un compte inscrit sur un site que VRM ne gère pas ⇒ 409, rien publié (jamais en France à la place)', `site=${a2 && a2.site} HTTP ${o.code}`);
    } finally { delete SITES_GETUSER['at-A2']; }
  });
  await essaie('[MKT] registre illisible : le principal ne publie pas à l\'aveugle', async () => {
    remettre(); remettreBase();
    await app(JWT_J, { action: 'status' });
    mode.comptesKo = true;
    const o = await app(JWT_J, { action: 'publish', confirme: true, item: { ...item, numero: '404' } });
    mode.comptesKo = false;
    dit(o.code === 503 && o.corps.reason === 'marche-pas-su' && chezEbay(o.journal).length === 0, '[MKT] registre illisible ⇒ 503 « marché pas su », rien publié', `HTTP ${o.code}`);
  });
  await essaie('[MKT] compte relié avant le 26 octobre (site jamais lu) : eBay.fr comme avant', async () => {
    remettre(); remettreBase();
    await app(JWT_J, { action: 'status' });
    const l = lignes.find((x) => x.owner === J && x.id === 'ebay_comptes');
    if (l) l.data.comptes = l.data.comptes.map(({ site, ...e }) => e);
    const o = await app(JWT_J, { action: 'offreinfo' });
    const e = chezEbay(o.journal).find((x) => /find_eligible_items/.test(x.u)) || {};
    dit(e.marche === 'EBAY_FR', '[MKT] sans site connu, le compte reste sur EBAY_FR (le comportement d\'avant)', e.marche);
  });

  // ── 11. BASE PAS ENCORE CLOISONNÉE : rejouée dans un processus neuf ─────────
  await essaie('base non cloisonnée', async () => {
    const args = [__filename, '--non-cloisonnee'];
    if (iSrc > 0) args.push('--src', RACINE);
    const r = cp.spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 60000 });
    const sortie = String(r.stdout || '');
    process.stdout.write(sortie.split('\n').filter((l) => /^(✅|❌)/.test(l)).map((l) => '   ' + l).join('\n') + '\n');
    const m = /NC ok=(\d+) ko=(\d+)/.exec(sortie);
    dit(!!m && m[2] === '0' && Number(m[1]) >= 3, 'schéma ancien : aucun repli de lecture sans propriétaire', m ? m[0] : String(r.stderr || '').slice(0, 160));
  });

  console.log(ko ? `\n❌ audit-ebay-route : ${ko} rouge(s), ${ok} vert(s)`
                 : `\n✅ audit-ebay-route : ${ok} contrôles — chaque vendeur pilote SON eBay et jamais celui d'un autre ; ce qui engage exige sa confirmation ; frais lus par nom ; programmer, annuler, déplacer disent ce qu'eBay a vraiment fait`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-ebay-route est tombé :', e && e.message); process.exit(1); });
