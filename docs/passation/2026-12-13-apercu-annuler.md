# 13 déc. 2026 — « Voir avant d'allumer » et « Annuler un geste » (lot apercu-annuler, extension 5.645.0)

Session N4 (orchestrateur : chantier « automatismes clairs », sœurs N1 animations, N2 écran Automatismes + `CLES_AUTO`,
N3 journal de l'extension + « Tout arrêter »). Branche `claude/apercu-annuler-13dec`.

## Ce que Julien a dit (13 déc., « oui »)

1. **VOIR AVANT D'ALLUMER** : pour chaque automatisme prévisible, un aperçu EXACT calculé par la MÊME règle que le moteur
   (« N°12 · 60 € → 54 € le 15 déc. », « N°30 · rien : plancher atteint », « N°7 · rien : ni prix mini ni achat »),
   lecture seule, « pas su » dit ce qui manque ; allumer reste SON toucher, là où ça se règle aujourd'hui.
2. **ANNULER UN GESTE** : depuis « Ce que VRM a fait », « Annuler » sur les gestes RÉVERSIBLES seulement (baisse ⇒ ancien
   prix lu dans l'entrée ; refusé si le prix a bougé ; masquée ⇒ démasquer), par le chemin existant, confirmé, noté comme
   SON geste lié à l'entrée d'origine. Irréversible ⇒ pas de bouton, « ne s'annule pas » sous « Pourquoi ? ».

## Ce qui est livré

### 1. L'aperçu de la baisse par règle — Vinted (panneau de l'extension)
- **Une seule boucle** : `baissesPrevues` (bloc `<regles-auto-regle>` de `src/reglesAuto.js`, recopié par
  `node scripts/audit-regles-auto.cjs --recopie`). Le moteur `regleBaisseTickUn` l'APPELLE pour choisir ses baisses
  (avant : sa propre boucle) ; l'aperçu appelle la même. Une ligne par annonce en ligne de CE compte, en euros :
  `{ vouluC, quand, due }` (due maintenant, sinon la date où elle le sera — le prix calculé À CETTE DATE par `baisseDue`)
  ou `{ non }` (au-plancher · sans-plancher · sans-fiche · attente · sans-date · sans-format · prix · trop-bas).
- **Fond** : `apercuBaisseVinted` (action `apercuBaisse` du panneau) relit ce que lit le moteur (fiches, achats, dressing
  < 24 h, baisses rangées `cmd_prix_*`, formats `vrm_vinted_modele`) avec les réglages AFFICHÉS (allumée ou pas). Rien
  n'est rangé ni envoyé. « Pas su » : `{ ok: false, manque }` (compte, regle, fiches, dressing, dressing-ancien, baisses).
- **Panneau** (`vrm-badge.js` `apercuBaisseHtml6`) : section « Aperçu » sous les paliers %/jours, juste avant
  l'interrupteur de la rangée ; « 2 baisses prévues », puis « N°120 · 55 € → 52 € dès maintenant », « N°121 · 60 € → 57 €
  dès le 23 déc. », « N°122 · rien : ni prix mini ni achat »… ; « Pourquoi ? » dit : même règle, une baisse par passage
  (25–55 min), dans les plafonds, rien envoyé d'ici. Textes `ab_*` dans `vrm-ui.js` (5 langues).
- Capacité app `apercubaisse` = 5.645.0 (`EXT_CAPACITES`, `audit-coherence` : `apercuBaisseVinted`).
- Leboncoin et Vestiaire : **pas fait** (leurs moteurs `regleBaisseLbcTick` / `regleBaisseVcTick` ont leur propre boucle).

### 2. L'aperçu de la baisse par règle — eBay (Paramètres → eBay → Automatismes)
- **Un seul juge** : `jugerBaisseEbay` (api/_lib/ebay-automatismes.js) — le passage E1 l'appelle pour chaque annonce
  (avant : le même code en ligne dans la boucle) ; `apercuBaisseEbay` l'appelle à maintenant puis, « pas encore le jour »,
  à la date où il le sera.
- Route : `autolire` avec `apercu: { pct, jours }` (aucune 13ᵉ fonction, aucune nouvelle action) : lit ses annonces chez
  eBay, ses planchers, ses règles d'offre, rend `apercu` (ou `raisonApercu` : jeton, pas-lu, numerotation, devise, offres,
  regle). Rien n'est noté ni envoyé.
- Écran : `ApercuBaisseEbay` dans le groupe « Baisse par règle », sous les paliers, au-dessus du pied ; relu à chaque
  changement de palier. Textes `apercu.*` (src/i18n/langues/*/apercuAnnuler.js).

### 3. « Annuler » dans « Ce que VRM a fait »
- Règle pure : `src/automatisations/annuler.js` (`annulation(entree, tous, annulations)`).
  - `baisse_prix` FAITE sur Vinted, avec `prix.de > prix.vers` et l'identifiant d'annonce ⇒ commande **`modifier`**
    `{ id, prixAvant: vers, prix: de }` : l'extension relit le prix ; s'il n'est plus `vers`, **rien ne part**
    (code `prix-change`, sa garde du prix reste) ;
  - un geste PLUS RÉCENT sur la même annonce (baisse, modification) ⇒ « Le prix a bougé depuis, rien fait. », aucun bouton ;
  - `annonce_masquee` ⇒ commande **`afficher`** (porte `masquer`) ; déjà remise en vue (`annonce_demasquee` plus tard) ⇒ rien ;
  - irréversibles (offre acceptée/refusée, contre-offre, message, favori, bordereau, publication, republication,
    facture) ⇒ aucun bouton, « Ce geste ne s'annule pas. » sous « Pourquoi ? » ;
  - le reste (constaté chez Vinted, N°, e-mails, colis…) : ni bouton ni phrase ; rien de deviné (pas fait, ancien prix
    absent, pas d'identifiant ⇒ pas de bouton).
- Écran : `src/automatisations/AnnulerGeste.jsx` sous chaque ligne de `JournalVrm` (src/ecrans/Reglages.jsx).
  `BoutonAgir` (la porte `peutAgir` : extension connectée à CE compte, sinon éteint + la raison) → feuille « Annuler ce
  geste ? » (« N°12 : remettre 60 € » · « Plus à 54 € sur Vinted ? Rien ne part. ») → « Oui, annuler » → `envoyerGeste`.
- SA demande n'est notée qu'une fois la commande DÉPOSÉE : `vrm_annulations` (ligne `main`, `SYNC_KEYS`) =
  `{ [clé de l'entrée]: { at, cmd, type, id, compte } }`, borné à 200. Le journal la montre « Annulé par toi · N°12 »
  (preuve : « Ta demande, rangée dans ton compte VRM ») avec l'issue RELUE de SA commande (`LigneSuivi`), et la ligne
  d'origine n'a plus de bouton.
- **Pas fait** : annuler une baisse eBay (journal du moteur eBay, pas dans « Ce que VRM a fait » sous `baisse_prix`) ;
  annuler une contre-offre (Vinted ne permet pas de la retirer : classée irréversible) ; le « dernier geste » de l'écran
  Automatismes (écran de N2) : `<AnnulerGeste entree tous annulations poser article/>` est prêt à y être posé.

## Ce qui n'a PAS changé
Aucun défaut, plafond ni garde-fou : la baisse reste éteinte par défaut, le plancher, la réserve de 5, la prudence, le
captcha, les 45/h ; l'annulation réutilise `modifier` / `afficher` de l'extension avec toutes leurs gardes. Aucune
animation.

## Preuves
- `node scripts/audit-regles-auto.cjs --prouve` : A1 (aperçu règle ÉTEINTE = 59 → 56 € maintenant, rien rangé ni envoyé ;
  allumée, le moteur range EXACTEMENT cette baisse), A2 (60 → 57 € dans 11 jours ; plancher atteint ; sans plancher),
  A3 (« pas su » dit) ; mutations « aperçu ≠ moteur (date) », « (plancher) », « moteur hors de la boucle partagée »
  rougissent ; sur origin/main : P1 A1 A2 A3 rouges. (Deux mutations anciennes, « captcha ignoré » et « supprimer au lieu
  de masquer », visent un texte qui n'existe plus déjà sur origin/main — non touchées ici.)
- `node scripts/audit-ebay-automatismes.cjs` : C0 (la VRAIE route `autolire` + `apercu` : 100 → 90 €, 85 → 80 €, sans SKU
  / sans plancher dits, rien écrit chez eBay ni en base ; à 30 j : dans 10 jours ; allumé, le passage baisse EXACTEMENT
  les annonces et prix de l'aperçu) ; rouge sur l'arbre d'origin/main.
- `node scripts/audit-annuler-geste.cjs --prouve` : U1–U7, W1–W4 ; 8 mutations rougissent ; rouge sur origin/main.
- Bancs : `annuler-geste` (nouveau, CI) 4 combinaisons × B1–B7 ; `ebay-automatismes` (aperçu = `apercuBaisseEbay` EXÉCUTÉ
  dans le banc) ; `agent-panneau` B1–B4 (le panneau, aperçu = `baissesPrevues` exécuté). Captures regardées 390/1512,
  clair/sombre.
- ⚠️ Le banc `annuler-geste` sert `/api/compte?mode=aidant` avec `liens: []` : sur origin/main, « Mon compte » tombe
  (`PartageAidant`, « reading 'length' ») quand la route répond sans `liens` — corrigé par la PR #2056 (pas fusionnée).

## Geste de Julien
Installer l'extension **5.645.0** (aperçu de la baisse dans le panneau). Rien d'autre.
