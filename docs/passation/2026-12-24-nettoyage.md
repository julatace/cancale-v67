# 24 déc. 2026 · Nettoyage « ce qui ne sert à rien, dégagé » (branche `claude/nettoyage-24dec`)

Demande de Julien (23 déc.) : « ce qui ne sert à rien, dégagé ». Règle suivie : **on ne retire que ce qui est
prouvé mort** ; une fonction visible ou une règle n'est jamais retirée sans lui : elle est listée plus bas (§3).
`scripts/`, les audits et les bancs sont hors du périmètre (ni inventoriés, ni modifiés).

## 1. Méthode (les preuves)

- **Fichiers** : graphe d'imports statique (import, export from, `import()`, `new URL(…, import.meta.url)`,
  `import.meta.glob`, `@import` CSS, `require`) depuis `src/main.jsx`, `index.html`, `vite.config.js`, tout `api/`,
  `public/*.html|js` et tout `vinted-sync-extension/`. Les commentaires sont gardés dans la lecture : un nom cité dans
  un commentaire compte comme lu (prudent). Un fichier hors du graphe n'est retiré que si **aucun script ne le lit par
  son chemin** (un audit qui l'exécute ou le lit tomberait rouge).
- **Composants** : un composant (`function Nom(` / `const Nom = (`) dont le nom n'apparaît **qu'une fois dans tout
  `src/`** (sa définition), et zéro fois dans `scripts/`, `api/` et l'extension. Les `export default` sont exclus
  (importés sous un autre nom).
- **Clés de traduction** : une clé du français n'est retirée (des cinq langues) que si son texte exact n'apparaît dans
  aucun source (src hors dictionnaires, api, public, extension, vite.config, index.html), qu'aucun préfixe ou suffixe
  fabriqué ne la couvre (`'x.' +`, `` `x.${…}` ``, `+ '.y'`, littéral finissant par un point), qu'aucun de ses
  ancêtres n'est lu ni concaténé, et qu'**aucun fichier qui lit son domaine n'appelle une fonction de traduction sur
  une variable**. Aucune clé des 19 domaines fabriqués d'`audit-traduction` (C5) n'est touchée.
- **Zips publics** : aucun texte, lien, script, route (`vercel.json`) ni passation récente ne les sert.

## 2. Ce qui est retiré

| quoi | combien | octets |
|---|---|---|
| fichiers `src/` jamais importés | 9 : `favorisParCompte.js`, `styles-mode-vacances.css`, `design/favoris-clair.css`, `enAttente/prixPropose.js` (remplacé par `publier/AnnonceAutonome.jsx`), `natif/MiniCarte.jsx`, `annoncesInstantanee.js` + `AnnoncesInstantanee.jsx`, `styles-creer-vinted.css`, `designV2/ArgentMois.jsx` (remplacé par `natif/ecrans/ArgentMois.jsx`) | **58 389** (Tournee et CoucouCarte remis, voir §3b) |
| zips de test publics | 2 : `public/VRM-Favoris-Test.zip`, `public/VRM-Observateur.zip` | **32 556** |
| clés de traduction jamais lues | **659** × 5 langues | **230 027** |
| composants jamais rendus | 18 : App.jsx `CourbeVentes`, `EspacePlateforme`, `LigneAchat`, `BeneficeMoisCourt`, `AncreDefilement` ; `Squelette.jsx` `SqCarteMois`, `SqSegmente`, `SqPuces`, `SqGrille`, `SqTitreSection`, `SqTeteTache` ; `SecuriteComptes.jsx` `ChampHeure` ; `AchatsTableau.jsx` `PointEntier` ; `Vestiaire.jsx` `PhotoBaisseVc` ; `ComptesMails.jsx` `ToastCpm` ; `accueil-scenes.jsx` `SceneAilleurs`, `SceneMois`, `ScenePremier` (+ leurs commentaires) | ≈ **10 500** |

⚠️ `VRM-Observateur.zip` : la passation du 27 nov. avait donné à Julien l'adresse `vrm.center/VRM-Observateur.zip`.
Depuis le 14 déc. (`2026-12-14-extension-favoris-vc.md`), c'est le mode « Observer Vinted (10 min) » de l'extension qui
sert à mesurer. Le source reste dans `vrm-observateur-extension/` : un zip se refait en une commande si besoin.

## 3. Proposé à Julien (rien n'est retiré sans sa décision)

### 3a. Écrans ou blocs codés mais jamais affichés (aucun `<Nom` nulle part)
Ils ne se voient pas aujourd'hui. Les brancher ou les jeter ?
- `ToastNumeros` (App.jsx) : la bulle « N° donnés » après une numérotation. Ses fonctions qui posent le message tournent encore, mais rien ne l'affiche. À rapprocher de sa décision du 11 déc. (« pas de suggestion d'écrire les N° »).
- `AideReponseCoque` (App.jsx) : l'aide à la réponse dans une conversation.
- `ColisVestiaireBloc` (App.jsx) : le bloc colis Vestiaire.
- `LignePointEnvoi` (`SuiviEnvoi.jsx`) : la ligne du point d'envoi d'un colis.
- `LigneMemePhoto` (`MemePhoto.jsx`) : la ligne « même photo » d'un site.
- `FactureEnvoyeeIcone` (`FacturePro.jsx`) : l'icône « facture envoyée » sur une vente.
- `ReglageRemiseApprise` (`iaCinq/IaCinq.jsx`) : le réglage de la remise apprise.
- `MentionRecu` (`mentor/RecuAchat.jsx`) : la mention sur le reçu d'achat.
- `ContenuCarte` (`capteNotif/CarteCapte.jsx`) : le contenu d'une carte « l'extension a capté ».
- La feuille de style du mode vacances (`styles-mode-vacances.css`) n'était chargée par rien : retirée, sans effet à l'écran.

### 3b. Code retiré de l'app mais encore JUGÉ par un audit (le retirer = retirer aussi la partie de l'audit)
Aucun écran ne les charge. Les supprimer demande de toucher l'audit qui les lit : à faire en un lot, avec son accord.
- `src/communaute/CoucouCarte.jsx` — `audit-traduction` F1 (liste des fichiers migrés : un fichier absent est rouge).
- `src/Tournee.jsx` (la tournée, retirée le 19 nov., « 4 oui ») — lu par `audit-textes-courts` (T1 exige qu'il existe), `audit-politique-hotes`, `audit-stockage-sur`.
- `src/AlerteRelaisChange.jsx` — `audit-relais-change`, `audit-retraits-fiables`, `audit-point-verifie`.
- `src/natif/ecrans/LierArticleGrille.jsx` — `audit-relier-attente`, `audit-relier-facile`, `audit-fiche-sites`, banc `relier-attente`.
- `src/design/DisqueEventail.jsx` (le disque retiré le 17 nov.) — `audit-studio` S7.
- `src/design/ondulation.js` (plus importé depuis le 19 nov.) — `audit-onglets-rapides`.
- `src/favorisPilote/FavorisTableau.jsx` — `audit-pluriels-croises`.
- `src/favorisSansVente.js` (remplacé par `vendrePlus.js`) — `audit-favoris-sans-vente`.
- `src/baissePrix.js`, `src/baissePrixVestiaire.js` — `audit-baisse-prix`, `audit-vc-prix`.
- `src/atelier/reconnue.js` — `audit-atelier-paquets`.
- `src/connexions/etatConnexionCompte.js` — `audit-connexions-extension`.
- `src/republierSites/grilleLbc.js` — `audit-lbc-grille`.
- `src/photosGuidees.js` — `audit-photos-guidees` (vérifie justement qu'il reste DÉBRANCHÉ).
- `src/tamponRetour.js` — `audit-retours-litiges`.
- Seulement lus par des tests ou des bancs : `ApercuAnnonce.jsx` + `apercuAnnonce.js`, `colisVentesInstantanes.js`, `diagnosticFavoris.js`, `ebay/EbayPlus.jsx` + `ebay/ebayPlus.js`, `favorisOuverture.js`, `iaCinq/annoncesALancer.js`, `natif/ecrans/NotificationsTableau.jsx`.
- Composants dans des fichiers vivants, jamais rendus, mais lus par un audit : `RoomPlan`, `BeneficeJournee` (App.jsx), `EntreeJournalEmails`, `MemePhotoHote`, `BoutonRepublierAgir`, `CurseursPresentation`, `PublierGroupe`, `ArgentARevenirCourt`.

### 3c. GARDÉS exprès (hors du graphe de l'app, mais ce ne sont PAS du code mort)
Ce sont les SOURCES d'une règle recopiée dans l'extension ou ailleurs par un script : ne pas les retirer.
`src/commandeEtat.js` (`recopie-commande-etat`), `src/santeNote.js` (`audit-ext-5438 --recopie`),
`src/actionsExtensionGardes.js` (`recopier-gardes-extension`), `src/marque/vrmMot.js` (le tracé d'`index.html`,
`scripts/vrm-mot.py`), `src/bots.js` (la liste unique des bots = l'extension). Les licences
(`LICENCE-Inter-OFL.txt`, `LICENSE-Liberation.txt`) et les `README.md` / `CLAUDE.md` restent.

### 3d. Clés de traduction douteuses
1 432 autres clés ne sont lues par aucun texte exact, mais leur domaine est lu par une traduction fabriquée : on ne
peut pas prouver qu'elles sont mortes sans exécuter chaque écran. Gardées.

### 3e. Autres fichiers publics à regarder (non retirés : servis ou cités par un script)
`VRM-Orion-reference-5.319.0*` (3 fichiers, 1,8 Mo) et `VRM-Orion-diagnostic*` (3,1 Mo) sont cités par
`VRM-Orion-installation.txt` et des scripts Orion ; les dossiers sources `vrm-favoris-test/` (racine) n'ont plus de zip
ni de lien.

## 4. Vérifications

- Écrans montés (`tab===`) : 84 avant, 84 après (83 dans App.jsx), 40 écrans distincts, **la même liste**.
- Graphe d'imports depuis `main.jsx` + `api/` : 5 243 fichiers atteints avant et après ; les 4 imports relatifs non
  résolus (cités dans des commentaires) sont les mêmes avant et après : aucun import cassé par le nettoyage.
- Les 9 fichiers modifiés par le retrait des composants se lisent avec `@babel/parser` (JSX) ; les 5 dictionnaires se
  chargent dans Node (33 883 + 438 clés dans chacune des cinq langues, à l'identique).
- Audits node lancés un à un, tous verts : coherence, studio, onglets-rapides, quoi-de-neuf, extension-zip,
  langue-lancement, textes-courts, stockage-sur, coque-tablette, favoris-clair, politique-hotes, pluriels-croises,
  langue-hors-ligne, nouveautes-recentes, cles-demarrage, prix-accord, prix-mini-pose, traduction (61 verts).
- **Pas fait ici** (règle machine de l'orchestrateur du 24 déc. : ni build ni Chromium en local, machine saturée) :
  `npm run build`, la taille du paquet avant/après, `node scripts/lancer-audits.cjs` en entier et les bancs. À lancer à
  l'intégration du train : `npm run build && node scripts/lancer-audits.cjs`, puis les bancs de rendu des écrans touchés
  (`scripts/bancs/accueil*.cjs`, `ouverture-legere-2.cjs`, `design-v2-argent.cjs`, `relier-attente.cjs`, `app-tableaux.cjs`)
  à 390 et 1512 px (`scripts/bancs/README.md`).
