# 28 déc. — Nos requêtes comparées à celles de l'autre outil, geste par geste (fiabilité seulement, ext. 5.818.0)

Julien : « On ne modifie pas, juste on améliore la fiabilité. » Le but : vérifier, étape par étape, que les requêtes de
l'extension sont celles que l'autre outil envoie sur vinted.fr (ordre, en-têtes, relectures, adresses, champs du corps,
attentes), et corriger seulement un écart qui touche la fiabilité. Aucun garde-fou touché.

## La source, et ce qu'elle vaut

- Le rapport transmis comme « Observateur du 14 déc. » est en fait **un rapport du 8 déc.** : `outil` « VRM Observateur
  2.1.0 », généré le 8 déc. à 12:58 UTC, 4 000 entrées de 12:28 à 12:58. C'est **le même rapport** que celui de
  `2026-12-08-requetes-vintex.md`. Les conclusions ci-dessous sont marquées « 14 déc. » à la demande, mais elles valent pour le
  8 déc. Le rapport du 26 déc. n'est pas dans ce conteneur : tout est à revérifier contre lui.
- La version 2.1.0 ne note **ni les en-têtes** (ajoutés en 2.2.0), **ni le contexte** (`ctx` : page, script d'une extension,
  fond). Elle ne sépare donc pas l'autre outil, VRM et la page de Vinted quand ils tournent dans le même onglet.
- Rien du rapport n'est recopié ici : seulement des formes (méthode, chemin sans identifiant, noms des champs, ordre, écarts).

## Qui a fait quoi dans ce rapport (attribution)

- **Les messages aux favoris** (onglets de travail) : 10 demandes `inquiries` ; 4 suites complètes avec offre et message.
  C'est l'autre outil (aucun clic dans la frise à ces moments, rythme régulier de 47 à 108 s entre deux personnes).
- **Les lectures en rafale** dans un autre onglet (`users/current` → `wardrobe/{id}/items` → `my_orders` 404 → `inbox` →
  `wallet/invoices/current`, toutes les 5 à 8 min) : **c'est la moisson de VRM 5.582 elle-même**. Même ordre, mêmes adresses
  que `background.js` de la 5.582 (vérifié dans le code de `4a803ddc40~1`), et l'une d'elles est la liste `escrow-orders`
  sur `www` qui répondait 404 : le défaut de VRM corrigé le 8 déc. L'autre outil ne la demandait pas.
  ⚠️ Donc la ligne du tableau du 8 déc. « l'autre outil lit `users/current`, le dressing, la boîte v2, le porte-monnaie » ne
  peut pas s'appuyer sur CE rapport : il y a probablement vu VRM. Elle reste peut-être vraie d'après la capture du 7 déc.,
  qui n'est pas ici.
- **Les lectures de conversation, de commande et de suivi** (`messaging/main/inbox`, `conversations/{uuid}`,
  `escrow-orders/{id}`, `core…/escrow_orders/{id}/shipment`, `offers/seller_options`, `mark_as_read`, `translation`) :
  la page de Vinted quand Julien ouvre ses messages (des clics sur les lignes de la boîte juste avant).
- L'autre outil interroge son serveur toutes les 2 min. Deux `user_favourites/toggle` tombent à la même seconde que deux de
  ces appels (« Boost favoris » : pas repris, décision du 26 déc.).
- Les `GET messaging/main/inbox` qui s'intercalent dans 3 des 4 suites de favoris viennent de la page de Vinted (temps réel).
  La 4e suite, dans un onglet sans la boîte ouverte, n'en a aucun : elles ne font pas partie de la suite de l'autre outil.

## Le tableau, geste par geste

« même » : même méthode, même hôte, même chemin, mêmes champs, même ordre. Les lignes de `background.js` sont celles du
commit de départ `5c9c93a777`.

### Message aux favoris avec offre (14 déc. = rapport du 8 déc.)

| étape | observé | VRM (`background.js`) | verdict |
|---|---|---|---|
| 1 | `POST api.<d>/messaging/main/inquiries {item_ids:[1], receiver_id}` XHR de la page | `corpsDemandeFavori` l. 26659, `vintedPageFavori` l. 36507 (XHR, jeton de la page) | même |
| 1b | réponse 201 = conversation neuve ; **200 = elle existait ⇒ conversation relue, puis plus rien** (6 cas sur 6) | 200 ⇒ « déjà contacté », rien ne part, sans relire (l. 36535) ; 201 ⇒ la suite | même issue (une lecture de moins) |
| 2 | +0,6 à 1,4 s : `GET api.<d>/messaging/main/conversations/{uuid}` sans paramètre | `pauseFavori('fil')` 0,6–1,0 s puis la même adresse (l. 36541–36556), 3 essais si pas encore servie | même ; attente un peu plus courte, rattrapée par les 3 essais |
| 3 | +1,8 à 3,8 s : `GET www/api/v2/transactions/{tx}` | `pauseFavori('transaction')` 2–4 s, même adresse (l. 36584–36585) | même |
| 4 | +0,5 à 1,8 s : `POST www/api/v2/transactions/{tx}/offers {offer:{currency, price « 45.0 »}}` | `pauseFavori('offre')` 0,3–0,6 s + vérifications, `corpsOffreFavori`/`prixOffrePage` (l. 36655–36658) | même corps ; attente plus courte (à confirmer, voir questions) |
| 5 | +0,15 à 0,8 s : `POST api.<d>/messaging/main/conversations/{uuid}/replies` | `pauseFavori('message')` 0,15–0,7 s, `corpsReplyFavori` (l. 36681) | même |
| 5b | corps de l'autre outil : `{content, is_personal_data_sharing_check_skipped}` (4/4) ; la page de Vinted ajoute `photo_temp_uuids: null` | `{content, is_personal_data_sharing_check_skipped, photo_temp_uuids: null}` depuis la 5.806 (rapport du 26 déc., 12 réponses de la page) | différent de l'autre outil, identique à la page ; les deux formes rendent 201 : pas un écart de fiabilité |
| 6 | après le message : rien (pas de relecture propre à l'outil) | la réponse de Vinted porte le message ⇒ « envoyé » ; sinon une relecture de la conversation | VRM vérifie en plus (« envoyé » seulement vu) |
| entre deux | 47 à 108 s | SON réglage, 20–60 s au hasard par défaut + temps d'écriture | réglage de Julien, pas changé |

En plus chez VRM (garde-fous, jamais vus chez l'autre outil) : `GET /api/v2/items/{id}` seulement en automatique quand
l'article n'a jamais été vu en vente (l. 36613), et les autres sources du prix quand la transaction ne le dit pas
(`prixFavoriVivant`, l. 26818). La page de Vinted appelle cette adresse elle-même (`2026-12-17-capte-tout.md`).

### Les autres gestes

| geste | observé le 14 déc. (= 8 déc.) | VRM | verdict |
|---|---|---|---|
| Republier | rien (aucun `item_upload`, `photos`, `delete`) | séquence de `2026-12-07-republier-vintex.md`, tenue par `audit-repub-requetes-vintex` | pas observé ici |
| Modifier une annonce | rien | séquence de `2026-12-07-modifier-annonce-vintex.md`, tenue par `audit-modifier-annonce-vintex` | pas observé ici |
| Accepter / refuser / contre-offre | rien de l'outil ; la page charge `core…/transactions/{tx}/offers/seller_options` en ouvrant une conversation | `PUT …/offer_requests/{oid}/accept|reject`, `POST …/offers` (rapport du 26 déc., gestes de Julien), fil relu avant et après (`offreParRequete`, l. 30408) | pas observé ici |
| Ventes, achats | rien de l'outil (voir l'attribution) ; « Mes commandes » de la page : `api.<d>/escrow-orders/…/current-user/escrow-orders?page&per_page&type&status` | la boîte puis le détail `transactions/{tx}` (5.803) ; la liste de la page captée en passant | même hôte que la page ; rien à comparer chez l'outil |
| Dressing | la page : `wardrobe/{id}/items?page&per_page&order` | relecture de la republication : `?page=1&per_page=20&order=relevance` (l. 29680) ; moisson : `per_page=100` (l. 19747, 19897) | valeur de `per_page` de l'outil inconnue (masquée) |
| Bordereaux | rien | `shipments/{id}/label_url` capté en passant | pas observé ici |
| Session | la page : `POST www/web/api/auth/refresh` (200) au chargement | 401 ⇒ l'onglet rechargé une fois, la page renouvelle elle-même (5.694, 5.817) | même effet |

## Conclusion

Aucun écart de fiabilité **prouvé** par ce rapport : chaque écriture de l'autre outil qu'il contient (demande, offre, message)
part chez VRM à la même adresse, par le même hôte, avec les mêmes champs, dans le même ordre. Seule exception : le corps
du message, qui a la forme de la page depuis le 26 déc. Les deux formes sont acceptées. Aucun code n'a donc changé : changer
une attente ou un corps sans refus mesuré serait une modification, pas une amélioration de la fiabilité.

Audits rejoués, verts sur `5c9c93a777` : `audit-favoris-requetes-vintex` (83), `audit-repub-requetes-vintex` (49),
`audit-modifier-annonce-vintex` (28), `audit-table-vintex` (5), `audit-ventes-comme-vintex` (19),
`audit-commandes-nouvelle-liste` (40), `audit-messagerie-vintex` (9), `audit-observateur-recettes` (38).

## Questions que seul le code de l'outil (ou le rapport du 26 déc.) tranchera

1. Le corps du message aux favoris : deux clés (l'outil le 8 déc.) ou trois avec `photo_temp_uuids: null` (la page) ?
   Le rapport du 26 déc. a-t-il vu des messages de l'**outil**, ou seulement des gestes de Julien ?
2. Les attentes **transaction → offre** (0,5–1,8 s le 8 déc., 0,3–0,6 s le 7 déc.) et **demande → conversation**
   (1,1–1,4 s après un 201) : fixes dans l'outil, ou au hasard ? Quelles bornes ?
3. Après une demande qui rend 200, l'outil relit la conversation : décide-t-il quelque chose de cette lecture (un
   message de lui ? de l'acheteur ?), ou s'arrête-t-il toujours ?
4. Lectures de fond de l'outil (ventes, achats, dressing, boîte) : lesquelles, et à quel rythme ? Ce rapport ne les montre
   pas (voir l'attribution) ; il faut un Observateur 2.2 ou plus récent, avec `ctx`, ou le code.
5. `per_page` de l'outil sur le dressing, et s'il passe `order`.
6. Republier, modifier, masquer, refuser une offre : rien dans ce rapport ; à reprendre sur le rapport du 26 déc. ou le code.


---

## Suite : les rapports du 26 et du 28 déc. (Observateur 2.3.0, en-têtes NOMMÉS, formes seules)

Rien de réel n'est recopié ici : méthodes, chemins (identifiants remplacés), NOMS d'en-têtes, NOMS des clés de corps, ordre, délais.

### Qui envoie quoi : les signatures d'en-têtes
| famille | en-têtes (noms) | qui |
|---|---|---|
| page Next de Vinted | `x-next-app`, `platform`, `locale`, `x-csrf-token`, `x-anon-id` | la page (son code) ; **et VRM depuis 5.806** (`commeLaPage`, `inject.js` l. 1973 : locale/platform/x-next-app ajoutés aux XHR `__vrm`) — impossible de les séparer par les en-têtes |
| « priority » | `locale`, `priority`, sans `x-next-app` | **l'autre outil** (26 déc. : favoris, republications, édition, offres) |
| lectures de la moisson | `accept: application/json, text/plain, */*`, `x-csrf-token`, `x-anon-id` (+ `locale` ajouté sur www) | **VRM** (`dressingParLaPage`, l. 19856 ; `vintedPage`) |

Aucun appel à vrm.center ni à un domaine de l'autre outil dans les deux rapports (seulement des images servies par vrm.center, hors onglet, à partir de 21:33 le 27 déc.) ; aucun contexte `extension-fond`.

### 26 déc. (vinted.com, 17:03 → 18:19 UTC) : l'autre outil, geste par geste
| geste | ce qu'il envoie (observé) | VRM (`background.js`) | |
|---|---|---|---|
| favori + offre | inquiries (201) → +0,3–0,5 s GET conversation → +3–5 s GET transaction → +0,2–0,3 s POST `transactions/{id}/offers` `{offer:{currency,price}}` → +0,1–0,3 s POST replies `{content, is_personal_data_sharing_check_skipped, photo_temp_uuids:null}` ; favori suivant ~6–7 s après | même ordre, mêmes corps (`corpsDemandeFavori` l. 26659, `corpsOffreFavori` l. 26660, `corpsReplyFavori` l. 26661 = 3 clés) ; `PAUSES_FAVORI` (l. 42979) dans les mêmes fourchettes ; 20–60 s entre deux favoris (SA décision, plus lent exprès) | même |
| republication (8 annonces) | GET `item_upload/items/{id}` → +0,1 s attributes `{attributes:[{code,value}]}` → photos une par une (`photo[file]`, `photo[temp_uuid]`, `photo[type]`, 1 à 5 s d'écart) → +1–5 s drafts → +0,13–0,34 s `items/{id}/delete` → annonce suivante ~10 s après | `ECRITURES_REPUB` (l. 29523), `PAUSES_REPUB_PAGE` (l. 29551) : même ordre (brouillon AVANT suppression), écarts de même ordre | même |
| mise en ligne | par lot, une toutes les ~2 min 45 à 3 min 15 : GET `item_upload/items/{brouillon}` puis aussitôt POST `drafts/{id}/completion` `{draft:{…, assigned_photos:[{id,orientation}]}}` ; dressing relu (page 1 et 2, `page`, `per_page`, `order`) ~1,6 s après la dernière | brouillon relu (`finRepubBrouillon`, `GET item_upload/items/{brouillon}`, l. 32085) puis completion (l. 29695) ; dressing relu `page=1&per_page=20&order=relevance` (l. 29680) ; espacement = SON délai | même |
| éditer | GET `item_upload/items/{id}` → PUT `item_upload/items/{id}` `{item:{…}}` → dressing relu (mêmes clés) | lu → attributs → relu → PUT → relu (`ECRITURES_MODIF`) | même |
| accepter / refuser | PUT `transactions/{id}/offer_requests/{id}/accept\|reject` sur **core.www** ET sur **www** (200 les deux) | même chemin (`ecritureOffrePermise` l. 26665), relatif à la page (www) | même |

### 28 déc. (27 déc. 20:14 → 28 déc. 10:12 UTC)
- **12 messages aux favoris sans offre**, tous en en-têtes « page Next » : inquiries (201) → GET conversation 1,1–1,7 s après → GET transaction 3,7–5,6 s → replies `{content, is_personal_data_sharing_check_skipped}` (**2 clés**, sans `photo_temp_uuids`). Deux rythmes : réponse ~14–16 s après la demande (20:43 → 21:01) et ~5–7 s (20:54, 21:03, 21:46–21:51). Le corps à 2 clés est celui du code de la PAGE (clics dans l'interface) ; VRM par requêtes en envoie 3 (comme l'autre outil le 26 déc.). **Les deux reçoivent 201 : ce n'est pas un écart de fiabilité** (question 1 tranchée).
- **La frontière** : rien ne la marque dans les en-têtes (VRM copie ceux de la page depuis 5.806). Les indices : les onglets de fond `/inbox` → `/session-refresh` ouverts puis fermés (21:16, puis ~toutes les heures de 01:50 à 07:39) = `renouvelerSessionPage` de VRM (l. 11549) ; les images vrm.center à partir de 21:33.
- **Les erreurs** (sur 10 000 entrées) :
  | nombre | quoi | qui |
  |---|---|---|
  | 413 × 401 | POST metrics-ingress `/v1/metrics` | la page de Vinted (ses mesures) |
  | 185 × 401 | abonnement temps réel (sse) | la page |
  | 77 × 403 | `sse…/messaging/real-time/subscribe` (en-têtes de la page) | la page |
  | 145 + 5 × 400 | POST `/web/api/auth/refresh` à partir de ~01:00 (session morte), surtout dans deux onglets vinted.fr | la page (son propre renouvellement ; VRM n'en fabrique aucun depuis 5.414, ses onglets de renouvellement ne font que charger une page) |
  | quelques 401 | users/current, wardrobe, invoices | VRM (moisson), session expirée |
  | **4 × 404** | `GET /api/v2/my_orders?type&page&per_page` (22:17, 23:54, 00:57, 04:37), en **XHR** avec la signature de `vintedPage` | **VRM : l'import du passé** (voir ci-dessous) |

### L'écart prouvé, et sa correction
`my_orders` répond 404 (adresse retirée par Vinted ; l'autre outil ne l'appelle jamais). Depuis 5.485, un 404 met la liste en pause 24 h (`commandesEnPause`, l. 3592) — lue par la moisson et les listes, **mais pas par l'import du passé** (`tickImport` → `vintedGet`, l. ~57718), seul appelant en XHR de la page qui ne la lisait pas. Sur le code d'avant, le banc mesure **12 requêtes en 404 en 4 h** et **aucun achat lu** : le type en 404 venait toujours en premier, l'import restait bloqué dessus.
Correction (rien d'ajouté, la règle de 5.485 appliquée à ce dernier appelant) : un type en pause n'est plus demandé par l'import, l'autre type continue (`enPause`, diag `import_commandes_en_pause`).
Banc : `scripts/audit-import-commandes-absentes.cjs` (vrai `background.js` par `_fond-vm.cjs`) — 6 verts ; **4 rouges sur le code d'avant** ; 3 mutations mordent.

### Questions 1–6, où en est-on
1. Corps de la réponse : 3 clés (outil par requêtes, 26 déc., = VRM) ou 2 (code de la page) — les deux 201. **Tranchée, rien à changer.**
2. Attentes : favoris et republication dans les mêmes fourchettes (tableaux ci-dessus). **Tranchée.**
3. Demande déjà existante (200) : aucun cas dans les deux rapports (32 + 12 demandes, toutes 201). **Ouverte.**
4. Lectures de fond : l'autre outil lit transaction, `escrow_orders/{id}/shipment`, `user_feedbacks/summary`, `offers/seller_options` à la demande ; jamais `my_orders`. VRM : l'écart `my_orders` corrigé ; le reste n'est pas un écart de fiabilité. **Tranchée.**
5. Dressing : mêmes clés (`page`, `per_page`, `order`) pour la relecture après un geste. **Tranchée.**
6. Republier / éditer : mêmes étapes et mêmes corps ; masquer et refuser une offre automatiquement n'apparaissent pas (seulement accept/reject à la main). **Tranchée pour republier et éditer ; ouverte pour masquer.**
