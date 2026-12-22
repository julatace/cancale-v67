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

## 3. Import .json d'un autre outil
- L'existant (Paramètres → Importer, CSV/XLSX, aperçu, correspondance des colonnes, identité, N° jamais
  réattribués, « Annuler cet import ») lit maintenant un `.json` : `lireJson` (src/importAchats.js) rend les mêmes
  lignes qu'un tableur (tableau d'objets, ou le premier tableau d'objets d'un objet ; imbriqué ⇒ « parent.clé »).
- Preuves : `scripts/audit-import-json.cjs` (5/5 mutations rouges) ; les autres audits d'import restent verts.

## 4. Notifications
Déjà fait le 20 déc. (`2026-12-20-notifications-reglages.md`) : « Tes notifications », 15 types en 5 groupes dont
Ventes, Offres, Colis arrivés (à retirer), chacun coupé ou gardé par le vendeur, aperçu et « Tester ». Rien ajouté.

## Geste de Julien
Aucun.
