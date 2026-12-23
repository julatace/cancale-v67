# 23 déc. 2026 — l'offre à 9,99 € (Essentiel), le parcours d'une nouvelle cliente

Branche `claude/offre-999-parcours-23dec` (partie de `claude/train-app-6-23dec`).
Banc : `scripts/bancs/offre-999-parcours.cjs` (100 contrôles ; `--prouve` : 12/12 mutations attrapées).

## Ce que le banc joue
- **R (le vrai `api/compte.js`, Stripe simulé, base à la forme PostgREST)** : inscription, essai sans carte de 3 jours,
  2e essai refusé, CGV v5 datées, prix dit = prix payé (remise de bienvenue posée), comptes 1 à 5 puis le 6e refusé
  PAR LE SERVEUR (403 `comptes`, « rien n’est parti… rien n’est supprimé », Tout VRM 19,99 €), une vérification ne
  prend aucune place, le bordereau du 6e passe ; 11 gestes promis × 30 sans quota ; Leboncoin « Bientôt » ; Kops, IA en
  ligne (route directe, aucun crédit pris, aucun appel au fournisseur), CRM eBay refusés ; 19,99 € puis retour à 9,99 €
  avec 7 comptes (les 5 places d'avant tiennent, 6e et 7e refusés, rien supprimé) ; carte refusée (l'accès tient) ;
  résiliation, fin, Gratuit (quota, 2e compte refusé).
- **A (dist/, 390 et 1512, clair et sombre)** : vitrine Essentiel et récapitulatif avant « S’abonner », abonnée 5/5,
  comptes sans place nommés, « Passer à Tout VRM », IA « aucune, ni celle de Chrome », « Passer à Essentiel ? », impayé,
  aperçu flouté après la fin et « Reprendre » sur SON offre. Les deux portes d'écran sont prouvées à la main (rebâtir).
- **T** : la carte, le tableau, les textes des 5 langues et l'article 9,99 € des CGV disent la même chose que la règle.

## Défauts trouvés et corrigés
1. Refus serveur aux anciens prix (« Extension (10 €) », « Tout VRM (20 €) », eBay « 25 € ») ⇒ prix lus de
   `plan-regle.js` (`api/_lib/offres-serveur.js` PHRASES, `api/ebay.js`).
2. Le groupe IA promettait « L’IA de Chrome reste gratuite » à une offre sans IA ⇒ `iaEnLigne.sansIa`.
3. « Passer à Essentiel ? » disait « ni compta » (elle est comprise) et taisait les comptes au-delà de 5.
4. Les comptes sans place n'étaient nommés nulle part ⇒ groupe « Comptes sans place » (`comptesSansPlace`).
5. La carte Tout VRM vantait ce que 9,99 € a déjà (compta, « Vinted ou eBay ») ⇒ comptes illimités, IA, Kops et CRM.
6. « Publier tout seul » : « 20 € » ⇒ 19,99 €.
7. Après la fin d'un abonnement à 9,99 €, « Reprendre l’abonnement » proposait Tout VRM à 19,99 € ⇒ le serveur rend
   `planAncien`, l'aperçu rouvre SON offre (impayé : son offre en cours).

## Suite du 23 déc. (coordinateur, puis décision de Julien)
8. **L'IA hors offre, visible et éteinte** : `src/abonnement/IaHorsOffre.jsx` (`iaHorsOffre` = plan LU et porte unique
   `iaOuverte` fermée ; « pas su » ne dit rien ; `iaHorsOffreIci` = et à l'ordinateur, pour l'IA du navigateur seule).
   Un bouton `indisponible` + « Avec Tout VRM, 19,99 € » (offre lue dans `OFFRE_MINIMALE.ia`), une fois par écran, aucune
   carte : Nouvel article (`FicheGuidee`), Série, fiche depuis la photo, assistant de rangement, réponses aux acheteurs
   (Automatismes), atelier, Messages (puce « Proposer »). La phrase « L'IA marche sur Chrome pour ordinateur » n'est
   plus dite pour une raison d'offre ; « Avec Chrome, l'IA de VRM écrit tes annonces » n'est plus proposé hors offre.
9. **Places à 9,99 € (Julien, 23 déc. : « Ceux qui les avaient »)** : les comptes qui avaient une place la gardent au
   retour à 9,99 € ; les autres restent reliés, en lecture (bordereaux seuls) ; une place libérée est gelée 7 jours ;
   rien n'est supprimé. Écrit dans les CGV (`<p id="places">`, **version 7**, `CGV_VERSION = '2026-12-23.7'`) et
   dans « Passer à Essentiel ? » (5 langues). ⚠️ La version 6 est celle de `claude/pause-prix-gele-23dec` (prix gelé,
   pause) : fusionner la 6 d'abord ; au conflit sur `CGV_VERSION` et sur l'en-tête des CGV, garder **7** et les deux
   commentaires. CLAUDE.md §3 « Offres » n'a pas sa ligne (fichier à 59 801 octets) : elle est ici.
10. `vente-achat-kops` juge la RÈGLE : l'offre qui ouvre Kops est la première de `LIMITES_OFFRES` avec `kops: true`,
    son nom lu dans `fr-accueil.js` (prouvé : `pro.kops=false` ⇒ rouge).

## Ce qui reste (non corrigé ici)
- L'extension garde ses propres phrases de refus aux anciens prix (repli seulement : la phrase du serveur passe
  d'abord) — à refaire au prochain train d'extension (version à monter).
- L'extension traite `solo` comme « sans IA » alors que le serveur l'ouvre (plan ancien).
- Les « seconds avis » de l'IA de Chrome dans des écrans qui marchent par règles (anti-arnaque, meilleure photo,
  relance d'annonce) restent silencieux hors offre : l'écran fonctionne, aucune fonction ne disparaît.

