// ════════════════════════════════════════════════════════════════════════════
//  eBAY › QUI DORMENT ET MODIFIER PLUSIEURS (9 déc., lot ebay-dormantes-groupe) — devant un FAUX eBay
//        node scripts/audit-ebay-dormantes-groupe.cjs [--mutation=nom]
//
//  La VRAIE route `api/ebay.js` (actions dormantes · recreer · groupelire · groupe), avec les VRAIES lectures et
//  écritures (api/_lib/ebay.js), la VRAIE règle (src/ebay/dormantesGroupe.js) et le vrai chemin du prix
//  (`handleRevise`), devant un faux eBay Trading (XML) et une fausse base qui filtre par vendeur et sait
//  comparer-et-échanger. Données INVENTÉES (dépôt public). Ce qui doit rester vrai :
//   · « qui dort » = en ligne depuis N jours (30 par défaut), 0 vente LUE ; une récente ou une qui a vendu n'y est pas ;
//   · recréer exige SA confirmation, l'identité (SKU VRM-n° = le N° qu'il a vu), le prix vu ; il TERMINE puis remet en
//     vente avec l'IDENTIFIANT SEUL ; la nouvelle annonce RELUE porte le même SKU ; jamais deux fois en 24 h ;
//     sans SKU, livraison gratuite, prix changé ⇒ rien n'est terminé ;
//   · « Modifier plusieurs » : aperçu sans écriture ; sous le plancher ⇒ refusé même confirmé ; une chute de prix ⇒ à
//     confirmer au centime ; quantité, délai, texte ajouté À LA FIN (jamais une description pas lue réécrite) ;
//     une ligne refusée n'empêche pas la suivante ;
//   · §2.8 : aucun corps envoyé à eBay ne porte un champ de livraison.
//  Mutations (`--mutation=`) : `confirme` · `plancher` · `bloque` · `dormant` · `description` · `identite`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';

if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edorm-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  const L = 'api/_lib/ebay-dormantes.js', R = 'src/ebay/dormantesGroupe.js';
  if (MUT === 'confirme') remplace(L, "if (b.confirme !== true) return refus(400, 'confirmation', 'Recréation", "if (false) return refus(400, 'confirmation', 'Recréation");
  if (MUT === 'plancher') remplace(R, "if (garde.raisons.includes('plancher')) refus.push", "if (false) refus.push");
  if (MUT === 'bloque') remplace(L, "{ bloquee = true; return undefined; }", '{ void 0; }');
  if (MUT === 'dormant') remplace(R, "if (j < jours) return { dort: false, raison: 'recente', jours: j };", '');
  if (MUT === 'description') remplace(R, "else if (typeof lu.description !== 'string' || !lu.description.trim()) refus.push({ champ: 'texte', raison: 'description-pas-lue' });", "else if (typeof lu.description !== 'string') { apres.texte = c.texte; champs.push('texte'); }");
  if (MUT === 'identite') remplace(L, '{ itemId: id, numero: b.numero, prixVu: b.prixVu }', '{ itemId: id, numero: numDeAnnonce(lu, lv.mk), prixVu: b.prixVu }');
  RACINE = tmp;
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 300)); } };

const J = '11111111-1111-1111-1111-111111111111';
const JWT_J = 'eyJh.jeton-de-J.sig';
process.env.VRM_OWNER_UID = J;
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'secret-de-banc'; process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
process.env.EBAY_RELECTURE_MS = '5';
const JOUR = 864e5;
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
// Planchers : N°41 prix mini 80 € ; N°42 achat 50 € (⇒ 55 €) ; N°61 rien.
const remettreBase = (plus = {}) => {
  lignes = [{ owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-de-J', saved_at: 1 } },
    { owner: J, id: 'main', data: { vrm_planchers_ebay: { v: 1, at: T0 - 3600000, parNum: { 41: [8000, null], 42: [null, 5000] }, regle: { v: 1, pct: 92 }, presents: [], presentsAt: T0 }   /* (23 déc.) SA règle générale ; l'achat n'est plus un plancher */, ...plus } }];
};

// ── le faux eBay ──
let items = {}, journal = [], compteurNeuf = 500, relistRefuse = false, fraisRelist = 0, fraisMuet = false;
const debut = (jours) => new Date(T0 - jours * JOUR).toISOString();
const DESC = '&lt;p&gt;Une paire inventée pour le banc.&lt;/p&gt;';
const remettreEbay = () => {
  items = {
    '130000000001': { sku: 'VRM-41', prix: '100.00', statut: 'Active', debut: debut(45), obs: 3, q: 1, vendus: 0, delai: 3, desc: DESC },      // dort (45 j)
    '130000000002': { sku: 'VRM-42', prix: '60.00', statut: 'Active', debut: debut(35), obs: 0, q: 2, vendus: 0, delai: 2, desc: DESC },       // dort (35 j)
    '130000000003': { sku: 'VRM-43', prix: '70.00', statut: 'Active', debut: debut(5), obs: 1, q: 1, vendus: 0, delai: 3, desc: DESC },        // récente
    '130000000004': { sku: 'VRM-44', prix: '70.00', statut: 'Active', debut: debut(60), obs: 0, q: 3, vendus: 1, delai: 3, desc: DESC },       // a vendu
    '130000000005': { sku: '', prix: '50.00', statut: 'Active', debut: debut(50), obs: 0, q: 1, vendus: 0, delai: 3, desc: DESC },             // sans SKU
    '130000000006': { sku: 'VRM-61', prix: '90.00', statut: 'Active', debut: debut(40), obs: 0, q: 1, vendus: 0, delai: 3, desc: DESC, gratuite: true }, // livraison gratuite
    '130000000007': { sku: 'VRM-62', prix: '80.00', statut: 'Active', debut: debut(40), obs: 0, q: 1, vendus: 0, delai: 3, desc: null },        // description pas rendue
  };
  journal = []; compteurNeuf = 500; relistRefuse = false; fraisRelist = 0; fraisMuet = false;
};
const XML_OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
const XML_KO = (appel, msg) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><ShortMessage>${msg}</ShortMessage><LongMessage>${msg}</LongMessage><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification></Errors></${appel}Response>`;
const ITEM = (id, a, plein) => `<Item><ItemID>${id}</ItemID><Title>Article inventé ${id.slice(-2)}</Title>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<Currency>EUR</Currency><StartPrice currencyID="EUR">${a.prix}</StartPrice>`
  + `<ListingType>FixedPriceItem</ListingType><Quantity>${a.q + a.vendus}</Quantity><DispatchTimeMax>${a.delai}</DispatchTimeMax>`
  + `${plein && a.desc != null ? `<Description>${a.desc}</Description>` : ''}`
  + `${a.gratuite ? '<ShippingDetails><ShippingType>Flat</ShippingType><ShippingServiceOptions><ShippingServiceCost currencyID="EUR">0.0</ShippingServiceCost></ShippingServiceOptions></ShippingDetails>' : ''}`
  + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>${a.vendus}</QuantitySold><ListingStatus>${a.statut}</ListingStatus></SellingStatus>`
  + `<ListingDetails><StartTime>${a.debut}</StartTime></ListingDetails><PictureDetails><GalleryURL>https://i.ebayimg.com/images/g/x/s-l140.jpg</GalleryURL></PictureDetails><WatchCount>${a.obs}</WatchCount></Item>`;
const rep = (corps, status = 200) => new Response(corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json' } });
const xmlRep = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
const balise = (s, t) => (new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return String(h.Authorization || h.authorization || '') === 'Bearer ' + JWT_J ? rep({ id: J, email: 'j@exemple.test' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('ebay.com')) {
    if (u.includes('/identity/v1/oauth2/token')) return rep({ access_token: 'at-J', expires_in: 7200 });
    const appel = h['X-EBAY-API-CALL-NAME'] || '';
    const corps = String(opts.body || '');
    journal.push({ appel, u, m, corps });
    const id = balise(corps, 'ItemID');
    if (appel === 'GetUser') return xmlRep(XML_OK('GetUser', '<User><UserID>banc_vendeur</UserID><EIASToken>EIAS-J-0000000001</EIASToken><Site>France</Site></User>'));
    if (appel === 'GetMyeBaySelling') {
      const act = Object.entries(items).filter(([, a]) => a.statut === 'Active').map(([i, a]) => ITEM(i, a, false)).join('');
      return xmlRep(XML_OK('GetMyeBaySelling', `<ActiveList><ItemArray>${act}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>`));
    }
    if (appel === 'GetItem') { const a = items[id]; return xmlRep(XML_OK('GetItem', a ? ITEM(id, a, true) : '')); }
    if (appel === 'ReviseInventoryStatus') { const p = balise(corps, 'StartPrice'); if (items[id]) items[id].prix = Number(p).toFixed(2); return xmlRep(XML_OK('ReviseInventoryStatus', `<InventoryStatus><ItemID>${id}</ItemID></InventoryStatus>`)); }
    if (appel === 'ReviseFixedPriceItem' && items[id]) {
      const a = items[id];
      if (balise(corps, 'Quantity')) a.q = Number(balise(corps, 'Quantity')) - a.vendus;
      if (balise(corps, 'DispatchTimeMax')) a.delai = Number(balise(corps, 'DispatchTimeMax'));
      if (/<Description>/.test(corps)) a.desc = balise(corps, 'Description');   // déjà échappée : telle qu'eBay la rendra
      return xmlRep(XML_OK('ReviseFixedPriceItem', `<ItemID>${id}</ItemID><Fees></Fees>`));
    }
    if (appel === 'EndFixedPriceItem') { if (items[id]) items[id].statut = 'Completed'; return xmlRep(XML_OK('EndFixedPriceItem', '<EndTime>2026-12-09T10:00:00Z</EndTime>')); }
    // (23 déc., ebay-parite) VerifyRelistFixedPriceItem : la forme officielle (FeesType — <Fees><Fee><Name>ListingFee</Name><Fee currencyID>…),
    // frais d'insertion nuls par défaut ; `fraisRelist` (centimes) en pose d'autres.
    if (appel === 'VerifyRelistFixedPriceItem' && fraisMuet) return xmlRep(XML_OK('VerifyRelistFixedPriceItem', '<ItemID>0</ItemID>'));
    if (appel === 'VerifyRelistFixedPriceItem') return xmlRep(XML_OK('VerifyRelistFixedPriceItem', `<ItemID>0</ItemID><Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">${(fraisRelist / 100).toFixed(2)}</Fee></Fee><Fee><Name>ListingFee</Name><Fee currencyID="EUR">${(fraisRelist / 100).toFixed(2)}</Fee></Fee></Fees>`));
    if (appel === 'RelistFixedPriceItem') {
      if (relistRefuse) return xmlRep(XML_KO('RelistFixedPriceItem', 'Relist impossible pour le banc'));
      const a = items[id]; const neuf = '1300000009' + (compteurNeuf++);
      items[neuf] = { ...a, statut: 'Active', debut: new Date().toISOString(), obs: 0 }; a.relanceeEn = neuf;
      return xmlRep(XML_OK('RelistFixedPriceItem', `<ItemID>${neuf}</ItemID><Fees></Fees>`));
    }
    return xmlRep(XML_OK(appel, ''));
  }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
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
const faireRes = () => { const x = { code: null, corps: null, entetes: {} }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = (k, v) => { x.entetes[String(k).toLowerCase()] = v; }; x.end = () => x; return x; };
const ECRIT = ['ReviseInventoryStatus', 'RelistFixedPriceItem', 'EndFixedPriceItem', 'ReviseFixedPriceItem', 'AddFixedPriceItem'];
const tousLesCorps = [];

(async () => {
  let route, regle;
  await essaie('chargement', async () => {
    route = await import('file://' + path.join(RACINE, 'api', 'ebay.js'));
    regle = await import('file://' + path.join(RACINE, 'src', 'ebay', 'dormantesGroupe.js'));
  });
  if (!route || !regle) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const app = async (corps) => { journal.length = 0; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: corps }, res); tousLesCorps.push(...journal.map((x) => x.corps)); return { code: res.code, j: res.corps || {}, journal: journal.slice() }; };
  const ecrit = (r) => r.journal.filter((x) => ECRIT.includes(x.appel));

  await essaie('A. la règle « qui dort », exécutée', async () => {
    const l = regle.dormantesDe([{ itemId: '1', debut: debut(45), vendus: 0 }, { itemId: '2', debut: debut(5), vendus: 0 }, { itemId: '3', debut: debut(60), vendus: 1 }, { itemId: '4', debut: debut(40), vendus: null }, { itemId: '5', debut: '', vendus: 0 }], { jours: 30, maintenant: T0 });
    dit(l.map((a) => a.itemId).join(',') === '1,4' && l[0].dort === true && l[1].dort === false && l[1].raisonDort === 'ventes-pas-lues', '30 j : la vieille sans vente dort ; récente, a vendu, date pas lue : non ; vente pas lue montrée « pas lue », jamais « dort »', JSON.stringify(l.map((a) => [a.itemId, a.dort, a.raisonDort])));
    dit(regle.joursDormant(undefined) === 30 && regle.joursDormant(17) === 30 && regle.joursDormant(60) === 60, '30 jours par défaut ; une valeur hors des choix ⇒ le défaut', '');
    dit(regle.prixApres({ mode: 'pct', valeur: '-10' }, 10000) === 9000 && regle.prixApres({ mode: 'pct', valeur: '+5' }, 10000) === 10500 && regle.prixApres({ mode: 'montant', valeur: '79,90' }, 10000) === 7990 && regle.prixApres({ mode: 'pct', valeur: '-95' }, 10000) === null, 'prix : −10 % ⇒ 90 €, +5 % ⇒ 105 €, « 79,90 » ⇒ 79,90 €, −95 % ⇒ illisible', '');
    const g = regle.ligneGroupe({ lu: { prixC: 10000, quantite: 1, delai: 3, description: '<p>x</p>', num: '41' }, changes: { prix: { mode: 'montant', valeur: '75' } }, plancher: { c: 8000, de: 'mini' } });
    dit(!g.ok && g.refus[0].raison === 'sous-plancher', '75 € sous le prix mini (80 €) ⇒ REFUSÉ', JSON.stringify(g.refus));
    const g2 = regle.ligneGroupe({ lu: { prixC: 10000, quantite: 1, delai: 3, description: '<p>x</p>', num: '41' }, changes: { prix: { mode: 'montant', valeur: '75' } }, plancher: { c: 8000, de: 'mini' }, confirmeC: 7500 });
    dit(!g2.ok && g2.refus[0].raison === 'sous-plancher', '…même CONFIRMÉ au centime : le plancher ne se franchit jamais', JSON.stringify(g2.refus));
    const g3 = regle.ligneGroupe({ lu: { prixC: 20000, quantite: 1, delai: 3, description: '<p>x</p>', num: '42' }, changes: { prix: { mode: 'pct', valeur: '-50' } }, plancher: { c: 5500, de: 'achat' } });
    dit(g3.ok && g3.aConfirmer && g3.apres.prixC === 10000, '200 € → 100 € (−50 %, au-dessus du plancher) : permis, mais À CONFIRMER (la garde)', JSON.stringify(g3));
    const g4 = regle.ligneGroupe({ lu: { prixC: 10000, quantite: 1, delai: 3, description: '<p>x</p>', num: '' }, changes: { prix: { mode: 'pct', valeur: '-5' } }, plancher: null });
    dit(!g4.ok && g4.refus[0].raison === 'sans-numero', 'sans N° (pas de SKU VRM) : aucun prix changé (plancher inconnu)', JSON.stringify(g4.refus));
    const g5 = regle.ligneGroupe({ lu: { prixC: 10000, quantite: 1, delai: 3, description: '<p>x</p>', num: '41' }, changes: { prix: { mode: 'pct', valeur: '-5' } }, plancher: { c: 8000 }, plancherEtat: 'perime' });
    dit(!g5.ok && g5.refus[0].raison === 'plancher-pas-lu', 'planchers périmés : aucun prix changé (« pas su » ne vaut pas « oui »)', JSON.stringify(g5.refus));
    const g6 = regle.ligneGroupe({ lu: { prixC: 10000, quantite: 1, delai: 3, description: null, num: '41' }, changes: { texte: 'Envoi sous 48 h' } });
    dit(!g6.ok && g6.refus[0].raison === 'description-pas-lue', 'description pas lue : le texte n’est PAS ajouté (elle serait effacée)', JSON.stringify(g6.refus));
    const g7 = regle.ligneGroupe({ lu: { prixC: 10000, quantite: 1, delai: 3, description: '<p>x</p>' + regle.blocTexte('Envoi sous 48 h'), num: '41' }, changes: { texte: 'Envoi sous 48 h' } });
    dit(g7.inchangee && !g7.ok, 'le même texte déjà en fin de description : rien (jamais deux fois)', JSON.stringify(g7));
    dit(regle.blocTexte('a <b> & c\nd') === '<p>a &lt;b&gt; &amp; c<br>d</p>', 'le texte ajouté est ÉCHAPPÉ (aucun HTML injecté), retours à la ligne gardés', regle.blocTexte('a <b> & c\nd'));
  });

  await essaie('B. la liste des annonces qui dorment (route)', async () => {
    remettreBase(); remettreEbay();
    const r = await app({ action: 'dormantes', jours: 30 });
    const ids = (r.j.annonces || []).map((a) => a.itemId);
    dit(r.code === 200 && ids.includes('130000000001') && ids.includes('130000000002') && !ids.includes('130000000003') && !ids.includes('130000000004'), '30 j : 45 j et 35 j y sont ; 5 j (récente) et celle qui a vendu non', ids.join(','));
    const a1 = (r.j.annonces || []).find((a) => a.itemId === '130000000001') || {};
    dit(a1.num === '41' && a1.observateurs === 3 && a1.jours === 45 && a1.prixC === 10000 && a1.plancherC === 8000, 'chaque ligne : N° lu dans le SKU, observateurs, jours en ligne, prix, plancher', JSON.stringify(a1));
    const a5 = (r.j.annonces || []).find((a) => a.itemId === '130000000005') || {};
    dit(a5.num === '' && regle.recreable(a5) === false, 'sans SKU VRM-n° : montrée, jamais proposée à recréer (identité inconnue)', JSON.stringify(a5));
    dit(!ecrit(r).length, 'lire n’écrit RIEN chez eBay', ecrit(r).map((x) => x.appel).join(','));
    const r0 = await app({ action: 'dormantes', jours: 0 });
    dit((r0.j.annonces || []).length === 7, '« Modifier plusieurs » (jours 0) : toutes les annonces en ligne', String((r0.j.annonces || []).length));
  });

  await essaie('C. recréer UNE annonce', async () => {
    remettreBase(); remettreEbay();
    const r0 = await app({ action: 'recreer', itemId: '130000000001', numero: '41', prixVu: '100.00' });
    dit(r0.code === 400 && r0.j.reason === 'confirmation' && !ecrit(r0).length, 'sans confirmation ⇒ 400, RIEN terminé', JSON.stringify(r0.j));
    const rI = await app({ action: 'recreer', itemId: '130000000001', numero: '42', prixVu: '100.00', confirme: true });
    dit(rI.code === 409 && rI.j.reason === 'identite' && !ecrit(rI).length, 'le N° vu (42) n’est pas celui du SKU (VRM-41) ⇒ rien terminé', JSON.stringify(rI.j));
    const rP = await app({ action: 'recreer', itemId: '130000000001', numero: '41', prixVu: '95.00', confirme: true });
    dit(rP.code === 409 && rP.j.reason === 'prix-change' && !ecrit(rP).length, 'prix vu périmé ⇒ rien terminé', JSON.stringify(rP.j));
    const rS = await app({ action: 'recreer', itemId: '130000000005', numero: '5', prixVu: '50.00', confirme: true });
    dit(rS.code === 409 && rS.j.reason === 'sans-identite' && !ecrit(rS).length, 'sans SKU VRM-n° ⇒ rien terminé', JSON.stringify(rS.j));
    const rG = await app({ action: 'recreer', itemId: '130000000006', numero: '61', prixVu: '90.00', confirme: true });
    dit(rG.code === 409 && rG.j.reason === 'livraison-gratuite' && !ecrit(rG).length, '§2.8 livraison gratuite ⇒ rien terminé', JSON.stringify(rG.j));
    const r = await app({ action: 'recreer', itemId: '130000000001', numero: '41', prixVu: '100.00', confirme: true });
    const appels = r.journal.map((x) => x.appel);
    const iEnd = appels.indexOf('EndFixedPriceItem'), iRel = appels.indexOf('RelistFixedPriceItem');
    dit(r.code === 200 && iEnd >= 0 && iRel > iEnd, 'confirmé : TERMINÉE puis REMISE EN VENTE (dans cet ordre)', appels.join(','));
    const rel = r.journal.find((x) => x.appel === 'RelistFixedPriceItem');
    dit(rel && rel.corps === '<?xml version="1.0" encoding="utf-8"?><RelistFixedPriceItemRequest xmlns="urn:ebay:apis:eBLBaseComponents"><Item><ItemID>130000000001</ItemID></Item></RelistFixedPriceItemRequest>', 'ce qui part : l’identifiant SEUL (même fiche, photos, prix, livraison, SKU)', rel && rel.corps);
    const neuf = r.j.itemId;
    dit(!!neuf && items[neuf] && items[neuf].sku === 'VRM-41' && r.j.verifie === true && r.j.num === '41', 'la nouvelle annonce RELUE porte le même SKU VRM-41 (le N° ne change jamais)', JSON.stringify(r.j));
    dit(r.j.observateursPerdus === 3, 'les observateurs perdus (3) sont dits', String(r.j.observateursPerdus));
    const jr = (donnee('ebay_tokens_automatismes') || {}).journal || [];
    dit(jr.some((e) => e.moteur === 'recreer' && e.etat === 'en-cours' && e.itemId === '130000000001') && jr[0].moteur === 'recreer' && jr[0].etat === 'fait', 'marqué « en cours » AVANT, puis « fait » au journal', JSON.stringify(jr.slice(0, 2)));
    // jamais deux fois : l'ancienne n'est plus en ligne ; et une recréation « incertaine » bloque 24 h.
    const r2 = await app({ action: 'recreer', itemId: '130000000001', numero: '41', prixVu: '100.00', confirme: true });
    dit(r2.code === 409 && !ecrit(r2).length, 'un 2e toucher sur l’ancienne ⇒ rien (elle n’est plus en ligne)', JSON.stringify(r2.j));
    remettreBase(); remettreEbay(); relistRefuse = true;
    const r3 = await app({ action: 'recreer', itemId: '130000000002', numero: '42', prixVu: '60.00', confirme: true });
    dit(r3.code === 422 && r3.j.reason === 'terminee' && r3.j.termine === true, 'eBay refuse la remise en vente : « terminée » DIT (à remettre en vente depuis Inactives)', JSON.stringify(r3.j));
    relistRefuse = false; items['130000000002'].statut = 'Active';
    const jr2 = (donnee('ebay_tokens_automatismes') || {}).journal || [];
    jr2.unshift({ at: Date.now(), moteur: 'recreer', etat: 'incertain', itemId: '130000000002', compte: 'principal' });
    const r4 = await app({ action: 'recreer', itemId: '130000000002', numero: '42', prixVu: '60.00', confirme: true });
    dit(r4.code === 409 && r4.j.reason === 'en-cours' && !ecrit(r4).length, 'une recréation « incertaine » de moins de 24 h ⇒ rien n’est terminé une 2e fois', JSON.stringify(r4.j));
  });

  // (23 déc., ebay-parite, chantier 6) LES FRAIS LUS AVANT : VerifyRelistFixedPriceItem (lecture, rien n'est créé chez eBay),
  // montrés dans SA confirmation ; sans frais par défaut (règle du 15 déc.) ; frais pas dits ⇒ arrêt après la fin, dit.
  await essaie('C2. recréer : les frais d’eBay lus AVANT, plafond = ce qu’il a vu', async () => {
    remettreBase(); remettreEbay(); fraisRelist = 150;
    const f = await app({ action: 'recreerfrais', itemId: '130000000001' });
    dit(f.code === 200 && f.j.fraisC === 150 && !ecrit(f).length, 'recreerfrais : 1,50 € lus, lecture seule (aucune écriture eBay)', JSON.stringify(f.j));
    const rF = await app({ action: 'recreer', itemId: '130000000001', numero: '41', prixVu: '100.00', confirme: true });
    dit(rF.code === 409 && rF.j.reason === 'frais' && !ecrit(rF).length, 'frais 1,50 € non acceptés (plafond 0 par défaut) ⇒ RIEN terminé', JSON.stringify(rF.j));
    const rO = await app({ action: 'recreer', itemId: '130000000001', numero: '41', prixVu: '100.00', confirme: true, fraisMaxC: 150 });
    dit(rO.code === 200 && rO.j.fraisC === 150 && rO.journal.some((x) => x.appel === 'RelistFixedPriceItem'), 'les 1,50 € vus et acceptés ⇒ remise en vente, frais rendus', JSON.stringify(rO.j));
    remettreBase(); remettreEbay(); fraisMuet = true;
    const rM = await app({ action: 'recreer', itemId: '130000000002', numero: '42', prixVu: '60.00', confirme: true });
    const aM = rM.journal.map((x) => x.appel);
    dit(rM.j.reason === 'frais-pas-lus' && rM.j.termine === true && !aM.includes('RelistFixedPriceItem'), 'frais jamais dits par eBay ⇒ arrêt APRÈS la fin (aucun Relist), « dans Inactives » dit', JSON.stringify(rM.j));
  });

  await essaie('D. aperçu : 60 € −10 % passerait sous le plancher (SA règle 92 % ⇒ 56 €)', async () => {
    remettreBase(); remettreEbay();
    const a = await app({ action: 'groupelire', itemId: '130000000002', changes: { prix: { mode: 'pct', valeur: '-10' } } });
    dit(a.code === 200 && !a.j.ligne.ok && a.j.ligne.refus[0].raison === 'sous-plancher' && a.j.annonce.plancherC === 5600 && !ecrit(a).length, 'aperçu : 54 € < 56 € ⇒ la ligne est refusée et dite, rien envoyé', JSON.stringify(a.j));
  });

  await essaie('E. Modifier plusieurs (route)', async () => {
    remettreBase(); remettreEbay();
    const ch = { prix: { mode: 'pct', valeur: '-5' }, quantite: '3', delai: '1', texte: 'Envoi soigné sous 24 h.' };
    const a = await app({ action: 'groupelire', itemId: '130000000002', changes: ch });
    dit(a.code === 200 && a.j.ligne.ok && a.j.ligne.apres.prixC === 5700 && a.j.ligne.apres.quantite === 3 && a.j.ligne.apres.delai === 1 && a.j.ligne.apres.texte && !ecrit(a).length, 'aperçu (lecture seule) : 60 → 57 €, quantité 2 → 3, délai 2 → 1 j, texte ajouté', JSON.stringify(a.j.ligne));
    const vu = { prixC: a.j.annonce.prixC, quantite: a.j.annonce.quantite, delai: a.j.annonce.delai };
    const r0 = await app({ action: 'groupe', itemId: '130000000002', changes: ch, vu });
    dit(r0.code === 400 && r0.j.reason === 'confirmation' && !ecrit(r0).length, 'sans confirmation ⇒ 400, rien envoyé', JSON.stringify(r0.j));
    const r = await app({ action: 'groupe', itemId: '130000000002', changes: ch, vu, confirme: true });
    const rev = r.journal.find((x) => x.appel === 'ReviseInventoryStatus'), rfp = r.journal.find((x) => x.appel === 'ReviseFixedPriceItem');
    dit(r.code === 200 && r.j.verifie === true && rev && /<StartPrice>57\.00<\/StartPrice>/.test(rev.corps), 'le prix part par le chemin de son clic (`revise`, prix vu relu) : 57,00 €', rev && rev.corps);
    dit(rfp && /<Quantity>3<\/Quantity>/.test(rfp.corps) && /<DispatchTimeMax>1<\/DispatchTimeMax>/.test(rfp.corps) && !/StartPrice/.test(rfp.corps), 'quantité (3 disponibles + 0 vendue) et délai (1 j) en UNE révision, sans prix', rfp && rfp.corps);
    const d = dexml(items['130000000002'].desc);
    dit(d.startsWith('<p>Une paire inventée pour le banc.</p>') && d.endsWith('<p>Envoi soigné sous 24 h.</p>'), 'la description est GARDÉE et le texte ajouté À LA FIN', d);
    const rD = await app({ action: 'groupe', itemId: '130000000002', changes: ch, vu, confirme: true });
    dit(rD.code === 409 && !ecrit(rD).length, 'un 2e envoi avec l’aperçu d’avant ⇒ refusé (l’annonce a changé), rien envoyé', JSON.stringify(rD.j));
    // sous le plancher, même confirmé
    const sp = { prix: { mode: 'montant', valeur: '75' } };
    const rP = await app({ action: 'groupe', itemId: '130000000001', changes: sp, vu: { prixC: 10000, quantite: 1, delai: 3 }, confirmeC: 7500, confirme: true });
    dit(rP.code === 409 && rP.j.reason === 'sous-plancher' && !ecrit(rP).length, '75 € sous le prix mini 80 € ⇒ refusé, même confirmé', JSON.stringify(rP.j));
    const rC = await app({ action: 'groupe', itemId: '130000000001', changes: { prix: { mode: 'montant', valeur: '55' } }, vu: { prixC: 10000, quantite: 1, delai: 3 }, confirme: true });
    dit(rC.code === 409 && !ecrit(rC).length, '55 € (sous le plancher) ⇒ refusé', JSON.stringify(rC.j));
    items['130000000001'].prix = '200.00';
    const rG = await app({ action: 'groupe', itemId: '130000000001', changes: { prix: { mode: 'montant', valeur: '100' } }, vu: { prixC: 20000, quantite: 1, delai: 3 }, confirme: true });
    dit(rG.code === 409 && rG.j.reason === 'garde-prix' && !ecrit(rG).length, '200 → 100 € (−50 %) sans SA confirmation du chiffre ⇒ refusé (la garde)', JSON.stringify(rG.j));
    const rG2 = await app({ action: 'groupe', itemId: '130000000001', changes: { prix: { mode: 'montant', valeur: '100' } }, vu: { prixC: 20000, quantite: 1, delai: 3 }, confirmeC: 10000, confirme: true });
    dit(rG2.code === 200 && items['130000000001'].prix === '100.00', '…confirmé au centime (100,00 €) ⇒ part', JSON.stringify(rG2.j));
    // description pas rendue : rien
    const rT = await app({ action: 'groupe', itemId: '130000000007', changes: { texte: 'Envoi soigné' }, vu: { prixC: 8000, quantite: 1, delai: 3 }, confirme: true });
    dit(rT.code === 409 && rT.j.reason === 'description-pas-lue' && !ecrit(rT).length, 'description pas rendue par eBay ⇒ rien réécrit', JSON.stringify(rT.j));
    // une ligne refusée n'empêche pas la suivante (l'écran envoie une annonce par requête)
    const rS = await app({ action: 'groupe', itemId: '130000000005', changes: { delai: '2' }, vu: { prixC: 5000, quantite: 1, delai: 3 }, confirme: true });
    dit(rS.code === 200 && items['130000000005'].delai === 2, 'sans SKU, le délai (pas le prix) se change quand même', JSON.stringify(rS.j));
  });

  await essaie('F. l’écran : une annonce par requête, la garde, tr()', async () => {
    const src = fs.readFileSync(path.join(RACINE, 'src', 'ebay', 'DormantesGroupeEbay.jsx'), 'utf8');
    dit(/for \(const [a-z]+ of /.test(src) && /appelerEbay\('recreer'/.test(src) && /appelerEbay\('groupe'/.test(src), 'l’écran envoie UNE annonce par requête (boucle), chacune son résultat', '');
    dit(/confirm\(/.test(src) && /eauto\.dorm\.conf\.desc/.test(src), 'recréer passe par SA confirmation (qui dit les observateurs perdus)', '');
    dit(!/livraison gratuite|FreeShipping/i.test(src.replace(/\/\/.*$/gm, '')), '§2.8 : l’écran ne propose aucune livraison gratuite', '');
  });

  dit(tousLesCorps.length > 10 && !tousLesCorps.some((c) => /FreeShipping|ShippingServiceCost|ShippingDetails|ShippingType/i.test(String(c))), '§2.8 : aucun corps envoyé à eBay ne porte un champ de livraison', String(tousLesCorps.length) + ' corps');
  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
