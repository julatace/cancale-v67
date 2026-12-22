# 22 déc. — Le regard d'un revendeur (branche `claude/regard-revendeur-22dec`)

Julien : « Tout doit être parfait. Réfléchis comme un reseller : quelqu'un qui a besoin d'un outil pratique,
compréhensible et simple d'utilisation » ; « pense à tous les cas possibles ».

## Ce qui a été fait

Trois revendeurs INVENTÉS (aucune donnée réelle, aucune écriture en base), joués dans l'app servie localement
(vrai `dist/`), à 390 tactile et à 1512 :

| revendeur | base (`scripts/bancs/_regard-revendeur-bases.cjs`) | offre |
|---|---|---|
| **Léa**, débute | 1 compte Vinted, ~30 articles, 1 offre reçue, 1 colis à retirer | Extension 10 € |
| **Karim**, gros volume | 3 comptes Vinted + eBay + Leboncoin + Vestiaire, ~600 articles | Tout VRM 20 € (le « 25 € » n'existe plus depuis le 21 déc.) |
| **Sophie**, eBay seul | 1 compte eBay, ses commandes, ses messages, ses versements, l'étiquette prépayée d'eBay reçue par e-mail | Tout VRM 20 € |

Douze gestes du quotidien joués depuis Aujourd'hui, chacun par le chemin le plus court qui existe
(`scripts/bancs/_regard-revendeur-gestes.cjs`) : voir ce qui s'est vendu · imprimer les bordereaux · quoi poster
· retrouver un article par son N° · publier un nouvel article · répondre à une offre · écrire aux favoris · ce que
j'ai gagné ce mois · ce qui dort · retrouver un achat · quoi déclarer à l'URSSAF · connecter un site.

- `scripts/bancs/regard-revendeur.cjs` compte touchers, écrans, défilés et mots lus ; il est **rouge** si l'un des
  5 gestes les plus courants (vendu, imprimer, poster, N°, offre) prend plus de touchers que
  `scripts/bancs/references/regard-revendeur-reference.json` ou n'aboutit plus.
- `scripts/audit-touchers-gestes.cjs` (sans navigateur) garde la référence : présente pour les 3 revendeurs × 2
  largeurs, ≤ 3 touchers par geste courant, jamais plus haute que celle d'`origin/main`, juge branché ;
  `--prouve` : chaque mutation rend l'audit rouge.
- `scripts/bancs/regard-revendeur-cas.cjs` : les cas limites (voir le tableau).

## Les touchers mesurés (build de la branche ; « — » = aucun chemin aujourd'hui)

| geste | Léa 390 | Léa 1512 | Karim 390 | Karim 1512 | Sophie 390 | Sophie 1512 |
|---|---|---|---|---|---|---|
| voir ce qui s'est vendu | 1 (aperçu) | 1 (aperçu) | 1 | 1 | 1 | 1 |
| imprimer les bordereaux | 1 | 1 | 1 (+ défiler) | 1 | — (banc) | — (banc) |
| quoi poster | 1 (aperçu) | 1 (aperçu) | 1 | 1 | 1 | 1 |
| retrouver un N° | — (aperçu) | — (aperçu) | 2 (Annonces → taper → la fiche) | à mesurer (la ligne du tableau coche au lieu d'ouvrir) | sans objet | sans objet |
| publier un nouvel article | 2 | 2 | 2 | 2 | 2 | 2 |
| répondre à une offre | — (aperçu) | — (aperçu) | 3 (Messages → le fil) | 2 (Messages → le fil) | sans objet | sans objet |
| écrire aux favoris | — (aperçu) | — (aperçu) | 1 | 1 | sans objet | sans objet |
| gagné ce mois | — (aperçu) | — (aperçu) | 0 | 0 | 0 | 0 |
| ce qui dort | — | — | 5 (Annonces → Filtrer → Ancienneté → Dorment → Voir) | — | — | — |
| retrouver un achat | 1 (+ 2 défilés) | 1 | 1 (+ 2 défilés) | 1 | — (aucun achat) | — |
| quoi déclarer (URSSAF) | — (aperçu) | — (aperçu) | 1 | 1 | 1 | 1 |
| connecter un site | 2 | 3 | 2 | 3 | 2 | 3 |

Les nombres sont les mêmes sur `origin/main` (les corrections de la branche ne changent pas le nombre de touchers,
sauf « retrouver un N° » : le N° tapé passe maintenant en tête de la liste d'Annonces).

Captures (base inventée) : `docs/design/avant-apres/regard-revendeur-*.png` (Argent « Reçu » avant/après, en-tête de
Ventes après, Léa à 10 € en aperçu, l'offre de Karim ouverte).

## Corrigé (sûr, local)

1. **Ventes à 390** : l'en-tête « À envoyer · 31 » tenait sur 3 lignes et « Scanner » se coupait en « Scan/ner »
   (`src/scanner/bouton-scanner-colis.css`).
2. **Aujourd'hui** : la ligne d'alerte « À vérifier » ne disait pas quoi vérifier ⇒ « Vérifier que tout va bien »
   (`alertesG.verifier`, 5 langues).
3. **Argent à 390** : le chiffre « Reçu » se coupait (« au moins 1794,… ») ⇒ « au moins » passe sur sa ligne
   (`src/design/verre-ecrans.css`).
4. **Annonces** : taper « 3 » sortait d'abord les tailles 36, 37… ; l'article N° 3 passe maintenant en tête
   (`numeroEnTete`, `src/articles/modele.js` ; l'ordre seul, rien n'est retiré ; même identité `cle` que partout).
   Pas encore dans le tableau de l'ordinateur (`TableauTravail`, rangé par compte) : à faire.

## Les frictions, de la plus grave à la plus légère, et la branche qui s'en charge

Voir le compte rendu de la session (rapport du 22 déc.) ; résumé :

| # | friction | branche |
|---|---|---|
| 1 | Léa à 10 € (Extension) arrive sur un Aujourd'hui flouté : 9 gestes sur 12 sont fermés (décision du 21 déc. : VRM en aperçu pour l'offre Extension) | décision de Julien |
| 2 | Publier un nouvel article depuis l'iPhone : pas de « + » en haut ni d'entrée dans le Menu ; le seul chemin passe par Annonces | `claude/finitions-22dec` |
| 3 | Sophie (eBay seul) : « Imprimer » et « Achats » ne mènent à rien d'utile ; « Reçu · mois » renvoie à Ventes alors que les versements eBay sont lus | `claude/ebay-fini-22dec` |
| 4 | Achats : la recherche est à deux écrans sous À retirer, Mode relais, QR, Chiffres, Points relais | `claude/achats-plateformes-22dec` |
| 5 | Achats : « À retirer 1 » en haut, onglet « À retirer 0 », Chiffres « À retirer : 1 » — trois chiffres pour une chose | `claude/achats-plateformes-22dec` |
| 6 | Karim à 390 : « Imprimer les 6 bordereaux » tombe sous la barre du bas (il faut défiler) | `claude/finitions-22dec` |
| 7 | Karim à 390 : Aujourd'hui fait ~2 500 px et une douzaine de blocs | `claude/finitions-22dec` |
| 8 | « 27 colis à vérifier · Date limite inconnue » : héros vague, sans geste | `claude/finitions-22dec` |
| 9 | « Connecter un site » : deux portes (Menu → Mes sites, Paramètres → Connexions) | `claude/plateformes-visuel-22dec` |
| 10 | « 12 annonces à relier eBay » : jargon | `claude/plateformes-visuel-22dec` |
| 11 | Tuile « Prix à baisser · 0 » sans geste ; ovale vide à 2560 | `claude/finitions-22dec` |
| 12 | iPad 820 : le pied de la colonne « Extension éteinte… » est coupé | `claude/plateformes-visuel-22dec` |
| 13 | 2560 : la ligne d'alerte s'étire sur toute la largeur | `claude/finitions-22dec` |
| 14 | Achats à 390 : la puce « V 240 » collée en haut chevauche le contenu au défilement | `claude/achats-plateformes-22dec` |
| 15 | 1512 : les squelettes « À faire » restent longtemps | `claude/finitions-22dec` |
| 16 | Résilié alors que les mentions légales sont vides : « Les abonnements ouvrent bientôt » | geste de Julien (`public/legal/editeur.js`) |
| 17 | Gratuit sans statut serveur : « Ton abonnement a pris fin » au lieu de « Bienvenue » (selon la réponse du serveur) | à vérifier, abonnement |
| 18 | CLAUDE.md §3 « Offres » dit encore 15 € ; le code dit Gratuit · 10 € · 20 € | passation |
| 19 | Le héros dit deux fois « au moins » (règle §5 : on garde) | — |
| 20 | Anglais : le choix de langue reste caché (décision du 18 déc.) | — |

## Cas limites

Le tableau « cas | état | corrigé / à faire » est dans le rapport de la session ; le banc
`regard-revendeur-cas.cjs` les rejoue tous (aucune erreur, pas d'écran blanc, ni NaN ni undefined, aucun 0 € inventé
en panne, rien ne déborde).

## Pour la suite

- Après tout changement de parcours : `RELEVE=1 SHOTS=… node scripts/bancs/regard-revendeur.cjs` écrit les mesures dans `SHOTS/mesures.json` ;
  baisser la référence quand un geste raccourcit (jamais la monter : `audit-touchers-gestes` T3 l'interdit).
