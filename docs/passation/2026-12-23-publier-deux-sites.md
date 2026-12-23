# 23 déc. 2026 — « Publier sur 2 sites » : Vinted et eBay, un formulaire à deux colonnes

Branche `claude/publier-deux-sites-23dec` (part de `claude/nouvel-article-anime-23dec`, VRAI merge de
`claude/vinted-ebay-archi-23dec`). Pas de PR : l'intendant du train embarque. Banc `scripts/bancs/publier-deux-sites.cjs`.

## Ce qu'a dit Julien
« publier à la fois en même temps sur eBay et sur Vinted… si c'est pas bon sur Vinted, je publie quand même sur eBay… attendre
pour Vinted si l'extension n'est pas encore connectée » ; « voir le déroulé pour les deux : le titre, le côté Vinted, le côté eBay
à chaque fois ».

## Ce qui est construit
- **`src/publier/PublierDeuxSites.jsx`** (feuille pleine, chargée à la demande) : étapes Photos → Titre → Spécificités → Prix →
  Aperçu, puis le suivi. Photos = le composant partagé `src/enAttente/SourcesPhotos.jsx` (galerie, prise de vue du Studio,
  « Déjà photographiés »). À l'ordinateur (≥ 900 px) deux colonnes côte à côte (feuille élargie à 1 120 px) ; au téléphone deux
  onglets collants « Vinted | eBay » avec le nombre de champs qui manquent. Cases « Vinted » / « eBay » en tête (un seul, ou les deux).
- **`src/publier/deuxSites.js`** (pur) : `formDepuisFiche` / `ficheDepuisForm` (côté Vinted = la fiche, côté eBay =
  `fiche.sites.ebay` : catégorie, attributs, titre, prix, état eBay) ; `appliquerAussi` champ par champ (titre coupé à 80 au dernier
  mot, état Vinted → ConditionID eBay 1000/1500/3000, « Occasion » ne redevient JAMAIS un état Vinted choisi à sa place, marque /
  taille / couleur seulement vers un attribut d'eBay du même nom et dans SA liste fermée) ; `manquesSite` (Vinted : la règle du dépôt
  `manquesDepot` ; eBay : photos, titre ≤ 80, SA catégorie, état eBay, chaque attribut requis de la taxonomie NOMMÉ, prix — attributs
  pas lus ⇒ jamais prêt) ; `planSite` (indépendant de l'autre site) ; `libelleDeux` ; `motCote` ; `gardeEnvoi`.
- **Envoi** : Vinted ⇒ la file existante `vrm_aussi_file` (`demandesFile` + `mettreEnFileAussi`) ; extension pas connectée pour une
  raison passagère ⇒ tâche `attendre: true`, « en attente », part à l'allumage ; « En ligne » seulement RELUE (`vusEnLigne`,
  dressing). eBay ⇒ `preparerEbayEnAttente` (brouillon `VRM-{N°}`, livraison gérée par eBay, payée par l'acheteur) puis
  `publierBrouillonEbayMaintenant` (frais > 0 ⇒ « Accepter X € de frais » ; coupure ⇒ « Vérifier », même brouillon, même UUID).
  Les deux partent en `Promise.allSettled` : un refus d'un côté n'arrête jamais l'autre. L'état est rangé dans `fiche.atelierPub`
  (même forme que l'atelier : « En attente » et la reprise le lisent) + `atelierPub.deux.plans`.
- **Idempotence** : garde synchrone par geste (`gardeEnvoi`), l'article neuf créé UNE fois (`refFicheId`), la file refuse une
  seconde tâche active par site et N°, le brouillon eBay est unique par N°, la feuille rouverte sur un article lancé montre le suivi.
- **Portes** : eBay « Bientôt » pour un client (`usePlateformesOuvertes`), l'offre (`verrouOffre` + `plateformeDansOffre` :
  Gratuit ⇒ eBay hors offre), la porte de l'extension (`agirMaintenant`). Garde du prix : sous le plancher (achat connu) ⇒ confirmer.
- **Petits ajouts aux chemins eBay** : `preparerEbayEnAttente(M, f, { titre, prix, etatEbay })` et
  `preparerBrouillonPartout(p, { etatEbay })` (le ConditionID choisi passe devant la traduction, seulement s'il est dans les états de
  SA catégorie). Sans ces options : comportement inchangé.
- **Points d'entrée** : `src/publier/ouvrirPublication.js` — `ouvrirPublication({ article, sites, depuis, sourceRect })`,
  évènement `vrm:publication` (hôte `HotePublication` dans `src/App.jsx`) ; à la validation `vrm:publication-lancee`
  { ficheId, numero, sites, depuis, sourceRect } (forme convenue avec l'agent de la navigation, qui jouera l'animation depuis
  `sourceRect`). « Créer une nouvelle annonce » → écran « prêt » → « Publier » ouvre ce formulaire (`depuis: 'creer'`).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/publierDeux.js` (118 clés). Quoi de neuf : `publier-deux-sites` (sites eBay).
  Au passage : deux rouges d'`audit-quoi-de-neuf` venus du merge (ordre des lignes du 22 déc., `offres-finales` en double) réglés.

## Banc (`node scripts/bancs/publier-deux-sites.cjs`, `--prouve` pour les mutations)
eBay SIMULÉ, aucun appel réel. A les deux OK · B Vinted refusé / eBay OK · B2 champ Vinted manquant · C extension absente ⇒ file ·
D double clic (annonce neuve), coupure eBay ⇒ « Vérifier », réouverture · E champ eBay requis manquant ⇒ bloqué, nommé ·
F Gratuit · G eBay fermé au client. Mutations : eBay qui attend Vinted, « en ligne » sans relecture, file ignorée, garde de double
envoi retirée, attribut requis ignoré, offre ignorée, « Bientôt » ignoré, titre eBay non coupé.

## Mesuré (23 déc.)
- `publier-deux-sites` : 49 verts, 0 rouge ; `--prouve` : les 8 mutations rougissent.
- Voisins : `nouvel-article` 165/0, `en-attente` 140/0 ; audits `quoi-de-neuf`, `traduction`, `traduction-glossaire`,
  `article-pas-paire`, `style-vintex`, `icones`, `ebay-publier` (58/58), `fonctions-api` verts ; `vite build` passe.
- ⚠️ `atelier-publier` : 8 rouges (P1512 : `[data-atvp-publier]` absent) — les MÊMES sur le merge d'avant ce lot
  (`11e8f40e9e`, arbre copié et lancé à part) : préexistant, pas causé ici.

## Ce qui N'EST PAS fait
- Côté Vinted, la catégorie est un champ texte (le chemin) : l'arbre réel de Vinted (`FeuilleArbre`) n'est pas encore branché ici
  (l'atelier l'a). La taille n'est pas jugée sur la grille de Vinted dans ce formulaire (`grille` = null).
- Leboncoin et Vestiaire restent dans l'atelier (« Où vendre »), pas dans ce formulaire à deux colonnes.
- L'animation qui suit la validation appartient à la navigation (évènement fourni, rien dessiné ici).

## Geste de Julien
Aucun.
