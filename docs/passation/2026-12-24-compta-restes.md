# 24 déc. 2026 · Compta restes — les restes de compta-juste, compta-juste-2 et constats-decisions

Branche `claude/compta-restes-24dec`, partie de `origin/claude/compta-juste-2-24dec` après deux vrais merges
(`origin/claude/constats-decisions-24dec`, `origin/claude/tresorerie-cas-24dec` ; conflits seulement dans « Quoi de neuf »,
les deux côtés gardés). Audit : `node scripts/audit-compta-restes.cjs --prouve` — 60 contrôles EXÉCUTÉS, 14/14 mutations
rouges, 31 rouges sur l'arbre d'avant (a0b081041, `CR_RACINE=<arbre>`). Banc : `scripts/bancs/compta-restes.cjs`.

## Fait
- **151 · livre de police, destination** (`destinationDe`, src/livrePolice.js) : colonne « Destination (sortie sans vente) »
  dans le livre, le tableur et le PDF : « Sorti sans vente · Perdu le 01/12/2026 », par le N° de la ligne (`cleNum`,
  « 007 » = « 7 »), « N° B9 : … » pour un achat à plusieurs N°. Carte des sorties pas lue ⇒ vide et « Pas lu : sorties sans
  vente » en tête. Une ligne VENDUE n'a pas de destination écrite (rien n'est déduit ici).
- **151 · pertes de l'année dans Argent** (`PertesSortiesCarte`, src/comptaJuste/ComptaJuste.jsx) : Argent → Déclarer →
  « Pour ton comptable », au-dessus du livre de police : « Sorties sans vente en 2026 », nombre, montant au prix d'achat SAISI
  (`achatDuNumeroLu`), « au moins » + « N sans prix d'achat », une rangée par motif. Aucune sortie ⇒ rien ; carte pas lue ⇒ « pas lu ».
- **154 · export comptable aux tarifs datés** (src/exportComptable.js) : chaque échéance d'abonnement de la période devient une
  ligne (« abonnement », mensuel/annuel) au tarif de SON mois (`montantDuMois`) ; les échéances sont les MÊMES que Comptabilité
  (`echeancesDe`, déplacée telle quelle d'App.jsx dans src/tarifsAbonnements.js, `echeancesAbonnement` l'appelle). Un
  abonnement sans « Nouveau prix » est compté à son seul tarif connu, marqué « (tarif actuel) » et dit en couverture
  (« 1 abonnement au tarif actuel : aucun nouveau prix noté »). Restent « pas détaillés » : les coûts fixes sans date (et un
  abonnement sans début). ⚠️ Le total « Dépenses notées et abonnements » de l'export inclut maintenant les abonnements
  (audit-export-depenses mis à jour : D1 34,49 €, D3, D4, C2, C4).
- **165 · affaire personnelle eBay et Leboncoin** : la fiche d'une vente eBay ou Leboncoin de Ventes (`VentesToutes`, feuille
  « vente d'un autre site ») porte « Affaire personnelle », par l'identité que compte le CA déclaré : `ebay:{orderId}`,
  `lbc:{txId}` (jamais l'annonce ni le titre ; une vente Leboncoin sans `txId` n'a pas le bouton). Vestiaire : pas fait (la clé
  de la feuille et celle du CA ne sont pas prouvées identiques).
- **182 · l'argent qui attend d'être en vente** (constats) : carte « Combien d'argent attend d'être en vente ? ». Source : LA
  règle prouvée « Achetés, pas en ligne » (src/pasEnLigne.js, celle de Ma journée et d'Achats), publiée par Achats/Ma journée
  dans `vrm_attente_vente` (CET appareil) quand elle a jugé (`publierAttente`), lue par `attenteVente` : plus de 24 h ⇒ « — »
  (« Ouvre Achats pour le lire ») ; un doute (lecture ratée, à confirmer, peut-être vendus) ⇒ « au moins » ; rien de prouvé avec
  un doute ⇒ « — » ; prix manquant ⇒ « au moins » + « prix connu : k ». ⚠️ L'ancienne case « reçus, pas en ligne » du temps
  mort lisait `stockPub.attente`, que personne ne publiait (l'audit testait une fiction) : retirée. Limite : sans aucun
  candidat (aucun achat à juger), rien n'est publié (« — »).
- **183 · mis de côté hors du plan « qui dorment »** : `articlesQuiDorment` écarte `deCote` (compté à part) ; Annonces le passe
  à la vue « Qui dorment », au bilan publié (`vrm_paires_dorment`), à « À relancer » et à « Quelles annonces republier ? ». La
  déclaration des mis de côté est remontée avant le premier `useMemo` qui la lit (piège TDZ).
- **178 · offres refusées puis vendu moins cher : FAIT** (les données le permettent par identité). Mesuré le 24 déc. en lecture
  seule : 584 conversations portent une offre refusée (statut 30), 672 offres sur 188 annonces, toutes avec `transaction.item_id` ;
  176 annonces ont une transaction lue. Règle (`offresRefuseesDe` + `offresRefuseesPuisMoins`) : offre de L'ACHETEUR
  (`user_id` = `opposite_user.id`), refusée (`etatOffreVinted`), datée, en euros, conversation côté vendeur ; puis la vente
  VINTED de la MÊME annonce (`item` du relevé, par SA transaction), pas en lot, faite après l'offre, plus bas que la meilleure
  offre refusée d'avant. Chiffre : « au moins X € » (seules les conversations captées par l'extension comptent), base dite.
  Lecture : conversations côté vendeur à offre refusée (filtre `cs.` + `current_user_side=eq.seller`), ~820 Ko de messages la
  1re fois, puis gardées sur l'appareil (`lireFamilleCopiee('offresrefus')`). Les articles de lot sont marqués (`lot`) dans
  `lignesDuReleve`/`articleVendu`.
- **Lignes de couverture ≤ 8 mots** (5 langues) : coh.ligne, mstock.rangee, pm.ligne, cede.ligne, dc.fichePied, lents.q,
  premier.q, baisses.ligne (en). `argcd.dehors.pourquoi` ne dit plus « versement » (audit-argent-recu).
- **ACRE dans Déclarer** (Julien : « mets-le bien si la personne est là ») : `ligneAcre` (src/acre.js) — seulement si IL l'a
  dite : « Taux réduit jusqu'au 31 décembre 2026 », « Finie le … · taux plein », ou « Tu en bénéficies · date de début à dire ».
  Téléphone (v4, rangée sous « Plafond micro », aussi quand rien n'est calculé) et ordinateur (sous les cotisations, et dans la
  carte compacte d'une période en cours). Avant : la ligne n'existait que dans le profil URSSAF (« Le détail »). Les libellés du
  choix ACRE (« Non », « Avant juil. 2026 », « Depuis juil. 2026 ») passent par `tr()`.

## Vérifications
- Audits verts : audit-compta-restes (--prouve 14/14), audit-constats-decisions (762), audit-compta-juste-2 (95),
  audit-compta-juste (68), audit-bilan-semaine (62), audit-livre-police, audit-qui-dorment, audit-quoi-republier,
  audit-export-depenses (--prouve 7/7), audit-achats-export, audit-registres, audit-export-zip, audit-inventaire-annuel,
  audit-pas-su, audit-vrai-benefice, audit-traduction, audit-traduction-appels, audit-textes-courts, audit-article-pas-paire,
  audit-quoi-de-neuf, audit-coherence, audit-fonctions-api, audit-icones, audit-urssaf.
- ⚠️ Rouges HÉRITÉS de `claude/tresorerie-cas-24dec` (pas de ce lot, non corrigés) : audit-argent-recu T1 (textes `treso.*`
  qui disent « versement » / payout / Auszahlung / versamento) et audit-dates-paris (`toISOString().slice` dans
  src/TresorerieCas.jsx).
- `npm run build` vert (sous le verrou ; un premier essai tué par la mémoire de la machine partagée, relancé).
- Banc `compta-restes` (base démo v4 inventée, vrai `dist/`, 390 tactile et 1512, clair et sombre) : **30 verts, 0 rouge** ;
  sur le build de l'arbre d'avant (a0b081041) : 7 rouges (R1 argent qui attend, R2 offres refusées, R3 ACRE, R4 pertes).
  Captures regardées : cartes « argent qui attend » (« au moins 120,00 € · Prix d'achat connu : 2 sur 3 »), « offres
  refusées » (0,00 € · 0 article vendu moins cher), Déclarer téléphone (rangée ACRE « Taux réduit jusqu'au 31 décembre 2026 »),
  Déclarer ordinateur (rangée ACRE sous les cotisations, « Sorties sans vente en 2026 · au moins 45,00 € · Perdu 45,00 € · Donné — »).
- Bancs d'Argent demandés : `argent-analyses` 0/5 et `achats-fiche` 6 rouges (attente de 10 s dépassée) — IDENTIQUES sur le
  build d'avant : ces bancs ne montent plus leur écran sur cette machine (Argent reste sur « Porte-monnaie en cours de lecture »
  avec leur base minimale), pas une régression de ce lot. `argent-ecrans` : 6 rouges ici (C1 ×2 « Choisis ton statut… » au lieu
  de « Ouvre Ventes une fois », T1 « Récap comptable mensuel » compté comme un 2e titre « comptable », DAC7 / F1 / D2 à 1512) ;
  sur le build d'avant, 12–14 rouges (la Déclaration ne s'ouvre même pas à 390) : DAC7 / F1 / D2 à 1512 rouges aussi ; C1 et T1
  pas mesurables avant. Aucun ne lit un élément de ce lot (la carte des pertes ne porte pas « comptable » dans son titre).
- Base : lectures seules (mesure des conversations à offre refusée). Aucune écriture.
