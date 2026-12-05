# 5 déc. 2026 — Le mouvement des écrans (lot animations)

Julien : « Je veux une animation comme ça pour le site » (vidéo « Dashboard Animation UI », framer-motion). Décomposée par
la coordination ; réalisée SANS bibliothèque (Web Animations du navigateur), dans les règles écrites.

## Ce qui bouge

| quoi | où | règle |
|---|---|---|
| révélation au lancement (disque teinte des cartes depuis le coin + voile couleur de PAGE, jamais de noir, qui s’efface dès le départ) | `revelerLancement`, src/natif/useMouvement.js ; style `.vrm-revele-*`, src/natif/mouvements.css | une fois par chargement, 450 ms, ne capte aucun toucher, contenu transparent dès la 1re image |
| cascade d'entrée des blocs d'un écran | `useEntreeEcran(tab)` (coque `AppCoeur`), règles `blocsDeLEcran` / `animerEntree`, src/natif/mouvement.js | transform seul (montée de 10 px, sans échelle : une cible garde ses 44 px), 15 ms par bloc, 8 max, 220 ms ; les blocs arrivés dans les 400 premières ms seulement |
| chiffres d'Argent qui comptent | `useValeurQuiCompte` dans `Grand` (src/natif/ecrans/ArgentMois.jsx) | 320 ms, depuis la VRAIE valeur précédente de la session ; « pas su » jamais compté ; data-* = vraie valeur |
| barres et anneau d'Argent | src/natif/ecrans/argent-visuel.css | 160 → 320 ms |
| survol (ordinateur) | `.n-carte:hover`, src/natif/mouvements.css | +2 px, 150 ms, hors Ma journée |

Pas de réglage « Animations » (pas d'endroit naturel) : le réglage du SYSTÈME « réduire les animations » coupe tout.
Exclus : Ma journée (décision de Julien), Messages (chantier R9).

## Décisions (avec la coordination)

La vidéo montre ~60 ms de décalage et un fondu depuis 0 ; deux règles écrites de Julien l'interdisent (src/CLAUDE.md :
≤ 15 ms/élément, ≤ 120 ms ; 26 nov. : aucune opacité de départ, contenu lisible dès la 1re image). Coordination : suivre la
règle écrite ; si Julien veut plus visible, on change la règle avec lui.

## Preuves

- Banc `scripts/bancs/animations-ecrans.cjs` (mode exemple, 1512 et 390) : révélation posée, sans toucher, partie ≤ 1,2 s ;
  Argent, Ventes, Stock : rangs consécutifs, délais croissants (0, 15, 30…), transform seul, 220 ms, dernier départ
  ≤ 120 ms ; Ma journée et Messages : rien ; mouvement réduit : ni révélation ni cascade. **20 rouges sur main, vert après.**
- `scripts/audit-mouvement.cjs` : 12/12, **5/5 mutations** (compter depuis « pas su », sans plafond, mouvement réduit ignoré,
  opacité, Ma journée animée).
- Audits couleurs, style, boutons, poids du démarrage, traduction, quoi-de-neuf verts.
- Images : `docs/lancement/animations/` (révélation et cascade figées à 0/60/120/200 ms).
