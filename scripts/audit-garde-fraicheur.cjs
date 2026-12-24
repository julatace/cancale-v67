#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE CHIEN DE GARDE DE LA FRAÎCHEUR (1er déc.) — api/_lib/garde-fraicheur.js
//  Le 23 nov., `/api/v2/my_orders` a répondu 404 : 9 jours sans ventes ni achats,
//  annonces et messages toujours frais, personne prévenu. Julien : « je veux que
//  toutes les données soient beaucoup plus fiables ».
//  S  le VRAI passage du cron (`_banc.gardeFraicheur` d'api/ship-reminders.js :
//     fetchPaginated + scoped + getRow + ecrireDedup + sendPushToAll) EXÉCUTÉ contre
//     une fausse base PostgREST qui sert les VRAIES formes de lignes (owner/id/data/
//     meta/updated_at, projections `x:data->>y` / `meta->>`, filtres like/in/gte/is.null,
//     pagination `Range`), téléphones interceptés (web-push) :
//       S1 frères frais, ventes et achats arrêtés le 23 nov. ⇒ les incidents écrits
//          (cause « site », `geste:false`) et montés à l'Administration, AUCUNE notification
//          (24 déc., §2.7 : « On corrige » n'est pas un geste pour le vendeur) ;
//       S2 rejoué ⇒ rien (une fois par incident) ;
//       S3 les ventes et achats relus ⇒ l'incident s'efface, rien envoyé ;
//       S4 revenu plus tard ⇒ un NOUVEL incident (toujours rien poussé) ;
//       S5 tout s'arrête parce que l'extension est fermée ⇒ « Extension VRM pas
//          ouverte depuis 4 jours », jamais « Vinted a changé » ;
//       S6 un seul compte ⇒ « Ventes de … en retard » (pas « Vinted a changé ») ;
//          avec des 404 comptés par un navigateur qui a VU ce compte ⇒ « site », rien poussé ;
//          les 404 d'un navigateur ouvert sur un AUTRE compte, ou la route morte quand la
//          nouvelle liste a lu ⇒ pas un indice (« Ventes de … en retard ») ;
//       S7 un compte pas visité (tout vieux) pendant qu'un autre est frais ⇒ rien ;
//          compte masqué ⇒ rien ; flux jamais lu ⇒ rien ;
//       S8 lecture ratée ⇒ rien écrit ni envoyé ; ligne pas écrite ⇒ rien envoyé ;
//          famille coupée ⇒ ligne écrite, rien envoyé ;
//       S9 eBay, e-mails reçus, suivi transporteur, Vestiaire ;
//       S10 jamais `select=data` sur une moisson ;
//       S12 LE 24 DÉC. (la vraie forme mesurée, comptes inventés) : un compte que Vinted
//          freine (403, prudence, pause) ⇒ rien ; ses ventes lues par le DÉTAIL des
//          transactions ⇒ rien ; une VRAIE cassure (404 de la route actuelle sur tous les
//          comptes, rien rangé) ⇒ incident « site » + Administration, rien poussé ; les avis
//          jamais poussés ;
//  W  le câblage : matin ET soir, la ligne avant l'envoi, catégorie « capture » ;
//  A  l'app : la ligne de « Tout va bien ? » et « données du … » (src/fraicheurIncidents.js) ;
//  M  `--prouve` : chaque règle réaffaiblie ⇒ ROUGE.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const path = require('path'), fs = require('fs');
const { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const LIB = path.join(R, 'api', '_lib', 'garde-fraicheur.js');
const CRON = path.join(R, 'api', 'ship-reminders.js');
const APP = path.join(R, 'src', 'fraicheurIncidents.js');

if (process.argv.includes('--prouve')) {
  const MUTS = [
    ['l’âge seul suffit (frères ignorés)', LIB, 'const sig = poulsFrais && age > F.max && pouls - t > F.max;', 'const sig = age > F.max;'],
    ['frères pas exigés frais', LIB, 'const poulsFrais = pouls && maintenant - pouls <= POULS_FRAIS_MS;', 'const poulsFrais = true;'],
    ['un incident déjà dit resonne', LIB, 'const deja = avant[i.cle];', 'const deja = null;'],
    ['un incident fini reste', LIB, 'const incidents = {}, neufs = [];', 'const incidents = { ...avant }, neufs = [];'],
    ['extension muette jamais dite', LIB, 'if (extensionMuette && actifs.length) {', 'if (false) {'],
    ['un compte seul pris pour Vinted', LIB, 'const site = l.length >= 2 || l.some((x) => x.indice);', 'const site = true;'],
    ['404 de l’extension ignorés', LIB, 'const site = l.length >= 2 || l.some((x) => x.indice);', 'const site = l.length >= 2;'],
    ['compte masqué compté', LIB, 'const actifs = comptes.filter((c) => !c.ecarte);', 'const actifs = comptes;'],
    ['envoi sans ligne écrite', LIB, "if (!(await ecrireMemo(d.ligne))) return { fait: false, raison: 'ligne non écrite — rien envoyé', n: liste.length };", 'await ecrireMemo(d.ligne);'],
    ['lecture ratée prise pour vide', LIB, '!Array.isArray(comptesL) || ', ''],
    ['e-mails : volume oublié', LIB, 'ts.length >= EMAILS_VOLUME && ', ''],
    ['suivi : colis fini compté', LIB, "if (!t || t.fini === true || t.fini === 'true' ||", 'if (!t ||'],
    ['eBay : principal sous-entendu surveillé', LIB, '      if (c.implicite) continue;\n', ''],
    ['soir oublié', CRON, "  try { fraicheur = await gardeFraicheur(); } catch (e) { fraicheur = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }\n  return { ...out, rappels", '  return { ...out, rappels'],
    ['envoi hors catégorie', CRON, 'sendPushToAll({ cat: CAT_CAPTURE, ...notif,', 'sendPushToAll({ ...notif,'],
    ['moisson lue entière', LIB, "captures: (fam) => `app_data?id=like.harvest_%25_${fam}&meta->>supprime=is.null&select=${SELECT_CAPTURES}`", "captures: (fam) => `app_data?id=like.harvest_%25_${fam}&meta->>supprime=is.null&select=data,${SELECT_CAPTURES}`"],
    ['toutes les moissons lues', LIB, "captures: (fam) => `app_data?id=like.harvest_%25_${fam}&", "captures: (fam) => `app_data?id=like.harvest_%25&"],
    ['widget : nombre vieux montré', path.join(R, 'api', '_lib', 'enligne-widget.js'), 'if (maintenant - t > ENLIGNE_WIDGET_MS) return', 'if (false) return'],
    ['widget : nombre sans date montré', path.join(R, 'api', '_lib', 'enligne-widget.js'), "if (!t) return { online: null,", "if (!t) return { online: n,"],
    ['en ligne figé jamais dit', LIB, 'if (Number.isFinite(t) && maintenant - t > ENLIGNE_INCIDENT_MS) out.push(', 'if (false) out.push('],
    ['app : incident sans clé montré', APP, "if (!inc || typeof inc !== 'object' || !inc.cle) continue;", "if (!inc || typeof inc !== 'object') continue;"],
    ['app : date « données du » sur le mauvais écran', APP, 'if (!fluxDe(i).some((f) => voulus.has(f))) continue;', ''],
    // (24 déc.) Le compte freiné, la route morte, les navigateurs d'un autre compte, le détail des transactions, le push sans geste.
    ['compte freiné jugé', LIB, '      if (freines[c.id]) continue;', ''],
    ['route morte comptée', LIB, "if (morte && Number(N[`lecture_commandes_nouvelle_lue_${morte[1]}`]) > 0) continue;", ''],
    ['404 d’un autre compte attribué', LIB, 'if (uid != null && !(a.vus && a.vus[uid])) continue;', ''],
    ['route actuelle des commandes ignorée', LIB, "['nouvelle_ratee_sold', 'ventes'], ", ''],
    ['détail des transactions ignoré', LIB, 'const t = Math.max(l[F.fam], preuves[F.flux] || 0);', 'const t = l[F.fam];'],
    ['achat pris pour une vente', LIB, "r.cote === 'seller' ? 'ventes'", "r.cote ? 'ventes'"],
    ['navigateur à plusieurs comptes attribué', LIB, 'if (ids.length === 1 && a.refus > 0) out[ids[0]] = true;', 'if (a.refus > 0) for (const x of ids) out[x] = true;'],
    ['prudence ancienne comptée', LIB, 'if (fin && fin > maintenant - REFUS_RECENT_MS && ', 'if (fin && '],
    ['cassure sans geste poussée', LIB, "export const avecGeste = (i) => !!i && !(", 'export const avecGeste = (i) => !!i || !('],
    ['freins illisibles pris pour aucun', LIB, "\n    || !Array.isArray(actions) || !Array.isArray(txn)) {", ') {'],
    ['admin : cassures sans geste oubliées', path.join(R, 'api', '_lib', 'admin-technique.js'), "if (!(i.cause === 'site' || i.site === 'suivi')) continue;", 'continue;'],
  ];
  const origines = new Map();
  const remettre = () => { for (const [f, t] of origines) fs.writeFileSync(f, t); };
  process.on('exit', remettre);
  let rouges = 0;
  for (const [nom, f, avant, apres] of MUTS) {
    const src = origines.get(f) || fs.readFileSync(f, 'utf8');
    origines.set(f, src);
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); rouges = -999; continue; }
    try {
      fs.writeFileSync(f, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { cwd: R, encoding: 'utf8', timeout: 180000 });
      const rouge = r.status !== 0;
      if (rouge) rouges++;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}`);
    } finally { fs.writeFileSync(f, src); }
  }
  remettre();
  const bon = rouges === MUTS.length;
  console.log(`\n${bon ? '✅' : '❌'} ${rouges}/${MUTS.length} mutations rouges`);
  process.exit(bon ? 0 : 1);
}

process.env.CRON_SECRET = 'cle-banc-fraicheur';
const OWNER = '11111111-2222-3333-4444-555555555555', AUTRE = '66666666-7777-4888-9999-000000000000';
process.env.VRM_OWNER_UID = OWNER;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const H = 3600e3, J = 24 * H;
const T = Date.parse('2026-12-01T09:00:00Z');
const iso = (t) => new Date(t).toISOString();

// ── LA FAUSSE BASE : lignes { owner, id, data, meta, updated_at } ───────────
let lignes, comptesV, panne, requetes, ecritures, ecritKO;
const kk = (o, i) => o + '|' + i;
const metaDe = (data, meta) => Object.assign({}, data && data.capturedAt != null ? { capturedAt: data.capturedAt } : {}, meta || {});
const poser = (id, data, { owner = OWNER, meta = null, updated_at = null } = {}) => lignes.set(kk(owner, id), { owner, id, data, meta: metaDe(data, meta), updated_at: updated_at || iso(T - 400 * J) });
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': status >= 500 ? 'text/html' : 'application/json' } });
const KO = () => rep('<html>522</html>', 522);
const chemin = (d, segs) => { let x = d; for (const s of segs) { if (x == null) return undefined; x = x[s]; } return x; };
function projeter(sel, r) {
  if (!sel) return { ...r };
  const o = {};
  for (const p of sel.split(',')) {
    if (p === 'id' || p === 'owner' || p === 'updated_at') { o[p] = r[p]; continue; }
    if (p === 'data') { o.data = r.data; continue; }
    const m = /^(?:(\w+):)?(data|meta)((?:->>?\w+)+)$/.exec(p);
    if (!m) throw new Error('projection inconnue : ' + p);
    const segs = m[3].split(/->>?/).filter(Boolean);
    const v = chemin(r[m[2]], segs);
    o[m[1] || segs[segs.length - 1]] = /->>\w+$/.test(m[3]) ? (v == null ? null : (typeof v === 'object' ? JSON.stringify(v) : String(v))) : (v === undefined ? null : v);
  }
  return o;
}
const reLike = (motif) => new RegExp('^' + motif.replace(/[.()[\]^$+?{}|\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$');
function filtre(q, r) {
  for (const [k, v] of q.entries()) {
    if (['select', 'order', 'limit', 'on_conflict'].includes(k)) continue;
    let val;
    if (k === 'id' || k === 'owner' || k === 'updated_at') val = r[k];
    else { const m = /^(data|meta)((?:->>?\w+)+)$/.exec(k); if (!m) throw new Error('filtre inconnu : ' + k); val = chemin(r[m[1]], m[2].split(/->>?/).filter(Boolean)); }
    if (v.startsWith('eq.')) { if (String(val) !== v.slice(3)) return false; }
    else if (v.startsWith('like.')) { if (!reLike(v.slice(5)).test(String(val || ''))) return false; }
    else if (v.startsWith('in.(')) { if (!v.slice(4, -1).split(',').includes(String(val))) return false; }
    else if (v.startsWith('gte.')) { if (!(String(val || '') >= v.slice(4))) return false; }
    else if (v === 'is.null') { if (val != null) return false; }
    else throw new Error('opérateur inconnu : ' + k + '=' + v);
  }
  return true;
}
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const q = u.searchParams;
  const meth = (opts.method || 'GET').toUpperCase();
  const brut = decodeURIComponent(u.search);
  if (/\/rpc\//.test(u.pathname)) return rep(true);
  if (meth === 'GET') requetes.push(brut);
  if (u.pathname.endsWith('/vinted_accounts')) {
    if (panne.has('vinted_accounts')) return KO();
    const o = (q.get('owner') || '').replace(/^eq\./, '');
    return rep((comptesV[o] || []).map((a) => ({ vinted_user_id: a.vinted_user_id, login: a.login })));
  }
  if (!u.pathname.endsWith('/app_data')) return rep([]);
  if (meth === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: OWNER }]);
    const from = Number(String((opts.headers || {}).Range || '0-').split('-')[0]) || 0;
    if (from > 0) return rep([]);
    const idq = (q.get('id') || '').replace(/^eq\./, '');
    if (idq && panne.has(idq)) return KO();
    const out = [];
    for (const r of lignes.values()) {
      if (!filtre(q, r)) continue;
      if ([...panne].some((p) => r.id === p || (p.endsWith('*') && r.id.startsWith(p.slice(0, -1))))) return KO();
      out.push(projeter(q.get('select'), r));
    }
    return rep(out);
  }
  const prefer = String((opts.headers || {}).Prefer || '');
  if (meth === 'POST') {
    const l = JSON.parse(opts.body || '[]');
    const out = [];
    for (const x of l) {
      if (x.id === 'vrm_fraicheur') { ecritures.push(x.data); if (ecritKO) return KO(); }
      if (!x.owner) return rep({ message: 'sans vendeur' }, 400);
      const avant = lignes.get(kk(x.owner, x.id));
      if (avant && /ignore-duplicates/.test(prefer)) continue;
      lignes.set(kk(x.owner, x.id), { owner: x.owner, id: x.id, data: x.data, meta: metaDe(x.data, null), updated_at: (avant && avant.updated_at) || iso(T) });
      out.push({ id: x.id });
    }
    return rep(out, 201);
  }
  if (meth === 'PATCH') {
    const o = (q.get('owner') || '').replace(/^eq\./, ''), id = (q.get('id') || '').replace(/^eq\./, '');
    const r = lignes.get(kk(o, id));
    if (!r) return rep([]);
    const rev = q.get('data->>rev');
    if (rev === 'is.null' ? r.data.rev != null : rev && String(r.data.rev) !== rev.replace(/^eq\./, '')) return rep([]);
    const corps = JSON.parse(opts.body || '{}');
    lignes.set(kk(o, id), { ...r, data: corps.data, meta: metaDe(corps.data, null) });
    return rep([{ id }]);
  }
  return rep([]);
};

// ── LES VRAIES FORMES DES LIGNES ─────────────────────────────────────────────
const UID_A = '70001', UID_B = '70002', UID_C = '70003';
const moisson = (uid, type, t, extra = {}) => poser(`harvest_${uid}_${type}`, Object.assign({ type, uid, domain: 'www.vinted.fr', capturedAt: iso(t), nItems: 2, rev: 3,
  payload: type.startsWith('orders') ? { pagination: { current_page: 1, total_entries: 2 }, my_orders: [{ transaction_id: 15800000001, title: 'Article inventé', price: { amount: '40.0', currency_code: 'EUR' } }] }
    : type === 'listings' ? { items: [{ id: 5100000001, title: 'Article inventé' }] } : type === 'inbox' ? { conversations: [] } : { user: { id: Number(uid) } } }, extra));
const familles = ['orders_sold', 'orders_purchased', 'listings', 'inbox', 'profile', 'notifications', 'billing', 'feedbacks'];
const compteFrais = (uid, t = T - 1 * H) => familles.forEach((f) => moisson(uid, f, t));
const appareil = (id, at, { vus = {}, diag = {} } = {}) => poser(`ext_appareil_${id}`, {
  appareil: { nav: 'chrome', systeme: 'mac', paquet: 'chromium' }, ver: '5.440.1', code: '5.440.1', v: 1, atMs: at, at: iso(at), depassee: false, servie: '5.440.1', sante: {},
  flux: { vinted: { okAt: at, koAt: null, refus: [] } }, vus: { vinted: vus }, diag: { auj: { jour: '2026-12-01', n: diag }, hier: { jour: '2026-11-30', n: {} } },
});
const AP1 = 'a1b2c3d4e5f60718', AP2 = 'b1b2c3d4e5f60719';
function prepare() {
  lignes = new Map(); panne = new Set(); requetes = []; ecritures = []; ecritKO = false;
  comptesV = { [OWNER]: [{ vinted_user_id: UID_A, login: 'boutique_a' }, { vinted_user_id: UID_B, login: 'boutique_b' }], [AUTRE]: [{ vinted_user_id: '79999', login: 'autre_vendeur' }] };
  poser('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc-fraicheur', keys: { p256dh: 'x', auth: 'y' } }] });
  poser('main', { vinted_accounts_hidden: [] }); poser('panel_accounts_off', {}); poser('panel_comptes_etat', { comptes: {} }); poser('vrm_blocked_accounts', { uids: [] });
  // Un autre vendeur, lui aussi cassé : jamais lu ni dit chez celui-ci (cloisonnement).
  poser('harvest_79999_orders_sold', { type: 'orders_sold', uid: '79999', capturedAt: iso(T - 20 * J), payload: { my_orders: [] } }, { owner: AUTRE });
  poser('harvest_79999_listings', { type: 'listings', uid: '79999', capturedAt: iso(T - 1 * H), payload: { items: [] } }, { owner: AUTRE });
}
const LE_23 = Date.parse('2026-11-23T08:12:00Z');
function scene23nov() {
  prepare();
  for (const uid of [UID_A, UID_B]) { compteFrais(uid); moisson(uid, 'orders_sold', LE_23); moisson(uid, 'orders_purchased', LE_23 - 2 * H); }
  appareil(AP1, T - 1 * H, { vus: { [UID_A]: T - 1 * H } });
}

(async () => {
  const webpush = require(path.join(R, 'node_modules', 'web-push'));
  const pushes = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };
  let mod, P, O;
  try { mod = await import('file://' + CRON); } catch (e) { dit(false, 'api/ship-reminders.js se charge', String(e && e.stack)); }
  try { P = await import('file://' + path.join(R, 'api', '_lib', 'push.js')); O = await import('file://' + path.join(R, 'api', '_lib', 'owner.js')); } catch (e) { dit(false, 'push.js / owner.js', String(e)); }
  const garde = mod && mod._banc && mod._banc.gardeFraicheur;
  dit(typeof garde === 'function', 'S0 le passage du cron est là (`_banc.gardeFraicheur`)');
  if (typeof garde !== 'function') { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const lancer = async (t = T) => { pushes.length = 0; ecritures.length = 0; if (P.oublierPrefsVues) P.oublierPrefsVues(); return O.contexteVendeur.run({ owner: OWNER }, () => garde(t)); };
  const ligne = () => { const r = lignes.get(kk(OWNER, 'vrm_fraicheur')); return r ? r.data : null; };
  const cles = () => Object.keys((ligne() || {}).incidents || {}).sort().join(',');

  await essaie('S1', async () => {
    scene23nov();
    const r = await lancer();
    const p = pushes[0] || {};
    console.log(`     téléphone : « ${p.title} » / « ${p.body} »`);
    // (24 déc.) Règle §2.7 de Julien : « On corrige » n'est pas un geste pour LUI ⇒ plus de notification ; l'incident est écrit
    // (« Tout va bien ? », discret) et monte à l'Administration (S1i).
    dit(pushes.length === 0 && r && r.fait === true, 'S1 frères frais, ventes et achats arrêtés le 23 nov. ⇒ AUCUNE notification (rien à faire pour le vendeur)', JSON.stringify({ n: pushes.length, r, p }));
    const L = await import('file://' + LIB);
    const tx = L.texteIncidents(Object.values((ligne() || {}).incidents || {}), T) || {};
    dit(tx.title === 'Ventes et Achats en retard' && /^Vinted a changé ses pages : VRM ne les lit plus depuis le 23 nov\. On corrige\.$/.test(tx.body || '') && !/404|my_orders|harvest|api|flux/i.test(tx.title + tx.body), 'S1b le texte reste juste et sans jargon (« Ventes et Achats en retard » / « Vinted a changé ses pages… »)', JSON.stringify(tx));
    dit(cles() === 'casse:vinted:achats,casse:vinted:ventes', 'S1e la ligne `vrm_fraicheur` garde les deux incidents en cours', cles());
    const inc = (ligne() || {}).incidents || {};
    dit(inc['casse:vinted:ventes'] && inc['casse:vinted:ventes'].depuis === LE_23 && inc['casse:vinted:ventes'].cause === 'site' && inc['casse:vinted:ventes'].comptes === 2, 'S1f l’incident : depuis le 23 nov., cause « site », 2 comptes', JSON.stringify(inc['casse:vinted:ventes']));
    dit(!JSON.stringify(ligne()).includes('autre_vendeur') && !JSON.stringify(ligne()).includes('79999'), 'S1g rien d’un autre vendeur (lectures cloisonnées)');
    dit(Object.values(inc).every((i) => i.geste === false && i.notifieLe === null), 'S1h incidents marqués `geste:false`, jamais notifiés', JSON.stringify(inc));
    const A = await import('file://' + path.join(R, 'api', '_lib', 'admin-technique.js'));
    const pan = A.assemblerPannesSite([{ owner: OWNER, incidents: inc }, { owner: AUTRE, incidents: { 'casse:vinted:ventes': { ...inc['casse:vinted:ventes'], depuis: LE_23 + J } } }]) || [];
    const pv = pan.find((x) => x.cle === 'casse:vinted:ventes');
    dit(pan.length === 2 && pv && pv.vendeurs === 2 && pv.depuis === iso(LE_23) && !JSON.stringify(pan).includes(UID_A), 'S1i l’Administration les voit : clé, flux, 2 vendeurs, depuis le 23 nov., aucun n° de compte', JSON.stringify(pan));
  });

  await essaie('S2', async () => {
    const r = await lancer(T + 12 * H);
    dit(pushes.length === 0 && cles() === 'casse:vinted:achats,casse:vinted:ventes', 'S2 rejoué le soir ⇒ rien envoyé, les incidents restent', JSON.stringify({ n: pushes.length, r }));
  });

  await essaie('S3', async () => {
    for (const uid of [UID_A, UID_B]) { moisson(uid, 'orders_sold', T + 23 * H); moisson(uid, 'orders_purchased', T + 23 * H); }
    const r = await lancer(T + 24 * H);
    dit(pushes.length === 0 && cles() === '', 'S3 ventes et achats relus ⇒ l’incident s’efface, rien envoyé', JSON.stringify({ n: pushes.length, cles: cles(), r }));
  });

  await essaie('S4', async () => {
    const t = T + 5 * J;
    for (const uid of [UID_A, UID_B]) { ['listings', 'inbox', 'profile'].forEach((f) => moisson(uid, f, t - H)); }
    appareil(AP1, t - H);
    const r = await lancer(t);
    const o = ((ligne() || {}).incidents || {})['casse:vinted:ventes'] || {};
    dit(pushes.length === 0 && o.ouvertLe === iso(t) && cles() === 'casse:vinted:achats,casse:vinted:ventes', 'S4 la même cassure revenue plus tard ⇒ un NOUVEL incident (rouvert), rien poussé', JSON.stringify({ n: pushes.length, r, o }));
  });

  await essaie('S5', async () => {
    prepare();
    for (const uid of [UID_A, UID_B]) compteFrais(uid, T - 4 * J - 3 * H);
    appareil(AP1, T - 4 * J - 2 * H, { vus: { [UID_A]: T - 4 * J - 2 * H } });
    const r = await lancer();
    const p = pushes[0] || {};
    console.log(`     téléphone : « ${p.title} » / « ${p.body} »`);
    dit(pushes.length === 1 && cles() === 'extension', 'S5 tout arrêté, extension fermée ⇒ UN incident « extension »', JSON.stringify({ n: pushes.length, cles: cles(), r }));
    dit(/^Extension pas ouverte depuis 4 jours$/.test(p.title || '') && /^Tes données s’arrêtent au 27 nov\. Ouvre le navigateur/.test(p.body || ''), 'S5b « Extension pas ouverte depuis 4 jours » · « Tes données s’arrêtent au 27 nov. Ouvre le navigateur… »', `${p.title} / ${p.body}`);
    dit(!/a changé|On corrige/.test((p.title || '') + (p.body || '')), 'S5c jamais « Vinted a changé » quand c’est l’extension qui est fermée', p.body);
    await lancer(T + 12 * H);
    dit(pushes.length === 0, 'S5d rejoué ⇒ rien');
  });

  await essaie('S6', async () => {
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23);
    appareil(AP1, T - H);
    await lancer();
    const p = pushes[0] || {};
    dit(pushes.length === 1 && p.title === 'Ventes de boutique_a en retard' && /^VRM ne les lit plus depuis le 23 nov\. Ouvre Vinted sur ce compte\.$/.test(p.body || '') && !/a changé/.test(p.body || ''), 'S6 un seul compte ⇒ « Ventes de boutique_a en retard », le geste sur ce compte', `${p.title} / ${p.body}`);
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23);
    appareil(AP1, T - H, { vus: { [UID_A]: T - H }, diag: { lecture_orders_sold_404: 12 } });
    await lancer();
    const q = ((ligne() || {}).incidents || {})['casse:vinted:ventes'] || {};
    dit(pushes.length === 0 && q.cause === 'site' && q.geste === false, 'S6b un compte + 404 comptés par un navigateur qui l’a VU ⇒ « site », écrit, rien poussé', JSON.stringify({ n: pushes.length, q }));
    // (24 déc.) Les 404 d'un navigateur qui n'a vu qu'un AUTRE compte ne disent rien de celui-ci.
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23);
    appareil(AP1, T - H, { vus: { [UID_B]: T - H }, diag: { lecture_orders_sold_404: 14 } });
    await lancer();
    const q2 = pushes[0] || {};
    dit(pushes.length === 1 && q2.title === 'Ventes de boutique_a en retard', 'S6c les 404 d’un navigateur ouvert sur un AUTRE compte ⇒ pas un indice (« Ventes de boutique_a en retard »)', `${q2.title} / ${q2.body}`);
    // (24 déc.) La route morte essayée puis la nouvelle liste lue le même jour ⇒ pas un indice.
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23);
    appareil(AP1, T - H, { vus: { [UID_A]: T - H }, diag: { lecture_orders_sold_404: 14, lecture_commandes_nouvelle_lue_sold: 6 } });
    await lancer();
    const q3 = pushes[0] || {};
    dit(pushes.length === 1 && q3.title === 'Ventes de boutique_a en retard', 'S6d route morte `my_orders` en 404 + nouvelle liste lue ⇒ pas un indice', `${q3.title} / ${q3.body}`);
  });

  await essaie('S7', async () => {
    prepare();
    compteFrais(UID_A); compteFrais(UID_B, T - 3 * J);
    appareil(AP1, T - H);
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S7 un compte pas visité (tout vieux de 3 jours) pendant que l’autre est frais ⇒ rien', cles());
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23); moisson(UID_B, 'orders_sold', LE_23);
    poser('main', { vinted_accounts_hidden: [UID_A, UID_B] });
    appareil(AP1, T - H);
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S7b comptes masqués (hors des totaux) ⇒ rien', cles());
    prepare();
    ['listings', 'inbox', 'profile'].forEach((f) => { moisson(UID_A, f, T - H); moisson(UID_B, f, T - H); });
    appareil(AP1, T - H);
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S7c ventes jamais lues (aucune ligne) ⇒ rien (« pas su » ≠ cassé)', cles());
    prepare();
    for (const uid of [UID_A, UID_B]) compteFrais(uid, T - 3 * H);
    appareil(AP1, T - 2 * H);
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S7d tout frais ⇒ rien', cles());
    prepare();
    compteFrais(UID_A); compteFrais(UID_B, T - 3 * J); moisson(UID_B, 'orders_sold', T - 9 * J);
    appareil(AP1, T - H);
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S7e un compte pas ouvert depuis 3 jours (frères pas frais) ⇒ rien dit sur lui', cles());
  });

  await essaie('S8', async () => {
    scene23nov(); panne.add('harvest_*');
    const r = await lancer();
    dit(pushes.length === 0 && !ligne() && ecritures.length === 0 && r && r.fait === false, 'S8 lecture des moissons ratée ⇒ rien écrit, rien envoyé', JSON.stringify(r));
    scene23nov(); panne.add('vinted_accounts');
    const r2 = await lancer();
    dit(pushes.length === 0 && !ligne() && r2.fait === false, 'S8b lecture des comptes ratée ⇒ rien', JSON.stringify(r2));
    scene23nov(); panne.add('vrm_fraicheur');
    const r3 = await lancer();
    dit(pushes.length === 0 && ecritures.length === 0, 'S8c ligne `vrm_fraicheur` illisible ⇒ rien écrit, rien envoyé', JSON.stringify(r3));
    // (24 déc.) Un incident AVEC geste (un compte), puisque la cassure « site » ne part plus en notification.
    const sceneCompte = () => { prepare(); compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23); appareil(AP1, T - H); };
    sceneCompte(); await lancer();
    dit(pushes.length === 1, 'S8d0 témoin : un compte en retard ⇒ une notification', pushes.length);
    sceneCompte(); ecritKO = true;
    const r4 = await lancer();
    dit(pushes.length === 0 && ecritures.length === 1, 'S8d ligne pas écrite ⇒ rien envoyé', JSON.stringify(r4));
    // (11 déc., train des oubliés — #1851) La catégorie `capture` a sa propre famille « Pannes et arrêts »
    // (api/_lib/notif-textes.js) : c'est elle qui, coupée, fait taire l'alerte ; couper « Rappels » ne la coupe plus.
    sceneCompte(); poser('push_prefs', { familles: { pannes: false } });
    const r5 = await lancer();
    dit(pushes.length === 0 && cles() === 'casse:vinted:ventes', 'S8e famille « Pannes et arrêts » coupée ⇒ ligne écrite (l’app le dit), rien envoyé', JSON.stringify(r5));
  });

  await essaie('S9', async () => {
    // eBay : un compte actif relu il y a 3 jours ; le principal sous-entendu jamais surveillé.
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    poser('ebay_comptes', { comptes: [{ cle: '0123456789abcdef', pseudo: 'vendeur_ebay', principal: false, ajouteLe: T - 60 * J }] });
    poser('ebay_orders_0123456789abcdef', { orders: [], capturedAt: T - 3 * J });
    poser('ebay_orders', { orders: [], capturedAt: T - 30 * J });
    await lancer();
    dit(pushes.length === 1 && pushes[0].title === 'Commandes eBay en retard' && /eBay ne répond plus/.test(pushes[0].body) && cles() === 'casse:ebay:commandes', 'S9 eBay relu par le serveur il y a 3 jours ⇒ « Commandes eBay en retard »', JSON.stringify(pushes[0]));
    // E-mails : 12 reçus puis plus rien depuis 4 jours ; 3 seulement ⇒ rien (un vendeur qui vend peu).
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    for (let i = 0; i < 12; i++) poser(`email_reception_${'ab12cd34'}${i}`, { de: 'x' }, { updated_at: iso(T - 4 * J - i * 20 * H) });
    await lancer();
    dit(pushes.length === 1 && pushes[0].title === 'E-mails en retard' && cles() === 'casse:emails:reception', 'S9b 12 e-mails puis plus rien depuis 4 jours ⇒ « E-mails en retard »', JSON.stringify(pushes[0]));
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    for (let i = 0; i < 3; i++) poser(`email_reception_ab12cd3${i}`, { de: 'x' }, { updated_at: iso(T - 4 * J - i * H) });
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S9c 3 e-mails seulement ⇒ rien (le silence d’un vendeur calme n’est pas une panne)', cles());
    // Suivi : un colis au point relais pas relu depuis 2 jours ; un colis fini, lui, jamais.
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    poser('transp_mondialrelay_12345678', { horaires: null }, { meta: { suivi: '12345678', carrier: 'mondialrelay', etat: 'disponible', lu: iso(T - 2 * J), essai: iso(T - 2 * J), fini: null } });
    poser('transp_chronopost_XW1', { horaires: null }, { meta: { suivi: 'XW1', carrier: 'chronopost', etat: 'en_route', lu: iso(T - 9 * J), fini: 'true' } });
    await lancer();
    dit(pushes.length === 0 && cles() === 'casse:suivi:colis', 'S9d un colis au point relais pas relu depuis 2 jours ⇒ incident écrit (le colis fini ne compte pas), rien poussé (« On corrige »)', JSON.stringify({ n: pushes.length, cles: cles() }));
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    poser('transp_chronopost_XW1', { horaires: null }, { meta: { suivi: 'XW1', carrier: 'chronopost', etat: 'en_route', lu: iso(T - 9 * J), fini: 'true' } });
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S9g un colis fini, jamais relu depuis 9 jours ⇒ rien', cles());
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    poser('ebay_comptes', { comptes: [{ cle: '0123456789abcdef', pseudo: 'vendeur_ebay', principal: false, ajouteLe: T - 60 * J }] });
    poser('ebay_orders_0123456789abcdef', { orders: [], capturedAt: T - 3 * H });
    poser('ebay_orders', { orders: [], capturedAt: T - 30 * J });
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S9h eBay : le principal sous-entendu (jamais relié) n’est pas surveillé', cles());
    // Vestiaire : ventes arrêtées alors que les annonces et les messages arrivent.
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    poser('vc_listings', { capturedAt: iso(T - 2 * H), items: [] }); poser('vc_messages', { capturedAt: iso(T - 2 * H) }); poser('vc_ventes', { capturedAt: iso(LE_23), ventes: [] });
    await lancer();
    dit(pushes.length === 0 && cles() === 'casse:vestiaire:ventes', 'S9e Vestiaire : ventes arrêtées, annonces fraîches ⇒ un incident, rien poussé (« On corrige »)', JSON.stringify({ n: pushes.length, cles: cles() }));
    // Plusieurs incidents d'un coup : seuls ceux qui ont un geste partent, en UNE notification qui les compte.
    prepare(); for (const uid of [UID_A, UID_B]) { compteFrais(uid); moisson(uid, 'orders_sold', LE_23); } appareil(AP1, T - H);
    poser('ebay_comptes', { comptes: [{ cle: '0123456789abcdef', pseudo: 'vendeur_ebay', principal: false, ajouteLe: T - 60 * J }] });
    poser('ebay_orders_0123456789abcdef', { orders: [], capturedAt: T - 3 * J });
    for (let i = 0; i < 12; i++) poser(`email_reception_ab12cd34${i}`, { de: 'x' }, { updated_at: iso(T - 4 * J - i * 20 * H) });
    await lancer();
    dit(pushes.length === 1 && /^2 données en retard/.test(pushes[0].title) && !/^Ventes/.test(pushes[0].body) && /Commandes eBay/.test(pushes[0].body) && cles() === 'casse:ebay:commandes,casse:emails:reception,casse:vinted:ventes', 'S9f trois incidents neufs (eBay, e-mails, Vinted « site ») ⇒ UNE notification des DEUX qui ont un geste', JSON.stringify({ p: pushes[0], cles: cles() }));
  });

  await essaie('S11', async () => {
    // Annonces d'un compte ACTIF pas relues depuis le 11 août (profil, messages, ventes frais) ⇒ « Annonces de … en retard ».
    prepare(); compteFrais(UID_A); compteFrais(UID_B); moisson(UID_B, 'listings', Date.parse('2026-08-11T09:00:00Z'));
    appareil(AP1, T - H);
    await lancer();
    const p = pushes[0] || {};
    dit(pushes.length === 1 && p.title === 'Annonces de boutique_b en retard' && /depuis le 11 août/.test(p.body || '') && cles() === 'casse:vinted:annonces', 'S11 annonces d’un compte actif pas relues depuis le 11 août ⇒ « Annonces de boutique_b en retard »', `${p.title} / ${p.body}`);
    // Le même compte, mais INACTIF (tout vieux depuis août) ⇒ rien : c'est « compte pas relu », pas une cassure.
    prepare(); compteFrais(UID_A); compteFrais(UID_B, Date.parse('2026-08-11T09:00:00Z')); appareil(AP1, T - H);
    await lancer();
    dit(pushes.length === 0 && cles() === '', 'S11b un compte inactif depuis août ⇒ rien (le rappel « pas relu » en parle)', cles());
    // « En ligne » du widget figé au 17 nov. (annonces pas lues sur 2 comptes) ⇒ un incident, une fois.
    prepare(); compteFrais(UID_A); compteFrais(UID_B); appareil(AP1, T - H);
    poser('widget_stats', { online: 21, onlineAt: '2026-11-17', onlineRaison: 'annonces pas lues (2 comptes)', updatedAt: iso(T - H), caMois: 0 });
    await lancer();
    const q = pushes[0] || {};
    dit(pushes.length === 1 && q.title === 'Nombre « en ligne » figé' && /^Compté le 17 nov\. : annonces pas lues sur 2 comptes\./.test(q.body || '') && cles() === 'casse:vinted:enligne', 'S11c widget : « en ligne » compté le 17 nov. ⇒ « Nombre « en ligne » figé »', `${q.title} / ${q.body}`);
    await lancer(T + 12 * H);
    dit(pushes.length === 0, 'S11d rejoué ⇒ rien');
    poser('widget_stats', { online: 23, onlineAt: '2026-12-01', updatedAt: iso(T), caMois: 0 });
    await lancer(T + 13 * H);
    dit(pushes.length === 0 && cles() === '', 'S11e recompté aujourd’hui ⇒ l’incident s’efface', cles());
    // La route du widget : le nombre et SA date ; plus de 2 jours ou sans date ⇒ « — » (null), la date et la raison.
    const W = await import('file://' + path.join(R, 'api', '_lib', 'enligne-widget.js'));
    const w1 = W.enLigneWidget({ online: 21, onlineAt: '2026-11-17', onlineRaison: 'annonces pas lues (2 comptes)' }, T);
    const w2 = W.enLigneWidget({ online: 23, onlineAt: '2026-12-01' }, T);
    const w3 = W.enLigneWidget({ online: 23 }, T);
    dit(w1.online === null && w1.onlineAt === '2026-11-17' && w1.onlineAge === 14 && /2 comptes/.test(w1.onlineRaison), 'S11f widget : compté il y a 14 jours ⇒ « — », la date (17 nov.) et la raison', JSON.stringify(w1));
    dit(w2.online === 23 && w2.onlineAge === 0 && w3.online === null, 'S11g widget : compté aujourd’hui ⇒ le nombre et sa date ; sans date ⇒ « — »', JSON.stringify([w2, w3]));
    const wsrc = fs.readFileSync(path.join(R, 'api', 'widget.js'), 'utf8');
    dit(/\.\.\.enLigneWidget\(snap\)/.test(wsrc) && !/online: snap && snap\.online != null \? snap\.online : null/.test(wsrc), 'S11h la route du widget sert le nombre par cette règle');
  });

  await essaie('S12', async () => {
    // LE 24 DÉC. — la forme mesurée en base (lecture seule), comptes inventés : le compte A est freiné par Vinted (403,
    // prudence, pause) ; ses annonces et son profil relus aujourd'hui ; sa liste des ventes arrêtée la veille ; un AUTRE
    // navigateur, ouvert sur le compte B, essaie la route morte (404) puis lit la nouvelle liste.
    const T24 = Date.parse('2026-12-24T17:07:00Z'), VEILLE = Date.parse('2026-12-23T14:27:41Z');
    const NAV_A = '0a1b2c3d4e5f6071', NAV_B = '1a1b2c3d4e5f6072';
    // `vieux` : la liste arrêtée depuis 3 jours (au-delà des 48 h admises, sans aucun indice) ; `inboxVieux` : la messagerie du
    // compte A arrêtée au 19 déc. (comme mesuré ; ailleurs fraîche, pour ne juger que les commandes).
    const scene = ({ freins = true, refus = true, txnVente = false, txnAchat = false, vieux = false, inboxVieux = true } = {}) => {
      prepare();
      compteFrais(UID_A, T24 - 50 * 60e3); compteFrais(UID_B, T24 - 7 * H);
      const tc = vieux ? VEILLE - 2 * J : VEILLE;
      moisson(UID_A, 'orders_sold', tc); moisson(UID_A, 'orders_purchased', tc + 20e3); moisson(UID_A, 'billing', VEILLE);
      if (inboxVieux) moisson(UID_A, 'inbox', T24 - 5 * J); moisson(UID_A, 'feedbacks', Date.parse('2026-11-06T10:22:08Z'));
      poser(`ext_appareil_${NAV_A}`, { v: 1, atMs: T24 - 2 * H, at: iso(T24 - 2 * H), vus: { vinted: { [UID_A]: T24 - 2 * H } },
        diag: { auj: { jour: '2026-12-24', n: refus ? { import_refus_prudence: 3, lecture_orders_sold_404: 1, lecture_prudence_argent: 6, lecture_prudence_import: 3, suivi_refus_colis_prudence: 2, 'suivi_refus_colis_vinted-pause': 1, lecture_commandes_essai_sold_403: 3, lecture_commandes_nouvelle_ratee_sold_403: 3, lecture_commandes_forme_vue: 2 } : { lecture_orders_sold_404: 1 } }, hier: null } });
      poser(`ext_appareil_${NAV_B}`, { v: 1, atMs: T24 - 3 * H, at: iso(T24 - 3 * H), vus: { vinted: { [UID_B]: T24 - 3 * H } },
        diag: { auj: { jour: '2026-12-24', n: { import_refuse_404: 5, lecture_orders_sold_404: 5, lecture_commandes_essai_sold_200: 4, lecture_commandes_nouvelle_lue_sold: 4, lecture_commandes_essai_sold_401: 17 } },
          hier: { jour: '2026-12-23', n: { import_refuse_404: 13, lecture_orders_sold_404: 14, lecture_orders_purchased_404: 1, lecture_commandes_nouvelle_lue_sold: 6, lecture_commandes_nouvelle_lue_purchased: 6 } } } });
      if (freins) {
        poser(`actions_compte_${UID_A}_20f34778545ab22f`, { uid: UID_A, nav: '20f34778545ab22f', ts: [], at: iso(T24 - 2 * H), max: 50, prudence: T24 + 22 * H, maxPrudence: 20 });
        poser(`actions_compte_${UID_A}_6b0df439b6869f74`, { uid: UID_A, nav: '6b0df439b6869f74', ts: [], at: iso(T24 - 50 * 60e3), prudence: T24 + 23 * H, frein: { d: T24 - 3 * H, h: T24 - 2 * H, n: 3 } });
      }
      poser(`actions_compte_${UID_B}_a1a2a3a4a5a6a7a8`, { uid: UID_B, nav: 'a1a2a3a4a5a6a7a8', ts: [], at: iso(T24 - 3 * H), captcha: T24 - 4 * H });
      const txn = (n, cote, t) => poser(`harvest_${UID_A}_txn_${n}`, { type: 'transaction', uid: UID_A, capturedAt: iso(t), payload: { transaction: { id: n, user_side: cote, status: 230, status_title: 'Le paiement a été validé' } } },
        { meta: { id: n, uid: UID_A, type: 'transaction', status: 230, status_title: 'Le paiement a été validé' } });
      if (txnVente) { txn(25000000001, 'seller', T24 - 108 * 60e3); txn(25000000002, 'seller', T24 - 107 * 60e3); }
      if (txnAchat) txn(25000000003, 'buyer', T24 - 100 * 60e3);
      txn(24000000009, 'seller', T24 - 9 * J);                       // une vieille : hors de la fenêtre lue
    };
    const lancer24 = () => lancer(T24);
    const inc = () => (ligne() || {}).incidents || {};

    scene();
    const r0 = await lancer24();
    dit(pushes.length === 0 && !Object.keys(inc()).some((k) => /vinted:(ventes|achats|messages|avis)/.test(k)), 'S12 le cas réel : compte freiné par Vinted (403, prudence, pause) ⇒ aucune notification, aucun incident sur ses flux', JSON.stringify({ n: pushes.length, p: pushes[0], cles: cles(), r0 }));
    dit(!pushes.some((p) => /a changé/.test(p.body || '')), 'S12b jamais « Vinted a changé sa page » pour un compte que Vinted freine');

    scene({ freins: false, refus: false, txnVente: true, vieux: true, inboxVieux: false });
    await lancer24();
    dit(!inc()['casse:vinted:ventes'] && pushes.every((p) => !/^Ventes/.test(p.title || '')), 'S12c ventes lues par le DÉTAIL des transactions (côté vendeur) ⇒ le flux arrive : pas d’incident « ventes »', JSON.stringify({ cles: cles(), p: pushes[0] }));
    dit(!!inc()['casse:vinted:achats'] && inc()['casse:vinted:achats'].cause === 'compte', 'S12d …mais les achats, eux, restent jugés (aucun détail côté acheteur) ⇒ « Achats de boutique_a en retard »', JSON.stringify(inc()['casse:vinted:achats']));

    scene({ freins: false, refus: false, txnAchat: true, vieux: true, inboxVieux: false });
    await lancer24();
    dit(!!inc()['casse:vinted:ventes'] && !inc()['casse:vinted:achats'], 'S12e un détail côté ACHETEUR rafraîchit les achats, jamais les ventes', cles());

    scene({ freins: true, refus: false, vieux: true });
    await lancer24();
    dit(!Object.keys(inc()).some((k) => /vinted:(ventes|achats)/.test(k)) && pushes.length === 0, 'S12f la prudence PAR COMPTE (`actions_compte_*`) suffit ⇒ rien', JSON.stringify({ cles: cles(), n: pushes.length }));

    scene({ freins: false, refus: true, vieux: true });
    await lancer24();
    dit(!Object.keys(inc()).some((k) => /vinted:(ventes|achats)/.test(k)) && pushes.length === 0, 'S12g les refus (403 / prudence / vinted-pause) d’un navigateur à CE seul compte suffisent ⇒ rien', JSON.stringify({ cles: cles(), n: pushes.length }));

    // Une prudence finie depuis plus de 24 h ne protège plus ; un navigateur à DEUX comptes ne dit pas lequel est freiné.
    scene({ freins: false, refus: false, vieux: true, inboxVieux: false });
    poser(`actions_compte_${UID_A}_20f34778545ab22f`, { uid: UID_A, nav: '20f34778545ab22f', ts: [], at: iso(T24 - 3 * J), prudence: T24 - 2 * J });
    poser(`ext_appareil_${NAV_A}`, { v: 1, atMs: T24 - 2 * H, at: iso(T24 - 2 * H), vus: { vinted: { [UID_A]: T24 - 2 * H, [UID_B]: T24 - 2 * H } }, diag: { auj: { jour: '2026-12-24', n: { lecture_commandes_nouvelle_ratee_sold_403: 3 } }, hier: null } });
    await lancer24();
    const p7 = pushes[0] || {};
    dit(pushes.length === 1 && /^Ventes et Achats de boutique_a en retard$/.test(p7.title || '') && /Ouvre Vinted sur ce compte/.test(p7.body || ''), 'S12h prudence finie depuis 2 jours, refus d’un navigateur à deux comptes ⇒ jugé : « Ventes et Achats de boutique_a en retard », le geste', `${p7.title} / ${p7.body}`);
    dit(!pushes.some((p) => /Avis/.test(p.title || '')) && inc()['casse:vinted:avis'] && inc()['casse:vinted:avis'].geste === false, 'S12i les avis en retard : écrits, jamais poussés', JSON.stringify(inc()['casse:vinted:avis']));

    // LA VRAIE CASSURE (signature du 23 nov., sur la route ACTUELLE) : les deux comptes visités, la nouvelle liste en 404 dans
    // chaque navigateur, rien rangé nulle part ⇒ incident « site » (2 comptes), monté à l'Administration, rien poussé.
    prepare();
    for (const [uid, nav] of [[UID_A, NAV_A], [UID_B, NAV_B]]) {
      compteFrais(uid, T24 - H); moisson(uid, 'orders_sold', VEILLE - 2 * J);
      poser(`ext_appareil_${nav}`, { v: 1, atMs: T24 - H, at: iso(T24 - H), vus: { vinted: { [uid]: T24 - H } }, diag: { auj: { jour: '2026-12-24', n: { lecture_orders_sold_404: 4, lecture_commandes_nouvelle_ratee_sold_404: 4 } }, hier: null } });
    }
    await lancer24();
    const v = inc()['casse:vinted:ventes'] || {};
    dit(v.cause === 'site' && v.comptes === 2 && v.geste === false && pushes.length === 0, 'S12j vraie cassure (404 de la route actuelle sur les 2 comptes, rien rangé) ⇒ incident « site », 2 comptes, rien poussé', JSON.stringify({ v, n: pushes.length }));
    const A = await import('file://' + path.join(R, 'api', '_lib', 'admin-technique.js'));
    const pan = A.assemblerPannesSite([{ owner: OWNER, incidents: inc() }]) || [];
    dit(pan.length === 1 && pan[0].cle === 'casse:vinted:ventes' && pan[0].vendeurs === 1, 'S12k …et l’Administration la montre', JSON.stringify(pan));
    // Un seul compte, la route ACTUELLE en 404 dans SON navigateur ⇒ « site » aussi (l'extension la dit illisible).
    prepare();
    compteFrais(UID_A, T24 - H); compteFrais(UID_B, T24 - H); moisson(UID_A, 'orders_sold', VEILLE - 2 * J);
    poser(`ext_appareil_${NAV_A}`, { v: 1, atMs: T24 - H, at: iso(T24 - H), vus: { vinted: { [UID_A]: T24 - H } }, diag: { auj: { jour: '2026-12-24', n: { lecture_commandes_nouvelle_ratee_sold_404: 4 } }, hier: null } });
    await lancer24();
    dit((inc()['casse:vinted:ventes'] || {}).cause === 'site' && pushes.length === 0, 'S12l un compte, la route actuelle en 404 dans SON navigateur ⇒ « site », rien poussé', JSON.stringify(inc()['casse:vinted:ventes']));
    // La lecture des freins ratée ⇒ rien écrit ni envoyé.
    scene(); panne.add('actions_compte_*');
    const r9 = await lancer24();
    dit(r9.fait === false && pushes.length === 0 && ecritures.length === 0, 'S12m lecture des freins ratée ⇒ rien écrit, rien envoyé', JSON.stringify(r9));
  });

  await essaie('S10', async () => {
    scene23nov(); await lancer();
    const lourdes = requetes.filter((x) => /id=like\.harvest_|ext_appareil|email_reception|transp_/.test(x) && /select=([^&]*,)?data(,|&|$)/.test(x));
    dit(lourdes.length === 0, 'S10 jamais `select=data` sur une moisson, un appareil, un e-mail ou un colis (§4.4)', lourdes.join(' | '));
    const toutes = requetes.filter((x) => /id=like\.harvest_%(&|$)/.test(x));
    dit(toutes.length === 0 && requetes.some((x) => /id=like\.harvest_%_orders_sold&/.test(x)), 'S10b seulement les familles utiles (jamais toutes les moissons : poids du soir)', toutes.join(' | '));
    const tx = requetes.filter((x) => /id=like\.harvest_%_txn_%/.test(x));
    dit(tx.length === 1 && /meta->>capturedAt=gte\./.test(tx[0]) && /select=id,cap:meta->>capturedAt,cote:data->payload->transaction->>user_side(&|$)/.test(tx[0]), 'S10c le détail des transactions : UNE lecture, récente seulement, deux scalaires projetés', tx.join(' | '));
  });

  // ── W : le câblage ──────────────────────────────────────────────────────────
  const cron = fs.readFileSync(CRON, 'utf8');
  dit((cron.match(/fraicheur = await gardeFraicheur\(\)/g) || []).length === 2, 'W1 le passage tourne le MATIN et le SOIR');
  dit(/lireToutes: \(p\) => fetchPaginated\(scoped\(p\)\)/.test(cron) && /ecrireMemo: \(data\) => ecrireDedup\(LIGNE_FRAICHEUR, data\)/.test(cron), 'W2 lectures cloisonnées et paginées, ligne écrite par le mémo confirmé');
  const fonctions = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js'));
  dit(fonctions.length <= 12, `W3 toujours ${fonctions.length} fonctions api/ (12 au plus)`);

  // ── A : l'app ────────────────────────────────────────────────────────────────
  await essaie('A', async () => {
    const A = await import('file://' + APP + '?' + Math.random());
    const inc = { 'casse:vinted:ventes': { cle: 'casse:vinted:ventes', type: 'casse', site: 'vinted', flux: ['ventes'], cause: 'site', depuis: LE_23, comptes: 2 },
      'casse:vinted:achats': { cle: 'casse:vinted:achats', type: 'casse', site: 'vinted', flux: ['achats'], cause: 'site', depuis: LE_23 - 2 * H, comptes: 2 } };
    const l = A.incidentsDeLaLigne({ incidents: inc, at: iso(T) });
    dit(Array.isArray(l) && l.length === 2, 'A1 la ligne lue ⇒ deux incidents');
    dit(A.incidentsDeLaLigne(undefined) === undefined && A.incidentsDeLaLigne(null).length === 0 && A.incidentsDeLaLigne({ incidents: { x: { type: 'casse', site: 'vinted', cause: 'site', flux: ['ventes'], depuis: LE_23 } } }).length === 0, 'A2 trois états ; un incident sans clé est ignoré');
    const g = A.groupesIncidents(l);
    dit(g.length === 1 && g[0].flux.join(',') === 'ventes,achats' && g[0].depuis === LE_23, 'A3 « Tout va bien ? » : UNE ligne pour Vinted, ventes et achats', JSON.stringify(g));
    dit(A.dateDonneesDu(l, ['ventes']) === LE_23 && A.dateDonneesDu(l, ['annonces']) === null && A.dateDonneesDu(undefined, ['ventes']) === null, 'A4 « données du 23 nov. » sur Ventes, rien sur Annonces, rien tant que pas lu');
    const src = fs.readFileSync(path.join(R, 'src', 'DonneesDu.jsx'), 'utf8');
    dit(/select=incidents:data->incidents/.test(src) && !/select=data\b/.test(src), 'A5 l’app lit la ligne en projection');
    const compta = fs.readFileSync(path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
    // (10 déc.) Le tableau de l'ordinateur vit dans VentesBureau.jsx (morceau à la demande) : les deux fichiers ensemble.
    const vn = fs.readFileSync(path.join(R, 'src', 'natif', 'ecrans', 'Ventes.jsx'), 'utf8') + (fs.existsSync(path.join(R, 'src', 'natif', 'ecrans', 'VentesBureau.jsx')) ? fs.readFileSync(path.join(R, 'src', 'natif', 'ecrans', 'VentesBureau.jsx'), 'utf8') : '');
    // (11 déc., chargement-rapide) Au téléphone v3, « données du … » est dit par la ligne d'état EN TÊTE (`LigneEtatVentes`, place
    // réservée : rien ne pousse la liste) : elle compte si elle est rendue ET lit la même date (`dateDonneesDu(l, ['ventes', 'commandes'])`).
    const ligneEtat = /<LigneEtatVentes\b/.test(vn) && /function LigneEtatVentes[\s\S]{0,400}dateDonneesDu\(l, \['ventes', 'commandes'\]\)/.test(vn) ? 1 : 0;
    dit((vn.match(/<DonneesDu flux=\{\['ventes', 'commandes'\]\}/g) || []).length + ligneEtat === 4 &&/<DonneesDu flux=\{\['ventes', 'commandes'\]\}/.test(compta) && /<DonneesDu flux=\{\['achats'\]\}/.test(compta), 'A6 Ventes (téléphone v3, téléphone, ordinateur, chaque onglet) et Achats portent « données du … »');
    const tvb = fs.readFileSync(path.join(R, 'src', 'ToutVaBien.jsx'), 'utf8');
    dit(/import\('\.\/DonneesDu\.jsx'\)/.test(tvb) && !/^import [^;]*DonneesDu/m.test(tvb) && /type === 'fraicheur'/.test(tvb), 'A7 « Tout va bien ? » dit l’incident (module chargé à la demande : le démarrage ne grossit pas)');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
