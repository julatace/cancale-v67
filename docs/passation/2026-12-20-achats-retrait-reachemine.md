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

Banc : J1–J7 (le cas de Julien : 1 carte, l'agence, « était à » la consigne, geste de l'agence, le QR EXACT du dernier
e-mail, le code de la consigne nulle part, SA commande) et R10 (logos). Sur le code d'avant (`6a3c1168e5^`) : J3, J4, J5 et
R10 rouges ; mutation (branche « réacheminé » coupée) ⇒ J4, J5 rouges.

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
