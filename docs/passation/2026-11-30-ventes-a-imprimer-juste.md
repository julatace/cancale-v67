# 30 nov. 2026 — Ventes « à imprimer juste » (branche `claude/ventes-a-imprimer-juste`)

Julien (30 nov.) : « Dans les ventes, ça me met que j'ai un colis à faire, un bordereau imprimé. Tu me mets qu'il y en a 3.
Bah non, il n'y en a pas 3, il y en a 2 à envoyer. Il y en a un que j'ai imprimé, comme ça tu peux pas savoir, mais l'autre a
été expédié. Donc tu me mets pas à vérifier, tu vérifies sur le site du transporteur et tu me l'enlèves à imprimer. »
Puis sa capture (Ventes, ordinateur, 20 h 21) : « À envoyer 3 », badge « Ventes 3 », « 3 ventes · 2 : bordereau imprimé »,
« Imprimer 2 bordereaux », « 1 colis · À vérifier sur Vinted », la note « 3 ventes à confirmer · Vinted pas relu sur 2 comptes
(vendeurx_j, vendeurx_e) depuis 9 jours », et deux litiges : « Litige · délai non lu » (sans article) et « Litige · N°124 ·
nike air max 1 athletic department bleu taille 44 · délai non lu · compte vendeurx_f ».

Pas d'accès à la base de production depuis cette session (le projet Supabase de VRM n'est pas joignable par l'outil) :
la cause est MESURÉE dans le code et reproduite sur une base inventée à la forme réelle.

## La cause du « 3 »
La règle unique du départ (`api/_lib/depart-vente.js`, app + widget + rappels) sait déjà sortir une vente dont le transporteur
a PRIS EN CHARGE le n° de SON bordereau (ligne `depart_{transporteur}_{n°}`). Mais ces lignes ne sont écrites que par le
SERVEUR (`api/_lib/transporteurs-lecture.js` `passageDeparts`), et il ne choisissait ses n° que dans `email_bord_*.meta->>suivi`
— le n° écrit dans l'E-MAIL. Or :
- le n° de la plupart des bordereaux Vinted n'est QUE sur l'étiquette (`suiviPdf`, lu à la réception ; 134 sur 237 le 11 nov.) ;
- une étiquette captée par l'extension sans e-mail (`harvest_{uid}_label_{tx}`, n° relu dans `vrm_bord_transporteurs.pdf`) n'avait
  aucun sortant du tout.
Ces ventes n'étaient JAMAIS lues chez le transporteur : aucune ligne `depart_`, donc « à envoyer » partout (Ventes, badge,
Aujourd'hui, widget, rappels), puis « à vérifier sur Vinted » une fois la date estimée (vente + 7 j) passée. La liste Vinted de
ses comptes n'étant pas relue depuis 9 jours, rien d'autre ne la sortait.

## Ce qui change
- **Serveur** (`api/_lib/depart-colis.js` `sortantsDuVendeur`, `api/_lib/transporteurs-lecture.js` `lireBaseDeparts`) : le n° d'un
  bordereau est celui de l'e-mail, sinon celui de SON étiquette (`suiviBordSortant` = la règle `suiviDuBord`) ; une étiquette relue
  SANS e-mail devient le sortant de SA transaction (date = sa capture, PDF = la ligne captée `idPdf` — Mondial Relay lit son code
  postal sur CETTE ligne). Sans sa ligne captée (aucune date) : pas lue. Identité inchangée : n° sur deux ventes ou sur un achat ⇒ jamais lu.
- **Passe « colis » de 15 min** (`api/_lib/colis-frequent.js`) : un bordereau au n° d'étiquette seul, ou une étiquette captée,
  de moins de 3 jours, fait visiter son vendeur (1re lecture sans attendre le cron de 6 h).
- **L'étape d'envoi, une règle** (`etapeEnvoiVente` / `compterEnvois`, api/_lib/depart-vente.js) : parti · à déposer (imprimé) ·
  à imprimer · sans bordereau. L'app (`etatBordereauColis`) la lit ; imprimé = « à déposer », jamais « à imprimer ».
- **Le transporteur tranche, pas Vinted** : une vente dont le n° se lit chez le transporteur (ligne `depart_` ou transporteur lu
  par le serveur, `carrierDepart`) n'entre plus dans « à confirmer · Vinted pas relu » (Ventes, cartes de Colis, ancienne carte) ;
  la note reste pour les ventes SANS suivi lisible et le dit (« N ventes sans suivi lisible à confirmer »). Aujourd'hui : une date
  estimée passée dont le transporteur a répondu « pas déposé » dit « pas encore déposé, d'après Chronopost » au lieu de
  « À vérifier sur Vinted ». Un libellé que la règle ne reconnaît pas (inconnu, incident) : la rangée dit « À vérifier · Chronopost
  dit « … » » (`lectureAVerifier`), jamais un « à vérifier » muet.
- **Litiges** (`src/litiges.js`) : le n° de TRANSACTION écrit dans l'e-mail (lien `…/transactions/<n°>`, en clair ou dans un lien de
  suivi) relie l'e-mail à SA vente — plus de 2e ligne « Litige » sans article. Un e-mail que rien ne relie garde l'article qu'il écrit
  (libellé entre guillemets). « délai non lu » dit pourquoi : « Vinted ne donne pas de délai » (litige, annulation, retour de vente :
  mesuré le 3 nov., aucune date écrite) ; transaction suspendue : « Vinted vérifie la commande ».

## Combien de fois le suivi est lu
App ouverte : 3 départs par passage (chaque demande de l'app, ~5 min). Passe GitHub de 15 min (6 h–23 h) : 2 départs par vendeur
visité. Cron du matin : 6 départs. Rythme d'un n° : toutes les 2 h tant qu'il n'est pas pris en charge (échec : 30 min → 6 h ;
« introuvable » 3 fois ⇒ fin), puis toutes les 6 h jusqu'à la livraison. Fenêtre : 21 jours après la vente/le bordereau.

## Preuves
- `node scripts/audit-ventes-a-imprimer-juste.cjs` : 26 verts (vrai passage serveur sur fausse base, Chronopost SOAP, Vinted Go,
  Mondial Relay `_mvc` + vrai PDF, e-mails Colissimo / Relais Colis aux sujets des fixtures existantes) ; sur `git archive origin/main` :
  13 rouges (J1 : aucune vente partie ⇒ 3) ; `--prouve` : 9/9 mutations rouges.
- `scripts/bancs/ventes-a-imprimer-juste.cjs` (390/1512, clair/sombre, vrai `dist/`) : Ventes « À envoyer 2 » (imprimé + prêt), plein
  « Imprimer 1 bordereau », aucune note « à confirmer », `vrm_colis_aposter` = 2, badge 2 ; Aujourd'hui « à envoyer » = 2, aucune
  « À vérifier sur Vinted », un seul litige (N°124). Sur le build d'origin/main : la note « à confirmer » et le 2e litige sans
  article rougissent. Captures regardées (390/1512, clair/sombre).
- Bancs voisins : natif-ventes, ventes-tableau, widget-colis, tout-imprimer verts ; a-envoyer-preuves (8 rouges : sélecteurs de
  l'ancien Colis) et colis-envoi (garde réseau api-adresse) rouges À L'IDENTIQUE sur origin/main.
- `audit-retours-suivi` mis à jour (l'appel des sortants porte maintenant les étiquettes), 9/9 mutations toujours rouges.

## Limites
- Colissimo, UPS, Relais Colis… ne sont toujours pas lus chez le transporteur (décision du 16 nov. : aucun suivi par clé) : pour
  eux, ce sont les e-mails du transporteur (n° EXACT) et Vinted qui font foi ; sans e-mail, la note « sans suivi lisible » reste.
- Un e-mail de litige sans conversation ni n° de transaction reste une ligne à part (jamais relié par le titre, §5).
- Le widget compte avec la même règle ; il n'a pas de « à déposer » séparé (inchangé).

## Gestes de Julien
Aucun. (Le prochain passage du serveur lit les n° d'étiquette ; la vente déposée sort d'elle-même.)
