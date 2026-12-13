# 11 décembre 2026 — Litige sans retour : l'argent versé fait la vente (branche `claude/litige-sans-retour-11dec`)

## La demande de Julien
Un acheteur ouvre un litige et doit renvoyer le colis, mais ne le renvoie jamais. Au bout du délai, Vinted lui verse
l'argent. La vente doit redevenir une vente finalisée : dans le Vendu, dans le Reçu (à la date du versement), dans le
bénéfice ; ni « retour », ni « annulée » ; l'article ne revient pas en stock.

## Ce que la base montre (lecture seule, comptes et formes seulement, 11 déc.)
Projections scalaires (`meta->>`, éléments de `my_orders` agrégés côté base), aucune valeur personnelle recopiée.

- Détails de transaction (`harvest_*_txn_*`) : 524 × 450 finalisée, 55 × 230 payée, 6 × 440 « Retour initié »,
  3 × 430 suspendue, 121 annulées (500/510/520), 2 × 220, 821 conversations (statut 1). Ces lignes sont des
  INSTANTANÉS : jamais relues après la lecture.
- Listes des ventes (`orders_sold`, 17 lignes, une relue aujourd'hui, d'autres figées entre le 11 et le 23 nov.) :
  1 vente « Retour initié » (`waiting`) dont l'e-mail « La transaction est finalisée » (portant SON n° de transaction)
  est arrivé 3 jours APRÈS la dernière lecture de la liste ; son détail de transaction est un 230 lu avant le litige.
  C'est exactement le cas de Julien : litige, pas de retour, argent versé.
- Le même défaut, plus fréquent : **28 ventes** que la liste (figée) dit encore « Commande livrée ! », « expédiée »,
  « déposée » ou « payée », alors que leur versement est PROUVÉ (e-mail de finalisation, transaction 450 ou
  conversation, par n° de transaction).
- Aucune vente remboursée / annulée / `failed` n'a de preuve de versement en face (0 contradiction).
- 1 vente suspendue (430) sans versement : litige encore ouvert, laissée telle quelle.

## Ce que VRM en faisait
- `ventesFaites` (VENDU) : « Retour initié » ⇒ `classifyOrderStatus` = `cancelled` ⇒ hors du Vendu.
- `ventesDeclarables` (REÇU, URSSAF, CA déclaré) : exige `venteFinalisee(o)` sur le texte de la LISTE ⇒ la vente versée
  n'entrait dans aucun mois ; les 28 « livrées » versées non plus (vendues, jamais reçues). La date de versement, elle,
  était bien connue (`datesDeVersement`, source e-mail) mais jamais utilisée pour elles.
- Bénéfice (`releveVentes`, `estFinalisee` = texte de la liste) : idem.
- Retours → stock (`etapeRetourVinted`) : « Retour initié » ⇒ suivie comme retour en cours (la paire « revient »).
- Ventes en quatre cases : rangée dans « Retours et litiges ».
- Litiges : déjà juste depuis le 1er déc. (`commandeClose` lit `versee(tx)`), mais seul.

## La cause
Une seule notion lue à deux endroits sans arbitrage : l'état de la vente vient du texte de la LISTE, et la liste est un
instantané (non relue sur un compte figé). Le versement prouvé — plus frais par nature — n'était utilisé que pour DATER
une vente déjà dite finalisée, jamais pour dire qu'elle l'est.

## La correction (une règle, un propriétaire)
`src/App.jsx` `<finalisee-versement-regle>` : `finaliseeAuVersement(o, date)` et `ventesAuVersement(ventes, versements)`.
- Un VERSEMENT prouvé par SON n° de transaction (LA carte de `datesDeVersement` : transaction 450, relevé vérifié,
  conversation, e-mail « Transaction finalisée ») est la fin du cycle : Vinted ne verse qu'une commande finalisée. Tout
  état de litige / suspension / « en cours » lu sur la liste est donc plus ancien, quel que soit l'ordre des lectures ⇒ la
  vente devient « Commande finalisée - argent versé » (`completed`), datée au versement pour le CA déclaré. La ligne garde
  `_statutListe`, `_tusListe`, `_finaliseeAuVersement`.
- Jamais deviné : sans versement (litige ouvert), rien ne change. Une vente vue par e-mail seulement (`_venteEmail`) n'est jamais touchée : elle reste hors du CA déclaré (décision du 6 nov.). Un état DÉFINITIF (remboursée, annulée, paiement
  échoué, non réclamée, `failed`) n'est jamais levé : retour constaté.
- Branchée : dans `ventesDeclarables` et `ventesFaites` (nouvel argument facultatif `versements`), donc aussi côté serveur
  (`api/_lib/ventes-regle.js` refabriqué par `audit-bilan-semaine.cjs --recopie`, NOMS complétés ; le bilan de la
  semaine passe ses versements au Vendu) ; dans `Comptabilite` les ventes LUES passent une fois par la règle
  (`sales` = `ventesAuVersement(salesBrut.items, versements)`), donc Ventes, Colis, Argent, bénéfice, retours → stock,
  quatre cases, frise lisent la même vente ; coque (Ma journée, widget) et Argent passent leurs versements au Vendu.
- `PAS_UNE_VENTE` et `classifyOrderStatus` ne changent pas (audit A12) ; l'extension ne change pas (elle ne calcule ni
  Vendu ni Reçu) : aucune nouvelle version.

## Preuves
- `scripts/audit-litige-sans-retour.cjs` : 46 contrôles (L1 litige puis versement ⇒ vendue, reçue au jour et au mois du
  versement, pas de retour en stock ; L2 retour constaté jamais levé ; L3 litige ouvert inchangé ; L4 finalisation qui
  reste malgré un 440 ou une liste « Retour initié » relus en retard ; L5 « livrée » figée versée ⇒ reçue ; L6 identité
  par n° seulement ; L7 branchements). Sur `origin/main` (git archive) : **17 rouges**. `--prouve` : 9/9 mutations
  attrapées.
- Audits mis à la règle (décision de Julien, aucun contrôle retiré) : `audit-retours-litiges` C2, `audit-retours-vente` §5 et
  `audit-ventes-annulees` §5 donnaient une date de versement à une vente « Retour initié » et exigeaient qu'elle reste hors du
  CA — c'est le cas même que Julien veut changer. Le retour EN COURS n'y a plus de versement (il reste dehors) ; C2 vérifie en plus
  que, versée, elle compte au mois du versement. 16 audits qui extraient les règles d'App.jsx ont reçu les 4 noms nouveaux.
- Voisins : voir la PR (bilan-semaine, identite, urssaf, coherence, flux-divers, colis-trois, fiabilite-1dec, litiges,
  preuve-vente, ventes-quatre-cases, statuts) ; `npm run build`.

## Pas vérifié
- Aucun écran n'a changé de dessin (seules des ventes changent de case) : pas de capture faite.
- Le relevé du porte-monnaie comme seule preuve n'a pas été croisé ici (même carte, déjà vérifiée par compte).
- L'extension garde son anti double vente sur l'état de la liste : une vente versée lue « Retour initié » y « revient »
  jusqu'à la relecture de la liste ou du détail (450, terminal). Sans effet sur les totaux.
- eBay, Leboncoin, Vestiaire : aucun litige de ce type observé en base ; leurs règles ne changent pas.
