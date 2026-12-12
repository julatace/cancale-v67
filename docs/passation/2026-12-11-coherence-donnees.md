# 11 déc. 2026 — Cohérence des données (lot `coherence-donnees`)

Julien : « on ne doit jamais afficher une donnée fausse, mélangée entre comptes ou au
mauvais endroit ». Ce lot : (1) mesure de la VRAIE base en lecture seule (comptages
uniquement, aucune donnée réelle ici) ; (2) corrections à la source ; (3) une garde
unique `src/coherence/` qui vérifie AVANT d'afficher et dit « à vérifier » au lieu de se
taire ; (4) le même contrôle chaque nuit côté serveur ; (5) les preuves.

## 1. Ce que la base contenait (mesuré le 11 déc., lecture seule, projections scalaires)

| famille | incohérence | nombre | écran touché | cause | où |
|---|---|---|---|---|---|
| ventes | état Vinted en ANGLAIS « Order completed… » rangé « en cours » ⇒ jamais dans le REÇU, le CA déclaré ni l'URSSAF | **183** (167 + 16) | Argent, URSSAF, bilan | `classifyOrderStatus` ne lisait que le français | `src/App.jsx:10137` — **corrigé** (+ copie serveur `api/_lib/ventes-regle.js` refabriquée) |
| ventes | remboursement en anglais (« Not sent. Buyer refunded. », champ machine `failed`) compté VENDU | **4** | Ma journée, Ventes, Argent | l'état texte n'est pas reconnu ; le champ machine dit `failed` | `src/App.jsx:10832` — **n'est plus compté, nommé « à vérifier »** |
| ventes | `orders_bought` (anciennes lignes d'août) contenant des VENTES du même compte | **127** (5 comptes, 1 vendeur) | aucun (l'app ignore déjà `orders_bought`, `src/App.jsx:3788`) | ancienne capture | mesuré chaque nuit (`achats-anciens-lignes`), non effacé (aucune écriture en production) |
| colis | « Bordereau envoyé au vendeur » avec un champ machine « en attente » ou vide : pas compté par `aExpedier` | 6 lignes, 5 ventes candidates (2 vendeurs) | Ma journée « À envoyer », widget | la règle lit le champ machine seul | `src/App.jsx:11134` ; correctif de comptage = lot `claude/urgence-ventes-11dec` (pas refait ici) ; **la garde l'attrape** (`a-envoyer`, « moins-que-prouvées ») |
| bordereaux | bordereau « prêt » d'une vente ANNULÉE (sans marque `annulee`) | **6** | Colis | marque posée à la lecture du bordereau seulement | garde `bordereau-annulee` + contrôle de nuit |
| N° | fiches de N° dont le compte (`accountId`) n'est lu que chez UN AUTRE vendeur | **401** (1 vendeur ; 144 articles présents dans les annonces de l'autre) | Stock, Annonces | fiches recopiées d'une autre installation | garde `fiche-hors-comptes` (rien n'est changé : un N° n'est jamais réattribué) |
| N° | fiche sans N° | 1 | Stock | — | contrôle de nuit `fiches-sans-numero` |
| N° | même N° porté par 2 fiches | 38, dont **0** parmi les articles présents | — | paires passées (normal) | garde `numero-double` (seul cas rouge) |
| coffres | photo/brouillon rangé sous un autre compte que celui de l'annonce | **23** ; 1 article d'un autre vendeur ; 40 articles dans 2 coffres | Republier | coffre posé depuis l'onglet d'un autre compte | garde `mauvais-compte` + contrôle de nuit |
| messages | une conversation sous deux comptes | **1** | Messages | — | contrôle de nuit `conversations-deux-comptes` |
| e-mails | e-mail de vente attribué à un pseudo différent du compte qui liste la vente | **4** (51 e-mails d'un pseudo inconnu) | E-mails, Colis | adresse de réception partagée par deux comptes | contrôle de nuit `emails-vente-mauvais-compte` |
| widget | ligne du widget sans mois (`ym`) | 1 (49 jours) | widget | ancienne écriture | `api/widget.js` lit déjà le mois ; contrôle `widget-sans-mois` |
| achats | achats dont le détail dit « vendeur » | 113 (109 = les lignes `orders_bought` ci-dessus, 4 entre deux comptes du même vendeur, permis) | — | — | rien à corriger |

**Rien de faux trouvé** (0) : transaction sous le mauvais compte (1 417 reliées au profil ;
119 dont le profil n'a pas d'id lisible), transaction en double entre comptes ou vendeurs,
autre devise, date future, prix illisible des annonces (1 148, tous objets `{amount}`),
article prouvé vendu encore en ligne, article dans deux comptes, vente listée deux fois
(3 559 ventes, 3 355 achats), bordereau sous le mauvais compte ou d'un achat, capture
estampillée d'un autre compte ou dans le futur, deux paires présentes sous un N°.
`vinted_sales_hidden` existe encore (2 vendeurs) mais n'est lu par aucun total (§3).

## 2. La garde `src/coherence/`

- `invariants.js` — 16 invariants purs, chacun rend la liste des ids en défaut, ou `null`
  (« pas su » ⇒ jamais un faux « à vérifier ») : vendue-présente, envoi-parti,
  numero-double, fiche-hors-comptes, mauvais-compte, achat-vente, compte-exclu,
  montant-illisible, deux-mois, dates-impossibles, doublon, totaux (Ma journée / Argent /
  Ventes, même mois, tolérance 1 €), passu-zero, a-envoyer (montré = publication =
  somme des sites, et pas moins que les ventes que Vinted dit « à envoyer » par ses mots),
  bordereau-annulee, etat-contredit. Familles : ventes, colis, stock, argent, messages.
- `useCoherence.js` — appelé par la coque (`src/App.jsx:34480`) ; `totaux.js` — chaque
  écran dépose son total du mois (Argent `src/ecrans/Compta.jsx`, Ventes
  `src/ecrans/Comptabilite.jsx`, Ma journée la coque).
- Affichage : UNE ligne discrète « N données à vérifier » dans les choses à régler
  d'Aujourd'hui (`src/aujourdhui/Branche.jsx`, `LigneAVerifier`, rien si tout se tient),
  « Pourquoi ? » + « Voir » ; la liste complète dans Réglages → Sécurité des données
  (`CoherencePanneau`). Journal sur l'appareil (`vrm_coherence`), aucune écriture en base.
- Côté serveur : `api/_lib/coherence-base.js` (23 mesures, lectures projetées), greffé
  sur le contrôle de nuit (`api/_lib/controle-nuit.js`, contrôle `coherence-donnees`,
  cron du matin — aucune fonction `api/` de plus). N'enregistre que « clé·nombre ». La nuit, il ne lit PAS
  les trois listes lourdes (ventes, achats, annonces entières : budget du cron, `audit-charge-milliers`,
  `audit-rappels-paire`) — leurs mesures restent « pas su » la nuit, la mesure à la demande les lit.
- Audit réel rejouable : `scripts/mesure-coherence-reelle.cjs` (clé de service en
  variable d'environnement, GET projetés seulement, n'imprime que des comptages). Le nom
  demandé `audit-donnees-reelles.cjs` était déjà pris (gardien des adresses, 2 déc.).

## 3. Preuves

`node scripts/audit-coherence-donnees.cjs` (38 contrôles) : chaque invariant sur un jeu
inventé, la règle des ventes (app = serveur), la garde de la coque (« À envoyer » 2 au
lieu de 5), les 23 mesures sur une base inventée, le code d'AVANT (`e24f845d43`, rouge),
et `--prouve` : un témoin non muté vert puis 19 mutations, chacune rouge.

Banc `scripts/bancs/coherence-donnees.cjs` (base inventée, vrai `dist/`, 390 tactile et 1512, clair et
sombre, 37 contrôles) : base propre ⇒ rien à vérifier ; base piégée ⇒ UNE ligne « 3 données à vérifier »
dans « À régler » ; la liste dans Paramètres → Données → Sécurité des données ; totaux Ma journée /
Argent / Ventes égaux ; widget +3 ventes, +99 € (la remboursée jamais comptée). Il a trouvé un vrai défaut :
au téléphone v4, « À régler » vit en tête de Messages et la ligne s'y perdait (corrigé, `src/App.jsx`,
`LigneAVerifierMessages`).

## 4. Pas fait / à savoir

- Aucune donnée n'a été corrigée en base (consigne : aucune écriture en production). Les
  127 lignes `orders_bought`, les 23 coffres, les 401 fiches restent ; ils sont comptés
  chaque nuit et montrés « à vérifier », jamais devinés.
- La garde de l'app ne nourrit pas encore 7 invariants (vendu et en stock, à envoyer et parti, N° en
  double, rangé sous le mauvais compte, vente dans deux mois, « pas su » affiché 0, bordereau d'une vente
  annulée) : ils s'affichent « pas encore vérifié » dans la liste ; le contrôle de nuit, lui, les mesure
  sur la base (coffres, bordereaux, N° en double présents).
- `PAS_UNE_VENTE` (app = extension) n'a pas été touché : le remboursement anglais est
  écarté par le champ machine `failed`, sans monter l'extension.
