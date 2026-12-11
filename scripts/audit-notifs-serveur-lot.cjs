#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES NOTIFICATIONS DU SERVEUR, LOT DU 7 DÉC. (rappels colis, retraits, pannes, contrôle de nuit)
// ════════════════════════════════════════════════════════════════════════════
// Une revue a CONFIRMÉ (en exécutant origin/main) des défauts dans les notifications envoyées par le serveur.
// Ce banc EXÉCUTE le vrai code (§4.10) : la route `api/ship-reminders.js` (matin, soir), la vraie porte
// `sendPushToAll`, la vraie route `api/email-inbound.js`, les vrais émetteurs (`retraits-retard-notif`,
// `verification-vinted`), le vrai réveil (`reveil-calme`) et le vrai contrôle de nuit (`controle-nuit`), sur une
// fausse base, un faux Web Push (rien ne part) et une horloge fixée (Paris). Données INVENTÉES (dépôt public).
//   R8   matin : un site pas relu (eBay) est NOMMÉ, le total dit « au moins » ;
//   R9   soir : un colis Vestiaire en retard n'est dit qu'UNE fois (par identité) ;
//   R10  matin et soir dans la langue du compte ;
//   R11  soir : une limite de CE SOIR pas passée n'est jamais « déjà en retard » ;
//   R12  matin : un colis à poster avant 10 h sonne pendant les heures calmes (l'échéance est passée) ;
//   R13  « Dernier jour » d'un retrait : sonne un jour calme, le réveil d'un jour calme le dit, un rappel échu
//        n'est jamais rejoué, gardé pour plus tard il dit le JOUR (jamais « aujourd'hui ») ;
//   R15  le colis d'une VENTE qui revient : « Ta vente revient », ouvre la vente (jamais Achats, jamais « remboursement ») ;
//   R16  rappel de retrait et arrivée dans la langue du compte ;
//   R37  couper « Rappels » ne coupe pas une panne (« Vinted demande une vérification ») ;
//   R38  « paire vendue encore en ligne » sonne la nuit, garde son geste (≤ 90), ouvre « À retirer ailleurs » ;
//   R39  le bouton d'action parle la langue de la notification (seule et groupée) ;
//   R40  vérification Vinted et essai dans la langue du compte ; l'essai dit « tes appareils » ;
//   R41  contrôle de nuit : un problème réglé puis revenu est redit ;
//   R42  « comptes pas relus depuis 24 h » ne sonne plus ;
//   R43  liste des N° rétrécie de 50 : « 50 », pas « 1 », et toujours dite la nuit suivante ;
//   R44  sans Vinted : les totaux sont comparés (les autres sites datent la source) ; nouvel inscrit sans liste ⇒ en ordre ;
//   R45  allemand : « Konten », « 1 N° fehlt ».
//   --sur <dossier> : juge un autre arbre (le code d'avant : il doit être ROUGE).
//   --mutations     : réaffaiblit chaque règle ; chaque mutation doit rendre le banc rouge.
'use strict';
require('./bancs/_garde-reseau.cjs');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');
const iSur = process.argv.indexOf('--sur');
const R = process.env.AUDIT_RACINE || (iSur > 0 ? path.resolve(process.argv[iSur + 1]) : path.join(__dirname, '..'));
const NM = path.join(__dirname, '..', 'node_modules');
let ok = 0, ko = 0;
const SILENCE = process.env.BANC_SILENCE === '1';
const dit = (c, l, d = '') => { if (c) { ok++; if (!SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 300) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };

// ── Les mutations : chacune réaffaiblit UNE règle ; le banc doit devenir rouge ──
const MUTATIONS = {
  'matin-sans-manque': ['api/ship-reminders.js', "const manque = [vintedManque && 'Vinted', !eb && 'eBay', !vcR && 'Vestiaire'].filter(Boolean);", 'const manque = [];'],
  'vc-sans-identite': ['api/_lib/soir-colis.js', "if (classe) out.push({ cle: 'c:' + String(x.id), classe });", "if (classe) out.push({ cle: 'c:' + String(x.id) + ':' + Math.random(), classe });"],
  // (11 déc., train des oubliés) Le soir de main (9 déc.) rédige déjà dans la langue du compte (`langueDuVendeur`) ET la
  // rédaction (`redaction`) le refait : les deux passent par `redigerResumeSoir` — c'est LÀ que la règle se réaffaiblit.
  'soir-sans-langue': ['api/_lib/colis-rappel-textes.js', 'const M = MOTS_SOIR[langue] || MOTS_SOIR.fr;', 'const M = MOTS_SOIR.fr;'],
  'ce-soir-en-retard': ['api/_lib/soir-colis.js', "    else if (c === 'aujourdhui' && lue) classe = 'ceSoir';", "    else if (c === 'aujourdhui' && lue) classe = 'retard';"],
  'matin-sans-echeance': ['api/ship-reminders.js', '...(echeanceMatin ? { echeance: echeanceMatin } : {}), ', ''],
  'retrait-sans-echeance': ['api/ship-reminders.js', 'const echeance = x.limiteAt || finDuJourParis(x.limite) || null;', 'const echeance = x.limiteAt || null;'],
  'reveil-rejoue-echu': ['api/_lib/reveil-calme.js', '    if (Number.isSafeInteger(e.ech) && e.ech < maintenant) continue;\n', ''],
  'reveil-jour-calme-muet': ['api/_lib/reveil-calme.js', "  if (calmeJour && !c.actif) return { envoyer: false, raison: 'jour-calme' };", "  if (calmeJour) return { envoyer: false, raison: 'jour-calme' };"],
  'vente-revient-achats': ['api/email-inbound.js', ": (track.status === 'retour' && sensLigne === 'sortant' ? DESTINATIONS.vente({ tx: txLigne }) : DESTINATIONS.achat({})),", ': DESTINATIONS.achat({}),'],
  'arrivee-francais': ['api/email-inbound.js', '...(redColis ? { redaction: redColis } : {}),', ''],
  'panne-dans-rappels': ['api/_lib/notif-textes.js', "  capture: 'pannes',", "  capture: 'rappels',"],
  'retraits-capture': ['api/_lib/retraits-retard-notif.js', "sendPushToAll({ cat: 'doublevente', urgent: true,", "sendPushToAll({ cat: 'capture', urgent: true,"],
  'bouton-francais': ['api/_lib/push.js', 'title: libelleAction(act.title, langue)', 'title: act.title'],
  'verification-francais': ['api/_lib/verification-vinted.js', "    redaction: { sorte: 'verification', compte: nom, quoi: ar.quoi } });", '  });'],
  'memo-jamais-efface': ['api/_lib/controle-nuit.js', 'if (controleEnOrdre(data, maintenant) && memo && typeof memo === \'object\' && memo.sig) {', 'if (false) {'],
  'enligne-notifie': ['src/controleNuit.js', "  { cle: 'enligne-24h', ou: 'vendeur', nom: 'Annonces à confirmer',", "  { cle: 'enligne-24h', ou: 'vendeur', nom: 'Annonces à confirmer', notifie: true,"],
  'pool-longueur': ['api/_lib/controle-nuit.js', "valeurs['pool-retreci'] = { ids: r.ids, n: r.manque };", "valeurs['pool-retreci'] = r.ids;"],
  'source-vinted-seule': ['api/_lib/controle-nuit.js', "const autres = Array.isArray(autresL) ? autresL.flatMap((r) => [r && r.u, r && r.c]) : [];", 'const autres = [];'],
  'kontoen': ['api/_lib/notif-redaction.js', "${n > 1 ? 'Konten' : 'Konto'}", "Konto${n > 1 ? 'en' : ''}"],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0;
  for (const [nom, [fic, avant, apres]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-notifs-serveur-'));
    try {
      for (const x of ['api', 'src', 'package.json', 'vercel.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
      fs.symlinkSync(NM, path.join(t, 'node_modules'), 'dir');
      const p = path.join(t, fic); const src = fs.readFileSync(p, 'utf8');
      if (!src.includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${fic}`); rouges = -999; continue; }
      fs.writeFileSync(p, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t, BANC_SILENCE: '1' }, encoding: 'utf8', timeout: 600000 });
      // Rouge = le banc a TOURNÉ jusqu'au bout et une RÈGLE a échoué — jamais un banc qui lève.
      const sortie = r.stdout || '';
      const fini = /\d+ vert\(s\), \d+ rouge\(s\)/.test(sortie) && !/a levé/.test(sortie);
      const rouge = r.status !== 0 && fini;
      if (!fini) console.log(`   (le banc n’a pas tourné jusqu’au bout : ${(sortie.split('\n').find((l) => /a levé/.test(l)) || (r.stderr || '').split('\n')[0] || '').slice(0, 200)})`);
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (la règle est gardée)' : 'encore vert : la règle n’est pas gardée'}`);
      if (rouge) { rouges++; console.log('   ' + sortie.split('\n').filter((l) => l.startsWith('❌')).slice(0, 2).join('\n   ').slice(0, 300)); }
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rendent le banc rouge`);
  process.exit(rouges === n ? 0 : 1);
}

// ── L'environnement des routes ───────────────────────────────────────────────
const O = '11111111-2222-4333-8444-555555555555';
process.env.SUPABASE_URL = 'https://banc.supabase.test';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.CRON_SECRET = 'cle-banc-cron';
process.env.EMAIL_INBOUND_SECRET = 'cle-banc-notifs';
process.env.VRM_OWNER_UID = O;
process.env.VRM_NOTIF_FENETRE = '0';
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
const webpush = require(path.join(NM, 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };

const J = 86400000;
const iso = (t) => new Date(t).toISOString();
const MERCREDI = '2026-10-21';
const aParis = (hhmm, jour = MERCREDI) => Date.parse(`${jour}T${hhmm}:00+02:00`);   // octobre : heure d'été (UTC+2)

// ── LA FAUSSE BASE DU CRON (la forme du banc rappel-soir : projections `select=`, `meta`, filtres d'id) ──
let ST, memos, pannes;
const etatNeuf = () => ({
  langue: 'fr', prefs: null,
  comptes: [{ vinted_user_id: '11', login: 'vendeuse_a' }],
  main: { vinted_sales_hidden: [], vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {}, vinted_annonce_numeros: { 9007: { numero: '193' } } },
  ventes: { 11: { cap: null, txns: [], orders: [] } }, txn: [], bords: [], tracks: [], vc: null, ebay: [], extra: [],
  subs: [{ endpoint: 'https://fcm.googleapis.com/banc', keys: {} }],
});
const reset = () => { ST = etatNeuf(); memos = {}; pannes = new Set(); pushes.length = 0; };
const chemin = (obj, p) => p.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function projette(ligne, select) {
  if (!select || select === '*') return ligne;
  const out = {};
  for (const item of select.split(',')) {
    const [alias, expr] = item.includes(':') ? item.split(/:(.+)/) : [item, item];
    const morceaux = expr.split(/->>?/).map((k) => k.replace(/^"(.*)"$/, '$1'));
    const b = morceaux.shift();
    let v = b === 'meta' ? ligne.meta : b === 'data' ? ligne.data : ligne[b];
    if (morceaux.length) v = chemin(v, morceaux);
    if (/->>/.test(expr) && v != null) v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v === undefined ? null : v;
  }
  return out;
}
const lignes = () => {
  const L = [{ id: 'main', data: ST.main }];
  for (const [uid, x] of Object.entries(ST.ventes)) L.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: x.cap, payload: { my_orders: x.orders }, resume: { txns: x.txns } } });
  for (const b of ST.bords) L.push(b);
  for (const t of ST.tracks) L.push(t);
  for (const x of ST.txn) L.push({ id: `harvest_11_txn_${x.tx}`, data: { payload: { transaction: { id: Number(x.tx), item_id: Number(x.item) } } }, meta: { id: x.tx, item_id: x.item } });
  if (ST.vc) { L.push({ id: 'vc_ventes', data: { ventes: ST.vc, capturedAt: iso(Date.now() - 3600000) } }); L.push({ id: 'vc_listings', data: { liens: {} } }); }
  L.push({ id: 'ebay_orders', data: { orders: ST.ebay, capturedAt: iso(Date.now() - 3600000) } });
  L.push({ id: 'push_subs', data: { subs: ST.subs } });
  if (ST.prefs) L.push({ id: 'push_prefs', data: ST.prefs });
  for (const x of ST.extra) L.push(x);
  for (const [id, data] of Object.entries(memos)) L.push({ id, data });
  return L;
};
const filtreId = (id, q) => {
  const eq = /(?:^|&)id=eq\.([^&]+)/.exec(q), like = /(?:^|&)id=like\.([^&]+)/.exec(q);
  if (eq) return id === eq[1];
  if (like) { const re = require('./_like.cjs').likeRegex(like[1]); return re.test(id); }
  return true;
};
const rep = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const fetchCron = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url)), m = (opts.method || 'GET').toUpperCase();
  if (u.includes('/auth/v1/admin/users/')) return rep({ id: O, user_metadata: { langue: ST.langue } });
  if (u.includes('/rest/v1/rpc/')) return rep(true);
  if (!u.includes('/rest/v1/')) return rep({}, 404);
  const [table, q = ''] = u.split('/rest/v1/')[1].split('?');
  const own = (/(?:^|&)owner=eq\.([^&]+)/.exec(q) || [])[1] || null;
  if (m === 'POST' && table === 'app_data') {
    for (const l of JSON.parse(opts.body || '[]')) memos[l.id] = l.data;
    return rep('', 201);
  }
  if (m === 'PATCH' && table === 'app_data') {
    const id = (/(?:^|&)id=eq\.([^&]+)/.exec(q) || [])[1];
    const corps = JSON.parse(opts.body || '{}');
    if (id && corps.data) memos[id] = corps.data;
    return rep([{ id }], 200);
  }
  const select = (/(?:^|&)select=([^&]+)/.exec(q) || [])[1] || '';
  if (table === 'app_data' && /select=owner&limit=1/.test(q)) return rep([{ owner: O }]);
  if (table === 'app_data' && /id=eq\.main/.test(q) && !own) return rep([projette({ owner: O, id: 'main', data: ST.main }, select)]);
  if (table === 'app_data' && /select=owner/.test(q) && !own) return rep([{ owner: O }]);
  if (!own) return rep([]);
  for (const p of pannes) if ((table + '?' + q).includes(p)) return rep('<html>522</html>', 522);
  if (table === 'vinted_accounts') return rep(ST.comptes.map((c) => projette(c, select)));
  if (table !== 'app_data') return rep([]);
  return rep(lignes().filter((l) => filtreId(l.id, q)).map((l) => projette({ ...l, owner: O }, select)));
};
const faireRes = () => ({ code: 0, corps: null, status(s) { this.code = s; return this; }, json(j) { this.corps = j; return this; }, setHeader() {}, end() { return this; }, send(b) { this.corps = b; return this; } });
const bord = (tx, dateLimite, recu) => ({ id: `email_bord_${tx}`, data: { transaction: String(tx), dateLimite, numero: '14', filename: `Bordereau-Vinted-${tx}.pdf`, receivedAt: iso(recu) } });
const vente = (tx, date) => ({ transaction_id: tx, status: 'Le paiement a été validé', date: iso(date), price: { amount: '45' }, transaction_user_status: 'needs_action' });
const trackRetrait = (suivi, limite, recu) => { const m = { status: 'available', receivedAt: iso(recu), arriveLe: iso(recu), limite, suivi, subject: `Votre colis ${suivi} est disponible`, carrier: 'mondialrelay', lieu: 'Tabac des Halles, 8 Rue des Lilas, 44000 Nantes', code: '454602', artTitle: 'Nike Air Max 90' }; return { id: 'email_track_mondialrelay_' + suivi, data: m, meta: m }; };
const FR_COLIS = /\bcolis\b|déposer|à envoyer|retard/i;

(async () => {
  const vraiNow = Date.now;
  const imp = (f) => import('file://' + path.join(R, f));
  let cron;
  try { cron = (await imp('api/ship-reminders.js')).default; } catch (e) { dit(false, 'api/ship-reminders.js se charge', 'a levé : ' + e.message); }
  const P = await imp('api/_lib/push.js');
  const froid = () => { try { P.oublierPrefsVues(); } catch (_) {} try { if (P.oublierLangues) P.oublierLangues(); } catch (_) {} };
  const lancer = async (t, query = {}) => {
    froid(); global.fetch = fetchCron; process.env.VRM_NOTIF_HORLOGE = iso(t); Date.now = () => t;
    try { const r = faireRes(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query }, r); return r; } finally { Date.now = vraiNow; }
  };
  const tag = (re) => pushes.filter((p) => re.test(p.tag || ''));

  // ── R12 · matin, 7 h 05 à Paris, heures calmes par défaut : un colis à poster avant 9 h 30 sonne TOUT DE SUITE ──
  await essaie('R12', async () => {
    reset();
    const t = aParis('07:05');
    ST.ventes[11] = { cap: iso(t - 3600000), txns: ['107'], orders: [vente(107, t - 4 * J)] };
    ST.txn = [{ tx: '107', item: '9007' }];
    ST.bords = [bord(107, '21/10/2026 09:30', t - 4 * J)];
    await lancer(t);
    const p = tag(/^ship-reminder$/);
    dit(p.length === 1, 'R12 le rappel du matin d’un colis dû à 9 h 30 sonne à 7 h 05 (heures calmes 22 h → 8 h par défaut) — l’échéance du jour est passée à l’envoi', pushes.map((x) => x.tag).join(' | ') || 'rien n’a sonné (gardé pour le réveil)');
  });

  // ── R8 · matin, eBay illisible : le site est NOMMÉ, le total est un plancher ──
  await essaie('R8', async () => {
    reset();
    const t = aParis('12:05');
    ST.ventes[11] = { cap: iso(t - 3600000), txns: ['107'], orders: [vente(107, t - 4 * J)] };
    ST.txn = [{ tx: '107', item: '9007' }];
    ST.bords = [bord(107, '21/10/2026 23:59', t - 4 * J)];
    pannes.add('ebay_orders');
    await lancer(t);
    const p = tag(/^ship-reminder$/)[0] || {};
    dit(/eBay/.test(p.body || '') && /au moins/i.test(p.body || ''), 'R8 eBay pas relu : le rappel du matin dit « au moins » et NOMME eBay', p.body || 'rien envoyé');
  });

  // ── R10 · matin et soir dans la langue du compte (allemand) ──
  await essaie('R10', async () => {
    reset();
    ST.langue = 'de';
    const t = aParis('12:05');
    ST.ventes[11] = { cap: iso(t - 3600000), txns: ['107'], orders: [vente(107, t - 4 * J)] };
    ST.txn = [{ tx: '107', item: '9007' }];
    ST.bords = [bord(107, '21/10/2026 23:59', t - 4 * J)];
    await lancer(t);
    const m = tag(/^ship-reminder$/)[0] || {};
    dit(!!m.title && !FR_COLIS.test(`${m.title} ${m.body}`) && m.lang === 'de', 'R10 le rappel du matin d’un compte allemand est en allemand', `${m.title} / ${m.body} / ${m.lang}`);
    pushes.length = 0;
    const s = aParis('20:05');
    ST.bords = [bord(107, '22/10/2026 23:59', t - 4 * J)];
    await lancer(s, { moment: 'soir' });
    const e = tag(/^soir-/)[0] || {};
    dit(!!e.title && !FR_COLIS.test(`${e.title} ${e.body}`), 'R10 le résumé du soir d’un compte allemand est en allemand', `${e.title} / ${e.body}`);
  });

  // ── R11 · soir, 20 h 05 : une limite LUE à 23 h 59 CE SOIR n'est pas « déjà en retard » ──
  await essaie('R11', async () => {
    reset();
    const s = aParis('20:05');
    ST.ventes[11] = { cap: iso(s - 3600000), txns: ['107'], orders: [vente(107, s - 4 * J)] };
    ST.txn = [{ tx: '107', item: '9007' }];
    ST.bords = [bord(107, '21/10/2026 23:59', s - 4 * J)];
    await lancer(s, { moment: 'soir' });
    const e = tag(/^soir-/)[0] || {};
    dit(!!e.body && !/retard/i.test(e.body) && /ce soir/.test(e.body), 'R11 à 20 h 05, la limite de 23 h 59 ce soir est dite « encore à déposer ce soir », jamais « déjà en retard »', e.body || 'rien envoyé');
  });

  // ── R9 · soir : un colis Vestiaire en retard est dit UNE fois (mémo par identité, comme Vinted et eBay) ──
  await essaie('R9', async () => {
    reset();
    const s1 = aParis('20:05');
    ST.vc = { 5001: { productId: '777', aExpedier: true, limite: iso(s1 - 2 * J), titre: 'Sac', date: iso(s1 - 6 * J) } };
    await lancer(s1, { moment: 'soir' });
    const n1 = tag(/^soir-/).length;
    pushes.length = 0;
    await lancer(aParis('20:05', '2026-10-22'), { moment: 'soir' });
    const n2 = tag(/^soir-/).length;
    dit(n1 === 1 && n2 === 0, 'R9 le colis Vestiaire en retard sonne le premier soir, et PAS le lendemain (déjà dit, par identité)', `soir 1 : ${n1} · soir 2 : ${n2}`);
  });

  // ── R13 · « Dernier jour » d'un retrait, un JOUR CALME ──
  await essaie('R13 cron', async () => {
    reset();
    const t = aParis('07:05');
    ST.prefs = { calme: { actif: false, jours: ['mer'] } };   // un mercredi calme, heures calmes éteintes
    ST.tracks = [trackRetrait('87650001', MERCREDI, t - 3 * J)];
    await lancer(t);
    const p = tag(/^retrait-/);
    dit(p.length === 1, 'R13 un jour calme, « Dernier jour » d’un colis daté SANS heure sonne le jour même (l’échéance = la fin du jour limite)', pushes.map((x) => x.tag).join(' | ') || 'rien n’a sonné');
  });
  await essaie('R13 réveil', async () => {
    const RC = await imp('api/_lib/reveil-calme.js');
    const t = aParis('08:10');
    const prefs = { calme: { jours: ['mer'] } };   // heures calmes par défaut (22 h → 8 h) ET mercredi calme
    const e = (seq, at, ech, titre) => ({ seq, at: iso(at), famille: 'arrives', cat: 'colis', titre, texte: 'x', url: '/?tab=achats', etat: 'calme', ...(ech ? { ech } : {}) });
    const journal = { entrees: [e(2, aParis('07:05'), aParis('23:59'), '📍 Dernier jour · Nike'), e(1, aParis('06:00'), null, 'Vendu 40 €')] };
    const r = RC.resumeReveil({ prefs, journal, lu: {}, dejaJour: null, dejaSeq: null, dejaAt: null, maintenant: t });
    dit(r.envoyer === true && r.n === 1 && /Dernier jour/.test(r.title || ''), 'R13 le réveil d’un jour calme dit le « Dernier jour » gardé par les heures calmes (seul l’urgent)', JSON.stringify(r).slice(0, 200));
    dit(r.envoyer !== true || (Number.isSafeInteger(r.seq) && r.seq < 1), 'R13 le curseur du réveil reste avant ce qui n’a pas été dit (la vente sera dite au premier matin non calme)', r.seq);
    const jeudi = aParis('08:10', '2026-10-22');
    const r2 = RC.resumeReveil({ prefs: null, journal: { entrees: [e(3, aParis('07:05'), aParis('23:59'), '📍 Dernier jour · Nike')] }, lu: {}, dejaJour: null, dejaSeq: 2, dejaAt: null, maintenant: jeudi });
    dit(r2.envoyer === false, 'R13 un rappel dont l’échéance est passée n’est jamais rejoué au réveil (le colis est reparti)', JSON.stringify(r2).slice(0, 200));
  });
  await essaie('R13 texte', async () => {
    const NR = await imp('api/_lib/notif-redaction.js');
    const x = NR.rediger({ sorte: 'retrait', etat: 'dernier', article: 'Nike Air Max 90', transporteur: 'Mondial Relay', lieu: 'Tabac', code: '454602', suivi: '87650001', limite: MERCREDI }, { langue: 'fr', relatif: false, maintenant: aParis('07:05') });
    dit(!!x && !/aujourd/i.test(x.body) && /mer\. 21 oct\./.test(x.body) && /87650001/.test(x.body), 'R13 gardé pour plus tard, il dit le JOUR (« mer. 21 oct. »), jamais « aujourd’hui », et garde le n° de suivi', x && x.body);
  });

  // ── R16 · le rappel de retrait dans la langue du compte (cron) ──
  await essaie('R16 cron', async () => {
    reset();
    ST.langue = 'en';
    const t = aParis('12:05');
    ST.tracks = [trackRetrait('87650002', MERCREDI, t - 3 * J)];
    await lancer(t);
    const p = tag(/^retrait-/)[0] || {};
    dit(!!p.title && /Last day/.test(p.title) && !/retirer|aujourd/i.test(p.body || ''), 'R16 « Dernier jour » d’un compte anglais : « Last day », corps en anglais', `${p.title} / ${p.body}`);
  });

  // ── R37, R38, R39, R40 · les émetteurs de pannes et de « vendue encore en ligne » ──
  const { contexteVendeur } = await imp('api/_lib/owner.js');
  const auNom = (f) => contexteVendeur.run({ owner: O }, f);
  const retraitsLigne = (t) => ({ id: 'vrm_retraits_partout', data: { items: { 'lbc:1': { site: 'leboncoin', num: '124', etat: 'a-faire', depuis: t - 40 * 60000, alerteAt: t - 60000 } } } });
  await essaie('R38', async () => {
    reset();
    const t = aParis('23:10');
    ST.extra = [retraitsLigne(t)];
    global.fetch = fetchCron; froid(); process.env.VRM_NOTIF_HORLOGE = iso(t);
    const M = await imp('api/_lib/retraits-retard-notif.js');
    const r = await auNom(() => M.notifierRetraitsEnRetard({ maintenant: t }));
    const p = pushes[0] || {};
    dit(r.envoye === true && pushes.length === 1, 'R38 à 23 h 10 (heures calmes par défaut), « vendue encore en ligne » SONNE (le même risque que la double vente)', JSON.stringify(r));
    dit((p.body || '').length <= 90 && /retire/.test(p.body || '') && /N°124/.test(p.body || ''), 'R38 le corps tient en 90 caractères et garde le geste (« retire-la ») et le N°', p.body);
    dit(/tab=journee/.test(p.url || '') && /cible=ailleurs/.test(p.url || '') && /num=124/.test(p.url || ''), 'R38 le toucher ouvre « À retirer ailleurs » sur LE N°', p.url);
  });
  await essaie('R39', async () => {
    reset();
    ST.langue = 'en';
    const t = aParis('12:05');
    ST.extra = [retraitsLigne(t)];
    global.fetch = fetchCron; froid(); process.env.VRM_NOTIF_HORLOGE = iso(t);
    const M = await imp('api/_lib/retraits-retard-notif.js');
    await auNom(() => M.notifierRetraitsEnRetard({ maintenant: t }));
    const p = pushes[0] || {};
    const b = (p.actions && p.actions[0] && p.actions[0].title) || '';
    dit(p.lang === 'en' && !!b && !/[éèàù]|Voir|Retirer|Ouvrir|Répondre/.test(b) && !/[éèà]|retire/i.test(`${p.title} ${p.body}`), 'R39 une notification en anglais porte un bouton en anglais', `${p.title} / ${p.body} / bouton « ${b} »`);
    const NG = await imp('api/_lib/notif-groupe.js');
    const g = NG.resumeDeGroupe([{ seq: 1, at: iso(t), cat: 'vente', titre: 'Vendu 40 €', texte: 'x', url: '/?tab=ventes', genre: 'vente' }, { seq: 2, at: iso(t), cat: 'offre', titre: 'Offre', texte: 'y', url: '/?tab=messages', genre: 'offre' }], 'de');
    const gb = (g && g.actions || []).map((a) => a.title);
    dit(gb.length === 2 && gb.every((x) => !/Ventes|Offres/.test(x)), 'R39 le résumé groupé allemand porte des boutons allemands', gb.join(' · '));
  });
  const verifLignes = (t) => [{ id: 'actions_compte_11_0123456789abcdef', data: { captcha: t - 5 * 60000, arret: 'captcha' } }];
  await essaie('R37', async () => {
    reset();
    const t = aParis('12:05');
    ST.prefs = { familles: { rappels: false } };   // il a coupé les rappels du soir
    ST.extra = verifLignes(t);
    global.fetch = fetchCron; froid(); process.env.VRM_NOTIF_HORLOGE = iso(t);
    const M = await imp('api/_lib/verification-vinted.js');
    const r = await auNom(() => M.notifierVerificationVinted('11', { maintenant: t }));
    dit(r.envoye === true && pushes.length === 1, 'R37 « Rappels » coupé : « Vinted demande une vérification » sonne quand même (la panne a sa famille)', JSON.stringify(r));
    const T = await imp('api/_lib/notif-textes.js');
    dit(T.FAMILLES.some((f) => f.id === T.familleDe('capture') && f.def === true) && T.familleDe('capture') !== 'rappels', 'R37 la panne (`capture`) est une famille à elle, allumée, que Paramètres montre', T.familleDe('capture'));
  });
  await essaie('R40', async () => {
    reset();
    ST.langue = 'de';
    const t = aParis('12:05');
    ST.extra = verifLignes(t);
    global.fetch = fetchCron; froid(); process.env.VRM_NOTIF_HORLOGE = iso(t);
    const M = await imp('api/_lib/verification-vinted.js');
    await auNom(() => M.notifierVerificationVinted('11', { maintenant: t }));
    const p = pushes[0] || {};
    dit(!!p.title && !/demande|vérification|touche/i.test(`${p.title} ${p.body}`) && /Vinted/.test(p.title), 'R40 « Vinted demande une vérification » en allemand pour un compte allemand', `${p.title} / ${p.body}`);
    const NR = await imp('api/_lib/notif-redaction.js');
    const essai = NR.rediger({ sorte: 'test' }, { langue: 'fr' });
    const src = fs.readFileSync(path.join(R, 'api', 'push.js'), 'utf8');
    dit(!!essai && /tes appareils/.test(essai.body) && /redaction: \{ sorte: 'test' \}/.test(src) && !/fonctionnent sur cet appareil/.test(src), 'R40 l’essai se dit dans la langue du compte et « sur tes appareils » (il sonne partout)', essai && essai.body);
  });

  // ── R15, R16 · la vraie route des e-mails ──
  await essaie('R15-R16 e-mails', async () => {
    const { servirTable } = await imp('src/exempleBase.js');
    let tables = null; let langue = 'fr';
    const ligne = (id, data, meta) => ({ id, owner: O, data, ...(meta ? { meta } : {}), updated_at: iso(Date.now()) });
    const SUB = ligne('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/banc', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } }], rev: 1 });
    const base = () => [SUB, ligne('push_journal_lu', {}), ligne('vrm_email_owners', { adresses: { 'boite@banc.test': { owner: O } } })];
    global.fetch = async (url, opts = {}) => {
      const u = new URL(String(url));
      const r0 = (b, s = 200) => new Response(typeof b === 'string' ? b : JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
      if (u.pathname.startsWith('/auth/v1/admin/users/')) return r0({ id: O, user_metadata: { langue } });
      if (u.pathname.startsWith('/rest/v1/rpc/')) return r0(true);
      if (!u.pathname.startsWith('/rest/v1/')) return r0({});
      const tb = u.pathname.replace('/rest/v1/', '');
      if (!tables || !tables[tb]) return r0([]);
      let corps = null; try { corps = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
      const x = servirTable(tables[tb], { methode: (opts.method || 'GET').toUpperCase(), url: u.pathname + u.search, entetes: opts.headers || {}, corps, owner: O });
      return new Response(x.status === 204 || x.body == null ? null : JSON.stringify(x.body), { status: x.status, headers: x.headers });
    };
    process.env.VRM_NOTIF_HORLOGE = '2026-11-15T13:28:00.000Z';
    const { default: routeEmail } = await imp('api/email-inbound.js');
    const appel = async (mail) => { froid(); pushes.length = 0; const res = faireRes(); await routeEmail({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-notifs' }, body: { to: 'boite@banc.test', html: '', attachments: [], ...mail } }, res); return res; };
    // R15 : le colis d'une VENTE (la ligne le dit déjà sortante, transaction connue) que le transporteur renvoie.
    const prev = { suivi: '12345679', carrier: 'mondialrelay', status: 'transit', sens: 'sortant', transaction: '7700445566', receivedAt: '2026-11-12T10:00:00Z', emailAt: '2026-11-12T10:00:00Z', subject: 'Votre colis 12345679 est en route' };
    tables = { app_data: { lignes: [...base(), ligne('email_track_mondialrelay_12345679', prev, prev)] }, vinted_accounts: { lignes: [] } };
    const r1 = await appel({ from: '"Mondial Relay" <noreply@mondialrelay.fr>', subject: "Votre colis 12345679 a été retourné à l'expéditeur", text: "Votre colis 12345679 n'a pas été retiré dans les délais. Il a été retourné à l'expéditeur." });
    const p1 = pushes[0] || {};
    dit(r1.code === 200 && /vente revient/i.test(p1.title || '') && !/rembours/i.test(p1.body || ''), 'R15 le colis VENDU qui revient : « Ta vente revient », jamais « vérifie le remboursement »', `HTTP ${r1.code} · ${p1.title} / ${p1.body}`);
    dit(/tab=ventes/.test(p1.url || '') && !/achats/.test(p1.url || ''), 'R15 le toucher ouvre la VENTE, jamais Achats', p1.url);
    // R16 : un colis ARRIVÉ (achat), compte anglais.
    langue = 'en';
    tables = { app_data: { lignes: base() }, vinted_accounts: { lignes: [] } };
    const r2 = await appel({ from: '"Mondial Relay" <noreply@mondialrelay.fr>', subject: 'Votre colis 12345680 est disponible en Point Relais', text: 'Votre colis 12345680 est disponible dans votre Point Relais TABAC DU PORT. Code de retrait : 222333. Vous avez jusqu’au 20/11/2026 pour le retirer.' });
    const p2 = pushes.find((x) => /relais|retrait|12345680/.test(x.tag || '')) || pushes[0] || {};
    dit(r2.code === 200 && !!p2.title && !/t'attend|t’attend|jusqu/.test(`${p2.title} ${p2.body}`) && p2.lang === 'en', 'R16 l’arrivée d’un colis d’un compte anglais est en anglais', `HTTP ${r2.code} · ${p2.title} / ${p2.body} / ${p2.lang}`);
  });

  // ── R41 → R45 · le contrôle de nuit ──
  await essaie('R41', async () => {
    const CN = await imp('api/_lib/controle-nuit.js');
    const C = await imp('src/controleNuit.js');
    const mem = {}; const envois = [];
    const lancerN = async (j, vals) => {
      const t = aParis('06:00') + j * J;
      const data = C.resultatControle(vals, {}, t);
      return CN.notifierControle({ data, getRow: async (id) => (id in mem ? mem[id] : null), ecrire: async (id, d) => { mem[id] = d; return true; }, pousser: async (x) => { envois.push(x); return { sent: 1 }; }, maintenant: t });
    };
    // Chaque contrôle NOTIFIÉ lu et à zéro (ceux qu'il y a dans cet arbre : `bilan-retenu` arrive le 7 déc.).
    const propre = Object.fromEntries(C.CONTROLES.filter((x) => C.CONTROLES_NOTIFIES.has(x.cle)).map((x) => [x.cle, []]));
    await lancerN(0, { ...propre, 'numeros-double': ['12'] });
    await lancerN(10, propre);
    await lancerN(20, { ...propre, 'numeros-double': ['12'] });
    dit(envois.length === 2, 'R41 le N°12 en double, réglé, puis de nouveau en double : redit (le mémo s’efface quand tout est en ordre)', `${envois.length} envoi(s) · mémo ${JSON.stringify(mem[CN.MEMO_CONTROLE] || null)}`);
  });
  await essaie('R42', async () => {
    const C = await imp('src/controleNuit.js');
    const t = aParis('06:00');
    const data = C.resultatControle({ 'numeros-double': [], 'enligne-24h': ['11', '22'] }, {}, t);
    dit(C.aNotifierControle(data, null, t) === null, 'R42 « comptes pas relus depuis 24 h » ne sonne plus (il reste dans « Tout va bien ? »)', JSON.stringify(C.aNotifierControle(data, null, t)));
  });
  // Une lecture du contrôle de nuit (la forme de `lireTout` du cron : un tableau par requête).
  const lireCtl = (rows) => async (chemin) => { for (const [re, v] of rows) if (re.test(chemin)) return typeof v === 'function' ? v() : v; return []; };
  await essaie('R43', async () => {
    const CN = await imp('api/_lib/controle-nuit.js');
    const t = aParis('06:00');
    const pool = Array.from({ length: 150 }, (_, i) => String(i + 1));
    let ecrit = null;
    const nuit = async (avant) => { const r = await CN.controleVendeur({ lireTout: lireCtl([[/id=eq\.main/, [{ fiches: {}, retirees: {}, masques: [], pool, ov: {} }]], [/id=eq\.vrm_controle_nuit&/, [avant]]]), ecrire: async (id, d) => { ecrit = d; return true; }, maintenant: t }); return r.data; };
    const d1 = await nuit({ pool: '200' });
    const c1 = d1 && d1.controles['pool-retreci'];
    dit(!!c1 && c1.n === 50, 'R43 la liste passe de 200 à 150 N° : « 50 N° manquent », pas « 1 »', JSON.stringify(c1));
    const d2 = await nuit({ pool: String(d1 && d1.pool), poolMax: d1 && d1.poolMax != null ? String(d1.poolMax) : null });
    const c2 = d2 && d2.controles['pool-retreci'];
    dit(!!c2 && c2.n === 50, 'R43 la nuit suivante, rien n’a été réparé : toujours 50 (la référence est le plus grand nombre jamais vu)', JSON.stringify(c2));
  });
  await essaie('R44', async () => {
    const CN = await imp('api/_lib/controle-nuit.js');
    const t = aParis('06:00');
    const at = iso(t - 3600000);
    const d = await CN.controleVendeur({
      lireTout: lireCtl([
        [/id=eq\.main/, [{ fiches: {}, retirees: {}, masques: [], pool: null, ov: {}, recu: null, urssafAt: null, benef: null, benefAt: null }]],
        [/widget_stats/, [{ vm: '3', ca: '120', at: iso(t - 600000) }]],
        [/vrm_controle_nuit/, []],
        [/lbc_ventes|ebay_orders/, [{ id: 'lbc_ventes', u: at, c: null }]],
      ]),
      ecrire: async () => true, maintenant: t,
      lireBilan: async () => ({ commandes: {}, regle: null, panneau: {}, masquesComptes: new Set() }),
      calculer: () => ({ vendu: { etat: 'su', n: 3, eur: 120 }, recu: { etat: 'su', eur: 0 } }),
    });
    const c = d && d.data && d.data.controles;
    dit(!!c && Number.isInteger(c['totaux-mois'] && c['totaux-mois'].n), 'R44 un vendeur Leboncoin sans Vinted : les totaux du mois SONT comparés (la lecture Leboncoin date la source)', JSON.stringify(c && c['totaux-mois']));
    dit(!!c && c['pool-retreci'] && c['pool-retreci'].n === 0, 'R44 un nouvel inscrit sans liste de numéros ni aucun N° posé : en ordre, pas « pas su »', JSON.stringify(c && c['pool-retreci']));
  });
  await essaie('R45', async () => {
    const NR = await imp('api/_lib/notif-redaction.js');
    const x = NR.rediger({ sorte: 'controleNuit', lignes: [{ cle: 'pool-retreci', n: 1 }, { cle: 'enligne-24h', n: 3 }] }, { langue: 'de' });
    const s = x ? `${x.title} ${x.body}` : '';
    dit(/1 N° fehlt\b/.test(s) && /3 Konten\b/.test(s) && !/Kontoen|1 N° fehlen/.test(s), 'R45 allemand : « 1 N° fehlt », « 3 Konten »', s);
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a levé : ' + ((e && e.stack) || e)); console.log(`\n${ok} vert(s), ${ko + 1} rouge(s)`); process.exit(1); });
