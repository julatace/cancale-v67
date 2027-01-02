// ════════════════════════════════════════════════════════════════════════════
//  eBAY · LES COMPTES SOURCES (22 déc. 2026 soir, lot ebay-fini) — devant un FAUX eBay
//        node scripts/audit-ebay-sources.cjs [--mutation=nom] · --prouve (toutes les mutations doivent rougir)
//
//  Julien : « tous les articles de ce compte-là, particulièrement Vinted, tu les mets tous sur eBay, et pas les autres ».
//  Le VRAI passage (`passerUnCompte` → `etapeVintedVersEbay`) et la VRAIE route de réglage (`regler`, `lire`), deux comptes
//  Vinted inventés (700 et 800), une fausse base projetée et un faux eBay (Trading XML). Ce qui doit rester vrai :
//   S1 tout éteint par défaut ; un compte éteint n'envoie JAMAIS rien (800 éteint : rien de 800, même nouveau) ;
//   S2 allumer un compte exige SA confirmation ; son heure vient du serveur ;
//   S3 un article déjà sur eBay (SKU VRM-{n°}) ou déjà tenté n'est jamais republié ;
//   S4 le stock (articles déjà en ligne) ne part que sur SA confirmation ; jamais un compte éteint ;
//   S5 par lots : au plus VVE_PAR_PASSAGE par passage, le reste dit (`stockAttente`) et repris au passage suivant ;
//   S6 vendu ou masqué : pas envoyé ; S7 l'aperçu compte prêts / à compléter / déjà sur eBay ;
//   S8 un compte Vinted allumé sur un 2e compte eBay est éteint sur le 1er ; S9 la porte : Vinted ET eBay dans l'offre.
//  Mutations : `eteint` (un compte éteint compté comme allumé), `doublon` (le SKU déjà sur eBay n'arrête plus),
//  `stock` (le stock part sans confirmation), `budget` (le plafond du passage n'est plus lu), `confirmation`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUTS = ['eteint', 'doublon', 'stock', 'budget', 'confirmation'];
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const m of MUTS) {
    let sortie = '', code = 0;
    try { sortie = execFileSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { code = e.status || 1; sortie = String(e.stdout || ''); }
    const rouge = code !== 0 && /❌/.test(sortie) && !/mutation introuvable/.test(sortie);
    console.log((rouge ? '✅ rouge : ' : '❌ RESTE VERT : ') + m);
    if (rouge) rouges++;
  }
  console.log(`\n${rouges}/${MUTS.length} mutations rouges`);
  process.exit(rouges === MUTS.length ? 0 : 1);
}
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'src-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  let nm = RACINE; while (!fs.existsSync(path.join(nm, 'node_modules')) && path.dirname(nm) !== nm) nm = path.dirname(nm);
  fs.symlinkSync(path.join(nm, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.split(a).join(b)); };
  if (MUT === 'eteint') remplace('src/ebay/vintedVersEbay.js', "const estSource = (u) => sources === undefined || sources.has(String(u));", "const estSource = (u) => true;");
  if (MUT === 'doublon') remplace('api/_lib/ebay-vinted-auto.js', 'if (presEbay.has(num)) {', 'if (false) {');
  if (MUT === 'stock') remplace('src/ebay/vintedVersEbay.js', 'const stockOk = Number(ST[u]) > 0;', 'const stockOk = true;');
  if (MUT === 'budget') remplace('api/_lib/ebay-vinted-auto.js', 'if (reste <= 0 || !peut(\'vinted\')) break;', 'if (false) break;');
  if (MUT === 'confirmation') remplace('api/_lib/ebay-automatismes.js', "if (srcNeufs.length && b.confirme !== true) return", "if (false) return");
  RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 400)); } };
const OWNER = '22222222-2222-2222-2222-222222222222';
const T0 = Date.now();
const H = 3600000;
const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));

(async () => {
  const imp = (f) => import(path.join(RACINE, f));
  const R = await imp('src/ebay/automatismes.js');
  const V = await imp('src/ebay/vintedVersEbay.js');
  const A = await imp('api/_lib/ebay-automatismes.js');
  const VS = await imp('api/_lib/ventes-serveur.js');
  const P = await imp('api/_lib/plan-regle.js');

  // ── LA FAUSSE BASE ET LE FAUX eBAY ──────────────────────────────────────
  let store, dressings, details, ebayActives, appels, pannes;
  const CAT = 1242;   // une catégorie Vinted de la table (baskets homme)
  const annonce = (id, num, prix, cree) => ({ id, title: 'Article inventé ' + id, price: { amount: prix, currency_code: 'EUR' }, brand_title: 'Marque Test', size_title: '42', status: 'Très bon état', catalog_id: CAT,
    photo: { url: 'https://images1.vinted.net/t/' + id + '.jpg' }, created_at_ts: Math.round(cree / 1000), is_closed: false, is_hidden: false, is_draft: false, _num: num });
  const remettre = () => {
    store = { main: { vinted_annonce_numeros: {}, vrm_planchers_ebay: { v: 1, at: T0 - H, parNum: { 1: [4000, null], 2: [4000, null], 3: [4000, null], 4: [4000, null], 5: [4000, null], 6: [4000, null], 7: [4000, null], 8: [4000, null], 9: [4000, null], 10: [4000, null], 11: [4000, null], 12: [4000, null], 13: [4000, null], 14: [4000, null], 15: [4000, null], 16: [4000, null], 17: [4000, null], 18: [4000, null], 19: [4000, null], 20: [4000, null], 21: [4000, null], 22: [4000, null], 23: [4000, null], 24: [4000, null], 25: [4000, null], 26: [4000, null], 27: [4000, null], 28: [4000, null], 29: [4000, null], 30: [4000, null], 31: [4000, null], 32: [4000, null], 33: [4000, null], 34: [4000, null], 35: [4000, null], 36: [4000, null], 37: [4000, null], 38: [4000, null], 39: [4000, null], 40: [4000, null], 41: [4000, null], 42: [4000, null], 43: [4000, null], 44: [4000, null], 45: [4000, null], 46: [4000, null], 47: [4000, null], 48: [4000, null], 49: [4000, null], 50: [4000, null], 51: [4000, null], 52: [4000, null], 53: [4000, null], 54: [4000, null], 55: [4000, null], 56: [4000, null], 57: [4000, null], 58: [4000, null], 59: [4000, null], 60: [4000, null], 61: [4000, null], 62: [4000, null], 63: [4000, null], 64: [4000, null], 65: [4000, null], 66: [4000, null], 67: [4000, null], 68: [4000, null], 69: [4000, null], 70: [4000, null], 71: [4000, null], 72: [4000, null], 73: [4000, null], 74: [4000, null], 75: [4000, null], 76: [4000, null], 77: [4000, null], 78: [4000, null], 79: [4000, null] }, presents: null },
      vrm_agent_publier: { v: 1, cat: { 'chaussures/baskets/homme': { ebay: { id: '15709', nom: 'Baskets', chemin: 'Mode > Chaussures' } } } }, vrm_correspondances: null, vrm_ebay_publication_defaut: null, vinted_accounts_hidden: [] },
    [VS.ID_VENTES_SERVEUR]: null };
    dressings = { 700: { uid: '700', cap: new Date(T0 - 10 * 60000).toISOString(), items: [] }, 800: { uid: '800', cap: new Date(T0 - 10 * 60000).toISOString(), items: [] } };
    details = {}; ebayActives = []; appels = []; pannes = {};
  };
  const ajouter = (id, num, prix, cree = T0, uid = '700') => { const a = annonce(id, num, prix, cree); dressings[uid].items.push(a); if (num) store.main.vinted_annonce_numeros[id] = { numero: num }; details[id] = { description: 'Description inventée ' + id, photos: [{ url: 'https://images1.vinted.net/f/' + id + '.jpg' }], codes: { catalog_id: CAT } }; };
  const lireDonnee = async (id) => (pannes['lire:' + id] ? undefined : clone(store[id] === undefined ? null : store[id]));
  const modifierDonnee = async (id, owner, f) => { const n = f(clone(store[id] === undefined ? null : store[id])); if (pannes.note && id === A.ID_AUTO && pannes.note(n)) return false; if (n === undefined) return true; store[id] = clone(n); return true; };
  const lireReglageVendeur = async (cle) => { const v = store.main[cle]; return v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v); };
  const lireProjection = async (owner, ch) => {
    if (owner !== OWNER || /select=data(?:[,&]|$)/.test(ch)) return undefined;
    if (/id=like\.harvest_%25_listings/.test(ch)) return pannes.dressing ? undefined : Object.values(dressings).map((dr) => ({ id: 'harvest_' + dr.uid + '_listings', cap: dr.cap, items: clone(dr.items).map((x) => { delete x._num; return x; }) }));
    if (/id=like\.harvest_%25_enligne/.test(ch)) return [];
    if (/id=like\.harvest_%25_supprimees/.test(ch)) return [];
    if (/id=like\.vinted_brouillon_%25/.test(ch)) return pannes.brouillonsV ? undefined : clone(store.brouillonsV || []);   // (1er janv. 2027) annonces Vinted nées d'eBay
    if (/id=eq\.main/.test(ch)) return [{ fiches: clone(store.main.vinted_annonce_numeros), masques: clone(store.main.vinted_accounts_hidden), agent: clone(store.main.vrm_agent_publier), corr: null, defaut: null, liv: clone(store.main.vrm_ebay_livraison === undefined ? null : store.main.vrm_ebay_livraison) }];
    if (/id=eq\.vinted_item_details/.test(ch)) {
      if (pannes.details) return undefined;
      const out = {}; const sel = decodeURIComponent(ch.split('select=')[1]);
      for (const p of sel.split(',')) { const m = /^(f\d+):data->"(\d+)"$/.exec(p); if (m && details[m[2]]) out[m[1]] = clone(details[m[2]]); }
      return [out];
    }
    return undefined;
  };
  const XML_OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
  const ITEM = (a) => `<Item><ItemID>${a.itemId}</ItemID><Title>Annonce inventée</Title><SKU>${a.sku}</SKU><Currency>EUR</Currency><StartPrice currencyID="EUR">${a.prix}</StartPrice><ListingType>FixedPriceItem</ListingType><Quantity>1</Quantity>`
    + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>Active</ListingStatus></SellingStatus><ListingDetails><StartTime>${new Date(T0 - 5 * 864e5).toISOString()}</StartTime></ListingDetails></Item>`;
  let neuf = 330000000000;
  let regles = null;   // les règles d'expédition servies (11 déc.)
  // (22 déc., lot ebay-poli) LA TAXONOMIE d'eBay, LES PHOTOS Vinted et L'ENVOI des photos chez eBay, dans leur forme réelle :
  // get_default_category_tree_id → { categoryTreeId } ; get_category_suggestions → { categorySuggestions: [{ category: { categoryId, categoryName } }] } ;
  // get_item_aspects_for_category → { aspects: [{ localizedAspectName, aspectConstraint: { aspectRequired, aspectMode }, aspectValues: [{ localizedValue }] }] } ;
  // Media API create_image_from_file (multipart) → { imageUrl } .
  let taxo = null;      // { parRequete: { [q]: id }, aspects: [...] } ; null ⇒ la table et le titre d'accord sur 15709
  const televerses = [];
  const JPEG = (() => { const jpeg = require(path.join(RACINE, 'node_modules', 'jpeg-js')); const w = 400, h = 500, d = Buffer.alloc(w * h * 4); let z = 7; for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { z = (z * 16807) % 2147483647; const v = 120 + 50 * Math.sin(xx / 17) * Math.cos(y / 13) + (z % 30); const i = (y * w + xx) * 4; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; } return Buffer.from(jpeg.encode({ data: d, width: w, height: h }, 90).data); })();
  const ASPECTS_BASKETS = [{ localizedAspectName: 'Marque', aspectConstraint: { aspectRequired: true, aspectMode: 'FREE_TEXT' }, aspectValues: [] },
    { localizedAspectName: 'Pointure EU', aspectConstraint: { aspectRequired: true, aspectMode: 'FREE_TEXT' }, aspectValues: [] },
    { localizedAspectName: 'Couleur', aspectConstraint: { aspectRequired: false, aspectMode: 'FREE_TEXT' }, aspectValues: [] }];
  const fetcher = async (url, opts = {}) => {
    const h = opts.headers || {}; const appel = h['X-EBAY-API-CALL-NAME'] || ''; const corps = String(opts.body || '');
    appels.push({ appel, corps });
    // (11 déc.) SES règles d'expédition (Account API) : servies par le banc, ou en panne.
    if (/\/sell\/account\/v1\/fulfillment_policy/.test(String(url))) {
      if (pannes.regles || !regles) return new Response('panne', { status: 500 });
      return new Response(JSON.stringify({ fulfillmentPolicies: regles }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const x = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
    const js = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
    const u = String(url);
    if (/\/commerce\/taxonomy\/v1\/get_default_category_tree_id/.test(u)) return pannes.taxo ? new Response('panne', { status: 500 }) : js({ categoryTreeId: '71' });
    if (/get_category_suggestions/.test(u)) {
      const q = decodeURIComponent((/[?&]q=([^&]*)/.exec(u) || [])[1] || '');
      const id = taxo && taxo.parRequete && Object.prototype.hasOwnProperty.call(taxo.parRequete, q) ? taxo.parRequete[q] : (taxo && taxo.defaut !== undefined ? taxo.defaut : '15709');
      return js(id ? { categorySuggestions: [{ category: { categoryId: id, categoryName: 'Cat ' + id } }] } : { categorySuggestions: [] });
    }
    if (/get_item_aspects_for_category/.test(u)) return pannes.aspects ? new Response('panne', { status: 500 }) : js({ aspects: (taxo && taxo.aspects) || ASPECTS_BASKETS });
    if (/^https:\/\/images1\.vinted\.net\//.test(u)) return pannes.photo ? new Response('x', { status: 404 }) : new Response(JPEG, { status: 200, headers: { 'content-type': 'image/jpeg' } });
    if (appel === 'UploadSiteHostedPictures') return x('<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><LongMessage>decommissioned</LongMessage></Errors></r>');   // arrêté par eBay le 30 sept. 2026
    if (u === 'https://apim.ebay.com/commerce/media/v1_beta/image/create_image_from_file') {
      if (pannes.upload) return js({ errors: [{ errorId: 190204, message: 'Image refusée' }] }, 400);
      televerses.push(Buffer.isBuffer(opts.body) ? opts.body : Buffer.from(opts.body || ''));
      return js({ imageUrl: `https://i.ebayimg.com/images/g/banc${televerses.length}/s-l1600.jpg`, expirationDate: '2027-02-01T00:00:00.000Z', maxDimensionImageUrl: '' }, 201);
    }
    if (appel === 'GetMyeBaySelling') {
      if (pannes.presence && /ScheduledList/.test(corps)) return new Response('panne', { status: 500 });
      const act = ebayActives.map(ITEM).join('');
      return x(XML_OK('GetMyeBaySelling', `<ActiveList><ItemArray>${act}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>` + (/ScheduledList/.test(corps) ? '<ScheduledList><ItemArray></ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ScheduledList>' : '')));
    }
    if (appel === 'VerifyAddFixedPriceItem') return x(XML_OK(appel, '<Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">0.0</Fee></Fee><Fee><Name>ListingFee</Name><Fee currencyID="EUR">0.0</Fee></Fee></Fees>'));
    if (appel === 'AddFixedPriceItem') { const id = String(neuf++); ebayActives.push({ itemId: id, sku: (/<SKU>([^<]*)<\/SKU>/.exec(corps) || [])[1], prix: (/<StartPrice>([^<]*)</.exec(corps) || [])[1] }); return x(XML_OK(appel, `<ItemID>${id}</ItemID><StartTime>${new Date().toISOString()}</StartTime>`)); }
    // (11 déc., lot ebay-publier) « fait » n'est dit qu'après la relecture GetItem de l'annonce posée (même SKU, même prix).
    if (appel === 'GetItem') { if (pannes.relecture === 'reseau') return new Response('panne', { status: 500 }); if (pannes.relecture === 'prix') { const id2 = (/<ItemID>(\d+)<\/ItemID>/.exec(corps) || [])[1]; const a2 = ebayActives.find((e) => e.itemId === id2); if (a2) return x(XML_OK(appel, ITEM({ ...a2, prix: '1.00' }))); } const id = (/<ItemID>(\d+)<\/ItemID>/.exec(corps) || [])[1]; const a = ebayActives.find((e) => e.itemId === id); return a ? x(XML_OK(appel, ITEM(a))) : x(XML_OK(appel, '').replace('Success', 'Failure')); }
    return x(XML_OK(appel, ''));
  };
  const COMPTE = { principal: true, cle: '', suffixe: '', site: 'FR', pseudo: 'banc' };
  const deps = () => ({ owner: OWNER, compte: COMPTE, suffixe: '', lireDonnee, modifierDonnee, lireReglageVendeur, lireProjection, accessToken: async () => ({ ok: true, token: 'at-banc' }),
    lireComptes: async () => [COMPTE], comptesActifs: (r) => r, fetcher, maintenant: Date.now(), deuxSites: async () => true });
  const passer = () => A.passerUnCompte(deps());
  const adds = () => appels.filter((a) => a.appel === 'AddFixedPriceItem');
  const route = A.creerAutomatismesEbay({ lireDonnee, modifierDonnee, lireReglageVendeur, lireProjection, accessToken: async () => ({ ok: true, token: 'at-banc' }), lireComptes: async () => [COMPTE], comptesActifs: (r) => r, fetcher, marche: () => ({ siteId: '71', marketplace: 'EBAY_FR', devise: 'EUR', pays: 'FR', lieu: 'France', langue: 'fr-FR' }) });
  const ctx = { owner: OWNER, compte: COMPTE };

  const regler = (b) => route.regler(b, ctx);
  const R0 = () => (store[A.ID_AUTO] && store[A.ID_AUTO].comptes && store[A.ID_AUTO].comptes.principal) || null;
  const skusAdds = () => adds().map((a) => (/<SKU>([^<]*)<\/SKU>/.exec(a.corps) || [])[1]);

  await essaie('S1-S2', async () => {
    remettre();
    dit(Object.keys(R.reglagesCompte(null).vinted.sources).length === 0, 'S1 tous les comptes sources éteints par défaut');
    const sans = await regler({ reglages: { vinted: { sources: { 700: true } } } });
    dit(sans.status === 400 && sans.body.reason === 'confirmation', 'S2 allumer un compte SANS sa confirmation ⇒ refusé', JSON.stringify(sans.body));
    const avec = await regler({ reglages: { vinted: { sources: { 700: true }, sourcesDepuis: { 700: 1 }, stock: { 700: 1 } } }, confirme: true });
    const v = avec.body.reglages.vinted;
    dit(avec.status === 200 && v.sources['700'] === true && !v.sources['800'] && v.actif === true && v.sourcesDepuis['700'] >= T0 && !v.stock['700'], 'S2 allumé sur SA confirmation ; heure du serveur ; le stock jamais posé par le navigateur', JSON.stringify(v));
  });

  await essaie('S1 passage', async () => {
    // Avant : des articles déjà là sur 700 et 800 ; premier passage = photographie.
    ajouter('9001', '1', '60.0', T0 - 50 * H, '700'); ajouter('9002', '2', '60.0', T0 - 50 * H, '700'); ajouter('9101', '11', '60.0', T0 - 50 * H, '800');
    await passer();
    dit(!adds().length, 'S4 premier passage : rien du stock ne part sans confirmation', String(adds().length));
    // Nouveaux sur les DEUX comptes : seul 700 part.
    ajouter('9003', '3', '60.0', T0 + 60000, '700'); ajouter('9102', '12', '60.0', T0 + 60000, '800');
    await passer();
    const s = skusAdds();
    dit(s.includes('VRM-3') && !s.includes('VRM-12') && !s.includes('VRM-11'), 'S1 un compte ÉTEINT (800) n’envoie jamais rien ; le nouveau de 700 part', JSON.stringify(s));
  });

  await essaie('S3', async () => {
    const avant = adds().length;
    ebayActives.push({ itemId: '330000099999', sku: 'VRM-4', prix: '60.00' });
    ajouter('9004', '4', '60.0', T0 + 120000, '700');
    await passer();
    const s = skusAdds().slice(avant);
    dit(!s.includes('VRM-4') && !s.includes('VRM-3'), 'S3 déjà sur eBay (SKU VRM-4) ou déjà publié (VRM-3) ⇒ jamais republié', JSON.stringify(s));
  });

  await essaie('S4-S5-S6', async () => {
    // Un stock de 8 articles sur 700 (dont un masqué, un vendu par e-mail).
    for (let i = 20; i < 28; i++) ajouter(String(9200 + i), String(i), '60.0', T0 - 80 * H, '700');
    dressings[700].items.find((x) => x.id === '9221').is_hidden = true;
    const ap = await route.lire({ sources: true, apercu: '700' }, ctx);
    const s700 = ap.body.sourcesVinted && ap.body.sourcesVinted.find((x) => x.uid === '700');
    dit(s700 && s700.apercu && s700.apercu.total >= 9 && s700.apercu.deja >= 2 && s700.apercu.prets >= 7, 'S7 l’aperçu compte prêts / à compléter / déjà sur eBay (avant SA confirmation)', JSON.stringify(s700 && s700.apercu));
    // Le stock reste chez lui tant qu'il n'a pas confirmé, même quand il est re-photographié.
    const a0 = adds().length;
    await passer();
    dit(adds().length === a0, 'S4 sans SA confirmation, aucun article déjà en ligne ne part', String(adds().length - a0));
    const sansConf = await regler({ reglages: {}, stock: '700' });
    dit(sansConf.status === 400, 'S4 confirmer le stock sans « confirme » ⇒ refusé');
    const eteint = await regler({ reglages: {}, stock: '800', confirme: true });
    dit(eteint.status === 400 && eteint.body.reason === 'stock', 'S4 le stock d’un compte ÉTEINT ne se confirme pas', JSON.stringify(eteint.body));
    const conf = await regler({ reglages: {}, stock: '700', confirme: true });
    dit(conf.status === 200 && conf.body.reglages.vinted.stock['700'] >= T0, 'S4 stock confirmé par SON geste');
    const a1 = adds().length;
    const r1 = await passer();
    const n1 = adds().length - a1;
    dit(n1 > 0 && n1 <= V.VVE_PAR_PASSAGE && r1.stockAttente > 0, 'S5 par lots : au plus ' + V.VVE_PAR_PASSAGE + ' par passage, le reste dit', JSON.stringify({ n1, reste: r1.stockAttente }));
    for (let k = 0; k < 5; k++) await passer();
    const s = skusAdds();
    dit(!s.includes('VRM-21') && !s.includes('VRM-11') && s.filter((x) => x === 'VRM-20').length === 1 && s.includes('VRM-27'), 'S5/S6 tout le stock part au fil des passages, une fois chacun ; le masqué jamais ; 800 jamais', JSON.stringify(s));
  });

  await essaie('S8', async () => {
    store[A.ID_AUTO].comptes.b2 = { reglages: R.reglagesCompte({ vinted: { actif: true, sources: { 700: true } } }) };
    const r = await regler({ reglages: { vinted: { sources: { 700: true, 800: true } } }, confirme: true });
    const b2 = R.reglagesCompte(store[A.ID_AUTO].comptes.b2.reglages).vinted;
    dit(r.status === 200 && !b2.sources['800'], 'S8 allumé sur ce compte eBay ⇒ éteint sur l’autre (un compte Vinted, un compte eBay)', JSON.stringify(b2.sources));
  });

  await essaie('S9', async () => {
    // (23 déc., train 6, grille 9,99 / 19,99 / 24,99) Vinted ET eBay = l'offre à 24,99 € (`illimite`) ; 19,99 € (`pro`) = UNE plateforme.
    dit(P.deuxPlateformesDansOffre('illimite', 'vinted', 'ebay') === true && P.deuxPlateformesDansOffre('pro', 'vinted', 'ebay') === false && P.deuxPlateformesDansOffre('extension', 'vinted', 'ebay') === false
      && P.deuxPlateformesDansOffre('solo', 'vinted', 'ebay') === false && P.deuxPlateformesDansOffre(undefined, 'vinted', 'ebay') === false,
    'S9 la porte : offre avec Vinted ET eBay ; une offre à une plateforme ne le propose pas ; pas su ⇒ non');
    const ebayJs = fs.readFileSync(path.join(RACINE, 'api/ebay.js'), 'utf8');
    dit(/action === 'autoregler'[\s\S]{0,400}deuxPlateformesDansOffre\(pPf\.plan, 'vinted', 'ebay'\)/.test(ebayJs), 'S9 la route refuse d’allumer un compte source hors offre (et le dit)');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
