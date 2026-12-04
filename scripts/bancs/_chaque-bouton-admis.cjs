// Les exceptions du robot « chaque bouton marche » (scripts/bancs/chaque-bouton.cjs), chacune avec sa raison.
// (24 nov., main-vert) Un module, plus un .json : le dossier des bancs ne porte AUCUN .json (audit-bancs, dépôt PUBLIC :
// aucune donnée) ; ceci n'est pas une donnée, c'est la liste des défauts admis.
'use strict';
module.exports = [
 {
  "cle": "vrm-cp-t\\|(#|Effacer|Virgule)\\|",
  "defaut": "aucun-effet",
  "raison": "Pavé numérique de « Compléter » : un « 0 » en tête, une 2ᵉ virgule et « ⌫ » sur un montant vide ne changent rien, comme sur toute calculette (les autres touches écrivent)."
 },
 {
  "cle": "› (Actions|Colis) \\|\\|",
  "defaut": "retour-ailleurs",
  "raison": "Les feuilles « Actions » d'Annonces et « Colis » de Ventes (menu « … ») sont des feuilles d'actions : le geste choisi les ferme et ouvre le sien ; on revient à l'écran, pas au menu (comme sur iOS)."
 },
 {
  "cle": "› [^|]+ \\|\\|.*\\|(Revoir la visite de cet écran|Signaler un problème)\\|",
  "defaut": "retour-ailleurs",
  "raison": "L'aide d'un écran (« ? ») se ferme d'abord quand on lance la visite ou « Signaler un problème » (décision du 14 nov., src/composants/AideEcran.jsx)."
 },
 {
  "cle": "› Tu vends quoi \\? \\|\\|.*Passer cette étape",
  "defaut": "retour-ailleurs",
  "raison": "« Configure VRM » : passer l'étape la quitte (assistant pas à pas)."
 },
 {
  "cle": "^garage .*vrm-cv-porte\\|# sans prix ›",
  "defaut": "retour-ailleurs",
  "raison": "Rejoué à la main (sonde, 23 nov.) : Stock → « N sans prix › » → Annonces, puis retour ⇒ Stock. Le robot arrive au Stock par un saut d'écran (`vrm:aller`) dont l'entrée d'historique n'est pas celle d'un vrai toucher."
 },
 {
  "cle": "^achats .*vrm-fu-case\\|À retirer",
  "defaut": "aucun-effet",
  "vue": "ordi",
  "raison": "À l'ordinateur, la section « À retirer » est déjà ouverte et en vue à gauche de la bande : la case la signale (contour 1,4 s, `data-vrm-signale`), rien d'autre à montrer."
 },
 {
  "cle": "› N° ?# · [^|]* \\|\\|",
  "defaut": "retour-ailleurs",
  "raison": "La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste."
 },
 {
  "cle": "\\|\\| A\\|\\|\\|\\|[^|]*@[^|]*\\|",
  "defaut": "petit",
  "raison": "Une adresse e-mail écrite DANS une phrase (lien en ligne) : la règle des 44 px ne s'applique pas à un lien dans le texte (exception « en ligne » de WCAG 2.5.8) ; l'adresse se copie aussi d'un appui long.",
  "exemple": [
   "emails || A||||contact@exemple.fr|0"
  ]
 },
 {
  "cle": "› Relier un achat \\|\\|.*\\|Relier achats et ventes\\|",
  "defaut": "retour-ailleurs",
  "raison": "« Relier achats et ventes » dans la feuille « Relier un achat » passe à l'atelier Glisser (plein écran) : la feuille se ferme, l'atelier la remplace (src/ecrans/Comptabilite.jsx, ouvrirGlisser)."
 },
 {
  "cle": "› Statut( · #)? \\|\\| (INPUT|BUTTON\\|\\|button\\|[^|]*\\|Tout afficher)",
  "defaut": "retour-ailleurs",
  "raison": "Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).",
  "exemple": [
   "ventes › Statut || INPUT||checkbox|n-tt-case-boite|Bordereau prêt #|0",
   "achats › Statut · # || BUTTON||button|n-tt-lien|Tout afficher|0"
  ]
 },
 {
  "cle": "\\|\\|button\\|n-lu-seul\\|(Monter|Descendre) · ",
  "defaut": "petit",
  "raison": "« Monter · X » / « Descendre · X » de ListeOrdonnee (Cartes d’Aujourd’hui) sont lus par le lecteur d’écran et atteints au clavier, où ils se MONTRENT en pilule ≥ 44 px (src/natif/complements.css, 4 déc.) ; au doigt, la poignée ≡ (44 px) déplace la carte. Banc aujourdhui-cibles-barre C5.",
  "exemple": ["journee › Cartes d’Aujourd’hui || BUTTON||button|n-lu-seul|Descendre · Colis|0"]
 },
 {
  "cle": "\\|\\|button\\|n-lu-seul\\|(Monter|Descendre) · ",
  "defaut": "recouvert",
  "raison": "Mêmes boutons lus seulement (1 px au repos, sous le rond −) : le doigt a la poignée ≡ ; le clavier les montre (C5).",
  "exemple": ["journee › Cartes d’Aujourd’hui || BUTTON||button|n-lu-seul|Monter · Tes chiffres|0"]
 },
 {
  "cle": "\\|\\|button\\|n-lu-seul\\|(Monter|Descendre) · ",
  "defaut": "aucun-effet",
  "raison": "Mêmes boutons : le doigt du robot tombe sur ce qui les recouvre ; au clavier (Entrée) ils déplacent la carte (C5).",
  "exemple": ["journee › Cartes d’Aujourd’hui || BUTTON||button|n-lu-seul|Descendre · Tes chiffres|0"]
 },
 {
  "cle": "^coque \\|\\| BUTTON\\|\\|button\\|n-onglet\\|",
  "defaut": "aucun-effet",
  "vue": "tel",
  "raison": "L’onglet DÉJÀ ouvert : le premier toucher remonte en haut de l’écran (comme iOS), le second, déjà en haut, n’a rien à faire.",
  "exemple": ["coque || BUTTON||button|n-onglet|Aujourd’hui|0"]
 },
 {
  "cle": "› Une question \\? \\|\\|.*\\|Écrire à VRM",
  "defaut": "retour-ailleurs",
  "raison": "« Une question ? » → « Écrire à VRM » : la feuille de question CÈDE la place à la feuille d’écriture (src/App.jsx, `ouvert.ecrire`) ; refermée, on revient à l’écran (même règle que « Signaler un problème » de l’aide).",
  "exemple": ["journee › Une question ? || BUTTON||button|n-rangee-corps|Écrire à VRM Réponse par e-mail|0"]
 },
 {
  "cle": "› Choisir \\|\\| BUTTON\\|\\|button\\|n-bouton\\|Imprimer \\(#\\)",
  "defaut": "retour-ailleurs",
  "raison": "Ventes (ordinateur) → « Choisir » les bordereaux → « Imprimer (N) » : la feuille de choix CÈDE la place à « Ton imprimante » (le geste choisi) ; refermée, on revient à Ventes, comme les feuilles d’actions « Colis ».",
  "exemple": ["ventes › Choisir || BUTTON||button|n-bouton|Imprimer (#)|0"]
 },
 {
  "cle": "› Achats \\|\\| BUTTON\\|\\|button\\|n-rangee-corps\\|(Retrouver un colis|Scanner un colis arrivé)\\|",
  "defaut": "retour-ailleurs",
  "raison": "Achats → « ⋯ » est une feuille d’actions : « Retrouver un colis » / « Scanner un colis arrivé » la ferment et ouvrent le scanner ; refermé, on revient à Achats (comme « Actions » et « Colis »).",
  "exemple": ["achats › Achats || BUTTON||button|n-rangee-corps|Retrouver un colis|0"]
 }
];
