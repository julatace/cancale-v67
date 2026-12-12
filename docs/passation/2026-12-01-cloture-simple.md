# 1er déc. 2026 — « Clôturer l'année » simple (branche `claude/cloture-simple`)

Julien, capture d'Argent → Déclarer → « Clôturer 2026 » à l'ordinateur, mode sombre :
« Imagine un débutant : ce n'est pas du tout visuel, c'est atroce. Rends ça plus
compréhensible et simple. »

## Ce qui a changé (la FORME seulement)

- `src/ClotureVue.jsx` (neuf) : la vue, pure, sur `K = clotureAnnee(…)`. Aucun chiffre
  recalculé, aucune somme, aucune écriture. `src/ClotureAnnee.jsx` garde les données,
  « J'ai fini » (confirmé) et « Rouvrir » — les deux seules écritures.
- En haut : un anneau et **« N étapes sur K.sur faites »** + une phrase de 8 mots au plus
  (« 5 étapes t'attendent », « VRM finit de lire tes ventes », « Tout est prêt… »).
  **L'incohérence « 0/7 » contre « Huit étapes » est réglée** : `K.sur` compte les étapes
  vérifiables (ni l'export, que VRM ne peut pas cocher, ni le « sans objet ») ; ce sont
  exactement les étapes rendues avec `data-cloture-comptee`. L'export vit à part sous
  « Pour finir ». Une société ne voit ni URSSAF ni impôts en étapes, mais une ligne
  « vois avec ton comptable ».
- Quatre groupes dans l'ordre d'un débutant : **VRM s'en occupe** (dates de versement) ·
  **À toi de jouer** (prix d'achat, stock le 31) · **Tes résultats** (CA, URSSAF, impôt,
  seuils) · **Pour finir** (export).
- Chaque étape : médaillon d'icône, titre court, UN chiffre, une étiquette (vert « Fait » ;
  gris « VRM lit », « Lecture… », « Pas su » ; « À faire / À vérifier / Le 31 déc. » en gras
  avec filet d'encre ; aucun orange, aucun rouge), un bouton verbe (Saisir, Voir, Déclarer,
  Exporter). Notices, seuils lus le…, sources : sous « Pourquoi ? », replié.
- Plus de pastilles « 999+ » : le vrai nombre (« 1 807 ventes »).
- Le CA : douze barres datées au VERSEMENT (une teinte, le meilleur mois à l'encre), un mois
  pas lu = case en pointillé « — », jamais une barre à 0 ; « au moins » DANS le chiffre et la
  couverture nommée juste dessous, hors repli (« 845 ventes pas encore datées », « 59 ventes
  au montant illisible », « année pas finie ») ; les 12 montants sous « Voir les 12 mois »
  (et au-dessus des barres quand la carte fait 720 px ou plus).
- `caAnnee` (src/microEntreprise.js, le propriétaire) publie en plus `manques` : les MÊMES
  nombres qui font ses phrases (`sansDate`, `nonComptees`, `pasLus`, `illisibles`), pour que
  l'écran les dise dans la langue. Aucune règle ne change.
- Textes : `tr()`, clés `clo.*` dans `src/i18n/langues/{fr,en,es,it,de}/clotureSimple.js`.
  Styles : `src/styles-cloture-annee.css` étendu (aucun fichier CSS neuf). Ligne « Quoi de neuf ».

## « 1 807 en lecture » et « 845 sans date » : deux choses différentes, pas une contradiction

Mesuré en lecture seule (projections scalaires, ligne `main` du propriétaire, publication
`vinted_urssaf_mois` du 1er déc. 19:50 UTC) : `aDater.n = 1807` ventes sans date de
versement, dont **962 vendues en 2026** et 844 vendues en 2025 (+1). `caAnnee` compte les
962 dans le CA de 2026 (vendues ET lues finalisées en 2026 : versées en 2026, mois inconnu —
règle du 6 nov., `aDaterSurDansAnnee`) ; il reste **845 = 1807 − 962** qui « peuvent tomber
en 2026 ou non ». Le libellé dit maintenant les deux : l'étape dit « 1 807 ventes sans mois de
versement » et son « Pourquoi ? » : « Dont 962 vendues en 2026 : déjà comptées dans ton chiffre
2026, sans mois précis. 845 ventes restent sans date… ». Le CA dit « 845 ventes pas encore
datées » (la même valeur que la phrase du propriétaire ; audit).

## La récupération des dates de versement : lente, pas bloquée par un bug (mesures)

- Raisons publiées : 1 805 « détail pas encore relu » (`vinted-detail`), dont **1 731 sur le
  compte Vinted 390000009** et 74 sur 390000002 ; 1 « attente », 1 Vestiaire.
- Compte 390000009 : `orders_sold` lu le 21 nov. (2 013 commandes, **1 792 « Commande
  finalisée »** — le filtre `/finalis/` de l'extension les voit bien) ; seulement **81 détails
  `harvest_390000009_txn_*`** rangés (60 avec statut 450 et date), dernier le 29 nov. 12:54,
  **1 seul dans les 7 derniers jours** ; aucune date rangée par la conversation
  (`harvest_390000009_versement_*` = 0) ni par le relevé. Le 11 nov., 51 détails : ≈ 30 de
  plus en 20 jours.
- Pourquoi : l'extension ne lit ces dates que pour le compte **ouvert dans l'onglet
  vinted.fr** (garde « compte de l'onglet »), dans le budget de lecture (20/h, 18 pour l'argent
  au plus, 5 par visite en part ordinaire, 20 au plus en rattrapage). L'appareil qui a vu ce
  compte (`ext_appareil_186323ce…`, extension 5.455.5) l'a vu pour la dernière fois le
  **29 nov. 13:38** ; l'appareil précédent, le 13 nov. Ce compte est donc très rarement l'onglet
  actif : à 18/h, il faut **≈ 101 h de vinted.fr ouvert sur CE compte** (`heuresPourDater`) —
  l'écran le dit maintenant sous « Pourquoi ? ».
- Le diagnostic remonté par l'extension (`ext_appareil_*.diag`) ne garde que les clés
  `suivi_*`, `lecture_*`, `versement_laisse`, `versement_plafond`, `import_*`, `lectures_*` :
  ni `versement_refuse_*` ni `versement_date_ecrit`. Sur le 29 nov., ni plafond ni « laisse la
  place » ni prudence notés pour ce compte. **Aucun bug prouvé** ; on ne peut pas exclure un
  refus de Vinted (`versement_refuse_403/404`) faute de diagnostic remonté.
- À FAIRE (pas dans ce lot, extension non touchée) : ajouter `versement_refuse_`,
  `versement_date_ecrit`, `versement_statut_` à `RE_DIAG_NAV` (background.js) pour mesurer la
  prochaine fois ; et, si Julien veut que ça avance, garder vinted.fr ouvert sur le compte
  390000009 (le « mode ordinateur allumé » le fait par profil). Note : la lecture
  `transactions/{tx}` est listée au §3 de `2026-12-01-lecture-par-page.md` comme à passer
  « par la page » — à mesurer avant de toucher.

## Preuves

- `node scripts/audit-cloture-simple.cjs` : 53 verts ; `--prouve` 8/8 mutations rouges
  (export compté, total = 8, couverture cachée, « 999+ », mois pas lu en barre, « au moins »
  tu, « pas su » marqué Fait, « sans objet » rendu). Il a attrapé l'année écrite « 2 026 »
  (nombre formaté) dans le texte : corrigé (`String(K.annee)`), contrôle gardé.
- `audit-cloture-annee` 54 verts (règles inchangées), `audit-traduction` 45 verts
  (ClotureVue/ClotureAnnee ajoutés à MIGRES), `audit-urssaf`, `audit-quoi-de-neuf`,
  `audit-icones`, `audit-boutons` verts.
- Banc `scripts/bancs/cloture-annee.cjs` : + le compte affiché = les étapes rendues, ni
  « 999+ » ni « Huit étapes » ; + jeu **G** (grosse année inventée, 520 ventes, 1er déc. 2026)
  à 390 tactile et 1512, clair et sombre ; captures agrandies à la hauteur de la carte. Sur
  le dist d'origin/main, les contrôles neufs rougissent (12 rouges) ; après : vert.
- Captures avant/après : `docs/design/avant-apres/cloture-*.png` (données inventées).

## ÉTAT À LA REPRISE

PR ouverte, **pas fusionnée** : Julien valide d'abord les captures (1512 et 390 sombre).
Suite demandée par le coordinateur (même forme pour Argent → Résumé/Statistiques, Factures,
Prix qui marche) : voir la fin de ce récit s'il a été fait, sinon à reprendre dans une
branche suivante.
