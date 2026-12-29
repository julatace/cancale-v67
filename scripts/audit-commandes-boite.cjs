// ════════════════════════════════════════════════════════════════════════════
//  LES VENTES ET LES ACHATS RELUS « COMME VINTEX » (7 déc., extension 5.570.0, `commandesboite`)
//
//  Vinted répond 404 sur `GET /api/v2/my_orders` depuis le 23 nov. et sa page n'a
//  jamais chargé « Mes commandes » : plus aucune vente ni aucun achat rangé. Vintex
//  (mesuré par l'Observateur, 7 déc.) ne lit AUCUNE liste de commandes : la boîte
//  (`/api/v2/inbox`), puis le détail de chaque commande, depuis la page.
//  Formes MESURÉES dans sa base (lecture seule, 7 déc., noms et types) :
//    inbox `conversations[] { id: number, updated_at }` ; conversation
//    `conversation { id, transaction { id, status: number } }` ; transaction
//    `transaction { id, status, status_title, user_side, item_title, debit_processed_at,
//    offer { price { amount: string, currency_code }, user_msg_thread_id: number },
//    order { user_msg_thread_id: number, items[] { photos[] } }, shipment { status_title },
//    user_msg_thread_id: number | uuid }`.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), valeurs FACTICES (dépôt public) :
//   1. une vente neuve (payée, bordereau envoyé) est rangée sous la forme `my_orders` :
//      statut = titre de l'ENVOI (230), prix de l'offre, date = débit, conversation,
//      photo ; AUCUN `transaction_user_status` ni `item_id` fabriqué ;
//   2. une vente déjà rangée (avant la panne) garde son prix, sa date ; seul son statut
//      change et son champ machine périmé tombe ; une vente finie déjà lue n'est pas relue ;
//   3. un achat : rangé SANS prix (le détail ne porte pas le total payé) ;
//   4. une conversation sans commande (statut 1) : aucun détail lu, rien écrit ; un détail
//      dont la conversation n'est pas la sienne (identité) : écarté ; une commande jamais
//      payée (500, sans date) : pas rangée ;
//   5. le détail relu est rangé (`harvest_{uid}_txn_{tx}`) ;
//   6. par la PAGE, une requête à la fois, en lecture seule, sans `Authorization` ;
//   7. le rythme de Vintex : rien avant 4 min ; l'ancienne liste qui répond ⇒ rien ;
//   8. la liste rangée illisible (lecture KO, écriture OK) : rien écrit, la commande reste en file ;
//   9. un 429 sur un détail : la série s'arrête, la pause est posée ;
//  10. le budget de lecture (20/h) n'est jamais dépassé, même avec une boîte pleine ;
//  11. un autre compte dans l'onglet : rien ne part.
//  Usage : node scripts/audit-commandes-boite.cjs [--src f] [--mutation nom]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS_APP_NOMS = ['appremboursee', 'appzero'];
const MUTATIONS = {
  // le champ machine serait fabriqué
  machine: [[`  const o = { transaction_id: tx, status: et.texte, conversation_id: typeof conv === 'number' ? conv : Number(conv) };`,
    `  const o = { transaction_id: tx, status: et.texte, conversation_id: typeof conv === 'number' ? conv : Number(conv), transaction_user_status: String(t.status) === '230' ? 'needs_action' : 'completed' };`]],
  // un état inconnu deviendrait « payée / en cours » (deviné)
  etatinconnu: [[`    return ETAT_ENVOI_230[ss] ? r(ETAT_ENVOI_230[ss], envoi) : { etat: 'inconnu', s, ss };`, `    return r(ETAT_ENVOI_230[ss] || 'payee', envoi || titre);`]],
  // le texte d'une commande payée en cours serait celui de la transaction, pas de l'envoi
  texteenvoi: [[`    return ETAT_ENVOI_230[ss] ? r(ETAT_ENVOI_230[ss], envoi) : { etat: 'inconnu', s, ss };`, `    return ETAT_ENVOI_230[ss] ? r(ETAT_ENVOI_230[ss], titre) : { etat: 'inconnu', s, ss };`]],
  // 510/520 ne distingueraient plus l'envoi parti (remboursée) de l'annulée avant l'envoi
  remboursee: [[`  if (s === 510 || s === 520) return r(ss != null && ENVOI_PARTI.has(ss) ? 'remboursee' : 'annulee', titre);`, `  if (s === 510 || s === 520) return r('annulee', titre);`]],
  // « Remboursement effectué » redescendrait en « Annulée »
  rembgarde: [[`  if (ETATS_CMD_ANNULEES.has(etat) && /rembours/i.test(String(r.status || '')) && PAS_UNE_VENTE.test(String(r.status || ''))) return null;`, ``]],
  // une annulée (500) serait lue comme un autre état
  annulee: [[`  if (s === 500) return r('annulee', titre);`, `  if (s === 500) return r('payee', titre);`]],
  // l'identité de la conversation ne serait plus vérifiée
  identite: [[`  if (!fils.length || fils.some((f) => f !== String(conv))) return { refus: 'conv' };`, ``]],
  // un achat prendrait le prix de l'offre (pas le total payé)
  prixachat: [[`  if (cote === 'orders_sold' && pr && typeof pr === 'object'`, `  if (pr && typeof pr === 'object'`]],
  // la commande rangée serait remplacée en entier (prix perdu)
  rangee: [[`  if (String(r.status == null ? '' : r.status) === String(n.status)) return null;   // rien n'a bougé : la rangée reste`, `  return n;`]],
  // une commande jamais payée (sans date) serait rangée
  sansdate: [[`  if (!r || typeof r !== 'object') return n.date ? n : null;                // neuve sans date (jamais payée) : rien`, `  if (!r || typeof r !== 'object') return n;`]],
  // plus de rythme
  rythme: [[`    if (e.prochain > t0) return 0;`, ``]],
  // plus de budget de lecture
  budget: [[`      const refus = await gardeLecture(uid, acc, 'argent', LECTURES_MAX_HEURE - (await reserveSauf(uid, 'commandes', 'versement', 'releve')));`, `      const refus = null;`]],
  // la liste rangée illisible écrirait quand même
  pasLue: [[`      if (rows === null) { noterDiag('cmd_boite_liste_pas_lue'); remettre(); continue; }`, ``]],
  // une conversation au statut 1 ferait lire le détail
  statut1: [[`        if (String(tr0.status) === '1') {`, `        if (false) {`]],
};
function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  if (MUTATIONS_APP_NOMS.includes(nom)) return { src, mutation: nom };
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-cmdboite-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
// Les mutations de l'APP (src/App.jsx, lu en mémoire, jamais écrit).
const MUTATIONS_APP = {
  // la remboursée ne se lirait plus sur le champ machine
  appremboursee: [[`  if (etRemb && etRemb.s >= 500 && SS_PARTI.test(etRemb.ss)) return { label: 'Remboursée'`, `  if (false) return { label: 'Remboursée'`]],
};
// LES VRAIES RÈGLES DE L'APP, extraites de src/App.jsx par l'analyseur (comme audit-statuts), jamais recopiées.
let _regleApp;
function regleApp() {
  if (_regleApp !== undefined) return _regleApp;
  _regleApp = null;
  try {
    require(path.join(__dirname, '_source-app.cjs')).brancher();
    const R = path.join(__dirname, '..');
    const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
    const lit = (f) => {
      let t = fs.readFileSync(path.join(R, f), 'utf8');
      const mu = f === 'src/App.jsx' && MUTATIONS_APP[process.argv[process.argv.indexOf('--mutation') + 1]];
      if (process.argv.includes('--mutation') && mu) for (const [de, vers] of mu) { if (t.split(de).length !== 2) throw new Error('ancre de mutation app'); t = t.replace(de, vers); }
      return t;
    };
    const charge = (f, noms, base, opts) => {
      const src = lit(f);
      const ast = parser.parse(src, Object.assign({ sourceType: 'module', plugins: ['jsx'], errorRecovery: true }, opts || {}));
      const tr = {};
      const visite = (n) => {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) { n.forEach(visite); return; }
        if (n.type === 'VariableDeclaration') for (const d of n.declarations) { const nom = d.id && d.id.name; if (nom && noms.includes(nom) && !tr[nom]) tr[nom] = 'const ' + src.slice(d.start, d.end) + ';'; }
        if (n.type === 'FunctionDeclaration' && n.id && noms.includes(n.id.name) && !tr[n.id.name]) tr[n.id.name] = src.slice(n.start, n.end);
        for (const k of Object.keys(n)) { if (k === 'loc' || k === 'start' || k === 'end') continue; const v = n[k]; if (v && typeof v === 'object') visite(v); }
      };
      visite(ast.program);
      const ctx = Object.assign({}, base || {});
      vm.createContext(ctx);
      for (const nom of noms) if (tr[nom]) { try { vm.runInContext(tr[nom].replace(/^export\s+/, '') + `\nthis.${nom} = ${nom};`, ctx); } catch (_) {} }
      return ctx;
    };
    const nr = charge('api/_lib/colis-non-retire.js', ['str', 'RE_RETOURNE_EXPEDITEUR', 'statutRetourneExpediteur', 'etatColisNonRetire'], {}, { sourceType: 'module', plugins: [] });
    const app = charge('src/App.jsx', ['PAS_UNE_VENTE', 'classifyOrderStatus', 'isAtRelayStatus', 'isAwaitingShipStatus', 'needsBordereau', 'PAS_UN_ENVOI', 'tusDe', 'TXN_ETATS', 'noterEtatsTxn', 'etatTxn', 'txnBloqueEnvoi', 'SS_PARTI', 'txnAnnuleeAvantEnvoi', 'COLIS_DEJA_BOUGE', 'SS_EXPEDIE', '_harvestSeen', 'txnPartiPlusFrais', 'txnPartiEtiquette', 'aExpedier'], { toucherMemoire: () => {} });   // (8 déc., train) aExpedier lit txnPartiPlusFrais (#1837)
    // (28 déc., matrice des états) l'étiquette d'une vente lit la décision partagée « la liste garde son état » (src/litigeFil.js)
    const lf = charge('src/litigeFil.js', ['litigeFilMs', 'ETAT_RELU_REVENUE', 'listeFinalisee', 'listeAnnulee', 'listeRevenue', 'listeGardeSonEtat'], {}, { sourceType: 'module', plugins: [] });
    const comp = charge('src/App.jsx', ['etapeVente', 'phaseAchat'], Object.assign({}, app, nr, { listeGardeSonEtat: lf.listeGardeSonEtat }, { C: { warn: '#a', danger: '#b', muted: '#c', blue: '#d', accent: '#e' }, INV_STATUS: { online: { color: '#f' } }, raisonDepartPubliee: () => null, douteEnvoiPublie: () => null, texteDouteEnvoi: () => '', tr: (k) => k }));
    if (typeof app.aExpedier !== 'function' || typeof comp.etapeVente !== 'function' || typeof comp.phaseAchat !== 'function' || !(app.PAS_UNE_VENTE && typeof app.PAS_UNE_VENTE.test === 'function')) return null;
    _regleApp = {
      aExpedier: app.aExpedier, isAtRelayStatus: app.isAtRelayStatus, PAS_UNE_VENTE: app.PAS_UNE_VENTE, phaseAchat: comp.phaseAchat,
      etiquette: (o) => (comp.etapeVente(o, {}) || {}).label,
      txn: (rows) => app.noterEtatsTxn(rows),
    };
  } catch (e) { console.log('  (règles de l’app : ' + String(e && e.message).slice(0, 120) + ')'); _regleApp = null; }
  return _regleApp;
}
const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

// ── Valeurs FACTICES (le dépôt est public) ──
const UID = '424242', PID = 990001;
const AVANT = '2026-11-22T10:00:00.000Z';
const FINAL = "Commande finalisée - l'acheteur a validé la commande";
const MAINTENANT = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ligneCmd = (type, l) => ({ type, uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: l.length, payload: { my_orders: l, pagination: { total_entries: l.length, total_pages: 1 } } });
// Les commandes d'AVANT la panne (forme de l'ancienne `my_orders`).
const V7001 = { transaction_id: 7001, title: 'Vente 7001', status: "Commande expédiée et en cours d'acheminement ", transaction_user_status: 'waiting', date: '2026-11-20T09:00:00Z', price: { amount: '58.68', currency_code: 'EUR' }, conversation_id: 6001, photo: { url: 'https://images1.vinted.net/t/factice/7001.jpeg' } };
const V7002 = { transaction_id: 7002, title: 'Vente 7002', status: FINAL, transaction_user_status: 'completed', date: '2026-11-10T09:00:00Z', price: { amount: '40.0', currency_code: 'EUR' }, conversation_id: 6002 };
const A8001 = { transaction_id: 8001, title: 'Achat 8001', status: FINAL, transaction_user_status: 'completed', date: '2026-11-12T09:00:00Z', price: { amount: '30.5', currency_code: 'EUR' }, conversation_id: 6801 };
const photo = (n) => ({ id: n, url: 'https://images1.vinted.net/t/factice/f800/' + n + '.jpeg', thumbnails: [{ type: 'thumb150', width: 150, url: 'https://images1.vinted.net/t/factice/150/' + n + '.jpeg' }] });
// Un détail de transaction (forme mesurée).
// Les envois MESURÉS (`shipment.status` → `status_title`, 7 déc.) : le code 1 et le 350 n'ont aucun texte.
const ENVOIS = { 1: '', 230: 'Bordereau envoyé au vendeur', 300: "Commande expédiée et en cours d'acheminement ! ", 310: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", 350: '', 400: 'Commande livrée ! ', 500: 'Bordereau envoyé au vendeur', 600: "Commande non réclamée - Retournée à l'expéditeur.rice" };
const detail = ({ tx, conv, cote = 'seller', s = 230, titre = 'Le paiement a été validé', ss = null, debit = iso(MAINTENANT - 3600000), prix = '65.0', uuid = true }) => ({ code: 0, transaction: {
  id: tx, status: s, status_title: titre, user_side: cote, item_id: 50000 + tx, item_title: 'Paire ' + tx, title: 'Paire ' + tx,
  debit_processed_at: debit, status_updated_at: iso(MAINTENANT - 1800000),
  user_msg_thread_id: uuid ? '01a13a29-a907-7b93-a2a1-f3fbcc74' + String(tx).padStart(4, '0') : conv,
  offer: { id: 1, price: { amount: prix, currency_code: 'EUR' }, currency: 'EUR', created_at: iso(MAINTENANT - 7200000), transaction_id: tx, user_msg_thread_id: conv },
  order: { id: 2, title: 'Paire ' + tx, status: 1, items: [{ id: 50000 + tx, title: 'Paire ' + tx, photos: [photo(tx)], price: { amount: prix, currency_code: 'EUR' } }], item_count: 1, transaction_id: tx, user_msg_thread_id: conv },
  shipment: ss != null ? { id: 3, status: ss, status_title: ENVOIS[ss], status_updated_at: iso(MAINTENANT - 1800000) } : null,
  suspending_complaint_id: s === 430 || s === 440 ? 99 : null,
  service_fee: { amount: '3.0', currency_code: 'EUR' }, total_amount_without_tax: { amount: '68.0', currency_code: 'EUR' } } });
const conversation = (id, tx, s) => ({ conversation: { id, subtitle: 'x', transaction: tx == null ? null : { id: tx, status: s, current_user_side: 'seller', item_id: 50000 + tx } } });
// La boîte : conversations récentes (après la panne) et une ancienne.
const CONVS = [
  { id: 6101, tx: 7101, s: 230, d: () => detail({ tx: 7101, conv: 6101, ss: 230 }) },                      // vente neuve
  { id: 6001, tx: 7001, s: 450, d: () => detail({ tx: 7001, conv: 6001, s: 450, titre: FINAL, ss: 400, prix: '58.0', uuid: false }) },   // vente d'avant, finie depuis
  { id: 6002, tx: 7002, s: 450, d: () => detail({ tx: 7002, conv: 6002, s: 450, titre: FINAL }) },                                       // finie, déjà lue
  { id: 6201, tx: 7201, s: 1, d: () => detail({ tx: 7201, conv: 6201, s: 1, titre: '' }) },                                              // une conversation (favori)
  { id: 6301, tx: 8101, s: 230, d: () => detail({ tx: 8101, conv: 6301, cote: 'buyer', titre: 'Paiement validé', ss: 300, prix: '22.0' }) },   // achat neuf
  { id: 6401, tx: 7401, s: 230, d: () => { const x = detail({ tx: 7401, conv: 9999, ss: 230 }); return x; } },   // identité : autre conversation
  { id: 6501, tx: 7501, s: 500, d: () => detail({ tx: 7501, conv: 6501, s: 500, titre: 'Commande annulée - article indisponible ', debit: null }) },   // jamais payée
];
const article = (id) => ({ id, title: 'Paire ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });

function monter(etat = {}) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_orders_sold`]: ligneCmd('orders_sold', [V7001, V7002]),
    [`harvest_${UID}_orders_purchased`]: ligneCmd('orders_purchased', [A8001]),
    // détail déjà rangé de 7002 (fini), lu APRÈS son dernier message
    [`harvest_${UID}_txn_7002`]: { type: 'transaction', uid: UID, capturedAt: iso(MAINTENANT - 60000), payload: detail({ tx: 7002, conv: 6002, s: 450, titre: FINAL }) },
  };
  const convs = etat.convs || CONVS;
  const store = { vrmCmdAbsente: etat.listeOk ? {} : { sold: { at: MAINTENANT - 3600000, st: 404 }, purchased: { at: MAINTENANT - 3600000, st: 404 } } };
  const f = faireFond({ src: SRC, lignes, connecte: etat.autreCompte ? '777777' : UID, store,
    comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    lectureKO: (u) => !!(etat.listeKO && etat.listeKO() && /orders_(sold|purchased)&select=v:/.test(decodeURIComponent(String(u)))),
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
      if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
      let m;
      if ((m = /^\/api\/v2\/inbox\?page=(\d+)&per_page=(\d+)$/.exec(ch))) {
        const p = Number(m[1]), per = Number(m[2]);
        const l = convs.slice((p - 1) * per, p * per).map((c, i) => ({ id: c.id, unread: false, updated_at: c.u || iso(MAINTENANT - 600000 - i * 1000 - (p - 1) * per * 1000), description: 'x', item_photos: [], opposite_user: { id: 1, login: 'x' } }));
        return { status: 200, body: { conversations: l, pagination: { current_page: p, per_page: per, total_entries: convs.length, total_pages: Math.max(1, Math.ceil(convs.length / per)) } } };
      }
      if ((m = /^\/api\/v2\/conversations\/(\d+)$/.exec(ch))) {
        const c = convs.find((x) => String(x.id) === m[1]);
        return c ? { status: 200, body: conversation(c.id, c.tx, c.s) } : { status: 404, body: {} };
      }
      if ((m = /^\/api\/v2\/transactions\/(\d+)$/.exec(ch))) {
        if (etat.detail429 && etat.detail429()) return { status: 429, body: { code: 429 }, headers: { 'retry-after': '60' } };
        const c = convs.find((x) => String(x.tx) === m[1]);
        return c ? { status: 200, body: c.d() } : { status: 404, body: {} };
      }
      if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [article(1)], pagination: { total_entries: 1, total_pages: 1 } } };
      return { status: 404, body: {} };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  const avance = (ms) => { f.ctx.__decalage += ms; };
  const cmds = (type) => (((f.lignes[`harvest_${UID}_${type}`] || {}).payload || {}).my_orders || []);
  const cmd = (type, tx) => cmds(type).find((o) => String(o.transaction_id) === String(tx)) || null;
  const tick = async () => (typeof f.ctx.commandesBoiteTick === 'function' ? f.ctx.commandesBoiteTick('banc') : null);
  // Les passages successifs, 5 min d'écart (le rythme de Vintex).
  const passages = async (n) => { for (let i = 0; i < n; i++) { await tick(); avance(5 * 60000 + 1000); } };
  const req = (re) => f.j.vinted.filter((x) => re.test(x.chemin));
  return { f, avance, cmds, cmd, tick, passages, req };
}

(async () => {
  console.log('\n── 1-6. La boîte, puis le détail de chaque commande');
  await essaie('lecture', async () => {
    const m = monter({});
    if (typeof m.f.ctx.commandesBoiteTick !== 'function') dit(false, '0. `commandesBoiteTick` existe');
    await m.passages(16);   // 80 min : la boîte et ses 7 conversations, dans le budget de lecture de l'heure
    const v = m.cmd('orders_sold', 7101) || {};
    dit(v.status === 'Bordereau envoyé au vendeur', '1. vente neuve rangée, statut = titre de l’ENVOI (commande payée en cours)', JSON.stringify(v));
    dit(!!(v.price && v.price.amount === '65.0' && v.price.currency_code === 'EUR'), '1. prix = celui de l’offre, en objet `{amount, currency_code}`', JSON.stringify(v.price));
    dit(v.date === iso(MAINTENANT - 3600000) && v.title === 'Paire 7101' && v.conversation_id === 6101, '1. date = débit, titre de l’article, n° de conversation', JSON.stringify([v.date, v.title, v.conversation_id]));
    dit(!!(v.photo && /^https:\/\/images1\.vinted\.net\//.test(v.photo.url)), '1. la photo de l’article', JSON.stringify(v.photo));
    dit(!('transaction_user_status' in v) && !('item_id' in v), '1. aucun champ machine ni `item_id` fabriqué', Object.keys(v).join(','));
    const o1 = m.cmd('orders_sold', 7001) || {};
    dit(o1.status === FINAL && o1.price && o1.price.amount === '58.68' && o1.date === V7001.date && o1.title === V7001.title, '2. vente d’avant la panne : statut à jour, prix et date GARDÉS', JSON.stringify(o1));
    dit(!('transaction_user_status' in o1), '2. son champ machine périmé (« waiting ») tombe', JSON.stringify(o1));
    dit(JSON.stringify(m.cmd('orders_sold', 7002)) === JSON.stringify(V7002), '2. vente finie déjà lue : intacte', JSON.stringify(m.cmd('orders_sold', 7002)));
    dit(m.req(/\/(conversations\/6002|transactions\/7002)$/).length === 0, '2. ni sa conversation ni son détail relus', JSON.stringify(m.req(/6002|7002/).map((x) => x.chemin)));
    const a = m.cmd('orders_purchased', 8101) || {};
    dit(a.status === ENVOIS[300] && !('price' in a), '3. achat neuf rangé, SANS prix (le total payé n’est pas dans le détail)', JSON.stringify(a));
    dit(!!m.cmd('orders_purchased', 8001), '3. l’achat d’avant reste');
    dit(m.req(/\/transactions\/7201$/).length === 0 && !m.cmd('orders_sold', 7201), '4. conversation sans commande (statut 1) : aucun détail lu, rien rangé');
    dit(!m.cmd('orders_sold', 7401), '4. détail d’une AUTRE conversation : écarté (identité)');
    dit(m.req(/\/transactions\/7501$/).length === 1 && !m.cmd('orders_sold', 7501), '4. commande jamais payée (sans date) : lue, pas rangée');
    dit(!!(m.f.lignes[`harvest_${UID}_txn_7101`] && m.f.lignes[`harvest_${UID}_txn_8101`]), '5. le détail relu est rangé (`harvest_{uid}_txn_{tx}`)');
    dit(m.f.lignes[`harvest_${UID}_orders_sold`].capturedAt !== AVANT, '5. la liste des ventes est datée de cette lecture', m.f.lignes[`harvest_${UID}_orders_sold`].capturedAt);
    const r = m.f.j.vinted.filter((x) => /\/api\/v2\/(inbox|conversations|transactions)/.test(x.chemin));
    dit(r.length > 0 && r.every((x) => x.origine === 'page' && x.methode === 'GET'), '6. par la PAGE, en lecture seule', JSON.stringify([...new Set(r.map((x) => x.origine + ' ' + x.methode))]));
    dit(r.every((x) => !Object.keys(x.entetes || {}).some((k) => /^authorization$/i.test(k))), '6. sans `Authorization` (comme Vintex)');
    dit(m.f.j.maxEnVol <= 1, '6. une requête à la fois', String(m.f.j.maxEnVol));
    dit(r.every((x) => !/my_orders|escrow-orders/.test(x.chemin)), '6. aucune liste de commandes demandée');
    dit(m.f.j.diags.includes('lecture_commandes_boite_sold') && m.f.j.diags.includes('lecture_commandes_boite_purchased'), '6. la lecture est notée (diagnostic daté par jour)', JSON.stringify(m.f.j.diags.filter((k) => /boite/.test(k))));
  });

  console.log('\n── 7. Le rythme, et seulement quand l’ancienne liste est absente');
  await essaie('rythme', async () => {
    const m = monter({});
    await m.tick();
    const n1 = m.f.j.vinted.length;
    m.avance(2 * 60000); await m.tick();
    dit(n1 > 0 && m.f.j.vinted.length === n1, '7. deux minutes après : aucune requête (4 à 5 min entre deux passages)', `${n1} puis ${m.f.j.vinted.length}`);
    const m2 = monter({ listeOk: true });
    await m2.passages(3);
    dit(m2.f.j.vinted.length === 0, '7. l’ancienne liste répond : rien de plus ne part', String(m2.f.j.vinted.length));
  });

  console.log('\n── 8. La liste rangée illisible : rien écrit, la commande reste en file');
  await essaie('lectureko', async () => {
    let ko8 = true;
    const m = monter({ listeKO: () => ko8 });
    await m.passages(6);
    dit(!m.cmd('orders_sold', 7101) && m.f.lignes[`harvest_${UID}_orders_sold`].capturedAt === AVANT, '8. lecture KO, écriture OK : la liste n’est pas touchée', JSON.stringify(m.cmds('orders_sold').map((o) => o.transaction_id)));
    ko8 = false;
    await m.passages(4);
    dit(!!m.cmd('orders_sold', 7101), '8. la base revenue : la vente est rangée au passage suivant');
  });

  console.log('\n── 9. Un 429 sur un détail arrête la série');
  await essaie('frein', async () => {
    const m = monter({ detail429: () => true });
    await m.passages(3);
    const d = m.req(/\/api\/v2\/transactions\//);
    dit(d.length === 1, '9. un seul détail demandé, puis plus rien', `${d.length} détail(s)`);
    const pause = (m.f.store && m.f.store.vrmPauseVinted) || null;
    dit(!!pause || m.f.j.diags.some((k) => /429|pause/.test(k)), '9. la pause est posée', JSON.stringify(m.f.j.diags.filter((k) => /429|pause|frein/.test(k)).slice(0, 5)));
    dit(m.cmds('orders_sold').length === 2, '9. rien écrit');
  });

  console.log('\n── 10. Le budget de l’ESSENTIEL (40/h, son compte : 5.806) tient, boîte pleine');
  await essaie('budget', async () => {
    const plein = [];
    for (let i = 0; i < 80; i++) plein.push({ id: 6600 + i, tx: 7600 + i, s: 1, d: () => detail({ tx: 7600 + i, conv: 6600 + i, s: 1, titre: '' }) });
    const m = monter({ convs: plein });
    for (let i = 0; i < 12; i++) { await m.tick(); m.avance(4 * 60000 + 30000); }   // 54 min
    const r = m.f.j.vinted.filter((x) => /\/api\/v2\/(inbox|conversations|transactions)/.test(x.chemin));
    dit(r.length > 20 && r.length <= 40, '10. plus que les 20 d’avant, au plus 40 lectures dans l’heure', `${r.length} lecture(s)`);
    dit(m.req(/\/api\/v2\/transactions\//).length === 0, '10. aucune conversation sans commande ne coûte un détail');
  });

  console.log('\n── 11. Un autre compte dans l’onglet');
  await essaie('compte', async () => {
    const m = monter({ autreCompte: true });
    await m.passages(3);
    dit(m.f.j.vinted.length === 0, '11. rien ne part au nom d’un autre compte', String(m.f.j.vinted.length));
  });

  console.log('\n── 12. La règle seule');
  await essaie('regle', async () => {
    const m = monter({});
    const r = m.f.ctx.commandeDeLaTransaction, g = m.f.ctx.commandeAvecRangee;
    if (typeof r !== 'function' || typeof g !== 'function') { dit(false, '12. `commandeDeLaTransaction` et `commandeAvecRangee` existent'); return; }
    const t = detail({ tx: 7901, conv: 6901, ss: 230 }).transaction;
    dit(r(t, 6901).cote === 'orders_sold' && r(Object.assign({}, t, { user_side: 'x' }), 6901).refus === 'cote', '12. le côté vient de `user_side`, rien d’autre');
    dit(r(t, 6902).refus === 'conv' && r(Object.assign({}, t, { order: Object.assign({}, t.order, { user_msg_thread_id: 1 }) }), 6901).refus === 'conv', '12. chaque n° de conversation du détail doit être celui lu');
    dit(r(Object.assign({}, t, { status_title: '  ' }), 6901).refus === 'pas-commande', '12. titre vide : pas une commande');
    dit(r(Object.assign({}, t, { id: 'abc' }), 6901).refus === 'tx', '12. un n° de transaction qui n’en est pas un : écarté');
    dit(r(Object.assign({}, t, { status: 450, status_title: FINAL }), 6901).o.status === FINAL, '12. commande finie : le titre de la transaction');
    dit(g({ transaction_id: 1, status: 'A', price: { amount: '9' } }, { transaction_id: 1, status: 'A' }) === null, '12. même texte : rien réécrit');
  });

  console.log('\n── 13. Les détails que la page charge (ce que lit Vintex) : leur FORME notée, rien conclu');
  await essaie('forme', async () => {
    const m = monter({});
    const inj = fs.readFileSync(path.join(path.dirname(SRC.includes('vrm-mut-') ? cheminSource() : SRC), 'inject.js'), 'utf8');
    const ex = /const RE_DETAIL_CMD = (\/.+\/);\n/.exec(inj);
    const re = ex ? vm.runInNewContext(ex[1]) : null;
    dit(!!re && re.test('/escrow-orders/api/v2/escrow-orders/24473129670') && re.test('/messaging/main/conversations/01a13a29-a907-7b93-a2a1-f3fbcc7457b7')
      && !re.test('/escrow-orders/api/v2/escrow-orders/24473129670/educations') && !re.test('/api/v2/transactions/1'), '13. inject.js reconnaît le détail d’une commande et la conversation (et rien d’autre)', String(re));
    if (typeof m.f.ctx.noterFormeCommandes !== 'function') { dit(false, '13. `noterFormeCommandes` existe'); return; }
    await m.f.ctx.noterFormeCommandes('www.vinted.fr', { chemin: '/escrow-orders/api/v2/escrow-orders/{id}', forme: { 'escrow_order.id': 'number', 'escrow_order.status': 'string' } });
    await m.f.ctx.noterFormeCommandes('www.vinted.fr', { chemin: '/messaging/main/conversations/{uuid}', forme: { 'conversation.id': 'string' } });
    const p = m.f.lignes.panel_formes_suivi || {};
    dit(!!(p.cmddetail && p.cmddetail.forme && p.cmddetail.forme['escrow_order.status'] === 'string' && p.convmain && p.convmain.forme), '13. rangées à part (`cmddetail`, `convmain`), noms et types seulement', JSON.stringify(Object.keys(p)));
    dit(m.f.j.vinted.length === 0, '13. aucune requête de plus');
  });


  console.log('\n── 14. L’état de CHAQUE commande, lu sur les champs machine, jugé par les VRAIES règles de l’app');
  await essaie('etats', async () => {
    const m = monter({});
    const et = m.f.ctx.etatCommandeVinted, r = m.f.ctx.commandeDeLaTransaction, g = m.f.ctx.commandeAvecRangee;
    if (typeof et !== 'function' || typeof r !== 'function') { dit(false, '14. `etatCommandeVinted` existe'); return; }
    const A = regleApp();
    if (!A) { dit(false, '14. les règles de l’app se chargent (src/App.jsx)'); return; }
    // [cas, s, ss, côté, titre de la transaction] → état VRM attendu, puis ce que l'app en dit.
    //   exp : vente à expédier ? · vente : comptée vendue (pas `PAS_UNE_VENTE`) ? · relais : achat à retirer ? · lab : étiquette de Ventes.
    const T = [
      ['paiement échoué', 220, null, 'seller', 'Le paiement a échoué', 'paiement_echoue', { exp: false, vente: false }],
      ['payée, bordereau à venir', 230, 1, 'seller', 'Le paiement a été validé', 'payee', { exp: true, vente: true, lab: 'À expédier' }],
      ['payée (aucun envoi)', 230, null, 'seller', 'Le paiement a été validé', 'payee', { exp: true, vente: true, lab: 'À expédier' }],
      ['à expédier', 230, 230, 'seller', 'Le paiement a été validé', 'a_expedier', { exp: true, vente: true, lab: 'À expédier' }],
      ['envoyée', 230, 300, 'seller', 'Le paiement a été validé', 'envoyee', { exp: false, vente: true, lab: 'En transit' }],
      ['au point relais (vente)', 230, 310, 'seller', 'Le paiement a été validé', 'point_relais', { exp: false, vente: true, lab: 'Au relais' }],
      ['livrée', 230, 400, 'seller', 'Le paiement a été validé', 'livree', { exp: false, vente: true, lab: 'Livrée' }],
      ['non réclamée', 230, 600, 'seller', 'Le paiement a été validé', 'non_reclamee', { exp: false, vente: false, lab: 'Retournée' }],
      ['litige (suspendue)', 430, 400, 'seller', 'Transaction suspendue - en attente de vérification.', 'litige', { exp: false, vente: false, lab: 'Suspendue' }],
      ['retour', 440, 310, 'seller', 'Retour initié', 'retour', { exp: false, vente: false, lab: 'Retour en cours' }],
      ['terminée', 450, 400, 'seller', FINAL, 'terminee', { exp: false, vente: true, lab: 'Vendue' }],
      ['annulée, jamais payée', 500, null, 'seller', 'Commande annulée - article indisponible ', 'annulee', { exp: false, vente: false, lab: 'Annulée' }],
      ['annulée, pas envoyée à temps', 510, 500, 'seller', "Commande annulée - L'article n'a pas été envoyé à temps", 'annulee', { exp: false, vente: false, lab: 'Annulée' }],
      ['annulée avant l’envoi', 520, 500, 'seller', 'Annulée', 'annulee', { exp: false, vente: false, lab: 'Annulée' }],
      ['remboursée (livrée puis annulée)', 520, 400, 'seller', 'Annulée', 'remboursee', { exp: false, vente: false, lab: 'Remboursée' }],
      ['remboursée (non réclamée)', 520, 600, 'seller', 'Annulée', 'remboursee', { exp: false, vente: false, lab: 'Remboursée' }],
      ['achat payé', 230, 1, 'buyer', 'Paiement validé', 'payee', { relais: false, annule: false }],
      ['achat envoyé', 230, 300, 'buyer', 'Paiement validé', 'envoyee', { relais: false, annule: false }],
      ['achat au point relais', 230, 310, 'buyer', 'Paiement validé', 'point_relais', { relais: true, annule: false }],
      ['achat livré', 230, 400, 'buyer', 'Paiement validé', 'livree', { relais: false, annule: false }],
      ['achat non réclamé', 230, 600, 'buyer', 'Paiement validé', 'non_reclamee', { relais: false }],
      ['achat terminé', 450, 400, 'buyer', "Transaction finalisée - L'acheteur a validé la commande", 'terminee', { relais: false, annule: false }],
      ['achat annulé', 500, null, 'buyer', 'Commande annulée - Article indisponible ', 'annulee', { relais: false, annule: true }],
      ['achat remboursé', 520, 400, 'buyer', 'Annulée', 'remboursee', { relais: false, annule: true }],
      ['achat en litige', 430, 600, 'buyer', 'Transaction suspendue - en attente de vérification.', 'litige', { relais: false }],
    ];
    let n = 0;
    for (const [cas, s, ss, cote, titre, attendu, app] of T) {
      n++;
      const tx = 9100 + n, conv = 9300 + n;
      const t = detail({ tx, conv, cote, s, titre, ss, debit: s === 500 || s === 220 ? null : iso(MAINTENANT - 3600000) }).transaction;
      const e = et(t);
      const c = r(t, conv);
      const o = c.o || {};
      const vu = [];
      if (e.etat !== attendu) vu.push(`état ${e.etat}`);
      if (!c.o) vu.push(`refusée (${c.refus})`);
      A.txn([{ tx: String(tx), s, ss: ss != null ? ENVOIS[ss] : '' }]);
      if (c.o && cote === 'seller') {
        if (A.aExpedier(o) !== app.exp) vu.push(`à expédier ${A.aExpedier(o)}`);
        if (!A.PAS_UNE_VENTE.test(o.status) !== app.vente) vu.push(`vente ${!A.PAS_UNE_VENTE.test(o.status)}`);
        if (app.lab && A.etiquette(o) !== app.lab) vu.push(`étiquette « ${A.etiquette(o)} »`);
      }
      if (c.o && cote === 'buyer') {
        if (A.isAtRelayStatus(o.status) !== app.relais) vu.push(`à retirer ${A.isAtRelayStatus(o.status)}`);
        if (app.annule != null && (A.phaseAchat(o.status) === 'cancelled') !== app.annule) vu.push(`phase ${A.phaseAchat(o.status)}`);
      }
      dit(!vu.length, `14. ${String(s)}${ss != null ? ' · ' + ss : ''} ${cote === 'seller' ? 'vente' : 'achat'} — ${cas} ⇒ ${attendu}`, vu.join(', ') + ' — ' + JSON.stringify(o.status));
    }
    // Inconnu : noté, rien écrit, jamais « en cours » par défaut.
    for (const [s, ss] of [[230, 350], [999, null], [460, 400]]) {
      const t = detail({ tx: 9200 + s, conv: 9400 + s, s, titre: 'Paiement validé', ss }).transaction;
      const c = r(t, 9400 + s);
      dit(et(t).etat === 'inconnu' && c.refus === 'etat' && !c.o, `14. ${s}${ss != null ? ' · ' + ss : ''} inconnu ⇒ « état inconnu », rien rangé`, JSON.stringify(c));
    }
    // Le remboursement vient APRÈS l'annulation : jamais redescendu.
    const remb = { transaction_id: 1, status: 'Remboursement effectué', price: { amount: '9' }, date: AVANT };
    dit(g(remb, { transaction_id: 1, status: 'Annulée', date: AVANT }, 'remboursee') === null && g(remb, { transaction_id: 1, status: 'Annulée', date: AVANT }, 'annulee') === null,
      '14. « Remboursement effectué » relu « Annulée » (520) : reste remboursée');
    const ann = g({ transaction_id: 2, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: AVANT }, { transaction_id: 2, status: 'Annulée', date: AVANT }, 'annulee') || {};
    dit(ann.status === 'Annulée' && !('transaction_user_status' in ann), '14. à expédier puis annulée : le plus frais gagne, le champ machine périmé tombe', JSON.stringify(ann));
  });

  console.log('\n── 15. Les transitions, par le VRAI fond (la conversation bouge, le détail est relu)');
  await essaie('transitions', async () => {
    const A = regleApp();
    if (!A) { dit(false, '15. les règles de l’app se chargent'); return; }
    // Chaque conversation porte une suite d'états ; `k` avance d'un cran à chaque phase (et son `updated_at` bouge).
    let k = 0;
    const suite = (id, tx, cote, etapes) => ({ id, tx, get s() { return etapes[Math.min(k, etapes.length - 1)][0]; }, get u() { return iso(MAINTENANT - 3600000 + Math.min(k, etapes.length - 1) * 60000); },
      d: () => { const [s, ss, titre] = etapes[Math.min(k, etapes.length - 1)]; return detail({ tx, conv: id, cote, s, ss, titre, debit: s === 500 ? null : iso(MAINTENANT - 7200000) }); } });
    const convs = [
      suite(6701, 7701, 'seller', [[230, 230, 'Le paiement a été validé'], [510, 500, "Commande annulée - L'article n'a pas été envoyé à temps"], [510, 500, "Commande annulée - L'article n'a pas été envoyé à temps"]]),
      suite(6702, 7702, 'seller', [[230, 310, 'Le paiement a été validé'], [230, 600, 'Le paiement a été validé'], [520, 600, 'Annulée']]),
      suite(6801, 8701, 'buyer', [[230, 310, 'Paiement validé'], [230, 400, 'Paiement validé'], [450, 400, "Transaction finalisée - L'acheteur a validé la commande"]]),
      suite(6802, 8702, 'buyer', [[230, 1, 'Paiement validé'], [510, 500, "Commande annulée - L'article n'a pas été envoyé à temps"], [510, 500, "Commande annulée - L'article n'a pas été envoyé à temps"]]),
    ];
    const m = monter({ convs });
    const juge = () => {
      A.txn(Object.keys(m.f.lignes).filter((id) => /_txn_\d+$/.test(id)).map((id) => { const t = m.f.lignes[id].payload.transaction; return { tx: String(t.id), s: t.status, ss: t.shipment ? t.shipment.status_title : '' }; }));
      const v1 = m.cmd('orders_sold', 7701) || {}, v2 = m.cmd('orders_sold', 7702) || {}, a1 = m.cmd('orders_purchased', 8701) || {}, a2 = m.cmd('orders_purchased', 8702) || {};
      return { v1: [A.etiquette(v1), A.aExpedier(v1)], v2: [A.etiquette(v2), !A.PAS_UNE_VENTE.test(String(v2.status || ''))], a1: [A.isAtRelayStatus(a1.status), A.phaseAchat(a1.status)], a2: [A.isAtRelayStatus(a2.status), A.phaseAchat(a2.status)], st: [v1.status, v2.status, a1.status, a2.status] };
    };
    await m.passages(8);
    const p0 = juge();
    dit(p0.v1[0] === 'À expédier' && p0.v1[1] === true, '15. vente 7701 en cours : à expédier', JSON.stringify(p0));
    dit(p0.v2[0] === 'Au relais' && p0.v2[1] === true, '15. vente 7702 au point relais', JSON.stringify(p0.v2));
    dit(p0.a1[0] === true, '15. achat 8701 au point relais : à retirer', JSON.stringify(p0.a1));
    dit(p0.a2[1] === 'pending' && p0.a2[0] === false, '15. achat 8702 payé, en cours', JSON.stringify(p0.a2));
    k = 1; await m.passages(6);
    const p1 = juge();
    dit(p1.v1[0] === 'Annulée' && p1.v1[1] === false, '15. en cours → ANNULÉE : sort de « à expédier », étiquette Annulée', JSON.stringify(p1));
    dit(p1.v2[0] === 'Retournée', '15. au point relais → non réclamée', JSON.stringify(p1.v2));
    dit(p1.a1[0] === false && p1.a1[1] === 'completed', '15. achat au point relais → livré : sort de « à retirer »', JSON.stringify(p1.a1));
    dit(p1.a2[1] === 'cancelled' && p1.a2[0] === false, '15. achat en cours → ANNULÉ', JSON.stringify(p1.a2));
    k = 2; await m.passages(6);
    const p2 = juge();
    dit(p2.v2[0] === 'Remboursée' && p2.v2[1] === false, '15. non réclamée → REMBOURSÉE : hors des ventes', JSON.stringify(p2));
    dit(p2.a1[1] === 'completed' && /finalis/i.test(p2.st[2] || ''), '15. achat livré → terminé', JSON.stringify(p2.st));
    dit(p2.v1[0] === 'Annulée' && p2.st[0] === p1.st[0], '15. une annulée reste annulée, visible', JSON.stringify(p2.st));
  });

  console.log('\n── 16. Un achat relu par la boîte n’a pas de prix : Achats dit « — », jamais 0,00 €');
  await essaie('prixachat-ecran', async () => {
    const R = path.join(__dirname, '..');
    let src = fs.readFileSync(path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
    if (process.argv.includes('--mutation') && process.argv[process.argv.indexOf('--mutation') + 1] === 'appzero') src = src.replace(/const m = montantCommandeLu\(o\);(\s*\n\s*const ra = relaisDe\(o\))/, 'const m = montantCommande(o);$1');
    const affiches = (src.match(/montant\(montantCommande\(o\)|montantCommande\(o\)\.toFixed|const m = montantCommande\(o\);\s*\n\s*const ra = relaisDe\(o\)/g) || []);
    dit(affiches.length === 0 && /const m = montantCommandeLu\(o\);\s*\n\s*const ra = relaisDe\(o\)/.test(src), '16. le prix d’un achat s’affiche par `montantCommandeLu` (null ⇒ « — »)', affiches.join(' | '));
  });
  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôle(s) bon(s), ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
