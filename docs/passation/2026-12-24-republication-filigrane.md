# 24 déc. 2026 — Republiée avec le filigrane : la fiche continue (branche `claude/republication-filigrane-24dec`)

Julien (24 déc.) : « Quand je republie — à la main ou par VRM — avec un filigrane, VRM enregistre ce filigrane, et
ensuite l'extension reconnaît que j'ai publié sur Vinted une paire à la main : "je vois que tu as republié celle-là,
je la mets dans VRM". Tu reprends l'ancien achat qui correspondait à l'ancienne annonce et tu le relies à la nouvelle
— c'est le même numéro, donc tu fais tout le lien, tu continues la fiche. Et si l'ancienne annonce n'a pas été
supprimée, l'extension dit "Attention, elle est encore en ligne" et, si elle est allumée, propose de la supprimer. »

## Réponse courte

**Oui, presque tout marche déjà depuis le 1er au 22 déc. ; il manquait deux choses, faites ici** (l'achat qui ne suivait
pas sur certains chemins, et la garde « ancienne vendue » avant « Supprimer »).

## État des lieux (lu dans le code, base `origin/claude/train-app-7-23dec` et `origin/claude/ext-ia-24dec`)

| demande de Julien | état | où |
|---|---|---|
| VRM pose le filigrane | ✅ marque **invisible à clé** : `src/enAttente/filigraneCle.js`, un identifiant opaque de 20 bits par dossier, tiré de SA clé (`main.vrm_cle_marque`). Pas d'OCR du N° visible, pas d'IA, pas de clé payante. | `2026-12-01-marque-cle-extension.md`, `2026-12-15-numeros-filigrane.md`, `2026-12-19-filigrane-net.md` |
| VRM « enregistre » le filigrane | ✅ le suivi « Republier à la main » range `marqueId`, `marquees`, `marqueesAt` (`vrm_repub_main[ancien]`) ; une fiche du studio range `marqueId` (`vrm_fiches_neuves`). Une empreinte de fichier ne servirait à rien : Vinted recompresse (WebP 800 px) — la marque, elle, est dans les pixels et survit (banc `filigrane-vinted-chaine` : 0 lecture fausse sur 1 020). | `2026-12-22-filigrane-reconnu.md` |
| L'extension reconnaît la republication | ✅ `marquesUnTour` / `marqueDeBlob` (`lireMarqueCle`, copie exacte de la règle de l'app) lit les photos des NOUVELLES annonces du dressing (5.735, `marquesrelevees`) ⇒ `photo_marque_*` ⇒ l'app relie par `liensParMarque` (une marque = UN dossier, sinon rien ; compte de destination exigé). | `background.js`, `src/republierMain.js` |
| « Je la mets dans VRM » : même N° | ✅ `repriseNumerosRecreation` (`src/repriseNumero.js`) : la nouvelle reprend le N° de l'ancienne quand l'ancienne n'est plus en ligne ; N° posé à la main, vente, N° porté ailleurs ⇒ rien ; filet `reprisesRecouvertes`, `marqueTardive` (« N° X republiée ? » si un N° neuf était passé avant la lecture). | `2026-12-22-filigrane-reconnu.md` |
| L'ancien achat relié à la nouvelle | ⚠️ **en partie** : la reprise par la marque copie TOUTE la fiche de l'ancienne (achat `buyFromId`, prix d'achat, prix mini). Mais les autres chemins qui posent `recreeDe` — photo fabriquée par VRM (`recreeOrigine: 'photo-vrm'`), N° écrit dans la description (`numero-ecrit`), reprise d'une fiche « En attente » — ne posaient que le N° : l'achat restait sur l'ancienne (le prix d'achat ne suivait que par `vinted_buyprice_by_num`). **Corrigé ici.** | ci-dessous |
| Pas certain ⇒ question | ✅ « N° X republiée ? » (`republiePropositions`, raison `repub-main-sans-marque` ou `marque-tardive`), SON toucher relie. | `src/republierMain.js` |
| « Attention, elle est encore en ligne » | ✅ app : l'île « Reconnu par VRM » (`src/reconnu/annoncer.js`, sorte `ancienne`) si la lecture COMPLÈTE < 24 h du compte la montre ouverte (`<ancienne-regle>`) ; extension : le robot le dit (`reconnuApresMarque`, 5.667) et son bouton ouvre l'ancienne. | `src/reconnu/ancienne.js` |
| « Supprimer » si l'extension est allumée | ✅ app : bouton « Supprimer » seulement si `peutAgir` dit oui pour CE compte, SA confirmation « sans retour », puis la commande `supprimer` (`src/reconnu/supprimerAncienne.js`) ; sinon « supprime-la toi-même » + lien. ⚠️ **Manquait : « prouvée non vendue ». Corrigé ici.** | `audit-repub-carte-ancienne` |

## Ce qui change

1. **`ficheContinuee`** (`src/repriseNumero.js`, règle pure) + bloc `<fiche-continuee>` dans la numérotation
   (`src/ecrans/Comptabilite.jsx`, après l'héritage « En attente », avant l'écriture) : une annonce PRÉSENTE qui dit
   elle-même qui elle remplace (`recreeDe`, identité posée par VRM) ET porte le même N° (`cleNum`) prend ce qui lui
   manque de l'ancienne — achat relié (`buyFromId`, `buyFrom`), prix d'achat (et `buyPriceSource`, `buyPriceRecuTx`),
   prix mini (`min`, `minAt`) — et note `continueeDe`. Rien d'écrasé (une saisie, même « 0 », un autre achat posé : on
   garde). Le N° seul, le titre, la photo : jamais. Dit une fois par l'appareil qui écrit : « N°12 republié · fiche
   continuée — achat relié et prix d'achat repris de l'ancienne annonce » (`direFichesContinuees`, clés `fc.*`).
2. **L'île de la reprise** : quand la reprise par la marque a copié un achat relié, la ligne « Republiée sur {compte} ·
   N° 12 » ajoute « Fiche continuée, achat repris » (`rec.ficheContinuee`, `achat` passé par la numérotation).
3. **« Supprimer l'ancienne » seulement pour une ancienne prouvée NON vendue** : `enLigneNonVendueRC` (Comptabilite.jsx)
   — vente prouvée par identité (`numVentesParIdentite.parItem`) ou marquée vendue par Vinted (`venduesVinted`) ⇒ pas de
   carte « encore en ligne » (seulement « N° X reconnu »). Une ancienne vendue est un cas de double vente, pas une
   suppression.
4. **`liensParAchat`** (`src/suggestionsAchat.js`) compte les ARTICLES (N° distincts) d'un achat, comme `prixAPoser` :
   l'ancienne, sa republication et sa vente sous le même N° = un seul article (avant : trois, un lot paraissait rempli).
5. « Quoi de neuf » : `republiee-fiche-continuee` (5 langues). Textes en 5 langues (`fc.*`, `rec.ficheContinuee`).

## Preuves

`scripts/audit-republication-filigrane.cjs` (31 verts) — EXÉCUTE `ficheContinuee`, `liensParMarque` +
`repriseNumerosRecreation`, le bloc `<fiche-continuee>` et la garde de Comptabilite.jsx (vm), la vraie `aDire`,
`supprimerAncienne`, `liensParAchat`, `evenementsDe`/`textesEvenement` :
- F2 : 50 articles identiques (titre, marque, taille, même photo) sans `recreeDe` ⇒ aucun achat relié, même avec le même N° ;
  F3 / C1 : 50 republiées (chacune SA marque / SON `recreeDe`) ⇒ chacune SON N°, SON achat, SON prix (50/50) ;
- S4–S6 : rien ne part sans SA confirmation ni sans l'extension prête pour CE compte ; S2–S3 : ancienne vendue ⇒ pas de carte.
- **Rouge sur l'arbre d'avant** (`--src`, `git archive origin/claude/train-app-7-23dec src api`) : 12 rouges.
- **Mutations** (7, toutes attrapées) : `recreeDe` ignoré (même N° suffit) ⇒ F2 ; N° différent accepté ⇒ F4 ; saisie
  écrasée ⇒ F5/W2 ; garde « vendue » retirée ⇒ S2 ; ancien comptage des liens ⇒ L1 ; île muette ⇒ I1 ; annonce muette ⇒ W4.
- Restés verts : `audit-identite`, `audit-numeros-filigrane` (SEULEMENT=B, 60), `audit-repub-reconnu` (38),
  `audit-repub-carte-ancienne` (31), `audit-achats-lot` (77), `audit-achats-relier`, `audit-annonces-actions`,
  `audit-annulees-chez-toi`, `audit-cycle-article`, `audit-finitions-v36`, `audit-numeros-nouvelles`,
  `audit-numeros-clenum`, `audit-article-pas-paire`, `audit-traduction` (+ formats, glossaire), `audit-quoi-de-neuf` ; `npm run build`.

## Extension : rien d'obligatoire (aucune version)

L'extension servie lit déjà la marque des nouvelles annonces (5.735) et dit « N° 12 reconnu » / « l'ancienne est encore en
ligne » (5.667). Ce lot ne touche que l'app. **Proposition pour le train extension (`claude/train-ext-19-24dec`), facultative** :

- Dans `reconnuApresMarque` (background.js), le robot dit « encore en ligne » sans regarder si l'ancienne est VENDUE. Même
  garde que l'app : avant `GARDES_APP.aDireReconnu`, envelopper `enLigne` :
  ```js
  // ventes prouvées par identité : les lignes de vente du compte de l'ancienne (transaction avec état, <preuve-vente-regle>)
  const vendue = (a) => idsVendusProuves.has(String(a));            // Set lu par la même lecture que la file « à expédier »
  const enLigneNV = (a) => (vendue(a) ? null : enLigne(a));
  const dit = GARDES_APP.aDireReconnu({ ..., enLigne: enLigneNV, cle: cleNum });
  ```
  (lecture ratée des ventes ⇒ `null` ⇒ pas d'avertissement : « pas su » ne vaut pas « oui »).
- Le bouton du robot OUVRE l'ancienne (Vinted confirme la suppression) : c'est conforme à §3. Un bouton « Supprimer » dans
  le robot passerait par la même commande `supprimer` que l'app, après une confirmation dans le panneau — non fait, à
  décider avec Julien (l'app le propose déjà quand l'extension est connectée).
- Si une version est montée : 5.801.1, capacité éventuelle `reconnuvendue` dans `EXT_CAPACITES`, `audit-coherence`.

## Limites (dites)

- Une photo recadrée FORT dans l'app Vinted (cadre 3:4 imposé à une photo paysage) n'est lue que 70 % du temps : alors
  « N° X republiée ? » à SON toucher, jamais un N° deviné (mesure du 22 déc.).
- `ficheContinuee` ne remonte qu'un cran par passage (une chaîne A → B → C converge en deux passages).

## Geste de Julien

Aucun : pas de nouvelle extension. Après la mise en ligne de l'app, une republication filigranée reprend le N°, l'achat
relié et le prix d'achat de l'ancienne ; si l'ancienne est encore en ligne et pas vendue, l'île propose « Supprimer »
(extension connectée) ou « Voir l'ancienne ».
