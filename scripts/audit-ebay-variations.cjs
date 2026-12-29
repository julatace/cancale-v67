// ════════════════════════════════════════════════════════════════════════════
// AUDIT — eBay : UNE ANNONCE, PLUSIEURS VARIANTES · PLUSIEURS EXEMPLAIRES (9 déc., lot ebay-variations-quantite)
//   node scripts/audit-ebay-variations.cjs              (règles + routes + mutations)
//   node scripts/audit-ebay-variations.cjs --sans-mutations
//   node scripts/audit-ebay-variations.cjs --mutation=NOM
// Formes servies : celles de la DOCUMENTATION d'eBay (Trading AddFixedPriceItem <Variations>, GetItem
// <Variations>/<SellingStatus>, ReviseInventoryStatus ItemID+SKU) — rien de mesuré sur un compte ;
// données INVENTÉES, aucune ligne en base, aucun réseau.
//   V · la règle pure (api/_lib/ebay-variations.js) : chaque variante = le SKU de SON N°, jamais celui
//       envoyé par le navigateur ; deux N° pareils, deux valeurs pareilles, un N° absent ⇒ rien ne part ;
//       50 articles identiques : la vente du N°37 ne désigne que la variante du N°37.
//   A · l'écran (src/ebayVariations.js) : les brouillons COCHÉS, chacun son N° ; catégorie ou compte
//       différents, rien qui change ⇒ dit, rien ne part ; le stock « pas su » vaut null, jamais 0.
//   P · la VRAIE route api/ebay.js (faux eBay) : `variantesverif` émet <Variations> (un SKU par
//       variante, quantité 1, aucun SKU ni prix d'annonce, aucune livraison, jamais « gratuite ») ;
//       `variantespublier` exige la confirmation et refuse un N° déjà en vente EN VARIANTE ailleurs ;
//       `publish` d'un N° déjà variante refusé ; `quantiteslire` rend « pas su » sur une lecture ratée.
//   R · la VRAIE `retirerEbayServeur` : vendue ailleurs ⇒ la VARIANTE à 0 (relue), jamais l'annonce
//       entière ; un exemplaire d'un lot ⇒ − 1, une fois par vente ; une lecture ratée ⇒ rien.
// Mutations (copie de l'arbre, l'audit relancé DEPUIS elle, doit sortir ROUGE) :
//   identite (deux variantes au même N° acceptées) · navigateur (le SKU lu du navigateur) ·
//   deja (« déjà en vente » ne voit plus les variantes) · entiere (retrait : l'annonce entière terminée) ·
//   lecture (variante au stock pas lu mise à 0 quand même) · double (le même e-mail baisse deux fois) ·
//   survente (la relecture après baisse ignorée) · ecran (l'écran prend le N° du 1er brouillon pour tous)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const imp = (p) => import(pathToFileURL(path.join(RACINE, p)).href);

const MUTATIONS = {
  identite: ['api/_lib/ebay-variations.js', "    if (numeros.has(num)) return { ok: false, raison: 'numero-double' };", ''],
  navigateur: ['api/_lib/ebay-variations.js', '    const sku = skuDeNumero(x && x.numero);', '    const sku = (x && x.sku) || skuDeNumero(x && x.numero);'],
  // (10 déc., fusion avec les lots) les N° d'une annonce = son SKU, ceux d'un lot, ET ceux de ses variantes.
  deja: ['api/ebay.js', ",...skusDeVariantes(x).map((s)=>numeroExterne(numDeSku(s),x.itemId,'ebayAnnonces',null,mk))].filter(Boolean);", '].filter(Boolean);'],
  entiere: ['api/_lib/ebay-retrait-serveur.js', '    if (f.variante || variantes) {', '    if (false) {'],
  lecture: ['api/_lib/ebay-variations.js', "  if (v.dispo == null) return { raison: 'sku-pas-su' };", ''],
  double: ['api/_lib/ebay-retrait-serveur.js', 'dejaComptee = l.some((x) => x && x.itemId === f.itemId && x.cleVente === cleVente) || !!(dj && dj.reserves && dj.reserves[cleR]);', 'dejaComptee = false;'],
  // (29 déc., revue eBay) un refus clair d'eBay lève la réservation ; une baisse pas confirmée n'entre jamais au journal.
  refusGarde: ['api/_lib/ebay-retrait-serveur.js', "if (!w.ok) { await deps.modifierDonnee(ligneJ, owner, reserver(null));", "if (!w.ok) { await deps.modifierDonnee(ligneJ, owner, reserver('incertain'));"],
  journalAvant: ['api/_lib/ebay-retrait-serveur.js', "return reserver('en-cours')(dj); });", "return { ...reserver('en-cours')(dj), items: [entreeQ, ...l].slice(0, 50) }; });"],
  survente: ['api/_lib/ebay-retrait-serveur.js', '        if (!apres || apres.dispo == null || apres.dispo > dq.vers) {', '        if (false) {'],
  ecran: ['src/ebayVariations.js', "  const lignes = items.map(({ d, it }) => ({ id: d.id, numero: str(it.numero),", "  const lignes = items.map(({ d, it }) => ({ id: d.id, numero: str(items[0].it.numero),"],
};

// ── Formes d'eBay (documentation) ─────────────────────────────────────────────
const variationXml = (sku, valeur, q, vendus) => `<Variation><SKU>${sku}</SKU><StartPrice currencyID="EUR">30.00</StartPrice><Quantity>${q}</Quantity>`
  + `<VariationSpecifics><NameValueList><Name>Taille</Name><Value>${valeur}</Value></NameValueList></VariationSpecifics>`
  + (vendus == null ? '' : `<SellingStatus><QuantitySold>${vendus}</QuantitySold></SellingStatus>`) + '</Variation>';
const itemGet = (it) => `<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><Item><ItemID>${it.id}</ItemID>${it.sku ? `<SKU>${it.sku}</SKU>` : ''}`
  + `<ListingDetails><StartTime>${it.debut}</StartTime></ListingDetails>${it.quantite == null ? '' : `<Quantity>${it.quantite}</Quantity>`}`
  + `<SellingStatus>${it.vendus == null ? '' : `<QuantitySold>${it.vendus}</QuantitySold>`}<ListingStatus>${it.statut || 'Active'}</ListingStatus></SellingStatus>`
  + (it.variantes ? '<Variations>' + it.variantes.map((v) => variationXml(v.sku, v.valeur, v.quantite, v.vendus)).join('') + '</Variations>' : '') + '</Item></GetItemResponse>';

async function sectionV() {
  const V = await imp('api/_lib/ebay-variations.js');
  const p = V.preparerVariations({ nom: 'Taille', liste: [{ numero: '036', valeur: 'S', prix: '30' }, { numero: '37', valeur: 'M', prix: '30,5', sku: 'VRM-99' }, { numero: 'b12', valeur: 'L', prix: 31 }] });
  dit(p.ok && p.variantes.map((v) => v.sku).join() === 'VRM-36,VRM-37,VRM-B12' && p.variantes[1].prix === '30.50', 'V1 chaque variante porte le SKU de SON N° (« 036 » = 36, « b12 » = B12), jamais celui du navigateur (VRM-99 ignoré)', JSON.stringify(p.variantes || p));
  const r = (liste, nom = 'Taille') => V.preparerVariations({ nom, liste }).raison;
  dit(r([{ numero: '37', valeur: 'S', prix: '30' }, { numero: '037', valeur: 'M', prix: '30' }]) === 'numero-double', 'V2 deux variantes au même N° (« 37 » et « 037 ») ⇒ rien ne part');
  dit(r([{ numero: '', valeur: 'S', prix: '30' }, { numero: '38', valeur: 'M', prix: '30' }]) === 'numero' && r([{ numero: '37 ', valeur: 'S', prix: '30' }, { numero: '38', valeur: 's', prix: '30' }]) === 'valeur-double'
    && r([{ numero: '37', valeur: 'S', prix: '30' }]) === 'trop-peu' && r([{ numero: '37', valeur: 'S', prix: '1.250' }, { numero: '38', valeur: 'M', prix: '30' }]) === 'prix' && r([{ numero: '37', valeur: 'S', prix: '3' }, { numero: '38', valeur: 'M', prix: '3' }], '') === 'nom',
    'V3 sans N°, deux valeurs pareilles, une seule variante, « 1.250 », pas de nom ⇒ rien ne part');
  const x = V.variationsXml(p);
  dit((x.match(/<Variation>/g) || []).length === 3 && /<SKU>VRM-37<\/SKU><StartPrice>30\.50<\/StartPrice><Quantity>1<\/Quantity>/.test(x) && /<VariationSpecificsSet><NameValueList><Name>Taille<\/Name><Value>S<\/Value><Value>M<\/Value><Value>L<\/Value>/.test(x), 'V4 le bloc <Variations> : une variante par N°, quantité 1, l\'ensemble des valeurs', x.slice(0, 160));
  // 50 articles identiques : même valeur affichée, même prix — seule l'identité les sépare.
  const cinquante = Array.from({ length: 50 }, (_, i) => ({ sku: 'VRM-' + (i + 1), valeur: 'M' + (i + 1), quantite: 1, vendus: 0 }));
  const lues = V.lireVariations(itemGet({ id: '1', debut: 'x', variantes: cinquante }));
  dit(lues.length === 50 && lues[36].numero === '37' && lues[36].dispo === 1, 'V5 GetItem : 50 variantes lues, chacune son N° et son stock');
  const d37 = V.decisionVariante({ variantes: lues, numero: '37' });
  dit(d37.faire === 'zero' && d37.sku === 'VRM-37', 'V6 vendue ailleurs : seule la variante du N°37 passe à 0', JSON.stringify(d37));
  dit(V.decisionVariante({ variantes: lues, numero: '51' }).raison === 'sku-change' && V.decisionVariante({ variantes: null, numero: '37' }).raison === 'sku-pas-su'
    && V.decisionVariante({ variantes: V.lireVariations(itemGet({ id: '1', debut: 'x', variantes: [{ sku: 'VRM-37', valeur: 'M', quantite: 1, vendus: null }] })), numero: '37' }).raison === 'sku-pas-su'
    && V.decisionVariante({ variantes: V.lireVariations(itemGet({ id: '1', debut: 'x', variantes: [{ sku: 'VRM-37', valeur: 'M', quantite: 1, vendus: 1 }] })), numero: '37' }).rien === 'deja-zero',
    'V7 N° absent ⇒ rien · variantes pas lues ⇒ rien · vendus pas lus ⇒ rien (pas su ≠ 1) · déjà 0 ⇒ rien');
  const q = (o) => V.decisionQuantite(o);
  dit(q({ lue: { dispo: 5 }, cleVente: 'vinted:9', dejaComptee: false }).vers === 4 && q({ lue: { dispo: 1 }, cleVente: 'v', dejaComptee: false }).faire === 'terminer'
    && q({ lue: { dispo: null }, cleVente: 'v', dejaComptee: false }).raison === 'sku-pas-su' && q({ lue: { dispo: 5 }, cleVente: '', dejaComptee: false }).raison === 'lot-pas-su'
    && q({ lue: { dispo: 5 }, cleVente: 'v', dejaComptee: true }).rien === 'deja-comptee' && q({ lue: { dispo: 5 }, cleVente: 'v', dejaComptee: null }).raison === 'lot-pas-su',
    'V8 exemplaires : 5 ⇒ 4 · le dernier ⇒ retrait d\'avant · stock pas lu, vente sans identité, journal pas lu ⇒ rien · déjà comptée ⇒ rien');
  const qp = V.quantitePublication;
  dit(qp('3').quantite === 3 && !qp('0').ok && qp('1000').quantite === 1000 && qp('250000').quantite === 250000 && !qp('2,5').ok && !qp('99999999999999999').ok && qp('6', 5).raison === 'plus-que-stock' && qp('5', 5).ok, 'V9 quantité : un entier ≥ 1 sans plafond VRM (22 déc., Julien), jamais plus que le compte posé sur ce N°');
}

async function sectionA() {
  const A = await imp('src/ebayVariations.js');
  const d = (id, numero, taille, extra = {}) => ({ id, numero, titre: 'T-shirt coton bleu', compte: 'principal', d: { taille, ...extra } });
  const itemDe = (b) => (b.d.incomplet ? { err: 'x' } : { item: { title: 'T-shirt coton bleu', categoryId: b.d.cat || '15687', price: b.d.prix || '20', quantity: '1', photos: ['https://i.test/' + b.id + '.jpg'], aspects: { Marque: 'Acme', Couleur: 'Bleu', Taille: b.d.taille }, ebayGere: true, ...(b.numero ? { numero: b.numero } : {}) } });
  const B = [d('b1', '41', 'S'), d('b2', '42', 'M'), d('b3', '43', 'L')];
  const p = A.proposerVariantes({ brouillons: B, itemDe });
  dit(p.ok && p.nom === 'Taille' && p.lignes.map((l) => l.numero + ':' + l.valeur).join() === '41:S,42:M,43:L' && !('numero' in p.item) && !('price' in p.item), 'A1 trois brouillons cochés ⇒ UNE annonce, chaque variante le N° de SON brouillon ; le commun sans N° ni prix', JSON.stringify(p.lignes || p));
  dit(A.proposerVariantes({ brouillons: [B[0], d('b4', '44', 'M', { cat: '999' })], itemDe }).raison === 'categorie'
    && A.proposerVariantes({ brouillons: [B[0], { ...d('b5', '45', 'M'), compte: 'k2' }], itemDe }).raison === 'compte'
    && A.proposerVariantes({ brouillons: [B[0], d('b6', '', 'M')], itemDe }).raison === 'sans-numero'
    && A.proposerVariantes({ brouillons: [B[0], d('b7', '47', 'S')], itemDe }).raison === 'rien-ne-change'
    && A.proposerVariantes({ brouillons: [B[0], d('b8', '48', 'M', { incomplet: true })], itemDe }).raison === 'incomplet'
    && A.proposerVariantes({ brouillons: [B[0]], itemDe }).raison === 'trop-peu',
    'A2 catégorie ou compte différents, un brouillon sans N° ou incomplet, rien qui change, un seul ⇒ dit, rien ne part');
  const S = A.lignesStock([{ itemId: '1', title: 'a', qty: '1', sku: 'VRM-1' }, { itemId: '2', title: 'b', qty: '4', sku: 'VRM-2' }, { itemId: '3', title: 'c', qty: '', variantes: [{ sku: 'VRM-41', valeur: 'S', dispo: 1 }, { sku: 'VRM-42', valeur: 'M', dispo: null }] }]);
  dit(S.length === 2 && S[0].numero === '2' && S[0].dispo === 4 && S[1].variantes[0].numero === '41' && S[1].variantes[1].dispo === null, 'A3 stock : un exemplaire seul n\'y est pas ; 4 exemplaires du N°2 ; une variante pas lue vaut null (« — »), jamais 0');
  const rel = A.ligneRelue(S[0], null);
  dit(rel.relue === false && rel.dispo === 4, 'A4 une relecture ratée ne change rien (la ligne d\'avant reste, « pas relu » dit)');
}

// ── La VRAIE route ────────────────────────────────────────────────────────────
async function sectionP() {
  const PROPRIO = '11111111-1111-1111-1111-111111111111';
  process.env.VRM_OWNER_UID = PROPRIO; process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
  const envois = []; let actives = ''; let getKo = false;
  global.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)); const h = opts.headers || {};
    if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: PROPRIO, email: 'p@exemple.test' }), { status: 200 });
    if (u.includes('identity/v1/oauth2/token')) return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 7200 }), { status: 200 });
    if (u.includes('/rest/v1/app_data')) { if (/select=owner/.test(u)) return new Response('{"message":"column app_data.owner does not exist"}', { status: 400 }); if (opts.method === 'POST' || opts.method === 'PATCH') return new Response('', { status: 201 }); if (/ebay_tokens/.test(u)) return new Response(JSON.stringify([{ refresh_token: 'RT' }]), { status: 200 }); return new Response('[]', { status: 200 }); }
    // (22 déc., train ext 11) `vrm_acces` rend sa VRAIE forme (migration 027) : la porte de l'offre (ext-offres) lit `acces` booléen.
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('/rest/v1/rpc/vrm_acces_')) return new Response(JSON.stringify({ obligatoire: false, proprietaire: false, acces: true, lecture: true }), { status: 200 });
    if (u.includes('/rest/v1/rpc/')) return new Response('true', { status: 200 });
    if (u.includes('/ws/api.dll')) {
      const appel = h['X-EBAY-API-CALL-NAME'] || ''; envois.push({ appel, corps: String(opts.body || '') });
      const R = (x) => new Response('<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents">' + x + '</r>', { status: 200 });
      if (appel === 'VerifyAddFixedPriceItem') return R('<Ack>Success</Ack><Fees><Fee><Name>ListingFee</Name><Fee currencyID="EUR">0.35</Fee></Fee></Fees>');
      if (appel === 'AddFixedPriceItem') return R('<Ack>Success</Ack><ItemID>146000000500</ItemID><StartTime>2026-12-09T10:00:00.000Z</StartTime>');
      if (appel === 'GetMyeBaySelling') return R('<Ack>Success</Ack><ActiveList><ItemArray>' + actives + '</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList><ScheduledList><ItemArray></ItemArray></ScheduledList>');
      if (appel === 'GetItem') return getKo ? new Response('<html>502</html>', { status: 502 }) : new Response(itemGet({ id: '146000000400', debut: '2026-12-01T10:00:00.000Z', quantite: 3, vendus: 1, variantes: [{ sku: 'VRM-41', valeur: 'S', quantite: 1, vendus: 1 }, { sku: 'VRM-42', valeur: 'M', quantite: 1, vendus: 0 }] }), { status: 200 });
      return R('<Ack>Success</Ack>');
    }
    return new Response('{}', { status: 200 });
  };
  const mod = await imp('api/ebay.js');
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o2) => { r.corps = o2; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
  const appel = async (body) => { const res = faireRes(); await mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc.sig' }, body }, res); return res; };
  const item = { title: 'T-shirt coton bleu', categoryId: '15687', conditionId: '1000', photos: ['https://x.test/1.jpg'], aspects: { Marque: 'Acme', Taille: 'S' }, ebayGere: true, description: 'Coton.' };
  const variantes = { nom: 'Taille', liste: [{ numero: '41', valeur: 'S', prix: '20' }, { numero: '42', valeur: 'M', prix: '22', sku: 'VRM-7' }] };
  const v = await appel({ action: 'variantesverif', item, variantes });
  const c = (envois.find((e) => e.appel === 'VerifyAddFixedPriceItem') || {}).corps || '';
  const avant = c.split('<Variations>')[0];
  dit(v.code === 200 && v.corps && v.corps.ok && /<Variation><SKU>VRM-41<\/SKU><StartPrice>20\.00<\/StartPrice><Quantity>1<\/Quantity>/.test(c) && /<SKU>VRM-42<\/SKU><StartPrice>22\.00/.test(c) && !/VRM-7\b/.test(c),
    'P1 `variantesverif` : la vraie route émet une variante par N° (SKU de SON N°, quantité 1, son prix)', `HTTP ${v.code} ${JSON.stringify(v.corps).slice(0, 120)}`);
  dit(!/<SKU>/.test(avant) && !/<StartPrice>/.test(avant) && !/<Quantity>/.test(avant) && !/<Name>Taille<\/Name><Value>S<\/Value><\/NameValueList><\/ItemSpecifics>/.test(c) && /<Name>Marque<\/Name>/.test(avant),
    'P2 aucun SKU, prix ni quantité d\'annonce ; « Taille » sort des caractéristiques communes (elle varie)');
  dit(!/<ShippingDetails>|FreeShipping|ShippingServiceCost/i.test(c) && !/BestOffer/.test(c), 'P3 livraison gérée par eBay (aucun port, jamais « gratuite »), aucune règle d\'offre');
  envois.length = 0;
  const sans = await appel({ action: 'variantespublier', item, variantes });
  dit(sans.code === 400 && sans.corps.reason === 'confirmation' && !envois.length, 'P4 publier sans `confirme:true` ⇒ refusé avant eBay');
  // Le N°42 est DÉJÀ une variante d'une autre annonce en ligne.
  actives = '<Item><ItemID>146000000400</ItemID><Title>Pull</Title><Variations>' + variationXml('VRM-42', 'M', 1, 0) + '</Variations></Item>';
  envois.length = 0;
  const deja = await appel({ action: 'variantespublier', item, variantes, confirme: true });
  dit(deja.code === 409 && deja.corps.reason === 'deja-en-ligne' && !envois.some((e) => e.appel === 'AddFixedPriceItem'), 'P5 un N° déjà en vente EN VARIANTE ⇒ rien publié (un N°, une annonce)', `HTTP ${deja.code} ${deja.corps && deja.corps.reason}`);
  envois.length = 0;
  const seul = await appel({ action: 'publish', item: { ...item, price: '22', quantity: '1', numero: '42' }, confirme: true });
  dit(seul.code === 409 && !envois.some((e) => e.appel === 'AddFixedPriceItem'), 'P6 publier SEUL un N° déjà variante ⇒ refusé aussi', `HTTP ${seul.code}`);
  actives = '';
  envois.length = 0;
  const pub = await appel({ action: 'variantespublier', item, variantes, confirme: true, uuid: 'A'.repeat(32) });
  const pc = (envois.find((e) => e.appel === 'AddFixedPriceItem') || {}).corps || '';
  dit(pub.code === 200 && pub.corps.ok && pub.corps.skus.join() === 'VRM-41,VRM-42' && /<UUID>A{32}<\/UUID>/.test(pc) && /<Variations>/.test(pc), 'P7 confirmé, aucun N° ailleurs ⇒ AddFixedPriceItem avec <Variations> et l\'identifiant d\'envoi', `HTTP ${pub.code}`);
  const q = await appel({ action: 'quantiteslire', itemId: '146000000400' });
  dit(q.code === 200 && q.corps.dispo === 2 && q.corps.variantes.find((x) => x.sku === 'VRM-41').dispo === 0 && q.corps.variantes.find((x) => x.sku === 'VRM-42').dispo === 1, 'P8 `quantiteslire` : le stock de l\'annonce et de chaque variante relu chez eBay', JSON.stringify(q.corps).slice(0, 160));
  getKo = true;
  const qk = await appel({ action: 'quantiteslire', itemId: '146000000400' });
  dit(qk.code === 503 && qk.corps.reason === 'pas-su' && !('dispo' in qk.corps), 'P9 lecture ratée ⇒ « pas su » (aucune quantité inventée)');
  const l = await imp('api/ebay.js');
  void l;
}

// ── LE RETRAIT SERVEUR ────────────────────────────────────────────────────────
async function sectionR() {
  const RS = await imp('api/_lib/ebay-retrait-serveur.js');
  const DV = await imp('api/_lib/double-vente.js');
  const VENTE = Date.parse('2026-12-09T09:00:00Z');
  const fauxEbay = (etat, o = {}) => {
    const appels = [];
    return { appels, client: () => ({ async trading(appel, inner) {
      appels.push({ appel, inner });
      const id = (/<ItemID>(\d+)<\/ItemID>/.exec(inner) || [])[1]; const it = etat[id];
      if (appel === 'GetItem') { if (o.getKo || !it) return { status: 0, ok: false, ack: '', xml: '' }; return { status: 200, ok: true, ack: 'Success', xml: itemGet(it) }; }
      if (appel === 'ReviseInventoryStatus') {
        if (o.refus) return { status: 200, ok: false, ack: 'Failure', err: 'annonce verrouillée', xml: '<Ack>Failure</Ack>' };
        const sku = (/<SKU>([^<]+)<\/SKU>/.exec(inner) || [])[1]; const q = Number((/<Quantity>(\d+)<\/Quantity>/.exec(inner) || [])[1]);
        if (!o.sourd) { if (sku) { const v = it.variantes.find((x) => x.sku === sku); v.quantite = (v.vendus || 0) + q; } else it.quantite = (it.vendus || 0) + q; }
        return { status: 200, ok: true, ack: 'Success', xml: '<Ack>Success</Ack>' };
      }
      if (appel === 'EndFixedPriceItem') { it.statut = 'Completed'; return { status: 200, ok: true, ack: 'Success', xml: '<Ack>Success</Ack>' }; }
      return { status: 200, ok: false, ack: 'Failure', xml: '' };
    } }) };
  };
  const base = () => { const b = new Map(); return { b, async modifierDonnee(id, owner, fn) { const cur = b.has(id) ? JSON.parse(JSON.stringify(b.get(id))) : null; const n = fn(cur); if (n === undefined) return true; b.set(id, n); return true; } }; };   // undefined ⇒ true : la VRAIE (api/_lib/ebay.js)
  const deps = (etat, o) => { const eb = fauxEbay(etat, o); const bs = base(); return { eb, bs, d: { owner: '11111111-2222-3333-4444-555555555555', lireReglageVendeur: async () => 'true', lireComptes: async () => ({ comptes: [] }), comptesActifs: () => [{ principal: true, cle: '', suffixe: '' }],
    marcheDuCompte: () => ({ siteId: 71, devise: 'EUR' }), accessToken: async () => ({ ok: true, token: 'jeton' }), client: eb.client, modifierDonnee: bs.modifierDonnee, maintenant: VENTE + 60000 } }; };
  // 50 articles identiques en UNE annonce à variantes ; la vente Vinted prouve le N°37.
  const vars = () => Array.from({ length: 50 }, (_, i) => ({ sku: 'VRM-' + (i + 1), valeur: 'M', quantite: 1, vendus: 0 }));
  const fiches = {}; for (let i = 1; i <= 50; i++) fiches[String(7000000000 + i)] = { numero: String(i), title: 'T-shirt coton bleu M', numberedAt: '2026-11-01T10:00:00.000Z' };
  const listes = [{ id: 'ebay_listings', items: [{ itemId: '146000000400', title: 'T-shirt coton bleu', depuis: '2026-12-01T10:00:00.000Z', sku: '', variantes: vars().map((v) => ({ sku: v.sku, dispo: 1 })) }] }];
  const carte = DV.annoncesEbayParNumero(listes, ['ebay_listings'], null, fiches, {});
  const h37 = carte.get('37') || [];
  dit(h37.length === 1 && h37[0].variante === 'VRM-37' && carte.size === 50, 'R1 la carte « N° ⇒ annonce eBay » voit chaque VARIANTE sous SON N° (50 N°, une variante chacun)', JSON.stringify(h37));
  let etat = { 146000000400: { id: '146000000400', debut: '2026-12-01T10:00:00.000Z', quantite: 50, vendus: 0, variantes: vars() } };
  let x = deps(etat);
  let r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ou: 'Vinted', ebay: carte, mk: null, cleVente: 'vinted:9001' });
  const rev = x.eb.appels.filter((a) => a.appel === 'ReviseInventoryStatus');
  dit(rev.length === 1 && /<SKU>VRM-37<\/SKU><Quantity>0<\/Quantity>/.test(rev[0].inner) && !x.eb.appels.some((a) => a.appel === 'EndFixedPriceItem'), 'R2 vendue sur Vinted : la variante du N°37 passe à 0, l\'annonce reste pour les 49 autres', JSON.stringify(x.eb.appels.map((a) => a.appel)));
  dit(r.faits.length === 1 && r.faits[0].variante === true && etat['146000000400'].variantes.filter((v) => v.quantite - v.vendus === 0).length === 1 && x.eb.appels.filter((a) => a.appel === 'GetItem').length === 2, 'R3 le 0 est RELU chez eBay avant d\'être dit ; une seule variante touchée');
  etat = { 146000000400: { id: '146000000400', debut: '2026-12-01T10:00:00.000Z', quantite: 50, vendus: 0, variantes: vars().map((v) => ({ ...v, vendus: null })) } };
  x = deps(etat); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: carte, mk: null });
  dit(!x.eb.appels.some((a) => a.appel === 'ReviseInventoryStatus' || a.appel === 'EndFixedPriceItem') && r.echecs.some((e) => e.raison === 'sku-pas-su'), 'R4 stock de la variante pas lu ⇒ rien n\'est écrit, l\'échec est dit');
  x = deps(etat, { getKo: true }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: carte, mk: null });
  dit(x.eb.appels.length === 1 && r.echecs.some((e) => e.raison === 'sku-pas-su'), 'R5 eBay muet à la lecture ⇒ rien n\'est écrit');
  // Un lot : 5 exemplaires sous le N°60 (un N°, un compte).
  const L60 = new Map([['60', [{ itemId: '146000000600', titre: 'Gourde inox', ligne: 'ebay_listings' }]]]);
  etat = { 146000000600: { id: '146000000600', sku: 'VRM-60', debut: '2026-12-01T10:00:00.000Z', quantite: 5, vendus: 0 } };
  x = deps(etat);
  r = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9060' });
  const r2 = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9060' });
  const revs = x.eb.appels.filter((a) => a.appel === 'ReviseInventoryStatus');
  dit(revs.length === 1 && /<Quantity>4<\/Quantity>/.test(revs[0].inner) && etat['146000000600'].quantite === 4 && !x.eb.appels.some((a) => a.appel === 'EndFixedPriceItem') && r.faits.length === 1 && !r2.faits.length,
    'R6 un exemplaire vendu ailleurs ⇒ 5 → 4, et le 2ᵉ e-mail de la MÊME vente ne baisse rien de plus', JSON.stringify(x.eb.appels.map((a) => a.appel)));
  r = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: '' });
  dit(r.echecs.some((e) => e.raison === 'lot-pas-su') && x.eb.appels.filter((a) => a.appel === 'ReviseInventoryStatus').length === 1, 'R7 une vente sans identité ⇒ rien baissé (on ne saurait pas si elle a déjà compté), l\'échec dit');
  etat = { 146000000600: { id: '146000000600', sku: 'VRM-60', debut: '2026-12-01T10:00:00.000Z', quantite: 5, vendus: 0 } };
  x = deps(etat, { sourd: true }); r = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9061' });
  dit(!r.faits.length && r.echecs.some((e) => e.raison === 'incertain'), 'R8 eBay dit « fait » mais la relecture montre encore 5 ⇒ « incertain », jamais « fait » (pas de survente supposée absente)');
  const journal60 = (bs) => ((bs.b.get('ebay_retraits_auto') || {}).items || []).filter((e) => e && e.itemId === '146000000600');
  const r8b = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9061' });
  dit(!journal60(x.bs).length && !r8b.faits.length && x.eb.appels.filter((a) => a.appel === 'ReviseInventoryStatus').length === 1,
    'R8b baisse pas confirmée : RIEN au journal (jamais « retirée »), et le 2ᵉ e-mail ne rebaisse pas (réservation « incertain »)', JSON.stringify(journal60(x.bs)));
  etat = { 146000000600: { id: '146000000600', sku: 'VRM-60', debut: '2026-12-01T10:00:00.000Z', quantite: 5, vendus: 0 } };
  x = deps(etat, { refus: true }); r = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9063' });
  const refusJ = journal60(x.bs).length;
  x.d.client = fauxEbay(etat).client; const eb2 = x.d.client;
  void eb2;
  const r10 = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9063' });
  dit(r.echecs.some((e) => e.raison === 'refus') && refusJ === 0 && r10.faits.length === 1 && etat['146000000600'].quantite === 4,
    'R10 eBay refuse la baisse : rien au journal, la réservation levée ⇒ l’e-mail suivant de la même vente réessaie (5 → 4)', JSON.stringify({ refusJ, faits: r10.faits.length, q: etat['146000000600'].quantite }));
  etat = { 146000000600: { id: '146000000600', sku: 'VRM-60', debut: '2026-12-01T10:00:00.000Z', quantite: 5, vendus: 4 } };
  x = deps(etat); r = await RS.retirerEbayServeur(x.d, { numeros: ['60'], venteMs: VENTE, ebay: L60, mk: null, cleVente: 'vinted:9062' });
  dit(x.eb.appels.some((a) => a.appel === 'EndFixedPriceItem') && !x.eb.appels.some((a) => a.appel === 'ReviseInventoryStatus'), 'R9 le DERNIER exemplaire vendu ailleurs ⇒ l\'annonce terminée (le retrait d\'avant)');
}

// ── Le branchement (statique, commentaires retirés) ───────────────────────────
function sectionB() {
  const sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const EB = sans(fs.readFileSync(path.join(RACINE, 'src/ecrans/Ebay.jsx'), 'utf8'));
  dit(/<FeuilleVariantesEbay brouillons=\{liste\.filter\(\(d\) => choix\.has\(d\.id\)\)\} itemDe=\{itemDeBrouillon\}/.test(EB), 'B1 la feuille part des brouillons COCHÉS (son toucher) et de la MÊME règle que la publication simple');
  dit(/<BlocStockEbay annonces=/.test(EB) && /a\.variantes\.map\(\(v\) => v && v\.sku\)/.test(EB), 'B2 « Stock sur eBay » est rendu ; le planificateur voit les N° déjà en variante');
  const APP = sans(fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8'));
  dit(/corps\.action === 'variantespublier'\)/.test(APP), 'B3 la publication à variantes porte la version de numérotation (013)');
  const IN = sans(fs.readFileSync(path.join(RACINE, 'api/email-inbound.js'), 'utf8'));
  dit(/cleVente: \/\^\\d\{3,20\}\$\/\.test\(String\(v\.tx/.test(IN), 'B4 le retrait serveur reçoit l\'identité de la vente (sa transaction)');
}

function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-var-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\//.test(s) });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json'));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}

(async () => {
  const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
    const d = copieArbre(); const f = path.join(d, m[0]); const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(m[1])) { console.log('❌ mutation « ' + mut + ' » : motif introuvable'); process.exit(3); }
    fs.writeFileSync(f, s.replace(m[1], m[2]));
    let code = 0; try { execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-variations.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    fs.rmSync(d, { recursive: true, force: true });
    process.exit(code);
  }
  for (const [nom, f] of [['V', sectionV], ['A', sectionA], ['P', sectionP], ['R', sectionR]]) { try { await f(); } catch (e) { dit(false, nom + '0 la section s\'exécute', String((e && e.message) || e).split('\n')[0].slice(0, 160)); } }
  try { sectionB(); } catch (e) { dit(false, 'B0 branchement lu', String(e.message || e).slice(0, 120)); }
  if (!process.argv.includes('--sans-mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + nom], { stdio: 'pipe', env: { ...process.env, RACINE } }); } catch (e) { code = e.status || 1; }
      dit(code === 1, `M mutation « ${nom} » ⇒ ROUGE`, code === 3 ? 'motif introuvable' : code === 0 ? 'resté VERT' : '');
    }
  }
  console.log(ko ? `\n❌ audit-ebay-variations : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-ebay-variations : ${ok}/${ok} verts — une variante = un N°, le stock relu chez eBay, jamais de survente`);
  process.exit(ko ? 1 : 0);
})();
