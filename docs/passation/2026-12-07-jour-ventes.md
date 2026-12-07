# 7 déc. 2026 · lot « jour-ventes » (Ma journée, Ventes)

Branche `claude/fix-jour-ventes`. Chaque correctif a son contrôle, rouge sur le code d'avant (lancé avant le correctif), vert après.

## 1. Brut et net du jour « 0 € » quand un compte ou un site n'est pas lu (majeur)
- **Bug** : un compte Vinted (ou eBay, Leboncoin…) pas lu ⇒ ventes « au moins ». Une vente du jour n'est jamais finalisée le jour même
  (`vrm_benefice_jours` : n = 0, brut 0). Les gardes de `statsPeriodes` (`src/aujourdhui/modele.js`) exigeaient des ventes lues EN ENTIER :
  « Vendu ≥ 120 € · Ventes ≥ 2 · Brut 0 € · Net 0 € ». Même chose sur le graphique (`courbe30`).
- **Correctif** : `pasCouvertes(k)` — ventes en entier : k < ventes ; « au moins » ou pas sues : k = 0, ou moins de ventes comptées que connues.
  Le repli sur les ventes FAITES (`vendus`) prend aussi le relais (dit partiel) ; le net du jour/semaine sans aucune vente comptée ⇒ « — ».
  Le mois du net reste celui d'Argent (non touché).
- **Preuve** : `scripts/audit-journee-stats.cjs` U11–U13 (3 rouges sur le code d'avant, verts après).

## 2. Objectif « Reçu » : « ≈ N ventes » = reçu ÷ ventes VENDUES (mineur)
- **Bug** : `resteEnVentes` (`src/objectifMois.js`) divisait le reçu du mois (daté au VERSEMENT) par les ventes vendues ce mois
  (datées à la VENTE) : le 5 du mois, 100 € reçus, 10 ventes ⇒ « ≈ 190 ventes ». §5 « Vendu ≠ reçu ».
- **Correctif** : type `recu` ⇒ `null` (la ligne « ≈ N ventes » ne s'écrit pas ; le reste en € et la barre ne changent pas).
- **Preuve** : `scripts/audit-objectif-reste.cjs` R11 (rouge avant : `ventes: 190`) + mutation « reçu ÷ ventes vendues » (`--prouve`, 9/9).

## 3. Héros d'Aujourd'hui (fenêtres 7 j · 30 j · Mois) — trois défauts, un déplacement
Les calculs des fenêtres vivaient dans `src/aujourdhui/Branche.jsx` (non exécutable par un audit) : ils sont SORTIS tels quels dans
`src/aujourdhui/modele.js` (`bornesFenetre`, `chiffresFenetre`, `courbeMois`), Branche.jsx les appelle. Preuve : `audit-journee-stats.cjs`
H1–H7 ; chaque mutation (`MUTATION=heros_couv_finalisees`, `heros_brut_zero_au_moins`, `heros_avant_pleine`, `mois_30_jours`) remet
le code d'avant ⇒ rouge.
- **Bénéfice présenté complet alors que des prix d'achat manquent (majeur)** : la couverture ne regardait que « ventes > finalisées »
  (4 ventes finalisées dont 1 sans prix ⇒ « Bénéfice 210 € » sans rien ; 8 finalisées dont 5 au prix connu sur 10 ⇒ « 8/10 »).
  Désormais « sur `nCout`/total » dès que `Bb.partiel` ou que des ventes ne sont pas comptées ; ventes « au moins » et 0 comptée ⇒ « — ».
- **Écart « vs les 7/30 jours d'avant » (mineur)** : la fenêtre d'avant faisait 7 jours PLEINS contre 6 jours + la matinée ⇒ baisse
  inventée le matin. Elle est coupée au même instant (comme « Mois » et `statsPeriodes`).
- **Graphique « Mois » le 31 (mineur)** : les 30 jours de `courbe30` commençaient le 2. `courbe.duMois` (`courbeMois`, du 1er à
  aujourd'hui) sert la fenêtre « Mois » ; la carte « 30 jours » reste à 30.

## 4. Ventes · « N sans bordereau » resté posé : « À envoyer » vide sans issue (majeur)
- **Bug** : `seulSans` (src/natif/ecrans/Ventes.jsx) restait vrai quand les bordereaux arrivaient ou qu'un filtre (plateforme,
  recherche) écartait ces colis ; la rangée-bascule disparaissait (`nSansP > 0`) et la liste restait vide, sans message.
- **Correctif** : `filtreSans = seulSans && sansVus.length > 0` (les colis sans bordereau de la liste MONTRÉE) sert la liste et la
  bascule ; changer d'onglet remet `seulSans` à zéro.
- **Preuve** : `scripts/audit-ventes-filtre-sans.cjs` (4 rouges sur le code d'avant ; `--prouve` 3/3 mutations rouges).

## 5. Plaque rouge « doublon de N° » absente quand le N° est écrit « 012 » (mineur, mais le seul risque irréversible)
- **Bug** : `conflitsNum` porte la CLÉ (`cleNum`, « 012 » ⇒ « 12 ») ; la rangée À envoyer, le volet et le tableau de l'ordinateur
  (src/ecrans/Comptabilite.jsx, 4 endroits) comparaient au N° ÉCRIT (`String(x.numero) === String(num)`) ⇒ pas de rouge sur la rangée
  (le bloc général et Aujourd'hui le disaient bien). Le scénario « 007 » + « 7 » est bloqué à la saisie ; le cas réel est un même
  « 012 » porté deux fois (saisie « telle quelle pour des chiffres »).
- **Correctif** : `cleNum(x.numero) === cleNum(num)` aux 4 endroits (l'inventaire compare déjà des clés : non touché).
- **Preuve** : `scripts/audit-doublon-numero-cle.cjs` (rouge avant : 4 comparaisons brutes ; `--prouve` : une remise ⇒ rouge ;
  C3 exécute le vrai `cleNum` d'App.jsx).
