# Revue de design n° 2 — Achats, Argent (Statistiques, Factures), Stock — 24 déc. 2026 (`claude/revue-design-2-24dec`)

Demande de Julien (24 déc.) : « regarde toute l'application, les défauts de cohérence, les bugs visuels… plus simple et
plus minimaliste… c'est une application que les gens payeront ». Périmètre de cette branche : Achats, Argent (Statistiques,
Factures, Déclarer, Année) et Stock, avec leurs feuilles. Les trois retouches de Statistiques sont faites ailleurs
(`claude/stats-retouches-24dec`) : pas touchées ici.

## ⚠️ État : revue VISUELLE pas faite — machine saturée

Aucune capture n'a pu être prise pendant cette session (24 déc., 9 h 50 → 13 h UTC) :
- `npm run build` tué par le système à chaque essai (code 137, mémoire), 8 essais, y compris avec
  `VRM_SANS_NOMS=1 --minify false`, `--max-old-space-size` de 2,5 à 6 Go et le verrou partagé
  `/tmp/claude-0/verrous/build.lock` : charge de la machine 140 à 175 pour 4 cœurs, une trentaine de `vite build` lancés
  en même temps par d'autres sessions ;
- le serveur de développement (`npx vite`, `BANC_URL`) a démarré en 127 s, puis son esbuild a été tué ;
- Chromium plante dès l'ouverture d'une page (« Target crashed », même `about:blank` dépasse 300 s).

Donc **aucun code de l'app n'a été changé** sur cette branche : la règle §6 (« regarder la capture fait partie du test »,
« un contrôle doit échouer sur le code d'avant ») ne pouvait pas être tenue, et corriger un écran sans le voir est ce que
Julien reproche. Ce qui est livré :

1. `scripts/bancs/_revue-2-captures.cjs` — les captures du périmètre, prêtes à relancer sur une machine calme :
   ```bash
   npm run build
   SHOTS=docs/passation/captures-revue-2 node scripts/bancs/_revue-2-captures.cjs
   # sous-ensembles : ECRANS=achats,argent,annee,declarer,stats,factures,stock
   #                  ETATS=plein,vide,gratuit,extension  (+ chargement avec BANC_LENT=6000, erreur)
   #                  LARGEURS=390,1512  THEMES=clair,sombre  BANC_DIST=<autre dist> (avant/après)
   ```
   Réglage « comme Julien » (`_comme-julien.cjs` : base v4 inventée, trois comptes, photos dessinées), offres fermées par le
   même faux serveur d'abonnement qu'`etiquetage-vendeur.cjs` (Gratuit en aperçu, Extension 9,99 €). Données inventées
   seulement. Avec `BANC_URL`, chaque contexte reçoit des délais de 10 min (serveur de développement lent).
2. Les défauts trouvés en LISANT le code (ci-dessous), à confirmer sur capture avant d'y toucher.

## Propositions (trouvées dans le code, une phrase chacune)

1. **Pluriels fabriqués par un « s » collé à un texte traduit** — `{tr('stock.rangee3')}{n > 1 ? 's' : ''}` donne
   « storeds », « eingelagerts », « sistematos » : Stock (`src/ecrans/Stock.jsx` l. 1327-1334, la pop-up « Annonces
   actuelles »), Argent (`src/ecrans/Compta.jsx` l. 2471, 3198, 3204, 3335, 3486, 3773, 3790-3791, 4961) et Statistiques
   (`src/ecrans/Stats.jsx` l. 1103, 1181, 1883 — à laisser au chantier de Statistiques) ; remède : des clés `{ one, other }`
   (`tr(clé, { n })`, comme `stock.rangees`). Invisible tant que le choix de langue est fermé (`CHOIX_LANGUE_OUVERT = false`).
2. **Textes du Stock hors `tr()`** — le bloc « Hors connexion » (l. 1272-1275 : trois phrases de plus de 8 mots dans une
   carte), « N articles revenus d'un retour » et « Remettre en ligne » (l. 1389-1391), la phrase de la pop-up « Annonces
   actuelles » (l. 1325) et les choix de déplacement de case (l. 810, 827) restent en français dans toutes les langues ;
   `Stock.jsx` et `Compta.jsx` ne sont pas dans `MIGRES` d'`audit-traduction.cjs`, rien ne le voit.
3. **Le bloc « Hors connexion » du Stock dit trois phrases** là où la règle en veut une (≤ 8 mots) : garder « Hors
   connexion · état du {date} » et passer le reste sous « Pourquoi ? ».
4. **Le bouton « supprimer » d'une ligne de Compta** (`Compta.jsx` l. 3998) est un `inline-flex` posé à la main avec
   `marginRight: -10` : l'anti-motif de `src/CLAUDE.md` (« une règle de base pour tous les boutons ») ; à passer par
   `.sb-rond` et à vérifier qu'il ne dépasse pas de sa carte à 390 px.
5. **À regarder en premier sur capture** (ce que la lecture ne peut pas trancher) : les états Gratuit et 9,99 € d'Argent et
   de Factures (extrait net + flou, un seul bouton plein), Achats vide (une phrase, un geste), Stock à 390 px clair (les
   capsules « à confirmer », ton « ambre » d'`InfoPop` : vérifier qu'il n'est plus orange), et les feuilles d'Achats
   (`paletteV4`) en clair.

## Geste de Julien
Aucun. Relancer la revue (captures puis corrections) sur une machine qui n'est pas partagée par trente builds.
