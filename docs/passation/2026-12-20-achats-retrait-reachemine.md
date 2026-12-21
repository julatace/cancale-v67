# 20 déc. — Achats : colis réacheminé, geste du comptoir, transporteur, lots

Julien (captures, achat Vinted) : « j'ai 3 × 1 case pour le même colis, et ça ne met pas le bon endroit ni le bon code de
retrait » ; « on ne doit pas avoir transporteur inconnu » ; Finalisés : « Lot de 4 · 0 € récupérés · 0/4 », « Lot · 0 € récupérés · 0/0 ».

Le cas : colis Shop2Shop by Chronopost annoncé par Vinted dans une CONSIGNE (casier), puis e-mail Chronopost du lendemain,
MÊME n° de suivi : réacheminé à l'AGENCE Chronopost, QR « à l'accueil de l'agence ». VRM montrait le QR avec « Présente ce QR
au comptoir », plusieurs cartes, une « arrivée sans code ».

## Ce qui est corrigé

1. **Serveur — le code de l'ancien point ne passe plus sur le nouveau** (`api/_lib/rappel-colis.js`
   `completerParLignePrecedente`) : un e-mail plus récent qui nomme un AUTRE point (deux codes postaux lus, différents :
   `pointDifferent`) ne reprend ni le code, ni le QR, ni le drapeau consigne, ni les horaires, ni la date limite de la ligne
   d'avant ; il garde `ancienLieu` (+ `ancienLieuAt`) pour le dire ; un rappel du nouveau point garde cette trace. Avant, le
   QR et le code de la consigne passaient sous l'adresse de l'agence. `api/email-inbound.js` range `ancienLieu`.
   `api/_lib/etat-colis-email.js` : un sujet « réacheminé » dont le corps dit le colis DISPONIBLE au nouveau point est
   « disponible » (pas « en transit »). Audit `audit-rappels-colis` (+4 contrôles, mutation `reachemine-garde-ancien-qr`).
2. **La carte dit le réacheminement** (`src/ecrans/Comptabilite.jsx` `reacheminementCarte`) : « Réacheminé · était à
   <nom de l'ancien point> » (`av3.reach`, 5 langues), depuis `ancienLieu`, sinon depuis le point de SA commande
   (conversation ou point lu sur l'expédition) quand l'e-mail est PLUS RÉCENT et que les codes postaux diffèrent. Réacheminé ⇒
   le code montré est celui de l'e-mail de CE n° (jamais celui de la conversation, qui parle de l'ancien point). Une ligne
   rangée AVANT la règle du serveur qui porte le drapeau « consigne » sur un point qui n'en est pas une : code et QR cachés,
   « Code du nouveau point pas reçu : ouvre l'e-mail du transporteur ».
3. **Le geste dit le bon endroit** : comptoir (`src/natif/Guichet.jsx`) et feuille QR (`openQrView`) — consigne ⇒ l'écran
   du casier (« Tape le code… », « Scanne ce QR… », sans code « Code de la consigne pas reçu… ») ; agence (nom lu
   « agence ») ⇒ « À l'accueil de l'agence, avec ta pièce d'identité » ; sinon neutre (« Présente ce code »). Plus jamais
   « comptoir » pour un casier ni pour une agence. La sorte vient de ce qui est lu pour CE colis (`sorteRetrait`).
4. **Le point sans conversation** : le point LU par l'extension sur l'expédition de SA commande (`harvest_{uid}_suivi_{tx}` :
   `relaisNom`, rue, CP, ville, `relaisSorte`) nomme la carte ; sinon le point NOMMÉ par le transporteur de SON n° quand il le
   dit disponible (« Tabac du Banc »). Avant : « Point relais inconnu ».
5. **Transporteur** : `transporteursVinted` (codes lus sur le trajet de CETTE commande) compte quand Vinted n'en nomme
   qu'UN. La rangée n'écrit plus jamais « Transporteur inconnu » : transporteur lu (logo + nom) puis point ; rien de lu ⇒ pas
   de ligne. Prix pas lu ⇒ « — ». Même disposition à l'ordinateur (vue Photos) qu'au téléphone.
6. **Lots** : « 2/4 vendus · 160 € » (l'argent seulement s'il y a des ventes, « au moins » si un montant manque),
   « 4 articles à relier » quand aucun article n'est relié, « Articles à relier » sans nombre, « — · ventes pas encore
   lues » ; jamais « 0 € récupérés », jamais « 0/0 ».

## Suite (20 déc. soir) — le cas de Julien rejoué : un n°, un réacheminement, trois e-mails

7. **La ligne la plus récente fait foi quand deux lignes du même n° nomment deux points** (`fusionLignesMemeSuivi`,
   `src/ecrans/Comptabilite.jsx`) : deux codes postaux lus, différents ⇒ le lieu, le code, le second code, le QR, le drapeau
   « consigne », la limite et les horaires viennent de l'e-mail le PLUS RÉCENT ; l'ancien ne comble rien et devient
   `ancienLieu` (« Réacheminé · était à … »). Avant : l'e-mail de Vinted (consigne, `consigne: true`) et celui de Chronopost
   (agence, QR) du même n° se fondaient en « agence + drapeau consigne » ⇒ « Scanne ce QR à l'écran de la consigne » à
   l'agence, ou, si l'e-mail de la consigne portait un code, la carte entière restait à la consigne avec son code (le score
   « code » battait le QR). Sans date des deux côtés : la règle d'avant.
8. **La transaction de l'e-mail de Vinted est gardée à la fusion** (`transaction`, rangée par `api/email-inbound.js`
   `txDuTexteEmail`, lue par `achatDuColis`) : c'est elle qui relie l'e-mail Chronopost du même n° à SA commande quand
   l'extension n'a pas encore relevé le n° sur la commande (une identité, §5). Une seule, jamais deux. Sans elle (aucune
   identité), deux cartes restent la règle (« Doublon possible ») — observé avec `CAS=sanstx`.
9. **Le transporteur lu sur le détail de SA commande** (`entreeSuiviAchat`) entre dans `transporteur` des cartes vues par Vinted
   (et « à vérifier ») par la règle commune `transporteurColis` : les rangées Chronopost voisines ont toutes le logo.
10. **Titre** : « Veste – Taille 38 » ⇒ « Veste · 38 » (le tiret long part avec la taille, `titreTaille`), « · 38 » jamais seul en
   début de ligne à 390 (`titreTailleColle`).

Banc : J1–J7 et K1–K7 (le cas de Julien deux fois : 1 carte, l'agence, « était à » la consigne, geste de l'agence, le QR
EXACT du dernier e-mail, le code de la consigne nulle part, SA commande ; K = l'e-mail de la consigne porte un code), R10
(logos), R11 (titres). Sur le code d'avant (`d9acecb644`) : 15 rouges (J4, J5, K2–K6, R10 au téléphone) ; mutation (branche
« réacheminé » coupée) ⇒ 14 rouges (J4, J5, K2–K6, aux deux tailles).

## Suite (20 déc., nuit) — en route, fantômes, date limite, retourné

11. **Où va un achat payé ou en route** (Julien, capture de la Liste : « en route, mais il y a pas le transporteur ni l'endroit
    où il va arriver »). POURQUOI C'ÉTAIT VIDE : la colonne « Point relais » de la Liste (`RangeeTableau`, et le tableau
    `AchatsTableau`) ne lisait que `l.point`, posé SEULEMENT par l'e-mail ou la conversation d'ARRIVÉE (`_lieu`) ; le point de
    SA commande (`l.destination`, `src/destinationAchat.js`, 19 déc.) n'y arrivait jamais — et quand rien n'était lu, la case
    restait muette. Maintenant une règle (`ouVaAchat`, `src/natif/ecrans/AchatsV3.jsx`) pour la rangée Photos et la rangée
    Liste : le point d'arrivée, sinon la destination de SA commande, avec sa sorte LUE (« consigne », « point relais ») ou
    « À domicile » ; rien de lu ⇒ « — · Détail pas encore lu : ouvre la commande sur Vinted une fois » (ou « Point pas encore
    dit par Vinted » quand le transporteur est lu). La sorte n'est jamais devinée du nom (`sorteDite`).
    ⚠️ Sur sa base, si la case reste « — » : la ligne `harvest_{uid}_suivi_{tx}` n'a pas de `relaisNom` — l'extension lit le
    point par `lirePointCommande` seulement quand elle connaît l'identifiant de SA commande (`commandeDeTx` ; diag
    `suivi_relais_commande_inconnue`) et dans son budget « suivi ». À mesurer en lecture seule (pas fait ici).
12. **Fantômes** (« Locker Intermarché · QR code pas reçu », « parti depuis au moins 3 mois », « je veux jamais que ça
    existe ») : dans `pickupUnion`, un achat « au point » d'après la liste Vinted SANS n° de suivi, SANS code, SANS QR
    (`sansIdentiteColis`) ne fait plus AUCUNE carte (ni « à vérifier », ni « en double ») ; les « en cours de vérification »
    (`aConfirmer`, par construction sans code ni n°) non plus. Ils vont dans `fantomes` : jamais comptés, et leur achat reste
    « à vérifier » (`txAVerifier`), jamais « À retirer ». Ce que la règle a trouvé pour le cas des 3 mois : sans n° ni code, la
    seule « preuve » était la phrase de la liste Vinted, jamais relue (« Au point depuis plus que la garde · à vérifier ») —
    aucune autre identité ne pouvait le dire fini ; ce n'était donc pas un colis, c'était un lieu.
13. **Date limite** (« la vraie date limite … disponible jusqu'au tel jour … un petit rond de vert à rouge ») : sur chaque
    rangée à retirer, l'anneau ne se pose QUE pour une date LUE (`echeanceColis` source `lue`), teinté du vert (garde entière)
    au rouge (dernier jour) — `AnneauDelai` `teinte` —, avec « Disponible jusqu'au 23 déc. » ; date estimée ou absente ⇒ ni
    anneau ni date, « Date limite pas sue ». ⚠️ Écart assumé au §7 (rouge = doublons de N° seulement, pas d'orange) : c'est
    SA demande explicite du 20 déc. ; limité à cet anneau.
14. **Coché « Retiré » mais retourné** (« les colis marqués retirés, regarde leur statut … retournés ou pas ») : la coche
    sortait la ligne AVANT le contrôle du transporteur (`isColisEnAttente`) ; maintenant un colis coché dont le transporteur
    (même lecture qu'avant, `transp_*`, aucun hôte neuf — Mondial Relay compris) dit « retour à l'expéditeur » passe dans les
    repartis, sort des « retirés » gris (`attente`, `attenteMail`) et son achat dit « Renvoyé à l'expéditeur · {date} »
    (`txRepartisAt`, `retourneAt`).

Banc (mêmes vues) : E×4 (Photos), EL×4 (Liste, 1512), G×2 (fantômes), D1/D2 (date), T1/T2 (retourné). Sur le dist d'avant
ces lots : 22 rouges (E, EL, G, D1, D2, T2 ; T1 déjà vert).

## Preuves

- Banc `scripts/bancs/achats-retrait-reachemine.cjs` (R1–R9, 390 tactile sombre et 1512 sombre) : 24/24 vert ; sur le
  code d'avant (`770748bb53`, `git checkout -- src api` + `vite build`) 12 rouges (R3, R4, R6, R7, R8, R9 aux deux tailles) ;
  mutation (réacheminement muet, agence non reconnue, lot « 0/4 ») ⇒ R3, R4, R6 rouges.
- `lots-achetes` (texte de la rangée mis à jour) 75/75.

## Ce qui reste — à lire avant de toucher

- **« 3 cartes » du cas réel** (voir « Suite » : la transaction de l'e-mail de Vinted relie maintenant le n° à SA commande) : avec n° de suivi capté sur SA commande, le banc donne UNE carte (déjà vrai avant). Si
  l'extension n'a pas relevé le n° de cette commande (`harvest_{uid}_suivi_{tx}.suivi` vide, ni `suivisVinted`), aucune
  identité ne relie la commande à l'e-mail Chronopost : deux cartes (« Colis Chronopost » à l'agence, la commande « code pas
  lu » à vérifier) — c'est la règle (§5, jamais par ressemblance). À vérifier en lecture seule sur sa base : la ligne
  `harvest_*_suivi_<tx>` de cet achat.
- `rangees-articles` B1 (390) et `audit-logique-ecrans` sont rouges AUSSI sur le code d'avant (pas de ce lot).
- `audit-rappels-colis --prouve` : la mutation `rappel-2e-ligne` a une ancre périmée, déjà sur le code d'avant.

## 15. Revue du 21 déc. : « le plus pressé » et « Retiré »

- La tête d'« À retirer » (`TeteRetraits`, `src/natif/ecrans/AchatsV3.jsx`) prenait aussi une date limite ESTIMÉE (garde du
  transporteur) : « Le plus pressé : Banc-Est · dans 3 j » au-dessus d'une carte « Date limite pas sue ». Elle ne lit plus que
  `echeanceColis(...).source === 'lue'` ; aucune lue ⇒ « Date limite pas sue », sans point. `data-achats-tete-limite` = lue | pas-sue.
- La tournée de Ma journée (`src/Tournee.jsx`) lit déjà seulement des dates lues : `prochaineLimite` (`src/relaisColis.js`) vient de
  `c.jours`, posé par `etatRetrait` qui ne rend `jours` que pour une limite lue (sinon `age`/`garde`, jamais affichés).
- « Retiré » (ordinateur) : 999 px mesuré (capsule) ⇒ tuile de la famille d'Achats (#2331), rayon 12, surface de carte, filet.
- Banc : H1, H2 (tête), B1 (bouton, styles calculés) ; cas `CAS=sanslimite`. Rouges sur le dist d'avant : H1, H2, B1 (rayon 999).
