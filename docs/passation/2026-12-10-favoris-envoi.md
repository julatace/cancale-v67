# 10 déc. 2026 — Favoris : « on ne peut plus envoyer », « Envoyer fait rien » (extension 5.598.0)

Branche `claude/favoris-envoi-10dec` (fusionne `claude/vestiaire-ventes-10dec`, 5.597.0, pour qu'il n'installe qu'une fois).
Julien : « pourquoi on ne peut plus envoyer de message aux favoris », « il y a juste pas la possibilité de sélectionner, on
dirait que tout a été supprimé », puis « je sélectionne un favori Vestiaire et j'appuie sur Envoyer et ça fait rien ».

## La cause prouvée — J'aime Vestiaire

`vinted-sync-extension/vc-favoris-panneau.js` (`html()`, depuis 4d4d76e8bc, 28 nov., J'aime Vestiaire 5.459) : un toucher
sur « Envoyer à N » posait `confirme = true`. La barre collée en bas (`.fav6-bas`, `data-vf-bas`) DISPARAISSAIT
(`!confirme`) et la question « Écrire à N personnes… / Confirmer l'envoi » s'écrivait APRÈS la liste
(`${table}${conf}${bas}`), sans être collée. Avec quelques dizaines de J'aime, elle tombait hors de l'écran :
à l'œil, le seul effet du toucher était la barre qui s'efface. Rien ne partait, rien n'était dit.

Mesuré par le banc (60 J'aime inventés, vrais clics souris à 1512 px, vrais touchers à 390 px) sur le code
d'`origin/main` (654df8fba9) : « Confirmer l'envoi » à **4 162 px** du haut pour un écran de 900 px (1512), à **8 268 px**
pour 844 px (390) ; `vcFavEnvoyer` jamais envoyé. 4 rouges.

Le banc d'avant (`panneau-vestiaire-jaime`) ne le voyait pas : 8 lignes seulement, clic par `el.click()`, aucune mesure
de position.

## Le correctif

La question prend la place de la barre : même conteneur collé `.fav6-bas` (`vf6-conf-bas`, `data-vf-conf-bas`), toujours
à l'écran. Rien d'autre ne change : rien ne part avant « Confirmer l'envoi » (contrôlé), aucun garde-fou, aucune cadence.

## La preuve

- `scripts/bancs/favoris-envoyer-visible.cjs` : le vrai `vrm-badge.js` + `vrm-ui.js` + `vc-favoris-panneau.js` sur une
  fausse page fr.vestiairecollective.com ; E1 case touchable et barre « Envoyer à 1 personne » visible, E2 « Confirmer
  l'envoi » DANS l'écran et touchable (`elementFromPoint` dans la racine fantôme), E3 rien avant, `vcFavEnvoyer`
  `confirme` avec CETTE personne après. Origin/main : 8 verts, 4 rouges ; après : 12 verts, 0 rouge.
- Mutation : retirer le conteneur collé (la question revient en simple `<div>` après la liste) ⇒ 4 rouges.
- `panneau-vestiaire-jaime` : mêmes 51 lignes avant/après ; `panneau-favoris-tableau` : 313 contrôles verts.

## Les autres chemins regardés

- **Vinted (grand panneau)** : la confirmation est une feuille `position: fixed` (`feuilleFav6`, `.fav6-voile`) — à l'écran
  par construction ; banc `panneau-favoris-tableau` vert.
- **Leboncoin « Leur écrire »** : la confirmation (`data-lbc-int-confirme`) prend la place même du bouton touché, et
  l'issue est dite (`li_parti` ou la raison, `envoyer6` rend toujours). Rien à corriger. Reste : le bouton grisé quand
  aucun texte n'est écrit ne dit pas pourquoi (le champ est juste au-dessus).
- **App → Favoris** : ouvre le panneau de l'extension (`ouvrirPanneau`, `panneaucomplet` 5.410) ; Messages → Favoris
  (`PiloteFavoris`) exige 5.560 (`favorispilote`). Au téléphone / Orion la liste est en lecture seule (décision du 10 déc.).
- **Vieille extension** : le serveur refuse depuis le 7 déc. toute extension < 5.561 (`VERSION_FAVORIS_MIN`, sa décision) —
  une file d'un compte s'est arrêtée sur « Mets à jour l'extension VRM (5.561 ou plus) ». Les Chrome de Julien ce soir :
  deux en 5.594, d'autres encore en 5.586 / 5.582 / 5.581 / 5.553.
- **« Tout a été supprimé »** : sur un de ses comptes Vinted, toutes les annonces sont vendues (aucune en vente, lecture
  complète du 9 déc.) ; ses favoris portent tous sur des articles vendus ⇒ liste à cocher vide, le panneau le dit
  (« Personne à qui écrire… plus en vente »). Pas un défaut de code. Un compte sans réglages favoris
  (`vrm_favoris_reglages`) reçoit `bloque/reglages` : pas de liste tant que ses messages ne sont pas écrits.

## Geste de Julien

Installer la **5.598.0** dans CHAQUE Chrome (remplacer le dossier, puis ⟳), retirer les vieilles 5.553–5.586.
