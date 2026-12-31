# Fiche Chrome Web Store — VRM (extension 5.820.0) · FR + EN

> Préparé le 29 déc. 2026 contre la branche `claude/v18-extension-store-29dec` (SHA `7912d080a5`),
> manifeste `vinted-sync-extension/manifest.json` **5.820.0**. **Rien n'a été soumis, aucun compte créé.**
> Paquet à envoyer : `VRM-extension-webstore-5.820.0.zip` (dans ce dossier, fabriqué par
> `node scripts/paquet-web-store.cjs --sortie …` : `manifest.json` à la racine, 88 fichiers, 11 autorisations,
> 43 hôtes, `PAQUET_BOUTIQUE = true`, vérification « prêt pour le Chrome Web Store » verte).
> ⚠️ Le zip servi aujourd'hui dans `public/VRM-extension-webstore.zip` est encore la **5.818.0** : n'envoyer que la 5.820.0
> une fois la branche fusionnée (ou ce zip-ci).
> Les fiches longues du dépôt (`docs/web-store/fiche-fr.md`, `fiche-en.md`, `SOUMETTRE.md`) restent la référence ;
> ce fichier les reprend, les relit contre le manifeste 5.820.0 et dit ce qui cloche.

---

## 0. Ce qui cloche encore (à lire avant de soumettre)

| # | gravité | quoi | que faire |
|---|---|---|---|
| A | **à corriger dans le paquet** | Le **résumé** lu dans le paquet (`_locales/*/messages.json`, `description`) dit « Relie tes comptes Vinted, Leboncoin, eBay et Vestiaire Collective… », alors que la description dit « Leboncoin et Vestiaire Collective arrivent bientôt ». Résumé ≠ description = motif « description trompeuse ». | Poser les résumés du §1.2 dans `_locales/{fr,en,es,it,de}` ⇒ nouvelle version (5.821.0), zips refaits. |
| B | conseillé | Nom actuel `VRM — outil du revendeur` / `VRM — the reseller's toolkit` : **conforme** (pas de marque tierce en premier mot). Le nom proposé `VRM — gestion de revente` / `VRM — Resale Manager` est plus clair, mais le changer = toucher `_locales` (même train que A). | Facultatif ; à faire avec A, sinon garder l'actuel. |
| C | **politique de confidentialité** | `https://vrm.center/legal/extension.html` n'existe **qu'en français** ; l'e-mail de contact y est posé **par JavaScript** (`data-e="email"`) ; la phrase Limited Use n'est pas sous sa forme anglaise exacte ; les données des **acheteurs** (nom, adresse de livraison) déclarées dans la grille ne sont pas nommées sur cette page. | Voir §7 (liste des manques). |
| D | à vérifier | La page n'a pas pu être ouverte en ligne depuis cette session (vrm.center refusé par le réseau). | Julien l'ouvre lui-même (checklist, étape 1). |
| E | risque connu | Jetons de session Vinted envoyés au serveur (accord « Partager ta session ») et lecture serveur : déclaré, avec accord explicite. Conditions de Vinted : Vinted peut signaler la fiche. | Rien à changer pour l'envoi ; réponses types dans `docs/web-store/LISEZMOI.md`. |

---

## 1. Fiche (Store listing)

### 1.1 Nom (≤ 75 caractères, lu dans le paquet)

| | actuel (dans le paquet 5.820.0) | proposé (train suivant) |
|---|---|---|
| FR | `VRM — outil du revendeur` | `VRM — gestion de revente` (24 car.) |
| EN | `VRM — the reseller's toolkit` | `VRM — Resale Manager` (20 car.) |

Règle tenue : le premier mot est `VRM`, jamais « Vinted », « eBay », « Leboncoin » ou « Vestiaire ».

### 1.2 Résumé (≤ 132 caractères, lu dans le paquet)

Actuel (⚠️ point A) :
- FR (112) : `Relie tes comptes Vinted, Leboncoin, eBay et Vestiaire Collective à VRM : annonces, ventes, colis et bordereaux.`
- EN (115) : `Connect your Vinted, Leboncoin, eBay and Vestiaire Collective accounts to VRM: listings, sales, parcels and labels.`

Proposé (aligné sur « Vinted et eBay ouverts, Leboncoin et Vestiaire bientôt ») :
- FR (125) : `Relie tes comptes Vinted et eBay à VRM : annonces, ventes, colis et bordereaux, rangés au même endroit depuis ton navigateur.`
- EN (123) : `Connect your Vinted and eBay accounts to VRM: listings, sales, parcels and shipping labels in one place, from your browser.`

### 1.3 Description longue — Français

```text
VRM est l'outil de gestion des revendeurs de seconde main (https://vrm.center). Cette extension relie l'app VRM à tes propres comptes Vinted, depuis ton navigateur : tu n'as plus rien à recopier.

Pour qui : les vendeurs de seconde main qui tiennent un ou plusieurs comptes Vinted et veulent leurs ventes, leurs colis et leurs chiffres au même endroit.

Ce qu'elle fait pour toi
• Elle range dans ton espace VRM ce que Vinted affiche déjà sur ta propre activité quand tu les ouvres : annonces, ventes, achats, messages, offres, soldes, bordereaux.
• Elle récupère les bordereaux d'expédition de tes ventes, prêts à imprimer avec le numéro de rangement de l'article.
• Elle relève les codes de retrait de tes colis et leur statut chez le transporteur.
• Sur ton clic dans VRM : republier ou modifier une annonce Vinted, baisser ou remettre un prix, masquer ou afficher une annonce, poser le mode vacances, répondre à un message, accepter, refuser ou faire une offre, générer un bordereau.
• Seulement si tu les allumes dans VRM (éteintes par défaut) : accepter les offres Vinted au-dessus du prix minimum que tu as fixé, répondre aux offres par paliers sans jamais descendre sous ton plancher, baisser un prix selon TA règle après quelques jours sans vente, masquer sur Vinted une annonce dont la vente est prouvée sur un autre site.
• Aucun message ne part tout seul vers une autre personne dans cette version : un message (favoris, offre, réponse) part sur ton clic, après que tu as relu son texte et ses destinataires.
• Pour certains gestes (republier, remplir le formulaire d'une annonce), elle clique elle-même dans la page du site, à ta demande et sous tes yeux. Pendant qu'elle agit pour toi sur le site, un écran l'indique, avec « Tout arrêter ».
• Avec l'IA, si ton offre la comprend et que tu la demandes ou l'allumes : rédiger une annonce, proposer une réponse ou un message aux favoris, que tu relis avant de l'envoyer. D'abord l'IA intégrée à Chrome, sur ton appareil ; sinon l'IA en ligne de VRM, qui envoie à Google (API Gemini) la photo, l'annonce ou la conversation concernée.

Ses garde-fous
• Elle n'agit qu'au nom du compte connecté dans l'onglet, jamais d'un autre.
• Au plus 50 actions par heure et par compte (réglage par défaut), une requête à la fois ; elle s'arrête quand le site demande une pause, et net à la première vérification anti-robot.
• Elle ne lit jamais le mot de passe de tes comptes de revente ni ton historique de navigation.
• Ta session Vinted ne quitte ton navigateur que si tu l'acceptes (« Partager ta session »), et « Retirer l'accord » l'efface.
• Ce qu'elle lit va dans TON compte VRM ; l'IA en ligne, seulement si tu l'utilises, en envoie l'extrait utile à Google. Rien n'est vendu, rien ne sert à la publicité.

Il faut un compte VRM (vrm.center). Une offre gratuite permet d'utiliser l'extension sur un compte Vinted ; les offres payantes, ce qu'elles ouvrent et leurs prix sont sur https://vrm.center/tarifs. Vinted et eBay sont ouverts à tous ; Leboncoin et Vestiaire Collective arrivent bientôt. Détail de ce que l'extension lit et envoie : https://vrm.center/legal/extension.html

Les conditions de Vinted n'autorisent pas les outils externes sans son accord : Vinted peut limiter ou suspendre un compte. Tu allumes les automatismes toi-même et tu acceptes ce risque.

VRM est un outil indépendant, ni affilié ni approuvé par Vinted, eBay, Leboncoin ou Vestiaire Collective.
```

### 1.4 Description longue — English

```text
VRM is the management tool for second-hand resellers (https://vrm.center). This extension connects the VRM app to your own Vinted accounts, from your browser: nothing left to copy by hand.

Who it is for: second-hand sellers who run one or more Vinted accounts and want their sales, parcels and figures in one place.

What it does for you
• It files in your VRM space what Vinted already shows about your own activity when you open them: listings, sales, purchases, messages, offers, balances, shipping labels.
• It fetches the shipping labels of your sales, ready to print with the item's storage number.
• It reads the pickup codes of your parcels and their carrier status.
• On your click in VRM: repost or edit a Vinted listing, lower or restore a price, hide or show a listing, set holiday mode, reply to a message, accept, decline or make an offer, generate a shipping label.
• Only if you switch them on in VRM (off by default): accept Vinted offers above the minimum price you set, answer offers step by step without ever going below your floor, lower a price by YOUR rule after a few days without a sale, hide on Vinted a listing whose sale is proven on another site.
• In this version no message goes to another person on its own: a message (favourites, offer, reply) is sent on your click, after you have read its text and its recipients.
• For some actions (reposting, filling in a listing form), it clicks in the site's page itself, on your request and in front of you. While it acts for you on the site, a screen says so, with "Stop everything".
• With AI, if your plan includes it and you ask for it or switch it on: write a listing, suggest a reply or a message to people who favourite, which you read before sending. First Chrome's built-in AI, on your device; otherwise VRM's online AI, which sends Google (Gemini API) the photo, listing or conversation concerned.

Its safeguards
• It only acts for the account signed in to the tab, never another one.
• At most 50 actions per hour per account (default setting), one request at a time; it stops when the site asks for a pause, and at once at the first anti-bot check.
• It never reads the password of your reseller accounts nor your browsing history.
• Your Vinted session leaves your browser only if you agree ("Share your Vinted session with VRM?"), and "Withdraw consent" deletes it.
• What it reads goes to YOUR VRM account; the online AI, only if you use it, sends the useful extract to Google. Nothing is sold, nothing is used for advertising.

Vinted and eBay are open to everyone; Leboncoin and Vestiaire Collective are coming soon. A VRM account is required (vrm.center); a free plan lets you use the extension on one Vinted account, and the paid plans, what they include and their prices are at https://vrm.center/tarifs; the VRM app is in French for now. What the extension reads and sends: https://vrm.center/legal/extension.html

Vinted's terms do not allow external tools without its agreement: Vinted may restrict or suspend an account. You switch the automations on yourself and accept this risk.

VRM is an independent tool, not affiliated with nor endorsed by Vinted, eBay, Leboncoin or Vestiaire Collective.
```

(Seul ajout par rapport à `docs/web-store/fiche-*.md` : la ligne « Ta session Vinted ne quitte ton navigateur que si tu l'acceptes », qui dit sur la fiche ce que dit la justification de `cookies` — règle « fonction visible, décrite en évidence sur la fiche ET dans l'interface ». Si on l'ajoute, la recopier dans `docs/web-store/fiche-fr.md` / `fiche-en.md`, sinon `audit-web-store` / `SOUMETTRE.md` divergent.)

### 1.5 Catégorie
**Outils** (*Tools*) ; à défaut **Flux de travail et planification** (*Workflow & Planning*). Jamais « Shopping ».
Langue principale : Français ; ajouter Anglais. Contenu pour adultes : non. Site : `https://vrm.center` ;
assistance : `https://vrm.center/aide`.

### 1.6 Images (rendues pour ce dossier avec Playwright, données inventées, aucune requête sortie)
Dossier `images/` (le vrai `vrm-badge.js` du paquet 5.820.0, sur une page de dressing inventée, faux `chrome` qui
répond `boutique_exemple` / `vendeur@exemple.test`) :

| case de la console | FR | EN |
|---|---|---|
| Icône 128×128 | `icone-128.png` (= `vinted-sync-extension/icon-128.png`) | idem |
| Captures 1280×800, dans cet ordre | `capture-1-panneau-ventes.png`, `capture-2-panneau-accueil.png`, `capture-3-panneau-annonces.png` | `en-capture-1-…`, `en-capture-2-…`, `en-capture-3-…` |
| Petite tuile 440×280 (obligatoire) | `tuile-440x280.png` (« L'outil du revendeur. Vinted et eBay. ») | `en-tuile-440x280.png` |
| Tuile marquee 1400×560 (facultative) | `tuile-1400x560.png` | `en-tuile-1400x560.png` |
| Logo 300×300 (Edge) | `logo-300x300.png` | idem |

Captures de l'APP (journée, ventes, stock, annonces) : leur rendu n'a pas abouti ici en 15 min (machine chargée) ; celles
du 28 déc. en mode exemple sont dans `docs/web-store/images/capture-1…4-*.png` et peuvent s'ajouter (5 captures au plus).
Script de rendu : `rendre-captures-panneau.cjs` (copie de `scripts/boutiques-visuels.cjs` + onglets du panneau).

---

## 2. Objectif unique (Single purpose)

- **FR** : Relier les propres comptes de revente de l'utilisateur (Vinted et eBay ; Leboncoin et Vestiaire Collective
  seulement sur son autorisation facultative) à son espace VRM : ranger dans VRM son activité de vente lue sur ces
  sites, et exécuter sur ces comptes les actions de vente qu'il commande depuis VRM.
- **EN** : Connect the user's own reseller accounts (Vinted and eBay; Leboncoin and Vestiaire Collective only with their
  optional permission) to their VRM space: file in VRM their selling activity read on these sites, and carry out on
  these accounts the selling actions they order from VRM.

Tout ce que fait l'extension (lecture, bordereaux, suivi des colis, actions, IA de rédaction) sert ce seul objectif :
la gestion des ventes de SES comptes de revente.

---

## 3. Justification de chaque autorisation (11 — exactement celles du manifeste 5.820.0)

Usage vérifié dans le code (fichiers qui appellent l'API) ; la vérification `paquet-web-store.cjs` rougit si une
autorisation ne sert plus.

| autorisation | où dans le code | FR (à coller) | EN (to paste) |
|---|---|---|---|
| `cookies` | `background.js` | Lire les cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte Vinted est connecté et n'agir qu'au nom de celui-là ; ces jetons ne sont rangés dans l'espace VRM de l'utilisateur que s'il l'accepte (« Autoriser » dans l'extension ; sinon ils ne quittent pas le navigateur), pour exécuter les actions qu'il commande. Aucun autre cookie n'est lu. | Reads Vinted's session cookies (access_token_web, refresh_token_web, anon_id) to know which Vinted account is signed in and act only for that one; these tokens are stored in the user's VRM space only if they agree ("Allow" in the extension; otherwise they never leave the browser), to carry out the actions they order. No other cookie is read. |
| `storage` | `background.js`, `popup.js`, scripts de contenu | Garder l'état de l'extension entre deux réveils du service worker : session VRM, compteurs du plafond d'actions par heure, commandes en attente, dates des tâches. | Keeps the extension's state across service-worker restarts: VRM session, hourly action-cap counters, pending commands, task dates. |
| `unlimitedStorage` | (quota de `chrome.storage.local`) | Ne jamais perdre cet état parce que le stockage local de 10 Mo serait plein : une écriture refusée ferait oublier une pause ou un plafond de sécurité. Rien n'est envoyé ailleurs pour autant. | Never lose that state because the 10 MB local storage is full: a refused write would forget a safety pause or cap. Nothing extra is sent anywhere. |
| `alarms` | `background.js` | Relancer les tâches périodiques : relève des comptes (toutes les 10 à 20 minutes), photos en attente, renouvellement de la session VRM. | Restarts periodic tasks: reading the user's accounts (every 10–20 minutes), pending photos, VRM session renewal. |
| `scripting` | `background.js`, `vrm-pdf.js`, `vrm-panneau-charge.js`, `tiers-forme.js` | Exécuter, dans l'onglet Vinted, Leboncoin ou Vestiaire Collective déjà ouvert par l'utilisateur, les lectures et les actions qu'il commande, depuis la page elle-même. Seuls des fichiers et des fonctions du paquet sont exécutés. Leboncoin et Vestiaire : scripts enregistrés seulement une fois l'accès facultatif accordé, retirés s'il le reprend. | Runs, in the Vinted, Leboncoin or Vestiaire Collective tab the user already opened, the reads and actions they order, from the page itself. Only files and functions from the package are executed. Leboncoin and Vestiaire: scripts registered only once the optional access is granted, removed if withdrawn. |
| `tabs` | `background.js`, `popup.js`, `tiers.js`, `vrm-badge.js` | Retrouver l'onglet du site ou de VRM déjà ouvert (requête filtrée sur l'adresse), ouvrir la page utile quand l'utilisateur le demande, et dire à VRM quels sites de revente sont ouverts (oui ou non, sans leur adresse) ; l'adresse des onglets n'est ni gardée ni envoyée. | Finds the site or VRM tab already open (query filtered on URL), opens the page the user asks for, and tells VRM which reseller sites are open (yes or no, without their URL); tab URLs are never stored or sent. |
| `downloads` | `background.js` | Reconnaître le PDF d'un bordereau que l'utilisateur télécharge depuis Vinted, pour le ranger avec la vente, et enregistrer les fichiers qu'il demande (bordereaux PDF, sauvegarde de ses réglages) ; tout autre téléchargement est ignoré. | Recognises the shipping-label PDF the user downloads from Vinted, to file it with the sale, and saves files they ask for (label PDFs, settings backup); any other download is ignored. |
| `contextMenus` | `background.js` | Ajouter au clic droit sur l'icône de l'extension l'entrée « État de l'extension ». Aucun autre menu, aucune lecture de page. | Adds the "Extension status" entry to the extension icon's right-click menu. No other menu, no page reading. |
| `power` | `background.js` | Garder l'ordinateur éveillé (l'écran peut s'éteindre) seulement tant qu'une automatisation que l'utilisateur a allumée tourne et que son réglage « Garde l'ordinateur éveillé » est allumé ; relâché sinon. | Keeps the computer awake (the screen may turn off) only while an automation the user switched on is running and their "Keep the computer awake" setting is on; released otherwise. |
| `notifications` | `background.js` | Prévenir l'utilisateur d'un évènement sur SES comptes (une annonce Vestiaire Collective validée ou refusée, un compte mis en pause par sécurité) ; un clic ouvre VRM. Aucune publicité. | Notifies the user of an event on their own accounts (a Vestiaire Collective listing approved or rejected, an account paused for safety); a click opens VRM. No ads. |
| `offscreen` | `background.js`, `ia-hors-ecran.html/js` | Document invisible de l'extension pour utiliser le modèle de langue intégré à Chrome, sur l'appareil, pour rédiger une réponse à un acheteur si le vendeur l'a activé. Aucune page web chargée, rien envoyé à un fournisseur d'IA. | Invisible extension document to use Chrome's built-in on-device language model to draft a buyer reply when the seller enabled it. No web page loaded, nothing sent to an AI provider. |

Absents du manifeste (à dire si on le demande) : `activeTab`, `<all_urls>`, `debugger`, `webRequest`, `history`,
`identity`, `key`, `update_url`. CSP : `script-src 'self'; object-src 'self'`.

---

## 4. Justification de chaque hôte

### 4.1 `host_permissions` (26, accordés à l'installation)

| hôte(s) | FR | EN |
|---|---|---|
| `https://*.vinted.fr/*`, `*.vinted.com`, `*.vinted.it`, `*.vinted.de`, `*.vinted.be`, `*.vinted.nl`, `*.vinted.es`, `*.vinted.pt`, `*.vinted.at`, `*.vinted.lu`, `*.vinted.ie`, `*.vinted.fi`, `*.vinted.sk`, `*.vinted.lt`, `*.vinted.gr`, `*.vinted.hr` (16) | Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. Seuls les pays Vinted en euros (plus vinted.com) ; une autre monnaie n'est jamais lue ni convertie. Aussi les `matches` des scripts de contenu. | The user's own Vinted accounts: read their activity, carry out their actions. Only euro Vinted countries (plus vinted.com); another currency is never read or converted. Also the content-script `matches`. |
| `https://*.vinted.net/*` | Les photos de ses annonces Vinted (serveur d'images de Vinted), pour les joindre à la même annonce sur un autre site. | Photos of their Vinted listings (Vinted's image server), to attach them to the same listing on another site. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | Le seul stockage Amazon S3 où Vinted dépose ses bordereaux PDF ; l'extension télécharge celui d'une vente pour le ranger avec elle. Aucun autre stockage. | The single Amazon S3 bucket where Vinted stores its label PDFs; the extension downloads a sale's label to file it with the sale. No other bucket. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de données de VRM, où l'espace de l'utilisateur est rangé (Union européenne). | VRM's database, where the user's space is stored (EU). |
| `https://vrm.center/*` | L'app VRM qui commande l'extension (`bridge.js`, `oauth-retour.js`, `externally_connectable`) ; numéro de la dernière version ; configuration signée faite de DONNÉES seulement, lue au plus toutes les 6 heures. | The VRM app that drives the extension (`bridge.js`, `oauth-retour.js`, `externally_connectable`); latest version number; a signed configuration made of DATA only, read at most every 6 hours. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Lire le statut public des colis que l'utilisateur attend (n° de suivi), quand le serveur de VRM ne peut pas le lire ; 12 lectures par heure et par transporteur au plus. | Reads the public status of parcels the user is waiting for (tracking number) when VRM's server cannot; at most 12 reads per hour per carrier. |

### 4.2 Scripts de contenu hors `host_permissions` (comptent comme accès)

| hôte | FR | EN |
|---|---|---|
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (`transp-page.js`) | Sur une page de suivi ouverte par l'utilisateur, lire seulement l'adresse de la page (le n° de suivi), jamais son contenu. | On a tracking page the user opened, reads only the page URL (the tracking number), never its content. |

### 4.3 `optional_host_permissions` (17, demandés pendant un geste de l'utilisateur, `chrome.permissions.request`, rendus quand il éteint)

| hôte(s) | FR | EN |
|---|---|---|
| `https://*.leboncoin.fr/*` | Les comptes Leboncoin de l'utilisateur ; demandé seulement quand il touche « Autoriser » ; sans cet accès rien n'est lu ni fait. | The user's Leboncoin accounts; requested only when they tap "Allow"; without it nothing is read or done. |
| `https://*.vestiairecollective.com/*` | Ses comptes Vestiaire Collective : lire son activité, publier ou relire l'annonce qu'il dépose depuis VRM. | Their Vestiaire Collective accounts: read activity, publish or re-read the listing they post from VRM. |
| `https://*.amazonaws.com/*` | Demandé avec Vestiaire seulement : Vestiaire Collective sert le bordereau PDF d'une vente depuis un stockage Amazon dont il donne l'adresse ; l'extension ne télécharge que ce PDF (hôte vérifié dans `vc-inject.js`/`vc.js`). | Requested only together with Vestiaire: Vestiaire Collective serves a sale's label PDF from an Amazon bucket whose URL it provides; the extension downloads only that PDF (host checked in `vc-inject.js`/`vc.js`). |
| `https://*.ebay.fr/*`, `*.ebay.com`, `*.ebay.de`, `*.ebay.it`, `*.ebay.es` | Ses comptes eBay : préparer une annonce depuis VRM, récupérer l'étiquette déjà payée par l'acheteur (jamais un achat d'étiquette). | Their eBay accounts: prepare a listing from VRM, fetch the label already paid for by the buyer (never buys a label). |
| `https://i.ebayimg.com/*` | Seulement l'empreinte d'une photo publique de SES annonces eBay (sans cookie, image non gardée), pour reconnaître la même photo qu'une annonce Vinted. | Only a fingerprint of a public photo of their eBay listings (no cookie, image not kept), to recognise the same photo as a Vinted listing. |
| `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Seulement si l'utilisateur l'allume : lire, dans son propre espace sur l'outil d'achat qu'il utilise, ses achats et leurs n° de suivi pour les ranger dans VRM. Éteint ⇒ droit rendu à Chrome. | Only if the user turns it on: reads, in their own space on the purchasing tool they use, their purchases and tracking numbers to file them in VRM. Off ⇒ permission returned to Chrome. |

`web_accessible_resources` (`inject.js`, `lbc-inject.js`, `vc-inject.js`, `popup.html`, logos, police) : fichiers du
paquet que la page peut charger ; ils ne donnent aucun accès à ces sites.

---

## 5. Code distant (Remote code)

- **Réponse : « Non, je n'utilise pas de code distant »** / *"No, I am not using remote code."*
- Justification (si demandée), EN : *All logic ships in the package. Scripts injected into pages (`inject.js`,
  `lbc-inject.js`, `vc-inject.js`, `vrm-badge.js`) are package files loaded with `chrome.runtime.getURL`;
  `chrome.scripting` only runs package files and functions. What the extension fetches from vrm.center is data only
  (commands from a fixed allow-list, a signed configuration of field names/status translations, a shape-checked list
  of Vinted read URLs) and is never evaluated. No `eval`, `new Function`, dynamic `import()`, `importScripts`,
  string timers or remote `<script>`; CSP `script-src 'self'`.*
- FR : Tout le code est dans le paquet ; ce qui vient de vrm.center (commandes, configuration signée) est fait de
  données jugées par une liste blanche, jamais exécuté.

---

## 6. Utilisation des données (Data usage)

### 6.1 Cases « données collectées »

| catégorie | coche | ce que c'est (FR) | EN |
|---|---|---|---|
| Informations d'identification personnelle | ✅ | e-mail du compte VRM, pseudos des comptes de revente ; nom et adresse de livraison des acheteurs sur les commandes | VRM account e-mail, reseller usernames; buyers' name and shipping address on orders |
| Informations sur la santé | ❌ | — | — |
| Informations financières et de paiement | ✅ | montants des ventes et achats, soldes du porte-monnaie Vinted (jamais un numéro de carte) | sale and purchase amounts, Vinted wallet balances (never a card number) |
| Informations d'authentification | ✅ | jetons de session des comptes de revente (si accord), session VRM ; e-mail + mot de passe VRM tapés dans l'extension (envoyés une fois au service de connexion de VRM, jamais gardés) | reseller session tokens (with consent), VRM session; VRM e-mail + password typed in the extension (sent once to VRM sign-in, never stored) |
| Communications personnelles | ✅ | messages des conversations de vente | messages of sale conversations |
| Position | ❌ | — (l'adresse d'un point relais est celle d'un commerce) | — |
| Historique Web | ❌ | adresses d'onglets lues sur l'appareil, jamais gardées ni envoyées | tab URLs read on-device, never stored or sent |
| Activité de l'utilisateur | ✅ | réponses réseau des sites lues dans la page ; ni frappes ni clics enregistrés | site network responses read in the page; no keystrokes or clicks recorded |
| Contenu du site Web | ✅ | annonces, commandes, photos, bordereaux | listings, orders, photos, labels |

### 6.2 Les trois certifications (cocher les trois)
- Je ne vends ni ne transfère les données des utilisateurs à des tiers, en dehors des cas d'utilisation approuvés. /
  *I do not sell or transfer user data to third parties, outside of the approved use cases.*
- Je n'utilise ni ne transfère les données des utilisateurs à des fins sans rapport avec l'objectif unique. /
  *I do not use or transfer user data for purposes that are unrelated to my item's single purpose.*
- Je n'utilise ni ne transfère les données pour déterminer la solvabilité ou accorder un prêt. /
  *I do not use or transfer user data to determine creditworthiness or for lending purposes.*

(Sous-traitants qui reçoivent des données pour faire marcher le service, tous nommés sur la page de confidentialité :
Supabase (base, UE), Vercel (serveurs), Google LLC (API Gemini, seulement l'IA en ligne demandée ou allumée),
transporteurs (n° de suivi). Aucun usage publicitaire.)

### 6.3 Texte de certification « Limited Use » (à mettre sur la page de confidentialité)

- **EN (forme exacte attendue)** :
  > The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including
  > the Limited Use requirements. VRM collects, uses and transfers user data only to provide the single purpose
  > described above (connecting the user's own reseller accounts to their VRM space); it does not sell user data, use
  > it for advertising, profiling or creditworthiness, or let humans read it except with the user's consent, for
  > security, or to comply with the law.
- **FR** :
  > L'utilisation des informations reçues des API de Google respecte la politique relative aux données utilisateur du
  > Chrome Web Store, y compris les exigences d'utilisation limitée. VRM ne collecte, n'utilise et ne transmet les
  > données que pour son objectif unique (relier les propres comptes de revente de l'utilisateur à son espace VRM) ;
  > il ne les vend pas, ne s'en sert ni pour la publicité, ni pour le profilage, ni pour évaluer une solvabilité, et
  > personne ne les lit sauf à la demande de l'utilisateur, pour la sécurité ou pour respecter la loi.

---

## 7. Politique de confidentialité

- **URL à saisir** : `https://vrm.center/legal/extension.html` (fichier `public/legal/extension.html`, mis à jour le
  28 déc. 2026, 8 sections : en bref · sites · ce qu'elle lit · ce qu'elle envoie et à qui · ce qu'elle fait en ton nom ·
  appareil · arrêter · utilisation limitée). Politique générale : `https://vrm.center/legal/confidentialite.html`.
- Ce qui y est **juste** par rapport au manifeste 5.820.0 : la liste des sites (S3 exacts + `amazonaws.com` facultatif
  avec Vestiaire), les cookies lus, l'accord « Partager ta session » et son retrait, la lecture serveur (24/30 min,
  jamais pendant une pause ni une vérification anti-robot), Gemini nommé, la version boutique sans message automatique,
  « pas de code distant », §8 Utilisation limitée.

### Ce qui manque pour la boutique (à corriger sur la page, puis publier avant l'envoi)
1. **Version anglaise absente** : `public/legal/en/` (et `es`, `it`, `de`) n'a pas d'`extension.html` ; la fiche
   anglaise et l'examinateur pointent donc vers une page française. Ajouter `legal/en/extension.html` (et la lier dans
   la fiche EN), au moins.
2. **E-mail de contact posé par JavaScript** (`<span data-e="email">`, rempli par `editeur.js`) : sans JS (robot de
   Google, lecteur), « écris à  pour toute question » est vide. Écrire l'adresse en clair dans le HTML.
3. **Phrase Limited Use** : §8 existe en français, mais pas sous la forme anglaise exacte (« …will adhere to the Chrome
   Web Store User Data Policy, including the Limited Use requirements »). Ajouter le texte du §6.3 (EN + FR).
4. **Données des acheteurs** : la grille déclare « nom et adresse de livraison des acheteurs » (PII), mais
   `extension.html` §3 ne les nomme pas (seule `confidentialite.html` le dit). Ajouter une ligne « commandes : pseudo,
   nom et adresse de livraison de l'acheteur, pour préparer le colis ».
5. **Durée de conservation** : renvoyée à la politique générale ; la boutique la veut lisible depuis la page déclarée.
   Écrire en une ligne la durée des données de vente rangées et comment en demander la suppression (les jetons, les
   600 relevés et le journal IA 30 j sont déjà dits).
6. **En ligne non vérifiée** (réseau de la session) : Julien ouvre la page et vérifie nom de l'éditeur + e-mail visibles,
   aucun « à compléter ».
7. Cohérence : chaque case cochée au §6.1 doit se retrouver sur la page (après le point 4, c'est le cas) ; toute
   nouvelle donnée ⇒ page ET grille ensemble.

---

## 8. Instructions de test (pour l'examinateur, en anglais)

```text
Sign in at https://vrm.center with the demo account below (it holds no real data). Install the extension, then open vinted.fr while signed in to any Vinted seller account: the VRM logo card appears on the page and the VRM app lists that account's listings and sales. Every action on a site is started by the user from VRM; automations are off by default and capped (50 actions per hour, one request at a time, stop at the first captcha). In this Chrome Web Store build no message is ever sent to another person automatically. The extension acts only for the account signed in to the tab.
```
Précédé de l'identifiant et du mot de passe du compte de démonstration que Julien crée (jamais écrits dans le dépôt).

## 9. Distribution
Gratuit (l'abonnement se paie sur vrm.center) · visibilité **Non répertoriée** (décision du 15 déc.) · toutes les régions.
