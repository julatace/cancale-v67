# 15 déc. 2026 — Rechargée, l'app revient là où elle était, partout (reprise-partout)

## Ce que Julien a dit
« Si l'application se recharge, ça doit plutôt la rouvrir là où elle a quitté… si on est en train de republier, ça doit
remettre ici. Un peu comme pour tous les cas. »

## Ce qui existait (14 déc., `2026-12-14-reprise-apres-rechargement.md`)
Le registre `src/reprise/` (identités seules, 30 min, par vendeur, un lien `?tab=` gagne, une fois par chargement, rien
rejoué) avec 4 feuilles : `repub-main`, `publier-main`, `fiche`, `publier`. L'écran, la section, le filtre, la recherche et le
défilement revenaient déjà (`repriseEcran.js`, `useVueSession`, `MemoireDefilement`) ; la question d'Argent vit dans le
`sessionStorage` ; le parcours d'arrivée et le parcours d'un nouveau rangent leur étape (`vrm_parcours`, `vrm_parcours_nouveau`).

## L'inventaire (ce qui était perdu au rechargement → ce qui revient maintenant)
| parcours | où | identité rangée | revient |
|---|---|---|---|
| Changer le prix d'un N° | coque | N° | oui |
| Calculette d'achat | coque | — | oui |
| Statistiques d'achats | coque | — | oui |
| Publier partout | coque | les N° | oui |
| Studio sur un article / séance photo | coque (`HoteAtelier`) | N° / — | oui |
| Atelier de mise en vente | coque | mode (publier · articles · atelier) | oui, jamais l'appareil photo ni des fichiers |
| Mes N° en attente | coque | — | oui |
| Sneakers (valeur, entonnoir, tags, masse) | coque | la vue | oui (vendeur Sneakers seul) |
| Compléter (et sa série « Relier ») | coque | sujet, genre, N° | oui, jamais `lot` |
| Messages : la conversation ouverte | Comptabilite | compte + id de conversation | oui, avec SON brouillon de réponse (`brouillonsReponse`, déjà là) |
| Scanner (envoi / retrait) | Comptabilite, par lieu | mode | oui |
| Saisie en série des prix d'achat | Comptabilite | — | oui (les prix tapés non enregistrés ne sont pas rangés) |
| Relier en série (ventes / annonces) | Comptabilite | genre + clé de la ligne courante | oui, à SA ligne |
| Relier les achats arrivés en série | Comptabilite | n° de transaction courant | oui, sur CET achat |
| Relier en glissant | Comptabilite | achat + cible (clés) | oui |
| Studio photo (Annonces) | Comptabilite | — | oui |
| Colis : préparer / dépôt | Comptabilite | — | oui |
| Modifier les articles / Baisser le prix / Prix mini | Comptabilite (Annonces) | compte:id des annonces | oui, la feuille (aucun envoi, jamais le panneau) |
| Paramètres : catégorie + sous-page | Reglages | ids de réglage | oui |
| Stock : fiche d'une case, placer, inventaire | Stock | N° / meuble + case / — | oui |
| Organisation : section | Operations | nom de section | oui (le responsable ; l'équipe garde SA section) |
| Favoris : compte choisi + envoi suivi | PiloteFavoris | uid + `cmd_dist_*` | oui, l'envoi RELU dans la file |
| Argent : « Année » | ArgentMois | — | oui |
| Factures : la feuille pas à pas | Compta | — | oui (rien de saisi rangé) |

Pas repris (volontairement ou pas encore) : les champs tapés et non enregistrés hors réponse aux messages (prix, titres de
« Modifier les articles », formulaire de facture), l'étape interne de l'atelier de mise en vente, les messages Leboncoin
(`MessagesLeboncoin`), les petites feuilles d'explication (« Pourquoi ? »). « Republier à la main » : chantier #2110.

## Comment
- `src/reprise/feuilles.js` : la liste blanche passe de 4 à 32 entrées ; nouvelles formes strictes (lieu, `compte:id`, liste de
  N°, `cmd_dist_*`, clé d'article `v:`/`a:`/`s:`) ; aucun champ n'accepte une phrase, un montant, un code.
- **Le lieu** : Comptabilite est montée plusieurs fois (Colis sous Ventes et sous Achats, Compléter…). Chaque feuille porte
  `lieu` (= `only` + `colisDans`) et `prendreFeuille(nom, accepte)` ne la donne qu'à l'instance du même lieu.
- `useFeuilleEtat(nom, identite, ouvrir, { pret, accepte })` (`src/reprise/useReprise.js`) : la note et la réouverture en une ligne.
- Rien n'est rejoué : les ouvreurs posent un état (setX), jamais `envoyerGeste`, `envoyerSerie`, `ouvrirPanneau`,
  `lancerActionSel` (l'audit C2 le vérifie).

## Preuves
- `node scripts/audit-reprise-partout.cjs` : vert ; `--mutation=accepte|lot|titre|cablage|rejeu|lien` : chacune rouge.
- Banc `scripts/bancs/reprise-partout.cjs` (dist/, données inventées, 390 sombre tactile et 1512 clair) : chaque parcours ouvert
  par SON chemin, RECHARGÉ à chaque étape, même feuille / même étape ; fermé ⇒ ne revient pas ; aucune commande déposée.
  13 parcours (fiche témoin, calculette, prix-partout, stats-achats, publier-partout, completer, en-attente, atelier-vente,
  séance, inventaire du stock, scanner (depuis Achats), Paramètres en 2 étapes, Organisation) : **verts à 390 et à 1512**
  (6/0 par feuille, 7/0 Paramètres, 5/0 Organisation). Lancer un parcours : `PARCOURS=scanner VUES=390-sombre node …`.
- **Échoue sur origin/main** (`git archive` 99bdb9c40b, même banc copié dedans) : calculette, prix-partout, Paramètres,
  Organisation, Compléter ⇒ S2 rouge (« la même feuille revient » : rien). **Mutation** : retirer `prix-partout` et
  `calculette` de la liste blanche dans le paquet construit ⇒ S2 rouge sur les deux.
- Paramètres à l'ordinateur : la catégorie y est le sommaire (`catActive`), pas une page ; elle est notée et revient à sa
  place (sommaire marqué, colonne défilée) ; la sous-page revient (« Comptes eBay » rechargée ⇒ « Comptes eBay »).
- Audits verts : reprise-partout, reprise-rechargement, reprise-ecran, reprise-synchro, traduction, coherence, quoi-de-neuf, article-pas-paire, stockage-sur ; `npm run build` vert (sans minification : la machine tuait les constructions minifiées).
