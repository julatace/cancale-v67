# 29 nov. — Favoris : le visuel et le côté pratique (ext. 5.462.0)

Branche `claude/favoris-visuel` (partie de `claude/ext-connexion-panneau`, 5.460.0). Données des bancs INVENTÉES.

## Ce que Julien a demandé
« Améliore le visuel et le côté pratique des favoris. » Avant : « les boutons sont nuls… tout doit être parfait »,
« rien de plus simple », « on doit juste voir ce qui a été envoyé point barre ».

## Ce qui change (présentation seule — `vinted-sync-extension/vrm-badge.js`, grand panneau « Favoris »)
- **Une action par rangée, dans SA colonne, à droite** (`actionF6`) : « Envoyer » (icône + verbe) sur un favori à contacter ;
  une coche verte sur un favori déjà contacté ; rien quand l'état dit tout (vendu, en attente, à vérifier : « C'est parti » /
  « Pas parti » restent dans l'état). Avant, le bouton était empilé sous l'étiquette d'état. Les conditions d'apparition sont
  EXACTEMENT celles de la 5.459.3 (« Reprendre et envoyer » après un « Tout arrêter » compris) : seule la place change.
- **L'offre se lit d'un coup d'œil** : « 55 € » puis « −10 % offre 49,50 € » ; le % est le % RÉEL sur le prix montré
  (`data-pct`) ; une offre remontée au plancher dit « prix mini » (ambre), l'ancienne phrase longue reste en info-bulle. La
  règle de l'offre (`offreFav6`, plancher prix mini sinon achat + 10 %) ne change pas.
- **Une phrase en tête, le reste sous « Pourquoi ? »** (`data-fav6-pourquoi`, fermé) : « Écris à ceux qui aiment tes articles ».
  Dessous, mot pour mot ce qui était affiché avant : messages uniques, dressing ancien, favoris cachés, les 8 protections
  (« Pourquoi c'est sûr »). Restent visibles : l'erreur, « ventes ailleurs pas revérifiées », « Reprendre les gestes ».
  « Personne n'a aimé deux de tes articles » (aucun lot) n'est plus affiché ; un lot, lui, l'est toujours.
- **Barre d'outils** : Statistiques et Réglages avec leur icône ; au téléphone, deux touches de 44 px à côté de la recherche,
  les segments en dessous. « Tout cocher » n'est plus doublé à l'ordinateur (la case de l'en-tête suffit).
- **Rangée au téléphone** : case · photo · titre (2 lignes) · « Envoyer » à droite ; dessous : acheteur · date, prix + offre,
  l'état. Rangées ~120 px (au lieu de ~190).
- **« Envoyés aujourd'hui »** sous la liste (`envoyesHtml6`) : chaque favori dont le registre du fond (`faits`, écrit AU
  geste) date d'aujourd'hui — heure, photo, personne, article, « offre 63 € » ou « message », une coche ; le plus récent
  d'abord. Rien de deviné : sans trace au registre, il n'y est pas.
- **Pendant l'envoi** : la carte d'envoi est une carte nette ; « Tout arrêter » n'est plus une barre noire pleine largeur ;
  une ligne lue de la file (`progres6`, `file.jobs`) : « ✓ 3 envoyés · 1 en cours · 11 à venir » ; le prochain (heure au
  hasard) reste dit par la ligne d'envoi et sur la rangée (compte à rebours).
- **La confirmation dit qui reçoit quoi** : « Envoyer » (rangée) et « Envoyer à N » ouvrent toujours l'étape 4 ; la barre
  « Sélection · Réduction · Message · Lancer » n'y est plus montrée (Retour ramène toujours aux étapes) ; sous le récapitulatif,
  la liste des N favoris : photo, personne, N° + article, « 55 € → 49,50 € » (`envLigneOffre`, la ligne de l'étape Réduction).
  Un seul bouton plein : « Lancer l'envoi (N) ».

## Ce qui NE change PAS
Règles d'envoi, plafonds (15 favoris/h, 50 actions/h, jour), pause au hasard 20–60 s, plancher, arrêt au captcha, compte de
l'onglet, « jamais deux fois la même personne pour le même article », « Envoyer » qui part directement (5.459.3). Aucune
écriture nouvelle, aucune lecture nouvelle : tout vient de l'aperçu, de la file et du registre déjà lus.

## Textes (5 langues, `vrm-ui.js`)
`f6_phrase`, `f6_pourquoi`, `f6_au_mini`, `f6_message_seul`, `f6_envoyes_jour`, `f6_p_envoyes`, `f6_p_encours`, `f6_p_avenir`,
`f6_qui_part`.

## Preuves
- Banc `scripts/bancs/panneau-favoris-tableau.cjs` : 227 contrôles verts (390 tactile et 1512, clair et sombre), dont V1–V6
  nouveaux : V1 une action par rangée à droite, aucune dans l'état ; V2 « −10 % offre 49,50 € », « −31 % offre 48 € prix mini » ;
  V3 une phrase, « Pourquoi ? » fermé puis ouvert (tout est là), aucun plein sans sélection ; V4 « Envoyés aujourd'hui » (rien
  avec un registre du 27, puis 2, le plus récent d'abord) ; V5 15 lignes « qui reçoit quoi », sans barre d'étapes, un seul
  plein ; V6 « ✓ 3 envoyés · 1 en cours · 11 à venir ». La lecture de visibilité tient compte d'un `<details>` fermé.
- **Rouge sur le code d'avant** (`BANC_EXT=` l'extension 5.460.0 de `git archive`) : 28 rouges, exactement les V.
- **Mutations** (6 à la fois, chacune attrapée) : « Pourquoi ? » ouvert d'office ; % retiré ; filtre « aujourd'hui » retiré ;
  « en cours » compté envoyé ; bouton en plus sur une rangée envoyée ; liste « qui reçoit » tronquée à 3 ⇒ 32 rouges.
- Audits verts : tous les `audit-favoris-*` (26), `audit-carte-extension`, `audit-coherence`, `audit-extension-zip`,
  `audit-traduction`, `audit-quoi-de-neuf`, `audit-couleur-panneau`, `audit-style-vintex`, `audit-extension-feuille`,
  `audit-vocabulaire-article`, `audit-connexion-panneau`, `audit-panneau-carte` ; `npm run build`.
- Captures : `docs/design/avant-apres/favoris-*-{avant,apres}.png` (liste 1512 et 390 clair/sombre, confirmation 1512 et 390
  sombre, envoi 1512) et `favoris-envoyes-aujourdhui-390-apres.png`, `favoris-pourquoi-1512-sombre-apres.png`.

Geste de Julien : installer **5.462.0**.
