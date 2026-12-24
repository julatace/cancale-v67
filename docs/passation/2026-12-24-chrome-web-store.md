# 24 déc. 2026 — Chrome Web Store : le dossier du soir, relu contre le code

> Session du 24 déc. (branche `claude/chrome-web-store-24dec`). **Rien n'a été changé dans l'extension** : ce fichier
> relit le paquet servi aujourd'hui (**5.790.0**), liste les risques de refus et ce qu'on pourrait y changer, puis
> donne les textes à coller et la marche à suivre.
> Le dossier détaillé existe déjà et reste la référence pour les champs longs : `docs/web-store/LISEZMOI.md`
> (pas à pas complet, réponses types en anglais), `docs/web-store/fiche-fr.md` … `fiche-de.md` (textes par langue),
> `docs/web-store/images/` (visuels). Ce fichier dit **ce qui a été vérifié ce soir, ce qui cloche, et l'ordre des gestes**.

## 0. Ce qui a été vérifié ce soir

| contrôle | résultat |
|---|---|
| `node scripts/audit-web-store.cjs` | ✅ vert : le paquet `public/VRM-extension-webstore.zip` = le code servi (5.790.0), `manifest.json` à la racine, Chromium le charge, le service worker démarre, la fenêtre de l'icône s'ouvre sans erreur, chaque autorisation est utilisée et justifiée dans les 5 fiches, mutations rougissantes (eval, `new Function`, `import()`, script distant, `key`, `update_url`, CSP) |
| `eval`, `new Function`, `import()`, `importScripts` dans le paquet | aucun (y compris `pdf-lib.min.js`) |
| scripts posés dans les pages | 4 seulement, tous des **fichiers du paquet** (`chrome.runtime.getURL(...)`) : `inject.js`, `lbc-inject.js`, `vc-inject.js`, `vrm-badge.js` |
| `fetch` vers une adresse écrite dans `background.js` | seulement `vrm.center` (le reste passe par les onglets des sites) |
| CSP | `script-src 'self'; object-src 'self'` — stricte, rien à changer |
| `chrome.debugger`, `<all_urls>`, `activeTab`, `key`, `update_url` | absents |
| sites facultatifs (eBay, Kops, V-tools, Souk) | demandés **pendant** un geste de l'utilisateur (`chrome.permissions.request`), rendus quand il éteint |
| images | 1280×800 ×5 par langue, tuile 440×280, tuile 1400×560, icône 128×128 : tailles exactes |
| page `https://vrm.center/legal/extension.html` | ⚠️ **non vérifiée en ligne** (le réseau de cette session ne joint pas vrm.center). Le fichier `public/legal/extension.html` existe (8 sections : en bref, sites, ce qu'elle lit, ce qu'elle envoie, ce qu'elle fait en ton nom, appareil, arrêter, utilisation limitée) et les mentions d'éditeur sont remplies dans le dépôt. **Julien l'ouvre lui-même avant d'envoyer** (étape 1 ci-dessous) |

---

## 1. Les risques de refus, du plus grave au moins grave

### R1 — L'extension agit sur Vinted à la place de l'utilisateur (GRAVE)
Republication, modification, baisses de prix, offres, **messages envoyés aux personnes qui mettent en favori** (allumable,
rythmé au hasard), remplissage du formulaire de Vinted par des clics de l'extension (`vrm-formulaire.js`, 20
`dispatchEvent`). Les règles du Chrome Web Store n'interdisent pas d'automatiser **ses propres** comptes, mais :
- la règle **Spam et abus** vise les extensions qui envoient des messages à d'autres personnes sans confirmation de
  l'utilisateur : les messages automatiques aux favoris sont le point le plus exposé ;
- les conditions de Vinted interdisent les robots : **Vinted peut signaler la fiche**, et Google la retirer, même après
  acceptation ;
- l'extension **simule des clics** dans les pages du site depuis le 20 nov. (`vrm-formulaire.js`, séquence des
  favoris) : clics `isTrusted:false`, visibles, sur son ordre, sans maquillage ni CDP. ✅ **Corrigé le 24 déc.** : la
  réponse type de `LISEZMOI.md` ne dit plus « does not fake clicks » ; les 5 descriptions et `docs/boutiques/edge.md`
  disent maintenant « pour certains gestes, elle clique elle-même dans la page du site, à ta demande et sous tes yeux ».

**À changer (proposition, rien n'est fait)** : pour la version de la boutique, sortir l'envoi **automatique** aux favoris
(le garder sur clic, chaque série confirmée) ou l'annoncer en toutes lettres dans la description comme « message que
VOUS écrivez, envoyé sur votre clic » ; garder la phrase des garde-fous telle quelle. Si la fiche est refusée pour ça :
le zip reste, rien n'est perdu.

### R2 — Les jetons de session Vinted partent vers le serveur de VRM (GRAVE)
`cookies` + lecture de `access_token_web` / `refresh_token_web` (`background.js`, `COOKIES_UTILES`) + envoi dans
l'espace VRM de l'utilisateur. C'est exactement la forme qu'un contrôle automatique de Google associe au vol de session.
C'est **déclaré** (« Informations d'authentification » coché, politique §3-4, justification de `cookies`), ce qui est
la condition minimale.

**À changer (proposition)** : vérifier qu'un **écran de consentement explicite** (aucun n'a été trouvé ce soir dans
`popup.html` / `popup.js` ; à confirmer côté app VRM) (« VRM va ranger la session de ton
compte Vinted dans ton espace pour agir sur tes ordres — Accepter / Refuser ») s'affiche **avant** le premier envoi ;
la règle « Données utilisateur » de Google exige une divulgation bien visible + un accord quand des données sensibles
quittent l'appareil. Si cet écran n'existe pas sous cette forme, c'est la première chose à ajouter dans une version
suivante. À plus long terme : ne garder les jetons que sur l'appareil quand l'action part de l'onglet ouvert (ce que fait
déjà le chemin « requêtes de la page »).

### R3 — Autorisations d'hôte plus larges que nécessaire (MOYEN-GRAVE)
- `https://*.amazonaws.com/*` donne accès à **tous** les stockages S3 du monde, pour seulement les bordereaux PDF de
  Vinted et de Vestiaire. C'est le droit le plus susceptible d'être jugé excessif.
- 17 domaines Vinted (`.fr` … `.hr`, `.net`) déclarés d'office alors que le lancement est en France.
- Leboncoin et Vestiaire Collective : droits demandés d'office alors que la fiche française dit qu'ils « ne sont pas
  encore ouverts » (voir R4).

**À changer (proposition)** : mesurer les noms exacts des stockages S3 (bordereaux Vinted et Vestiaire) et les écrire
à la place de `*.amazonaws.com` ; passer Leboncoin, Vestiaire et les domaines Vinted hors de France en
`optional_host_permissions`, demandés quand l'utilisateur relie un compte. ⚠️ Ajouter ou retirer un droit change le
paquet : nouveau numéro de version, refaire les zips, mettre à jour les 5 fiches (`audit-web-store`).

### R4 — Fiche incohérente avec le paquet ou entre langues (MOYEN : motif « description trompeuse »)
Relevé ce soir :
1. Le **résumé** (dans le paquet, `_locales/*/messages.json`) dit « Relie tes comptes Vinted, Leboncoin et Vestiaire »,
   la **tuile 440×280** aussi, alors que la **description française** dit « Leboncoin, Vestiaire Collective et eBay :
   bientôt, ils ne sont pas encore ouverts ».
2. La description **anglaise** ne dit pas « bientôt » : les deux langues ne promettent pas la même chose.
3. Le tableau des sites de `fiche-fr.md` cite `vinted.si`, `vinted.lv`, `vinted.ee`, qui **ne sont pas** dans le
   manifeste 5.790.0 (inoffensif, mais un relecteur compare).
4. L'en-tête de `fiche-fr.md` parle encore de la 5.655.0 (les droits n'ont pas changé depuis : l'audit le confirme).

✅ **Corrigé le 24 déc. dans `docs/web-store/` et `docs/boutiques/edge.md`** : 2 et 3 et 4 réglés ; pour 1, la phrase de
la décision de Julien (eBay ouvert le 24 déc.) est posée dans les 5 langues et dans Edge : « Vinted et eBay sont
ouverts à tous ; Leboncoin et Vestiaire Collective arrivent bientôt. » Compte exact du manifeste 5.790.0 :
**11 autorisations** (`cookies`, `storage`, `unlimitedStorage`, `alarms`, `scripting`, `tabs`, `downloads`,
`contextMenus`, `power`, `notifications`, `offscreen`), **26 sites**, **11 sites facultatifs** (dont `kops.gg` et
`*.kops.gg`, justifiés dans les 5 fiches et dans Edge). Les chiffres « 7 » et « 10 » venaient de l'ancien
`docs/chrome-web-store/README.md` (novembre) : un avertissement y est posé.

**Ce soir, sans toucher l'extension** : coller les descriptions du §2 ci-dessous (qui disent la décision : Vinted et
eBay ouverts, Leboncoin et Vestiaire bientôt) et, dans la case « autorisations d'hôte », le tableau de la fiche.
⚠️ Le résumé et la tuile promettent encore Leboncoin et Vestiaire : ils ne changent qu'avec le paquet du **train
ext 18** (R4bis).

### R4bis — Résumé et tuile : à changer dans le paquet du **train ext 18** (relevé le 24 déc.)
Décision de Julien : **Vinted et eBay ouverts à tous ; Leboncoin et Vestiaire Collective arrivent bientôt.** Les
descriptions le disent (5 langues + Edge). Mais ce qui est DANS le paquet ou dans les images promet encore Leboncoin et
Vestiaire comme disponibles, et ne nomme pas eBay :
- résumé `_locales/{fr,en,es,it,de}/messages.json` (`description`) — FR : « Relie tes comptes Vinted, Leboncoin et
  Vestiaire à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur. » (idem dans les 4 autres langues) ;
- tuiles `docs/web-store/images/{,en-,es-,it-,de-}tuile-440x280.png` et `…tuile-1400x560.png`, et
  `docs/boutiques/visuels/` : « Vinted, Leboncoin, Vestiaire Collective » ;
- mots de recherche d'Edge (`edge.md` §5) : « leboncoin », « vestiaire collective » (à remplacer par « ebay »).

Proposition de résumés pour le train ext 18 (≤ 132 caractères, à vérifier par `paquet-web-store.cjs`) :
- FR : `Relie tes comptes Vinted et eBay à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.`
- EN : `Connect your Vinted and eBay accounts to VRM: listings, sales, parcels and labels, from your browser.`
- ES : `Conecta tus cuentas de Vinted y eBay a VRM: anuncios, ventas, paquetes y etiquetas, desde tu navegador.`
- IT : `Collega i tuoi account Vinted ed eBay a VRM: annunci, vendite, pacchi ed etichette, dal tuo browser.`
- DE : `Verbinde deine Vinted- und eBay-Konten mit VRM: Anzeigen, Verkäufe, Pakete und Etiketten, im Browser.`

Puis refaire les tuiles (`node scripts/boutiques-visuels.cjs --langue <l>`) avec « Vinted, eBay », et recopier les
résumés dans le bloc `<!-- resume -->` des 5 fiches. ⚠️ Avec eBay ouvert, l'« objectif unique » et la fiche devront
aussi nommer eBay, qui reste un droit FACULTATIF dans le manifeste 5.790.0. **Le tableau des hôtes n'est pas touché
ici** : l'agent de `claude/ext-pays-24dec` ajoute les Vinted européens en euros et eBay .de/.it/.es au manifeste et met
le tableau à jour.

### R5 — « Contrôle à distance » : l'app envoie des commandes et une configuration signée (MOYEN-FAIBLE)
Ce sont des **données** (gestes d'une liste fixée dans le code, chemins de lecture, traductions de statuts), jamais du
code : réponse « Code distant : non » juste, réponse type prête dans `docs/web-store/LISEZMOI.md`. Rien à changer.

### R6 — Taille du code (FAIBLE, mais allonge l'examen)
`background.js` pèse 6,1 Mo (paquet décompressé ≈ 10,9 Mo, 76 fichiers). Ce n'est pas de l'offuscation (code lisible ;
seul `pdf-lib.min.js`, bibliothèque tierce minifiée avec sa licence, est autorisé tel quel). Attendre plutôt 1 à 3
semaines pour un premier examen. Proposition à long terme : découper le service worker.

### R7 — Lecture du réseau de la page dans le monde « MAIN » (FAIBLE)
`inject.js`, `lbc-inject.js`, `vc-inject.js` lisent les réponses que les sites envoient à la page. Déclaré
(« Activité de l'utilisateur », « Contenu du site Web »). Rien à changer.

### R8 — Sites facultatifs d'autres outils (Kops, V-tools, Souk) (FAIBLE)
Lecture de l'espace de l'utilisateur sur un outil tiers, demandée seulement s'il l'allume. Si Google tique : version
sans ces sites (le copieur « VRM Kops » reste).

### R9 — « Impossible à tester » (FAIBLE si le compte de test est fourni)
Sans compte VRM de démonstration dans « Instructions de test », refus fréquent. Voir étape 3 ci-dessous.

### R10 — Détails visuels (TRÈS FAIBLE)
- `icon-128.png` est un carré plein bord : Google conseille un dessin de 96 px avec 16 px de marge transparente.
  Accepté tel quel en pratique.
- `capture-5-extension.png` : des lignes de texte dépassent sous le cadre de l'app (en bas, vers y=700). À refaire un
  jour (`node scripts/boutiques-visuels.cjs`), pas bloquant.
- Le statut **commerçant** (Trader) affiche publiquement, sur la fiche, le nom, l'adresse et le téléphone déclarés :
  Julien doit le savoir avant de cocher.

---

## 2. Les textes à coller

### 2.1 Nom (lu dans le paquet — rien à taper)
- FR : `VRM — outil du revendeur`
- EN : `VRM — the reseller's toolkit`

### 2.2 Résumé (lu dans le paquet, 132 caractères au plus — rien à taper)
- FR (118 car.) : `Relie tes comptes Vinted, Leboncoin et Vestiaire à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.`
- EN (117 car.) : `Connect your Vinted, Leboncoin and Vestiaire accounts to VRM: listings, sales, parcels and labels, from your browser.`

### 2.3 Description

Coller **tel quel** le bloc `<!-- description -->` de la fiche de la langue : `docs/web-store/fiche-fr.md`,
`fiche-en.md`, `fiche-es.md`, `fiche-it.md`, `fiche-de.md` (les 5 existent ; corrigés le 24 déc. : décision Vinted + eBay
ouverts, Leboncoin et Vestiaire bientôt ; clics de l'extension dits). Les phrases posées :

> FR : Vinted et eBay sont ouverts à tous ; Leboncoin et Vestiaire Collective arrivent bientôt.
> EN : Vinted and eBay are open to everyone; Leboncoin and Vestiaire Collective are coming soon.
> ES : Vinted y eBay están abiertos a todos; Leboncoin y Vestiaire Collective llegarán pronto.
> IT : Vinted ed eBay sono aperti a tutti; Leboncoin e Vestiaire Collective arriveranno presto.
> DE : Vinted und eBay sind für alle offen; Leboncoin und Vestiaire Collective kommen bald.

> FR : Pour certains gestes (republier, remplir le formulaire d'une annonce), elle clique elle-même dans la page du site, à ta demande et sous tes yeux.
> EN : For some actions (reposting, filling in a listing form), it clicks in the site's page itself, on your request and in front of you.

Le reste des deux descriptions est juste par rapport au code (garde-fous : compte de l'onglet, 50 actions/h par défaut,
une requête à la fois, arrêt au premier contrôle anti-robot, aucun mot de passe des sites lu, rien vendu) et finit par
la mention « outil indépendant, ni affilié ni approuvé ».

### 2.4 Catégorie
**Outils** (*Tools*) ; à défaut **Flux de travail et planification** (*Workflow & Planning*). Jamais « Shopping ».

### 2.5 Objectif unique (*Single purpose*) — onglet « Pratiques de confidentialité »
- FR : Relier les propres comptes de revente de l'utilisateur (Vinted, Leboncoin, Vestiaire Collective) à son espace
  VRM : ranger dans VRM son activité de vente lue sur ces sites, et exécuter sur ces comptes les actions de vente qu'il
  commande depuis VRM.
- EN : Connect the user's own reseller accounts (Vinted, Leboncoin, Vestiaire Collective) to their VRM space: file in
  VRM their selling activity read on these sites, and carry out on these accounts the selling actions they order from VRM.

### 2.6 Justifications — une case par autorisation (FR à coller ; EN si la console est en anglais)

| autorisation | justification FR | justification EN |
|---|---|---|
| `cookies` | Lire les seuls cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte est connecté et n'agir qu'en son nom ; rangés dans l'espace VRM de l'utilisateur pour exécuter ses ordres. Aucun autre cookie lu. | Reads only Vinted's session cookies (access_token_web, refresh_token_web, anon_id) to know which account is signed in and act only for it; stored in the user's own VRM space to carry out their orders. No other cookie is read. |
| `storage` | Garder l'état entre deux réveils du service worker : session VRM, compteurs du plafond d'actions, commandes en attente. | Keeps state across service-worker restarts: VRM session, hourly action-cap counters, pending commands. |
| `unlimitedStorage` | Ne jamais perdre une pause ou un plafond de sécurité parce que le stockage local serait plein. Rien de plus n'est collecté. | Never lose a safety pause or cap because local storage is full. Nothing extra is collected. |
| `alarms` | Relève périodique des comptes de l'utilisateur (10 à 20 min), photos en attente, renouvellement de la session VRM. | Periodic reading of the user's own accounts (10–20 min), pending photos, VRM session renewal. |
| `scripting` | Exécuter, dans l'onglet du site déjà ouvert par l'utilisateur, les lectures et actions qu'il commande ; seuls des fichiers et fonctions du paquet. | Runs, in the site tab the user opened, the reads and actions they order; only files and functions from the package. |
| `tabs` | Retrouver l'onglet du site ou de VRM déjà ouvert et ouvrir la page demandée ; l'adresse des onglets n'est ni gardée ni envoyée. | Finds the open site or VRM tab and opens the page the user asks for; tab URLs are never stored or sent. |
| `downloads` | Reconnaître le PDF de bordereau téléchargé depuis Vinted pour le ranger avec la vente, et enregistrer les fichiers demandés ; tout autre téléchargement ignoré. | Recognises the shipping-label PDF downloaded from Vinted to attach it to the sale, and saves files the user asks for; other downloads ignored. |
| `contextMenus` | Deux entrées au clic droit sur l'icône : « Connexion à VRM », « État de l'extension ». | Two entries on the icon's right-click menu: "Connect to VRM", "Extension status". |
| `power` | Garder l'ordinateur éveillé seulement pendant une automatisation allumée par l'utilisateur, si son réglage « éveillé » est allumé. | Keeps the computer awake only while an automation the user switched on runs, if their "keep awake" setting is on. |
| `notifications` | Prévenir d'un évènement sur SES comptes (annonce validée ou refusée, compte mis en pause par sécurité). Aucune publicité. | Notifies the user of events on their own accounts (listing approved/rejected, account paused for safety). No ads. |
| `offscreen` | Document invisible pour le modèle de langue intégré à Chrome, sur l'appareil, pour rédiger une réponse à un acheteur si l'utilisateur l'a activé. Rien envoyé à un tiers. | Invisible page to use Chrome's built-in on-device language model to draft a buyer reply when enabled. Nothing sent to third parties. |

**Autorisations d'hôte** (une seule case, à coller en texte — **exactement** les sites du manifeste 5.790.0) :

| sites | FR | EN |
|---|---|---|
| `*.vinted.fr/.com/.it/.de/.be/.nl/.es/.pt/.at/.lu/.ie/.fi/.sk/.lt/.gr/.hr` | Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. | The user's own Vinted accounts: read their activity, carry out their actions. |
| `*.vinted.net` | Les photos de ses annonces (serveur d'images de Vinted). | Photos of their listings (Vinted image server). |
| `*.amazonaws.com` | Les bordereaux PDF de Vinted et Vestiaire, servis depuis Amazon S3. | Vinted and Vestiaire shipping-label PDFs, served from Amazon S3. |
| `*.leboncoin.fr`, `*.vestiairecollective.com` | Ses comptes Leboncoin et Vestiaire Collective. | Their Leboncoin and Vestiaire Collective accounts. |
| `www.mondialrelay.fr`, `www.mondialrelay.be`, `ws.chronopost.fr`, `carrier.vintedgo.com` | Statut public des colis qu'il attend, 12 lectures/h/transporteur au plus. | Public status of parcels they await, at most 12 reads/hour/carrier. |
| `vrm.center` | L'app VRM qui commande l'extension ; numéro de version ; configuration signée (données seulement). | The VRM app driving the extension; latest version number; signed configuration (data only). |
| `lgonxzrzjcqthjtbdpzo.supabase.co` | La base de données de VRM (espace de l'utilisateur, Union européenne). | VRM's database (the user's space, EU). |
| facultatifs : `*.ebay.fr`, `*.ebay.com`, `i.ebayimg.com`, `getkops.com`, `kops.gg`, `v-tools.com`, `souk.to` (+ sous-domaines) | Demandés seulement quand l'utilisateur allume la fonction ; rendus quand il l'éteint. | Requested only when the user turns the feature on; given back when off. |

**Code distant** : « Non, je n'utilise pas de code distant ».

### 2.7 Grille « Data usage » (cases à cocher)

| catégorie | coche | pourquoi |
|---|---|---|
| Informations d'identification personnelle | ✅ | e-mail du compte VRM, pseudos des comptes de revente, nom et adresse de livraison des acheteurs sur les commandes |
| Informations sur la santé | ❌ | — |
| Informations financières et de paiement | ✅ | montants des ventes et achats, soldes du porte-monnaie (jamais de carte) |
| Informations d'authentification | ✅ | jetons de session des comptes de revente, session VRM |
| Communications personnelles | ✅ | messages des conversations de vente |
| Position | ❌ | — |
| Historique Web | ❌ | adresses d'onglets lues sur l'appareil, jamais gardées ni envoyées |
| Activité de l'utilisateur | ✅ | réponses réseau des sites lues dans la page (ni frappes ni clics enregistrés) |
| Contenu du site Web | ✅ | annonces, commandes, photos, bordereaux |

Puis cocher les **trois certifications** (pas de vente/transfert hors usage approuvé ; pas d'usage hors de l'objectif
unique ; pas de calcul de solvabilité).

### 2.8 Politique de confidentialité
URL : **`https://vrm.center/legal/extension.html`** (fichier `public/legal/extension.html`, existe ; pas de brouillon à
rédiger). La politique générale du site est `https://vrm.center/legal/confidentialite.html`.

### 2.9 Instructions de test
Le bloc `<!-- test -->` de `docs/web-store/fiche-fr.md` §3 (en anglais), précédé de l'identifiant et du mot de passe du
compte de démonstration que Julien crée (jamais écrits dans le dépôt).

---

## 3. Visuels demandés — ce qui existe déjà

| case de la console | taille | fichier (dans `docs/web-store/images/`) | état |
|---|---|---|---|
| Icône de la fiche | 128×128 | `icone-128.png` (= `vinted-sync-extension/icon-128.png`) | ✅ |
| Icônes du paquet | 16, 32, 48, 128 | `vinted-sync-extension/icon-16/32/48/128.png` | ✅ déjà dans le zip |
| Captures (1 à 5, 1 obligatoire) | 1280×800 | `capture-1-journee.png`, `capture-2-ventes.png`, `capture-3-garage.png`, `capture-4-annonces.png`, `capture-5-extension.png` ; anglais : `en-capture-…` (aussi `es-`, `it-`, `de-`) | ✅ (capture 5 : petit débord, R10) |
| Petite tuile promotionnelle (obligatoire) | 440×280 | `tuile-440x280.png` ; `en-tuile-440x280.png` | ✅ (nomme Leboncoin et Vestiaire, R4) |
| Tuile « marquee » (facultative) | 1400×560 | `tuile-1400x560.png` ; `en-tuile-1400x560.png` | ✅ |
| Logo carré (facultatif) | 300×300 | `logo-300x300.png` | ✅ |

Données des captures : inventées (mode exemple), aucune vraie vente.

---

## 4. La marche à suivre pour Julien, ce soir

**Avant (10 min)**
1. Ouvrir `https://vrm.center/legal/extension.html` : on doit y lire le nom de l'éditeur et l'adresse de contact, aucun
   « à compléter ».
2. Compte Google : **validation en deux étapes** allumée (myaccount.google.com → Sécurité).
3. Créer sur vrm.center un **compte VRM vide pour l'examinateur de Google** (une adresse à lui réservée, mot de passe
   unique), lancer son essai gratuit, n'y relier aucun compte Vinted.

**Compte développeur (une fois, 5 $)**
4. Ouvrir `https://chrome.google.com/webstore/devconsole` avec le compte Google qu'il gardera.
5. Accepter le contrat, **payer 5 $** (une fois, pas d'abonnement).
6. Onglet **Compte** : nom de l'éditeur `VRM` ; e-mail de contact = celui de `src/contact.js`, puis **cliquer le lien de
   vérification** reçu (sinon « Envoyer pour examen » reste gris) ; statut **commerçant** (VRM est vendu par abonnement) —
   ⚠️ nom, adresse, téléphone seront **affichés publiquement** sur la fiche.

**Le paquet**
7. Télécharger **`https://vrm.center/VRM-extension-webstore.zip`** (fichier `public/VRM-extension-webstore.zip`, version
   5.790.0, `manifest.json` à la racine). ⚠️ **Pas** `VRM-extension.zip` (il a un dossier autour : refusé).
8. Console → **+ Nouvel élément** → choisir ce zip → **Importer**. Noter l'identifiant de 32 lettres. Un message rouge
   sur le « manifest » ⇒ s'arrêter et le copier mot pour mot à une session Claude.

**Les onglets**
9. **Fiche** : description FR (§2.3, avec la retouche), catégorie **Outils**, langue Français, icône, 5 captures dans
   l'ordre, tuile 440×280, (tuile 1400×560), site `https://vrm.center`, contenu adulte : non. Puis « Ajouter une langue »
   → Anglais → description EN (§2.3) + captures `en-`.
10. **Pratiques de confidentialité** : objectif unique (§2.5), les 11 justifications (§2.6), la case des hôtes (§2.6),
    code distant **Non**, la grille (§2.7), les 3 certifications, l'URL (§2.8).
11. **Instructions de test** : identifiant + mot de passe du compte de démonstration + texte §2.9.
12. **Distribution** : gratuit ; visibilité **« Non répertoriée »** (sa décision du 15 déc.) ; toutes les régions.
13. **Envoyer pour examen** (cocher la publication automatique après validation si proposée).

**Après**
- Examen : quelques jours à 2-3 semaines pour une première extension avec `cookies` sur plusieurs sites.
- Refus ⇒ copier le message exact de Google à une session Claude : réponses types prêtes dans
  `docs/web-store/LISEZMOI.md` (« Les réponses types »).
- Acceptée ⇒ donner l'adresse de la fiche à une session (elle la pose dans `EXTENSION_STORE_URL`,
  `src/extensionLien.js`) ; dans chaque Chrome, supprimer la copie installée à la main et installer celle de la boutique ;
  se reconnecter une fois. Détail : `docs/web-store/LISEZMOI.md`, « Une fois acceptée ».
- Le zip `VRM-extension.zip` reste servi quoi qu'il arrive.

---

## 5. Microsoft Edge Add-ons — même paquet

Fiche complète prête à coller : **`docs/boutiques/edge.md`** (24 déc. : objectif, tableau des sites et description
recopiés de `fiche-fr.md` 5.790.0 — eBay facultatif, `souk.to` ajouté, clics dits, « Vinted et eBay ouverts, Leboncoin et Vestiaire bientôt »).

1. Ouvrir **https://partner.microsoft.com/dashboard/microsoftedge/** avec un compte Microsoft → s'inscrire au
   programme **Microsoft Edge** : **gratuit**, compte individuel suffit (vérification d'identité possible, 1 à 3 jours).
2. **Create new extension** → **Packages** → déposer **le même zip** : `VRM-extension-webstore.zip` (manifeste à la
   racine ; Edge l'accepte tel quel). Pas `VRM-extension.zip` (dossier autour).
3. **Availability** : visibilité **Hidden** au début (seuls ceux qui ont le lien), marchés : tous.
4. **Properties** : catégorie **Productivity**, site `https://vrm.center`, contact = l'adresse de `src/contact.js`,
   contenu adulte : non.
5. **Privacy** : *Single purpose* (bloc `objectif` de `edge.md`), une justification par autorisation (11), le tableau des
   sites, code distant **non**, URL de confidentialité `https://vrm.center/legal/extension.html`.
6. **Store listing** → Français : description (bloc `description` de `edge.md`), logo `docs/boutiques/visuels/logo-300x300.png`
   (300×300), tuile 440×280, captures 1280×800 (6 au plus), 7 mots de recherche (liste dans `edge.md`). Ajouter
   l'anglais avec `docs/web-store/fiche-en.md` et les images `en-` de `docs/web-store/images/`.
7. **Notes for certification** : le texte §6 de `edge.md`, plus l'identifiant et le mot de passe du même compte VRM de
   démonstration que pour Google.
8. **Publish**. Examen : jusqu'à 7 jours ouvrés. Une fois « In the Store » : donner l'adresse à une session (elle la pose
   dans `LIENS_BOUTIQUES.edge`, `src/navigateursServis.js`), puis supprimer la copie installée à la main
   (`edge://extensions`).

Mêmes risques que pour Google (§1) ; Microsoft est en général moins strict sur `cookies` mais lit aussi la politique.

## 6. Propositions pour la prochaine version (aucune faite ce soir)

| # | quoi | réduit |
|---|---|---|
| P1 | Écran de consentement explicite avant le premier envoi des jetons de session (s'il manque sous cette forme) | R2 |
| P2 | Remplacer `*.amazonaws.com` par les stockages S3 exacts mesurés | R3 |
| P3 | Leboncoin, Vestiaire, Vinted hors France en `optional_host_permissions` | R3, R4 |
| P4 | **Train ext 18** : résumé (`_locales/*/messages.json`) et tuiles alignés sur Vinted + eBay (§1, R4bis) | R4 |
| P5 | Envoi automatique aux favoris hors de la version boutique, ou seulement sur clic confirmé | R1 |
| P6 | Refaire `capture-5` (fiches déjà corrigées le 24 déc.) | R10 |
| P7 | Icône 128 avec 16 px de marge transparente | R10 |

Toute modification de `vinted-sync-extension/` : monter la version, refaire les zips (`node scripts/zip-extension.cjs`),
relancer `node scripts/audit-web-store.cjs`, mettre les 5 fiches à jour (CLAUDE.md §6).

---

## 7. Suite du 24 déc. soir — le dossier complet (branche `claude/cws-dossier-24dec`, extension 5.803.0)

Partie de `claude/train-ext-19-24dec` ; `claude/chrome-web-store-24dec` fusionnée (conflits de `fiche-fr/en` : le tableau
des sites de la branche du train, plus complet, gardé) ; images et `scripts/captures-store.cjs` repris de
`claude/store-captures-24dec` (7 images × 5 langues, regardées). **Aucun fichier de l'extension touché.**

- **Pas à pas de Julien** : `docs/boutiques/PAS-A-PAS-CHROME-WEB-STORE.md`, fabriqué par
  `python3 -I scripts/pas-a-pas-chrome-web-store.py` depuis `docs/web-store/fiche-*.md` (refuse une autorisation ou un
  site du manifeste sans justification, une justification > 1 000 caractères).
- **Descriptions (5 langues + Chrome/Edge/Firefox de `docs/boutiques/`)** : Vinted ; eBay facultatif (préparer une
  annonce, récupérer l'étiquette déjà payée) ; Leboncoin et Vestiaire Collective « pas encore ouverts : sans un accès que
  tu accordes, rien n'y est lu ni fait » (plus de geste Leboncoin/Vestiaire promis). Objectif unique : Vinted ; eBay sur
  autorisation facultative.
- **Justifications** : `cookies` dit l'accord « Accepter / Refuser » avant tout envoi de jeton (5.706, `accordJetons`) ;
  `notifications` dit les vrais usages (arrêt d'un automatisme, garde de prix, réponse prête, accès facultatif) ; donnée
  « Activité » sans Leboncoin/Vestiaire. Tableaux de `docs/boutiques/{chrome-web-store,edge,firefox}.md` recopiés de
  `fiche-fr.md`. Case des hôtes : version courte < 1 000 caractères (`<!-- hotes-court -->`), au cas où la console limite.
- **Politique** `public/legal/extension.html` (24 déc.) : sites = manifeste (vinted .si/.lv/.ee retirés), eBay .de/.it/.es,
  souk.to, Leboncoin/Vestiaire/eBay facultatifs, accord avant l'envoi des jetons. ⚠️ À mettre en production avant l'envoi.
- `docs/boutiques/visuels/` : remplacés par les images du 24 déc. (l'ancienne tuile promettait Leboncoin et Vestiaire).
- Vert : `audit-web-store`, `audit-paquets-boutiques`, `audit-extension-zip`, `audit-politique-hotes`, `audit-ext-boutique`,
  `audit-rgpd-ia-tiers`.
- ⚠️ Si la 5.804.0 change l'envoi des jetons (lecture seulement du compte de l'onglet), relire la justification
  `cookies` et la ligne « Informations d'authentification » de `fiche-fr.md`, puis relancer le script.
