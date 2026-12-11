# 11 déc. 2026 · « VRM a décidé » — les décisions de VRM expliquées (lot decisions-expliquees)

Julien, en trois temps :
1. « Je veux un pop-up quand l'app pense que j'ai expédié les colis. »
2. « Quand elle déduit avec les numéros de suivi, etc. » : chaque ligne dit D'OÙ vient la déduction.
3. « Il ne doit pas forcément y avoir d'action sans avoir de pop-up. Qu'il informe un peu de ce que l'application
   fait, réfléchit toute seule. On doit pouvoir comprendre les décisions de l'application quand elle supprime quelque
   chose ou pas. »

Branche `claude/decisions-expliquees` (d'abord `claude/colis-partis-popup`). Elle fusionne `claude/confiance-argent-11dec`
(PR #1981, le journal « Ce que VRM a fait ») par un vrai `git merge`, parce que la feuille lit CE journal : il n'y a pas
de second registre.

## Ce qui est livré (version île, 11 déc. soir)

Julien a refusé la feuille plein écran « Ce que VRM a fait seul » : « des petits pop-up en haut, comme les notifications
d'iPhone ». Il ADORE ceux qui existent déjà dans VRM et leur animation d'apparition. Les décisions passent donc par
**l'île du haut**, le composant partagé : `src/natif/Ile.jsx` pour le rendu, `src/natif/ile.js` pour la file. Son
animation est GARDÉE telle quelle : d'abord une capsule, puis l'ouverture sur ressort, puis le contenu en fondu. La
feuille `FeuilleDecisions.jsx` et `decisions.css` sont SUPPRIMÉES.

**Une île par groupe** (`src/decisions/textes.js`, `ilesDecisions`, pur). Les groupes passent dans cet ordre : colis partis ·
retraits (ailleurs) · N° changés · à vérifier.

- **Une décision seule** :
  - photo, titre de l'article, ligne forte (« Colis parti · N° 301 »), preuve dessous
    (« Suivi Chronopost · déposé à 13 h 55 ») ;
  - 5 s à l'écran.
- **Plusieurs décisions de la même famille** :
  - UNE île, par exemple « 3 colis partis » avec les N° dessous et deux photos qui se chevauchent ;
  - 6 s à l'écran ;
  - **un toucher la déplie sur place** (même ressort) : une ligne par décision, chacune avec SA preuve ;
  - un 2e toucher la ferme.
- **Les gestes** :
  - glisser vers le haut ou Échap ferme l'île ;
  - toucher une ligne ouvre la vente ou l'article (fiche globale, par identité) ;
  - un **appui long** (450 ms) montre le n° de suivi caché ;
  - « Pas parti ? » est un lien discret sur chaque colis : il ouvre la vente, n'écrit rien et ne remet aucun geste de dépôt.
- **Annonce masquée sur Vinted** (décision de Julien, 11 déc.) : « Voir » et « **Annuler** ».
  - « Annuler » remet l'annonce en vue par la voie habituelle :
    - une commande `afficher` de la file (`envoyerGeste`, `src/agir/porte.js`) ;
    - au nom du compte de l'événement (uid), sur SON identifiant d'annonce ;
    - l'extension revérifie le compte de l'onglet, les plafonds et la pause.
  - La porte `peutAgir` dit non (extension pas connectée, version, captcha…) ⇒ le bouton reste visible mais ÉTEINT
    (`aria-disabled`). Sa raison courte est dite à côté (`agir.court.*`), la longue en infobulle. Rien ne part.
  - Il n'y a pas de confirmation : remettre en vue ne perd rien (§2.10).
  - L'issue s'affiche dans une petite île (« Remise en vue demandée » + `issueTexte`).
  - Une remise en vue (`annonce_demasquee`) n'a pas d'« Annuler ».
- **Le confort** :
  - la souris, le doigt, le focus ou une île dépliée retiennent le minuteur ;
  - la zone sûre de l'iPhone et `prefers-reduced-motion` sont respectés (île existante ; le détail n'est pas animé quand
    le mouvement est réduit) ;
  - les cibles font 44 px ;
  - `attendre` : une île ne passe jamais par-dessus une feuille ouverte.
- **Les règles inchangées** (`src/decisions/regle.js`) :
  - une fois (mémo `vrm_decisions_vues`, synchronisé, rangé dès que l'île entre dans la file) ;
  - 48 h ;
  - une preuve sûre pour « parti », sinon « à vérifier » ;
  - le journal unique (Réglages → « Ce que VRM a fait ») ;
  - la porte attend toutes ses sources, puis 2,5 s de calme.
- **UN SEUL réglage** (décision de Julien) : « Me dire ce que VRM décide » (Réglages → Notifications,
  `vrm_decisions_pop.actif`, allumé par défaut). Le réglage par famille est retiré de la règle : un ancien `familles`
  posé n'est plus lu.
- **Les colis partis** suivent LA règle du départ `raisonDepartVente`, publiée par Ventes/Colis (`publierDepartsConstates`).
  - Preuves sûres : `transporteur` (prise en charge lue), `email` (n° exact de SON bordereau), `vinted` (détail de SA
    transaction, 300/310/350/400/600), `finalisee`.
  - Preuve faible ⇒ « à vérifier » : `email-tx`.
  - Exclus, parce que ce sont SES gestes : `colis-fait`, `expedie-main`, `panneau`.
- **Les heures** : « 13 h 55 » est écrit avec des espaces insécables, la coupure « 14 h / 14 » est corrigée.

## Les pop-up d'information : convertis et gardés

Julien : « tous les autres pop-up d'information » dans le style de l'île, « sans exception ». **Une confirmation à
risque n'est jamais convertie** (supprimer, accepter une offre, publier, payer).

| pop-up | état | pourquoi |
|---|---|---|
| Ce que VRM a décidé (colis, retraits, N°) | **converti** (île) | lot |
| « Mis à jour à hh:mm » (`VeilleTempsReel`, pastille à part) | **converti** (île compacte, `data-temps-reel-neuf`) | même rythme : 60 s de silence au moins ; se tait sur Aujourd'hui, qui dit déjà l'heure |
| Capté par l'extension (`CapteNotif`) | déjà l'île | — |
| Événements du serveur (`PopEvenements`) | déjà l'île | — |
| `toast()` / accompagnement (`AccHote`) | déjà l'île | — |
| Arrivée d'un achat (`FeuilleArrivee`) | déjà silencieuse (4 déc.) | — |
| Confirmations `askConfirm` (v4) | **gardées** | action à risque (règle) |
| Demande de factures (`DemandeFactures`) | gardée | une décision à prendre (Auto / Me demander), pas une information |
| Mise à jour de l'extension (`MajExtension`) | gardée | un geste à faire (installer) |
| Vente arrivée (`VenteArrivee`) | gardée | exception de Julien du 9 déc., porte le geste « Imprimer » |
| Comptes reliés (`AccueilComptesRelies`) | gardée | des choix à faire |
| Bulles de conseil | gardées | geste guidé, ancré à un bouton |
| Pilule « Annuler » (`PiluleAnnuler`) | gardée | un geste d'annulation, son toucher |
| Suivi du travail lancé (`SuiviTravail`) | gardé | SA série en cours, avec « Arrêter » |
| Base injoignable (`BaseInjoignable`) | gardée | un état de panne qui dure, pas un événement |
| Cartes en ligne (alertes de seuil, lecture ancienne, forme Vinted) | gardées | pas des pop-up : des cartes dans l'écran |

## Mesuré sur la vraie base (lecture seule, scalaires, 11 déc.)

**Lignes `email_track_*` par état :**

| transporteur | en route (transit) | au point relais (available) | livré (delivered) |
|---|---|---|---|
| Mondial Relay | 130 | 113 | — |
| « autre » | — | 81 | — |
| Chronopost | 38 | 26 | 31 |
| Vinted | — | 30 | — |
| Colissimo | — | — | 5 |

**Le sens des lignes :** 49 lignes « sortant » en route et 11 « sortant » livrées. Les autres lignes n'ont pas de sens.

**Les n° de transaction dans les e-mails :** aucune ligne `email_track` ne porte de n° de transaction en `meta`. La preuve
faible `email-tx` ne se déclenche donc jamais aujourd'hui. « À vérifier » restera rare.

**Les prises en charge lues chez le transporteur (`depart_*`) :**
- Chronopost : 26 lignes, dont 23 avec une heure de prise en charge.
- Mondial Relay : 37 lignes, dont 21 avec une heure de prise en charge.
- Les heures sont réelles : aucune n'est à minuit.
- La dernière prise en charge date du 5 déc.

**Les bordereaux :** 134 portent un n° de suivi.

**Les délais :**
- Du bordereau à la prise en charge chez le transporteur : 69 h en médiane (de 0,8 h à 141 h, sur 34 colis).
- Du bordereau au premier e-mail « sortant » du transporteur : 74 h en médiane (sur 30 colis).

**L'heure de lecture :** le champ `lu` d'un départ est la DERNIÈRE lecture (médiane : 185 h après la prise en charge). On
ne connaît donc pas le retard de la PREMIÈRE lecture.

⚠️ Si le relevé du transporteur lit une prise en charge plus de 48 h après les faits, l'île se tait pour ce colis.
Il sort quand même de « À envoyer ».

**Colissimo :** il n'a pas de lecture chez le transporteur. Seuls ses e-mails comptent.

## Inventaire des décisions automatiques

« Branchée » veut dire que la décision est dite dans l'île ET écrite dans le journal.

| décision | qui la prend | source de la preuve | état |
|---|---|---|---|
| Colis vu partir (sort de « À envoyer ») | app (Colis) | `depart_*` prise en charge · e-mail transporteur au n° exact · détail de la transaction · finalisée | **branchée** (colis_parti) |
| Colis « parti » sur une preuve faible | app | e-mail au n° de transaction seul | **branchée** (À vérifier) |
| Annonce Vinted masquée, vendue ailleurs | extension (`masquerAilleursTick`) | vente prouvée sur un autre site, par identité | **branchée** (annonce_masquee, journal serveur) |
| Annonce Vinted démasquée (vente annulée) | extension | vente annulée | **branchée** (annonce_demasquee) |
| eBay : quantité 0 ou fin d'annonce, vendue ailleurs | serveur (`retirer partout`) | vente prouvée ailleurs, même article | **branchée** (ebay_retrait) |
| Leboncoin mis en pause, vendue ailleurs | extension (`vrm_retraits_partout`) | même article prouvé | **branchée** (lbc_pause_auto) |
| N° réattribué (doublon réglé seul) | app (`doublonsAReattribuer`) | deux fiches présentes sous un N°, règle du 20 oct. | **branchée** (numero_reattribue, `vrm_numeros_journal`) |
| N° donné à une annonce qui n'en avait pas | app | annonce sans N° | à brancher (ce n'est pas une suppression) |
| N° repris par une republication | app (`repriseNumero`) | identité de l'annonce | à brancher |
| Vente prouvée (vendue) | app + extension | état de commande, `PAS_UNE_VENTE` | à brancher |
| Colis sorti de « À retirer » | app (`retraitPreuves`) | fin prouvée par une identité du colis | à brancher |
| Offre Vinted acceptée ou refusée seule | extension (`autoAccepterOffres`) | prix mini, seuil `refuse` | à brancher (le journal serveur a déjà le type) |
| Contre-offre eBay par paliers, baisse eBay, offre aux observateurs, remise en vente | serveur (`ebay-automatismes`) | plancher prix mini / achat + 10 % | à brancher |
| Baisse de prix par règle (Vinted) | extension (`regleBaisseTick`) | réglage par compte, plancher | à brancher |
| Republication programmée (mise en ligne) | extension | SON lancement de l'atelier | à brancher (c'est SA série, pas une décision seule) |
| Suppression d'une republication | extension | SON lancement | à brancher (c'est son geste, mais c'est une suppression : à dire ensuite) |
| E-mail rangé / en quarantaine | serveur (`email-inbound`) | adresse de réception prouvée | à brancher (le journal a déjà `emails_ranges`) |
| Facture envoyée seule (mode auto) | serveur | réglage « Envoyer seul » | à brancher (le journal a déjà les factures) |
| Bordereau généré / PDF récupéré | serveur + extension | vente prouvée | à brancher |
| Prix d'achat posé depuis le reçu | app (`prixAchatRecu`) | reçu relié par identité | à brancher |
| PDF de bordereau purgé après versement | serveur (`purge-bordereaux`) | vente versée | à brancher (c'est une suppression : à faire en premier) |
| eBay : fin d'annonce par l'agent (`terminerannonce`) | serveur (agent) | sur commande | à brancher |
| Modération Vinted (annonce masquée PAR Vinted) | Vinted | lu par l'extension | hors périmètre (ce n'est pas VRM) : à dire sous un autre titre |

## Décisions de Julien (11 déc.)

1. **« Annuler »** sur une annonce masquée sur Vinted : oui, par la voie habituelle (porte `peutAgir`, bouton éteint et
   raison dite sinon). Livré.
2. **Un seul réglage** : oui. Livré (le réglage par famille est retiré de la règle).
3. Reste ouvert : `annonce_masquee` dans le journal du serveur ne distingue pas un masquage automatique de SON clic.
   Tout ce qui arrive dans cette famille est dit.
4. À surveiller : « Mis à jour à » en île, au plus une fois par minute. S'il trouve ça trop présent, on rallonge le silence.

## Ce qui n'est pas vérifié

- **« Annuler » allumé** n'est vérifié qu'à l'audit (B4 : « Voir » et « Annuler » ; A15 : la commande `afficher` par la
  porte). Au banc, aucune extension n'est connectée : seul le cas ÉTEINT est joué (G). Le trajet complet (l'extension remet
  l'annonce en vue chez Vinted) n'est pas joué.
- Les colis ne sont publiés que si Ventes/Colis (`Comptabilite.jsx`) est monté (au banc, il l'est depuis Aujourd'hui ;
  sur les autres onglets, ce n'est pas mesuré). Si ce n'est pas le cas, la porte attend 60 s, puis parle sans les colis.
- Le journal du serveur est relu à chaque ouverture de l'app, puis au retour sur l'app, 10 min au plus souvent.
- Le mémo est écrit en local et dans le nuage. Un rechargement AVANT l'écriture dans le nuage pourrait redire une île. Ce
  n'est pas mesuré en production.
- `scripts/bancs/temps-reel.cjs` : 33 verts, 5 rouges, tous sur le rafraîchissement des listes (vente ou annonce neuve à
  l'écran sans recharger ; versions en panne). Ils ne touchent pas l'île. Ils n'ont pas été rejoués sur `main` pour
  prouver qu'ils y sont déjà rouges.
- Le pop-up des factures (`ecrireReglage`) envoie `vrm:profil-fiscal` avec ses données. Les écouteurs peuvent le prendre
  pour le profil fiscal. Ce n'est pas corrigé ici : à regarder.

## Preuves

- `node scripts/audit-decisions-expliquees.cjs` : 58 contrôles (code A1–A16, exécution B1–B6, règle C/D).
  - `--prouve` : chaque mutation doit être tuée. Mutations jouées :
    - île redite, île sans preuve, groupe sans détail, n° de suivi montré d'emblée ;
    - confirmation à risque convertie en île, autre pop-up (capté) hors de l'île, feuille revenue ;
    - « Annuler » sans la porte, « Annuler » éteint qui agit, « Annuler » sans sa raison, « Annuler » qui masque ;
    - et les 15 de la première version.
- Banc `scripts/bancs/decisions-expliquees.cjs`, à 390 tactile et 1512, en clair et en sombre :
  - entrée en 3 images, groupe, détail, appui long ;
  - retraits avec « Annuler » éteint, N°, à vérifier ;
  - mémo, rechargement, réglage éteint.
- Banc `ile-dynamique` : vert.
- Captures regardées : `ile-{390,1512}-{clair,sombre}-{entree-1,entree-2,entree-3,groupe,detail,suivi,annuler,seule}.png`.
- Audits verts : traduction, quoi-de-neuf, journal-vrm-plus, icônes, boutons, style-vintex, noir-sombre.
