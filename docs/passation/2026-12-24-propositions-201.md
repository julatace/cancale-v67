# 24 déc. — Propositions 201 à 212 et 222 : les gardes des automatismes

Branche `claude/propositions-201-24dec` (partie de `claude/train-app-7-23dec`). Demande de Julien : « propose des améliorations, et
après tu fais tout ». Liste : `propositions-201-250.md` (P0 « éviter une erreur qu'on ne rattrape pas »). Cette session n'écrit
**rien** dans `vinted-sync-extension/` : ce qui doit vivre dans l'extension est **spécifié ici**, pour la prochaine session
« train extension ».

## Ce qui est fait (app et serveur)

| n° | quoi | où | preuve |
|---|---|---|---|
| 201 | une annonce **réservée** (`is_reserved` lu) ne se coche plus dans Annonces (deux écrans), raison dite ; l'aperçu des baisses l'écarte | `src/gardesAutomatismes.js`, `Comptabilite.jsx` (`annSelectionnables`), `AnnoncesEgalite.jsx` (`gardeArticle`), `automatisations/regle.js` (`baissesPrevues`) | `audit-gardes-automatismes` A, F9, G1-G2 |
| 202 | une annonce avec une **offre ouverte** ne se coche plus (republier, baisser, masquer…) — Messages publie `negos` dans `vrm_offres_sans_reponse` (une offre reste ouverte même s'il a écrit après), Annonces la relit (même vendeur, < 6 h, sinon « pas su » ⇒ SA sélection reste libre) | `src/offresSansReponse.js`, `gardesAutomatismes.js` `negociationsPubliees` | B1-B9 |
| 206 | allumer la **baisse par règle** sur un compte dont le **cycle** tourne est refusé (« Le cycle baisse déjà ce compte : éteins-le dans l'extension »), rien écrit ; éteindre jamais refusé | `automatisations/regle.js` `ecrireBascule`, `EcranAutomatismes.jsx` | D3-D6 |
| 211 | eBay : la baisse par règle saute une annonce qui a une **Best Offer active** (GetBestOffers, toutes les pages, au plus 5) ; offres pas lues ⇒ aucune baisse ce passage (`offres-pas-sues`) | `api/_lib/ebay-automatismes.js` | `audit-ebay-automatismes` U1-U2, mutations `offreattente`, `offrespassu` |
| 212 | **« Ne pas toucher »** sur la fiche (ordinateur et téléphone) : l'article sorti de tous les automatismes, par identité (N° par `cleNum`, annonces `site:id`) — jamais le titre ; protéger ne demande rien, rendre demande SA confirmation ; `vrm_ne_pas_toucher` dans SYNC_KEYS ; Annonces ne le coche plus ; l'aperçu des baisses l'écarte ; **eBay** (baisse, offre aux observateurs, contre-offre, remise en vente) le respecte, liste pas lue ⇒ aucun geste | `FichePaire.jsx`, `natif/ecrans/Fiche.jsx`, `App.jsx`, `ebay-automatismes.js` | F1-F9, G3-G5, U3-U4, mutation `npt` |

Les règles pures 204, 205, 207, 208, 209 sont écrites et exécutées (`gardesAutomatismes.js`, bloc `<gardes-auto-regle>`,
audit C et E) mais **ne servent qu'une fois recopiées dans l'extension** (ci-dessous).

## Spécification pour l'extension (prochain train)

Recopier le bloc `<gardes-auto-regle>` de `src/gardesAutomatismes.js` **tel quel** dans `background.js`, et ajouter à
`audit-gardes-automatismes.cjs` un `--recopie` (comme `audit-regles-auto`). Puis, sans retirer aucun garde-fou du §3 :

1. **201 — réservée** : `ouverteSurVinted`, `lireAnnonceRepub`, `regleBaisseTickUn`, le tour du cycle, `masquerAilleursTick`
   et la modification : l'annonce RELUE juste avant le geste porte `is_reserved === true` ⇒ rien, journal `reservee`. Une
   republication **ne supprime jamais** une annonce réservée.
2. **202 — négociation** (republication) : avant la suppression, `vintedPageRepub` lit les conversations de l'annonce (offre
   statut 10 ouverte, offre acceptée sans transaction payée, conversation d'achat de moins de 48 h) ; trouvée ⇒ la paire ne part
   pas, dite « Une offre attend ta réponse » ; lecture ratée ⇒ ne part pas non plus (« pas su »).
3. **203 — négociation** (baisse par règle, cycle) : même lecture, par `gaRaisonGeste({ auto: true, negociations })` : Set
   `vinted:id` ; pas lu ⇒ `negociation-pas-sue` ⇒ rien.
4. **204 — une acceptation par article** : dans `autoAccepterOffresUnPassage`, passer la liste des offres au-dessus du mini par
   `gaUneParArticle` ; seules `accepter` partent, `differer` attendent le passage suivant (l'article vendu, elles tombent).
5. **205 — lot** : `offresEnAttente` remplit `items` (les annonces de la transaction) ; `gaLotCouvert({ offreC, items, minsC })`
   ⇒ seul `ok` accepte ; `pas-su` et `sous` n'acceptent jamais (le refus sous le seuil reste permis : il ne vend rien).
   ⚠️ **À mesurer d'abord sur un vrai lot** (forme de la transaction : liste des articles) — rien ne se devine.
6. **206 — un moteur de prix** : `gaMoteursPrix(vinted_baisse_regle, vinted_bleam, uid).agit` décide qui agit ; l'autre est
   sauté (`conflit-moteur`) ; deux sans heure ⇒ aucun. Le panneau refuse d'allumer le cycle si la règle est allumée (même phrase).
7. **207 — délai entre deux gestes** : table `vrmDernierGesteAnnonce` dans `chrome.storage.local` (`{ 'vinted:id': ms }`),
   posée par chaque moteur automatique (baisse, cycle, offre aux favoris, masquage, modification, republication en série) ;
   `gaRaisonGeste({ derniers })` ⇒ `geste-recent` sous 6 h (`GA_DELAI_MEME_ANNONCE_MS`). SES clics ne sont pas bornés.
8. **208 — en édition** : `ANNONCES_ONGLETS` (l'annonce ouverte en édition dans un onglet) donne le Set `enEdition` à toutes les
   portes des moteurs ⇒ `en-edition`.
9. **209 — vacances posées sur Vinted** : `noterVacancesVues` (`is_on_holiday` LU sur le profil du compte) ⇒ `vacances: true`
   pour CE compte dans `porteDiscretion` / `compterActionUn` (aucun geste automatique) ; levé et relu ⇒ tout repart. Pas su ⇒
   rien conclu (ni pause ni reprise d'une pause existante).
10. **212 — « Ne pas toucher »** : lire `vrm_ne_pas_toucher` de la ligne `main` (comme `vinted_discretion`), la passer à
    `gaRaisonGeste({ nePasToucher })` dans chaque moteur (baisse, cycle, offres auto, contre-offres, offre aux favoris,
    republication en série) ; lecture ratée ⇒ aucun geste automatique. (eBay le fait déjà côté serveur.) ⚠️ Le seuil natif eBay
    (`BestOfferAutoAcceptPrice`, moteur E7) **n'est pas** encore retiré pour un article protégé : à décider avec Julien.

Monter `CODE_VERSION`, le manifeste, `EXT_ATTENDUE`, ajouter une capacité `gardesauto` dans `EXT_CAPACITES` (fonction
`gaRaisonGeste`), régénérer le zip.

## Ce qui n'est PAS fait, et pourquoi

- **210 — e-mail d'avertissement de Vinted ou d'eBay ⇒ pause** : **non fait**. Mesuré en lecture seule le 24 déc. : aucun
  e-mail d'avertissement de Vinted ni d'eBay (« activité inhabituelle », restriction, limite de vente) dans les 2 811 e-mails
  gardés (`email_inconnu_*`). Pire : les e-mails « de » `vinted@vinted.fr` qui parlent de « blocage du compte » sont **ses
  propres lettres** (« MISE EN DEMEURE… », 142 ; « Contestation formelle… », 22) renvoyées dans sa boîte — une règle écrite à
  l'aveugle sur le sujet mettrait tout en pause sur SES courriers. §2.3 et §6 : on ne reconnaît pas une forme jamais vue.
  Geste : le jour où un vrai avertissement arrive, il est gardé (`email_inconnu_*`, on ne jette aucun e-mail) — la session
  suivante le mesure, puis écrit la règle (sujet ET expéditeur `no-reply@vinted.fr` / `ebay@ebay.com`, jamais un courrier
  qu'il a envoyé) et la pause (`vinted_discretion` côté app, `pauseServeur` côté eBay).
- **222 — garde des offres refaite par le serveur** : **non fait**. La garde (`gardeOffres`) dépend de `chargerRetraitsMulti`
  (≈ 250 lignes de l'app : Leboncoin, eBay, Vestiaire, transactions Vinted, N° par clé, fusions de comptes) ; une copie
  partielle côté serveur dirait « complète » une liste qui ne l'est pas — exactement la double vente que la garde empêche. Et
  « rien n'a changé depuis » ne prouve rien quand l'ordinateur est éteint (aucune capture n'arrive : une vente eBay faite
  pendant ce temps serait invisible). Ce qu'il faut pour le faire sûrement : une copie **refabriquée par script** (§5) de
  `articlesVendusAilleurs` + des lectures du serveur (dont les commandes eBay lues **par l'API**, `ebay_tokens_vendu_direct`),
  un banc qui sert la vraie forme de chaque ligne, et un banc « une lecture ratée ⇒ garde incomplète ». Lot L, à part.
