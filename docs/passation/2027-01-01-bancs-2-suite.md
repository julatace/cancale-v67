# Bancs part 2/3, version d'après la 5.824.0 (1er janvier)

Branche `claude/v21-bancs-2`, partie de `main` (5.824.0) avec `claude/v20-bancs-2` dedans. Extension non touchée.

| rouge de la CI | cause | état |
|---|---|---|
| apercu-net | le banc ne servait pas d'abonnement ; l'étiquette attend l'offre avant l'aperçu (voulu) | banc aligné, vert ; aperçu regardé : net, N° lisible |
| messages-etat-frais, 1512 sombre | la rangée des sites lue avant l'arrivée des comptes (« Vinted » seul) | le banc attend deux sites ; vert |
| rendus-moteur M3 | 1 080 à 1 088 recalculs ici, 1 128 en CI, pour 1 100 : aucune marge | 966 à 992 ; plafond inchangé |
| favoris-centre C5 | « prêt » dès que la liste était vide, avant la phrase | le banc attend la phrase ; vert |

Pour favoris-centre et messages-etat-frais, le rouge n'a pas été reproduit ici : la cause vient du code du banc et du journal de la CI.

**Recalculs** : 31 calculs d'écrans fermés (litiges, lots, fournisseurs, relier, marques…) repartaient à chaque arrivée de données pour rendre « rien ».
`siOuvert(ouvert, deps)` (`src/siOuvert.js`) rend leurs dépendances neutres tant que l'écran est fermé. Les deux rapports (mois, année) gardent
leur écriture d'avant : `audit-urssaf` lit leurs dépendances.
« Compte · pas à jour » (v20) ne refait plus le rendu à chaque date reçue, seulement si la liste change (`useSelonCaptures`).

**Aussi aligné** : achats-sourcing (la pastille « Nouveau » note chaque achat, ce n'est pas une liaison) ; audit-fournisseurs, audit-ventes-pas-relues.

**Rouges pareils sur `main`, hors CI, non touchés** : litiges-ecran (66), achats-lot (14), rapport (7), rapport-mois (4), lots-achetes, relier-achat-suggestions (2).
Les écrans qu'ils visent ont sans doute bougé (pas vérifié). Litiges reste couvert par litiges-cout et retours-litiges-cas, verts.

**À décider** : ouvert directement sur Stock, VRM ne donne aucun N° tant qu'on n'est pas passé par Annonces (voir `2027-01-01-bancs-2.md`).
