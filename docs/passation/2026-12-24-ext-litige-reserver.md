# 24 déc. 2026 — Extension 5.805.0 : litiges dans le panneau, réserver pour un acheteur, copier les réglages

Branche `claude/ext-litige-reserver-24dec` (partie de `claude/ventes-403-24dec`, ext. 5.803.0 + train ext 19). Pas de PR,
rien sur `main` (consigne du coordinateur). 5.804.0 est prise par `claude/requetes-vintex-24dec`.

## Les décisions de Julien (24 déc.)
- « Litiges et réservation » (idées 4 et 5 de l'inventaire de l'extension).
- Litiges par site, adaptés au cas : pour une VENTE, réclamation, délai, preuves, PDF ; pour un ACHAT, pas de dossier de preuves
  (il conteste : état du retour, bordereau de retour, délai, suivi, montant).
- « Copier les réglages » (idée 12) : « Copier ces réglages vers… », cocher les comptes, aperçu compte par compte, SA confirmation.

## Mesuré sur sa base avant de coder (lecture seule, formes seulement, aucune valeur recopiée)
| quoi | forme |
|---|---|
| litiges captés | 1 ligne `harvest_{uid}_litige_{id}` (`payload.complaint`), 2 listes `harvest_{uid}_complaints` sans liste |
| champs d'une réclamation | `id, type ('delivery'), is_snad, escalated, seller_id, buyer_id (nombres), transaction_id, user_msg_thread_id, photos[] (url…), complaint_order_items[0].{item{id,title,thumbnail_150x210}, reason_text}, estimated_release{total_estimated_refund…}, auto_cancellation_date (null), eligible_for_return_label, resolutions[], escalation{tip,button…}` |
| délai pour répondre | **aucun champ** « réponds avant » ; `auto_cancellation_date` = date d'annulation automatique (dite telle quelle) |
| le sens | `seller_id` = `harvest_{uid}_profile.payload.user.id` ⇒ vente ; `buyer_id` = lui ⇒ achat (l'uid de la ligne n'est PAS l'id Vinted) |
| réserver | conversations vendeur : `transaction.is_reserved` (booléen), `available_actions` contient `reserve` (252/320) |
| la requête de la page | une requête de SA main rangée : `PUT /api/v2/transactions/{tx}/reservation` corps `{"reserved":false}` (annuler). Le sens `true` n'a **jamais été vu** |

## Ce qui est fait
### 1. Le dossier de litige dans le panneau (`litigepanneau`, `litigesCarte`)
- Onglet **Ventes** : « Litiges en cours », une carte par litige de vente LU — titre, « Litige · vente · Réclamation/Retour en cours »,
  la raison, **« Délai : — »** (Pourquoi ? « Vinted n'écrit aucun délai… ») ou « Réponds avant le … » si un délai est un jour lu,
  « Annulation auto le … » quand Vinted l'écrit, les preuves (photo de l'annonce telle que publiée — coffre, sinon la vignette de la
  réclamation —, déposé le … (étape lue du suivi), suivi : N étapes, messages : N, bordereau), **« Dossier PDF »**, « Répondre sur Vinted ».
- Onglet **Achats** : « Tu contestes · achat » — SES photos (celles de la réclamation), bordereau de retour (`email_bordretour_{tx}` ou
  Kops/V-Tools/Souk `harvest_*_bordretour_tiers_{tx}`), suivi, « À revenir : X € » (`total_estimated_refund` LU, sinon « — »).
  **Aucun dossier PDF** (comme le côté app de `claude/litiges-sites-24dec` : « fait pour un vendeur »).
- Profil du compte pas lu ⇒ sens « pas su » ⇒ aucun dossier (jamais deviné). Transaction finalisée/remboursée/annulée ⇒ close, comptée.
- Le PDF : la RÈGLE DE L'APP. Le bloc `<dossier-litige-regle>` (nouveau, dans `src/dossierLitige.js` : `echangesDossier`,
  `contenuDossierLitige`, `nomFichierDossier`, `pdfDossierLitige`, sans import ; mêmes exports, l'app inchangée) est recopié TEL QUEL
  dans `vinted-sync-extension/vrm-litige.js` (`node scripts/audit-ext-litige-reserver.cjs --recopie`). `litigeDossierCarte` prépare les
  données (rien de l'acheteur : « l'acheteur » / « toi »), la photo en octets (vinted.net seulement), injecte `pdf-lib.min.js` +
  `vrm-litige.js` dans l'onglet ; le panneau fabrique et TÉLÉCHARGE. Rien n'est envoyé à Vinted ; la réponse reste son geste.
- Vocabulaire aligné sur `claude/litiges-sites-24dec` (« Retours et litiges », vente : réclamation/retour, achat : il conteste ;
  date limite LUE sinon « — »).

### 2. Réserver un article pour un acheteur (`reserverpour`, `reserverCarte`)
- Dans la conversation du panneau (Vinted, vendeur) : **« Réserver pour {pseudo} »** ; réservé ⇒ « Réservé pour {pseudo} · il y a … »
  et **« Annuler la réservation »** ; plus de 48 h ⇒ « Réservé depuis plus de 48 h » (et en tête de Ventes) — jamais une notification.
- Comme Vintex (7 déc.) : la requête de la PAGE vinted.fr (executeScript MAIN, cookies + jeton de la page, aucun `Authorization`),
  liste blanche d'UNE écriture `ECRITURES_RESERVATION` (`PUT …/transactions/{tx}/reservation`, corps à la seule clé `reserved`),
  relue DANS la page ; jeton absent ⇒ rien ne part ; file des gestes (`auPassageFile`), `gardeStricte` (compte de l'onglet, 50/h,
  réserve), `pageVintedPour` au moment d'envoyer, une requête à la fois (`avecVinted`), pause 403/429 (`secuObserver`).
- **La forme n'est jamais devinée** (`reservationApprise`) : chaque sens n'est rejoué que s'il a été VU une fois de sa main
  (`harvest_*_wreq_*reservation*`). Aujourd'hui seul « annuler » est vu ⇒ **« Réserver » attend qu'il réserve une fois à la main sur
  Vinted** (le panneau le dit : « Réserve une fois à la main : VRM apprend. ») ; « Annuler la réservation » est prêt.
- « Réservé » seulement RELU (`GET /api/v2/conversations/{id}` ⇒ `transaction.is_reserved`), rangé ; relu contraire ⇒ dit, jamais « fait ».
- Registre `vrmReservations` (chrome.storage.local, par compte et transaction) : posé au succès (et quand l'issue est incertaine :
  sens sûr), retiré à l'annulation relue, et quand une lecture de Vinted faite APRÈS dit « pas réservée ».

### 3. Les moteurs sautent un article réservé (`gardesauto`)
- Le bloc `<gardes-auto-regle>` de `src/gardesAutomatismes.js` (branche `claude/propositions-201-24dec`, fichier repris tel quel) est
  recopié dans background.js. Branché pour le cas **« réservée »** (201) : `reserveeDans(registre, uid, it)` = `gaReservee(it)` ou le
  registre. Baisse par règle, cycle, masquer ailleurs : registre lu une fois, **illisible ⇒ le passage s'arrête** ; offres auto,
  contre-offres, favoris (`annonceIndisponibleLue`) ⇒ « reservee » / « reservation-pas-su » (arrêt) ; republication
  (`recreerVinted`, `apprendreRecetteVinted`) ⇒ refusée avant toute écriture. Les autres gardes du bloc (202-212) restent à brancher
  (spécification dans `2026-12-24-propositions-201.md`).

### 4. Copier les réglages vers d'autres comptes (`copiereglages`, `copieReglagesCarte`)
- Paramètres → « Copier ces réglages vers… » : les autres comptes reliés à cocher, « Voir l'aperçu » (compte par compte, avant → après,
  rien écrit), « Copier » (SA confirmation, jeton de l'aperçu, 15 min) ou « Annuler ».
- Les MÊMES règles et le MÊME chemin d'écriture que « Restaurer » : `srPlan`, puis `srEcrirePlan` (extrait de la restauration,
  partagé) — `modifierLigneCas` (lire-fusionner-réécrire, comparer-et-échanger sur `rev`, le plan refait DANS l'écriture) ; une lecture
  ratée n'écrit rien ; allumer passe par la confirmation de l'aperçu (comme la restauration) ; les messages aux favoris ne s'allument
  jamais (`envoisActifs: false`).
- **Jamais copié, et pourquoi** : la cadence (SA confirmation par compte, « Plafond d'actions ») et les rythmes (cycle, pause des
  messages aux favoris) ; le stock par N° (`stockAuto` : des articles de CE compte) ; « compte précieux » (l'état de CE compte) ;
  l'affichage (`sauvegarde`, `dressing`). Les réglages communs (offres auto, prix mini par N°, membres exclus) ne sont pas par compte.

## Version, paquets, textes
- 5.805.0 : `CODE_VERSION`, manifeste, `public/extension-version.json`, `lbc-inject.js`/`lbc-relay.js`, `EXT_ATTENDUE` ; `EXT_CAPACITES` :
  `litigepanneau`, `reserverpour`, `gardesauto`, `copiereglages` (5.805.0) + `audit-coherence` (vert). Paquets régénérés
  (`node scripts/zip-extension.cjs`, un dossier `VRM-extension/`, `vrm-litige.js` dedans).
- Textes du panneau : `vrm-ui.js` (`lp_*`, `rs_*`, `cp_*`, 5 langues) ; « Quoi de neuf » : `ext-litige-panneau`, `ext-reserver-acheteur`,
  `ext-copier-reglages` (5 langues).

## Preuves
- `scripts/audit-ext-litige-reserver.cjs` (vrai background.js + vrai vrm-litige.js avec pdf-lib) : **43 verts** ; `--prouve` **20/20
  mutations rouges** (porte ouverte, jeton, forme devinée, sans relecture, registre ignoré, « pas su » qui passe, dossier d'achat,
  délai estimé, sens deviné, pseudo dans le PDF, cadence/stock/rythme copiés, copie sans « Copier », lecture ratée, bloc gardes,
  baisse/cycle/masquer/republication) ; sur le background.js d'avant (`--src`) : 32 rouges.
- `scripts/bancs/ext-litige-reserver.cjs` (390 tactile / 1512, clair / sombre) — captures dans `scripts/bancs/captures/ext-litige-reserver/`.
- Rejoués verts : audit-coherence, audit-sauvegarde-reglages (la restauration passe par `srEcrirePlan`), audit-modifier-annonce-vintex,
  audit-favoris-requetes-vintex, audit-note-acheteur, audit-extension-zip, audit-extension-coherente, audit-dossier-vitesse-avis,
  audit-lecture-csp, audit-confort-securite, audit-quoi-de-neuf, audit-article-pas-paire.
- Déjà rouge, pas touché par ce lot : audit-paquets-boutiques F (résumé des boutiques ≠ description du manifeste).

## Ce qui reste
- « Réserver » s'allume après UNE réservation faite à la main sur Vinted (forme apprise) — geste de Julien.
- Le délai pour répondre n'est écrit par Vinted ni dans la réclamation ni dans la transaction : « — ». Le délai lu des e-mails
  (src/litiges.js, côté app) n'est pas relu par l'extension (requête lourde sur `email_inconnu_*`).
- La photo du carton fermé (app, `src/photoCarton.js`) n'est pas lue par l'extension : « pas lue » dans le PDF.
- Les gardes 202-212 du bloc `<gardes-auto-regle>` (négociation, délai entre gestes, en édition, vacances, « Ne pas toucher »).
