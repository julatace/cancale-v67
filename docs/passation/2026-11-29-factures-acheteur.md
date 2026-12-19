# 29 nov. 2026 — « Envoyer la facture à l'acheteur » (lot `factures-acheteur`)

> ⚠️ **18 déc. (décision de Julien)** : les ventes « en attente de preuve » ne partent PLUS seules (l'attente de 30 jours est retirée) : elles attendent son toucher dans « À envoyer ». Voir `docs/passation/2026-12-18-factures-seulement-nouvelle.md`.

Branche `claude/factures-acheteur` (depuis `origin/main` 27304adb), poussée à chaque commit. Rien dans
`vinted-sync-extension/`. Aucune fonction `api/` de plus (toujours 12), aucune migration, aucune dépendance.

Julien (29 nov.) : « je veux que tu améliores les envois de facture automatique sur les comptes professionnels et que
tout soit beaucoup mieux fait sur cette partie ; je veux qu'à côté de la vente on puisse appuyer sur « Envoyer la facture
à l'acheteur » ».

## 1. Mesuré sur la vraie base (lecture seule, projections, nombres seulement)

| quoi | mesure |
|---|---|
| fiches « Ma facture » | 1 (nom, SIRET, forme, régime `franchise`, e-mail, `envoiPar: vrm`, `envoiAuto: true` depuis le 16 nov.) |
| e-mails de vente Pro (`email_sale_*`, `pro:true`) | 31 |
| pièces `email_invoice_*` | 31 : **3 émises et envoyées** (FA-2026-0006 à la main le 16 nov., 0007 et 0008 **seules** les 20 et 21 nov.), 28 brouillons d'avant |
| compteur `vrm_invoice_counter` | forme `{ n, journal }` (la bonne) |
| journal de l'envoi automatique | 10 essais : 2 envoyées, **8 « pas prouvée » — « la vente n'est pas (encore) lue dans tes ventes Vinted »** |
| pourquoi ces 8 | **aucune liste de ventes Vinted (`harvest_*_orders_sold`) n'est relue depuis le 23 nov. 07:13, sur AUCUN des 17 comptes** (le compte Pro : 21 nov.), alors que profil, annonces, transactions, messages le sont aujourd'hui. Les 8 ventes Pro du 22 au 29 nov. n'ont ni ligne `orders_sold` ni `txn` : la preuve de l'acheteur (même n° côté Vinted, heure, montant) est impossible ⇒ VRM a eu raison de ne rien envoyer. **À régler côté extension** (autre agent) ; dès que la liste est relue, l'envoi automatique les reprend dans sa fenêtre de 48 h, les plus anciennes restent dans « À envoyer » (son clic). |
| profils `business` lus | 0 en `payload.business` sur les 18 profils (le compte Pro est reconnu par ses e-mails « membre Vinted Pro ») |

## 2. Ce qui était faux ou fragile — corrigé

1. **Le bouton avait disparu.** Depuis l'écran natif de Ventes (19-20 nov.), « Envoyer la facture » n'était plus rendu
   nulle part (le composant de ligne de l'ancien écran n'est plus monté, l'icône « envoyée » non plus). Rétabli : colonne
   « Facture » du tableau (ordinateur), sous la rangée de « Terminées » (téléphone), et dans la fiche de chaque vente
   Vinted (bloc `facture` de `src/natif/ecrans/Fiche.jsx`).
2. **Faux trous au 1er janvier.** Le compteur ne repart jamais à 1 (FA-2026-0040 puis FA-2027-0041) mais le registre
   jugeait les trous PAR PRÉFIXE : le 1er janvier il aurait dit « 40 numéros pris sans pièce ». Jugé maintenant sur la
   suite entière du type (`trousNumerotation`, src/facturePro/registre.js) ; un vrai trou reste dit.
3. **Pas d'avoir pour Leboncoin / eBay / Vestiaire.** Une vente annulée ou retournée après la facture n'avait aucun
   geste. `avoir` (api/_lib/facture-autres.js → `avoirPiece` de api/_lib/facture-pro.js) : la MÊME série d'avoirs que
   Vinted, jamais deux fois, la facture gardée et marquée « annulée par » ; vente annulée facturée ⇒ « Émettre l'avoir »
   proposé (ambre) sur la cellule et dans la feuille.
4. **Régime de TVA absent.** Déjà refusé au serveur ; maintenant dit AVANT : la cellule montre « Choisir mon régime de
   TVA » (ouvre « Ma facture » sur ce champ) au lieu du bouton (`bloqueFacture`, src/facturePro/envoiAcheteur.js).
5. **L'échec était muet.** Le registre écrivait « pas envoyée » pour un envoi refusé : « Échec : la raison » (ambre) +
   « Renvoyer », partout (cellule, registre, feuille).

## 3. Ce qui est fait

- **La règle** `src/facturePro/envoiAcheteur.js` (pure) : chemins d'envoi (e-mail seulement à l'adresse PROUVÉE —
  Vinted Pro ; conversation ; PDF), état affiché (`etatEnvoiFacture` : jamais « envoyée » sans la réponse du serveur
  d'envoi ; « lien ouvert le … » sur l'ouverture notée), couverture du mois, filtres, message prêt.
- **Le lien signé** `api/_lib/facture-lien.js`, servi par `/f/<jeton>` (vercel.json → `/api/compte?mode=facture-lien`) :
  jeton HMAC (clé `FACTURE_LIEN_SECRET`, sinon la clé de service), expirant (90 j), révocable (« Couper le lien »), indexé
  par son empreinte chez le propriétaire neutre et RE-COMPARÉ à la pièce ; sert le PDF de LA pièce émise seulement
  (`noindex`, `no-store`, CSP fermée), lecture PROJETÉE ; chaque ouverture notée dans `vrm_facture_liens` (n, première,
  dernière — jamais d'IP). Actions de session : `lien`, `lien-couper`, `liens-vues` (route `facture-pro`).
- **Dans la conversation** (`src/facturePro/EnvoiConversation.jsx`) : « Copier et ouvrir la conversation » crée le lien,
  copie le message prêt (n° + lien, prénom prouvé) et ouvre la conversation dans le panneau de l'extension
  (`ouvrirPanneau({ page: 'messages', ids: [conversation] })`, la porte `agirMaintenant` comprise). Il colle et envoie.
- **La cellule** `src/FactureAcheteur.jsx` → `FactureCellule` (Vinted, src/FacturePro.jsx) / `FactureAutreCellule`
  (src/FactureAutres.jsx) : compte Pro seulement ; le toucher ouvre LA feuille (rien ne part sans son toucher dedans) ; la
  rangée derrière ne s'ouvre pas. Ventes ne pose la colonne que chez un vendeur avec compte Pro ou SIRET (`etatFacturePro`).
- **Argent → Factures, registre** : couverture « Vinted · novembre 2026 : N sur M ventes Pro facturées · K envoyées · J sur
  les autres sites », segmenté Toutes · Envoyées · À envoyer · Échec · Avoirs (avec leur nombre), l'état de chaque pièce,
  « Renvoyer » / « Envoyer à l'acheteur » sur les pièces Vinted pas parties. Zip et trous inchangés.
- Textes : `src/i18n/langues/{fr,en,es,it,de}/facturesAcheteur.js`. Quoi de neuf : `factures-acheteur` (pour : pro).

## 4. Contrat attendu de l'extension (pas fait ici — `vinted-sync-extension/` est à un autre agent)

Aujourd'hui l'app copie le message et ouvre `?vrm=panneau&page=messages&ids=<conversation>` ; il colle. Pour que ce
soit UN toucher et que « envoyée » soit PROUVÉ :
1. lire `action=facture&piece=<email_invoice_…>` sur le lien du panneau ; demander le texte à
   `/api/compte?mode=facture-pro` `{action:'lien', confirme:true, id}` (session de l'extension) puis pré-remplir la
   réponse de la conversation avec `texteConversation` (même texte que l'app) ;
2. après l'envoi accepté par Vinted / Leboncoin, appeler `{action:'conversation-envoyee', id, conversation, message:<id du
   message rendu par la plateforme>}` — **route à ajouter côté serveur** (écrire `envoi: {etat:'envoyee', via:'conversation',
   at, message}` + le journal), seulement avec l'id du message (la preuve) ;
3. ⚠️ à vérifier par l'extension : Vinted filtre parfois les liens dans les messages ; si le lien est retiré, le dire
   (« lien refusé par Vinted ») et proposer le PDF.
eBay : aucun message par l'API aujourd'hui (Trading API `AddMemberMessageAAQToPartner` non branchée) ⇒ « Créer le lien »
+ copier ; e-mail eBay seulement si une adresse de l'acheteur était PROUVÉE (aucune ne l'est : la commande ne la donne pas).

## 5. Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-factures-acheteur.cjs` (règle, numérotation, lien par la VRAIE route, avoir autres, régime absent) | **34 verts** |
| … `--prouve` : 10 mutations (trous par préfixe, régime deviné, régime accepté au serveur, « envoyée » sans preuve, e-mail non prouvé, lien coupé servi, lien expiré servi, brouillon servi, avoir en doublon, ouverture pas notée) | **10/10 rouges** |
| … sur `origin/main` (git archive) | **rouge** : module absent ; avec la seule règle neuve posée dessus, 12 rouges (B1-B3 faux trous au changement d'année / de préfixe, C1-C2 aucun lien, D1-D6 aucun avoir Leboncoin) |
| `audit-facture-pro` 102 · `audit-factures-pro-2` · `audit-factures-autres` · `audit-fonctions-api` (12) · `audit-xss-facture` · `audit-config-facture` · `audit-facture-siret` · `audit-facture-mobile` · `audit-facture-en-tva` · `audit-traduction` | verts |
| `audit-facturx` | « non vérifié » localement (Maven/Saxon : `ci-installer-facturx.sh` en CI) — fichiers Factur-X non touchés |
| `scripts/bancs/factures-acheteur.cjs` (390 tactile, 1512 ; clair, sombre ; base inventée de design-passe) | **70 verts** ; captures regardées (colonne « Facture », rangée de « Terminées », feuille, « Dans la conversation », registre filtré) — corrigés au vu des captures : bouton sans fond, « Statut » écrasé, segmenté à 5 choix illisible à 390, « Renvoyer » pleine largeur |
| `npm run build` | vert |

## 6. Décisions attendues de Julien (rien d'inventé)

1. **Durée du lien** de la facture : 90 jours par défaut (`LIEN_JOURS`) — plus court ? sans fin ?
2. **Le texte du message** dans la conversation (« Bonjour Camille, voici la facture FA-… de votre achat : <lien> ») — le
   garder, ou le rendre réglable dans « Ma facture » ?
3. **Envoi automatique par la conversation** : aujourd'hui l'envoi automatique (allumé chez lui depuis le 16 nov.) ne
   part que par e-mail, à l'acheteur prouvé. Faut-il que l'extension poste aussi le lien seule (geste de plateforme
   automatique ⇒ sa décision, §3) ?
4. **Leboncoin / Vestiaire** : la facture exige le nom et l'adresse de l'acheteur, que ces sites ne donnent pas (il les
   recopie). Garder ainsi, ou émettre au nom « Client Leboncoin » (une facture à un particulier sans son nom — à vérifier
   avec un comptable) ?
5. **eBay** : brancher l'envoi de message eBay (Trading API) pour le lien ?
6. **La liste des ventes Vinted n'est plus relue depuis le 23 nov.** (tous comptes) : à faire regarder par le chantier
   extension — c'est la vraie cause des 8 factures Pro non parties.

---

# Suite — lot `factures-acheteur-2` (29 nov., Julien : « Fait tout »)

Branche `claude/factures-acheteur-2` (depuis `origin/main` a09576e0), poussée à chaque commit. **Rien dans
`vinted-sync-extension/`** (le côté extension est à un autre agent : contrat ci-dessous). Toujours 12 fonctions `api/`,
aucune migration, aucune dépendance, aucune clé payante.

## S1. Décisions appliquées, point par point

1. **Lien de facture : 90 jours** — gardé tel quel (`LIEN_JOURS = 90`, api/_lib/facture-lien.js). Rien changé.
2. **Texte du message réglable** — « Ma facture » → « Le message dans la conversation » (`src/facturePro/ReglagesConversation.jsx`,
   règle pure `src/facturePro/messageConversation.js`) :
   - variables CONNUES seulement : `{prenom}` (prénom prouvé, vide ⇒ retiré avec son espace), `{numero}`, `{document}`
     (« la facture » / « l’avoir » dans la langue du texte), `{lien}` (**obligatoire**), `{montant}` (total de l'instantané),
     `{boutique}` (nom de la fiche) ;
   - une variable inconnue, une accolade seule, un texte sans `{lien}` ou > 1 000 caractères : **refusé à l'enregistrement**
     (dit sous le champ, l'ancien texte reste) ; un texte refusé qui serait en base (écrit ailleurs) n'est **jamais** envoyé
     ni remplacé en silence par le défaut : `messagePiece` rend `{ refus }`, rien ne part ;
   - texte proposé en **5 langues** (fr, en, es, it, de ; `messageConvLangue`, son choix ; sans choix : la langue de la
     facture, anglais si la facture l'est, sinon français) ; aperçu sur un exemple inventé ;
   - le MÊME texte sert : l'app (`texteConversation` → `messagePiece`), la commande de l'envoi automatique (serveur), le
     message eBay (serveur), et le futur panneau (il recevra le texte déjà rempli dans la commande).
   - champs de la fiche `vrm_pro_facture` : `messageConv`, `messageConvLangue`.
3. **Envoi automatique aussi dans la conversation** — réglage « Poster aussi le lien dans la conversation » sous le texte,
   **éteint par défaut** (`convAuto` + `convAutoDepuis`, posés ensemble sur SON geste confirmé ; exige l'envoi automatique
   des factures allumé). Quand une facture part SEULE (e-mail accepté, `api/_lib/factures-auto.js`), le serveur crée le lien
   puis **dépose UNE commande** pour l'extension (`deposerConvAuto`, api/_lib/facture-conversation.js) — jamais une requête
   vers Vinted. Le journal note `conv: deposee · deja · sans-conversation · texte-refuse · pas-de-lien · pas-su`.
   - **La capacité `factureconv` N'EST PAS dans `EXT_CAPACITES`** (aucune version publiée ne le sait). L'app ne la teste
     pas par `extSait` seul (une clé inconnue y vaut `EXT_ATTENDUE` ⇒ « ok » à tort) mais par `etatCapaciteConv` : clé
     absente ⇒ case éteinte + « Ton extension ne sait pas encore le faire ». L'agent extension ajoute
     `factureconv: '<sa version>'` dans `EXT_CAPACITES` (+ la fonction pour `audit-coherence`) : la case s'allume seule.
   - **La route de preuve** `{action:'conversation-envoyee', id, conversation, message}` (action de
     `/api/compte?mode=facture-pro`, api/_lib/facture-conversation.js) : n'écrit « posté » que sur l'identifiant du message
     rendu par la plateforme, une seule fois (même preuve rejouée ⇒ `deja`, autre preuve ⇒ 409), lecture ratée ⇒ 503 et
     RIEN d'écrit, lien de la pièce vivant exigé, conversation = celle de la commande déposée (empreinte FNV-1a vérifiée),
     sinon (Vinted, posté depuis le panneau) celle que `orders_sold` donne à CE n° de transaction ; jamais par titre.
     Écrit sur la pièce `conv: {at, conversation, message, site, via, auto?}`, `envoi` (si pas déjà envoyée par e-mail :
     `{etat:'envoyee', via:'conversation'}`), une ligne au journal `envois`, et la commande `etat:'fait'`.
   - L'app dit « Lien posté dans la conversation le … » (ou « …posté seul… ») **seulement** sur `conv` (`convPostee`).
4. **Leboncoin / Vestiaire sans nom ni adresse** — AUCUNE règle fiscale décidée. La recopie reste, en plus simple : UN
   champ « Nom et adresse de l’acheteur » (1re ligne = nom, la suite = adresse, comme le bordereau). Mémorisé par acheteur
   (`vrm_facture_acheteurs`, `{ v:1, a: { 'site:identifiant': {nom, adresse, at} } }`, 300 au plus), **seulement par
   l'identifiant de la plateforme** (`idAcheteurPlateforme`, src/facturePro/sources.js). ⚠️ Mesuré le 29 nov. (vraie base,
   clés seulement) : `lbc_ventes` (16 ventes) et `vc_ventes` (3) ne portent **aucun** identifiant d'acheteur ⇒ rien n'est
   mémorisé pour eux aujourd'hui, et l'écran le dit (« Leboncoin ne dit pas qui est l’acheteur : rien n’est mémorisé ») ;
   eBay : `buyer.username`. Jamais « Client Leboncoin » : sans nom ET adresse, pas de facture.
   **Question pour son comptable** (rien d'inventé ici) : une facture à un particulier (B2C) sur Leboncoin / Vestiaire
   doit-elle porter le nom et l'adresse de l'acheteur, ou peut-elle s'en passer ? (mentions obligatoires des factures :
   art. 242 nonies A de l'annexe II du CGI ; la facture n'est obligatoire envers un particulier que dans certains cas). Tant
   qu'il n'a pas répondu, VRM garde la règle stricte (nom + adresse).
5. **eBay : le lien par message eBay** — bouton « Envoyer par message eBay » dans la feuille d'une facture eBay émise, SON
   toucher, confirmé. Route : action `facturemessage` de `/api/ebay` (api/_lib/facture-ebay-message.js, journalisée par
   `executerAvecJournal` comme les autres gestes commerciaux). Appel **Trading `AddMemberMessageAAQToPartner`** (API
   officielle : message entre les deux parties d'une commande, jusqu'à 90 jours après, corps texte ≤ 2 000 caractères, sans
   HTML, 75 appels/min/vendeur). C'est le même appel que le CRM eBay (C2, déjà en service) avec le MÊME jeton OAuth : **aucun
   droit (scope) de plus**. Destinataire = `buyer.username` de LA commande (`orderId`) rangée sur CE compte, annonce =
   son `legacyItemId`. Une fois par pièce (`ebayMsg` « en cours » posé AVANT l'appel, comparer-et-échanger), plafond 50/jour
   (`vrm_facture_ebay_jour`), réponse perdue ⇒ « incertain », jamais renvoyé seul ; preuve gardée = la réponse de l'API
   (`Ack`, `Timestamp`, `CorrelationID` ; cet appel ne rend pas d'id de message). Aucune étiquette, rien de payant (§2.8).
   ⚠️ Doc vérifiée par recherche (developer.ebay.com n'est pas joignable depuis cette session) ; **non mesuré** sur ses
   comptes : eBay peut filtrer un lien dans un message — à regarder au premier envoi réel.
6. **Ventes Vinted plus relues depuis le 23 nov.** — l'extension n'est PAS touchée. Mesuré (lecture seule, projections) :
   17 lignes `harvest_*_orders_sold`, la plus récente **2026-11-23 07:13** ; journal auto : 8 « pas prouvée », 2 envoyées.
   **Il y avait un verrou** : la fenêtre de 48 h (`eligibleAuto`) et la lecture des seuls e-mails des 48 dernières heures
   faisaient que les ventes du 22 au 27 nov. ne seraient **jamais** parties seules. Corrigé : une vente notée « pas
   prouvée » pendant sa fenêtre reste en attente **30 jours** (`AUTO_ATTENTE_MAX_MS`, `ventesEnAttente`), relue à chaque
   passage, et part seule dès que la liste revient ; re-noter une attente ne mange plus les 5 envois du passage ; `premier`
   garde le début de l'attente. Prouvé par le VRAI `factureAutoVendeur` (audit H3 : rouge sur l'ancien code).
   L'écran Factures (registre) et « Envoi automatique » disent : « En attente : tes ventes Vinted ne sont plus relues depuis
   le 23/11/2026 — N factures attendent la preuve de leur acheteur, elles partiront seules. Ouvre « Mes ventes » sur Vinted,
   sur chaque compte. » (la route `etat` rend `ventesVinted: {comptes, derniere}`, scalaire).

## S2. Contrat extension (à l'agent `vinted-sync-extension/`)

**Ligne déposée** (table `app_data`, `owner` = le vendeur, créée seulement si absente — une par pièce) :
- `id` = `cmd_fconv_<pièce sans « email_invoice_ »>`, ex. `cmd_fconv_tx24068954156` (regex `RE_ID_CMD_CONV`).
- `data` = `{ v:1, genre:'facture-conversation', site:'vinted', compte:'<uid Vinted>', tx:'<n° transaction>',
  conversation:'<conversation_id>', piece:'email_invoice_tx…', numero:'FA-…', message:'<texte FINAL déjà rempli, avec le
  lien https://vrm.center/f/…>', pour:'<owner>', demandeLe:ISO, expire:ISO (+48 h), lienExp:ISO, auto:true,
  etat:'attente', empreinte:'<16 hex>' }`.
- `empreinte` = FNV-1a 64 bits (hex, 16) de `[v, genre, site, compte, tx, conversation, piece, numero, message, pour,
  demandeLe].join('|')` — `empreinteConv` / `commandeConvIntacte` dans src/facturePro/messageConversation.js (à recopier
  dans background.js en bloc partagé, comme `<a-distance-regle>`).

**Ce que l'extension fait** :
1. lire les lignes `cmd_fconv_*` du vendeur de SA session avec `etat='attente'` (projeter : `id, data->>etat, …`), non
   expirées, `pour` = owner de la session, empreinte intacte ; sinon ne rien faire ;
2. seulement si le compte Vinted de l'onglet = `compte` (`garde`), sans pause 403/429, sans captcha, dans le plafond
   d'actions (une action), une à la fois ; passer `etat:'pris'` (dans `chrome.storage.local` AVANT d'agir, jamais rejoué) ;
3. ouvrir la conversation `conversation` (identité ; jamais chercher par titre) et poster `message` tel quel (aucune
   variable à remplir côté extension) ;
4. sur l'envoi accepté par Vinted : `POST /api/compte?mode=facture-pro` (session de l'extension)
   `{ action:'conversation-envoyee', id:'<piece>', conversation:'<conversation>', message:'<id du message rendu par Vinted>' }`
   — 200 `{ok, conv}` ou `{ok, deja:true}` ⇒ fini (le serveur passe la commande à `fait`) ; 409 ⇒ écrire `etat:'refuse'`
   + `raison` sur la commande ; 503 ⇒ réessayer plus tard (rien n'a été noté) ;
5. lien retiré par Vinted / message refusé ⇒ `etat:'refuse'`, `raison` (ex. « lien refusé par Vinted »), jamais d'appel à
   la route ; réponse perdue ⇒ `etat:'incertain'`, jamais rejoué seul.
6. quand c'est prêt : ajouter `factureconv: '<version>'` dans `EXT_CAPACITES` (src/App.jsx) + la fonction pour
   `audit-coherence` ; la case de « Ma facture » s'allume seule.
Le panneau manuel (« Copier et ouvrir la conversation ») peut aussi appeler la même route après SON envoi : sans
commande, le serveur exige que la conversation soit celle que `orders_sold` donne à ce n° de transaction.

## S3. Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-factures-acheteur.cjs` (A–E du lot 1 + F texte, G route de preuve, H attente / commande auto, I message eBay, J acheteur recopié) | **73 verts** |
| … `--prouve` | **22/22 mutations rouges** (12 nouvelles : attente verrouillée, attentes jamais relues, variable inconnue acceptée, refus remplacé par le défaut, capacité inventée, « posté » sans preuve, posté deux fois, lecture KO qui écrit, conversation pas vérifiée, message eBay à l'acheteur d'une autre commande, message eBay renvoyé, acheteur mémorisé par titre) |
| … sur `origin/main` (git archive) | **rouge** : 9 rouges dont H3 (le vrai passage auto ne reprend pas la vente en attente) |
| `scripts/bancs/facture-conversation-route.cjs` (le VRAI `api/compte.js` exécuté : sans session, sans preuve, lecture KO ×2 ⇒ base identique, écriture KO, deux preuves en même temps ⇒ une gagne, double appel ⇒ une fois, autre vendeur) | **9 verts** ; sur `origin/main` : **rouge** (« action inconnue ») |
| `scripts/bancs/factures-acheteur.cjs` (+ N « En attente », M texte : refus, aperçu, 5 langues, case éteinte ; 390/1512, clair/sombre) | 1512 : 44 verts ; 390 : 50 verts ; captures regardées |
| `audit-facture-pro` 102 · `audit-factures-pro-2` 48 · `audit-factures-autres` 53 · `audit-fonctions-api` (12) · `audit-xss-facture` · `audit-config-facture` · `audit-facture-siret` · `audit-facture-mobile` · `audit-facture-en-tva` · `audit-traduction` · `audit-quoi-de-neuf` · `audit-coherence` · `audit-ebay-crm` · `audit-ebay-automatismes` · `audit-cloisonnement` · `audit-budget-lectures` · `audit-actions-gardees` | verts |
| `npm run build` | vert |

## S4. Ce qui reste

- Côté extension : le contrat S2 (autre agent), puis `factureconv` dans `EXT_CAPACITES`.
- La liste des ventes Vinted (`orders_sold`) n'est toujours pas relue (extension) : les 8 factures attendent, et partiront
  seules (30 jours au plus) dès qu'elle revient.
- Julien : poser la question S1.4 à son comptable ; regarder le premier message eBay réel (lien gardé par eBay ?).
