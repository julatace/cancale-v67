# 1er janvier 2027 — les bancs du panneau triés (`claude/v21-ext`, parti de `claude/v21-b`)

Pour la 5.825.0. Ni version ni zip touchés : `audit-extension-zip` est donc rouge (2), c'est attendu jusqu'au nouveau zip.
Aucun garde-fou Vinted n'a changé. Rien n'a été joué sur un vrai compte ni sur un vrai téléphone.

## Vrais défauts corrigés
| défaut | où | preuve (rouge avant) |
|---|---|---|
| « Tout enregistrer » et le coffre du dressing échouaient au Gratuit dès 41 annonces (le serveur prend 40 lignes par envoi, l'extension abandonnait tout) | `background.js` `<lots-geste-regle>` | `audit-lignes-geste` G12, `audit-ext-cloud` C7 |
| Un volet (« Annonces qui stagnent »…) se refermait juste après le toucher | `vrm-badge.js` `<volet-touche-regle>` | `panneau-train-19` S |
| La feuille des offres était refaite à chaque rendu : remontée en haut, code tapé perdu | `vrm-badge.js` `<feuille-gardee-regle>` | `panneau-train-19` O7 |
| Le filigrane se relisait en boucle (environ 50 fois par seconde) | `vrm-filigrane.js` | `panneau-train-19` O8 |
| Un abonné Pro voyait un panneau ouvert mais vide sur Leboncoin | `vrm-badge.js` `siteHorsOffre` | `ext-offres-panneau` (pro) |
| Le numéro brut « #111 » s'affichait dans Achats | `vrm-badge.js` `retirerAc9` | `ext-onglet-achats` |

« Tout enregistrer » : paquets de 40, un à la fois, 80 lignes par heure au plus (sur les 120 du Gratuit). Le reste est gardé pour
le coffre d'une republication. La page dit combien il en reste ; la visite suivante reprend. À savoir : les Gratuits de plus de 40 annonces
écrivent désormais leur coffre, ce qu'ils ne faisaient jamais.

## Bancs alignés sur les écrans d'aujourd'hui
- `ext-offres-panneau` : sites fermés à tous, « Avec Pro », onglet « À relier » fermé. « Ton prix » et le filtre choisi n'étaient plus jugés du tout
  (rien trouvé, donc vert) : ils le sont, et un contrôle vide est rouge. eBay ajouté. Options `OFFRES=` et `MUTATIONS=`.
- `ext-onglet-achats` : onglets, compte de l'onglet seul, droit Kops dans Paramètres.
- `panneau-train-19` : 36 px à la souris, 44 au doigt ; case du N° vide ; « Avec Pro ».
- `ext-verite-panneau` V7 : cherchait un ancien bouton « Réessayer » ; il juge le vrai, avant l'essai automatique des 10 s.
- `ext-accueil-app` : ne plantait que sans l'app construite (`dist/`). Il le dit et sort en échec (code 2).

## « Pas vérifié » de `2027-01-01-offres-extension.md`
- Prouvé : Cloud photos et « Tout enregistrer » au Gratuit (après correction) ; filtres des favoris et « Dressing amélioré » au Gratuit ; IA des
  annonces à Starter eBay, 10 par mois.
- Reste : rien sur un vrai compte Vinted ni un vrai abonnement ; le quota pris avant l'attente ; une offre retenue à minuit compte sur deux jours.
- À trancher par Julien : la relance seule d'une offre (Pro dans le code, Starter dans le tableau public) ; le stock auto (Starter dans le code, Pro
  dans le tableau public) ; « Toujours actif » écrit à tous pour « masquée quand vendue ailleurs », alors que le Gratuit ne l'a pas.
