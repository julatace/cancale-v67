# 13 déc. 2026 — « L'acheteur a annulé » : la vente mise à jour dès l'e-mail (lot annulation-email)

Julien, 13 déc. : « Regarde l'acheteur a annulé je veux que ça soit mis à jour avant de capter sur Vinted ».
Sa capture : e-mail de Vinted au VENDEUR, sujet « Commande mise à jour pour <titre de l'article> », corps
« La transaction a été annulée. L'acheteur va recevoir un remboursement. », bouton « Aller sur la conversation ».

## ⚠️ Ce que ça remplace
Jusqu'ici « Commande mise à jour » était volontairement SANS ACTION (« les statuts viennent de la moisson »,
`familleConnue`, api/email-inbound.js). SA décision fait une exception, pour une annulation CONSTATÉE seulement.
Toutes les autres tournures de cette famille restent ce qu'elles étaient (« a reçu sa commande » : 11 déc. ;
« t'attend au point relais » : 3 nov. ; le reste : connu, sans action).

## Le serveur (api/email-inbound.js, bloc 0a-ter ; règle api/_lib/annulation-email.js)
- Expéditeur Vinted (domaine exact, signé, ou relais Apple — `verdictExpediteurSite`) ; une imitation ne fait rien.
- Sujet « Commande mise à jour pour … » (seule forme connue : en français ; les autres langues ne sont pas mesurées).
- Le corps CONSTATE l'annulation (`familleDuCorps` du classeur des ventes : une phrase conditionnelle, au futur,
  une question ne décident rien) ET dit que l'ACHETEUR est remboursé (« Tu vas recevoir un remboursement » = un de
  SES achats : rien).
- Identité : la CONVERSATION du lien (une seule ; deux ⇒ aucune), jamais le titre (§5, 50 articles identiques).
- La conversation ⇒ SA transaction : liste des ventes du compte de l'adresse de réception (`acc.uid` ; inconnu ⇒
  les comptes de CE vendeur), cherchée par `cs` (`select=id`, rien de lourd), puis la liste trouvée relue pour le
  n° ; et le détail des transactions (`user_msg_thread_id`, côté VENDEUR seulement, trois scalaires).
- Lecture ratée ⇒ 503 (le collecteur rejoue). Aucune vente ou plusieurs ⇒ rien n'est changé : l'e-mail est gardé
  « connu, sans action » avec la raison (`annulation : aucune-vente` / `ambigu` / `sans-conversation`).
- Trouvée ⇒ UNE ligne `vente_annulee_email_{tx}` (scalaires : tx, uid, conv, article en libellé, emailAt,
  receivedAt, messageId, account), écrite par comparer-et-échanger (`modifierCas`) : un rejeu garde la première.
  Notification « Vente annulée · <titre> » une fois (première écriture seulement, étiquette `vente-annulee-{tx}`,
  catégorie « vente »).

## L'app (api/_lib/annulation-email-regle.js, branchée dans src/App.jsx)
- Les lignes sont lues en scalaires (`REQ_ANNULEES` : `meta->>tx, emailAt, uid`, toutes les pages par `lireTout`,
  une fois par minute et par vendeur), AVANT que les commandes soient bâties (`ligneCommandes`, la lecture par
  compte, la preuve de vente `lirePreuvesVenteVinted`). Lecture ratée ⇒ rien ne change (pas su).
- Une vente de la liste d'un compte dont la transaction a une ligne prend l'état « Commande annulée » et
  `transaction_user_status: 'failed'` (l'état lu reste sur `statut_avant_annulation_email`) — ce que Vinted écrit
  d'une vente annulée. Donc, sans qu'aucune règle change : plus « vendue » (`PAS_UNE_VENTE`), plus « à expédier »
  (`aExpedier`), plus de bordereau à imprimer ni de Colis, l'article revient parmi les présents, et la vente sort de
  VENDU, du CA et de la compta (`classifyOrderStatus` = cancelled).
- L'état le plus frais gagne : la liste relue APRÈS l'e-mail (`capturedAt` de SA ligne) fait foi, quoi qu'elle dise.
  Relue avant (ou date inconnue) : l'e-mail constate. Un compte différent de celui rangé par le serveur ⇒ rien.
- Une vente vue seulement par son e-mail de vente (`email_sale_*`, même n°) n'entre plus dans Ventes.
- Le bloc partagé `<preuve-vente-regle>` n'a PAS changé (l'extension n'est pas touchée) : c'est la donnée lue qui
  change, avant lui.

## Pas fait / limites
- Le widget iPhone et les rappels d'envoi (serveur) ne lisent pas encore ces lignes : ils suivent la liste Vinted.
- L'extension (panneau, double vente) ne les lit pas non plus : elle relit Vinted elle-même.
- « Tout sur le N° » et l'écran des prix lisent les ventes par leur propre requête : pas d'annulation par e-mail.
- Les e-mails déjà gardés avant ce lot (« connu, sans action ») ne sont pas relus.
- Seul le français est reconnu (aucune autre langue mesurée).

## Preuves
- `scripts/audit-annulation-email.cjs` (EXÉCUTE la vraie route sur des e-mails inventés, fetch simulé à la forme
  PostgREST) : 33 verts ; rouge sur origin/main (16 rouges) ; `--prouve` : 10/10 mutations attrapées.
- `scripts/bancs/annulation-email.cjs` : Ventes à 390 px sombre — annulée (case « Annulées » 1, aucun bordereau),
  témoin sans e-mail (à envoyer), e-mail plus vieux que la liste (la liste gagne). Rouge (A1) sur le dist/ d'origin/main
  (`BANC_DIST`) ; CI part 3.
- `audit-statuts-langues` : son motif accepte les arguments ajoutés à `payloadStatutFr` (règle inchangée).
- `audit-preuve-vente` exécute `lirePreuvesVenteVinted` SEUL : la lecture des annulations y est gardée par `typeof`.
