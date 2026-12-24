// ════════════════════════════════════════════════════════════════════════════
// AUDIT eBAY PLUS (9 déc. 2026, lot ebay-plus) — ventes réussies, mode absence, code promo public.
// EXÉCUTE la vraie route `api/ebay.js` (§4.10) contre un FAUX eBay (jeton d'application, Marketplace Insights,
// Trading GetStore / GetStorePreferences / SetStorePreferences / GetMyeBaySelling, Marketing) et une fausse base
// cloisonnée. Aucun appel réel ; données inventées.
//   node scripts/audit-ebay-plus.cjs              (contre le code du dépôt)
//   node scripts/audit-ebay-plus.cjs --mutation   (chaque mutation de api/_lib/ebay-plus.js doit rougir)
// On exige :
//   A. VENTES RÉUSSIES — des FAITS seulement : accès restreint (invalid_scope) ⇒ `acces:'restreint'` + lien Terapeak
//      pré-rempli, AUCUN appel Insights ; accès ouvert ⇒ n, médiane, fourchette, délai justes (vente d'une autre devise
//      écartée et comptée, vente de plus de 90 j ignorée) ; la réponse ne porte QUE les clés de CLES_FAITS et AUCUN mot
//      de prix proposé (conseillé, suggéré, recommandé, cible) — CLAUDE.md §3 (11 oct.) ;
//   B. CODE PROMO — PUBLIC seulement (couponType PUBLIC_MULTI_USE ; une demande « privée » refusée, zéro envoi) ; fin
//      obligatoire ; JAMAIS sous le plancher (prix vu − remise ≥ prix mini, sinon achat + 10 %) ; sans plancher ⇒
//      exclue et DITE ; planchers périmés ⇒ rien ; sans `confirme` ⇒ rien ; `codeverifier` n'envoie rien ;
//      applyFreeShipping:false (§2.8) ; 5xx ⇒ 504 incertain ; 403 ⇒ reason 'scope' ; arrêt : en cours ⇒ pause,
//      une promotion qui n'est pas un code n'est jamais touchée ;
//   C. MODE ABSENCE — boutique ⇒ état relu ; SON toucher (`confirme`) ⇒ SetStorePreferences puis relu ; sans
//      `confirme` ⇒ rien ; sans boutique ⇒ `boutique:false` + lien Time away, aucun Set ;
//   D. l'app (src/ebay/ebayPlus.js, EbayPlus.jsx) : la demande porte `visibilite:'publique'`, aucun « PRIVATE » dans
//      le code ; les routes sont câblées dans api/ebay.js et les écritures journalisées (`commerciales`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const LIB = path.join(RACINE, 'api', '_lib', 'ebay-plus.js');

// ── --mutation : chaque mutation de la règle doit rendre l'audit ROUGE ──────────
if (process.argv.includes('--mutation')) {
  const orig = fs.readFileSync(LIB, 'utf8');
  const MUTS = [
    ['prix proposé dans les faits', [["'q']);", "'q', 'prixConseille']);"], ['ecartees, jours: JOURS_VENTES, q,', 'ecartees, jours: JOURS_VENTES, q, prixConseille: eur(mediane(prix)),']]],
    ['code privé', [["COUPON_PUBLIC = 'PUBLIC_MULTI_USE'", "COUPON_PUBLIC = 'PRIVATE_MULTI_USE'"]]],
    ['demande privée acceptée', [["if (b.visibilite != null && b.visibilite !== 'publique')", 'if (false)']]],
    ['sous le plancher accepté', [['apresC == null || apresC < pl || apresC < 100', 'apresC == null || apresC < 100']]],
    ['sans plancher inclus', [["if (pl == null) { exclues.push({ itemId: id, titre: a.titre || '', raison: 'sans-plancher' }); continue; }", '']]],
    ['fin facultative', [["if (b.fin == null || b.fin === '') return { err: 'La date de fin est obligatoire.', reason: 'fin' };", "if (b.fin == null || b.fin === '') b = { ...b, fin: new Date(maintenant + 30 * 86400000 - 120000).toISOString() };"]]],
    ['livraison gratuite', [['applyFreeShipping: false,\n    couponConfiguration', 'applyFreeShipping: true,\n    couponConfiguration']]],
    ['absence sans confirmation', [["if (b.confirme !== true) return echec('Geste non confirmé : rien n\\'a changé.', 400, 'confirmation');", '']]],
  ];
  let rouges = 0;
  const restaurer = () => { try { fs.writeFileSync(LIB, orig); } catch (_) {} };
  process.on('exit', restaurer); process.on('SIGINT', () => { restaurer(); process.exit(130); });
  try {
    for (const [nom, rempl] of MUTS) {
      let s = orig, ok = true;
      for (const [a, b] of rempl) { if (!s.includes(a)) { ok = false; break; } s = s.split(a).join(b); }
      if (!ok) { console.log('KO  mutation « ' + nom + ' » : motif introuvable (la règle a changé : mets la mutation à jour)'); continue; }
      fs.writeFileSync(LIB, s);
      const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 120000 });
      const rouge = r.status !== 0;
      if (rouge) rouges++;
      console.log((rouge ? 'OK  ' : 'KO  ') + 'mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTE VERT'));
      if (!rouge) console.log(String(r.stdout || '').split('\n').slice(-4).join('\n'));
    }
  } finally { restaurer(); }
  const ok = rouges === MUTS.length;
  console.log(ok ? `✅ audit-ebay-plus --mutation : ${rouges}/${MUTS.length} mutations rougissent` : `❌ audit-ebay-plus --mutation : ${rouges}/${MUTS.length} seulement`);
  process.exit(ok ? 0 : 1);
}

let ko = 0, okn = 0;
const dit = (c, m, d) => { if (c) okn++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const essaie = async (q, f) => { try { await f(); } catch (e) { dit(false, q + ' (a levé)', String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')); } };

const J = '22222222-2222-2222-2222-222222222222';
const JWT_J = 'eyJh.jeton-plus.sig';
process.env.VRM_OWNER_UID = J;
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'secret-de-banc'; process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
const JOUR = 864e5, T0 = Date.now();

// ── la fausse base ──
let lignes = [];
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
const planchers = (parNum, plus = {}) => ({ v: 1, at: T0 - 3600000, parNum, ...plus });
const remettreBase = (pl) => {
  lignes = [{ owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-de-J', saved_at: 1 } },
    { owner: J, id: 'main', data: { vrm_planchers_ebay: pl || planchers({ 41: [8000, null], 42: [5500, 5000] }) } }];   // (23 déc.) 42 : son prix mini 55 € (l'achat seul ne fait plus de plancher)
};

// ── le faux eBay ──
let EB = {}, journal = [];
const remettreEbay = () => {
  EB = {
    insights: 'restreint', boutique: true, vacances: { on: false }, marketing: 'ok', post: 'ok',
    items: {
      '120000000001': { sku: 'VRM-41', prix: '100.00' },   // plancher 80 (mini)
      '120000000002': { sku: 'VRM-42', prix: '60.00' },    // plancher 55 (achat 50 + 10 %)
      '120000000004': { sku: 'VRM-99', prix: '60.00' },    // sans plancher
    },
    promos: [
      { promotionId: '9001', name: 'Soldes', promotionStatus: 'RUNNING', promotionType: 'MARKDOWN_SALE', startDate: '2026-12-01T00:00:00Z', endDate: '2026-12-20T00:00:00Z' },
      { promotionId: '9003', name: 'VRM HIVER10', promotionStatus: 'RUNNING', promotionType: 'CODED_COUPON', couponConfiguration: { couponCode: 'HIVER10', couponType: 'PUBLIC_MULTI_USE' }, startDate: '2026-12-01T00:00:00Z', endDate: '2026-12-20T00:00:00Z' },
    ],
  };
  journal = [];
};
const iso = (j) => new Date(T0 - j * JOUR).toISOString();
const VENTES = () => ({ itemSales: [
  { itemId: 'v1', title: 'Dunk Low Panda 42', lastSoldDate: iso(5), lastSoldPrice: { value: '90.00', currency: 'EUR' }, totalSoldQuantity: 1, itemCreationDate: iso(15) },
  { itemId: 'v2', title: 'Dunk Low Panda 42', lastSoldDate: iso(20), lastSoldPrice: { value: '110.00', currency: 'EUR' }, totalSoldQuantity: 2, itemCreationDate: iso(24) },
  { itemId: 'v3', title: 'Dunk Low Panda 42', lastSoldDate: iso(30), lastSoldPrice: { value: '70.00', currency: 'EUR' }, totalSoldQuantity: 1 },
  { itemId: 'v4', title: 'Dunk Low Panda 42', lastSoldDate: iso(10), lastSoldPrice: { value: '80.00', currency: 'GBP' }, totalSoldQuantity: 1 },
  { itemId: 'v5', title: 'Dunk Low Panda 42', lastSoldDate: iso(120), lastSoldPrice: { value: '40.00', currency: 'EUR' }, totalSoldQuantity: 1 },
] });
const XML_OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
const XML_KO = (appel, msg, code) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><ShortMessage>${msg}</ShortMessage><LongMessage>${msg}</LongMessage><ErrorCode>${code}</ErrorCode><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification></Errors></${appel}Response>`;
const ITEM = (id, a) => `<Item><ItemID>${id}</ItemID><Title>Paire inventée ${id.slice(-2)}</Title><SKU>${a.sku}</SKU><Currency>EUR</Currency><StartPrice currencyID="EUR">${a.prix}</StartPrice><ListingType>FixedPriceItem</ListingType><Quantity>1</Quantity>`
  + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>Active</ListingStatus></SellingStatus><ListingDetails><StartTime>${iso(10)}</StartTime></ListingDetails><WatchCount>0</WatchCount></Item>`;
const rep = (corps, status = 200, h = {}) => new Response(corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json', ...h } });
const xmlRep = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
const balise = (s, t) => (new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return String(h.Authorization || h.authorization || '') === 'Bearer ' + JWT_J ? rep({ id: J, email: 'j@exemple.test' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('ebay.com')) {
    const corps = String(opts.body || '');
    const appel = h['X-EBAY-API-CALL-NAME'] || '';
    journal.push({ appel, u, m, corps });
    if (u.includes('/identity/v1/oauth2/token')) {
      if (/client_credentials/.test(corps) && decodeURIComponent(corps).includes('buy.marketplace.insights')) {
        return EB.insights === 'restreint' ? rep({ error: 'invalid_scope', error_description: 'The requested scope is invalid' }, 400) : rep({ access_token: 'at-app-insights', expires_in: 7200 });
      }
      return rep({ access_token: 'at-J', expires_in: 7200 });
    }
    if (u.includes('/buy/marketplace_insights/')) return rep(VENTES());
    if (appel === 'GetStore') return xmlRep(EB.boutique ? XML_OK('GetStore', '<Store><Name>Boutique inventée</Name></Store>') : XML_KO('GetStore', 'The user does not have a store.', '13003'));
    if (appel === 'GetStorePreferences') return xmlRep(XML_OK('GetStorePreferences', `<StorePreferences><VacationPreferences><OnVacation>${EB.vacances.on ? 'true' : 'false'}</OnVacation>${EB.vacances.retour ? `<ReturnDate>${EB.vacances.retour}</ReturnDate>` : ''}<HideFixedPriceStoreItems>${EB.vacances.masquer ? 'true' : 'false'}</HideFixedPriceStoreItems></VacationPreferences></StorePreferences>`));
    if (appel === 'SetStorePreferences') { EB.vacances = { on: balise(corps, 'OnVacation') === 'true', retour: balise(corps, 'ReturnDate') || null, masquer: balise(corps, 'HideFixedPriceStoreItems') === 'true' }; return xmlRep(XML_OK('SetStorePreferences', '')); }
    if (appel === 'GetMyeBaySelling') return xmlRep(XML_OK('GetMyeBaySelling', `<ActiveList><ItemArray>${Object.entries(EB.items).map(([i, a]) => ITEM(i, a)).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>`));
    if (appel === 'GetUser') return xmlRep(XML_OK('GetUser', '<User><UserID>vendeur_banc</UserID><Site>France</Site></User>'));
    if (appel) return xmlRep(XML_OK(appel, ''));
    if (u.includes('/sell/marketing/v1/')) {
      if (EB.marketing === '403') return rep({ errors: [{ message: 'Insufficient permissions' }] }, 403);
      if (/\/promotion\?/.test(u) && m === 'GET') return rep({ promotions: EB.promos });
      if (/\/item_promotion$/.test(u.split('?')[0]) && m === 'POST') return EB.post === '500' ? rep({ errors: [{ message: 'panne' }] }, 500) : rep('', 201, { location: 'https://api.ebay.com/sell/marketing/v1/item_promotion/9200' });
      if (/\/promotion\/\d+\/pause$/.test(u)) return rep(null, 204);
      if (/\/item_promotion\/\d+$/.test(u) && m === 'DELETE') return rep(null, 204);
    }
    return rep({}, 404);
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
    if (m === 'POST') {
      let rows = []; try { rows = JSON.parse(opts.body || '[]'); } catch (_) {}
      for (const r of (Array.isArray(rows) ? rows : [rows])) { const i = lignes.findIndex((x) => x.id === r.id && x.owner === r.owner); if (i >= 0) lignes[i] = r; else lignes.push(r); }
      return rep('', 201);
    }
    if (m === 'PATCH') {
      let b = {}; try { b = JSON.parse(opts.body || '{}'); } catch (_) {}
      const rev = (/data->>rev=eq\.([^&]*)/.exec(q) || [])[1]; const sansRev = /data->>rev=is\.null/.test(q);
      const out = lignes.filter((r) => r.id === id && (!owner || r.owner === owner) && (sansRev ? r.data.rev == null : String(r.data.rev) === rev));
      for (const r of out) r.data = b.data;
      return rep(out.map((r) => ({ id: r.id })));
    }
    const sel = (/[?&]select=([^&]*)/.exec(q) || [])[1];
    const out = lignes.filter((r) => (!id || r.id === id) && (!owner || r.owner === owner));
    return rep(out.map((r) => projette(r, sel)));
  }
  return rep({});
};
const faireRes = () => { const x = { code: null, corps: null }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = () => x; x.end = () => x; return x; };
const posts = () => journal.filter((x) => /\/item_promotion$/.test(x.u.split('?')[0]) && x.m === 'POST');
const sets = () => journal.filter((x) => x.appel === 'SetStorePreferences');
const MOTS_PRIX = /conseill|sugg[eé]r|suggest|recommand|recommend|prix\s*(cible|id[eé]al|propos)|target|advis/i;

(async () => {
  let route, lib, app;
  await essaie('chargement', async () => {
    route = await import('file://' + LIB.replace(/ebay-plus\.js$/, '../ebay.js'));
    lib = await import('file://' + LIB + '?t=' + Date.now());
    app = await import('file://' + path.join(RACINE, 'src', 'ebay', 'ebayPlus.js'));
  });
  if (!route || !lib) { console.log('❌ audit-ebay-plus : chargement impossible'); process.exit(1); }
  const appeler = async (body) => { const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body }, res); return res; };
  const fin = new Date(T0 + 10 * JOUR).toISOString();
  const CODE = (plus = {}) => ({ action: 'codeverifier', code: 'HIVER10', type: 'pct', valeur: '10', fin, visibilite: 'publique', listingIds: ['120000000001', '120000000002', '120000000004'], ...plus });

  // ── A. Ventes réussies ──
  await essaie('A1', async () => {
    remettreBase(); remettreEbay();
    const r = await appeler({ action: 'ventesreussies', modele: 'Nike Dunk Low Panda', pointure: '42' });
    const b = r.corps || {};
    dit(r.code === 200 && b.ok && b.acces === 'restreint', 'A1. accès restreint (invalid_scope) ⇒ acces:"restreint"', b);
    dit(typeof b.lien === 'string' && b.lien.includes('/sh/research') && b.lien.includes('keywords=Nike%20Dunk%20Low%20Panda%2042') && b.lien.includes('dayRange=90'), 'A1. lien Recherche produit (Terapeak) pré-rempli, 90 j', b.lien);
    dit(!journal.some((x) => x.u.includes('marketplace_insights')), 'A1. aucun appel Insights sans accès');
    dit(!b.faits, 'A1. aucun chiffre inventé sans accès', b);
  });
  await essaie('A2', async () => {
    remettreBase(); remettreEbay(); EB.insights = 'ok';
    const r = await appeler({ action: 'ventesreussies', modele: 'Nike Dunk Low Panda', pointure: '42' });
    const b = r.corps || {}, f = b.faits || {};
    dit(r.code === 200 && b.acces === 'ok', 'A2. accès ouvert ⇒ les faits', b);
    dit(f.n === 4 && f.annonces === 3, 'A2. 4 paires vendues (quantités comprises), vente > 90 j ignorée', f);
    dit(f.mediane === 100 && f.min === 70 && f.max === 110, 'A2. médiane 100 €, fourchette 70–110 €', f);
    dit(f.ecartees === 1 && f.devise === 'EUR', 'A2. vente en livres écartée et comptée, jamais convertie', f);
    dit(f.delaiJours === 7 && f.delaiSur === 2, 'A2. délai de vente médian 7 j (sur 2 ventes datées)', f);
    const cles = Object.keys(f);
    dit(cles.every((k) => lib.CLES_FAITS.includes(k)) && lib.CLES_FAITS.every((k) => !MOTS_PRIX.test(k)), 'A3. la réponse ne porte QUE des faits (aucune clé de prix proposé)', cles);
    dit(!MOTS_PRIX.test(JSON.stringify(b)), 'A3. aucun mot de prix proposé dans la réponse', JSON.stringify(b).match(MOTS_PRIX));
  });
  await essaie('A4', async () => {
    const src = fs.readFileSync(LIB, 'utf8').replace(/\/\/[^\n]*/g, '');
    const comp = fs.readFileSync(path.join(RACINE, 'src', 'ebay', 'EbayPlus.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(!MOTS_PRIX.test(src) && !MOTS_PRIX.test(comp), 'A4. ni la route ni le bloc ne parlent de prix proposé (commentaires retirés)');
    const blocVentes = comp.slice(comp.indexOf('export function VentesReussiesEbay'), comp.indexOf('export function AbsenceEbay'));
    dit(blocVentes.length > 100 && !/appelerEbay\(\s*'(revise|modifierannonce|publish|codecreer)/.test(blocVentes), 'A4. le bloc « Ventes réussies » ne pose aucun prix (aucune écriture)');
  });

  // ── B. Code promo public ──
  await essaie('B1', async () => {
    remettreBase(); remettreEbay();
    const r = await appeler(CODE());
    const a = (r.corps || {}).apercu || {};
    dit(r.code === 200 && a.incluses === 1 && a.plusBas === 90, 'B1. vérifier −10 % : 1 annonce garde son plancher (100 → 90 ≥ 80)', r.corps);
    const ex = Object.fromEntries((a.exclues || []).map((x) => [x.itemId, x.raison]));
    dit(ex['120000000002'] === 'sous-plancher' && ex['120000000004'] === 'sans-plancher', 'B1. sous le plancher (54 < 55) et sans plancher ⇒ exclues et DITES', a.exclues);
    dit(posts().length === 0, 'B1. vérifier n’envoie rien');
  });
  await essaie('B2', async () => {
    remettreBase(); remettreEbay();
    const r = await appeler(CODE({ action: 'codecreer' }));
    dit(r.code === 400 && posts().length === 0, 'B2. sans confirme ⇒ 400, rien envoyé', r.corps);
  });
  await essaie('B3', async () => {
    remettreBase(); remettreEbay();
    const r = await appeler(CODE({ action: 'codecreer', confirme: true }));
    const p = posts();
    const c = p[0] ? JSON.parse(p[0].corps) : {};
    dit(r.code === 200 && r.corps.ok && p.length === 1, 'B3. confirmé ⇒ UN POST item_promotion', r.corps);
    dit(c.promotionType === 'CODED_COUPON' && c.couponConfiguration && c.couponConfiguration.couponType === 'PUBLIC_MULTI_USE', 'B3. code PUBLIC (PUBLIC_MULTI_USE), jamais privé', c.couponConfiguration);
    dit(c.applyFreeShipping === false, 'B3. applyFreeShipping:false (§2.8)', c.applyFreeShipping);
    dit(JSON.stringify((c.inventoryCriterion || {}).listingIds) === '["120000000001"]', 'B3. seules les annonces au-dessus du plancher partent', c.inventoryCriterion);
    dit(Date.parse(c.endDate) === Date.parse(fin) && c.couponConfiguration.couponCode === 'HIVER10', 'B3. date de fin et code envoyés', c);
  });
  await essaie('B4', async () => {
    remettreBase(); remettreEbay();
    const r1 = await appeler(CODE({ action: 'codecreer', confirme: true, visibilite: 'privee' }));
    dit(r1.code === 400 && r1.corps.reason === 'prive' && posts().length === 0, 'B4. une demande « privée » est REFUSÉE, rien envoyé', r1.corps);
    const r2 = await appeler(CODE({ action: 'codecreer', confirme: true, fin: '' }));
    dit(r2.code === 400 && r2.corps.reason === 'fin' && posts().length === 0, 'B4. sans date de fin ⇒ refusé', r2.corps);
    const r3 = await appeler(CODE({ action: 'codecreer', confirme: true, valeur: '45' }));
    dit(r3.code === 409 && r3.corps.reason === 'aucune' && posts().length === 0, 'B4. −45 % : toutes sous le plancher ⇒ rien envoyé', r3.corps);
    const r4 = await appeler(CODE({ action: 'codecreer', confirme: true, type: 'montant', valeur: '25' }));
    const c4 = posts()[0] ? JSON.parse(posts()[0].corps) : {};
    dit(r4.code === 409 && posts().length === 0, 'B4. −25 € : 100 → 75 < 80 ⇒ rien envoyé', r4.corps || c4);
  });
  await essaie('B5', async () => {
    remettreBase(planchers({ 41: [8000, null] }, { at: T0 - 30 * JOUR })); remettreEbay();
    const r = await appeler(CODE({ action: 'codecreer', confirme: true }));
    dit(r.code === 409 && /^planchers-/.test(r.corps.reason) && posts().length === 0, 'B5. planchers périmés ⇒ rien envoyé', r.corps);
  });
  await essaie('B6', async () => {
    remettreBase(); remettreEbay(); EB.post = '500';
    const r = await appeler(CODE({ action: 'codecreer', confirme: true }));
    dit(r.code === 504 && r.corps.reason === 'incertain', 'B6. eBay 5xx après l’envoi ⇒ 504 incertain', r.corps);
    remettreEbay(); EB.marketing = '403';
    const r2 = await appeler({ action: 'codeslire' });
    dit(r2.corps && r2.corps.reason === 'scope', 'B6. Marketing 403 ⇒ reason "scope" (Reconnecte eBay)', r2.corps);
  });
  await essaie('B7', async () => {
    remettreBase(); remettreEbay();
    const l = await appeler({ action: 'codeslire' });
    dit(l.corps && Array.isArray(l.corps.codes) && l.corps.codes.length === 1 && l.corps.codes[0].code === 'HIVER10', 'B7. lire : seuls les codes (pas les soldes)', l.corps);
    const r = await appeler({ action: 'codearreter', id: '9003', confirme: true });
    dit(r.corps.ok && r.corps.geste === 'pause' && journal.some((x) => /\/promotion\/9003\/pause$/.test(x.u)), 'B7. arrêt en un toucher : en cours ⇒ pause', r.corps);
    journal = [];
    const r2 = await appeler({ action: 'codearreter', id: '9001', confirme: true });
    dit(!journal.some((x) => /9001/.test(x.u) && (x.m === 'DELETE' || /pause/.test(x.u))), 'B7. une promotion qui n’est pas un code n’est jamais touchée', r2.corps);
  });

  // ── C. Mode absence ──
  // (23 déc., ebay-parite) eBay a DÉCOMMISSIONNÉ GetStore/GetStorePreferences/SetStorePreferences le 30 sept. 2022 (newsletter
  // officielle Q3 2022) : la règle d'aujourd'hui est AUCUN appel à ces routes mortes ; la lecture dit « pas d'API » + le lien
  // Seller Hub ; le réglage refuse (410 'api-retiree') sans rien envoyer, confirmé ou non.
  const storeAppels = () => journal.filter((x) => /^(GetStore|GetStorePreferences|SetStorePreferences)$/.test(x.appel));
  await essaie('C1', async () => {
    remettreBase(); remettreEbay(); journal = [];
    const l = await appeler({ action: 'absencelire' });
    dit(l.corps.ok && l.corps.api === false && l.corps.retireLe === '2022-09-30' && /^https:\/\/www\.ebay\.fr\/sh\/settings\/time-away$/.test(l.corps.lien || '') && storeAppels().length === 0, 'C1. lire : « pas d’API » + lien Seller Hub, aucun appel décommissionné', l.corps);
    const r = await appeler({ action: 'absenceregler', actif: true, confirme: true, retour: new Date(T0 + 7 * JOUR).toISOString(), masquer: true, message: 'De retour <bientôt> & vite' });
    dit(r.code === 410 && r.corps.reason === 'api-retiree' && /time-away$/.test(r.corps.lien || '') && storeAppels().length === 0 && sets().length === 0, 'C1. régler (même confirmé) ⇒ 410 api-retiree, RIEN envoyé à eBay', r.corps);
  });
  await essaie('C2', async () => {
    remettreBase(); remettreEbay(); journal = [];
    const o = await appeler({ action: 'absenceregler', actif: false, confirme: true });
    dit(o.code === 410 && storeAppels().length === 0, 'C2. couper ⇒ 410 aussi, aucun appel', o.corps);
    dit(app.etatAbsence && app.etatAbsence({ ok: true, api: false, lien: 'x' }) === 'seller-hub', 'C2. l’app : état « seller-hub » (lien + Mode vacances VRM)', app.etatAbsence && app.etatAbsence({ ok: true, api: false }));
  });

  // ── D. L'app et le câblage ──
  await essaie('D', async () => {
    const d = app.demandeCodeApp({ code: 'hiver 10', type: 'pct', valeur: '10', finJour: '2026-12-20', listingIds: ['1'] });
    dit(d.visibilite === 'publique' && d.code === 'HIVER10' && !!d.fin, 'D1. la demande de l’app : publique, code propre, fin', d);
    dit(app.demandeCodeApp({ code: 'X', type: 'pct', valeur: '10', finJour: '' }).fin === null, 'D1. sans date de fin ⇒ fin:null (rien ne part)');
    const tout = ['api/_lib/ebay-plus.js', 'src/ebay/ebayPlus.js', 'src/ebay/EbayPlus.jsx'].map((f) => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\/[^\n]*/g, '')).join('\n');
    dit(!/PRIVATE_/.test(tout), 'D2. aucun « PRIVATE_ » dans le code (commentaires retirés)');
    dit(!/applyFreeShipping:\s*true/.test(tout), 'D2. aucune livraison gratuite');
    const r = fs.readFileSync(path.join(RACINE, 'api', 'ebay.js'), 'utf8');
    dit(['ventesreussies', 'absencelire', 'absenceregler', 'codeslire', 'codeverifier', 'codecreer', 'codearreter'].every((a) => new RegExp('\\b' + a + ':').test(r)), 'D3. les routes sont câblées dans api/ebay.js');
    const com = (/const commerciales=new Set\(\[([^\]]*)\]/.exec(r) || [])[1] || '';
    dit(['absenceregler', 'codecreer', 'codearreter'].every((a) => com.includes(`'${a}'`)), 'D3. les écritures sont journalisées (commerciales)');
    dit(fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js')).length <= 12, 'D4. 12 fonctions api/ au plus');
  });

  console.log(ko ? `❌ audit-ebay-plus : ${okn} verts, ${ko} rouge(s)` : `✅ audit-ebay-plus : ${okn} verts`);
  process.exit(ko ? 1 : 0);
})();
