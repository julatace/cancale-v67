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

## Ce qui est livré

- **La feuille « VRM a décidé »** (`src/decisions/FeuilleDecisions.jsx`, sur le dialogue v4 `src/natif/V4Dialogue.jsx`,
  avec le robot). Elle passe par un portail et porte `FermeAuRetour` et Échap. Une ligne par décision : photo, N°, titre
  court, CE QUE VRM A FAIT, POURQUOI (la preuve), puis un geste « Voir » ou « Pas parti ? » qui ouvre la vente ou
  l'article dans la fiche globale. Ce geste n'écrit rien, n'ouvre aucun geste de dépôt et ne demande aucune
  confirmation. Le seul bouton plein est « OK ».
- **Les groupes**, dans cet ordre : Partis · Ailleurs (retraits) · N° changés · À vérifier.
  - Le titre dit la famille quand il n'y en a qu'une (« 3 colis partis »), sinon « Ce que VRM a fait seul ».
- **Les règles** (`src/decisions/regle.js`, pur) :
  - seulement un geste FAIT (`resultat: 'ok'`) d'une famille branchée ;
  - seulement s'il est daté et de moins de 48 h : au-delà, rien n'est dit, même au démarrage ;
  - jamais deux fois : le mémo `vrm_decisions_vues` est synchronisé (`SYNC_KEYS`) et indexé par IDENTITÉ
    (`colis:{tx}:p|v`, `num:{item}:{num}`, `type:site:id:at`) ;
  - un mémo illisible fait taire la feuille ;
  - un colis dit « parti » ne revient jamais « à vérifier ».
- **La porte** (`src/decisions/DecisionsPorte.jsx`) est chargée à la demande, dans AppCoeur. Elle a les mêmes conditions
  `pret` et `silence` que le pop-up des factures.
  - Elle attend que toutes ses sources aient répondu (ou échoué) avant de parler : le journal du serveur, les pauses
    Leboncoin et la 1re publication de Colis (ou 60 s).
  - Elle attend 2,5 s de calme.
  - Elle ne s'ouvre jamais par-dessus une autre feuille.
  - Rien n'est ajouté au démarrage : la porte, la feuille et les règles sont des morceaux séparés.
- **Les colis partis** (`src/colisPartis/regle.js`) suivent LA règle du départ, `raisonDepartVente`
  (`api/_lib/depart-vente.js`). Ventes/Colis (`Comptabilite.jsx`) la calcule déjà et publie maintenant la liste
  (`publierDepartsConstates`), et la porte la consomme. Ce sont les mêmes preuves que celles qui retirent la vente de
  « À envoyer ».
  - **Preuves sûres** ⇒ « Partis » :
    - `transporteur` : la prise en charge lue (`depart_*`, `priseAt`), affichée « Suivi Chronopost · déposé à 13 h 52 » ;
    - `email` : l'e-mail du transporteur pour le n° EXACT de SON bordereau, affiché « E-mail Mondial Relay · en route » ou « E-mail de dépôt … » ;
    - `vinted` : le détail de SA transaction côté vendeur, 300/310/350/400/600, affiché « Vinted : déposé » ;
    - `finalisee`.
  - **Preuve faible** ⇒ « À vérifier » : `email-tx`, un e-mail qui porte seulement le n° de transaction.
  - **Exclus**, parce que ce sont SES gestes : `colis-fait`, `expedie-main`, `panneau`.
  - Le n° de suivi est caché et se montre quand on touche la ligne.
- **Le journal « Ce que VRM a fait »** (Réglages) montre aussi `colis_parti`, `colis_a_verifier` et `lbc_pause_auto`, avec
  un filtre « Colis ». Tout ce que dit la feuille est dans le journal.
- **Le réglage** est dans Réglages → Notifications : « Me dire ce que VRM décide », allumé par défaut
  (`vrm_decisions_pop` = `{ actif, familles }`). Les familles (colis, retraits, numéros) sont prévues dans la règle,
  mais il n'y a qu'un interrupteur à l'écran.
- Il y a une ligne dans « Quoi de neuf » (`vrm-a-decide`) et la feuille est traduite dans les 5 langues (`src/i18n/langues/*/decisions.js`).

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

⚠️ Si le relevé du transporteur lit une prise en charge plus de 48 h après les faits, la feuille se tait pour ce colis.
Il sort quand même de « À envoyer ».

**Colissimo :** il n'a pas de lecture chez le transporteur. Seuls ses e-mails comptent.

## Inventaire des décisions automatiques

« Branchée » veut dire que la décision est dans la feuille ET dans le journal.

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

## Ce qui reste à décider (Julien)

1. **« Annuler »** n'est PAS proposé : seul « Voir » l'est. La masquée Vinted est réversible (démasquer), le N° aussi (en
   théorie, mais il est déjà écrit sur le carton). Faut-il un « Annuler » sur la feuille pour la masquée ?
2. **Un interrupteur ou trois ?** La règle sait éteindre par famille (colis, retraits, numéros). L'écran n'en montre qu'un.
3. **`annonce_masquee` dans le journal du serveur ne distingue pas** un masquage automatique de SON clic. Aujourd'hui,
   tout ce qui arrive dans cette famille est dit.

## Ce qui n'est pas vérifié

- Les colis ne sont publiés que si Ventes/Colis (`Comptabilite.jsx`) est monté (au banc, il l'est depuis Aujourd'hui ;
  sur les autres onglets, ce n'est pas mesuré). Si ce n'est pas le cas, la porte attend 60 s, puis parle sans les colis.
- Le journal du serveur est relu à chaque ouverture de l'app, puis au retour sur l'app, 10 min au plus souvent.
- Le mémo est écrit en local et dans le nuage. Un rechargement AVANT l'écriture dans le nuage pourrait redire la feuille :
  le banc le montrait quand son faux serveur oubliait les écritures. Ce n'est pas mesuré en production.
- Le pop-up des factures (`ecrireReglage`) envoie `vrm:profil-fiscal` avec ses données. Les écouteurs peuvent le prendre
  pour le profil fiscal. Ce n'est pas corrigé ici (ce n'est pas ce lot) : à regarder.

## Preuves

- `node scripts/audit-decisions-expliquees.cjs` : 47 contrôles.
  - `--prouve` : 15/15 mutations tuées (pop-up sur une absence, redit, dépôt ancien annoncé, preuve faible comptée
    « parti », décision de suppression sans pop-up, réglage, mémo illisible, démarrage…).
- Banc `scripts/bancs/decisions-expliquees.cjs` : 74 verts, à 390 tactile et 1512, en clair et en sombre.
  - Données inventées, servies par le vrai chemin : Colis publie, la porte lit le journal, les pauses et les N°.
  - Captures regardées.
- Les audits sont verts : traduction, quoi-de-neuf, journal-vrm-plus, confiance, comptes-securite, icônes, boutons,
  style-vintex, fonctions-api, coherence, vocabulaire-article.
