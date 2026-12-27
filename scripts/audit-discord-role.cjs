#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LE RÔLE « ABONNÉ » SUR DISCORD, EXÉCUTÉ (26 déc.)
//   node scripts/audit-discord-role.cjs              les contrôles
//   node scripts/audit-discord-role.cjs --mutation   chaque règle réaffaiblie dans une COPIE de api/ ⇒ ROUGE
// Exécute le VRAI api/_lib/discord-role.js, la VRAIE route webhook d'api/compte.js (monde simulé de _monde-paiement.cjs)
// et la VRAIE action `discord-compte`, avec un faux Discord et une fausse base (`global.fetch`). Aucun réseau.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : DEPOT;

const MUTATIONS = [
  ['essai-donne', 'api/_lib/discord-role.js', '!!abonnement && abonnementPaye(abonnement.statut, abonnement.fin_periode, maintenant)', "!!abonnement && ['active', 'trialing'].includes(abonnement.statut)"],
  ['pas-su-vaut-non', 'api/_lib/discord-role.js', 'if (!r.ok) return undefined;', 'if (!r.ok) return [];'],
  ['pas-su-vaut-non-passage', 'api/_lib/discord-role.js', "&select=owner,statut,fin_periode`);\n    if (!Array.isArray(abos)) { bilan.echecs++; continue; }", "&select=owner,statut,fin_periode`) || [];"],
  ['sans-reglage', 'api/_lib/discord-role.js', '=> /^[\\w.-]{40,120}$/.test(JETON()) &&', '=> true || '],
  ['absent-oublie', 'api/_lib/discord-role.js', "role: a.issue === 'ok' ? 'donne' : 'absent'", "role: 'donne'"],
  ['429-continue', 'api/_lib/discord-role.js', "arret: a.issue !== 'refus'", 'arret: false'],
  ['resilie-garde', 'api/_lib/discord-role.js', "if (!droit) return porte ? { quoi: 'retirer', did: porte } : rien;", 'if (!droit) return rien;'],
  ['donne-sans-noter', 'api/_lib/discord-role.js', "if (!(await ecrire(id, avant, f))) return { etat, issue: 'pas-su', arret: true };", ''],
  ['jeton-au-journal', 'api/_lib/discord-role.js', "console.warn('[discord-role] refus de Discord', r.status, code)", "console.warn('[discord-role] refus de Discord', r.status, JETON())"],
  ['lien-non-signe', 'api/_lib/discord-role.js', 'return idDiscordVerifie(owner, lien) || null;', "return lien.did || '';"],
  ['partage-ignore', 'api/_lib/discord-role.js', 'if (!p) { const a', 'if (true) { const a'],
  ['stripe-attend', 'api/compte.js', '  const rendu = repondre(res, 200, { recu: true });\n  await roleApresReponse(owner);\n  return rendu;', '  await roleApresReponse(owner);\n  return repondre(res, 200, { recu: true });'],
];

if (process.argv.includes('--mutation')) {
  let rouges = 0;
  for (const [nom, fichier, de, vers] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-role-'));
    try {
      fs.cpSync(path.join(DEPOT, 'api'), path.join(d, 'api'), { recursive: true });
      for (const x of ['src', 'public', 'scripts', 'node_modules', 'supabase', 'vinted-sync-extension']) if (fs.existsSync(path.join(DEPOT, x))) fs.symlinkSync(fs.realpathSync(path.join(DEPOT, x)), path.join(d, x));
      fs.copyFileSync(path.join(DEPOT, 'package.json'), path.join(d, 'package.json'));
      const p = path.join(d, fichier), t = fs.readFileSync(p, 'utf8');
      if (t.split(de).length !== 2) { console.log(`❌ ${nom} : ancre introuvable`); continue; }
      fs.writeFileSync(p, t.replace(de, () => vers));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8', timeout: 120000 });
      const l = String(r.stdout).split('\n').filter((x) => x.startsWith('❌'));
      const bon = r.status === 1 && l.length > 0 && !/CASSÉ/.test(r.stdout);
      if (bon) rouges++;
      console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » ⇒ ${bon ? 'ROUGE' : 'PAS ROUGE'} — ${(l[0] || String(r.stderr).slice(0, 200)).slice(0, 170)}`);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  console.log(`\n${rouges}/${MUTATIONS.length} mutations rouges`);
  process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

const { creerMonde, appeler, livrer, brancherEnv, uuid } = require(path.join(DEPOT, 'scripts', '_monde-paiement.cjs'));
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); };
const journal = [];
for (const k of ['log', 'warn', 'error', 'info']) { const vrai = console[k]; console[k] = (...a) => { journal.push(a.map(String).join(' ')); if (k === 'log') vrai(...a); }; }

const NEUTRE = '00000000-0000-0000-0000-000000000000';
const JETON = 'jeton-de-banc.' + 'x'.repeat(50), SERVEUR = '100000000000000001', ROLE = '100000000000000002';
const D1 = '200000000000000001', D2 = '200000000000000002';
const JOUR = 864e5, dans = (ms) => new Date(Date.now() + ms).toISOString();
const PAYE = { statut: 'active', fin_periode: dans(20 * JOUR) };
const regler = () => Object.assign(process.env, { DISCORD_BOT_TOKEN: JETON, DISCORD_SERVEUR_ID: SERVEUR, DISCORD_ROLE_ABONNE_ID: ROLE });

(async () => {
  Object.assign(process.env, { DISCORD_CLIENT_ID: '100000000000000009', DISCORD_CLIENT_SECRET: 'secret-de-banc-0123456789abcdef', SUPABASE_SERVICE_KEY: 'sb_secret_monde', SUPABASE_URL: 'https://base.test' });
  regler();
  const imp = (p) => import('file://' + path.join(RACINE, p));
  const R = await imp('api/_lib/discord-role.js'), AV = await imp('api/_lib/avatar-discord.js');

  // ── La fausse base et le faux Discord ─────────────────────────────────────
  const creer = () => {
    const W = { app: new Map(), abos: {}, serveur: new Set([D1, D2]), portent: new Set(), appels: [], discord: null, panneLecture: '', panneEcriture: false, suite: [] };
    const cle = (o, i) => o + '|' + i;
    W.relier = (owner, did, signe = true) => W.app.set(cle(owner, 'vrm_discord'), { discord: 'banc', verifie: true, did, signatureId: signe ? AV.signerIdDiscord(owner, 'banc', did) : 'faux' });
    W.delier = (owner) => W.app.delete(cle(owner, 'vrm_discord'));
    W.etat = (owner) => W.app.get(cle(NEUTRE, R.idEtatRole(owner))) || null;
    W.poser = (owner, did, role, at = new Date().toISOString()) => { W.app.set(cle(NEUTRE, R.idEtatRole(owner)), { v: 1, owner, did, r: ROLE, role, at }); if (role === 'donne') W.portent.add(did); };
    W.vus = () => W.appels.map((a) => a.m + ' ' + a.did);
    const rep = (c, s = 200, h = {}) => new Response(s === 204 ? null : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json', ...h } });
    W.fetch = async (url, o = {}) => {
      const u = new URL(String(url)), m = o.method || 'GET';
      if (u.hostname === 'discord.com') {
        const x = /^\/api\/v10\/guilds\/(\d+)\/members\/(\d+)\/roles\/(\d+)$/.exec(u.pathname);
        W.appels.push({ m, did: x && x[2], bonne: !!x && x[1] === SERVEUR && x[3] === ROLE, auth: o.headers && o.headers.Authorization }); W.suite.push('discord');
        if (W.discord) return W.discord(rep, x && x[2]);
        if (!W.serveur.has(x[2])) return rep({ code: 10007, message: 'Unknown Member' }, 404);
        if (m === 'PUT') W.portent.add(x[2]); else W.portent.delete(x[2]);
        return rep(null, 204);
      }
      const t = u.pathname.split('/').pop(), q = u.searchParams;
      if (W.panneLecture === t && m === 'GET') return rep({ message: 'panne' }, 503);
      if (t === 'abonnements') { const o2 = q.get('owner'), l = o2.startsWith('eq.') ? [o2.slice(3)] : o2.slice(4, -1).split(','); return rep(l.filter((x) => W.abos[x]).map((x) => ({ owner: x, ...W.abos[x] }))); }
      if (m !== 'GET' && W.panneEcriture) return rep({}, 503);
      if (m === 'POST') { for (const l of JSON.parse(o.body)) W.app.set(cle(l.owner, l.id), l.data); return rep('', 201); }
      const f = (q.get('id') || ''), prop = q.get('owner');
      const lignes = [...W.app].map(([k, d]) => ({ owner: k.split('|')[0], id: k.split('|')[1], data: d })).filter((l) => (!prop || prop === 'eq.' + l.owner || prop === `in.(${l.owner})`)
        && (f.startsWith('eq.') ? l.id === f.slice(3) : f.startsWith('in.(') ? f.slice(4, -1).split(',').includes(l.id) : l.id.startsWith(f.slice(5).replace('*', '')))
        && (!q.get('data->>did') || 'eq.' + l.data.did === q.get('data->>did')));
      if (m === 'DELETE') { for (const l of lignes) W.app.delete(cle(l.owner, l.id)); return rep(null, 204); }
      // La projection demandée, comme PostgREST : `alias:data->>champ`.
      return rep(lignes.map((l) => Object.fromEntries(q.get('select').split(',').map((s) => { const p = /^(\w+):data->>(\w+)$/.exec(s); return p ? [p[1], l.data[p[2]] == null ? null : String(l.data[p[2]])] : [s, l[s]]; }))));
    };
    W.lireTout = async (c) => { const r = await W.fetch('https://base.test/rest/v1/' + c); return r.ok ? r.json() : null; };
    W.un = (owner, x = {}) => R.synchroniserRole(owner, { f: W.fetch, ...x });
    W.passage = (x = {}) => R.passageRoles({ lireTout: W.lireTout, f: W.fetch, ...x });
    return W;
  };
  const A = uuid(1), B = uuid(2);

  console.log('── R · la règle');
  const droit = (a) => R.aDroitRole(a);
  dit(droit(PAYE) === true && droit({ statut: 'active', fin_periode: dans(-1000) }) === false, 'R1 payé et en cours : oui ; période finie : non');
  dit(['trialing', 'past_due', 'canceled', 'en_pause', 'unpaid', ''].every((s) => droit({ statut: s, fin_periode: dans(JOUR) }) === false) && droit(null) === false, 'R2 essai, impayé, résilié, pause, aucun abonnement : non');
  dit(droit(undefined) === null && R.decisionRole({ droit: null, did: D1, etat: null, role: ROLE }).quoi === 'rien' && R.decisionRole({ droit: null, did: D1, etat: { did: D1, r: ROLE, role: 'donne' }, role: ROLE }).quoi === 'rien'
    && R.decisionRole({ droit: true, did: D1, etat: undefined, role: ROLE }).quoi === 'rien', 'R3 pas su ⇒ rien (ni donner, ni retirer)');

  console.log('── A · un vendeur');
  { const W = creer(); W.relier(A, D1); W.abos[A] = PAYE;
    const r = await W.un(A);
    dit(W.vus().join() === 'PUT ' + D1 && W.appels[0].bonne && W.appels[0].auth === 'Bot ' + JETON && W.etat(A).role === 'donne' && r.ecran === 'actif', 'A1 payé ⇒ PUT au bon serveur, bon rôle ; rangé « donné » ; l’écran dit actif', [W.vus(), W.etat(A), r]);
    await W.un(A); await W.passage();
    dit(W.appels.length === 1, 'A2 rien n’a changé ⇒ aucun nouvel appel', W.vus());
    W.abos[A] = { statut: 'canceled', fin_periode: dans(-JOUR) };
    const r2 = await W.un(A);
    dit(W.vus()[1] === 'DELETE ' + D1 && !W.portent.has(D1) && W.etat(A) === null && r2.ecran === null, 'A3 résilié ⇒ DELETE ; plus rien de rangé', [W.vus(), W.etat(A)]);
    await W.un(A); dit(W.appels.length === 2, 'A4 déjà retiré ⇒ aucun nouvel appel'); }
  { const W = creer(); W.relier(A, D1); W.relier(B, D2); W.abos[A] = { statut: 'trialing', fin_periode: dans(JOUR) };
    await W.un(A); await W.un(B); await W.passage(); dit(W.appels.length === 0 && !W.etat(A) && !W.etat(B), 'A5 essai et gratuit ⇒ rien donné', W.vus()); }
  for (const t of ['abonnements', 'app_data']) {
    const W = creer(); W.relier(A, D1); W.abos[A] = PAYE; W.poser(B, D2, 'donne'); W.relier(B, D2); W.panneLecture = t;
    await W.un(A); await W.un(B); await W.passage(); dit(W.appels.length === 0 && W.etat(B).role === 'donne', `A6 lecture ratée (${t}) ⇒ rien donné, rien retiré`, W.vus()); }
  { const W = creer(); W.relier(A, D1); W.abos[A] = PAYE; let touches = 0; const f = (...a) => { touches++; return W.fetch(...a); };
    for (const v of ['DISCORD_BOT_TOKEN', 'DISCORD_SERVEUR_ID', 'DISCORD_ROLE_ABONNE_ID']) { regler(); delete process.env[v];
      await R.synchroniserRole(A, { f }); await R.roleApresReponse(A, { f }); await R.passageRoles({ lireTout: async () => { touches++; return []; }, f }); if (await R.roleEcran(A, { f }) !== null) touches++; }
    regler(); dit(touches === 0, 'A7 une des 3 variables absente ⇒ aucun appel (ni Discord, ni base), rien à l’écran', touches); }
  { const W = creer(); W.serveur.clear(); W.relier(A, D1); W.abos[A] = PAYE;
    const r = await W.un(A); dit(W.etat(A).role === 'absent' && r.ecran === 'rejoindre', 'A8 pas dans le serveur ⇒ « absent », pas une erreur ; l’écran dit de rejoindre', [W.etat(A), r]);
    await W.passage(); dit(W.appels.length === 1, 'A9 réessai pas tout de suite', W.vus());
    W.serveur.add(D1); await W.passage({ maintenant: Date.now() + R.REESSAI_ABSENT_MS + 1000 });
    dit(W.appels.length === 2 && W.etat(A).role === 'donne' && W.portent.has(D1), 'A10 il a rejoint ⇒ le passage suivant lui donne', [W.vus(), W.etat(A)]); }
  { const W = creer(); W.relier(A, D1); W.abos[A] = PAYE; await W.un(A); W.delier(A); await W.un(A);
    dit(W.vus()[1] === 'DELETE ' + D1 && !W.etat(A), 'A11 Discord délié ⇒ retiré', W.vus()); }
  { const W = creer(); W.relier(A, D1); W.abos[A] = PAYE; await W.un(A); W.relier(A, D2); await W.un(A);
    dit(W.vus().slice(1).join() === `DELETE ${D1},PUT ${D2}` && W.etat(A).did === D2, 'A12 autre Discord relié ⇒ retiré à l’ancien, donné au nouveau', W.vus()); }
  { const W = creer(); W.relier(A, D1, false); W.abos[A] = PAYE; await W.un(A); await W.passage();
    dit(W.appels.length === 0, 'A13 un identifiant que le serveur n’a pas signé (ligne écrite par un navigateur) ⇒ rien', W.vus()); }
  { const W = creer(); W.relier(A, D1); W.relier(B, D1); W.abos[A] = PAYE; W.poser(A, D1, 'donne'); W.poser(B, D1, 'donne'); W.abos[B] = { statut: 'canceled', fin_periode: dans(-1) };
    await W.un(B); dit(W.portent.has(D1) && W.appels.length === 0 && !W.etat(B), 'A14 même Discord sur deux comptes VRM : l’un s’arrête, l’autre paie ⇒ il garde le rôle', W.vus()); }
  { const W = creer(); W.relier(A, D1); W.abos[A] = PAYE; W.panneEcriture = true; await W.un(A);
    dit(W.appels.length === 0, 'A15 ce qui va être donné ne se range pas ⇒ pas donné (jamais un rôle oublié)', W.vus()); }

  console.log('── P · le passage planifié');
  const foule = (W, n) => { for (let i = 0; i < n; i++) { const o = '3'.repeat(8) + '-3333-4333-8333-' + String(i).padStart(12, '0'), d = String(300000000000000000n + BigInt(i)); W.relier(o, d); W.abos[o] = PAYE; W.serveur.add(d); } };
  { const W = creer(); foule(W, 30); const r = await W.passage();
    dit(W.appels.length === R.APPELS_PAR_PASSAGE && r.donnes === 20 && r.restants === 10, 'P1 jamais plus de 20 appels par passage ; le reste est dit', r);
    const r2 = await W.passage(); dit(r2.donnes === 10 && r2.restants === 0, 'P2 le passage suivant finit', r2); }
  { const W = creer(); foule(W, 5); W.discord = (rep) => rep({ message: 'rate limited', retry_after: 1200 }, 429, { 'retry-after': '1200' });
    const r = await W.passage(); dit(W.appels.length === 1 && r.arret === 'attendre', 'P3 429 ⇒ arrêt au premier', [W.vus().length, r]);
    W.discord = null; await W.passage(); await W.un('33333333-3333-4333-8333-000000000001'); dit(W.appels.length === 1, 'P4 tant que Discord dit d’attendre : aucun appel, ni au passage ni pour un vendeur', W.vus().length);
    await W.passage({ maintenant: Date.now() + 1201e3 }); dit(W.appels.length === 6, 'P5 l’attente finie ⇒ ça repart', W.vus().length); }
  { const W = creer(); W.relier(A, D1); W.poser(A, D1, 'donne'); W.abos[A] = { statut: 'canceled', fin_periode: dans(-1) }; W.poser(B, D2, 'donne');   // B : compte VRM supprimé
    foule(W, 30); const r = await W.passage(); dit(r.retires === 2 && !W.portent.has(D1) && !W.portent.has(D2) && W.vus()[0].startsWith('DELETE'), 'P6 retire d’abord à qui ne paie plus, et au compte VRM supprimé', r);
    dit(!JSON.stringify(r).includes(A) && !/\d{15}/.test(JSON.stringify(r)), 'P7 le compte rendu ne porte que des nombres', r); }
  { const W = creer(); foule(W, 4); W.discord = (rep) => rep({ code: 50013, message: 'Missing Permissions' }, 403); const r = await W.passage();
    dit(W.appels.length === 1 && r.arret === 'reglage', 'P8 le bot n’a pas le droit ⇒ arrêt, aucun martèlement', r); }

  console.log('── S · Stripe et Réglages, par la vraie route');
  const cp = await imp('api/compte.js'), route = cp.default;
  const M = creerMonde(); brancherEnv(M); process.env.SUPABASE_SERVICE_KEY = 'sb_secret_monde';
  let W = creer();
  const vraiFetch = global.fetch;
  global.fetch = async (url, o = {}) => {
    const u = String(url);
    if (u.startsWith('https://discord.com/')) return W.fetch(url, o);
    if (/\/rest\/v1\/app_data/.test(u) && /vrm_discord|discord_role_/.test(decodeURIComponent(u) + String(o.body || ''))) return W.fetch(url, o);
    return M.fetch(url, o);
  };
  const { id: C, jeton } = M.ajouterUtilisateur(4, 'vendeur@exemple.test');
  const fin = Math.floor(Date.now() / 1000) + 30 * 86400;
  const sub = (status) => ({ id: 'sub_banc', object: 'subscription', status, customer: 'cus_banc', metadata: { owner: C }, trial_end: null, cancel_at_period_end: false, items: { data: [{ id: 'si_b', quantity: 1, price: M.stripe.prix[1], current_period_end: fin }] } });
  M.stripe.subs.sub_banc = sub('active');
  const livre = async (type, s) => (await livrer(route, M, [[type, s]]))[0];
  W.relier(C, D1);
  // L'ordre : on note quand la réponse part.
  const vraiLivrer = async (type, s) => { const c = M.evenement(type, s); const { faireRes, requete } = require(path.join(DEPOT, 'scripts', '_monde-paiement.cjs')); const r = faireRes(); const j = r.json; r.json = (x) => { W.suite.push('reponse'); return j(x); };
    await route(requete({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': M.signer(c) }, corps: c }), r); return r; };
  let r = await vraiLivrer('customer.subscription.updated', sub('active'));
  dit(r.code === 200 && r.corps.recu === true && W.vus().join() === 'PUT ' + D1, 'S1 webhook « actif » ⇒ 200 et le rôle donné', [r.code, r.corps, W.vus()]);
  dit(W.suite.join() === 'reponse,discord', 'S2 la réponse à Stripe part AVANT l’appel à Discord', W.suite);
  r = await livre('customer.subscription.deleted', sub('canceled'));
  dit(r.code === 200 && W.vus()[1] === 'DELETE ' + D1, 'S3 webhook « résilié » ⇒ 200 et le rôle retiré', [r.code, W.vus()]);
  W = creer(); W.relier(C, D1); W.discord = () => { throw new Error('ECONNRESET ' + JETON); };
  r = await livre('customer.subscription.updated', sub('active'));
  dit(r.code === 200 && r.corps.recu === true && W.appels.length === 1, 'S4 Discord en panne ⇒ Stripe reçoit quand même 200', [r.code, W.appels.length]);
  W.discord = (rep) => rep({ message: '401: Unauthorized', code: 0 }, 401);
  r = await livre('customer.subscription.updated', sub('active'));
  dit(r.code === 200 && W.appels.length === 2, 'S5 jeton refusé par Discord ⇒ 200 aussi');
  const differes = []; globalThis[Symbol.for('@vercel/request-context')] = { get: () => ({ waitUntil: (p) => differes.push(p) }) };
  W = creer(); W.relier(C, D1); r = await livre('customer.subscription.updated', sub('active'));
  dit(differes.length === 1 && r.code === 200, 'S6 chez Vercel : le travail est confié à waitUntil'); await Promise.all(differes); dit(W.portent.has(D1), 'S7 … et il se fait');
  delete globalThis[Symbol.for('@vercel/request-context')];
  const reglages = () => appeler(route, { method: 'POST', mode: 'communaute', headers: { Authorization: 'Bearer ' + jeton }, corps: { action: 'discord-compte' } });
  r = await reglages(); dit(r.code === 200 && r.corps.discord === 'banc' && r.corps.roleAbonne === 'actif', 'S8 Réglages : rôle actif', r.corps);
  const reponses = JSON.stringify(r.corps);
  delete process.env.DISCORD_BOT_TOKEN; r = await reglages(); regler();
  dit(r.code === 200 && r.corps.discord === 'banc' && !('roleAbonne' in r.corps), 'S9 pas réglé ⇒ la réponse d’avant, sans le champ', r.corps);
  global.fetch = vraiFetch;

  const cron = fs.readFileSync(path.join(RACINE, 'api/ship-reminders.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  dit(/if \(moment === 'groupe'\) \{(?:(?!\n  \}\n)[\s\S])*passageRoles\(\{ lireTout: fetchPaginated/.test(cron), 'C1 le passage de 15 min appelle la réconciliation');
  dit(journal.some((l) => l.includes('[discord-role]')) && !journal.some((l) => l.includes(JETON)) && !reponses.includes(JETON), 'J1 le jeton du bot n’est dans aucun journal ni aucune réponse (et les pannes sont journalisées)');
  dit(!journal.some((l) => l.includes('[discord-role]') && /\d{15}/.test(l)), 'J2 aucun identifiant Discord au journal');
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { process.stdout.write('❌ CASSÉ ' + (e && e.stack) + '\n'); process.exit(1); });
