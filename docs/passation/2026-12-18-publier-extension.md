# 18 déc. 2026 — Publier l'extension : Chrome Web Store, Microsoft Edge, Safari (lot `publier-extension`)

Demande de Julien (18 déc.) : « mets à jour la fiche pour Google développeur pour pouvoir mettre l'extension en ligne.
Regarde pour Safari et pour Edge ».

**Rien n'est publié par Claude** : chaque boutique demande un compte à TON nom. Tout est prêt pour que tu n'aies qu'à
cliquer. Ce lot ne change **aucun code** (ni l'extension, ni l'app) : documentation seulement.

Ce qui existait déjà et reste la source (lot du 15 déc., `2026-12-15-chrome-web-store.md`) :

| quoi | où |
|---|---|
| le paquet à envoyer (Chrome ET Edge) | `https://vrm.center/VRM-extension-webstore.zip` (`manifest.json` à la racine, même code que `VRM-extension.zip`) |
| les textes à coller (FR, EN) | `docs/web-store/fiche-fr.md`, `docs/web-store/fiche-en.md` |
| les images (données inventées) | `docs/web-store/images/` (icône 128, 5 captures 1280 × 800 FR + 5 EN, tuiles 440 × 280 et 1400 × 560, logo 300 × 300) |
| le pas à pas Chrome détaillé | `docs/web-store/LISEZMOI.md` |
| la fiche Edge | `docs/boutiques/edge.md` (recopiée de `fiche-fr.md` le 18 déc.) |
| la politique de confidentialité de l'extension | `https://vrm.center/legal/extension.html` (`public/legal/extension.html`, en ligne) |
| le contrôle automatique | `node scripts/paquet-web-store.cjs --verifier` et `node scripts/audit-web-store.cjs` |

---

## 1. Ce qui a été vérifié le 18 déc. (version 5.676.0 sur `main` au moment du contrôle)

- `node scripts/audit-web-store.cjs` : **vert**. Le paquet se charge dans Chromium, le service worker démarre en 5.676.0,
  la fenêtre de l'icône s'ouvre sans erreur ; 58 fichiers, **10 autorisations, 17 sites obligatoires + 6 facultatifs**,
  chacun a un usage prouvé dans le code ET sa phrase dans `fiche-fr.md` et `fiche-en.md`.
- `node scripts/audit-paquets-boutiques.cjs` : **vert** (Chrome, Edge, Firefox : même code, fiches complètes).
- **Code distant : aucun** — ni `eval`, ni `new Function`, ni `import()`, ni `importScripts`, ni script venu d'une
  adresse ; les 4 scripts posés dans les pages (`inject.js`, `lbc-inject.js`, `vc-inject.js`, `vrm-badge.js`) sont des
  fichiers du paquet ; CSP `script-src 'self'`.
- **Résumé** : 124 caractères (132 permis). **Nom** : 25 caractères (75 permis).
- **Politique** : `public/legal/extension.html` existe, décrit chaque site, chaque lecture, chaque destinataire, y
  compris l'envoi des jetons de session Vinted à l'espace VRM, et la clause « utilisation limitée ».
- Revérifié après la fusion de `main` (train du 17 déc.) : **5.684.0**, `paquet-web-store.cjs --verifier` et
  `audit-paquets-boutiques` verts, mêmes 10 autorisations et 23 sites.
- ⚠️ La session principale met en ligne une version plus récente aujourd'hui (5.693.0 annoncée). **Le jour de l'envoi,
  relancer `node scripts/audit-web-store.cjs`** : si une version a ajouté une autorisation ou un site, l'audit rougit
  tant que la fiche ne l'explique pas. Toujours envoyer le zip téléchargé sur vrm.center CE jour-là (la dernière version).
- Corrigé dans ce lot : `docs/boutiques/edge.md` disait encore « l'extension ne déclenche aucun téléchargement » (faux
  depuis la 5.450 : elle enregistre les bordereaux PDF et la sauvegarde des réglages que TU demandes) et « code non
  minifié » sans nommer `pdf-lib.min.js` ; ses tableaux et sa description sont maintenant ceux de `fiche-fr.md`.

⚠️ Les pages officielles (developer.chrome.com, learn.microsoft.com, developer.apple.com) n'étaient pas joignables
depuis la session du 18 déc. (réseau fermé) : les règles ci-dessous sont celles connues à ce jour et celles relues le
8 nov. et le 15 déc. (`2026-11-08-extension-boutiques.md`, `2026-12-15-chrome-web-store.md`). À relire en cas de refus.

---

## 2. Chrome Web Store — ce qui peut faire refuser, et le correctif

Classé du plus probable au moins probable.

| # | risque | règle de Google | ce qu'on fait |
|---|---|---|---|
| 1 | **Les jetons de session Vinted partent sur le serveur de VRM** (`captureDomain` dans `background.js` : `access_token`, `refresh_token`, `anon_id` écrits dans `vinted_accounts`, relus par `api/vinted-proxy.js` et `api/vinted-refresh.js`). Pour un relecteur, une extension qui envoie des cookies d'un autre site à son serveur ressemble à un vol de session. | Politique des données utilisateur : collecte d'identifiants = donnée sensible ; elle doit être **nécessaire à l'objectif unique, déclarée, et précédée d'un consentement explicite** (« prominent disclosure ») quand elle n'est pas évidente pour l'utilisateur. | Déclaré dans la fiche (« Informations d'authentification ») et dans la politique. **Correctif de code conseillé avant l'envoi (non fait, à confier à une session)** : un écran de consentement à la première capture d'un compte Vinted — « VRM va ranger la session de ce compte Vinted dans ton espace VRM pour agir en ton nom. Accepter / Refuser » — et RIEN n'est envoyé avant « Accepter » (aujourd'hui c'est l'inverse : envoi par défaut, « Non, ignorer ce compte » l'arrête). Plus solide encore, si les actions passent toutes par l'onglet vinted.fr (règle du 29 oct.) : ne plus envoyer le jeton du tout et retirer les routes serveur qui s'en servent — à mesurer d'abord (`vinted-proxy`, `vinted-refresh` servent encore). |
| 2 | **Messages aux favoris envoyés en série** (Vinted, Vestiaire). | Politique anti-spam : ne pas envoyer de messages au nom de l'utilisateur **sans qu'il puisse confirmer le contenu et les destinataires**. | Le lancement est SON clic, avec SON message. **À vérifier avant l'envoi** (pas de code si c'est déjà le cas) : l'écran qui lance la série montre le texte ET la liste des personnes, et ne part qu'après « Envoyer ». Le dire dans les instructions de test. |
| 3 | **`https://*.amazonaws.com/*`** : le site le plus large du manifeste. | Autorisations minimales ; un hôte trop large ⇒ examen approfondi ou refus. | Justifié (bordereaux S3 de Vinted et de Vestiaire). **Correctif possible si Google le refuse** : remplacer par les seaux exacts (`https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*` pour Vinted ; celui de Vestiaire est à MESURER d'abord sur une vraie vente Vestiaire, sinon les bordereaux Vestiaire cassent). |
| 4 | **La « configuration signée » et la « recette » lues sur vrm.center** (`CONFIG_URL`, `verifierRecette` dans `background.js`) : des chemins d'adresse et des noms de champs qui changent ce que l'extension lit. | Règle Manifest V3 : est aussi du code distant « un interpréteur qui exécute des commandes complexes reçues comme des données ». | Défendable : ce ne sont que des LECTURES sur `vinted.*`, toute écriture refusée, aucune expression régulière ni méthode, signature ECDSA, valeurs intégrées si refusée (texte prêt dans `fiche-fr.md` §2 « Code distant »). Si Google insiste : une version « boutique » qui ignore la configuration distante (le code garde ses valeurs intégrées) — correctif à faire par une session, pas fait. |
| 5 | **Automatisation d'un site tiers** (republier, accepter des offres, baisser des prix). | Pas une règle de Google en soi, mais Vinted peut signaler l'extension (conditions de Vinted : pas de robots) et Google peut retirer la fiche. | Rien à corriger dans le code ; la fiche dit « sur ton clic » / « éteint par défaut », plafonds, arrêt au captcha. Le zip reste : rien n'est perdu si la fiche tombe. |
| 6 | **« Impossible à tester »** : sans compte VRM de démonstration, le relecteur ne voit rien. | Les relecteurs doivent pouvoir essayer toutes les fonctions. | Créer le compte de démonstration (étape 0 ci-dessous) et le coller dans « Instructions de test ». |
| 7 | **Éditeur incomplet** : `public/legal/editeur.js` n'a que l'e-mail ; nom, adresse, SIRET, téléphone sont vides ⇒ la politique affiche « à compléter ». | Statut de commerçant (règle européenne) : nom, adresse, téléphone affichés sur la fiche ; politique de confidentialité qui dit qui traite les données. | **Ton geste** (étape 0). |
| 8 | `tabs` jugé inutile. | Autorisations minimales. | Justifié (retrouver l'onglet, dire quels sites sont ouverts, sans adresse). Pas de correctif : les sites visés sont déjà couverts par les autorisations d'hôte, donc **retirer `tabs` est peut-être possible** — à mesurer par une session (chaque `tabs.query`/`tab.url` sur un site hors de la liste) avant d'y toucher. |

Ce qui **ne** posera pas de problème : `pdf-lib.min.js` (bibliothèque connue, minifiée, pas obscurcie) ; les sites
facultatifs Kops / V-Tools (demandés sur SON clic, rendus quand il éteint) ; `power`, `notifications`, `contextMenus`
(usage étroit, justifié) ; aucun `key` ni `update_url` dans le manifeste.

### Ce que Julien fait, pas à pas — Chrome Web Store

Compte une heure la première fois, puis 1 à 3 jours d'examen (parfois 2 à 3 semaines pour une première extension qui
lit des cookies sur plusieurs sites). Le pas à pas complet, case par case, est `docs/web-store/LISEZMOI.md` ; en bref :

0. **Avant tout** (sinon refus presque sûr) :
   - demande à une session Claude « remplis editeur.js avec : nom, adresse, SIRET, téléphone… » (et `src/contact.js`) ;
     ouvre ensuite https://vrm.center/legal/extension.html : plus aucun « à compléter » ;
   - active la validation en deux étapes de ton compte Google (https://myaccount.google.com/security) ;
   - crée sur vrm.center un **compte de démonstration** (autre adresse à toi, accès d'essai, **aucune vraie donnée**).
1. Ouvre **https://chrome.google.com/webstore/devconsole** → accepte le contrat → **paye 5 $** (une seule fois).
   Onglet **Compte** : éditeur `VRM`, ton e-mail de contact (clique le lien reçu), **« Je suis un commerçant »**.
2. **+ Nouvel élément** → choisis `VRM-extension-webstore.zip` (téléchargé le jour même sur
   https://vrm.center/VRM-extension-webstore.zip — **jamais** `VRM-extension.zip`, la console le refuse).
3. Onglet **Fiche Play Store** : description, catégorie **Outils**, langue Français, images de
   `docs/web-store/images/` (icône `icone-128.png`, captures `capture-1` à `capture-5`, tuile `tuile-440x280.png`,
   facultatif `tuile-1400x560.png`) — textes dans `docs/web-store/fiche-fr.md` §1.
4. Onglet **Pratiques de confidentialité** : objectif unique, une phrase par autorisation (10), le tableau des sites,
   « Non, je n'utilise pas de code distant », les cases de données (✅ du tableau), les 3 certifications, URL
   `https://vrm.center/legal/extension.html` — tout dans `fiche-fr.md` §2.
5. Onglet **Instructions de test** : e-mail + mot de passe du compte de démonstration, puis le texte de `fiche-fr.md` §3.
6. Onglet **Distribution** : gratuit, **« Non répertoriée »**, toutes les régions.
7. **Envoyer pour examen**. Refusé ? Copie le message EXACT à une session Claude (le tableau ci-dessus donne la réponse
   ou le correctif). Accepté ? Donne l'adresse de la fiche à une session (elle la colle dans `EXTENSION_STORE_URL`), puis
   dans CHAQUE Chrome : supprime la copie installée à la main, installe depuis la fiche, reconnecte-toi une fois.

Les images de `docs/web-store/images/` (15 déc.) ont été refaites le 18 déc. pour comparer (`npm run build` puis
`node scripts/boutiques-visuels.cjs --sortie <dossier>`, aucune requête sortie) : identiques à l'œil, donc gardées. Si le
design de l'app change avant l'envoi (boutons refaits), une session relance la même commande avec
`--sortie docs/web-store/images` (et `--langue en`).

Images exigées par Google (toutes prêtes, tailles vérifiées) : icône **128 × 128** ; **1 à 5 captures 1280 × 800** (ou
640 × 400) ; **petite tuile 440 × 280** (obligatoire) ; tuile 1400 × 560 facultative.

---

## 3. Microsoft Edge Add-ons

**Même paquet que Chrome** (Edge est fait sur Chromium) : `VRM-extension-webstore.zip`, tel quel.

### Ce qui marche pareil

Chaque API que l'extension appelle (relevé du 18 déc. dans le code : `storage` local et session, `runtime`, `tabs` —
y compris `autoDiscardable` et `onReplaced` —, `scripting` — `executeScript` avec `world: 'MAIN'`,
`registerContentScripts` —, `alarms`, `cookies`, `downloads`, `notifications`, `contextMenus`, `power`, `permissions`
facultatives, `action.openPopup`, `windows`, `externally_connectable` / `onMessageExternal`) existe dans Edge sous le
même nom `chrome.*`. **Rien à changer dans le code.** Deux points à surveiller, sans correctif aujourd'hui :
- Edge a ses « onglets en veille » (sleeping tabs) en plus de l'économiseur de Chrome : l'onglet de travail est tenu
  par `autoDiscardable: false` — à confirmer sur une longue série dans Edge (si l'onglet s'endort quand même, ajouter
  vinted.fr à « Ne jamais mettre ces sites en veille » dans `edge://settings/system`).
- Une copie Edge-boutique a un **autre identifiant** que la copie Chrome : aucun souci (l'app apprend l'identifiant par
  le pont, rien n'est écrit en dur — vérifié par `audit-web-store` §F). Mais une seule copie par navigateur.

### Ce qui diffère de Chrome

| | Chrome Web Store | Edge Add-ons |
|---|---|---|
| compte | 5 $ une fois | **gratuit** (Partner Center) ; compte « individuel » vérifié par e-mail, compte « entreprise » vérifié par Microsoft (quelques jours) |
| examen | 1 à 3 jours, parfois 3 semaines | **jusqu'à 7 jours ouvrés** |
| visibilité « lien seulement » | « Non répertoriée » | **« Hidden »** |
| logo | icône 128 × 128 | **logo 300 × 300** (`docs/web-store/images/logo-300x300.png`) |
| captures | 1 à 5, 1280 × 800 | facultatives, 1280 × 800 ou 640 × 480 (les mêmes) |
| description | libre | **250 caractères au moins** (la nôtre en fait plus de 1 500) |
| mots-clés | — | « Search terms » : 7 au plus, 30 caractères chacun |
| notes au relecteur | « Instructions de test » | « Notes for certification » |
| mises à jour | console → Package | Partner Center → l'extension → **Packages → Replace** → Publish |

### Ce que Julien fait, pas à pas — Edge

Étape 0 identique à Chrome (editeur.js, contact.js, compte de démonstration).

1. Ouvre **https://partner.microsoft.com/dashboard/microsoftedge/** avec un compte Microsoft (en créer un si besoin,
   gratuit) → **« Register »** / « S'inscrire » au programme Microsoft Edge → compte **Individual** → nom d'éditeur
   `VRM`, ton e-mail de contact → valide l'e-mail reçu.
2. **Create new extension** → glisse `VRM-extension-webstore.zip` → **Continue**.
3. **Availability** : Visibility **« Hidden »** ; Markets : tous → Save.
4. **Properties** : Category **Productivity** ; Privacy policy : « Yes » + `https://vrm.center/legal/extension.html` ;
   Website `https://vrm.center` ; Support : ton e-mail de contact ; Mature content : non → Save.
5. **Privacy** (si la page le demande) : mêmes réponses que Chrome — objectif unique, justifications, « no remote code »,
   cases de données : `docs/boutiques/edge.md` §4.
6. **Store listings** → **Français** → Description (`edge.md` §5), logo `logo-300x300.png`, tuile `tuile-440x280.png`,
   captures `capture-1` à `capture-5` (`docs/web-store/images/`), Search terms : vinted · leboncoin · revendeur ·
   bordereau · colis · seconde main · vestiaire collective → Save.
7. **Publish** → colle le texte de `edge.md` §6 dans « Notes for certification » + l'e-mail et le mot de passe du compte
   de démonstration → **Publish**.
8. Accepté (e-mail « Your extension is in the Store ») : donne l'adresse de la fiche
   (`https://microsoftedge.microsoft.com/addons/detail/…`) à une session : elle la pose dans `LIENS_BOUTIQUES.edge`
   (`src/navigateursServis.js` ; `audit-paquets-boutiques` refuse un autre domaine). Puis `edge://extensions` : supprime
   la copie installée à la main, installe depuis la fiche, reconnecte-toi une fois.

---

## 4. Safari (Mac, iPhone, iPad)

### Ce que ça demande

Une extension Safari n'est pas un zip : c'est **une app** (Mac et/ou iPhone) qui contient l'extension.
1. Un **Mac** avec **Xcode** (gratuit).
2. `xcrun safari-web-extension-converter vinted-sync-extension/` fabrique le projet Xcode (app Mac + app iOS).
3. Un compte **Apple Developer Program : 99 $ par an**.
4. Signer, envoyer par Xcode à **App Store Connect**, fiche de l'App Store (captures iPhone ET Mac, politique, compte de
   démonstration), **examen d'Apple** (1 à quelques jours, souvent plusieurs allers-retours).
5. Chaque nouvelle version de l'extension = une nouvelle version de l'app, reconvertie, signée, réexaminée. Nos versions
   changent plusieurs fois par jour : impossible à suivre à ce rythme.

### Ce qui ne marche pas, ou autrement, dans Safari (lu dans le code le 18 déc.)

| ce que l'extension utilise | où | dans Safari |
|---|---|---|
| `chrome.downloads` (bordereau PDF reconnu au téléchargement, PDF et sauvegarde enregistrés) | `background.js` (`downloads.onCreated`, `downloads.download`) | **absent** : la reconnaissance du bordereau téléchargé et « Enregistrer le PDF » ne marchent pas (il faudrait ouvrir le PDF dans un onglet) |
| `chrome.power.requestKeepAwake` (ordinateur éveillé pendant les automatismes) | `background.js` | **absent** (appel protégé : rien ne casse, l'ordinateur peut s'endormir) |
| `chrome.notifications` (Vestiaire valide/refuse, compte en pause) | `background.js` | **absent** : aucune notification système |
| `chrome.tabs.update({ autoDiscardable })`, `tabs.onReplaced` (onglet de travail tenu) | `background.js` | non pris en charge ; appels protégés ; Safari peut décharger l'onglet de travail en pleine série |
| service worker de fond (`background.js`, 64 000 lignes) + `chrome.alarms` (relève toutes les 10–20 min, file de photos chaque minute) | `background.js` | le service worker est arrêté encore plus vite que dans Chrome ; **sur iPhone, rien ne tourne quand Safari n'est pas au premier plan** : ni relève périodique, ni automatisme, ni série de messages |
| `world: 'MAIN'` (manifeste : `inject.js`, `lbc-inject.js`, `vc-inject.js` ; `scripting.executeScript` dans `background.js` et `vrm-formulaire.js`) | manifeste, `background.js` | pris en charge seulement par les Safari récents — à vérifier sur la machine ; `content.js` pose aussi `inject.js` par une balise `<script>` du paquet (repli qui marche partout) ; les `executeScript` en monde de la page (republier, formulaires) n'ont pas de repli |
| `chrome.cookies` (session Vinted) | `background.js` | existe, mais Safari donne l'accès aux sites **un par un, sur accord de l'utilisateur** (« Autoriser sur ce site / toujours ») ; tant qu'il n'a pas accepté vinted.fr, rien n'est lu |
| `host_permissions` (17 sites) et `optional_host_permissions` (Kops, V-Tools) + `chrome.permissions.request` | manifeste, `background.js` | dans Safari, TOUS les sites sont de fait « facultatifs » : l'utilisateur doit les autoriser ; à expliquer dans l'app |
| `chrome.runtime.requestUpdateCheck`, `runtime.reload` (mise à jour) | `background.js` | sans objet : la mise à jour passe par l'App Store |
| `externally_connectable` / `runtime.onMessageExternal` (l'app vrm.center parle à l'extension) | manifeste, `bridge.js`, `background.js` | pris en charge par les Safari récents, à vérifier ; sinon seul le pont (`bridge.js`, script de contenu) passe — c'est déjà le chemin principal |
| `chrome.action.openPopup`, `contextMenus` sur l'icône | `background.js` | partiels (menu de l'icône absent sur iPhone) ; appels protégés |
| `minimum_chrome_version` | manifeste | ignoré |

Rien dans l'extension n'utilise `chrome.debugger`, `offscreen`, `sidePanel`, `declarativeNetRequest`, `webRequest` ni
`identity` (vérifié : aucun appel) — ces quatre-là, qui manquent ou diffèrent le plus dans Safari, ne sont pas un
problème ici.

### Le risque d'examen chez Apple

Les règles de l'App Store sont plus strictes que celles de Google sur deux points qui touchent VRM : une app qui
**se sert d'un service tiers** (Vinted, Leboncoin…) sans son autorisation peut être refusée, et une app **qui n'est
qu'un emballage** sans fonction propre aussi. Le refus est probable au premier envoi, et chaque correction = un nouvel
envoi.

### Franchement : est-ce que Safari vaut l'effort maintenant ? **Non.**

- **Pour toi** : sur iPhone, Orion charge déjà l'extension sans App Store (`VRM-Orion-dossier.zip`, mêmes API
  `chrome.*`) ; sur Mac, Chrome ou Edge suffisent. Safari ne t'apporte rien de plus.
- **Pour les autres vendeurs** : Safari sur iPhone ne ferait que LIRE quand Safari est ouvert (pas de relève de fond, pas
  d'automatisme, pas de bordereau téléchargé, pas de notification). Le cœur de VRM tourne sur l'ordinateur.
- **Le coût** : 99 $/an, un Mac + Xcode, un examen Apple incertain, et une reconversion + un examen à CHAQUE version
  (nous en sortons plusieurs par jour).
- **À reconsidérer** quand : (1) des clients le demandent vraiment, (2) les versions de l'extension se stabilisent
  (une par semaine), (3) Chrome et Edge sont acceptés (leurs refus éventuels sont les mêmes questions, en moins cher).
  Ce jour-là : une session prépare une version « Safari » qui se passe proprement des API absentes, puis toi, sur un
  Mac : `xcrun safari-web-extension-converter`, signature, App Store Connect.

---

## 5. Résumé des correctifs de code à confier à une session (aucun n'est fait ici)

1. **Consentement avant l'envoi des jetons Vinted** (risque n° 1) — le plus important avant l'envoi à Google.
2. Vérifier que l'écran qui lance une série de **messages aux favoris** montre le texte ET les destinataires et attend
   « Envoyer » (risque n° 2) ; sinon l'ajouter.
3. Si Google refuse `*.amazonaws.com` : mesurer le seau des bordereaux Vestiaire, puis restreindre (risque n° 3).
4. Si Google refuse la configuration distante : version boutique sans configuration distante (risque n° 4).
5. Facultatif : mesurer si `tabs` peut être retiré (risque n° 8).
Chaque correctif de l'extension monte la version, refait les zips, et relance `node scripts/audit-web-store.cjs`.
