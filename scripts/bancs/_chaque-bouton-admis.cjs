// Les exceptions du robot « chaque bouton marche » (scripts/bancs/chaque-bouton.cjs), chacune avec sa raison.
// (24 nov., main-vert) Un module, plus un .json : le dossier des bancs ne porte AUCUN .json (audit-bancs, dépôt PUBLIC :
// aucune donnée) ; ceci n'est pas une donnée, c'est la liste des défauts admis.
'use strict';
module.exports = [
 {
  "cle": "› Nouveau \\|\\|.*\\|(Publier — Sur un autre site|Photos — Rafale, puis mise en ordre|Mes N° en attente[^|]*)\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., A4) « + Nouveau » (ordinateur) est la feuille d'actions du « + » du téléphone (src/App.jsx, 1er déc., rafale-plus) : le geste choisi la ferme et ouvre le sien ; refermé, on revient à l'écran, pas à la feuille (comme « Actions » d'Annonces).",
  "exemple": [
   "settings › Nouveau || BUTTON||button|nv-tuile|Publier — Sur un autre site|0",
   "menu › Nouveau || BUTTON||button|n-rangee-corps|Mes N° en attente Aucun pour l’instant|0"
  ]
 },
 {
  "cle": "^coque \\|\\| BUTTON\\|\\|button\\|n-laterale-entree\\|(Automatismes|Messages aux favoris)\\|",
  "defaut": "aucun-effet",
  "vue": "ordi",
  "raison": "(4 déc., A4) Barre latérale, « Dans l'extension » : sans extension dans ce navigateur, le toucher dit pourquoi dans l'île (« Pas d'extension ici : ouvre Vinted dans Chrome », porte `peutAgir`) ; le robot touche deux fois et l'île déjà ouverte garde le même message (même clé : son temps repart, rien n'est redessiné — src/natif/ile.js, décision du 3 déc.).",
  "exemple": [
   "coque || BUTTON||button|n-laterale-entree|Automatismes|0"
  ]
 },
 {
  "cle": "› Une question \\? \\|\\|.*\\|Écrire à VRM",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., A4) « Une question ? » → « Écrire à VRM » : la feuille de question se ferme et laisse place à la feuille d'écriture (src/composants/UneQuestion.jsx, onEcrire) ; refermée, on revient à l'écran — une feuille d'actions, comme sur iOS.",
  "exemple": [
   "menu › Une question ? || BUTTON||button|n-rangee-corps|Écrire à VRM Réponse par e-mail|0"
  ]
 },
 {
  "cle": "\\|Me déconnecter quand même\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., A4) La déconnexion (confirmée malgré des changements pas encore envoyés) quitte la session et recharge VRM : il n'y a plus d'écran d'avant où revenir.",
  "exemple": [
   "menu › # changements pas encore envoyés || BUTTON||button|n-bouton|Me déconnecter quand même|0"
  ]
 },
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
  "cle": "› [^|]+ \\|\\|.*\\|(Revoir la visite de cet écran|Signaler un problème|Écrire à VRM)\\|",
  "defaut": "retour-ailleurs",
  "raison": "L'aide d'un écran (« ? ») se ferme d'abord quand on lance la visite, « Signaler un problème » ou (1er déc., lot aide-question) « Écrire à VRM » (décision du 14 nov., src/composants/AideEcran.jsx) : la feuille choisie prend sa place."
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
  "cle": "› Nouveau \\|\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS)."
 },
 {
  "cle": "\\|Scanner\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) Scanner ouvert hors de Ventes / Achats : la coque mène à Ventes DERRIÈRE le scanner, parce que les colis à reconnaître y sont lus (src/App.jsx, HoteRetrouver onAttendreSources) ; refermé, on reste sur Ventes, voulu."
 },
 {
  "cle": "^achats › Achats \\|\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) La feuille « ⋯ » d'Achats au téléphone (titrée « Achats ») est une feuille d'actions : Retrouver un colis / Scanner un colis arrivé la ferment puis ouvrent le scanner ; refermé, on revient à l'écran (comme les feuilles « Actions » et « Colis »)."
 },
 {
  "cle": "› Une question \\? \\|\\|.*Écrire à VRM",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) « Une question ? » → « Écrire à VRM » remplace la feuille par celle du message (src/App.jsx, `ouvert.ecrire` : EcrireSupportFeuille) ; refermée, on revient à l'écran, comme « Signaler un problème » de l'aide d'écran."
 },
 {
  "cle": "› Nouveau \\|\\|.*n-lu-seul.nv-ile-fermer",
  "defaut": "petit",
  "raison": "(4 déc., audit-site-2) Le « Fermer » de l'île du « + » est réservé aux lecteurs d'écran (`n-lu-seul`, 1 px, sous le titre) : au doigt, l'île se ferme par le « × » de la barre, le voile, Échap ou le geste retour (banc studio-coque I4)."
 },
 {
  "cle": "› Nouveau \\|\\|.*n-lu-seul.nv-ile-fermer",
  "defaut": "recouvert",
  "raison": "(4 déc., audit-site-2) Le « Fermer » de l'île du « + » est réservé aux lecteurs d'écran (`n-lu-seul`, 1 px, sous le titre) : au doigt, l'île se ferme par le « × » de la barre, le voile, Échap ou le geste retour (banc studio-coque I4)."
 },
 {
  "cle": "› Nouveau \\|\\|.*n-lu-seul.nv-ile-fermer",
  "defaut": "aucun-effet",
  "raison": "(4 déc., audit-site-2) Le « Fermer » de l'île du « + » est réservé aux lecteurs d'écran (`n-lu-seul`, 1 px, sous le titre) : au doigt, l'île se ferme par le « × » de la barre, le voile, Échap ou le geste retour (banc studio-coque I4)."
 },
 {
  "cle": "^achats › Filtres( · #)? \\|\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux."
 },
 {
  "cle": "› En attente de publication › Nouvel article \\|\\|.*Réserver le N°",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) « Réserver le N° » crée l'article : la feuille « Nouvel article » se ferme et le dossier « En attente » montre l'article réservé (src/enAttente/EnAttente.jsx, `onCree`) — le parcours voulu."
 },
 {
  "cle": "› N° # › Choisir une action \\|\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche."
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
 ,{
  "cle": "^compta \\|\\| BUTTON\\|\\|button\\|vrm-cl-verbe\\|Compter ton stock",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-3) Argent → Déclarer, « Compter ton stock le 31 : Voir » ouvre Stock AVEC la feuille Inventaire annuel (src/ecrans/Stock.jsx, DEMANDE_INVENTAIRE_ANNUEL) : le premier « retour » ferme la feuille et laisse sur Stock, comme sur iOS ; le second revient à Argent.",
  "exemple": ["compta || BUTTON||button|vrm-cl-verbe|Compter ton stock le # : Voir|0"]
 },
 {
  "cle": "^compta › Factures \\|\\| BUTTON\\|\\|button\\|\\|(\\+ Nouvelle facture|Réglages des factures)\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-3) La feuille « Factures » (menu « Autres actions des factures ») est une feuille d'actions : le geste choisi la ferme et ouvre le sien ; refermé, on revient à Factures, pas au menu (comme sur iOS)."
  ,"exemple": ["compta › Factures || BUTTON||button||+ Nouvelle facture|0"]
 },
 {
  "cle": "^compta › Facturation électronique[^|]* \\|\\| SUMMARY\\|\\|\\|\\|(Pourquoi \\?|Fichier conforme \\?)\\|",
  "defaut": "retour-ailleurs",
  "raison": "(4 déc., audit-site-3, rejoué à la main : sonde sur chaque repli) Les « ⓘ » de Facturation électronique ouvrent une feuille d'explication (Pourquoi, src/App.jsx) et « En savoir plus » se déplie : le robot nomme ses états par repli ouvert, donc il croit revenir « ailleurs » ou ne rien voir changer quand le repli était déjà ouvert.",
  "exemple": ["compta › Facturation électronique || SUMMARY||||Pourquoi ?|0"]
 },
 {
  "cle": "^compta › Facturation électronique[^|]* \\|\\| SUMMARY\\|\\|\\|\\|(Pourquoi \\?|Fichier conforme \\?)\\|",
  "defaut": "aucun-effet",
  "raison": "(4 déc., audit-site-3, rejoué à la main : sonde sur chaque repli) Les « ⓘ » de Facturation électronique ouvrent une feuille d'explication (Pourquoi, src/App.jsx) et « En savoir plus » se déplie : le robot nomme ses états par repli ouvert, donc il croit revenir « ailleurs » ou ne rien voir changer quand le repli était déjà ouvert.",
  "exemple": ["compta › Facturation électronique › En savoir plus || SUMMARY||||Pourquoi ?|0"]
 }
];
