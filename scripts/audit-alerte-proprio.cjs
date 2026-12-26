#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « LECTURE VINTED EN PANNE » AU PROPRIÉTAIRE (24 déc.) — api/_lib/lectures-panne.js
//  Depuis la garde de fraîcheur du 24 déc., une vraie cassure « Vinted a changé une page » ne sonne plus chez les
//  vendeurs (rien à faire pour eux). Le PROPRIÉTAIRE, lui, doit corriger vite : à chaque passage des sondes, les pannes
//  de lecture (`pl`) des fiches `ext_appareil_*` de TOUS les vendeurs, sur 1 h, par clé · code · chemin ; 2 vendeurs
//  différents ⇒ UNE notification à lui seul, mémo réservé avant l'envoi, une fois par incident.
//  L  le VRAI passage (`_banc.alerteLecturesProprio` d'api/ship-reminders.js : fetchPaginated + modifierCas +
//     sendPushToAll dans le contexte du propriétaire) EXÉCUTÉ contre une fausse base PostgREST qui sert la vraie forme
//     (owner/id/data, projections `x:data->y` / `x:data->>y`, filtres like/eq, `Range`, comparer-et-échanger sur `rev`),
//     téléphones interceptés (web-push) — chaque vendeur a SON téléphone, le propriétaire le sien :
//       L1 1 vendeur ⇒ rien ; L2 2 vendeurs même lecture ⇒ 1 push au propriétaire, 0 aux vendeurs ; L3 rejoué ⇒ rien ;
//       L4 route morte (`/api/v2/my_orders`) ⇒ rien ; L5 403 / 429 / « geste » ⇒ rien ; L6 lecture ratée ⇒ rien écrit ni
//       envoyé ; L7 mémo illisible ⇒ rien ; L8 mémo pas écrit ⇒ rien envoyé ; L9 résolu ⇒ mémo nettoyé, revenu ⇒ nouveau
//       push ; L10 échec de plus d'1 h ⇒ rien ; L11 deux navigateurs du MÊME vendeur ⇒ rien ; L12 la nuit ⇒ rangée sans
//       sonner ; L13 forme inconnue ⇒ push ; L14 projections seules.
//  A  l'Administration (onglet Fiabilité) : la même règle, une rangée de plus ; lecture ratée ⇒ « pas su ».
//  W  le câblage : passage `?moment=sondes`, catégorie `signalement`, propriétaire seul.
//  M  `--prouve` : chaque règle réaffaiblie ⇒ ROUGE.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const path = require('path'), fs = require('fs');
const { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const LIB = path.join(R, 'api', '_lib', 'lectures-panne.js');
const CRON = path.join(R, 'api', 'ship-reminders.js');
const ADMIN = path.join(R, 'api', '_lib', 'admin-technique.js');

if (process.argv.includes('--prouve')) {
  const MUTS = [
    ['un seul vendeur suffit', LIB, 'export const VENDEURS_MIN = 2;', 'export const VENDEURS_MIN = 1;'],
    ['route morte comptée', LIB, '      if (ROUTES_MORTES.includes(p)) continue;', ''],
    ['403 / 429 / geste comptés', LIB, '      if (!CODES_CASSE.includes(s)) continue;', ''],
    ['fenêtre d’une heure ignorée', LIB, "if (!(at > 0) || maintenant - at > FENETRE_MS || ", "if (!(at > 0) || "],
    ['navigateurs comptés au lieu des vendeurs', LIB, 'g.owners.add(owner);', 'g.owners.add(owner + g.owners.size);'],
    ['incident déjà dit redit', LIB, '    if (incidents[g.cle] || g.vendeurs < VENDEURS_MIN) continue;', '    if (g.vendeurs < VENDEURS_MIN) continue;'],
    ['incident résolu jamais nettoyé', LIB, '    if (!g) { finis.push(cle); continue; }', '    if (!g) { incidents[cle] = i; continue; }'],
    ['lecture ratée prise pour vide', LIB, '  if (!Array.isArray(rows)) return null;', '  if (!Array.isArray(rows)) rows = [];'],
    ['envoi sans mémo écrit', LIB, "  if (ecrit === null || ecrit === undefined) return { fait: false, raison: 'mémo illisible ou pas écrit — rien envoyé', groupes: groupes.length };\n  if (ecrit !== true || !d || !d.neufs.length)", '  if (!d || !d.neufs.length)'],
    ['la nuit sonne', LIB, '  const discret = !!(typeof nuit === \'function\' && nuit(horloge));', '  const discret = false;'],
    ['poussé chez un vendeur', CRON, "contexteVendeur.run({ owner: proprietaire }, () => sendPushToAll({ ...notif, cat: 'signalement', url: '/?tab=settings' })", "contexteVendeur.run({ owner: '66666666-7777-4888-9999-000000000001' }, () => sendPushToAll({ ...notif, cat: 'signalement', url: '/?tab=settings' })"],
    ['passage des sondes oublié', CRON, '    try { lectures = await alerteLecturesProprio(); }', '    try { lectures = null; }'],
    ['admin : lectures oubliées', ADMIN, '[...pannesLecture(enPanne), ...pannesFraicheur]', '[...pannesFraicheur]'],
    ['admin : lecture ratée prise pour aucune panne', ADMIN, 'const pannesSite = pannesFraicheur && enPanne ?', 'const pannesSite = pannesFraicheur ?'],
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

process.env.CRON_SECRET = 'cle-banc-alerte-proprio';
const PROPRIO = '11111111-2222-3333-4444-555555555555';
const VA = '66666666-7777-4888-9999-000000000001', VB = '66666666-7777-4888-9999-000000000002', VC = '66666666-7777-4888-9999-000000000003';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
const MIDI = process.env.VRM_NOTIF_HORLOGE;

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 500) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const T = Date.parse('2026-12-24T13:00:00Z');   // 14 h à Paris
const MIN = 60e3;

// ── LA FAUSSE BASE : lignes { owner, id, data, meta } ───────────
let lignes, panne, ecritKO, requetes;
const kk = (o, i) => o + '|' + i;
const poser = (id, data, owner) => lignes.set(kk(owner, id), { owner, id, data, meta: {} });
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
  if (/\/rpc\//.test(u.pathname)) return rep(true);
  if (!u.pathname.endsWith('/app_data')) return rep([]);
  if (meth === 'GET') {
    requetes.push(decodeURIComponent(u.search));
    const from = Number(String((opts.headers || {}).Range || '0-').split('-')[0]) || 0;
    if (from > 0) return rep([]);
    const idq = (q.get('id') || '').replace(/^eq\./, '');
    if (idq && panne.has(idq)) return KO();
    if (/ext_appareil/.test(q.get('id') || '') && panne.has('ext_appareil_*')) return KO();
    const out = [];
    for (const r of lignes.values()) if (filtre(q, r)) out.push(projeter(q.get('select'), r));
    return rep(out);
  }
  const prefer = String((opts.headers || {}).Prefer || '');
  if (meth === 'POST') {
    const l = JSON.parse(opts.body || '[]');
    const out = [];
    for (const x of l) {
      if (ecritKO.has(x.id)) return KO();
      if (!x.owner) return rep({ message: 'sans vendeur' }, 400);
      const avant = lignes.get(kk(x.owner, x.id));
      if (avant && /ignore-duplicates/.test(prefer)) continue;
      lignes.set(kk(x.owner, x.id), { owner: x.owner, id: x.id, data: x.data, meta: {} });
      out.push({ id: x.id });
    }
    return rep(out, 201);
  }
  if (meth === 'PATCH') {
    const o = (q.get('owner') || '').replace(/^eq\./, ''), id = (q.get('id') || '').replace(/^eq\./, '');
    if (ecritKO.has(id)) return KO();
    const r = lignes.get(kk(o, id));
    if (!r) return rep([]);
    const rev = q.get('data->>rev');
    if (rev === 'is.null' ? r.data.rev != null : rev && String(r.data.rev) !== rev.replace(/^eq\./, '')) return rep([]);
    const corps = JSON.parse(opts.body || '{}');
    lignes.set(kk(o, id), { ...r, data: corps.data });
    return rep([{ id }]);
  }
  return rep([]);
};

// ── LA VRAIE FORME D'UNE FICHE DE NAVIGATEUR (background.js, `publierAppareil`, `pannesPourFiche`) ──
const LISTE = '/escrow-orders/api/v2/current-user/escrow-orders';
const entree = (c, s, p, { at = T - 10 * MIN, d = T - 40 * MIN, n = 3 } = {}) => ({ c, s: String(s), p, n, d, at, v: '5.799.0' });
const fiche = (owner, idNav, pl, at = T - 5 * MIN) => poser(`ext_appareil_${idNav}`, {
  appareil: { nav: 'chrome', systeme: 'mac', paquet: 'chromium' }, ver: '5.799.0', code: '5.799.0', v: 1, atMs: at, at: new Date(at).toISOString(),
  vus: { vinted: { 70001: at } }, diag: { auj: { jour: '2026-12-24', n: { lecture_commandes_nouvelle_ratee_sold_404: 3 } }, hier: { jour: '2026-12-23', n: {} } }, pl,
}, owner);
const NA = 'a1b2c3d4e5f60718', NB = 'b1b2c3d4e5f60719', NC = 'c1b2c3d4e5f6071a', NA2 = 'd1b2c3d4e5f6071b';
function prepare() {
  lignes = new Map(); panne = new Set(); ecritKO = new Set(); requetes = [];
  for (const [o, nom] of [[PROPRIO, 'proprio'], [VA, 'vendeur-a'], [VB, 'vendeur-b'], [VC, 'vendeur-c']]) {
    poser('push_subs', { subs: [{ endpoint: `https://web.push.apple.com/iphone-${nom}`, keys: { p256dh: 'x', auth: 'y' } }] }, o);
  }
}
const memo = () => { const r = lignes.get(kk(PROPRIO, 'vrm_lectures_panne_dites')); return r ? r.data : null; };
const clesMemo = () => Object.keys((memo() || {}).incidents || {}).sort().join(',');

(async () => {
  const webpush = require(path.join(R, 'node_modules', 'web-push'));
  const pushes = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { pushes.push({ a: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };
  let mod, P;
  try { mod = await import('file://' + CRON); } catch (e) { dit(false, 'api/ship-reminders.js se charge', String(e && e.stack)); }
  try { P = await import('file://' + path.join(R, 'api', '_lib', 'push.js')); } catch (e) { dit(false, 'push.js', String(e)); }
  const passage = mod && mod._banc && mod._banc.alerteLecturesProprio;
  dit(typeof passage === 'function', 'L0 le passage est là (`_banc.alerteLecturesProprio` d’api/ship-reminders.js)');
  // Sans passage (l'arbre d'avant) : chaque scénario L lève et se compte ROUGE ; A et W jugent quand même.
  const lancer = async (t = T) => { pushes.length = 0; if (P.oublierPrefsVues) P.oublierPrefsVues(); return passage(t); };
  const auProprio = () => pushes.filter((p) => /iphone-proprio$/.test(p.a));
  const auxVendeurs = () => pushes.filter((p) => !/iphone-proprio$/.test(p.a));

  await essaie('L1', async () => {
    prepare();
    fiche(VA, NA, [entree('commandes_liste_sold', 404, LISTE)]);
    const r = await lancer();
    dit(pushes.length === 0 && memo() === null && r && r.fait === true, 'L1 un seul vendeur en 404 ⇒ rien envoyé, rien écrit', JSON.stringify({ n: pushes.length, memo: memo(), r }));
  });

  await essaie('L2', async () => {
    fiche(VB, NB, [entree('commandes_liste_sold', 404, LISTE, { d: T - 55 * MIN })]);
    const r = await lancer();
    const p = auProprio()[0] || {};
    console.log(`     téléphone du propriétaire : « ${p.title} » / « ${p.body} »`);
    dit(auProprio().length === 1 && auxVendeurs().length === 0, 'L2 deux vendeurs, même lecture ⇒ 1 notification au propriétaire, 0 aux vendeurs', JSON.stringify({ pushes, r }));
    dit(p.title === 'Lecture Vinted en panne' && /^Ventes · 404 · 2 vendeurs · depuis 13 h 05 · …\/api\/v2\/current-user\/escrow-orders$/.test(p.body || '') && p.body.length <= 90, 'L2b le texte : la lecture, le code, le chemin, 2 vendeurs, depuis quand (heure de Paris)', JSON.stringify(p));
    dit(!/70001|vendeur-|6666|1111|boutique/.test(JSON.stringify(p)), 'L2c ni pseudo ni n° de compte ni identifiant de vendeur dans la notification');
    const i = ((memo() || {}).incidents || {})[`commandes_liste_sold|404|${LISTE}`] || {};
    dit(i.ouvertLe === T && i.vendeurs === 2 && i.depuis === T - 55 * MIN, 'L2d le mémo du propriétaire réserve l’incident (ouvert, 2 vendeurs, depuis)', JSON.stringify(memo()));
    dit(!lignes.has(kk(VA, 'vrm_lectures_panne_dites')) && !lignes.has(kk(VB, 'vrm_lectures_panne_dites')), 'L2e rien écrit chez les vendeurs');
  });

  await essaie('L3', async () => {
    const r = await lancer(T + 10 * MIN);
    dit(pushes.length === 0, 'L3 rejoué 10 min plus tard ⇒ pas de second push', JSON.stringify({ pushes, r }));
    fiche(VC, NC, [entree('commandes_liste_sold', 404, LISTE)]);
    const r2 = await lancer(T + 20 * MIN);
    const i = ((memo() || {}).incidents || {})[`commandes_liste_sold|404|${LISTE}`] || {};
    dit(pushes.length === 0 && i.vendeurs === 3 && i.ouvertLe === T, 'L3b un 3e vendeur rejoint la même panne ⇒ toujours un seul push (même incident, 3 vendeurs au mémo)', JSON.stringify({ pushes, r2, i }));
  });

  await essaie('L4', async () => {
    prepare();
    fiche(VA, NA, [entree('commandes_sold', 404, '/api/v2/my_orders'), entree('commandes_purchased', 410, '/api/v2/my_orders')]);
    fiche(VB, NB, [entree('commandes_sold', 404, '/api/v2/my_orders'), entree('commandes_purchased', 410, '/api/v2/my_orders')]);
    const r = await lancer();
    dit(pushes.length === 0 && memo() === null, 'L4 la route morte abandonnée (`/api/v2/my_orders`) chez 2 vendeurs ⇒ rien', JSON.stringify({ pushes, r }));
  });

  await essaie('L5', async () => {
    prepare();
    for (const [o, n] of [[VA, NA], [VB, NB]]) fiche(o, n, [entree('commandes_liste_sold', 403, LISTE), entree('commandes_liste_purchased', 429, LISTE), entree('boite', 'geste', '/inbox'), entree('lecture_profil', 401, '/api/v2/users/{n}')]);
    const r = await lancer();
    dit(pushes.length === 0 && memo() === null, 'L5 403 / 429 / 401 (freins par compte) et « geste » chez 2 vendeurs ⇒ rien', JSON.stringify({ pushes, r }));
  });

  await essaie('L6', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox')]); fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox')]);
    await lancer();
    const avant = JSON.stringify(memo());
    dit(auProprio().length === 1 && clesMemo() === 'boite|404|/api/v2/inbox', 'L6a (mise en place) messages en 404 chez 2 vendeurs ⇒ 1 push', JSON.stringify(pushes));
    panne.add('ext_appareil_*');
    const r = await lancer(T + 10 * MIN);
    dit(pushes.length === 0 && JSON.stringify(memo()) === avant && r && r.fait === false, 'L6 lecture des fiches ratée ⇒ rien envoyé, le mémo intact (« pas su » ≠ « résolu »)', JSON.stringify({ pushes, r, memo: memo() }));
  });

  await essaie('L7', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox')]); fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox')]);
    panne.add('vrm_lectures_panne_dites');
    const r = await lancer();
    dit(pushes.length === 0 && r && r.fait === false, 'L7 mémo illisible ⇒ rien envoyé', JSON.stringify({ pushes, r }));
  });

  await essaie('L8', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox')]); fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox')]);
    ecritKO.add('vrm_lectures_panne_dites');
    const r = await lancer();
    dit(pushes.length === 0 && r && r.fait === false, 'L8 mémo pas écrit ⇒ rien envoyé (réservé AVANT l’envoi)', JSON.stringify({ pushes, r }));
  });

  await essaie('L9', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox')]); fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox')]);
    await lancer();
    dit(auProprio().length === 1, 'L9a (mise en place) 1 push');
    fiche(VA, NA, [], T + 30 * MIN);   // la lecture est revenue : l'extension a retiré la panne de sa fiche
    await lancer(T + 31 * MIN);
    dit(pushes.length === 0 && clesMemo() === 'boite|404|/api/v2/inbox', 'L9b encore vue chez 1 vendeur ⇒ l’incident reste, rien redit', clesMemo());
    fiche(VB, NB, [], T + 40 * MIN);
    const r = await lancer(T + 41 * MIN);
    dit(pushes.length === 0 && clesMemo() === '' && memo() !== null, 'L9c plus personne ⇒ résolu, le mémo est nettoyé, rien envoyé', JSON.stringify({ r, memo: memo() }));
    const t2 = T + 3 * 3600e3;
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox', { at: t2 - 5 * MIN, d: t2 - 20 * MIN })], t2);
    fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox', { at: t2 - 5 * MIN, d: t2 - 20 * MIN })], t2);
    await lancer(t2);
    const i = ((memo() || {}).incidents || {})['boite|404|/api/v2/inbox'] || {};
    dit(auProprio().length === 1 && i.ouvertLe === t2 && /^Messages · 404 · 2 vendeurs · depuis 16 h 40 · \/api\/v2\/inbox$/.test(auProprio()[0].body), 'L9d revenue plus tard ⇒ un NOUVEL incident, un nouveau push', JSON.stringify({ pushes, i }));
  });

  await essaie('L10', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox', { at: T - 70 * MIN, d: T - 3 * 3600e3 })]);
    fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox', { at: T - 90 * MIN, d: T - 3 * 3600e3 })]);
    const r = await lancer();
    dit(pushes.length === 0 && memo() === null, 'L10 des échecs de plus d’1 h (fiches plus publiées) ⇒ rien', JSON.stringify({ pushes, r }));
  });

  await essaie('L11', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox')]); fiche(VA, NA2, [entree('boite', 404, '/api/v2/inbox')]);
    const r = await lancer();
    dit(pushes.length === 0 && memo() === null, 'L11 deux navigateurs du MÊME vendeur ⇒ 1 vendeur, rien', JSON.stringify({ pushes, r }));
  });

  await essaie('L12', async () => {
    prepare();
    fiche(VA, NA, [entree('boite', 404, '/api/v2/inbox')]); fiche(VB, NB, [entree('boite', 404, '/api/v2/inbox')]);
    process.env.VRM_NOTIF_HORLOGE = '2026-12-24T22:30:00Z';   // 23 h 30 à Paris
    let r; try { r = await lancer(); } finally { process.env.VRM_NOTIF_HORLOGE = MIDI; }
    dit(pushes.length === 0 && r && r.raison === 'envoyé' && r.sonne === false && clesMemo() === 'boite|404|/api/v2/inbox', 'L12 la nuit (23 h 30, Paris) ⇒ rangée sans sonner, incident réservé (pas redit au matin)', JSON.stringify({ pushes, r }));
    const r2 = await lancer(T + 10 * MIN);
    dit(pushes.length === 0, 'L12b au jour suivant, même incident ⇒ rien de plus', JSON.stringify({ pushes, r2 }));
  });

  await essaie('L13', async () => {
    prepare();
    fiche(VA, NA, [entree('forme_commandes', 'forme', '/commandes')]); fiche(VB, NB, [entree('forme_commandes', 'forme', '/commandes')]);
    await lancer();
    dit(auProprio().length === 1 && auxVendeurs().length === 0 && /^Forme commandes · forme · 2 vendeurs · depuis 13 h 20 · \/commandes$/.test(auProprio()[0].body), 'L13 forme inconnue chez 2 vendeurs ⇒ 1 push au propriétaire', JSON.stringify(pushes));
  });

  await essaie('L14', async () => {
    const lu = requetes.filter((x) => /ext_appareil/.test(x));
    dit(lu.length > 0 && lu.every((x) => /select=owner,id,at:data->>atMs,pl:data->pl/.test(x) && !/select=(?:[^&]*,)?data(?:,|&|$)/.test(x)), 'L14 les fiches lues en projection (owner, id, at, pl), jamais la ligne entière', JSON.stringify(lu.slice(0, 2)));
  });

  // ── A : l'Administration (même règle) ──
  await essaie('A', async () => {
    const A = await import('file://' + ADMIN);
    const L = await import('file://' + LIB);
    const rows = [
      { owner: VA, id: `ext_appareil_${NA}`, at: String(T), pl: [entree('commandes_liste_sold', 404, LISTE), entree('commandes_liste_purchased', 403, LISTE)] },
      { owner: VB, id: `ext_appareil_${NB}`, at: String(T), pl: [entree('commandes_liste_sold', 404, LISTE), entree('commandes_liste_purchased', 403, LISTE)] },
      { owner: VC, id: `ext_appareil_${NC}`, at: String(T), pl: [entree('boite', 404, '/api/v2/inbox')] },
    ];
    const lu = { comptes: [], fraicheur: [], appareilsPl: rows, raisons: {} };
    const t = A.assemblerTechnique(lu, { maintenant: T });
    const P = t.pannesSite || [];
    dit(P.length === 1 && P[0].cle === `lecture:commandes_liste_sold|404|${LISTE}` && P[0].vendeurs === 2 && P[0].site === 'vinted' && P[0].flux[0] === `commandes_liste_sold · 404 · ${LISTE}` && P[0].depuis === new Date(T - 40 * 60e3).toISOString(),
      'A1 l’onglet Fiabilité : la lecture en 404 chez 2 vendeurs (le 403 et le vendeur seul écartés)', JSON.stringify(P));
    dit(!/6666|7000/.test(JSON.stringify(P)), 'A2 aucune identité de vendeur ni n° de compte dans la rangée');
    const t2 = A.assemblerTechnique({ ...lu, appareilsPl: null }, { maintenant: T });
    dit(t2.pannesSite === null && t2.raisons.pannesSite === 'base', 'A3 fiches illisibles ⇒ « pas su » (jamais « aucune cassure »)', JSON.stringify({ p: t2.pannesSite, r: t2.raisons }));
    const src = fs.readFileSync(ADMIN, 'utf8');
    dit(src.includes('lireTout(env, fetcher, REQ_APPAREILS_PL)') && L.REQ_APPAREILS_PL === 'app_data?id=like.ext_appareil_*&select=owner,id,at:data->>atMs,pl:data->pl', 'A4 l’Administration lit les fiches par `lireTout` (toutes les pages), en projection');
  });

  // ── W : le câblage ──
  await essaie('W', async () => {
    const src = fs.readFileSync(CRON, 'utf8');
    const sondes = src.slice(src.indexOf("if (moment === 'sondes') {"), src.indexOf("if (moment === 'sauvegarde') {"));
    dit(/lectures = await alerteLecturesProprio\(\)/.test(sondes), 'W1 appelé à chaque passage `?moment=sondes` (pg_cron `vrm-sondes`, toutes les 10 min)');
    dit(/contexteVendeur\.run\(\{ owner: proprietaire \}, \(\) => sendPushToAll\(\{ \.\.\.notif, cat: 'signalement', url: '\/\?tab=settings' \}\)\)\),\n  \}\);\n\}/.test(src), 'W2 envoyé dans le contexte du PROPRIÉTAIRE, catégorie `signalement`');
    const nb = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js')).length;
    dit(nb <= 12, `W3 aucune fonction api/ de plus (${nb} ≤ 12)`);
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
