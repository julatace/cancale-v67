# 17 déc. 2026 · Toutes les statistiques sur tous les sites (lot `stats-tous-sites`)

Julien, 17 déc. : « Recopie les dashboards professionnels, tout doit être parfait, les statistiques doivent être
irréprochables, surtout les données. Sur le chiffre d'affaires, prends bien en compte eBay, Vinted, Vestiaire Collective
et Leboncoin, tout de tous les sites. Si tu isoles une application, ça ne marchera jamais. Pour toutes les statistiques,
pour absolument tout, pour les annonces, les impressions (vues), tu prends absolument tous les sites. »

Branche `claude/stats-tous-sites-17dec` (depuis `origin/main` 43d957382). Aucune écriture en base, aucune donnée réelle.

## 1. L'audit : chaque statistique, sa source, ses sites (avant ce lot)

Lu dans le code (`grep` des appels, lecture des règles). ✅ = les quatre sites ; ❌ = un site manque ; ➖ = notion d'un
seul site par nature (dite comme telle à l'écran).

| statistique | où | source (propriétaire) | Vinted | Leboncoin | eBay | Vestiaire | constat |
|---|---|---|---|---|---|---|---|
| CA vendu (jour, semaine, mois…) | Aujourd'hui, carte des chiffres, Statistiques | `ventesFaites` (coque, `liveStats.venduLignes`) | ✅ | ✅ date lue ou saisie | ✅ `montantRecuEbay` | ✅ `montantRecuVc` | conforme |
| Nombre de ventes, panier moyen | idem | mêmes lignes | ✅ | ✅ | ✅ | ✅ | conforme |
| CA vendu, Argent (Mois, Année) | `src/ecrans/Compta.jsx:1701` | `ventesFaites` | ✅ | ✅ | ✅ | ✅ | conforme |
| CA reçu / déclaré, URSSAF | Compta, Argent, `vinted_urssaf_mois` | `ventesDeclarables` (`Comptabilite.jsx:11688`, `:11711`, `:20328`, `Compta.jsx:1704`, `:1969`) | ✅ jour où l'argent est reçu | ✅ date de vente | ✅ commande payée | ✅ `verseLe` (frise `sellerPayment`) | conforme |
| Bénéfice (jours, mois) | Argent, Aujourd'hui, bilan | `vrm_benefice_jours` (`joursBenefice`, Vinted + `ventesAutresBenefice` lbc/ebay/vc) | ✅ | ✅ | ✅ | ✅ (montant sûr ; sinon `horsVestiaire` dit) | conforme |
| Relevé vente par vente (marges, délais, export) | Statistiques, Ma journée, export | `vrm_stats_ventes` (`releveVentes` + `autresBenefice`) | ✅ | ✅ | ✅ (hors euro compté à part) | ✅ | conforme |
| Bilan de la semaine (serveur) | `api/_lib/bilan-semaine.js:229`, `:250` | copie refabriquée `api/_lib/ventes-regle.js` | ✅ | ✅ | ✅ | ✅ | conforme |
| Widget : CA du mois | `api/widget.js` | photo `widget_stats.caMois` (coque, tous sites) | ✅ | ✅ | ✅ | ✅ | conforme… |
| Widget : repli quand la photo manque | `api/widget.js` (`moneySource: 'emails'`) | e-mails de vente Vinted | ✅ | ❌ | ❌ | ❌ | **présenté complet** (« au moins » seulement pour un prix manquant) |
| Widget : annonces en ligne | `widget_stats.online` | dressing Vinted de la coque | ✅ | ❌ | ❌ | ❌ | **Vinted seul présenté comme le total** |
| Annonces en ligne (carte des chiffres, Aujourd'hui « En ligne », page Annonces de la carte) | `src/design/carteChiffres.js` `enligne` (`vinted: true`) | `liveStats.online` | ✅ | ❌ | ❌ | ❌ | **Vinted seul sur « Tous les sites »** |
| Taux d'écoulement 30 j | Aujourd'hui (`src/aujourdhui/Branche.jsx`) | ventes 30 j ÷ `enligne` | ✅ | ventes ✅ / annonces ❌ | idem | idem | **deux écrans en désaccord** : numérateur tous sites, dénominateur Vinted |
| Vues et favoris (totaux) | Aujourd'hui (carte Vues) | `vrm_vues_favoris` (écran Annonces, `vuesFavorisEnLigne`) | ✅ | ✅ (page Statistiques de l'annonce) | ✅ (vues, observateurs) | favoris ✅ / vues : pas fournies | totaux justes, **aucun détail par site, Vestiaire jamais dit** ; « au moins » sans nommer le site |
| Entonnoir vues → favoris → ventes | Sneakers, cote | `entonnoirSites` (`FOURNIT`) | ✅ | ✅ | ✅ | ✅ (vues « — ») | conforme |
| Délai de vente par site | Argent → Statistiques, fiche | `src/vitesseSites.js` | ✅ | ✅ | ✅ | ✅ | conforme |
| « Tes comptes Vinted » (quel compte vend le mieux) | Statistiques (`src/comptesVinted.js`) | lignes de `ventesFaites` filtrées `plateforme === 'Vinted'` | ✅ | ❌ | ❌ | ❌ | **comptes des autres sites absents** |
| Répartition par site / par compte | Statistiques (panorama), Aujourd'hui | `venduLignes` | ✅ | ✅ | ✅ | ✅ | conforme |
| Ce qui part vite, marges par marque | Statistiques | relevé + `delaisPar`, `margesPar` | ✅ | ✅ (date par identité) | ✅ montant / délai « — » (date de mise en ligne absente du relevé) | ✅ | couverture dite (k/n) |
| Top marque, « Par catégorie » | Ma journée, Statistiques | marque LUE de l'annonce Vinted (`marqueLue`), `catalog_id` | ✅ | ➖ marque pas lue | ➖ | ➖ | dit « — » ; la marque d'un titre n'est jamais prise (décision de Julien) |
| Annonces qui dorment, masquées, disponible | carte des chiffres | dressing / porte-monnaie Vinted | ✅ | ➖ | ➖ | ➖ | notions Vinted, la case dit « Vinted » (`vinted: true`) |
| Statistiques d'achats | Ma journée → Achats | `vrm_achats_stats` (règle « Dépensé » de l'écran Achats) | ✅ | ✅ | ➖ eBay « en cours » | ✅ | inchangé |

`caUrssafParMois` (App.jsx) n'appelle `ventesDeclarables` qu'avec Vinted : c'est le point d'entrée de
`scripts/audit-urssaf.cjs`, **aucun écran ne l'appelle** (l'audit de ce lot le vérifie).

**Deux écrans en désaccord** trouvés : l'écoulement 30 j (ventes de tous les sites ÷ annonces Vinted) et
« Annonces en ligne » de la carte (Vinted) ≠ la page Annonces (tous les sites). Le CA, le reçu, le bénéfice et l'URSSAF
passaient déjà les quatre sites partout (l'audit le prouve aussi sur `origin/main` : sections I et V vertes).

**Banc `chiffres-croises` rouge sur main** (PR #2015 bloquée) : voir §4.

## 2. Ce qui change (PR « règle »)

- **Une règle, `src/enLigneSites.js` `enLigneTousSites`** : Vinted = le nombre de la coque (inchangé) ; Leboncoin, eBay,
  Vestiaire = la publication de l'écran Annonces (`vrm_vues_favoris.parSite`, l'état de chaque annonce par SA règle) si
  elle a moins de 24 h ; un site pas lu ⇒ nommé (« au moins ») ; un site que la base prouve inutilisé (`sitesRelies`,
  la même lecture que « premier jour ») n'est jamais manquant ; rien su ⇒ « — ».
- **Carte des chiffres** `enligne` : proposée sur les cinq sélections ; « Tous les sites » = la règle ; un site = sa part.
  Aujourd'hui « En ligne » et l'écoulement 30 j lisent cette case ⇒ le même dénominateur que le numérateur.
- **Statistiques, tuile « En ligne »** (`src/ecrans/Stats.jsx` `texteEnLigneSites`) : la même règle (elle lisait le
  dressing Vinted seul) ; site pas lu ⇒ « au moins N ».
- **Décision « le mieux » (coordinateur, 17 déc.)** : VENDU eBay et Vestiaire reste net des frais du site (comme Vinted,
  où le vendeur reçoit le prix) ; Argent « Par site » le dit UNE fois sous le groupe (« eBay, Vestiaire : net de frais »).
  Le REÇU eBay reste daté à la commande payée (règle du 15 déc.). À venir : « argent de N ventes à envoyer » (l'argent
  des ventes au montant connu) se distingue des colis « À envoyer » (tous les colis, `aExpedier`).
- **Widget** : `online` = la règle de tous les sites, seulement complet ; un site pas su ⇒ `online: null` + la raison
  (« Leboncoin pas lu »), jamais Vinted seul ; `onlineParSite` publié à côté. Repli sur les e-mails (Vinted seul) ⇒
  `moneyAuMoins: true`, `moneyManque: ['Leboncoin', 'eBay', 'Vestiaire']`.
- **Vues et favoris** : la publication porte `parSite` (annonces, vues, favoris par site lu, `vuesFournies`) et
  `manqueSites` (noms). Aujourd'hui, carte Vues : une ligne par site (« Vinted 1 240 · sur 18 annonces »,
  « Vestiaire — pas fourni par Vestiaire », « pas lu »). `VUES_FOURNIES` = `PARITE.vues` (vérifié).
- **« Tes comptes, tous sites »** (`src/comptesVinted.js`) : un compte Leboncoin, eBay ou Vestiaire = une ligne
  (`plateforme:compte`, la marque du site devant le nom) ; offres « pas fournies » (lues sur Vinted seulement, dit une
  fois) ; un site pas lu ⇒ une ligne « — ». Ventes importées, par e-mail ou « ailleurs » : pas de compte, hors tableau.
- **La marque lue, tous sites (demande du coordinateur, 17 déc.)** : la marque d'une vente vient du CHAMP structuré du
  site, jamais du titre. eBay : la caractéristique « Marque »/« Brand » (`GetItem`, `detail.specifics`) ; les deux
  synchros rangent une carte `{ n° d'annonce → marque }` dans une ligne à elle, `ebay_marques{suffixe}`
  (`api/_lib/marque-lue.js` `fusionMarquesEbay`, comparer-et-échanger : une lecture ratée n'écrit rien ; la marque
  survit à la vente). Ventes pose `_marqueEbay` sur la commande par SES `legacyItemId` (`marqueCommandeEbay`) et la
  range en [13] du relevé (`releveVentes`, `marqueDe`). `src/marqueLue.js` : `marqueLueReleve` (Vinted : l'annonce ;
  autres : [13]) pour Aujourd'hui ET Statistiques — **`marque` n'a plus de repli sur le titre** (les marges par marque
  de Statistiques mettent une vente sans marque lue dans « sans marque lue ») ; `marquesNonFournies` nomme le site
  sans aucune marque lue ⇒ Aujourd'hui, carte Marques : « Marque non fournie par Leboncoin, Vestiaire ». « Ce qui part
  vite sur eBay » lit aussi la carte.
  ⚠️ **Leboncoin et Vestiaire** : leur marque existe chez eux (attribut `brand` d'une annonce Leboncoin quand la
  catégorie en a un ; `brandName` des ventes Vestiaire, que l'extension colle aujourd'hui DEVANT le titre) mais
  l'extension ne la range pas à part : ils sont dits « non fournie ». Les ranger à part (`marque` sur la vente) est un
  changement d'extension (version à monter, zip) ; l'app lit [13] dès que Ventes le remplit pour eux.

- **Audit des données D1** : Argent « CA par période » (`src/ecrans/Compta.jsx` `CaParPeriodeCarte`) compte aussi les
  ventes Leboncoin, eBay, Vestiaire connues par e-mail seulement (`useVentesEmailSites`, la même entrée `importees` que
  Ma journée et Ventes) ; le total n'est déposé « complet » à la garde de cohérence qu'une fois ces e-mails lus.
- **Audit des données D2** : la fiche d'un article (`src/fichePaire.js` `parcoursPaire`) lit les ventes Vestiaire
  (`rn.ventes.vc`, reliées par le N° de `ventesVcDe`) : « Vendue sur Vestiaire », l'argent au montant VERSÉ lu
  (`montantRecuVc`), le bénéfice par `beneficeArticle` ; montant pas sûr ⇒ « — » et sa raison.

## 3. Preuves

- `node scripts/audit-stats-tous-sites.cjs` : 54 verts (I inventaire des 11 appels ; V vendu/reçu des quatre sites
  refaits à la main avec annulée, remboursée, £ et $, frais eBay inconnus, sans date, compte exclu, 0 vente ; E annonces
  en ligne ; F vues par site ; C comptes ; W widget) ; **11/11 mutations rouges** (un appel oublie Vestiaire, la règle du
  vendu oublie Vestiaire, le reçu oublie eBay, en ligne = Vinted seul, site pas lu = 0, publication vieille acceptée, la
  carte revient au dressing, vues sans part par site, Vestiaire « fournit » des vues, comptes Vinted seuls, repli e-mails
  complet). **Sur `origin/main` (git archive) : 9 rouges.**
- `audit-comptes-vinted` mis à jour (T3, T5, T18 : le compte Leboncoin a sa ligne) : 36 verts. `audit-carte-chiffres`
  214 verts, `audit-vues-stock` 20 verts + 8/8 mutations, `audit-urssaf`, `audit-enligne`, `audit-identite` verts.

## 4. Reste et rouges connus

- `chiffres-croises` sur main : voir la ligne ajoutée en fin de lot (mesure sur le build de main).
- Délai de vente eBay dans le relevé : la date de mise en ligne eBay n'y est pas (le délai par site de
  `vitesseSites.js` la lit, lui) — couverture dite « k/n ».
- Top marque : Vinted + eBay (champ lu) ; Leboncoin et Vestiaire « non fournie » tant que l'extension ne range pas leur
  champ marque à part (voir §2). « Par catégorie » : `catalog_id` de Vinted seulement.

## 5. Lot design (branche `claude/stats-design-17dec`)

- **Petite courbe sous « Vendu »** (Statistiques, ordinateur) : `serieTuile` (src/statsPanorama.js) découpe les MÊMES
  lignes que la tuile (`liveStats.venduLignes`, quatre sites, filtre `valide` de `venduPeriode`) par jour jusqu'à 31 j,
  par semaine jusqu'à 120 j, sinon par mois. La somme des pas = la tuile. Rien après aujourd'hui. Moins de trois pas
  ou ventes pas lues ⇒ pas de courbe. Total partiel (site pas lu) ⇒ pas de courbe, car elle aurait une fausse forme.
  `Etincelle` (src/natif/Graphe.jsx) : une série, l'encre. Lue au lecteur d'écran (`sts.courbe.*`).
- **« 12 mois »** : la fenêtre `365` dans `FENETRES` (src/aujourdhui/pilotage.js, recopiée dans Stats.jsx) et
  `bornesPeriode('j365')` (comparée aux 365 jours d'avant). Le téléphone garde 30 j · 90 j · Année (maquette validée).
- **Audit du mode clair (S2-1 à S2-3)** : les barres de la semaine d'Aujourd'hui passent à #86868B en clair et
  #7C7C80 en sombre (≥ 3:1). Dans Évolution, vendu et reçu ont leurs propres couleurs, ≥ 3:1 dans les deux modes.
  Un reçu « pas su » n'a plus aucune hauteur : c'est un court tiret au pied de la colonne, il ne se lit plus « 2 000 € ».
  Dans Argent, la tuile-bouton « Reçu » garde sa carte (`finitions.css`).
- Preuves : `audit-stats-tous-sites` sections G (courbe et 12 mois) et K (contrastes calculés), avec 8 mutations
  de plus.
