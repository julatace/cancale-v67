// ═══════════════════════════════════════════════════════════════════════════
// BANC : PUBLIER PARTOUT — DEPUIS L'ANNONCE VINTED (11 nov.)
//        node scripts/bancs/publier-partout.cjs   (après la construction ;
//        BANC_PORT, 7968 par défaut ; SHOTS=dossier pour garder les captures)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Publier partout en un geste — mais ça doit PARTIR DE L'ANNONCE
// VINTED ». Données INVENTÉES (dépôt public), servies sous leur vraie forme
// (le service et les lignes sont ceux de plateformes-logo.cjs). 390 px tactile
// et 1512 px, clair ET sombre :
//   A. Annonces → ⋯ d'une annonce → « Publier partout » : UNE feuille, trois sites ;
//      chaque site dit ce qui part (prix, référence VRM-{n°}) ;
//   B. sans extension dans ce navigateur : Leboncoin et Vestiaire ne partent PAS
//      et le disent (garde de la voie) ; eBay (un brouillon) reste possible ;
//   C. N°13 déjà sur Vestiaire PAR IDENTITÉ (lien posé) ⇒ « déjà en ligne », sans case ;
//   D. le prix par site : « +5 € » sur eBay ⇒ 85 € sur eBay, 80 € ailleurs ;
//   E. en série (la sélection d'Annonces, par N°) : plusieurs annonces, une feuille ;
//   F. le bouton envoie eBay : un BROUILLON écrit avec SON N° (identité), aucune
//      publication eBay, aucun port ; l'état « à finir sur le site » est dit ;
//   G. aucune erreur, aucun débordement, cases ≥ 44 px au doigt ;
//   I. (15 nov.) LES CORRESPONDANCES : la catégorie Vinted de l'annonce (lue sous
//      `codes.catalog_id`) donne, site par site, la catégorie du site dans SES mots
//      (Leboncoin « Mode › Chaussures · Femme · Baskets & Sneakers », Vestiaire « Mode
//      femme › Chaussures › Baskets ») ; une correspondance pas sûre (« Chaussures
//      habillées » ⇒ type Leboncoin ?) se DEMANDE avec les valeurs du site et SA réponse
//      est retenue (`vrm_correspondances`) ; eBay : SES catégories, demandées à eBay au
//      toucher, son choix retenu et porté par le brouillon (aucune devinée) ; catégorie
//      Vinted pas lue ⇒ dit et demandé.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7968;
const SHOTS = process.env.SHOTS || '';
const MAINTENANT = Date.now(), H = 3600000, J = 24 * H;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0), created_at: ilYaH(2000) },
  { id: 2, vinted_user_id: '222', login: 'compte_b', domain: 'www.vinted.fr', updated_at: ilYaH(0), created_at: ilYaH(2000) },
];
const PHOTO_V = (n, k = 1) => `https://images1.vinted.net/t/${n}-${k}.jpg`;
const FICHES = {
  9012: { numero: '12', title: 'Nike Air Max 90 inventée taille 42', photo: PHOTO_V(9012), numberedAt: ilYaH(300), accountId: '111' },
  9013: { numero: '13', title: 'Adidas Samba inventée taille 40', photo: PHOTO_V(9013), numberedAt: ilYaH(200), accountId: '111' },
  9014: { numero: '14', title: 'Puma Suede inventée taille 43', numberedAt: ilYaH(100), accountId: '111' },
  // (relecture) Supprimé de Vinted, dit « toujours chez moi » : proposable, mais la publication
  // Leboncoin de VRM part d'une annonce Vinted EN LIGNE ⇒ bloquée et dite, jamais un bouton muet.
  9015: { numero: '15', title: 'Reebok Club C inventée taille 41', photo: PHOTO_V(9015), numberedAt: ilYaH(400), accountId: '111' },
};
const DECISIONS = { 9015: { choix: 'chez-moi', at: ilYaH(50), numero: '15' } };
const ann = (id, titre, marque, prix, photo) => ({ id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, brand_title: marque, size_title: '42', status: 'Très bon état', is_closed: false, is_hidden: false, is_draft: false, ...(photo ? { photo: { url: PHOTO_V(id) } } : {}) });
const LISTINGS = { capturedAt: ilYaH(0.1), payload: { items: [ann(9012, FICHES[9012].title, 'Nike', 80, true), ann(9013, FICHES[9013].title, 'Adidas', 70, true), ann(9014, FICHES[9014].title, 'Puma', 60, false)] } };
// (15 nov.) La catégorie Vinted lue sur la page de l'annonce, à la forme mesurée (`codes.catalog_id`) :
// 9012 « Femmes > Chaussures > Baskets » (2632), 9013 « Hommes > Chaussures > Chaussures habillées » (1238) ;
// 9014 sans fiche lue (catégorie pas lue).
const DETAILS = { 9012: { description: 'Très peu portées, boîte d’origine.', photos: [PHOTO_V(9012, 1), PHOTO_V(9012, 2), PHOTO_V(9012, 3)], codes: { catalog_id: 2632, brand: 'Nike' } }, 9013: { description: 'Comme neuves.', photos: [PHOTO_V(9013, 1), PHOTO_V(9013, 2), PHOTO_V(9013, 3)], codes: { catalog_id: 1238, brand: 'Adidas' } } };
// Les catégories qu'eBay « propose » au banc (inventées, à la forme de la route `parametres`).
const CATS_EBAY = { 'baskets femme': [{ id: '95672', nom: 'Baskets (inventée)', chemin: 'Mode › Femme › Chaussures femme › Baskets (inventée)' }, { id: '24087', nom: 'Chaussures de sport (inventée)', chemin: 'Sports › Chaussures (inventée)' }],
  'chaussures habillées homme': [{ id: '53120', nom: 'Chaussures habillées (inventée)', chemin: 'Mode › Homme › Chaussures homme › Habillées (inventée)' }] };
const LBC_ID = '8442aaaa-0000-4000-8000-000000000001';
const K1 = 'aaaaaaaaaaaaaaa1';
const cmdEbay = (orderId, titre) => ({ orderId, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', creationDate: ilYaH(30), cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ sku: '', title: titre }],
  pricingSummary: { total: { value: '96.50', currency: 'EUR' }, priceSubtotal: { value: '90', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '95', currency: 'EUR' }, payments: [{ paymentStatus: 'PAID' }] }, totalMarketplaceFee: { value: '5', currency: 'EUR' } });
const lignesDe = ({ ebay = true, lbc = true } = {}) => [
  { id: 'main', data: { vinted_ship_done: {}, vinted_used_numeros: [12, 13, 14, 15], vinted_annonce_numeros: FICHES } },
  { id: 'harvest_111_listings', data: LISTINGS },
  { id: 'harvest_222_listings', data: { capturedAt: ilYaH(0.1), payload: { items: [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [{ transaction_id: 5501, id: 5501, title: 'Vans Old Skool inventée', price: { amount: '45', currency_code: 'EUR' }, status: 'Commande finalisée', date: ilYaH(30) }] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [] } } },
  { id: 'vinted_item_details', data: DETAILS },
  { id: 'vinted_lbc_posted', data: { ids: [] } },
  { id: 'vinted_vc_posted', data: { ids: [] } },
  ...(lbc ? [
    { id: 'lbc_accounts', data: { accounts: { ['lbc-account:' + LBC_ID]: { id: 'lbc-account:' + LBC_ID, name: 'atelier_lbc_banc', type: 'particulier', sessionAt: ilYaH(2) } }, updatedAt: ilYaH(0) } },
    { id: 'lbc_listings', data: { items: {}, lectures: { [LBC_ID]: { at: ilYaH(1), total: 0, n: 0 } } } },
    { id: 'lbc_ventes', data: { maj: ilYaH(1), ventes: { T1: { txId: 'T1', isSeller: true, price: 10000, dateVente: ilYaH(20), parcelColor: 'finished', account: LBC_ID, title: 'Asics Gel inventée', at: ilYaH(20) } } } },
  ] : []),
  { id: 'vc_listings', data: { capturedAt: ilYaH(0.3), complet: true, liens: { 71000013: '13' }, items: { 71000013: { titre: 'Adidas Samba inventée', statut: 'published', vuAt: ilYaH(0.3), prix: { valeur: 75, devise: 'EUR', cle: 'price' } } } } },
  { id: 'vc_ventes', data: { lectures: { ventes: { at: ilYaH(0.3) } }, ventes: { V1: { productId: '71000099', compte: '7781234', aExpedier: false, date: ilYaH(40), titre: 'Mocassins inventés', etat: '', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerConformity: 'done', sellerDelivery: 'done', sellerPayment: 'upcoming' } } } } },
  ...(ebay ? [
    { id: 'ebay_comptes', data: { comptes: [{ cle: K1, pseudo: 'paire_perso', principal: true, ajouteLe: 1 }] } },
    { id: 'ebay_listings', data: { items: [], capturedAt: Date.now() } },
    // (relecture) Le brouillon eBay du N°12, MIS EN LIGNE (programme.itemId) : « publiée », jamais « préparée ».
    { id: 'ebay_brouillons', data: { majAt: Date.now(), items: { b12: { id: 'b12', pairId: '9012', numero: '12', titre: FICHES[9012].title, etatBrouillon: 'en-ligne', programme: { itemId: '335500000012', debut: null, demande: null, at: Date.now() - H } } } } },
    { id: 'ebay_orders', data: { capturedAt: Date.now(), orders: [cmdEbay('11-0001', 'Converse Chuck 70 inventée')] } },
  ] : []),
];
let LIGNES = lignesDe();
const POSTS = [], ACTIONS_EBAY = [];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 180)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const svg = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${c}"/></svg>`;

async function preparer(b, vp, sombre, rouvert = true) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([sombre, fiches, decisions]) => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); localStorage.setItem('vrm_visite_vue', 'true'); if (!sessionStorage.getItem('banc_pose')) { localStorage.setItem('vinted_annonce_numeros', JSON.stringify(fiches)); localStorage.setItem('vrm_cycle_decisions', JSON.stringify(decisions)); sessionStorage.setItem('banc_pose', '1'); } } catch (_) {}
  }, [sombre, FICHES, DECISIONS]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg('#d9c7a8') });
    return ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    // (15 nov.) Une écriture par comparer-et-échanger (`modifierLigneCas`, PATCH `data->>rev`) attend la ligne
    // ÉCRITE en retour (vide = « devancé ») : le service la rend et la garde, comme PostgREST.
    if (req.method() !== 'GET') {
      const body = req.postData() || '';
      POSTS.push({ url: u, body });
      let o = null; try { o = JSON.parse(body); } catch (_) { o = null; }
      const idEq = (/id=eq\.([^&]*)/.exec(u) || [])[1];
      if (req.method() === 'PATCH' && idEq && o && o.data) { const row = LIGNES.find((r) => r.id === idEq); if (row) row.data = o.data; else LIGNES.push({ id: idEq, data: o.data }); return j([{ id: idEq, data: o.data }], 200); }
      return j(Array.isArray(o) ? o : (o ? [o] : []), 201);
    }
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    ACTIONS_EBAY.push(String(body.action || ''));
    if (body.action === 'pubinfo') return j({ ok: true, categorie: { categoryId: '15709', suggeree: { categoryId: '15709', categoryName: 'Baskets (inventée)' } },
      attributs: [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: [] }, { nom: 'Type', requis: true, mode: 'SELECTION_ONLY', valeurs: ['Basket'] }], conditions: [{ id: '1000' }, { id: '3000' }] });
    if (body.action === 'parametres') return j({ ok: true, arbre: '71', categories: CATS_EBAY[String(body.q || '')] || [], categoryId: null, aspects: null, conditions: null, compte: null });
    if (body.action === 'status') return j(LIGNES.some((r) => r.id === 'ebay_comptes') ? { ok: true, connected: true, comptes: [{ cle: K1, pseudo: 'paire_perso', principal: true, relie: true }] } : { ok: true, connected: false, comptes: [] });
    return j({ ok: true });
  });
  if (rouvert) await require('./_sites-rouverts.cjs').rouvrirSites(pg);   // (27 déc., Julien : Leboncoin et Vestiaire ne sont plus PROPOSÉS) les parties A à I jouent leur réouverture ; J, la règle du jour
  return { ctx, pg, errs };
}
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false }); };
const sain = async (pg, ecran) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${ecran} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m, `${ecran} : l'écran n'est pas tombé sur le garde-fou`, m && m[0]);
};
// Le sélecteur d'un écran : ses segments, leur logo (masque servi localement), leur taille.
const selecteur = (pg, id) => pg.evaluate((id) => {
  const r = document.querySelector(`[data-filtre-site="${id}"]`);
  if (!r) return null;
  const vis = (el) => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  return { logos: r.hasAttribute('data-selecteur-logos'), visible: vis(r), boutons: [...r.querySelectorAll('button[data-site]')].map((b) => {
    const l = b.querySelector('[data-logo-site]'); const cs = l ? getComputedStyle(l) : null;
    const m = cs ? (cs.maskImage || cs.webkitMaskImage || '') : '';
    const bb = b.getBoundingClientRect(), lb = l ? l.getBoundingClientRect() : { width: 0, height: 0 };
    return { site: b.getAttribute('data-site'), presse: b.getAttribute('aria-pressed'), masque: m, logoW: lb.width, logoH: lb.height, h: bb.height, w: bb.width, sansCompte: b.hasAttribute('data-sans-compte'), label: b.getAttribute('aria-label') };
  }) };
}, id);
const aller = async (pg, q) => { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); };

const cases = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-pp-case]')].map((c) => {
  const i = c.querySelector('input[type="checkbox"]'); const l = c.querySelector('.vrm-pp-coche'); const b = l ? l.getBoundingClientRect() : { height: 0 };
  return { cle: c.getAttribute('data-pp-case'), site: c.getAttribute('data-pp-site'), cochable: c.getAttribute('data-pp-cochable'), raison: c.getAttribute('data-pp-raison'),
    deja: c.getAttribute('data-pp-deja'), coche: !!(i && i.checked), prix: (c.querySelector('[data-pp-prix]') || {}).getAttribute ? c.querySelector('[data-pp-prix]').getAttribute('data-pp-prix') : '', h: b.height,
    resultat: c.getAttribute('data-pp-resultat'), texte: (c.querySelector('[data-pp-raison-texte]') || {}).innerText || '', raisonEtat: (c.querySelector('[data-pp-etat-raison]') || {}).innerText || '' };
}));

(async () => {
  let b;
  try {
    srv.listen(PORT);
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    // BANC_VP=1512-sombre : une seule taille (pour chercher un défaut ; la preuve passe par les quatre).
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false], [{ width: 1512, height: 950 }, true]].filter(([v, s]) => !process.env.BANC_VP || `${v.width}${s ? '-sombre' : ''}` === process.env.BANC_VP)) {
      const nomVp = `${vp.width}${sombre ? '-sombre' : ''}`;
      const doigt = vp.width < 600;
      console.log(`── ${nomVp}`);
      LIGNES = lignesDe(); POSTS.length = 0; ACTIONS_EBAY.length = 0;
      const { ctx, pg, errs } = await preparer(b, vp, sombre);
      await essaie('J. La règle du jour : seul eBay est proposé', async () => {
        const o = await preparer(b, vp, sombre, false);
        try {
          await aller(o.pg, 'tab=annonces'); await o.pg.waitForSelector('.vrm-main', { timeout: 25000 }); await o.pg.waitForTimeout(2500);
          await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:publier-partout', { detail: { nums: ['12', '13'] } })));
          await o.pg.waitForSelector('[data-publier-partout] [data-pp-case]', { timeout: 25000 });
          await o.pg.waitForFunction(() => !document.querySelector('[data-pp-lecture]'), null, { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(500);
          const c = await cases(o.pg); const offertes = c.filter((x) => x.deja !== '1');
          dit(offertes.length === 2 && offertes.every((x) => x.site === 'ebay'), `${nomVp} · J · une case par article, eBay seul`, JSON.stringify(c.map((x) => [x.cle, x.deja])));
          // (30 déc., décision de Julien : « rien de visuellement présent […] hormis le fait que ça arrive ») Un site « Bientôt » n'a AUCUNE case, même déjà en ligne là-bas.
          dit(c.length > 0 && c.every((x) => x.site === 'ebay'), `${nomVp} · J · aucune case Leboncoin ni Vestiaire, même pour l'article déjà sur Vestiaire`, JSON.stringify(c));
          const t = await o.pg.evaluate(() => ({ h: (document.querySelector('[data-publier-partout] h2') || {}).textContent || '', r: [...document.querySelectorAll('[data-pp-reglage-site]')].map((x) => x.getAttribute('data-pp-reglage-site')), tout: (() => { const f = document.querySelector('[data-publier-partout]'); if (!f) return 'Leboncoin : feuille absente'; const k = f.cloneNode(true); k.querySelectorAll('[data-pf-bientot-ligne]').forEach((x) => x.remove()); return k.textContent || ''; })(), bientot: [...document.querySelectorAll('[data-publier-partout] [data-pf-bientot-ligne]')].filter((x) => !x.querySelector('button, input')).map((x) => x.textContent.trim()) }));
          dit(/Publier sur eBay/.test(t.h) && !/partout|Leboncoin|Vestiaire/i.test(t.tout) && t.bientot.length === 1, `${nomVp} · J · « Publier sur eBay » ; les autres sites dans UNE ligne « Bientôt », sans geste`, JSON.stringify({ h: t.h, bientot: t.bientot, tout: t.tout.slice(0, 400) }));
          dit(t.r.join() === 'ebay', `${nomVp} · J · le prix ne se règle que pour eBay`, t.r.join());
          await capture(o.pg, `partout-jour-${nomVp}`); await sain(o.pg, `${nomVp} · J`);
          dit(!o.errs.length, `${nomVp} · J · aucune erreur`, o.errs.join(' | '));
        } finally { await o.ctx.close(); }
      });
      LIGNES = lignesDe(); POSTS.length = 0; ACTIONS_EBAY.length = 0;
      await essaie('A. Annonces → « Publier ailleurs » → la feuille', async () => {
        // (1er janv. 2027) Le chemin d'aujourd'hui. Téléphone : « ⋯ » d'Annonces → « Publier ailleurs » → toucher l'article → le bouton du bas.
        // Ordinateur : cocher l'article dans le tableau → « Actions » → « Publier ailleurs ».
        await aller(pg, 'tab=annonces');
        const vis = (q) => pg.locator(q + ':visible').first();
        await vis('[data-eg-article="vinted#9012"]').waitFor({ timeout: 25000 });
        if (doigt) {
          await vis('[data-v4-rond="menu"]').tap(); await vis('[data-ad-v4-geste="partout"]').tap({ timeout: 10000 });
          await pg.waitForSelector('[data-eg-ecran][data-eg-selection="partout"]', { timeout: 8000 });
          // Un toucher pendant l'arrivée de l'écran de choix peut se perdre (§6.5) : attendu, un 2ᵉ au plus.
          const choisi = () => pg.waitForSelector('[data-eg-article="vinted#9012"][data-eg-coche="1"]', { timeout: 3000 }).then(() => true, () => false);
          await vis('[data-eg-article="vinted#9012"] .n-ar-ouvrir').tap(); if (!(await choisi())) { await vis('[data-eg-article="vinted#9012"] .n-ar-ouvrir').tap(); await choisi(); }
          await vis('[data-eg-lancer="partout"][data-eg-n="1"]').tap({ timeout: 8000 });
        } else {
          // L'action d'abord, puis l'article : « Choisir une action » → « Publier ailleurs », toucher la carte, le bouton de la barre.
          await vis('[data-tt-ouvre="action"]').click({ timeout: 8000 }); await vis('[data-tt-action="partout"]').click({ timeout: 8000 });
          await vis('[data-tt-ligne][data-eg-article="vinted#9012"]').click({ timeout: 8000 });
          await pg.waitForSelector('[data-eg-article="vinted#9012"][data-tt-coche="1"]', { timeout: 8000 });
          await vis('[data-tt-lancer="partout"][data-tt-lancer-n="1"]').click({ timeout: 8000 });
        }
        await pg.waitForSelector('[data-publier-partout="1"] [data-pp-case]', { timeout: 25000 });
        await pg.waitForFunction(() => !document.querySelector('[data-pp-lecture]'), null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(400);
        const c = await cases(pg);
        dit(c.map((x) => x.site).join() === 'leboncoin,vestiaire,ebay', `${nomVp} · A · une feuille, trois sites (Leboncoin, Vestiaire, eBay)`, JSON.stringify(c.map((x) => x.site)));
        dit(c.every((x) => x.prix === '80'), `${nomVp} · A · le prix Vinted (80 €) sur chaque site par défaut (jamais deviné)`, JSON.stringify(c.map((x) => x.prix)));
        await pg.click('[data-pp-apercu-bouton="9012:ebay"]').catch(() => {});
        const ident = await pg.evaluate(() => [...document.querySelectorAll('[data-pp-identite]')].map((x) => x.getAttribute('data-pp-identite')));
        dit(ident.length && ident.every((x) => x === 'VRM-12'), `${nomVp} · A · « ce qui part » porte l’identité VRM-12`, JSON.stringify(ident));
        await capture(pg, `partout-un-${nomVp}`);
        await sain(pg, `${nomVp} · feuille`);
        // B. sans extension : les voies d'extension ne partent pas, et le disent.
        const lbc = c.find((x) => x.site === 'leboncoin'), vc = c.find((x) => x.site === 'vestiaire'), eb = c.find((x) => x.site === 'ebay');
        dit(lbc.cochable === '0' && lbc.raison === 'ext' && (doigt ? /ordinateur|extension/i : /extension/i).test(lbc.texte), `${nomVp} · B · Leboncoin sans extension : pas de case, la raison dite`, JSON.stringify(lbc));
        dit(vc.cochable === '0' && vc.raison === 'ext', `${nomVp} · B · Vestiaire sans extension : pas de case`, JSON.stringify(vc));
        dit(eb.cochable === '1', `${nomVp} · B · eBay (un brouillon) reste possible`, JSON.stringify(eb));
        if (doigt) dit(c.every((x) => x.h >= 43.5), `${nomVp} · G · chaque case ≥ 44 px au doigt`, JSON.stringify(c.map((x) => Math.round(x.h))));
        // D. Le prix par site.
        await pg.selectOption('[data-pp-mode-choix="ebay"]', 'eur');
        await pg.fill('[data-pp-valeur="ebay"]', '5');
        await pg.press('[data-pp-valeur="ebay"]', 'Enter');
        await pg.waitForFunction(() => { const e = document.querySelector('[data-pp-case="9012:ebay"] [data-pp-prix]'); return e && e.getAttribute('data-pp-prix') === '85'; }, null, { timeout: 5000 }).catch(() => {});
        const c2 = await cases(pg);
        dit(c2.find((x) => x.site === 'ebay').prix === '85' && c2.find((x) => x.site === 'leboncoin').prix === '80', `${nomVp} · D · « +5 € » sur eBay ⇒ 85 € sur eBay, 80 € ailleurs`, JSON.stringify(c2.map((x) => [x.site, x.prix])));
        await pg.waitForFunction(() => !!localStorage.getItem('vrm_partout_prix'), null, { timeout: 8000 }).catch(() => {});   // save() est différé
        const garde = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_partout_prix') || 'null'); } catch (_) { return null; } });
        dit(garde && garde.ebay && garde.ebay.mode === 'eur' && garde.ebay.valeur === 5, `${nomVp} · D · le réglage est gardé (vrm_partout_prix)`, JSON.stringify(garde));
        await capture(pg, `partout-prix-${nomVp}`);
        // H. Tous les paramètres : un DÉFAUT (Vestiaire · matière « Cuir ») ⇒ « à finir sur Vestiaire » ;
        //    puis PAR ANNONCE (Leboncoin · livraison « non », que la voie contredirait) ⇒ dit et bloquant.
        await pg.click('[data-pp-defauts-bouton]');
        const matiere = '[data-pp-defaut-site="vestiaire"] [data-pp-champ="vestiaire:matiere"]';
        await pg.fill(matiere, 'Cuir'); await pg.press(matiere, 'Enter');
        await pg.waitForSelector('[data-pp-case="9012:vestiaire"] [data-pp-finir]', { timeout: 5000 }).catch(() => {});
        const fin = await pg.evaluate(() => { const e = document.querySelector('[data-pp-case="9012:vestiaire"] [data-pp-finir]'); return e ? e.innerText : ''; });
        dit(/Mati[eè]re « Cuir »/.test(fin), `${nomVp} · H · défaut Vestiaire « matière Cuir » ⇒ « à finir sur Vestiaire » nommé`, fin);
        await pg.waitForFunction(() => /Cuir/.test(localStorage.getItem('vrm_partout_params') || ''), null, { timeout: 8000 }).catch(() => {});
        const gp = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_partout_params') || 'null'); } catch (_) { return null; } });
        dit(gp && gp.vestiaire && gp.vestiaire.matiere === 'Cuir', `${nomVp} · H · le défaut est gardé (vrm_partout_params)`, JSON.stringify(gp));
        const liv = '[data-pp-case="9012:leboncoin"] [data-pp-champ="leboncoin:livraison"][data-pp-champ-quoi="annonce"]';
        await pg.selectOption(liv, 'non');
        await pg.waitForSelector('[data-pp-case="9012:leboncoin"] [data-pp-manque="hors-voie-livraison"]', { timeout: 5000 }).catch(() => {});
        const hv = await pg.evaluate(() => { const e = document.querySelector('[data-pp-case="9012:leboncoin"] [data-pp-manque="hors-voie-livraison"]'); return e ? e.getAttribute('data-bloque') : ''; });
        dit(hv === '1', `${nomVp} · H · par annonce : livraison « non » que la voie contredirait ⇒ dit et bloquant`, hv);
        const champs = await pg.evaluate(() => [...document.querySelectorAll('[data-pp-case="9012:leboncoin"] [data-pp-champ-ligne]')].map((x) => x.getAttribute('data-pp-champ-ligne').split(':').pop()));
        dit(['categorie', 'sousCategorie', 'marque', 'taille', 'couleur', 'etat', 'matiere', 'livraison', 'mainPropre', 'lieu', 'options'].every((c) => champs.includes(c)), `${nomVp} · H · Leboncoin : tous ses paramètres sont réglables`, JSON.stringify(champs));
        await pg.locator('[data-pp-case="9012:leboncoin"] [data-pp-champ-ligne$=":livraison"]').scrollIntoViewIfNeeded();
        await capture(pg, `partout-parametres-${nomVp}`);
        await sain(pg, `${nomVp} · paramètres`);
        await pg.selectOption(liv, '');
        await pg.fill(matiere, ''); await pg.press(matiere, 'Enter');
        await pg.click('[data-pp-fermer]');
      });
      await essaie('I. Les correspondances entre sites', async () => {
        const corr = (sel) => pg.evaluate((sel) => { const e = document.querySelector(sel); return e ? { cible: (e.querySelector('[data-pp-corr-cible]') || { getAttribute: () => '' }).getAttribute('data-pp-corr-cible'), sure: e.getAttribute('data-pp-corr-sure'), dem: Number(e.getAttribute('data-pp-corr-demandes')), cat: e.getAttribute('data-pp-corr-catalogue'), vinted: (e.querySelector('[data-pp-corr-vinted]') || {}).innerText || '', vals: [...e.querySelectorAll('[data-pp-corr-val]')].map((x) => x.getAttribute('data-pp-corr-val') + '=' + x.querySelector('b').innerText), pasLue: !!e.querySelector('[data-pp-corr-pas-lue]') } : null; }, sel);
        const memoire = () => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_correspondances') || 'null'); } catch (_) { return null; } });
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:publier-partout', { detail: { nums: ['12', '13', '14'] } })));
        await pg.waitForSelector('[data-publier-partout="3"] [data-pp-corr]', { timeout: 25000 });
        await pg.waitForFunction(() => !document.querySelector('[data-pp-lecture]'), null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(400);
        const l12 = await corr('[data-pp-case="9012:leboncoin"] [data-pp-corr]');
        dit(l12 && l12.cat === '2632' && /Femmes › Chaussures › Baskets/.test(l12.vinted), `${nomVp} · I · N°12 part de SA catégorie Vinted (2632, lue sous codes.catalog_id)`, JSON.stringify(l12));
        dit(l12 && l12.cible === 'Mode › Chaussures · Femme · Baskets & Sneakers' && l12.sure === '1' && l12.dem === 0, `${nomVp} · I · Leboncoin : « Mode › Chaussures · Femme · Baskets & Sneakers », sûre (table vérifiée)`, JSON.stringify(l12));
        dit(l12 && l12.vals.includes('taille=42') && l12.vals.includes('etat=Très bon état'), `${nomVp} · I · Leboncoin : pointure et état traduits dans SES mots`, JSON.stringify(l12 && l12.vals));
        const v12 = await corr('[data-pp-case="9012:vestiaire"] [data-pp-corr]');
        dit(v12 && v12.cible === 'Mode femme › Chaussures › Baskets' && v12.sure === '1', `${nomVp} · I · Vestiaire : « Mode femme › Chaussures › Baskets »`, JSON.stringify(v12));
        const l13 = await corr('[data-pp-case="9013:leboncoin"] [data-pp-corr]');
        dit(l13 && l13.dem >= 1 && !!(await pg.$('[data-pp-case="9013:leboncoin"] [data-pp-corr-choix="leboncoin:type"]')), `${nomVp} · I · N°13 « Chaussures habillées » : le type Leboncoin est DEMANDÉ, avec les types du site`, JSON.stringify(l13));
        const opts = await pg.evaluate(() => [...document.querySelectorAll('[data-pp-case="9013:leboncoin"] [data-pp-corr-choix="leboncoin:type"] option')].map((o) => o.value).filter(Boolean));
        dit(opts.includes('Chaussures à lacets') && opts.includes('Mocassins') && !opts.includes('Derbies'), `${nomVp} · I · les choix sont ceux de Leboncoin (fdata), rien d’autre`, JSON.stringify(opts));
        await pg.locator('[data-pp-case="9013:leboncoin"] [data-pp-corr]').scrollIntoViewIfNeeded();
        await capture(pg, `partout-corr-demande-${nomVp}`);
        await pg.selectOption('[data-pp-case="9013:leboncoin"] [data-pp-corr-choix="leboncoin:type"]', 'Chaussures à lacets');
        await pg.waitForFunction(() => /Chaussures à lacets/.test(localStorage.getItem('vrm_correspondances') || ''), null, { timeout: 8000 }).catch(() => {});
        const m1 = await memoire();
        dit(m1 && m1.cat && m1.cat['1238'] && m1.cat['1238'].leboncoin.type === 'Chaussures à lacets', `${nomVp} · I · SA réponse est retenue pour « Chaussures habillées » (vrm_correspondances)`, JSON.stringify(m1));
        const l13b = await corr('[data-pp-case="9013:leboncoin"] [data-pp-corr]');
        dit(l13b && /Chaussures à lacets/.test(l13b.cible) && l13b.dem === 0, `${nomVp} · I · la fiche Leboncoin du N°13 est complète`, JSON.stringify(l13b));
        // eBay : SES catégories, demandées à eBay au toucher.
        // (1er janv. 2027) … et la meilleure est déjà choisie, « à vérifier » ; rien n'est retenu avant SON toucher.
        await pg.waitForSelector('[data-pp-case="9012:ebay"] [data-cve-choisie="95672"][data-cve-verifier="1"] [data-cve-cat="95672"]', { timeout: 12000 });
        dit(!/95672/.test(JSON.stringify(await memoire() || {})), `${nomVp} · I · eBay : proposée « à vérifier », pas retenue sans SON toucher`);
        await pg.locator('[data-pp-case="9012:ebay"] [data-pp-corr]').scrollIntoViewIfNeeded();
        await capture(pg, `partout-corr-ebay-${nomVp}`);
        if (doigt) { const h = await pg.evaluate(() => document.querySelector('[data-pp-case="9012:ebay"] [data-cve-cat="95672"]').getBoundingClientRect().height); dit(h >= 43.5, `${nomVp} · G · une catégorie eBay se touche au doigt (≥ 44 px)`, String(h)); }
        await pg.click('[data-pp-case="9012:ebay"] [data-cve-cat="95672"]');
        await pg.waitForFunction(() => /95672/.test(localStorage.getItem('vrm_correspondances') || ''), null, { timeout: 8000 }).catch(() => {});
        const e12 = await corr('[data-pp-case="9012:ebay"] [data-pp-corr]');
        dit(e12 && /Baskets \(inventée\)/.test(e12.cible) && e12.dem === 0, `${nomVp} · I · eBay : la catégorie qu’il a touchée, avec son chemin eBay`, JSON.stringify(e12));
        await pg.waitForSelector('[data-pp-case="9013:ebay"] [data-cve-cat="53120"]', { timeout: 12000 });
        await pg.click('[data-pp-case="9013:ebay"] [data-cve-cat="53120"]');
        await pg.waitForFunction(() => /53120/.test(localStorage.getItem('vrm_correspondances') || ''), null, { timeout: 8000 }).catch(() => {});
        const m2 = await memoire();
        dit(m2 && m2.cat['2632'] && m2.cat['2632'].ebay.id === '95672' && m2.cat['1238'].ebay.id === '53120', `${nomVp} · I · ses choix eBay sont retenus par catégorie Vinted`, JSON.stringify(m2 && m2.cat));
        const l14 = await corr('[data-pp-case="9014:leboncoin"] [data-pp-corr]');
        dit(l14 && l14.pasLue && l14.dem >= 1 && !l14.cible, `${nomVp} · I · N°14 (catégorie Vinted pas lue) : dit, et la catégorie Leboncoin demandée (jamais d’après le titre)`, JSON.stringify(l14));
        await pg.locator('[data-pp-case="9012:leboncoin"] [data-pp-corr]').scrollIntoViewIfNeeded();
        await capture(pg, `partout-correspondances-${nomVp}`);
        await sain(pg, `${nomVp} · correspondances`);
        await pg.click('[data-pp-fermer]');
      });
      await essaie('E/F. En série, puis le brouillon eBay', async () => {
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:publier-partout', { detail: { nums: ['13', '14'] } })));
        await pg.waitForSelector('[data-publier-partout="2"] [data-pp-case]', { timeout: 25000 });
        await pg.waitForFunction(() => !document.querySelector('[data-pp-lecture]'), null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(400);
        const c = await cases(pg);
        dit(c.length === 6, `${nomVp} · E · deux annonces, trois sites chacune, UNE feuille`, String(c.length));
        const vc13 = c.find((x) => x.cle === '9013:vestiaire');
        dit(vc13 && vc13.deja === '1' && vc13.cochable === '0', `${nomVp} · C · N°13 déjà sur Vestiaire PAR SON N° ⇒ « déjà en ligne », pas de case`, JSON.stringify(vc13));
        const e13 = c.find((x) => x.cle === '9013:ebay');
        if (e13 && e13.cochable === '1' && !e13.coche) await pg.click('[data-pp-coche="9013:ebay"]');
        const e14 = c.find((x) => x.cle === '9014:ebay');
        if (e14 && e14.coche) await pg.click('[data-pp-coche="9014:ebay"]');
        // (1er janv. 2027) Le bouton dit ce qu'il fait : un BROUILLON eBay, avec le vrai nombre — jamais « Publier · 1 case sur 1 site ».
        const bouton = async () => pg.$eval('[data-pp-lancer]', (e) => ({ n: e.getAttribute('data-pp-lancer'), t: e.textContent.replace(/\s+/g, ' ').trim() }));
        const b1 = await bouton();
        dit(b1.n === '1' && b1.t === 'Préparer 1 brouillon eBay', `${nomVp} · F · le bouton : « Préparer 1 brouillon eBay »`, JSON.stringify(b1));
        if (e14 && e14.cochable === '1') {
          await pg.click('[data-pp-coche="9014:ebay"]'); const b2 = await bouton();
          dit(b2.n === '2' && b2.t === 'Préparer 2 brouillons eBay', `${nomVp} · F · deux cases : « Préparer 2 brouillons eBay »`, JSON.stringify(b2));
          await pg.click('[data-pp-coche="9014:ebay"]');
        }
        const avantT = await pg.$eval('[data-acc-avant="publier.partout"]', (e) => e.textContent);
        dit(/1 brouillon/.test(avantT) && /Rien n’est mis en ligne/.test(avantT) && !/publication/.test(avantT), `${nomVp} · F · la phrase d’avant dit un brouillon, rien en ligne`, avantT);
        await capture(pg, `partout-serie-${nomVp}`);
        await pg.click('[data-pp-lancer]');
        await pg.waitForSelector('[data-pp-bilan]', { timeout: 20000 });
        const r = await cases(pg);
        dit(r.find((x) => x.cle === '9013:ebay').resultat === 'a-finir', `${nomVp} · F · eBay : « à finir sur le site » (un brouillon, jamais « publié » d’ici)`, JSON.stringify(r.find((x) => x.cle === '9013:ebay')));
        const suiteT = await pg.evaluate(() => ({ etat: (document.querySelector('[data-pp-case="9013:ebay"] [data-pp-etat]') || {}).textContent || '', bilan: (document.querySelector('[data-pp-bilan]') || {}).textContent || '', lien: ((document.querySelector('[data-pp-bilan] [data-acc-ensuite]') || { getAttribute() {} }).getAttribute('data-acc-ensuite')) || '',
          suivi: (document.querySelector('[data-suivi-travail]') || {}).textContent || '' }));
        dit(/^Brouillon eBay/.test(suiteT.etat) && /1 brouillon eBay préparé/.test(suiteT.bilan) && !/publiée|sur le site/.test(suiteT.etat + suiteT.bilan) && /plat_ebay/.test(suiteT.lien) && !/Publier partout|Dépôt sur le site/.test(suiteT.suivi),
          `${nomVp} · F · la suite dit la même chose : « Brouillon eBay », « 1 brouillon eBay préparé », le lien mène à ses brouillons`, JSON.stringify(suiteT));
        const ecrit = POSTS.filter((p) => /ebay_brouillons/.test(p.url + ' ' + p.body));
        let br = null; try { const o = JSON.parse(ecrit[ecrit.length - 1].body); const d = Array.isArray(o) ? o[0].data : o.data; br = Object.values(d.items).find((x) => x.pairId === '9013'); } catch (_) { br = null; }
        // (15 nov.) la catégorie eBay est CELLE QU'IL A CHOISIE (I), plus la première suggestion d'eBay pour le titre.
        dit(br && br.numero === '13' && br.origine === 'partout' && br.categorie && br.categorie.id === '53120', `${nomVp} · F · le brouillon porte SON N° (13 ⇒ SKU VRM-13) et SA catégorie eBay (53120, choisie en I)`, JSON.stringify(br && { numero: br.numero, cat: br.categorie }));
        const pi = ACTIONS_EBAY.filter((a) => a === 'pubinfo').length;
        dit(pi === 1, `${nomVp} · F · eBay n’est interrogé que pour SA catégorie (pubinfo avec son id), jamais pour en deviner une`, ACTIONS_EBAY.join());
        dit(br && !/livraison|shipping/i.test(JSON.stringify(br)), `${nomVp} · F · aucun port dans le brouillon (§2.8)`);
        dit(!ACTIONS_EBAY.includes('publish') && !ACTIONS_EBAY.includes('pubverify'), `${nomVp} · F · aucune publication eBay d’ici`, ACTIONS_EBAY.join());
        dit(!POSTS.some((p) => /lbcPublier|vcPreparer/.test(p.body)), `${nomVp} · B · rien n’est parti vers Leboncoin ni Vestiaire sans extension`);
        // VRM FIGÉ pendant l'envoi : le suivi commun (SuiviTravail) a couvert l'écran, avec son récapitulatif.
        const suivi = await pg.evaluate(() => { const f = document.querySelector('[data-suivi-fermer]'); const t = document.querySelector('[data-suivi-travail]'); return { fermer: !!f, sorte: t ? t.getAttribute('data-suivi-travail') : '' }; });
        dit(suivi.fermer && suivi.sorte === 'publier-partout', `${nomVp} · H · VRM figé : le suivi commun (détail, barre, récapitulatif) a couvert l’envoi`, JSON.stringify(suivi));
        await capture(pg, `partout-bilan-${nomVp}`);
        if (suivi.fermer) await pg.click('[data-suivi-fermer]');
        await sain(pg, `${nomVp} · série`);
        await pg.click('[data-pp-fermer]');
      });
      dit(!errs.length, `${nomVp} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } catch (e) { ko++; console.log('❌ le banc a levé — ' + (e && e.message)); }
  if (b) await b.close(); srv.close();
  console.log(`\n${ko ? '❌ ' + ko + ' contrôle(s) au rouge' : '✅ Publier partout : une feuille, trois sites, chacun par sa voie, identité VRM-{n°}'} (${ok} verts)`);
  process.exit(ko ? 1 : 0);
})();
