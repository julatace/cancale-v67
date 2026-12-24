# 24 déc. 2026 — Deux offres à chaque prix : une Vinted, une eBay

Julien, par écrit : « il faut bien que tu fasses gaffe parce qu'il y a 2 offres à 10 € et 2 offres à 19,99 €. Donc, à chaque
fois, une pour Vinted et une pour eBay. »

## Le modèle (inchangé côté Stripe)
- UN prix Stripe par niveau et par rythme (`vrm_extension_*` 9,99 / 99,99, `vrm_toutes_*` 19,99 / 199,99, `vrm_illimite_*`
  24,99 / 249,99). Aucun nouveau prix.
- Le SITE (Vinted ou eBay) est écrit par VRM sur l'abonnement (`vrm_plateforme_solo`), recopié par le webhook dans
  `abonnements.comptes_vendeurs.plateforme`, relu par `planServeur` → `regleVentes` → `plateformeDansOffre`.

## Ce qui a changé
- Règle (`api/_lib/plan-regle.js`) : `OFFRES_PAR_SITE` (les 4 offres payantes par site), `versionsDuPlan`, `versionOuverte`,
  `siteAuPaiement` (site fermé ou inconnu ⇒ refusé ; aucun choix et deux versions ouvertes ⇒ refusé, jamais deviné ; une
  seule version ouverte ⇒ elle).
- Serveur : `mode=checkout`, l'essai sans carte et `mode=changer-plan` (depuis 24,99 €, ou un abonnement sans site) passent par
  `siteAuPaiement`. Avant : sans site, Vinted en silence, même avec eBay ouvert ; `changer-plan` ignorait le site demandé.
  Essentiel ⇄ Tout VRM GARDE le site ; demander un autre site au passage ⇒ 409 (changer de site : route `compte-vendeur`,
  `confirme`, 30 jours).
- Écrans : `src/abonnement/VersionsSite.jsx` — les deux versions de 9,99 et 19,99 sur /tarifs (OffresV3), « Choisis ton
  offre » (ChoixForfait, choix radio), Paramètres sans abonnement (OffresSoloPro) ; `SiteAbonne` pour l'abonné (son site,
  « Passer sur … », confirmation). Avant : Paramètres ne proposait aucun choix et n'envoyait jamais le site ;
  `changerPlateforme` existait sans être rendu, et n'envoyait pas `confirme` (le serveur l'aurait refusé).
- Comparatif : « Vinted ou eBay (bientôt), au choix » (forme `@ebayOuvert` : « Vinted ou eBay, au choix ») au lieu de « Vinted ».
- Extension 5.800.0 (pas de zip) : le panneau vend la version VINTED (règle du 23 déc. « l'extension ne va pas dans eBay »,
  audit-ext-paiement G), dite sur la carte (« Version Vinted ») et envoyée au paiement et à l'essai.

## Preuves
- `node scripts/audit-offres-par-site.cjs` : règle + vrai `api/compte.js` exécuté, dans l'arbre du dépôt (eBay « Bientôt ») ET
  une copie où eBay est ouvert ; `--prouve` : 9 mutations ⇒ rouge. Sur le code d'avant (d4755cac0) : rouge.
- `scripts/bancs/tarifs-versions.cjs` : /tarifs à 390 et 1512 px (vrai build).

## Contrat pour le panneau de l'extension : le geste `site` (changer de site à 9,99 € / 19,99 €)
- Message : `chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'offresCompte', quoi: 'site', plateforme: 'vinted' | 'ebay', confirme: true })`
  (`confirme: true` = SON toucher confirmé ; sans lui : `{ ok: false, code: 'confirme' }`, rien n'est envoyé).
- Le fond appelle `POST /api/compte?mode=compte-vendeur { plateforme, confirme: true }` et rend :
  - `{ ok: true, plateformeSolo: { id, le, prochainChangement } }` — rangé tout de suite sur l'abonnement Stripe (effet immédiat,
    relu par le webhook puis par `planServeur`) ; le cache d'offre du panneau est oublié ;
  - `{ ok: false, code, message, prochainChangement }` : `trop-tot` (HTTP 429 : une fois tous les 30 jours,
    `JOURS_CHANGEMENT_VENDEUR`, la date dite), `extension` (409 : site « Bientôt » ou hors des versions), `confirmation`, `plan`
    (abonnement sans offre à un site), `pas-connecte`, `serveur`.
- Le premier choix (aucun site rangé) ne pose pas de date ; chaque CHANGEMENT la pose. Changer la règle des 30 jours : une ligne
  (`JOURS_CHANGEMENT_VENDEUR`, api/_lib/plan-regle.js).
- Rappel (23 déc., audit-ext-paiement G) : aucun texte du panneau ne nomme eBay ; brancher ce geste demandera la décision de
  Julien sur cette règle.
- Vérifié : le paiement 9,99 € range bien le site (`vrm_plateforme_solo`, audit B·1/2) et `compte-vendeur` accepte le
  changement à 9,99 € (audit B·8a/8b) — sur cette branche.
