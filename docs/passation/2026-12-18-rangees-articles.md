# 18 déc. — Les cases des articles comme Kops (Achats, Ventes, Annonces)

Branche `claude/rangees-articles-18dec`. Lot visible : `rangees-articles` (Quoi de neuf).

## Ce que Julien a demandé (mot pour mot)

Capture de la page Achats de Kops à l'ordinateur, puis : « Enfin, je veux que tu fasses le même visuel plutôt pour par exemple les
cases avec les articles, tu vois. Pas le reste. »

## Ce qui est livré (les rangées seulement ; filtres, onglets, barres : inchangés)

1. **Achats à l'ordinateur, « Liste »** (`RangeeTableau`, src/natif/ecrans/AchatsV3.jsx) : les colonnes de Kops, dans l'ordre —
   Article · Transporteur · Point relais · Statut · Commandé le. La colonne Prix disparaît : le prix est SOUS le titre (Kops), il
   ne s'écrit qu'une fois. Article = vignette, titre sur une ligne (entier au survol), dessous « 32 € · 👤 compte ». Transporteur =
   logo + nom, le n° de suivi dessous. Point = icône + nom, l'adresse lue dessous (celui de SON colis, `point`/`arrivee`, jamais
   deviné). Statut = une étiquette (neutre : le vert ne dit que l'argent, finitions.css du 4 déc.). Commandé le = « il y a 26 min »,
   « il y a 4 h », sinon « 11 nov. ».
2. **Le tableau de travail** (src/natif/TableauTravail.jsx — Ventes à envoyer / en route / terminées, Annonces, l'ancien tableau
   d'Achats) : sous le titre, `prixArticle` (encre) puis `compteArticle` (silhouette + pseudo) puis le reste en gris ; le titre sur
   une ligne (Ventes en avait deux) ; la date de vente et « Commandé le » par `CelluleQuand`.
3. **Téléphone** : Achats en route — « 32 € · 👤 compte » sous le titre, la ligne du transport inchangée ; Ventes — le compte à droite
   de la ligne du transport (là où un achat a son point). **Jamais de point relais sur une vente** (décision du 13 déc.).
4. **Le compte ne s'écrit que s'il y a PLUSIEURS comptes** dans les lignes reçues : un seul compte sur chaque ligne serait la même
   phrase répétée (CLAUDE.md §7).

Pièces partagées : src/natif/RangeeArticle.jsx (`quandRelatif`, `CelluleQuand`, `IconeCompte`) et src/natif/rangees-articles.css
(Achats v3 ne charge pas TableauTravail : budget de vitesse).

## Pas fait (exprès)

- Les filtres de statut et leurs compteurs : un autre chantier (on n'en crée pas d'autres).
- Le choix « Photos · Liste » d'Achats garde son défaut (Photos) : changer le défaut est SON choix.
- Pas de couleur de statut (« Terminé » vert chez Kops) : la règle « vert = argent » du 4 déc. l'interdit.

## Preuves

- Banc `scripts/bancs/rangees-articles.cjs` (CI part 2) : 1512 sombre et clair, 390 sombre. ROUGE sur le main d'avant, vert après
  (voir la PR).
