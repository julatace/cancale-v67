# 24 déc. 2026 — Vieilles PR du 17 déc. (#2214, #2180, #2176, #2173) amenées sur le train app 7

Branche `claude/vieilles-pr-a-24dec`, partie de `claude/train-app-7-23dec` (extension 5.799.0, inchangée). Quatre PR
du 17 déc. en conflit avec `main`, dans aucun train. Pour chacune : son but comparé à ce que fait déjà le train, puis
un vrai merge ou un report à la main de ce qui manque ; ce qui est dépassé n'est pas repris, et ce qui l'a remplacé
est nommé. Les PR ne sont ni fermées ni commentées (geste du coordinateur).

## #2214 `ventes-entete-17dec` — DÉPASSÉE pour l'essentiel ; deux morceaux reportés à la main
- **En-tête segmenté (3 statuts + « ⋯ ») et rond « Filtrer » sites/comptes** : remplacés par la rangée de puces B
  (`StatutsChoix`, 18-19 déc., `2026-12-18-statuts-maquettes.md` : « une ligne, tous les statuts visibles avec leur
  nombre », choix de Julien) puis par les espaces de site du 23 déc. (`2026-12-23-navigation-sites.md` : le site EST
  l'espace, la rangée Plateforme est cachée dans un espace). « Toutes » sans nombre contredit la règle B (« un zéro su
  s'écrit », annonces-finition P1/P2) : non repris.
- **Rangées de Ventes** (prix toujours à droite, photo 56, silhouette) : remplacées par les rangées « comme Kops »
  (`2026-12-18-rangees-articles.md`) ; la vignette sans photo dessine déjà le glyphe « image » (`Vignette`).
- **Feuille Filtrer d'Annonces (#2156)** : déjà sur le train.
- **Reporté** : `titreTaille` / `titreSansTaille` comparent la taille en nombre (« 36,5 » = « 36.5 ») et ne redisent
  pas une taille nue en fin de titre (capture de Julien du 17 déc.) — `scripts/audit-titre-taille.cjs` (4 rouges sur le
  code d'avant, rouge par mutation) ; `facetteUtile` cache une section de la feuille Filtrer sans valeur connue
  (`audit-annonces-facettes` U1-U2, mutation « utile »). La marque entière des bancs était déjà réglée sur le train
  (`_marque-banc.cjs`, 21 déc.), seulement exportée pour l'audit (B1).

## #2180 `sites-suite-17dec` — DÉPASSÉE pour l'essentiel ; les correctifs reportés à la main
- **Un seul nom « Mes sites » / « Extension » / « Navigateurs »** (≈ 100 fichiers de textes) : le train a renommé
  depuis — « Comptes et sites » (3322baf14) et « Mes navigateurs » (63a9830d5). Non repris.
- **Espaces Leboncoin / Vestiaire « riches » (4 cases, `EspaceSite.jsx`)** : un site prouvé n'ouvre plus cette page,
  il ouvre SON espace (barre du site, 23 déc. ; `App.jsx` `espace_<site>` ⇒ `NAV_ESPACE.aller`) ; et Leboncoin /
  Vestiaire sont « Bientôt » pour les clients depuis le 22 déc. (`src/plateformesOuvertesApp.js`). Non repris.
- **Mes comptes rangé par site, sans le grand bouton** : le train garde LE bouton « Ajouter un compte » (une-verite du
  12 déc.) et le groupe « sites à ajouter » (20 déc., premiers-pas-sites) ; `plateformes-visuel-22dec` (pas encore dans
  un train) refait aussi « Mes comptes par site » : à trancher là-bas. Non repris.
- **Reporté** : « Moi », « Mon compte »… jamais pris pour un pseudo (`nomLu`, `aPseudoLu`, src/comptesLies.js) ;
  « Compte Leboncoin 1, 2… » au lieu de « n° 8442aaaa » (Mes comptes, Connexions ; `rangsSansPseudo`,
  src/aDistance/comptesParSite.js réduit à cette règle) ; « Mes annonces » Leboncoin jamais lue ⇒ « — », jamais 0
  (`enLigneAutres`) ; barre latérale « 5 comptes · 3 sites » (`phraseComptesLaterale`) ; Connexions : « Ce navigateur ·
  l'extension est là » au lieu de « Aucun navigateur », versions en mots (numéros au survol), un cadenas par compte et
  sa raison une fois ; Stock sans compte Vinted : « Ajouter un compte ». `audit-mes-comptes-sites` réduit à ces règles
  (20 verts, 11/11 mutations) ; banc `connexions-extension` juge la version sur ses `data-*`.

## #2176 `etats-erreur-17dec` — FUSIONNÉE (vrai merge, union)
- Repris : la cause de la panne (`causePanne` : 429 ⇒ heure de reprise, quota), la panne dite UNE fois
  (`PanneDiteEnHaut` partout, eBay · Gérer compris), « — » au lieu des attentes sans fin (AttenteEcran, Ventes, Argent
  v4, Ma journée), F3 (préparation finie sur échec), F5, F6 (`zeroSansCompte`), F13 (MettreAJourVRM suit le réseau).
- Gardé du train (plus récent) : F1 « 3 lignes nettes sans abonnement » est DÉPASSÉ par « rien de réel lisible »
  (21 déc., `2026-12-21-apercu-tout-flou.md`) — `apercu.js` et le banc `abonnement-propre` restent ceux du train ;
  Ma journée vide garde la règle CSS du 17 déc. (`AvecHaut` non repris) ; Ventes ne cache plus la section sous une
  panne (19 déc.) ; les gestes des vides et le porte-monnaie du train sont gardés.

## #2173 `accessibilite-17dec` — FUSIONNÉE (vrai merge, union)
- Repris : limite des champs de connexion en sombre (A-1), titre d'annonce Leboncoin / Vestiaire en bouton au clavier
  (A-2/A-3, avec la marque « Nouveau » du train), « Branché » annoncé (A-6), A-10, vert lisible en clair (A-11), A-15,
  A-16 (pilule Priorité), A-20 (S/M/L 44 px), A-21, barres du CA à 50 % de l'encre, feuille v4 qui garde le focus,
  « Ajouter un achat » au téléphone, lien « À trancher » en v4, bancs réparés.
- Gardé du train (plus récent) : l'interrupteur partagé (#2150, `InterrupteurPasSu`) au lieu de l'Ios.jsx de la PR ;
  le gris faible sombre de « noir-vivant » (#8A8A91) ; A-18 et A-19 déjà faits le 22 déc. (`accessibilite-22dec`) ;
  l'état vide en `<div>` (22 déc., axe p-as-heading) au lieu du `<h2>` ; pas de 4e case vide sous 3 ventes.

## Vérifications
Voir le rapport de la session (machine partagée très chargée : charge 150+, un build tué par manque de mémoire).
