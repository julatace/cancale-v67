# 30 nov. 2026 — Accepter / refuser une offre Leboncoin depuis les messages (extension 5.466.0, `lbcaccepteroffre`)

## La demande (Julien, mot pour mot)

> « fait pareil pour leboncoin »

— après Vinted 5.463.0 (`2026-11-29-messages-accepter-offre.md`) : « c'est à l'extension d'aller appuyer sur accepter, elle
doit tout faire ».

## Ce qui existait (mesuré dans le code avant de toucher)

- Les offres Leboncoin sont CAPTÉES dans le fil depuis la 5.435 (`lbc-inject.js` `offreMsgLbc`, rangées dans
  `lbc_fil_{conv}.offres` : `{ id (n° du message), at, deMoi, c (centimes ou null), s (statut lu tel quel) }`), notifiées
  (push-capte) — mais **aucun geste** : ni bouton dans l'app, ni dans le panneau.
- Toutes les écritures Leboncoin passent par la PAGE depuis la 5.416 (`lbcinterface`) : `gesteLbcInterface` (onglet de
  travail, compte revérifié, `lbcGesteUI`) + `lbc-ecrire.js` (boutons APPRIS de SON geste à la main, « fait » seulement sur
  l'écriture VUE par `lbc-inject.js`).
- ⚠️ **Aucune offre Leboncoin n'a jamais été mesurée** (ni sa forme dans le fil, ni ses boutons, ni la requête d'acceptation).

## Ce qui est fait

### La règle (une seule, trois copies)
`src/offreLbc.js`, bloc `<offre-lbc-regle>` recopié tel quel dans `background.js` et `lbc-ecrire.js`
(`node scripts/audit-lbc-accepter-offre.cjs --recopie`, L12 vérifie qu'elles sont identiques) :
- `etatOffreLbc(s)` : `accept` ⇒ acceptée · `declin/refus/reject/cancel/annul…` ⇒ refusée · `expir/closed/…` ⇒ expirée ·
  `pending/waiting/attente/open/new…` ⇒ attente · **vide ⇒ attente** (l'écran revérifie) · **tout autre mot ⇒ inconnu ⇒ aucun
  bouton** (jamais deviné).
- `offreLbcEnAttente(offres)` : la DERNIÈRE offre du fil, de l'acheteur (`deMoi === false` ; « pas su » ≠ « de lui »), en
  attente, montant LU — sinon `null` ⇒ aucun bouton. Une contre-offre plus récente la remplace.

### L'extension (5.466.0)
- **`lbc-inject.js`** : `offreGesteLbc` — une écriture de la page est une réponse à une offre quand elle nomme une offre
  (chemin, clé ou valeur courte : offer / offre / proposal…) ET UN seul sens (accept · declin/refus/reject), et porte
  l'identité d'une conversation OU d'une offre vue dans CET onglet ; le texte d'un message n'est jamais lu pour ça (« j'accepte
  votre offre » écrit n'est pas un geste). ⇒ `lbcgestevu { quoi: 'offre', verbe, conv, offre }`. Les offres du fil partent
  aussi avec `lbcconvvue` et l'ordre `etat` (pour que la page sache CETTE offre au moment du clic).
- **`lbc-ecrire.js`** : apprend `offre-accepter` / `offre-refuser` de SES clics VRAIS (dans la conversation chargée, < 15 s
  avant l'envoi vu ; adresse `{conv}` obligatoire) ; refait : adresse ET page sur CETTE conversation, CETTE offre (n°) au
  montant vu à son toucher (`offre-changee` sinon), encore en attente (`offre-tranchee`), même pas déjà faite (< 2 min) ;
  étapes apprises une à une (chacune UN élément visible) ; **« vu » seulement si** la page a envoyé (2xx) la réponse à CETTE
  offre ET l'écran la montre (le 1er bouton appris parti ET « Offre acceptée / refusée » une fois de plus à l'écran — 5
  langues —, ou le fil rechargé qui la dit acceptée).
- **`background.js`** : `repondreOffreLbc` — gardes AVANT tout onglet : mémo par offre (déjà faite ⇒ « déjà » ; peut-être
  faite < 30 min ⇒ rien), verrou (une à la fois), frein 429/403, fil RELU en base (compte, annonce, offres) + règle commune,
  montant vu = montant du fil, **vendue ailleurs** (`lbc_a_retirer` publié par l'app, < 24 h ; pas su ⇒ refusé), **garde du
  prix à la main** (`gardePrixEcriture` mode main : sous SON plancher — prix mini, sinon achat + 10 %, par
  `vrm_lbc_liens` — ou chute suspecte ⇒ rien sans SA confirmation du chiffre exact `confirmeC`), onglet du compte de la
  conversation (`ongletLbcDuCompte`), sécurité du compte, interface apprise, plafond 50/h ; `gesteLbcInterface('offre', …)`
  exige le billet de la garde pour accepter. Issue : « fait » ⇔ 2xx vu ET `vu` à l'écran ; sinon « Pas sûr : regarde la
  conversation » (rien renvoyé) ; 403/429 ⇒ pause 30 min ; 4xx/5xx ⇒ dit. L'offre notée acceptée / refusée dans le fil.
  Le panneau : `offresLbcPanneau` (lecture), `lbcOffreCarte` (son « Oui »). La file : `distanceExecuter` → `lbcOffre`.
- **`vrm-badge.js`** (panneau sur leboncoin.fr) : « Offres Leboncoin · N » — montant, « −N % sous X € », « ton mini X € »,
  « Accepter » (confirmation « Accepter vend l’article à X € » ; sous le plancher « Oui, accepter à X € »), « Refuser » ;
  boutons éteints tant que le bouton n'est pas appris (la phrase dit le geste à faire une fois). Textes : `vrm-ui.js` (5 langues).
- `src/aDistance.js` (recopié) : `accepter` / `refuser` aussi pour Leboncoin — `{ conv, offre, prix, confirmeC? }`, clé
  `leboncoin:{compte}:accepter:{conv}:{offre}` ; accepter exige SA confirmation (`ADIST_CONFIRMER`).

### L'app
- `src/agir/peutAgir.js` : gestes Leboncoin `accepter` et `offre` (refuser), capacité `lbcaccepteroffre` (5.466.0) — une
  extension plus ancienne ⇒ boutons éteints, la raison dit la version à installer.
- `src/agir/Agir.jsx` `GestesOffreLbc` : « Refuser » · « Accepter N € » ; feuille « **Accepter vend l’article à N €.** »,
  sous le plancher « C’est sous ton plancher (X €). » + « Oui, accepter à N € », « VRM ouvre la conversation sur Leboncoin,
  touche « Accepter » et vérifie qu’elle est acceptée. » ; suivi « VRM répond sur Leboncoin… » → « Fait : vu sur Leboncoin »
  / « Pas sûr : regarde la conversation sur Leboncoin ».
- `src/ecrans/MessagesLeboncoin.jsx` `FilLeboncoin` : la carte d'offre (la même `CarteOffre` que Vinted : 40 € ~~50 €~~,
  « −20 % », « 5 € sous ton mini ») ; une offre tranchée : « Offre acceptée / refusée / expirée », aucun bouton ; montant pas
  lu : « réponds sur Leboncoin ».
- **Pas de contre-offre** : l'interface de Leboncoin n'en a jamais été vue — rien n'est deviné.

## Preuves
- `node scripts/audit-lbc-accepter-offre.cjs` — **39 verts** sur le VRAI background.js + fausse page leboncoin.fr : L1
  (app et panneau : onglet de travail sur CETTE conversation, UN ordre, « fait », fil noté), L2 (envoyé sans preuve à
  l'écran ⇒ « Pas sûr », pas renvoyé ; rien envoyé ⇒ jamais « fait » ; 500 ⇒ dit), L3 (autre compte ⇒ attend ; onglet de
  travail autre compte ⇒ rien, place rendue), L4 (sous le plancher ⇒ rien sans SA confirmation ; avec ⇒ une fois ; autre
  chiffre ⇒ non), L5 (acceptée / refusée / expirée / statut inconnu / contre-offre plus récente / « de qui » pas su ⇒ aucun
  bouton, rien ne part), L6 (double toucher ⇒ une action ; même clé de file ; « déjà »), L7 (offre changée en base puis dans la
  page), L8 (vendue ailleurs ; liste absente ou > 24 h), L9 (vérification ⇒ arrêt), L10 (jamais appris ⇒ rien), L11
  (refuser), L12 (trois copies identiques). **Code d'avant** (`git archive origin/main`) : 25 rouges. `--prouve` : **8/8**
  mutations rouges (fait sans écran, montant ignoré, sans vendue ailleurs, sans garde du prix, sans mémo, sans verrou, statut
  inconnu = attente, sans compte).
- `scripts/bancs/lbc-interface.cjs` (VRAIS lbc-inject + lbc-relay + lbc-ecrire dans Chromium, faux leboncoin.fr) : **46
  verts**, dont O1–O9 : SON acceptation à la main apprise (« Accepter », « Confirmer », jamais le montant), l'ordre ⇒ la page
  accepte CETTE offre et l'écran le montre (« vu »), envoyé sans écran ⇒ pas vu, montant changé / déjà acceptée / autre
  compte ⇒ aucun clic, double ordre ⇒ une action, clic sans envoi ⇒ « pas vu », un MESSAGE « j'accepte votre offre » n'est pas
  une réponse. Sur les lbc-*.js d'avant (`git archive origin/main`) : 10 rouges. `MUT_FILTRE=^offre --prouve` : 4/4 mutations rouges
  (`MUT_FILTRE`, neuf : ne joue que ces mutations).
- `scripts/bancs/messages-lbc-offre.cjs` (la vraie app, 390 tactile et 1512, clair et sombre, extension 5.466.0 et 5.465.0) :
  la carte, la feuille, la commande déposée (une seule), l'ancienne extension éteinte, l'offre expirée sans bouton ; captures
  regardées.
- Audits relancés : `audit-*offre*`, `audit-*lbc*`, `audit-actions-app`, `audit-coherence`, `audit-extension-zip`,
  `audit-traduction`, `audit-quoi-de-neuf`, `audit-identite`, `audit-vocabulaire-article`, `audit-tout-interface`,
  `audit-a-distance`, `audit-garde-prix`, `audit-agir-si-connecte`, `npm run build`.

## Ce qui est SUPPOSÉ sur le vrai leboncoin.fr (pas mesuré, 403 d'ici)
1. La réponse du fil porte l'offre sous une forme que `offreMsgLbc` reconnaît (type « offer », objet `offer`…), avec un
   montant dont l'unité est dans le nom de la clé ; sinon : pas de montant ⇒ « réponds sur Leboncoin », aucun bouton.
2. Le statut d'une offre contient un mot reconnu (pending / accepted / declined / expired…) ; un autre mot ⇒ aucun bouton.
3. Accepter fait partir une écriture (fetch/XHR, méthode ≠ GET) dont le chemin ou le corps nomme l'offre et le sens, et
   porte l'identifiant de la conversation ou du message de l'offre ; sinon : rien n'est appris (le bouton reste éteint au
   panneau, « pas appris » dans l'app).
4. Après acceptation, la page montre « Offre acceptée » (ou un texte voisin des 5 langues) OU recharge le fil avec le statut
   accepté, ET le bouton disparaît ; sinon : « Pas sûr : regarde la conversation » — jamais « fait » à tort.
5. L'adresse d'une conversation porte son identifiant (`/messages/id/{conv}` supposé, déjà la supposition de la 5.416).

## Limites
- Tant que Julien n'a pas accepté (ou refusé) UNE offre à la main dans ce Chrome, les boutons restent éteints (le geste est
  dit). Les deux sens s'apprennent séparément.
- « Vendue ailleurs » repose sur la liste « à retirer de Leboncoin » que l'app publie : sans app ouverte depuis 24 h, accepter
  est refusé (« ouvre VRM pour qu'il la recalcule »).
- La garde du prix côté app se calcule avec le seuil par défaut ; si SON seuil diffère, l'extension tranche (suivi « confirme
  ce prix »).
- Pas de contre-offre Leboncoin (jamais vue).
- Le panneau sur leboncoin.fr (« Offres Leboncoin ») est prouvé par l'audit (son toucher `lbcOffreCarte`, L1b, L4d–e, L5d,
  L6) mais n'a pas de banc de capture à lui.
- Extension trop ancienne : la raison est dite sous « Refuser » ET sous « Accepter » (les deux gestes ont la même capacité).

## Gestes de Julien
1. Installer la 5.466.0.
2. Sur leboncoin.fr, dans ce Chrome, UNE fois : accepter une offre à la main (et, s'il le veut, en refuser une) — VRM apprend
   les boutons ; ensuite « Accepter » / « Refuser » dans VRM le font pour lui.
