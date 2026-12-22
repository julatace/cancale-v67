// AUDIT : les PHOTOS d'une annonce eBay en ligne (4 déc., lot ebay-complet F2 — « tout gérer eBay dans VRM
// sans ouvrir eBay »). Exécute la VRAIE route `api/ebay.js` (§4.10) contre un FAUX eBay qui garde l'état d'une
// annonce et l'applique comme eBay (ReviseItem remplace l'ensemble des photos fournies). Données inventées.
//   node scripts/audit-ebay-photos-annonce.cjs            (le dépôt)
//   node scripts/audit-ebay-photos-annonce.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-photos-annonce.cjs --avant    (origin/main doit rougir)
// On exige :
//   P1 sans son clic (confirme) ⇒ rien envoyé ;  P2 la liste vue n'est plus celle d'eBay ⇒ rien ;
//   P3 retirer + mettre en premier : la liste ENTIÈRE part dans l'ordre, relue ⇒ « fait » ;
//   P4 une photo neuve hébergée chez eBay (i.ebayimg.com) s'ajoute ; P5 une adresse neuve quelconque ⇒ rien ;
//   P6 zéro photo ⇒ rien ; P7 25 photos ⇒ rien ; P8 doublon ⇒ rien ; P9 inchangé ⇒ rien ;
//   P10 eBay accepte sans appliquer ⇒ « pas relu », jamais « fait » ; P11 annonce terminée ⇒ rien ;
//   P12 réponse illisible d'eBay ⇒ « incertain » ; P13 journalisé (« Ce que VRM a fait ») ;
//   P14 §2.8 : la révision ne touche ni livraison ni prix ; P15 la fiche de l'app branche le geste
//   (src/ebay/PhotosAnnonce.jsx : `photosannonce` avec `avant` + `photos` + `confirme`, derrière confirm) ;
//   P16 les gestes purs (en premier, retirer — jamais la dernière).
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;

let ROWS = {}, ECRITS = [], APPELS = [], EB = {}, ITEMS = {}, OFFRES = {};
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
  };
  ITEMS = {
    '110000000001': { titre: 'Nike Air Max 90 blanche', specs: { Marque: ['Nike'], 'Modèle': ['Air Max 90'] }, photos: ['https://i.ebayimg.com/a1.jpg', 'https://i.ebayimg.com/a2.jpg'], prix: '120.00', cat: '15709', etat: '3000', epid: '' },
    '110000000002': { titre: 'Adidas Samba', specs: { Marque: ['Adidas'], 'Modèle': ['Samba'], Pointure: ['42'] }, photos: ['https://i.ebayimg.com/b1.jpg', 'https://i.ebayimg.com/b2.jpg', 'https://i.ebayimg.com/b3.jpg', 'https://i.ebayimg.com/b4.jpg', 'https://i.ebayimg.com/b5.jpg'], prix: '80.00', cat: '15709', etat: '3000', epid: '' },
  };
  OFFRES = { '7001': { itemId: '110000000002', prix: '70.00', status: 'Pending' } };
  ECRITS = []; APPELS = [];
  EB = { applique: true, offreApplique: true, comparables: 'ok' };
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const itemXml = (id) => { const it = ITEMS[id]; if (!it) return ''; return `<Item><ItemID>${id}</ItemID><Title>${esc(it.titre)}</Title><ListingType>FixedPriceItem</ListingType><PrimaryCategory><CategoryID>${it.cat}</CategoryID></PrimaryCategory><ConditionID>${it.etat}</ConditionID><SellingStatus><CurrentPrice currencyID="EUR">${it.prix}</CurrentPrice><ListingStatus>${it.statut || "Active"}</ListingStatus></SellingStatus><PictureDetails>${it.photos.map((u) => `<PictureURL>${esc(u)}</PictureURL>`).join('')}</PictureDetails>${it.epid ? `<ProductListingDetails><ProductReferenceID>${it.epid}</ProductReferenceID></ProductListingDetails>` : ''}<ItemSpecifics>${Object.entries(it.specs).map(([n, vs]) => `<NameValueList><Name>${esc(n)}</Name>${vs.map((v) => `<Value>${esc(v)}</Value>`).join('')}</NameValueList>`).join('')}</ItemSpecifics></Item>`; };
const VIOL = { ASPECTS_ADOPTION: { listingViolations: [{ complianceType: 'ASPECTS_ADOPTION', listingId: '110000000001', violations: [{ reasonCode: 'MISSING_OR_INVALID_REQUIRED_ASPECTS', violationData: [{ name: 'MISSING_ASPECT', value: 'Pointure' }, { name: 'MISSING_ASPECT', value: 'Couleur' }], correctiveRecommendations: { aspectRecommendations: [{ localizedAspectName: 'Pointure', suggestedValues: ['42'] }, { localizedAspectName: 'Couleur', suggestedValues: ['Blanc', 'Gris'] }] } }] }] },
  PRODUCT_ADOPTION: { listingViolations: [{ complianceType: 'PRODUCT_ADOPTION', listingId: '110000000001', violations: [{ reasonCode: 'PRODUCT_ADOPTION', correctiveRecommendations: { productRecommendation: { epid: '2254990123' } } }] }] } };
const COMP = (n, prix) => ({ total: n + 2, itemSummaries: [
  ...Array.from({ length: n }, (_, i) => ({ itemId: `v1|1200000000${i}|0`, legacyItemId: `1200000000${i}`, price: { value: String(prix[i % prix.length]), currency: 'EUR' } })),
  { itemId: 'v1|110000000002|0', legacyItemId: '110000000002', price: { value: '120.00', currency: 'EUR' } },   // la sienne : exclue
  { itemId: 'v1|1300|0', legacyItemId: '1300', price: { value: '10.00', currency: 'GBP' } },                     // autre devise : exclue
] });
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
    if (nom === 'GetItem') return ITEMS[id] ? xml(`<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${itemXml(id)}</GetItemResponse>`) : xml('<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><ShortMessage>x</ShortMessage><LongMessage>Item not found</LongMessage><ErrorCode>17</ErrorCode><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification></Errors></GetItemResponse>');
    if (nom === 'ReviseItem') {
      if (EB.illisible) return new Response('<html>passerelle</html>', { status: 200 });
      const it = ITEMS[id];
      if (it && EB.applique) {
        const sp = /<ItemSpecifics>([\s\S]*?)<\/ItemSpecifics>/.exec(corps);
        if (sp) { const specs = {}; for (const m of sp[1].matchAll(/<NameValueList><Name>([\s\S]*?)<\/Name>([\s\S]*?)<\/NameValueList>/g)) specs[dexml(m[1])] = [...m[2].matchAll(/<Value>([\s\S]*?)<\/Value>/g)].map((x) => dexml(x[1])); it.specs = specs; }
        const pd = /<PictureDetails>([\s\S]*?)<\/PictureDetails>/.exec(corps);
        if (pd) it.photos = [...pd[1].matchAll(/<PictureURL>([\s\S]*?)<\/PictureURL>/g)].map((x) => dexml(x[1]));
        const ep = /<ProductReferenceID>(\d+)<\/ProductReferenceID>/.exec(corps);
        if (ep) it.epid = ep[1];
      }
      return xml(`<ReviseItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>${id}</ItemID></ReviseItemResponse>`);
    }
    if (nom === 'GetBestOffers') {
      const oid = (/<BestOfferID>(\d+)<\/BestOfferID>/.exec(corps) || [])[1];
      const os_ = Object.entries(OFFRES).filter(([k]) => !oid || k === oid);
      return xml(`<GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemBestOffersArray>${os_.map(([k, o]) => `<ItemBestOffers><Item><ItemID>${o.itemId}</ItemID><Title>x</Title></Item><BestOffers><BestOffer><BestOfferID>${k}</BestOfferID><Price currencyID="EUR">${o.prix}</Price><Status>${o.status}</Status><Quantity>1</Quantity></BestOffer></BestOffers></ItemBestOffers>`).join('')}</ItemBestOffersArray></GetBestOffersResponse>`);
    }
    if (nom === 'RespondToBestOffer') {
      const oid = (/<BestOfferID>(\d+)<\/BestOfferID>/.exec(corps) || [])[1], act = (/<Action>(\w+)<\/Action>/.exec(corps) || [])[1];
      if (OFFRES[oid] && EB.offreApplique) OFFRES[oid].status = act === 'Accept' ? 'Accepted' : act === 'Decline' ? 'Declined' : 'Countered';
      return xml('<RespondToBestOfferResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></RespondToBestOfferResponse>');
    }
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    APPELS.push({ hote: new URL(u).host, chemin: new URL(u).pathname, requete: ud.split('?')[1] || '', methode: opts.method || 'GET', jeton: String(h.Authorization || '') });
    if (u.includes('/sell/compliance/v1/listing_violation?')) {
      const t = (/compliance_type=(\w+)/.exec(u) || [])[1], lid = (/listing_id=(\d+)/.exec(u) || [])[1];
      const v = VIOL[t]; const l = v ? v.listingViolations.filter((x) => !lid || x.listingId === lid) : [];
      return l.length ? json({ total: l.length, listingViolations: l }) : new Response(null, { status: 204 });
    }
    if (u.includes('/buy/browse/v1/item_summary/search')) {
      if (EB.comparables === 'peu') return json(COMP(3, [60, 62, 64]));
      return json(COMP(8, [70, 72, 75, 78, 80, 82, 85, 90]));
    }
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


const A1 = 'https://i.ebayimg.com/a1.jpg', A2 = 'https://i.ebayimg.com/a2.jpg', NEUVE = 'https://i.ebayimg.com/images/g/neuve/s-l1600.jpg';
async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  let route; try { route = await charger(racine); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  const ID1 = '110000000001';
  const ph = () => ITEMS[ID1].photos;

  await essai('P', async () => {
    remettre();
    const r0 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2] });
    dit(r0.corps && r0.corps.ok === false && revisions().length === 0 && ph().length === 2, 'P1. sans son clic (confirme) : rien n’est envoyé', JSON.stringify(r0.corps));
    const r1 = await route({ action: 'photosannonce', itemId: ID1, avant: [A2, A1], photos: [A1], confirme: true });
    dit(r1.corps && r1.corps.ok === false && r1.corps.reason === 'photos-changees' && revisions().length === 0, 'P2. la liste vue (ordre compris) n’est plus celle d’eBay : rien n’est envoyé', JSON.stringify(r1.corps));
    const r2 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2], confirme: true });
    dit(r2.corps && r2.corps.ok === true && r2.corps.relu === true && JSON.stringify(ph()) === JSON.stringify([A2]) && JSON.stringify(r2.corps.photos) === JSON.stringify([A2]), 'P3. A1 retirée : la liste entière part, relue chez eBay ⇒ « fait »', JSON.stringify([r2.corps, ph()]));
    remettre();
    const r3 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [NEUVE, A1, A2], confirme: true });
    dit(r3.corps && r3.corps.ok === true && JSON.stringify(ph()) === JSON.stringify([NEUVE, A1, A2]), 'P4. une photo hébergée chez eBay ajoutée EN PREMIER (couverture), les autres gardées', JSON.stringify([r3.corps, ph()]));
    remettre();
    const r4 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A1, A2, 'https://pirate.example.com/x.jpg'], confirme: true });
    dit(r4.corps && r4.corps.ok === false && r4.corps.reason === 'adresse' && revisions().length === 0, 'P5. une adresse neuve hors de l’hébergement d’eBay : rien n’est envoyé', JSON.stringify(r4.corps));
    const r5 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [], confirme: true });
    dit(r5.corps && r5.corps.ok === false && r5.corps.reason === 'aucune' && revisions().length === 0, 'P6. aucune photo : refusé (une annonce garde au moins une photo)', JSON.stringify(r5.corps));
    const trop = Array.from({ length: 25 }, (_, i) => `https://i.ebayimg.com/t${i}.jpg`);
    const r6 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: trop, confirme: true });
    dit(r6.corps && r6.corps.ok === false && r6.corps.reason === 'trop' && revisions().length === 0, 'P7. 25 photos : refusé (eBay en prend 24)', JSON.stringify(r6.corps));
    const r7 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A1, A1], confirme: true });
    dit(r7.corps && r7.corps.ok === false && r7.corps.reason === 'double' && revisions().length === 0, 'P8. la même photo deux fois : refusé', JSON.stringify(r7.corps));
    const r8 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A1, A2], confirme: true });
    dit(r8.corps && r8.corps.ok === false && r8.corps.reason === 'inchange' && revisions().length === 0, 'P9. rien de changé : rien n’est envoyé', JSON.stringify(r8.corps));
    remettre(); EB.applique = false;
    const r9 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2, A1], confirme: true });
    dit(r9.corps && r9.corps.ok === false && r9.corps.reason === 'pas-relu' && revisions().length === 1, 'P10. eBay accepte sans appliquer : « pas relu », jamais « fait »', JSON.stringify(r9.corps));
    remettre(); ITEMS[ID1].statut = 'Completed';
    const r10 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2], confirme: true });
    dit(r10.corps && r10.corps.ok === false && r10.corps.reason === 'pas-en-ligne' && revisions().length === 0, 'P11. annonce terminée : rien n’est envoyé', JSON.stringify(r10.corps));
    remettre(); EB.illisible = true;
    const r11 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2], confirme: true });
    dit(r11.corps && r11.corps.ok === false && r11.corps.reason === 'incertain', 'P12. réponse illisible d’eBay : « incertain » (regarder avant de recommencer)', JSON.stringify(r11.corps));
    remettre();
    await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2], confirme: true });
    const j = Object.entries(ROWS).filter(([k]) => /^ebay_agent_journal/.test(k)).map(([, v]) => JSON.stringify(v)).join(' ');
    dit(/photosannonce/.test(j), 'P13. le geste est noté dans le journal (« Ce que VRM a fait »)', j.slice(0, 200));
    const c = (revisions().slice(-1)[0] || {}).corps || '';
    dit(c && /<PictureDetails>/.test(c) && !/Shipping|FreeShipping|StartPrice|<Quantity>/.test(c), 'P14. §2.8 : la révision ne porte que les photos (ni livraison, ni prix, ni stock)', c.slice(0, 200));
  });

  await essai('U', async () => {
    const f = path.join(racine, 'src', 'ebay', 'PhotosAnnonce.jsx');
    const src = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\/\/[^\n]*/g, '') : '';
    const e = fs.existsSync(path.join(racine, 'src', 'ecrans', 'Ebay.jsx')) ? fs.readFileSync(path.join(racine, 'src', 'ecrans', 'Ebay.jsx'), 'utf8') : '';
    const iConf = src.indexOf('await confirm('), iApp = src.indexOf("action: 'photosannonce'");
    dit(iApp > 0 && iConf > 0 && iConf < iApp && /avant: vues/.test(src) && /photos: liste/.test(src) && /confirme: true/.test(src.slice(iApp, iApp + 200)), 'P15a. la fiche envoie `photosannonce` (liste vue + liste voulue) seulement après la confirmation');
    dit(/<PhotosAnnonceEbay /.test(e) && /data-ebay-photos-ouvrir/.test(e), 'P15b. la fiche d’une annonce eBay monte le geste « Photos »');
    if (!src) return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'photos-pur-'));
    const pur = src.split('export function PhotosAnnonceEbay')[0].replace(/^import[^\n]*\n/gm, '');
    fs.writeFileSync(path.join(tmp, 'p.mjs'), pur);
    const m = await import(pathToFileURL(path.join(tmp, 'p.mjs')).href);
    dit(JSON.stringify(m.premierPhoto(['a', 'b', 'c'], 2)) === '["c","a","b"]' && JSON.stringify(m.retirerPhoto(['a', 'b'], 0)) === '["b"]' && JSON.stringify(m.retirerPhoto(['a'], 0)) === '["a"]' && m.photosChangees(['a', 'b'], ['b', 'a']) && !m.photosChangees(['a'], ['a']), 'P16. gestes purs : en premier, retirer (jamais la dernière), changement d’ordre vu');
  });
  return { ko, out };
}
const MUTATIONS = {
  'sans-liste-vue': ['api/_lib/ebay-gestes.js', "    if (!memesPhotos(avant.photos, j0.avant)) return", '    if (false) return'],
  'adresse-libre': ['api/_lib/ebay-gestes.js', "  if (vo.some((u) => !av.includes(u) && !URL_PHOTO_EBAY.test(u)))", '  if (false)'],
  'zero-photo': ['api/_lib/ebay-gestes.js', "  if (!Array.isArray(voulues) || !vo.length) return", '  if (!Array.isArray(voulues)) return'],
  'sans-relecture': ['api/_lib/ebay-gestes.js', "    if (!apres || !memesPhotos(apres.photos, j0.photos)) return", '    if (!apres) return'],
  'sans-clic': ['api/_lib/ebay-gestes.js', "    if (b.confirme !== true) return echec(\"Confirme le changement des photos", "    if (false) return echec(\"Confirme le changement des photos"],
  'derniere-retiree': ['src/ebay/PhotosAnnonce.jsx', 'if (a.length <= 1 || i < 0', 'if (i < 0'],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-photos-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
  fs.writeFileSync(p, t.replace(a, b));
  return d;
}
function arbreAvant() {
  if (process.env.AVANT) return process.env.AVANT;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-photos-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', 'origin/main', 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) { const { ko, out } = await verifier(arbreAvant()); out.forEach((l) => console.log(l)); console.log(`\norigin/main : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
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
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
