# 7 déc. 2026 — lot « connexion » (deux failles de connexion)

Branche `claude/fix-connexion`. Deux défauts majeurs trouvés par la revue de sécurité.

## 1. Un faux lien « type=recovery » ouvrait le compte d'un tiers

- **Bug** : `https://vrm.center/#access_token=<jeton du tiers>&refresh_token=…&type=recovery`
  ouvert dans un navigateur sans session VRM rangeait la session du TIERS (`vrm_session`),
  puis l'app s'ouvrait sur son compte après un rechargement ; l'extension reliée ensuite
  rangeait les données Vinted de la victime chez lui.
- **Cause** : `consumeAuthRedirect` (src/App.jsx, branche `access_token`) passait
  `demandeIci: type==='recovery'||lienDemandeIci(localStorage)`. Le `type` du fragment est du
  texte choisi par qui fabrique le lien : il levait la règle « lien demandé dans CE navigateur »
  (src/lienEmail.js, 11 nov.).
- **Correctif** : `demandeIci: lienDemandeIci(localStorage)` seulement. Aucun vrai e-mail ne
  mène là : le modèle `supabase/templates/recovery.html` envoie vers
  `/recuperation.html#token_hash=…`, page qui demande l'adresse du compte quand le lien n'a pas
  été demandé ici. Un lien de récupération demandé dans CE navigateur reste accepté.
- **Preuve** : `scripts/tests/lien-email-session.test.mjs` rejoue le faux lien (« faux lien de
  récupération : sans marque ici, rien n'est adopté ») — rouge sur le code d'avant (« le faux
  lien de récupération a rangé la session du tiers »), vert après. `connexion-session.test.mjs`,
  `audit-connexions-oauth`, `audit-suppression-oauth`, `audit-lancement` verts.

## 2. Mot de passe oublié avec la double vérification : impossible

- **Bug** : GoTrue refuse `PUT /auth/v1/user {password}` d'une session aal1 quand le compte a
  un facteur TOTP vérifié (401 `insufficient_aal`, `internal/api/user.go`). Le jeton d'un lien de
  récupération est aal1. `/recuperation.html` envoyait le PUT sans demander de code et disait
  « Ce mot de passe a été refusé. Essaie-en un autre, plus long. » : la personne tournait en rond.
  Dans l'app, `authSetPassword` affichait le message anglais de GoTrue.
- **Correctif** :
  - `public/recuperation.js` : `facteursTotp(compte)` lit les facteurs TOTP vérifiés de la fiche
    rendue par `verify` ; s'il y en a, la page montre le formulaire `#code` (nouveau, dans
    `recuperation.html`) AVANT le mot de passe. `jetonDoubleVerification` fait
    `factors/{id}/challenge` puis `verify` pour chaque appareil (comme `mfaVerifierCodeParmi`) ;
    le PUT part avec le jeton aal2 rendu (gardé en mémoire seulement, jamais rangé). Code faux,
    quota et panne sont dits à part. Filet : un `insufficient_aal` au PUT n'est plus « essaie-en
    un autre » mais `TEXTES.aal`.
  - `src/App.jsx` `authSetPassword` : `insufficient_aal` ⇒ `tr('auth.err.mdpDoubleVerif')`
    (fr, en, es, it, de) : redemander l'e-mail, la page demandera le code.
- **Preuve** : `scripts/tests/recuperation-mfa.test.mjs` (5 cas, tous rouges avant) ;
  `scripts/bancs/recuperation-auth.cjs` cas **M** (faux GoTrue à la forme réelle : PUT aal1 ⇒
  401 `insufficient_aal`) rouge sur l'ancienne page (`VRM_RECUPERATION_ROOT` sur `git archive`),
  vert après, capture `code-390.png` regardée ; `connexion-session.test.mjs` nouveau cas
  « insufficient_aal », rouge sur l'ancien App.jsx.
- La page `/recuperation.html` est statique et en français seulement (comme avant) : ses
  nouveaux textes ne passent pas par `tr()`.

**Geste de Julien** : aucun.
