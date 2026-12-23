#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « QUE TU SOIS SÛR QUE L'EXTENSION CAPTE BIEN TOUT » (Julien, 22 déc.) —
//  LE TABLEAU DE COUVERTURE DE LA CAPTURE, tenu par un contrôle.
//
//  1. LE TABLEAU : pour chaque donnée que VRM promet, les audits qui EXÉCUTENT
//     le vrai `background.js` (`_fond-vm.cjs`) avec la forme des réponses de
//     Vinted. Le contrôle vérifie que chaque audit nommé existe ENCORE et
//     exécute bien le fond (un tableau qui ment est pire qu'absent).
//     `--lancer` les exécute tous et rend leur verdict.
//  2. LES TROUS COMBLÉS ICI (le vrai fond, données inventées) :
//     A. vues, favoris PAR ANNONCE, annonces masquées, prix `{ amount }` :
//        gardés dans la ligne du dressing après l'allègement (`articleMaigre`) ;
//     B. même titre ×50 : 50 annonces rangées, 50 identifiants (jamais fondues
//        par le titre, §5) ;
//     C. une liste VIDE ne remplace jamais un dressing rangé (§4.1) ;
//     D. session Vinted expirée (401 sur la boîte) : rien écrit, rien conclu ;
//     E. connexion coupée pendant une lecture déclenchée : le déclencheur reste ;
//     F. service worker tué : un nouveau fond (même `chrome.storage.local`)
//        reprend le déclencheur et le lit une fois (§4.9) ;
//     G. deux comptes : le déclencheur du compte A n'est jamais lu quand
//        l'onglet est au compte B.
//  Usage : node scripts/audit-capture-couverture.cjs [--src bg.js] [--mutation nom | --prouve] [--lancer]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync, spawnSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

// ── 1. LE TABLEAU ────────────────────────────────────────────────────────────
// état : 'couverte' (le chemin de l'extension exécuté, forme fidèle, mutations prouvées dans l'audit) ·
//        'partielle' (exécuté, mais une partie n'est jugée que par lecture du code ou sans mutation).
const TABLEAU = [
  { donnee: 'Dressing complet, plusieurs pages, jusqu’au bout', etat: 'couverte', audits: ['dressing-jusqu-au-bout', 'moisson-dressing', 'pagination-ext-ordre', 'enligne'] },
  { donnee: 'Ventes et achats, avec l’historique', etat: 'couverte', audits: ['commandes-boite', 'commandes-nouvelle-liste', 'lecture-incrementale', 'ventes-fusion'] },
  { donnee: 'Transactions et états de commande', etat: 'couverte', audits: ['commande-etat', 'statut-commandes', 'preuve-vente', 'commandes-boite'] },
  { donnee: 'Bordereaux', etat: 'couverte', audits: ['robot-bordereau-capte', 'lecture-evenement'] },
  { donnee: 'Codes de retrait', etat: 'couverte', audits: ['codes-retrait', 'code-retrait-page', 'lecture-evenement'] },
  { donnee: 'Conversations et messages', etat: 'couverte', audits: ['inbox-fusion', 'messagerie-vintex', 'ordinateur-serveur'] },
  { donnee: 'Offres reçues', etat: 'couverte', audits: ['moteur-offres', 'moteur-offres-gardes', 'offres-partout'] },
  { donnee: 'Favoris par annonce (nombre)', etat: 'couverte', audits: ['capture-couverture', 'ext-5428'] },
  { donnee: 'Vues par annonce', etat: 'couverte', audits: ['capture-couverture', 'ext-5428'] },
  { donnee: 'Annonces masquées (is_hidden)', etat: 'couverte', audits: ['capture-couverture', 'enligne', 'cloud-annonces'] },
  { donnee: 'Porte-monnaie et versements', etat: 'couverte', audits: ['lecture-evenement', 'versement-releve', 'versements-auto'] },
  { donnee: 'Comptes multiples', etat: 'couverte', audits: ['dressing-jusqu-au-bout', 'securite-comptes', 'compte-ajoute', 'capture-couverture'] },
  { donnee: 'Kops', etat: 'couverte', audits: ['kops-capte', 'kops-tout-capter', 'kops-etats'] },
  { donnee: 'V-Tools', etat: 'partielle', audits: ['vtools-capte', 'vtools-souk'], note: 'capté par identité ; les états de V-Tools ne sont jugés que sur des formes vues, sans mutation de chaque champ' },
  { donnee: 'Leboncoin (propriétaire)', etat: 'couverte', audits: ['capture-vc-lbc', 'lbc-transactions-fond', 'lbc-relecture-fond'] },
  { donnee: 'Vestiaire (propriétaire)', etat: 'couverte', audits: ['capture-vc-lbc', 'vc-ventes-lecture', 'vestiaire-tout'] },
];
const PIEGES = [
  { piege: 'Session Vinted expirée', audits: ['capture-couverture', 'sans-session-envoi', 'extension-oauth'] },
  { piege: '429 / 403 (pause posée)', audits: ['frein-vinted', 'commandes-boite', 'lecture-evenement', 'dressing-jusqu-au-bout'] },
  { piege: 'Captcha (arrêt)', audits: ['extension-captcha', 'compte-bloque'] },
  { piege: 'Page à moitié chargée / capture partielle', audits: ['dressing-jusqu-au-bout', 'garde-fous-capture', 'capte-tout'] },
  { piege: 'Liste vide (jamais une réponse)', audits: ['capture-couverture', 'garde-fous-capture', 'moisson-dressing'] },
  { piege: 'Deux onglets', audits: ['onglet-travail-tenu', 'favoris-un-onglet-vintex', 'commandes-nouvelle-liste'] },
  { piege: 'Deux comptes', audits: ['dressing-jusqu-au-bout', 'securite-comptes', 'capture-couverture'] },
  { piege: 'Service worker tué au milieu (§4.9)', audits: ['dressing-jusqu-au-bout', 'aussi-file-coupee', 'capture-couverture'] },
  { piege: 'Connexion coupée', audits: ['capture-couverture', 'compte-relie-push', 'favoris-revue'] },
  { piege: '1 000+ annonces', audits: ['dressing-jusqu-au-bout'] },
  { piege: 'Même titre ×50 (identité, §5)', audits: ['capture-couverture', 'favoris-identite', 'identite'] },
];

const MUTATIONS = {
  vues: [[`  'view_count','favourite_count','favourites_count','created_at_ts',`, `  'favourite_count','favourites_count','created_at_ts',`]],
  favoris: [[`  'view_count','favourite_count','favourites_count','created_at_ts',`, `  'view_count','created_at_ts',`]],
  masquee: [[`  'is_closed','is_hidden','is_draft','item_closing_action','is_reserved',`, `  'is_closed','is_draft','item_closing_action','is_reserved',`]],
  // le déclencheur est lu au nom de n'importe quel compte connu (plus celui de l'onglet)
  compte: [[`  if (!uid || !m[String(uid)]) return { saute: uid ? 'rien' : 'compte' };`, `  if (!uid) return { saute: 'compte' };\n  if (!m[String(uid)]) uid = Object.keys(m)[0];`]],
  // le déclencheur est effacé avant la lecture (un fond tué le perd)
  tue: [[`  e[k].essai = t0;\n  await ecrire();`, `  e[k].essai = t0;\n  delete e[k]; await ecrire(); e[k] = { at: t0, essai: t0 };`]],
};

function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-couv-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} });
  return { src: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    if (code !== 0) rouges++;
    console.log(`${code !== 0 ? '✅' : '❌'} mutation « ${nom} » ${code !== 0 ? 'passe au rouge' : 'reste VERTE (le contrôle ne la voit pas)'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

const UID = '424242', UID_B = '515151', PID = 990001;
const T0 = Date.now(), MIN = 60000, H = 3600000;
const iso = (ms) => new Date(ms).toISOString();
const article = (id, x = {}) => Object.assign({ id, title: 'Nike Air Max 90 — 42', price: { amount: '55.0', currency_code: 'EUR' }, brand: 'Nike', size: '42', status: 'Très bon état',
  user_id: PID, view_count: 17, favourite_count: 4, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor((T0 - 5 * 86400000) / 1000),
  photos: [{ id: 1, url: 'https://images1.vinted.net/t/x/f800/' + id }, { id: 2, url: 'https://images1.vinted.net/t/x/f800/' + id + 'b' }] }, x);

function fond({ lignes = {}, store = {}, vinted, connecte = UID, comptes } = {}) {
  const f = faireFond({ src: SRC, lignes, store, connecte,
    comptes: comptes || [{ vinted_user_id: UID, login: 'compte_a', domain: 'www.vinted.fr', access_token: 'jeton' }, { vinted_user_id: UID_B, login: 'compte_b', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }], vinted: vinted || (() => ({ status: 404, body: {} })) });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  return f;
}
const walletOk = (solde) => (r) => (/wallet\/invoices\/current/.test(r.chemin) ? { status: 200, body: { main: { amount: solde, currency_code: 'EUR' }, escrow: { amount: '0.0', currency_code: 'EUR' } } } : { status: 404, body: {} });
const pend = (uid) => ({ vrmDeclencheurs: { [uid]: { argent: { at: T0 - MIN, tx: '7001', essai: 0 } } } });
const billing = (uid) => ({ [`harvest_${uid}_billing`]: { type: 'billing', uid, capturedAt: iso(T0 - H), payload: { main: { amount: '100.0', currency_code: 'EUR' } } } });
const solde = (f, uid) => { const b = f.lignes[`harvest_${uid}_billing`]; return b && b.payload && b.payload.main && b.payload.main.amount; };
const lectWallet = (f) => f.j.vinted.filter((x) => /wallet/.test(x.chemin)).length;

(async () => {
  console.log('\n── 1. Le tableau de couverture (chaque audit nommé existe et exécute le vrai fond)');
  const lire = (nom) => { try { return fs.readFileSync(path.join(__dirname, `audit-${nom}.cjs`), 'utf8'); } catch (_) { return null; } };
  const tous = new Set();
  for (const l of TABLEAU.concat(PIEGES)) {
    for (const a of l.audits) {
      tous.add(a);
      const s = lire(a);
      const execute = !!s && (/_fond-vm|faireFond/.test(s) || /inject\.js|runInContext/.test(s) || a === 'identite');
      dit(!!s && execute, `${l.donnee || l.piege} ← audit-${a}${s ? '' : ' (ABSENT)'}`, s ? 'n’exécute pas le fond' : 'fichier absent');
    }
  }
  console.log('\n     donnée → état');
  for (const l of TABLEAU) console.log(`     ${l.etat === 'couverte' ? '●' : '◐'} ${l.donnee} — ${l.etat}${l.note ? ' (' + l.note + ')' : ''}`);

  console.log('\n── 2A. Vues, favoris par annonce, masquées, prix `{amount}` gardés dans la ligne du dressing');
  await essaie('A', async () => {
    const f = fond({});
    const items = [article(4001), article(4002, { is_hidden: true, view_count: 0, favourite_count: 0 }), article(4003, { view_count: 250, favourite_count: 31 })];
    const r = await f.ctx.storeHarvestRow(UID, 'listings', { items, pagination: { current_page: 1, total_pages: 1, total_entries: 3 } }, 'www.vinted.fr', { complet: true });
    const l = ((f.lignes[`harvest_${UID}_listings`] || {}).payload || {}).items || [];
    const par = Object.fromEntries(l.map((x) => [String(x.id), x]));
    dit(r === 'ecrit' && l.length === 3, 'A. le dressing est rangé (3 annonces)', `${r}, ${l.length}`);
    dit(par['4003'] && par['4003'].view_count === 250 && par['4001'].view_count === 17 && par['4002'].view_count === 0, 'A. les VUES de chaque annonce sont gardées (0 compris)', JSON.stringify(l.map((x) => x.view_count)));
    dit(par['4003'] && par['4003'].favourite_count === 31 && par['4002'].favourite_count === 0, 'A. les FAVORIS de chaque annonce sont gardés (0 compris)', JSON.stringify(l.map((x) => x.favourite_count)));
    dit(par['4002'] && par['4002'].is_hidden === true && par['4001'].is_hidden === false, 'A. l’annonce MASQUÉE le reste (is_hidden gardé)', JSON.stringify(l.map((x) => x.is_hidden)));
    dit(l.every((x) => x.price && x.price.amount === '55.0' && x.price.currency_code === 'EUR'), 'A. le prix reste un OBJET `{ amount, currency_code }`', JSON.stringify(l[0] && l[0].price));
    dit(l.every((x) => x.nPhotos === 2), 'A. le nombre de photos est gardé', JSON.stringify(l.map((x) => x.nPhotos)));
  });

  console.log('\n── 2B. Même titre ×50 : 50 annonces, 50 identifiants');
  await essaie('B', async () => {
    const f = fond({});
    const items = Array.from({ length: 50 }, (_, i) => article(5000 + i));
    await f.ctx.storeHarvestRow(UID, 'listings', { items, pagination: { current_page: 1, total_pages: 1, total_entries: 50 } }, 'www.vinted.fr', { complet: true });
    const l = ((f.lignes[`harvest_${UID}_listings`] || {}).payload || {}).items || [];
    dit(l.length === 50 && new Set(l.map((x) => String(x.id))).size === 50, 'B. 50 annonces au même titre restent 50 (aucune fondue par ressemblance)', String(l.length));
  });

  console.log('\n── 2C. Une liste VIDE ne remplace jamais un dressing rangé');
  await essaie('C', async () => {
    const avant = Array.from({ length: 30 }, (_, i) => article(6000 + i));
    const f = fond({ lignes: { [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: iso(T0 - H), nItems: 30, payload: { items: avant, pagination: { total_entries: 30, total_pages: 1 } } } } });
    await f.ctx.storeHarvestRow(UID, 'listings', { items: [], pagination: { current_page: 1, total_pages: 1, total_entries: 30 } }, 'www.vinted.fr');
    const l = ((f.lignes[`harvest_${UID}_listings`] || {}).payload || {}).items || [];
    dit(l.length === 30, 'C. une réponse vide (session, page pas chargée) laisse les 30 annonces', String(l.length));
    await f.ctx.storeHarvestRow(UID, 'listings', { items: avant.slice(0, 5), pagination: { current_page: 1, total_pages: 1, total_entries: 30 } }, 'www.vinted.fr');
    const l2 = ((f.lignes[`harvest_${UID}_listings`] || {}).payload || {}).items || [];
    dit(l2.length === 30, 'C. une page PARTIELLE (5 sur 30) n’écrase pas la capture complète', String(l2.length));
  });

  console.log('\n── 2D. Session Vinted expirée (401 sur la boîte) : rien écrit, rien conclu');
  await essaie('D', async () => {
    const f = fond({ store: { vrmCmdAbsente: { sold: { at: T0 - H, st: 404 }, purchased: { at: T0 - H, st: 404 } } },
      lignes: { [`harvest_${UID}_orders_sold`]: { type: 'orders_sold', uid: UID, capturedAt: iso(T0 - H), payload: { my_orders: [{ transaction_id: 7001, title: 'x', status: 'Commande livrée ! ' }] } } },
      vinted: (r) => (/inbox|conversations|transactions/.test(r.chemin) ? { status: 401, body: { code: 100, message: 'invalid_authentication_token' } } : /users\/current/.test(r.chemin) ? { status: 401, body: {} } : { status: 404, body: {} }) });
    await f.ctx.commandesBoiteTick('banc');
    dit(f.j.vinted.some((x) => /inbox/.test(x.chemin)), 'D. la boîte a bien été demandée (le 401 est vu)', JSON.stringify(f.j.vinted.map((x) => x.chemin)));
    const v = ((f.lignes[`harvest_${UID}_orders_sold`] || {}).payload || {}).my_orders || [];
    dit(v.length === 1 && f.lignes[`harvest_${UID}_orders_sold`].capturedAt === iso(T0 - H), 'D. les ventes rangées restent, la date de lecture ne bouge pas (jamais « à jour »)', `${v.length}, ${f.lignes[`harvest_${UID}_orders_sold`].capturedAt}`);
    dit(!f.lignes[`harvest_${UID}_inbox`], 'D. aucune boîte vide rangée à la place');
    dit(!(f.store.vrmVeilleBoiteOk && f.store.vrmVeilleBoiteOk[UID]), 'D. la veille n’est PAS dite « répond » (le filet de la moisson reste armé)', JSON.stringify(f.store.vrmVeilleBoiteOk || null));
  });

  console.log('\n── 2E. Connexion coupée pendant une lecture déclenchée : le déclencheur reste');
  await essaie('E', async () => {
    let coupe = true;
    const f = fond({ lignes: billing(UID), store: pend(UID), vinted: (r) => (coupe ? { status: 0, body: '' } : walletOk('180.0')(r)) });
    const fe = f.ctx.fetch; f.ctx.fetch = async (u, o) => { if (coupe && /vinted\.fr|^\//.test(String(u))) throw new TypeError('Failed to fetch'); return fe(u, o); };
    await f.ctx.declencheursTick();
    dit(solde(f, UID) === '100.0' && !!(f.store.vrmDeclencheurs[UID] || {}).argent, 'E. réseau coupé : solde intact, déclencheur gardé', JSON.stringify(f.store.vrmDeclencheurs));
    coupe = false; f.ctx.__decalage = 3 * MIN;
    await f.ctx.declencheursTick();
    dit(solde(f, UID) === '180.0' && !(f.store.vrmDeclencheurs[UID] || {}).argent, 'E. réseau revenu : lu, rangé, effacé', `${solde(f, UID)} ${JSON.stringify(f.store.vrmDeclencheurs)}`);
  });

  console.log('\n── 2F. Service worker tué au milieu : un nouveau fond reprend le déclencheur (§4.9)');
  await essaie('F', async () => {
    const store = pend(UID);
    const f1 = fond({ lignes: billing(UID), store, vinted: () => new Promise(() => {}) });   // la lecture ne revient jamais : le fond meurt
    f1.ctx.declencheursTick(); await new Promise((r) => setTimeout(r, 120));
    const garde = JSON.parse(JSON.stringify(f1.store));
    dit(!!(garde.vrmDeclencheurs && garde.vrmDeclencheurs[UID] && garde.vrmDeclencheurs[UID].argent), 'F. le déclencheur est encore dans chrome.storage.local quand le fond meurt', JSON.stringify(garde.vrmDeclencheurs || null));
    const f2 = fond({ lignes: billing(UID), store: garde, vinted: walletOk('190.0') });
    f2.ctx.__decalage = 3 * MIN;
    await f2.ctx.declencheursTick();
    dit(solde(f2, UID) === '190.0' && lectWallet(f2) === 1, 'F. le fond redémarré le lit UNE fois (pas de rafale), le solde est rangé', `${solde(f2, UID)}, ${lectWallet(f2)} lecture(s)`);
  });

  console.log('\n── 2G. Deux comptes : le déclencheur de A n’est jamais lu quand l’onglet est au compte B');
  await essaie('G', async () => {
    const f = fond({ lignes: Object.assign(billing(UID), billing(UID_B)), store: pend(UID), connecte: UID_B, vinted: walletOk('999.0') });
    await f.ctx.declencheursTick();
    dit(lectWallet(f) === 0 && solde(f, UID) === '100.0' && solde(f, UID_B) === '100.0', 'G. aucune lecture au nom de A depuis l’onglet de B, rien écrit chez l’un ni l’autre', `${lectWallet(f)} lecture(s)`);
    dit(!!(f.store.vrmDeclencheurs[UID] || {}).argent, 'G. le déclencheur de A attend son onglet');
  });

  if (process.argv.includes('--lancer')) {
    console.log('\n── 3. Les audits du tableau, exécutés');
    for (const a of [...tous].sort()) {
      if (a === 'capture-couverture') continue;
      const r = spawnSync('node', [path.join(__dirname, `audit-${a}.cjs`)], { encoding: 'utf8', timeout: 600000 });
      dit(r.status === 0, `audit-${a}`, (String(r.stdout || '').trim().split('\n').pop() || '').slice(0, 120));
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-capture-couverture : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
