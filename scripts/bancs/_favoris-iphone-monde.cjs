// Le monde INVENTÉ de l'onglet « Favoris et offres » au téléphone (31 déc., lot favoris-iphone) — partagé par le banc
// favoris-iphone.cjs et par les captures. Aucune donnée réelle (dépôt public) : pseudos, titres, photos et prix fabriqués ici.
//   BANC_DEV=http://127.0.0.1:5199  ⇒ l'app vient d'un serveur vite (itération), sinon de BANC_DIST (défaut : dist/).
const fs = require('fs'), path = require('path'), os = require('os');
process.env.TZ = 'Europe/Paris';
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4967;
const DEV = process.env.BANC_DEV || '';
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa';
const COMPTES = [[A, 'boutique_alpha'], ['41000002', 'boutique_beta']];
const MIN = 60000, H = 3600e3, J = 864e5;
// Douze articles, cent cinquante personnes : la même personne aime plusieurs articles, le même article plaît à plusieurs personnes.
const ARTICLES = [['Nike Air Max 1 noir et blanc', 62], ['Asics Gel-Kayano 14 argent', 84], ['New Balance 550 blanc et vert', 71], ['Adidas Handball Spezial bleu', 55], ['Nike P-6000 gris argent', 68], ['Salomon XT-6 noir', 95],
  ['Veste en jean Levi’s brut', 38], ['Adidas Samba OG blanc', 59], ['Puma Speedcat rouge', 64], ['Nike Dunk Low gris', 74], ['Sac Longchamp Le Pliage', 45], ['New Balance 2002R beige', 88]];
const GENS = ['lea.vintage', 'tom_sneaks', 'camille_r', 'nadia.b', 'hugo2204', 'sarah_dressing', 'enzo.kicks', 'mila_paris', 'yanis_shop', 'clara.mode', 'leo_run', 'ines.closet', 'max_fripe', 'jade.style', 'noah_75', 'lina.k', 'paul_archive', 'emma.wears', 'adam.outfit'].concat(Array.from({ length: 131 }, (_, i) => ['zoe', 'malo', 'anna', 'theo', 'lou', 'ethan', 'manon', 'axel'][i % 8] + ['.dressing', '_kicks', '.vtg', '_style', '.shop'][i % 5] + (10 + i)));
const ITEM = (m) => String(91010001 + m), QUI = (g) => String(5001 + g);
const PHOTO = (m) => `https://images1.vinted.net/t/fc${m}.jpg`;
const TEINTES = ['#c8553d', '#5b8e7d', '#3d5a80', '#9c6644', '#7f8c8d', '#bc4749', '#4a6fa5', '#e0a458', '#d1495b', '#6c757d', '#386641', '#c9ada7'];
const SVG = (n) => { const c = TEINTES[n % TEINTES.length], f = ['#e9e4dc', '#dfe6e9', '#efe6dd', '#e3e8e1'][n % 4];
  const forme = n === 6 ? `<path d="M34 26l16-6 10 8 10-8 16 6 10 60H78V48l-2 52H44l-2-52v38H24z" fill="${c}"/>` : n === 10 ? `<path d="M26 48h68l6 52H20z" fill="${c}"/><path d="M44 48c0-22 32-22 32 0" fill="none" stroke="#7a4b2a" stroke-width="5"/>`
    : `<path d="M12 78c8-2 18-10 26-24 4-6 10-6 14 0 7 9 16 13 28 15 14 2 28 6 30 15v6H12z" fill="${c}"/><path d="M50 62l10 8M58 58l9 9" stroke="#fff" stroke-width="3"/><rect x="10" y="86" width="101" height="9" rx="4.5" fill="#fff"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" fill="${f}"/>${forme}</svg>`; };
// Les favoris, du plus récent au plus ancien. `n` : combien. Les états viennent des champs du serveur (aperçu, file, journal).
function favoris(n, t) {
  const L = []; let age = 3 * MIN;
  for (let k = 0; k < n; k++) {
    const m = [0, 1, 0, 2, 3, 1, 4, 5, 6, 0, 7, 8, 2, 9, 10, 11][k % 16], g = k < 40 ? (k * 7) % 31 : 31 + ((k * 13 + 5) % 119);
    L.push({ id: 'f' + k, itemId: ITEM(m), pseudo: GENS[g], titre: ARTICLES[m][0], prix: ARTICLES[m][1], offre: Math.round(ARTICLES[m][1] * 95) / 100, envoi: 'a_envoyer', cochable: true, photo: PHOTO(m), acheteurId: QUI(g), date: new Date(t - age).toISOString() });
    age += k < 8 ? 11 * MIN : k < 40 ? 47 * MIN : 3.1 * H;
  }
  const e = (k, x) => { if (L[k]) Object.assign(L[k], { cochable: false }, x); };
  for (const k of [3, 5, 6, 9, 12, 15, 18, 22]) e(k, { envoi: 'envoye' });
  e(7, { deja: true, envoi: 'envoye' }); e(10, { exclu: true, envoi: 'a_envoyer' }); e(13, { envoi: 'a_verifier' }); e(16, { envoi: 'vendu' }); e(20, { envoi: 'pas_envoye', raisonEnvoi: 'conversation' });
  return L;
}
const jourParis = (ts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));

async function creer({ mutations = null } = {}) {
  const pw = chargerPw(); if (!pw) throw new Error('Playwright introuvable');
  if (!DEV && !fs.existsSync(path.join(DIST0, 'index.html'))) throw new Error('pas de build dans ' + DIST0);
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favip-'));
  const M = monde({ tls: certificat(TMP), port: PORT, dist: DEV ? path.join(RACINE, 'public') : DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  await M.ecouter();
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP localhost 127.0.0.1', 'MAP * ~NOTFOUND']).join(', ')}`, '--use-angle=swiftshader'] });
  const W = { M, nav, TOUS: [], SCENE: {}, postes: [] };
  const vue = () => {
    const t = Date.now(), S = W.SCENE, L = W.TOUS;
    const env = L.filter((x) => x.envoi === 'envoye' && !x.deja);
    // Trois envois au moins sont d'AUJOURD'HUI à toute heure : juste après minuit (Paris), « il y a 2 h » est hier et la liste du jour est vide.
    const hms = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(t)).split(':').map(Number);
    const minuit = t - ((hms[0] * 60 + hms[1]) * 60 + hms[2]) * 1000;
    const partiLe = (x, i) => { const v = Date.parse(x.date) + (6 + i % 4) * MIN; return i < 3 ? Math.max(v, Math.min(t - 1000, minuit + (i + 1) * 1000)) : v; };
    const jobs = env.map((x, i) => ({ notificationId: x.id, itemId: x.itemId, recipientId: x.acheteurId, etat: 'envoye', auto: true, lot: 'auto', envoyeLe: partiLe(x, i), offre: x.offre }));
    const lot = S.lot ? L.filter((x) => x.cochable).slice(2, 5) : [];
    for (const x of lot) jobs.push({ notificationId: x.id, itemId: x.itemId, etat: 'attente', lot: 'L1' });
    const suiv = S.auto === 'marche' ? L.find((x) => x.cochable) : null;
    const nJour = env.filter((x) => jourParis(Date.parse(x.date)) === jourParis(t)).length;
    return { active: lot.length > 0, lot: lot.length ? 'L1' : null, prochain: 0, raison: '', jobs,
      auto: { reglages: { actif: S.auto !== 'eteint', ia: false }, ...(S.auto === 'pause' ? { pauseAgent: t - 42 * MIN } : {}), aVenir: S.vide ? 0 : L.filter((x) => x.cochable && t - Date.parse(x.date) < 21 * J).length,
        jour: { j: jourParis(t), envoyes: S.vide ? 0 : Math.max(3, nJour), verifier: 0, sautes: S.vide ? {} : { deja: 2, conversation_existante: 3 } },
        journal: env.map((x, i) => ({ etat: 'envoye', at: partiLe(x, i), nom: x.pseudo, notificationId: x.id, itemId: x.itemId })),
        suivant: suiv ? { n: suiv.id, nom: suiv.pseudo, itemId: suiv.itemId, at: S.a || (S.a = t + 9 * MIN) } : null } };
  };
  W.semer = () => {
    const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), S = W.SCENE;
    const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|ext_appareil_|harvest_|favoris_reponses_|ebay_)/.test(r.id));
    M.st.tables.vinted_accounts = COMPTES.slice(0, S.unCompte ? 1 : 2).map(([id, login]) => ({ vinted_user_id: id, login, domain: 'www.vinted.fr', owner: U.id }));
    const eteint = S.ordi === 'absent';
    if (!eteint) app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.823.2', code: '5.823.2', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, comptes: COMPTES.map(([id, nom]) => ({ site: 'vinted', id, nom })), retenues: [], enCours: '', rt: 'joint', lus: {},
      agentFavoris: [{ uid: A, avance: { etat: 'marche', code: 'prochain', geste: '', envoyes: 3, avenir: 12, ecartes: 5, sautes: [], prochain: null } }] } });
    app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.823.2', code: '5.823.2', atMs: t, at: iso(t), vus: { vinted: { [A]: t - MIN } }, flux: { vinted: { okAt: t - MIN, koAt: null, refus: [], koStatut: null } }, servie: '5.823.2', depassee: false } });
    const conv = (id, g, tx, m, msgs) => { app.push({ id: `harvest_${A}_conv_${id}`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'conv', capturedAt: iso(t - 2 * MIN), payload: { conversation: { id: Number(id), allow_reply: true, opposite_user: { id: Number(QUI(g)), login: GENS[g], feedback_reputation: 0.96, review_count: 41 },
      transaction: { id: Number(tx), item_id: Number(ITEM(m)), item_title: ARTICLES[m][0], status: 1, current_user_side: 'seller' }, messages: msgs } } } }); return { id: Number(id), unread: true, updated_at: iso(t - 6 * MIN), description: 'Offre', opposite_user: { id: Number(QUI(g)), login: GENS[g] }, item_photos: [{ url: PHOTO(m) }] }; };
    const offre = (oid, tx, g, prix, il) => [{ entity_type: 'offer_request_message', created_at_ts: Math.round((t - il) / 1000), entity: { offer_request_id: Number(oid), transaction_id: Number(tx), status: 10, current: true, price: { amount: String(prix), currency_code: 'EUR' }, user_id: Number(QUI(g)), status_title: 'En attente' } }];
    const convs = S.offres ? [conv('7300001', 7, '8800001', 1, offre('9900001', '8800001', 7, 76, 14 * MIN)), conv('7300002', 11, '8800002', 5, offre('9900002', '8800002', 11, 80, 3 * H))] : [];
    if (!S.vide) convs.push({ id: 7300090, unread: false, updated_at: iso(t - 2 * H), description: 'Merci', opposite_user: { id: Number(W.TOUS[9] ? W.TOUS[9].acheteurId : 1), login: 'x' }, item_photos: [] });
    app.push({ id: `harvest_${A}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'inbox', domain: 'www.vinted.fr', nItems: convs.length, capturedAt: iso(t - 2 * MIN), payload: { conversations: convs, pagination: {} } } });
    const it = (m) => ({ id: Number(ITEM(m)), title: ARTICLES[m][0], size: '42', price: { amount: String(ARTICLES[m][1]), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: PHOTO(m) } });
    app.push({ id: `harvest_${A}_listings`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'listings', nItems: 12, capturedAt: iso(t - 4 * MIN), payload: { code: 0, pagination: {}, items: ARTICLES.map((_, m) => it(m)) } } });
    // « A acheté » : la vente de la conversation de CET acheteur, sur CET article (transaction → annonce, conversation → personne).
    const v = W.TOUS[9];
    app.push({ id: `harvest_${A}_orders_sold`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'orders_sold', capturedAt: iso(t - 3 * MIN), payload: { order_details_enabled: true, pagination: {}, my_orders: v && !S.vide ? [{ transaction_id: 8800090, title: v.titre, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', price: { amount: '59.0', currency_code: 'EUR' }, date: iso(t - 2 * H), photo: { url: v.photo }, conversation_id: 7300090 }] : [] } } });
    if (v && !S.vide) app.push({ id: `harvest_${A}_txn_8800090`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'txn', capturedAt: iso(t - 3 * MIN), payload: { transaction: { id: 8800090, item_id: Number(v.itemId), status: 230, status_title: 'Bordereau envoyé au vendeur', user_side: 'seller', buyer_id: Number(v.acheteurId) } } } });
    // eBay : trois annonces, le nombre d'observateurs LU sur deux (la troisième ne le porte pas ⇒ « au moins »).
    if (S.ebay !== false) app.push({ id: 'ebay_listings', owner: U.id, updated_at: iso(t), data: { capturedAt: iso(t - 5 * MIN), complet: true, items: [['250000000001', 3, 58, 7], ['250000000002', 8, 69, 12], ['250000000003', 5, 99, null]].map(([itemId, m, prix, n]) => ({ itemId, title: ARTICLES[m][0], price: String(prix) + '.00', currency: 'EUR', listingStatus: 'Active', depuis: iso(t - 9 * J), photo: PHOTO(m), ...(n == null ? {} : { observateurs: n }) })) } });
    // (1er janv. 2027) Deux lots à proposer au compte A, au prix calculé par l'extension (jamais sous le plancher).
    if (S.lots) app.push({ id: 'vrm_lots_' + A, owner: U.id, updated_at: iso(t), data: { v: 1, uid: A, at: iso(t - 10 * MIN), ver: '5.823.2', sansPlancher: 1, exclus: 0, lots: [[3, [0, 4, 9], 17900, 20400], [11, [1, 7], 12900, 14300], [14, [2, 3, 5, 8, 11], 33900, 37300]].map(([g, ms, prixC, sommeC]) => ({ receiver: QUI(g), pseudo: GENS[g], n: ms.length, items: ms.map((m) => ({ itemId: ITEM(m), titre: ARTICLES[m][0], prix: ARTICLES[m][1] * 100 })), prixC, sommeC, plancherC: prixC - 1500 })) } });
    // Ce que l'extension publie des envois : une réponse (f12), une offre acceptée (f15), l'achat (f9).
    const e = (k, x) => { const f = W.TOUS[k]; return f ? { t: Date.parse(f.date) + 7 * MIN, k: 'v1', o: 1, p: 5, i: f.itemId, a: f.acheteurId, au: 1, l: t, ...x } : null; };
    if (!S.vide) app.push({ id: `favoris_reponses_${A}_nav1`, owner: U.id, updated_at: iso(t), data: { e: [e(3), e(5), e(6), e(9, { r: t - 3 * H }), e(12, { r: t - 5 * H }), e(15, { r: t - 8 * H, oa: 1 }), e(18), e(22)].filter(Boolean) } });
  };
  W.fraiche = () => { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } };
  W.contexte = async ({ largeur = 390, hauteur = 844, sombre = true, echelle = 2, reduit = false } = {}) => {
    // (1er janv.) Le faux nuage garde le « clair » du passage d'avant et l'app le relit : « sombre » n'était pas jugé. L'apparence voulue y est posée aussi.
    { const m = (M.st.tables.app_data || []).find((r) => r.id === 'main'); if (m && m.data) { m.data.vinted_dark = !!sombre; m.data.vrm_apparence = sombre ? 'sombre' : 'clair'; } }
    const mobile = largeur < 700;
    const ctx = await nav.newContext(Object.assign({ viewport: { width: largeur, height: hauteur }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: reduit ? 'reduce' : 'no-preference' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: echelle } : {}));
    const s = M.ouvrir(M.USERS.get(U.email));
    await ctx.addInitScript(({ s, uid, sombre }) => { if (location.origin !== 'https://vrm.center') return;
      try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
        if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {} }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
    if (DEV) await ctx.route(/^https:\/\/vrm\.center\/(?!api\/(?!_lib\/))/, async (r) => { const u = new URL(r.request().url()); try { const x = await fetch(DEV + u.pathname + u.search, { headers: { accept: r.request().headers().accept || '*/*' } }); const h = Object.fromEntries(x.headers); delete h['content-encoding']; delete h['content-length']; await r.fulfill({ status: x.status, headers: h, body: Buffer.from(await x.arrayBuffer()) }); } catch (_) { await r.abort().catch(() => {}); } });
    await ctx.route('https://images1.vinted.net/**', (r) => { const n = Number((/fc(\d+)/.exec(r.request().url()) || [])[1] || 0); r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG(n) }); });
    await ctx.route(/https:\/\/vrm\.center\/api\/compte\?mode=favoris.*/, async (r) => {
      const req = r.request(); let corps = null; try { corps = req.postDataJSON(); } catch (_) {}
      if (W.SCENE.tenir) await W.SCENE.tenir; if (W.SCENE.panne) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"banc"}' });
      const uid = new URL(req.url()).searchParams.get('uid'), autre = uid !== A;
      if (autre && W.SCENE.autreLent) await new Promise((z) => setTimeout(z, W.SCENE.autreLent));   // (1er janv. 2027) l'essai d'un autre compte, retenu
      if (req.method() === 'POST' && corps && corps.action === 'apercu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid, apercu: { etat: 'pret', reglages: { offreMode: 'pct', pourcentage: 5, arrondi: false }, tous: autre ? (W.SCENE.autreListe || []) : W.TOUS } }) });
      if (req.method() === 'GET') { const v = vue(); if (autre) { v.jobs = []; v.auto = null; } return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid, vue: v, serveur: Date.now() }) }); }
      W.postes.push(corps);
      // (1er janv. 2027) l'interrupteur « Envoi automatique » : le faux serveur range le réglage, comme le vrai ; `SCENE.refus` : il refuse.
      if (W.SCENE.refus) return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, message: W.SCENE.refus }) });
      if (!autre && corps && corps.action === 'auto_regler' && corps.confirme === true) W.SCENE.auto = corps.reglages && corps.reglages.actif ? 'marche' : 'eteint';
      if (!autre && corps && corps.action === 'auto_stop') W.SCENE.auto = 'eteint';
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    });
    return ctx;
  };
  W.poser = (scene, n = 200) => { W.SCENE = { auto: 'marche', offres: true, ...scene }; W.TOUS = W.SCENE.vide ? [] : favoris(n, Date.now()); W.semer(); };
  W.desFavoris = (n) => favoris(n, Date.now());
  W.nouveau = () => { const m = 7, g = 17; W.TOUS = [{ id: 'neuf' + W.TOUS.length, itemId: ITEM(m), pseudo: GENS[g], titre: ARTICLES[m][0], prix: ARTICLES[m][1], offre: 56.05, envoi: 'a_envoyer', cochable: true, photo: PHOTO(m), acheteurId: QUI(g), date: new Date(Date.now() - 20000).toISOString() }, ...W.TOUS]; };
  W.ouvrir = async (ctx, chemin = '/?tab=favoris') => { const pg = await ctx.newPage(); W.erreurs = []; pg.on('pageerror', (e) => { W.erreurs.push(String(e)); if (process.env.DEBUG) console.log('   PAGEERROR', String(e).slice(0, 300)); }); await pg.goto('https://vrm.center' + chemin, { waitUntil: 'domcontentloaded', timeout: 180000 }); return pg; };
  W.attendreQue = async (pg, f, a, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { W.fraiche(); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(250); } return null; };
  W.commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});
  W.fermer = async () => { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} };
  return W;
}
module.exports = { creer, attendre, A, U, COMPTES, GENS, ARTICLES, ITEM, QUI, DIST0, DEV, MIN, H, J };
