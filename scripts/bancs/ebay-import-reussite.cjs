// Banc : eBay « très simple » (9 déc. 2026, lot ebay-import-reussite) — la page RENDUE (vrai dist/), données
// INVENTÉES (dépôt public), 390 px tactile et 1512 px, clair et sombre. Jugé sur les data-* et sur ce qui PART vers
// /api/ebay (§6.5) :
//   · « Importer mes annonces Vinted » propose les annonces EN LIGNE, avec un N°, pas sur eBay (SKU), au-dessus de
//     leur plancher (ici 3 sur 5 : la N°34 est déjà sur eBay, la N°35 est sous son prix mini) ;
//   · tout cocher, « Créer » ⇒ 3 brouillons écrits dans `ebay_brouillons`, AUCUN appel « publish » ;
//   · « Publier » d'un brouillon : la confirmation ; « Annuler » ⇒ rien ; « Oui » ⇒ UN `publish` avec `confirme: true`
//     et un identifiant d'envoi de 32 caractères ; un brouillon sous son plancher ⇒ rien ne part, l'arrêt est dit ;
//   · la première vente eBay (une commande payée) ⇒ l'écran de réussite, avec ce qu'eBay verse (45,50 €) ; rouvert ⇒
//     JAMAIS une seconde fois (le marqueur est écrit) ;
//   · « Ma semaine » montre la part eBay ;
//   · aucun débordement horizontal, aucune erreur de page ; captures à REGARDER (BANC_CAPTURE).
// Lancer : npm run build, puis BANC_PORT=4891 node scripts/bancs/ebay-import-reussite.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4891;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-ebay-import-reussite');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const auj = new Date();
const recent = (h) => new Date(Date.now() - h * 3600000).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
// (1er janv. 2027) La forme d'aujourd'hui : le nombre de photos (règle du 27 déc. : prête = toutes ses photos) et l'état de Vinted (sans lui, VRM le demande).
const annonce = (id, titre, prix) => ({ id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, brand_title: require('./_marque-banc.cjs')(titre), size_title: '', is_closed: false, nPhotos: 1, status: 'Très bon état', status_id: 2, is_hidden: false, is_draft: false, catalog_id: 1234, photo: { url: 'https://img.test/v' + id + '.jpg' } });
const LISTINGS = { capturedAt: auj.toISOString(), payload: { items: [
  annonce(8031, 'Veste en jean bleue', 45),
  annonce(8032, 'Sac à main cuir noir', 60),
  annonce(8033, 'Montre acier argent', 120),
  annonce(8034, 'Pull laine gris', 35),        // déjà sur eBay (SKU VRM-34)
  annonce(8035, 'Lampe de bureau', 20),        // sous son prix mini (40 €)
  annonce(8036, 'Casque audio', 80),           // déjà en brouillon (prix baissé sous son plancher)
] } };
const fiche = (numero, title, id, o = {}) => ({ numero, title, photo: 'https://img.test/v' + id + '.jpg', ...o });
const MAIN = { vrm_correspondances: { v: 1, cat: { '1234': { ebay: { id: '11450', nom: 'Vêtements', chemin: 'Vêtements' } } } }, vinted_annonce_numeros: {
  '8031': fiche('31', 'Veste en jean bleue', 8031), '8032': fiche('32', 'Sac à main cuir noir', 8032), '8033': fiche('33', 'Montre acier argent', 8033),
  '8034': fiche('34', 'Pull laine gris', 8034), '8035': fiche('35', 'Lampe de bureau', 8035, { min: '40' }), '8036': fiche('36', 'Casque audio', 8036, { min: '70' }),
} };
const VENTE_EBAY = { orderId: '27-11111-22222', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', creationDate: recent(5),
  lineItems: [{ sku: 'VRM-34', title: 'Pull laine gris', legacyItemId: '110000000034' }], pricingSummary: { total: { value: '52.40', currency: 'EUR' } },
  paymentSummary: { totalDueSeller: { value: '52.40', currency: 'EUR' } }, totalMarketplaceFee: { value: '6.90', currency: 'EUR' } };
let rows = [];
const remettre = ({ vente = false } = {}) => {
  rows = [
    { id: 'main', data: JSON.parse(JSON.stringify(MAIN)) },
    { id: 'harvest_111_listings', data: LISTINGS },
    { id: 'harvest_111_orders_sold', data: { capturedAt: auj.toISOString(), payload: { my_orders: [] } } },
    { id: 'ebay_listings', data: { items: [{ itemId: '110000000034', title: 'Pull laine gris', price: '39.0', sku: 'VRM-34', depuis: recent(100), observateurs: 2, photo: '', url: 'https://www.ebay.fr/itm/110000000034' }], capturedAt: Date.now() } },
    { id: 'ebay_orders', data: { orders: vente ? [VENTE_EBAY] : [], capturedAt: Date.now() } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_programmees', data: { items: [], enLigne: [], complet: true, capturedAt: Date.now() } },
    { id: 'ebay_brouillons', data: { items: {
      'b-36': { id: 'b-36', pairId: '8036', numero: '36', titre: 'Casque audio', prix: '50', quantite: '1', etat: '3000', description: 'Casque audio, bon état.', photos: ['https://img.test/v8036.jpg'],
        categorie: { id: '112529', nom: 'Casques', requis: [] }, aspects: {}, cover: 'https://img.test/v8036.jpg', creeLe: Date.now() - 3600000, majLe: Date.now() - 3600000, etatBrouillon: 'brouillon', verif: null, envoi: null },
    }, majAt: Date.now() } },
  ];
};
const brouillons = () => ((rows.find((r) => r.id === 'ebay_brouillons') || {}).data || {}).items || {};

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT=…)'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : v;
  }
  return out;
};

async function ouvrir(b, vp, sombre, { local = {} } = {}) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  await pg.addInitScript((o) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', o.sombre ? 'true' : 'false');
    localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
    for (const [k, v] of Object.entries(o.local || {})) localStorage.setItem(k, v);
  } catch (_) {} }, { sombre: !!sombre, local });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() === 'PATCH') {
      // La forme de PostgREST : PATCH gardé par `data->>rev` (comparer-et-échanger, src/ligneCas.js),
      // la ligne modifiée rendue si `return=representation` ; une garde qui ne tient pas ⇒ [] (devancé).
      let corps = {}; try { corps = JSON.parse(route.request().postData() || '{}'); } catch (_) {}
      const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1];
      const g = /data->>rev=(eq\.(\d+)|is\.null)/.exec(u);
      const i = rows.findIndex((r) => r.id === id);
      const revLigne = i >= 0 && rows[i].data && Number.isSafeInteger(rows[i].data.rev) ? rows[i].data.rev : null;
      const tient = !g || (g[1] === 'is.null' ? revLigne === null : revLigne === Number(g[2]));
      if (i < 0 || !tient || !corps.data) return j([]);
      rows[i] = { id, data: corps.data };
      return j(/return=representation/.test(route.request().headers().prefer || '') ? [{ id }] : []);
    }
    if (route.request().method() !== 'GET') {
      // Toute écriture est GARDÉE (§6.3) : `main` (le marqueur de la fête) et les brouillons eBay.
      try { for (const l of [].concat(JSON.parse(route.request().postData() || 'null') || [])) { if (!l || !l.id || !l.data) continue; const i = rows.findIndex((r) => r.id === l.id); if (i >= 0) rows[i] = { id: l.id, data: l.data }; else rows.push({ id: l.id, data: l.data }); } } catch (_) {}
      let lignes = []; try { lignes = [].concat(JSON.parse(route.request().postData() || 'null') || []).filter((l) => l && l.id).map((l) => ({ id: l.id })); } catch (_) { lignes = []; }
      return j(/return=representation/.test(route.request().headers().prefer || '') ? lignes : []);
    }
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: require('./_offre-servie.cjs').corpsApi(r.request().url()) }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: '', pseudo: 'vendeur_banc', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (body.action === 'publish') return j({ ok: true, itemId: '110000009' + String(envois.length).padStart(3, '0'), url: 'https://www.ebay.fr/itm/110000009000', sku: body.item && body.item.numero ? 'VRM-' + body.item.numero : null });
    if (body.action === 'pubinfo') return j(body.categoryId ? { ok: true, aspectsLus: true, categorie: { categoryId: String(body.categoryId), suggeree: { categoryId: String(body.categoryId), categoryName: 'Vêtements' } }, attributs: [], attributsObligatoires: [], conditions: [{ id: '1000', label: 'Neuf' }, { id: '3000', label: 'Occasion' }] } : { ok: true, categorie: null });
    if (body.action === 'finances') return j({ ok: false, reason: 'scope', error: 'x' });
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
const vu = (pg, q) => pg.locator(q).filter({ visible: true }).first();
async function versEcranEbay(pg) {
  // (1er janv. 2027) Le chemin d'aujourd'hui (23 déc., onglets de site) : eBay → Annonces, le lien que les onglets posent.
  await pg.goto(`http://localhost:${PORT}/?tab=annonces&site=ebay`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-ebay-annonces', { timeout: 25000 });
}
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
// La confirmation de l'app (askConfirm) : son bouton « oui » / « annuler ».
async function confirmer(pg, oui) {
  const bt = pg.getByRole('button', { name: oui ? /Oui, publier/ : /^Annuler$/ }).filter({ visible: true }).last();
  await bt.waitFor({ timeout: 20000 });
  await bt.click({ timeout: 20000 });
}

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    // ── 1. L'IMPORT, à 390 px clair puis 1512 px sombre (le parcours complet sur la première) ──
    for (const [vp, sombre, complet] of [[{ width: 390, height: 844 }, false, true], [{ width: 1512, height: 950 }, true, true], [{ width: 390, height: 844 }, true, false], [{ width: 1512, height: 950 }, false, false]]) {
      const nom = `${vp.width}${sombre ? '-sombre' : '-clair'}`;
      remettre();
      const o = await ouvrir(b, vp, sombre);
      await essaie(`${nom} : l'import`, async () => {
        await versEcranEbay(o.pg);
        await o.pg.waitForSelector('[data-ebay-import-entree]', { timeout: 30000 });
        const n = await o.pg.getAttribute('[data-ebay-import-entree]', 'data-ebay-import-entree');
        dit(n === '3', `${nom} : « Importer mes annonces Vinted » propose 3 annonces (N°34 déjà sur eBay, N°35 sous son plancher, N°36 déjà en brouillon)`, n);
        await o.pg.screenshot({ path: path.join(CAPT, `entree-${nom}.png`) });
        await vu(o.pg, '[data-ebay-import-entree]').click();
        await o.pg.waitForSelector('[data-ebay-import-ligne]', { timeout: 10000 });
        const nums = await o.pg.$$eval('[data-ebay-import-ligne]', (l) => l.map((x) => x.getAttribute('data-num')).sort().join(','));
        dit(nums === '31,32,33', `${nom} : la feuille liste les N°31, 32, 33`, nums);
        const prix = await o.pg.getAttribute('[data-ebay-import-ligne][data-num="33"]', 'data-prix');
        dit(prix === '12000', `${nom} : le prix eBay = le prix Vinted par défaut (120 €)`, prix);
        await vu(o.pg, '[data-ebay-import-ecartees] button, [data-ebay-import-ecartees]').click().catch(() => {});
        await o.pg.waitForTimeout(300);
        dit((await deborde(o.pg)) <= 1, `${nom} : la feuille ne déborde pas`);
        await o.pg.screenshot({ path: path.join(CAPT, `feuille-${nom}.png`) });
        if (!complet) return;
        await vu(o.pg, '[data-ebay-import-tout]').click();
        await vu(o.pg, '[data-ebay-import-creer]').click();
        await o.pg.waitForSelector('[data-ebay-import-fini], [data-ebay-import-arret]', { timeout: 30000 });
        if (await o.pg.locator('[data-ebay-import-arret]').count()) {
          const arr = await o.pg.locator('[data-ebay-import-arret]').first();
          await o.pg.screenshot({ path: path.join(CAPT, `arret-${nom}.png`) });
          throw new Error('création arrêtée : ' + (await arr.getAttribute('data-ebay-import-arret')) + ' — ' + (await arr.innerText()));
        }
        const fini = await o.pg.getAttribute('[data-ebay-import-fini]', 'data-ebay-import-fini');
        const B = Object.values(brouillons());
        const neufs = B.filter((d) => ['31', '32', '33'].includes(String(d.numero)));
        dit(fini === '3' && neufs.length === 3 && neufs.every((d) => d.etatBrouillon === 'brouillon' && d.origine === 'partout'), `${nom} : 3 brouillons écrits dans ebay_brouillons, à l'état « brouillon »`, `${fini} · ${neufs.length}`);
        dit(!o.envois.some((e) => e.action === 'publish' || e.action === 'programmer'), `${nom} : l'import n'a RIEN publié (aucun appel publish/programmer)`, o.envois.map((e) => e.action).join(','));
        await o.pg.screenshot({ path: path.join(CAPT, `cree-${nom}.png`) });
        await vu(o.pg, '[data-ebay-import-voir]').click();
        await o.pg.waitForSelector('[data-ebay-import]', { state: 'detached', timeout: 10000 }).catch(() => {});
        await o.pg.waitForSelector('[data-brouillon-publier]', { timeout: 15000 });
        await o.pg.waitForFunction(() => document.querySelectorAll('[data-brouillon-publier]').length >= 4, null, { timeout: 15000 }).catch(() => {});
        const nb = await o.pg.locator('[data-brouillon-publier]').count();
        dit(nb === 4, `${nom} : les 4 brouillons portent « Publier »`, String(nb));
        // Publier le N°31 : Annuler ⇒ rien ; Oui ⇒ UN publish confirmé, avec son identifiant d'envoi.
        const id31 = (neufs.find((d) => String(d.numero) === '31') || {}).id;
        await vu(o.pg, `[data-brouillon-publier="${id31}"]`).click();
        await confirmer(o.pg, false);
        await o.pg.waitForTimeout(600);
        dit(!o.envois.some((e) => e.action === 'publish'), `${nom} : « Annuler » n'envoie rien`);
        await vu(o.pg, `[data-brouillon-publier="${id31}"]`).click();
        await o.pg.screenshot({ path: path.join(CAPT, `confirmation-${nom}.png`) });
        await confirmer(o.pg, true);
        await o.pg.waitForSelector('[data-brouillons-pub-bilan]', { timeout: 20000 });
        const pubs = o.envois.filter((e) => e.action === 'publish');
        dit(pubs.length === 1 && pubs[0].confirme === true && /^[0-9A-F]{32}$/.test(String(pubs[0].uuid || '')) && pubs[0].item && String(pubs[0].item.numero) === '31',
          `${nom} : « Oui » ⇒ UN publish (confirme, identifiant d'envoi de 32 caractères, N°31)`, JSON.stringify(pubs.map((p) => ({ c: p.confirme, u: p.uuid, n: p.item && p.item.numero }))));
        const b31 = brouillons()[id31] || {};
        dit(b31.etatBrouillon === 'en-ligne' && b31.uuid === pubs[0].uuid, `${nom} : le brouillon passe « en ligne », son identifiant d'envoi gardé`);
        // Le N°36 : son prix (50 €) est sous son prix mini (70 €) ⇒ rien ne part.
        await vu(o.pg, '[data-brouillon-publier="b-36"]').click();
        await confirmer(o.pg, true);
        // (1er janv. 2027) Un refus ne coupe plus la série : il est dit, article par article, avec son geste (`data-brouillons-pub-refus`).
        await o.pg.waitForSelector('[data-brouillons-pub-refus="b-36"][data-raison="plancher"]', { timeout: 20000 });
        dit(o.envois.filter((e) => e.action === 'publish').length === 1, `${nom} : sous son plancher ⇒ rien ne part, le refus est dit`);
        dit((await deborde(o.pg)) <= 1, `${nom} : l'écran ne déborde pas`);
        await o.pg.locator('[data-brouillons-pub-bilan]').scrollIntoViewIfNeeded().catch(() => {});
        await o.pg.screenshot({ path: path.join(CAPT, `brouillons-${nom}.png`) });
      });
      dit(!o.errs.length, `${nom} : aucune erreur de page`, o.errs.slice(0, 2).join(' | '));
      await o.ctx.close();
    }

    // ── 2. LA PREMIÈRE VENTE eBAY : montrée une fois, jamais deux ──
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, true], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false]]) {
      const nom = `${vp.width}${sombre ? '-sombre' : '-clair'}`;
      remettre({ vente: true });
      const o = await ouvrir(b, vp, sombre);
      await essaie(`${nom} : la première vente`, async () => {
        // (1er janv. 2027) Ouverte sur un AUTRE écran, l'app décide mais ne montre rien : rien n'est noté « vu ».
        const marqueur = async () => ((rows.find((r) => r.id === 'main') || {}).data || {}).vrm_ebay_premiere_vente || (await o.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_ebay_premiere_vente') || 'null'); } catch (_) { return null; } }));
        await o.pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }); await o.pg.waitForTimeout(6000);
        dit(await o.pg.locator('[data-ebay-fete-montant]').count() === 0 && !(await marqueur()), `${nom} : pas montrée sur un autre écran ⇒ pas notée « vue »`, JSON.stringify(await marqueur()));
        await o.pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-ebay-fete-montant]', { timeout: 40000 });
        await o.pg.waitForTimeout(900);
        const v = await o.pg.getAttribute('[data-ebay-fete-montant]', 'data-ebay-fete-montant');
        dit(v === '4550', `${nom} : l'écran de réussite dit ce qu'eBay verse (52,40 − 6,90 = 45,50 €)`, v);
        dit(await o.pg.locator('[data-ebay-fete-etiquette]').count() === 1, `${nom} : « Imprimer l'étiquette eBay »`);
        dit((await deborde(o.pg)) <= 1, `${nom} : pas de débordement`);
        const dansFeuille = await o.pg.evaluate(() => { const e = document.querySelector('[data-ebay-premiere-vente]'); return !!(e && e.closest('[role="dialog"], .sb-sheet, .vrm-sheet, [aria-modal="true"]')); });
        const place = await o.pg.evaluate(() => { const e = document.querySelector('[data-ebay-premiere-vente]'), r = e.getBoundingClientRect(), b = document.querySelector('.n-onglets'), y = b && b.getClientRects().length ? b.getBoundingClientRect().top : innerHeight; const t = e.querySelector('.efete-titre'); return { haut: Math.round(r.top), bas: Math.round(r.bottom), gauche: Math.round(r.left), droite: Math.round(innerWidth - r.right), barre: Math.round(y), titre: t.scrollWidth <= t.clientWidth + 1 }; });
        dit(place.bas <= place.barre && place.haut > 0 && place.gauche >= 8 && place.droite >= 8 && place.titre, `${nom} : la bande tient au-dessus de la barre, son titre en entier`, JSON.stringify(place));
        dit(!dansFeuille, `${nom} : une carte dans Aujourd'hui, aucune feuille ne s'ouvre seule`);
        await o.pg.screenshot({ path: path.join(CAPT, `fete-${nom}.png`) });
        const sousApercu = await o.pg.evaluate(() => { const e = document.querySelector('[data-ebay-fete-place]'); document.body.setAttribute('data-vrm-apercu', ''); const d = getComputedStyle(e).display; document.body.removeAttribute('data-vrm-apercu'); return d; });
        dit(sousApercu === 'none', `${nom} : sans abonnement (écran flouté), la bande et son montant ne se montrent pas`, sousApercu);
        await vu(o.pg, '[data-ebay-fete-fermer]').click();
        await o.pg.waitForTimeout(800);
        const main = (rows.find((r) => r.id === 'main') || {}).data || {};
        const marque = main.vrm_ebay_premiere_vente || (await o.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_ebay_premiere_vente') || 'null'); } catch (_) { return null; } }));
        dit(marque && marque.tx === VENTE_EBAY.orderId, `${nom} : le marqueur est écrit (la commande ${VENTE_EBAY.orderId})`, JSON.stringify(marque));
        await o.pg.reload({ waitUntil: 'domcontentloaded' });
        await o.pg.waitForTimeout(6000);
        dit(await o.pg.locator('[data-ebay-fete-montant]').count() === 0, `${nom} : rouverte, l'app ne la montre JAMAIS une seconde fois`);
        if (vp.width === 1512 && sombre) {
          await o.pg.goto(`http://localhost:${PORT}/?tab=semaine`, { waitUntil: 'domcontentloaded' });
          // (1er janv. 2027) Périmé depuis le 29 déc. : TOUT est vendu sur eBay ⇒ la part eBay redirait le total, elle ne paraît pas.
          await o.pg.waitForSelector('[data-ms-chiffre="vendu"] [data-ms-valeur="4550"]', { timeout: 30000 }).catch(() => {});
          const ms = await o.pg.evaluate(() => ({ vendu: (document.querySelector('[data-ms-chiffre="vendu"] [data-ms-valeur]') || { getAttribute() {} }).getAttribute('data-ms-valeur'), part: document.querySelectorAll('[data-ms-chiffre="ebay"]').length }));
          dit(ms.vendu === '4550' && ms.part === 0, `${nom} : « Ma semaine » compte la vente eBay (45,50 €), dite une seule fois`, JSON.stringify(ms));
          await o.pg.screenshot({ path: path.join(CAPT, `semaine-${nom}.png`), fullPage: true });
        }
      });
      dit(!o.errs.length, `${nom} : aucune erreur de page (fête)`, o.errs.slice(0, 2).join(' | '));
      await o.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc ebay-import-reussite : ${ok} OK, ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
