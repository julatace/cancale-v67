# 22 déc. 2026 — Le « Cloud » d'annonces et « Remettre en vente »

Branche `claude/cloud-annonces-22dec` (pas fusionnée). Demande de Julien (conversation B, « cloud et remise en vente ») :
chaque annonce gardée dans VRM, et une annonce revenue (retour, vente annulée) ou supprimée remise en vente en un toucher.

## Ce qui existait déjà
Le « cloud » EST le coffre de l'extension : `coffre_{uid}_{item}` dans `app_data` (titre, description, marque, taille, état,
catalogue, prix, photos, `recreeDe`, `versBrouillon`), écrit par `archiverAnnonce` avant toute republication. Rien de neuf à stocker,
aucune migration. Le moteur `recreerVinted` sait déjà refaire une annonce VENDUE sans rien supprimer (`dupliquer: true`, Stock auto 5.410.4).

## Ce qui est livré
- **App** — `src/cloud/cloud.js` (règles pures) et `src/cloud/FeuilleCloud.jsx` (feuille « Cloud » d'Annonces : `?tab=cloud`,
  menu Plus → Gérer → Cloud). Lecture PROJETÉE du coffre (jamais `select=data`), description et photos lues à la demande pour CETTE annonce.
  État par IDENTITÉ seulement (§5) : en ligne (lecture complète d'Annonces), republiée (`recreeDe`), revenue (transaction annulée avant
  l'envoi, `txnAnnuleeAvantEnvoi`, ou retour revenu de `retoursSuivis`), vendue (`identiteAnnonce` + statut non annulé), plus en ligne ;
  annonces pas lues en entier ⇒ « pas su », aucun geste. Revenue / vendue ⇒ « Remettre en vente » (SA confirmation ; vendue : avertissement
  une fois). Plus en ligne (peut-être supprimée : Vinted répond 404, le moteur ne peut rien) ⇒ « À la main » = « Republier à la main ».
- **Porte** — `GESTES_AGIR.vinted.remettreEnVente` (cap `remiseenvente`, `capExigee` : tant que `EXT_CAPACITES` ne porte pas la capacité,
  aucune version servie n'est prise en repli ⇒ bouton éteint « Arrive avec la prochaine extension »).
- **Commande** — `republier` mode `remise` dans `<a-distance-regle>` (app = extension), refusé avec un plan de photos ou des réglages.
- **[ext]** (commit séparé c925c4c1bf, version NON montée) — `commandeRepubMode` : `remise` ⇒ `recreerVinted` + `dupliquer` + `remise` ;
  `recreerVinted` : `remise` sans `dupliquer` refusé ; `gardeRemiseEnVente(uid, id)` : lecture complète < 24 h qui la montre en ligne ⇒ refus,
  pas su ⇒ refus, sinon passe. Aucune requête nouvelle (le chemin de la page vinted.fr, comme Vintex). Supprimer reste SON toucher.

## Ce que le train de l'extension doit faire
Donner un numéro (manifeste, `CODE_VERSION`, `EXT_ATTENDUE`, zip), puis ajouter `remiseenvente: '<ce numéro>'` à `EXT_CAPACITES`
(src/App.jsx) et `remiseenvente: 'gardeRemiseEnVente'` aux `FONCTIONS` de `scripts/audit-coherence.cjs`. Le bouton s'allume alors seul.

## Preuves
`scripts/audit-cloud-annonces.cjs` (17 contrôles ; exécute cloud.js, `<a-distance-regle>`, le vrai background.js par `_fond-vm.cjs`, la porte) ;
`--prouve` : 10 mutations rouges ; rouge sur origin/main (7 rouges). Banc `scripts/bancs/cloud-annonces.cjs` (390/1512, clair/sombre, captures regardées).

## Reste
- Une annonce SUPPRIMÉE ne se refait qu'« à la main » (Vinted rend 404 sur l'ancienne, le moteur ne peut pas la relire).
- Remise sur un AUTRE compte : pas promise (le moteur agit au nom du compte de l'onglet).
- Leboncoin, eBay, Vestiaire : le Cloud ne lit que le coffre Vinted.
