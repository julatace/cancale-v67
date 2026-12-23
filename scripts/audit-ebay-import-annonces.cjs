// AUDIT : importer TOUTES ses annonces eBay, au-delà de 1 000 (23 déc., lot ebay-bases).
// Exécute la VRAIE route `api/ebay.js` (§4.10 : `importannonces`, `sync`) et le vrai module
// `api/_lib/ebay-import-annonces.js`, contre une fausse base (comparer-et-échanger sur `data.rev`, lectures
// projetées) et un FAUX eBay Trading (`GetMyeBaySelling`, ActiveList paginée à la forme de la documentation :
// ItemArray/Item, PaginationResult TotalNumberOfPages/TotalNumberOfEntries). Données inventées, aucun appel réel.
//   node scripts/audit-ebay-import-annonces.cjs            (le dépôt)
//   node scripts/audit-ebay-import-annonces.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-import-annonces.cjs --avant    (l'arbre d'avant le lot doit rougir)
// On exige :
//   I1  1 200 annonces servies en 6 pages ⇒ toutes rangées (1 200 identifiants distincts), `complet:true`, SKU gardés ;
//   I2  2 500 annonces (13 pages) ⇒ 3 appels repris ; `ebay_listings` n'est PAS écrite avant la dernière page ;
//   I3  lecture de la ligne d'import ratée ⇒ aucun appel à eBay, rien d'écrit ;
//   I4  eBay refuse la page 3 ⇒ rien n'avance, la liste n'est pas touchée ; l'appel suivant reprend à la page 3 ;
//   I5  une annonce vendue PENDANT l'import (le total bouge) ⇒ `complet:false`, jamais présenté entier ;
//   I6  le détail déjà lu d'une annonce (`detail`) est gardé ;
//   I7  la synchro (5 pages, 1 000 annonces, `complet:false`) n'écrase plus la liste complète : 1 200 restent, les lues sont à jour ;
//   I9  une annonce revue sur deux pages (une autre ajoutée pendant l'import) n'est rangée qu'une fois ;
//   I8  la base refuse la liste finale ⇒ l'import n'est pas « fini » (cause « base »).
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;
const CLE_P = 'aaaaaaaaaaaaaaaa';

let ROWS = {}, APPELS = [], ECRITS = [], ANNONCES = [], PANNE = {}, PRIX = 50;
const annonce = (i) => ({ id: String(110000000000 + i), sku: i % 3 ? 'VRM-' + i : '', titre: 'Paire ' + (i % 7) });   // titres en double exprès
const servir = (n) => { ANNONCES = Array.from({ length: n }, (_, i) => annonce(i + 1)); };
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: CLE_P, pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT, deconnecteLe: null }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
  };
  APPELS = []; ECRITS = []; PANNE = {}; PRIX = 50; servir(1200);
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const itemXml = (a) => `<Item><ItemID>${a.id}</ItemID><Title>${a.titre}</Title><SellingStatus><CurrentPrice currencyID="EUR">${PRIX}.0</CurrentPrice><QuantitySold>0</QuantitySold></SellingStatus>`
  + `<QuantityAvailable>1</QuantityAvailable>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<WatchCount>2</WatchCount><ListingDetails><StartTime>2026-11-01T10:00:00.000Z</StartTime>`
  + `<ViewItemURL>https://www.ebay.fr/itm/${a.id}</ViewItemURL></ListingDetails><PictureDetails><GalleryURL>https://i.ebayimg.com/${a.id}.jpg</GalleryURL></PictureDetails></Item>`;
const pageActive = (num, parPage) => {
  const tot = ANNONCES.length, pages = Math.ceil(tot / parPage);
  if (!tot) return '';
  const tranche = ANNONCES.slice((num - 1) * parPage, num * parPage);
  return `<ActiveList><ItemArray>${tranche.map(itemXml).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>${pages}</TotalNumberOfPages><TotalNumberOfEntries>${tot}</TotalNumberOfEntries></PaginationResult></ActiveList>`;
};
global.fetch = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: /client_credentials/.test(String(opts.body)) ? 'APP' : 'AT', expires_in: 7200 });
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      if (PANNE.ecriture && lid === PANNE.ecriture) return json({ message: 'panne' }, 500);
      if (lid && ligne && ligne.data) { ROWS[lid] = ligne.data; ECRITS.push(lid); }
      return opts.method === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (PANNE.lecture && id === PANNE.lecture) return json({ message: 'panne' }, 500);
    if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
    const sel = decodeURIComponent((/[?&]select=([^&]*)/.exec(u) || [])[1] || 'data');
    if (!id || !(id in ROWS)) return json([]);
    if (sel === 'data') return json([{ data: ROWS[id] }]);
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    const o = {};
    for (const p of sel.split(',')) {
      const m = /^(?:([^:]+):)?data(->>|->)(\w+)$/.exec(p); if (!m) continue;
      const v = ROWS[id][m[3]]; o[m[1] || m[3]] = v == null ? null : (m[2] === '->>' ? String(v) : v);
    }
    return json([o]);
  }
  if (u.includes('/ws/api.dll')) {
    const nom = h['X-EBAY-API-CALL-NAME'] || '';
    const corps = String(opts.body || '');
    APPELS.push({ nom, corps });
    if (nom === 'GetMyeBaySelling') {
      const actif = /<ActiveList>/.test(corps);
      const num = Number((/<ActiveList>[\s\S]*?<PageNumber>(\d+)<\/PageNumber>/.exec(corps) || [])[1] || 1);
      const parPage = Number((/<ActiveList>[\s\S]*?<EntriesPerPage>(\d+)<\/EntriesPerPage>/.exec(corps) || [])[1] || 200);
      if (actif && PANNE.page === num) { PANNE.page = null; return new Response('<html>busy</html>', { status: 503 }); }
      if (actif && PANNE.vendreApres === num) { ANNONCES.splice(0, 1); PANNE.vendreApres = null; }
      if (actif && PANNE.ajouterAvant === num) { ANNONCES.unshift(annonce(9999)); PANNE.ajouterAvant = null; }
      return xml(`<GetMyeBaySellingResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${actif ? pageActive(num, parPage) : ''}</GetMyeBaySellingResponse>`);
    }
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function charger(racine) {
  const mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random());
  return (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
}
const pagesActives = () => APPELS.filter((a) => a.nom === 'GetMyeBaySelling' && /<ActiveList>/.test(a.corps)).map((a) => Number((/<PageNumber>(\d+)/.exec(a.corps) || [])[1]));

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 260))); if (!c) ko++; };
  let route; try { route = await charger(racine); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  const importer = async (corps = {}) => route({ action: 'importannonces', compte: 'principal', ...corps });
  const jusquauBout = async (max = 10) => { const rs = []; for (let i = 0; i < max; i++) { const r = await importer(); rs.push(r); if (!r.corps || !r.corps.ok || r.corps.deja || (r.corps.etat && (r.corps.etat.fini || r.corps.etat.cause))) break; } return rs; };

  await essai('I1', async () => {
    remettre();
    const rs = await jusquauBout();
    const L = ROWS.ebay_listings, e = rs[rs.length - 1].corps && rs[rs.length - 1].corps.etat;
    const ids = new Set((L && L.items || []).map((x) => x.itemId));
    dit(L && ids.size === 1200 && L.items.length === 1200, 'I1. 1 200 annonces servies en pages ⇒ 1 200 rangées, une par identifiant (titres en double ignorés)', L ? `${L.items.length} / ${ids.size}` : 'aucune liste ' + JSON.stringify(rs.map((r) => r.corps)).slice(0, 200));
    dit(L && L.complet === true && e && e.fini === true && e.complet === true && e.total === 1200, 'I1b. complète PROUVÉE (1 200 = TotalNumberOfEntries, 6 pages sur 6)', JSON.stringify(e));
    const x2 = L && L.items.find((x) => x.itemId === '110000000002'), x3 = L && L.items.find((x) => x.itemId === '110000000003');
    dit(x2 && x2.sku === 'VRM-2' && x3 && x3.sku === '', 'I1c. le SKU VRM-{n} de chaque annonce est gardé (identité du N°), vide là où il n’y en a pas');
    dit(JSON.stringify(pagesActives()) === '[1,2,3,4,5,6]', 'I1d. chaque page lue une fois, dans l’ordre', JSON.stringify(pagesActives()));
    dit(ROWS.import_ebay_annonces && Array.isArray(ROWS.import_ebay_annonces.items) && ROWS.import_ebay_annonces.items.length === 0, 'I1e. fini : la ligne d’import ne garde pas de copie des annonces');
    const r2 = await importer();
    dit(r2.corps && r2.corps.deja === true && pagesActives().length === 6, 'I1f. déjà fini ⇒ aucun appel à eBay de plus', JSON.stringify(r2.corps));
  });

  await essai('I2', async () => {
    remettre(); servir(2500);
    const r1 = await importer();
    dit(r1.corps && r1.corps.ok && r1.corps.etat.etat === 'encours' && r1.corps.etat.lues === 1200 && !ROWS.ebay_listings, 'I2. 1er appel : 6 pages lues, RIEN écrit dans ebay_listings (une lecture à moitié faite n’écrase jamais une liste)', JSON.stringify(r1.corps && r1.corps.etat) + ' listings=' + !!ROWS.ebay_listings);
    const rs = await jusquauBout();
    const L = ROWS.ebay_listings;
    dit(L && L.items.length === 2500 && L.complet === true && rs.length === 2 && JSON.stringify(pagesActives()) === JSON.stringify(Array.from({ length: 13 }, (_, i) => i + 1)), 'I2b. 2 500 annonces : 3 appels repris (13 pages, aucune relue), 2 500 rangées', `${L && L.items.length} appels=${rs.length + 1} pages=${pagesActives().join(',')}`);
    dit(L && L.capturedAt === ROWS.import_ebay_annonces.debut, 'I2c. la liste est datée de la PREMIÈRE page (la date la plus prudente)', `${L && L.capturedAt} vs ${ROWS.import_ebay_annonces && ROWS.import_ebay_annonces.debut}`);
  });

  await essai('I3', async () => {
    remettre(); PANNE.lecture = 'import_ebay_annonces';
    const r = await importer();
    dit(r.corps && r.corps.ok === false && r.corps.reason === 'pas-su' && pagesActives().length === 0 && ECRITS.length === 0, 'I3. lecture de la ligne d’import ratée ⇒ aucun appel à eBay, rien d’écrit', JSON.stringify(r.corps) + ' écrits=' + ECRITS.join(','));
  });

  await essai('I4', async () => {
    remettre(); PANNE.page = 3;
    ROWS.ebay_listings = { items: [{ itemId: '999', title: 'ancienne' }], complet: true, capturedAt: 1 };
    const r = await importer();
    dit(r.corps && r.corps.ok && r.corps.etat.cause === 'ebay' && r.corps.etat.page === 3 && ROWS.ebay_listings.items.length === 1, 'I4. eBay refuse la page 3 ⇒ l’import s’arrête à la page 3, la liste rangée n’est pas touchée', JSON.stringify(r.corps && r.corps.etat));
    const r2 = await importer();
    dit(r2.corps && r2.corps.etat && r2.corps.etat.fini && pagesActives().join(',') === '1,2,3,3,4,5,6' && ROWS.ebay_listings.items.length === 1200, 'I4b. l’appel suivant reprend à la page 3, puis finit (1 200)', pagesActives().join(','));
  });

  await essai('I5', async () => {
    remettre(); servir(1400); PANNE.vendreApres = 7;   // une annonce vendue entre les deux appels : les pages se décalent
    await jusquauBout();
    const L = ROWS.ebay_listings;
    dit(L && L.complet === false && ROWS.import_ebay_annonces.complet === false, 'I5. une annonce vendue pendant l’import ⇒ la liste n’est PAS dite complète', JSON.stringify({ complet: L && L.complet, n: L && L.items.length }));
  });

  await essai('I9', async () => {
    remettre(); servir(1400); PANNE.ajouterAvant = 7;   // une annonce AJOUTÉE avant la page 7 : la dernière de la page 6 revient en page 7
    await jusquauBout();
    const L = ROWS.ebay_listings, ids = new Set((L && L.items || []).map((x) => x.itemId));
    dit(L && ids.size === L.items.length && L.complet === false, 'I9. une annonce revue sur deux pages n’est rangée qu’une fois (par identifiant), et la liste n’est pas dite complète', JSON.stringify({ n: L && L.items.length, distincts: ids.size, complet: L && L.complet }));
  });

  await essai('I6', async () => {
    remettre();
    ROWS.ebay_listings = { items: [{ itemId: '110000000005', title: 'Paire 5', detail: { description: 'lue par GetItem', photos: ['a.jpg'] } }], complet: false, capturedAt: 1, rev: 4 };
    await jusquauBout();
    const x = ROWS.ebay_listings.items.find((y) => y.itemId === '110000000005');
    dit(x && x.detail && x.detail.description === 'lue par GetItem', 'I6. le détail déjà lu d’une annonce est gardé', JSON.stringify(x));
  });

  await essai('I7', async () => {
    remettre();
    await jusquauBout();
    PRIX = 61; APPELS = [];
    const r = await route({ action: 'sync', compte: 'principal' });
    const L = ROWS.ebay_listings;
    dit(r.corps && r.corps.ok && L.items.length === 1200 && L.complet === true, 'I7. la synchro (1 000 annonces lues, incomplète) n’écrase plus la liste complète : 1 200 restent', JSON.stringify({ ok: r.corps && r.corps.ok, err: r.corps && r.corps.error, n: L.items.length, complet: L.complet }));
    const lu = L.items.find((x) => x.itemId === '110000000010'), pasLu = L.items.find((x) => x.itemId === '110000001100');
    dit(lu && /61/.test(lu.price) && pasLu && /50/.test(pasLu.price) && Number.isFinite(L.partielAt), 'I7b. les annonces lues par la synchro sont mises à jour, les autres gardées (et la lecture partielle datée à part)', JSON.stringify({ lu: lu && lu.price, pasLu: pasLu && pasLu.price, partielAt: L.partielAt }));
  });

  await essai('I8', async () => {
    remettre(); PANNE.ecriture = 'ebay_listings';
    const r = await importer();
    dit(r.corps && r.corps.ok && r.corps.etat.fini === false && r.corps.etat.cause === 'base' && !ROWS.ebay_listings, 'I8. la base refuse la liste finale ⇒ l’import n’est pas « fini » (cause « base »)', JSON.stringify(r.corps && r.corps.etat));
  });
  return { ko, out };
}

const MUTATIONS = {
  'ecrit-partiel': ['api/_lib/ebay-import-annonces.js', '    if (st.fini) {\n      // La liste', '    if (true) {\n      // La liste'],
  'complet-sans-preuve': ['api/_lib/ebay-import-annonces.js', 'st.complet = st.page >= p.pages && !st.bouge && Number.isInteger(st.total) && st.items.length === st.total;', 'st.complet = true;'],
  'lecture-ko-continue': ['api/_lib/ebay-import-annonces.js', "if (lu === undefined) return echec(", "if (false) return echec("],
  'reprise-perdue': ['api/_lib/ebay-import-annonces.js', "const repartir = (b && b.depuisDebut === true) || !lu", "const repartir = true || !lu"],
  'detail-perdu': ['api/_lib/ebay-import-annonces.js', '    if (!a) return x;', '    return x;'],
  'doublons-gardes': ['api/_lib/ebay-import-annonces.js', 'if (!vus.has(id)) { vus.add(id); out.push(x); }', 'out.push(x);'],
  'sync-ecrase': ['api/ebay.js', 'annoncesRange=liste.complet\n      ?', 'annoncesRange=true\n      ?'],
  'base-ko-fini': ['api/_lib/ebay-import-annonces.js', "if (ok !== true) { st.fini = false;", "if (false) { st.fini = false;"],
  'route-absente': ['api/ebay.js', "      importannonces:(ctx)=>importerAnnoncesEbay(ctx,b),", ''],
};
function arbre(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-import-annonces-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/\.(png|jpe?g|webp|mp4|zip|gif)$/i.test(s) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  if (mut) {
    const [f, a, b] = MUTATIONS[mut];
    const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
    if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
    fs.writeFileSync(p, t.replace(a, b));
  }
  return d;
}
function arbreAvant() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-import-annonces-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', '4b540ca2f5', 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 29 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) {
    const d = arbreAvant(); const { ko, out } = await verifier(d); try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {}
    out.forEach((l) => console.log(l)); console.log(`\nArbre d'avant : ${ko} rouge(s) (attendu : au moins 1)`); process.exit(ko ? 0 : 1);
  }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`);
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = arbre(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d);
    try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {}
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
