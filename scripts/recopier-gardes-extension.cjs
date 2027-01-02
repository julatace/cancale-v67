#!/usr/bin/env node
// recopier-gardes-extension (20 nov., ext. 5.410) — les GARDES qui précédaient SON clic dans l'app, retirées de l'app
// par le chantier actions-extension (« toute action se fait dans l'extension »), vivent maintenant dans l'extension.
// Elles ne sont JAMAIS réécrites à la main : ce script empaquette (esbuild) les fonctions de l'app telles quelles
//   · avisAcceptationManuelle (src/offresGarde.js)   — anti double-vente avant d'accepter une offre ;
//   · problemesAnnonce        (src/verifAnnonce.js)  — vérification avant publication ;
//   · photosExigeesVc         (src/photosVestiaire.js) — photos exigées par Vestiaire ;
//   · confirmationSupprimerLbc (src/actionsExtensionGardes.js) — la confirmation « sans retour » de Leboncoin ;
//   · la règle des REPUBLICATIONS PROGRAMMÉES (src/repubProgramme.js : decision, conditionsDepart, prendreDepart…)
//     et l'aperçu titre / prix d'une republication (src/republierReglages.js : apercuRepub) — la veille vit dans le fond ;
//   · le contrôle avant de lancer une republication (src/repubVerif.js) et la phrase du bilan des favoris
//     (src/favorisProgression.js : phraseBilanFavoris) ;
//   · l'agent de publication (src/publier/agent.js : ficheArticle, planSite, envoiPour, retenirReponses) ;
//   · les brouillons préparés (src/depot/regles.js : manquesDepot, photosDepot, payloadDepot, ordreRelu — 5.429) ;
//   · « Publier aussi sur… » (5.424, src/publier/aussi.js : feuilleAussi, relireFormulaire, dejaAussi, friseAussi…) ;
//   · favoriAutoPermis (src/favorisAge.js, 29 déc.) — pas de message automatique à un favori de plus de 3 semaines ;
//   · validerReglagesFavoris (src/reglagesFavoris.js) et validerAutoFavoris (src/favorisAuto.js) — les réglages des
//     messages aux favoris écrits depuis le panneau passent par la règle de l'app (le serveur la reprend à l'envoi) ;
//   · poserSourceVend (src/profilVendeur.js, 5.455.2) — la copie dit « article » hors Sneakers, comme l'extension ;
//   · defautsFavorisSansOffre (src/favorisDefauts.js, 5.534) — les versions par défaut SANS offre (page de la demande) ;
//   · la série du robot des favoris (src/robotFavoris.js, 15 déc. : rfSuivante, rfPhrases, rfLue, rfCodeArret) ;
//   · l'extension qui tient debout (src/extSolide.js, 23 déc. : formeCoupe, coupeesLues, crListe, santeVerdict) ;
//   · le journal du robot (src/robotJournal.js, 16 déc. : rjNoter, rjMaintenant, rjDetails, rjTexte) et ses textes (src/i18n/langues/*/robotJournal.js) ;
//   · ce qui a changé, nommé (src/robotChangements.js, 20 déc. : rcComparer, rcPhrases, rcTexte — « 1 nouvelle vente : Nike Air Max 90, 45 € ») ;
//   · « N° 12 reconnu » et l'ancienne encore en ligne (src/reconnu/ancienne.js, 16 déc. : dossierReconnu, aDire — 5.667) ;
//   · les vrais choix de Vinted dans la fiche (src/publier/catalogueVinted.js, 20 déc. : schéma par catégorie, marques, ids du dépôt) ;
//   · la retouche PAR PHOTO de Republier (src/republier/retouchePhoto.js, 20 déc., 5.740 : rendreRetouche, appliquerPlanPhotos) ;
//   · la qualité des annonces (src/qualite/annonces.js, 23 déc., 5.782 : annoncesFroides, deuxFoisDuCompte, l'export CSV/ZIP) et des photos (src/qualitePhoto.js) ;
//   · VENDU d'un compte (api/_lib/ventes-regle.js : ventesFaites, classifyOrderStatus — 28 déc.) et les comptes hors totaux (src/rolesComptes.js) ;
//   · les sites OUVERTS (api/_lib/plateformes-ouvertes.js `sitesProposes`, 28 déc.) : ce que montre « Retirée partout » du panneau ;
//   · la fiche préparée et le robot qui demande (src/publier/pretRobot.js, 15 déc., 5.656 : prFicheEffective, prPretsPour, prConfirmer, prSerie…) ;
// et les pose dans background.js entre `// <gardes-app>` et `// </gardes-app>` (`const GARDES_APP`).
// `--verifie` : rouge si la copie n'est plus celle de l'app.
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension', 'background.js');
const entree = `export { avisAcceptationManuelle } from './src/offresGarde.js';
export { problemesAnnonce } from './src/verifAnnonce.js';
export { photosExigeesVc } from './src/photosVestiaire.js';
export { confirmationSupprimerLbc } from './src/actionsExtensionGardes.js';
export { programmesDe, decision, conditionsDepart, prendreDepart, marquerPasPartie, marquerFinie, pairesAuDepart, indexAttentes, LIGNE_PROGRAMME, GESTES_PAR_REPUB, ACTIONS_QUOTA } from './src/repubProgramme.js';
export { rendreRetouche, appliquerPlanPhotos, bornerRetouche } from './src/republier/retouchePhoto.js';   // (20 déc., 5.740 repubretouches) SA retouche par photo : la règle de rendu de l'aperçu
export { apercuRepub, photoNeutre, reechantillonnerNet } from './src/republierReglages.js';   // (16 déc.) + la rotation et le zoom nets (Lanczos)   // (1er déc.) la « lettre au hasard » est RETIRÉE
export { validerReglagesFavoris } from './src/reglagesFavoris.js';
export { validerAutoFavoris, AUTO_ATTENTES } from './src/favorisAuto.js';
export { favoriAutoPermis, favoriTropAncien, FAVORI_AUTO_JOURS_MAX } from './src/favorisAge.js';   // (29 déc., 5.819 favoris3sem) aucun message automatique à un favori de plus de 3 semaines
export { favorisAvance, avanceJour, avanceDerniers, AVANCE_FRAIS_MS } from './src/favorisAvance.js';   // (27 déc.) la barre des favoris automatiques
export { ficheArticle, planSite, envoiPour, retenirReponses } from './src/publier/agent.js';
export { feuilleAussi, relireFormulaire, relireEnLigneAussi, annonceEnLigneAussi, dejaAussi, friseAussi, lienAnnonce, reponsesAgent, pointureExacte, prixAussi, PCT_AUSSI, NOM_SITE_AUSSI, SITES_AUSSI } from './src/publier/aussi.js';
export { paireVerif, resumeVerif, lancerPermis, partiraPas, reponsesDe } from './src/repubVerif.js';
export { phraseBilanFavoris, RAISONS_SAUT } from './src/favorisProgression.js';
export { manquesDepot, photosDepot, payloadDepot, ordreRelu, ordrePhotos, grilleEtat, tailleOk, prixPublicationOk, plancherPublication, verifierAvantPublier } from './src/depot/regles.js';
export { poserSourceVend } from './src/profilVendeur.js';
export { champsGrilleVinted, poidsChamps, marquesDeReponse, fusionMarques, chercherMarques, adresseMarquesApprise, urlMarques, nFeuillesCatalogue, catalogueAGarder, reponsesDepuisIds, normVinted } from './src/publier/catalogueVinted.js';   // (20 déc.) catalogue-vinted
export { formulaireCategorie, valeursQuiPartent, manqueCategorie, mesuresVinted, formeMesures } from './src/publier/champsCategorie.js';   // (26 déc.) le formulaire suit la catégorie
export { idsVintedFiche, idsAvecLibelles } from './src/publier/catalogueVinted.js';
export { reecritureSure, texteQuiPart, SCHEMA_REECRITURE } from './src/republier/reecritureTexte.js';   // (26 déc.) titre et description réécrits à la republication
export { consigneReecritureAnnonce } from './src/i18n/reecritureTitreConsigne.js';
export { defautsFavorisSansOffre } from './src/favorisDefauts.js';
export { rfSuivante, rfPhrases, rfLue, rfCodeArret, rfDans, rfArretDeGarde, RF_ECART_MIN, RF_MAINTENANT_MS, RF_PREMIER_S, RF_CODES_ARRET, RF_ATTENTES } from './src/robotFavoris.js';
export { rjNoter, rjLu, rjFait, rjPhrase, rjParle, rjRaisonRefus, rjMaintenant, rjDetails, rjTexte, rjHeure, RJ_VUS, RJ_MAX, RJ_SITES, RJ_AUTO_SORTES, RJ_POURQUOI } from './src/robotJournal.js';
export { SOLIDE_FONCTIONS, fonctionDeSorte, FORME_DEPENDANCES, formeCoupe, coupeesLues, coupeePour, crDeFait, crListe, crPhrases, santeVerdict, santeADire, santeDue, SANTE_CODES, SITES_COUPABLES, COUPABLES, PANNE_LOT_MAX, PANNE_HEURE_MAX, PANNE_PAUSE_MS, panneCle, ligneDePanne } from './src/extSolide.js';   // (23 déc., 5.774) porte de forme, fonctions coupées, « Que s'est-il passé ? », bilan de santé
export { rcComparer, rcPhrases, rcPhraseLue, rcTexte, rcPrix, rcTexteDonnee, RC_SORTES, rcEtape, rcRecent, rcVivante, rcAVoix, RC_ETAT_FRAIS_MS } from './src/robotChangements.js';   // (20 déc., robotdiff) le robot nomme chaque changement
export { cibleExtension, lienVersion } from './src/extension/pilotageRegle.js';   // (27 déc.) la version proposée ici = celle que propose l'app
export { default as RJ_FR } from './src/i18n/langues/fr/robotJournal.js';
export { default as RJ_EN } from './src/i18n/langues/en/robotJournal.js';
export { default as RJ_ES } from './src/i18n/langues/es/robotJournal.js';
export { default as RJ_IT } from './src/i18n/langues/it/robotJournal.js';
export { default as RJ_DE } from './src/i18n/langues/de/robotJournal.js';
// 28 déc. (robot-limites) : les textes de la série des favoris (robotfav.*) — « Maintenant » du robot dit l'arrêt des favoris avec la
//   MÊME phrase que le panneau et Messages → Favoris (une seule table).
export { default as RF_FR } from './src/i18n/langues/fr/robotFavoris15dec.js';
export { default as RF_EN } from './src/i18n/langues/en/robotFavoris15dec.js';
export { default as RF_ES } from './src/i18n/langues/es/robotFavoris15dec.js';
export { default as RF_IT } from './src/i18n/langues/it/robotFavoris15dec.js';
export { default as RF_DE } from './src/i18n/langues/de/robotFavoris15dec.js';
export { dossierReconnu, aDire as aDireReconnu } from './src/reconnu/ancienne.js';
export { pourquoiAnnonce, clesPourquoi } from './src/reconnu/pourquoi.js';   // (16 déc.) « N° 117 · relié par … » (5.667)
export { annoncesFroides, deuxFoisDuCompte, lignesExport, lignesFinales, bilanExport, csvExport, zipStocke, decouperParties, LISEZMOI_EXPORT, FROIDE } from './src/qualite/annonces.js';   // (23 déc., ext-qualite 5.782) ne plaisent pas, publiée deux fois, export
export { qualiteDePixels, jugerTaille, avisPhotos, COTE_QUALITE } from './src/qualitePhoto.js';   // (23 déc., ext-qualite 5.782) photos sombres, floues, petites
export { lectureSeuleDe, abonnementFiniDe } from './src/abonnement/lectureSeule.js';   // (29 déc., bordereaux pareils) sans abonnement : l'impression s'arrête comme dans l'app
export { ventesFaites, classifyOrderStatus, montantCommandeLu, compteEcarteChoix } from './api/_lib/ventes-regle.js';   // (28 déc., v18-stats) VENDU d'un compte au panneau = la règle de l'app (miroir d'App.jsx, audit-bilan-semaine)
export { comptesHorsTotaux } from './src/rolesComptes.js';   // (28 déc., v18-stats) les comptes hors des totaux : écartés ET personnels
export { annoncesStagnantes, selectionStagnantes, PLAFOND_UN_COUP as STAGNANTES_PLAFOND } from './src/republier/stagnantes.js';   // (24 déc., train ext 19, stagpanneau) « Ces N annonces stagnent » : la règle de l'app (quoiRepublier)
export { avecChoixEtiquette, texteEtiquette, texteRetour, choixEtiquette, CHOIX_ETIQUETTE } from './src/etiquetage/etiquetteBordereau.js';   // (26 déc.) ce qui s'écrit sur le bordereau : le réglage de l’app (vrm_tampons)
export { numerosDouteux, numerosParAchat } from './src/impression/numerosDouteux.js';   // (28 déc., lot tampon) les N° qui demandent avant le tampon ; le N° d'un retour par SON achat
export { lireNumeroEcrit, lireReglageNumeroEcrit as reglageNumeroEcrit } from './src/numeroEcrit.js';   // (28 déc., lot tampon) SON numéro écrit (9,99 €), comme numeroDuTampon
export { reglageTampons, aEcrire as tamponsAEcrire, MOTS_SKU } from './src/impression/tampons.js';
export { jugerConversation, reglageGarde, motsDeFamille, motAffiche, FAMILLES_GARDE } from './src/bordereaux/gardeConversation.js';   // (26 déc.) les mots qui arrêtent le bordereau automatique
export { pbLibre, pbGestesDe, pbListe, pbNombre, pbPeutBouger, pbGeste, pbPourCompte } from './src/enAttente/publications.js';   // (27 déc.) la liste « Publications en attente »
export { choisirCategorieSeule, reparerFiche, passeDesFiches, demandeIACategorie, reponseIACategorie } from './src/publier/categorieSeule.js';   // (2 janv. 2027) la catégorie se choisit seule, jusqu'à la feuille
export { sitesProposes as sitesProposesPO } from './api/_lib/plateformes-ouvertes.js';   // (28 déc.) « Retirée partout » du panneau : les sites ouverts (Vinted, eBay), la seule liste
export { PR_ORDRE, prEtat, prNPhotos, prDescriptionType, prAvecDescriptionType, prPoserDescriptionType, prProchainDelai, prArreter, PR_ID, PR_CHAMPS, PR_COLIS, prValeur, prLigne, prModifier, prFicheEffective, prEffectives, prAttend, prPretsPour, prConfirmer, prSerie } from './src/publier/pretRobot.js';
export { etapeDuRetour, faitsRetour, suivisPartages, normaliserSuiviRetour, etapeRetourDuFil, ligneAvecDepot, deposesVus, depotDit, LIGNE_DEPOSES_EXT } from './api/_lib/retour-suivi.js';   // (2 janv. 2027) un retour est-il déjà parti ? la règle de l'app et du serveur
export { departsParSuivi, SELECT_DEPART_META } from './api/_lib/depart-colis.js';`;
// (16 déc., robot-infos) Les textes du robot (`rj.*`) entrent SANS leur préfixe : le français différé de l'app
// (scripts/_francais-differe.cjs) lit chaque mot de l'extension comme une clé lue au démarrage — avec le préfixe, les
// 146 clés `rj.*` pèseraient sur le démarrage de l'app (1,9 Ko gz) alors qu'elles ne servent qu'à des écrans à la demande.
// Le fond les lit par `rjTraduire` (préfixe retiré). Même contenu, mêmes textes.
const out = esbuild.buildSync({ stdin: { contents: entree, resolveDir: R, loader: 'js' }, bundle: true, format: 'iife', globalName: '__gardesApp', write: false, platform: 'neutral', target: 'es2020', legalComments: 'none', charset: 'utf8' });
const code = out.outputFiles[0].text.trim().replace(/^(\s*)"rj\./gm, '$1"');   // les clés du dictionnaire du robot, sans « rj. »
// (27 nov., ext. 5.455.2) LE MOT DU VENDEUR. La copie empaquette SA src/profilVendeur.js : sans source posée, elle dit
// « paire » à tout le monde (`vendCourant` ⇒ 'sneakers'). Dans l'app, App.jsx pose la source ; ici, c'est le vocabulaire
// de l'extension (`motsExt()`, d'après `vrm_vend_ext` rangé depuis `vrm_je_vends`) — lu à chaque texte, jamais figé.
const SOURCE_VEND = "GARDES_APP.poserSourceVend(() => (motsExt() === MOTS_ARTICLE.autre ? 'autre' : 'sneakers'));";
const bloc = `// <gardes-app> — RECOPIÉ par scripts/recopier-gardes-extension.cjs depuis l'app (jamais à la main).\n${code}\nconst GARDES_APP = __gardesApp;\n${SOURCE_VEND}\n// </gardes-app>`;
const bg = fs.readFileSync(F_BG, 'utf8');
const a = bg.indexOf('// <gardes-app>'), b = bg.indexOf('// </gardes-app>');
if (a < 0 || b < 0) { console.log('❌ bloc <gardes-app> absent de background.js'); process.exit(1); }
const actuel = bg.slice(a, b + '// </gardes-app>'.length);
if (process.argv.includes('--verifie')) {
  if (actuel !== bloc) { console.log('❌ les gardes de l’extension ne sont plus celles de l’app : node scripts/recopier-gardes-extension.cjs'); process.exit(1); }
  console.log('✅ gardes de l’app recopiées à l’identique dans background.js'); process.exit(0);
}
fs.writeFileSync(F_BG, bg.slice(0, a) + bloc + bg.slice(b + '// </gardes-app>'.length));
console.log(`✅ gardes recopiées (${code.length} octets)`);
