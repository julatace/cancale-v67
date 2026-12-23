# 23 déc. — banc « parcours d'un inconnu » remis au vert (branche `claude/parcours-inconnu-fix-23dec`)

Banc : `scripts/bancs/parcours-inconnu.cjs` (job bloquant « comptes-et-reception »). Aucun seuil baissé.
Sur l'arbre de départ (`origin/claude/train-app-6-23dec`, c7b93609a5) : 282 verts, 6 rouges. Après : 340 verts, 0 rouge
(390 tactile et 1512, avec et sans lien de parrainage).

## Vrais défauts, corrigés dans le code

1. **Inscription par un lien de parrainage : « Créer mon compte » sous l'écran** (900 px pour ≤ 844 à 390 ; 1026 pour ≤ 945
   à 1512). La carte « Offert par » ET un champ « Code de parrainage » prérempli s'additionnaient. Maintenant le code ARRIVÉ
   PAR LE LIEN et reconnu se lit dans la carte, sur la ligne du titre (« Offert par Sami · K7M4QX2P · Changer ») ; « Changer »
   rouvre le champ, prérempli, avec le focus. Un code TAPÉ ne se replie jamais. Le pays et la case 18 ans restent.
   Mesuré : bas du bouton 810 px (390) et 936 px (1512), clair et sombre ; « Changer » : 44 px.
   `src/ecrans/Connexion.jsx` (`codeDansCarte`), clés `auth.parrain.codeCarte`, `auth.parrain.changer` (5 langues).
2. **« Ces fonctions marchent sur ordinateur, avec Chrome. Pas sur téléphone. » dit à un client Gratuit DÉJÀ sur Chrome à
   l'ordinateur.** Depuis le 22 déc., `apiModele` lit aussi la porte du plan (Gratuit et 9,99 € sans IA) : la phrase de
   l'APPAREIL servait à dire une limite du PLAN. `iaIci` juge l'appareil seul ; le plan a sa propre phrase
   (`iao.offre` : « Comprise dans l'offre Tout VRM. », 5 langues) — `src/parcoursNouveau/IaOrdinateur.jsx`.
3. **Un Gratuit qui n'a jamais payé voyait « Ton abonnement a pris fin · Reprendre l'abonnement »** sur chaque écran en
   aperçu. `etatAbonnement` : plan `gratuit`, aucun statut, aucun client Stripe, aucune fin d'ancien ⇒ `nouveau` (« Bienvenue
   sur VRM · Voir l'offre »). `src/abonnement/etatAbonnement.js`.

## Hypothèses du banc périmées, corrigées dans le banc

- Au téléphone, le plein de l'étape extension est « Installer Orion » (un lien qui sort de VRM) : l'inconnue avance par
  « Passer cette étape » (`data-pn-continuer`), et le banc vérifie maintenant qu'il SE VOIT (≥ 44 px, dans l'écran). Un vrai
  inconnu pouvait déjà avancer (« Passer cette étape » et « Plus tard » visibles) : pas de défaut de code.
- La rangée d'une conversation : `data-conv` ou, dans le fil « Tous » (FilsTous, l'écran actuel), `data-fil` + `data-cible`.
  L'ancien sélecteur (`data-conv-id`) ne désignait rien.
- L'inconnue continue en Gratuit : Messages est en aperçu (décision du 21 déc.). L'étape 10 vérifie que toucher la
  conversation montre LA carte d'offre d'une nouvelle cliente (jamais « a pris fin »), avec un seul geste.
- La feuille « compte relié » (src/CompteRelie.jsx) s'ouvre après « Bien démarrer » : mesurée comme un écran, puis fermée.
- À 1512, « l'extension n'est pas encore branchée » (relevé par le train) était INTERMITTENT : la vraie extension, quand elle se
  lie au compte VRM, le dit à la page (`notifierApp({ type: 'session', etat: 'liee' })`, relayé par bridge.js en
  `{ __vmr: 'evt', evt }`) et l'app relit son état aussitôt ; la fausse ne postait que `ready`, que l'app ignore quand elle a
  déjà un état. L'app ne l'apprenait qu'au battement suivant (20 s) contre 15 s d'attente du banc. La fausse extension émet
  maintenant le même `evt` (forme exacte de background.js). L'accord des jetons (5.706) est un choix DANS l'extension (ce
  qu'elle écrit dans `vinted_accounts`) : rien ne passe par la page, le banc pose directement le compte capté.
- `parrainage-ecran.cjs` (hors CI) suit le nouveau dessin (E11 : code dans la carte, « Changer ») et la phrase courte de
  l'inscription (E9). Ses deux rouges E7 « remise visible avant S'abonner » existaient avant et ne touchent pas ce lot.

## Preuves

- Avant : les 6 rouges sur l'arbre de départ (D3 900/1026, D4 « ailleurs » à 1512, étapes 8 et 10).
- Mutations, chacune construite et jouée à 1512 : `codeDansCarte` forcé à faux ⇒ D3 rouge (1026) ; `iaIci` relit la porte du
  plan ⇒ D4 rouge (« ailleurs », phrase de l'appareil) ; la ligne `nouveau` du Gratuit retirée ⇒ étape 10 rouge (« Ton
  abonnement a pris fin »), tout le reste vert (153/1).
- Final : 340 verts, 0 rouge (390 et 1512, avec et sans parrain). Captures regardées en clair et en sombre à 390 et 1512.
- Audits verts : traduction, article-pas-paire, parrainage-22dec (regex suivie), abonnement-propre, acces-payeur,
  plans-solo-pro, parrainage-carte, premier-lancement, ia-sans-cle.

## Suite — banc parrainage-ecran E7 : « le prix payé, dit avant S'abonner » (piège légal n° 5)

**Le banc ET l'écran étaient en défaut, chacun le sien.**
- Banc (hypothèse périmée) : il servait un abonnement sans `offres`. Depuis la vitrine à 4 offres, sans offre ouverte
  aucun « S'abonner » n'est rendu, d'où les 2 rouges. Avec les offres servies, la carte « −10 % » était bien avant le bouton.
- Écran (vrai défaut, mesuré avec les offres servies) : le récapitulatif juste avant « S'abonner » disait
  « 19,99 € par mois » alors que le paiement pose −10 % le 1er mois (code de parrainage, sinon coupon de bienvenue) : 17,99 € payés.
  Il ne disait pas non plus le −30 % / −10 % à vie. Et à l'année, il disait 199,90 € (10 × le mois) au lieu de 199,99 €.
- Correction : une seule règle serveur `remisePremierPaiement` (api/_lib/offres-serveur.js) est lue par `mode=checkout`
  (qui pose le coupon) et par `mode=abonnement` (`remisePremierMois`). L'écran (`recapPaiement`/`remisesDe`) dit :
  « Premier mois : 17,99 € (−10 %), puis 19,99 € par mois… » et « Si tu es parmi les 20 premiers à payer : −30 % à vie,
  soit 13,99 € par mois dès le 2e paiement » (le 21e au 100e : −10 %, 17,99 €). La remise « à vie » est posée au
  1er paiement réussi, donc elle vaut dès le 2e. Un code partenaire de plus d'un mois est dit sans chiffre inventé.
  À l'année : `PRIX_ANNUEL_CENTIMES`. Textes en 5 langues.
- Preuves : le banc E7 (6 contrôles) est rouge sur 884f1035ce (« 19,99 € par mois ») et vert après.
  audit-offres-serveur R1 + 7 mutations attrapées (`--prouve`, 39/39). six-pieges : l'année attend `PRO_AN`.
- Non traité : la porte `AbonnementRequis` (App.jsx, accès fermé sans lecture, cas rare) dit encore le prix plein.

## Suite — prix avant paiement et paiement-bout-en-bout (23 déc.)

- `AbonnementRequis` (porte) lit la même règle que l'abonnement : `RecapPaiement` partagé (`src/abonnement/RecapPaiement.jsx`), alimenté par `remisePremierMois` que la route `abonnement` calcule avec `remisePremierPaiement` (`api/_lib/offres-serveur.js`, le MÊME calcul que la session de paiement). La porte paie `plan: 'pro'`. Un code partenaire tapé relit le prix avant d'aller chez Stripe.
- `scripts/audit-prix-avant-paiement.cjs` : trouve chaque écran qui ouvre le paiement et exige le récapitulatif partagé avant le bouton, aucun prix fait à la main ; `--mutations` 9/9. Rouge sur la pointe du train d'avant (6). Il a trouvé un vrai défaut : la phrase « abonnement expiré » disait `prixLisible(e.prix)` (19,99 €) à une filleule qui payerait 17,99 €.
- `paiement-bout-en-bout` était rouge parce que le BANC était périmé (Solo, essai chez Stripe, jours offerts, extrait net en aperçu, bouton « Résilier »), pas l'app. Il suit maintenant la grille du 22 déc. et vérifie en plus le prix payé avant « S'abonner » et le coupon posé dans la session. 41 verts ; `--prouve` 6/6 (même carte acceptée, remise dite mais pas posée, Tout VRM jamais bridé…).
