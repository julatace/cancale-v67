# 14 déc. 2026 · Argent : « finalisées en décembre » = versées en décembre (lot argent-recu-encaissement)

Julien : « l'argent reçu en décembre est pas bon » — « c'est à chaque fois qu'une vente est finalisée en décembre,
pas que la vente est faite » — « au moment de l'encaissement ».

## Mesure (sa base, lecture seule, scalaires seulement, rien copié dans le dépôt)
- `vinted_urssaf_mois.recu['2026-12']` publié = **889,70 €, 18 ventes**, identique au recalcul par la règle
  (transaction 450 `status_updated_at`, sinon e-mail « Transaction finalisée »). 1 vente « à dater ». La règle REÇU
  (`ventesDeclarables`, au jour du versement) était donc juste.
- `vrm_benefice_jours.jours` (publié par Ventes, rangé au **jour de la VENTE**) : décembre = 1 seul jour, **1 vente, 40 €**
  (4 ventes faites en décembre, une seule déjà finalisée).
- ⇒ **La cause** : Argent → Décembre écrivait « Ventes finalisées en décembre : 40 € · 1 vente » (barres, héros « Bénéfice
  en décembre », Par site, Ce qui sort) à côté de « Reçu en décembre : 889,70 € » ; le libellé disait même « Ventes
  finalisées, au jour de la vente ». Le bilan du mois par e-mail (`beneficeDuMois`) et la case « Ventes finalisées » de la
  carte chiffres lisaient la même publication.
- 20 finalisations en décembre (transactions 450 + e-mails) : 2 n'ont leur vente dans aucune liste lue (une à 75,00 €,
  l'autre sans montant) ⇒ hors Reçu (une vente connue par e-mail seul n'entre pas dans le CA déclaré, décision du 6 nov.).
  Elles y entreront quand la liste des ventes du compte sera relue (Julien : repasser sur Vinted connecté).

## Ce qui change
- `src/ventesJours.js` `joursBenefice({… versement })` publie en plus `versees` (finalisées au jour de Paris du VERSEMENT :
  Vinted par LA carte `datesDeVersement` de l'app, par n° de transaction ; Leboncoin date de vente ; eBay `_versementEbay` ;
  Vestiaire `dateVersementVc`, absent ⇒ à dater), `comptesVersees`, `versesADater` (finalisées sans date : dans aucun jour).
  `jours` (au jour de la vente) reste, pour ce qui parle de ventes FAITES.
- `Comptabilite.jsx` : publication `v: 4` ; carte des versements en lecture (`undefined`) ⇒ rien publié.
- `App.jsx` `joursAuVersement(pub)` ; `beneficeDe` / `beneficeDuMoisPub` le lisent (pas de `versees` ⇒ « pas su »).
- `Compta.jsx` (Argent) : barres Mois/Année sur `pubV.jours` ; libellé « Ventes finalisées, au jour du versement » (5 langues).
- `carteChiffres.js` `finalisees` et `api/_lib/bilan-mois.js` `beneficeDuMois` : `versees`, jamais le jour de la vente.

## Avant / après (décembre, sa base)
- Avant : « Ventes finalisées en décembre » 40 € · 1 vente ; bénéfice sur cette vente ; Reçu 889,70 € · 18.
- Après : barres et bénéfice sur les 18 ventes versées en décembre (≈ 889,70 €, le même compte que Reçu) ; Reçu inchangé.
  La publication `v: 4` est refaite à la prochaine ouverture de Ventes (avant ⇒ « pas su », jamais l'ancien chiffre).

## Preuves
- `scripts/audit-argent-recu-encaissement.cjs` EXÉCUTE `joursBenefice` et `beneficeDuMois` : 14 verts ; **11 rouges sur
  origin/main** ; mutation `--mutation=jourvente` (versées rangées au jour de la vente) ⇒ 4 rouges.
- Audits suivis : argent-graphiques, argent-par-site (v:4), benefices-jours, benefice (fenêtre), bilan-mois (fixture
  `versees`), carte-chiffres, benefice-unique, vrai-benefice, litige-sans-retour — verts. `npm run build` vert.
- Bancs argent-graphiques / argent-par-site attendent `v >= 3`.

## Reste (non touché)
- Bilan de la SEMAINE par e-mail et `statsPanorama` : encore au jour de la vente.
- Ma journée « Brut » parle des ventes faites (vendus) : laissé au jour de la vente.
