require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE RAPPEL DE LA VEILLE AU SOIR, EXÉCUTÉ (node scripts/bancs/rappel-soir.cjs)
// ═══════════════════════════════════════════════════════════════════════════
// Retenu par Julien le 11 octobre (« Demain : N colis à poster ») ; devenu le
// RÉSUMÉ DU SOIR le 10 nov. (lot AT, api/_lib/resume-soir.js) : seulement ce qu'il
// y a à faire DEMAIN — colis à date limite LUE demain (ou déjà en retard), colis à
// retirer dont le dernier jour lu est demain, offres Vestiaire reçues qui expirent
// avant demain soir — et RIEN si rien demain. UNE notification. §4.10 : on
// lance le VRAI `api/ship-reminders.js?moment=soir` (et le vrai widget pour
// comparer) sur une fausse base CLOISONNÉE à DEUX vendeurs, un faux Web Push
// (rien ne part), un mercredi 21 octobre 2026 à 20 h 05 (Paris). On exige :
//   • A a 4 colis à poster (3 Vinted + 1 eBay ; un coché « posté » exclu) : il
//     reçoit « Demain : 2 colis à déposer » (1 limite lue demain, 1 déjà en
//     retard ; l'eBay dû dans 4 jours et la vente sans bordereau dont la limite
//     ESTIMÉE tombe demain ne sont PAS dits), sur SON appareil ;
//   • le total du cron (`n`) reste CELUI du widget (même règle, §11) ;
//   • rien demain (colis dus plus tard) ⇒ rien ne sonne, rien mémorisé ;
//   • B : un colis à retirer dont le dernier jour LU est demain, une offre
//     Vestiaire reçue qui expire demain ⇒ « Demain : 1 retrait, 1 offre », le
//     toucher ouvre la carte du colis ; l'offre seule ouvre Messages · Vestiaire ;
//     une offre envoyée par lui, une qui expire plus tard, un dernier jour
//     aujourd'hui ou après-demain ne sont pas dits ;
//   • B n'a rien à poster ⇒ rien pour B ;
//   • une fois par jour : relancé ⇒ rien ; mémo non écrit / illisible ⇒ rien ;
//   • préférence « soir » coupée ⇒ rien ; ventes Vinted illisibles ⇒ rien ;
//     eBay illisible ⇒ « au moins », eBay nommé ;
//   • toutes les lectures portent owner=eq.<vendeur> ;
//   • le passage du soir n'envoie NI le rappel du matin, NI l'URSSAF, NI le bilan,
//     et le passage du matin n'envoie pas le rappel du soir ;
//   • vercel.json porte le second cron vers la MÊME route.
//   (16 nov., lot alerte-soir-colis) :
//   • le corps nomme les N° PAR IDENTITÉ (transaction → item_id du détail lu →
//     `vinted_annonce_numeros`) : « 1 avant 23 h 59 : N°215 · 1 encore à déposer ce soir, avant 23 h 59 : N°193 » (7 déc. : la limite de ce soir n’est pas « en retard ») ;
//   • le lendemain soir, un colis déjà dit n'est PAS redit (ni N°215 ni N°193) ;
//     seul le colis neuf l'est ; un colis déjà dit dont la limite LUE est le
//     lendemain l'est encore ;
//   • sans heure choisie, le défaut est 19 h (heure de Paris) : passage horaire
//     de 18 h 05 ⇒ rien, de 19 h 05 ⇒ envoyé, le cron de 20 h 05 ne le redit pas.
// Aucune fixture : tout est inventé ici.
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };

process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
// (9 nov.) Depuis le 7 nov. (api/_lib/cle-service.js) une route sans clé de service répond
// 503 et ne lit rien : le banc lui donne une clé FICTIVE (le faux fetch ne la regarde pas).
// Les vendeurs du banc ne sont pas des UUID ⇒ accesVendeur rend « pas su », qui ne coupe
// pas. Le 503 sans clé est tenu par scripts/audit-cle-service.cjs.
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.CRON_SECRET = 'cle-banc-cron'; // obligatoire depuis dc4799f (la route refuse sans elle)
const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

const SOIR = Date.parse('2026-10-21T18:05:00Z');      // mercredi, 20 h 05 à Paris
const vraiNow = Date.now;
const J = 86400000;
const iso = (t) => new Date(t).toISOString();
const ebayCmd = (id, shipBy) => ({
  orderId: id, creationDate: iso(SOIR - 2 * J), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
  cancelStatus: { cancelState: 'NONE_REQUESTED' }, fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }],
  lineItems: [{ lineItemId: '1', title: 'Paire ' + id, sku: 'VRM-7', legacyItemId: '117', quantity: 1, lineItemFulfillmentInstructions: { shipByDate: shipBy } }],
});

const vendeurs = () => ({
  A: {
    subs: [{ endpoint: 'https://fcm.googleapis.com/A1', keys: {} }], prefs: null,
    comptes: [{ vinted_user_id: '11', login: 'vendeuse_a' }],
    main: { vinted_sales_hidden: [], vinted_accounts_hidden: [], vinted_ship_done: { 102: true }, vinted_bords_shipped: {}, vrm_widget_token: 'tokA',
      // (16 nov.) Les N° des annonces, par identifiant d'annonce (inventés).
      vinted_annonce_numeros: { 9006: { numero: '215' }, 9007: { numero: '193' }, 9999: { numero: '777' } } },
    // (16 nov.) Le détail lu de chaque transaction : son identifiant d'annonce (scalaire `meta`, comme en base).
    txn: [{ tx: '106', item: '9006' }, { tx: '107', item: '9007' }],
    ventes: { 11: { cap: iso(SOIR - 3600000), txns: ['102', '106', '107', '108'], orders: [
      { transaction_id: 102, status: 'Le paiement a été validé', date: iso(SOIR - J), price: { amount: '23.5' }, transaction_user_status: 'needs_action' },
      { transaction_id: 106, status: 'Le paiement a été validé', date: iso(SOIR - J), price: { amount: '30' }, transaction_user_status: 'needs_action' },
      { transaction_id: 107, status: 'Le paiement a été validé', date: iso(SOIR - 4 * J), price: { amount: '45' }, transaction_user_status: 'needs_action' },
      // (10 nov.) Aucun e-mail de bordereau : limite ESTIMÉE (vente + 7 j) = demain. Un plancher,
      // pas une date lue : le résumé du soir ne la dit PAS « à déposer demain ».
      { transaction_id: 108, status: 'Le paiement a été validé', date: iso(SOIR - 6 * J), price: { amount: '50' }, transaction_user_status: 'needs_action' },
    ] } },
    // §6.3 (22 oct.) : la forme RÉELLE d'un bordereau email — `filename` et
    // `receivedAt` sont sur 204 lignes sur 204 ; la table « un bordereau par
    // vente » de l'app (et désormais des rappels) ne lit que celles-là.
    bords: [
      { id: 'email_bord_106', data: { transaction: '106', dateLimite: '22/10/2026 23:59', numero: '12', filename: 'Bordereau-Vinted-106.pdf', receivedAt: iso(SOIR - J) } },
      { id: 'email_bord_107', data: { transaction: '107', dateLimite: '21/10/2026 23:59', numero: '14', filename: 'Bordereau-Vinted-107.pdf', receivedAt: iso(SOIR - 4 * J) } },     // limite ce soir : demain, c'est en retard
      { id: 'email_bord_102', data: { transaction: '102', dateLimite: '20/10/2026 23:59', numero: '9', filename: 'Bordereau-Vinted-102.pdf', receivedAt: iso(SOIR - J) } },   // coché « posté » : jamais compté
    ],
    ebay: [ebayCmd('E1', '2026-10-25T21:00:00Z')],
  },
  B: {
    subs: [{ endpoint: 'https://fcm.googleapis.com/B1', keys: {} }], prefs: null,
    comptes: [{ vinted_user_id: '22', login: 'vendeur_b' }],
    main: { vinted_sales_hidden: [], vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {}, vrm_widget_token: 'tokB' },
    ventes: { 22: { cap: iso(SOIR - 3600000), txns: [], orders: [{ transaction_id: 201, status: 'Commande finalisée', date: iso(SOIR - 9 * J), price: { amount: '40' } }] } },
    bords: [], ebay: [], tracks: [], vcOffres: undefined,
  },
});
// (10 nov., lot AT) Un colis à retirer (ligne e-mail, scalaires dans `meta` comme en base).
const track = (suivi, limite, lieu = 'Tabac des Halles, 8 Rue des Lilas, 44000 Nantes') => {
  const m = { status: 'available', receivedAt: iso(SOIR - 2 * J), arriveLe: iso(SOIR - 2 * J), limite, suivi, subject: `Votre colis ${suivi} est disponible`, carrier: 'mondialrelay', lieu, code: '454602' };
  return { id: 'email_track_mondialrelay_' + suivi, data: m, meta: m };
};
// Une offre Vestiaire (la forme de `vc_offres` rangée par l'extension 5.319).
const offreVc = (id, expireMs, par = 'acheteur') => ({ id, produit: '9' + id, compte: '555', titre: 'Sac', expire: iso(expireMs), ouverte: true, aToi: par === 'acheteur', dernier: { action: 'offer', par, at: iso(SOIR - J) }, offre: 20000, initial: 25000 });

let V, memos, lus, ecrits, pannes;
const reset = () => { V = vendeurs(); memos = {}; lus = []; ecrits = []; pannes = new Set(); pushes.length = 0; };
const rep = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const chemin = (obj, p) => p.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function projette(ligne, select) {
  if (!select || select === '*') return ligne;
  const out = {};
  for (const item of select.split(',')) {
    const [alias, expr] = item.includes(':') ? item.split(/:(.+)/) : [item, item];
    const morceaux = expr.split(/->>?/).map((k) => k.replace(/^"(.*)"$/, "$1"));   // `->"9006"` = la clé 9006, comme PostgREST
    const b = morceaux.shift();
    let v = b === 'meta' ? ligne.meta : b === 'data' ? ligne.data : ligne[b];
    if (morceaux.length) v = chemin(v, morceaux);
    if (/->>/.test(expr) && v != null) v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v === undefined ? null : v;
  }
  return out;
}
const lignesDe = (o) => {
  const v = V[o]; if (!v) return [];
  const L = [{ id: 'main', data: v.main }];
  for (const [uid, x] of Object.entries(v.ventes)) L.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: x.cap, payload: { my_orders: x.orders }, resume: { txns: x.txns } } });
  for (const b of v.bords) L.push(b);
  for (const t of (v.tracks || [])) L.push(t);
  for (const x of (v.txn || [])) L.push({ id: `harvest_11_txn_${x.tx}`, data: { payload: { transaction: { id: Number(x.tx), item_id: Number(x.item) } } }, meta: { id: x.tx, item_id: x.item } });
  if (v.vcOffres) L.push({ id: 'vc_offres', data: { capturedAt: iso(SOIR - 3600000), offres: v.vcOffres } });
  L.push({ id: 'ebay_orders', data: { orders: v.ebay } });
  L.push({ id: 'push_subs', data: { subs: v.subs } });
  if (v.prefs) L.push({ id: 'push_prefs', data: v.prefs });
  for (const [id, data] of Object.entries(memos[o] || {})) L.push({ id, data });
  return L;
};
const filtreId = (id, q) => {
  const eq = /(?:^|&)id=eq\.([^&]+)/.exec(q), like = /(?:^|&)id=like\.([^&]+)/.exec(q);
  if (eq) return id === eq[1];
  if (like) { const re = require('../_like.cjs').likeRegex(like[1]); return re.test(id); }
  return true;
};
global.fetch = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url)), m = opts.method || 'GET';
  // (9 déc.) La langue du compte (route d'administration de Supabase, `user_metadata.langue`) : celle du vendeur du banc.
  const adm = /\/auth\/v1\/admin\/users\/([^/?]+)/.exec(u);
  if (adm) { lus.push(u); return V[adm[1]] && V[adm[1]].langue ? rep({ id: adm[1], user_metadata: { langue: V[adm[1]].langue } }) : rep({}, 404); }
  if (!u.includes('/rest/v1/')) return rep({}, 404);
  const [table, q = ''] = u.split('/rest/v1/')[1].split('?');
  const own = (/(?:^|&)owner=eq\.([^&]+)/.exec(q) || [])[1] || null;
  if (m === 'POST' && table === 'app_data') {
    for (const l of JSON.parse(opts.body || '[]')) {
      ecrits.push({ id: l.id, owner: l.owner || null, data: l.data });
      if (pannes.has(`ecrire:${l.owner}:${l.id}`)) return rep('<html>522</html>', 522);
      (memos[l.owner] = memos[l.owner] || {})[l.id] = l.data;
    }
    return rep('', 201);
  }
  lus.push(u);
  const select = (/(?:^|&)select=([^&]+)/.exec(q) || [])[1] || '';
  if (table === 'app_data' && /select=owner&limit=1/.test(q)) return rep([{ owner: 'A' }]);
  if (table === 'app_data' && /id=eq\.main/.test(q) && !own) return rep(Object.keys(V).map((o) => projette({ owner: o, id: 'main', data: V[o].main }, select)));
  if (!own) return rep({ message: 'lecture sans vendeur' }, 400);
  for (const p of pannes) { const [o, motif] = p.split(':'); if (o === own && (table + '?' + q).includes(motif)) return rep('<html>522</html>', 522); }
  if (table === 'vinted_accounts') return rep((V[own] ? V[own].comptes : []).map((c) => projette(c, select)));
  if (table !== 'app_data') return rep([]);
  return rep(lignesDe(own).filter((l) => filtreId(l.id, q)).map((l) => projette({ ...l, owner: own }, select)));
};
const res = () => ({ code: null, corps: null, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, setHeader() {}, end() { return this; } });

(async () => {
  reset();
  let cron, widget;
  try { cron = (await import('file://' + path.join(RACINE, 'api', 'ship-reminders.js'))).default; } catch (e) { dit(false, 'api/ship-reminders.js se charge', e.message); }
  try { widget = (await import('file://' + path.join(RACINE, 'api', 'widget.js'))).default; } catch (e) { dit(false, 'api/widget.js se charge', e.message); }
  const lancer = async (t, query = { moment: 'soir' }) => { Date.now = () => t; try { const r = res(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query }, r); return r; } finally { Date.now = vraiNow; } };
  const soirDe = (o) => pushes.filter((p) => /^soir-/.test(p.tag || '') && p.endpoint.includes('/' + o));

  console.log('── Le soir : ce qu’il y a à faire DEMAIN, pour chacun le sien');
  await essaie('soir', async () => {
    reset();
    const r = await lancer(SOIR);
    const a = soirDe('A'), b = soirDe('B');
    const p = a[0] || {};
    console.log(`     sur le téléphone de A : « ${p.title} » / « ${p.body} »`);
    dit(a.length === 1, 'A reçoit UN rappel du soir sur son appareil', `A=${a.length} · HTTP ${r.code}`);
    dit(p.title === 'Demain : 2 colis à déposer', 'le titre dit « Demain : 2 colis à déposer » (1 limite lue demain + 1 en retard ; l’eBay dû dans 4 jours, la limite ESTIMÉE de demain et le colis coché « posté » ne sont pas dits)', p.title);
    dit(/^1 avant 23 h 59\b/.test(p.body || '') && /1 encore à déposer ce soir, avant 23 h 59/.test(p.body || '') && !/déjà en retard|à poster/.test(p.body || ''), 'le corps : l’heure LUE de la limite de demain, puis (7 déc.) la limite de CE SOIR dite « encore à déposer ce soir », jamais « déjà en retard » — le bordereau du colis coché « posté » n’est pas compté', p.body);
    dit((p.title || '').length <= 40 && (p.body || '').length <= 170, 'la forme passe par api/_lib/push.js (titre ≤ 40, corps ≤ 170)');
    dit(/^1 avant 23 h 59 : N°215 · 1 encore à déposer ce soir, avant 23 h 59 : N°193$/.test(p.body || '') && !/N°777|N°12\b|N°14\b/.test(p.body || ''), '(16 nov.) le corps nomme les N° PAR IDENTITÉ (transaction → annonce → N°), jamais le n° lu dans le titre d’un e-mail', p.body);
    dit(p.url === '/?tab=ventes&cible=colonne&colonne=prets', 'le clic ouvre Ventes · À expédier, sur la colonne « Prêts à imprimer » (31 oct. ; 11 nov.)', p.url);
    dit(b.length === 0, 'B n’a rien à poster ⇒ rien pour B', `B=${b.length}`);
    const lect = lus.filter((u) => /orders_sold|email\\?_bord|ebay_orders|ebay_comptes|vinted_accounts|soir_reminder_dedup/.test(u));
    // (13 nov.) La liste des VENDEURS à traiter (`vinted_accounts?select=owner`, aucune donnée, seulement les owner)
    // n'est pas une lecture des données d'un vendeur : elle ne porte pas de filtre. Toute autre lecture en porte un.
    // (9 déc.) De même la sonde des captures (1er déc., passage GLOBAL du cron, api/_lib/sonde-captures.js `SELECT_LIGNES`) :
    // l'identifiant, le vendeur et deux DATES de chaque ligne, aucune donnée — jamais lue pour une notification d'un vendeur.
    const enumVendeurs = (u) => /vinted_accounts\?select=owner(&|$)/.test(u) || /[?&]select=id,owner,updated_at,cap:meta->>capturedAt(&|$)/.test(u);
    dit(lect.length > 0 && lect.filter((u) => !enumVendeurs(u)).every((u) => /owner=eq\./.test(u)), 'toutes les lectures portent owner=eq.<vendeur> (hors la liste des vendeurs, qui ne lit que les owner)', `${lect.length} lectures`);
    dit(!pushes.some((x) => /^(ship-reminder|urssaf-|bilan-)/.test(x.tag || '')), 'le passage du soir n’envoie ni le rappel du matin, ni l’URSSAF, ni le bilan');
  });

  console.log('\n── Le nombre du widget');
  await essaie('widget', async () => {
    reset();
    Date.now = () => SOIR;
    const w = res();
    try { await widget({ method: 'GET', headers: {}, query: { k: 'tokA' } }, w); } finally { Date.now = vraiNow; }
    reset();
    const r = await lancer(SOIR);
    const bil = r.corps && Array.isArray(r.corps.bilans) ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(w.corps && w.corps.ship && bil && bil.n === w.corps.ship.total, 'le soir annonce exactement les colis « à expédier » du widget', `soir=${bil && bil.n} widget=${w.corps && w.corps.ship && w.corps.ship.total}`);
  });

  // (29 déc., revue api-sécurité) Une vente Leboncoin connue SEULEMENT par e-mail : le soir la compte comme le widget et le bilan
  // (avant : « n = vinted + ebay + leboncoin + vestiaire », sans les ventes par e-mail).
  await essaie('vente par e-mail', async () => {
    const mail = { id: 'vente_email_leboncoin_c4440001', data: { site: 'leboncoin', commande: '4440001', vente: true, issue: 'sure', venduLe: iso(SOIR - 86400000), titre: 'Article inventé', montant: { prix: { valeur: '25', devise: 'EUR' } } } };
    reset(); V.A.tracks = [...(V.A.tracks || []), mail];
    Date.now = () => SOIR;
    const w = res();
    try { await widget({ method: 'GET', headers: {}, query: { k: 'tokA' } }, w); } finally { Date.now = vraiNow; }
    const avec = w.corps && w.corps.ship ? w.corps.ship.total : null;
    reset(); V.A.tracks = [...(V.A.tracks || []), mail];
    const r = await lancer(SOIR);
    const bil = r.corps && Array.isArray(r.corps.bilans) ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(Number.isInteger(avec) && w.corps.ship.parEmail && w.corps.ship.parEmail.total === 1 && bil && bil.n === avec, 'une vente Leboncoin connue par e-mail : le soir dit le même nombre que le widget (e-mail compris)', `soir=${bil && bil.n} widget=${avec}`);
  });

  console.log('\n── Rien demain ⇒ rien ne sonne');
  await essaie('rien demain', async () => {
    reset();
    // A : la limite lue de 106 passe à après-demain + 2, 107 aussi ; l'eBay est dû dans 4 jours.
    V.A.bords[0].data.dateLimite = '24/10/2026 23:59'; V.A.bords[1].data.dateLimite = '25/10/2026 12:00';
    const r = await lancer(SOIR);
    const bil = r.corps && Array.isArray(r.corps.bilans) ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(soirDe('A').length === 0, 'A a 4 colis à poster, aucun pour demain (la limite estimée n’est pas lue) ⇒ rien ne sonne (« rien demain » ne se dit pas)', `${soirDe('A').length}`);
    dit(bil && bil.n === 4 && /rien demain/.test(String(bil.soir)), 'le cron le rapporte : n = 4 à poster, « rien demain »', JSON.stringify(bil && { n: bil.n, soir: bil.soir }));
    dit(!((memos.A || {}).soir_reminder_dedup), 'rien mémorisé : si un colis devient dû ce soir, le prochain passage peut le dire');
  });

  console.log('\n── Codes à retirer et offres Vestiaire qui expirent demain');
  await essaie('retrait et offre', async () => {
    reset();
    V.B.tracks = [track('30000077', '2026-10-22'), track('30000078', '2026-10-21', 'Bar Test, 5 Rue Exemple, 56000 Vannes'), track('30000079', '2026-10-24')];
    V.B.vcOffres = {
      n101: offreVc('101', Date.parse('2026-10-22T13:00:00Z')),          // reçue, expire demain 15 h ⇒ dite
      n102: offreVc('102', Date.parse('2026-10-24T13:00:00Z')),          // reçue, expire dans 3 jours ⇒ non
      n103: offreVc('103', Date.parse('2026-10-22T09:00:00Z'), 'vendeur'), // envoyée par lui ⇒ jamais
    };
    await lancer(SOIR);
    const b = soirDe('B'), p = b[0] || {};
    console.log(`     sur le téléphone de B : « ${p.title} » / « ${p.body} » → ${p.url}`);
    dit(b.length === 1, 'B (aucun colis à poster) reçoit UNE notification du soir', `${b.length}`);
    // (9 déc., lot resume-soir-20h) « à retirer » = TOUS les colis prouvés arrivés et pas finis (3 ici), dont 1 au dernier jour LU demain.
    dit(p.title === 'Demain : 3 retraits, 1 offre Vestiaire', '(9 déc.) le titre : 3 retraits (tous les colis arrivés, pas seulement le dernier jour), 1 offre (Vestiaire, reçue, expire demain ; 6ef2983d : celles de Vinted n’expirent pas)', p.title);
    dit(/^Dernier jour pour 1 retrait · 2 autres à retirer · 1 offre Vestiaire expire demain soir$/i.test(p.body || '') && !/Vannes|Bar Test/.test(p.body || ''), 'le corps : 1 au dernier jour, 2 autres, l’offre — trop long pour le point (≤ 90), jamais celui dont le dernier jour est aujourd’hui (le matin l’a dit)', p.body);
    dit(/1 offre Vestiaire expire demain soir/.test(p.body || '') && !/Vinted/.test(p.body || ''), 'l’offre envoyée par lui et celle qui expire dans 3 jours ne sont pas dites ; aucune offre Vinted (elles n’expirent pas)', p.body);
    dit(p.url === '/?tab=achats&cible=colonne&colonne=retirer', '(9 déc.) plusieurs colis à retirer : le toucher ouvre la colonne « À retirer »', p.url);
    reset();
    V.B.vcOffres = { n101: offreVc('101', Date.parse('2026-10-22T13:00:00Z')) };
    await lancer(SOIR);
    const q = soirDe('B')[0] || {};
    dit(q.title === 'Demain : 1 offre Vestiaire expire' && q.url === '/?tab=messages&site=vestiaire', 'une offre seule : « Demain : 1 offre expire », le toucher ouvre Messages · Vestiaire', `${q.title} → ${q.url}`);
    reset();
    V.B.vcOffres = { n101: offreVc('101', Date.parse('2026-10-22T13:00:00Z')) };
    pannes.add('B:vc_offres');
    await lancer(SOIR);
    dit(soirDe('B').length === 0, 'offres illisibles et rien d’autre ⇒ rien ne sonne (« pas su » n’annonce rien)');
  });

  console.log('\n── Une fois par jour');
  await essaie('doublon', async () => {
    reset();
    await lancer(SOIR); await lancer(SOIR + 1800000);
    dit(soirDe('A').length === 1, 'relancé le même soir : aucun second rappel', `${soirDe('A').length}`);
    await lancer(SOIR + J);
    dit(soirDe('A').length === 2, 'le lendemain soir : un nouveau rappel', `${soirDe('A').length}`);
  });
  // (16 nov., lot alerte-soir-colis) Pas de relance le lendemain pour le même colis.
  await essaie('pas de relance', async () => {
    reset();
    await lancer(SOIR);
    const memo = (memos.A || {}).soir_reminder_dedup || {};
    dit(memo.colis && memo.colis['v:106'] === '2026-10-21' && memo.colis['v:107'] === '2026-10-21' && !memo.colis['v:108'], 'le mémo du soir retient CHAQUE colis dit (par n° de transaction), pas celui qui n’a pas été dit', JSON.stringify(memo.colis));
    await lancer(SOIR + J);
    const l = soirDe('A');
    const p = l[1] || {};
    console.log(`     le lendemain, sur le téléphone de A : « ${p.title} » / « ${p.body} »`);
    // (9 déc.) Il ne sonne que pour le colis NEUF, mais quand il part il compte TOUT (jamais un total partiel présenté comme complet) ;
    // les N° déjà dits ne sont pas redits.
    dit(l.length === 2 && !/N°215|N°193/.test((p.title || '') + (p.body || '')) && p.title === 'Demain : 3 colis à déposer' && /^1 encore à déposer ce soir, avant 23 h 59 · 1 déjà en retard · 1 date estimée passée/.test(p.body || ''), 'le lendemain : le colis neuf (date estimée passée) fait sonner ; le total dit les 3 (11 déc., #1851 : la limite d’aujourd’hui pas passée « encore à déposer ce soir », celle d’hier « déjà en retard »), sans redire N°215 ni N°193', `${p.title} / ${p.body}`);
    reset();
    await lancer(SOIR);
    V.A.bords[1].data.dateLimite = '23/10/2026 12:00';   // le bordereau de 107 (déjà dit) donne une limite LUE au lendemain
    V.A.bords[0].data.dateLimite = '24/10/2026 12:00';
    await lancer(SOIR + J);
    const q = soirDe('A')[1] || {};
    dit(/N°193/.test(q.body || '') && /avant 12 h/.test(q.body || '') && !/N°215/.test(q.body || ''), 'un colis déjà dit dont la limite LUE tombe le lendemain est redit (N°193, avant 12 h) ; N°215 (limite plus tard) ne l’est pas', `${q.title} / ${q.body}`);
  });
  await essaie('mémo non écrit', async () => {
    reset(); pannes.add('ecrire:A:soir_reminder_dedup');
    await lancer(SOIR);
    dit(soirDe('A').length === 0, 'le mémo de A ne s’écrit pas ⇒ rien (sinon il repartirait au prochain passage)');
  });
  await essaie('mémo illisible', async () => {
    reset(); pannes.add('A:soir_reminder_dedup');
    await lancer(SOIR);
    dit(soirDe('A').length === 0, 'le mémo de A est illisible ⇒ rien (pas su s’il est déjà parti)');
  });

  console.log('\n── Préférence, lectures ratées');
  await essaie('préférence', async () => {
    reset(); V.A.prefs = { soir: false };
    await lancer(SOIR);
    dit(soirDe('A').length === 0, '« Colis de demain » coupé chez A ⇒ rien');
  });
  await essaie('ventes illisibles', async () => {
    reset(); pannes.add('A:orders_sold');
    await lancer(SOIR);
    dit(soirDe('A').length === 0 && !((memos.A || {}).soir_reminder_dedup), 'ventes Vinted illisibles ⇒ rien envoyé, rien mémorisé (jamais un nombre inventé)');
  });
  await essaie('eBay illisible', async () => {
    reset(); pannes.add('A:ebay_orders');
    await lancer(SOIR);
    const p = soirDe('A')[0] || {};
    dit(/au moins 2 colis/.test(p.title || '') && /eBay pas relu/.test(p.body || ''), 'eBay illisible ⇒ « au moins 2 colis », eBay nommé', `${p.title} / ${p.body}`);
  });

  // (11 nov., décision C8) L'heure CHOISIE (Paramètres → Notifications, `push_prefs.soirHeure`, 18–22 h,
  // heure de Paris). Défaut inchangé : le cron de Vercel (SOIR = 20 h 05 l'été d'octobre).
  console.log('\n── (C8) L’heure du résumé, réglable');
  const horaire = { moment: 'soir', passage: 'heure' };
  await essaie('heure choisie', async () => {
    reset(); V.A.prefs = { soirHeure: 22 };
    let r = await lancer(SOIR);
    const bil = r.corps && r.corps.bilans ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(soirDe('A').length === 0 && /pas encore 22 h/.test(String(bil && bil.soir)) && !((memos.A || {}).soir_reminder_dedup), 'C8. A a choisi 22 h : le cron de 20 h 05 n’envoie rien, ne mémorise rien', JSON.stringify(bil && bil.soir));
    r = await lancer(SOIR + 3600000, horaire);
    dit(soirDe('A').length === 0, 'C8. passage horaire à 21 h 05 : pas encore 22 h ⇒ rien');
    r = await lancer(SOIR + 2 * 3600000, horaire);
    dit(soirDe('A').length === 1 && (soirDe('A')[0].title || '') === 'Demain : 2 colis à déposer', 'C8. passage horaire à 22 h 05 : le résumé part, le même texte', JSON.stringify(soirDe('A').map((x) => x.title)));
    await lancer(SOIR + 3 * 3600000, horaire);
    dit(soirDe('A').length === 1, 'C8. une fois par soir : 23 h 05 ⇒ rien de plus');
    dit(r.corps && r.corps.passage === 'heure' && !('sondes' in r.corps), 'C8. le passage horaire ne fait que le résumé (ni sondes, ni eBay relu, ni bilan)', JSON.stringify(Object.keys(r.corps || {})));
  });
  // (9 déc., lot resume-soir-20h — demande validée par Julien : « à 20 h, heure de Paris ») Sans heure choisie : 20 h,
  // été comme hiver. Ni le passage horaire ni le CRON de 19 h 05 (Paris) ne partent avant — l'hiver, le cron de
  // Vercel (18:00 UTC) tombe à 19 h : il doit attendre.
  await essaie('heure par défaut', async () => {
    reset();
    await lancer(SOIR - 2 * 3600000, horaire);
    dit(soirDe('A').length === 0, '(9 déc.) sans heure choisie, le passage horaire de 18 h 05 ne fait rien');
    let r = await lancer(SOIR - 3600000, horaire);
    dit(soirDe('A').length === 0, '(9 déc.) sans heure choisie, le passage horaire de 19 h 05 ne fait rien (défaut 20 h)', `${soirDe('A').length}`);
    r = await lancer(SOIR - 3600000);
    const bil = r.corps && r.corps.bilans ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(soirDe('A').length === 0 && /pas encore 20 h/.test(String(bil && bil.soir)) && !((memos.A || {}).soir_reminder_dedup), '(9 déc.) le cron de 19 h 05 (l’heure du cron de Vercel l’hiver) n’envoie rien, ne mémorise rien', JSON.stringify(bil && bil.soir));
    await lancer(SOIR, horaire);
    dit(soirDe('A').length === 1, '(9 déc.) sans heure choisie : 20 h 05 (heure de Paris), le défaut — il part', `${soirDe('A').length}`);
    await lancer(SOIR + 1500000);
    dit(soirDe('A').length === 1, '(9 déc.) le cron / la relance de 20 h 30 ne le redit pas (mémo du jour)');
    const T = await import('file://' + path.join(RACINE, 'api', '_lib', 'notif-textes.js'));
    const hiver = Date.parse('2026-12-09T18:05:00Z'), hiver2 = Date.parse('2026-12-09T19:05:00Z');
    dit(T.HEURE_SOIR_DEFAUT === 20 && T.soirALHeure({}, hiver) === false && T.soirALHeure({}, hiver2) === true && T.soirALHeure(null, hiver2) === true,
      '(9 déc.) l’hiver : 18:05 UTC (19 h 05 à Paris) ⇒ pas encore ; 19:05 UTC (20 h 05) ⇒ oui', `${T.HEURE_SOIR_DEFAUT} ${T.soirALHeure({}, hiver)} ${T.soirALHeure({}, hiver2)}`);
  });
  await essaie('heure plus tôt', async () => {
    reset(); V.A.prefs = { soirHeure: 18 };
    await lancer(SOIR - 2 * 3600000, horaire);
    dit(soirDe('A').length === 1, 'C8. A a choisi 18 h : passage horaire de 18 h 05 ⇒ le résumé part');
    await lancer(SOIR);
    dit(soirDe('A').length === 1, 'C8. le cron de 20 h 05 ne le renvoie pas (mémo du jour)');
  });
  await essaie('heure et catégorie', async () => {
    reset(); V.A.prefs = { soirHeure: 19, soir: false };
    await lancer(SOIR - 3600000 + 600000, horaire);
    dit(soirDe('A').length === 0, 'C8. une heure choisie ne rallume pas une préférence coupée');
  });

  // ═══ (9 déc., lot resume-soir-20h) « 3 colis à déposer demain · 2 à retirer » ═══════════════════════
  console.log('\n── (9 déc.) Une notification : à déposer · à retirer');
  const push = await import('file://' + path.join(RACINE, 'api', '_lib', 'push.js'));
  const froid = () => { try { push.oublierPrefsVues(); push.oublierLangues(); } catch (_) {} };
  await essaie('deux sortes', async () => {
    reset(); froid();
    V.A.tracks = [track('30000501', '2026-10-25')];
    await lancer(SOIR);
    const p = soirDe('A')[0] || {};
    console.log(`     sur le téléphone de A : « ${p.title} » / « ${p.body} »`);
    dit(soirDe('A').length === 1 && p.title === 'Demain : 2 colis, 1 retrait', 'A : UNE notification « Demain : 2 colis, 1 retrait » (le corps détaille à déposer · à retirer)', p.title);
    dit(/^1 avant 23 h 59(?: : N°215)? · 1 encore à déposer ce soir, avant 23 h 59(?: : N°193)? · À retirer à Tabac des Halles$/i.test(p.body || '') && !/retard/.test(p.body || ''), 'le corps : le détail des colis (11 déc., #1851 : la limite de ce soir n’est pas « en retard » ; N° retirés si > 90) puis le point du colis à retirer', p.body);
    dit(soirDe('B').length === 0, 'B (rien) : rien — chaque vendeur le sien, dans le même passage', `${soirDe('B').length}`);
  });
  await essaie('plusieurs vendeurs', async () => {
    reset(); froid();
    V.B.tracks = [track('30000601', '2026-10-25'), track('30000602', '2026-10-26', 'Bar Test, 5 Rue Exemple, 56000 Vannes')];
    await lancer(SOIR);
    const a = soirDe('A'), b = soirDe('B');
    dit(a.length === 1 && b.length === 1 && a[0].title === 'Demain : 2 colis à déposer' && b[0].title === 'Demain : 2 colis à retirer', 'A et B : une notification chacun, chacun ses nombres (A 2 à déposer, B 2 à retirer)', `${a.map((x) => x.title)} | ${b.map((x) => x.title)}`);
    dit(!/30000601|Tabac|Vannes/.test(a[0] && (a[0].title + a[0].body + a[0].url)) && !/N°/.test(b[0] && b[0].body), 'rien de B chez A, rien de A chez B', `${a[0] && a[0].body} | ${b[0] && b[0].body}`);
  });
  await essaie('retrait neuf seulement', async () => {
    reset(); froid();
    V.B.tracks = [track('30000701', '2026-10-24')];
    await lancer(SOIR);
    const p = soirDe('B')[0] || {};
    dit(soirDe('B').length === 1 && p.title === 'Demain : 1 colis à retirer' && /^À retirer à Tabac des Halles$/.test(p.body || '') && p.url === '/?tab=achats&cible=retrait&suivi=30000701', '1er soir : « Demain : 1 colis à retirer » — le toucher ouvre SA carte', `${p.title} / ${p.body} → ${p.url}`);
    const r2 = await lancer(SOIR + J);
    const bil = r2.corps && r2.corps.bilans ? r2.corps.bilans.find((x) => x.owner === 'B') : null;
    dit(soirDe('B').length === 1 && /rien de neuf/.test(String(bil && bil.soir)), '2e soir, le même colis toujours là, rien de neuf ⇒ rien ne sonne (on ne redit pas chaque soir la même chose)', JSON.stringify(bil && bil.soir));
    await lancer(SOIR + 2 * J);
    const q = soirDe('B')[1] || {};
    dit(soirDe('B').length === 2 && /^Dernier jour pour retirer à Tabac des Halles$/.test(q.body || ''), '3e soir : son dernier jour LU est demain (et le matin ne l’a pas dit) ⇒ il sonne', `${q.title} / ${q.body}`);
  });
  await essaie('retraits pas lus', async () => {
    reset(); froid();
    V.B.tracks = [track('30000801', '2026-10-24')];
    V.A.tracks = [track('30000802', '2026-10-24')];
    pannes.add('B:email_track'); pannes.add('A:email_track');
    const rp = await lancer(SOIR);
    const bp = rp.corps && rp.corps.bilans ? rp.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(bp && bp.retraits === 'pas su', 'le cron rapporte « pas su » pour les retraits (jamais 0)', JSON.stringify(bp && bp.retraits));
    const a = soirDe('A')[0] || {};
    dit(soirDe('B').length === 0, 'B : les colis à retirer illisibles et rien d’autre ⇒ rien (jamais « 0 à retirer »)', `${soirDe('B').length}`);
    dit(a.title === 'Demain : 2 colis à déposer' && !/retir/i.test((a.title || '') + (a.body || '')), 'A : retraits illisibles ⇒ ils ne sont pas dits (ni nombre ni « 0 ») ; les colis à déposer, eux, le sont', `${a.title} / ${a.body}`);
  });
  await essaie('préférences pas lues', async () => {
    reset(); froid();
    pannes.add('A:push_prefs');
    const r = await lancer(SOIR);
    const bil = r.corps && r.corps.bilans ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(soirDe('A').length === 0 && /préférences pas lues/.test(String(bil && bil.soir)), 'préférences illisibles (et aucune copie) ⇒ rien : ni son heure ni « éteint » ne se devinent', JSON.stringify(bil && bil.soir));
  });
  await essaie('éteint', async () => {
    reset(); froid(); V.A.prefs = { soirActif: false };
    const r = await lancer(SOIR);
    const bil = r.corps && r.corps.bilans ? r.corps.bilans.find((x) => x.owner === 'A') : null;
    dit(soirDe('A').length === 0 && /éteint/.test(String(bil && bil.soir)) && !((memos.A || {}).soir_reminder_dedup), 'Paramètres → Notifications, « Résumé du soir » · Éteint ⇒ rien, rien mémorisé', JSON.stringify(bil && bil.soir));
    reset(); froid(); V.A.prefs = { soirActif: true };
    await lancer(SOIR);
    dit(soirDe('A').length === 1, 'rallumé ⇒ il part');
  });
  await essaie('compte exclu', async () => {
    reset(); froid(); V.A.main.vinted_accounts_hidden = ['11'];
    await lancer(SOIR);
    // Un compte écarté des TOTAUX (compta, bilan) garde ses cartons sur l'étagère : la règle de Colis (app, widget,
    // soir — src/ecrans/Comptabilite.jsx `toShip` : « un colis à poster n'est pas une préférence d'affichage »).
    dit(soirDe('A').length === 1 && (soirDe('A')[0].title || '') === 'Demain : 2 colis à déposer', 'un compte écarté des totaux garde ses colis à déposer (la règle de Colis, la même que l’app et le widget)', soirDe('A').map((x) => x.title).join(' | '));
  });
  await essaie('double déclenchement', async () => {
    reset(); froid();
    await Promise.all([lancer(SOIR), lancer(SOIR, horaire)]);
    await lancer(SOIR + 600000); await lancer(SOIR + 900000, horaire);
    dit(soirDe('A').length === 1, 'cron, passage horaire et relance le même soir (deux à la fois, puis encore) ⇒ UNE notification', `${soirDe('A').length}`);
    // Le curseur du passage (ligne du propriétaire neutre) perdu : c'est le mémo DU VENDEUR (persisté, jamais une variable
    // de module) qui garde « une fois par soir ».
    delete memos['00000000-0000-0000-0000-000000000000']; delete (memos.A || {}).push_journal;   // (et le centre de notifications, qui reconnaît son tag)
    await lancer(SOIR + 1200000);
    dit(soirDe('A').length === 1, 'curseur du passage et centre perdus, relancé : le mémo du vendeur (`soir_reminder_dedup`) garde UNE notification', `${soirDe('A').length}`);
  });
  await essaie('langue', async () => {
    reset(); froid(); V.A.langue = 'en'; V.A.tracks = [track('30000901', '2026-10-25')];
    await lancer(SOIR);
    const p = soirDe('A')[0] || {};
    dit(p.title === 'Tomorrow: 2 parcels, 1 pickup' && /still to drop off tonight/.test(p.body || '') && !/already late/.test(p.body || ''), 'la langue du compte (Paramètres → Langue) : en anglais', `${p.title} / ${p.body}`);
    const A = await import('file://' + path.join(RACINE, 'api', '_lib', 'notif-apercus.js'));
    const ex = { colis: { demain: 3, retard: 0, aVerifier: 0 }, retraits: { n: 2, demain: 0 }, offres: { n: 0 } };
    const tous = A.LANGUES_SOIR.map((l) => A.texteSoir({ ...ex, langue: l }));
    dit(A.LANGUES_SOIR.length === 5 && tous.every((t) => t.title.length <= 40 && /3/.test(t.title) && /2/.test(t.title)) && new Set(tous.map((t) => t.title)).size === 5, 'cinq langues, titre ≤ 40, les deux nombres dans chacune', tous.map((t) => t.title).join(' | '));
  });

  console.log('\n── Le matin ne part pas le soir, et inversement');
  await essaie('matin', async () => {
    reset();
    await lancer(SOIR, {});
    dit(soirDe('A').length === 0, 'sans `moment=soir`, le cron du matin n’envoie pas le rappel du soir');
  });
  await essaie('vercel.json', async () => {
    const vj = JSON.parse(fs.readFileSync(path.join(RACINE, 'vercel.json'), 'utf8'));
    const crons = Array.isArray(vj.crons) ? vj.crons : [];
    // Un chemin de cron SANS paramètre (la doc de Vercel n'en montre aucun) : une
    // réécriture le mène à la MÊME route avec `?moment=soir`.
    const soir = crons.find((c) => c.path === '/api/rappel-soir');
    const rw = (vj.rewrites || []).find((r) => r.source === '/api/rappel-soir');
    const gh = fs.readFileSync(path.join(RACINE, '.github', 'workflows', 'resume-soir-heure.yml'), 'utf8');
    // (12 déc., crons-supabase) La cadence vit dans la base (pg_cron `vrm-soir-heure`, migration 061) ; GitHub en garde.
    const m061 = fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', '061-crons-supabase.sql'), 'utf8');
    dit(/cron\.schedule\('vrm-soir-heure', '13 16-21 \* \* \*', \$\$select vrm_cron\.appeler\('\/api\/ship-reminders\?moment=soir&passage=heure'/.test(m061) && /moment=soir&passage=heure/.test(gh), 'C8. pg_cron appelle le passage horaire de 16 h à 21 h UTC (18 h → 22 h à Paris) ; GitHub en garde');
    dit(crons.length === 2 && !!soir && /^0 1[89] \* \* \*$/.test(soir.schedule) && !!rw && rw.destination === '/api/ship-reminders?moment=soir', 'vercel.json : un second cron, une fois par jour, réécrit vers la MÊME route (?moment=soir)', JSON.stringify(crons));
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
