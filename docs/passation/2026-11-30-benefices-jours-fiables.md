# 30 nov. · Ventes et bénéfice par jour fiables (`claude/benefices-jours-fiables`)

Julien (30 nov.) : « les bénéfices, les ventes par jour doivent bien être fiables, là c'est pas parfait du tout ».

## L'inventaire (une notion, un propriétaire)
- **VENDU par jour** (ventes faites, toutes plateformes, à la date de VENTE) : `ventesFaites` (App.jsx) → `resumeVendu`
  (coque : Aujourd'hui « Vendu », la photo du widget `widget_stats`), `bilanLignes` (carte des chiffres), `venduPeriode`
  (Statistiques), le `vendus` de l'écran Ventes. Inchangé : la règle est la bonne.
- **BÉNÉFICE par jour** : la publication `vrm_benefice_jours` (propriétaire : l'écran Ventes) — `jours` (finalisées) et
  `encours` (ventes faites pas finalisées, 35 jours) en centimes par `ajouterVenteBenefice`. Lue par Aujourd'hui (jour,
  semaine : jours + en cours), Argent / Comptabilité / mois bouclé / clôture (finalisées), le bilan du mois par e-mail
  (api/_lib/bilan-mois.js, copie `benefice-regle.js`), l'accompagnement. **Sa fabrication vit maintenant dans
  `joursBenefice` (src/ventesJours.js)**, appelée par l'écran Ventes avec les règles d'App.jsx (rien recopié), exécutée
  par l'audit.
- **Le jour d'une vente** : `jourVente(t)` (src/ventesJours.js) = le jour de PARIS (`jourParis`). Utilisé pour toutes les
  CLÉS publiées : bénéfice (`jours`, `encours`), reçu par jour (`recuJours`), CA finalisé par jour (`caFinaliseParJour`,
  jours où tu as vendu), CA des autres sites par jour (`caAutresParJour`).
- « Par mois » de Statistiques › Gains (`beneficeReleve`, au VERSEMENT) reste l'autre notion, dite (27 nov.).

## Les écarts trouvés (journée inventée, chaque écran comparé au calcul à la main)
Sur le code d'avant, appareil à Paris (le cas de Julien) :
1. **Compte personnel dans le bénéfice et dans « Vendu » de l'écran Ventes.** La coque (Aujourd'hui, widget) l'écartait
   (`comptesHorsTotaux`), l'écran Ventes non (`isHidden`) : Ventes disait 6 ventes · 392 € le 30 nov., Aujourd'hui 5 · 362 €.
   Le bénéfice des finalisées de novembre comptait sa vente (187 € au lieu de 162 €, coût connu 5/6 au lieu de 4/6).
   → `horsTotauxOf = isHidden || comptePersoOf` pour « Vendu » de Ventes, `totals`, la publication et le relevé
   `vrm_stats_ventes` (ses ventes restent dans les LISTES).
2. **Une vente Vinted au prix pas lu entrait à 0 € AVEC son prix d'achat** (`o.price?.amount`) : un bénéfice négatif
   inventé (−12 €) ; **une vente en livres comptait en euros** (+30 €). Bénéfice d'aujourd'hui : 48 € au lieu de 93 €.
   → `montantCommandeLu` : la vente compte dans le NOMBRE, hors couverture (prix d'achat traité comme inconnu).
3. **Leboncoin et Vestiaire vendus, pas encore finalisés : dans « Vendu », dans aucun bénéfice du jour** (« 3 ventes,
   bénéfice sur 1 »). → `ventesAutresBenefice({ enCours: true })` → `encours` (même identité, même prix d'achat).
4. **Une vente Leboncoin datée à la main** (`vrm_lbc_dates`) : dans « Vendu » ce jour-là, dans AUCUN jour du bénéfice
   (`avecDatesLbc` manquait). → ajouté.
5. **Widget au changement de mois** : la photo de l'app était datée par `updatedAt.slice(0, 7)` (mois UTC) ; publiée le
   1er entre 0 h et 1 h (2 h l'été), elle était « du mois d'avant » et refusée : le widget repassait aux e-mails (Vinted
   seul). → l'app écrit `ym` (le mois que `caMois` compte), sinon mois de Paris de l'heure (`api/_lib/mois-widget.js`) ;
   les ventes vues par e-mail du repli aussi au mois de Paris.
6. **Une même vente lue deux fois** (deux appareils) : la publication ne dédoublait pas elle-même (elle comptait sur
   `loadOrders`). → `joursBenefice` dédouble par identité (transaction, `lbc:`, `ebay:`, `vestiaire:`).

Sur un appareil réglé hors de France (et pour le serveur, en UTC) :
7. **Les clés de jour étaient celles de l'APPAREIL** (`jourClef(new Date(t))`, `cleJourLocal`, `jourLocal`) : à Tokyo,
   la vente de 23 h 30 (Paris) du 30 tombait le 1er, novembre perdait 3 ventes sur 6 ; à New York la vente de 0 h 30 du
   1er tombait le 30. → `jourVente` (Paris).
8. **Le bilan du mois par e-mail bornait au minuit UTC** : juste seulement si le serveur tourne en UTC (à New York :
   1 vente au lieu de 6). → bornes de calendrier (`new Date(y, m - 1, 1)`), justes sous tout fuseau.

## Ce qui reste à l'appareil (limite, dite)
Les BORNES d'un écran (« aujourd'hui », « ce mois », semaine) restent celles du calendrier de l'appareil (`resumeVendu`,
`debutPeriode`, `bornesPeriode`, carte des chiffres) : sur un même appareil elles se répondent. Sur un appareil en France
— le cas de Julien — bornes et clés coïncident. Les passer toutes à Paris est un chantier à part (debutPeriode est lu
partout). Les ventes vues par e-mail pas encore relues sur Vinted et les ventes importées sont dans « Vendu », pas dans
le bénéfice (aucun prix d'achat relié) ; Vestiaire au montant pas sûr reste « sans N vente Vestiaire ».

## Preuves
- **`scripts/audit-benefices-jours.cjs`** (nouveau) : une journée inventée (2 comptes Vinted, 1 personnel, Leboncoin en
  cours + datée à la main, eBay frais lus / pas lus, Vestiaire pas versée, annulation, retour, paire republiée, vente lue
  deux fois, livres, prix pas lu, paire d'un lot, 23 h 30 / 0 h 30 Paris) passée par les VRAIES règles (App.jsx et
  écrans extraits dans un vm, src/ventesJours.js, api/_lib/bilan-mois.js, api/_lib/mois-widget.js, caAutresParJour) sous
  4 fuseaux (Paris, Tokyo, New York, UTC) ; chaque écran = le calcul à la main. **42 verts.**
  - Sur `origin/main` (arbre `git archive`, audit copié) : **39 rouges** (Paris : Ventes 392 € ≠ 362 €, bénéfice du 30
    157 € ≠ 132 €, d'aujourd'hui 48 € ≠ 93 €, novembre 187 € ≠ 162 €, bilan serveur idem, widget « 2026-11 » ≠ « 2026-12 »).
  - `--prouve` : voir le PR (11 mutations : jour de l'appareil, prix brut, compte personnel ×2, en cours oubliés, dates
    LBC oubliées, dédoublement retiré, CA autres sites au jour de l'appareil, widget mois UTC, bilan serveur minuit UTC,
    en cours Leboncoin finalisée comprise).
- Audits remis à la règle (en le disant) : `audit-benefice` (la publication passe `ajouterVenteBenefice` et la lecture du
  prix d'achat à `joursBenefice`), `audit-ce-qui-rapporte` (`horsTotauxOf` ⊇ `isHidden`), `audit-donnees-ecrans`
  (« jours où tu as vendu » au jour de Paris).

## Geste de Julien
Aucun.
