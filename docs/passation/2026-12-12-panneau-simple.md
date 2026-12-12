# 12 décembre 2026 — Le panneau simple (branche `claude/panneau-simple-12dec`, extension 5.625.0, `panneausimple`)

Décisions de Julien du 12 déc. (transmises par la session principale), « pratique, pas chiant » (§2.10) appliqué au panneau
de l'extension (`vinted-sync-extension/vrm-badge.js`). Aucun garde-fou touché : `garde`, plafonds, rythme des favoris, ordre
de la republication, listes blanches `ECRITURES_*` — inchangés (leurs audits verts, non modifiés).

## 1. Ce qui change

**Navigation.** Cinq onglets : Accueil · Favoris · Annonces · Ventes · Messages (+ Paramètres en bas).
- « Automatisations » est une page de Paramètres (groupes ci-dessous). « Santé » = UNE ligne de l'Accueil (« Pourquoi ? »
  déplie le détail). « File d'actions » = une BANDE en tête de page (`fileBandeHtml`, `[data-file-bande]`), seulement quand
  quelque chose tourne ; dépliée, la file entière.
- Un onglet rangé `file` / `sante` (`vrmCarteOnglet`) est RÉÉCRIT vers `accueil` (`MIGRE_ONGLET6`) : jamais une page vide.
- Leboncoin / Vestiaire : un onglet n'existe que si sa liste LUE de CE site n'est pas vide (`pageMontree6`) ; Favoris =
  Vestiaire seulement (Leboncoin ne dit pas qui aime). Plus jamais « liens ci-dessous » sur une page vide.

**Automatisations : 4 groupes, comme Vintex** (`AUTO_GROUPES6`), dans Paramètres :
- Messages aux favoris : favoris (auto), lot aux favoris, filtres des favoris ;
- Offres et paliers : Agent VRM, offres auto, paliers, relance des offres ratées, réponses rapides ;
- Baisse de prix : baisse par règle, cycle de vie, brouillons préparés, sauvegarde, dressing ;
- Après-vente : une rangée PAR message (bordereau, message de vente, finalisée, relais, évaluation, 5 étoiles), stock auto,
  retirée partout.
- UN interrupteur par rangée (`autoSwitch6`, `role="switch"`), qui porte l'ATTRIBUT d'avant (`data-rf-auto`,
  `data-ra-bascule`, `data-bm-bascule`) : même écriture, même confirmation « Oui, allumer » qu'avant. Pas su ⇒ « — ».
- Plus de « Enregistrer », « Réinitialiser », « Démarrer » : un champ changé s'enregistre seul (400 ms,
  `autoSauverBientot6`), par l'écriture d'avant (`bmEnvoyer`, `raEnvoyer`, `rfEnvoyer`, `rrSauver6`). L'état allumé/éteint
  n'est JAMAIS changé par cet enregistrement (`raActif`, `bmVal(s).actif`) : seul l'interrupteur le change.
- Migration des réglages : aucune clé ne change (`vinted_bleam`, `vinted_offres_auto`, `vinted_offres_paliers`,
  `vinted_baisse_regle`, la file des favoris) ; chaque valeur posée est relue et montrée telle quelle. Défauts éteints.

**Paramètres** : un menu — Automatisations (les 4 groupes + « n allumées »), Ce compte (vacances, cadence, compte précieux,
garde du prix), L'extension (méthode, ce que VRM a appris, sauvegarde, serveur, autres outils, affichage, détails). Une
sous-page à la fois, « ‹ Paramètres » pour revenir.

**Connexion : UNE surface** (panneau ET fenêtre de l'extension) : « Connecte l'extension à ton compte VRM. », une ligne
d'état parmi « Pas connecté » / « En attente de VRM… » / « session expirée », UN plein « Se connecter avec VRM », le formulaire
e-mail derrière UN lien ; hauteur fixe (rien ne bouge d'un état à l'autre). Le clic droit sur l'icône ouvre le panneau,
connecté ou pas — plus la page `popup.html?mode=onglet` qui s'ouvrait puis se fermait seule.

**Écrans.**
- Accueil : la ligne d'état, les sites, UN geste plein (« Imprimer N bordereaux » quand il y en a) ; « Ici, je peux » reste à
  l'iPhone seulement ; tuiles en double retirées.
- Favoris : les cases, UN « Envoyer à N » (la feuille, un bouton « Confirmer ») ; plus d'« Envoyer » par rangée, plus de
  « Statistiques », plus d'interrupteur auto en double. « 1 favori » (et non « 1 favoris »).
- Annonces : la barre de sélection en boutons à icône (Republier = le plein · Prix · Masquer OU Afficher · Cloud · Supprimer,
  le reste sous « Plus »). Un bouton éteint dit sa raison sur place (`aria-describedby`). L'entrée Republier ouvre le chemin
  de `claude/republier-clair-12dec` sans le changer.
- Ventes : « Imprimer » sur la rangée, UN plein « Imprimer les N prêts » ; l'état écrit en texte (plus de faux boutons grisés).
- Messages : 3 filtres — À répondre · Offres · Tout.
- Bogue : le refus d'« Afficher » disait le texte de « Masquer » (`masquerCarte`, fond) — corrigé.

## 2. Mesures (vrai panneau relié au vrai fond, base inventée, sombre, 1512 px)

Commandes distinctes par écran (une rangée de liste répétée compte une fois), avant → après :
accueil 6 → 5 · favoris 9 → 7 · annonces (2 cochées) 11 → 11 · ventes 13 → 12 · messages 4 → 3 · Paramètres 27 → 2 (menu) ·
groupe favoris 27 → 8 · offres 27 → 11 · baisse 27 → 4 · après-vente 27 → 4. Boutons pleins : Paramètres 3 → 0 ; gris sans
raison : Ventes 3 → 0, Paramètres 2 → 0. Onglets Vinted : 9 → 5 (+ Paramètres). Captures avant/après : remises à la session
principale (dossier de travail, jamais dans le dépôt).

## 3. Preuves

- `scripts/bancs/panneau-simple.cjs` (CI, part 3) : N1-N2, P1-P4 sur 12 écrans, C1-C2 connexion, M1 refus d'« Afficher »
  (exécuté sur le vrai fond). Code d'avant (`BANC_EXT`) : 33 rouges ; mutation (`pageMontree6` toujours vrai + `verbeM`
  figé) : 3 rouges.
- `scripts/bancs/panneau-reglages-conserves.cjs` (CI, part 3) : des réglages posés dans `main` ⇒ chaque rangée a son
  interrupteur À L'ÉTAT ENREGISTRÉ (18), un texte s'enregistre seul sans rien changer d'autre (chaque valeur de chaque autre
  section relue), allumer demande « Oui », l'onglet `file` réécrit `accueil`. Code d'avant : 46 rouges ; mutation
  (interrupteurs de l'après-vente toujours « allumés » + l'enregistrement qui allume) : 4 rouges.
- `audit-favoris-envoi-direct` : le geste « une rangée » passe par la case quand l'« Envoyer » de rangée n'existe plus (le
  panneau d'avant garde son chemin) ; `audit-icone-extension` : l'icône ouvre `vinted.fr/?vrm=panneau`.
- `panneau-favoris-tableau` (juge « panneau » de `favoris-historique-interface`, bloquant) : un favori seul = SA case puis
  « Envoyer à 1 favori » (confirmation de CE favori, n = 1, rien parti) ; plus d'« Envoyer » par rangée ; le bloc C
  « Quel message vend le mieux » est retiré avec sa raison (Statistiques retiré, plus joignable). La réserve (C7) reste.

## 3 bis. Revue du 12 déc. (coordinateur)

- Détail des automatisations (les 4 groupes, chaque rangée) : tout texte de plus de 8 mots passe TEL QUEL sous l'unique
  « Pourquoi ? » de la page (`pourquoiUnique6`, en bas s'il n'y en avait pas) ; une note de réglage y garde le nom de son
  réglage. États (role=status), confirmations (alertdialog) et réglages inchangés. Trois sous-titres raccourcis
  (`au6_favoris_sous`, `bm_agent_sous`, `bm_lot_sous`, en français).
- Carte de connexion : plus de hauteur fixe (300 px) ; la ligne d'état a une hauteur fixe ⇒ les trois états ont la même
  hauteur (188 px mesurés). Fenêtre `popup.html` : plus de `min-height: 420px`.
- Banc `panneau-simple` : T1 (une ligne ≤ 8 mots par bloc, un seul « Pourquoi ? », sur chaque rangée des 4 groupes), C1 « vide
  sous le contenu ≤ 24 px ». Code d'avant : 6 rouges (5 T1 + 1 C1) ; mutation (`pourquoiUnique6` rendu inerte) : 5 rouges.
- Version 5.625.0 à l’origine ; servie en 5.633.0 (à la fusion, au-dessus de main 5.631.0 et des versions réclamées par les PR ouvertes, jusqu’à 5.632.0).

## 4. Pas fait / à surveiller

- Cadence, garde du prix et « comme Bleam » (Paramètres → Ce compte / L'extension) gardent leur « Enregistrer » (leurs
  confirmations « plus vite » / garde sont liées au bouton) ; l'éditeur de messages des favoris (feuille « Réglages ») aussi.
- 390 px : `BANC_LARGEUR=390 node scripts/bancs/panneau-simple.cjs` (130 verts) ; au téléphone Annonces et Paramètres sont sous « Plus ».
- Geste de Julien : installer l'extension 5.633.0.
