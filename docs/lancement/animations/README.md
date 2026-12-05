# Animations des écrans (5 déc. 2026) — images pour Julien

Données INVENTÉES (mode exemple de l'app, `?exemple`). Chaque suite est figée à des instants précis (Web Animations en pause).

| fichiers | ce qu'on voit |
|---|---|
| `*-1-revelation-100ms / 250ms / 400ms` | l'ouverture : un disque (teinte des cartes) grandit depuis le coin sur un voile de la couleur de la page — jamais de noir — qui s’efface dès le départ ; le contenu transparaît dès 100 ms |
| `*-2-argent-cascade-0 / 60 / 120 / 200ms` | l'arrivée d'Argent : chaque bloc monte de 10 px (échelle 0,985 → 1), 15 ms après le précédent ; jamais transparent |
| `*-3-argent-fin`, `*-5-stock-fin` | l'écran posé |

Règles suivies (écrites par Julien, src/CLAUDE.md et décision du 26 nov.) : 15 ms par bloc, 8 au plus (≤ 120 ms), entrée 220 ms,
aucune opacité de départ, rien sur Ma journée ni Messages, rien quand le système demande « réduire les animations ».
Plus visible (60 ms, fondu) = changer la règle avec lui. Détail : `docs/passation/2026-12-05-animations.md`.
