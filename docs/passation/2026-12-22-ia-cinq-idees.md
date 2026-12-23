# 22 déc. 2026 — IA : cinq idées (format de colis, relancer, vérifier, publié deux fois, lots) + vendu sur un compte Vinted ⇒ masqué ailleurs

Branche `claude/ia-cinq-idees-22dec` (non fusionnée). Coût : **zéro**. Tout est en règles pures, sans IA en ligne. L'IA du
navigateur (`src/iaNavigateur.js`) peut seulement FORMULER (un titre, un message). Chaque sortie de l'IA est relue par une
règle qui la refuse si elle invente quelque chose.

## ⚠️ À BRANCHER (pour les branches IA en cours) — à lire en premier

| pièce | où la brancher | comment |
|---|---|---|
| **Format de colis** | `claude/annonce-complete-22dec`, publication (Atelier) | Quand `v.colis` est vide : `proposerFormat({ article: { categorie, avecBoite, transporteur }, envoisPasses, reglage: load('vrm_format_colis'), choixActuel: v.colis })`. S'il rend `{ format }`, mettre `v.colis = format` (champ proposé, modifiable) et monter `<FormatPropose proposition={…}/>`. **Aucune question.** `envoisPasses` = SES envois `[{ categorie, format, transporteur, incident: false\|true\|null, cause }]` (incident `null` = pas su, ne compte pas). |
| **Vérifier avant de publier** | même branche, au-dessus de « Publier » | `<VerifierAvantPublier annonce={…} onChange={(a) => …}/>`. On bloque seulement si `!peutPublier(verifierAnnonce(a))` (photo, prix ou champ obligatoire manquant). |
| **Relancer + diagnostic** | le robot (regroupement du jour) | `annoncesALancer(annonces, { memoire: load('vrm_relance_annonces') })` puis `regroupementDuJour(liste, memoire)` (null = déjà proposé aujourd'hui) ; pour chaque ligne : `validerProposition(a, sortieIA)` sinon `propositionParRegles(a)`, `couvertureProposee(a, meilleurePhoto)` (règle de la meilleure photo de `claude/ia-trois-idees-22dec`), `diagnosticAnnonce(a, sesVentes)` (`a.scorePhoto` = le score 0…1 de cette même règle) ; `<RelancerAnnonces lignes porte onValider onNonMerci onAjusterPrix/>`. Valider ⇒ `commandeRelance(a, proposition)` envoyé par l'action groupée `modifier` après `peutAgir` (capacité `modifannonce`). Ajouter `vrm_relance_annonces` à `SYNC_KEYS` au branchement. ⚠️ La commande `modifier` ne porte PAS les photos : la couverture passe par le plan photo de Republier. |
| **Publié deux fois** | Ma journée / le robot | `doublonsAnnonces(annoncesEnLigneDeTousLesSites)` ⇒ `<DoublonsAnnonces groupes onOuvrir/>`. « Ouvrir » ouvre chaque annonce. VRM ne supprime rien. Prolonge `src/enLigneDeuxFois.js` (autres sites, marque VRM, empreinte = « semble »). |
| **Lots** | `claude/ia-reponses-22dec` (offres aux favoris) | `lotsPossibles(favoris, reglage.lotFavoris, { historique })` ⇒ `<LotsProposes lots porte onProposer/>` ; message : `messageLot(lot, { texteIA })` (le texte de l'IA est refusé si son montant ≠ l'offre) ; offre : `offreDuLot(lot)` par le chemin d'offre existant, sur SON toucher (ou par l'automatisme des favoris, s'il est allumé). |
| **Remise de lot qui s'ajuste** | Paramètres des offres aux favoris | `<ReglageRemiseApprise reglage={lotFavoris} historique={lotsEnvoyés} ecrire={…}/>`. L'option est **éteinte par défaut** (`ajuster: true` seulement par SON toucher). Il fixe lui-même les bornes `min`/`max`. Historique : `[{ taux, resultat: 'vendu'\|'refuse'\|'sans_reponse' }]`, lu, jamais deviné. |

## Ce qui est livré et monté

- **Réglage « Format de colis »** : Paramètres → Ventes → Colis (`format-colis`), synchronisé (`vrm_format_colis` dans
  `SYNC_KEYS`). Deux choix : « le plus petit qui convient » (par défaut) ou « je choisis moi-même ». Avec « je choisis »,
  rien n'est posé. Un choix déjà fait sur une annonce n'est jamais écrasé.
- **Vendu sur un compte Vinted ⇒ masqué sur ses autres comptes Vinted** (décision de Julien du 22 déc.) :
  `listeMasquerAilleurs` (`src/reglesAuto.js`) accepte une vente Vinted sur une AUTRE annonce, reliée par identité
  (`articlesVendusAilleurs` ⇒ `memes` = même photo de fiche, `recreeDe`, fusions). Le réglage est celui de « retirer partout »,
  allumé par défaut (`autresComptesVinted`). **L'extension n'a pas changé** : `masquerAFaire` masque déjà seulement sur le compte
  de l'onglet, si le geste a été appris, dans les plafonds, et démasque après une annulation. La capacité `masquerailleurs`
  (5.409.0) suffit, donc pas de commit [ext]. Même N° sur un autre compte Vinted sans photo commune ⇒ rien d'automatique, une
  ligne « pas sûr » dans « Retirée partout » (`pasSursComptesVinted`, raison `vinted-compte`).

## Règles (src/iaCinq/)

- `formatColis.js` : le plus petit format qui convient = la table par famille de catégorie, ou SES envois. Il faut au moins
  2 envois sans incident, avec le même transporteur d'abord. Un refus pour cause de format écarte ce format et les plus petits.
  En cas de doute, on prend le plus petit et « Pourquoi ? » le dit. Catégorie inconnue ⇒ rien (le titre n'est jamais lu).
- `verifierAnnonce.js` : mots interdits, autre marque (« style Nike » sur une Adidas), catégorie incohérente, prix nul ou
  absurde, champ, photo ou prix manquant (**les seuls bloquants**), tout en majuscules, coordonnées ou liens. Chaque problème a
  une correction d'un toucher.
- `annoncesALancer.js` : en ligne depuis plus de 21 j, zéro favori LU (si les favoris ne sont pas lus, rien n'est proposé), au
  plus un regroupement par jour, un refus met l'annonce en pause 30 j. La proposition n'utilise que SES mots. La commande est
  une modification sans le prix. **Diagnostic « prix ou photos ? »** : la cause « prix » demande au moins 3 ventes comparables
  (même marque et même famille), avec un prix au moins 20 % au-dessus de leur médiane (sinon le `prixDepart`). La cause
  « photos » demande un score de meilleure photo sous 0,45. Rien n'est démontré ⇒ « Pas de cause claire ».
- `doublonsAnnonces.js` : même photo exacte ou même marque VRM ⇒ sûr ; empreinte proche ⇒ « semble ». Le titre, la marque et
  la taille ne sont jamais lus.
- `lotsPossibles.js` : une personne, un compte, au moins 2 articles en vente prouvée. Prix = `lrOffreLot` (la règle existante),
  jamais sous la somme des planchers. Un article sans plancher ⇒ pas de lot. Le montant du message = celui de l'offre.
  `remiseLotApprise` : il faut au moins 10 lots mesurés par tranche de remise. On garde la plus petite tranche à 10 points au
  plus de la meilleure, dans SES bornes. Sinon c'est la remise réglée qui s'applique.

## Sources (lues le 2026-12-22 dans les extraits du moteur de recherche ; www.vinted.fr était bloqué par le réseau de la session)

- help/51 : le format se choisit à la mise en ligne, les limites sont celles du transporteur, on ne change plus après le paiement.
- help/160 : un colis plus gros que le format choisi peut coûter des frais, à changer au dépôt.
- Grille officielle kg/cm : **pas trouvée** (500 g / 1 kg / 2 kg viennent de sites tiers, donc absents de la table).
- catalog-rules, help/307 : contrefaçons, pas de marque sans rapport (titre, description, mots-clés), pas de « inspiré par » ni
  de « semblable à ». help/349 : informations privées (téléphone, adresse, banque). Règle explicite sur les coordonnées dans une
  description : pas trouvée.

## Vérifications

- `node scripts/audit-ia-cinq-idees.cjs` : 45 contrôles, avec des mutations intégrées (chaque garde affaiblie ⇒ rouge). Rouge
  sur origin/main (modules absents).
- `scripts/audit-regles-auto.cjs` P9 mis à jour pour la nouvelle décision. Verts : regles-auto, retirer-partout, deux-comptes,
  vc-ventes-ailleurs, lot-relance, coherence, traduction, quoi-de-neuf, icones, boutons, dates-paris.
- Banc `scripts/bancs/ia-cinq-idees.cjs` (outils/ia-cinq-idees/) : 390 et 1512 px, clair et sombre, porte fermée.

## Limites

- La marque VRM (filigrane) ne relie pas encore deux fiches Vinted dans `memes` : pour masquer, seule la photo de fiche compte.
- Un N° seul n'est pas une identité entre deux comptes Vinted (deux articles sous un N° existent) : c'est une ligne « pas sûr ».
- Quatre lignes de « Quoi de neuf » (vérifier, relancer, publié deux fois, lot) annoncent des pièces que le robot et la
  publication doivent encore monter : à garder avec leur branchement.

## Reprise du 22 déc. au soir (agent arrêté par erreur, chantier repris)

- `origin/main` fusionné (vraie fusion ; Quoi de neuf et ses traductions : les deux côtés gardés).
- **Aucune IA à l'offre Extension (10 €) ni au Gratuit** (Julien : « simulation 10 balles, il y a pas d'IA ») : une seule porte,
  `apiModele` (`src/iaNavigateur.js`, `PLANS_SANS_IA`, `poserPlanIA`, `iaPermiseParOffre`), posée par le plan que le SERVEUR publie
  (`publierAbonnement`, `src/abonnement/etatAbonnement.js`). Le propriétaire et « pas su » ne sont jamais bridés. Toute fonction qui
  parle à l'IA de Chrome passe par elle (les réponses rapides aussi). `node scripts/audit-ia-offre-extension.cjs --mutations` :
  7/7 mutations tuées, rouge sur origin/main. La même porte est posée, à l'identique, dans les quatre lots du 22 déc.
  (achats-ia, ia-trois-idees, ia-cinq-idees, ticket-achat) : leurs fusions ne se gênent pas.
  À savoir : le traducteur intégré de Chrome (`Translator`, messages et eBay) n'est pas derrière cette porte ; ces écrans sont de
  toute façon en aperçu flouté pour l'offre Extension et le Gratuit (`src/abonnement/offresApp.js`).
- Extension : pas touchée.
- Fusion de `main` : le réglage « Format de colis » reste dans « Colis et bordereaux » (la catégorie `ventes` coupée en deux le 21 déc.).
- Les pièces « À BRANCHER » (tableau en tête) restent à monter par leurs branches (`annonce-complete`, le robot, `ia-reponses`) :
  elles réécrivent `src/enAttente/` et la file des favoris ; les monter ici ferait des conflits.
