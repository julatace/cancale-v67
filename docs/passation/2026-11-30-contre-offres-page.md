# 30 nov. 2026 — La contre-offre d'un toucher, trois sites, par la page (extension 5.472.0)

Capacités : `contreoffrepage` (Vinted) · `lbccontreoffre` (Leboncoin) · `vccontreoffre` (Vestiaire), toutes à la **5.472.0**.

## La demande

Après « Accepter » (Vinted 5.463.0, Leboncoin 5.466.0, Vestiaire 5.467.0) : la **contre-offre**, faite de la même façon sûre.
Règle de Julien, mot pour mot : « c'est à l'extension d'aller appuyer, elle doit tout faire ». Le montant est SON chiffre ;
la garde du prix s'applique (sous le plancher ⇒ confirmation du chiffre exact ; ×10 / ÷10 ⇒ bloqué ou confirmé).

## Ce qui existait (mesuré dans le code avant de toucher)

- **Vinted** : la contre-offre passait déjà par la page (`gesteAppParInterface` → `interfaceVinted('offre')` →
  `vrm-formulaire.js:offre` : « Faire une offre », le prix tapé, « Proposer », preuve « le prix apparaît une fois de plus
  dans le fil »), avec la garde du prix. **Mais pas au niveau d'« Accepter »** : l'app n'envoyait ni l'offre reçue (`oid`),
  ni son prix vu, ni l'article ⇒ (1) aucun « l'offre a changé », aucune vérification que CETTE offre attend encore ;
  (2) la garde du prix ne trouvait pas le plancher (pas d'article) ⇒ sous le prix mini, rien ne demandait SA confirmation du
  chiffre ; (3) aucune garde « vendue ailleurs » ; (4) aucun mémo : une commande rejouée, un « pas sûr » retouché renvoyait
  une seconde offre ; (5) clé de file par transaction seulement.
- **Vestiaire** : la contre-offre REJOUAIT une requête apprise (`repondreOffreVestiaire`, recette `vc_offres_recette.contre`)
  — contraire à « on ne fait plus les requêtes » (5.414).
- **Leboncoin** : aucune contre-offre (l'écran n'a jamais été vu).

## Ce qui est fait (5.472.0)

### Vinted — au niveau d'« Accepter »
`background.js` `contreOffreVintedMain` (appelé quand l'app nomme l'offre reçue, `oid`) — AVANT tout geste :
une tentative par offre reçue (`vrmContreFaites`, posé avant le geste ; « peut-être faite » ⇒ jamais retouchée) et un geste
à la fois (`_contreEnVol`) ; le fil RELU : CETTE offre (n°, transaction) encore en attente, au prix VU par lui (`vuC`, sinon
« l'offre a changé ») ; SON prix au-dessus de l'offre et pas au-dessus du prix affiché ; vendue ailleurs PROUVÉE ⇒ jamais
(`avisAcceptationExt` ; « pas su » ne bloque pas : une contre-offre n'est pas une vente) ; la garde du prix à la main sur SON
chiffre, plancher trouvé par l'article de la transaction (`confirmeC` exact). Puis le même chemin du clic (onglet de travail,
compte de l'onglet revérifié, captcha ⇒ arrêt) ; « fait » seulement si le prix est VU dans le fil. La clé de file :
`vinted:{compte}:contreOffre:{tx}:{oid}` (deux touchers = une commande).

### Vestiaire — plus jamais une requête
`cmd: 'vcOffre', geste: 'contre'` va maintenant à `repondreOffreVcInterface` (comme accepter / refuser) :
- **`vc-inject.js`** dit à la page voisine TA contre-offre lue dans la réponse de Vestiaire (`vcoffregestevu`, action
  `offer`, avec SON prix en centimes) — seulement une offre du vendeur APRÈS une offre de l'acheteur.
- **`vc-offre-ui.js`** apprend de SA contre-offre faite à la main (clics VRAIS + frappe VRAIE dans un champ, ≤ 30 s) : le
  bouton qui ouvre (s'il y en a un), le champ où il a tapé CE prix, le bouton qui envoie, la confirmation (un 2ᵉ clic dans
  une fenêtre). Un champ tapé d'un AUTRE prix n'apprend rien. Jamais au bandeau (un champ à taper ne se désigne pas d'un clic).
  Exécution : CETTE offre vue par la page, compte de la page = compte de l'offre, encore à toi, au prix vu ⇒ ouvrir ⇒ SON
  prix tapé (setter natif + input/change) et RELU ⇒ l'offre revérifiée juste avant l'envoi (encore à toi, même prix) ⇒
  « Envoyer » ⇒ confirmation apprise si elle s'affiche ⇒ **preuve** : la page a reçu de Vestiaire TA contre-offre À CE PRIX
  après l'envoi, plus « à toi », le bouton d'envoi parti. Sinon « pas vu ».
- **`background.js`** : mêmes gardes qu'accepter (pause, une tentative par offre reçue — clé `{nego}:contre:{prix de
  l'offre}`, offre lue à toi / pas expirée / prix vu, compte, onglet du compte, sécurité, 50/h, onglet de travail) + SON prix
  au-dessus de l'offre et sous le prix affiché + vendue ailleurs PROUVÉE ⇒ jamais + garde du prix à la main. Pas appris ⇒
  « fais UNE contre-offre toi-même sur vestiairecollective.com », aucun onglet. Publie `vc_offres_ui.contre.appris`.
- L'ancienne recette (`repondreOffreVestiaire`) reste pour l'offre aux « aimés » (`favori`), plus pour la contre-offre.

### Leboncoin — apprise de SON geste, jamais devinée
- **`lbc-inject.js`** `offreGesteLbc` : une écriture qui nomme une offre, ni accepter ni refuser, avec UN montant lu (clé
  qui dit son unité : `…cents…`, `…euros…`), et l'identité d'une conversation ou offre vue dans l'onglet ⇒ `lbcgestevu`
  `{ quoi: 'offre', verbe: 'contrer', conv, offre, c }`.
- **`lbc-ecrire.js`** apprend `offre-contrer` de SA contre-offre à la main : les clics avant le champ (ouvrir ; un clic DANS
  le champ n'est pas une étape), le champ où il a tapé CE montant, les clics après (envoyer) ; adresse `{conv}` obligatoire ;
  jamais le montant. Exécution `contrer` : CETTE conversation (adresse ET page chargée), CETTE offre au montant vu, encore en
  attente ; ouvrir ; SON montant tapé lettre à lettre et RELU ; l'offre revérifiée avant le dernier clic ; « vu » seulement
  si la page a envoyé (2xx) une contre-offre de CE montant dans CETTE conversation ET que l'écran la montre (le fil rechargé
  avec SA contre-offre à ce montant, ou ce montant écrit une fois de plus).
- **`background.js`** `repondreOffreLbc` (verbe `contrer`, `contreC`) : mêmes gardes qu'accepter (mémo par offre — clé
  `{conv}:{offre}:contre`, une réponse déjà faite ⇒ rien —, verrou, pause, fil relu, offre / montant, compte, onglet du
  compte, sécurité, 50/h) + SON montant au-dessus de l'offre et pas au-dessus du prix de l'annonce + vendue ailleurs PROUVÉE
  ⇒ jamais + garde du prix à la main (billet exigé par `gesteLbcInterface`). Pas appris ⇒ aucun onglet, « fais UNE
  contre-offre toi-même… ». Publie `lbc_offres_ui` (accepter / refuser / contrer : appris oui / non).
- **File** (`src/aDistance.js`, recopiée) : `contreOffre` aussi pour Leboncoin `{ conv, offre, prix, vuC, confirmeC? }`, clé
  `leboncoin:{compte}:contreOffre:{conv}:{offre}`.

### L'app
- `src/agir/peutAgir.js` : geste `contre` sur les trois sites (capacités ci-dessus) — une extension plus ancienne ⇒ bouton
  éteint avec la raison.
- `src/agir/Agir.jsx` `GesteContreOffre` : UN composant pour les trois sites — « Contre-offre » (et, sur Vinted, « Proposer
  N € » suggéré par SON prix mini) ; SON chiffre jugé avant tout envoi (`prixContreOffre`) ; sous le plancher ou sans
  plancher ⇒ SA case « je le veux quand même » puis une feuille ; la garde du prix (`gardePrixRegle` : plancher, chute,
  ×10) ⇒ la feuille dit le chiffre et part avec SA confirmation du prix exact ; `appris === false` ⇒ éteint, « Fais une
  contre-offre à la main sur Leboncoin / Vestiaire, une fois : VRM l'apprend ». Ligne de suivi aux mots du site.
- Vinted (`GestesOffreVinted`) : la contre-offre envoie `oid`, `vuC`, `itemId`, `confirmeC`. Leboncoin (`GestesOffreLbc`,
  `MessagesLeboncoin.jsx` lit `lbc_offres_ui`). Vestiaire (`OffresVestiaire.jsx`, `Vestiaire.jsx` lit `vc_offres_ui`).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/contreOffre.js`. « Quoi de neuf » : `contre-offres-page`.

## Preuves

- `node scripts/audit-contre-offre-page.cjs` — **64 verts** sur le VRAI background.js (et le VRAI vc-offre-ui.js relié comme
  dans Chrome) : V1–V9 Vinted (vu ⇒ fait · pas vu ⇒ jamais, pas renvoyé · autre compte · sous le plancher, confirmé, autre
  chiffre · offre changée / plus en attente · double toucher, même clé · vendue ailleurs · pas au-dessus · vérification),
  C1–C12 Vestiaire (idem + l'ordre va à la page sans recette · Vestiaire renvoie un autre prix ⇒ jamais fait · jamais appris
  ⇒ aucun onglet · appris de SA contre-offre à la main, jamais le prix · champ qui ne prend pas le prix · offre changée pendant
  la saisie), L1–L10 Leboncoin (idem + 450 € au lieu de 45 · statuts tranchés · jamais appris), A1–A3 l'app.
  **Code d'avant** (`git archive origin/main`, l'audit copié dedans) : **37 rouges**. `--prouve` : **15/15** mutations rouges.
- `node scripts/bancs/lbc-interface.cjs` (VRAIS lbc-inject + lbc-relay + lbc-ecrire dans Chromium) : **58 verts**, dont
  C1–C10 (apprise, l'ordre tapé / relu / envoyé par la page / vu, envoyé sans écran ⇒ pas vu, offre changée, autre compte,
  double ordre, jamais appris, vérification, montant pas au-dessus, champ qui ne garde pas le montant). Sur les lbc-*.js
  d'avant : **8 rouges**. `MUT_FILTRE=^contre --prouve` : **4/4** mutations rouges.
- `scripts/bancs/contre-offre-page.cjs` — la vraie app à 390 (tactile) et 1512, clair et sombre : **120 verts** — Leboncoin
  et Vestiaire, 5.472.0 apprise / pas apprise / extension 5.467.0 ; la commande déposée, la feuille sous le plancher, le suivi
  aux mots du site ; captures regardées. `messages-lbc-offre`, `vc-accepter-offre`, `messages-accepter-offre` (--court) verts.
- Audits relancés verts : `audit-*offre*`, `audit-accepter-offre-messages`, `audit-lbc-accepter-offre`,
  `audit-vc-accepter-offre`, `audit-vc-offres` (O5 : la contre-offre ne rejoue plus de requête), `audit-garde-prix`,
  `audit-actions-app` (M3 sur le composant commun), `audit-coherence`, `audit-extension-zip`, `audit-traduction`,
  `audit-quoi-de-neuf`, `audit-tout-interface`, `audit-vocabulaire-article`, `audit-a-distance`, `audit-agir-si-connecte`,
  `python3 scripts/tests/*.py`, `node --test scripts/tests/*.test.mjs`, `npm run build`.

## Ce qui est SUPPOSÉ des vraies pages (jamais vu chez lui)

- **Vestiaire** : que la contre-offre se fait depuis la page de l'offre (la conversation `{acheteur}-{produit}`) avec un
  champ de prix (`input`/`textarea`) et un bouton d'envoi ; que la réponse de Vestiaire à l'envoi porte la négociation avec
  TON offre (vendeur, `offer`, ce prix) en dernier (la forme lue depuis le 4 nov.). Sinon : « Pas sûr », jamais « fait ».
- **Leboncoin** : qu'une contre-offre part d'une écriture (fetch/XHR, méthode ≠ GET) qui nomme une offre (chemin, clé ou
  valeur : offer / offre / proposal…), sans mot accepter / refuser, avec UN montant dont la clé dit l'unité, et l'identité de
  la conversation ou de l'offre ; sinon rien n'est appris (bouton éteint). Que l'écran montre ensuite la contre-offre (le fil
  rechargé, ou le montant écrit). L'adresse d'une conversation porte son identifiant (`/messages/id/{conv}` supposé).
- **Vinted** : inchangé (le formulaire « Faire une offre » de la conversation, déjà mesuré).

## Limites

- Leboncoin et Vestiaire : tant que Julien n'a pas fait UNE contre-offre à la main dans ce Chrome, « Contre-offre » reste
  éteint (la phrase dit le geste). Le panneau de l'extension n'a pas de contre-offre Leboncoin / Vestiaire (le geste part de
  l'app, par la file).
- « Vendue ailleurs » pas su ne bloque pas une contre-offre (ce n'est pas une vente ; « Accepter » reste bloqué).
- L'app calcule la garde du prix avec le seuil par défaut ; l'extension tranche avec SON seuil et le dit dans le suivi.
- Une contre-offre Vinted envoyée par l'ancienne voie (sans `oid` : relances, Agent VRM) garde ses gardes d'avant.

## Gestes de Julien (une fois)

1. Installer la **5.472.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
2. Sur **leboncoin.fr**, dans ce Chrome : faire UNE contre-offre à la main dans une conversation.
3. Sur **vestiairecollective.com**, dans ce Chrome : faire UNE contre-offre à la main sur une offre reçue.
Ensuite « Contre-offre » dans VRM le fait pour lui, sur les trois sites.
