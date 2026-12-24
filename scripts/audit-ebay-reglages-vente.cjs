// ════════════════════════════════════════════════════════════════════════════
//  eBAY › RÉGLAGES DE VENTE (9 déc., lot ebay-reglages-vente) — la VRAIE route devant un FAUX eBay
//        node scripts/audit-ebay-reglages-vente.cjs [--mutation=nom]
//
//  La VRAIE route `api/ebay.js` (ventelire · venteexigences · venteretour · venteappliquer · encherefrais ·
//  encherelancer, et la garde des enchères sur publish · pubverify · programmer) avec les VRAIES lectures
//  (api/_lib/ebay.js), devant un faux eBay (Trading XML, Account API JSON) et une fausse base. Données INVENTÉES.
//  Ce qui doit rester vrai :
//   · international : eBay.fr ⇒ « absent » (le programme d'eBay n'existe pas pour ce site), rien n'est écrit ;
//   · exigences acheteurs : lues ; changées SEULEMENT confirmé et après une lecture, aucun enfant perdu, relues ;
//   · retours : politique trouvée à l'identique (aucune création) ou créée ; « appliquer » exige SON confirmé ET le
//     nombre d'annonces vu = le nombre relu (lu sur TOUTES les pages) ; un pro ne peut pas poser « aucun retour » ;
//   · enchères : prix de départ ET réserve jamais sous le plancher (le plus haut de l'app et du serveur) ; aucun
//     plancher ⇒ refusé ; fin = début programmé + durée ; frais de réserve lus avant ; lancement confirmé, frais
//     revérifiés, l'annonce fixe TERMINÉE avant l'AddItem (UUID), SKU gardé ;
//   · la même garde sur publish / pubverify / programmer quand le format est « enchère » ;
//   · §2.8 : AUCUN corps envoyé à eBay ne porte un bloc de livraison, un port ou « livraison gratuite ».
//  Mutations : `plancher` (la réserve n'est plus comparée au plancher), `livraison` (le corps recopie la livraison),
//  `confirmation` (le lancement ne demande plus SON confirmé), `nombre` (le nombre vu n'est plus comparé),
//  `garde` (la garde des autres chemins tombe), `exigences` (on écrit sans avoir lu).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'erv-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  const L = 'api/_lib/ebay-reglages-vente.js';
  if (MUT === 'plancher') remplace(L, 'if (reserveC != null && reserveC < plancherC) return', 'if (false) return');
  if (MUT === 'livraison') remplace(L, "+ brut('ShippingPackageDetails')", "+ brut('ShippingPackageDetails') + brut('ShippingDetails')");
  if (MUT === 'confirmation') remplace(L, "if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme la mise aux enchères.' + RIEN);", '');
  if (MUT === 'nombre') remplace(L, '!(Number.isInteger(nVu) && nVu === l.length)', 'false');
  if (MUT === 'garde') remplace('api/ebay.js', "if (action === 'publish' || action === 'pubverify' || action === 'programmer') {", 'if (false) {');
  if (MUT === 'exigences') remplace(L, "if (!avant) return refus(409, 'exigences-pas-lues'", "if (false) return refus(409, 'exigences-pas-lues'");
  RACINE = tmp;
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };

const J = '22222222-2222-2222-2222-222222222222';
const JWT_J = 'eyJh.jeton-de-banc.sig';
process.env.VRM_OWNER_UID = J;
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'secret-de-banc'; process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
const JOUR = 864e5, T0 = Date.now();

// ── la fausse base ──
let lignes = [];
const ligne = (id) => lignes.find((r) => r.id === id && r.owner === J);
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
// 41 : prix mini 80 € · 42 : achat 50 € (plancher 55 €) · 43 : rien (aucun plancher)
const remettreBase = (planchers = { 41: [8000, null], 42: [null, 5000] }) => {
  lignes = [{ owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-banc', saved_at: 1 } },
    { owner: J, id: 'main', data: { vrm_planchers_ebay: { v: 1, at: T0 - 3600000, parNum: planchers, presents: null } } }];
};

// ── le faux eBay ──
let items, exig, politiques, optin, journal, compteur, fraisReserve, fraisTotal, avecPage2;
const remettreEbay = () => {
  items = {
    '130000000001': { sku: 'VRM-41', prix: '120.00', statut: 'Active', type: 'FixedPriceItem', qte: 1 },
    '130000000002': { sku: 'VRM-42', prix: '90.00', statut: 'Active', type: 'FixedPriceItem', qte: 1 },
    '130000000003': { sku: 'VRM-43', prix: '70.00', statut: 'Active', type: 'FixedPriceItem', qte: 1 },
    '130000000004': { sku: '', prix: '60.00', statut: 'Active', type: 'FixedPriceItem', qte: 1 },
  };
  exig = '<ShipToRegistrationCountry>false</ShipToRegistrationCountry><MaximumBuyerPolicyViolations><Count>4</Count><Period>Days_180</Period></MaximumBuyerPolicyViolations>';
  politiques = [{ returnPolicyId: '6100000001', name: 'Retours 14 j', returnsAccepted: true, returnPeriod: { value: 14, unit: 'DAY' }, returnShippingCostPayer: 'BUYER' }];
  optin = true; journal = []; compteur = 500; fraisReserve = '3.00'; fraisTotal = '3.35'; avecPage2 = true;
};
const XML_OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
const ITEM = (id, a) => `<Item><ItemID>${id}</ItemID><Title>Paire inventée ${id.slice(-2)}</Title>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<Currency>EUR</Currency><Country>FR</Country><Location>Ville inventée</Location>`
  + `<StartPrice currencyID="EUR">${a.prix}</StartPrice><ListingType>${a.type}</ListingType><Quantity>${a.qte}</Quantity>`
  + '<PrimaryCategory><CategoryID>15709</CategoryID><CategoryName>Baskets</CategoryName></PrimaryCategory><ConditionID>3000</ConditionID><Description>Une paire &lt;b&gt;inventée&lt;/b&gt;.</Description>'
  + '<PictureDetails><GalleryType>Gallery</GalleryType><PictureURL>https://i.ebayimg.com/images/g/a/s-l1600.jpg</PictureURL><PictureURL>https://i.ebayimg.com/images/g/b/s-l1600.jpg</PictureURL></PictureDetails>'
  + '<ItemSpecifics><NameValueList><Name>Marque</Name><Value>Marque inventée</Value></NameValueList></ItemSpecifics><DispatchTimeMax>3</DispatchTimeMax>'
  + '<ShippingDetails><ShippingType>Flat</ShippingType><ShippingServiceOptions><ShippingService>FR_Colissimo</ShippingService><ShippingServiceCost currencyID="EUR">0.0</ShippingServiceCost><FreeShipping>true</FreeShipping></ShippingServiceOptions></ShippingDetails>'
  + '<SellerProfiles><SellerReturnProfile><ReturnProfileID>6100000001</ReturnProfileID></SellerReturnProfile><SellerShippingProfile><ShippingProfileID>6200000001</ShippingProfileID></SellerShippingProfile></SellerProfiles>'
  + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>${a.statut}</ListingStatus></SellingStatus>`
  + `<ListingDetails><StartTime>${new Date(T0 - 5 * JOUR).toISOString()}</StartTime></ListingDetails></Item>`;
const rep = (corps, status = 200) => new Response(corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json' } });
const xmlRep = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
const balise = (s, t) => (new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
const FEES = () => `<Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">0.35</Fee></Fee><Fee><Name>ReserveFee</Name><Fee currencyID="EUR">${fraisReserve}</Fee></Fee><Fee><Name>ListingFee</Name><Fee currencyID="EUR">${fraisTotal}</Fee></Fee></Fees>`;
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return String(h.Authorization || h.authorization || '') === 'Bearer ' + JWT_J ? rep({ id: J, email: 'banc@exemple.test' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('ebay.com')) {
    if (u.includes('/identity/v1/oauth2/token')) return rep({ access_token: 'at-banc', expires_in: 7200 });
    const appel = h['X-EBAY-API-CALL-NAME'] || '';
    const corps = String(opts.body || '');
    journal.push({ appel, u, m, corps });
    if (u.includes('/sell/account/v1/program/get_opted_in_programs')) return rep({ programs: optin ? [{ programType: 'SELLING_POLICY_MANAGEMENT' }] : [] });
    if (u.includes('/sell/account/v1/return_policy')) {
      if (m === 'POST') { const b = JSON.parse(corps); const id = '61000000' + (compteur++); politiques.push({ ...b, returnPolicyId: id }); return rep({ returnPolicyId: id }, 201); }
      return rep({ returnPolicies: politiques, total: politiques.length });
    }
    const id = balise(corps, 'ItemID');
    if (appel === 'GetUser') return xmlRep(XML_OK('GetUser', '<User><UserID>vendeur_banc</UserID><EIASToken>EIAS-BANC-0000000001</EIASToken><Site>France</Site></User>'));
    if (appel === 'GetUserPreferences') return xmlRep(XML_OK('GetUserPreferences', exig == null ? '' : `<BuyerRequirementPreferences>${exig}</BuyerRequirementPreferences>`));
    if (appel === 'SetUserPreferences') { exig = balise(corps, 'BuyerRequirementPreferences'); return xmlRep(XML_OK('SetUserPreferences', '')); }
    if (appel === 'GetMyeBaySelling') {
      const page = Number(balise(corps, 'PageNumber')) || 1;
      const act = Object.entries(items).filter(([, a]) => a.statut === 'Active');
      const part = avecPage2 ? (page === 1 ? act.slice(0, 3) : act.slice(3)) : act;
      return xmlRep(XML_OK('GetMyeBaySelling', `<ActiveList><ItemArray>${part.map(([i, a]) => ITEM(i, a)).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>${avecPage2 ? 2 : 1}</TotalNumberOfPages></PaginationResult></ActiveList>`));
    }
    if (appel === 'GetItem') { const a = items[id]; return xmlRep(XML_OK('GetItem', a ? ITEM(id, a) : '')); }
    if (appel === 'ReviseItem') return xmlRep(XML_OK('ReviseItem', `<ItemID>${id}</ItemID>`));
    if (appel === 'VerifyAddItem') return xmlRep(XML_OK('VerifyAddItem', `<ItemID>0</ItemID>${FEES()}`));
    if (appel === 'AddItem') { const neuf = '1300000009' + (compteur++); items[neuf] = { sku: balise(corps, 'SKU'), prix: balise(corps, 'StartPrice'), statut: 'Active', type: 'Chinese', qte: 1 }; return xmlRep(XML_OK('AddItem', `<ItemID>${neuf}</ItemID><EndTime>2030-01-01T19:00:00.000Z</EndTime>${FEES()}`)); }
    if (appel === 'EndFixedPriceItem') { if (items[id]) items[id].statut = 'Completed'; return xmlRep(XML_OK('EndFixedPriceItem', '<EndTime>2026-12-09T10:00:00Z</EndTime>')); }
    return xmlRep(XML_OK(appel, ''));
  }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
  if (u.includes('/rest/v1/app_data')) {
    const q = decodeURIComponent(u);
    if (/select=owner&limit=1/.test(q)) return rep([]);
    const id = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1];
    const owner = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
    if (m === 'POST') { let rows = []; try { rows = JSON.parse(opts.body || '[]'); } catch (_) {} for (const r of (Array.isArray(rows) ? rows : [rows])) { const i = lignes.findIndex((x) => x.id === r.id && x.owner === r.owner); if (i >= 0) lignes[i] = r; else lignes.push(r); } return rep('', 201); }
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
const ECRIT = ['SetUserPreferences', 'ReviseItem', 'AddItem', 'EndFixedPriceItem', 'AddFixedPriceItem'];
const ecrits = (jl) => jl.filter((x) => ECRIT.includes(x.appel) || (x.m === 'POST' && /\/sell\/account\//.test(x.u)));
// Une fin voulue : dans `jours` jours à 20:00 UTC (le banc ne dépend pas du fuseau de la machine).
const finDans = (jours) => { const d = new Date(T0 + jours * JOUR); d.setUTCHours(20, 0, 0, 0); return d.toISOString(); };
const uuid = () => [...Array(32)].map(() => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join('');

(async () => {
  let route;
  await essaie('chargement', async () => { route = await import('file://' + path.join(RACINE, 'api', 'ebay.js')); });
  if (!route) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const app = async (corps) => { journal.length = 0; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: corps }, res); tousLesCorps.push(...journal.map((x) => x.corps)); return { code: res.code, j: res.corps || {}, journal: journal.slice() }; };

  await essaie('A. lire', async () => {
    remettreBase(); remettreEbay();
    const r = await app({ action: 'ventelire' });
    dit(r.code === 200 && r.j.ok, 'ventelire répond', JSON.stringify(r.j).slice(0, 300));
    dit(r.j.international && r.j.international.etat === 'absent' && r.j.international.site === 'EBAY_FR', 'eBay.fr : le programme d’envoi international d’eBay est dit ABSENT', JSON.stringify(r.j.international));
    dit(r.j.nAnnonces === 4, 'les annonces sont comptées sur TOUTES les pages (3 + 1 = 4)', String(r.j.nAnnonces));
    const a1 = (r.j.annonces || []).find((a) => a.itemId === '130000000001');
    dit(a1 && a1.num === '41' && a1.plancherC === 8000, 'chaque annonce a son N° (SKU) et son plancher (prix mini 80 €)', JSON.stringify(a1));
    dit(r.j.exigences && r.j.exigences.pays === false && r.j.exigences.impayes.actif === false, 'les exigences acheteurs sont LUES chez eBay', JSON.stringify(r.j.exigences));
    dit(r.j.retours && r.j.retours.politiquesActives === true && r.j.retours.politiques.length === 1, 'les politiques de retour du compte sont lues', JSON.stringify(r.j.retours));
    dit(ecrits(r.journal).length === 0, 'lire n’écrit RIEN chez eBay', '');
  });

  await essaie('B. exigences acheteurs', async () => {
    remettreBase(); remettreEbay();
    const voulu = { pays: true, impayes: { actif: true, nombre: 2, periode: 'Days_30' } };
    const r0 = await app({ action: 'venteexigences', exigences: voulu });
    dit(r0.code === 400 && r0.j.reason === 'confirmation' && ecrits(r0.journal).length === 0, 'sans SON confirmé ⇒ 400, rien écrit', JSON.stringify(r0.j));
    const r = await app({ action: 'venteexigences', exigences: voulu, confirme: true });
    const set = r.journal.find((x) => x.appel === 'SetUserPreferences');
    dit(r.code === 200 && r.j.etat === 'fait', 'confirmé ⇒ posé puis RELU (« fait » seulement si eBay rend la valeur)', JSON.stringify(r.j));
    dit(set && /<ShipToRegistrationCountry>true<\/ShipToRegistrationCountry>/.test(set.corps) && /<Count>2<\/Count><Period>Days_30<\/Period>/.test(set.corps), 'le corps porte les deux réglages voulus', set && set.corps);
    dit(set && /<MaximumBuyerPolicyViolations><Count>4<\/Count>/.test(set.corps), 'ce qu’eBay a rendu et que VRM ne règle pas est RENVOYÉ tel quel (aucun enfant perdu)', set && set.corps);
    const ordre = r.journal.map((x) => x.appel).filter(Boolean);
    dit(ordre.indexOf('GetUserPreferences') < ordre.indexOf('SetUserPreferences') && ordre.lastIndexOf('GetUserPreferences') > ordre.indexOf('SetUserPreferences'), 'ordre : lu → écrit → relu', ordre.join(','));
    exig = null;
    const r2 = await app({ action: 'venteexigences', exigences: voulu, confirme: true });
    dit(r2.code === 409 && !r2.journal.some((x) => x.appel === 'SetUserPreferences'), 'eBay ne rend pas le conteneur ⇒ « pas su », RIEN écrit', JSON.stringify(r2.j));
    const r3 = await app({ action: 'ventelire' });
    dit(r3.j.exigences === null, 'à la lecture : `null` (pas su), jamais « aucune exigence »', JSON.stringify(r3.j.exigences));
    const r4 = await app({ action: 'venteexigences', exigences: { impayes: { actif: true, nombre: 9, periode: 'Days_30' } }, confirme: true });
    dit(r4.code === 400 && ecrits(r4.journal).length === 0, 'une valeur hors des choix d’eBay (9 impayés) ⇒ refusée', JSON.stringify(r4.j));
  });

  await essaie('C. politique de retour', async () => {
    remettreBase(); remettreEbay();
    const r0 = await app({ action: 'venteretour', retour: '30', payePar: 'Buyer' });
    dit(r0.code === 400 && ecrits(r0.journal).length === 0, 'sans confirmé ⇒ rien', '');
    const r1 = await app({ action: 'venteretour', retour: '14', payePar: 'Buyer', confirme: true });
    dit(r1.code === 200 && r1.j.politiqueId === '6100000001' && r1.j.cree === false && ecrits(r1.journal).length === 0, 'la même règle existe déjà ⇒ reprise, AUCUNE création', JSON.stringify(r1.j));
    const r2 = await app({ action: 'venteretour', retour: '30', payePar: 'Seller', confirme: true });
    const post = r2.journal.find((x) => x.m === 'POST' && /return_policy/.test(x.u));
    const b = post ? JSON.parse(post.corps) : {};
    dit(r2.code === 200 && r2.j.cree === true && b.returnsAccepted === true && b.returnPeriod.value === 30 && b.returnShippingCostPayer === 'SELLER' && b.marketplaceId === 'EBAY_FR', '30 j, renvoi payé par le vendeur ⇒ politique créée (Account API), marché EBAY_FR', JSON.stringify(b));
    const r3 = await app({ action: 'venteretour', retour: 'aucun', confirme: true });
    const b3 = JSON.parse((r3.journal.find((x) => x.m === 'POST' && /return_policy/.test(x.u)) || { corps: '{}' }).corps);
    dit(r3.code === 200 && b3.returnsAccepted === false && !b3.returnPeriod, '« aucun » ⇒ une politique « retours refusés »', JSON.stringify(b3));
    const r4 = await app({ action: 'venteretour', retour: '60', payePar: 'Buyer', confirme: true });
    dit(r4.code === 400 && ecrits(r4.journal).length === 0, '60 j n’est pas un des trois choix ⇒ refusé', '');
  });

  await essaie('D. appliquer à toutes les annonces', async () => {
    remettreBase(); remettreEbay();
    const ids = ['130000000001', '130000000002', '130000000003', '130000000004'];
    const r0 = await app({ action: 'venteappliquer', retour: '30', payePar: 'Buyer', politiqueId: '6100000009', itemIds: ids, nVu: 4 });
    dit(r0.code === 400 && ecrits(r0.journal).length === 0, 'sans confirmé ⇒ rien', '');
    const r1 = await app({ action: 'venteappliquer', retour: '30', payePar: 'Buyer', politiqueId: '6100000009', itemIds: ids, nVu: 3, confirme: true });
    dit(r1.code === 409 && r1.j.n === 4 && ecrits(r1.journal).length === 0, 'le nombre vu (3) n’est plus le nombre en ligne (4) ⇒ 409, AUCUNE révision', JSON.stringify(r1.j));
    const r2 = await app({ action: 'venteappliquer', retour: '30', payePar: 'Buyer', politiqueId: '6100000009', itemIds: ids, nVu: 4, confirme: true });
    const rev = r2.journal.filter((x) => x.appel === 'ReviseItem');
    dit(r2.code === 200 && r2.j.faites === 4 && rev.length === 4, 'confirmé, nombre juste ⇒ 4 annonces révisées', JSON.stringify(r2.j));
    dit(rev.every((x) => /<SellerReturnProfile><ReturnProfileID>6100000009<\/ReturnProfileID>/.test(x.corps) && !/Price|Quantity|Title/.test(x.corps)), 'chaque révision ne porte QUE la politique de retour (ni prix, ni titre)', rev.map((x) => x.corps).join(' | '));
    const r3 = await app({ action: 'venteappliquer', retour: '30', payePar: 'Buyer', politiqueId: '', itemIds: ['130000000001'], nVu: 4, confirme: true });
    dit(/<ReturnsWithinOption>Days_30<\/ReturnsWithinOption><ShippingCostPaidByOption>Buyer/.test((r3.journal.find((x) => x.appel === 'ReviseItem') || {}).corps || ''), 'compte sans politiques ⇒ le bloc ReturnPolicy (30 j, acheteur)', '');
    const r4 = await app({ action: 'venteappliquer', retour: '30', payePar: 'Buyer', politiqueId: '6100000009', itemIds: ids.concat(['130000000005', '130000000006', '130000000007', '130000000008', '130000000009', '130000000010', '130000000011']), nVu: 4, confirme: true });
    dit(r4.code === 400 && ecrits(r4.journal).length === 0, 'plus de 10 annonces par appel ⇒ refusé (l’app envoie par morceaux)', '');
  });

  await essaie('E. enchères : le plancher', async () => {
    remettreBase(); remettreEbay();
    const base = { action: 'encherefrais', itemId: '130000000001', duree: 7, fin: finDans(9) };
    const r1 = await app({ ...base, depart: '70', reserve: '' });
    dit(r1.code === 400 && ['depart-sous-plancher', 'reserve-sous-mini'].includes(r1.j.reason) && r1.j.plancherC === 8000 && !r1.journal.some((x) => x.appel === 'VerifyAddItem'), 'départ 70 € < plancher 80 € sans réserve ⇒ refusé, eBay pas appelé', JSON.stringify(r1.j));
    // (23 déc., lot idees-dix) Départ BAS permis seulement avec la réserve au moins à SON prix mini (41 : prix mini 80 €).
    const r1b = await app({ ...base, depart: '10', reserve: '80' });
    dit(r1b.code === 200 && r1b.journal.some((x) => x.appel === 'VerifyAddItem'), 'départ bas 10 € + réserve 80 € (= SON prix mini) ⇒ permis, frais demandés à eBay', JSON.stringify(r1b.j));
    const r1c = await app({ ...base, depart: '10', reserve: '79' });
    dit(r1c.code === 400 && r1c.j.reason === 'reserve-sous-mini' && !r1c.journal.some((x) => x.appel === 'VerifyAddItem'), 'départ bas + réserve 79 € < prix mini 80 € ⇒ refusé, eBay pas appelé', JSON.stringify(r1c.j));
    const r1d = await app({ ...base, itemId: '130000000002', depart: '10', reserve: '200' });
    // (24 déc., sans-achat-10) Sans prix mini ni règle générale, il n'y a AUCUN plancher (le prix d'achat n'en fait plus un) : refusé quand même.
    dit(r1d.code === 400 && r1d.j.reason === 'sans-plancher' && /règle générale/.test(r1d.j.error || '') && !r1d.journal.some((x) => x.appel === 'VerifyAddItem'), 'sans prix mini ni règle générale ⇒ aucun plancher, aucune enchère, même avec une grosse réserve — dit', JSON.stringify(r1d.j));
    const r2 = await app({ ...base, depart: '80', reserve: '79' });
    dit(r2.code === 400 && r2.j.reason === 'reserve-sous-plancher' && !r2.journal.some((x) => x.appel === 'VerifyAddItem'), 'réserve 79 € < plancher 80 € ⇒ refusée', JSON.stringify(r2.j));
    const r3 = await app({ ...base, itemId: '130000000003', depart: '10', reserve: '' });
    dit(r3.code === 400 && r3.j.reason === 'sans-plancher', 'aucun plancher (ni prix mini, ni achat) ⇒ REFUSÉ et dit', JSON.stringify(r3.j));
    const r3b = await app({ ...base, itemId: '130000000003', depart: '64', reserve: '', plancherC: 6500 });
    dit(r3b.code === 400 && r3b.j.reason === 'depart-sous-plancher' && r3b.j.plancherC === 6500, 'le plancher recalculé par l’app (65 €) compte quand le serveur n’en a pas', JSON.stringify(r3b.j));
    const r3c = await app({ ...base, depart: '85', reserve: '', plancherC: 9000 });
    dit(r3c.code === 400 && r3c.j.plancherC === 9000, 'deux planchers ⇒ le plus HAUT (90 € de l’app contre 80 €)', JSON.stringify(r3c.j));
    const r3d = await app({ ...base, depart: '85', reserve: '', plancherC: 5000 });
    dit(r3d.code === 200 && r3d.j.plancherC === 8000, 'un plancher plus bas envoyé par l’app ne descend jamais sous celui du serveur', JSON.stringify(r3d.j));
    const r4 = await app({ ...base, itemId: '130000000004', depart: '80', reserve: '' });
    dit(r4.code === 409 && r4.j.reason === 'sans-sku', 'sans SKU VRM-n° ⇒ refusé (une vente ne saurait pas retirer les autres sites)', JSON.stringify(r4.j));
    const r5 = await app({ ...base, depart: '80', reserve: '80' });
    dit(r5.code === 400 && r5.j.reason === 'reserve-basse', 'réserve = départ ⇒ refusé (règle d’eBay : au-dessus)', '');
  });

  await essaie('F. enchères : frais et heure', async () => {
    remettreBase(); remettreEbay();
    const fin = finDans(9);
    const r = await app({ action: 'encherefrais', itemId: '130000000001', duree: 7, fin, depart: '80', reserve: '110' });
    const v = r.journal.find((x) => x.appel === 'VerifyAddItem');
    dit(r.code === 200 && r.j.frais && r.j.frais.reserveC === 300 && r.j.frais.totalC === 335, 'les frais d’eBay sont lus AVANT, dont la réserve (3,00 €)', JSON.stringify(r.j.frais));
    dit(v && /<ListingType>Chinese<\/ListingType><ListingDuration>Days_7<\/ListingDuration>/.test(v.corps) && /<StartPrice currencyID="EUR">80\.00<\/StartPrice><ReservePrice currencyID="EUR">110\.00<\/ReservePrice>/.test(v.corps), 'le corps : enchère 7 j, départ 80 €, réserve 110 €', v && v.corps.slice(0, 600));
    const debut = balise(v && v.corps, 'ScheduleTime');
    dit(Date.parse(fin) - Date.parse(debut) === 7 * JOUR && r.j.fin === new Date(fin).toISOString(), 'début programmé = fin voulue − 7 jours : elle FINIT à l’heure choisie', debut + ' → ' + fin);
    dit(v && /<SKU>VRM-41<\/SKU>/.test(v.corps), 'le SKU VRM-41 est gardé : une vente retire les autres sites', '');
    dit(v && /<SellerReturnProfile><ReturnProfileID>6100000001/.test(v.corps) && !/ShippingProfile/.test(v.corps), 'sa politique de retour est gardée ; AUCUNE politique d’expédition recopiée', '');
    const r2 = await app({ action: 'encherefrais', itemId: '130000000001', duree: 7, fin: new Date(T0 + 7 * JOUR + 5 * 60000).toISOString(), depart: '80', reserve: '' });
    dit(r2.code === 400 && r2.j.reason === 'trop-tot' && !r2.journal.some((x) => x.appel === 'VerifyAddItem'), 'une fin qui demanderait un début passé ⇒ refusée (choisir un jour plus tard)', JSON.stringify(r2.j));
    const r3 = await app({ action: 'encherefrais', itemId: '130000000001', duree: 4, fin, depart: '80' });
    dit(r3.code === 400, 'durée 4 j (pas un choix d’eBay) ⇒ refusée', '');
  });

  await essaie('G. enchères : le lancement', async () => {
    remettreBase(); remettreEbay();
    const base = { action: 'encherelancer', itemId: '130000000001', duree: 7, fin: finDans(9), depart: '80', reserve: '110', fraisVusC: 335, uuid: uuid() };
    const r0 = await app(base);
    dit(r0.code === 400 && r0.j.reason === 'confirmation' && ecrits(r0.journal).length === 0, 'sans SON confirmé ⇒ rien terminé, rien créé', JSON.stringify(r0.j));
    const r1 = await app({ ...base, confirme: true, fraisVusC: 300 });
    dit(r1.code === 409 && r1.j.reason === 'frais' && ecrits(r1.journal).length === 0, 'frais plus chers que vus ⇒ 409, l’annonce fixe n’est PAS terminée', JSON.stringify(r1.j));
    const r2 = await app({ ...base, confirme: true, reserve: '70' });
    dit(r2.code === 400 && ecrits(r2.journal).length === 0, 'au lancement aussi : réserve sous le plancher ⇒ rien', '');
    const r3 = await app({ ...base, confirme: true });
    const ordre = r3.journal.map((x) => x.appel).filter((a) => ECRIT.includes(a));
    const add = r3.journal.find((x) => x.appel === 'AddItem');
    dit(r3.code === 200 && r3.j.ok && /^1300000009/.test(r3.j.itemId) && r3.j.termine === '130000000001', 'confirmé ⇒ l’enchère est créée, l’annonce fixe terminée', JSON.stringify(r3.j));
    dit(ordre.join(',') === 'EndFixedPriceItem,AddItem', 'ordre : l’annonce fixe TERMINÉE d’abord, PUIS l’enchère (jamais deux annonces de la paire)', ordre.join(','));
    dit(add && balise(add.corps, 'UUID') === base.uuid && /<SKU>VRM-41<\/SKU>/.test(add.corps), 'l’AddItem porte l’UUID (un second envoi ne crée pas deux enchères) et le SKU', '');
  });

  await essaie('H. la même garde sur les autres chemins', async () => {
    remettreBase(); remettreEbay();
    const item = { title: 'Paire inventée', categoryId: '15709', price: '60', conditionId: '3000', numero: '41', parametres: { format: 'enchere', dureeJours: 7, prixReserve: '75' } };
    for (const action of ['pubverify', 'programmer', 'publish']) {
      const r = await app({ action, item, confirme: true });
      dit(r.code === 400 && /plancher|mini/.test(r.j.reason || '') && r.journal.every((x) => !/Verify|Add/.test(x.appel)), `${action} : une enchère sous le plancher (départ 60 €, réserve 75 € < 80 €) ⇒ refusée avant eBay`, JSON.stringify(r.j).slice(0, 200));
    }
    const r2 = await app({ action: 'pubverify', item: { ...item, numero: '43' } });
    dit(r2.code === 400 && r2.j.reason === 'sans-plancher', 'enchère d’une paire sans plancher ⇒ refusée et dite', JSON.stringify(r2.j).slice(0, 200));
    const r3 = await app({ action: 'pubverify', item: { ...item, parametres: { format: 'fixe' } } });
    dit(!/plancher/.test(r3.j.reason || ''), 'un prix fixe ne passe pas par cette garde (rien ne change pour lui)', JSON.stringify(r3.j).slice(0, 200));
  });

  await essaie('I. §2.8', async () => {
    const livr = tousLesCorps.filter((c) => /<ShippingDetails>|<ShippingServiceCost|FreeShipping|ShippingProfileID|"shippingCost"|ShippingType/i.test(c));
    dit(tousLesCorps.length > 20 && livr.length === 0, 'AUCUN corps envoyé à eBay ne porte une livraison, un port ou « livraison gratuite »', livr[0] && livr[0].slice(0, 300));
  });

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
