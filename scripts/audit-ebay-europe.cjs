// ════════════════════════════════════════════════════════════════════════════
//  « VENDRE EN EUROPE », « AUTHENTICITÉ GARANTIE », « SOLDES eBAY » (9 déc. 2026, lot ebay-europe) — devant un FAUX eBay
//        node scripts/audit-ebay-europe.cjs [--mutation=nom]
//
//  La VRAIE route `api/ebay.js` (europeprep · europeverif · europepublier · soldesapercu · poserremise · authenticite), la
//  VRAIE relecture des commandes (api/_lib/ebay-relecture.js ⇒ `retirerFreresEurope`) et le VRAI retrait serveur
//  (`jugerRetraitServeur`), avec les VRAIES lectures et écritures (api/_lib/ebay.js), devant un faux eBay (Trading XML,
//  Account / Taxonomy / Marketing / Browse / Fulfillment en JSON) et une fausse base qui filtre par vendeur.
//  Données INVENTÉES (dépôt public), à la forme d'eBay. Ce qui doit rester vrai :
//   · rien ne part sans SON toucher (`confirme:true`) : zéro appel à eBay avant ;
//   · (23 déc.) eBay.co.uk en LIVRES au prix SAISI par lui, jamais converti ; eBay.com refusé ; SA règle de prix par pays
//     (euros) recalculée par le serveur ; SA politique d'expédition choisie (jamais une qui offre le port) ;
//   · jamais d'étiquette ni de port offert : aucun <ShippingDetails>, aucune politique « livraison gratuite » ;
//   · une copie par site, le même SKU, le même prix relu ; une vente PROUVÉE sur un site termine les autres ;
//   · une remise ne passe JAMAIS sous le plancher (prix mini, sinon achat + 10 %) ; sans plancher ⇒ exclue et dite ;
//   · l'authenticité n'est « garantie » que si eBay le dit ; le parcours d'une commande vient de ses statuts lus.
//  Mutations : `plancher` · `euro` · `port` · `toucher` · `freres` · `prix` · `conversion` · `regle` · `politique`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eeur-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  let nm = RACINE; while (!fs.existsSync(path.join(nm, 'node_modules', 'fast-xml-parser')) && path.dirname(nm) !== nm) nm = path.dirname(nm);
  fs.symlinkSync(path.join(nm, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'plancher') { remplace('src/ebay/soldes.js', 'if (apresC < plancher.c) return', 'if (false) return'); remplace('src/ebay/soldes.js', "if (g.raisons.includes('plancher') || g.raisons.includes('zero'))", 'if (false)'); remplace('src/ebay/soldes.js', "if (!g.ok) return { ok: false, raison: 'a-confirmer'", "if (!g.ok && !g.raisons.includes('plancher')) return { ok: false, raison: 'a-confirmer'"); }
  if (MUT === 'euro') { remplace('src/ebay/europe.js', "return SITES_EUROPE.includes(s) && m && m.devise === DEVISES_EUROPE[s] ? m : null;", 'return m || null;'); }
  if (MUT === 'port') remplace('src/ebay/europe.js', "if (s.freeShipping === true) return { ok: false, raison: 'port-offert' };", '');
  if (MUT === 'toucher') remplace('api/_lib/ebay-europe.js', "if (b.confirme !== true) return refus(400, 'confirmation'", "if (false) return refus(400, 'confirmation'");
  if (MUT === 'freres') remplace('src/ebay/europe.js', "if (!obj(o) || !PAYEE.has(String(o.orderPaymentStatus || ''))) return false;", 'if (!obj(o)) return false; return true;');
  if (MUT === 'prix') remplace('api/_lib/ebay-europe.js', 'if (px.prixC !== dm.prixVuC)', 'if (false)');
  if (MUT === 'conversion') remplace('src/ebay/europePrix.js', "if (v == null || v <= 0) return { ok: false, raison: 'a-saisir', devise: 'GBP' };", "if (v == null || v <= 0) return { ok: true, prixC: Math.round(prixSourceC * 0.85), devise: 'GBP' };");
  if (MUT === 'regle') remplace('src/ebay/europePrix.js', "if (r.mode === 'pourcent') c = Math.round(prixSourceC * (100 + r.valeur) / 100);", '');
  if (MUT === 'politique') remplace('src/ebay/europePrix.js', "const p = bonnes.find((b) => b.id === v);", "const p = l.map((x) => ({ id: String(x.fulfillmentPolicyId), nom: '' })).find((b) => b.id === v);");
  RACINE = tmp; process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });   // (23 déc.) disque serré : la copie s'efface
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };

const J = '11111111-1111-1111-1111-111111111111';
const JWT_J = 'eyJh.jeton-de-J.sig';
process.env.VRM_OWNER_UID = J;
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'secret-de-banc'; process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
const T0 = Date.now();

// ── la fausse base ──
let lignes = [];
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
// Les planchers publiés par l'app : 41 prix mini 80 € ; 42 achat 50 € (⇒ 55 €) ; 43 prix mini 50 € ; 99 aucun.
const remettreBase = () => {
  lignes = [{ owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-de-J', saved_at: 1 } },
    { owner: J, id: 'main', data: { vrm_planchers_ebay: { v: 1, at: T0 - 3600000, parNum: { 41: [8000, null], 42: [null, 5000], 43: [5000, null] }, regle: { v: 1, pct: 92 }, presents: null, presentsAt: null } } },   // (23 déc.) SA règle générale publiée
    { owner: J, id: 'ebay_listings', data: { items: [{ itemId: '120000000001' }, { itemId: '120000000002' }, { itemId: '120000000003' }, { itemId: '120000000004' }, { itemId: '120000000005' }] } }];
};

// ── le faux eBay ──
let items = {}, politiques = {}, journal = [], browse = {}, commandes = [], neufs = 700;
const debut = (j) => new Date(T0 - j * 864e5).toISOString();
const remettreEbay = () => {
  items = {
    '120000000001': { sku: 'VRM-41', prix: '120.00', site: 'France', statut: 'Active', debut: debut(10), cat: '15709' },
    '120000000002': { sku: 'VRM-42', prix: '60.00', site: 'France', statut: 'Active', debut: debut(10), cat: '15709' },
    '120000000003': { sku: '', prix: '70.00', site: 'France', statut: 'Active', debut: debut(10), cat: '15709' },
    '120000000004': { sku: 'VRM-99', prix: '90.00', site: 'France', statut: 'Active', debut: debut(10), cat: '15709' },
    '120000000005': { sku: 'VRM-43', prix: '200.00', site: 'France', statut: 'Active', debut: debut(10), cat: '15709' },
  };
  // DE : port payé par l'acheteur ; IT : la seule politique OFFRE le port ; ES : politiques pas activées.
  politiques = {
    EBAY_DE: { status: 200, data: { fulfillmentPolicies: [{ fulfillmentPolicyId: '6100000001', name: 'Versand Käufer', shippingOptions: [{ optionType: 'INTERNATIONAL', costType: 'FLAT_RATE', shippingServices: [{ shippingCost: { value: '14.90', currency: 'EUR' }, freeShipping: false }] }] }] } },
    EBAY_IT: { status: 200, data: { fulfillmentPolicies: [{ fulfillmentPolicyId: '6100000002', name: 'Spedizione gratuita', shippingOptions: [{ optionType: 'INTERNATIONAL', costType: 'FLAT_RATE', shippingServices: [{ freeShipping: true }] }] }] } },
    EBAY_ES: { status: 400, data: { errors: [{ errorId: 20403, message: 'User is not opted in to business policies.' }] } },
    EBAY_GB: { status: 200, data: { fulfillmentPolicies: [{ fulfillmentPolicyId: '6100000004', name: 'Postage buyer', shippingOptions: [{ optionType: 'INTERNATIONAL', costType: 'FLAT_RATE', shippingServices: [{ shippingCost: { value: '12.00', currency: 'GBP' }, freeShipping: false }] }] }] } },
  };
  journal = []; browse = {}; commandes = []; neufs = 700;
};
const XML_OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
const XML_KO = (appel, msg) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification><LongMessage>${msg}</LongMessage></Errors></${appel}Response>`;
const ITEM = (id, a) => `<Item><ItemID>${id}</ItemID><Title>Paire inventée ${id.slice(-2)}</Title>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<Site>${a.site}</Site><Currency>EUR</Currency><StartPrice currencyID="EUR">${a.prix}</StartPrice><Quantity>1</Quantity>`
  + `<PrimaryCategory><CategoryID>${a.cat}</CategoryID><CategoryName>Baskets</CategoryName></PrimaryCategory><ConditionID>3000</ConditionID><Description><![CDATA[<p>Une paire inventée pour le banc.</p><p>Très bon état.</p>]]></Description>`
  + `<PictureDetails><PictureURL>https://i.ebayimg.com/images/g/banc/s-l1600.jpg</PictureURL></PictureDetails><ItemSpecifics><NameValueList><Name>Marque</Name><Value>Marque inventée</Value></NameValueList><NameValueList><Name>Pointure EU</Name><Value>42</Value></NameValueList></ItemSpecifics>`
  + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>${a.statut}</ListingStatus></SellingStatus><ListingDetails><StartTime>${a.debut}</StartTime></ListingDetails></Item>`;
const rep = (corps, status = 200, h = {}) => new Response(corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json', ...h } });
const xmlRep = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
const balise = (s, t) => (new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
const SITE_DE_ID = { 71: 'France', 77: 'Germany', 101: 'Italy', 186: 'Spain', 3: 'UK', 0: 'US' };
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return String(h.Authorization || h.authorization || '') === 'Bearer ' + JWT_J ? rep({ id: J, email: 'j@exemple.test' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('ebay.com')) {
    if (u.includes('/identity/v1/oauth2/token')) return rep({ access_token: 'at-J', expires_in: 7200 });
    const appel = h['X-EBAY-API-CALL-NAME'] || '';
    const corps = String(opts.body || '');
    journal.push({ appel, u, m, corps, siteId: h['X-EBAY-API-SITEID'], mk: h['X-EBAY-C-MARKETPLACE-ID'] });
    if (u.includes('/sell/account/v1/fulfillment_policy')) { const k = decodeURIComponent((/marketplace_id=([^&]*)/.exec(u) || [])[1] || ''); const p = politiques[k] || { status: 200, data: { fulfillmentPolicies: [] } }; return rep(p.data, p.status); }
    if (u.includes('/sell/account/v1/return_policy')) return rep({ returnPolicies: [{ returnPolicyId: '6200000001', name: 'Retour 14 j' }] });
    if (u.includes('/sell/account/v1/payment_policy')) return rep({ paymentPolicies: [{ paymentPolicyId: '6300000001', name: 'Paiement' }] });
    if (u.includes('/commerce/taxonomy/v1/get_default_category_tree_id')) return rep({ categoryTreeId: '77', categoryTreeVersion: '1' });
    if (u.includes('/get_item_aspects_for_category')) return rep({ aspects: [{ localizedAspectName: 'Marke', aspectConstraint: { aspectRequired: true } }, { localizedAspectName: 'EU-Schuhgröße', aspectConstraint: { aspectRequired: true } }, { localizedAspectName: 'Farbe', aspectConstraint: { aspectRequired: false } }] });
    if (u.includes('/sell/marketing/v1/item_price_markdown') && m === 'POST') return rep('', 201, { location: 'https://api.ebay.com/sell/marketing/v1/item_price_markdown/5555000001' });
    if (u.includes('/sell/marketing/v1/promotion')) return rep({ promotions: [] });
    if (u.includes('/buy/browse/v1/item/get_item_by_legacy_id')) { const id = (/legacy_item_id=(\d+)/.exec(u) || [])[1]; const b = browse[id]; return b ? rep(b) : rep({ errors: [{ errorId: 11001 }] }, 404); }
    if (u.includes('/sell/fulfillment/v1/order') && !u.includes('shipping_fulfillment')) return rep({ orders: commandes, total: commandes.length, limit: 200, offset: 0 });
    if (u.includes('ebay.com/sell/') || u.includes('ebay.com/commerce/') || u.includes('ebay.com/buy/')) return rep({});
    const id = balise(corps, 'ItemID');
    if (appel === 'GetUser') return xmlRep(XML_OK('GetUser', '<User><UserID>julien_banc</UserID><Site>France</Site></User>'));
    if (appel === 'GetMyeBaySelling') {
      const act = Object.entries(items).filter(([, a]) => a.statut === 'Active').map(([i, a]) => ITEM(i, a)).join('');
      return xmlRep(XML_OK('GetMyeBaySelling', `<ActiveList><ItemArray>${act}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>`));
    }
    if (appel === 'GetItem') { const a = items[id]; return xmlRep(a ? XML_OK('GetItem', ITEM(id, a)) : XML_KO('GetItem', 'Item not found')); }
    if (appel === 'VerifyAddFixedPriceItem') return xmlRep(XML_OK(appel, '<ItemID>0</ItemID><Fees><Fee><Name>ListingFee</Name><Fee currencyID="EUR">0.35</Fee></Fee></Fees>'));
    if (appel === 'AddFixedPriceItem') { const neuf = '1300000' + (neufs++) + '01'; items[neuf] = { sku: balise(corps, 'SKU'), prix: balise(corps, 'StartPrice'), site: SITE_DE_ID[h['X-EBAY-API-SITEID']] || '?', statut: 'Active', debut: new Date().toISOString(), cat: balise(corps, 'CategoryID') }; return xmlRep(XML_OK(appel, `<ItemID>${neuf}</ItemID>`)); }
    if (appel === 'EndFixedPriceItem') { if (items[id]) items[id].statut = 'Completed'; return xmlRep(XML_OK(appel, '<EndTime>2026-12-09T10:00:00Z</EndTime>')); }
    return xmlRep(XML_OK(appel, ''));
  }
  // (22 déc., train ext 11) `vrm_acces` rend sa VRAIE forme (migration 027 : un objet { obligatoire, proprietaire, acces, lecture }), pas `true` :
  // depuis les offres finales, un accès qui n'a pas cette forme vaut « pas su » (503) — la production rend l'objet.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('/rest/v1/rpc/vrm_acces_')) return new Response(JSON.stringify({ obligatoire: false, proprietaire: false, acces: true, lecture: true }), { status: 200 });
  if (u.includes('/rest/v1/rpc/')) return rep(true);
  if (u.includes('/rest/v1/app_data')) {
    const q = decodeURIComponent(u);
    if (/select=owner&limit=1/.test(q)) return rep([]);
    const id = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1];
    const owner = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
    if (m === 'POST') { let rows = []; try { rows = JSON.parse(opts.body || '[]'); } catch (_) {} for (const r of (Array.isArray(rows) ? rows : [rows])) { const i = lignes.findIndex((x) => x.id === r.id && x.owner === r.owner); if (i >= 0) lignes[i] = r; else lignes.push(r); } return rep('', 201); }
    if (m === 'PATCH') { let b = {}; try { b = JSON.parse(opts.body || '{}'); } catch (_) {} const rev = (/data->>rev=eq\.([^&]*)/.exec(q) || [])[1]; const sansRev = /data->>rev=is\.null/.test(q); const out = lignes.filter((r) => r.id === id && (!owner || r.owner === owner) && (sansRev ? r.data.rev == null : String(r.data.rev) === rev)); for (const r of out) r.data = b.data; return rep(out.map((r) => ({ id: r.id }))); }
    const sel = (/[?&]select=([^&]*)/.exec(q) || [])[1];
    return rep(lignes.filter((r) => (!id || r.id === id) && (!owner || r.owner === owner)).map((r) => projette(r, sel)));
  }
  return rep({});
};
const faireRes = () => { const x = { code: null, corps: null, entetes: {} }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = (k, v) => { x.entetes[String(k).toLowerCase()] = v; }; x.end = () => x; return x; };
const ECRIT = ['AddFixedPriceItem', 'EndFixedPriceItem', 'ReviseFixedPriceItem', 'ReviseInventoryStatus', 'RelistFixedPriceItem'];
const ecritures = () => journal.filter((x) => ECRIT.includes(x.appel) || (x.m !== 'GET' && /marketing/.test(x.u)));
const tousLesCorps = [];

(async () => {
  let route, relecture, retrait, eur, ag, sol;
  await essaie('chargement', async () => {
    route = await import('file://' + path.join(RACINE, 'api', 'ebay.js'));
    relecture = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay-relecture.js'));
    retrait = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay-retrait-serveur.js'));
    eur = await import('file://' + path.join(RACINE, 'src', 'ebay', 'europe.js'));
    ag = await import('file://' + path.join(RACINE, 'src', 'ebay', 'authenticite.js'));
    sol = await import('file://' + path.join(RACINE, 'src', 'ebay', 'soldes.js'));
  });
  if (!route) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const app = async (corps) => { journal.length = 0; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: corps }, res); tousLesCorps.push(...journal.map((x) => x.corps)); return { code: res.code, j: res.corps || {} }; };
  const pub = (plus) => ({ action: 'europepublier', itemId: '120000000001', site: 'DE', titre: 'Erfundenes Paar 01', description: 'Ein erfundenes Paar.\n\nSehr guter Zustand.', aspects: { Marke: 'Erfundene Marke', 'EU-Schuhgröße': '42' }, prixVuC: 12000, confirme: true, ...plus });

  await essaie('A. Vendre en Europe — lire', async () => {
    remettreBase(); remettreEbay();
    const r = await app({ action: 'europeprep', itemId: '120000000001' });
    const S = Object.fromEntries((r.j.sites || []).map((s) => [s.site, s]));
    dit(r.code === 200 && r.j.source && r.j.source.prixC === 12000 && r.j.source.num === '41' && r.j.source.devise === 'EUR', 'l’annonce d’origine est relue chez eBay : 120 €, N° 41, en euros', JSON.stringify(r.j).slice(0, 300));
    dit(Object.keys(S).sort().join(',') === 'AT,BE,DE,ES,GB,IE,IT,NL' && !S.US, 'huit sites proposés : eBay.de, .it, .es, .be, .nl, .at, .ie (24 déc., ebay-finitions3, point 35) et eBay.co.uk ; jamais eBay.com, ni eBay.fr pour une annonce d’eBay.fr (24 déc., point 45)', Object.keys(S).join(','));
    dit(S.GB && S.GB.devise === 'GBP' && S.GB.prixC === null && S.GB.prixRaison === 'a-saisir', 'eBay.co.uk : en livres, AUCUN prix proposé (à saisir par lui, rien converti)', JSON.stringify(S.GB));
    dit(S.DE && S.DE.prixC === 12000 && S.DE.regle && S.DE.regle.mode === 'meme', 'eBay.de sans règle : le MÊME prix relu (120 €), aucun écart inventé', JSON.stringify(S.DE && S.DE.regle));
    dit(S.DE && S.DE.etat === 'pret' && S.DE.politique && S.DE.politique.id === '6100000001', 'eBay.de : prêt, la politique où l’ACHETEUR paie le port', JSON.stringify(S.DE));
    dit(S.IT && S.IT.etat === 'port-offert', 'eBay.it : la seule politique offre le port ⇒ « port-offert », le geste à faire (jamais publiée ainsi)', JSON.stringify(S.IT));
    dit(S.ES && S.ES.etat === 'politiques-off', 'eBay.es : politiques pas activées ⇒ dit, avec le geste', JSON.stringify(S.ES));
    const a = (S.DE.aspects || []).find((x) => x.nom === 'Marke');
    dit(a && a.valeur === 'Marque inventée' && a.depuis === 'Marque' && a.requis, 'les caractéristiques du site sont pré-remplies par leur nom (Marque ⇒ Marke), à relire', JSON.stringify(S.DE.aspects));
    dit(ecritures().length === 0, 'lire n’écrit RIEN chez eBay');
    const r2 = await app({ action: 'europeprep', itemId: '120000000003' });
    dit(r2.code === 409 && r2.j.reason === 'sans-numero', 'une annonce sans N° (SKU VRM-n°) ne part pas : sans identité, une vente ailleurs ne pourrait pas la retirer', JSON.stringify(r2));
  });

  await essaie('B. Vendre en Europe — rien sans SON toucher, jamais hors euro', async () => {
    remettreBase(); remettreEbay();
    const r = await app(pub({ confirme: undefined }));
    dit(r.code === 400 && r.j.reason === 'confirmation' && journal.length === 0, 'sans confirmation ⇒ 400, AUCUN appel à eBay', JSON.stringify({ c: r.code, n: journal.length }));
    const g = await app(pub({ site: 'GB' }));
    dit(g.code === 400 && g.j.reason === 'prix-livres' && ecritures().length === 0, 'eBay.co.uk sans SON prix en livres ⇒ refusé, rien publié (jamais converti)', JSON.stringify(g));
    const u = await app(pub({ site: 'US' }));
    dit(u.code === 400 && u.j.reason === 'hors-euro' && ecritures().length === 0, 'eBay.com (USD) ⇒ refusé, rien publié', JSON.stringify(u));
    dit(!!eur.siteEurope('GB') && eur.siteEurope('GB').devise === 'GBP' && !eur.siteEurope('US') && !!eur.siteEurope('FR') && !!eur.siteEurope('DE'), 'la règle : FR (24 déc., point 45 : depuis un autre site — la route saute toujours le site d’origine), DE, IT, ES, GB ; jamais US');
    const it = await app(pub({ site: 'IT', titre: 'Paio inventato 01', aspects: {} }));
    dit(it.code === 409 && it.j.reason === 'port-offert' && ecritures().length === 0, 'eBay.it avec une politique « port offert » ⇒ refusé, rien publié (§2.8)', JSON.stringify(it));
    const px = await app(pub({ prixVuC: 11000 }));
    dit(px.code === 409 && px.j.reason === 'prix-change' && ecritures().length === 0, 'le prix qu’il a VU n’est plus celui d’eBay ⇒ rien publié', JSON.stringify(px));
  });

  await essaie('C. Vendre en Europe — publier une fois par site', async () => {
    remettreBase(); remettreEbay();
    const v = await app({ ...pub(), action: 'europeverif', confirme: undefined });
    dit(v.code === 200 && v.j.fraisC === 35 && ecritures().length === 0, 'vérifier à blanc : les frais d’eBay (0,35 €), rien créé', JSON.stringify(v));
    const r = await app(pub());
    const add = journal.find((x) => x.appel === 'AddFixedPriceItem');
    dit(r.code === 200 && r.j.site === 'DE' && /^\d+$/.test(r.j.itemId || '') && /ebay\.de\/itm\//.test(r.j.url || ''), 'publiée sur eBay.de, son lien sur ebay.de', JSON.stringify(r.j));
    dit(add && add.siteId === '77', 'l’appel part sur le SITE eBay.de (SiteID 77)', add && add.siteId);
    dit(add && /<StartPrice>120\.00<\/StartPrice>/.test(add.corps) && /<Currency>EUR<\/Currency>/.test(add.corps) && /<SKU>VRM-41<\/SKU>/.test(add.corps), 'le MÊME prix en euros (120,00), le MÊME SKU VRM-41', add && add.corps.slice(0, 300));
    dit(add && /<Country>FR<\/Country>/.test(add.corps) && /<ShippingProfileID>6100000001<\/ShippingProfileID>/.test(add.corps), 'la paire reste en France ; la politique d’expédition où l’acheteur paie', add && add.corps.slice(0, 200));
    dit(add && !/ShippingDetails|FreeShipping|ShippingServiceCost/.test(add.corps), 'aucun bloc de livraison (jamais de port offert, jamais d’étiquette)', add && add.corps.match(/Shipping[^>]*>/g));
    dit(add && /Erfundenes Paar 01/.test(add.corps) && /<p>Ein erfundenes Paar\.<\/p>/.test(add.corps) && /<Name>Marke<\/Name><Value>Erfundene Marke<\/Value>/.test(add.corps), 'le titre, la description et les caractéristiques RELUS par lui partent tels quels', add && add.corps.slice(0, 400));
    const reg = donnee('ebay_europe');
    dit(reg && reg.familles && reg.familles['41'] && reg.familles['41'].source.itemId === '120000000001' && reg.familles['41'].copies.DE.itemId === r.j.itemId, 'la famille est rangée (origine + copie eBay.de)', JSON.stringify(reg));
    const r2 = await app(pub());
    dit(r2.code === 409 && r2.j.reason === 'deja' && !journal.some((x) => x.appel === 'AddFixedPriceItem'), 'une seconde fois sur eBay.de ⇒ refusé « déjà », rien créé', JSON.stringify(r2));
    // Une copie posée sur eBay.de à la main (pas dans le registre) : son SITE lu chez eBay la trouve.
    remettreBase(); remettreEbay(); items['120000000099'] = { sku: 'VRM-41', prix: '120.00', site: 'Germany', statut: 'Active', debut: debut(1), cat: '15709' };
    const r3 = await app(pub());
    dit(r3.code === 409 && r3.j.reason === 'deja' && r3.j.itemId === '120000000099', 'une annonce du même N° déjà sur eBay.de (posée à la main) ⇒ refusé', JSON.stringify(r3));
  });

  await essaie('D. Une vente sur un site retire les autres', async () => {
    remettreBase(); remettreEbay();
    const r = await app(pub());
    const copie = r.j.itemId;
    // Vente ANNULÉE sur eBay.de : rien.
    commandes = [{ orderId: '01-11111-11111', orderPaymentStatus: 'PAID', cancelStatus: { cancelState: 'CANCELED' }, lineItems: [{ legacyItemId: copie, sku: 'VRM-41' }] }];
    journal.length = 0;
    await relecture.relireCommandesCompte({ owner: J, compte: { suffixe: '', principal: true } });
    dit(!journal.some((x) => x.appel === 'EndFixedPriceItem') && items['120000000001'].statut === 'Active', 'vente annulée sur eBay.de ⇒ l’annonce eBay.fr reste en ligne');
    // Pas encore payée : rien.
    commandes = [{ orderId: '01-11111-11112', orderPaymentStatus: 'PENDING', lineItems: [{ legacyItemId: copie }] }];
    journal.length = 0;
    await relecture.relireCommandesCompte({ owner: J, compte: { suffixe: '', principal: true } });
    dit(!journal.some((x) => x.appel === 'EndFixedPriceItem'), 'commande pas payée ⇒ rien (la vente n’est pas prouvée)');
    commandes = [{ orderId: '01-11111-11113', orderPaymentStatus: 'PAID', cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ legacyItemId: copie, sku: 'VRM-41' }] }];
    journal.length = 0;
    const rr = await relecture.relireCommandesCompte({ owner: J, compte: { suffixe: '', principal: true } });
    const fin = journal.filter((x) => x.appel === 'EndFixedPriceItem');
    dit(fin.length === 1 && balise(fin[0].corps, 'ItemID') === '120000000001' && items['120000000001'].statut === 'Completed', 'vendue sur eBay.de ⇒ l’annonce eBay.fr de la MÊME paire est terminée', JSON.stringify({ rr, fin: fin.map((x) => balise(x.corps, 'ItemID')) }));
    const jr = donnee('ebay_retraits_auto');
    dit(jr && jr.items && jr.items[0] && jr.items[0].itemId === '120000000001' && jr.items[0].par === 'europe', 'le retrait est au journal que l’app montre', JSON.stringify(jr));
    journal.length = 0;
    await relecture.relireCommandesCompte({ owner: J, compte: { suffixe: '', principal: true } });
    dit(!journal.some((x) => x.appel === 'EndFixedPriceItem'), 'une seconde relecture ne retire rien de plus');
    // Retrait serveur (vente Vinted) : deux annonces du même N°, une famille ⇒ les deux ; sans famille ⇒ « plusieurs ».
    const hits = new Map([['41', [{ itemId: '120000000001', ligne: 'ebay_listings' }, { itemId: copie, ligne: 'ebay_listings' }]]]);
    const sans = retrait.jugerRetraitServeur({ numeros: ['41'], ebay: hits });
    const avec = retrait.jugerRetraitServeur({ numeros: ['41'], ebay: hits, familles: eur.famillesParNumero([donnee('ebay_europe')]) });
    dit(sans.sautes.length === 1 && sans.sautes[0].raison === 'plusieurs-annonces' && avec.faire.length === 2, 'vendue sur Vinted : les copies d’une famille sont TOUTES retirées ; deux annonces hors famille restent « à vérifier »', JSON.stringify({ sans, avec }));
  });

  await essaie('H. Le prix et le port PAR PAYS (23 déc.)', async () => {
    remettreBase(); remettreEbay();
    const px = await import('file://' + path.join(RACINE, 'src', 'ebay', 'europePrix.js'));
    // eBay.co.uk au prix SAISI : 99,00 £, la devise GBP, le site 3 ; aucun taux, aucun calcul depuis les 120 €.
    const g = await app(pub({ site: 'GB', titre: 'Invented item 01', aspects: {}, prixSaisiC: 9900, prixVuC: 9900 }));
    const addG = journal.find((x) => x.appel === 'AddFixedPriceItem');
    dit(g.code === 200 && g.j.devise === 'GBP' && g.j.prixC === 9900 && addG && addG.siteId === '3', 'eBay.co.uk : publiée sur le site 3, en livres', JSON.stringify(g.j));
    dit(addG && /<StartPrice>99\.00<\/StartPrice>/.test(addG.corps) && /<Currency>GBP<\/Currency>/.test(addG.corps) && /<SKU>VRM-41<\/SKU>/.test(addG.corps), 'le prix envoyé est EXACTEMENT le sien (99,00 £), le même SKU', addG && addG.corps.slice(0, 260));
    const regG = donnee('ebay_europe');
    dit(regG && regG.familles['41'].copies.GB && regG.familles['41'].copies.GB.devise === 'GBP' && !(regG.regles || {}).GB, 'la copie rangée dit « GBP » ; un prix en livres n’est PAS gardé comme règle', JSON.stringify(regG));
    // SA règle +10 % sur eBay.de : 132 € ; l'écran qui croit 120 € ⇒ refusé ; la règle est gardée.
    remettreBase(); remettreEbay();
    const r0 = await app(pub({ regle: { mode: 'pourcent', valeur: 10 } }));
    dit(r0.code === 409 && r0.j.reason === 'prix-change' && r0.j.prixC === 13200 && ecritures().length === 0, 'règle +10 % mais prix vu 120 € ⇒ refusé, le serveur dit 132 €', JSON.stringify(r0.j));
    const r1 = await app(pub({ regle: { mode: 'pourcent', valeur: 10 }, prixVuC: 13200 }));
    const add1 = journal.find((x) => x.appel === 'AddFixedPriceItem');
    dit(r1.code === 200 && add1 && /<StartPrice>132\.00<\/StartPrice>/.test(add1.corps) && /<Currency>EUR<\/Currency>/.test(add1.corps), 'règle +10 % sur eBay.de ⇒ 132,00 € envoyés', add1 && add1.corps.slice(0, 200));
    const reg1 = donnee('ebay_europe');
    dit(reg1 && reg1.regles && reg1.regles.DE && reg1.regles.DE.mode === 'pourcent' && reg1.regles.DE.valeur === 10 && reg1.familles['41'], 'SA règle pour l’Allemagne est gardée à côté des familles (rien d’autre perdu)', JSON.stringify(reg1));
    const p2 = await app({ action: 'europeprep', itemId: '120000000005' });
    const D2 = (p2.j.sites || []).find((x) => x.site === 'DE');
    dit(D2 && D2.prixC === 22000 && D2.regle.mode === 'pourcent', 'la prochaine annonce reprend SA règle : 200 € ⇒ 220 € sur eBay.de', JSON.stringify(D2 && { p: D2.prixC, r: D2.regle }));
    // SA politique : deux politiques sur eBay.de, il choisit la seconde ; une politique « port offert » n'est jamais prise.
    remettreBase(); remettreEbay();
    politiques.EBAY_DE.data.fulfillmentPolicies.push({ fulfillmentPolicyId: '6100000007', name: 'Versand schnell', shippingOptions: [{ optionType: 'INTERNATIONAL', costType: 'FLAT_RATE', shippingServices: [{ shippingCost: { value: '24.90', currency: 'EUR' } }] }] },
      { fulfillmentPolicyId: '6100000008', name: 'Kostenlos', shippingOptions: [{ costType: 'FLAT_RATE', shippingServices: [{ freeShipping: true }] }] });
    const pp = await app({ action: 'europeprep', itemId: '120000000001' });
    const DP = (pp.j.sites || []).find((x) => x.site === 'DE');
    dit(DP && Array.isArray(DP.politiques) && DP.politiques.map((x) => x.id).join(',') === '6100000001,6100000007', 'le choix proposé : les politiques où l’ACHETEUR paie (jamais « Kostenlos »)', JSON.stringify(DP && DP.politiques));
    const c2 = await app(pub({ politiqueId: '6100000007' }));
    const add2 = journal.find((x) => x.appel === 'AddFixedPriceItem');
    dit(c2.code === 200 && add2 && /<ShippingProfileID>6100000007<\/ShippingProfileID>/.test(add2.corps), 'SA politique choisie part', add2 && (add2.corps.match(/<ShippingProfileID>\d+/) || [])[0]);
    remettreBase(); remettreEbay();
    politiques.EBAY_DE.data.fulfillmentPolicies.push({ fulfillmentPolicyId: '6100000008', name: 'Kostenlos', shippingOptions: [{ costType: 'FLAT_RATE', shippingServices: [{ freeShipping: true }] }] });
    const c3 = await app(pub({ politiqueId: '6100000008' }));
    dit(c3.code === 409 && c3.j.reason === 'choix-port-offert' && ecritures().length === 0, 'une politique « port offert » demandée ⇒ refusée, jamais remplacée en silence (§2.8)', JSON.stringify(c3.j));
    // La règle pure.
    dit(px.prixSurSite({ site: 'GB', prixSourceC: 12000 }).ok === false && px.prixSurSite({ site: 'DE', prixSourceC: 12000, regle: { mode: 'montant', valeur: -1500 } }).prixC === 10500 && px.prixSurSite({ site: 'DE', prixSourceC: 12000, regle: { mode: 'pourcent', valeur: 900 } }).prixC === 12000 && px.prixSurSite({ site: 'US', prixSourceC: 12000 }).ok === false,
      'la règle : livres jamais calculées ; −15 € ⇒ 105 € ; un écart hors bornes retombe sur le même prix ; eBay.com refusé');
    // Vendue sur eBay.co.uk ⇒ les autres retirées (même identité : l'ItemID de la commande).
    remettreBase(); remettreEbay();
    const gb = await app(pub({ site: 'GB', titre: 'Invented item 01', aspects: {}, prixSaisiC: 9900, prixVuC: 9900 }));
    const de = await app(pub());
    commandes = [{ orderId: '01-22222-22222', orderPaymentStatus: 'PAID', cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ legacyItemId: gb.j.itemId, sku: 'VRM-41' }] }];
    journal.length = 0;
    await relecture.relireCommandesCompte({ owner: J, compte: { suffixe: '', principal: true } });
    const fins = journal.filter((x) => x.appel === 'EndFixedPriceItem').map((x) => balise(x.corps, 'ItemID')).sort();
    dit(fins.join(',') === ['120000000001', de.j.itemId].sort().join(','), 'vendue sur eBay.co.uk ⇒ eBay.fr ET eBay.de terminées', JSON.stringify(fins));
  });

  await essaie('E. Soldes — jamais sous le plancher', async () => {
    remettreBase(); remettreEbay();
    const a = await app({ action: 'soldesapercu', pct: 20 });
    const L = Object.fromEntries((a.j.lignes || []).map((l) => [l.itemId, l]));
    dit(a.code === 200 && L['120000000001'] && L['120000000001'].ok && L['120000000001'].apresC === 9600 && L['120000000001'].plancherC === 8000, 'N° 41 à −20 % : 120 € ⇒ 96 €, au-dessus de son prix mini 80 €', JSON.stringify(L['120000000001']));
    dit(L['120000000002'] && !L['120000000002'].ok && L['120000000002'].raison === 'sous-plancher' && L['120000000002'].plancherC === 5600, 'N° 42 : 60 € ⇒ 48 €, sous SA règle générale (92 % ⇒ 56 €, l’achat ignoré) ⇒ exclue et dite', JSON.stringify(L['120000000002']));
    dit(L['120000000004'] && L['120000000004'].raison === 'sous-plancher' && L['120000000004'].plancherC === 8300 && L['120000000003'] && L['120000000003'].raison === 'sans-plancher', '(23 déc.) sans prix mini : SA règle générale protège aussi le N° 99 (92 % de 90 € ⇒ 83 €) ; sans N° ⇒ exclue « sans plancher »', JSON.stringify([L['120000000004'], L['120000000003']]));
    dit(ecritures().length === 0, 'l’aperçu n’écrit rien');
    const t = (ids, plus) => ({ action: 'poserremise', strict: true, type: 'periode', listingIds: ids, remise: 20, debut: new Date(Date.now() + 60000).toISOString(), fin: new Date(Date.now() + 7 * 864e5).toISOString(), confirme: true, ...plus });
    const r1 = await app(t(['120000000001', '120000000002', '120000000004']));
    dit(r1.code === 409 && r1.j.reason === 'plancher' && (r1.j.exclues || []).length === 2 && ecritures().length === 0, 'une sélection avec des paires sous le plancher ⇒ RIEN posé, chaque paire écartée dite', JSON.stringify(r1.j));
    const r2 = await app(t(['120000000001'], { vus: { '120000000001': 9600 } }));
    const post = journal.find((x) => /item_price_markdown/.test(x.u) && x.m === 'POST');
    let corps = null; try { corps = JSON.parse(post.corps); } catch (_) {}
    dit(r2.code === 200 && corps && corps.selectedInventoryDiscounts[0].discountBenefit.percentageOffItem === '20' && corps.applyFreeShipping === false, 'N° 41 seul, confirmé à 96 € ⇒ la promotion « prix barré » −20 % est posée, jamais la livraison gratuite', JSON.stringify(r2.j));
    const r3 = await app(t(['120000000001'], { remise: 40 }));
    dit(r3.code === 409 && ecritures().length === 0, 'N° 41 à −40 % : 72 € < 80 € ⇒ refusé, rien posé', JSON.stringify(r3.j));
    const r4 = await app(t(['120000000005'], { remise: 45 }));
    dit(r4.code === 409 && (r4.j.exclues || [])[0] && r4.j.exclues[0].raison === 'a-confirmer' && ecritures().length === 0, 'N° 43 à −45 % (au-delà de son seuil de 40 %) ⇒ sa confirmation du CHIFFRE est exigée', JSON.stringify(r4.j));
    const r5 = await app(t(['120000000005'], { remise: 45, vus: { '120000000005': 11000 } }));
    dit(r5.code === 200, 'confirmé à 110 € (au-dessus de son prix mini 50 €) ⇒ posé', JSON.stringify(r5.j));
    const r6 = await app(t(['120000000001'], { vus: { '120000000001': 9000 } }));
    dit(r6.code === 409 && ecritures().length === 0, 'le chiffre confirmé n’est pas celui d’eBay ⇒ rien posé', JSON.stringify(r6.j));
    const q = await app({ action: 'poserremise', strict: true, type: 'quantite', listingIds: ['120000000002'], paliers: [10, 25], debut: new Date(Date.now() + 60000).toISOString(), fin: new Date(Date.now() + 7 * 864e5).toISOString(), confirme: true });
    dit(q.code === 409 && ecritures().length === 0, 'une remise par quantité qui passerait sous le plancher (−25 % : 45 € < 55 €) ⇒ refusée aussi', JSON.stringify(q.j));
    dit(sol.ligneSolde({ prixC: 10000, pct: 30, plancher: { c: 7001 } }).raison === 'sous-plancher' && sol.ligneSolde({ prixC: 10000, pct: 30, plancher: { c: 7000 } }).ok, 'la règle : 100 € à −30 % ⇒ 70 €, refusé sous 70,01 €, permis à 70 €');
  });

  await essaie('F. Authenticité garantie', async () => {
    remettreBase(); remettreEbay();
    browse = { '120000000005': { itemId: 'v1|120000000005|0', legacyItemId: '120000000005', qualifiedPrograms: ['AUTHENTICITY_GUARANTEE'] }, '120000000001': { itemId: 'v1|120000000001|0', qualifiedPrograms: [] } };
    const r = await app({ action: 'authenticite', itemIds: ['120000000005', '120000000001', '120000000002', '199999999999'] });
    dit(r.code === 200 && r.j.etats['120000000005'] === true && r.j.etats['120000000001'] === false && r.j.etats['120000000002'] === null && r.j.etats['199999999999'] === null, 'eBay dit oui · non · pas su ; une annonce qui n’est pas à lui n’est pas lue', JSON.stringify(r.j));
    dit(!journal.some((x) => /legacy_item_id=199999999999/.test(x.u)), 'l’annonce d’un autre n’est jamais demandée à eBay');
    dit(ag.propositionAG({ categorieId: '15709', prixC: 15000, devise: 'EUR' }, 'DE') === 'pas-su' && ag.propositionAG({ categorieId: '15709', prixC: 9000, devise: 'EUR' }, 'DE') === 'pas-su' && ag.propositionAG({ categorieId: '15709', prixC: 50000, devise: 'EUR' }, 'FR') === 'pas-su' && ag.propositionAG({ categorieId: '11450', prixC: 50000 }, 'DE') === 'non', 'la règle : « pas su » partout où le seuil n’est pas vérifié — le seuil de presse d’eBay.de est retiré (24 déc., point 41) ; hors programme ⇒ non');
    dit(ag.etatAG(null, 'proposee') === 'a-confirmer' && ag.etatAG(true, 'non') === 'garantie' && ag.etatAG(false, 'proposee') === 'non', '« garantie » seulement si eBay le dit ; la règle seule dit « à confirmer »');
    const o = (st, lif) => ({ orderId: 'x', lineItems: [{ legacyItemId: '120000000005', lineItemFulfillmentStatus: lif, program: { authenticityVerification: { status: st, outcomeReason: st === 'FAILED' ? 'NOT_AUTHENTIC' : undefined } } }] });
    const E = (p) => p.etapes.map((e) => e.etat).join(',');
    dit(ag.parcoursAG({ orderId: 'x', lineItems: [{}] }) === null, 'une commande sans authentification n’a pas de parcours');
    dit(E(ag.parcoursAG(o('PENDING', 'NOT_STARTED'))) === 'fait,attente,attente,attente', 'vendue, pas encore envoyée');
    dit(E(ag.parcoursAG(o('PENDING', 'FULFILLED'))) === 'fait,fait,encours,attente', 'envoyée : chez l’authentificateur');
    dit(E(ag.parcoursAG(o('PASSED', 'FULFILLED'))) === 'fait,fait,fait,pas-su', 'vérifiée ; la livraison à l’acheteur n’est pas dite par eBay ⇒ « pas su »');
    const f = ag.parcoursAG(o('FAILED', 'FULFILLED'));
    dit(E(f) === 'fait,fait,echec,echec' && f.raison === 'NOT_AUTHENTIC', 'refusée par l’authentificateur : dit, avec la raison d’eBay');
    dit(E(ag.parcoursAG(o('BIZARRE', ''))) === 'fait,pas-su,pas-su,attente', 'un statut inconnu ⇒ « pas su », jamais deviné');
  });

  await essaie('G. §2.8 sur TOUT ce qui est parti chez eBay', async () => {
    const mauvais = tousLesCorps.filter((c) => /ShippingDetails|<FreeShipping>|"freeShipping":true|"applyFreeShipping":true|ShippingServiceCost|shipping_label|\/logistics\//.test(String(c)));
    dit(mauvais.length === 0, 'aucun corps envoyé ne pose un port, la livraison gratuite ni n’achète une étiquette', mauvais.slice(0, 2).join(' | ').slice(0, 300));
  });

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? '  (mutation : ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
