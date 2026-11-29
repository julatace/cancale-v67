# 29 nov. 2026 — Accepter une offre depuis les messages (extension 5.463.0, `accepteroffre`)

## La demande (Julien, mot pour mot)

> « je veux dans les messages pouvoir accepter les offres des acheteurs et pas seulement envoyer un message »
>
> « c'est à l'extension d'aller appuyer sur accepter, elle doit tout faire »

## Ce qui existait déjà (mesuré dans le code avant de toucher)

- L'app (Messages, carte d'offre du fil, `src/agir/CarteOffre.jsx` + `GestesOffreVinted` de `src/agir/Agir.jsx`) avait
  déjà « Refuser · Accepter N € · Proposer N € » par la porte `peutAgir` → file `cmd_dist_*` → `distanceExecuter` →
  `executerPourAppCoeur` → `gesteAppParInterface` → `repondreOffreInterface` (fil relu, CETTE offre) → `interfaceVinted`
  (`vrm-formulaire.js:repondreOffre`, clic dans l'onglet de travail).
- Le panneau de l'extension (Messagerie, `offresHtml` de `vrm-badge.js`) avait « Accepter / Contre-offre / Refuser » par
  `offreCarte` (même chemin ensuite).

## Les trous trouvés, et corrigés

1. **Preuve à l'écran trop faible** : une acceptation était « vue » dès que le bouton « Accepter » disparaissait (une page
   rechargée suffisait). Désormais (`vrm-formulaire.js`) : le bouton est parti ET la conversation MONTRE une mention
   « Offre acceptée » de plus qu'avant le clic (5 langues, `RE_OFFRE_ACCEPTEE`). Sinon `vu: false` ⇒ jamais « fait ».
2. **Le panneau croyait Vinted sur parole** : `offreCarte` jugeait « confirmé » un 200 même quand la page n'avait rien
   montré. Désormais `pasVu` ⇒ « peut-être faite », la conversation bloquée 30 min (rien n'est renvoyé), dit.
3. **Aucune garde du prix sur SON acceptation** (seul le moteur automatique la passait) : `gardeAcceptationMain`
   (background.js) — sur le prix RELU dans le fil, mode « main » de `src/gardePrix.js` : sous son plancher (prix mini,
   sinon achat + 10 %), chute > son seuil, faute de frappe ⇒ rien ne part sans SA confirmation du chiffre exact
   (`confirmeC`, centimes). L'app la calcule avant (même règle) et la feuille le dit ; le panneau la reçoit
   (`code: 'garde-confirmer'`, `garde.prixC/plancherC`) et propose « Oui, accepter à X € ».
4. **L'acceptation depuis l'app était bloquée en silence** : la commande `accepter` ne portait pas l'article ⇒ la garde
   anti double-vente rendait « VRM ne sait pas quelle annonce c'est » (rouge A1 sur le code d'avant). L'article
   (`item`, identité de la transaction) voyage maintenant (règle `src/aDistance.js`, recopiée par `--recopie`).
5. **Offre changée entre son toucher et le geste** : le prix vu voyage (`prixVu`) ; différent de celui du fil relu ⇒
   rien ne part (`offre-changee`).

## Ce que voit Julien

- **App, Messages, carte d'offre** : « Offre de 70 € ~~85 €~~ », puces « −18 % », marge, « 10 € sous ton mini » ;
  « Refuser » · « Accepter 70 € ». La feuille : « **Accepter vend la paire à 70 €.** » ; sous le plancher « C'est sous
  ton plancher (80 €). » ; la note basse de l'acheteur si elle l'est ; « VRM ouvre la conversation sur Vinted, touche
  « Accepter » et vérifie qu'elle est acceptée. » ; bouton « Oui, accepter à 70 € » (ou « Oui, accepter »). Puis la
  ligne de suivi (« Envoi en cours sur Vinted… » → « Envoyé : Vinted l'a confirmé » / « Pas sûr… » / « Pas envoyé : … »).
- **Extension plus ancienne que 5.463.0** : « Accepter » est visible mais éteint, avec la raison (mettre à jour) — la
  capacité `accepteroffre` (EXT_CAPACITES, geste `accepter` dans `GESTES_AGIR`) ; Refuser et Proposer restent.
- **Panneau de l'extension** (Messagerie) : sous l'offre, « −N % sous 85 € · ton mini 80 € » ; la confirmation dit
  « Accepter vend la paire à 70 €. » ; pendant le geste « VRM ouvre la conversation sur Vinted et accepte… » ; à la fin
  « Offre acceptée : vue acceptée dans la conversation. »
- **Offre déjà acceptée / refusée / expirée** : aucun bouton (app : `offreDuFil` ; panneau : `offresEnAttente`).

## Gardes gardées (rien de retiré)

Compte de l'onglet (revérifié juste avant le clic), conversation par son identifiant (jamais par titre), fil relu (CETTE
offre, ce n° d'offre, cette transaction), garde anti double-vente (`avisAcceptationExt`), note de l'acheteur (panneau ;
app : avertissement dans la feuille), plafond 50/h, captcha ⇒ arrêt, une requête à la fois, un geste par conversation
(`_offresCarteEnVol`, mémo `vrmOffresCarte`), clé de file unique par offre (`vinted:{compte}:accepter:{tx}:{oid}`).

## Leboncoin

Pas fait : l'extension capte les offres Leboncoin (`lbcoffres`, notifiées) mais aucun geste d'acceptation n'est appris
par l'interface — accepter depuis VRM est **Vinted seulement pour l'instant**. Vestiaire a déjà son propre chemin
(`repondreOffreVestiaire`).

## Preuves

- `node scripts/audit-accepter-offre-messages.cjs` — 20 contrôles sur le VRAI background.js + fausse page : A1 (app et
  panneau : /inbox/{conv} ouvert, clic, vu ⇒ « fait »), A2 (pas vu ⇒ jamais « fait », pas renvoyé), A3 (autre compte ⇒
  rien, attend), A4 (sous le plancher ⇒ rien sans confirmation du chiffre ; avec ⇒ une fois ; autre chiffre ⇒ non), A5
  (statuts 20/30/40 ⇒ ni bouton ni envoi), A6 (double toucher ⇒ une action ; même clé de file), A7 (offre changée),
  A8 (vendue ailleurs). **Code d'avant** (`git archive origin/claude/ext-connexion-panneau`) : 9 rouges.
  `--prouve` : 3 mutations ⇒ 3 rouges.
- `scripts/bancs/interface-vinted.cjs` (le VRAI vrm-formulaire.js) : I9c (accepté sans « Offre acceptée » ⇒ pas vu),
  I9d (avec ⇒ vu) ; mutation `accepte-bouton-seul` ajoutée à `--prouve`.
- `scripts/bancs/messages-accepter-offre.cjs` — la vraie app à 390 et 1512, clair et sombre (captures `BANC_CAPTURE=`).
- Audits relancés verts : `audit-*offre*`, `audit-actions-app` (M2 renforcé), `audit-agir-si-connecte`,
  `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-identite`,
  `audit-a-distance`, `audit-garde-prix`, `audit-tout-interface`, test `actions-offres-vinted`.

## Limites

- La mention « Offre acceptée » est le texte que Vinted montre dans le fil (5 langues) ; si Vinted change son libellé,
  l'acceptation sera dite « Pas sûr : regarde la conversation » (jamais « fait » à tort) — à relever alors sur la vraie page.
- Depuis l'app, une garde anti double-vente « pas su » (autres sites pas relus) refuse l'acceptation et le dit ; le
  second toucher « J'ai vérifié » n'existe qu'au panneau.
- L'app calcule la garde du prix avec le seuil par défaut (40 %) ; si SON seuil diffère, l'extension tranche et dit
  « confirme ce prix » dans le suivi (rien n'est parti).
