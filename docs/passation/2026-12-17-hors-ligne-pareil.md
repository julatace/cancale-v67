# 17 déc. 2026 — hors ligne, la même app (lot hors-ligne-pareil)

Julien : « au lieu de mettre données injoignables, mets qu'on est simplement hors ligne et que les données seront réaffichées
lorsqu'on sera en ligne ; en attendant, les dernières informations captées » ; « je veux que ce soit exactement pareil,
simplement marqué qu'on est en mode hors ligne, avec un petit logo Wi-Fi barré, et c'est tout » ; « avec un bouton pour
recharger l'application, comme sur les applications classiques ».

## Fait (branche `claude/hors-ligne-17dec`)
- Plus de vue hors ligne à part (`VUE_HL_DEDIEE = false`) : Ma journée et les outils du colis restent les vrais écrans.
- UN badge flottant « Hors ligne » (icône `wifiOff`, Lucide) + « Recharger » (`GestesHorsLigneCoque`) ; plus de bandeau
  « hors ligne à froid » (PorteConfidentialite), plus de pastille « vu à hh:mm » ni « N changements en attente » hors ligne
  (la file et les gestes repartent seuls) ; un conflit de geste garde son bouton.
- La coque prend le hors ligne de la porte en plus du réseau mesuré (`useHorsLigneTout`).
- Base muette ⇒ `vrm:sonde-reseau` ⇒ la porte sonde : aucune réponse ET laissez-passer valide ⇒ mode hors ligne.
- Coupure de la base < 1 h : plus de carte (un repère caché `data-base-injoignable="courte"` reste) ; > 1 h : la carte longue.
- Photos : le service worker garde les photos vues (réseau d'abord, `vrm-hl-vues`, 400 au plus, vidée à la déconnexion).
- Banc `scripts/bancs/hors-ligne-pareil.cjs` (pas encore en CI) : vert à 390 et 1512 (P1 à P5).

## Suite du 17 déc. (agent) — lent n'est pas hors ligne, P3 et les photos
- **Lent ≠ hors ligne** (Julien a vu « part au retour du réseau » EN LIGNE) — `src/PorteConfidentialite.jsx` :
  chaque vérification a SON `AbortController` (avant, un seul pour tout l'effet : une fois coupé par le délai de 15 s,
  toutes les vérifications suivantes avortaient aussitôt et l'app restait « hors ligne ») ; un délai à NOUS (`lent`,
  15 s pour la vérification, 8 s pour la sonde) ne fait plus basculer : seule une erreur du réseau le fait. Banc P5 :
  serveur qui répond en 20 s ⇒ jamais de badge. Avant (porte de 2fa84365) : P5 rouge ; mutation (les trois gardes `lent` retirées) :
  P5 rouge.
- ⚠️ La pastille « N changements en attente · part au retour du réseau » vue en ligne vient d'`EnAttenteEnvoi`
  (src/App.jsx) : la sauvegarde a échoué avec une raison « ne répond pas / connexion » (`_syncInfo.raison`), PAS de la
  détection hors ligne. Son libellé est le chantier d'une autre session (file d'envoi) : rien n'y a été touché ici.
- **P3 rouge à cause du banc, pas de l'app** : le crochet commun `scripts/bancs/_porte-banc.cjs` répondait
  `{ok:true, uid}` à `/api/compte?mode=confidentialite` même quand la requête n'atteignait AUCUN serveur (réseau coupé,
  route avortée) — la sonde ne pouvait jamais voir la panne. Il laisse désormais l'erreur du réseau passer (il ne
  remplace qu'un serveur qui a RÉPONDU sans trancher).
- **Photos à 1512** : l'app les garde bien ; le banc servait une forme fausse (`photo` en texte au lieu de
  `{ id, url }`, la forme du dressing) et quittait Annonces avant que la liste soit à l'écran (photos jamais vues en
  ligne). Le « vrai Aujourd'hui » à l'ordinateur est la mise en page du jour (`data-espace="journee"`, sans
  `data-v2-ecran`) : le banc la reconnaît (jamais l'ouverture instantanée).

## Pas encore fait — mesuré par le banc
1. **Les vrais écrans hors ligne n'ont pas toutes leurs données** : 15 s après l'ouverture hors ligne, Aujourd'hui montre
   « À expédier 1 » mais « Vendu cette semaine » vide, « En ligne — », « À retirer — » ; Annonces (1512) « VRM n'a pas pu lire
   tes annonces ». Chaque lecture doit rendre sa copie de l'appareil hors ligne (`lireAvecCopie`/`lireFamilleAvecCopie`,
   src/copieLignes.js, `horsLigne` passé) — à faire lecture par lecture, sans jamais présenter « pas su » comme « rien ».
2. Les anciens bancs des vues hors ligne (hors-ligne, hors-ligne-froid, codes-hors-ligne, gestes-hors-ligne, hors-reseau,
   stock-hors-reseau — aucun en CI) jugent des vues retirées : à réécrire sur le badge.

## Revue du 17 déc. (coordinateur) — deux corrections
- **« Vu à 17:14 » à moitié sous les pastilles d'Annonces (390)** : la mention de la copie (`src/CopieEcran.jsx`) cherche sa
  ligne en tenant compte de l'écran qui la porte (`.vrm-main`, pas seulement la copie) et se RE-VÉRIFIE sur son vrai
  rectangle (avant la première image, puis à chaque changement de taille) : si elle couvre quelque chose, autre ligne, sinon
  en bas. HORS LIGNE elle ne se dessine plus : le badge est le seul signe (Julien : « et c'est tout ») ; l'heure des
  dernières informations captées est dans son « pourquoi » (`title`/nom accessible, `horsligne.badge.vuA`, 5 langues).
- **Aujourd'hui en squelette sans fin (connexion morte)** : avec un instantané, l'écran vrai attendait jusqu'à 20 s
  (`PLAFOND_INSTANTANE_MS`). Hors ligne, la coque passe le plafond court (`PLAFOND_ATTENTE_MS`, 2,5 s ; un changement en
  cours d'attente relance le plafond) : l'écran vrai s'ouvre avec la copie de l'appareil, « — » là où il n'y en a pas.
- Banc : P6 (aucun squelette 5 s après le passage hors ligne, 390 et 1512) et le recouvrement de la mention (rectangles
  comparés toutes les 120 ms) — rouges sur 7e2e644aa3, verts après ; mutation (plafond court retiré) : P6 rouge.
