# 1er déc. 2026 — Communauté : groupes « pro » (branche `claude/communaute-pro`)

Julien, mot pour mot : « Communauté, je n'aime pas du tout le design de la création du groupe. Il faut que ce soit
beaucoup plus professionnel : on parle de personnes qui font des accompagnements avec plusieurs milliers
d'utilisateurs, ça doit être parfait, irréprochable. Les classements, pareil : un vrai système de podium, de courbes,
de vraies analyses par marque, par modèle. Là ça fait encore trop vibe codé. »

## Mesuré avant de coder (vraie base, lecture seule, 1er déc.)
- 025 appliquée (22 fonctions `vrm_accomp_*`, 3 tables) ; **0 groupe, 0 adhésion, 0 partage**.
- 046 (coucous, photo du groupe) et 032 (formateurs) **pas appliquées**.
- La 025 bornait un groupe à **200 membres et 100 demandes**, et `vrm_accomp_lire` rendait **tous les membres avec
  leurs chiffres et leur détail** (jusqu'à 256 Ko chacun) : impossible à 2 000.
- Aucun rôle (coach), aucune règle de groupe, aucune visibilité, aucun bénéfice, délai ni marque partagés.

## Ce qui est fait
### Migration `supabase/migrations/051-communaute-groupes-pro.sql` — **APPLIQUÉE** en production (constaté le 2 déc. en lecture seule : anon et PUBLIC n'exécutent aucune `vrm_accomp_pro_*` ; les 16 entrées aux sessions, `vrm_accomp_pro_effacer` à la clé de service)
Posée SUR la 025 sans la changer (ses 22 fonctions identiques avant/après, vérifié par l'audit). Aucune
suppression dans le fichier. Quatre tables (RLS forcé, aucun droit) et 31 fonctions (dont 16 ouvertes aux sessions et 1 à la clé de service, SECURITY DEFINER) :
- **Réglages** (`vrm_accomp_pro_groupes`) : visibilité `invitation` (chaque demande validée) ou `public` (le lien
  suffit, partage RIEN par défaut), **règles** (2 000 car.), plafond **5 000** (10 000 au plus).
- **Rôles** (`vrm_accomp_pro_roles`) : propriétaire (le créateur) · **coach** (nommé par le propriétaire parmi les
  membres acceptés : valide/refuse, retire un membre — jamais un coach —, voit ce que chacun partage avec
  « l'équipe ») · membre. Le texte du partage dit « le propriétaire et les coachs » AVANT le choix.
- **Vitrine** (`vrm_accomp_pro_vitrine`, par adhésion, **FAUX par défaut**) : `classement` (son nom et ses chiffres
  visibles des AUTRES membres) ; `analyses` (ses ventes, anonymes, dans les analyses par marque/modèle).
- **Ce que l'app du membre publie en plus** (`vrm_accomp_pro_partages`) : `perf` (par semaine/mois/année : ventes au
  coût connu, leur vendu, leur coût, ventes datées, délai médian) au niveau « chiffres » ; `analyses` (600 ventes :
  jour, marque, modèle, prix, délai) seulement si `analyses` est allumé. La base ne lit toujours aucune donnée du membre.
- **Déclencheurs** sur les tables de la 025 : toute sortie (refus, retrait, départ, partage baissé, groupe fermé,
  « Fermer mon compte ») efface perf/analyses, retire le rôle, éteint la vitrine — même par une fonction de la 025.
- **Lire à l'échelle** : `vrm_accomp_pro_lire` ne rend que des COMPTES ; `vrm_accomp_pro_membres` pagine (recherche,
  filtre, tri, 100/page) ; `vrm_accomp_pro_classement` rend les chiffres d'une période (null = pas su, `at` pour dire
  « au moins ») ; `vrm_accomp_pro_courbes` (≤ 8 membres, 12 périodes, médiane du groupe à partir de 5) ;
  `vrm_accomp_pro_analyses` (agrégées, **une ligne n'apparaît qu'à partir de 3 vendeurs**, le reste compté « masqué »).

### Route — `api/_lib/groupesPro.js` (actions `pro-…` de `api/compte.js?mode=communaute`, toujours 12 fonctions)
Jeton de l'appelant ; 051 absente ⇒ 503 `non-installe` ; `effacerGroupesPro` appelé par « Fermer mon compte » AVANT la 025.

### L'app
- `src/communaute/GroupesPro.jsx` — l'onglet Groupes : liste « que tu animes » / « rejoints » ; **page du groupe** :
  chiffres clés (membres / places, partagent, à valider, coachs), onglets Membres · Classement · Marques et modèles ·
  Règles ; **membres paginés par la base** (recherche différée 220 ms, filtres avec comptes, tri, 50/page, Accepter /
  Refuser en ligne) ; **fiche d'un membre** (bénéfice et délai du mois, sa courbe contre la médiane, la vue de la 025,
  nommer coach / retirer) ; **réglages** (nom, description, accès, règles, nouveau code, fermer) ; côté membre : son
  partage, ses deux interrupteurs de vitrine, les règles, quitter. **Tant que la 051 manque : l'ancien parcours (025).**
- `src/communaute/CreerGroupePro.jsx` — **créer en 4 étapes nommées** (Identité · Accès · Règles · Vérifier) :
  logo (si 046), nom/description avec compteurs, accès en cartes, les trois rôles expliqués, modèle de règles,
  garantie « rien par défaut », récapitulatif avec « Modifier » par bloc ; erreurs dites sous le champ (aria-invalid,
  focus) ; puis l'invitation (lien, code, QR, Partager).
- `src/communaute/ClassementPro.jsx` — **podium** (2·1·3, socles, plaques), liste classée fenêtrée (50, « Voir 50 de
  plus », ta place épinglée), non classés avec LEUR raison, période Semaine/Mois/Année, métrique Ventes/Vendu/
  Bénéfice/Vitesse ; **courbe** (2 membres au choix + médiane du groupe, réticule, étiquettes directes, légende, vue
  en tableau) ; **analyses** par marque / par modèle (ventes en barre, prix médian + intervalle p25–p75, délai médian,
  vendeurs ; tri ; 30 j / 90 j / 12 mois ; couverture et « masquées » dites).
- `src/communaute/groupesPro.js` — les règles pures (périodes, `etatPublication`, `valeurDe`, `classer`, `podium`,
  `perfPartage`, `analysesPartage`, `releveGroupe`, `erreurChamp`) et la publication (`publierPro`, `ecouterPartagePro`
  monté dans AppCoeur ; le relevé du groupe est rangé par Statistiques, sur l'appareil).
- Couleurs des données : **deux** teintes validées par le script de la skill dataviz (clair `#3366B8`/`#00897B`,
  nuit `#5E92E3`/`#23A892`, toutes vérifications passées), médiane en gris tireté ; aucun orange/ambre/violet ; le
  rouge n'apparaît pas. `studio-reste.css` exclut les `gp-*` de ses règles `!important` de boutons et de champs.
- 298 textes en 5 langues (`src/i18n/langues/*/groupesPro.js`) ; « Quoi de neuf » `groupes-pro`.

## Règles tenues (§5)
« Pas su » = null, « — », hors classement avec sa raison (rien publié, publié avant la période, aucun coût connu,
moins de 3 ventes datées) ; publication de plus de 24 h dans une période pas finie ⇒ « ≥ » ; bénéfice sur les ventes
au coût connu seulement, couverture « sur N ventes de M » ; le modèle reste une statistique (`modeleSur`), jamais une
identité ; rien d'un membre n'est montré aux autres sans SON interrupteur ; les analyses ne nomment personne.

## Preuves
- `node scripts/audit-groupes-pro-sql.cjs` — la 051 EXÉCUTÉE sur un Postgres jetable (socle + 018-020 + 025) :
  **97 verts**, dont 2 000 membres (page 39–91 ms, recherche 23–56 ms, classement 353 ms) ; `--prouve` **11/11**.
- `node scripts/audit-groupes-pro.cjs` — règles pures (chiffres à la main) + vraie route : **36 verts** ; `--prouve` **8/8**.
- Banc `scripts/bancs/groupes-pro.cjs` (vrai `api/compte.js`, faux PostgREST aux règles de la 051, groupe inventé de
  2 000 membres + 37 demandes) — 390 tactile et 1512, clair et sombre : **183 verts**. Mutations du faux : « un membre voit tout le monde » ⇒ 4 rouges ; « pas su rendu 0 par la base » reste vert car l'écran tient SA règle (publication absente ⇒ pas su), prouvée par la mutation `pas-su-zero` de `audit-groupes-pro`. Contrôle « Copier tient dans l'écran » rouge sur le build d'avant la relecture 2, vert après. Mesuré : membres 70–120 ms, recherche 270–360 ms (saisie différée 220 ms comprise), classement de 1 248 classés 175–215 ms ; 1re rangée de membre à 650–740 px sur un écran de 844 (la coque de Communauté prend ~430 px au-dessus). Podium, rangs 4-50,
  bénéfice, vitesse, courbe et médiane, analyses : **recalculés à la main dans le banc** ; vie privée : aucun e-mail ni
  compte rendu (le faux en glisse exprès), un membre ne voit que ceux qui ont allumé « classement ».
- `audit-accompagnement` (40, le faux marque la 051 absente), `audit-fermer-compte`, `audit-traduction`,
  `audit-quoi-de-neuf`, `audit-boutons`, `audit-icones`, `audit-couleurs-anciens-ecrans`, `audit-tdz`,
  `audit-coherence`, `audit-fonctions-api`, `audit-variables` verts ; `npm run build`.
- Captures avant/après : `docs/design/avant-apres/communaute-*`.

## Geste de Julien
1. ~~Appliquer la **051**~~ — faite (2 déc.). Vérifier : `select count(*) from pg_proc where proname like
   'vrm\_accomp\_pro\_%'` ⇒ 31 ; 4 tables `vrm_accomp_pro_*` en RLS forcé.
2. (Pour le logo du groupe) appliquer la 046.

## Ce qui reste / non fait
- Les coucous (046) et l'espace formateur (032) restent dans l'ancien parcours : le nouvel onglet ne les montre pas
  (aucune des deux n'est appliquée en production).
- Le délai et les marques partent seulement d'un appareil qui a ouvert Statistiques (relevé local).
- Pas de notification au propriétaire quand une demande arrive (inchangé).
- Le classement PUBLIC de la carte (019, nombre de ventes) n'est pas touché.

## 2 déc. — avant fusion
- `rls-migrations.test.mjs` ne lit pas la boucle dynamique du §18 : les mêmes retraits sont écrits un par un
  (`revoke execute … from public, anon` ; `effacer` aussi `authenticated`), juste après la boucle et avant les `grant`.
  Sans effet sur la base (la boucle a déjà tout retiré ; la 051 est appliquée). Mutation : un retrait ôté ⇒ rouge 3 et 3b.
- Démarrage (budget-vitesse) : `groupesPro.js` n'est plus importé en dur par `App.jsx` ni `StatsBranche.jsx` (`import()`) ;
  les règles `.vrm-communaute` de `src/design/studio-reste.css` (chargé au démarrage) sont déplacées telles quelles dans
  `src/communaute/communaute-studio.css`, importé par `Communaute.jsx`. Ma journée 2006 Ko (plafond 2008), Ventes 1966 (1966).
  Captures du banc `groupes-pro` avant/après le déplacement : identiques au pixel près, hors QR (port) et défilement.
