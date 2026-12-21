# 19 déc. 2026 — Les règles de relance prédéfinies (extension 5.713.0, `relancesregles`)

Julien (19 déc.) : « Je veux la relance pour une personne à qui on a fait une offre, ou dont l'offre a été acceptée, et
qui n'a pas acheté. Lui dire par exemple que je peux expédier rapidement. Ce sont des règles que tu dois prédéfinir dans
l'application. » Puis, le même jour : un merci « après qu'on ait reçu l'argent » (mais pas pour les comptes pro dont la
facture automatique porte déjà le merci), « quand il y a une vente finalisée, peut-être faire une évaluation », une
réponse automatique à « toujours disponible ? », et que tout soit réglé au MÊME endroit.

## Ce qui existait (mesuré avant de coder)

| capacité | ce qu'elle fait | couvrait le cas ? |
|---|---|---|
| `relanceoffres` (5.421) | offre de l'ACHETEUR refusée ou expirée ⇒ une CONTRE-OFFRE après N jours (`lrOffreRatee`, `relancesCarte`), message joint seulement s'il a écrit ses versions | non : ni SON offre, ni un message poli par défaut |
| `relancesansachat` (5.438) | offre de l'acheteur ACCEPTÉE sans achat ⇒ la même contre-offre au prix obtenu (`lrOffreSansAchat`) | en partie : une contre-offre, en jours, aucun message par défaut, aucune 5 langues, mémoire dans CE Chrome |
| `relances` (5.425) | livrée pas confirmée, au point relais pas retirée (`<relances-regle>`) | le cadre réutilisé ici |
| `msgFinalise`, `eval5` (après-vente, 5.410.4) | message et évaluation 5 étoiles après finalisation, si SES textes sont écrits | oui sur le principe, mais sans texte par défaut, sans facture, sans toucher |
| `reponsesrapides` (5.421) | « toujours dispo ? » reconnu par mots-clés, réponse proposée sur SON toucher | pas d'automatique, pas « une par conversation » |
| `lotfavoris` / `lotauto` | offre lot aux favoris multiples, plancher prix mini sinon achat + 10 % | oui : rendu joignable depuis l'écran des règles |
| `api/ship-reminders.js` | rappel du matin et de la veille au soir, limite LUE dans l'e-mail du bordereau, une estimation jamais « en retard », colis pris en charge par le transporteur retiré, dédoublonné par jour, catégories `expedier` / `soir` | oui : rendu joignable (Réglages → Notifications de l'app) |

Base de production, lecture seule, projections scalaires (19 déc.) : 3 lignes `vrm_relances_*`, **0 relance jamais
envoyée**, listes publiées vides ; dans `vrm_reglages_auto`, aucun compte n'a jamais posé `relanceOffres`, `relances`,
`msgFinalise`, `eval5` ni `lotFavoris`. Rien de ces relances n'a donc jamais tourné chez lui. Sur 62 conversations lues
en 30 jours : 14 dernières offres du VENDEUR sur une transaction à 1 (pas achetée), 4 offres de l'acheteur acceptées à
1, 15 offres du vendeur à 500 (closes). Forme mesurée : SON offre = `offer_message` (`user_id` = lui, `current`, ni
statut ni identifiant d'offre ⇒ l'identité est le message `id`) ; l'offre de l'acheteur = `offer_request_message`
(10 en attente · 20 acceptée · 30 refusée · 40 annulée).

## Ce qui est construit

La règle reste `<relances-regle>` (`src/relancesAcheteurs.js`, recopiée dans `background.js` par
`node scripts/audit-relances.cjs --recopie`). Quatre motifs de plus, chacun **une seule fois** (`RL_UNIQUES`) :

| règle | quand | défaut | jamais |
|---|---|---|---|
| `offre` — Offre sans achat | SON offre courante, ou l'offre de l'acheteur qu'il a acceptée ; la conversation relue APRÈS le délai, transaction encore à 1 | proposée, 24 h (1–168 h) | payée (230), close (500), pas sue, vente prouvée ou pas sue, article réservé / vendu / pas su (dressing > 24 h), il a déjà écrit après l'offre, litige |
| `merci` — Merci après l'argent reçu | vente PROUVÉE, finalisée (450 / « Commande finalisée ») | éteinte, 1 h (0–72 h) | SA facture partie pour CETTE vente (`email_invoice_tx{tx}`, `envoi.etat = envoyee`), facture pas sue, annulée, remboursée, retour, litige |
| `avis` — Évaluer l'acheteur | la même preuve ; note 5, SON commentaire | éteinte, 2 h | forme jamais apprise (il laisse UNE évaluation à la main : l'extension apprend l'adresse et la forme, `evaluationApprise`), litige |
| `dispo` — « Toujours disponible ? » | la DERNIÈRE question de l'acheteur, reconnue par une liste FERMÉE de tournures (5 langues, aucune IA, `rlEstDispo`), article PROUVÉ en ligne | éteinte, 10 min | question composée (prix, taille, lot…), > 120 signes, réservée, achetée, déjà répondu |

Pour toutes : une case par règle (`regles`), un **Automatique** par règle (`auto`, éteint par défaut, allumer =
SA confirmation, qui pose `allumeLe` : l'automatique n'écrit jamais pour un événement d'avant), un délai, SES versions
par langue (vide = celles proposées, au hasard, jamais deux fois la même de suite, la langue de la conversation). Même
chemin d'envoi que les relances du 21 nov. : relu juste avant, noté au registre `vrm_relances_{uid}` AVANT le geste,
compte de l'onglet (`gardeStricte`), plafond des actions, pause de SA cadence entre deux (20–60 s au hasard),
**plafond de SA cadence favoris/h (15 par défaut) pour toutes les relances**, « envoyé » seulement quand la page l'a vu.

- Le merci et l'évaluation de l'après-vente (`msgFinalise`, `eval5`) et les règles `merci` / `avis` partagent le
  registre : jamais deux. La facture vaut aussi pour `msgFinalise`.
- **Pro ou particulier** : le profil Vinted lu (`business`, rangé dans `panel_comptes_etat.comptes[uid].pro`) — jamais
  deviné. Quand il coche « Merci », l'automatique lui est proposé d'office pour un compte particulier ou pas su (dit sur
  la règle : « traité en particulier ») ; jamais pour un compte pro.
- L'évaluation passe par la page de la conversation (le geste `evaluation` de `interfaceVinted`, règle du 21 nov.
  `toutinterface`), la forme apprise de SA propre évaluation servant à reconnaître la réponse : pas de nouvelle écriture
  par requête ajoutée. Sans forme apprise : rien ne part, le registre est rendu, et la raison dit quoi faire.

**L'écran des règles** (panneau → Commandes → « À relancer » → « Règles › ») — refait le 19 au soir sur la revue (« trop de
texte, 6 800 px ») dans le style de « Mes chiffres » : fond noir, cases gris foncé, nom en gras, état gris, pilules. Une LISTE :
une rangée par règle (icône, nom, « Sur ton toucher · après 24 h » / « Automatique · après … » / « Éteinte », interrupteur qui
enregistre tout de suite) ; les 6 tiennent sur un écran de téléphone (banc : ≤ 420 px). Toucher une rangée ouvre SA FEUILLE :
mode en segments (Éteinte · Sur mon toucher · Automatique — ce dernier = SA confirmation), délai par pas (− 24 h +), le
message en bulle (variables en pastilles) et « Modifier » (zone, langue, pilules « + pseudo »…), toute explication sous
« Pourquoi ? » (dont facture et pro/particulier pour le merci). « Autoriser une 2e relance » en interrupteur ; **Réglées
ailleurs** : une rangée calme avec chevron (contre-offre, lot, réponses rapides), le rappel d'envoi dit où il se règle (le
panneau n'ouvre pas vrm.center). Pendant les règles, les puces de filtres de Ventes se taisent. Les listes à relancer ont un
groupe par règle ; l'app (Ventes → « À relancer ») dit les nouveaux motifs (`rlv.offre`, `rlv.merci`, `rlv.avis`, `rlv.dispo`).

## Leboncoin et Vestiaire

Pas fait, et pourquoi. Leboncoin : l'offre est captée dans le fil (`lbcoffres`, 5.436, `offreMsgLbc`) et notifiée
une fois, mais rien ne lit « acceptée, pas encore payée » par une identité de commande (la vente s'y date par la page
ou à la main) : « l'offre est toujours valable » y serait deviné. Vestiaire : les offres lues (`vcoffres`, 5.319) sont
celles des acheteurs sur SES articles, réponses sur SON toucher (`vcoffrerepondre`) ; l'état « acceptée, pas payée »
n'a pas de champ mesuré. Les deux restent sur SON toucher dans leur fil. À rouvrir quand une capture donne l'état de
l'offre et la commande par identité.

## Preuves

- `node scripts/audit-relances-regles.cjs` (règle, réglage, VRAI `background.js` dans `_fond-vm.cjs`, panneau) et
  `--prouve` (15 mutations, toutes rouges). Sur le code d'avant (`git archive origin/main`), l'audit est rouge.
- `node scripts/audit-relances.cjs` (73) et `audit-reglages-auto` restent verts.
- Banc `scripts/bancs/relances-panneau.cjs` (P6–P8) : la liste, les états, la feuille, le pas du délai, l'éditeur, la confirmation ;
  captures 390 Orion sombre et 1512 sombre (`*-5-regles`, `*-6-feuille`, `*-7-editeur`, `*-4-reglages`).

## Geste de Julien

Installer l'extension 5.713.0, ouvrir « À relancer » → « Règles », cocher les règles voulues. Pour l'évaluation :
laisser une fois une évaluation à la main sur vinted.fr.
