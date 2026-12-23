# Mettre l'extension VRM sur le Chrome Web Store — le pas à pas de Julien

> 15 déc. 2026 · ta décision : l'extension va **aussi** sur le Chrome Web Store, en **« non répertoriée »** (seuls ceux
> qui ont le lien la trouvent), pour qu'elle **se mette à jour toute seule**. Le zip reste (`VRM-extension.zip`), et les
> paquets Orion et Kops ne changent pas.
> Personne d'autre que toi ne peut publier : le compte développeur est à TON nom (5 $ une fois). Rien n'a été envoyé.
> Compte **une heure** la première fois, puis l'attente de l'examen de Google (souvent 1 à 3 jours, parfois 2 à 3 semaines
> pour une première extension qui lit des cookies sur plusieurs sites).

Ce dont tu as besoin, tout est ici :

| quoi | où |
|---|---|
| le paquet à envoyer | **https://vrm.center/VRM-extension-webstore.zip** (télécharge-le, ne l'ouvre pas) |
| les textes à coller | `fiche-fr.md` (ce dossier) ; en anglais : `fiche-en.md` |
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
3. **Un compte VRM de démonstration** pour la personne de Google qui examine : sur vrm.center, crée un compte avec une
   autre adresse à toi (par ex. `demo-boutique@…`), un mot de passe simple, l'accès ouvert (essai). **Aucune vraie donnée
   dedans.** Sans lui, Google refuse souvent avec « impossible à tester ».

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

## Étape 4 — Onglet « Pratiques de confidentialité »

`fiche-fr.md`, section 2 :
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

Colle l'e-mail et le mot de passe du compte de démonstration (étape 0.3), puis le texte entre `<!-- test -->` et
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
3. **Reconnecte-toi une fois** dans l'extension (carte du logo ou clic droit sur l'icône → « Connexion à VRM »). Tes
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
| **« Autorisations excessives »** | `cookies` + beaucoup de sites + `*.amazonaws.com` (large) | chaque droit est justifié et prouvé utilisé (`audit-web-store`) ; si `*.amazonaws.com` est refusé : une nouvelle version restreinte aux stockages exacts de Vinted et de Vestiaire (à mesurer d'abord) |
| **Jetons de session envoyés au serveur** | l'extension range les jetons Vinted dans ton espace VRM pour agir en ton nom | c'est déclaré (« Informations d'authentification »), et écrit dans la politique §3-4 ; rien à cacher |
| **Automatisation d'un site tiers** | messages aux favoris, offres, republication, baisses : l'extension agit sur Vinted à ta place | ⚠️ **le vrai risque.** Les règles du Chrome Web Store n'interdisent pas d'automatiser SES propres comptes, mais les conditions de Vinted interdisent les robots : **Vinted peut signaler l'extension à Google**, qui peut alors la retirer de la boutique. Ce risque existe déjà avec le zip (côté comptes Vinted) ; la boutique ajoute celui d'un retrait de la fiche. Les garde-fous (ton clic, automatismes éteints par défaut, 50 actions/h, une requête à la fois, arrêt au captcha) sont décrits dans la fiche. Si la fiche est retirée : le zip reste, rien n'est perdu |
| **« Contrôle à distance »** | l'app VRM envoie des commandes et une configuration signée à l'extension | ce sont des **données** (gestes d'une liste fixée dans le code, chemins de lecture), jamais du code : déclaré dans « Code distant : non » et dans la fiche |
| **Lecture d'un autre outil (Kops, V-tools)** | droit facultatif, demandé seulement si tu l'allumes | déclaré comme facultatif ; si Google le refuse : une version sans ces sites (la lecture de Kops passe alors par le copieur « VRM Kops ») |
| **« Impossible à tester »** | il faut un compte VRM | le compte de démonstration (étape 0.3) |
| **Marques tierces** | Vinted, Leboncoin, eBay, Vestiaire nommés ; photos de baskets dans les captures | la description dit « outil indépendant, ni affilié ni approuvé » ; captures en mode exemple (données inventées, photos libres de droits) |
| **Politique incomplète** | `editeur.js` vide | étape 0.1 |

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
- Une autorisation ou un site ajouté au manifeste : sa ligne dans `fiche-fr.md` ET `fiche-en.md`, son usage dans
  `USAGES` (`scripts/paquet-web-store.cjs`), la politique `public/legal/extension.html`.
- Refaire les images : `npm run build` puis `node scripts/boutiques-visuels.cjs --sortie docs/web-store/images` (et
  `--langue en`).
- Historique : `docs/chrome-web-store/README.md` (pas à pas du 20 nov., 5.409), `docs/boutiques/` (Edge, Firefox) ;
  récit de ce lot : `docs/passation/2026-12-15-chrome-web-store.md`.
