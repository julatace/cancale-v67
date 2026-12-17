# 8 déc. 2026 — 403 des favoris, panne des ventes et achats, écran noir de la pause (ext. 5.583.0)

## Ce que Julien a vu
- Une série de favoris (2 personnes, offre) arrêtée à « Pause Vinted · 403 · Reprise 15:11 », 0 sur 2, l'écran noir sur toute
  sa boîte vinted.fr. Au même moment, Vintex envoyait sur le même compte.
- « l'extension pue la merde, tu vas reprendre la manière dont tu captes les infos » : ventes et achats figés depuis le 23 nov.

## Mesuré (base de production, lecture seule)
- `refus_vinted_3179807757_*` (13:56:18 UTC, 5.582.0) : **POST api.vinted.fr/messaging/main/inquiries**, origine `page`,
  réponse 403 JSON `{code: ACCESS_DENIED, message: "Access denied"}` — ni DataDome, ni Cloudflare, ni retry-after. En-têtes
  envoyés : accept, content-type, x-csrf-token, x-anon-id. **Jeton : « entete »**, celui que le fond avait gardé d'une requête
  passée ; la meta était absente et la config `CSRF_TOKEN` de la page n'était jamais lue (elle venait après).
- `panel_diag_capture` : `favori_req_envoye` 29, `vinted_frein_403_favori_POST_api_messaging_main_inquiries` 8,
  `favori_csrf_entete` 89, `cookie_jeton_rafraichi` 288 : le même chemin marche souvent, et échoue par moments — un jeton
  d'une session d'avant.
- Ventes et achats : `ext_appareil_*.diag` du jour, de 5.548 à 5.582 : `lecture_orders_*_404`,
  `lecture_commandes_nouvelle_ratee_sold_404`, `lecture_commandes_modele_absent_*`. L'observateur du 8 déc. :
  `www.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders` → **404** (12:45:51, 12:51:06) ;
  la même adresse sur **api.vinted.fr** → **200** pour la page « Mes commandes » de Vinted (12:41:25). Observateur 2.1
  (14:10) : l'onglet « Toutes » envoie `type` SANS `status` ; « Finalisées » et « Annulées » envoient `status`.

## Les causes
1. **403** : le jeton gardé par le fond passait AVANT celui que la page tient maintenant.
2. **Ventes et achats** : depuis la 5.533, la liste apprise de « Mes commandes » était rejouée par un chemin RELATIF depuis la
   page, donc sur `www.vinted.fr`, qui répond 404. La page de Vinted l'appelle sur `api.vinted.fr`.
3. **Écran noir** : pendant une pause posée par Vinted, l'écran plein restait posé alors que rien ne partait.

## La correction (5.583.0)
- `vintedPageFavori` (`<jeton-page-regle>`) : le jeton de la PAGE d'abord (meta, puis sa config `CSRF_TOKEN`), celui du fond
  en dernier (`favori_csrf_fond_perime` noté quand ils diffèrent) ; envoi par **XMLHttpRequest** depuis la page, cookies
  compris (`ty: xmlhttprequest` chez Vinted et Vintex) ; le message aux favoris a le corps EXACT de Vintex
  (`corpsReplyFavori` : `content`, `is_personal_data_sharing_check_skipped`). La moisson dans la page prend aussi le jeton de
  la page d'abord. La pause sur TOUT 403 reste.
- `pageActiveFetch` (`<hote-commandes-regle>`) : la liste est lue sur `https://api.vinted.{tld}` (`hoteApiCommandes`), « Toutes »
  (type sans statut) d'abord, jusqu'à la dernière page ; les filtres que SA page a envoyés seulement si « Toutes » ne rend rien.
  Aucun mot de statut deviné. Notés : `lecture_commandes_essai_{type}_{statut}`, `lecture_commandes_hote_api`.
- `vrm-action.js` (`<pause-note-regle>`) : pendant une pause Vinted, une petite note « ⏸ Pause Vinted · 403 · Reprise 15:11 »,
  la page rendue (« Afficher » rouvre l'écran pour cette pause).

## Vintex → VRM, appel par appel (vérifié par `scripts/audit-table-vintex.cjs`)

La colonne « VRM » porte, entre accents graves, un extrait EXACT de `background.js` ; l'audit exige qu'il y soit.

| Vintex (observateur du 8 déc.) | VRM 5.583 (extrait de background.js) | identique | raison ou correction |
|---|---|---|---|
| POST api.vinted.fr/messaging/main/inquiries {item_ids, receiver_id}, XHR de la page | `messaging/main/inquiries` | oui | jeton de la page d'abord, XHR (corrigé le 8 déc.) |
| GET api.vinted.fr/messaging/main/conversations/{uuid} | `adresseMessagerieVinted(acc.domain, uuid)` | oui | lecture par la page (fetch) : même hôte, même chemin |
| GET www.vinted.fr/api/v2/transactions/{id} | `/api/v2/transactions/${encodeURIComponent(tx)}` | oui | même hôte (www, 200 mesuré), même chemin |
| POST www.vinted.fr/api/v2/transactions/{id}/offers {offer:{currency, price}} | `/api/v2/transactions/${tx}/offers` | oui | XHR de la page, prix « 45.0 » |
| POST api.vinted.fr/messaging/main/conversations/{uuid}/replies {content, is_personal_data_sharing_check_skipped} | `function corpsReplyFavori(texte)` | oui | `photo_temp_uuids` retiré (corrigé le 8 déc.) |
| GET api.vinted.fr/messaging/main/inbox entre l'offre et le message | `conversations/${uuid}/replies` | non | VRM ne relit pas la boîte entre l'offre et le message (budget de lecture) ; la conversation est relue après l'envoi |
| GET www.vinted.fr/api/v2/users/current | `'/api/v2/users/current'` | oui | |
| GET www.vinted.fr/api/v2/wardrobe/{id}/items?page&per_page | `'/api/v2/wardrobe/' + pid + '/items?page=' + pg + '&per_page=100'` | oui | mêmes clés ; la valeur de per_page de Vintex n'est pas connue (masquée) |
| GET www.vinted.fr/api/v2/my_orders?type&page&per_page (404 chez Vintex aussi) | `'/api/v2/my_orders?type=' + type + '&page=' + pg + '&per_page=100'` | oui | 404 ⇒ pause de 24 h, puis la liste de « Mes commandes » |
| GET api.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders?page&per_page&type (« Toutes ») | `CH_CMD = '/escrow-orders/api/v2/current-user/escrow-orders'` | oui | hôte api.vinted.fr (corrigé le 8 déc. : www répondait 404) |
| GET www.vinted.fr/api/v2/inbox?page&per_page | `/api/v2/inbox?page=${page}&per_page=${parPage}` | oui | 16 déc. (5.676) : 404 depuis le 14 déc. ⇒ VRM lit l'adresse APPRISE des requêtes de la page (`adresseBoite`), jamais devinée ; la boîte vue chez Vintex (`api.vinted.fr/messaging/main/inbox`) est de celles qu'elle peut apprendre — `2026-12-16-boite-404.md` |
| GET www.vinted.fr/api/v2/wallet/invoices/current | `/api/v2/wallet/invoices/current` | oui | |
| GET www.vinted.fr/api/v2/user_feedbacks/summary?user_id | `user_feedbacks/summary` | oui | |
| GET core.vinted.fr/api/v2/escrow_orders/{tx}/shipment (page de Vinted) | `/api/v2/escrow_orders/${encodeURIComponent(oid)}/shipment` | non | VRM lit sur www.vinted.fr, qui répond (diag `suivi_vu_escrow`, `suivi_forme_escrow_reconnue`) ; pas changé sans une panne mesurée |

## Preuves
- `scripts/audit-favoris-requetes-vintex.cjs` V66–V69 (jeton de la page contre un jeton périmé gardé par le fond, XHR, hôtes et
  ordre, clés de corps exactes) : 83 verts ; sur 5.582 : V1b, V65, V66, V67, V69 rouges ; mutations `jeton-fond-dabord`,
  `photo-temp` rouges.
- `scripts/audit-commandes-nouvelle-liste.cjs` : le faux Vinted répond comme le vrai (www → 404, api → 200, « Toutes » sans
  statut → 200) ; 40 verts ; sur 5.582 : 18 rouges ; mutations `hote`, `devine` rouges.
- `scripts/bancs/ecran-fin-action.cjs` F5 : pause 403 ⇒ petite note, rien ne couvre la page (sombre et clair) ; rouge sur 5.582.

## Reste (branche suivante)
- Recopier tout l'ordre d'appels de Vintex (relire la boîte entre l'offre et le message) : pas fait, budget de lecture.
- La lecture du détail `escrow-orders/{tx}` comme source de l'état « payée, à envoyer » côté app : agent de l'app.
