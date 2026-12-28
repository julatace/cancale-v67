# 28 déc. — Le panneau à la demande (`panneaudemande`, extension 5.818.0)

Constat (audit du panneau, 27 déc.) : 4,2 Mo de scripts injectés dans **chaque** page Vinted, panneau ouvert ou non.
Mesuré le 28 déc. sur la 5.818.0 : 31 fichiers, 4 588 190 octets.

## Ce qui a changé

- **13 fichiers ne servent qu'au panneau OUVERT** et ne sont plus déclarés pour Chrome (manifeste, et les blocs
  Leboncoin / Vestiaire de `<scripts-sites>`) : `vrm-depot.js`, `vrm-vrac-regles.js`, `vrm-annonce-form.js`, `vrm-vrac.js`,
  `vrm-parrainage.js`, `vrm-mails-regles.js`, `vrm-mails.js`, `vrm-pages.js`, `vrm-gestion-regles.js`, `vrm-gestion-mots.js`,
  `vrm-gestion.js`, `vrm-cloud.js`, `vrm-tuto.js`. Leur liste : `FICHIERS_PANNEAU` (background.js, `<fichiers-panneau>`).
  Choisis parce que **seul vrm-badge.js** lit leurs globaux, et seulement en composant le panneau (A6 de l'audit le tient).
  Gardés au chargement : `vrm-publier.js` (le robot traduit les champs avec), `vrm-offres.js` (l'Accueil choisit son lien),
  `vrm-accueil.js`, `vrm-capte.js`, `vrm-taches.js`, `vrm-offre-site.js` (actifs sur la page).
- **`vrm-panneau-charge.js`** (3 Ko, injecté partout, devant vrm-badge.js) : `pret()` / `charger()`. Le fond
  (`chargerPanneauOnglet`) injecte la liste dans CET onglet, CE cadre (`chrome.scripting.executeScript`, fichiers du paquet,
  dans l'ordre d'avant ; `tabs.executeScript` un par un sans `chrome.scripting`). Une fois par page.
- **vrm-badge.js — rien n'est déplacé, 5 insertions** (`<panneau-a-la-demande>`) :
  1. après `const TU` : `PC9`, `panneauPret()` ;
  2. après le gardien de la carte (MutationObserver) : `chargerPanneau9()` (vues `null` refaites, carte montrée et composée
     à l'arrivée) et `quandPanneau9(fn)` ;
  3. dans `rendre()` : sans ses fichiers, le panneau n'est pas composé ; ouvert, il est caché le temps qu'ils arrivent
     (une ligne ajoutée devant le `if (carteFaite && …)`, qui reste tel quel derrière un `else`) ;
  4. après le pré-rendu au survol : survol, toucher, clavier sur le logo ⇒ les fichiers sont demandés ;
  5. le bloc `if (lienPanneau) {…}` devient `if (lienPanneau) quandPanneau9(() => {…});` (« Déposer » depuis l'app).
  Un refus du fond ⇒ le panneau se compose avec ce qu'il a, jamais caché pour toujours.
- **Orion, Firefox, Safari** : les 13 fichiers restent DÉCLARÉS, chacun à sa place d'avant
  (`scripts/_sites-facultatifs.cjs` `avecPanneauDeclare`, appelé par `manifesteAvecSites`) ⇒ manifeste identique à celui
  d'avant, au chargeur près ; `pret()` vrai d'emblée, rien n'est demandé.

## Preuves

- `scripts/audit-panneau-demande.cjs` (A1–A8, `--mutation` : 13 mutations, toutes rouges ; `--ext` l'arbre d'avant : rouge).
  Budget A4 : 3 918 447 octets + 10 %.
- `scripts/bancs/panneau-a-la-demande.cjs` : vrai Chromium, vraie extension, 6 types de pages inventées ; D1 (rien du panneau
  sans geste) rouge sur l'extension d'avant ; D3 à la 1re ouverture chaque fichier une fois ; D4 rien à la 2e ; D5 rien après
  un rechargement. La machine du 28 déc. était saturée (charge 60–95, navigateurs tués par manque de mémoire) : les temps
  sont des ordres de grandeur, les octets et les fichiers sont exacts.

## Ce qui reste (le gros)

vrm-badge.js (1,87 Mo) et vrm-ui.js (1,24 Mo) restent injectés partout : chacun est UNE fonction (une fermeture de
15 000 lignes pour vrm-badge.js) dont le logo, l'île du robot et le panneau partagent l'état. Les couper n'est pas un
déplacement de code : c'est une réécriture, à faire seul sur ces fichiers (trois autres branches les modifiaient le même jour).
