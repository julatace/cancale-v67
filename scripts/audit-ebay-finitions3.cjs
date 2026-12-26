// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : eBAY — FINITIONS 3 (24 déc. 2026, lot ebay-finitions3 ; points 28, 35, 44 et la forme de GetBestOffers)
//        node scripts/audit-ebay-finitions3.cjs                 (route + règles + câblage + textes + mutations)
//        node scripts/audit-ebay-finitions3.cjs --sans-mutations
//        RACINE=<arbre> node <ce fichier> --sans-mutations   (l'arbre d'AVANT doit être ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Ce qui est EXÉCUTÉ :
//   R  la VRAIE route api/ebay.js, autour d'elle un faux eBay À LA FORME XML DE LA TRADING API (GetItem d'une annonce
//      terminée : SellingStatus/ListingDetails/SKU/ShippingDetails ; RelistFixedPriceItem ; GetBestOffers avec
//      ItemBestOffersArray › ItemBestOffers › BestOfferArray › BestOffer, la forme DOCUMENTÉE) et une fausse base qui
//      sert les vraies projections (`select=v:data->>cle`, `select=pm:data->cles->vrm_prix_mini`) :
//      R1–R11 remettre en vente à un autre prix (44) : plancher RELU au serveur (prix mini à côté du N°, publication des
//      planchers, le plus haut), confirmation au centime près, « pas su » ≠ « aucun plancher », seuil d'offre d'eBay,
//      lecture ratée ⇒ rien, même prix ⇒ rien de changé, `<StartPrice>` seul champ ajouté, relu après ;
//      O1 les offres reçues lues sur la forme documentée `BestOfferArray` ;
//      E1 un compte eBay.be / .nl / .at / .ie parle à SON site (SiteID, pays, devise) (35) ;
//   O  `offresEbay` (racine `BestOfferArray` + `Item`, l'ancienne `BestOffers` encore lue, une offre une fois) et
//      `lireOffres` (statistiques) ;
//   M  la table des marchés : eBay.be/.nl/.at/.ie, langue, EUR, fuseau, frais « pas su », « Vendre en Europe » ;
//   C  le câblage : « Premier article » pose SON prix mini à côté du N° (28), l'écran des invendues envoie SON prix et
//      SA confirmation au serveur (44) ;
//   T  les textes : cinq langues, aucun « paire », « Quoi de neuf ».
// Données INVENTÉES (le dépôt est public). Aucun réseau, aucune base réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 320) : '')); return c; };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?t=' + Math.random());
async function essaie(nom, f) { try { await f(); } catch (e) { dit(false, nom + ' s’exécute', String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } }

// ── LE FAUX eBAY ET LA FAUSSE BASE ──────────────────────────────────────────
const PROPRIO = '11111111-1111-1111-1111-111111111111';
const ITEM = '110000000123', NEUF = '110000000999';
const T0 = Date.parse('2026-11-01T10:00:00.000Z');
let ROWS = {}, APPELS = [], EB = {};
const remettre = (site = 'FR') => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_banc', type: 'particulier', typeLuLe: Date.now(), site, ajouteLe: Date.now() - 300 * 86400000, vuLe: Date.now() }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: Date.now() - 10 * 86400000, refresh_expires_days: 548 },
    main: {},
  };
  APPELS = [];
  EB = { prix: '80.0', accepte: null, reglagesKo: false, offresForme: 'documentee' };
};
// Les planchers publiés par l'app (src/ebay/automatismes.js `planchersAPublier`) : { v, at, parNum: { N°: [miniC, achatC] } }.
const publication = (parNum, ageH = 1) => ({ v: 1, at: Date.now() - ageH * 3600000, parNum, presents: null, presentsAt: null, regle: null });
// SON prix mini posé à côté du N° (src/prixMiniPose.js) : la ligne `vrm_reglages_auto`, clé `vrm_prix_mini`.
const lignePrixMini = (parNum) => ({ rev: 3, cles: { vrm_prix_mini: { v: 1, parNum, parItem: {} } } });
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
// Une projection PostgREST : « alias:data->a->b->>c » (`->>` rend du texte, un objet en JSON).
function projette(data, sel) {
  const o = {};
  for (const p of sel.split(',')) {
    const m = /^(?:([^:]+):)?data((?:->>?[\w"]+)+)$/.exec(p.trim());
    if (!m) continue;
    const segs = m[2].match(/->>?[\w"]+/g);
    let v = data, texte = false;
    for (const s of segs) { texte = s.startsWith('->>'); const k = s.replace(/^->>?/, '').replace(/"/g, ''); v = v == null ? null : v[k]; }
    const alias = m[1] || segs[segs.length - 1].replace(/^->>?/, '');
    o[alias] = v == null ? null : (texte ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return o;
}
// GetItem d'une annonce TERMINÉE sans vente (forme de la Trading API : SellingStatus, ListingDetails, SKU, ShippingDetails).
const getItemXml = (id, prix, statut = 'Completed') => `<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>2026-12-24T10:00:00.000Z</Timestamp><Ack>Success</Ack><Version>1149</Version><Item>`
  + `<BuyItNowPrice currencyID="EUR">0.0</BuyItNowPrice><Country>FR</Country><Currency>EUR</Currency><Description>Une veste inventée.</Description><ItemID>${id}</ItemID>`
  + `<ListingDetails><StartTime>2026-11-01T10:00:00.000Z</StartTime><EndTime>2026-12-01T10:00:00.000Z</EndTime>${EB.accepte != null ? `<BestOfferAutoAcceptPrice currencyID="EUR">${EB.accepte}</BestOfferAutoAcceptPrice>` : ''}</ListingDetails>`
  + `<ListingType>FixedPriceItem</ListingType><Quantity>1</Quantity>`
  + `<SellingStatus><BidCount>0</BidCount><CurrentPrice currencyID="EUR">${prix}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>${statut}</ListingStatus></SellingStatus>`
  + `<ShippingDetails><ShippingType>Flat</ShippingType><ShippingServiceOptions><ShippingService>FR_ColiposteColissimo</ShippingService><ShippingServiceCost currencyID="EUR">6.5</ShippingServiceCost><ShippingServicePriority>1</ShippingServicePriority></ShippingServiceOptions></ShippingDetails>`
  + `<StartPrice currencyID="EUR">${prix}</StartPrice><Title>Veste en jean inventée</Title><SKU>VRM-12</SKU></Item></GetItemResponse>`;
const fraisXml = '<Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">0.0</Fee></Fee><Fee><Name>ListingFee</Name><Fee currencyID="EUR">0.0</Fee></Fee></Fees>';
// GetBestOffers sans ItemID : ItemBestOffersArray › ItemBestOffers › BestOfferArray › BestOffer (la documentation d'eBay).
const offresXml = () => {
  const bo = (id, prix, qui) => `<BestOffer><BestOfferID>${id}</BestOfferID><ExpirationTime>2026-12-26T10:00:00.000Z</ExpirationTime><Buyer><FeedbackScore>37</FeedbackScore><UserID>${qui}</UserID></Buyer><Price currencyID="EUR">${prix}</Price><Status>Active</Status><Quantity>1</Quantity><BuyerMessage>Bonjour</BuyerMessage><BestOfferCodeType>BuyerBestOffer</BestOfferCodeType></BestOffer>`;
  const conteneur = EB.offresForme === 'ancienne' ? 'BestOffers' : 'BestOfferArray';
  return `<GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemBestOffersArray><ItemBestOffers><Role>Seller</Role><${conteneur}>${bo('5000000001', '60.0', 'acheteur_un')}${bo('5000000002', '65.0', 'acheteur_deux')}</${conteneur}>`
    + `<Item><BuyItNowPrice currencyID="EUR">80.0</BuyItNowPrice><ItemID>${ITEM}</ItemID><Title>Veste en jean inventée</Title><SellingStatus><CurrentPrice currencyID="EUR">80.0</CurrentPrice></SellingStatus></Item></ItemBestOffers></ItemBestOffersArray>`
    + `<PageNumber>1</PageNumber><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages><TotalNumberOfEntries>2</TotalNumberOfEntries></PaginationResult></GetBestOffersResponse>`;
};
function installerFaux() {
  process.env.VRM_OWNER_UID = PROPRIO; process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
  process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
  global.fetch = async (url, opts = {}) => {
    const u = String(url), h = opts.headers || {};
    if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
    if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false, acces: true, lecture: true });
    if (u.includes('/rest/v1/rpc/')) return json(true);
    if (u.includes('/rest/v1/app_data')) {
      const d = decodeURIComponent(u);
      const id = (/id=eq\.([^&]*)/.exec(d) || [])[1];
      APPELS.push({ hote: 'base', id, url: d, methode: opts.method || 'GET' });
      if (opts.method && opts.method !== 'GET') return opts.method === 'PATCH' ? json([{ id }]) : json([], 201);
      if (/select=owner&limit=1/.test(d)) return json([{ owner: PROPRIO }]);
      if (id === 'vrm_reglages_auto' && EB.reglagesKo) return json({ message: 'panne' }, 500);
      if (!id || !(id in ROWS) || ROWS[id] == null) return json([]);
      const sel = (/[?&]select=([^&]*)/.exec(d) || [])[1] || 'data';
      if (/^rev:/.test(sel)) return json([{ rev: null }]);
      if (sel === 'data') return json([{ data: ROWS[id] }]);
      return json([projette(ROWS[id], sel)]);
    }
    if (u.includes('/ws/api.dll')) {
      const nom = h['X-EBAY-API-CALL-NAME'] || '', corps = String(opts.body || '');
      APPELS.push({ hote: 'trading', nom, corps, site: h['X-EBAY-API-SITEID'] });
      if (nom === 'GetItem') {
        const id = (/<ItemID>(\d+)<\/ItemID>/.exec(corps) || [])[1];
        if (id === NEUF) { const r = APPELS.filter((a) => a.nom === 'RelistFixedPriceItem').pop(); const p = r && (/<StartPrice[^>]*>([\d.]+)<\/StartPrice>/.exec(r.corps) || [])[1]; return xml(getItemXml(NEUF, p || EB.prix, 'Active')); }
        return xml(getItemXml(ITEM, EB.prix));
      }
      if (nom === 'VerifyRelistFixedPriceItem') return xml(`<VerifyRelistFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>0</ItemID>${fraisXml}</VerifyRelistFixedPriceItemResponse>`);
      if (nom === 'RelistFixedPriceItem') return xml(`<RelistFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>${NEUF}</ItemID>${fraisXml}<StartTime>2026-12-24T10:00:00.000Z</StartTime><EndTime>2027-01-24T10:00:00.000Z</EndTime></RelistFixedPriceItemResponse>`);
      if (nom === 'GetBestOffers') return xml(offresXml());
      if (nom === 'VerifyAddFixedPriceItem') return xml(`<VerifyAddFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${fraisXml}</VerifyAddFixedPriceItemResponse>`);
      return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
    }
    if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
      const U = new URL(u);
      APPELS.push({ hote: U.host, chemin: U.pathname, methode: opts.method || 'GET', langue: h['Accept-Language'] || '', marche: h['X-EBAY-C-MARKETPLACE-ID'] || '' });
      if (U.pathname.endsWith('/get_default_category_tree_id')) return json({ categoryTreeId: '77', categoryTreeVersion: '1' });
      if (U.pathname.endsWith('/get_item_aspects_for_category')) return json({ aspects: [] });
      if (U.pathname.includes('/get_item_condition_policies')) return json({ itemConditionPolicies: [{ categoryId: '15709', itemConditions: [{ conditionId: '3000', conditionDescription: 'Gebraucht' }] }] });
      if (U.pathname.endsWith('/program/get_opted_in_programs')) return json({ programs: [] });
      if (/_policy$/.test(U.pathname)) return json({ total: 0 });
      if (U.pathname.endsWith('/location')) return json({ locations: [] });
      return json({}, 404);
    }
    return json({}, 404);
  };
}
const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };

// ── R. LA ROUTE, EXÉCUTÉE ───────────────────────────────────────────────────
async function sectionR() {
  installerFaux();
  const mod = await imp('api/ebay.js');
  const appel = async (body) => { const res = faireRes(); await mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res); return res; };
  const base = { itemId: ITEM, numero: '12', prixVu: '80' };
  const relist = () => APPELS.filter((a) => a.nom === 'RelistFixedPriceItem');
  const verif = () => APPELS.filter((a) => a.nom === 'VerifyRelistFixedPriceItem');
  const g = (r) => (r.corps && r.corps.garde) || {};

  // R1 : SON prix mini (65 €) posé À CÔTÉ DU N° 12, aucune publication des planchers ⇒ 60 € demande SA confirmation.
  remettre(); ROWS.vrm_reglages_auto = lignePrixMini({ 12: { min: 65, at: Date.now() - 3600000 } });
  const r1 = await appel({ action: 'relanceverif', ...base, nouveauPrix: '60' });
  dit(r1.code === 409 && r1.corps.reason === 'garde-prix' && g(r1).aConfirmer === true && g(r1).raisons.includes('plancher') && g(r1).plancherC === 6500 && g(r1).prixC === 6000 && !verif().length,
    'R1 (44) 60 € sous SON prix mini (65 €, posé à côté du N°, relu AU SERVEUR) : la vérification demande SA confirmation, rien n’est vérifié chez eBay', `HTTP ${r1.code} ${JSON.stringify(r1.corps).slice(0, 220)} · verif ${verif().length}`);
  dit(APPELS.some((a) => a.hote === 'base' && a.id === 'vrm_reglages_auto' && /select=pm:data->cles->vrm_prix_mini/.test(a.url)) && !APPELS.some((a) => a.hote === 'base' && a.id === 'vrm_reglages_auto' && /select=data(?:&|$)/.test(a.url)),
    'R1b le prix mini se relit par une PROJECTION (jamais `select=data` sur la ligne)');
  // R2 : la remise en vente sans SA confirmation ⇒ refusée, rien ne part.
  const r2 = await appel({ action: 'relancer', ...base, nouveauPrix: '60', confirme: true });
  dit(r2.code === 409 && r2.corps.reason === 'garde-prix' && !relist().length, 'R2 (44) « relancer » à 60 € sans SA confirmation : refusé, aucun RelistFixedPriceItem', `HTTP ${r2.code} · relist ${relist().length}`);
  // R3 : confirmation au centime près ⇒ part, SEUL `<StartPrice>` ajouté ; relue après.
  const r3 = await appel({ action: 'relancer', ...base, nouveauPrix: '60', gardeConfirmeC: 6000, confirme: true });
  const c3 = (relist()[0] || {}).corps || '';
  dit(r3.code === 200 && r3.corps.ok === true && /<Item><ItemID>110000000123<\/ItemID><StartPrice currencyID="EUR">60\.00<\/StartPrice><\/Item>/.test(c3) && r3.corps.prix === 60 && r3.corps.prixAvant === 80 && r3.corps.verifie === true,
    'R3 (44) confirmé à 6 000 c : remis en vente à 60 €, seul <StartPrice> part (aucun autre champ), relu chez eBay', `HTTP ${r3.code} ${c3} ${JSON.stringify(r3.corps).slice(0, 160)}`);
  dit(!/FreeShipping|ShippingDetails|ShippingServiceCost/.test(c3), 'R3b (§2.8) la livraison n’est jamais touchée (aucun port à 0, aucune livraison gratuite)');
  // R4 : une confirmation d'un AUTRE montant ne vaut rien.
  remettre(); ROWS.vrm_reglages_auto = lignePrixMini({ 12: { min: 65, at: Date.now() } });
  const r4 = await appel({ action: 'relancer', ...base, nouveauPrix: '60', gardeConfirmeC: 5999, confirme: true });
  dit(r4.code === 409 && !relist().length, 'R4 (44) une confirmation à 59,99 € ne fait pas partir 60 €', `HTTP ${r4.code}`);
  // R5 : la publication des planchers (70 €) et le prix mini à côté du N° (65 €) : le PLUS HAUT.
  remettre(); ROWS.main = { vrm_planchers_ebay: publication({ 12: [7000, null] }) }; ROWS.vrm_reglages_auto = lignePrixMini({ 12: { min: 65, at: Date.now() } });
  const r5 = await appel({ action: 'relanceverif', ...base, nouveauPrix: '68' });
  dit(r5.code === 409 && g(r5).plancherC === 7000, 'R5 (44) deux planchers connus (70 € publié, 65 € à côté du N°) : le plus haut fait foi', `HTTP ${r5.code} plancher ${g(r5).plancherC}`);
  // R6 : rien de publié, rien à côté du N° ⇒ « pas su » : confirmation explicite (jamais pris pour « aucun plancher »).
  remettre();
  const r6 = await appel({ action: 'relanceverif', ...base, nouveauPrix: '75' });
  dit(r6.code === 409 && g(r6).aConfirmer === true && g(r6).raisons.includes('plancher-pas-lu') && !verif().length, 'R6 (44) prix mini inconnu : « pas su » ne vaut pas « aucun plancher », SA confirmation est demandée', `HTTP ${r6.code} ${JSON.stringify(g(r6).raisons)}`);
  const r6b = await appel({ action: 'relanceverif', ...base, nouveauPrix: '75', gardeConfirmeC: 7500 });
  dit(r6b.code === 200 && r6b.corps.prix === 75 && /<StartPrice currencyID="EUR">75\.00<\/StartPrice>/.test((verif()[0] || {}).corps || ''), 'R6b confirmé : la vérification à blanc part avec le nouveau prix (frais du nouveau prix)', `HTTP ${r6b.code}`);
  // R7 : publication fraîche, aucun prix mini pour ce N° ⇒ aucun plancher : 75 € part sans confirmation.
  remettre(); ROWS.main = { vrm_planchers_ebay: publication({ 99: [5000, null] }) }; ROWS.vrm_reglages_auto = lignePrixMini({});
  const r7 = await appel({ action: 'relanceverif', ...base, nouveauPrix: '75' });
  dit(r7.code === 200 && r7.corps.ok === true && r7.corps.prix === 75, 'R7 (44) planchers lus, aucun pour ce N° : 75 € passe sans confirmation (rien à franchir)', `HTTP ${r7.code} ${JSON.stringify(r7.corps).slice(0, 160)}`);
  // R8 : au niveau du seuil d'acceptation automatique d'eBay ⇒ refusé, même confirmé.
  remettre(); EB.accepte = '70.0'; ROWS.main = { vrm_planchers_ebay: publication({}) };
  const r8 = await appel({ action: 'relancer', ...base, nouveauPrix: '70', gardeConfirmeC: 7000, confirme: true });
  dit(r8.code === 409 && r8.corps.reason === 'seuil-offre' && !relist().length, 'R8 (44) 70 € = le seuil où eBay accepte seul les offres : refusé, même confirmé', `HTTP ${r8.code} ${r8.corps && r8.corps.reason}`);
  // R9 : la ligne du prix mini ne se lit pas ⇒ rien ne part (une lecture ratée n'écrit rien).
  remettre(); EB.reglagesKo = true; ROWS.main = { vrm_planchers_ebay: publication({}) };
  const r9 = await appel({ action: 'relancer', ...base, nouveauPrix: '60', gardeConfirmeC: 6000, confirme: true });
  dit(r9.code === 503 && r9.corps.reason === 'plancher-pas-su' && !relist().length, 'R9 (44) le prix mini n’a pas pu être relu : 503, rien n’est envoyé à eBay', `HTTP ${r9.code} ${r9.corps && r9.corps.reason}`);
  // R10 : le même prix ⇒ la remise en vente d'avant, l'identifiant SEUL.
  remettre();
  const r10 = await appel({ action: 'relancer', ...base, nouveauPrix: '80,00', confirme: true });
  const r10b = await appel({ action: 'relancer', ...base, confirme: true });
  const c10 = relist().map((a) => a.corps);
  dit(r10.code === 200 && r10b.code === 200 && c10.length === 2 && c10.every((c) => c.includes(`<Item><ItemID>${ITEM}</ItemID></Item>`) && !/StartPrice/.test(c)), 'R10 le même prix, ou aucun : l’identifiant seul (rien de changé chez eBay)', c10.join(' | '));
  // R11 : sans `confirme`, rien (même avec un prix).
  remettre();
  const r11 = await appel({ action: 'relancer', ...base, nouveauPrix: '90' });
  dit(r11.code === 400 && r11.corps.reason === 'confirmation' && !APPELS.some((a) => a.hote === 'trading'), 'R11 « relancer » sans confirmation : 400, eBay n’est pas même appelé');

  // O1 : les offres reçues, sur la forme DOCUMENTÉE (BestOfferArray).
  remettre();
  const o1 = await appel({ action: 'offresrecues', page: 1 });
  const L = (o1.corps && o1.corps.offres) || [];
  dit(o1.code === 200 && L.length === 2 && L[0].id === '5000000001' && L[0].price === '60.0' && L[0].buyer === 'acheteur_un' && L[0].prixAnnonce === '80.0' && L[1].itemId === ITEM,
    'O1 GetBestOffers à la forme documentée (ItemBestOffers › BestOfferArray) : les 2 offres sont lues (prix, acheteur, prix de l’annonce)', JSON.stringify(o1.corps).slice(0, 200));
  remettre(); EB.offresForme = 'ancienne';
  const o2 = await appel({ action: 'offresrecues', page: 1 });
  dit(o2.code === 200 && (o2.corps.offres || []).length === 2, 'O2 l’ancienne forme (`BestOffers`) est encore lue (rien de ce qui marchait ne casse)', JSON.stringify(o2.corps).slice(0, 120));

  // E1 : un compte de eBay.be / .nl / .at / .ie parle à SON site.
  const sites = { BE: ['23', 'BE'], NL: ['146', 'NL'], AT: ['16', 'AT'], IE: ['205', 'IE'] };
  const vus = [];
  for (const [s, [id, pays]] of Object.entries(sites)) {
    remettre(s);
    await appel({ action: 'relanceverif', ...base });
    const tr = APPELS.filter((a) => a.hote === 'trading');
    remettre(s);
    await appel({ action: 'pubverify', item: { title: 'Veste en jean inventée', categoryId: '15709', price: '80', quantity: '1', conditionId: '3000', photos: ['https://i.ebayimg.com/x1.jpg'], aspects: {}, ebayGere: true } });
    const v = APPELS.filter((a) => a.nom === 'VerifyAddFixedPriceItem')[0] || {};
    vus.push(`${s}:${tr.map((a) => a.site).join('/')}:${(/<Country>(\w+)<\/Country>/.exec(v.corps || '') || [])[1]}:${(/<Currency>(\w+)<\/Currency>/.exec(v.corps || '') || [])[1]}:${v.site}`);
    dit(tr.length > 0 && tr.every((a) => a.site === id) && v.site === id && new RegExp(`<Country>${pays}</Country>`).test(v.corps || '') && /<Currency>EUR<\/Currency>/.test(v.corps || ''),
      `E1 (35) un compte ${s} : SiteID ${id}, pays ${pays}, euros (jamais eBay.fr à sa place)`, vus[vus.length - 1]);
  }
}

// ── O. LA FORME DE GetBestOffers, RÈGLES PURES ─────────────────────────────
async function sectionO() {
  const G = await imp('api/_lib/ebay-gestion.js');
  const racine = `<GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><BestOfferArray><BestOffer><BestOfferID>7000000001</BestOfferID><Buyer><FeedbackScore>3</FeedbackScore><UserID>acheteur_trois</UserID></Buyer><Price currencyID="EUR">55.0</Price><Status>Active</Status><Quantity>1</Quantity></BestOffer></BestOfferArray><Item><ItemID>${ITEM}</ItemID><BuyItNowPrice currencyID="EUR">80.0</BuyItNowPrice><Title>Veste</Title></Item></GetBestOffersResponse>`;
  const o = G.offresEbay(G.lireXmlEbay(racine, 'GetBestOffers'));
  dit(o.length === 1 && o[0].id === '7000000001' && o[0].itemId === ITEM && o[0].prixAnnonce === '80.0' && o[0].buyerScore === 3, 'O3 avec un ItemID, eBay rend `BestOfferArray` et `Item` À LA RACINE : lus', JSON.stringify(o));
  const double = `<GetBestOffersResponse><Ack>Success</Ack><ItemBestOffersArray><ItemBestOffers><BestOfferArray><BestOffer><BestOfferID>1</BestOfferID><Price currencyID="EUR">5.0</Price><Status>Active</Status></BestOffer></BestOfferArray><BestOffers><BestOffer><BestOfferID>1</BestOfferID><Price currencyID="EUR">5.0</Price><Status>Active</Status></BestOffer></BestOffers><Item><ItemID>9</ItemID></Item></ItemBestOffers></ItemBestOffersArray></GetBestOffersResponse>`;
  dit(G.offresEbay(G.lireXmlEbay(double, 'GetBestOffers')).length === 1, 'O4 une offre vue sous les deux noms n’est comptée qu’une fois');
  const S = await imp('api/_lib/ebay-stats.js');
  const st = S.lireOffres(G.lireXmlEbay(`<GetBestOffersResponse><Ack>Success</Ack><ItemBestOffersArray><ItemBestOffers><BestOfferArray><BestOffer><BestOfferID>1</BestOfferID><Price currencyID="EUR">60.0</Price><Status>Accepted</Status></BestOffer><BestOffer><BestOfferID>2</BestOfferID><Price currencyID="EUR">50.0</Price><Status>Declined</Status></BestOffer></BestOfferArray><Item><ItemID>9</ItemID><BuyItNowPrice currencyID="EUR">80.0</BuyItNowPrice></Item></ItemBestOffers></ItemBestOffersArray></GetBestOffersResponse>`, 'GetBestOffers'));
  dit(st && st.n === 2 && st.parEtat.Accepted === 1 && st.parEtat.Declined === 1 && st.remises[0] === 0.25, 'O5 les statistiques d’offres comptent la forme documentée (2 offres, remise 25 %)', JSON.stringify(st));
}

// ── M. LA TABLE DES MARCHÉS (35) ────────────────────────────────────────────
async function sectionM() {
  const T = await imp('api/_lib/ebay-marches-table.js');
  const att = { BE: ['23', 'EBAY_BE', 'fr-BE'], NL: ['146', 'EBAY_NL', 'nl-NL'], AT: ['16', 'EBAY_AT', 'de-AT'], IE: ['205', 'EBAY_IE', 'en-IE'] };
  const faux = Object.entries(att).filter(([s, [id, mk, l]]) => { const m = T.MARCHES[s]; return !m || m.siteId !== id || m.marketplace !== mk || m.devise !== 'EUR' || m.langue !== l || m.pays !== s || !/ebay\.(be|nl|at|ie)$/.test(m.domaine); }).map(([s]) => s);
  dit(!faux.length, 'M1 (35) eBay.be, .nl, .at, .ie dans la table : SiteID, place de marché, euros, langue, pays, domaine', faux.join(','));
  dit(T.siteDeEbay('Belgium_French') === 'BE' && T.siteDeEbay('Netherlands') === 'NL' && T.siteDeEbay('Austria') === 'AT' && T.siteDeEbay('Ireland') === 'IE' && T.siteDeEbay('Belgium_Dutch') === '',
    'M2 (35) `User.Site` lu chez eBay ⇒ le bon site ; « Belgium_Dutch » n’est pas deviné (jamais publié dans une autre langue)');
  const J = await imp('src/ebay/justesse.js');
  dit(J.fuseauDuSite('BE') === 'Europe/Brussels' && J.fuseauDuSite('EBAY_NL') === 'Europe/Amsterdam' && J.fuseauDuSite('AT') === 'Europe/Vienna' && J.fuseauDuSite('IE') === 'Europe/Dublin', 'M3 (35) le fuseau de chaque site');
  const E = await imp('src/ebay/europe.js');
  dit(['BE', 'NL', 'AT', 'IE'].every((s) => E.siteEurope(s) && E.siteEurope(s).devise === 'EUR') && !E.siteEurope('US'), 'M4 (35) « Vendre en Europe » les propose (zone euro), jamais eBay.com');
  const P = await imp('src/ebay/europePrix.js');
  const px = P.prixSurSite({ site: 'AT', prixSourceC: 8000, regle: { mode: 'pourcent', valeur: 10 } });
  dit(px && px.ok && px.prixC === 8800, 'M5 (35) SA règle de prix en euros s’y applique (+10 % sur eBay.at)', JSON.stringify(px));
  const A = E.preremplirAspects({ Marque: 'Levi’s', Couleur: 'Bleu' }, [{ nom: 'Marke', requis: true }, { nom: 'Farbe', requis: false }], 'FR', 'AT');
  dit(A && A[0].valeur === 'Levi’s' && A[1].valeur === 'Bleu', 'M6 (35) eBay.at nomme ses caractéristiques comme eBay.de : préremplies', JSON.stringify(A));
  const F = await imp('src/ebay/prixMemeNet.js');
  const R = await imp('src/ebay/publierIa/recevras.js');
  const r = R.ceQueTuRecevras({ prix: 80, modele: F.modeleFraisEbay({ commandes: null, marketplace: 'EBAY_BE', statut: 'particulier', categorieId: '15709' }) });
  dit(r && r.etat !== 'ok', 'M7 (35) frais d’eBay.be inconnus de VRM : « pas su » (jamais la grille d’un autre pays)', JSON.stringify(r));
  const Q = await imp('src/ebay/faqAnnonce.js');
  dit(Q.langueDuMarche('EBAY_AT') === 'de' && Q.langueDuMarche('EBAY_BE') === 'fr' && Q.langueDuMarche('EBAY_IE') === 'en', 'M8 (35) la langue du bloc de questions suit le site');
}

// ── C. LE CÂBLAGE DE L'APP ──────────────────────────────────────────────────
async function sectionC() {
  const A = await imp('src/ebay/accompagnement.js');
  dit(typeof A.miniLu === 'function' && A.miniLu({ mini: '' }).etat === 'vide' && A.miniLu({ mini: '45', prix: '60' }).min === 45 && A.miniLu({ mini: '1.250', prix: '60' }).etat === 'illisible' && A.miniLu({ mini: '70', prix: '60' }).etat === 'au-dessus',
    'C1 (28) le prix mini tapé : vide, lu, illisible, au-dessus du prix');
  dit(A.manqueEtape({ prix: '60', mini: '70' }, 'prix').length === 1 && A.manqueEtape({ prix: '60', mini: '' }, 'prix').length === 0, 'C2 (28) un prix mini au-dessus du prix bloque l’étape ; vide, rien n’est exigé');
  const acc = lire('src/ebay/Accompagnement.jsx');
  dit(/data-eba-champ="mini"/.test(acc) && /await poserPrixMini\(\{ num: n\.numero, min: m\.min/.test(acc) && acc.indexOf('await poserPrixMini(') < acc.indexOf("action: 'publish', item: it"), 'C3 (28) « Premier article » pose SON prix mini sur le N° obtenu, AVANT la publication');
  dit(/devise === 'EUR' && typeof poserPrixMini === 'function'/.test(acc), 'C4 (28) un compte en livres ou en dollars ne propose pas de prix mini (la ligne est en euros)');
  const app = lire('src/App.jsx');
  dit(/poserPrixMini: async \(\{ num, min, prix, ficheId \}\)=>/.test(app) && /poserPrixMiniLigne\(\{ num: String\(num\)/.test(app), 'C5 (28) l’app range le prix mini dans la ligne `vrm_prix_mini` (par N°) et la fiche créée');
  const eb = lire('src/ecrans/Ebay.jsx');
  dit(/action: 'relanceverif', \.\.\.base, \.\.\.plus/.test(eb) && /gardeConfirmeC: g\.prixC/.test(eb) && /action: 'relancer', \.\.\.base, \.\.\.plus, confirme: true/.test(eb), 'C6 (44) l’écran des invendues envoie SON prix et SA confirmation au serveur, qui juge');
  dit(!/prixMini|plancherEbay|vrm_prix_mini/.test(eb.slice(eb.indexOf('const remettre = async (l, n)'), eb.indexOf('// undefined en cours · null registre illisible'))), 'C7 (44) aucune garde du plancher jugée dans le navigateur à la place du serveur');
}

// ── T. LES TEXTES ───────────────────────────────────────────────────────────
async function sectionT() {
  const L = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) L[l] = (await imp(`src/i18n/langues/${l}.js`)).default;
  const cles = Object.keys((await imp('src/i18n/langues/fr/ebayFinitions3.js')).default);
  const manque = []; for (const l of ['fr', 'en', 'es', 'it', 'de']) for (const k of cles) if (!L[l][k]) manque.push(l + ':' + k);
  dit(cles.length >= 25 && !manque.length, 'T1 chaque texte du lot existe dans les cinq langues (chargé par la langue)', manque.slice(0, 6).join(','));
  dit(!cles.some((k) => /paire|pointure/i.test(String(L.fr[k]))), 'T2 aucun « paire » ni « pointure »');
  const eb = lire('src/ecrans/Ebay.jsx'); const corps = eb.slice(eb.indexOf('const remettre = async (l, n)'), eb.indexOf('// undefined en cours · null registre illisible'));
  dit(corps.length > 0 && !/['"`](Remettre en vente|Annuler|Remise en vente)/.test(corps), 'T3 la remise en vente parle par tr() (plus de français en dur)');
  const nv = lire('src/nouveautes.js'), nl = lire('src/nouveautesLangues.js');
  dit(/id: 'ebay-prix-mini-europe'/.test(nv) && /'ebay-prix-mini-europe': \{/.test(nl), 'T4 « Quoi de neuf » : la ligne du lot, traduite');
}

// ── MUTATIONS ───────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-f3-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\/|\/captures\/|\/bancs\//.test(s) });
  for (const f of ['package.json']) if (fs.existsSync(path.join(RACINE, f))) fs.copyFileSync(path.join(RACINE, f), path.join(d, f));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const remplace = (d, rel, a, b) => { const f = path.join(d, rel); const s = fs.readFileSync(f, 'utf8'); if (!s.includes(a)) throw new Error('mutation sans prise : ' + rel); fs.writeFileSync(f, s.split(a).join(b)); };
const MUTATIONS = {
  'garde-ignoree': (d) => remplace(d, 'api/_lib/ebay-relance.js', '  if (!garde.ok) return refus(409, \'garde-prix\'', '  if (false) return refus(409, \'garde-prix\''),
  'ligne-pas-relue': (d) => remplace(d, 'api/ebay.js', '  const deLigne = minC ?', '  const deLigne = false ?'),
  'pas-su-vaut-aucun': (d) => remplace(d, 'api/ebay.js', '  return { plancher: pd ? undefined : null };', '  return { plancher: null };'),
  'plus-bas-gagne': (d) => remplace(d, 'api/ebay.js', '(x.c > a.c ? x : a)', '(x.c < a.c ? x : a)'),
  'prix-pas-envoye': (d) => remplace(d, 'api/ebay.js', '      prixC = jp.prixC; garde = jp.garde;', '      garde = jp.garde;'),
  'seuil-offre-oublie': (d) => remplace(d, 'api/_lib/ebay-relance.js', '  if (Number.isInteger(accepteC) && accepteC > 0 && nouveauC <= accepteC)', '  if (false)'),
  'confirme-tout': (d) => remplace(d, 'api/_lib/ebay-relance.js', 'Number.isInteger(confirmeC) && confirmeC === nouveauC', 'Number.isInteger(confirmeC)'),
  'lecture-ratee-passe': (d) => remplace(d, 'api/ebay.js', "  if (!lv || lv.planchers === undefined || pm === undefined) return { pasLu: true };", "  if (!lv || lv.planchers === undefined) return { pasLu: true };"),
  'forme-ancienne-seule': (d) => remplace(d, 'api/_lib/ebay-offres-forme.js', '...liste(g.BestOfferArray && g.BestOfferArray.BestOffer), ', ''),
  'autriche-oubliee': (d) => remplace(d, 'api/_lib/ebay-marches-table.js', "  AT: Object.freeze({ site: 'AT', siteId: '16',", "  AX: Object.freeze({ site: 'AT', siteId: '16',"),
  'mini-jamais-pose': (d) => remplace(d, 'src/ebay/Accompagnement.jsx', 'ok = (await poserPrixMini({', 'ok = (await Promise.resolve({'),
};

(async () => {
  for (const [nom, f] of [['R', sectionR], ['O', sectionO], ['M', sectionM], ['C', sectionC], ['T', sectionT]]) await essaie('section ' + nom, f);
  if (!process.env.RACINE && !process.argv.includes('--sans-mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      const d = copieArbre();
      try {
        MUTATIONS[nom](d);
        let rouge = false, sortie = '';
        try { sortie = execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-finitions3.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 240000 }); }
        catch (e) { rouge = true; sortie = String(e.stdout || ''); }
        const kos = (sortie.match(/^KO /gm) || []).length;
        dit(rouge && kos > 0, `M mutation « ${nom} » ⇒ ROUGE`, `${kos} contrôle(s) rouge(s)`);
      } catch (e) { dit(false, `M mutation « ${nom} »`, String(e.message)); }
      finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-finitions3 : ${n - ko}/${n} verts`);
  process.exit(ko ? 1 : 0);
})();
