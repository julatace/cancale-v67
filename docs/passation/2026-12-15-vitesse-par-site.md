# 15 déc. 2026 — Délai de vente par site (lot vitesse-par-site)

Branche `claude/import-vitesse-15dec`. Le second chantier prévu (import « Je viens de… ») a été **abandonné par Julien**
(« l'extension lit déjà tout, ça sert à rien ») : rien n'en a été écrit.

## Ce que Julien voit
- **Fiche d'un article pas vendu** (avec ses infos, sous « Où vendre ? » : à l'ordinateur « Tout voir », au téléphone
  « + » → « Historique » → « Tout voir », exactement là où « Où vendre ? » est déjà) et **« Publier ailleurs »** : un bloc
  « Délai de vente de ce modèle · sur 14 ventes », une case par site : `6 j · sur 5`, `12 j · sur 3`,
  `— · 2 ventes datées` (sous le seuil), `— · pas lu` (lecture ratée). Rien quand il n'a vendu aucun article de ce modèle.
- **Argent → Statistiques** : la carte « Délai de vente par site » — les modèles les plus vendus (8 au plus, ceux qui
  ont au moins un site au-dessus du seuil), une colonne par site lu, le même chiffre que la fiche.
- Le détail (médiane, seuil, regroupement par modèle = une statistique, pas une identité, sites pas lus, « aucun prix
  n'est conseillé ») sous « Pourquoi ? ». Aucune couleur : un délai n'est ni bon ni mauvais.

## La règle (une seule, `src/vitesseSites.js`, pure)
- Une ligne = une vente de SES ventes : le relevé de Ventes (`vrm_stats_ventes`, Vinted/Leboncoin/Vestiaire, via
  `lignesDuReleve`) + les commandes eBay (`lignesEbayVendues`, date de mise en ligne = `debutsEbay` de SES annonces) ;
  les lignes eBay du relevé sont **retirées** (jamais comptées deux fois).
- La date de mise en ligne est reliée **par identité** (transaction → annonce Vinted ; `itemId` Leboncoin ;
  `productId` Vestiaire, `misEnLigne` exacte seulement ; n° d'annonce eBay) — les règles existantes, inchangées.
- Le **modèle** = `clesVenteStats(titre).modele` (`extractModel`) : un regroupement statistique, jamais un lien entre
  deux articles (§5) ; il ne relie rien, n'écrit rien (audit I1–I3 : 50 articles identiques).
- Par site : `n` ventes, `nDelai` datées, médiane (`delaisPar` de `src/statsVentes.js`) **seulement si nDelai ≥ 3**
  (`SEUIL_VITESSE`), sinon `null` ⇒ « — ». Site pas lu ⇒ `su: false`, `n`/`nDelai` `null` ⇒ « pas lu », jamais 0.
- Aucun prix produit (refusé par Julien : prix conseillé).

## Les lectures (`src/VitesseSites.jsx`)
Une lecture partagée pour tout l'écran (5 min, par vendeur, oubliée quand Ventes republie son relevé — `vrm:save`) :
relevé local, `lireExtrasRepartition` (projetée), `lireAutresSitesStats` (déplacée **telle quelle** de
`src/ecrans/Stats.jsx` vers `src/lectureAutresSites.js` pour être partagée ; `audit-parite-app` S14 suit), commandes et
annonces eBay (`lireEbayTous`, projections existantes). Aucune écriture, aucun `select=data`, aucune fonction `api/`.

## Preuves
- `node scripts/audit-vitesse-sites.cjs` : 34 verts (règle V1–V21, identité I1–I3, écrans/traductions E1–E10) ;
  `--prouve` : 12/12 mutations rouges (seuil 1, médiane sous le seuil, moyenne, relevé pas lu = vide, pas su = 0,
  eBay deux fois, dates Leboncoin ignorées, tous les modèles mêlés, carte sous le seuil, fiche/Publier/Argent retirés) ;
  sur `origin/main` (git archive) : rouge (le module n'existe pas).
- Banc `scripts/bancs/vitesse-sites.cjs` (vrai `dist/`, mini PostgREST, ventes inventées, médianes calculées à la main) :
  A fiche N°7, B Publier ailleurs, C Argent, D Leboncoin illisible ⇒ « pas lu » ; aucun prix, aucun texte coupé, rien qui
  déborde, « Pourquoi ? » ≥ 44 px, aucune écriture ; 390 tactile et 1512, clair et sombre : tout vert. Le contrôle
  « aucun texte coupé » a rougi sur la première mise en page du téléphone (« Lebon… », « sur 5 ve… ») avant la correction
  (deux cases par rangée). ⚠️ Machine partagée : le noyau tue des processus chrome quand la mémoire manque
  (« Memory cgroup out of memory », mesuré) ⇒ une partie plantée est rejouée (5 fois au plus), ses verdicts annulés ;
  `BANC_SANS_GPU=1` aide.
- Au téléphone, le tableau d'Argent montre les sites à leur logo (le nom reste lu par le lecteur d'écran) pour garder
  « sur 14 ventes » en entier.
- Audits : traduction, quoi-de-neuf, identite, style-vintex, article-pas-paire, parite-app, coherence verts.
- Banc `textes-visibles` (ECRANS=dashboard) : aucun texte long ne vient de la carte.
- Le banc sort par `process.exit` : sans ça, un navigateur relancé le tenait vivant après son verdict (mesuré : coupé à
  28 min après « 33 verts »).

## Limites connues (dites, pas cachées)
- Au tout premier lancement, tant que Ventes n'a pas publié son relevé sur CET appareil, Vinted/Leboncoin/Vestiaire
  disent « pas lu » (vrai : rien n'est lu) ; la carte se relit d'elle-même à la publication.
- Le modèle n'est reconnu que pour les modèles connus d'`extractModel` (« dunk », « samba »…) ; un titre sans modèle
  connu ⇒ aucun bloc (mieux vaut rien qu'un faux regroupement).
- La carte d'Argent porte sur toutes ses ventes lues (pas sur la période choisie) : un délai a besoin d'échantillon.

Geste de Julien : aucun.
