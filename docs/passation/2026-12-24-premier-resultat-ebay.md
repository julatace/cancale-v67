# 24 déc. 2026 — « Ton premier résultat », aussi pour un vendeur eBay (proposition 51)

Accord de Julien du 24 déc. : le premier résultat (Bien démarrer, après les comptes, avant l'offre) ne lisait que Vinted ;
un vendeur qui n'a QUE eBay n'en avait aucun (`etatResultat` ⇒ `inutile`, l'offre restait au sommaire).

## Ce qui change

- `src/premierResultat/regle.js` (pur) :
  - `etatResultat(donnees, sites, ebay)` : sans Vinted, eBay décide (`lu` · `attend` · `passu`) ; Vinted + eBay : Vinted
    décide comme avant ; ni l'un ni l'autre : `inutile`.
  - `etatLectureEbay(comptes, lignes)` : par compte eBay actif, « lu » = sa ligne `ebay_listings{suffixe}` existe ET aucun
    import d'annonces en cours (`import_ebay_annonces{suffixe}` absente ou `fini`). Import en cours ou état illisible ⇒ on
    attend (rien n'est montré). Un compte lu sur deux ⇒ « au moins ». Le principal sous-entendu jamais rangé n'est pas attendu.
  - `resumerEbay` : en ligne (terminée ou épuisée écartée), à expédier (`colisEbay(...).aPoster`, LA règle de Colis),
    offres reçues (`offresFaites` des lectures `lu: true` d'`ebay_offres` ; aucune lecture ⇒ « — », quelques-unes ⇒ « au
    moins »), N° VRM posé (« 12 sur 20 », le N° lu par `numEbayLu`).
  - `regrouperArticles` : Vinted + eBay réunis par IDENTITÉ seulement (N° de la fiche Vinted ↔ N° lu de l'annonce eBay,
    lien posé `vrm_ebay_liens[id].pairId`), jamais par titre ; une annonce sans identité ⇒ « au moins ».
  - `actionsEbay` : à expédier ⇒ Colis ; sans N° ⇒ « VRM peut lui en donner un » (sans Vinted) ou « t'aide à la relier »
    (avec Vinted, jamais un 2ᵉ N°) ; offres ⇒ seuil d'acceptation natif d'eBay (§3, sur son clic).
- `src/App.jsx` `lirePremierResultatEbay()` : les lignes déjà importées de chaque compte (projections partagées
  `SEL_EBAY_ANNONCES` / `SEL_EBAY_COMMANDES`, `items:data->items`, `fini:data->>fini`), aucun appel à eBay. Le N° de la
  fiche (`_num`) est posé sur les annonces Vinted de `lirePremierResultat`.
- `src/ecrans/Feuilles.jsx` : la lecture eBay relue avec la page (5 s) ; passée à la règle avec SES sites.
- `src/parcoursNouveau/Demarrage.jsx` : `TuilesChiffres` (le même composant pour Vinted et eBay, titrés par site quand il
  y a les deux), « Un article, deux sites », l'attente parle d'eBay ; « Voir mon premier résultat » aussi pour eBay.
- Textes `pres.*` (fr, en, es, it, de) ; « Quoi de neuf » : `premier-resultat-ebay`.

## Preuves

- `node scripts/audit-premier-resultat.cjs` : partie E sur la vraie forme (`extraireItem` : qty / vendus en texte, SKU
  `VRM-{n°}` ; commandes Fulfillment ; lectures `lectureRegleDe`) ; `--prouve` : les mutations eBay rougissent.
- `scripts/bancs/premier-resultat.cjs` `PARTIES=E` : eBay seul (import en cours ⇒ rien ; fini ⇒ la page s'ouvre seule,
  chiffres calculés par le banc), Vinted + eBay (les deux, regroupés), 390 et 1512, clair et sombre.
