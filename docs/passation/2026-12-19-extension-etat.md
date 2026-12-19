# 19 déc. 2026 — L'état de l'extension se voit, les notifications se taisent quand elles redisent

Branche `claude/extension-etat-visible-19dec`. Aucune modification de l'extension (5.706.0 servie reste valable) :
tout est côté app et serveur.

## Ce que Julien a demandé
« On ne voit pas quand l'extension est connectée, ce n'est pas visuel, on ne sait pas les actions qu'on peut faire » ;
« je reçois des notifications push comme quoi l'extension n'est pas allumée… plutôt mettre le temps » ;
« si l'extension est allumée, ça sert à rien d'envoyer le mail en double » ;
« si je lance une republication, je veux savoir quand mon article a été republié ; les messages aux favoris, quand tout est fini ».

## 1. Le voyant (app)
- `src/etatExtension/regle.js` (pur) : `etatVoyant(F, {comptes, captures, maintenant})` — 4 niveaux (connecté · à mettre à
  jour · éteinte · pas su), par compte : ouvert maintenant, dernière lecture (`capturedAt`, jamais `updated_at`), agir ou
  lecture seule. Chaque tuile (Republier, Favoris, Prix, Offres, Bordereaux, Lire) = **`peutAgir`** du geste, et sa raison
  (≤ 8 mots) + LE geste qui débloque (`gesteDeblocage` : mettre à jour, ouvrir le site du compte, relier).
- `src/etatExtension/captures.js` : UNE lecture projetée (`REQUETE_CAPTURES_VOYANT`, scalaires seulement), partagée.
- `src/etatExtension/VoyantExtension.jsx` : `BoutonVoyant` (au téléphone un rond de la tête d'Annonces + UNE diode, et une rangée en tête du Menu depuis chaque onglet — la tête a 3 ronds au plus, banc onglets-v3 ; pied de la colonne à l'ordinateur),
  la feuille (« Maintenant » du robot + une carte par compte), `LigneRelusComptes` (Annonces : « Relu il y a 2 min », 24 px, texte seul,
  dans la ligne du tri au téléphone, en haut du tableau à l'ordinateur).
- Diodes : vert = peut agir, ardoise = ouvert en lecture / à mettre à jour, gris = fermé ou pas su. Ni rouge ni orange.
- CSS `src/etatExtension/voyant.css` : les surcharges de taille vivent dans `@layer vrm-v3` (le premier calque déclaré :
  ses `!important` passent avant tous les autres — un `!important` hors calque PERD contre eux).
- Garde : `scripts/audit-voyant-extension.cjs` (600 tirages : une tuile allumée ⇔ `peutAgir` oui ; `--mutation` 3/3 rouges) ;
  banc `scripts/bancs/voyant-extension.cjs` (390 sombre/clair, 1512 sombre ; V1 voyant, V2 feuille, V3 ligne calme,
  N1 notification → conversation, gestes allumés pour le compte ouvert, éteints + raison pour l'autre).

## 2. « Compte déconnecté » (serveur)
Mesuré (prod, lecture seule, anonymisé, 14–18 déc.) : le même compte reçoit « Compte Vinted déconnecté » à chaque nouvelle
coupure (3 fois en 3 jours, une à 02:19 la nuit) ; « N comptes Vinted pas relus » tous les jours à 05:07 chez 5 vendeurs.
Nouvelle règle (`api/_lib/deco-notif.js`, `decisionDeco`) :
- **une fois par coupure et par compte** (mémo `vrm_deco_dit`, comparer-et-échanger ; une capture plus récente que le mémo
  = nouvelle coupure) ; mémo illisible ⇒ rien (jamais un doublon) ;
- **sonne seulement si quelque chose attend** (commande `cmd_dist_*` en attente pour ce compte) et pas la nuit (22 h–8 h,
  heure de Paris lue par `formatToParts`) ; sinon rangée dans la cloche, silencieuse ;
- texte concret : « boutique_a : pas relu depuis 26 h, 2 actions en attente, reconnecte-toi sur vinted.fr. » (`dureeLangue`, 5 langues) ;
- interrupteur par compte : Réglages → Notifications → « Compte déconnecté » (`push_prefs.decoComptes`).
- « N comptes pas relus » (ship-reminders) : ne repart pas si l'ensemble des comptes est le même que la dernière fois.

## 3. E-mail en double
Mesuré : 27 ventes (0 doublon, clé partagée `sale-tx`), 22 offres toutes venues de l'e-mail, 0 offre captée, 0 message :
**0 doublon extension + e-mail mesuré** sur la période. La règle protège la suite (`api/_lib/extension-allumee.js`,
`decisionPushEmail`), dans l'ordre :
1. identité : l'extension a déjà sonné CETTE offre / CETTE conversation (`push_serveur_vu`, `capteOffreAt`/`capteMsgAt`
   < 45 min) ⇒ l'e-mail ne resonne pas ;
2. présence du compte pas sûre (pas su, éteinte, > 4 min) ⇒ **l'e-mail sonne** ;
3. préférences illisibles ou capte éteint ⇒ l'e-mail sonne ;
4. sinon (extension allumée sur CE compte, qui sonne elle-même) ⇒ l'e-mail se tait.
L'e-mail est TOUJOURS rangé (§5 Emails) : seule la notification est sautée. Garde :
`scripts/audit-notifs-extension-allumee.cjs` (exécute `api/email-inbound.js` ; 21 contrôles ; `--mutations` 12/12 rouges).

## 4. « C'est fini »
- Republier en série : l'app pose un `lot` sur chaque commande (`envoyerSerie`, `nouvelleCommandeDistance`, hors empreinte) ;
  quand la DERNIÈRE commande du lot est finie, `api/_lib/distance-notif.js` envoie UNE notification : « ✅ 8 articles
  republiés » ou « 7 articles republiés, 1 pas fait » (N° + raison, 2 au plus). Seul « fait » VU compte.
- Favoris : fin de série « 23 messages envoyés aux favoris, 2 non envoyés » (`api/_lib/favoris.js`), sonne par défaut.
- Interrupteurs (allumés par défaut) : Réglages → Notifications → « Quand c'est fini » (`finSeries.repetitions`,
  `finSeries.favoris`). Éteint ⇒ rangée dans la cloche, sauf si quelque chose a raté (ça sonne quand même).
- Garde : `scripts/audit-fin-series.cjs` (F1–F6, `--mutations` 6/6 rouges).

## Preuves
Les trois audits neufs et `audit-ordinateur-serveur-route` (R5d) sont rouges sur l'arbre d'origin/main (`git archive
87c76fd896`) et verts ici. Planches : `docs/design/avant-apres/voyant-*`.

## Gestes de Julien
Aucun. (Les interrupteurs sont allumés par défaut, « Compte déconnecté » aussi.)

## 5. « Nouvelle vente » seulement si elle est neuve (demande du 19 déc., soir)
Julien : « on reçoit une notification dès que l'extension a capté une nouvelle vente… en soi on a déjà fait la vente il y a
longtemps ». Règle (`api/_lib/push-capte.js`, `quandVente`, `venteNeuveCapte`, dans le comparer-et-échanger de `notifierCapte`) :
- la date est lue dans SA ligne (Vinted `my_orders[].date`, Leboncoin `dateVente`, Vestiaire `dateVenteVc`), jamais dans le corps ;
- elle sonne si elle date de moins de 2 h (36 h pour une date au jour près), ou d'après la lecture précédente de CE compte
  (`push_dedup.lectures["site:compte"]`, écrite ici seule, à chaque appel qui porte une vente de ce compte) ;
- date pas sue ⇒ rien ; vente déjà finie vue au premier passage d'un compte ⇒ rien ;
- la réponse dit `anciennes: N` (vues mais pas nouvelles) : de quoi pour le robot de l'extension (« Lu : N ventes »), pas fait ici
  (aucune modification de l'extension dans ce lot).
Mesuré au banc sur l'ancien code : un premier passage de 300 ventes finies faisait sonner 40 notifications (les 40 relues).
Garde : `scripts/audit-push-capte.cjs` S13a–g (300 vieilles ⇒ 0 ; une de maintenant ⇒ 1 ; 3 j après la lecture précédente ⇒ 1 ;
premier passage 3 j ⇒ 0 ; pas su ⇒ 0 ; Leboncoin 40 j ⇒ 0), `--prouve` : 15 mutations rouges (dont 7 neuves ; 3 ancres
périmées remises à jour).
Les sortes captées sont vente, offre, message : offre et message sont déjà jugés sur leur état (en attente, non lu). Aucun
« nouvel article », achat ou « j'aime » ne part de cette voie.
