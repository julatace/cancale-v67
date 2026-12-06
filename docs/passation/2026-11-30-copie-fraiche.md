# 30 nov. — La copie fraîche : l'écran de la dernière fois tout de suite, daté, puis relu en place (branche `claude/copie-fraiche`)

Suite de `2026-11-30-apparition-fluide.md` (§4 « Reste ») et du diagnostic `2026-11-30-structure-donnees.md` (lots S1c/S1d).
Décision de Julien (30 nov., « ok fais tout ») : **au démarrage, VRM affiche tout de suite les valeurs de la dernière fois,
marquées « Mis à jour il y a… », puis les met à jour sans déplacer l'écran.**

## 1. Ce qui était mesuré (banc `apparition-fluide`, 390 × 844 @3, sombre, ×4, base inventée)

1. **Au chaud, Ma journée n'avait presque jamais sa copie.** `CaptureCopie` (et `CaptureInstantane`) se lançaient quand
   l'écran était COMPLET (`useAttenteComplete`) — mais Ma journée, retenue par ses lectures de tête (`useLectureEcran`), était
   encore CACHÉE : la racine prête n'existait pas, la prise échouait une fois, et rien ne la relançait (l'observateur de
   mutations n'était posé que sur une racine trouvée). La copie n'était prise qu'à la sortie de page (`pagehide`, écriture
   IndexedDB souvent pas finie). D'où « logo jusqu'à 6,2 s puis squelette » (planche `apres-chaud-journee` du lot d'avant), ou
   l'ANCIEN instantané (autre mise en page : « 70 colis à envoyer · Vérification… ») puis l'écran vrai ~5 s plus tard.
   Sonde : `vrm_copie_index:*` absent après 18 s sur Ma journée ouverte.
2. **Une copie ne se réécrivait pas quand un chiffre changeait au milieu** : l'empreinte anti-doublon de `ecrireCopie`
   regardait la longueur et les deux bouts du HTML. « À envoyer 2 » devenu « 5 » (même longueur) ⇒ copie jamais réécrite ⇒
   à l'ouverture suivante, 2 puis 5.
3. **Les montants manquaient à la copie** : les nombres de l'app sont des `<bdi class="sb-nb">` ; `bdi` n'était pas dans la
   liste blanche du nettoyage ⇒ retiré avec son contenu. Le grand chiffre d'Argent (« 8 680 € ») et de Ma journée (« 75 € »)
   arrivait avec l'écran vrai et poussait tout de ~20 px (Argent).
4. **La copie d'avant l'app (`#vrm-apercu`) se mettait en page autrement** (« titres de rangées sur 2 lignes », noté au lot
   d'avant) : l'app pose `* { box-sizing: border-box }` à son montage (style en ligne de `AppCoeur`), la copie peinte avant ne
   l'avait pas ⇒ la case d'une rangée faisait 56 px au lieu de 48, « New Balance xt-6 taille / 40 » sur deux lignes, puis
   tout se recalait à l'arrivée de l'app.
5. **Une valeur du CODE prise de la copie** : « installe la 5.465.0 » (version d'extension attendue de l'ancien build) montrée
   par la copie puis « 5.467.0 » par l'écran vrai.
6. **La pastille de Messages (21)** copiée dans la coque disparaissait à l'arrivée de l'app (relue plus tard), puis revenait.

## 2. Ce qui est fait (aucune règle métier, aucun chiffre calculé ne change)

- `src/App.jsx` `CaptureCopie` / `CaptureInstantane` : prises quand l'écran est COMPLET **et MONTRÉ** (`useEcranMontre`) ; la
  première 4 s après l'écran montré, puis après 2,5 s de calme (pas entre deux arrivées de lecture), jamais repoussée plus de
  12 s (`CAPTURE_ATTENTE_MAX_MS`) ; la sortie de page la prend toujours.
- `src/copieEcran.js` :
  - `empreinteTexte` (FNV sur tout le texte) : une copie est réécrite dès qu'UN caractère change ;
  - `bdi` dans la liste blanche ;
  - `build` retenu dans la copie (`__BUILD__`) ; `masquerVersionsAutreBuild` : copie d'un AUTRE build ⇒ tout élément qui écrit
    un numéro de version (`RE_VERSION_CODE`, « 5.465.0 ») est masqué (`visibility:hidden`, sa place gardée) jusqu'à l'écran
    vrai, qui l'écrit avec la valeur du code chargé ;
  - `coqueAvecEcran` : une copie prise plus bas dans la page (sans coque) remet SON écran dans la coque rangée — la copie
    d'avant l'app et celle de l'app disent la même chose ;
  - la pastille de la bulle Messages n'est plus copiée dans la coque (elle apparaît une fois, relue).
- `index.html` : `#vrm-apercu, #vrm-apercu * { box-sizing: border-box }` — la copie d'avant l'app a la règle de boîte de l'app.
- `src/CopieEcran.jsx` : un toucher sur la copie (inerte : aucun geste n'en part) change la mention en **« Relecture en cours,
  un instant »** 2,5 s (`natif.copie.relecture`, 5 langues) — le bouton est visible, le geste attend la relecture.
- `src/nouveautes.js` : « Ouverture : ton écran tout de suite ».

### Garde-fous (§4/§5) — inchangés, et pourquoi la copie reste INERTE
La copie est du HTML rendu (projection nettoyée), jamais une donnée rendue à l'app : rien ne la relit pour un N°, un prix,
un envoi ; aucune écriture, aucune décision. **Rendre l'écran vrai (React) depuis les lignes de l'appareil** (S1d au sens
fort) a été écarté pour ce lot : Ma journée, Ventes, Annonces publient en écrivant (`vinted_nums_physiques`,
`vrm_colis_aposter`, `widget_stats`, numéros…) — un rendu sur des lignes NON relues ferait écrire ces publications et
décider sur une valeur non relue (§5). Le gain visible (l'écran complet à ~1,3 s) est obtenu sans ce risque ; la copie
cède la place à l'écran vrai d'un bloc, au même endroit.

## 3. Mesures (8 passes ALTERNÉES main / branche, 390 ×4, `ECRANS=journee`, même machine chargée)

« complet » = nouveau jalon A4 du banc : la première image à partir de laquelle toutes les suivantes ressemblent à l'écran
posé (à 8 % près ; le logo, un squelette, un instantané d'une autre mise en page n'y sont pas), en ms depuis la navigation.

Ma journée (`passes.sh` : `SCENARIOS=froid,chaud ECRANS=journee`, main = `origin/main` e3aae864e construit par `git archive`,
charge de la machine 5 à 9) :

| | main (8 passes) | branche (8 passes) |
|---|---|---|
| **chaud · écran complet** | 4 401 · 3 397 · 4 696 · 5 527 · 2 688 · 4 746 · 3 170 · 5 548 (**méd. ~4,55 s**) | 1 801 · 1 543 · 2 921 · 1 834 · 1 847 · 1 447 · 1 651 · 1 641 (**méd. ~1,72 s**) |
| chaud · apparitions | 3 · 4 · 2 · 5 · 2 · 5 · 3 · 4 | 1 · 2 · 1 · 3 · 1 · 2 · 3 · 2 |
| froid · écran posé | méd. ~8,7 s | méd. ~7,8 s (même chose : aucune copie à froid ; dispersion ±2 s) |

Série précédente (même branche, première prise à 1,2 s, base main f6f88e2, machine moins chargée) : chaud complet main méd.
~3,75 s, branche **897 · 1 562 · 1 499 · 1 045 · 1 220 · 1 444 · 1 340 · 1 363 (méd. ~1,35 s)**. L'écran complet arrive avec la
copie d'avant l'app : le reste du temps est le chargement de la page (service worker, `main.jsx`, la lecture IndexedDB, les feuilles),
qui suit la charge de la machine.

Toutes les ouvertures au chaud (`SCENARIOS=froid,chaud,onglets`, une passe chacun) :

| au chaud, écran complet (ms) | journée | ventes | annonces | achats | argent | messages |
|---|---|---|---|---|---|---|
| main | 8 264 | 3 634 | 1 138 | 933 | 5 688 | 939 |
| branche | **1 585** | **1 044** | 1 936 | 1 187 | **655** | 2 047 |

Apparitions au chaud 11 → 8 ; retours sur un onglet déjà vu 5 → 3. Les 2 flashs de « froid-annonces » sont les mêmes sur main ;
le 3e (« onglet-achats » 5,8 s) est le défilement de 900 px que le banc fait lui-même, tombé dans la fenêtre.

## 3 bis. La régression à froid de #1529 (signalée par la coordination, bissection : écran utile froid 6,96 → 10,07 s)

Cause : `src/AttenteEcran.jsx` retenait l'écran vrai tant qu'une lecture de tête traînait, jusqu'à `PLAFOND_LECTURE_MS`
(2 500 ms) de plus — deux fois (plafond d'ouverture + plafond de peinture) —, et derrière une copie tant qu'une photo du premier
écran était en route (jusqu'à 6 s). Remède : `PLAFOND_LECTURE_MS` 2 500 → **600 ms** (une lecture qui arrive vraiment tout de
suite est attendue, une lecture lente ne retient plus rien) ; les photos ne retiennent l'écran vrai que derrière une copie et
**900 ms au plus** (`PLAFOND_PHOTOS_MS` ; une photo coupée ou en échec est « complète » et ne retient pas).

`iphone-rapide ETAPES=demarrage`, 6 passes alternées, main = `origin/main` 025dd72fa :

| écran utile (ms) | main | branche |
|---|---|---|
| **froid** | 9 870 · 10 005 · 9 802 · 9 745 · 10 469 · 10 332 (**méd. ~9,94 s**) | 7 908 · 6 786 · 7 053 · 7 588 · 7 443 · 7 285 (**méd. ~7,36 s, −2,6 s**) |
| chaud 2 | 8 023 · 8 869 · 8 066 · 7 661 · 8 691 · 7 641 (méd. ~8,04 s) | 9 798 · 9 056 · 6 432 · 8 423 · 7 737 · 6 622 (méd. ~8,08 s, ≈) |

(Au chaud, l'écran utile — l'écran vrai — ne bouge pas ; ce qui se voit, c'est la copie complète à ~1–1,7 s.) Après ce remède :
`ecran-immobile` 2 bouges (Colis, ceux de main), CLS 0,005, Ma journée 0 bouge ; `apparition-fluide` au chaud 9 apparitions,
retours 3, Ma journée au chaud complète à 1 032 ms ; à froid Ma journée a 5 apparitions au lieu de 2 (elle se complète en place
au lieu d'attendre 2,5 s derrière le logo) — le prix des 2,6 s gagnées ; flashs 2 (froid-annonces, les mêmes que main).

## 4. Preuves

| contrôle | résultat |
|---|---|
| `apparition-fluide` A4 (NOUVEAU : `complet`, sur `chaud-journee` : ≤ `SEUIL_COMPLET_CHAUD` 2 000 ms après la navigation ET ≤ 500 ms après la première image — ce second jalon ne dépend pas de la charge) | branche vert (1 585 ms) ; **main rouge** (8 264 ms ; 4 à 7 s sur les 16 passes) |
| `copie-ecran` (NOUVEAU D : D1 copie de Ma journée rangée page ouverte, D1' montants `<bdi>` gardés, D2 toucher ⇒ « Relecture en cours », AUCUNE écriture, D3 version d'un autre build masquée, place gardée) | branche **29/29** ; main **3 rouges** (D1', D2, D3). D1 passe aussi sur main dans CE banc (processeur non freiné : Ma journée n'y est pas retenue) — la preuve de D1 est A4 |
| `scripts/tests/copie-ecran.test.mjs` (7 « un chiffre changé au milieu est réécrit », 8 « build reconnu ») | 17/17 ; contre le `copieEcran.js` de main : **2 rouges** |
| `ecran-immobile` (390, ×4, 8 écrans, `SEUIL_BOUGES=9 SEUIL_CLS=0.01`) | branche **2 bouges** (Colis, les mêmes que main), CLS max 0,005 ; Ma journée : copie vue à 884 ms, 0 bouge, aucun squelette revenu (main : 1) ; les squelettes revenus de paires, colis, stock sont ceux de main |
| `chiffres-volume` + `compare-chiffres-volume` | **35 relevés identiques** |
| audits `magasin`, `magasin-groupe`, `identite`, 11 audits numéros, `attente-copie`, `copie-annonces`, `coherence`, `tdz`, `variables`, `traduction`, `quoi-de-neuf` | verts |
| « lecture KO » | `copie-ecran` C (503 : la copie reste « Pas à jour », Réessayer, 6 s) et D2/D3 (lectures tenues : copie marquée, aucune écriture) |

Planches (390, sombre, inventé) : `/tmp/claude-0/…/scratchpad/copie/avant-*.png` (main) et `apres-*.png` (branche).

## 5. Reste

- Ma journée à FROID (aucune copie : première ouverture du jour, ou nouvel appareil) reste ~8 s jusqu'à l'écran posé : c'est le
  fil (S2) et la cloche, pas la copie. Une copie d'un autre JOUR n'est jamais montrée (les écrans disent « aujourd'hui »).
- La copie reste inerte : un geste attend la relecture (« Relecture en cours »). L'écran vrai depuis le magasin (S1d au sens
  fort) demande d'abord que chaque publieur refuse une ligne `source:'appareil'`.
- Un passage gris d'une image (50 ms) quand la copie d'avant l'app laisse la place à celle de l'app (fondu de l'écran de
  démarrage) sur Ventes.
- Mention : « Mis à jour il y a… » (le libellé existant), pas « relu il y a… ».

## 6. Gestes de Julien

Aucun.
