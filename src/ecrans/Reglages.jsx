import { ouvrirCompleter as ouvrirCompleterMini } from '../completer/porte.js';   // (29 déc., revue automatisations n° 16) « Articles sans prix mini »
import { poserPushIci, usePushIci, recoitRien, avecDelai } from '../notifications/iciEtat.js';   // (31 déc., revue)
import { MQ_CONTENU_LARGE, MQ_TELEPHONE } from '../coque.js';
import { plateformeCachee, filtrerVisibles } from '../plateformesVisibles.js';   // (30 déc., lancement) Leboncoin et Vestiaire cachés à l'écran
import { useBaseKO } from '../baseJoignable.js';   // (25 déc., etats-erreur) sous la panne globale, le bloc « N réglages n'ont pas pu être lus » se tait (la carte le dit déjà, §7 une fois)
import { revoirAideRecto } from '../impression/aideRecto.js';   // (22 déc.) « Revoir l'aide » recto verso
import { useRangement, poserRangement } from '../natif/FiltrePlateformes.jsx';
import { Interrupteur as InterrupteurVRM } from '../natif/Interrupteur.jsx';
import { MDP_MIN, raisonMotDePasse, CLE_RAISON } from '../auth/regleMotDePasse.js';
import { PlateformesSetting } from '../App.jsx';
import { usePaysFiscal } from '../App.jsx';   // (22 déc., international-22dec)
import { PaysSetting } from '../PaysVendeur.jsx';
import { CLE_PAYS, paysLu, nomPays } from '../pays.js';
import { useOrdinateur as useOrdiReglages, useSansSouris as useSansSourisReglages } from '../App.jsx';   // (12 déc., parametres-propres) barre du bas / clavier
import { lazySur, versionChargee } from '../chargementSur.js';
// (1er déc.) « Tout supprimer » un compte Vinted : la feuille et la règle chargées à la demande.
const CompteBloqueReglages = lazySur(() => import('../CompteBloque.jsx'));   // (24 déc.) la carte « Vinted a bloqué » dans Comptes liés seulement
const ToutSupprimerCompte = lazySur(() => import('../ToutSupprimerCompte.jsx'), { raison: 'fond' });
const regleToutSupprimer = () => import('../compteToutSupprimer.js');
import { CLE_SUPPRIMES } from '../comptesSupprimes.js';
import { CLE_GUIDES, revoirGuides } from '../guides/premiereFois.js';   // (22 déc.) « Revoir les guides »
import { jourParis } from '../dateParis.js';
// (5 déc.) La version de CET appareil : date de compilation · code court du fichier principal (`/assets/index-<code>.js`).
// (17 déc., traductions) la date du build dans la langue de l'app (BUILD_ID d'App.jsx est figé au chargement) ; le français inchangé.
const buildLisible = () => { if (BUILD_ID === 'inconnue' || langueCourante() === 'fr') return BUILD_ID; try { const d = new Date(typeof __BUILD__ !== 'undefined' ? String(__BUILD__) : ''); return isNaN(d.getTime()) ? BUILD_ID : tr('rg17.ver.le', { d: dateI18n(d, { day: 'numeric', month: 'long' }), h: heureI18n(d) }); } catch (_) { return BUILD_ID; } };
const texteVersionApp = () => { const m = /index-([\w-]+)\.js/.exec(versionChargee() || ''); const code = m ? m[1].slice(0, 8).replace(/[-_]+$/, '') : ''; /* (15 déc.) jamais « Df66Axq- » : le code court ne finit pas par un tiret */ return BUILD_ID === 'inconnue' ? tr('version.inconnue') : code ? tr('version.desc', { date: buildLisible(), code }) : buildLisible(); };
const EspaceDemoParesseux = lazySur(() => import('../natif/EspaceDemo.jsx'));   // (5 déc., audit-site-3) l'espace démo du propriétaire
const Retractation = lazySur(() => import('../abonnement/Retractation.jsx'));   // (26 déc.) « Renoncer au contrat ici », 14 jours
const OffresAutoUnEcran = lazySur(() => import('../offres/OffresAutoUnEcran.jsx'));
// (23 déc., parametres-coherence) « Comment protéger tes prix ? » (lot sans-achat-10) : sa rangée vit dans « Prix et offres » dès que
// son composant EXISTE dans l'arbre (import.meta.glob rend {} sinon : aucune rangée vide, aucun build cassé).
const MODULE_PROTEGER_PRIX = Object.values(import.meta.glob('../protegerPrix/ProtegerPrix.jsx'))[0] || null;
const ProtegerPrixR = MODULE_PROTEGER_PRIX ? lazySur(MODULE_PROTEGER_PRIX) : null;   // (4 déc., chantier F1) « Offres acceptées seules »
// (23 déc., ext-conseils, idées 7 et 8 de « Les 8 ») chargés à la demande, jamais au démarrage.
const VenirDe = lazySur(() => import('../venirDe/VenirDe.jsx'));
const AideExtension = lazySur(() => import('../aideExtension/AideExtension.jsx'));
// Ce que « Venir de » lit et écrit : SA base seulement (ses annonces moissonnées, sa ligne de réglages) — aucune lecture Vinted.
const DEP_VENIR_DE = {
  base: SUPABASE_URL, headers: () => sbAuth(), owner: () => AUTH.user?.id, load, cleNum,
  confirmer: (o) => askConfirm(o),
  lireAnnonces: async (acc) => {
    if (!acc) return null;
    try { const r = await fetchVintedListings(acc, 1, { moissonSeule: true }); if (!r || !r.ok || !Array.isArray(r.items)) return null;
      return r.items.map((it) => ({ id: it.id, title: it.title || '', price: it.price }));
    } catch (_) { return null; }
  },
};
const VacancesPartout = lazySur(() => import('../vacances/VacancesPartout.jsx'));   // (9 déc., lot mode-vacances) partout en un geste ; remplace `VacancesAgir` (24 nov.)
const MembresExclusParesseux = lazySur(() => import('../exclusion/ExclureMembre.jsx').then((m) => ({ default: m.MembresExclus })));   // (23 déc., ext. 5.779 `exclumembre`) les membres exclus, « Réintégrer »
import '../natif/ecrans/parametres-visuel.css';   // (24 nov., visuel-argent) médaillons des sections, interrupteurs clairs
import { useEssentiel } from '../AttenteEcran.jsx';   // (9 déc., rien-ne-bouge)
import { fusion3 } from '../fusionNuage.js';
import { modifierLigneCas, ecrireDifference } from '../ligneCas.js';
import { signalDelai } from '../compatSafari.js';
import { QuoiDeNeufParametres } from '../App.jsx';   // (11 nov.) « Quoi de neuf »
import { RappelsSetting } from '../App.jsx';
import { PartageAidantSetting } from '../App.jsx';   // (16 nov., lot partage-aidant)
import { BrancherClaude } from '../BrancherClaude.jsx';   // (28 déc., lot v18-mcp) brancher Claude, lecture seule
import { useReglageCapte } from '../capteNotif/useReglageCapte.js';   // (14 nov., ext. 5.377) « Dire ce que l'extension capte »
import { CLE_VERIF_COUPEES, lireCoupees, rallumerAlerte, NOMS_ALERTES } from '../verifAnnonce.js';
// (9 nov.) L'objectif du mois (src/objectifMois.js) : le MÊME réglage que la barre de Ma journée.
import { useObjectifMois } from '../App.jsx';
// (11 nov., lot journee-perso) « Ma journée » : le MÊME éditeur que « Modifier ma journée ».
import { JourneePersoSetting } from '../App.jsx';
import { gesteCorbeille, CorbeilleSetting, lireListeCorbeille } from '../App.jsx';   // (10 nov., lot Y) la corbeille 30 jours
import { RevenirEnArriere } from '../App.jsx';   // (11 nov.) revenir en arrière après une mauvaise manipulation
import { ImporterSetting } from '../App.jsx';   // (11 nov.) Importer son stock et ses ventes passées (src/importStock.js)
import { lireLitigesVinted, changerCompteVrm } from '../App.jsx';
import { CarteParrainageApp } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran   // (1er déc., lot parrainage-visible) « Invite un vendeur »
import { MonAvisApp, AvisProprioApp } from '../App.jsx';   // (1er déc., lot avis-clients)
import { AlerteDejaRelie } from '../AlerteDejaRelie.jsx';
import { CLE_ROLES_COMPTES, ROLES_COMPTE, roleCompte, avecRole } from '../rolesComptes.js';   // (20 nov., lot bleam-suite)
import { PhraseComptePro, ArgentComptePro } from '../VintedProCompte.jsx';   // (11 nov., lot vinted-pro)
import { statutProVinted } from '../vintedPro.js';
import { lireSaisieObjectif, objectifAEnregistrer } from '../objectifMois.js';
// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { HistoriqueModifications } from '../OutilsParcours.jsx';
import { TravauxPasses } from '../composants/SuiviTravail.jsx';   // (11 nov., lot suivi-travail) les travaux suivis (Republier, publier, baisse…)
import { dateImportValide } from '../brouillonsReglages.js';
import { preparerLiaisonOAuth } from '../auth/liaisonOAuth.js';
import { planDelier, refusDelier } from '../auth/delierOAuth.js';
import { nouvelIdEssai } from '../auth/essaisPkce.js';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChampRecherche } from '../composants/ChampRecherche.jsx';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { L, PAS_SU } from '../libelles.js';
import { useReglageConseils } from '../Conseils.jsx';
import { PHRASES_ECRAN, phraseEcranLangue } from '../phrasesEcran.js';
import { APPARENCES } from '../apparence.js';
import { TAILLES_TEXTE, lireTailleTexte, ecrireTailleTexte, facteurTaille } from '../tailleTexte.js';   // (15 nov.) Taille du texte
import { echelleTexte } from '../grandTexte.js';
import { SignalerProblemeFeuille as SignalerProblemeFeuilleBase, SignalementsRecus, MesSignalements } from '../composants/SignalerProbleme.jsx';
import { AnnonceProprietaire } from '../composants/AnnonceProprietaire.jsx';   // (18 déc., idée 3) le bandeau d'incident, propriétaire seul
import NouveauxComptes from '../parcoursNouveau/NouveauxComptes.jsx';
import { CLE_PARCOURS_NOUVEAU, ouJenSuis } from '../parcoursNouveau/regle.js';
// (23 déc., audit prix-avant-paiement A2) Le prix de l'offre PRÉVUE, tel que Stripe le facturera (`montant` du prix de la phase
// à venir, rendu par /api/compte?mode=abonnement), au MOIS seulement ; sinon null et la phrase se dit sans prix — jamais une table.
const montantPrevu = (pc, plan) => (pc && pc.plan === plan && pc.intervalle === 'month' && Number.isInteger(pc.montant) && pc.montant > 0
  ? monnaie(pc.montant / 100, pc.devise || 'EUR') : null);   // (29 déc., revue abonnement) le format de la langue, symbole compris (les phrases ne posent plus « € »)
// (11 déc., accueil-vendeurs — Julien : « l'état où j'en suis visible dans Réglages ») La sous-ligne de « Bien démarrer » dit
// où en est le parcours, lu sur SA position rangée (`vrm_parcours_nouveau`) : pas commencé · à reprendre à X · écarté à X · fini.
// Un état, jamais remplacé par la phrase courte de `nomme6` (ce n'est pas une chaîne).
function OuJenSuisParcours() {
  const o = isCloudReady() ? ouJenSuis(load(CLE_PARCOURS_NOUVEAU, null)) : null;
  if (!o) return <span data-pn-ou="passu">{tr('dm.reglage.desc.court')}</span>;
  const etape = o.etape ? tr('dm.court.' + o.etape) : '';
  return <span data-pn-ou={o.cle} data-pn-ou-etape={o.etape || ''}>{tr('dm.reglage.ou.' + o.cle, { etape })}</span>;
}   // (15 nov.) l'onglet « Nouveaux comptes » du propriétaire
import { DemandesAideRecues, ConfigDiscordAide } from '../composants/EcrireSupport.jsx';
import { MesDemandesAide, BoiteIdees } from '../composants/SupportPlus.jsx';   // (24 déc.) 55 « Mes demandes » + accès du support (75) · 100 la boîte à idées   // (13 nov., lot 55) « Demandes d'aide » (propriétaire)
import { CLE_COMPTES_EXCLUS, estExclu, basculerExclu } from '../../api/_lib/comptes-exclus.js';
import { PLATEFORMES_COMPTES, etatCompteLie, etatCompteLbc, ageLecture, nomCompteLie, libelleEtat } from '../comptesLies.js';
import { contactEmail, CONTACT_A_VENIR } from '../contact.js';
import { preuveSuppression, nomFournisseur } from '../../api/_lib/preuve-connexion.js';   // (11 nov., lot suppression-oauth)
import { normAdresse, ADRESSE_COLLECTRICE, estAdresseCollectrice } from '../../api/_lib/proprietaire-email.js';
import { photoACacherSelon, poserReglesStream, normaliserRegles, masquerTexteStream, regleApercu, ligneACacher, CATEGORIES as STREAM_CATEGORIES, LISTES as STREAM_LISTES, nettoyerMots, CLE_STREAM_REGLES } from '../modeStream.js';
import { noterTicketDiscord } from '../communaute/discordAttente.js';
import { CLE_MODELES } from '../modelesDescription.js';
import { MesModeles } from '../ModelesDescription.jsx';
import { CLE_PUBLIER_REGLAGES } from '../publier/reglagesPublier.js';   // (15 déc., publier-prepare-robot) Réglages → Mise en ligne
import { useFaitsAgir } from '../agir/porte.js';
const ReglagesPublier = lazySur(() => import('../publier/ReglagesPublier.jsx'));
import { nomFormatImpression } from '../impression/nomFormat.js';   // (12 déc., lot parametres-propres) un seul nom par format
import { formatRetenu } from '../impression/lotSimple.js';
import { lireSitesPresents } from '../importSites.js';   // (12 déc., parametres-propres) « Mon historique » : seulement s'il y a un autre site
import { lireModele as lireModeleNumeros, ecrituresModele as ecrituresModeleNumeros, exempleModele as exempleModeleNumeros, CLE_MODELE as CLE_MODELE_NUMEROS } from '../etiquetage/modeles.js';
import EtiquetageReglage from '../etiquetage/EtiquetageReglage.jsx';   // (19 nov., lot stock-etiquetage) la méthode d'étiquetage
import { CLE_ETIQUETAGE, CLE_PREFIXE, CLE_QUI, CLES_METHODE, methodeDe } from '../etiquetage/methode.js';
import { lireNombreComptes, EVT_COMPTES_TOTAL } from '../aDistance/comptesTotal.js';   // (13 déc., constat 30)
import { ReglageAccordNumeros } from '../numeros/PropositionsNumeros.jsx';   // (30 déc.) « Toujours accepter les numéros de VRM »
import { CLE_NUMERO_ECRIT, lireReglageNumeroEcrit, lireNumeroEcrit as lireNumeroEcritRegle, lireNumeroTexte, apercuNumeroEcrit, basculerOu, OU_NUMERO, NOM_OU, motifValide } from '../numeroEcrit.js';
// (9 nov.) Les sources cochées (« Où est ton numéro ? ») passent à chaque lecture.
const lireNumeroEcritReglages = (o) => lireNumeroEcritRegle({ ou: lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).ou, ...o });
import { CLE_AFFICHAGE, CLE_JE_VENDS, motsVendeur, lireReglageAffichage, lireReglageJeVends, SEUIL_VENTES_SIMPLE, JOURS_VENTES_SIMPLE, reglageJeVendsDepuisChoix, nomsCategories } from '../profilVendeur.js';
import { CLE_REGLAGE_ETIQUETTE, PLACES as PLACES_ETIQUETTE, FORMES as FORMES_ETIQUETTE, QUESTIONS as QUESTIONS_ETIQUETTE, ANNONCE_EXEMPLE, lireReglageEtiquette, etiquetteDe, poserEtiquette, proposition as propositionEtiquette } from '../etiquetteNumero.js';
import { bilanThermique } from '../App.jsx';   // (11 nov., lot thermique) ce que l'aperçu a fait
import { CLE_MESURE_DEMARRAGE, CLE_MESURE_COUPEE, mesureCoupee as mesureCoupeeLue } from '../mesureDemarrage.js';   // (16 nov., satisfaction-clients)
import { SYNC_KEYS } from '../App.jsx';
import { versionNumerotation, SAUVEGARDE_AVANT_REMISE, erreurAuthLisible, useCleSynchro, lireMasquesVinted, objetCleLue, ANNONCES_RETIREES, AUTH, AUTH_REDIRECT, RECHERCHE_OUVERTURE, Avancement, BUILD_ID, Bouton, BrandMark, C, CE_QUE_VOIT_UN_MEMBRE, CLOISONNE, SCHEMA_MESURE, DEMANDE_ADRESSES, DEMANDE_REGLAGE_SOUS, DEMANDE_SAISIE_PRIX, DEMANDE_SIGNALEMENTS, DOCS_LEGAUX, EQUIPE_NON_INSTALLE_TXT, EXT_ATTENDUE, FermeAuRetour, GuideReglage, IMPR_MODES, Icon, IconeReglage, LignePanne, ListeComptes, MESSAGES_RETIRES, MFA_TROP, MM_PT, MULTI_USER, NAV, OAUTH_PROVIDERS, PRIX_CGV_LISIBLE, PhotoVinted, Pourquoi, REGIMES_FISCAUX, regimesFiscaux, REGLAGE_PAS_LU, SB_CONFLICT, SEL_EBAY_ANNONCES, SUPABASE_KEY, SUPABASE_URL, ScreenHead, Segmente, SheetShell, TAUX_URSSAF_DEFAUT, TEXTE_DELAI_EMAIL_BOUTON, ZOOM_KEY, _apercuEcrit, _ecoutesApercuEcrit, _failedLocalSaves, _reglagesEcoute, _reglagesRates, _saveTimers, _settingsConfirmed, _settingsRevision, _syncInfo, aLaDemande, aPayerUrssaf, actionEquipe, annonceLbcALui, annonceLbcEnVente, annoncesLbcVendues, appelEbay, applyZoom, archiveNumeros, askConfirm, askText, authSetPassword, authReauthDemander, authSignOut, avecRetour, bordereauFormatKey, brouillonsParametres, casesCgvCochees, casesPaiementCochees, choisirVueEquipe, cleNum, cloudPush, codePerime, compterReglesEbay, comptesLbcProuves, comptesLbcSession, contexteSignalement, EcrireSupportFeuille, corpsCompteEbay, dateJourFr, delaiDemandeEmail, deleteVintedAccount, dessinerPdf, ecrireLigneAccompagnement, enTeteSession, estRelaisApple, extEnRetard, extSait, fetchVintedAccounts, fetchVintedListings, harvestTs, imprMode, imprimanteChoisie, isCloudReady, lbcListingsSession, lectureEcriteLbc, lienEbay, lireAbonnement, lireAchatsLies, lireBaseRelue, lireCapturesDetail, lireComptaSynchro, lireComptesEbay, lireDeclarations, lireEbayTous, lireEquipe, lireLigneAccompagnement, lireLignesDuCompte, lireMisDeCote, lireModelesRanges, lirePdfLigne, lireReglage, lireTout, load, makeChallenge, makeVerifier, mapMailError, mfaAppel, mfaInjoignable, mfaLireFacteurs, mfaVerifierCode, mfaVerifierCodeParmi, nomAppareil, numeroReprenable, numerosVcEffectifs, onCloudReady, onSyncChange, onVmrExt, ouvrirEmailsRelier, ouvrirStripe, phrasePersonne, poserBordereau, poserReglesStreamEnAttente, poserStream, prefixeNumeros, prixLisible, providerEnabled, readZoom, regimeFiscal, relierBoiteDe, save, sbAuth, signalerComptesEbay, sondeLectureSansCompte, tauxUrssaf, telechargerFichier, textePerime, texteReglesQuiRestent, toast, typeBordereau, typeCompteVinted, uidsLies, useComptesAutresSites, useComptesExclus, useEstProprietaire, useEtatEmailsComptes, useMisDeCote, useReglesStream, useSecondesRestantes, useStateCle, useStream, vcCarte, vintedDeChrome, vmrAuthEtat, vmrExtPresent, vmrExtVersion, withOwner, writeSession, zoneEtiquette, AideEcran, masquerPourEnvoi, useProfilVendeur, oauthStart, nomFournisseurOAuth, seDeconnecter, ecrireCopieLocale, poserPresentation, usePresentation, _poserVisionneuse, askChoix } from '../App.jsx';
import { BlocComptesMuets, CaseCgv } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran

// (8 nov.) En tête (hors des morceaux recollés) : App.jsx importe déjà ces deux noms ; recollé
// dans le texte de l'app (`_source-app.cjs`), l'import les déclarait deux fois.
import { installerExtensionIci, boutiqueOrion } from '../navigateurExtension.js';
// (19 déc., offres 20/25) Solo et Pro : deux cartes ; Solo = une plateforme, choisie en un toucher.
import { ChoixFormule, annuelDe, choisirPlateforme, plateformeChoisie, montantCourt } from '../abonnement/PlansSoloPro.jsx';
import { ApercuProrata, eurosApercu } from '../abonnement/ApercuProrata.jsx';   // (26 déc.) ce que tu paies en changeant d'offre
import { changerAvecApercu, lireApercu } from '../abonnement/apercuProrata.js';
import { RecapPaiement } from '../abonnement/RecapPaiement.jsx';   // (23 déc.) le prix payé : UN composant pour tous les écrans de paiement
import { OffresSoloPro, phraseEssai, joursEssai } from '../abonnement/OffresVitrine.jsx';
import { avecPlanPaye, illimiteOuvertAuxClients } from '../../api/_lib/plan-regle.js';
import { sensChangement } from '../../api/_lib/changement-offre.js';   // (23 déc., lancement) monter tout de suite, descendre en fin de période
import { SiteAbonne, siteParDefaut } from '../abonnement/VersionsSite.jsx';   // (24 déc., Julien) deux offres à chaque prix : Vinted et eBay
import { ChoixForfait } from '../abonnement/ChoixForfait.jsx';   // (21 déc. soir) « Choisis ton offre »   // (21 déc.) les offres à l'écran, hors du démarrage
import { lignesQuotas, ligneComptes, offreSuivante } from '../abonnement/offresApp.js';   // (20 déc.) « 3/5 ce mois-ci » du Gratuit ; (21 déc.) comptes Vinted, offre suivante
import { ProposerOffre } from '../abonnement/ProposerOffre.jsx';   // (21 déc. nuit) LA proposition d'offre de l'app
import SujetOffre from '../abonnement/SujetOffre.jsx';   // (26 déc.) ce qui a mené ici, le tuto à côté
import { prendreOffreDemandee, prendreSujetDemande } from '../abonnement/ouvrirOffres.js';
import { passerPorteSite } from '../navigation/porteSite.js';   // (1er janv. 2027) relier eBay hors de son offre : la feuille de l'offre
import { fonctionFermeeIci } from '../abonnement/plateformeOffre.js';   // (21 déc. nuit) l'offre demandée par une proposition
import { BoutonBase } from '../composants/Bouton.jsx';
import { NOMS_PLATEFORMES_SOLO } from '../../api/_lib/plan-regle.js';
import { PRIX_PRO_MOIS, ESSAI_JOURS } from '../accueil-reglages.js';
import { periodeEssai } from '../accueilReste/essaiBilan.js';   // (15 déc.) la durée de CET essai (3 j, ou 7 pour un essai d'avant)
import { publierAbonnement, suivreAbonnement } from '../abonnement/etatAbonnement.js';
import { quitterPush, poserPushCoupe } from '../pushAppareil.js';
import { prendreDemandeResiliation, EVT_RESILIER_DEMANDE } from '../abonnement/resilierDirect.js';
import { lignePermise } from '../abonnement/retractationVue.js';
import { OffreDessus, AnnuelPropose, ProlongerEssai } from '../abonnement/MonteeOffre.jsx';   // (24 déc.) l'offre du dessus, son essai, l'annuel, la prolongation
import { offreDessous, ouvertesDe, mentionTva } from '../abonnement/montee.js';   // (24 déc.) l'offre du dessous à la résiliation, la mention TVA
import { MentionTva, prechargerEditeur } from '../abonnement/MentionTva.jsx';   // (24 déc.) la mention TVA à côté de chaque prix   // (22 déc., audit légal) « Résilier » en 3 touchers
prechargerEditeur();   // (30 déc.) l'éditeur chargé avec Paramètres, avant ses prix (src/abonnement/MentionTva.jsx)

// (8 nov.) « Vérifier mon installation » : le même contrôle que le guide de démarrage (src/guideDemarrage.js).
import { VerifierInstallationApp } from '../App.jsx';
import { ChoixVoirComme } from '../abonnement/VoirComme.jsx';   // (23 déc.) « Voir comme », propriétaire seul

// ⟦← App.jsx #1⟧
import SuiviComptes from '../SuiviComptes.jsx';
import SanteComptes from '../SanteComptes.jsx';   // (11 nov., lot sante-comptes)
// (8 nov.) Paramètres → « Tout va bien ? » (garde-fous de la capture, api/_lib/garde-capture.js).
import { ToutVaBien } from '../ToutVaBien.jsx';
import ARegler from '../designV2/ARegler.jsx';   // (19 nov.) « choses à trancher », comptes, santé : derrière « Tout va bien ? »
import { VeilleJournee } from '../VeilleJournee.jsx';   // (15 nov., refonte-journee) le contrôle de cette nuit quitte Ma journée pour « Tout va bien ? »
import { SanteDonnees } from '../SanteDonnees.jsx';
import HistoriqueVinted from '../ImportDepart.jsx';
import HistoriqueSites from '../HistoriqueSites.jsx';   // (11 nov., lot import-historique-sites) Leboncoin, Vestiaire, eBay : la même carte (ext. 5.365)   // (11 nov., lot import-depart) l'historique Vinted, compte par compte (ext. 5.344)
import { BoutonExtension } from '../BoutonExtension.jsx';
import { lienPanneau, ouvrirPanneau } from '../ouvrirPanneau.js';
import { automatismesAllumes } from '../automatisationsEtat.js';
import { bleamDe as bleamDeReglages } from '../reglagesAutoLigne.js';   // (15 déc., revue C) le compte des automatismes = celui de l'écran « Automatismes »   // (20 nov., décision de Julien) le mode vacances : dans l'extension
import SecuriteComptes from '../SecuriteComptes.jsx';   // (11 nov., lot securite-vinted) la sécurité des comptes Vinted et Vestiaire (ext. 5.366)
import CopieAnnonces from '../CopieAnnonces.jsx';   // (12 nov., sécurité des comptes) un zip d'annonces par compte
// (21 nov., ux-reglages) plus rendue : la rangée « Double vérification » dit l’état — import CarteDoubleVerif from '../CarteDoubleVerif.jsx';
import { ReglageCodeLocal } from '../VerrouCode.jsx';   // (14 nov., lot 127) code à 4 chiffres, sur cet appareil
import { ReglageLienAide } from '../LienAide.jsx';      // (14 nov., lot 120) lien temporaire pour l'aide
import { ReglageFormatColis } from '../iaCinq/IaCinq.jsx';   // (22 déc., ia-cinq-idees) le format de colis : un réglage, aucune question
import { CLE_FORMAT_COLIS } from '../iaCinq/formatColis.js';
import { ReglageCarteMerci, CLE_CARTE_MERCI } from '../CarteMerci.jsx';   // (14 nov., lot 130) carte de remerciement   // (12 nov.) « Protège ton compte VRM »
import { JaugesComptes } from '../JaugeActions.jsx';   // (10 nov., lot G) la jauge des 50 actions/h, compte par compte
import { PanneauDiscretion } from '../Discretion.jsx';   // (12 nov., ext. 5.370) plafond du jour, vérification, freins des 7 jours   // (10 nov., lot G) la jauge des 50 actions/h, compte par compte
// ⟦→ ecrans/Ebay.jsx #3⟧
import { etatExtensionAffichage, etatDerniereLecture } from '../etatConnexions.js';
// ⟦← App.jsx #2⟧
import { filtrerReglages } from '../rechercheReglages.js';
// (15 nov.) Paramètres rangés par ce que le vendeur veut faire : dix catégories (src/parametres/categories.js).
import { rangerParCategorie, rangeeDuLien, categorieDe, VALEUR_DE_CATEGORIE, SECTIONS_PARAMETRES } from '../parametres/categories.js';
import { usePorteeApp } from '../abonnement/usePorteeApp.js';   // (24 déc.) la portée de l'app (9,99 €)
import { reglageOuvertIci } from '../abonnement/porteApp.js';
// (23 déc., navigation « comme Boursorama ») Les réglages PAR SITE : une rangée de site sort du général et vit dans « Réglages Vinted »
// / « Réglages eBay » (src/navigation/reglagesSites.js, scripts/audit-reglages-sites.cjs) ; les réponses suggérées, un interrupteur par site.
import { estReglageDeSite, idsDuSite, SITES_REGLAGES, EVT_REGLAGES_SITE, demandeReglagesSite } from '../navigation/reglagesSites.js';
import { SUGG_CLE, pucesAffichees, poserSuggestions } from '../messages/suggestionsSites.js';
import { contexteOnglets } from '../ongletsChoix.js';
import { sitesNiveau1 } from '../navigation/espaces.js';
import { ORDRE_V4, VALEUR_V4, APERCU_V4, ACCUEIL_LIGNES, SOUS_PAGES_V4, APRES_PANNEAU_V4, PARENT_V4, NOMS_V4, dispositionV4, groupesSousPageV4 } from '../parametres/categoriesV4.js';
import { Etats, CarteCategorie, BoutonAide } from '../parametres/Apercu.jsx';   // (26 déc.) la page d'accueil de Paramètres
import '../natif/parametres-refaits.css';   // (10 déc., budget de vitesse) hors du démarrage
import '../natif/v4-parametres.css';
import '../parametres/reglages-v20.css';   // (31 déc., v20) marges, choix longs, état choisi
import { Puce } from '../natif/Puce.jsx';   // (11 déc., intégration) la période du journal : une puce native   // (9 déc., maquettes v4 25–45 validées) le dessin des Paramètres au téléphone et à l'ordinateur
import { reglePlanCourante } from '../abonnement/planVentes.js';   // (15 nov., verre 2) « Pro » sur la carte Mon compte
import { AlerteParametresVue, useChosesARegarder } from '../parametres/AlerteParametres.jsx';
import { useARegler } from '../aRegler.js';
import { panneauMonte, DELAI_VEILLE_MS } from '../parametres/monterPanneau.js';
import { AFaireSite } from '../plateformes/AFaireSite.jsx';   // (14 nov.) « Ouvrir le paiement · N › » du propriétaire
import { preparerApercusModes } from '../apercusBordereaux.js';
import { CLE_IMPRESSION, FORMATS_THERMIQUES, TAMPONS, ENCRES, CONTRASTES, MARGE_MAX_MM, AUTRE_MIN_MM, AUTRE_MAX_MM, reglageImpression, papierThermique, fmtMm, DPIS, moduleMinMm } from '../impression/thermique.js';
import { CarteReglerImprimante, PageTestImprimante, DEMANDE_REGLER } from '../impression/ReglerImprimante.jsx';   // (9 déc., lot thermique-imprimante)
// (11 nov., lot thermique) — ci-dessus ; (9 déc.) PourquoiNatif est importé plus bas
import { fabriquerBordereau } from '../impression/bordereauExemple.js';
import TamponsBordereaux from '../parametres/TamponsBordereaux.jsx';   // (16 nov., lot tampons-parametres)
import { reglageTamponsChoisi, ecrireReglageTampons } from '../App.jsx';
// (23 déc., train app 6) Les plans qui ont un nom affiché (`offres.nom.*`) — une seule liste pour l'écran.
const PLANS_NOMMES = Object.freeze(['pro', 'extension', 'gratuit', 'illimite']);
import { avecChoix as avecChoixTampons, modeDuContenu, contenuDuMode } from '../impression/tampons.js';
import { actionsReglages } from '../reglagesActions.js';
// ⟦← App.jsx #3⟧
import ConnexionsCompte from '../auth/ConnexionsCompte.jsx';
import { grouperAppareils } from '../appareilsGroupes.js';
// ⟦← App.jsx #4⟧
// (9 nov.) Le profil fiscal (src/profilFiscal.js) : la famille « Rappels » dit si l'URSSAF en fait partie.
import { useExemplesVendeur, vendActuel } from '../App.jsx';   // (11 nov., lot DJ2) exemples selon ce qu'il vend
import {TYPES_VRM as TYPES_FLUX_VRM,typeAllume as typeFluxAllume} from '../../api/_lib/vinted-flux.js';
import {FAMILLES as FAMILLES_NOTIF,familleActive as familleNotifActive,reglageCalme,heureValide,reglageSoir,HEURES_SOIR,resumeSoirActif,reglageJours,JOURS_SEMAINE,jourCalme,CAPTE_TYPES,capteActif} from '../../api/_lib/notif-textes.js';
import {reglageSeuilAvis,SEUILS_AVIS,SEUIL_AVIS_DEFAUT,avisTousAllume} from '../avisNegatif.js';   // (11 nov.) le seuil « avis négatif » (push_prefs.avisSeuil)
import { useOrdreSites, poserOrdreSites, SITES_ACCUEIL } from '../accueilSites.js';   // (17 déc.) « Accueil personnalisé » : l'ordre des sites
import { MarqueSite as MarqueSiteOrdre } from '../plateformes/MarqueSite.jsx';   // (17 déc.) « Ordre des sites » : la tuile claire, comme Mes sites et Déclarer
import {fenetreGroupe,FENETRES as FENETRES_GROUPE} from '../../api/_lib/notif-groupe.js';
// ⟦← App.jsx #5⟧
import GuideIphone, { useGuideIphone } from '../GuideIphone.jsx';
// (6 nov.) « Recevoir les SMS Mondial Relay » : jeton, adresse, pas-à-pas Raccourcis (api/_lib/sms-mondialrelay.js).
import SmsColisSetting from '../SmsColis.jsx';
import AgendaEcheances from '../composants/AgendaEcheances.jsx';   // (10 nov., lot H)
import { DEMANDE_APPAREIL } from '../appareilNouveau.js';               // (10 nov., lot H)
import RaccourcisSiri from '../RaccourcisSiri.jsx';
import { etatJetonSms } from '../smsColis.js';
// ⟦← App.jsx #6⟧
import PhotoProfil,{AvatarCompte,relireFiche} from '../profil/AvatarPersonnel.jsx';
import {identitesReliees} from '../profil/identiteProfil.js';
// ⟦← App.jsx #7⟧
// (6 nov., vitesse 2) qrMfa (et son générateur de QR, ~50 Ko) : importé à la demande, à l'activation.
import {conflitAdresseCompte} from '../receptionEmail.js';
// ⟦← App.jsx #8⟧
import EspaceEmails from '../EspaceEmails.jsx';
// ⟦← App.jsx #9⟧
import { feuillesExport, fichiersExport, zipStocke, nomExport, fichierSheets, FEUILLES_SHEETS } from "../exportDonnees.js";
import { toutesMesDonnees } from "../exportRgpd.js";
import { EffacementPrevu } from "../abonnement/EffacementPrevu.jsx";   // (30 déc.) données effacées après 6 mois sans abonnement
import { autreNumerotation } from "../restaurerFichier.js";
import { telechargerTout, lireSauvegarde as lireToutTelecharger, planRestauration } from "../toutTelecharger.js";
import { ACCES_OFFERT as ACCES_OFFERT_PURGE } from "../accueil-reglages.js";
import { SauvegardeDonnees } from '../SauvegardeDonnees.jsx';
import { lecteurPdfBordereau, lireSauvegarde, zipSauvegarde } from '../sauvegardeDonnees.js';   // (15 nov., lot argent-plus) « Télécharger toutes mes données »   // (12 nov.) RGPD : toutes ses données
// ⟦← App.jsx #11⟧
import { MesuresTerrain } from "../composants/MesuresTerrain.jsx";
import { PlantagesTerrain } from "../composants/PlantagesTerrain.jsx";
import { EnTestAdmin } from "../canal/EnTestAdmin.jsx";   // (22 déc.) canal test : Administration → « En test »
import { CanalTesteur, EssaiCanal } from "../canal/CanalTesteur.jsx";
import { useTesteur } from "../canal/etat.js";
import { TableauProprietaire } from "../composants/TableauProprietaire.jsx";
import { usageAutorise } from '../usage/collecte.js';   // (18 déc.) « Aider à améliorer VRM » (src/usage/)
import { CLE_CHOIX_USAGE, CLE_LOT_USAGE } from '../usage/regle.js';
const ReglagesVisibilite = lazySur(() => import('../communaute/Visibilite.jsx'));   // (26 déc.) « Me montrer » : la carte et le classement
const ConnexionsTout = lazySur(() => import('../connexions/Connexions.jsx'));   // (21 déc., parametres-clairs) « Connexions » : tout ce qui se branche à VRM
const ReglagesRobot = lazySur(() => import('../robot/ReglagesRobot.jsx'));   // (19 déc., app intelligente) « Le robot »
const PilotageUsage = lazySur(() => import('../composants/PilotageUsage.jsx'));   // (18 déc.) « Pilotage » : propriétaire seul
const VueEnsemble = lazySur(() => import('../admin/VueEnsemble.jsx'));   // (20 déc.) « Vue d'ensemble » en tête de Pilotage : propriétaire seul
const AdminTechnique = lazySur(() => import('../composants/AdminTechnique.jsx'));   // (19 déc.) « Technique et statistiques » : propriétaire seul
const Statistiques = lazySur(() => import('../admin/Statistiques.jsx'));   // (22 déc., lot admin-stats) « Statistiques » à onglets : propriétaire seul
import { SimulationCompte } from "../SimulationCompte.jsx";
import { OuvrirPaiements } from "../composants/OuvrirPaiements.jsx";   // (12 nov.) propriétaire seul
import { GroupeIos, RangeeIos } from '../composants/Ios.jsx';
import { IaEnLigneCompteur } from '../abonnement/IaEnLigneCompteur.jsx';   // (22 déc., lot ia-en-ligne)
import Partenaires from '../partenaires/Partenaires.jsx';
import { ParrainsAVerser, CarteFilleul, useFilleulParraine } from '../parrainage/EcranParrainage.jsx';   // (25 nov.) le parrainage à 20 % : son écran, la vue de Julien   // (15 nov.) le programme partenaire, Julien seul
import { etatAbonnement, lienParrainage, lectureSeuleActive, EXPORT_FERME } from '../abonnement/etatAbonnement.js';
import { messageServeur } from '../abonnement/messageServeur.js';
import { prixChampsLangue, prixOffreLangue } from '../abonnement/prixLangue.js';   // (29 déc., revue abonnement) les prix de Stripe dans la langue de VRM   // (29 déc., revue abonnement) les refus des routes de paiement, dans la langue de VRM
import { nomEcran as nomEcranVeille } from "../../api/_lib/veille-plantages.js";
// ⟦← App.jsx #12⟧
import { VAPID_PUBLIC_KEY } from "../vapid.js";
// ⟦← App.jsx #13⟧
import TesDonnees from '../composants/TesDonnees.jsx';
import NavigateursExtension from '../NavigateursExtension.jsx';   // (23 nov.) les navigateurs de l'extension
import { deconnecterPartout, deconnecterAutres, cleConfirmationPartout, ligneJournal, filtrerJournal, comptesDuJournal, FILTRES_TYPE } from '../securiteCompte.js';
import { evenementsFactures, evenementsNumeros, evenementsNumerosDonnes, evenementsEmails, fusionnerJournal, filtrerPeriode, PERIODES_JOURNAL, depuisSeptJours, evenementsColisPartis, evenementsRetraitsPartout } from '../journalVrmPlus.js';
import { departsConstates } from '../colisPartis/regle.js';   // (11 déc., decisions-expliquees) les colis vus partir, publiés par Colis
import { CLE_FETE_REGLAGE, feteActive } from '../feteVente.js';   // (21 déc.) « Fête du robot » à chaque vente prouvée
import { CLE_REGLAGE_DECISIONS, reglageDecisions } from '../decisions/regle.js';   // (11 déc.) « Me dire ce que VRM décide »   // (11 déc.) factures, N° réattribués, e-mails rangés
import { CLE_JOURNAL_NUMEROS as CLE_JOURNAL_NUMEROS_VU } from '../historiqueNumero.js';
// ⟦← App.jsx #14⟧
import { DISCORD_ERREURS } from "../communaute/discordErreurs.js";
// ⟦← App.jsx #15⟧
import { ligneEmailsCompte } from "../emailsCompteLie.js";
// ⟦← App.jsx #16⟧
// La migration qui cloisonne les vendeurs, lue depuis LE fichier (pas recopiée) :
// deux copies finiraient par diverger, et c'est le genre de texte qu'on colle
// dans une base de production sans le relire.
// (11 nov., lot traduction) Les textes de Paramètres passent par `tr()` (src/i18n/index.js).
import { exemplesVendeur, CATEGORIES_AVEC_EXEMPLES, EXEMPLES_NEUTRES } from '../vocabulaireVendeur.js';
import { tr, trOu, monnaie, LANGUES, NOMS_LANGUES, langueCourante, choisirLangue, date as dateI18n, heure as heureI18n, localeCourante, choixLangueOuvert } from '../i18n/index.js';
import { modeEquipeOuvert } from '../modeEquipe.js';
// (17 déc.) Les textes de src/etiquetteNumero.js (module partagé avec l'extension : il reste en français) traduits AU RENDU.
const CLE_POURQUOI_NUM = { aucune: 'vrm', 'titre_fin|parentheses': 'listeDiscret', 'titre_fin|numero': 'liste', 'desc_fin|ref': 'annonceDiscret', 'desc_debut|numero': 'annonce' };
const placeNum = (p, c) => (p ? trOu(`pp17.num.${p.v}.${c}`, p[c]) : '');
// (17 déc.) L'annonce INVENTÉE de l'aperçu du N° (src/vocabulaireVendeur.js, partagé et audité : il reste en français) traduite
// au rendu : sa catégorie est retrouvée par IDENTITÉ de l'objet (jamais par son texte).
const annonceExempleTraduite = (a) => {
  if (!a) return a;
  const cle = a === EXEMPLES_NEUTRES.annonce ? 'neutre' : CATEGORIES_AVEC_EXEMPLES.find((k) => exemplesVendeur({ categories: [k] }).annonce === a);
  return cle ? { ...a, titre: trOu(`fin17.ex.${cle}.titre`, a.titre), description: trOu(`fin17.ex.${cle}.desc`, a.description) } : a;
};
const pourquoiNum = (prop) => { const k = CLE_POURQUOI_NUM[prop.place === 'aucune' ? 'aucune' : prop.place + '|' + prop.forme]; return k ? trOu('pp17.num.p.' + k, prop.pourquoi) : prop.pourquoi; };
import { ModaleAccessible } from '../natif/modaleAccessible.js';   // (28 nov., audit a11y O1) les fenêtres faites main
import { useLangue, trj } from '../i18n/react.js';
import { ReglagesAidesAccueil } from '../accueilReste/AccueilReste.jsx';   // (14 nov., idées 136 139 140 147)
import MIGRATION_SQL from "../../supabase/migrations/001-multi-utilisateurs.sql?raw";
import { accompagner } from '../accompagnement.js';   // (14 nov.) pendant, après, échec d'un geste (src/ui/Accompagne.jsx)
import { useDesignV2 } from '../designV2/reglage.js';   // (17 nov.) les composants du design du 17 nov. (le SEUL depuis le 19 nov.)
import { RangeeTouchable } from '../designV2/BoutonV2.jsx';   // (17 nov., phase 2) les rangées de Paramètres
import { Bouton as BoutonNatif, BoutonIcone as BoutonIconeNatif } from '../natif/Bouton.jsx';
import TelephoneOuOrdinateur from '../aide/TelephoneOuOrdinateur.jsx';   // (15 déc.) Aide → « Téléphone ou ordinateur ? »
import OrdinateurAllume from '../aide/OrdinateurAllume.jsx';   // (20 déc.) Aide → « Un ordinateur toujours allumé »
import { EVENEMENTS_SITES, SITES_NOTIF, siteNotifActif, basculerSite, evtNotifActif, basculerEvt } from '../../api/_lib/notif-sites.js';   // (17 déc.) « Notifications au choix »
import { LogoSite } from '../natif/LogoSite.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { ouvrirChoixNotifs, EVT_PREFS_NOTIFS } from '../notifications/ouvrir.js';
import { famillesChoix, nombreActives as nombreActivesChoix } from '../../api/_lib/notif-choix.js';   // (20 déc.) « Tes notifications » : chaque type, son aperçu, son interrupteur   // (17 déc.) « Notifications au choix » : la feuille d'un événement
import { Pourquoi as PourquoiNatif } from '../natif/Actions.jsx';   // (1er déc., lot debutant-5) les replis des Numéros de rangement
import SchemaNumero from '../composants/SchemaNumero.jsx';   // (1er déc., lot debutant-5) carton → annonce → bordereau
import { Glyphe as GlypheNatif } from '../natif/icones.jsx';
import { TuileRadio as TuileRadioNatif } from '../natif/Segmente.jsx';   // (24 nov., style-graphite) les tuiles de style
import { Groupe as GroupeNatif } from '../natif/Groupe.jsx';   // (21 nov., ux-reglages) Paramètres en liste groupée native
import { Rangee as RangeeNatif } from '../natif/Rangee.jsx';
import { STYLES as STYLES_CHOIX, styleLu, choisirStyle } from '../natif/styleChoix.js';   // (24 nov., style-graphite) les dix styles à essayer
import { prefixeLike } from '../motifLike.js';
import CoherencePanneau from '../coherence/CoherencePanneau.jsx';   // (11 déc., lot coherence-donnees) la liste des invariants
import { useFeuilleEtat } from '../reprise/useReprise.js';   // (15 déc., reprise-partout)
import ParcoursVintedPro from '../vintedProParcours/ParcoursVintedPro.jsx';   // (30 déc., lancement) le parcours Vinted Pro
import { IDS_DEMOS as IDS_DEMOS_R } from '../demos/regle.js';   // (20 déc., demos-anim) Réglages → Aide : les démos
// (21 nov., ux-reglages) « Comme l'iPhone » sur un iPhone, « Comme l'appareil » ailleurs (le même mode `auto`).
// (29 déc., revue-parametres #36) Le journal se regroupe et s'affiche au jour et à l'heure de PARIS (la règle de `jourParis`, qui filtre).
const jourJournal = (at) => { try { const d = new Date(at); const f = (o) => d.toLocaleDateString(localeCourante(), { ...o, timeZone: 'Europe/Paris' }); const n = Number(f({ day: 'numeric' }).replace(/\D/g, '')); return `${f({ weekday: 'long' })} ${n === 1 && langueCourante() === 'fr' ? '1er' : n} ${f({ month: 'long' })}`; } catch (_) { return ''; } };
const heureJournal = (at) => { try { return new Date(at).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const surIphone = () => { try { return /iP(hone|od)/.test(navigator.userAgent); } catch (_) { return false; } };
const libelleApparence = (m) => (m === 'auto' ? tr(surIphone() ? 'uxr.apparence.autoIphone' : 'uxr.apparence.auto') : tr('uxr.apparence.' + m));
// (29 déc., revue-parametres #40) UN ordre et UN nom pour l'Apparence, dans les pilules de la page et dans le panneau : « Auto » nommé
// pareil partout (le panneau dit en sous-titre ce qu'il suit, `phraseApparence`).
const ORDRE_APPARENCE = ['sombre', 'clair', 'auto'];
const nomApparence = (m) => (m === 'auto' ? tr('v4.pm.auto') : libelleApparence(m));
const phraseApparence = (m) => tr('uxr.apparence.' + m + '.phrase');

// ⟦← App.jsx #10⟧
const SuiviReceptionEmails = aLaDemande(() => import('../ReceptionEmails.jsx'));
const JournalEmails = aLaDemande(() => import('../JournalEmails.jsx'));
// (10 nov., lot AQ) Paramètres → Mes e-mails → « Mon adresse VRM » : la MÊME feuille, ouverte d'une ligne.
const FeuilleAdresseVrm = aLaDemande(() => import('../AdresseReception.jsx').then((m) => ({ default: m.FeuilleAdresseReception })), true);
// (10 déc.) « Recevoir tes ventes Vestiaire, Leboncoin et eBay par e-mail » : le guide (src/GuideVentesEmail.jsx), à la demande.
const FeuilleGuideVentesEmail = aLaDemande(() => import('../GuideVentesEmail.jsx'), true);
// ⟦← App.jsx #17⟧
// Un nom déjà pris (GoTrue refuse deux facteurs au même nom pour un compte) :
// comparé sans casse ni espaces de bord, pour ne pas laisser « iPhone » et
// « iphone » côte à côte — on ne saurait plus lequel retirer.
const nomAppareilPris = (nom, verifies) => {
  const k = String(nom || '').trim().toLowerCase();
  return !!k && (verifies || []).some((f) => String((f && f.friendly_name) || '').trim().toLowerCase() === k || nomAppareil(f).toLowerCase() === k);
};
// ⟦← App.jsx #18⟧

const lireConnexionsOAuth = async()=>{
 try{const r=await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers:{apikey:SUPABASE_KEY,...enTeteSession()},signal:signalDelai(15000)});if(!r.ok)return null;const j=await r.json();return Array.isArray(j.identities)?identitesReliees(j):null;}catch(_){return null;}
};
// (11 nov., lot DJ6) « Délier » Google/Discord : sur son clic, confirmé ; jamais la dernière façon de se connecter.
// (11 nov., lot connexions-oauth) La fiche est RELUE au clic (le compte affiché peut dater) ;
// règle et phrases : src/auth/delierOAuth.js (refus de GoTrue traduits, e-mail qui change dit).
const oauthDelier = async (provider, id) => {
 const nom=nomFournisseurOAuth(provider);
 let fiche=null;
 try{const r=await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers:{apikey:SUPABASE_KEY,...enTeteSession()},signal:signalDelai(15000)});if(r.ok)fiche=await r.json();}catch(_){fiche=null;}
 const plan=planDelier(fiche,provider,id);
 if(!plan.ok)return{ok:false,error:plan.error};
 if(!(await askConfirm({title:`Délier ${nom} ?`,desc:plan.avertissement,ok:'Délier',cancel:'Annuler'})))return{ok:false};
 try{const r=await fetch(`${SUPABASE_URL}/auth/v1/user/identities/${encodeURIComponent(plan.id)}`,{method:'DELETE',headers:{apikey:SUPABASE_KEY,...enTeteSession()},signal:signalDelai(15000)});
  if(!r.ok){const j=await r.json().catch(()=>({}));return{ok:false,error:refusDelier(r.status,j,provider)};}
  // Supabase a pu remplacer l'e-mail du compte : la session affichée le suit (relu, jamais deviné).
  try{const f=await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers:{apikey:SUPABASE_KEY,...enTeteSession()},signal:signalDelai(15000)});const u=f.ok?await f.json():null;
   if(u&&u.id===AUTH.user?.id&&typeof u.email==='string'&&u.email&&u.email!==AUTH.user?.email&&AUTH.session)writeSession({...AUTH.session,user:{...AUTH.session.user,email:u.email}});}catch(_){}
  try{relireFiche(AUTH.user?.id);}catch(_){}return{ok:true};
 }catch(_){return{ok:false,error:'Le retrait n’a pas pu être confirmé. Réessaie.'};}
};
const oauthRelier = async provider => {
  try{const verifier=makeVerifier();const r=await preparerLiaisonOAuth({provider,enabled:providerEnabled(provider),token:AUTH.session?.access_token,owner:AUTH.user?.id,base:SUPABASE_URL,cle:SUPABASE_KEY,origine:window.location.origin,verifier,challenge:await makeChallenge(verifier),essai:nouvelIdEssai()});if(r.ok)window.location.assign(r.url);return r;}catch(_){return{ok:false,error:'Impossible de préparer cette connexion. Réessaie.'};}
};
// ⟦← App.jsx #19⟧

// Changer son adresse email. Supabase envoie une confirmation aux DEUX adresses
// (l'ancienne et la nouvelle) quand « Secure email change » est actif : tant que
// les deux liens ne sont pas ouverts, l'ancienne reste la bonne. On le dit.
const authSetEmail = async (email) => {
  const tok = AUTH.session && AUTH.session.access_token;
  if (!tok) return { ok: false, error: tr('cc.email.reconnecte') };
  try {
    // Le lien de validation de la nouvelle adresse ramène sur l'app (`avecRetour`).
    const res = await fetch(`${SUPABASE_URL}/auth/v1/${avecRetour('user')}`, {
      method: 'PUT',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: String(email).trim().toLowerCase() }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const brut = j.msg || j.message || `Erreur ${res.status}`; return { ok: false, error: mapMailError(brut), attente: delaiDemandeEmail(brut) }; }
    // (24 déc., lot comptes-confiance) Supabase garde l'ANCIENNE adresse tant que le lien envoyé à la nouvelle n'est pas
    // ouvert (`new_email` = l'adresse en attente) : l'écran le dit, jamais « c'est changé » avant la confirmation.
    return { ok: true, enAttente: typeof j.new_email === 'string' && j.new_email ? j.new_email : String(email).trim().toLowerCase() };
  } catch (_) { return { ok: false, error: tr('cc.email.reseau') }; }
};
// (24 déc., lot comptes-confiance) ÊTRE PRÉVENU DES PANNES (vrm.center/statut) — opt-in, par e-mail, au début et à la fin
// d'un incident ; chaque e-mail porte « ne plus être prévenu » en un clic (api/_lib/statut-abonnes.js).
// Trois états : undefined en cours · null pas su · true / false lu.
function useAboStatut() {
  const [abo, setAbo] = React.useState(undefined);
  const [occupe, setOccupe] = React.useState(false);
  React.useEffect(() => {
    let vivant = true;
    if (!AUTH.user) { setAbo(null); return undefined; }
    fetch('/api/compte?mode=statut-abonnement', { headers: enTeteSession(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (vivant) setAbo(j && j.ok && typeof j.abonne === 'boolean' ? j.abonne : null); })
      .catch(() => { if (vivant) setAbo(null); });
    return () => { vivant = false; };
  }, []);
  const basculer = async () => {
    if (occupe || typeof abo !== 'boolean') return;
    const voulu = !abo;
    setOccupe(true);
    let ok = false;
    try {
      const r = await fetch('/api/compte?mode=statut-abonnement', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ abonne: voulu }) });
      const j = r.ok ? await r.json().catch(() => null) : null;
      ok = !!(j && j.ok && j.abonne === voulu);
    } catch (_) { ok = false; }
    setOccupe(false);
    if (ok) { setAbo(voulu); toast(tr(voulu ? 'cc.statut.active' : 'cc.statut.coupe')); }
    else toast(tr('cc.statut.pasEnregistre'));
  };
  return { abo, occupe, basculer };
}
// L'adresse qui attend sa confirmation (`new_email` de Supabase) : '' aucune · null pas su (jamais « aucune » sur une lecture ratée).
const lireEmailEnAttente = async () => {
  const tok = AUTH.session && AUTH.session.access_token;
  if (!tok) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}` }, cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    if (!j || typeof j !== 'object' || !j.id) return null;
    return typeof j.new_email === 'string' ? j.new_email : '';
  } catch (_) { return null; }
};
// ⟦← App.jsx #20⟧
function SignalerProblemeFeuille({ ecran, ...props }) {
  return <SignalerProblemeFeuilleBase Feuille={SheetShell} Bouton={Bouton} entetes={enTeteSession} masque={masquerPourEnvoi} contexte={() => contexteSignalement(ecran)} {...props}/>;
}
// ⟦← App.jsx #21⟧
function ModelesSetting() {
  const [modeles, setModeles] = useStateCle(CLE_MODELES, () => lireModelesRanges());
  React.useEffect(() => onCloudReady(() => setModeles((l) => (l && l.length ? l : lireModelesRanges()))), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const poser = (l) => { setModeles(l); save(CLE_MODELES, l); };
  // (10 nov., lot Y) Supprimer = à la corbeille 30 jours (pilule « Annuler » 5 s) : la feuille ne retire
  // rien elle-même (`confirmer` rend false), le geste le fait sur la valeur rangée.
  const aLaCorbeille = (m) => {
    const L = load(CLE_MODELES, []); const i = Array.isArray(L) ? L.findIndex((x) => x && String(x.id) === String(m.id)) : -1;
    if (i < 0) return true;
    gesteCorbeille({ type: 'modele', libelle: m.nom || '', morceaux: [{ k: CLE_MODELES, type: 'element', idCle: 'id', id: L[i].id, index: i, avant: L[i] }] }, { [CLE_MODELES]: setModeles });
    return false;
  };
  return <MesModeles modeles={modeles} onChange={poser} confirmer={aLaCorbeille}/>;
}
// (15 déc., publier-prepare-robot) « Mise en ligne » : description type, sites habituels, brouillon d'abord — une ligne
// synchronisée (`vrm_publier_reglages`), écrite sur SON toucher seulement ; les comptes Leboncoin / Vestiaire sont ceux que
// l'extension a vus dans ses onglets (la porte connaît leurs noms), comme « Où vendre ».
function PublierReglagesSetting({ comptes }) {
  const [v, setV] = useStateCle(CLE_PUBLIER_REGLAGES, () => load(CLE_PUBLIER_REGLAGES, null));
  React.useEffect(() => onCloudReady(() => setV((x) => x || load(CLE_PUBLIER_REGLAGES, null))), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const faits = useFaitsAgir();
  const l = (comptes || []).filter((a) => a && a.vinted_user_id).map((a) => ({ site: 'vinted', uid: String(a.vinted_user_id), login: a.label || a.login || '' }));
  for (const site of ['leboncoin', 'vestiaire']) {
    const noms = (faits && faits.noms && faits.noms[site]) || {};
    const ids = new Set(Object.keys(noms));
    for (const p of Array.isArray(faits && faits.presences) ? faits.presences : []) for (const c of (p && p.comptes) || []) if (c && c.site === site && c.id) ids.add(String(c.id).replace(/^(lbc-account|vc):/i, ''));
    for (const id of ids) l.push({ site, uid: id, login: noms[id] || '' });
  }
  return <React.Suspense fallback={null}><ReglagesPublier valeur={v} comptes={l} entetes={enTeteSession} onChange={(x) => { setV(x); save(CLE_PUBLIER_REGLAGES, x); }}/></React.Suspense>;
}
// ⟦← App.jsx #22⟧

// ── EFFACEMENT CIBLÉ DES DONNÉES D'UN COMPTE (récupérable) ───────────────────
// Julien, 3 octobre : « sur supprimer ce compte, on doit pouvoir sélectionner
// si on veut tout enlever, la compta, les ventes, les achats, les annonces ».
// Et sa précision qui fixe TOUTE la sémantique : « si je veux récupérer mes
// données, je reconnecte simplement l'extension sur le compte Vinted ».
// ⇒ Donc ce geste n'écrit JAMAIS `vrm_blocked_accounts` (sinon l'extension
//    refuserait de recapter — l'inverse de ce qu'il veut). Il VIDE les lignes
//    choisies (`{supprime:true}`, le DELETE ne marche pas sur `app_data`, §
//    deleteVintedAccount) ; une re-capture les réécrit (listePlusRiche repart
//    d'un `nItems` absent → écrit). Le blocage définitif reste un geste SÉPARÉ
//    (deleteVintedAccount), pour un compte fermé par Vinted (vendeurx_j).
// ⚠️ GARDE DESTRUCTIVE : le `_` de PostgREST `like` est un joker 1-caractère, donc
//    `harvest_35_*` matcherait `harvest_352_*`. On relit la liste et on filtre
//    sur le préfixe EXACT en JS avant d'effacer quoi que ce soit.
// `scopes` : { annonces, ventes, bordereaux, releves, achats, messages, compte } (booléens).
const familiesDeCompte = (uid, id, scopes) => {
  const hp = `harvest_${uid}_`, cp = `coffre_${uid}_`;
  if (id.startsWith(cp)) return scopes.annonces;          // le coffre = annonces archivées
  if (!id.startsWith(hp)) return false;                   // garde EXACTE (pas de 35→352)
  const r = id.slice(hp.length);
  if (/^(listings$|enligne$|item_)/.test(r)) return scopes.annonces;   // `enligne` : la relecture publique (5.170)
  if (/^label/.test(r)) return scopes.bordereaux;          // les bordereaux captés (PDF) — séparés des ventes (26 oct.)
  if (/^releve_/.test(r)) return scopes.releves;           // les relevés du porte-monnaie — séparés des ventes
  if (/^(orders_sold$|txn_|billing$)/.test(r)) return scopes.ventes;
  if (/^(orders_purchased$)/.test(r)) return scopes.achats;
  if (/^(conv_)/.test(r)) return scopes.messages;
  // Le reste (seen_urls, diag, offer_statuts…) ne part qu'avec « tout le compte ».
  return !!scopes.compte;
};
const supprimerDonneesCompte = async (uid0, login, scopes) => {
  const uid = String(uid0 || '').trim();
  if (!uid) return { ok: false, n: 0 };
  let n = 0;
  try {
    // (1er nov.) Toutes les pages, motif échappé (`lireLignesDuCompte`).
    const rows = await lireLignesDuCompte(uid);
    if (!Array.isArray(rows)) return { ok: false, n: 0 };   // « pas su » : on n'efface rien à l'aveugle
    const cibles = rows.filter(x => familiesDeCompte(uid, String(x.id), scopes));
    for (let i = 0; i < cibles.length; i += 500) {
      const lot = cibles.slice(i, i + 500);
      const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data`, {
        method: 'POST',
        headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(lot.map(x => withOwner({ id: x.id, data: { supprime: true, uid, purgedAt: new Date().toISOString() } }))),
      });
      if (!w.ok) return { ok: false, n };
      n += lot.length;
    }
    // « Le compte et ses jetons » : la ligne vinted_accounts (DELETE marche là,
    // autre table). Récupérable en reconnectant l'extension sur ce compte.
    if (scopes.compte) {
      try { await fetch(`${SUPABASE_URL}/rest/v1/vinted_accounts?vinted_user_id=eq.${uid}`, { method: 'DELETE', headers: sbAuth({ Prefer: 'return=minimal' }) }); } catch (_) {}
    }
    return { ok: true, n };
  } catch (_) { return { ok: false, n: 0 }; }
};
// ── « TOUT SUPPRIMER » UN COMPTE VINTED (1er déc.) — les lectures et écritures de la règle ──
// (src/compteToutSupprimer.js `toutSupprimerCompte`). Le vendeur de la session SEUL : chaque
// requête porte `owner=eq.<lui>` en plus de la RLS. Le DELETE rend les ids vraiment effacés
// (`return=representation`) : un « 200 sans ligne » ne compte pas comme effacé.
const apiToutSupprimer = (() => {
  const moi = () => (AUTH.user && AUTH.user.id) || '';
  const parOwner = () => `owner=eq.${encodeURIComponent(moi())}`;
  return {
    lire: (q) => (moi() ? lireTout(`${parOwner()}&${q}`, { voirSupprimes: true, maxPages: 200 }) : Promise.resolve(null)),
    lireNoire: async () => {
      if (!moi()) return null;
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vrm_blocked_accounts&${parOwner()}&select=data`, { headers: sbAuth() });
        if (!r.ok) return null;
        const j = await r.json();
        return Array.isArray(j) ? ((j[0] && j[0].data) || {}) : null;
      } catch (_) { return null; }
    },
    ecrireNoire: async (data) => {
      if (!moi()) return false;
      try {
        const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data`, { method: 'POST', headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify([withOwner({ id: 'vrm_blocked_accounts', data })]) });
        if (!w.ok) return false;
        // Gardé sur l'appareil tout de suite : chaque lecture l'écarte dès maintenant (src/comptesSupprimes.js).
        try { localStorage.setItem(CLE_SUPPRIMES, JSON.stringify((data.uids || []).map(String))); } catch (_) {}
        return true;
      } catch (_) { return false; }
    },
    supprimer: async (ids) => {
      if (!moi() || !ids.length) return [];
      try {
        const liste = ids.map((x) => encodeURIComponent(`"${String(x).replace(/"/g, '')}"`)).join(',');
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?${parOwner()}&id=in.(${liste})&select=id`, { method: 'DELETE', headers: sbAuth({ Prefer: 'return=representation' }) });
        if (!r.ok) return null;
        const j = await r.json();
        return Array.isArray(j) ? j.map((x) => String(x && x.id)) : null;
      } catch (_) { return null; }
    },
    vider: async (ids, uid) => {
      if (!moi() || !ids.length) return true;
      try {
        const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data`, { method: 'POST', headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(ids.map((id) => withOwner({ id, data: { supprime: true, uid: String(uid), purgedAt: new Date().toISOString() } }))) });
        return !!w.ok;
      } catch (_) { return false; }
    },
    supprimerCompte: async (uid) => {
      const { estUid } = await regleToutSupprimer();
      if (!moi() || !estUid(uid)) return false;
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/vinted_accounts?vinted_user_id=eq.${encodeURIComponent(uid)}&${parOwner()}`, { method: 'DELETE', headers: sbAuth({ Prefer: 'return=minimal' }) });
        return !!r.ok;
      } catch (_) { return false; }
    },
    // Ses entrées dans les cartes de `main` : retirées sur CET appareil, envoyées au nuage par la file d'envoi
    // (fusion à trois : un retrait reste un retrait). Rend vrai quand l'appareil a gardé chaque carte.
    nettoyerCartes: async (uid, cles) => { const { sansCompte } = await regleToutSupprimer(); return Promise.all(cles.map((k) => new Promise((ok) => {
      const { valeur, change } = sansCompte(load(k, null), uid);
      if (!change) { ok(true); return; }
      save(k, valeur, (bien) => ok(!!bien));
    }))).then((l) => l.every(Boolean)); },
    // `panel_accounts_off[uid] === false` : rallumé depuis le panneau, l'extension le reprendrait (ligne de l'extension, lue seulement).
    lireRallume: async (uid) => {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_accounts_off&${parOwner()}&select=data`, { headers: sbAuth() });
        if (!r.ok) return null;
        const j = await r.json();
        if (!Array.isArray(j)) return null;
        const m = (j[0] && j[0].data) || {};
        return m[String(uid)] === false;
      } catch (_) { return null; }
    },
  };
})();
// « Télécharger une copie d'abord » : la sauvegarde de « Télécharger toutes mes données »
// (src/sauvegardeDonnees.js), gardée aux lignes de l'inventaire de CE compte.
const copieDuCompte = (uid) => async (ids) => {
  const owner = (AUTH.user && AUTH.user.id) || '';
  const lu = await lireSauvegarde({ lireTout: (q, o) => lireTout(q, { ...(o || {}), voirSupprimes: true }), lirePdf: lecteurPdfBordereau({ fetcher: (u, o) => fetch(u, o), url: SUPABASE_URL, auth: () => sbAuth(), owner }), owner, seulement: (id) => ids.has(id) });
  const src = await sourcesExportDonnees().catch(() => null);
  const login = String(((await fetchVintedAccounts().catch(() => null)) || []).find((a) => String(a.vinted_user_id) === String(uid))?.login || '');
  const sienne = (l) => Array.isArray(l) && l[0] === 'vinted' && [String(uid), login].filter(Boolean).includes(String(l[1]));
  const sources = src ? { ...src, releve: Array.isArray(src.releve) ? src.releve.filter(sienne) : null, achats: Array.isArray(src.achats) ? src.achats.filter((a) => a && [String(uid), login].filter(Boolean).includes(String(a.compte))) : null } : null;
  const z = zipSauvegarde({ lu, sources, quand: new Date() });
  const nom = `VRM-copie-compte-${uid}-${jourParis(new Date())}.zip`;
  telechargerFichier(new Blob([z.octets], { type: 'application/zip' }), nom, 'application/zip');
  return { complet: z.etat.complet, manques: z.etat.manques, nom };
};
// ⟦← App.jsx #23⟧
const apercuEcritPublie = (site) => _apercuEcrit[site] || null;
const ecouterApercuEcrit = (f) => { _ecoutesApercuEcrit.add(f); return () => _ecoutesApercuEcrit.delete(f); };
// ⟦← App.jsx #24⟧
// Les anciennes coordonnées ne prouvent pas qu'un autre PDF est dégagé.
const smartDefaultBordPos = (w, h) => null;
// ⟦← App.jsx #25⟧

// ── QUEL TYPE DE BORDEREAU EST-CE ? ──────────────────────────────────────────
// Pour les aperçus de Réglages seulement — l'impression, elle, ne dépend
// JAMAIS du type (elle repère l'étiquette sur la page, `zoneEtiquette`). Mesuré
// le 17 octobre sur ses 93 bordereaux : les mots du transporteur sont lisibles
// sur Chronopost (43+4), Colissimo (3) et la plupart des Mondial Relay ; les
// autres se reconnaissent à leur créateur (« MondialRelay … ») ou à l'étiquette
// partenaire posée au format exact (envoi international). Rien d'autre n'est
// deviné : sans repère, c'est « autre mise en page », avec ses dimensions.
const TYPES_BORDEREAU = [
  ['mondialrelay', 'Mondial Relay · InPost'],
  ['international', 'Mondial Relay · envoi international'],
  ['chronopost', 'Chronopost · Shop2Shop'],
  ['colissimo', 'Colissimo'],
  ['vintedgo', 'Vinted Go'],
  ['relaiscolis', 'Relais Colis'],
  ['ups', 'UPS'],
  ['dpd', 'DPD'],
];
// ⟦← App.jsx #26⟧
const nomTypeBordereau = (t) => (TYPES_BORDEREAU.find(([k]) => k === t) || [, 'Autre mise en page'])[1];
// ⟦← App.jsx #27⟧

function ApercuPdf({ octets, page = 1, largeur, zone, label }) {
  const ref = React.useRef(null);
  const [etat, setEtat] = React.useState('charge');   // charge · ok · ko
  React.useEffect(() => {
    let vivant = true;
    setEtat('charge');
    dessinerPdf(ref.current, octets, { page, largeur, zone }).then(() => { if (vivant) setEtat('ok'); }).catch(() => { if (vivant) setEtat('ko'); });
    return () => { vivant = false; };
  }, [octets, page, largeur, zone]);
  const ouvrir = () => { try { const u = URL.createObjectURL(new Blob([octets], { type: 'application/pdf' })); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch (_) {} };
  return (
    <figure data-apercu={etat} style={{margin:0,display:'flex',flexDirection:'column',gap:6,alignItems:'flex-start'}}>
      <figcaption style={{fontSize:12,fontWeight:600,color:C.muted}}>{label}</figcaption>
      <canvas ref={ref} aria-label={label} data-stream-image="bordereau" style={{display: etat === 'ko' ? 'none' : 'block', borderRadius:12, border:`1px solid ${C.border}`, background:'#fff', maxWidth:'100%'}}/>
      {etat === 'charge' && <span style={{fontSize:12,color:C.muted}}>Je dessine l’aperçu…</span>}
      {etat === 'ko' && <span style={{fontSize:12,color:C.muted,lineHeight:1.45}}>Je n’ai pas pu dessiner l’aperçu ici. <button type="button" onClick={ouvrir} style={{border:'none',background:'none',padding:0,color:C.text,textDecoration:'underline',cursor:'pointer',font:'inherit'}}>Ouvrir le PDF</button></span>}
    </figure>
  );
}

// ── RÉGLAGES → IMPRESSION DES BORDEREAUX (11 nov., lot thermique) ───────────
// Julien : « bordereaux pour imprimante thermique, PERSONNALISABLES en fonction de
// l'imprimante ; tu dois prendre en compte le tamponnage ; peut-être qu'il ne veut
// pas le titre du produit dessus car visible ». LE réglage `vrm_impression`
// (SYNC_KEYS, le même sur ses appareils), lu par `poserBordereau` pour « Tout
// imprimer », « Imprimer » d'une vente et Leboncoin. L'aperçu imprime, par LE code
// d'impression, un bordereau INVENTÉ (src/impression/bordereauExemple.js : le dépôt
// est public, aucun vrai bordereau) — ce qu'on voit est ce qui sortira.
const nomPapier = (p) => (p.id === 'autre' ? `${fmtMm(p.w)} × ${fmtMm(p.h)} mm` : tr(`impression.format.${p.id}`));
// Un titre d'exemple neutre (VRM sert aussi les vendeurs qui ne vendent pas de baskets).
const TITRE_EXEMPLE = 'Veste en jean bleue';
const champMm = { width: 76, minHeight: 44, border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 10px', fontSize: 15, background: C.bg, color: C.text, fontFamily: 'inherit', fontVariantNumeric: 'tabular-nums' };
const ImpressionBordereaux = ({ mode, reg, changer }) => {
  useLangue();
  const th = mode === 'thermique' || mode === 'planche4';   // (14 nov., 98) 4 par page : les étiquettes isolées comme en thermique
  // (16 nov., lot tampons-parametres) Ce que le tampon écrit vient de `vrm_tampons` (LE réglage des tampons) : la liste
  // courte ci-dessous l'écrit ; les cases fines (titre sans N°, sans mention…) sont dans « Tampons des bordereaux ».
  const [tps, setTps] = React.useState(() => reglageTamponsChoisi());
  React.useEffect(() => { const f = () => setTps(reglageTamponsChoisi()); window.addEventListener('vrm:tampons', f); const d = onCloudReady(f); return () => { window.removeEventListener('vrm:tampons', f); if (typeof d === 'function') d(); }; }, []);
  const contenuVu = th ? tps.th : tps.a4;
  const tampon = modeDuContenu(contenuVu) || 'perso';
  const choisirTamponCourt = (v) => { const c = contenuDuMode(v); if (!c) return; const n = avecChoixTampons(tps, 'tous', { contenu: c }, { support: th ? 'th' : 'a4' }); ecrireReglageTampons(n); setTps(reglageTamponsChoisi()); };
  const papier = papierThermique(reg);
  const fmt = FORMATS_THERMIQUES.find((f) => f.id === reg.format) || FORMATS_THERMIQUES[0];
  // (9 déc., lot thermique-imprimante) La carte « Régler ton imprimante » : ouverte par « Non » à la page test, ou par
  // le lien de l'aperçu avant impression (drapeau de séance `DEMANDE_REGLER`, lu une fois).
  const [carteOuverte, setCarteOuverte] = React.useState(() => { try { const v = sessionStorage.getItem(DEMANDE_REGLER) === '1'; if (v) sessionStorage.removeItem(DEMANDE_REGLER); return v; } catch (_) { return false; } });
  const [ap, setAp] = React.useState(null);   // null · {etat:'charge'} · {etat:'ko'} · {etat:'lu', octets, pages, r1}
  const cle = JSON.stringify([mode, reg, tps]);
  React.useEffect(() => { setAp(null); }, [cle]);
  const voir = async () => {
    if (ap && ap.etat === 'charge') return;
    setAp({ etat: 'charge' });
    try {
      const [PL, qr] = await Promise.all([import('pdf-lib'), import('qrcode-generator')]);
      const src = await PL.PDFDocument.load(await fabriquerBordereau(PL, qr.default || qr, 'a4-notice'));
      const out = await PL.PDFDocument.create();
      const r1 = await poserBordereau(PL, out, src, { numero: 'B125', title: TITRE_EXEMPLE, pos: null, thermique: th, impression: { reg, taille: 'M', photo: null, emplacement: '' } });
      setAp({ etat: 'lu', octets: await out.save(), pages: out.getPageCount(), r1, b: bilanThermique(r1.details) });
    } catch (_) { setAp({ etat: 'ko' }); }
  };
  const mm = (nom, val, min, max, vide) => (
    <input key={`${nom}-${val}`} type="text" inputMode="decimal" aria-label={tr(`impression.${nom}`)} data-impression-champ={nom} defaultValue={val == null ? '' : fmtMm(val)} placeholder={vide}
      style={champMm} onBlur={(e) => { const v = e.target.value.trim(); changer({ [nom]: v === '' ? null : v }); }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}/>
  );
  const ligne = { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 12 };
  const lib = { fontSize: 13, fontWeight: 600, color: C.text, minWidth: 92 };
  const aide = { fontSize: 12, color: C.muted, lineHeight: 1.45, marginTop: 4 };
  return (
    <section data-impression-reglage={th ? reg.format : 'a4'} data-impression-tampon={tampon} style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{tr('impression.titre')}</div>
      {th ? <>
        <div style={ligne}>
          <label htmlFor="vrm-impression-papier" style={lib}>{tr('impression.papier')}</label>
          <select id="vrm-impression-papier" data-impression-papier={reg.format} value={reg.format} onChange={(e) => changer({ format: e.target.value })}
            style={{ minHeight: 44, flex: '1 1 180px', maxWidth: 320, border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 10px', fontSize: 15, background: C.bg, color: C.text, fontFamily: 'inherit' }}>
            {FORMATS_THERMIQUES.map((f) => <option key={f.id} value={f.id}>{tr(`impression.format.${f.id}`)}</option>)}
          </select>
        </div>
        <div style={aide}>{tr(`impression.format.${fmt.id}.aide`)}</div>
        {reg.format === 'autre' && <div style={ligne} data-impression-autre="">
          {mm('l', reg.l, AUTRE_MIN_MM, AUTRE_MAX_MM, '100')}<span aria-hidden="true" style={{ color: C.muted }}>×</span>{mm('h', reg.h, AUTRE_MIN_MM, AUTRE_MAX_MM, '150')}
          <span style={{ fontSize: 12, color: C.muted }}>{tr('impression.autre.bornes', { min: AUTRE_MIN_MM, max: AUTRE_MAX_MM })}</span>
        </div>}
        <div style={ligne}>
          <span style={lib}>{tr('impression.marge')}</span>{mm('marge', reg.marge, 0, MARGE_MAX_MM, fmtMm(fmt.marge))}
          <span style={{ fontSize: 12, color: C.muted }}>{tr('impression.marge.aide', { defaut: fmtMm(fmt.marge), max: MARGE_MAX_MM })}</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <Segmente forme="pilules" label={tr('impression.encre')} plein value={reg.encre} onChange={(v) => changer({ encre: v })}
            options={ENCRES.map((v) => ({ v, l: tr(`impression.encre.${v}`), data: { 'data-impression-encre': v } }))}/>
          <div style={aide}>{tr(reg.encre === 'noir' ? 'impression.encre.noir.aide' : 'impression.encre.tel.aide')}</div>
        </div>
        {reg.encre === 'noir' && <div style={{ marginTop: 12 }}>
          <Segmente forme="pilules" label={tr('impression.contraste')} plein value={reg.contraste} onChange={(v) => changer({ contraste: v })}
            options={Object.keys(CONTRASTES).map((v) => ({ v, l: tr(`impression.contraste.${v}`), data: { 'data-impression-contraste': v } }))}/>
        </div>}
        {/* (9 déc., lot thermique-imprimante) La finesse de la tête : le noir pur est rendu à CE dpi, le contrôle des barres aussi. */}
        <div style={{ marginTop: 12 }} data-impression-dpi={reg.dpi == null ? 'avant' : reg.dpi}>
          <Segmente label={tr('thimp.dpi.titre')} plein value={reg.dpi} onChange={(v) => changer({ dpi: v })}
            options={DPIS.map((v) => ({ v, l: tr('thimp.dpi.v', { dpi: v }), data: { 'data-impression-dpi-choix': v } }))}/>
          <div style={aide}>{tr(reg.dpi == null ? 'thimp.dpi.pasChoisi' : 'thimp.dpi.aide')}</div>
          <PourquoiNatif>{tr('thimp.dpi.pourquoi', { mm: fmtMm(moduleMinMm(reg.dpi)) })}</PourquoiNatif>
        </div>
        {mode === 'thermique' && <>
          <CarteReglerImprimante reg={reg} ouverte={carteOuverte} onOuverte={setCarteOuverte} Segmente={Segmente} Bouton={Bouton}/>
          <PageTestImprimante reg={reg} Bouton={Bouton} ouvrirVisionneuse={_poserVisionneuse} onNon={() => setCarteOuverte(true)}/>
        </>}
      </> : <div style={aide}>{tr('impression.a4')}</div>}
      <div style={{ marginTop: 12 }}>
        {/* Une liste, pas des pastilles : quatre choix ne tiennent pas sur 390 px (« Rie… » coupé). */}
        <div style={{ ...ligne, marginTop: 0 }}>
          <label htmlFor="vrm-impression-tampon" style={lib}>{tr('impression.tampon')}</label>
          <select id="vrm-impression-tampon" data-impression-tampon-choix={tampon} value={tampon} onChange={(e) => choisirTamponCourt(e.target.value)}
            style={{ minHeight: 44, flex: '1 1 180px', maxWidth: 320, border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 10px', fontSize: 15, background: C.bg, color: C.text, fontFamily: 'inherit' }}>
            {TAMPONS.map((v) => <option key={v} value={v}>{tr(`impression.tampon.${v}`)}</option>)}
            {tampon === 'perso' && <option value="perso" disabled>{tr('tampons.perso')}</option>}
          </select>
        </div>
        {th && <div data-impression-pourquoi-titre="" style={aide}>{tr('impression.tampon.pourquoi')}</div>}
        <div style={aide}>{tr('impression.tampon.jamais')}</div>
      </div>
      {th && tampon !== 'rien' && <label style={{ ...ligne, cursor: 'pointer', minHeight: 44 }}>
        <input type="checkbox" data-impression-fiche={reg.fiche ? '1' : '0'} checked={reg.fiche} onChange={(e) => changer({ fiche: e.target.checked })} style={{ width: 20, height: 20 }}/>
        <span style={{ fontSize: 13, color: C.text, lineHeight: 1.45, flex: '1 1 200px' }}><b>{tr('impression.fiche')}</b><br/><span style={{ color: C.muted }}>{tr('impression.fiche.aide')}</span></span>
      </label>}
      <div style={{ marginTop: 12 }}>
        <Bouton variante="secondaire" icone="printer" data-impression-apercu-voir="" disabled={ap && ap.etat === 'charge'} onClick={voir}>{tr(ap && ap.etat === 'lu' ? 'impression.apercu.actualiser' : 'impression.apercu.voir')}</Bouton>
        {ap && ap.etat === 'charge' && <div role="status" style={aide}>{tr('impression.apercu.charge')}</div>}
        {ap && ap.etat === 'ko' && <p role="alert" style={{ ...aide, color: C.warn }}>{tr('impression.apercu.ko')}</p>}
        {ap && ap.etat === 'lu' && <div data-impression-apercu={ap.pages} data-impression-issue={(ap.r1.tampons || []).join(',')} style={{ marginTop: 10 }}>
          <div style={aide}>{tr('impression.apercu.exemple', { papier: th ? nomPapier(papier) : 'A4' })}</div>
          {th && !ap.r1.isole && <div style={{ ...aide, color: C.text }}>{tr('impression.apercu.entiere')}</div>}
          {ap.b && ap.b.fichesPrep > 0 && <div style={{ ...aide, color: C.text }}>{tr('impression.apercu.fiche')}</div>}
          {ap.b && ap.b.sansTampon > 0 && <div style={{ ...aide, color: C.text }}>{tr('impression.apercu.aucun')}</div>}
          {ap.b && ap.b.codesFins > 0 && <div style={{ ...aide, color: C.warn }}>{tr('impression.apercu.fin', { n: ap.b.codesFins })}</div>}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8, alignItems: 'flex-start' }}>
            {Array.from({ length: ap.pages }, (_, i) => <ApercuPdf key={i} octets={ap.octets} page={i + 1} largeur={th ? 150 : 200}
              label={ap.pages > 1 ? tr('impression.apercu.page', { n: i + 1, total: ap.pages }) : tr('impression.lot.apercu')}/>)}
          </div>
        </div>}
      </div>
    </section>
  );
};
// ── RÉGLAGES → IMPRIMANTE ET BORDEREAUX (17 octobre) ────────────────────────
// Julien : « dans les paramètres, imprimante thermique et normale ; tous les
// types de bordereau avec une visualisation pour chaque type collecté par
// l'app ». Le choix est LE réglage `vrm_imprimante` — le même que les deux
// pastilles de l'écran Colis (§11 : un réglage, deux portes).
// Les aperçus se calculent sur SES bordereaux, dans son navigateur, au clic :
// ils lisent des PDF (≈ 70 Ko chacun), donc rien ne part tant qu'il ne le
// demande pas, et jamais plus de `APERCU_MAX` (§4.4).
const APERCU_MAX = 24;
const ImprimanteSetting = ({ nu = false }) => {
  const [mode, setMode] = React.useState(imprimanteChoisie);
  // (12 déc., lot parametres-propres) Jamais choisi ⇒ aucune pastille enfoncée et « À choisir » : la feuille
  // d'impression de Ventes demande alors (même règle, `formatRetenu`) ; choisi ici ou là-bas ⇒ plus jamais demandé.
  const [choisi, setChoisi] = React.useState(() => formatRetenu(load('vrm_imprimante', null)) != null);
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => { if (!touche.current) { setMode(imprimanteChoisie()); setChoisi(formatRetenu(load('vrm_imprimante', null)) != null); } }), []);
  const [erreurMode,setErreurMode]=React.useState('');
  const choisir = (v) => {
    const m=imprMode(v);touche.current=true;
    if(!ecrireCopieLocale('vrm_imprimante',m)){setErreurMode('Le format n’a pas pu être appliqué sur cet appareil. Réessaie après avoir libéré du stockage.');return;}
    setErreurMode('');setMode(m);setChoisi(true);save('vrm_imprimante',m);
  };
  // (11 nov., lot thermique) Le papier thermique, la marge, l'encre, le tampon, la fiche :
  // `vrm_impression`, synchronisé ; lu au moment d'imprimer (`reglageImpressionChoisi`).
  const [reg, setReg] = React.useState(() => reglageImpression(load(CLE_IMPRESSION, null)));
  const toucheReg = React.useRef(false);
  React.useEffect(() => onCloudReady(() => { if (!toucheReg.current) setReg(reglageImpression(load(CLE_IMPRESSION, null))); }), []);
  const changerReg = (patch) => { toucheReg.current = true; setReg((r) => { const n = reglageImpression({ ...r, ...patch }); save(CLE_IMPRESSION, n); return n; }); };
  const papier = papierThermique(reg);
  const [ap, setAp] = React.useState(null);   // null = pas demandé · {etat:'charge'|'pasSu'|'vide'|'lu', ...}
  const chargerBrut = async () => {
    setAp({ etat: 'charge' });
    const [emails, captes] = await Promise.all([
      lireTout(`id=like.${prefixeLike('email_bord_')}&meta->>_pdf=eq.true&select=id,at:meta->>receivedAt`),
      lireTout('id=like.harvest_*_label_*&meta->>_pdf=eq.true&select=id,at:meta->>capturedAt'),
    ]);
    if (emails === null && captes === null) { setAp({ etat: 'pasSu' }); return; }
    // Un bordereau peut être là deux fois (capté par l'extension ET reçu par
    // email) : la transaction le dit, on n'en garde qu'un.
    const vus = new Set(), lignes = [];
    for (const r of [...(captes || []), ...(emails || [])].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))) {
      if (/_label_latest$/.test(r.id)) continue;
      const tx = (r.id.match(/(\d{6,})$/) || [])[1] || r.id;
      if (vus.has(tx)) continue; vus.add(tx); lignes.push(r);
    }
    if (!lignes.length) { setAp({ etat: 'vide', partiel: emails === null || captes === null }); return; }
    const PL = await import('pdf-lib');
    const types = new Map(); let lus = 0, rates = 0;
    for (const r of lignes.slice(0, APERCU_MAX)) {
      const lu = await lirePdfLigne(r.id);
      if (!lu || !lu.octets) { if (lu === null) rates++; continue; }
      let doc; try { doc = await PL.PDFDocument.load(lu.octets); } catch (_) { continue; }
      lus++;
      const ty = typeBordereau(PL, doc);
      const z = zoneEtiquette(PL, doc.getPages()[0]);
      const e = types.get(ty.cle) || { ...ty, n: 0, isoles: 0, raisons: new Set(), exemple: null };
      e.n++; if (z.ok) e.isoles++; else e.raisons.add(z.raison || 'mise en page inconnue');
      if (!e.exemple) {
        // Les deux impressions, faites par LE code d'impression (`poserBordereau`),
        // avec un N° d'exemple — ce qu'on voit est ce qui sortira.
        const fabrique = async (thermique) => { const src = await PL.PDFDocument.load(lu.octets); const out = await PL.PDFDocument.create();
          // le N° tombe là où il tombera vraiment : l'emplacement appris pour ce format
          const { width: fw, height: fh } = src.getPages()[0].getSize();
          const pos = (load('vinted_bordereau_formats', {}) || {})[bordereauFormatKey(fw, fh)] || smartDefaultBordPos(fw, fh);
          const r1 = await poserBordereau(PL, out, src, { numero: '123', title: '', pos, thermique }); return { octets: await out.save(), r1, pages: out.getPageCount() }; };
        const modes=await preparerApercusModes(fabrique);
        e.exemple={...modes,zone:z.ok?z:null};
        if(Object.keys(modes.erreurs).length) rates++;
      }
      types.set(ty.cle, e);
    }
    const sens = new Set([...types.values()].map((e) => e.type + '|' + e.sens));
    const doubles = new Set([...types.values()].filter((e) => [...sens].filter((k) => k.startsWith(e.type + '|')).length > 1).map((e) => e.type));
    setAp({ etat: 'lu', lus, rates, total: lignes.length, types: [...types.values()].sort((a, b) => b.n - a.n), doubles, partiel: emails === null || captes === null });
  };
  const charger = async () => {if(ap?.etat==='charge')return;try{await chargerBrut();}catch(_){setAp({etat:'erreur'});}};
  const vus = ap && ap.etat === 'lu' ? new Set(ap.types.map((e) => e.type)) : new Set();
  return (
    <div data-imprimante-reglage={mode} style={nu ? {} : {padding:'13px 16px',borderRadius:12,border:`1px solid ${C.border}`,background:C.card,marginBottom:8}}>
      {!nu && <div style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('rg17.imp2.titre')}</div>}
      <Segmente forme="pilules" label={tr('v4v.imprimante')} plein value={choisi ? mode : null} onChange={choisir} style={{marginTop:nu?0:10}}
        options={IMPR_MODES.map((v) => ({ v, l: nomFormatImpression(v, reg), data: { 'data-imprimante-choix': v } }))}/>
      <div className="vrm-setting-applique" role="status" data-imprimante-choisi={choisi ? '1' : '0'} style={{color:erreurMode?C.warn:C.text}}>{erreurMode||(!choisi?tr('pp.impr.aChoisir'):mode==='planche4'?tr('cp.planche.applique'):tr('rg17.imp2.applique', { f: mode==='thermique' ? tr('rg17.imp2.etiquettes', { p: nomPapier(papier) }) : tr('rg17.imp2.a4') }))}</div>
      <GuideReglage titre={tr('td.t.avantDImprimer')} etapes={[
        [tr('rg17.imp2.g1'), tr('rg17.imp2.g1d')],
        [tr('rg17.imp2.g2'), tr('rg17.imp2.g2d')],
        [tr('rg17.imp2.g3'), tr('rg17.imp2.g3d')]
      ]}/>
      <div data-imprimante-phrase style={{fontSize:13,color:C.muted,marginTop:10,lineHeight:1.5}}>
        {mode === 'planche4'
          ? <span data-imprimante-planche="">{tr('cp.planche.phrase')} <Pourquoi label={tr('cp.planche.detail')}>{tr('cp.planche.pourquoi')}</Pourquoi></span>
          : mode === 'thermique'
          ? <>Une étiquette par page, <b style={{color:C.text}}>{nomPapier(papier)}</b>, ton N° dessus ; étiquette pas repérée ⇒ page <b style={{color:C.text}}>entière</b>. <Pourquoi label={tr('pg.vue.detail')}>Chaque étiquette sort seule, tournée à l’endroit et entière (sans la fiche destinataire ni la pub), ton N° dans un espace blanc vérifié. Quand l’app ne sait pas repérer l’étiquette sur un bordereau, la page part entière et l’écran le dit — jamais un code-barres coupé.</Pourquoi></>
          : <>A4, <b style={{color:C.text}}>une feuille par bordereau</b>, ton N° dans un blanc du PDF. <Pourquoi label={tr('td.rectoVerso')}>{tr('recto.reglages')}</Pourquoi> <button type="button" className="sb-lien rv20-lien" data-aide-recto-revoir="" onClick={revoirAideRecto}>{tr('recto.revoir')}</button></>}
      </div>
      <ImpressionBordereaux mode={mode} reg={reg} changer={changerReg}/>
      <TamponsBordereaux mode={mode} papier={papier}/>
      <div style={{marginTop:14,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
        <div style={{fontSize:13,fontWeight:600,color:C.text}}>Tes types de bordereaux</div>
        {ap&&ap.etat!=='charge'&&<button type="button" onClick={charger} style={{marginTop:8,minHeight:44,border:`1px solid ${C.border}`,borderRadius:12,background:'transparent',color:C.text,padding:'8px 12px',font:'inherit',cursor:'pointer'}}>Actualiser les aperçus</button>}
        {!ap && <>
          <div style={{fontSize:13,color:C.muted,marginTop:4,lineHeight:1.5}}>Ce qui sortira en A4 et en thermique · {APERCU_MAX} derniers bordereaux.</div>
          <button type="button" data-apercus-voir onClick={charger} style={{marginTop:10,border:`1px solid ${C.border}`,background:'transparent',color:C.text,borderRadius:12,padding:'0 16px',minHeight:44,fontSize:15,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>Voir les aperçus</button>
        </>}
        {ap && ap.etat === 'charge' && <div data-apercus="charge" style={{fontSize:13,color:C.muted,marginTop:6}}>Je lis tes bordereaux…</div>}
        {ap&&ap.etat==='erreur'&&<p role="alert" style={{color:C.warn,fontSize:12}}>Aperçus pas préparés, rien modifié : touche « Actualiser les aperçus ».</p>}
        {ap && ap.etat === 'pasSu' && <div data-apercus="passu" style={{fontSize:13,color:C.muted,marginTop:6,lineHeight:1.5}}>La base n’a pas répondu : je n’ai pas pu lire tes bordereaux. <button type="button" onClick={charger} style={{border:'none',background:'none',padding:0,color:C.text,textDecoration:'underline',cursor:'pointer',font:'inherit'}}>Réessayer</button></div>}
        {ap && ap.etat === 'vide' && <div data-apercus="vide" style={{fontSize:13,color:C.muted,marginTop:6,lineHeight:1.5}}>{ap.partiel ? 'Une partie de tes bordereaux n’a pas pu être lue, et aucun PDF n’est arrivé dans le reste.' : 'Pas encore de bordereau : aperçus à ta prochaine vente.'}</div>}
        {ap && ap.etat === 'lu' && <div data-apercus="lu" style={{marginTop:6}}>
          <div style={{fontSize:12,color:C.muted,lineHeight:1.5}} data-apercus-compte={ap.lus}>
            D’après tes {ap.lus} derniers bordereaux{ap.total > ap.lus + ap.rates ? ` (sur ${ap.total})` : ''}.{ap.rates > 0 ? ` ${ap.rates} n’ont pas pu être préparés ou vérifiés.` : ''}{ap.partiel ? ' Une partie de la liste n’a pas pu être lue.' : ''} Le N° montré est un exemple.
          </div>
          {ap.types.map((e) => (
            <div key={e.cle} data-apercu-type={e.type} data-apercu-isoles={e.isoles} data-apercu-n={e.n} style={{marginTop:14,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
              <div style={{fontSize:13,fontWeight:600,color:C.text}}>{e.type === 'autre' ? `Autre mise en page (${Math.round(e.W / MM_PT)} × ${Math.round(e.H / MM_PT)} mm)` : nomTypeBordereau(e.type)}{ap.doubles.has(e.type) ? (e.sens === 'paysage' ? ' · page couchée' : ' · page debout') : ''}</div>
              <div style={{fontSize:12,color:C.muted,marginTop:2,lineHeight:1.45}}>
                {e.n} bordereau{e.n > 1 ? 'x' : ''} · {e.isoles === e.n ? (e.n > 1 ? 'étiquette repérée sur tous' : 'étiquette repérée') : e.isoles === 0 ? <>étiquette <b style={{color:C.text}}>non repérée</b> : en thermique la page part entière ({[...e.raisons].join(' · ')})</> : <>étiquette repérée sur {e.isoles} — les autres partent entières en thermique ({[...e.raisons].join(' · ')})</>}
              </div>
              {Object.entries(e.exemple?.erreurs||{}).map(([mode,message])=><p key={mode} role="alert" style={{fontSize:12,color:C.warn}}><b>{mode==='normale'?'A4':'Thermique'} :</b> {message}</p>)}
              {e.exemple && <div style={{display:'flex',gap:14,flexWrap:'wrap',marginTop:10,alignItems:'flex-start'}}>
                {e.exemple.normale && <ApercuPdf octets={e.exemple.normale.octets} largeur={180} zone={e.exemple.zone} label={e.exemple.zone ? 'Normale · A4 (en pointillés : ce qui part en thermique)' : 'Normale · A4'}/>}
                {e.exemple.thermique && Array.from({ length: e.exemple.thermique.pages }, (_, i) => (
                  <ApercuPdf key={i} octets={e.exemple.thermique.octets} page={i + 1} largeur={e.exemple.thermique.r1.isole ? 120 : 180}
                    label={e.exemple.thermique.r1.isole ? `Thermique · ${nomPapier(papier)}${e.exemple.thermique.pages > 1 ? ` (${i + 1}/${e.exemple.thermique.pages})` : ''}` : 'Thermique · page entière'}/>
                ))}
              </div>}
            </div>
          ))}
          {(() => { const jamais = TYPES_BORDEREAU.filter(([k]) => !vus.has(k)); return jamais.length ? (
            <div data-apercus-jamais={jamais.map(([k]) => k).join(',')} style={{marginTop:14,paddingTop:12,borderTop:`1px solid ${C.border}`,fontSize:12,color:C.muted,lineHeight:1.5}}>
              <b style={{color:C.text}}>Pas encore vus</b> dans tes derniers bordereaux : {jamais.map(([, l]) => l).join(' · ')}. Aperçu au premier reçu.
            </div>) : null; })()}
        </div>}
      </div>
    </div>
  );
};
// ⟦← App.jsx #28⟧
const ecrireReglesStream = (r) => {
  const n = normaliserRegles(r);
  // `save` écrit l'appareil (puis le nuage) après un court délai : la règle, elle,
  // change TOUT DE SUITE, et les écrans ouverts la reçoivent par l'événement.
  poserReglesStreamEnAttente(n);
  save(CLE_STREAM_REGLES, n);
  poserReglesStream(n);
  try { window.dispatchEvent(new CustomEvent('vrm:stream-regles', { detail: n })); } catch (_) {}
};
// ⟦← App.jsx #29⟧

// ══════════════════════════════════════════════════════════════════════════════
//  LES PREMIERS PAS — UNE SEULE RÈGLE, DEUX ÉCRANS (§11)
// ══════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ IL Y AVAIT DEUX ONBOARDINGS, ET ILS NE DISAIENT PAS LA MÊME CHOSE.
// Mesuré au rendu le 16 septembre sur une installation neuve : le tableau de
// bord récitait « 3 étapes » (installe « Boutique Exemple – Vinted Sync », va sur
// vinted.fr, reviens ici) — SANS lien de téléchargement, avec le nom de la
// boutique de quelqu'un d'autre, et surtout SANS l'étape qui sépare les
// vendeurs : se connecter à l'extension avec le même email. Ma journée, elle,
// en disait quatre, mesurées. Deux écrans, deux consignes, sur les deux
// premières pages que voit une nouvelle personne. C'est §11 mot pour mot.
// ⇒ La règle vit ICI. Les deux écrans la RENDENT, ils ne la réécrivent pas.
//
// ⚠️ TROIS ÉTATS PARTOUT : le pont dit si l'extension tourne dans CE
// navigateur, `vmrAuthEtat` sous quel compte elle écrit — et « pas su » ne vaut
// ni oui ni non.
// EST-CE QU'ON PEUT INSTALLER UNE EXTENSION CHROME ICI ?
// ⚠️ On ne devine PAS « c'est un téléphone » : on MESURE l'entrée. Un appareil
// sans souris du tout (pointeur grossier ET aucun survol) ne peut pas ouvrir
// `chrome://extensions` — c'est vrai des téléphones comme des tablettes, et ça
// reste vrai le jour où la marque change. Un portable tactile, lui, a une
// souris : il déclare `pointer: fine`, et rien ne change pour lui.
// Mesuré au rendu le 16 septembre : sur iPhone, la carte déroulait quand même
// « va sur chrome://extensions », « Mode développeur », « Charger l'extension
// non empaquetée » — et proposait de TÉLÉCHARGER un zip sur un téléphone, où il
// ne sert à rien. La seule ligne vraie (« fais-le sur un ordinateur ») était en
// tout petit, tout en bas.
// Les clés d'une RÉPONSE D'ERREUR de Vinted (corps `{code, message,
// message_code, errors, payload}`) : un échantillon de « dérive de forme » qui
// n'a QUE celles-là est un refus, pas un renommage (voir État des connexions).
const CLES_ERREUR_VINTED = new Set(['code', 'message', 'message_code', 'errors', 'payload']);
function estCorpsErreurVinted(cles) {
  return Array.isArray(cles) && cles.length > 0 && cles.includes('message_code') && cles.every(k => CLES_ERREUR_VINTED.has(String(k)));
}
// ⟦← App.jsx #30⟧
// (29 oct.) UN PARCOURS EN PLUSIEURS ÉTAPES se lit toujours pareil — Julien :
// « pour les republications la barre de progression est incompréhensible ».
// Quatre choses, dans cet ordre, et une seule barre :
//   · `titre`  — où j'en suis, en mots (« Paire 2 sur 5 », « En pause », « Terminé ») ;
//   · `phrase` — ce qui se passe maintenant (une phrase) ;
//   · `part`   — 0 à 1, la barre (une seule par parcours) ;
//   · `compte` — combien sont faites / ratées / restent (`compteAvancement`) ;
//   · `erreur` — ce qui a raté et quoi faire (vide si rien n'a raté).
// Pas de jargon (« passage », « file », « job »). `data` passe les data-* des bancs.
function compteAvancement({ faites = 0, ratees = 0, restent = 0, motFait = 'faite', motFaits }) {
  const pl = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;
  return [pl(faites, motFait, motFaits), ratees ? pl(ratees, 'ratée') : null, restent ? pl(restent, 'restante') : null].filter(Boolean).join(' · ');
}
// ⟦← App.jsx #31⟧
// ⟦→ ecrans/Stock.jsx #9⟧


/* ── COMPTES LIÉS : TOUTES LES PLATEFORMES (3 nov.) ─────────────────────────
   Julien : « Comptes liés : il doit y avoir les comptes Leboncoin, Vestiaire et
   eBay ; tout ce qui est fait pour Vinted doit être fait pour le reste ». Une
   liste groupée par plateforme, la même carte (`CarteCompteLie`) ; les règles
   sont dans src/comptesLies.js, le choix « dans les totaux » des autres sites
   dans api/_lib/comptes-exclus.js. Lecture : trois états par plateforme
   (`undefined` en cours · `null` pas su · lu) — « pas su » n'est jamais « aucun compte ». */
const URL_SITE_COMPTE = { vinted: 'https://www.vinted.fr/', vestiaire: 'https://fr.vestiairecollective.com/', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', ebay: 'https://www.ebay.fr/' };
// LA DERNIÈRE CAPTURE DE CHAQUE COMPTE VINTED (une règle, §11 : Comptes liés et
// le panneau de l'indicateur la lisent). uid → ms ; `null` = pas su (lecture
// ratée), jamais un objet vide présenté comme « jamais capté ».
// ⚠️ 1 127 lignes `harvest_*` en base : au-delà de 1 000, Supabase tronque en
// silence (§A1) — `lireTout` pagine. Les lignes vidées (comptes supprimés) sont
// écartées : elles ne disent plus rien sur un compte vivant.
// ⚠️ Revue de la 5.167 : `harvest_{uid}_enligne` est la lecture PUBLIQUE de son
//    dressing, faite avec la session d'un AUTRE compte — comptée, elle faisait
//    dire « À jour » à un compte figé depuis trois jours. `ligneDeSaSession`.
async function lireDernieresCaptures() {
  const d = await lireCapturesDetail();
  return d ? d.by : null;
}
// ⟦← App.jsx #32⟧
// UNE carte pour chaque compte, quelle que soit la plateforme. Les attributs
// `data-compte-*` sont ce que lisent les bancs (jamais un libellé, §6.4).
function CarteCompteLie({ plateforme, id, nom, photo, etat, age, type, inclus, onInclus, action, secondaire, etatVinted, enfants, emails = null }) {
  const libre = libelleEtat(etat);
  return (
    <div className="vrm-cl-carte" data-compte-lie={plateforme} data-compte-id={id} data-compte-etat={etat} data-compte-inclus={inclus == null ? '' : inclus ? '1' : '0'}>
      <div className="vrm-cl-tete">
        <span className="vrm-cl-avatar" data-compte-photo={photo ? 'oui' : 'non'} aria-hidden="true">
          {photo ? <PhotoVinted src={photo} alt="" loading="lazy"/> : String(nom || '?').replace(/^n° /, '').slice(0, 1).toUpperCase()}
        </span>
        <div className="vrm-cl-corps">
          <div className="vrm-cl-nom vrm-sensible" data-stream-type="compte">{nom}</div>
          <span className={'vrm-cl-etat is-' + etat} {...(etatVinted ? { 'data-etat-compte': etatVinted.etat, 'data-etat-source': etatVinted.source || '', title: etatVinted.hint } : {})}>{libre}</span>
          {age && etat !== 'ouvert' && etat !== 'jamais' && <span className="vrm-cl-age">{age}</span>}
          {type && <span className="vrm-cl-type" data-type-compte={type}>{type === 'pro' ? tr('rp29.type.pro') : tr('rp29.type.particulier')}</span>}
        </div>
        {inclus != null && (
          <label className="vrm-cl-inclus" title={tr('v4.comptes.totaux')}>
            <InterrupteurVRM actif={!!inclus} onChange={(_, e) => onInclus(e)} label={tr('rp29.dansTotaux', { nom })} attrs={{ 'data-compte-inclus-bouton': '' }}/>
          </label>
        )}
      </div>
      {emails}
      {(action || secondaire) && <div className="vrm-cl-actions">{action}{secondaire}</div>}
      {enfants}
    </div>
  );
}
// ⟦← App.jsx #33⟧
// (6 nov., vague 2, point 5) LA LIGNE « E-MAILS » D'UNE CARTE VINTED : la règle des
// comptes sans e-mail (`etatEmailsComptes`, celle de Notifications et d'Achats — §11),
// projetée par `ligneEmailsCompte` (src/emailsCompteLie.js). Le geste n'apparaît que
// sur un compte MUET prouvé : il ouvre E-mails → Relier ma boîte, sur les adresses.
// (6 nov., onglets C) Le geste NOMME le compte et ouvre SON pas-à-pas (avec la vérification) :
// `relierBoiteDe(uid)` — le même chemin depuis Comptes liés, Colis et Ma journée.
function LigneEmailsCompte({ ligne, uid, login }) {
  if (!ligne) return null;
  const relier = () => relierBoiteDe(uid);
  return (
    <div className="vrm-cl-emails" data-compte-emails={ligne.etat} data-compte-emails-jours={ligne.jours != null ? String(ligne.jours) : undefined}>
      <span className="vrm-cl-emails-lib">{L.emails}</span>
      <span className={'vrm-cl-emails-txt' + (ligne.geste ? ' is-geste' : '')}>{ligne.texte}</span>
      {ligne.geste && <button type="button" className="vrm-lien-action vrm-cl-emails-geste" data-compte-emails-relier={uid || ''} onClick={relier}>{login ? tr('rp29.relierBoite', { login }) : L.relierBoite.replace(/\bma\b/, 'sa')}</button>}
    </div>
  );
}
function GroupeComptes({ plateforme, n, enfants, pasSu, onRelire, attrs }) {
  const p = PLATEFORMES_COMPTES.find((x) => x.id === plateforme);
  return (
    <section className="vrm-cl-groupe" data-comptes-groupe={plateforme} {...(attrs || {})}>
      <div className="vrm-fu-titre-section"><h2>{p ? p.nom : plateforme}</h2>{n != null && <span>{n}</span>}</div>
      {pasSu ? <div className="vrm-cl-vide" data-comptes-pas-su={plateforme}>— <BoutonNatif variante="texte" bloc="contenu" className="vrm-lien-action" onClick={onRelire}>{tr('commun.reessayer')}</BoutonNatif></div> : enfants}
    </section>
  );
}
// Les groupes Vestiaire, Leboncoin et eBay (Vinted est rendu par l'écran, avec ses outils).
function ComptesAutresSites({ lu: luTout, relire, seul = null }) {
  // (1er déc., brancher-vrm) `seul` = { site, id } : la fiche d'UN compte dans « Mes comptes » (les mêmes cartes, les mêmes gestes).
  const lu = seul ? Object.fromEntries(['vestiaire', 'leboncoin', 'ebay'].map((p) => [p, p !== seul.site ? undefined : Array.isArray(luTout && luTout[p]) ? luTout[p].filter((c) => String(p === 'ebay' ? c.ref : c.id) === String(seul.id)) : (luTout ? luTout[p] : undefined)])) : luTout;
  const [exclus, setExclus] = useComptesExclus();
  const maintenant = Date.now();
  const basculer = (plateforme, id) => { const lu = load(CLE_COMPTES_EXCLUS, {}); const n = basculerExclu(lu && typeof lu === 'object' && !Array.isArray(lu) ? lu : {}, plateforme, id); setExclus(n); save(CLE_COMPTES_EXCLUS, n); };   // (29 déc.) depuis la clé lue au toucher
  const [ebayEnCours, setEbayEnCours] = React.useState({});
  const ouvrir = (plateforme) => <a className="vrm-b vrm-b-discret vrm-cl-bouton" href={URL_SITE_COMPTE[plateforme]} target="_blank" rel="noreferrer" data-compte-action="ouvrir">{tr('cl.ouvrir')}</a>;
  const relireEbay = async (c) => {
    setEbayEnCours((m) => ({ ...m, [c.ref]: 'relire' }));
    const { j } = await appelEbay({ action: 'relire', ...corpsCompteEbay(c.ref) });
    setEbayEnCours((m) => { const n = { ...m }; delete n[c.ref]; return n; });
    if (!(j && j.ok)) toast((j && j.error) || tr('td.eb.pasRepondu'));
    signalerComptesEbay(); relire();
  };
  const relierEbay = async (c) => {
    if (!passerPorteSite('ebay')) return;
    setEbayEnCours((m) => ({ ...m, [c.ref]: 'relier' }));
    try {
      const r = await fetch('/api/ebay', { method: 'POST', headers: { 'content-type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'authurl', state: 'vrm', ...(c.principal ? {} : { ajout: true }) }) });
      const j = await r.json();
      if (j && j.ok && j.url) { window.location.href = j.url; return; }
      toast((j && j.error) || tr('td.impossibleDemarrerConnexionEbay'));
    } catch (_) { toast(tr('td.impossibleDemarrerConnexionEbay')); }
    setEbayEnCours((m) => { const n = { ...m }; delete n[c.ref]; return n; });
  };
  const delierEbay = async (c) => {
    const nom = nomCompteLie(c);
    const tR = texteReglesQuiRestent(await compterReglesEbay(await lireComptesEbay(), c.ref), 'deconnecter');
    const ok = await askConfirm({ title: tr('rp29.eb.delierTitre', { nom }), desc: `${tr('rp29.eb.delierDesc')}${tR ? `\n\n${tR}` : ''}`, ok: tr('rp29.eb.delier'), cancel: tr('rp29.annuler'), danger: true });
    if (!ok) return;
    setEbayEnCours((m) => ({ ...m, [c.ref]: 'delier' }));
    const { j } = await appelEbay({ action: 'deconnecter', confirme: true, ...(c.principal ? {} : { compte: c.cle }) });
    setEbayEnCours((m) => { const n = { ...m }; delete n[c.ref]; return n; });
    if (!(j && j.ok)) toast((j && j.error) || tr('td.eb.pasDelie'));
    signalerComptesEbay(); relire();
  };
  // (19 nov., banc parcours-erreurs, base en panne) `liste === null` (« pas su » : la lecture a raté) : `GroupeComptes`
  // dit « — Réessayer », mais `enfants` était calculé quand même — `null.length` faisait tomber tout l'écran Comptes.
  const groupe = (plateforme, liste, carte) => (liste === undefined || plateformeCachee(plateforme) ? null   // (30 déc., lancement) une plateforme cachée : aucun groupe
    : <GroupeComptes key={plateforme} plateforme={plateforme} n={Array.isArray(liste) && liste.length ? liste.length : null} pasSu={liste === null} onRelire={relire}
        enfants={Array.isArray(liste) && liste.length ? liste.map(carte) : <div className="vrm-cl-vide" data-comptes-vide={plateforme}>{ouvrir(plateforme)}</div>}/>);
  return (<>
    {groupe('vestiaire', lu.vestiaire, (c) => {
      const etat = etatCompteLie({ ouvert: c.ouvert, lu: c.lu, maintenant });
      return <CarteCompteLie key={c.id} plateforme="vestiaire" id={c.id} nom={nomCompteLie(c)} photo={c.photo || null} etat={etat} age={ageLecture(c.lu, maintenant)}
        inclus={!estExclu(exclus, 'vestiaire', c.id)} onInclus={() => basculer('vestiaire', c.id)} action={ouvrir('vestiaire')}/>;
    })}
    {/* (10 déc., Julien : « enlève à côté de compte lbc le lien ouvrir car si c'est pas le même navigateur ça sert à rien ») Plus de
        lien « Ouvrir » leboncoin.fr à côté d'un compte Leboncoin (scripts/audit-lbc-sans-ouvrir.cjs). */}
    {groupe('leboncoin', lu.leboncoin, (c) => {
      const etat = etatCompteLbc(c, maintenant);   // (29 déc., revue-parametres #7) jugé sur « Mes annonces » lues, jamais sur une session vue
      return <CarteCompteLie key={c.id} plateforme="leboncoin" id={c.id} nom={nomCompteLie(c)} etat={etat} age={ageLecture(c.annoncesLues, maintenant)} type={c.type}
        inclus={!estExclu(exclus, 'leboncoin', c.id)} onInclus={() => basculer('leboncoin', c.id)}/>;
    })}
    {groupe('ebay', lu.ebay, (c) => {
      const etat = etatCompteLie({ delie: c.delie, lu: c.lu, maintenant });
      const enCours = ebayEnCours[c.ref];
      const action = c.delie
        ? <Bouton className="vrm-cl-bouton" data-compte-action="relier" disabled={!!enCours} onClick={() => relierEbay(c)}>{enCours ? '…' : tr('rp29.eb.relier')}</Bouton>
        : <Bouton className="vrm-cl-bouton" data-compte-action="relire" disabled={!!enCours} onClick={() => relireEbay(c)}>{enCours === 'relire' ? '…' : tr('rp29.eb.relire')}</Bouton>;
      const secondaire = c.delie ? null : <Bouton variante="discret" className="vrm-cl-bouton" data-compte-action="delier" disabled={!!enCours} onClick={() => delierEbay(c)}>{enCours === 'delier' ? '…' : tr('rp29.eb.delier')}</Bouton>;
      return <CarteCompteLie key={c.ref} plateforme="ebay" id={c.ref} nom={nomCompteLie(c)} etat={etat} age={ageLecture(c.lu, maintenant)} type={c.type}
        inclus={c.delie ? null : !estExclu(exclus, 'ebay', c.ref)} onInclus={() => basculer('ebay', c.ref)} action={action} secondaire={secondaire}/>;
    })}
  </>);
}

/* ── Comptes Vinted liés (gestion des comptes uniquement) ───────────────
   Cet écran ne sert plus qu'à GÉRER les comptes liés (les capturés par
   l'extension) : les lister, les renommer, tester la connexion, resynchroniser.
   Les données (annonces, ventes, achats, messages, bordereaux) vivent désormais
   dans les onglets DÉDIÉS du menu (Annonces / Ventes / Achats / Bordereaux /
   Messages), tous rendus par <Comptabilite/>. On a donc retiré d'ici tout ce
   qui était en doublon (numérotation, sélecteur d'achat, vues, conversations,
   bordereaux) — un seul endroit par chose. */
// (1er déc., brancher-vrm) « Comptes liés » est fondu dans « Mes comptes » : `mode` = 'fiche' (la carte d'UN compte, `uid`, dans sa
// fiche) · 'global' (ce qui vaut pour tous : comptes masqués, déjà reliés ailleurs, l'accueil des comptes reliés) · 'complet' (l'écran d'avant).
function VintedAccounts({ accounts, setAccounts, baseKO, onRetour, mode = 'complet', uid: uidSeul = null }) {
  const [loading, setLoading] = useState(false);

  const [labels, setLabels] = useStateCle('vinted_account_labels', () => load('vinted_account_labels', {}));
  // (20 nov., lot bleam-suite) Le rôle de chaque compte : vente (défaut) · achats · personnel (hors totaux déclarés) — src/rolesComptes.js.
  const [rolesComptes, setRolesComptes] = useStateCle(CLE_ROLES_COMPTES, () => load(CLE_ROLES_COMPTES, {}) || {});
  const [editingLabel, setEditingLabel] = useState(null);
  const [labelDraft, setLabelDraft] = useState('');
  // Email associé à chaque compte (l'adresse à laquelle Vinted écrit — masquée
  // iCloud ou classique). Sert au serveur pour attribuer chaque email de vente/
  // bordereau au bon compte. Synchronisé (vinted_account_emails).
  const [acctEmails, setAcctEmails] = useStateCle('vinted_account_emails', () => load('vinted_account_emails', {}));
  // Téléphone de chaque compte (Julien, 30 sept. : « pour ceux qui font du
  // multi-compte, savoir si les numéros ont servi »). Saisi à la main — Vinted
  // ne l'expose pas dans ce qu'on capte, on ne le devine pas. Synchronisé.
  const [acctPhones, setAcctPhones] = useStateCle('vinted_account_phones', () => load('vinted_account_phones', {}));
  // §5.49 : étiquettes/emails/téléphones des comptes, synchronisés, lus au
  // montage → froids sur un appareil neuf. Cartes : on ne remplit que si vide,
  // jamais par-dessus une saisie faite pendant le chargement.
  useEffect(() => onCloudReady(() => {
    const vide = (o) => !o || Object.keys(o).length === 0;
    setLabels(n => vide(n) ? load('vinted_account_labels', {}) : n);
    setAcctEmails(n => vide(n) ? load('vinted_account_emails', {}) : n);
    setAcctPhones(n => vide(n) ? load('vinted_account_phones', {}) : n);
  }), []);
  const setAcctPhone = (uid, val) => {
    const u = { ...acctPhones, [String(uid)]: val };
    if (!String(val).trim()) delete u[String(uid)];
    setAcctPhones(u); save('vinted_account_phones', u);
  };
  // Même numéro sur deux comptes : la comparaison se fait chiffres seuls
  // (« 06 12… » et « +33 6 12… » sont le même numéro).
  const telNorm = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.startsWith('33') && d.length === 11 ? '0' + d.slice(2) : d; };
  const [reput, setReput] = useState({}); // { uid: { rating, count, pos, neg } } — note vendeur captée
  const [typesProfil, setTypesProfil] = useState({}); // { uid: true (pro) | false (particulier) } — lu dans le profil capté
  // (11 nov., lot vinted-pro) Les e-mails de vente où VINTED écrit « membre Vinted Pro »
  // (`pro:true`, api/email-inbound.js), comptés PAR compte (uid) — scalaires seulement.
  // undefined en cours · null pas su · { uid: n } lu.
  const [emailsPro, setEmailsPro] = useState(undefined);
  useEffect(() => { let mort = false; (async () => {
    try { const r = await lireTout('id=like.email_sale_*&data->>pro=eq.true&select=uid:data->>uid', { strict: true });
      if (mort) return; if (!Array.isArray(r)) { setEmailsPro(null); return; }
      const m = {}; for (const x of r) { const u = String((x && x.uid) || ''); if (u) m[u] = (m[u] || 0) + 1; } setEmailsPro(m);
    } catch (_) { if (!mort) setEmailsPro(null); }
  })(); return () => { mort = true; }; }, []);
  const [photosProfil, setPhotosProfil] = useState({}); // { uid: adresse de la photo de profil Vinted } — lue dans le profil capté
  const setAcctEmail = (uid, val) => {
    const conflit=conflitAdresseCompte(acctEmails,uid,val);
    if(conflit){const autre=accounts.find(a=>String(a.vinted_user_id)===conflit);toast(tr('td.adr.dejaAssociee', { compte: autre?.login || tr('td.adr.autreCompte') }));return;}
    const u = { ...acctEmails, [String(uid)]: val.trim() };
    if (!u[String(uid)]) delete u[String(uid)];
    setAcctEmails(u); save('vinted_account_emails', u);
  };
  // Auto-remplissage : l'extension capte le profil Vinted (users/current) qui
  // contient l'email du compte. On remplit les champs vides automatiquement —
  // la saisie manuelle reste possible et n'est jamais écrasée.
  useEffect(() => { (async () => {
    try {
      // ⚠️ (29 déc., revue-parametres #33, §4.4) Jamais `select=data` : les champs lus, projetés, paginés (`lireTout`) ; la fiche
      // d'UN compte ne lit que SA ligne. La forme d'avant (`data.uid`, `data.payload.user`) est refaite ici pour la suite.
      const U = 'data->payload->user';
      const brut = await lireTout(`${mode === 'fiche' && uidSeul ? `id=eq.harvest_${encodeURIComponent(String(uidSeul))}_profile` : 'id=like.harvest_*_profile'}&select=id,uid:data->>uid,rep:${U}->feedback_reputation,cnt:${U}->feedback_count,pos:${U}->positive_feedback_count,neg:${U}->negative_feedback_count,photo:${U}->photo,email:${U}->>email,biz:${U}->business,ba:${U}->business_account,baid:${U}->business_account_id`);
      if (!Array.isArray(brut)) return;
      const rows = brut.map((x) => ({ id: x.id, data: { uid: x.uid, payload: { user: { feedback_reputation: x.rep, feedback_count: x.cnt, positive_feedback_count: x.pos, negative_feedback_count: x.neg, photo: x.photo, email: x.email, business: x.biz, business_account: x.ba, business_account_id: x.baid } } } }));
      // Note vendeur (feedback_reputation 0..1) + nb d'avis, si Vinted les fournit.
      const rep = {};
      rows.forEach(r => {
        const uid = String((r.data && r.data.uid) || ((r.id || '').match(/^harvest_(\d+)_profile$/) || [])[1] || '');
        const usr = r.data && r.data.payload && r.data.payload.user;
        if (uid && usr) {
          const rating = typeof usr.feedback_reputation === 'number' ? usr.feedback_reputation : null;
          const count = Number.isFinite(usr.feedback_count) ? usr.feedback_count : null;
          if (rating != null || count != null) rep[uid] = { rating, count, pos: usr.positive_feedback_count, neg: usr.negative_feedback_count };
        }
      });
      if (Object.keys(rep).length) setReput(rep);
      // Photo de profil Vinted (Julien, 27 oct. : « dans Comptes liés, la photo
      // de profil, pour tous les comptes »). Le profil capté la porte déjà ;
      // un compte sans photo sur Vinted garde son initiale.
      const ph = {};
      rows.forEach(r => {
        const uid = String((r.data && r.data.uid) || ((r.id || '').match(/^harvest_(\d+)_profile$/) || [])[1] || '');
        const photo = r.data && r.data.payload && r.data.payload.user && r.data.payload.user.photo;
        if (!uid || !photo || typeof photo !== 'object') return;
        const th = Array.isArray(photo.thumbnails) ? photo.thumbnails : [];
        const petit = th.find(t => t && /100|150|thumb/.test(String(t.type || '')) && t.url);
        const u = (petit && petit.url) || photo.url || photo.full_size_url || '';
        if (/^https:\/\//.test(u)) ph[uid] = u;
      });
      if (Object.keys(ph).length) setPhotosProfil(ph);
      const typ = {};
      rows.forEach(r => {
        const uid = String((r.data && r.data.uid) || ((r.id || '').match(/^harvest_(\d+)_profile$/) || [])[1] || '');
        const t = typeCompteVinted(r.data && r.data.payload);
        if (uid && typeof t === 'boolean') typ[uid] = t;
      });
      if (Object.keys(typ).length) setTypesProfil(typ);
      setAcctEmails(prev => {
        const u = { ...prev }; let changed = false;
        rows.forEach(r => {
          const uid = String((r.data && r.data.uid) || ((r.id || '').match(/^harvest_(\d+)_profile$/) || [])[1] || '');
          const email = r.data && r.data.payload && r.data.payload.user && r.data.payload.user.email;
          if (uid && email && !u[uid] && !conflitAdresseCompte(u,uid,email)) { u[uid] = email; changed = true; }
        });
        if (changed) save('vinted_account_emails', u);
        return changed ? u : prev;
      });
    } catch (_) {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })(); }, []);
  // ── DIAGNOSTIC : santé de chaque compte (dernière capture par l'extension) ──
  // Requête LÉGÈRE : on ne lit que la colonne updated_at des lignes harvest_* (pas
  // les gros payloads) → pour chaque compte, la date de dernière capture. Croisé
  // avec updated_at du compte (fraîcheur du token) et la liste des bloqués.
  const [lastCap, setLastCap] = useState(undefined); // (29 déc., revue-parametres #5) undefined on lit · null pas su · { uid: ms }
  const blockedAccts = useMemo(() => new Set((load('vinted_accounts_blocked', []) || []).map(String)), []);
  const lireCaps = React.useCallback(async () => { setLastCap(undefined); let by = null; try { by = await lireDernieresCaptures(); } catch (_) { by = null; } setLastCap(by && typeof by === 'object' ? by : null); }, []);
  useEffect(() => { lireCaps(); }, [lireCaps]);
  // ÉTAT ÉVALUÉ PAR L'EXTENSION (5.181, `noterEtatCompte`) : actif / banni, lu
  // dans le champ `is_account_banned` du profil Vinted qu'elle reçoit déjà.
  // Trois états : `undefined` en cours · `null` pas su (lecture ratée) · objet lu.
  // « Pas su » ne fait jamais « banni » : on retombe sur ce qu'on savait déjà.
  const [etatExt, setEtatExt] = useState(undefined);
  useEffect(() => {
    let mort = false, t = null;
    const lire = async () => {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_comptes_etat&select=data`, { headers: sbAuth() });
        if (!r.ok) { if (!mort) setEtatExt(null); return; }
        const rows = await r.json();
        if (!Array.isArray(rows)) { if (!mort) setEtatExt(null); return; }
        const d = (rows[0] && rows[0].data) || {};
        if (!mort) setEtatExt((d.comptes && typeof d.comptes === 'object') ? d.comptes : {});
      } catch (_) { if (!mort) setEtatExt(null); }
    };
    lire();
    const f = (e) => { const d = e && e.detail; if (!d || d.type !== 'maj' || d.quoi !== 'etatcompte') return; clearTimeout(t); t = setTimeout(lire, 800); };
    window.addEventListener('vrm:ext', f);
    return () => { mort = true; clearTimeout(t); window.removeEventListener('vrm:ext', f); };
  }, []);
  // ⚠️ 1 compte Vinted = 1 compte VRM (verrou en base, index unique global).
  // Si le compte Vinted ouvert dans TON Chrome n'est pas dans tes comptes liés
  // ET appartient déjà à un AUTRE compte VRM, VRM ne captera rien pour lui :
  // on le DIT clairement (sinon l'écran reste vide, sans explication). Le
  // serveur ne répond qu'un oui/non — jamais QUI le possède. « Pas su » (pas de
  // clé de service, lecture ratée, compte à soi, compte libre) ⇒ pas d'alerte.
  const [vintedPris, setVintedPris] = useState(false);
  // (9 nov.) Le refus NOTÉ par le serveur (src/vintedDejaRelie.js) : une lecture,
  // partagée avec la carte ; la ligne « en direct » ci-dessous se tait pour un
  // compte que la carte dit déjà.
  const [litigesLus, setLitigesLus] = useState(undefined);
  useEffect(() => { let mort = false; lireLitigesVinted().then((x) => { if (!mort) setLitigesLus(x); }); return () => { mort = true; }; }, []);
  const lireLitigesLus = React.useCallback(() => Promise.resolve(litigesLus), [litigesLus]);
  const prisRef = React.useRef('');
  useEffect(() => {
    let mort = false;
    const verifier = () => {
      const v = vintedDeChrome();
      const uid = v && v.uid ? String(v.uid) : '';
      if (!uid || accounts.some(a => String(a.vinted_user_id) === uid)) { prisRef.current = ''; setVintedPris(false); return; }
      if (prisRef.current === uid) return; // déjà vérifié ce compte
      prisRef.current = uid;
      fetch(`/api/compte?mode=vinted-pris&id=${encodeURIComponent(uid)}`, { headers: enTeteSession() })
        .then(r => (r.ok ? r.json() : null))
        .then(j => { if (!mort) setVintedPris(j && j.pris ? { login: (v.login || ''), uid } : false); })
        .catch(() => { if (!mort) setVintedPris(false); });
    };
    verifier();
    const f = () => verifier();
    window.addEventListener('vrm:ext', f);
    return () => { mort = true; window.removeEventListener('vrm:ext', f); };
  }, [accounts]);
  const acctHealth = (acc) => {
    const uid = String(acc.vinted_user_id);
    const ev = etatExt && etatExt[uid];
    const evLu = ev && (ev.etat === 'banni' || ev.etat === 'actif') ? ev : null;
    const evQuand = evLu && evLu.at ? (() => { try { return new Date(evLu.at).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } })() : '';
    // ⚠️⚠️ UN CHOIX N'EST PAS UNE PANNE. Vu en capture le 9 septembre :
    // l'en-tête annonçait « 2 en panne » en ROUGE, et l'un des deux était
    // `vendeurx_p` — le compte que Julien a lui-même EXCLU de l'application
    // (le bandeau juste au-dessus le dit : « 1 compte est exclu »). Sa carte
    // affichait donc « Masqué (annonces + compta) » ET « Pas capté (il y a
    // 38 j) » en rouge, avec le conseil « repasse sur vinted.fr » — c'est-à-dire
    // exactement ce qu'il ne faut PAS faire pour un compte qu'on a mis de côté.
    // Même famille que le panneau de sécurité : une fausse alerte est ce qui
    // fait cesser de lire les vraies. Un compte exclu n'a plus d'état de
    // fraîcheur — il est simplement hors de l'app, en gris, sans consigne.
    // ⚠️ Cette branche vient EN PREMIER, avant même « refusé par Vinted » :
    // masquer un compte est très souvent la RÉPONSE à un blocage (le bouton le
    // dit : « idéal pour un compte bloqué ou fermé »). Une fois le geste fait,
    // l'app n'a plus à le réclamer. La raison reste écrite dans l'infobulle.
    if (hiddenAccts.has(uid)) return { etat: 'exclu', ic: 'eyeOff', label: 'Exclu de l\'app', color: C.muted,
      hint: `Tu as masqué ce compte : ses annonces, ses ventes et ses achats n'apparaissent nulle part.${blockedAccts.has(uid) ? ' (Vinted l\'avait aussi refusé.)' : ''} Sa date de capture ne veut donc plus rien dire ici — rien à rattraper.` };
    // L'extension l'a LU dans le profil Vinted : c'est la preuve la plus forte,
    // elle passe avant la liste locale (un refus 403 vu par cet appareil).
    if (evLu && evLu.etat === 'banni') return { etat: 'bad', source: 'extension', ic: 'alert', label: 'Banni par Vinted', color: C.danger, hint: `Vinted le dit lui-même dans le profil du compte (lu par l'extension${evQuand ? ` le ${evQuand}` : ''}). Rien n'est masqué tout seul : masque-le si tu ne veux plus voir ses annonces.` };
    if (!evLu && blockedAccts.has(uid)) return { etat: 'bad', source: 'appareil', ic: 'alert', label: 'Accès refusé', color: C.warn, hint: 'Vinted a refusé un accès à ce compte. Ce refus ne suffit pas à confirmer un blocage : reconnecte ce compte sur Vinted pour actualiser son état.' };
    // (16 oct.) Julien : « juste s'il est actif ou banni, l'extension doit
    // évaluer l'état du compte ». Deux états sur la pastille ; la fraîcheur de
    // la capture n'est plus une alerte, seulement une ligne grise (`ago`).
    const cap = lastCap ? lastCap[uid] : null;
    const ageH = cap ? (Date.now() - cap) / 3600000 : null;
    const ago = lastCap === null ? tr('rp29.capturePasSu') : lastCap === undefined ? '…' : ageH == null ? 'pas encore capté' : ageH < 1 ? 'capté il y a moins d\'une heure' : ageH < 48 ? `capté il y a ${Math.round(ageH)} h` : `capté il y a ${Math.round(ageH / 24)} j`;
    const lu = evLu ? ` · état lu par l'extension${evQuand ? ` le ${evQuand}` : ''}` : '';
    if (!evLu) return { etat: 'inconnu', source: '', ic: 'info', label: 'État non vérifié', color: C.muted, hint: `Le statut de ce compte n'a pas encore pu être confirmé. Ouvre ce compte sur Vinted avec l'extension connectée pour l'actualiser · ${ago}.`, ago };
    return { etat: 'ok', source: evLu ? 'extension' : '', ic: 'check', label: 'Actif', color: C.text, hint: `Compte actif · ${ago}${lu}.`, ago };
  };
  // Comptes exclus de la comptabilité (leurs ventes ne comptent pas).
  // (29 déc., revue-parametres #1 #30) Lue ET relue (nuage prêt, relecture, toute écriture) ; le geste recalcule depuis la clé.
  const [masquesListe, modifierMasques] = useCleSynchro('vinted_accounts_hidden', lireMasquesVinted);
  const hiddenAccts = React.useMemo(() => new Set(masquesListe), [masquesListe]);
  // ⚠️ MASQUER SE DEMANDE, RÉAFFICHER NON. La confirmation vivait sur les puces
  // de l'écran Annonces (Julien masquait des comptes en croyant FILTRER —
  // vérifié en base) ; ces puces sont parties ici le 2 octobre (H1), la
  // confirmation les suit. Le geste retire le compte de partout, sur tous les
  // appareils.
  const toggleAcctCompta = async (uid) => {
    const k = String(uid);
    if (!hiddenAccts.has(k)) {
      const a = (accounts || []).find(x => String(x.vinted_user_id) === k);
      const nom = a ? (labels[a.vinted_user_id] || a.login || `#${k}`) : `#${k}`;
      const ok = await askConfirm({
        title: tr('rp29.masquer.titre', { nom }),
        desc: tr('rp29.masquer.desc'),
        ok: tr('rp29.masquer.ok'), cancel: tr('rp29.annuler'), danger: true,
      });
      if (!ok) return;
    }
    modifierMasques((avant) => { const n = new Set(avant); if (n.has(k)) n.delete(k); else n.add(k); return [...n]; });
  };

  const startEditLabel = (acc) => { setEditingLabel(acc.vinted_user_id); setLabelDraft(labels[acc.vinted_user_id] || acc.login || ''); };
  const commitLabel = (acc) => {
    const u = { ...labels, [acc.vinted_user_id]: labelDraft.trim() };
    if (!u[acc.vinted_user_id]) delete u[acc.vinted_user_id];
    setLabels(u); save('vinted_account_labels', u);
    setEditingLabel(null);
  };
  const accountName = (acc) => labels[acc.vinted_user_id] || acc.login || `Compte #${acc.vinted_user_id}`;

  // Déconnecter un compte : le retire de l'app (Supabase + state). Utile quand un
  // compte est bloqué/fermé définitivement. On garde son étiquette au cas où.
  const [removing, setRemoving] = useState(null);
  const disconnectAccount = async (acc) => {
    if (!await askConfirm({
      title: `Supprimer « ${accountName(acc)} » ?`,
      // On dit exactement ce qui part, et ce qui reste. « Déconnecter » laissait
      // croire à un simple débranchement — Julien veut choisir ses comptes et
      // supprimer les autres pour de bon.
      // ⚠️ (7 déc., lot reglages-donnees) La phrase disait « son chiffre d'affaires
      //    passé reste dans tes statistiques » : FAUX. `deleteVintedAccount` vide ses
      //    lignes et `comptesSupprimes.js` l'écarte de toutes les lectures (décision
      //    du 29 oct. : ses ventes sortent du CA déclaré). On dit la vérité.
      desc: tr('reglagesDonnees.supprimerCompte.desc'),
      ok: 'Supprimer', cancel: 'Garder', danger: true,
    })) return;
    // ⚠️ UNE SEULE QUESTION (une deuxième feuille bloquait la suppression).
    //    (7 déc.) L'écriture de `vinted_ca_keep_removed` est RETIRÉE : aucune
    //    lecture nulle part ne s'en servait, elle laissait croire que le CA restait.
    // ⚠️ On MASQUE aussi le compte de façon permanente (vinted_accounts_hidden,
    // clé synchronisée). Supprimer la ligne Supabase ne suffit pas : un compte
    // encore connecté dans Chrome est RE-CAPTURÉ par l'extension au prochain
    // passage sur Vinted, et il revenait dans les annonces + les stats (plainte
    // de Julien : « je l'ai supprimé mais il est toujours là »). Le masque, lui,
    // survit à la re-capture (il est posé sur l'uid, pas sur la ligne du compte)
    // → annonces ET stats l'excluent pour de bon (skipAcc / acctOff).
    // ⚠️ ON NE MASQUE PLUS EN PLUS DE SUPPRIMER. `deleteVintedAccount` inscrit
    // désormais le compte dans `vrm_blocked_accounts` (l'extension refuse de le
    // recapter) ET vide ses lignes moissonnées. Ajouter en prime son uid à
    // `vinted_accounts_hidden` — une clé SYNCHRONISÉE — le faisait apparaître
    // « masqué » sur tous les appareils alors qu'il était supprimé : c'est la
    // moitié de la confusion « mes comptes sont tous masqués » (§5.09/§5.10).
    setRemoving(acc.vinted_user_id);
    const r = await deleteVintedAccount(acc.vinted_user_id, acc.login);
    setRemoving(null);
    // ⚠️ Le mémo « ne le recapte plus » et la suppression des jetons sont DEUX
    //    choses. Quand le mémo n'a pas pu être écrit (base injoignable), le
    //    compte est bien parti mais l'extension peut le ramener : on le dit, et
    //    on dit le geste. Se taire, c'est le défaut d'origine (« je l'ai
    //    supprimé mais il est toujours là »).
    if (!r.ok) { toast(tr('td.echecSuppressionReessaie'), 'err'); return; }   // (28 déc.) rien de supprimé : le compte RESTE à l'écran
    toast(r.memo ? tr('td.cpt.supprime', { nom: accountName(acc) }) : tr('td.cpt.supprimeSansMemo', { nom: accountName(acc) }));
    setAccounts(prev => prev.filter(a => a.vinted_user_id !== acc.vinted_user_id));
  };

  // ── ANNONCES RETIRÉES POUR DE BON (26 oct.) — voir `annoncesRetirees` ─────────
  const [retireesAnn, modifierRetireesAnn] = useCleSynchro(ANNONCES_RETIREES, () => objetCleLue(load(ANNONCES_RETIREES, {})));   // (29 déc., revue-parametres #30)
  const retirerAnnoncesPourDeBon = async (acc) => {
    if (!acc) return;
    if (!await askConfirm({
      title: tr('rp29.annR.titre', { nom: accountName(acc) }),
      desc: tr('rp29.annR.desc'),
      ok: tr('rp29.annR.ok'), cancel: tr('rp29.annuler'),
    })) return;
    const uid = String(acc.vinted_user_id);
    modifierRetireesAnn((avant) => ({ ...avant, [uid]: { at: new Date().toISOString(), login: acc.login || '' } }));
    setDelCible(null);
    toast(tr('td.cpt.annoncesRetirees', { nom: accountName(acc) }));
  };
  const remettreAnnonces = (acc) => {
    const uid = String(acc.vinted_user_id);
    modifierRetireesAnn((avant) => { const suivant = { ...avant }; delete suivant[uid]; return suivant; });
    toast(tr('td.cpt.annoncesRemises', { nom: accountName(acc) }));
  };

  // ── MESSAGES RETIRÉS POUR DE BON (26 oct.) — voir `messagesRetires` ──────────
  const [retiresMsg, modifierRetiresMsg] = useCleSynchro(MESSAGES_RETIRES, () => objetCleLue(load(MESSAGES_RETIRES, {})));   // (29 déc., revue-parametres #30)
  const retirerMessagesPourDeBon = async (acc) => {
    if (!acc) return;
    if (!await askConfirm({
      title: tr('rp29.msgR.titre', { nom: accountName(acc) }),
      desc: tr('rp29.msgR.desc'),
      ok: tr('rp29.msgR.ok'), cancel: tr('rp29.annuler'),
    })) return;
    const uid = String(acc.vinted_user_id);
    modifierRetiresMsg((avant) => ({ ...avant, [uid]: { at: new Date().toISOString(), login: acc.login || '' } }));
    setDelCible(null);
    toast(tr('td.cpt.messagesRetires', { nom: accountName(acc) }));
  };
  const remettreMessages = (acc) => {
    const uid = String(acc.vinted_user_id);
    modifierRetiresMsg((avant) => { const suivant = { ...avant }; delete suivant[uid]; return suivant; });
    toast(tr('td.cpt.messagesRemis', { nom: accountName(acc) }));
  };

  // ── SUPPRESSION CIBLÉE (modale, récupérable) ────────────────────────────────
  // Julien : « on doit pouvoir sélectionner si on veut tout enlever — la compta,
  // les ventes, les achats, les annonces » + « pour récupérer, je reconnecte
  // l'extension ». La modale efface les lignes CHOISIES (récupérables à la
  // prochaine capture) ; elle n'écrit JAMAIS la liste noire. La compta se
  // calcule sur les ventes : la modale le dit, pas de fausse case qui
  // dupliquerait « ventes ». Le blocage définitif reste une option à part.
  const [delCible, setDelCible] = useState(null);     // le compte visé, ou null
  const [tscCible, setTscCible] = useState(null);     // (1er déc.) « Tout supprimer » : le compte visé, ou null
  // Écarté pendant la feuille : à « Fermer », la FICHE du compte (Mes comptes › compte) n'a plus rien à montrer ⇒ retour à « Mes comptes ».
  const tscParti = useRef(false);
  const [delScopes, setDelScopes] = useState({ annonces: true, ventes: true, bordereaux: true, releves: true, achats: true, messages: true, compte: true });
  const [delBusy, setDelBusy] = useState(false);
  const ouvrirSuppression = (acc) => { setDelScopes({ annonces: true, ventes: true, bordereaux: true, releves: true, achats: true, messages: true, compte: true }); setDelCible(acc); };
  const rienCoche = !delScopes.annonces && !delScopes.ventes && !delScopes.bordereaux && !delScopes.releves && !delScopes.achats && !delScopes.messages && !delScopes.compte;
  const confirmerSuppression = async () => {
    const acc = delCible; if (!acc || rienCoche) return;
    setDelBusy(true);
    const r = await supprimerDonneesCompte(acc.vinted_user_id, acc.login, delScopes);
    setDelBusy(false);
    if (!r.ok) { toast(tr('td.echecSuppressionReessaie')); return; }
    toast(delScopes.compte ? tr('td.cpt.retire', { nom: accountName(acc) }) : tr('td.cpt.donneesEffacees', { nom: accountName(acc) }));
    // Si on a retiré le compte lui-même, il quitte la liste ; sinon il reste
    // (ses lignes effacées se re-captent).
    if (delScopes.compte) setAccounts(prev => prev.filter(a => a.vinted_user_id !== acc.vinted_user_id));
    setDelCible(null);
  };
  // Blocage DÉFINITIF (option à part, dans la modale) : compte fermé par Vinted
  // — l'extension ne doit plus JAMAIS le recapter. On DÉLÈGUE à
  // `disconnectAccount`, le chemin éprouvé (sa propre confirmation, l'écriture
  // `vrm_blocked_accounts`, le toast) : pas de
  // logique dupliquée, et `disconnectAccount` reste vivant (pas de code mort).
  const bloquerDefinitif = async () => {
    const acc = delCible; if (!acc) return;
    setDelCible(null);
    await disconnectAccount(acc);
  };

  const refreshAccounts = async (geste) => {
    setLoading(true);
    const list = await fetchVintedAccounts();
    // ⚠️ Un échec ne doit pas EFFACER la liste affichée : sinon un « ↻ Actualiser »
    //    pendant une panne fait disparaître ses neuf comptes sous ses yeux.
    if (Array.isArray(list)) setAccounts(list);
    setLoading(false);
    if (geste === true) toast(tr(Array.isArray(list) ? 'td.cpt.relireOk' : 'td.cpt.relirePanne'), Array.isArray(list) ? 'ok' : 'err');   // (28 déc.) SON toucher a toujours une réponse
  };
  useEffect(() => { if (mode !== 'fiche') refreshAccounts(); /* eslint-disable-next-line */ }, []);


  // ── TOUT REMETTRE : le seul écran qui décide de ce qui manque ──────────────
  // Demande de Julien : « mets TOUTES les annonces et TOUTES les ventes dans
  // l'application ». Relevé du 15 août : 9 annonces et 153 ventes visibles,
  // pour **112 annonces et 514 ventes réellement captées** — l'écart n'est pas
  // une perte de données, c'est trois comptes masqués (des puces tapées par
  // erreur, §5.10) et un compte retiré qui porte à lui seul 96 annonces et
  // 284 ventes. Un bouton remet tout, au lieu de chercher où ça coince.
  // (29 déc., revue-parametres #6 #49) Trois états : `undefined` on lit · `null` pas su (lecture ratée : jamais « 0 retiré ») · { uids, logins }.
  const [retires, setRetires] = useState(undefined);   // { uids:[], logins:[] }
  const [remise, setRemise] = useState(false);
  const lireRetires = React.useCallback(async () => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vrm_blocked_accounts&select=data`, { headers: sbAuth() });
      if (!r.ok) { setRetires(null); return; }
      const j = await r.json();
      setRetires((j[0] && j[0].data) || { uids: [], logins: [] });
    } catch (_) { setRetires(null); }
  }, []);
  useEffect(() => { lireRetires(); }, [lireRetires]);
  // Les MASQUÉS (vinted_accounts_hidden) et les RETIRÉS (vrm_blocked_accounts, comptes supprimés) se disent À PART ; un compte
  // dans les deux listes n'est compté qu'une fois (parmi les masqués).
  const nbMasques = hiddenAccts.size;
  const nbRetires = retires ? [...new Set(((retires.uids) || []).map(String))].filter((u) => !hiddenAccts.has(u)).length : retires;
  const nbExclus = nbMasques + (nbRetires || 0);
  const toutAfficher = async () => {
    if (!await askConfirm({
      title: tr('rp29.toutR.titre'),
      desc: tr('rp29.toutR.desc'),
      ok: tr('rp29.toutReafficher'), cancel: tr('rp29.annuler'),
    })) return;
    setRemise(true);
    // (7 déc., reglages-donnees) LA BASE D'ABORD, et sa réponse LUE : un 401, un 5xx ou un 522 ne lève rien (`fetch`), et
    // l'écran annonçait « Tous les comptes sont réaffichés » alors que la liste noire restait en base (le compte re-supprimé
    // au chargement suivant). Écriture refusée ou coupée ⇒ RIEN n'est réaffiché ici, et c'est dit.
    let w = null;
    try {
      w = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vrm_blocked_accounts`, {
        method: 'PATCH',
        headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify(withOwner({ data: { uids: [], logins: [], note: 'tout réaffiché depuis l\'app' } })),
      });
    } catch (_) { w = null; }
    if (!w || !w.ok) { setRemise(false); toast(tr('reglagesDonnees.toutAfficher.echec')); return; }
    setRetires({ uids: [], logins: [] });
    modifierMasques(() => []);
    // ⚠️ Ici `blockedAccts` est un useMemo (pas d'état) : on écrit la clé, et
    // l'app la relit au prochain démarrage. Appeler un `setBlockedAccts`
    // inexistant dans CE composant planterait l'écran (même famille de bug
    // qu'en §26 : un identifiant absent que le build ne voit pas).
    save('vinted_accounts_blocked', []);
    await refreshAccounts();
    setRemise(false);
    toast(tr('td.tousComptesSontReaffiches'));
  };

  const bandeauExclus = (nbMasques > 0 || (nbRetires && nbRetires > 0) || (nbRetires === null && nbMasques > 0)) ? (
        <div className="vrm-cl-alerte" data-comptes-exclus={String(nbExclus)} data-comptes-masques={String(nbMasques)} data-comptes-retires={nbRetires == null ? 'pas-su' : String(nbRetires)}>
          <span>{[nbMasques > 0 ? tr('rp29.masques', { n: nbMasques }) : null, nbRetires === null ? tr('rp29.retiresPasSu') : nbRetires > 0 ? tr('rp29.retires', { n: nbRetires }) : null].filter(Boolean).join(' · ')}</span>
          {nbRetires === null && <Bouton variante="discret" data-retires-relire="" onClick={lireRetires}>{tr('commun.reessayer')}</Bouton>}
          <Bouton data-tout-reafficher onClick={toutAfficher} disabled={remise}>{remise ? '…' : tr('rp29.toutReafficher')}</Bouton>
        </div>
      ) : null;
  // (3 nov.) Les comptes des autres plateformes, sur le même écran (« Comptes liés »).
  const [autres, relireAutres] = useComptesAutresSites();
  const ouvertChrome = (() => { const v = vintedDeChrome(); return v && v.uid ? String(v.uid) : ''; })();
  const santes = accounts.map(acctHealth);
  const nbActifs = santes.filter(s=>s.etat==='ok').length, nbBannis = santes.filter(s=>s.etat==='bad').length;
  // (6 nov., vague 2) Les e-mails de chaque compte : la règle des comptes muets (§11).
  const etatEmails = useEtatEmailsComptes(accounts);
  const emailsDe = (uid) => ligneEmailsCompte(etatEmails.etat, (etatEmails.lignes || []).find((l) => l.uid === String(uid)) || null);
  const carteVinted = (acc) => {
    const uid = String(acc.vinted_user_id);
    const h = acctHealth(acc);
    const ev = etatExt && etatExt[uid];
    const proProfil = ev && typeof ev.pro === 'boolean' ? ev.pro : (typeof typesProfil[uid] === 'boolean' ? typesProfil[uid] : null);
    // (11 nov., lot vinted-pro) Pro seulement si LU : le profil d'abord, sinon la mention de Vinted dans un e-mail.
    const statutPro = statutProVinted({ profil: proProfil, emailsPro: emailsPro ? (emailsPro[uid] || 0) : null });
    const pro = statutPro.etat === 'pro' ? true : statutPro.etat === 'particulier' ? false : null;
    // (29 déc., revue-parametres #5) « pas su » (lecture ratée) et « on lit » ne deviennent jamais « Jamais lu ».
    const banniExt = h.etat === 'bad' && h.source === 'extension';
    let etat = (!banniExt && ouvertChrome !== uid && lastCap === undefined) ? 'lecture' : (!banniExt && ouvertChrome !== uid && lastCap === null) ? 'passu'
      : etatCompteLie({ banni: banniExt, ouvert: ouvertChrome === uid, lu: (lastCap && lastCap[uid]) || null });
    if (h.etat === 'bad' && h.source !== 'extension' && (etat === 'lu' || etat === 'ouvert')) etat = 'a-relire';
    const r = reput[uid];
    const nomAff = accountName(acc);
    return (
      <CarteCompteLie key={uid} plateforme="vinted" id={uid} nom={nomAff} photo={photosProfil[uid] || ''} etat={etat} age={ageLecture(lastCap ? lastCap[uid] : null, Date.now())}
        type={pro == null ? '' : pro ? 'pro' : 'particulier'} inclus={!hiddenAccts.has(uid)} onInclus={() => toggleAcctCompta(acc.vinted_user_id)}
        etatVinted={{ etat: h.etat === 'bad' ? 'banni' : h.etat === 'exclu' ? 'masque' : 'actif', source: h.source || '', hint: h.hint }}
        emails={<><PhraseComptePro statut={statutPro}/>{statutPro.etat === 'pro' ? <ArgentComptePro uid={uid} lireTout={lireTout}/> : null}<LigneEmailsCompte ligne={emailsDe(uid)} uid={uid} login={acc.login || nomAff}/></>}
        action={<a className="vrm-b vrm-b-discret vrm-cl-bouton" href={`https://www.vinted.fr/member/${encodeURIComponent(uid)}`} target="_blank" rel="noreferrer" data-compte-action="ouvrir">{tr('cl.ouvrir')}</a>}
        enfants={(
          <details data-gerer-compte="" className="vrm-cl-gerer">
            <summary>{tr('rp29.gerer')}</summary>
            <div style={{display:'flex',flexDirection:'column',gap:8,paddingBottom:4}}>
              {/* (29 déc., revue-parametres #31) `key` = l'étiquette LUE : arrivée du nuage après le 1er rendu ⇒ le champ la montre ;
                  au blur, rien n'est écrit si rien n'a changé, et la liste réécrite part de la clé lue au toucher (jamais d'une copie). */}
              <input key={`lab-${uid}-${labels[acc.vinted_user_id] || ''}`} data-nom-affiche={uid} defaultValue={labels[acc.vinted_user_id] || ''} placeholder={acc.login || `#${uid}`} aria-label={tr('td.nomAffiche')}
                onBlur={(e) => { const v = e.target.value.trim(); const lu = load('vinted_account_labels', {}) || {}; if (v === (lu[acc.vinted_user_id] || '').trim()) return; const u = { ...lu, [acc.vinted_user_id]: v }; if (!v) delete u[acc.vinted_user_id]; setLabels(u); save('vinted_account_labels', u); }}
                style={{width:'100%',maxWidth:320,boxSizing:'border-box',border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',fontSize:15,fontFamily:'inherit',background:C.surface,color:C.text}}/>
              <div role="radiogroup" aria-label={tr('roles.titre')} data-role-compte={roleCompte(rolesComptes, uid)} className="vrm-cl-role">
                {ROLES_COMPTE.map((r) => <button key={r} type="button" role="radio" aria-checked={roleCompte(rolesComptes, uid) === r} data-role-choix={r} className="sb-touche"
                  onClick={() => { const u = avecRole(rolesComptes, uid, r); setRolesComptes(u); save(CLE_ROLES_COMPTES, u); }}>{tr({ vente: 'roles.vente', achats: 'roles.achats', perso: 'roles.perso' }[r])}</button>)}
              </div>
              {roleCompte(rolesComptes, uid) === 'perso' && <div data-role-perso-note="" style={{fontSize:13,color:C.muted}}>{tr('roles.persoNote')}</div>}
              <input value={acctEmails[uid] || ''} onChange={e=>setAcctEmail(acc.vinted_user_id, e.target.value)} placeholder={tr('td.eMailCompte')} aria-label={tr('td.eMailCompte')}
                style={{width:'100%',maxWidth:320,boxSizing:'border-box',border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',fontSize:15,fontFamily:'inherit',background:C.surface,color:C.text}}/>
              <input type="tel" inputMode="tel" value={acctPhones[uid] || ''} onChange={e=>setAcctPhone(acc.vinted_user_id, e.target.value)} placeholder={tr('td.telephoneCompte')} aria-label={tr('td.telephoneCompte')}
                style={{width:'100%',maxWidth:320,boxSizing:'border-box',border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',fontSize:15,fontFamily:'inherit',background:C.surface,color:C.text}}/>
              {(()=>{ const n=telNorm(acctPhones[uid]); if(n.length<9) return null;
                const autresT=(accounts||[]).filter(o=>String(o.vinted_user_id)!==uid && telNorm(acctPhones[String(o.vinted_user_id)])===n).map(o=>labels[String(o.vinted_user_id)]||o.login||`#${o.vinted_user_id}`);
                return autresT.length ? <div style={{fontSize:13,color:C.warn}}>{tr('rp29.telAussi', { comptes: autresT.join(', ') })}</div> : null; })()}
              {r && (r.rating != null || r.count != null) && <div style={{fontSize:13,color:C.muted}}>{r.rating != null ? `${(r.rating*5).toFixed(2)}/5` : ''}{r.rating != null && r.count != null ? ' · ' : ''}{r.count != null ? tr('rp29.avis', { n: r.count }) : ''}{r.neg > 0 ? ` · ${tr('rp29.negatifs', { n: r.neg })}` : ''}</div>}
              {retireesAnn[uid] && <span data-annonces-retirees={uid} style={{fontSize:13,color:C.muted}}>{tr('rp29.annRetirees')} · <BoutonNatif variante="texte" bloc="contenu" className="vrm-lien-action" onClick={()=>remettreAnnonces(acc)}>{tr('rp29.lesRemettre')}</BoutonNatif></span>}
              {retiresMsg[uid] && <span data-messages-retires={uid} style={{fontSize:13,color:C.muted}}>{tr('rp29.msgRetires')} · <BoutonNatif variante="texte" bloc="contenu" className="vrm-lien-action" onClick={()=>remettreMessages(acc)}>{tr('rp29.lesRemettre')}</BoutonNatif></span>}
              <Bouton variante="discret" icone="trash" onClick={()=>ouvrirSuppression(acc)}>{tr('rp29.supDonnees')}</Bouton>
              {/* (1er déc., Julien) « en plus de désactiver un compte, tout supprimer » : la feuille en deux temps (src/ToutSupprimerCompte.jsx). */}
              <Bouton variante="discret" icone="trash" data-tout-supprimer-ouvrir={uid} onClick={()=>setTscCible(acc)}>{tr('tsc.bouton')}</Bouton>
            </div>
          </details>
        )}/>
    );
  };

  const modale = (<>
      {/* ── (1er déc.) « TOUT SUPPRIMER » UN COMPTE VINTED : deux temps, le nom tapé, sur SON toucher seul ── */}
      {tscCible && <React.Suspense fallback={null}><ToutSupprimerCompte ouverte={!!tscCible} uid={String(tscCible.vinted_user_id)} login={tscCible.login || ''} nom={accountName(tscCible)}
        api={apiToutSupprimer} copie={copieDuCompte(String(tscCible.vinted_user_id))} onFermer={() => { setTscCible(null); if (tscParti.current && mode === 'fiche' && onRetour) { tscParti.current = false; onRetour(); } }}
        onFini={(r) => {
          const acc = tscCible;
          // Écarté (même si l'effacement n'a pas tout fini) : il quitte la liste ; la feuille dit le reste.
          if (r && r.exclu) { tscParti.current = true; setAccounts((prev) => prev.filter((a) => String(a.vinted_user_id) !== String(acc.vinted_user_id))); }
          // Pas d'île « tout est supprimé » en plus : la feuille le dit déjà (une phrase, une fois).
        }}/></React.Suspense>}
      {/* ── MODALE : SUPPRIMER LES DONNÉES D'UN COMPTE (ciblé, récupérable) ──── */}
      {/* (29 déc., revue-parametres #3 #15 #20 #34) LA feuille de l'app (`SheetShell` : portail dans document.body, poignée, la même
          croix, FermeAuRetour) — plus une modale faite main rendue sur place. Les cases : UNE liste groupée (rangées à interrupteur).
          Le geste final : le bouton plein d'encre (jamais un rouge codé en dur, jamais un <button> brut) ; « Pour de bon » : deux
          boutons secondaires, chacun SA phrase traduite (plus de « ${label} retirées »). */}
      {delCible && (()=>{ const acc = delCible;
        const tout = delScopes.annonces && delScopes.ventes && delScopes.bordereaux && delScopes.releves && delScopes.achats && delScopes.messages && delScopes.compte;
        const CASES = [['annonces', 'fpx.src.cat_annonces', 'ta17.d.sup.annonces'], ['ventes', 'fpx.src.ventes', 'ta17.d.sup.ventes'], ['bordereaux', 'tsc.bordereaux', 'ta17.d.sup.bordereaux'],
          ['releves', 'td.t.releves', 'ta17.d.sup.releves'], ['achats', 'fpx.src.achats', 'ta17.d.sup.achats'], ['messages', 'jp.carte.messages', 'ta17.d.sup.messages'], ['compte', 'td.t.leCompteEtSes', 'ta17.d.sup.compte']];
        const fermer = () => { if (!delBusy) setDelCible(null); };
        const uid = String(acc.vinted_user_id); const annR = !!retireesAnn[uid]; const msgR = !!retiresMsg[uid];
        return (
        <SheetShell onClose={fermer} titre={tr('rp29.sup.titre', { nom: accountName(acc) })} z={10000} data-feuille-suppression={uid}
          sousTitre={<span style={{color:C.muted}}>{tr('rp29.sup.sous')}</span>}>
          <GroupeNatif attrs={{ 'data-sup-cases': '' }}>
            <RangeeNatif titre={tr('rp29.sup.tout')} interrupteur={{ actif: !!tout, libelle: tr('rp29.sup.tout'), onChange: (v) => { const b = typeof v === 'boolean' ? v : !tout; setDelScopes({annonces:b,ventes:b,bordereaux:b,releves:b,achats:b,messages:b,compte:b}); }, attrs: { 'data-sup-tout': '' } }}/>
            {CASES.map(([k, t, d]) => <RangeeNatif key={k} titre={tr(t)} sousTitre={tr(d)} sousLignes={3}
              interrupteur={{ actif: !!delScopes[k], libelle: tr(t), onChange: (v) => setDelScopes((x) => ({ ...x, [k]: typeof v === 'boolean' ? v : !x[k] })), attrs: { 'data-sup-case': k } }}/>)}
          </GroupeNatif>
          <p data-sup-revient="" style={{fontSize:13,color:C.muted,lineHeight:1.45,margin:'10px 4px 0'}}>{tr('rp29.sup.revient')}</p>
          <div style={{display:'flex',gap:9,marginTop:14}}>
            <Bouton variante="discret" onClick={fermer} style={{flex:1}}>{tr('rp29.annuler')}</Bouton>
            <Bouton variante="primaire" data-sup-confirmer="" occupe={delBusy} onClick={confirmerSuppression} disabled={delBusy||rienCoche} title={rienCoche ? tr('rp29.sup.cocher') : undefined} data-raison={rienCoche ? 'rien-coche' : ''} style={{flex:2}}>
              {rienCoche ? tr('rp29.sup.cocher') : tr('rp29.sup.supprimer')}
            </Bouton>
          </div>
          {/* ── POUR DE BON : par catégorie (26 oct., demande de Julien) — « Annonce + message, pas les ventes. » Ne revient jamais,
              même recapté. Ni les ventes (compta/URSSAF), ni les achats. Réactivable ici et sur la carte du compte. */}
          <GroupeNatif titre={tr('rp29.sup.pdb.titre')} pied={tr('rp29.sup.pdb.aide')} attrs={{ 'data-sup-pour-de-bon': '' }}>
            <div style={{display:'flex',flexDirection:'column',gap:8,padding:'4px 0'}}>
              <Bouton variante="secondaire" data-retirer-annonces={annR ? 'remettre' : 'retirer'} disabled={delBusy} onClick={() => (annR ? remettreAnnonces(acc) : retirerAnnoncesPourDeBon(acc))}>{tr(annR ? 'rp29.sup.annRemettre' : 'rp29.sup.annRetirer')}</Bouton>
              <Bouton variante="secondaire" data-retirer-messages={msgR ? 'remettre' : 'retirer'} disabled={delBusy} onClick={() => (msgR ? remettreMessages(acc) : retirerMessagesPourDeBon(acc))}>{tr(msgR ? 'rp29.sup.msgRemettre' : 'rp29.sup.msgRetirer')}</Bouton>
            </div>
          </GroupeNatif>
          <Bouton variante="discret" data-sup-bloquer="" onClick={bloquerDefinitif} disabled={delBusy} style={{minHeight:44,marginTop:6,width:'100%'}}>{tr('rp29.sup.bloquer')}</Bouton>
        </SheetShell>
      ); })()}
  </>);
  const alertes = (<>
      <AlerteDejaRelie lire={lireLitigesLus} comptes={accounts} contact={contactEmail()} onChangerCompte={changerCompteVrm} ou="comptes"/>
      {/* (24 déc.) « Vinted a bloqué {compte} » : ici seulement (plus sur la coque) — src/CompteBloque.jsx. */}
      <React.Suspense fallback={null}><CompteBloqueReglages comptes={accounts}/></React.Suspense>
      {vintedPris && !(litigesLus && litigesLus.litiges && litigesLus.litiges.some((l) => l.vid === String(vintedPris.uid))) && <div className="vrm-cl-alerte" data-vinted-pris={vintedPris.uid}>{tr('rp29.vintedPris', { nom: vintedPris.login || tr('rp29.ceCompteVinted') })}</div>}
      {bandeauExclus}
      {lastCap === null && <div className="vrm-cl-alerte" data-captures-pas-su=""><span>{tr('rp29.capturesPasSu')}</span><Bouton variante="discret" data-captures-relire="" onClick={lireCaps}>{tr('commun.reessayer')}</Bouton></div>}
  </>);
  const revoir = (
      <div className="vrm-cl-revoir" style={{display:'flex',justifyContent:'center'}}>
        <Bouton variante="discret" icone="link" data-comptes-relies-revoir="" onClick={()=>{ try{ window.dispatchEvent(new Event('vrm:comptes-relies-revoir')); }catch(_){} }}>{tr('cnx.revoirAccueil')}</Bouton>
      </div>
  );
  if (mode === 'fiche') return (
    <div className="vrm-cl-ecran vrm-cl-fiche" data-comptes-lies="fiche">
      {accounts.filter((a) => String(a.vinted_user_id) === String(uidSeul)).map(carteVinted)}
      {modale}
    </div>
  );
  if (mode === 'global') return (
    <div className="vrm-cl-global" data-comptes-lies="global">{alertes}{revoir}</div>
  );
  return (
    <div className="vrm-cl-ecran vrm-fu-ecran" data-comptes-lies="">
      {onRetour && <Bouton variante="discret" className="vrm-settings-back" onClick={onRetour}>‹ {tr('menu.parametres')}</Bouton>}
      <ScreenHead icon="link" title={tr('td.comptesLies')}
        right={<Bouton icone="sync" className="vrm-b-petit" onClick={()=>{ refreshAccounts(true); relireAutres(); }}>{loading ? '…' : tr('rp29.actualiser')}</Bouton>}/>
      <AlerteDejaRelie lire={lireLitigesLus} comptes={accounts} contact={contactEmail()} onChangerCompte={changerCompteVrm} ou="comptes"/>
      {/* (24 déc.) « Vinted a bloqué {compte} » : ici seulement (plus sur la coque) — src/CompteBloque.jsx. */}
      <React.Suspense fallback={null}><CompteBloqueReglages comptes={accounts}/></React.Suspense>
      {vintedPris && !(litigesLus && litigesLus.litiges && litigesLus.litiges.some((l) => l.vid === String(vintedPris.uid))) && <div className="vrm-cl-alerte" data-vinted-pris={vintedPris.uid}>{tr('rp29.vintedPris', { nom: vintedPris.login || tr('rp29.ceCompteVinted') })}</div>}
      {bandeauExclus}
      {lastCap === null && <div className="vrm-cl-alerte" data-captures-pas-su=""><span>{tr('rp29.capturesPasSu')}</span><Bouton variante="discret" data-captures-relire="" onClick={lireCaps}>{tr('commun.reessayer')}</Bouton></div>}
      <GroupeComptes plateforme="vinted" n={accounts.length || null} attrs={{ 'data-comptes-actifs': nbActifs, 'data-comptes-bannis': nbBannis }}
        enfants={accounts.length === 0
          ? (baseKO
            ? <LignePanne>Liste des comptes pas lue (pas vide) : rien n'est perdu.</LignePanne>
            : <div className="vrm-cl-vide" data-comptes-vide="vinted"><a className="vrm-b vrm-b-discret vrm-cl-bouton" href={URL_SITE_COMPTE.vinted} target="_blank" rel="noreferrer">Ouvrir Vinted</a></div>)
          : accounts.map(carteVinted)}/>
      <ComptesAutresSites lu={autres} relire={relireAutres}/>
      {/* (8 nov.) L'accueil d'un compte relié (src/CompteRelie.jsx), rattrapable ici : la feuille revient
          avec les derniers comptes reliés, leur première lecture et leurs choix. */}
      <div className="vrm-cl-revoir" style={{display:'flex',justifyContent:'center'}}>
        <Bouton variante="discret" icone="link" data-comptes-relies-revoir="" onClick={()=>{ try{ window.dispatchEvent(new Event('vrm:comptes-relies-revoir')); }catch(_){} }}>{tr('cnx.revoirAccueil')}</Bouton>
      </div>

      {modale}
    </div>
  );
}
// ── (30 déc.) « TOUT TÉLÉCHARGER » ET SA RESTAURATION ───────────────────────
// Le fichier : UN JSON de tout ce qui est à lui (sans les PDF, le fichier le dit) — src/toutTelecharger.js. La restauration
// n'AJOUTE que ce qui manque ici (jamais un remplacement, jamais un N° redonné à un autre article : `planRestauration`),
// après le chargement du nuage, avec un abonnement (sans lui, la base refuse d'écrire : on le dit avant).
async function telechargerToutReglages() {
  const r = await telechargerTout({ entetes: enTeteSession, telecharger: telechargerFichier });
  toast(r && r.ok ? tr('purge.fait', { nom: r.nom }) : tr('purge.rate'));
}
const choisirFichierJson = () => new Promise((resolve) => {
  try {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = () => resolve((inp.files && inp.files[0]) || null);
    inp.click();
  } catch (_) { resolve(null); }
});
async function restaurerToutTelecharger() {
  if (lectureSeuleActive()) { toast(tr('purge.restaurer.ferme')); return; }
  if (!isCloudReady()) { toast(tr('purge.restaurer.pasPret')); return; }
  const f = await choisirFichierJson(); if (!f) return;
  let texte = ''; try { texte = await f.text(); } catch (_) { texte = ''; }
  const sv = lireToutTelecharger(texte);
  if (!sv.ok) { toast(tr('purge.restaurer.illisible')); return; }
  if (!isCloudReady()) { toast(tr('purge.restaurer.pasPret')); return; }
  // (1er janv.) Ce bouton accepte aussi une « Sauvegarde complète » : celle d'avant la remise à zéro des N° est refusée, comme en face.
  if (autreNumerotation(sv.cles, versionNumerotation())) { toast(SAUVEGARDE_AVANT_REMISE); return; }
  const plan = planRestauration({ cles: sv.cles, actuel: (k) => load(k, undefined), synchro: SYNC_KEYS });
  const c = plan.compte, n = c.numeros + c.pool + c.prix + c.urssaf + c.notes + c.reglages;
  const conflits = plan.conflits.length ? tr('purge.restaurer.conflits', { n: plan.conflits.length }) : '';
  if (!plan.ecrire.length) { toast([tr('purge.restaurer.rien'), conflits].filter(Boolean).join(' ')); return; }
  const ok = await askConfirm({ title: tr('purge.restaurer.lib'), desc: [tr('purge.restaurer.confirmer', { n }), conflits].filter(Boolean).join('\n\n'), ok: tr('purge.restaurer.ok'), cancel: tr('purge.restaurer.annuler') });
  if (!ok) return;
  for (const [k, v] of plan.ecrire) save(k, v);
  toast([tr('purge.restaurer.fait', { numeros: c.numeros, prix: c.prix, urssaf: c.urssaf }), conflits].filter(Boolean).join(' '));
}
// ⟦← App.jsx #34⟧
// ── (3 nov.) « EXPORTER MES DONNÉES » (Paramètres, src/exportDonnees.js) ─────
// Les sources des écrans, telles quelles ; lectures en base PAGINÉES (`lireTout`)
// et PROJETÉES (jamais `select=data`). Une source ratée ⇒ sa feuille dit « — ».
// Rien ne part ailleurs : le zip est téléchargé sur l'appareil.
// (6 nov., vitesse 2) Les achats des comptes LIÉS seulement (`lireAchatsLies`) — les
// mêmes que le registre des achats et les totaux de Comptabilité (« un compte
// retiré n'entre dans aucun total ») : la liste des comptes lue d'abord, puis
// leurs seules lignes. Liste illisible ⇒ tous, comme avant.
async function sourcesExportDonnees() {
  const rel = load('vrm_stats_ventes', null), urs = load('vinted_urssaf_mois', null);
  const fiches = load('vinted_annonce_numeros', null);
  const comptesLus = fetch(`${SUPABASE_URL}/rest/v1/vinted_accounts?select=vinted_user_id,login`, { headers: sbAuth() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [lignesAchats, comptesV, factures] = await Promise.all([
    comptesLus.then((c) => lireAchatsLies(Array.isArray(c) ? uidsLies(c) : null)),
    comptesLus,
    lireTout('id=like.email_invoice_*&select=id,number:data->>number,status:data->>status,emiseLe:data->>emiseLe,tx:data->>transaction,annuleePar:data->>annuleePar,type:data->>type').catch(() => null),
  ]);
  const login = new Map((Array.isArray(comptesV) ? comptesV : []).map((c) => [String(c.vinted_user_id), String(c.login || '')]));
  const achats = Array.isArray(lignesAchats) ? lignesAchats.flatMap((r) => { const k = /^harvest_(\d+)_orders_purchased$/.exec(String(r && r.id || '')); const uid = k ? k[1] : ''; return (Array.isArray(r && r.orders) ? r.orders : []).map((o) => ({ ...o, compte: login.get(uid) || uid })); }) : null;
  return {
    releve: rel && Array.isArray(rel.l) ? rel.l : null,
    urssaf: urs && Array.isArray(urs.mois) ? urs.mois.map((m) => ({ ym: m.ym, n: m.n != null ? m.n : m.count, ca: m.ca })) : null,
    aPayer: (ca) => aPayerUrssaf(ca, tauxUrssaf()),
    declarations: lireDeclarations(),
    fiches: fiches && typeof fiches === 'object' ? fiches : null,
    achats, compta: lireComptaSynchro(),
    factures: Array.isArray(factures) ? factures.filter((f) => f && (f.type === 'facture_pro' || f.number)) : null,
  };
}
async function exporterMesDonnees() {
  const acc = accompagner('export.donnees');
  // (9 nov., Julien) Sans abonnement, l'export de SES données reste ouvert (RGPD, portabilité,
  // art. 20) : il ne sert pas à utiliser VRM, seulement à repartir avec ses données. La
  // « Sauvegarde complète » (restaurer VRM) reste, elle, fermée sans abonnement.
  try {
    const src = await sourcesExportDonnees();
    // (12 nov., RGPD) + TOUTES ses données, générées par le serveur pour SA session
    // (src/exportRgpd.js) ; une page ratée ⇒ le zip le DIT (INCOMPLET.txt).
    // (14 nov., lot accompagnement) PENDANT « Export en préparation… », APRÈS « Fichier téléchargé », ÉCHEC en mots simples.
    acc.pendant(0);
    const tout = await toutesMesDonnees({ entetes: enTeteSession });
    const complet = tout.ok ? tout.fichiers : [{ nom: 'INCOMPLET.txt', texte: "Tes tableaux sont là, mais le reste de tes données n'a pas pu être lu.\r\nRelance « Exporter mes données » dans un instant.\r\n" }];
    const zip = zipStocke([...fichiersExport(feuillesExport(src)), ...complet]);
    telechargerFichier(new Blob([zip], { type: 'application/zip' }), nomExport(), 'application/zip');
    // Une partie pas lue : le zip part quand même (tes tableaux, et INCOMPLET.txt), et l'échec le DIT, avec « Réessayer ».
    if (!tout.ok) acc.echec({ acc: 'reseau', raison: tr('acc.export.donnees.incomplet') }, { reessayer: () => exporterMesDonnees() });
    else acc.fini({ nom: nomExport() });
  } catch (e) { acc.echec(e, { reessayer: () => exporterMesDonnees() }); }
}
// ── (22 déc., concurrents-vinted) « OUVRIR DANS GOOGLE SHEETS » ─────────────
// Les MÊMES feuilles que « Exporter mes données » (`feuillesExport`, aucun calcul), une par fichier CSV au format que Google Sheets
// importe sans question (virgule, point décimal : `csvSheets`). Rien ne part chez Google : le fichier est téléchargé, la feuille
// vierge s'ouvre (sheets.new), il l'importe lui-même (Fichier → Importer).
function ExportSheets() {
  const [enCours, setEnCours] = useState('');
  const telecharger = async (nom) => {
    if (enCours) return; setEnCours(nom);
    try {
      const f = fichierSheets(feuillesExport(await sourcesExportDonnees()), nom);
      if (!f) { toast(tr('sheets.rate')); return; }
      telechargerFichier(new Blob([f.texte], { type: 'text/csv;charset=utf-8' }), f.nom, 'text/csv');
      toast(tr('sheets.fait', { nom: f.nom }));
    } catch (_) { toast(tr('sheets.rate')); }
    finally { setEnCours(''); }
  };
  return (
    <div data-export-sheets="">
      <p className="vrm-np-relance" style={{ marginTop: 0 }}>{tr('sheets.mode')}</p>
      {FEUILLES_SHEETS.map((k) => (
        <div key={k} className="vrm-np-ligne">
          <span className="vrm-np-lib">{tr('sheets.f.' + k)}</span>
          <BoutonNatif variante="secondaire" indisponible={!!enCours && enCours !== k} chargement={enCours === k} onClick={() => telecharger(k)} attrs={{ 'data-export-sheets-feuille': k }}>{tr('sheets.telecharger')}</BoutonNatif>
        </div>
      ))}
      <div className="vrm-np-ligne"><a className="sb-lien" href="https://sheets.new" target="_blank" rel="noopener noreferrer" data-export-sheets-ouvrir="">{tr('sheets.ouvrir')}</a></div>
    </div>
  );
}
// ⟦← App.jsx #35⟧

// ── LES E-MAILS DE L'ESSAI GRATUIT (5 nov., api/_lib/relances-essai.js) ─────
// Au propriétaire : l'envoi est-il configuré (et sinon, ce qui manque sur
// Vercel). Au vendeur EN ESSAI : les reçoit-il (un interrupteur). À un abonné
// qui paie : rien (il n'en reçoit jamais).
function RelancesEssaiSetting({ signaler } = {}) {
  const [r, setR] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const lire = React.useCallback(async () => {
    try {
      const x = await fetch('/api/compte?mode=relances', { headers: enTeteSession(), cache: 'no-store' });
      const j = x.ok ? await x.json() : null;
      setR(j && j.ok ? j : null);
    } catch (_) { setR(null); }
  }, []);
  useEffect(() => { lire(); }, [lire]);
  // (14 déc., simplifier-reglages) Dans la carte « Par e-mail », « pas su » est dit UNE fois pour la carte (`signaler`) :
  // la rangée garde son nom, sans « — » à droite.
  const passu = r === null || (!!r && r.abonne === null);
  useEffect(() => { if (signaler && r !== undefined) signaler('relances', passu); }, [signaler, r, passu]);
  if (r === undefined) return null;
  if (r === null) return signaler
    ? <div data-relances-essai="passu"><div className="vrm-np-ligne"><span className="vrm-np-lib">{tr('mcy.conseils.titre')}</span><InterrupteurPasSu label={tr('mcy.conseils.titre')}/></div></div>
    : <div data-relances-essai="passu" className="vrm-np-relance" style={{marginTop:12}}>{tr('mcy.conseils.passu')}</div>;
  // (7 déc., fix-mails-cycle) L'interrupteur à TOUT compte : il coupe aussi l'inscription (ins-*), l'essai fini et le retour,
  // pas seulement l'essai. Avant : rendu null hors essai, l'inscrit ou l'ex-essai ne trouvait aucun réglage.
  const basculer = async () => {
    if (busy || r.abonne === null) return; setBusy(true);
    try {
      const x = await fetch('/api/compte?mode=relances', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ abonne: !r.abonne }) });
      const j = x.ok ? await x.json() : null;
      if (j && j.ok) setR({ ...r, abonne: j.abonne }); else toast(tr('mcy.conseils.erreur'));
    } catch (_) { toast(tr('mcy.conseils.erreurReseau')); }
    setBusy(false);
  };
  return (
    <div data-relances-essai={r.configure ? 'pret' : 'non-configure'} style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'4px 14px 10px',marginTop:12,color:C.text}}>
      <div className="vrm-np-titre">{tr('mcy.conseils.titre')}</div>
      {r.proprietaire ? (
        <div className="vrm-np-relance" data-relances-proprio="">
          {r.configure
            ? <>Prêts : un e-mail aux essais, jour 1, jour 3, veille de fin.</>
            : <><b>Pas configurés : aucun e-mail ne part.</b> À poser sur Vercel (Settings → Environment Variables), avec une boîte d’envoi de VRM : {(r.manque || []).map((m, i) => <React.Fragment key={m}>{i ? ', ' : ''}<code>{m}</code></React.Fragment>)}.</>}
        </div>
      ) : null}
      <div className="vrm-np-ligne" data-relances-abonne={r.abonne === null ? 'passu' : r.abonne ? 'on' : 'off'}>
        <span className="vrm-np-lib">{tr('mcy.conseils.lib')}<small>{!r.configure ? tr('mcy.conseils.nonConfigure') : tr('mcy.conseils.liste')}</small></span>
        {r.abonne === null ? (signaler ? <InterrupteurPasSu label={tr('mcy.conseils.lib')}/> : <span className="vrm-np-relance">—</span>)
          : <Interrupteur on={!!r.abonne} onClick={basculer} disabled={busy} label={tr(r.abonne ? 'mcy.conseils.on' : 'mcy.conseils.off')}/>}
      </div>
    </div>
  );
}

// (17 déc., finitions) « Pas su » dans la carte des e-mails : l'interrupteur partagé reste à SA place, éteint, le pouce au
// milieu (`aria-checked="mixed"`, rien ne se touche) — une rangée sans interrupteur avait l'air cassée. La raison est dite
// UNE fois, sous le titre de la carte (`CarteMails`). Jamais allumé ni éteint : il ne ment pas.
function InterrupteurPasSu({ label }) {
  return <InterrupteurVRM element="bouton" actif={null} disabled label={label} className="vrm-switch" attrs={{ 'data-np-pas-su': '' }}/>;
}

// ── LE BILAN DU MOIS PAR E-MAIL (8 nov., api/_lib/bilan-mois.js) ─────────────
// (22 nov., choix n° 36) « Résumé du mois par e-mail » : + colis non retirés et montant URSSAF ; le défaut est désormais
// « allumé seulement si l'envoi est configuré » (plus la date de création du compte).
// Un résumé (ventes, vendu, reçu, bénéfice brut, sa plus belle vente) le 1er du
// mois, à l'adresse de son compte. (13 nov., lot 53) « Bilan mensuel par e-mail » :
// ACTIVÉ par défaut pour un compte créé depuis le 13 nov., éteint avant — le
// serveur le dit (`?mode=bilan-mois`, `choixEffectif`), jamais deviné ici. Trois
// états : allumé · éteint · « — » (pas su : aucun interrupteur qui mentirait).
// Envoi pas configuré (RELANCES_SMTP_*) ⇒ la ligne le dit : aucun bilan ne part.
function BilanMoisSetting({ signaler } = {}) {
  const [r, setR] = useState(undefined);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let mort = false;
    (async () => {
      try {
        const x = await fetch('/api/compte?mode=bilan-mois', { headers: enTeteSession(), cache: 'no-store' });
        const j = x.ok ? await x.json() : null;
        if (!mort) setR(j && j.ok ? j : null);
      } catch (_) { if (!mort) setR(null); }
    })();
    return () => { mort = true; };
  }, []);
  const passuB = r === null || (!!r && r.actif === null);
  useEffect(() => { if (signaler && r !== undefined) signaler('mois', passuB); }, [signaler, r, passuB]);
  if (r === undefined) return null;
  const basculer = async () => {
    if (busy || !r || r.actif === null) return; setBusy(true);
    try {
      const x = await fetch('/api/compte?mode=bilan-mois', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ actif: !r.actif }) });
      const j = x.ok ? await x.json() : null;
      if (j && j.ok) setR({ ...r, actif: j.actif, defaut: false }); else toast(tr('reglages.bilanMois.rate'));
    } catch (_) { toast(tr('reglages.bilanMois.rate')); }
    setBusy(false);
  };
  const etat = !r || r.actif === null ? 'passu' : r.actif ? 'on' : 'off';
  const dernier = r && r.envois ? Object.entries(r.envois).filter(([, e]) => e && e.issue === 'envoye').map(([k]) => k).sort().pop() : null;
  return (
    <div data-bilan-mois={etat} data-bilan-mois-configure={r ? (r.configure ? 'oui' : 'non') : 'passu'} data-bilan-mois-defaut={r && r.defaut ? '1' : '0'} style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'4px 14px 10px',marginTop:12,color:C.text}}>
      <div className="vrm-np-ligne">
        {/* (22 nov., choix n° 36) « Résumé du mois par e-mail » : + colis non retirés, montant URSSAF, lien vers Argent ;
            allumé par défaut SEULEMENT si l'envoi est configuré (le serveur le dit, `choixEffectif`). Pas configuré ⇒ la ligne le dit. */}
        <span className="vrm-np-lib">{tr('reglages.bilanMois.titre')}{signaler && etat === 'passu' ? null : <small>{!r ? tr('reglages.bilanMois.pasSu')
          : !r.configure ? tr('reglages.bilanMois.nonConfigure')
          : [tr('reglages.bilanMois.sous'), dernier ? tr('reglages.bilanMois.dernier', { mois: dernier }) : ''].filter(Boolean).join(' ')}</small>}</span>
        {etat === 'passu' ? (signaler ? <InterrupteurPasSu label={tr('reglages.bilanMois.titre')}/> : <span className="vrm-np-relance">—</span>)
          : <Interrupteur on={!!r.actif} onClick={basculer} disabled={busy} label={tr(r.actif ? 'reglages.bilanMois.on' : 'reglages.bilanMois.off')}/>}
      </div>
    </div>
  );
}

// (24 déc., arrivee-client — 97, validé par Julien) LA LETTRE DES NOUVEAUTÉS : OPT-IN (éteinte tant qu'il ne l'allume pas),
// une fois par mois (api/_lib/arrivee-mails.js), désinscription en un clic dans l'e-mail. Le serveur dit l'état
// (`?mode=lettre`), jamais deviné ici : allumée · éteinte · « pas su » (l'interrupteur au milieu, rien ne se touche).
function LettreMoisSetting({ signaler } = {}) {
  const [r, setR] = useState(undefined);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let mort = false;
    (async () => {
      try {
        const x = await fetch('/api/compte?mode=lettre', { headers: enTeteSession(), cache: 'no-store' });
        const j = x.ok ? await x.json() : null;
        if (!mort) setR(j && j.ok ? j : null);
      } catch (_) { if (!mort) setR(null); }
    })();
    return () => { mort = true; };
  }, []);
  const passu = r === null || (!!r && typeof r.lettre !== 'boolean');
  useEffect(() => { if (signaler && r !== undefined) signaler('lettre', passu); }, [signaler, r, passu]);
  if (r === undefined) return null;
  const basculer = async () => {
    if (busy || passu) return; setBusy(true);
    try {
      const x = await fetch('/api/compte?mode=lettre', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ lettre: !r.lettre }) });
      const j = x.ok ? await x.json() : null;
      if (j && j.ok) setR({ ...r, lettre: j.lettre }); else toast(tr('lettre.rate'));
    } catch (_) { toast(tr('lettre.rate')); }
    setBusy(false);
  };
  const etat = passu ? 'passu' : r.lettre ? 'on' : 'off';
  return (
    <div data-lettre-mois={etat} style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'4px 14px 10px',marginTop:12,color:C.text}}>
      <div className="vrm-np-ligne">
        <span className="vrm-np-lib">{tr('lettre.titre')}{signaler && passu ? null : <small>{tr('lettre.sous')}</small>}</span>
        {passu ? <InterrupteurPasSu label={tr('lettre.titre')}/>
          : <Interrupteur on={!!r.lettre} onClick={basculer} disabled={busy} label={tr(r.lettre ? 'lettre.on' : 'lettre.off')}/>}
      </div>
    </div>
  );
}

// (1er déc., lot mails-cycle) « TA SEMAINE » PAR E-MAIL (api/_lib/bilan-semaine-mail.js) : le lundi matin, ventes,
// vendu, bénéfice (avec sa couverture), colis à envoyer et à retirer. La même forme et les mêmes trois états que le
// résumé du mois : allumé · éteint · « — » ; le défaut est dit par le serveur (`choixEffectif`), jamais deviné ici.
function SemaineMailSetting({ signaler } = {}) {
  const [r, setR] = useState(undefined);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let mort = false;
    (async () => {
      try {
        const x = await fetch('/api/compte?mode=bilan-semaine-mail', { headers: enTeteSession(), cache: 'no-store' });
        const j = x.ok ? await x.json() : null;
        if (!mort) setR(j && j.ok ? j : null);
      } catch (_) { if (!mort) setR(null); }
    })();
    return () => { mort = true; };
  }, []);
  const passuS = r === null || (!!r && r.actif === null);
  useEffect(() => { if (signaler && r !== undefined) signaler('semaine', passuS); }, [signaler, r, passuS]);
  if (r === undefined) return null;
  const basculer = async () => {
    if (busy || !r || r.actif === null) return; setBusy(true);
    try {
      const x = await fetch('/api/compte?mode=bilan-semaine-mail', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ actif: !r.actif }) });
      const j = x.ok ? await x.json() : null;
      if (j && j.ok) setR({ ...r, actif: j.actif, defaut: false }); else toast(tr('reglages.bilanMois.rate'));
    } catch (_) { toast(tr('reglages.bilanMois.rate')); }
    setBusy(false);
  };
  const etat = !r || r.actif === null ? 'passu' : r.actif ? 'on' : 'off';
  const dernier = r && r.envois ? Object.entries(r.envois).filter(([, e]) => e && e.issue === 'envoye').map(([k]) => k).sort().pop() : null;
  return (
    <div data-semaine-mail={etat} data-semaine-mail-configure={r ? (r.configure ? 'oui' : 'non') : 'passu'} style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'4px 14px 10px',marginTop:12,color:C.text}}>
      <div className="vrm-np-ligne">
        <span className="vrm-np-lib">{tr('reglages.bilanSemaine.titre')}{signaler && etat === 'passu' ? null : <small>{!r ? tr('reglages.bilanSemaine.pasSu')
          : !r.configure ? tr('reglages.bilanSemaine.nonConfigure')
          : [tr('reglages.bilanSemaine.sous'), dernier ? tr('reglages.bilanSemaine.dernier', { semaine: dernier }) : ''].filter(Boolean).join(' ')}</small>}</span>
        {etat === 'passu' ? (signaler ? <InterrupteurPasSu label={tr('reglages.bilanSemaine.titre')}/> : <span className="vrm-np-relance">—</span>)
          : <Interrupteur on={!!r.actif} onClick={basculer} disabled={busy} label={tr(r.actif ? 'reglages.bilanSemaine.on' : 'reglages.bilanSemaine.off')}/>}
      </div>
    </div>
  );
}

// (8 nov.) « M'envoyer un e-mail d'essai » : pour voir un VRAI e-mail de VRM dans sa
// boîte. Sur SON clic, à l'adresse de SON compte (le serveur la lit, jamais l'écran),
// 3 par heure (api/_lib/mail-essai.js). L'issue est dite telle quelle : envoyé ·
// peut-être parti · rien n'est parti (et pourquoi).
function MailEssaiSetting() {
  const [etat, setEtat] = useState(null);   // null · 'envoi' · { ok, texte }
  const envoyer = async () => {
    if (etat === 'envoi') return; setEtat('envoi');
    try {
      const x = await fetch('/api/compte?mode=mail-essai', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: '{}' });
      const j = await x.json().catch(() => null);
      if (j && j.ok) setEtat({ ok: 'envoye', texte: tr('l13.np.mailEnvoye', { a: j.a }) });
      else setEtat({ ok: j && j.issue === 'incertain' ? 'incertain' : 'refuse', texte: (j && j.message) || tr('l13.np.mailSansReponse') });
    } catch (_) { setEtat({ ok: 'refuse', texte: tr('l13.np.mailSansReseau') }); }
  };
  return (
    <div data-mail-essai={etat && etat !== 'envoi' ? etat.ok : etat === 'envoi' ? 'envoi' : 'pret'} style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'4px 14px 10px',marginTop:12,color:C.text}}>
      <div className="vrm-np-ligne">
        <span className="vrm-np-lib">{tr('l13.np.mailTitre')}<small>{tr('l13.np.mailSous')}</small></span>
        <Bouton variante="secondaire" className="vrm-b-petit" disabled={etat === 'envoi'} onClick={envoyer}>{etat === 'envoi' ? tr('l13.np.envoi') : tr('l13.np.mailEssai')}</Bouton>
      </div>
      {etat && etat !== 'envoi' ? <div className="vrm-np-relance" role="status" style={{paddingTop:6}}>{etat.texte}</div> : null}
    </div>
  );
}

// (14 déc., simplifier-reglages) Les quatre réglages des e-mails dans UNE carte. « Pas su » (une lecture du serveur ratée) est dit
// UNE fois, sous le titre, au lieu d'une phrase et d'un « — » par rangée ; chaque rangée garde son nom et ses `data-*`.
function CarteMails() {
  const [passu, setPassu] = useState({});
  const signaler = React.useCallback((cle, v) => setPassu((p) => (p[cle] === v ? p : { ...p, [cle]: v })), []);
  const unPassu = Object.values(passu).some(Boolean);
  return (
    <section className="vrm-np-mails" data-np-mails="" data-np-mails-passu={unPassu ? '1' : '0'}>
      <h4 className="vrm-np-titre">{tr('v4.pm.np.mails')}</h4>
      {unPassu ? <div className="vrm-np-relance vrm-np-mails-passu">{tr('reglages.bilanMois.pasSu')}</div> : null}
      <div className="vrm-np-mails-corps" style={{color:C.text}}><BilanMoisSetting signaler={signaler}/><SemaineMailSetting signaler={signaler}/><RelancesEssaiSetting signaler={signaler}/><LettreMoisSetting signaler={signaler}/><MailEssaiSetting/></div>
    </section>
  );
}

// (14 déc., simplifier-reglages — revue visuelle #6) Une heure et une date DITES en français (« 22:00 », « 20/12/2026 ») quelle que
// soit la langue du navigateur : le champ natif (son sélecteur, sa valeur ISO, ses `data-*`) reste dessous, invisible, et c'est lui
// qu'on touche ; seul l'affichage est le nôtre. Vide ⇒ « jj/mm/aaaa » / « --:-- ».
function ChampFr({ type, value, onClick, ...reste }) {
  const v = String(value || '');
  const affiche = type === 'time' ? (v ? v.slice(0, 5) : '--:--') : (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split('-').reverse().join('/') : 'jj/mm/aaaa');
  return (
    <span className="vrm-np-champ-fr" data-vide={v ? undefined : '1'} data-np-champ-fr={type}>
      <span className="vrm-np-champ-fr-texte" aria-hidden="true">{affiche}</span>
      <input type={type} value={v} lang="fr-FR" {...reste} onClick={(e) => { try { if (e.currentTarget.showPicker) e.currentTarget.showPicker(); } catch (_) {} if (onClick) onClick(e); }}/>
    </span>
  );
}

// (3 nov., 5 nov.) Sept types, un interrupteur chacun (api/_lib/notif-textes.js, la
// règle que le serveur applique avant d'envoyer). Les anciennes catégories
// fines restent lues comme réglage d'avant tant qu'une famille n'est pas posée.
const PUSH_FAMILLES = FAMILLES_NOTIF;
function PushPrefsSetting({ comptes, onMuets }) {
  // ⚠️ TROIS ÉTATS : `undefined` = en cours de lecture · `null` = la base n'a
  //    pas répondu · un objet = lu. Confondre les deux premiers ferait dire
  //    « Chargement… » pour toujours à un panneau qui a ÉCHOUÉ.
  const [prefs, setPrefs] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  // Comptes dont ni les ventes ni les messages ne peuvent déclencher de
  // notification : la MÊME règle que l'écran Achats (`etatEmailsComptes`, §11).
  // Rien tant qu'on ne sait pas : jamais une accusation sur une lecture ratée.
  const etatComptes = useEtatEmailsComptes(comptes);
  const muets = etatComptes.etat === 'lu' ? etatComptes.muets : null;
  // Au téléphone ce panneau vit dans un sous-écran : la ligne qui y mène dit
  // combien de comptes sont muets — le MÊME nombre, remonté d'ici (§11).
  const nMuets = muets ? muets.length : null;
  useEffect(() => { if (onMuets) onMuets(nMuets); }, [nMuets]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let mort = false;
    (async () => {
      try {
        const d = await lireReglage('push_prefs');
        // `null` = pas su : on NE bascule rien tant qu'on n'a pas lu (sinon un
        // seul clic réécrit la ligne avec une seule préférence).
        if (!mort) setPrefs(d);
      } catch (_) { if (!mort) setPrefs(null); }
    })();
    // (21 déc.) « Tes notifications » a écrit la ligne : le résumé la relit (le même nombre que l'écran).
    const relire = async () => { try { const d = await lireReglage('push_prefs'); if (!mort && d) setPrefs(d); } catch (_) {} };
    window.addEventListener(EVT_PREFS_NOTIFS, relire);
    return () => { mort = true; window.removeEventListener(EVT_PREFS_NOTIFS, relire); };
  }, []);
  const actif = (c) => familleNotifActive(prefs || {}, c.id);
  const pasLu = prefs === null;              // la base n'a pas répondu
  const enCours = prefs === undefined;
  // (5 nov.) Une seule écriture pour tous les réglages de la ligne (types,
  // heures calmes, regroupement) : la ligne LUE, modifiée, réécrite entière.
  // `quoi` : ce que la ligne nomme si l'écriture est refusée.
  const ecrirePrefs = async (next, quoi = tr('l13.np.leReglage')) => {
    if (busy || pasLu || !prefs) return; setBusy(true);
    const avant = prefs;
    setPrefs(next);
    // (5 nov.) Une écriture refusée (réseau, 4xx, 5xx) n'est JAMAIS montrée comme
    // faite : l'interrupteur revient à ce que la base a vraiment, et on le dit.
    // (12 nov., revue de robustesse, point 18) Plus jamais la ligne ENTIÈRE lue au
    //    montage : seul CE réglage (de `avant` à `next`) est posé sur la ligne RELUE,
    //    par comparer-et-échanger (src/ligneCas.js) — un réglage changé sur un autre
    //    appareil, ou par Ma configuration, n'est plus effacé.
    let ok = false, ecrite = null;
    try {
      const res = await ecrireDifference({ base: SUPABASE_URL, id: 'push_prefs', entetes: (x) => ({ ...sbAuth(), ...(x || {}) }), estampille: withOwner, avant, apres: next });
      ok = !!(res && res.ok); if (ok && res.data && typeof res.data === 'object') ecrite = res.data;
    } catch (_) { ok = false; }
    if (ok && ecrite) setPrefs(ecrite);
    if (!ok) { setPrefs(avant); toast(tr('td.pasEnregistreReseau', { quoi })); }
    setBusy(false);
  };
  const calme = reglageCalme(prefs || {});
  // (11 nov.) La ligne `calme` lue est gardée entière (jours calmes, congés) : un réglage n'efface pas l'autre.
  const poserCalme = (patch) => ecrirePrefs({ ...(prefs || {}), calme: { ...((prefs && prefs.calme) || {}), ...calme, ...patch } });
  const jc = reglageJours(prefs || {});
  const congesBrut = (prefs && prefs.calme && prefs.calme.conges && typeof prefs.calme.conges === 'object') ? prefs.calme.conges : {};
  const weekend = jc.jours.includes('sam') && jc.jours.includes('dim');
  const basculerJour = (id) => poserCalme({ jours: jc.jours.includes(id) ? jc.jours.filter((x) => x !== id) : [...jc.jours, id] });
  const poserConges = (patch) => { const g = { ...congesBrut, ...patch }; poserCalme({ conges: g.du || g.au ? g : null }); };
  const aujourdhuiCalme = prefs ? jourCalme(prefs) : false;
  // (8 nov.) Allumé par défaut (api/_lib/notif-textes.js, `regrouper`) : seul un `false` posé l'éteint.
  const regroupe = !(prefs && prefs.regrouper === false);
  const fenetre = fenetreGroupe(prefs || {});
  // (11 nov., C8) L'heure choisie tombe dans ses heures calmes ⇒ dit (la règle du serveur, `dansHeuresCalmes`).
  const soir = reglageSoir(prefs || {});
  const soirCalme = (() => { if (soir.heure == null || !calme.actif || calme.sauf.includes('rappels')) return false; const mn = (h) => { const [a, b] = String(h).split(':').map(Number); return a * 60 + b; }; const d = mn(calme.debut), f = mn(calme.fin), m = soir.heure * 60; if (d === f) return false; return d < f ? (m >= d && m < f) : (m >= d || m < f); })();
  // (21 déc.) Le nombre vient de la liste de « Tes notifications » (les types qui partent vraiment, sans la modération).
  const totalChoix = famillesChoix().length;
  const nChoix = prefs ? nombreActivesChoix(prefs) : 0;
  const n = nChoix;
  const ici = usePushIci();   // abonné ici ? sinon rien n'est « activé » (31 déc., revue)
  return (
    <>
    <details style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'10px 14px'}} onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary style={{cursor:'pointer',listStyle:'none',display:'flex',alignItems:'center',gap:8,minHeight:'var(--d-h-ctrl)'}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('l13.np.recois')}</div>
          <div style={{fontSize:12,color:C.muted,marginTop:2,lineHeight:1.4}}>
            {enCours ? tr('l13.np.chargement')
              : pasLu ? <span style={{display:'inline-block',fontSize:11,fontWeight:600,color:C.muted,background:C.bg,border:`1px solid ${C.border}`,borderRadius:999,padding:'2px 9px'}}>{REGLAGE_PAS_LU}</span>
              : recoitRien(ici) ? tr('notifIci.prets', { n }) : tr('l13.np.nSur', { n, total: totalChoix })}
            {/* §7 (revue du 11 oct.) : déplié, le bloc dessous dit tout — le résumé se tait. */}
            {muets && muets.length > 0 && !ouvert && (
              <div style={{color:C.warn,fontWeight:600,marginTop:3}} data-resume-muets={muets.length}>
                {tr('l13.np.muets', { n: muets.length })}
              </div>
            )}
          </div>
        </div>
        <span className="vrm-np-chev" style={{color:C.muted,flexShrink:0,display:'inline-flex'}} aria-hidden="true"><Icon name="chevronBas" size={16}/></span>
      </summary>
      {muets && muets.length > 0 && (
        <div style={{marginTop:10}}><BlocComptesMuets muets={muets}/></div>
      )}
      <div className="vrm-notif-groupes" data-notif-groupes="">
        {/* (21 déc., Julien par le coordinateur : « fold the old panel ») Les types se choisissent dans « Tes notifications »
            (src/notifications/ChoixNotifs.jsx : chaque type, son aperçu, son interrupteur) — plus d'interrupteur en double ici :
            UNE rangée l'ouvre, son nombre vient de la MÊME liste (api/_lib/notif-choix.js, la modération n'y est plus). */}
        <button type="button" className="vrm-notif-choix-ouvrir" data-notif-choix-ouvrir="" disabled={enCours}
          onClick={() => ouvrirChoixNotifs('reglages')}
          style={{display:'flex',alignItems:'center',gap:10,width:'100%',minHeight:44,padding:'8px 12px',margin:'10px 0 4px',border:`1px solid ${C.border}`,borderRadius:12,background:C.bg,color:C.text,textAlign:'left',cursor:'pointer',font:'inherit'}}>
          <Icon name="bell2" size={17}/>
          <span style={{flex:1,minWidth:0}}>
            <b style={{display:'block',fontSize:14,fontWeight:600}}>{tr('notifChoix.reglage.lib')}</b>
            <small style={{display:'block',fontSize:12,color:C.muted}} data-notif-choix-compte={prefs ? nChoix : ''}>{prefs ? (recoitRien(ici) ? tr('notifIci.prets', { n: nChoix }) : tr('notifChoix.nSur', { n: nChoix, total: totalChoix })) : tr('notifChoix.reglage.desc')}</small>
          </span>
          <Icon name="chevron" size={16}/>
        </button>
        {/* (21 nov., ext. 5.422, `pushcapte`) Ce que l'extension capte : un interrupteur par type, rangé dans
            `push_prefs.capte` et lu par le serveur avant d'envoyer (api/_lib/notif-textes.js `capteActif`,
            api/_lib/push-capte.js) ; vente et offre allumées par défaut, message éteint. La famille décide d'abord. */}
        <section className="vrm-notif-groupe" data-notif-capte="">
          <h4 className="vrm-notif-groupe-titre">{tr('reglages.push.capte.titre')}</h4>
          <div className="vrm-notif-groupe-corps" style={{padding:'0 12px'}}>
            {CAPTE_TYPES.map(t => { const on = capteActif(prefs || {}, t.id); const nom = tr(`reglages.push.capte.${t.id}`); return (
              <div key={t.id} className="vrm-np-ligne" data-np-capte={t.id} data-np-capte-etat={on ? 'on' : 'off'}>
                <span className="vrm-np-lib">{nom}<small>{t.id === 'ventes' ? tr('notifFam.court.capteVentes') : tr(`reglages.push.capte.${t.id}Desc`)}</small>{t.id === 'ventes' ? <PourquoiNatif attrs={{ 'data-notif-pourquoi': 'capte-ventes' }}>{tr('reglages.push.capte.ventesDesc')}</PourquoiNatif> : null}</span>
                <Interrupteur on={on} onClick={() => ecrirePrefs({ ...(prefs || {}), capte: { ...((prefs && prefs.capte) || {}), [t.id]: !on } }, `« ${nom} »`)} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'reglages.push.capte.on' : 'reglages.push.capte.off', { quoi: nom })}/>
              </div>); })}
            <div style={{fontSize:12,color:C.muted,lineHeight:1.4,padding:'6px 0 2px'}} data-np-capte-note=""><PourquoiNatif>{tr('reglages.push.capte.note')}</PourquoiNatif></div>
          </div>
        </section>
        {/* (22 déc., finitions-22dec — Julien : « les mêmes notifs que Vinted ») Le flux de notifications de Vinted capté par
            l'extension : un interrupteur par type, ÉTEINT par défaut (seul `push_prefs.vintedFlux[type] === true` allume),
            lu par le serveur avant d'envoyer (api/_lib/vinted-flux.js). Les favoris : un résumé par heure au plus. */}
        <section className="vrm-notif-groupe" data-notif-flux="">
          <h4 className="vrm-notif-groupe-titre">{tr('flux.titre')}</h4>
          <div className="vrm-notif-groupe-corps" style={{padding:'0 12px'}}>
            {TYPES_FLUX_VRM.map(t => { const on = typeFluxAllume(prefs, t); const nom = tr(`flux.${t}`); return (
              <div key={t} className="vrm-np-ligne" data-np-flux={t} data-np-flux-etat={on ? 'on' : 'off'}>
                <span className="vrm-np-lib">{nom}<small>{tr(`flux.${t}.court`)}</small></span>
                <Interrupteur on={on} onClick={() => { const v = { ...((prefs && prefs.vintedFlux) || {}) }; if (on) delete v[t]; else v[t] = true; ecrirePrefs({ ...(prefs || {}), vintedFlux: v }, `« ${nom} »`); }} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'reglages.push.capte.on' : 'reglages.push.capte.off', { quoi: nom })}/>
              </div>); })}
          </div>
        </section>
        {/* (19 déc., extension-etat-visible) « Compte déconnecté » PAR COMPTE : `push_prefs.decoComptes[uid] === false` coupe
            (défaut : allumé). Une fois par panne, ne sonne que si quelque chose attend, jamais la nuit (api/_lib/deco-notif.js). */}
        <NotifDecoComptes prefs={prefs} busy={busy} ecrirePrefs={ecrirePrefs}/>
        {/* (19 déc.) « Quand c'est fini » : la fin d'une série (republier, prix…) et des messages aux favoris SONNENT par défaut ;
            coupé (`push_prefs.finSeries.{repetitions,favoris} === false`) ⇒ rangée sans sonner, sauf un refus (api/_lib/distance-notif.js, favoris.js). */}
        <section className="vrm-notif-groupe" data-notif-fin="">
          <h4 className="vrm-notif-groupe-titre">{tr('reglages.push.fin.titre')}</h4>
          <div className="vrm-notif-groupe-corps" style={{padding:'0 12px'}}>
            {['repetitions', 'favoris'].map((k) => { const on = !(prefs && prefs.finSeries && prefs.finSeries[k] === false); const nom = tr('reglages.push.fin.' + k); return (
              <div key={k} className="vrm-np-ligne" data-np-fin={k} data-np-fin-etat={on ? 'on' : 'off'}>
                <span className="vrm-np-lib">{nom}<small>{tr('reglages.push.fin.desc')}</small></span>
                <Interrupteur on={on} onClick={() => ecrirePrefs({ ...(prefs || {}), finSeries: { ...((prefs && prefs.finSeries) || {}), [k]: !on } }, `« ${nom} »`)} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'reglages.push.capte.on' : 'reglages.push.capte.off', { quoi: nom })}/>
              </div>); })}
          </div>
        </section>
        {/* (28 nov., choix de Julien) « N annonces s'essoufflent » : ÉTEINTE par défaut (seul `push_prefs.essouffle === true`
            l'allume), une par jour au plus — décidé par le serveur (api/_lib/essoufflement-notif.js). Aucune carte récurrente. */}
        <section className="vrm-notif-groupe" data-notif-essouffle="">
          <div className="vrm-notif-groupe-corps" style={{padding:'0 12px'}}>
            {(() => { const on = !!(prefs && prefs.essouffle === true); const nom = tr('ess.notif.titre'); return (
              <div className="vrm-np-ligne" data-np-essouffle={on ? 'on' : 'off'} style={{borderTop:0}}>
                <span className="vrm-np-lib">{nom}<small>{tr('notifFam.court.essouffle')}</small></span>
                <Interrupteur on={on} onClick={() => ecrirePrefs({ ...(prefs || {}), essouffle: !on }, `« ${nom} »`)} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'ess.notif.on' : 'ess.notif.off', { quoi: nom })}/>
              </div>); })()}
            {/* (22 déc., finitions-22dec — Julien : « alerte sur les articles qui stagnent ») « Un article dort » : ÉTEINTE par défaut
                (seul `push_prefs.dort === true` l'allume), une par article, une par jour au plus — décidé par le serveur (api/_lib/dort-notif.js). */}
            {(() => { const on = !!(prefs && prefs.dort === true); const nom = tr('dort.notif.titre'); return (
              <div className="vrm-np-ligne" data-np-dort={on ? 'on' : 'off'}>
                <span className="vrm-np-lib">{nom}<small>{tr('dort.notif.court')}</small><PourquoiNatif attrs={{ 'data-notif-pourquoi': 'dort' }}>{tr('dort.notif.desc')}</PourquoiNatif></span>
                <Interrupteur on={on} onClick={() => { const suite = { ...(prefs || {}) }; if (on) delete suite.dort; else suite.dort = true; ecrirePrefs(suite, `« ${nom} »`); }} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'ess.notif.on' : 'ess.notif.off', { quoi: nom })}/>
              </div>); })()}
            {/* (1er déc., lot baisse-notif) « Personne n'a vu cette annonce depuis N jours → baisser à X € ? » : ALLUMÉE par défaut
                (seul `push_prefs.baisse === false` l'éteint), une par annonce et par période — décidé par le serveur (api/_lib/baisse-notif.js). */}
            {(() => { const on = !(prefs && prefs.baisse === false); const nom = tr('baisseProp.notif.titre'); return (
              <div className="vrm-np-ligne" data-np-baisse={on ? 'on' : 'off'}>
                <span className="vrm-np-lib">{nom}<small>{tr('notifFam.court.baisse')}</small><PourquoiNatif attrs={{ 'data-notif-pourquoi': 'baisse' }}>{tr('baisseProp.notif.desc')}</PourquoiNatif></span>
                <Interrupteur on={on} onClick={() => { const suite = { ...(prefs || {}) }; if (on) suite.baisse = false; else delete suite.baisse; ecrirePrefs(suite, `« ${nom} »`); }} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'baisseProp.notif.on' : 'baisseProp.notif.off', { quoi: nom })}/>
              </div>); })()}
            {/* (15 déc., publier-prepare-robot) « N° 12 en ligne sur Vinted » : un article préparé VU en ligne, ALLUMÉE par défaut (seul
                `push_prefs.enligne === false` l'éteint), une fois par article et par site — décidé par le serveur (api/_lib/enligne-notif.js). */}
            {(() => { const on = !(prefs && prefs.enligne === false); const nom = tr('pubr.notif.titre'); return (
              <div className="vrm-np-ligne" data-np-enligne={on ? 'on' : 'off'}>
                <span className="vrm-np-lib">{nom}<small>{tr('pubr.notif.desc')}</small></span>
                <Interrupteur on={on} onClick={() => { const suite = { ...(prefs || {}) }; if (on) suite.enligne = false; else delete suite.enligne; ecrirePrefs(suite, `« ${nom} »`); }} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'ess.notif.on' : 'ess.notif.off', { quoi: nom })}/>
              </div>); })()}
          </div>
        </section>
      </div>
    </details>
    <NotifParSite prefs={prefs} busy={busy} ecrirePrefs={ecrirePrefs}/>
    {/* (5 nov.) Heures calmes et regroupement : lus par le serveur juste avant
        d'envoyer (api/_lib/notif-textes.js) — pas un filtre d'affichage. */}
    {/* (14 déc., simplifier-reglages — Julien : « pas trop d'écriture ») Heures calmes, jours calmes, congés, résumé du soir, avis,
        regroupement : les MÊMES réglages, repliés sous UNE rangée qui dit leur état (comme « Ce que tu reçois » au-dessus). */}
    <details data-np-reglages="" className="vrm-np-repli" style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'10px 14px',marginTop:12,color:C.text}}>
      <summary style={{cursor:'pointer',listStyle:'none',display:'flex',alignItems:'center',gap:8,minHeight:'var(--d-h-ctrl)'}} data-np-reglages-resume="">
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('v4.pm.np.calme')}</div>
          <div style={{fontSize:12,color:C.muted,marginTop:2,lineHeight:1.4}}>{enCours ? '…' : pasLu ? REGLAGE_PAS_LU : calme.actif ? tr('v4.pm.np.calmeOn', { debut: calme.debut, fin: calme.fin }) : tr('v4.pm.np.calmeOff')}</div>
        </div>
        <span className="vrm-np-chev" style={{color:C.muted,flexShrink:0,display:'inline-flex'}} aria-hidden="true"><Icon name="chevronBas" size={16}/></span>
      </summary>
      <div className="vrm-np-ligne" data-np-calme={calme.actif?'on':'off'}>
        <span className="vrm-np-lib">{tr('l13.np.calme')}<small>{tr('l13.np.calmeSous')}</small></span>
        <Interrupteur on={calme.actif} onClick={()=>poserCalme({ actif: !calme.actif })} disabled={!prefs||busy} pasSu={!prefs && tr('v4.pm.np.calme')} label={tr('l13.np.calmeEtat', { etat: tr(calme.actif ? 'l13.np.activees' : 'l13.np.desactivees') })}/>
      </div>
      {calme.actif && (
        <div className="vrm-np-heures" data-np-heures={`${calme.debut}-${calme.fin}`}>
          <label>{tr('l13.np.de')} <ChampFr type="time" value={calme.debut} disabled={!prefs||busy} aria-label={tr('td.debutHeuresCalmes')} onChange={(e)=>{ if (heureValide(e.target.value)) poserCalme({ debut: e.target.value }); }}/></label>
          <label>{tr('l13.np.a')} <ChampFr type="time" value={calme.fin} disabled={!prefs||busy} aria-label={tr('td.finHeuresCalmes')} onChange={(e)=>{ if (heureValide(e.target.value)) poserCalme({ fin: e.target.value }); }}/></label>
        </div>
      )}
      {calme.actif && (
        <div className="vrm-np-ligne" data-np-calme-dv={calme.sauf.includes('doublevente')?'on':'off'}>
          <span className="vrm-np-lib">{tr('l13.np.dvQuandMeme')}</span>
          <Interrupteur on={calme.sauf.includes('doublevente')} onClick={()=>poserCalme({ sauf: calme.sauf.includes('doublevente') ? calme.sauf.filter((x)=>x!=='doublevente') : [...calme.sauf, 'doublevente'] })} disabled={!prefs||busy} pasSu={!prefs && tr('td.doubleVenteSonnePendant')} label={tr('td.doubleVenteSonnePendant')}/>
        </div>
      )}
      {/* (11 nov., lot `notifs-groupees`) Les JOURS calmes (api/_lib/notif-textes.js, `jourCalme`) :
          seul l'urgent sonne ; le reste part groupé au premier matin non calme. */}
      <div className="vrm-np-ligne" data-np-weekend={weekend?'on':'off'}>
        <span className="vrm-np-lib">{tr('l13.np.weekend')}<small>{tr('l13.np.weekendSous')}</small></span>
        <Interrupteur on={weekend} onClick={()=>poserCalme({ jours: weekend ? jc.jours.filter((x)=>x!=='sam'&&x!=='dim') : [...new Set([...jc.jours,'sam','dim'])] })} disabled={!prefs||busy} pasSu={!prefs && tr('l13.np.weekend')} label={tr('l13.np.weekendEtat', { etat: tr(weekend ? 'l13.np.active' : 'l13.np.desactive') })}/>
      </div>
      <div className="vrm-np-ligne vrm-np-ligne-col" data-np-jours={jc.jours.join(',') || 'aucun'} data-np-jour-calme={aujourdhuiCalme?'oui':'non'}>
        <span className="vrm-np-lib">{tr('l13.np.jours')}<small>{aujourdhuiCalme ? tr('l13.np.aujourdhuiCalme') : tr('l13.np.seulUrgent')}</small></span>
        <div className="vrm-np-jours" role="group" aria-label={tr('td.joursCalmes')}>
          {JOURS_SEMAINE.map((j)=>(
            <button key={j.id} type="button" className="vrm-np-jour" aria-pressed={jc.jours.includes(j.id)} aria-label={tr('l13.np.j.' + j.id)} title={tr('l13.np.j.' + j.id)} data-np-jour={j.id} disabled={!prefs||busy} onClick={()=>basculerJour(j.id)}>{tr('l13.np.jc.' + j.id)}</button>
          ))}
        </div>
      </div>
      <div className="vrm-np-ligne vrm-np-ligne-col" data-np-conges={jc.conges ? `${jc.conges.du}_${jc.conges.au}` : 'aucun'}>
        <span className="vrm-np-lib">{tr('l13.np.conges')}<small>{tr('l13.np.congesSous')}</small></span>
        <div className="vrm-np-heures">
          <label>{tr('l13.np.du')} <ChampFr type="date" value={congesBrut.du || ''} disabled={!prefs||busy} aria-label={tr('td.debutConges')} data-np-conges-du="" onChange={(e)=>poserConges({ du: e.target.value || '' })}/></label>
          <label>{tr('l13.np.au')} <ChampFr type="date" value={congesBrut.au || ''} min={congesBrut.du || undefined} disabled={!prefs||busy} aria-label={tr('td.finConges')} data-np-conges-au="" onChange={(e)=>poserConges({ au: e.target.value || '' })}/></label>
          {(congesBrut.du || congesBrut.au) ? <Bouton variante="secondaire" data-np-conges-effacer="" disabled={!prefs||busy} onClick={()=>poserCalme({ conges: null })}>{tr('l13.np.effacer')}</Bouton> : null}
        </div>
      </div>
      {/* (11 nov., décision C8 — Julien : « tranche ») L'heure du résumé du soir : le défaut
          INCHANGÉ (19 h l'hiver, 20 h l'été), ou son heure, de 18 h à 22 h (heure de Paris).
          Rangée dans `push_prefs.soirHeure` ; le serveur la lit (api/_lib/notif-textes.js, `soirALHeure`). */}
      {/* (14 nov., passe design 3) Plus de `<select>` natif (règle 3 : un choix est un composant du système) :
          le segmenté, comme « Regrouper ». « Auto » = le défaut inchangé (19 h l'hiver, 20 h l'été), dit au survol. */}
      {/* (9 déc., lot resume-soir-20h) « Auto » = 20 h, heure de Paris (api/_lib/notif-textes.js `HEURE_SOIR_DEFAUT`) ;
          « Éteint » coupe le résumé SEUL (`push_prefs.soirActif = false`, lu par le serveur : `resumeSoirActif`) ; allumé
          par défaut, comme toute la famille « Rappels ». */}
      <div className="vrm-np-ligne vrm-np-ligne-col" data-np-soir={!resumeSoirActif(prefs || {}) ? 'eteint' : soir.heure == null ? 'defaut' : String(soir.heure)}>
        <span className="vrm-np-lib">{tr('reglages.push.soirTitre')}<small>{tr('reglages.push.soirSous')}</small></span>
        <div className="vrm-np-choix" data-np-soir-choix="">
          <Segmente forme="pilules" label={tr('reglages.push.soirLabel')} plein value={!resumeSoirActif(prefs || {}) ? 'off' : soir.heure == null ? '' : String(soir.heure)} disabled={!prefs||busy}
            onChange={(v)=>{ const suite = { ...(prefs || {}) }; if (v === 'off') { suite.soirActif = false; } else { delete suite.soirActif; if (v === '') delete suite.soirHeure; else suite.soirHeure = Number(v); } ecrirePrefs(suite, tr('reglages.push.soirLabel')); }}
            options={[{ v: '', l: tr('reglages.push.soirAuto'), titre: tr('reglages.push.soirAutoTitre'), data: { 'data-np-soir-opt': '' } }, ...HEURES_SOIR.map((h)=>({ v: String(h), l: `${h} h`, data: { 'data-np-soir-opt': String(h) } })), { v: 'off', l: tr('reglages.push.soirEteint'), data: { 'data-np-soir-opt': 'off' } }]}/>
        </div>
      </div>
      {soirCalme ? <div className="vrm-np-relance" data-np-soir-calme="">{tr('l13.np.soirCalme')}</div> : null}
      {/* (11 nov., lot avis-negatif) Le seuil d'un « avis négatif » : 1★ à 4★, défaut 3★ (src/avisNegatif.js).
          Rangé dans `push_prefs.avisSeuil` ; le serveur le lit avant de décider (api/_lib/avis-negatif.js). */}
      <div className="vrm-np-ligne vrm-np-ligne-col" data-np-avis-seuil={String(reglageSeuilAvis(prefs || {}))}>
        <span className="vrm-np-lib">{tr('l13.np.avis')}<small>{tr('l13.np.avisSous')}</small></span>
        <div className="vrm-np-choix" data-np-avis-choix="">
          <Segmente forme="pilules" label={tr('td.seuilAvisNegatif')} plein value={String(reglageSeuilAvis(prefs || {}))} disabled={!prefs||busy}
            onChange={(x)=>{ const v = Number(x); const suite = { ...(prefs || {}) }; if (v === SEUIL_AVIS_DEFAUT) delete suite.avisSeuil; else suite.avisSeuil = v; ecrirePrefs(suite, tr('l13.np.seuilAvis')); }}
            options={SEUILS_AVIS.map((n)=>({ v: String(n), l: `${n}★`, data: { 'data-np-avis-opt': String(n) } }))}/>
        </div>
      </div>
      {/* (1er déc., lot avis-recus) « Tous les avis reçus » : ALLUMÉ par défaut (seul `push_prefs.avisTous === false` l'éteint),
          lu par le serveur (api/_lib/avis-negatif.js, `avisTousAllume`). Une notification par avis neuf, aucune carte. */}
      {(() => { const on = avisTousAllume(prefs || {}); const nom = tr('avisRecus.titre'); return (
        <div className="vrm-np-ligne" data-np-avis-tous={on ? 'on' : 'off'}>
          <span className="vrm-np-lib">{nom}<small>{tr('avisRecus.desc')}</small></span>
          <Interrupteur on={on} onClick={() => { const suite = { ...(prefs || {}) }; if (on) suite.avisTous = false; else delete suite.avisTous; ecrirePrefs(suite, `« ${nom} »`); }} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'avisRecus.on' : 'avisRecus.off', { quoi: nom })}/>
        </div>); })()}
      {/* (11 nov., lot `notifs-groupees`) La fenêtre du résumé (api/_lib/notif-groupe.js) :
          la première sonne, les suivantes partent ensemble. L'urgent passe tout de suite. */}
      <div className="vrm-np-ligne vrm-np-ligne-col" data-np-regrouper={regroupe?'on':'off'} data-np-fenetre={fenetre}>
        <span className="vrm-np-lib">{tr('l13.np.regrouper')}<small>{regroupe ? (fenetre >= 60 ? tr('l13.np.regroupeHeure') : tr('l13.np.regroupeMin', { min: fenetre })) : tr('l13.np.seule')}</small></span>
        <Segmente forme="pilules" label={tr('lotachat.regrouper')} plein value={regroupe ? String(fenetre || FENETRES_GROUPE[0]) : 'non'} disabled={!prefs||busy}
          onChange={(v)=>ecrirePrefs(v==='non' ? { ...(prefs || {}), regrouper: false } : { ...(prefs || {}), regrouper: true, groupe: { ...((prefs && prefs.groupe) || {}), fenetre: Number(v) } }, tr('l13.np.leRegroupement'))}
          options={[{ v: 'non', l: tr('l13.np.non') }, ...FENETRES_GROUPE.map((f) => ({ v: String(f), l: f >= 60 ? '1 h' : `${f} min` }))].map((o) => ({ ...o, data: { 'data-np-fenetre-choix': o.v } }))}/>
      </div>
    </details>
    </>
  );
}
// (17 déc., « Notifications au choix », choix de Julien) UN INTERRUPTEUR PAR ÉVÉNEMENT ET PAR SITE, comme Réglages d'iOS.
// La règle est celle du serveur (api/_lib/notif-sites.js, lue par `sendPushToAll`) : seul un `false` posé coupe, donc
// rien ne change tant qu'il ne touche rien. Un site sans source pour cet événement n'a pas d'interrupteur : une ligne
// grise le dit (« Autres sites : pas encore possible »). Inventaire : docs/passation/2026-12-17-notifications-accueil.md.
const NOM_SITE_NOTIF = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
function NotifDecoComptes({ prefs, busy, ecrirePrefs }) {
  const F = useFaitsAgir();
  const noms = F && F.noms && F.noms.vinted && typeof F.noms.vinted === 'object' ? F.noms.vinted : {};
  const ids = Object.keys(noms).filter((u) => /^\d{1,20}$/.test(u));
  if (!ids.length) return null;
  return (
    <section className="vrm-notif-groupe" data-notif-deco="">
      <h4 className="vrm-notif-groupe-titre">{tr('reglages.push.deco.titre')}</h4>
      <div className="vrm-notif-groupe-corps" style={{padding:'0 12px'}}>
        {ids.map((u) => { const on = !(prefs && prefs.decoComptes && prefs.decoComptes[u] === false); const nom = String(noms[u] || u); return (
          <div key={u} className="vrm-np-ligne" data-np-deco={u} data-np-deco-etat={on ? 'on' : 'off'}>
            <span className="vrm-np-lib"><span className="vrm-sensible">{nom}</span><small>{tr('reglages.push.deco.desc')}</small></span>
            <Interrupteur on={on} onClick={() => ecrirePrefs({ ...(prefs || {}), decoComptes: { ...((prefs && prefs.decoComptes) || {}), [u]: !on } }, `« ${nom} »`)} disabled={!prefs || busy} pasSu={!prefs && nom} label={tr(on ? 'reglages.push.capte.on' : 'reglages.push.capte.off', { quoi: nom })}/>
          </div>); })}
      </div>
    </section>
  );
}
function NotifParSite({ prefs, busy, ecrirePrefs }) {
  // (17 déc., revue — « comme l'iPhone ») UNE rangée par événement : son interrupteur, et dessous une ligne grise qui dit les
  // sites (« Tous les sites », « Vinted, eBay »). Toucher la rangée ouvre une feuille : un interrupteur par site, et « Autres
  // sites : pas encore possible » là seulement. Les listes groupées posées sur la page, sans carte autour.
  const lu = prefs && typeof prefs === 'object';
  const [ouvert, setOuvert] = useState(null);   // l'id de l'événement dont la feuille est ouverte
  const sitesOn = (e) => (lu ? e.sites.filter((s) => siteNotifActif(prefs, e.id, s)) : []);
  const resume = (e) => {
    if (!lu) return prefs === undefined ? '…' : '—';   // la raison est dite UNE fois, sous le titre du groupe (§7)
    const on = sitesOn(e);
    if (!on.length) return tr('notifSites.aucun');
    if (on.length === SITES_NOTIF.length) return tr('notifSites.tous');
    return on.map((s) => NOM_SITE_NOTIF[s]).join(', ');
  };
  const evtOuvert = EVENEMENTS_SITES.find((e) => e.id === ouvert) || null;
  return (
    <section data-notif-sites="" className="vrm-notif-groupe vrm-np-sites" data-notif-sites-resume={lu ? String(EVENEMENTS_SITES.filter((e) => evtNotifActif(prefs, e.id)).length) : 'pas-su'}>
      <h4 className="vrm-notif-groupe-titre">{tr('notifSites.titre')}</h4>
      {prefs === null ? <p className="vrm-np-relance" data-notif-sites-pas-lu="">{REGLAGE_PAS_LU}</p> : null}
      <div className="vrm-notif-groupe-corps vrm-np-sites-corps">
        {EVENEMENTS_SITES.map((e, i) => { const nomEvt = tr('notifSites.evt.' + e.id); const on = lu ? !!evtNotifActif(prefs, e.id) : false; return (
          <div key={e.id} className="vrm-np-ligne vrm-np-evt" data-notif-site-evt={e.id} data-np-evt-etat={!lu ? 'pas-su' : on ? 'on' : 'off'} style={i === 0 ? {borderTop:0} : undefined}>
            <button type="button" className="vrm-np-evt-ouvrir" onClick={() => setOuvert(e.id)} aria-haspopup="dialog" data-np-evt-ouvrir={e.id}>
              <span className="vrm-np-lib">{nomEvt}<small data-np-evt-resume={e.id}>{resume(e)}</small></span>
              <span className="vrm-np-evt-chev" aria-hidden="true"><Icon name="chevron" size={14}/></span>
            </button>
            <Interrupteur on={on} onClick={() => ecrirePrefs(basculerEvt(prefs, e.id), `« ${nomEvt} »`)} disabled={!lu || busy} pasSu={!lu && nomEvt} label={tr('notifSites.etatEvt', { evt: nomEvt, etat: tr(on ? 'l13.np.active' : 'l13.np.desactive') })}/>
          </div>); })}
      </div>
      <Feuille ouverte={!!evtOuvert} onFermer={() => setOuvert(null)} titre={evtOuvert ? tr('notifSites.evt.' + evtOuvert.id) : ''} terminer={tr('notifSites.ok')} attrs={{ 'data-np-feuille': evtOuvert ? evtOuvert.id : '' }}>
        {evtOuvert ? (() => { const e = evtOuvert; const nomEvt = tr('notifSites.evt.' + e.id); return (
          <div className="vrm-np-feuille">
            <div className="vrm-notif-groupe-corps vrm-np-sites-corps">
              {e.sites.map((s, i) => { const on = lu ? siteNotifActif(prefs, e.id, s) : false; const nom = NOM_SITE_NOTIF[s]; return (
                <div key={s} className="vrm-np-ligne vrm-np-site" data-np-site={`${e.id}:${s}`} data-np-site-etat={!lu ? 'pas-su' : on ? 'on' : 'off'} style={i === 0 ? {borderTop:0} : undefined}>
                  <span className="vrm-np-site-logo" aria-hidden="true"><LogoSite site={s} taille={20}/></span>
                  <span className="vrm-np-lib">{nom}</span>
                  <Interrupteur on={on} onClick={() => ecrirePrefs(basculerSite(prefs, e.id, s), `« ${nomEvt} · ${nom} »`)} disabled={!lu || busy} pasSu={!lu && `${nomEvt} · ${nom}`} label={tr('notifSites.etat', { evt: nomEvt, site: nom, etat: tr(on ? 'l13.np.active' : 'l13.np.desactive') })}/>
                </div>); })}
            </div>
            {e.sites.length < SITES_NOTIF.length ? <p className="vrm-np-site-absent" data-np-site-absent={e.id}>{tr('notifSites.autres')}</p> : null}
            <div className="vrm-np-feuille-pourquoi"><PourquoiNatif attrs={{ 'data-notif-pourquoi': 'sites' }}>{tr('notifSites.pourquoi')}</PourquoiNatif></div>
          </div>); })() : null}
      </Feuille>
    </section>
  );
}

// (17 déc., « Accueil personnalisé », choix de Julien) L'ORDRE DES SITES D'AUJOURD'HUI. « Automatique » (le défaut) : là où il
// vend le plus sur 90 jours, sinon ses sites reliés (src/accueilSites.js) ; éteint, il range lui-même : « Monter » sur une rangée.
// Comme Réglages d'iOS : un interrupteur, une liste, une ligne par rangée. Rien d'autre ne change (aucune donnée touchée).
const NOM_SITE_ORDRE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
function OrdreSitesSetting() {
  const o = useOrdreSites();
  const main = o.source === 'choix';
  const liste = [...o.ordre, ...SITES_ACCUEIL.filter((s) => !o.ordre.includes(s))];
  // (17 déc., revue) Comme Réglages d'iOS : une poignée « ≡ » qu'on fait glisser. Déplacer une rangée éteint « Automatique ».
  // Clavier et lecteur d'écran : « Monter » / « Descendre » derrière la poignée (cachés, visibles au focus) ; pas de « Monter »
  // sur la première rangée, pas de « Descendre » sur la dernière.
  const deplacer = (de, vers) => { if (vers < 0 || vers >= liste.length || vers === de) return; const l = [...liste]; const [x] = l.splice(de, 1); l.splice(vers, 0, x); poserOrdreSites(l); };
  const [glisse, setGlisse] = useState(null);   // { de, y0, dy, h }
  const cible = glisse ? Math.max(0, Math.min(liste.length - 1, glisse.de + Math.round(glisse.dy / glisse.h))) : -1;
  const decal = (i) => {
    if (!glisse) return 0;
    if (i === glisse.de) return glisse.dy;
    if (glisse.de < cible && i > glisse.de && i <= cible) return -glisse.h;
    if (glisse.de > cible && i < glisse.de && i >= cible) return glisse.h;
    return 0;
  };
  const debut = (i) => (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} const r = e.currentTarget.closest('[data-ordre-site]'); setGlisse({ de: i, y0: e.clientY, dy: 0, h: (r && r.getBoundingClientRect().height) || 52 }); };
  const bouge = (e) => { if (glisse) setGlisse({ ...glisse, dy: e.clientY - glisse.y0 }); };
  const fin = () => { if (!glisse) return; const de = glisse.de, vers = cible; setGlisse(null); deplacer(de, vers); };
  const nom = (s) => NOM_SITE_ORDRE[s];
  return (
    <div data-ordre-sites={main ? 'main' : 'auto'} data-ordre-sites-liste={liste.join(',')}>
      <div className="vrm-np-ligne" style={{borderTop:0}}>
        <span className="vrm-np-lib">{tr('ordreSites.automatique')}<small>{tr(main ? 'ordreSites.sousMain' : o.source === 'ventes' ? 'ordreSites.sousVentes' : o.source === 'relies' ? 'ordreSites.sousRelies' : 'ordreSites.sousAuto')}</small></span>
        <Interrupteur on={!main} onClick={() => poserOrdreSites(main ? null : liste)} label={tr('ordreSites.automatiqueEtat', { etat: tr(!main ? 'l13.np.active' : 'l13.np.desactive') })} data-ordre-sites-auto=""/>
      </div>
      <div className="vrm-os-liste" data-ordre-glisse={glisse ? '1' : '0'}>
        {liste.map((s, i) => (
          <div key={s} className={'vrm-np-ligne vrm-os-site' + (glisse && glisse.de === i ? ' is-glisse' : '')} data-ordre-site={s} data-ordre-rang={i + 1} style={glisse ? { transform: `translateY(${decal(i)}px)` } : undefined}>
            <span className="vrm-os-logo" aria-hidden="true"><MarqueSiteOrdre site={s} taille={32} forme="tuile" attrs={{ 'data-ordre-tuile': s }}/></span>
            <span className="vrm-np-lib">{nom(s)}</span>
            {i > 0 ? <BoutonIconeNatif libelle={tr('ordreSites.monter', { site: nom(s) })} icone={<Icon name="chevronHaut" size={16}/>} taille="compact" className="vrm-os-cle" attrs={{ 'data-ordre-monter': s }} onClick={() => deplacer(i, i - 1)}/> : null}
            {i < liste.length - 1 ? <BoutonIconeNatif libelle={tr('ordreSites.descendre', { site: nom(s) })} icone={<Icon name="chevronBas" size={16}/>} taille="compact" className="vrm-os-cle" attrs={{ 'data-ordre-descendre': s }} onClick={() => deplacer(i, i + 1)}/> : null}
            <span className="vrm-os-poignee" aria-hidden="true" data-ordre-poignee={s} onPointerDown={debut(i)} onPointerMove={bouge} onPointerUp={fin} onPointerCancel={() => setGlisse(null)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" focusable="false"><path d="M5 8h14M5 12h14M5 16h14"/></svg>
            </span>
          </div>))}
      </div>
    </div>
  );
}
// ⟦← App.jsx #36⟧

// (13 déc.) Le dernier GESTE de la personne fait SUR l'écran des réglages (toucher, touche, changement) — écouté une fois pour toute
// l'app, pas par le statut (qui se remonte au téléphone quand le thème change). Le toucher qui OUVRE Paramètres (sur la carte du Menu)
// a lieu sur un autre écran : il ne compte pas.
const _gesteReglages={at:0};
if(typeof window!=='undefined'){ try{ const g=()=>{ const m=document.querySelector('.vrm-main'); if(m&&m.getAttribute('data-ecran')==='settings') _gesteReglages.at=Date.now(); };
  for(const t of ['pointerdown','keydown','change']) window.addEventListener(t,g,true); }catch(_){} }
// (26 déc.) Au téléphone, l'état de l'enregistrement se dit DANS la bande du titre (`data-v3-bande`, App.jsx) ; sans elle, à sa place d'hier.
// (1er janv., v20-réglages) Aussi dans une catégorie et un panneau ouverts : au téléphone leur barre est cachée (c'est celle de l'app qui
// porte « ‹ » et le titre) ⇒ « Enregistrement… », « Enregistré » et surtout « pas enregistré » n'étaient dits nulle part. Banc ux-reglages P8.
function StatutDansLaBande() {
  const [ou, poser] = React.useState(null);
  React.useEffect(() => { try { poser(document.querySelector('[data-v3-bande] .n-barre-droite')); } catch (_) {} }, []);
  return ou && ou.isConnected ? createPortal(<StatutSauvegardeReglages/>, ou) : <StatutSauvegardeReglages/>;
}
function StatutSauvegardeReglages() {
  // (21 nov., ux-reglages — « Enregistrement… » restait affiché en permanence, audit design n° 33) « Enregistrement… »
  // n'est dit QUE pendant une écriture RÉELLE (l'envoi au nuage en vol : `_syncInfo.etat === 'saving'`), puis
  // « Enregistré » 1,5 s, puis rien. Un réglage dont l'envoi attend son tour (l'écriture groupée) ne dit rien : il passe
  // en « Enregistrement… » dès qu'il part. Raté, refusé, refusé par l'appareil : dit, avec le geste (inchangé).
  const [,maj]=React.useReducer(n=>n+1,0);
  const [vientDe,setVientDe]=React.useState(0);   // l'heure de la dernière écriture CONFIRMÉE vue d'ici
  const avant=React.useRef(_syncInfo.etat);
  // (13 déc., vidéo de Julien : à CHAQUE ouverture de Paramètres, « Enregistrement… » apparaissait sans qu'il ait rien touché et
  // poussait tout l'écran de 40 px vers le bas) Une écriture de fond (un autre écran, l'extension, une lecture) n'est pas SON
  // réglage : « Enregistrement… » / « Enregistré » ne se disent que pour une écriture partie dans les 4 s d'un GESTE de sa part
  // (toucher, touche, changement) sur cet écran. Un raté se dit toujours (plus bas). Banc : reglages-sans-saut.
  const sienne=React.useRef(false);
  React.useEffect(()=>{
    const f=(ev)=>{ if(ev&&ev.type==='vrm:reglage-attente'&&Date.now()-_gesteReglages.at<4000) sienne.current=true;
      const e=_syncInfo.etat; if(avant.current==='saving'&&e==='synced'&&sienne.current){ setVientDe(Date.now()); sienne.current=false; } avant.current=e; maj(); };
    const stop=onSyncChange(f);
    window.addEventListener('vrm:reglage-attente',f);window.addEventListener('vrm:save',f);
    return ()=>{stop();window.removeEventListener('vrm:reglage-attente',f);window.removeEventListener('vrm:save',f);};
  },[]);
  React.useEffect(()=>{ if(!vientDe) return undefined; const t=setTimeout(()=>setVientDe(0),1500); return ()=>clearTimeout(t); },[vientDe]);
  if(AUTH.user && CLOISONNE){
    const attente0=_settingsRevision>_settingsConfirmed;
    const stockage0=[..._failedLocalSaves.values()].some(v=>v.owner===AUTH.user?.id);
    const echec0=stockage0||(attente0&&['error','refus'].includes(_syncInfo.etat));
    if(!echec0&&!lectureSeuleActive()){
      if(attente0&&_syncInfo.etat==='saving'&&sienne.current) return <div className="vrm-settings-status" role="status" data-statut-reglages="encours" style={{color:C.muted}}><span className="vrm-settings-status-pt" aria-hidden="true"/><span>{tr('uxr.sauve.encours')}</span></div>;
      if(vientDe&&!attente0) return <div className="vrm-settings-status" role="status" data-statut-reglages="enregistre" style={{color:C.muted}}><span>{tr('uxr.sauve.fait')}</span></div>;
      return null;
    }
  }
  // (30 oct.) Une ligne, et seulement quand il y a quelque chose à dire : tout
  // va bien ⇒ rien (« synchronisées » écrit en permanence sur deux lignes, en
  // tête de chaque écran de réglage, était du bruit). En cours, raté, refusé :
  // dit, avec le geste. Sans synchronisation : dit une fois, en court.
  if(AUTH.user && !CLOISONNE && !SCHEMA_MESURE) return null;   // (27 déc.) la base n'a pas encore répondu : « pas su » ne se dit pas « sur cet appareil » (la ligne passait puis tout remontait de 10 px)
  if(!AUTH.user || !CLOISONNE) return <div className="vrm-settings-status" style={{color:C.muted}} data-statut-reglages="local">{tr('reglages.statut.local')}</div>;
  const attente=_settingsRevision>_settingsConfirmed;
  const stockage=[..._failedLocalSaves.values()].some(v=>v.owner===AUTH.user?.id);
  const echec=stockage||(attente&&['error','refus'].includes(_syncInfo.etat));
  if(!attente&&!stockage) return null;
  // (8 nov.) Abonnement terminé (aperçu) : la base refuse d'écrire, et
  // « Réessayer » n'y changerait rien — on dit pourquoi, sans geste trompeur.
  if(lectureSeuleActive()) return <div className="vrm-settings-status" role="status" data-statut-reglages="lecture-seule" style={{color:C.muted}}><span>{tr('reglages.statut.lectureSeule')}</span></div>;
  return <div className="vrm-settings-status" role="status" data-statut-reglages={echec?'echec':'encours'} style={{color:echec?C.warn:C.muted}}>
    {!echec&&<span className="vrm-settings-status-pt" aria-hidden="true"/>}
    <span>{stockage?tr('reglages.statut.refuseeIci'):echec?tr('reglages.statut.pasSync'):tr('reglages.statut.enregistrement')}</span>
    {echec&&<Bouton variante="discret" onClick={()=>{for(const [k,d] of _failedLocalSaves)if(d.owner===AUTH.user?.id&&!_saveTimers[k])save(k,d.v);cloudPush();}}>{tr('commun.reessayer')}</Bouton>}
  </div>;
}
function ActionsReglages({comptes,onOuvrir}) {
  const [preuves,setPreuves]=React.useState(null);
  const [tick,maj]=React.useReducer(n=>n+1,0);
  React.useEffect(()=>{let vivant=true,requete=0;const lire=()=>{const id=++requete;return lirePreuvesAdresses().then(v=>{if(vivant&&id===requete)setPreuves(v);});};lire();
    const f=()=>{if(vivant){maj();lire();}};const stop=onCloudReady(f);window.addEventListener('vrm:save',f);window.addEventListener('focus',f);
    return ()=>{vivant=false;if(typeof stop==='function')stop();window.removeEventListener('vrm:save',f);window.removeEventListener('focus',f);};},[]);
  const emails=isCloudReady()?load('vinted_account_emails',{}):null;
  const masques=new Set((load('vinted_accounts_hidden',[])||[]).map(String));
  const actions=actionsReglages({comptes:comptes.filter(c=>!masques.has(String(c.vinted_user_id))),emails,preuves});
  if(!actions.length)return null;
  return <section className="vrm-settings-todo" style={{background:C.card,borderColor:C.border}} aria-label={tr('td.terminer')}>
    <h3>À terminer</h3>{actions.map(a=><div key={a.id}><span><b>{a.titre}</b>{a.texte?<small style={{color:C.muted}}>{a.texte}</small>:null}</span><Bouton variante="secondaire" className="vrm-b-petit" onClick={()=>onOuvrir(a.cible)}>{a.geste}</Bouton></div>)}
  </section>;
}

// (28 déc., lot v18-mcp) SES connexions Claude (/api/compte?mode=claude&etape=connexions, SA session) : la réponse, ou null.
// Une fonction de module (une seule référence : la carte ne relit pas à chaque rendu).
async function appelClaude(methode, corps) {
  try {
    const r = await fetch('/api/compte?mode=claude&etape=connexions', { method: methode, cache: 'no-store', headers: { ...enTeteSession(), ...(corps ? { 'Content-Type': 'application/json' } : {}) }, ...(corps ? { body: JSON.stringify(corps) } : {}) });
    return await r.json().catch(() => null);
  } catch (_) { return null; }
}
function SettingsScreen({ setTab, onPlateforme, comptes, onExport, onImport, dark, toggleDark, apparence = null, onApparence = null, notifEnabled, onToggleNotif, ebayCompte = null, ouvrir = null, onOuvert }) {
  // (24 déc.) 9,99 € Vinted : seul « Mon compte » (profil, abonnement, connexion) ; 9,99 € eBay : sans automatismes ni stock (porteeApp).
  const porteeReg = usePorteeApp((AUTH.user && AUTH.user.id) || '');
  // (1er nov., VRM vendu à d'autres) « Import des emails Vinted · Date de début »
  // n'agit que sur la boîte du PROPRIÉTAIRE de l'installation : la réception
  // collective (le script Gmail) ne lit pas la date d'un autre vendeur
  // (docs/emails/boite-collective.md). Le montrer à un autre, c'était un réglage
  // qui s'enregistre et ne fait rien : il n'est pas proposé.
  const proprioInst = useEstProprietaire();
  const estTesteur = useTesteur(enTeteSession);   // (22 déc., canal test) lu côté serveur ; « pas su » ⇒ false
  // (18 déc.) « Aider à améliorer VRM » : allumé sans choix posé (mesure d'audience exemptée, src/usage/regle.js), coupé d'un toucher ;
  // couper efface aussi le lot pas encore envoyé de cet appareil.
  const [usageOn, setUsageOn] = React.useState(() => usageAutorise());
  const basculerUsage = () => { const on = !usageOn; const v = { on, at: new Date().toISOString() }; try { ecrireCopieLocale(CLE_CHOIX_USAGE, v); if (!on) localStorage.removeItem(CLE_LOT_USAGE); } catch (_) {} save(CLE_CHOIX_USAGE, v); setUsageOn(on); };
  const designV2 = useDesignV2();   // (17 nov., phase 2) le premier écran en liste groupée d'iOS
  // (6 déc., Paramètres 3/4) Lu UNE fois : quelque chose à regarder ⇒ la rangée d'alerte en tête ; sinon « Tout va bien ? »
  // se pose dans la carte du compte (jamais les deux). « Pas su » n'est ni une alerte ni un feu vert : la rangée reste une question.
  const chosesAlerte = useChosesARegarder();
  const panneauxVus = React.useRef(new Set());
  // « Tout va bien ? » PUBLIE le nombre « à régler » de la première page (src/aRegler.js) : monté tout seul, une fois l'écran peint et posé.
  const [veillePrete, setVeillePrete] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setVeillePrete(true), DELAI_VEILLE_MS); return () => clearTimeout(t); }, []);
  const aReglerPublie = useARegler();   // (12 déc., une-verite) LE nombre de « Tout va bien ? » (src/aRegler.js)
  useEssentiel('alerte', chosesAlerte.lu ? true : undefined);   // (9 déc., rien-ne-bouge) l'écran arrive avec sa rangée d'alerte, jamais avant
  // Actions sur le compte : une vraie fenêtre plutôt qu'un prompt du navigateur.
  // Un window.prompt ne se style pas, ne masque pas le mot de passe saisi, et
  // sur iPhone il s'affiche comme une alerte système au milieu de rien — c'est
  // exactement ce qui fait « page web bricolée » au lieu d'« application ».
  const [acct, setAcct] = React.useState(null);   // { mode:'email'|'pw'|'out', val, err, busy }
  // (24 déc., lot comptes-confiance) L'adresse de connexion qui attend sa confirmation : undefined en cours · null pas su · '' aucune.
  const [emailAttente, setEmailAttente] = React.useState(undefined);
  const aboStatut = useAboStatut();   // (24 déc.) être prévenu des pannes
  React.useEffect(() => { let vivant = true; if (AUTH.user) lireEmailEnAttente().then((v) => { if (vivant) setEmailAttente(v); }); return () => { vivant = false; }; }, []);
  // Fenêtre d'action sur le compte (email / mot de passe / déconnexion).
  const AcctSheet = () => {
    // 22 oct. : un changement d'adresse redemandé trop tôt (« after N seconds »)
    // grise « Enregistrer » le temps qui reste, et la phrase le dit en français.
    const resteEmail = useSecondesRestantes((acct && acct.finAttente) || 0);
    // (19 déc., reauth-renvoyer) « Renvoyer le code » reste grisé 60 s après chaque envoi (ou le temps imposé par Supabase).
    const resteCode = useSecondesRestantes((acct && acct.finCode) || 0);
    if (!acct) return null;
    const M = acct.mode;
    const titre = M==='email' ? tr('cc.email.titre') : M==='pw' ? tr('reglages.motdepasse.lib') : tr('reglages.deconnexion.lib');   // (29 déc., revue-parametres #17 #26)
    const close = () => setAcct(null);
    const valider = async () => {
      setAcct(a => ({ ...a, busy:true, err:'' }));
      // Un temps pour que le message à l'extension parte avant le rechargement.
      if (M === 'out') { if (!(await seDeconnecter({ question: false }))) setAcct(a => (a ? { ...a, busy: false } : a)); return; }
      if (M === 'pw') {
        // (16 déc., securite-connexion) LA règle de l'inscription (src/auth/regleMotDePasse.js), plus « 8 » écrit ici.
        { const raison = raisonMotDePasse(acct.val, (AUTH.user && AUTH.user.email) || ''); if (raison) { setAcct(a=>({...a,busy:false,err:tr(CLE_RAISON[raison], { n: MDP_MIN })})); return; } }
        // (17 déc., securite-reauth, O1) D'abord un CODE envoyé à l'adresse du compte (`authReauthDemander`), puis le
        // mot de passe AVEC ce code : une session volée (ordinateur prêté, onglet resté ouvert) ne change plus le mot
        // de passe sans la boîte mail. Jamais le mot de passe seul depuis Réglages.
        if (!acct.codeEnvoye) {
          const d = await authReauthDemander();
          if (!d.ok) { setAcct(a=>({...a,busy:false,err:d.error})); return; }
          setAcct(a=>({...a,busy:false,err:'',codeEnvoye:true,code:'',finCode:Date.now()+60000}));
          return;
        }
        const code = String(acct.code || '').replace(/\s+/g, '');
        if (!/^\d{6,10}$/.test(code)) { setAcct(a=>({...a,busy:false,err:tr('reglages.mdp.codeFormat')})); return; }
        const r = await authSetPassword(acct.val, code);
        if (!r.ok) { setAcct(a=>({...a,busy:false,err:r.error})); return; }
        close(); toast(tr('td.motPasseChange'));
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(acct.val.trim())) { setAcct(a=>({...a,busy:false,err:tr('pmc.err.email')})); return; }
      if (AUTH.user && String(AUTH.user.email || '').trim().toLowerCase() === acct.val.trim().toLowerCase()) { setAcct(a=>({...a,busy:false,err:tr('cc.email.meme')})); return; }
      if (resteEmail > 0) { setAcct(a=>({...a,busy:false})); return; }
      const r = await authSetEmail(acct.val);
      if (!r.ok) { setAcct(a=>({...a,busy:false,err:r.attente?'':r.error,finAttente:r.attente?Date.now()+r.attente*1000:0})); return; }
      setEmailAttente(r.enAttente || '');
      close(); toast(tr('cc.email.envoye', { a: r.enAttente || acct.val.trim() }));
    };
    // ⚠️ 30 sept. (Julien) : « le bouton Se déconnecter est trop bas, la barre
    // Leboncoin/Vestiaire passe dessus ». Rendue DANS l'écran, la fenêtre était
    // piégée sous la barre du bas (même défaut que l'overlay plus bas) : elle
    // part dans document.body, au-dessus de tout.
    // (5 nov., chantier H) LA feuille de l'app (`SheetShell` : portail, poignée, la
    // même croix, retour du navigateur) — plus un calque fait main.
    // (17 déc., feuille du mot de passe) La phrase d'aide est le SOUS-TITRE de la feuille : dans sa tête, qui ne défile
    // jamais. Dans le corps (qui défile), remontée de 6 px, elle était rognée à moitié sous le titre. Banc feuille-mot-de-passe P1.
    // Le champ du code n'espace que les chiffres tapés : vide, son invite garde la taille et l'interlettrage d'une invite (P3).
    // Les champs : un fond calme sans bordure (`.vrm-fs-champ`, styles-composants.css), un fond un peu plus marqué au focus ;
    // un anneau fin seulement au clavier (accessibilite.css). Banc feuille-mot-de-passe P5.
    return (
      <SheetShell onClose={close} titre={titre} z={10000} data-feuille-compte={M}
        sousTitre={<span data-texte-net="" style={{color:C.muted,lineHeight:1.5,fontFeatureSettings:'"kern" 1, "cv11" 1',fontVariantNumeric:'normal'}}>
            {M==='email' ? <span data-email-aide="">{tr('cc.email.aide')} <b style={{color:C.text}}>{tr('cc.email.aideGras')}</b>{AUTH.user && AUTH.user.email ? <span style={{display:'block',marginTop:4}} data-email-actuelle="">{tr('cc.email.actuelle', { a: AUTH.user.email })}</span> : null}</span>
             : M==='pw'  ? <span data-mdp-aide={MDP_MIN}>{tr('reglages.mdp.aide', { n: MDP_MIN })}</span>
             : <>{tr('rp29.acct.outAvant')}<b style={{color:C.text}}>{tr('rp29.acct.outGras')}</b>{tr('rp29.acct.outApres')}</>}
        </span>}>
          {/* (21 déc., parametres-clairs — conseils design « formulaires ») Le NOM du champ au-dessus (jamais une invite seule),
              et ce qui ne va pas dit PENDANT la frappe, en gris (jamais en rouge) ; l'erreur du serveur reste dite au toucher. */}
          {M!=='out' && <label htmlFor="vrm-acct-champ" className="pmc-champ-nom" data-pmc-champ-nom={M} style={{display:'block',marginTop:14,fontSize:13,lineHeight:'17px',fontWeight:500,color:C.text}}>{tr(M==='pw'?'pmc.champ.mdp':'pmc.champ.email')}</label>}
          {M!=='out' && (
            <input id="vrm-acct-champ" autoFocus type={M==='pw'?'password':'email'} inputMode={M==='email'?'email':undefined}
              autoComplete={M==='pw'?'new-password':'email'} autoCapitalize="none"
              aria-describedby="vrm-acct-vive"
              placeholder={M==='email'?tr('cc.email.exemple'):undefined}
              value={acct.val} onChange={e=>setAcct(a=>({...a,val:e.target.value,err:''}))}
              onKeyDown={e=>{ if(e.key==='Enter') valider(); }} className="vrm-fs-champ"
              style={{width:'100%',boxSizing:'border-box',marginTop:6,padding:'13px 14px',fontSize:17,minHeight:44,color:C.text,fontFamily:'inherit'}}/>
          )}
          {M!=='out' && !acct.err && (() => {
            const v = String(acct.val || '').trim();
            let vive = '';
            if (M === 'email' && v.length >= 3 && v.includes('@') && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) vive = tr('pmc.err.email');
            if (M === 'pw' && acct.val) { const r = raisonMotDePasse(acct.val, (AUTH.user && AUTH.user.email) || ''); if (r) vive = tr(CLE_RAISON[r], { n: MDP_MIN }); }
            return <div id="vrm-acct-vive" role="status" aria-live="polite" data-pmc-vive={vive ? '1' : '0'} data-texte-net="" style={{minHeight:17,fontSize:13,lineHeight:'17px',color:C.muted,marginTop:6,fontVariantNumeric:'normal'}}>{vive}</div>;
          })()}
          {M==='pw' && acct.codeEnvoye && (
            <div data-mdp-code="">
              <div role="status" data-texte-net="" style={{fontSize:13,color:C.text,marginTop:10,lineHeight:1.4,fontFeatureSettings:'"kern" 1, "cv11" 1',fontVariantNumeric:'normal'}}>{tr('reglages.mdp.codeEnvoye')}</div>
              <input autoFocus type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={10} aria-label={tr('reglages.mdp.codeChamp')}
                placeholder={tr('reglages.mdp.codeChamp')} value={acct.code || ''}
                onChange={e=>setAcct(a=>({...a,code:e.target.value.replace(/[^0-9]/g,''),err:''}))}
                onKeyDown={e=>{ if(e.key==='Enter') valider(); }} className="vrm-fs-champ"
                style={{width:'100%',boxSizing:'border-box',marginTop:8,padding:'13px 14px',fontSize:acct.code?20:17,lineHeight:'24px',letterSpacing:acct.code?4:'normal',minHeight:44,color:C.text,fontFamily:'inherit'}}/>
              {/* (19 déc., reauth-renvoyer) Un NOUVEAU code seulement sur SON toucher : jamais renvoyé tout seul (code faux compris). */}
              <Bouton variante="discret" data-reauth-renvoyer={resteCode>0?resteCode:''} disabled={!!acct.busy||resteCode>0}
                onClick={async()=>{ if (resteCode>0) return; setAcct(a=>({...a,busy:true,err:''})); const d=await authReauthDemander();
                  setAcct(a=>a&&({...a,busy:false,err:d.ok?'':d.error,code:d.ok?'':a.code,finCode:d.ok?Date.now()+60000:(d.attente?Date.now()+d.attente*1000:a.finCode)})); }}
                style={{marginTop:4,alignSelf:'flex-start',fontFeatureSettings:'"kern" 1, "cv11" 1',fontVariantNumeric:'normal'}}>
                {resteCode>0 ? tr('reglages.mdp.renvoyerDans', { n: resteCode }) : tr('reglages.mdp.renvoyer')}
              </Bouton>
            </div>
          )}
          {/* (16 déc.) Texte, pas une colonne de chiffres : sans le « tnum » de toute l'app, qui élargit le trait d'union (« e - mail »). */}
          {acct.err && <div role="alert" data-texte-net="" style={{fontSize:13,color:C.danger,marginTop:8,lineHeight:1.4,fontFeatureSettings:'"kern" 1, "cv11" 1',fontVariantNumeric:'normal'}}>{acct.err}</div>}
          {M==='email' && resteEmail > 0 && <div role="status" data-auth-attente={resteEmail} style={{fontSize:13,color:C.text,marginTop:8,lineHeight:1.4}}>{tr('cx.mail.delaiBouton')}</div>}
          <div style={{display:'flex',gap:9,marginTop:16}}>
            <Bouton variante="discret" onClick={close} style={{flex:1}}>{tr('rp29.annuler')}</Bouton>
            <Bouton variante="primaire" onClick={valider} occupe={!!acct.busy} disabled={(M!=='out' && !acct.val.trim()) || (M==='email' && resteEmail > 0)} title={M!=='out' && !acct.val.trim() ? tr(M==='email' ? 'uxr.acct.raisonEmail' : 'uxr.acct.raisonMdp') : undefined}
              style={{flex:2,opacity:((M!=='out'&&!acct.val.trim())||(M==='email'&&resteEmail>0))?0.5:1}}>
              {acct.busy ? (M==='out' ? tr('rp29.acct.deconnexion') : tr('rp29.acct.enregistrement')) : M==='out' ? tr('reglages.deconnexion.lib') : (M==='email' && resteEmail > 0) ? tr('rp29.acct.reessaieDans', { n: resteEmail }) : (M==='pw' && !acct.codeEnvoye) ? tr('reglages.mdp.recevoirCode') : tr('commun.enregistrer')}
            </Bouton>
          </div>
      </SheetShell>
    );
  };

  // ── DIX CATÉGORIES (15 nov., Julien : « pratique et compréhensible », « un meilleur visuel ») ──
  // Avant : trois onglets (Réglages · Mon compte · Abonnement), 73 rangées sur six écrans d'iPhone
  // dans le premier. Maintenant un premier écran COURT : la recherche, « Tout va bien ? » s'il y a
  // quelque chose à regarder, puis dix catégories rangées par ce qu'on vient faire
  // (src/parametres/categories.js). Téléphone : catégorie ⇒ ses rangées ⇒ le panneau. Ordinateur :
  // le sommaire à gauche, toutes les catégories à droite. Les rangées, leurs `id`, leurs `data-*`
  // et leurs panneaux ne changent pas : elles sont rangées ailleurs.
  // `ongletsCompte` reste le nom de « il y a un compte VRM » (le texte « Données et conditions » le lit).
  const ongletsCompte = MULTI_USER && !!AUTH.user;
  // La catégorie ouverte (téléphone) : null = le premier écran. Le retour de Stripe ouvre l'abonnement.
  const [cat, setCat] = React.useState(() => (RETOUR_ABONNEMENT || RETOUR_VUE === 'abonnement') ? 'compte' : RETOUR_VUE === 'compte' ? 'compte' : RETOUR_VUE === 'notifications' ? 'notifications' : null);   /* (6 déc.) l'abonnement est rentré dans « Mon compte » */   // (4 déc., A4) l'abonnement a sa catégorie
  const [catActive, setCatActive] = React.useState(null);
  React.useEffect(() => () => { RETOUR_ABONNEMENT = ''; RETOUR_VUE = ''; }, []);   // (29 déc.) le retour de Stripe est pris une fois
  // (23 déc., navigation « comme Boursorama ») Les réglages d'UN site (`site-<site>`) : ouverts par le « ⋯ » de son espace (la demande
  // `demandeReglagesSite`, lue au montage et sur `vrm:reglages-site`) ou par sa rangée du général.
  const [suggReglage, setSuggReglage] = useStateCle(SUGG_CLE, () => load(SUGG_CLE, null));
  const [sitesReglages, setSitesReglages] = React.useState(() => contexteOnglets().sites);
  React.useEffect(() => { const f = () => setSitesReglages(contexteOnglets().sites); window.addEventListener('vrm:onglets-contexte', f); return () => window.removeEventListener('vrm:onglets-contexte', f); }, []);
  // (29 déc., revue-parametres #48) L'état de la double vérification LU par son panneau (activée, retirée, un appareil de plus) :
  // la valeur de la rangée le suit tout de suite, plus la session du montage.
  const [mfaLu, setMfaLu] = React.useState(null);
  const surMfa = React.useCallback((etat, n) => setMfaLu((p) => (p && p.etat === etat && p.n === n ? p : { etat, n })), []);
  const [surligne, setSurligne] = React.useState(null);   // (17 nov., nouveau design) la rangée trouvée par la recherche, surlignée 2,4 s
  React.useEffect(() => {
    if (!surligne) return undefined;
    let el = null;
    const t1 = setTimeout(() => { try { el = document.querySelector(`[data-reglage-id="${surligne}"]`); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('v2-pm-surligne'); } } catch (_) {} }, 80);
    const t2 = setTimeout(() => { try { if (el) el.classList.remove('v2-pm-surligne'); } catch (_) {} setSurligne(null); }, 2600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [surligne]);   // la catégorie surlignée dans le sommaire (ordinateur)

  // ── LA DISPOSITION (16 octobre : « trop vibe-codé, surtout sur téléphone ») ─
  // Modèle : les Réglages d'iOS. Des groupes en listes à lignes ; un panneau
  // long n'est plus déplié dans une page interminable : sur TÉLÉPHONE il
  // s'ouvre dans un SOUS-ÉCRAN (chevron, puis « ‹ Réglages »). Sur ordinateur
  // la place ne manque pas : tout reste déplié, avec un sommaire collant.
  // ⚠️ Les panneaux restent MONTÉS même fermés (`hidden`) : chacun lit sa ligne
  //    au montage (`lireReglage`), et le bloc « N réglages n'ont pas pu être
  //    lus » (ReglagesPasLus) nomme ceux qui ont échoué — un panneau jamais
  //    monté ne lirait rien et ce bloc se tairait. Aucune règle de lecture ni
  //    d'écriture ne change : c'est le même composant, rangé ailleurs.
  const etroit = useEtroitReglages();
  // (12 déc., parametres-propres) « Mon historique » n'avait qu'une phrase (« Vinted : automatique ») tant qu'aucun
  // autre site n'est relié. Lecture scalaire (ids seulement) ; pas su (null) ⇒ la rangée reste, jamais cachée sur un doute.
  const [autresSitesHisto, setAutresSitesHisto] = React.useState(undefined);
  React.useEffect(() => { let mort = false; lireSitesPresents(lireTout).then((r) => { if (!mort) setAutresSitesHisto(r); }, () => { if (!mort) setAutresSitesHisto(null); }); return () => { mort = true; }; }, []);
  // (29 déc., reglages-vinted) PENDANT la lecture (undefined) la rangée attend : montrée puis retirée, elle disparaissait sous le doigt
  // (un toucher qui n'ouvrait rien, banc reglages-sites-ouvrent). Pas su (null) ⇒ elle reste, comme avant.
  const historiqueUtile = autresSitesHisto !== undefined && !(autresSitesHisto && !autresSitesHisto.leboncoin && !autresSitesHisto.vestiaire && !(autresSitesHisto.ebay || []).length);
  const ordiR = useOrdiReglages();          // (24 déc.) à l'ordinateur, « Onglets de la barre » modifie la tête de la COLONNE (sa barre de l'ordinateur)
  const sansSourisR = useSansSourisReglages(); // ni de « Raccourcis clavier » sur un écran sans souris (téléphone)
  const streamOn = useStream();
  const presentationOn = usePresentation();
  const rangementOnglets = useRangement();   // (14 déc.) Ranger les onglets par site · Tout ensemble
  const [nMuetsPush, setNMuetsPush] = React.useState(null);
  const capte = useReglageCapte();   // (14 nov., ext. 5.377)
  // (11 déc., lot decisions-expliquees) « Me dire ce que VRM décide » : allumé par défaut, seul SON « éteint » est rangé (SYNC_KEYS).
  const [decisionsOn, setDecisionsOn] = React.useState(() => reglageDecisions(load(CLE_REGLAGE_DECISIONS, null)).actif);
  // (21 déc., Julien : « on garde la fête du robot ») La fête d'une vente prouvée (src/ecrans/FeteVente.jsx) : allumée par défaut, synchronisée.
  const [feteOn, setFeteOn] = React.useState(() => feteActive(load(CLE_FETE_REGLAGE, null)));
  const basculerFete = () => { const n = !feteOn; save(CLE_FETE_REGLAGE, { actif: n }); setFeteOn(n); };
  const basculerDecisions = () => { const v = reglageDecisions(load(CLE_REGLAGE_DECISIONS, null)); const n = { actif: !decisionsOn, familles: v.familles }; save(CLE_REGLAGE_DECISIONS, n); setDecisionsOn(n.actif); };
  const [rechercheReglage, setRechercheReglage] = React.useState('');
  // (1er janv., v20-réglages) Le réglage trouvé s'ouvre ; « ‹ Paramètres » REVIENT À LA RECHERCHE (avant : au premier écran, le mot à
  // retaper pour essayer le résultat suivant). { q, id, sec } : le mot, le réglage touché, sa catégorie. Bancs parametres-guides, -refonte.
  const rechercheDavant = React.useRef(null);
  const reprendreRecherche = () => { const r = rechercheDavant.current; rechercheDavant.current = null; if (r && r.q) setRechercheReglage(r.q); };
  // (29 déc., revue compte) La liste filtrée suit la frappe en DIFFÉRÉ : le champ répond tout de suite, le gros rendu passe après.
  const rechercheDifferee = React.useDeferredValue(rechercheReglage);
  // (5 nov., chantier G, revue 2.24) Les e-mails ne sont plus un sous-écran d'ici : la demande
  // « ouvre mes adresses » (`DEMANDE_ADRESSES`) est servie par l'écran E-mails, onglet « Relier ma boîte ».
  const [sous, setSous] = React.useState(() => (RETOUR_ABONNEMENT || RETOUR_VUE === 'abonnement') && MULTI_USER && AUTH.user ? 'abonnement' : null);       // l'id du sous-écran ouvert
  // (6 nov.) « Signaler un problème » : la feuille (src/composants/SignalerProbleme.jsx).
  const [signaler, setSignaler] = React.useState(false);
  // (13 nov., lot 55) « Écrire au support » : la feuille (src/composants/EcrireSupport.jsx).
  const [support, setSupport] = React.useState(false);
  // (6 nov.) Les conseils (src/Conseils.jsx) : l'interrupteur et « Revoir », sur SA ligne.
  const [conseilsOn, basculerConseils, revoirLesConseils] = useReglageConseils({ lire: lireLigneAccompagnement, ecrire: ecrireLigneAccompagnement });
  // (16 nov., satisfaction-clients, point 4) « Mesure du démarrage » : allumée par défaut, coupable ; coupée ⇒ ce qui
  // était rangé est effacé (src/mesureDemarrage.js) et le serveur l'écarte aussi.
  const [mesureCoupee, setMesureCoupee] = useStateCle(CLE_MESURE_COUPEE, () => mesureCoupeeLue(load(CLE_MESURE_COUPEE, false)));
  const basculerMesure = () => {
    const coupe = !mesureCoupee;
    setMesureCoupee(coupe);
    save(CLE_MESURE_COUPEE, coupe, (ok) => { if (ok === false) { setMesureCoupee(!coupe); toast(tr('commun.pasPuEnregistrer')); return; } if (coupe) save(CLE_MESURE_DEMARRAGE, null); });
  };
  // (26 déc., refonte — Julien : « pas beaucoup de phrases ») Les phrases des réglages sont derrière le « ? » de la page : UN toucher les
  // montre toutes (les longues aussi, jamais rendues avant), un autre les range. Un ÉTAT (un élément, pas un texte) reste visible.
  const [aideOn, setAideOn] = React.useState(false);
  const racine = React.useRef(null);
  // (23 nov.) Ce que le TOUCHER a ouvert ici (catégorie, panneau) prend une entrée d'historique (le retour le referme) ; ce
  // qu'un lien a ouvert directement (Menu → « Langue », un conseil, la cloche) n'en prend pas : le retour ramène d'où l'on vient.
  const [pousse, setPousse] = React.useState({ cat: false, sous: false });
  // (15 déc., reprise-partout) La catégorie et la sous-page ouvertes reviennent après un rechargement (des noms de réglage, rien d'autre).
  // À l'ordinateur, le sommaire pose `catActive` (la catégorie montrée à droite) : c'est elle qu'on note, et elle revient
  // à sa place (le sommaire la marque, la colonne de droite y défile). Au téléphone, `cat` seule (la page ouverte).
  const catNotee = etroit ? cat : (catActive || cat);
  // (27 déc.) Le nuage arrive parfois APRÈS son premier toucher : la page d'avant le rechargement ne remplace jamais celle qu'il vient d'ouvrir.
  const aNavigue = React.useRef(false);
  useFeuilleEtat('reglages', catNotee ? { cat: String(catNotee), sous: sous ? String(sous) : '' } : null, (p) => {
    if (aNavigue.current) return true;
    setPousse({ cat: false, sous: false }); setCat(p.cat); setSous(p.sous || null);
    if (!etroit) { setCatActive(p.cat); setTimeout(() => { try { const el = document.getElementById(`parametres-${p.cat}`); if (el) el.scrollIntoView({ block: 'start' }); } catch (_) {} }, 200); }
    return true;
  });
  const ouvrirSous = (id, lien = false) => { aNavigue.current = true; setPousse((p) => ({ ...p, sous: !lien })); setSous(id); try { racine.current && racine.current.scrollIntoView({ block: 'start' }); } catch (_) {} };
  // La catégorie qui range une rangée : lue dans le rangement du DERNIER rendu (un réglage ajouté
  // ailleurs, rangé par le filet de son groupe d'avant, se trouve aussi).
  const rangementRef = React.useRef([]);
  // (24 déc.) Un réglage d'UN site (src/navigation/reglagesSites.js) n'est rendu que dans « Réglages <site> » : son lien (`?reglage=ebay`)
  // ouvre cette catégorie-là, jamais la catégorie générale qui le nomme encore sans le rendre (banc liens-ecrans n° 34).
  const categorieDeRangee = (id) => { const rg = rangementRef.current || []; if (estReglageDeSite(id)) { const s = rg.find((x) => x.site && x.ids.includes(id)); if (s) return s.id; } const c = rg.find((x) => x.ids.includes(id)); return c ? c.id : null; };
  // Aller à un réglage (lien profond, conseil, cloche) : sa catégorie, puis son panneau (ou sa rangée).
  const allerAuReglage = (brut) => { const id = rangeeDuLien(brut); const vue = categorieDeRangee(id) || (SOUS_PAGES_V4[id] ? SOUS_PAGES_V4[id].cat : null), place = vue ? null : categorieDe(id), c = vue || ((rangementRef.current || []).some((x) => x.id === place) ? place : null);   /* (1er janv. 2027, v22-ecrans) une rangée que CE vendeur n'a pas ici (clé du widget pas encore créée, pas testeur) : SA place s'ouvre, jamais la racine ; elle s'ouvre d'elle-même si elle arrive */ if (!vue && c) setCatActive(c);   /* (22 déc., admin-visible) une sous-page v4 (« Administration ») se rejoint aussi */ setPousse({ cat: false, sous: false }); setCat(c); if (c && String(c).startsWith('site-')) setCatActive(c); ouvrirSous(id, true); return id; };
  // (21 déc., parametres-clairs) « Voir mes connexions » (Aujourd'hui, premier lancement : src/connexions/Connexions.jsx) :
  // la catégorie demandée AVANT d'arriver ici (lue au montage), ou dite par un événement si Paramètres est déjà ouvert.
  React.useEffect(() => { const servir = () => { const c = window.__vrmCategorieDemandee; if (!c) return; window.__vrmCategorieDemandee = null; setPousse({ cat: false, sous: false }); setSous(null); setCat(c); setCatActive(c); };
    servir(); window.addEventListener('vrm:parametres-categorie', servir); return () => window.removeEventListener('vrm:parametres-categorie', servir); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const ouvrirCategorie = (c) => { aNavigue.current = true; setPousse({ cat: true, sous: false }); setSous(null); setCat(c); try { racine.current && racine.current.scrollIntoView({ block: 'start' }); } catch (_) {} };
  // (23 déc.) Les réglages d'un site : au téléphone, la page de sa catégorie ; à l'ordinateur, sa catégorie dans le volet de droite.
  // Les deux à la fois (comme `vrm:parametres-categorie`) : au premier rendu, la largeur n'est pas encore lue (`etroit` peut changer).
  // (29 déc., revue-parametres #14) La catégorie d'où l'on ouvre « Réglages <site> » (Plateformes) : le retour y ramène, plus à la racine.
  const catParentRef = React.useRef(null);
  const ouvrirReglagesSite = (site) => { if (!SITES_REGLAGES.includes(site) || plateformeCachee(site)) return; catParentRef.current = cat && !String(cat).startsWith('site-') ? cat : null; setPousse({ cat: true, sous: false }); setSous(null); setCat('site-' + site); setCatActive('site-' + site); };
  // Mes comptes et Organisation sont des écrans À PART (Paramètres se démonte) : la catégorie ouverte est notée au départ, et
  // reprise au retour (15 min au plus ; une seule fois).
  const quitterVers = (t) => { try { window.__vrmCategorieRetour = cat ? { cat, tab: t, at: Date.now() } : null; } catch (_) {} setTab(t); };
  React.useEffect(() => { let r = null; try { r = window.__vrmCategorieRetour; window.__vrmCategorieRetour = null; } catch (_) {} if (r && r.cat && Date.now() - r.at < 15 * 60e3) { setPousse({ cat: false, sous: false }); setSous(null); setCat(r.cat); setCatActive(r.cat); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const ouvrirSiteRef = React.useRef(ouvrirReglagesSite); ouvrirSiteRef.current = ouvrirReglagesSite;
  React.useEffect(() => {
    const f = () => { const s = demandeReglagesSite(true); if (s) ouvrirSiteRef.current(s); };
    f(); window.addEventListener(EVT_REGLAGES_SITE, f); return () => window.removeEventListener(EVT_REGLAGES_SITE, f);
  }, []);
  const fermerCategorie = () => { const c = cat; const parent = catParentRef.current; catParentRef.current = null;
    if (parent && String(c || '').startsWith('site-')) { setSous(null); setCat(parent); setCatActive(parent); setTimeout(() => { try { const l = racine.current && racine.current.querySelector(`[data-reglages-site-lien="${String(c).slice(5)}"]`); if (l) { l.scrollIntoView({ block: 'center' }); l.focus({ preventScroll: true }); } } catch (_) {} }, 0); return; }
    setCat(null); setSous(null); setTimeout(() => { try { const l = racine.current && racine.current.querySelector(`[data-categorie-ouvrir="${c}"]`); if (l) { l.scrollIntoView({ block: 'center' }); l.focus({ preventScroll: true }); } } catch (_) {} }, 0); };
  // Au téléphone : de retour sur le premier écran (bouton, glissé, geste système). À l'ordinateur : quand CE réglage se ferme (`fermerSous`) ;
  // une autre catégorie choisie au sommaire oublie la recherche.
  React.useEffect(() => { const r = rechercheDavant.current; if (!r) return; if (etroit) { if (!cat && !sous) reprendreRecherche(); } else if (!sous && catActive && catActive !== r.sec) rechercheDavant.current = null; /* eslint-disable-next-line */ }, [cat, sous, catActive, etroit]);
  // (31 oct., soir) Un lien vers l'ancien « eBay → Compte » (`?tab=plat_ebay&section=compte`)
  // ouvre le panneau « Comptes eBay » — une fois, puis la demande est consommée.
  // ⚠️ (24 déc., réglages par site) Le panneau « ebay » a quitté les panneaux du général (c'est un réglage de SITE, src/navigation/
  // reglagesSites.js) : `setSous('ebay')` n'ouvrait plus rien. On route vers « Réglages eBay » (site-ebay), où « Comptes eBay » est
  // rendu — comme le lien `?tab=settings&reglage=ebay` (allerAuReglage). Banc liens-ecrans n° 34 et navigation-tache F.
  React.useEffect(()=>{ if(ouvrir==='ebay'&&ebayCompte){ allerAuReglage('ebay'); if(onOuvert) onOuvert(); } /* eslint-disable-next-line */ },[ouvrir,!!ebayCompte]);
  // (6 nov.) Un conseil ouvre un panneau (« Voir comment ») : `DEMANDE_REGLAGE_SOUS`.
  React.useEffect(()=>{ const servir=()=>{ const id=DEMANDE_REGLAGE_SOUS.id; if(!id) return; DEMANDE_REGLAGE_SOUS.id=null; /* (15 nov.) la catégorie du réglage d'abord (src/parametres/categories.js), puis son panneau. */ const r=allerAuReglage(id); setTimeout(()=>{ try{ const el=document.querySelector(`[data-sous-ouvrir="${r}"]`)||document.querySelector(`[data-sous-panneau="${r}"]`); if(el&&el.getClientRects().length) el.scrollIntoView({block:'center'}); }catch(_){} },60); }; servir(); window.addEventListener('vrm:reglage-sous',servir); return ()=>window.removeEventListener('vrm:reglage-sous',servir); /* eslint-disable-next-line */ },[]);
  // (6 nov.) La notification « problème signalé » ouvre la liste (propriétaire seul).
  React.useEffect(()=>{ if(DEMANDE_SIGNALEMENTS.on&&proprioInst){ DEMANDE_SIGNALEMENTS.on=false; setCat('aide'); setSous('signalements'); setTimeout(()=>{ try{ const el=document.getElementById('reglages-aide'); if(el) el.scrollIntoView({block:'start'}); }catch(_){} },50); } },[proprioInst]);
  const versPlateforme=(p)=>{ if(p==='plat_ebay'&&ebayCompte){ setCat('plateformes'); ouvrirSous('ebay'); return; } if(onPlateforme) onPlateforme(p); };
  // (9 déc., v4) Un panneau rangé dans une sous-page (« Double vérification » dans « Connexion et sécurité ») revient à elle.
  const fermerSous = () => { const id = ouvert ? ouvert.id : sous; const parent = estReglageDeSite(id) ? null : PARENT_V4[id];   /* (29 déc.) une rangée de site revient à « Réglages <site> », jamais à son ancienne page v4 */ if (!etroit && rechercheDavant.current && rechercheDavant.current.id === id) reprendreRecherche(); if (parent && parent in SOUS_PAGES_V4 || parent === 'toutvabien') { setSous(parent); setTimeout(() => { try { const l = racine.current && racine.current.querySelector(`[data-sous-ouvrir="${id}"]`); if (l && l.getClientRects().length) { l.scrollIntoView({ block: 'center' }); l.focus({preventScroll:true}); } } catch (_) {} }, 0); return; } setSous(null); setTimeout(() => { try { const l = racine.current && racine.current.querySelector(`[data-sous-ouvrir="${id}"]`); if (l) { l.scrollIntoView({ block: 'center' }); l.focus({preventScroll:true}); } } catch (_) {} }, 0); };
  // Les anciennes « vues » (onglets) ⇒ la catégorie Mon compte, l'abonnement, ou le premier écran.
  const setVue = (v) => { if (v === 'abonnement') { setCat('compte'); setSous('abonnement'); } else if (v === 'compte') { setCat('compte'); setSous(null); } else { setCat(null); setSous(null); } };
  // (8 nov.) La ligne de l'abonnement de la coque (J-3, J-1) ouvre cet onglet.
  React.useEffect(() => { const f = () => { setCat('compte'); setSous('abonnement'); }; window.addEventListener('vrm:voir-abonnement', f); return () => window.removeEventListener('vrm:voir-abonnement', f); }, []);


  // ── Les valeurs dites à droite des lignes : lues dans LEUR réglage, jamais
  //    recalculées (§11). Relues à chaque rendu (fermer un sous-écran en est un).
  const valNumeros = (() => { const p = prefixeNumeros(); return p ? tr('rg17.num.serie', { p }) : tr('rg17.num.chiffres'); })();
  const lireMethodeBrute = () => ({ numeroEcrit: load(CLE_QUI, null), prefixe: load(CLE_PREFIXE, ''), etiquetage: load(CLE_ETIQUETAGE, null), modele: load('vrm_modele_numeros', null), depart: load('vrm_etiquetage_depart', null) });
  const valEtiquetage = (() => { const m = methodeDe(lireMethodeBrute()); return tr(m.qui === 'moi' ? 'etq.resume.moi' : m.serie === 'lettre' ? 'etq.resume.lettre' : 'etq.resume.chiffres', { l: m.lettre }); })();
  // Les écritures de la méthode : la lettre passe par la copie locale (lue tout de suite par les champs N°, comme
  // NumerosSetting) ; chaque clé prévient ceux qui l'écoutent. Une clé hors CLES_METHODE n'est JAMAIS écrite.
  const ecrireMethode = (ecritures) => Promise.all((ecritures || []).filter((w) => CLES_METHODE.includes(w.cle)).map((w) => new Promise((res) => {
    if (w.cle === CLE_PREFIXE && !ecrireCopieLocale(CLE_PREFIXE, w.valeur)) { res(false); return; }
    save(w.cle, w.valeur, (ok) => res(ok !== false));
    try { window.dispatchEvent(new Event(w.cle === CLE_PREFIXE ? 'vrm-prefixe' : w.cle === CLE_QUI ? 'vrm-numero-ecrit' : 'vrm-etiquetage')); } catch (_) {}
  }))).then((r) => { const ok = r.every(Boolean); if (ok) toast(tr('etq.enregistre')); return ok; });
  const valRegime = (() => { const r = regimeFiscal(); const x = r && regimesFiscaux().find((g) => g[0] === r); return x ? x[1] : tr('rt.reg.aChoisir'); })();
  const valZoom = (() => { const z = readZoom(); const t = etroit && Number(z) < 1 ? '1' : z; return (zooms().find(([v]) => v === t) || [, tr('rp29.zoom.normal')])[1]; })();
  const derniereSauvegarde = (() => { const t = Number(load('vinted_last_backup', 0)) || 0; const days = t ? Math.floor((Date.now() - t) / 86400000) : null; return { t, days, old: days === null || days >= 30 }; })();
  // (17 déc., securite-serveur, S3-2) La clé du widget peut se RENOUVELER (avant : jamais) : l'ancienne adresse cesse
  // aussitôt (le serveur re-compare la clé à celle de `main`), il recolle la nouvelle dans Scriptable.
  const [tokWidget, setTokWidget] = useStateCle('vrm_widget_token', () => load('vrm_widget_token', ''));   // (1er janv., v20) la clé créée APRÈS l'ouverture de l'écran : la rangée apparaît
  const [confWidget, setConfWidget] = useState(false);
  const nouvelleCleWidget = () => {
    try {
      const a = new Uint8Array(24); crypto.getRandomValues(a);
      const t = btoa(String.fromCharCode(...a)).replace(/[+/=]/g, '').slice(0, 28);
      save('vrm_widget_token', t); setTokWidget(t); setConfWidget(false); toast(tr('reglages.widget.nouvelleFaite'));
    } catch (_) { toast(tr('td.creationImpossibleAppareil'), 'error'); }
  };
  // (6 nov.) Le jeton des SMS Mondial Relay : relu dans le stockage (le nuage le remplit au chargement).
  const [jetonSms, setJetonSms] = useState(() => load('vrm_sms_token', ''));
  const [feuilleAdresseVrm, setFeuilleAdresseVrm] = useState(false);
  const [feuilleVentesEmail, setFeuilleVentesEmail] = useState(false);
  const urlWidget = tokWidget ? `https://vrm.center/api/widget?k=${tokWidget}` : '';

  // ── Les morceaux de rendu (des FONCTIONS appelées, pas des composants : un
  //    composant défini ici serait recréé à chaque rendu, et ce qu'il contient
  //    — un panneau en cours de saisie — remonterait à neuf).
  const chevron = <svg className="vrm-set-chev" width="9" height="15" viewBox="0 0 9 15" fill="none" stroke={C.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1.5 1.5 6 6-6 6"/></svg>;
  const ligne = (it) => {
    if (it.type === 'el') return <React.Fragment key={it.id}>{it.el}</React.Fragment>;
    // (20 déc., equipe-bientot) Une rangée « Bientôt » : visible, inerte (ni bouton, ni chevron, ni panneau), un badge discret.
    if (it.bientot) return (
      <div key={it.id} className="vrm-set-ligne" data-reglage-id={it.id} data-bientot={it.id} aria-disabled="true" {...(it.data || {})} style={{ cursor: 'default' }}>
        {it.ic && <span style={{ opacity: .55, display: 'inline-flex' }}><IconeReglage name={it.ic}/></span>}
        <span className="vrm-set-lib"><b style={{ color: C.muted }}>{it.lib}</b></span>
        <span className="vrm-set-val" data-bientot-badge="" aria-label={tr('equipe.bientot.aria')} style={{ fontSize: 12, fontWeight: 600, color: C.muted, border: `1px solid ${C.border}`, borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>{tr('equipe.bientot.badge')}</span>
      </div>
    );
    const ouvre = it.type === 'panneau';
    const corps = (<>
      {it.ic && <IconeReglage name={it.ic}/>}
      <span className="vrm-set-lib">
        <b style={{color: it.ton === 'danger' ? C.danger : C.text}}>{it.lib}</b>
        {/* (6 nov., onglets D) « Chaque réglage dit en une phrase ce qu'il fait » (demande du 6 nov.,
            qui remplace la critique #1.4 du 3 nov.) : la phrase revient, UNE ligne grise, courte ;
            une alerte (un élément) garde sa couleur. */}
        {/* (9 déc., maquettes v4 25 à 45 : aucune phrase sous le nom) seule une phrase d'ÉTAT (un élément, pas un texte) reste */}
        {/* (21 déc., parametres-clairs — Julien : « on comprend pas trop ») La phrase courte REVIENT sous chaque nom (une ligne grise). */}
        {/* (21 déc., parametres-clairs) une ligne courte (≤ 8 mots) se montre partout ; une longue reste cachée comme avant
            (lue par la recherche, pas à l'écran) ; une sous-ligne d'ÉTAT (un élément) toujours. */}
        {it.desc && (aideOn || typeof it.desc !== 'string' || it.descCourte || it.desc.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length <= 8) && <small className="vrm-set-desc" data-reglage-phrase={typeof it.desc === 'string' ? 'courte' : 'alerte'} style={{color:C.muted}}>{it.desc}</small>}
      </span>
      {it.val != null && it.val !== '' && <span className="vrm-set-val" style={{color:C.muted}}>{it.val}</span>}
      {it.type === 'switch' && (it.on === null ? <InterrupteurVRM element="bouton" actif={null} disabled label={it.lib} className="vrm-switch" {...(it.data || {})}/> : <Interrupteur on={it.on} label={it.lib} onClick={it.onClick} {...(it.data || {})}/>)}
      {(ouvre || it.type === 'nav') && chevron}
    </>);
    if (it.type === 'switch') return <div key={it.id} className="vrm-set-ligne" data-reglage-id={it.id}>{corps}</div>;
    if (it.type === 'info') return <div key={it.id} className="vrm-set-ligne" data-reglage-id={it.id} data-reglage-info="" {...(it.data || {})}>{corps}</div>;
    return (
      <button key={it.id} type="button" className="vrm-set-ligne" data-reglage-id={it.id}
        onClick={ouvre ? () => ouvrirSous(it.id) : it.onClick}
        {...(ouvre ? { 'data-sous-ouvrir': it.id, 'aria-haspopup': 'true' } : {})} {...(it.data || {})}>
        {corps}
      </button>
    );
  };
  // (16 déc., parametres-propres) `groupes` : le panneau EST déjà des groupes (Groupe/Rangee) ⇒ posés sur la page, comme
  // Aide — jamais une carte autour (carte dans la carte, double marge, rangées rétrécies).
  const contenuPanneau = (it, avecTete) => it.groupes
    ? <div className="vrm-set-groupes" data-panneau-groupes="">{it.el}</div>
    : it.nu
    ? (<div className="vrm-set-carte" style={{background:C.card,border:`1px solid ${C.border}`}}>
        {avecTete && <div className="vrm-set-carte-tete"><IconeReglage name={it.ic}/><b style={{color:C.text}}>{it.lib}</b></div>}
        {it.el}
      </div>)
    : <div className="vrm-set-panneau">{it.el}</div>;
  const liste = (items) => items.length ? (
    <div className="vrm-set-liste" style={{background:C.card,border:`1px solid ${C.border}`}}>{items.map(ligne)}</div>
  ) : null;
  const groupe = (g) => {
    if (!g || !g.items.some(Boolean)) return null;
    const items = g.items.filter(Boolean);
    // Téléphone : tout en lignes. Ordinateur : les lignes, puis les panneaux dépliés.
    // Un groupe « brut » (l'onglet Abonnement) se rend tel quel, sans liste.
    let corps;
    if (g.brut) corps = items.map((it) => <React.Fragment key={it.id}>{it.el}</React.Fragment>);
    else corps = liste(items);

    const section = (
      <section key={g.id} id={`reglages-${g.id}`} className="vrm-set-groupe" data-groupe-reglages={g.id}>
        {g.titre && <h3 className="vrm-set-titre" style={{color:C.muted}}>{g.titre}</h3>}
        {corps}
        {g.pied && <div className="vrm-set-pied" style={{color:C.muted}}>{g.pied}</div>}
      </section>
    );
    // (14 nov., refonte visible) LES OPTIONS AVANCÉES REPLIÉES : un groupe `avance` (Sécurité et sauvegarde)
    // se range derrière UNE rangée « Réglages avancés › » ; une recherche qui y trouve un réglage le montre
    // déplié. Les panneaux restent montés (plus bas, `panneaux`) : rien ne cesse de lire sa ligne.
    if (g.avance && !rechercheDifferee.trim()) return (
      <details key={g.id} className="vrm-pf-set-avances" data-reglages-avances={g.id}>
        <summary className="vrm-set-ligne vrm-pf-set-avances-ligne"><IconeReglage name="gear"/><span className="vrm-set-lib"><b style={{color:C.text}}>{tr('plateformes.reglages.avances')}</b><small className="vrm-set-desc" style={{color:C.muted}}>{g.titre}</small></span><svg className="vrm-set-chev" width="9" height="15" viewBox="0 0 9 15" fill="none" stroke={C.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1.5 1.5 6 6-6 6"/></svg></summary>
        {section}
      </details>
    );
    return section;
  };

  // ── TES DONNÉES ET LES CONDITIONS
  const donnees = (
    <div style={{fontSize:13,color:C.muted,lineHeight:1.55}}>
      <b style={{color:C.text}}>{tr('reglages.donnees.exporter')}</b>{tr('commun.deuxPoints')}{tr(ongletsCompte ? 'reglages.donnees.exporterOu.reglages' : 'reglages.donnees.exporterOu.dessous')}{AUTH.user ? <> · <b style={{color:C.text}}>{tr('reglages.donnees.supprimer')}</b>{tr('commun.deuxPoints')}{tr('reglages.donnees.supprimerOu')}</> : null}. {tr('reglages.donnees.droits')} <a href="/legal/confidentialite.html" target="_blank" rel="noopener" style={{color:C.accentTexte}}>{tr('reglages.donnees.confidentialite')}</a>.
      <LigneContact/>
      <div style={{display:'flex',flexWrap:'wrap',gap:'4px 16px',marginTop:10}}>
        {DOCS_LEGAUX.map(([h,t]) => <a key={h} href={h} target="_blank" rel="noopener" style={{color:C.accentTexte,fontWeight:400,textDecoration:'none',minHeight:44,minWidth:44,display:'inline-flex',alignItems:'center'}}>{t}</a>)}
      </div>
    </div>
  );

  // Boutons communs au widget et à l'installation de l'application.
  // ── WIDGET IPHONE — l'adresse contient ta clé personnelle. Avant, cette
  //    adresse était publique : n'importe qui pouvait lire ton chiffre
  //    d'affaires en la connaissant. Recopie la nouvelle dans Scriptable.
  const widget = urlWidget ? (
    <div>
      <div style={{fontSize:13,color:C.muted,marginBottom:10,lineHeight:1.45}}>
        {tr('reglages.widget.cle')}
      </div>
      <div style={{fontSize:12,fontFamily:'ui-monospace,SFMono-Regular,Menlo,monospace',color:C.text,background:C.bg,
        border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',wordBreak:'break-all',lineHeight:1.5,marginBottom:12}}>{urlWidget}</div>
      <Bouton variante="primaire" icone="copy" onClick={()=>{ try{navigator.clipboard.writeText(urlWidget); toast(tr('reglages.widget.copiee'));}catch(_){ toast(tr('commun.copieImpossible'),'error'); } }}>
        {tr('reglages.widget.copier')}
      </Bouton>
      {!confWidget ? (
        <Bouton variante="discret" icone="sync" data-widget-nouvelle="" onClick={()=>setConfWidget(true)}>{tr('reglages.widget.nouvelle')}</Bouton>
      ) : (
        <div role="alertdialog" aria-label={tr('reglages.widget.nouvelle')} data-widget-confirme="" style={{marginTop:10}}>
          <div style={{fontSize:13,color:C.muted,marginBottom:8,lineHeight:1.45}}>{tr('reglages.widget.nouvelleAvert')}</div>
          <Bouton variante="danger" data-widget-confirmer="" onClick={nouvelleCleWidget}>{tr('reglages.widget.nouvelle')}</Bouton>
          <Bouton variante="discret" onClick={()=>setConfWidget(false)}>{tr('oa.annuler')}</Bouton>
        </div>
      )}
    </div>
  ) : null;

  // ── LES GROUPES ────────────────────────────────────────────────────────────
  // Réglages de l'APP.
  const profilV = useProfilVendeur();
  const ordreSitesR = useOrdreSites();   // (17 déc.) « Ordre des sites » : automatique ou à la main
  const paysR = usePaysFiscal();   // (22 déc., international-22dec) le pays où il déclare
  const [parcoursPro, setParcoursPro] = useState(false);   // (30 déc., lancement) la feuille « Vinted Pro » (Argent et factures)
  // (9 nov.) L'objectif du mois, dit à droite de sa ligne (Réglages → Affichage).
  const [objectifR] = useObjectifMois();
  const valObjectif = objectifR ? (objectifR.type !== 'ventes' ? tr(objectifR.type === 'benefice' ? 'reglages.objectif.benefice' : 'reglages.objectif.vendu', { montant: monnaie(objectifR.valeur, 'EUR', { maximumFractionDigits: 0 }) }) : tr('reglages.objectif.ventes', { n: objectifR.valeur })) : tr('commun.aucun');
  const GROUPES_REGLAGES = [
    // (1er nov.) Le groupe portait « Comptes Vinted » mais rangeait aussi eBay, les
    // emails et la sécurité : son titre dit maintenant ce qu'il contient, et
    // « Import des emails Vinted » vient à côté de « Réception des emails »
    // (il était dans Comptabilité, loin de l'autre réglage des emails).
    // (6 nov.) PARAMÈTRES PAR INTENTION — Julien : « tout doit être simplifié, on doit être
    // beaucoup plus accompagné ». Les groupes disent ce qu'on vient faire (Mes comptes, Mes
    // e-mails, Notifications, Mon abonnement, Sécurité et sauvegarde, Aide), et chaque ligne
    // dit en UNE phrase ce que fait le réglage. Les `id` et les attributs `data-*` ne bougent
    // pas (bancs, recherche) ; seuls les titres, l'ordre et les phrases changent.
    { id:'comptes', titre:tr('reglages.groupe.comptes'), items:[
      // (17 déc., brancher-sites) « Mes sites » EN TÊTE : chaque site, son état, SON geste — le même endroit que le Menu, les premiers pas et les écrans vides.
      { id:'messites', type:'nav', ic:'sites', lib:tr('ms.titre'), desc:tr('ms.pp'), data:{ 'data-reglage-mes-sites':'', 'data-ms-entree':'reglages' }, onClick:()=>setTab('messites') },
      // (8 nov.) « Tout va bien ? » EN HAUT : chaque compte relu ou bloqué, chaque appareil et sa version (src/ToutVaBien.jsx).
      { id:'toutvabien', type:'panneau', ic:'heart', lib:tr('reglages.toutvabien.lib'), desc:tr('reglages.toutvabien.desc'), data:{ 'data-reglage-toutvabien':'' }, el:<><ARegler onglet="sante" Icon={Icon}/><ToutVaBien onComptes={()=>setTab('vintedaccounts')}/><VeilleJournee/></> },
      // (11 nov., lot sante-donnees) Tout ce qui cloche dans tes données, le plus grave d'abord, un bouton par ligne (src/SanteDonnees.jsx).
      { id:'sante', type:'panneau', ic:'check', lib:tr('reglages.sante.lib'), desc:tr('reglages.sante.desc'), data:{ 'data-reglage-sante':'' }, el:<SanteDonnees/> },
      // (11 nov., lot sante-comptes) Chaque compte Vinted : en forme / à surveiller, LA raison et LE geste, chaque point lisible (src/SanteComptes.jsx).
      { id:'santecomptes', type:'panneau', ic:'star', lib:tr('reglages.santecomptes.lib'), desc:tr('reglages.santecomptes.desc'), data:{ 'data-reglage-santecomptes':'' }, el:<SanteComptes variante="reglages" comptes={comptes||[]}/> },
      // (22 nov., ext. 5.436) « Mes comptes » : chaque compte et ton ordinateur, les gestes à distance (src/aDistance/).
      // (24 nov.) « Connexions de l'extension » : chaque navigateur (version, vu quand, ce qu'il lit, son problème) et chaque compte (src/connexions/).
      { id:'connexionsext', type:'nav', ic:'relier', lib:tr('cnx.reglages.lib'), desc:tr('cnx.reglages.desc'), data:{ 'data-reglage-connexions-ext':'' }, onClick:()=>setTab('connexions') },
      { id:'adistance', type:'nav', ic:'ordi', lib:tr('nav.adistance'), desc:tr('adist.reglages.desc'), data:{ 'data-reglage-adistance':'' }, onClick:()=>setTab('adistance') },
      { id:'liens', type:'nav', ic:'link', lib:tr('v4.pm.l.mes-comptes'), desc:tr('reglages.liens.desc'), onClick:()=>quitterVers('vintedaccounts') },   // (1er déc., brancher-vrm) « Comptes liés » fondu dans « Mes comptes » ; (12 déc., une-verite) `adist.titre` = « À distance » : la rangée prend le nom de « Mes comptes »
      { id:'connexions', type:'panneau', ic:'pulse', lib:tr('reglages.connexions.lib'), desc:tr('reglages.connexions.desc'), titreInterne:true, el:<ConnexionsSetting key={AUTH.user?.id||'sans-session'} comptes={comptes||[]} onComptes={()=>setTab('vintedaccounts')} onPlateforme={versPlateforme}/> },
      // (11 nov., lot import-depart) Tout l'historique Vinted (ventes, achats), lu par l'extension ; « Tout récupérer » pour le compte de l'onglet.
      historiqueUtile && { id:'historique', type:'panneau', ic:'box', lib:tr('reglages.historique.lib'), desc:tr('reglages.historique.desc'), data:{ 'data-reglage-historique':'' }, el:<><HistoriqueVinted comptes={comptes||[]} variante="reglages"/><HistoriqueSites/></> },
      // (10 nov., lot O) Tous ses comptes en vacances puis rouverts, compte par compte, sur SON clic (src/ModeVacances.jsx).
      // (11 nov., lot securite-vinted) Julien : « faire comme Vintex, pour ne pas se faire bannir » — une phrase par compte, ses réglages, « Tout arrêter » (src/SecuriteComptes.jsx).
      { id:'securite-comptes', type:'panneau', ic:'sleep', lib:tr('reglages.securite.lib'), desc:tr('reglages.securite.desc'), data:{ 'data-reglage-securite-comptes':'' }, el:<SecuriteComptes comptes={comptes||[]}/> },
      { id:'vacances', type:'panneau', ic:'sun', lib:tr('reglages.vacances.lib'), desc:tr('reglages.vacances.desc'), data:{ 'data-reglage-vacances':'' }, el:<div data-vacances-panneau="" style={{ padding: '8px 0' }}><React.Suspense fallback={null}><VacancesPartout comptes={comptes||[]}/></React.Suspense></div> },   // (9 déc., lot mode-vacances) tous les sites en un geste, le retour en un geste
      // (12 nov., ext. 5.370) La discrétion : plafond par jour, vérification demandée par Vinted, freins des 7 jours (src/Discretion.jsx).
      // (23 déc., ext. 5.779 `exclumembre`) Les membres Vinted exclus sur SON toucher (aucun automatisme vers eux), leur portée, « Réintégrer ».
      { id:'membresexclus', type:'panneau', ic:'minus', lib:tr('excl.titre'), desc:tr('excl.reglages.desc'), data:{ 'data-reglage-membres-exclus':'' }, el:<React.Suspense fallback={null}><MembresExclusParesseux headers={() => (AUTH.session && AUTH.session.access_token ? { Authorization: `Bearer ${AUTH.session.access_token}` } : {})} nomDe={(c) => { const a = (comptes||[]).find((x) => String(x && x.vinted_user_id) === String(c)); return (a && a.login) || c; }}/></React.Suspense> },
      { id:'discretion', type:'panneau', ic:'pin', lib:tr('reglages.discretion.lib'), desc:tr('reglages.discretion.desc'), data:{ 'data-reglage-discretion':'' }, el:<PanneauDiscretion uids={(comptes||[]).map((a) => String((a && a.vinted_user_id) || '')).filter(Boolean)} nomCompte={(u) => { const a = (comptes||[]).find((x) => String(x && x.vinted_user_id) === String(u)); return (a && (a.label || a.login)) || null; }}/> },
      // (12 nov., sécurité des comptes) Un zip par compte Vinted, fait dans le navigateur, envoyé nulle part (src/CopieAnnonces.jsx).
      { id:'copieannonces', type:'panneau', ic:'save', lib:tr('reglages.copieannonces.lib'), desc:tr('reglages.copieannonces.desc'), data:{ 'data-reglage-copieannonces':'' }, el:<CopieAnnonces comptes={comptes||[]}/> },
      // (31 oct., soir) L'ancien « eBay → Compte » : connexion et comptes eBay reliés.
      ebayCompte && { id:'ebay', type:'panneau', ic:'shop', lib:tr('reglages.ebay.lib'), desc:tr('reglages.ebay.desc'), el:ebayCompte },
      // (23 déc., navigation « comme Boursorama ») Les RÉPONSES SUGGÉRÉES, un interrupteur PAR SITE (Julien : « l'agent IA seulement sur les
      // messages eBay et pas sur Vinted ») — la clé et le défaut d'avant (src/messages/suggestionsSites.js : Vinted allumé, eBay éteint).
      // Rangées des réglages de leur site (src/navigation/reglagesSites.js) : jamais rendues dans le général.
      ...['vinted', 'ebay'].map((site) => { const on = pucesAffichees(suggReglage, site); return { id:'suggestions-' + site, type:'switch', ic:'messages', lib:tr('esp.r.sugg.lib'), desc:tr(on ? 'esp.r.sugg.on' : 'esp.r.sugg.off'), on,
        onClick:() => { const r = poserSuggestions(suggReglage, { site, allume: !on }); setSuggReglage(r); save(SUGG_CLE, r); }, data:{ 'data-reglage-suggestions': site, 'data-reglage-on': on ? 'on' : 'off' } }; }),
      // Le lien du général vers les réglages de chaque site PROUVÉ (« Réglages Vinted ›, Réglages eBay › »).
      ...sitesNiveau1(sitesReglages).filter((site) => !plateformeCachee(site)).map((site) => ({ id:'reglages-' + site, type:'nav', ic:'reglagesSite', lib:tr('esp.p.reglages.' + site), desc:tr('esp.r.lien.desc'), onClick:() => ouvrirReglagesSite(site), data:{ 'data-reglages-site-lien': site } })),
      // (20 nov. soir) Les rangées par plateforme ont quitté la barre de gauche : les recherches et alertes eBay s'ouvrent d'ici.
      // (28 nov., lot ebay-automatismes) eBay › Automatismes : chacun éteint par défaut, réglé par compte eBay.
      // (4 déc., A4) Les automatismes de l'extension (Vinted, Leboncoin, Vestiaire) : UNE rangée de la catégorie « Automatismes et
      // offres », qui ouvre le panneau de l'extension (décision du 20 nov.) — avant, une rangée à part sous la liste.
      // (13 déc., constat 29) Sur un appareil qui ne peut pas recevoir d'extension (iPhone, Android, tactile) et où aucune ne
      // répond : la rangée DIT où ça se règle, sans chevron ni geste (avant : un chevron qui n'ouvrait qu'un bandeau).
      // (14 déc., intégration) UNE rangée, UNE icône : la rangée « nav » ; sur un appareil sans extension, la même devient « info »
      // (phrase et attributs de constat 29, sans geste).
      // (21 déc., parametres-clairs) L'ÉCRAN des automatismes (src/automatisations/, `?tab=automatisations`) : la première rangée de la
      // page « Automatismes » — avant, on ne le trouvait que dans la barre de l'ordinateur. Il ouvre l'écran, rien d'autre.
      { id:'automatismes-ecran', type:'nav', ic:'curseurs', lib:tr('pmc.l.automatismes-ecran'), desc:tr('pmc.d.automatismes-ecran'), onClick:()=>setTab('automatisations'), data:{ 'data-reglage-automatismes-ecran':'' } },
      // (29 déc., reglages-vinted — Julien : « ça marche pas quand je clique ») Au téléphone la rangée « info » grisait au toucher
      // sans rien ouvrir, et son nom et son nombre se coupaient (« Automatisations … », « 2 automatisations ac… »). Sans extension
      // qui répond ICI (téléphone, ou ordinateur sans elle : le panneau aurait été refusé), la rangée OUVRE l'écran des automatisations de l'app (`?tab=automatisations` : l'état de chaque automatisme,
      // ses interrupteurs, recopiés dans la ligne que l'extension lit) ; le nombre d'automatisations actives passe SOUS le nom.
      ((r) => (!vmrExtPresent()
        ? { ...r, lib:tr('actionsExt.autoRangeeIci'), onClick:()=>setTab('automatisations'), data:{ 'data-auto-actives': ((n) => (n == null ? 'pas-su' : String(n)))(automatismesAllumes(load, bleamDeReglages)), 'data-auto-ici': 'ecran', 'data-auto-ecran-ouvrir': '' } }
        : r))({ id:'automatisations-ext', type:'nav', ic:'automatique', lib:tr('actionsExt.autoRangee'), desc:((n) => <span data-auto-nombre={n === null ? '' : String(n)}>{n === null ? tr('pmc.d.automatismes-ecran') : tr('actionsExt.autoActives', { n })}</span>)(automatismesAllumes(load, bleamDeReglages)), onClick:()=>ouvrirPanneau({ site: 'vinted', page: 'automatisations' }), data:{ 'data-auto-ouvrir':'', 'data-vrm-panneau':'automatisations', 'data-auto-actives': ((n) => (n == null ? 'pas-su' : String(n)))(automatismesAllumes(load, bleamDeReglages)) } }),
      ebayCompte && { id:'ebay-automatismes', type:'nav', ic:'eclair', lib:tr('eauto.titre'), desc:tr('eauto.reglages.desc'), val: ((a) => (a === true ? tr('v4.pm.v.actifs') : a === false ? tr('v4.pm.v.eteints') : null))(load('vrm_ebay_auto_actif', null)), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:ebay-automatismes')); } catch (_) {} }, data:{ 'data-reglage-ebay-automatismes':'' } },
      // (9 déc., lot ebay-reglages-vente) Retours, acheteurs à risque, enchères, vente à l'étranger : src/ebay/ReglagesVenteEbay.jsx.
      ebayCompte && { id:'ebay-vente', type:'nav', ic:'trier', lib:tr('evente.titre'), desc:tr('evente.reglages.desc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:ebay-vente')); } catch (_) {} }, data:{ 'data-reglage-ebay-vente':'' } },
      // (22 déc. soir, lot ebay-fini) eBay › Étiquettes (achat sur SON réglage, éteint par défaut : src/ebay/EtiquettesEbay.jsx) et
      // « Paramètres du compte » : identité, paiements, mot de passe n'ont aucune route officielle — la rangée ouvre LA page d'eBay.
      ebayCompte && { id:'ebay-etiquettes', type:'nav', ic:'etiquetteColis', lib:tr('efi.etq.titre'), desc:tr('efi.etq.lib'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:ebay-etiquettes')); } catch (_) {} }, data:{ 'data-reglage-ebay-etiquettes':'' } },
      ebayCompte && { id:'ebay-compte-ebay', type:'nav', ic:'sortir', lib:tr('efi.cpt.lib'), desc:tr('efi.cpt.sous'), onClick:()=>{ try { window.open('https://www.ebay.fr/mye/myebay/settings', '_blank', 'noopener'); } catch (_) {} }, data:{ 'data-reglage-ebay-compte':'' } },
      ebayCompte && { id:'ebay-recherches', type:'nav', ic:'jumelles', lib:tr('ebay.recherches.titre'), desc:'', onClick:()=>{ try { window.dispatchEvent(new Event('vrm:ebay-recherches')); } catch (_) {} }, data:{ 'data-reglage-ebay-recherches':'' } },
    ]},
    { id:'emails-reglages', titre:tr('reglages.groupe.emails-reglages'), items:[
      // (5 nov., chantier G, revue 2.24) UN seul écran « E-mails » : l'ancien sous-écran est devenu
      // l'onglet « Relier ma boîte » de l'écran E-mails ; Paramètres y MÈNE (plus de second écran ici).
      { id:'adresses', type:'nav', ic:'mail', lib:L.emails, desc:tr('reglages.adresses.desc'), onClick:()=>{ ouvrirEmailsRelier('reception'); setTab('emails'); }, data:{ 'data-reglage-emails':'', 'data-sous-ouvrir':'adresses' } },   // l'attribut d'avant reste : « Paramètres → E-mails » se touche au même endroit
      // (10 nov., lot AQ — demande 6 de Julien) SON adresse VRM, créée par le serveur à la première
      // ouverture (`email-rattacher?mode=adresse-unique`) : une ligne, la feuille fait le reste.
      { id:'adresse-vrm', type:'nav', ic:'send', lib:tr('reglages.adresse-vrm.lib'), desc:tr('reglages.adresse-vrm.desc'), onClick:()=>setFeuilleAdresseVrm(true), data:{ 'data-reglage-adresse-vrm':'' } },
      { id:'ventes-email', type:'nav', ic:'mailSuivre', lib:tr('gve.titre'), desc:tr('gve.desc'), onClick:()=>setFeuilleVentesEmail(true), data:{ 'data-reglage-ventes-email':'' } },
      // (6 nov.) Les colis en casier que Mondial Relay n'annonce que par SMS : jeton + pas-à-pas Raccourcis.
      // (10 nov., Julien : « mets ça avec les e-mails ») Rangé dans « Mes e-mails », sous le transfert des e-mails.
      { id:'sms-colis', type:'panneau', nu:true, ic:'truck', lib:tr('reglages.sms-colis.lib'), desc:tr('reglages.sms-colis.desc'), val: etatJetonSms(jetonSms) === 'actif' ? tr('reglages.sms.actif') : etatJetonSms(jetonSms) === 'coupe' ? tr('reglages.sms.coupe') : tr('reglages.sms.aActiver'), data:{ 'data-reglage-sms':etatJetonSms(jetonSms) },
        el:<SmsColisSetting jeton={jetonSms} onJeton={(v)=>{ save('vrm_sms_token', v); setJetonSms(v); }} toast={toast}/> },
      proprioInst && { id:'import', type:'panneau', nu:true, ic:'calendar', lib:tr('reglages.import.lib'), desc:tr('reglages.import.desc'), el:<EmailStartSetting key={AUTH.user?.id||'sans-session'} nu/> },
    ]},
    { id:'notifications', titre:tr('reglages.groupe.notifications'), items:[
      // (20 déc., Julien : « qu'on voit les messages qu'on va recevoir ») L'écran « Tes notifications » : chaque type, son aperçu
      // d'écran verrouillé, son interrupteur, « Tester » (src/notifications/ChoixNotifs.jsx).
      { id:'choix-notifs', type:'nav', ic:'apercuNotif', lib:tr('notifChoix.reglage.lib'), desc:tr('notifChoix.reglage.desc'), onClick:()=>ouvrirChoixNotifs('reglages'), data:{ 'data-reglage-choix-notifs':'' } },
      { id:'push', type:'panneau', ic:'bell2', lib:tr('reglages.push.lib'), titreInterne:true,
        desc: nMuetsPush > 0 ? <span style={{color:C.warn,fontWeight:600}}>{tr('reglages.push.muets', { n: nMuetsPush })}</span> : tr('reglages.push.desc'),
        el:<><PushSetting/><div style={{height:12}}/><PushPrefsSetting comptes={comptes} onMuets={setNMuetsPush}/>
          {/* (14 déc., simplifier-reglages) Les quatre réglages des e-mails dans UNE carte (plus quatre cadres empilés). */}
          <CarteMails/></> },
      // (11 nov.) « Me le rappeler » : les rappels qu'il a posés sur un article, une vente, un achat (api/_lib/rappels-perso.js).
      // (14 déc., simplifier-reglages) « Notifications envoyées » : une rangée avec chevron, comme Rappels et Agenda (plus un bouton seul).
      { id:'centre-notifs', type:'nav', ic:'clocheListe', lib:tr('v4.pm.np.envoyees'), desc:tr('v4.pm.np.envoyeesDesc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:centre-notifs')); } catch (_) {} }, data:{ 'data-np-voir-centre':'' } },
      { id:'rappels', type:'panneau', ic:'clock', lib:tr('reglages.rappels.lib'), desc:tr('reglages.rappels.desc'), data:{ 'data-reglage-rappels':'' }, el:<RappelsSetting/> },
      // Alertes locales (l'ancien bouton 🔔 du haut) : bandeau + notification
      // quand l'app est OUVERTE (ventes comptabilisées, factures reçues).
      // (10 nov., lot H) Les échéances LUES dans le calendrier du téléphone (lien .ics secret).
      AUTH.user && { id:'agenda', type:'panneau', ic:'target', lib:tr('reglages.agenda.lib'), desc:tr('reglages.agenda.desc'), data:{ 'data-reglage-agenda':'' }, el:<AgendaEcheances enTete={enTeteSession} toast={toast} confirmer={askConfirm}/> },
      // (24 déc., lot comptes-confiance) Être prévenu des pannes de vrm.center/statut, par e-mail (opt-in, désinscription en un clic).
      AUTH.user && { id:'statut-abo', type:'switch', ic:'clocheSonne', lib:tr('cc.statut.lib'),
        desc: aboStatut.abo === null ? tr('cc.statut.pasSu') : tr('cc.statut.desc'),
        on: typeof aboStatut.abo === 'boolean' ? aboStatut.abo : null, onClick: aboStatut.basculer,   // pas su ⇒ l'interrupteur au milieu, jamais « éteint »
        data:{ 'data-reglage-statut-abo': aboStatut.abo === true ? 'on' : aboStatut.abo === false ? 'off' : aboStatut.abo === null ? 'pas-su' : 'lecture' } },
      { id:'alertes', type:'switch', ic:'alert', lib:tr('reglages.alertes.lib'), desc:tr('reglages.alertes.desc'), on:!!notifEnabled, onClick:onToggleNotif, data:{ 'data-reglage-alertes': notifEnabled ? 'on' : 'off' } },
      // (14 nov., ext. 5.377) « L'extension a capté » : le petit message sur le site et ici — le même réglage que la carte du logo.
      // (11 déc., lot decisions-expliquees) « VRM a décidé » : la feuille qui dit chaque décision automatique, une fois.
      { id:'decisions', type:'switch', ic:'porteVoix', lib:tr('dec.reglage.lib'), desc:tr('dec.reglage.desc'), on:decisionsOn, onClick:basculerDecisions, data:{ 'data-reglage-decisions': decisionsOn ? 'on' : 'off' } },
      { id:'capte', type:'switch', ic:'camera', lib:tr('capte.reglage.lib'), desc:capte.connu ? tr('capte.reglage.desc') : tr('capte.reglage.pasSu'), on:capte.on, onClick:capte.basculer, data:{ 'data-reglage-capte': capte.on ? 'on' : 'off' } },
    ]},
    // (15 nov.) « Mon abonnement » n'est plus un onglet ni un renvoi : c'est un panneau de « Mon compte »
    // (GROUPES_COMPTE, `abonnement`), le même composant qu'avant (§11).
    MULTI_USER && { id:'stock', titre:tr('reglages.groupe.stock'), items:[
      // (19 nov., lot stock-etiquetage) « Méthode d'étiquetage » : qui numérote, la forme des PROCHAINS N°, l'étiquette.
      // Les seules clés écrites : CLES_METHODE (src/etiquetage/methode.js) — aucun numéro, aucun pool.
      { id:'etiquetage', type:'panneau', groupes:true, ic:'cintre', lib:tr('etq.lib'), desc:tr('etq.desc'), val:valEtiquetage, data:{ 'data-reglage-etiquetage':'' },
        el:<EtiquetageReglage lire={lireMethodeBrute} archive={archiveNumeros()} ecrire={ecrireMethode} onNumeros={()=>{ DEMANDE_REGLAGE_SOUS.id='numeros'; try{ window.dispatchEvent(new Event('vrm:reglage-sous')); }catch(_){} }}/> },
      { id:'numeros', type:'panneau', nu:true, ic:'tag', lib:tr('reglages.numeros.lib'), desc:tr('reglages.numeros.desc.articles'), val:valNumeros, el:<>{fonctionFermeeIci('numerosVrm') ? <ProposerOffre raison="numeros"/> : null}<NumerosSetting nu onStock={()=>setTab('garage')} onAnnonces={()=>setTab('cat_annonces')}/></> },
      // (16 nov., lot partage-aidant) Un lien en lecture seule pour un aidant sans compte : où est chaque N°, jamais un prix.
      { id:'aidant', type:'panneau', nu:true, ic:'compte', lib:tr('aidant.reglage.lib'), desc:tr('aidant.reglage.desc'), data:{ 'data-reglage-aidant':'' }, el:<PartageAidantSetting/> },
      // (28 déc., lot v18-mcp) « Brancher Claude » : l'adresse du connecteur, les gestes dans Claude, SES connexions (couper).
      { id:'claude', type:'panneau', nu:true, ic:'prise', lib:tr('claude.reglage.lib'), desc:tr('claude.reglage.desc'), data:{ 'data-reglage-claude':'' }, el:<BrancherClaude appel={appelClaude} Bouton={Bouton}/> },
      // ⛔ Réponse automatique aux messages Vinted retirée (16 oct., sa décision).
      // ⛔ Détourage des photos retiré des Paramètres (17 oct., sa décision) :
      //    il n'existe plus que pour Vestiaire Collective, qui l'exige, sans réglage.
    // (5 nov., chantier H — revue 2.31) « Organisation » n'est plus une ligne de la
    // liste (inutilisée, 29 oct.) : l'écran reste joignable par SON LIEN, sous le
    // groupe — jamais perdu (`?tab=organisation` aussi).
    ], pied: <button type="button" className="vrm-lien-action vrm-set-lien" data-reglage-organisation="" onClick={()=>setTab('organisation')}>{tr('ecran.organisation')}<Icon name="chevron" size={13}/></button>},
    // (3 nov.) Les textes types insérés en un tap dans une description.
    { id:'annonces-reglages', titre:tr('reglages.groupe.annonces-reglages'), items:[
      ProtegerPrixR && { id:'proteger-prix', type:'panneau', nu:true, ic:'prixGarde', lib:tr('pmc.l.protegerPrix'), desc:tr('pmc.d.protegerPrix'), data:{ 'data-reglage-proteger-prix':'' },
        el:<React.Suspense fallback={null}><ProtegerPrixR sansTitre load={load} save={(k, v) => { ecrireCopieLocale(k, v); save(k, v); }} onPoserMini={() => ouvrirCompleterMini({ sujet: 'mini' })}/></React.Suspense> },
      // (4 déc., chantier F1) « Offres acceptées seules » : UN écran, un interrupteur par site et par compte, éteints par défaut.
      { id:'offres-auto-sites', type:'panneau', nu:true, ic:'offreAuto',   /* (6 déc.) 'prixmarche' n'est pas dans ICON_PATHS : rien n'était dessiné */ lib:tr('oas.lib'), desc:tr('oas.desc'), data:{ 'data-reglage-offres-auto':'' },
        el:<React.Suspense fallback={null}><OffresAutoUnEcran load={load} save={(k, v) => { ecrireCopieLocale(k, v); save(k, v); }} confirm={askConfirm} headers={enTeteSession} toast={toast}
          useComptes={useComptesAutresSites} extOk={extSait('offresautosites') === 'ok' ? true : extSait('offresautosites') === 'absente' ? null : false}/></React.Suspense> },
      { id:'publier-reglages', type:'panneau', ic:'plus', lib:tr('pubr.lib'), desc:tr('pubr.desc'), data:{ 'data-reglage-publier':'' }, el:<PublierReglagesSetting comptes={comptes||[]}/> },
      { id:'modeles', type:'panneau', nu:true, ic:'gabarit', lib:tr('reglages.modeles.lib'), desc:tr('reglages.modeles.desc'), val:String(lireModelesRanges().length || ''), data:{ 'data-reglage-modeles':'' }, el:<ModelesSetting/> },
    ]},
    { id:'impression', titre:tr('reglages.groupe.impression'), items:[
      { id:'imprimante', type:'panneau', nu:true, ic:'printer', lib:tr('reglages.imprimante.lib'), desc:tr('reglages.imprimante.desc'), val: formatRetenu(load('vrm_imprimante', null)) == null ? tr('etq.val.aChoisir') : nomFormatImpression(imprimanteChoisie(), reglageImpression(load(CLE_IMPRESSION, null))), el:<ImprimanteSetting nu/> },
    ]},
    { id:'compta', titre:tr('reglages.groupe.compta'), items:[
      // (1er nov.) À droite, le statut CHOISI (lu dans `vinted_regime`, jamais deviné) :
      // « À choisir » tant qu'il ne l'a pas posé — avant, il fallait ouvrir pour savoir.
      { id:'regime', type:'panneau', nu:true, ic:'receipt', lib:L.statut, desc:tr('reglages.regime.desc'), val:valRegime, data:{ 'data-reglage-regime': regimeFiscal() || 'aucun' }, el:<RegimeSetting nu/> },
      // Julien, 1er oct. : « les ventes masquées, je veux que ce soit dans les
      // paramètres, pas sous Factures ». L'écran reste monté, joignable ici.
      // (1er nov.) Depuis le 29 oct. une VENTE ne se masque plus : la ligne disait
      // encore « Ventes et achats masqués » pour un écran qui ne liste que des achats.
      { id:'masques', type:'nav', ic:'eyeOff', lib:tr('reglages.masques.lib'), desc:tr('reglages.masques.desc'), onClick:()=>setTab('masques'), data:{ 'data-reglage-masques':'' } },
      // (31 oct., soir) La porte « Compléter les prix d'achat » revient ici (retirée par la
      // refonte du 31 oct.) : même destination — Annonces · Vinted, saisie en série ouverte.
      { id:'prixachat', type:'nav', ic:'cash', lib:tr('reglages.prixachat.lib'), desc:tr('reglages.prixachat.desc'), onClick:()=>{DEMANDE_SAISIE_PRIX.ouvrir();} },

    ]},
    { id:'affichage', titre:tr('reglages.groupe.affichage'), items:[
      // (9 nov.) « Ma configuration » EN TÊTE du groupe : la configuration de départ, plein écran,
      // rejouable (src/ConfigurationDepart.jsx) — tes choix pré-sélectionnés, rien n'est écrasé.
      { id:'configuration', type:'action', ic:'gear', lib:tr('reglages.configuration.lib'), desc:tr('reglages.configuration.desc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:configuration')); } catch (_) {} }, data:{ 'data-reglage-configuration':'' } },
      { id:'mes-plateformes', type:'panneau', nu:true, ic:'grid', lib:tr('parametres.plateformesAffichees.lib'), desc:tr('reglages.mes-plateformes.desc'), el:<PlateformesSetting/> },
      // (8 nov.) Simple / Complet et « Je vends » (src/profilVendeur.js).
      { id:'affichage-mode', type:'panneau', nu:true, ic:'eye', lib:tr('reglages.affichage-mode.lib'), desc:tr('reglages.affichage-mode.desc'), val: profilV.mode === 'simple' ? tr('reglages.affichage.simple') : tr('reglages.affichage.complet'), data:{ 'data-reglage-affichage': profilV.mode }, el:<AffichageSetting/> },
      // (9 nov., Julien) L'objectif du mois : un montant de VENDU à viser (vide par défaut). La barre fine de
      // Ma journée (et de chaque carte qui la montre) lit CE réglage (`vrm_objectif_mois`, synchronisé).
      // (11 nov., lot journee-perso) Ma journée : montrer, cacher, ranger ses cartes (src/journeePerso.js) — synchronisé.
      // (9 déc., onglets-au-choix) Les onglets de la barre du bas (téléphone) et l'ordre de la colonne (ordinateur) : la feuille « Modifier ».
      // (24 déc., coordinateur : « Modifier la barre » joignable depuis les Réglages à l'ordinateur) Téléphone : la barre du bas ; ordinateur :
      // la tête de la colonne — la même feuille, SA barre de CET appareil (App.jsx `appareilBarre`, téléphone et ordinateur séparés).
      { id:'onglets-barre', type:'action', ic:'ongletsBas', lib:tr('onglets.reglage.lib'), desc:tr(ordiR ? 'onglets.reglage.descOrdi' : 'onglets.reglage.desc'), onClick:()=>{ try { window.dispatchEvent(new CustomEvent('vrm:barre-modifier', { detail: { barre: 'n1' } }));   /* (24 déc.) « Modifier la barre » du niveau 1 (src/navigation/espaces.js) */ } catch (_) {} }, data:{ 'data-onglets-modifier-ouvrir':'reglages' } },
      { id:'ma-journee', type:'panneau', nu:false,   /* (15 déc., zéro défaut) ses listes sont déjà des cartes : sans carte autour, le nom tient sur une ligne */ ic:'soleilLevant', lib:tr('reglages.ma-journee.lib'), desc:tr('reglages.ma-journee.desc'), data:{ 'data-reglage-journee-perso':'' }, el:<JourneePersoSetting/> },
      // (17 déc., accueil-perso) L'ordre des sites d'Aujourd'hui : automatique (là où il vend le plus, 90 jours) ou à la main (src/accueilSites.js).
      { id:'ordre-sites', type:'panneau', nu:false, ic:'plateformes', lib:tr('ordreSites.lib'), desc:tr('ordreSites.desc'), val: ordreSitesR.source === 'choix' ? tr('ordreSites.main') : tr('ordreSites.auto'), data:{ 'data-reglage-ordre-sites': ordreSitesR.source === 'choix' ? 'main' : 'auto' }, el:<OrdreSitesSetting/> },
      { id:'objectif-mois', type:'panneau', nu:true, ic:'chart', lib:tr('reglages.objectif-mois.lib'), desc:tr('reglages.objectif-mois.desc'), val: valObjectif, data:{ 'data-reglage-objectif': objectifR ? objectifR.type : 'aucun' }, el:<ObjectifMoisSetting/> },
      // (11 nov., lot traduction) La langue de VRM (src/i18n/) : Français · English · Español · Italiano · Deutsch.
      // (18 déc., décision de Julien — B6) Français seul au lancement : Paramètres → Langue caché (`choixLangueOuvert`).
      ...(choixLangueOuvert() ? [{ id:'langue', type:'panneau', nu:true, ic:'langue', lib:tr('reglages.langue.lib'), desc:tr('reglages.langue.desc'), val: NOMS_LANGUES[langueCourante()] || '', data:{ 'data-reglage-langue': langueCourante() }, el:<LangueSetting/> }] : []),
      // (22 déc., international-22dec) Le pays où il déclare (src/pays.js) : toujours visible (la langue, elle, reste cachée).
      { id:'pays', type:'panneau', nu:true, ic:'carte', lib:tr('pays.lib'), desc:tr('pays.desc'), val: nomPays(paysR, localeCourante()), data:{ 'data-reglage-pays': paysR }, el:<PaysSetting actuel={paysR} range={paysLu(load(CLE_PAYS, null))} poser={(v) => { save(CLE_PAYS, v); return true; }}/> },
      { id:'je-vends', type:'panneau', nu:true, ic:'bag', lib:tr('reglages.je-vends.lib'), desc:tr('reglages.je-vends.desc'), val: (() => { const n = nomsCategories(profilV.categories || [], lireReglageJeVends(load(CLE_JE_VENDS, null)).autre); return n.length ? (n.length > 2 ? `${n.slice(0, 2).join(', ')}…` : n.join(', ')) : (profilV.vend === 'sneakers' ? 'Sneakers' : 'Autre'); })(), data:{ 'data-reglage-vends': profilV.vend || 'autre' }, el:<JeVendsSetting/> },
      // (14 déc., Julien : « l'utilisateur choisit de trier les onglets par app ou non ») Ranger par site (la rangée des sites en haut
      // de chaque onglet, choix retenu par écran) · Tout ensemble (aucune rangée, tout montré). Aucune donnée touchée (src/filtrePlateforme.js).
      { id:'onglets-par-site', type:'switch', ic:'colonnes', lib:tr('fsc.rangement.lib'), desc:tr(rangementOnglets === 'site' ? 'fsc.rangement.site' : 'fsc.rangement.ensemble'), on: rangementOnglets === 'site', onClick:()=>poserRangement(rangementOnglets === 'site' ? 'ensemble' : 'site'), data:{ 'data-reglage-onglets-site': rangementOnglets } },
      { id:'sombre', type:'switch', ic:'moon', lib:tr('reglages.sombre.lib'), desc: apparence === 'auto' ? tr('reglages.sombre.descAuto') : apparence === 'soir' ? tr('reglages.sombre.descSoir') : tr('reglages.sombre.desc'), on:!!dark, onClick:toggleDark, data:{ 'data-reglage-sombre': dark ? 'on' : 'off' } },
      // (8 nov., « beauté ») L'apparence : Clair · Sombre · Automatique (le système) · Le soir (19 h–7 h).
      // L'interrupteur ci-dessus reste le choix explicite (il quitte Automatique / Le soir).
      onApparence && { id:'apparence', type:'panneau', ic:'contraste',   /* (21 nov.) pas « nu » : la liste native porte sa carte (pas de carte dans une carte) */ lib:tr('reglages.apparence.lib'), desc:tr('reglages.apparence.desc'), val: APPARENCES.includes(apparence) ? libelleApparence(apparence) : '', data:{ 'data-reglage-apparence': apparence || '' }, el:<ApparenceSetting valeur={apparence} onChoisir={onApparence}/> },
      // (15 nov.) LA TAILLE DU TEXTE (src/tailleTexte.js) : quatre tailles, toute l'app grandit avec (le mécanisme du
      // texte en grand de l'appareil, src/grandTexte.js) — rien ne déborde. Propre à CET appareil.
      { id:'taille-texte', type:'panneau', nu:true, ic:'texte', lib:tr('reglages.tailleTexte.lib'), desc:tr('reglages.tailleTexte.desc'), val: tr('reglages.tailleTexte.' + lireTailleTexte()), data:{ 'data-reglage-taille-texte': lireTailleTexte() }, el:<TailleTexteSetting/> },
      // (5 nov.) Le mode stream PROGRAMMÉ : son sous-écran (catégories, mots, aperçu).
      // (5 nov., chantier H) L'interrupteur DANS la liste (le même état que « Stream » en
      // haut : un réglage), et son programme dans un sous-écran à son nom — le titre
      // « Mode stream » n'est plus écrit deux fois dans le sous-écran.
      // (23 nov., Julien présente VRM) Le mode présentation (src/modeStream.js) : programme fixe, propre à l'appareil.
      { id:'fete-ventes', type:'switch', ic:'fete', lib:tr('fete.reglage.lib'), desc:tr('fete.reglage.desc'), on:feteOn, onClick:basculerFete, data:{ 'data-reglage-fete': feteOn ? 'on' : 'off' } },
      { id:'presentation', type:'switch', ic:'presentation', lib:tr('presentation.lib'), desc:tr('presentation.desc'), on:!!presentationOn, onClick:()=>poserPresentation(!presentationOn), data:{ 'data-reglage-presentation': presentationOn ? 'on' : 'off' } },
      { id:'stream-on', type:'switch', ic:'stream', lib:tr('reglages.stream-on.lib'), desc:tr('reglages.stream-on.desc'), on:!!streamOn, onClick:()=>poserStream(!streamOn), data:{ 'data-reglage-stream-on': streamOn ? 'on' : 'off' } },
      { id:'stream', type:'panneau', nu:true, ic:'filter', lib:tr('reglages.stream.lib'), desc:tr('reglages.stream.desc'), data:{ 'data-reglage-stream': streamOn ? 'on' : 'off' }, el:<ReglagesStream/> },
      // (15 nov.) Au téléphone, « Taille du texte » (ci-dessus) remplace ce réglage : il ne reste que s'il porte une valeur à défaire.
      (!etroit || readZoom() !== '1') && { id:'zoom', type:'panneau', nu:true, ic:'agrandir', lib:tr('reglages.zoom.lib'), desc:tr('reglages.zoom.desc'), val:valZoom, el:<ZoomSetting nu/> },
      urlWidget && { id:'widget', type:'panneau', nu:true, ic:'device', lib:tr('reglages.widget.lib'), desc:tr('reglages.widget.desc'), el:widget },
      // (10 nov., lot AH) Deux raccourcis iPhone par liens profonds (src/raccourcisSiri.js) : une PWA ne déclare pas d'intention Siri.
      { id:'raccourcis-siri', type:'panneau', nu:true, ic:'mic', lib:tr('reglages.raccourcis-siri.lib'), desc:tr('reglages.raccourcis-siri.desc'), data:{ 'data-reglage-raccourcis':'' }, el:<RaccourcisSiri toast={toast}/> },
      // (10 nov., lot P) Les raccourcis clavier (src/raccourcisClavier.js) : la même feuille que « ? ».
      !(sansSourisR && etroit) && { id:'raccourcis-clavier', type:'action', ic:'clavier', lib:tr('reglages.raccourcis-clavier.lib'), desc:tr('reglages.raccourcis-clavier.desc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:raccourcis-clavier')); } catch (_) {} }, data:{ 'data-reglage-raccourcis-clavier':'' } },
    ]},
    { id:'sauvegarde', avance:true, titre:tr('reglages.groupe.sauvegarde'), items:[
      // (23 déc., Julien : « un mode gratuit, 9,99, 19,99 et 24,99 … on est que sur mon compte administrateur ») « Voir comme » : propriétaire seul (le serveur refuse tout autre compte).
      proprioInst && { id:'voir-comme', type:'panneau', nu:true, ic:'scanEye', lib:tr('vc.titre'), desc:tr('vc.desc'), data:{ 'data-reglage-voir-comme':'' }, el:<ChoixVoirComme ecran="reglages"/> },
      { id:'securite', type:'panneau', paresseux:true, ic:'shield', lib:tr('parametres.securiteDonnees.lib'), desc:tr('parametres.securiteDonnees.desc'), data:{ 'data-reglage-securite-donnees':'' }, el:<SecuriteSetting/> },
      // (30 déc.) « Tout télécharger » (un JSON qui se réimporte) et sa restauration, sans jamais remplacer ce qui est ici.
      { id:'tout-telecharger', type:'action', ic:'telecharger', lib:tr('purge.telecharger'), desc:tr('purge.pourquoi'), onClick:telechargerToutReglages, data:{ 'data-tout-telecharger-reglage':'' } },
      { id:'restaurer-tout', type:'action', ic:'restaurer', lib:tr('purge.restaurer.lib'), desc:tr('purge.restaurer.desc'), onClick:restaurerToutTelecharger, data:{ 'data-restaurer-tout':'' } },
      { id:'donnees', type:'action', ic:'doc', lib:tr('reglages.donnees.lib'), desc:tr('reglages.donnees.desc'), onClick:exporterMesDonnees, data:{ 'data-exporter-donnees':'' } },
      // (22 déc., concurrents-vinted) « Ouvrir dans Google Sheets » : un CSV par feuille, prêt à importer, à côté de l'export.
      { id:'sheets', type:'panneau', ic:'tableur', lib:tr('sheets.lib'), desc:tr('sheets.desc'), data:{ 'data-reglage-sheets':'' }, el:<ExportSheets/> },
      // (11 nov.) Il arrive d'un tableur ou d'un autre logiciel : son stock (N°, emplacement, prix d'achat) et ses ventes passées.
      { id:'importer', type:'panneau', nu:true, ic:'copy', lib:tr('reglages.importer.lib'), desc:tr('reglages.importer.desc'), data:{ 'data-reglage-importer':'' }, el:<ImporterSetting/> },
      // (23 déc., idée 7 de « Les 8 ») Venir de Vintex ou Bleam : messages types, prix mini PAR IDENTIFIANT d'annonce, rythme — aperçu avant d'écrire (src/venirDe/).
      { id:'venir-de', type:'panneau', nu:true, ic:'entrer', lib:tr('vdi.lib'), desc:tr('vdi.desc'), data:{ 'data-reglage-venir-de':'' }, el:<React.Suspense fallback={null}><VenirDe comptes={comptes||[]} dep={DEP_VENIR_DE}/></React.Suspense> },
      { id:'export', type:'action', ic:'archive', lib:tr('reglages.export.lib'), desc:tr('reglages.export.desc'), onClick:onExport, data:{ 'data-reglage-sauvegarde':'' } },
      // (11 nov.) Revenir en arrière : des points posés tout seuls (avant une action en série, un
      // import, chaque jour) ou une sauvegarde complète ⇒ aperçu précis ⇒ choisir quoi ⇒ confirmer (src/restauration.js).
      { id:'revenir', type:'panneau', nu:true, ic:'undo', lib:tr('reglages.revenir.lib'), desc:tr('reglages.revenir.desc'), data:{ 'data-reglage-revenir':'' }, el:<RevenirEnArriere/> },
      // (10 nov., lot Y) Ce qu'il a supprimé DANS VRM, restaurable 30 jours (src/corbeille.js).
      { id:'corbeille', type:'panneau', nu:true, ic:'trash', lib:tr('reglages.corbeille.lib'), desc:tr('reglages.corbeille.desc'), val:String(lireListeCorbeille().length || ''), data:{ 'data-reglage-corbeille':'' }, el:<CorbeilleSetting/> },
      { id:'restaurer', type:'action', ic:'restore', lib:tr('reglages.restaurer.lib'), desc:tr('reglages.restaurer.desc'), onClick:onImport },
    ], pied: (
      <span data-derniere-sauvegarde={derniereSauvegarde.old ? 'ancienne' : 'recente'} style={{color: derniereSauvegarde.old ? C.warn : C.muted, fontWeight: derniereSauvegarde.old ? 600 : 400}}>
        {derniereSauvegarde.t ? tr('reglages.sauvegarde.derniere', { quand: derniereSauvegarde.days===0 ? tr('commun.aujourdhui') : derniereSauvegarde.days===1 ? tr('commun.hier') : tr('commun.ilYaJours', { n: derniereSauvegarde.days }) }) + (derniereSauvegarde.old ? tr('reglages.sauvegarde.aRefaire') : '') : tr('reglages.sauvegarde.jamais')}
      </span>
    )},
    // (14 nov., lots 118, 119, 120, 127, 130) Confort et sécurité : un groupe à lui, chaque geste dans son panneau.
    {id:'confort',titre:tr('confort.groupe'),items:[
      { id:'code-local', type:'panneau', nu:true, ic:'pave', lib:tr('confort.code.lib'), desc:tr('confort.code.desc'), data:{ 'data-reglage-code-local':'' }, el:<ReglageCodeLocal toast={toast}/> },
      { id:'connexion-qr', type:'panneau', nu:true, ic:'qr', lib:tr('confort.qr.lib'), desc:tr('confort.qr.desc'), data:{ 'data-reglage-connexion-qr':'' }, el:<ol className="pr-etapes">{tr('confort.qr.mode').split('. ').map((x) => x.replace(/\.$/, '')).map((x) => <li key={x}>{x}</li>)}</ol> },
      AUTH.user && { id:'lien-aide', type:'panneau', nu:true, ic:'users', lib:tr('confort.aide.lib'), desc:tr('confort.aide.desc'), data:{ 'data-reglage-lien-aide':'' }, el:<ReglageLienAide uid={AUTH.user.id} entetes={enTeteSession} toast={toast} Photo={PhotoVinted}/> },
      { id:'atelier', type:'action', ic:'image', lib:tr('confort.atelier.lib'), desc:tr('confort.atelier.desc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:atelier')); } catch (_) {} }, data:{ 'data-reglage-atelier':'' } },
      { id:'carte-merci', type:'panneau', nu:true, ic:'cadeau', lib:tr('confort.merci.lib'), desc:tr('confort.merci.desc'), data:{ 'data-reglage-carte-merci':'' }, el:<ReglageCarteMerci lire={()=>load(CLE_CARTE_MERCI, {})} ecrire={(v)=>save(CLE_CARTE_MERCI, v)} telecharger={telechargerFichier}/> },
      // (22 déc., ia-cinq-idees) Julien : « mets tout le temps le plus petit » — puis « sauf si la personne n'a pas envie… mais ça fait
      // énormément de questions » : UN réglage, posé une fois (synchronisé, `vrm_format_colis`), aucune question par annonce.
      { id:'format-colis', type:'panneau', nu:true, ic:'colisTaille', lib:tr('ia5.fc.lib'), desc:tr('ia5.fc.desc'), data:{ 'data-reglage-format-colis':'' }, el:<ReglageFormatColis lire={()=>load(CLE_FORMAT_COLIS, null)} ecrire={(v)=>save(CLE_FORMAT_COLIS, v)}/> },
    ]},
    {id:'aide',titre:tr('reglages.groupe.aide'),items:[
      // (20 nov.) « Bien démarrer » : le parcours de 5 minutes (src/parcoursNouveau/Demarrage.jsx), rouvert à son sommaire.
      { id:'bien-demarrer', type:'action', ic:'drapeau', lib:tr('dm.reglage.lib'), desc:<OuJenSuisParcours/>, descCourte:true, onClick:()=>{ try { window.dispatchEvent(new CustomEvent('vrm:parcours-nouveau', { detail: 'sommaire' })); } catch (_) {} }, data:{ 'data-reglage-bien-demarrer':'' } },
      // (23 déc., idée 8 de « Les 8 ») L'aide de l'extension, hors ligne, avec recherche ; la même que le panneau (src/aideExtension/).
      { id:'aide-extension', type:'panneau', nu:true, ic:'livre', lib:tr('aidext.lib'), desc:tr('aidext.desc'), data:{ 'data-reglage-aide-extension':'' }, el:<React.Suspense fallback={null}><AideExtension/></React.Suspense> },
      // (8 nov.) Un geste : extension (présente, version, connectée à CE compte), comptes, boîte e-mail, dernière relecture — et ce qui manque.
      { id:'verifier', type:'panneau', nu:true, ic:'scan', lib:tr('reglages.verifier.lib'), desc:tr('reglages.verifier.desc'), data:{ 'data-reglage-verifier':'' }, el:<VerifierInstallationApp comptes={comptes} onNav={setTab} seule/> },
      // (2 nov.) La visite en bulles, rejouée sur son clic (src/VisiteBulles.jsx).
      { id:'visite', type:'action', ic:'play', lib:tr('reglages.visite.lib'), desc:tr('reglages.visite.desc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:visite')); } catch (_) {} }, data:{ 'data-reglage-visite':'' } },
      // (14 nov., accueil, le reste) La visite des écrans, les mots expliqués, le conseil du jour (par compte),
      // et — au propriétaire seul — le lien de l'appel de bienvenue des comptes Pro (src/accueilReste/).
      { id:'aides-accueil', type:'panneau', nu:true, ic:'spark', lib:tr('pp.aidesAccueil.lib'), desc:tr('reglages.aidesAccueil.desc'), data:{ 'data-reglage-aides-accueil':'' }, el:<ReglagesAidesAccueil proprietaire={proprioInst === true}/> },
      // (14 nov., accueil des nouveaux) Rejouer le bilan en une minute et le premier colis accompagné.
      { id:'bilan-minute', type:'action', ic:'revoir', lib:tr('nouveaux.reglage.bilan.lib'), desc:tr('nouveaux.reglage.bilan.desc'), onClick:()=>{ try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=journee' })); setTimeout(() => window.dispatchEvent(new Event('vrm:bilan-minute')), 50); } catch (_) {} }, data:{ 'data-reglage-bilan':'' } },
      // (22 déc.) Les guides « la première fois » (src/guides/) : la liste des vus vidée — chacun revient UNE fois, au moment du geste.
      { id:'guides-revoir', type:'action', ic:'guidePointe', lib:tr('gpf.revoir.lib'), desc:tr('gpf.revoir.desc'), onClick:()=>{ try { save(CLE_GUIDES, revoirGuides(load(CLE_GUIDES, null))); toast(tr('gpf.revoir.fait')); } catch (_) { toast(tr('commun.pasPuEnregistrer')); } }, data:{ 'data-reglage-guides-revoir':'' } },
      { id:'premier-colis', type:'action', ic:'nav', lib:tr('nouveaux.reglage.colis.lib'), desc:tr('nouveaux.reglage.colis.desc'), onClick:()=>{ try { window.dispatchEvent(new Event('vrm:premier-colis')); } catch (_) {} }, data:{ 'data-reglage-premier-colis':'' } },
      // (6 nov.) L'accompagnement : une bulle sur le bon bouton, deux par jour au plus (src/accompagnement.js).
      // « Pas su » (ligne pas lue) : l'interrupteur ne ment pas, la phrase le dit.
      { id:'conseils', type:'switch', ic:'ampoule', lib:tr('reglages.conseils.lib'), desc: conseilsOn === null ? tr('reglages.conseils.pasSu') : tr('reglages.conseils.desc'), on:conseilsOn === true,
        onClick:()=>{ if (conseilsOn === null) { try { window.dispatchEvent(new Event('vrm:accompagnement')); } catch (_) {} return; } if (conseilsOn === undefined) return; const allumer = conseilsOn === false; basculerConseils().then((r)=>{ if(r.etat==='ko') { toast(tr('commun.pasPuEnregistrer')); return; } /* (12 déc., parametres-propres) rallumer = « Revoir les conseils » (sa rangée à part est retirée) */ if (allumer) revoirLesConseils().catch(()=>{}); }); },
        data:{ 'data-reglage-conseils': conseilsOn === true ? 'on' : conseilsOn === false ? 'off' : 'pas-su' } },
      { id:'conseils-revoir', type:'action', ic:'sync', lib:tr('reglages.conseils-revoir.lib'), desc:tr('reglages.conseils-revoir.desc'), onClick:()=>{ revoirLesConseils().then((r)=>toast(r.etat==='ok' ? tr('reglages.conseils.reviendront') : tr('commun.pasPuEnregistrer'))); }, data:{ 'data-reglage-conseils-revoir':'' } },
      // (19 déc., app intelligente) Le robot qui guide : couper ses conseils, ce qu'il a dit et appris, remettre à zéro (src/robot/).
      { id:'robot-guide', type:'panneau', nu:true, ic:'robot', lib:tr('rg.reglage.lib'), desc:tr('rg.reglage.desc'), data:{ 'data-reglage-robot':'' }, el:<React.Suspense fallback={null}><ReglagesRobot toast={toast}/></React.Suspense> },
      // (18 déc.) La mesure d'usage : les écrans et boutons touchés, jamais un contenu (src/usage/regle.js) ; coupée ⇒ rien ne part.
      { id:'usage-aide', type:'switch', ic:'donnees', lib:tr('reglages.usageAide.lib'), desc: usageOn ? tr('reglages.usageAide.desc') : tr('reglages.usageAide.off'), on: usageOn, onClick: basculerUsage, data:{ 'data-reglage-usage-aide': usageOn ? 'on' : 'off' } },
      // (6 nov.) Un bouton : le message part avec l'écran, les versions, le navigateur
      // et les plantages de cet appareil — et il voit tout avant d'envoyer.
      // (11 nov.) « Quoi de neuf » : les nouveautés qui le concernent depuis son inscription (src/nouveautes.js).
      { id:'quoi-de-neuf', type:'panneau', nu:true, ic:'vitrine', lib:tr('reglages.quoi-de-neuf.lib'), desc:tr('reglages.quoi-de-neuf.desc'), data:{ 'data-reglage-quoi-de-neuf':'' }, el:<QuoiDeNeufParametres onNav={setTab}/> },
      // (8 nov.) Le centre d'aide (vrm.center/aide, public/aide/) : des articles courts, une recherche.
      { id:'telephone-ordinateur', type:'panneau', ic:'telOrdi', lib:tr('reglages.telephone-ordinateur.lib'), desc:tr('reglages.telephone-ordinateur.desc'), data:{ 'data-reglage-telephone-ordinateur':'' }, el:<TelephoneOuOrdinateur/> },
      // (20 déc., premiers-pas-sites) Revoir la bienvenue du robot (les 4 sites) et sa visite des onglets.
      { id:'premiers-pas-anim', type:'panneau', nu:true, ic:'premiersPas', lib:tr('pps.revoir.lib'), desc:tr('pps.revoir.desc'), data:{ 'data-reglage-premiers-pas-anim':'' },
        el:<div style={{display:'flex',flexWrap:'wrap',gap:8,padding:'8px 16px 12px'}}>
          <Bouton variante="secondaire" onClick={()=>{ try { window.dispatchEvent(new CustomEvent('vrm:parcours-nouveau', { detail: 'accueil' })); } catch (_) {} }} data-pps-revoir="accueil">{tr('pps.revoir.accueil')}</Bouton>
          <Bouton variante="secondaire" onClick={()=>{ setTab('journee'); setTimeout(()=>{ try { window.dispatchEvent(new Event('vrm:visite-robot')); } catch (_) {} }, 400); }} data-pps-revoir="visite">{tr('pps.revoir.visite')}</Bouton>
        </div> },
      // (20 déc., demos-anim) Les démos « Voir comment ça marche » : chacune rejouable ici (src/demos/), sur SON toucher.
      { id:'demos', type:'panneau', nu:true, ic:'film', lib:tr('demo.reglages.lib'), desc:tr('demo.reglages.desc'), data:{ 'data-reglage-demos':'' },
        el:<div style={{display:'flex',flexWrap:'wrap',gap:8,padding:'8px 16px 12px'}}>
          {IDS_DEMOS_R.map((id)=><Bouton key={id} variante="secondaire" onClick={()=>{ try { window.dispatchEvent(new CustomEvent('vrm:demo', { detail: id })); } catch (_) {} }} data-demo-revoir={id}>{tr('demo.titre.'+id)}</Bouton>)}
        </div> },
      // (20 déc., Julien) « Un ordinateur toujours allumé » : les cinq étapes pour que l'extension travaille quand il est loin.
      { id:'ordinateur-allume', type:'panneau', ic:'ordiAllume', lib:tr('reglages.ordinateur-allume.lib'), desc:tr('reglages.ordinateur-allume.desc'), data:{ 'data-reglage-ordinateur-allume':'' }, el:<OrdinateurAllume/> },
      { id:'centre-aide', type:'action', ic:'search', lib:tr('reglages.centre-aide.lib'), desc:tr('reglages.centre-aide.desc'), onClick:()=>{ try { window.open('/aide', '_blank', 'noopener'); } catch (_) {} }, data:{ 'data-reglage-centre-aide':'' } },
      // (8 nov., confiance) La page publique de l'état de VRM (vrm.center/statut), dans un nouvel onglet.
      // (5 déc., audit-site-3 — l'iPhone de Julien tournait sur la version de la veille) LA VERSION DE CET APPAREIL : la date de
      // compilation et le code court du fichier principal (`/assets/index-<code>.js`), à comparer d'un appareil à l'autre ; un geste
      // qui recharge la dernière version en ligne.
      { id:'version', type:'panneau', nu:true, ic:'volet', lib:tr('version.lib'), desc:texteVersionApp(), data:{ 'data-reglage-version':'' },
        el:<div style={{padding:'8px 16px 12px'}} data-version-app={(/index-([\w-]+)\.js/.exec(versionChargee() || '') || [])[1] || ''}><p style={{margin:'0 0 6px',fontSize:20,lineHeight:'26px',fontWeight:700,fontVariantNumeric:'tabular-nums'}} data-version-texte="">{texteVersionApp()}</p><p style={{margin:'0 0 10px',fontSize:13,lineHeight:'18px',color:C.muted}}>{tr('version.phrase')}</p><Bouton variante="secondaire" onClick={()=>{ if(window.__vrmForceUpdate) window.__vrmForceUpdate(); else window.location.reload(); }} data-version-recharger="">{tr('version.recharger')}</Bouton></div> },
      { id:'statut', type:'nav', ic:'cloud', lib:tr('reglages.statut.lib'), desc:tr('reglages.statut.desc'), onClick:()=>{ try { window.open('/statut', '_blank', 'noopener'); } catch (_) {} }, data:{ 'data-reglage-statut':'' } },
      // (13 nov., lot 55) La question au support : le texte et cinq faits techniques, rien d'autre (src/demandeAide.js).
      { id:'support', type:'action', ic:'chat', lib:tr('reglages.support.lib'), desc:tr('reglages.support.desc'), onClick:()=>setSupport(true), data:{ 'data-reglage-support':'' } },
      { id:'signaler', type:'action', ic:'info', lib:tr('reglages.signaler.lib'), desc:tr('reglages.signaler.desc'), onClick:()=>setSignaler(true), data:{ 'data-reglage-signaler':'' } },
      // (15 nov.) Ce qu'IL a signalé, « Reçu · on te répond ici », et la réponse de Julien (api/_lib/signalement.js `suiviSignalements`).
      AUTH.user && { id:'mes-signalements', type:'panneau', nu:true, ic:'pencil', lib:tr('sg.suivi.lib'), desc:tr('sg.suivi.desc'), data:{ 'data-reglage-mes-signalements':'' }, el:<MesSignalements entetes={enTeteSession}/> },
      // La liste des signalements reçus : au PROPRIÉTAIRE de l'installation seul
      // (le serveur refuse tout autre compte).
      // (9 nov.) Le tableau de bord du PROPRIÉTAIRE (src/composants/TableauProprietaire.jsx) : lui seul
      // voit l'entrée, et la route refuse tout autre compte (403).
      // (22 déc., canal test) Administration → « En test » : nouveautés en test, testeurs, « Valider pour tous », « Retirer » — la route refuse tout autre compte (403).
      proprioInst && { id:'canal-en-test', type:'panneau', nu:true, ic:'fiole', lib:tr('canal.adm.lib'), desc:tr('canal.adm.desc'), data:{ 'data-reglage-canal-en-test':'' }, el:<div style={{padding:'8px 16px 12px'}}><EnTestAdmin entetes={enTeteSession} Bouton={Bouton} confirmer={askConfirm}/></div> },
      // (22 déc., canal test) « Canal test » : aux TESTEURS seuls (le serveur l'a dit pour cette session) — le paquet de l'extension en test.
      estTesteur && { id:'canal-testeur', type:'panneau', nu:true, ic:'eprouvette', lib:tr('canal.t.lib'), desc:tr('canal.t.desc'), data:{ 'data-reglage-canal-testeur':'' }, el:<CanalTesteur entetes={enTeteSession} versionPublique={EXT_ATTENDUE} versionInstallee={vmrExtVersion() || ''}/> },
      proprioInst && { id:'pilotage', type:'panneau', nu:true, ic:'euro', lib:tr('reglages.pilotage.lib'), desc:tr('reglages.pilotage.desc'), data:{ 'data-reglage-pilotage':'' }, el:<TableauProprietaire entetes={enTeteSession} PanneEl={EtatPanne} ouvrirReglage={(id)=>{ DEMANDE_REGLAGE_SOUS.id=id; try{ window.dispatchEvent(new Event('vrm:reglage-sous')); }catch(_){} }}/> },
      // (18 déc.) « Pilotage » : comment VRM est utilisé (src/composants/PilotageUsage.jsx) — la route refuse tout autre compte (403).
      proprioInst && { id:'pilotage-usage', type:'panneau', nu:true, ic:'usage', lib:tr('reglages.pilotageUsage.lib'), desc:tr('reglages.pilotageUsage.desc'), data:{ 'data-reglage-pilotage-usage':'' }, el:<React.Suspense fallback={null}><VueEnsemble entetes={enTeteSession}/><PilotageUsage entetes={enTeteSession}/></React.Suspense> },
      // (19 déc.) « Technique et statistiques » : base, services, comptes, produit, limites (src/composants/AdminTechnique.jsx) — la route refuse tout autre compte (403), rien n'est lu.
      proprioInst && { id:'admin-technique', type:'panneau', nu:true, ic:'serveur', lib:tr('reglages.technique.lib'), desc:tr('reglages.technique.desc'), data:{ 'data-reglage-technique':'' }, el:<React.Suspense fallback={null}><AdminTechnique entetes={enTeteSession} proprio={proprioInst}/></React.Suspense> },
      // (22 déc., lot admin-stats) « Statistiques » : dix onglets (src/admin/Statistiques.jsx) — chaque route refuse tout autre compte (403).
      proprioInst && { id:'admin-stats', type:'panneau', nu:true, ic:'courbe', lib:tr('adst.titre'), desc:tr('adst.desc'), data:{ 'data-reglage-admin-stats':'' }, el:<React.Suspense fallback={null}><Statistiques entetes={enTeteSession}/></React.Suspense> },
      // (12 nov.) « Ouvrir les paiements » : chaque prérequis LU (src/ouverturePaiements.js), propriétaire seul.
      proprioInst && { id:'paiements', type:'panneau', nu:true, ic:'cart', lib:tr('reglages.paiements.lib'), desc:tr('reglages.paiements.desc'), data:{ 'data-reglage-paiements':'' }, el:<OuvrirPaiements entetes={enTeteSession}/> },
      // (18 déc., idée 3) « Bandeau d'incident » : une phrase vue par TOUS, posée par le propriétaire seul (403 sinon).
      proprioInst && { id:'annonce-incident', type:'panneau', nu:true, ic:'cloudOff', lib:tr('annonce.proprio.lib'), desc:tr('annonce.proprio.desc'), data:{ 'data-reglage-annonce':'' }, el:<AnnonceProprietaire entetes={enTeteSession} Bouton={Bouton}/> },
      proprioInst && { id:'signalements', type:'panneau', nu:true, ic:'menu', lib:tr('reglages.signalements.lib'), data:{ 'data-reglage-signalements':'' }, el:<SignalementsRecus entetes={enTeteSession} Bouton={Bouton} PanneEl={EtatPanne}/> },
      // (13 nov., lot 55) Les demandes « Écrire au support » de tous les vendeurs : au PROPRIÉTAIRE seul (403 sinon).
      // (1er déc., lot avis-clients) Son avis (note, accord, retrait) ; les avis de tous, et le choix de la page d'accueil (propriétaire seul, 403 sinon).
      AUTH.user && !proprioInst && { id:'mon-avis', type:'panneau', nu:true, ic:'avisBulle', lib:tr('avis.mien.lib'), desc:tr('avis.mien.desc'), data:{ 'data-reglage-mon-avis':'' }, el:<MonAvisApp/> },
      proprioInst && { id:'avis-clients', type:'panneau', nu:true, ic:'avisListe', lib:tr('avis.proprio.lib'), desc:tr('avis.proprio.desc'), data:{ 'data-reglage-avis-clients':'' }, el:<AvisProprioApp/> },
      proprioInst && { id:'demandes-aide', type:'panneau', nu:true, ic:'more', lib:tr('reglages.demandesAide.lib'), desc:tr('reglages.demandesAide.desc'), data:{ 'data-reglage-demandes-aide':'' }, el:<><ConfigDiscordAide entetes={enTeteSession}/><DemandesAideRecues entetes={enTeteSession} Bouton={Bouton} PanneEl={EtatPanne}/></> },
      // (24 déc., 55 · 56 · 75) SES demandes, les réponses de VRM, et l'accès du support en lecture seule (30 min, journal, révocable).
      AUTH.user && !proprioInst && { id:'mes-demandes', type:'panneau', nu:true, ic:'bulleQuestion', lib:tr('sup.mes.lib'), desc:tr('sup.mes.desc'), data:{ 'data-reglage-mes-demandes':'' }, el:<MesDemandesAide entetes={enTeteSession} Bouton={Bouton}/> },
      // (24 déc., 100) La boîte à idées : chacun propose et vote ; le propriétaire pose un statut.
      AUTH.user && { id:'boite-idees', type:'panneau', nu:true, ic:'vote', lib:tr('sup.id.lib'), desc:tr('sup.id.desc'), data:{ 'data-reglage-boite-idees':'' }, el:<BoiteIdees entetes={enTeteSession} Bouton={Bouton}/> },
      // (11 nov., agent2-cloisonnement) Le parcours d'un nouveau vendeur joué sur des comptes FICTIFS (src/simulationCompte.js) : propriétaire seul.
      // (15 nov.) « Ce que voit un nouveau » : l'aperçu en bac à sable et où s'arrêtent les vrais inscrits (403 à tout autre compte).
      proprioInst && { id:'nouveaux-comptes', type:'panneau', nu:true, ic:'nouveauCompte', lib:tr('nc.lib'), desc:tr('nc.desc'), data:{ 'data-reglage-nouveaux-comptes':'' }, el:<NouveauxComptes entetes={enTeteSession}/> },
      // (23 nov., Julien) « Voir tous les pop-ups » : chaque carte d'événement du registre des notifications, en exemple (src/natif/GaleriePops.jsx).
      proprioInst && { id:'galerie-pops', type:'panneau', nu:true, ic:'pile', lib:tr('gal.lib'), desc:tr('gal.desc'), data:{ 'data-reglage-galerie-pops':'' }, el:<div className="vrm-galerie-ouvrir" style={{padding:'8px 16px 12px'}}><Bouton variant="secondary" onClick={()=>{ try{ window.dispatchEvent(new Event('vrm:galerie-pops')); }catch(_){} }} data-galerie-ouvrir="">{tr('gal.ouvrir')}</Bouton></div> },
      // (5 déc., audit-site-3) L'ESPACE DÉMO : rejouer chaque animation et pop-up, données fictives, rien écrit (src/natif/EspaceDemo.jsx).
      proprioInst && { id:'demo', type:'panneau', nu:true, ic:'palette', lib:tr('demo.lib'), desc:tr('demo.desc'), data:{ 'data-reglage-demo':'' }, el:<EspaceDemoParesseux autorise={proprioInst === true} confirmer={askConfirm}/> },
      proprioInst && { id:'simulation-compte', type:'panneau', nu:true, ic:'home', lib:tr('reglages.simulation.lib'), desc:tr('reglages.simulation.desc'), data:{ 'data-reglage-simulation-compte':'' }, el:<SimulationCompte/> },
      {id:'depannage',type:'panneau',nu:true,ic:'help',lib:tr('reglages.depannage.lib'),desc:tr('reglages.depannage.desc'),el:<div className="vrm-settings-help">
      <details data-aide-statut=""><summary>{tr('reglages.depannage.statut.q')}</summary><p>{tr('reglages.depannage.statut.r')}</p><Bouton variante="secondaire" onClick={()=>{ try { window.open('/statut', '_blank', 'noopener'); } catch (_) {} }}>{tr('reglages.depannage.statut.bouton')}</Bouton></details>
      <details><summary>{tr('reglages.depannage.emails.q')}</summary><p>{tr('reglages.depannage.emails.r')}</p><Bouton variante="secondaire" onClick={()=>{ ouvrirEmailsRelier('reception'); setTab('emails'); }}>{L.relierBoite}</Bouton></details>
      <details><summary>{tr('reglages.depannage.compte.q')}</summary><p>{tr('reglages.depannage.compte.r')}</p><Bouton variante="secondaire" onClick={()=>setTab('vintedaccounts')}>{tr('reglages.depannage.compte.bouton')}</Bouton></details>
      <details><summary>{tr('reglages.depannage.bordereau.q')}</summary><p>{tr('reglages.depannage.bordereau.r')}</p><Bouton variante="secondaire" onClick={()=>ouvrirSous('imprimante')}>{tr('reglages.depannage.bordereau.bouton')}</Bouton></details>
    </div>}]},
  ];
  // « Mon compte » : la PERSONNE.
  const GROUPES_COMPTE = MULTI_USER ? [
    { id:'profil', titre:null, items:[
      { id:'prenom', type:'el', el:<PrenomSetting key="prenom"/> },
    ], pied:tr('reglages.profil.pied') },
    // (26 déc.) « Me montrer » : la carte et le classement de la Communauté, les deux choix de l'inscription (src/communaute/Visibilite.jsx).
    AUTH.user && { id:'communaute-visible', titre:null, items:[
      { id:'communaute-visible', type:'panneau', nu:true, paresseux:true, ic:'communaute', lib:tr('rc.reglage.lib'), desc:tr('rc.reglage.desc'), data:{ 'data-reglage-communaute':'' },
        el:<React.Suspense fallback={null}><ReglagesVisibilite headers={enTeteSession} prenom={String(load('vrm_prenom', '') || '').trim()}/></React.Suspense> },
    ] },
    // Discord relié au COMPTE (20 oct.), sans être sur la carte de la communauté.

    // (5 nov., chantier H — revue 2.31) Discord était dit DEUX fois : une ligne
    // « Bientôt » (fournisseur de connexion) ET la carte qui le relie (« Discord
    // relié » ou « pas pu lire »). Une seule ligne par compte : Google ici,
    // Discord par `DiscordCompte` (la liaison, qui ouvre aussi « Se connecter avec Discord »).
    AUTH.user && {id:'connexions-rapides',titre:tr('reglages.groupe.connexions-rapides'),items:[
      // (11 nov., lot DJ6) Google ET Discord relient une façon de se CONNECTER au compte ouvert
      // (jamais un nouveau compte) ; la photo du profil vient de là. L'ancienne ligne « Profil
      // Discord » (pseudo de la carte, `DiscordCompte`) ne s'affiche plus ici : elle faisait croire
      // que Discord était relié pour se connecter (c'est ainsi que le compte en trop a été créé) ;
      // le pseudo de la carte se relie dans Communauté.
      {id:'google',type:'el',el:<ConnexionsCompte nu theme={C} providers={OAUTH_PROVIDERS} enabled={providerEnabled} relier={oauthRelier} lire={lireConnexionsOAuth} delier={oauthDelier} retour={AUTH_REDIRECT?.error||(AUTH_REDIRECT?.liaison==='google'?tr('reglages.associe',{ nom:'Google' }):AUTH_REDIRECT?.liaison==='discord'?tr('reglages.associe',{ nom:'Discord' }):AUTH_REDIRECT?.liaison==='apple'?tr('reglages.associe',{ nom:'Apple' }):'')} icone={id=><BrandMark id={id}/>}/>},
    ]},
    // (29 oct., revue) PAS de carte de détourage ici : le 17 oct. Julien a dit du détourage « ne le mets pas dans les
    // paramètres ». (18 déc.) Son choix (détourer ou non, son fond) vit dans le Studio photo (banc detourage-reglage).
    // (1er nov.) La carte porte déjà son titre (« Ta photo de profil ») : le groupe ne
    // le redit pas et ne l'enferme plus dans une seconde carte. Sa lettre de repli est
    // celle de l'en-tête (l'initiale de l'email), plus un « V » qui ne venait de rien.
    // (5 nov., chantier H) La photo se change DANS la carte du profil (plus d'avatar dessiné deux fois).
    // (17 oct.) L'abonnement a SON onglet (« Abonnement ») ; ici, un renvoi.
    AUTH.user && { id:'abonnement', titre:tr('reglages.groupe.abonnement-lien'), items:[
      { id:'abonnement', type:'panneau', nu:true, paresseux:true, ic:'wallet', lib:tr('reglages.abonnement-ouvrir.lib'), desc:tr('reglages.abonnement-ouvrir.desc'), data:{ 'data-reglage-abonnement':'', 'data-vue':'abonnement' },
        el:<div key="abonnement" data-onglet-abonnement=""><MonAbonnement/>{proprioInst === true ? <><Partenaires enTete={enTeteSession} toast={toast}/><ParrainsAVerser/></> : null}{/* (12 déc., parametres-propres) plus de carte Parrainage DANS l'abonnement : sa rangée de Mon compte suffit */}</div> },
    ]},
    AUTH.user && { id:'boutique', titre:tr('reglages.groupe.boutique'), items:[
      // (30 oct.) « Abonnement et factures » retiré : l'onglet « Abonnement » du haut fait la même chose.
      // (20 déc., equipe-bientot) Mode équipe mis de côté (src/modeEquipe.js) : la rangée reste, badge « Bientôt », inerte.
      { id:'equipe', type:'panneau', paresseux:true, ic:'invite', lib:tr('reglages.equipe.lib'), desc:tr('reglages.equipe.desc'), el:<EquipeSetting/>, bientot: !modeEquipeOuvert() },
    ]},
    { id:'connexion', titre:tr('reglages.groupe.connexion'), items:[
      AUTH.user && { id:'email', type:'nav', ic:'arobase', lib:tr('reglages.email.lib'),
        // (24 déc., lot comptes-confiance) L'adresse en attente de confirmation est DITE (le lien part à la nouvelle adresse).
        desc: emailAttente ? tr('cc.email.enAttente', { a: emailAttente }) : undefined,
        data: { 'data-email-en-attente': emailAttente ? '1' : emailAttente === null ? 'pas-su' : '0' },
        onClick:()=>{ setAcct({ mode:'email', val:'', err:'', busy:false }); } },
      AUTH.user && { id:'motdepasse', type:'nav', ic:'key', lib:tr('reglages.motdepasse.lib'), onClick:()=>{ setAcct({ mode:'pw', val:'', err:'', busy:false }); } },
      // Double vérification (TOTP) — facultative, sur SON clic (16 octobre).
      // (4 nov.) Les appareils où VRM est ouvert, et « Se déconnecter partout ».
      AUTH.user && { id:'appareils', type:'panneau', paresseux:true, ic:'ecrans', lib:tr('reglages.appareils.lib'), el:<AppareilsConnectes/> },
      AUTH.user && { id:'double', type:'panneau', nu:true, paresseux:true, ic:'lock', lib:tr('reglages.double.lib'), val: mfaLu && (mfaLu.etat === 'active' || mfaLu.etat === 'inactive') ? (mfaLu.etat === 'inactive' ? tr('reglages.double.inactive') : mfaLu.n > 1 ? tr('reglages.double.activeN', { n: mfaLu.n }) : tr('reglages.double.active'))
        : Array.isArray(AUTH.session && AUTH.session.totp) ? (AUTH.session.totp.length > 1 ? tr('reglages.double.activeN', { n: AUTH.session.totp.length }) : AUTH.session.totp.length ? tr('reglages.double.active') : tr('reglages.double.inactive')) : '', el:<DoubleVerification onEtat={surMfa}/> },
    ]},
    AUTH.user && { id:'sortir', titre:null, items:[
      { id:'deconnexion', type:'action', ic:'door', lib:tr('reglages.deconnexion.lib'), danger:true, onClick:()=>{ setAcct({ mode:'out', val:'', err:'', busy:false }); } },
    ], pied:<PourquoiNatif attrs={{ 'data-deconnexion-pourquoi': '' }}>{tr('reglages.deconnexion.pied')}</PourquoiNatif> },   // (8 déc., moins-de-phrases) la phrase repliée sous « Pourquoi ? »
    { id:'donnees', titre:tr('reglages.groupe.donnees'), items:[
      // (4 nov.) Tout ce que VRM a envoyé en son nom, lu de ce qui est noté en base.
      // (14 nov., Julien : « il y a 2 “ce que VRM a fait” ») Le JOURNAL quitte « Connexion » : il vit ici, à côté
      // de la confidentialité, avec un libellé qui ne se confond plus avec elle (« Journal : … » / « Confidentialité : … »).
      AUTH.user && { id:'journal-vrm', type:'panneau', paresseux:true, ic:'journal', lib:tr('reglages.journal-vrm.lib'), el:<JournalVrm/> },
      // (8 nov., confiance) Ce que VRM lit, garde et fait — chaque phrase tenue par le code (src/tesDonnees.js).
      { id:'tes-donnees', type:'panneau', ic:'confidentiel', lib:tr('reglages.tes-donnees.lib'), desc:tr('reglages.tes-donnees.desc'), data:{ 'data-reglage-tes-donnees':'' },
        el:<><TesDonnees cloisonne={!!CLOISONNE} onExporter={exporterMesDonnees} onJournal={AUTH.user ? ()=>ouvrirSous('journal-vrm') : undefined} onFermer={AUTH.user ? ()=>ouvrirSous('fermer') : undefined}/>
          {/* (12 déc., parametres-propres) « Mesure du démarrage » n'est plus une rangée seule de la liste (elle n'y disait rien) : c'est le
              choix de confidentialité qu'il est, DANS « Tes données ». Même clé, même interrupteur, même `data-*`. */}
          {AUTH.user ? <div className="vrm-set-liste" style={{background:C.card,border:`1px solid ${C.border}`,marginTop:12}}>{ligne({ id:'mesure-demarrage', type:'switch', ic:'chrono', lib:tr('satisf.mesure.lib'), on:!mesureCoupee, onClick:basculerMesure, data:{ 'data-reglage-mesure-demarrage': mesureCoupee ? 'off' : 'on' } })}</div> : null}</> },
      { id:'conditions', type:'panneau', nu:true, ic:'balance', lib:tr('reglages.conditions.lib'), el:donnees },
    ]},
    // (9 nov., RGPD) « Supprimer mon compte » : TOUT EN BAS de Mon compte, seul, discret
    // (le libellé dans la couleur `danger` du thème — le rouge est réservé aux doublons, §7).
    AUTH.user && { id:'supprimer', titre:null, items:[
      { id:'fermer', type:'panneau', ic:'compteMoins', lib:tr('reglages.fermer.lib'), ton:'danger', el:<FermerCompte onExporter={exporterMesDonnees}/> },
    ]},
  ] : [
    { id:'donnees', titre:tr('reglages.groupe.donnees'), items:[
      { id:'tes-donnees', type:'panneau', ic:'confidentiel', lib:tr('reglages.tes-donnees.lib'), desc:tr('reglages.tes-donnees.desc'), data:{ 'data-reglage-tes-donnees':'' },
        el:<TesDonnees cloisonne={!!CLOISONNE} onExporter={exporterMesDonnees}/> },
      { id:'conditions', type:'panneau', nu:true, ic:'balance', lib:tr('reglages.conditions.lib'), el:donnees },
    ]},
  ];
  // (15 nov.) Plus d'onglets : TOUS les groupes, rangés en dix catégories (src/parametres/categories.js).
  // L'abonnement (l'ancien 3e onglet) est un panneau de « Mon compte », monté seulement ouvert.
  // (6 déc., Paramètres 2/4 — Julien : « que tout soit beaucoup plus clair ») Les noms qui disaient mal ce qu'ils font
  // (deux « Mes comptes », « Statut », « Apparence »…) et, pour chaque réglage, UNE ligne courte (≤ 8 mots), montrée aussi
  // au téléphone (`descCourte`). Une sous-ligne qui dit un ÉTAT (une alerte, un élément) n'est jamais remplacée.
  const COURTES_6 = new Set(['automatismes-ecran', 'version', 'mon-avis', 'premier-colis', 'mes-signalements', 'zoom', 'format-colis']);   // (21 déc.) « taille-texte » sorti : sa ligne fait 10 mots
  const NOMS_6 = new Set(['adistance', 'connexion-qr', 'adresses', 'automatisations-ext', 'securite-comptes', 'apparence', 'ma-journee', 'configuration', 'modeles']), PHRASES_6 = new Set(['abonnement', 'double', 'appareils', 'code-local', 'connexion-qr', 'equipe', 'lien-aide', 'liens', 'mes-plateformes', 'ebay', 'historique', 'adresse-vrm', 'adresses', 'sms-colis', 'connexionsext', 'adistance', 'automatisations-ext', 'ebay-automatismes', 'offres-auto-sites', 'ebay-recherches', 'securite-comptes', 'discretion', 'vacances', 'santecomptes', 'imprimante', 'carte-merci', 'numeros', 'etiquetage', 'je-vends', 'modeles', 'regime', 'objectif-mois', 'prixachat', 'masques', 'push', 'alertes', 'rappels', 'agenda', 'apparence', 'affichage-mode', 'ma-journee', 'atelier', 'presentation', 'stream-on', 'stream', 'widget', 'raccourcis-siri', 'raccourcis-clavier', 'export', 'revenir', 'corbeille', 'donnees', 'copieannonces', 'importer', 'tes-donnees', 'toutvabien', 'verifier', 'connexions', 'sante', 'statut', 'depannage', 'signaler', 'configuration', 'bien-demarrer', 'conseils', 'langue', 'restaurer', 'support', 'visite', 'bilan-minute', 'conseils-revoir', 'centre-aide', 'quoi-de-neuf', 'aides-accueil', 'securite']);
  const nomme6 = (it) => {
    if (!it || !it.id) return it;
    const o = { ...it };
    if (NOMS_6.has(it.id)) o.lib = tr(`pm6.lib.${it.id}`);
    if (PHRASES_6.has(it.id) && (it.desc == null || typeof it.desc === 'string')) { o.desc = tr(`pm6.d.${it.id}`); o.descCourte = true; }
    // Une ligne déjà courte (la date de la version, « Ta note, ton accord »…) se montre aussi au téléphone, telle quelle.
    else if (COURTES_6.has(it.id) && typeof it.desc === 'string') o.descCourte = true;
    return o;
  };
  const groupesTous = [...GROUPES_COMPTE, ...GROUPES_REGLAGES].filter(Boolean)
    .map((g) => ({ ...g, items: g.items.filter(Boolean).map(nomme6) }));
  // ⚠️ (23 déc., navigation « comme Boursorama » — Julien : « toutes les fonctionnalités d'eBay dans eBay ») UN RÉGLAGE À UN SEUL
  // ENDROIT : une rangée de site (src/navigation/reglagesSites.js) sort du général et n'est rendue que dans les réglages de SON site
  // (`site-<site>`), la MÊME rangée (son id, son composant, ses clés : rien n'est réécrit). Audit : audit-reglages-sites (R4).
  const groupes = groupesTous.map((g) => ({ ...g, items: g.items.filter((it) => !estReglageDeSite(it.id)) }));
  const catsSite = (() => {
    const par = new Map(); for (const g of groupesTous) for (const it of g.items) if (it && estReglageDeSite(it.id) && !par.has(it.id)) par.set(it.id, it);
    return SITES_REGLAGES.filter((site) => !plateformeCachee(site)).map((site) => { const items = idsDuSite(site).map((id) => par.get(id)).filter(Boolean);
      return { id: 'site-' + site, ic: 'gear', expert: false, site, groupes: [{ id: 'site-' + site + '-g', titreCle: null, items }], ids: items.map((it) => it.id) }; });
  })();
  const categories = rangerParCategorie(groupes);
  rangementRef.current = [...categories, ...catsSite];   // (24 déc.) un lien vers un réglage de site trouve « Réglages <site> »
  // (17 nov., nouveau design — Julien : « c'est beau mais les cases sont dispersées partout ») NEUF SECTIONS, dans l'ordre des
  // Réglages d'iOS : Compte · Plateformes et comptes · Ventes et colis · Stock et numéros · Argent et compta · Apparence et
  // langue · Notifications · Sécurité et données · Aide. « Sécurité des comptes » et « Sécurité des données » (le panneau
  // technique, tel quel) deviennent UNE section ; les mêmes rangées, les mêmes panneaux — rien n'est retiré.
  // (6 déc., Julien : « réorganise ») Huit catégories par geste (+ Mon compte) : src/parametres/categories.js.
  const ORDRE_V2 = ['compte', 'plateformes', 'emails', 'extension', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'securite-donnees', 'aide'];
  const catsV2 = (() => {
    const par = new Map(categories.map((c) => [c.id, c]));
    const sc = par.get('securite-comptes'), dn = par.get('donnees');
    const fus = sc || dn ? { id: 'securite-donnees', ic: 'donnees', expert: false, groupes: [...((sc && sc.groupes) || []), ...((dn && dn.groupes) || [])], ids: [...((sc && sc.ids) || []), ...((dn && dn.ids) || [])] } : null;
    if (fus) par.set('securite-donnees', fus);
    // (17 nov., revue) Apparence et langue sans doublons : l'interrupteur « Mode sombre » fait la même chose que « Apparence »
    // (Clair / Sombre / comme l'appareil) — il n'est pas montré ici (le lot apparence-rangee, PR #1235, le retire pour tous) ;
    // « Taille de l'affichage » et « Taille du texte » sont deux réglages différents : leurs noms et leur phrase le disent.
    const NOMS_V2 = { zoom: ['v2.pm.zoom', 'v2.pm.zoom.desc'], 'taille-texte': ['v2.pm.texte', 'v2.pm.texte.desc'] };
    for (const [k, c] of [...par]) par.set(k, { ...c, groupes: c.groupes.map((g) => ({ ...g, items: g.items.filter((it) => it && it.id !== 'sombre').map((it) => (NOMS_V2[it.id] ? { ...it, lib: tr(NOMS_V2[it.id][0]), desc: tr(NOMS_V2[it.id][1]), descCourte: true } : it)) })) });
    const connus = ORDRE_V2.map((id) => par.get(id)).filter(Boolean);
    const restes = categories.filter((c) => !ORDRE_V2.includes(c.id) && c.id !== 'securite-comptes' && c.id !== 'donnees');
    // (23 déc.) Les réglages de chaque site : joignables (page, recherche) mais jamais dans la liste du général (`ordreV4`).
    return [...connus, ...restes, ...catsSite].filter((c) => reglageOuvertIci(porteeReg, c.id));
  })();
  const idV2 = (id) => (id === 'securite-comptes' || id === 'donnees' ? 'securite-donnees' : id);
  const sectionDeRangee = (id) => { const c = catsV2.find((x) => Array.isArray(x.ids) && x.ids.includes(id)); return c ? c.id : null; };
  // La recherche mène AU réglage : sa section s'ouvre, la rangée vient au centre, surlignée.
  // (29 déc., revue-parametres #10) Une rangée rangée dans une sous-page v4 (« Double vérification », « Appareils », « Vacances »…) ou
  // sous « Tout va bien ? » : un PANNEAU s'ouvre directement (le lien `?reglage=`) ; une rangée simple ⇒ sa sous-page s'ouvre, puis
  // la rangée est surlignée. Avant, seule la catégorie s'ouvrait et la rangée cherchée n'était pas à l'écran.
  const allerARangee = (id) => {
    const sec = sectionDeRangee(id); rechercheDavant.current = rechercheReglage.trim() ? { q: rechercheReglage, id, sec } : null; setRechercheReglage('');
    const parent = estReglageDeSite(id) ? null : PARENT_V4[id];
    if (parent && panneaux.some((it) => it.id === id && !it.v4page)) { allerAuReglage(id); return; }
    if (etroit) ouvrirCategorie(sec); else setCatActive(sec);
    if (parent && panneaux.some((it) => it.id === parent)) ouvrirSous(parent);
    setSurligne(id);
  };
  const TITRES_V2 = { plateformes: 'v2.pm.cat.plateformes', argent: 'v2.pm.cat.argent', 'securite-donnees': 'v2.pm.cat.securite', aide: 'v2.pm.cat.aide' };
  // (9 déc., maquettes v4 validées) Les noms des catégories sont ceux des maquettes (« Plateformes », « Extension », « Données »…).
  const titreCat = (id) => (/^site-/.test(String(id)) ? tr('esp.p.reglages.' + String(id).slice(5)) : tr(`v4.pm.cat.${idV2(id)}`));
  // ── LA v4 (9 déc., maquettes 25–45) : les MÊMES rangées, rangées comme les maquettes (src/parametres/categories.js `PAGES_V4`),
  // avec leurs noms courts (`NOMS_V4`). Deux rangées de plus, qui ouvrent un écran déjà là : « Parrainage » (Mon compte, l'ancienne
  // tuile du Menu) et « Organisation » (Ventes et colis › Stock, l'ancien lien sous le groupe, CLAUDE.md §3).
  const itemsV4 = (() => {
    const m = new Map();
    for (const g of groupes) for (const it of g.items) if (it && !m.has(it.id)) m.set(it.id, NOMS_V4.includes(it.id) ? { ...it, lib: tr(`v4.pm.l.${it.id}`) } : it);
    // (29 déc., revue-parametres #11) La date de la dernière sauvegarde (et « à refaire ») : le `pied` du groupe n'est pas rendu en v4 ⇒
    // elle passe en VALEUR de « Exporter » (la même règle que l'accueil : `derniereSauvegarde`), jamais perdue.
    // (29 déc., revue-parametres #12) « Automatismes » (l'écran) porte le nombre d'automatismes allumés : la valeur de la catégorie
    // Extension (`VALEUR_V4`) se lit sur une rangée qui EXISTE ici.
    if (m.has('automatismes-ecran')) { const n = automatismesAllumes(load, bleamDeReglages); if (n != null) m.set('automatismes-ecran', { ...m.get('automatismes-ecran'), val: tr('actionsExt.autoActives', { n }) }); }
    if (m.has('export')) { const ex = m.get('export'); const d = derniereSauvegarde; m.set('export', { ...ex,
      val: d.t ? (d.days === 0 ? tr('commun.aujourdhui') : d.days === 1 ? tr('commun.hier') : tr('commun.ilYaJours', { n: d.days })) + (d.old ? tr('reglages.sauvegarde.aRefaire') : '') : tr('parametres.val.jamaisSauve'),
      data: { ...(ex.data || {}), 'data-derniere-sauvegarde': d.t ? (d.old ? 'ancienne' : 'recente') : 'jamais' } }); }
    if (MULTI_USER && AUTH.user) m.set('parrainage-v4', { id: 'parrainage-v4', type: 'nav', ic: 'cadeau', lib: tr('v4.pm.l.parrainage-v4'), onClick: () => setTab('parrainage'), data: { 'data-reglage-parrainage': '' } });
    if (MULTI_USER) m.set('etat-actions-v4', { id: 'etat-actions-v4', type: 'nav', ic: 'shield', lib: tr('menu.etat'), onClick: () => { try { window.dispatchEvent(new Event('vrm:etat-actions-ouvrir')); } catch (_) {} }, data: { 'data-reglage-etat-actions': '' } });
    m.set('organisation-v4', { id: 'organisation-v4', type: 'nav', ic: 'archive', lib: tr('v4.pm.l.organisation-v4'), onClick: () => quitterVers('organisation'), data: { 'data-reglage-organisation': '' } });
    // (30 déc., lancement) « Argent et factures » mène AUX factures (Argent → Factures : « Ma facture », la facture Pro) — avant, aucune
    // rangée de Paramètres n'y menait. Et le parcours « Vinted Pro » (src/vintedProParcours/) : les étapes d'un vendeur pro, chacune
    // vérifiée seule, un bouton vers l'écran exact.
    m.set('factures-v4', { id: 'factures-v4', type: 'nav', ic: 'facture', lib: tr('v4.pm.l.factures-v4'), desc: tr('lanc.d.factures-v4'), descCourte: true, onClick: () => quitterVers('invoices'), data: { 'data-reglage-factures': '' } });
    if (AUTH.user) m.set('vinted-pro-v4', { id: 'vinted-pro-v4', type: 'nav', ic: 'mallette', lib: tr('v4.pm.l.vinted-pro-v4'), desc: tr('lanc.d.vinted-pro-v4'), descCourte: true, onClick: () => setParcoursPro(true), data: { 'data-reglage-vinted-pro': '' } });
    return m;
  })();
  // Les sous-pages v4 (« Connexion et sécurité », « Prudence », « Quand tu filmes », « Raccourcis », « Revoir les guides »,
  // « Administration », « Photo et prénom ») : des panneaux comme les autres (le même `sous`, le même retour), montés à l'ouverture.
  const sousPagesV4 = Object.entries(SOUS_PAGES_V4).filter(([k]) => groupesSousPageV4(k, itemsV4).length).map(([k, sp]) => ({ id: k, type: 'panneau', v4page: true, paresseux: true, ic: sp.ic,
    lib: tr(sp.titre), titrePage: sp.titrePage ? tr(sp.titrePage) : null, get el() { return corpsSousPageV4(k); } }));
  // ⚠️ (29 déc., reglages-vinted — Julien : « ça marche pas quand je clique sur les boutons ») Depuis le 23 déc. une rangée de site
  // (Rythme des comptes, Discrétion, Santé des comptes, Comptes eBay) sort de `groupes` pour vivre dans « Réglages <site> » : les
  // panneaux étaient lus dans `groupes` seul ⇒ `ouvert` restait nul, la rangée grisait au toucher et rien ne s'ouvrait. Les panneaux
  // se lisent dans TOUTES les rangées (`groupesTous`) : une rangée qui porte un chevron ouvre toujours sa cible (banc reglages-sites-ouvrent).
  const panneaux = [...groupesTous.flatMap((g) => g.items.filter((it) => it.type === 'panneau' && !it.bientot)).map((it) => itemsV4.get(it.id) || it), ...sousPagesV4];   // (20 déc.) une rangée « Bientôt » n'ouvre aucun panneau (ni lien `?reglage=`, ni recherche)
  // (1er janv. 2027, v22-ecrans) Un lien vers une rangée absente ici ouvre ce qui la remplace (au téléphone, « Taille du texte » tient lieu
  // de zoom) ou la page qui la range (« Raccourcis » pour le widget sans clé).
  const ouvert = sous ? panneaux.find((it) => it.id === sous) || panneaux.find((it) => it.id === (sous === 'zoom' ? 'taille-texte' : PARENT_V4[sous])) || null : null;
  // La page qui contient le panneau ouvert (une sous-page v4, « Tout va bien ? ») : le retour y ramène.
  const parentOuvert = ouvert && !estReglageDeSite(ouvert.id) && PARENT_V4[ouvert.id] && panneaux.some((it) => it.id === PARENT_V4[ouvert.id]) ? panneaux.find((it) => it.id === PARENT_V4[ouvert.id]) : null;
  // Le retour d'un panneau : sa page, sa catégorie (téléphone), ou « Paramètres » (ordinateur : tout est sur une page).
  const catDuPanneau = ouvert ? (SOUS_PAGES_V4[ouvert.id] ? SOUS_PAGES_V4[ouvert.id].cat : categorieDeRangee(ouvert.id)) : null;
  const titreRetour = parentOuvert ? (parentOuvert.titrePage || parentOuvert.lib) : etroit && catDuPanneau ? titreCat(catDuPanneau) : tr('ecran.settings');

  // ── TON COMPTE VRM ──────────────────────────────────────────────────────
  // Toujours présent en multi-vendeurs, y compris quand on est entré par la
  // porte de secours : sans ça, une fois passé par « Entrer sans compte » il
  // n'y avait AUCUN moyen de revenir à l'écran de connexion.
  const profil = MULTI_USER && (AUTH.user ? (
    <div className="vrm-set-profil" data-profil-compte="" style={{background:C.card,border:`1px solid ${C.border}`}}>
      <span className="vrm-set-avatar" aria-hidden="true" style={{background:`${C.text}0f`,color:C.text}}>
        <AvatarCompte key={AUTH.user.id} owner={AUTH.user.id} headers={enTeteSession} lettre={String(AUTH.user.email||'?').slice(0,1).toUpperCase()}/>
      </span>
      <span>
        <span style={{display:'block',fontSize:17,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',letterSpacing:'-.01em'}}>{AUTH.user.email}</span>
        <span style={{display:'block',fontSize:13,color:C.muted,marginTop:3}}>
          {CLOISONNE ? tr('reglages.profil.cloisonne') : tr('reglages.profil.pasCloisonne')}
        </span>
      </span>
      <div className="vrm-set-profil-photo"><PhotoProfil key={AUTH.user.id} nu owner={AUTH.user.id} headers={enTeteSession} theme={C} lettre={String(AUTH.user.email||'?').slice(0,1).toUpperCase()}/></div>
    </div>
  ) : (
    <div className="vrm-set-carte" style={{border:`1px solid ${C.warn}55`,background:`${C.warn}0d`,marginBottom:32}}>
      <div style={{fontSize:17,fontWeight:600,color:C.text}}>{tr('reglages.sansCompte.titre')}</div>
      <div style={{fontSize:13,color:C.muted,marginTop:4,lineHeight:1.5}}>
        {tr('reglages.sansCompte.texte')}
      </div>
      <Bouton variante="primaire"
        className="vrm-set-connect" onClick={()=>{ try{ localStorage.removeItem('vrm_acces_direct'); }catch(_){} location.reload(); }}
        style={{marginTop:12}}>
        {tr('reglages.sansCompte.bouton')}
      </Bouton>
    </div>
  ));

  // ── LE RANGEMENT RENDU (15 nov.) ─────────────────────────────────────────
  // La valeur dite à droite d'une catégorie : celle d'UNE de ses rangées, telle qu'elle est déjà
  // dite sur sa ligne (`VALEUR_DE_CATEGORIE`), ou un compte de comptes / la dernière sauvegarde.
  // (13 déc., constat 30) Le nombre de comptes = celui de la liste « Mes comptes » que la rangée ouvre (publié par elle,
  // src/aDistance/comptesTotal.js) ; jamais publié ⇒ rien (avant : la table Vinted seule, un autre nombre que la liste).
  const [, majComptesTotal] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { window.addEventListener(EVT_COMPTES_TOTAL, majComptesTotal); return () => window.removeEventListener(EVT_COMPTES_TOTAL, majComptesTotal); }, []);
  const nComptes = lireNombreComptes(AUTH.user && AUTH.user.id) || 0;
  const valeurCat = (c) => {
    if (c.id === 'plateformes') return nComptes ? tr('parametres.val.comptes', { n: nComptes }) : null;
    if (c.id === 'donnees') return derniereSauvegarde.t ? tr('parametres.val.sauvegarde', { quand: derniereSauvegarde.days === 0 ? tr('commun.aujourdhui') : derniereSauvegarde.days === 1 ? tr('commun.hier') : tr('commun.ilYaJours', { n: derniereSauvegarde.days }) }) : tr('parametres.val.jamaisSauve');
    const k = VALEUR_DE_CATEGORIE[c.id]; if (!k) return null;
    const it = c.groupes.flatMap((g) => g.items).find((x) => x.id === k);
    return it && typeof it.val === 'string' && it.val ? it.val : null;
  };
  // (9 déc., maquette 25) À droite d'une catégorie, seulement ce que la maquette y met : le nombre de comptes (Plateformes), les
  // automatismes allumés (Extension), le thème (Apparence) — chacun tel qu'il est dit sur SA ligne (§11), rien d'autre.
  const valeurV4 = (c) => {
    if (c.id === 'plateformes') return nComptes ? tr('parametres.val.comptes', { n: nComptes }) : null;
    const k = VALEUR_V4[idV2(c.id)]; if (!k) return null;
    const it = c.groupes.flatMap((g) => g.items).find((x) => x.id === k);
    return it && typeof it.val === 'string' && it.val ? it.val : null;
  };
  // La rangée d'une catégorie : son icône, son nom, ce qu'on y trouve (une ligne), son état, le chevron.
  // `data-categorie-contient` : les rangées qu'elle range (la recherche et les bancs y trouvent un réglage).
  // (6 déc., Paramètres 3/4) UNE rangée du sommaire (ordinateur) : une catégorie, la carte du compte, « Tout va bien ? ».
  const ligneSommaire = ({ cle, attrs = {}, classe = '', tuile, lib, val, surClic, actif }) => (
    <button key={cle} type="button" className={'vrm-set-ligne vrm-pm-cat-ligne' + classe} {...attrs} aria-current={actif ? 'true' : undefined} onClick={surClic}>
      {tuile}{lib}{val}{chevron}
    </button>
  );
  const ligneCategorie = (c, { surClic, actif } = {}) => {
    const v = valeurV4(c);
    const ambre = c.id === 'donnees' && derniereSauvegarde.old;
    return ligneSommaire({ cle: c.id, surClic, actif, attrs: { 'data-categorie-ouvrir': c.id, 'data-categorie-contient': ` ${c.ids.join(' ')} `, ...(c.id === 'compte' ? { 'data-vue': 'compte' } : {}) },
      tuile: <span className="vrm-pm-cat-ic" aria-hidden="true" data-pm-cat={c.id}><Icon name={c.ic} size={17}/></span>,
      lib: <span className="vrm-set-lib pmc-lib"><b style={{color:C.text}}>{titreCat(c.id)}</b><small className="pmc-sous" data-pmc-sous={idV2(c.id)}>{tr(`pmc.sous.${idV2(c.id)}`)}</small></span>,
      val: v ? <span className="vrm-set-val" data-categorie-valeur={c.id} style={{color: ambre ? C.warn : C.muted}}>{v}</span> : null });
  };
  // (15 nov., maquette « Verre dépoli ») UNE TUILE de catégorie : l'icône dans sa pastille, le nom, la valeur
  // (celle de `valeurCat`, rien d'inventé : pas de valeur ⇒ rien). La phrase de la catégorie reste pour les
  // lecteurs d'écran. Toute la tuile se touche.
  const tuileCategorie = (c) => {
    const v = valeurCat(c);
    const ambre = c.id === 'donnees' && derniereSauvegarde.old;
    return (
      <button key={c.id} type="button" className="vg-carte vg-pm-tuile" data-categorie-ouvrir={c.id} data-categorie-contient={` ${c.ids.join(' ')} `} onClick={() => ouvrirCategorie(c.id)}>
        <span className="vg-pm-tuile-ic" aria-hidden="true"><Icon name={c.ic} size={20}/></span>
        <b className="vg-pm-tuile-nom">{titreCat(c.id)}</b>
        <small className="vg-sr">{tr(`parametres.cat.${c.id}.desc`)}</small>
        {v ? <span className={'vg-pm-tuile-val' + (ambre ? ' is-ambre' : '')} data-categorie-valeur={c.id}>{v}</span> : null}
      </button>
    );
  };
  // (17 nov., nouveau design · phase 2) La rangée d'une catégorie, en `RangeeTouchable` : icône teintée, nom, la valeur de
  // `valeurCat` (rien d'inventé), le chevron ; la phrase reste pour les lecteurs d'écran. Le même geste, les mêmes data-*.
  const rangeeCatV2 = (c) => {
    const pl = c.id === 'compte' ? (reglePlanCourante() || {}).plan : null;
    const v = c.id === 'compte' ? (PLANS_NOMMES.includes(pl) ? tr('offres.nom.' + pl) : null) : valeurV4(c);
    const ambre = (c.id === 'donnees' || c.id === 'securite-donnees') && derniereSauvegarde.old;
    return (
      <RangeeTouchable key={c.id} className="v2-pm-rangee" onClick={() => ouvrirCategorie(c.id)} attrs={{ 'data-categorie-ouvrir': c.id, 'data-categorie-contient': ` ${c.ids.join(' ')} ` }}>
        <span className="v2-pm-ic" aria-hidden="true" data-pm-cat={c.id}><Icon name={c.ic} size={18}/></span>
        {/* (21 déc., parametres-clairs — Julien : « on comprend pas trop ») Sous le nom, ce qu'on y trouve, en une ligne visible. */}
        <span className="v2-pm-lib pmc-lib"><span className="pmc-nom">{titreCat(c.id)}</span><span className="pmc-sous" data-pmc-sous={idV2(c.id)}>{tr(`pmc.sous.${idV2(c.id)}`)}</span></span>
        {v ? <span className={'v2-pm-val' + (ambre ? ' is-ambre' : '')} data-categorie-valeur={c.id}>{v}</span> : null}
        <span className="v2-pm-chev" aria-hidden="true">{chevron}</span>
      </RangeeTouchable>
    );
  };
  // « Mon compte » : la carte (l'avatar, le nom de la catégorie, l'adresse de connexion), un toucher l'ouvre.
  const carteCompte = (c) => (
    <button key={c.id} type="button" className="vg-carte vg-pm-moi" data-categorie-ouvrir={c.id} data-vue="compte" data-categorie-contient={` ${c.ids.join(' ')} `} onClick={() => ouvrirCategorie(c.id)}>
      <span className="vg-pm-av" aria-hidden="true">{AUTH.user ? <AvatarCompte key={AUTH.user.id} owner={AUTH.user.id} headers={enTeteSession} lettre={String(AUTH.user.email || '?').slice(0, 1).toUpperCase()}/> : <Icon name={c.ic} size={20}/>}</span>
      <span className="vg-pm-moi-txt"><b>{titreCat(c.id)}</b><span className="vrm-sensible">{AUTH.user ? AUTH.user.email : tr(`parametres.cat.${c.id}.desc`)}</span></span>
      {/* L'offre (Pro · Solo) : la même source que la colonne de l'ordinateur (`reglePlanCourante`) ; pas su ⇒ rien. */}
      {(() => { const pl = (reglePlanCourante() || {}).plan; const o = PLANS_NOMMES.includes(pl) ? tr('offres.nom.' + pl) : ''; return o ? <span className="vg-pm-moi-val" data-moi-offre={pl}>{o}</span> : null; })()}
      {chevron}
    </button>
  );
  // Ce qui se pose en tête d'une catégorie (et seulement là) : le profil et la double vérification dans
  // « Mon compte », ce qui reste à terminer (adresses e-mail) dans « Mes plateformes ».
  const teteCategorie = (id) => {
    // (23 déc.) Un site sans réglage propre (Leboncoin, Vestiaire : « Bientôt ») le DIT, jamais une page vide ; et les autres renvoient au général.
    if (/^site-/.test(String(id))) { const c = catsSite.find((x) => x.id === id); return <p className="vrm-pm-site-note" data-reglages-site-note={c && c.ids.length ? 'general' : 'vide'} style={{ color: C.muted, margin: '4px 0 12px' }}>{tr(c && c.ids.length ? 'esp.r.note' : 'esp.r.vide')}</p>; }
    if (id === 'compte') return <>{AUTH.user ? profil : null}</>;   /* (21 nov., ux-reglages, CLAUDE.md §2.10) la carte « Protège ton compte » (un reproche récurrent) n’est plus montrée : la rangée « Double vérification · Désactivée › » dit l’état */
    if (id === 'plateformes') return <div className="vrm-pf-set-afaire" data-pf-set-afaire=""><ActionsReglages comptes={comptes||[]} onOuvrir={id2=>id2==='comptes'?setTab('vintedaccounts'):id2==='adresses'?(ouvrirEmailsRelier('reception'),setTab('emails')):allerAuReglage(id2)}/></div>;
    return null;
  };
  // (6 déc., Paramètres 3/4 — Julien : « que tout soit beaucoup plus clair, réorganise ») Le premier écran : la carte du
  // compte (l'adresse, l'offre) et « Tout va bien ? » en tête, puis trois rubriques : ce qui sert chaque jour, l'affichage,
  // ce qu'on ouvre rarement. Les mêmes catégories, les mêmes `data-categorie-ouvrir`, le même geste — rien n'est retiré.
  const SECTIONS_PM = SECTIONS_PARAMETRES;   // src/parametres/categories.js
  // (9 déc., v4) L'ordre de la maquette 25 ; une catégorie qu'elle ne nomme pas vient à la fin (jamais perdue).
  const ordreV4 = (liste) => [...ORDRE_V4.map((id) => liste.find((c) => idV2(c.id) === id)).filter(Boolean), ...liste.filter((c) => c.id !== 'compte' && !/^site-/.test(c.id) && !ORDRE_V4.includes(idV2(c.id)))];
  const sectionsPm = (liste) => {
    const places = new Set(['compte', ...SECTIONS_PM.flatMap(([, ids]) => ids)]);
    const restes = liste.filter((c) => !places.has(idV2(c.id)));
    return SECTIONS_PM.map(([s, ids], i) => [s, [...liste.filter((c) => ids.includes(idV2(c.id))), ...(i === SECTIONS_PM.length - 1 ? restes : [])]]).filter(([, cs]) => cs.length);
  };
  const offreCompte = () => { const pl = (reglePlanCourante() || {}).plan; return PLANS_NOMMES.includes(pl) ? tr('offres.nom.' + pl) : ''; };
  const avatarMoi = (c, taille) => (AUTH.user ? <AvatarCompte key={AUTH.user.id} owner={AUTH.user.id} headers={enTeteSession} lettre={String(AUTH.user.email || '?').slice(0, 1).toUpperCase()}/> : <Icon name={c.ic} size={taille}/>);
  // La carte du compte : l'avatar, l'adresse de connexion, « Mon compte · Solo » (l'offre : `reglePlanCourante`, pas su ⇒ rien).
  // (23 déc., parametres-coherence) Sous l'adresse : le NOM de l'offre seul (« Compte et abonnement · … » coupait les deux lignes à 390).
  const texteMoi = (c) => { const o = offreCompte(); const prenom = String(load('vrm_prenom', '') || '').trim(); return <><span className="vrm-pm-moi-mail vrm-sensible" data-moi-adresse="">{AUTH.user ? (prenom || String(AUTH.user.email || '').split('@').map((m, i) => i ? <React.Fragment key={i}><wbr/>@{m}</React.Fragment> : m)) : titreCat(c.id)}</span><span className="vrm-pm-moi-sous" data-moi-offre={o ? o.toLowerCase() : ''}>{AUTH.user ? (o || titreCat(c.id)) : tr(`parametres.cat.${c.id}.desc`)}</span></>; };
  const rangeeMoiV2 = (c) => (
    <RangeeTouchable key={c.id} className="v2-pm-rangee vrm-pm-moi" onClick={() => ouvrirCategorie(c.id)} attrs={{ 'data-categorie-ouvrir': c.id, 'data-vue': 'compte', 'data-categorie-contient': ` ${c.ids.join(' ')} ` }}>
      <span className="v2-pm-ic v2-pm-av" aria-hidden="true" data-pm-cat={c.id}>{avatarMoi(c, 18)}</span>
      <span className="v2-pm-lib vrm-pm-moi-txt">{texteMoi(c)}</span>
      <span className="v2-pm-chev" aria-hidden="true">{chevron}</span>
    </RangeeTouchable>
  );
  const ligneMoi = (c, { surClic, actif } = {}) => ligneSommaire({ cle: c.id, classe: ' vrm-pm-moi', surClic, actif, attrs: { 'data-categorie-ouvrir': c.id, 'data-vue': 'compte', 'data-categorie-contient': ` ${c.ids.join(' ')} ` },
    tuile: <span className="vrm-pm-cat-ic" aria-hidden="true" data-pm-cat={c.id}>{avatarMoi(c, 17)}</span>,
    lib: <span className="vrm-set-lib vrm-pm-moi-txt">{texteMoi(c)}</span> });
  // « Tout va bien ? » : la porte du panneau (comptes relus, extensions à jour, contrôle de la nuit). Une alerte ⇒ c'est elle qui parle.
  const toutVaBienV2 = () => (chosesAlerte.length ? null : (
    <RangeeTouchable key="toutvabien" className="v2-pm-rangee" onClick={() => allerAuReglage('toutvabien')} attrs={{ 'data-pm-toutvabien': '' }}>
      <span className="v2-pm-ic" aria-hidden="true" data-pm-cat="toutvabien"><Icon name="heart" size={18}/></span>
      <span className="v2-pm-lib">{tr('reglages.toutvabien.lib')}</span>
      <span className="v2-pm-chev" aria-hidden="true">{chevron}</span>
    </RangeeTouchable>
  ));
  const ligneToutVaBien = () => (chosesAlerte.length ? null : ligneSommaire({ cle: 'toutvabien', attrs: { 'data-pm-toutvabien': '' }, surClic: () => allerAuReglage('toutvabien'),
    tuile: <span className="vrm-pm-cat-ic" aria-hidden="true" data-pm-cat="toutvabien"><Icon name="heart" size={17}/></span>,
    lib: <span className="vrm-set-lib"><b style={{color:C.text}}>{tr('reglages.toutvabien.lib')}</b></span> }));
  const titreSection = (s, cls) => <h3 key={`h-${s}`} className={cls} data-pm-section={s}>{tr(`parametres.sec.${s}`)}</h3>;
  // ── LA v4 : une rangée qui ouvre une sous-page (comme un panneau : `data-sous-ouvrir`), la carte « Photo et prénom » de
  // « Mon compte » (maquette 26), les pilules du thème en tête d'« Apparence » (maquette 40), et les groupes d'une page.
  const rangeeSousPageV4 = (k) => {
    const sp = SOUS_PAGES_V4[k];
    if (k === 'mon-profil') return (
      <button key={k} type="button" className="vrm-set-ligne vrm-pm4-moi" data-reglage-id={k} data-sous-ouvrir={k} aria-haspopup="true" onClick={() => ouvrirSous(k)}>
        <span className="vrm-pm4-av" aria-hidden="true">{AUTH.user ? <AvatarCompte key={AUTH.user.id} owner={AUTH.user.id} headers={enTeteSession} lettre={String(AUTH.user.email || '?').slice(0, 1).toUpperCase()}/> : <Icon name="compte" size={18}/>}</span>
        {/* (15 déc., revue-parfaite-c) À l'ordinateur, la carte du compte est DÉJÀ à gauche (« banc@… · Mon compte ») : ici, la
            rangée dit seulement ce qu'elle ouvre, l'adresse n'est pas écrite deux fois. */}
        {etroit ? <span className="vrm-set-lib"><b className="vrm-sensible">{AUTH.user ? AUTH.user.email : tr(sp.titre)}</b><small className="vrm-pm4-sous">{tr(sp.titre)}</small></span>
          : <span className="vrm-set-lib" data-pm4-moi-court=""><b>{tr(sp.titre)}</b></span>}
        {chevron}
      </button>
    );
    return ligne({ id: k, type: 'panneau', ic: sp.ic, lib: tr(sp.titre), val: null, data: { 'data-v4-sous-page': k } });   // (29 déc., revue-parametres #37) plus « 50 / h » : la cadence n'est plus dans cette sous-page (Réglages Vinted)
  };
  const groupesV4 = (gs) => gs.map((g) => (
    <section key={g.id} className="vrm-set-groupe vrm-pm4-groupe" data-groupe-reglages={g.id}>
      {g.titreCle ? <h3 className="vrm-set-titre">{tr(g.titreCle)}</h3> : null}
      <div className="vrm-set-liste" data-pm4-liste="">{g.items.map((it) => (it.v4page ? rangeeSousPageV4(it.id) : ligne(it)))}</div>
    </section>
  ));
  const piluleTheme = () => {
    if (!onApparence) return null;
    const choix = ORDRE_APPARENCE.concat(apparence === 'soir' ? ['soir'] : []).filter((m) => APPARENCES.includes(m));
    return (
      <div className="vrm-pm4-theme" role="radiogroup" aria-label={tr('reglages.apparence.lib')} data-reglage-id="apparence" data-reglage-apparence={apparence || ''} data-apparence-choix={apparence || ''}>
        {choix.map((m) => <BoutonNatif key={m} variante="texte" className={'vrm-pm4-pilule' + (apparence === m ? ' is-actif' : '')} onClick={() => onApparence(m)} attrs={{ role: 'radio', 'aria-checked': apparence === m, 'data-apparence': m, 'data-apparence-coche': apparence === m ? '1' : '0', 'data-reglage-sombre': m === 'sombre' ? (dark ? 'on' : 'off') : undefined }}>{nomApparence(m)}</BoutonNatif>)}
      </div>
    );
  };
  // Le corps d'une sous-page v4 (appelé au rendu de son panneau : une déclaration, hissée).
  function corpsSousPageV4(k) {
    return <div className="vrm-pm4-page" data-v4-page={k}>{k === 'mon-profil' && AUTH.user ? profil : null}{(() => { const gs = groupesSousPageV4(k, itemsV4); return <>{boutonAide(gs.flatMap((g) => g.items))}<div className="pr-groupes" data-pr-groupes={gs.length}>{groupesV4(gs)}</div></>; })()}</div>;
  }
  const ecranCategorie = (c, { avecTitre }) => {
    const v4 = dispositionV4(idV2(c.id), c.ids, itemsV4);
    return (
    <section key={c.id} id={`parametres-${c.id}`} className={'vrm-pm-cat' + (v4 ? ' vrm-pm4-cat' : '')} data-categorie-ecran={c.id}>
      {avecTitre ? <div className="pr-tete"><h2 className="vrm-pm-cat-h" style={{color:C.text}}>{v4 ? null : <span className="vrm-pm-cat-ic" aria-hidden="true" data-pm-cat={c.id}><Icon name={c.ic} size={17}/></span>}{titreCat(c.id)}</h2>{boutonAide(v4 ? v4.flatMap((g) => g.items).map((it) => (it.v4page ? null : it)) : c.groupes.flatMap((g) => g.items))}</div> : boutonAide(v4 ? v4.flatMap((g) => g.items).map((it) => (it.v4page ? null : it)) : c.groupes.flatMap((g) => g.items))}
      {v4 ? <>{idV2(c.id) === 'apparence' ? piluleTheme() : null}{idV2(c.id) === 'plateformes' && !q ? <div className="pmc-connexions" data-pmc-connexions=""><React.Suspense fallback={null}><ConnexionsTout comptesVinted={comptes}/></React.Suspense></div> : null}{idV2(c.id) === 'aide' && !q ? <div className="vrm-pm4-alerte" data-pm4-alerte=""><AlerteParametresVue choses={chosesAlerte} publie={aReglerPublie} onVoir={()=>allerAuReglage('toutvabien')}/></div> : null}<div className="pr-groupes" data-pr-groupes={v4.length}>{groupesV4(v4)}</div></> : <>
      {c.expert && <p className="vrm-pm-expert" data-reglages-expert="" style={{color:C.muted}}>{tr('parametres.expert')}</p>}
      {teteCategorie(c.id)}
      {c.groupes.map((g) => groupe({ id: g.id, titre: g.titreCle ? tr(g.titreCle) : (g.titre || null), items: g.items, pied: g.pied }))}</>}
    </section>
    );
  };
  const q = rechercheDifferee.trim();
  // La recherche : dans TOUTES les catégories (avant : l'onglet « Réglages » seul) ; le nom de la
  // catégorie et celui du groupe comptent (« argent » trouve le statut, l'URSSAF, les prix d'achat).
  const resultats = q ? filtrerReglages((designV2 ? catsV2 : [...categories, ...catsSite]).flatMap((c) => c.groupes.map((g) => ({ id: g.id, titre: [titreCat(c.id), g.titreCle ? tr(g.titreCle) : (g.titre || '')].filter(Boolean).join(' · '), items: g.items }))), q) : null;
  const nTrouves = resultats ? resultats.reduce((n, g) => n + g.items.length, 0) : 0;
  const catOuverte = etroit && cat ? (designV2 ? catsV2.find((c) => c.id === idV2(cat)) : [...categories, ...catsSite].find((c) => c.id === cat)) || null : null;
  // (22 nov., bugs-totale) La barre du haut du téléphone disait « ‹ Menu » au-dessus du « ‹ Paramètres » de la page (deux
  // retours, deux destinations). Une page de Paramètres ouverte le dit à la barre, qui porte alors SON retour (le même
  // libellé, le geste retour) ; celui de la page se tait au téléphone (styles-reglages.css).
  const pageReglages = etroit && (ouvert || (catOuverte && !q)) ? (ouvert ? titreRetour : tr('ecran.settings')) : '';
  // (8 déc., v3 — Julien : « aucun ancien design ») La barre du haut du téléphone porte aussi le TITRE de la page ouverte (la tête v3 :
  // le titre dans la barre, plus un grand titre sous elle) : le nom du panneau, de la catégorie, sinon « Paramètres ».
  const titrePageReglages = pageReglages ? (ouvert ? (ouvert.titrePage || (typeof ouvert.lib === 'string' ? ouvert.lib : '')) : catOuverte ? titreCat(catOuverte.id) : '') : '';
  // (9 déc., v4) Le rond « ‹ » de la barre (App.jsx) est LE retour d'une page ou d'une sous-page au téléphone : il porte
  // `data-categorie-retour` / `data-sous-retour` (le niveau ouvert, publié ici) et ferme par l'événement `vrm:reglages-retour`
  // (un cran : le panneau, puis la catégorie) — même ouverte par un lien, sans entrée d'historique.
  const niveauReglages = ouvert ? 'sous' : catOuverte && !q ? 'cat' : '';
  // (9 déc., maquette v4 39) Notifications : les réglages du téléphone (activer, « Me prévenir ») DANS la page, en tête — le panneau
  // monté (jamais paresseux) est simplement montré là, avant la liste (`order` : src/natif/v4-parametres.css).
  const pushDansPage = !!(etroit && !q && !ouvert && catOuverte && idV2(catOuverte.id) === 'notifications');
  const retourRef = React.useRef(null);
  retourRef.current = () => { if (ouvert) fermerSous(); else if (catOuverte) fermerCategorie(); };
  React.useEffect(() => { const f = () => { try { retourRef.current && retourRef.current(); } catch (_) {} }; window.addEventListener('vrm:reglages-retour', f); return () => window.removeEventListener('vrm:reglages-retour', f); }, []);
  // (9 déc., rien-ne-bouge) Dans la MÊME image que la page ouverte (effet de mise en page) : avant, la barre gardait « Paramètres »
  // une image, puis le titre de la catégorie (deux lignes) poussait toute la page de 41 px (banc rien-ne-bouge).
  React.useLayoutEffect(() => { try { window.__vrmPageReglages = pageReglages || ''; window.__vrmTitreReglages = titrePageReglages || ''; window.__vrmNiveauReglages = niveauReglages; window.dispatchEvent(new Event('vrm:page-reglages')); } catch (_) {} }, [pageReglages, titrePageReglages, niveauReglages]);
  React.useEffect(() => () => { try { window.__vrmPageReglages = ''; window.__vrmTitreReglages = ''; window.__vrmNiveauReglages = ''; window.dispatchEvent(new Event('vrm:page-reglages')); } catch (_) {} }, []);

  // (12 déc., parametres-propres) LE SOMMAIRE DE L'ORDINATEUR, une fonction : il reste à gauche quand un réglage est OUVERT (avant,
  // Imprimante, Tout va bien, Abonnement… quittaient les deux volets pour une page seule). Toucher une catégorie referme le réglage.
  const sommaireBureau = () => (
    <nav className="vrm-pm-sommaire" aria-label={tr('ecran.settings')}>
      {(() => {
        const liste = designV2 ? catsV2 : categories;
        const actifId = ouvert && catDuPanneau ? (designV2 ? idV2(catDuPanneau) : catDuPanneau) : null;
        const opts = (c) => ({ actif: actifId ? actifId === c.id : designV2 ? !!(catActive || cat) && idV2(catActive || cat) === c.id : catActive === c.id, surClic: () => { aNavigue.current = true; if (ouvert) setSous(null); setCatActive(c.id);
          // (27 déc.) Une seule catégorie est à l'écran : on remonte d'un coup, jamais un défilement qui glisse encore sous le toucher suivant.
          if (designV2) { try { racine.current && racine.current.scrollIntoView({ block: 'start' }); } catch (_) {} return; }
          setTimeout(() => { try { const el = document.getElementById(`parametres-${c.id}`); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, 0); } });
        const auDebut = !ouvert && !catActive && !cat;
        return <div className="vrm-pm-sommaire-groupes" data-categories-reglages="" data-onglets-reglages="">
          {/* (26 déc., refonte) La page d'accueil : l'état de tout, d'un coup d'œil. */}
          {designV2 ? <div className="vrm-set-liste">{ligneSommaire({ cle: 'accueil', attrs: { 'data-pr-accueil-ouvrir': '' }, actif: auDebut, surClic: () => { setSous(null); setCat(null); setCatActive(null); },
            tuile: <span className="vrm-pm-cat-ic" aria-hidden="true" data-pm-cat="accueil"><Icon name="gear" size={17}/></span>, lib: <span className="vrm-set-lib"><b style={{color:C.text}}>{tr('pr.accueil')}</b></span> })}</div> : null}
          {liste.filter((c) => c.id === 'compte').map((c) => <div key="moi" className="vrm-set-liste" data-pm-moi="">{ligneMoi(c, opts(c))}</div>)}
          <div className="vrm-set-liste" data-pm-liste="v4">{ordreV4(liste).map((c) => ligneCategorie(c, opts(c)))}</div>
        </div>;
      })()}
    </nav>
  );
  const bureauPanneau = !!ouvert && !etroit;
  // ── (26 déc., refonte) LA PAGE D'ACCUEIL et le « ? » d'une page : src/parametres/Apercu.jsx ──
  const catsVues = designV2 ? catsV2 : categories;
  const allerCategorie = (id) => { aNavigue.current = true; if (etroit) ouvrirCategorie(id); else { setSous(null); setCatActive(id); try { racine.current && racine.current.scrollIntoView({ block: 'start' }); } catch (_) {} } };
  const existeCat = (id) => catsVues.some((c) => c.id === id);
  const nAuto = automatismesAllumes(load, bleamDeReglages);
  const casesEtat = [
    MULTI_USER && AUTH.user ? { cle: 'offre', nom: tr('pr.e.offre'), valeur: offreCompte(), onClick: () => allerAuReglage('abonnement') } : null,
    existeCat('plateformes') ? { cle: 'comptes', nom: tr(nComptes || !(comptes || []).length ? 'pr.e.comptes' : 'pr.e.comptesVinted'), valeur: nComptes ? String(nComptes) : (comptes || []).length ? String(comptes.length) : null, onClick: () => allerCategorie('plateformes') } : null,
    // (29 déc., revue-parametres #12) Le nombre se lit sur l'écran « Automatismes » (la même règle `automatismesAllumes`) : la case
    // l'ouvre. Avant, elle ouvrait la catégorie Extension, où ce nombre ne figurait plus (la rangée est partie dans Réglages Vinted).
    existeCat('extension') ? { cle: 'automatismes', nom: tr('pr.e.automatismes'), valeur: nAuto == null ? null : String(nAuto), onClick: () => setTab('automatisations') } : null,
    existeCat('securite-donnees') ? { cle: 'sauvegarde', nom: tr('pr.e.sauvegarde'), valeur: derniereSauvegarde.t ? (derniereSauvegarde.days === 0 ? tr('commun.aujourdhui') : derniereSauvegarde.days === 1 ? tr('commun.hier') : tr('commun.ilYaJours', { n: derniereSauvegarde.days })) : tr('pr.e.jamais'), onClick: () => allerCategorie('securite-donnees') } : null,
    existeCat('aide') ? { cle: 'regler', nom: tr('pr.e.regler'), vif: !!(aReglerPublie && aReglerPublie.n > 0), valeur: aReglerPublie && Number.isFinite(aReglerPublie.n) ? String(aReglerPublie.n) : null, onClick: () => allerAuReglage('toutvabien') } : null,
  ].filter(Boolean);
  const accueilBureau = () => (
    <div className="pr-accueil" data-pr-accueil="">
      <Etats cases={casesEtat}/>
      <div className="pr-cartes">
        {ordreV4(catsVues).map((c) => {
          const lignes = (APERCU_V4[idV2(c.id)] || []).map((id) => (c.ids.includes(id) ? itemsV4.get(id) : null)).filter((it) => it && it.type !== 'el').slice(0, ACCUEIL_LIGNES);
          return <CarteCategorie key={c.id} id={c.id} nom={titreCat(c.id)} icone={<Icon name={c.ic} size={17}/>} chevron={chevron} contient={` ${c.ids.join(' ')} `} onOuvrir={() => allerCategorie(c.id)}>{lignes.length ? lignes.map(ligne) : null}</CarteCategorie>;
        })}
      </div>
    </div>
  );
  // Le « ? » n'existe que là où il y a quelque chose à lire.
  const boutonAide = (items) => (items.some((it) => it && typeof it.desc === 'string' && it.desc)
    ? <BoutonAide ouvert={aideOn} nom={tr('pr.aide')} mot={tr('natif.pourquoi')} onClick={() => setAideOn((v) => !v)}/> : null);
  // (29 déc., revue compte) Sécurité des données, Équipe, Appareils, Double vérification, Journal : `paresseux` (aucune ligne de
  // réglage lue, seulement leurs appels au réseau) — montés à l'ouverture, plus à chaque visite de Paramètres.
  // (1er janv. 2027) CHAQUE panneau se monte quand on l'ouvre (src/parametres/monterPanneau.js), plus tous cachés à l'arrivée : ouvrir
  // Paramètres sur iPhone en montait une soixantaine (≈ 120 fichiers chargés, 2,3 à 3,3 s). Ouvert une fois, il reste monté (sa saisie aussi).
  if (ouvert) panneauxVus.current.add(ouvert.id);
  const panneauxRendus = panneaux.map(it=>!panneauMonte(it, { ouvert: ouvert ? ouvert.id : '', vus: panneauxVus.current, veille: veillePrete, pushDansPage }) ? null : <div key={it.id} hidden={!(ouvert && ouvert.id===it.id) && !(it.id === 'push' && pushDansPage)} data-sous-ecran={it.id} data-pm4-dans-page={it.id === 'push' && pushDansPage ? '' : undefined} className={it.titreInterne?'vrm-set-sans-titre':undefined}>
        {contenuPanneau(it,false)}
        {APRES_PANNEAU_V4[it.id] ? groupesV4([{ id: `v4-apres-${it.id}`, titreCle: null, items: APRES_PANNEAU_V4[it.id].map((id) => itemsV4.get(id)).filter(Boolean) }].filter((g) => g.items.length)) : null}
      </div>);
  return (
    <div ref={racine} className="vrm-set vrm-pm" data-espace="autres" data-reglages-disposition={etroit ? 'telephone' : 'ordinateur'} data-pm4-push-dans-page={pushDansPage ? '' : undefined} data-sous-ecran-ouvert={ouvert ? ouvert.id : ''}
      data-parametres="" data-categorie-ouverte={catOuverte ? catOuverte.id : ''} data-recherche-active={q ? '1' : ''} data-pr-aide-on={aideOn ? '1' : '0'}
      style={{'--vrm-set-filet': C.border, '--vrm-set-appui': `${C.text}0a`}}>
      {/* (17 nov., accessibilité WCAG 1.3.1) L'écran avait des h2/h3 mais aucun h1 : le titre de l'écran, lu seulement. */}
      <h1 className="vrm-sr-seul" data-reglages-h1="">{tr('ecran.settings')}</h1>
      {parcoursPro ? <ParcoursVintedPro ouverte={parcoursPro} onFermer={() => setParcoursPro(false)} paysPose={paysLu(load(CLE_PAYS, null))} paysNom={nomPays(paysR, localeCourante())}
        regime={regimeFiscal()} regimeNom={valRegime}
        ouvrir={(id) => { setParcoursPro(false); if (id === 'factures') { setTab('invoices'); return; } if (id === 'compte') { setTab('vintedaccounts'); return; } DEMANDE_REGLAGE_SOUS.id = id === 'pays' ? 'pays' : 'regime'; try { window.dispatchEvent(new Event('vrm:reglage-sous')); } catch (_) {} }}/> : null}
      {/* (23 nov., robot chaque-bouton) Une catégorie ou un panneau ouvert est une page POUSSÉE : le geste retour du téléphone
          (bord gauche, Android) la referme — avant, il quittait Paramètres entier (vers l'écran d'avant). Une entrée par niveau,
          posées dans l'ordre (catégorie puis panneau) : le retour referme d'abord le panneau, puis la catégorie. */}
      {catOuverte && !q && pousse.cat ? <FermeAuRetour key="pm-cat" fermer={fermerCategorie}/> : null}
      {ouvert && pousse.sous ? <FermeAuRetour key="pm-sous" fermer={fermerSous}/> : null}
      {/* (5 nov., chantier H) Appelée, pas montée : `<AcctSheet/>` était un composant
          RECRÉÉ à chaque rendu — chaque lettre tapée remontait la feuille. */}
      {AcctSheet()}
      {signaler && <SignalerProblemeFeuille onClose={()=>setSignaler(false)}/>}
      {support && <EcrireSupportFeuille depuis="reglages" onClose={()=>setSupport(false)}/>}
      {feuilleVentesEmail && <FeuilleGuideVentesEmail ouverte onFermer={()=>setFeuilleVentesEmail(false)} onAdresseVrm={()=>{ setFeuilleVentesEmail(false); setFeuilleAdresseVrm(true); }}/>}
      {feuilleAdresseVrm && <FeuilleAdresseVrm headers={sbAuth} FermeAuRetour={FermeAuRetour} proprio={proprioInst===true} onBoite={()=>setTab('emails')} onFermer={()=>setFeuilleAdresseVrm(false)}/>}
      {/* (22 nov., bugs-totale) Au téléphone, une catégorie ou un panneau ouvert est une page POUSSÉE : le geste retour de
          l'iPhone la referme (avant : il quittait Paramètres pour le Menu, la catégorie perdue). UNE entrée tant qu'une page
          est ouverte (passer de la catégorie à un de ses panneaux n'en ajoute pas ; le retour revient d'un cran). */}
      {/* (4 déc., A4, robot chaque-bouton) … seulement pour une page ouverte d'un TOUCHER ici (règle du 23 nov. ci-dessus) : ouverte par
          un lien (Menu → « Langue », un conseil, la cloche), elle n'a pas d'entrée — le retour ramène d'où l'on vient (il fallait
          trois retours pour revenir au Menu : panneau, catégorie, Paramètres). Banc reglages-lien-retour. */}
      {etroit && !q && (ouvert || catOuverte) && (pousse.cat || pousse.sous) ? <FermeAuRetour fermer={() => { if (ouvert) fermerSous(); else fermerCategorie(); }}/> : null}
      {bureauPanneau ? (
        // (12 déc., parametres-propres) ORDINATEUR, un réglage ouvert : les DEUX volets restent (le sommaire à gauche, le réglage à droite).
        <div className="vrm-pm-bureau" data-pm-bureau-panneau={ouvert.id}>
          {sommaireBureau()}
          <div className="vrm-pm-contenu">
            <div className="vrm-set-nav ux-pm-barre" data-ux-pm-barre="">
              <BoutonNatif variante="texte" className="vrm-set-retour ux-pm-retour" icone={<GlypheNatif nom="chevron" taille={22} className="n-barre-retour-fleche"/>} onClick={fermerSous} attrs={{ 'data-sous-retour': '', 'aria-label': tr('natif.retourVers', { ecran: titreRetour }) }}>{titreRetour}</BoutonNatif>
              <StatutSauvegardeReglages/>
            </div>
            <h2 className="vrm-set-h1 vrm-set-sous-h ux-pm-titre" data-ux-pm-titre="">{ouvert.lib}</h2>
            {panneauxRendus}
          </div>
        </div>
      ) : ouvert ? (
        // ── LE PANNEAU D'UN RÉGLAGE : « ‹ sa catégorie » (téléphone) ou « ‹ Paramètres » ──
        // (21 nov., ux-reglages, audit design n° 34) UN retour : « ‹ Paramètres » (ou « ‹ sa catégorie ») en texte accent,
        // comme une page poussée native (`n-barre-retour`), puis le grand titre — plus de rond gris ni de fil d'Ariane.
        <><div className="vrm-set-nav ux-pm-barre" data-ux-pm-barre="">
          <BoutonNatif variante="texte" className="vrm-set-retour ux-pm-retour" icone={<GlypheNatif nom="chevron" taille={22} className="n-barre-retour-fleche"/>} onClick={fermerSous} attrs={{ 'data-sous-retour': etroit ? undefined : '', 'aria-label': tr('natif.retourVers', { ecran: titreRetour }) }}>{titreRetour}</BoutonNatif>
          {etroit ? <StatutDansLaBande/> : <StatutSauvegardeReglages/>}
        </div>
        <h2 className="vrm-set-h1 vrm-set-sous-h ux-pm-titre" data-ux-pm-titre="">{ouvert.lib}</h2></>
      ) : catOuverte && !q ? (
        // ── UNE CATÉGORIE (téléphone) : « ‹ Paramètres », puis son grand titre ──
        <><div className="vrm-set-nav ux-pm-barre" data-ux-pm-barre="">
          <BoutonNatif variante="texte" className="vrm-set-retour ux-pm-retour" icone={<GlypheNatif nom="chevron" taille={22} className="n-barre-retour-fleche"/>} onClick={fermerCategorie} attrs={{ 'data-categorie-retour': etroit ? undefined : '', 'aria-label': tr('natif.retourVers', { ecran: tr('ecran.settings') }) }}>{tr('ecran.settings')}</BoutonNatif>
          {etroit ? <StatutDansLaBande/> : <StatutSauvegardeReglages/>}
        </div>
        <h2 className="vrm-set-h1 vrm-set-sous-h vrm-pm-cat-titre ux-pm-titre" data-ux-pm-titre="">{titreCat(catOuverte.id)}</h2></>
      ) : (<>
        {/* (14 nov., refonte visible — AJOUT 3.8) Le titre et son « ? ». Puis la RECHERCHE, en haut, comme les Réglages d'iOS. */}
        <div className="vrm-set-tete"><h2 className="vrm-set-h1" style={{color:C.text}} aria-hidden="true" data-titre-visuel="">{tr('ecran.settings')}</h2>{PHRASES_ECRAN.settings ? <span className="vrm-pf-set-aide" data-phrase-ecran="settings" title={phraseEcranLangue('settings', null, langueCourante(), tr)}><AideEcran cle="settings"/></span> : null}{etroit ? <StatutDansLaBande/> : <StatutSauvegardeReglages/>}</div>
        <ChampRecherche valeur={rechercheReglage} onChange={setRechercheReglage} placeholder={designV2 ? tr('v2.pm.chercher') : tr('parametres.recherche.placeholder')} label={tr('reglages.recherche.label')} micro voix="brut" className="vrm-set-recherche" data-recherche-reglages=""/>
        <ReglagesPasLus/>
        {/* (22 déc., canal test) la nouveauté d'ESSAI du canal : vue des testeurs seuls (src/canal/CanalTesteur.jsx). */}
        <EssaiCanal entetes={enTeteSession}/>
      </>)}


      {!ouvert && <>
        {/* Sans session : la porte vers l'écran de connexion, tout de suite (jamais derrière une catégorie). */}
        {MULTI_USER && !AUTH.user && !catOuverte && profil}
        {/* « Tout va bien ? » en tête QUAND quelque chose ne va pas : une rangée ambre, un geste. */}
        {/* (9 déc., maquette 25) Plus de rangée d'alerte en tête : elle ouvre la page Aide (au-dessus de « Tout va bien ? »).
            Seul le DOM d'avant (échafaudage des bancs, src/designV2/reglage.js) la garde ici. */}
        {!designV2 && !catOuverte && !q && <AlerteParametresVue choses={chosesAlerte} publie={aReglerPublie} onVoir={()=>allerAuReglage('toutvabien')}/>}
        {q ? (
          resultats.length ? <>
            <p className="vrm-settings-search-info" role="status" data-recherche-trouves={nTrouves} style={{color:C.muted}}>{tr('reglages.recherche.trouves', { n: nTrouves })}</p>
            {designV2 ? <div className="v2-pm-liste" data-v2-pm-resultats="">{resultats.flatMap((g) => g.items).filter((it) => it && it.lib).map((it) => (
              <RangeeTouchable key={it.id} className="v2-pm-rangee" onClick={() => allerARangee(it.id)} attrs={{ 'data-v2-pm-resultat': it.id }}>
                <span className="v2-pm-lib">{it.lib}</span>
                {sectionDeRangee(it.id) ? <span className="v2-pm-val">{tr('v2.pm.trouve', { section: titreCat(sectionDeRangee(it.id)) })}</span> : null}
                <span className="v2-pm-chev" aria-hidden="true">{chevron}</span>
              </RangeeTouchable>))}</div> : resultats.map(groupe)}
          </> : <div role="status" className="vrm-set-rien" data-recherche-trouves="0" style={{color:C.muted,fontSize:13}}><p style={{margin:'0 0 4px'}}>{tr('reglages.recherche.rien', { q })}</p><Bouton variante="discret" onClick={()=>setRechercheReglage('')}>{tr('reglages.recherche.effacer')}</Bouton></div>
        ) : etroit ? (
          catOuverte ? ecranCategorie(catOuverte, { avecTitre: false }) : (
            // ── LE PREMIER ÉCRAN (téléphone) : les catégories, « Sécurité des données » (expert) à part ──
            // (15 nov., maquette « Verre dépoli » validée : « Tuiles plutôt qu'une longue liste : tout tient sur un
            // écran ») « Mon compte » en carte, puis les neuf autres catégories en tuiles (trois par rangée) ; « Sécurité
            // des données » (expert) en dernière tuile. Les mêmes `data-categorie-ouvrir`, le même geste.
            designV2 ? (
            // (17 nov., nouveau design · phase 2) La liste groupée d'iOS : « Compte » (la carte), « Réglages » (les catégories en
            // rangées : icône, nom, valeur, chevron — `ligneCategorie`, le même geste), « Avancé » (Sécurité des données).
            <section className="vrm-pm-racine v2-pm-racine" data-v2-parametres="">
              <div data-categories-reglages="" data-onglets-reglages="">
                {catsV2.filter((c) => c.id === 'compte').map((c) => <div key="moi" className="v2-pm-liste" data-pm-moi="">{rangeeMoiV2(c)}</div>)}
                {/* (9 déc., maquette 25) UNE liste : les huit catégories, sans rubrique ni phrase ; « Tout va bien ? » est dans Aide. */}
                {/* (26 déc., refonte) L'état d'abord (trois cases), puis les mêmes catégories en trois cadres courts, sans phrase. */}
                <Etats cases={casesEtat.filter((c) => ['comptes', 'automatismes', 'regler'].includes(c.cle))}/>
                <div className="pr-listes" data-v2-pm-sections={catsV2.length} data-pm-liste="v4">{sectionsPm(ordreV4(catsV2)).map(([s, cs]) => <div key={s} className="v2-pm-liste" data-pm-section={s}>{cs.map(rangeeCatV2)}</div>)}</div>
                {/* (4 déc., A4) La rangée « Automatisations · dans l'extension » est dans SA catégorie « Automatismes et offres ». */}
              </div>
            </section>
            ) :
            <section className="vrm-pm-racine vg-pm-racine">
              <div className="vg-pm-cats" data-categories-reglages="" data-onglets-reglages="">
                {categories.filter((c) => c.id === 'compte').map((c) => carteCompte(c))}
                <div className="vg-pm-grille">
                  {categories.filter((c) => c.id !== 'compte' && !c.expert).concat(categories.filter((c) => c.expert)).map((c) => tuileCategorie(c))}
                </div>
              </div>
            </section>
          )
        ) : (
          // ── ORDINATEUR : le sommaire collant à gauche, toutes les catégories à droite ──
          <div className="vrm-pm-bureau">
            {sommaireBureau()}
            <div className="vrm-pm-contenu">{designV2
              ? (() => { if (!catActive && !cat) return accueilBureau(); const c = catsV2.find((x) => x.id === idV2(catActive || cat)) || catsV2[0]; return c ? <div data-v2-pm-section={c.id}>{ecranCategorie(c, { avecTitre: true })}</div> : null; })()
              : (/^site-/.test(String(catActive || '')) ? catsSite.filter((c) => c.id === catActive) : categories).map((c) => ecranCategorie(c, { avecTitre: true }))}</div>
          </div>
        )}
      </>}
      {bureauPanneau ? null : panneauxRendus}
    </div>
  );
}

// Téléphone (< 768 px) : les panneaux longs passent dans un sous-écran.
// `matchMedia` qui lève ⇒ « pas su » ⇒ la disposition d'ordinateur, où tout
// reste déplié (rien n'est caché sur une mesure ratée).
// (17 déc., audit tablette T1) Le sommaire ET la page côte à côte demandent le contenu large (src/coque.js MQ_CONTENU_LARGE,
// ≥ 1024 px) : à 768 px dans la coque d'ordinateur (iPad en portrait, souris en demi-écran) il ne reste que 468 px à droite de la
// barre latérale — la page ouverte tombait à 94 px. En dessous : le sommaire, puis la page poussée (la disposition du téléphone).
function useEtroitReglages() {
  const q = `not all and ${MQ_CONTENU_LARGE}`;
  const lire = () => { try { return window.matchMedia(q).matches; } catch (_) { return false; } };
  const [v, setV] = React.useState(lire);
  React.useEffect(() => {
    let mq; try { mq = window.matchMedia(q); } catch (_) { return undefined; }
    const maj = () => setV(mq.matches);
    try { mq.addEventListener('change', maj); } catch (_) { return undefined; }
    return () => { try { mq.removeEventListener('change', maj); } catch (_) {} };
  }, []);
  return v;
}
// ⟦← App.jsx #37⟧
// Julien trouvait encore « trop serré » au minimum : on descend plus bas.
// 0,65 fait tenir une fois et demie plus de contenu qu'à 100 %.
// (29 déc., revue-parametres #27) Les noms des tailles passent par tr() (`rp29.zoom.<id>`, 5 langues) : lus au rendu, jamais figés.
const ZOOMS_IDS = [['0.65', 'minus'], ['0.75', 'petit'], ['0.85', 'compact'], ['1', 'normal'], ['1.1', 'grand']];
const zooms = () => ZOOMS_IDS.map(([v, id]) => [v, tr(`rp29.zoom.${id}`)]);
// ⟦← App.jsx #38⟧

// ── TON PRÉNOM ───────────────────────────────────────────────────────────────
// « Bonjour Julien » était écrit en dur dans l'app. Sur une installation neuve
// c'est le prénom de quelqu'un d'autre, sur la première ligne du premier écran.
// Réglage SYNCHRONISÉ (il suit la personne d'un appareil à l'autre) ; vide par
// défaut, et alors l'accueil dit « Bonjour » tout court. On ne le déduit PAS de
// l'email : un prénom inventé est un faux, et un blanc vaut mieux (§5).
// ══════════════════════════════════════════════════════════════════════════
// L'ABONNEMENT (4 octobre) — 12,99 €/mois depuis le 11 octobre (9,99 € avant),
// pour tout le monde sauf le propriétaire
// ══════════════════════════════════════════════════════════════════════════
// Le serveur décide (api/compte.js) : qui est propriétaire (VRM_OWNER_UID), si
// Stripe est branché, si l'abonnement est obligatoire, et le statut — lu dans
// une table que le vendeur ne peut pas écrire. L'app ne fait que l'afficher.
// Le retour de Stripe (`?abonnement=merci|annule`) est capté AU CHARGEMENT :
// la navigation par `?tab=` efface ensuite l'adresse.
// (8 nov.) Lus dans l'adresse D'OUVERTURE (App.jsx) : cet écran est chargé à la demande, après que `goto` a nettoyé l'adresse.
// (29 déc., revue compte) `let` : le retour de Stripe vaut pour la PREMIÈRE visite de Paramètres seulement (remis à '' quand il la
// quitte) — sinon chaque visite rouvrait l'Abonnement, redisait « merci » et relançait l'attente du webhook.
let RETOUR_ABONNEMENT = (() => { try { return new URLSearchParams(RECHERCHE_OUVERTURE).get('abonnement') || ''; } catch (_) { return ''; } })();
// `?vue=compte` : ouvrir les Paramètres sur l'onglet « Mon compte » (retour de
// la page de gestion Stripe, lien direct). Capté au chargement pour la même raison.
let RETOUR_VUE = (() => { try { return new URLSearchParams(RECHERCHE_OUVERTURE).get('vue') || ''; } catch (_) { return ''; } })();
// ⟦← App.jsx #39⟧
// (29 déc., revue compte) « jusqu'au 5 janvier », ou sans date lue « jusqu'à la fin de la période payée / de l'essai » (jamais « jusqu'au la fin »).
// (29 déc., revue abonnement) Par tr() dans les deux cas (`ab29.jusqua.le`).
const jusquA = (fin, essai) => (fin ? tr('ab29.jusqua.le', { date: fin }) : tr(essai ? 'abo.jusqua.finEssai' : 'abo.jusqua.finPeriode'));
// (29 déc., revue compte) Une date illisible ⇒ '' (jamais « Invalid Date ») ; l'heure de Paris, comme la coque (etatAbonnement `dateCourte`).
const dateLisible = (iso) => { const t = Date.parse(iso || ''); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };

// MES FACTURES ET MA CARTE — trois états : `undefined` en cours · `null` pas su
// · `{ factures, carte }` lu. ⚠️ « Pas su » ne s'affiche JAMAIS comme « aucune
// facture » : quelqu'un qui cherche une facture pour sa compta en conclurait
// qu'elle n'existe pas.
async function lireFactures() {
  try {
    const r = await fetch('/api/compte?mode=factures', { headers: enTeteSession(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok && Array.isArray(j.factures) ? { factures: j.factures, carte: j.carte || null, coupees: j.coupees === true } : null;
  } catch (_) { return null; }
}
// Résilier (à la fin de la période payée) ou annuler la résiliation.
async function choisirResiliation(reprendre) {
  try {
    const r = await fetch(`/api/compte?mode=${reprendre ? 'reprendre' : 'resilier'}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: '{}' });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.ok) return { ok: true, annuleFinPeriode: !!j.annuleFinPeriode, finPeriode: j.finPeriode || null };
    return { ok: false, message: (j && j.message) || tr('rp29.stripeMuet') };
  } catch (_) { return { ok: false, message: tr('rp29.pasConnexion') }; }
}
// (23 déc., Julien : « Oui, 1 à 3 mois ») LA PAUSE : la demander (1, 2 ou 3 mois) ou la retirer (« Reprendre maintenant »,
// « Annuler la pause »). Le serveur décide tout (api/_lib/pause-abonnement.js) ; ici, la réponse seulement.
// (29 déc., revue api-sécurité) Un refus de pause se DIT dans la langue de l'écran, par son code (`raison`, sinon `erreur`) —
// jamais la phrase française du serveur. Code inconnu ou « pas su » ⇒ « Rien n'a changé. Réessaie dans un instant. »
const REFUS_PAUSE = { essai: 'essai', impaye: 'impaye', annuel: 'annuel', deja: 'deja', 'six-mois': 'sixMois', prevu: 'prevu', statut: 'statut', aucun: 'aucun', 'sans-pause': 'sansPause', 'non-branche': 'nonBranche', 'pas-a-toi': 'pasAToi' };
const phraseRefusPause = (r) => { const k = REFUS_PAUSE[r && (r.raison || r.erreur)]; return k ? tr('abopause.refus.' + k) : tr('abopause.erreur'); };
async function demanderPause(mois) {
  try {
    const r = await fetch('/api/compte?mode=pause', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ mois }) });
    const j = await r.json().catch(() => ({}));
    return r.ok && j && j.ok ? { ok: true } : { ok: false, raison: (j && j.raison) || null, message: messageServeur(j, '') || null };
  } catch (_) { return { ok: false, message: null }; }
}
async function retirerPause() {
  try {
    const r = await fetch('/api/compte?mode=reprendre-pause', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: '{}' });
    const j = await r.json().catch(() => ({}));
    return r.ok && j && j.ok ? { ok: true, enCours: !!j.enCours } : { ok: false, message: messageServeur(j, '') || null };
  } catch (_) { return { ok: false, message: null }; }
}
const montantLisible = (n, devise) => {
  if (!Number.isFinite(Number(n))) return '—';
  try { return Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: String(devise || 'eur').toUpperCase() }); }
  catch (_) { return `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`; }
};
// (29 déc., revue-parametres #44) Lus au rendu dans la langue (`rp29.facture.<statut>`).
const STATUT_FACTURE = { get paid() { return tr('rp29.facture.paid'); }, get open() { return tr('rp29.facture.open'); }, get void() { return tr('rp29.facture.void'); }, get uncollectible() { return tr('rp29.facture.uncollectible'); } };
// Seuls les liens de Stripe s'ouvrent depuis la liste (le serveur filtre déjà ;
// on ne fait pas confiance à une seula moitié).
const lienFacture = (u) => (typeof u === 'string' && /^https:\/\/(pay|invoice|files|invoicedata)\.stripe\.com\//.test(u) ? u : null);

// ── DOUBLE VÉRIFICATION — le panneau de Réglages → Mon compte → Connexion ──
// Trois états pour la lecture des facteurs : `undefined` en cours · `null` pas
// su (GoTrue injoignable : on le dit, « Réessayer ») · l'objet lu.
// « Activée » ne s'écrit qu'APRÈS une vérification réussie d'un premier code.
// Désactiver demande une confirmation ET un code (la session repasse en aal2,
// ce que GoTrue exige pour supprimer un facteur vérifié).
// 22 octobre — PLUSIEURS APPAREILS, le chemin de secours GRATUIT (le SMS est
// payant, Julien l'a refusé) : chaque appareil a un nom qu'il choisit, la liste
// les montre, « Ajouter un appareil de secours » en enregistre un autre (même
// QR + premier code juste), et chacun se retire avec le code de N'IMPORTE
// LEQUEL — un téléphone perdu se retire avec le code de l'autre. Rien n'est
// imposé : avec un seul appareil, une phrase neutre propose d'en ajouter un.
const NOM_APPAREIL_MAX = 40;
const nomParDefaut = (verifies, ajout) => {
  const base = ajout ? 'Appareil de secours' : 'Téléphone';
  if (!nomAppareilPris(base, verifies)) return base;
  for (let i = 2; i < 50; i++) if (!nomAppareilPris(`${base} ${i}`, verifies)) return `${base} ${i}`;
  return base + ' ' + Date.now().toString(36);
};
function DoubleVerification({ onEtat } = {}) {
  const [f, setF] = React.useState(undefined);
  const [essai, setEssai] = React.useState(0);
  // { etape: 'nom' } (ajout : choisir le nom) · { etape: 'qr', id, qr, secret, nom, ajout }
  // · { etape: 'off', id, nom } (retirer CET appareil — le dernier = désactiver)
  const [cours, setCours] = React.useState(null);
  const [nom, setNom] = React.useState('');
  const [code, setCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState(null);   // { t, ton: 'ok'|'err'|'passu' }
  React.useEffect(() => {
    let mort = false; setF(undefined);
    mfaLireFacteurs().then((x) => { if (!mort) setF(x); });
    return () => { mort = true; };
  }, [essai]);
  const verifies = (f && f.verifies) || [];
  const actif = verifies.length ? verifies[0] : null;
  const seul = verifies.length === 1;
  const relire = () => setEssai((n) => n + 1);
  const champ = { width:150, boxSizing:'border-box', border:`1px solid ${C.border}`, borderRadius:12, padding:'10px 12px', fontSize:17, minHeight:44, lineHeight:'24px', letterSpacing:4,   /* (29 déc., revue-parametres #38) 44 px affichés */ textAlign:'center', background:C.bg, color:C.text, outline:'none', fontFamily:'inherit', fontVariantNumeric:'tabular-nums' };
  const champNom = { width:'100%', maxWidth:260, boxSizing:'border-box', border:`1px solid ${C.border}`, borderRadius:12, padding:'10px 12px', fontSize:17, background:C.bg, color:C.text, outline:'none', fontFamily:'inherit', minHeight:44 };
  const txt = { fontSize:13, color:C.muted, lineHeight:1.55 };
  const PASSU = tr('mfa2.passu');
  // Le champ « nom » se remplit d'une proposition libre dès qu'on sait ce qui
  // existe (jamais par-dessus ce qu'il a tapé).
  React.useEffect(() => { if (f && !nom) setNom(nomParDefaut(f.verifies, f.verifies.length > 0)); }, [f]);

  // Créer le facteur (premier appareil OU appareil de secours) puis montrer le QR.
  const creer = async () => {
    if (busy || !f) return;
    const ajout = verifies.length > 0;
    const n = String(nom || '').trim().slice(0, NOM_APPAREIL_MAX) || nomParDefaut(verifies, ajout);
    if (nomAppareilPris(n, verifies)) { setMsg({ t: tr('mfa2.nomPris', { nom: n }), ton: 'err' }); return; }
    setBusy(true); setMsg(null);
    // Un essai d'activation laissé en plan (facteur non vérifié) bloquerait le
    // suivant : on le retire d'abord (un facteur non vérifié ne protège rien).
    for (const x of (f && f.enAttente) || []) { await mfaAppel('DELETE', `factors/${encodeURIComponent(x.id)}`); }
    const r = await mfaAppel('POST', 'factors', { factor_type: 'totp', friendly_name: n, issuer: 'VRM' });
    setBusy(false);
    const t = r.json && r.json.totp;
    if (!r.ok || !r.json.id || !t) {
      const brut = String((r.json && (r.json.code || r.json.error_code)) || '') + ' ' + String((r.json && (r.json.msg || r.json.message)) || '');
      if (mfaInjoignable(r)) setMsg({ t: PASSU, ton: 'passu' });
      else if (r.status === 429) setMsg({ t: MFA_TROP() + ' ' + tr('cx.mfa.rienChange'), ton: 'err' });
      else if (/name_conflict|friendly name/i.test(brut)) setMsg({ t: tr('mfa2.nomConflit', { nom: n }), ton: 'err' });
      else if (r.status === 403 || /insufficient_aal|aal2/i.test(brut)) setMsg({ t: tr('mfa2.aal2'), ton: 'err' });
      // (29 déc., revue-parametres #22) Jamais la phrase brute (anglaise) du service : un refus connu dit son geste, le reste passe
      // par `erreurAuthLisible` (la règle des autres messages de connexion) ; « Réessaie » en dernier recours.
      else if (/too_many_enrolled_mfa_factors|maximum number of (?:verified )?factors|too many factors/i.test(brut)) setMsg({ t: tr('rp29.mfa.tropFacteurs'), ton: 'err' });
      else setMsg({ t: (r.json && (r.json.msg || r.json.message)) ? tr('rp29.mfa.refuse', { msg: erreurAuthLisible(r.json.msg || r.json.message) }) : tr('mfa2.refuseCode', { code: r.status }), ton: 'err' });
      return;
    }
    const qr = await import('../qrMfa.js').then((m) => m.qrMfa(t)).catch(() => '');   // (6 nov., vitesse 2) à la demande
    setCode(''); setCours({ etape: 'qr', id: String(r.json.id), qr, secret: String(t.secret || ''), nom: n, ajout });
  };
  const annulerActivation = async () => {
    const id = cours && cours.id; setCours(null); setCode(''); setMsg(null);
    if (id) await mfaAppel('DELETE', `factors/${encodeURIComponent(id)}`);
    relire();
  };
  const recommencerActivation = async () => {
    if (busy || !cours?.id) return;
    setBusy(true); setMsg(null);
    const d = await mfaAppel('DELETE', `factors/${encodeURIComponent(cours.id)}`);
    // (29 déc., revue-parametres #47) 404 : le facteur en attente est DÉJÀ parti (expiré, purgé, retiré ailleurs) ⇒ on repart.
    if (!d.ok && d.status !== 404) { setBusy(false); setMsg({t:tr('mfa2.recommencerKo'),ton:'err'}); return; }
    setCours(null); setCode(''); setBusy(false);
    await creer();   // même nom : le champ le garde pendant l'étape du QR
  };
  const confirmerActivation = async () => {
    if (busy || !cours) return;
    setBusy(true); setMsg(null);
    const ajout = !!cours.ajout, n = cours.nom;
    const r = await mfaVerifierCode(cours.id, code, n);
    setBusy(false);
    const rien = ' ' + (ajout ? tr('mfa2.rienAjout') : tr('mfa2.rienActive'));
    if (r.passu) { setMsg({ t: tr('mfa2.pasVerifie') + rien + ' ' + tr('mfa2.reessaie'), ton: 'passu' }); return; }
    // (29 déc., revue-parametres #47) Le facteur en attente n'existe plus : l'étape du QR se ferme (elle ne mènerait à rien) et c'est dit.
    if (!r.ok && r.introuvable) { setCours(null); setCode(''); setMsg({ t: tr('rp29.mfa.expire') + rien, ton: 'err' }); relire(); return; }
    if (!r.ok) { setMsg({ t: (r.message || tr('mfa2.codeRefuse')) + rien, ton: 'err' }); setCode(''); return; }
    setCours(null); setCode(''); setNom('');
    setMsg({ t: ajout
      ? tr('mfa2.ajoute', { nom: n, n: verifies.length + 1 })
      : tr('mfa2.active'), ton: 'ok' });
    relire();
  };
  // Retirer UN appareil. Le code peut venir de N'IMPORTE LEQUEL : on essaie
  // d'abord les AUTRES (le cas « téléphone perdu »), puis celui qu'on retire.
  // Le dernier retiré = double vérification désactivée.
  const retirer = async () => {
    if (busy || !cours || cours.etape !== 'off') return;
    const cible = String(cours.id);
    const dernier = verifies.length <= 1;
    setBusy(true); setMsg(null);
    const ordre = [...verifies.map((x) => String(x.id)).filter((x) => x !== cible), cible];
    const v = await mfaVerifierCodeParmi(ordre, code);
    const reste = ' ' + (dernier ? tr('mfa2.resteActive') : tr('mfa2.resteEnregistre', { nom: cours.nom }));
    if (!v.ok) {
      setBusy(false);
      if (v.passu) setMsg({ t: tr('mfa2.pasVerifie') + reste + ' ' + tr('mfa2.reessaie'), ton: 'passu' });
      else if (v.introuvable) { setMsg({ t: tr('mfa2.listeChangee'), ton: 'passu' }); setCours(null); relire(); }
      else { setMsg({ t: (v.message || tr('mfa2.codeRefuse')) + reste, ton: 'err' }); setCode(''); }
      return;
    }
    const d = await mfaAppel('DELETE', `factors/${encodeURIComponent(cible)}`);
    setBusy(false); setCode('');
    // 404 : GoTrue ne connaît plus cet appareil — il a déjà été retiré (depuis un
    // autre appareil pendant que ce formulaire était ouvert, ou par un essai dont
    // la réponse s'est perdue). C'est l'état voulu : jamais « reste enregistré ».
    const dejaParti = !d.ok && d.status === 404;
    if (d.ok || dejaParti) {
      const cur = AUTH.session;
      if (cur) {
        const noms = { ...(cur.totpNoms && typeof cur.totpNoms === 'object' ? cur.totpNoms : {}) }; delete noms[cible];
        writeSession({ ...cur, totp: (Array.isArray(cur.totp) ? cur.totp : []).filter((x) => x !== cible), totpNoms: noms });
      }
      setCours(null); setNom('');   // la proposition de nom se refait sur la liste relue
      if (dejaParti) setMsg({ t: tr('mfa2.dejaParti', { nom: cours.nom }), ton: 'passu' });
      else setMsg({ t: dernier ? tr('mfa2.desactivee') : tr('mfa2.retire', { nom: cours.nom }), ton: 'ok' });
    } else if (mfaInjoignable(d)) {
      setMsg({ t: tr('mfa2.sansReponse'), ton: 'passu' });
    } else {
      setMsg({ t: tr('mfa2.refuseRetrait', { code: d.status }) + reste, ton: 'err' });
    }
    relire();
  };
  // La liste relue ne contient plus l'appareil que le formulaire « retirer » vise
  // (retiré ailleurs, ou retrait fait chez GoTrue dont la réponse s'est perdue) :
  // le formulaire se referme et la liste relue s'affiche. Sans ça, avec un seul
  // appareil restant, il devenait « Pour désactiver la double vérification… Ton
  // mot de passe suffira ensuite » — faux : l'appareil restant est toujours actif.
  React.useEffect(() => {
    if (!f || !cours || cours.etape !== 'off') return;
    if (f.verifies.some((x) => String(x.id) === String(cours.id))) return;
    setCours(null); setCode(''); setNom(nomParDefaut(f.verifies, f.verifies.length > 0));
  }, [f]);
  const ouvrirRetrait = (x) => { setCours({ etape: 'off', id: String(x.id), nom: nomAppareil(x) }); setCode(''); setMsg(null); };

  const bandeau = msg && (
    <div data-mfa-message={msg.ton} role="status" style={{fontSize:13,lineHeight:1.5,marginTop:10,
      color: msg.ton === 'err' ? C.danger : C.text}}>{msg.t}</div>
  );
  const etatDit = f === undefined ? 'lecture' : f === null ? 'passu' : (actif ? 'active' : 'inactive');
  React.useEffect(() => { if (onEtat) onEtat(etatDit, verifies.length); }, [etatDit, verifies.length]);   // (29 déc., revue-parametres #48) + le nombre d'appareils
  const champDuNom = (
    <label style={{display:'block',marginTop:10}}>
      <span style={{...txt,display:'block',marginBottom:4}}>{tr('mfa2.nomAppareil')}</span>
      <input data-mfa-nom="" type="text" maxLength={NOM_APPAREIL_MAX} autoComplete="off" value={nom} onChange={(e) => setNom(e.target.value)} placeholder={tr('td.exIphoneIpadAncien')} style={champNom}/>
    </label>
  );
  return (
    <div data-mfa-panneau={etatDit} data-mfa-cours={cours ? cours.etape : ''} data-mfa-nb={f ? verifies.length : ''}>
      {f === undefined && <div style={txt}>{tr('mfa2.lecture')}</div>}
      {f === null && (<>
        <div style={txt}>{tr('mfa2.pasLue')}</div>
        <Bouton variante="secondaire" data-mfa-relire="" onClick={relire}  style={{marginTop:10}}>{tr('mfa2.reessayer')}</Bouton>
      </>)}
      {f && !actif && !cours && (<>
        <div style={txt}>
          <b style={{color:C.text}}>{tr('mfa2.etatOff')}</b>{' '}
          <Pourquoi label={tr('rp29.mfa.pourquoiLib')}>{tr('mfa2.offPhrase')} {tr('mfa2.pourquoi')} {tr('rp29.mfa.portee')}</Pourquoi>
        </div>
        {champDuNom}
        <Bouton variante="primaire" data-mfa-activer="" disabled={busy} onClick={creer}  style={{marginTop:10}}>{busy ? tr('mfa2.preparation') : tr('mfa2.activer')}</Bouton>
      </>)}
      {cours && cours.etape === 'qr' && (<>
        {cours.ajout && <div data-mfa-ajout-consigne="" style={{...txt,marginBottom:6}}>{tr('mfa2.ajoutConsigne', { nom: cours.nom })}</div>}
        <div style={txt}><b style={{color:C.text}}>1.</b> {tr(cours.ajout ? 'mfa2.etape1Ajout' : surIphone() ? 'mfa2.etape1' : 'rp29.mfa.etape1Neutre')}</div>
        {cours.qr
          ? <img data-mfa-qr="" src={cours.qr} alt={tr('td.codeQrScannerApp')} width={180} height={180} style={{display:'block',margin:'10px 0',background:'#fff',borderRadius:12,padding:6}}/>
          : <div style={{...txt,margin:'8px 0'}}>{tr('mfa2.qrKo')}</div>}
        <details data-mfa-cle-manuelle="" style={{...txt,margin:'8px 0 12px'}}><summary style={{cursor:'pointer'}}>{tr('mfa2.sansQr')}</summary>
          <p>{tr('mfa2.cleConsigne')}</p>
          <div data-mfa-cle="" style={{fontFamily:'ui-monospace,Menlo,monospace',fontSize:15,color:C.text,wordBreak:'break-all',userSelect:'all'}}>{cours.secret.replace(/(.{4})/g, '$1 ').trim()}</div>
        </details>
        <Bouton variante="secondaire" data-mfa-recommencer="" disabled={busy} onClick={recommencerActivation}  style={{marginBottom:10}}>{tr('mfa2.remplacer')}</Bouton>
        <div style={txt}><b style={{color:C.text}}>2.</b> {tr(cours.ajout ? 'mfa2.etape2Ajout' : 'mfa2.etape2')}</div>
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginTop:8}}>
          <input data-mfa-code-activer="" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} style={champ}/>
          <Bouton variante="primaire" data-mfa-confirmer="" disabled={busy || code.length !== 6} onClick={confirmerActivation}>{busy ? tr('mfa2.verification') : tr('mfa2.confirmer')}</Bouton>
          <Bouton variante="discret" data-mfa-annuler="" disabled={busy} onClick={annulerActivation}>{tr('mfa2.annuler')}</Bouton>
        </div>
      </>)}
      {actif && cours && cours.etape === 'nom' && (<>
        <div style={txt}>{tr('mfa2.secoursPhrase')}</div>
        {champDuNom}
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}>
          <Bouton variante="primaire" data-mfa-ajouter-continuer="" disabled={busy} onClick={creer}>{busy ? tr('mfa2.preparation') : tr('mfa2.afficherQr')}</Bouton>
          <Bouton variante="discret" disabled={busy} onClick={() => { setCours(null); setMsg(null); }}>{tr('mfa2.annuler')}</Bouton>
        </div>
      </>)}
      {actif && !cours && (<>
        <div style={txt}>
          <b style={{color:C.text}}>{tr('mfa2.etatOn')}</b> {tr(seul ? 'mfa2.onSeul' : 'mfa2.onPlusieurs')} <span data-mfa-portee="">{tr('rp29.mfa.portee')}</span>
        </div>
        <div data-mfa-liste="" style={{marginTop:10}}>   {/* (29 déc., revue-parametres #39) dans la carte : des rangées séparées, pas une boîte de plus */}
          {verifies.map((x, i) => (
            <div key={x.id} data-mfa-appareil={String(x.id)} style={{display:'flex',alignItems:'center',gap:10,justifyContent:'space-between',flexWrap:'wrap',padding:'8px 0',borderTop: i ? `1px solid ${C.border}` : 'none'}}>
              <div style={{minWidth:0}}>
                <div style={{fontSize:13,fontWeight:600,color:C.text,overflowWrap:'anywhere'}}>{nomAppareil(x)}</div>
                {x.created_at && <div style={{fontSize:12,color:C.muted}}>{tr('mfa2.ajouteLe', { date: (() => { try { return new Date(x.created_at).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris' }); } catch (_) { return ''; } })() })}</div>}
              </div>
              {seul
                ? <Bouton variante="secondaire" data-mfa-desactiver="" onClick={() => ouvrirRetrait(x)}>{tr('mfa2.desactiverPts')}</Bouton>
                : <Bouton variante="secondaire" data-mfa-retirer={String(x.id)} onClick={() => ouvrirRetrait(x)}>{tr('mfa2.retirerPts')}</Bouton>}
            </div>
          ))}
        </div>
        {seul && <div data-mfa-conseil-secours="" style={{...txt,marginTop:10}}>{tr('mfa2.unSeul')}</div>}
        <Bouton variante="secondaire" data-mfa-ajouter="" onClick={() => { setNom(nomParDefaut(verifies, true)); setCours({ etape: 'nom' }); setMsg(null); }}  style={{marginTop:10}}>{seul ? tr('mfa2.ajouterSecours') : tr('mfa2.ajouterAutre')}</Bouton>
      </>)}
      {actif && cours && cours.etape === 'off' && (<>
        <div style={txt}>{seul
          ? tr('mfa2.offSeul')
          : tr('mfa2.offPlusieurs', { nom: cours.nom })}</div>
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginTop:8}}>
          <input data-mfa-code-desactiver="" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} style={champ}/>
          <Bouton variante="primaire" data-mfa-confirmer-off="" disabled={busy || code.length !== 6} onClick={retirer}>{busy ? tr('mfa2.verification') : seul ? tr('mfa2.desactiver') : tr('mfa2.retirer')}</Bouton>
          <Bouton variante="discret" disabled={busy} onClick={() => { setCours(null); setCode(''); setMsg(null); }}>{tr('mfa2.garder')}</Bouton>
        </div>
      </>)}
      {bandeau}
    </div>
  );
}

// ── SÉCURITÉ DU COMPTE VRM (4 nov.) — src/securiteCompte.js ──────────────────
// « Se déconnecter partout », « Appareils connectés », « Ce que VRM a fait ».
const appelSecurite = async (mode, init) => {
  try {
    const r = await fetch(`/api/compte?mode=${mode}`, { ...(init || {}), headers: { ...enTeteSession(), ...((init && init.body) ? { 'Content-Type': 'application/json' } : {}) }, signal: signalDelai(20000) });
    const j = await r.json().catch(() => null);
    return { status: r.status, j };
  } catch (_) { return { status: 0, j: null }; }
};
const quandCourt = (v) => {
  const t = typeof v === 'number' ? v : Date.parse(String(v || ''));
  if (!Number.isFinite(t)) return '—';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 2) return tr('appareils.quand.instant');
  if (m < 60) return tr('appareils.quand.min', { n: m });
  if (m < 24 * 60) return tr('appareils.quand.h', { n: Math.round(m / 60) });
  return dateI18n(t, { day: 'numeric', month: 'short' });
};
const seDeconnecterPartout = async () => {
  const owner = AUTH.user?.id;
  if (!owner) return;
  const ext = !vmrExtPresent() ? 'inconnue' : extSait('liaison') === 'ok' ? 'liaison' : 'ancienne';
  const ok = await askConfirm({ title: tr('appareils.partout.titre'), desc: tr(cleConfirmationPartout({ extension: ext })), ok: tr('appareils.partout.bouton'), cancel: tr('appareils.annuler'), danger: true });
  if (!ok || AUTH.user?.id !== owner) return;
  // (28 déc.) Tous ses appareils quittent d'abord les notifications : fermée partout, la session ne pourrait plus le demander.
  await quitterPush({ fetch: (...a) => fetch(...a), jeton: AUTH.session && AUTH.session.access_token, tous: true });
  if (AUTH.user?.id !== owner) return;
  // (29 déc., revue api) Ses connexions Claude aussi : leur jeton est signé par VRM, pas par Supabase — fermer les
  // sessions ne les coupe pas. Coupées AVANT (après, sa session ne pourrait plus le demander) ; une panne n'arrête rien.
  await appelClaude('POST', { action: 'tout' });
  if (AUTH.user?.id !== owner) return;
  const r = await deconnecterPartout({ fetch: (...a) => fetch(...a), url: SUPABASE_URL, apikey: SUPABASE_KEY, jeton: AUTH.session && AUTH.session.access_token });
  if (AUTH.user?.id !== owner) return;
  if (r === 'injoignable') { toast(tr('appareils.injoignable'), 'err'); return; }
  if (r === 'refuse') toast(tr('appareils.partout.refuse'), 'info');
  else toast(tr('appareils.partout.fait'), 'ok');
  setTimeout(() => { if (AUTH.user?.id !== owner) return; try { authSignOut({ sessionDejaFermee: true }); } catch (_) {} location.reload(); }, 1600);   // (16 déc.) déjà fermée par scope=global
};
// (11 nov., lot connexions-oauth) Regroupé par appareil + navigateur (src/appareilsGroupes.js) :
// « Cet appareil » en tête, les autres repliés, le détail par connexion en dépliant ;
// UN geste pour les autres (« Déconnecter les autres appareils », confirmé, scope=others) ;
// les connexions inactives depuis plus de 30 jours comptées à part, fermées sur SON clic.
const deconnecterLesAutres = async (relire) => {
  const owner = AUTH.user?.id;
  if (!owner) return;
  const ok = await askConfirm({ title: tr('appareils.autres.titre'), desc: tr('appareils.autres.desc'), ok: tr('appareils.deconnecter'), cancel: tr('appareils.annuler'), danger: true });
  if (!ok || AUTH.user?.id !== owner) return;
  const r = await deconnecterAutres({ fetch: (...a) => fetch(...a), url: SUPABASE_URL, apikey: SUPABASE_KEY, jeton: AUTH.session && AUTH.session.access_token });
  if (AUTH.user?.id !== owner) return;
  if (r === 'ok') toast(tr('appareils.autres.fait'), 'ok');
  else if (r === 'refuse') toast(tr('appareils.autres.refuse'), 'info');
  else toast(tr('appareils.injoignable'), 'err');
  relire();
};
function AppareilsConnectes() {
  // `undefined` en cours · `{ erreur, message }` pas su · `{ appareils }` lu.
  const [etat, setEtat] = React.useState(undefined);
  const [enVol, setEnVol] = React.useState(null);
  // (10 nov., lot H) La session qu'une alerte « Nouvel appareil » désigne (src/appareilNouveau.js).
  const [cible] = React.useState(() => { const x = DEMANDE_APPAREIL.session; DEMANDE_APPAREIL.session = null; return x; });
  const [ouverts, setOuverts] = React.useState({});
  const lire = React.useCallback(async () => {
    const { status, j } = await appelSecurite('appareils');
    setEtat(status === 200 && j && Array.isArray(j.appareils) ? { appareils: j.appareils, alerteEmail: typeof j.alerteEmail === 'boolean' ? j.alerteEmail : undefined } : { erreur: (j && j.erreur) || 'reseau', message: (j && j.message) || tr('appareils.lireErreur') });
  }, []);
  React.useEffect(() => { lire(); }, [lire]);
  const fermerUne = async (a) => {
    const { status, j } = await appelSecurite('appareils', { method: 'POST', body: JSON.stringify({ session: a.id }) });
    return status === 200 && j?.ok === true && j.ferme === a.id ? true : (j && j.message) || false;
  };
  const fermer = async (a) => {
    const owner = AUTH.user?.id;
    if (!owner) return;
    const ok = await askConfirm({ title: tr('appareils.fermer.titre', { appareil: a.appareil }), desc: tr('appareils.fermer.desc'), ok: tr('appareils.deconnecter'), cancel: tr('appareils.annuler'), danger: true });
    if (!ok || AUTH.user?.id !== owner) return;
    setEnVol(a.id);
    const r = await fermerUne(a);
    if (AUTH.user?.id !== owner) return;
    setEnVol(null);
    if (r === true) { toast(tr('appareils.fermer.fait', { appareil: a.appareil }), 'ok'); lire(); }
    else toast('⚠️ ' + (r || tr('appareils.fermer.erreur')), 'err');
  };
  const fermerAnciennes = async (liste) => {
    const owner = AUTH.user?.id;
    if (!owner || !liste.length) return;
    const ok = await askConfirm({ title: tr('appareils.anciennes.confirmer', { n: liste.length }), desc: tr('appareils.anciennes.desc'), ok: tr('appareils.anciennes.fermer'), cancel: tr('appareils.annuler') });
    if (!ok || AUTH.user?.id !== owner) return;
    setEnVol('anciennes');
    let n = 0;
    for (const a of liste) { if (AUTH.user?.id !== owner) return; if ((await fermerUne(a)) === true) n++; }
    setEnVol(null);
    toast(n === liste.length ? tr('appareils.anciennes.fait', { n }) : tr('appareils.anciennes.partiel', { n, total: liste.length }), n === liste.length ? 'ok' : 'err');
    lire();
  };
  const g = etat && etat.appareils ? grouperAppareils(etat.appareils) : null;
  // Une alerte « Nouvel appareil » désigne une connexion : son groupe s'ouvre tout seul.
  const groupeCible = g && cible ? g.autres.find((x) => x.sessions.some((s) => s.id === cible)) : null;
  const ouvert = (cle) => ouverts[cle] !== undefined ? ouverts[cle] : !!(groupeCible && groupeCible.appareil === cle);
  const basculer = (cle) => setOuverts((o) => ({ ...o, [cle]: !ouvert(cle) }));
  const resume = (grp) => tr('appareils.resume', { connexions: tr('appareils.connexions', { n: grp.n }), quand: quandCourt(grp.actifLe) });
  const detail = (grp) => grp.sessions.map((a) => (
    <div key={a.id} className="vrm-sec-ligne" data-appareil={a.ici ? 'ici' : 'autre'} {...(cible && a.id === cible && !a.ici ? { 'data-appareil-nouveau': 'oui' } : {})} style={{ paddingLeft: 28 }}>
      <div className="vrm-sec-corps">
        <span className="vrm-sec-sous">{tr(a.ici ? 'appareils.ligne.ici' : 'appareils.ligne.autre', { quand: quandCourt(a.actifLe) })}</span>
      </div>
      {a.ici ? <span className="vrm-sec-etat is-ici">{tr('appareils.ici')}</span>
        : <button type="button" className="vrm-sec-bouton" data-appareil-fermer={a.id} disabled={enVol === a.id} onClick={() => fermer(a)}>{enVol === a.id ? '…' : tr('appareils.deconnecter')}</button>}
    </div>
  ));
  const groupe = (grp) => (
    <React.Fragment key={grp.appareil}>
      <button type="button" className="vrm-sec-ligne" data-appareil-groupe={grp.appareil} data-groupe-n={grp.n} aria-expanded={ouvert(grp.appareil)} onClick={() => basculer(grp.appareil)} style={{ width: '100%', border: 0, background: 'transparent', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }}>
        <div className="vrm-sec-corps">
          <span className="vrm-sec-titre">{grp.appareil}</span>
          <span className="vrm-sec-sous" style={{ whiteSpace: 'normal' }}>{grp.ici ? tr('appareils.cetAppareil', { resume: resume(grp) }) : resume(grp)}</span>
        </div>
        <span aria-hidden="true" style={{ color: 'var(--fu-gris2, #6e6e73)', fontSize: 13 }}>{ouvert(grp.appareil) ? tr('appareils.masquer') : tr('appareils.detail')}</span>
      </button>
      {ouvert(grp.appareil) && detail(grp)}
    </React.Fragment>
  );
  const nAutres = g ? g.autres.length : 0;
  return (
    <div data-appareils={etat === undefined ? 'lecture' : etat.erreur ? 'pas-su' : String(etat.appareils.length)}>
      {etat === undefined ? <div className="vrm-sec-liste"><div className="vrm-sec-vide">…</div></div>
        : etat.erreur ? <div className="vrm-sec-liste"><div className="vrm-sec-ligne" data-appareils-erreur={etat.erreur}><div className="vrm-sec-corps"><span className="vrm-sec-sous" style={{ whiteSpace: 'normal' }}>{etat.message}</span></div><BoutonNatif variante="texte" bloc="contenu" className="vrm-sec-bouton" onClick={() => { setEtat(undefined); lire(); }}>{tr('commun.reessayer')}</BoutonNatif></div></div>
        : (
        <>
          <div className="vrm-sec-liste" data-appareils-ici="">
            {g.ici ? groupe(g.ici) : <div className="vrm-sec-ligne"><div className="vrm-sec-corps"><span className="vrm-sec-sous" style={{ whiteSpace: 'normal' }}>{tr('appareils.absent')}</span></div></div>}
          </div>
          {(nAutres > 0 || g.anciennes.length > 0) && (
            <details className="vrm-repli" data-appareils-autres={nAutres} open={!!groupeCible || undefined} style={{ marginTop: 12 }}>
              <summary>{nAutres > 0 ? tr('appareils.voir', { n: nAutres }) : tr('appareils.anciennes.titre')}</summary>
              {nAutres > 0 && <div className="vrm-sec-liste" style={{ marginTop: 8 }}>{g.autres.map(groupe)}</div>}
              {g.anciennes.length > 0 && (
                <div className="vrm-sec-liste" style={{ marginTop: 8 }}>
                  <div className="vrm-sec-ligne" data-appareils-anciennes={g.anciennes.length}>
                    <div className="vrm-sec-corps">
                      <span className="vrm-sec-titre">{tr('appareils.anciennes.n', { n: g.anciennes.length })}</span>
                      <span className="vrm-sec-sous">{tr('appareils.anciennes.sous')}</span>
                    </div>
                    <BoutonNatif variante="texte" bloc="contenu" className="vrm-sec-bouton" chargement={enVol === 'anciennes'} onClick={() => fermerAnciennes(g.anciennes)} attrs={{ 'data-appareils-fermer-anciennes': '' }}>{tr('appareils.anciennes.fermer')}</BoutonNatif>
                  </div>
                </div>
              )}
            </details>
          )}
          {nAutres > 0 && (
            <div style={{ marginTop: 16 }}>
              <Bouton variante="secondaire" data-deconnexion-autres="" onClick={() => deconnecterLesAutres(lire)} style={{ width: '100%' }}>{tr('appareils.autres.bouton')}</Bouton>
            </div>
          )}
        </>
      )}
      {/* (16 nov., confiance-clients) Comment une connexion depuis un appareil jamais vu est signalée — le serveur le dit. */}
      {etat && !etat.erreur && typeof etat.alerteEmail === 'boolean' ? <p className="vrm-sec-sous" data-appareils-alerte={etat.alerteEmail ? 'email' : 'notification'} style={{ whiteSpace: 'normal', margin: '12px 4px 0' }}>{etat.alerteEmail ? tr('confiance.alerte.email') : tr('confiance.alerte.notif')}</p> : null}
      <NavigateursExtension owner={(AUTH.user && AUTH.user.id) || ''} lireTout={lireTout} quand={quandCourt}/>
      <div style={{ marginTop: 12, textAlign: 'center' }}>
        <BoutonNatif variante="texte" bloc="contenu" className="vrm-lien-action" onClick={seDeconnecterPartout} attrs={{ 'data-deconnexion-partout': '' }}>{tr('appareils.partout.bouton')}</BoutonNatif>
      </div>
    </div>
  );
}
// Une puce de filtre du journal (période, type) : UN radio, le même pour les deux rangées.
function PuceJournal({ actif, attrs, onClick, children }) {
  return <button type="button" role="radio" aria-checked={actif} className={'vrm-compte-puce' + (actif ? ' is-actif' : '')} {...attrs} onClick={onClick}>{children}</button>;
}
// (13 déc., automatismes-clairs) `auto` : la clé d'UN automatisme (src/automatisations/cles.js) — l'écran « Automatismes »
// ouvre CE journal filtré sur lui (pas de second journal) : seuls ses gestes, la période, rien d'autre au-dessus.
export function JournalVrm({ auto = null, periode = 'semaine', faitSeul = false } = {}) {
  const [etat, setEtat] = React.useState(undefined);
  const [compte, setCompte] = React.useState('*');
  const [type, setType] = React.useState('tous');
  // (11 déc., lot confiance-argent) « Ce que VRM a fait pour toi » : la période (aujourd'hui · 7 jours · tout), 7 jours d'abord.
  // (29 déc., revue automatisations n° 10) ouvert depuis « Aujourd'hui : … » ou « Fait aujourd'hui : N » : la période du jour, et
  //    seulement les gestes FAITS (`faitSeul` : résultat « ok », jamais un arrêt — la règle de `resumeDuJour`) : la liste = le chiffre.
  const [periodeJ, setPeriodeJ] = React.useState(periode === 'jour' || periode === 'tout' ? periode : 'semaine');
  // Les gestes automatiques qui ont DÉJÀ leur registre, lus ici (src/journalVrmPlus.js) : factures envoyées, N° réattribués,
  // e-mails rangés. `undefined` en cours · `null` pas lu (nommé sous la liste) · liste lue.
  const [plus, setPlus] = React.useState({});
  const [n, setN] = React.useState(60);
  const lire = React.useCallback(async () => {
    const { status, j } = await appelSecurite('journal');
    setEtat(status === 200 && j && Array.isArray(j.evenements) ? j : { erreur: true });
    const [fact, mails] = await Promise.all([
      lireTout(`id=like.email_invoice_*&select=numero:data->>number,transaction:data->>transaction,envoi:data->envoi&order=id.desc`, { strict: true }).catch(() => null),
      lireTout(`id=like.email_reception_*&data->>at=gte.${encodeURIComponent(depuisSeptJours())}&select=at:data->>at,etat:data->>etat&order=id.asc`, { strict: true }).catch(() => null),
    ]);
    let nums = null; try { const v = load(CLE_JOURNAL_NUMEROS_VU, []); nums = Array.isArray(v) ? v : null; } catch (_) { nums = null; }
    // (11 déc., lot decisions-expliquees) + les colis vus partir (publiés par Colis ; pas encore calculés ⇒ pas lu) et les
    //    annonces Leboncoin mises en pause parce que vendues ailleurs (`vrm_retraits_partout`, projeté).
    const rp = await lireTout('id=eq.vrm_retraits_partout&select=items:data->items', { strict: true }).catch(() => null);
    setPlus({ factures: evenementsFactures(fact), numeros: nums === null ? null : [...evenementsNumeros(nums), ...(evenementsNumerosDonnes(load('vinted_annonce_numeros', {}) || {}) || [])], emails: evenementsEmails(mails),
      colis: evenementsColisPartis(departsConstates()), retraits: Array.isArray(rp) ? evenementsRetraitsPartout((rp[0] && rp[0].items) || {}) : null });
  }, []);
  React.useEffect(() => { lire(); }, [lire]);
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const labels = load('vinted_account_labels', {}) || {};
  const comptesV = (() => { try { return JSON.parse(localStorage.getItem('vinted_accounts') || '[]') || []; } catch (_) { return []; } })();
  const nomCompte = (uid) => labels[uid] || (comptesV.find((a) => String(a && a.vinted_user_id) === String(uid)) || {}).login || null;
  const numeroDeItem = (id) => (fiches[id] && fiches[id].numero) || null;
  if (etat === undefined) return <div className="vrm-sec-liste"><div className="vrm-sec-vide">…</div></div>;
  if (etat.erreur) return <><TravauxPasses/><div className="vrm-sec-liste" data-journal="pas-su"><div className="vrm-sec-ligne"><div className="vrm-sec-corps"><span className="vrm-sec-sous" style={{ whiteSpace: 'normal' }}>{tr('rg17.journal.pasLu')}</span></div><button type="button" className="vrm-sec-bouton" onClick={() => { setEtat(undefined); lire(); }}>{tr('rg17.reessayer')}</button></div></div></>;
  const tousEv = fusionnerJournal(etat.evenements, plus.factures, plus.numeros, plus.emails, plus.colis, plus.retraits);
  const comptesJ = comptesDuJournal(tousEv);
  const vus = filtrerPeriode(filtrerJournal(tousEv, { compte, type, auto }), periodeJ).filter((e) => !faitSeul || (e && e.resultat === 'ok' && e.type !== 'auto_arret'));
  // (13 déc., automatismes-clairs) un geste d'automatisme : SON nom (liste fermée) + ce qu'il a fait ; un sauté ou un arrêt dit SA raison.
  const titreJ = (e, L) => (e.cleAuto && (e.type === 'ebay_auto' || e.type === 'auto_arret') ? tr('autoCle.' + e.cleAuto) + ' · ' + tr(e.type === 'auto_arret' ? 'autoJ.arret' : 'autoJ.m.' + e.moteur) + (e.raison ? ' · ' + tr('autoRaison.' + e.raison) : '') : e.type === 'facture_envoyee' ? tr('journalPlus.facture') + (e.auto ? ' (auto)' : '') : e.type === 'numero_reattribue' ? tr('journalPlus.numero') : e.type === 'numero_donne' ? tr('na.journal.donne', { num: e.num, titre: e.titre || tr('na.sansTitre') }) : e.type === 'ranges_emails' ? tr('journalPlus.emails', { n: e.n || 0 }) : e.type === 'colis_parti' ? tr('dec.journal.colis') : e.type === 'colis_a_verifier' ? tr('dec.journal.colisVerifier') : e.type === 'lbc_pause_auto' ? tr('dec.journal.lbcPause') : L.titre);
  const preuveJ = (e, L) => (e.source === 'factures' ? tr('journalPlus.preuve.facture') : e.source === 'numeros' ? tr('journalPlus.preuve.numero') : e.source === 'emails' ? tr('journalPlus.preuve.emails') : e.source === 'depart' ? tr('dec.journal.preuveColis') : e.source === 'retraits' ? tr('dec.journal.preuveRetraits') : L.preuve);
  const pasLuPlus = ['factures', 'numeros', 'emails', 'colis', 'retraits'].filter((k) => plus[k] === null);
  const jours = [];
  for (const e of vus.slice(0, n)) {
    const j = e.at ? jourJournal(e.at) : tr('rp29.journal.enCours');   // (29 déc., revue-parametres #36) le jour de PARIS, comme le filtre
    if (!jours.length || jours[jours.length - 1].j !== j) jours.push({ j, l: [] });
    jours[jours.length - 1].l.push(e);
  }
  return (
    <div data-journal={String(vus.length)} data-journal-auto={auto || undefined}>
      {auto ? null : <>
      {/* (10 nov., lot G) La jauge des 50 actions/h de chaque compte Vinted, en tête (src/JaugeActions.jsx). */}
      <JaugesComptes uids={comptesV.map((a) => String((a && a.vinted_user_id) || '')).filter(Boolean)} nomCompte={nomCompte}/>
      <HistoriqueModifications owner={AUTH.user?.id||''}/>
      {/* (11 nov., lot suivi-travail) Les travaux longs suivis par la feuille « VRM travaille », gardés sur cet appareil. */}
      <TravauxPasses/>
      </>}
      <div className="vrm-sec-filtres vrm-compte-puces" role="radiogroup" aria-label={tr('journalPlus.periode')} data-journal-periodes="">
        {PERIODES_JOURNAL.map((id) => <PuceJournal key={id} actif={periodeJ === id} attrs={{ 'data-journal-periode': id }} onClick={() => setPeriodeJ(id)}>{tr('journalPlus.periode.' + id)}</PuceJournal>)}
      </div>
      {auto ? null : <div className="vrm-sec-filtres vrm-compte-puces" role="radiogroup" aria-label={tr('emails.type')}>
        {[...FILTRES_TYPE, ['factures', tr('journalPlus.filtre.factures')], ['numeros', tr('journalPlus.filtre.numeros')], ['emails', tr('journalPlus.filtre.emails')], ['colis', tr('dec.journal.filtreColis')]].map(([id, lib]) => <PuceJournal key={id} actif={type === id} attrs={{ 'data-journal-type': id }} onClick={() => setType(id)}>{lib}</PuceJournal>)}
      </div>}
      {comptesJ.length >= 2 && <ListeComptes id="vrm-journal-compte" valeur={compte} onChange={setCompte} options={comptesJ.map((c) => ({ val: c, site: /^\d+$/.test(c) ? 'vinted' : c === 'principal' ? 'ebay' : 'autre', nom: nomCompte(c) || (c === 'principal' ? 'eBay principal' : c) }))}/>}   {/* (4 déc.) le site : l'identifiant Vinted est numérique, « principal » est la référence eBay */}
      {!vus.length && <div className="vrm-sec-liste"><div className="vrm-sec-vide" data-journal-vide="">{auto ? tr('autoJ.rien') : 'Rien pour l’instant.'}</div></div>}
      {jours.map((g) => (
        <div key={g.j}>
          <div className="vrm-sec-jour">{g.j}</div>
          <div className="vrm-sec-liste">
            {g.l.map((e, i) => { const L0 = ligneJournal(e, { numeroDeItem, nomCompte }); const L = { ...L0, preuve: preuveJ(e, L0) }; return (
              <div key={i} className="vrm-sec-ligne" data-journal-ligne={e.type} data-journal-resultat={e.resultat}>
                <div className="vrm-sec-corps">
                  <span className="vrm-sec-titre">{titreJ(e, L)}{L.article ? <> · {L.article}</> : null}{L.montant ? <> · {L.montant}</> : null}</span>
                  <span className="vrm-sec-sous">{e.at ? heureJournal(e.at) : ''}{L.compte ? ` · ${L.compte}` : ''}{e.via === 'telephone' ? ' · depuis ton téléphone' : ''}</span>
                  {/* (8 nov., confiance) La PREUVE de la ligne : ce qui, dans sa base, note ce geste. */}
                  <span className="vrm-sec-sous vrm-sec-preuve" data-journal-preuve={L.preuve ? 'oui' : 'pas-su'}>{L.preuve || 'D’où vient cette ligne : pas su'}</span>
                </div>
                <span className={'vrm-sec-etat' + (L.aVerifier ? ' is-verifier' : '')}>{L.resultat}</span>
              </div>
            ); })}
          </div>
        </div>
      ))}
      {vus.length > n && <div style={{ marginTop: 12 }}><Bouton variante="secondaire" onClick={() => setN((x) => x + 100)} style={{ width: '100%' }}>Voir plus</Bouton></div>}
      <div className="vrm-sec-trous" data-journal-trous="">
        {(etat.pasLu || []).length ? <p data-journal-pas-lu={etat.pasLu.join(',')}>Pas pu lire : {etat.pasLu.map((x) => ({ favoris: 'favoris', ebayAgent: 'actions eBay', ebayRetraits: 'retraits eBay', brouillons: 'republications', bordereaux: 'bordereaux', relais: 'commandes du téléphone', extension: 'gestes de l’extension', moderation: 'ce que Vinted a masqué ou limité', ebayAuto: tr('autoJ.pasLu.ebayAuto'), vestiaire: tr('autoJ.pasLu.vestiaire') }[x] || x)).join(', ')}.</p> : null}
        {periodeJ === 'tout' && !auto && plus.emails !== null ? <p data-journal-emails-limite="7">{tr('rp29.journal.emails7')}</p> : null}
        {pasLuPlus.length ? <p data-journal-pas-lu-plus={pasLuPlus.join(',')}>{tr('journalPlus.pasLu', { liste: pasLuPlus.map((k) => tr(k === 'retraits' ? 'dec.journal.filtreRetraits' : k === 'colis' ? 'dec.journal.filtreColis' : 'journalPlus.filtre.' + k)).join(', ') })}</p> : null}
        {auto ? null : (etat.nonJournalise || []).map((x) => <p key={x.id} data-journal-non={x.id}>{x.texte}</p>)}
      </div>
    </div>
  );
}
// ── SUPPRIMER MON COMPTE (9 novembre, RGPD ; « Fermer mon compte » du 5 oct.) ──
// Tout en bas de Mon compte. L'écran EXPLIQUE (ce qui part, ce qui reste et
// pourquoi — les nombres viennent du serveur, `GET ?mode=supprimer`), propose
// d'abord l'export, puis demande la confirmation FORTE : « SUPPRIMER » tapé, et
// le mot de passe (un compte Google/Discord sans mot de passe : une connexion de
// moins de 10 minutes). C'est le SERVEUR qui juge les deux
// (api/_lib/suppression-compte.js) ; l'écran n'affiche que ce qu'il répond —
// jamais « supprimé » sur un échec. `data-fermer-*` gardés (bancs).
// Trois états de lecture : `undefined` en cours · `null` pas su · l'objet lu.
async function supprimerMonCompte({ confirmation, motDePasse }) {
  try {
    const r = await fetch('/api/compte?mode=supprimer', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ confirmation, motDePasse }) });
    const j = await r.json().catch(() => null);
    // (13 nov., lot 51) `prevue` : la suppression est PROGRAMMÉE (30 jours de grâce) ; `immediat` : compte vide, parti.
    if (j && typeof j.message === 'string') return { ok: r.ok && j.ok === true, message: j.message, prevue: (j.ok && j.prevue) || null, immediat: j.immediat === true };
    return { ok: false, message: "Le serveur n'a pas répondu clairement : je ne sais pas si la suppression a été enregistrée. Rouvre cette page pour voir où elle en est." };
  } catch (_) { return { ok: false, message: "Pas de réponse (connexion coupée) : je ne sais pas si la suppression a été enregistrée. Rouvre cette page pour voir où elle en est." }; }
}
// (13 nov., lot 51) Annuler SA suppression programmée (sa session suffit : annuler ne détruit rien).
async function annulerSuppressionCompte() {
  try {
    const r = await fetch('/api/compte?mode=supprimer-annuler', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: '{}' });
    const j = await r.json().catch(() => null);
    if (j && typeof j.message === 'string') return { ok: r.ok && j.ok === true, message: j.message };
    return { ok: false, message: "Pas de réponse claire : rouvre cette page pour voir si la suppression est toujours prévue." };
  } catch (_) { return { ok: false, message: "Pas de réponse (connexion coupée) : la suppression n'est pas annulée. Réessaie quand tu as du réseau." }; }
}
const dateLongue = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? new Date(t).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const joursAvantEffacement = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? Math.max(0, Math.ceil((t - Date.now()) / 864e5)) : null; };
// Le bandeau de la coque relit l'état quand il change ici.
const signalerSuppression = () => { try { window.dispatchEvent(new Event('vrm:suppression-prevue')); } catch (_) {} };
async function lireInventaireSuppression() {
  try {
    const r = await fetch('/api/compte?mode=supprimer', { headers: { ...enTeteSession() }, cache: 'no-store' });
    const j = await r.json().catch(() => null);
    if (j && j.proprietaire === true) return { proprietaire: true };
    if (r.ok && j && j.ok && j.nombres) return j;
    return null;
  } catch (_) { return null; }
}
const MOT_SUPPRIMER = 'SUPPRIMER';
// (11 nov., lot suppression-oauth) La preuve que l'écran ANNONCE : le même calcul que
// le serveur (api/_lib/preuve-connexion.js). `AUTH.user` ne porte pas les identités :
// la fiche (`/auth/v1/user`) d'abord, sinon le jeton (`app_metadata.providers`).
// Compte sans mot de passe ⇒ jamais de champ mot de passe.
function FermerCompte({ onExporter }) {
  const retourReco = AUTH_REDIRECT && AUTH_REDIRECT.reconnexion ? AUTH_REDIRECT : null;
  const [ouvert, setOuvert] = React.useState(!!retourReco);
  const [identites, setIdentites] = React.useState(undefined);
  const [, setTic] = React.useState(0);
  const [recoErreur, setRecoErreur] = React.useState(retourReco && retourReco.error ? retourReco.error : '');
  const [recoEnCours, setRecoEnCours] = React.useState('');
  const [info, setInfo] = React.useState(undefined);
  const [tape, setTape] = React.useState('');
  const [mdp, setMdp] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  const [fin, setFin] = React.useState(null);
  const [annonce, setAnnonce] = React.useState(null);   // (13 nov.) la phrase du serveur après demande / annulation
  // (9 octobre) Ses RÈGLES D'OFFRE eBay restent posées chez eBay après la
  // suppression : eBay continuera d'accepter (`compterReglesEbay`).
  const [reglesEbayN, setReglesEbayN] = React.useState(undefined);
  const [essai, setEssai] = React.useState(0);
  React.useEffect(() => {
    if (!ouvert) return;
    let mort = false; setInfo(undefined);
    lireInventaireSuppression().then((x) => { if (!mort) setInfo(x); });
    lireConnexionsOAuth().then((x) => { if (!mort) setIdentites(x); }).catch(() => { if (!mort) setIdentites(null); });
    compterReglesEbay().then((n) => { if (!mort) setReglesEbayN(n); }).catch(() => { if (!mort) setReglesEbayN(null); });
    return () => { mort = true; };
  }, [ouvert, essai]);
  // (13 nov., lot 51) Annulée depuis le bandeau de la coque : le panneau relit.
  React.useEffect(() => { const f = () => setEssai((x) => x + 1); window.addEventListener('vrm:suppression-annulee', f); return () => window.removeEventListener('vrm:suppression-annulee', f); }, []);
  const pareil = tape.trim() === MOT_SUPPRIMER;
  const preuve = preuveSuppression({ jeton: AUTH.session && AUTH.session.access_token, identites: Array.isArray(identites) ? identites : undefined });
  const recente = preuve.recente, champMdp = !recente && (preuve.cas === 'mdp' || preuve.cas === 'pas-su');
  // La fenêtre de 10 min se referme pendant qu'il lit : l'écran suit.
  React.useEffect(() => {
    if (!ouvert || !recente) return;
    const t = setTimeout(() => setTic((x) => x + 1), Math.min(preuve.resteMs + 300, 30000));
    return () => clearTimeout(t);
  });
  const reconnecter = async (p) => {
    setRecoErreur(''); setRecoEnCours(p);
    const r = await oauthStart(p, 'reconnexion');
    if (!r || !r.ok) { setRecoEnCours(''); setRecoErreur((r && r.error) || tr('sup.recoErreur')); }
  };
  const peutEnvoyer = pareil && (recente || (champMdp && mdp.length > 0));
  const valider = async () => {
    if (!peutEnvoyer || occupe) return;
    setOccupe(true);
    const r = await supprimerMonCompte({ confirmation: tape.trim(), motDePasse: mdp });
    setOccupe(false); setMdp('');
    // (13 nov., lot 51) Programmée : il reste connecté, le panneau montre la date et « Annuler ».
    if (r.ok && r.prevue) { setTape(''); setAnnonce({ ok: true, message: r.message }); setInfo((x) => (x && !x.proprietaire ? { ...x, prevue: r.prevue, prevueSu: true } : x)); signalerSuppression(); return; }
    setFin(r);
    if (r.ok) setTimeout(() => { try { authSignOut(); } catch (_) {} location.assign('/'); }, 6000);
  };
  const annuler = async () => {
    if (occupe) return;
    setOccupe(true);
    const r = await annulerSuppressionCompte();
    setOccupe(false);
    setAnnonce(r);
    if (r.ok) { setInfo((x) => (x && !x.proprietaire ? { ...x, prevue: null } : x)); signalerSuppression(); }
  };
  const txt = { fontSize: 13, color: C.muted, lineHeight: 1.55 };
  const champ = { width: '100%', boxSizing: 'border-box', marginTop: 6, border: `1px solid ${C.border}`, borderRadius: 12, padding: '11px 12px', fontSize: 15, minHeight: 44, background: C.bg, color: C.text, outline: 'none', fontFamily: 'inherit' };
  const titreBloc = { display: 'block', fontSize: 13, fontWeight: 600, color: C.text, marginTop: 14 };
  const n = info && info.nombres;
  return (
    <div data-fermer-compte="" data-supprimer-compte="" style={{ padding: '13px 16px', borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, marginBottom: 8 }}>
      <button type="button" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}
        style={{ display: 'flex', width: '100%', minHeight: 44, alignItems: 'center', gap: 10, border: 'none', background: 'transparent', padding: '12px 0', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: C.danger }}>{tr('sup.titre')}</span>
          <span style={{ display: 'block', fontSize: 13, color: C.muted, marginTop: 2 }} data-acc-avant="compte.supprimer">{tr('sup.sous')}</span>
        </span>
        <span aria-hidden="true" style={{ color: C.muted, display: 'inline-flex', transform: ouvert ? 'rotate(180deg)' : 'none' }}><Icon name="chevronBas" size={16}/></span>
      </button>
      {ouvert && (
        <div style={{ marginTop: 10, borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
          {fin ? (
            <div role="status" data-fermer-resultat={fin.ok ? 'ferme' : 'incomplet'} {...(fin.ok ? { 'data-acc-apres': 'compte.supprimer' } : { 'data-acc-echec': 'compte.supprimer' })} style={{ ...txt, color: C.text }}>
              {fin.message}
              {fin.ok && <div style={{ ...txt, marginTop: 6 }}>{tr('sup.retirerExt')}</div>}
              {!fin.ok && <div style={{ marginTop: 10 }}><Bouton variante="secondaire" onClick={() => setFin(null)}>{tr('sup.revenir')}</Bouton></div>}
            </div>
          ) : info === undefined ? (
            <div style={txt}>{tr('sup.compte')}</div>
          ) : info === null ? (
            <div data-fermer-etat="pas-su" style={txt}>
              {tr('sup.pasCompte')}
              <div style={{ marginTop: 8 }}><Bouton variante="secondaire" onClick={() => setEssai((x) => x + 1)}>{tr('commun.reessayer')}</Bouton></div>
            </div>
          ) : info.proprietaire ? (
            <div data-fermer-etat="proprietaire" style={txt}>
              <b style={{ color: C.text }}>{tr('sup.proprio')}</b> <Pourquoi>{tr('sup.proprioPourquoi')}</Pourquoi>
            </div>
          ) : info.prevue ? (
            // (13 nov., lot 51) La suppression est PROGRAMMÉE : la date, et « Annuler » en un geste.
            // La date s'écrit UNE fois ici (§7) : la phrase du serveur ne se montre que sur un échec.
            <div data-fermer-etat="prevue" data-supprimer-prevue={info.prevue.effaceLe}>
              {annonce && !annonce.ok && <div role="status" data-supprimer-annonce="echec" data-acc-echec="compte.supprimer" style={{ ...txt, color: C.warn, marginBottom: 8 }}>{annonce.message}</div>}
              <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{tr('sup.prevueLe', { date: dateLongue(info.prevue.effaceLe) })}</div>
              <div style={{ ...txt, marginTop: 4 }}>
                {joursAvantEffacement(info.prevue.effaceLe) ? tr('sup.dans', { n: joursAvantEffacement(info.prevue.effaceLe) }) : tr('sup.prochainMatin')}
                {tr('sup.rienEfface')}
                {['resilie', 'deja-resilie'].includes(info.prevue.abonnement) && <span data-supprimer-abonnement-prevue="">{tr('sup.aboResilie')}</span>}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                <Bouton variante="primaire" onClick={annuler} disabled={occupe} data-supprimer-annuler="">{occupe ? tr('sup.annulation') : tr('sup.annuler')}</Bouton>
                {onExporter && <Bouton variante="secondaire" onClick={onExporter} data-supprimer-exporter="">{tr('sup.exporter')}</Bouton>}
              </div>
            </div>
          ) : (
            <div data-fermer-etat="possible">
              {annonce && <div role="status" data-supprimer-annonce={annonce.ok ? 'ok' : 'echec'} {...(annonce.ok ? { 'data-acc-apres': 'compte.supprimer' } : { 'data-acc-echec': 'compte.supprimer' })} style={{ ...txt, color: annonce.ok ? C.text : C.warn, marginBottom: 8 }}>{annonce.message}</div>}
              <div style={{ ...titreBloc, marginTop: 0 }}>{tr('sup.e1')}</div>
              <div style={txt}>{tr('sup.e1t')}</div>
              {onExporter && <div style={{ marginTop: 8 }}><Bouton variante="secondaire" onClick={onExporter} data-supprimer-exporter="">{tr('sup.exporter')}</Bouton></div>}

              <div style={titreBloc}>{tr('sup.e2')}</div>
              <ul data-supprimer-liste="" style={{ ...txt, margin: '4px 0 0', paddingLeft: 18 }}>
                <li>{tr('sup.l1', { n: Math.max(0, n.donnees - n.facturesPro) })}</li>
                <li>{n.comptesVinted ? tr('sup.l2vinted', { n: n.comptesVinted }) : tr('sup.l2sites')}</li>
                <li>{tr('sup.l3')}{n.signalements ? tr('sup.l3sig', { n: n.signalements }) : ''}.</li>
                <li>{tr('sup.l4')}</li>
                {info.abonnement && info.abonnement.actif && <li data-supprimer-abonnement="">{tr('sup.l5abo')}</li>}
              </ul>

              <div style={titreBloc}>{tr('sup.e3')}</div>
              <ul data-supprimer-garde="" style={{ ...txt, margin: '4px 0 0', paddingLeft: 18 }}>
                {n.facturesPro > 0 && <li data-supprimer-factures={n.facturesPro}>{tr('sup.g1', { n: n.facturesPro })}</li>}
                <li>{tr('sup.g2')}</li>
                <li>{tr('sup.g3')}</li>
              </ul>
              {reglesEbayN === null && <div data-fermer-regles-ebay="pas-su" style={{ ...txt, marginTop: 8, color: C.warn }}>{texteReglesQuiRestent(null, 'fermer')}</div>}
              {reglesEbayN && (reglesEbayN.oui > 0 || reglesEbayN.peutEtre > 0) && <div data-fermer-regles-ebay={reglesEbayN.oui + reglesEbayN.peutEtre} data-fermer-regles-ebay-peut-etre={reglesEbayN.peutEtre} style={{ ...txt, marginTop: 8, color: C.warn }}>{tr('sup.eBayApres', { texte: texteReglesQuiRestent(reglesEbayN, 'fermer') })}</div>}

              <div style={titreBloc}>{tr('sup.e4')}</div>
              <div data-supprimer-quand={info.vide ? 'tout-de-suite' : 'dans-30-jours'} style={txt}>
                {info.vide
                  ? tr('sup.vide')
                  : trj('sup.grace', { duree: <strong data-supprimer-duree={info.graceJours || 30} style={{ color: C.text, fontWeight: 600 }}>{tr('sup.graceDuree', { n: info.graceJours || 30 })}</strong> })}
              </div>
              {info.prevueSu === false && <div data-supprimer-prevue="pas-su" style={{ ...txt, marginTop: 6, color: C.warn }}>{tr('sup.prevuePasSu')}</div>}

              <div style={titreBloc}>{tr('sup.e5')}</div>
              {recoErreur && <div role="alert" data-supprimer-reco-erreur="" style={{ ...txt, color: C.warn, marginTop: 4 }}>{recoErreur}</div>}
              <div data-supprimer-preuve={preuve.cas}>
                {recente && (
                  <div data-supprimer-recent="" style={{ ...txt, color: C.text, marginTop: 4 }}>
                    {preuve.cas === 'oauth-recent' && preuve.oauth.length === 1 ? tr('sup.recentAvec', { nom: nomFournisseur(preuve.oauth[0]) }) : tr('sup.recent')} {trj('sup.taper', { mot: <strong data-supprimer-mot="" style={{ color: C.text, fontWeight: 600 }}>{MOT_SUPPRIMER}</strong> })}
                    <div data-supprimer-reste={Math.ceil(preuve.resteMs / 60000)} style={{ ...txt, fontSize: 12, marginTop: 2 }}>{tr('sup.reste', { n: Math.max(1, Math.ceil(preuve.resteMs / 60000)) })}</div>
                  </div>
                )}
                {preuve.cas === 'oauth-ancien' && (
                  <div data-supprimer-reconnexion="" style={{ ...txt, marginTop: 4 }}>
                    {tr('sup.sansMdp')}
                  </div>
                )}
                {!recente && preuve.oauth.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                    {/* (29 déc., revue-parametres #19) UN plein par écran : le premier fournisseur seul, et aucun quand le geste final
                        (« Supprimer dans 30 jours », plein) est déjà là. */}
                    {preuve.oauth.map((p, i) => (
                      <Bouton key={p} variante={preuve.cas === 'oauth-ancien' && i === 0 && !(recente || champMdp) ? 'primaire' : 'secondaire'} onClick={() => reconnecter(p)} disabled={!!recoEnCours} data-supprimer-reconnecter={p}>
                        {recoEnCours === p ? tr('sup.ouverture') : tr('sup.recoAvec', { nom: nomFournisseur(p) })}
                      </Bouton>
                    ))}
                  </div>
                )}
                {(recente || champMdp) && (
                  <label style={{ display: 'block', ...txt, marginTop: 10 }}>
                    {trj('sup.taperMaj', { mot: <strong data-supprimer-mot="" style={{ color: C.text, fontWeight: 600 }}>{MOT_SUPPRIMER}</strong> })}
                    <input type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={tape} onChange={(e) => setTape(e.target.value)}
                      data-fermer-confirmation="" aria-label={tr('sup.taperAria', { mot: MOT_SUPPRIMER })} style={champ}/>
                  </label>
                )}
                {champMdp && (
                  <>
                    <label style={{ display: 'block', ...txt, marginTop: 10 }}>
                      {tr('sup.mdp')}
                      <input type="password" autoComplete="current-password" value={mdp} onChange={(e) => setMdp(e.target.value)}
                        data-supprimer-mdp="" style={champ}/>
                    </label>
                    <div style={{ ...txt, fontSize: 12, marginTop: 6 }}>{tr('sup.pasMdp')}</div>
                  </>
                )}
                {(recente || champMdp) && (
                  // (16 déc., suppression-gras — coordinateur : « on ne voit pas que c'est un bouton ») Le geste final est LE plein de la
                  // feuille (encre, pleine largeur, 44 px ; éteint en gris tant que le formulaire n'est pas valide) : « danger » le dessinait
                  // en texte nu, décalé. Jamais rouge (§7 : le rouge est aux doublons de N°).
                  <Bouton variante="primaire" plein onClick={valider} disabled={!peutEnvoyer || occupe} data-fermer-bouton="" style={{ marginTop: 16, width: '100%' }}>
                    {occupe ? tr('sup.envoi') : info.vide ? tr('sup.maintenant') : tr('sup.dansJours', { n: info.graceJours || 30 })}
                  </Bouton>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
// Le contact de VRM (src/contact.js, une seule source avec la page d'accueil).
function LigneContact() {
  const e = contactEmail();
  return (
    <div data-contact="" style={{ marginTop: 9, fontSize: 13 }}>
      Contact : {e
        ? <a href={`mailto:${e}`} style={{ color: C.accentTexte, fontWeight: 400, textDecoration: 'none' }}>{e}</a>
        : <span data-contact-absent="" style={{ color: C.muted }}>{CONTACT_A_VENIR}</span>}
    </div>
  );
}
// ⟦← App.jsx #40⟧
// ── LA PAGE ABONNEMENT (8 nov., « abonnement propre ») ──────────────────────
// En tête, UNE carte : l'état (essai · abonné · résilié · paiement en échec ·
// abonnement terminé · pas d'abonnement), la phrase de ce qui se passe ensuite, et
// les gestes. Puis des rangées iOS : la carte bancaire et la page de gestion de
// Stripe (factures, carte, adresse — le PORTAIL CLIENT, `mode=portail`, ouvert
// sur SON client seul, côté serveur), et « Résilier » : deux clics (la rangée,
// puis la confirmation), comme l'exige la résiliation en ligne (art. L215-1-1).
// L'état vient de `etatAbonnement` (src/abonnement/etatAbonnement.js) — la même
// règle que la ligne de la coque. Les `data-abonnement` d'avant sont gardés
// (actif · sans · impaye · proprietaire · non-branche · pas-su · chargement),
// `data-abonnement-etat` dit l'état fin. Le parrainage vit À CÔTÉ (son groupe).
// L'en-tête de la page : l'état, le titre, la phrase de ce qui suit, les gestes.
// (15 déc., essai de 3 jours) `sur` : la durée de CET essai (lue : 3, ou 7 pour un essai d'avant) — jamais un 7 écrit en dur ;
// pas sue ⇒ aucune jauge (le titre dit déjà les jours restants).
// (22 déc., audit-legal) Prix, durée, renouvellement : dits JUSTE AVANT le bouton qui ouvre le paiement (src/abonnement/recapPaiement.js).
function Tete({ etat, titre, phrase, children, jauge, sur }) {
  return (
    <div className="vrm-abo-tete">
      <div className="vrm-abo-etat">{etat}</div>
      {titre ? <div className="vrm-abo-titre">{titre}</div> : null}
      {phrase ? <div className="vrm-abo-phrase">{phrase}</div> : null}
      {jauge != null && sur > 0 ? <div className="vrm-abo-jauge" role="progressbar" aria-label={tr('td.joursEssaiEcoules')} aria-valuemin={0} aria-valuemax={sur} aria-valuenow={Math.min(sur, Math.max(0, sur - jauge))} data-essai-duree={sur}><span style={{ width: `${Math.round(Math.min(sur, Math.max(0, sur - jauge)) / sur * 100)}%` }}/></div> : null}
      {children}
    </div>
  );
}
// (21 déc., décision finale) L'offre choisie avant de payer : Extension (10 €) si le serveur l'a OUVERTE et qu'il l'a
// choisie, sinon Tout VRM (20 €). Plus d'offre à 15 €.
// (22 déc., grille 10 / 20 / 25 €) + 25 € (`illimite`), s'il est ouvert.
const offreDe = (e, choix) => (choix === 'illimite' && e && e.offres && e.offres.illimite && e.offres.illimite.ouvert) ? 'illimite'
  : (choix === 'extension' && e && e.offres && e.offres.extension && e.offres.extension.ouvert) ? 'extension' : 'pro';
// Les quotas du Gratuit (« 3/5 ce mois-ci »), tels que le serveur les a comptés ; « — » s'il n'a pas pu.
// (21 déc., décision finale) Et les comptes Vinted de l'offre (« 1/1 »). Une limite ATTEINTE : une ligne courte et le
// bouton (secondaire : le plein de l'écran reste le paiement) vers l'offre qui la lève (`onPasser(plan)`).
// (21 déc., premier lancement) Les comptes qui tiennent une place, et « Libérer cette place » (src/abonnement/PlacesComptes.jsx).
const PlacesComptes = aLaDemande(() => import('../abonnement/PlacesComptes.jsx'));
async function envoyerLiberation(compte) {
  const r = await fetch('/api/compte?mode=liberer-place', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ compte }) });
  let corps = null; try { corps = await r.json(); } catch (_) {}
  return { status: r.status, corps };
}
function PlacesIci({ x, onRelire }) {
  const [comptes, setComptes] = React.useState(undefined);
  React.useEffect(() => { let m = false; fetchVintedAccounts().then((l) => { if (!m) setComptes(Array.isArray(l) ? l : null); }).catch(() => { if (!m) setComptes(null); }); return () => { m = true; }; }, []);
  return <React.Suspense fallback={null}><PlacesComptes x={x} comptes={comptes} Groupe={GroupeIos} Rangee={RangeeIos} Bouton={BoutonBase}
    confirmer={askConfirm} envoyer={envoyerLiberation} dire={toast} onRelire={onRelire}/></React.Suspense>;
}
function QuotasGratuit({ x, onPasser, contour = false, onRelire = null }) {
  const l = lignesQuotas(x);
  const c = ligneComptes(x);
  if (!l.length && !c) return null;
  const plein = l.some((q) => q.plein) ? 'quota' : c && c.plein ? 'comptes' : null;
  const suivante = offreSuivante(x && x.plan);
  return (<>
    <GroupeIos titre={tr('offres20.quota.titre')} data-quotas-gratuit="">
      {c ? <RangeeIos titre={tr('offres.comptes.titre')} data-quota="comptes" data-quota-utilise={c.utilise == null ? 'pas-su' : c.utilise} data-quota-plein={c.plein ? '' : undefined}
        valeur={c.utilise == null ? '—' : tr('offres.comptes.valeur', { n: c.utilise, max: c.plafond })}/> : null}
      {l.map((q) => <RangeeIos key={q.action} titre={tr('offres20.quota.' + q.action)} data-quota={q.action} data-quota-utilise={q.utilise == null ? 'pas-su' : q.utilise} data-quota-plein={q.plein ? '' : undefined}
        valeur={q.utilise == null ? '—' : tr(q.periode === 'semaine' ? 'offres20.quota.semaine' : q.periode === 'jour' ? 'offres20.quota.jour' : 'offres20.quota.mois', { n: q.utilise, max: q.plafond })}/>)}
    </GroupeIos>
    {c ? <PlacesIci x={x} onRelire={onRelire}/> : null}
    {plein && suivante ? (
      <ProposerOffre raison={plein} plan={x && x.plan} cible={suivante} contour={contour} attrs={{ 'data-limite-atteinte': plein }}
        action={typeof onPasser === 'function' ? { libelle: tr('offres.passer', { nom: tr('offres.nom.' + suivante) }), onClick: () => onPasser(suivante), attrs: { 'data-limite-passer': suivante } } : null}/>
    ) : null}
  </>);
}
function MonAbonnement() {
  const [cases, setCases] = React.useState({ cgv: false, acces: false, risques: false });
  // (1er déc., lot formule-annuelle) Mensuel / Annuel avant de payer (l'annuel n'existe que si le serveur l'a ouvert).
  const [formule, setFormule] = React.useState('mensuel');
  // (19 déc., offres 20/25) Avant de payer : l'offre (Solo / Pro) et la plateforme de Solo, choisies par LUI (jamais devinées).
  const [offreChoisie, setOffreChoisie] = React.useState(() => prendreOffreDemandee() || '');   // (26 déc.) '' : aucune carte allumée tant qu'il n'a pas choisi
  // (21 déc. nuit) Une proposition de l'app (ProposerOffre) ouvre cet écran sur SON offre, même déjà ouvert.
  const [sujetOffre, setSujetOffre] = React.useState(() => prendreSujetDemande());
  React.useEffect(() => { const f = () => { const c = prendreOffreDemandee(); if (c) setOffreChoisie(c); setSujetOffre(prendreSujetDemande()); }; window.addEventListener('vrm:offre-demandee', f); return () => window.removeEventListener('vrm:offre-demandee', f); }, []);
  // (24 déc., Julien : « 2 offres à 10 € et 2 offres à 19,99 €, une pour Vinted et une pour eBay ») LE SITE de l'offre payée :
  // choisi par LUI sur la carte (VersionsSite) ; une seule version ouverte ⇒ elle, d'emblée ; deux ⇒ aucune tant qu'il n'a pas choisi.
  const [plateforme, setPlateforme] = React.useState(() => siteParDefaut());
  const siteDe = (cle) => (['extension', 'pro'].includes(cle) ? plateforme : '');
  const cgv = casesCgvCochees(cases);
  const cgvPaiement = casesPaiementCochees(cases);   // (27 déc.) payer : + la case du risque lié aux plateformes
  const [eLu, setE] = React.useState(undefined);
  const e = React.useMemo(() => avecPlanPaye(eLu), [eLu]);   // (26 déc.) cet écran parle de SON offre, même quand VRM est ouvert à tous
  const [fx, setFx] = React.useState(undefined);
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  // (29 déc., revue abonnement) Revenu de Stripe par « ← » (page restaurée du cache du navigateur) : « Ouverture… » ne reste pas figé.
  React.useEffect(() => { const f = (ev) => { if (ev && ev.persisted) setOccupe(''); }; window.addEventListener('pageshow', f); return () => window.removeEventListener('pageshow', f); }, []);
  // (21 déc., premier lancement) Après « Libérer cette place » : relire ce que le serveur dit (jamais supposer).
  const relireAbo = () => { lireAbonnement({ frais: true }).then((x) => { if (x) { setE(x); publierAbonnement(x); } }).catch(() => {}); };
  // (24 déc., proposition 61) Ses comptes Vinted lus (le fait « N comptes pas suivis ») : pas lus ⇒ le fait n'est pas dit.
  const [comptesLus, setComptesLus] = React.useState(undefined);
  const planLu = e && e.plan;
  React.useEffect(() => { if (planLu !== 'extension') return undefined; let m = false; fetchVintedAccounts().then((l) => { if (!m) setComptesLus(Array.isArray(l) ? l : null); }).catch(() => { if (!m) setComptesLus(null); }); return () => { m = true; }; }, [planLu]);
  // (23 déc.) Un code partenaire rattaché au toucher « S'abonner » : la remise change, le prix affiché est relu.
  React.useEffect(() => { const f = () => relireAbo(); window.addEventListener('vrm-abonnement-relire', f); return () => window.removeEventListener('vrm-abonnement-relire', f); }, []);
  React.useEffect(() => {
    let mort = false;
    (async () => {
      let x = await lireAbonnement();
      // De retour de Stripe : le webhook peut avoir quelques secondes de retard.
      // (29 déc., revue abonnement) Une lecture ratée (`null` : 503, 401 du renouvellement de session, réseau) est « pas encore lu » :
      // l'attente continue (avant, `x &&` arrêtait tout et l'écran se figeait sur « pas su »).
      for (let i = 0; RETOUR_ABONNEMENT === 'merci' && (!x || (!x.actif && !x.refusPays)) && i < 8 && !mort; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        x = await lireAbonnement({ frais: true });
      }
      if (mort) return;
      setE(x);
      if (x && RETOUR_ABONNEMENT === 'merci') publierAbonnement(x);   // (28 déc.) toute l'app s'ouvre avec cet écran
      // (27 déc.) Le webhook tarde encore : l'écran se met à jour seul (toutes les 10 s, 3 min), sans qu'il ait à recharger.
      if (RETOUR_ABONNEMENT === 'merci' && (!x || (!x.actif && !x.refusPays))) (async () => {
        for (let i = 0; i < 18 && !mort; i++) {
          await new Promise((r) => setTimeout(r, 10000));
          if (mort) return;
          const y = await lireAbonnement({ frais: true }).catch(() => null);
          if (!mort && y && (y.actif || y.refusPays)) { setE(y); publierAbonnement(y); return; }
          if (!mort && y && x == null) { x = y; setE(y); }   // la première vraie lecture remplace le « pas su »
        }
      })();
    })();
    return () => { mort = true; };
  }, []);
  // Les factures n'existent que pour quelqu'un qui a (eu) un client Stripe. (29 déc., revue compte) Lues dès que l'abonnement
  // LU le permet — pas seulement à la première lecture (ratée, ou `peutGerer` apparu après le retour de Stripe).
  const facturesLisibles = !!(eLu && eLu.configure && !eLu.proprietaire && eLu.peutGerer);
  React.useEffect(() => {
    if (!facturesLisibles) return undefined;
    let mort = false;
    lireFactures().then((f) => { if (!mort) setFx(f); }).catch(() => { if (!mort) setFx(null); });
    return () => { mort = true; };
  }, [facturesLisibles]);
  const agir = async (mode) => {
    if (mode === 'checkout' && !cgvPaiement) { setMsg(tr('risque.casesPaiement')); return; }
    const offre = offreDe(e, offreChoisie);
    if (mode === 'checkout' && ['extension', 'pro'].includes(offre) && !plateforme) { setMsg(tr('plans20.site.manque')); return; }
    setOccupe(mode); setMsg('');
    // (1er déc.) « formule » : la page de gestion de Stripe ouverte sur le changement d'offre (Mensuel ⇄ Annuel).
    const annuel = mode === 'checkout' && formule === 'annuel' && !!annuelDe(e, offre);
    const m = mode === 'formule' ? await ouvrirStripe('portail', { flux: 'formule' })
      : await ouvrirStripe(mode, mode === 'checkout' ? { cgv: true, accesImmediat: true, risques: true, plan: offre, ...(siteDe(offre) ? { plateforme: siteDe(offre) } : {}), ...(annuel ? { intervalle: 'annuel' } : {}) } : null);
    if (m) { setMsg(m); setOccupe(''); }
  };
  // (20 déc., Julien : « 3 jours gratuits pour les 15 et 20 euros, sans engagement et sans carte bancaire ») L'essai SANS
  // carte : le serveur vérifie tout (une fois par compte, e-mail vérifié, comptes Vinted) et range début et fin.
  const essayer = async () => {
    const offre = offreDe(e, offreChoisie);
    if (!['extension', 'pro', 'illimite'].includes(offre)) return;   // (22 déc., 17 h 53) l'essai de 3 jours : toutes les offres payantes
    if (['extension', 'pro'].includes(offre) && !plateforme) { setMsg(tr('plans20.site.manque')); return; }   // (24 déc.) le site de l'essai : le sien
    setOccupe('essai'); setMsg('');
    try {
      const r = await fetch('/api/compte?mode=essai-sans-carte', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ plan: offre, ...(siteDe(offre) ? { plateforme: siteDe(offre) } : {}) }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j && j.ok) {
        // (27 déc.) L'écran se redessine avec la nouvelle offre (à 9,99 € il revient à la liste des Paramètres) : sans ce mot,
        // rien ne disait que l'essai avait commencé.
        const fin = j.essaiServeur && j.essaiServeur.fin;
        if (fin) toast(tr('offres20.essai.enCours', { date: dateLisible(fin) }));
        const x = await lireAbonnement({ frais: true }); if (x) { setE(x); publierAbonnement(x); }
      } else setMsg(messageServeur(j, 'offres20.essai.erreur'));
    } catch (_) { setMsg(tr('offres20.essai.erreur')); }
    setOccupe('');
  };
  const enEssai = !!(e && e.statut === 'trialing');
  // (9 nov., Solo par plateforme) Un choix fait dans la feuille « Quel compte vend ? »
  // (publié par elle) se relit ici tout de suite ; et les comptes des autres plateformes
  // (lus seulement en Solo) disent quelles rangées montrer.
  React.useEffect(() => suivreAbonnement((x) => { if (x && typeof x === 'object' && x.ok !== false) setE((p) => (p ? { ...p, plateformeSolo: x.plateformeSolo !== undefined ? x.plateformeSolo : p.plateformeSolo } : p)); }), []);
  // (23 déc.) Le montant prélevé à la reprise : celui que le serveur a lu de SON abonnement (remise à vie comprise).
  // (29 déc., revue abonnement) Pas lu (`montant: null` : remise non développée, autre devise…) ⇒ « — » et la raison, JAMAIS le
  // prix de liste (il ignore la remise à vie : un « pas su » devenait un montant affirmé).
  const montantReprise = (pz) => (pz && pz.montant ? montantLisible(pz.montant.centimes / 100, pz.montant.devise) : tr('ab29.montantPasSu'));
  // « Plutôt faire une pause ? » — proposée UNIQUEMENT ici, dans le parcours de résiliation, à un abonnement qui y a droit.
  // Rend true si une pause a été posée (la résiliation s'arrête là), false pour continuer vers « Résilier », null = rien.
  // (24 déc., proposition 60 — Julien : « oui ») « Plutôt l'offre du dessous ? » : à côté de la pause, l'offre juste en dessous de
  // la sienne, ouverte (src/abonnement/montee.js `offreDessous`, le rang du serveur), son prix tel que Stripe l'écrit et la mention
  // TVA ; choisie ⇒ la descente existante (`changer-plan`, à la fin de la période payée), CGV acceptées dans la confirmation.
  const proposerPause = async () => {
    const pp = etatAbonnement(e).pausePossible;
    const pauseOk = !!(pp && pp.ok && pp.propositions.length);
    const dessous = e && e.statut === 'active' && !e.annuleFinPeriode ? offreDessous(e.plan, ouvertesDe(e)) : null;
    const prixDessous = dessous && e.offres[dessous] && e.offres[dessous].texte ? (prixOffreLangue(e.offres[dessous].texte, dessous) || null) : null;
    if (!pauseOk && !(dessous && prixDessous)) return false;
    const optDessous = dessous && prixDessous ? [['offre:' + dessous, tr('montee.dessous.option', { nom: tr('offres.nom.' + dessous), prix: prixDessous, tva: tr('tva.mention.' + mentionTva(e)) })]] : [];
    const choix = await askChoix({ title: tr(pauseOk ? 'abopause.offre.titre' : 'montee.dessous.titre'), desc: tr(pauseOk ? (optDessous.length ? 'montee.dessous.descPause' : 'abopause.offre.desc') : 'montee.dessous.desc'),
      options: [...optDessous, ...(pauseOk ? pp.propositions.map((q) => [String(q.mois), tr(q.mois === 1 ? 'abopause.offre.un' : 'abopause.offre.n', { n: q.mois, date: dateLisible(q.prelevement) })]) : []), ['resilier', tr('abopause.offre.non')]],
      cancel: tr('abopause.garder') });
    if (choix == null) return null;
    if (choix === 'resilier') return false;
    if (String(choix).startsWith('offre:')) { await changerOffre(String(choix).slice(6), { depuisResiliation: true }); return null; }
    const q = pp.propositions.find((x) => String(x.mois) === String(choix));
    if (!q) return null;
    const oui = await askConfirm({ title: tr(q.mois === 1 ? 'abopause.conf.titreUn' : 'abopause.conf.titre', { n: q.mois }),
      desc: tr('abopause.conf.desc', { debut: dateLisible(q.debut), reprise: dateLisible(q.prelevement), prix: montantReprise(q) }),
      ok: tr('abopause.conf.ok'), cancel: tr('abopause.garder') });
    if (!oui) return null;
    setOccupe('pause'); setMsg('');
    const r = await demanderPause(q.mois);
    setOccupe('');
    if (!r.ok) { setMsg(phraseRefusPause(r)); return null; }
    const x = await lireAbonnement({ frais: true }).catch(() => null);
    if (x) { setE(x); publierAbonnement(x); }
    toast(tr('abopause.posee', { date: dateLisible(q.prelevement) }));
    return true;
  };
  const reprendreDePause = async () => {
    const pz = etatAbonnement(e).pause;
    if (!pz) return;
    const oui = await askConfirm(pz.enCours
      ? { title: tr('abopause.reprendre.titre'), desc: tr('abopause.reprendre.desc', { prix: montantReprise(pz) }), ok: tr('abopause.reprendre.ok'), cancel: tr('abopause.annulerGeste') }
      : { title: tr('abopause.annuler.titre'), desc: tr('abopause.annuler.desc', { date: e && e.finPeriode ? dateLisible(e.finPeriode) : '—' }), ok: tr('abopause.annuler.ok'), cancel: tr('abopause.annulerGeste') });
    if (!oui) return;
    setOccupe('reprendre-pause'); setMsg('');
    const r = await retirerPause();
    setOccupe('');
    if (!r.ok) { setMsg(phraseRefusPause(r)); return; }
    const x = await lireAbonnement({ frais: true }).catch(() => null);
    if (x) { setE(x); publierAbonnement(x); }
    toast(tr(r.enCours ? 'abopause.reprise' : 'abopause.annulee'));
  };
  // (30 déc., v18-pret — L215-1-1) `direct` : arrivé par « Résilier mon abonnement » (Menu, carte du compte). Pas de détour par
  // « Plutôt une pause ? » sur ce chemin : Menu → « Résilier mon abonnement » → « Résilier » (la date de fin dite), trois touchers.
  // Depuis Paramètres → Abonnement → Résilier, la pause et l'offre du dessous restent proposées.
  const resilierOuReprendre = async (reprendre, { direct = false } = {}) => {
    if (!reprendre && !enEssai && !direct) {
      const p = await proposerPause();
      if (p !== false) return;
    }
    if (!reprendre) {
      const finLue = e && e.finPeriode ? dateLisible(e.finPeriode) : '';
      // (23 déc.) En pause : rien n'est prélevé jusqu'à la fin, et l'abonnement s'arrête au lieu de reprendre.
      const enPause = etatAbonnement(e).etat === 'pause';
      const oui = await askConfirm(enPause ? { title: tr('abopause.resilierConf.titre'), desc: tr('abopause.resilierConf.desc'), ok: tr('abopause.resilier'), cancel: tr('abopause.garder'), danger: true } : { title: tr(enEssai ? 'ab29.resil.titreEssai' : 'ab29.resil.titre'),
        desc: tr(enEssai ? 'ab29.resil.descEssai' : 'ab29.resil.desc', { jusqua: jusquA(finLue, enEssai) }),
        ok: tr('ab29.resil.ok'), cancel: tr('ab29.resil.garder'), danger: true });
      if (!oui) return;
    }
    setOccupe(reprendre ? 'reprendre' : 'resilier'); setMsg('');
    const r = await choisirResiliation(reprendre);
    setOccupe('');
    if (!r.ok) { setMsg(r.message); return; }
    // (28 déc.) Publié aussi : le bandeau du haut ne promet plus un prélèvement qu'il vient d'arrêter.
    // (29 déc., revue compte) La réponse BRUTE du serveur (`eLu`), jamais la vue d'affichage `avecPlanPaye` (son `plan` brideraient
    // les ventes et fermeraient des écrans tant que VRM est ouvert à tous) ; puis relue du serveur (le cache de 60 s aussi).
    if (eLu) { const x = { ...eLu, annuleFinPeriode: r.annuleFinPeriode, finPeriode: r.finPeriode || eLu.finPeriode }; setE(x); publierAbonnement(x); }
    relireAbo();
    const dateFin = dateLisible(r.finPeriode || (e && e.finPeriode));
    toast(r.annuleFinPeriode ? (dateFin ? tr('td.abo.resilie', { date: dateFin }) : tr('td.abo.resilieSansDate')) : tr('td.abo.repris'));
  };
  const et = etatAbonnement(e);
  // (22 déc., audit légal — L215-1-1) Arrivé par « Résilier mon abonnement » (Menu, menu du compte) : la confirmation s'ouvre
  // seule, une fois l'abonnement lu et vivant (src/abonnement/resilierDirect.js). Troisième toucher : « Résilier ».
  const etatLu = et.etat;
  React.useEffect(() => {
    if (etatLu !== 'actif' && etatLu !== 'essai') return;
    if (prendreDemandeResiliation()) resilierOuReprendre(false, { direct: true });
  }, [etatLu]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (29 déc., revue compte) Déjà ouvert et lu : la demande arrive par le signal (sinon elle expirait sans confirmation).
  const resilierRef = React.useRef(null); resilierRef.current = { etatLu, resilierOuReprendre };
  React.useEffect(() => {
    const f = () => { const c = resilierRef.current; if (c && (c.etatLu === 'actif' || c.etatLu === 'essai') && prendreDemandeResiliation()) c.resilierOuReprendre(false, { direct: true }); };
    window.addEventListener(EVT_RESILIER_DEMANDE, f); return () => window.removeEventListener(EVT_RESILIER_DEMANDE, f);
  }, []);
  // (9 nov.) SOLO ⇄ PRO : le prix change chez Stripe (prorata), CGV cochées avant.
  // (19 déc., offres 20/25) Vers Solo : la plateforme choisie sur la carte part avec le changement.
  // (21 déc., décision finale) Extension ⇄ Tout VRM, seulement.
  // (23 déc., lancement — Julien : « si j'augmente, toutes les fonctionnalités payées ; si je redescends, je perds ce que j'avais »)
  // LA règle du serveur (api/_lib/changement-offre.js `sensChangement`, rendue par l'aperçu) dit, AVANT la confirmation, quand ça change :
  // monter = tout de suite (prorata payé maintenant) ; descendre = à la fin de la période payée (« tu gardes tout jusque-là »).
  const changerOffre = async (plan, { depuisResiliation = false } = {}) => {
    if (!['pro', 'extension', 'illimite'].includes(plan)) return;   // (22 déc.) + 25 €
    if (plan === 'illimite' && !illimiteOuvertAuxClients()) { setMsg(tr('pf.bientot')); return; }   // (23 déc.) eBay « Bientôt »
    if (!cgv && !depuisResiliation) { setMsg(tr('risque.casesOffre')); return; }
    const nom = tr('offres.nom.' + plan);
    const finTxt = e && e.finPeriode ? dateLisible(e.finPeriode) : '';
    // (26 déc., ro-prorata — Julien : « mets aussi le prorata, si une personne change l'abonnement ») Ce qu'il paie, lu chez Stripe,
    // AVANT de confirmer (src/abonnement/apercuProrata.js) ; pas lu ⇒ dit, et rien n'est confirmé.
    // De 24,99 € (deux sites) vers une offre à UN site : lequel, choisi ici (le serveur l'exige, jamais deviné).
    let site = null;
    if (e && e.plan === 'illimite' && plan !== 'illimite') {
      site = await askChoix({ title: tr('prorata.site.choix'), desc: tr('prorata.site.choixDesc'), options: [['vinted', 'Vinted'], ['ebay', 'eBay']], cancel: tr('plans20.annuler') });
      if (site == null) return;
    }
    await appliquerAvecApercu({ occupe: plan, plan, corps: { plan, ...(site ? { plateforme: site } : {}) },
      textes: (a) => (a.sens === 'descend'
        ? { title: tr('lc.abo.descend.titre', { nom }), desc: (finTxt ? tr('lc.abo.descend.desc', { nom, date: finTxt }) : tr('lc.abo.descend.descSans', { nom })) + (depuisResiliation ? ' ' + tr('montee.dessous.cgv') : ''), ok: tr('offres.passer', { nom }) }
        : { title: tr('lc.abo.monte.titre', { nom }), desc: tr('lc.abo.monte.desc', { nom }), ok: a.aujourdhui > 0 ? tr('prorata.payer', { n: eurosApercu(a.aujourdhui) }) : tr('offres.passer', { nom }) }),
      reussi: (j, x) => {
        if (j.effet === 'fin-periode') { const pcx = x && x.prochainChangementOffre; const mt = montantPrevu(pcx, plan); toast(j.prochainChangement && j.prochainChangement.le && mt ? tr('lc.abo.prevu', { nom, prix: mt, date: dateLisible(j.prochainChangement.le) }) : tr('lc.abo.prevuSans', { nom })); }
        else toast(Number.isInteger(j.preleve) && j.preleve > 0 ? tr('prorata.fait', { nom, n: eurosApercu(j.preleve) }) : tr('offres.change', { nom }));
      } });
  };
  // Aperçu → SA confirmation (le montant dedans) → le changement, à la date de cet aperçu. Partagé par l'offre et le rythme.
  const appliquerAvecApercu = async ({ occupe: quoi, corps, textes, reussi }) => {
    setOccupe(quoi); setMsg('');
    const r = await changerAvecApercu({ corps, entetes: enTeteSession,
      demander: (a, note) => askConfirm({ ...textes(a), contenu: <ApercuProrata a={a} x={e} note={note}/>, cancel: tr('plans20.annuler') }) });
    if (r.annule) { setOccupe(''); return; }
    const relu = r.ok || r.j ? await lireAbonnement({ frais: true }).catch(() => null) : null;   // l'offre RELUE (un double toucher a pu la changer quand même)
    if (relu) { setE(relu); publierAbonnement(relu); }
    if (r.ok && r.j.effet === 'en-attente') { setMsg(tr('lc.abo.enAttente')); if (typeof r.j.lienPaiement === 'string' && /^https:\/\/invoice\.stripe\.com\//.test(r.j.lienPaiement)) { try { window.location.assign(r.j.lienPaiement); } catch (_) {} } }
    else if (r.ok) reussi(r.j, relu);
    else if (r.raison === 'inchange') setMsg(tr('lc.abo.pasChange'));
    else if (r.raison === 'banque') setMsg(tr(r.j.descenteRemise ? 'prorata.banqueRemise' : r.j.descenteAnnulee ? 'prorata.banqueAnnulee' : 'prorata.banque'));
    else if (r.raison === 'reseau') setMsg(tr('prorata.horsLigne'));
    else if (r.raison === 'inconnu') setMsg(tr('rp29.offrePasSu'));
    else setMsg(['apercu', 'illisible'].includes(r.raison) ? tr('prorata.illisible') : (r.message || tr('lc.abo.pasChange')));
    setOccupe('');
  };
  // (26 déc., ro-prorata) AU MOIS ⇄ À L'ANNÉE, dans VRM (avant : la page de Stripe, sans dire le montant). Même offre, mêmes règles :
  // à l'année tout de suite (moins le temps déjà payé), au mois à la fin de l'année payée. Pendant un essai avec carte : la page de Stripe.
  const changerRythme = (intervalle) => {
    if (enEssai) return agir('formule');
    const k = 'prorata.' + intervalle;
    return appliquerAvecApercu({ occupe: 'formule', corps: { plan: e.plan, intervalle },
      textes: (a) => ({ title: tr(k + '.titre'), desc: tr(k + '.desc') + ' ' + tr('montee.dessous.cgv'), ok: a.aujourdhui > 0 ? tr('prorata.payer', { n: eurosApercu(a.aujourdhui) }) : tr(k + '.ok') }),
      reussi: (j) => toast(j.effet === 'fin-periode' && j.prochainChangement ? tr('prorata.mensuel.prevu', { date: dateLisible(j.prochainChangement.le) }) : tr('prorata.annuel.fait')) });
  };
  // (23 déc., lancement) « Garder mon offre » : annule la descente prévue (rien n'est prélevé, rien ne change d'ici là).
  const garderOffre = async () => {
    if (!e || !e.plan) return;
    setOccupe('garder'); setMsg('');
    try {
      const r = await fetch('/api/compte?mode=changer-plan', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ plan: e.plan, garder: true }) });
      const j = await r.json().catch(() => ({}));
      const x = await lireAbonnement({ frais: true }).catch(() => null);
      if (x) { setE(x); publierAbonnement(x); }
      if (r.ok && j && j.ok) toast(tr('lc.abo.garde', { nom: tr('offres.nom.' + e.plan) })); else setMsg(messageServeur(j, 'lc.abo.pasChange'));
    } catch (_) { setMsg(tr('lc.abo.pasChange')); }
    setOccupe('');
  };
  // (19 déc.) Changer la plateforme de SON Solo : un toucher sur une pastille, une confirmation (30 jours).
  const changerPlateforme = async (pf) => {
    const nom = NOMS_PLATEFORMES_SOLO[pf] || pf;
    const ch = plateformeChoisie(e);
    // (24 déc.) Une offre à UN site (9,99 / 19,99) : passer sur l'autre version se confirme toujours (le serveur l'exige, `confirme`).
    const unSite = !!(e && ['extension', 'pro'].includes(e.plan));
    let ap = null;
    if (unSite) {   // (26 déc.) ce que ça change à ce qu'il paie (rien), lu avant de confirmer
      setOccupe('plateforme'); setMsg('');
      const l = await lireApercu({ mode: 'compte-vendeur', corps: { plateforme: pf }, entetes: enTeteSession });
      setOccupe('');
      if (!l.ok) { setMsg(l.raison === 'reseau' ? tr('prorata.horsLigne') : l.message || tr('prorata.illisible')); return; }
      ap = l.apercu;
    }
    if (ch || unSite) { const oui = await askConfirm(unSite ? { title: tr('plans20.site.conf.titre', { site: nom }), desc: tr('plans20.site.conf.desc'), contenu: <ApercuProrata a={ap} x={e}/>, ok: tr('plans20.site.conf.ok', { site: nom }), cancel: tr('plans20.annuler') } : { title: tr('plans20.conf.titre', { nom }), desc: tr('plans20.conf.desc', { nom }), ok: tr('plans20.conf.ok', { nom }), cancel: tr('plans20.annuler') }); if (!oui) return; }
    setOccupe('plateforme'); setMsg('');
    const r = await choisirPlateforme(pf, enTeteSession, { confirme: unSite });
    setOccupe('');
    if (!r.ok) setMsg(r.message);
  };
  const groupeOffres = (
    <div data-groupe-offres="">
      {/* Les offres ne se montrent qu'à un plan SÛR : un ancien prix (9,99 €…) ou un prix pas lu n'affiche jamais le prix du moment à côté du sien. */}
      {/* (21 déc., décision finale) Un abonné voit les deux offres payantes : la sienne (« Ton offre ») et l'autre (« Passer à … »). */}
      {e && ['pro', 'extension', 'illimite'].includes(e.plan) && <SujetOffre sujet={sujetOffre}><OffresSoloPro x={e} occupe={occupe} voulue={offreChoisie} onChanger={e.proprietaire ? null : changerOffre}/></SujetOffre>}
      {/* (24 déc., Julien : « une pour Vinted et une pour eBay ») 9,99 € ou 19,99 € : SON site, et passer sur l'autre version. */}
      {e && !e.proprietaire && ['pro', 'extension'].includes(e.plan) ? <SiteAbonne x={e} occupe={!!occupe} onChanger={changerPlateforme} dateLisible={dateLisible}/> : null}
      {e && !e.proprietaire && ['pro', 'extension', 'illimite'].includes(e.plan) && e.offres && ['pro', 'extension', 'illimite'].some((k) => k !== e.plan && e.offres[k] && e.offres[k].ouvert) && <CaseCgv cases={cases} onChange={setCases}/>}
      {e && e.plan === 'extension' ? <QuotasGratuit x={e} onPasser={changerOffre} onRelire={relireAbo}/> : null}
      {e && e.plan == null && e.planRaison === 'cgv-anterieures' && <div className="vrm-ios-groupe-pied" data-plan-raison="cgv-anterieures" style={{ margin: '8px 16px 0' }}>{tr('plans20.ancienne')}</div>}
    </div>
  );
  const pied = <div className="vrm-ios-groupe-pied" style={{ margin: '12px 16px 0' }}>{tr('ab29.securise')}</div>;
  // (16 nov., lot abonnement-clair) Le rappel 3 jours avant chaque prélèvement : dit tel que le serveur le fait
  // (`rappelPrelevement`, lu par la route) ; pas su ⇒ rien n'est promis.
  const rp = e && e.rappelPrelevement;
  const rappel = rp && typeof rp.actif === 'boolean'
    ? <div className="vrm-ios-groupe-pied" data-rappel-prelevement={rp.actif ? (rp.email ? 'notif-email' : 'notif') : 'eteint'} style={{ margin: '8px 16px 0' }}>{tr(rp.actif ? (rp.email ? 'abonnement.rappel.notifEmail' : 'abonnement.rappel.notif') : 'abonnement.rappel.eteint', { n: rp.joursAvant || 3 })}</div>
    : null;
  if (e === undefined) return <div data-abonnement="chargement" data-abonnement-etat="chargement"><Tete etat={tr('ta17.d.abo.ton')} phrase={RETOUR_ABONNEMENT === 'merci' ? tr('abo.retour.merci') : tr('ab29.jeRegarde')}/></div>;
  if (e === null) return <div data-abonnement="pas-su" data-abonnement-etat="pas-su"><Tete etat={tr('ta17.d.abo.ton')} phrase={tr('ta17.d.abo.pasSu')}/></div>;
  // ⚠️ LE PRIX CHEZ STRIPE ≠ CELUI DES CGV (11 octobre) : dit au SEUL
  //    propriétaire, avec le texte du SERVEUR (`prixStripe.texte` : montant,
  //    devise, rythme), jamais reformaté ici.
  const prixAcorriger = e.proprietaire && e.prixConforme === false && e.prixStripe;
  const mentionsAremplir = e.proprietaire && e.mentionsCompletes === false && Array.isArray(e.mentionsManquantes) && e.mentionsManquantes.length ? e.mentionsManquantes : null;
  const texteStripe = prixAcorriger && typeof e.prixStripe.texte === 'string' && e.prixStripe.texte.trim() ? e.prixStripe.texte : 'un prix différent';
  const note = { fontSize: 13, color: C.text, marginTop: 10, lineHeight: 1.5 };
  const caisseFermee = e.paiementsOuverts === false;   // l'interrupteur du serveur (api/_lib/ouverture-paiements.js)
  // (14 nov., Julien : « dans parrainage je ne sais pas pourquoi il y a mon compte, c'est bizarre ») LE COMPTE
  // PROPRIÉTAIRE : une carte simple « Compte propriétaire · gratuit ». Les offres Solo/Pro et le parrainage sont
  // pour les clients : ils ne s'affichent pas ici. Ce qu'il reste à faire pour laisser les clients payer (mentions
  // légales, prix Stripe, offre Pro) tient en UNE ligne « Ouvrir le paiement · N › » ; sa feuille le dit en mots
  // simples, le détail technique d'avant (mêmes textes, mêmes `data-*`) au bout, replié, pour lui seul.
  if (e.proprietaire) {
    const etapes = [
      mentionsAremplir && { k: 'mentions', l: tr('plateformes.proprio.mentions') },
      e.mentionsCompletes === null && { k: 'mentions-pas-su', l: tr('plateformes.proprio.mentionsPasSu') },
      prixAcorriger && { k: 'prix', l: tr('plateformes.proprio.prix') },
      // (1er janv. 2027) Caisse fermée par l'interrupteur : ce n'est pas l'offre Pro qui manque, c'est son mot.
      caisseFermee ? { k: 'caisse', l: <>{tr('plateformes.proprio.caisse')}{'. '}{tr('op.caisse.geste')}</> } : e.offres && e.offres.pro && !e.offres.pro.ouvert && { k: 'pro', l: tr('plateformes.proprio.pro') },
    ].filter(Boolean);
    return (<>
      <div data-abonnement="proprietaire" data-abonnement-etat="proprietaire">
        <Tete etat={tr('ta17.d.abo.ton')} titre={tr('td.t.compteProprietaire')} phrase={tr('ta17.d.abo.proprio')}/>
        <IaEnLigneCompteur entetes={enTeteSession}/>
      </div>
      {etapes.length ? (
        <div className="vrm-pf-proprio" data-proprio-paiement={etapes.length}>
          <AFaireSite site="proprio-paiement" n={etapes.length} titre={tr('plateformes.proprio.ouvrir')}>
            <p className="vrm-pf-proprio-intro">{tr('plateformes.proprio.intro')}</p>
            <ol className="vrm-pf-proprio-etapes">{etapes.map((x) => <li key={x.k} data-proprio-etape={x.k}>{x.l}</li>)}</ol>
            <details className="vrm-pf-proprio-detail" data-proprio-detail="">
              <summary>{tr('plateformes.proprio.detail')}</summary>
        {mentionsAremplir && (
          <div data-mentions-manquantes={mentionsAremplir.length} style={note}>
            Paiement <b>fermé</b> : mentions légales incomplètes ({mentionsAremplir.join(', ')}). À remplir dans <b>public/legal/editeur.js</b>.{' '}
            <Pourquoi>Le paiement reste fermé tant que les mentions légales sont incomplètes. Elles se remplissent dans public/legal/editeur.js, et l'adresse de contact aussi dans src/contact.js.</Pourquoi>
          </div>
        )}
        {e.mentionsCompletes === null && (
          <div data-mentions-manquantes="pas-su" style={{ ...note, color: C.muted }}>
            Je n'ai pas pu relire <b style={{ color: C.text }}>public/legal/editeur.js</b>{typeof e.mentionsErreur === 'string' && e.mentionsErreur.trim() ? <> (« {e.mentionsErreur.trim().slice(0, 160)} »)</> : null} : paiement fermé.{' '}
            <Pourquoi>Les mentions légales n'ont pas pu être relues : le paiement reste fermé. Écris les textes entre guillemets droits (« "Marie d'Exemple" »).</Pourquoi>
          </div>
        )}
        {prixAcorriger && (
          <div data-prix-stripe="different" style={note}>
            Prix Stripe (<b data-prix-stripe-texte="">{texteStripe}</b>) ≠ CGV (<b>{PRIX_CGV_LISIBLE}</b>) : paiement <b>fermé</b>. Corrige la clé « vrm_solo_mensuel » chez Stripe.{' '}
            <Pourquoi>Stripe → Produits : prix {PRIX_CGV_LISIBLE.replace(' / ', ' par ')}, clé « vrm_solo_mensuel » (« transférer la clé »).</Pourquoi>
          </div>
        )}
        {caisseFermee && (
          <div data-caisse-fermee="" style={note}>
            {tr('plateformes.proprio.caisseFermee')} {tr('op.caisse.geste')}{' '}
            <Pourquoi>{tr('op.caisse.ou', { v: 'VRM_PAIEMENTS_OUVERTS' })}</Pourquoi>
          </div>
        )}
        {!caisseFermee && e.offres && e.offres.pro && !e.offres.pro.ouvert && (
          <div data-pro-geste={e.offres.pro.raison || 'pas-su'} style={note}>
            {e.offres.pro.raison === 'prix-different'
              ? <>L'offre Pro reste <b>fermée</b> : le prix réglé chez Stripe (<b data-pro-prix-stripe="">{e.offres.pro.texteStripe || 'un autre montant'}</b>) n'est pas celui des conditions de vente ({PRIX_PRO_MOIS} € / mois). Corrige le prix « VRM Pro » dans Stripe.</>
              : e.offres.pro.raison === 'prix-illisible'
                ? <>L'offre Pro reste <b>fermée</b> : le prix posé dans <b>STRIPE_PRIX_PRO</b> est introuvable (ou archivé) chez Stripe.</>
                : <>Pro ({PRIX_PRO_MOIS} € / mois) : fermé. Pour l'ouvrir : crée chez Stripe le prix mensuel de clé de recherche « vrm_toutes_mensuel » (STRIPE_PRIX_PRO n'est plus nécessaire).</>}
          </div>
        )}
            </details>
          </AFaireSite>
        </div>
      ) : null}
    </>);
  }
  // Stripe pas branché (`STRIPE_SECRET_KEY` absente) : dit calmement, aucun bouton.
  if (!e.configure && !et.lectureSeule) return <div data-abonnement="non-branche" data-abonnement-etat="non-branche"><Tete etat={tr('ta17.d.abo.ton')} titre={tr('td.t.paiementPasEncoreOuvert')} phrase={tr('ta17.d.abo.fermeRien')}/>{rappel}</div>;
  // (27 déc.) De retour de Stripe SANS abonnement lu : payé (le webhook arrive) ou abandonné (la flèche « retour » de Stripe).
  const noteRetour = RETOUR_ABONNEMENT === 'merci' ? <p className="vf-note" role="status" data-retour-paiement="merci">{tr('abo.retour.merci')}</p>
    : RETOUR_ABONNEMENT === 'annule' ? <p className="vf-note" role="status" data-retour-paiement="annule">{tr('abo.retour.annule')}</p> : null;
  // Un refus se lit juste au-dessus du bouton touché, pas en bas de la page.
  const erreurPayer = msg ? <p role="alert" className="vf-petit" data-payer-erreur="" style={{ color: 'var(--vf-encre)', fontWeight: 600 }}>{msg}</p> : null;
  const test = e.modeTest ? <div data-mode-test="" className="vrm-ios-groupe-pied" style={{ margin: '8px 16px 0' }}>{tr('ab29.modeTest')} <Pourquoi label={tr('td.carteEssai')}>{tr('ab29.carteEssai')}</Pourquoi></div> : null;
  const cb = fx && fx.carte;
  const texteCarte = cb ? `${cb.marque ? cb.marque.charAt(0).toUpperCase() + cb.marque.slice(1) : tr('ab29.carte')} •••• ${cb.fin}${cb.mois && cb.annee ? ` · ${tr('ab29.carte.expire', { date: `${String(cb.mois).padStart(2, '0')}/${String(cb.annee).slice(-2)}` })}` : ''}` : (fx === undefined && e.peutGerer ? tr('ab29.jeRegarde') : null);
  const listeFactures = e.peutGerer ? <FacturesAbonnement fx={fx}/> : null;
  const erreur = msg ? <div role="alert" style={{ fontSize: 13, color: C.warn, margin: '8px 16px 0' }}>{msg}</div> : null;
  // Julien, 8 nov. : sans abonnement, un extrait net, le reste flouté — rien supprimé.
  // (30 déc., décision de Julien) Tant que l'accès est offert (src/accueil-reglages.js), rien n'est jamais effacé : la phrase
  // d'avant reste vraie. Accès payant : 6 mois d'aperçu, puis l'effacement, prévenu 30 j avant (api/_lib/clients-partis.js).
  const apresFin = ACCES_OFFERT_PURGE === false ? tr('purge.apresFin') : tr(e.lecture === true ? 'ab29.apresFin.apercu' : 'ab29.apresFin.intact');
  // Les rangées « paiement » : la carte (portail) et la page de gestion Stripe.
  // (1er déc., lot formule-annuelle) LA FORMULE d'un abonné : au mois avec l'annuel ouvert pour SON plan ⇒ « Passer à
  // l'année · 169,90 € / an · 2 mois offerts » ; à l'année ⇒ « Formule annuelle · Changer de formule ». (26 déc.) Les deux montrent
  // d'abord ce qu'il paie (`changerRythme`, prorata lu chez Stripe). Rien d'autre : pas su ⇒ rien.
  const intervalleAbo = e && e.prixAbonnement && e.prixAbonnement.intervalle;
  const anPlanFr = e && ['extension', 'pro', 'illimite'].includes(e.plan) ? annuelDe(e, e.plan) : null;
  const anPlan = anPlanFr && prixOffreLangue(anPlanFr.texte, e.plan, true) ? { ...anPlanFr, texte: prixOffreLangue(anPlanFr.texte, e.plan, true) } : null;   // (29 déc.) dans la langue
  const groupeFormule = intervalleAbo === 'year'
    ? <GroupeIos titre={tr('formule.titre')}><RangeeIos titre={tr('formule.annuelleActuelle')} detail={tr('formule.changerDetail')} valeur={tr('formule.changer')} onClick={occupe ? undefined : () => changerRythme('mensuel')} data-rangee-formule="annuel"/></GroupeIos>
    : intervalleAbo === 'month' && anPlan
      ? <GroupeIos titre={tr('formule.titre')}><RangeeIos titre={tr('formule.passerAnnuel')} detail={<>{tr('formule.passerAnnuelDetail', { prix: anPlan.texte, n: anPlan.moisOfferts })} <MentionTva x={e}/></>} onClick={occupe ? undefined : () => changerRythme('annuel')} data-rangee-formule="mensuel"/></GroupeIos>
      : null;
  const groupePaiement = (
    <GroupeIos titre={tr('ia.recu.paiement')}>
      {/* (29 déc., revue abonnement) UNE rangée : « Changer de carte » et « Gérer chez Stripe » ouvraient la même page (doublon, §7). */}
      <RangeeIos titre={occupe === 'portail' ? tr('ab29.ouverture') : tr('ab29.carteFactures')} detail={texteCarte ? <span data-carte="">{texteCarte}</span> : tr('ab29.carteFactures.detail')} onClick={occupe ? undefined : () => agir('portail')} data-rangee-carte="" data-rangee-portail=""/>
    </GroupeIos>
  );
  const pc = e && e.prochainChangementOffre && e.prochainChangementOffre.plan && e.prochainChangementOffre.le ? e.prochainChangementOffre : null;
  if (et.etat === 'essai' || et.etat === 'essai-resilie' || et.etat === 'actif' || et.etat === 'resilie') {
    const annule = !!e.annuleFinPeriode;
    const fin = e.finPeriode ? dateLisible(e.finPeriode) : '';
    const prix = prixChampsLangue(e.prixAbonnement) || null;   // (29 déc., revue abonnement) le prix prélevé, dans la langue de VRM
    let tete;
    if (et.etat === 'essai') {
      const j = et.jours;
      const pe = periodeEssai({ statut: 'trialing', finEssai: e.finEssai || e.finPeriode, debutEssai: e.debutEssai });
      tete = <Tete etat={tr('ab29.essai.etat')} jauge={Number.isInteger(j) ? j : null} sur={pe ? pe.duree : null}
        titre={j == null ? tr('ab29.essai.enCours') : j === 0 ? tr('ab29.essai.dernier') : tr('ab29.essai.reste', { n: j })}
        phrase={<span data-essai-phrase="">{tr(fin ? (prix ? 'ab29.essai.phraseDatePrix' : 'ab29.essai.phraseDate') : (prix ? 'ab29.essai.phrasePrix' : 'ab29.essai.phrase'), { date: fin, prix })}</span>}/>;
    } else if (et.etat === 'essai-resilie') {
      tete = <Tete etat={tr('ab29.essaiResilie.etat')} titre={fin ? tr('ab29.finLe', { date: fin }) : tr('ab29.essaiResilie.titre')} phrase={tr('ab29.essaiResilie.phrase', { jusqua: jusquA(fin, true), apres: apresFin })}/>;
    } else if (annule) {
      tete = <Tete etat={tr('ab29.resilie.etat')} titre={fin ? tr('ab29.finLe', { date: fin }) : tr('ab29.resilie.titre')} phrase={tr('ab29.resilie.phrase', { jusqua: jusquA(fin, false), apres: apresFin })}/>;
    } else if (et.pause && !et.pause.enCours) {
      // (23 déc.) UNE PAUSE PRÉVUE : elle commence à la fin du mois payé ; les dates et le montant de la reprise, lus du serveur.
      tete = <Tete etat={tr('abopause.prevue.etat')} titre={<span data-pause-titre="prevue">{tr('abopause.prevue.titre', { debut: dateLisible(et.pause.debut), reprise: dateLisible(et.pause.prelevement) })}</span>}
        phrase={<span data-pause-reprise="">{tr('abopause.prevue.phrase', { date: dateLisible(et.pause.prelevement), prix: montantReprise(et.pause) })}</span>}>
        <div className="vrm-abo-actions"><Bouton variante="secondaire" disabled={!!occupe} onClick={reprendreDePause} data-pause-annuler="">{occupe === 'reprendre-pause' ? tr('abopause.instant') : tr('abopause.annuler.ok')}</Bouton></div>
      </Tete>;
    } else {
      tete = <Tete etat={tr('ta17.d.abo.ton')} titre={<span data-prix-abonnement={prix ? '' : undefined}>{prix ? tr('ab29.abonnePrix', { prix }) : tr('ab29.abonne')}</span>}
        phrase={<>{fin ? tr('ab29.prochain', { date: fin }) : tr('ab29.sansEngagement')} {/* (24 déc., prix garanti) SON abonnement garanti (lu par le serveur, api/_lib/prix-garanti.js) ⇒ « Prix garanti à vie… ». */}{e && e.prixGaranti === true ? <span data-prix-gele="" data-prix-garanti="">{tr('prixGaranti.phrase')}</span> : <span data-prix-gele="">{tr('abopause.prixGele')}</span>}</>}/>;
    }
    return (<>
      <div data-abonnement="actif" data-abonnement-etat={et.etat} data-resilie={annule ? '' : undefined} data-essai-jours={enEssai && Number.isInteger(et.jours) ? et.jours : undefined}>
        {tete}
        {groupeOffres}
        {!annule && !et.pause && !e.proprietaire ? <OffreDessus x={e} comptes={comptesLus} Groupe={GroupeIos} Rangee={RangeeIos} confirmer={askConfirm} dire={toast} entetes={enTeteSession} onRelire={relireAbo} occupe={occupe} setOccupe={setOccupe}/> : null}
        <IaEnLigneCompteur entetes={enTeteSession}/>
        {annule && (
          <div className="vrm-abo-actions" style={{ padding: '0 0' }}>
            <Bouton variante="primaire" plein disabled={!!occupe} onClick={() => resilierOuReprendre(true)}  style={{ marginTop: 12 }}>{occupe === 'reprendre' ? tr('ab29.instant') : tr('ab29.reprendreMon')}</Bouton>
          </div>
        )}
        {/* (29 déc., revue abonnement) Au mois : la proposition de l'annuel REMPLACE le groupe « Formule » quand elle se montre (une offre, une fois). */}
        {!annule && !et.pause ? (!pc && intervalleAbo === 'month' ? <AnnuelPropose x={e} factures={fx} annuel={anPlan} Groupe={GroupeIos} Rangee={RangeeIos} onPasser={occupe ? undefined : () => changerRythme('annuel')} sinon={groupeFormule}/> : groupeFormule) : null}
        {pc && !annule && !et.pause ? (
          <GroupeIos titre={tr('lc.abo.prevuTitre')} data-abo-prevu={pc.plan} data-abo-prevu-le={pc.le}>
            <RangeeIos titre={montantPrevu(pc, pc.plan) ? tr('lc.abo.prevuLigne', { nom: tr('offres.nom.' + pc.plan), prix: montantPrevu(pc, pc.plan), date: dateLisible(pc.le) }) : tr('lc.abo.prevuLigneSans', { nom: tr('offres.nom.' + pc.plan), date: dateLisible(pc.le) })} detail={tr('lc.abo.prevuDetail')}/>
            <RangeeIos titre={occupe === 'garder' ? tr('plans20.unInstant') : tr('lc.abo.garder', { nom: tr('offres.nom.' + e.plan) })} onClick={occupe ? undefined : garderOffre} data-abo-garder=""/>
          </GroupeIos>
        ) : null}
        {groupePaiement}
        {!annule && (
          <GroupeIos titre={tr('td.t.resiliation')} pied={enEssai
            ? tr('ab29.resil.piedEssai', { jusqua: jusquA(fin, true), apres: apresFin })
            : fin ? tr('ab29.resil.piedLe', { date: fin }) : tr('ab29.resil.pied')}>
            <RangeeIos titre={occupe === 'resilier' ? tr('ab29.instant') : tr('ab29.resil.ok')} onClick={occupe ? undefined : () => resilierOuReprendre(false)} data-rangee-resilier=""/>
          </GroupeIos>
        )}
        {/* (26 déc., art. L221-21) Une ligne sobre, à sa place, pendant les 14 jours SEULEMENT (le serveur le dit : `retractation`). */}
        {lignePermise(e) ? <React.Suspense fallback={null}><Retractation limite={e.retractation.limite} entetes={enTeteSession} onFait={relireAbo}/></React.Suspense> : null}
        {rappel}
        {erreur}
        {test}
        {pied}
      </div>
      {listeFactures}
    </>);
  }
  // (23 déc., Julien : « Oui, 1 à 3 mois ») EN PAUSE : rien n'est prélevé, VRM en aperçu (comme sans abonnement), les données
  // intactes. La date et le montant de la reprise (SON prix gelé, sa remise à vie comprise), « Reprendre maintenant », et la
  // résiliation reste possible (aucun prélèvement ne partira).
  if (et.etat === 'pause') {
    const pz = et.pause;
    const finP = e.finPeriode ? dateLisible(e.finPeriode) : '';
    return (<>
      <div data-abonnement="pause" data-abonnement-etat="pause" data-resilie={e.annuleFinPeriode ? '' : undefined}>
        <Tete etat={tr('abopause.etat')} titre={<span data-pause-titre="en-cours">{pz ? tr('abopause.titre', { date: dateLisible(pz.prelevement) }) : tr('abopause.etat')}</span>}
          phrase={<span data-pause-reprise="">{e.annuleFinPeriode ? tr('abopause.phraseResilie', { date: finP || '—' }) : pz ? tr('abopause.phrase', { date: dateLisible(pz.prelevement), prix: montantReprise(pz) }) : tr('abopause.phraseSansDate')}</span>}>
          {pz && !e.annuleFinPeriode ? <div className="vrm-abo-actions"><Bouton variante="primaire" plein disabled={!!occupe} onClick={reprendreDePause} data-pause-reprendre="">{occupe === 'reprendre-pause' ? tr('abopause.instant') : tr('abopause.reprendre.ok')}</Bouton></div> : null}
        </Tete>
        <div className="vrm-ios-groupe-pied" data-prix-gele="" data-prix-garanti={e.prixGaranti === true ? '' : undefined} style={{ margin: '8px 16px 0' }}>{e.prixGaranti === true ? tr('prixGaranti.phrase') : tr('abopause.prixGele')}</div>
        {groupePaiement}
        {!e.annuleFinPeriode && (
          <GroupeIos titre={tr('td.t.resiliation')} pied={tr('abopause.resilierPied')}>
            <RangeeIos titre={occupe === 'resilier' ? tr('abopause.instant') : tr('abopause.resilier')} onClick={occupe ? undefined : () => resilierOuReprendre(false)} data-rangee-resilier=""/>
          </GroupeIos>
        )}
        {rappel}
        {erreur}
        {test}
        {pied}
      </div>
      {listeFactures}
    </>);
  }
  const portePaiementFerme = e.prixConforme === false || e.mentionsCompletes !== true || e.configure === false;
  if (et.etat === 'impaye') {
    return (<>
      <div data-abonnement="impaye" data-abonnement-etat="impaye">
        <Tete etat={tr('ab29.impaye.etat')} titre={tr('td.t.leDernierPrelevementN')}
          phrase={tr('ta17.d.abo.impaye')}>
          <div className="vrm-abo-actions"><Bouton variante="primaire" plein disabled={!!occupe} onClick={() => agir('portail')}>{occupe ? tr('ab29.ouverture') : tr('ab29.majCarte')}</Bouton></div>
        </Tete>
        {texteCarte && <GroupeIos titre={tr('ia.recu.paiement')}><RangeeIos titre={tr('td.t.carteEnregistree')} detail={<span data-carte="">{texteCarte}</span>}/></GroupeIos>}
        {erreur}
        {test}
      </div>
      {listeFactures}
    </>);
  }
  if (et.etat === 'expire') {
    // SANS ABONNEMENT (Julien, 8 nov.) : ailleurs, un aperçu net et le reste
    // flouté ; ici, de quoi reprendre. Paiement fermé ⇒ aucune case ni bouton.
    return (<>
      <div data-abonnement="expire" data-abonnement-etat="expire" data-lecture-seule={et.lectureSeule ? '' : undefined}>
        {noteRetour}
        <Tete etat={tr('ab29.expire.etat')} titre={tr(et.impaye ? 'ab29.expire.impaye' : et.essaiFini ? 'ab29.essaiFini.titre' : 'ab29.expire.fin')}
          phrase={et.effacement ? tr('purge.phrase') : tr('ab29.expire.' + (e.lecture === true ? 'apercu' : 'intact') + (et.impaye ? 'Carte' : portePaiementFerme ? 'Reprendre' : 'ReprendreSans'))}>
          {et.impaye
            ? <div className="vrm-abo-actions"><Bouton variante="primaire" plein disabled={!!occupe} onClick={() => agir('portail')}>{occupe ? tr('ab29.ouverture') : tr('ab29.majCarte')}</Bouton></div>
            : portePaiementFerme
              ? <div className="vrm-abo-phrase" data-paiement-ferme="">{tr('ab29.paiementFerme')}</div>
              : <>
                  <FormuleEtRemise x={e} plan={offreDe(e, offreChoisie)} valeur={formule} onChange={setFormule} sansCarte compact/>
                  <OffresSoloPro x={{ ...e, plan: null }} choix={offreDe(e, offreChoisie)} onChoix={setOffreChoisie} formule={formule} site={plateforme} onSite={setPlateforme}/>
                  <CaseCgv cases={cases} onChange={setCases} avecCode paiement/>
                  <RecapPaiement x={e} offre={offreDe(e, offreChoisie)} annuel={formule === 'annuel' && !!annuelDe(e, offreDe(e, offreChoisie))}/>
                  <div className="vrm-abo-actions"><Bouton variante="primaire" plein disabled={!!occupe || !cgvPaiement} data-sabonner="" onClick={() => agir('checkout')}  title={cgvPaiement ? undefined : tr('ab29.cocheCgv')}>{occupe ? tr('ab29.ouverture') : (et.ancien ? tr('offres20.reprendrePayer') : tr('offres20.sabonner'))}</Bouton></div>
                </>}
        </Tete>
        {et.effacement ? <div style={{ margin: '10px 16px 0' }}><EffacementPrevu effacement={et.effacement} telecharger={() => telechargerTout({ entetes: enTeteSession, telecharger: telechargerFichier })}/></div> : null}
        {erreur}
        {test}
        {pied}
      </div>
      {listeFactures}
    </>);
  }
  // Le prix de Stripe n'est pas celui des CGV, ou les mentions manquent : le
  // serveur n'ouvrira pas le paiement — aucun bouton qui mènerait à un refus.
  // Un ANCIEN abonné garde ses factures (sa compta).
  // (1er janv. 2027) Fermé par l'INTERRUPTEUR : les offres et leurs prix restent lisibles, chaque carte dit « pas encore ouvert ».
  if ((e.prixConforme === false && !caisseFermee) || e.mentionsCompletes !== true) return (<>
    <div data-abonnement="non-branche" data-abonnement-etat="non-branche" data-raison={e.prixConforme === false ? 'prix' : 'mentions'}><Tete etat={tr('ta17.d.abo.ton')} titre={tr('td.t.paiementPasEncoreOuvert')} phrase={tr('ta17.d.abo.ferme')}/></div>
    {listeFactures}
  </>);
  // (20 déc., vitrine — Julien : « c'est immense », « ça ne donne pas envie d'acheter ») LA VALEUR D'ABORD : une phrase et
  // trois atouts, la phrase de l'essai (une seule source, `phraseEssai`), Mensuel | Annuel, la liste compacte, puis près du
  // geste les places du lancement, les conditions et UN bouton plein (l'essai s'il est ouvert, sinon « S'abonner »).
  // (21 déc. soir, Julien : la structure de l'écran qu'il aime, aux couleurs de la vitrine — écran des offres SEUL) « Choisis ton
  // offre » : trois tuiles, une grande carte par offre (glissées au téléphone, côte à côte à l'ordinateur), le geste EN BAS de
  // la carte. UN bouton plein : celui de l'offre choisie. Paiement pas ouvert : le bouton le dit, une fois. L'essai : Tout VRM
  // seul, sa durée d'UNE source (`joursEssai` : celle du serveur, sinon src/accueil-reglages.js).
  const vue = ['extension', 'pro', 'illimite'].includes(offreChoisie) ? offreChoisie : '';
  const phrase = phraseEssai(e, ESSAI_JOURS);
  const jours = joursEssai(e);
  const essaiPossible = !!e.obligatoire && !!e.essaiDispo;
  const offreOuverte = (cle) => !!(e.offres && e.offres[cle] && e.offres[cle].ouvert);
  const gratuitActuel = e.plan === 'gratuit' || !e.obligatoire;
  const payer = async (cle) => { if (cle !== offreChoisie) setOffreChoisie(cle); await agirOffre(cle); };
  const agirOffre = async (cle) => {
    if (!cgvPaiement) { setMsg(tr('risque.casesPaiement')); return; }
    setOccupe('checkout'); setMsg('');
    const annuel = formule === 'annuel' && !!annuelDe(e, cle);
    if (['extension', 'pro'].includes(cle) && !plateforme) { setMsg(tr('plans20.site.manque')); setOccupe(''); return; }   // (24 déc.) jamais un site deviné
    const m = await ouvrirStripe('checkout', { cgv: true, accesImmediat: true, risques: true, plan: cle, ...(siteDe(cle) ? { plateforme: siteDe(cle) } : {}), ...(annuel ? { intervalle: 'annuel' } : {}) });
    if (m) { setMsg(m); setOccupe(''); }
  };
  // (29 déc., revue abonnement) AUCUN BOUTON QUI NE DIT QU'UN ÉTAT (§7) : Gratuit (le badge « Ton offre actuelle » le dit déjà),
  // 24,99 « Bientôt » (le badge du haut le dit), et la carte qui porte le paiement (le bouton plein du panneau, juste dessous, est
  // le SEUL plein ; « Continuer avec … » ne faisait que défiler). Une offre fermée : un texte gris, pas un bouton désactivé.
  const bientotIci = (cle) => cle === 'illimite' && !e.proprietaire && !illimiteOuvertAuxClients();
  const geste = (cle, choisie) => {
    if (cle === 'gratuit') return null;
    // (23 déc., train 6) 24,99 (Vinted ET eBay) : « Bientôt » tant qu'eBay l'est (la même liste que le serveur), aucun bouton Payer.
    if (cle === 'illimite' && !e.proprietaire && !illimiteOuvertAuxClients()) return null;
    if (choisie && !offreOuverte(cle)) return <div className="co-ferme" role="status" data-paiement-ferme="" data-forfait-ferme={cle}><b>{tr('forfait.ferme')}</b><span>{tr('forfait.fermeSuite')}</span></div>;   // (1er janv.) une phrase qui se lit, à la place du bouton touché
    if (choisie && payerIci(cle)) return null;
    // Le bouton d'une carte la CHOISIT et mène au paiement (le panneau juste dessous).
    if (choisie) return null;
    return <button type="button" className="co-btn" data-forfait-choisir={cle} onClick={() => { setOffreChoisie(cle); allerAuPaiement(); }}>{tr('plans20.choisirOffre', { nom: tr('offres.nom.' + cle) })}</button>;
  };
  const allerAuPaiement = () => { setTimeout(() => { try { const t = document.querySelector('[data-forfait-payer] .vf-payer-t'); if (!t) return; t.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); t.focus({ preventScroll: true }); } catch (_) {} }, 60); };
  // (26 déc.) Le paiement de l'offre choisie : UN panneau sous les cartes (elles gardent la même hauteur).
  const payerIci = (cle) => {
    if (!offreOuverte(cle) || (cle === 'illimite' && !e.proprietaire && !illimiteOuvertAuxClients())) return null;
    const essai = cle !== 'gratuit' && essaiPossible;   // (22 déc., 17 h 53) l'essai : 10, 20 et 25 €
    // L'essai d'abord (sans carte, rien à accepter) ; payer tout de suite demande les conditions, cochées juste à côté.
    return (<>
      <div className="vf-payer-c"><div className="vf-cgv"><CaseCgv cases={cases} onChange={setCases} avecCode paiement/></div></div>
      <div className="vf-payer-c">
      {erreurPayer}
      <RecapPaiement x={e} offre={cle} annuel={formule === 'annuel' && !!annuelDe(e, cle)}/>
      <Bouton className="vf-btn" variante={essai ? undefined : 'primaire'} plein data-vf-plein={essai ? undefined : ''} disabled={!!occupe || !cgvPaiement} data-sabonner="" onClick={() => payer(cle)} title={cgvPaiement ? undefined : tr('ab29.cocheCgv')}>{occupe === 'checkout' ? tr('ab29.ouverture') : tr('offres20.sabonner')}</Bouton>
      {essai ? <p className="vf-petit" data-essai-fin="">{tr('offres20.essai.phrase')}</p> : null}
      {/* Un bouton nu, comme ceux des cartes : le bouton commun lui imposait son gris, l'essai ne se voyait pas. */}
      {essai ? <button type="button" className="vf-btn" data-vf-plein="" disabled={!!occupe} data-essai-sans-carte="" onClick={essayer}>{occupe === 'essai' ? tr('plans20.unInstant') : tr('vitrine.essai.bouton', { n: jours })}</button> : null}
      </div>
    </>);
  };
  return (<>
    <div data-abonnement="sans" data-abonnement-etat="sans" className="vrm-vitrine">
      <SujetOffre sujet={sujetOffre}>
      <ChoixForfait x={e} choix={vue} onChoix={(c) => { if (!bientotIci(c)) setOffreChoisie(c); }} formule={formule} site={plateforme} onSite={setPlateforme}
        actuelle={gratuitActuel && !e.essaiServeur ? 'gratuit' : null} essai={essaiPossible} payer={payerIci}
        formuleEl={<FormuleEtRemise x={e} plan={vue || 'pro'} valeur={formule} onChange={setFormule} compact/>}
        avant={<>
          {caisseFermee ? <p className="vf-note" role="note" data-paiement-ferme="" data-caisse-fermee="">{tr('ab29.err.ferme')}</p>
            : phrase && phrase.cle === 'libre' ? <p className="vf-note" data-essai-phrase="libre">{phrase.texte}</p> : null}
          {/* (22 déc., TVA) Un particulier d'un pays pas encore ouvert (Royaume-Uni) : annulé et remboursé par le serveur, dit ici. */}
          {e.refusPays ? <p className="vf-note" role="status" data-refus-pays={e.refusPays}>{tr('abo.refusPays')}</p>
            : noteRetour}
          {e.essaiServeur && Date.parse(e.essaiServeur.fin) > Date.now() ? <p className="vf-note" data-essai-en-cours={e.essaiServeur.plan}>{tr('offres20.essai.enCours', { date: dateLisible(e.essaiServeur.fin) })} · {tr('offres20.essai.fin')}</p> : null}
          <ProlongerEssai x={e} dire={toast} entetes={enTeteSession} onRelire={relireAbo} occupe={occupe} setOccupe={setOccupe} Bouton={Bouton}/>
          {/* (22 déc., 17 h 55) Les 20 premiers d'abord (−30 % à vie), puis les places à −10 % ; nombres lus par le serveur, pas su ⇒ rien. */}
          {e.lancement && e.lancement.premiers && Number.isInteger(e.lancement.premiers.restantes) && e.lancement.premiers.restantes > 0 ? <p className="vf-note" data-places-premiers={e.lancement.premiers.restantes}>{tr('vitrine.lancementPremiers', { n: e.lancement.premiers.restantes })}</p>
            : e.lancement && Number.isInteger(e.lancement.restantes) && e.lancement.restantes > 0 ? <p className="vf-note" data-places-lancement={e.lancement.restantes}>{tr('vitrine.lancement', { n: e.lancement.restantes })}</p> : null}
        </>}
        geste={geste}
        apres={<div className="vf-apres"><QuotasGratuit x={e} contour onPasser={(p) => setOffreChoisie(p)} onRelire={relireAbo}/>{payerIci(vue || 'pro') ? null : erreur}{test}{pied}</div>}/>
      </SujetOffre>
    </div>
    {listeFactures}
  </>);
}

// La liste des factures, en rangées iOS. Une rangée par facture : date ·
// statut · montant · le PDF. « Pas su » n'est JAMAIS « aucune facture ».
function FacturesAbonnement({ fx }) {
  const vide = (etat, texte) => <GroupeIos titre={tr('td.t.tesFactures')} data-factures={etat}><RangeeIos titre={texte}/></GroupeIos>;
  if (fx === undefined) return vide('chargement', tr('ab29.jeRegarde'));
  if (fx === null) return vide('pas-su', tr('ab29.factures.pasSu'));
  if (!fx.factures.length) return vide('vide', tr('ab29.factures.vide'));
  return (
    <GroupeIos titre={tr('td.t.tesFactures')} data-factures={String(fx.factures.length)} data-factures-coupees={fx.coupees ? '' : undefined}
      pied={fx.coupees ? tr('ab29.factures.coupees', { n: fx.factures.length }) : undefined}>
      {fx.factures.map((f, i) => {
        const lien = lienFacture(f.pdf) || lienFacture(f.page);
        const st = STATUT_FACTURE[f.statut] || tr('ab29.facture.autre');   // (29 déc., revue abonnement) jamais le code brut de Stripe
        return (
          <RangeeIos key={f.id || i} data-facture="" titre={f.date ? dateLisible(f.date) : '—'}
            detail={<span style={{ color: f.statut === 'open' || f.statut === 'uncollectible' ? C.warn : undefined }}>{st}{f.numero ? ` · ${tr('ab29.facture.numero', { n: f.numero })}` : ''}</span>}
            valeur={<span style={{ fontVariantNumeric: 'tabular-nums', color: C.text, fontWeight: 600 }}>{montantLisible(f.montant, f.devise)}</span>}
            apres={lien
              ? <a href={lien} target="_blank" rel="noopener noreferrer" style={{ fontSize: 15, fontWeight: 600, color: C.accentTexte, textDecoration: 'none', minWidth: 44, minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', paddingRight: 12 }}>{tr(lienFacture(f.pdf) ? 'ab29.facture.pdf' : 'ab29.facture.voir')}</a>
              : <span style={{ minWidth: 44 }}/>}/>
        );
      })}
    </GroupeIos>
  );
}

// (1er déc., lot parrainage-visible) La rangée « Parrainage » est devenue la carte « Invite un vendeur » (CarteParrainageApp).
// (1er déc., lot formule-annuelle) Le choix Mensuel / Annuel et la remise du filleul, lus UNE fois (monté seulement là où
// l'on paie : pas d'abonnement, ou abonnement terminé).
function FormuleEtRemise({ x, plan = 'pro', valeur, onChange, sansCarte = false, compact = false }) {
  const f = useFilleulParraine();
  return <>
    <ChoixFormule x={x} plan={plan} valeur={valeur} onChange={onChange} remiseMensuel={!!f} compact={compact}/>
    {f && !sansCarte ? <div data-parrainage-remise=""><CarteFilleul filleul={f.filleul} regle={f.regle} compacte/></div> : null}
  </>;
}
// ⟦← App.jsx #41⟧

// ── RÉGLAGES → MON COMPTE → ÉQUIPE ─────────────────────────────────────────
// ── DISCORD RELIÉ AU COMPTE (20 oct.) ────────────────────────────────────────
// Julien : « connecter mon compte Discord à mon compte qui est déjà connecté ».
// Sans être sur la carte : le pseudo VÉRIFIÉ (OAuth, preuve signée) est rangé
// par la route dans `app_data.vrm_discord` (api/_lib/communaute.js). Le retour
// de Discord revient ICI (`?tab=settings&vue=compte`, `ou=compte`).
// Trois états : `undefined` lecture · `null` pas su · `{discord, connexion}`.
function DiscordCompte() {
  const [lu, setLu] = React.useState(undefined);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const appel = React.useCallback(async (corps) => {
    try {
      const r = await fetch('/api/compte?mode=communaute', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
      const j = await r.json().catch(() => null);
      return j && typeof j === 'object' ? j : { ok: false };
    } catch (_) { return { ok: false }; }
  }, []);
  const relire = React.useCallback(async () => {
    const j = await appel({ action: 'discord-compte' });
    setLu(j.ok ? { discord: typeof j.discord === 'string' ? j.discord : '', connexion: j.discordConnexion === true, role: j.roleAbonne } : null);
  }, [appel]);
  React.useEffect(() => {
    (async () => {
      // Le retour de Discord, mis de côté par main.jsx (seulement s'il vient d'ICI).
      let brut = '';
      try { brut = sessionStorage.getItem('vrm_discord_retour') || ''; } catch (_) {}
      const h = new URLSearchParams(brut);
      if (brut && h.get('ou') === 'compte') {
        try { sessionStorage.removeItem('vrm_discord_retour'); } catch (_) {}
        const err = h.get('discord-erreur'), d = h.get('discord'), preuve = h.get('preuve');
        if (err) setMsg(DISCORD_ERREURS[err] || DISCORD_ERREURS.discord);
        else if (d) {
          setOccupe(true);
          const r = await appel({ action: 'discord-compte-verifie', discord: d, preuve });
          setOccupe(false);
          setMsg(r.ok ? `Ton compte Discord « ${r.discord} » est relié à ton compte VRM.` : (r.message || DISCORD_ERREURS.discord));
        }
      }
      relire();
    })();
  }, [appel, relire]);
  const connecter = async () => {
    setOccupe(true); setMsg('');
    try {
      const r = await fetch('/api/compte?mode=discord-debut', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ ou: 'compte' }) });
      const j = await r.json().catch(() => null);
      if (j && j.ok && typeof j.url === 'string' && j.url.startsWith('https://discord.com/')) { noterTicketDiscord(j.ticket, 'compte'); window.location.href = j.url; return; }
      setMsg((j && j.message) || DISCORD_ERREURS.discord);
    } catch (_) { setMsg(DISCORD_ERREURS.discord); }
    setOccupe(false);
  };
  const retirer = async () => {
    if (!(await askConfirm({ title: 'Retirer ton Discord ?', desc: 'Il n’est plus relié à ton compte VRM (ni affiché sur la carte, s’il y était).', ok: 'Retirer', cancel: 'Annuler', danger: true }))) return;
    setOccupe(true); setMsg('');
    const r = await appel({ action: 'discord-compte-retirer' });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || "Je n'ai pas pu joindre la base — rien n'a changé. Réessaie dans un instant."); return; }
    setMsg('Ton Discord est retiré de ton compte.');
    relire();
  };
  const note = msg && <div data-discord-compte-msg="" role="status" style={{ fontSize: 13, color: C.text, marginTop: 8, lineHeight: 1.45,flexBasis:'100%' }}>{msg}</div>;
  if (lu === undefined) return <div data-discord-compte="chargement" style={{ fontSize: 13, color: C.muted, padding: '14px 16px', minHeight: 56, boxSizing: 'border-box' }}>Lecture de ton Discord…{note}</div>;
  // (5 nov., chantier H) La panne se dit comme partout (`EtatPanne`), et la carte
  // devient une LIGNE de la liste « Comptes associés » (plus de carte dans la carte).
  if (lu === null) return (
    <div data-discord-compte="pas-su" style={{ padding: '4px 4px' }}>
      <EtatPanne compact quoi="Ton Discord" raison="La base n’a pas répondu." onReessayer={relire}/>{note}
    </div>
  );
  return (
    <div data-discord-compte={lu.discord ? 'relie' : 'aucun'} style={{ fontSize: 13, color: C.text, padding:'10px 14px 10px 16px',minHeight:56,boxSizing:'border-box',borderTop:`1px solid ${C.border}`,display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap' }}>
      <div style={{display:'flex',alignItems:'center',gap:10,minWidth:0}}><span aria-hidden="true" className="vrm-ic-tuile"><BrandMark id="discord"/></span><span>{lu.discord ? <>Discord relié : <b data-discord-compte-pseudo={lu.discord}>{lu.discord}</b>
        {(lu.role === 'actif' || lu.role === 'rejoindre') && <span data-discord-role={lu.role} style={{display:'block',fontSize:12,color:C.muted,marginTop:2}}>{lu.role === 'actif' ? tr('dd.roleActif') : tr('dd.roleRejoindre')}</span>}</> : <><b>Profil Discord</b><span style={{display:'block',fontSize:11,color:C.muted,marginTop:2}}>Ton pseudo et ton avatar Discord dans VRM</span></>}</span></div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {lu.connexion && <Bouton variante="secondaire" data-discord-compte-connecter="" disabled={occupe} onClick={connecter}>{occupe ? 'Un instant…' : lu.discord ? 'Changer de compte' : 'Connecter Discord'}</Bouton>}
        {lu.discord && <Bouton variante="discret" data-discord-compte-retirer="" disabled={occupe} onClick={retirer}>Retirer</Bouton>}
      </div>
      {!lu.connexion && !lu.discord && <span data-discord-compte-indispo="" title={DISCORD_ERREURS['non-configure']} style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>Bientôt</span>}
      {note}
    </div>
  );
}

// (11 nov.) VRM n'envoie aucun e-mail d'invitation : le vendeur PARTAGE ce
// message (feuille de partage du téléphone, sinon copié). Il ne porte aucun
// secret : l'accès se prouve par l'adresse confirmée, jamais par le lien.
const texteInvitationEquipe = (email) => `Je t'invite à préparer mes colis sur VRM.\nCrée ton compte sur https://vrm.center avec ${email}.\nConfirme ton e-mail, puis touche « Accepter ».`;
async function partagerInvitationEquipe(email) {
  const text = texteInvitationEquipe(email);
  try { if (typeof navigator.share === 'function') { await navigator.share({ text }); return 'partage'; } } catch (e) { if (e && e.name === 'AbortError') return 'annule'; }
  try { await navigator.clipboard.writeText(text); return 'copie'; } catch (_) { return 'montre'; }
}
function EquipeSetting() {
  const uid = (AUTH.user && AUTH.user.id) || '';
  const proprio = useEstProprietaire();
  const [lu, setLu] = React.useState(undefined);
  const [email, setEmail] = React.useState('');
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [montre, setMontre] = React.useState('');
  // (13 nov., lot 58) La dernière personne retirée (pour « Réinviter » : une nouvelle invitation).
  const [retiree, setRetiree] = React.useState('');
  const relire = React.useCallback(() => { lireEquipe().then(setLu); }, []);
  React.useEffect(() => { relire(); }, [relire]);
  const agir = async (cle, action, extra, ok) => {
    setOccupe(cle); setMsg('');
    const r = await actionEquipe(action, extra);
    setOccupe('');
    if (!r.ok) { setMsg(r.message); return; }
    if (ok) ok(r);
    relire();
    try { window.dispatchEvent(new Event('vrm-equipe')); } catch (_) {}
  };
  const ligne = { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 0', borderTop: `1px solid ${C.border}` };
  if (lu === undefined) return <div data-equipe-reglage="chargement" style={{ fontSize: 13, color: C.muted }}>{tr('rg17.eq.lecture')}</div>;
  if (lu === null) return (
    <div data-equipe-reglage="pas-su" style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>
      {tr('rg17.eq.pasLu')} <Bouton variante="secondaire" onClick={relire}  style={{ marginLeft: 6 }}>{tr('rg17.reessayer')}</Bouton>
    </div>
  );
  // (8 nov.) Tant que la 016 n'est pas appliquée : la phrase (la même que l'écran de
  // l'équipe), CE QUE l'aide verra une fois le mode activé, et qui fait le geste —
  // jamais un bouton « Inviter » qui ne mènerait nulle part (CLAUDE.md §5, 016).
  if (lu.nonInstalle) return (
    <div data-equipe-reglage="non-installe" style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>
      <div>{EQUIPE_NON_INSTALLE_TXT}</div>
      <div data-equipe-attente-geste={proprio ? 'proprietaire' : 'vendeur'} style={{ color: C.muted, marginTop: 6 }}>
        {/* (13 nov., lot 58) Au propriétaire : les TROIS gestes exacts (docs/passation/2026-11-13-lot5658.md). */}
        {proprio
          ? <ol data-equipe-gestes="3" style={{ margin: '4px 0 0', paddingLeft: 20 }}>
              <li>Essai : SQL Editor → <b style={{ color: C.text }}>016-1-essai-annule.sql</b> → Run.</li>
              <li>Active : <b style={{ color: C.text }}>016-equipe.sql</b> → Run.</li>
              <li>Vérifie : <b style={{ color: C.text }}>016-3-verifier.sql</b> → Run.<br/>
                Ou : <b style={{ color: C.text }}>essai-annule.cjs --verifier</b>.</li>
            </ol>
          : <>Rien à faire : bientôt, tu inviteras ici ton aide par e-mail.</>}
      </div>
      <div data-equipe-ce-qui-viendra="" style={{ color: C.muted, marginTop: 8 }}>{CE_QUE_VOIT_UN_MEMBRE}</div>
    </div>
  );
  const vivants = lu.equipe.filter((x) => x.statut !== 'revoquee');
  const inviter = async () => {
    const e = email.trim();
    if (!e) { setMsg("Tape l'adresse e-mail de la personne qui t'aide."); return; }
    await agir('inviter', 'inviter', { email: e }, (r) => { setEmail(''); setMsg(r.deja ? 'Cette personne est déjà invitée.' : 'Invitée. Envoie-lui le message.'); });
  };
  return (
    <div data-equipe-reglage="lu" style={{ fontSize: 13, color: C.text }}>
      <div style={{ color: C.muted, lineHeight: 1.5, marginBottom: 10 }}>{CE_QUE_VOIT_UN_MEMBRE}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tr('td.eMailPersonne')} aria-label={tr('td.eMailInviter')} data-equipe-email=""
          style={{ flex: '1 1 200px', minWidth: 0, border: `1px solid ${C.border}`, borderRadius: 12, padding: '8px 10px', fontSize: 15, background: C.bg, color: C.text, outline: 'none', fontFamily: 'inherit' }}/>
        <Bouton variante="primaire" data-equipe-inviter="" disabled={!!occupe} onClick={inviter}>{occupe === 'inviter' ? 'Invitation…' : 'Inviter'}</Bouton>
      </div>
      <div style={{ color: C.muted, fontSize: 12, marginTop: 6, lineHeight: 1.45 }}>VRM n'envoie aucun e-mail. Touche « Envoyer l'invitation ».</div>
      {msg && <div data-equipe-msg="" style={{ color: C.warn, marginTop: 8 }}>{msg}</div>}
      {retiree && <div data-equipe-retiree={retiree} role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 10, color: C.text }}>
        <span style={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}><b>{retiree}</b> ne voit plus tes colis, depuis maintenant.</span>
        <Bouton variante="secondaire" data-equipe-reinviter="" disabled={!!occupe} onClick={() => agir('inviter', 'inviter', { email: retiree }, () => { setRetiree(''); setMsg('Invitée à nouveau. Envoie-lui le message.'); })}>Réinviter</Bouton>
      </div>}
      {vivants.length > 0 && <div style={{ marginTop: 12 }}>
        {vivants.map((x) => (
          <div key={x.id} data-equipe-membre={x.statut} style={ligne}>
            <span style={{ flex: '1 1 180px', minWidth: 0, overflowWrap: 'anywhere' }}><b>{x.email}</b> <span style={{ color: C.muted }}>· {x.statut === 'actif' ? 'membre' : 'invitée'}</span></span>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
            {x.statut !== 'actif' && <Bouton variante="secondaire" data-equipe-partager={x.id} onClick={async () => { const r = await partagerInvitationEquipe(x.email); setMontre(r === 'montre' ? x.id : ''); setMsg(r === 'copie' ? 'Message copié. Colle-le-lui.' : ''); }}>Envoyer l'invitation</Bouton>}
            {/* (13 nov., lot 58) RÉVOCATION EN UN GESTE : un toucher, effet immédiat (la base coupe la lecture tout de suite).
                Revenir en arrière = « Réinviter » (une NOUVELLE invitation, qu'il devra accepter) — jamais un accès rendu en silence. */}
            <Bouton variante="discret" data-equipe-revoquer={x.id} disabled={!!occupe} aria-label={`Retirer l'accès de ${x.email}`} onClick={() => agir(x.id, 'revoquer', { id: x.id }, () => { setRetiree(x.email); setMsg(''); })}>{occupe === x.id ? 'Retrait…' : 'Retirer'}</Bouton>
            </span>
            {montre === x.id && <div data-equipe-message={x.id} style={{ flex: '1 1 100%', whiteSpace: 'pre-line', userSelect: 'text', WebkitUserSelect: 'text', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: '10px 12px', color: C.text }}>{texteInvitationEquipe(x.email)}</div>}
          </div>
        ))}
      </div>}
      {(lu.invitations.length > 0 || lu.membreDe.length > 0) && <div style={{ marginTop: 14 }}>
        {lu.invitations.map((inv) => (
          <div key={inv.id} data-invitation={inv.id} style={ligne}>
            <span style={{ flex: '1 1 180px', minWidth: 0, overflowWrap: 'anywhere' }}><b>{inv.de || 'Un vendeur'}</b> t'invite à préparer ses colis</span>
            <Bouton variante="primaire" data-accepter={inv.id} disabled={!!occupe} onClick={() => agir(inv.id, 'accepter', { id: inv.id })}>Accepter</Bouton>
          </div>
        ))}
        {lu.membreDe.map((m) => (
          <div key={m.id} data-membre-de={m.vendeur} style={ligne}>
            <span style={{ flex: '1 1 180px', minWidth: 0, overflowWrap: 'anywhere' }}>Tu prépares les colis de <b>{m.de || 'un vendeur'}</b>{m.acces === false ? <span style={{ color: C.muted }}> · son abonnement n'est plus actif</span> : null}</span>
            <Bouton variante="primaire" data-ouvrir-equipe={m.vendeur} onClick={() => { if (uid) choisirVueEquipe(uid, m.vendeur); }}>Ouvrir ses colis</Bouton>
            <Bouton variante="discret" data-quitter={m.id} disabled={!!occupe} onClick={async () => { if (await askConfirm({ title: "Quitter l'équipe ?", desc: `Tu ne verras plus les colis de ${m.de || 'ce vendeur'}.`, ok: 'Quitter', cancel: 'Annuler', danger: true })) agir(m.id, 'quitter', { id: m.id }); }}>Quitter</Bouton>
          </div>
        ))}
      </div>}
    </div>
  );
}

function PrenomSetting() {
  const [v, setV] = React.useState(() => String(load('vrm_prenom', '') || ''));
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => {
    // §5.49 : le nuage arrive après le montage. On ne remplace que le vide,
    // sinon une saisie faite pendant le chargement serait écrasée.
    if (touche.current) return;
    setV((p) => p || String(load('vrm_prenom', '') || ''));
  }), []);
  const ecrire = (t) => { touche.current = true; const n = t.slice(0, 24); setV(n); save('vrm_prenom', n.trim()); };
  // Une ligne de réglage (libellé à gauche, champ à droite) ; l'explication
  // vit sous le groupe, dans les Paramètres (§7 : une phrase, une fois).
  return (
    <label className="vrm-set-ligne" data-reglage-prenom="">
      <IconeReglage name="pencil"/>
      <span className="vrm-set-lib"><b style={{color:C.text}}>{tr('rg17.prenom')}</b></span>
      <input className="vrm-set-champ" value={v} onChange={(e)=>ecrire(e.target.value)} placeholder={tr('br.e.facultatif')} autoComplete="given-name" aria-label={tr('grp.tonPrenom')}
        style={{color:C.text}}/>
    </label>
  );
}

// ── « JE NUMÉROTE MOI-MÊME DANS MES ANNONCES » (7 nov.) ──────────────────────
// Julien, 7 novembre : « la personne met son numéro d'étiquetage à la fin de sa
// description […] capter ce numéro-là […] et n'attribuer donc pas de numéro
// automatiquement ». Le réglage (synchronisé, éteint par défaut), le pas-à-pas, et
// l'APERÇU : ce que VRM lit dans ses annonces actuelles, compté et nommé — Vinted
// (publié par l'écran Annonces, qui a les annonces), Leboncoin, Vestiaire et eBay
// (lus ici, projetés). La règle : src/numeroEcrit.js. Rien ne change un numéro ici.
function resumeApercu(a) {
  if (!a) return null;
  const c = a.comptes || {};
  return { lus: (c['a-poser'] || 0) + (c.accord || 0), rien: (c.rien || 0) + (c['sans-ecrit'] || 0), ambigus: c.ambigu || 0, contredits: c.contredit || 0, autres: (c.archive || 0) + (c.avant || 0), garde: c.garde || 0, total: a.total || 0 };
}
// (8 nov.) AFFICHAGE SIMPLE / COMPLET et « JE VENDS » (src/profilVendeur.js) : deux
// réglages synchronisés. « Automatique » est un choix à part entière : il suit la
// règle (Simple pour un seul compte Vinted et moins de 30 ventes sur 30 jours,
// jamais pour le propriétaire de l'installation) et le dit en une phrase.
function phraseAffichageAuto(p) {
  const c = (p && p.contexte) || {};
  if (c.proprietaire === true) return tr('rg17.aff.autoProprio');
  if (p.mode === 'simple') return tr('rg17.aff.autoSimple', { n: c.nVentes30j, j: String(JOURS_VENTES_SIMPLE) });
  if (c.nComptesVinted == null || c.nVentes30j == null || c.proprietaire == null) return tr('rg17.aff.autoPasLu');
  return c.nComptesVinted > 1 ? tr('rg17.aff.autoComptes', { n: String(c.nComptesVinted) }) : tr('rg17.aff.autoSeuil', { s: String(SEUIL_VENTES_SIMPLE), j: String(JOURS_VENTES_SIMPLE) });
}
function AffichageSetting() {
  const p = useProfilVendeur();
  const [r, setR] = React.useState(() => lireReglageAffichage(load(CLE_AFFICHAGE, null)));
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => { if (!touche.current) setR(lireReglageAffichage(load(CLE_AFFICHAGE, null))); }), []);
  const choisir = (choix) => {
    touche.current = true;
    const n = { choix, at: new Date().toISOString() };
    setR(n); save(CLE_AFFICHAGE, n);
    toast(choix === 'simple' ? tr('td.aff.simple') : choix === 'complet' ? tr('td.aff.complet') : tr('td.aff.auto'));
  };
  return (
    <div data-reglage-affichage-mode={p.mode} data-reglage-affichage-choix={r.choix}>
      <Segmente forme="pilules" label={tr('la.vue')} plein value={r.choix} onChange={choisir}
        options={[['auto', tr('rg17.aff.automatique')], ['simple', tr('rg17.aff.simple')], ['complet', tr('rg17.aff.complet')]].map(([v, l]) => ({ v, l, data: { 'data-affichage-choix': v } }))}/>
      <div className="vrm-setting-applique" role="status" style={{ color: C.text }}>{r.choix === 'auto' ? phraseAffichageAuto(p) : r.choix === 'simple' ? tr('rg17.aff.simpleChoisi') : tr('rg17.aff.completChoisi')}</div>
      <div style={{ fontSize: 13, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>
        {tr('rg17.aff.simpleCache')} <Pourquoi label={tr('td.rienNPerdu')}>{tr('rg17.aff.rienPerdu')}</Pourquoi>
      </div>
    </div>
  );
}
// (9 nov.) L'OBJECTIF DU MOIS dans Réglages → Affichage : un montant en euros, « Enregistrer »,
// « Retirer ». Rien n'est écrit tant qu'il n'a pas touché « Enregistrer » ; une saisie illisible
// (« 2k ») n'enregistre rien (`lireSaisieObjectif`). Le même réglage que « Modifier » de la carte.
function ObjectifMoisSetting() {
  // (11 nov.) Le type rangé est gardé (vendu, bénéfice ou ventes) ; l'histoire aussi (`brut`).
  const [obj, poser, brut] = useObjectifMois();
  const type = obj ? obj.type : 'ca';
  const eur = type !== 'ventes';
  const [saisie, setSaisie] = React.useState(() => (obj ? String(obj.valeur).replace('.', ',') : ''));
  const lu = lireSaisieObjectif(type, saisie);
  const actuel = obj ? (type === 'ventes' ? tr('rg17.obj.ventesMois', { n: obj.valeur }) : tr(type === 'benefice' ? 'rg17.obj.beneficeMois' : 'rg17.obj.venduMois', { v: obj.valeur.toLocaleString(localeCourante()) })) : tr('rg17.obj.aucun');
  const enregistrer = () => { if (lu == null) return; const n = objectifAEnregistrer(brut, { type, valeur: lu }); if (n) { poser(n); toast(tr('td.objectifMoisEnregistre')); } };
  return (
    <div data-reglage-objectif-mois={obj ? obj.type : ''}>
      <div className="vrm-setting-applique" role="status" style={{ color: C.text }} data-objectif-actuel="">{actuel}</div>
      <label style={{ display: 'block', fontSize: 13, color: C.muted, margin: '12px 0 6px' }} htmlFor="vrm-objectif-mois-saisie">{type === 'ventes' ? tr('rg17.obj.viserVentes') : type === 'benefice' ? tr('rg17.obj.viserBenef') : tr('rg17.obj.viserVendu')}</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input id="vrm-objectif-mois-saisie" type="text" inputMode={eur ? 'decimal' : 'numeric'} placeholder="" value={saisie} data-reglage-objectif-saisie=""
          onChange={(e) => setSaisie(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') enregistrer(); }}
          style={{ flex: '1 1 auto', minWidth: 0, minHeight: 44, boxSizing: 'border-box', padding: '0 12px', borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, color: C.text, font: 'inherit', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}/>
        <span aria-hidden="true" style={{ color: C.muted }}>{eur ? '€' : tr('rg17.obj.unite')}</span>
        <Bouton variante="primaire" disabled={lu == null} onClick={enregistrer} data-reglage-objectif-ok="" style={{ flex: "none", whiteSpace: "nowrap" }}>{tr('rg17.obj.enregistrer')}</Bouton>
      </div>
      {obj ? <div style={{ marginTop: 10 }}><Bouton variante="discret" onClick={() => { poser(objectifAEnregistrer(brut, null)); setSaisie(''); toast(tr('td.objectifMoisRetire')); }} data-reglage-objectif-retirer="">{tr('rg17.obj.retirer')}</Bouton></div> : null}
      <div style={{ fontSize: 13, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>{tr('pp.objectif.ou')}</div>
    </div>
  );
}
function JeVendsSetting() {
  const p = useProfilVendeur();
  const [r, setR] = React.useState(() => lireReglageJeVends(load(CLE_JE_VENDS, null)));
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => { if (!touche.current) setR(lireReglageJeVends(load(CLE_JE_VENDS, null))); }), []);
  const choisir = (choix) => {
    touche.current = true;
    // (9 nov., soir) Les catégories cochées dans « Ma configuration » restent si elles
    // disent la même chose que ce choix ; sinon elles sont mises d'accord (src/profilVendeur.js).
    const n = reglageJeVendsDepuisChoix(load(CLE_JE_VENDS, null), choix, new Date().toISOString());
    setR(lireReglageJeVends(n)); save(CLE_JE_VENDS, n);
  };
  const vend = p.vend || 'autre';
  const cats = r.categories && r.choix !== 'auto' ? nomsCategories(r.categories, r.autre) : [];
  return (
    <div data-reglage-je-vends={vend} data-reglage-je-vends-choix={r.choix}>
      <Segmente forme="pilules" label={tr('reglages.je-vends.lib')} plein value={r.choix} onChange={choisir}
        options={[['auto', tr('rg17.aff.automatique')], ['sneakers', 'Sneakers'], ['autre', tr('rg17.jv.autre')]].map(([v, l]) => ({ v, l, data: { 'data-je-vends-choix': v } }))}/>
      <div className="vrm-setting-applique" role="status" style={{ color: C.text }}>{vend === 'sneakers' ? tr('rg17.jv.sneakersD') : tr('rg17.jv.autreD')}</div>
      {cats.length ? <div style={{ fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 1.45 }} data-reglage-je-vends-categories={cats.length}>{tr('rg17.jv.tuAsDit', { cats: cats.join(', ') })}</div> : null}
      {/* (11 nov., lot DJ2) Les tuiles « Tu vends quoi ? », seules (la même question que la configuration). */}
      {/* (12 déc., parametres-propres) « Choisir dans la liste » sous un choix déjà posé ne faisait que redemander la même chose :
          il ne reste que pour « Autre », où il précise les catégories. */}
      {r.choix === 'autre' ? <Bouton variante="secondaire" data-reglage-je-vends-tuiles="" style={{ marginTop: 10, minHeight: 44 }} onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:configuration', { detail: { seule: 'vends' } })); } catch (_) {} }}>{tr('pp.jevends.preciser')}</Bouton> : null}
    </div>
  );
}

// (11 nov., lot verif-publication) Les alertes « vérifier avant de publier » qu'il
// a coupées (« Ne plus me le dire ») : chacune se rallume d'un clic. Rien de coupé ⇒
// rien n'est montré (le réglage n'existe que s'il a servi).
function VerifCoupeesSetting() {
  const [brut, setBrut] = React.useState(() => load(CLE_VERIF_COUPEES, null));
  React.useEffect(() => onCloudReady(() => setBrut(load(CLE_VERIF_COUPEES, null))), []);
  const codes = [...lireCoupees(brut)];
  if (!codes.length) return null;
  const rallumer = (code) => { const r = rallumerAlerte(brut, code); save(CLE_VERIF_COUPEES, r); setBrut(r); toast(code ? tr('td.alerteRallumee') : tr('td.alertesRallumees')); };
  return (
    <div data-verif-coupees={codes.length} style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{tr('l13.nu.alertesCoupees')}</div>
      {codes.map((c) => (
        <div key={c} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 }}>
          <span style={{ fontSize: 13, color: C.muted }}>{NOMS_ALERTES[c]}</span>
          <BoutonNatif variante="texte" bloc="contenu" className="vrm-lien-action" onClick={() => rallumer(c)} attrs={{ 'data-verif-rallumer': c }}>{tr('l13.nu.rallumer')}</BoutonNatif>
        </div>
      ))}
    </div>
  );
}

// ── (23 déc., lot essentiel-leger) SA RÈGLE « OÙ EST MON NUMÉRO », AVEC L'APERÇU AVANT DE L'ALLUMER ───────────────────────
// Julien : « l'acheteur peut prédéfinir une règle : le numéro derrière le titre ; un SKU dans le titre ; dans la description ».
// Trois choix : les marques (N°, #, Réf — le défaut), après SON préfixe, après le dernier tiret. L'APERÇU relit les titres de
// SES annonces Vinted avec la règle choisie (rien n'est enregistré) : combien lus, combien à vérifier (deux N°), les doublons
// (deux annonces sous un N° : rien n'est posé pour elles, `numerosAPoser`), trois exemples. « Utiliser cette règle » enregistre.
function MotifNumero({ r, vinted, ecrire }) {
  const actuel = r.motif || null;
  const [type, setType] = React.useState(actuel ? actuel.type : 'marques');
  const [prefixe, setPrefixe] = React.useState(actuel && actuel.type === 'prefixe' ? actuel.prefixe : 'SKU');
  const candidat = type === 'marques' ? null : motifValide(type === 'prefixe' ? { type, prefixe } : { type });
  const lignes = vinted && Array.isArray(vinted.lignes) ? vinted.lignes : null;
  const apercu = React.useMemo(() => {
    if (!lignes) return null;
    return apercuNumeroEcrit(lignes.map((l) => ({ ...l, lecture: lireNumeroEcritRegle({ titre: l.titre || '', descriptionLue: l.lecture && l.lecture.source === 'description' ? l.lecture : undefined, ou: r.ou, motif: candidat }) })), { reprenable: () => true });
  }, [lignes, type, prefixe, r.ou.join(',')]);
  const exemples = apercu ? apercu.lignes.filter((l) => l.lu).slice(0, 3) : [];
  const lus = apercu ? apercu.lignes.filter((l) => l.lu).length : null;
  const amb = apercu ? apercu.comptes.ambigu : null;
  const meme = JSON.stringify(candidat) === JSON.stringify(actuel);
  const choix = [['marques', tr('mn.marques')], ['prefixe', tr('mn.prefixe')], ['apresTiret', tr('mn.apresTiret')]];
  return (
    <fieldset data-motif-numero={actuel ? actuel.type : 'marques'} data-motif-candidat={type} style={{border:'none',margin:'12px 0 0',padding:0}}>
      <legend style={{fontSize:13,fontWeight:700,color:C.text,padding:0,marginBottom:6}}>{tr('mn.titre')}</legend>
      <Segmente forme="pilules" label={tr('mn.titre')} plein value={type} onChange={(v) => setType(v)}
        options={choix.map(([k, t]) => ({ v: k, l: t, data: { 'data-motif-choix': k } }))}/>
      {type === 'prefixe' && <input type="text" value={prefixe} maxLength={12} onChange={(e) => setPrefixe(e.target.value)} aria-label={tr('mn.prefixe')} data-motif-prefixe=""
        style={{width:'100%',boxSizing:'border-box',fontSize:16,padding:'10px 12px',borderRadius:10,border:`1px solid ${C.border}`,background:C.bg,color:C.text,margin:'4px 0 8px'}}/>}
      <div data-motif-apercu={apercu ? 'lu' : 'pas-su'} data-motif-lus={lus == null ? undefined : lus} data-motif-ambigus={amb == null ? undefined : amb} data-motif-doublons={apercu ? apercu.doublons.length : undefined}
        style={{marginTop:6,padding:'10px 12px',borderRadius:12,background:C.bg,border:`1px solid ${C.border}`,fontSize:13,color:C.text,lineHeight:1.55}}>
        {!apercu ? <span style={{color:C.muted}}>{tr('mn.apercuPasSu')}</span> : <>
          <div style={{fontVariantNumeric:'tabular-nums'}}>{tr('mn.apercuLus', { n: lus, total: apercu.total })}{amb > 0 ? ' · ' + tr('mn.apercuAmbigus', { n: amb }) : ''}</div>
          {apercu.doublons.length > 0 && <div data-num-etat="doublon" style={{color:C.doublon,fontWeight:600}}>{tr('mn.apercuDoublons', { nums: apercu.doublons.map((d) => 'N°' + d.cle).join(', ') })}</div>}
          {exemples.map((l) => <div key={l.id} data-motif-exemple={l.lu} style={{display:'flex',gap:8,minWidth:0}}><span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1,color:C.muted}}>{l.titre}</span><b>N°{l.lu}</b></div>)}
        </>}
      </div>
      <div style={{marginTop:8}}><Bouton variante="secondaire" data-motif-utiliser="" disabled={meme || (type === 'prefixe' && !candidat)} onClick={() => ecrire(candidat)}>{tr('mn.utiliser')}</Bouton></div>
    </fieldset>
  );
}
function NumeroEcritSetting({ onAnnonces, pourquoi = null, plus = null }) {
  const exemples = useExemplesVendeur();
  const lire = () => lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null));
  // (13 déc., constat 24) « Qui numérote ? » a UNE règle : `methodeDe(...).qui` (src/etiquetage/methode.js), la même que
  // la page Étiquetage. Jamais choisi ⇒ `null` ⇒ AUCUN des deux choix n'est coché (avant : « VRM » coché ici,
  // « À choisir » dans Étiquetage, pour la même clé).
  const quiDe = () => methodeDe({ numeroEcrit: load(CLE_NUMERO_ECRIT, null) }).qui;
  const [r, setR] = React.useState(lire);
  const [qui, setQui] = React.useState(quiDe);
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => { if (!touche.current) { setR(lire()); setQui(quiDe()); } }), []);
  // Écrit le réglage en GARDANT les champs déjà enregistrés (`choisi` compris).
  const ecrireNe = (n) => {
    const avant = load(CLE_NUMERO_ECRIT, null);
    const brut = { ...(avant && typeof avant === 'object' ? avant : {}), ...n };
    setR(n); save(CLE_NUMERO_ECRIT, brut); setQui(methodeDe({ numeroEcrit: brut }).qui);
    try { window.dispatchEvent(new Event('vrm-numero-ecrit')); } catch (_) {}
  };
  // (15 nov., src/numerosNouvelles.js) « QUI NUMÉROTE ? VRM · MOI » : le même réglage synchronisé
  // (`vrm_numero_ecrit`), en deux choix ; toucher le choix déjà pris ne change rien.
  const choisir = (moi) => {
    const cle = moi ? 'moi' : 'vrm';
    if (qui === cle) return;
    touche.current = true;
    const at = new Date().toISOString();
    const avant = load(CLE_NUMERO_ECRIT, null);
    ecrireNe({ ...r, actif: moi, depuis: !!r.actif !== moi || !r.depuis ? at : r.depuis, choisi: (avant && typeof avant.choisi === 'string' && avant.choisi) || at });
    toast(moi ? tr('nn.reglage.toast.moi') : tr('nn.reglage.toast.vrm'));
  };
  // (9 nov.) « Où est ton numéro ? » : plusieurs cochables, jamais zéro (`basculerOu`).
  const cocher = (cle) => {
    touche.current = true;
    const n = basculerOu(r, cle);
    if (n.ou.length === r.ou.length && n.ou.every((k, i) => k === r.ou[i])) { toast(tr('td.gardeMoinsEndroitSinon')); return; }
    ecrireNe(n);
  };
  // L'essai : il colle sa description (ou son titre), VRM dit ce qu'il lit. Rien n'est enregistré.
  const [essai, setEssai] = React.useState('');
  const lectureEssai = essai.trim() ? (() => {
    const d = r.ou.includes('description') ? lireNumeroTexte(essai, 'description') : null;
    const t = r.ou.includes('titre') && !essai.includes('\n') ? lireNumeroTexte(essai, 'titre') : null;
    return d && d.etat !== 'rien' ? { ...d, ou: tr('l13.nu.ouFin') } : t && t.etat !== 'rien' ? { ...t, ou: tr('l13.nu.ouDansTitre') } : (d || t || { etat: 'rien', raison: 'aucun N° écrit' });
  })() : null;
  // Vinted : l'aperçu publié par l'écran Annonces (mis à jour en direct).
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => ecouterApercuEcrit(maj), []);
  // (1er janv. 2027) À 9,99 € l'onglet Annonces est fermé dans l'app : « Ouvre Annonces » y menait à un écran qui ne s'ouvre pas, et SA règle
  // s'enregistrait sans aperçu. Rien de publié ⇒ les mêmes annonces (le dressing rangé, jamais Vinted) sont lues ICI ; un compte pas lu ⇒ pas su.
  const publie = apercuEcritPublie('vinted');
  const [relu, setRelu] = React.useState(null);
  React.useEffect(() => { if (publie) return undefined; let stop = false; (async () => {
    const comptes = await fetchVintedAccounts();
    if (stop || !Array.isArray(comptes) || !comptes.length) return;
    const lus = await Promise.all(comptes.map((c) => fetchVintedListings(c, 1, { moissonSeule: true }).catch(() => null)));
    if (stop || lus.some((x) => !x || !x.ok)) return;
    const fiches = load('vinted_annonce_numeros', {}) || {};
    setRelu(apercuNumeroEcrit(lus.flatMap((x) => x.items).map((it) => ({ id: String(it.id), site: 'vinted', titre: it.title || '', lecture: lireNumeroEcritReglages({ titre: it.title || '', descriptionLue: it.numEcritDesc }), connu: String((fiches[it.id] || {}).numero || '').trim(), presente: true })), { reprenable: (k) => !!numeroReprenable(k) }));
  })().catch(() => {}); return () => { stop = true; }; }, [!!publie]);   // eslint-disable-line react-hooks/exhaustive-deps
  const vinted = publie || relu;
  // Leboncoin, Vestiaire, eBay : lus une fois à l'ouverture (projetés, §4.4).
  // `undefined` en cours · `null` pas su · aperçu.
  const [autres, setAutres] = React.useState(undefined);
  React.useEffect(() => { let stop = false; (async () => {
    const out = {};
    const rep = (k) => !!numeroReprenable(k);
    try {
      const [l, jv, ja] = await Promise.all([
        lbcListingsSession(),
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_ventes&select=v:data->ventes`),
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=a:data->accounts`),
      ]);
      if (l && Array.isArray(jv) && Array.isArray(ja)) {
        const items = l.items || {}, ventes = (jv[0] && jv[0].v) || {};
        const prouves = new Set([...comptesLbcProuves(ventes, items), ...comptesLbcSession((ja[0] && ja[0].a) || {})]);
        const vendues = annoncesLbcVendues(ventes); const liens = load('vrm_lbc_liens', {}) || {};
        const ads = Object.values(items).filter((ad) => ad && ad.id != null && annonceLbcALui(ad, prouves) && annonceLbcEnVente(ad, vendues));
        out.leboncoin = apercuNumeroEcrit(ads.map((ad) => { const li = liens[String(ad.id)]; return { id: String(ad.id), site: 'leboncoin', titre: ad.subject || '', lecture: lectureEcriteLbc(ad), connu: li != null && String(li).trim() ? cleNum(li) : '', presente: true }; }), { reprenable: rep });
      } else out.leboncoin = null;
    } catch (_) { out.leboncoin = null; }
    try {
      const jl = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,liens:data->liens`);
      if (Array.isArray(jl)) {
        const L = jl[0] || {}; const items = L.items && typeof L.items === 'object' ? L.items : {};
        const donnes = numerosVcEffectifs() || {}; const liensMain = vcCarte('vrm_vc_liens') || {};
        const connuVc = (id) => { const m = liensMain[id]; const v = (m && typeof m === 'object' ? m.numero : m) || (L.liens || {})[id] || donnes[id] || ''; return cleNum(v); };
        out.vestiaire = apercuNumeroEcrit(Object.entries(items).filter(([, it]) => it && typeof it === 'object').map(([id, it]) => ({ id: String(id), site: 'vestiaire', titre: it.titre || '', lecture: lireNumeroEcritReglages({ titre: it.titre || '' }), connu: connuVc(id), presente: true })), { reprenable: rep });
      } else out.vestiaire = null;
    } catch (_) { out.vestiaire = null; }
    try {
      const e = await lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items');
      if (e && !e.illisibles.length) {
        const fiches = load('vinted_annonce_numeros', {}) || {};
        out.ebay = apercuNumeroEcrit(e.items.filter((a) => a && a.itemId != null).map((a) => { const lien = lienEbay(a.itemId); const f = lien ? fiches[lien.pairId] : null; return { id: String(a.itemId), site: 'ebay', titre: a.title || '', lecture: lireNumeroEcritReglages({ ref: a.sku, titre: a.title || '' }), connu: f && f.numero != null ? cleNum(f.numero) : '', presente: true }; }), { reprenable: rep });
      } else out.ebay = null;
    } catch (_) { out.ebay = null; }
    if (!stop) setAutres(out);
  })(); return () => { stop = true; }; }, []);
  const sites = [
    ['vinted', 'Vinted', vinted, [['description', tr('l13.nu.lieu.finDesc')], ['titre', tr('l13.nu.lieu.titre')]]],
    ['leboncoin', 'Leboncoin', autres === undefined ? undefined : autres.leboncoin, [['ref', tr('l13.nu.lieu.refPro')], ['description', tr('l13.nu.lieu.finDesc')], ['titre', tr('l13.nu.lieu.titre')]]],
    ['vestiaire', 'Vestiaire Collective', autres === undefined ? undefined : autres.vestiaire, [['titre', tr('l13.nu.lieu.titre')]]],
    ['ebay', 'eBay', autres === undefined ? undefined : autres.ebay, [['ref', tr('l13.nu.lieu.sku')], ['titre', tr('l13.nu.lieu.titre')]]],
  ].map(([cle, nom, a, ou]) => {
    // (9 nov.) Ce que VRM lit sur ce site, selon les endroits cochés.
    const lus = ou.filter(([k]) => r.ou.includes(k)).map(([, t]) => t);
    return [cle, nom, a, lus.length ? lus.join(', ') : tr('l13.nu.rienIci')];
  });
  const nomsDe = (a, etat) => (a ? a.lignes.filter((l) => l.etat === etat).map((l) => l.titre || tr('l13.nu.annonce')) : []);
  const liste = (noms) => noms.slice(0, 3).join(' · ') + (noms.length > 3 ? '…' : '');
  const ligneSite = ([cle, nom, a, ou]) => {
    const z = resumeApercu(a);
    const amb = nomsDe(a, 'ambigu'), con = nomsDe(a, 'contredit');
    return (
      <div key={cle} data-numero-ecrit-site={cle} data-numero-ecrit-lus={z ? z.lus : undefined} data-numero-ecrit-rien={z ? z.rien : undefined} data-numero-ecrit-ambigus={z ? z.ambigus : undefined} data-numero-ecrit-contredits={z ? z.contredits : undefined}
        style={{padding:'10px 0',borderTop:`1px solid ${C.border}`}}>
        <div style={{display:'flex',alignItems:'baseline',gap:8,flexWrap:'wrap'}}>
          <b style={{fontSize:13,color:C.text}}>{nom}</b>
          <span style={{fontSize:12,color:C.muted}}>{tr('l13.nu.vrmLit', { ou })}</span>
        </div>
        {a === undefined && <div role="status" style={{fontSize:13,color:C.muted,marginTop:4}}>{tr('l13.nu.lecture')}</div>}
        {a === null && (cle === 'vinted'
          ? <div data-numero-ecrit-passu="vinted" style={{fontSize:13,color:C.muted,marginTop:4,lineHeight:1.5}}>{tr('l13.nu.pasEncoreLu')} {onAnnonces && <button type="button" className="vrm-lien-action" data-numero-ecrit-ouvrir-annonces="" onClick={onAnnonces} style={{display:'flex',alignItems:'center',minHeight:44,margin:0,padding:0,border:0,background:'transparent',font:'inherit',fontWeight:600,cursor:'pointer'}}>{tr('l13.nu.ouvrirAnnonces')}</button>}</div>
          : <div data-numero-ecrit-passu={cle} style={{fontSize:13,color:C.muted,marginTop:4}}>{tr('l13.nu.pasLues')}</div>)}
        {z && z.total === 0 && <div style={{fontSize:13,color:C.muted,marginTop:4}}>{tr('l13.nu.aucuneLue')}</div>}
        {z && z.total > 0 && (
          <div style={{fontSize:13,color:C.text,marginTop:4,lineHeight:1.6,fontVariantNumeric:'tabular-nums'}}>
            <span data-ne-n="lus"><b>{z.lus}</b> {tr('l13.nu.nLus', { n: z.lus })}</span>{' · '}
            <span data-ne-n="rien"><b>{z.rien}</b> {tr('l13.nu.sansEcrit')}</span>
            {z.ambigus > 0 && <>{' · '}<span data-ne-n="ambigus" style={{color:C.warn}}><b>{z.ambigus}</b> {tr('l13.nu.ambigus', { n: z.ambigus })}</span></>}
            {z.contredits > 0 && <>{' · '}<span data-ne-n="contredits" style={{color:C.warn}}><b>{z.contredits}</b> {tr('l13.nu.aVerifier')}</span></>}
            {z.autres > 0 && <>{' · '}<span data-ne-n="autres"><b>{z.autres}</b> {tr('l13.nu.pasPris')}</span></>}
            <span style={{color:C.muted}}> {tr('l13.nu.sur', { n: z.total })}</span>
            {a.doublons.length > 0 && <div data-numero-ecrit-doublons={a.doublons.length} data-num-etat="doublon" style={{color:C.doublon,fontWeight:600}}>{tr('l13.nu.doublons', { nums: a.doublons.map((d) => `N°${d.cle}`).join(', ') })}</div>}
            {amb.length > 0 && <div style={{fontSize:12,color:C.muted}}>{tr('l13.nu.deuxNumeros', { liste: liste(amb) })}</div>}
            {con.length > 0 && <div style={{fontSize:12,color:C.muted}}>{tr('l13.nu.ecritDiff', { liste: liste(con) })}</div>}
          </div>
        )}
      </div>
    );
  };
  const zv = resumeApercu(vinted);
  // (1er déc., lot debutant-5) Pour un débutant : le DESSIN (carton → annonce → bordereau, le même N°), puis « Qui
  // numérote ? » en deux grosses options avec leur conséquence en une ligne. Tout le reste est REPLIÉ, jamais retiré :
  // l'exemple et l'essai (« Voir un exemple »), les règles et « Ce que VRM lit » (« Pourquoi ? »), le format, le N° sur
  // Vinted, les alertes coupées (« Autres réglages »). Mêmes réglages, mêmes clés, mêmes data-* ; aucun numéro touché.
  return (
    <section data-numero-ecrit={r.actif ? 'actif' : 'eteint'} aria-label={tr('nn.reglage.titre')} style={{marginBottom:8}}>
      <SchemaNumero/>
      <div style={{fontSize:15,fontWeight:700,color:C.text}} id="vrm-qui-numerote-t">{tr('nn.reglage.titre')}</div>
      <div role="radiogroup" aria-labelledby="vrm-qui-numerote-t" data-qui-numerote={qui || 'aucun'} data-numero-ecrit-bascule={r.actif ? 'on' : 'off'} className="n-qn-options">
        {[['vrm', false], ['moi', true]].map(([cle, moi]) => (
          <button key={cle} type="button" role="radio" aria-checked={qui === cle} className="n-qn-option" data-qui-numerote-choix={cle} onClick={() => choisir(moi)}>
            <span className="n-qn-rond" aria-hidden="true"/>
            <span style={{minWidth:0}}>
              <span className="n-qn-titre">{tr(`nd.choix.${cle}`)}</span>
              <span className="n-qn-consequence" data-qui-numerote-consequence={cle}>{tr(`nd.choix.${cle}.consequence`)}</span>
            </span>
          </button>
        ))}
      </div>
      {/* (30 déc., décision de Julien — src/numerosAccord.js) VRM numérote : il accepte chaque N° proposé, ou TOUJOURS. */}
      {!r.actif && <div data-numeros-accord-reglage="" style={{marginTop:8}}><ReglageAccordNumeros load={load} save={save}/></div>}
      {r.actif && <fieldset data-numero-ou={r.ou.join(',')} style={{border:'none',margin:'12px 0 0',padding:0}}>
        <legend style={{fontSize:13,fontWeight:700,color:C.text,padding:0,marginBottom:4}}>{tr('l13.nu.ouEst')}</legend>
        {OU_NUMERO.map((k) => (
          <label key={k} data-numero-ou-case={k} style={{display:'flex',alignItems:'center',gap:10,minHeight:44,cursor:'pointer',borderTop:`1px solid ${C.border}`}}>
            <input type="checkbox" checked={r.ou.includes(k)} onChange={() => cocher(k)} style={{width:20,height:20,accentColor:C.accent,flexShrink:0}}/>
            <span style={{flex:1,minWidth:0}}>
              <span style={{display:'block',fontSize:15,color:C.text}}>{tr('l13.nu.ou.' + k)}</span>
              <span style={{display:'block',fontSize:12,color:C.muted,lineHeight:1.45}}>{tr('l13.nu.ouSous.' + k)}</span>
            </span>
          </label>
        ))}
      </fieldset>}
      {r.actif && <MotifNumero r={r} vinted={vinted} ecrire={(motif) => { touche.current = true; ecrireNe({ ...r, motif }); toast(tr('mn.toast')); }}/>}
      <div className="vrm-numeros-replis">
        <PourquoiNatif libelle={tr('nd.demo')} attrs={{ 'data-numeros-demo': '' }}>
          <div data-numero-ecrit-exemple="" style={{marginTop:12,padding:'12px 14px',borderRadius:12,background:C.bg,border:`1px solid ${C.border}`,fontSize:13,color:C.text,lineHeight:1.55}}>
            <div style={{fontWeight:700}}>{tr('l13.nu.terminePar')}</div>
            <div style={{fontFamily:'ui-monospace, SFMono-Regular, Menlo, monospace',fontSize:15,marginTop:6}}>N° 123</div>
            <div style={{color:C.muted,marginTop:6}}>{tr('l13.nu.ouTitre')} <Pourquoi label={tr('td.formesAcceptees')}>{tr('l13.nu.formes')}</Pourquoi></div>
          </div>
          <div data-numero-essai={lectureEssai ? lectureEssai.etat : 'vide'} style={{marginTop:12}}>
            <label htmlFor="vrm-numero-essai" style={{display:'block',fontSize:13,fontWeight:600,color:C.text,marginBottom:4}}>{tr('l13.nu.essaie')}</label>
            <textarea id="vrm-numero-essai" value={essai} onChange={(e) => setEssai(e.target.value)} rows={3} placeholder={exemples.essaiNumero}
              style={{width:'100%',boxSizing:'border-box',fontSize:15,lineHeight:1.4,padding:'8px 10px',borderRadius:10,border:`1px solid ${C.border}`,background:C.bg,color:C.text,resize:'vertical',fontFamily:'inherit'}}/>
            {lectureEssai && <div role="status" data-numero-essai-cle={lectureEssai.etat === 'lu' ? lectureEssai.cle : ''} style={{fontSize:13,marginTop:6,lineHeight:1.5,color:lectureEssai.etat === 'lu' ? C.text : C.muted}}>
              {lectureEssai.etat === 'lu' ? tr('l13.nu.essaiLu', { cle: lectureEssai.cle, ou: lectureEssai.ou, brut: lectureEssai.brut })
                : lectureEssai.etat === 'ambigu' ? tr('l13.nu.essaiAmbigu', { cles: lectureEssai.cles.join(' ' + tr('l13.nu.et') + ' ') })
                : lectureEssai.ailleurs ? tr('l13.nu.essaiAilleurs', { n: lectureEssai.ailleurs })
                : tr('l13.nu.essaiRien')}
            </div>}
          </div>
        </PourquoiNatif>
        <PourquoiNatif libelle={tr('nd.pourquoi')} attrs={{ 'data-numeros-pourquoi': '' }}>
          <div data-qui-numerote-phrase={r.actif ? 'moi' : 'vrm'} style={{fontSize:13,color:C.muted,marginTop:0,lineHeight:1.5}}>{tr(r.actif ? 'nn.reglage.moi.phrase' : 'nn.reglage.vrm.phrase')}</div>
          <p data-numeros-regle="jamais" style={{margin:'8px 0 0',lineHeight:1.5}}>{tr('nd.regle.jamais')}</p>
          <p data-numeros-regle="doublon" style={{margin:'6px 0 0',lineHeight:1.5}}>{tr('nd.regle.doublon')}</p>
          <GuideReglage titre={tr('td.t.numeroterDansTesAnnonces')} etapes={[
            [tr('l13.nu.g1t'), tr('l13.nu.g1d')],
            [tr('l13.nu.g2t'), tr('l13.nu.g2d')],
            [tr('l13.nu.g3t'), tr('l13.nu.g3d')],
          ]}/>
          <div data-numero-ecrit-apercu="" style={{marginTop:12}}>
            <div style={{fontSize:13,fontWeight:600,color:C.text,marginBottom:2}}>{tr('l13.nu.ceQueLit')}</div>
            <div style={{fontSize:12,color:C.muted,marginBottom:4}}>{tr(r.actif ? 'l13.nu.colleActif' : 'l13.nu.apercuAvant')}</div>
            {sites.map(ligneSite)}
            {r.actif && zv && zv.contredits + zv.ambigus > 0 && onAnnonces && <div style={{marginTop:8}}><Bouton variante="secondaire" data-numero-ecrit-verifier="" onClick={onAnnonces}>{tr('l13.nu.verifierAnnonces')}</Bouton></div>}
          </div>
          {pourquoi}
        </PourquoiNatif>
        {plus && <PourquoiNatif libelle={tr('nd.plus')} attrs={{ 'data-numeros-plus': '' }}>{plus}</PourquoiNatif>}
      </div>
    </section>
  );
}

// ── TES NUMÉROS DE RANGEMENT : CHIFFRES OU SÉRIE À LETTRE ──────────────────
// Julien, 2 octobre : « toutes les personnes n'utilisent pas les mêmes numéros :
// des fois elles commencent par B125, C123 ; rends la chose adaptable ».
// Deux façons de numéroter, au choix de chacun : des chiffres (1, 2, 3… —
// défaut, rien ne change pour lui) ou une série à lettre (B1, B2…). Le choix ne
// porte QUE sur les numéros à venir : un numéro déjà donné est écrit sur un
// carton, il ne bouge jamais (§5). Et quelle que soit la série choisie, un N°
// tapé à la main peut toujours être « 125 » ou « C40 ».
function NumerosSetting({ nu = false, onStock, onAnnonces }) {
  const [p, setP] = React.useState(() => prefixeNumeros());
  // (31 déc., v20-reglages) UN seul format : le modèle de « Méthode d'étiquetage » (src/etiquetage/modeles.js). Ici, chiffres ou lettre
  //   écrivent CE modèle ; un autre modèle en service (année, bac, catégorie…) est dit tel quel, aucune pilule enfoncée à tort.
  const modeleLu = () => lireModeleNumeros(load(CLE_MODELE_NUMEROS, null), prefixeNumeros());
  const modeDuModele = () => { const m = modeleLu(); return m.id === 'lettre' ? 'lettre' : m.id === 'simple' ? 'chiffres' : 'autre'; };
  const [mode, setMode] = React.useState(modeDuModele);
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => {
    if (touche.current) return;                            // §5.49 : ne remplacer que le vide
    setP(prefixeNumeros()||'');setMode(modeDuModele());
  }), []);
  // La lettre des ANCIENS numéros (remise à zéro, migration 013) ne peut pas
  // être celle des nouveaux : « B12 » désignerait deux paires. La base le
  // refuse ; l'écran le dit avant, et n'enregistre rien.
  // ⚠️ (relecture du 11 octobre) Cliquer « Avec une lettre » ENREGISTRAIT déjà
  //    une lettre par défaut (« C »), puis taper « B » affichait « rien n'est
  //    enregistré » — il repartait en croyant n'avoir rien changé, et ses paires
  //    republiées partaient en C1, C2… La série ne s'enregistre plus qu'à la
  //    lettre TAPÉE et acceptée, et l'écran dit ce qui est réellement enregistré.
  const arch = archiveNumeros();
  const [refusee, setRefusee] = React.useState('');
  const [erreurLocal,setErreurLocal]=React.useState('');
  const poser = (v) => {
    touche.current = true;
    const n = String(v || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    if (n && arch && n === arch) { setRefusee(n); setP(prefixeNumeros()); return; }
    setRefusee('');
    setP(n);
    // La copie locale tout de suite (`save` écrit 500 ms plus tard) : les champs
    // N° et la numérotation automatique la lisent dès le prochain rendu.
    const { ecritures } = ecrituresModeleNumeros(n ? { id: 'lettre', lettre: n } : { id: 'simple' }, { archive: arch || 'B' });
    if (!ecritures.length) { setRefusee(n); setP(prefixeNumeros()); return; }
    if (ecritures.every((w) => ecrireCopieLocale(w.cle, w.valeur))) setErreurLocal(''); else {setErreurLocal(tr('l13.nu.erreurLocal'));setP(prefixeNumeros());setMode(modeDuModele());return;}
    for (const w of ecritures) save(w.cle, w.valeur);
    try { window.dispatchEvent(new Event('vrm-prefixe')); } catch (_) {}
  };
  const defaut = arch === 'B' ? 'C' : 'B';
  // « Avec une lettre » n'enregistre rien tout seul : la lettre se TAPE.
  const choix = (m) => { setMode(m); setRefusee(''); if (m === 'chiffres') poser(''); };
  const ex = p && p !== arch ? p : defaut;
  const enregistree = prefixeNumeros();
  const mEnService = modeleLu();
  const exEnService = mode === 'autre' ? (exempleModeleNumeros(mEnService, { archive: arch || 'B' }).exemples || []).join(', ') : '';
  // Les exemples ne citent JAMAIS la lettre des anciens numéros (l'app la refuse).
  const lettreEx = arch ? (arch === 'C' ? 'D' : 'C') : 'B';
  const lettreEx2 = ['C', 'D', 'E'].find((x) => x !== arch && x !== lettreEx);
  // (1er déc., lot debutant-5) Le dessin et « Qui numérote ? » d'abord (NumeroEcritSetting) ; le format des prochains
  // numéros (chiffres ou lettre, l'archive refusée), le N° sur Vinted et les alertes coupées sous « Autres réglages » ;
  // les numéros tapés à la main et le chemin vers l'emplacement sous « Pourquoi ? ». Rien n'est retiré, rien ne change.
  return (
    <div data-numeros-reglage={mode} style={nu ? {} : {padding:'13px 16px',borderRadius:12,border:`1px solid ${C.border}`,background:C.card,marginBottom:8}}>
      {!nu && <div style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('l13.nu.tesNumeros')}</div>}
      <NumeroEcritSetting onAnnonces={onAnnonces} pourquoi={<>
          <div style={{fontSize:12,color:C.muted,marginTop:8,lineHeight:1.5}}>
            {tr('l13.nu.tapeMain')}{' '}
            <Pourquoi label={tr('td.numerosTapesMain')}>{tr('l13.nu.exemples', { a: lettreEx, b: lettreEx2, min: lettreEx.toLowerCase() })}</Pourquoi>
            {arch && <> {tr('l13.nu.anciens', { arch })}</>}
          </div>
          <GuideReglage titre={tr('td.t.duNumeroAL')} etapes={[
            [tr('l13.nu.f1t'), tr('l13.nu.f1d')],
            [tr('l13.nu.f2t'), tr('l13.nu.f2d')],
            [tr('l13.nu.f3t'), tr('l13.nu.f3d')]
          ]}/>
      </>} plus={<>
          <div style={{fontSize:13,color:C.muted,marginTop:0,lineHeight:1.5}}>
            {tr('l13.nu.formatProchains')}
          </div>
          {erreurLocal&&<p role="alert" style={{fontSize:12,color:C.warn}}>{erreurLocal}</p>}
          <Segmente forme="pilules" label={tr('td.formatProchainsNumeros')} value={mode} onChange={choix} style={{marginTop:10}}
            options={[{ v:'chiffres', l:tr('l13.nu.optChiffres') }, { v:'lettre', l:tr('l13.nu.optLettre', { ex }) }]}/>
          {/* (30 oct.) Le format ENREGISTRÉ, en une ligne (une carte à quatre cases
              redisait le choix du dessus). Il peut différer du choix tant qu'aucune
              lettre n'est tapée : c'est lui qui fait foi. */}
          <div data-numeros-applique={exEnService ? mEnService.id : enregistree || 'chiffres'} style={{fontSize:13,color:C.muted,marginTop:10}}>
            {tr('l13.nu.formatEnregistre')} <b style={{color:C.text,fontVariantNumeric:'tabular-nums'}}>{exEnService ? tr('edp.ex', { ex: exEnService + '…' }) : enregistree?tr('l13.nu.formatLettre', { p: enregistree }):tr('l13.nu.formatChiffres')}</b>
          </div>
          {mode === 'lettre' && (
            <label style={{display:'flex',alignItems:'center',gap:8,marginTop:10,fontSize:13,color:C.text}}>
              {tr('l13.nu.lettresSerie')}
              <input value={p} onChange={(e) => poser(e.target.value)} placeholder={defaut} autoCapitalize="characters" aria-label={tr('td.lettresSerie')}
                style={{width:70,padding:'8px 10px',borderRadius:12,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:15,fontFamily:'inherit',textTransform:'none'}}/>
            </label>
          )}
          {mode === 'lettre' && !refusee && !enregistree && (
            <div data-numeros-lettre-a-taper style={{fontSize:12,color:C.muted,marginTop:8,lineHeight:1.5}}>
              {tr('l13.nu.tapeLettre')}
            </div>
          )}
          {mode === 'lettre' && arch && refusee && (
            <div data-numeros-lettre-archive style={{fontSize:12,color:C.text,marginTop:8,lineHeight:1.5}}>
              {tr('l13.nu.archive', { l: refusee })}{' '}
              <Pourquoi>{tr('l13.nu.archivePourquoi', { l: refusee, arch, suite: enregistree ? tr('l13.nu.suiteLettre', { p: enregistree }) : tr('l13.nu.suiteChiffres') })}</Pourquoi>
            </div>
          )}
        <NumeroSurVinted/>
        <VerifCoupeesSetting/>
      </>}/>
      {onStock&&<div className="vrm-settings-next" style={{borderColor:C.border}}><b>{tr('l13.nu.ensuite')}</b><p style={{color:C.muted}}>{tr('l13.nu.choisisPlace')}</p><Bouton variante="secondaire" onClick={onStock}>{tr('l13.nu.ouvrirStock')}</Bouton></div>}
    </div>
  );
}

// ── LE N° DANS LE TEXTE DE L'ANNONCE VINTED (5 nov.) ─────────────────────────
// Julien, 5 novembre : « les numéros sur les annonces Vinted doivent être bien
// mieux positionnés » ; « plusieurs façons d'étiqueter, des rythmes variés,
// accompagné par l'app ». La règle (places, formes, pose/retrait, proposition)
// vit dans src/etiquetteNumero.js ; ici : le choix, l'aperçu EN DIRECT sur une
// annonce inventée, et deux questions qui proposent un réglage. Rien ne change
// un numéro : c'est l'écriture du N° dans le texte, pas la numérotation.
// « Pas su ≠ oui » : l'écran dit où le réglage s'applique AUJOURD'HUI (les
// textes que VRM prépare à copier) et ce que l'extension ne fait pas encore.
function surligneEtiquette(texte, etiq, aLaFin) {
  const t = String(texte || '');
  const i = etiq ? (aLaFin ? t.lastIndexOf(etiq) : t.indexOf(etiq)) : -1;
  if (i < 0) return t;
  return <>{t.slice(0, i)}<mark data-apercu-etiquette={etiq} style={{background:`${C.accent}1F`,color:C.text,fontWeight:700,borderRadius:6,padding:'0 3px'}}>{etiq}</mark>{t.slice(i + etiq.length)}</>;
}
function PuceChoix({ actif, onClick, children, data }) {
  return <button type="button" aria-pressed={!!actif} onClick={onClick} {...(data || {})}
    style={{minHeight:44,padding:'0 14px',borderRadius:999,border:`1px solid ${actif?C.accent:C.border}`,background:actif?`${C.accent}14`:C.card,color:C.text,fontSize:15,fontWeight:actif?700:500,cursor:'pointer',fontFamily:'inherit',fontVariantNumeric:'tabular-nums'}}>{children}</button>;
}
function NumeroSurVinted() {
  const ANNONCE_EXEMPLE = annonceExempleTraduite(useExemplesVendeur().annonce);   // (11 nov., lot DJ2) l'annonce d'exemple suit ce qu'il vend ; (17 déc.) dans la langue de l'app
  const lire = () => lireReglageEtiquette(load(CLE_REGLAGE_ETIQUETTE, null));
  const [r, setR] = React.useState(lire);
  const touche = React.useRef(false);
  React.useEffect(() => onCloudReady(() => { if (!touche.current) setR(lire()); }), []);
  const poser = (patch) => { touche.current = true; const n = lireReglageEtiquette({ ...r, ...patch }); setR(n); save(CLE_REGLAGE_ETIQUETTE, n); try { window.dispatchEvent(new Event('vrm-num-vinted')); } catch (_) {} };
  const [rep, setRep] = React.useState({});
  const prop = propositionEtiquette(rep);
  const dejaPris = prop && prop.place === r.place && prop.forme === r.forme;
  // L'exemple suit SA série (« C12 » s'il numérote en C) : la vraie forme.
  const pref = prefixeNumeros(); const numEx = pref ? `${pref}12` : '12';
  const ap = poserEtiquette(ANNONCE_EXEMPLE, numEx, r);
  const place = PLACES_ETIQUETTE.find((p) => p.v === r.place) || PLACES_ETIQUETTE[0];
  const enTitre = r.place.startsWith('titre'), aLaFin = r.place.endsWith('_fin');
  const etiq = ap.pose ? ap.etiquette : '';
  const lib = {fontSize:13,fontWeight:600,color:C.text,margin:'14px 0 8px'};
  return (
    <section data-num-vinted={r.place} data-num-vinted-forme={r.forme} aria-label={tr('td.nAnnoncesVinted')} style={{marginTop:16,paddingTop:14,borderTop:`1px solid ${C.border}`}}>
      <div style={{fontSize:15,fontWeight:700,color:C.text}}>{tr('rg17.num.titre')}</div>
      <div style={{fontSize:13,color:C.muted,marginTop:3,lineHeight:1.5}}>{tr('rg17.num.sous')}</div>

      {/* L'ACCOMPAGNEMENT : deux questions → une proposition, prise sur SON clic. */}
      <div data-num-vinted-guide="" style={{marginTop:12,padding:'12px 14px',borderRadius:12,background:C.bg,border:`1px solid ${C.border}`}}>
        <div style={{fontSize:13,fontWeight:700,color:C.text}}>{tr('rg17.num.aide')}</div>
        {QUESTIONS_ETIQUETTE.map((q) => (q.id === 'vu' && rep.ou === 'vrm') ? null : (
          <div key={q.id} data-num-vinted-question={q.id}>
            <div style={{fontSize:13,color:C.text,margin:'10px 0 6px'}}>{trOu('pp17.num.q.' + q.id, q.q)}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
              {q.r.map((o) => <PuceChoix key={o.v} actif={rep[q.id] === o.v} onClick={() => setRep((x) => ({ ...x, [q.id]: o.v }))} data={{'data-num-vinted-reponse': q.id + ':' + o.v}}>{trOu(`pp17.num.q.${q.id}.${o.v}`, o.l)}</PuceChoix>)}
            </div>
          </div>))}
        {prop && (
          <div data-num-vinted-proposition={prop.place + ':' + prop.forme} style={{marginTop:12,fontSize:13,color:C.text,lineHeight:1.5}}>
            <b>{placeNum(PLACES_ETIQUETTE.find((p) => p.v === prop.place), 'l')}{prop.place !== 'aucune' ? tr('rg17.num.enForme', { e: etiquetteDe(numEx, prop.forme) }) : ''}.</b> {pourquoiNum(prop)}
            <div style={{marginTop:8}}>
              {dejaPris
                ? <span data-num-vinted-pris="" style={{fontSize:13,color:C.muted}}>{tr('rg17.num.cestTon')}</span>
                : <Bouton variante="secondaire" data-num-vinted-prendre="" onClick={() => poser({ place: prop.place, forme: prop.forme })}>{tr('rg17.num.prendre')}</Bouton>}
            </div>
          </div>)}
      </div>

      <div style={lib}>{tr('rg17.num.ou')}</div>
      <div role="radiogroup" aria-label={tr('td.ouEcrireN')} style={{display:'flex',flexDirection:'column',gap:6}}>
        {PLACES_ETIQUETTE.map((p) => { const on = r.place === p.v; return (
          <button key={p.v} type="button" role="radio" aria-checked={on} data-num-vinted-place={p.v} onClick={() => poser({ place: p.v })}
            style={{display:'flex',alignItems:'flex-start',gap:10,textAlign:'left',minHeight:44,padding:'10px 12px',borderRadius:12,border:`1px solid ${on?C.accent:C.border}`,background:on?`${C.accent}0F`:C.card,color:C.text,cursor:'pointer',fontFamily:'inherit'}}>
            <span aria-hidden="true" style={{flexShrink:0,width:18,height:18,marginTop:1,borderRadius:999,border:`2px solid ${on?C.accent:C.border}`,boxSizing:'border-box',display:'flex',alignItems:'center',justifyContent:'center'}}>{on && <span style={{width:8,height:8,borderRadius:999,background:C.accent}}/>}</span>
            <span style={{minWidth:0}}><b style={{display:'block',fontSize:15}}>{placeNum(p, 'l')}</b><span style={{display:'block',fontSize:12,color:C.muted,lineHeight:1.45,marginTop:2}}>{placeNum(p, 'd')}</span></span>
          </button>); })}
      </div>

      {r.place !== 'aucune' && <>
        <div style={lib}>{tr('rg17.num.forme')}</div>
        <div role="group" aria-label={tr('td.formeEtiquette')} style={{display:'flex',flexWrap:'wrap',gap:6}}>
          {FORMES_ETIQUETTE.map((f) => <PuceChoix key={f.v} actif={r.forme === f.v} onClick={() => poser({ forme: f.v })} data={{'data-num-vinted-forme-choix': f.v}}>{etiquetteDe(numEx, f.v)}</PuceChoix>)}
        </div>
      </>}

      {/* L'APERÇU EN DIRECT, sur une annonce INVENTÉE (§2.3 : aucune donnée réelle). */}
      <div style={lib}>{tr('rg17.num.apercu')} <span style={{fontWeight:400,color:C.muted}}>{tr('rg17.num.inventee')}</span></div>
      <div data-num-vinted-apercu={ap.pose ? 'pose' : (ap.refus ? 'refus' : 'rien')} style={{border:`1px solid ${C.border}`,borderRadius:12,background:C.card,overflow:'hidden'}}>
        <div style={{display:'flex',gap:12,padding:12}}>
          <div aria-hidden="true" style={{width:72,height:90,flexShrink:0,borderRadius:8,background:C.bg,display:'flex',alignItems:'center',justifyContent:'center',color:C.muted}}><Icon name="image" size={22}/></div>
          <div style={{minWidth:0,flex:1}}>
            <div style={{fontSize:17,fontWeight:700,color:C.text,fontVariantNumeric:'tabular-nums'}}>{ANNONCE_EXEMPLE.prix}</div>
            <div data-apercu-titre={ap.titre} style={{fontSize:15,color:C.text,lineHeight:1.4,marginTop:2,overflowWrap:'anywhere'}}>{enTitre ? surligneEtiquette(ap.titre, etiq, aLaFin) : ap.titre}</div>
            <div style={{fontSize:12,color:C.muted,marginTop:2}}>{tr('rg17.num.exEtat')}</div>
          </div>
        </div>
        <div style={{borderTop:`1px solid ${C.border}`,padding:'10px 12px'}}>
          <div style={{fontSize:11,color:C.muted,fontWeight:600,marginBottom:4}}>{tr('rg17.num.desc')}</div>
          <div data-apercu-desc={ap.description} style={{fontSize:13,color:C.text,whiteSpace:'pre-wrap',lineHeight:1.5}}>{!enTitre ? surligneEtiquette(ap.description, etiq, aLaFin) : ap.description}</div>
        </div>
        {/* Une liste étroite (ventes, messages) coupe le titre : on le montre. */}
        <div style={{borderTop:`1px solid ${C.border}`,padding:'10px 12px'}}>
          <div style={{fontSize:11,color:C.muted,fontWeight:600,marginBottom:4}}>{tr('rg17.num.liste')}</div>
          <div data-apercu-liste="" style={{maxWidth:240,fontSize:13,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{enTitre ? surligneEtiquette(ap.titre, etiq, aLaFin) : ap.titre}</div>
          {enTitre && aLaFin && <div style={{fontSize:12,color:C.muted,marginTop:4,lineHeight:1.45}}>{tr('rg17.num.coupe')}</div>}
        </div>
      </div>
      {ap.refus && <div data-num-vinted-refus="" style={{fontSize:12,color:C.text,marginTop:6}}>{ap.refus}.</div>}

      {r.place !== 'aucune' && (
        <div data-num-vinted-portee="" style={{fontSize:12,color:C.muted,marginTop:10,lineHeight:1.5}}>
          {tr('rg17.num.portee', { e: etiquetteDe(numEx, r.forme), ou: placeNum(place, 'ou') })}
        </div>)}
      <GuideReglage titre={tr('td.t.bienPlacerTonN')} etapes={[
        [tr('rg17.num.g1'), tr('rg17.num.g1d')],
        [tr('rg17.num.g2'), tr('rg17.num.g2d')],
        [tr('rg17.num.g3'), tr('rg17.num.g3d')],
      ]}/>
    </section>
  );
}

// ⛔ DÉTOURAGE DES PHOTOS : plus de réglage (17 octobre, sa décision — « le
// détourage ne doit être présent QUE dans Vestiaire Collective, pas du tout pour
// Leboncoin, ne le mets pas dans les paramètres »). L'extension ne détoure plus
// rien pour Leboncoin ni eBay ; Vestiaire, qui l'exige, détoure toujours, sans
// réglage (`photosPourVestiaire`). `vrm_detourage` n'est plus lu nulle part.

// La carte « Les offres, c'est toi qui décides » (Réglages) est RETIRÉE avec
// l'acceptation automatique des offres (5 octobre, à sa demande) : une carte qui
// explique une fonction qui n'existe plus est du bruit (§7). Les offres se
// tranchent dans Messages, sur son clic.

// L'interrupteur des Paramètres — UNE forme pour tous (16 octobre : les
// « ON / OFF » en boutons pleins faisaient « page bricolée »). Un vrai
// `role="switch"` : les bancs le cherchent ainsi, et un lecteur d'écran le dit.
// (17 déc., finitions) Le dessin : L'interrupteur partagé (src/natif/Interrupteur.jsx), un bouton `role="switch"`.
// (1er janv. 2027) `pasSu` = le nom du réglage quand sa ligne n'a pas été lue : le pouce au milieu, jamais « activé » ni « désactivé ».
function Interrupteur({ on, onClick, label, disabled, pasSu, ...rest }) {
  if (pasSu) return <InterrupteurPasSu label={pasSu}/>;
  return <InterrupteurVRM element="bouton" on={!!on} onClick={onClick} label={label} disabled={disabled} className="vrm-switch" {...rest}/>;
}
// ⟦← App.jsx #42⟧
// ── LE PROGRAMME DU MODE STREAM (5 nov.) ────────────────────────────────────
// Ce qu'il cache quand il filme : des catégories à cocher, trois listes de mots
// (marques et mots · « les mots qui commencent par… » · « cacher toute l'annonce
// qui contient… ») et un APERÇU EN DIRECT sur des données d'exemple (jamais ses
// vrais pseudos dans une démonstration). Le programme est synchronisé ; la règle
// (src/modeStream.js) change dès le geste.
const STREAM_AIDE_LISTE = {
  marques: 'Le mot entier, majuscules ignorées.',
  prefixes: 'Chaque mot qui commence ainsi.',
  contient: 'La ligne entière (texte et photo) est cachée.',
};
const STREAM_EX_LISTE = { marques: 'Ex. une marque', prefixes: 'Ex. les 3 premières lettres', contient: 'Ex. un modèle' };
// (6 nov.) La photo d'EXEMPLE de l'aperçu : une chaussure dessinée, un « LOGO »
// inventé — jamais une vraie photo de ses annonces dans une démonstration.
const STREAM_PHOTO_EXEMPLE = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><rect width="120" height="90" fill="#e8ecf2"/><path d="M12 62c0-6 4-10 10-11l24-5c6-1 10-6 14-11l6-7c3-3 8-2 10 1l5 9c3 5 9 8 15 9l9 2c5 1 8 5 8 10v5H12z" fill="#1d1d1f"/><rect x="12" y="66" width="101" height="8" rx="4" fill="#fff" stroke="#1d1d1f" stroke-width="2"/><text x="44" y="60" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="12" fill="#fff">LOGO</text></svg>');
function ListeMotsStream({ id, titre, mots, onChange }) {
  const [saisie, setSaisie] = React.useState('');
  const ajouter = () => {
    const morceaux = saisie.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    if (!morceaux.length) return;
    onChange(nettoyerMots([...mots, ...morceaux]));
    setSaisie('');
  };
  return (
    <div className="vrm-stream-liste" data-stream-liste={id} data-stream-mots={mots.length}>
      <b style={{color:C.text}}>{titre}</b>
      <small style={{color:C.muted}}>{STREAM_AIDE_LISTE[id]}</small>
      {mots.length > 0 && <div className="vrm-stream-puces">
        {mots.map((m) => (
          <span key={m} className="vrm-stream-puce" data-stream-mot={m} style={{background:`${C.text}0d`,color:C.text}}>
            <span>{m}</span>
            <button type="button" aria-label={`Retirer ${m}`} onClick={() => onChange(mots.filter((x) => x !== m))} style={{color:C.muted}}>×</button>
          </span>
        ))}
      </div>}
      <form className="vrm-stream-ajout" onSubmit={(e) => { e.preventDefault(); ajouter(); }}>
        <input type="text" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder={STREAM_EX_LISTE[id]} aria-label={titre}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200}
          style={{background:C.bg,color:C.text,border:`1px solid ${C.border}`}}/>
        <Bouton type="submit" disabled={!saisie.trim()} title={saisie.trim() ? undefined : tr('r20.stream.ecris')} data-stream-ajouter={id}>Ajouter</Bouton>
      </form>
    </div>
  );
}
function ReglagesStream() {
  const on = useStream();
  const regles = useReglesStream();
  const [essai, setEssai] = React.useState('');
  const changer = (patch) => ecrireReglesStream({ ...regles, ...patch });
  // L'aperçu : données INVENTÉES (« ton_compte », « acheteur_exemple »), la règle du
  // programme affiché. Une ligne « annonce entière » se cache d'un bloc.
  const R = regleApercu(regles, { comptes_apercu: ['ton_compte'], acheteurs_apercu: ['acheteur_exemple'] });
  const marque = regles.marques[0] || 'Marque';
  // (6 nov.) Les photos de l'aperçu : la MÊME règle (`photoACacherSelon`). Sans
  // aucun mot programmé, l'aperçu prend « Marque » pour exemple (dit sous les photos).
  const sansMot = !regles.marques.length && !regles.prefixes.length && !regles.contient.length;
  const Rp = sansMot ? regleApercu({ ...regles, marques: ['Marque'] }, {}) : R;
  const motPhoto = regles.marques[0] || regles.contient[0] || (regles.prefixes[0] ? regles.prefixes[0] + 'ina' : 'Marque');
  // (11 nov., lot DJ2) L'exemple ne parle de basket que chez un vendeur de sneakers.
  const snEx = vendActuel() === 'sneakers';
  const photosEx = snEx ? [`${motPhoto} Air Max 90 · taille 42`, 'Autre article · taille 41'] : [`${motPhoto} article d’exemple`, 'Autre article'];
  const lignes = [
    snEx ? `${marque} Air Max 90 · taille 42 · 89,00\u00a0€` : `${marque} article d’exemple · 89,00\u00a0€`,
    snEx ? 'Vendue sur ton_compte à acheteur_exemple' : 'Vendu sur ton_compte à acheteur_exemple',
    '8 rue de l’Exemple, 00000 Ville-Test · 06 00 00 00 00',
    'IBAN FR76 3000 6000 0112 3456 7890 189',
    ...(regles.prefixes[0] ? [`${regles.prefixes[0]}ina Runner · 54,00\u00a0€`] : []),
    ...(regles.contient[0] ? [`${regles.contient[0]} édition limitée · 120,00\u00a0€`] : []),
    ...(essai.trim() ? [essai] : []),
  ];
  return (
    <div className="vrm-stream-reglages" data-stream-reglages="">
      <div className="vrm-set-ligne" data-stream-reglage={on ? 'on' : 'off'}>
        <IconeReglage name="stream"/>
        <span className="vrm-set-lib"><b style={{color:C.text}}>Mode stream</b><small style={{color:C.muted}}>{regles.bouton ? 'Sur cet appareil. Le bouton « Stream » en haut de l’écran fait la même chose.' : 'Sur cet appareil.'}</small></span>
        <Interrupteur on={on} label={tr('natif.plus.stream')} onClick={() => poserStream(!on)}/>
      </div>
      {/* (6 nov.) Julien : « pour le bouton stream tu peux faire une option qui
          n'apparaît que si on le sélectionne dans les paramètres ». Éteint par défaut ;
          synchronisé avec le programme. Sans lui, l'œil en haut cache les montants. */}
      <div className="vrm-set-ligne" data-stream-option="bouton" data-stream-bouton={regles.bouton ? '1' : '0'}>
        <span className="vrm-set-lib"><b style={{color:C.text}}>Afficher le bouton Stream</b><small style={{color:C.muted}}>{regles.bouton ? 'En haut de l’écran, à la place de l’œil des montants.' : 'Sinon, l’œil en haut de l’écran cache les montants.'}{on && !regles.bouton ? ' Le bouton reste affiché tant que le mode stream est allumé.' : ''}</small></span>
        <Interrupteur on={!!regles.bouton} label={tr('td.afficherBoutonStream')} onClick={() => changer({ bouton: !regles.bouton })}/>
      </div>
      <h3 className="vrm-stream-h" style={{color:C.muted}}>Ce qui est caché</h3>
      <div className="vrm-stream-cats">
        {STREAM_CATEGORIES.map(([k, lib]) => (
          <div key={k} className="vrm-set-ligne" data-stream-cat={k} data-stream-cache={regles[k] ? '1' : '0'}>
            <span className="vrm-set-lib"><b style={{color:C.text}}>{lib}</b></span>
            <Interrupteur on={!!regles[k]} label={lib} onClick={() => changer({ [k]: !regles[k] })}/>
          </div>
        ))}
      </div>
      <h3 className="vrm-stream-h" style={{color:C.muted}}>Tes mots</h3>
      {STREAM_LISTES.map(([k, lib]) => <ListeMotsStream key={k} id={k} titre={lib} mots={regles[k]} onChange={(l) => changer({ [k]: l })}/>)}
      {/* (6 nov.) Julien : « je veux que on puisse aussi flouter les photos en lien
          avec ce que on veut cacher ». La règle des photos est celle du texte
          (src/modeStream.js, `photoACacherSelon`). */}
      <h3 className="vrm-stream-h" style={{color:C.muted}}>Photos</h3>
      <div className="vrm-stream-cats">
        <div className="vrm-set-ligne" data-stream-option="photos" data-stream-cache={regles.photos ? '1' : '0'}>
          <span className="vrm-set-lib"><b style={{color:C.text}}>Flouter aussi les photos</b><small style={{color:C.muted}}>{tr('r20.stream.photos')}</small></span>
          <Interrupteur on={!!regles.photos} label={tr('td.flouterAussiPhotos')} onClick={() => changer({ photos: !regles.photos })}/>
        </div>
        <div className="vrm-set-ligne" data-stream-option="photosToutes" data-stream-cache={regles.photosToutes ? '1' : '0'}>
          <span className="vrm-set-lib"><b style={{color:C.text}}>Flouter toutes les photos</b><small style={{color:C.muted}}>{tr('r20.stream.toutes')}</small></span>
          <Interrupteur on={!!regles.photosToutes} label={tr('td.flouterToutesPhotos')} onClick={() => changer({ photosToutes: !regles.photosToutes })}/>
        </div>
      </div>
      <h3 className="vrm-stream-h" style={{color:C.muted}}>Aperçu</h3>
      <div className="vrm-stream-apercu" data-stream-apercu="" style={{background:C.bg,border:`1px solid ${C.border}`}}>
        {lignes.map((t, i) => {
          const entiere = ligneACacher(t, R);
          return <div key={i} className="vrm-stream-apercu-l" data-apercu-entiere={entiere ? '1' : '0'} style={{color:C.text}}>{entiere ? '•••' : masquerTexteStream(t, R)}</div>;
        })}
      </div>
      <div className="vrm-stream-photos-apercu" data-stream-libre="" data-stream-apercu-photos="">
        {photosEx.map((t) => {
          const floue = photoACacherSelon(t, Rp);
          return (
            <figure key={t} className="vrm-stream-apercu-photo" data-apercu-photo={floue ? 'floue' : 'nette'}>
              <span style={{border:`1px solid ${C.border}`}}><img src={STREAM_PHOTO_EXEMPLE} alt="" width={120} height={90}/></span>
              <figcaption style={{color:C.muted}}>{masquerTexteStream(t, Rp)}</figcaption>
            </figure>
          );
        })}
        <small style={{color:C.muted}}>{sansMot ? 'Exemple avec la marque « Marque ». ' : ''}{regles.photosToutes ? 'Toutes les photos sont floutées.' : regles.photos ? 'Photo inventée : floutée quand l’article a un de tes mots.' : 'Les photos ne sont pas floutées.'}</small>
      </div>
      <textarea className="vrm-stream-essai" value={essai} onChange={(e) => setEssai(e.target.value)} rows={2} placeholder={tr('td.essaieTexteIlS')} aria-label={tr('td.essayerTexte')}
        style={{background:C.bg,color:C.text,border:`1px solid ${C.border}`}}/>
    </div>
  );
}
// ⟦← App.jsx #43⟧
// (8 nov., « beauté ») L'APPARENCE : quatre choix en liste d'iOS (une coche sur le choisi).
// Le choix est le sien, jamais posé tout seul ; « Le soir » suit l'heure de l'appareil.
function ApparenceSetting({ valeur, onChoisir }) {
  // (21 nov., ux-reglages — Julien : « UN seul réglage du mode sombre ») « Apparence › Clair / Sombre / Comme l'iPhone »
  // (l'interrupteur « Mode sombre » n'est plus montré nulle part). « Le soir » n'est plus proposé ; un appareil qui l'a
  // choisi le garde et le voit coché (rien ne change tout seul). Une liste groupée native, une coche sur le choisi.
  const choix = ORDRE_APPARENCE.concat(valeur === 'soir' ? ['soir'] : []).filter((m) => APPARENCES.includes(m));
  return (<>
    <GroupeNatif attrs={{ 'data-apparence-choix': valeur || '' }}>
      {choix.map((m) => (
        <RangeeNatif key={m} titre={nomApparence(m)} sousTitre={phraseApparence(m)} fin={valeur === m ? 'coche' : undefined}
          attrs={{ 'data-apparence': m, 'data-apparence-coche': valeur === m ? '1' : '0' }} onClick={() => onChoisir && onChoisir(m)}/>
      ))}
    </GroupeNatif>
    {/* (24 nov., style-graphite) « Style » : dix styles à essayer (jetons seulement), « Actuel » = le défaut, inchangé. */}
    <StyleSetting/>
    {/* (19 nov.) Le réglage « Barre d'onglets » (cinq dessins de l'ancienne barre) est RETIRÉ : la barre native n'a qu'un dessin, il n'avait plus d'effet. */}
  </>);
}
// (24 nov., style-graphite — Julien : « essaye un peu de changer de style pour l'iPhone », dix styles à essayer DANS l'app)
// LE STYLE : une tuile d'aperçu par style (une rangée et un bouton, dessinés par les jetons de CE style : la tuile porte
// son propre `data-style`), un toucher l'applique tout de suite, « Actuel » revient au défaut. Rangé sur cet appareil.
function StyleSetting() {
  const [style, setStyle] = React.useState(styleLu);
  React.useEffect(() => { const f = (e) => setStyle(e.detail || ''); window.addEventListener('vrm-style', f); return () => window.removeEventListener('vrm-style', f); }, []);
  const ids = [''].concat(STYLES_CHOIX);
  return (
    <div className="g-styles-bloc" data-style-choix={style || 'actuel'}>
      <h3 className="n-groupe-titre" style={{ margin: '16px 0 4px' }}>{tr('v2.style.lib')}</h3>
      <p style={{ margin: '0 0 8px', font: 'var(--n-t-second)', color: 'var(--n-encre-2)' }}>{tr('v2.style.phrase')}</p>
      <div className="g-styles" role="radiogroup" aria-label={tr('v2.style.lib')}>
        {ids.map((id) => {
          const nom = tr('v2.style.' + (id || 'actuel')), choisi = style === id;
          return (
            <TuileRadioNatif key={id || 'actuel'} choisi={choisi} className="g-tuile" onChoisir={() => setStyle(choisirStyle(id))}
              attrs={{ 'data-style': id, 'data-style-tuile': id || 'actuel', 'aria-label': nom + ' — ' + tr('v2.style.' + (id || 'actuel') + '.desc'), title: tr('v2.style.' + (id || 'actuel') + '.desc') }}>
              <span className="g-tuile-rangee" aria-hidden="true"><span className="g-tuile-photo"/><span className="g-tuile-lignes"><span className="g-tuile-ligne"/><span className="g-tuile-ligne"/></span><span className="g-tuile-chip"/></span>
              <span className="g-tuile-plein" aria-hidden="true"/>
              <span className="g-tuile-nom"><span>{nom}</span>{choisi ? <span className="g-tuile-coche">✓</span> : null}</span>
            </TuileRadioNatif>
          );
        })}
      </div>
    </div>
  );
}
// (11 nov., lot traduction) LA LANGUE : la même liste d'iOS que l'Apparence. Chaque langue
// est écrite DANS sa langue (on la retrouve sans comprendre la langue courante) ; le choix
// est rangé dans `vrm_langue` (SYNC_KEYS : le même sur tous ses appareils), puis posé.
// Jamais choisi tout seul : sans choix, la langue du navigateur (parmi les cinq), sinon fr.
function LangueSetting() {
  const valeur = useLangue();
  const [enCours, setEnCours] = React.useState('');
  const choisir = (l) => { if (l === valeur) return; setEnCours(l); choisirLangue(l, save).then((ok) => { setEnCours(''); if (!ok) toast(tr('reglages.langue.rate'), 'error'); }); };
  return (
    <div className="vrm-apparence" role="radiogroup" aria-label={tr('reglages.langue.lib')} data-langue-choix={valeur}>
      {LANGUES.map((l) => (
        <button key={l} type="button" role="radio" lang={l} aria-checked={valeur === l} className={'vrm-apparence-ligne' + (valeur === l ? ' is-choisi' : '')}
          data-langue={l} disabled={!!enCours} onClick={() => choisir(l)}>
          <span className="vrm-langue-code" aria-hidden="true">{l.toUpperCase()}</span>
          <span className="vrm-apparence-txt"><b>{NOMS_LANGUES[l]}</b>{enCours === l ? <small>{tr('reglages.langue.chargement')}</small> : null}</span>
          <svg className="vrm-apparence-coche" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8"/></svg>
        </button>
      ))}
    </div>
  );
}
// (15 nov.) Paramètres → TAILLE DU TEXTE : quatre lignes (la coche iOS), chacune écrite À SA taille, et un aperçu.
// Le choix s'applique tout de suite (`applyZoom`) et reste sur CET appareil (`vrm_taille_texte`).
function TailleTexteSetting() {
  const [t, setT] = React.useState(lireTailleTexte);
  const appareil = (() => { try { return echelleTexte(); } catch (_) { return 1; } })();
  const choisir = (v) => { setT(ecrireTailleTexte(v)); applyZoom(readZoom()); };
  return (
    <div className="vrm-apparence vrm-taille-texte" role="radiogroup" aria-label={tr('reglages.tailleTexte.lib')} data-taille-texte-choix={t}>
      {TAILLES_TEXTE.map(({ id }) => (
        <button key={id} type="button" role="radio" aria-checked={t === id} className={'vrm-apparence-ligne' + (t === id ? ' is-choisi' : '')} data-taille-texte={id} onClick={() => choisir(id)}>
          <span className="vrm-taille-texte-aa" aria-hidden="true" style={{ fontSize: Math.round(15 * facteurTaille(id)) }}>Aa</span>
          <span className="vrm-apparence-txt"><b>{tr('reglages.tailleTexte.' + id)}</b></span>
          <svg className="vrm-apparence-coche" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8"/></svg>
        </button>
      ))}
      {appareil > 1 ? <p className="vrm-taille-texte-note" data-taille-texte-appareil={appareil}>{tr('reglages.tailleTexte.appareil')}</p> : null}
    </div>
  );
}
function ZoomSetting({ nu = false }) {
  const [z, setZ] = React.useState(readZoom);
  const [telephone, setTelephone] = React.useState(() => window.matchMedia(MQ_TELEPHONE).matches);
  React.useEffect(() => {
    const mq = window.matchMedia(MQ_TELEPHONE);
    const maj = () => setTelephone(mq.matches);
    mq.addEventListener('change', maj);
    return () => mq.removeEventListener('change', maj);
  }, []);
  const choisir = (v) => { setZ(v); try { localStorage.setItem(ZOOM_KEY, v); } catch (_) {} applyZoom(v); };
  const choix = telephone ? zooms().filter(([v]) => Number(v) >= 1) : zooms();
  const selection = telephone && Number(z) < 1 ? '1' : z;
  return (
    <div style={nu ? {} : {background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'13px 14px',marginBottom:8,boxShadow:C.shadow||'none'}}>
      {!nu && <div style={{fontSize:15,fontWeight:600,color:C.text}}>{tr('rp29.zoom.titre')}</div>}
      <div style={{fontSize:13,color:C.muted,marginTop:nu?0:3,lineHeight:1.45}}>
        {tr('rp29.zoom.appareil')}
      </div>
      <Segmente forme="pilules" label={tr('reglages.zoom.lib')} plein value={selection} onChange={choisir} style={{marginTop:11}}
        options={choix.map(([v, label]) => ({ v, l: label }))}/>
    </div>
  );
}

// Date de départ de l'import des emails Vinted. Rangée dans Supabase
// (ligne vrm_email_config) : le script Gmail la lit à chaque passage, donc
// changer la date ici prend effet à la synchro suivante, sans toucher au script.
// ⚠️ LE BLOC SE POSE UNE FOIS, EN HAUT (§7). Quatre panneaux qui disent la même
// chose sont quatre alertes pour une cause — et une alerte qu'on lit quatre fois
// est une alerte qu'on cesse de lire. Il NOMME les panneaux touchés : sans ça il
// ne saurait pas lesquels regarder sur un écran qui fait défiler.
function ReglagesPasLus() {
  const [, forcer] = useState(0);
  useEffect(() => {
    const f = () => forcer((n) => n + 1);
    _reglagesEcoute.add(f);
    return () => { _reglagesEcoute.delete(f); };
  }, []);
  // (25 déc., etats-erreur — audit F4/F5) Base injoignable (panne globale) : la carte « Données injoignables » dit déjà tout —
  // ce bloc nommerait une seconde fois une lecture ratée (la panne dite deux fois). Il ne sert QUE pour un échec PARTIEL (base
  // joignable, un réglage précis manquant). § « une phrase une fois ».
  const baseKO = useBaseKO();
  const noms = [..._reglagesRates.values()];
  if (baseKO || !noms.length) return null;
  // (29 déc., revue-parametres #42) Les phrases par tr() (pluriel), la liste jointe dans la langue (Intl.ListFormat).
  const liste = (() => { try { return new Intl.ListFormat(localeCourante(), { style: 'long', type: 'conjunction' }).format(noms); } catch (_) { return noms.join(', '); } })();
  return (
    <div style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'11px 13px',marginBottom:14}}>
      <div style={{fontSize:13,fontWeight:600,color:C.text}}>
        {tr('rp29.pasLus.titre', { n: noms.length })}
      </div>
      <div style={{fontSize:12,color:C.muted,marginTop:3,lineHeight:1.45}}>
        {tr('rp29.pasLus.avant', { liste })}<b>{tr('rp29.pasLus.gras')}</b>{tr('rp29.pasLus.apres')}
      </div>
    </div>
  );
}
// ⟦← App.jsx #44⟧
function EmailStartSetting({ nu = false }) {
  const [date, setDate] = useState('');
  const [base,setBase]=useState('');
  const [reprise,setReprise]=useState(false);
  const owner=AUTH.user?.id||null;
  const [status, setStatus] = useState('load'); // load | ok | saving | err | pasLu
  const HEADERS = sbAuth();

  useEffect(()=>{
    let actif=true;setStatus('load');
    (async()=>{
      const d=await lireReglage('vrm_email_config');
      if(!actif||(AUTH.user?.id||null)!==owner)return;
      if(d===null){setStatus('pasLu');return;}
      const actuelle=d.startDate||'',brouillon=brouillonsParametres.lire(owner,'email-import');
      setBase(actuelle);
      if(brouillon&&brouillon.valeur!==actuelle){setDate(brouillon.valeur);setReprise(true);setStatus('modifie');}
      else{setDate(actuelle);setStatus('ok');brouillonsParametres.effacer(owner,'email-import');}
    })().catch(()=>{if(actif&&(AUTH.user?.id||null)===owner)setStatus('pasLu');});
    return()=>{actif=false;};
  },[owner]);

  React.useEffect(()=>{
    if((AUTH.user?.id||null)!==owner)return;
    const modifie=['modifie','err','saving'].includes(status)&&date!==base;
    if(owner){if(modifie)brouillonsParametres.ecrire(owner,'email-import',{valeur:date,base});else if(['ok','modifie','err','saved'].includes(status))brouillonsParametres.effacer(owner,'email-import');}
    const prevenir=e=>{if(modifie){e.preventDefault();e.returnValue='';}};
    if(modifie)window.addEventListener('beforeunload',prevenir);
    return()=>window.removeEventListener('beforeunload',prevenir);
  },[date,base,status,owner]);
  const annuler=()=>{if((AUTH.user?.id||null)!==owner)return;setDate(base);setReprise(false);setStatus('ok');brouillonsParametres.effacer(owner,'email-import');};
  const saveDate = async (v) => {
    if (!dateImportValide(v) || status === 'pasLu' || status === 'saving') return;
    if((AUTH.user?.id||null)!==owner)return;
    setStatus('saving');
    if(!await askConfirm({title:'Modifier le début de l’import ?',desc:`Les prochains imports utiliseront la date du ${v.split('-').reverse().join('/')} comme début d’historique. Les données déjà présentes ne sont pas effacées par ce réglage.`,ok:'Enregistrer cette date',cancel:'Annuler'})){setStatus('modifie');return;}
    if((AUTH.user?.id||null)!==owner)return;
    try {
      const r=await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=${SB_CONFLICT}`, {
        method:'POST',headers:{...HEADERS,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},
        body:JSON.stringify([withOwner({id:'vrm_email_config',data:{startDate:v,updatedAt:new Date().toISOString()}})])
      });
      if(!r.ok) throw Error('refus de sauvegarde');
      if((AUTH.user?.id||null)!==owner)return;
      setBase(v);setReprise(false);brouillonsParametres.effacer(owner,'email-import');setStatus('saved');
    } catch (_) {setStatus('err');}
  };

  return (
    <div style={nu ? {} : {border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'12px 14px'}}>
      {!nu && <div style={{fontSize:13,fontWeight:600,color:C.text,marginBottom:4}}>{tr('rg17.imp.titre')}</div>}
      <PourquoiNatif>{tr('rg17.imp.d')}</PourquoiNatif>
      {/* (1er nov.) Ce qui est VRAI : le script collectif (BOITE_PARTAGEE) ne lit pas
          cette date — il reçoit pour tous les vendeurs ; sa date de départ est la
          propriété VRM_START_DATE du script. Réservé au propriétaire (Paramètres). */}
      <div data-import-collectif="" style={{fontSize:12,color:C.muted,margin:'-6px 0 12px',lineHeight:1.45}}>
        {tr('rg17.imp.collectif')}{' '}
        <Pourquoi>{tr('rg17.imp.collectifP')}<code>VRM_START_DATE</code>{tr('rg17.imp.collectifP2')}</Pourquoi>
      </div>
      {reprise&&<p role="status" className="vrm-settings-draft" style={{color:C.warn}}>Une modification non enregistrée a été reprise. En ligne : {base?base.split('-').reverse().join('/'):'non définie'} tant que tu ne valides pas.</p>}
      <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
        <span style={{fontSize:12,fontWeight:400,color:C.text}}>{tr('rg17.imp.aPartir')}</span>
        <input type="date" value={date} onChange={e=>{setDate(e.target.value);setStatus('modifie');}} disabled={status==='load'||status==='pasLu'||status==='saving'}
          style={{border:`1px solid ${C.border}`,borderRadius:12,padding:'6px 10px',fontSize:13,fontFamily:'inherit',background:C.bg,color:C.text,outline:'none',opacity:status==='pasLu'?0.45:1}}/>
        <span style={{fontSize:11,color:status==='err'?C.danger:C.muted}}>
          {status==='load'?tr('rg17.imp.chargement'):status==='saving'?tr('rg17.imp.enregistrement'):status==='err'?tr('rg17.imp.echec'):status==='pasLu'?'':status==='modifie'?tr('rg17.imp.modifie'):status==='saved'?tr('rg17.imp.enregistre'):date?tr('rg17.imp.actuelle'):tr('rg17.imp.aucune')}
        </span>
      </div>
      {(status==='modifie'||status==='err'||status==='saving') && <Bouton variante="primaire" disabled={!dateImportValide(date)||status==='saving'} onClick={()=>saveDate(date)} style={{marginTop:10}}>{status==='saving'?tr('rg17.imp.btnEnreg'):status==='err'?tr('rg17.imp.btnReessayer'):tr('rg17.imp.btnDate')}</Bouton>}
      {['modifie','err'].includes(status)&&<Bouton variante="discret" onClick={annuler} style={{margin:'10px 0 0 12px'}}>{tr('rg17.imp.annuler')}</Bouton>}
      {date&&!dateImportValide(date)&&<p role="alert" style={{color:C.warn,fontSize:12}}>{tr('rg17.imp.invalide')}</p>}
      {status==='pasLu' && <div style={{marginTop:9}}><span style={{display:'inline-block',fontSize:11,fontWeight:600,color:C.muted,background:C.bg,border:`1px solid ${C.border}`,borderRadius:999,padding:'2px 9px'}}>{REGLAGE_PAS_LU}</span></div>}
    </div>
  );
}

// Notifications push : ventes / bordereaux / argent reçu en temps réel, même
// app fermée. Nécessite l'app installée sur l'écran d'accueil (iPhone) et le
// pipeline email branché (api/email-inbound.js). Un abonnement par appareil.
// La clé vit dans src/vapid.js (une seule source, §11).
function PushSetting() {
  // (1er nov.) Les consignes Vercel/VAPID : au propriétaire de l'installation seul.
  const proprio = useEstProprietaire();
  const [state, setState] = useState('checking'); // checking | unsupported | off | on | busy
  useEffect(() => { poserPushIci(state); }, [state]);   // (31 déc.) ce que CE téléphone reçoit, dit partout pareil
  const [msg, setMsg] = useState(null);
  const [srv, setSrv] = useState(null);   // ce que le SERVEUR dit de lui-même
  // (5 nov.) « Installer VRM sur l'iPhone » : iPhone + Safari + pas installée + pas fermé (src/guideIphone.js).
  const [guideIphone, fermerGuideIphone] = useGuideIphone();
  const b64ToU8 = (s) => { const p='='.repeat((4-s.length%4)%4); const b=(s+p).replace(/-/g,'+').replace(/_/g,'/'); const r=atob(b); return Uint8Array.from([...r].map(c=>c.charCodeAt(0))); };

  // ⚠️ LE PIÈGE QUI A COUPÉ SES NOTIFICATIONS (et qui vient de MOI).
  // En sortant la clé privée VAPID du dépôt public (§5.53), la paire a été
  // RÉGÉNÉRÉE — donc la clé PUBLIQUE a changé elle aussi. Or un abonnement push
  // est scellé à la clé publique avec laquelle il a été créé : les abonnements
  // déjà posés sur ses appareils sont devenus inutilisables, le service de push
  // refuse l'envoi, et `getSubscription()` les rend quand même. L'écran
  // affichait donc « activé » pendant que plus rien n'arrivait.
  // ➡️ On COMPARE la clé de l'abonnement à la clé courante et on ré-abonne.
  const memeCle = (sub) => {
    try {
      const a = new Uint8Array(sub.options.applicationServerKey);
      const b = b64ToU8(VAPID_PUBLIC_KEY);
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    } catch (_) { return true; }  // clé illisible : on ne casse rien
  };

  useEffect(() => { (async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') { setState('unsupported'); return; }
    try {
      const reg = await avecDelai(navigator.serviceWorker.ready);   // (31 déc.) jamais un bouton gris sans fin
      let sub = await reg.pushManager.getSubscription();
      if (sub && !memeCle(sub)) {
        // Abonnement périmé : on le remplace tout seul, sans rien demander.
        try {
          await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'unsubscribe', endpoint: sub.endpoint }) }).catch(()=>{});
          await sub.unsubscribe();
          sub = Notification.permission === 'granted'
            ? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUBLIC_KEY) })
            : null;
          if (sub) setMsg(tr('l13.ps.renouvele'));
        } catch (_) { sub = null; }
      }
      const on = sub && Notification.permission === 'granted';
      setState(on ? 'on' : 'off');
      // Auto-réparation : si l'appareil se croit abonné, on renvoie son
      // abonnement au serveur (idempotent). Évite le cas « le téléphone est
      // abonné mais le serveur ne le connaît pas ».
      if (on) {
        fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'subscribe', sub: sub.toJSON() }) }).catch(()=>{});
      }
    } catch (_) { setState('off'); }
  })(); }, []);

  // Le serveur peut-il seulement envoyer ? (clé privée présente ou non)
  useEffect(() => { (async () => {
    try {
      const r = await fetch('/api/push?etat=1', { headers: enTeteSession() });
      const j = await r.json().catch(() => ({}));
      if (j && typeof j.pret === 'boolean') setSrv(j);
    } catch (_) {}
  })(); }, []);

  const enable = async () => {
    setState('busy'); setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('off'); setMsg(tr('l13.ps.permRefusee')); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUBLIC_KEY) });
      const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'subscribe', sub: sub.toJSON() }) });
      // ⚠️ « enregistrement serveur échoué » est du vocabulaire d'informaticien,
      //    et surtout ça ne dit pas quoi faire. La route explique maintenant en
      //    clair pourquoi (la base ne répond pas) et que rien n'est perdu : on
      //    affiche SA phrase quand elle est là.
      if (!r.ok) {
        const j = await r.json().catch(() => null);
        throw new Error((j && j.message) || tr('l13.ps.serveurKo'));
      }
      poserPushCoupe(false);
      setState('on'); setMsg(tr('l13.ps.active'));
      // (20 déc., Julien) Notifications acceptées ⇒ l'écran qui montre chacune, pour garder celles qu'il veut.
      ouvrirChoixNotifs('accueil');
    } catch (e) { setState('off'); setMsg((e && e.message) || String(e)); }
  };

  const disable = async () => {
    poserPushCoupe(true);   // (28 déc.) retenu : l'ouverture suivante ne réabonne plus
    setState('busy'); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'unsubscribe', endpoint: sub.endpoint }) }).catch(()=>{});
        await sub.unsubscribe();
      }
      setState('off'); setMsg(tr('l13.ps.coupees'));
    } catch (_) { setState('off'); }
  };

  const test = async () => {
    setMsg(null);
    try {
      const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'test' }) });
      const j = await r.json().catch(()=>({}));
      // ⚠️ On affiche la RAISON donnée par le serveur. « Aucun appareil n'a
      // reçu le test » ne dit pas si c'est l'appareil ou la clé du serveur qui
      // manque — et c'est justement la question quand plus rien n'arrive.
      setMsg(j.sent > 0
        ? tr('l13.ps.testEnvoye', { n: j.sent })
        : j.coupe === 'abonnement'
        ? tr('l13.ps.aboInactif')
        : (j.erreur === 'VAPID_PRIVATE_KEY absente'
            ? (proprio ? tr('l13.ps.poseCle') : tr('l13.ps.pasActivees'))
            : (j.total === 0 ? tr('l13.ps.aucunAbonne')
            // ⚠️ Un abonnement scellé sur une ANCIENNE clé publique est mort pour
            // toujours (mesuré : 403 côté Chrome, VapidPkHashMismatch côté Apple).
            // Le serveur vient de le purger ; il faut rouvrir l'app sur chaque
            // appareil pour qu'il se réabonne sur la clé courante. Sans ce
            // message, on lisait « 2 abonnés, 0 joint » sans savoir quoi faire.
               : j.perimes ? tr('l13.ps.perimes', { n: j.perimes })
                             : tr('l13.ps.zeroJoint', { n: j.total }))));
    } catch (e) { setMsg(tr('l13.ps.erreurTest', { e: String(e?.message || e) })); }
  };

  return (
    <div style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'12px 14px'}}>
      <div style={{fontSize:state==='off'?16:13,fontWeight:600,color:C.text,marginBottom:4}} data-push-ici={state}>{tr(state==='off' ? 'notifIci.rien' : state==='on' ? 'notifIci.ok' : 'l13.ps.titre')}</div>
      <div style={{fontSize:12,color:C.muted,marginBottom:10,lineHeight:1.4}}>
        {tr('l13.ps.sous')}
        {/* (5 nov.) Sur un iPhone dans Safari, le guide illustré le dit (une phrase, une fois — §7). */}
        {state==='unsupported' && !guideIphone && ' ' + tr('l13.ps.nonDispo')}
      </div>
      {guideIphone && <GuideIphone onFermer={fermerGuideIphone}/>}
      {/* ⚠️ « Je ne reçois plus rien » a DEUX causes qui font le même silence :
          aucun appareil abonné, ou le serveur sans sa clé. On les sépare ici,
          au lieu de laisser deviner. */}
      {srv && !srv.pret && (
        <div data-push-serveur="pas-pret" style={{display:'flex',gap:8,alignItems:'flex-start',padding:'9px 11px',borderRadius:12,border:`1px solid ${C.warn}55`,background:`${C.warn}12`,marginBottom:10}}>
          <Icon name="alert" size={16} style={{color:C.warn,flexShrink:0,marginTop:1}}/>
          <div style={{fontSize:12,color:C.text,lineHeight:1.45,minWidth:0}}>
            {proprio ? <><b>{tr('l13.ps.serveurSansCle')}</b>{tr('l13.ps.cleManque')}</>
              : <span data-push-vendeur=""><b>{tr('l13.ps.pasActiveesVrm')}</b> {tr('l13.ps.rienAFaire')}</span>}
            {/* ⚠️ UNE ALERTE QUI NE DIT PAS QUOI FAIRE NE SERT À RIEN. Julien n'est
                pas développeur : la marche à suivre doit être exacte, dans l'ordre,
                avec le nom du réglage à taper. */}
            {proprio && <details className="vrm-repli" style={{marginTop:7}}><summary>{tr('l13.ps.uneFois')}</summary>
              <div>{tr('l13.ps.etape1')} <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer" style={{color:C.accentTexte,fontWeight:600}}>{tr('l13.ps.lienVercel')}</a></div>
              <div>{tr('l13.ps.etape2')} <code style={{fontSize:11}}>{'VAPID_PRIVATE_KEY'}</code> {tr('l13.ps.etape2b')}</div>
              <div>{tr('l13.ps.etape3')}</div>
              <div style={{marginTop:4,color:C.muted}}>{tr('l13.ps.jamaisCode')}</div>
            </details>}
          </div>
        </div>
      )}
      {srv && srv.pret && (
        <div style={{fontSize:12,color:C.muted,marginBottom:10}}>
          {/* (1er nov.) Sans nombre lu, la ligne disait « · appareil abonné » — lu comme
              « CET appareil est abonné », juste au-dessus d'« Activer sur cet appareil ».
              Le nombre est celui de TOUS ses appareils : on le dit. */}
          {tr('l13.ps.serveurPret')}{Number.isFinite(Number(srv.devices)) && srv.devices !== null && srv.devices !== undefined
            ? <> · <b data-push-appareils={Number(srv.devices)} style={{color:C.text}}>{Number(srv.devices)}</b> {tr('l13.ps.appareilsAbonnes', { n: Number(srv.devices) })}</> : null}.
        </div>
      )}
      {state!=='unsupported' && (
        <div className="vrm-b-rangee" style={{justifyContent:'flex-start'}}>
          {state!=='on' ? (
            <Bouton variante="primaire" icone="bell2" onClick={enable} disabled={state==='busy'||state==='checking'}>
              {state==='busy'?'…':tr('l13.ps.activer')}
            </Bouton>
          ) : (<>
            <Bouton variante="secondaire" onClick={test}>{tr('l13.ps.essai')}</Bouton>
            <Bouton variante="discret" onClick={disable}>{tr('l13.ps.desactiver')}</Bouton>
          </>)}
        </div>
      )}
      {msg && <div style={{fontSize:12,color:C.muted,marginTop:8,lineHeight:1.4}}>{msg}</div>}
    </div>
  );
}

// ── ÉCRAN QUI TOMBE ≠ APPLICATION QUI TOMBE ───────────────────────────────────
// ⚠️ Sans garde-fou, UNE erreur de rendu dans un seul écran vide la page
// entière : écran blanc, barre du bas comprise (§19 : un useMemo lu trop tôt ;
// §26 : une variable jamais déclarée). L'ancien `EcranGardeFou` (un seul, autour
// de toute la zone des écrans) est remplacé le 6 nov. par `GardeEcran`
// (src/composants/GardeEcran.jsx) : un par écran, un par feuille plein écran,
// et celui de la coque — même message, même notation dans le journal.

// ── SÉCURITÉ DES DONNÉES : L'ÉTAT RÉEL, MESURÉ ────────────────────────────────
// Trois verrous doivent être en place pour que « chacun ses données » soit vrai.
// Ils étaient décrits dans la documentation, donc invérifiables depuis l'app —
// et un verrou qu'on croit posé est pire qu'un verrou absent. Chacun est
// SONDÉ pour de bon, et chaque ligne dit quoi faire s'il manque.
function SecuriteSetting() {
  // (1er nov.) Les consignes Vercel/Supabase de ce panneau : au propriétaire seul.
  const proprio = useEstProprietaire();
  const [st, setSt] = useState(null);
  const [ext, setExt] = useState(undefined);   // undefined = pas encore demandé
  const [copie, setCopie] = useState('');
  const [srv, setSrv] = useState(null);   // état des routes serveur (clé de service, propriétaire)
  // ⚠️ UN SONDAGE RATÉ RESTE `null` — il ne devient pas un diagnostic. `{}`
  //    rendait `srv !== null`, donc « clé de service manquante » alors qu'on
  //    n'avait rien mesuré (route injoignable, 404, réponse HTML d'un 522).
  //    Seul `ok:true` est une mesure.
  useEffect(() => { fetch('/api/sante').then(r=>r.json()).then(j=>setSrv(j && j.ok === true ? j : null)).catch(()=>setSrv(null)); }, []);
  useEffect(() => { (async () => {
    const out = { colonne: null, lisibleSansCompte: null, ecritureSansCompte: null, jetonsLisibles: null, mailAuto: null };
    // 1. La colonne `owner` existe-t-elle ? SEUL un 400 « column does not
    //    exist » répond NON. ⚠️ `out.colonne = res.ok` faisait répondre non à
    //    TOUT échec : le 10 septembre, base injoignable (522), ce panneau
    //    affichait « Propriétaire des lignes · colonne absente » et le bouton
    //    « Copier la migration SQL » — un diagnostic et son remède sur une
    //    mesure qui n'avait pas eu lieu. « Pas su » ne vaut pas « non ».
    // (29 déc., revue-parametres #46) Les sondes partent ENSEMBLE, chacune bornée à 8 s (`delai`) : une sonde qui pend ne retient
    // plus les autres (ni l'état de l'extension, demandé à part). Une sonde coupée reste « pas su ».
    const delai = () => signalDelai(8000);   // (31 déc., audit-safari) src/compatSafari.js : `AbortSignal.timeout` manque à Safari < 16
    const sondeJetons = (async () => {
      // 2 ter (voir plus bas) — lancée tout de suite.
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/vinted_accounts?select=id&limit=1`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }, signal: delai() });
        // ⚠️ (29 déc., contre-revue) LA règle de `sondeLectureSansCompte` (§11, une seule règle) : 200 + `[]` = RLS actif sans
        // règle pour l'anonyme ⇒ FERMÉE (c'est la réponse normale d'une base protégée : la rendre « pas su » laissait le verdict
        // gris à jamais) ; des lignes lues ⇒ ouverte ; 401/403 ⇒ fermée ; le reste (réseau, HTML d'un 522) ⇒ pas su.
        if (!r.ok) return (r.status === 401 || r.status === 403) ? false : null;
        const j = await r.json();
        return Array.isArray(j) ? j.length > 0 : null;
      } catch (_) { return null; }
    })();
    const sondeMail = (async () => {
      try { const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY }, signal: delai() }); if (r.ok) { const j = await r.json(); return !!j.mailer_autoconfirm; } } catch (_) {}
      return null;
    })();
    const sondeLecture = Promise.resolve().then(() => sondeLectureSansCompte()).catch(() => null);
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?select=owner&limit=1`, { headers: sbAuth(), signal: delai() });
      out.colonne = r.ok ? true : (r.status === 400 ? false : null);
    }
    catch (_) { out.colonne = null; }
    // 2. ⚠️ LE PIÈGE : la colonne peut exister sans que RLS soit actif. On teste
    //    donc ce qui compte vraiment — une lecture avec la clé PUBLIQUE seule
    //    ramène-t-elle encore des lignes ? Si oui, tout le monde lit tout.
    // §11 : la règle vit dans `sondeLectureSansCompte`, la porte d'entrée lit
    // la MÊME. Elle rend trois états, dont `null` = pas su — c'était le feu
    // vert menteur du 11 septembre (`: false` sur tout échec).
    out.lisibleSansCompte = await sondeLecture;
    // 2 bis. ⚠️⚠️ ET LIRE N'EST PAS LE PIRE — MESURÉ LE 15 SEPTEMBRE.
    //    La clé publique peut aussi ÉCRIRE : un `POST` sur `app_data` avec elle
    //    seule répond **201**. Lire, c'est regarder ; écrire, c'est remplacer
    //    ses numéros de rangement, ses bordereaux, ses comptes — et effacer.
    //    Le panneau ne disait que la lecture : il décrivait donc le moindre des
    //    deux risques sur l'écran qui sert à décider si ses données sont
    //    protégées.
    //    ⚠️ ON NE SONDE PAS EN ÉCRIVANT (§2.3 : aucune ligne de test dans la
    //    base de production).
    //    ⚠️⚠️ L'ANCIENNE SONDE (un `PATCH` sur un identifiant inexistant) NE
    //    POUVAIT PAS DIRE « FERMÉ » : mesuré le 2 octobre, base fermée, RLS
    //    filtre EN SILENCE et répond 200 + `[]` — exactement comme une base
    //    ouverte. Le panneau aurait annoncé « tout écrire et effacer » sur une
    //    base verrouillée.
    //    ⇒ On envoie DEUX FOIS la même ligne en un seul envoi. Base ouverte : la
    //    première passe, la seconde heurte la clé → 409 et Postgres annule TOUT
    //    l'envoi (rien n'est écrit). Base fermée : la règle refuse dès la
    //    première → 401/403. Vérifié dans la base : 23505 / 42501, 0 ligne.
    // (11 nov., états vides) Base injoignable (la lecture du 1 n'a pas répondu) ⇒ aucun envoi : rien ne
    // part vers une base qui ne répond pas, la sonde reste « pas su » (jamais un diagnostic).
    if (out.colonne === null) out.ecritureSansCompte = null;
    else try {
      const sonde = { id: '__sonde_droits_ecriture__', data: {} };
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify([sonde, sonde]), signal: delai(),
      });
      out.ecritureSansCompte = r.status === 409 ? true : ((r.status === 401 || r.status === 403) ? false : null);
    } catch (_) { out.ecritureSansCompte = null; }
    // 2 ter. ⚠️⚠️ LE PIRE DE TOUS, ET AUCUNE SONDE NE LE REGARDAIT : la table
    //    `vinted_accounts` porte les JETONS de ses neuf comptes
    //    (`access_token`, `refresh_token`, `csrf_token`), et la clé publique la
    //    lit — mesuré, elle répond 200. Qui les a n'a pas besoin de son mot de
    //    passe : il EST lui sur Vinted. Les trois autres sondes parlaient de
    //    `app_data` uniquement.
    out.jetonsLisibles = await sondeJetons;
    // 3. Création de compte : faut-il un email de confirmation ? (le serveur de
    //    test Supabase n'en envoie que quelques-uns par heure)
    out.mailAuto = await sondeMail;
    setSt(out);
  })(); }, []);
  useEffect(() => { let mort = false; Promise.resolve().then(() => vmrAuthEtat()).then((e) => { if (!mort) setExt(e); }, () => { if (!mort) setExt(null); }); return () => { mort = true; }; }, []);
  const copier = async (txt, quoi) => {
    try { await navigator.clipboard.writeText(txt); setCopie(quoi); setTimeout(()=>setCopie(''), 2200); } catch (_) {}
  };
  // Ce qu'on écrit quand la sonde n'a pas répondu : jamais un diagnostic.
  const PAS_SU = tr('rg17.sec.pasSu');
  // Un état « OK » s'écrit à l'encre, sans couleur (§7) : INV_STATUS.online.color est le vert
  // #0F8A6A de l'ancienne palette menthe (banc formes-communes, 22 oct.).
  const Ligne = ({ t, ok, etat, d, action }) => (
    <div style={{display:'flex',alignItems:'flex-start',gap:10,padding:'9px 0',borderTop:`1px solid ${C.border}`}}>
      <span style={{flexShrink:0,marginTop:2,display:'inline-flex',color: ok == null ? C.muted : ok ? C.text : C.warn}}>
        <Icon name={ok == null ? 'clock' : ok ? 'check' : 'alert'} size={14}/>
      </span>
      <div style={{minWidth:0,flex:'1 1 140px'}}>
        <div style={{fontSize:13,fontWeight:600,color:C.text}}>{t} <span style={{fontWeight:400,color: ok == null ? C.muted : ok ? C.text : C.warn}}>· {etat}</span></div>
        <div style={{fontSize:12,color:C.muted,lineHeight:1.45,marginTop:2}}>{d}</div>
        {action}
      </div>
    </div>
  );
  const s = st || {};
  // ⚠️ LE VERDICT PORTE SUR LES QUATRE, pas sur la lecture seule : une base
  // qu'on peut encore ÉCRIRE, ou dont les jetons Vinted se lisent, n'est pas
  // cloisonnée — même si `app_data` finissait par se fermer en lecture.
  const proteges = s.colonne === true && s.lisibleSansCompte === false
    && s.ecritureSansCompte === false && s.jetonsLisibles === false;
  // « Je ne sais pas » n'est ni « cloisonnées » ni « partagées ».
  const sondeInconnue = s.colonne == null || s.lisibleSansCompte == null
    || s.ecritureSansCompte == null || s.jetonsLisibles == null;
  return (<>
    <div style={{border:`1px solid ${proteges || sondeInconnue ? C.border : C.warn + '66'}`,background:C.card,borderRadius:12,padding:'12px 14px'}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:2}}>
        {/* Le titre du sous-écran (téléphone) le dit déjà : caché là par CSS (§7) ;
            le verdict à côté reste. Sur ordinateur, c'est le seul titre du panneau. */}
        <div className="vrm-titre-panneau" style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('rg17.sec.titre')}</div>
        <span data-sec-verdict="" style={{fontSize:12,fontWeight:600,color:sondeInconnue?C.muted:proteges?C.text:C.warn,background:(sondeInconnue?C.muted:proteges?C.text:C.warn)+'18',borderRadius:12,padding:'1px 8px'}}>
          {st === null ? tr('rg17.sec.verif') : sondeInconnue ? tr('rg17.sec.pasVerifie') : proteges ? tr('rg17.sec.cloisonnees') : tr('rg17.sec.partagees')}
        </span>
      </div>
      <div style={{fontSize:12,color:C.muted,marginBottom:4,lineHeight:1.45}}>
        {tr('rg17.sec.direct')}
      </div>
      <Ligne t={tr('rg17.sec.prop')} ok={s.colonne}
        etat={s.colonne == null ? tr('rg17.sec.pasVerifie') : s.colonne ? tr('rg17.sec.colPresente') : tr('rg17.sec.colAbsente')}
        d={s.colonne == null ? PAS_SU : s.colonne ? tr('rg17.sec.colOui')
          : tr('rg17.sec.colNon')}
        action={s.colonne === false && (
          <Bouton variante="secondaire" icone={copie==='sql' ? undefined : 'doc'} className="vrm-b-petit" onClick={()=>copier(MIGRATION_SQL, 'sql')} style={{marginTop:7}}>
            {copie==='sql' ? tr('rg17.sec.copie') : tr('rg17.sec.copierSql')}
          </Bouton>)}/>
      {/* ⚠️ UNE CAUSE, UNE LIGNE (§7). Lire, écrire et les jetons Vinted, c'est
          le MÊME verrou manquant (RLS) : trois lignes d'alerte pour un seul
          geste se liraient comme trois problèmes. Mais les trois faits sont
          DIFFÉRENTS — écrire, c'est remplacer et effacer ; les jetons, c'est
          être lui sur Vinted — donc la ligne les dit tous les trois, mesurés.
          ⚠️ Et chacun garde ses trois états : une sonde qui n'a pas répondu ne
          doit ni accuser ni rassurer. */}
      {(() => {
        const su = [s.lisibleSansCompte, s.ecritureSansCompte, s.jetonsLisibles];
        const inconnu = su.some((v) => v == null);
        const ouverts = [
          s.lisibleSansCompte === true ? tr('rg17.sec.toutLire') : null,
          s.ecritureSansCompte === true ? tr('rg17.sec.toutEcrire') : null,
          s.jetonsLisibles === true ? tr('rg17.sec.jetons') : null,
        ].filter(Boolean);
        // Ce qui n'a pas pu être mesuré est nommé, jamais compté comme fermé.
        const pasSus = [
          s.lisibleSansCompte == null ? tr('rg17.sec.laLecture') : null,
          s.ecritureSansCompte == null ? tr('rg17.sec.lEcriture') : null,
          s.jetonsLisibles == null ? tr('rg17.sec.lesJetons') : null,
        ].filter(Boolean);
        return (
          <Ligne t={tr('rg17.sec.acces')}
            ok={inconnu ? null : ouverts.length === 0}
            etat={inconnu ? tr('rg17.sec.pasVerifie') : ouverts.length === 0 ? tr('rg17.sec.ferme') : ouverts.length === 3 ? tr('rg17.sec.toutOuvert') : tr('rg17.sec.partiel')}
            d={inconnu
              ? `${PAS_SU} (${pasSus.join(' · ')})`
              : ouverts.length === 0
                ? tr('rg17.sec.fermeD')
                : <>{tr('rg17.sec.ouvertA')}<b>{tr('rg17.sec.ouvertB')}</b>{tr('rg17.sec.ouvertC')}<b>{ouverts.join(', ')}</b>.{tr('rg17.sec.ouvertD')}{s.jetonsLisibles === true ? <>{tr('rg17.sec.ouvertE')}</> : null} {tr(proprio ? 'rp29.sec.geste' : 'rp29.sec.gesteAutre')}</>}
            action={!inconnu && ouverts.length > 0 && proprio ? (
              <Bouton variante="secondaire" icone={copie==='sql-rls' ? undefined : 'doc'} className="vrm-b-petit" data-copier-rls="" onClick={()=>copier(MIGRATION_SQL, 'sql-rls')} style={{marginTop:7}}>
                {copie==='sql-rls' ? tr('rg17.sec.copie') : tr('rg17.sec.copierSql')}
              </Bouton>) : null}/>
        );
      })()}
      {/* ⚠️ (29 déc., revue-parametres #9) La confirmation d'e-mail EXIGÉE est la décision attendue (CLAUDE.md §9 : « confirmation
          d'email obligatoire ») : c'est elle qui a la coche ; une création immédiate est l'alerte, avec le geste à faire. */}
      <Ligne t={tr('rg17.sec.creation')} ok={s.mailAuto == null ? null : s.mailAuto === false}
        etat={s.mailAuto == null ? tr('rg17.sec.pasVerifie') : s.mailAuto ? tr('rg17.sec.immediate') : tr('rg17.sec.mailExige')}
        d={s.mailAuto == null ? PAS_SU : s.mailAuto ? tr('rp29.sec.creationAuto')
          : tr('rg17.sec.creationNon')}/>
      {/* ⚠️ LA MOITIÉ SERVEUR DU CLOISONNEMENT. Les emails, les rappels
          d'expédition et les notifications sont écrits par des routes qui
          tournent SANS vendeur connecté : sans clé de service elles ne
          pourront plus rien écrire dès que RLS est actif, et sans propriétaire
          leurs lignes n'appartiendront à personne (email reçu la nuit =
          silencieusement perdu). C'est le vrai blocage à lever AVANT la
          migration, et il ne se voit nulle part ailleurs. */}
      <Ligne t={tr('rg17.sec.routes')} ok={srv === null ? null : !!(srv.serviceKey && srv.owner)}
        etat={srv == null ? tr('rg17.sec.pasVerifie') : srv.serviceKey && srv.owner ? tr('rg17.sec.pretes') : srv.serviceKey ? tr('rg17.sec.propManque') : tr('rg17.sec.cleManque')}
        d={srv == null ? PAS_SU : srv.serviceKey && srv.owner
          ? tr('rg17.sec.routesOui')
          : !proprio ? tr('rg17.sec.routesPasProprio')
          : tr('rg17.sec.routesNon')}/>
      <Ligne t={tr('rg17.sec.ext')} ok={ext === undefined ? null : !!(ext && ext.connecte)}
        etat={ext === undefined ? '…' : !ext ? tr('rg17.sec.extAbsente') : ext.connecte ? (ext.email || tr('rg17.sec.connectee')) : tr('rg17.sec.pasConnectee')}
        d={!ext ? tr('rg17.sec.extTel')
          : ext.connecte ? tr('rg17.sec.extOui')
          : tr('rg17.sec.extNon', { nav: NAV.dansNu })}/>
      {/* (15 nov., lot argent-plus) « Télécharger toutes mes données » : un zip fait ICI, depuis SES lignes (src/SauvegardeDonnees.jsx). */}
      <SauvegardeDonnees Bouton={Bouton} lireTout={lireTout} lirePdf={lecteurPdfBordereau({ fetcher: (u, o) => fetch(u, o), url: SUPABASE_URL, auth: () => sbAuth(), owner: (AUTH.user && AUTH.user.id) || '' })} owner={(AUTH.user && AUTH.user.id) || ''} sources={sourcesExportDonnees}
        telecharger={telechargerFichier} nomCompte={(uid) => { try { return (load('vinted_account_labels', {}) || {})[uid] || uid; } catch (_) { return uid; } }}/>
      {/* (6 nov., v36) Les temps réels des vendeurs, anonymes et agrégés (src/composants/MesuresTerrain.jsx) :
          au propriétaire de l'installation seulement (la route refuse les autres). */}
      {proprio ? <MesuresTerrain entetes={enTeteSession} Bouton={Bouton} PanneEl={EtatPanne} nomEcran={nomEcranVeille}/> : null}
      {/* (8 nov.) Les alertes de plantage groupées (src/composants/PlantagesTerrain.jsx) : propriétaire seul. */}
      {proprio ? <PlantagesTerrain entetes={enTeteSession} PanneEl={EtatPanne}/> : null}
    </div>
    {/* (11 déc., lot coherence-donnees) La liste de la garde de cohérence, sous le même panneau (src/coherence/). */}
    <CoherencePanneau/>
    </>
  );
}
// ⟦← App.jsx #45⟧
// La forme acceptée pour une adresse de réception (saisie à la main OU
// suggérée) : une seule règle.
const ADRESSE_RECEPTION_OK = /^[^@\s]+@[^@\s.]+\.[^@\s]+$/;

// ── LES ADRESSES OÙ ARRIVENT DÉJÀ TES EMAILS ─────────────────────────────────
// Mesuré le 6 octobre (lecture seule, sa vraie base) : parmi les lignes
// `email_*`, SEULES `email_inconnu_*` gardent l'adresse de destination — le
// champ `to` (l'en-tête « À », 1 053 lignes sur 1 053, 17 formes, dont
// « Hide My Email <…@icloud.com> »). C'est l'un des champs que lit la règle
// d'arrivée (`adressesDeLivraison`) : la déclarer suffit à ce que les emails
// suivants lui reviennent. Une IDENTITÉ — l'adresse où ses propres emails sont
// arrivés —, jamais une ressemblance.
// ⚠️ SES lignes seulement (session, RLS) : jamais les adresses du tas mis de
//    côté, qui peuvent être celles d'un autre vendeur.
// ⚠️ Des suggestions, pas un total : les 1 000 plus récentes suffisent (§4.5
//    vaut pour un total ; aucun n'est affiché ici). Scalaire `meta->>to` : la
//    ligne porte jusqu'à 200 Ko d'email brut, jamais rapatrié (§4.4).
// Rend un tableau `{ adresse, n, dernier }` (le plus fréquent d'abord), ou
// `null` si la lecture a échoué — rien n'est alors suggéré, rien n'est affirmé.
async function lireAdressesVues() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.email_inconnu_*&select=to:meta->>to,quand:meta->>receivedAt&order=meta->>receivedAt.desc&limit=1000`, { headers: sbAuth() });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    const vues = {};
    for (const x of j) {
      for (const brut of String((x && x.to) || '').split(/[,;]/)) {
        const a = normAdresse(brut);
        if (!a || !ADRESSE_RECEPTION_OK.test(a)) continue;
        const v = vues[a] || (vues[a] = { adresse: a, n: 0, dernier: '' });
        v.n++;
        if (String((x && x.quand) || '') > v.dernier) v.dernier = String(x.quand || '');
      }
    }
    return Object.values(vues).sort((a, b) => b.n - a.n || (a.dernier < b.dernier ? 1 : -1));
  } catch (_) { return null; }
}
// ── LES ADRESSES PROUVÉES (22 octobre) ────────────────────────────────────────
// Une adresse déclarée ne suffit plus (base cloisonnée) : VRM envoie un lien À
// CETTE adresse, et c'est le clic, depuis la session du vendeur, qui la prouve
// (api/_lib/preuve-adresse.js). Le SERVEUR décide l'état de chaque adresse ;
// l'écran l'écrit tel quel (§11). Trois états de lecture : `undefined` en cours ·
// `null` pas su · objet lu `{ cloisonnee, installation, adresses, collecteur }`.
async function lirePreuvesAdresses() {
  try {
    const r = await fetch('/api/email-rattacher?mode=preuves', { headers: { ...enTeteSession() }, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok && j.adresses && typeof j.adresses === 'object' ? j : null;
  } catch (_) { return null; }
}
// Demande un lien pour UNE adresse. Rend `{ etat, message }` (etat `null` = pas su).
// `essai` (1er nov.) : un relais Apple, sur SA demande — le lien part quand même.
async function demanderPreuveAdresse(adresse, essai) {
  try {
    const r = await fetch('/api/email-rattacher?mode=preuve-demander', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify(essai === true ? { adresse, essai: true } : { adresse }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.ok) return { etat: j.etat, via: j.via || null, message: '' };
    if (r.status === 422) return { etat: 'impossible', message: messagePreuve(j) };
    if (r.status === 429 || r.status === 409) return { etat: 'refus', message: messagePreuve(j) };
    return { etat: null, message: messagePreuve(j) || tr('adr.m.serveur') };
  } catch (_) { return { etat: null, message: tr('adr.m.reseau') }; }
}
// (29 déc., revue e-mails #24) La phrase d'un refus est rédigée ICI, dans la langue de l'app, d'après la RAISON que le serveur
// rend (jamais son texte français) ; une raison inconnue retombe sur le texte du serveur.
const RAISONS_PREUVE = ['adresse-vrm', 'non-cloisonnee', 'pas-declaree', 'relais-apple', 'trop-tot', 'trop-envois', 'trop-adresses', 'trop-demandes', 'change', 'perime', 'inconnu'];
function messagePreuve(j) {
  const r = j && typeof j.raison === 'string' ? j.raison : '';
  return RAISONS_PREUVE.includes(r) ? tr('adr.m.' + r) : ((j && j.message) || '');
}
// Ce qu'une ligne d'adresse dit de son état : le mot, s'il faut agir, et le geste.
// Une cause, une phrase (§7) : l'explication générale vit UNE fois au-dessus.
// (29 déc., revue e-mails #5) Les mots et les gestes par tr() (`adr.etat.*`, `adr.geste.*`), lus à l'affichage ; `g` = le geste
// (son identité, jamais son mot : « Renvoyer » se reconnaît à `g === 'renvoyer'`).
const ligneP = (k, alerte, g) => ({ get t() { return tr('adr.etat.' + k); }, alerte, g, get geste() { return g ? tr('adr.geste.' + g) : ''; } });
const PREUVE_LIGNE = {
  prouvee: ligneP('prouvee', false, ''),
  transition: ligneP('transition', false, 'confirmer'),
  envoi: ligneP('envoi', false, ''),
  envoyee: ligneP('envoyee', false, 'renvoyer'),
  perimee: ligneP('perimee', true, 'renvoyer'),
  // (22 oct., revue) La boîte VRM n'a pas réussi à l'envoyer (3 essais) : la
  // demande sort de sa file — « Renvoyer » repart d'une demande neuve.
  echec: ligneP('echec', true, 'renvoyer'),
  aucune: ligneP('aucune', true, 'confirmer'),
  // (1er nov.) Plus de quarantaine silencieuse : la ligne dit que ses emails sont
  // mis de côté, l'aide dessous dit pourquoi et le geste sûr, et « Essayer quand
  // même » envoie le lien (si Apple le laisse passer, l'adresse est prouvée).
  impossible: ligneP('impossible', true, 'essayer'),
};
// ⟦← App.jsx #46⟧
// (`estRelaisApple`, déclarée plus haut, sert aussi ici — une règle, §11.)
function EmailsSetting({onComptes}) {
  // ⚠️ `undefined` = en cours · `null` = la base n'a pas répondu · objet = lu.
  //    Sans ce troisième état, une lecture ratée affichait « Aucune adresse
  //    déclarée » — une AFFIRMATION sur l'attribution de ses emails, faite sur
  //    une mesure qui n'a pas eu lieu.
  const [reg, setReg] = useState(undefined);     // { adresse: {owner,label} }
  // Même trois états : `undefined` en cours · `null` pas su · objet lu (la
  // réponse de la route : `installation` pour le seul propriétaire ; `emails` est
  // toujours vide depuis le 20 déc. — « C'est à moi » n'existe plus).
  const misDeCote = useMisDeCote();
  const quarantaine = misDeCote ? misDeCote.emails : misDeCote;
  // Les adresses où arrivent déjà SES emails (suggestions) : `null` = pas lu.
  const [vues, setVues] = useState(null);
  const [busy, setBusy] = useState('');
  const [versionReception,setVersionReception]=useState(0);
  const [rubriqueEmail,setRubriqueEmail]=useState(()=>DEMANDE_ADRESSES.on?(DEMANDE_ADRESSES.vers||'adresses'):'reception');
  const [journalFiltre,setJournalFiltre]=useState(()=>DEMANDE_ADRESSES.vers==='journal'?DEMANDE_ADRESSES.filtre:'');
  // (2 nov.) L'Aperçu ouvre le journal sur un état OU un type (« 2 bordereaux ajoutés à Colis » → les bordereaux).
  const [journalType,setJournalType]=useState('');
  const ouvrirJournal=(etat,type)=>{setJournalFiltre(etat||'');setJournalType(type||'');setRubriqueEmail('journal');requestAnimationFrame(()=>{try{racine.current&&racine.current.scrollIntoView({block:'start',behavior:'smooth'});}catch(_){}});};
  // Les reçus d'achat qu'il a déliés (« Ce n'est pas ça ») — réversible, rien n'est supprimé.
  const [recusDelies,setRecusDelies]=useStateCle('vrm_recus_delies', ()=>load('vrm_recus_delies',{})||{});
  useEffect(()=>{const relire=()=>setRecusDelies(load('vrm_recus_delies',{})||{});const off=onCloudReady(relire);const f=e=>{if(e&&e.detail&&e.detail.k==='vrm_recus_delies')relire();};window.addEventListener('vrm:save',f);return()=>{off();window.removeEventListener('vrm:save',f);};},[]);
  const delierRecu=(id,tx)=>{const n={...recusDelies,[id]:{tx:String(tx||''),at:new Date().toISOString()}};setRecusDelies(n);save('vrm_recus_delies',n);};
  const relierRecu=(id)=>{const n={...recusDelies};delete n[id];setRecusDelies(n);save('vrm_recus_delies',n);};
  const espaceId=React.useId();
  const [adresseGuide,setAdresseGuide]=useState(''),[guideOuvert,setGuideOuvert]=useState(false);
  const configurerAdresse=adr=>{setAdresseGuide(adr);setGuideOuvert(true);requestAnimationFrame(()=>racine.current?.querySelector('.vrm-reception-parcours')?.scrollIntoView({block:'start',behavior:'smooth'}));};
  useEffect(()=>{const ouvrir=()=>{const v=DEMANDE_ADRESSES.vers;setRubriqueEmail(v||'adresses');if(v==='journal')setJournalFiltre(DEMANDE_ADRESSES.filtre||'');};window.addEventListener('vrm:ouvrir-adresses',ouvrir);return()=>window.removeEventListener('vrm:ouvrir-adresses',ouvrir);},[]);
  const [suiviAdresses,setSuiviAdresses]=useState(null);
  const [preuves, setPreuves] = useState(undefined);
  const [preuveBusy, setPreuveBusy] = useState('');
  const uid = (AUTH.user && AUTH.user.id) || '';
  const racine = useRef(null);
  useEffect(() => {
    if (!DEMANDE_ADRESSES.on) return;
    DEMANDE_ADRESSES.on = false;
    const t = setTimeout(() => { try { racine.current && racine.current.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, 250);
    return () => clearTimeout(t);
  }, []);
  const charger = React.useCallback(async () => {
    try {
      // ⚠️⚠️ C'EST L'ADRESSE DE RÉCEPTION QUI DÉCIDE à quel vendeur appartient
      //    un email (§5), et cette liste se réécrit ENTIÈRE à chaque ajout.
      //    Avec `r.ok ? … : []`, un hoquet de la base pendant qu'il ouvre cet
      //    écran, puis un seul ajout, effaçait TOUTES ses autres adresses : les
      //    emails Vinted suivants (bordereaux, ventes, suivis) ne lui étaient
      //    plus attribués et partaient en quarantaine. « Rien lu » ≠ « rien ».
      const d = await lireReglage('vrm_email_owners');
      setReg(d === null ? null : (d.adresses || {}));
    } catch (_) { setReg(null); }
    // ⚠️ Une lecture ratée rendait `[]` : la section se taisait comme s'il n'y
    //    avait rien à réclamer. « Rien lu » ne vaut pas « rien ».
    lireMisDeCote();
    lireAdressesVues().then(setVues);
    lirePreuvesAdresses().then(setPreuves);
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const ecrire = async (adresses) => {
    if (reg === null || reg === undefined) return;   // pas lu : on n'écrase pas la liste
    const avant = reg;
    setReg(adresses);
    // ⚠️ Une écriture REFUSÉE (la base répond, mais non) s'affichait comme
    //    réussie : l'adresse semblait déclarée, ses emails continuaient de
    //    partir de côté. On remet la liste d'avant et on le dit.
    // ⚠️⚠️ (11 nov., robustesse des données, point 4) Plus jamais la liste ENTIÈRE
    //    lue à l'ouverture de l'écran : une adresse ajoutée depuis un autre appareil
    //    disparaissait (ses e-mails partaient en quarantaine). On relit la ligne, on
    //    n'y pose que CE qui a changé ici (ajout, retrait), et on écrit par
    //    comparer-et-échanger sur `data.rev` (src/ligneCas.js).
    let ok = false, ecrite = null;
    try {
      const res = await modifierLigneCas({ base: SUPABASE_URL, id: 'vrm_email_owners', entetes: (x) => ({ ...sbAuth(), ...(x || {}) }), estampille: withOwner,
        modifier: (actuel) => {
          const lues = actuel && actuel.adresses && typeof actuel.adresses === 'object' ? actuel.adresses : {};
          const fus = fusion3(avant || {}, adresses || {}, lues) || {};
          return { ...(actuel || {}), adresses: fus, updatedAt: new Date().toISOString() };
        } });
      ok = !!res.ok; if (ok) ecrite = (res.data && res.data.adresses) || adresses;
    } catch (_) { ok = false; }
    if (!ok) { setReg(avant); toast(tr('td.listeNPasPu')); return false; }
    setReg(ecrite);
    setVersionReception(v=>v+1);
    // Une adresse ajoutée (ou retirée) change ce qui t'est proposé en dessous :
    // on relit, sans attendre la prochaine ouverture de l'écran.
    lireMisDeCote();
    return true;
  };
  // ── LA PREUVE (22 octobre) : un lien part À CETTE ADRESSE ─────────────────
  const confirmerAdresse = async (adr, silencieux, essai) => {
    setPreuveBusy(adr);
    // Un relais Apple : un clic de SA part (« Essayer quand même », « Renvoyer ») envoie
    // le lien malgré tout (`essai`) ; la demande automatique, elle, ne l'envoie jamais.
    const r = await demanderPreuveAdresse(adr, essai === true || estRelaisApple(adr));
    setPreuveBusy('');
    if (!silencieux || r.etat === null) {
      if (r.etat === 'prouvee') toast(r.via === 'compte' ? tr('td.adr.connexionConfirmee', { adr }) : tr('td.adr.confirmee', { adr }));
      else if (r.etat === 'envoi') toast(tr('td.adr.lienPart', { adr }));
      else if (r.message) toast(r.message);
    }
    const p = await lirePreuvesAdresses(); setPreuves(p);
    if (r.etat === 'prouvee') lireMisDeCote();
    return ['prouvee','envoi','envoyee'].includes(r.etat);
  };
  // Une ou plusieurs adresses d'un coup (saisie à la main, ou suggestion).
  const ajouterAdresses = async (liste) => {
    const nouv = { ...(reg || {}) };
    let n = 0;
    for (const a of liste) {
      const adr = normAdresse(a);
      if(estAdresseCollectrice(adr)){toast(tr('td.ajouteAdressePersonnelleReception'));continue;}
      if (!adr || !ADRESSE_RECEPTION_OK.test(adr) || Object.keys(nouv).some((k) => normAdresse(k) === adr)) continue;
      nouv[adr] = { owner: uid || '', label: '', at: new Date().toISOString() };
      n++;
    }
    if (!n) return false;
    const ok = await ecrire(nouv);
    // Déclarer une adresse envoie son lien de confirmation (base cloisonnée :
    // sinon aucune preuve n'est nécessaire). Le résultat s'écrit sur sa ligne.
    if (ok && preuves && preuves.cloisonnee) {
      const neuves = Object.keys(nouv).filter((k) => !(reg || {})[k]);
      for (const a of neuves) { if (!estRelaisApple(a)) await demanderPreuveAdresse(a); }
      setPreuves(await lirePreuvesAdresses());
    }
    return ok === true;
  };
  const ajouter = async () => {
    const a = await askText({ desc: tr('mcy.adr.ajouter'), value: '', ok: tr('adr.ajouter') });
    const adresses=[...new Set(String(a||'').split(/[,;\n]+/).map(normAdresse).filter(Boolean))];
    if(!adresses.length)return;
    if(adresses.some(adr=>!ADRESSE_RECEPTION_OK.test(adr))){toast(tr('td.adresseIncorrecteVerifieListe'));return;}
    if(adresses.some(estAdresseCollectrice)){toast(tr('td.ajouteAdressesPersonnellesPas'));return;}
    if(adresses.every(adr=>Object.keys(reg||{}).some(k=>normAdresse(k)===adr))){toast(tr('td.adressesSontDejaListe'));return;}
    await ajouterAdresses(adresses);
  };
  const retirer = async (adr) => {
    const ok = await askConfirm({ title: tr('adr.retirer.titre', { adr }), desc: tr('adr.retirer.desc'), ok: tr('adr.retirer'), danger: true });
    if (!ok) return;
    const u = { ...(reg || {}) }; delete u[adr]; await ecrire(u);
  };
  // (20 déc., décision de Julien) « C'est à moi », « Réessayer les N e-mails » : RETIRÉS — la réclamation n'existe plus.
  const liste = Object.keys(reg || {});
  // ── CE QUE LA ROUTE DIT AU SEUL PROPRIÉTAIRE DE L'INSTALLATION ─────────────
  const inst = (misDeCote && misDeCote.installation) || null;
  const pers = inst ? phrasePersonne(inst.personne) : null;
  // ⚠️⚠️ « Aucune adresse déclarée… les emails reçus sont attribués au
  //    propriétaire de cette installation » s'affichait QUOI QU'IL ARRIVE —
  //    y compris quand un autre compte avait déclaré la sienne, c'est-à-dire
  //    quand ce repli ne jouait PLUS et que ses emails partaient de côté. La
  //    phrase suit ce que la règle d'arrivée fait vraiment (la route le dit) ;
  //    sans réponse, elle n'affirme rien sur l'attribution.
  const vide = (misDeCote && misDeCote.cloisonnee === false)
      ? { t: tr('adr.vide.uneBoutique'), alerte: false }
    : inst && inst.repli === true
      ? { t: tr('adr.vide.repli'), alerte: false }
    : inst && inst.repli === false
      // Le geste ne se dit qu'une fois (§7) : quand le nombre est écrit juste
      // dessous, c'est lui qui le porte.
      ? { t: tr('adr.vide.autreCompte') + (pers ? '' : ' ' + tr('adr.vide.ajouteTiennes')), alerte: true }
    : misDeCote
      ? { t: tr('adr.vide.aucune'), alerte: true }
      : { t: tr('mcy.adr.aucune'), alerte: false };
  // ── L'état de preuve de chaque adresse, tel que le SERVEUR le décide ──────
  const etatsPreuve = preuves && preuves.cloisonnee ? (preuves.adresses || {}) : null;
  const etatDe = (adr) => (etatsPreuve ? (etatsPreuve[normAdresse(adr)] || null) : null);
  const aConfirmer = liste.filter((a) => { const e = etatDe(a); return e && e.etat !== 'prouvee'; });
  const enPreparation = liste.some((a) => (etatDe(a) || {}).etat === 'envoi');
  const boite = preuves ? preuves.collecteur : null;               // null = pas su
  const boiteAge = boite && boite.at ? Date.now() - Date.parse(boite.at) : null;
  const dureeLisible = (ms) => { const h = ms / 3600e3; return h < 1 ? tr('adr.duree.min', { n: Math.max(1, Math.round(ms / 60000)) }) : h < 48 ? tr('adr.duree.h', { n: Math.round(h) }) : tr('adr.duree.j', { n: Math.round(h / 24) }); };   // (29 déc., #48)
  // (7 déc., fix-mails-cycle) Plafond du jour atteint (le serveur le dit, `plafondJour`) : « demain matin », jamais « dans les prochaines minutes ».
  const phraseBoite = !enPreparation ? null
    : preuves && preuves.plafondJour === true ? tr('mcy.adr.plafond')
    : !boite ? null
    : !boite.at ? tr('adr.boite.jamais')
    : boiteAge > 30 * 60000 ? tr('adr.boite.arretee', { duree: dureeLisible(boiteAge) })
    : tr('adr.boite.active', { adresse: ADRESSE_COLLECTRICE });
  const quandLisible = (d) => { const t = Date.parse(d || ''); return Number.isFinite(t) ? new Date(t).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) : ''; };
  // Les suggestions : SES adresses déjà vues, pas encore déclarées.
  const declarees = new Set(liste.map(normAdresse));
  const sugg = Array.isArray(vues) ? vues.filter((v) => !declarees.has(v.adresse)) : [];
  // ⚠️ (22 oct., revue) La phrase qui promet suit la RÈGLE lue (§5) : pour un
  //    vendeur (base cloisonnée, pas le propriétaire), AJOUTER ne suffit plus —
  //    c'est la confirmation qui attribue. Pas su ⇒ une phrase vraie dans les
  //    deux cas, sans promesse.
  const promesse = preuves && preuves.cloisonnee && !preuves.installation ? 'confirmation'
    : preuves && (preuves.cloisonnee === false || preuves.installation) ? 'directe' : 'passu';
  const toutesSugg = async () => {
    const ok = await askConfirm({
      title: tr('adr.sugg.titre', { n: sugg.length }),
      desc: `${tr(promesse === 'confirmation' ? 'adr.sugg.confirmation' : promesse === 'directe' ? 'adr.sugg.directe' : 'adr.sugg.passu')}\n\n${sugg.map((v) => v.adresse).join('\n')}`,
      ok: tr('adr.sugg.ok'),
    });
    if (ok) await ajouterAdresses(sugg.map((v) => v.adresse));
  };
  return (
    <div ref={racine}>
    <EspaceEmails onglet={rubriqueEmail} onOnglet={(o)=>{if(o==='journal'){setJournalFiltre('');setJournalType('');}setRubriqueEmail(o);}} idBase={espaceId} theme={C}>
    <div id={espaceId+'-adresses'} data-email-panneau="adresses" hidden={rubriqueEmail!=='adresses'}>
    {/* (10 nov., soir) L'adresse VRM n'est plus répétée ici : LE parcours est en tête de « Relier ma boîte », juste au-dessus. */}
    <div data-reglage-adresses="" style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'12px 14px'}}>
      <div style={{fontSize:13,fontWeight:600,color:C.text,marginBottom:2}}>{tr('adr.titre')}</div>
      <p className="vrm-email-intro-adresses">{tr('mcy.adr.intro')}</p>
      {/* ⚠️ (16 octobre) Julien : « je ne comprends pas à quoi ça sert ». Le
          paragraphe d'avant disait la RÈGLE (« l'adresse d'arrivée décide »)
          sans dire l'USAGE. Trois lignes visibles — à quoi ça sert, un exemple,
          ce qui se passe si une adresse manque — et le pas-à-pas replié. */}

      {reg === undefined ? <div role="status" style={{fontSize:12,color:C.muted}}>{PAS_SU.enCours}</div>
      : reg === null ? <EtatPanne compact data-adresses="pas-su" quoi={tr('adr.panne.quoi')} raison={tr('adr.panne.raison')} onReessayer={charger}/>
      : liste.length === 0 ? (
        <div data-adresses-vide={vide.alerte ? 'alerte' : 'info'} style={{fontSize:12,color:vide.alerte?C.warn:C.muted,background:vide.alerte?`${C.warn}12`:C.bg,border:`1px solid ${vide.alerte?`${C.warn}44`:C.border}`,borderRadius:12,padding:'9px 11px',lineHeight:1.45}}>
          {vide.t}
        </div>
      ) : (<>
        {/* (22 oct.) La règle de la preuve, UNE fois au-dessus des lignes (§7) ;
            sur chaque ligne il ne reste que SON état et SON geste. */}
        {aConfirmer.length > 0 && (
          <div data-preuve-explication={preuves && preuves.installation ? 'installation' : 'vendeur'} style={{fontSize:12,color:C.muted,lineHeight:1.45,margin:'0 0 8px'}}>
            {tr('adr.preuve.chaque')}{' '}
            {preuves && preuves.installation
              ? tr('adr.preuve.installation')
              : tr('adr.preuve.vendeur')}
            {phraseBoite ? <span data-preuve-boite={!boite.at ? 'jamais' : boiteAge > 30 * 60000 ? 'arretee' : 'active'}>{' '}{phraseBoite}</span> : null}
            {' '}<Pourquoi>{tr('adr.preuve.pourquoi')}</Pourquoi>
          </div>
        )}
        {preuves === null && (
          <EtatPanne compact data-preuves="pas-su" quoi={tr('adr.preuves.quoi')} raison={tr('adr.preuves.raison')} onReessayer={async()=>{ setPreuves(undefined); setPreuves(await lirePreuvesAdresses()); }}/>
        )}
        {liste.map(adr => { const ep = etatDe(adr); const lp = ep ? PREUVE_LIGNE[ep.etat] : null;
          // « Renvoyer » seulement quand le serveur l'accepterait (10 min après la demande).
          const renvoiPermis = !ep || !ep.demandeLe || Date.now() - Date.parse(ep.demandeLe) > 10 * 60000;
          const geste = lp && lp.geste && !(ep.etat === 'transition' && estRelaisApple(adr)) && (lp.g !== 'renvoyer' || renvoiPermis) ? lp.geste : '';
          return (
        <div key={adr} data-adresse={normAdresse(adr)} data-adresse-etat={ep ? ep.etat : (preuves === undefined ? 'lecture' : preuves === null ? 'pas-su' : 'sans-preuve')} style={{display:'flex',alignItems:'center',gap:8,padding:'8px 0',borderTop:`1px solid ${C.border}`,flexWrap:'wrap'}}>
          <span style={{flex:'1 1 140px',minWidth:0,fontSize:12,color:C.text,overflowWrap:'anywhere'}}>
            <span style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',marginBottom:2}}>{((suiviAdresses?.owner===uid?suiviAdresses.adresses:[])||[]).find(a=>a.adresse===normAdresse(adr))?.comptes?.length ? ((suiviAdresses?.owner===uid?suiviAdresses.adresses:[])||[]).find(a=>a.adresse===normAdresse(adr)).comptes.map(compte=><span key={compte.id} style={{display:'inline-flex',alignItems:'center',gap:5}}><b style={{fontSize:12}}>{compte.nom}</b>{compte.bloque&&<span title={tr('td.bannissementConfirmeProfilVinted')} style={{fontSize:11,color:C.muted,border:`1px solid ${C.border}`,borderRadius:6,padding:'0 5px'}}>{tr('adr.bloque')}</span>}</span>) : <span style={{fontSize:11,color:C.muted}}>{tr('rec.compteAAssocier')}</span>}</span>
            <span style={{fontSize:12,color:C.muted}}>{adr}</span>
            {lp && (
              <span data-adresse-preuve={ep.etat} data-adresse-retenue={ep.retenue ? 'oui' : 'non'} style={{display:'flex',alignItems:'center',gap:5,marginTop:3,fontSize:12,lineHeight:1.4,color:lp.alerte && !ep.retenue ? C.warn : C.muted}}>
                {ep.etat === 'prouvee' && <span aria-hidden="true" style={{display:'inline-flex'}}><Icon name="check" size={12}/></span>}
                <span>{lp.t}{ep.etat === 'prouvee' && ep.via === 'compte' ? ' ' + tr('adr.etat.viaCompte') : ''}{ep.etat === 'envoyee' && ep.envoyeLe ? ' ' + tr('adr.etat.envoyeLe', { quand: quandLisible(ep.envoyeLe) }) : ''}{ep.etat === 'transition' && estRelaisApple(adr) ? ' ' + tr('adr.etat.relaisReste') : ''}</span>
              </span>
            )}
            {ep && estRelaisApple(adr) && !['prouvee', 'transition'].includes(ep.etat) && (
              <span data-relais-apple-aide={ep.etat} style={{display:'block',marginTop:4,fontSize:12,lineHeight:1.45,color:C.muted}}>
                {tr('adr.relais.risque')}
                {' '}<b style={{color:C.text}}>{tr('adr.relais.plusSur')}</b>{tr('adr.relais.geste')}
              </span>
            )}
          </span>
          <button type="button" className="vrm-email-configurer" aria-label={tr('adr.configurer.nom', { adr })} onClick={()=>configurerAdresse(adr)}>{tr('adr.configurer')}</button>
          {geste && (
            <Bouton variante="secondaire" taille="petit" data-confirmer-adresse={normAdresse(adr)} disabled={preuveBusy === adr} onClick={()=>confirmerAdresse(adr, false)} aria-label={`${geste} ${adr}`}
               style={{flexShrink:0}}>{preuveBusy === adr ? '…' : geste}</Bouton>
          )}
          <Bouton variante="discret" onClick={()=>retirer(adr)} aria-label={tr('adr.retirer.nom', { adr })}
             style={{flexShrink:0}}>{tr('adr.retirer')}</Bouton>
        </div>
      ); })}
      </>)}
      {/* ── CE QUE PERSONNE NE PEUT RÉCUPÉRER (le seul propriétaire le voit) ──
          Le nombre et la cause, jamais le contenu : ce tas peut contenir les
          e-mails d'un autre vendeur. Placé AVANT les suggestions : on lit le
          problème, puis le geste qui le règle juste dessous. */}
      {pers && (
        <div data-personne={inst.personne.n} style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:10}}>
          <div style={{fontSize:13,fontWeight:600,color:C.warn,marginBottom:3}}>{pers.titre}</div>
          {pers.lignes.map((l) => <div key={l} style={{fontSize:12,color:C.muted,lineHeight:1.45}}>{l}</div>)}
          <div style={{fontSize:12,color:C.muted,lineHeight:1.45,marginTop:3}}>{tr('adr.conserves')}</div>
        </div>
      )}
      {inst && inst.personne === null && (
        <div data-personne="pas-su" style={{marginTop:10,fontSize:12,color:C.muted,lineHeight:1.45}}>
          {tr('adr.misDeCotePasCompte')}
        </div>
      )}
      {/* ── SES ADRESSES DÉJÀ VUES, ajoutables d'un clic ──────────────────
          Lues sur SES e-mails déjà rangés (jamais sur le tas mis de côté) : une
          identité, pas une ressemblance. Le nombre et la date l'aident à
          reconnaître les siennes. Rien quand la lecture a échoué (on ne
          suggère pas sur du vide) ni quand le registre n'est pas lu (on ne
          pourrait pas l'écrire). */}
      {reg && sugg.length > 0 && (
        <div data-suggestions={sugg.length} style={{marginTop:10,borderTop:`1px solid ${C.border}`,paddingTop:10}}>
          <div style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('adr.sugg.entete')}</div>
          <div style={{fontSize:12,color:C.muted,lineHeight:1.45,margin:'2px 0 4px'}}>{tr('adr.sugg.vues')}</div>
          {sugg.slice(0, 8).map((v) => (
            <div key={v.adresse} data-suggestion={v.adresse} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 0',borderTop:`1px solid ${C.border}`}}>
              <span style={{flex:'1 1 140px',minWidth:0}}>
                <span style={{display:'block',fontSize:13,color:C.text,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{v.adresse}</span>
                <span style={{display:'block',fontSize:11,color:C.muted,marginTop:1}}>
                  {tr('adr.sugg.n', { n: v.n })}{v.dernier ? ' · ' + tr('adr.sugg.dernier', { jour: new Date(v.dernier).toLocaleDateString(localeCourante(),{day:'numeric',month:'short',timeZone:'Europe/Paris'}) }) : ''}
                </span>
              </span>
              <Bouton variante="secondaire" taille="petit" onClick={()=>ajouterAdresses([v.adresse])} aria-label={tr('adr.ajouter.nom', { adr: v.adresse })}
                 style={{flexShrink:0}}>{tr('adr.ajouter')}</Bouton>
            </div>
          ))}
          {sugg.length > 1 && (
            <Bouton variante="discret" onClick={toutesSugg}  style={{marginTop:6}}>
              {tr('adr.sugg.toutes', { n: sugg.length })}
            </Bouton>
          )}
        </div>
      )}
      <Bouton variante="secondaire" onClick={ajouter} disabled={reg === null || reg === undefined}
         style={{marginTop:10}} title={reg ? undefined : tr('adr.pasLues')}>
        {tr('adr.ajouterUne')}
      </Bouton>
      <details className="vrm-email-aide-adresses"><summary>{tr('adr.comprendre')}</summary>
      <div data-adresses-explication="" style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',margin:'6px 0 12px'}}>
        <div style={{display:'grid',gridTemplateColumns:'auto 1fr',columnGap:9,rowGap:6,fontSize:13,lineHeight:1.45,color:C.text}}>
          <span aria-hidden="true" style={{color:C.accentTexte,marginTop:2}}><Icon name="mail" size={14}/></span>
          <span>{tr('mcy.adr.range1')}<b>{tr('mcy.adr.range2')}</b>.</span>
          <span aria-hidden="true" style={{color:C.muted,marginTop:2}}><Icon name="check" size={14}/></span>
          <span><span style={{color:C.muted}}>{tr('mcy.adr.exemple1')}</span>{tr('mcy.adr.exemple2')}<b style={{whiteSpace:'nowrap'}}>{tr('adr.exemple')}</b>{tr('mcy.adr.exemple3')}</span>
          <span aria-hidden="true" style={{color:C.muted,marginTop:2}}><Icon name="clock" size={14}/></span>
          <span data-adresses-promesse={promesse}>{promesse === 'confirmation'
            ? tr('mail.adr.promesseConfirmation')
            : tr('adr.promesse.autre')}</span>
        </div>
        <div data-adresse-transfert-vrm="" style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,marginTop:10,fontSize:12}}><span>{tr('adr.transfert')} <b style={{overflowWrap:'anywhere'}}>{ADRESSE_COLLECTRICE}</b></span><Bouton variante="secondaire" taille="petit" onClick={async()=>{try{await navigator.clipboard.writeText(ADRESSE_COLLECTRICE);toast(tr('td.adresseTransfertCopiee'));}catch(_){toast(tr('td.selectionneAdresseAfficheeCopier'));}}}>{tr('adr.copier')}</Bouton></div>
        <details style={{marginTop:8}}>
          <summary style={{cursor:'pointer',fontSize:13,fontWeight:600,color:C.accentTexte,padding:'13px 0',minHeight:44,boxSizing:'border-box'}}>{tr('mcy.adr.comment')}</summary>
          <ol style={{margin:'8px 0 0',paddingLeft:18,fontSize:12,color:C.text,lineHeight:1.5,display:'grid',gap:5}}>
            <li>{tr('adr.aide.1a')}<b>{tr('adr.aide.1b')}</b>{tr('adr.aide.1c')}</li>
            <li>{tr('mcy.adr.etape2a')}<b>{tr('mcy.adr.etape2b')}</b>{tr('mcy.adr.etape2c')}</li>
            <li>{tr('adr.aide.3a')}<b>{tr('adr.aide.3b')}</b>{tr('adr.aide.3c')}<b>{ADRESSE_COLLECTRICE}</b>{tr('adr.aide.3d')}</li>
            <li>{tr('adr.aide.4')}</li>
            <li>{tr('adr.aide.5a')}<b>{tr('adr.aide.5b')}</b>{tr('adr.aide.5c')}</li>
            <li>{tr('adr.aide.6')}</li>
            <li>{tr('adr.aide.7a')}<b>{tr('adr.aide.7b')}</b>.</li>
          </ol>
          <div style={{fontSize:12,color:C.muted,lineHeight:1.45,marginTop:8}}>
            {tr('adr.aide.decide')}
          </div>
        </details>
      </div>
      </details>
    </div>
    </div>
    {/* (31 oct.) Monté seulement quand on le regarde : aucune lecture pour un
        onglet caché (« sauf si c'est trop lourd en données »). */}
    <div id={espaceId+'-journal'} data-email-panneau="journal" hidden={rubriqueEmail!=='journal'}>
      {rubriqueEmail==='journal'&&<JournalEmails key={journalFiltre+'|'+journalType} headers={sbAuth} filtreInitial={journalFiltre} typeInitial={journalType} delies={recusDelies} onDelier={delierRecu} onRelier={relierRecu}
        onNav={(t)=>{try{window.dispatchEvent(new CustomEvent('vrm:aller',{detail:t}));}catch(_){}}}
        onNum={(n)=>{try{window.dispatchEvent(new CustomEvent('vrm:fiche-article',{detail:String(n)}));}catch(_){}}}/>}
    </div>
    <div id={espaceId+'-reception'} data-email-panneau="reception" hidden={rubriqueEmail==='journal'}>
      <SuiviReceptionEmails onAdresseGuide={setAdresseGuide} adresseGuide={adresseGuide} guideOuvert={guideOuvert} onFermerGuide={()=>setGuideOuvert(false)} onVoirReception={()=>setRubriqueEmail('reception')} onJournal={ouvrirJournal} onOnglet={setRubriqueEmail} section={rubriqueEmail==='adresses'?'configuration':'reception'} key={uid} owner={uid} headers={sbAuth} theme={C} version={versionReception} onAdresses={setSuiviAdresses} onComptes={onComptes} onDeclarer={ajouterAdresses} preuves={preuves} onConfirmer={adr=>confirmerAdresse(adr,false)} quarantaine={quarantaine}/>
    </div>
    </EspaceEmails>
    </div>
  );
}

function ConnexionsSetting({comptes=[],onComptes,onPlateforme}) {
  const [versionLecture,actualiser]=React.useReducer(n=>n+1,0);
  const [ext, setExt] = useState(() => ({ on: vmrExtPresent(), v: vmrExtVersion() }));
  const [mail, majMail] = useState(undefined);   // { ts, n } | 'vide' | null = en cours
  const [capt, majCapt] = useState(undefined);   // { ts, n }
  // ⚠️⚠️ QUELLE VERSION A VRAIMENT CAPTÉ ? Depuis son iPhone, le pont n'existe
  // pas — l'app ne pouvait donc PAS répondre « ton extension est-elle à jour ? »
  // sur l'appareil où il pose justement la question. L'extension inscrit
  // désormais sa version dans sa ligne de diagnostic à chaque capture, et c'est
  // une MESURE, pas une déduction (trois sessions ont dû la deviner, une de ces
  // déductions était fausse).
  // ⚠️ C'EST UN CONSTAT, JAMAIS UNE CAPACITÉ : cette version est celle de
  // l'extension qui a capté EN DERNIER, quelque part. `extSait()` n'y touche
  // pas — promettre sur cette valeur, ce serait annoncer à un iPhone ce qu'un
  // Chrome sait faire. Trois états, comme partout : `undefined` = en cours,
  // `null` = pas su, un objet = lu.
  const [derniereExt, majDerniereExt] = useState(undefined);
  // ⚠️ DÉRIVE DE FORMAT (sentinelle 5.139). L'extension note `forme_inconnue_*`
  // + un échantillon `rates.forme_<type>` quand Vinted/LBC/eBay renomme la clé de
  // liste d'une réponse — la capture tombe à 0 sans erreur. On le SURFACE ici
  // pour qu'il le sache (sinon la liste serait juste « vide »), mais SEULEMENT
  // si c'est RÉCENT (< 7 j) : une dérive déjà corrigée laisse son compteur, et
  // une alerte périmée fait cesser de lire les vraies.
  const [drift, majDrift] = useState(undefined);
  // Les plantages notés ces 7 derniers jours (src/plantages.js). Lecture ratée
  // ou aucun : rien n'est affiché — une alerte n'apparaît que sur un fait.
  const [plantages, majPlantages] = useState(undefined);
  useEffect(() => onVmrExt(() => setExt({ on: vmrExtPresent(), v: vmrExtVersion() })), []);
  useEffect(()=>{let actif=true;const owner=AUTH.user?.id||null;const setPlantages=v=>{if(actif&&(AUTH.user?.id||null)===owner)majPlantages(v);};setPlantages(undefined);(async()=>{
    try {
      // Trié et filtré PAR LA BASE (la date est copiée dans `meta`) : sans
      // `order`, 60 lignes quelconques pouvaient laisser dehors celles de la semaine.
      const depuis7 = new Date(Date.now() - 7 * 864e5).toISOString();
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.${prefixeLike('plantage_')}&meta->>at=gte.${encodeURIComponent(depuis7)}&select=id,message:data->>message,at:data->>at,ecran:data->>ecran&order=meta->>at.desc&limit=60`, { headers: sbAuth() });
      if (!r.ok) { setPlantages(null); return; }
      const rows = await r.json();
      if (!Array.isArray(rows)) { setPlantages(null); return; }
      setPlantages(rows.filter(x => { const t = Date.parse(x.at || '') || 0; return t && (Date.now() - t) < 7 * 864e5; })
        .sort((a, b) => String(b.at).localeCompare(String(a.at))));
    } catch (_) { setPlantages(null); }
  })();return()=>{actif=false;};},[versionLecture]);
  useEffect(()=>{let actif=true;const owner=AUTH.user?.id||null;const setDerniereExt=v=>{if(actif&&(AUTH.user?.id||null)===owner)majDerniereExt(v);};setDerniereExt(undefined);const setDrift=v=>{if(actif&&(AUTH.user?.id||null)===owner)majDrift(v);};setDrift(undefined);(async()=>{
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_diag_capture&select=ver:data->>ver,verAt:data->>verAt,rates:data->rates`, { headers: sbAuth() });
      if (!r.ok) { setDerniereExt(null); setDrift(null); return; }
      const rows = await r.json();
      if (!Array.isArray(rows)) { setDerniereExt(null); setDrift(null); return; }
      const d = rows[0] || {};
      setDerniereExt(d.ver ? { v: String(d.ver), at: d.verAt || '' } : 'aucune');
      const rates = (d.rates && typeof d.rates === 'object') ? d.rates : {};
      const recents = Object.keys(rates)
        .filter(k => /^forme_/.test(k))
        .map(k => ({ type: k.slice('forme_'.length), ...(rates[k] || {}) }))
        .filter(x => { const t = Date.parse(x.at || '') || 0; return t && (Date.now() - t) < 7 * 864e5; })
        // 20 oct. : un échantillon dont les clés sont celles d'une RÉPONSE
        // D'ERREUR de Vinted (`code`, `message`, `message_code`…) n'est pas un
        // renommage : c'est un refus, jugé à tort comme une conversation par les
        // extensions < 5.193 (mesuré chez Julien : 250 fausses alertes). On ne
        // le montre pas comme « un site a changé son format ».
        .filter(x => !estCorpsErreurVinted(x.cles));
      setDrift(recents);
    } catch (_) { setDerniereExt(null); setDrift(null); }
  })();return()=>{actif=false;};},[versionLecture]);
  // Le type de capture → un mot que Julien lit (jamais le nom technique brut).
  const nomFamille = (t) => /orders_sold|transaction|txn/.test(t) ? 'ventes' : /orders_purchased/.test(t) ? 'achats'
    : /listings|item/.test(t) ? 'annonces' : /inbox|conv/.test(t) ? 'messages' : t;
  useEffect(()=>{let actif=true;const owner=AUTH.user?.id||null;const setMail=v=>{if(actif&&(AUTH.user?.id||null)===owner)majMail(v);};setMail(undefined);const setCapt=v=>{if(actif&&(AUTH.user?.id||null)===owner)majCapt(v);};setCapt(undefined);(async()=>{
    const lire = async (motif) => {
      try {
        // ⚠️ `email_*` = 1 211 lignes, `harvest_*` = 1 127 : sans pagination on
        // n'en lit que 1 000, et la coupure enlève justement les `email_track_*`
        // (les colis), donc « dernier email reçu » pouvait dater d'avant le
        // dernier colis arrivé (§A1). Lignes vidées écartées.
        const rows = await lireTout(`id=like.${motif}&select=id,updated_at,cap:meta->>capturedAt&meta->>supprime=is.null`);
        if (!rows) return null;
        let ts = 0; rows.forEach(x => { const t = harvestTs(x) || 0; if (t > ts) ts = t; });
        return { n: rows.length, ts, lignes:rows };
      } catch (_) { return null; }
    };
    const [emails,captures]=await Promise.all([lire('email_*'),lire('harvest_*')]);setMail(emails);setCapt(captures);
  })();return()=>{actif=false;};},[versionLecture]);
  const extension=etatExtensionAffichage({presente:ext.on,version:ext.v,retard:extEnRetard(ext.v)});
  const emails=etatDerniereLecture(mail),capture=etatDerniereLecture(capt);
  const lecture=[mail,capt,derniereExt,plantages].some(v=>v===undefined);
  const dateLisible=d=>{const t=Date.parse(d||'');return Number.isFinite(t)&&t<=Date.now()+300000?new Date(t).toLocaleString(localeCourante(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'date non vérifiée';};
  return <div data-connexions-panneau="" style={{border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:14}}>
    <div className="vrm-titre-panneau" style={{fontSize:15,fontWeight:600,color:C.text}}>État des connexions</div>
    <div className="vrm-connexions-entete"><p style={{color:C.muted}}>Une donnée ancienne ne veut pas dire « déconnecté ».</p><Bouton variante="secondaire" icone="sync" onClick={actualiser} disabled={lecture}>{lecture?'Vérification…':'Actualiser les états'}</Bouton></div>
    <section className="vrm-connexion-source" data-connexion="extension" style={{borderColor:C.border}}>
      <h3>Extension · ce navigateur</h3><strong style={{color:extension.etat==='action'?C.warn:C.text}}>{extension.titre}</strong><p style={{color:C.muted}}>{extension.detail}</p>
      {ext.on&&codePerime()&&<p style={{color:C.warn}}>{textePerime()}</p>}
      <details><summary>Installer ou mettre à jour l’extension</summary>
        <div className="vrm-connexions-actions">{(()=>{const b=installerExtensionIci();return b.boutique?<a href={b.lien} target="_blank" rel="noreferrer" data-ext-boutique={b.nav}>{b.nomBoutique} · mises à jour automatiques</a>:null;})()}<a href={`/VRM-extension.zip?v=${EXT_ATTENDUE}`} download>Ordinateur · version {EXT_ATTENDUE}</a>{boutiqueOrion()&&<a href={boutiqueOrion()} target="_blank" rel="noreferrer" data-orion-boutique="">Orion · depuis la boutique (mises à jour automatiques)</a>}<a href={`/VRM-Orion.xpi?v=${EXT_ATTENDUE}`} download>Orion · iPhone et iPad</a><a href={`/VRM-Orion-dossier.zip?v=${EXT_ATTENDUE}`} download data-orion-dossier="">Orion · en dossier</a></div>
        <p>Le zip se dézippe en un seul dossier : mets-le à la place de l'ancien, PUIS ⟳ sur VRM dans chaque navigateur (<code>chrome://extensions</code>, <code>edge://extensions</code>).</p>
        <p>Orion : extensions Firefox autorisées, puis Extensions → + → le fichier XPI.</p>
        <p>Refusé ? Prends « Orion · en dossier » et choisis ce dossier.</p>
        <a href="/VRM-Orion-installation.txt" target="_blank" rel="noopener noreferrer">Voir les instructions Orion</a>
      </details>
      <details><summary>Version qui a lu en dernier</summary><p>{derniereExt===undefined?'Lecture en cours…':derniereExt===null?'Cette information n’a pas pu être lue.':derniereExt==='aucune'?'Aucune version enregistrée.':`Version ${derniereExt.v} · ${dateLisible(derniereExt.at)}.`} Dernière capture, peut-être d’un autre appareil.</p></details>
    </section>
    <section className="vrm-connexion-source" data-connexion="capture" style={{borderColor:C.border}}><h3>Ce que l’extension a lu</h3><strong>{capture.titre}</strong>{capture.date&&<time dateTime={capture.date}>{dateLisible(capture.date)}</time>}<p style={{color:C.muted}}>Pour la rafraîchir : ouvre le compte sur sa plateforme, extension active.</p></section>
    <SuiviComptes comptes={comptes} lignes={capt?.lignes||null} onComptes={onComptes}/>
    {onPlateforme&&<div className="vrm-connexions-actions"><Bouton variante="secondaire" onClick={()=>onPlateforme('plat_leboncoin')}>Comptes Leboncoin</Bouton><Bouton variante="secondaire" onClick={()=>onPlateforme('plat_ebay')}>Comptes eBay</Bouton></div>}
    <section className="vrm-connexion-source" data-connexion="emails" style={{borderColor:C.border}}><h3>E-mails reçus</h3><strong>{emails.titre}</strong>{emails.date&&<time dateTime={emails.date}>{dateLisible(emails.date)}</time>}<p style={{color:C.muted}}>Le dernier arrivé. Détail : « Réception des e-mails ».</p></section>
    {((Array.isArray(drift)&&drift.length>0)||(Array.isArray(plantages)&&plantages.length>0))&&<details className="vrm-connexion-source" style={{borderColor:C.border}}><summary>Incidents et détails pour l’assistance</summary>
      {Array.isArray(drift)&&drift.length>0&&<p>Le format de certaines réponses est à vérifier : {[...new Set(drift.map(x=>nomFamille(x.type)))].join(', ')}.</p>}
      {Array.isArray(plantages)&&plantages.length>0&&<p data-plantages={plantages.length}>{plantages.length} incident(s) observé(s) ces 7 derniers jours. Dernier : {plantages[0].message} · {dateLisible(plantages[0].at)}.</p>}
    </details>}
    <details className="vrm-connexion-source" style={{borderColor:C.border}}><summary>{tr('rg17.ver.summary')}</summary><p>{BUILD_ID==='inconnue'?tr('rg17.ver.nonVerif'):tr('rg17.ver.compil', { d: buildLisible() })}</p><Bouton variante="secondaire" onClick={()=>{if(window.__vrmForceUpdate)window.__vrmForceUpdate();else window.location.reload();}}>{tr('rg17.ver.recharger')}</Bouton></details>
  </div>;
}
// ⟦← App.jsx #47⟧

// Réglage du régime fiscal : détermine comment le rapport comptable présente les
// chiffres. Micro-entrepreneur (CA + estimation cotisations) ou société au
// régime de la marge (marge + TVA sur la marge). Synchronisé (vinted_regime/tva).
function RegimeSetting({ nu = false }) {
  const [regime, setRegime] = useState(() => regimeFiscal());
  // §5.49 : la base du régime URSSAF (donc du taux affiché) est synchronisée et
  // lue au montage. Scalaire à défaut non vide : remplacer SEULEMENT s'il est
  // resté au défaut, jamais un choix fait pendant le chargement.
  useEffect(() => onCloudReady(() => setRegime(v => v == null ? regimeFiscal() : v)), []);
  const [tva, setTva] = useState(() => Number(load('vinted_tva', 20)) || 20);
  // ⚠️ LE TAUX DE COTISATIONS EST UN RÉGLAGE, PAS UNE CONSTANTE. Il était écrit
  // 13,5 % en dur à SIX endroits, et il tombe sur un document qu'il recopie
  // pour l'URSSAF. Le bon taux dépend de son activité et de son option pour le
  // versement libératoire — lui seul le connaît, et il change chaque année.
  // ⚠️ À LA FRANÇAISE, comme partout ailleurs dans l'app. Le champ affichait
  //    « 13.5 » (le nombre recopié tel quel) alors que les deux rapports qui
  //    l'utilisent écrivent « 13,5 % » : le même taux, deux orthographes, sur
  //    l'écran qui sert justement à le régler. Même défaut que les prix
  //    d'achat « 21.0 € » de l'écran Achats. La saisie, elle, accepte
  //    toujours les deux (`replace(',','.')` à la validation).
  const virgule = (n) => String(n).replace('.', ',');
  const [txUrs, setTxUrs] = useState(() => virgule(load('vinted_urssaf_taux', TAUX_URSSAF_DEFAUT)));
  const pick = (r) => { setRegime(r); save('vinted_regime', r); };
  const setRate = (v) => { const n = Math.max(0, Math.min(100, Number(v)||0)); setTva(n); save('vinted_tva', n); };
  return (
    <div style={nu ? {} : {border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'12px 14px'}}>
      {!nu && <div style={{fontSize:13,fontWeight:600,color:C.text,marginBottom:4}}>{L.statut}</div>}
      <div className="vrm-aide" style={{fontSize:13,color:C.muted,marginBottom:12,lineHeight:1.45}}>Adapte le rapport comptable à ta situation.</div>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {/* (1er nov.) La ligne courte (« Je vends mes propres affaires », « SAS, SASU… »)
            aide à se reconnaître : elle n'était dite que dans Comptabilité. */}
        {regimesFiscaux().map(([id,t,qui,d])=>(
          <button type="button" key={id} aria-pressed={regime===id} data-regime-choix={id} onClick={()=>pick(id)} style={{textAlign:'left',display:'flex',gap:10,alignItems:'flex-start',padding:'10px 12px',borderRadius:12,cursor:'pointer',
            border:`1px solid ${regime===id?C.accent:C.border}`,background:regime===id?`${C.accent}12`:'transparent'}}>
            <span style={{flexShrink:0,width:18,height:18,marginTop:1,borderRadius:12,border:`2px solid ${regime===id?C.accent:C.border}`,display:'flex',alignItems:'center',justifyContent:'center'}}>
              {regime===id && <span style={{width:9,height:9,borderRadius:12,background:C.accent}}/>}
            </span>
            <span style={{minWidth:0}}>
              <span style={{fontSize:16,lineHeight:'22px',fontWeight:600,color:C.text,display:'block'}}>{t} <span data-regime-qui="" style={{fontWeight:400,color:C.muted}}>· {qui}</span></span>
              <span style={{fontSize:14,color:C.muted,lineHeight:1.4}}>{d}</span>
            </span>
          </button>
        ))}
      </div>
      {regime==='micro' && (
        <div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
          <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
            <span style={{fontSize:12,fontWeight:400,color:C.text}}>Taux de cotisations</span>
            <input type="text" inputMode="decimal" value={txUrs}
              onChange={e=>setTxUrs(e.target.value)}
              onBlur={()=>{ const v=parseFloat(String(txUrs).replace(',','.')); const ok=(isFinite(v)&&v>=0&&v<=50)?v:TAUX_URSSAF_DEFAUT; const avant=Number(load('vinted_urssaf_taux', TAUX_URSSAF_DEFAUT)); setTxUrs(virgule(ok)); save('vinted_urssaf_taux', ok);
                // (1er nov.) Le taux s'enregistrait sans rien dire ; un taux illisible retombait au défaut en silence.
                if (ok !== v) toast(tr('td.taux.illisible', { taux: virgule(ok) }), 'error'); else if (ok !== avant) toast(tr('td.taux.enregistre', { taux: virgule(ok) })); }}
              style={{width:70,border:`1px solid ${C.border}`,borderRadius:12,padding:'5px 8px',fontSize:13,fontWeight:600,background:C.bg,color:C.text,outline:'none'}}/>
            <span style={{fontSize:12,color:C.muted}}>% du CA</span>
          </div>
          <div style={{fontSize:11,color:C.muted,marginTop:6,lineHeight:1.5}}>
            Le tien, vérifié sur{' '}
            <a href="https://www.autoentrepreneur.urssaf.fr" target="_blank" rel="noopener noreferrer" style={{color:C.accentTexte,fontWeight:700,textDecoration:'none'}}>autoentrepreneur.urssaf.fr →</a>
            {' '}: l'app applique celui que tu poses ici.{' '}
            <Pourquoi label={tr('td.quoiSeComposeTaux')}>Cotisations sociales, contribution à la formation, et versement libératoire de l'impôt si tu l'as choisi. Il dépend de ta situation et change d'une année à l'autre ; il sert au rapport mensuel et annuel.</Pourquoi>
          </div>
        </div>
      )}
      {regime==='marge' && (
        <div style={{display:'flex',alignItems:'center',gap:8,marginTop:10}}>
          <span style={{fontSize:12,fontWeight:400,color:C.text}}>Taux de TVA</span>
          <input type="number" value={tva} onChange={e=>setRate(e.target.value)} style={{width:64,border:`1px solid ${C.border}`,borderRadius:12,padding:'4px 8px',fontSize:13,fontWeight:400,background:C.bg,color:C.text,outline:'none'}}/>
          <span style={{fontSize:12,color:C.muted}}>%</span>
        </div>
      )}
    </div>
  );
}
export { SettingsScreen, VintedAccounts, EmailsSetting, ComptesAutresSites };
