# 1er déc. 2026 — « Par taille et par marque » (lot `claude/tailles-marques`) : DÉJÀ LIVRÉ, rien recodé

Demande validée par Julien : par taille et par marque, délai de vente médian et bénéfice moyen sur SES ventes réelles,
couverture « sur N ventes au prix d'achat connu », sans saisonnalité, dans l'écran de statistiques existant.

## Constat (code de `main` du 1er déc., lu avant de coder)

C'est exactement la carte **« Ce que tu vends le mieux »** (Statistiques › Finances, lot `rentabilite` du 21 nov., choix
n° 36 ; `src/vendsMieux.js`, `src/natif/ecrans/StatsVendsMieux.jsx`) :

- axes **Modèle · Marque · Taille · Modèle × taille · Source** (la marque et la taille LUES sur l'annonce reliée par SA
  transaction, jamais devinées d'un titre) ;
- par groupe : nombre vendu, prix moyen, **marge brute moyenne par paire** (sur les seules ventes au prix d'achat relié par
  identité — « sur K des N »), **délai médian** mise en ligne → vente (dates LUES seulement), taux de vente ;
- tri marge · vitesse · volume, « à racheter en priorité » (≥ 3 ventes) ;
- note de couverture « Marge sur K des N ventes (prix d’achat connu) » ; « — » et sa raison quand c'est pas su ;
- aucune saisonnalité (refusée le 11 oct.).

Une deuxième carte aurait été un second écran pour la même notion (interdit). Rien n'a été codé.

## ÉTAT À LA REPRISE

Rien à faire. Si Julien ne la trouve pas : Statistiques › Finances › « Ce que tu vends le mieux », axe Marque ou Taille.
