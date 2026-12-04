---
name: VRM
description: L'outil de gestion du revendeur de sneakers — sobre, monochrome en clair, noir et perle en sombre (le vert ne dit que l'argent gagné).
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
  vert: "#16181D"
  vert-fond: "#F0F1F2"
  teal: "#3A3E45"
  teal-fond: "#F0F1F2"
  gris: "#4A4A4A"
  gris-fond: "#F0F0F0"
  sombre-fond: "#000000"
  sombre-laterale: "#000000"
  sombre-carte: "#151517"
  sombre-carte-2: "#232326"
  sombre-bord: "#2C2C30"
  sombre-bord-controle: "#8C958F"
  sombre-trait: "rgb(255 255 255 / .09)"
  sombre-encre: "#F5F6F7"
  sombre-texte: "#ECEDEF"
  sombre-encre-2: "#A3A6AB"
  sombre-encre-3: "#8E9196"
  sombre-accent: "#F5F6F7"
  sombre-plein: "#F5F6F7"
  sombre-sur-plein: "#000000"
  sombre-ambre: "#F5F6F7"
  sombre-inactif: "#232326"
  sombre-sur-inactif: "#B8B8C0"
  sombre-doublon: "#FF5A52"
  sombre-vert: "#E4E6E9"
  sombre-teal: "#C9CCD1"
  sombre-gris: "#B4B8BE"
  sombre-gris-fond: "#232326"
typography:
  affiche: { jeton: "--n-t-affiche", fontSize: "34px", fontWeight: 700, lineHeight: "40px", letterSpacing: "-0.02em" }
  grand: { jeton: "--n-t-grand", fontSize: "28px", fontWeight: 700, lineHeight: "34px", letterSpacing: "-0.02em" }
  grand-ordi: { jeton: "--n-t-grand", media: "(min-width: 1024px)", fontSize: "26px", fontWeight: 700, lineHeight: "32px" }
  chiffre: { jeton: "--n-t-chiffre", fontSize: "22px", fontWeight: 600, lineHeight: "28px" }
  section: { jeton: "--n-t-section", fontSize: "17px", fontWeight: 600, lineHeight: "24px", letterSpacing: "-0.01em" }
  barre: { jeton: "--n-t-barre", fontSize: "17px", fontWeight: 600, lineHeight: "22px" }
  corps: { jeton: "--n-t-corps", fontSize: "15px", fontWeight: 400, lineHeight: "22px" }
  corps-fort: { jeton: "--n-t-corps-fort", fontSize: "15px", fontWeight: 600, lineHeight: "22px" }
  controle: { jeton: "--n-t-controle", fontSize: "15px", fontWeight: 500, lineHeight: "20px" }
  second: { jeton: "--n-t-second", fontSize: "13px", fontWeight: 400, lineHeight: "18px" }
  groupe: { jeton: "--n-t-groupe", fontSize: "13px", fontWeight: 600, lineHeight: "18px" }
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
Décision en vigueur : **26 nov. 2026** pour les couleurs (Julien : « 14 en sombre, 15 en clair »), **1er déc. 2026** pour la
typographie (Julien : « Passe à 15 px »).

Trois surfaces partagent ces couleurs : l'app (§1–6), la page publique (§7), les e-mails (§8).

> Comparaison avec des sites réels : **non faite**. Le serveur UXKIN n'était pas joignable (connexion refusée
> par le proxy, 1er déc.) ; rien ici ne s'appuie sur un exemple extérieur. Le système vient des décisions de Julien.

## 1. Couleur

Deux apparences. **Sans choix posé, VRM s'ouvre en SOMBRE** (`APPARENCE_PAR_DEFAUT`, `src/apparence.js` =
`public/demarrage-theme.js`) ; « Clair », « Automatique », « Le soir » restent au choix (Réglages → Apparence).

**4 déc. (chantier R1, « noir partout »)** : la nuit est NOIRE — page `#000000`, cartes presque noires `#151517` cerclées
d'un filet `#2C2C30`, ce qui se touche dans une carte un cran plus clair `#232326` ; l'accent et LE bouton plein sont
**perle** `#F5F6F7` sous un texte noir (puce et onglet actifs blancs). **Seules les couleurs changent** : rayons, tailles,
espacements et mise en page sont ceux de main (banc `geometrie-main`). **Plus aucun
bouton vert** : le vert `#5BD68F` ne dit que l'**argent gagné** (`--n-argent`). Gardé par `audit-style-vintex` S2 et
`audit-design-md` (mutations « accent remis au vert », « vert de l'argent perdu »).

| rôle | jeton | clair | sombre |
|---|---|---|---|
| fond de page | `--n-fond` | `#FFFFFF` | `#000000` |
| barre latérale | `--n-laterale` | `#F5F5F5` | `#000000` |
| carte, groupe, bouton | `--n-carte` | `#F3F3F3` | `#151517` (un cran au-dessus du noir, cerclée de `--n-bord`) |
| bande de groupe, champ dans une feuille, rail d'un segmenté | `--n-carte-2` | `#E9E9E9` | `#232326` (ce qui se touche DANS une carte) |
| contour d'une carte (décoratif) | `--n-bord` | `#D6D6D6` | `#2C2C30` (le filet qui détache la carte du noir) |
| limite d'un contrôle (≥ 3:1) | `--n-bord-controle` | `#8A8A8A` | `#8C958F` |
| filet entre deux rangées | `--n-trait` | `#E2E2E2` | blanc 9 % |
| encre (titres, chiffres) | `--n-encre` | `#000000` | `#F5F6F7` |
| corps d'une rangée | `--n-texte` | `#111111` | `#ECEDEF` |
| texte secondaire | `--n-encre-2` | `#555555` (7,5:1 sur fond) | `#A3A6AB` (7,5:1 sur la carte) |
| chevrons, icônes muettes — jamais du texte | `--n-encre-3` | `#8A8A8A` | `#8E9196` |
| **accent** : onglet actif, lien, sélection, focus | `--n-accent` | `#000000` | `#F5F6F7` perle (3 déc. soir, « dans le style des pop-up ») |
| **LE bouton plein** (un par écran) | `--n-plein` / `--n-sur-plein` | `#000000` / `#FFFFFF` | `#F5F6F7` / `#000000` (pilule perle, texte noir, comme l'île) |
| **argent gagné** — et rien d'autre | `--n-argent` | `#157A4B` | `#5BD68F` |
| « à faire » (gras, jamais orange) | `--n-ambre` / `--n-ambre-fond` | `#000000` / `#EDEDED` | `#F5F6F7` / blanc 8 % |
| bouton indisponible | `--n-inactif` / `--n-sur-inactif` | `#EDEDED` / `#555555` | `#232326` / `#B8B8C0` |
| **doublon de N°** — et rien d'autre | `--n-doublon` | `#BF2A21` | `#FF5A52` |

Étiquettes (pilule, 12/600 `--n-t-legende-fort`, fond + texte + filet) : depuis le 3 déc. soir (« le style des pop-up »)
**toutes NEUTRES** — « fait, prêt, en ligne » (`--n-vert` `#16181D` sur `#F0F1F2` ; sombre `#E4E6E9`), « en route »
(`--n-teal` `#3A3E45` sur `#F0F1F2` ; sombre `#C9CCD1`), « en attente » (`#4A4A4A` sur `#F0F0F0`) : le vert ne dit que l'argent
gagné (`--n-argent` `#157A4B`, sombre `#5BD68F`). Graphiques : barres `--n-graphe-barre`, le bénéfice en `--n-argent` (la
seule couleur des données). Logos des sites et des transporteurs
en couleur.

**Refusés par Julien** : tout bleu (`#0071E3`, `#0068D6`, `#0A84FF`…), le violet, l'orange, les dégradés
violet-bleu, le verre dépoli partout. Le rouge est réservé à deux paires sous un même N°. Gardes :
`audit-style-vintex.cjs`, `audit-violet.cjs`, `audit-rouge-doublon.cjs`, `audit-design-md.cjs`.

## 2. Typographie

Décision en vigueur : **1er déc. 2026** (Julien : « Passe à 15 px, fais quelque chose de mieux et de plus pro ») — elle
remplace l'échelle compacte du 21 nov. (corps 14, titre 22, chiffre 30). Récit : `docs/passation/2026-12-01-typo-15.md`.

Police du système, rien de téléchargé : `-apple-system, "SF Pro Text", "Inter", system-ui, sans-serif`
(`--n-police`). Aucun titre en capitales (seule la plaque du N° l'est).

**Une échelle de 7 tailles** au rapport moyen ≈ 1,2 — **12 · 13 · 15 · 17 · 22 · 26/28 · 34** — plus le 10,5 de la barre
d'onglets, hors échelle. Interlignes au pas de 2 (16 · 18 · 20 · 22 · 24 · 28 · 32 · 34 · 40) : le texte tombe sur la grille de
4 par paires de lignes, les hauteurs de bloc (rangées, contrôles, barres) restent au pas de 4. Approche **négative** sur ce
qui est grand (`--n-ap-grand`, `--n-ap-affiche` : -0,02 em ; `--n-ap-section` : -0,01 em), **nulle** sur le corps.
Chiffres tabulaires (`--n-chiffres` = `tabular-nums`) pour les montants, les N° et les compteurs.

| jeton | taille / interligne | graisse | usage | pourquoi cette taille |
|---|---|---|---|---|
| `--n-t-affiche` | 34 / 40 | 700 | LE chiffre d'un écran | un cran au-dessus du titre (×1,2) : le chiffre domine sans crier ; -0,02 em |
| `--n-t-grand` | 28 / 34 | 700 | titre d'écran, téléphone | le grand titre d'iOS ramené à l'échelle (15 × 1,2³ ≈ 26–28) ; -0,02 em |
| `--n-t-grand` (≥ 1024 px) | 26 / 32 | 700 | titre d'écran, ordinateur | dans une colonne de liste, un cran plus bas : il ne vole pas la vedette au tableau |
| `--n-t-chiffre` | 22 / 28 | 600 | chiffre d'une case, d'une tuile | 17 × 1,29 : un chiffre lisible de loin qui tient à 2–3 cases par rangée à 390 |
| `--n-t-section` | 17 / 24 | 600 | sous-titre, titre de section hors de la carte | 15 × 1,13 : la plus petite marche qui se voit au-dessus du corps (règle de Butterick) ; -0,01 em |
| `--n-t-barre` | 17 / 22 | 600 | titre de la barre du haut, d'une feuille | le titre de barre d'iOS (17 semi-gras), serré pour tenir dans 52 |
| `--n-t-corps` (`-fort` 600) | 15 / 22 | 400 | texte, rangée, valeur | LE corps (Julien) : 15 se lit au doigt sans loupe, 22 (×1,47) aère une ligne courte |
| `--n-t-controle` | 15 / 20 | 500 | libellé d'un bouton | le corps, interligne serré pour un contrôle dessiné à 36 |
| `--n-t-second` (`-fort` 600) | 13 / 18 | 400 | légende : la ligne grise sous un titre | 15 ÷ 1,15 : sous le corps sans le concurrencer |
| `--n-t-groupe` | 13 / 18 | 600 | en-tête d'un groupe (gris, minuscules) | la légende, en semi-gras : un repère, pas un titre |
| `--n-t-legende` (`-fort` 600) | 12 / 16 | 400 | méta : date, compteur, étiquette | le plus petit texte de l'app ; gris `--n-encre-2` ≥ 5,8:1, donc 12 suffit (13 inutile) |
| `--n-t-onglet` | 10,5 / 12 | 500 | barre d'onglets seulement | hors échelle : cinq libellés sous leurs icônes, comme iOS (10) |

**Une exception, nommée** : la rangée compacte d'une vente au téléphone (`.n-vr`, `src/natif/ventes-lisibles.css`) garde son
titre 14/19 semi-gras — à 390 sa colonne (case, photo 56, prix) ne tient pas un titre courant en 15 et la rangée passait de
84 à 106 px (banc `natif-ventes`). À revoir avec l'écran Ventes (prix sur la ligne du bas), pas en grossissant la rangée.

Les composants natifs (`Page`, `Groupe`, `Rangee`, `Bouton`, `Pastille`, `Faits`, `Affiche`, `Feuille`, la fiche) lisent ces
jetons ; les écrans d'avant les lisent par `src/natif/echelle-dense.css`. Une taille ne s'écrit plus en dur dans
`src/natif/` quand un jeton la dit. Garde : `node scripts/audit-design-md.cjs` (D4–D6) et le banc `scripts/bancs/typo-15.cjs`.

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
