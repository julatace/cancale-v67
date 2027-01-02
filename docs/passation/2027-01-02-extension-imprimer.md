# 2 janv. 2027 — « Imprimer » dans l'extension : fini la page blanche

Julien : « quand je sélectionne deux bordereaux à imprimer […] ça me fait une page blanche About Blank et on voit pas le processus, on voit pas du tout l'animation comme dans l'application […] exactement le même processus avec les mêmes règles […] numéro d'étiquetage VRM pour l'abonnement à 19,99 et 24,99 […] soit le titre, soit le dernier mot de la description. Mais ça, tu le demandes une fois ».

## La cause (mesurée)
Le panneau ouvrait `about:blank` (il passe devant), puis préparait le PDF dans l'onglet Vinted, désormais caché. pdf.js dessine par `requestAnimationFrame`, que Chrome n'appelle **jamais** dans un onglet caché : le rendu n'aboutit pas, la page reste blanche. Chromium nu, sans l'émulation de Playwright : onglet devant, dessiné en 25 ms ; `about:blank` par-dessus, jamais dessiné en 8 s. ⚠️ Playwright dit toujours « visible » : ce défaut ne s'y voit pas.

## Ce qui est en place
- `imprimerOuvrir` (background.js) range la demande (6 h, `storage.session`) et ouvre `imprimer.html`, page du paquet. Plus rien n'est injecté dans Vinted pour imprimer ; aucune permission ni ressource exposée en plus.
- `imprimer.js` : le déroulé de l'app au rythme réel, question des N° douteux, PDF réuni, « Imprimer », « Tout est sorti ? », « Il en manque » (eux seuls repartent), bordereau absent nommé avec sa raison. 20 bordereaux au plus (10 avant). Si l'onglet passe derrière, un secours remplace `requestAnimationFrame`.
- Dessin et mots recopiés de l'app : `scripts/recopier-page-impression-extension.cjs` (`--verifie`).
- 19,99 € et 24,99 € : le N° de VRM, sans question. 9,99 € : la question une fois (le titre, puis le dernier mot de la description), rangée dans `vrm_reglages_auto` (synchronisée avec `vrm_tampons`), modifiable par le bouton réglages à côté d'« Imprimer » et dans l'app (Réglages → Imprimante). Offre pas lue : jamais un N°, et c'est dit.
- Déplacer le tampon à la main reste dans l'app.

## Preuves
`scripts/bancs/ext-imprimer-page.cjs` : vraie extension, vrai panneau, bordereaux inventés, contenu du PDF relu. Rouge sur 8e8ba44d. Mutations rouges : secours d'onglet caché, déroulé, question à 19,99 €, plafond, N° double, ordre des choix.
