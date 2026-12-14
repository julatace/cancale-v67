# 14 déc. 2026 — Achats : remboursés, une seule place, colis Irlande, retours prouvés

Branche `claude/achats-rembourses-14dec`. Banc : `scripts/bancs/achats-rembourses.cjs` (68 verts sur le nouveau code ;
12 rouges sur le build d'avant, chaque point de Julien rouge au moins une fois).

## Ce que Julien a demandé (écran Achats, ordinateur, vue « Liste »)
1. Un achat dont le remboursement est PROUVÉ va dans « Annulés », plus dans « Argent à vérifier ».
2. « tu mets deux fois la même chose dans les achats » : un achat à UN endroit.
3. Les colis Phone Cash / Taba'Vap (« Colis international (Irlande) », CP491171105IE, CP492085147IE) : une carte comme les autres.
4. Un colis dont la date est passée et dont le retour à l'expéditeur est PROUVÉ ne montre plus son code et ne compte plus « à retirer ».

## Mesuré dans la vraie base (lecture seule)
- CP491171105IE = tx 23255068106 (PHONE CASH, 17 rue Thiers, Vannes), CP492085147IE = tx 23400414388 (TABAVAP, 29 rue Hoche) :
  `panel_colis_relais` avec `code: ''`, suivi Vinted `available_for_pickup` par « PRO-CARRIER », `transp_chronopost_*` « introuvable ».
  AUCUN code nulle part : ces colis se retirent avec le n° et une pièce d'identité. Ils tombaient dans « à vérifier · sans code »
  (règle du 14 nov.), jamais montés sur Achats.
- Remboursés réels : statut « Remboursement validé / effectué » ou « Canceled. Refund processed. », champ machine `failed`.
- Mondial Relay 46730745 et 81594409 : ligne `transp_` rangée `inconnu` avec le libellé « Colis en cours de retour vers
  l'expéditeur » ⇒ code montré, compté « à retirer ». La ligne `incident` 47525476 (« Prise en charge … RENNES ») est ambiguë : gardée.

## Ce qui a changé
- `src/argentARevenir.js` : `achatRembourse(o)` = `_rembourse` OU `achatAnnule` (la règle d'un achat annulé, `failed` compris) —
  UNE règle, lue par `suiviRetourAchat` et par « Argent à vérifier » (`Comptabilite.jsx`) qui ne garde plus les remboursés.
- `Comptabilite.jsx` : la carte « Argent à revenir » n'est plus montée sur Achats (doublon d'« Argent à vérifier ») ; son total
  reste publié pour Argent. Vitrine v3 : un retour remboursé n'est plus passé dans `txRetours` ⇒ case « Annulés ».
- `src/achats/troisEtats.js` `ligneEnRetour` : `nonRetire === 'rembourse'` ⇒ plus un retour (Annulés). Texte `av3.ar.pRetours` × 5.
- Colis S10 étranger sans code (`colisInternational` du suivi Vinted, point lu) : plus « sans code », une carte « À retirer »
  avec « Pas de code : montre le n° … et ta pièce d'identité » (`retraits.v.sansCodeNumero`, 5 langues). Identité = le n° de
  transaction (suivi Vinted de CETTE commande), jamais le titre.
- `api/_lib/transporteurs.js` : libellé Mondial Relay « Colis (en cours de) retour(né) vers/à l'expéditeur » ⇒ `retour_expediteur`
  (lecture neuve ET ligne déjà rangée `inconnu`, relue par `ligneTranspDeMeta`). Rien d'autre ne change d'état ; « pas su » reste
  « à vérifier » avec son code.
- Audits suivis : `audit-achats-trois-etats` (R9 + B7), `audit-achats-suivi-complet` (B3 : Achats ne redit plus « Argent à revenir »).

## Restes
- `scripts/bancs/colis-non-retire.cjs` N4 attend encore « Remboursé » dans « Argent à vérifier » (banc périmé, non lancé ici).
- Pas de mutation séparée (le build d'avant fait le rouge, point par point).

## Suite (même jour)
- Carte sans code (Liste) à la forme des autres : titre en 1re ligne, « Pas de code · n° … + pièce d'identité » en 2e, le n° jamais coupé.
- Julien : « laisse bien les logos… ces choses inutiles, tu les enlèves… clair, net, précis » ⇒ « Transporteur pas dit » (une boîte,
  aucune information) et le « 1 » d'un point à un seul colis ne s'écrivent plus ; logo + nom d'un transporteur CONNU gardés.
  Pas de logo inventé pour les colis Irlande (transporteur « PRO-CARRIER », réseau du point jamais lu).
- Le double « … » à 390 existait déjà avant (build d'avant regardé) : pas touché.
- Bancs suivis à la décision : `colis-non-retire` (N4 : remboursé ⇒ « Annulés », plus dans « Argent à vérifier »),
  `statut-colis` (C5 : colis irlandais sans code ⇒ « à retirer », Tabavap 4 colis, total 10).
- `retrait-tri-point` : 10 rouges (vitrine T3, tableau 390) identiques sur le build d'avant — pas introduits ici.
