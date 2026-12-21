# 20 déc. — Vestiaire : les « personnes intéressées » de la cloche, et une cloche qui se réapprend

Branche `claude/vc-capture-20dec`. Version d'extension : **à poser par le train** (rien de choisi ici).

Julien (20 déc. soir, ext. 5.720.0, sur vestiairecollective.com) : « les messages favoris, j'en ai pas du tout, ça capte
pas » ; « je pense que l'adresse n'est pas bonne » ; « ça s'appelle pas des favoris, c'est des messages des personnes
intéressées, c'est dans la cloche » ; « l'extension doit être intelligente et pouvoir s'adapter à tout type de situation ».

## 1. Mesuré dans sa base (lecture seule, projections, aucune valeur recopiée)

- **La capture des intéressés marche, et l'adresse est la bonne.** `vc_aimes` a été réécrit ce soir par la 5.720.0
  (23 h 03) : 4 articles, 21 personnes, la plus récente du 19 déc., 0 prévenue. `vc_recon` (la carte « capte tout » de
  la 5.720, vue ce soir) montre que la page demande toujours `apiv2…/notification-feed/v2` (et `notification-feed`),
  pages `/notifications/` et `/chat/` visitées.
- Les « intéressés » de Vestiaire SONT les cartes que VRM appelait « j'aime » : `custom_community`,
  `category=updates`, texte « … vient d’aimer votre pièce, envoyez lui un message ! », lien `productLink.mobile`
  « …buyerSellerChat&productId=…&channelId={acheteur}-{article}…Community_like_item… » (forme lue sur les copies brutes
  `vc_brut_*` du 2 nov. : 58 cartes). **Aucun champ `deeplink`** : le test `like_item` du code ne servait jamais, seul le
  mot « aimer » faisait passer la carte.
- Les 4 articles aimés SONT dans `vc_listings` (publiés, compte = celui de l'onglet). La mesure du 19 déc. (« 0 dans
  `vc_listings` », `2026-12-19-parite-sites.md`) comparait sans doute les clés `n{id}` du résumé aux identifiants : avec
  `value->>'produit'` on trouve 4 sur 4. Le tableau du panneau (onglet Vestiaire → Favoris) a donc de quoi montrer
  21 rangées ; le banc `vc-favoris-robot` le rend.
- Donc : rien n'était perdu à la capture ; ce qui manquait, c'est **le mot** (VRM disait « J'aime » / « Favoris », lui
  cherche « personnes intéressées » dans la cloche) et la **résistance au changement** d'adresse ou de forme.

## 2. Ce qui est construit

- `vc-inject.js` : une carte « intéressé » se reconnaît par sa **forme**, plus par l'adresse seule (`estCarteInteret`,
  `canalDeCarte`, `cartesDe`) : tableau de cartes (`data[]`, sinon `data.items`, `items`, `results`, `notifications`) ;
  identité `{acheteur}-{article}` (méta `chat`, sinon `channelId=` du lien) ; événement « communauté » ou lien `like_item` ;
  signal d'intérêt (lien `like_item`, ou « aimer / intéressé » en 5 langues). Un message (expéditeur, dernier message,
  `chat_message_*`) n'en est jamais un ; une autre carte « communauté » non plus. Une adresse inconnue part avec son
  modèle (`connue: false`, `offset` → `{offset}`).
- `background.js` `<cloche-vc-apprise>` : `apprendreClocheVc` ne garde que les cartes dont l'article est un article lu de
  CE compte ; aucune ⇒ **sosie** (`vc_cloche_sosie`), rien rangé, rien appris ; sinon l'adresse est rangée
  (`vrmVcClocheRecette`, ce navigateur) et « Relire la cloche » la relit (seul `{offset}` change, même budget de lecture).
  404/410/400/forme ⇒ adresse oubliée, `cloche-illisible`, le geste : « ouvre la cloche une fois ». 403/429/défi restent
  des pauses.
- Robot (`vrm-capte.js`) : « Lu, dans VRM : 3 personnes intéressées (+1) » ; avis en une ligne, une fois :
  « Vestiaire a changé sa cloche : adresse réapprise. » / « Cloche Vestiaire illisible : ouvre-la une fois. »
  (`robotAvis`, mêmes 2 min de vie que `robotLu`, coupé avec « dire ce que VRM capte »).
- Panneau : sur Vestiaire la page Favoris s'appelle **« Intéressés »** (`p_interesses`), titre « Vestiaire · Personnes
  intéressées » ; le résumé dit « N personnes intéressées ». Quoi de neuf `vc-interesses-cloche`.

## 3. Preuves

- `scripts/audit-vc-favoris-messages.cjs` **V18** (vrai `vc-inject.js` + `vc.js` + `background.js`) : SON cas (forme
  mesurée) rangé ; adresse renommée `notifications/feed/v3` + forme changée (`results[]`, `event_type`, `product_link`
  sans méta) reconnue, rangée, APPRISE, dite ; sosie (articles d'un autre vendeur) ni rangé ni appris ; « Relire » à
  l'adresse apprise ; 404 ⇒ oubliée, dite, aucune pause ; base sans identifiant de personne ni adresse. Arbre d'avant
  (`origin/main`) : **7 rouges** (SON cas reste vert : il marchait déjà). Mutations (`MUT=…`, toutes rouges) :
  clocheParAdresseSeule, canalSansLien, sosieAppris, recetteClocheIgnoree, reapprisMuet, illisibleMuet, illisibleGarde.
- `audit-favoris-sites` : mutation `touteCarte` recalée sur `estCarteInteret` (même règle : plus de signal exigé ⇒
  3 rouges). Deux mutations y étaient déjà « texte introuvable » sur `main` (pseudoSort, fondPlafond) : pas touchées.
- Banc `scripts/bancs/vc-favoris-robot.cjs` : W1 dit « personnes intéressées », W2 la page « Intéressés », W6 l'avis
  « adresse réapprise » dit une fois. W5 (Santé) était déjà rouge sur `main` (Santé déplacée) : pas touché.

## 4. Inventaire Vestiaire (sa base, 20 déc.)

| sorte | état | cause |
|---|---|---|
| intéressés (cloche) | capté (ce soir) | — |
| messages | capté (ce soir, 123 conversations par la cloche « messages ») | — |
| annonces | **pas relues depuis le 28 nov.** (5 lues, `complet:false`) | la page « Mes articles » pas rouverte ; `vc_format_inconnu_annonces` = 4 (forme d'une page non reconnue, jamais datée) |
| ventes | dernière lecture le 11 déc. | `vc_veille_sans_modele` = 8 : la veille n'a pas d'adresse apprise de « Mes ventes » sur cet appareil |
| bordereaux | 2 (`vc_label_*`, dernier le 11 déc.) | suit les ventes |
| achats | jamais (aucune ligne `vc_achats`) | pas su : aucun achat Vestiaire vu, ou page jamais ouverte |
| offres | dernière lecture le 28 nov. | page des offres pas rouverte |

## 5. Gestes de Julien (après installation de la version du train)

1. Sur vestiairecollective.com, ouvrir **la cloche** (les notifications) une fois : le robot dit « N personnes
   intéressées » ; l'onglet du panneau s'appelle « Intéressés ».
2. Ouvrir **Mes articles** puis **Mes ventes** une fois (annonces et ventes relues, la veille apprend son adresse).
