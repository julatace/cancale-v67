# Audit des traductions — 17 décembre 2026

Lecture seule. Aucun code modifié. Base de banc **inventée** (jeu « léger » de `design-passe` + colis de `_base-volume`), aucune donnée réelle, aucun appel aux plateformes, aucune écriture en base.

## En bref

Le dictionnaire est complet : 25 921 clés, présentes dans les cinq langues, et les deux audits passent (`audit-traduction` 55/55, `audit-traduction-appels` vert).
**Mais l'écran rendu, lui, n'est pas traduit.** Dans chaque langue, le banc a relevé **300 à 470 textes français distincts** (sans compter les données inventées). En anglais, on a donc par exemple :

- des montants au format français partout, comme « 183,00 € » au lieu de « €183.00 » ;
- des dates en « déc. » ;
- le titre « Achats » sur ordinateur ;
- l'écran « My week » presque entièrement en français ;
- une vingtaine de sous-pages de Paramètres en français.

La cause est structurelle (S1-6) : les garde-fous ne regardent que le texte JSX des fichiers « migrés ». Ils ne voient ni les modules `.js` qui fabriquent des phrases, ni les propriétés comme `l=` ou `desc=`, ni les formats de date et de montant.

Sévérité :

- **S1** : un écran principal, ou un écran entier, n'est pas dans la langue choisie ;
- **S2** : un défaut visible et répété (format, mélange de langues, coupure) ;
- **S3** : un défaut ponctuel, un texte lu seulement par le lecteur d'écran, ou un faux sens.

Pour chaque constat : « confirmé » veut dire vu sur la capture et dans le DOM rendu ; « plausible » veut dire déduit du code, mais pas rendu par le banc.

Les sujets en reconstruction ailleurs sont marqués **« en cours ailleurs »** : Mes sites, onglet Vinted, Republier, robot, accompagnement, filtres Annonces, statistiques, URSSAF, favoris/automatismes, interrupteurs, chargement.

---

## Méthode

- Build : `NODE_OPTIONS=--max-old-space-size=3072 npm run build`.
- **Banc temporaire, non commité.** C'est une copie locale de `scripts/bancs/lisible-partout.cjs` : même harnais, mêmes écrans, plus les sous-pages de Paramètres générées et 25 onglets en plus. Il pose `vrm_langue` dans le `localStorage` et dans la ligne `main`.
- Pour chaque écran, il relève :
  - tous les nœuds texte visibles, plus `placeholder`, `aria-label` et `title` ;
  - les éléments coupés (`scrollWidth > clientWidth` ou `line-clamp`) ;
  - ce qui dépasse à droite ;
  - `<html lang>` ;
  - une capture.
- **Couverture :**

  | langue | états mesurés (390 + 1512) |
  |---|---|
  | en | 258 |
  | de | 258 |
  | es | 246 |
  | it | 188 |
  | fr (référence) | 252 |

  Environ 35 états par langue sont restés **injoignables** : des sélecteurs du banc ont vieilli (menu Annonces, sélection, choix des sites, menu Achats, offre dans Messages, non lues, factures Argent).
- **Contre-vérification avec `BANC_DESIGN_V2=defaut`** (demandée par le coordinateur). Les 53 états de la contre-passe sont en anglais, à 390 et à 1512. Ils couvrent Achats, Aujourd'hui, Ma semaine, Vestiaire, Leboncoin, Ventes, Argent, Sécurité des données, SMS de colis, Numéros, Tes données, Messages, E-mails et Organisation. Résultat :
  - chaque état mesuré a `vrm_banc_dom_ancien` absent et `data-design="v2"`, donc c'est le DOM que voient les vrais vendeurs ;
  - le nombre de textes relevés et les textes français cités ici sont **identiques** à la passe principale (seul Vestiaire en 1512 change, de 74 à 50 textes : une liste plus courte, sans effet sur les constats).

  La passe principale tournait déjà sur le design actuel : la copie de `lisible-partout` pose `sessionStorage.banc_defaut_v2`. **Aucun constat ne vient de l'ancien DOM** : ni `vrm-market-heading`, ni grilles `vg-pm-*`, ni ancienne grille de Réglages.
- **Repérage du français :**
  - un texte rendu égal à une valeur du dictionnaire français, alors que la valeur de la langue cible diffère ;
  - ou une heuristique sur les mots propres au français, puis relecture à la main.

  Les données inventées sont écartées : titres d'articles, objets d'e-mails Vinted, pseudos, « Paire 0 », « Très bon état ».
- **Coupures :** on compare à la passe française sur le même écran. Seules les coupures **propres à la langue** sont retenues.
- `<html lang>` est juste partout (en/de/es/it). Accueil public, connexion et inscription : aucun français relevé.
- **Limites :**
  - aucun compte eBay relié dans le banc. L'espace eBay, les outils Leboncoin et Vestiaire, et `src/ecrans/Ebay.jsx` (469 textes en dur), `Leboncoin.jsx` (270) et `Vestiaire.jsx` (145) ne sont jugés qu'en partie à l'écran : le reste est « plausible », d'après le code ;
  - l'italien n'a pas eu la passe complémentaire (Ventes et onglets en plus) : ses chiffres sont plus bas pour cette raison.

**Reproduire un constat :** Paramètres → Langue → English (ou Deutsch, Español, Italiano), puis ouvrir l'écran nommé, à 390 px (téléphone) ou à 1512 px (ordinateur).

---

## Constats, du plus grave au moins grave

### S1-1 · Le titre de l'écran Achats est en français sur ordinateur — confirmé
- **Écran :** Achats, à 1512 px, dans les quatre langues : `h1` « Achats » au-dessus de « In progress / Completed ».
- **Code :** `src/App.jsx:36139` `const TITRES_TACHE={ ventes:'Ventes', annonces:'Annonces', messages:'Messages', achats:'Achats' }` ; usage `src/App.jsx:36287` (`<h1>{TITRES_TACHE[t]}</h1>`).
- Ventes, Annonces et Messages passent par d'autres en-têtes dans le banc, mais la même table les nommerait en français (plausible).
- **Correctif :** `TITRES_TACHE = { ventes: tr('nav.ventes'), annonces: tr('nav.annonces'), messages: tr('nav.messages'), achats: tr('nav.achats') }`. Les clés existent déjà (la barre latérale les affiche). La table doit être calculée au rendu, pas au chargement du module.
- Capture : `captures-traductions/03-en-1512-achats-titre-francais.jpg`.

### S1-2 · « Ma semaine » est presque entièrement en français — confirmé
- **Écran :** Aujourd'hui → la semaine (`?tab=semaine`), à 390 et à 1512, dans les quatre langues.
- **Ce qu'on voit en anglais :**
  - le titre est en anglais (« My week ») ;
  - tout le reste est en français : « Cette semaine », « 14 – 20 déc. », « Vendu », « −294 € vs semaine d'avant », « Ventes », « Bénéfice brut », « Reçu », « Colis envoyés », « envois pas notés », « Articles qui dorment », « médiane sur … jours » ;
  - les initiales des jours sont françaises : L M M J V S D.
- **Code :**
  - `src/MaSemaine.jsx:23` (`periodeCourte`, mois français) ;
  - `src/MaSemaine.jsx:26` (`nFr`, `toLocaleString('fr-FR')`) ;
  - `src/MaSemaine.jsx:40` (« vs semaine d'avant ») ;
  - `src/MaSemaine.jsx:125` (« Cette semaine ») ;
  - `src/MaSemaine.jsx:151-158` (`l="Ventes"`, `l="Bénéfice brut"`, `l="Reçu"`, `l="Colis envoyés"`) ;
  - `src/maSemaine.js:46` (`LETTRES_SEMAINE`) ;
  - `src/periodeCalendrier.js:17` (`JOURS_INITIALES`) et `:181` (« Cette semaine ») ;
  - `src/design/carteChiffres.js:58,539` ;
  - `src/vitesseEnvoi.js:128,140` ;
  - `src/VitesseEnvoi.jsx:75`.
- **Correctif :**
  - faire passer chaque libellé par `tr()` (clés `ms.*`) ;
  - initiales : `new Intl.DateTimeFormat(localeCourante(), { weekday: 'narrow' })` sur une semaine qui commence le lundi ;
  - période : `date(lundi, { day: 'numeric', month: 'short' })` de `src/i18n` ;
  - nombres : `nombre()`.
- Capture : `captures-traductions/02-en-390-ma-semaine-francais.jpg`.

### S1-3 · Une vingtaine de sous-pages de Paramètres sont en français — confirmé
- **Écran :** Paramètres, à 390 et à 1512, dans les quatre langues. Le titre de chaque sous-page est traduit, son contenu ne l'est pas.

| sous-page | ce qui reste en français | code |
|---|---|---|
| Sécurité des données | toutes les sondes (« Propriétaire des lignes », « Accès sans compte », « Création de compte », « Le sondage n'a pas abouti… », « pas encore vérifié ») | `src/ecrans/Reglages.jsx:5976-6060`, `src/composants/MesuresTerrain.jsx:65-73`, `src/composants/PlantagesTerrain.jsx:64` |
| SMS de colis | toute la page, y compris le pas-à-pas Raccourcis | `src/SmsColis.jsx:106-159`, `src/smsColis.js:52-61` |
| Numéros (le N° sur tes annonces) | questions, choix, aperçu | `src/etiquetteNumero.js:34-37, 176-181` |
| Tes données | toute la page | `src/composants/TesDonnees.jsx:20-51`, `src/tesDonnees.js:47-52` |
| Agenda des échéances | sous-titres, erreur | `src/composants/AgendaEcheances.jsx:14-31` |
| Revenir en arrière, Corbeille | phrases | `src/ecrans/ReglagesPanneaux.jsx:40, 252-265` |
| Importer, Copie des annonces | phrases, bouton « Télécharger » | `src/composants/ImportStock.jsx:165-182`, `src/CopieAnnonces.jsx:70` |
| Imprimante | « Format appliqué… », « une feuille par bordereau », « Tes types de bordereaux » | `src/App.jsx:15020` et voisines |
| Objectif du mois, Rappels, Je vends, Affichage, Taille du texte | phrases, choix « Automatique / Simple / Complet / Petit / Grand / Autre » | `src/Rappels.jsx:114`, voisins de `src/ecrans/Reglages.jsx` |
| Version de l'application | « 17 décembre à 09:50 » ; repli « Compilation du … », « Recharger la dernière version » | `src/ecrans/Reglages.jsx:10` (`BUILD_ID` français), `:6727` |
| Équipe, Journal, Abonnement, Mon profil | « Je n'ai pas pu lire ton équipe… », « Ton abonnement », « Prénom », « Ajouter une photo » | `src/ecrans/Reglages.jsx` |

- `src/ecrans/Reglages.jsx` est autorisé à garder **605** textes en dur (`scripts/traduction-plafonds.json:158`).
- **Correctif :**
  - migrer `Reglages.jsx` et ses composants, fichier par fichier (méthode `docs/passation/2026-11-11-traduction.md`), puis les inscrire dans `MIGRES` ;
  - pour le panneau Sécurité, traduire sans simplifier le vocabulaire (CLAUDE.md §5).
- Captures : `06-en-390-securite-donnees.jpg`, `07-en-390-sms-colis.jpg`.

### S1-4 · Argent : titre, périodes et tableaux en français — confirmé (statistiques et URSSAF : en cours ailleurs)
- **Écran :** Argent (`?tab=argent`, `compta`, `comptabilite`), à 390 et à 1512.
- **Hors chantiers en cours :**
  - le titre « Argent » (1512), qui vient de `src/libelles.js:37` (`L.argent`), lu par `src/ecrans/Compta.jsx:1226, 5523` ;
  - le sélecteur « Semaine / Mois / Trimestre / Année » (`src/ecrans/Compta.jsx:1662` `PERIODES_CA`) ;
  - « Vendu et reçu » (`Compta.jsx:1670`) ;
  - « Ce mois-ci / Mois dernier » (`src/periodeCalendrier.js:101`) ;
  - « + Ajouter une dépense », « dépenses, abonnements et packs du mois » (`Compta.jsx:5601-5602`) ;
  - les en-têtes du bilan « Mois / Vendu / Bénéfice / Dépensé » (`src/bilanMois.js:26, 59-65`) ;
  - la phrase `desc` de `ScreenHead` (`Compta.jsx:1226, 5523`).
- **En cours ailleurs (statistiques, URSSAF) :** « URSSAF : pas su… », « À déclarer : pas su… », « Fin de décembre, à ce rythme », « médiane sur 90 ventes reçues » (`src/exportComptable.js:329`), `src/ArgentPlus.jsx:79-118`, `src/ecrans/Stats.jsx:2294, 2391`.
- `src/ecrans/Comptabilite.jsx` est autorisé à garder **842** textes en dur, record du dépôt.
- **Correctif :**
  - `L` (`libelles.js`) doit renvoyer `tr('notion.' + k)` au rendu, et non une table figée à l'import ;
  - `PERIODES_CA` et `TITRE_CARTE_CA` passent dans une fonction qui appelle `tr()` ;
  - `bilanMois.js` doit recevoir `tr` en paramètre.

### S1-5 · Les écrans des quatre sites gardent du français — Vestiaire confirmé, eBay et Leboncoin en partie confirmés
- **Vestiaire** (Annonces → Vestiaire, à 390 et à 1512) : toute la carte « Ta clé Photoroom » est en français (« Pas lue », « Je n'ai pas pu lire si une clé est rangée… », « Réessayer », « Coût et aide », « Ce que ça coûte », « Où la trouver », « Ouvrir Photoroom ↗ »). Le pied est aussi en français : « Pas encore de passage sur Vestiaire ».
  - Code : `src/ecrans/Vestiaire.jsx:171, 186, 194, 240-246` ; `src/App.jsx:24477`.
- **Leboncoin** (Annonces → Leboncoin) : « Tes annonces Leboncoin ne sont pas encore lues. Ouvre « Mes annonces » sur leboncoin.fr… ».
  - Code : `src/plateformes.js:54`.
- **eBay** (Annonces → eBay) : « Aucun compte eBay relié. ».
  - Code : `src/plateformes.js:61`.
- **Ventes, toutes plateformes** (1512) : « Vestiaire : ouvre tes ventes sur Vestiaire avec l'extension. » et « : pas encore » (repli « Toutes »).
- **Plausible (non rendu, compte eBay absent du banc) :** `src/ecrans/Ebay.jsx` (469 textes en dur), `src/ecrans/Leboncoin.jsx` (270), `src/ecrans/Vestiaire.jsx` (145), `src/ebayGestion.jsx` (113), `src/ebayRecherche.jsx` (75) (`scripts/traduction-plafonds.json`).
- Mes sites et l'onglet Vinted sont **en cours ailleurs**.
- **Correctif :**
  - `plateformes.js` reçoit `tr` (ou renvoie des clés) ;
  - migrer `Vestiaire.jsx` en premier : c'est le plus court et il est visible sans compte relié.
- Capture : `05-en-390-vestiaire-photoroom.jpg`.

### S1-6 · Les garde-fous ne peuvent pas voir ce français — confirmé (cause des cinq constats ci-dessus)
- `audit-traduction` F1 ne juge que les 100 fichiers « migrés ». F3 tolère **5 281 textes JSX en dur dans 164 fichiers**, avec un plafond par fichier :
  - `App.jsx` 567 ;
  - `Reglages.jsx` 605 ;
  - `Comptabilite.jsx` 842.
- Trois angles morts :
  1. **les modules `.js` purs** qui fabriquent des phrases (`smsColis.js`, `tesDonnees.js`, `etiquetteNumero.js`, `bilanMois.js`, `maSemaine.js`, `plateformes.js`, `boiteEmails.js`…) : environ **5 500 littéraux français dans 382 fichiers `.js`** de `src/` (estimation par motif, nouveautés comprises, à affiner) ;
  2. **les propriétés de composants qui portent du texte** : `l=` (`MaSemaine.jsx:151`), `desc=` (`Compta.jsx:1226`), `titre=` (`MeilleuresSources.jsx:102`), `libelle=` ;
  3. **les formats** : `'fr-FR'` en dur dans **370 appels** `toLocale*/Intl`, et `undefined` (la langue du navigateur, pas celle choisie) dans **69**.
- **Correctif :**
  - ajouter au CI un banc « traduction rendue » : la méthode de cet audit, avec des données inventées. Pour chaque écran et chaque langue, il compte les textes égaux à une valeur française dont la traduction diffère, et rougit si le nombre monte ;
  - étendre F2 aux propriétés `l|titre|libelle|desc|phrase|sous` ;
  - interdire `'fr-FR'` et `toLocale*String(undefined` hors de `src/i18n/` ;
  - baisser les plafonds à chaque lot.

### S2-1 · Les montants sont au format français dans toutes les langues — confirmé
- **Écran :** partout. En anglais : « 183,00 € » en héros d'Aujourd'hui, « 58,00 € » dans Ventes, « 30,00 € » dans Annonces. Le format attendu est « €183.00 ».
- En de, it et es, les milliers sont groupés par une espace (« 1 680 € ») au lieu de « 1.680 € ».
- Sur un même écran, `monnaie()` de `src/i18n` (113 appels, localisé) côtoie `montant()` (non localisé) : on voit donc les deux écritures mélangées.
- **Code :** `src/format.js:70` (`montant`), `:47` (`grouper`, espace insécable), `:95` (virgule et « € » en suffixe, écrits en dur), puis les alias `fmt`/`fmtE`/`fmtE0` (`format.js:105-107`). Le héros d'Aujourd'hui l'appelle par `chiffres.montant` (`src/natif/ecrans/Aujourdhui.jsx:111, 236`).
- **Correctif :** `montant()` délègue à `Intl.NumberFormat(localeCourante(), { style: 'currency', currency, minimumFractionDigits })` et garde ses options (`centimes`, `signe`, `vide`).
  - Le français reste identique à la sortie actuelle (U+202F au lieu de U+00A0 pour les milliers : vérifier `audit-composants`).
  - `coupe()` (Aujourd'hui) doit savoir séparer « € » placé **avant** le nombre.
- Capture : `01-en-390-aujourdhui-montant.jpg`.

### S2-2 · Les dates restent en français (ou suivent la langue du navigateur) — confirmé
- **Écrans et exemples en anglais :**
  - Ventes, tableau 1512 : la colonne Date dit « 12 déc. », et sur la même ligne la limite dit « around 19 Dec ». Code : `src/natif/ecrans/VentesBureau.jsx:18` (`toLocaleDateString(undefined…)`).
  - Annonces, tableau 1512 : « 10 déc. ». Code : `src/natif/ecrans/AnnoncesTableau.jsx:23`.
  - Messages, liste : « 15 déc. ». Code : `src/ordreConversations.js:62` (`'fr-FR'`).
  - E-mail ouvert : « jeudi 17 décembre 2026 à 09:49 ». Code : `src/BoiteEmails.jsx:59` (`quandLong`, `undefined`).
  - Sécurité des données : « Checked on this device on 17 déc., 09:54. ». Code : `src/coherence/CoherencePanneau.jsx:13` (`undefined`).
  - Version : « 17 décembre à 09:50 ». Code : `BUILD_ID`, `src/App.jsx:2170`.
  - Argent : « décembre 2026 recap ». Code : `src/ecrans/Compta.jsx:3864` et voisines. En cours ailleurs pour la partie URSSAF.
- `undefined` suit le **navigateur**. Un vendeur dont le navigateur est en français et qui choisit l'anglais voit donc deux langues dans la même ligne.
- **Correctif :** remplacer `'fr-FR'` et `undefined` par `localeCourante()`, ou utiliser `date()` / `heure()` / `dateRelative()` de `src/i18n/index.js:264-271`. Une règle d'audit l'impose (S1-6).
- Capture : `04-en-1512-ventes-dates-melangees.jpg`.

### S2-3 · E-mails : l'étiquette est traduite, mais la date qu'elle contient reste française — confirmé
- **Écran :** E-mails, à 1512, en allemand. L'étiquette dit « Frist abgelaufen (19 nov.) ».
- **Code :** `src/boiteEmails.js:527-536`. La phrase française est fabriquée d'abord, puis retraduite par expressions régulières (`FORMES`) : la partie capturée `(.+)`, ici une date française, est recopiée telle quelle. Un mot que les tables ne connaissent pas ressort en français (`return s`).
- **Correctif :** produire `{ cle, vars: { date: <ms> } }` à la source (`boiteEmails.js:332` et voisines) et formater la date au rendu avec `date()`. Ne plus jamais retraduire une phrase française.

### S2-4 · Les libellés partagés de `libelles.js` ne sont pas traduits — confirmé
- **Écrans :** Ventes et colis (« En route », « À envoyer » en `aria-label`), Argent (« Argent », « Vendu », « Bénéfice »), et toute la frise des colis (`src/design/friseFusion.js:37-41` : « Imprimé / Déposé / En route / Livré »).
- **Code :** `src/libelles.js:25-44` (`NOTIONS`), `:47` (`L` figé à l'import).
- **Correctif :** garder `NOTIONS` comme règle de vocabulaire, mais rendre le mot par `tr('notion.' + k)` ; les clés sont à créer dans les cinq langues. Faire de même pour `ETAPES_COLIS_FUSION`.

### S2-5 · Achats et Ventes sur ordinateur : phrases mi-anglaises, mi-françaises — confirmé
- **Achats, 1512 :**
  - la carte « Tes meilleures sources » ;
  - la ligne « Invested 5 040 € · 0 revendu sur 240 achetés », moitié anglaise, moitié française dans une seule phrase ;
  - « 150 ventes sans achat relié ».
  - Code : `src/MeilleuresSources.jsx:102` (titre par défaut), `:132` ; `src/SourcesAchats.jsx:47` ; `src/santeDonnees.js:64`.
- **Ventes, 1512 :** « 28 colis à vérifier ». Code : `src/ecrans/Comptabilite.jsx:24761`.
- **Organisation** (Paramètres → Stock et rangement) : « Paramètres / Organisation / Actualiser / Exporter ». Code : `src/operations/Operations.jsx:102`.
- **Correctif :** `tr()` avec pluriels (`{ one, other }`), et valeur par défaut `titre = tr('av3.sources')`. La clé existe déjà.

### S2-6 · Des libellés coupés par la langue (absents en français) — confirmé
Comparaison faite avec la passe française sur le même écran.

| langue | écran | texte | code | correctif |
|---|---|---|---|---|
| es | **barre latérale, 1512, sur chaque écran** (117 états) | « Estado de las accio… » | clé `menu.etat` / `natif.plus.etat` (`src/i18n/langues/es/menu.js`) | « Estado de acciones » ou « Acciones », ou permettre deux lignes |
| en, es, de | Achats, 390, tuiles | « In progress » (en) ; « Finalizadas », « Cancelada(s) », « Devolucion(es) » (es) ; « Abgeschlo(ssen) » (de) | `src/natif/ecrans/AchatsV3.jsx:335, 380` (clés `a3.*`) | variantes courtes (`a3.*Court`, comme `a3.retoursCourt`) ou libellé sur deux lignes |
| de | Achats, 390 | « 120 mit einem Verkauf zu verknüpfen » coupé | bouton `av3-relier-ligne` (`AchatsV3.jsx`) | « 120 zu verknüpfen » + `aria-label` complet |
| it | Aujourd'hui, 390, indicateurs | « Scontrino medio » coupé | clé `v4.ind.panier` | « Media ordine » ou « Scontrino » |
| es, it | Paramètres, 390 | « Verificación en dos pasos », « Compartir el stock con un ayudante », « Simular la creación de una cuenta », « Números de almacenaje » ; it : « Verifica in due passaggi », « Condividi lo stock con un aiutante » | rangées `vrm-set-lib` | autoriser deux lignes dans `vrm-set-lib` (le français tient sur une) ou raccourcir |
| de | Argent, 390 | « +5 % vs. Nov bis zum 17. » coupé | `n-v4a-gr-vs` | en cours ailleurs (statistiques) |
| de | Paramètres → Extension, 390 | « Angebote automatisch annehm… » | clé `oas.lib` | en cours ailleurs (automatismes) |

Captures : `08-de-390-achats-tuiles-coupees.jpg`, `10-es-1512-barre-laterale-coupee.jpg`, `09-de-390-extension-libelles.jpg`.

### S3-1 · Faux sens et calques — confirmé (dictionnaire)
- `v4.pm.l.automatisations-ext` en allemand donne « Der Erweiterung » : seul comme titre de groupe, c'est agrammatical. Proposer « Aus der Erweiterung » (en : « From the extension », correct). Capture `09-de-390-extension-libelles.jpg`.
- `oas.lib` donne en es « Ofertas aceptadas solas » et en it « Offerte accettate da sole » : calques de « toutes seules ». Proposer « Ofertas aceptadas automáticamente » et « Offerte accettate automaticamente ». **En cours ailleurs** (automatismes).
- Le même calque de « tout seul » revient : en « remove by itself the label of a cancelled sale » (`rt.cap.annulee`), it « Inviata da sola il {date} » (`fa.etat.envoyeeAuto`), es « quitar sola la etiqueta… ».
  - Correctif : relecture ciblée des valeurs qui traduisent « seul(e) ». Le motif `/\bsol[ao]s?\b|da sol[aoei]|by itself/` en trouve environ 400 (es), 190 (it) et 140 (en), dont beaucoup sont justes : à trier à la main.

### S3-2 · Français lu seulement par le lecteur d'écran — confirmé
- « colis à envoyer » et « 15 bordereaux à imprimer · 15 en attente de bordereau » (`.vrm-lu-seulement`, Ventes). Code : `src/PreparerColis.jsx:125` et voisines.
- « — ouvrir ses achats » (`MeilleuresSources.jsx:132`, `.vrm-sr-seul`).
- `aria-label` « Tous les sites » (`src/plateformes.js:43`), « Fermer la conversation » (`src/App.jsx:16718`).
- `title` « 150 ventes sans achat relié : comptées dans aucune source… ».
- Correctif : `tr()`. VoiceOver lit ces textes avec une voix anglaise, ce qui les rend incompréhensibles.

### S3-3 · Pourcentages : espace française en anglais — confirmé
- « −62 % » en héros d'Aujourd'hui (en attendu : « −62% »).
- Code : `src/natif/ecrans/Aujourdhui.jsx:115, 219, 684, 711, 811` (`+ ' %'`).
- Correctif : `nombre(x / 100, { style: 'percent' })`, ou une clé `fmt.pct`.

### S3-4 · Le guide Raccourcis iOS cite les noms français des actions — confirmé
- SMS de colis : « Obtenir le contenu de l'URL », « Exécuter immédiatement », « Entrée du raccourci ».
- Un iPhone en anglais affiche « Get Contents of URL », « Run Immediately », « Shortcut Input ».
- Code : `src/smsColis.js:52-61`.
- Correctif : une table de noms par langue, à vérifier sur un iPhone dans chaque langue.

### S3-5 · Divers — plausible
- La mention imprimée « Créé par vrm.center » reste en français dans les quatre langues (`tampons.contenu.mention`, `tampons.mention.toujours`). Cela peut être voulu (marque) ; sinon : « Created by / Creado por / Creato da / Erstellt von vrm.center ».
- L'état de l'article lu chez Vinted (« Très bon état ») s'affiche tel quel dans Annonces, en 1512 (« Size 36 · Très bon état »). Correctif : traduire par l'identifiant d'état Vinted (`status_id`), jamais par le libellé.
- Le dictionnaire français contient encore 205 clés avec « paire » ; les quatre langues les recopient (« pair », « Paar », « par », « paio »). C'est hors traduction (CLAUDE.md §7, 11 déc.), mais visible dans toutes les langues.
- La fiche d'un article ne liste que Vinted, Leboncoin et eBay (pas Vestiaire) : à vérifier par le chantier « fiche-sites », hors domaine.

---

## Ordre de correction proposé
1. **S2-1 et S2-2** : un correctif central chacun (`format.js`, puis `'fr-FR'` / `undefined` → `localeCourante()`). Ils corrigent des centaines d'endroits d'un coup.
2. **S1-1, S1-2, S2-4, S2-5** : petits fichiers, très visibles (titres, Ma semaine, `libelles.js`, Achats sur ordinateur).
3. **S1-5** : Vestiaire et `plateformes.js`, puis `Leboncoin.jsx` et `Ebay.jsx`.
4. **S1-3** : `Reglages.jsx` et ses panneaux. **S1-4** : `Compta.jsx` et `Comptabilite.jsx`, hors parties en cours ailleurs.
5. **S1-6** : le banc « traduction rendue » au CI et l'interdiction de `'fr-FR'`, avant le prochain lot, pour que rien ne revienne.
6. **S2-6, puis S3** : variantes courtes, relecture des calques, lecteur d'écran.

## Captures (données inventées du banc)
| fichier | constat |
|---|---|
| `captures-traductions/01-en-390-aujourdhui-montant.jpg` | S2-1, S3-3 |
| `captures-traductions/02-en-390-ma-semaine-francais.jpg` | S1-2 |
| `captures-traductions/03-en-1512-achats-titre-francais.jpg` | S1-1 |
| `captures-traductions/04-en-1512-ventes-dates-melangees.jpg` | S2-1, S2-2, S2-5 |
| `captures-traductions/05-en-390-vestiaire-photoroom.jpg` | S1-5 |
| `captures-traductions/06-en-390-securite-donnees.jpg` | S1-3 |
| `captures-traductions/07-en-390-sms-colis.jpg` | S1-3, S3-4 |
| `captures-traductions/08-de-390-achats-tuiles-coupees.jpg` | S2-6 |
| `captures-traductions/09-de-390-extension-libelles.jpg` | S2-6, S3-1 |
| `captures-traductions/10-es-1512-barre-laterale-coupee.jpg` | S2-6 |
