# 24 déc. 2026 — eBay, le lancement (lot ebay-lancement)

Branche `claude/ebay-lancement-24dec` (depuis `claude/train-app-7-23dec`, plus une vraie fusion de `claude/ext-bravo-bilan-23dec`).
Julien, 23 déc., 23 h 59 : « eBay doit arriver DEMAIN, c’est impératif… fais tout, d’une traite. Ajoute des automatisations,
plein de choses. » Il fait l’essai sur son VRAI compte eBay le 24 au matin. Le coordinateur fusionne le commit
d’OUVERTURE seulement après cet essai.

Règles tenues : aucune écriture dans la base de production, aucun appel réel à eBay (toutes les preuves passent par des
doublures aux formes officielles), jamais d’achat d’étiquette (§2.8), jamais sous le plancher (prix mini, sinon SA règle générale — sans-achat-10, 23 déc. : le prix d’achat ne sert jamais de plancher),
rien qui cible d’anciens acheteurs, aucune promotion au clic (coût sur son eBay, son refus).

---

## 1. La feuille d’essai de demain matin (Julien, sur son vrai compte eBay)

Un geste par ligne. **Rien n’est publié sans ton toucher.** Si une étape ne fait pas ce qui est écrit, arrête-toi et envoie
la capture d’écran avec le numéro de l’étape.

**Étape 1 : relier le compte**
1. eBay pas encore relié, il n’est pas dans la barre du bas : ouvre Réglages → « Connexions » (la page « Comptes et sites »). Dans « Sites de vente », rangée eBay,
   touche « Connecter ».
2. (Même geste ailleurs : dans l’onglet eBay, « Relier mon compte eBay » ouvre aussi la page d’eBay, tout de suite.)
3. eBay s’ouvre : connecte-toi, puis touche « J’accepte ».
4. Tu reviens dans VRM. **Tu dois voir** ton pseudo eBay et le site (eBay.fr, euros).
- *Si ça rate* : envoie le texte affiché sous le bouton (« eBay n’a pas autorisé… », « adresse de retour… »).

**Étape 2 : importer tes annonces**
1. Dans eBay, ouvre « Annonces ».
2. Attends la fin de la lecture (barre ou « Lecture chez eBay… »).
3. **Tu dois voir** le nombre d’annonces lues, avec le mot « complète », et le même total que dans ton Seller Hub
   (Annonces → Actives).
- *Si ça rate* : envoie les deux totaux (VRM et Seller Hub). Un total plus petit sans « complète », c’est une lecture
  partielle. VRM ne doit jamais la présenter comme complète.

**Étape 3 : un brouillon** (libellés copiés de l’écran, build du 24 déc.)
1. Ouvre eBay, touche « Annonces », puis « Brouillons », puis « Vendre sur eBay ».
2. Dans « L’article à vendre », choisis un article (N° ou titre). Ajoute des photos par « Galerie » ou « Prendre des photos ».
3. Touche « Remplir » (« L’IA remplit l’annonce »). **Tu dois voir** la catégorie, l’état, le titre et la description remplis.
4. Écris ton prix, puis touche « Enregistrer en brouillon ». **Tu dois voir** « ✓ Brouillon enregistré : rien n’est parti chez eBay. »
- *Si ça rate* : envoie la capture et la phrase affichée sous le bouton.

**Étape 4 : le récapitulatif « Avant de publier »**
1. Touche « Publier sur eBay ».
2. **Tu dois voir** la feuille « Avant de publier » : « Tout est prêt », ou bien « N choses à régler » avec la liste « À régler ».
3. Une chose à régler : touche sa ligne, VRM t’amène au bon champ. Le bouton dit alors ce qu’il faut faire (« D’abord : … »).
- *Si ça rate* : envoie la capture de la feuille.

**Étape 5 : publier**
1. Dans « Avant de publier », touche « Publier ».
2. **Tu dois voir** l’annonce publiée avec son numéro eBay, et un lien vers eBay.
3. Ouvre le lien : l’annonce est en ligne, avec la livraison de ta politique eBay (l’acheteur paie le port, jamais
   « livraison gratuite »).
- *Si ça rate* : envoie le message d’erreur ; VRM affiche la phrase d’eBay et le geste à faire.

**Étape 6 : la voir dans Gérer**
1. Dans eBay, touche « Tous les outils eBay », puis « Gérer ».
2. **Tu dois voir** ta nouvelle annonce dans « Prix et offres ».

**Étape 7 : modifier, puis Annuler**
1. Touche l’annonce, change le prix, confirme.
2. **Tu dois voir** l’avant et l’après, puis « Annuler » pendant 10 secondes.
3. Touche « Annuler ». **Tu dois voir** l’ancien prix revenir, relu chez eBay.
- *Si ça rate* : envoie la ligne du journal (Gérer → Journal).

**Étape 8 : programmer une annonce**
1. Refais un brouillon (étape 3). Dans « Brouillons », coche-le, puis touche « Programmer la sélection » et choisis une heure dans 30 minutes.
2. **Tu dois voir** le bilan « 1 sur 1 programmée », puis l’annonce dans « Programmées sur eBay » avec son heure. Elle se met en ligne seule à l’heure dite.
- *Si ça rate* : envoie la capture du bilan (une refusée y dit sa raison).

**Étape 9 : la notification**
1. Laisse VRM fermé jusqu’à l’heure programmée.
2. **Tu dois recevoir** une notification « en ligne » sur ton téléphone (si les notifications sont permises).
- *Si ça rate* : dis si les notifications de VRM sont autorisées dans les réglages du téléphone.

**Après l’essai** : si les 9 étapes sont bonnes, dis « ouvre eBay ». La session fusionne alors le commit d’ouverture (§4).

---

## 2. Tableau d’écarts, mis à jour (app vendeur eBay / Seller Hub contre VRM)

| sujet | état | où |
|---|---|---|
| Relier plusieurs comptes, site et devise par compte, jeton qui expire | fait (avant) | `api/_lib/ebay.js`, `ConnexionEbayBelle.jsx` |
| Santé, niveau vendeur, limites, exigences acheteurs | fait (avant) | `ebay-reglages-vente.js` |
| Absence (Time away) | fait sous forme VRM (mode vacances, délai allongé) + lien | la fonction d’eBay (`SetStorePreferences`) est fermée depuis le 30/09/2022 |
| Acheteurs bloqués | **impossible par API** ⇒ lien direct `…/bmgt/BuyerBlock` | Gérer → Messages |
| Demande de révision d’un avis | **impossible par API** ⇒ lien direct | Gérer → Messages |
| Publier (tous les champs), IA, Programmer, Europe | fait (avant) | lots ebay-publier-ia, ebay-complet |
| Brouillons créés sur ebay.fr | **impossible par API** ⇒ lien direct `…/sh/lst/drafts` (**nouveau**) | Gérer → Compte |
| Factures mensuelles d’eBay (PDF), relevés | **impossible par API** ⇒ lien direct `…/sh/fin` (**nouveau**) | Gérer → Compte |
| Étiquettes de la livraison gérée en PDF | **impossible** (aucune API publique) ⇒ « Ouvrir la suivante » + PDF arrivés par e-mail ; jamais d’achat | `EtiquettesEbay.jsx` |
| Point relais sur la vente | **fait** (**nouveau**) : le code du service lu chez eBay (`shippingStep.shippingServiceCode`), « Point relais choisi par l’acheteur · FR_… » sur la ligne du colis ; pas de code lu ⇒ rien n’est dit | `relaisEbay`, `api/_lib/ebay-a-expedier.js` |
| Codes promo | fait (avant, `codeslire`/`codecreer`/`codearreter`) | `api/_lib/ebay-plus.js` |
| Promotion au clic (CPC) | refusé (coût sur son eBay) | — |
| Enchère finie sans offre ⇒ prix fixe | **fait** (**nouveau**, automatisme éteint) | §3 |
| Annulation demandée avant l’envoi ⇒ acceptée | **fait** (**nouveau**, automatisme éteint) | §3 |
| Remise en vente après impayé | **fait** (**nouveau**) par le réglage NATIF d’eBay (Assistant impayés : annulation après 4 à 30 j, remise en vente par eBay), lu et relu | §3 |
| « Fait seul » des automatismes eBay | **fait**, branché sur le registre existant `vrm_auto_dit` (aucun 2e mécanisme) | `gestes-auto-textes.js` |
| Archiver les messages traités | reste (faible valeur, `ReviseMyMessages`) | — |
| Ouverture aux clients | **prête**, commit séparé (§4) | — |

## 3. Les automatismes ajoutés (éteints par défaut, chacun SA confirmation pour l’allumer)

Écran : eBay → Tous les outils eBay → Gérer → Réglages, groupe « Après la vente, seul », plus le groupe « Impayés ».
Une phrase ≤ 8 mots par rangée, le reste sous « Pourquoi ? », 5 langues (`src/i18n/langues/*/ebayLancement.js`).

1. **Accepter les annulations, seulement avant l’envoi**, par `passageGererEbay` (cron horaire). L’annulation est acceptée
   seulement si toutes ces conditions sont vraies, sinon VRM ne fait rien :
   - l’acheteur l’a demandée (`requestorType: BUYER`) ;
   - la demande est en attente ;
   - la commande relue chez eBay est en `NOT_STARTED` et n’a aucun `fulfillmentHrefs` ;
   - VRM ne connaît **aucun bordereau** pour cette commande.

   Si la commande ou les bordereaux n’ont pas pu être lus, rien n’est fait. Au plus 5 par heure.
   Règle : `decisionAnnulationAuto` (`src/ebay/gerer/regles.js`).
2. **Enchère sans offre ⇒ prix fixe**. Une enchère finie depuis moins de 7 jours, sans aucune enchère et jamais remise en
   vente, est recréée **une fois** à prix fixe (durée GTC, même SKU, donc même N°). Le prix est celui de SA réserve (par
   défaut) ou de départ, et jamais sous le plancher :
   - plancher pas su ⇒ rien n’est fait ;
   - pas de plancher connu ⇒ seulement SA réserve.

   Le geste est noté « en cours » AVANT l’envoi, et l’UUID est stable (doublon 488 ⇒ « déjà fait »). Au plus 3 par heure.
   Aucun champ de livraison n’est envoyé, c’est SA politique qui s’applique.
   Règle : `enchereVersPrixFixe`. Route : `gererencherefixe` (création d’annonce, `confirme` exigé). Un plancher venu du
   navigateur est ignoré.
3. **Impayés** : le réglage d’eBay lui-même (Get/SetUserPreferences `UnpaidItemAssistancePreferences`), lu, changé sur
   SON toucher confirmé, puis relu. VRM n’annule rien lui-même. Actions : `impayeslire`, `impayesregler` (écriture
   journalisée).
   ⚠️ NON MESURÉ sur un vrai compte : la forme de la réponse vient de la documentation.
4. **Notification « fait seul »** : chaque geste fait seul part au journal (`ebay_agent_journal`, `auto-<moteur>`). Le
   passage appelle ensuite UNE fois `notifierGestesEbay`, qui réserve les clés dans `vrm_auto_dit` : chaque geste n’est
   dit qu’une fois. Les moteurs `retour`, `annulation`, `enchereFixe` et `relance` sont ajoutés à `MOTEURS_EBAY`, en
   5 langues.

Preuves :
- `node scripts/audit-ebay-lancement.cjs` : 57 verts. Il exécute les vrais modules sur des réponses Post-Order,
  Fulfillment et Trading forgées.
- `--mutations` : 19 sur 19 rouges.
- Rouge sur l’arbre d’avant.
- `audit-ebay-gerer` (53) et `audit-gestes-auto-notif` restent verts.
- Banc `scripts/bancs/ebay-gerer.cjs` : L1 à L5 (éteints par défaut, impayés lus, confirmation, `confirme: true`).

## 4. L’ouverture d’eBay à tous (commit SÉPARÉ, à fusionner après l’essai)

- Les phrases « eBay bientôt » (29 clés × 5 langues : accueil, /tarifs, offres, pages publiques) ont une forme
  `<clé>@ebayOuvert`. Le `t()` de l’app et celui des pages publiques la prennent quand `ebayOuvertATous()`, c’est-à-dire
  quand `PLATEFORMES_POUR_TOUS` contient 'ebay'. Il n’y a aucune autre constante.
- `PHRASE_BIENTOT` est maintenant dérivée de la même liste. Aujourd’hui, la phrase reste la même.
- La porte Stripe et le prix à 24,99 € (`illimiteOuvertAuxClients`) suivaient déjà cette liste.
- Garde : `node scripts/audit-ebay-ouverture-textes.cjs` juge l’arbre puis une copie basculée : 11 verts, 6 mutations
  rouges.
- Le commit d’ouverture fait quatre choses :
  - `PLATEFORMES_POUR_TOUS = ['vinted', 'ebay']` ;
  - `audit-vinted-seul` réécrit : eBay ouvert, Leboncoin et Vestiaire fermés ;
  - les pages publiques régénérées ;
  - la ligne §3 de CLAUDE.md.
- L’extension (`background.js`, bloc `<plateformes-ouvertes-regle>`) appartient au train ext 18 : le bloc exact lui a
  été envoyé, pour son propre commit séparé.

## 5. Les gestes de Julien

- **Clés eBay de production sur Vercel** : vérifiées par les NOMS seulement (aucune valeur lue). `EBAY_APP_ID`,
  `EBAY_CERT_ID`, `EBAY_DEV_ID`, `EBAY_RUNAME`, `EBAY_DELETION_URL` et `EBAY_VERIF_TOKEN` sont présentes en production.
  Il n’y a rien à faire, sauf si eBay les révoque.
- **Application Growth Check (quota d’appels)**, à faire AVANT d’avoir des clients eBay. Le quota par défaut, de l’ordre
  de 5 000 appels Trading par jour pour l’application, tombe vite avec plusieurs vendeurs.
  1. Va sur developer.ebay.com, connecte-toi avec le compte développeur de VRM.
  2. Menu « My Account », puis « Application Keysets ».
  3. Sur le jeu de clés **Production**, ouvre « Application Growth Check » (ou « API Call Limits », puis « Request
     increase »).
  4. Remplis : nom VRM, site https://vrm.center, usage « outil de gestion pour vendeurs particuliers et
     professionnels », appels estimés par jour (compte 300 par vendeur actif).
  5. Coche le respect de la politique de données et de la suppression de compte (`EBAY_DELETION_URL`, déjà en place).
  6. Envoie. eBay répond par e-mail sous quelques jours. Transmets la réponse à une session.
- **Stripe** : appliquer la 063, créer les prix (dont 24,99 €) et les coupons, archiver les anciens
  (`2026-12-20-offres-10-15-20.md`). `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` sont déjà posées (noms vus).
- **`public/legal/editeur.js` et `src/contact.js`** : à remplir. Tant qu’ils sont vides, personne ne peut payer.
- **Après l’essai** : dire « ouvre eBay ».

## 6. Ses demandes de ces trois jours (telles que reçues dans cette session)

- « Un gars qui publie une annonce sur VRM doit pouvoir voir toutes les photos de son annonce, comme sur Vinted »
  (lot photos, ailleurs).
- « Non, on les garde pour donner dans Van Gogh » (autre lot).
- « Et eBay, ça marche ? Une fois que tu as tout fait, il manquera encore des choses ? »
- « eBay arrive demain, impératif ; liste tout ce qui manque ; compare avec l’application eBay ; fais tout ; ajoute
  des automatisations, plein de choses. »
- « Continue à t’améliorer. »
- « Mets tout en ligne ; au pire je te redirai demain ce que je modifie. »
- « Si tu atteins la limite, un énorme dossier de passation avec tout ce qui manque et ce qui n’est pas fini. »
- « Remets dedans toutes les demandes des 3 derniers jours. » (Seules celles transmises à cette session sont listées
  ici ; les autres sont dans les passations datées du 22 et du 23 déc.)
- « Tout doit être absolument parfait, irréprochable, magnifique, incroyable. »

## 7. Pas fini / à vérifier

- Impayés : forme de `GetUserPreferences` à confirmer sur un vrai compte (essai, étape « Gérer → Réglages → Impayés »).
- Point relais : la liste des codes de service est tirée des noms connus (Mondial Relay, Relais Colis, pickup, locker…).
  Un code inconnu dit « non », jamais « relais » à tort. À compléter avec les codes vus sur ses vraies ventes.
- `audit-coherence` n’a pas tourné jusqu’au bout dans cette session (machine chargée).
- Archiver les messages traités : pas fait (faible valeur).
- Cartes eBay dans l’écran Automatisations : l’entrée eBay renvoie toujours vers Paramètres → eBay automatismes. Les
  nouveaux réglages sont dans Gérer → Réglages.

## 8. L’ouverture, faite (24 déc., branche `claude/ebay-ouvert-24dec`, depuis `claude/train-app-7-23dec`)

Julien, par écrit le 24 déc. : « Oui, ouvre eBay ». Autre décision du même jour : l’IA reste à 19,99 €, et l’offre à
9,99 € garde ses 10 annonces IA offertes par mois. Cette branche OUVRE eBay à tous ; elle est prête à fusionner.

- **Le commit d’ouverture** (`origin/claude/ebay-ouverture-24dec`, 3 commits) repris par cherry-pick, sans conflit :
  `PLATEFORMES_POUR_TOUS = ['vinted', 'ebay']` ; `audit-vinted-seul`, `audit-plateformes-bientot`, `audit-offres-serveur`,
  `audit-ebay-route` réécrits ; pages publiques ; note du test réel. Ce que la liste entraîne seule : les textes
  `@ebayOuvert` (app, /tarifs, accueil, pages publiques), la porte du 24,99 € (`illimiteOuvertAuxClients`) et l’offre à
  9,99 € sur Vinted OU eBay (`PLATEFORMES_EXTENSION`).
- **Deux audits qui jugeaient encore « eBay fermé »**, réécrits pour la décision : `audit-offres-finales` M0 (eBay passe
  pour un client ; mutation « eBay refermé » ⇒ rouge) et `audit-plans-solo-pro` (Essentiel = [vinted, ebay]).
- **Pages publiques : deux prix faux corrigés à la source** (`src/accueil-reglages.js`, `src/seo/pagesPubliques.js`) :
  - l’année était « 10 × le mois » (99,90 / 199,90 €) alors que Stripe et les CGV disent **99,99 / 199,99 / 249,99 €**
    (`PRIX_ANNUEL_CENTIMES`, depuis le 22 déc., 19 h 45) — accueil, /tarifs, FAQ, JSON-LD et `llms.txt` ;
  - l’offre à 24,99 € était écrite « 0 € » dans le JSON-LD et dans `llms.txt`.
  Juge : `audit-landing-seo` S3 (année écrite, 24,99 €) et S3b (`llms.txt`), rouges sur l’arbre d’avant.
- **Aide** : article public « Premiers pas sur eBay » (`/aide/ebay`, `scripts/aide-contenu.cjs` → `aide-generer.cjs`) :
  relier (page d’eBay, aucun mot de passe, pas d’extension), importer (« complète », SKU `VRM-N°`), publier (brouillon,
  « Avant de publier », Programmer), étiquettes prépayées d’eBay (l’acheteur paie le port ; VRM n’achète jamais ; jamais
  « livraison gratuite »), offres (seuil d’eBay lui-même ; automatismes éteints ; jamais sous le plancher). Titre traduit en 4
  langues (`ARTICLES_AIDE`). Pas de fiche du « ? » : les fiches sont en français seul et `audit-traduction-restes`
  plafonne `src/aideFiches.js` à 211 textes (une fiche de plus = rouge) ; l’article se trouve par la recherche de l’aide. « L’abonnement » : 9,99 € = 10 annonces IA offertes (plus « sans
  IA »). « Combien coûte VRM ? » : Vinted et eBay ensemble à 24,99 € (plus « bientôt »). Sitemap : `/aide/ebay`.
- **« Programmer la sélection »** était écrit en dur (Ebay.jsx, bouton et titre de la feuille) : `tr('ebl.br.programmerSel')`, 5 langues.
- Quoi de neuf : `ebay-ouvert-tous` (« eBay est ouvert : relie ton compte »), 5 langues.

### La liste du §1 à §7 vérifiée dans le code (24 déc.)

- Présent : `decisionAnnulationAuto`, `enchereVersPrixFixe` (`src/ebay/gerer/regles.js`, `api/_lib/ebay-gerer.js`),
  `gererencherefixe`, `impayeslire`/`impayesregler` (`api/ebay.js`, `GererEbay.jsx`), `passageGererEbay`
  (`api/ship-reminders.js`), `relaisEbay` (`api/_lib/ebay-a-expedier.js`), liens `BuyerBlock`, `sh/lst/drafts`, `sh/fin`,
  `PHRASE_BIENTOT` dérivée, `src/i18n/langues/*/ebayLancement.js`, les libellés de la feuille d’essai (Comptes et sites,
  Sites de vente, Remplir, « Brouillon enregistré : rien n’est parti chez eBay », Avant de publier, Programmées sur eBay,
  « N sur N programmée », Gérer → Prix et offres, « Ce que VRM a fait »).
- **Absent de ce train** : `notifierGestesEbay`, `MOTEURS_EBAY`, `gestes-auto-textes.js` (« fait seul » des automatismes
  eBay). `api/ship-reminders.js` ne l’appelle que s’il existe (`typeof … === 'function'`) : rien ne casse, mais la
  notification « fait seul » ne part pas tant que le train ext 18 (`claude/train-ext-18-24dec`, qui l’a) n’est pas fusionné.
- Le bloc `<plateformes-ouvertes-regle>` n’est pas dans `background.js` (ni ici ni sur le train ext 18) : l’extension ne
  ferme pas eBay (eBay passe par l’API, pas par l’extension) ; rien à faire pour l’ouverture.
- Impayés (forme de `GetUserPreferences`) et codes de point relais : toujours NON MESURÉS sur un vrai compte (§7).
