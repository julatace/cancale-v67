# 13 déc. 2026 — Plus aucune animation (app et extension 5.644.0)

Branche `claude/sans-animation-13dec`. Décision de Julien : **« je veux qu'on n'ait plus d'animation »**.

Remplace, pour le MOUVEMENT seulement, tout ce qui l'avait demandé avant : `2026-12-05-animations.md` (révélation au
lancement, cascade d'entrée, chiffres qui comptent), `2026-12-03-animations-voyage.md` (l'île qui s'ouvre et se resserre :
ses ÉTATS restent, ils changent d'un coup), `2026-11-30-apparition-fluide.md` (`src/entreesCalmes.js`, supprimé), les
fondus de photos, d'onglets, de feuilles, les squelettes à reflet, les démonstrations de l'accueil.

## La règle

- **Rien ne bouge** : pas de transition CSS, pas d'`@keyframes`, pas de fondu ni de glissement d'apparition, pas de
  compteur qui défile, pas de texte qui se tape, pas de rebond, pas de `scroll-behavior: smooth` ni de
  `behavior: 'smooth'`, pas de roue qui tourne (un « en cours » est un texte ou un point fixe), pas de Web Animations
  (`.animate(`), pas de View Transitions, pas de boucle `requestAnimationFrame` qui fait avancer quelque chose dans le
  temps.
- **Les gestes restent** : glisser une ligne, tirer une feuille, tourner le Stock 3D au doigt. La chose suit le doigt ;
  lâchée, elle se POSE à sa place d'un coup.
- **L'état final s'affiche d'un coup.** Une animation qui gardait sa dernière image (`forwards` / `both`) a été remplacée
  par cette dernière image (rien ne disparaît, rien ne reste caché).
- **Une minuterie n'est pas une animation** : trois « apparaît après N s » étaient écrits en animation CSS à retardement ;
  ce sont maintenant des minuteries JS (aucun mouvement) :
  - la phrase « Ça prend plus de temps que d'habitude » + « Recharger » à 8 s (`public/demarrage-lent.js`,
    `#vrm-demarrage[data-boot-lent]`) ;
  - le chiffre resté 15 s en lecture rend son « — » et sa raison (`src/attenteFinie.js`, `[data-attente-finie]`,
    src/styles-chiffre-attente.css) ;
  - les vignettes : elles ne sont plus cachées en attendant leur chargement (le filet de 1,5 s n'a plus lieu d'être).
- **Stock 3D** : la scène se tourne au doigt (geste) ; plus d'inertie (`enableDamping = false`), les vols de caméra
  (vue de dessus, retour, aller à un meuble), la chute des boîtes et leur sortie se posent d'un coup. La boucle qui
  DESSINE la scène reste (dessiner l'image que le doigt tourne n'est pas animer).

## Comment

1. **À la source**, `scripts/retirer-animations.cjs` (outil de passage unique, relançable : il ne trouve plus rien) sur
   toutes les feuilles de style ET le CSS écrit dans des chaînes (JS, JSX, HTML) : 1 819 retraits dans 210 fichiers.
   Les @keyframes partent ; `transition*` part ; `animation*` part, ou laisse sa dernière image si elle la gardait ; une
   animation à délai ≥ 5 s ou de durée ≤ 1 ms (une minuterie) est laissée pour la main (les trois ci-dessus).
2. **À la main**, le mouvement en JS : clés de style JSX (`transition: '…'`), `el.style.transition = 'none'`,
   `behavior: 'smooth'` → `'auto'`, `.animate(` (feuilles `SheetShell`, photos qui volent d'« En attente », vol du Stock
   v2, rangées d'Ajout de compte, fondu d'onglet `passageOnglet`, robot et bandeaux de l'extension `vrm-capte.js`,
   compteurs de l'accueil `vrm-accueil.js`, jetons de `vrm-bilan.js`), les compteurs `requestAnimationFrame`
   (`CountUp`, `CountUpEuro`, `useCompte`, `useDefile`, `Compteur` des simulations), `src/natif/mouvement.js` et
   `useMouvement.js` (crochets gardés, plus rien ne bouge), `src/entreesCalmes.js` supprimé.
3. **Le filet** (ce qui viendrait encore : une bibliothèque, un oubli) :
   - app : `src/natif/sans-animation.css`, dans la PREMIÈRE couche (`vrm-v3`) — `* { animation: none !important;
     transition: none !important; scroll-behavior: auto !important }` + `::view-transition-*` ;
   - extension : en tête de `VRM_UI.CSS` (les fenêtres de VRM, ombre), de `CSS_PAGE` (seulement ce que VRM pose dans la
     page : `[id^="vrm"]`, `[class*=" vrm"]`… — jamais la page du site), de `popup.html` et `tiers.html`.

## La garde

`scripts/audit-sans-animation.cjs` (lancé par `lancer-audits.cjs` comme tous les audits) — LISTE BLANCHE VIDE, commentaires
retirés avant de chercher. Rouge sur : A `@keyframes` · B déclaration CSS `transition*`/`animation*` ≠ none · C clé de style
JSX · D `.style.transition|animation =` ≠ 'none' · E `.animate([` / `startViewTransition` · F défilement doux · G boucle
`requestAnimationFrame` avec une progression `(maintenant − départ) / durée` (sauf celle qui appelle `renderer.render(`) ·
H texte tapé lettre à lettre · I filets absents · J `autoRotate` / `enableDamping` autre que `false` dans Room3D.

Preuves : **1 613 rouges sur `origin/main`** (`git archive`, `AUDIT_RACINE=`), vert après. Mutations (chacune ⇒ rouge) :
une `transition` ajoutée à ile.css ; un `.animate([` dans useMouvement.js ; `enableDamping = true` ; le filet vidé ; une
boucle rAF interpolée.

Les audits et bancs qui EXIGEAIENT une animation ont été réécrits pour exiger son ABSENCE (voir la PR).

## Geste de Julien

Installer l'extension **5.644.0** (remplacer le dossier, ⟳ dans chaque Chrome).
