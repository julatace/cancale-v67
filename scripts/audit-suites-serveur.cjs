require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : L'OFFRE SOLO APPLIQUÉE AUSSI PAR CE QUE CALCULE LE SERVEUR (9 nov.)
//         node scripts/audit-suites-serveur.cjs [--mutation=<nom>] [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// ⚠️ (19 déc., offres 20/25 — Julien : « on peut faire 20, et 25 ») : Solo = UNE PLATEFORME
// choisie par lui, avec TOUS ses comptes ; les ventes des autres plateformes en aperçu, HORS
// des totaux. (9 nov. : Solo = un compte vendeur par plateforme — remplacé.) L'app l'appliquait ; le serveur
// (bilan de la semaine, bilan du mois, widget, rappel des offres au prix mini)
// comptait encore tous les comptes.
//
// §4.10 : on EXÉCUTE les vraies routes (api/ship-reminders.js, api/widget.js) contre
// une fausse base À LA VRAIE FORME — `abonnements` (colonnes `statut`, `plan`,
// `compte_vendeur` de la migration 028, rangées par le webhook), `select=` projetés,
// `owner=eq.`, `vrm_acces_pour` — à cinq vendeurs (UUID) :
//   S  Solo Leboncoin (ne vend que sur Vinted)   ⇒ aucune vente Vinted ne compte
//   V  Solo Vinted (comptes 11 et 12)             ⇒ tout compte (tous ses comptes Vinted)
//   P  Pro                                        ⇒ tout compte
//   X  `abonnements` illisible (028 pas passée)   ⇒ « pas su » : rien n'est bridé
//   C  Solo RÉSILIÉ (statut `canceled`)           ⇒ rien n'est bridé
//   O  propriétaire de l'installation, ligne Solo ⇒ Pro, toujours (comme l'app)
// Chacun a deux comptes Vinted (11 : 40 €, 12 : 500 €, vendues et versées dans la
// semaine passée), deux ventes reçues par e-mail ce mois-ci (repli du widget), et
// une offre au-dessus du prix mini sur une annonce de CHAQUE compte.
// La règle attendue n'est pas écrite ici : elle est celle de l'APP
// (`compteEcarteRegle`, extraite d'App.jsx et exécutée avec api/_lib/plan-regle.js).
//
// (9 nov., soir) SOLO PAR PLATEFORME — cinq vendeurs de plus, chacun avec DEUX comptes
// Leboncoin (L1 vendeur 60 € · L2 achat 600 €), DEUX comptes eBay (principal 70 € · clé
// 700 €), DEUX comptes Vestiaire (v1 80 € · v2 800 €), et les deux comptes Vinted :
//   S2 Solo Leboncoin (L1 et L2, tous ses comptes)                   ⇒ 2 ventes · 660 €
//   E2 Solo eBay (principal et clé, tous ses comptes)                ⇒ 2 ventes · 770 €
//   P2 Toutes les plateformes (illimite, 23 déc.)                    ⇒ 8 ventes · 2 850 €
//   A2 Solo d'avant les CGV du 19 déc. (le webhook range `plan` null) ⇒ 8 ventes · 2 850 €
//   X2 `abonnements` illisible (pas su)                              ⇒ 8 ventes · 2 850 €
//   N2 Solo, base SANS la 030 (`comptes_vendeurs` inconnue) ⇒ pas su : 8 ventes · 2 850 €
//
// --mutation=… réaffaiblit une copie temporaire d'`api/` (et `src/`) : le contrôle
// DOIT sortir rouge. --prouve les joue toutes et exige que chacune soit rouge.
// Aucune donnée réelle : tout est inventé ici, rien ne quitte la machine.
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), cp = require('child_process');
// (15 déc., bilan du dimanche) Le corps commence désormais par « Vendu … » (vendu avant les colis) : seule la MAJUSCULE
// de tête change, la règle jugée (montant, nombre, aucun « au moins ») est la même.
const minusculeTete = (x, i) => (i === 0 ? x.charAt(0).toLowerCase() + x.slice(1) : x);
let RACINE = path.join(__dirname, '..');
const MUTS = {
  bilan: ['api/_lib/bilan-semaine.js', /e\.panneau, e\.regle\)/g, 'e.panneau)'],
  regle: ['api/_lib/ventes-regle.js', ' || venteHorsPlan(regle, uid);', ';'],
  lecture: ['api/ship-reminders.js', '    regle: regle || null,\n', ''],
  proprio: ['api/_lib/plan-vendeur.js', 'if (proprio && proprio === String(owner).toLowerCase()) {', 'if (false) {'],
  statut: ['api/_lib/plan-vendeur.js', 'v = l && VIVANTS.has(String(l.statut || \'\')) ?', 'v = l ?'],
  widget: ['api/widget.js', '      if (venteHorsPlan(regle, s.uid)) continue;\n', ''],
  offres: ['api/ship-reminders.js', '    if (cpt && venteHorsPlan(regle, cpt[1])) continue;\n', ''],
  // (9 nov., soir) Solo par plateforme
  autres: ['api/_lib/bilan-semaine.js', 'excluAutreDe(e.exclusAutres, e.regle)', 'excluAutreDe(e.exclusAutres)'],
  predicat: ['api/_lib/comptes-exclus.js', 'return bride && c !== SANS_COMPTE_VC && venteAutreHorsPlan(regle, plateforme, c);', 'return false;'],
  colonne030: ['api/_lib/plan-vendeur.js', "comptesVendeurs: l.comptes_vendeurs }", '}'],
  // (19 déc.) Solo = TOUS les comptes de la plateforme choisie : la brider elle aussi ⇒ rouge.
  memePlateforme: ['api/_lib/plan-regle.js', "  if (regle.plateforme === plateforme) return false;\n", ''],
  // 030 absente ⇒ « pas su » : brider sur une lecture ratée ⇒ rouge.
  pasSu: ['api/_lib/plan-vendeur.js', "    if (!r.ok) return null;\n    const j = await r.json();", "    if (!r.ok) return regleVentes({ plan: 'solo', comptesVendeurs: { plateforme: 'leboncoin' } });\n    const j = await r.json();"],
};
const ARG = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let tous = true;
  for (const m of Object.keys(MUTS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status !== 0 && /❌/.test(r.stdout || '') && !/motif introuvable|mutation inconnue/.test(r.stdout || '');
    if (!rouge) tous = false;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'VERTE (le contrôle ne la voit pas)'} — ${((r.stdout || '').match(/❌[^\n]*/g) || []).length} échec(s)`);
  }
  process.exit(tous ? 0 : 1);
}
if (ARG) {
  const m = MUTS[ARG];
  if (!m) { console.log('mutation inconnue : ' + ARG); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-suites-'));
  for (const d of ['api', 'src', 'public']) if (fs.existsSync(path.join(RACINE, d))) fs.cpSync(path.join(RACINE, d), path.join(dest, d), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules'));
  const f = path.join(dest, m[0]);
  const src = fs.readFileSync(f, 'utf8');
  if (!(typeof m[1] === 'string' ? src.includes(m[1]) : m[1].test(src))) { console.log('mutation « ' + ARG + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, typeof m[1] === 'string' ? src.split(m[1]).join(m[2]) : src.replace(m[1], m[2]));
  RACINE = dest;
  console.log('⚠️  MUTATION « ' + ARG + ' » — ce contrôle DOIT sortir rouge.');
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };

// ── Faux Web Push : on capture ce qui partirait, rien ne part ───────────────
const S = '5a000000-0000-4000-8000-000000000001', P = '5a000000-0000-4000-8000-000000000002', X = '5a000000-0000-4000-8000-000000000003';
const C = '5a000000-0000-4000-8000-000000000004', O = '5a000000-0000-4000-8000-000000000005';
const S2 = '5a000000-0000-4000-8000-000000000006', P2 = '5a000000-0000-4000-8000-000000000007', A2 = '5a000000-0000-4000-8000-000000000008';
const X2 = '5a000000-0000-4000-8000-000000000009', N2 = '5a000000-0000-4000-8000-00000000000a';
const V = '5a000000-0000-4000-8000-00000000000b', E2 = '5a000000-0000-4000-8000-00000000000c';
process.env.VRM_OWNER_UID = O;
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.CRON_SECRET = 'cle-banc-cron';
const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

// ── Le temps : lundi 5 octobre 2026, 10 h 10 à Paris ────────────────────────
const LUNDI = Date.parse('2026-10-05T08:10:00Z');
const DANS = Date.parse('2026-09-30T14:00:00Z');                 // mercredi de la semaine passée
const VERSE = new Date(DANS + 86400000).toISOString();
const CAPTE = new Date(LUNDI - 3600000).toISOString();
const vraiNow = Date.now;

// ── La fausse base (cloisonnée par owner), à la forme de PostgREST ───────────
const VENDEURS = { S: S, V: V, P: P, X: X, C: C, O: O };
const VENDEURS2 = { S2, E2, P2, A2, X2, N2 };
// (19 déc., offres 20/25) La forme rangée par le webhook : `comptes_vendeurs = { plateforme }`.
const PF = (p) => ({ plateforme: p });
const ABOS = {
  [S]: { statut: 'active', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('leboncoin') },
  [V]: { statut: 'active', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('vinted') },
  [P]: { statut: 'active', plan: 'pro', compte_vendeur: null, comptes_vendeurs: {} },
  [C]: { statut: 'canceled', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('leboncoin') },
  [O]: { statut: 'active', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('leboncoin') },
  [S2]: { statut: 'active', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('leboncoin') },
  [E2]: { statut: 'active', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('ebay') },
  // (23 déc., train app 6) Les offres du 23 déc. : « pro » (19,99 €) = UNE plateforme, « illimite » (24,99 €) = toutes ; le vendeur « tout » est donc illimite.
  [P2]: { statut: 'active', plan: 'illimite', compte_vendeur: null, comptes_vendeurs: {} },
  [A2]: { statut: 'active', plan: null, compte_vendeur: null, comptes_vendeurs: PF('leboncoin') },
  [N2]: { statut: 'active', plan: 'solo', compte_vendeur: null, comptes_vendeurs: PF('leboncoin') },   // la 030 n'est pas passée : colonne inconnue
};   // X : la lecture d'`abonnements` répond 400 (colonne `plan` inconnue : 028 pas passée)
const TOUS = { ...VENDEURS, ...VENDEURS2 };
const lettre = (own) => Object.keys(TOUS).find((k) => TOUS[k] === own) || '?';
let memos, lus;
const vendeur = (own) => {
  const L = lettre(own);
  const ordre = (tx, eur) => ({ transaction_id: tx, title: 'Paire ' + tx, status: 'Commande finalisée', date: new Date(DANS).toISOString(), price: { amount: String(eur), currency_code: 'EUR' } });
  const conv = (uid, item, conv) => ({ id: `harvest_${uid}_conv_${conv}`, data: { payload: { conversation: { opposite_user: { id: 777 }, transaction: { item_id: item },
    messages: [{ entity_type: 'offer_request_message', entity: { user_id: 777, status: 10, current: true, price: { amount: '90' }, offer_request_id: `${L}${conv}` } }] } } } });
  return [
    { id: 'main', data: { vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {}, vrm_widget_token: 'jeton-' + L,
      vinted_annonce_numeros: { 9011: { numero: '1', min: '80' }, 9012: { numero: '2', min: '80' } } } },
    { id: 'harvest_11_orders_sold', data: { capturedAt: CAPTE, payload: { my_orders: [ordre(1101, 40)] }, resume: { txns: [] } } },
    { id: 'harvest_12_orders_sold', data: { capturedAt: CAPTE, payload: { my_orders: [ordre(1201, 500)] }, resume: { txns: [] } } },
    { id: 'harvest_11_txn_1101', meta: { id: '1101', status: '450', status_updated_at: VERSE }, data: {} },
    { id: 'harvest_12_txn_1201', meta: { id: '1201', status: '450', status_updated_at: VERSE }, data: {} },
    { id: 'lbc_ventes', data: { ventes: {} } },
    { id: 'push_subs', data: { subs: [{ endpoint: 'https://fcm.googleapis.com/' + L + '1', keys: {} }] } },
    // Les ventes apprises par e-mail ce mois-ci (le repli du widget) : le compte est celui de
    // l'adresse de réception (`uid`, rangé par api/email-inbound.js).
    { id: 'email_sale_a' + L, data: { type: 'vente', prix: '40,00', uid: '11', account: 'vendeur', receivedAt: '2026-10-02T09:00:00.000Z' } },
    { id: 'email_sale_b' + L, data: { type: 'vente', prix: '500,00', uid: '12', account: 'achats', receivedAt: '2026-10-03T09:00:00.000Z' } },
    conv('11', 9011, 1), conv('12', 9012, 2),
    ...(Object.values(VENDEURS2).includes(own) ? autresSites() : []),
    ...Object.entries(memos[own] || {}).map(([id, data]) => ({ id, data })),
  ];
};
// (9 nov., soir) Deux comptes sur chaque autre plateforme, à la forme réelle des lignes.
const autresSites = () => {
  const d = new Date(DANS).toISOString();
  const lbc = (tx, eur, compte) => ({ txId: tx, title: 'Paire ' + tx, isSeller: true, price: eur * 100, dateVente: d, stepStatus: 'done', account: compte });
  const eb = (id, eur) => ({ orderId: id, orderPaymentStatus: 'PAID', creationDate: d, lineItems: [{ title: 'Paire ' + id }],
    paymentSummary: { totalDueSeller: { value: String(eur + 5), currency: 'EUR' } }, totalMarketplaceFee: { value: '5', currency: 'EUR' } });
  const vc = (eur, compte) => ({ titre: 'Paire vc', date: d, compte, etat: 'Vendu', montant: { valeur: eur, cle: 'payout', devise: 'EUR' }, prixVente: { valeur: eur, cle: 'sellerPrice', devise: 'EUR' } });   // (18 déc.) le prix de vente LU : le CA déclaré l'exige
  return [
    { id: 'lbc_ventes', data: { ventes: { LT1: lbc('LT1', 60, 'lbc-account:L1'), LT2: lbc('LT2', 600, 'L2') } } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'vend' }, { cle: '0123456789abcdef', pseudo: 'achete' }] } },
    { id: 'ebay_orders', data: { orders: [eb('E1', 70)] } },
    { id: 'ebay_orders_0123456789abcdef', data: { orders: [eb('E2', 700)] } },
    { id: 'vc_ventes', data: { ventes: { V1: vc(80, 'v1'), V2: vc(800, 'v2') } } },
    { id: 'vc_listings', data: { liens: {} } },
  ];
};
const rep = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const chemin = (obj, p) => p.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function projette(ligne, select) {
  if (!select || select === '*') return ligne;
  const out = {};
  for (const item of select.split(',')) {
    const [alias, expr] = item.includes(':') ? item.split(/:(.+)/) : [item, item];
    const morceaux = expr.split(/->>?/);
    const base = morceaux.shift();
    let v = base === 'meta' ? ligne.meta : base === 'data' ? ligne.data : ligne[base];
    if (morceaux.length) v = chemin(v, morceaux);
    if (/->>/.test(expr) && v != null) v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v === undefined ? null : v;
  }
  return out;
}
const filtreId = (id, q) => {
  const eq = /(?:^|&)id=eq\.([^&]+)/.exec(q), like = /(?:^|&)id=like\.([^&]+)/.exec(q);
  if (eq) return id === eq[1];
  if (like) { const re = require('./_like.cjs').likeRegex(like[1]); return re.test(id); }
  return true;
};
global.fetch = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url)), m = (opts.method || 'GET').toUpperCase();
  if (!u.includes('/rest/v1/')) return rep({}, 404);
  const [table, q = ''] = u.split('/rest/v1/')[1].split('?');
  const own = (/(?:^|&)owner=eq\.([^&]+)/.exec(q) || [])[1] || null;
  if (table === 'rpc/vrm_acces_pour') return rep(true);
  if (m === 'POST' && table === 'app_data') {
    for (const l of JSON.parse(opts.body || '[]')) (memos[l.owner] = memos[l.owner] || {})[l.id] = l.data;
    return rep('', 201);
  }
  if (m !== 'GET') return rep('', 204);
  lus.push(u);
  const select = (/(?:^|&)select=([^&]+)/.exec(q) || [])[1] || '';
  if (table === 'abonnements') {
    // La vraie forme : `select=statut,plan,compte_vendeur` ; 028 absente ⇒ 400 (PGRST204/42703).
    if (own === X || own === X2) return rep({ code: '42703', message: 'column abonnements.plan does not exist' }, 400);
    // (9 nov., soir) N2 : la 030 n'est pas passée — demander `comptes_vendeurs` ⇒ 400.
    if (own === N2 && /comptes_vendeurs/.test(select)) return rep({ code: '42703', message: 'column abonnements.comptes_vendeurs does not exist' }, 400);
    const l = ABOS[own];
    return rep(l ? [projette({ owner: own, ...l }, select)] : []);
  }
  if (table === 'app_data' && /select=owner&limit=1/.test(q)) return rep([{ owner: S }]);
  if (table === 'app_data' && /id=eq\.main/.test(q) && !own) return rep(Object.values(TOUS).map((o) => projette({ owner: o, id: 'main', data: vendeur(o)[0].data }, select)));
  if (!own) return rep([]);
  if (table === 'vinted_accounts') return rep([{ vinted_user_id: 11, login: 'vendeur' }, { vinted_user_id: 12, login: 'achats' }].map((c) => projette(c, select)));
  if (table !== 'app_data') return rep([]);
  if (!Object.values(TOUS).includes(own)) return rep([]);
  // Une ligne par id (la dernière posée gagne : les autres plateformes des vendeurs « 2 »).
  const parId = new Map(); for (const l of vendeur(own)) parId.set(l.id, l);
  return rep([...parId.values()].filter((l) => filtreId(l.id, q)).map((l) => projette({ ...l, owner: own }, select)));
};
const res = () => ({ code: null, corps: null, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, setHeader() {}, end() { return this; } });
const euros = (x) => `${Number(x).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Number(x)) ? 0 : 2, maximumFractionDigits: 2 })} €`.replace(/\s+/g, ' ');

// ── LA RÈGLE DE L'APP, extraite d'App.jsx (jamais recopiée) ─────────────────
async function regleApp() {
  require('./_source-app.cjs');
  const parser = require(path.join(RACINE, 'node_modules', '@babel', 'parser'));
  const src = require('./_source-app.cjs').sourceApp();
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const ctx = vm.createContext({});
  const plR = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
  for (const k of Object.keys(plR)) ctx[k] = plR[k];
  for (const n of ast.program.body) {
    const d0 = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    if (!d0 || d0.type !== 'VariableDeclaration') continue;
    for (const d of d0.declarations) if (d.id && ['compteEcarteChoix', 'compteEcarteRegle'].includes(d.id.name)) vm.runInContext('const ' + src.slice(d.start, d.end) + `;\nthis.${d.id.name} = ${d.id.name};`, ctx);
  }
  return { ctx, plR };
}

(async () => {
  memos = {}; lus = [];
  let cron, widget, owner, bilanMois, banc;
  try { const mod = await import('file://' + path.join(RACINE, 'api', 'ship-reminders.js')); cron = mod.default; banc = mod._banc; } catch (e) { dit(false, 'api/ship-reminders.js se charge', e.message); }
  try { widget = (await import('file://' + path.join(RACINE, 'api', 'widget.js'))).default; } catch (e) { dit(false, 'api/widget.js se charge', e.message); }
  try { owner = await import('file://' + path.join(RACINE, 'api', '_lib', 'owner.js')); } catch (e) { dit(false, 'api/_lib/owner.js se charge', e.message); }
  try { bilanMois = await import('file://' + path.join(RACINE, 'api', '_lib', 'bilan-mois.js')); } catch (e) { dit(false, 'api/_lib/bilan-mois.js se charge', e.message); }
  let app = null;
  try { app = await regleApp(); } catch (e) { dit(false, 'la règle de l’app (compteEcarteRegle) se lit dans App.jsx', e.message); }

  // Ce que dit L'APP pour chaque vendeur : l'offre telle que le serveur la lui rendrait
  // (mode abonnement : propriétaire ⇒ Pro ; statut résilié ⇒ aucune offre ; pas su ⇒ null).
  const regleAttendue = (o) => {
    if (!app) return null;
    if (o === O) return app.plR.regleVentes({ proprietaire: true });
    if (o === X) return null;
    const l = ABOS[o];
    return l && ['active', 'trialing', 'past_due'].includes(l.statut) ? app.plR.regleVentes({ plan: l.plan, comptesVendeurs: l.comptes_vendeurs }) : app.plR.regleVentes(null);
  };
  const attendu = (o) => {
    const r = regleAttendue(o);
    // Une app sans `compteEcarteRegle` (code d'avant) : le contrôle le dit (plus bas) et juge
    // le serveur sur la composition de l'app d'alors (`compteEcarteChoix || venteHorsPlan`).
    const ecarte = app && typeof app.ctx.compteEcarteRegle === 'function' ? app.ctx.compteEcarteRegle
      : (u, m, p, rr) => !!(app && ((typeof app.ctx.compteEcarteChoix === 'function' && app.ctx.compteEcarteChoix(u, m, p)) || app.plR.venteHorsPlan(rr, u)));
    const ventes = [{ uid: '11', eur: 40 }, { uid: '12', eur: 500 }].filter((v) => !ecarte(v.uid, new Set(), {}, r));
    return { n: ventes.length, eur: ventes.reduce((s, v) => s + v.eur, 0) };
  };
  dit(!!app && typeof app.ctx.compteEcarteRegle === 'function', 'App.jsx porte la règle PURE `compteEcarteRegle(uid, masques, panneau, regle)` (celle que le serveur recopie)');
  if (app) {
    const eS = attendu(S), eV = attendu(V), eP = attendu(P);
    dit(eS.n === 0 && eV.n === 2 && eV.eur === 540 && eP.n === 2, 'la règle de l’APP (compteEcarteRegle + plan-regle) : Solo Leboncoin ⇒ aucune vente Vinted ; Solo Vinted ⇒ ses 2 comptes · 540 € ; Pro ⇒ 2 ventes · 540 €', JSON.stringify({ S: eS, V: eV, P: eP }));
  }

  console.log('\n── 1. Le bilan de la semaine (cron du lundi, la vraie route)');
  await essaie('bilan semaine', async () => {
    Date.now = () => LUNDI;
    try { const r = res(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query: {} }, r); dit(r.code === 200 || r.code === 500, 'le cron a tourné', `HTTP ${r.code}`); }
    finally { Date.now = vraiNow; }
    for (const [L, o] of Object.entries(VENDEURS)) {
      // (16 nov.) Le bilan de FIN DE MOIS (15 nov., `bilan-mois-…`) part aussi un lundi 5 : seul le bilan de la SEMAINE est jugé ici.
      const b = pushes.filter((p) => /^bilan-(?!mois-)/.test(p.tag || '') && p.endpoint.endsWith('/' + L + '1'));
      const e = attendu(o);
      // (8 nov., api/_lib/notif-belle.js) les lignes du corps sont jointes par des espaces.
      const corps = String((b[0] && b[0].body) || '').replace(/\s+/g, ' ');
      const nom = { S: 'Solo Leboncoin (vend sur Vinted)', V: 'Solo Vinted (tous ses comptes)', P: 'Pro', X: 'offre illisible (pas su)', C: 'Solo résilié', O: 'propriétaire (ligne Solo)' }[L];
      // (14 déc., fix-mails-bilan-masse) la notification du dimanche est rédigée par `redigerBilanSemaine` (colis en tête,
      // puis « vendu X € (N ventes) · reçu Y € ») : la RÈGLE jugée ne change pas (montant et nombre sans « au moins »).
      const vendu = e.n === 0 ? 'aucune vente' : `vendu ${euros(e.eur)} (${e.n} vente${e.n > 1 ? 's' : ''})`;
      dit(b.length === 1 && corps.split(' · ').map(minusculeTete).includes(vendu), `${L} — ${nom} : « ${vendu} », sans réserve`, corps || `${b.length} bilan(s)`);
      dit(corps.split(' · ').map(minusculeTete).includes(`reçu ${euros(e.eur)}`), `${L} — « Reçu : ${euros(e.eur)}. » (même règle, au jour du versement)`);
    }
    const lAbo = lus.filter((u) => /\/rest\/v1\/abonnements\?.*select=[^&]*plan[^&]*comptes_vendeurs/.test(u));
    dit(lAbo.length > 0 && lAbo.every((u) => /owner=eq\.[0-9a-f-]{36}/.test(u) && /select=statut,plan,comptes_vendeurs/.test(u) && !/select=\*|select=data/.test(u)), 'l’offre est lue par vendeur (owner=eq.), projetée (statut, plan, comptes_vendeurs) — jamais select=data', `${lAbo.length} lecture(s)`);
  });

  console.log('\n── 2. Un compte pas relu : réclamé seulement s’il est dans l’offre');
  await essaie('pas réclamé', async () => {
    memos = {}; pushes.length = 0;
    const vieux = new Date(Date.parse('2026-10-01T09:00:00Z')).toISOString();
    // Le compte 12 (achat) lu jeudi : en Solo, il n'est dans aucun total ⇒ jamais « au moins … sans achats ».
    Date.now = () => LUNDI + 86400000;   // le mardi (rattrapage) : nouveau passage, mémo vidé
    const orig = global.fetch;
    global.fetch = async (url, opts) => {
      const r = await orig(url, opts);
      if (/harvest_%25_orders_sold|harvest_%_orders_sold/.test(decodeURIComponent(String(url)))) {
        const j = await r.json();
        for (const l of j) if (/^harvest_12_/.test(l.id)) l.cap = vieux;
        return rep(j);
      }
      return r;
    };
    try { const r = res(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query: {} }, r); }
    finally { Date.now = vraiNow; global.fetch = orig; }
    const corpsDe = (L) => String((pushes.find((p) => /^bilan-(?!mois-)/.test(p.tag || '') && p.endpoint.endsWith('/' + L + '1')) || {}).body || '').replace(/\s+/g, ' ');
    const s = corpsDe('S'), v = corpsDe('V'), pp = corpsDe('P');
    dit(!/au moins|achats/.test(s), 'S (Solo Leboncoin) : le compte Vinted lu jeudi est hors offre, il n’est pas réclamé — aucun « au moins », aucun nom', s || '(pas de bilan)');
    dit(/au moins/.test(v), 'V (Solo Vinted) : le compte 12 est un compte Vinted, DANS l’offre ⇒ « au moins » comme en Pro', v);
    // (14 déc., fix-mails-bilan-masse, défaut 4) le NOM du compte pas relu n'est plus dans le corps de la notification (il
    // mangeait la ligne des colis) : l'écran « Ma semaine » le nomme. La règle jugée : Pro ⇒ « au moins ».
    dit(/au moins/.test(pp), 'P (Pro) : le même compte lu jeudi ⇒ « au moins » (témoin : la donnée déclenche)', pp);
  });

  console.log('\n── 3. Le bilan du mois (les lectures du cron, `calculerBilan`)');
  await essaie('bilan mois', async () => {
    memos = {};
    for (const [L, o] of Object.entries(VENDEURS)) {
      const d = await owner.contexteVendeur.run({ owner: o }, () => banc.lireDonneesBilan());
      const mois = { ym: '2026-09', debut: Date.parse('2026-08-31T22:00:00Z'), fin: Date.parse('2026-09-30T22:00:00Z') + 86400000 * 2, libelle: 'septembre 2026' };
      const b = bilanMois.calculerBilanMois({ d, pub: null, mois, maintenant: LUNDI });
      const e = attendu(o);
      const v = (b && (b.vendu || (b.bilan && b.bilan.vendu))) || {};
      dit(v.n === e.n && Math.round(v.eur) === e.eur, `${L} — bilan du mois : ${e.n} vente(s) · ${euros(e.eur)}`, JSON.stringify({ n: v.n, eur: v.eur, etat: v.etat }));
    }
  });

  console.log('\n── 4. Le widget (repli sur les e-mails de vente : aucune photo publiée par l’app)');
  await essaie('widget', async () => {
    memos = {};
    for (const [L, o] of Object.entries(VENDEURS)) {
      const w = res();
      Date.now = () => LUNDI;
      try { await widget({ method: 'GET', headers: {}, query: { k: 'jeton-' + L } }, w); } finally { Date.now = vraiNow; }
      const e = attendu(o);
      const c = w.corps || {};
      // (1er janv. 2027) Des e-mails seuls ne prouvent pas « aucune vente » (src/periodeLue.js) : sans vente vue, le texte « — », jamais 0 ni `null` (l'ancien script de l'iPhone).
      const su = e.n > 0 ? [e.n, e.eur] : ['—', '—'];
      dit(w.code === 200 && c.moneySource === 'emails' && c.salesMonth === su[0] && c.moneyMonth === su[1], `${L} — widget : ${e.n} vente(s) ce mois · ${euros(e.eur)} (e-mails)`, `HTTP ${w.code} · ${c.salesMonth} · ${c.moneyMonth} · ${c.moneySource}`);
    }
  });

  console.log('\n── 5. Le rappel des offres au prix mini');
  await essaie('offres mini', async () => {
    memos = {}; pushes.length = 0;
    Date.now = () => LUNDI;
    try { const r = res(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query: {} }, r); }
    finally { Date.now = vraiNow; }
    for (const [L, o] of Object.entries(VENDEURS)) {
      const n = pushes.filter((p) => p.tag === 'offremini' && p.endpoint.endsWith('/' + L + '1'));
      const r = regleAttendue(o);
      const attenduN = ['11', '12'].filter((u) => !(app && app.plR.venteHorsPlan(r, u))).length;
      const m = memos[o] && memos[o].offres_mini_dedup;
      const oids = (m && m.oids) || [];
      dit(n.length === (attenduN ? 1 : 0) && oids.length === attenduN,
        `${L} — ${attenduN === 0 ? 'Vinted hors offre : aucune offre ne sonne' : 'les deux offres Vinted sonnent'}`, `${n.length} notif · offres ${JSON.stringify(oids)}`);
    }
  });

  console.log('\n── 6. Solo par plateforme : deux comptes Leboncoin, deux eBay, deux Vestiaire (bilan de la semaine)');
  await essaie('solo plateformes', async () => {
    memos = {}; pushes.length = 0;
    Date.now = () => LUNDI;
    try { const r = res(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query: {} }, r); }
    finally { Date.now = vraiNow; }
    // Reçu (au versement) : Vinted et Leboncoin (date de vente) et eBay ; Vestiaire sans date de versement n'y est pas.
    const ATT = { S2: [2, 660, 'Solo Leboncoin : ses deux comptes', 660], E2: [2, 770, 'Solo eBay : ses deux comptes', 770], P2: [8, 2850, 'Toutes les plateformes', 1970],
      A2: [8, 2850, 'Solo d’avant les CGV du 19 déc. (plan « pas su »)', 1970], X2: [8, 2850, 'offre illisible (pas su)', 1970], N2: [8, 2850, 'Solo, base sans la 030 : pas su, rien bridé', 1970] };
    for (const [L, [n, eur, nom, recu]] of Object.entries(ATT)) {
      const b = pushes.filter((p) => /^bilan-(?!mois-)/.test(p.tag || '') && p.endpoint.endsWith('/' + L + '1'));
      const corps = String((b[0] && b[0].body) || '').replace(/\s+/g, ' ');
      const vendu = `vendu ${euros(eur)} (${n} vente${n > 1 ? 's' : ''})`;   // (14 déc.) la forme de `redigerBilanSemaine`
      dit(b.length === 1 && corps.split(' · ').map(minusculeTete).includes(vendu), `${L} — ${nom} : « ${vendu} »`, corps || `${b.length} bilan(s)`);
      dit(corps.split(' · ').map(minusculeTete).includes(`reçu ${euros(recu)}`), `${L} — « Reçu : ${euros(recu)}. » (même règle, au versement)`);
    }
    // Le bilan du mois : les mêmes lectures, le même calcul.
    for (const [L, o] of Object.entries(VENDEURS2)) {
      const d = await owner.contexteVendeur.run({ owner: o }, () => banc.lireDonneesBilan());
      const mois = { ym: '2026-09', debut: Date.parse('2026-08-31T22:00:00Z'), fin: Date.parse('2026-09-30T22:00:00Z') + 86400000 * 2, libelle: 'septembre 2026' };
      const b = bilanMois.calculerBilanMois({ d, pub: null, mois, maintenant: LUNDI });
      const v = (b && (b.vendu || (b.bilan && b.bilan.vendu))) || {};
      const [n, eur] = ATT[L];
      dit(v.n === n && Math.round(v.eur) === eur, `${L} — bilan du mois : ${n} vente(s) · ${euros(eur)}`, JSON.stringify({ n: v.n, eur: v.eur }));
    }
    // (23 déc.) Le passage du matin des PAUSES d'abonnement (api/_lib/pause-abonnement.js `passagePauses`) lit, lui, toutes les
    // lignes qui portent une pause : une lecture globale du cron, projetée (owner, statut, maj, comptes_vendeurs) — jugée à part.
    const lPause = lus.filter((u) => /\/rest\/v1\/abonnements\?.*comptes_vendeurs-%3Epause=not\.is\.null|\/rest\/v1\/abonnements\?.*comptes_vendeurs->pause=not\.is\.null/.test(u));
    dit(lPause.every((u) => /select=owner,statut,maj,comptes_vendeurs/.test(u) && !/select=\*|select=data/.test(u)), 'le passage des pauses lit ses lignes projetées (owner, statut, maj, comptes_vendeurs) — jamais select=data', `${lPause.length} lecture(s)`);
    const lAbo = lus.filter((u) => /\/rest\/v1\/abonnements\?.*comptes_vendeurs/.test(u) && !lPause.includes(u));
    dit(lAbo.length > 0 && lAbo.every((u) => /owner=eq\.[0-9a-f-]{36}/.test(u) && !/select=\*|select=data/.test(u)), 'la plateforme Solo est lue par vendeur, projetée (`comptes_vendeurs`) — jamais select=data', `${lAbo.length} lecture(s)`);
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
