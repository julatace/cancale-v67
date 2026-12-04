# 4 déc. 2026 · Statut des commandes Vestiaire / Leboncoin (extension 5.545.0)

Branche `claude/correctifs-registres-ext` (chantier R5, suite). Capture de Julien : panneau de l'extension sur
vestiairecollective.com → « Commandes ». Une vente du 2 nov., prise en charge par Chronopost le 7 nov. et LIVRÉE
le 18 nov. (ligne `depart_chronopost_<n°>`), s'affichait « À expédier », prix « — », sans photo. « À expédier et
annulée c'est la même, tu dois pas faire d'erreur comme ça. » (L'annulée est une AUTRE commande, autre id : rien
n'est fusionné.)

## Causes (mesurées dans le code)

- Panneau (`carteListesSite`, background.js) : `x.aExpedier === true ⇒ 'a_expedier'` passait avant tout. Ce drapeau
  vient de la liste « à expédier » du 2 nov., jamais relue en entier. Ni la preuve du transporteur, ni les étapes lues,
  ni la règle de l'app (`aExpedierVc`) n'étaient consultées. Leboncoin : `stepStatus === 'validation'` seul ⇒ « à expédier ».
- Prix « — » : `euro()` lisait `amount`/`value`, alors que `vc_ventes` porte `{ valeur, devise }`.
- Photo : la vignette n'acceptait que `*.vinted.net` (les photos Vestiaire sont en `https://images.vestiairecollective.com/…`).
- App : la preuve de départ ne savait dire que « pris en charge », jamais « livré ».

## Ce qui change

- `api/_lib/statut-commande.js` : UNE règle — annulée · terminée · livrée · en route · à vérifier · à expédier · pas su.
  La preuve du transporteur (ligne `depart_*`, SON n° exact, un n° ambigu ne prouve rien) passe AVANT le drapeau
  « à expédier ». Date limite passée sans preuve ⇒ « à vérifier » (dans le panneau). Recopiée telle quelle dans
  background.js (`<statut-commande-regle>`, `node scripts/audit-statut-commandes.cjs --recopie`).
- Panneau : statut par la règle (Vestiaire et Leboncoin), départs lus en scalaires `meta->>` (§4.4), prix `valeur`,
  vignette Vestiaire / Leboncoin, « Livrée » et « À vérifier » (5 langues), « à vérifier » reste dans les filtres
  « à expédier », « livrée » rangée avec les terminées.
- App : `departProuve` rend `livre`, `livreAt`, `phraseLivre` ; `etatVenteVc` rend `livreeTransporteur` (« Livrée —
  Chronopost l’a livré le 18 nov. », 5 langues).

## Pas fait (dit)

- Relire chez Vestiaire un état ancien : il faudrait une requête de plus vers Vestiaire (hors règles du budget). La
  preuve du transporteur corrige le cas montré.
- Dans l'app, la date limite passée sans preuve garde « À envoyer · date limite passée » (décision testée par
  `audit-vestiaire-a-expedier` D4) ; seul le panneau dit « À vérifier ».
- eBay n'a pas ce panneau ; son « à expédier » vient de `orderFulfillmentStatus` (règle eBay), non touché.

## Preuves

- `scripts/audit-statut-commandes.cjs` : 41 verts (règle, copie exacte, VRAI background.js sur la vraie forme, panneau,
  app). Sur `git archive origin/main` (+ la règle copiée) : 19 rouges, dont P1 « livrée ⇒ a_expedier » (le défaut de
  Julien). `--prouve` : 9 mutations, toutes rouges.
- Banc `scripts/bancs/commandes-vestiaire.cjs` (1512/390, clair/sombre) : 28 verts ; `BANC_RACINE=<avant>` : rouge,
  capture identique à celle de Julien.

## Geste de Julien

Installer l'extension **5.545.0**.
