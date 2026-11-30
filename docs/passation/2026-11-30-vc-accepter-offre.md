# 30 nov. 2026 — Vestiaire : accepter / refuser une offre par la page (extension 5.467.0, `vcaccepteroffre`)

## La demande (Julien, mot pour mot)

> « fait pareil pour vestiaire »

(« pareil » = l'acceptation Vinted de la 5.463 : « c'est à l'extension d'aller appuyer sur accepter, elle doit tout faire ».)

## Ce qui existait déjà (mesuré dans le code avant de toucher)

- **Capture** (5.319, `vcoffres`) : `vc-inject.js:noteOffres` lit ce que la page charge déjà
  (`GET apiv2…/negotiations?role=seller&withEvents=true`, une négociation seule, la réponse à un geste) ⇒ `vc_offres`
  (`offres` par `n{id}` : article, photo, lien, offre de l'acheteur, ce que tu touches, prix affiché, `minOffer`,
  expiration, gestes datés, « à toi »). Jamais l'acheteur en base (son id reste dans la mémoire de la page). Rien à ajouter
  côté lecture : les offres SONT captées.
- **App** : Messages → Vestiaire, bloc « Offres » (`src/OffresVestiaire.jsx`) : Accepter · Refuser · Contre-offre par la
  file (`cmd_dist_*`, geste `offre`, capacité `vcoffrerepondre`).
- **Extension** : `repondreOffreVestiaire` — une **requête rejouée** (recette apprise de SA réponse à la main). Donc une
  écriture directe à l'API, contraire à « on ne fait plus les requêtes » (5.414) — et jamais apprise chez lui (0 recette).
- ⚠️ Défaut trouvé : `distSens` jugeait « fait » toute réponse `accepte: true` — l'« incertain » de l'ancien chemin
  Vestiaire (`etape: 'incertain'`) était dit « Envoyé ». Corrigé (`sensOffreVc`, aussi pour la contre-offre).

## Ce qui est fait (5.467.0)

**Accepter et Refuser passent par la PAGE de Vestiaire, plus jamais par une requête de VRM.** La contre-offre garde son
chemin d'avant (recette apprise), inchangé.

1. **`vc-inject.js`** (monde de la page, lecture seule) : pour chaque négociation lue, dit à la page voisine (jamais en base)
   TON geste de vendeur lu dans une réponse de Vestiaire (`vcoffregestevu` : accept / decline) ; répond, SUR DEMANDE
   seulement, à `offreetat` (l'offre vue ? encore à toi ? son prix, son article, sa conversation `{acheteur}-{produit}`, le
   compte ouvert dans la page) — l'identifiant de l'acheteur ne sort jamais de lui-même (`audit-vc-offres` O1).
2. **`vc-offre-ui.js`** (nouveau, monde isolé de vestiairecollective.com, avec `vrm-appris.js` déclaré pour Vestiaire) :
   - rend au fond, sur demande (`vcOffreConv`), la conversation d'UNE offre que SON onglet Vestiaire a lue — jamais gardée ;
   - **apprend de SON geste** : quand il accepte / refuse une offre à la main, ses vrais clics des 20 s d'avant (le bouton, et
     la confirmation si elle est dans une fenêtre) et l'adresse de la page (identité remise en `{conv}` / `{nego}` /
     `{produit}`) ⇒ le fond (`noterOffreUiVc`, `vrmAppris` sous `vestiaire:vc-offre-*`, ligne `vc_offres_ui` pour l'app :
     appris oui / non) ;
   - **exécute l'ordre** : CETTE offre vue par la page, au nom du compte ouvert = celui de l'offre, encore à toi, au MÊME
     prix que celui qu'il a touché, adresse qui porte la conversation ou l'offre ⇒ le bouton appris (UN, visible) ⇒ clic ⇒
     la confirmation apprise si elle s'affiche ⇒ **preuve** : la page a reçu de Vestiaire CETTE offre avec TON geste APRÈS
     le clic, ET elle n'est plus « à toi », ET le bouton touché n'est plus affiché. Sinon « pas vu ». Une fenêtre de
     Vestiaire inconnue ⇒ `confirmation-inconnue` (le fond la fait apprendre de SON clic, puis la touche).
3. **`background.js` `repondreOffreVcInterface`** (les gardes, AVANT tout geste, dans la file `auPassageFile`) : une écriture
   Vestiaire à la fois ; pause 429/403 ; **une tentative par offre** (`vrmVcOffreFaits`, posé AVANT le clic : un double
   toucher, une commande rejouée, un worker tué ne retouchent jamais) ; l'offre LUE (`vc_offres`) à toi, pas expirée, compte
   connu, **prix vu = prix lu** (sinon « l'offre a changé ») ; **vendue ailleurs** (`vrm_retirer_partout`, par identité)
   ⇒ jamais ; liste pas sûre ⇒ dit, son second toucher (`avisVu`) seulement ; **garde du prix à la main**
   (`gardePrixEcriture`, plancher = prix mini sinon achat + 10 % par le N° de l'article) ⇒ rien sans `confirmeC` exact ;
   onglet Vestiaire de CE compte (qui rend la conversation de l'offre ; pas lue ⇒ « ouvre tes offres sur Vestiaire ») ; sécurité du compte ; 50 actions/h (place rendue si rien n'est touché) ; puis l'**onglet de
   travail Vestiaire** (épinglé, en arrière-plan, voile « VRM travaille ») ouvert sur la page de l'offre : l'adresse apprise,
   sinon la conversation de l'offre à l'adresse de la messagerie (apprise de son envoi, sinon `/chat?id={conv}`). Bouton
   jamais appris ⇒ la page vérifiée d'abord, puis le bandeau de `vrm-appris.js` (« Touche le bouton « Accepter » de la page »,
   puis « C'est bien ce bouton ? Oui ») ; personne ⇒ « pas appris », rien n'est touché. « Fait » ⇒ journal
   (`offre_acceptee` / `offre_refusee`). Touché sans preuve ⇒ « Pas sûr : regarde sur Vestiaire », jamais retouché.
4. **File / app** : `src/aDistance.js` (recopiée) — `offre` / `accepter` exige SA confirmation ; `vuC`, `confirmeC`,
   `avisVu` voyagent ; la clé reste `nego:geste` (deux touchers = une commande). `src/agir/peutAgir.js` : geste
   `vestiaire.accepter` ⇒ capacité `vcaccepteroffre` (5.467.0) ; plus ancienne ⇒ Accepter / Refuser éteints, avec la raison.

## Ce que voit Julien

- Messages → Vestiaire, carte de l'offre : le prix de l'offre, « −20 % » sous le prix affiché, « 50 € sous ton mini » ou
  « Mini 250 € atteint » ; « Refuser » · « ✓ Accepter 200 € » ; Contre-offre en discret (inchangée).
- « Accepter » ⇒ une feuille : « **Accepter vend l'article à 200 €.** », sous le plancher « C'est sous ton plancher
  (250 €). », « VRM ouvre l'offre sur Vestiaire, touche « Accepter » et vérifie qu'elle est acceptée. », bouton « Oui,
  accepter à 200 € ». « Refuser » ⇒ « Refuser cette offre ? » · « Oui, refuser ».
- Ensuite la ligne de suivi (mots de Vestiaire, `vcAo.suivi.*`) : « VRM ouvre l'offre sur Vestiaire… » → « Fait : vu sur
  l'écran de Vestiaire » / « Pas sûr : regarde sur Vestiaire (rien ne sera retouché) » / « Pas fait : <raison> ». Si VRM n'a
  pas pu vérifier ses autres sites : « J'ai vérifié : accepter 200 € » (son second toucher).
- Offre expirée ou déjà tranchée : aucun bouton (`offresVestiaire` : `aTrancher`).

## Preuves

- `node scripts/audit-vc-accepter-offre.cjs` — 31 contrôles, le VRAI background.js ET le VRAI vc-offre-ui.js reliés comme
  dans Chrome, sur une fausse page vestiairecollective.com (horloge de la page accélérée ×200) : V1 accepté et vu ⇒ fait,
  onglet de travail sur la conversation de l'offre ; refuser pareil · V2 confirmation apprise / apprise de SON clic · V3 pas
  vu ⇒ « pas sûr », jamais retouché ; lu mais écran inchangé ⇒ « pas sûr » · V4 autre compte (onglet, page) · V5 sous le
  plancher, confirmation exacte, autre chiffre · V6 expirée / plus à toi (app, extension, page) · V7 double toucher (deux
  commandes simultanées, rejouée, même clé, confirmation exigée) · V8 offre changée (base, page) · V9 vendue ailleurs, pas
  su puis « j'ai vérifié » · V10 jamais appris, bandeau, captcha, bouton ambigu · V11 capacité, porte, carte.
  **Code d'avant** (`git archive origin/main`, l'audit copié dedans) : 22 rouges. `--prouve` : 9 mutations ⇒ 9 rouges.
- `scripts/bancs/vc-accepter-offre.cjs` — la vraie app à 390 (tactile) et 1512, clair et sombre : chiffres, feuille, garde,
  UNE commande, suivi en mots de Vestiaire, refuser, extension 5.466 éteinte, offre expirée sans bouton.
- Audits relancés : `audit-*offre*`, `audit-vc-*`, `audit-*vestiaire*`, `audit-accepter-offre-messages`, `audit-actions-app`,
  `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-identite`,
  `audit-vocabulaire-article`, `audit-tout-interface`, `detourage-reglage`, `audit-a-distance`, `audit-garde-prix`.

## Ce qui est SUPPOSÉ de la vraie page Vestiaire (jamais vu chez lui)

- Que l'offre reçue se tranche depuis la **conversation** `{acheteur}-{produit}` (la forme mesurée le 28 nov.) ou depuis une
  page dont l'adresse porte l'identité — l'adresse exacte est APPRISE de son premier geste ; avant, VRM ouvre la
  conversation (`/chat?id=` tant que l'adresse de la messagerie n'est pas apprise) et **ne touche rien** si la page ne
  montre pas CETTE offre.
- Que la page, en acceptant, reçoit de Vestiaire la négociation avec le geste du vendeur en dernier (la forme lue depuis le
  4 nov.) — c'est la preuve ; une réponse d'une autre forme ⇒ « Pas sûr », jamais « fait ».
- Le bouton « Accepter » et une éventuelle confirmation : jamais devinés, appris de SON geste.

## Limites

- Le panneau de l'extension n'a pas de carte des offres Vestiaire (il n'en avait pas) : le geste part de l'app (file).
- La contre-offre Vestiaire reste l'ancien chemin (recette rejouée) : à passer par la page dans un lot à part si Julien le veut.
- L'app calcule la garde du prix avec le seuil par défaut ; l'extension tranche avec SON seuil et le dit dans le suivi.

## Geste de Julien

Installer la 5.467.0. La première fois : soit répondre UNE fois à la main à une offre sur vestiairecollective.com (dans ce
Chrome), soit rester devant l'ordinateur au premier « Accepter » depuis VRM et toucher le bouton que VRM demande.
