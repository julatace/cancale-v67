# Fiche Firefox Add-ons (AMO) — FR et EN, prête à coller (24 déc. 2026, proposition 73)

> Complète `firefox.md` (formulaire champ par champ, checklist), sans le remplacer : `firefox.md` reste celui
> qu'`audit-paquets-boutiques.cjs` vérifie. Ici : les textes **à jour du lancement Vinted seul** (repris de
> `docs/web-store/fiche-fr.md` / `fiche-en.md`, 22 déc.), la version **anglaise** de la fiche, les notes au
> relecteur **en anglais** (les relecteurs de Mozilla lisent l'anglais), et ce que `firefox.md` ne disait pas
> (sites facultatifs, `pdf-lib.min.js`, configuration signée, API que Firefox n'a pas).
>
> Paquet : `node scripts/paquets-boutiques.cjs` → `dist/boutiques/VRM-<version>-firefox.zip`
> (24 déc. : `VRM-5.799.0-firefox.zip`, 3,3 Mo, 67 fichiers, `audit-paquets-boutiques.cjs` tout vert).
> Un seul envoi couvre **Firefox ordinateur, Firefox pour Android, et les navigateurs Android qui installent
> depuis AMO** (Samsung Internet n'installe PAS depuis AMO : voir « Samsung » en bas).

---

## A. Champs du formulaire

| champ | valeur |
|---|---|
| Distribution | « Sur ce site » (fiche publique, mises à jour automatiques) |
| Plateformes | ✅ Firefox ✅ Firefox pour Android |
| Code source à joindre ? | **Non** — voir §D (aucun outil de build ; la seule partie minifiée est `pdf-lib.min.js`, bibliothèque tierce non modifiée, référencée dans les notes) |
| Nom | FR : `VRM — outil du revendeur` · EN : `VRM — the reseller's toolkit` |
| Adresse (slug) | `vrm` |
| Catégories | AMO n'a pas de rayon « Productivité » : **« Boutiques et achats » (Shopping)** + **« Autres » (Other)**, comme `firefox.md`. ⚠️ La liste exacte s'affiche dans le formulaire. |
| Licence | « Tous droits réservés » |
| Politique de confidentialité | ✅ — coller le texte de https://vrm.center/legal/extension.html |
| Assistance | e-mail de `src/contact.js` · site https://vrm.center/aide |
| Nécessite un paiement | ✅ **cocher** : une offre gratuite existe, mais une partie des fonctions demande une offre payante ; le dire évite un rejet « fonctions payantes non annoncées ». |
| Expérimental | non |
| Captures | `docs/web-store/images/` (FR : `capture-*.png`, EN : `en-capture-*.png`, 1280 × 800) — les mêmes que Chrome |

AMO accepte une fiche par langue : remplir le français (langue par défaut, celle du paquet), puis
« Gérer les langues » → English → coller §C.

---

## B. Fiche en français

**Résumé** (≤ 250 caractères ; c'est la description du paquet) :

Relie tes comptes Vinted, Leboncoin et Vestiaire à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.

**Description** :

VRM est l'outil de gestion des revendeurs de seconde main (https://vrm.center). Cette extension relie l'app VRM à tes propres comptes Vinted, Leboncoin et Vestiaire Collective, depuis ton navigateur : tu n'as plus rien à recopier.

Pour qui : les vendeurs de seconde main qui tiennent un ou plusieurs comptes Vinted et veulent leurs ventes, leurs colis et leurs chiffres au même endroit.

Ce qu'elle fait pour toi
• Elle range dans ton espace VRM ce que Vinted affiche déjà sur ta propre activité quand tu l'ouvres : annonces, ventes, achats, messages, offres, soldes, bordereaux.
• Elle récupère les bordereaux d'expédition de tes ventes, prêts à imprimer avec le numéro de rangement de l'article.
• Elle relève les codes de retrait de tes colis et leur statut chez le transporteur.
• Sur ton clic dans VRM : republier ou modifier une annonce Vinted, baisser ou remettre un prix, masquer ou afficher une annonce, poser le mode vacances, répondre à un message, accepter, refuser ou faire une offre, générer un bordereau.
• Seulement si tu les allumes dans VRM (éteintes par défaut) : accepter les offres Vinted au-dessus du prix minimum que tu as fixé, répondre aux offres par paliers sans jamais descendre sous ton plancher, baisser un prix selon TA règle après quelques jours sans vente, envoyer ton message aux personnes qui mettent ton annonce en favori.
• Pendant qu'elle agit pour toi sur le site, un écran l'indique, avec « Tout arrêter ».

Ses garde-fous
• Elle n'agit qu'au nom du compte connecté dans l'onglet, jamais d'un autre.
• Au plus 50 actions par heure et par compte (réglage par défaut), une requête à la fois ; elle s'arrête quand le site demande une pause, et net à la première vérification anti-robot.
• Elle ne lit jamais le mot de passe de tes comptes de revente ni ton historique de navigation.
• Ce qu'elle lit part uniquement dans TON compte VRM. Rien n'est vendu, rien ne sert à la publicité.

Il faut un compte VRM (vrm.center). Une offre gratuite permet d'utiliser l'extension sur un compte Vinted ; les offres payantes et leurs prix sont sur https://vrm.center/tarifs. Leboncoin, Vestiaire Collective et eBay : bientôt. Ce que l'extension lit et envoie : https://vrm.center/legal/extension.html

Sur Firefox pour Android : la lecture de tes comptes et les gestes depuis VRM marchent ; les séries longues (republier, favoris) se lancent plutôt depuis un ordinateur.

VRM est un outil indépendant, ni affilié ni approuvé par Vinted, Leboncoin ou Vestiaire Collective.

---

## C. Listing in English

**Summary** (≤ 250 characters):

Connect your Vinted, Leboncoin and Vestiaire accounts to VRM: listings, sales, parcels and labels, from your browser.

**Description**:

VRM is the management tool for second-hand resellers (https://vrm.center). This extension connects the VRM app to your own Vinted, Leboncoin and Vestiaire Collective accounts, from your browser: nothing left to copy by hand.

Who it is for: second-hand sellers who run one or more Vinted accounts and want their sales, parcels and figures in one place.

What it does for you
• It files in your VRM space what Vinted already shows about your own activity when you open it: listings, sales, purchases, messages, offers, balances, shipping labels.
• It fetches the shipping labels of your sales, ready to print with the item's storage number.
• It reads the pickup codes of your parcels and their carrier status.
• On your click in VRM: repost or edit a Vinted listing, lower or restore a price, hide or show a listing, set holiday mode, reply to a message, accept, decline or make an offer, generate a shipping label.
• Only if you switch them on in VRM (off by default): accept Vinted offers above the minimum price you set, answer offers step by step without ever going below your floor, lower a price by YOUR rule after a few days without a sale, send your message to people who favourite your listing.
• While it acts for you on the site, a screen says so, with "Stop everything".

Its safeguards
• It only acts for the account signed in to the tab, never another one.
• At most 50 actions per hour per account (default setting), one request at a time; it stops when the site asks for a pause, and at once at the first anti-bot check.
• It never reads the password of your reseller accounts nor your browsing history.
• What it reads goes only to YOUR VRM account. Nothing is sold, nothing is used for advertising.

A VRM account is required (vrm.center). A free plan lets you use the extension on one Vinted account; paid plans and prices: https://vrm.center/tarifs. Leboncoin, Vestiaire Collective and eBay: coming soon. What the extension reads and sends: https://vrm.center/legal/extension.html

On Firefox for Android: reading your accounts and actions started from VRM work; long series (reposting, favourites) are better started from a computer.

VRM is an independent tool, not affiliated with nor endorsed by Vinted, Leboncoin or Vestiaire Collective.

---

## D. Notes for the reviewer (paste in English, « Notes to Reviewer »)

> Companion extension of the VRM service (https://vrm.center). It only works with a VRM account and with
> reseller accounts (Vinted; Leboncoin, Vestiaire Collective and eBay later) that belong to the user.
>
> **Source code.** No build step, no bundler, no transpiler: every file in the package is the source as
> written. The only minified file is `pdf-lib.min.js`, the official, unmodified `dist/pdf-lib.min.js` of
> **pdf-lib 1.17.1** (MIT) — https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js — used to merge shipping-label
> PDFs into one file; its licences are in `pdf-lib.LICENSE.txt`. The repository is public:
> https://github.com/julatace/cancale-v67 (folder `vinted-sync-extension/`; the Firefox package is produced
> by `node scripts/paquets-boutiques.cjs`, which only rewrites `manifest.json`, adds `compat-firefox.js`
> before each script and adds it to `popup.html`).
>
> **No remote code.** Scripts injected in pages (`inject.js`, `lbc-inject.js`, `vc-inject.js`,
> `vrm-badge.js`) are package files; `scripting.executeScript` only runs package files and functions. What the
> extension receives from vrm.center (user commands, a signed configuration read at most every 6 hours) is
> DATA (read paths, field names, status translations) checked against an allow-list, never evaluated.
>
> **Permissions**
> | permission | why |
> |---|---|
> | `cookies` | Read Vinted session cookies (access_token_web, refresh_token_web, anon_id) to know which Vinted account is signed in and act only on its behalf. No other cookie is read. |
> | `storage` | Keep the extension state between two wake-ups: VRM session, hourly action-cap counters, pending commands, task dates. |
> | `unlimitedStorage` | Never lose that state because local storage is full: a refused write would forget a safety pause or cap. Nothing is sent anywhere because of it. |
> | `alarms` | Periodic tasks: account reading (every 10 to 20 minutes), pending photos, VRM session renewal. |
> | `scripting` | Run, in the Vinted / Leboncoin / Vestiaire Collective tab the user already opened, the reads and actions they order, from the page itself (same origin, same cookies). |
> | `tabs` | Find the site or VRM tab already open and open the useful page when the user asks; tab addresses are neither kept nor sent. |
> | `downloads` | Recognise a shipping-label PDF the user downloads from Vinted, to file it with the sale; save the files the user asks for (labels, settings backup). Every other download is ignored. |
> | `contextMenus` | Two entries on the toolbar icon: "Connect to VRM" and "Extension status". |
> | `notifications` | Tell the user about an event on THEIR accounts (e.g. a listing approved or rejected, an account paused for safety). No advertising. |
> | `power` | Chrome only (keep the computer awake while an automation the user switched on is running). Firefox does not implement it: the call is guarded and does nothing. |
> | `offscreen` | Chrome only (on-device language model of Chrome). Firefox does not implement it: the call is guarded, the extension falls back to its fixed rules. |
>
> **Hosts**
> | host | why |
> |---|---|
> | `*.vinted.*` (fr, com, it, de, be, nl, es, pt, at, lu, ie, fi, sk, lt, gr, hr) | The user's Vinted accounts: read their own activity, carry out their actions. |
> | `*.vinted.net` | Photos of their Vinted listings (image server). |
> | `*.amazonaws.com` | Vinted / Vestiaire Collective serve shipping-label PDFs from Amazon S3. |
> | `*.leboncoin.fr`, `*.vestiairecollective.com` | The user's Leboncoin and Vestiaire Collective accounts. |
> | `www.mondialrelay.fr`, `www.mondialrelay.be`, `ws.chronopost.fr`, `carrier.vintedgo.com` | Public parcel status for the tracking numbers the user waits for, when the VRM server cannot read it; at most 12 reads per hour per carrier. |
> | `www.chronopost.fr/tracking-no-cms/*`, `vintedgo.com` (content scripts only) | Read only the address of a tracking page the user opened (the tracking number). |
> | `lgonxzrzjcqthjtbdpzo.supabase.co` | VRM's database (EU), where the user's own space is stored. |
> | `vrm.center` | The VRM app, which drives the extension; latest version number; signed data configuration. |
> | optional: `*.ebay.fr`, `*.ebay.com`, `i.ebayimg.com` | Requested only when the user clicks "Allow eBay": prepare a listing, fetch a label; photo fingerprint of THEIR listings. |
> | optional: `getkops.com`, `kops.gg`, `v-tools.com`, `souk.to` (and subdomains) | Requested only when the user switches it on: read, in their own space on the Vinted buying tool they use, their purchases and tracking numbers. Switched off ⇒ permission removed. |
>
> On Firefox, host permissions may be left ungranted by the user: the extension checks
> `permissions.contains`, stays silent, and its popup offers "Allow" (`permissions.request`, inside the
> user's click).
>
> **Data (`data_collection_permissions`)**: authenticationInfo, personallyIdentifyingInfo,
> personalCommunications, financialAndPaymentInfo, websiteContent, websiteActivity — all sent ONLY to the
> user's own VRM account; nothing sold or shared. Policy: https://vrm.center/legal/extension.html
>
> **How to test**: create an account at https://vrm.center (free plan), click the extension icon ("Open
> VRM" connects it), then open vinted.fr while signed in to a Vinted account: the VRM logo at the bottom
> right opens a card showing the connected VRM account, and the app lists that account's listings. Without
> a Vinted account signed in, nothing is read or sent. All actions on a site are started from VRM;
> automations are off by default.

---

## E. Ce qui manquerait côté code (pas touché ici : un autre train fait l'extension)

| # | quoi | effet aujourd'hui | geste proposé |
|---|---|---|---|
| E1 | `offscreen` et `power` sont dans le manifeste Firefox alors que Firefox ne les connaît pas | `web-ext lint` (et le validateur d'AMO) sortent un **avertissement** « permission inconnue » par clé — pas une erreur, pas bloquant ; l'appel est gardé dans `background.js` | retirer ces deux clés dans `manifesteFirefox` (`scripts/zip-extension.cjs`) et mettre à jour `audit-paquets-boutiques` (D) |
| E2 | `firefox.md` disait « code non minifié » et ne justifiait ni `pdf-lib.min.js`, ni les sites facultatifs (kops, v-tools, souk), ni la configuration signée | un relecteur peut demander la source ou rejeter pour « permissions non expliquées » | les notes §D ci-dessus le disent ; `audit-paquets-boutiques` §F ne lit pas `optional_host_permissions` : l'y ajouter |
| E3 | Firefox pour Android n'a ni `downloads`, ni `contextMenus`, ni (vraiment) `notifications` | appels gardés (`if (chrome.downloads && …)`, `try`) : pas de plantage lu dans le code, mais **jamais essayé sur un vrai téléphone** | un essai sur Firefox Android (installer depuis AMO en « non listé » d'abord) |
| E4 | Pas d'IA du navigateur sur Firefox (`LanguageModel` absent) | repli sur les règles, déjà prévu | rien |
| E5 | Le chargement réel dans Firefox n'a pas été vérifié le 24 déc. : ni Firefox ni `web-ext` sur la machine (consigne : ne rien installer de lourd) | vérifié : manifeste lisible, 44 fichiers référencés tous présents, 67 `.js` sans erreur de syntaxe, 5 `_locales` lisibles, audit du paquet vert | Julien : `about:debugging` → « Charger un module temporaire » → `manifest.json` du zip dézippé ; ou `npx web-ext lint -s <dossier>` sur un ordinateur |

## Samsung

Samsung Internet **n'installe pas** depuis addons.mozilla.org : il a son propre catalogue de modules, fermé
aux extensions tierces de ce type (à vérifier dans Samsung Internet → Modules au moment du dépôt). Sur un
Samsung, le chemin est **Firefox pour Android** (Play Store) + l'extension AMO — c'est ce que couvre la
proposition 73.
