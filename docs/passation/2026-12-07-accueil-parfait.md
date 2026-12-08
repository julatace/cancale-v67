# 7 déc. 2026 — Le chemin d'un nouveau client (accueil-parfait)

Demande de Julien, mot pour mot : « fais l'accueil pour accueillir les clients. Je fais quelque chose de parfait
qui va convertir énormément, tu me fais l'accueil le design absolument tout s'il te plaît tout doit être
absolument parfait. la connexion doit être parfaite les mails de connexion. Les mails de confirmation d'adresse
mail absolument tout doit être parfait. Mot de passe oublié doit être parfait, il va y avoir aucun bug. »

Branche `claude/accueil-parfait`. Elle **reprend #1836** (`claude/fix-premiere-connexion` : prénom, langue et
parrain gardés à la première connexion, e-mail de confirmation dans la langue affichée) et **#1679**
(`claude/emails-premium` : modèles d'e-mail sur toile), fusionnées dedans, puis `origin/main` (logo sur plaque).

## Ce qui a changé pour un nouveau client

### 1. L'accueil (`src/accueil/accueil.css`, `src/i18n/langues/fr-accueil.js`)
- **Ardoise au lieu du vert** : l'accueil peignait encore le vert `#5BD68F` (bouton plein, diodes, numéros d'étapes,
  « Recommandé », poignée du comparateur, « Gratuit pour l'instant »), contre la décision du 5 déc. (« sombre =
  ardoise, vert = hausse seule »). Plein = `#C9D6E3` sur `#16202B` (le plein sombre de l'app). Les numéros d'étapes
  et le badge « Recommandé » ne sont plus des pleins (un seul bouton plein par écran).
- **Ponctuation du français** : espace fine insécable avant `? ! ;`, insécable avant `:` et dans `« »` — le « ? »
  d'une question de la FAQ tombait seul en début de ligne à 390 px. Exception : les deux phrases des offres
  (`accueil.offre.*.phrase`) restent à l'identique du texte du serveur (`audit-traduction` D9).
- Rien d'inventé : pas de témoignage, de compteur ni de note. Prix exacts 16,99 € / 19,99 € (Pro « bientôt »).

### 2. Connexion et inscription (`src/App.jsx`, `src/ecrans/Connexion.jsx`, `src/captcha.js`)
- **Jamais l'anglais brut du serveur** : `erreurAuthLisible(err)` (exportée par App.jsx) traduit les refus de
  GoTrue (mot de passe faible, identique, compte bloqué, trop d'essais, réseau) et rend `cx.inconnu` pour toute
  autre phrase anglaise ; nos propres messages passent tels quels. Tous les replis de Connexion.jsx passent par elle.
- **Réseau** : délai dépassé ⇒ `cx.reseau.lent`, coupure ⇒ `cx.reseau.coupe` (avant : français en dur).
- **Anti-robot** : `msgCaptchaAttente/Refus/Erreur()` traduits (les constantes françaises restent pour les audits).
- **E-mail redemandé trop tôt** : `cx.mail.delai` (pluriel) et `cx.mail.delaiBouton` (aussi dans Réglages).
- **Langue du navigateur sur cinq langues** (`src/langueCompte.js`, `langueNavigateur`) : avant fr/en seulement ⇒
  l'e-mail de confirmation partait en français à un Italien.
- Exemple d'adresse dans le champ, par langue (`toi@exemple.fr`, `you@example.com`…).

### 3. Mot de passe oublié (`public/recuperation.{html,js,css}`, `scripts/modeles-email.cjs`)
- La page du lien **parle les cinq langues** : dictionnaire complet DANS `recuperation.js` (`TEXTES_PAGE`,
  ~70 clés ; un fichier séparé était un 404 de plus à servir). Langue : `l=` du lien de l'e-mail, puis
  `vrm_langue`, puis `vrm_langue_detectee`, puis le navigateur, puis le français (`langueRecuperation`).
- **L'e-mail de récupération porte sa langue** : bouton `…#token_hash=…&type=recovery&l=<langue>` (modèles
  refabriqués ; `audit-modeles-email` attend ce lien).
- **Graphite de l'app** : la page était claire avec un mode sombre où le bouton plein (`#16181D` sur `#1C1C1E`)
  était invisible. Maintenant toujours graphite (`#22262B`, carte `#2E3339`, plein `#C9D6E3`), erreurs en gras
  avec un filet.
- Lien expiré ou déjà servi ⇒ « Ce lien ne marche plus » + « M'envoyer un nouvel e-mail » dans la langue du lien.

### 4. Paiement (`api/compte.js`, `src/App.jsx` `ouvrirStripe`)
- Stripe Checkout s'ouvre dans la langue de VRM : l'app envoie `langue`, le serveur la passe à `locale` par liste
  blanche (fr/en/es/it/de, sinon fr) ; la case des CGV (`CASE_CGV_STRIPE`) suit.

## Preuves
- `scripts/bancs/accueil-parfait.cjs` (CI : Parcours critiques → « Vérifier la connexion ») : 14 cas à 390 et
  1512 px. A accueil (aucun vert, prix, ponctuation, débordement) ; B connexion fr/en/es/it/de (refus anglais
  inconnu et coupure réseau dans la langue, un envoi par geste) ; C lien expiré fr/en/es/it/de (langue du lien,
  bouton du nouvel e-mail, contraste ≥ 4,5 la nuit). **Sur le code d'avant** (`git archive c1ce4b8d6`, construit) :
  13 rouges (vert peint ; « Database error querying schema » à l'écran ; page du lien en français).
- `scripts/audit-accueil-parfait.cjs` : fait tourner `recuperation-langues.test.mjs`, `langue-compte.test.mjs`,
  `inscription-parcours.test.mjs` (aucune porte en CI avant) + lien `l=`, Stripe `locale`, replis d'erreur.
  Sur le code d'avant : 9 rouges.
- `scripts/audit-premiere-connexion.cjs` : cas « refus inconnu », « mot de passe faible », « quota » ajoutés,
  rouges sur l'arbre d'avant.
- `scripts/tests/recuperation-langues.test.mjs` (nouveau) : mêmes clés dans les cinq langues, aucune phrase
  restée en français, chaque `data-t` existe, aucun français en dur dans le script, ordre de la langue.
- Bancs `recuperation-auth`, `recuperation-pannes-interface`, `recuperation-retour` : `locale: 'fr-FR'` posé
  (Chromium sans tête est en anglais : ils jugent les textes français).

## Reste à faire (pas dans ce lot)
- `MonAbonnement` : ~97 textes encore en français en dur (écran d'abonnement) — gros lot de traduction à part.
- Palette des e-mails : encore le bouton vert (les audits d'e-mail l'exigent) ; passer à l'ardoise = décision.
- Pro direct : `PRO_OUVERT=false` côté serveur tant que Stripe n'est pas réglé.

## Gestes de Julien
1. Supabase → Authentication → Email Templates : recoller les 12 modèles de `supabase/templates/` (sujets dans
   `supabase/templates/sujets.json`), au moins **Reset password** (`recovery.html`, nouveau lien `l=`) et
   **Confirm signup** (`confirmation.html`).
2. Rien d'autre : pas de migration, pas de variable.
