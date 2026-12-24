# 24 déc. — Toutes les requêtes comme Vintex : plus aucun refus dû à la forme (ext. 5.804.0, `<lectures-page-regle>`)

Branche `claude/requetes-vintex-24dec`, partie de `claude/ventes-403-24dec` (5.803.0, sur le train ext 19). Elle prend **5.804.0**.
Aucune capacité nouvelle pour l'app (`EXT_CAPACITES` inchangé) : l'extension envoie les mêmes lectures, sous une autre forme.

## La demande de Julien
« La moindre restriction de la part de Vinted en termes de requêtes [non], parce qu'on doit lire tout comme Vintex. Tout doit
être parfait, tout est irréprochable. On ne doit pas subir de limites en fait. »

Sens retenu : VRM ne doit plus se faire refuser (401, 403, 404, 429) à cause de la FORME de ses requêtes. Les garde-fous ne
bougent pas : plafonds, pause sur tout 403/429, arrêt au captcha, compte de l'onglet, une requête à la fois.

## Mesuré (faits transmis, compteurs `diag` des `ext_appareil_*`, 5.790, plusieurs navigateurs)
`lecture_orders_sold_404` (beaucoup), `lecture_commandes_essai_sold_401` jusqu'à 35/jour, `…_purchased_401` environ 34,
`lecture_profil_echec` jusqu'à 48/jour, `lecture_dressing_echec_401` jusqu'à 38/jour, `lecture_dressing_echec_401_relais`,
`lecture_boite_route_inconnue` 6, `import_refuse_401` jusqu'à 69/jour, `import_refuse_404` jusqu'à 39/jour,
`suivi_relais_refuse_404`, `versement_*`.

## Les causes, prouvées dans le code (5.803.0)
| compteur | requête exacte | pourquoi refusée |
|---|---|---|
| `import_refuse_401` | `GET https://www.vinted.fr/api/v2/my_orders?type=…&per_page=100` par `vintedGet` | partie du **service worker**, `credentials: 'omit'`, `Authorization: Bearer <jeton rangé>`. Le jeton rangé d'un compte qui n'est pas celui de l'onglet n'est jamais renouvelé (`refreshIfActive` : compte actif seulement) ; il expire au bout de quelques heures ⇒ 401 à chaque passage. Le banc le reproduit (R3 sur 5.803 : 401). |
| `import_refuse_404`, `lecture_orders_*_404` | la même `my_orders`, et la moisson qui la demandait AVANT la liste (`toutesCommandes`, même en mode « vintex » de la 5.803) | route retirée par Vinted (404 depuis le 23 nov.). L'import ne regardait même pas la pause de 24 h posée après un 404. |
| `lecture_profil_echec`, `lecture_dressing_echec_401(_relais)` | `GET /api/v2/users/current`, `GET /api/v2/wardrobe/{id}/items?page&per_page=100` dans la page (série `moisson-de-visite`, ou `dressing-de-visite` par le relais) | partie de la page avec ses cookies : un 401 veut dire que la session de la page (`access_token_web`) a **expiré** et que la page ne l'a pas encore renouvelée (onglet resté derrière). La requête était refusée d'avance. Le relais (Orion) partait en plus avec `accept: application/json` (pas celui de la page) et sans `x-anon-id`. |
| `lecture_commandes_essai_*_401` | `api.vinted.fr/escrow-orders/…` | corrigé par la 5.803 (plus demandée par défaut). |
| (non compté) | toutes les autres lectures par `vintedGet` (détails de transaction, conversations, bordereaux, `journey_summary`, profils, notifications, `user_addresses` par `vintedSend`) et par `vintedGetCookie` (veille du mode ordinateur allumé, lecture publique sans onglet, repli `activeFetchActiveAccount`) | même forme « worker » que Vintex n'emploie jamais ; même 401 dès que le jeton rangé a expiré. |
| `lecture_boite_route_inconnue` | **aucune** : c'est le cas où rien ne part (ancienne boîte morte, rien d'appris) | pas un refus de Vinted. Le train 19 (`reapprendre`, boîte par curseur) la traite. |
| `suivi_relais_refuse_404` | `GET www.vinted.fr/api/v2/escrow_orders/{id}/shipment` (l'ancienne adresse, quand l'adresse de SA page n'est pas apprise) | la page de Vinted lit l'envoi ailleurs (`core.vinted.fr`, relevé du 8 déc.). Pas changé ici : voir « Reste ». |
| `versement_*` | détails par `lireParPage` (page), repli `vintedGet` | le repli était le worker au jeton ; il part maintenant de la page. |

## Vintex (ce que disent les relevés de l'Observateur, 7 et 8 déc.)
Vintex lit **tout depuis l'onglet vinted.fr** (contexte « onglet », cookies de la page, jeton de la page, `x-anon-id`, aucun
`Authorization`) : `users/current`, le dressing, la boîte (`api.vinted.fr/messaging/main/inbox`), `wallet/invoices/current`,
puis le détail de chaque commande (`www.vinted.fr/api/v2/transactions/{n°}`), toutes les 4 à 5 min. Il n'a jamais été vu
lire depuis un service worker ni avec un `Authorization`. Il a été vu demander `my_orders` et recevoir 404 (8 déc.), comme
VRM : rien à y gagner.

## La correction (5.804.0) — `<lectures-page-regle>`
1. **Toute lecture part de SA page** (`vrmLectureChemin` absent = `page`) : `vintedGet`, `vintedSend` (GET) et
   `vintedGetCookie` passent par `vintedPage` (onglet vinted.fr du compte, `executeScript` monde MAIN, cookies de la page,
   `accept: application/json, text/plain, */*`, jeton de la page — meta, puis sa config `CSRF_TOKEN`, puis celui du fond —,
   `x-anon-id` de SON cookie, aucun `Authorization`). Les notifications gardent les deux en-têtes de la page (`platform`,
   `x-next-app`, liste fermée). Sans onglet de CE compte : **rien ne part**, la raison est rendue (`sansPage`).
   Réserve : `vrmLectureChemin = 'jeton'` (l'ancien chemin), comme `vrmRepubChemin`/`vrmCmdChemin`. Navigateur sans monde
   MAIN (relais d'Orion) : l'ancien chemin, avec la garde du jeton ci-dessous.
2. **Session de page expirée ⇒ rien ne part** (`sessionPagePerimee` : le `exp` du cookie `access_token_web`, lu par
   `chrome.cookies` ; « pas su » ne bloque rien) : lectures de la page, moisson de visite, et les écritures de la page
   (favori, modification, republication, photo de message, vacances). Dit : « Ta session vinted.fr est à renouveler… Rien
   n'est parti. » (`lecture_session_perimee_*`). La page la renouvelle elle-même ; jamais un `auth/refresh` fabriqué (5.414).
   Aucune pause n'est posée : ce n'est pas un refus de Vinted.
3. **Réserve « jeton »** : un jeton rangé expiré ne part plus — relu dans le cookie du compte de l'onglet (`refreshIfActive`,
   aucune requête), sinon rien ne part (`lecture_session_perimee_jeton`).
4. **Plus de repli de la moisson par le worker** (`activeFetchActiveAccount`, `moisson_repli_fond_saute`).
5. **`my_orders` n'est plus demandée** (mode commandes « vintex », le défaut de la 5.803) : ni par la moisson, ni par
   l'import, ni par « relire mes ventes » (qui lit le détail de chaque vente). L'import marque ventes et achats
   `parBoite` (aucun chiffre lu inventé) ; l'app dit « Par tes messages » (`src/importDepart.js`). Réserve « liste » : l'import
   ne redemande plus `my_orders` pendant la pause de 24 h d'un 404.
6. **Les en-têtes de la page partout** : dressing d'abord par le relais (`accept` de la page), lecture publique (`accept`,
   `x-anon-id`), relais d'`inject.js` (`x-anon-id` de SA page).
7. **La cause se dit** : `lecture_profil_statut_{n}` (le statut du profil pas lu), `lecture_refus_401_page_session_fraiche|
   session_passu` (un 401 de la page, avec ce qu'on savait de la session). La pause sur tout 403/429 (12 nov.) et le
   `<frein-de-regle>` de la 5.803 sont inchangés.

## Ajouts du même jour (Julien : « vas-y fais ça si ça marche »)

### (1) Lecture guidée par les notifications — PAS FAITE, exprès (pas prouvé que ça marche)
Mesuré dans le dépôt (code et relevés de forme, `2026-10-24-liste-favoris.md`, `2026-10-26-favoris-lien-natif.md`) : un
élément de la cloche (`/inbox-notifications/v1/notifications`) porte `id` (texte), `body` (le TEXTE affiché, en français),
`link`, `user_id`, `updated_at`. **Aucun champ machine ne dit le type** (vente, message, offre, favori, avis). Le seul lien
mesuré est celui des favoris (`/items/{article}/want_it/new?offering_id=…`) ; la forme du lien d'une vente, d'une offre ou
d'un avis n'a jamais été relevée. Les MESSAGES ne passent pas par la cloche (ils vivent dans la boîte). Le type ne se
lirait donc que dans le texte (règle sur des mots, que §5 refuse pour une identité) et rien ne garantit que chaque
changement y soit. ⇒ la lecture guidée n'est pas livrée. Ce qui guide déjà les lectures, par identité : la BOÎTE (chaque
conversation modifiée porte son n° de transaction ; `commandesBoiteTick` ne lit que le détail de celles qui ont changé).
À refaire si l'Observateur relève des liens de cloche avec `transactions/{n°}` pour chaque sorte d'évènement.

### (2) Contrôle des lectures (`controlelectures`, capacité 5.804.0) — LIVRÉ
`controleLecturesTick` (alarme `vrm-relais`) : juste après l'installation ou la mise à jour (`onInstalled` install/update ⇒
`vrmControleDu`), puis une fois par jour, quand un onglet vinted.fr du compte est ouvert et INACTIF (pas l'onglet
regardé, ou fenêtre sans le focus) : profil, annonces (1re page), messages (l'adresse de la boîte), porte-monnaie, cloche
et le détail d'une commande connue sont lus UNE fois chacun, depuis la page (`vintedPage`), une à la fois, chacun dans le
budget de LECTURE (`gardeLecture` classe `controle`, sous la réserve de l'argent et des colis). Jamais pendant une pause
403/429, un captcha, la prudence, « Tout arrêter », une session de page expirée. Budget pris par d'autres ⇒ il reprend
au passage suivant là où il s'était arrêté (6 h au plus), sans refaire une lecture. Résultat rangé (`vrmControleLectures`) :
la fenêtre de l'extension (popup) dit « N lectures sur M marchent », chaque lecture et sa cause sous « Pourquoi ? »
(5 langues). Un échec entre dans `pl` (`noterPanneLecture`, seuil 1), une lecture revenue l'efface.
Preuves : `audit-requetes-vintex` R10–R10d (14 verts : 6/6, une requête par lecture depuis la page, une fois par jour,
5/6 avec la cloche en 404 ⇒ `controle_cloche` 404 dans `pl`, reprise sans doublon, rien sur onglet regardé / Tout arrêter /
pause / session expirée) ; mutations `controle-actif`, `controle-pl`, `controle-arret` rouges.

## Inventaire — chaque requête de l'extension vers Vinted
Origine : **page** = fonction injectée dans l'onglet vinted.fr (monde MAIN, ou relais d'`inject.js` sur Orion) ;
**worker** = service worker ; **xhr page** = XMLHttpRequest depuis la page. Toutes passent par `requeteVinted` (une à la fois,
pause, sas des favoris, robot, freins), sauf la capture passive (aucune requête).

### Lectures
Colonnes Vintex et Bleam : ce que disent les relevés de l'Observateur (Vintex : 7, 8 et 26 nov./déc. ; Bleam : 20, 21 et 26 nov.,
`2026-11-20-comme-bleam.md`, `2026-11-20-captcha-visible.md`, `historique-divers.md` « Rapport Bleam du 26 nov. »). « — » = pas de
relevé (rien n'est inventé).

| requête (hôte, route) | fonction | 5.803 : origine · en-têtes | 5.804 | Vintex | Bleam | verdict |
|---|---|---|---|---|---|---|
| www `/api/v2/users/current` | moisson (`pageActiveFetch`) | page · accept page, csrf page, anon | inchangé ; ne part pas si la session est expirée | page | — | **identique** à Vintex (le 401 d'avance supprimé) |
| www `/api/v2/wardrobe/{id}/items?page&per_page=100` | moisson | page · idem | idem | page ; `per_page` masqué | — (son « Dressing » : écran, pas de requête relevée) | identique (valeur de `per_page` : **inconnu**) |
| www `users/current`, `wardrobe` | dressing d'abord (relais Orion) | page · `accept: application/json`, sans anon | accept de la page ; anon posé par le relais | page | — | **corrigé** → identique |
| www `/api/v2/my_orders?type` | moisson, import, relire les ventes, `fetchAllOrders*` | page / worker Bearer | **ne part plus** (réserve « liste ») | demandée, 404 | — | remplacée par boîte + détail |
| api `/escrow-orders/api/v2/current-user/escrow-orders` | moisson (réserve « liste ») | page | ne part pas par défaut (5.803) | jamais vue | — | boîte + détail |
| api `/messaging/main/inbox` (ou l'adresse apprise) | moisson, `commandesBoiteTick`, veille, boîte pour l'app | page (moisson) ; worker Bearer/cookie (veille, app) | page partout | page | — | **corrigé** → identique |
| www `/api/v2/wallet/invoices/current` | moisson | page | inchangé | page | — | identique |
| www `/api/v2/transactions/{n°}` | `commandesBoiteTick`, versements, bordereaux, suivi, détails | page, ou worker Bearer (repli, bordereaux, suivi) | page partout | page | — (il ÉCRIT `transactions/{n°}/offers` depuis la page) | **corrigé** → identique |
| www `/api/v2/conversations/{id}` | boîte, versements, favoris, veille | page ou worker | page partout | (sa messagerie : api `/messaging/main/conversations/{uuid}`) | **page** (`GET /api/v2/conversations/{id}`, 26 nov.) | **corrigé** → identique à Bleam |
| api `/messaging/main/conversations/{uuid}` | favoris, messages | page | inchangé | page | — | identique |
| www `/inbox-notifications/v1/notifications` (la cloche) | séquence d'un favori (5.410.8) | page | inchangé | — | **page**, avant chaque favori (21 nov.) | identique à Bleam |
| www `/api/v2/notifications` (adresse apprise) | notifications | worker Bearer + `platform`, `x-next-app` | page + les deux mêmes en-têtes | — | — (lui : la cloche ci-dessus) | origine comme la page ; route **inconnu** |
| www `/api/v2/transactions/{n°}/shipment/journey_summary` | suivi des colis | worker Bearer | page | — | — | origine comme les deux ; route **inconnu** |
| www `/api/v2/escrow_orders/{id}/shipment` | suivi relais | worker Bearer (repli) | page | — (la page de Vinted : `core.vinted.fr/…`) | — | **différent** (hôte) — voir « Reste » |
| www `/api/v2/shipments/{id}/label_url`, `label_options` | bordereaux | worker Bearer | page | — | — | origine comme les deux ; route **inconnu** |
| www `/api/v2/users/{id}`, `/api/v2/user_feedbacks…`, `user_feedbacks/summary` | profils d'acheteurs, avis | worker Bearer | page | `user_feedbacks/summary` vu (page) | — | **corrigé** ; les autres : **inconnu** |
| www `/api/v2/user_addresses` | adresse d'envoi (`vintedSend` GET) | worker Bearer | page | — | — | origine comme les deux ; **inconnu** |
| www `/api/v2/wardrobe/{autre membre}/items` | lecture publique (`lecteurPublic`) | page · `accept: application/json` ; sans onglet : worker cookie | page · accept page, anon ; sans onglet : rien | — | — | **corrigé** (forme de la page) |
| www `/api/v2/authorization/check/phone_verification` | favoris (avant d'écrire) | page | inchangé | — | — | **inconnu** |
| www `/api/v2/item_upload/items/{id}`, `/api/v2/items/{id}`, `item_upload/attributes`, `item_upload/colors` | republication, modification | page | inchangé | page (7 déc.) | lit la page « Modifier » de l'ancienne (formulaire, 20 nov.) | identique à Vintex (le chemin par défaut, décision du 7 déc.) ; formulaire de Bleam en réserve (`vrmRepubChemin`) |
| www `/items/{id}` (page HTML) | photos d'une annonce (`vintedGetHtml`) | **worker, sans cookies** | inchangé | — | — | **différent / inconnu** — voir « Reste » |
| www (page publique) | `vintedGetCookie` sans onglet (repli) | worker cookie | rien ne part | — | — | aucun des deux ne lit sans onglet |

**Vintex et Bleam, entre eux, pour les lectures** : ils s'accordent sur la FORME — tout depuis l'onglet vinted.fr, cookies et
jeton de la page, aucun `Authorization`, jamais depuis un service worker. C'est la forme que la 5.804 donne à toutes les
lectures. Ils diffèrent sur la MESSAGERIE : Vintex la nouvelle (`api.vinted.fr/messaging/main/…`), Bleam l'ancienne
(`/api/v2/conversations…`). Pour les lectures, VRM lit les deux formes là où la page les sert (l'adresse apprise de SA page
d'abord, `routesadaptatives`) ; pour les écritures, il suit Vintex (jamais refusé depuis le 8 déc. ; les 400 de Bleam du 26 nov.
venaient de la vérification du téléphone). Aucun maquillage (isTrusted, CDP, empreinte) : refusé par Julien, rien de tel ici.

### Écritures (inchangées en 5.804, sauf la garde de session expirée)
| requête | fonction | origine | Vintex | verdict |
|---|---|---|---|---|
| POST api `/messaging/main/inquiries` | `vintedPageFavori` | xhr page, jeton de la page, anon | xhr page (8 déc.) | identique |
| POST www `/api/v2/transactions/{n°}/offers` | `vintedPageFavori` | xhr page | xhr page | identique |
| POST api `/messaging/main/conversations/{uuid}/replies` | `vintedPageFavori` (favoris, messages) | xhr page, corps de Vintex | xhr page | identique |
| PUT www `/api/v2/item_upload/items/{id}` (+ attributs) | `vintedPageModif` | page | page (7 déc.) | identique |
| POST `/api/v2/photos`, `item_upload/drafts`, `drafts/{id}/completion`, `items/{id}/delete` | `vintedPageRepub` | page | page (7 déc.) | identique |
| POST `/api/v2/photos` (message) | `vintedPagePhotoMsg` | page | pas de relevé | **inconnu** |
| vacances (profil) | `vintedPageVacances` | page | pas de relevé | **inconnu** |
| accepter/refuser une offre, envoi | `vrm-formulaire.js` (clics de la page) | interface | Vintex : requêtes | réserve des clics (décisions des 5 et 7 déc.) |

## Preuves
`scripts/audit-requetes-vintex.cjs` (vrai `background.js`, `_fond-vm.cjs`, valeurs factices ; le faux Vinted refuse comme le
vrai : `Authorization` au jeton expiré ⇒ 401, `my_orders` ⇒ 404, liste des commandes ⇒ 403) : **40 verts** (dont 14 du contrôle des lectures).
- Sur 5.803 (`origin/claude/ventes-403-24dec`) : **17 rouges**, dont la reproduction de l'incident de l'import (détail lu par
  le worker au jeton expiré ⇒ 401) et le repli de la moisson par le worker sans onglet.
- Mutations **11/11 rouges** : chemin, session, repli, myorders, import, perime, ecriture, anon, controle-actif, controle-pl, controle-arret.
- `_fond-vm.cjs` pose la réserve « jeton » sauf `__lecturesPage` : les audits d'avant jugent l'ancien chemin, inchangé.
  Il range aussi un contrôle du jour (sauf `__controle`) : le contrôle des lectures ne prend rien au budget des autres audits.
- Les 375 audits qui exécutent `background.js` relancés : 349 verts au premier passage (machine chargée), 14 de plus à la relance ; les 12 rouges
  restants sont rouges AUSSI sur 5.803 (`avis-negatif`, `garde-prix`, `notifs-extension-5565`, `pays-repub`, `prix-extension`,
  `reglages-auto-cache`, `robot-relie`, `robot-tout`, `vc-offres`, `lbcvc-optionnel` A5 — rouge avec le manifeste de la 5.803,
  il ne se voit que dans un dépôt git) ; `relecture-fond` et `tout-interface`, rouges par ce lot, corrigés et verts.
  Verts : coherence, extension-zip, extension-navigateurs, ventes-comme-vintex, favoris-requetes-vintex,
  modifier-annonce-vintex, routes-adaptatives, lecture-incrementale, config-distante.

## Reste (dit, pas deviné)
- **Pas de relevé Vintex** pour : `journey_summary`, `label_url`/`label_options`, `user_addresses`, `users/{id}`,
  `user_feedbacks` (liste), `notifications`, `phone_verification`, la photo d'un message, les vacances, la page HTML d'une
  annonce. Leur origine est maintenant celle de Vintex (la page) ; la route elle-même reste à comparer à l'Observateur.
- **`vintedGetHtml`** lit encore la page HTML d'une annonce depuis le worker, sans cookies (photos d'annonce). Aucun refus
  mesuré dans les compteurs transmis ; à remplacer quand l'Observateur dira comment Vintex obtient les photos.
- **Suivi relais** : sans adresse apprise de SA page, l'ancienne adresse `www…/escrow_orders/{id}/shipment` part (404 mesuré).
  La page de Vinted lit `core.vinted.fr` (relevé du 8 déc.) ; pas changé sans relevé de la réponse (forme jamais vue).
- **Session expirée** : VRM attend que la page la renouvelle (il touche l'onglet). Si l'onglet reste derrière des heures,
  rien n'est lu pendant ce temps — c'est dit, au lieu d'un 401.
- La date d'expiration du jeton est comparée à l'HORLOGE de l'ordinateur (marge 30 s) : une horloge très en avance
  ferait croire la session expirée (rien ne partirait, c'est dit). Non mesuré chez lui.
- Sans onglet vinted.fr du compte, plus aucune lecture de fond (comme Vintex). Les comptes qui ne sont pas dans l'onglet ne
  sont plus lus par leur jeton rangé (c'était la source des 401).

## Geste de Julien
Installer l'extension 5.804.0 quand elle sera servie (remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion :
`VRM-Orion-dossier.zip`). Après une journée : relire `lecture_session_perimee_*`, `lecture_refus_401_page_*`,
`lecture_profil_statut_*` dans `ext_appareil_*` (aucun `import_refuse_401` ni `lecture_orders_*_404` attendu).
