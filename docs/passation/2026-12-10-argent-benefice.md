# 10 déc. 2026 — Argent : bénéfice, argent généré et détail par site

Demande de Julien (capture d'Argent, iPhone, vue « Année ») : « Je veux que tu mettes le
bénéfice ici, l'argent généré au total et par plateforme. Et toujours avec le même design. »
Puis : « Fait bien stp ».

Branche `claude/argent-benefice`, PR non fusionnée (feu vert du coordinateur).

## Ce qui change à l'écran

- **Mois et Année (iPhone, v4)** : au-dessus de la liste Ventes / Achats / Frais / Bénéfice,
  une ligne dit sa base : « Ventes finalisées, au jour de la vente » (le héros « Reçu » reste
  daté au VERSEMENT — vendu ≠ reçu, chacun dit le sien).
- **Année** : la ligne « Bénéfice » est désormais dans la liste comme au Mois (même porte
  « N prix manquants » vers la saisie en série) ; elle n'est plus répétée sous le grand chiffre.
- **« Par site »** (nouveau, sous la liste) : Vinted, Leboncoin, eBay, Vestiaire, « Ailleurs » —
  pour chacun l'argent généré (ventes) et, en petit, « bénéfice X € », « bénéfice X € · 2 sur 3 »
  (couverture des prix d'achat connus) ou « bénéfice — ». Une rangée où il manque des prix est une
  porte vers la saisie. Le total des sites = la ligne Ventes, au cent. Une seule plateforme ⇒ la
  liste ne s'affiche pas (elle répéterait Ventes et Bénéfice). « Pourquoi ? » explique le reste.
- **Bureau (≥ 760 px)** : sous « Combien j'ai gagné ? », deux cartes « Par site · décembre » et
  « Par site · 2026 », un seul « Pourquoi ? ».
- **Achats « — »** quand aucun prix d'achat n'est connu (avant : « ≥ 0 € », interdit par §5
  « au moins 0 ne se dit jamais »). Mois et Année.

## La règle (aucune seconde règle)

Propriétaire unique inchangé : `vrm_benefice_jours`, publié par l'écran Ventes
(`src/ecrans/Comptabilite.jsx`, `ajouterVenteBenefice` / `jourBeneficeEnTableau`), lu par
`beneficePeriode` (`src/App.jsx`).

- `BENEF_CHAMPS` gagne 20 champs en fin de tableau : pour Leboncoin (L), eBay (E), Vestiaire (Vc),
  Ailleurs (Ai) : `ca`, `caCouv`, `cout`, `fraisCouv`, `fi` (frais inconnus). Vinted = total − les
  autres. Un jour sans vente hors Vinted reste à 16 cases (poids de la ligne inchangé pour Julien :
  mesuré 2026, 1 235 ventes dont 4 hors Vinted, ~110 Ko).
- Publication passée en `v: 3` (republiée une fois par l'écran Ventes). Un jour à l'ancien format
  qui a des ventes hors Vinted ⇒ `parEur: false` : les euros par site disent « — » (avec la phrase
  `v4ps.pasPublie` sous « Pourquoi ? ») jusqu'à la republication — jamais une répartition devinée.
- `beneficeParSite(v, taux, urssaf)` : bénéfice d'un site = ventes au prix connu − leurs achats −
  leurs frais connus − l'URSSAF de ces ventes ; `null` (« — ») si aucun prix connu ou des frais
  inconnus. Les dépenses ne se répartissent pas par site (dit sous « Pourquoi ? »). eBay : montant
  reçu (`montantRecuEbay`), le port n'est ni recette ni charge (règle existante, pas touchée).
- Comptes exclus et ventes annulées : hors publication (règle existante), donc hors sites.
- Copie serveur refabriquée : `node scripts/audit-bilan-mois.cjs --recopie` (`api/_lib/benefice-regle.js`).

## Fichiers

`src/App.jsx` (BENEF_CHAMPS, cumulerBenefice, resumeBenefice, beneficeParSite, beneficePeriode) ·
`src/ecrans/Comptabilite.jsx` · `src/ecrans/Compta.jsx` (Mois/Année : `parSite`, `parEur`,
`saisirPrix`, porte Année) · `src/natif/ecrans/ArgentParSite.jsx` (morceau à la demande, 1,85 kB) ·
`src/natif/ecrans/ArgentV4.jsx` · `src/natif/ecrans/ArgentMois.jsx` · `src/natif/v4-argent.css` ·
`src/i18n/langues/*/argentParSite.js` (5 langues) · `src/nouveautes.js` ·
`scripts/audit-argent-par-site.cjs` · `scripts/bancs/argent-par-site.cjs` · listes d'extraction de
5 audits (`beneficeParSite`).

## Preuves

- `audit-argent-par-site` : 34 verts ; `--prouve` : 12 mutations, 12 rouges (euros d'un site
  oubliés, publication coupée à 16, ancien jour rangé chez Vinted, bénéfice sans URSSAF, site sans
  prix à 0 € au lieu de « — », frais eBay pas lus à 0, liste à un site, porte retirée, Mois/Année
  sans sites, v: 2 gardé, bénéfice écrit deux fois à l'Année).
- Banc `argent-par-site` (vrai chemin : Ventes publie, Argent lit) : 54 verts à 390 px tactile et
  1512 px, sombre et clair, + cas « aucun prix connu » et « une seule plateforme ». Données :
  quatre comptes dont un exclu (vente de 99 999,99 € qui ne doit apparaître nulle part), une vente
  annulée, une vente de 123 456 € (6 chiffres), eBay (SKU), Leboncoin sans prix ; Vestiaire et un
  bénéfice négatif sont dans l'audit. Aucun montant écrit deux fois dans la liste et les sites ;
  rien ne bouge au chargement (position de la liste mesurée par rapport à la section).
- Verts : bilan-mois, benefice, benefice-unique, benefices-jours, carte-chiffres, comparer-mois,
  transp-depenses, urssaf, revue-argent, argent*, boutons, boutons-natifs, couleurs, icônes,
  traduction(-appels), quoi-de-neuf ; bancs budget-vitesse (compta, journee, ventes : aucun plafond
  relevé) et textes-visibles (compta).

## Remarques pour la suite

- Au bureau, Leboncoin/eBay peuvent montrer le même montant dans les deux cartes (mois et année)
  quand toutes leurs ventes sont du mois : deux périodes, pas un doublon de notion.
- Le bandeau « Porte-monnaie en cours de lecture » s'insère AU-DESSUS d'Argent pendant le
  chargement et décale toute la section (~70 px) : pas de ce lot, signalé au coordinateur.

## Revue du coordinateur (10 déc., après l'ouverture de la PR)

- **Rangée Bénéfice, la même au Mois et à l'Année** (`valeurBenefice`, `src/natif/ecrans/ArgentV4.jsx`) : le montant,
  puis « N prix manquants » sur sa propre ligne (à l'encre ; la rangée entière ouvre la saisie en série — banc P11 :
  le toucher à l'Année ouvre la feuille de saisie), puis « avant tes dépenses » en gris. La hauteur suit le nombre de
  lignes (`data-arg-benef-lignes`, 54 / 64 / 82 px) : plus rien ne déborde de la rangée.
- **Pas de « ≥ » devant le bénéfice partiel** (demandé, refusé avec raison) : c'est le bénéfice des ventes au prix
  connu, PAS un plancher — une paire au prix inconnu peut être vendue à perte (`src/beneficeNoms.js`, App.jsx
  `netConnu` : « jamais au moins »). Écrire « ≥ » affirmerait un minimum faux. Le manque est NOMMÉ dessous à la place
  (§5 « le manque nommé ») ; l'audit refuse un « ≥ » ajouté (mutation).
- **« 3 sur 4 » ⇒ « prix connu 3/4 »** par site ; « Pourquoi ? » dit que ce n'est pas un minimum.
- **« avant tes dépenses » à l'Année aussi** (même condition que Mois, `avantDepenses` dans `Compta.jsx`).
- **« bénéfice — » expliqué** sous « Pourquoi ? », site par site (`raisonsPasSu`) : aucun prix d'achat connu, frais
  de vente pas lus, ou montants par site pas encore calculés. Au bureau, les raisons du mois sont dites sous la carte
  de l'année (une seule « Pourquoi ? »).
- Captures du haut d'écran (héros + liste) ajoutées au banc (`argent-haut-mois-*`, `argent-haut-annee-*`).
