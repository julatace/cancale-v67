# 20 déc. 2026 — chantiers de l'app (mentions, entreprise, codes, accès payeur)

L'essai de 3 jours et la démo sont repris dans `claude/abonnement-beau-20dec` (décision du
coordinateur) : la démo existe déjà (le « mode exemple », `src/modeExemple.js`), l'essai sans carte est
porté par la branche des offres (`claude/offres-15-20-20dec`).

Une session, quatre branches, une PR chacune. Ce fichier dit ce qui a été fait, comment c'est prouvé,
et ce qui reste à Julien.

## 1. Mentions légales — `claude/mentions-legales-20dec` (PR #2319)

- `public/legal/editeur.js` rempli depuis le registre public (nom, forme, adresse, SIRET, RCS/SIREN,
  TVA non applicable art. 293 B, directeur de la publication). `telephone` et `mediateur` restent
  vides **exprès** : tant qu'ils le sont, le paiement reste fermé (`VRM_EDITEUR_OBLIGATOIRES`).
- Les CGV et les 7 pages `public/legal/*.html` lisent le MÊME fichier (`data-e`) ; aucune page n'écrit
  l'identité en dur.
- `audit-mentions-paiement` §5 « Le vrai fichier » : champs remplis, SIRET à 14 chiffres et clé de
  Luhn juste, SIREN du RCS = SIRET, téléphone et médiateur vides, paiement réel ⇒ 503
  `mentions-legales` sans appel Stripe, chaque page charge `/legal/editeur.js`. Rouge sur le fichier de
  `main` (3), rouge si une page perd le script ou écrit le SIRET (2).
- `audit-secrets` : exemption ÉTROITE (seules les lignes `siret:` et `adresse:` de `editeur.js`), et
  deux contrôles de plus : l'identité ne vit que dans ce fichier ; aucun code de facture ne lit
  `VRM_EDITEUR`. Mutation (SIRET recopié ailleurs) ⇒ rouge.

Geste de Julien : donner un téléphone de contact et choisir un médiateur de la consommation (inscrit
auprès de la CECMC), puis les poser dans `public/legal/editeur.js`. Faire relire CGV et rétractation.

## 2. Son entreprise demandée une fois — `claude/entreprise-une-fois-20dec` (PR #2321)

- Contient #2310 (`claude/compte-pro-persiste-19dec`).
- Règle (`src/compteProSiret.js`, `bravoAMontrer`) : « Ma facture » ENTAMÉE (un champ entreprise
  rempli) ⇒ la feuille « Bravo » ne s'ouvre jamais ; « Non merci » la ferme pour de bon, dans SON compte
  (`vrm_pro_bravo`), tenu sur un autre navigateur ; `vrm:profil-fiscal` ne part que pour
  `vrm_pro_facture`.
- Banc `entreprise-une-fois` : 9 OK sur la branche, 7 KO sur `main`.
- Banc `compte-pro-siret` K5 réécrit pour la règle : une fiche entamée ⇒ aucune feuille, aucun appel au
  registre, saisie intacte. La fusion « on garde le tien » (une saisie n'est jamais écrasée) reste
  prouvée sur la règle pure (`audit-compte-pro-siret` S1–S3) : l'écran ne peut plus l'atteindre.

## 3. Codes anti-robot — `claude/codes-anti-robot-20dec` (PR #2323)

- Code à 8 chiffres (`LONGUEUR_CODE`), verrou après 5 codes faux (`src/auth/verrouCode.js`), essai
  compté AVANT la comparaison côté serveur (Discord).
- Pas à pas Supabase : `docs/passation/2026-12-20-codes-anti-robot.md` §4.
- Bancs : `inscription-code-faux` lit N dans `regle.js` et prouve le verrou (partie V, rouge sur
  `main`) ; `inscription-fiable` (CI comptes-et-reception) compte les cases sur `LONGUEUR_CODE`.
- Connu, pas de cette branche : 3 KO de `inscription-code-faux` en anglais (message et « Renvoyer »
  restés en français), rouges aussi sur `main`.

## 4. Accès payeur — `claude/acces-payeur-20dec`

- `scripts/audit-acces-payeur.cjs` : inventaire de TOUTES les portes serveur (12 fonctions `api/`, chaque
  mode de `api/compte.js`) rangées porte / base / libre, chacune avec sa raison ; une entrée non rangée
  est rouge ; chaque porte doit lire la règle d'accès. Exécute la route de l'aidant (payeur ⇒ partagé ;
  abonnement coupé ⇒ 402 / 404, rien d'écrit ; « pas su » ne coupe pas) et l'état client
  (`etatAbonnement`, `creerGardeEcriture`). `--prouve` : 6 mutations, toutes rouges.
- Corrigé : le lien de l'aidant suit désormais l'abonnement (`api/_lib/aidant-lien.js`).
- Corrigé : l'extrait de l'aperçu sans abonnement (`src/abonnement/apercu.js`). Les cellules d'une rangée
  de tableau étaient prises pour une liste, et les sections d'un écran aussi, si bien que la section du
  tableau des ventes était floutée tout entière, sans aucune ligne nette. Une rangée `TR` n'est plus une
  liste, et une « liste » dont une ligne porte un tableau ou une liste de blocs est une mise en page.
- Rangés d'avance pour la branche des offres : `permis`, `essai-sans-carte` (libres).
- Banc `abonnement-propre` (pas en CI) : trois de ses rouges étaient dans le BANC, rouges aussi sur `main` :
  le bouton « net » choisi était lui-même flouté et `inert` (le sélecteur n'excluait que les boutons
  DANS un bloc flouté), et « impayé » cherchait une apostrophe droite là où l'écran écrit « n’est ».
- Banc `compte-pro-siret` K5 : rouge sur `main` (la feuille s'ouvre sur une fiche entamée), vert ici.

Question pour Julien : l'export RGPD (`mes-donnees`) reste ouvert sans abonnement (art. 15 et 20),
alors que §3 dit « aucun export ». Les exports comptable et de sauvegarde sont fermés.
