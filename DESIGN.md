---
name: VRM
description: L'outil de gestion du revendeur de sneakers — sobre, monochrome en clair, graphite et vert en sombre.
source: src/natif/jetons.css
# ⚠️ Chaque valeur ci-dessous est RECOPIÉE de src/natif/jetons.css (la seule source de vérité) ;
# scripts/audit-design-md.cjs vérifie l'égalité. On change jetons.css d'abord, puis ce fichier.
# Clé « x » = jeton --n-x du clair (:root) ; clé « sombre-x » = --n-x de :root[data-theme="dark"].
colors:
  fond: "#FFFFFF"
  laterale: "#F5F5F5"
  carte: "#F3F3F3"
  carte-2: "#E9E9E9"
  bord: "#D6D6D6"
  bord-controle: "#8A8A8A"
  trait: "#E2E2E2"
  encre: "#000000"
  texte: "#111111"
  encre-2: "#555555"
  encre-3: "#8A8A8A"
  accent: "#000000"
  plein: "#000000"
  sur-plein: "#FFFFFF"
  ambre: "#000000"
  ambre-fond: "#EDEDED"
  inactif: "#EDEDED"
  sur-inactif: "#555555"
  doublon: "#BF2A21"
  vert: "#17744A"
  vert-fond: "#DDF4E6"
  teal: "#0D6A6B"
  teal-fond: "#DAF0F0"
  gris: "#4A4A4A"
  gris-fond: "#F0F0F0"
  sombre-fond: "#22262B"
  sombre-laterale: "#2E3339"
  sombre-carte: "#2E3339"
  sombre-carte-2: "#383E45"
  sombre-bord: "#474E56"
  sombre-bord-controle: "#8C958F"
  sombre-trait: "#3B4148"
  sombre-encre: "#F1F4F2"
  sombre-texte: "#E9EDEA"
  sombre-encre-2: "#A8B1AC"
  sombre-encre-3: "#8C958F"
  sombre-accent: "#5BD68F"
  sombre-plein: "#5BD68F"
  sombre-sur-plein: "#13241A"
  sombre-ambre: "#F1F4F2"
  sombre-inactif: "#383E45"
  sombre-sur-inactif: "#B8B8C0"
  sombre-doublon: "#FF7A6E"
  sombre-vert: "#7BE8BE"
  sombre-teal: "#6ED6D6"
  sombre-gris: "#D0D0D7"
  sombre-gris-fond: "#383E45"
typography:
  affiche: { jeton: "--n-t-affiche", fontSize: "30px", fontWeight: 700, lineHeight: "36px" }
  grand: { jeton: "--n-t-grand", fontSize: "22px", fontWeight: 700, lineHeight: "28px" }
  section: { jeton: "--n-t-section", fontSize: "15px", fontWeight: 700, lineHeight: "20px" }
  barre: { jeton: "--n-t-barre", fontSize: "15px", fontWeight: 600, lineHeight: "20px" }
  corps: { jeton: "--n-t-corps", fontSize: "14px", fontWeight: 400, lineHeight: "20px" }
  controle: { jeton: "--n-t-controle", fontSize: "14px", fontWeight: 500, lineHeight: "20px" }
  second: { jeton: "--n-t-second", fontSize: "13px", fontWeight: 400, lineHeight: "18px" }
  legende: { jeton: "--n-t-legende", fontSize: "12px", fontWeight: 400, lineHeight: "16px" }
  onglet: { jeton: "--n-t-onglet", fontSize: "10.5px", fontWeight: 500, lineHeight: "12px" }
rounded:
  carte: "12px"
  bouton: "8px"
  plein: "8px"
  plaque: "6px"
  vignette: "10px"
  rond: "999px"
spacing:
  marge: "16px"
  cible: "44px"
  h-controle: "36px"
  h-rangee: "56px"
  h-barre: "52px"
  h-onglets: "49px"
  l-laterale: "240px"
components:
  bouton-plein: { backgroundColor: "{colors.plein}", textColor: "{colors.sur-plein}", rounded: "{rounded.plein}", height: "36px" }
  bouton: { backgroundColor: "{colors.carte}", textColor: "{colors.encre}", rounded: "{rounded.bouton}", height: "36px" }
  carte: { backgroundColor: "{colors.carte}", rounded: "{rounded.carte}", padding: "16px" }
  plaque-numero: { rounded: "{rounded.plaque}" }
---

# VRM — le système de design

**La seule source de vérité est `src/natif/jetons.css`** (jetons `--n-*`). Ce fichier la résume ; s'ils
divergent, c'est jetons.css qui a raison et `node scripts/audit-design-md.cjs` devient rouge.
Contrat détaillé : `docs/design/NATIF.md` ; mode d'emploi des composants : `docs/design/NATIF-composants.md`.
Décision en vigueur : **26 nov. 2026** (Julien : « 14 en sombre, 15 en clair »).

Trois surfaces partagent ces couleurs : l'app (§1–6), la page publique (§7), les e-mails (§8).

> Comparaison avec des sites réels : **non faite**. Le serveur UXKIN n'était pas joignable (connexion refusée
> par le proxy, 1er déc.) ; rien ici ne s'appuie sur un exemple extérieur. Le système vient des décisions de Julien.

## 1. Couleur

Deux apparences. **Sans choix posé, VRM s'ouvre en SOMBRE** (`APPARENCE_PAR_DEFAUT`, `src/apparence.js` =
`public/demarrage-theme.js`) ; « Clair », « Automatique », « Le soir » restent au choix (Réglages → Apparence).

| rôle | jeton | clair | sombre |
|---|---|---|---|
| fond de page | `--n-fond` | `#FFFFFF` | `#22262B` |
| barre latérale | `--n-laterale` | `#F5F5F5` | `#2E3339` |
| carte, groupe, bouton | `--n-carte` | `#F3F3F3` | `#2E3339` |
| bande de groupe, champ dans une feuille, rail d'un segmenté | `--n-carte-2` | `#E9E9E9` | `#383E45` |
| contour d'une carte (décoratif) | `--n-bord` | `#D6D6D6` | `#474E56` |
| limite d'un contrôle (≥ 3:1) | `--n-bord-controle` | `#8A8A8A` | `#8C958F` |
| filet entre deux rangées | `--n-trait` | `#E2E2E2` | `#3B4148` |
| encre (titres, chiffres) | `--n-encre` | `#000000` | `#F1F4F2` |
| corps d'une rangée | `--n-texte` | `#111111` | `#E9EDEA` |
| texte secondaire | `--n-encre-2` | `#555555` (7,5:1 sur fond) | `#A8B1AC` (5,8:1 sur carte) |
| chevrons, icônes muettes — jamais du texte | `--n-encre-3` | `#8A8A8A` | `#8C958F` |
| **accent** : onglet actif, lien, sélection, focus | `--n-accent` | `#000000` | `#5BD68F` (8,3:1 sur fond) |
| **LE bouton plein** (un par écran) | `--n-plein` / `--n-sur-plein` | `#000000` / `#FFFFFF` | `#5BD68F` / `#13241A` (8,9:1) |
| « à faire » (gras, jamais orange) | `--n-ambre` / `--n-ambre-fond` | `#000000` / `#EDEDED` | `#F1F4F2` / blanc 10 % |
| bouton indisponible | `--n-inactif` / `--n-sur-inactif` | `#EDEDED` / `#555555` | `#383E45` / `#B8B8C0` |
| **doublon de N°** — et rien d'autre | `--n-doublon` | `#BF2A21` | `#FF7A6E` |

Étiquettes (pilule, 12/600, fond pastel + texte + filet de la même teinte) : **vert** = fait, prêt, en ligne
(`--n-vert` `#17744A` sur `#DDF4E6` ; sombre `#7BE8BE`) · **teal** = en route (`#0D6A6B` sur `#DAF0F0` ; sombre
`#6ED6D6`) · **gris** = en attente (`#4A4A4A` sur `#F0F0F0` ; sombre `#D0D0D7` sur `#383E45`). Graphiques : barres
`--n-graphe-barre`, le bénéfice en `--n-vert` (la seule couleur des données). Logos des sites et des transporteurs
en couleur.

**Refusés par Julien** : tout bleu (`#0071E3`, `#0068D6`, `#0A84FF`…), le violet, l'orange, les dégradés
violet-bleu, le verre dépoli partout. Le rouge est réservé à deux paires sous un même N°. Gardes :
`audit-style-vintex.cjs`, `audit-violet.cjs`, `audit-rouge-doublon.cjs`, `audit-design-md.cjs`.

## 2. Typographie

Police du système, rien de téléchargé : `-apple-system, "SF Pro Text", "Inter", system-ui, sans-serif`
(`--n-police`). Chiffres alignés (`tabular-nums`) partout où ils se comparent. Aucun titre en capitales
(seule la plaque du N° l'est).

| jeton | taille / interligne | graisse | usage |
|---|---|---|---|
| `--n-t-affiche` | 30 / 36 | 700 | LE chiffre d'un écran |
| `--n-t-grand` | 22 / 28 | 700 | titre d'écran |
| `--n-t-section` | 15 / 20 | 700 | titre de section, hors de la carte |
| `--n-t-barre` | 15 / 20 | 600 | titre de la barre du haut |
| `--n-t-corps` (`-fort` 600) | 14 / 20 | 400 | texte, rangée |
| `--n-t-controle` | 14 / 20 | 500 | libellé d'un bouton |
| `--n-t-second` (`-fort` 600) | 13 / 18 | 400 | ligne grise sous un titre |
| `--n-t-legende` (`-fort` 600) | 12 / 16 | 400 | légende, étiquette |
| `--n-t-onglet` | 10,5 / 12 | 500 | barre d'onglets seulement |

Le corps à 14 px (et non 16) est le choix « comme Vintex » du 21 nov. : écran de travail dense.

## 3. Espacement et mesures

Grille de 4. Marge de page `--n-marge` 16. Cible tactile `--n-cible` 44 (jamais moins) ; un contrôle est
**dessiné** à 36 (`--n-h-controle`) dans sa zone de 44. Rangée 56, barre du haut 52, barre d'onglets 49,
latérale 240, colonne de liste à l'ordinateur `clamp(380px, 36vw, 520px)`. Serré dans un groupe, de l'air
entre deux groupes.

## 4. Forme et profondeur

Rayons : carte 12 · bouton et plein 8 · vignette 10 · plaque du N° 6 · rond 999.
Ombres (deux, très douces) : `--n-ombre-carte` (une carte, un groupe) et `--n-ombre` (feuille, volet) ; en
sombre, l'ombre devient un liseré intérieur. Le flou (`--n-flou`) ne sert qu'à la barre du haut et à la barre
d'onglets (`--n-barre`), jamais à une carte ni à une rangée. Mouvement : courbe `cubic-bezier(.32,.72,0,1)`,
250 ms (300 lente, 80 l'appui) ; mouvement réduit ⇒ 1 ms.

## 5. Composants (`src/natif/`, classes `n-*`)

- **Quatre formes de bouton, aucune autre** : le **plein** (`data-n-variante="plein"`, `--n-plein`, UN par
  écran au plus) · la **touche** (fond `--n-carte`, contour `--n-bord`, encre) · le **rond** (icône seule) ·
  le **lien** (`texte`, sans fond). Destructif : texte, puis armé sur `--n-ambre-fond` avant confirmation.
- **États** : appui = `brightness(.92)` (ou `--n-appui` pour le texte) ; focus clavier = anneau 2 px
  `--n-accent` décollé de 2 px ; indisponible = `aria-disabled`, `--n-inactif` / `--n-sur-inactif`, toujours
  avec sa raison ; actif = enfoncé (`aria-pressed`, `aria-current`), jamais un aplat coloré.
- `Page` (grand titre, actions dans le slot de droite), `Groupe` + `Rangee` (vignette 48 rayon 10, titre
  1–2 lignes, valeur à droite, chevron), `Segmente`, `Feuille` (portail, `FermeAuRetour`), `Faits`,
  `Affiche`, `Plaque` (le N° ; `is-double` = le seul rouge), `Pastille`, `Vide`, `Attente` (squelette de la
  forme exacte), `Toast`, `BarreOnglets` (5 onglets égaux), `BarreLaterale`, `Actions` (icône + verbe court).
- Une phrase visible par bloc (≤ 8 mots), le reste sous « Pourquoi ? ». Un chiffre pas su s'écrit « — ».

## 6. Images et icônes

Une seule famille d'icônes, au trait fin : les tracés de `ICON_PATHS` (`src/App.jsx`, posés par
`poserIcone`) ; un nom absent ne dessine rien (`audit-icones`). Pas d'emoji comme icône. Les photos des paires
sont le visuel principal (vignette carrée, rayon 10, `loading="lazy"`, taille fixée). Logos des sites et des
transporteurs : `public/brands/*.svg`, en couleur.

## 7. La page publique (`src/accueil/accueil.css`, vrm.center)

Elle se charge sans l'app et a **ses propres variables** (pas les `--n-*`). Elle suit le réglage de
l'appareil (`prefers-color-scheme`), pas le choix de l'app. Valeurs relevées le 1er déc. :

- Fond : un dégradé d'encre posé en fond fixe, `#16181D` → `#303036` (sombre : `#3A3A41` → `#27272D` →
  `#171719`) ; titres et chiffre phare en blanc (≥ 13:1).
- Sections : plaques de « verre » `rgb(249 250 251 / .9)` avec flou (sombre : `rgb(19 19 22 / .72)`) ; texte
  `#1C1C20`, secondaire `#3F5468`, filet `rgb(54 54 60 / .10)`.
- Police : `'Inter VRM'` puis la police du système ; corps 17, titre 40–56 / 700, h2 32–48 ; bouton capsule
  52 px (rayon 999) ; plaques rayon 26–28.

**Écart avec l'app (non corrigé, à décider)** : la page garde le « verre dépoli » du 15 nov. (flou sur chaque
section), un gris secondaire bleuté `#3F5468` et un sombre différent de l'app (`#27272D` au lieu de `#22262B`,
pas d'accent vert).

## 8. Les e-mails (`api/_lib/mail-verre.js`, `api/_lib/mail-gabarit.js`, `supabase/templates/`)

**Règle en vigueur (1er déc. soir, Julien choisit la direction C « App »)** : une « story produit », la même pour tous
les e-mails. Le **haut graphite** `#22262B` (logo blanc monochrome, titre `#F1F4F2` 40/700, UNE phrase `#A8B1AC` de
10 mots au plus, LE bouton vert de l'app `#5BD68F` sous un mot `#13241A`, 50 px, coins 12), puis **un visuel** : des
écrans de l'app nets (`public/mails/v-*.jpg`, 600 × 300, fond graphite cuit dedans, hauteur réservée et texte
alternatif) ou, quand l'e-mail porte de vrais chiffres ou un code, un **écran en HTML** (carte `#2E3339`). Le **bas
blanc** : le reste en 16 px `#555`, puis au plus **deux chapitres** (titre de 3 mots, phrase de 6, écran
`public/mails/ch-*.jpg` 520 × 260) — aucun dans un e-mail de code ou de sécurité. Le **pied** : 2 lignes au plus en
13 px (raison · ne plus recevoir · gérer mes e-mails, puis « Envoyé par VRM · vrm.center »). La facture d'un vendeur :
le nom de sa boutique, rien de VRM.
**Contraintes HTML e-mail** : tableaux (`role="presentation"`), styles EN LIGNE (le bloc `<style>` ne sert qu'au
sombre et au téléphone), largeur 600 (table fantôme d'Outlook), bouton VML sous Outlook, liens https seulement, tout
échappé. Sombre : le bas passe en graphite (`prefers-color-scheme` et `[data-ogsc]`).
Gardes : `audit-emails-verre`, `audit-emails-beaux` (B10 : longueurs), `audit-modeles-email`, `audit-mails-envoyes`.
Images : `scripts/mails-neuf/rendre.cjs` ; aperçu de tous les e-mails et PDF : `scripts/mails-neuf/tous.cjs`.
