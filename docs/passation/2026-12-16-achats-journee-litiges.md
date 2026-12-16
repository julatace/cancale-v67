# 16 déc. 2026 — Achats dans Ma journée (+ camembert par marque) · l'indemnisation d'un litige baisse le coût d'achat

Branche `claude/achats-stats-litiges`. Aucune extension touchée, aucune écriture en base, aucune donnée réelle.

## Ce que Julien a demandé
- « Je ne veux pas les statistiques d'achat dans ma journée [comme ça]… achat de la journée, de la semaine, du mois, avec l'évolution,
  le panier moyen des achats, pour pouvoir comparer avec les ventes. » Puis « pareil camembert pour les marques ».
- « Quand on fait un litige et qu'on a une indemnisation, tu l'impactes sur le prix d'achat : j'ai acheté 20 €, j'ai eu 5 €
  d'indemnité » — règle confirmée : coût = prix − indemnisation (20 − 5 = 15 €), prouvée par identité, jamais un prix tapé écrasé.

## A. Les achats dans Ma journée (`src/natif/ecrans/AchatsJournee.jsx`)
- La forme des indicateurs des VENTES juste au-dessus : mêmes cases, mêmes bâtons, MÊME période (le sélecteur du haut au téléphone,
  les trois côte à côte quand les ventes le sont). Aucun sélecteur de période à elle (`audit-achats-journee` A5).
- Cases : Dépensé (grand ; « au moins · N sans prix › » ouvre Achats) · Panier moyen · Achats ; comparaison : Part du CA, Écart de panier.
- Bâtons : 7 jours / 8 semaines / 6 mois, deux par colonne (ventes = la série du haut, jamais recalculée ; achats).
- **Par marque** (camembert, `src/natif/Donut.jsx`, partagé) : `partsMarques` (src/achats/statsAchats.js) sur LA règle de Dépensé ;
  la marque = le CHAMP marque de l'achat (`marqueLue`, [7] = 1), jamais le titre ⇒ sinon « Marque non renseignée », une part à elle ;
  au plus 5 parts + « Autres », triées par taille, midi, 2 px entre deux parts, total au centre, légende nom · valeur · % (somme 100) ;
  Nombre · Montant (un achat sans prix est dit, hors montant) ; toucher une part la met en avant. Couleurs : marches de l'ardoise.
- **Ventes par marque** (« fais pour achat et vente le camembert ») : un rail Achats · Ventes au-dessus de Nombre · Montant.
  Revue du 16 déc. : l'anneau des ventes et le tableau dessous se contredisaient (deux sources : `ventesFaites` d'un côté, le relevé
  de l'autre). **Une seule source désormais** : les lignes de Statistiques (`lignesReleve` sur `vrm_stats_ventes` — ventes
  FINALISÉES, lots éclatés, marque LUE de l'annonce reliée par SA transaction, jamais le titre), la même fenêtre, la même clé de
  marque (`cleMarqueStats`, src/achats/statsAchats.js) : `partsMarquesReleve` pour l'anneau, `detailMarques` pour le tableau.
  Pour chaque marque, le nombre de l'anneau = « vendues » du tableau, un prix pas lu compris (audit A7 exécuté + mutations ; banc
  J7 `accord`). La publication `vrm_ventes_marques` et `src/ventes/marquesVentes.js` sont retirées. Un seul nom : « Marque non
  renseignée ». Leboncoin, eBay, Vestiaire : aucun champ marque lu ⇒ « non renseignée ».
- **Détail par marque** (« fais plus qualitatif », `src/achats/detailMarques.js`, PUR) sous l'anneau : un tableau aligné — marque
  (vendues · achetées), achat moyen, vente moyenne, marge brute par paire et coefficient (×), délai moyen. Source : les lignes de
  Statistiques (`lignesReleve` sur `vrm_stats_ventes` : marque LUE de l'annonce reliée par SA transaction, prix d'achat RELIÉ par
  identité, date de mise en ligne lue) groupées par `margesPar` / `delaisPar` (les règles de Statistiques). Marge et achat moyen sur
  les ventes reliées seulement (« N sur M reliées à leur achat »), « — » sinon, jamais 0 ; la vente moyenne sur les prix LUS
  (`margesPar` prend un prix absent pour 0 € : filtré ici) ; colonnes « Achat moyen » / « Vente moyenne » ; « achetées » = le nombre
  d'achats au CHAMP marque. Une phrase (« Nike : ta meilleure marge, ×2,2 ») seulement si deux marques ont chacune 3 ventes reliées ;
  sinon la plus rapide (3 ventes datées) ; sinon rien. Relevé jamais publié sur l'appareil ⇒ « ouvre Ventes une fois ».
- Visuel (skills vrm-design + impeccable) : anneau plus fin (8/100), centre en police système 600, légende en colonnes à chiffres
  tabulaires, « non renseignée » et « Autres » en gris secondaire (≥ 4,5:1), rails teintés pour se voir sur la carte, grille 4/8,
  cibles 44 px ; fondu de 220 ms au changement Achats · Ventes / Nombre · Montant, aucun sous « mouvement réduit ».
- Règle : `indicateursAchats`, `fenetresAchats`, `achatsFenetre`, `partsMarques`. `lignesVentesMarques`, `detailMarques`. Audit `audit-achats-journee`
  (A7, A8 ; `--prouve` 17/17), banc `scripts/bancs/achats-journee.cjs` (J1–J8 ; rouge sur main).

## B. Litige ⇒ coût d'achat (`src/coutAchatNet.js` `rembFiche`, `entreeAchatNet` ; `src/natif/RembAchat.jsx`)
- Le remboursement est PROUVÉ par SON n° de transaction : la ligne `email_rembachat_{tx}` (e-mail « remboursée » de Vinted, montant lu
  par `api/_lib/retour-email.js`). Aucun montant lu ⇒ rien n'est proposé (jamais deviné).
- Prix posé depuis le reçu : retiré seul (« 30 € − 10 € remboursés = 20 € », rien à toucher). Prix TAPÉ : jamais changé ; la carte
  propose « Retirer du coût » (SON toucher : la vente porte 15,00 € et la trace `buyPriceRemb` « tx:500:2000 ») ; « Remettre le prix
  d'avant » défait. La trace ne vaut que si le prix écrit est toujours avant − remboursé (sinon il l'a retapé : rien).
- Un même coût partout : la ligne de la vente (`achatNatifDe` : prix et marge nets), le tableau (colonne Achat), le détail du bénéfice
  de la fiche (`NET_VENTES.detail` et le récap dans `src/ecrans/Comptabilite.jsx`, `src/fichePaire.js`), le bénéfice publié (`coutFicheNet`, déjà depuis le 21 nov.).
  Un remboursement TOTAL reste compté une fois (l'achat compte 0, jamais négatif).
- Où Julien le voit : la fiche d'une vente (Ventes → Terminées → la vente), le détail d'une vente en cours.
- La case « Achat » de la fiche dit le même prix que la carte (20,00 € ; appliqué : 15,00 € avec « 20,00 € − 5,00 € »).
- Banc `scripts/bancs/litiges-cout.cjs` (46 verts ; rouge sur main).
- Vu à la revue : la boîte imbriquée sous « Ses gestes dans Ventes · Vinted » existe déjà sur `main` (`.n-v4f .n-herite[data-fiche-actions]`,
  src/natif/v4-annonces.css) : pas causée par ce lot, pas touchée.
- **Pas mesuré sur la vraie base** (aucun accès en lecture depuis cette session) : la passation du 21 nov. (`2026-11-21-relier-retires.md`)
  avait mesuré 4 e-mails de remboursement, tous totaux. Un remboursement PARTIEL dont l'e-mail ne donne pas le montant ne se propose pas.

## Captures
390 et 1512, clair et sombre : `SHOTS=<dossier> node scripts/bancs/achats-journee.cjs` et `… litiges-cout.cjs`.
