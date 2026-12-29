require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ════════════════════════════════════════════════════════════════════════════
//  LA NOTIFICATION DE FIN D'UNE SÉRIE DE FAVORIS (28 déc. 2026)
//
//  Julien : « je demande d'en faire 15 ; à la fin, quand tout est envoyé, je veux une notification sur mon iPhone : tous les
//  messages ont été envoyés ». On EXÉCUTE la VRAIE route `api/compte.js?mode=favoris` (fausse base à état, la même forme que
//  audit-favoris-agent-famine.cjs) et le VRAI envoi `sendPushToAll` (api/_lib/push.js) ; seul `web-push` est remplacé par un
//  envoyeur qui note ce qui part vers le téléphone. On compte les notifications DE FIN (étiquette `favoris-file-…`) :
//   N1  une série lancée à la main, 15 sur 15 relus « envoyé » : UNE notification « Favoris : 15 messages envoyés sur 15 » ;
//   N2  la série pas finie (un favori encore en attente) : AUCUNE notification de fin ;
//   N3  12 partis, 3 déjà en conversation : « 12 messages envoyés sur 15 » / « 3 non envoyés : déjà en conversation » ;
//   N4  arrêtée par le plafond d'actions de l'extension : « 12 messages envoyés sur 15 » / « 3 non envoyés : limite d’actions
//       de l’heure » (les 2 restés en attente comptent : ils ne sont pas partis) ;
//   N5  la série AUTOMATIQUE finie (plus rien à envoyer) : UNE notification « 12 messages envoyés sur 15 », une seule fois
//       (le tour suivant ne la redit pas) ; un « incertain » n'est jamais compté « envoyé » ;
//   N6  sa catégorie « Messages aux favoris » coupée : rien ne sonne ;
//   N7  (« lance tout ») une personne qui a mis 3 articles en favori dans une série lancée à la main : UN message (son favori le
//       plus récent), les 2 autres « regroupés (même acheteur) », dits à part dans la notification de fin.
//   N8  (28 déc., favauto2) un message parti alors que d'autres attendent : « encore N en file » (lot à la main, mode auto) ;
//   N9  la limite du JOUR atteinte, des favoris en file : « Favoris : 3 envoyés · 12 en file » / « limite du jour atteinte · reprise
//       HH:MM », une fois — jamais « fait » ;
//   N10 l'extension dit « aucun onglet Vinted » (`auto_arret`) : dit une fois si des favoris attendent, rien sinon.
//  `--prouve` (§6.1) : le code d'AVANT (`--avant <ref>`, défaut origin/main) doit être ROUGE, puis chaque MUTATION. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
// Les clés sont lues au CHARGEMENT de api/_lib/push.js : posées avant tout import.
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BNbanc';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const RACINE = process.env.FAV_FIN_RACINE || path.join(__dirname, '..');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 300) : '')); } };

const U = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', UID = '123', NEUTRE = '00000000-0000-0000-0000-000000000000';
const H = 3600000, MIN = 60000;
// Lundi 2 novembre 2026, 14 h à Paris (13 h UTC).
const T0 = Date.parse('2026-11-02T13:00:00Z');

// ── La fausse base ───────────────────────────────────────────────────────────
function lirChemin(v, expr) { for (const p of expr.split(/->>|->/).slice(1)) v = v == null ? undefined : (/^\d+$/.test(p) && Array.isArray(v) ? v[Number(p)] : v[p]); return v; }
function contient(a, b) {
  if (Array.isArray(b)) return Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x)));
  if (b && typeof b === 'object') return a && typeof a === 'object' && Object.keys(b).every((k) => contient(a[k], b[k]));
  return a === b;
}
function filtre(row, k, v) {
  if (k === 'select' || k === 'limit' || k === 'order' || k === 'on_conflict') return true;
  const champ = k === 'id' || k === 'owner' ? row[k] : lirChemin(row.data, k);
  const texte = /->>/.test(k) ? (champ == null ? null : typeof champ === 'object' ? JSON.stringify(champ) : String(champ)) : champ;
  if (v.startsWith('eq.')) return String(texte) === v.slice(3);
  if (v.startsWith('in.(')) return v.slice(4, -1).split(',').includes(String(texte));
  if (v.startsWith('like.')) { const re = require('./_like.cjs').likeRegex(v.slice(5)); return re.test(String(texte)); }
  if (v.startsWith('cs.')) return contient(champ, JSON.parse(v.slice(3)));
  if (v === 'is.null') return champ == null;
  throw new Error('filtre inconnu ' + k + '=' + v);
}
function projette(row, select) {
  if (!select) return row;
  const out = {};
  for (const c of select.split(',')) {
    const m = /^(?:([A-Za-z_]\w*):)?(.+)$/.exec(c.trim()); const alias = m[1], expr = m[2];
    if (['id', 'owner', 'data'].includes(expr)) { out[alias || expr] = row[expr]; continue; }
    let v = lirChemin(row.data, expr);
    if (/->>[^>]*$/.test(expr) && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias || expr.split(/->>|->/).pop()] = v === undefined ? null : v;
  }
  return out;
}
function faireBase() {
  const lignes = new Map(); // `${owner}|${id}` → row
  const etat = { lectureKO: () => false, appels: [] };
  const json = (j, status = 200) => new Response(JSON.stringify(j), { status });
  const fetch = async (url, o = {}) => {
    const u = new URL(url); etat.appels.push(u);
    if (!/supabase\.co$/.test(u.hostname)) throw new Error('réseau inattendu ' + u.hostname);
    if (u.pathname.endsWith('/auth/v1/user')) return json({ id: U });
    // (22 déc., train ext 11) `vrm_acces` au nom du vendeur : sa VRAIE forme (migration 027, { obligatoire, proprietaire, acces, lecture }) — sans elle,
    // la porte des gestes (offres finales) dit « pas su » et rien ne part. Abonnement pas obligatoire : la production aujourd'hui.
    if (u.pathname.endsWith('/rpc/vrm_acces')) return json({ obligatoire: false, proprietaire: false, acces: true, lecture: true });
    if (u.pathname.endsWith('/vinted_accounts')) return json([{ owner: U, vinted_user_id: UID }]);
    const service = o.headers && (o.headers.apikey === 'sb_secret_banc');
    const m = o.method || 'GET';
    const params = [...u.searchParams.entries()];
    if (m === 'GET') {
      if (etat.lectureKO(u)) return json({ message: 'panne' }, 503);
      let rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v)));
      if (!service) rows = rows.filter((r) => r.owner === U);
      const lim = Number(u.searchParams.get('limit')) || Infinity;
      return json(rows.slice(0, lim).map((r) => projette(r, u.searchParams.get('select'))));
    }
    if (!service) return json({}, 403);
    if (m === 'POST') { const [row] = JSON.parse(o.body); const k = row.owner + '|' + row.id; if (lignes.has(k)) return json({}, 409); lignes.set(k, structuredClone(row)); return new Response(null, { status: 201 }); }
    if (m === 'PATCH') {
      const rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v)));
      for (const r of rows) r.data = JSON.parse(o.body).data;
      return json(rows.map((r) => ({ id: r.id })));
    }
    return json({}, 405);
  };
  const poser = (id, data, owner = U) => lignes.set(owner + '|' + id, { owner, id, data: structuredClone(data) });
  const lire = (id, owner = U) => lignes.get(owner + '|' + id)?.data;
  return { fetch, poser, lire, etat, lignes };
}

// ── Le monde du vendeur (inventé) ────────────────────────────────────────────
// Trois favoris RÉCENTS (arrivés après l'allumage), prouvés par la forme `user_id`
// (une création native sur l'article 101 pour la personne 201).
function monde(b, { maintenant, favoris, dressing, garde, boite, reglages = true, trace = true }) {
  const notif = (id, user, item, ilYa) => ({ id, user_id: user, body: 'Camille a ajouté ton article à ses favoris.', link: `/items/${item}/conversation/new?from_notification=true`, created_at: new Date(maintenant - ilYa).toISOString() });
  b.poser(`harvest_${UID}_notifications`, { uid: UID, type: 'notifications', domain: 'www.vinted.fr', payload: { notifications: favoris.map((f) => notif(...f)) } });
  if (trace) b.poser(`harvest_${UID}_wreq_api_v2_conversations`, { uid: UID, method: 'POST', path: '/api/v2/conversations', body: JSON.stringify({ initiator: 'native-banc', item_id: '101', opposite_user_id: '201' }) });
  if (reglages) b.poser(`vrm_favoris_reglages_${UID}`, { version: 1, envoisActifs: false, message: '{Bonjour|Salut} {username} !', pourcentage: 10, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 0, intervalleMaxMinutes: null });
  const items = dressing || [101, 102, 103, 104, 105, 106].map((id) => ({ id, is_closed: false, is_hidden: false, is_draft: false, is_reserved: false }));
  b.poser(`harvest_${UID}_listings`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { pagination: { total_entries: items.length }, items } });
  b.poser('main', { vinted_offres_garde: garde === undefined ? { v: 1, at: maintenant - H, items: [], complet: true, manques: [], ambigus: 0 } : garde });
  b.poser(`harvest_${UID}_inbox`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { conversations: boite || [{ id: 9, opposite_user: { id: 999 } }] } });
}

async function chargerRoute() {
  const mod = await import(path.join(RACINE, 'api', 'compte.js'));
  const auto = await import(path.join(RACINE, 'src', 'favorisAuto.js')).catch(() => null);
  return { handler: mod.default, auto };
}
function appelant(handler, b) {
  return async (action, extra = {}, methode) => {
    let code, body; const res = { setHeader() {}, status(v) { code = v; return this; }, json(v) { body = v; return this; }, end() { return this; } };
    const corps = action ? JSON.stringify({ action, ...extra }) : undefined;
    const req = { method: methode || (action ? 'POST' : 'GET'), query: { uid: UID, mode: 'favoris' }, headers: { authorization: 'Bearer banc.session.jwt', 'content-type': 'application/json' }, body: action ? JSON.parse(corps) : undefined,
      on(ev, fn) { if (ev === 'data' && corps) fn(Buffer.from(corps)); if (ev === 'end') fn(); return this; }, [Symbol.asyncIterator]: async function* () { if (corps) yield Buffer.from(corps); } };
    await handler(req, res); return { code, body };
  };
}
const REGLAGES = { actif: true, attenteMin: 10, attenteMax: 60, heureDebut: 9, heureFin: 21, jours: [1, 2, 3, 4, 5, 6, 7], parJour: 30, parHeure: 12 };

const CLE = 'favoris_file_' + require('crypto').createHash('sha256').update(UID).digest('hex');
const JETON = '11111111-2222-4333-8444-555555555555';
// Une file lancée à la main : `n` favoris d'un lot, les premiers déjà conclus (`faits` : [etat, raison]), le dernier EN COURS (autorisé).
function fileManuelle(maintenant, faits, { attente = 0, enCours = {} } = {}) {
  const job = (i, etat, raison) => ({ id: `${300 + i}:${700 + i}`, notificationId: 'n' + i, itemId: String(300 + i), recipientId: String(700 + i), etat, ...(raison ? { raison } : {}), lot: 'lotbanc1', message: 'Bonjour', intervalleMinutes: 0, ecrits: etat === 'envoye' ? 2 : 0, poseLe: maintenant - H });
  const jobs = faits.map(([etat, raison], i) => job(i, etat, raison));
  for (let k = 0; k < attente; k++) jobs.push(job(faits.length + k, 'attente'));
  const dernier = job(faits.length + attente, 'reserve'); Object.assign(dernier, enCours); jobs.push(dernier);
  return { version: 1, proprietaires: [U], groupes: { [U]: { active: true, lot: 'lotbanc1', jobs, prochain: 0 } }, tentatives: [maintenant - 30000], enCours: { owner: U, id: dernier.id, jeton: JETON, suivi: JETON, at: maintenant - 30000, delai: 30000, prochainAvant: 0, globalAvant: 0, autorise: true }, prochainGlobal: 0 };
}
// La file du mode AUTOMATIQUE après une série : le journal (le plus récent d'abord), plus rien d'attente.
function fileAuto(maintenant, entrees) {
  const journal = entrees.map(([etat, raison], i) => ({ at: maintenant - (i + 1) * 3 * MIN, notificationId: 'a' + i, itemId: String(400 + i), etat, ...(raison ? { raison } : {}), nom: 'banc' + i }));
  const jobs = entrees.filter(([e]) => e === 'envoye').map((_, i) => ({ id: `${400 + i}:${800 + i}`, notificationId: 'a' + i, itemId: String(400 + i), recipientId: String(800 + i), etat: 'envoye', auto: true, lot: 'auto', ecrits: 2, poseLe: maintenant - 2 * H }));
  return { version: 1, proprietaires: [U], groupes: { [U]: { active: false, jobs, prochain: 0, auto: { reglages: { ...REGLAGES, parHeure: 15 }, allumeLe: maintenant - 5 * H, journal } } }, tentatives: [], enCours: null, prochainGlobal: 0, autoEnvois: [] };
}

async function principal() {
  const { handler } = await chargerRoute();
  const ancienNow = Date.now;
  // Le seul faux : l'envoi vers le téléphone (web-push). Tout le reste est le vrai code.
  const webpush = require(require.resolve('web-push', { paths: [RACINE] }));
  const partis = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { partis.push(JSON.parse(body)); return { statusCode: 201 }; };
  const P = await import(path.join(RACINE, 'api', '_lib', 'push.js'));
  const FAMILLE = (await import(path.join(RACINE, 'api', '_lib', 'notif-textes.js'))).familleDe('favoris');
  let horloge = T0; Date.now = () => horloge;
  const neuf = (file, { coupee = false } = {}) => {
    const b = faireBase(); global.fetch = b.fetch; partis.length = 0;
    try { P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {}
    b.poser('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc', keys: { p256dh: 'x', auth: 'y' } }] });
    if (coupee) b.poser('push_prefs', { familles: { [FAMILLE]: false } });
    b.poser(CLE, file, NEUTRE);
    return { b, call: appelant(handler, b) };
  };
  const fins = () => partis.filter((p) => /^favoris-file-/.test(String(p.tag || '')));
  const resume = () => JSON.stringify(partis.map((p) => [p.tag, p.title, p.body]));
  const dbg = (b) => process.env.FIN_DBG ? console.log(b.etat.appels.map((u) => u.pathname + '?' + decodeURIComponent(u.search)).join('\n')) : null;
  try {
    console.log('N1–N4. Une série lancée à la main');
    { const { b: b0, call } = neuf(fileManuelle(horloge, Array(14).fill(['envoye'])));
      const r = await call('terminer', { jeton: JETON, resultat: 'envoye', ecrits: 2 });
      const f = fins(); if (!f.length) { dbg(b0); console.log(JSON.stringify(r.body).slice(0, 600)); }
      dit(r.code === 200 && f.length === 1 && /Favoris : 15 messages envoyés sur 15$/.test(f[0].title || '') && /Tout est parti/.test(f[0].body || ''), 'N1 15 relus « envoyé » sur 15 : UNE notification « Favoris : 15 messages envoyés sur 15 »', r.code + ' ' + resume()); }
    { const { call } = neuf(fileManuelle(horloge, Array(13).fill(['envoye']), { attente: 1 }));
      const r = await call('terminer', { jeton: JETON, resultat: 'envoye', ecrits: 2 });
      dit(r.code === 200 && fins().length === 0, 'N2 un favori encore en attente : la série n’est pas finie, AUCUNE notification de fin', r.code + ' ' + resume()); }
    { const { call } = neuf(fileManuelle(horloge, [...Array(12).fill(['envoye']), ['ignore', 'conversation_deja_contactee'], ['ignore', 'conversation_deja_contactee']]));
      const r = await call('terminer', { jeton: JETON, resultat: 'ignore', raison: 'conversation_deja_contactee', ecrits: 0 });
      const f = fins();
      dit(r.code === 200 && f.length === 1 && /Favoris : 12 messages envoyés sur 15$/.test(f[0].title || '') && /^3 non envoyés : déjà en conversation/.test(f[0].body || ''), 'N3 12 partis, 3 déjà en conversation : « 12 messages envoyés sur 15 » / « 3 non envoyés : déjà en conversation »', r.code + ' ' + resume()); }
    // Le plafond d'actions de l'extension : chaque favori a attendu sa place (12 fois au plus), puis n'est pas parti.
    { const { call } = neuf(fileManuelle(horloge, [...Array(12).fill(['envoye']), ['refuse', 'quota_extension'], ['refuse', 'quota_extension']], { enCours: { attentesQuota: 12 } }));
      const r = await call('terminer', { jeton: JETON, resultat: 'refuse', raison: 'quota_extension', ecrits: 0 });
      const f = fins();
      dit(r.code === 200 && f.length === 1 && /Favoris : 12 messages envoyés sur 15$/.test(f[0].title || '') && /^3 non envoyés : limite d’actions de l’heure/.test(f[0].body || '') && !/✅/.test(f[0].title || ''), 'N4 arrêtée par le plafond d’actions : « 12 messages envoyés sur 15 » / « 3 non envoyés : limite d’actions de l’heure » (jamais « tout est parti »)', r.code + ' ' + resume()); }
    { const { call } = neuf(fileManuelle(horloge, Array(12).fill(['envoye']), { attente: 2 }));
      const r = await call('terminer', { jeton: JETON, resultat: 'refuse', raison: 'vinted_robot', ecrits: 0 });
      const f = fins();
      dit(r.code === 200 && f.length === 1 && /Favoris : 12 messages envoyés sur 15$/.test(f[0].title || '') && /^3 non envoyés : vérification anti-robot de Vinted/.test(f[0].body || ''), 'N4 arrêtée par Vinted avec 2 favoris encore en attente : ils comptent dans les « 3 non envoyés » (raison de l’arrêt nommée)', r.code + ' ' + resume()); }
    console.log('N7. Un acheteur, un message (« lance tout »)');
    { const F = await import(path.join(RACINE, 'api', '_lib', 'favoris-file.js'));
      const t = (item, qui, minutes) => ({ itemId: String(item), recipientId: String(qui), notificationId: 'n' + item, initiator: 'want_it', le: T0 - minutes * MIN });
      // La personne 701 a mis 3 articles en favori (il y a 30, 10 et 50 min) ; 702 et 703, un chacun.
      let d = F.lancerFile(null, { owner: U, targets: [t(501, 701, 30), t(502, 702, 20), t(503, 701, 10), t(504, 703, 40), t(505, 701, 50)], message: 'Bonjour', intervalleMinutes: 0, maintenant: T0, lot: 'lotbanc7' }).data;
      const envoyes = []; let k = 0, h = T0;
      for (; k < 10; k++) { h += 2 * MIN; const jt = '00000000-0000-4000-8000-' + String(k).padStart(12, '0');
        const r = F.reserverFile(d, { owner: U, maintenant: h, jeton: jt, suivi: jt, exclus: new Set() }); if (!r.valeur.travail) break; d = r.data || d;
        envoyes.push(r.valeur.travail); d = F.consommerFile(d, { owner: U, jeton: jt, maintenant: h }).data || d; d = F.terminerFile(d, { owner: U, jeton: jt, resultat: 'envoye', maintenant: h + 1000, ecrits: 2 }).data || d; }
      const a701 = envoyes.filter((x) => x.recipientId === '701'), g = d.groupes[U], groupes = g.jobs.filter((x) => x.raison === 'meme_acheteur');
      dit(envoyes.length === 3 && a701.length === 1 && a701[0].itemId === '503', 'N7 3 favoris de la même personne dans une série : UN message, sur son favori le plus récent', JSON.stringify(envoyes.map((x) => [x.recipientId, x.itemId])));
      dit(groupes.length === 2 && groupes.every((x) => x.etat === 'ignore' && x.avec === '503:701') && F.vueFile(d, U).bilan.parSaut.meme_acheteur === 2, 'N7 les 2 autres sont traités « même acheteur » (visibles au bilan, jamais lâchés en silence)', JSON.stringify(groupes.map((x) => [x.itemId, x.etat, x.raison])));
      // Ajouté pendant la série : la personne déjà en attente garde SON favori, le nouveau est regroupé.
      let d2 = F.lancerFile(null, { owner: U, targets: [t(601, 801, 30), t(602, 802, 20)], message: 'Bonjour', intervalleMinutes: 0, maintenant: T0, lot: 'lotbanc8' }).data;
      d2 = F.lancerFile(d2, { owner: U, targets: [t(603, 801, 1)], message: 'Bonjour', intervalleMinutes: 0, maintenant: T0 + 1000, ajouter: true }).data;
      const j603 = d2.groupes[U].jobs.find((x) => x.itemId === '603');
      dit(j603 && j603.etat === 'ignore' && j603.raison === 'meme_acheteur', 'N7 ajouté pendant la série : la personne déjà en attente n’a pas de second message', JSON.stringify(j603)); }
    { const { call } = neuf(fileManuelle(horloge, [['envoye'], ['envoye'], ['ignore', 'meme_acheteur'], ['ignore', 'meme_acheteur']]));
      const r = await call('terminer', { jeton: JETON, resultat: 'envoye', ecrits: 2 });
      const f = fins();
      dit(r.code === 200 && f.length === 1 && /Favoris : 3 messages envoyés sur 3$/.test(f[0].title || '') && /2 favoris regroupés \(même acheteur\)/.test(f[0].body || '') && !/non envoy/.test(f[0].body || ''), 'N7 la notification de fin : « 3 messages envoyés sur 3 » / « 2 favoris regroupés (même acheteur) » (pas des échecs)', r.code + ' ' + resume()); }
    console.log('N5. La série automatique');
    { horloge = T0 + 3 * H;
      const { b, call } = neuf(fileAuto(horloge, [...Array(12).fill(['envoye']), ['saute', 'conversation_existante'], ['saute', 'conversation_existante'], ['incertain']]));
      monde(b, { maintenant: horloge, favoris: [] });
      const r = await call('auto', { extension: { disponible: true } });
      const f = fins();
      dit(r.code === 200 && f.length === 1 && /Favoris : 12 messages envoyés sur 15$/.test(f[0].title || '') && /^2 non envoyés : déjà en conversation/.test(f[0].body || '') && /1 à vérifier sur Vinted/.test(f[0].body || ''), 'N5 série automatique finie : UNE notification « 12 messages envoyés sur 15 » (l’incertain n’est pas « envoyé »)', r.code + ' ' + JSON.stringify(r.body && r.body.etat) + ' ' + resume());
      partis.length = 0; horloge += 5 * MIN;
      const r2 = await call('auto', { extension: { disponible: true } });
      dit(r2.code === 200 && fins().length === 0, 'N5 le tour suivant ne la redit pas (une notification par série)', r2.code + ' ' + resume()); }
    console.log('N8–N10. Des favoris attendent encore (28 déc., favauto2 : « c’est marqué fait, et c’est marqué en file »)');
    // N8 : le message PARTI dit ce qui attend encore — jamais une notification qui sonne « fini » quand la file n’est pas vide.
    { horloge = T0; const { call } = neuf(fileManuelle(horloge, Array(13).fill(['envoye']), { attente: 1 }));
      await call('terminer', { jeton: JETON, resultat: 'envoye', ecrits: 2 });
      const m = partis.filter((p) => /^fav-envoi-/.test(String(p.tag || '')));
      dit(m.length === 1 && /encore 1 en file/.test(m[0].body || '') && fins().length === 0, 'N8 un lot à la main, 1 favori encore en attente : le message parti dit « encore 1 en file », aucune notification de fin', resume()); }
    { horloge = T0 + 3 * H; const f0 = fileAuto(horloge, Array(3).fill(['envoye'])); const g0 = f0.groupes[U];
      g0.auto.aVenir = 13; g0.active = true; g0.jobs.push({ id: '450:850', notificationId: 'a9', itemId: '450', recipientId: '850', etat: 'reserve', auto: true, lot: 'auto', message: 'Bonjour', intervalleMinutes: 0, poseLe: horloge - MIN });
      Object.assign(f0, { tentatives: [horloge - 30000], enCours: { owner: U, id: '450:850', jeton: JETON, suivi: JETON, at: horloge - 30000, delai: 30000, prochainAvant: 0, globalAvant: 0, autorise: true } });
      const { call } = neuf(f0); await call('terminer', { jeton: JETON, resultat: 'envoye', ecrits: 2 });
      const m = partis.filter((p) => /^fav-envoi-/.test(String(p.tag || '')));
      dit(m.length === 1 && /encore 12 en file/.test(m[0].body || '') && fins().length === 0, 'N8 mode automatique, 13 favoris comptés à venir : le message parti dit « encore 12 en file »', resume()); }
    // N9 : la limite du JOUR atteinte, 12 favoris attendent : « Favoris : 3 envoyés · 12 en file » / « limite du jour atteinte · reprise … », UNE fois.
    { horloge = T0 + 3 * H; const f0 = fileAuto(horloge, Array(3).fill(['envoye'])); const g0 = f0.groupes[U];
      g0.auto.aVenir = 12; f0.autoEnvois = Array.from({ length: 30 }, (_, i) => horloge - 20 * H + i * 10 * MIN);
      const { b, call } = neuf(f0); monde(b, { maintenant: horloge, favoris: [] });
      const r = await call('auto', { extension: { disponible: true } }); const f = fins();
      dit(r.code === 200 && r.body.etat === 'quota_jour' && f.length === 1 && /^Favoris : 3 envoyés · 12 en file$/.test(f[0].title || '') && /^limite du jour atteinte · reprise \d\d:\d\d$/.test(f[0].body || '') && !/✅|Tout est parti|terminée/.test(f[0].title + f[0].body), 'N9 limite du jour, 12 favoris en file : « Favoris : 3 envoyés · 12 en file » / « limite du jour atteinte · reprise HH:MM » (jamais « fait »)', r.code + ' ' + (r.body && r.body.etat) + ' ' + resume());
      partis.length = 0; horloge += 5 * MIN; await call('auto', { extension: { disponible: true } });
      dit(fins().length === 0, 'N9 le tour suivant ne la redit pas (une fois par raison)', resume()); }
    // N10 : l'EXTENSION dit qu'aucun onglet Vinted n'est ouvert (`auto_arret`) : dit une fois si des favoris attendent ; rien à envoyer ⇒ rien.
    { horloge = T0 + 3 * H; const f0 = fileAuto(horloge, Array(2).fill(['envoye'])); f0.groupes[U].auto.aVenir = 5;
      const { call } = neuf(f0);
      const r = await call('auto_arret', { code: 'onglet' }); const f = fins();
      dit(r.code === 200 && r.body.dit === true && f.length === 1 && /^Favoris : 2 envoyés · 5 en file$/.test(f[0].title || '') && /^aucun onglet Vinted ouvert$/.test(f[0].body || ''), 'N10 aucun onglet Vinted : « Favoris : 2 envoyés · 5 en file » / « aucun onglet Vinted ouvert »', r.code + ' ' + JSON.stringify(r.body) + ' ' + resume());
      partis.length = 0; const r2 = await call('auto_arret', { code: 'onglet' });
      dit(r2.code === 200 && fins().length === 0, 'N10 redit : non (une fois par raison)', resume());
      const r3 = await call('auto_arret', { code: 'n_importe_quoi' });
      dit(r3.code === 400, 'N10 une raison inconnue est refusée', r3.code);
      const f1 = fileAuto(horloge, Array(2).fill(['envoye'])); f1.groupes[U].auto.aVenir = 0; const { call: c1 } = neuf(f1);
      await c1('auto_arret', { code: 'onglet' });
      dit(fins().length === 0, 'N10 plus rien n’attend : aucune notification d’arrêt', resume()); }
    console.log('N6. Sa catégorie coupée');
    { horloge = T0; const { call } = neuf(fileManuelle(horloge, Array(14).fill(['envoye'])), { coupee: true });
      const r = await call('terminer', { jeton: JETON, resultat: 'envoye', ecrits: 2 });
      dit(r.code === 200 && fins().length === 0, 'N6 « Messages aux favoris » coupé dans ses notifications : rien ne sonne', r.code + ' ' + resume()); }
  } finally { Date.now = ancienNow; }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  console.log(ko ? '❌ audit-favoris-fin-push : rouge' : '✅ audit-favoris-fin-push : une série finie, une notification juste');
  return ko;
}
// ── La preuve (§6.1) ─────────────────────────────────────────────────────────
const MUTATIONS = [
  ['api/_lib/fin-lot-textes.js', "tot && tot >= n.envoyes ? T.envSur(n.envoyes, tot) : T.env(n.envoyes)", "T.env(n.envoyes)", 'le total de la série oublié (« 15 envoyés » sans « sur 15 »)'],
  ['api/_lib/fin-lot-textes.js', "const restent = f.interrompue === true ? ent(b.attente) || 0 : 0;", "const restent = 0;", 'une file arrêtée oublie ses favoris restés en attente'],
  ['api/_lib/favoris-file.js', ",...(!['envoye','ignore'].includes(resultat)&&j.raison?{arret:j.raison}:{})", "", 'la raison de l’arrêt perdue'],
  ['api/_lib/favoris.js', "if(r.finAuto){if(!finDejaDite(r.finAuto,true))await notifierFinFavoris(owner,r.finAuto).catch(()=>{});delete r.finAuto;}", "", 'série automatique : aucune notification de fin'],
  ['api/_lib/favoris-auto.js', "if(f){finAuto=f;g.auto.finDite=maintenant;delete g.auto.arretDit;change=true;}", "if(f){finAuto=f;delete g.auto.arretDit;change=true;}", 'série automatique redite à chaque tour'],
  ['api/_lib/favoris-auto.js', "else if(x.etat==='incertain')b.incertains++;", "else if(x.etat==='incertain')b.envoyes++;", 'un envoi incertain compté « envoyé »'],
  ['api/_lib/fin-lot-textes.js', "const regroupes = ent(b.parSaut && b.parSaut.meme_acheteur) || 0", "const regroupes = 0", 'les regroupés comptés « non envoyés »'],
  ['api/_lib/favoris-file.js', "  regrouperMemeAcheteur(g,nouveaux,{lot,maintenant});", "", 'un message par favori (plus par acheteur)'],
  ['api/_lib/favoris-file.js', "if(!a||!enCours.has(k)&&(Number(n.le)||0)>(Number(a.le)||0))garde.set(k,n);", "if(!a)garde.set(k,n);", 'le premier favori gardé, pas le plus récent'],
  ['api/_lib/favoris.js', ",{reste:resteApresEnvoi(r.valeur,r.valeur.envoi)}", "", 'le message parti ne dit plus ce qui reste en file'],
  ['api/_lib/fin-lot-textes.js', "if (enFile > 0) return {", "if (false) return {", 'une série arrêtée avec des favoris en file dite comme une fin'],
  ['api/_lib/favoris.js', "if(['quota_jour','hors_horaires','pause'].includes(avant.valeur.e.etat))", "if(false)", 'la limite du jour atteinte : rien n’est dit'],
  ['api/_lib/favoris-auto.js', "const dejaDit=a.arretDit&&a.arretDit.code===code;", "const dejaDit=false;", 'un arrêt redit à chaque tour'],
  ['api/_lib/favoris-auto.js', "if(!(enFile>0)||dejaDit)", "if(dejaDit)", 'un arrêt dit alors que rien n’attend'],
  ['api/_lib/favoris-file.js', "for(const j of g.jobs||[])if(!j.auto&&['attente','reserve'].includes(j.etat)&&(!lot||j.lot===lot)){garde.set(String(j.recipientId),j);enCours.add(String(j.recipientId));}", "", 'un ajout écrit une 2ᵉ fois à la même personne'],
];
// Seuls api/, src/ et package.json sont jugés (la route et ses règles) : une copie légère, effacée après chaque essai (disque compté).
const SCRIPTS_LUS = ['_like.cjs', '_horloge-notif.cjs'];
function copieArbre(dest, ref) {
  fs.mkdirSync(path.join(dest, 'scripts'), { recursive: true });
  if (ref) cp.execSync(`git archive ${ref} api src package.json | tar -x -C ${JSON.stringify(dest)}`, { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'ignore', 'inherit'] });
  else for (const d of ['api', 'src', 'package.json']) cp.execSync(`cp -R ${JSON.stringify(path.join(__dirname, '..', d))} ${JSON.stringify(dest)}/`);
  try { fs.symlinkSync(path.join(__dirname, '..', 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
  for (const f of SCRIPTS_LUS) fs.copyFileSync(path.join(__dirname, f), path.join(dest, 'scripts', f));
  fs.copyFileSync(__filename, path.join(dest, 'scripts', path.basename(__filename)));
}
function lancer(dest) { const r = cp.spawnSync(process.execPath, [path.join(dest, 'scripts', path.basename(__filename))], { env: { ...process.env, FAV_AGENT_RACINE: dest }, encoding: 'utf8' }); return { code: r.status, sortie: (r.stdout || '') + (r.stderr || '') }; }
async function prouver() {
  const i = process.argv.indexOf('--avant'), ref = i > 0 ? process.argv[i + 1] : 'origin/main';
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-fin-'));
  let rouge = 0;
  { const dest = path.join(base, 'avant'); copieArbre(dest, ref); const r = lancer(dest); fs.rmSync(dest, { recursive: true, force: true });
    const n = (r.sortie.match(/^❌ N/gm) || []).length;
    console.log((r.code !== 0 && n > 0 ? '✅' : '❌') + ` §6.1 — sur ${ref} : ${n} contrôle(s) rouge(s)`); console.log(r.sortie.split('\n').filter((l) => /^❌ N/.test(l)).map((l) => '     ' + l.slice(0, 160)).join('\n')); if (!(r.code !== 0 && n > 0)) rouge++; }
  for (const [f, avant, apres, nom] of MUTATIONS) {
    const dest = path.join(base, 'm' + MUTATIONS.findIndex((m) => m[3] === nom)); copieArbre(dest, null);
    const p = path.join(dest, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable (${f})`); rouge++; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const r = lancer(dest); fs.rmSync(dest, { recursive: true, force: true }); const n = (r.sortie.match(/^❌ N/gm) || []).length;
    console.log((n > 0 ? '✅' : '❌') + ` mutation « ${nom} » : ${n} rouge(s)`); if (!n) rouge++;
  }
  try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) {}
  console.log(rouge ? `\n❌ preuve : ${rouge} échec(s)` : '\n✅ preuve : le code d’avant et chaque mutation sont rouges');
  return rouge;
}

(async () => { const ko2 = process.argv.includes("--prouve") ? await prouver() : await principal(); process.exit(ko2 ? 1 : 0); })();
