# 17 déc. 2026 — Audit de l'extension : les six constats S2 corrigés (ext. 5.690.0)

Source : `docs/audits/2026-12-17-extension.md` (branche `claude/audit-extension-17dec`, 13 constats dont 6 S2).
Branche : `claude/extension-audit-17dec`. Contrôle permanent : `scripts/audit-extension-canaux-file.cjs`
(25 contrôles qui EXÉCUTENT le vrai code : `inject.js`, `content.js`, `lbc-inject.js`, `lbc-relay.js`, `vc-inject.js`,
`vc.js` dans des vm aux vrais ports `MessageChannel`, et `background.js` par `_fond-vm.cjs`). Sur le code d'avant
(`git archive origin/main`, `--src-dir`) : 19 rouges sur les contrôles de comportement ; `--mutations` : 14 sur 14 vues.

## Ce qui change

1. **Canal privé Vinted (constat 1)** — `inject.js` copie au chargement (document_start, avant la page) `Reflect.apply`,
   `MessagePort.prototype.postMessage` et le getter `MessageEvent.prototype.data`, et n'envoie/ne lit plus que par ces
   copies (`envoyerCanal`, `lireEvenement`). Une page qui remplace la méthode ou le getter après coup ne reçoit plus le
   port (`this` ou `e.target`). Boucle des écoutes par index (un itérateur remplacé ne les voit pas).
   `content.js` valide ce que le canal porte : liste fermée des sortes qu'inject.js sait envoyer (`SORTES_PAGE`) ;
   une sorte inconnue n'est pas relayée. B2 vérifie que chaque sorte lue dans `inject.js` passe (sinon elle mourrait).
2. **Leboncoin (constat 2)** — les DONNÉES (ventes, identité du compte, annonces, boîte…) passent par le même port que
   les ordres ; `lbc-relay.js` n'écoute plus `window` pour `CANCALE_LBC` (`traiterDonnee` n'est appelée que par
   `traiterCanal`). La version du capteur et l'accusé des ventes passent aussi par le port. Le rejeu sur `window`
   (`relaisPret`) est retiré : un port garde ses messages jusqu'à ce que le relais l'ouvre. Pas de canal ⇒ rien ne part.
   Mêmes références natives figées que `inject.js`.
3. **Vestiaire (constat 3)** — `vc-inject.js` crée un canal privé au chargement (`CANCALE_VC_CANAL`) ; ordres (texte du
   message, offre, jeton) et résultats (« envoyé », annonces, `moi`) n'y passent plus que par lui. `vc.js` ne croit que
   le premier port reçu (même fenêtre, même origine) ; un ordre sans canal répond `canal`. Les scripts isolés
   `vc-ecrire.js`, `vc-offre-ui.js`, `vc-suppr-ui.js` passent par `__vrmCanalVc` (posé par vc.js, monde isolé, non
   modifiable). « Envoyé » reste ce que la page a relu : le canal empêche seulement qu'un tiers le dise.
4. **Bordereau (constat 4)** — `storeLabel` : « le seul candidat » est RETIRÉ. Un PDF n'est relié à une vente que par
   identité : rendez-vous (`bordereauAttendu`), n° de transaction dans l'adresse (`/transactions/{tx}/…`) d'une vente LUE
   de ce compte, ou n° d'expédition (`/shipments/{id}/…`) porté par UNE transaction rangée (`harvest_{uid}_txn_*`).
   Une lecture ratée (ventes ou transactions) est « pas su » : RIEN n'est écrit, pas même `label_latest`. Sans identité :
   `label_latest` seulement (l'app demande son geste).
5. **Téléchargements (constat 5)** — `capterTelechargement` juge l'HÔTE, ancré (`origineTelechargementBordereau`) : Vinted,
   ou un transporteur connu ouvert depuis une page Vinted. La relecture d'une adresse Vinted passe par
   `requeteVinted('bordereau', …)` (une à la fois, pause 429/403, arrêt anti-robot, prudence) ; celle d'un transporteur
   reste directe. (`audit-messages-achats-plus` 111 : ce n'est pas une requête de plus — retirée du compte tant que la
   fonction n'a qu'UN `fetch`.)
6. **File Vinted (constat 6)** — au bout de `maxMs`, l'appelant reçoit toujours « délai » (pas su), mais la FILE attend la
   fin réelle de la requête (bornée par `FILE_VINTED.maxTardiveMs`, 5 min ; au-delà, `file_vinted_tardive_lachee` noté) ;
   la réponse tardive passe par les mêmes freins (`freinsReponseVinted` : pause, prudence, carnet, captcha, 401).

Plus : constat 13 (S3) — `audit-vc-ventes-lecture` T4 ôte les horodatages avant de chercher « 203 ».

## Bancs

`scripts/_canal-banc.cjs` : `pontPage(tag)` (bancs Playwright : prend le port, recopie sur `window`, fait passer les
ordres/accusés par le port), `canalVcPage()` (idem + `__vrmCanalVc` pour vc-ecrire tenu dans la page),
`MessageChannelBanc` (ports Node non référés ; `onmessage` posé par `on('message')`). Piège mesuré : un port Node DÉMARRÉ
ne livre qu'aux écouteurs présents — l'enregistreur d'un banc s'attache APRÈS la remise au relais.
Bancs adaptés (forme de livraison seulement, rien d'affaibli) : lbc-messages, lbc-catalogue, lbc-details, lbc-offre-recon,
lbc-offres, relais-lbc-kinds, lbc-clair, lbc-mes-annonces, lbc-plus-vue-pause, lbc-restes, lbc-vc-interesses,
vc-favoris-messages, vc-offres, vc-prix, favoris-sites, `_vc-vente-orion` (vc-vente-orion, vc-ventes-lecture, train-1601),
vc-ecrire, vc-moderation, vc-accepter-offre, vc-supprimer, offres-partout, contre-offre-page, vc-messages,
capture-vc-lbc, lbc-vc-lecture, fiabilite-annonces, vc-conversations, vc-recon, vc-publier ; bordereau-pdf (« seul
candidat » ⇒ « pas relié », + cas par l'adresse), orion-mini (transaction rangée portant le n° d'expédition),
confiance-publique G8 (les freins lus dans `freinsReponseVinted`), extension-moyennes 36 (borne de la tardive).

## Restes (S3 non traités ici)

7 (« Reprendre » muet), 8 (achats d'outil tiers par `window`), 9 (commentaire de `garde`), 10 (`noterRefusVinted`),
11 (pont `photo` sans contrôle d'origine), 12 (« Publier aussi » Vestiaire en mémoire) : voir l'audit.
Sur Orion, `lbc-inject.js` est posé par balise `src` (plus tard que la page) : comme pour les ordres depuis la 5.362, un
script de page arrivé avant pourrait proposer le premier port — inchangé.

## Geste de Julien

Installer l'extension 5.690.0 (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
