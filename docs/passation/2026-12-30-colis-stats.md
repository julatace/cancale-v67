# 30 déc. 2026 — Achats → Retirés → « Arrivés et retirés » (lot colisstats)

Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés aujourd'hui, et comme ça toute la semaine. Un
graphique à barres avec la répartition de la semaine, des mois, des jours. Trier par point relais, par transporteur. En fonction
des comptes Kops, de Vinted ; un compte ajouté, ça actualise ; un compte Kops ajouté prend les anciennes données. »

## Où
⚠️ 31 déc. : l'onglet « Retirés » n'existe plus (six onglets, 30 déc. au soir) — l'entrée est sous les cartes d'**À retirer**.

Achats → onglet **Retirés** → première rangée « Arrivés et retirés » (au-dessus de « Retraits par jour ») ; elle ouvre une
feuille pleine (`src/natif/ecrans/ColisStatsEntree.jsx` → `ColisStats.jsx`, chargée à la demande). Même ouverture par
l'évènement `vrm:colis-stats`. Pourquoi Achats et pas Statistiques : les colis arrivés et retirés sont des ACHATS, la feuille
suit le choix de comptes d'Achats (`compteAchatVu`), et le chiffre « retirés » est celui de « Retraits par jour » juste dessous.

## La règle (une seule : `src/colis/statsColis.js`, pur)
- Population : chaque ligne d'Achats (tous les comptes d'achat : Vinted lu par l'extension, Kops / V-Tools lus par l'outil),
  plus chaque colis d'e-mail ENTRANT (`colisEmailsStat`, Comptabilite.jsx). Annulé, livré à domicile, envoi : jamais.
- Un colis UNE fois : `grouperParIdentite` (src/retraitPreuves.js) sur n° de suivi, code de retrait, n° de transaction,
  conversation. Jamais le titre. Un e-mail sans aucune identité : pas compté, compté à part (« N e-mails sans n° ni code »).
- ARRIVÉ (date prouvée) : frise du transporteur « disponible » (`transp_*.evenements`, codes `CP_CODES`/`VG_GROUPES`, libellé
  `classeMr`) > e-mail d'arrivée sûr (`arriveeColisEmail`, une borne n'est pas une date) > étape Vinted `available_for_pickup` >
  message d'arrivée de la conversation > date « disponible » lue par l'outil (`_disponibleLe`, src/importAchatsCsv.js). Retiré ou
  au point sans arrivée lue : arrivé SANS date (« sans date lue »), jamais au jour du calcul.
- RETIRÉ : `ligne.retrait` (preuveDuRetrait + suivi Vinted daté) ; pour un e-mail, la même règle sur SES n°.
- Jour de Paris ; semaine du lundi (le lundi l'écran montre « 7 derniers jours », pour ne pas répéter le chiffre du jour) ; un
  instant futur n'entre dans aucune case. Cases : 14 jours, 8 semaines, 12 mois.
- Couverture : comptes d'achat connus (rangée Comptes d'Achats ∪ comptes des lignes) ; jamais lus ou pas relus depuis 3 jours :
  NOMMÉS. Rien lu ⇒ « — ».
- Les frises (étapes Vinted, évènements transporteur) se lisent À L'OUVERTURE de la feuille, par projection
  (`id,e:data->etapes` / `id,e:data->evenements`, `lireTout`) ; ratée ⇒ on compte sans elles.

## Forme mesurée (lecture seule, scalaires)
email_track_* 668 (260 avec arriveLe, 31 retireLe) ; transp_* 250 (evenements sur 241 ; MR sans code, classé par libellé) ;
harvest_*_suivi_* 146 (available_for_pickup 87, toutes datées) ; Kops `_achats_tiers_t3` : 1 037 achats, point 700,
transporteur 701, suivi 498, livree 336 — AUCUNE date « disponible » : l'arrivée d'un achat Kops vient de son n° (transporteur,
e-mail). Kops `livree` n'est PAS une preuve de retrait (« livré » seul ≠ « retiré ») — à trancher par Julien s'il le veut.

## Preuves
`node scripts/audit-colis-stats.cjs` (C1–C8) et `--prouve` (19 mutations, toutes rouges) ; rouge sur l'arbre d'avant.
Banc `scripts/bancs/colis-stats.cjs` (390 × 844 tactile, 1512 × 950, clair et sombre ; BANC_DIST, PHOTOS).
Leçon : dans une feuille native, un `select`/`button` SANS classe est renvoyé aux couches par src/coque-native.css
(`all: revert-layer`) — donner une classe à chaque contrôle.
