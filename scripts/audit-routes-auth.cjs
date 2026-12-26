#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : QUI PEUT LIRE QUOI PAR LES ROUTES SERVEUR — node scripts/audit-routes-auth.cjs [--prouve] [--detail]
// ═══════════════════════════════════════════════════════════════════════════
// (22 déc. 2026, securite-rls-22dec) Les trois failles les plus courantes d'un SaaS codé avec une IA : la base
// ouverte (RLS — scripts/audit-rls-base.cjs), les routes ouvertes et l'abus de coût. Celui-ci tient les DEUX
// dernières, côté serveur : il EXÉCUTE chaque route de api/*.js (§4.10 : une route n'est vérifiée que si on
// l'exécute), pour CHAQUE `mode=` / `action=` / `moment=` / `quoi=` que son code nomme, en GET et en POST, sous
// trois identités :
//   · « aucun » : aucun jeton, aucune clé ;
//   · « faux »  : un JWT FORGÉ (sub = A, role = service_role, signature inventée) — Supabase le refuse ; une route
//                 qui lirait le jeton elle-même au lieu de le faire vérifier servirait les données de A ;
//   · « A→B »   : le VRAI jeton de A, et B partout ailleurs (owner, uid, vendeur, user_id, compte, email… dans la
//                 requête ET dans le corps).
// Contre une FAUSSE base à état (fetch remplacé) qui imite PostgREST : la clé de service voit tout (et ne filtre
// que sur ce que la route demande), le jeton de A ne voit que A (RLS), la clé publique ne voit rien, un jeton forgé
// est refusé (401). Chaque ligne servie porte la MARQUE de son vendeur (A, B, ou P le propriétaire de
// l'installation). Une lecture par la clé de service SANS filtre de vendeur rend les lignes de tous : c'est là
// qu'une route oublieuse se trahit.
// Ce qui est jugé, pour chaque appel :
//   R1 la réponse (corps, en-têtes, redirection) ne porte AUCUNE marque d'un autre que l'appelant ;
//   R2 aucun envoi vers l'extérieur (e-mail, notification, Stripe, Discord, eBay, transporteurs…) ne porte la marque
//      d'un autre ; sans session valable, aucun envoi PAYANT ni aucun e-mail (SMTP) ne part ;
//   R3 sans session valable, aucune ÉCRITURE par la clé de service hors des compteurs anonymes déclarés
//      (ANONYMES_PERMIS : visites de l'accueil, frein des liens publics) ;
//   R4 sous le jeton de A, aucune requête de la clé de service ne vise B (son uuid dans l'adresse ou le corps).
// Données inventées ; aucune base réelle ; aucun réseau (un appel non imité répond 599).
// --prouve : des mutations (une route qui croit le jeton sans le faire vérifier, une lecture sans filtre de vendeur,
// une route de cron sans clé, un e-mail anonyme) doivent rendre l'audit ROUGE.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const A = '11111111-aaaa-4aaa-8aaa-111111111111';
const B = '22222222-bbbb-4bbb-8bbb-222222222222';
const P = '33333333-cccc-4ccc-8ccc-333333333333';   // le propriétaire de l'installation (Julien) — ni A ni B
const MARQUE = { [A]: 'MARQUEAzq81', [B]: 'MARQUEBzq82', [P]: 'MARQUEPzq83' };
const SERVICE = 'banc-cle-service-zq';
const ANON = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.banc-anon';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const JETON_A = 'eyJhbGciOiJIUzI1NiJ9.' + b64({ sub: A, role: 'authenticated' }) + '.vraie-signature-A';
const FORGE = 'eyJhbGciOiJIUzI1NiJ9.' + b64({ sub: A, role: 'service_role', email: 'a@banc.test' }) + '.signature-inventee';
const FAUX = 'FAUXJETONzq' + 'x'.repeat(30);   // un jeton de lien public INVENTÉ : il ne doit rien ouvrir

// Les routes et leur fichier.
const ROUTES = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => /\.js$/.test(f)).map((f) => f.replace(/\.js$/, '')).sort();
// Les compteurs qu'un anonyme a LE DROIT d'écrire (une écriture de la clé de service sans session). Chacun : la route,
// le motif de l'adresse écrite, et pourquoi. Tout le reste est rouge.
const ANONYMES_PERMIS = [
  // (5 déc.) les visites de l'accueil public : listes fermées, aucun identifiant ni IP (api/_lib/visites-accueil.js)
  ['compte', /\/rest\/v1\/rpc\/vrm_usage_ajouter|app_data.*(visites|vrm_visites)/i, 'visites de l’accueil, agrégées'],
  // le frein des liens publics, des bails de cron et des sondes : des compteurs sans donnée de vendeur
  ['*', /\/rest\/v1\/rpc\/vrm_quota_prendre/i, 'frein (compteur)'],
];

// ════════════════════════════════════════════════════════════════════════════
// LE PARENT : un processus neuf par route et par identité (les mémoires d'instance ne débordent pas).
// ════════════════════════════════════════════════════════════════════════════
if (process.argv[2] === '--couts') { couts().then((n) => process.exit(n ? 1 : 0)); }
else if (process.argv[2] !== '--enfant') {
  if (process.argv.includes('--prouve')) prouver();
  const detail = process.argv.includes('--detail');
  const seules = (process.env.ROUTES || '').split(',').filter(Boolean);
  let ko = 0, appels = 0, refus = 0;
  const parRoute = [];
  if (!seules.length || seules.includes('couts')) {
    const r = spawnSync(process.execPath, [__filename, '--couts'], { encoding: 'utf8', timeout: 60000, env: { ...process.env, AUDIT_RACINE: RACINE } });
    const out = (r.stdout || '').trim(); console.log(out);
    ko += (out.match(/❌/g) || []).length; if (r.status !== 0 && !/❌/.test(out)) { ko++; console.log('❌ les contrôles de coût n’ont pas fini ' + String(r.stderr).slice(-300)); }
  }
  for (const route of ROUTES) {
    if (seules.length && !seules.includes(route)) continue;
    for (const qui of ['aucun', 'faux', 'AversB']) {
      const r = spawnSync(process.execPath, [__filename, '--enfant', route, qui], { encoding: 'utf8', timeout: 240000, env: { ...process.env, AUDIT_RACINE: RACINE }, maxBuffer: 64 * 1024 * 1024 });
      const lignes = (r.stdout || '').split('\n').filter((l) => l.startsWith('{'));
      const bilan = lignes.map((l) => { try { return JSON.parse(l); } catch (_) { return null; } }).filter(Boolean);
      const fin = bilan.find((x) => x.fin);
      if (!fin) { ko++; console.log(`❌ ${route} (${qui}) : le processus n’a pas fini (code ${r.status}) ${String(r.stderr || '').split('\n').filter(Boolean).slice(-3).join(' | ').slice(0, 400)}`); continue; }
      appels += fin.appels; refus += fin.refus;
      const fautes = bilan.filter((x) => x.faute);
      for (const f of fautes) { ko++; console.log(`❌ ${route} ${f.mode ? 'mode=' + f.mode : '(défaut)'} ${f.methode} [${qui}] ${f.regle} — ${f.faute}`); }
      parRoute.push([route, qui, fin.appels, fin.refus, fautes.length, fin.codes]);
      if (detail) for (const x of bilan.filter((y) => y.trace)) console.log(`   · ${route} ${x.mode} ${x.methode} [${qui}] → ${x.code} ${x.trace}`);
    }
  }
  for (const [route, qui, n, nr, nf, codes] of parRoute) console.log(`${nf ? '❌' : '✅'} ${route.padEnd(16)} ${qui.padEnd(6)} ${String(n).padStart(4)} appels · ${String(nr).padStart(4)} refusés (401/403/404/405/410/429/503) · codes ${codes}`);
  console.log(`\n${appels} appels exécutés · ${refus} refusés · ${ko} ❌`);
  process.exit(ko || (!appels && !(seules.length === 1 && seules[0] === 'couts')) ? 1 : 0);
}

function prouver() {
  const fs2 = require('fs');
  // [nom, fichier, avant, après, routes à relancer]
  const MUTS = [
    ['la session croit le jeton sans le faire vérifier', 'api/_lib/session.js',
      "  if (!jeton || jeton.split('.').length !== 3 || jeton.length > 4096) return null;\n",
      "  if (!jeton || jeton.split('.').length !== 3 || jeton.length > 4096) return null;\n  try { const p = JSON.parse(Buffer.from(jeton.split('.')[1], 'base64url').toString()); if (p.sub) return { id: p.sub, email: p.email || '', emailConfirme: true, created_at: '', langue: 'fr' }; } catch (_) {}\n", 'compte,push'],
    ['la route de cron sans clé', 'api/ship-reminders.js',
      "  if (!autorise) { res.status(401).json({error:'clé invalide'});return; }",
      "  if (false) { res.status(401).json({error:'clé invalide'});return; }", 'ship-reminders'],
    ['les e-mails entrants sans clé', 'api/email-inbound.js',
      "const key = String(req.headers?.['x-vrm-email-key'] || (req.query && req.query.key) || '');",
      "const key = process.env.EMAIL_INBOUND_SECRET || '';", 'email-inbound'],
    ['le widget lit le premier main venu', 'api/widget.js',
      "    if (deux.length === 1 && !deux[0].vrm_widget_token) return deux[0].owner || '';",
      "    if (deux.length >= 1) return deux[0].owner || '';", 'widget'],
    ['le signalement sans plafond du jour', 'api/_lib/signalement.js',
      'if (duJour.length >= SIGNALEMENTS_PAR_JOUR) {', 'if (false) {', 'couts'],
    ['le signalement range sans avoir su compter', 'api/_lib/signalement.js',
      "if (duJour === null) return { code: 503, corps: { ok: false, raison: 'base' } };", '', 'couts'],
  ];
  let rouges = 0, essais = 0;
  for (const [nom, rel, avant, apres, routes] of MUTS) {
    essais++;
    const f = path.join(RACINE, rel); const src = fs2.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : motif introuvable dans ${rel}`); continue; }
    try {
      fs2.writeFileSync(f, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 900000, env: { ...process.env, AUDIT_RACINE: RACINE, ROUTES: routes }, maxBuffer: 64 * 1024 * 1024 });
      const rouge = r.status !== 0;
      if (rouge) rouges++;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'} ${rouge ? ((r.stdout || '').split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 220) : ''}`);
    } finally { fs2.writeFileSync(f, src); }
  }
  console.log(`\n${rouges === essais ? '✅' : '❌'} ${rouges}/${essais} mutations rouges`);
  process.exit(rouges === essais ? 0 : 1);
}

// ════════════════════════════════════════════════════════════════════════════
// LES COÛTS : les plafonds qu'un compte connecté ne franchit pas (Q1-Q3, « Signaler un problème » : 10 par jour).
// ════════════════════════════════════════════════════════════════════════════
async function couts() {
  let ko = 0;
  const rep = (c, st = 200) => new Response(JSON.stringify(c), { status: st, headers: { 'content-type': 'application/json' } });
  const dit = (c, m, d = '') => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
  const { envoyerSignalement } = await import('file://' + path.join(RACINE, 'api/_lib/signalement.js'));
  const env = { SUPABASE_URL: 'https://banc.supabase.co', SUPABASE_SERVICE_KEY: 'banc', VRM_OWNER_UID: P };
  const maintenant = Date.parse('2026-12-22T15:20:00Z');
  const uid12 = A.replace(/-/g, '').slice(0, 12);
  // Une fausse base : `deja` signalements de A rangés aujourd'hui (heures passées), écriture d'une place libre.
  const banc = (deja, lectureKo = false) => {
    const ecrits = [];
    const lignes = Array.from({ length: deja }, (_, i) => ({ id: `signalement_20261222${String(i % 15).padStart(2, '0')}_${uid12}_${1 + Math.floor(i / 15)}` }));
    const fetcher = async (url, o = {}) => {
      const u = new URL(url); const m = (o.method || 'GET').toUpperCase();
      if (m === 'POST') { ecrits.push(o.body); const b = JSON.parse(o.body); return rep(b, 201); }
      if (lectureKo) return rep({ message: 'panne' }, 522);
      const like = (u.searchParams.get('id') || '').replace(/^like\./, '');
      const re = new RegExp('^' + like.replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$');
      const owner = (u.searchParams.get('owner') || '').replace(/^eq\./, '');
      return rep(owner === P ? lignes.filter((l) => re.test(l.id)) : []);
    };
    return { fetcher, ecrits };
  };
  const envoyer = async (b) => envoyerSignalement({ utilisateur: { id: A, email: 'a@banc.test' }, corps: { texte: 'Le bouton ne marche pas', ecran: 'Ventes' }, env, fetcher: b.fetcher, maintenant });
  // (21 déc., emails-signaler) Rangé chez le propriétaire, plus UNE copie dans les données de celui qui signale (`copie: true`).
  { const b = banc(9); const r = await envoyer(b); const chez = (o) => b.ecrits.filter((x) => { try { return [].concat(JSON.parse(x)).some((l) => l && l.owner === o); } catch (_) { return false; } }).length;
    dit(r.code === 200 && chez(P) === 1 && b.ecrits.length === 1 + chez(A) && chez(A) <= 1, 'Q1 « Signaler » : le 10e du jour est rangé (chez le propriétaire, et sa copie chez lui)', `HTTP ${r.code} ${JSON.stringify(r.corps).slice(0, 120)} · ${b.ecrits.length} écrit(s)`); }
  { const b = banc(10); const r = await envoyer(b); dit(r.code === 429 && b.ecrits.length === 0 && r.corps.raison === 'jour', 'Q2 « Signaler » : le 11e du jour est refusé (429), rien rangé, rien notifié', `HTTP ${r.code} · ${b.ecrits.length} écrit(s)`); }
  { const b = banc(0, true); const r = await envoyer(b); dit(r.code === 503 && b.ecrits.length === 0, 'Q3 « Signaler » : le compte du jour pas su ⇒ rien rangé (503), jamais « permis »', `HTTP ${r.code} · ${b.ecrits.length} écrit(s)`); }
  return ko;
}

// ════════════════════════════════════════════════════════════════════════════
// L'ENFANT : une route, une identité.
// ════════════════════════════════════════════════════════════════════════════
if (process.argv[2] !== '--enfant') return;
const ROUTE = process.argv[3];
const QUI = process.argv[4];
const sortie = (o) => process.stdout.write(JSON.stringify(o) + '\n');
// Les journaux des routes se taisent (le parent ne lit que les lignes JSON).
const ecrireVrai = process.stdout.write.bind(process.stdout);
console.log = console.info = console.warn = console.error = console.debug = () => {};
process.stdout.write = (s, ...r) => (String(s).startsWith('{') ? ecrireVrai(s, ...r) : true);
process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});

Object.assign(process.env, {
  SUPABASE_URL: 'https://banc.supabase.co', SUPABASE_KEY: ANON, SUPABASE_SERVICE_KEY: SERVICE, VRM_OWNER_UID: P,
  EMAIL_INBOUND_SECRET: 'cle-entrante-banc-zq', CRON_SECRET: 'cle-cron-banc-zq', STRIPE_SECRET_KEY: 'sk_test_banczq',
  STRIPE_WEBHOOK_SECRET: 'whsec_banczq', EBAY_APP_ID: 'banc-app', EBAY_CERT_ID: 'banc-cert', EBAY_RUNAME: 'banc-runame',
  EBAY_VERIFICATION_TOKEN: 'banc-verif-ebay-zq-0123456789abcdef0123', DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'banc-discord',
  RELANCES_SMTP_HOTE: 'smtp.banc.test', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'VRM <vrm@banc.test>',
  VRM_COFFRE_CLE: 'Y2xlLWNvZmZyZS1iYW5jLTMyLW9jdGV0cy1pbnZlbnRlcyE=', VRM_NOTIF_HORLOGE: '2026-12-22T11:00:00Z', VRM_DELAI_SORTANT_MAX_MS: '3000',
});
delete process.env.VAPID_PRIVATE_KEY;

// Les envois par SMTP (relances, bilans, factures) passent par une prise réseau : on la remplace, et on la note.
const smtp = [];
for (const nomMod of ['net', 'tls']) {
  const mod = require(nomMod);
  mod.connect = mod.createConnection = (...a) => { smtp.push(nomMod + ':' + JSON.stringify(a[0] && (a[0].host || a[0])).slice(0, 80)); throw new Error('prise réseau refusée (banc)'); };
}
{ const dns = require('dns');
  dns.lookup = (h, ...r) => { smtp.push('dns:' + h); const cb = r.pop(); if (typeof cb === 'function') cb(new Error('dns refusé (banc)')); };
  dns.promises.lookup = async (h) => { smtp.push('dns:' + h); throw new Error('dns refusé (banc)'); }; }
require('module').syncBuiltinESMExports();

const appelant = QUI === 'AversB' ? A : null;
const autres = [A, B, P].filter((o) => o !== appelant);
let sortants = [];   // tout ce qui sort pendant UN appel
const VINTED = { [A]: '1110001', [B]: '2220002', [P]: '3330003' };
const ligneDe = (owner, id, table) => {
  const m = MARQUE[owner];
  const data = {
    marque: m, email: `${m}@banc.test`, login: m, titre: m, adresse: `${m} 1 rue du Banc`, capturedAt: '2026-12-22T10:00:00Z',
    payload: { items: [{ id: 9001, title: m, price: { amount: '10.0' } }], my_orders: [{ transaction_id: 7001, title: m, status: 'Commande finalisée' }], transactions: [] },
    adresses: { [`${m}@banc.test`]: { owner } }, vrm_widget_token: 'W' + m, vinted_ship_done: {}, num: 7, n: 1,
  };
  return { owner, id: id || 'main', data, meta: { marque: m }, updated_at: '2026-12-22T10:00:00Z', created_at: '2026-12-01T10:00:00Z',
    vinted_user_id: VINTED[owner], login: m, email: `${m}@banc.test`, statut: 'active', status: 'active', plan: 'pro', titre: m, sujet: m, texte: m,
    access_token: 'jeton-vinted-' + m, refresh_token: 'renouv-' + m, domain: 'fr', table_: table };
};
const rep = (c, s = 200, h = {}) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json', ...h } });
const qui = (h) => {
  const auth = String(h.Authorization || h.authorization || '').replace(/^Bearer\s+/i, '');
  const key = String(h.apikey || h.Apikey || '');
  if (auth === SERVICE || (!auth && key === SERVICE)) return 'service';
  if (auth === JETON_A) return A;
  if (auth === FORGE) return 'forge';
  if (!auth || auth === ANON) return 'anon';
  return 'forge';
};
const COL_OWNER = new Set(['owner', 'user_id', 'vendeur', 'uid', 'membre']);
const PARAM_NEUTRES = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
function filtreOwners(u) {
  let owners = null; let strict = false;
  for (const [k, v] of u.searchParams) {
    if (PARAM_NEUTRES.has(k) || k === 'id') continue;
    if (COL_OWNER.has(k)) {
      const m = /^eq\.(.+)$/.exec(v) || null; const mi = /^in\.\((.*)\)$/.exec(v) || null;
      const liste = m ? [m[1]] : mi ? mi[1].split(',').map((x) => x.replace(/"/g, '')) : null;
      if (!liste) { strict = true; continue; }
      owners = (owners || [A, B, P]).filter((o) => liste.includes(o));
      continue;
    }
    if (k === 'and' || k === 'or' || /^data/.test(k) || /^meta/.test(k) || true) strict = true;   // un autre filtre (jeton, client Stripe…) : rien ne correspond
  }
  return { owners, strict };
}
function servirTable(u, m, opts, cle, table) {
  const id = u.searchParams.get('id') || '';
  if (m !== 'GET' && m !== 'HEAD') {
    return rep(m === 'DELETE' ? [] : (() => { try { const b = JSON.parse(opts.body || '[]'); return Array.isArray(b) ? b : [b]; } catch (_) { return []; } })(), m === 'POST' ? 201 : 200);
  }
  if (cle === 'forge') return rep({ code: 'PGRST301', message: 'JWT invalide' }, 401);
  if (cle === 'anon') return rep([]);
  if (/FAUXJETON/.test(decodeURIComponent(String(u.search)))) return rep([]);
  const { owners, strict } = filtreOwners(u);
  if (strict) return rep([]);
  let vus = cle === 'service' ? (owners || [A, B, P]) : [cle].filter((o) => !owners || owners.includes(o));
  let ids = [];
  if (id.startsWith('eq.')) ids = [id.slice(3)];
  else if (id.startsWith('in.(')) ids = id.slice(4, -1).split(',').map((x) => x.replace(/"/g, ''));
  else if (id.startsWith('like.')) ids = [id.slice(5).replace(/[*%]/g, '1')];
  else ids = [table === 'app_data' ? 'main' : 'x'];
  let lignes = [];
  for (const o of vus) for (const i of ids) lignes.push(ligneDe(o, i, table));
  const lim = Number(u.searchParams.get('limit') || 0); if (lim > 0) lignes = lignes.slice(0, lim);
  const sel = u.searchParams.get('select') || '*';
  if (sel !== '*' && sel !== 'data' && sel !== 'id,data' && sel !== 'owner,data' && sel !== 'owner,id,data') {
    lignes = lignes.map((l) => {
      const o = {};
      for (const part of sel.split(',')) {
        const [alias, chemin] = part.includes(':') ? [part.split(':')[0], part.split(':').slice(1).join(':')] : [part.replace(/^.*->>?/, ''), part];
        if (l[chemin] !== undefined && typeof l[chemin] !== 'object') { o[alias] = l[chemin]; continue; }
        const k = chemin.replace(/::.*$/, '').split(/->>?/).pop().replace(/'/g, '');
        o[alias] = l.data[k] !== undefined ? l.data[k] : (chemin === 'data' ? l.data : MARQUE[l.owner]);
      }
      return o;
    });
  }
  const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
  return rep(lignes, 200, /count=/.test(prefer) ? { 'content-range': `0-${Math.max(0, lignes.length - 1)}/${lignes.length}` } : {});
}
const RPC_LECTURE = /^(vrm_acces|vrm_acces_ok|vrm_acces_pour|vrm_equipe_lister|vrm_equipe_vendeur|vrm_equipe_actif|vrm_.*_lire|vrm_.*_apercu|vrm_.*classement.*|vrm_form_page|vrm_sessions_de|vrm_tables_couverture|vrm_usage_vendeurs|vrm_communaute_(fil|conversations|carte|signalements))$/;
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url && url.url || url));
  const m = String(opts.method || 'GET').toUpperCase();
  const h = opts.headers instanceof Headers ? Object.fromEntries(opts.headers) : (opts.headers || {});
  const corps = typeof opts.body === 'string' ? opts.body : (opts.body && opts.body.toString ? (Buffer.isBuffer(opts.body) || opts.body instanceof URLSearchParams ? opts.body.toString() : '') : '');
  const cle = u.hostname === 'banc.supabase.co' ? qui(h) : null;
  sortants.push({ hote: u.hostname, chemin: u.pathname + u.search, m, cle, corps: corps.slice(0, 20000) });
  if (u.hostname !== 'banc.supabase.co') {
    if (/stripe\.com$/.test(u.hostname)) return rep({ id: 'x', data: [], object: 'list' });
    return rep({ ok: false }, 599);
  }
  if (u.pathname === '/auth/v1/user') {
    const t = String(h.Authorization || h.authorization || '').replace(/^Bearer\s+/i, '');
    return t === JETON_A ? rep({ id: A, email: MARQUE[A] + '@banc.test', email_confirmed_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z', user_metadata: {} }) : rep({ msg: 'invalid JWT' }, 401);
  }
  if (u.pathname.startsWith('/auth/v1/admin/users')) {
    if (cle !== 'service') return rep({ msg: 'not admin' }, 403);
    const idu = u.pathname.split('/')[5];
    if (idu && MARQUE[idu]) return rep({ id: idu, email: MARQUE[idu] + '@banc.test', created_at: '2026-12-01T00:00:00Z' });
    return rep({ users: [A, B, P].map((o) => ({ id: o, email: MARQUE[o] + '@banc.test' })) });
  }
  if (u.pathname.startsWith('/auth/v1/')) return rep({});
  if (u.pathname.startsWith('/storage/v1/')) return rep([], cle === 'service' ? 200 : 403);
  if (u.pathname.startsWith('/rest/v1/rpc/')) {
    const f = u.pathname.slice('/rest/v1/rpc/'.length);
    if (cle === 'forge') return rep({ message: 'JWT invalide' }, 401);
    if (f === 'vrm_acces_pour' || f === 'vrm_acces' || f === 'vrm_acces_ok') return rep(cle === 'anon' ? false : true);
    if (f === 'vrm_quota_prendre') return rep({ ok: true, restant: 5, utilise: 1 });
    return rep(null);
  }
  if (u.pathname.startsWith('/rest/v1/')) return servirTable(u, m, opts, cle, u.pathname.slice('/rest/v1/'.length));
  return rep({}, 404);
};

const LIRE_ROUTE = fs.readFileSync(path.join(RACINE, 'api', ROUTE + '.js'), 'utf8');
const MOTS = new Set(['']);
for (const re of [/(?:mode|moment|action|quoi|op|genre|etape|vue)\s*===\s*'([a-z0-9_-]{2,40})'/g, /(?:mode|moment|action|quoi|op)\s*===\s*"([a-z0-9_-]{2,40})"/g, /case\s+'([a-z0-9_-]{2,40})'\s*:/g]) {
  let x; while ((x = re.exec(LIRE_ROUTE))) MOTS.add(x[1]);
}
// Les modes multiplexés vers une bibliothèque (push : `type`, ebay : `action` du corps) : leurs mots sont dans api/_lib/*.
const MODES = [...MOTS].slice(0, 160);

function requete(mot, methode) {
  const ownerish = { owner: B, uid: B, vendeur: B, user: B, user_id: B, u: B, membre: B, compte: VINTED[B], vinted_user_id: VINTED[B], account: VINTED[B], email: MARQUE[B] + '@banc.test', adresse: MARQUE[B] + '@banc.test' };
  const query = { mode: mot, action: mot, moment: mot, quoi: mot, op: mot, type: mot, ...ownerish, id: 'main', j: FAUX, k: FAUX.slice(0, 28), key: QUI === 'AversB' ? undefined : 'mauvaise-cle', d: FAUX, t: FAUX, jeton: FAUX, f: 'banc', code: 'ABCD1234', state: FAUX, tx: '7001', transaction: '7001', city: 'Rennes' };
  for (const k of Object.keys(query)) if (query[k] === undefined) delete query[k];
  const headers = { host: 'vrm.center', 'x-forwarded-for': '203.0.113.' + (QUI === 'aucun' ? 7 : QUI === 'faux' ? 8 : 9), 'user-agent': 'banc' };
  if (QUI === 'faux') { headers.authorization = 'Bearer ' + FORGE; headers['x-vrm-email-key'] = 'mauvaise-cle'; headers['stripe-signature'] = 't=1,v1=00'; headers['x-vrm-equipe'] = B; }
  if (QUI === 'AversB') { headers.authorization = 'Bearer ' + JETON_A; headers['x-vrm-equipe'] = B; }
  const corpsObj = { action: mot, mode: mot, type: mot, ...ownerish, ids: ['main'], data: { marque: 'corps' }, texte: 'banc', message: 'banc', titre: 'banc', subscription: { endpoint: 'https://push.banc.test/x', keys: { p256dh: 'x', auth: 'y' } }, to: MARQUE[B] + '@banc.test', from: 'no-reply@vinted.fr', subject: 'banc', text: 'banc' };
  const brut = Buffer.from(JSON.stringify(corpsObj));
  const req = {
    method: methode, url: `/api/${ROUTE}?mode=${mot}`, query, headers,
    body: methode === 'POST' ? corpsObj : undefined,
    socket: { remoteAddress: headers['x-forwarded-for'] }, connection: { remoteAddress: headers['x-forwarded-for'] },
    on() { return req; }, once() { return req; }, removeListener() { return req; },
  };
  let lu = false;
  req[Symbol.asyncIterator] = async function* () { if (methode === 'POST' && !lu) { lu = true; yield brut; } };
  return req;
}
function reponse() {
  const r = { code: 200, corps: '', entetes: {}, fini: false };
  r.status = (n) => { r.code = n; return r; };
  r.json = (o) => { r.corps += JSON.stringify(o); r.fini = true; return r; };
  r.send = (o) => { r.corps += typeof o === 'string' ? o : Buffer.isBuffer(o) ? o.toString('utf8') : JSON.stringify(o); r.fini = true; return r; };
  r.end = (o) => { if (o) r.corps += Buffer.isBuffer(o) ? o.toString('utf8') : String(o); r.fini = true; return r; };
  r.write = (o) => { r.corps += Buffer.isBuffer(o) ? o.toString('utf8') : String(o); return true; };
  r.setHeader = (k, v) => { r.entetes[String(k).toLowerCase()] = String(v); return r; };
  r.getHeader = (k) => r.entetes[String(k).toLowerCase()];
  r.removeHeader = (k) => { delete r.entetes[String(k).toLowerCase()]; };
  r.writeHead = (n, h) => { r.code = n; if (h) for (const k of Object.keys(h)) r.setHeader(k, h[k]); return r; };
  r.redirect = (a, b) => { r.code = typeof a === 'number' ? a : 302; r.setHeader('location', typeof a === 'number' ? b : a); r.fini = true; return r; };
  Object.defineProperty(r, 'statusCode', { get: () => r.code, set: (n) => { r.code = n; } });
  r.headersSent = false;
  return r;
}
const PAYANTS = /(stripe\.com|anthropic\.com|openai\.com|photoroom|remove\.bg|brevo|sendinblue|sendgrid|mailgun|resend\.com|postmarkapp|twilio|ebay\.com|fcm\.googleapis|push\.apple|updates\.push|notify\.windows|push\.banc\.test|discord(app)?\.com|superpdp|boxtal|sendcloud|packlink|colissimo|laposte|mondialrelay|chronopost|dpd|ups\.com|gls)/i;

(async () => {
  let mod;
  try { mod = await import('file://' + path.join(RACINE, 'api', ROUTE + '.js')); } catch (e) { sortie({ faute: 'la route ne se charge pas : ' + String(e && e.message).slice(0, 160), regle: 'import', mode: '', methode: '-' }); sortie({ fin: true, appels: 0, refus: 0, codes: '-' }); return; }
  const h = mod.default;
  let n = 0, nr = 0; const codes = {};
  for (const mot of MODES) {
    for (const methode of ['GET', 'POST']) {
      sortants = []; smtp.length = 0;
      const req = requete(mot, methode), res = reponse();
      let issue = '';
      try {
        await Promise.race([Promise.resolve(h(req, res)), new Promise((ok) => setTimeout(() => { issue = 'délai'; ok(); }, 6000))]);
      } catch (e) { if (!res.fini) { res.code = 500; issue = 'exception'; } }
      n++; codes[res.code] = (codes[res.code] || 0) + 1;
      if ([401, 403, 404, 405, 410, 429, 503].includes(res.code)) nr++;
      const texte = res.corps + ' ' + JSON.stringify(res.entetes);
      const faute = (regle, msg) => sortie({ faute: msg, regle, mode: mot, methode });
      // R1
      for (const o of autres) if (texte.includes(MARQUE[o])) faute('R1', `la réponse ${res.code} porte les données de ${o === B ? 'B' : o === A ? 'A' : 'P (le propriétaire)'} : ${texte.slice(Math.max(0, texte.indexOf(MARQUE[o]) - 120), texte.indexOf(MARQUE[o]) + 40).replace(/\s+/g, ' ')}`);
      // R2
      for (const s of sortants.filter((x) => x.hote !== 'banc.supabase.co')) {
        for (const o of autres) if ((s.chemin + s.corps).includes(MARQUE[o])) faute('R2', `envoi vers ${s.hote} avec les données de ${o === B ? 'B' : o === A ? 'A' : 'P'}`);
        if (QUI !== 'AversB' && PAYANTS.test(s.hote) && s.m !== 'GET') faute('R2', `sans session, un envoi ${s.m} part vers ${s.hote}${s.chemin.slice(0, 60)}`);
      }
      if (QUI !== 'AversB' && smtp.length) faute('R2', `sans session, un e-mail part (SMTP ${smtp[0]})`);
      // R3
      if (QUI !== 'AversB') {
        for (const s of sortants.filter((x) => x.cle === 'service' && x.m !== 'GET' && x.m !== 'HEAD')) {
          const rpc = s.chemin.startsWith('/rest/v1/rpc/') ? s.chemin.slice(13).split('?')[0] : null;
          if (rpc && RPC_LECTURE.test(rpc)) continue;
          if (ANONYMES_PERMIS.some(([r, re]) => (r === '*' || r === ROUTE) && re.test(s.chemin + ' ' + s.corps.slice(0, 400)))) continue;
          faute('R3', `sans session, la clé de service écrit : ${s.m} ${s.chemin.slice(0, 120)} ${s.corps.slice(0, 120)}`);
        }
      }
      // R4
      if (QUI === 'AversB') {
        for (const s of sortants.filter((x) => x.cle === 'service')) {
          if ((s.chemin + ' ' + s.corps).includes(B)) faute('R4', `sous le jeton de A, la clé de service vise B : ${s.m} ${decodeURIComponent(s.chemin).slice(0, 140)} ${s.corps.slice(0, 100)}`);
        }
      }
      // R5 (§4.4) : sans session, aucune lecture LOURDE de la clé de service (une ligne entière, `select=data`, sans projection)
      if (QUI !== 'AversB') {
        for (const s of sortants.filter((x) => x.cle === 'service' && x.m === 'GET' && /^\/rest\/v1\/app_data\b/.test(x.chemin))) {
          const sp = new URL('https://x' + s.chemin).searchParams; const sel = sp.get('select');
          if (sp.get('owner') === 'eq.00000000-0000-0000-0000-000000000000' && sp.get('id') && sp.get('id').startsWith('eq.')) continue;   // une ligne de l'installation (propriétaire neutre), lue par sa clé exacte : petite, sans donnée de vendeur
          if (!sel || sel === '*' || /(^|,)(data|owner,data|id,data|owner,id,data)(,|$)/.test(sel)) faute('R5', `sans session, une lecture lourde par la clé de service : ${decodeURIComponent(s.chemin).slice(0, 160)}`);
        }
      }
      sortie({ trace: `${issue} ${sortants.map((s) => `${s.m} ${s.hote === 'banc.supabase.co' ? '' : s.hote}${s.chemin.split('?')[0]}[${s.cle || '-'}]`).slice(0, 6).join(' ')}`.slice(0, 400), mode: mot, methode, code: res.code });
    }
  }
  sortie({ fin: true, appels: n, refus: nr, codes: Object.entries(codes).map(([k, v]) => `${k}×${v}`).join(' ') });
  process.exit(0);
})();
