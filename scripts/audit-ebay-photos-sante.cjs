// AUDIT : eBay — L'ORDRE DES PHOTOS et LA SANTÉ DE CHAQUE ANNONCE (9 déc., lot ebay-photos-sante).
// Exécute la VRAIE route `api/ebay.js` (§4.10) contre un FAUX eBay (le harnais de audit-ebay-photos-annonce.cjs),
// et les VRAIES règles pures (src/ebay/ordrePhotos.js, src/ebay/santeAnnonce.js). Données inventées.
//   node scripts/audit-ebay-photos-sante.cjs            (le dépôt)
//   node scripts/audit-ebay-photos-sante.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-photos-sante.cjs --avant    (origin/main doit rougir)
// On exige :
//   O1–O6 la route : « ordre seul » = mêmes photos, autre ordre, sur SON clic, relu avant « fait » ; tout ajout
//         ou retrait sous ce geste refusé avant eBay ; la santé lit les caractéristiques SANS comparables ;
//   R1–R2 l'ordre : glisser (la photo prise posée à la place visée), « ordre seul » strict ;
//   S0–S8 la santé : photos < 6, titre sur 80, caractéristiques demandées, description, prix vs SES ventes
//         seulement (identité de l'annonce vendue, EUR, 3 au moins), vues / observateurs s'ils sont lus ;
//         un fait pas lu ne pénalise JAMAIS ; aucun prix conseillé ;
//   U1–U7 l'écran : rang, flèches, glisser ; confirmation puis `ordreSeul` ; « fait » sur la liste relue ;
//         santé montée avec SES ventes ; chaque fait faible est un bouton ; textes par tr() en 5 langues.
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
const lit = (racine, f) => { const p = path.join(racine, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const mots = (s) => String(s).replace(/\{[^}]*\}/g, 'x').split(/\s+/).filter(Boolean).length;
async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  const ID1 = '110000000001';
  const ph = () => ITEMS[ID1].photos;

  // ── O : la route `photosannonce` avec `ordreSeul` (le VRAI api/ebay.js contre un faux eBay).
  await essai('O', async () => {
    const route = await charger(racine);
    remettre();
    const r1 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2, A1], ordreSeul: true, confirme: true });
    const c1 = (revisions().slice(-1)[0] || {}).corps || '';
    dit(r1.corps && r1.corps.ok === true && r1.corps.relu === true && JSON.stringify(ph()) === JSON.stringify([A2, A1]) && JSON.stringify(r1.corps.photos) === JSON.stringify([A2, A1]) && /<PictureDetails>/.test(c1) && !/Shipping|StartPrice|<Quantity>|ItemSpecifics/.test(c1),
      'O1. ordre seul : mêmes photos, nouvel ordre, envoyées seules puis RELUES chez eBay ⇒ « fait »', JSON.stringify([r1.corps, ph(), c1.slice(0, 120)]));
    remettre();
    const r2 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2], ordreSeul: true, confirme: true });
    dit(r2.corps && r2.corps.ok === false && r2.corps.reason === 'pas-que-ordre' && revisions().length === 0 && JSON.stringify(ph()) === JSON.stringify([A1, A2]), 'O2. ordre seul avec une photo retirée : refusé avant eBay', JSON.stringify(r2.corps));
    const r3 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2, A1, NEUVE], ordreSeul: true, confirme: true });
    dit(r3.corps && r3.corps.ok === false && r3.corps.reason === 'pas-que-ordre' && revisions().length === 0, 'O3. ordre seul avec une photo ajoutée : refusé avant eBay', JSON.stringify(r3.corps));
    const r3b = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2, A1], ordreSeul: true });
    dit(r3b.corps && r3b.corps.ok === false && revisions().length === 0, 'O4. ordre seul sans son clic (confirme) : rien n’est envoyé', JSON.stringify(r3b.corps));
    remettre(); EB.applique = false;
    const r4 = await route({ action: 'photosannonce', itemId: ID1, avant: [A1, A2], photos: [A2, A1], ordreSeul: true, confirme: true });
    dit(r4.corps && r4.corps.ok === false && r4.corps.reason === 'pas-relu', 'O5. eBay accepte sans appliquer l’ordre : « pas relu », jamais « fait »', JSON.stringify(r4.corps));
    remettre(); ITEMS[ID1].epid = '2254990123';   // un ePID : sans `sansComparables`, la route comparerait (Browse)
    const r5 = await route({ action: 'diagnostic', itemIds: [ID1], sansComparables: true });
    const browse = APPELS.filter((a) => /browse/.test(a.chemin || '')).length;
    const d5 = r5.corps && r5.corps.annonces && r5.corps.annonces[0];
    dit(r5.corps && r5.corps.ok === true && d5 && d5.propositions && d5.propositions.manque.length === 2 && browse === 0 && d5.comparables == null,
      'O6. la santé lit les caractéristiques demandées SANS jamais comparer aux annonces des autres', JSON.stringify({ browse, d5: d5 && { manque: d5.propositions && d5.propositions.manque, comp: d5.comparables } }));
  });

  // ── R : l'ordre (règle pure partagée app / route).
  await essai('R', async () => {
    const m = await import(pathToFileURL(path.join(racine, 'src', 'ebay', 'ordrePhotos.js')).href + '?t=' + Math.random());
    dit(JSON.stringify(m.deplacerVers(['a', 'b', 'c'], 0, 2)) === '["b","c","a"]' && JSON.stringify(m.deplacerVers(['a', 'b', 'c'], 2, 0)) === '["c","a","b"]' && JSON.stringify(m.deplacerVers(['a', 'b'], 0, 5)) === '["a","b"]',
      'R1. glisser : la photo prise est posée à la place visée');
    dit(m.ordreSeulChange(['a', 'b', 'c'], ['c', 'a', 'b']) && !m.ordreSeulChange(['a', 'b'], ['a', 'b']) && !m.ordreSeulChange(['a', 'b'], ['b']) && !m.ordreSeulChange(['a', 'b'], ['b', 'x']) && !m.ordreSeulChange(['a', 'b'], ['b', 'a', 'c']) && !m.ordreSeulChange(['a', 'a'], ['a', 'a']),
      'R2. « ordre seul » = mêmes photos, autre ordre (ni ajout, ni retrait, ni doublon)');
  });

  // ── S : la santé (règle pure), faits lus seulement.
  await essai('S', async () => {
    const m = await import(pathToFileURL(path.join(racine, 'src', 'ebay', 'santeAnnonce.js')).href + '?t=' + Math.random());
    const photos = (n) => Array.from({ length: n }, (_, i) => `https://i.ebayimg.com/p${i}.jpg`);
    const it = (o = {}) => ({ itemId: '1', title: 'x'.repeat(70), price: '100', currency: 'EUR', observateurs: 2, detail: { photos: photos(6), description: '<p>Bon état</p>', categoryId: '15709' }, ...o });
    const DIAG = { conformiteLue: true, propositions: { manque: [], suggestions: {} } };
    const s0 = m.santeAnnonce({ it: it(), diag: DIAG, trafic: { vues: 30 }, ventes: [90, 100, 110] });
    dit(s0.score === 100 && s0.lus === 6 && !s0.faibles.length, 'S0. une annonce complète, tous les faits lus : 100/100', JSON.stringify(s0));
    const s1 = m.santeAnnonce({ it: it({ detail: { photos: photos(5), description: 'ok' } }), diag: DIAG });
    const s1b = m.santeAnnonce({ it: it({ detail: { photos: photos(6), description: 'ok' } }), diag: DIAG });
    dit(s1.faits.photos.etat === 'faible' && s1.faits.photos.geste === 'photos' && s1b.faits.photos.etat === 'ok', 'S1. moins de 6 photos : faible, le geste ouvre les photos ; 6 : ok', JSON.stringify([s1.faits.photos, s1b.faits.photos]));
    const s2 = m.santeAnnonce({ it: it({ title: 'Lampe de bureau' }) });
    dit(s2.faits.titre.etat === 'faible' && s2.faits.titre.valeur === 15 && s2.faits.titre.geste === 'texte' && m.TITRE_MAX === 80 && m.santeAnnonce({ it: it({ title: 'y'.repeat(60) }) }).faits.titre.etat === 'ok', 'S2. titre court (15 signes sur 80) : faible, le geste ouvre le texte', JSON.stringify(s2.faits.titre));
    const a0 = m.santeAnnonce({ it: it(), diag: undefined }).faits.aspects, a1 = m.santeAnnonce({ it: it(), diag: null }).faits.aspects;
    const a2 = m.santeAnnonce({ it: it(), diag: { conformiteLue: true, propositions: { manque: ['Couleur', 'Matière'], suggestions: { Couleur: ['Blanc'] } } } }).faits.aspects;
    const a3 = m.santeAnnonce({ it: it(), diag: { conformiteLue: false, propositions: null } }).faits.aspects;
    dit(a0.etat === null && a0.valeur === undefined && a1.etat === null && a3.etat === null && a2.etat === 'faible' && a2.valeur === 2 && a2.geste === 'aspects', 'S3. caractéristiques : en cours / pas lues ⇒ ni pour ni contre ; 2 manquantes ⇒ faible', JSON.stringify([a0, a1, a2, a3]));
    const d0 = m.santeAnnonce({ it: it({ detail: { photos: photos(6), description: '  <br/> ' } }) }).faits.description;
    const d1 = m.santeAnnonce({ it: it({ detail: { photos: photos(6) } }) }).faits.description;
    dit(d0.etat === 'faible' && d0.geste === 'texte' && d1.etat === null, 'S4. description vide ⇒ faible ; description pas lue ⇒ « — »', JSON.stringify([d0, d1]));
    const p0 = m.santeAnnonce({ it: it({ price: '130' }), ventes: [100, 100] }).faits.prix;
    const p1 = m.santeAnnonce({ it: it({ price: '130' }), ventes: [95, 100, 105] }).faits.prix;
    const p2 = m.santeAnnonce({ it: it({ price: '120' }), ventes: [95, 100, 105] }).faits.prix;
    const p3 = m.santeAnnonce({ it: it({ price: '130', currency: 'USD' }), ventes: [95, 100, 105] }).faits.prix;
    const p4 = m.santeAnnonce({ it: it({ price: '130' }), ventes: null }).faits.prix;
    dit(p0.etat === null && p1.etat === 'faible' && p1.mediane === 100 && p1.geste === 'prix' && p2.etat === 'ok' && p3.etat === null && p4.etat === null, 'S5. prix comparé à SES ventes seulement (3 au moins, EUR) ; au-dessus de 125 % ⇒ faible', JSON.stringify([p0, p1, p2, p3, p4]));
    dit(!/conseil|suggere|propose|recommand/i.test(JSON.stringify(m.santeAnnonce({ it: it({ price: '130' }), ventes: [95, 100, 105] }))), 'S5b. aucun « prix conseillé » : la règle ne produit aucun prix à poser');
    const i0 = m.santeAnnonce({ it: it({ observateurs: null }) }).faits.interet;
    const i1 = m.santeAnnonce({ it: it({ observateurs: 0 }), trafic: { vues: 3 } }).faits.interet;
    const i2 = m.santeAnnonce({ it: it({ observateurs: 0 }), trafic: null }).faits.interet;
    const i3 = m.santeAnnonce({ it: it({ observateurs: 1 }), trafic: null }).faits.interet;
    dit(i0.etat === null && i1.etat === 'faible' && i2.etat === null && i3.etat === 'ok', 'S6. intérêt : vues et observateurs s’ils sont lus ; 0 observateur sans vues lues ⇒ « — »', JSON.stringify([i0, i1, i2, i3]));
    const vide = m.santeAnnonce({ it: { itemId: '1' } });
    const seul = m.santeAnnonce({ it: { itemId: '1', detail: { photos: photos(7) } } });
    dit(vide.score === null && vide.lus === 0 && seul.score === 100 && seul.lus === 1, 'S7. un fait PAS LU ne pénalise pas : rien lu ⇒ « — » ; une seule photo-fait lue et bonne ⇒ 100 sur 1 fait', JSON.stringify([vide.score, seul.score, seul.lus]));
    const annonces = [{ itemId: '501', detail: { categoryId: '15709' } }, { itemId: '502', detail: { categoryId: '999' } }];
    const cmd = [
      { lineItems: [{ legacyItemId: '501', title: 'Même titre', lineItemCost: { value: '100.00', currency: 'EUR' }, quantity: 1 }] },
      { lineItems: [{ legacyItemId: '501', lineItemCost: { value: '180.00', currency: 'EUR' }, quantity: 2 }] },
      { lineItems: [{ legacyItemId: '777', title: 'Même titre', lineItemCost: { value: '50.00', currency: 'EUR' }, quantity: 1 }] },
      { cancelStatus: { cancelState: 'CANCELED' }, lineItems: [{ legacyItemId: '501', lineItemCost: { value: '10.00', currency: 'EUR' } }] },
      { lineItems: [{ legacyItemId: '501', lineItemCost: { value: '80.00', currency: 'GBP' } }] },
      { lineItems: [{ legacyItemId: '502', lineItemCost: { value: '20.00', currency: 'EUR' } }] },
    ];
    const v = m.ventesParCategorie(cmd, annonces);
    dit(JSON.stringify(v.get('15709')) === '[100,90]' && JSON.stringify(v.get('999')) === '[20]' && v.size === 2, 'S8. SES ventes par catégorie : par le n° de l’annonce vendue (jamais le titre), annulée et autre devise écartées, quantité divisée', JSON.stringify([...v]));
  });

  // ── U : l'écran branche les règles.
  await essai('U', async () => {
    const P = sansCommentaires(lit(racine, 'src/ebay/PhotosAnnonce.jsx'));
    const S = sansCommentaires(lit(racine, 'src/ebay/SanteAnnonce.jsx'));
    const E = sansCommentaires(lit(racine, 'src/ecrans/Ebay.jsx'));
    const iConf = P.indexOf('await confirm('), iApp = P.indexOf("action: 'photosannonce'");
    dit(/data-ebay-photo-monter/.test(P) && /data-ebay-photo-descendre/.test(P) && /draggable=\{/.test(P) && /onDrop=/.test(P) && /deplacerVers\(/.test(P) && /data-ebay-photo-rang/.test(P),
      'U1. la fiche Photos : rang affiché, flèches ↑ ↓ et glisser-déposer');
    dit(iConf > 0 && iApp > iConf && /ordreSeul \? \{ ordreSeul: true \}/.test(P) && /ordreSeulChange\(vues, liste\)/.test(P) && /j\.relu === true/.test(P) && /!photosChangees\(j\.photos, liste\)/.test(P),
      'U2. « Appliquer sur eBay » : après SA confirmation, `ordreSeul` seulement si seul l’ordre change, « fait » sur la liste RELUE');
    dit(/<SanteAnnonceEbay /.test(E) && /ventesCat=\{/.test(E) && /ventesParCategorie\(commandes, items\)/.test(E), 'U3. la fiche d’une annonce eBay monte sa santé, avec SES ventes par catégorie');
    const iConfS = S.indexOf('await confirm('), iAsp = S.indexOf("action: 'corrigeraspects'");
    dit(/action: 'diagnostic', itemIds: \[k\], sansComparables: true/.test(S) && /action: 'trafic'/.test(S) && /data-ebay-sante-geste=\{k\}/.test(S) && /faible \?/.test(S) && iConfS > 0 && iAsp > iConfS,
      'U4. santé : lectures sans comparables, chaque fait faible est un bouton, l’ajout d’une caractéristique après SA confirmation');
    const fr = lit(racine, 'src/i18n/langues/fr/ebayPhotosSante.js');
    const cles = (t) => [...t.matchAll(/^\s*"([^"]+)":/gm)].map((x) => x[1]).filter((k) => !/^(one|other)$/.test(k)).sort().join(',');
    const memes = ['en', 'es', 'it', 'de'].every((l) => cles(lit(racine, `src/i18n/langues/${l}/ebayPhotosSante.js`)) === cles(fr));
    const branches = ['fr', 'en', 'es', 'it', 'de'].every((l) => /ecran_ebay_photos_sante/.test(lit(racine, `src/i18n/langues/${l}.js`)));
    const valeurs = [...fr.matchAll(/:\s*"([^"]*)"/g)].map((x) => x[1]).filter((v) => !/\\n/.test(v));
    const longs = valeurs.filter((v) => mots(v) > 8);
    dit(fr && memes && branches && !longs.length && !/paire|pointure|chaussure|sneaker|basket/i.test(fr), 'U5. textes par tr() en 5 langues, ≤ 8 mots, aucun vocabulaire d’un seul métier', JSON.stringify({ memes, branches, longs }));
    const tous = [P, S].join('\n');
    const nus = [...tous.matchAll(/>([^<>{}\n]*[A-Za-zÀ-ÿ]{3,}[^<>{}\n]*)</g)].map((x) => x[1].trim()).filter(Boolean);
    dit(!nus.length, 'U6. aucun texte visible écrit en dur dans les deux composants', JSON.stringify(nus.slice(0, 4)));
    dit(/id: 'ebay-photos-sante'/.test(lit(racine, 'src/nouveautes.js')), 'U7. « Quoi de neuf » a sa ligne');
  });
  return { ko, out };
}
const MUTATIONS = {
  'ordre-sans-garde': ['api/_lib/ebay-gestes.js', "    if (b.ordreSeul === true && !ordreSeulChange(j0.avant, j0.photos)) return", '    if (false) return'],
  'ensemble-laxiste': ['src/ebay/ordrePhotos.js', '  for (const u of sa) if (!sb.has(u)) return false;', ''],
  'glisser-echange': ['src/ebay/ordrePhotos.js', '  const [x] = a.splice(de, 1);\n  a.splice(vers, 0, x);', '  [a[de], a[vers]] = [a[vers], a[de]];'],
  'diag-comparables': ['api/_lib/ebay-gestes.js', "const q = b.sansComparables === true ? null : requeteComparables(ann, mk());", 'const q = requeteComparables(ann, mk());'],
  'seuil-photos': ['src/ebay/santeAnnonce.js', 'export const PHOTOS_BIEN = 6;', 'export const PHOTOS_BIEN = 4;'],
  'seuil-titre': ['src/ebay/santeAnnonce.js', 'export const TITRE_BIEN = 60;', 'export const TITRE_BIEN = 10;'],
  'photos-pas-lues-penalisees': ['src/ebay/santeAnnonce.js', "f.photos = nPh == null ? { etat: null, valeur: null }", "f.photos = nPh == null ? { etat: 'faible', valeur: null }"],
  'aspects-pas-lus-penalises': ['src/ebay/santeAnnonce.js', "    : !p || !Array.isArray(p.manque) ? { etat: null, valeur: null }", "    : !p || !Array.isArray(p.manque) ? { etat: 'faible', valeur: null }"],
  'interet-pas-lu-penalise': ['src/ebay/santeAnnonce.js', ": vues != null ? { etat: 'faible', observateurs: obs, vues } : { etat: null, observateurs: obs, vues };", ": { etat: 'faible', observateurs: obs, vues };"],
  'score-sur-tout': ['src/ebay/santeAnnonce.js', '  const lus = FAITS.filter((k) => f[k].etat);', '  const lus = FAITS.filter((k) => f[k].etat || true);'],
  'ventes-min-1': ['src/ebay/santeAnnonce.js', 'export const VENTES_MIN = 3;', 'export const VENTES_MIN = 1;'],
  'ventes-par-ressemblance': ['src/ebay/ventesCategorie.js', "      const c = cat.get(String((l && l.legacyItemId) || ''));", "      const c = cat.get(String((l && l.legacyItemId) || '')) || [...cat.values()][0];"],
  'ventes-autre-devise': ['src/ebay/ventesCategorie.js', "if (!c || !m || m.currency !== 'EUR') continue;", 'if (!c || !m) continue;'],
  'fait-sans-relecture': ['src/ebay/PhotosAnnonce.jsx', 'j.relu === true && ', ''],
  'ordre-seul-jamais-envoye': ['src/ebay/PhotosAnnonce.jsx', "...(ordreSeul ? { ordreSeul: true } : {}), ", ''],
  'sans-fleches': ['src/ebay/PhotosAnnonce.jsx', 'data-ebay-photo-monter={i}', 'data-x={i}'],
  'sante-avec-comparables': ['src/ebay/SanteAnnonce.jsx', 'sansComparables: true, ', ''],
  'faible-sans-geste': ['src/ebay/SanteAnnonce.jsx', 'data-ebay-sante-geste={k}', 'data-x={k}'],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-photos-sante-'));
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
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-photos-sante-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', 'origin/main', 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const nettoyer = (d) => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} };
(async () => {
  if (process.argv.includes('--avant')) { const d = arbreAvant(); const { ko, out } = await verifier(d); if (!process.env.AVANT) nettoyer(d); out.forEach((l) => console.log(l)); console.log(`\norigin/main : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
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
    nettoyer(d);
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
