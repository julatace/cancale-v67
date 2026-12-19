# 17 déc. 2026 — Extension cohérente (ext. 5.691.0, `etatunique` + `filtrestatut`, branche `claude/extension-coherente-17dec`)

Julien (17 déc.) : « Sur Vinted ça me dit de me connecter. Et après ça me dit de relier l'extension à Orion alors que je suis
sur ordinateur. Pareil, quand je clique sur le robot, ça met me connecter. Et quand je clique sur l'onglet VRM, ça m'ouvre bien
le bon compte […] il n'y a rien qui est cohérent. » Puis : « quand je suis sur l'extension, ça me met une nouvelle version
disponible et quand je télécharge, ça me met le téléchargement pour Orion. Je suis sur ordinateur. » Et : « je ne veux pas que
d'office tout soit validé […] je veux valider "en vente" et là ça m'affiche les ventes, mais pas devoir tout décocher ».

## 1. Les causes (mesurées sur le code de main, 5.676.0)

| incohérence | cause | correction |
|---|---|---|
| « Nouvelle version » télécharge le paquet Orion sur Chrome ; pas à pas « Orion → Extensions » | `MOTEUR_FIREFOX = typeof browser !== 'undefined'` : Chrome expose maintenant aussi l'espace `browser` aux extensions ⇒ le fond se croyait Firefox/Orion (`etatMiseAJour` : lien `VRM-Orion.xpi`, moteur `firefox`) ; panneau, fenêtre et robot choisissaient le pas à pas d'Orion sur `moteur === 'firefox'` | `PAQUET_EXT` (<paquet-regle>) lu sur le PAQUET : `__vrmOrionCompat` ⇒ `orion`, manifeste `gecko` ⇒ `firefox`, sinon `chromium`. Lien : zip Chrome / `VRM-Orion-dossier.zip` / xpi. `etatMiseAJour` rend `paquet` ; les trois écrans montrent le pas à pas d'Orion seulement pour `paquet === 'orion'` |
| même cause, invisible : le pont de vrm.center réinjecté après une mise à jour | `FICHIERS_PONT` ajoutait `compat-firefox.js` (absent du paquet Chrome) sur `typeof browser` ⇒ toute l'injection échouait : l'onglet VRM ne parlait plus à l'extension avant d'être rechargé | par `PAQUET_EXT` |
| « about:addons » dit sur Chrome (extension muette) | même test dans vrm-badge.js | manifeste `gecko` |
| le robot dit « Me connecter » alors que l'onglet VRM est sur le bon compte | son geste ouvrait `vrm.center/?tab=extension` SANS demande de liaison : l'app ne rend sa session qu'à une extension qui la demande (`demanderLiaison` : déconnectée par son geste ⇒ seulement sur une demande) | « Se connecter avec VRM » du robot (et du « retour » rassurant) = `lierAvecVRM`, le geste du panneau (demande posée, retour sur l'onglet du site) ; même libellé |
| le logo, en « pas su », ouvre la connexion | `actionLogo` : `v && v.connecte` sinon `ouvrirConnexion()` — `vrm: null` (jeton en cours de renouvellement) ouvrait le formulaire ; la carte posait aussi « Me connecter » sur `vrm: null` | « pas su » ⇒ la carte dit « pas su », relue 2 s plus tard ; le formulaire et « Me connecter » seulement sur `connecte === false` |
| robot et panneau en désaccord pendant un renouvellement lent | quatre lectures : robot 3 s d'attente, carte du logo et fenêtre/Accueil 1,5 s ; un renouvellement qui répond en 2 s ⇒ robot « relié », panneau/fenêtre « pas su » | `lienVrm()` (<lien-unique-regle>) : LA lecture (2,5 s), dont dérivent `lienVrmRobot`, `etatSite.vrm`, `etatConnexion` (fenêtre, Accueil). `etatExtension` (message `etatExtension`) : `lien` {etat relie·non·pas-su, raison, email, geste aucun·lier·attendre} + `appareil` {paquet, nav, systeme, telephone, lienMaj} ; `etat`, `etatConnexion`, `accueilEtat` portent le même `appareil` |

## 2. Le filtre de statut (<filtre-statut-regle>, vrm-badge.js)

Un composant (`fsMenu`, `fsBrancher`, `fsGarde`) pour Annonces et Commandes, sur Vinted, Leboncoin, Vestiaire (et eBay par le même
panneau) : par défaut AUCUNE case cochée = tout montré, « Tout » est la case cochée ; toucher un statut ⇒ seulement lui ; un
autre s'ajoute ; retoucher retire ; « Tout » remet à zéro ; retenu par liste et par site (`vrmFiltresStatut` dans
chrome.storage.local, try/catch ; un statut retenu absent de la liste est ignoré). Les attributs `data-ann-statut` /
`data-ven-statut` restent (bancs) ; `grand-panneau.cjs` jugé sur la nouvelle règle.

## 3. Preuves

- `scripts/audit-extension-coherente.cjs` (vrai fond en vm, sans navigateur) : 5 états — relié ordinateur (Chrome avec
  `browser`), relié Orion, pas relié, pas su, renouvellement lent (chaque surface sur un fond neuf) ; robot (`capteLien`,
  `robotEtat`), panneau (`etat`), fenêtre (`etatConnexion`), Accueil (`accueilEtat`), mise à jour (`miseAJour`), état unique.
  Après : vert. Sur main (`--src`) : rouge (Orion sur l'ordinateur, pont, renouvellement lent, geste du robot).
- `scripts/bancs/extension-coherente.cjs` (vrai vrm-badge.js + vrm-ui.js, état servi par le VRAI fond en vm, 1512) : connexion
  dans les 4 états (lien « Mettre à jour », jamais « Orion » sur l'ordinateur, « pas su » jamais « connecte-toi »), filtres sur
  Vinted, Leboncoin, Vestiaire, Commandes. Après : vert. `BANC_EXT=<main>` : rouge (lien Orion.xpi et pas à pas Orion dans le
  panneau sur Chrome, formulaire de connexion en « pas su », tout coché d'office).
- Captures : `scratchpad/ext-coherent/{avant,apres}/`.

## 4. Geste de Julien

Installer l'extension **5.691.0** (remplacer le dossier, ⟳ dans chaque Chrome). La 5.676 installée chez lui propose toujours le
paquet Orion à la mise à jour : télécharger directement https://vrm.center/VRM-extension.zip (une seule fois).
