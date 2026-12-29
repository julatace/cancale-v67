# Mettre l'extension VRM sur le Chrome Web Store — le pas à pas de Julien

> 15 déc. 2026 · ta décision : l'extension va **aussi** sur le Chrome Web Store, en **« non répertoriée »** (seuls ceux
> qui ont le lien la trouvent), pour qu'elle **se mette à jour toute seule**. Le zip reste (`VRM-extension.zip`), et les
> paquets Orion et Kops ne changent pas.
> Personne d'autre que toi ne peut publier : le compte développeur est à TON nom (5 $ une fois). Rien n'a été envoyé.
> Compte **une heure** la première fois, puis l'attente de l'examen de Google (souvent 1 à 3 jours, parfois 2 à 3 semaines
> pour une première extension qui lit des cookies sur plusieurs sites).

> ⚠️ **28 déc. : pour soumettre, suis `SOUMETTRE.md` (ce dossier)** — UNE page, clic par clic, avec chaque texte à
> coller dans un cadre et chaque image nommée ; elle est fabriquée à partir des fiches (`node scripts/soumettre-web-store.cjs`).
> Ce qui suit reste le détail (pourquoi, et que répondre à un refus).

Ce dont tu as besoin, tout est ici :

| quoi | où |
|---|---|
| le paquet à envoyer | **https://vrm.center/VRM-extension-webstore.zip** (télécharge-le, ne l'ouvre pas) |
| les textes à coller | `fiche-fr.md` (ce dossier) ; puis une fiche par langue : `fiche-en.md`, `fiche-es.md`, `fiche-it.md`, `fiche-de.md` |
| les images | dossier `images/` (ce dossier) |

⚠️ N'envoie **jamais** `VRM-extension.zip` à Google : celui-là a un dossier dedans, la console le refuse. Celui de la
boutique est `VRM-extension-webstore.zip` (même code, même version, sans dossier autour).

---

## Étape 0 — Avant de commencer (sinon : refus presque sûr)

1. **Tes mentions d'éditeur** : remplir `public/legal/editeur.js` (nom, adresse, SIRET, téléphone…) et `src/contact.js`
   (ton e-mail de contact). Demande-le à une session Claude : « remplis editeur.js avec … ». Puis ouvre
   **https://vrm.center/legal/extension.html** : tu dois y voir ton nom et ton e-mail, aucun « à compléter ». Google lit
   cette page.
2. **La validation en deux étapes** sur ton compte Google (https://myaccount.google.com/security → « Validation en deux
   étapes ») : la console l'exige.
3. **Le compte pour les testeurs de Google** : voir la section « Compte pour les testeurs de Google » plus bas (un vrai
   compte VRM, vide, que TU crées). Sans lui, Google refuse souvent avec « impossible à tester ».

## Étape 1 — Créer le compte développeur (une seule fois, 5 $)

1. Ouvre **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas (on ne change pas de
   compte ensuite sans tout republier).
2. Coche « J'accepte le contrat du développeur » → **Accepter et continuer**.
3. **Paye les 5 $** (carte bancaire). Une seule fois, pas d'abonnement.
4. Onglet **Compte** :
   - **Nom de l'éditeur** : `VRM` ;
   - **E-mail de contact** : celui de `src/contact.js` → Google t'envoie un lien → **clique-le** (sans ça, le bouton
     « Envoyer pour examen » reste gris) ;
   - **Statut de commerçant** : VRM est vendu par abonnement ⇒ choisis **« Je suis un commerçant »** (*Trader*) et
     remplis nom, adresse, téléphone, e-mail — les mêmes que dans `editeur.js`. Google les vérifie et les **affiche sur
     la fiche** (règle européenne).

## Étape 2 — Envoyer le paquet

1. En haut à droite : **+ Nouvel élément**.
2. Choisis **`VRM-extension-webstore.zip`** → **Importer**.
3. La fiche s'ouvre avec un **identifiant de 32 lettres** en haut : note-le. Si un message rouge parle du « manifest »,
   arrête-toi et copie-le mot pour mot à une session Claude.
   (Le nom « VRM — outil du revendeur » et le résumé viennent du paquet : tu ne les tapes pas.)

## Étape 3 — Onglet « Fiche Play Store »

Ouvre `fiche-fr.md`, section 1, et colle :

| case | quoi |
|---|---|
| Description | le bloc entre `<!-- description -->` et `<!-- /description -->` |
| Catégorie | **Outils** (sinon « Flux de travail et planification ») — jamais « Shopping » |
| Langue | Français |
| Icône | `images/icone-128.png` |
| Captures d'écran | `images/capture-1-journee.png` → `capture-5-extension.png`, dans cet ordre |
| Petite tuile 440 × 280 | `images/tuile-440x280.png` |
| Tuile marquee 1400 × 560 | `images/tuile-1400x560.png` (facultative) |
| Site | `https://vrm.center` · Assistance : ton e-mail de contact |
| Contenu pour adultes | Non |

→ **Enregistrer le brouillon**.

**Les 4 autres langues** (23 déc. : le paquet porte un dossier `_locales` en français, anglais, espagnol, italien,
allemand ; le nom et le résumé de chaque langue viennent du paquet, tu ne les tapes pas). Toujours dans « Fiche Play
Store », en haut, le menu de la **langue** → **Ajouter une langue** → choisis-la, puis colle, depuis SA fiche :

| langue | fichier | captures (dans cet ordre) | tuiles |
|---|---|---|---|
| Anglais | `fiche-en.md` | `en-capture-1-journee.png` → `en-capture-5-extension.png` | `en-tuile-440x280.png`, `en-tuile-1400x560.png` |
| Espagnol | `fiche-es.md` | `es-capture-1-journee.png` → `es-capture-5-extension.png` | `es-tuile-440x280.png`, `es-tuile-1400x560.png` |
| Italien | `fiche-it.md` | `it-capture-1-journee.png` → `it-capture-5-extension.png` | `it-tuile-440x280.png`, `it-tuile-1400x560.png` |
| Allemand | `fiche-de.md` | `de-capture-1-journee.png` → `de-capture-5-extension.png` | `de-tuile-440x280.png`, `de-tuile-1400x560.png` |

Seule la **Description** change d'une langue à l'autre (le bloc `<!-- description -->`), plus les captures et les tuiles ;
l'icône est la même. Les légendes des captures sont traduites, l'app y reste **en français** (elle s'ouvre en français au
lancement : la montrer dans une autre langue tromperait) — chaque description étrangère le dit (« l'app VRM est en
français pour l'instant »). L'onglet « Pratiques de confidentialité » est UNIQUE pour toutes les langues : colle la
version ANGLAISE (`fiche-en.md`, la langue des personnes de Google qui examinent ; `SOUMETTRE.md` la donne déjà).

## Étape 4 — Onglet « Pratiques de confidentialité »

`fiche-en.md`, section 2 (les mêmes textes en anglais que `fiche-fr.md` ; `SOUMETTRE.md` §4 les donne case par case) :
1. **Objectif unique** : le bloc entre `<!-- objectif -->` et `<!-- /objectif -->`.
2. **Une case par autorisation** (11 : `cookies`, `storage`, `unlimitedStorage`, `alarms`, `scripting`, `tabs`,
   `downloads`, `contextMenus`, `power`, `notifications`, `offscreen`) : la phrase de la ligne qui porte son nom.
3. **Autorisation d'hôte** (une seule case) : tout le tableau des sites, une ligne par site.
4. **Code distant** : « **Non, je n'utilise pas de code distant** ».
5. **Données** : coche exactement les ✅ du tableau (identification, finances, authentification, communications, activité,
   contenu du site) ; **ne coche pas** santé, position, historique Web.
6. Coche les **3 certifications**.
7. **URL des règles de confidentialité** : `https://vrm.center/legal/extension.html`.

→ **Enregistrer le brouillon**.

## Étape 5 — Onglet « Instructions de test »

Colle l'e-mail et le mot de passe du compte pour les testeurs (section « Compte pour les testeurs de Google »), puis le texte entre `<!-- test -->` et
`<!-- /test -->` de `fiche-fr.md` section 3 (il est en anglais : c'est pour la personne de Google).

## Étape 6 — Onglet « Distribution »

- **Paiements** : gratuit.
- **Visibilité** : **« Non répertoriée »**.
- **Régions** : toutes.

## Étape 7 — Envoyer

**Envoyer pour examen** (en haut à droite). Coche « publier automatiquement après validation » si c'est proposé. Un
e-mail arrive dans tous les cas (accepté ou refusé). Refusé : copie le message EXACT à une session Claude, elle prépare la
réponse ou la correction (voir « Ce qui peut faire refuser » plus bas).

---

## Une fois acceptée — 3 gestes

1. **Donne l'adresse de la fiche à une session Claude** : elle ressemble à
   `https://chromewebstore.google.com/detail/vrm-outil-du-revendeur/<les 32 lettres>`. La session la colle dans
   `EXTENSION_STORE_URL` (`src/extensionLien.js`), lance `node scripts/aide-generer.cjs` et déploie. Une adresse mal
   recopiée ne s'affiche jamais : VRM garde alors le zip (vérifié par `audit-web-store`).
2. **Chez toi, dans CHAQUE Chrome (chaque profil)** : `chrome://extensions` → **Supprimer** la copie VRM installée à la
   main, puis ouvre la fiche → **Ajouter à Chrome**. Si tu gardes les deux un moment, **une seule agit** (5.775) : celle
   de la boutique ; l'autre lit encore mais ne fait aucun geste, et la fenêtre de l'icône le dit (« Une seule extension
   VRM »). Supprime quand même l'ancienne. Fais-le quand aucune republication ni envoi aux favoris n'est en cours (une
   mise en ligne déjà commencée par l'ancienne se termine).
3. **Reconnecte-toi une fois** dans l'extension (la fenêtre de l'icône VRM, ou la carte du logo sur vinted.fr). Tes
   réglages (cadence, automatismes, prix minimum, et depuis 5.775 le rythme de republication et le détail du robot) sont
   dans ton compte VRM : ils reviennent seuls. La fenêtre de l'icône dit ensuite « Prête ✓ » ou le geste qui manque. Ce que l'extension
   gardait seulement sur l'ordinateur (sa session, ses compteurs de l'heure) repart de zéro.

### Ce que VRM affichera alors

- Partout où VRM propose « **Ajouter l'extension** » (Bien démarrer, écran du serveur, page publique /aide/extension) :
  le bouton ouvre la **fiche du Chrome Web Store** au lieu de télécharger le zip.
- Le bandeau « **Ton extension VRM est en retard** » dit « Installe-la depuis Chrome Web Store : ensuite, elle se met à
  jour toute seule », avec le bouton de la fiche. Sur un navigateur qui n'est pas Chrome (Edge, Firefox, Orion), rien ne
  change : le zip ou son paquet, comme aujourd'hui.
- « Tout va bien ? » ajoute le lien de la fiche.
- Le zip reste téléchargeable (vrm.center/VRM-extension.zip) pour qui préfère l'installer à la main.

Tant que l'adresse n'est pas collée, **rien ne change** : VRM propose le zip, comme aujourd'hui (jamais un lien mort).

---

## Publier chaque nouvelle version

Les sessions Claude continuent de monter la version et de refaire les zips (`node scripts/zip-extension.cjs` refait
AUSSI `VRM-extension-webstore.zip`, même code que le zip). Pour la boutique :

1. Télécharge **https://vrm.center/VRM-extension-webstore.zip** (après le déploiement de la version).
2. Console → ton élément VRM → **Package** (Paquet) → **Importer un nouveau package** → ce zip.
3. **Envoyer pour examen**. Après validation (souvent quelques heures à 3 jours), Chrome installe la nouvelle version
   tout seul chez chacun, en général dans les heures qui suivent (ou tout de suite : `chrome://extensions` → mode
   développeur → « Mettre à jour »).

⚠️ La boutique refuse un numéro de version déjà envoyé ou plus petit : envoie toujours la dernière.
⚠️ Une version qui **ajoute une autorisation ou un site** désactive l'extension chez chacun jusqu'à ce qu'il accepte le
nouveau droit. Les sessions doivent le dire avant (la fiche `fiche-fr.md` doit d'abord expliquer le nouveau droit :
`audit-web-store` rougit sinon).
⚠️ Une correction urgente met le temps de l'examen à arriver par la boutique ; le zip, lui, est servi dès le déploiement.

---

## Ce qui peut faire refuser — et ce qu'on répond (honnêtement)

| risque | pourquoi chez nous | ce qu'on fait |
|---|---|---|
| **« Autorisations excessives »** | `cookies` + beaucoup de sites | chaque droit est justifié et prouvé utilisé (`audit-web-store`) ; depuis le 29 déc. (5.820), les hôtes AWS obligatoires sont les trois adresses exactes du seau des bordereaux Vinted (`svc-shipping-labels…`) ; `*.amazonaws.com` n'est plus que facultatif, demandé avec Vestiaire (seau de Vestiaire pas encore mesuré) |
| **Jetons de session envoyés au serveur** | l'extension range les jetons Vinted dans ton espace VRM pour agir en ton nom | c'est déclaré (« Informations d'authentification »), et écrit dans la politique §3-4 ; rien à cacher |
| **Automatisation d'un site tiers** | messages aux favoris, offres, republication, baisses : l'extension agit sur Vinted à ta place | ⚠️ **le vrai risque.** Les règles du Chrome Web Store n'interdisent pas d'automatiser SES propres comptes, mais les conditions de Vinted interdisent les robots : **Vinted peut signaler l'extension à Google**, qui peut alors la retirer de la boutique. Ce risque existe déjà avec le zip (côté comptes Vinted) ; la boutique ajoute celui d'un retrait de la fiche. Les garde-fous (ton clic, automatismes éteints par défaut, 50 actions/h, une requête à la fois, arrêt au captcha) sont décrits dans la fiche. Si la fiche est retirée : le zip reste, rien n'est perdu |
| **« Contrôle à distance »** | l'app VRM envoie des commandes et une configuration signée à l'extension | ce sont des **données** (gestes d'une liste fixée dans le code, chemins de lecture), jamais du code : déclaré dans « Code distant : non » et dans la fiche |
| **Lecture d'un autre outil (Kops, V-tools)** | droit facultatif, demandé seulement si tu l'allumes | déclaré comme facultatif ; si Google le refuse : une version sans ces sites (la lecture de Kops passe alors par le copieur « VRM Kops ») |
| **« Impossible à tester »** | il faut un compte VRM | le compte de démonstration (étape 0.3) |
| **Marques tierces** | Vinted, Leboncoin, eBay, Vestiaire nommés ; photos de baskets dans les captures | la description dit « outil indépendant, ni affilié ni approuvé » ; captures en mode exemple (données inventées, photos libres de droits) |
| **Politique incomplète** | `editeur.js` vide | étape 0.1 |

---

## Compte pour les testeurs de Google

La personne de Google qui examine doit pouvoir se connecter. **C'est toi qui crées ce compte, à la main, sur
vrm.center** — aucune session Claude ne le crée et **aucune donnée inventée n'est mise dans la base** (règle §2.3) : il
reste vide, et c'est voulu (Google vérifie que l'extension se connecte et ce qu'elle demande, pas tes ventes).

1. Crée une adresse e-mail à toi réservée à ça (par ex. un alias Gmail `ton.nom+vrmgoogle@gmail.com`).
2. Sur **https://vrm.center**, « Créer un compte » avec cette adresse, un mot de passe que tu n'utilises nulle part
   ailleurs (au moins 12 caractères). Confirme l'e-mail.
3. Lance son **essai gratuit de 3 jours** (sans carte) juste avant d'envoyer pour examen. Si l'examen dure plus, le compte
   reste utilisable en gratuit : l'extension s'installe, se connecte et montre sa fenêtre, ce qui suffit à l'examen. Si
   Google demande plus, dis-le à une session Claude (accès ouvert pour cette seule adresse, rien d'inventé en base).
4. Ne relie **aucun** de tes comptes Vinted dessus. Le testeur utilisera son propre compte Vinted, ou se contentera de
   voir la connexion et la fenêtre de l'extension.
5. Colle l'e-mail et le mot de passe dans l'onglet « Instructions de test » (étape 5).
6. Quand la fiche est acceptée : change le mot de passe (garde le compte pour la prochaine
   version : chaque mise à jour peut être réexaminée).

---

## Les réponses types (si Google pose une question ou refuse)

Copie la réponse de la ligne concernée dans le formulaire de recours (« Faire appel ») ou en réponse à l'e-mail de
Google. Elles sont en anglais (la langue des examinateurs) ; la justification courte de chaque droit est déjà collée à
l'étape 4.

### Une réponse par autorisation

| autorisation | réponse type |
|---|---|
| `cookies` | The extension reads only three Vinted session cookies (access_token_web, refresh_token_web, anon_id) to know which Vinted account is signed in, so it never acts for another account. No other cookie of any site is read. They are stored in the user's own VRM space, protected by row-level security, and used only for actions the user orders. |
| `storage` | Needed to keep safety state (hourly action counters, pauses, pending commands) across service-worker restarts; MV3 workers are killed after 30 s, so in-memory state would be lost. |
| `unlimitedStorage` | A write refused because local storage is full would drop a safety pause or cap. Nothing extra is collected or sent because of it. |
| `alarms` | Periodic reading of the user's own accounts (every 10–20 min), retrying pending photos, renewing the VRM session. |
| `scripting` | Runs package functions in a Vinted / Leboncoin / Vestiaire Collective tab the user opened, so requests use the page's own origin and cookies. No remote or string code is ever executed (no eval, no Function, no remote script). |
| `tabs` | Finds an already-open seller tab or VRM tab and opens the page the user asks for. Tab URLs are never stored nor sent; VRM only learns "a Vinted tab is open: yes/no". |
| `downloads` | Recognises the shipping-label PDF the user downloads from Vinted to attach it to the sale, and saves files the user asks for (labels, settings backup). Other downloads are ignored. |
| `contextMenus` | Two entries on the extension icon's right-click menu: "Connect to VRM", "Extension status". |
| `power` | Keeps the computer awake only while an automation the user switched on is running AND the user's "keep awake" setting is on; released otherwise. |
| `notifications` | Tells the user about events on their own accounts (a listing approved or rejected, an account paused for safety). No marketing. |
| `offscreen` | Opens an invisible extension page to use Chrome's built-in on-device language model to draft a buyer reply when the user enabled it. No web page is loaded, nothing is sent to a third party. |
| hôtes Vinted | The user's own Vinted seller accounts: reading their activity and carrying out the actions they order. Only the Vinted countries that use the euro (plus vinted.com); another currency is never read or converted. |
| `*.vinted.net`, `svc-shipping-labels.s3*.amazonaws.com` (optional: `*.amazonaws.com`, with Vestiaire Collective) | Vinted's image server (photos of the user's own listings) and the Amazon S3 bucket from which Vinted serves shipping-label PDFs; the wider S3 access is optional and requested only with Vestiaire Collective, which also serves label PDFs from S3. |
| transporteurs | Public parcel status for tracking numbers the user is waiting for, at most 12 reads per hour per carrier, only when VRM's server cannot read it. |
| `vrm.center`, base Supabase | The VRM app that drives the extension and the database where the user's own space is stored (EU). |
| facultatifs (Leboncoin, Vestiaire, eBay, outils d'achat) | Optional host permissions, not requested at install: requested at runtime only when the user taps “Allow” in the extension (Leboncoin and Vestiaire Collective page scripts are registered with `chrome.scripting.registerContentScripts` only once granted). Without them, nothing is read or done on those sites. eBay.de, eBay.it and eBay.es only serve to fetch the shipping label the buyer already paid for a sale on that site (never a label purchase). (5.793, 23 déc. ; 5.800, 24 déc.) |

### L'automatisation (le vrai risque, la réponse honnête)

> The extension only automates the user's OWN seller accounts, on the user's own request, from the user's own browser:
> every action is started by the user in VRM (one click per action), or by an automation the user explicitly switched on
> (all are off by default). It acts only for the account signed in to the current tab, sends one request at a time, is
> capped at 50 actions per hour per account by default, pauses on any 403/429 from the site, and stops completely at the
> first captcha or anti-bot check. While it acts, an on-page screen says so with a "Stop everything" button. It does not
> scrape other users, does not create accounts, does not disguise its clicks (for some actions, such as reposting or filling in a listing form, it clicks in the site's own page, visibly, on the user's order; no debugger, no faked trusted events, nothing to bypass protections), and does not share or sell
> any data. Everything it reads goes only to the user's own VRM account.

### « Code distant »

> No remote code. All JavaScript ships in the package. What the extension receives from vrm.center (user commands, a
> signed configuration) is plain JSON data checked against a fixed allow-list of gestures and read paths; it is never
> evaluated. The package contains no eval, new Function, dynamic import, importScripts or remote <script>.

### « Impossible à tester »

> Please use the test account given in the test instructions (an empty VRM account created for the review). Install the
> extension, sign in through the extension icon ("Connect to VRM"), then open vinted.fr signed in to any Vinted seller
> account: the VRM card appears on the page and the VRM app lists that account's listings.

---

## L'identifiant de l'extension (pourquoi rien n'est à changer côté app)

Installée depuis la boutique, l'extension aura **un autre identifiant** (les 32 lettres) que la copie « non empaquetée »
d'aujourd'hui. **Rien n'en dépend** — vérifié par `audit-web-store` (partie F) :
- l'app **apprend** l'identifiant de l'extension installée : le pont (`bridge.js`) le lui annonce à chaque page ; elle
  s'en sert ensuite pour lui parler (`externally_connectable`, qui n'autorise que vrm.center : une origine, pas un
  identifiant) ;
- le serveur accepte toute origine d'extension (`api/_lib/cors-extension.js`) ;
- aucun identifiant n'est écrit en dur dans l'app, le serveur ou l'extension.

**Choix fait : pas de clé `key` dans le manifeste, pas de liste d'identifiants acceptés.** Une clé servirait à donner à la
copie « non empaquetée » le même identifiant que celle de la boutique ; elle n'existe qu'après le premier envoi, la
boutique ne l'accepte pas dans un paquet envoyé (elle pose la sienne), et elle ferait passer les deux copies pour une seule (alors que l'app doit justement
voir quand il y en a DEUX dans un Chrome, pour couper les commandes). Une liste d'identifiants ne servirait à rien puisque
rien ne les contrôle, et ajouterait une panne possible (oublier d'y mettre le nouveau).

---

## Pour les sessions Claude

- Fabriquer : `node scripts/zip-extension.cjs` (refait `public/VRM-extension-webstore.zip` avec les autres zips) ou
  `node scripts/paquet-web-store.cjs` (seulement lui, puis le vérifie). Fabrication déterministe (date fixe) : même code ⇒
  mêmes octets.
- Vérifier : `node scripts/audit-web-store.cjs` (conformité, même code que le zip servi, mutations, lien de l'app,
  identifiant, chargement dans Chromium) et `node scripts/audit-extension-zip.cjs` (§8).
- Une autorisation ou un site ajouté au manifeste : sa ligne dans les 5 fiches (`fiche-fr/en/es/it/de.md`), son usage dans
  `USAGES` (`scripts/paquet-web-store.cjs`), la politique `public/legal/extension.html`.
- Refaire les images : `npm run build` puis `node scripts/boutiques-visuels.cjs --sortie docs/web-store/images --langue <l>`
  pour `fr`, `en`, `es`, `it`, `de` (fichiers préfixés `en-`, `es-`, `it-`, `de-`).
- Nom et résumé de la fiche : `vinted-sync-extension/_locales/<l>/messages.json` (`__MSG_nom__`, `__MSG_description__`) ;
  le résumé de chaque fiche doit être mot pour mot celui de SA langue (`paquet-web-store.cjs` le vérifie). Orion les reçoit
  en clair, sans `_locales` (`manifesteOrion`).
- Historique : `docs/chrome-web-store/README.md` (pas à pas du 20 nov., 5.409), `docs/boutiques/` (Edge, Firefox) ;
  récit de ce lot : `docs/passation/2026-12-15-chrome-web-store.md`.
