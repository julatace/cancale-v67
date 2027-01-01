// (17 déc., revue) Le design que voit le vendeur (v4) : sans cette ligne, _garde-reseau.cjs sert le DOM d'avant le 17 nov.
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « HORS LIGNE, LA MÊME APP » (17 déc. 2026, lot hors-ligne-pareil) — harnais repris de hors-ligne.cjs
//  Julien : « je veux que ce soit exactement pareil, simplement marqué qu'on est en mode hors ligne, avec un petit logo Wi-Fi
//  barré », « avec un bouton pour recharger ». Juge : P1 hors ligne (réseau coupé, jeton expiré) ⇒ le VRAI Aujourd'hui (pas la
//  vue à part `[data-hors-ligne]`), le badge `[data-hors-ligne-badge]` et « Recharger », aucune autre pastille ni bandeau ;
//  P2 Annonces hors ligne ⇒ ses rangées (lues de l'appareil) ; P3 connexion MORTE que le navigateur croit vivante (onLine vrai,
//  tout avorte) ⇒ la sonde bascule hors ligne : même badge, aucune carte « Je n'arrive pas à joindre » ; P4 le réseau revient ⇒
//  le badge part ; P5 en ligne avec un serveur LENT (20 s) : jamais de badge (lent n'est pas hors ligne).
//  (Récit d'origine du harnais ci-dessous.)
//  BANC « MA JOURNÉE HORS LIGNE » (21 octobre)
//
//  Au point relais sans 4G, dans le métro : ouvrir VRM sans réseau doit montrer
//  Ma journée telle qu'à la dernière ouverture RÉUSSIE — colis à expédier, colis
//  à retirer AVEC leurs codes et QR, la liste du soir — en lecture seule, avec
//  UNE ligne « Hors connexion — dernier état du {jour} à {heure} » (6 nov., v36 :
//  les gestes notés partent au retour, banc hors-reseau). Jamais « Tout est à jour ».
//
//  Trois scénarios, aux deux tailles (390 tactile, 1512) :
//   A. lecture COMPLÈTE en ligne → photo écrite → hors ligne (jeton EXPIRÉ) :
//      la photo s'affiche, le QR vient de la réserve du service worker, aucun
//      geste actif, pas de déconnexion ; le réseau revient → la ligne disparaît ;
//   B. lecture PARTIELLE (les emails de suivi — les codes — ne répondent pas) → aucune photo → hors
//      ligne : « aucune copie », rien de fêté ;
//   C. un AUTRE vendeur a laissé une photo sur l'appareil (sa clé, et une clé
//      au bon nom dont le contenu le nomme) → hors ligne : rien de lui n'est
//      servi.
//   E. (9 nov.) LE COMPTOIR SANS RÉSEAU : le bordereau DÉJÀ OUVERT en ligne (Ventes →
//      « Imprimer ») se rouvre hors connexion (un vrai lien, le PDF de cet appareil,
//      `%PDF`) ; un colis dont le bordereau n'a jamais été ouvert dit « pas gardé ici »
//      (rien n'est téléchargé d'avance) ; la liste s'appelle « À déposer » ; « Déposé »
//      est noté et part au retour (une fois : noté, annulé, renoté ⇒ UNE marque).
//  Aucune fixture : tout est inventé (le banc vit dans le dépôt).
//  Lancer : node scripts/bancs/hors-ligne.cjs   (BANC_PORT pour changer le port)
// ════════════════════════════════════════════════════════════════════════════
const http = require('http'), fs = require('fs'), path = require('path');
const { servir } = require('./_minipgrest.cjs');
const { cspBanc, bilanCsp } = require('./_vercel.cjs');   // CSP de vercel.json servie et observée (22 oct. : service worker, QR)
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))); }

// BANC_DIST=<dist d'avant> : le même banc sur l'arbre d'avant (§6.1, il doit rougir).
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4961;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.zip': 'application/zip', '.onnx': 'application/octet-stream' };

const UID_A = '11111111-2222-3333-4444-555555555555';
const UID_B = '99999999-8888-7777-6666-555555555555';
const JETON = (() => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256' }) + '.' + b({ sub: UID_A, aal: 'aal1', role: 'authenticated' }) + '.sig'; })();
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID_A, email: 'vendeuse@exemple.fr' }, totp: [] };
const COMPTE = { vinted_user_id: '900000001', login: 'compte-de-banc', owner: UID_A, access_token: 'x', refresh_token: 'x', csrf_token: 'x', updated_at: new Date().toISOString(), created_at: new Date().toISOString() };
const QR_URL = 'https://qr.exemple.test/api/barcode/AztecCode?d=PICKUPPASS:BANC';
// (22 oct., revue) Le QR Vinted Go tel qu'il est dans sa base : en http (15 sur
// 15). Il n'entrait JAMAIS dans la réserve (rechaufferQr et le service worker ne
// prennent que https://) et faisait signaler une violation à chaque affichage.
// (20 nov., chasse-bugs-2) La vraie forme d'un QR Vinted Go : `<n° de suivi>:<code>:<empreinte de 64 hex>` (api/_lib/qr-retrait.js) ;
// depuis le 16 nov. un QR qui ne porte pas le n° et le code DE CE colis n'est plus montré (« inconnu ») — l'ancien décor n'en portait aucun.
const QR_VG = 'http://p.vintedgo.com/public/v1/qr_codes/VGSBANC000001:C49341:' + 'ab'.repeat(32) + '?v=1';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAAAAAA6mKC9AAAAHUlEQVR4nGNgYGD4z8DAwMDAxMDAwMDAwMDAwMAAAxQAAXy7tqQAAAAASUVORK5CYII=', 'base64');

const maintenant = new Date();
const iso = (ms) => new Date(ms).toISOString();
const jour = (d) => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const meta = (data) => { const m = {}; for (const [k, v] of Object.entries(data || {})) if (v == null || typeof v !== 'object') { if (String(v).length <= 600) m[k] = v; } return m; };
const ligne = (id, data) => ({ id, owner: UID_A, data, meta: meta(data), updated_at: iso(Date.now()) });

// Une image PNG réelle (8×8, grise) pour les photos des annonces.
const PNG_BANC = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNoaGhgwA6Yh5QEAN5ZA/UFPq9aAAAAAElFTkSuQmCC', 'base64');
const VENTE = { transaction_id: 70001, title: 'Nike Air Max 1 banc', status: 'Le paiement a été validé', transaction_user_status: 'needs_action',
  price: { amount: '60.0', currency_code: 'EUR' }, date: iso(Date.now() - 2 * 864e5) };
const TRACK = { status: 'available', statusLabel: 'Arrivé au point de retrait', code: '4321', lieu: 'Tabac du Port Cancale', carrier: 'mondial_relay',
  suivi: 'MR999000111', artTitle: '', qrUrl: QR_URL, receivedAt: iso(Date.now() - 3600e3), limite: jour(5) };
const TRACK_VG = { status: 'available', statusLabel: 'Arrivé au point de retrait', code: 'C49341', lieu: 'Consigne Vinted Go Laverie du Port', carrier: 'vinted',
  suivi: 'VGSBANC000001', artTitle: '', qrUrl: QR_VG, receivedAt: iso(Date.now() - 2 * 3600e3), limite: jour(4) };
const ROWS = [
  ligne('main', {}),
  ligne(`harvest_${COMPTE.vinted_user_id}_orders_sold`, { capturedAt: iso(Date.now()), payload: { my_orders: [VENTE] } }),
  ligne(`harvest_${COMPTE.vinted_user_id}_orders_purchased`, { capturedAt: iso(Date.now()), payload: { my_orders: [] } }),
  ligne('email_track_mondial_relay_MR999000111', TRACK),
  ligne('email_track_vinted_VGSBANC000001', TRACK_VG),
  ligne('panel_colis_relais', {}),
  // (17 déc., hors-ligne-pareil) Deux annonces EN LIGNE avec leur photo (Vinted) : hors ligne, la liste et les photos doivent rester.
  ligne(`harvest_${COMPTE.vinted_user_id}_listings`, { capturedAt: iso(Date.now()), complet: true, payload: { items: [
    { id: 8100001, title: 'Asics Gel Kayano banc', price: { amount: '70.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: { id: 1, url: 'https://images1.vinted.net/t/banc/f800/1.jpeg?s=a' }, brand_title: 'Asics', size_title: '42', created_at_ts: Math.floor(Date.now() / 1000) - 86400 },
    { id: 8100002, title: 'New Balance 550 banc', price: { amount: '85.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: { id: 2, url: 'https://images1.vinted.net/t/banc/f800/2.jpeg?s=b' }, brand_title: 'New Balance', size_title: '43', created_at_ts: Math.floor(Date.now() / 1000) - 2 * 86400 },
  ], pagination: { total_entries: 2 } } }),
];
// (revue du 23 oct., défauts 9 et 13) Deux colis « à vérifier » de plus : un
// Mondial Relay SANS date limite arrivé il y a 10 jours (plus que la garde de
// Mondial Relay, 5 j) et un colis dont la date limite écrite était hier.
const ROWS_D = ROWS.concat([
  ligne('email_track_mondialrelay_MR555000111', { status: 'available', statusLabel: 'Arrivé au point de retrait', code: '5555', lieu: 'Relais Vieux Cancale', carrier: 'mondialrelay',
    suivi: 'MR555000111', artTitle: '', receivedAt: iso(Date.now() - 10 * 864e5), limite: null }),
  ligne('email_track_chronopost_XW666000111FR', { status: 'available', statusLabel: 'Arrivé au point de retrait', code: '6666', lieu: 'Presse Hier Cancale', carrier: 'chronopost',
    suivi: 'XW666000111FR', artTitle: '', receivedAt: iso(Date.now() - 3 * 864e5), limite: jour(-1) }),
]);

// (9 nov.) E — deux ventes à déposer, chacune avec son bordereau par e-mail (un VRAI petit
// PDF) ; seule la 70001 sera ouverte en ligne.
const PDF_MINI = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 283 425]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n').toString('base64');
const VENTE_2 = { ...VENTE, transaction_id: 70002, title: 'Adidas Samba banc' };
const bord = (tx, titre) => ligne('email_bord_' + tx, { type: 'bordereau', transaction: String(tx), filename: 'bordereau-' + tx + '.pdf', pdfB64: PDF_MINI, modele: titre, article: titre,
  account: COMPTE.login, uid: COMPTE.vinted_user_id, receivedAt: iso(Date.now() - 3600e3), dateLimite: jour(3), transporteur: 'Mondial Relay' });
const ROWS_E = ROWS.map((r) => (r.id === `harvest_${COMPTE.vinted_user_id}_orders_sold` ? ligne(r.id, { capturedAt: iso(Date.now()), payload: { my_orders: [VENTE, VENTE_2] } }) : r))
  .concat([bord(70001, VENTE.title), bord(70002, VENTE_2.title)]);

// (17 déc., hors-ligne-pareil) P3 « connexion morte » : le serveur de l'app coupe ses `/api/` (une requête qui passe par le service
// worker échappe aux routes de Playwright : la coupure se fait ici, comme un réseau mort que le navigateur croit vivant).
const SRV = { coupe: false };
const srv = http.createServer((q, r) => {
  if (SRV.coupe && /^\/api\//.test(q.url)) { try { q.socket.destroy(); } catch (_) {} return; }
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});

let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
// BANC_PHASES=E (ou A,E…) : seulement ces phases ; BANC_TAILLES=390 : une seule taille.
const essaie = async (nom, f) => { if (process.env.BANC_PHASES && !process.env.BANC_PHASES.split(',').includes(nom.trim().split(' ').pop())) return; try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };

// Un faux Supabase / API / hôte du QR, posé sur le CONTEXTE (il voit aussi les
// requêtes du service worker). `etat.hors` : tout échoue (comme hors ligne).
async function brancher(ctx, etat) {
  const json = (route, d, extra) => route.fulfill({ status: 200, contentType: 'application/json', headers: Object.assign({ 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' }, extra || {}), body: JSON.stringify(d) });
  await ctx.route(/supabase\.co\/rest\/v1\//, (route) => {
    if (etat.hors) return route.abort('internetdisconnected');
    const req = route.request(); const u = req.url(); const h = req.headers();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (etat.baseKO) return route.fulfill({ status: 522, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>522</html>' });
    if (/select=owner/.test(u) && !/rpc/.test(u)) return json(route, []);
    if (req.method() !== 'GET') { (etat.ecrits = etat.ecrits || []).push({ m: req.method(), u: decodeURIComponent(u), corps: req.postData() || '' }); return json(route, []); }
    if (!String(h.authorization || '').includes(JETON)) return json(route, []);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(route, [COMPTE]);
    if (/\/rest\/v1\/rpc\//.test(u)) return json(route, null);
    if (!/\/rest\/v1\/app_data/.test(u)) return json(route, [], { 'content-range': '*/0' });
    if (etat.suiviKO && /email_track/.test(decodeURIComponent(u))) return route.fulfill({ status: 502, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>502</html>' });
    const r = servir(etat.rows || ROWS, u, h);
    return json(route, r.body, { 'content-range': r.range });
  });
  await ctx.route(/supabase\.co\/auth\/v1\//, (route) => {
    if (etat.hors) return route.abort('internetdisconnected');
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ access_token: JETON, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) });
  });
  // (20 nov., chasse-bugs-2) La vraie forme : `/api/compte?mode=abonnement` rend l'état de l'abonnement. Avant, `{}` partout :
  // l'abonnement n'était jamais su sur l'appareil (`vrm_abo_dernier_*`), et la porte hors ligne restait fermée (« abonnement-inconnu »).
  // (17 déc.) `etat.lent` : la vérification de la porte (`mode=confidentialite`) répond en 20 s — un serveur LENT, pas un réseau coupé.
  await ctx.route(/\/api\//, async (route) => {
    const u = route.request().url();
    if (etat.hors) return route.abort('internetdisconnected');
    if (etat.lent && /mode=confidentialite/.test(u)) { etat.lentes = (etat.lentes || 0) + 1; await new Promise((r) => setTimeout(r, 20000)); }
    return route.fulfill({ status: 200, contentType: 'application/json',
      body: /mode=abonnement/.test(u) ? JSON.stringify({ ok: true, acces: true, statut: 'active', configure: true }) : /mode=confidentialite/.test(u) ? JSON.stringify({ ok: true, uid: UID_A }) : '{}' }).catch(() => {});
  });
  await ctx.route(/qr\.exemple\.test/, (route) => { etat.qrServis = (etat.qrServis || 0) + 1; return etat.hors ? route.abort('internetdisconnected') : route.fulfill({ status: 200, contentType: 'image/png', body: PNG }); });
  await ctx.route(/^https?:\/\/p\.vintedgo\.com\//, (route) => { const k = route.request().url().startsWith('https:') ? 'vgHttps' : 'vgHttp'; etat[k] = (etat[k] || 0) + 1; return etat.hors ? route.abort('internetdisconnected') : route.fulfill({ status: 200, contentType: 'image/png', body: PNG }); });
  await ctx.route(/vinted\.net|fonts\.(googleapis|gstatic)\.com|jsdelivr|cdnjs/, (route) => route.abort());
  // (17 déc., hors-ligne-pareil) Les photos Vinted : servies en ligne (une vraie image), coupées hors ligne — le service worker doit
  // alors rendre celles qu'il a gardées. Posée APRÈS la coupure générale : Playwright prend la dernière route d'abord (§6.6).
  await ctx.route(/images\d*\.vinted\.net\//, (route) => { if (etat.hors) return route.abort('internetdisconnected'); etat.photos = (etat.photos || 0) + 1; return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG_BANC }); });
}

async function ouvrirEnLigne(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready).catch(() => {});
  if (!(await pg.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)))) await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1500);
}
// (1er déc., lot retraits-hors-ligne) La photo est CHIFFRÉE sur l'appareil : relue comme l'app la relit (scripts/bancs/_coffre.cjs).
const { lireCoffrePage } = require('./_coffre.cjs');
const photoDe = (pg, uid) => lireCoffrePage(pg, uid, 'vrm_hl_photo_' + uid);

async function main() {
  await new Promise((res, rej) => { srv.once('error', (e) => rej(e.code === 'EADDRINUSE' ? new Error(`le port ${PORT} est pris — relance ce banc seul`) : e)); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const SHOTS = process.env.SHOTS || require('os').tmpdir();
  // (17 déc., revue) Le badge flottant ne cache rien d'important : défilé tout en bas, aucun texte, bouton ou image de l'écran
  // n'a de rectangle commun avec lui (la page lui garde sa hauteur en bas).
  const sousBadge = async (pg) => {
    await pg.evaluate(() => { window.scrollTo(0, 1e7); for (const e of document.querySelectorAll('.vrm-main, .vrm-main *')) { if (e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e7; } });
    await pg.waitForTimeout(600);
    return pg.evaluate(() => {
      const b = document.querySelector('[data-hors-ligne-badge]'); if (!b) return { badge: false, sous: [] };
      const a = b.getBoundingClientRect();
      const main = document.querySelector('.vrm-main') || document.body;
      const dessine = (e) => { const n = e.localName; if (['div', 'span', 'p', 'h1', 'h2', 'h3', 'b', 'small', 'strong', 'li', 'td'].includes(n)) return [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim()); return ['button', 'a', 'img', 'svg', 'input'].includes(n); };
      const sous = [];
      for (const e of main.querySelectorAll('*')) {
        if (!dessine(e) || e.closest('[data-hors-ligne-badge]') || e.closest('.vrm-attente-cache') || e.closest('[aria-hidden="true"]')) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.opacity === '0') continue;
        if (r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top) sous.push((e.textContent || e.localName).trim().slice(0, 30) + '@' + Math.round(r.top));
      }
      return { badge: true, haut: Math.round(a.top), sous: sous.slice(0, 6) };
    });
  };
  const coque = (pg) => pg.evaluate(() => {
    const vis = (e) => !!e && e.getClientRects().length > 0;
    return {
      // Le VRAI Aujourd'hui : l'espace « journee » de l'app — au téléphone la page natif (`data-v2-ecran`), à l'ordinateur la
      // mise en page du jour (src/ecrans/Comptabilite.jsx, sans `data-v2-ecran`) — jamais l'ouverture instantanée (`.vrm-ji`,
      // `data-ouverture-instantanee` : l'image d'attente) ni une vue hors ligne à part (`[data-hors-ligne]`).
      vraiAujourdhui: [...document.querySelectorAll('[data-espace="journee"]:not(.vrm-ji):not([data-ouverture-instantanee])')].some((e) => (vis(e) || [...e.children].some(vis)) && !e.closest('[data-hors-ligne]') && !e.closest('[data-ouverture-instantanee]')),
      vueAPart: !!document.querySelector('[data-hors-ligne]:not([data-hors-ligne="stock-inventaire"])'),
      badge: vis(document.querySelector('[data-hors-ligne-badge]')),
      recharger: vis(document.querySelector('[data-hors-ligne-badge] [data-hors-ligne-recharger]')),
      pastilles: [...document.querySelectorAll('.n-v4-pastille, .vrm-lr')].filter(vis).length,   // (31 déc., v19) la ligne du réseau (src/LigneReseau.jsx) remplace la pastille : toujours UNE, pas deux
      bandeau: !!document.querySelector('[data-hors-ligne-froid]'),
      carte: [...document.querySelectorAll('[data-base-injoignable]')].some(vis),
      panneTexte: /Je n.arrive pas à joindre/.test(document.body.innerText),
      ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran'),
      debordement: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }].filter((v) => !process.env.BANC_TAILLES || process.env.BANC_TAILLES.split(',').includes(String(v.width)))) {
      const T = vp.width < 600 ? '📱 390' : '🖥️ 1512';
      const opts = { viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) };
      console.log(`\n── ${T} · P1-P4`);
      await essaie(`${T} P`, async () => {
        const ctx = await nav.newContext(opts);
        await cspBanc(ctx, `http://localhost:${PORT}`, `hors-ligne-pareil ${vp.width}`);
        const etat = { hors: false };
        await brancher(ctx, etat);
        await ctx.addInitScript(([s, uid]) => { try { if (!localStorage.getItem('vrm_session')) localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', uid); } catch (_) {} }, [SESSION, UID_A]);
        const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 140)));
        await ouvrirEnLigne(pg);
        // Une ouverture COMPLÈTE en ligne (la porte vérifiée : laissez-passer et copies de l'appareil écrits), puis Annonces.
        for (let i = 0; i < 40 && !(await photoDe(pg, UID_A)); i++) await pg.waitForTimeout(500);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=annonces' })));
        await pg.waitForTimeout(4000);
        // Les photos ne sont « vues » qu'une fois les annonces À L'ÉCRAN (à l'ordinateur, la lecture peut dépasser 4 s).
        await pg.waitForFunction(() => /Asics Gel Kayano banc/.test((document.querySelector('.vrm-main') || document.body).innerText), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=journee' })));
        await pg.waitForTimeout(2500);
        const enLigne = await coque(pg);
        await pg.screenshot({ path: path.join(SHOTS, `hlp-1-en-ligne-${vp.width}.png`) }).catch(() => {});
        dit(enLigne.vraiAujourdhui && !enLigne.badge, `${T} en ligne : le vrai Aujourd'hui, aucun badge`, JSON.stringify(enLigne));

        // P1 — hors ligne (réseau coupé), jeton expiré, rechargement.
        await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('vrm_session')); s.expires_at = Date.now() - 3600e3; localStorage.setItem('vrm_session', JSON.stringify(s)); });
        etat.hors = true; await ctx.setOffline(true);
        await pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
        await pg.waitForFunction(() => document.querySelector('[data-hors-ligne-badge]'), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(Number(process.env.ATTENTE_HL || 3000));
        if (process.env.SONDE_HL) console.log('SONDE', JSON.stringify(await pg.evaluate(async () => {
          const dbs = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : [];
          const cles = await new Promise((res) => { const o = indexedDB.open('vrm_copies'); o.onsuccess = () => { const db = o.result; const out = {}; const st = [...db.objectStoreNames]; if (!st.length) return res(out); const t = db.transaction(st, 'readonly'); let n = st.length; st.forEach((nom) => { const r = t.objectStore(nom).getAllKeys(); r.onsuccess = () => { out[nom] = r.result.map(String).slice(0, 40); if (!--n) res(out); }; r.onerror = () => { if (!--n) res(out); }; }); }; o.onerror = () => res({ err: 1 }); });
          const lect = await new Promise((res) => { const o = indexedDB.open('vrm-lectures'); o.onsuccess = () => { try { const r = o.result.transaction('r', 'readonly').objectStore('r').getAllKeys(); r.onsuccess = () => res(r.result.map((k) => String(k).replace(/^[^|]*\|https?:\/\/[^/]+/, '').slice(0, 160))); r.onerror = () => res([]); } catch (_) { res(['x']); } }; o.onerror = () => res([]); });
          return { lect, manquees: (window.__vrmLecturesManquees || []).map((u) => u.replace(/^https?:\/\/[^/]+/, '').slice(0, 200)), dbs, cles, attente: [...document.querySelectorAll('[data-attente]')].map((x) => x.getAttribute('data-attente') + ':' + (x.getAttribute('data-attente-manque') || '')), main: (document.querySelector('.vrm-main') || { innerText: '' }).innerText.slice(0, 300) };
        })));
        const p1 = await coque(pg);
        await pg.screenshot({ path: path.join(SHOTS, `hlp-2-hors-ligne-${vp.width}.png`) }).catch(() => {});
        dit(p1.vraiAujourdhui && !p1.vueAPart, `${T} P1 hors ligne : le VRAI Aujourd'hui, pas une vue à part`, JSON.stringify(p1));
        dit(p1.badge && p1.recharger, `${T} P1 le badge « Hors ligne » (Wi-Fi barré) et « Recharger »`);
        dit(p1.pastilles === 1 && !p1.bandeau && !p1.carte && !p1.panneTexte, `${T} P1 rien d'autre : une seule pastille, ni bandeau, ni carte de panne`, JSON.stringify({ pastilles: p1.pastilles, bandeau: p1.bandeau, carte: p1.carte }));
        dit(!p1.debordement, `${T} P1 aucun débordement`);
        const p7 = await sousBadge(pg);
        await pg.screenshot({ path: path.join(SHOTS, `hlp-5-bas-aujourdhui-${vp.width}.png`) }).catch(() => {});
        dit(p7.badge && p7.sous.length === 0, `${T} P7 Aujourd'hui défilé en bas : rien sous le badge « Hors ligne » (la page lui garde sa hauteur)`, JSON.stringify(p7));
        await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll('.vrm-main, .vrm-main *')) if (e.scrollTop) e.scrollTop = 0; });

        // P2 — Annonces hors ligne : ses rangées, lues de l'appareil.
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=annonces' })));
        // (17 déc., revue — « Vu à 17:14 » à moitié sous les pastilles d'Annonces, 390) Pendant 9 s, à chaque image : la mention de la
        // copie (`.vrm-ce-mention`) ne recouvre AUCUN texte, bouton, icône ou pastille de l'écran (rectangles comparés).
        await pg.evaluate(() => { window.__vu = []; const t0 = Date.now(); const dessine = (e) => { const n = e.localName; if (['div', 'span', 'p', 'h1', 'h2', 'h3', 'b', 'small', 'strong'].includes(n)) return [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim()); return true; };
          const iv = setInterval(() => { for (const m of document.querySelectorAll('.vrm-ce-mention')) { const a = m.getBoundingClientRect(); if (!a.width || !a.height || getComputedStyle(m).opacity === '0') continue;
            const zone = m.closest('.vrm-main') || document.body;
            for (const e of zone.querySelectorAll('button, svg, img, a, input, span, b, small, strong, p, h1, h2, h3, div')) { if (e.closest('.vrm-ce-mention') || !dessine(e)) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
              let dr = r.right; if (e.childNodes.length === 1 && e.firstChild.nodeType === 3) { try { const rg = document.createRange(); rg.selectNodeContents(e); dr = rg.getBoundingClientRect().right; } catch (_) {} }
              if (r.left < a.right - 0.5 && dr > a.left + 0.5 && r.top < a.bottom - 0.5 && r.bottom > a.top + 0.5) { const k = (m.textContent || '').slice(0, 20) + '|' + (e.textContent || e.localName).slice(0, 20); if (!window.__vu.some((x) => x.k === k)) window.__vu.push({ k, t: Date.now() - t0, m: [a.x, a.y, a.width, a.height].map(Math.round), e: [r.x, r.y, r.width, r.height].map(Math.round), dans: m.getAttribute('data-copie-mention'), quoi: e.localName + (e.closest('[data-copie-contenu]') ? ' copie' : ' hors-copie') + (e.closest('.vrm-main') ? ' main' : ' hors-main') + (m.parentElement && m.parentElement.className ? ' mpar=' + String(m.parentElement.className).slice(0, 30) : '') }); } } } }, 120);
          setTimeout(() => clearInterval(iv), 9000); });
        await pg.waitForTimeout(4000);
        await pg.waitForFunction(() => /Asics Gel Kayano banc/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const p2 = await pg.evaluate(() => {
          const main = document.querySelector('.vrm-main') || document.body;
          const imgs = [...main.querySelectorAll('img')].filter((i) => /vinted\.net/.test(i.currentSrc || i.src || '') && i.getClientRects().length);
          return { ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran'), badge: !!document.querySelector('[data-hors-ligne-badge]'),
            sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller), cadres: [...main.querySelectorAll('[data-photo-vinted], [data-photo-origine]')].map((x) => (x.getAttribute('data-photo-vinted') || '') + ':' + (x.getAttribute('data-photo-origine') || x.getAttribute('src') || '').slice(0, 80)).slice(0, 4),
            annonces: ['Asics Gel Kayano banc', 'New Balance 550 banc'].filter((t) => main.innerText.includes(t)).length,
            photos: imgs.length, photosVues: imgs.filter((i) => i.complete && i.naturalWidth > 0).length, pasLu: /pas pu lire tes annonces/.test(main.innerText) };
        });
        const vuChevauche = await pg.evaluate(() => window.__vu || []).catch(() => []);
        p2.vues = await pg.evaluate(async () => { try { return (await (await caches.open('vrm-hl-vues')).keys()).map((r) => r.url.slice(0, 90)); } catch (e) { return String(e); } }); p2.photosServies = etat.photos || 0;
        await pg.screenshot({ path: path.join(SHOTS, `hlp-3-annonces-hors-ligne-${vp.width}.png`) }).catch(() => {});
        dit(vuChevauche.length === 0, `${T} P2 « Vu à … » de la copie ne recouvre rien (aucun rectangle commun avec un texte, un bouton, une icône)`, JSON.stringify(vuChevauche.slice(0, 4)));
        dit(p2.ecran === 'annonces' && p2.badge && p2.annonces === 2 && !p2.pasLu, `${T} P2 Annonces hors ligne : les deux annonces, comme en ligne`, JSON.stringify(p2));
        dit(p2.photos > 0 && p2.photosVues === p2.photos, `${T} P2 leurs photos s'affichent sans réseau (gardées par le service worker)`, JSON.stringify(p2));

        // P4 — le réseau revient : « Recharger » (le geste du vendeur) ⇒ le badge part.
        etat.hors = false; await ctx.setOffline(false);
        await pg.locator('[data-hors-ligne-recharger]').first().click({ timeout: 5000 }).catch(() => {});
        let parti = false;
        for (let i = 0; i < 40 && !parti; i++) { await pg.waitForTimeout(500); parti = await pg.evaluate(() => !document.querySelector('[data-hors-ligne-badge]') && !!document.querySelector('.vrm-main')).catch(() => false); }
        dit(parti, `${T} P4 le réseau revient, « Recharger » : le badge part`);

        // P5 — (17 déc., Julien a lu « part au retour du réseau » EN LIGNE) LENT n'est pas HORS LIGNE : la vérification de la porte
        // met 20 s à répondre (au-delà de ses 15 s), la sonde aussi (au-delà de ses 8 s), une écriture traîne — aucun badge, la porte
        // reste « en ligne » (`horsLigneActif` faux), et la vérification suivante passe.
        await pg.waitForTimeout(2000);
        etat.lent = true;
        await pg.evaluate(() => { window.dispatchEvent(new Event('online')); window.dispatchEvent(new Event('vrm:sonde-reseau')); });
        let badgeLent = false;
        for (let i = 0; i < 36 && !badgeLent; i++) { await pg.waitForTimeout(500); badgeLent = await pg.evaluate(() => !!document.querySelector('[data-hors-ligne-badge]')).catch(() => false); }
        const p5 = await coque(pg); p5.lentes = etat.lentes || 0;
        dit(p5.lentes >= 1 && !badgeLent && !p5.badge && !p5.carte, `${T} P5 en ligne, serveur lent (20 s) : jamais « Hors ligne »`, JSON.stringify(p5));
        etat.lent = false;
        await pg.waitForTimeout(4000);

        // P3 — connexion MORTE que le navigateur croit vivante : onLine reste vrai, toute requête avorte.
        await pg.waitForTimeout(3000);
        etat.hors = true; SRV.coupe = true;
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=journee' })));
        await pg.evaluate(() => window.dispatchEvent(new Event('vrm:sonde-reseau')));
        await pg.waitForFunction(() => document.querySelector('[data-hors-ligne-badge]'), null, { timeout: 20000 }).catch(() => {});
        // (17 déc., revue) 5 s après le passage hors ligne, Aujourd'hui ne garde AUCUN squelette : chaque lecture rend la copie de
        // l'appareil, ou « — » là où il n'y en a pas — jamais un chargement sans fin.
        await pg.waitForTimeout(5000);
        const os = await pg.evaluate(() => {
          const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.opacity !== '0'; };
          const main = document.querySelector('.vrm-main') || document.body;
          const sq = [...main.querySelectorAll('.n-os, .n-v4-os, .vrm-sq-barre, [data-demarrage-attente], [data-squelette], [data-v2-bloc-attente]')].filter(vis);
          return { n: sq.length, classes: [...new Set(sq.map((e) => String(e.className).slice(0, 40)))].slice(0, 6),
            attente: [...main.querySelectorAll('[data-attente]')].map((x) => x.getAttribute('data-attente') + ':' + (x.getAttribute('data-attente-manque') || '') + ':' + (x.getAttribute('data-attente-ecran') || '')).slice(0, 6) };
        }).catch((e) => ({ n: -1, err: String(e) }));
        const p3 = await coque(pg);
        await pg.screenshot({ path: path.join(SHOTS, `hlp-4-connexion-morte-${vp.width}.png`) }).catch(() => {});
        dit(os.n === 0, `${T} P6 hors ligne depuis 5 s : aucun squelette sur Aujourd'hui (la copie de l'appareil, sinon « — »)`, JSON.stringify(os));
        dit(p3.badge && !p3.carte && !p3.panneTexte && p3.vraiAujourdhui, `${T} P3 connexion morte (onLine vrai) : la sonde bascule hors ligne — badge, vrai écran, aucune carte`, JSON.stringify(p3));
        dit(erreurs.length === 0, `${T} aucune erreur d'app`, erreurs.join(' | '));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ hors-ligne-pareil : ${ko} rouge(s)` : '\n✅ hors-ligne-pareil : tout est vert');
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
