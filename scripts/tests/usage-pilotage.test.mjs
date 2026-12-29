// Le Pilotage (18 déc. 2026) : la VRAIE route `/api/compte?mode=usage` (recevoir) et
// `/api/compte?mode=pilotage&quoi=usage` (lire), exécutées contre un faux Supabase. Données INVENTÉES.
// Lancer : node --test scripts/tests/usage-pilotage.test.mjs
// Ce qu'il prouve :
//   R1 sans jeton valide : 401, rien n'est écrit ; un jour trop vieux : 400, rien d'écrit ;
//   R2 ce qui part en base : un PSEUDONYME (ni uid, ni e-mail) et des compteurs sous des clés fermées —
//      un titre, un prix, un pseudo, une clé inventée glissés dans le corps sont jetés ;
//   R3 le propriétaire n'est pas compté ; 30 lots par heure au plus (429 ensuite, rien d'écrit) ;
//   L1 un compte qui n'est pas le propriétaire : 403 et RIEN n'est lu avec la clé de service ;
//   L2 le propriétaire : des agrégats (actifs, heures, parcours, fonctions, boutons jamais touchés, versions),
//      aucun pseudonyme ni identifiant dans la réponse ;
//   L3 favoris → vente par IDENTITÉ : même annonce ET même personne, vendue APRÈS le message, ≤ 14 j, pas annulée ; une vente
//      d'une autre annonce au même titre, une vente d'avant le message, une annulée : jamais comptées ;
//   L4 migration 062 pas appliquée : `usage` null + raison, jamais 0.
import test from 'node:test';
import assert from 'node:assert/strict';

const PROPRIO = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const B = '33333333-3333-4333-8333-333333333333';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const JETON = 'banc.' + Buffer.from('{}').toString('base64url') + '.banc';
const MAINTENANT = Date.parse('2026-12-18T10:00:00Z');
const il = (j) => new Date(MAINTENANT - j * 864e5).toISOString();
const jourDe = (j) => il(j).slice(0, 10);
const SECRET = 'Nike Air Max titre-secret';

process.env.SUPABASE_SERVICE_KEY = 'cle-service-fictive';
const { default: handler } = await import('../../api/compte.js');
const U = await import('../../api/_lib/usage-pilotage.js');

function fauxMonde({ moi = A, table = true, lignes = [], files = [], ventes = [], notes = [] } = {}) {
  const appels = [], ecrits = [];
  const fetcher = async (url, init = {}) => {
    const u = new URL(url);
    const chemin = u.pathname + decodeURIComponent(u.search);
    appels.push(chemin);
    if (u.pathname === '/auth/v1/user') return moi ? Response.json({ id: moi, email: 'quelquun@exemple.test' }) : new Response('{}', { status: 401 });
    if (u.pathname === '/rest/v1/vrm_reglages') return Response.json([]);
    if (u.pathname === '/rest/v1/rpc/vrm_usage_ajouter') { ecrits.push(JSON.parse(init.body)); return table ? new Response(null, { status: 204 }) : new Response('{}', { status: 404 }); }
    if (u.pathname === '/rest/v1/rpc/vrm_usage_purger') return table ? Response.json(0) : new Response('{}', { status: 404 });
    if (u.pathname === '/rest/v1/vrm_usage_jour') return table ? Response.json(u.searchParams.get('limit') === '1' ? lignes.slice(0, 1) : lignes) : new Response('{}', { status: 404 });
    if (u.pathname === '/rest/v1/app_data') {
      const id = u.searchParams.get('id') || '', sel = u.searchParams.get('select') || '';
      if (id === 'like.favoris_file_*') { assert.equal(u.searchParams.get('owner'), 'eq.' + NEUTRE); return Response.json(files); }
      if (id === 'like.harvest_*_txn_*') { assert.ok(!/(^|,)data(,|$)/.test(sel)); return Response.json(ventes); }
      if (id === 'eq.vrm_satisfaction') return Response.json(notes);
    }
    throw new Error('Appel non prévu : ' + chemin);
  };
  return { fetcher, appels, ecrits };
}
async function appeler(monde, { method = 'GET', query = {}, body = null } = {}) {
  const avant = { fetch: globalThis.fetch, now: Date.now, env: { ...process.env } };
  globalThis.fetch = monde.fetcher;
  Date.now = () => MAINTENANT;
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO });
  const req = { method, query, headers: method === 'GET' ? { authorization: 'Bearer ' + JETON } : {}, body };
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; } };
  try { await handler(req, res); return { status: res.statusCode, body: res.body }; }
  finally { globalThis.fetch = avant.fetch; Date.now = avant.now; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}
const recevoir = (monde, corps) => U.recevoirUsage({ corps: JSON.stringify(corps), verifierJeton: async () => (monde.moi === undefined ? { id: A } : monde.moi), env: { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO }, fetcher: monde.fetcher, maintenant: MAINTENANT });

test('R1 sans jeton valide : 401 et rien d’écrit ; un jour trop vieux : 400', async () => {
  U.oublierLimites();
  const m = fauxMonde();
  const r1 = await U.recevoirUsage({ corps: JSON.stringify({ v: 1, j: jourDe(0), s: 1 }), verifierJeton: async () => null, env: { SUPABASE_SERVICE_KEY: 'x', VRM_OWNER_UID: PROPRIO }, fetcher: m.fetcher, maintenant: MAINTENANT });
  assert.equal(r1.code, 401);
  const r2 = await U.recevoirUsage({ corps: JSON.stringify({ v: 1, j: jourDe(0), s: 1, jeton: JETON }), verifierJeton: async () => null, env: { SUPABASE_SERVICE_KEY: 'x', VRM_OWNER_UID: PROPRIO }, fetcher: m.fetcher, maintenant: MAINTENANT });
  assert.equal(r2.code, 401);
  const r3 = await recevoir({ ...m, moi: { id: A } }, { v: 1, j: jourDe(5), s: 1, jeton: JETON });
  assert.equal(r3.code, 400);
  assert.equal(m.ecrits.length, 0, 'rien d’écrit');
});

test('R2 ce qui part en base : un pseudonyme et des compteurs fermés, aucun contenu', async () => {
  U.oublierLimites();
  const m = fauxMonde();
  const r = await recevoir({ ...m, moi: { id: A, email: 'a@exemple.test' } }, {
    v: 1, j: jourDe(0), m: { 9: 12, 25: 4, 10: 999 }, s: 2, f: { ventes: 3, 'Nike Air': 2 }, b: { 'action:imprimer': 4, ['titre:' + SECRET]: 1 }, e: { 'fav-lance': 1, autre: 9 },
    a: 'telephone', l: 'fr', x: '5.646.0', r: 1, jeton: JETON, uid: A, email: 'a@exemple.test', titre: SECRET, prix: '45,00 €', pseudo: 'vendeuse_secrete',
  });
  assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(m.ecrits.length, 1);
  const e = m.ecrits[0];
  assert.match(e.p_pseudo, /^[0-9a-f]{32}$/);
  assert.notEqual(e.p_pseudo, A.replace(/-/g, ''));
  assert.equal(e.p_jour, jourDe(0));
  const txt = JSON.stringify(e);
  for (const s of [A, 'exemple.test', SECRET, '45,00', 'vendeuse_secrete', JETON, 'Nike Air', 'autre']) assert.ok(!txt.includes(s), 'jamais : ' + s);
  assert.deepEqual(Object.keys(e.p_lot).sort(), ['a', 'b', 'e', 'f', 'l', 'm', 'r', 's', 'x']);
  assert.deepEqual(e.p_lot.m, { 9: 12, 10: 60 }, 'une heure inexistante jetée, 60 minutes au plus');
  assert.deepEqual(e.p_lot.b, { 'action:imprimer': 4 });
  assert.equal(U.pseudoUsage(A, { SUPABASE_SERVICE_KEY: 'cle-service-fictive' }), e.p_pseudo, 'le même vendeur, le même pseudonyme (on peut l’effacer)');
  assert.notEqual(U.pseudoUsage(A, { SUPABASE_SERVICE_KEY: 'autre-cle' }), e.p_pseudo, 'sans la clé secrète, on ne le retrouve pas');
});

test('R3 le propriétaire n’est pas compté ; 30 lots par heure au plus', async () => {
  U.oublierLimites();
  const m = fauxMonde();
  const rp = await recevoir({ ...m, moi: { id: PROPRIO } }, { v: 1, j: jourDe(0), s: 1, jeton: JETON });
  assert.equal(rp.code, 200); assert.equal(rp.corps.compte, false); assert.equal(m.ecrits.length, 0);
  let dernier;
  for (let k = 0; k < 31; k++) dernier = await recevoir({ ...m, moi: { id: B } }, { v: 1, j: jourDe(0), s: 1, jeton: JETON });
  assert.equal(dernier.code, 429); assert.equal(m.ecrits.length, 30);
});

test('R4 la route POST mode=usage : jeton du corps vérifié, lot rangé', async () => {
  U.oublierLimites();
  const m = fauxMonde({ moi: B });
  const r = await appeler(m, { method: 'POST', query: { mode: 'usage' }, body: JSON.stringify({ v: 1, j: jourDe(0), s: 1, jeton: JETON }) });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(m.ecrits.length, 1);
});

const pa = 'a'.repeat(32), pb = 'b'.repeat(32), pc = 'c'.repeat(32);
const LIGNES = [
  { pseudo: pa, jour: jourDe(0), d: { m: { 9: 20, 21: 10 }, s: 2, f: { ventes: 3, republier: 1, premierspas: 1, messites: 1 }, e: { 'repub-lance': 1, 'fav-ouvert': 1 }, b: { 'action:imprimer': 5 }, a: 'telephone', l: 'fr' } },
  { pseudo: pb, jour: jourDe(0), d: { m: { 21: 30 }, s: 1, f: { republier: 2, espace_ebay: 1 }, e: { 'fav-ouvert': 2, 'fav-lance': 1 }, a: 'ordinateur', x: '5.646.0', r: 3 } },
  { pseudo: pb, jour: jourDe(3), d: { m: { 20: 15 }, s: 1, f: { compta: 1 }, a: 'ordinateur', x: '5.640.0' } },
  { pseudo: pc, jour: jourDe(7), d: { m: { 8: 5 }, s: 1, f: { leboncoin: 1 }, a: 'ordinateur', x: 'aucune' } },
  { pseudo: pc, jour: jourDe(200), d: { m: { 8: 5 }, s: 1 } },   // hors des 90 jours
];
const FILES = [{ id: 'favoris_file_' + 'f'.repeat(64), g: { [A]: { jobs: [
  // (28 déc., lot attribution) `id` = « <annonce>:<personne> » (posé par le serveur qui a prouvé le destinataire).
  { id: '7001:501', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7001', message: 'texte-secret' },
  { id: '7002:502', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7002', message: 'texte-secret' },
  { id: '7003:503', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7003' },
  { id: '7004:504', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7004' },
  { id: '7005:505', etat: 'envoye', envoyeLe: MAINTENANT - 2 * 864e5, itemId: '7005' },
  { id: '7006:506', etat: 'refuse', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7006' },
  { id: '7008:508', etat: 'envoye', envoyeLe: MAINTENANT - 20 * 864e5, itemId: '7008' },
  { id: '7009:509', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7009' },
  { id: '7010:510', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7010' },
  { id: '7011:511', etat: 'envoye', envoyeLe: MAINTENANT - 40 * 864e5, itemId: '7011' },
] } } }];
const VENTES = [
  { owner: A, item: '7001', t: 'Commande finalisée', d: il(35), sens: 'seller', by: '501' },          // vendue 5 j après, à la personne : compte
  { owner: A, item: '9999', t: 'Commande finalisée', d: il(35), sens: 'seller', by: '501', titre: SECRET },   // autre annonce (même titre) : jamais
  { owner: A, item: '7002', t: 'Commande finalisée', d: il(45), sens: 'seller', by: '502' },          // AVANT le message : jamais
  { owner: A, item: '7003', t: 'Annulée', d: il(30), sens: 'seller', by: '503' },                     // annulée : jamais
  { owner: A, item: '7004', t: '', d: il(30), sens: 'seller', by: '504' },                            // une conversation : jamais
  { owner: A, item: '7004', t: 'Commande finalisée', d: il(30), sens: 'buyer', by: '504' },           // un ACHAT de la même annonce : jamais
  { owner: A, item: '7006', t: 'Commande finalisée', d: il(30), sens: 'seller', by: '506' },          // message refusé : pas un envoi
  { owner: A, item: '7008', t: 'Commande finalisée', d: il(18), sens: 'seller', by: '508' },          // vendue 2 j après, à la personne
  { owner: A, item: '7009', t: 'Commande finalisée', d: il(35), sens: 'seller', by: '777' },          // vendue à un AUTRE acheteur : jamais
  { owner: A, item: '7010', t: 'Commande finalisée', d: il(35), sens: 'seller' },                     // acheteur pas lu : « à vérifier »
  { owner: A, item: '7011', t: 'Commande finalisée', d: il(20), sens: 'seller', by: '511' },          // 20 j après : au-delà des 14 j
].map(({ titre, ...x }) => x);

test('L1 un compte qui n’est pas le propriétaire : 403, rien n’est lu avec la clé de service', async () => {
  U.oublierMemoireUsage();
  const m = fauxMonde({ moi: A, lignes: LIGNES, files: FILES, ventes: VENTES });
  const r = await appeler(m, { query: { mode: 'pilotage', quoi: 'usage' } });
  assert.equal(r.status, 403);
  assert.equal(r.body.usage, undefined);
  assert.ok(!m.appels.some((p) => p.startsWith('/rest/v1/vrm_usage_jour') || p.startsWith('/rest/v1/app_data')), m.appels.join(' ; '));
  // même après une lecture du propriétaire (la mémoire est derrière la porte)
  await appeler(fauxMonde({ moi: PROPRIO, lignes: LIGNES, files: FILES, ventes: VENTES }), { query: { mode: 'pilotage', quoi: 'usage' } });
  const r2 = await appeler(fauxMonde({ moi: A }), { query: { mode: 'pilotage', quoi: 'usage' } });
  assert.equal(r2.status, 403); assert.equal(r2.body.usage, undefined);
});

test('L2 le propriétaire : des agrégats, aucun pseudonyme ni identifiant', async () => {
  U.oublierMemoireUsage();
  const m = fauxMonde({ moi: PROPRIO, lignes: LIGNES, files: FILES, ventes: VENTES, notes: [{ note: '4', mot: 'Écris-moi à a@exemple.test', at: il(1) }, { note: '5', mot: '', at: il(2) }] });
  const r = await appeler(m, { query: { mode: 'pilotage', quoi: 'usage' } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const txt = JSON.stringify(r.body);
  for (const s of [pa, pb, pc, A, PROPRIO, 'texte-secret', '@', '7001', '9999']) assert.ok(!txt.includes(s), 'jamais : ' + s);
  const u = r.body.usage;
  assert.equal(u.actifs.aujourdhui, 2);
  assert.equal(u.actifs.semaineAvant, 1);
  assert.equal(u.actifs.j7, 2);
  assert.equal(u.actifs.j30, 3);
  assert.equal(u.actifs.courbe.length, 30);
  assert.equal(u.temps.minutes30, 80); assert.equal(u.temps.sessions30, 5);
  assert.equal(u.chaleur.length, 7); assert.equal(u.chaleur[0].length, 24);
  assert.equal(u.chaleur.flat().reduce((a, b) => a + b, 0), 80);
  const repub = u.parcours.find((p) => p.cle === 'republier');
  assert.deepEqual(repub.etapes.map((x) => x.n), [2, 1]);
  const fav = u.parcours.find((p) => p.cle === 'favoris');
  assert.deepEqual(fav.etapes.map((x) => x.n), [2, 1]);
  assert.ok(u.boutons.jamais.includes('action:scanner') && !u.boutons.jamais.includes('action:imprimer'));
  assert.equal(u.boutons.plusTouches[0].cle, 'action:imprimer');
  assert.deepEqual(u.versions.map((v) => v.version + '=' + v.vendeurs), ['5.646.0=1', 'aucune=1']);
  assert.deepEqual(u.sites.map((s) => s.site + '=' + s.vendeurs), ['vinted=2', 'leboncoin=1', 'ebay=1', 'vestiaire=0']);
  assert.equal(u.erreurs.total, 3);
  assert.equal(r.body.satisfaction.n, 2);
  assert.ok(!JSON.stringify(r.body.satisfaction).includes('exemple.test'), 'une adresse tapée dans le mot est masquée');
});

test('L3 favoris → vente par IDENTITÉ seulement', async () => {
  U.oublierMemoireUsage();
  const r = await appeler(fauxMonde({ moi: PROPRIO, lignes: LIGNES, files: FILES, ventes: VENTES }), { query: { mode: 'pilotage', quoi: 'usage' } });
  const f = r.body.favoris;
  assert.equal(f.annonces, 9, 'les annonces contactées (les messages refusés ne comptent pas)');
  assert.equal(f.vendues, 2, '7001 et 7008 : même annonce, MÊME personne, vendue APRÈS, finalisée, ≤ 14 j (7009 autre acheteur, 7011 à 20 j : jamais)');
  assert.equal(f.juges, 8, 'contactées il y a 14 jours ou plus');
  assert.equal(f.vendusJuges, 2);
  assert.equal(f.taux, 25);
  assert.equal(f.enAttente, 1, '7005 contactée il y a 2 jours : pas encore jugée');
  assert.equal(f.aVerifier, 1, '7010 : acheteur pas lu ⇒ à vérifier, jamais comptée');
  assert.equal(f.fenetreJours, 14);
  assert.equal(f.delaiMedianJours, 3.5);
});

test('L4 migration 062 pas appliquée : usage null + raison, jamais 0 ; une ligne cassée ⇒ « pas su »', async () => {
  U.oublierMemoireUsage();
  const r = await appeler(fauxMonde({ moi: PROPRIO, table: false, files: FILES, ventes: VENTES }), { query: { mode: 'pilotage', quoi: 'usage' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.usage, null);
  assert.equal(r.body.raisons.usage, 'migration-062');
  assert.ok(r.body.favoris && r.body.favoris.annonces === 9, 'la conversion reste lue');
  U.oublierLimites();
  const m = fauxMonde({ table: false });
  const e = await recevoir({ ...m, moi: { id: B } }, { v: 1, j: jourDe(0), s: 1, jeton: JETON });
  assert.equal(e.code, 503); assert.equal(e.corps.raison, 'migration-062');
});
