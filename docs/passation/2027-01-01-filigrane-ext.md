# 1er janv. 2027 — Extension : le filigrane qui ne peut pas être posé arrête tout (5.827.0)

Branche `claude/v25-filigrane-ext`, base `claude/v25` (135bbb3daf). Ni version ni zip touchés.

## Filigrane (`<filigrane-tenu-regle>`, `vinted-sync-extension/background.js`)
- `filigranePour(uid, exception)` rend `null` seulement si c'est PROUVÉ éteint (ou l'article est « sans »), la préparation, ou
  `{ erreur, code, raison }` : `lecture` (pas relu et aucun réglage ALLUMÉ gardé ici ; un « éteint » gardé ne prouve rien), `vide`, `logo`
  (avec un texte aussi : il a demandé les deux), `illisible`. Pas relu mais gardé allumé ici ⇒ celui-là sert, comme avant.
- Une photo qui ne le prend pas (ni posé, ni déjà là) lève : elle ne part jamais sans.
- Trois chemins, arrêt avant toute requête : publier un article, republier par les requêtes de la page, republier par le formulaire (et refaire
  un brouillon). Par les requêtes, toutes les photos sont préparées AVANT la première requête.
- Codes : `filigrane` (réglage à refaire : la série et le lot s'arrêtent), `filigrane-lecture` (la série attend et réessaie ; le lot de brouillons
  s'arrête), `filigrane-photo` (cet article seul est mis de côté). Phrase en 5 langues (`rz_filigrane*`, `rt_c_filigrane`).
- Exception par article : `payloadDepot` transmet `fiche.filigrane` ; capacité `filigranearticle: '5.827.0'` ⇒ l'app ouvre le choix seule.

## « À retirer ailleurs »
`rpTableau` rangeait tous les articles sans N° sur UNE rangée. Maintenant une rangée par article : le lien prouvé (`parLien`, publié par
`claude/v25-deux-sens`), sinon l'annonce elle-même, jamais le titre ; le titre s'affiche à la place du N°.

## Preuves
- `audit-filigrane-arret` (nouveau) : 71 verts ; 61 rouges sur 135bbb3daf ; `--prouve` : 8 mutations.
- `audit-retirer-partout` T1, T2 : rouges avant, verts après ; 2 mutations de plus.
- Banc `retirer-partout-panneau` : déjà rouge avant (56 sur 80 : l'Accueil ne montre plus ce tableau) ; remis sur la feuille d'Automatisations.
  Vinted vert sauf la note Vestiaire (repliée sous « Pourquoi ? ») ; sur leboncoin.fr il reste rouge (le panneau n'y a plus cette feuille).

## Limites
- Republier ne connaît pas l'exception d'un article (elle est sur la fiche) : le réglage du compte s'applique.
- Publier : la grille des tailles de Vinted est encore LUE avant qu'une photo refusée arrête tout ; rien n'est envoyé.
- Leboncoin et Vestiaire n'appellent pas `filigranePour` (point 7) : avant de les rouvrir.
