# 15 déc. 2026 · Extension iPhone : le logo, le robot et ce qu'il a capté (ext. 5.654.0)

Julien (15 déc.) : « je veux que sur iPhone on n'ait pas accès à toutes les infos comme sur ordi, juste le logo de l'extension,
le robot et ce que l'extension a capté, toujours dans le style de l'app ».

## Ce qui change (iPhone seulement : paquet Orion, `VRM_UI.telephone()` / `__vrmOrionCompat`)
- **Le panneau** (logo VRM sur vinted.fr, leboncoin.fr, vestiairecollective.com) : plus de barre ni de pages (Accueil, Favoris,
  Commandes, Messagerie, Plus, Paramètres). Un seul écran (`telPanneauHtml`, vrm-badge.js) :
  1. en tête, le logo VRM et la croix ;
  2. le robot (le MÊME dessin que celui des pages, vrm-capte.js), content quand il a capté quelque chose :
     « Bravo, N choses captées ! » + « Tout est dans VRM · envoyé à 14:32 » ; rien ⇒ « Rien de nouveau pour l'instant. » ;
     lectures gardées faute de réseau ⇒ dit ; pas relié ⇒ « Je ne suis pas relié à VRM. » + « Se connecter avec VRM » ;
     VRM muet ⇒ « VRM ne répond pas, je garde tout. » + « Réessayer » ; journal pas relu ⇒ le dit (jamais « rien ») ;
  3. « Depuis ta dernière visite » : les tuiles par sorte (Ventes, Achats, Messages…), chacune ouvre l'écran de VRM.
  Source unique : `accueilEtat` du fond (le journal `vrmCapteJournal` = écritures ACCEPTÉES par la base). Rien de nouveau lu.
- **La fenêtre de l'icône** (Orion iPhone) connectée : le logo (en-tête), le même robot et les mêmes tuiles, plus
  « Se déconnecter » discret. Plus de « Ouvrir le panneau », de bilans, ni de diagnostic des favoris.
- Dessin partagé : `VRM_ACCUEIL.telephone` (vrm-accueil.js), mots en fr/en/es/it/de.
- L'ordinateur ne change pas (panneau complet). Le robot des pages et les bandeaux ne changent pas.
- Pas connecté : la connexion d'avant (panneau flouté + feuille) reste, inchangée.

## Preuves
- `scripts/bancs/extension-iphone.cjs` réécrit (I1–I3 = la nouvelle règle ; I4 : l'ordinateur garde tout — l'ancien I4
  « Ici, je peux à l'ordinateur » était déjà rouge depuis le panneau simple du 12 déc.) : 24 verts, clair et sombre ;
  `--prouve` 4/4 mutations rougissent. Images : `scripts/bancs/captures/extension-iphone/390-*-iphone.png`.
- Audits verts : extension-zip, coherence, traduction, quoi-de-neuf, extension-v4, couleur-panneau, article-pas-paire,
  extension-navigateurs.
- Pas vérifiable sans un vrai iPhone : le rendu réel dans Orion (zones sûres, police).

## Geste de Julien
Installer l'extension **5.654.0** sur l'iPhone (Orion : `VRM-Orion-dossier.zip`, remplacer le dossier).
