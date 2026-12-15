# 15 déc. 2026 — Coefficient moyen, notes de frais, statistiques d'achats (lot stats-achats-2)

Branche `claude/stats-achats-15dec`. Aucune donnée réelle ; extension **non touchée** (aucune version montée).

## La demande (Julien, mot pour mot)

> « imagine une personne qui a 2000 ventes déjà dans VRM. Je veux que ça prenne l'ensemble de ses achats et que ça les divise
> sur ces articles pour voir à peu près comment est-ce qu'il fait de coefficient multiplicateur par article… Pareil, on doit
> pouvoir ajouter des notes de frais à chaque fois, des dépenses qui vont être prises en compte dans le bénéfice final. Je veux
> aussi des statistiques sur les achats : combien on achète, le panier moyen à l'achat, combien on achète par jour, par semaine,
> par mois, l'évolution de ces achats, quand on achète le plus, la marque qu'on achète le plus, etc., pour faire une comparaison
> avec la marque qu'on vend le plus. »

Puis : « soit ça répartit la somme des achats sur toutes les ventes effectuées, soit par exemple avec le nom des marques […] » et
« ça doit être après que VRM ait tout capté […] est-ce que tu veux tout relier toi-même […] une animation de l'exemple […] sinon, je
peux faire la somme de tous tes achats, de tous tes comptes […] Il faut bien sûr que le vendeur dise si tous ses comptes d'achat
sont connectés. Et si tout n'est pas connecté, on attend bien sûr. Et pareil, ça doit aussi accompagner sur Kops. »

## Ce qui est livré

### 0. (15 déc. au soir) Dans Ma journée — plus de feuille à part
Julien : « Mets les statistiques d'achat dans Ma journée. Je ne sais pas pourquoi tu as fait une rubrique comme ça, et ce n'est pas
du tout raccord avec le reste. »
- **Retirés** : la feuille « Statistiques d'achats » ouverte depuis Achats « ⋯ », Argent → Statistiques (v4) et Statistiques, avec
  ses onglets Achats/Coefficient et ses pilules de période. Plus aucune entrée `data-sa-ouvrir`.
- **Section « Achats » de Ma journée** (`src/natif/ecrans/AchatsJournee.jsx`, chargée à part après les indicateurs) : le titre de
  groupe et les tuiles de la page (`Lab`, `DuoCases`), la période du sélecteur Jour · Semaine · Mois du haut (`vrm_v4_ind_periode`,
  suivie au toucher de `[data-v4-ind-p]`, sans toucher à son code).
  - avant le calcul (lecture, « relier toi-même ? », « tous tes comptes ? ») : UNE ligne (« Ton coefficient : une question d'abord »
    · Voir) qui ouvre le parcours ;
  - calculé : coefficient (≈ ×1,6) · coût moyen ; bénéfice estimé · dépensé ; la plus achetée · la plus vendue. Une tuile ouvre le
    détail (la feuille de l'app) sur CETTE période : coefficient (niveaux, marques, sites, délai) puis les achats (dépensé, courbe
    à partir de 2 jours, rythme, jour et heure, par marque, par site, par compte, marge).
  - place tenue (`AchatsJourneePlace.jsx`, la forme vue la dernière fois, en squelette) : aucun saut à l'arrivée.
  - « panier moyen » d'achat = le coût moyen (le même nombre) : écrit une fois, sous « coût moyen » ; la 4ᵉ tuile est « dépensé ».
- Périodes de Ma journée dans `bornesPeriode` : Jour, Semaine (du lundi), Mois (du 1er), cases jusqu'à aujourd'hui seulement.
- **Par marque par défaut** (décision de Julien) : le coût moyen des achats d'une marque LUE s'applique aux ventes de la même
  marque ; sous 5 achats au prix lu, ou vendue sans achat de sa marque ⇒ coût global, dit « N marques au coût moyen global »
  (+ « N ventes sans marque lue ») ; « Tous mes achats » reste au choix. Marque comparée sans casse ni espaces, jamais d'après le
  titre (8ᵉ colonne `marqueLue` de `vrm_achats_stats` ; Leboncoin, eBay, Vestiaire : marque devinée ⇒ hors du par-marque).
  « Pourquoi ? » : rien n'est relié ni posé, aucun prix d'achat écrit, les articles gardent leur numéro.

### 1. Le coefficient moyen
- Règle pure `src/achats/coefficientAchats.js` (`coefficientAchats`) : coût moyen estimé = somme des achats au prix LU ÷ leur
  nombre (tous comptes, tous sites, annulés et autres devises écartés et dits) ; vente moyenne ; **coefficient = vente moyenne ÷
  coût moyen** ; bénéfice estimé = vendu − coût moyen × ventes au prix lu − frais lus (« au plus » si des frais manquent).
- Deux niveaux : **Tous mes achats** · **Par marque** (le coût de la marque de la vente ; une marque sous `MIN_COEF` = 5 achats
  au prix lu se replie sur le global, compté et dit).
- « — » partout où ce n'est pas su : achats pas lus, ventes pas lues, moins de 5, aucun prix. Notes : achats sans prix, ventes sans
  prix, l'écart achats/ventes (le stock qui fausse le ratio), le repli par marque, les frais inconnus.
- **Jamais le prix d'un article** (§2.5) : le coût n'est que sommé, aucune liste vente par vente ; seul l'écran l'importe ; l'écran
  n'écrit que SA réponse au parcours (`audit-coefficient-achats` C4).
- Marques achetées / vendues côte à côte (nombre, moyenne, coefficient de la marque), par site de vente, délai achat → vente
  (par identité, `vrm_meilleures_sources`).
- Entrée : la section « Achats » de Ma journée (§0) ; les entrées d'Argent et de Statistiques sont retirées.

### 2. Le parcours (`src/achats/parcoursCoef.js`, `src/natif/ecrans/CoefParcours.jsx`)
1. **Lecture** : tant que les achats (tous les sites) ou le relevé des ventes ne sont pas publiés — ils ne le sont qu'une fois lus
   EN ENTIER — « VRM lit encore tes ventes et achats », l'avancement de chacun ; aucun chiffre.
2. **« Tu veux relier tes achats toi-même ? »** avec un **exemple animé** (badge « Exemple », aucune donnée à lui : une vente et son
   achat se rejoignent par le n° de transaction, le prix d'achat se pose, le bénéfice paraît ; mouvement réduit : l'état final),
   « N ventes sur M déjà reliées ». « Oui, je relie » ouvre l'outil existant (Achats → Relier, par identité) ; il garde
   « Estimer le reste ».
3. **« Tous tes comptes d'achat sont connectés ? »** : la liste (comptes des achats lus, comptes Vinted reliés, comptes vus par
   Kops / V-Tools) avec « N achats lus » ou « aucun achat lu ». « Oui, tout est là » / « Il en manque ».
4. **Il en manque ⇒ on attend** : le geste de chaque compte sans achat (Vinted : vinted.fr avec l'extension ; Kops : kops.gg puis
   « Autoriser » ; V-Tools ; Leboncoin ; eBay) et le lien `VRM-Kops.zip`. Aucun calcul.
5. **Calcul**, avec la ligne « N comptes d'achat confirmés · Revoir ». Un compte apparu depuis la confirmation **repose la
   question** (marqué « nouveau »).
- La réponse est un réglage **synchronisé** (`vrm_coef_parcours`, SYNC_KEYS), écrit seulement par SES touchers.

### 3. Notes de frais
Elles existaient (`vrm_compta.depenses`, feuille 2 touchers `DepensesMois.jsx`, comptées dans le mois de LEUR date par
`comptaChargesMois`, exportées). Ajout : **« Dépense » dans le « + »** (`actionsNouveau`) — ouvre Argent et SA feuille « + Dépense »
(demande gardée 15 s si Argent n'est pas encore monté).

### 4. Statistiques d'achats
Période « Tout » en plus ; rythme par jour / semaine / mois (une unité plus longue que la période = « — ») ; « Quand tu achètes » :
jour de la semaine et heure (heure comptée seulement si LUE : Vinted, Leboncoin, eBay ; minuit pile = sans heure) ; panier moyen.

## Preuves
- `node scripts/audit-coefficient-achats.cjs` : 58 verts sur un jeu inventé de 2 000 ventes / 1 800 achats (3 comptes, sans prix,
  annulés, dollars) ; `--prouve` : 13/13 mutations rougissent (seuil, coût moyen, repli, frais, parcours ×4, rythme, heure, dépense
  rejouée, SYNC_KEYS, écran qui calculerait avant le parcours). Sur origin/main : rouge (les modules n'existent pas).
- `scripts/bancs/coefficient-achats.cjs` : le parcours joué dans le vrai `dist/` (P1 → P5), 390 tactile et 1512, clair et sombre.
- `audit-stats-achats` (44 ; `--prouve` 18/18 : périodes de Ma journée, section montée, place tenue, période suivie, entrée
  remise dans Argent, pilules remises dans le détail) ; `audit-coefficient-achats` C8 (par marque par défaut, notes, « Pourquoi ? »,
  aucune écriture, entrées intactes ; `--prouve` 19/19).
- `audit-rafale-plus` (P2 + Dépense), `studio-coque` (ORDRE avec Mes articles et Dépense).
- Bancs `coefficient-achats` (J : la ligne, puis les tuiles = le coefficient du détail, « Semaine » suivie, une tuile ouvre le
  détail) et `stats-achats` (depuis Ma journée ; plus d'entrée ailleurs).

## Doutes
- À l'ordinateur, les indicateurs de Ma journée montrent les trois périodes côte à côte (sans sélecteur) : la section y suit la
  dernière période choisie au téléphone sur cet appareil (Jour par défaut).
- Sur « Jour », le coefficient est presque toujours « — » (moins de 5 achats et 5 ventes dans la journée) : c'est dit.
- Le coefficient divise par le NOMBRE d'achats au prix lu (prix unité), pas par le nombre de ventes : avec du stock, « somme ÷
  ventes » mêlerait le coût des articles pas encore vendus ; l'écart est dit par la note « stock ». À confirmer avec Julien.
- Un lot acheté compte pour un achat (le relevé éclate les lots de VENTES, pas les achats).
- Kops : vérifié par le code et les audits existants (`lireAchatsImportes` fusionne les achats Kops dans la publication), pas sur
  le vrai kops.gg.
