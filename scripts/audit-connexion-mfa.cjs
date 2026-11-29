// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA DOUBLE VÉRIFICATION DANS L'EXTENSION » (29 nov., ext. 5.460.0, revue de la branche ext-connexion-panneau)
//
//  Le défaut (revue du 29 nov.) : `authLogin`, `authCodeVerif` et l'échange Google / Discord (PKCE) rangeaient la session
//  `aal1` rendue par Supabase SANS regarder si le compte a une application d'authentification. La base (RLS) ne regarde
//  pas `aal` ; l'app, elle, exige `aal2` à l'écran (PorteMfa, `etatMfa` de src/App.jsx). Maintenant que le captcha passe,
//  ces chemins sont vivants : un mot de passe volé suffisait à faire écrire l'extension sans le code du téléphone.
//
//  Le VRAI background.js (`_fond-vm.cjs`) contre le faux GoTrue (`mfa: { email: code }` = un facteur TOTP vérifié) :
//   M1  mot de passe + jeton sur un compte à facteur ⇒ `mfa: true`, RIEN rangé (ni session, ni jeton sur le disque) ;
//       le jeton `aal1` attend en mémoire de session (`chrome.storage.session`), jamais dans `chrome.storage.local`.
//   M2  un mauvais code ⇒ redemandé (`mfa`, `faux`), toujours rien rangé, l'attente reste.
//   M3  le bon code ⇒ challenge puis verify ; SEULE la session `aal2` est rangée ; l'attente est effacée.
//   M4  le code par e-mail sur un compte à facteur ⇒ la même porte.
//   M5  pas d'utilisateur rendu avec les jetons ⇒ GET /auth/v1/user : illisible (500) ⇒ « pas su », rien rangé ; lu ⇒ ses
//       facteurs décident ; lu SANS champ `factors` (la plupart des comptes) ⇒ aucun facteur.
//   M6  un compte SANS facteur (utilisateur rendu, `factors` omis comme GoTrue) ⇒ rangé comme avant, sans requête de plus.
//   M7  Google / Discord (PKCE) sur un compte à facteur ⇒ rien rangé, `vrmOAuthEtat.etat = 'mfa'` ; le code ⇒ `aal2` rangé.
//   M8  « Annuler » ⇒ l'attente est effacée ; un code ensuite ⇒ « expiré », rien rangé.
//   M9  le panneau (vrm-badge) ne peut demander la vérification que depuis un onglet.
//  `--src chemin` : un autre background.js (preuve sur le code d'avant, §6.1 : sur 47a27e961, M1 est rouge).
// ════════════════════════════════════════════════════════════════════════════
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const { fauxGoTrue } = require('./tests/_faux-gotrue.cjs');
const SRC = cheminSource();
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log('✅ ' + quoi); } else { ko++; console.log('❌ ' + quoi + (det ? ' — ' + String(det).slice(0, 300) : '')); } };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { ko++; console.log('❌ ' + quoi + ' — a levé : ' + String(e && e.message).slice(0, 200)); } };
const JETON = () => 'jeton-banc-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const ONGLET = { id: 7, url: 'https://www.vinted.fr/items/1', status: 'complete' };
const depuisOnglet = { id: 'x', tab: ONGLET, url: ONGLET.url };
const CODE = '135790';
function monde(gt = {}) {
  const g = fauxGoTrue(Object.assign({ captcha: true, formeReelle: true, comptes: { 'julien@exemple.fr': 'bon-mot-de-passe', 'sans@exemple.fr': 'mdp-sans', 'google@exemple.fr': null }, mfa: { 'julien@exemple.fr': CODE, 'google@exemple.fr': CODE } }, gt));
  const f = faireFond({ src: SRC, store: { __sansSession: true }, onglets: [Object.assign({}, ONGLET)] });
  // La mémoire de session de Chrome (jamais sur le disque) : un magasin à part, pour voir CE qui y va.
  const sess = {};
  f.ctx.chrome.storage.session = {
    get: async (k) => { const o = {}; for (const c of [].concat(k)) if (sess[c] !== undefined) o[c] = JSON.parse(JSON.stringify(sess[c])); return o; },
    set: async (o) => { Object.assign(sess, JSON.parse(JSON.stringify(o))); },
    remove: async (k) => { for (const c of [].concat(k)) delete sess[c]; },
  };
  g.brancher(f.ctx);
  f.gt = g; f.sess = sess;
  return f;
}
const aal = (t) => { try { return JSON.parse(Buffer.from(String(t).split('.')[1], 'base64url').toString()).aal; } catch (_) { return ''; } };
const rangee = (f) => f.store.vrmSession && !f.store.vrmSession.mort ? f.store.vrmSession : null;
const login = (f, email = 'julien@exemple.fr', password = 'bon-mot-de-passe') => f.envoyer({ from: 'vrm-badge', action: 'authLogin', email, password, captcha: JETON() }, depuisOnglet);
const mfaVerif = (f, code) => f.envoyer({ from: 'vrm-badge', action: 'authMfaVerif', code }, depuisOnglet);

(async () => {
  console.log('\n── mot de passe sur un compte à application d’authentification');
  await essaie('M1-M3', async () => {
    const f = monde();
    const r = await login(f);
    dit(r && r.ok === false && r.mfa === true, 'M1 mot de passe juste ⇒ la 2e étape est demandée (`mfa`), pas « connecté »', JSON.stringify(r));
    dit(!rangee(f), 'M1 AUCUNE session rangée avant le code', JSON.stringify(f.store.vrmSession || null).slice(0, 160));
    dit(!JSON.stringify(f.store).includes('e30.'), 'M1 aucun jeton sur le disque (chrome.storage.local)', Object.keys(f.store).join(','));
    dit(f.sess.vrmMfaAttente && aal(f.sess.vrmMfaAttente.jeton) === 'aal1' && !('refresh_token' in f.sess.vrmMfaAttente), 'M1 le jeton aal1 attend en mémoire de session, sans jeton de renouvellement', JSON.stringify(Object.keys(f.sess.vrmMfaAttente || {})));
    const faux = await mfaVerif(f, '000000');
    dit(faux && faux.ok === false && faux.mfa === true && faux.faux === true, 'M2 mauvais code ⇒ redemandé (`mfa`, `faux`)', JSON.stringify(faux));
    dit(!rangee(f) && !!f.sess.vrmMfaAttente, 'M2 toujours rien rangé ; l’attente reste pour réessayer');
    const bon = await mfaVerif(f, CODE);
    dit(bon && bon.ok === true, 'M3 le bon code ⇒ connecté', JSON.stringify(bon));
    const s = rangee(f);
    dit(!!s && aal(s.access_token) === 'aal2' && !!s.refresh_token, 'M3 SEULE la session aal2 est rangée', s ? aal(s.access_token) : 'rien');
    dit(f.gt.j.challenge.length >= 2 && f.gt.j.mfaVerify.some((x) => x.code === CODE), 'M3 challenge puis verify chez Supabase (factors/{id})', JSON.stringify(f.gt.j.mfaVerify));
    dit(!f.sess.vrmMfaAttente && !f.store.vrmMfaAttente, 'M3 l’attente est effacée');
  });
  await essaie('M4', async () => {
    const f = monde();
    const d = await f.envoyer({ from: 'vrm-badge', action: 'authCodeDemande', email: 'julien@exemple.fr', captcha: JETON() }, depuisOnglet);
    const r = await f.envoyer({ from: 'vrm-badge', action: 'authCodeVerif', email: 'julien@exemple.fr', code: '482913' }, depuisOnglet);
    dit(d && d.ok && r && r.ok === false && r.mfa === true && !rangee(f), 'M4 le code par e-mail ⇒ la même 2e étape, rien rangé', JSON.stringify({ d, r }));
    const bon = await mfaVerif(f, CODE);
    dit(bon && bon.ok && rangee(f) && aal(rangee(f).access_token) === 'aal2', 'M4 puis le code de l’application ⇒ aal2 rangé');
  });
  await essaie('M5', async () => {
    // Réponse de jetons SANS utilisateur ⇒ l'extension lit GET /auth/v1/user ; lecture ratée ⇒ « pas su ».
    const f = monde({ userKo: true, sansUser: true });
    const r = await login(f);
    dit(r && r.ok === false && r.mfaPasSu === true && !rangee(f) && !f.sess.vrmMfaAttente && !f.store.vrmMfaAttente, 'M5 pas d’utilisateur rendu et /user illisible ⇒ « pas su » : rien rangé, rien en attente', JSON.stringify(r));
    const g = monde({ sansUser: true });
    const r2 = await login(g);
    dit(r2 && r2.mfa === true && !rangee(g) && g.gt.j.user.length === 1, 'M5 pas d’utilisateur rendu, /user lu ⇒ ses facteurs décident (2e étape)', JSON.stringify(r2));
    const h = monde({ sansUser: true });
    const r3 = await login(h, 'sans@exemple.fr', 'mdp-sans');
    dit(r3 && r3.ok === true && rangee(h), 'M5 /user lu SANS champ `factors` (la plupart des comptes) ⇒ aucun facteur, rangé', JSON.stringify(r3));
  });
  await essaie('M6', async () => {
    const f = monde();
    const r = await login(f, 'sans@exemple.fr', 'mdp-sans');
    dit(r && r.ok === true && rangee(f) && f.gt.j.user.length === 0, 'M6 compte sans application (utilisateur rendu sans `factors`, comme GoTrue) ⇒ rangé comme avant, sans requête de plus', JSON.stringify(r));
  });
  await essaie('M7', async () => {
    const f = monde();
    // Les onglets comme dans audit-extension-oauth : ils NOTENT l'adresse ouverte (rien ne navigue).
    f.ctx.chrome.runtime.id = 'abcdefghijklmnopabcdefghijklmnop';
    f.ctx.chrome.tabs.query = (q, cb) => { if (typeof cb === 'function') { cb([]); return; } return Promise.resolve([]); };
    f.ctx.chrome.tabs.create = (o, cb) => { if (typeof cb === 'function') cb({}); return Promise.resolve({}); };
    f.ctx.chrome.tabs.update = (id, o, cb) => { if (typeof cb === 'function') cb({}); return Promise.resolve({}); };
    const dep = await f.envoyer({ from: 'cancale-popup', action: 'oauthDepart', fournisseur: 'google' }, { tab: { id: 7, url: 'https://www.vinted.fr/' } });
    const d = f.store.vrmOAuthDepart;
    if (!dep || !dep.ok || !d) { dit(false, 'M7 le départ Google est posé', JSON.stringify({ dep, cles: Object.keys(f.store) })); return; }
    const defi = require('crypto').createHash('sha256').update(String(d.v)).digest('base64url');
    const code = f.gt.autoriser(defi, 'google@exemple.fr');
    const r = await f.envoyer({ from: 'vrm-oauth-retour', action: 'oauthRetour', fixe: true, code }, { tab: { id: 9, url: 'https://vrm.center/extension-retour.html?code=' + code } });
    const e = f.store.vrmOAuthEtat || {};
    dit(!rangee(f) && e.etat === 'mfa', 'M7 Google sur un compte à application ⇒ rien rangé, la carte demande le code (`vrmOAuthEtat.etat = mfa`)', JSON.stringify({ r, e }).slice(0, 300));
    const bon = await mfaVerif(f, CODE);
    dit(bon && bon.ok && rangee(f) && aal(rangee(f).access_token) === 'aal2', 'M7 le code ⇒ aal2 rangé', JSON.stringify(bon));
  });
  await essaie('M8-M9', async () => {
    const f = monde();
    await login(f);
    const sansOnglet = await f.envoyer({ from: 'vrm-badge', action: 'authMfaVerif', code: CODE }, { id: 'x' });
    dit(sansOnglet && sansOnglet.ok === false && !rangee(f), 'M9 le panneau ne vérifie que depuis un onglet', JSON.stringify(sansOnglet));
    const a = await f.envoyer({ from: 'vrm-badge', action: 'authMfaAnnuler' }, depuisOnglet);
    const r = await mfaVerif(f, CODE);
    dit(a && a.ok && r && r.ok === false && r.mfaFini === true && !rangee(f), 'M8 « Annuler » ⇒ l’attente est effacée ; un code ensuite ⇒ « expiré », rien rangé', JSON.stringify(r));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-connexion-mfa : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
