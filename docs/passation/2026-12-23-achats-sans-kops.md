# 23 déc. 2026 — Achats sans Kops : le détail net, aucune somme, les bots vers l'offre

Branche `claude/achats-sans-kops-23dec` (part de `claude/train-app-6-23dec`, avec `claude/offre-999-parcours-23dec` fusionnée : CGV v7).
Pour le train 7. Aucun changement de l'extension.

## Les mots de Julien (23 déc.)
- « pour un utilisateur qui a juste l'extension, qu'il puisse voir tous ses achats […] Il n'a pas Kops. Kops, c'est dans l'option payante. Si on appuie sur Kops, ça renvoie vers le forfait. »
- « Kops, V-Tools, Souk… tous les bots. »
- « juste l'extension » = **Gratuit ET 9,99 €** ; Kops = **19,99 €** (« comme prévu »).
- « Tu peux voir tes achats et tes ventes, mais pas la somme de tout ça, parce que ça relève de la comptabilité. Tu peux voir le détail, mais pas la somme et les calculs qui vont avec. » ; « ni les analyses » ; « tu peux voir retours et litiges, tu peux faire tout ça ».
- La compta passe à 19,99 € (« c'est à partir de 19,99 la compta ») : **fait par l'intendant dans le train 6**, pas ici (CGV, /tarifs, e-mails non touchés).

## La forme mesurée des achats (vraie base, lecture seule, projections)
`app_data` `harvest_{uid}_orders_purchased` → `data.payload.my_orders[]` (+ `pagination`) ; 19 lignes, 3 545 achats.
Clés : `transaction_id`, `title`, `price` (OBJET `{ amount: "21.54", currency_code: "EUR" }`, 100 % présent, 100 % EUR), `status`
(« Commande finalisée - … »), `transaction_user_status` (`completed`…), `date` (ISO), `conversation_id` (3 490), `photo` (832).
Aucun détail de frais dans la liste : le montant est celui payé que Vinted donne ; le détail (protection, port) vient du reçu
(`coutAchatLu`, registre). L'identité d'un achat reste son `transaction_id`, sous SON compte (`harvest_{uid}`).

## Ce qui est fait
- **Une ligne par offre cible** (`api/_lib/plan-regle.js`, `OFFRE_MINIMALE`) : `bots: PLAN_PRO`, `calculs: PLAN_PRO`.
  `OFFRE_CIBLE_BOTS`, `OFFRE_CIBLE_CALCULS`, `OFFRES_SANS_CALCULS` (= gratuit, extension) en dérivent ; `droitsDuPlan(plan)`
  rend `calculs` et `kops` (bots) depuis la table. L'app lit la même source (`src/abonnement/calculsOffre.js`, `kopsOffre.js`,
  `ProposerOffre` raisons `kops` / `compta` / `calculs`). Passer à 24,99 € = changer `PLAN_PRO` en `PLAN_ILLIMITE` sur la ligne ;
  ⚠️ alors `ouvrirOffres` (OFFRES_DEMANDABLES) et l'écran des offres doivent gérer « Bientôt » (liste d'attente) — pas fait.
- **Bots d'achat** : `BOTS_ACHAT = ['kops','vtools','souk']` (plan-regle), Souk ajouté aux sources Vinted (`plateformeDe`) ;
  le serveur refuse le geste `kops` pour chacun hors offre (`decisionGeste`, existait pour Kops ; audit). ⚠️ À aligner avec
  `src/bots.js` (`BOTS_IDS`, branche `claude/ext-bots-23dec`) à la fusion.
- **App, bots hors offre** : `BotsHorsOffre` (Achats) — une rangée par bot, « {bot} : inclus dans Tout VRM », toucher ⇒
  l'écran des offres sur l'offre cible ; la note Kops de « Relier un achat » ouvre l'offre. Le panneau de l'extension avait déjà
  sa rangée verrouillée (`verrouOffreHtml('kops')`, 5.746) : inchangé.
- **Sommes au faux gabarit** (gratuit, 9,99 €) : `CarteStats` ferme chaque case de calcul AVANT le rendu (`fermerCase` :
  valeur, « au moins », couverture, data-* à chiffres retirés) et rend `GabaritChiffre` (« 1 234,56 € » inventé, flou, `inert`,
  `aria-hidden`) ; ni « Modifier » ni « ? », ni courbe, ni objectif. Cases restées nettes (détail) : `aposter`, `retirer`,
  `enligne`, `masquees`, `enroute`, `recus` (`CASES_DETAIL`).
- **Écrans de calculs non montés** : `dashboard` (Statistiques, Prix du marché), `semaine`, `compta` (Argent, factures,
  déclarer), `comptabilite` ⇒ `EcranCalculsFerme` (4 cases au gabarit, bouton « Voir Tout VRM »).
- **Gratuit** : Aujourd'hui, Ventes, Achats, Litiges, Annonces, Comptes NETS (`ECRANS_DETAIL_GRATUIT`, offresApp.js) ; le reste
  reste en aperçu flouté.
- **Serveur** : le widget passe sa réponse par `masquerCalculs` (sommes `null`, colis gardés).

## Les blocs d'analyse (« ni les analyses ») — liste exacte
Fermés parce que leur écran n'est plus monté hors offre :
- `src/ecrans/Stats.jsx` (onglet `dashboard`) : cartes `hero`, `courbe`, `rythme`, `activite`, `quand` (meilleures heures/jours),
  `comptes` (le compte qui vend le mieux), `plateformes`, `repartitions`, `marges`, `delais` (ce qui part vite), `dort`
  (ce qui dort), `records`, `details` ; `MeilleuresSources`, `RentabiliteSources` (boost rentable, sources), `VitesseEnvoi` ;
  `StatsNouveau`, `StatsPilotageApp`, `ObjectifDuMois` ;
- `PrixMarche` (`dashboard` · `prix`), `EcranMaSemaine` (`semaine`, bilan de la semaine), `ComptaPro` et `Comptabilite`
  (`compta`, `comptabilite` : bilan du mois, comparer les mois, URSSAF, bénéfice, exports, factures) ;
Fermés à leur place :
- `CourbeAnnonce` dans la fiche d'un article (`src/FichePaire.jsx`, vues et favoris dans le temps) ⇒ gabarit ;
- `ChiffresEbay` (eBay · Chiffres) ⇒ `EcranCalculsFerme` ;
- chaque case de calcul des cartes de chiffres (Aujourd'hui, Ventes, Achats, Annonces, Colis, Vestiaire).
**Pas touchés (à trancher)** : les vues et favoris PAR annonce dans la liste d'Annonces (un chiffre de Vinted par article, pas
un calcul de VRM) ; l'IA (`IaConseils`) est déjà fermée sous 19,99 € par `iaPermise`.

## Ce qui reste / limites
- Les abonnés 9,99 € d'avant : la protection est celle de `planDeLAbonnement` (CGV d'avant le 20 déc. ⇒ plan `null` ⇒ tout
  ouvert). Un 9,99 € souscrit entre le 20 et le 23 déc. voit ses sommes au gabarit : à aligner avec ce que l'intendant fait pour
  la compta (même règle de date).
- « Pas su » (réponse du serveur pas encore lue ou ratée) ⇒ gabarit (un vrai chiffre montré ne se reprend pas) ; plan `null` ⇒ ouvert.
- Les totaux posés hors des cartes de chiffres (en-têtes de groupe d'une liste, s'il y en a) ne sont couverts que si le banc
  les voit : le banc cherche la vraie somme partout dans le DOM et le réseau.
- Gratuit : ses données restent celles que le serveur garde (`historique: false`, `gratuits-legers`) — « tous ses achats »
  pour le gratuit demande de rouvrir l'historique, décision de Julien.

## Vérifier
- `node scripts/audit-achats-sans-kops.cjs` (règle exécutée, 5 mutations rouges).
- `node scripts/bancs/achats-sans-kops.cjs` (390 sombre, 1512 clair ; `BANC_DIST=` un build d'avant ⇒ rouge).
