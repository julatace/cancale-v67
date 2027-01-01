// ════════════════════════════════════════════════════════════════════════════
//  UN FAUX GoTrue (Supabase Auth) À ÉTAT — 5.329, bancs « reste connecté » et
//  « carte Orion sans onglet ». Rien de réel : comptes et jetons inventés.
//
//  Les règles de rotation des jetons de renouvellement, celles du vrai GoTrue
//  (relues dans son code et mesurées le 11 octobre, voir background.js) :
//   · un jeton VIVANT ⇒ il est révoqué, un enfant neuf est rendu (rotation) ;
//   · un jeton révoqué qui est le PARENT du jeton actif ⇒ le jeton actif est
//     rendu tel quel (le client n'a pas pu ranger sa réponse) ;
//   · un jeton révoqué rejoué dans les 10 s (intervalle de réutilisation) ⇒ le
//     jeton actif ;
//   · sinon ⇒ 400 `refresh_token_already_used` et TOUTE la famille est révoquée
//     (Supabase croit à un vol) — c'est « déconnecté ».
//  `maintenant()` : l'horloge du banc (on peut l'avancer de 6 h).
//  5.330 : aussi /auth/v1/otp (code par e-mail, `create_user:false` : une
//  adresse inconnue est refusée en 422 `otp_disabled`, un second envoi en moins
//  de 60 s en 429), /auth/v1/verify (type `email`, faux code ⇒ 403
//  `otp_expired`, comme GoTrue) et `grant_type=pkce` (le code rendu par
//  `autoriser(défi, email)` ne s'échange qu'avec le BON vérificateur).
//  Un compte à `null` n'a pas de mot de passe (créé avec Google / Discord).
//  5.460 (27 nov.) — `captcha: true` : la protection anti-robot ALLUMÉE, comme le vrai Supabase de VRM (MESURÉ le 27 nov. :
//  `POST /token?grant_type=password` et `POST /otp` sans jeton ⇒ 400 {"code":400,"error_code":"captcha_failed","msg":
//  "captcha protection: request disallowed (no captcha_token found)"} ; /verify n'est pas protégé). Un jeton accepté
//  commence par `jetonsPermis` (le faux Turnstile du banc) et ne sert qu'UNE fois (comme Turnstile). `formeReelle: true` :
//  les refus dans la forme de GoTrue d'aujourd'hui (`invalid_credentials`, `email_not_confirmed`). `nonConfirmes` : des
//  adresses dont le compte attend sa confirmation. `create_user: true` crée le compte (inscriptions ouvertes).
//  5.460 (revue du 29 nov.) — GET /auth/v1/user (les facteurs) ; `mfa: { email: '123456' }` : ce compte a une application
//  d'authentification VÉRIFIÉE (facteur `totp`), son jeton reste `aal1` jusqu'à POST factors/{id}/challenge puis /verify
//  avec CE code (⇒ une session `aal2`). `userKo: true` : /user répond 500 (« pas su »). `inscriptionLienSeul: true` :
//  le modèle « Confirm signup » sans {{ .Token }} — une inscription par code n'envoie qu'un LIEN (aucun code ne marche).
//  L'utilisateur rendu avec les jetons porte ses facteurs (`factors` omis s'il n'y en a pas, comme GoTrue) ; `sansUser: true` :
//  une réponse de jetons SANS utilisateur (l'extension lit alors GET /auth/v1/user).
// ════════════════════════════════════════════════════════════════════════════
function fauxGoTrue({ maintenant = () => Date.now(), retardMs = 0, comptes = { 'julien@exemple.fr': 'bon-mot-de-passe', 'google@exemple.fr': null }, codeOtp = '482913', captcha = false, jetonsPermis = 'jeton-banc-', formeReelle = false, nonConfirmes = [], mfa = {}, userKo = false, inscriptionLienSeul = false, sansUser = false } = {}) {
  const jetonsVus = new Set();
  const refusCaptcha = (corps) => {
    if (!captcha) return null;
    const t = corps && corps.gotrue_meta_security && corps.gotrue_meta_security.captcha_token;
    if (typeof t !== 'string' || !t.trim()) return { status: 400, body: { code: 400, error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (no captcha_token found)' } };
    if (!t.startsWith(jetonsPermis) || jetonsVus.has(t)) { jetonsVus.add(t); return { status: 400, body: { code: 400, error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (captcha verification process failed)' } }; }
    jetonsVus.add(t); return null;
  };
  let n = 0;
  const jetons = new Map();      // jeton → { famille, revoque, at, parent }
  const familles = new Map();    // famille → { actif, morte, uid, email }
  const j = { refresh: [], login: [], refus: [], otp: [], verify: [], pkce: [], corps: [], captchaRefus: 0, user: [], challenge: [], mfaVerify: [], liens: [] };
  const aal2 = new Set();         // familles passées en aal2
  const defis = new Map();        // challenge id → { facteur, famille }
  const codes = new Map();       // email → { code, at }
  const pkce = new Map();        // code d'autorisation → { defi, email }
  const neuf = (famille, parent) => { const t = 'rt-' + (++n) + '-' + Math.random().toString(36).slice(2, 8); jetons.set(t, { famille, revoque: false, at: maintenant(), parent }); familles.get(famille).actif = t; return t; };
  const acces = (f, fam) => { const p = { sub: f.uid, email: f.email, exp: Math.floor(maintenant() / 1000) + 3600, aal: fam && aal2.has(fam) ? 'aal2' : 'aal1', fam }; return 'e30.' + Buffer.from(JSON.stringify(p)).toString('base64url') + '.sig'; };
  // L'utilisateur rendu avec les jetons, comme GoTrue (chargé avec ses facteurs ; `factors` omis s'il n'y en a pas).
  const userDe = (f) => Object.assign({ id: f.uid, email: f.email }, f.email in mfa ? { factors: [{ id: 'fac-' + f.uid.slice(-4), factor_type: 'totp', status: 'verified', friendly_name: 'Téléphone' }, { id: 'fac-x', factor_type: 'totp', status: 'unverified' }] } : {});
  const session = (famille, rt) => { const f = familles.get(famille); const o = { access_token: acces(f, famille), refresh_token: rt, expires_in: 3600, token_type: 'bearer' }; if (!sansUser) o.user = userDe(f); return o; };
  const ouvrir = (email) => { const famille = 'fam-' + (familles.size + 1); familles.set(famille, { actif: null, morte: false, uid: '0000000a-0000-4000-8000-00000000000' + (familles.size % 10), email }); const rt = neuf(famille, null); return { famille, rt, corps: session(famille, rt) }; };
  async function token(url, corps) {
    if (retardMs) await new Promise((r) => setTimeout(r, retardMs));
    const g = new URL(url).searchParams.get('grant_type');
    if (g === 'password') {
      j.login.push({ email: corps.email, at: maintenant() });
      const rc = refusCaptcha(corps); if (rc) { j.captchaRefus++; return rc; }
      const mdp = comptes[String(corps.email || '').toLowerCase()];
      if (typeof mdp !== 'string' || mdp !== corps.password) return { status: 400, body: formeReelle ? { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } : { error: 'invalid_grant', error_description: 'Invalid login credentials' } };
      if (nonConfirmes.includes(String(corps.email || '').toLowerCase())) return { status: 400, body: { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' } };
      return { status: 200, body: ouvrir(String(corps.email).toLowerCase()).corps };
    }
    if (g === 'refresh_token') {
      const t = String(corps.refresh_token || '');
      j.refresh.push({ jeton: t, at: maintenant() });
      const x = jetons.get(t);
      if (!x) { j.refus.push('introuvable'); return { status: 400, body: { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' } }; }
      const f = familles.get(x.famille);
      if (f.morte) { j.refus.push('famille_morte'); return { status: 400, body: { error_code: 'refresh_token_already_used', msg: 'Invalid Refresh Token: Already Used' } }; }
      if (!x.revoque) { x.revoque = true; x.at = maintenant(); const rt = neuf(x.famille, t); return { status: 200, body: session(x.famille, rt) }; }
      const actif = jetons.get(f.actif);
      if ((actif && actif.parent === t) || maintenant() - x.at < 10000) return { status: 200, body: session(x.famille, f.actif) };
      f.morte = true; j.refus.push('deja_utilise');
      return { status: 400, body: { error_code: 'refresh_token_already_used', msg: 'Invalid Refresh Token: Already Used' } };
    }
    if (g === 'pkce') {
      j.pkce.push({ code: corps.auth_code, at: maintenant() });
      const x = pkce.get(String(corps.auth_code || ''));
      if (!x) return { status: 404, body: { error_code: 'flow_state_not_found', msg: 'invalid flow state, no valid flow state found' } };
      pkce.delete(String(corps.auth_code));
      const defi = require('crypto').createHash('sha256').update(String(corps.code_verifier || '')).digest('base64url');
      if (defi !== x.defi) return { status: 403, body: { error_code: 'bad_code_verifier', msg: 'code challenge does not match previously saved code verifier' } };
      const o = ouvrir(x.email).corps; o.user.created_at = new Date(maintenant() - 86400000).toISOString(); o.user.identities = [{ provider: 'google' }];
      return { status: 200, body: o };
    }
    return { status: 400, body: { error: 'unsupported_grant_type' } };
  }
  async function otp(corps) {
    const email = String(corps.email || '').toLowerCase();
    j.otp.push({ email, create_user: corps.create_user, at: maintenant() });
    const rc = refusCaptcha(corps); if (rc) { j.captchaRefus++; return rc; }
    const creation = corps.create_user === true && captcha && !(email in comptes);
    if (creation) comptes[email] = null;   // inscriptions ouvertes (forme réelle)
    if ((corps.create_user !== false && !(captcha && corps.create_user === true)) || !(email in comptes)) return { status: 422, body: { code: 422, error_code: 'otp_disabled', msg: 'Signups not allowed for otp' } };
    const avant = codes.get(email);
    if (avant && maintenant() - avant.at < 60000) return { status: 429, body: { code: 429, error_code: 'over_email_send_rate_limit', msg: `For security purposes, you can only request this after ${Math.ceil((60000 - (maintenant() - avant.at)) / 1000)} seconds.` } };
    // Le modèle « Confirm signup » sans {{ .Token }} : un LIEN seulement, aucun code utilisable.
    if (creation && inscriptionLienSeul) { j.liens.push(email); return { status: 200, body: {} }; }
    codes.set(email, { code: codeOtp, at: maintenant() });
    return { status: 200, body: {} };
  }
  async function verify(corps) {
    const email = String(corps.email || '').toLowerCase();
    j.verify.push({ email, type: corps.type, at: maintenant() });
    const c = codes.get(email);
    if (corps.type !== 'email' || !c || String(corps.token) !== c.code) return { status: 403, body: { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' } };
    codes.delete(email);
    return { status: 200, body: ouvrir(email).corps };
  }
  // Ce que ferait Supabase après Google : un code d'autorisation lié au défi.
  const autoriser = (defi, email = 'google@exemple.fr') => { const c = 'auth-' + (++n) + '-' + Math.random().toString(36).slice(2, 10); pkce.set(c, { defi, email }); return c; };
  const repondre = (status, body) => { const t = JSON.stringify(body); return { ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, json: async () => JSON.parse(t), text: async () => t }; };
  // Enveloppe le `fetch` d'un fond (`ctx.fetch`) : /auth/v1/token chez nous, le reste au banc.
  const brancher = (ctx) => {
    const avant = ctx.fetch;
    ctx.fetch = async (url, opts = {}) => {
      if (/\/auth\/v1\/(token\?|otp$|verify$)/.test(String(url))) {
        let c = {}; try { c = JSON.parse(opts.body || '{}'); } catch (_) {}
        j.corps.push(String(url) + ' ' + String(opts.body || ''));
        if (retardMs && /\/(otp|verify)$/.test(String(url))) await new Promise((ok) => setTimeout(ok, retardMs));   // comme /token
        const r = /\/otp$/.test(String(url)) ? await otp(c) : /\/verify$/.test(String(url)) ? await verify(c) : await token(String(url), c);
        return repondre(r.status, r.body);
      }
      if (/\/auth\/v1\/settings/.test(String(url))) return repondre(200, { external: { google: true, discord: true } });
      const auth = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || '').replace(/^Bearer /, '');
      const charge = (() => { try { return JSON.parse(Buffer.from(auth.split('.')[1] || '', 'base64url').toString()); } catch (_) { return null; } })();
      const famDe = () => (charge && charge.fam && familles.has(charge.fam) && !familles.get(charge.fam).morte ? charge.fam : null);
      if (/\/auth\/v1\/user$/.test(String(url))) {
        j.user.push({ at: maintenant(), aal: charge && charge.aal });
        if (userKo) return repondre(500, { msg: 'boom' });
        const fam = famDe(); if (!fam) return repondre(401, { msg: 'invalid JWT' });
        const f = familles.get(fam);
        return repondre(200, userDe(f));
      }
      const mf = /\/auth\/v1\/factors\/([^/]+)\/(challenge|verify)$/.exec(String(url));
      if (mf) {
        const fam = famDe(); if (!fam) return repondre(401, { msg: 'invalid JWT' });
        const f = familles.get(fam); const facteur = decodeURIComponent(mf[1]);
        if (!(f.email in mfa) || facteur !== 'fac-' + f.uid.slice(-4)) return repondre(404, { error_code: 'mfa_factor_not_found', msg: 'Factor not found' });
        let c = {}; try { c = JSON.parse(opts.body || '{}'); } catch (_) {}
        if (mf[2] === 'challenge') { const id = 'ch-' + (++n); defis.set(id, { facteur, fam }); j.challenge.push(id); return repondre(200, { id, type: 'totp', expires_at: Math.floor(maintenant() / 1000) + 300 }); }
        j.mfaVerify.push({ code: c.code, challenge: c.challenge_id });
        const d = defis.get(String(c.challenge_id || '')); defis.delete(String(c.challenge_id || ''));
        if (!d || d.fam !== fam) return repondre(422, { error_code: 'mfa_challenge_expired', msg: 'challenge not found' });
        if (String(c.code) !== String(mfa[f.email])) return repondre(422, { error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code entered' });
        aal2.add(fam);
        const rt = neuf(fam, null);
        return repondre(200, session(fam, rt));
      }
      return avant(url, opts);
    };
  };
  return { j, aal2, ouvrir, token, brancher, familles, jetons, codes, autoriser, otp, verify };
}
module.exports = { fauxGoTrue };
