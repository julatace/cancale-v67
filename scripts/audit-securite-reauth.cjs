// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « CHANGER SON MOT DE PASSE DEMANDE UN CODE » (17 déc., lot securite-reauth, O1)
//  Julien : « Améliore la sécurité de VRM. » Suite de securite-connexion (#2136, O1) :
//  Réglages → « Changer mon mot de passe » ne redemandait rien — une session volée
//  (ordinateur prêté, onglet resté ouvert, jeton copié) changeait le mot de passe
//  et gardait le compte. Désormais un CODE est envoyé à l'adresse du compte
//  (GoTrue `/reauthenticate`) et le mot de passe ne part qu'AVEC ce code (`nonce`).
//  Détail : docs/passation/2026-12-17-securite.md
//
//  R1. Le vrai `authReauthDemander` (App.jsx, exécuté dans un vm) : GET
//      /auth/v1/reauthenticate avec le jeton de la session ; refus dits, rien deviné.
//  R2. Le vrai `authSetPassword` : le code part en `nonce` ; sans code (lien « mot de
//      passe oublié »), le corps reste `{password}` ; code faux ⇒ phrase « code ».
//  R3. Le VRAI bloc `if (M === 'pw')` de Réglages, exécuté : 1er envoi ⇒ le code est
//      demandé et RIEN n'est changé ; 2e envoi ⇒ mot de passe + code ; code mal
//      formé ⇒ rien ne part ; demande refusée ⇒ pas d'étape « code ».
//  R4. Le champ du code est rendu (one-time-code), textes dans les 5 langues.
//  R5. `configurer-auth-production.mjs --securite` allume « Secure password change ».
//  R6. Le lien « mot de passe oublié » (Connexion.jsx) ne demande pas de code.
//
//  Mutations (§6.1, chacune ROUGE) :
//    --mutation=direct     Réglages change le mot de passe sans demander de code
//    --mutation=sansnonce  authSetPassword n'envoie plus le code
//    --mutation=route      la demande part ailleurs que /reauthenticate
//    --mutation=reglage    le script n'allume plus « Secure password change »
//    --mutation=format     un code mal formé part quand même
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const MUTATIONS = {
  direct: ['src/ecrans/Reglages.jsx', 'if (!acct.codeEnvoye) {', 'if (false) {'],
  sansnonce: ['src/App.jsx', 'body:JSON.stringify(nonce?{password,nonce:String(nonce)}:{password}),', 'body:JSON.stringify({password}),'],
  route: ['src/App.jsx', '/auth/v1/reauthenticate`', '/auth/v1/user`'],
  reglage: ['scripts/configurer-auth-production.mjs', '  security_update_password_require_reauthentication: true,', '  //'],
  format: ['src/ecrans/Reglages.jsx', "if (!/^\\d{6,10}$/.test(code))", 'if (false)'],
};
if (MUT && !MUTATIONS[MUT]) { console.error('mutation inconnue : ' + MUT); process.exit(2); }
function lire(rel) {
  let t = fs.readFileSync(path.join(RACINE, rel), 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === rel) { if (!t.includes(m[1])) { console.error(`mutation ${MUT} : texte introuvable dans ${rel}`); process.exit(2); } t = t.split(m[1]).join(m[2]); }
  return t;
}
function extraire(texte, nom) {
  const m = new RegExp(`\\nconst ${nom}\\s*=\\s*(?:async\\s*)?\\(`).exec(texte); if (!m) return null;
  const debut = m.index + 1; const fin = texte.indexOf('\n};', debut);
  return fin < 0 ? null : texte.slice(debut, fin + 3);
}
// Le bloc `if (M === 'pw') { … }` de Réglages : de sa ligne à la première ligne « } » de même retrait.
function blocPw(texte) {
  const lignes = texte.split('\n');
  const i = lignes.findIndex((l) => /^\s*if \(M === 'pw'\) \{\s*$/.test(l)); if (i < 0) return null;
  const retrait = lignes[i].match(/^\s*/)[0];
  const f = lignes.findIndex((l, k) => k > i && l === retrait + '}'); if (f < 0) return null;
  return lignes.slice(i + 1, f).join('\n');
}
const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps });

(async () => {
  const app = lire('src/App.jsx');
  console.log('── R1. authReauthDemander (vrai, vm)');
  const dem = extraire(app, 'authReauthDemander');
  dit(!!dem, 'authReauthDemander existe dans App.jsx');
  const ctxBase = (fetch) => ({
    AUTH: { session: { access_token: 'jeton-A', user: { id: 'A' } }, user: { id: 'A', email: 'a@exemple.test' } },
    SUPABASE_URL: 'https://base.invalid', SUPABASE_KEY: 'publique', fetch, AbortController, setTimeout, clearTimeout,
    tr: (k) => 'T:' + k, mapMailError: (m) => 'MAIL:' + m, erreurAuthLisible: (m) => 'LISIBLE:' + m, String, JSON, Promise,
  });
  // (19 déc.) La vraie règle du « after N seconds » (App.jsx), posée dans chaque vm.
  const delai = extraire(app, 'delaiDemandeEmail') || '';
  if (dem) {
    const vus = [];
    const c1 = ctxBase(async (u, o) => { vus.push({ u, o }); return rep(200, {}); }); vm.createContext(c1);
    const r1 = await vm.runInContext(delai + '\n' + dem + '\nauthReauthDemander();', c1);
    const a = vus[0] || { u: '', o: {} };
    dit(r1 && r1.ok === true && /\/auth\/v1\/reauthenticate$/.test(a.u) && String(a.o.method || 'GET') === 'GET' && a.o.headers && a.o.headers.Authorization === 'Bearer jeton-A',
      'GET /auth/v1/reauthenticate avec le jeton de la session', a.u);
    const c2 = ctxBase(async () => rep(429, { msg: 'For security purposes, you can only request this after 42 seconds.' })); vm.createContext(c2);
    const r2 = await vm.runInContext(delai + '\n' + dem + '\nauthReauthDemander();', c2);
    dit(r2 && r2.ok === false && /^MAIL:/.test(r2.error), 'trop tôt (429) ⇒ refus dit, jamais « envoyé »', JSON.stringify(r2));
    dit(r2 && r2.attente === 42, '… et le temps imposé (42 s) est rendu : « Renvoyer le code » reste grisé jusque-là', JSON.stringify(r2));
    const c3 = ctxBase(async () => { throw new Error('réseau'); }); vm.createContext(c3);
    const r3 = await vm.runInContext(delai + '\n' + dem + '\nauthReauthDemander();', c3);
    dit(r3 && r3.ok === false && r3.error === 'T:rt.mdp.reseau', 'réseau coupé ⇒ refus dit');
    const c4 = ctxBase(async () => rep(200, {})); c4.AUTH = { session: null }; vm.createContext(c4);
    const r4 = await vm.runInContext(delai + '\n' + dem + '\nauthReauthDemander();', c4);
    dit(r4 && r4.ok === false, 'sans session ⇒ rien ne part');
  }

  console.log('── R2. authSetPassword (vrai, vm) : le code part en `nonce`');
  const setp = extraire(app, 'authSetPassword');
  dit(!!setp, 'authSetPassword existe');
  if (setp) {
    const corps = [];
    const ok = async (u, o) => { corps.push(JSON.parse(o.body)); return rep(200, { id: 'A' }); };
    const c1 = ctxBase(ok); vm.createContext(c1);
    const r1 = await vm.runInContext(setp + '\nauthSetPassword("Nouveau12345", "123456");', c1);
    dit(r1 && r1.ok === true && corps[0] && corps[0].nonce === '123456' && corps[0].password === 'Nouveau12345', 'mot de passe + code envoyés ensemble', JSON.stringify(corps[0] || null));
    const c2 = ctxBase(ok); vm.createContext(c2);
    await vm.runInContext(setp + '\nauthSetPassword("Nouveau12345");', c2);
    dit(corps[1] && !('nonce' in corps[1]), 'sans code (lien « mot de passe oublié ») : `{password}` seul', JSON.stringify(corps[1] || null));
    const c3 = ctxBase(async () => rep(400, { error_code: 'reauthentication_not_valid', msg: 'Invalid nonce' })); vm.createContext(c3);
    const r3 = await vm.runInContext(setp + '\nauthSetPassword("Nouveau12345", "000000");', c3);
    dit(r3 && r3.ok === false && r3.error === 'T:reglages.mdp.codeFaux', 'code faux ⇒ « code faux ou périmé »', JSON.stringify(r3));
    const c4 = ctxBase(async () => rep(400, { error_code: 'reauthentication_needed', msg: 'Password update requires reauthentication' })); vm.createContext(c4);
    const r4 = await vm.runInContext(setp + '\nauthSetPassword("Nouveau12345");', c4);
    dit(r4 && r4.ok === false && r4.error === 'T:reglages.mdp.codeDemande', 'code exigé par Supabase ⇒ phrase claire, pas l\'anglais du serveur', JSON.stringify(r4));
  }

  console.log('── R3. Réglages : le vrai bloc « Changer mon mot de passe », exécuté');
  const rg = lire('src/ecrans/Reglages.jsx');
  const bloc = blocPw(rg);
  dit(!!bloc, 'bloc `if (M === \'pw\')` trouvé');
  dit(/import \{[^}]*\bauthReauthDemander\b[^}]*\} from '\.\.\/App\.jsx'/.test(rg) && /\bauthReauthDemander\b/.test(app.match(/\nexport \{[^}]*\}/g).join('')), 'authReauthDemander exporté par App.jsx et importé par Réglages');
  const jouer = async (acct, { demande = { ok: true }, change = { ok: true } } = {}) => {
    const j = { demande: 0, change: [], etat: { ...acct }, ferme: false, toast: null };
    const ctx = {
      acct: { ...acct }, AUTH: { user: { id: 'A', email: 'a@exemple.test' } }, MDP_MIN: 10, CLE_RAISON: { court: 'auth.err.court' },
      raisonMotDePasse: (p) => (String(p).length < 10 ? 'court' : null),
      setAcct: (f) => { j.etat = typeof f === 'function' ? f(j.etat) : f; },
      authReauthDemander: async () => { j.demande++; return demande; },
      authSetPassword: async (p, c) => { j.change.push([p, c]); return change; },
      close: () => { j.ferme = true; }, toast: (t) => { j.toast = t; }, tr: (k) => 'T:' + k, String,
    };
    vm.createContext(ctx);
    await vm.runInContext(`(async () => {${bloc}\n})()`, ctx);
    return j;
  };
  if (bloc) {
    const j1 = await jouer({ mode: 'pw', val: 'Nouveau12345' });
    dit(j1.demande === 1 && j1.change.length === 0 && j1.etat.codeEnvoye === true && !j1.ferme, '1er envoi : le code est demandé, le mot de passe n\'est PAS changé', JSON.stringify(j1));
    const j2 = await jouer({ mode: 'pw', val: 'Nouveau12345', codeEnvoye: true, code: '123456' });
    dit(j2.change.length === 1 && j2.change[0][1] === '123456' && j2.ferme && j2.demande === 0, '2e envoi : mot de passe + code, puis fermé', JSON.stringify(j2.change));
    const j3 = await jouer({ mode: 'pw', val: 'Nouveau12345', codeEnvoye: true, code: '12a' });
    dit(j3.change.length === 0 && j3.etat.err === 'T:reglages.mdp.codeFormat', 'code mal formé : rien ne part', JSON.stringify(j3.etat));
    const j4 = await jouer({ mode: 'pw', val: 'Nouveau12345' }, { demande: { ok: false, error: 'trop tôt' } });
    dit(j4.change.length === 0 && !j4.etat.codeEnvoye && j4.etat.err === 'trop tôt', 'demande refusée : pas d\'étape « code », la raison est dite', JSON.stringify(j4.etat));
    const j5 = await jouer({ mode: 'pw', val: 'court1', codeEnvoye: true, code: '123456' });
    dit(j5.change.length === 0 && j5.demande === 0, 'la règle du mot de passe passe toujours avant (rien ne part)');
    const j6 = await jouer({ mode: 'pw', val: 'Nouveau12345', codeEnvoye: true, code: '000000' }, { change: { ok: false, code: true, error: 'T:reglages.mdp.codeFaux' } });
    dit(!j6.ferme && j6.etat.err === 'T:reglages.mdp.codeFaux', 'code refusé par Supabase : la feuille reste ouverte et le dit');
  }

  console.log('── R4. Le champ du code et ses textes');
  dit(/data-mdp-code=""/.test(rg) && /autoComplete="one-time-code"/.test(rg) && /inputMode="numeric"/.test(rg), 'champ du code rendu (clavier chiffres, code proposé par l\'iPhone)');
  dit(/tr\('reglages\.mdp\.recevoirCode'\)/.test(rg), 'le bouton dit « Recevoir le code » avant l\'envoi');
  const cles = ['recevoirCode', 'codeEnvoye', 'codeChamp', 'codeFormat', 'codeFaux', 'codeDemande'];
  const manque = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}.js`); for (const k of cles) if (!new RegExp(`"reglages\\.mdp\\.${k}": "[^"]+"`).test(t)) manque.push(`${l}:${k}`); }
  dit(manque.length === 0, 'chaque texte dans les 5 langues', manque.join(', '));

  console.log('── R5. Supabase : « Secure password change » allumé par le script');
  const cfg = lire('scripts/configurer-auth-production.mjs');
  const bloc5 = (cfg.match(/export const REGLAGES_SECURITE = \{[\s\S]*?\n\};/) || [''])[0];
  dit(/\n\s*security_update_password_require_reauthentication:\s*true,/.test(bloc5), 'security_update_password_require_reauthentication: true dans REGLAGES_SECURITE');

  console.log('── R6. Le lien « mot de passe oublié » ne demande pas de code');
  const cx = lire('src/ecrans/Connexion.jsx');
  dit(/await authSetPassword\(pw\)/.test(cx) && !/authReauthDemander/.test(cx), 'Connexion.jsx : authSetPassword(pw) sans code (session neuve du lien)');

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
