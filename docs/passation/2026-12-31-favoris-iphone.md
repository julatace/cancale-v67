# Favoris et offres sur iPhone — 31 décembre 2026

Julien : « L'onglet Favoris sur iPhone, tu peux faire beaucoup mieux. » Rien n'est en ligne avant son accord.

**Avant** : la carte des messages automatiques et les chiffres prenaient tout le premier écran et arrivaient après la liste (tout
descendait) ; une ligne par favori, donc la même personne revenait ; pas d'état, pas d'offre, pas de recherche.

**Maintenant** (`src/messages/FilFavoris.jsx`, règle pure `src/messages/favorisFil.js`, l'ordinateur ne change pas) :
1. une ligne d'état : allumés, l'heure du prochain message, envoyés aujourd'hui ; la toucher ouvre le détail ;
2. les offres à trancher, la plus récente d'abord : Refuser, Contre-offre, Accepter (toujours confirmé, porte `peutAgir`) ;
3. recherche, compte (Vinted et eBay), cinq cases : Tous = À écrire + Écrits + Réponses + De côté ;
4. une personne par rangée (n° de membre, jamais le pseudo), le dernier favori d'abord, l'état en un mot, par identité prouvée.

**Rangement d'une personne** : elle a répondu, fait une offre ou acheté → Réponses ; exclue, à vérifier, en file → De côté ; il reste
un article à lui écrire → À écrire ; un message est parti → Écrits. Un exclu ou un acheteur n'est jamais « à écrire ».

**eBay** : eBay donne le NOMBRE d'observateurs de chaque annonce, jamais les personnes ; une annonce sans nombre n'est pas comptée 0
(« au moins »). Aucun message n'est donc proposé.

## Chaque geste, avant → après
| avant | après |
|---|---|
| pastilles des comptes | bouton du compte, à côté de la recherche (+ eBay) |
| cocher une ligne | « Choisir », puis toucher les personnes |
| Tout choisir / Tout retirer | dans « Choisir », même endroit |
| Envoyer à N, Programmer, annuler le programme | inchangés (barre du bas dès une personne choisie) |
| carte « Favoris automatiques », Reprendre, pourquoi écartés | la ligne d'état ; Reprendre est dessus, le reste derrière |
| À écrire, Par jour, Les plus aimés | derrière la ligne d'état |
| Pause, Arrêter, Relancer, Mes messages, exclus, mode automatique | inchangés, « ⋯ » (mode automatique aussi derrière la ligne) |
| Filtres et autres sites | inchangé, sous la liste |
| « À vérifier » / « Tout va bien » en haut | au pied de l'écran tant qu'elle ne compte rien ; une vraie alerte reste en haut |
| — | nouveau : offres, recherche, fiche d'une personne, glisser (Exclure, Écrire), eBay |

Un choix coche UN favori par personne (le plus récent à écrire) : un message par personne. Avant, « Tout choisir » pouvait en prendre
plusieurs pour la même. Moteur, rythme, offre et plafonds : inchangés.

**Ouverture** : la dernière lecture est gardée sur l'appareil (`src/favorisPilote/copieFavoris.js`, par compte VRM et Vinted, effacée
à la déconnexion) ; elle ne promet rien (ni envoi, ni prochain) et l'écran dit son heure si la lecture échoue.

**Preuves** : `scripts/audit-favoris-fil.cjs --mutation`, `scripts/bancs/favoris-iphone.cjs` (390).

**Rouges d'avant ce lot, retrouvés à l'identique sur `main` (52734254b6)** : `favoris-centre` C3 et C5 (il attend encore le plancher retiré
le 29 déc.), `messages-favoris-21dec` M3 à l'ordinateur (barre refaite le 26 déc.), `favoris-depuis-vrm` P2, `onglets-refaits` I. À aligner à part.
