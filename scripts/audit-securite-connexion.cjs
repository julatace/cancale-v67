// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « SÉCURITÉ DE LA CONNEXION » (16 décembre, lot securite-connexion)
//  Julien : « que ça ne soit pas craquable, pas de bot ; même pour la connexion
//  et les mots de passe, qu'on ne puisse pas hacker VRM ».
//  Détail : docs/passation/2026-12-16-securite-connexion.md
//
//  A. LA règle du mot de passe (src/auth/regleMotDePasse.js) est EXÉCUTÉE :
//     10 signes au moins, lettres ET chiffres, pas un des plus courants, pas
//     l'adresse e-mail, 72 octets au plus (limite de bcrypt chez Supabase).
//  B. Chaque écran qui POSE un mot de passe l'applique (inscription et nouveau
//     mot de passe, Réglages → Changer mon mot de passe) : plus aucun « 8 ».
//  C. La copie de la page de récupération (public/recuperation.js) rend la
//     MÊME réponse que la règle sur 40 essais.
//  D. « Se déconnecter » ferme AUSSI la session chez Supabase : le vrai
//     `authSignOut` d'App.jsx est exécuté dans un `vm` ; `logout?scope=local`
//     part, avec le jeton, AVANT que la session locale soit effacée.
//  E. « Recevoir un lien de connexion » ne dit pas si l'adresse a un compte :
//     le vrai `authMagicLink` (écran de connexion) est exécuté contre les
//     réponses de GoTrue (compte inconnu ⇒ même réponse qu'un envoi réussi ;
//     trop de demandes et anti-robot restent dits).
//  F. Les réglages Supabase écrits par `configurer-auth-production.mjs
//     --securite` disent la même chose que l'écran (10 signes, code à 6
//     chiffres de 15 min au plus, confirmation obligatoire, rotation des
//     jetons) et n'allument JAMAIS l'anti-robot sans sa clé déjà posée.
//  G. L'anti-robot couvre les six portes de GoTrue (inscription, mot de
//     passe, code, lien, oubli, renvoi) — `routeProtegee` exécutée.
//
//  Mutations (§6.1 : chacune doit faire passer l'audit au ROUGE) :
//    --mutation=min8       la règle revient à 8 signes
//    --mutation=courants   la liste des mots de passe courants est vidée
//    --mutation=reglages   Réglages revient à son « 8 caractères » écrit à la main
//    --mutation=copie      la page de récupération garde son ancienne règle
//    --mutation=logout     « Se déconnecter » n'appelle plus Supabase
//    --mutation=apres      l'appel à Supabase part APRÈS l'effacement local (sans jeton)
//    --mutation=lien       le lien de connexion redit « compte inconnu »
//    --mutation=otp1h      le code de l'e-mail revient à 1 h
//    --mutation=captcha    l'API allume l'anti-robot sans clé posée
//    --mutation=recover    l'oubli de mot de passe n'est plus protégé par l'anti-robot
//    --mutation=connexion8 la règle s'applique aussi à la CONNEXION (un ancien mot de passe de 8 signes refusé)
//    --mutation=soumission la soumission applique la règle quel que soit l'écran
//
//  H. (demande du 16 déc.) Un vendeur dont le mot de passe a 8 ou 9 signes (créé avant) se CONNECTE
//     toujours : la règle ne vaut qu'à la création ou au changement, jamais à la connexion. Le vrai
//     `authSignIn` est exécuté (vm) avec « abcd1234 » : la demande part telle quelle à Supabase ; et la
//     soumission de l'écran ne juge le mot de passe qu'en inscription et nouveau mot de passe.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const sansCommentaires = (t) => t
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Les mutations s'appliquent AU TEXTE lu : le fichier sur disque n'est jamais touché.
const MUTATIONS = {
  min8: ['src/auth/regleMotDePasse.js', 'export const MDP_MIN = 10;', 'export const MDP_MIN = 8;'],
  courants: ['src/auth/regleMotDePasse.js', "const TROP_COURANTS = new Set([", "const TROP_COURANTS = new Set([]); const _x = (["],
  reglages: ['src/ecrans/Reglages.jsx', "{ const raison = raisonMotDePasse(acct.val, (AUTH.user && AUTH.user.email) || ''); if (raison) { setAcct(a=>({...a,busy:false,err:tr(CLE_RAISON[raison], { n: MDP_MIN })})); return; } }", "if (acct.val.length < 8) { setAcct(a=>({...a,busy:false,err:'8 caractères minimum.'})); return; }"],
  copie: ['public/recuperation.js', 'export const motDePasseValide=(p,email=\'\')=>motDePasseValideRegle(p,email);', "export const motDePasseValide=p=>typeof p==='string'&&p.length>=8&&p.length<=128&&/[\\p{L}]/u.test(p)&&/[\\p{N}]/u.test(p);"],
  logout: ['src/App.jsx', 'if (jeton && !dejaFermee) fermerCetteSession({', 'if (false) fermerCetteSession({'],
  // (28 déc.) l'appareil abonné quitte d'abord les notifications : la fermeture DOIT suivre
  suite: ['src/App.jsx', '.then(fermer, fermer)', ''],
  apres: ['src/App.jsx', "else fermer(); } catch (_) {}\n", "else tard = fermer; } catch (_) {}\n"],
  evenement: ['src/App.jsx', 'const dejaFermee = !!(opts && opts.sessionDejaFermee === true);', 'const dejaFermee = !!opts;'],
  partout2: ['src/ecrans/Reglages.jsx', 'authSignOut({ sessionDejaFermee: true })', 'authSignOut()'],
  lien: ['src/ecrans/Connexion.jsx', 'if (!r.ok && !r.captcha && compteInconnuOtp(r)) return { ok: true };', ''],
  otp1h: ['scripts/configurer-auth-production.mjs', 'mailer_otp_exp: 900,', 'mailer_otp_exp: 3600,'],
  captcha: ['scripts/configurer-auth-production.mjs', "if (!(avant && avant.security_captcha_enabled === true)) { delete r.security_captcha_enabled; delete r.security_captcha_provider; }", ''],
  connexion8: ['src/ecrans/Connexion.jsx', "const authSignIn  = async (email, password) => {\n", "const authSignIn  = async (email, password) => {\n  if (raisonMotDePasse(password)) return { ok: false, error: 'court' };\n"],
  soumission: ['src/ecrans/Connexion.jsx', "if (mode === 'up' || mode === 'newpw') { const raison = raisonMotDePasse(", "if (true) { const raison = raisonMotDePasse("],
  casechiffres: ['src/auth/regleMotDePasse.js', "{ id: 'lettres-chiffres', cle: 'auth.regles.lettresChiffres', ok: lettresEtChiffres },", "{ id: 'lettres-chiffres', cle: 'auth.regles.lettresChiffres', ok: (p) => /[\\p{L}]/u.test(p) },"],
  recover: ['src/captcha.js', "['signup', 'otp', 'magiclink', 'recover', 'resend']", "['signup', 'otp', 'magiclink', 'resend']"],
};
if (MUT && !MUTATIONS[MUT]) { console.error('mutation inconnue : ' + MUT); process.exit(2); }
// `apres` : l'appel est retiré du début et remis après l'effacement (session déjà vide).
function lire(rel) {
  let t = fs.readFileSync(path.join(RACINE, rel), 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === rel) {
    if (!t.includes(m[1])) { console.error(`mutation ${MUT} : texte introuvable dans ${rel}`); process.exit(2); }
    t = t.replace(m[1], m[2]);
    if (MUT === 'apres') t = t.replace('  writeSession(null); wipeLocalData();\n', '  writeSession(null); wipeLocalData();\n  try { tard(); } catch (_) {}\n').replace('let depart = null;', 'let depart = null, tard = null;');
  }
  return t;
}
const existe = (rel) => fs.existsSync(path.join(RACINE, rel));
// Un module ESM lu (avec sa mutation) puis importé depuis un fichier temporaire à côté de l'original
// (ses imports relatifs restent justes).
const TMP = [];
async function importer(rel) {
  if (!existe(rel)) return null;
  const src = path.join(RACINE, rel);
  const dest = path.join(path.dirname(src), `.audit-secu-${process.pid}-${path.basename(rel)}`);
  fs.writeFileSync(dest, lire(rel)); TMP.push(dest);
  try { return await import(pathToFileURL(dest).href + '?t=' + Date.now()); } catch (e) { console.log('    (import impossible : ' + e.message.split('\n')[0] + ')'); return null; }
}
process.on('exit', () => { for (const f of TMP) { try { fs.unlinkSync(f); } catch (_) {} } });

// Une fonction `const nom = (async )?(...) => {` … `};` (fin à la première ligne `};` de colonne 0).
function extraire(texte, nom) {
  const re = new RegExp(`\\nconst ${nom}\\s*=\\s*(?:async\\s*)?\\(`);
  const m = re.exec(texte); if (!m) return null;
  const debut = m.index + 1; const fin = texte.indexOf('\n};', debut);
  return fin < 0 ? null : texte.slice(debut, fin + 3);
}

(async () => {
  console.log('── A. La règle du mot de passe, exécutée');
  const R = await importer('src/auth/regleMotDePasse.js');
  dit(!!R && typeof R.raisonMotDePasse === 'function', 'src/auth/regleMotDePasse.js existe et rend une raison');
  const raison = (p, e) => (R ? R.raisonMotDePasse(p, e) : 'absente');
  if (R) {
    dit(R.MDP_MIN >= 10, `au moins 10 signes (MDP_MIN = ${R.MDP_MIN})`);
    dit(raison('abcd12345') === 'court', '9 signes refusés', raison('abcd12345'));
    dit(raison('cancale2026') === null, '« cancale2026 » (11 signes, lettres et chiffres) accepté', String(raison('cancale2026')));
    dit(raison('abcdefghijkl') === 'melange', 'lettres seules refusées', raison('abcdefghijkl'));
    dit(raison('123456789012') === 'melange', 'chiffres seuls refusés', raison('123456789012'));
    dit(raison('azerty1234') === 'courant' && raison('Password123') === 'courant', 'les mots de passe les plus courants refusés (sans casse)', `${raison('azerty1234')} / ${raison('Password123')}`);
    dit(raison('julien.cancale35x', 'Julien.Cancale@exemple.fr') === 'adresse', 'un mot de passe qui contient l\'adresse e-mail refusé', String(raison('julien.cancale35x', 'Julien.Cancale@exemple.fr')));
    dit(raison('a1'.repeat(37)) === 'long', '74 signes refusés (bcrypt lit 72 octets)', String(raison('a1'.repeat(37))));
    dit(raison('é1'.repeat(25)) === 'long', '75 octets en lettres accentuées refusés', String(raison('é1'.repeat(25))));
  }

  console.log('── B. Chaque écran qui pose un mot de passe applique LA règle');
  const cx = sansCommentaires(lire('src/ecrans/Connexion.jsx'));
  const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  const soumission = (cx.match(/const submit = async[\s\S]*?\n  };/) || [''])[0];
  dit(/raisonMotDePasse\(pw,/.test(soumission) && /mode === 'up' \|\| mode === 'newpw'/.test(soumission), 'connexion : inscription et nouveau mot de passe passent par raisonMotDePasse');
  dit(!/pw\.length\s*(<|>=)\s*8\b/.test(cx), 'connexion : aucun « 8 » écrit à la main');
  // (16 déc.) Les conditions affichées sous le champ viennent du fichier de la règle (REGLES_AFFICHEES) :
  // le texte (« N caractères minimum », « Lettres et chiffres ») et la coche ne peuvent pas diverger d'elle.
  dit(/REGLES_AFFICHEES\.map\(\s*r\s*=>\s*<li[^>]*data-valide=\{r\.ok\(pw\)\}[^>]*>\{tr\(r\.cle, \{ n: MDP_MIN \}\)\}/.test(cx) && !/auth\.regles\.melange/.test(cx),
    'connexion : les cases affichées sont REGLES_AFFICHEES (texte et coche tirés de la règle)');
  if (R && Array.isArray(R.REGLES_AFFICHEES)) {
    const ess = ['abcd12345', 'abcdefghijkl', '123456789012', 'cancale2026', 'a1', 'ç1ç1ç1ç1ç1', 'Abcdefgh1!', '', 'Zz9Zz9Zz9Z', 'chien-chat-42', 'abcdefghi1', 'abcdefghij'];
    const ecarts = ess.filter((p) => { const toutes = R.REGLES_AFFICHEES.every((r) => r.ok(p)); const rs = R.raisonMotDePasse(p); return toutes === (rs === 'court' || rs === 'melange'); });
    dit(ecarts.length === 0, 'les cases cochées disent exactement « longueur + lettres et chiffres » de raisonMotDePasse', ecarts.map((p) => JSON.stringify(p)).join(', '));
    const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => [l, lire(`src/i18n/langues/${l}.js`)]);
    const manque = []; for (const r of R.REGLES_AFFICHEES) for (const [l, t] of langues) if (!new RegExp(`"${r.cle.replace(/\./g, '\\.')}": "[^"]+"`).test(t)) manque.push(`${l}:${r.cle}`);
    dit(manque.length === 0, 'chaque case a son texte dans les 5 langues', manque.join(', '));
    const frL = (langues[0][1].match(/"auth\.regles\.lettresChiffres": "([^"]*)"/) || [])[1] || '';
    dit(R.REGLES_AFFICHEES.some((r) => r.cle === 'auth.regles.lettresChiffres') && /lettres/i.test(frL) && /chiffres/i.test(frL) && !langues.some(([, t]) => /"auth\.regles\.melange"/.test(t)),
      'la 2e case dit « Lettres et chiffres » (plus « Mélange de caractères »)', frL);
  } else dit(false, 'REGLES_AFFICHEES exportée par la règle');
  const changer = (rg.match(/if \(M === 'pw'\) \{[\s\S]*?authSetPassword/) || [''])[0];
  dit(/raisonMotDePasse\(acct\.val/.test(changer), 'Réglages → Changer mon mot de passe passe par raisonMotDePasse');
  dit(!/acct\.val\.length\s*<\s*8/.test(rg), 'Réglages : aucun « 8 » écrit à la main');
  dit(/data-mdp-aide=\{MDP_MIN\}/.test(rg) && !/>\s*8 caractères/.test(rg), 'Réglages : la phrase d\'aide dit MDP_MIN, plus « 8 caractères »');
  { const fr = lire('src/i18n/langues/fr.js'); const ph = (fr.match(/"auth\.champ\.nouveauMdpPlaceholder": "([^"]*)"/) || [])[1] || '';
    dit(ph.includes('{n}') && /nouveauMdpPlaceholder', \{ n: MDP_MIN \}/.test(cx), 'connexion : « Nouveau mot de passe (N caractères min.) » suit MDP_MIN', ph); }

  console.log('── C. La page de récupération dit la même chose');
  const Rec = await importer('public/recuperation.js');
  const essais = ['abcd1234', 'abcd12345', 'cancale2026', 'Cancale2026', 'azerty1234', 'AZERTY1234', 'password123', 'abcdefghijkl', '123456789012',
    'motdepasse1', 'Un-mot-de-passe-long-42!', 'motdepasse42', 'Abcdefgh1!', 'a1'.repeat(36), 'a1'.repeat(37), 'é1'.repeat(25), 'é1'.repeat(18), '', ' ', 'aaaaaaaaa1',
    'jordan1234', 'Secret1234', 'NouveauSecret123', 'MonNouveau123', 'x9'.repeat(5), 'ç1ç1ç1ç1ç1', '1111111111', 'Ab1', 'vinted1234', 'nike123456',
    'Zz9Zz9Zz9Z', 'bonjour1234', 'chien-chat-42', 'loulou1234', 'Qwerty1234', 'qwertyuiop1', 'jordan12345x', 'marseille13', '0x4AAAA12345', 'vrmcenter1'];
  if (Rec && R) {
    const ecarts = essais.filter((p) => Rec.motDePasseValide(p) !== R.motDePasseValide(p));
    dit(ecarts.length === 0, `40 essais : même réponse que la règle`, ecarts.slice(0, 4).map((p) => JSON.stringify(p)).join(', '));
    dit(Rec.motDePasseValide('julien.cancale35x', 'julien.cancale@exemple.fr') === false, 'récupération : l\'adresse du compte refusée dans le mot de passe');
  } else dit(false, 'page de récupération ou règle importable');
  const html = existe('public/recuperation.html') ? lire('public/recuperation.html') : '';
  dit(/id="password"[^>]*minlength="10"/.test(html), 'récupération : le champ demande 10 signes au navigateur');

  console.log('── D. « Se déconnecter » ferme aussi la session chez Supabase (vrai authSignOut, vm)');
  const SC = await importer('src/securiteCompte.js');
  dit(!!SC && typeof SC.fermerCetteSession === 'function', 'fermerCetteSession existe (src/securiteCompte.js)');
  if (SC && SC.fermerCetteSession) {
    const vus = [];
    const ff = (statut) => async (u, o) => { vus.push({ u, o }); if (statut === 'jette') throw new Error('réseau'); return { status: statut }; };
    const r1 = await SC.fermerCetteSession({ fetch: ff(204), url: 'https://base.invalid', apikey: 'publique', jeton: 'jeton-A' });
    const a = vus[0] || { u: '', o: {} };
    dit(r1 === 'ok' && /\/auth\/v1\/logout\?scope=local$/.test(a.u) && a.o.method === 'POST' && a.o.headers.Authorization === 'Bearer jeton-A' && a.o.keepalive === true,
      'POST logout?scope=local, jeton du vendeur, keepalive (part même si la page se recharge)', `${r1} ${a.u}`);
    dit(await SC.fermerCetteSession({ fetch: ff('jette'), url: 'x', apikey: 'k', jeton: 'j' }) === 'injoignable', 'réseau coupé ⇒ « injoignable », rien ne jette');
    dit(await SC.fermerCetteSession({ fetch: ff(204), url: 'x', apikey: 'k', jeton: '' }) === 'refuse', 'sans jeton ⇒ rien ne part');
  }
  const app = lire('src/App.jsx');
  const corps = extraire(app, 'authSignOut');
  dit(!!corps, 'authSignOut trouvé dans App.jsx');
  if (corps) {
    const journal = [];
    const ctx = {
      AUTH: { user: { id: 'A', email: 'a@exemple.test' }, session: { access_token: 'jeton-A', refresh_token: 'r-A' } },
      SUPABASE_URL: 'https://base.invalid', SUPABASE_KEY: 'publique',
      fermerCetteSession: (o) => { journal.push(['supabase', o.jeton, o.url]); return Promise.resolve('ok'); },
      fetch: () => Promise.resolve({ status: 204 }),
      writeSession: (s) => { journal.push(['locale', s]); if (s === null) ctx.AUTH.session = null; },
      wipeLocalData: () => journal.push(['vide']),
      viderNombresAnnonces: () => {}, deconnecterExtension: () => {}, deconnecterExtensionAncienne: () => {},
      extSait: () => 'ok', __vmrPlusieurs: false, __vmrEtat: null,
      appareilPeutSonner: () => false, quitterPush: () => Promise.resolve(null),   // (28 déc.) appareil jamais abonné ; abonné : plus bas
      location: { replace: () => {} }, setTimeout: () => 0,
    };
    vm.createContext(ctx);
    try { vm.runInContext(corps + '\nauthSignOut();', ctx); } catch (e) { journal.push(['erreur', e.message]); }
    const iSb = journal.findIndex((x) => x[0] === 'supabase'), iLoc = journal.findIndex((x) => x[0] === 'locale' && x[1] === null);
    dit(iSb >= 0 && journal[iSb][1] === 'jeton-A', 'la session est fermée chez Supabase avec SON jeton', JSON.stringify(journal));
    dit(iSb >= 0 && iLoc >= 0 && iSb < iLoc, 'avant l\'effacement local (après, il n\'y a plus de jeton)');
    dit(iLoc >= 0 && journal.some((x) => x[0] === 'vide'), 'la déconnexion locale a toujours lieu');
    // Supabase qui jette (panne) ne retient pas la déconnexion locale.
    const j2 = []; const c2 = { ...ctx, AUTH: { user: { id: 'A' }, session: { access_token: 'jeton-A' } }, fermerCetteSession: () => { throw new Error('panne'); }, writeSession: (s) => j2.push(s), wipeLocalData: () => j2.push('vide') };
    vm.createContext(c2);
    try { vm.runInContext(corps + '\nauthSignOut();', c2); } catch (e) { j2.push('erreur:' + e.message); }
    dit(j2.includes(null) && j2.includes('vide'), 'Supabase en panne ⇒ déconnecté quand même ici', JSON.stringify(j2));
    // Appelé en gestionnaire de clic (`onClick={authSignOut}`) : l'argument est un ÉVÉNEMENT ⇒ la session est fermée chez Supabase.
    const j3 = []; const c3 = { ...ctx, AUTH: { user: { id: 'A' }, session: { access_token: 'jeton-A' } }, fermerCetteSession: (o) => { j3.push('supabase'); return Promise.resolve('ok'); }, writeSession: () => {}, wipeLocalData: () => {} };
    vm.createContext(c3); vm.runInContext(corps + '\nauthSignOut({ type: "click", target: {} });', c3);
    dit(j3.length === 1, 'appelé par un clic (un événement en argument) : fermée chez Supabase quand même', JSON.stringify(j3));
    // (28 déc.) Appareil ABONNÉ : il quitte les notifications avec le même jeton, puis la session est fermée chez Supabase, même si ce retrait échoue.
    for (const [cas, q] of [['réussi', () => Promise.resolve(true)], ['raté', () => Promise.reject(new Error('x'))]]) {
      const j5 = []; const c5 = { ...ctx, AUTH: { user: { id: 'A' }, session: { access_token: 'jeton-A' } }, appareilPeutSonner: () => true, quitterPush: (o) => { j5.push('push:' + o.jeton); return q(); }, fermerCetteSession: (o) => { j5.push('supabase:' + o.jeton); }, writeSession: () => j5.push('locale'), wipeLocalData: () => {} };
      vm.createContext(c5); vm.runInContext(corps + '\nauthSignOut();', c5); await new Promise((r) => setTimeout(r, 20));
      dit(j5.join() === 'push:jeton-A,locale,supabase:jeton-A', `appareil abonné, retrait ${cas} : notifications quittées, puis session fermée avec SON jeton`, JSON.stringify(j5));
    }
    // Après « Se déconnecter partout » (scope=global, déjà fait) : rien de plus chez Supabase.
    const j4 = []; const c4 = { ...ctx, AUTH: { user: { id: 'A' }, session: { access_token: 'jeton-A' } }, fermerCetteSession: () => { j4.push('supabase'); return Promise.resolve('ok'); }, writeSession: (x) => j4.push(x), wipeLocalData: () => j4.push('vide') };
    vm.createContext(c4); vm.runInContext(corps + '\nauthSignOut({ sessionDejaFermee: true });', c4);
    dit(!j4.includes('supabase') && j4.includes(null), '`sessionDejaFermee` (après « partout ») : aucun second appel, session effacée ici', JSON.stringify(j4));
  }
  { const rgP = sansCommentaires(lire('src/ecrans/Reglages.jsx')); const p = (rgP.match(/const seDeconnecterPartout = async[\s\S]*?\n\};/) || [''])[0];
    dit(/authSignOut\(\{ sessionDejaFermee: true \}\)/.test(p), '« Se déconnecter partout » : UN seul appel à Supabase (scope=global), pas un second scope=local');
  }

  console.log('── E. Le lien de connexion ne dit pas si l\'adresse a un compte (vrai authMagicLink, vm)');
  const N = await importer('src/auth/reponsesNeutres.js');
  dit(!!N && typeof N.compteInconnuOtp === 'function', 'compteInconnuOtp existe (src/auth/reponsesNeutres.js)');
  const cxBrut = lire('src/ecrans/Connexion.jsx');
  const lien = extraire(cxBrut, 'authMagicLink');
  dit(!!lien, 'authMagicLink trouvé');
  if (lien) {
    const jouer = async (reponse) => {
      const c = {
        authCall: async () => reponse, avecRetour: (x) => x, noterLienDemande: () => {}, localStorage: {},
        mapMailError: (e) => 'TRADUIT:' + e, delaiDemandeEmail: (e) => (/after (\d+) seconds/.exec(e || '') || [])[1] ? 60 : null,
        compteInconnuOtp: N ? N.compteInconnuOtp : () => false,
      };
      vm.createContext(c);
      return vm.runInContext(lien + '\nauthMagicLink("x@exemple.test");', c);
    };
    const envoye = await jouer({ ok: true, status: 200, json: {} });
    const inconnu = await jouer({ ok: false, status: 422, error: 'Signups not allowed for otp', code: 'otp_disabled' });
    const inconnu2 = await jouer({ ok: false, status: 400, error: 'Signups not allowed for otp' });
    dit(JSON.stringify(envoye) === JSON.stringify(inconnu) && JSON.stringify(envoye) === JSON.stringify(inconnu2), 'adresse sans compte ⇒ exactement la réponse d\'un envoi réussi', `${JSON.stringify(envoye)} / ${JSON.stringify(inconnu)}`);
    const trop = await jouer({ ok: false, status: 429, error: 'For security purposes, you can only request this after 42 seconds.' });
    dit(trop && trop.ok === false && trop.attente === 60, 'trop tôt ⇒ toujours dit (même réponse pour tous, ce n\'est pas une fuite)');
    const robot = await jouer({ ok: false, status: 0, captcha: true, error: 'anti-robot' });
    dit(robot && robot.ok === false, 'anti-robot pas fait ⇒ toujours refusé, jamais « envoyé »');
  }

  console.log('── F. Les réglages Supabase (--securite) disent la même chose que l\'écran');
  const C = await importer('scripts/configurer-auth-production.mjs');
  const S = C && C.REGLAGES_SECURITE;
  dit(!!S, 'REGLAGES_SECURITE exporté');
  if (S && R) {
    dit(S.password_min_length === R.MDP_MIN, `longueur Supabase = longueur de l'écran (${S.password_min_length} / ${R.MDP_MIN})`);
    dit(/0123456789/.test(S.password_required_characters || '') && /[a-z]{26}/.test(S.password_required_characters || '') && (S.password_required_characters || '').includes(':'), 'lettres ET chiffres exigés aussi par Supabase');
    dit(S.mailer_otp_exp > 0 && S.mailer_otp_exp <= 1800, `code et lien de l'e-mail : ${S.mailer_otp_exp} s (≤ 30 min)`);
    // (17 déc., onboarding) L'étape du code vit dans src/codeEmail/ (CodeEmail.jsx, monté par Connexion.jsx) : la longueur
    // attendue y est `LONGUEUR_CODE` de ./regle.js. L'ancien test `^\d{6}$` dans Connexion.jsx reste accepté.
    const codeRegle = lire('src/codeEmail/regle.js') || '', codeEcran = lire('src/codeEmail/CodeEmail.jsx') || '';
    // (20 déc., codes-anti-robot) La longueur est celle de `LONGUEUR_CODE` (8 depuis le 20 déc.) : la même des deux côtés.
    const longueurEcran = Number((codeRegle.match(/export const LONGUEUR_CODE = (\d+);/) || [])[1]);
    const ecranLaLit = /LONGUEUR_CODE[^\n]*from '\.\/regle\.js'/.test(codeEcran) && /import\('\.\.\/codeEmail\/CodeEmail\.jsx'\)/.test(cxBrut);
    dit(S.mailer_otp_length === longueurEcran && ecranLaLit && S.mailer_otp_length >= 6 && S.mailer_otp_length <= 10, `code à ${S.mailer_otp_length} chiffres : celui que l'écran attend (${longueurEcran})`);
    dit(S.mailer_autoconfirm === false, 'confirmation de l\'e-mail obligatoire');
    dit(S.refresh_token_rotation_enabled === true && S.security_refresh_token_reuse_interval > 0 && S.security_refresh_token_reuse_interval <= 10, 'rotation des jetons + détection de réutilisation');
    dit(S.rate_limit_verify > 0 && S.rate_limit_verify <= 30, `vérifications de code limitées (${S.rate_limit_verify} / 5 min / IP)`);
    dit(S.mfa_totp_enroll_enabled === true && S.mfa_totp_verify_enabled === true && !Object.keys(S).some((k) => /phone|sms/i.test(k)), 'double vérification par application (gratuite) proposée ; jamais le SMS (§3)');
    const sans = C.securiteApplicable({});
    const avec = C.securiteApplicable({ security_captcha_enabled: true });
    dit(!('security_captcha_enabled' in sans) && avec.security_captcha_enabled === true, 'anti-robot jamais allumé par l\'API sans sa clé déjà posée (sinon plus personne ne se connecte)');
    const tout = JSON.stringify({ ...S, ...(C.REGLAGES_SECURITE_PRO || {}) });
    dit(!/secret|0x4AAAA/i.test(Object.keys({ ...S, ...(C.REGLAGES_SECURITE_PRO || {}) }).join(',')) && !/sb_secret_|service_role/.test(tout), 'aucune clé secrète dans le dépôt public');
    dit(S.security_update_password_require_reauthentication === true, 'réauthentification au changement de mot de passe allumée (Réglages demande le code : audit-securite-reauth)');
  }

  console.log('── G. L\'anti-robot couvre les six portes de GoTrue (routeProtegee exécutée)');
  const cap = sansCommentaires(lire('src/captcha.js'));
  const corpsRoute = (cap.match(/export function routeProtegee[\s\S]*?\n\}/) || [''])[0];
  if (corpsRoute) {
    const c = { URLSearchParams }; vm.createContext(c);
    vm.runInContext(corpsRoute.replace('export ', ''), c);
    const portes = ['signup?redirect_to=x', 'token?grant_type=password', 'otp?redirect_to=x', 'magiclink', 'recover?redirect_to=x', 'resend?redirect_to=x'];
    const manquent = portes.filter((p) => !c.routeProtegee(p));
    dit(manquent.length === 0, 'inscription, mot de passe, code, lien, oubli, renvoi : jeton exigé', manquent.join(', '));
    dit(!c.routeProtegee('token?grant_type=refresh_token') && !c.routeProtegee('verify'), 'renouvellement et vérification : sans jeton (GoTrue ne le demande pas)');
  } else dit(false, 'routeProtegee trouvée');

  console.log('── H. Un ancien mot de passe de 8 ou 9 signes se connecte toujours (vrai authSignIn, vm)');
  const entree = extraire(cxBrut, 'authSignIn');
  dit(!!entree, 'authSignIn trouvé');
  if (entree) {
    for (const mdp of ['abcd1234', 'abcd12345', 'motdepasse']) {
      const envoyes = [];
      const c = {
        authCall: async (chemin, corps) => { envoyes.push({ chemin, corps }); return { ok: true, status: 200, json: { access_token: 'a.b.c', refresh_token: 'r', user: { id: 'u-1' } } }; },
        writeSession: () => {}, sessionFrom: (j) => j, tr: (k) => k, erreurAuthLisible: (e) => e,
        raisonMotDePasse: R ? R.raisonMotDePasse : () => null,
      };
      vm.createContext(c);
      const r = await vm.runInContext(entree + `\nauthSignIn("ancien@exemple.test", ${JSON.stringify(mdp)});`, c);
      const e = envoyes[0] || {};
      dit(r && r.ok === true && /^token\?grant_type=password/.test(e.chemin || '') && e.corps && e.corps.password === mdp,
        `« ${mdp} » (${mdp.length} signes) : la connexion part telle quelle et réussit`, JSON.stringify(r));
    }
  }
  const sub = (sansCommentaires(lire('src/ecrans/Connexion.jsx')).match(/const submit = async[\s\S]*?\n  };/) || [''])[0];
  const appels = sub.match(/raisonMotDePasse\(/g) || [];
  const garde = /if \(mode === 'up' \|\| mode === 'newpw'\) \{ const raison = raisonMotDePasse\(/.test(sub);
  dit(appels.length === 1 && garde, 'la soumission ne juge le mot de passe qu\'en inscription et nouveau mot de passe, jamais en connexion');

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
