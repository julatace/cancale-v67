# VRM — ce que font les meilleures apps, et ce qu'on copie (30 déc. 2026)

Pour Julien, en clair. L'annexe technique est en bas, pour les agents qui codent.

## ⚠️ À trancher avant de coder : la couleur d'accent
La consigne de ce banc dit « seul l'accent teal ». **Le code dit autre chose** : dans `src/natif/jetons.css`, l'accent (`--n-accent`) est l'**encre noire** en clair et l'**ardoise #C9D6E3** en sombre (décisions du 22 nov. et du 5 déc.). Le teal (`--n-teal` #0D6A6B / nuit #6ED6D6) n'y sert qu'à l'étiquette « en route ».
Ce rapport **n'utilise que `var(--n-accent)`**. Si Julien veut vraiment le teal comme accent, c'est un seul jeton à changer, et il faut écrire la décision dans le CLAUDE.md. Il n'y a rien d'autre à refaire.

## Ce que VRM a déjà (on ne le refait pas)
- Une seule courbe pour tout : `cubic-bezier(.32,.72,0,1)`. C'est exactement celle de la feuille iOS, reprise par Vaul ([Emil Kowalski](https://emilkowal.ski/ui/building-a-drawer-component)).
- Des durées de 80 à 300 ms. Les entrées d'écran montent de 10 px, sans échelle et sans opacité de départ. Les chiffres comptent (`src/natif/mouvement.js`).
- Le retour se fait par balayage depuis le bord gauche (`Page.jsx`, 24 px). Le texte des champs est à 16 px au moins, ce qui évite le zoom. La zone sûre est prise en compte (`--n-bas-sur`).
- `prefers-reduced-motion` coupe les durées (`--n-duree: 1ms`).
- Des bancs WebKit existent, mais ils ne **bloquent pas** une mise en ligne (`verifier.yml` : `continue-on-error: true`). C'est la plus grosse faille « zéro bug ».
- Un journal des plantages sans service extérieur (`src/plantages.js`).

---

## Les 15 améliorations, de la plus utile à la moins utile

Ordre de tri : ce qui empêche un bug visible d'abord, puis ce qui donne l'impression « app chère ».

| # | Quoi | Où dans VRM | Valeurs exactes | Pourquoi (source) |
|---|---|---|---|---|
| 1 | **Les bancs iPhone (WebKit) bloquent la mise en ligne** : s'ils sont rouges, rien ne part sur vrm.center | CI `verifier.yml`, job `bancs-webkit` | retirer `continue-on-error`, après 3 passages verts de suite, comme la passation le prévoit | Safari est le moteur de l'iPhone. Un bug visible seulement sous Safari passe aujourd'hui sans alarme. [Playwright](https://playwright.dev/docs/api/class-snapshotassertions) |
| 2 | **Comparaison d'images** des 5 onglets et des feuilles principales, en clair et en sombre, à 390 px et à 1512 px | bancs, nouvel ensemble `visuel-ref` | `toHaveScreenshot({ animations:'disabled', caret:'hide', maxDiffPixelRatio: 0.002 })`, avec la police et l'heure figées | Linear, Canva : « la capture fait partie du test » ([Canva](https://canva.dev/blog/engineering/why-we-left-manual-ui-testing-behind)) |
| 3 | **Balayage « touche à tout »** : le robot touche chaque bouton de chaque écran, puis ferme ce qui s'est ouvert. Il échoue sur une erreur console, un écran de garde-fou, un débordement, ou une cible plus petite que 44 px | nouveau banc `touche-tout` (WebKit, 390 px) | une touche toutes les 50 ms, retour arrière après chaque feuille, 0 erreur tolérée | C'est le seul moyen d'attraper « le bouton qui ne fait rien » |
| 4 | **Les feuilles iPhone parfaites** : le fond ne défile pas sous la feuille, on la ferme en tirant vers le bas avec de l'élan, et elle revient en ressort si on lâche trop tôt | `Feuille.jsx`, toutes les feuilles | ouverture 500 ms si la feuille touche le bord (pleine largeur, comme iOS), 250 ms pour une petite feuille. Fermeture si on tire de plus de 30 % de la hauteur ou à plus de 0,4 px/ms. Voile 0 → 0,45 | Vaul, la feuille de iOS ([Emil](https://emilkowal.ski/ui/building-a-drawer-component)) |
| 5 | **Passage d'un onglet à l'autre et ouverture d'une fiche par « View Transitions »** : la photo de la liste grandit jusqu'à la fiche | Annonces → fiche Article, Ventes → vente | `document.startViewTransition`, durée 300 ms, `--n-courbe`. En mouvement réduit : fondu de 150 ms. Sans support : rien (aucun repli JS) | Safari 18 le sait faire ([WebKit](https://webkit.org/blog/15865/webkit-features-in-safari-18/)), Apple Photos, Airbnb |
| 6 | **Ajout et retrait dans une liste** : une vente qui arrive glisse en place, une annonce retirée se replie | Ventes, Colis, Messages | entrée de 8 px vers le bas en 220 ms. Retrait : hauteur → 0 en 200 ms, puis suppression. Jamais d'opacité de départ (règle du 26 nov.) | Linear, Things |
| 7 | **Retour au toucher (haptique) sur iPhone**, là où c'est possible | les vrais interrupteurs (Paramètres, automatismes) | `<input type="checkbox" switch>` natif. Safari donne alors une vibration légère. Aucune autre astuce | Safari 18 ([notes Apple](https://developer.apple.com/documentation/safari-release-notes/safari-18-release-notes)). `navigator.vibrate` n'existe pas sur iPhone. L'astuce du « clic sur label » serait corrigée en iOS 26.5 (non vérifié), donc ne pas s'y fier |
| 8 | **Squelettes de la même forme que le contenu, jamais de roue** pour une attente de 0,3 à 10 s. Sous 300 ms, rien du tout (pas de clignotement) | `Attente.jsx` partout | squelette affiché après 300 ms seulement. Reflet qui balaie en 1,2 s, `linear`. En mouvement réduit : couleur fixe | NN/g ([skeleton screens](https://nngroup.com/articles/skeleton-screens/)) |
| 9 | **Chiffres qui comptent** (CA, bénéfice, à poster) seulement d'une vraie valeur vers la nouvelle, en chiffres alignés | Aujourd'hui (héros), Argent | 320 ms (déjà là), `ease-out`, `tabular-nums` | Revolut, Stripe, Apple Fitness |
| 10 | **Configuration en liste de contrôle** (comme Stripe et Mercury) pour brancher l'e-mail, l'extension et chaque compte de site : 3 à 5 étapes cochées, l'étape en cours ouverte, et pour chaque problème une phrase qui dit QUOI faire | nouvel écran « Brancher VRM » | une coche qui se dessine en 250 ms. Une étape faite se replie en 200 ms. La barre de progression avance au fur et à mesure | Stripe Connect, Mercury. Voir la note sur l'e-mail ci-dessous |
| 11 | **États vides et erreurs utiles** : une icône, une phrase de 8 mots au plus, UN bouton. « Pas su » s'écrit « — » avec la raison sous « Pourquoi ? » | `Vide.jsx`, toutes les listes | apparition sans animation (le contenu est là tout de suite) | Linear, Shopify Polaris |
| 12 | **Mise en ligne d'un article « photo d'abord »** (comme eBay « magical listing ») : photo → titre et description proposés par l'IA du navigateur → on relit → on publie | Studio / Publier | chaque champ rempli s'éclaire 600 ms (fond `--n-teinte`). Rien n'est publié sans son toucher | eBay ([eBay Inc.](https://innovation.ebayinc.com/tech/features/magical-listing-tool-harnesses-the-power-of-ai-to-make-selling-on-ebay-faster-easier-and-more-accurate/)), sans clé IA (règle §2.9) |
| 13 | **Budget de vitesse qui bloque** : un onglet doit s'ouvrir en moins de 300 ms à 390 px, aucune tâche de plus de 50 ms au toucher (INP < 200 ms) | banc `budget-vitesse` | rendre le banc bloquant dans le job WebKit | Linear : « vite = local + petites mises à jour » |
| 14 | **Appui ressenti partout** : chaque rangée et chaque tuile s'éclaire dès que le doigt se pose, sans attendre | rangées, tuiles | fond 80 ms dès `pointerdown`. Bouton : `scale(.97)` en 100 ms (déjà là). Rangée : fond seulement | Apple Réglages, Raycast |
| 15 | **Graphiques sobres** : une couleur, le jour choisi à l'accent, le vert seulement pour une hausse, et l'axe qui ne bouge pas quand les données changent | Argent, Aujourd'hui | les barres poussent en 300 ms, avec 15 ms de décalage, 8 barres au plus | Stripe Dashboard, Apple Stocks |

### Note : brancher une boîte e-mail (le problème des amis de Julien)
- Gmail ne fait suivre vers une adresse qu'après une **vérification** : un code ou un lien envoyé à l'adresse de VRM ([Google](https://developers.google.com/workspace/gmail/api/guides/forwarding_settings)). Si VRM ne montre pas ce code à l'utilisateur, il reste bloqué. La liste de contrôle (#10) doit donc **afficher le code de confirmation de Gmail reçu par VRM**, avec un bouton « Copier ».
- Le transfert ne prend que les **nouveaux** e-mails, jamais les anciens. Il faut le dire à l'étape.
- Limites de Gmail : environ 500 envois par jour pour un compte perso, d'après une source tierce ([Parseur](https://help.parseur.com/en/articles/3551753-automate-emails-forward-from-gmail-new-emails-only)). Ce chiffre n'est pas confirmé par Google, il faut le vérifier avant de l'afficher. Un vendeur normal en reçoit bien moins.

---

## Liste de contrôle « iPhone en app installée » (PWA)

| # | Piège | Ce qui marche (à vérifier dans VRM) |
|---|---|---|
| 1 | `100vh` trop haut, la barre du bas est coupée | `100dvh` pour la coque, `svh` pour un bloc qui ne doit pas sauter. Il y a encore **15 `100vh`** dans `src/**/*.css` : à remplacer. Une bande vide de la hauteur de l'indicateur d'accueil peut rester ([WebKit 292603](https://bugs.webkit.org/show_bug.cgi?id=292603)) : en `display-mode: standalone`, `html{min-height:calc(100% + env(safe-area-inset-top))}` |
| 2 | Contenu sous l'encoche ou sous l'indicateur d'accueil | `viewport-fit=cover` (déjà là), puis `padding-bottom: max(8px, env(safe-area-inset-bottom))` sur la barre d'onglets et les feuilles. iOS 26 : un bloc de couleur s'affiche derrière la barre d'état ([WebKit 301994](https://bugs.webkit.org/show_bug.cgi?id=301994)). Mettre `theme-color` à la couleur de la page, dans les deux thèmes |
| 3 | Le fond défile sous une feuille | sur `html`, `overflow:hidden` tant qu'une feuille est ouverte. Le corps de la feuille porte `overscroll-behavior: contain`. Le reste reçoit `inert` (`fondInerte.js` existe déjà : vérifier que TOUTES les feuilles l'utilisent) |
| 4 | Zoom quand on touche un champ | `font-size: max(16px, 1em)` sur les champs (déjà là). Ne jamais mettre `maximum-scale=1` (on perdrait le zoom pour l'accessibilité) |
| 5 | Le clavier décale les barres fixes, et iOS 26 ne les remet pas en place ([forum Apple](https://developer.apple.com/forums/thread/800125)) | écouter `visualViewport.resize` et `scroll`, et poser `--clavier` = `innerHeight - visualViewport.height`. Après `blur`, `window.scrollTo(0,0)`. `interactive-widget` n'est **pas** pris en compte par Safari |
| 6 | Le « rebond » ou le tirer-pour-rafraîchir abîme les listes | `overscroll-behavior-y: none` sur `html`, `contain` sur chaque zone qui défile |
| 7 | Délai sur le toucher | `width=device-width` (déjà là) et `touch-action: manipulation` sur tous les boutons ([WebKit](https://webkit.org/blog/5610/more-responsive-tapping-on-iOS/)). Pas de `:hover` collant : `@media (hover:hover)` pour tout survol |
| 8 | Flash gris au toucher, texte sélectionné par un appui long | `-webkit-tap-highlight-color: transparent`, et `user-select:none` + `-webkit-touch-callout:none` sur les boutons, pas sur le texte |
| 9 | Mémoire : Safari tue l'app en fond (au-delà d'environ 1 à 1,5 Go sur un iPhone récent, chiffre non documenté) | listes longues virtualisées, photos en miniature (`loading=lazy`, `decoding=async`), pas de grosses images en base64 en mémoire. Au retour (`visibilitychange`), relire l'état plutôt que de supposer qu'il est intact (`src/reprise/` le fait déjà) |
| 10 | Données effacées par Safari (IndexedDB, `localStorage`) | une app installée sur l'écran d'accueil échappe à la purge de 7 jours, mais rien n'est garanti ([WebKit](https://webkit.org/?p=14403)). Appeler `navigator.storage.persist()` à chaque lancement (absent de VRM aujourd'hui). **Le nuage (Supabase) reste la vérité**, l'appareil n'est qu'une copie |
| 11 | Le service worker sert une vieille version | l'enregistrement de `sw.js` en `no-cache`. Une nouvelle version s'annonce par un toast « Mettre à jour », jamais par un rechargement en plein geste |
| 12 | Liens qui sortent de l'app installée | `target=_blank` pour Vinted et eBay, sinon l'app est remplacée et l'onglet perdu |
| 13 | Mouvement réduit | chaque `@keyframes` et chaque `animate()` sous `prefers-reduced-motion: no-preference`. En mouvement réduit, un fondu de 150 ms remplace les glissements ([Apple](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria)) |

---

## Stratégie de test : aucun bug ne part en production

1. **Barrière WebKit bloquante.** Les jobs `bancs-webkit` et `parcours-critiques` sont requis sur chaque PR vers `main`, avec l'appareil « iPhone 15 », 390 px, base INVENTÉE. On commence par 3 passages verts, puis on retire `continue-on-error`.
2. **Comparaison d'images.** Environ 40 images de référence : 5 onglets, 10 feuilles, clair et sombre, 390 et 1512 px, en FR et en DE (l'allemand casse les largeurs). Les références sont rangées dans le dépôt, sans aucune donnée réelle. Une différence au-delà du seuil = rouge, avec l'image de différence jointe au rapport. Mettre à jour une référence est un geste volontaire (`--update-snapshots`), dans un commit séparé.
3. **Balayage « touche à tout ».** Le robot parcourt chaque écran et touche chaque `button`, `[role=button]` et rangée. Il vérifie : aucune `console.error`, aucune page d'erreur, aucun `scrollWidth > clientWidth`, des cibles d'au moins 44 × 44, et une feuille qui se ferme par « retour ». Il tourne sous Chromium et sous WebKit.
4. **Pire cas.** Les noms longs, l'allemand, 0 article, 5 000 articles, « pas su » partout : `pire-cas.cjs` existe déjà, il faut l'ajouter à la barrière.
5. **Mouvement réduit testé.** Un passage avec `reducedMotion:'reduce'` : aucune animation de plus de 150 ms ne doit tourner (`document.getAnimations()`).
6. **Vitesse.** `budget-vitesse` devient bloquant : moins de 300 ms par onglet et aucune tâche de plus de 50 ms au toucher.
7. **Après la mise en ligne.** `controle-prod` et `sante` toutes les heures. Le journal `plantage_*` : toute nouvelle empreinte ouvre une alerte le jour même.
8. **Avant de livrer à Julien** : un vrai iPhone, l'app installée, 5 gestes (ouvrir une feuille et la tirer, taper dans un champ avec le clavier, changer d'onglet, revenir de Vinted, mettre en sombre).

---

## Annexe technique (pour les agents)

**Jetons à ajouter** (`src/natif/jetons.css`, dans `@layer vrm-natif`) :
```css
--n-duree-feuille-pleine: 500ms;   /* feuille pleine largeur, comme iOS (Vaul) */
--n-duree-feuille-petite: 250ms;
--n-duree-liste: 220ms;            /* = ENTREE_MS */
--n-duree-repli: 200ms;
--n-duree-vt: 300ms;               /* View Transition */
--n-retard-squelette: 300ms;
@media (prefers-reduced-motion: reduce){ :root{ --n-duree-feuille-pleine:1ms; --n-duree-feuille-petite:1ms; --n-duree-liste:1ms; --n-duree-repli:1ms; --n-duree-vt:150ms; } }
```

**Ressort.** Apple conseille un ressort de type `duration` + `bounce`. Le rebond par défaut est 0. 0,15 est à peine sensible, et au-delà de 0,3 cela devient « trop » pour une interface ([WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)). Pour le web, sans bibliothèque :
- une feuille relâchée suit `--n-courbe` ;
- un « retour en place » après un tirage court se fait en 350 ms avec `cubic-bezier(.34,1.3,.64,1)`, ce qui donne un dépassement d'environ 0,15 ;
- jamais de rebond sur un chiffre ou une liste.

**View Transitions (Safari 18 et plus)** :
```js
const go = (maj) => (!document.startViewTransition || mouvementCoupe()) ? maj() : document.startViewTransition(() => flushSync(maj));
```
- La vignette porte `style={{viewTransitionName:'art-'+id}}`, et la photo de la fiche porte le même nom. Le nom se construit uniquement à partir de l'**identité** de l'annonce (règle §5).
- `::view-transition-group(*){animation-duration:var(--n-duree-vt);animation-timing-function:var(--n-courbe)}`.
- Safari 18.4 a corrigé la lenteur avec beaucoup d'éléments. Limiter à 1 élément partagé.

**Feuille, geste de fermeture.**
- On suit le doigt avec `pointermove` et `transform: translate3d(0,y,0)`, sans transition.
- Au lâcher : on ferme si `y > 0.3*h` ou si `v > 0.4px/ms` ; sinon, retour en place.
- Au-dessus de la feuille, la résistance est `y*0.2`.
- Un défilement interne qui n'est pas en haut (`scrollTop > 0`) n'ouvre pas le geste.

**Retrait d'une liste.**
```js
el.animate([{height:h+'px'},{height:'0px'}],{duration:200,easing:'cubic-bezier(.32,.72,0,1)'}).finished.then(remove)
```
Le conteneur porte `overflow:hidden`. Jamais de `opacity:0` au départ d'une entrée.

**Haptique.** Seulement `<input type="checkbox" switch>` pour un réglage oui/non. Le `Interrupteur` actuel doit l'envelopper, avec l'apparence redessinée par `appearance:none` si besoin. Il faut garder le rôle `switch` et la taille de 44 px.

**Squelette.**
- `Attente` ne s'affiche qu'après `setTimeout(300)`.
- Le reflet : `background: linear-gradient(90deg, var(--n-squelette) 0 40%, var(--n-carte-2) 50%, var(--n-squelette) 60% 100%) 0 0/200% 100%; animation: n-reflet 1.2s linear infinite`.
- En mouvement réduit : aucune animation.

**Couleurs.** `var(--n-accent)` seul. Le vert (`--n-vert`, `--n-heros-hausse`) seulement pour une hausse ou « fait ». Pas d'orange, pas de violet, et le rouge `--n-doublon` seulement pour un doublon de N°. Les textes passent par `tr()` (fr puis en/es/it/de). On écrit « article », jamais « paire ». Cibles de 44 px. Chaque nouveauté visible a sa ligne dans `src/nouveautes.js`.

**Réglages Playwright.**
```js
use:{ ...devices['iPhone 15'], reducedMotion:'no-preference', timezoneId:'Europe/Paris', locale:'fr-FR' },
expect:{ toHaveScreenshot:{ animations:'disabled', caret:'hide', maxDiffPixelRatio:0.002, scale:'css' } }
```
Avant une capture, masquer les heures « il y a 3 min » (`mask:[locator('[data-heure]')]`).

### Sources
- Vaul / feuille iOS : https://emilkowal.ski/ui/building-a-drawer-component
- Ressorts Apple : https://developer.apple.com/videos/play/wwdc2023/10158/
- View Transitions Safari 18 : https://webkit.org/blog/15865/webkit-features-in-safari-18/ et https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes
- Haptique du switch : https://developer.apple.com/documentation/safari-release-notes/safari-18-release-notes
- Squelettes : https://nngroup.com/articles/skeleton-screens/
- Mouvement réduit : https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria et https://developer.apple.com/design/human-interface-guidelines/motion
- Délai du toucher : https://webkit.org/blog/5610/more-responsive-tapping-on-iOS/
- Stockage : https://webkit.org/?p=14403
- Clavier iOS 26 : https://developer.apple.com/forums/thread/800125 et Chrome `interactive-widget` : https://developer.chrome.com/blog/viewport-resize-behavior
- Zone sûre et dvh : https://bugs.webkit.org/show_bug.cgi?id=292603 et https://bugs.webkit.org/show_bug.cgi?id=301994
- Polaris (durées 100–500 ms) : https://polaris.shopify.com/tokens/motion
- Linear (refonte) : https://linear.app/now/behind-the-latest-design-refresh et https://linear.app/blog/how-we-redesigned-the-linear-ui
- eBay photo d'abord : https://innovation.ebayinc.com/tech/features/magical-listing-tool-harnesses-the-power-of-ai-to-make-selling-on-ebay-faster-easier-and-more-accurate/
- Gmail, transfert : https://developers.google.com/workspace/gmail/api/guides/forwarding_settings
- Playwright, captures : https://playwright.dev/docs/api/class-snapshotassertions
- Canva, tests visuels : https://canva.dev/blog/engineering/why-we-left-manual-ui-testing-behind
