// scripts/tests/echelle-serveur.test.mjs — chantier « VRM prêt pour des milliers de vendeurs »
// (5 déc. 2026, le serveur). Chaque défaut d'échelle corrigé est REJOUÉ sur la vraie route
// (fausse base qui respecte `Range` et coupe à 1 000 lignes comme Supabase), rouge sur
// origin/main (git archive + ce fichier copié dedans), vert après.
//   node --test scripts/tests/echelle-serveur.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-de-service-de-banc';
const A = '11111111-1111-4111-8111-111111111111';
const JWT = (o) => 'e30.' + Buffer.from(JSON.stringify(o)).toString('base64url') + '.sig';
const SESSION_A = JWT({ sub: A });
function reponse() {
  const r = { statusCode: 200, corps: undefined };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (j) => { r.corps = j; return r; };
  r.send = (j) => { r.corps = j; return r; };
  r.end = () => r; r.setHeader = () => {};
  return r;
}
// Supabase : au plus 1 000 lignes par réponse, SANS le dire ; `Range: a-b` sert la tranche.
const servir = (lignes, opts = {}) => {
  const h = opts.headers || {};
  const m = /^(\d+)-(\d+)$/.exec(String(h.Range || h.range || ''));
  const debut = m ? Number(m[1]) : 0, fin = m ? Number(m[2]) : debut + 999;
  if (m && debut >= lignes.length && debut > 0) return new Response('[]', { status: 416 });
  return new Response(JSON.stringify(lignes.slice(debut, Math.min(fin + 1, debut + 1000))), { status: 200 });
};

// /api/compte?mode=discord-deja : une ligne `vrm_discord` vérifiée PAR VENDEUR. Lue avec
// `limit=1000` en une requête : au-delà de 1 000 vendeurs vérifiés, le Discord déjà porté par
// un autre compte n'était plus vu (« pas trouvé » au lieu de « déjà utilisé »).
test('discord-deja : le doublon au-delà de la 1 000e ligne est trouvé', async () => {
  process.env.DISCORD_CLIENT_SECRET = 'secret-discord-fictif';
  const { default: compte } = await import('../../api/compte.js');
  const { signerAvatarPublic } = await import('../../api/_lib/avatar-discord.js');
  const DID = '123456789012345678', AV = `https://cdn.discordapp.com/avatars/${DID}/${'a'.repeat(32)}.png?size=96`;
  const autre = (i) => `${String(i).padStart(8, '0')}-2222-4222-8222-222222222222`;
  const avAutre = (i) => `https://cdn.discordapp.com/avatars/9${String(i).padStart(17, '0')}/${'b'.repeat(32)}.png?size=96`;
  const lignes = Array.from({ length: 1500 }, (_, i) => ({ owner: autre(i), discord: 'pseudo' + i, avatar: avAutre(i), pid: '', signatureAvatar: signerAvatarPublic(autre(i), 'pseudo' + i, '', avAutre(i)) }));
  const B = autre(1200);
  lignes[1200] = { owner: B, discord: 'victime', avatar: AV, pid: '', signatureAvatar: signerAvatarPublic(B, 'victime', '', AV) };
  const avant = globalThis.fetch;
  let requetes = 0;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: A, identities: [{ provider: 'discord', identity_data: { provider_id: DID, name: 'victime' } }] }), { status: 200 });
    if (u.includes('/auth/v1/admin/users/')) return new Response(JSON.stringify({ email: 'deja@exemple.test' }), { status: 200 });
    if (u.includes('id=eq.vrm_discord')) { requetes++; return servir(lignes, opts); }
    return new Response('[]', { status: 200 });
  };
  try {
    const r = reponse();
    await compte({ method: 'GET', query: { mode: 'discord-deja' }, headers: { authorization: `Bearer ${SESSION_A}` } }, r);
    assert.equal(r.corps && r.corps.trouve, true, `le Discord déjà porté (ligne 1 201) n'est pas vu : ${JSON.stringify(r.corps)}`);
    assert.ok(requetes >= 2, 'une seule page lue');
  } finally { globalThis.fetch = avant; }
});

test('discord-deja : une page ratée ⇒ « pas su », jamais « pas trouvé »', async () => {
  const { default: compte } = await import('../../api/compte.js');
  const DID = '123456789012345678';
  const lignes = Array.from({ length: 1500 }, (_, i) => ({ owner: 'x' + i, discord: 'p' + i, avatar: '', pid: '', signatureAvatar: '' }));
  const avant = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: A, identities: [{ provider: 'discord', identity_data: { provider_id: DID, name: 'victime' } }] }), { status: 200 });
    if (u.includes('id=eq.vrm_discord')) { const h = opts.headers || {}; if (/^1000-/.test(String(h.Range || ''))) return new Response('<html>522</html>', { status: 522 }); return servir(lignes, opts); }
    return new Response('[]', { status: 200 });
  };
  try {
    const r = reponse();
    await compte({ method: 'GET', query: { mode: 'discord-deja' }, headers: { authorization: `Bearer ${SESSION_A}` } }, r);
    assert.equal(r.corps && r.corps.trouve, null, JSON.stringify(r.corps));
  } finally { globalThis.fetch = avant; }
});
