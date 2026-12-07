# 7 déc. 2026 — VTools comme Kops, achats reliés aux e-mails, suivi de connexion, reçu VRM (extension 5.573.0)

Julien (7 déc.) : « tout ce qui doit être capté doit être pris par VRM et parfaitement réutilisé. Je voudrais que tu
fasses pareil avec VTools … on ne peut pas se connecter au compte Vinted, donc il n'y a que ça qui va pouvoir vraiment
rendre compte des comptes d'achat … relier, si tu y arrives, avec les mails qu'on reçoit … avec le numéro de transaction
… je veux une animation quand on connecte Kops à VRM, un vrai suivi comme avec les extensions Vinted. » Il proposait aussi
des « factures d'achat fictives » : **refusé tel quel** (§2.3, rien d'inventé) — à la place, le reçu d'achat VRM existant,
établi d'après SES données, qui dit qu'il n'est pas la facture de Vinted.

Branche `claude/vtools-mails-recus`, partie de `claude/kops-tout-capter` (PR #1845) : **à fusionner APRÈS #1845**.
Capacités `vtoolscapte`, `outilsuivi`, `outilrelecture` (5.573.0).

## Ce que Julien doit faire

1. Installer l'extension **5.573.0** (remplacer le dossier, ⟳ dans CHAQUE Chrome).
2. Si « Achats d'un autre outil » n'est pas encore allumé : panneau VRM → Paramètres → **Allumer** → **Autoriser** (le même
   droit couvre Kops et VTools).
3. Sur **v-tools.com**, le bouton **« VRM · Tout lire »** en bas à droite (il lance l'outil de CET onglet) — ou « Tout lire »
   dans le panneau (il lance l'outil lu le plus récemment : le panneau ne nomme aucun outil, règle J de
   `audit-achats-outil-tiers`). VRM lit SON menu, puis ses comptes et ses commandes, seul. Ou ouvrir simplement ses pages
   VTools : la capture tourne dès qu'elles s'affichent.
4. Dans VRM : Réglages → « À distance / comptes » : la carte **« VTools relié · lu il y a … · N comptes · N achats »** avec
   ses six étapes. Les achats portent « via VTools » dans Achats, Colis et Compta ; chaque achat a son **reçu PDF**.
5. **À mesurer sur son compte** (personne n'a vu l'espace des comptes de VTools) : après un « Tout lire », regarder la
   carte. « Menu pas trouvé » ⇒ ouvrir ses Achats sur VTools une fois à la main (la capture de la page affichée prend le
   relais) et le dire à la session suivante, avec une capture de son menu.

## VTools : ce qui est sûr, ce qui ne l'est pas

- **Le domaine** : l'espace des comptes (« Connexion · Accède à ton espace V-tools ») est sur **v-tools.com** (recherche
  web du 7 déc.) ; v-tools.fr / alert.v-tools.fr / v-tools.eu sont des vitrines. t2 = `v-tools.com` et ses sous-domaines.
  N'ajouter AUCUN domaine sans raison : `tiersPermis` exige tous les motifs, un motif de plus éteindrait le droit déjà
  accordé chez lui. Hôtes injoignables depuis les sessions (proxy) : aucune page VTools n'a été vue.
- **Ses pages ne sont pas supposées** : `TIERS_OUTILS` t2 a `etapes: null` ⇒ « Tout lire » commence par l'étape
  **découvrir** (`tiers-parcours.js` `decouvrir()`) : AUCUN clic, il lit les liens de SON menu (nav, aside, header,
  `[role=navigation|menu|menubar]`), même origine, dont le NOM ou le chemin dit achats / commandes / suivi / colis
  (⇒ achats) ou comptes (⇒ comptes), sans mot d'action ; le fond les revérifie (`tiersCheminsNets` : chemin propre, aucun
  mot d'action — buy, achet, checkout, auto, setting, param, reglage, add, ajout, new, export, delete, suppr, remove,
  logout, deconn, billing, abonnement, payment, paiement, admin, cop, sniper, bot —, 6 au plus, comptes d'abord) et en fait
  les étapes. Aucun chemin trouvé ⇒ erreur `chemins` dite sur la carte (« ouvre ses Achats »).
- **La capture** est celle de Kops (`tiers-forme.js`, identité Vinted exigée, aucun secret). Ajout minime (5.573) :
  `commande` compte comme contexte d'achat (`RE_CTX_ACHAT`) et `commande|colis|suivi` comme indice d'une forme inconnue
  (`RE_INDICE`) — un outil en français dit « commandes ». Ces scripts ne tournent que sur les outils de ses comptes
  d'ACHAT ; un rôle vendeur dit écarte toujours.
- Une réponse qui parle d'achats sans rien donner de sûr est **notée** (son chemin réduit, aucune valeur) : la forme
  inconnue se lit dans `harvest_{compte}_forme_tiers_t2`, pour la session suivante.
- **Côté app** : `viaDeLigne` t2 ⇒ `vtools` (pastille « via VTools ») ; le même achat lu sur Kops ET VTools = un achat
  (`achatsDeLignesTiers`, identités) ; le même compte (identifiant Vinted) = une rangée (`comptesDeLignesTiers`,
  `listeComptes`).

## Les e-mails (Kops ET VTools)

Forme MESURÉE en lecture seule le 7 déc. (projection de scalaires, jamais `select=data`) :
`email_achat_*` (251 lignes, `transaction` 11 chiffres remplie sur 134), `email_rembachat_*` (16, `transaction` 16/16,
`montant` nombre), `email_track_*` (519, `suivi` 392, `code` 173, `limite` AAAA-MM-JJ, `status` available | delivered |
transit | info, `lieu`, `carrier`, `sens` « sortant » = une vente ; **aucun n° de transaction**, `conv` = uuid).
`harvest_*_achats_tiers_*` : 0 ligne en prod au 7 déc.

`src/achatsTiersEmails.js` (pur) relie, par identité EXACTE seulement (jamais un titre, jamais un montant) :
- n° de transaction ⇒ le reçu de Vinted (`recuVinted`, date de commande si absente) et le remboursement (« annulée »,
  montant rendu) ;
- n° de suivi, sinon code de retrait ⇒ l'e-mail du colis : suivi, transporteur, code, date limite, point, dates d'étape,
  état (jamais en arrière) ; **plus frais** que la dernière lecture de l'outil (`vuLe`) il remplace code / limite / point,
  sinon il ne comble que le vide ;
- une identité qui désigne **deux achats** (ou un suivi et un code qui en désignent deux) ⇒ rien relié, compté « à
  vérifier » ; un e-mail de **vente** n'est jamais relié ; e-mails pas lus ⇒ `passu` (rien relié, l'étape « E-mails » dit
  « Pas su »).
- L'app : `lireAchatsTiersRelies` (App.jsx) lit les trois familles projetées (`SELECT_EMAIL_*`, cache 60 s), relie, et
  `commandeDeRec` porte `_emails`, `_recuVinted`, `_rembourse(C)` dans Achats, Colis, Compta. Lecture seule : aucun
  e-mail n'est écrit ni déplacé (§5 Emails : l'adresse de réception a déjà décidé à qui il est).

## Le suivi de connexion (l'animation)

- Le fond range `harvest_{compte VRM}_tiers_suivi_{appareil}` (une ligne PAR APPAREIL, réécrite entière depuis CE
  navigateur : aucune lecture-fusion, rien d'un autre ordinateur écrasé) — dates et nombres seulement : autorisé,
  page lue, rangé, comptes, achats, erreur (`session` · `lecture` · `onglet` · `chemins` · `refuse`), parcours (état,
  étape, nEtapes, lus, vus). Écrite aux vrais événements, au plus toutes les 3 s sauf un changement d'état.
- `src/outilSuivi.js` (pur) en tire six étapes : autorisation → page lue → comptes (N) → achats (N, « N/T commandes
  ouvertes » pendant la lecture) → e-mails reliés (N) → terminé. Deux appareils : le plus frais fait foi.
- `src/kops/SuiviOutil.jsx` + `suivi-outil.css` : frise verticale au téléphone, six colonnes à l'ordinateur, trait qui se
  remplit en vert, l'étape en cours bat, la coche qui apparaît s'anime une fois ; ardoise, vert = fait, ni orange ni
  violet ; mouvement réduit respecté ; l'erreur dit SON geste. Rendu dans l'écran « À distance » (sondage 4 s, 15 s
  onglet caché), une carte par outil déjà autorisé.
- Le panneau de l'extension : UN « Tout lire » (le fond choisit l'outil de l'onglet, sinon le plus récemment lu,
  `tiersOutilRecent`) et la même frise pour l'outil qui lit, sans nom d'outil (`vrm-badge.js` `suiviOutilsHtml`).

## Un tour PAR OUTIL (`kops_lecteur`, `vtools_lecteur`)

D'abord fusionné en UN tour partagé, ce qui faisait un trou (vu par le coordinateur) : la petite « VRM Kops », qu'on
conseille d'installer, tenait le tour et VTools n'était alors plus jamais lu, sans que rien ne le dise. Corrigé :
- `kops_lecteur` pour Kops (petite ou grande, secours entre les deux, inchangé) ; `vtools_lecteur` pour VTools, que seule
  la GRANDE peut prendre (la petite ne connaît pas t2 : son battement VTools rend « ne lit pas » sans rien écrire).
- Un seul lecteur à la fois PAR OUTIL ; les deux outils peuvent être lus en même temps (la petite Kops, la grande VTools).
- `tiersTourDe(code)`, `tiersBattement(code)`, `tiersJeLis(code)` ; chaque garde (capture, rangement, « Tout lire »,
  visite, page, déconnexion, pastille) prend l'outil de SON onglet ou du parcours. Le battement (1 min) bat les deux.
  Un tour pris relit seulement la ligne des achats de CET outil ; le point publié est celui de CET outil.
- La déconnexion notée (celle de Kops) ne bloque pas le tour de VTools.
- Le panneau reçoit `lecteurVt` (« moi », « autre », « personne », « non » pour la petite).

## La relecture

- Kops : celle de #1845 (`tiersRelectureTick`, réveil 20–40 min, tour `kops_lecteur`), qui ne lit QUE Kops.
- VTools : SA relecture (`tiersRelectureVtTick`, alarme `vrm-tiers-relecture-vt`, réveil 60 min), indépendante du tour de
  Kops : relu EN ENTIER (« découvrir » puis ses pages), en onglet de fond refermé, 6 à 8 h après sa dernière lecture
  complète ; jamais un outil jamais lu jusqu'au bout, jamais pendant une autre lecture, jamais avec un onglet VTools
  ouvert, mode « Automatique » seulement, seulement par qui tient `vtools_lecteur`.
- Dans la grande, une seule lecture à la fois (un seul onglet de parcours) : Kops et VTools se suivent.
- `tiersLancer` prend `code` (t2/t3), l'origine de l'outil et les étapes apprises (objets `{ id, chemin, commandes }` à
  côté des ids de Kops, `tiersEtapesDe`) ; le point de reprise porte `code`, `origine`, `vus`.

Panneau : les trois modes de #1845 débordaient à 390 px (vu par le banc `suivi-outil`) ⇒ ils passent à la ligne
(`.rg6[data-tt-modes]`, CSS seule) — seul changement du côté Kops avec l'audit ci-dessous.

## Le reçu

`generateAchatJustificatif` (App.jsx) pour un achat `_via` : n° de transaction seulement s'il est numérique (sinon « — »),
article Vinted, montant incertain ⇒ « — », frais seulement s'ils sont lus, « Remboursé » si un e-mail le prouve, pied :
« Reçu établi par VRM d'après tes données lues sur {VTools|Kops} — ce n'est pas la facture de Vinted. » + « E-mails
Vinted reliés : N ». Le prix d'achat suit `ventilationImport` / `src/prixAchatRecu.js` (identité seulement).

## Preuves

- `scripts/audit-vtools-capte.cjs` — fond réel (`_fond-vm.cjs`), fausse v-tools.com **étiquetée SUPPOSÉE**, navigateur ;
  A capture, B app, C e-mails, D suivi par appareil, E relecture, F « Tout lire » qui apprend le menu (AutoCop,
  abonnement, paramètres, déconnexion, ajout, export, boutique, lien externe jamais ouverts), F0 garde du fond, G reçu.
  `--mutations` : 17/17 rouges, dont « UN tour partagé par les deux outils » et « la relecture de Kops lit VTools ». E
  pose la petite en train de lire (`kops_lecteur` tenu, battement frais) : la grande ne lit ni ne range Kops, mais prend
  `vtools_lecteur`, relit VTools et range ce qu'il lit ; un autre navigateur qui tient `vtools_lecteur` ⇒ rien ici. Rouge sur `origin/claude/kops-tout-capter` (modules absents ; avec les modules copiés :
  19 rouges).
- `scripts/bancs/suivi-outil.cjs` (+ `outils/suivi-outil/`) — le vrai composant et le vrai reçu, 390 tactile et 1512,
  sombre et clair, et le panneau de l'extension (vrai `vrm-badge.js`) : 66 vérifications ; `--mutations` 6/6 rouges ;
  captures regardées (le banc a trouvé un défaut du panneau : « achats lus » coché pendant la lecture, corrigé).
- `scripts/audit-kops-capte.cjs` : la version de #1845 est gardée ; seule l'ancre de la mutation « la visite au premier
  plan » suit la ligne de la visite (qui passe maintenant `code`). `audit-achats-outil-tiers` : les ancres de « éteint
  ignoré » et « droit pas rendu » n'existaient plus depuis #1845 (« ancre introuvable », 15/17) ⇒ suivies, 17/17 rouges.
  `audit-kops-capte` (« déconnexion redite ») et `audit-paquet-kops` (4 mutations du tour) : ancres suivies (les gardes
  prennent l'outil), mêmes mutations — 33/33 et 15/15 rouges.
- `audit-vtools-capte` suit les règles de #1845 : l'e-mail DU COMPTE est gardé (plus un secret) ; entre Kops et VTools,
  l'état le plus FRAIS gagne (`etatLuLe`), vérifié dans les deux sens.
