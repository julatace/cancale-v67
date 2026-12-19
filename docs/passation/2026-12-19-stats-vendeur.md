# 19 déc. 2026 · « Mes chiffres » — les statistiques du vendeur, tous sites

Julien (19 déc.) : « améliore tout ce qui est statistique chez l'utilisateur : paniers moyens, délai de vente, toutes les
statistiques intéressantes pour lui ; bien relier les achats ; de beaux filtres ; pareil sur iPhone et ordi ». Puis, ses
choix : messages (temps de réponse, conversations qui finissent en vente), vente → dépôt, objectif du mois, **ventes après
un message aux favoris** (sa priorité : « une statistique de ouf »), après une republication et une baisse de prix,
répartition par **pays** (« d'où viennent tes acheteurs, quelle marque tu vends le plus dans quel pays »). Exclu par lui :
« les acheteurs qui reviennent » (et §3 refuse le fichier d'acheteurs hors eBay) — **aucun acheteur n'est classé**.

## Où
| pièce | fichier |
|---|---|
| règles pures (aucune lecture) | `src/statsVendeur.js` |
| lectures (projections, 10 min, `null` = pas su) | `src/statsVendeurLecture.js` |
| la page (portail plein écran) | `src/natif/ecrans/StatsVendeur.jsx`, styles en fin de `src/natif/v4-argent.css` (`.svd-*`) |
| branchement | `src/ecrans/Stats.jsx` (`MesChiffresPorte`, `MesChiffresOuvert`) ; entrée téléphone : `StatsQuestions.jsx` « Aller plus loin » ; ordinateur : la rangée `[data-svd-entree]` en tête de Statistiques |
| ce que le relevé porte en plus | `src/lignesReleve.js` : `item`, `pays`, `acheteur`, `favoris`, `numero` (par identité, absent ⇒ '' / null) |
| textes | `src/i18n/langues/{fr,en,es,it,de}/statsVendeur.js` (clés `svd.*`) |
| preuves | `scripts/audit-stats-vendeur.cjs` (`--prouve` : 19 mutations) · `scripts/bancs/stats-vendeur.cjs` |

## Les règles (aucune notion n'a de seconde règle)
- **Population** : le relevé de Ventes (`vrm_stats_ventes`, Comptabilite) = ventes FINALISÉES, toutes plateformes, comptes
  hors totaux déjà retirés, prix d'achat relié par identité. Montant pas lu ⇒ `null` : CA « au moins » + `k sur n` ;
  rien de lu ⇒ « — ». eBay dans une autre devise : hors du relevé, comptée et dite (`ebayHorsEuro`).
- Marges / délais / tranches : `margesPar`, `delaisPar`, `tranchePrix` (src/statsVentes.js). Moyenne, médiane, taux :
  **3 cas au moins** (`MIN_CAS`) ; « meilleur / moins bon » : **5 ventes reliées par groupe** (`MIN_CLASSER`), sinon rien.
- **Écart** avec la période d'avant : seulement deux totaux complets (jamais contre un minimum).
- **Heure** : lue seulement sur Vinted et eBay (mesuré : 100 % horodatées) ; minuit pile = sans heure ; Leboncoin et
  Vestiaire : le jour seulement.
- **Pays** : `buyer.country_code` de la transaction Vinted (mesuré : 99,9 % des 1 556 transactions, 10 pays ; ni ville ni
  région dans la donnée ⇒ pays seulement) ; Leboncoin = France (dit « par le site ») ; sinon « — ».
- **Après un message aux favoris** : la règle unique `fvEnvoiDeVente` (src/favorisVentes.js) — la MÊME annonce, l'envoi le
  plus récent parti avant la vente, 14 j au plus, le même acheteur quand il est lu des deux côtés (« vérifié »). Taux =
  ventes ÷ messages partis dans la période. Vinted seulement aujourd'hui (Leboncoin ne dit pas qui ; Vestiaire : même règle
  à brancher quand les « j'aime » auront leur journal d'envois).
- **Après une republication / une baisse** : par l'identifiant de la NOUVELLE annonce (journal de l'extension `republiee`
  a → b, et `vrm_repub_journal`) ; « vendus en 7/14/30 j » ne compte que les gestes qui ont ce recul ; « avant » = la mise
  en ligne LUE de l'ancienne annonce.
- **Annulations** : `vrm_benefice_jours.annulees` (Vinted, au mois) ⇒ mois entiers et sans filtre d'article, sinon dit.
- **Vente → dépôt** : les départs PROUVÉS publiés par l'écran des départs (`vrm_vitesse_envoi`) ; sans filtre.
- **Messages** : conversations côté vendeur, lues sur SON toucher (« Lire mes messages » : la lecture pèse) ; temps entre
  le premier message d'une suite de l'acheteur et la réponse ; « finit en vente » seulement si SA transaction est une
  vente finalisée du relevé.
- **Objectif du mois** : LE réglage `useObjectifMois` et LA valeur `valeurObjectif` de la carte ; la feuille pose par
  `objectifAEnregistrer` (le même que Argent → Mois).
- **Relier** : `RELIER_VENTES.de` (la feuille de Ventes sur CETTE vente, par identité) ; la page se ferme d'abord ; sans
  elle, la saisie des prix d'achat (`DEMANDE_SAISIE_PRIX`). Jamais un rapprochement par ressemblance.

## Mesuré sur la vraie base (lecture seule, agrégats, anonymisé)
3 828 commandes vendues Vinted (4 vendeurs), 100 % horodatées et au prix lu, aucune autre devise ; 1 556 transactions dont
99,9 % avec pays et acheteur, 73 % négociées ; 1 305 annonces (favoris lus partout, 459 > 0) ; 64 % des transactions
reliées à une annonce du dressing ; **prix d'achat : 53 fiches sur 1 399 (≈ 3,8 %)** ⇒ la couverture et « Relier » sont
essentiels ; 33 messages aux favoris (100 % avec acheteur et annonce) ; aucune republication encore au journal (30 j).

## Gestes de Julien
Aucun. Ouvrir Argent → Statistiques → « Mes chiffres ».
