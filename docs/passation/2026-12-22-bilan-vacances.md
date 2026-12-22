# 22 déc. — Bilan du mois partageable, « Tout en pause », import .json (branche `claude/bilan-vacances-22dec`)

Demande (conversation B) : bilan du mois par client, partageable ; mode vacances qui met tout en pause ; import
d'annonces depuis un autre outil (CSV/JSON) ; notifications utiles seulement, au choix. Le fichier
`2026-12-22-conversation-B-video.md` cité dans la consigne n'existait pas dans le dépôt : parti de l'existant.

## 1. « Mon mois avec VRM » (bilan du mois, partageable)
- Où : Argent → Statistiques → Mes chiffres, période « Mois » : le rond « Partager mon mois » (`data-svd-partager`)
  ouvre la feuille `src/natif/BilanPartage.jsx` (« Ce mois » / « Mois dernier »).
- Règle pure `src/bilanMoisPartage.js`, **aucun chiffre neuf** :
  ventes et vendu = `resume` de src/statsVendeur.js (les mêmes que Mes chiffres) ; « grâce aux favoris » =
  `ventesApresFavoris` (même annonce vendue ≤ 14 j après SON message, par identité) ; temps gagné = la table des
  durées de référence de `src/accueil/tempsGagne.js` (par vente : bordereau, N°, URSSAF, suivi = 230 s ; message
  favori 60 s ; republication 270 s ; baisse 50 s, ces deux-là lues dans le journal de l'extension). Arrondi VERS LE
  BAS (5 min sous l'heure, la demi-heure au-delà), « Estimation » écrit ; une source pas lue ⇒ « au moins » (comptée 0,
  nommée sous « Pourquoi ? ») ; ventes pas sues ⇒ « — ».
- L'image (canvas 1080×1350) est dessinée depuis `lignesImage` SEULEMENT : le mois, des nombres, « vrm.center ».
  Ni pseudo, ni titre, ni compte, ni N°. « Montrer les montants » (allumé par défaut, rangé sur l'appareil) décoché ⇒
  aucune somme. Partage natif (`navigator.share` avec le fichier) sinon téléchargement ; « Copier le texte ».
- Preuves : `scripts/audit-bilan-partage.cjs` (exécute la règle avec ses vrais propriétaires ; `--prouve` 6/6
  mutations rouges ; rouge sur main : le module n'existe pas) ; banc `scripts/bancs/bilan-partage.cjs` (P : 390
  sombre/clair, 1512).

### 1 bis. Une fois par mois, dans l'app (reprise du 22 déc., consigne : « une fois par mois, dans l'app »)
- Du 1er au 10 du mois, Aujourd'hui montre UNE rangée « Ton mois de {mois} avec VRM » (`src/natif/RappelBilanMois.jsx`,
  passée par la prop `suggestion` d'Aujourd'hui : tout en bas, son arrivée ne pousse rien ; chargée seulement du 1er au 10).
  Règle pure `bilanAProposer` (src/bilanMoisPartage.js) : proposée tant qu'il ne l'a pas ouverte (`vrm_bilan_mois_vu` =
  'AAAA-MM', sur CET appareil), plus rien après le 10 — jamais une carte qui insiste (§2.10).
- Son toucher pose une demande (`vrm_bilan_mois_ouvrir`, valable 10 min : `demandeValide`) et mène à Statistiques
  (`dashboard`) ; Stats.jsx ouvre Mes chiffres, qui se met sur « Mois » et ouvre la feuille sur le MOIS DERNIER
  (`quelInitial`). Aucun chiffre neuf : ce sont ceux du §1 (temps = estimation dite, avec sa méthode sous « Pourquoi ? »).
- Limite : à l'ordinateur, la prop `suggestion` ne s'affiche que dans la colonne du bas (avec l'avis / le parrainage).
- Preuves : `audit-bilan-partage.cjs` 31 verts, `--prouve` 8/8 (dont `rappelInsiste`, `demandeVieille`) ; rouge sur origin/main.

## 2. Mode vacances « Tout en pause »
- Un interrupteur en tête de Réglages → Mode vacances (`InterrupteurVacances`, src/vacances/PauseVacances.jsx) ;
  une ligne « Mode vacances : rien d'automatique ne part · Reprendre » en haut de chaque écran (sauf Aujourd'hui, où
  « Tout arrêter » le dit déjà) — chargée seulement en pause (`PorteBandeauVacances`, App.jsx).
- Règle `src/pauseVacances.js` : c'est le « Tout arrêter » existant (`vinted_discretion.tout`) + un MOTIF
  `vacances` posé à la même heure. **Aucune version d'extension** : l'extension lit déjà `tout`
  (`toutArreteDepuis` → `compterActionUn` : plus aucun geste automatique, tous comptes : favoris, offres auto
  Vinted/Leboncoin/Vestiaire, baisses, republications et publications programmées).
- Serveur : le passage horaire des automatismes eBay (`passageAutomatismesEbay`) saute un vendeur en pause, et aussi
  quand le réglage est illisible (« pas su » ≠ « en marche »). « Lancer maintenant » (son clic) n'est pas bloqué.
- Les annonces ne sont jamais touchées (aucun masquage, aucun mode vacances de site envoyé seul).
- Limite connue : une reprise faite depuis la carte du logo de l'extension n'écrit que l'état local de l'extension ;
  la ligne de l'app et le serveur eBay restent en pause jusqu'à « Reprendre » dans l'app (prudent : jamais l'inverse).
- Preuves : `scripts/audit-pause-vacances.cjs` (exécute la règle ET le vrai passage eBay ; 5/5 mutations rouges) ;
  banc `bilan-partage.cjs` section V.

## 2 bis. Le départ et le retour des vacances (précision de Julien relayée le 22 déc.) — **[ext] 5.751.0**
Ce qui existait (9 déc., `2026-12-09-mode-vacances.md`) et reste : Vinted = mode vacances NATIF du compte (file,
`mettreVacancesVinted`) ; Leboncoin = chaque annonce en pause et seules celles-là reprises (`vacancesLbcTick`) ; eBay =
délai d'envoi allongé puis remis ; Vestiaire = à faire à la main (aucun chemin), dit. Rien n'est supprimé.
Ajouté :
- **Le départ pose « Tout en pause » (motif vacances)** : offres auto, baisses, favoris, publications programmées, agent
  (l'IA ne négocie pas). Le retour ne lève QUE cette pause-là (un « Tout arrêter » posé à part reste).
  La pause/reprise Leboncoin DES VACANCES (`vacancesLbcTickUn` → `retraitLbcAuto(…, { vacances: true })`) passe cet
  arrêt-là (sinon le départ bloquait sa propre mise en pause) ; toute autre pause Leboncoin reste arrêtée.
- **Réponse d'absence, Vinted, UNE fois par conversation** (`absenceTick`, extension 5.751.0, capacité `absencevacances`) :
  sa case « Répondre une fois aux acheteurs » (allumée par défaut) ; le texte est RANGÉ par l'app au départ
  (`texteAbsence` : SON message, sinon `vacp.absence.defaut` dans SA langue VRM — la langue de l'acheteur suivra le
  réglage « S'adapter à la langue de l'acheteur » de `claude/ia-reponses-22dec` quand il existera ; non branché ici).
  Premier passage du séjour : les conversations sont NOTÉES sans réponse ; ensuite un acheteur qui écrit reçoit le texte
  tel quel, la mémoire « répondu » écrite AVANT l'envoi (jamais deux). Seule exception à l'arrêt, et seulement si l'arrêt
  en cours EST celui des vacances (même heure que `vinted_discretion.vacances`) ; captcha, pause Vinted, compte de
  l'onglet, plafonds inchangés. Leboncoin, eBay, Vestiaire : pas de chemin de réponse automatique ⇒ dit sous le groupe.
- **Retour seul le jour choisi** (sa case, éteinte par défaut) : `PorteRetourVacances` (App.jsx) monte l'écran en
  `auto`, invisible, le jour `au` à l'ouverture de VRM, et fait le MÊME retour que son toucher, une fois. Limite : il faut
  que VRM soit ouvert (et l'extension pour Vinted) — rien ne tourne côté serveur.
- **Bilan du retour** : « Annonces remises en ligne » (Leboncoin `reprises` + eBay `remis` ; « au moins » si un compte
  n'est pas relu, « — » si rien), « Comptes Vinted rouverts », « Messages en attente » (non lus arrivés pendant
  l'absence ; lecture ratée ⇒ « — »).
- Preuves : `scripts/audit-absence-vacances.cjs` (vrai `absenceTick` dans le vm + règles de l'app) 28 verts, `--prouve`
  12/12 ; rouge sur origin/main (fonction absente). Audits voisins verts : mode-vacances 54, agent-vrm 32, discrétion 83,
  moteur-offres 39, coherence, extension-zip, actions-app, agir-si-connecte, traduction.
- **Relancer mes favoris au retour** (ajout de Julien relayé le 22 déc. ; SA case dans la feuille, ÉTEINTE par défaut ;
  SON texte, par défaut `vacp.relance.defaut` « Je suis de retour ! Ton favori est toujours dispo, je peux te faire un prix »
  dans SA langue VRM). Au retour, une fois « Tout en pause » levé et la porte `peutAgir` ouverte pour CE compte, l'app dépose
  UNE commande `favoris` de la file existante par compte Vinted du séjour (`relancesAFaire`, noté dans `sejour.relance` :
  jamais deux fois ; fenêtre 3 jours après le retour, jamais une relance surprise). Tout le reste est la file des favoris
  telle qu'elle est : requêtes de la page comme Vintex, SES cadences et plafonds, captcha ⇒ arrêt, compte de l'onglet,
  jamais deux fois le même article + acheteur (registre), SA liste d'exclusion, conversations existantes sautées, l'offre
  de SES réglages favoris remontée au plancher (aucun réglage réécrit : pas de `taux` envoyé) ; le robot et l'écran Favoris
  disent ce qui est parti. Bilan : « Favoris relancés (comptes) ». `PorteRetourVacances` reste montée tant qu'une relance
  est à déposer (VRM ouvert).
  Limites dites : (1) « une fois par personne et par article » = le registre de la file ; un acheteur DÉJÀ contacté avant
  les vacances n'est pas relancé (la règle « jamais deux fois » n'est pas levée sans sa décision) — la relance touche les
  favoris arrivés pendant l'absence (l'envoi auto des favoris était en pause). (2) « Acheteurs à éviter (litige, annulation,
  note < 4) » : aucune liste automatique n'existe dans VRM ; c'est SA liste d'exclusion qui s'applique. (3) Offre
  facultative = celle de ses réglages favoris, où « aucune offre » existe (`offreMode: 'aucune'`) ; une offre est toujours
  remontée au plancher (prix mini, sinon achat + 10 %) ; aucun réglage réécrit par la relance (pas de `taux` envoyé).
  (4) eBay : pas d'envoi groupé au retour ; son automatisme « offre aux observateurs » (s'il l'a allumé) reprend seul quand
  la pause se lève. Pendant l'absence, eBay n'a pas de mode « absent » dans l'API publique : VRM garde le délai d'envoi
  allongé (9 déc.). Vinted : mode vacances natif (le masquage de repli n'est pas branché : le natif existe chez Vinted).
- Audit `audit-absence-vacances` : 40 verts, `--prouve` 20/20 (dont relance : défaut, une fois, pause, fenêtre, porte, taux).
- Version : 5.751.0 choisie pour ne pas croiser d'autres lots en vol (main sert 5.747.0) ; le train peut la renuméroter.

## 3. Import .json d'un autre outil
- L'existant (Paramètres → Importer, CSV/XLSX, aperçu, correspondance des colonnes, identité, N° jamais
  réattribués, « Annuler cet import ») lit maintenant un `.json` : `lireJson` (src/importAchats.js) rend les mêmes
  lignes qu'un tableur (tableau d'objets, ou le premier tableau d'objets d'un objet ; imbriqué ⇒ « parent.clé »).
- Preuves : `scripts/audit-import-json.cjs` (5/5 mutations rouges) ; les autres audits d'import restent verts.

### 3 bis. Annonces ET ventes (reprise du 22 déc.)
L'écran Importer a deux modes, « Mon stock » (annonces / articles) et « Mes ventes passées » : le même fichier .csv, .xlsx
ou .json, l'aperçu AVANT d'écrire (nouveaux, déjà là, ignorés et pourquoi), l'identité seule (référence / N° du fichier —
jamais par ressemblance de titre), aucun écrasement (une ligne déjà là n'est pas réécrite), et « Annuler cet import ».
L'écriture ne part que sur SON toucher « Importer ». Rien n'a été ajouté à cette règle.

## 4. Notifications
Déjà fait le 20 déc. (`2026-12-20-notifications-reglages.md`) : « Tes notifications », 15 types en 5 groupes dont
Ventes, Offres, Colis arrivés (à retirer), chacun coupé ou gardé par le vendeur, aperçu et « Tester ». Rien ajouté.

## Geste de Julien
Installer l'extension 5.751.0 (réponse d'absence).
