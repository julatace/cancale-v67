// L'Administration, lot 1 (5 déc. 2026) : la VRAIE route `/api/compte?mode=pilotage&quoi=admin`
// exécutée contre un faux Supabase (REST + Auth admin). Données INVENTÉES (dépôt public).
// Lancer : node --test scripts/tests/admin-comptes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const PROPRIO = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const B = '33333333-3333-4333-8333-333333333333';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const JETON = 'banc.' + Buffer.from('{}').toString('base64url') + '.banc';
const MAINTENANT = Date.parse('2026-12-05T10:00:00Z');
const jour = (k) => new Date(MAINTENANT - k * 864e5).toISOString();

process.env.SUPABASE_SERVICE_KEY = 'cle-service-fictive';
const { default: handler } = await import('../../api/compte.js');

const COMPTES = [
  { id: PROPRIO, email: 'proprio@exemple.test', created_at: jour(120), last_sign_in_at: jour(0), email_confirmed_at: jour(120) },
  { id: A, email: 'vendeuse.a@exemple.test', created_at: jour(40), last_sign_in_at: jour(2), email_confirmed_at: jour(40) },
  { id: B, email: 'vendeur.b@exemple.test', created_at: jour(3), last_sign_in_at: null, email_confirmed_at: null },
  { id: NEUTRE, email: '', created_at: jour(200) },
];
function filtrer(rows, u) {
  const o = u.searchParams.get('owner');
  if (o && o.startsWith('eq.')) return rows.filter((r) => r.owner === o.slice(3));
  return rows;
}
function fauxMonde({ moi = PROPRIO, pannes = {} } = {}) {
  const appels = [];
  const t = {
    vinted: [{ owner: A, login: 'pseudo_a1' }, { owner: A, login: 'pseudo_a2' }, { owner: PROPRIO, login: 'pseudo_p' }],
    abonnements: [{ owner: A, statut: 'active', plan: 'solo', mode_test: false, annule_fin_periode: true, fin_periode: jour(-20) }],
    lbc: [{ owner: A, comptes: { u1: {}, u2: {} } }],
    ebay: [{ owner: A, id: 'ebay_tokens', comptes: null }, { owner: A, id: 'ebay_comptes', comptes: [{}, {}, {}] }],
    vc: [{ owner: PROPRIO, comptes: null }],
    presences: [{ owner: A, atMs: String(MAINTENANT - 3600e3), ver: '5.521.0' }, { owner: A, atMs: String(MAINTENANT - 86400e3), ver: '5.510.0' }],
    vus: [{ owner: A, jour: '2026-12-04' }, { owner: PROPRIO, jour: '2026-12-05' }],
    parrains: [{ parrain: A, filleul: B, paye_le: null }],
    curseurs: [
      { id: 'cron_curseur_matin_2026-12-05', moment: 'matin', jour: '2026-12-05', complet: 'false', total: '3', at: jour(0.2) },
      { id: 'cron_curseur_matin_2026-12-04', moment: 'matin', jour: '2026-12-04', complet: 'true', total: '3', at: jour(1.2) },
      { id: 'cron_bail_matin', jusqua: String(MAINTENANT + 60000) },
    ],
    receptions: [
      { owner: A, at: jour(0.1), etat: 'integre' }, { owner: A, at: jour(0.2), etat: 'a-verifier' },
      { owner: PROPRIO, at: jour(1.1), etat: 'erreur' }, { owner: A, at: jour(30), etat: 'integre' },
    ],
    quarantaine: [{ at: jour(0.3), raison: 'adresse inconnue' }],
    usage: [{ owner: A, lignes: 120, octets: 450000, vendeurs: 2, octets_total: 900000 }, { owner: PROPRIO, lignes: 80, octets: 450000, vendeurs: 2, octets_total: 900000 }],
  };
  const fetcher = async (url, init = {}) => {
    const u = new URL(url);
    appels.push(u.pathname + decodeURIComponent(u.search));
    if (u.pathname === '/auth/v1/user') return Response.json({ id: moi, email: 'quelquun@exemple.test' });
    if (u.pathname === '/auth/v1/admin/users') return pannes.comptes ? new Response('x', { status: 500 }) : Response.json({ users: COMPTES });
    if (u.pathname === '/rest/v1/vrm_reglages') return Response.json([]);
    if (u.pathname === '/rest/v1/vinted_accounts') return pannes.vinted ? new Response('x', { status: 503 }) : Response.json(t.vinted);
    if (u.pathname === '/rest/v1/abonnements') return pannes.abonnements ? new Response('x', { status: 503 }) : Response.json(t.abonnements);
    if (u.pathname === '/rest/v1/parrainages') return Response.json(t.parrains);
    if (u.pathname === '/rest/v1/rpc/vrm_usage_vendeurs') return Response.json(t.usage);
    if (u.pathname === '/rest/v1/app_data') {
      const id = u.searchParams.get('id') || '', or = u.searchParams.get('or') || '';
      if (id === 'eq.lbc_accounts') return Response.json(t.lbc);
      if (or.includes('ebay_tokens')) return Response.json(t.ebay);
      if (id === 'eq.vc_session') return Response.json(t.vc);
      if (id === 'like.presence_*') return Response.json(t.presences);
      if (id === 'eq.vrm_vu') return Response.json(t.vus);
      if (or.includes('cron_curseur_')) return Response.json(t.curseurs);
      if (id === 'like.email_reception_*') { const d = (u.searchParams.get('meta->>at') || '').replace(/^gte\./, ''); return Response.json(t.receptions.filter((r) => r.at >= d)); }
      if (id === 'like.email_quarantaine_*') return Response.json(filtrer(t.quarantaine.map((q) => ({ ...q, owner: NEUTRE })), u).map(({ at, raison }) => ({ at, raison })));
    }
    throw new Error('Appel non prévu : ' + u.pathname + u.search);
  };
  return { fetcher, appels };
}
async function appeler(monde, env = {}) {
  const avant = { fetch: globalThis.fetch, now: Date.now, env: { ...process.env } };
  globalThis.fetch = monde.fetcher;
  Date.now = () => MAINTENANT;
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO }, env);
  const req = { method: 'GET', query: { mode: 'pilotage', quoi: 'admin' }, headers: { authorization: 'Bearer ' + JETON } };
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; } };
  try { await handler(req, res); return { status: res.statusCode, body: res.body, headers: res.headers }; }
  finally { globalThis.fetch = avant.fetch; Date.now = avant.now; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}

test('un compte qui n’est pas le propriétaire : 403, rien n’est lu avec la clé de service', async () => {
  const m = fauxMonde({ moi: A });
  const r = await appeler(m);
  assert.equal(r.status, 403);
  assert.equal(r.body.ok, false);
  assert.ok(!JSON.stringify(r.body).includes('@'), 'aucune adresse ne sort');
  assert.ok(!m.appels.some((p) => p.startsWith('/auth/v1/admin') || p.startsWith('/rest/v1/app_data') || p.startsWith('/rest/v1/vinted_accounts') || p.startsWith('/rest/v1/rpc')), 'rien lu avant la porte : ' + m.appels.join(' ; '));
});

test('le propriétaire : la liste des comptes (e-mail, dates, comptes reliés, extension, visites, parrainage, taille)', async () => {
  const m = fauxMonde();
  const r = await appeler(m);
  assert.equal(r.status, 200);
  assert.match(String(r.headers['Cache-Control'] || ''), /no-store/, 'jamais en cache');
  const L = r.body.comptes;
  assert.equal(L.length, 3, 'le propriétaire neutre n’est pas un compte');
  assert.deepEqual(L.map((c) => c.email), ['vendeur.b@exemple.test', 'vendeuse.a@exemple.test', 'proprio@exemple.test'], 'du plus récent au plus ancien');
  const a = L.find((c) => c.id === A), b = L.find((c) => c.id === B), p = L.find((c) => c.id === PROPRIO);
  assert.equal(a.vinted, 2); assert.equal(a.lbc, 2); assert.equal(a.ebay, 3); assert.equal(a.vc, 0);
  assert.deepEqual(a.extension, { version: '5.521.0', vu: new Date(MAINTENANT - 3600e3).toISOString() }, 'la version la plus récente vue');
  assert.equal(a.derniereVisite, '2026-12-04'); assert.equal(a.filleuls, 1); assert.equal(a.confirme, true);
  assert.deepEqual(a.taille, { lignes: 120, octets: 450000 });
  assert.deepEqual(a.pseudos, ['pseudo_a1', 'pseudo_a2'], 'les noms d’utilisateur Vinted');
  assert.equal(a.abonnement.statut, 'active'); assert.equal(a.abonnement.plan, 'solo'); assert.equal(a.abonnement.finProgrammee, true);
  assert.equal(b.abonnement, false, 'pas d’abonnement ≠ pas su');
  assert.equal(b.confirme, false); assert.equal(b.connecte, null); assert.equal(b.extension, false, 'jamais vue ≠ pas su'); assert.equal(b.parraine, true);
  assert.equal(p.proprietaire, true); assert.equal(p.vc, 1);
  assert.ok(!m.appels.some((x) => /select=data(&|$)/.test(x)), 'aucune ligne entière lue (§4.4)');
});

test('la santé : e-mails par jour, mis de côté, passages planifiés, base', async () => {
  const r = await appeler(fauxMonde());
  const s = r.body.sante;
  assert.equal(s.emails.length, 14);
  const auj = s.emails[13], hier = s.emails[12];
  assert.deepEqual({ recus: auj.recus, ranges: auj.ranges, aVerifier: auj.aVerifier, misDeCote: auj.misDeCote }, { recus: 2, ranges: 1, aVerifier: 1, misDeCote: 1 });
  assert.equal(hier.erreurs, 1);
  assert.equal(s.emails.reduce((x, d) => x + d.recus, 0), 3, 'un e-mail d’il y a 30 jours n’entre pas dans les 14 jours');
  const matin = s.crons.find((c) => c.moment === 'matin');
  assert.equal(matin.jour, '2026-12-05'); assert.equal(matin.complet, false); assert.equal(matin.total, 3); assert.equal(matin.enCours, true);
  assert.deepEqual(s.parrainage, { filleuls: 1, payes: 0, parrains: 1 });
  assert.deepEqual(s.base, { lignes: 200, octets: 900000, vendeurs: 2 });
});

test('pas su ⇒ null avec sa raison, jamais 0', async () => {
  const r = await appeler(fauxMonde({ pannes: { vinted: true } }));
  assert.equal(r.status, 200);
  assert.ok(r.body.comptes.every((c) => c.vinted === null), 'comptes Vinted pas lus ⇒ null partout');
  assert.equal(r.body.raisons.vinted, 'base');
  assert.ok(r.body.comptes.every((c) => c.pseudos === null), 'pseudos pas lus ⇒ null');
  const r3 = await appeler(fauxMonde({ pannes: { abonnements: true } }));
  assert.ok(r3.body.comptes.every((c) => c.abonnement === null) && r3.body.raisons.abonnements === 'base', 'abonnements pas lus ⇒ null, jamais « aucun »');
  const r2 = await appeler(fauxMonde({ pannes: { comptes: true } }));
  assert.equal(r2.body.comptes, null);
  assert.equal(r2.body.raisons.comptes, 'comptes-illisibles');
});
