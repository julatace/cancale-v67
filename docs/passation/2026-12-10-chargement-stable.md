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

Il donne aussi les temps : démarrage, premier contenu, prêt, sans attente.

| | origin/main | branche |
|---|---|---|
| défauts | **18** | **3** |
| S3 voile 1,00 | 12/12 | 0 |
| S4 Achats vide | neuf 13,1→15,8 s · retour 10,8→15,1 s | 0 |
| S1 Annonces 0,0057 · Ventes 0,0753 | rouges | verts |
| S2 Achats saut de case | rouge | rouge (lot achats-trois-etats) |
| S4 Aujourd'hui, trou bref au passage instantané → vrai écran | retour 10,5→12,4 s | intermittent (0 en 6 relances) |

Les temps sont bruités (CPU ×4 partagé). Repères pris sur la branche, profil retour : premier contenu
d'Achats à 2,7 s (4,7 s sur main), d'eBay à 2,9 s (4,1 s) et de Ventes à 4,1 s (5,9 s) ; prêt de Ventes à
7,3 s (8,9 s).
