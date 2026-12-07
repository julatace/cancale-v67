// L'Administration, lot 2 (5 déc. 2026) : l'usage ANONYME. Exécute les vraies routes
// `/api/compte?mode=visite` (sans session) et `mode=mesures` (gestes touchés), puis la lecture
// `mode=pilotage&quoi=admin`, contre un faux Supabase. Données INVENTÉES.
// Lancer : node --test scripts/tests/admin-usage.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const PROPRIO = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const JETON = 'banc.' + Buffer.from('{}').toString('base64url') + '.banc';
const MAINTENANT = Date.parse('2026-12-05T10:00:00Z');
process.env.SUPABASE_SERVICE_KEY = 'cle-service-fictive';
const { default: handler } = await import('../../api/compte.js');

// Un faux PostgREST minimal : app_data (owner, id, data), PATCH conditionnel sur data->>rev.
function fauxBase({ moi = A } = {}) {
  const lignes = new Map();
  const appels = [];
  const fetcher = async (url, init = {}) => {
    const u = new URL(url); const m = (init.method || 'GET').toUpperCase();
    appels.push(m + ' ' + u.pathname + decodeURIComponent(u.search));
    if (u.pathname === '/auth/v1/user') return Response.json({ id: moi, email: 'x@exemple.test' });
    if (u.pathname === '/auth/v1/admin/users') return Response.json({ users: [{ id: PROPRIO, email: 'p@exemple.test', created_at: '2026-08-01T10:00:00Z' }, { id: A, email: 'a@exemple.test', created_at: '2026-12-05T08:00:00Z' }] });
    if (u.pathname === '/rest/v1/vrm_reglages') return Response.json([]);
    if (u.pathname.startsWith('/rest/v1/rpc/')) return Response.json([]);
    if (u.pathname !== '/rest/v1/app_data') return Response.json([]);
    const owner = (u.searchParams.get('owner') || '').replace(/^eq\./, '');
    const ids = u.searchParams.getAll('id');
    const garde = (id) => ids.every((f) => f.startsWith('eq.') ? id === f.slice(3) : f.startsWith('like.') ? new RegExp('^' + f.slice(5).replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$').test(id) : f.startsWith('gte.') ? id >= f.slice(4) : true);
    if (m === 'POST') { const rows = JSON.parse(init.body); const out = []; for (const r of rows) { const k = r.owner + '|' + r.id; if (lignes.has(k)) continue; lignes.set(k, r.data); out.push(r); } return Response.json(out, { status: 201 }); }
    if (m === 'PATCH') {
      const id = (u.searchParams.get('id') || '').replace(/^eq\./, ''); const k = owner + '|' + id; const d = lignes.get(k); const rev = u.searchParams.get('data->>rev');
      if (!d || (rev === 'is.null' ? d.rev != null : `eq.${d.rev}` !== rev)) return Response.json([]);
      lignes.set(k, JSON.parse(init.body).data); return Response.json([{ id }]);
    }
    const out = [];
    for (const [k, d] of lignes) { const [o, id] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; if ((owner && o !== owner) || !garde(id)) continue; out.push({ id, owner: o, data: d }); }
    return Response.json(out);
  };
  return { fetcher, lignes, appels };
}
async function appeler(base, req) {
  const avant = { fetch: globalThis.fetch, now: Date.now, env: { ...process.env } };
  globalThis.fetch = base.fetcher; Date.now = () => MAINTENANT;
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO, VRM_MESURES_SECRET: 'secret-banc' });
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; }, send(v) { this.body = v; return this; } };
  try { await handler({ headers: {}, query: {}, ...req }, res); return { status: res.statusCode, body: res.body }; }
  finally { globalThis.fetch = avant.fetch; Date.now = avant.now; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}
const visite = (b, corps) => appeler(b, { method: 'POST', query: { mode: 'visite' }, body: corps });
const tout = (b) => JSON.stringify([...b.lignes.entries()]);

test('visite : un événement de liste fermée devient UN compte dans l’agrégat du jour du propriétaire', async () => {
  const b = fauxBase();
  assert.equal((await visite(b, { e: 'vue', p: 'accueil', d: 'google' })).status, 200);
  assert.equal((await visite(b, { e: 'vue', p: 'accueil', d: 'google' })).status, 200);
  assert.equal((await visite(b, { e: 'essayer', p: 'accueil', d: 'direct' })).status, 200);
  const d = b.lignes.get(PROPRIO + '|visites_jour_2026-12-05');
  assert.deepEqual(d.n, { 'vue|accueil|google': 2, 'essayer|accueil|direct': 1 });
});

test('visite : un lot piégé (e-mail, identifiant, adresse complète, champ libre) ⇒ 400 et RIEN de libre rangé', async () => {
  const b = fauxBase();
  const pieges = [
    { e: 'vue', p: 'accueil', d: 'https://exemple.test/chemin?email=a@exemple.test' },
    { e: 'vue', p: 'a@exemple.test', d: 'google' },
    { e: A, p: 'accueil', d: 'google' },
    { e: 'vue', p: 'accueil', d: 'google', uid: A, ip: '203.0.113.7', texte: 'bonjour a@exemple.test' },
  ];
  const codes = [];
  for (const c of pieges) codes.push((await visite(b, c)).status);
  assert.deepEqual(codes.slice(0, 3), [400, 400, 400]);
  assert.equal(codes[3], 200, 'les champs en plus sont ignorés, l’événement valide compte');
  const t = tout(b);
  assert.ok(!/@|203\.0\.113|bonjour|2222-4222|chemin/.test(t), 'rien de libre dans la base : ' + t);
  assert.deepEqual(b.lignes.get(PROPRIO + '|visites_jour_2026-12-05').n, { 'vue|accueil|google': 1 });
});

test('mesures : les gestes touchés (clés fermées) s’additionnent, une clé inconnue est jetée', async () => {
  const b = fauxBase();
  const r = await appeler(b, { method: 'POST', query: { mode: 'mesures' }, headers: { authorization: 'Bearer ' + JETON }, body: { v: 1, h: {}, b: { imprime: 3, relier: 1, 'a@exemple.test': 9, 'N°124': 2 }, jeton: JETON } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const ligne = [...b.lignes.entries()].find(([k]) => k.includes('|mesures_jour_'));
  assert.ok(ligne, 'agrégat écrit');
  assert.deepEqual(ligne[1].b, { imprime: 3, relier: 1 });
  assert.ok(!/@|N°124/.test(tout(b)), 'rien de libre rangé');
});

test('Administration : l’usage (gestes, accueil, conversion) — propriétaire seul', async () => {
  const b = fauxBase();
  await visite(b, { e: 'vue', p: 'accueil', d: 'google' });
  await visite(b, { e: 'vue', p: 'tarifs', d: 'instagram' });
  await visite(b, { e: 'essayer', p: 'accueil', d: 'google' });
  await appeler(b, { method: 'POST', query: { mode: 'mesures' }, headers: { authorization: 'Bearer ' + JETON }, body: { v: 1, h: {}, b: { imprime: 2 }, jeton: JETON } });
  const refus = await appeler(fauxBase({ moi: A }), { method: 'GET', query: { mode: 'pilotage', quoi: 'admin' }, headers: { authorization: 'Bearer ' + JETON } });
  assert.equal(refus.status, 403);
  b.fetcher.moi = PROPRIO;
  const b2 = { ...b, fetcher: async (url, init) => { const u = new URL(url); if (u.pathname === '/auth/v1/user') return Response.json({ id: PROPRIO }); return b.fetcher(url, init); } };
  const r = await appeler(b2, { method: 'GET', query: { mode: 'pilotage', quoi: 'admin' }, headers: { authorization: 'Bearer ' + JETON } });
  assert.equal(r.status, 200);
  const u = r.body.usage;
  assert.deepEqual(u.boutons, [{ geste: 'imprime', n: 2 }]);
  const auj = u.accueil.jours[u.accueil.jours.length - 1];
  assert.deepEqual({ vues: auj.vues, essayer: auj.essayer, inscriptions: auj.inscriptions }, { vues: 2, essayer: 1, inscriptions: 1 });
  assert.deepEqual(u.accueil.provenances.map((x) => x.d).sort(), ['google', 'instagram']);
  assert.ok(!b.appels.some((x) => /select=data(&|$)/.test(x) && /mesures_jour_|visites_jour_/.test(x) && !/owner=eq\./.test(x)), 'les agrégats ne se lisent que chez le propriétaire');
});
