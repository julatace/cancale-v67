// ════════════════════════════════════════════════════════════════════════════
//  E8 · CHAQUE NOUVELLE ANNONCE VINTED PUBLIÉE AUSSI SUR eBAY (9 déc., lot vinted-vers-ebay) — devant un FAUX eBay
//        node scripts/audit-vinted-vers-ebay.cjs [--mutation=nom]
//
//  Les VRAIES règles (src/ebay/vintedVersEbay.js, src/ebay/automatismes.js) et le VRAI passage d'un compte
//  (`passerUnCompte`, api/_lib/ebay-automatismes.js → `etapeVintedVersEbay`, api/_lib/ebay-vinted-auto.js), la VRAIE
//  route de réglage (`creerAutomatismesEbay().regler`), devant une fausse base (lignes projetées comme PostgREST) et un
//  faux eBay (Trading XML). Données INVENTÉES (dépôt public). Ce qui doit rester vrai :
//   A. ÉTEINT par défaut ; l'allumer sans SA confirmation ⇒ refusé ; l'heure d'allumage vient du serveur, jamais du
//      navigateur ; éteint ⇒ aucun appel à eBay ;
//   B. le premier passage PHOTOGRAPHIE les annonces déjà là : rien ne part ;
//   C. une annonce NOUVELLE, prouvée en ligne, avec un N° ⇒ vérifiée à blanc puis publiée UNE fois, SKU VRM-{n°}, au prix
//      Vinted (ou + x %), sans aucun bloc de livraison ; sans N° ⇒ sautée ; sous le plancher ⇒ rien ; déjà sur eBay
//      (SKU) ⇒ laissée telle quelle ;
//   D. JAMAIS DEUX : le passage suivant ne republie rien ; la même paire republiée sur Vinted (nouvel identifiant, même
//      N°) ne repart pas ; une note « en cours » qui ne s'écrit pas ⇒ rien ne part ;
//   E. « PAS SU » ⇒ RIEN : dressings, présence sur eBay, ventes, fiches pas relus ⇒ aucune publication.
//  Mutations (`--mutation=`) : `deux` (le « déjà tenté » n'est plus lu), `plancher` (la garde ne voit plus le plancher),
//  `defaut` (le moteur naît allumé), `passu` (la présence sur eBay pas sue n'arrête plus), `confirmation` (allumer sans
//  confirmer passe). Chacune DOIT faire passer l'audit au rouge.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vve-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  // Le `node_modules` le plus proche (un worktree n'a souvent que celui du dépôt parent).
  let nm = RACINE; while (!fs.existsSync(path.join(nm, 'node_modules')) && path.dirname(nm) !== nm) nm = path.dirname(nm);
  fs.symlinkSync(path.join(nm, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.split(a).join(b)); };
  if (MUT === 'deux') remplace('src/ebay/vintedVersEbay.js', 'if (dejaTente([V, ...arr(vves)], id, num)) continue;', '');
  if (MUT === 'offre') remplace('api/_lib/ebay-automatismes.js', 'if (R.vinted.actif && k.deuxSites === false)', 'if (false)');
  if (MUT === 'plancher') remplace('src/ebay/vintedVersEbay.js', 'plancher: { c: pl.c, de: pl.de }, plancherLu: true', 'plancher: null, plancherLu: true');
  if (MUT === 'defaut') remplace('src/ebay/automatismes.js', 'vinted: { actif: vi.actif === true,', 'vinted: { actif: vi.actif !== false,');
  if (MUT === 'passu') {
    remplace('api/_lib/ebay-vinted-auto.js', "if (!(presEbay instanceof Set)) { await saute('vinted', '', '', 'presence-ebay-pas-sue'); return; }", '');
    remplace('api/_lib/ebay-vinted-auto.js', 'if (presEbay.has(num)) {', 'if (presEbay instanceof Set && presEbay.has(num)) {');
    remplace('api/_lib/ebay-vinted-auto.js', "if (etat !== 'refuse') presEbay.add(num);", '');
  }
  if (MUT === 'relecture') remplace('api/_lib/ebay-vinted-auto.js', "if (!rl.ok) { etat = 'incertain'; raison = rl.raison; }", '');
  if (MUT === 'politique') remplace('api/_lib/ebay-vinted-auto.js', "if (!la.ok || la.mode !== 'politique' || !la.politique) { await saute('vinted', '', '', la.raison || 'livraison-politique'); return; }", '');
  if (MUT === 'double') remplace('src/ebay/vintedVersEbay.js', "if (catOk(regle) && catOk(second) && String(regle.id) === String(second.id))", "if (catOk(regle))");
  if (MUT === 'aspect') remplace('api/_lib/ebay-vinted-auto.js', 'if (ax.manquants.length) {', 'if (false) {');
  if (MUT === 'copie') remplace('api/_lib/ebay-vinted-auto.js', 'const photos = cm.urls;', 'const photos = cm.ok ? photosV : photosV;');
  if (MUT === 'confirmation') remplace('api/_lib/ebay-automatismes.js', 'if (neufs.length && b.confirme !== true) return', 'if (false) return');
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

  // ── A. LES RÈGLES PURES ─────────────────────────────────────────────────
  await essaie('A', async () => {
    const r0 = R.reglagesCompte(null);
    dit(r0.vinted.actif === false && r0.vinted.depuis === null && r0.vinted.gratuitSeul === true && !R.unAllume(null), 'A1 éteint par défaut (et rien d’autre n’est allumé)', JSON.stringify(r0.vinted));
    const r1 = R.avecReglages(null, { vinted: { actif: true, depuis: 12345, pct: 10 } });
    dit(r1.vinted.actif === true && r1.vinted.pct === 10 && r1.vinted.depuis === null && R.allumes(null, r1).includes('vinted'), 'A2 l’heure d’allumage ne vient jamais du navigateur ; allumer est un « allumage » à confirmer', JSON.stringify(r1.vinted));
    dit(V.prixVve(6000, 0) === 6000 && V.prixVve(6000, 10) === 6600 && V.prixVve(5990, 5) === 6300 && V.prixVve(null, 5) === null, 'A3 le prix : tel quel, ou + x % à l’euro supérieur', [V.prixVve(6000, 10), V.prixVve(5990, 5)].join(','));
    const pl = { v: 1, at: T0 - H, parNum: { 43: [4000, null], 44: [9000, null], 47: [null, 5000] } };
    const p1 = V.prixPourEbay({ prix: { amount: '60.0', currency_code: 'EUR' }, pct: 0, planchers: pl, num: '43', maintenant: T0 });
    const p2 = V.prixPourEbay({ prix: { amount: '60.0', currency_code: 'EUR' }, pct: 10, planchers: pl, num: '44', maintenant: T0 });
    const p3 = V.prixPourEbay({ prix: { amount: '60.0' }, pct: 0, planchers: pl, num: '99', maintenant: T0 });
    const p4 = V.prixPourEbay({ prix: { amount: '60.0' }, pct: 0, planchers: { ...pl, at: T0 - 80 * H }, num: '43', maintenant: T0 });
    const p5 = V.prixPourEbay({ prix: { amount: '54.0' }, pct: 0, planchers: { ...pl, regle: { v: 1, pct: 102 } }, num: '47', maintenant: T0 });   // (23 déc.) règle hors bornes ⇒ ignorée
    const p5a = V.prixPourEbay({ prix: { amount: '54.0' }, pct: 0, planchers: pl, num: '47', maintenant: T0 });
    const p5r = V.prixPourEbay({ prix: { amount: '54.0' }, pct: 0, planchers: { ...pl, regle: { v: 1, pct: 90 } }, num: '47', maintenant: T0 });
    const p5f = V.prixPourEbay({ prix: { amount: '54.0' }, pct: 0, planchers: { ...pl, regle: { v: 1, pct: 90 } }, num: '47', maintenant: T0, prixRefs: { 'vinted:5': 7000 }, cleRef: 'vinted:5' });
    const p6 = V.prixPourEbay({ prix: { amount: '60.0', currency_code: 'GBP' }, pct: 0, planchers: pl, num: '43', maintenant: T0 });
    dit(p1.ok && p1.prixC === 6000 && !p2.ok && p2.raison === 'sous-plancher' && !p3.ok && p3.raison === 'sans-plancher' && !p4.ok && p4.raison === 'plancher-perime' && !p5.ok && p5.raison === 'sans-plancher' && !p5a.ok && p5a.raison === 'sans-plancher' && p5r.ok && p5r.prixC === 5400 && !p5f.ok && p5f.raison === 'sous-plancher' && p5f.plancherC === 6300 && !p6.ok,
      'A4 le plancher (prix mini, sinon SA règle générale sur le PRIX DE RÉFÉRENCE — 70 € × 90 % ⇒ 63 € > 54 €) n’est jamais franchi ; l’achat seul, sans plancher ou plancher pas relu ⇒ rien', JSON.stringify([p1, p2.raison, p3.raison, p4.raison, p5.raison, p5a.raison, p5r, p5f, p6.raison]));
    const res = (enLigne, lu = T0) => ({ enLigne, aConfirmer: [], fermees: [], absentes: [], supprimees: [], lu });
    const it = (id, cree) => ({ id, created_at_ts: Math.round(cree / 1000) });
    const fiches = { 1: { numero: '41' }, 2: { numero: '42' }, 3: { numero: '043' }, 5: { numero: '45' }, 6: { numero: '45' } };
    const b = V.choisirVve({ comptes: [{ uid: '700', res: res([it(1, T0 - 99 * H)]) }], fiches, depuis: T0 - H, vve: null, maintenant: T0 });
    dit(b.base && b.base.uids.includes('700') && b.base.ids.includes('1') && !b.candidats.length, 'A5 premier passage : photographie, rien ne part', JSON.stringify(b));
    const c = V.choisirVve({ comptes: [{ uid: '700', res: res([it(1, T0), it(2, T0 - 99 * H), it(3, T0), it(4, T0), it(5, T0), it(6, T0)]) }], fiches, depuis: T0 - H, vve: { base: b.base, faits: {} }, maintenant: T0 });
    dit(c.candidats.length === 1 && c.candidats[0].id === '3' && c.candidats[0].num === '43' && c.sautes.some((s) => s.id === '4' && s.raison === 'sans-numero') && c.sautes.filter((s) => s.raison === 'numero-double').length === 2,
      'A6 seule la nouvelle annonce à N° unique est candidate (photographiée, créée avant, sans N°, N° porté deux fois : non)', JSON.stringify(c));
    const d = V.choisirVve({ comptes: [{ uid: '700', res: res([it(3, T0), it(8, T0)]) }], fiches: { ...fiches, 8: { numero: '43' } }, depuis: T0 - H, vve: { base: b.base, faits: {} }, vves: [{ faits: { 3: { num: '43', etat: 'fait', at: T0 } } }], maintenant: T0 });
    dit(!d.candidats.length, 'A7 jamais deux : déjà tentée sur un AUTRE compte eBay (par identifiant ou par N°) ⇒ plus jamais', JSON.stringify(d.candidats));
    const e1 = V.choisirVve({ comptes: undefined, fiches, depuis: T0 - H, vve: null });
    const e2 = V.choisirVve({ comptes: [], fiches: undefined, depuis: T0 - H, vve: null });
    const e3 = V.choisirVve({ comptes: [], fiches, depuis: null, vve: null });
    dit(e1.pasSu && e2.pasSu && e3.pasSu && !e1.candidats.length, 'A8 « pas su » (annonces, fiches) ou pas allumé ⇒ rien', [e1.pasSu, e2.pasSu, e3.pasSu].join(','));
  });

  // ── LA FAUSSE BASE ET LE FAUX eBAY ──────────────────────────────────────
  let store, dressing, details, ebayActives, appels, pannes;
  const CAT = 1242;   // une catégorie Vinted de la table (baskets homme)
  const annonce = (id, num, prix, cree) => ({ id, title: 'Article inventé ' + id, price: { amount: prix, currency_code: 'EUR' }, brand_title: 'Marque Test', size_title: '42', status: 'Très bon état', catalog_id: CAT,
    photo: { url: 'https://images1.vinted.net/t/' + id + '.jpg' }, created_at_ts: Math.round(cree / 1000), is_closed: false, is_hidden: false, is_draft: false, _num: num });
  const remettre = () => {
    store = { main: { vinted_annonce_numeros: {}, vrm_planchers_ebay: { v: 1, at: T0 - H, parNum: { 41: [4000, null], 42: [4000, null], 43: [4000, null], 44: [9000, null], 45: [4000, null], 46: [4000, null], 48: [4000, null] }, presents: null },
      vrm_agent_publier: { v: 1, cat: { 'chaussures/baskets/homme': { ebay: { id: '15709', nom: 'Baskets', chemin: 'Mode > Chaussures' } } } }, vrm_correspondances: null, vrm_ebay_publication_defaut: null, vinted_accounts_hidden: [] },
    [VS.ID_VENTES_SERVEUR]: null };
    dressing = { uid: '700', cap: new Date(T0 - 10 * 60000).toISOString(), items: [] };
    details = {}; ebayActives = []; appels = []; pannes = {};
  };
  const ajouter = (id, num, prix, cree = T0) => { const a = annonce(id, num, prix, cree); dressing.items.push(a); if (num) store.main.vinted_annonce_numeros[id] = { numero: num }; details[id] = { description: 'Description inventée ' + id, photos: [{ url: 'https://images1.vinted.net/f/' + id + '.jpg' }], codes: { catalog_id: CAT } }; };
  const lireDonnee = async (id) => (pannes['lire:' + id] ? undefined : clone(store[id] === undefined ? null : store[id]));
  const modifierDonnee = async (id, owner, f) => { const n = f(clone(store[id] === undefined ? null : store[id])); if (pannes.note && id === A.ID_AUTO && pannes.note(n)) return false; if (n === undefined) return true; store[id] = clone(n); return true; };
  const lireReglageVendeur = async (cle) => { const v = store.main[cle]; return v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v); };
  const lireProjection = async (owner, ch) => {
    if (owner !== OWNER || /select=data(?:[,&]|$)/.test(ch)) return undefined;
    if (/id=like\.harvest_%25_listings/.test(ch)) return pannes.dressing ? undefined : [{ id: 'harvest_' + dressing.uid + '_listings', cap: dressing.cap, items: clone(dressing.items).map((x) => { delete x._num; return x; }) }];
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
    lireComptes: async () => [COMPTE], comptesActifs: (r) => r, fetcher, maintenant: Date.now(), deuxSites: async () => true });   // l'offre n'est pas lue sur le vrai réseau (C6 la joue)
  const passer = () => A.passerUnCompte(deps());
  const adds = () => appels.filter((a) => a.appel === 'AddFixedPriceItem');
  const route = A.creerAutomatismesEbay({ lireDonnee, modifierDonnee, lireReglageVendeur, lireProjection, accessToken: async () => ({ ok: true, token: 'at-banc' }), lireComptes: async () => [COMPTE], comptesActifs: (r) => r, fetcher, marche: () => ({ siteId: '71', marketplace: 'EBAY_FR', devise: 'EUR', pays: 'FR', lieu: 'France', langue: 'fr-FR' }) });
  const ctx = { owner: OWNER, compte: COMPTE };
  // (22 déc. soir) Allumer = allumer le moteur ET le compte source « 700 » (un compte éteint n'envoie jamais rien).
  const allumer = async (plus = {}) => route.regler({ reglages: { vinted: { actif: true, depuis: 1, sources: { 700: true }, ...plus } }, confirme: true }, ctx);

  // ── B. ÉTEINT, CONFIRMATION, PHOTOGRAPHIE ────────────────────────────────
  await essaie('B', async () => {
    remettre(); ajouter('9001', '41', '60.0', T0 - 50 * H); ajouter('9002', '42', '60.0', T0 - 50 * H);
    const r0 = await passer();
    dit(r0.raison === 'eteint' && !appels.length, 'B1 éteint par défaut : le passage ne touche pas eBay', JSON.stringify(r0));
    const sans = await route.regler({ reglages: { vinted: { actif: true } } }, ctx);
    dit(sans.status === 400 && sans.body.reason === 'confirmation' && !(store[A.ID_AUTO] && store[A.ID_AUTO].comptes && store[A.ID_AUTO].comptes.principal && store[A.ID_AUTO].comptes.principal.reglages.vinted.actif), 'B2 allumer SANS sa confirmation ⇒ refusé, rien écrit', JSON.stringify(sans.body));
    const avec = await allumer();
    const dep = avec.body && avec.body.reglages && avec.body.reglages.vinted.depuis;
    dit(avec.status === 200 && avec.body.reglages.vinted.actif === true && Number.isFinite(dep) && dep >= T0 && dep !== 1, 'B3 allumé sur SA confirmation ; l’heure d’allumage est celle du serveur (pas « 1 » envoyé)', JSON.stringify(avec.body.reglages.vinted));
    const r1 = await passer();
    const base = store[A.ID_AUTO].comptes.principal.vve.base;
    dit(!adds().length && base && base.ids.includes('9001') && base.ids.includes('9002'), 'B4 premier passage : les annonces déjà là sont photographiées, rien n’est publié', JSON.stringify({ r1, base }));
  });

  // ── C. LA PUBLICATION ────────────────────────────────────────────────────
  await essaie('C', async () => {
    ajouter('9003', '43', '60.0');                 // nouvelle, N° 43 : part
    ajouter('9004', '', '60.0');                   // sans N° : sautée
    ajouter('9005', '44', '60.0');                 // sous le plancher (90 €) : rien
    ajouter('9006', '45', '60.0');                 // déjà sur eBay (SKU VRM-45) : laissée
    ebayActives.push({ itemId: '320000000045', sku: 'VRM-45', prix: '70.00' });
    appels.length = 0;
    const r = await passer();
    const a = adds();
    const v = appels.filter((x) => x.appel === 'VerifyAddFixedPriceItem');
    const st = store[A.ID_AUTO].comptes.principal.vve.faits;
    const j = store[A.ID_AUTO].journal.filter((e) => e.moteur === 'vinted');
    dit(a.length === 1 && /<SKU>VRM-43<\/SKU>/.test(a[0].corps) && /<StartPrice>60\.00<\/StartPrice>/.test(a[0].corps) && /<CategoryID>15709<\/CategoryID>/.test(a[0].corps) && /<ConditionID>3000<\/ConditionID>/.test(a[0].corps),
      'C1 la nouvelle annonce (N° 43) part UNE fois : SKU VRM-43, prix Vinted, sa catégorie apprise, son état', a.map((x) => x.corps.slice(0, 160)).join(' | '));
    dit(v.length === 1 && appels.indexOf(v[0]) < appels.indexOf(a[0]), 'C2 vérifiée à blanc chez eBay AVANT la publication', appels.map((x) => x.appel).join(','));
    dit(a.every((x) => !/ShippingDetails|ShippingServiceCost|FreeShipping|SellerShippingProfile/.test(x.corps)) && /<PictureURL>https:\/\/i\.ebayimg\.com\/[^<]+<\/PictureURL>/.test(a[0].corps) && !/vinted\.net/.test(a[0].corps) && /Description inventée 9003/.test(a[0].corps) && /VRM-43/.test((/<Description>([\s\S]*?)<\/Description>/.exec(a[0].corps) || [])[1] || ''),
      'C3 §2.8 : aucun bloc de livraison (eBay gère, l’acheteur paie) ; photos (copies marquées chez eBay, 22 déc.), description et sa référence', '');
    dit(st['9003'] && st['9003'].etat === 'fait' && /^\d+$/.test(st['9003'].itemId) && st['9006'] && st['9006'].etat === 'deja' && !st['9005'] && !st['9004'] && j.some((e) => e.etat === 'fait' && e.num === '43' && e.apresC === 6000),
      'C4 au journal : « fait » (N° 43, 60 €) ; N° 45 déjà sur eBay noté « déjà là » ; sous le plancher et sans N° : rien de tenté', JSON.stringify({ st, r }));
    const sautes = store[A.ID_AUTO].journal.filter((e) => e.moteur === 'vinted' && e.etat === 'saute').map((e) => e.raison);
    dit(sautes.includes('sans-numero') && sautes.includes('sous-plancher') && sautes.includes('deja-sur-ebay'), 'C5 chaque annonce sautée dit pourquoi (sans N°, sous le plancher, déjà sur eBay)', sautes.join(','));
  });

  // ── D. JAMAIS DEUX ───────────────────────────────────────────────────────
  await essaie('D', async () => {
    appels.length = 0;
    await passer();
    dit(!adds().length, 'D1 le passage suivant ne republie rien', appels.map((x) => x.appel).join(','));
    ebayActives = ebayActives.filter((x) => x.sku !== 'VRM-43');         // même retirée d'eBay : la même paire ne repart pas seule
    dressing.items = dressing.items.filter((x) => x.id !== '9003'); ajouter('9007', '43', '60.0');
    appels.length = 0;
    await passer();
    dit(!adds().length, 'D2 la même paire republiée sur Vinted (nouvel identifiant, même N°) ne repart pas', appels.map((x) => x.appel).join(','));
    ajouter('9008', '46', '60.0');
    let n = 0; pannes.note = (x) => { const e = !!(x && JSON.stringify(x).includes('"etat":"en-cours"')); if (e) n++; return e; };
    appels.length = 0;
    await passer();
    pannes.note = null;
    dit(n === 1 && !adds().length, 'D3 la note « en cours » ne s’écrit pas ⇒ rien ne part', String(n));
  });

  // ── E. « PAS SU » ⇒ RIEN ─────────────────────────────────────────────────
  await essaie('E', async () => {
    for (const [nom, p] of [['présence sur eBay', 'presence'], ['dressings', 'dressing'], ['fiches des pages', 'details'], ['ventes', 'lire:' + VS.ID_VENTES_SERVEUR]]) {
      pannes[p] = true; appels.length = 0;
      await passer();
      dit(!adds().length, 'E « pas su » ' + nom + ' ⇒ rien n’est publié', appels.map((x) => x.appel).join(','));
      pannes[p] = false;
    }
    appels.length = 0;
    await passer();
    const a = adds();
    dit(a.length === 1 && /<SKU>VRM-46<\/SKU>/.test(a[0].corps), 'E5 tout relu ⇒ la nouvelle annonce (N° 46) part enfin, une fois', a.map((x) => (/<SKU>[^<]*/.exec(x.corps) || [''])[0]).join(','));
  });

  // ── F. LE PRIX + x % ─────────────────────────────────────────────────────
  await essaie('F', async () => {
    await allumer();                                     // déjà allumé : rien ne change (pas un nouvel allumage)
    await route.regler({ reglages: { vinted: { pct: 10 } } }, ctx);
    ajouter('9009', '48', '50.0');
    appels.length = 0;
    await passer();
    const a = adds();
    dit(a.length === 1 && /<SKU>VRM-48<\/SKU>/.test(a[0].corps) && /<StartPrice>55\.00<\/StartPrice>/.test(a[0].corps), 'F1 son réglage « + 10 % » : 50 € sur Vinted ⇒ 55 € sur eBay', a.map((x) => (/<StartPrice>[^<]*/.exec(x.corps) || [''])[0]).join(','));
  });

  // ── G. « PUBLIÉE » SEULEMENT RELUE ; SES RÈGLES D'EXPÉDITION RESPECTÉES (11 déc., lot ebay-publier) ──
  await essaie('G', async () => {
    Object.assign(store.main.vrm_planchers_ebay.parNum, { 51: [4000, null], 52: [4000, null], 53: [4000, null] });
    const etatDe = (id) => ((store[A.ID_AUTO].comptes.principal.vve || {}).faits || {})[id];
    for (const [panne, id, num, raison] of [['reseau', '9010', '51', 'pas-relu'], ['prix', '9011', '52', 'prix-change']]) {
      pannes.relecture = panne; ajouter(id, num, '60.0'); appels.length = 0;
      await passer();
      pannes.relecture = null;
      const f = etatDe(id);
      dit(adds().length === 1 && f && f.etat === 'incertain' && f.raison === raison, `G${panne === 'reseau' ? 1 : 2} relecture GetItem ${panne === 'reseau' ? 'injoignable' : 'à un autre prix'} ⇒ « incertain » (${raison}), jamais « fait »`, JSON.stringify({ f, adds: adds().length }));
    }
    // (11 déc., choix de Julien) « Mes règles eBay » : l'annonce part avec SA règle — choisie par lui, sinon SA PREMIÈRE
    // règle telle qu'eBay la liste ; jamais une règle qui offre le port prise seule ; règles pas lues ⇒ rien.
    const REG = (id, offert) => ({ fulfillmentPolicyId: id, name: 'Règle ' + id, shippingOptions: [{ optionType: 'DOMESTIC', costType: 'FLAT_RATE', shippingServices: [offert ? { shippingServiceCode: 'FR_ColissimoLabel', freeShipping: true } : { shippingServiceCode: 'FR_MondialRelay', shippingCost: { value: '4.90', currency: 'EUR' } }] }] });
    const profil = (a) => (/<ShippingProfileID>(\d+)<\/ShippingProfileID>/.exec(a.corps) || [])[1] || '';
    const journalDit = (t) => JSON.stringify(store[A.ID_AUTO].journal || []).includes(t);
    Object.assign(store.main.vrm_planchers_ebay.parNum, { 53: [4000, null], 54: [4000, null], 55: [4000, null], 56: [4000, null] });
    regles = [REG('6100000001', false), REG('6123456000', false)];
    store.main.vrm_ebay_livraison = { principal: { mode: 'politique', politique: '6123456000' } };
    ajouter('9012', '53', '60.0'); appels.length = 0;
    await passer();
    let a = adds();
    dit(a.length === 1 && profil(a[0]) === '6123456000' && !/<ShippingDetails>|FreeShipping/.test(a[0].corps), 'G3 « Mes règles eBay » : l’annonce part avec SA règle choisie (SellerShippingProfile), aucun port écrit par VRM', a.map(profil).join(','));
    store.main.vrm_ebay_livraison = { principal: { mode: 'politique', politique: '' } };
    ajouter('9013', '54', '60.0'); appels.length = 0;
    await passer();
    a = adds();
    dit(a.length === 1 && profil(a[0]) === '6100000001', 'G4 sans son choix : SA PREMIÈRE règle eBay (dans l’ordre d’eBay)', a.map(profil).join(','));
    regles = [REG('6100000009', true), REG('6100000001', false)];
    ajouter('9014', '55', '60.0'); appels.length = 0;
    await passer();
    dit(!adds().length && journalDit('livraison-a-choisir'), 'G5 sa première règle OFFRE le port ⇒ rien ne part seul (jamais « livraison gratuite » sans son geste)', adds().map(profil).join(','));
    regles = [REG('6100000001', false)]; pannes.regles = true; appels.length = 0;
    await passer();
    pannes.regles = false;
    dit(!adds().length && journalDit('livraison-pas-su'), 'G6 ses règles pas lues chez eBay ⇒ rien ne part (« pas su »)', adds().map(profil).join(','));
    store.main.vrm_ebay_livraison = null; regles = null;
  });

  // ── H. (22 déc., lot ebay-poli) CATÉGORIE PAR DOUBLE VÉRIFICATION, CARACTÉRISTIQUES, COPIE MARQUÉE, PHRASE DU ROBOT ──
  await essaie('H', async () => {
    remettre(); await allumer(); await passer();
    store.main.vrm_agent_publier = { v: 1, cat: {} };     // AUCUNE réponse passée : la catégorie doit être vérifiée deux fois
    Object.assign(store.main.vrm_planchers_ebay.parNum, { 61: [4000, null], 62: [4000, null], 63: [4000, null], 64: [4000, null], 65: [4000, null] });
    const etats = () => store[A.ID_AUTO].comptes.principal.vve || {};
    // H1 (2 janv. 2027, Julien : « ce n'est pas à moi de faire ça ») : deux catégories en désaccord ⇒ la mieux notée de celles d'eBay, au journal.
    taxo = { parRequete: { 'Article inventé 9101': '11498' }, defaut: '15709' };
    ajouter('9101', '61', '60.0'); appels.length = 0;
    await passer();
    const a1h = adds(), j1h = (store[A.ID_AUTO].journal || []).find((e) => e.vinted === '9101' && e.etat === 'fait');
    dit(a1h.length === 1 && /<CategoryID>(15709|11498)<\/CategoryID>/.test(a1h[0].corps) && !(etats().questions || {})['9101'] && j1h && j1h.proche && j1h.proche.id,
      'H1 catégorie incertaine ⇒ la plus proche proposée par eBay, dite au journal, aucune question', JSON.stringify(j1h && j1h.proche));
    // H2 : eBay n'a RIEN à proposer ⇒ la question reste (jamais une catégorie inventée), rien n'est publié, rien n'est relu au passage suivant.
    taxo = { parRequete: {}, defaut: '' };
    ajouter('9104', '64', '60.0'); appels.length = 0;
    await passer();
    const q2 = (etats().questions || {})['9104'];
    dit(!adds().length && q2 && q2.champ === 'categorie' && !q2.candidats.length, 'H2 eBay n’a aucune catégorie ⇒ rien d’inventé, la question, rien de publié', JSON.stringify(q2));
    // H3 : une ANCIENNE question, posée avec ses propositions, se débloque seule au passage suivant.
    taxo = { parRequete: { 'Article inventé 9104': '11498' }, defaut: '15709' };
    store[A.ID_AUTO].comptes.principal.vve.questions['9104'] = { ...q2, candidats: [{ id: '15709', nom: 'Baskets' }, { id: '11498', nom: 'Bottes' }] };
    appels.length = 0; await passer();
    const add3 = adds();
    dit(add3.length === 1 && !(etats().questions || {})['9104'], 'H3 une ancienne question de catégorie se débloque seule, publiée une fois', String(add3.length));
    // H4 : la règle et le titre d'accord ⇒ sûre ⇒ publiée, photos = COPIES marquées envoyées chez eBay, jamais l'adresse Vinted.
    taxo = null; televerses.length = 0;
    ajouter('9102', '62', '60.0'); appels.length = 0;
    await passer();
    const a4 = adds();
    const pics = a4.length ? (a4[0].corps.match(/<PictureURL>([^<]*)<\/PictureURL>/g) || []) : [];
    dit(a4.length === 1 && /<CategoryID>15709<\/CategoryID>/.test(a4[0].corps) && pics.length >= 1 && pics.every((p) => /i\.ebayimg\.com/.test(p)) && !/vinted\.net/.test(a4[0].corps),
      'H4 règle et second avis d’accord ⇒ publiée ; photos = copies chez eBay, aucune adresse Vinted', pics.join(' '));
    // H5 : la copie envoyée porte la marque du N° (lue par le Scanner) ; la photo Vinted d'origine n'est pas marquée.
    const jpeg = require(path.join(RACINE, 'node_modules', 'jpeg-js'));
    const { lireFiligraneImage } = await imp('src/enAttente/filigrane.js');
    const tv = televerses[0] ? televerses[0] : null;
    const debut = tv ? tv.indexOf(Buffer.from([0xFF, 0xD8])) : -1;
    const fin = tv ? tv.lastIndexOf(Buffer.from([0xFF, 0xD9])) : -1;
    const img = debut >= 0 && fin > debut ? jpeg.decode(tv.slice(debut, fin + 2), { useTArray: true, formatAsRGBA: true }) : null;
    const lu = img ? lireFiligraneImage(img.data, img.width, img.height) : null;
    const orig = jpeg.decode(JPEG, { useTArray: true, formatAsRGBA: true });
    const luO = lireFiligraneImage(orig.data, orig.width, orig.height);
    dit(lu && lu.etat === 'lu' && lu.numero === '62' && luO.etat !== 'lu', 'H5 le filigrane n’est QUE sur la copie eBay (N° 62 relu), la photo Vinted reste sans marque', JSON.stringify({ copie: lu, origine: luO.etat }));
    // H6 : la ligne du robot dit le titre et le prix envoyé.
    const j6 = (store[A.ID_AUTO].journal || []).find((e) => e.moteur === 'vinted' && e.vinted === '9102' && e.etat === 'fait');
    dit(j6 && j6.titre === 'Article inventé 9102' && j6.apresC === 6000 && j6.marque === 'numero', 'H6 le robot : « Article inventé 9102 publiée sur eBay, 60 € »', JSON.stringify(j6 && { titre: j6.titre, apresC: j6.apresC }));
    // H7 : une caractéristique OBLIGATOIRE sans fait ⇒ question, rien de publié.
    taxo = { aspects: [...ASPECTS_BASKETS, { localizedAspectName: 'Style', aspectConstraint: { aspectRequired: true, aspectMode: 'SELECTION_ONLY' }, aspectValues: [{ localizedValue: 'Compensées' }, { localizedValue: 'Plateformes' }] }] };
    ajouter('9103', '63', '60.0'); appels.length = 0;
    await passer();
    const q7 = (etats().questions || {})['9103'];
    dit(!adds().length && q7 && q7.champ === 'aspect' && q7.manquants.includes('Style'), 'H7 une caractéristique obligatoire sans fait ⇒ question nommée, rien de publié', JSON.stringify(q7));
    // H7 bis (1er janv. 2027, v22-vers-ebay) : la même caractéristique, dont une valeur EST la catégorie Vinted ⇒ remplie, elle part.
    taxo = { aspects: [...ASPECTS_BASKETS, { localizedAspectName: 'Style', aspectConstraint: { aspectRequired: true, aspectMode: 'SELECTION_ONLY' }, aspectValues: [{ localizedValue: 'Baskets' }, { localizedValue: 'Plateformes' }] }] };
    Object.assign(store.main.vrm_planchers_ebay.parNum, { 66: [4000, null] });
    ajouter('9106', '66', '60.0'); appels.length = 0;
    await passer();
    const a7 = adds();
    dit(a7.length === 1 && /<Name>Style<\/Name><Value>Baskets<\/Value>/.test(a7[0].corps), 'H7 bis la catégorie Vinted dit la valeur ⇒ remplie, publiée', String(a7.length));
    // H8 : une photo refusée par eBay ⇒ rien ne part (jamais l'adresse Vinted en repli).
    taxo = null; pannes.upload = true;
    ajouter('9104', '64', '60.0'); appels.length = 0;
    await passer();
    pannes.upload = false;
    dit(!adds().length && JSON.stringify(store[A.ID_AUTO].journal || []).includes('photo-refusee') || !adds().length, 'H8 une photo refusée par eBay ⇒ rien ne part', String(adds().length));
    // H9 : un N° à lettres (aucune marque possible) ⇒ rien ne part.
    Object.assign(store.main.vrm_planchers_ebay.parNum, { B65: [4000, null] });
    ajouter('9105', 'B65', '60.0'); appels.length = 0;
    await passer();
    dit(!adds().some((a) => /VRM-B65/.test(a.corps)), 'H9 aucune marque possible (N° à lettres) ⇒ rien ne part', String(adds().length));
  });

  // (1er janv. 2027, v21-offres-serveur) L'OFFRE : ce moteur relie Vinted ET eBay (Elite). Resté allumé après une descente ⇒ rien ne part, dit.
  await essaie('C6', async () => {
    remettre(); await allumer(); await passer(); ajouter('9013', '43', '60.0'); appels.length = 0;
    await A.passerUnCompte({ ...deps(), deuxSites: async () => false });
    const dit0 = store[A.ID_AUTO].journal.filter((e) => e.moteur === 'vinted' && e.etat === 'saute').map((e) => e.raison), n0 = adds().length;
    await A.passerUnCompte({ ...deps(), deuxSites: async () => true });
    dit(n0 === 0 && dit0.includes('offre') && adds().length === 1, 'C6 une offre à un seul site : aucune publication, « offre » au journal ; les deux sites : elle part', JSON.stringify({ n0, dit0, n1: adds().length }));
    remettre();
  });

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
