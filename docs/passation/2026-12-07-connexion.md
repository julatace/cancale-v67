# 7 déc. 2026 — lot « connexion » (deux failles de connexion)

Branche `claude/fix-connexion`. Deux défauts majeurs trouvés par la revue de sécurité.

## 1. Un faux lien « type=recovery » — NON corrigé (choix tenu)

- **Défaut signalé** : `https://vrm.center/#access_token=<jeton d'un tiers>&type=recovery` ouvert dans un
  navigateur SANS session range la session du tiers (`demandeIci: type==='recovery'||…`).
- **Pourquoi c'est gardé** : rien ne prouve que le modèle `supabase/templates/recovery.html` (lien vers
  `/recuperation.html`) est recollé chez Supabase ; le modèle par défaut mène à la racine avec ces mêmes
  jetons et `type=recovery`, souvent ouvert sur un autre appareil que celui de la demande. Exiger la
  marque y casserait la récupération du mot de passe (banc `recuperation-retour`, rouge en CI). Le chemin
  ne passe jamais par-dessus une session présente (`autre_session`), et mène à l'écran « Nouveau mot de
  passe », visible.
- **À rouvrir** quand le modèle de récupération sera confirmé recollé chez Supabase (geste de Julien).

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
