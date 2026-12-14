# 12 décembre 2026 — Le studio photo s'ouvre (branche `claude/studio-ouverture-12dec`)

Demande : le banc `studio-photo` avait 5 KO à 390 px sur « le studio s'ouvre depuis Annonces → fiche → Photos », sur la
tête de #1984 (studio-photo-11dec) comme dans le train #2002. Julien veut le studio en ligne et joignable.

## 1. Ce qui a été mesuré (app rendue, base INVENTÉE du banc, fausse caméra de Chromium)

| quoi | mesure |
|---|---|
| le banc sur le code du train, 390 | KO dès la rangée : `getByText('Salomon XT-6 blanc taille 40', { exact: true })` ne trouve rien (capture `studio-sans-rangee.png`) |
| le texte RÉEL de la rangée à 390 | « Salomon XT-6 blanc taille 40 · 42 » (`n-ar-titre`, `titreTaille` : maquette v4 02, « Modèle · taille ») ; à 1512 la table écrit le titre seul |
| le chemin du banc avec la rangée trouvée (texte puis « · taille ») | VERT à 390 et 1512 : rangée → fiche → « ⋯ » → Photos → « Prendre une photo » → studio (`[data-studio]`), toutes les étapes du banc |
| une seconde panne : le banc levait « route.fulfill: Fetch response has been disposed » | `_vercel.cjs` `brancher` rendait la promesse de `route.fulfill` SANS `await` : un contexte fermé (le `continue` d'après un KO) la faisait sortir du `try` en rejet non tenu ⇒ le processus tombait avant son bilan (2 KO vus ici avant la chute, 5 rapportés sur #1984 selon le moment où elle arrive) |
| le studio de #1984 (l'atelier, `src/atelier/Studio.jsx`, `[data-stu-viseur]`) à 390 | AUCUNE entrée : le « + » n'est plus dans la tête des onglets v4 au téléphone (9 déc.) ; Menu → « Photos » ouvrait la feuille « Préparer mes photos » d'avant l'atelier ; Menu sans tuile « Nouveau » ; banc `studio-coque` rouge à 390 pour la même raison (pas de `[data-nav-plus]`) |
| à 1512 | « Nouveau » (barre latérale) → « Photos » ⇒ viseur : 2 touchers, déjà vert |

Verdict : le banc `studio-photo` était PÉRIMÉ (le texte exact de la rangée), pas le code de la fiche. Mais le studio du
téléphone n'avait plus d'entrée : ça, c'était un vrai défaut, corrigé ici.

## 2. Ce qui change

- `src/App.jsx` (`groupesMenu`, Menu du téléphone v4) : la tuile « Photos » (`preparer-photos`, la même clé, la même place)
  ouvre LE STUDIO, comme le « Photos » du « + » : `ouvrirAtelierVente({ appareil: true })`. Grille → Photos = 2 touchers.
  La feuille « Préparer mes photos » reste joignable (Annonces → « ⋯ » → Préparer photos).
- `scripts/bancs/studio-photo.cjs` : la rangée cherchée par son titre puis au plus « · <taille> » (toutes les étapes
  d'après gardées, rien de retiré) ; + contrôle 9 « le studio en deux touchers » (390 : grille → Photos ; 1512 : Nouveau →
  Photos ; chaque toucher compté, le viseur reçoit l'image de la caméra).
- `scripts/bancs/_vercel.cjs` : `return await route.fulfill(...)`, et le repli ne lève plus si le contexte est fermé.
- CI : `studio-photo` ajouté aux bancs principaux (part 1), `DUREES_CI` 150 s (87 s mesurés ici par le lanceur).

## 3. Preuves

- Ancien banc sur le code du train : KO « le studio s'ouvre depuis Annonces → la fiche N°42 → Photos » (390), puis
  le processus tombe (`route.fulfill … disposed`).
- Nouveau banc sur le code du train SANS la tuile corrigée : 2 KO (« le studio (viseur) s'ouvre en deux touchers
  (Menu → Photos) », « son viseur reçoit l'image ») ; tout le reste vert.
- Nouveau banc avec la correction : « Tout est vert » (108 OK), aussi par `lancer-bancs.cjs` (garde réseau) : 87 s.
- Mutation : la tuile ouvre l'atelier sur « Publier » (`{ publier: true }`) au lieu du viseur ⇒ les 2 mêmes KO.

## 4. Pas fait / pas vérifié

- Depuis la FICHE, le studio d'avant (`StudioPhoto.jsx`, cadre + détourage) reste à 3 touchers (« ⋯ » → Photos → Prendre
  une photo) : pas changé (le dessin de la fiche v4 est validé).
- `studio-coque` (l'île du « + » à 390) reste rouge : elle décrit un « + » que la v4 a retiré de la tête au téléphone ;
  non touché (décision de dessin), pas en CI.
- `onglets-menu` est rouge sur des points de tête (O2, O3, O4, O13) sans lien avec la tuile Photos ; pas en CI.
- Rien sur un vrai iPhone (caméra réelle, permission d'iOS).

## 5. Revue des captures (12 déc., 2e passe)

- **Une seule explication** : « Détourée ici, sans rien envoyer. Vérifie les bords : la photo d’origine reste à côté. » (message)
  ET « « Détourer ici » : dans ce navigateur, sans envoi… » (note du bas) disaient la même chose. Le message devient court
  (`sp.m.detoureeIci` : « Détourée ici, sans envoi. Original gardé. », 5 langues) ; la note passe sous « Pourquoi ? ».
- **La tête de la feuille** (titre « Studio photo · N°… », « Changer d’article », ✕) reste collée en haut (`position: sticky`) :
  à 1512 comme à 390, la feuille défilait jusqu'à la caméra et le titre et le ✕ sortaient par le haut (titre à −217 px à 1512,
  −389 px à 390 ; le « Photos ✕ » vu à 390 était la feuille de l'atelier DERRIÈRE). + `FermeAuRetourUi` : le geste retour ferme le studio.
- Banc (contrôle 10) : titre et ✕ dans l'écran ET touchés au point de leur centre, caméra ouverte et après le détourage ;
  « sans envoi » une seule fois dans le texte visible. **Rouge sur le code d'avant** (4 KO : tête à 390 et 1512, explication ×2
  aux deux tailles), vert après (lanceur, 80 s).
- `textes-visibles` : rouge sur 7 écrans SANS rapport (Annonces, Compta, Stock, Messages : bandeaux longs), pas en CI ; le studio n'y est pas mesuré.
