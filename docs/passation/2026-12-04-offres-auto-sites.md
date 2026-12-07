# 4 déc. 2026 · Chantier F1 — Offres acceptées seules, site par site (extension 5.535.0)

Branche `claude/offres-auto-sites`. Demande (docs/lancement/chantiers.md, F1) : « Offre acceptée seule au prix mini, quand
il l'a allumé, sur Vinted, Leboncoin, Vestiaire, eBay. UN seul écran de réglage, un interrupteur par site, tous éteints
par défaut, confirmation « une offre acceptée vend la paire ». Pas de prix mini ⇒ rien. eBay : seuil natif
`BestOfferAutoAcceptPrice` = prix mini. Garde-fous §3 gardés. »

## Ce qui est livré

| site | qui accepte | réglage | règle |
|---|---|---|---|
| Vinted | l'extension (`autoAccepterOffres`, inchangé) | `vinted_offres_auto` (un pour tous ses comptes, ligne `vrm_reglages_auto`) | offre ≥ prix mini posé à côté du N° |
| Leboncoin | l'extension, par la page (`offresAutoSitesTick` → `repondreOffreLbc`, geste APPRIS) | `vrm_offres_auto_sites.comptes['lbc:{compte}'].accepter` | `oasDecision` : accepter exige `plancherDe === 'mini'` |
| Vestiaire | l'extension, par la page (`repondreOffreVcInterface`) | `vrm_offres_auto_sites.comptes['vc:{compte}'].accepter` | idem |
| eBay | **eBay** (seuil natif) | moteur `seuil` des automatismes eBay du compte (`ebay_tokens_automatismes`) | E7 : `BestOfferAutoAcceptPrice` = `seuilMiniEbay` (prix mini, + majoration eBay) |

- **L'écran** : Réglages › Ventes et colis › « Offres acceptées seules » (`src/offres/OffresAutoUnEcran.jsx`, règle
  `src/offres/offresUnEcran.js`). Un interrupteur par site et par compte, tous éteints ; allumer ⇒ confirmation
  « Une offre acceptée vend la paire… » ; éteindre ⇒ rien à confirmer (§2.10) ; un état pas lu ne se bascule jamais.
- **Leboncoin / Vestiaire** (commits précédents de la branche) : la règle `src/offresAutoSites.js` (bloc recopié dans
  `background.js`), le moteur `offresAutoSitesTick` (délai au hasard 3–20 min, chaque offre une fois, note de l'acheteur,
  plafonds, réserve, pause 403/429, compte de l'onglet, arrêt au captcha, geste jamais appris ⇒ rien). Ce lot y ajoute :
  **accepter exige SON prix mini** (l'achat + 10 % reste le plancher des contre-offres, jamais une acceptation) et le
  défaut « au prix mini » (`pct: 100`). Refus / contre-offre / relance existent dans la règle mais l'écran n'allume que
  l'acceptation.
- **eBay E7** (`api/_lib/ebay-automatismes.js`, passage horaire existant) : pose le seuil sur chaque annonce dont le SKU
  `VRM-{n°}` a un prix mini ; jamais au-dessus du prix ; jamais à la place d'une règle de SON clic (montant différent de
  celui que VRM a posé) ; suit le prix mini ; éteint (ou prix mini retiré, ou passé au-dessus du prix) ⇒ retire le seuil
  que VRM a posé, seulement si eBay montre encore ce montant (`seuilsARetirer` garde la ligne « à visiter »). Marqué
  avant, relu après, journal (`seuil` / `seuilretire`). VRM n'appelle toujours aucune route d'acceptation.

## Preuves
- `node scripts/audit-offres-un-ecran.cjs --prouve` — 20 contrôles, 5/5 mutations rouges ; rouge sur origin/main.
- `node scripts/audit-ebay-automatismes.cjs` — section K (14 contrôles) ; `--mutation=seuilmini|seuilatoi|seuilretrait|seuilconfirme` rouges ; 7 rouges sur origin/main.
- `node scripts/audit-offres-auto-sites.cjs --prouve` — 51 contrôles, 11/11 mutations (dont `mini-exige`).
- `node scripts/audit-offres-auto.cjs` — l'interdiction « seuil hors de api/ebay.js » garde une exception ÉTROITE : le
  seul bloc E7, valeur `seuilMiniEbay`, derrière `R.seuil.actif` (muté : valeur = plancher ⇒ rouge).
- `node scripts/bancs/offres-un-ecran.cjs` — 390/1512, sombre/clair : 4 interrupteurs éteints, Annuler n'écrit rien,
  Leboncoin puis Vestiaire confirmés ⇒ les deux rangés au prix mini, eBay confirmé ⇒ route avec `confirme`, éteint sans
  feuille ; rouge sur origin/main ; captures regardées.

## Ce qui reste / à savoir
- Leboncoin et Vestiaire exigent l'extension **5.535.0** et un geste APPRIS de SON clic (accepter une fois à la main).
- eBay : non mesuré contre le vrai eBay (faux eBay du banc, comme les autres automatismes) ; le passage est horaire.
- Le banc n'est pas dans la liste CI des 21 bancs (workflow non touché).

## Numéro de version
Le numéro réservé à ce chantier était 5.524 ; pendant le chantier, `main` a servi **5.530.0** (correctifs-registres-ext)
sans `offresAutoSitesTick`. Une capacité doit arriver dans une version PLUS HAUTE que toute version servie sans elle
(`audit-coherence`), et une version servie ne change jamais de contenu : le lot sort donc en **5.535.0** (numéro donné par la coordinatrice : 5.533 est réservé à C1 capture-fiable). Si le coordinateur fusionne d'autres versions avant, renuméroter au-dessus.
