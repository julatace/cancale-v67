// ════════════════════════════════════════════════════════════════════════════
//  TOUTES LES LECTURES COMME VINTEX (24 déc., extension 5.804.0, <lectures-page-regle>)
//
//  Julien (24 déc.) : « La moindre restriction de la part de Vinted en termes de requêtes [non], parce qu'on doit lire tout
//  comme Vintex. […] On ne doit pas subir de limites. » Mesuré (compteurs `diag` des `ext_appareil_*`, 5.790) :
//  `import_refuse_401` jusqu'à 69/jour, `lecture_profil_echec` jusqu'à 48/jour, `lecture_dressing_echec_401` jusqu'à 38/jour,
//  `import_refuse_404` jusqu'à 39/jour, `lecture_orders_sold_404`. Vintex lit TOUT depuis l'onglet vinted.fr (cookies de la
//  page, aucun `Authorization`), jamais `my_orders`, jamais depuis un service worker.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), valeurs FACTICES (dépôt public) :
//   R1. la moisson de visite : profil et dressing partent de la PAGE (accept de la page, jeton de la page, `x-anon-id` de son
//       cookie, aucun Authorization) ; `my_orders` et la liste de « Mes commandes » ne partent JAMAIS ;
//   R2. l'import : `my_orders` ne part jamais (ventes et achats « par tes messages », aucun chiffre inventé) ; son dressing
//       part de la page, sans Authorization ;
//   R3. une lecture `vintedGet` (détail d'une transaction) part de la page, même avec un jeton rangé EXPIRÉ ;
//   R4. une lecture `vintedGetCookie` part de la page (plus du worker) ;
//   R5. aucun onglet vinted.fr de ce compte ⇒ RIEN ne part (ni page, ni worker), c'est dit ;
//   R6. session de la page expirée (`access_token_web` daté) ⇒ RIEN ne part, ni lecture, ni moisson, ni écriture (R6b) ; c'est dit ;
//   R7. réserve `vrmLectureChemin: 'jeton'` : un jeton rangé expiré ne part plus ; un jeton frais part comme avant ;
//   R8. la moisson sans page ne se rabat plus sur le worker (aucune requête « fond ») ;
//   R9. sur tous les scénarios par défaut : aucune requête « fond », aucun Authorization, aucun 401/404 servi.
//  Usage : node scripts/audit-requetes-vintex.cjs [--src f] [--mutation nom] [--prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // les lectures repartiraient du worker avec le jeton rangé (l'ancien défaut)
  chemin: ["  try { return (await chrome.storage.local.get(LECTURE_CHEMIN))[LECTURE_CHEMIN] === 'jeton' ? 'jeton' : 'page'; } catch (_) { return 'page'; }",
    "  return 'jeton';"],
  // la session de la page ne serait plus regardée (401 d'avance)
  session: ["  return jetonVintedPerime(tok);\n}", "  void tok; return null;\n}"],
  // la moisson se rabattrait de nouveau sur le worker
  repli: ["  if ((await cheminLectures()) === 'page') { noterDiag('moisson_repli_fond_saute'); return false; }", ""],
  // la moisson redemanderait `my_orders`
  myorders: ["          if (incArg && incArg.cheminCmd === 'vintex') { fin[type] = 'vintex'; return null; }", ""],
  // l'import redemanderait `my_orders`
  import: ["    if ((await cheminCommandes()) === 'vintex') { ty.fini = true; ty.parBoite = true; noterDiag(`import_vintex_${nom}`); continue; }", ""],
  // la réserve enverrait un jeton expiré
  perime: ["  if (acc && acc.access_token && !absG && jetonVintedPerime(acc.access_token) === true) {", "  if (false) {"],
  // le contrôle partirait sur l'onglet qu'il regarde
  'controle-actif': ["  if (!inactif) return { saute: 'onglet-actif' };", ""],
  // un échec du contrôle n'entrerait plus dans `pl`
  'controle-pl': ["    if (ok) await panneLectureRevenue('controle_' + L.n); else await noterPanneLecture('controle_' + L.n, s || c, L.url, 1);", "    if (ok) await panneLectureRevenue('controle_' + L.n);"],
  // le contrôle partirait pendant « Tout arrêter »
  'controle-arret': ["  if (await toutArreteDepuis().catch(() => 0)) return { saute: 'tout-arrete' };", ""],
  // une écriture des favoris partirait sur une session expirée
  ecriture: ["async function vintedPageFavori(acc, adresse, corps, options = {}) {", "async function vintedPageFavori(acc, adresse, corps, options = {}) { const sessionPagePerimee = async () => null;"],
  // la page n'enverrait plus son `x-anon-id`
  anon: ["        if (anon) h['x-anon-id'] = anon;\n        if (enPlus", "        void anon;\n        if (enPlus"],
};
function arg(nom) { const i = process.argv.indexOf(nom); return i >= 0 ? process.argv[i + 1] : ''; }
function source() {
  const src = cheminSource();
  const nom = arg('--mutation');
  if (!nom) return { src, mutation: '' };
  const m = MUTATIONS[nom];
  if (!m) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  const n = s.split(m[0]).length - 1;
  if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
  s = s.replace(m[0], m[1]);
  const f = path.join(os.tmpdir(), `vrm-mut-reqvintex-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    const extra = arg('--src') ? ['--src', arg('--src')] : [];
    try { execFileSync(process.execPath, [__filename, '--mutation', nom, ...extra], { stdio: 'pipe', timeout: 240000 }); } catch (e) { code = e.status || 1; }
    console.log(`${code ? '✅ rouge' : '❌ VERT'} sous la mutation « ${nom} »`);
    if (code) rouges++;
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
const { src: SRC, mutation } = source();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Valeurs FACTICES ──
const UID = '424242', PID = 990001;
const AVANT = '2026-11-22T10:00:00.000Z';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (expS) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ account_id: Number(UID), exp: expS })}.signature-banc`;
const maintenantS = () => Math.floor(Date.now() / 1000);
// Le jeton envoyé en `Authorization` est-il expiré (comme Vinted le juge : son `exp`) ?
const bearerPerime = (v) => { try { const p = JSON.parse(Buffer.from(String(v || '').replace(/^Bearer\s+/i, '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()); return Number(p.exp) * 1000 < Date.now(); } catch (_) { return true; } };
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });
const TOUS_SERVIS = [];   // chaque requête servie (pour R9)

// etat : { onglet: bool (défaut vrai), cookie: 'frais'|'perime'|null, chemin: 'page'|'jeton', jetonRange: 'frais'|'perime' }
function monter(etat = {}) {
  const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } } };
  const vinted = (r) => {
    TOUS_SERVIS.push(r);
    const ch = r.chemin;
    // Le faux Vinted refuse comme le vrai : un `Authorization` au jeton expiré ⇒ 401 ; `my_orders` ⇒ 404.
    const auth = Object.keys(r.entetes || {}).find((k) => /^authorization$/i.test(k));
    if (auth && bearerPerime(r.entetes[auth])) return { status: 401, body: { code: 'invalid_authentication_token' } };
    if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
    if (/\/escrow-orders\//.test(ch)) return { status: 403, body: { code: 'ACCESS_DENIED' } };
    if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [article(1)], pagination: { total_entries: 1, total_pages: 1 } } };
    if (/\/api\/v2\/transactions\/\d+$/.test(ch)) return { status: 200, body: { transaction: { id: 7101, status: 450 } } };
    if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
    if (/\/messaging\/main\/inbox/.test(ch)) return { status: 200, body: { conversations: [] } };
    if (/\/inbox-notifications\/v1\/notifications/.test(ch)) return etat.cloche404 ? { status: 404, body: {} } : { status: 200, body: { notifications: [] } };
    return { status: 404, body: {} };
  };
  const store = Object.assign({ __cmdVintex: true }, etat.store || {});
  if (etat.chemin !== 'jeton') store.__lecturesPage = true; else store.vrmLectureChemin = 'jeton';
  const jetonRange = etat.jetonRange === 'perime' ? jwt(maintenantS() - 3600) : jwt(maintenantS() + 3600);
  const onglets = etat.onglet === false ? [] : [{ id: 7, url: `https://www.vinted.fr/member/${PID}`, status: 'complete', active: etat.ongletActif !== false, windowId: 1 }];
  const f = faireFond({ src: SRC, lignes, connecte: UID, store, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: jetonRange }], onglets, vinted });
  // Le cookie de session de la page (`access_token_web`) : frais, expiré, ou absent (pas su).
  const cookieVal = etat.cookie === 'perime' ? jwt(maintenantS() - 600) : etat.cookie === 'frais' ? jwt(maintenantS() + 3600) : null;
  f.ctx.chrome.cookies.get = (o, cb) => { const v = o && o.name === 'access_token_web' && cookieVal ? { value: cookieVal } : null; if (typeof cb === 'function') { cb(v); return undefined; } return Promise.resolve(v); };
  // Le document de la page : son cookie `anon_id` (la page l'envoie en `x-anon-id`).
  f.ctx.document = { cookie: 'anon_id=anon-banc-1', querySelector: () => null, scripts: [] };
  f.ctx.setTimeout = ((st) => (fn, ms) => st(fn, (ms || 0) >= 1000 ? 5 : Math.min(ms || 0, 2)))(setTimeout);
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  f.ctx.compteConnecte = async () => UID;
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  const vus = () => f.j.vinted;
  const fond = () => vus().filter((x) => x.origine !== 'page');
  const avecAuth = () => vus().filter((x) => Object.keys(x.entetes || {}).some((k) => /^authorization$/i.test(k)));
  const passage = async () => { await f.ctx.runActiveUnPassage(); await attendre(80); };
  const acc = { vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: jetonRange };
  return { f, vus, fond, avecAuth, passage, acc };
}
const h = (x) => (x && x.entetes) || {};
const pageForme = (x) => x.origine === 'page' && h(x).accept === 'application/json, text/plain, */*' && !Object.keys(h(x)).some((k) => /^authorization$/i.test(k));

(async () => {
  console.log('\nR1. La moisson de visite part de la page, comme Vintex ; `my_orders` ne part jamais');
  await essaie('R1', async () => {
    const m = monter({ cookie: 'frais' });
    await m.passage();
    const lec = m.vus().filter((x) => /\/api\/v2\/(users\/current|wardrobe)/.test(x.chemin));
    dit(lec.length >= 2 && lec.every(pageForme), 'R1 profil et dressing : depuis la page, accept de la page, aucun Authorization', JSON.stringify(lec.map((x) => [x.origine, x.chemin, Object.keys(h(x))])));
    dit(lec.every((x) => h(x)['x-anon-id'] === 'anon-banc-1'), 'R1 le x-anon-id de SA page part avec chaque lecture', JSON.stringify(lec.map((x) => h(x)['x-anon-id'])));
    dit(!m.vus().some((x) => /\/api\/v2\/my_orders|\/escrow-orders\//.test(x.chemin)), 'R1 ni `my_orders` ni la liste de « Mes commandes »', JSON.stringify(m.vus().map((x) => x.chemin)));
  });

  console.log('\nR2. L\'import : `my_orders` ne part jamais, ventes et achats « par tes messages »');
  await essaie('R2', async () => {
    const m = monter({ cookie: 'frais' });
    await m.f.ctx.importerHistorique(UID, { force: true });
    await attendre(50);
    dit(!m.vus().some((x) => /\/api\/v2\/my_orders/.test(x.chemin)), 'R2 aucune requête `my_orders`', JSON.stringify(m.vus().map((x) => x.chemin)));
    const st = ((m.f.store.vrmImport || {})[UID]) || {};
    dit(!!(st.sold && st.sold.parBoite && st.purchased && st.purchased.parBoite), 'R2 ventes et achats marqués « par tes messages » (aucun chiffre lu inventé)', JSON.stringify({ sold: st.sold, purchased: st.purchased }));
    const pub = (m.f.lignes[`import_vinted_${UID}`] || {}).data || null;
    dit(!pub || (pub.ventes && pub.ventes.parBoite), 'R2 la ligne publiée le dit à l’app (`parBoite`)', JSON.stringify(pub && pub.ventes));
    dit(m.avecAuth().length === 0 && m.fond().length === 0, 'R2 rien depuis le worker, aucun Authorization', JSON.stringify(m.fond().map((x) => x.chemin)));
  });

  console.log('\nR3. Une lecture `vintedGet` part de la page, même avec un jeton rangé expiré');
  await essaie('R3', async () => {
    const m = monter({ cookie: 'frais', jetonRange: 'perime' });
    const r = await m.f.ctx.vintedGet(m.acc, '/api/v2/transactions/7101');
    const x = m.vus().slice(-1)[0] || {};
    dit(m.vus().length === 1 && pageForme(x) && /^\/api\/v2\/transactions\/7101$/.test(x.chemin), 'R3 le détail part de la page, sans Authorization', JSON.stringify(m.vus().map((y) => [y.origine, y.chemin, Object.keys(h(y))])));
    dit(r && r.ok && r.status === 200, 'R3 lu (200)', JSON.stringify(r && { status: r.status, ok: r.ok }));
    dit(h(x)['x-anon-id'] === 'anon-banc-1', 'R3 le x-anon-id de SA page part (comme la page et Vintex)', JSON.stringify(h(x)));
  });

  console.log('\nR4. Une lecture `vintedGetCookie` part de la page (plus du worker)');
  await essaie('R4', async () => {
    const m = monter({ cookie: 'frais' });
    const r = await m.f.ctx.vintedGetCookie('www.vinted.fr', '/api/v2/users/current');
    dit(m.vus().length === 1 && pageForme(m.vus()[0]), 'R4 depuis la page, accept de la page, aucun Authorization', JSON.stringify(m.vus().map((y) => [y.origine, y.chemin, Object.keys(h(y))])));
    dit(r && r.ok, 'R4 lu', JSON.stringify(r && r.status));
  });

  console.log('\nR5. Aucun onglet vinted.fr de ce compte : rien ne part');
  await essaie('R5', async () => {
    const m = monter({ onglet: false, cookie: 'frais' });
    const r = await m.f.ctx.vintedGet(m.acc, '/api/v2/transactions/7101');
    dit(m.vus().length === 0, 'R5 aucune requête (ni page, ni worker)', JSON.stringify(m.vus().map((y) => [y.origine, y.chemin])));
    dit(r && !r.ok && (r.sansPage || r.rienParti), 'R5 la raison est rendue (sans page)', JSON.stringify(r));
  });

  console.log('\nR6. Session de la page expirée : rien ne part, c’est dit');
  await essaie('R6', async () => {
    const m = monter({ cookie: 'perime' });
    const r = await m.f.ctx.vintedGet(m.acc, '/api/v2/transactions/7101');
    dit(m.vus().length === 0, 'R6 la lecture ne part pas (401 assuré)', JSON.stringify(m.vus().map((y) => [y.origine, y.chemin])));
    dit(r && r.sessionPerimee === true && r.rienParti === true && /session vinted\.fr/i.test(String(r.raison || '')), 'R6 la cause est dite (session à renouveler)', JSON.stringify(r));
    await m.passage();
    dit(m.vus().length === 0, 'R6 la moisson ne part pas non plus', JSON.stringify(m.vus().map((y) => [y.origine, y.chemin])));
    dit(m.f.j.diags.some((d) => /^lecture_session_perimee_/.test(d)), 'R6 noté (lecture_session_perimee_*)', JSON.stringify(m.f.j.diags.filter((d) => /session/.test(d))));
    dit(!(m.f.store.vrmPauseVinted || {}).jusqua, 'R6 aucune pause posée', JSON.stringify(m.f.store.vrmPauseVinted));
  });

  console.log('\nR6b. Session de la page expirée : une écriture de la page (favori) ne part pas non plus');
  await essaie('R6b', async () => {
    const m = monter({ cookie: 'perime' });
    const r = await m.f.ctx.vintedPageFavori(m.acc, 'https://api.vinted.fr/messaging/main/inquiries', { item_ids: [1], receiver_id: 2 }, {});
    dit(m.vus().length === 0 && r && r.sessionPerimee === true && r.rienParti === true, 'R6b rien ne part, la cause est dite', JSON.stringify({ vus: m.vus().map((y) => [y.origine, y.chemin]), r }));
  });

  console.log('\nR7. Réserve « jeton » : un jeton rangé expiré ne part plus ; un jeton frais part comme avant');
  await essaie('R7', async () => {
    const m = monter({ chemin: 'jeton', jetonRange: 'perime' });
    const r = await m.f.ctx.vintedGet(m.acc, '/api/v2/transactions/7101');
    dit(m.vus().length === 0 && r && r.sessionPerimee === true, 'R7 jeton expiré (et cookie pas plus frais) : rien ne part, c’est dit', JSON.stringify({ vus: m.vus().map((y) => [y.origine, y.chemin]), r }));
    const m2 = monter({ chemin: 'jeton', jetonRange: 'frais' });
    const r2 = await m2.f.ctx.vintedGet(m2.acc, '/api/v2/transactions/7101');
    dit(m2.vus().length === 1 && m2.vus()[0].origine === 'fond' && r2 && r2.ok, 'R7 jeton frais : la réserve lit comme avant (worker)', JSON.stringify(m2.vus().map((y) => [y.origine, y.chemin])));
  });

  console.log('\nR8. La moisson sans page ne se rabat plus sur le worker');
  await essaie('R8', async () => {
    const m = monter({ onglet: false, cookie: 'frais' });
    let replis = 0; const vrai = m.f.ctx.activeFetchActiveAccount;
    m.f.ctx.activeFetchActiveAccount = async (...a) => { replis++; return vrai(...a); };
    await m.passage();
    dit(m.fond().length === 0, 'R8 aucune requête depuis le worker', JSON.stringify(m.fond().map((y) => [y.origine, y.chemin])));
    dit(replis === 0, `R8 le repli de la moisson par le worker n’est pas lancé (${replis})`);
  });

  console.log('\nR10. Le contrôle des lectures (`controlelectures`) : après la mise à jour, chaque lecture une fois, depuis la page');
  const DU = { __controle: true, vrmControleDu: Date.now() - 60000, vrmCmdConnus: { [`${UID}_orders_sold`]: { complet: false, etats: { 7101: 'completed|450' } } } };
  await essaie('R10', async () => {
    const m = monter({ cookie: 'frais', ongletActif: false, store: DU });
    m.f.ctx.reserveLectures = async () => 0;   // aucun autre lecteur n'attend dans l'heure
    const r = await m.f.ctx.controleLecturesTick('alarme');
    const ch = m.vus().map((x) => x.chemin);
    dit(r && r.total === 6 && r.ok === 6, `R10 6 lectures essayées, 6 marchent (${r && r.ok}/${r && r.total})`, JSON.stringify(r && r.res));
    dit(m.vus().length === 6 && m.vus().every((x) => x.origine === 'page' && !Object.keys(h(x)).some((k) => /^authorization$/i.test(k))), 'R10 une requête par lecture, toutes depuis la page, aucun Authorization', JSON.stringify(m.vus().map((x) => [x.origine, x.chemin])));
    dit(['/api/v2/users/current', '/api/v2/wardrobe/', '/messaging/main/inbox', '/api/v2/wallet/invoices/current', '/inbox-notifications/v1/notifications', '/api/v2/transactions/7101'].every((c) => ch.some((x) => x.includes(c))), 'R10 profil, annonces, messages, porte-monnaie, cloche, détail', JSON.stringify(ch));
    dit(!!(m.f.store.vrmControleLectures && m.f.store.vrmControleLectures.total === 6) && m.f.store.vrmControleDu === undefined, 'R10 résultat rangé, la demande de l’installation levée', JSON.stringify({ du: m.f.store.vrmControleDu }));
    const e = await m.f.envoyer({ from: 'cancale-popup', action: 'controleLectures' });
    dit(e && e.ok && e.controle && e.controle.ok === 6, 'R10 la fenêtre de l’extension le lit (« N lectures sur M marchent »)', JSON.stringify(e && e.controle && { ok: e.controle.ok, total: e.controle.total }));
    const n0 = m.vus().length;
    const r2 = await m.f.ctx.controleLecturesTick('alarme');
    dit(r2 && r2.saute === 'pas-encore' && m.vus().length === n0, 'R10 une fois par jour : le passage suivant ne relit rien', JSON.stringify(r2));
  });
  await essaie('R10b', async () => {
    const m = monter({ cookie: 'frais', ongletActif: false, cloche404: true, store: DU });
    m.f.ctx.reserveLectures = async () => 0;
    const r = await m.f.ctx.controleLecturesTick('alarme');
    dit(r && r.ok === 5 && r.total === 6, `R10b une lecture refusée : 5 sur 6 (${r && r.ok}/${r && r.total})`, JSON.stringify(r && r.res));
    const pl = m.f.ctx.pannesPourFiche(m.f.store.vrmPannesLecture || {});
    dit(Array.isArray(pl) && pl.some((x) => x.c === 'controle_cloche' && x.s === '404'), 'R10b l’échec entre dans `pl` (fiche du navigateur), avec son code', JSON.stringify(pl));
  });
  await essaie('R10d', async () => {
    const m = monter({ cookie: 'frais', ongletActif: false, store: DU });
    const r = await m.f.ctx.controleLecturesTick('alarme');   // la réserve des autres lecteurs (argent, colis) est entière : pas sue
    const n1 = m.vus().length;
    dit(r && r.saute === 'garde' && n1 < 6, `R10d le budget gardé pour l’argent et les colis l’arrête (${n1} lue(s))`, JSON.stringify(r));
    m.f.ctx.reserveLectures = async () => 0;
    const r2 = await m.f.ctx.controleLecturesTick('alarme');
    const ch = m.vus().map((x) => x.chemin);
    dit(r2 && r2.total === 6 && m.vus().length === 6 && new Set(ch).size === 6, `R10d il reprend où il s’était arrêté : chaque lecture une seule fois (${m.vus().length})`, JSON.stringify({ r2: r2 && { ok: r2.ok, total: r2.total, saute: r2.saute }, ch }));
  });
  await essaie('R10c', async () => {
    const m = monter({ cookie: 'frais', ongletActif: true, store: DU });
    const r = await m.f.ctx.controleLecturesTick('alarme');
    dit(r && r.saute === 'onglet-actif' && m.vus().length === 0, 'R10c onglet regardé par lui : rien ne part', JSON.stringify(r));
    const m2 = monter({ cookie: 'frais', ongletActif: false, store: Object.assign({ vrmToutArrete: { on: true, at: Date.now() - 1000 } }, DU) });
    const r2 = await m2.f.ctx.controleLecturesTick('alarme');
    dit(r2 && r2.saute === 'tout-arrete' && m2.vus().length === 0, 'R10c « Tout arrêter » : rien ne part', JSON.stringify(r2));
    const m3 = monter({ cookie: 'frais', ongletActif: false, store: Object.assign({ vrmPauseVinted: { jusqua: Date.now() + 600000, statut: 429, depuis: Date.now(), niveau: 1 } }, DU) });
    const r3 = await m3.f.ctx.controleLecturesTick('alarme');
    dit(r3 && r3.saute === 'pause' && m3.vus().length === 0, 'R10c pause de Vinted : rien ne part', JSON.stringify(r3));
    const m4 = monter({ cookie: 'perime', ongletActif: false, store: DU });
    const r4 = await m4.f.ctx.controleLecturesTick('alarme');
    dit(r4 && r4.saute === 'session' && m4.vus().length === 0, 'R10c session de page expirée : rien ne part', JSON.stringify(r4));
  });

  console.log('\nR9. Tous les scénarios par défaut : aucune requête « fond », aucun Authorization, aucun refus servi');
  {
    // Les requêtes de la réserve « jeton frais » (R7) sont les seules permises depuis le worker.
    const horsReserve = TOUS_SERVIS.filter((r) => r.origine !== 'page' && !/^\/api\/v2\/transactions\/7101$/.test(r.chemin));
    dit(horsReserve.length === 0, 'R9 aucune requête depuis le worker (hors réserve « jeton » de R7)', JSON.stringify(horsReserve.map((y) => [y.origine, y.chemin])));
    const refus = TOUS_SERVIS.filter((r) => /my_orders|escrow-orders/.test(r.chemin) || Object.keys(r.entetes || {}).some((k) => /^authorization$/i.test(k) && bearerPerime(r.entetes[k])));
    dit(refus.length === 0, 'R9 aucune requête que Vinted refuserait (my_orders 404, liste 403, jeton expiré 401)', JSON.stringify(refus.map((y) => [y.origine, y.chemin])));
  }

  console.log(`\n${ok} vérifiés, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
