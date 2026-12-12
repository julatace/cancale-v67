# 12 déc. 2026 — Paramètres propres (lot `parametres-propres-12dec`)

Regard extérieur n° 2 sur Paramètres et les écrans secondaires (captures de la revue : non versionnées). Règle suivie :
CLAUDE.md §2.10 (« pratique, pas chiant »), §7 (une phrase par bloc, 44 px, `tr()`), aucune règle de numérotation touchée (§5).
Branche `claude/parametres-propres-12dec`. Banc : `scripts/bancs/parametres-propres.cjs` (390 tactile sombre, 1512 sombre).

## Ce qui change

### Un seul réglage, une seule place
- **« Qui numérote ? »** : Étiquetage avait ses deux choix (et disait « À choisir » quand rien n'était posé) pendant que
  Numéros disait « VRM numérote pour moi ». Le choix vit dans **Numéros** (`NumeroEcritSetting`) ; Étiquetage montre UNE rangée
  « Qui numérote ? » avec la MÊME valeur (même règle : `vrm_numero_ecrit.actif`, jamais choisi = VRM) qui mène à Numéros.
  `valEtiquetage` ne dit plus « À choisir ». Aucune écriture changée (`ecrituresMethode` intact ; `audit-stock-etiquetage` vert).
- **Format d'impression** : « Tampons » avait un second sélecteur (A4 / 4 par page / Thermique + papier). Il suit maintenant le
  choix d'« Imprimante et bordereaux » (props `mode`, `papier`). Les pastilles portent le nom de `nomFormatImpression` (le même
  que la feuille d'impression de Ventes : « Classique · A4 », « Thermique · 10×15 » — plus de « cm » rogné).
  Jamais choisi (`formatRetenu(vrm_imprimante) == null`) ⇒ aucune pastille enfoncée et « À choisir » : la feuille de Ventes
  demande alors (même règle). Choisi ici OU là-bas ⇒ plus jamais demandé, toujours modifiable.
- Feuille « Ton imprimante » : les descriptions ne répètent plus le titre ; le rond de choix fait 20 px (8 avant).
- Aperçus des tampons pas dessinés : une place teintée de la carte, plus un rectangle blanc sur le noir.

### Réglages sans effet ou en double, retirés de la liste (rien de supprimé)
- « Google · Discord · Apple — Bientôt » : la rangée n'apparaît plus (la ligne Google ne se montre que si un fournisseur est ouvert).
- « Mon historique » : seulement si un autre site (Leboncoin, Vestiaire, eBay) est relié (`lireSitesPresents`, lecture scalaire ;
  pas su ⇒ la rangée reste).
- « Mes N° en attente · Aucun » : caché à zéro.
- « Mesure du démarrage » : rangée déplacée dans « Tes données » (le panneau où elle a un sens).
- Offres acceptées seules : un site dont tous les comptes sont « Aucun compte relié » n'a plus d'interrupteurs morts.
- « Enregistrer mes plateformes » : chaque interrupteur s'enregistre seul (au moins une plateforme gardée) ; le bouton ne reste
  qu'au premier choix (onboarding, non touché).
- « Choisir dans la liste » sous un choix déjà posé : seulement pour « Autre » (« Préciser mes catégories »).
- Communauté : plus de « ? » seul dans l'en-tête.
- Cartes d'Aujourd'hui : les flèches ↑/↓ (doublon de la poignée) passent au lecteur d'écran seulement.
- « Revoir la visite » et « Revoir les conseils » : hors liste (déjà dans « Aides des débuts » et l'interrupteur « Conseils »,
  qui rejoue les conseils quand on le rallume).
- Menu du téléphone : « Cacher les montants » et « Mode présentation » ne s'y montrent qu'ALLUMÉS (pour les éteindre d'un
  toucher), comme le Stream depuis #2005 (`audit-mode-stream`, `audit-stream-photos` verts) ; on les allume dans Apparence →
  Quand tu filmes.
- « Raccourcis clavier » : pas sur un téléphone sans clavier ; « Onglets de la barre » : pas à l'ordinateur (pas de barre du bas).

### L'aide en une entrée
- Mon compte → **« Équipe et aidants »** (Équipe · Lien pour ton aide · Partager le stock avec un aidant, ce dernier quittait Ventes).
- Aide → **« Obtenir de l'aide »** (Résoudre un problème · Centre d'aide · Écrire au support · Signaler un problème · Mes signalements).
- Parrainage : une seule entrée (la carte en double dans Abonnement est retirée ; `audit-parrainage-carte` P5b réécrit).
- Menu : « Mon compte » dit « Profil, abonnement, réglages » ; l'extension porte le nom de la colonne (« Brancher VRM ») ;
  Communauté a la même icône partout ; la colonne de l'ordinateur range « Brancher VRM », « Mes comptes », « État des actions »
  avec les gestes de l'extension, et « Communauté » / « Parrainage » sous « Entre vendeurs ».

### Mise en page
- Titres de page au téléphone : les paliers serrés de `TetePage` (`data-v3-serre`) reprennent la main sur la règle 34 px de v4 ;
  un mot n'est plus coupé (« Import des e-/mails », « Connexions de l'/extension », « Journal : ce / que VRM a fait »).
- Rangées à deux lignes là où le texte était rogné (Offres acceptées, Tout va bien) ; « Visite, mots expliqués… » → « Aides des débuts ».
- Écrire au support : plus d'« Annuler » à côté de la croix et d'« Envoyer ».
- Apostrophes droites → ’ dans les textes français de Paramètres (`cnx.`, `reglages.`, `etq.`, `confort.`), sauf ceux qu'un banc lit mot pour mot.
- Objectif du mois : plus de faux exemple « 2 000 » dans le champ.
- À l'ordinateur, un réglage ouvert reste dans les deux volets (sommaire à gauche, `data-pm-bureau-panneau`).
- Résoudre un problème : des rangées comme les autres listes (chevron à droite, séparateurs).
- Quoi de neuf : date d'inscription pas sue ⇒ toutes les nouveautés qui le concernent ; pas encore lu ⇒ rien d'affirmé
  (plus « Rien de neuf depuis ton inscription » à tort).
- Connexions de l'extension : la jauge pas sue ne laisse plus un « — » seul (lu comme un bouton de 6 px).
- SMS de colis : « Achats → À retirer » ; Raccourcis clavier : « Aujourd'hui » (plus « Ma journée »).

## Preuve
Banc `scripts/bancs/parametres-propres.cjs` (390 tactile et 1512, sombre, jugé sur des data-*) : sur le code d'avant (`073bcac172`), 2 OK / 32 KO (seul G « Signaler ouvre sans erreur » passe : il fonctionnait déjà) ; après, 17/17 à 390 et 17/17 à 1512. Captures avant/après hors dépôt (dossier de session).

## Geste de Julien
Aucun.
