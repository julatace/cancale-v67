# Finitions, 17 décembre 2026

Ce que Julien a demandé le 17 décembre :
- « Tu as une énorme structure de faite, mais maintenant c'est dans les finitions qu'il faut être parfait. Que tout soit beaucoup plus fluide, beaucoup mieux, de beaux rendus, beaucoup plus intuitif. »
- Puis : « de beaux interrupteurs, un bel accompagnement, de bonnes explications, pas trop de texte, pouvoir tout contrôler soi-même ; inspire-toi d'Apple et de l'app actuelle ».

## Comment les écrans ont été regardés

**L'outil.** Un outil de regard, hors du dépôt, s'appuie sur `design-passe.cjs` et sur la base inventée de `rendu-sites`. Cette base contient Vinted sur 3 comptes, plus Leboncoin, eBay et Vestiaire remplis.

**Les réglages de capture.** En 390 tactile et en 1512, en sombre et en clair, sur :
- Aujourd'hui, Annonces, Ventes, Achats, Colis, Messages, Favoris ;
- Argent, Compta, Statistiques, Stock, E-mails ;
- les espaces Leboncoin, eBay et Vestiaire ;
- Menu, Paramètres, Mes comptes, Connexions, Communauté ;
- la fiche d'un article et « Publier ailleurs » ;
- les mêmes écrans sur une base vide, puis à 250 ms et à 1 s après l'ouverture.

⚠️ **Le design actuel (v4) ne se voit qu'avec `BANC_DESIGN_V2=defaut`.**
- Sans ce réglage, `_garde-reseau.cjs` demande l'ancien DOM (`vrm_banc_dom_ancien`).
- La première série de captures montrait donc un écran qui n'existe plus chez Julien : double titre « Messages / Messages », marges de 16 et de 32 mêlées…
- Ces défauts-là ne sont pas dans la liste ci-dessous.

⚠️ **Le 17 décembre, la machine était saturée** par les compilations et les audits de plusieurs agents.
- Quand la mémoire manque, le cgroup tue d'abord Chromium (`oom_score_adj` 200). Beaucoup de rendus en 390 finissaient en « Page crashed ».
- Des écrans sont restés en squelette plus de 4 s.
- Un « Page crashed » n'est donc pas un défaut de l'app. Il faut relancer par `lourd.sh` (verrou partagé, deux tâches lourdes à la fois), une largeur et un thème à la fois.

## Défauts, du plus visible au moins visible

Les écrans sont regardés en 390 sombre, sauf mention contraire.

Colonne « propriétaire » : « — » veut dire que le fichier est libre. Sinon, c'est la branche ou la PR qui le tient le 17 décembre : on note le défaut sans y toucher.

| # | défaut | écran | propriétaire | état |
|---|---|---|---|---|
| 1 | **Six dessins d'interrupteur.** Menu : pouce gris sur piste grise, presque invisible. Mes comptes : piste blanche, pouce noir. Communauté : vert iOS `#34C759`, or le vert est réservé à une hausse. Profil : case native de 44 × 26 (`accent-color`). Réglages : `vrm-switch`. eBay : un dessin en style en ligne. Discrétion : 44 × 26. | partout | — | **corrigé** (`claude/finitions-interrupteurs-17dec`) |
| 2 | **L'attente des écrans de « Plus » colle aux bords.** Le squelette va de 0 à 390 px. Les cartes de l'écran fini sont dans la marge de 22 px. À l'arrivée, tout rentre de 22 px d'un coup. Cause : `.vrm-skeleton.is-lignes > .n-groupe-carte { margin: 0 }`, et la règle v4 des marges exclut `data-espace="autres"`. | Paramètres, Connexions, Communauté, Extension | — | **artefact de l'ancien DOM** : sous `defaut`, Paramètres attend avec la forme de l'écran (voir dessous) |
| 3 | **L'attente de Messages n'a pas la forme de la liste.** Elle montre une carte par rangée, alors que la liste arrive en un seul groupe. Ses pilules n'ont pas non plus la largeur des vraies. | Messages | #2141, #2031, #2034 (FilsTous.jsx) | noté |
| 4 | **Des cases dont la valeur est « — » en grand.** La vrm-design les interdit (AJOUT 3.3) : une carte sans valeur ne se montre pas, une ligne grise la remplace. Le « pas su » de §5 reste dit, mais en une ligne. Exemples : Favoris (« — Cette semaine », « — Écrits »), Aujourd'hui (« — En attente », « — Disponible »), Argent (« Reçu — »), fiche (« — Achat »). | Favoris, Aujourd'hui, Argent, fiche | #2080 (Aujourd'hui, fiche) ; Favoris : `RelanceFavorisCarte.jsx` (2 PR) | noté |
| 5 | **États vides disparates.** Annonces : petit bouton gris centré à mi-hauteur. Ventes, Achats et Messages : grand plein blanc pleine largeur, icône en haut. Stock : texte aligné à gauche, plein noir. Favoris vide : cases vides et « Envoyer » éteint. L'icône est posée entre 130 et 300 px selon l'écran. | vides | Annonces : `claude/annonces-filtres-17dec` | à unifier par `src/natif/Vide.jsx` |
| 6 | **Argent : deux dessins de liste sur un même écran.** « Vendu / Reçu en décembre » est un groupe à filets (rayon 22). « Gains et argent reçu », « Dépenses et frais » et « Rapports à partager » sont des pilules séparées (rayon ≈ 28). Comme dans les Réglages d'iOS, il faudrait un seul groupe. Un trou d'environ 200 px sépare aussi « Ventes finalisées — » de sa phrase. | Argent | ArgentMois.jsx (2 PR) | noté |
| 7 | **« Transporteur inconnu » répété sur chaque rangée** (120 fois dans Achats, sur chaque vente dans Ventes). Selon §7, une même phrase sur chaque ligne n'est qu'une phrase : elle va dans l'en-tête du groupe. La ligne peut garder sa hauteur (onglets-v3 V11). | Ventes, Achats | #2103 (Ventes.jsx), AchatsV3.jsx (3 PR) | noté |
| 8 | **Trois dessins de « sans photo ».** Ventes : tuile avec l'icône image. Achats : silhouette sans tuile. Aujourd'hui : tuile avec une lettre (« E », « L »). | Ventes, Achats, Aujourd'hui | idem | noté |
| 9 | **Rangées de hauteurs inégales dans Ventes.** Quand une vente a un prix, son titre passe sur deux lignes (« Nike Air Max / 1 · 36 »). Sans prix, il tient sur une. | Ventes | #2103 | noté |
| 10 | **Le contenu change de forme pendant le chargement.** Ventes : « En cours — » puis le nombre ; « Imprimer » gris puis blanc. Argent : « Vendu en décembre » sans valeur à côté de « Reçu — ». Les blocs, eux, ne bougent pas (`rien-ne-bouge`). | Ventes, Argent | — | noté |
| 11 | **Les espaces Leboncoin, eBay et Vestiaire ne se ressemblent pas.** Les icônes des rangées mesurent environ 12 px, contre 20 à 22 ailleurs. Leboncoin et Vestiaire n'ont que trois rangées nues. eBay a une autre structure (titre, phrase, liste, plein). §2.11 demande les mêmes gestes partout. | espaces | `claude/brancher-sites-17dec`, `claude/places-fixes-17dec` | noté |
| 12 | **Deux segmentés « Jour · Semaine · Mois » dans le même défilement.** | Aujourd'hui | #2080 | noté |
| 13 | **E-mails : la pastille du code (« 300 000 ») coupe le titre** (« Votre colis 418000… »). | E-mails | — | noté |
| 14 | **Annonces et Argent restent en squelette plus de 4 s** quand la machine est chargée. C'est une question de vitesse, pas de dessin ; `budget-vitesse` n'a pas été touché. | Annonces, Argent | `claude/annonces-filtres-17dec` | noté |
| 15 | **« Bordereaux auto » (Compta, ancien écran) est encore un bouton texte** « … : activés », avec du français écrit en dur. Il garde son `role="switch"` (permis par l'audit) en attendant d'être traduit et redessiné. | Compta | — | noté |
| 16 | **« Vendu cette semaine · pas tout lu »** : la somme connue, sans dire ce qui manque ; Argent « au moins X € » au-dessus de « N prix manquants » ; Achats du jour « au moins · 2 sans prix » (Julien : « fais pas le inférieur ou égal »). | Aujourd'hui, Argent | — | **corrigé** (`claude/finitions-au-moins-17dec`) : la somme connue, le manque nommé dessous |
| 17 | **Trois rayons et deux encres pour le bouton plein** (27, 999 et 8 px ; noir pur #000 au téléphone sur Connexions, Extension, eBay). | Connexions, Extension, eBay | — | **corrigé** (`claude/finitions-plein-17dec`) : 999 px, 54 / 44, le jeton |
| 18 | **Paramètres : deux squelettes de suite** (celui de l'écran, puis trois rangées génériques du morceau chargé à la demande), aucun à la forme de l'écran. | Paramètres | — | **corrigé** (`claude/finitions-chargement-17dec`) : une seule attente, recherche · compte · rubriques au pixel |

### Revérifié sous `defaut` : ce qui n'existe pas chez Julien

Ces défauts venaient de captures prises sans `BANC_DESIGN_V2=defaut` (ancien DOM) ; rien n'a été changé pour eux :
- audit visuel #2 (bénéfice coupé « 578,00 ( »), #3 (deux h1), #5 (accent du plein différent à l'ordinateur) ;
- audit UX #19 (le squelette d'Achats qui ne finit pas), #22 (grille d'icônes de Réglages), #26 (l'île « Mis à jour » sur la ligne d'alerte : dans la v4 l'alerte est à y ≈ 90, sous le titre) ;
- la capture « Vendu · mois … au moins », photos sur la courbe, bénéfice sur 3 lignes (ancien Aujourd'hui).

## Ce qui est fait

### Un seul interrupteur (`claude/finitions-interrupteurs-17dec`)

**Le composant.** `src/natif/Interrupteur.jsx`, aussi exporté par `src/natif/index.js`.
- Props : `actif` (ou `on`), `onChange(nouvelEtat)`, `libelle` (ou `label`), `indisponible` (ou `disabled`), `attrs`.
- Trois formes :
  - `element="case"` : une `<input role="switch">`, comme avant ;
  - `element="bouton"` : un `<button aria-checked>` ;
  - `dessin` : le dessin seul, dans une rangée-bouton qui porte déjà `role="switch"`.

**Le dessin.** Classe `n-switch` dans `src/natif/natif.css`, couche `vrm-v3`.
- Piste de 51 × 31, pouce blanc ombré de 27, zone de 44 au doigt.
- Glissade avec un léger ressort (320 ms) ; le pouce s'étire quand on appuie.
- « Réduire les animations » coupe la glissade.
- Allumé : piste à l'encre, jamais en vert. La nuit, le pouce est noir sur la piste claire.
- « Pas su » : le pouce reste au milieu.
- Les anciennes classes restent posées, pour les bancs qui les cherchent.

**Les écrans qui passent par lui :**
- `Rangee` (natif) et `RangeeIos` (`composants/Ios.jsx`) ;
- Réglages : toutes les rangées, et « dans les totaux » des comptes reliés ;
- paramètres eBay ;
- Ma journée perso, Aides ;
- `CompteRelie` ;
- Menu (« Cacher les montants », « Mode présentation ») et Profil ;
- Communauté (Accompagnement, Groupes Pro, Formateur) ;
- Discrétion (le dessin dans la rangée).

**Les gardes :**
- `scripts/audit-interrupteur-unique.cjs` vérifie trois choses : aucun `role="switch"` écrit à la main, la taille du dessin, le mouvement réduit. Il trouve 18 défauts sur origin/main ; `--mutation` tue ses 4 mutations.
- `scripts/bancs/interrupteurs.cjs` tourne en 390 et 1512, clair et sombre, sur Menu, Mes comptes, Notifications et Apparence. Il vérifie que chaque interrupteur visible porte le dessin et la forme 51 × 44 / 31 / 27, qu'il n'y a qu'une couleur par état, que le pouce est à sa place, qu'un toucher bascule et que le mouvement réduit est respecté.
