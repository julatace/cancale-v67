# 21 déc. 2026 — L'aperçu sans l'app complète : rien de réel lisible

## La décision

Julien, à propos des offres Gratuit et Extension (21 déc.) :
« tu peux aller sur VRM, mais en gros, tout sera flouté, quoi. Ça montrera pas les vraies informations », et
« Même 10 euros… il n'y a pas les ventes, il n'y a pas les achats ». VRM complet commence à 15 €.

La règle, relayée par la session coordinatrice et appliquée à toute offre sans l'app complète (Gratuit, Extension,
abonnement expiré ou impayé) :

- **aucune donnée réelle lisible** : ni ligne (les 3 premières non plus), ni montant, ni chiffre, ni code de retrait,
  ni titre d'article, ni nombre dans un onglet ; Aujourd'hui compris ;
- restent nets : les titres d'écran et de section (balise de titre ou en-tête de section, **sans chiffre**), la carte
  « Ton abonnement a pris fin / Voir les offres » et son bouton, les éléments gardés (`data-apercu-garde`) ;
- remplace l'extrait du 8 nov. (« titres, 3 premières lignes de chaque liste »).

## Ce qui a changé (`src/abonnement/apercu.js`)

- `LIGNES_NETTES_APERCU = 0` : une ligne rangée (`data-apercu-liste` / `data-apercu-rang`, gardés) est floutée quel que
  soit son rang. `APERCU_LIGNES = 3` ne sert plus qu'à la liste des OFFRES (PlansSoloPro, aucune donnée).
- `estTitre` : plus de « court texte en gras » — un nom d'article ou de point relais en gras passait. Un titre est une
  balise de titre, `role="heading"` ou un en-tête de section natif (`.n-groupe-titre`, `.n-v3-entete-titre`,
  `.n-v4-lab-section`, `data-apercu-titre`), court et sans chiffre (« À envoyer · 3 » est flouté).
- Le flou en CSS reste `!important` + `:not(#_):not(#_)` (lot abonnement-propre du même jour).

## Gardé — à faire confirmer par Julien

La décision du **20 déc.** (« quand une personne résilie son abonnement, elle a encore ses anciennes données, mais ses
nouvelles sont floutées », écrite dans les CGV) n'a PAS été retirée : un ANCIEN abonné relit ses lignes datées d'avant
la fin de sa période payée (`netLigne`, `netParDate`). La consigne du 21 déc. cite l'abonné expiré ; les mots de
Julien du 21 déc. parlent du Gratuit et de l'Extension. Retirer l'exception changerait aussi les CGV : c'est sa décision.

## Preuves

- banc `abonnement-propre` (Ventes, Achats, Annonces, Argent ; 390 et 1512) : aucune ligne rangée nette, aucun chiffre
  lisible, aucune donnée de l'exemple lisible (titres, pseudos, codes, points relais) — 15 rouges sur le code d'avant ;
- banc `apercu-cache-cache` : C3 « aucune ligne nette », « Bénéfice » en gras et son montant floutés ; `--prouve`
  remet les 3 lignes nettes ⇒ ROUGE ;
- `audit-abonnement-propre` : la vraie règle jouée sur un petit DOM (liste par groupes, montants, code en cases,
  nom en gras) — 2 rouges sur le code d'avant.
