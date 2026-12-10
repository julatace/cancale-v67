# 10 déc. 2026 — Chargement stable (« ça prend du temps au chargement et ça bouge encore »)

Julien, sur iPhone, en production après le design v4 (#1917). Branche `claude/chargement-stable-10dec`.

## Mesure (iPhone 13 émulé, 390 px, sombre, CPU ×4, base de démo `_base-demo-v4`, base +150 ms)

Le layout-shift de Chrome valait **0 partout** sur main, et `onglets-v3` V1 était vert. Ce qui « bouge » ne
se voit pas dans le CLS : ce sont des **remplacements**, qu'aucun observateur ne compte.

- **Le voile de lancement** (`revelerLancement`, demandé le 5 déc.) partait d'une opacité **1,0** : l'écran déjà
  peint passait au noir, puis revenait. C'était la chose qui « bouge » sur les 12 chargements.
- **Achats vide 3 à 4 s** : la `QuandLuV2` posait le drapeau `d22` (`data-v2-attente-retirer`), et
  `design-v2.css` masquait alors TOUT l'espace Vinted, vitrine comprise. Il ne restait que la barre de titre.
- **Achats : « En route » → « À retirer » → « En route »** : la case par défaut sautait seule (2 fois en 2 s).
  ⚠️ **Ce point est laissé au lot `claude/achats-trois-etats`**, qui en est propriétaire (§6.1).
- **Annonces : la liste remontait de 8 px vers 14 s** : la rangée d'attente des pilules faisait 80 px de haut,
  la vraie 72 px (layout-shift 0,0057).
- **Démarrage** : le squelette de `index.html` gardait l'ancienne carte bleutée (#2E3339) et une gouttière
  de 16 px. L'app peignait ensuite ses cartes v4 (#17171A, gouttière de 22 px) : un premier saut visible.
- **Lenteur de Ventes** : une carte de chiffres CACHÉE sous v4 (`CacheSiV2`) retenait l'essentiel
  `carte` jusqu'au plafond (≈ 6,7 s).
- Le reste est mesuré mais pas corrigé ici : 120 lectures environ, en 8 vagues ; des tâches longues de 0,9 à
  2,2 s au montage ; Aujourd'hui garde l'instantané jusqu'à `PLAFOND_PEINT_COPIE_MS`, à cause des os du héros.

## Corrections

| quoi | où |
|---|---|
| Le voile part de 0,45 et décélère : l'écran reste lisible, l'animation de Julien est gardée (`VOILE_DEPART`). | `src/natif/useMouvement.js` |
| Le drapeau d22 n'est plus posé quand la vitrine est montrée. | `src/ecrans/Comptabilite.jsx` (attente de la `QuandLuV2`) |
| Une carte cachée sous v4 ne signale plus l'essentiel `carte` (`CacheV2Ctx`). | `src/App.jsx` (`CacheSiV2`, `CarteStatsApp`) |
| Rangée d'attente des pilules d'Annonces à sa hauteur vraie (marge 2 px). | `src/natif/v3.css` |
| « Annulés et retours » et son « ? » sur la gouttière de 22 (ils étaient à 20). | `src/natif/ecrans/achats-v3.css` |
| Squelette du démarrage : surfaces v4 (#FFFFFF / #17171A), gouttière de 22, champs de recherche retirés. | `index.html` |
| « Porte-monnaie en cours de lecture » (signalé par le lot Argent) ne naît plus au-dessus d'un écran déjà montré : elle le poussait de ~70 px. Arrivée tard (lecture finie ou morceau chargé après l'écran), elle **flotte** au-dessus de la barre d'onglets, opaque, sur la gouttière ; à la prochaine ouverture elle est en tête dès la première image. « Rien lu » reste dit tout de suite. Avant, une ligne arrivée après « prêt » n'était **jamais** dite pendant la visite (cas P du banc compte-neuf-lectures : aucune ligne sur main). | `src/EtatLecture.jsx` (`tard`, `data-etat-lecture-flottante`), `src/App.jsx` (morceau `EtatLecture`), `src/natif/v3.css` |
| Au plafond, l'écran vrai n'est montré que s'il a quelque chose à montrer (texte, image, dessin, os), au plus 4 s. Ma journée s'ouvrait sur un hôte encore vide (son cadre et deux `input` cachés) : 0,3 à 1,7 s d'écran vide entre la copie et l'écran. | `src/AttenteEcran.jsx` (`hoteMontrable`, `PLAFOND_HOTE_VIDE_MS`) |

La vignette grise d'un colis sans photo avait déjà sa case fixe (50×50, 56×56 sur la rangée QR, `v4.css`).
Rien n'a été changé là.

## Le banc `scripts/bancs/chargement-stable.cjs`

Il joue 6 écrans (Aujourd'hui, Annonces, Ventes, Achats, Compta, eBay) dans 2 profils. **neuf** : un
appareil vide. **retour** : Ventes puis l'onglet sont ouverts, puis on revient. Le contrôle se fait image
par image :

- **S1** : aucun layout-shift.
- **S2** : la case pleine ne change pas seule (un ajout est permis, un remplacement non).
- **S3** : le voile ne dépasse pas 0,5.
- **S4** : une fois quelque chose montré, l'écran n'est jamais vide plus de 100 ms.
- **S5** : la ligne d'état ne naît pas dans le flux au-dessus d'un écran déjà montré. Le cas `compta:sansargent` joue Argent
  sans la lecture du porte-monnaie.

`compte-neuf-lectures` vérifie aussi qu'aucun layout-shift ne survient dans les 250 ms qui suivent la naissance de la ligne.
Ses contrôles de texte (« la vraie raison et le geste », « indisponible depuis… ») étaient déjà rouges sur main : la ligne
est condensée depuis le 8 déc. (`LigneAlerte`). Ils ne sont pas touchés ici.

Il donne aussi les temps : démarrage, premier contenu, prêt, sans attente.

| | origin/main | branche |
|---|---|---|
| défauts, 12 chargements (6 écrans × 2 profils) | **18** | **3**, puis **1** après les derniers lots |
| S3 voile 1,00 | 12/12 | 0 |
| S4 Achats vide | neuf 13,1→15,8 s · retour 10,8→15,1 s | 0 |
| S1 Annonces 0,0057 · Ventes 0,0753 | rouges | verts (Ventes y385→0 revu une fois sur 4 : intermittent, déjà sur main) |
| S2 Achats saut de case | rouge | rouge 1 fois sur 2 (laissé au lot achats-trois-etats) |
| S4 Aujourd'hui, écran vide au plafond | retour 10,5→12,4 s | 0 (4 relances) |
| S5 `compta:sansargent` (Argent sans porte-monnaie) | rouge, neuf et retour (ligne née 0,6 à 1,5 s après l'écran) | vert, ligne flottante |

Le dernier rouge vu sur la branche est `compta:sansargent · retour · S1 0,0007` (`b.n-v4-bon` 11 px), une fois sur 3 relances.

Les autres bancs, sur le build de la branche :
- `onglets-v3` : 0 défaut. Il y en avait 2 sur main (Annonces V8/V10). Après la fusion de main, 1 défaut apparaît
  (Achats V10, « Tous les comptes » à 16 px), venu de main.
- `budget-vitesse` : 112 contrôles, 0 rouge, aucun plafond relevé.
- `animations-ecrans` : R1 vert (le voile est posé, ne capte rien, part en 1,2 s au plus). Les rouges C1/C2 sont les mêmes
  que sur main (12 sur main, 9 à 12 sur la branche).
- `cases-fixes` : 22 écrans rouges, 24 sur main (le même bruit, déjà là).
- `ecran-pret-une-fois` : 32/32 sur le premier build. Sous une charge de 42, il rougit autant sur main que sur la branche
  (données jamais arrivées en 8 s).
- Audits verts : `has-non-sujet` (18/18), `chargement-sans-vide`, `attente-copie`, `attente-photos`, `noir-sombre`,
  `coherence`, `quoi-de-neuf`, `traduction`.

Les temps sont bruités : CPU ×4, et la machine partagée montait à une charge de 42. Repères pris sur la branche, profil
retour : premier contenu d'Achats à 2,7 s (4,7 s sur main), d'eBay à 2,9 s (4,1 s) et de Ventes à 4,1 s (5,9 s) ; prêt de
Ventes à 7,3 s (8,9 s). Le « prêt » d'Aujourd'hui recule d'environ 1 s, parce qu'il attend un écran qui montre quelque chose :
ce temps est couvert par la copie, au lieu d'un écran vide.
