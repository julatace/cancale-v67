#!/usr/bin/env node
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  REVUE DE PARAMÈTRES (29 déc.) — LE SERVEUR EXÉCUTÉ (§4.10) : la double vérification n'est pas que l'écran.
//   S1  Fermer mon compte (`?mode=supprimer`, GET aperçu et POST) : compte à facteur vérifié + jeton aal1 ⇒ 403 « mfa »,
//       AUCUNE lecture ni écriture de la base (clé de service), aucun appel à Stripe.
//   S2  Appareils connectés (`?mode=appareils`, GET liste et POST « Déconnecter ») : même règle, aucun rpc
//       vrm_sessions_de / vrm_fermer_session.
//   S3  Témoin : un compte SANS double vérification lit bien ses appareils (le contrôle peut être vert pour la bonne raison).
//   S4  Jeton aal2 d'un compte à double vérification : la liste est lue.
//  Faux Supabase (adresse .invalid) : rien ne part vers la production. Rouge sur le code d'avant : `--src <arbre extrait>`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const faireRes = () => { const x = { code: null, corps: null, entetes: {} }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = (k, v) => { x.entetes[String(k).toLowerCase()] = v; return x; }; x.end = () => x; x.send = (o) => { x.corps = o; return x; }; return x; };
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

(async () => {
  process.env.SUPABASE_URL = 'https://base-de-banc.invalid';
  process.env.SUPABASE_KEY = 'cle-publique-de-banc';
  process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
  delete process.env.VRM_OWNER_UID;
  const vendeurs = new Map();
  let n = 0;
  const vendeur = (o = {}) => { n++; const id = `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`; const v = { id, email: `v${n}@exemple.test`, totp: !!o.totp };
    v.jeton = `${b64u({ alg: 'none' })}.${b64u({ sub: id, aal: o.aal || 'aal1' })}.sig`; vendeurs.set(v.jeton, v); return v; };
  const journal = [];
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = String(url); const h = opts.headers || {};
    const chemin = u.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '');
    journal.push({ chemin, url: u, methode: opts.method || 'GET' });
    if (chemin === '/auth/v1/user') {
      const m = /^Bearer (.+)$/.exec(String(h.Authorization || h.authorization || '')); const v = m && vendeurs.get(m[1]);
      if (!v) return rep({ msg: 'invalid JWT' }, 401);
      return rep({ id: v.id, email: v.email, email_confirmed_at: '2026-10-01T00:00:00Z', identities: [{ provider: 'email' }], ...(v.totp ? { factors: [{ factor_type: 'totp', status: 'verified', id: 'f1' }] } : {}) });
    }
    if (/\/rest\/v1\/rpc\/vrm_sessions_de$/.test(chemin)) return rep([{ id: 's1', created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-29T00:00:00Z', user_agent: 'Chrome', ip: '1.2.3.4' }]);
    if (/\/rest\/v1\//.test(chemin)) return rep([]);
    return rep({}, 200);
  };
  let route = null;
  try { route = await import('file://' + path.join(RACINE, 'api', 'compte.js')); } catch (e) { dit(false, 'chargement de api/compte.js', e.message); }
  if (!route) process.exit(1);
  const appeler = async ({ mode, methode = 'GET', jeton, body }) => {
    journal.length = 0; const res = faireRes();
    const orig = { log: console.log, warn: console.warn, error: console.error }; for (const k of Object.keys(orig)) console[k] = () => {};
    try { await route.default({ method: methode, query: { mode }, headers: { authorization: 'Bearer ' + jeton, 'content-type': 'application/json' }, body }, res); }
    catch (e) { res.code = res.code || 'leve:' + e.message; } finally { Object.assign(console, orig); }
    return { code: res.code, corps: res.corps, base: journal.filter((x) => /\/rest\/v1\//.test(x.chemin)), rpc: journal.filter((x) => /\/rpc\/vrm_(sessions_de|fermer_session)/.test(x.chemin)), stripe: journal.filter((x) => /stripe/.test(x.url)) };
  };

  const mfa = vendeur({ totp: true, aal: 'aal1' });
  { const o = await appeler({ mode: 'supprimer', methode: 'GET', jeton: mfa.jeton });
    dit(o.code === 403 && o.corps && o.corps.erreur === 'mfa' && o.base.length === 0, 'S1a Fermer mon compte (aperçu) · double vérification pas passée (aal1) ⇒ 403 « mfa », aucune lecture', `code ${o.code}, base ×${o.base.length}`); }
  { const o = await appeler({ mode: 'supprimer', methode: 'POST', jeton: mfa.jeton, body: { mot: 'SUPPRIMER', motDePasse: 'x' } });
    dit(o.code === 403 && o.corps && o.corps.erreur === 'mfa' && o.base.length === 0 && o.stripe.length === 0, 'S1b Fermer mon compte (POST) · aal1 ⇒ 403 « mfa », rien lu ni écrit, aucun appel à Stripe', `code ${o.code}, base ×${o.base.length}`); }
  { const o = await appeler({ mode: 'appareils', methode: 'GET', jeton: mfa.jeton });
    dit(o.code === 403 && o.corps && o.corps.erreur === 'mfa' && o.rpc.length === 0, 'S2a Appareils connectés (liste) · aal1 ⇒ 403 « mfa », aucun rpc', `code ${o.code}, rpc ×${o.rpc.length}`); }
  { const o = await appeler({ mode: 'appareils', methode: 'POST', jeton: mfa.jeton, body: { action: 'fermer', id: 's1' } });
    dit(o.code === 403 && o.corps && o.corps.erreur === 'mfa' && o.rpc.length === 0, 'S2b Appareils connectés (Déconnecter) · aal1 ⇒ 403 « mfa », aucun vrm_fermer_session', `code ${o.code}, rpc ×${o.rpc.length}`); }
  { const sans = vendeur({ totp: false });
    const o = await appeler({ mode: 'appareils', methode: 'GET', jeton: sans.jeton });
    dit(o.code === 200 && o.rpc.length === 1, 'S3 témoin : sans double vérification, la liste des appareils est lue', `code ${o.code}, rpc ×${o.rpc.length}`); }
  { const passe = vendeur({ totp: true, aal: 'aal2' });
    const o = await appeler({ mode: 'appareils', methode: 'GET', jeton: passe.jeton });
    dit(o.code === 200 && o.rpc.length === 1, 'S4 double vérification passée (aal2) : la liste est lue', `code ${o.code}, rpc ×${o.rpc.length}`); }

  console.log(ko ? `\n❌ revue Paramètres (serveur) : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ revue Paramètres (serveur) : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
