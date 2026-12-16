# 13 déc. 2026 — Compta : chaque année, la lecture des dates et l'estimation (lot `compta-estimation`)

Branche `claude/compta-estimation-13dec`. Décision de Julien : « Corrige tout ».

## Le constat

Un ami de Julien installe VRM : sa Compta ne montre RIEN pour 2025. Ce n'est pas une panne. Le chiffre
d'affaires déclaré est daté au jour du VERSEMENT (§5), et l'extension lit les dates de versement une vente à la
fois (`capterDatesVersementUn`, environ 20 par heure, les plus récentes d'abord, lignes `harvest_{uid}_txn_{tx}`
statut 450). Tant qu'une vente finalisée n'a pas sa date, elle est « à dater » et n'entre dans aucun mois ni
aucune année. Ses 67 ventes de 2025 attendaient leur tour.

## Ce qui change

1. **Compta → Argent, carte « Tes ventes par année »** (`src/composants/CaParAnnee.jsx`) : une rangée par année.
   - Titre : l'année. Valeur : le total de l'année. « au moins » s'il est partiel, « — » si rien de su.
   - Sous la valeur : « dont 1 240 € estimés ».
   - Sous-titre : « 12 ventes datées sur 67 · lecture en cours ». Sans lecture en cours : « garde un onglet
     vinted.fr ouvert » ; avec l'extension qui le sait (`versementsauto`) : « environ N h avec vinted.fr ouvert ».
   - Tout daté : « 67 ventes datées », sans estimation.
   - Un toucher sur l'année ouvre ses mois, chacun avec sa part estimée.
   - Un « Pourquoi ? » explique d'où vient l'estimation.
2. **L'estimation** : tant que sa date de versement n'est pas lue, une vente **Vinted** finalisée est placée dans
   l'année et le mois où elle a été **vendue**, marquée « estimation ». Elle passe à sa vraie date dès qu'elle est lue.
   Elle n'est jamais présentée comme complète : la part estimée est dite à part. Les data-* portent les
   centimes et les nombres (`data-cest-est-c`, `data-cest-est-n`, `data-cest-datees`, `data-cest-total-n`,
   `data-cest-date-c`, `data-cest-total-c`, `data-cest-partiel`, `data-cest-autres-n`, et par mois `data-cest-mois-*`).
3. **Seulement Vinted.** C'est la seule plateforme dont l'extension lit les dates une par une. Une vente Leboncoin,
   eBay ou Vestiaire « à dater » garde sa règle d'avant : elle n'est dans aucun mois et n'est jamais estimée.
   L'année qui en a se dit « au moins » (`autresN`). Une date de vente illisible n'est placée nulle part.

## Le choix pour l'URSSAF (écrit ici, comme demandé)

**Le montant « à déclarer » reste STRICT : il ne compte que les ventes datées.** Le registre « J'ai déclaré ce
mois » (`vrm_urssaf_declare`), les seuils, DAC7 et `caAnnee` n'additionnent jamais une estimation.

Pourquoi : déclarer un montant estimé à l'URSSAF, c'est déclarer un chiffre faux sans le savoir. Le registre
garde ce qui a été déclaré, et une estimation qui bouge le rendrait faux après coup.

À la place, l'estimation des ventes de la période se dit **À CÔTÉ** du montant :
- dans la carte « Déclarer » (`PrevisionUrssafCarte`) : une rangée « Estimées, pas comptées · + 240 € estimés »
  avec un « ? » (`data-urssaf-estime-c`, `data-urssaf-estime-n`) ;
- au téléphone, dans « Déclarer » v4 (`DeclarerV4`) : la même rangée (`data-arg-v4-estime-c`) ; le grand chiffre
  reste `D.ca`, le montant strict.

La couverture déjà en place (« au moins », « N à dater ») ne change pas. Jamais « encaissé ».

## Une règle, un propriétaire

- `src/estimationVersement.js` (pur) : `estimationParMois(aDater)` et `dateesParAnnee(lignes)` pour la
  publication ; `estimationAnnee(ligne, annee)` pour l'écran ; `estimeSurMois(ligne, mois)` pour Déclarer.
  La date de vente vient de `tsVenteADater` (`src/aDaterAnnee.js`), la même que `aDater.parMois` et `aDater.annees`.
- La publication de Ventes (`src/ecrans/Comptabilite.jsx`, `vinted_urssaf_mois.aDater`) y ajoute `estMois`
  (`{ 'AAAA-MM': { n, ca } }`, Vinted seul) et `dateesAnnees` (`{ AAAA: n }`). Elle les bâtit sur `aDater` de
  `ventesDeclarables`, où une vente annulée, retournée ou `PAS_UNE_VENTE` n'est jamais finalisée, et où un compte
  exclu n'entre jamais.
- Aucun mois publié ne change. Aucune copie serveur n'est touchée : `api/_lib/urssaf-regle.js` ne lit rien de neuf.
- Publication d'avant ce lot (sans `estMois` ni `dateesAnnees`) : les mois et les comptes disent « pas su » (null),
  jamais 0. La publication suivante de Ventes les remplit.

## Preuves

- `node scripts/audit-compta-estimation.cjs` : 40 contrôles. Il exécute la règle sur des ventes inventées (rien de
  daté, en partie, tout daté ; vente lue qui change de mois ; Leboncoin et eBay jamais estimés ; date illisible ;
  URSSAF strict ; publication ; écran).
  - Rouge sur `origin/main` (le module n'existe pas).
  - Rouge sous 6 mutations : filtre Vinted retiré, toutes les plateformes estimées, date devinée, « pas su » mis
    à 0, « au moins » retiré, estimation ajoutée dans `montantPeriodeUrssaf`.
- `node scripts/bancs/compta-estimation.cjs` : publication inventée en trois états, à 390 et 1512 px, en clair et
  en sombre, avec captures. Rouge sur un build d'avant (pas de carte).
- `npm run build`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-urssaf` : verts.

## Textes

`src/i18n/langues/{fr,en,es,it,de}/comptaEstimation.js` (clés `cest.*`). Nouveautés : `compta-par-annee-estimation`.
