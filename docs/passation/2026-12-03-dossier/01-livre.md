# Ce que cette session a livré (fusionné sur main)

Récit détaillé de chaque lot : `docs/passation/2026-12-0x-<nom>.md` (même nom que la branche, le plus souvent).

## Données justes, client neuf
- #1617 Stock : « N° à écrire » seulement pour les articles encore chez lui (`audit-numeros-a-ecrire-presents`).
- #1623 panne des commandes : 404 de `my_orders` vu, dit, mis en pause ; forme de la nouvelle liste apprise (5.485).
- #1636 sonde des captures (`api/_lib/sonde-captures.js`, `/api/sante` → `captures`).
- #1638 client à 2 comptes : « Lire tous mes favoris » par la page, Argent sans ventes lues.
- #1655 « B007 » = « B7 » (`cleNum` partout ; SQL `052-cle-num-lettres.sql` écrit, NON appliqué, facultatif).
- #1654 adresses réelles retirées du dépôt + gardien par empreintes (`audit-donnees-reelles`).
- #1656 Messages : le compte de l'onglet d'abord, même avec une extension en retard.
- #1646–#1648, #1652, #1653 chasses aux bugs n° 2 et 3.

## Achats, ventes, relier
- #1621, #1664, #1669 Achats « comme Kops » : onglets de statut et compteurs, tableau, code de retrait à côté
  de la date, transporteur, frise du suivi (`src/achatsKops.js`, ext. 5.495).
- #1618 filtres de Relier (Compte, Statut, Afficher, Filtres ; « Relié » en vert).
- #1663 Ventes : « Relier un achat » ; vente ↔ annonce SEULEMENT automatique (sa décision).
- #1665/#1668 Mes comptes : ajouter un compte par son lien avant qu'il soit connecté, animations.

## Écrans pour un débutant, design
- #1624 lien pour ton aide, #1626 clôturer l'année simple, #1631 numéros pour un débutant, #1634, #1640, #1625.
- #1629 icônes (Lucide, une tuile neutre, logos officiels), #1633 typo 15/22, #1637 Argent en images, #1611 DESIGN.md.
- #1632 et #1673 bordereaux : attente qui suit chaque PDF ; **classique = la vraie A4** (étiquette à taille réelle,
  N° 12,5 mm jamais sur un texte, aperçu de la feuille entière, pastille « Classique · A4 »).

## E-mails, accueil
- #1594 e-mails refaits (direction C « App »), série « inscrit sans abonnement » éteinte tant que `RELANCES_INSCRITS≠1`.
- Accueil public : PR #1593, voir `02-en-cours.md`.

## Extension
- #1619 republier à la main sans extension (1 à 20 photos, marque renforcée).
- #1671 favoris : l'envoi par la page retrouve la conversation ouverte par Vinted → **5.501.0 servie**.

## Main au vert
- #1672 : une vingtaine de rouges des fusions du 2 déc. corrigés sans affaiblir ; budget Ma journée/Ventes relevé
  de +23/+22 Ko en dernier recours, raison écrite dans `scripts/budget-vitesse.json` (`2026-12-02-main-vert.md`).
