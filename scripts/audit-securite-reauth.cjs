// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « CHANGER SON MOT DE PASSE : LE CODE PAR E-MAIL » (16 déc., lot securite-reauth)
//  Détail : docs/passation/2026-12-16-securite-connexion.md (§ O1).
//
//  A. src/auth/reauth.js EXÉCUTÉ contre un faux GoTrue (« Secure password change » allumé) :
//     session récente ⇒ fait sans code ; session de plus de 24 h ⇒ le code est envoyé UNE fois,
//     le mot de passe part avec `nonce` ; code faux ⇒ on reste sur le code, aucun nouvel envoi ;
//     code mal formé ⇒ rien ne part ; « Renvoyer » trop tôt ⇒ l'attente de Supabase.
//  B. Le vrai `authSetPassword` et le vrai `authEnvoyerCodeReauth` d'App.jsx (vm, faux fetch) :
//     `nonce` dans le corps seulement s'il est donné ; `reauthentication_needed` ⇒ `reauth` ;
//     `reauthentication_not_valid` ⇒ `codeFaux` ; `GET /reauthenticate` avec le jeton du vendeur ;
//     « after 42 seconds » ⇒ attente 42.
//  C. Réglages → « Changer mon mot de passe » passe par `changerMotDePasse` et montre le champ du
//     code (`data-code-reauth`, le crochet que les 6 cases remplaceront).
//  D. Le script des réglages Supabase n'allume « Secure password change » que parce que A–C tiennent.
//
//  Mutations (chacune ROUGE) :
//    --mutation=sansnonce   le code tapé n'est pas envoyé à Supabase
//    --mutation=boucle      un code faux redemande un envoi (spam de la boîte)
//    --mutation=classe      `reauthentication_needed` n'est plus reconnu
//    --mutation=feuille     Réglages appelle encore authSetPassword sans l'étape du code
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const MUTATIONS = {
  sansnonce: ['src/App.jsx', 'body:JSON.stringify(nonce?{password,nonce:String(nonce)}:{password}),', 'body:JSON.stringify({password}),'],
  boucle: ['src/auth/reauth.js', '    if (nonce) return { etape: \'code\', faux: true };\n', ''],
  classe: ['src/auth/reauth.js', "if (code === 'reauthentication_needed' || /requires reauthentication/i.test(msg)) return 'reauth';", ''],
  feuille: ['src/ecrans/Reglages.jsx', "const etape = await changerMotDePasse({ put: authSetPassword, envoyerCode: authEnvoyerCodeReauth }, { password: acct.val, code: acct.etape === 'code' ? acct.code : null });", "const etape = (await authSetPassword(acct.val)).ok ? { etape: 'fait' } : { etape: 'erreur' };"],
};
if (MUT && !MUTATIONS[MUT]) { console.error('mutation inconnue : ' + MUT); process.exit(2); }
function lire(rel) {
  let t = fs.readFileSync(path.join(RACINE, rel), 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === rel) { if (!t.includes(m[1])) { console.error(`mutation ${MUT} introuvable`); process.exit(2); } t = t.replace(m[1], m[2]); }
  return t;
}
const existe = (rel) => fs.existsSync(path.join(RACINE, rel));
const TMP = [];
async function importer(rel) {
  if (!existe(rel)) return null;
  const src = path.join(RACINE, rel);
  const dest = path.join(path.dirname(src), `.audit-reauth-${process.pid}-${path.basename(rel)}`);
  fs.writeFileSync(dest, lire(rel)); TMP.push(dest);
  try { return await import(pathToFileURL(dest).href); } catch (e) { console.log('    (import impossible : ' + e.message + ')'); return null; }
}
process.on('exit', () => { for (const f of TMP) { try { fs.unlinkSync(f); } catch (_) {} } });
function extraire(texte, nom) {
  const m = new RegExp(`\\nconst ${nom}\\s*=\\s*async\\s*\\(`).exec(texte); if (!m) return null;
  const fin = texte.indexOf('\n};', m.index + 1);
  return fin < 0 ? null : texte.slice(m.index + 1, fin + 3);
}

// Un faux GoTrue, « Secure password change » allumé : la session a `age` heures ; un seul code valable.
function fauxGotrue({ age = 30 } = {}) {
  const st = { code: null, envois: 0, puts: [], mdp: null, dernierEnvoi: -1e12, maintenant: 0 };
  st.put = async (password, nonce) => {
    st.puts.push({ password, nonce });
    if (age >= 24) {
      if (!nonce) return { ok: false, reauth: true };
      if (nonce !== st.code) return { ok: false, codeFaux: true };
      st.code = null;   // un code ne sert qu'une fois
    }
    st.mdp = password; return { ok: true };
  };
  st.envoyerCode = async () => {
    if (st.maintenant - st.dernierEnvoi < 60) return { ok: false, attente: 60 - (st.maintenant - st.dernierEnvoi) };
    st.envois++; st.dernierEnvoi = st.maintenant; st.code = String(100000 + st.envois * 7919).slice(0, 6); return { ok: true };
  };
  return st;
}

(async () => {
  console.log('── A. Le parcours (src/auth/reauth.js exécuté contre un faux GoTrue)');
  const R = await importer('src/auth/reauth.js');
  dit(!!R && typeof R.changerMotDePasse === 'function', 'src/auth/reauth.js existe');
  if (R) {
    const f1 = fauxGotrue({ age: 2 });
    const a1 = await R.changerMotDePasse(f1, { password: 'cancale2026' });
    dit(a1.etape === 'fait' && f1.envois === 0 && f1.mdp === 'cancale2026', 'session récente : changé tout de suite, aucun code', JSON.stringify(a1));

    const f = fauxGotrue({ age: 30 });
    const b1 = await R.changerMotDePasse(f, { password: 'cancale2026' });
    dit(b1.etape === 'code' && b1.envoye === true && f.envois === 1 && f.mdp === null, 'session de plus de 24 h : le code part UNE fois, rien n\'est changé', JSON.stringify(b1));
    const b2 = await R.changerMotDePasse(f, { password: 'cancale2026', code: '000000' });
    dit(b2.etape === 'code' && b2.faux === true && f.envois === 1 && f.mdp === null, 'code faux : on reste sur le code, AUCUN nouvel envoi', `${JSON.stringify(b2)} envois=${f.envois}`);
    const avant = f.puts.length;
    const b3 = await R.changerMotDePasse(f, { password: 'cancale2026', code: '12ab' });
    dit(b3.etape === 'code' && b3.faux === true && f.puts.length === avant, 'code mal formé : rien ne part à Supabase');
    const b4 = await R.changerMotDePasse(f, { password: 'cancale2026', code: ' ' + f.code.slice(0, 3) + ' ' + f.code.slice(3) });
    const dernier = f.puts[f.puts.length - 1] || {};
    dit(b4.etape === 'fait' && f.mdp === 'cancale2026' && /^\d{6}$/.test(String(dernier.nonce)), 'le bon code (même tapé « 123 456 ») : le mot de passe part avec `nonce` et change', JSON.stringify(b4));
    f.maintenant = 10;
    const r1 = await R.renvoyerCode(f);
    dit(r1.etape === 'code' && r1.attente === 50 && f.envois === 1, '« Renvoyer » 10 s après : l\'attente de Supabase (50 s), aucun envoi', JSON.stringify(r1));
    f.maintenant = 75;
    const r2 = await R.renvoyerCode(f);
    dit(r2.etape === 'code' && r2.envoye === true && f.envois === 2, '« Renvoyer » après 60 s : un nouveau code', JSON.stringify(r2));
    { let envois = 0; const x = await R.changerMotDePasse({ put: async () => ({ ok: false, reauth: true }), envoyerCode: async () => { envois++; return { ok: true }; } }, { password: 'cancale2026', code: '123456' });
      dit(x.etape === 'code' && x.faux === true && envois === 0, 'un code tapé que Supabase ne prend pas : « code faux », jamais un nouvel envoi en boucle', `envois=${envois}`); }
    const e = await R.changerMotDePasse({ put: async () => ({ ok: false, error: 'trop faible' }), envoyerCode: async () => ({ ok: true }) }, { password: 'x' });
    dit(e.etape === 'erreur' && e.error === 'trop faible', 'une autre erreur de Supabase est dite telle quelle (jamais « envoyez un code »)');
    // Les vraies formes de GoTrue.
    dit(R.classerReponseMdp(400, { code: 400, error_code: 'reauthentication_needed', msg: 'Password update requires reauthentication' }) === 'reauth', 'GoTrue `reauthentication_needed` ⇒ demander le code');
    dit(R.classerReponseMdp(400, { code: 400, error_code: 'reauthentication_not_valid', msg: 'Requires a valid nonce' }) === 'codeFaux', 'GoTrue `reauthentication_not_valid` ⇒ code faux');
    dit(R.classerReponseMdp(200, { id: 'u' }) === 'ok' && R.classerReponseMdp(422, { error_code: 'weak_password' }) === 'autre', '200 ⇒ ok ; mot de passe faible ⇒ autre');
  }

  console.log('── B. Le vrai authSetPassword / authEnvoyerCodeReauth (App.jsx, vm, faux fetch)');
  const app = lire('src/App.jsx');
  const setPw = extraire(app, 'authSetPassword'), envoi = extraire(app, 'authEnvoyerCodeReauth');
  dit(!!setPw && !!envoi, 'authSetPassword et authEnvoyerCodeReauth trouvés');
  if (setPw && envoi && R) {
    const jouer = async (code, args, reponse) => {
      const vus = [];
      const ctx = {
        AUTH: { session: { access_token: 'jeton-A', user: { id: 'u-1' } } }, SUPABASE_URL: 'https://base.invalid', SUPABASE_KEY: 'publique',
        AbortController, AbortSignal, setTimeout, clearTimeout, tr: (k, p) => k + (p && p.n != null ? ':' + p.n : ''),
        erreurAuthLisible: (m) => 'LISIBLE:' + m, classerReponseMdp: R.classerReponseMdp,
        delaiDemandeEmail: (e) => { const m = /after\s+(\d+)\s*seconds?/i.exec(String(e || '')); return m ? Number(m[1]) : null; },
        fetch: async (u, o) => { vus.push({ u, o }); return { ok: reponse.status < 300, status: reponse.status, json: async () => reponse.json }; },
      };
      vm.createContext(ctx);
      const r = await vm.runInContext(`${setPw}\n${envoi}\n${code}(${args.map((x) => JSON.stringify(x)).join(',')});`, ctx);
      return { r, vus };
    };
    const p1 = await jouer('authSetPassword', ['cancale2026', '482913'], { status: 200, json: { id: 'u-1' } });
    const corps1 = JSON.parse((p1.vus[0] && p1.vus[0].o.body) || '{}');
    dit(p1.r.ok === true && corps1.nonce === '482913' && corps1.password === 'cancale2026' && p1.vus[0].o.method === 'PUT', 'avec code : PUT /user { password, nonce }', JSON.stringify(corps1));
    const p2 = await jouer('authSetPassword', ['cancale2026'], { status: 200, json: { id: 'u-1' } });
    dit(!('nonce' in JSON.parse(p2.vus[0].o.body)), 'sans code : aucun `nonce` dans le corps');
    const p3 = await jouer('authSetPassword', ['cancale2026'], { status: 400, json: { code: 400, error_code: 'reauthentication_needed', msg: 'Password update requires reauthentication' } });
    dit(p3.r.ok === false && p3.r.reauth === true, 'refus « reauthentication_needed » ⇒ `reauth`', JSON.stringify(p3.r));
    const p4 = await jouer('authSetPassword', ['cancale2026', '000000'], { status: 400, json: { code: 400, error_code: 'reauthentication_not_valid', msg: 'Requires a valid nonce' } });
    dit(p4.r.ok === false && p4.r.codeFaux === true, 'refus « reauthentication_not_valid » ⇒ `codeFaux`', JSON.stringify(p4.r));
    const e1 = await jouer('authEnvoyerCodeReauth', [], { status: 200, json: {} });
    dit(e1.r.ok === true && /\/auth\/v1\/reauthenticate$/.test(e1.vus[0].u) && e1.vus[0].o.headers.Authorization === 'Bearer jeton-A', 'GET /reauthenticate avec le jeton du vendeur (l\'adresse vient du COMPTE, jamais d\'ici)', e1.vus[0] && e1.vus[0].u);
    const e2 = await jouer('authEnvoyerCodeReauth', [], { status: 429, json: { code: 429, error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 42 seconds.' } });
    dit(e2.r.ok === false && e2.r.attente === 42, 'trop tôt ⇒ attente 42 s (le bouton le dit)', JSON.stringify(e2.r));
  }

  console.log('── C. Réglages → « Changer mon mot de passe »');
  const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  const bloc = (rg.match(/if \(M === 'pw'\) \{[\s\S]*?\n      \}\n/) || [''])[0];
  dit(/changerMotDePasse\(\{ put: authSetPassword, envoyerCode: authEnvoyerCodeReauth \}/.test(bloc) && /etape: 'code'|etape:'code'/.test(bloc), 'le changement passe par changerMotDePasse et sait passer à l\'étape « code »');
  dit(/data-code-reauth=""/.test(rg) && /autoComplete="one-time-code"/.test(rg) && /inputMode="numeric"/.test(rg), 'le champ du code : `data-code-reauth`, chiffres, code à usage unique');
  dit(/data-reauth-renvoyer=/.test(rg) && /disabled=\{!!acct\.busy\|\|resteCode>0\}/.test(rg), '« Renvoyer le code » grisé pendant l\'attente');
  dit(/raisonMotDePasse\(acct\.val/.test(bloc), 'la règle du mot de passe (10 signes) passe AVANT tout envoi de code');

  console.log('── D. Le réglage Supabase suit l\'app');
  const C = await importer('scripts/configurer-auth-production.mjs');
  dit(!!C && C.REGLAGES_SECURITE.security_update_password_require_reauthentication === true, '« Secure password change » allumé par --securite');

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
