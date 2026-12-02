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
//       S1 frères frais, ventes et achats arrêtés le 23 nov. ⇒ UNE notification
//          « Ventes et Achats en retard » / « Vinted a changé … depuis le 23 nov. » ;
//       S2 rejoué ⇒ rien (une fois par incident) ;
//       S3 les ventes et achats relus ⇒ l'incident s'efface, rien envoyé ;
//       S4 revenu plus tard ⇒ un NOUVEL incident, une notification ;
//       S5 tout s'arrête parce que l'extension est fermée ⇒ « Extension VRM pas
//          ouverte depuis 4 jours », jamais « Vinted a changé » ;
//       S6 un seul compte ⇒ « Ventes de … en retard » (pas « Vinted a changé ») ;
//          avec des 404 comptés par l'extension ⇒ « Vinted a changé » ;
//       S7 un compte pas visité (tout vieux) pendant qu'un autre est frais ⇒ rien ;
//          compte masqué ⇒ rien ; flux jamais lu ⇒ rien ;
//       S8 lecture ratée ⇒ rien écrit ni envoyé ; ligne pas écrite ⇒ rien envoyé ;
//          famille coupée ⇒ ligne écrite, rien envoyé ;
//       S9 eBay, e-mails reçus, suivi transporteur, Vestiaire ;
//       S10 jamais `select=data` sur une moisson ;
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
    ['commandes absentes ignorées', LIB, "if (abs) { const flux = abs[1] === 'sold' ? 'ventes' : 'achats'; out[flux] = Math.max(out[flux] || 0, INDICE_MIN); continue; }", "if (abs) continue;"],
    ['commandes absentes : il en faut 3', LIB, "out[flux] = Math.max(out[flux] || 0, INDICE_MIN); continue; }", "out[flux] = Math.max(out[flux] || 0, n); continue; }"],
    ['commandes absentes : sold et purchased confondus', LIB, "const flux = abs[1] === 'sold' ? 'ventes' : 'achats';", "const flux = 'ventes';"],
    ['commandes absentes jamais lues', LIB, "if ((RE_DIAG_CASSE.test(k) || RE_COMMANDES_ABSENTES.test(k)) && Number(n) > 0)", "if (RE_DIAG_CASSE.test(k) && Number(n) > 0)"],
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
    dit(pushes.length === 1, 'S1 frères frais, ventes et achats arrêtés le 23 nov. ⇒ UNE notification', JSON.stringify({ n: pushes.length, r }));
    dit(/^Ventes et Achats en retard$/.test(p.title || ''), 'S1b le titre dit ce qui est touché : « Ventes et Achats en retard »', p.title);
    dit(/^Vinted a changé ses pages : VRM ne les lit plus depuis le 23 nov\. On corrige\.$/.test(p.body || ''), 'S1c le texte : « Vinted a changé ses pages : VRM ne les lit plus depuis le 23 nov. On corrige. »', p.body);
    dit(!/404|my_orders|harvest|api|flux/i.test((p.title || '') + (p.body || '')), 'S1d aucun jargon (404, api, harvest, flux)', p.body);
    dit(cles() === 'casse:vinted:achats,casse:vinted:ventes', 'S1e la ligne `vrm_fraicheur` garde les deux incidents en cours', cles());
    const inc = (ligne() || {}).incidents || {};
    dit(inc['casse:vinted:ventes'] && inc['casse:vinted:ventes'].depuis === LE_23 && inc['casse:vinted:ventes'].cause === 'site' && inc['casse:vinted:ventes'].comptes === 2, 'S1f l’incident : depuis le 23 nov., cause « site », 2 comptes', JSON.stringify(inc['casse:vinted:ventes']));
    dit(!JSON.stringify(ligne()).includes('autre_vendeur') && !JSON.stringify(ligne()).includes('79999'), 'S1g rien d’un autre vendeur (lectures cloisonnées)');
    dit(p.url && /toutvabien/.test(p.url), 'S1h le toucher ouvre « Tout va bien ? »', p.url);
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
    dit(pushes.length === 1 && /^Ventes et Achats en retard$/.test(pushes[0].title), 'S4 la même cassure revenue plus tard ⇒ un NOUVEL incident, une notification', JSON.stringify({ n: pushes.length, r, t: pushes[0] && pushes[0].title }));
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
    appareil(AP1, T - H, { diag: { lecture_orders_sold_404: 12 } });
    await lancer();
    const q = pushes[0] || {};
    dit(pushes.length === 1 && q.title === 'Ventes en retard' && /Vinted a changé sa page des ventes/.test(q.body || ''), 'S6b un compte + 404 comptés par l’extension ⇒ « Vinted a changé sa page des ventes »', `${q.title} / ${q.body}`);
    // (2 déc., extension 5.485+) `lecture_commandes_absentes_{sold|purchased}` : 1 fois par jour au plus (la liste se met en
    // pause 24 h) — UNE occurrence suffit, et elle dit quel flux.
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_sold', LE_23); moisson(UID_A, 'orders_purchased', LE_23);
    appareil(AP1, T - H, { diag: { lecture_commandes_absentes_sold: 1, lecture_commandes_absentes_purchased: 1 } });
    await lancer();
    const r6 = pushes[0] || {};
    dit(pushes.length === 1 && r6.title === 'Ventes et Achats en retard' && /^Vinted a changé ses pages/.test(r6.body || '') && cles() === 'casse:vinted:achats,casse:vinted:ventes',
      'S6c `lecture_commandes_absentes_sold/purchased` ×1 sur un compte ⇒ « Vinted a changé » pour Ventes ET Achats (certain dès 1)', `${r6.title} / ${r6.body} / ${cles()}`);
    prepare();
    compteFrais(UID_A); compteFrais(UID_B); moisson(UID_A, 'orders_purchased', LE_23);
    appareil(AP1, T - H, { diag: { lecture_commandes_absentes_sold: 1 } });
    await lancer();
    const r7 = pushes[0] || {};
    dit(pushes.length === 1 && r7.title === 'Achats de boutique_a en retard', 'S6d le compteur des VENTES ne fait pas dire « Vinted a changé » aux achats (le flux est celui du compteur)', `${r7.title} / ${r7.body}`);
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
    scene23nov(); ecritKO = true;
    const r4 = await lancer();
    dit(pushes.length === 0 && ecritures.length === 1, 'S8d ligne pas écrite ⇒ rien envoyé', JSON.stringify(r4));
    scene23nov(); poser('push_prefs', { familles: { rappels: false } });
    const r5 = await lancer();
    dit(pushes.length === 0 && cles() === 'casse:vinted:achats,casse:vinted:ventes', 'S8e famille « Rappels » coupée ⇒ ligne écrite (l’app le dit), rien envoyé', JSON.stringify(r5));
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
    dit(pushes.length === 1 && pushes[0].title === 'Suivi des colis en retard' && cles() === 'casse:suivi:colis', 'S9d un colis au point relais pas relu depuis 2 jours ⇒ « Suivi des colis en retard » (le colis fini ne compte pas)', JSON.stringify(pushes[0]));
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
    dit(pushes.length === 1 && /Vestiaire/.test(pushes[0].title) && cles() === 'casse:vestiaire:ventes', 'S9e Vestiaire : ventes arrêtées, annonces fraîches ⇒ un incident', JSON.stringify(pushes[0]));
    // Plusieurs incidents d'un coup ⇒ UNE notification qui les compte.
    prepare(); for (const uid of [UID_A, UID_B]) { compteFrais(uid); moisson(uid, 'orders_sold', LE_23); } appareil(AP1, T - H);
    poser('vc_listings', { capturedAt: iso(T - 2 * H) }); poser('vc_messages', { capturedAt: iso(T - 2 * H) }); poser('vc_ventes', { capturedAt: iso(LE_23) });
    await lancer();
    dit(pushes.length === 1 && /^2 données en retard/.test(pushes[0].title), 'S9f deux incidents neufs ⇒ UNE notification qui les compte', JSON.stringify(pushes[0]));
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

  await essaie('S10', async () => {
    scene23nov(); await lancer();
    const lourdes = requetes.filter((x) => /id=like\.harvest_|ext_appareil|email_reception|transp_/.test(x) && /select=([^&]*,)?data(,|&|$)/.test(x));
    dit(lourdes.length === 0, 'S10 jamais `select=data` sur une moisson, un appareil, un e-mail ou un colis (§4.4)', lourdes.join(' | '));
    const toutes = requetes.filter((x) => /id=like\.harvest_%(&|$)/.test(x));
    dit(toutes.length === 0 && requetes.some((x) => /id=like\.harvest_%_orders_sold&/.test(x)), 'S10b seulement les familles utiles (jamais toutes les moissons : poids du soir)', toutes.join(' | '));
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
    const vn = fs.readFileSync(path.join(R, 'src', 'natif', 'ecrans', 'Ventes.jsx'), 'utf8');
    dit((vn.match(/<DonneesDu flux=\{\['ventes', 'commandes'\]\}/g) || []).length === 3 && /<DonneesDu flux=\{\['ventes', 'commandes'\]\}/.test(compta) && /<DonneesDu flux=\{\['achats'\]\}/.test(compta), 'A6 Ventes (téléphone, ordinateur, chaque onglet) et Achats portent « données du … »');
    const tvb = fs.readFileSync(path.join(R, 'src', 'ToutVaBien.jsx'), 'utf8');
    dit(/import\('\.\/DonneesDu\.jsx'\)/.test(tvb) && !/^import [^;]*DonneesDu/m.test(tvb) && /type === 'fraicheur'/.test(tvb), 'A7 « Tout va bien ? » dit l’incident (module chargé à la demande : le démarrage ne grossit pas)');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
