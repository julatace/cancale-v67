# 19 déc. 2026 — Parité des sites, d'abord les messages aux intéressés (Leboncoin, Vestiaire) · extension 5.711.0

Julien : « je veux que l'extension puisse tout faire sur les autres plateformes comme sur Vinted » ; puis, plus précis,
« les messages aux favoris sur Le Bon Coin, Vestiaire Collective, c'est ce que tu devais faire à la base » ; sur
Vestiaire « ça n'a jamais marché ; ça ne propose même pas de message à envoyer ; quand on sélectionne, ça ne propose
vraiment rien ». Sur Leboncoin (sa capture iPhone) : quand quelqu'un s'intéresse, Leboncoin OUVRE une conversation —
message gris « <pseudo> s'intéresse à votre annonce / Votre bien est toujours disponible ? Faites-le lui savoir. »
(« Message automatique Leboncoin »), puis la phrase toute prête de l'acheteur « Bonjour <vendeur>, votre annonce
m'intéresse ! Est-elle toujours disponible ? », puis « Faire une offre ».

Branche `claude/parite-sites-19dec` (a fusionné `claude/extension-simulee-19dec` puis `origin/main` 5.706).

## 1. Ce qui était cassé — mesuré sur la vraie base (lecture seule, scalaires, anonymisé)

**Vestiaire.** `vc_listings` : 5 articles (4 avec compte, 1 compte, dernière lecture le 28 nov.). `vc_aimes` : 4
produits aimés, **dont 0 dans `vc_listings`**. `listeVcFav` exige l'article du compte de l'onglet : chaque J'aime
tombait dans `sansArticle` — et le panneau ne rendait jamais `sansArticle` : il disait « Personne n'a encore aimé tes
articles ». Le message par défaut (`VCF_DEFAUT`) existait mais ne se voyait que sous « Réglages ». D'où « ne propose
rien ». La lecture passive des articles ne prenait que la page que Julien avait ouverte (48 premiers).

**Leboncoin.** `lbc_boite` : 0 ligne ; `lbc_fil_*` : 1 ligne (23 nov., 13 messages, aucun « s'intéresse »). Les
intéressés ne se lisaient que dans les FILS ouverts un par un ; la conversation ouverte par Leboncoin (jamais ouverte
par lui) n'existait donc pas pour VRM ; le texte proposé dans le panneau était vide.

## 2. Ce qui est construit (5.711.0)

**Vestiaire · J'aime (`vc-favoris-panneau.js`, `background.js`, `vc-inject.js`, `vc.js`).**
- Le MESSAGE PROPOSÉ est toujours à l'écran (comme les favoris Vinted) : texte éditable, « + N autres versions dans
  Réglages », l'APERÇU exact pour la personne choisie (« Pour amateur_0 : Bonjour amateur_0, merci d'avoir aimé … »),
  l'offre facultative en %. La confirmation montre le message exact qui partira. Un message modifié est enregistré
  (`vcFavReglages`) AVANT `vcFavEnvoyer` : c'est lui qui part.
- Les J'aime sans article sont DITS (« 2 j'aime portent sur des articles pas encore lus ») avec « Relire mes articles »
  (`vcFavAnnonces` ⇒ `lireAnnoncesVcFav`) : relit TOUTES les pages de « Mes articles » par l'adresse que la page a
  elle-même demandée (`derniereListeVc`, jamais une adresse devinée), en-têtes de la page, une page à la fois
  (`pariteUneLecture`), 1,2 à 3 s au hasard, budget de lecture (`compterLecture`), compte de l'onglet, 429/403 ⇒
  `poserPauseVc`, défi ⇒ arrêt. Pas de liste vue ⇒ aucune requête et le geste : « Ouvre « Mes articles » une fois ».
- Rythme 20 à 60 s au hasard (`VCF_ECART_S.normal`), « Plus prudent » 2 à 4 min ; 15/h, plafond d'actions,
  « envoyé » seulement relu — inchangés.

**Leboncoin · Message aux intéressés (`background.js` `<interet-lbc-signal>`, copie `src/interessesLbc.js`).**
- `signalInteretLbc` reconnaît le message système (« s'intéresse à votre annonce ») ET la phrase toute prête de
  l'acheteur (« votre annonce m'intéresse ») dans l'aperçu de la boîte (`lbc_boite`, 5.643) ; `interessesBoiteLbc`
  rend ces conversations (compte de l'onglet, annonce lue, aucune réponse de lui) ; `interessesTousLbc` = fils ∪ boîte
  (fils illisibles ⇒ `null`, rien ne part).
- « Relire mes messages » (`interessesLbc` + `relire`) ⇒ une lecture de la liste des conversations par la page
  (`lbcLecture(...'conversations')`, budget de lecture) puis `storeLbcBoite`.
- Le panneau ouvre seul l'annonce la plus récente qui a quelqu'un à qui écrire, coche ses personnes ; la rangée dit
  « S'intéresse à ton annonce » ; le message VRM par défaut est déjà écrit (`li_defaut`, 5 langues).
- Envoi : récapitulatif « 20 à 60 s au hasard », confirmé ; un à la fois dans SA conversation
  (`repondreLeboncoin`, `compteBoite` = compte de l'onglet pour une conversation jamais ouverte) ; revérifié avant
  chaque message (il a répondu entre-temps ⇒ sauté) ; après l'envoi la boîte est relue : « fait » seulement si
  l'aperçu est le message ; sinon « parti, pas vu dans ta liste » ou « parti, pas relu ». 403 ⇒ `vrmPauseLbcMsg`.

**Preuves.** `scripts/audit-lbc-interet.cjs` (18 verts, 7 mutations rouges ; rouge sur `origin/main`) ·
`scripts/audit-vc-favoris-messages.cjs` V17 (6 contrôles + 5 mutations ; 6 rouges sur `origin/main`) ·
bancs `scripts/bancs/panneau-vestiaire-jaime.cjs` J7 (74 verts, 1512/390 clair/sombre ; rouge avec
`BANC_EXT=<origin/main>`) et `scripts/bancs/panneau-lbc-interesses.cjs` (24 verts ; 18 rouges sur l'ancienne
extension). Captures regardées : message proposé visible avec son aperçu, confirmation avec le message exact.
Rythme 20–60 s reporté dans audit-lbc-vc-interesses, audit-favoris-agent-fond, audit-favoris-sites.

## 3. La matrice de parité (lue dans le code, 19 déc.)

Légende : ✔ fait (fonction) · ◐ partiel (ce qui manque) · ✘ manque · ⛔ impossible/refusé (raison).
« Avant » = `origin/main` 5.706 ; « Après » = cette branche, seulement là où ça change.

| geste | Vinted | Leboncoin | Vestiaire | eBay (API officielle) |
|---|---|---|---|---|
| Lire les annonces (complet, paginé) | ✔ dressing complet | ✔ `lireLbcAnnonces` (page « Mes annonces », par compte) | ◐ avant : la page ouverte seulement → **✔ après** `lireAnnoncesVcFav` (toutes les pages, sur son toucher) | ✔ `GetMyeBaySelling` |
| Ventes | ✔ | ✔ `extraireVentesLbc` / `rangerLbcVentes` | ✔ `veilleVentesVc` (5.590) | ✔ `GetOrders` |
| Achats | ✔ | ◐ pas de lecture dédiée des achats Leboncoin (pas su : aucune forme mesurée) | ✔ `rangerVcAchats` | ✔ `ebay-achats.js` |
| Messages (lire) | ✔ | ✔ boîte `storeLbcBoite` (5.643) + fils | ✔ (chat Vestiaire) | ✔ `GetMemberMessages` |
| Favoris / J'aime / observateurs (lire) | ✔ | ⛔ Leboncoin ne dit pas QUI a mis en favori → **remplacé par les intéressés** (conversation ouverte par Leboncoin) **✔ après** `interessesBoiteLbc` | ✔ cloche `lireClocheVcFav` | ✔ observateurs (automatismes) |
| Offres reçues (lire) | ✔ | ✔ `offresLbcPanneau` | ✔ `offresVcPanneau` | ✔ |
| Publier | ✔ | ✔ `publierPrepLbc` (fiche préparée) | ✔ `publierVestiaire` | ✔ `AddFixedPriceItem` |
| Modifier (prix, texte) | ✔ requêtes de la page | ◐ prix (`baisserPrixLbc`) ; texte : formulaire seulement | ◐ prix (`baisserPrixVestiaire`) ; texte : formulaire seulement | ✔ `ReviseFixedPriceItem` |
| Republier | ✔ 3 modes | ✔ `republierLbcLot` (5.665) | ✘ pas de republication Vestiaire (le site recrée une annonce en modération : non mesuré) | ✔ `RelistFixedPriceItem` |
| Masquer / pause | ✔ masquer | ✔ pause `pauseLbcPrix` / `noterPauseLbc` | ✘ (le site n'offre pas de pause vendeur mesurée) | ✔ quantité 0 / fin |
| Vendue ailleurs ⇒ retirée | ✔ masquée | ✔ pause (allumé par défaut) | ◐ avis seulement (`avisVenteAilleursVc`) | ✔ quantité 0 / fin |
| Supprimer (sur son clic) | ✔ | ✔ `supprimerLbcCarte` | ✔ `supprimerVcCarte` | ✔ `EndFixedPriceItem` |
| Répondre à un message | ✔ | ✔ `repondreLeboncoin` (geste appris de lui) | ✔ `repondreVestiaire` | ✔ `AddMemberMessageRTQ` |
| Message aux favoris / intéressés | ✔ | ✘ avant (fils seulement, texte vide) → **✔ après** (boîte, message proposé, relu) | ◐ avant (message caché, J'aime sans article muets) → **✔ après** | ✔ offre aux observateurs (éteinte par défaut) |
| Accepter / contre-offre / refuser | ✔ | ✔ `repondreOffreLbc` | ✔ `repondreOffreVestiaire` | ◐ seuil natif + contre-offre (§3 : jamais Accept/Decline par VRM) |
| Faire une offre à un intéressé | ✔ (offre Vinted réelle) | ✘ **pas su** : la requête/l'écran « Faire une offre » côté vendeur n'a jamais été vu | ✔ offre facultative (négociation Vestiaire) | ✔ |
| Bordereau | ✔ | ✔ `pdfBordereauLbc` | ✔ frise / bordereau (5.590) | ⛔ jamais acheté par VRM (§2.8) — l'étiquette d'eBay |
| Suivi transporteur | ✔ | ✔ (emails + suivi) | ✔ `urlSuiviVc` | ✔ |
| Robot (journal), bilan de lecture | ✔ | ✔ | ✔ `robotLu` | — (serveur) |
| Orion / iPhone | ✔ lecture | ✔ lecture | ✔ lecture | — (app) |

Refusés par Julien, rien fait : Depop, Grailed, Wallapop, Wethenew, StockX.

## 4. Impossible ou pas su — et pourquoi

- **Leboncoin « qui a mis en favori »** : le site ne le dit pas au vendeur. Les intéressés = les conversations.
- **Leboncoin « Faire une offre » côté vendeur** : forme jamais vue ⇒ pas construit (rien d'inventé). Pour le
  construire : Julien fait UNE offre à la main pendant que l'observateur des recettes tourne (5.650).
- **Le type du message système Leboncoin** n'a jamais été mesuré dans `/messages` : la détection lit l'APERÇU de la
  liste (le dernier message), ce qui est sûr tant que personne n'a répondu ; si le vendeur a répondu, la conversation
  n'est plus « à écrire » de toute façon.
- **Envoyer sur Leboncoin** passe par le geste appris (`vrmLbcUi.message`) : tant qu'il n'a pas répondu une fois à la
  main, le panneau dit « li_pas_appris » et « Leur écrire » reste éteint.
- **Vestiaire republier / pause** : pas de forme mesurée ; pas construit.

## 5. Les gestes de Julien, une fois

1. Installer l'extension **5.711.0** (remplacer le dossier, ⟳ dans chaque Chrome).
2. Vestiaire : ouvrir « Mes articles » une fois dans l'onglet, puis panneau → Favoris → « Relire mes articles ».
3. Leboncoin : répondre UNE fois à la main dans une conversation (le panneau apprend le geste), puis panneau →
   Annonces → « Relire mes messages ».
