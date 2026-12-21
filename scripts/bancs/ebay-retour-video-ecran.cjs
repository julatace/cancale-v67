// Banc : eBay — « Contrôler à l'arrivée » d'un RETOUR et « Vidéo » d'une annonce (9 déc., lot ebay-retour-video).
// L'écran RENDU (vrai dist/), données INVENTÉES, 390 px tactile et 1512 px, clair et sombre. Harnais repris de
// `ebay-photos-annonce.cjs` (base PostgREST simulée, faux /api/ebay, chemin Annonces › ⋯ › Écran eBay).
// On exige :
//   RC1 un retour arrivé porte « Contrôler à l'arrivée » ; la feuille montre le N° de SA fiche (SKU VRM-29),
//       ses photos, celles de l'annonce, et dit l'état des photos du colis (jamais une case vide muette) ;
//   RC2 « Ce n'est pas ma paire » (case N° = Non) : le dossier et l'assistant sont proposés ;
//   RC3 eBay.co.uk + option lue : le champ de la retenue part VIDE ; rien ne part sans SA saisie ;
//       saisie ⇒ confirmation qui dit les trois montants ; « Annuler » ⇒ rien ; confirmé ⇒ UN envoi
//       `rembourserpartiel` (retenue saisie, montant prévu − retenue, confirme) ;
//   RC4 eBay.fr : « pas proposé par eBay pour ton site », aucun champ de retenue ;
//   RC5 remise en stock sous le N° d'ORIGINE, sur confirmation ;
//   VI1 « Vidéo » ouvre le panneau et dit les limites (60 s, 150 Mo, MP4) ; une vidéo trop longue est refusée AVANT tout envoi ;
//   VI2 une bonne vidéo : confirmation ; « Annuler » ⇒ rien ; confirmé ⇒ créer, morceaux, état, rattacher (confirme) ;
//   cibles ≥ 44 px au doigt, aucun débordement, aucune erreur de page. Captures : $SHOT (sinon scripts/bancs/captures/).
//   node scripts/bancs/ebay-retour-video-ecran.cjs        (BANC_SEUL=retour | video)
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SORTIE_INA = require('path').join(__dirname, 'captures'); try { require('fs').mkdirSync(SORTIE_INA, { recursive: true }); } catch (_) {}
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 9161;
const SORTIE = process.env.SHOT || SORTIE_INA;
const IMG = (n) => `http://localhost:${PORT}/banc/${n}.svg`;
const SEUL = String(process.env.BANC_SEUL || '').split(',').map((x) => x.trim()).filter(Boolean);
const lance = (c) => !SEUL.length || SEUL.includes(c);

// Les dates sont RELATIVES à aujourd'hui : l'écran écarte une annonce terminée
// hors de la fenêtre de 60 jours — des dates écrites en dur feraient vieillir le banc.
const JOUR = 86400000;
const jour = (n, hh = 10, mm = 0) => { const d = new Date(Date.now() - n * JOUR); d.setUTCHours(hh, mm, 0, 0); return d.toISOString(); };
const parisJour = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const annonce = (id, titre, prix, ferme) => ({ id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, brand_title: require('./_marque-banc.cjs')(titre), size_title: (/taille (\d+)/.exec(titre) || [])[1] || '', is_closed: !!ferme, is_hidden: false, is_draft: false, photo: { url: 'https://img.test/v' + id + '.jpg' } });
const LISTINGS = { capturedAt: auj.toISOString(), payload: { items: [
  annonce(7001, 'Nike Dunk Low panda taille 42', 95),
  annonce(7002, 'Adidas Gazelle bleu taille 40', 80, true),     // vendue sur Vinted (son bordereau)
  annonce(7003, 'Salomon XT-6 noir taille 41', 120),
  annonce(7004, 'New Balance 550 blanc taille 43', 90),
  annonce(7005, 'Asics Gel 1130 argent taille 39', 70),
  annonce(7006, 'Puma Suede rouge taille 42', 60),
  annonce(7007, 'Converse Chuck 70 noir taille 41', 55, true),  // FERMÉE sur Vinted, SANS vente prouvée
  annonce(7008, 'Nike Dunk Low panda taille 42 (ancienne)', 90, true),   // l'ancienne N°B21 (013)
] } };
const fiche = (numero, title, id, extra) => ({ numero, title, photo: 'https://img.test/v' + id + '.jpg', ...(extra || {}) });
const MAIN = { vinted_annonce_numeros: {
  '7001': fiche('21', 'Nike Dunk Low panda taille 42', 7001),
  '7002': fiche('22', 'Adidas Gazelle bleu taille 40', 7002),
  '7003': fiche('23', 'Salomon XT-6 noir taille 41', 7003),
  '7004': fiche('24', 'New Balance 550 blanc taille 43', 7004),
  '7005': fiche('25', 'Asics Gel 1130 argent taille 39', 7005),
  '7006': fiche('26', 'Puma Suede rouge taille 42', 7006),
  '7007': fiche('27', 'Converse Chuck 70 noir taille 41', 7007),
  '7009': { numero: '29', title: 'Nike Air Max 90 blanc taille 42', photo: IMG('fiche') },
} };
const recent = (h) => new Date(Date.now() - h * 3600000).toISOString();
// La N°22 est PROUVÉE vendue sur Vinted par son bordereau (la forme réelle, comme
// ebay-annonces.cjs : pas de ligne de transaction).
const VENTES = { capturedAt: auj.toISOString(), payload: { my_orders: [
  { transaction_id: 9001, title: 'Adidas Gazelle bleu taille 40', status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: recent(20) },
] } };
const BORDEREAU = { id: 'harvest_111_label_9001', data: { uid: '111', url: 'https://s3.test/l.pdf', tx: '9001', item: '7002', items: ['7002'], capturedAt: auj.toISOString(), pdfB64: 'JVBERi0x' } };
// Les inactives (la forme RANGÉE par la route : `resumeInactive`). `depuis` est
// une date FIXE d'avant la coupure du 9 octobre (013) : elle ne compte que pour
// les scénarios qui posent le marqueur ou une date de numérotation.
const DEPUIS = '2026-09-01T10:00:00.000Z';
const ina = (itemId, title, sku, price, fin, extra) => ({ itemId, sku, title, price, currency: 'EUR', fin, depuis: DEPUIS, observateurs: null, photo: 'https://i.ebayimg.com/images/g/' + itemId + '/s-l225.jpg', relanceeEn: '', ...(extra || {}) });
const I = {
  en_vinted: ina('120000000021', 'Nike Dunk Low panda T42', 'VRM-21', '95.0', jour(18), { observateurs: 2 }),   // encore en ligne sur Vinted
  vendue: ina('120000000022', 'Adidas Gazelle bleu T40', 'VRM-22', '80.0', jour(19)),                         // vendue sur Vinted
  sans_sku: ina('120000000023', 'Salomon XT-6 noir taille 41', '', '120.0', jour(20)),                         // titre identique à la N°23, sans SKU
  relancee: ina('120000000024', 'New Balance 550 blanc T43', 'VRM-24', '90.0', jour(21), { relanceeEn: '120000000099' }),
  en_vente: ina('120000000025', 'Asics Gel 1130 argent T39', 'VRM-25', '70.0', jour(22)),                     // déjà de nouveau en vente sur eBay (AUTRE annonce)
};
const K1 = 'aaaaaaaaaaaaaaa1', K2 = 'bbbbbbbbbbbbbbb2';
const I_K2 = ina('120000000026', 'Puma Suede rouge T42', 'VRM-26', '60.0', jour(17));
const MARQUEUR_013 = { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z', appliqueLe: '2026-10-11T14:58:07Z' };
let rows = [];
// `inactives` : undefined = ligne ABSENTE · un objet = la ligne rangée.
// `listingsCap` : la date de la dernière relecture des annonces EN LIGNE (par
// défaut maintenant) · `sansListings` : aucune relecture des annonces rangée.
// `main(m)` : retouche la copie de `main` (marqueur 013, dates de numérotation).
const remettre = ({ inactives, multi, inactivesK2, listingsCap, sansListings, main, listingsItems, retraits } = {}) => {
  const m = JSON.parse(JSON.stringify(MAIN));
  if (main) main(m);
  rows = [
    { id: 'main', data: m },
    { id: 'harvest_111_listings', data: LISTINGS },
    { id: 'harvest_111_orders_sold', data: VENTES },
    BORDEREAU,
    ...(sansListings ? [] : [{ id: 'ebay_listings', data: { items: listingsItems || [{ itemId: '120000000777', title: 'Asics Gel 1130 argent taille 39', price: '75.0', sku: 'VRM-25', depuis: recent(10), observateurs: 0, photo: '' }], capturedAt: listingsCap != null ? listingsCap : Date.now() } }]),
    { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } },
    { id: 'ebay_programmees', data: { items: [], enLigne: [], complet: true, capturedAt: Date.now() } },
    { id: 'lbc_ventes', data: { ventes: {} } },
    ...(inactives ? [{ id: 'ebay_inactives', data: inactives }] : []),
    ...(retraits ? [{ id: 'ebay_retraits_auto', data: { items: retraits } }] : []),
    ...(multi ? [
      { id: 'ebay_comptes', data: { comptes: [{ cle: K1, pseudo: 'paire_perso', principal: true, ajouteLe: 1 }, { cle: K2, pseudo: 'paire_pro', principal: false, ajouteLe: 2 }] } },
      { id: 'ebay_listings_' + K2, data: { items: [], capturedAt: Date.now() } },
      { id: 'ebay_orders_' + K2, data: { orders: [], capturedAt: Date.now() } },
      { id: 'ebay_programmees_' + K2, data: { items: [], enLigne: [], complet: true, capturedAt: Date.now() } },
      ...(inactivesK2 ? [{ id: 'ebay_inactives_' + K2, data: inactivesK2 }] : []),
    ] : []),
  ];
};
const lue = (items, complet, cap) => ({ items, complet: complet === false ? false : true, jours: 60, capturedAt: cap != null ? cap : Date.now() });

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
// Un banc ne meurt pas, il rapporte : ce qui lève devient un contrôle ROUGE.
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 160)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  if (q.url.startsWith('/banc/')) { const c = /colis/.test(q.url) ? '#8a9099' : /annonce/.test(q.url) ? '#c9ccd1' : '#e6e7ea'; r.writeHead(200, { 'content-type': 'image/svg+xml' }); return r.end(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="${c}"/><path d="M40 190 q60-70 130-40 l70 30 q20 10 10 30 H40z" fill="#3d4b5b"/></svg>`); }
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT=…)'); process.exit(1); });
srv.listen(PORT);
// Projection PostgREST (§6.3) : `alias:data->champ` rend le JSON, `->>` rend du
// TEXTE (un booléen arrive en « false » — la forme que lit l'app en production).
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (v != null && /->>[^>]*$/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};

const PREUVES = (u) => /_label_|orders_sold|_txn_/.test(u);
// `opts.casse(u)` : cette lecture ne répond pas (522 + HTML, la vraie forme d'une panne).
// `opts.ventesKo` : les ventes (Vinted ET eBay) illisibles · `opts.vintedKo` : les
// ventes Vinted seules · `opts.retenir` : les lectures de la preuve de vente sont
// TENUES jusqu'à ce que cette promesse se résolve (un geste joué sur une requête
// tenue, jamais sur un délai).
async function ouvrir(b, vp, opts = {}) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); } catch (_) {} });
  // Le chromium du banc ne décode pas le H.264 : la durée d'une vidéo est servie par le banc (window.__dureeBanc).
  await pg.addInitScript(() => { const ce = document.createElement.bind(document); document.createElement = (n, o) => { const e = ce(n, o); if (String(n).toLowerCase() === 'video') { Object.defineProperty(e, 'duration', { get: () => window.__dureeBanc || 30 }); Object.defineProperty(e, 'src', { set: () => setTimeout(() => e.onloadedmetadata && e.onloadedmetadata(), 20), get: () => '' }); } return e; }; });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (opts.casse && route.request().method() === 'GET' && opts.casse(u)) return route.fulfill({ status: 522, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>522</html>' });
    if (route.request().method() !== 'GET') {
      try { for (const l of [].concat(JSON.parse(route.request().postData() || 'null') || [])) { if (!l || !l.id || !l.data) continue; const i = rows.findIndex((r) => r.id === l.id); if (i >= 0) rows[i] = { id: l.id, data: l.data }; else rows.push({ id: l.id, data: l.data }); } } catch (_) {}
      return j([]);
    }
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    if (opts.ventesKo && (PREUVES(u) || /ebay_orders/.test(u))) return j({ message: 'timeout' }, 500);
    if (opts.vintedKo && PREUVES(u)) return j({ message: 'timeout' }, 500);
    if (opts.retenir && PREUVES(u)) await opts.retenir;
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
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // ⚠️ enregistré APRÈS le fourre-tout → Playwright le prend en PREMIER (§6.6).
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: opts.connected !== false });
    const RT = { returnId: '5000888', orderId: '12-77777-88888', acheteur: 'acheteur_banc', etat: 'ITEM_DELIVERED', itemId: '120000000555', titre: 'Nike Air Max 90 blanc taille 42', motif: 'NOT_AS_DESCRIBED', commentaire: 'Pas la bonne couleur', remboursementPrevu: { value: '80.00', currency: 'EUR' }, rembourse: null };
    if (body.action === 'retours') return j({ ok: true, retours: [RT] });
    if (body.action === 'annulations') return j({ ok: true, annulations: [] });
    if (body.action === 'agent') return j({ ok: false, reason: 'agent-arrete', error: 'L\'agent eBay est arrêté.' }, 410);
    if (body.action === 'taches') return j({ ok: true, tasks: [], sources: [], journal: [], journalLisible: true });
    if (body.action === 'evaluations') return j({ ok: true, evaluations: [] });
    if (body.action === 'retourcontrole') return j({ ok: true, retour: RT, annonce: { sku: 'VRM-29', titre: RT.titre, photos: [IMG('annonce')] }, retenue: opts.site === 'FR' ? { etat: 'non', raison: 'site' } : { etat: 'oui', raison: '' } });
    if (body.action === 'rembourserpartiel' || body.action === 'rembourserretour') return body.confirme === true ? j({ ok: true }) : j({ ok: false, reason: 'confirmation' }, 400);
    if (body.action === 'videocreer') return body.confirme === true ? j({ ok: true, videoId: 'v_banc12345' }) : j({ ok: false, reason: 'confirmation' }, 400);
    if (body.action === 'videomorceau') return j({ ok: true });
    if (body.action === 'videostatut') return j({ ok: true, statut: 'LIVE' });
    if (body.action === 'videorattacher') return body.confirme === true ? j({ ok: true, relu: true }) : j({ ok: false, reason: 'confirmation' }, 400);
    if (body.action === 'photosannonce') return body.confirme === true ? j({ ok: true, itemId: body.itemId, n: body.photos.length, photos: body.photos, relu: true }) : j({ ok: false, reason: 'confirmation' }, 400);
    if (body.action === 'photo') return j({ ok: true, url: 'https://i.ebayimg.com/images/g/banc/s-l1600.jpg' });
    if (body.action === 'offreinfo') return j({ ok: true, eligibles: [], complet: true });
    if (body.action === 'finances') return j({ ok: false, reason: 'scope', error: 'x' });
    if (body.action === 'relanceverif') return j({ ok: true, num: String(body.numero), sku: 'VRM-' + body.numero, prix: Number(body.prixVu), frais: { total: 0, devise: 'EUR' }, verifie: true });
    if (body.action === 'relancer') return body.confirme === true ? j({ ok: true, itemId: '120000000900', ancien: body.itemId, verifie: true }) : j({ ok: false, reason: 'confirmation' }, 400);
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
// (31 oct.) Attendre que l'espace eBay soit MONTÉ (sa rangée de sections) plutôt
//  qu'un délai fixe : sur une machine chargée, 1,5 s + 8 s ne suffisaient pas et
//  chaque scénario tombait en « a levé » sans rien juger (§6.5).
async function espaceEbayMonte(pg) {
  // (31 oct., navigation par tâche) eBay → Annonces est Annonces filtré sur eBay.
  await pg.waitForSelector('[data-tache-site="ebay"]', { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(500);
}
// (4 déc., lot ebay-complet F2) Depuis Annonces natif (19 nov.), `?tab=annonces&site=ebay` montre la LISTE UNIQUE filtrée
// sur eBay ; l'écran eBay (ses inactives, « Remettre en vente ») s'ouvre par « ⋯ › Écran eBay » — le chemin de Julien,
// le même que le banc `ebay-complet` (`ouvrirVendre`). Le banc visait l'ancienne adresse : 39 rouges sans rien juger.
async function versEcranEbay(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-eg-ecran]', { timeout: 25000 }).catch(() => {});
  const tel = (pg.viewportSize() || { width: 1512 }).width < 700;
  const vu = (q) => pg.locator(q).filter({ visible: true }).first();
  // Sans annonce eBay lue, il n'y a pas de puce eBay : « ⋯ » propose quand même l'écran eBay d'un compte RELIÉ (4 déc.).
  await pg.waitForTimeout(1500);
  // (11 déc., v4) Au téléphone, « Tout l'écran eBay » est une rangée de la feuille du « ⋯ » de la barre du haut (maquette 04) ;
  // l'ancien chemin (puce eBay, ⋯ › Avancé) reste en repli.
  const ecranVu = () => vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false);
  if (tel && !(await ecranVu())) { await vu('[data-v4-rond="menu"]').click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500); }
  if (tel && !(await ecranVu())) { await vu('[data-fp-site="ebay"]').click({ timeout: 3000 }).catch(() => {}); await vu('[data-eg-actions]').click({ timeout: 15000 }).catch(() => {}); await vu('[data-eg-avance]').click({ timeout: 5000 }).catch(() => {}); }
  if (!tel && await vu('[data-fsc="annonces"] button[data-fp-site="ebay"]').count()) await vu('[data-fsc="annonces"] button[data-fp-site="ebay"]').click({ timeout: 15000 });   // (5 déc.) la rangée du haut
  else if (!tel && await pg.$('[data-tt-filtre="site"]')) { await vu('[data-tt-filtre="site"]').click({ timeout: 15000 }); await vu('[data-tt-filtre-choix="site:ebay"]').click({ timeout: 5000 }).catch(() => pg.keyboard.press('Escape')); }
  await vu('[data-eg-ecran-site="ebay"]').click({ timeout: 15000 });
}
async function versAnnonces(pg) {
  await versEcranEbay(pg);
  await espaceEbayMonte(pg);
  await pg.waitForSelector('[data-ebay-inactives]:not([data-ebay-inactives="charge"])', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(800);
}
const choisirVue = async (pg, val) => { await pg.selectOption('#vrm-sel-compte-ebay', val); await pg.waitForTimeout(900); };
const lire = (pg) => pg.evaluate(() => {
  const sec = document.querySelector('[data-ebay-inactives]');
  const a = (n) => (sec ? sec.getAttribute(n) : null);
  const lignes = [...document.querySelectorAll('[data-ebay-inactive]')].map((e) => ({
    id: e.getAttribute('data-ebay-inactive'), num: e.getAttribute('data-inactive-num'), fin: e.getAttribute('data-inactive-fin'),
    compte: e.getAttribute('data-inactive-compte'), vendue: e.getAttribute('data-inactive-vendue'), deja: e.getAttribute('data-inactive-deja'),
    vinted: e.getAttribute('data-inactive-vinted'),
    retraitAuto: e.getAttribute('data-inactive-retrait-auto'),
    prix: (e.querySelector('[data-inactive-prix]') || {}).innerText || '',
    relancer: (e.querySelector('[data-inactive-relancer]') || { getAttribute: () => '' }).getAttribute('data-inactive-relancer') || '',
    relancerBouton: !!e.querySelector('button[data-inactive-relancer]'),
    // (6 nov., v36-visuel) « Voir sur eBay » vit dans la FICHE de la ligne (la ligne entière l'ouvre) :
    // la ligne porte le lien de sa fiche (`data-inactive-lien`) ; le scénario C ouvre une fiche et y lit le lien.
    voir: (e.querySelector('a[data-inactive-voir]') || {}).href || e.getAttribute('data-inactive-lien') || '',
    texte: e.innerText,
  }));
  return {
    etat: a('data-ebay-inactives'),
    n: a('data-ebay-inactives-n'),
    aumoins: a('data-ebay-inactives-aumoins'),
    jamais: a('data-inactives-jamais'),
    jamaisComptes: a('data-inactives-jamais-comptes'),
    lueLe: a('data-inactives-lue-le'),
    anciennes: a('data-inactives-anciennes'),
    dit: a('data-inactives-dit'),
    verif: a('data-inactives-verif'),
    // Ce que la section ÉCRIT d'une panne (une phrase, un enfant) — distinct
    // des `data-*` posés sur la section elle-même.
    phrasesVerif: sec ? sec.querySelectorAll('[data-inactives-verif], [data-inactives-verif-texte]').length : 0,
    phrasePasSu: sec ? sec.querySelectorAll('[data-inactives-note="pas-su"]').length : 0,
    fenetre: sec ? sec.querySelectorAll('[data-inactives-fenetre]').length : 0,
    titre: sec ? (sec.firstElementChild || {}).innerText || '' : '',
    note: sec ? [...sec.querySelectorAll('[data-inactives-note]')].map((x) => x.getAttribute('data-inactives-note')) : [],
    illisibles: sec ? (sec.querySelector('[data-inactives-illisibles]') || { getAttribute: () => null }).getAttribute('data-inactives-illisibles') : null,
    lignes,
    ecranPasSu: !!document.querySelector('[data-ebay-pas-su]'),
    ecranBloque: !!document.querySelector('[data-regles-bloquees-commun="pas-su"]'),
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText),
  };
});
const cibles = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-ebay-inactives] a, [data-ebay-inactives] button, [data-ebay-inactives] summary')]
  .filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 30), h: Math.round(r.height), w: Math.round(r.width) }; }));
const deborde = (pg) => pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
const relistes = (envois) => envois.filter((x) => /relist|remettre|republi/i.test(JSON.stringify(x)) || ['publish', 'programmer'].includes(x.action));
const ligne = (s, id) => s.lignes.find((l) => l.id === id) || {};


const ITEM = { itemId: '120000000555', title: 'Nike Air Max 90 blanc taille 42', price: '95.0', currency: 'EUR', qty: 1, sku: 'VRM-29', depuis: recent(3), observateurs: 2, photo: IMG('annonce'), detail: { photos: [IMG('annonce')], description: 'Très bon état.', currency: 'EUR' } };
const dialogue = (pg) => pg.locator('[role="dialog"], [role="alertdialog"]').last();
const cibleDoigt = (pg, sel) => pg.$$eval(sel + ' button, ' + sel + ' input', (l) => l.filter((x) => x.offsetParent !== null).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 24), h: Math.round(r.height) }; }).filter((x) => x.h < 44));
async function versRetours(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=agent`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-ebay-retour="5000888"]', { timeout: 30000 });
}
(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false], [{ width: 1512, height: 950 }, true]]) {
      const T = `[${vp.width}${sombre ? ' sombre' : ''}]`, suf = `${vp.width}${sombre ? '-sombre' : ''}`;
      console.log(`── ${T}`);
      if (lance('retour')) await essaie(T + ' RC', async () => {
        remettre({ listingsItems: [ITEM] });
        const { ctx, pg, errs, envois } = await ouvrir(b, vp, { site: 'GB' });
        if (sombre) await pg.addInitScript(() => { try { localStorage.setItem('vinted_dark', 'true'); } catch (_) {} });
        await versRetours(pg);
        const vu = (q) => pg.locator(q).filter({ visible: true }).first();
        await vu('[data-erv-ouvrir="5000888"]').click({ timeout: 10000 });
        await pg.waitForSelector('[data-erv="5000888"][data-erv-etat="lu"]', { timeout: 10000 });
        await pg.waitForTimeout(500);
        const s = await pg.$eval('[data-erv="5000888"]', (e) => {
          const a = (q, n) => { const x = e.querySelector(q); return x ? x.getAttribute(n) : null; };
          return { num: a('[data-erv-num]', 'data-erv-num'), fiche: e.querySelectorAll('[data-erv-photos="fiche"] img').length, annonce: e.querySelectorAll('[data-erv-photos="annonce"] img').length,
            colis: a('[data-erv-photos="colis"]', 'data-erv-preuves') || a('[data-erv-photos="colis"] [data-erv-photos-etat]', 'data-erv-photos-etat'),
            colisTexte: ((e.querySelector('[data-erv-photos="colis"]') || {}).innerText || '').trim() };
        });
        dit(s.num === '29' && s.fiche >= 1 && s.annonce >= 1 && !!s.colis && s.colisTexte.length > 3, `${T} RC1 la feuille : N°29 (SKU), photos de SA fiche et de l'annonce, état des photos du colis dit`, JSON.stringify(s));
        await pg.screenshot({ path: path.join(SORTIE, `ebay-retour-${suf}.png`) });
        dit(!(await pg.$('[data-erv="5000888"] [data-erv-rembourser]')), `${T} RC0 avant SES cases : aucun remboursement proposé`);
        for (const [k, x] of [['numero', 'oui'], ['taille', 'oui'], ['boite', 'oui'], ['etat', 'non']]) await vu(`[data-erv-${x}="${k}"]`).click({ timeout: 5000 });
        await pg.waitForTimeout(300);
        const champ = pg.locator('[data-erv-retenue="oui"] input').first();
        dit((await champ.count()) === 1 && (await champ.inputValue()) === '', `${T} RC3a eBay.co.uk : le champ de la retenue est là, VIDE`);
        const btn = pg.locator('[data-erv-rembourser="retenue"]').first();
        const nDialogues = () => pg.locator('[role="dialog"], [role="alertdialog"]').count();
        const avantClic = await nDialogues();
        await btn.click({ timeout: 3000, force: true }).catch(() => {}); await pg.waitForTimeout(300);
        dit(!envois.some((e) => e.action === 'rembourserpartiel') && (await nDialogues()) === avantClic, `${T} RC3b sans SA saisie : aucune confirmation, rien ne part`);
        await champ.fill('12,50');
        await btn.click({ timeout: 5000 });
        // (11 déc.) La feuille du retour est elle-même un dialogue : on attend la CONFIRMATION (un dialogue de plus), jamais le premier venu.
        await pg.waitForFunction((n) => document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length > n, avantClic, { timeout: 8000 }).catch(() => {});
        const conf = await dialogue(pg).innerText();
        dit(/80,00/.test(conf) && /12,50/.test(conf) && /67,50/.test(conf), `${T} RC3c la confirmation dit le prévu, SA retenue et ce qui part`, conf.replace(/\s+/g, ' ').slice(0, 220));
        await pg.screenshot({ path: path.join(SORTIE, `ebay-retour-confirmation-${suf}.png`) });
        await dialogue(pg).getByRole('button', { name: /^Annuler$/ }).click({ timeout: 5000 }); await pg.waitForTimeout(400);
        dit(!envois.some((e) => e.action === 'rembourserpartiel'), `${T} RC3d « Annuler » ⇒ rien ne part`);
        await btn.click({ timeout: 5000 });
        await dialogue(pg).getByRole('button', { name: /67,50/ }).click({ timeout: 8000 });
        await pg.waitForSelector('[data-erv-msg]', { timeout: 8000 });
        const e = envois.filter((x) => x.action === 'rembourserpartiel');
        dit(e.length === 1 && e[0].retenue === '12.50' && e[0].montantAttendu === '67.50' && e[0].montantVu === '80.00' && e[0].confirme === true && e[0].returnId === '5000888', `${T} RC3e confirmé ⇒ UN envoi : SA retenue, prévu − retenue, confirmé`, JSON.stringify(e));
        await vu('[data-erv-oui="etat"]').click({ timeout: 5000 });
        await pg.waitForTimeout(200);
        await vu('[data-erv-remettre]').click({ timeout: 5000 });
        await dialogue(pg).waitFor({ timeout: 8000 });
        const cs = await dialogue(pg).innerText();
        await dialogue(pg).getByRole('button').filter({ hasNotText: /^Annuler$/ }).last().click({ timeout: 5000 });
        await pg.waitForTimeout(600);
        const st = await pg.$eval('[data-erv-stock]', (x) => x.getAttribute('data-erv-stock'));
        dit(/29/.test(cs) && st === 'ok', `${T} RC5 remis en stock sous le N°29, sur confirmation`, JSON.stringify({ st, cs: cs.replace(/\s+/g, ' ').slice(0, 140) }));
        await vu('[data-erv-non="numero"]').click({ timeout: 5000 });
        await pg.waitForTimeout(300);
        const v = await pg.$eval('[data-erv="5000888"]', (x) => ({ verdict: x.getAttribute('data-erv-verdict'), dossier: !!x.querySelector('[data-erv-dossier]'), assistant: !!x.querySelector('[data-erv-assistant]') }));
        dit(v.verdict === 'pas-ma-paire' && v.dossier && v.assistant, `${T} RC2 « pas ma paire » : dossier et assistant proposés`, JSON.stringify(v));
        await pg.screenshot({ path: path.join(SORTIE, `ebay-retour-pas-ma-paire-${suf}.png`) });
        const petits = vp.width < 600 ? await cibleDoigt(pg, '[data-erv="5000888"]') : [];
        const d = await deborde(pg);
        dit(!petits.length && d.sw <= d.cw + 1 && !errs.length, `${T} RC6 cibles ≥ 44 px, aucun débordement, aucune erreur`, JSON.stringify({ petits: petits.slice(0, 4), d, errs: errs.slice(0, 2) }));
        await ctx.close();
      });
      if (lance('retour') && !sombre) await essaie(T + ' RC4', async () => {
        remettre({ listingsItems: [ITEM] });
        const { ctx, pg } = await ouvrir(b, vp, { site: 'FR' });
        await versRetours(pg);
        await pg.locator('[data-erv-ouvrir="5000888"]').filter({ visible: true }).first().click({ timeout: 10000 });
        await pg.waitForSelector('[data-erv="5000888"][data-erv-etat="lu"]', { timeout: 10000 });
        for (const k of ['numero', 'taille', 'boite', 'etat']) await pg.locator(`[data-erv-oui="${k}"]`).filter({ visible: true }).first().click({ timeout: 5000 });
        await pg.waitForTimeout(300);
        const r = await pg.$eval('[data-erv="5000888"]', (x) => { const q = x.querySelector('[data-erv-retenue-raison]'); return { raison: q ? q.getAttribute('data-erv-retenue-raison') : null, champ: !!x.querySelector('[data-erv-retenue="oui"] input'), texte: q ? q.innerText.trim() : '' }; });
        dit(r.raison === 'site' && !r.champ && /eBay/.test(r.texte), `${T} RC4 eBay.fr : « pas proposé par eBay pour ton site », aucun champ`, JSON.stringify(r));
        await pg.screenshot({ path: path.join(SORTIE, `ebay-retour-fr-${vp.width}.png`) });
        await ctx.close();
      });
      if (lance('video')) await essaie(T + ' VI', async () => {
        remettre({ listingsItems: [ITEM] });
        const { ctx, pg, errs, envois } = await ouvrir(b, vp);
        if (sombre) await pg.addInitScript(() => { try { localStorage.setItem('vinted_dark', 'true'); } catch (_) {} });
        await versEcranEbay(pg);
        const vu = (q) => pg.locator(q).filter({ visible: true }).first();
        await pg.waitForSelector('[data-ebay-carte-plus="120000000555"]', { timeout: 25000 });
        await vu('[data-ebay-carte-plus="120000000555"]').click();
        await vu('[data-ebay-video-ouvrir="120000000555"]').click({ timeout: 10000 });
        await pg.waitForSelector('[data-ebay-video="120000000555"]', { timeout: 10000 });
        const lim = await pg.$eval('[data-ebay-video="120000000555"]', (x) => x.innerText);
        dit(/60/.test(lim) && /150/.test(lim) && /MP4/i.test(lim), `${T} VI1a les limites d'eBay sont dites (60 s, 150 Mo, MP4)`, lim.replace(/\s+/g, ' ').slice(0, 200));
        await pg.evaluate(() => { window.__dureeBanc = 75; });
        await pg.setInputFiles('[data-ebay-video-fichier="120000000555"]', { name: 'paire.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(1024 * 1024, 1) });
        await pg.waitForSelector('[data-ebay-video-verdict]', { timeout: 8000 });
        const v1 = await pg.$eval('[data-ebay-video-verdict]', (x) => x.getAttribute('data-ebay-video-verdict'));
        dit(v1 === 'trop-longue' && !(await pg.$('[data-ebay-video-envoyer]')) && !envois.some((e) => /^video/.test(e.action)), `${T} VI1b 75 s : refusée AVANT tout envoi`, v1);
        await pg.screenshot({ path: path.join(SORTIE, `ebay-video-refus-${suf}.png`) });
        await pg.evaluate(() => { window.__dureeBanc = 24; });
        await pg.setInputFiles('[data-ebay-video-fichier="120000000555"]', { name: 'paire.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(3 * 1024 * 1024, 1) });
        await pg.waitForSelector('[data-ebay-video-verdict="ok"]', { timeout: 8000 });
        await pg.screenshot({ path: path.join(SORTIE, `ebay-video-${suf}.png`) });
        await vu('[data-ebay-video-envoyer="120000000555"]').click();
        await dialogue(pg).waitFor({ timeout: 8000 });
        await dialogue(pg).getByRole('button', { name: /^Annuler$/ }).click({ timeout: 5000 }); await pg.waitForTimeout(300);
        dit(!envois.some((e) => /^video/.test(e.action)), `${T} VI2a « Annuler » ⇒ rien ne part`);
        await vu('[data-ebay-video-envoyer="120000000555"]').click();
        await dialogue(pg).waitFor({ timeout: 8000 });
        await dialogue(pg).getByRole('button').filter({ hasNotText: /^Annuler$/ }).last().click({ timeout: 5000 });
        await pg.waitForSelector('[data-ebay-video-msg="ok"]', { timeout: 20000 });
        const seq = envois.filter((e) => /^video/.test(e.action));
        const mc = seq.filter((e) => e.action === 'videomorceau');
        dit(seq[0] && seq[0].action === 'videocreer' && seq[0].confirme === true && seq[0].taille === 3 * 1024 * 1024 && mc.length === 2 && mc[0].debut === 0 && mc[1].fin === 3 * 1024 * 1024 - 1 && seq[seq.length - 1].action === 'videorattacher' && seq[seq.length - 1].confirme === true,
          `${T} VI2b confirmé : créer → 2 morceaux → état → rattacher (confirmé)`, JSON.stringify(seq.map((e) => [e.action, e.debut, e.fin])));
        await pg.screenshot({ path: path.join(SORTIE, `ebay-video-fait-${suf}.png`) });
        const petits = vp.width < 600 ? await cibleDoigt(pg, '[data-ebay-video="120000000555"]') : [];
        const d = await deborde(pg);
        dit(!petits.length && d.sw <= d.cw + 1 && !errs.length, `${T} VI3 cibles ≥ 44 px, aucun débordement, aucune erreur`, JSON.stringify({ petits: petits.slice(0, 4), d, errs: errs.slice(0, 2) }));
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'banc', String(e && e.message || e).slice(0, 200)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) en échec, ${ok} vert(s)` : `\nTous les contrôles passent (${ok}) — retour eBay contrôlé et vidéo d'annonce : chaque geste sur SON toucher.`);
  process.exit(ko ? 1 : 0);
})();
