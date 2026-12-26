# 24 déc. 2026 — « Ces N annonces stagnent » + « Republier ces N » (republier-stagnantes)

Julien (24 déc.) : « un bouton republier en un clic dans l'extension pour remonter les annonces qui stagnent ».
Branche `claude/republier-stagnantes-24dec` (depuis `claude/train-app-7-23dec`).

## L'existant (vérifié avant de coder)

| pièce | ce qu'elle fait | critère |
|---|---|---|
| `src/quoiRepublier.js` + `src/design/QuoiRepublier.jsx` (11 nov.) | « Quelles annonces republier ? » en tête de l'atelier Republier (Comptabilite.jsx) ; un toucher COCHE | ancienneté LUE ≥ 30/60/90 j, vues LUES ≤ V, favoris LUS ≤ F ; pas lu ⇒ « à vérifier » |
| `src/republierPriorite.js` + `RepublierPriorite.jsx` (21 nov.) | segment « À republier » d'Annonces, classé (score), « Republier N » sur SON cochage (rien coché d'office depuis le 23 déc.) | âge « Dorment » + score vues/favoris + « s'essouffle » |
| `src/qualite/annonces.js` `annoncesFroides` (5.782) | « Ne plaisent pas », app + panneau, conseil photo/prix, AUCUN bouton republier | ≥ 150 vues, ≤ 1 favori, ≥ 7 j |
| `src/agir/ChoixRepublier.jsx` | L'ATELIER côté app : chemin (main / auto), photos, réglages, CONFIRMATION de l'ordre coffre → brouillon → suppression → en ligne | — |
| panneau `republierDirect6(ids)` (vrm-badge.js) | ouvre l'atelier du panneau pré-rempli (espacement aléatoire 2–6 min, photos, options), « Lancer » = `atelierLancer` confirmé | — |
| bm « Anti-stagnation » (cycle) | automatisme éteint par défaut (baisse puis republication) | jours sans vente |

Ce qui manquait : une liste « Ces N annonces stagnent » avec UN bouton qui remet ces N à l'atelier (sans cocher une à une),
côté app et côté panneau.

## Ce qui est fait (app)

- `src/republier/stagnantes.js` (pur) — `annoncesStagnantes(articles, { reglage, maintenant, comptesExclus, plafond })` :
  la règle EST `quoiRepublier` (aucune copie), sur les annonces Vinted EN LIGNE du modèle d'Annonces ; vendue (n'importe quel
  site), réservée, en vérification, compte « achats »/« perso »/en pause/banni ⇒ jamais proposée, compté ; « 0 vue » sur une
  annonce aimée = pas lu. Par compte ; au plus `PLAFOND_UN_COUP` = 30 (= `REPUB_PAR_JOUR`), jamais plus de 50
  (= `REPUB_PAR_JOUR_MAX`) ; le reste compté (« N autres demain »). `selectionStagnantes(groupe)` ⇒ `[{ uid, id }]`.
- `src/republier/Stagnantes.jsx` — par compte : « Ces N annonces stagnent », 3 rangées (raison « 45 j en ligne · 12 vues ·
  0 favori »), « Voir les N », UN bouton « Republier ces N » ; « Pourquoi ? » dit le critère et que rien ne part sans « Oui ».
- `src/ecrans/AnnoncesEgalite.jsx` — monté en tête du segment « À republier » ; « Republier ces N » =
  `demanderActionAnnonces('republier', sel)` ⇒ l'atelier existant (ChoixRepublier) pré-rempli : SES réglages, SON chemin, SA
  confirmation. Le N° suit par identité (`src/repriseNumero.js`, inchangé).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/republierStagnantes.js` ; « Quoi de neuf » : `republier-stagnantes`.
- Audit : `scripts/audit-republier-stagnantes.cjs` (S1 critère lu · S2 identité · S3 plafonds · S4 aucun envoi sans clic, vue
  RENDUE · S5 ordre coffre → brouillon → suppression → mise en ligne dans `recreerParRequetes` · S6 N°) ; `--prouve` : 17 mutations.

⚠️ Choix assumé : « Republier ces N » remet les N à l'atelier d'UN toucher (le 23 déc. Julien a voulu « rien de coché d'office »
dans « À republier » ; ici rien n'est coché d'avance non plus : c'est le bouton qui choisit, et l'atelier confirme).

## Ce qui reste — le geste du PANNEAU (train extension, ne pas faire dans cette branche)

Pour un client Vinted à 9,99 € (pas de gate Pro), dans le panneau, page Annonces, bloc qualité (`qualiteHtml6`, à côté de
« Ne plaisent pas ») — ⚠️ la branche `claude/ext-compte-24dec` touche le panneau : se poser après elle.

1. **Fond** (`background.js`, carte du compte, bloc 5.782 vers `annonces.froides`) : `annonces.stagnantes` calculé avec la MÊME
   règle, empaquetée : ajouter `src/republier/stagnantes.js` (et ses imports `quoiRepublier`, `quiDorment`, `vendrePlus`) à
   `scripts/recopier-gardes-extension.cjs` ⇒ `GARDES_APP.annoncesStagnantes`. Entrée : les annonces `statut === 'en_vente'`
   (jamais `reserve`, `verification`, `masque`, `a_confirmer`), `depuis`, `vues`, `favoris` LUS, compte = celui de l'onglet ;
   lecture « à confirmer » ⇒ `null`. Réglage : `REGLAGE_DEFAUT` (30 j, ≤ 1 favori, ≤ 25 vues) — le réglage de l'app
   (`vrm_quoi_republier`) est par appareil, PAS synchronisé (question ouverte : le ranger dans `main` pour qu'il suive).
   Plafond : `restant = plafondRepubJour(uid) − (republiées des 24 h, max(local, base) comme gardeJourRepub)` ; N montré =
   min(n, restant) ; restant 0 ⇒ bouton éteint avec la phrase de `gardeJourRepub`.
2. **Panneau** (`vrm-badge.js`) : `<details data-q-stag="N">` « Ces N annonces stagnent » (replié, jamais une carte qui revient),
   3 rangées (vignette, N°, « 45 j · 12 vues · 0 favori »), « Pourquoi ? » ; bouton `data-q-stag-republier` « Republier ces N »
   ⇒ `republierDirect6(ids)` — l'atelier pré-rempli (espacement aléatoire, photos, options) ; rien ne part avant SON
   `data-atelier-lancer` (`atelierLancer`, `confirme: true`), donc l'ordre coffre → brouillon → suppression → mise en ligne, les
   pauses au hasard, 50 actions/h, `gardeJourRepub`, compte de l'onglet : TOUT reste dans le fond, inchangé. Aucune nouvelle
   écriture, aucune route nouvelle. Éteint (raison dite) : compte restreint (`compterestreint`), abonnement fini, « Tout en pause ».
3. Textes `TU` dans `vrm-ui.js` (5 langues) : `q_st_titre`, `q_st_btn`, `q_st_reste`, `q_st_pourquoi`, `q_st_passu`, `q_st_quota`.
4. Capacité `EXT_CAPACITES.stagpanneau` (fonction `stagnantesHtml6`) à la version qui la sert ; monter `CODE_VERSION`,
   manifeste, `EXT_ATTENDUE`, zip.
5. Audit : ajouter S7 à `audit-republier-stagnantes.cjs` — le fond rend la même liste que l'app sur un même dressing ; le
   bouton n'appelle que `republierDirect6` ; aucun `atelierLancer` sans le clic sur `data-atelier-lancer` ; N ≤ restant du jour.

Geste de Julien : aucun pour l'app.
