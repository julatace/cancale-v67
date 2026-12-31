# 30 déc. 2026 — V-Tools retiré, Kops capté en entier à l'ouverture d'une page

Julien : « on enlève tout ce qui parle de vtools, on laisse Kops. Et Kops, je veux que ça capte toutes les annonces, tous
les achats, tout sur tout de Kops, mais sans avoir besoin de naviguer dans Kops, juste en ouvrant la page. »

Branche `claude/v18-kops-30dec` (sur `claude/v18-ext-5819b-29dec`). Version de l'extension **pas** montée (le
coordinateur emballe).

## 1. V-Tools retiré

- Base mesurée avant (lecture seule) : **aucune** ligne `*_tiers_t2` en production. Rien n'est supprimé : une ligne t2
  qui existerait n'est simplement plus lue (`src/kopsCapte.js` `ligneTiersLue`) ni acceptée par le serveur
  (`api/_lib/tiers-comptes.js`, `RE_LIGNE` = t1|t3|t4).
- Extension : plus de motif `v-tools.com` (manifeste facultatif, scripts enregistrés), plus d'outil t2
  (`TIERS_OUTILS`, battement, relecture de fond `vrm-tiers-relecture-vt` réduite à effacer son ancienne alarme), noms
  du robot, du bilan, du panneau, de `vrm-capte.js`, `vrm-bilan.js`, `popup.js`, `tiers.js`.
- App : bots (`src/bots.js`), connexions, filtres, pastilles, robot, compta, comptes par mails, à distance, Achats ;
  `vtoolscapte` retiré d'`EXT_CAPACITES` (et d'`audit-coherence`). i18n (5 langues), « Quoi de neuf »
  (`vtools-mails-recus` retiré ; l'id `vtools-souk` gardé car déjà vu, titre « Souk lu comme Kops »).
- Serveur : `plan-regle.js`, `plateformes-ouvertes.js`, `fin-lot-textes.js`, aperçus de notification.
- CGV et page « Extension » (et leurs traductions, re-signées), fiches du Web Store (droits facultatifs).
- `data-offres-vtools` renommé `data-offres-vitrine` (audit renommé `audit-ext-offres-vitrine`).
- Audits : `audit-vtools-capte` supprimé ; `audit-vtools-souk` devient `audit-souk-offre` ; les autres repassés sur
  Souk. `audit-sans-concurrents` interdit désormais V-Tools dans **tout** texte visible (rouge sur le code d'avant).
- Gardé exprès : `api/_lib/affiliation.js` (mot réservé « VTOOLS » : un code d'affiliation ne peut pas le prendre) ;
  les migrations SQL déjà écrites ; les classes CSS `.vt6` (nom interne) ; la liste des concurrents interdits du banc
  `parcours-inconnu`.

## 2. Kops : tout, en ouvrant n'importe quelle page

`vinted-sync-extension/tiers-forme.js` (`kopstout2`) :

- Dès la première lecture que la page fait à l'API de Kops (n'importe quelle page, pas seulement « Achats »), VRM
  demande, avec la session de la page, ses **trois listes mesurées** : `/api/buying/orders/scroll` (déjà, + chaque
  onglet non vide), **`/api/buying/accounts`** et **`/api/buying/inbox/scroll`** (nouveau), chacune jusqu'à sa
  dernière page (curseur mesuré). GET seulement, une à la fois, 1,5 à 4 s au hasard, dans le budget de 60 premières
  pages ; un 400/404 se tait, un 401/403/429/5xx arrête tout (`refus-…`). Une liste que la page a déjà lue n'est pas
  redemandée.
- **Le détail d'une commande** : aucune adresse de détail n'a jamais été vue chez lui. Rien n'est écrit : quand LA PAGE
  demande une adresse de `/api/buying/…` dont un morceau est le n° de transaction ou l'identifiant (uuid de Kops) d'une
  commande déjà lue, ce morceau devient `VRMID` : le modèle est gardé par le fond (`vrmTiersAdresses`, champ `d`,
  60 jours, cet appareil, jamais un jeton). Ensuite, sur toute page, chaque commande lue **sans n° de suivi ou sans
  point**, ni livrée ni annulée, est redemandée une fois par ce modèle ; la réponse complète la commande champ par champ
  par SON n° (`tiersFusion`), jamais par le titre.
- Rien d'autre n'est lu : Kops est un outil d'ACHAT (mesuré : aucune route de vente ni d'annonces à lui) ; son flux
  d'annonces à acheter (`/api/feed`), ses filtres, ses tentatives restent hors liste blanche.

## 3. Preuve

`scripts/audit-kops-tout-ouvrir.cjs` (vrai fond, vraie page, vrai relais, faux Kops en mémoire, valeurs inventées,
noms des champs mesurés) : A page `/home` ⇒ 3 pages de commandes, 2 pages de conversations, 3 comptes (dont un vu
seulement dans `accounts`), complète, jumelles au même titre = deux achats ; B modèle de détail appris, gardé, rejoué à
la page suivante (base vide) pour 1, 3, 4 seulement ; C 429 ⇒ plus rien, `refus-429`, rien d'effacé ; D lecture
partielle ⇒ rien d'écrasé, jamais « complète » ; E GET seulement. Rouge sur `ed44975869` (8 constats) ; 8/8 mutations
rouges. `audit-kops-capte` R et `audit-kops-onglets-prix` D mis à jour (les deux listes en plus).

## 4. Limites

- L'adresse de détail n'est connue qu'après une visite où la page de Kops l'a demandée elle-même (ouvrir UNE
  commande dans Kops suffit, une fois par appareil). Sans elle, la capture reste celle des listes (qui portent déjà le
  suivi et le point quand Kops les a).
- `/api/buying/inbox/scroll?limit=50` : `limit` supposé (mesuré sur `orders/scroll`) ; refusé ⇒ se tait.
- Budget de 60 premières pages par page chargée (inchangé) : avec beaucoup de commandes à compléter, le reste attend le
  rafraîchissement suivant (8 à 14 min, +20).
