# 13 déc. 2026 — Automatismes clairs, côté EXTENSION (N3) — extension 5.644.0

Session enfant N3 du lot « automatismes clairs » (`2026-12-13-automatismes-clairs.md`, orchestrateur). Demande de Julien,
mot pour mot : « Tu vas t'occuper de tout ce qui est automatisation avec vrm avec extension pour les favoris eBay etc que
tout soit clair précis simple et traçable je veux que on est plus d'animation et. Tout doit être améliorer ».
Ma part : l'EXTENSION (`vinted-sync-extension/`). L'app et le serveur sont à N2 (`claude/automatismes-clairs-13dec`), les
animations à N1. Branche `claude/automatismes-ext-13dec` ; elle CONTIENT la branche de N2 (fusionnée) : à fusionner après
ou avec elle.

## Ce que Julien voit

Panneau de l'extension → Paramètres → Automatisations (les quatre groupes) :
- **mêmes noms et même ordre que l'écran « Automatismes » de l'app** : les noms, les phrases et l'ordre viennent du contrat
  de N2 (`src/automatisations/cles.js`, `src/i18n/langues/*/automatismesClairs.js`) RECOPIÉS par script ; « Prix et
  annonces » pour l'ancien « Baisse de prix ». Les quatre groupes restent (sa décision du 12 déc., « en 4, comme Vintex ») :
  le groupe « Vendue ailleurs » de l'app se range à la fin de l'après-vente — la SUITE des rangées est celle de l'app ;
- sur chaque rangée qui fait des gestes, une ligne fixe (≤ 8 mots, jamais coupée « … », rien ne bouge) :
  - `Dernier : 26 min · N°45 · Offre acceptée 52 €` (le dernier geste NOTÉ, son N° et son prix lus au journal) ;
  - `Pas fait · sous ton prix mini · 2 h` (un geste automatique refusé, et pourquoi) ;
  - `Arrêté · compte limité · 40 min` (allumé mais arrêté depuis son dernier geste : captcha, prudence, 403/429, plafond,
    abonnement, « Tout arrêter », restriction…) ;
  - `Rien fait encore` (jamais « 0 ») ; `—` si le journal n'a pas pu être lu ;
  - la même ligne en tête du détail (au téléphone, un groupe d'une rangée ouvre directement son détail).
- les rangées qui ne sont pas des automatismes (filtres des favoris, réponses rapides, dressing amélioré) n'ont pas de ligne.

## Les règles (contrat partagé avec N2)

- **Entrée du journal** (`entreeJournal`, rebâtie champ par champ) : `auto: '<clé>'` (liste fermée `CLES_AUTO`, ou `'*'`
  = tout le compte ; `auto: true` d'avant reste lu), `raison` = un code de `RAISONS_AUTO` (un mot inconnu ⇒ `autre`,
  jamais un texte), `num` = le N° (`[A-Z]{0,3}\d{1,7}`, par identité, jamais deviné). Sortes neuves : `auto_arret`
  (arrêt), `auto_refus` (geste automatique refusé), `relance_offre`, `retiree` (pause Leboncoin), `lancee`
  (republication programmée partie, `n` articles). Un arrêt / refus sans raison ou sans clé n'entre pas.
- **Lignes** : Vinted `journal_vrm_{uid}_{nav}` (inchangée), Vestiaire `journal_vc_{compte}_{nav}` (existait), **Leboncoin
  `journal_lbc_{compte}_{nav}` (neuve ; avant, tout `noterJournal('lbc:…')` se perdait)**. Jamais `main`.
- **Un arrêt se dit UNE fois** (`noterArret`, mémoire `vrmArretsNotes`) : même automatisme + même raison ⇒ rien de plus ; un
  geste de cet automatisme efface la mémoire (l'arrêt suivant se redit). Arrêts de tout le compte (`auto: '*'`) : prudence
  posée (403/429), restriction / suspension lue (`restrictionCompteDit`, mode auto), `secuObserver` (captcha, 403/429 sur
  Leboncoin et Vestiaire), la porte `porteDiscretion` (abonnement, « Tout arrêter », vérification) — jamais pour un geste de
  SON toucher ; le plafond par type (favoris, offres) sur son automatisme.
- **Jamais bloquant** : toute note part à côté (`Promise.resolve(...).catch`), une écriture ratée rend `false` ; aucune
  décision de porte, aucun défaut, aucune cadence, aucun plafond, aucun garde-fou changé (`porteDiscretion` enveloppée :
  MÊME résultat).
- **Points d'écriture** (clé) : offres auto (`offres_accepter`), paliers (`offres_paliers`, refus au plancher), agent
  (`offres_agent`, seul un geste FAIT ; sa note `agent` d'avant, jamais admise au journal, est retirée), relance
  (`offres_relance`), favoris auto (`favoris_messages`, sauté + raison), lot (`favoris_lot`), baisse de la règle
  (`prix_baisse`, Vinted, Leboncoin, Vestiaire ; refus avec raison), cycle de vie (`repub_cycle`, baisse et
  republication), brouillons seuls (`brouillons_auto`, refus avec raison), republication programmée (`repub_programme`,
  partie / pas partie), bordereau auto (`av_bordereau`), après-vente (`av_msg_*`, `av_eval5`), stock auto (`stock_auto`),
  masquée sur Vinted (`masquer_ailleurs`), pause Leboncoin (`retirer_partout`), message après vente Leboncoin
  (`av_msg_vente`). Offres Leboncoin / Vestiaire : `oas_journal_{nav}` (lu par le serveur de N2, clé `offres_sites`) ; un
  geste auto Vestiaire n'est plus noté EN DOUBLE dans `journal_vc_*`.
- **Copie par script** : `node scripts/recopier-cles-auto.cjs` réécrit les blocs `<cles-auto>` (background.js : clés,
  raisons ; vrm-badge.js : ordre, groupe, rangée) et `<cles-auto-noms>` (vrm-ui.js : `auc_*`, `aug_*`, `aur_*` en 5
  langues). `--verifie` : rouge si une copie diffère (dans l'audit).
- Capacité `journalauto` (5.644.0, `tracesAuto`) dans `EXT_CAPACITES` ; `EXT_ATTENDUE` 5.644.0.

## Preuves

- `node scripts/audit-automatismes-ext.cjs --prouve` : 29 contrôles sur le VRAI background.js (`_fond-vm.cjs`) + 11
  mutations toutes rouges ; **rouge sur origin/main** (21 contrôles, `--src` du code d'avant).
- `scripts/bancs/automatismes-trace.cjs` (vrai panneau relié au vrai fond, 1512 / 390 tactile, clair / sombre) : 56 verts ;
  rouge sur l'arbre d'avant (`BANC_EXT`) ; captures regardées (offres, prix et annonces, après-vente, téléphone).
- Bancs existants du panneau : `panneau-simple`, `panneau-reglages-conserves`, `agent-panneau` verts.

## Reste / gestes

- Julien : installer l'extension **5.644.0** (sans elle, rien n'est noté avec sa clé et le panneau dit « — »).
- N2 : `RAISONS_AUTO` n'a pas encore `tout_arrete`, `pas_appris`, `compte_precieux`, `heure_passee`, `compte_banni`,
  `compte_bloque` — l'extension les envoie en `autre` tant qu'ils n'y sont pas (relancer le script après). Le serveur ne lit
  pas encore `journal_lbc_*`, ni `auto_refus`, `retiree`, `lancee` (demandé à N2).
- Le nom « Pause sur Leboncoin » (`retirer_partout`) couvre une rangée du panneau qui règle aussi Vestiaire / eBay : à revoir
  côté contrat si besoin.
