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
  "cle": "› Nouveau \\|\\|.*n-lu-seul nv-ile-fermer",
  "defaut": "petit",
  "raison": "(4 déc., audit-site-2) Le « Fermer » de l'île du « + » est réservé aux lecteurs d'écran (`n-lu-seul`, 1 px, sous le titre) : au doigt, l'île se ferme par le « × » de la barre, le voile, Échap ou le geste retour (banc studio-coque I4)."
 },
 {
  "cle": "› Nouveau \\|\\|.*n-lu-seul nv-ile-fermer",
  "defaut": "recouvert",
  "raison": "(4 déc., audit-site-2) Le « Fermer » de l'île du « + » est réservé aux lecteurs d'écran (`n-lu-seul`, 1 px, sous le titre) : au doigt, l'île se ferme par le « × » de la barre, le voile, Échap ou le geste retour (banc studio-coque I4)."
 },
 {
  "cle": "› Nouveau \\|\\|.*n-lu-seul nv-ile-fermer",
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
];
