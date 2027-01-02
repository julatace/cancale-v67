// api/ship-reminders.js
// ────────────────────────────────────────────────────────────────────────────
// RAPPEL D'EXPÉDITION (cron quotidien, ~7 h à Paris l'été, ~6 h l'hiver).
//
// Vinted pénalise les colis expédiés en retard. Ce job prend les ventes que
// Vinted dit encore À EXPÉDIER (`txsAExpedier` : la règle du rappel du soir, du
// widget et de l'app — un bordereau IMPRIMÉ n'est pas un colis parti), leur date
// limite AVEC SON HEURE (api/_lib/limite-envoi.js : l'email du bordereau, sinon
// vente + 7 jours, estimée), garde celles en retard, dues aujourd'hui ou demain,
// et envoie UNE notification récapitulative sur les appareils du vendeur.
//
// Il porte aussi, faute d'un second cron : le rappel URSSAF du 1er du mois, et
// le BILAN DE LA SEMAINE — envoyé le DIMANCHE SOIR (via le cron du soir), avec
// le lundi matin en RATTRAPAGE (même clé de dédoublonnage, un seul bilan par
// semaine ; api/_lib/bilan-semaine.js dit le pourquoi).
// Et, appelé par le SECOND cron (`/api/rappel-soir`, réécrit en `?moment=soir`, 18:00 UTC), le RAPPEL DE LA
// VEILLE AU SOIR (« Demain : N colis à poster ») — plus, le dimanche, le bilan de la semaine.
//
// ⚠ N'appelle JAMAIS l'API Vinted (aucun risque de blocage) : il ne lit que
//   Supabase et envoie une notification. Déclenché par le cron Vercel (vercel.json).
// ────────────────────────────────────────────────────────────────────────────

import './_lib/sans-bruit.js';
import { SELECT_PROFILS } from '../src/lectureProfils.js';   // (22 déc.) précompte : les comptes Vinted PRO (type LU)
import crypto from 'node:crypto';
import { commandesStatutFr } from '../src/statutVinted.js';   // (11 déc., urgence ventes) statut Vinted dans n'importe quelle langue
import { sendPushToAll, pushCategorieActive, prefsDuVendeur, vidangerResume, instantNotif, instantCalme, langueDuVendeur } from './_lib/push.js';
import { CLE_RAPPELS, MEMO_RAPPELS, lireRappels, rappelsDus, partagerRetardServeur, memoApres, texteRappel, texteRappels, lienRappel, TAG_RAPPEL } from './_lib/rappels-perso.js';
import { LIGNE_PROGRAMME as LIGNE_REPUB_PROG, MEMO_PROGRAMME as MEMO_REPUB_PROG, programmesManques, memoApres as memoRepubApres, texteManque as texteRepubManque, cleManque as cleRepubManque, URL_REPUBLIER, FENETRE_DEPART_MS as FENETRE_REPUB_MS, MARGE_APPAREIL_MS as MARGE_REPUB_MS, MAX_AGE_MS as AGE_REPUB_MS } from './_lib/repub-programme-notif.js';
import { CLE_REMISES, MEMO_REMISES, lireRemises, remisesDues, memoRemisesApres, texteRappelRemise, texteRappelsRemise, TAG_REMISE, instantRemise } from './_lib/remises-main-propre.js';
import { resumeReveil, ID_REVEIL } from './_lib/reveil-calme.js';
import { reglageCalme, reglageSoir, soirALHeure, soirTropTard, reglageJours, dansHeuresCalmes, HEURE_SOIR_DEFAUT, resumeSoirActif } from './_lib/notif-textes.js';
import { lireJournal, lireLu } from './_lib/journal-notifs.js';
import { DESTINATIONS, lienNotif } from './_lib/lien-notif.js';
import { passageFacturesAuto } from './_lib/factures-auto.js';
import { roleConfigure, passageRoles } from './_lib/discord-role.js';   // (26 déc.) le rôle « Abonné » sur Discord
// (revue du 5 nov.) Les textes des rappels soir et « offres au mini » : un propriétaire, celui de l'aperçu.
import { texteSoir, texteOffresMini, texteRetourRappel, texteRetourDepose, texteRetourLivre, texteVendu, texteColisDanger, texteEnvoiPoint, texteEnvoiRetire } from './_lib/notif-apercus.js';
// (16 nov., lot plateformes-restes) « Vendu ! » pour Leboncoin, eBay et Vestiaire, d'après ce que VRM lit déjà.
import { MEMO_VENTES_SITES, ventesDesSites, ventesANotifier, donneesVendu } from './_lib/ventes-sites-notif.js';
import { lbcAnnulee as lbcAnnuleeServeur } from './_lib/ventes-regle.js';
import { etatCommandeEbay as etatCommandeEbayServeur } from './_lib/ebay-etat-commande.js';
import { passeNotifsRetours } from './_lib/retour-notifs.js';   // (15 nov., lot retour-parfait)
import { passeColisDanger } from './_lib/colis-danger.js';
import { passeSuiviEnvoi } from './_lib/suivi-envoi.js';   // (24 nov., lot suivi-ventes) « au point », « retiré »   // (23 nov., « Colis en danger »)
import { ID_RETOURS_DEPOSES_CHAMP, LIGNE_DEPOSES_EXT, CLE_DEPOSES_LU, deposesVus } from './_lib/retour-suivi.js';
import { modifierCas } from './_lib/suivi-vinted.js';
import { notifierFluxVinted } from './_lib/vinted-flux-notif.js';   // (22 déc.) le flux de notifications de Vinted
import { nomTransporteur } from './_lib/transporteurs.js';
import { semainePassee, semaineCourante, calculerBilan, bilanAEnvoyer, texteBilan, versementsDeLignes, aucuneSourceDeVente, beneficeSemaine, gestesDuBilan } from './_lib/bilan-semaine.js';   // (15 déc.) + le bénéfice brut et les 3 gestes du dimanche
import { superposerDeltas, LIGNE_EXT, CLE_LU } from '../src/gestionExt/deltas.js';   // (26 déc., ro-gestion)
import { notificationUrssaf, rappelVeilleUrssaf, MAIN_URSSAF } from './_lib/rappel-urssaf.js';
import { rappelVeilleFiscal, MAIN_FISCAL } from './_lib/rappel-fiscal.js';   // (16 nov., confiance-clients) CFE, impôt : la veille
// « À expédier » : la règle du widget (elle-même jugée identique à celle de
// l'app et de l'extension par audit-statuts.cjs). Importée, jamais recopiée.
import { aExpedier } from './widget.js';
// La date limite d'envoi (avec son heure) : UNE règle, celle de l'app (§11).
import { bordsParTransaction, compterEcheances, heureCourte, finDuJourParis } from './_lib/limite-envoi.js';

import { withOwnerAll, conflictTarget, contexteVendeur, proprietaireCourant } from './_lib/owner.js';
brancherMemoLectures(contexteVendeur);   // (7 déc.) les lectures communes d'un vendeur (`memoLectures`, api/_lib/fetch-delai.js)
import { MAIN_MOTS, motsServeur } from './_lib/mots-vendeur.js';
import { sbCle } from './_lib/cle.js';
import { ordreStable, finALaFrontiere } from './_lib/ordre-stable.js';
import { repondreSansCleService } from './_lib/cle-service.js';
import { lireProjection as lireProjectionEbay, comptesActifs, normaliserRegistre, lireDonnee as lireDonneeEbay, modifierDonnee as modifierDonneeEbay, jetonApplication, oublierJetonApplication, lireComptes as lireComptesEbay, lireReglageVendeur as lireReglageEbay, accessToken as jetonEbayVendeur } from './_lib/ebay.js';
import { passageAutomatismesEbay } from './_lib/ebay-automatismes.js';
import { passagePrevuesEbay } from './_lib/ebay-prevues.js';   // (23 déc., finitions-ebay) l'horloge serveur des annonces eBay « Prévues »
import { actionEbayServeur } from './ebay.js';   // (23 déc., finitions-ebay) les gestes eBay de la route, sans session, pour ce passage seul
import { passageGererEbay } from './_lib/ebay-gerer.js';   // (23 déc., lot ebay-gestion) retour auto, suivis, enchères dans l'heure
import { notifierGestesEbay } from './_lib/gestes-auto-notif.js';   // (23 déc., ext. 5.791) ce que VRM a fait seul sur eBay   // (28 nov., lot ebay-automatismes)
import { passageEncoreEbay } from './_lib/ebay-encore-serveur.js';   // (11 déc., ebay-vendue-ailleurs-serveur) vendu ailleurs, encore sur eBay
import { passageAlertesEbay, notifAlertes } from './_lib/ebay-alertes.js';
import { colisEbay, resumeColisEbay, lireCommandesEbayServeur } from './_lib/ebay-a-expedier.js';
// (1er nov., audit A4) Les colis Leboncoin et Vestiaire à poster, et les ventes
// Vestiaire du bilan : les règles de l'app (un propriétaire, importé).
import { resumeColisSites } from './_lib/colis-sites.js';
import { colisVcAPoster, ventesVcDe, numerosVcAvecLiens, vcVenteAnnulee as vcVenteAnnuleeServeur, dateVenteVc as dateVenteVcServeur } from './_lib/vestiaire-regle.js';
import { SELECT_DEPART_META, departsParSuivi, txVintedParties } from './_lib/depart-colis.js';
import { ventesPartiesParPreuve, lirePreuvesDepart } from './_lib/depart-vente.js';
import { colisVentesEmailServeur, reqVentesEmail, txsDeCommandes } from './_lib/colis-ventes-email.js';
import { relireCommandesVendeur } from './_lib/ebay-relecture.js';
import { passerCrmVendeur } from './_lib/ebay-crm.js';
import { veilleEbayVendeur, vendeursAvecEbay, RAPIDE_COMPTES_MAX } from './_lib/ebay-veille.js';
import { passageAutoPermis, verserCompteur as verserQuotaEbay, rafraichirLimitesEbay } from './_lib/ebay-quota.js';
import { passageGrowthCheck, compterComptesEbay } from './_lib/ebay-growth-check.js';   // (24 déc.) le rappel « Growth Check » au propriétaire   // (24 déc., ebay-quota) le quota eBay de tout VRM : relectures auto ralenties près du plafond
import { avecAppelsEbay, bilanAppels } from './_lib/ebay-appels.js';   // (22 déc., ebay-poli) les appels eBay comptés PAR VENDEUR, plafonnés   // (30 nov., lot ebay-complet-lecture) la veille eBay de chaque heure   // (28 nov., lot ebay-crm) les automatismes du CRM eBay, app fermée
import { avecSuiviDuSujet, relireLigneMeta } from './_lib/suivi-colis.js';
import { rappelsRetraitDuJour, texteRappelRetrait, nomTransporteurSuivi, lieuCourt, SELECT_SUIVI_META, txDuColis, liensDesLignes, finDesTransactions, txAchatsEnRetour, SELECT_TRANSP_META, ligneTranspDeMeta } from './_lib/suivi-colis.js';
import { commandeDuColisRegle, achatsDesLignes, indexDesLiens, txParCodeDe, titreDuColis } from './_lib/commande-colis.js';   // (13 nov.) le nom de la paire
// (24 oct.) Le statut des colis lu chez leur transporteur (C1, C5).
import { passageTransporteurs, MAX_CRON, BUDGET_CRON_MS, MAX_DEPARTS_CRON } from './_lib/transporteurs-lecture.js';
import { passageSauvegarde, stockageSupabase, sourceCle } from './_lib/sauvegarde-quotidienne.js';   // (12 nov., agent2-fiabilite-prod)
import { purgerJournalNuit } from './_lib/purge-journal.js';   // (10 déc., echelle-base-serveur) migration 060
import { accesVendeur } from './_lib/abonnement.js';
import { relectureRetraits } from './widget.js';   // (7 déc., fix-mails-bilan-masse) la photo « à retirer » relue comme le widget
import { passageRelances, configurationRelances, adresseDuCompte } from './_lib/relances-essai.js';
import { passageRappelsPrelevement } from './_lib/rappel-prelevement.js';
import { reprendreRetractations } from './_lib/retractation.js';   // (26 déc.) une rétractation reçue : l'arrêt ou l'accusé qui a manqué est repris
import { depsRetractation } from './_lib/retractation-deps.js';
import { passagePauses } from './_lib/pause-abonnement.js';   // (23 déc.) la pause d'abonnement : début et fin rattrapés chaque matin
import { passageDisponibles as passageParrainsDisponibles } from './_lib/parrainage-gains.js';   // (22 déc.) « Gain disponible » au parrain, une fois par facture
// (1er déc., lot mails-cycle) Le cycle des e-mails d'abonnement (essai J-3/J-1, essai fini, impayé, carte) et « Ta semaine ».
import { passageCycle } from './_lib/cycle-mails.js';
import { passageInscrits } from './_lib/inscrits-mails.js';
import { passageFile, enfilerMail } from './_lib/mails-file.js';   // (24 déc., mails-lissage) la file des non vitaux, au passage `groupe`
import { passageBienvenue } from './_lib/bienvenue-mails.js';   // (23 déc., lancement) J+0, veille de fin d'essai, J+7
import { passageNouvelles } from './_lib/arrivee-mails.js';   // (24 déc., arrivee-client) « {site} est ouvert », lettre des nouveautés (opt-in)
import { semaineVendeur, calculerSemaine, ID_CHOIX as ID_CHOIX_SEMAINE_MAIL, ID_ENVOIS as ID_ENVOIS_SEMAINE_MAIL } from './_lib/bilan-semaine-mail.js';   // (16 nov.) abonnement sans surprise : 3 jours avant chaque prélèvement
import { passageClientsPartis } from './_lib/clients-partis.js';
import { passageSuppressionsPrevues } from './_lib/suppression-differee.js';   // (13 nov., lot 51) « Supprimer mon compte » : 30 jours de grâce
import { passageEffacementGratuits } from './_lib/effacement-gratuits.js';   // (22 déc.) Gratuits inactifs 3 mois : ÉCRIT, ÉTEINT (réglage `effacement_gratuits`)
// (8 nov.) Le bilan du mois par e-mail, pour qui l'a ACTIVÉ (api/_lib/bilan-mois.js).
import { bilanMoisVendeur, partBilan, prendrePartBilan, rendrePartBilan, ID_CHOIX as ID_CHOIX_BILAN_MOIS, ID_ENVOIS as ID_ENVOIS_BILAN_MOIS, MAIN_RESUME as MAIN_RESUME_MOIS } from './_lib/bilan-mois.js';
// (15 nov., lot argent-plus) Le bilan de fin de mois en NOTIFICATION, et les seuils de l'année (80 % puis 100 %).
import { passeBilanMoisPush, passeSeuilsPush, ID_BILAN_PUSH, ID_SEUILS, MAIN_ARGENT } from './_lib/argent-passes.js';
import { envoyerSmtp } from './_lib/smtp.js';
import { passagePartenaires, mailPartenaire } from './_lib/partenaires-connect.js';   // (22 déc.) créateurs : premier mois, versements Connect
import { tm, eurosMail, moisMail, dateMail } from './_lib/mail-textes.js';   // (23 déc.) les e-mails des virements créateurs
import { listeAVerser } from './_lib/parrainage-gains.js';
import { lireMentions } from './_lib/mentions-legales.js';
// (5 nov.) « Compte Vinted pas relu » : la règle (api/_lib/comptes-a-relire.js).
// (8 nov.) Un compte qui n'arrive plus ALORS QUE l'extension travaille : la règle (api/_lib/garde-capture.js).
import { notifierComptesRelies } from './_lib/compte-relie.js';
import { notifierModeration } from './_lib/moderation-notif.js';
import { notifierComptesBloques } from './_lib/compte-bloque-notif.js';
import { notifierAvisBas } from './_lib/avis-negatif.js';   // (11 nov.) le filet des avis négatifs
import { ventesAvecPrixPro } from './_lib/prix-pro.js';   // (16 nov. au soir) la règle Pro de l'app (deux prix)
import { demandesDuCron as demandesPrixAchat } from './_lib/prix-achat-demande.js';   // (11 nov., saisie rapide)
// (9 nov.) Le transporteur des anciens bordereaux, relu dans le texte de leur e-mail.
import { passeTransporteursAnciens, passeTransporteursPdf, reqPdf, avecRelus, REQ_RELUS, MAX_PDF_MATIN, BUDGET_PDF_MATIN_MS } from './_lib/transporteur-anciens.js';
import { pannesCapture, lireAppareils, decisionPannes, textePannes, CAT_CAPTURE, ID_MEMO_CAPTURE, SELECT_APPAREILS, PREFIXE_APPAREIL } from './_lib/garde-capture.js';
// (1er déc.) Le chien de garde de la fraîcheur : un FLUX cassé (ventes, achats… — le 404 du 23 nov.), une fois par incident.
import { passageFraicheur, LIGNE_FRAICHEUR } from './_lib/garde-fraicheur.js';
import { passageLecturesPanne, REQ_APPAREILS_PL, MEMO_LECTURES } from './_lib/lectures-panne.js';   // (24 déc.) « Lecture Vinted en panne » au propriétaire
import { estNuitParis } from './_lib/deco-notif.js';
import { comptesLbcLies, comptesVcLies } from '../src/comptesLies.js';
import { compteEcarte } from './_lib/ventes-regle.js';
// (9 nov., suites serveur) L'offre Solo / Pro du vendeur (la ligne `abonnements` rangée par le
// webhook, la règle d'api/_lib/plan-regle.js) : bilans et rappel des offres au prix mini.
import { regleDuVendeur, moteurEbayOuvert } from './_lib/plan-vendeur.js';
// (28 déc., lot v18-mcp) « Brancher Claude » : le serveur MCP en LECTURE SEULE (api/_lib/claude-mcp.js), servi ici parce que les
// lectures du bilan (`lireDonneesBilan`) vivent ici — aucune fonction `api/` de plus (12 au plus). L'accès : api/_lib/claude-acces.js.
import { verifierAcces, enteteNonAutorise } from './_lib/claude-acces.js';
import { traiterMcp, droitsDeRegle } from './_lib/claude-mcp.js';
import { prendreDebit, refuserTropVite } from './_lib/debit-vendeur.js';
import { venteHorsPlan, venteAutreHorsPlan, droitsDuPlan } from './_lib/plan-regle.js';
// (20 déc., offres 10/15/20) L'offre Extension n'ouvre ni compta ni statistiques : ses bilans (semaine, mois) ne partent
// pas. Le plan est celui de la ligne `abonnements` rangée par le webhook (`regleDuVendeur`) ; pas su ⇒ rien n'est coupé.
async function comptaFermee() {
  const r = await regleDuVendeur(proprietaireCourant()).catch(() => null);
  return !!(r && droitsDuPlan(r.plan).compta === false);
}
import { resumeDuSoir, offresVcDemain } from './_lib/resume-soir.js';
import { colisVintedDuSoir, colisEbayDuSoir, colisVcDuSoir, aDireCeSoir, memoColisApres, numerosDesColis } from './_lib/soir-colis.js';   // (16 nov., alerte-soir-colis)
import { redigerColisMatin } from './_lib/colis-rappel-textes.js';   // (7 déc., lot notifs-serveur) cinq langues
import { comptesARelire, dernieresCaptures, dateCapture, texteComptesARelire, decisionRelecture, cleComptesRelecture, CAT_RELECTURE, ID_MEMO_RELECTURE, SELECT_CAPTURES } from './_lib/comptes-a-relire.js';
// (6 nov., filet 4) La veille des plantages : le propriétaire prévenu d'un type JAMAIS VU (api/_lib/veille-plantages.js).
import { passageVeillePlantages, ID_MEMO_VEILLE, passageVeilleLenteurs, ID_MEMO_LENTEURS } from './_lib/veille-plantages.js';
import { passageErreursDuMatin, calculerErreursDuJour, ID_MEMO_ERREURS_MATIN } from './_lib/erreurs-du-jour.js';   // (24 déc., props 49-50) le résumé du matin au propriétaire
// (8 nov.) Les alertes de plantage restées en attente pendant l'heure de repos : dites ici.
import { vidangerAlertesPlantages } from './_lib/alertes-plantages.js';
import { noterPilotageDuJour } from './_lib/pilotage.js';
// (6 nov.) La purge à 30 jours du HTML d'origine des e-mails (api/_lib/email-html.js).
import { purgerHtml } from './_lib/email-html.js';
import { purgerQuarantaine } from './_lib/purge-quarantaine.js';   // (29 déc., RGPD) quarantaine bornée à 90 jours
import { purgerCandidatures } from './_lib/purge-candidatures.js';   // (29 déc., revue sécurité v18) candidatures créateur bornées à 12 mois
// (15 nov.) Le PDF d'un bordereau part quand la vente est finalisée ET l'argent reçu (api/_lib/purge-bordereaux.js).
import { passePurgeBordereaux, rpcPostgrest } from './_lib/purge-bordereaux.js';
// (6 nov., v36) Les temps réels des vendeurs (agrégats journaliers, api/_lib/mesures-terrain.js).
import { histosDesJours, purgerMesuresAnciennes } from './_lib/mesures-terrain.js';
import { proprietaireInstallation } from './_lib/signalement.js';
import { PROPRIETAIRE_NEUTRE } from './_lib/proprietaire-email.js';
import { reserverMemo } from './_lib/cas.js';   // (11 nov.) mémos par comparer-et-échanger
import { passerVendeurs, passerTour, creneauPassage, BUDGET_VENDEURS_MS, TEMPS_VENDEUR_MS, prendreBail, rendreBail } from './_lib/cron-lots.js';
import { modifierNeutre } from './_lib/neutre-cas.js';   // (11 nov., H14) le bail du passage
import { passageColisFrequent, MAX_LECTURES_VENDEUR, MAX_DEPARTS_VENDEUR, BUDGET_VENDEUR_MS, passageEtiquettes, MAX_PDF_VENDEUR_FREQUENT, BUDGET_ETIQUETTES_MS } from './_lib/colis-frequent.js';
// (9 nov.) Les sondes de vrm.center/statut et leurs incidents automatiques (api/_lib/statut-sondes.js).
import { passageSondes } from './_lib/statut-sondes.js';
import { prevenirAbonnes, ID_ABONNEMENT as ID_STATUT_ABO } from './_lib/statut-abonnes.js';   // (24 déc.) les vendeurs prévenus des pannes
export const BAIL_SONDES_MS = 4 * 60e3;   // (17 déc., S3-3) l'espacement minimal des passages des sondes
// (1er déc.) La sonde des captures : un type de lecture Vinted muet partout, une adresse morte (api/_lib/sonde-captures.js).
import { passageSondeCaptures, requetesLignes, REQ_REPONSES, REQ_DIAGS, ID_SONDE, NEUTRE as NEUTRE_SONDE, reqArretsLignes, reqArretTout } from './_lib/sonde-captures.js';
import { jourParis as jourParisSonde } from '../src/mesuresTerrain.js';
import { groupeProduction, SIGNAUX as SIGNAUX_PROD, ECHECS_COLIS, refusEnSerie, purgerErreursAnciennes } from './_lib/alertes-production.js';
import { pushConfigure } from './_lib/push.js';
import { fetchAvecDelai, lectureCommune, brancherMemoLectures } from './_lib/fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
// (11 nov., lot agent2-veille) Le contrôle de nuit (lecture seule) et la veille des chiffres.
import { controleVendeur, controleInstallation } from './_lib/controle-nuit.js';
// (7 déc.) Le garde-fou des bilans (semaine, mois, notification) : « — » pour les ventes à côté d'une activité prouvée
// ne part jamais ; noté dans `vrm_bilans_retenus` pour le contrôle de nuit.
import { incoherenceVentes, raisonRetenue, noterRetenu, leverRetenu, ID_RETENUS } from './_lib/bilan-coherence.js';
import { stripeApi, stripePret } from './_lib/stripe.js';
import { prefixeLike } from '../src/motifLike.js';
import { gabaritMail } from './_lib/mail-gabarit.js';   // (23 déc.) le préavis des créateurs part dans le gabarit de VRM (audit-gabarit-email G1)
import { CLE_ANNULEES_LUI, indexDecisions, annuleeParDecision, appliquerDecisions } from '../src/venteAnnuleeLui.js';   // (17 déc., lot-annule) SA décision « annulée sur Vinted », la règle de l'app (un seul fichier)
import { requeteVentesEmailSites, ventesEmailSites, venduDe, colisEmailAEnvoyer } from './_lib/ventes-email-sites.js';   // (10 déc.) ventes des autres sites par e-mail
import { lireLignesLitiges, ventesAvecLitigesLues } from './_lib/litige-fil.js';   // (28 déc.) l'état relu et le litige, la règle de l'app (une pose)
import { txnsAJour, ventesDouteuses, capsDesTxn } from './_lib/txns-a-jour.js';   // (29 déc., revue api-sécurité) le résumé « à expédier » relu : la pose du widget
// (7 nov.) Les e-mails de l'essai passent AVANT les vendeurs : après 60 s, aucun
// ne COMMENCE (le reste part le lendemain ; les vendeurs gardent leur temps).
const RELANCES_JUSQUA_MS = 60000;
// (14 déc., défaut 67) Le temps des clients partis dans le passage du matin (après : demain, l'ordre tourne).
const CLIENTS_PARTIS_MS = 40000;

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
// ⚠️ CLÉ DE SERVICE QUAND ELLE EXISTE. Ces routes tournent sur le serveur, sans
// vendeur connecté : à la seconde où la base est cloisonnée (RLS), la clé
// publique ne peut plus rien lire ni écrire et l'endpoint devient muet — c'est
// LE blocage qui empêchait d'activer le multi-vendeurs. On prend donc
// `SUPABASE_SERVICE_KEY` (variable d'environnement Vercel, jamais dans le
// dépôt) si elle est définie, et on retombe sur la clé publique tant qu'elle ne
// l'est pas : le comportement d'aujourd'hui reste identique.
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';
const HEADERS = { ...sbCle(SUPABASE_KEY) };
const VENDEURS_EN_PARALLELE = 8;
// (5 déc., chantier « milliers de vendeurs ») `?moment=groupe` enchaîne quatre passages (résumés,
// remises, republication programmée, « Vendu ! » des sites). Leurs budgets (240 + 120 + 60 + 90 s)
// dépassaient la durée de la fonction (300 s) : coupée net, la fin ne tournait jamais un jour de
// charge. Une ÉCHÉANCE COMMUNE : aucun vendeur ne commence après `GROUPE_ECHEANCE_MS` depuis le début
// de l'appel (la marge finit ceux en cours) ; les résumés gardent au plus `GROUPE_BUDGET_MS` pour
// laisser leur part aux trois autres.
export const GROUPE_ECHEANCE_MS = 240000;
export const GROUPE_BUDGET_MS = 120000;
// (5 déc., lot 1 « milliers de vendeurs ») LES RELANCES DU MATIN ET DU SOIR. Un passage ne sert
// que ~100-400 vendeurs (10 s chacun, 240 s) : GitHub relance `?relance=1` toutes les 30 min
// (.github/workflows/relances-matin.yml, relances-soir.yml). Le curseur du jour et le bail font
// qu'aucun vendeur n'est refait et que deux passages ne se chevauchent pas. Une relance ne refait
// AUCUNE tâche globale (e-mails de l'essai, Stripe, purges, sondes) : seulement les vendeurs.
// Hors de sa fenêtre (heure de Paris ; les crons GitHub glissent de 10-20 min), elle ne fait rien
// et le dit. Après 9 h (Paris), le rappel « du matin » ne part plus ce jour-là : il est noté.
// Le matin jusqu'à 10 h : une relance qui a glissé après 9 h fait encore le reste du travail du vendeur
// (eBay, transporteurs, contrôles) ; seul le rappel du matin est sauté (et noté).
export const FENETRES_RELANCE = Object.freeze({ matin: [5 * 60, 10 * 60], soir: [18 * 60, 21 * 60 + 30] });
export const HEURE_LIMITE_MATIN_MIN = 9 * 60;
export function heureParisMinutes(t = Date.now()) {
  const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t));
  const v = (k) => Number((p.find((x) => x.type === k) || {}).value);
  return v('hour') * 60 + v('minute');
}
export const dansFenetreRelance = (moment, t = Date.now()) => { const f = FENETRES_RELANCE[moment]; const m = heureParisMinutes(t); return !!f && m >= f[0] && m < f[1]; };

// Date du jour (et de demain) dans le fuseau de Paris, en 'YYYY-MM-DD'.
function parisDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); // 'YYYY-MM-DD'
}
// Trois états, jamais deux : la ligne (objet) · `null` = elle n'existe pas ·
// `undefined` = la base n'a pas répondu (« rien lu » ne vaut pas « rien »).
async function getRow(id) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${scoped(`app_data?id=eq.${encodeURIComponent(id)}&select=data`)}`, { headers: HEADERS });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    return (rows[0] && rows[0].data) || null;
  } catch (_) { return undefined; }
}
// ── MULTI-VENDEURS ────────────────────────────────────────────────────────────
// Ce cron tourne SANS vendeur connecté. Tant que la base n'était pas cloisonnée,
// il calculait UN total global et le poussait à tout le monde (`sendPushToAll`) :
// juste tant qu'il n'y a qu'un vendeur, faux dès qu'il y en a deux (le résumé de
// l'un part sur le téléphone de l'autre). On tourne donc une fois PAR vendeur,
// dans son contexte (`contexteVendeur`), et toutes les lectures/écritures se
// filtrent sur `owner` — exactement l'infra que le pipeline email utilise déjà.
//
// `scoped(path)` ajoute `owner=eq.<vendeur du tour>` ; vide hors boucle (base non
// cloisonnée) → URL inchangée, comportement d'aujourd'hui À L'IDENTIQUE.
function scoped(path) {
  const o = proprietaireCourant();
  return o ? path + (path.includes('?') ? '&' : '?') + `owner=eq.${encodeURIComponent(o)}` : path;
}
// La base sait-elle séparer les vendeurs ? 200 = oui · 400 (colonne absente) =
// non · tout le reste = PAS SU (`null`). ⚠️ Une panne prise pour « non » faisait
// basculer le cron en passe GLOBALE sur une base cloisonnée : les bordereaux de
// tous les vendeurs comptés ensemble, et le résumé poussé sans vendeur — le
// mélange que la boucle par vendeur existe pour empêcher. (push.js avait le même
// défaut, corrigé le 4 octobre.)
async function cloisonnee() {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?select=owner&limit=1`, { headers: HEADERS });
    if (r.ok) return true;
    if (r.status === 400) return false;
    return null;
  } catch (_) { return null; }
}
// Les vendeurs actifs = un `main` par vendeur (clé (owner,id)). La clé de service
// contourne RLS → on les voit tous. `null` si on ne peut pas énumérer (lecture en
// panne) → on ne devine pas, on ne pousse rien plutôt qu'un résumé mélangé.
async function ownersActifs() {
  const rows = await fetchPaginated('app_data?id=eq.main&select=owner');
  if (!rows) return null;
  const s = new Set();
  for (const r of rows) if (r && r.owner) s.add(String(r.owner));
  return [...s];
}
// Écrit un mémo de dédoublonnage POUR LE VENDEUR DU TOUR (clé (owner,id) quand on
// est cloisonné, `id` seul sinon). Sans ça, deux vendeurs partageraient le même
// `ship_reminder_dedup` et l'un ferait taire l'autre.
// (11 nov.) Les mémos qui décident d'un ENVOI se RÉSERVENT par comparer-et-échanger
// (`reserverDedup` ci-dessous) ; celui-ci reste l'écriture simple (lignes de travail).
async function ecrireDedup(id, data) {
  const o = proprietaireCourant();
  const row = o ? { owner: o, id, data } : withOwnerAll([{ id, data }])[0];
  const conflict = o ? 'owner,id' : conflictTarget('id');
  // Rend VRAI seulement si la base a confirmé : le bilan de la semaine ne part
  // QUE si son mémo est rangé (sinon il repartirait le lendemain — deux bilans).
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=${conflict}`, {
      method: 'POST',
      headers: { ...HEADERS, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([row]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; /* un mémo raté n'empêche pas le rappel suivant */ }
}
// (11 nov., M80/M81/B130) RÉSERVER le mémo AVANT d'envoyer (comparer-et-échanger) :
// deux passages simultanés ⇒ un seul envoie ; un mémo illisible ⇒ RIEN n'est
// envoyé (« pas su » ne vaut jamais « jamais envoyé »). Base pas cloisonnée
// (installation d'avant) : la lecture puis l'écriture d'avant, « pas su » compris.
async function reserverDedup(id, deja, nouveau) {
  const o = proprietaireCourant();
  if (o) return reserverMemo({ url: SUPABASE_URL, entetes: HEADERS, owner: o, id, deja, nouveau });
  const d = await getRow(id);
  if (d === undefined) return { reserve: false, raison: 'pas-su' };
  if (deja(d)) return { reserve: false, raison: 'deja' };
  return (await ecrireDedup(id, nouveau(d))) ? { reserve: true } : { reserve: false, raison: 'pas-su' };
}
// ⚠️ §4.5 — Supabase tronque à 1000 lignes SANS LE DIRE. Ce cron balaie
// `email_bord_*` et `harvest_%25_orders_sold` de TOUS les utilisateurs : à
// l'échelle, au-delà de 1000 lignes il en perdrait en silence → des vendeurs
// sans rappel d'expédition. On pagine, et `null` si une page échoue (jamais une
// demi-liste prise pour complète — même règle que `sbGetTout` côté app).
// (7 déc., banc des milliers) Pendant le passage d'UN vendeur (matin, soir), une lecture identique de SES lignes
// (`owner=eq.` posé par `scoped`) est faite une fois et partagée (`lectureCommune`, api/_lib/fetch-delai.js) :
// mesuré, le matin relisait jusqu'à 24 fois la même liste de suivis et 5 fois sa liste de ventes entière.
async function fetchPaginated(path) {
  if (/(^|[?&])owner=eq\./.test(String(path))) return lectureCommune('pag:' + path, () => fetchPaginatedBrut(path));
  return fetchPaginatedBrut(path);
}
async function fetchPaginatedBrut(path) {
  const out = []; const page = 1000;
  for (let from = 0; ; from += page) {
    if (from >= 500000) return null;   // (11 nov., familles-serveur) au plafond : « pas su », jamais une demi-liste — cron
    let r;
    // (7 nov.) Un ordre TOTAL : sans `order=`, une ligne peut sauter ou revenir d'une page à l'autre.
    try { r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${ordreStable(path)}`, { headers: { ...HEADERS, 'Range-Unit': 'items', Range: `${from}-${from + page - 1}` } }); }
    catch (_) { return null; }
    if (finALaFrontiere(r, from)) break;   // (11 nov.) 416 à une frontière exacte = fin de liste
    if (!r.ok) return null;
    let j; try { j = await r.json(); } catch (_) { return null; }
    if (!Array.isArray(j)) return null;
    out.push(...j);
    if (j.length < page) break;
  }
  return out;
}

// ── LE BILAN DE LA SEMAINE (api/_lib/bilan-semaine.js) ───────────────────────
// Une ligne de la base, projetée sur les seules clés voulues (§4.4 : `main`
// pèse ~200 Ko). Trois états : objet · `null` (absente) · `undefined` (pas su).
// (22 déc., précompte URSSAF eBay) Le registre `ebay_comptes`, PROJETÉ (`comptes` seulement : pseudo, clé, type LU, site —
// aucun jeton). Trois états : { comptes } · null (aucune ligne) · undefined (pas lu ⇒ un mois concerné part sans montant).
async function lireRegistreComptesEbay() {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${scoped('app_data?id=eq.ebay_comptes&select=comptes:data->comptes')}`, { headers: HEADERS });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    return rows[0] ? { comptes: Array.isArray(rows[0].comptes) ? rows[0].comptes : [] } : null;
  } catch (_) { return undefined; }
}
// (22 déc., Vinted comme eBay) Les profils Vinted PROJETÉS (pro ou pas, src/lectureProfils.js `SELECT_PROFILS`) : le précompte
// URSSAF ne couvre que les comptes PRO. Lecture ratée ⇒ undefined (types pas sus ⇒ « à vérifier », jamais deviné).
async function lireProfilsVinted() {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${scoped('app_data?' + SELECT_PROFILS)}`, { headers: HEADERS });
    if (!r.ok) return undefined;
    const rows = await r.json();
    return Array.isArray(rows) ? rows : undefined;
  } catch (_) { return undefined; }
}
async function getRowProjete(id, cles) {
  try {
    const sel = cles.map((k) => `${k}:data->${k}`).join(',');
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${scoped(`app_data?id=eq.${encodeURIComponent(id)}&select=${sel}`)}`, { headers: HEADERS });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    return rows[0] || null;
  } catch (_) { return undefined; }
}
// Les commandes eBay de TOUS ses comptes eBay actifs (9 octobre, plusieurs
// comptes par vendeur) : le registre `ebay_comptes` dit lesquels, chaque compte
// a SA ligne (`ebay_orders`, `ebay_orders_{clé}`). La MÊME règle que l'app et
// la route (`comptesActifs`, §11) : un compte déconnecté n'y entre plus.
// `null` = pas su (registre ou commandes illisibles) — jamais `[]` à sa place.
async function lireCommandesEbay() {
  return lireCommandesEbayServeur({
    lireLigne: getRowProjete, lireToutes: (p) => fetchPaginated(scoped(p)), comptesActifs, normaliserRegistre,
  });
}
// (2 nov., soir) + Vestiaire : « Colis fait » et les N° donnés aux annonces (src/numerosVestiaire.js).
// (16 nov., lot ecrans-restes) + `vrm_ventes_importees` : les ventes passées importées d'un autre outil (Paramètres →
// Importer) — comptées par le bilan comme dans l'app (`importees`, la même règle refabriquée, api/_lib/ventes-regle.js).
// (21 nov., lot personnel-compta) + `vrm_roles_comptes` : un compte PERSONNEL sort des totaux du bilan (src/rolesComptes.js).
// (15 déc., bilan du dimanche) + `vrm_benefice_jours` : la publication du bénéfice (Ventes, son propriétaire) — une clé
// PROJETÉE de `main`, jamais `select=data`.
const MAIN_BILAN = [MAIN_MOTS, 'vinted_accounts_hidden', 'vrm_roles_comptes', 'vinted_ship_done', 'vinted_bords_shipped', 'vrm_paires_dorment', 'vrm_lbc_colis_done', 'vrm_vc_colis_done', 'vrm_vc_numeros', 'vrm_vc_liens', 'vrm_comptes_exclus', 'vrm_ventes_importees', 'vrm_benefice_jours', 'vrm_cycle_decisions', 'vrm_ventes_perso', 'vrm_lbc_dates', 'vrm_lbc_liens', 'vrm_numerotation', CLE_ANNULEES_LUI];
const ensemble = (v) => new Set(Array.isArray(v) ? v.map(String) : []);
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// Lit tout ce que le bilan d'UN vendeur demande. Chaque source vaut `null`
// quand sa lecture a échoué — jamais `[]` à sa place (« rien lu » ≠ « rien »).
// (28 déc., matrice des états) Les ventes de chaque compte avec leur litige et l'état relu de leur transaction ; une lecture ratée ⇒ `null`.
function commandesEtatRelu(commandes, txn, litigesL) {
  const out = {};
  for (const [u, c] of Object.entries(commandes)) {
    // (28 déc., réunion des deux règles) LA pose de l'app (`ventesAvecLitigesLues` = `ventesEtatRelu`), l'heure de SA liste.
    const v = ventesAvecLitigesLues(c.orders, litigesL, txn, Date.parse(c.cap || ''));
    if (v === null) return null;
    out[u] = { ...c, orders: v };
  }
  return out;
}
async function lireDonneesBilan() {
  const [comptesL, m, panneau, lignes, lbcL, ebayL, txn, vcV, vcL, dep, regle, releveL, versConvL, versMailL, ventesMailSites] = await Promise.all([
    fetchPaginated(scoped('vinted_accounts?select=vinted_user_id,login')),
    getRowProjete('main', MAIN_BILAN),
    getRow('panel_accounts_off'),
    // Les ventes de chaque compte : la liste, le résumé « à expédier » posé par
    // l'extension, et QUAND elle a été lue (data.capturedAt — `updated_at` ment).
    fetchPaginated(scoped('app_data?id=like.harvest_%25_orders_sold&select=id,orders:data->payload->my_orders,txns:data->resume->txns,cap:data->>capturedAt')),
    getRowProjete('lbc_ventes', ['ventes']),
    lireCommandesEbay(),
    // Les dates de versement : trois scalaires par transaction (§4.4), paginé (§4.5).
    fetchPaginated(scoped('app_data?id=like.harvest_%25_txn_%25&select=tx:meta->>id,s:meta->>status,su:meta->>status_updated_at,it:meta->>item_id,ti:meta->>status_title,ss:meta->>ship_status_title,cap:meta->>capturedAt')),   // (29 déc.) + l'expédition relue (txns-a-jour) · (28 déc.) + intitulé et heure de lecture : l'état relu (api/_lib/litige-fil.js `ventesEtatRelu`)
    // (1er nov.) Les ventes Vestiaire et les liens de ses annonces (identité).
    getRowProjete('vc_ventes', ['ventes']),
    getRowProjete('vc_listings', ['liens']),
    // (8 nov.) Les départs prouvés chez le transporteur (api/_lib/depart-colis.js).
    fetchPaginated(scoped(`app_data?id=like.depart_*&select=${SELECT_DEPART_META}`)),
    // (9 nov., suites serveur) L'offre du vendeur : en Solo, les ventes des comptes d'achat
    // n'entrent dans aucun total (`compteEcarte`, 4e argument). `null` = pas su ⇒ rien bridé.
    regleDuVendeur(proprietaireCourant()).catch(() => null),
    // (14 nov., lot dates-versement) Les autres sources de la date de versement, les mêmes
    // lectures légères que l'app (`fetchVersementsVinted`) : relevé, conversation, e-mail.
    fetchPaginated(scoped('app_data?id=like.harvest_%25_releve_%25&select=id,l:data->lignes')),
    fetchPaginated(scoped('app_data?id=like.harvest_%25_versement_%25&select=tx:data->>tx,at:data->>at,src:data->>source,r:data->ret')),
    fetchPaginated(scoped('app_data?id=like.email_final_%25&data->>transaction=not.is.null&select=tx:data->>transaction,at:data->>receivedAt,r:data->ret')),
    // (10 déc.) Les ventes Leboncoin / eBay / Vestiaire lues dans leur e-mail (`vente_email_*`, scalaires projetés).
    fetchPaginated(scoped('app_data?' + requeteVentesEmailSites())),
  ]);
  const departs = Array.isArray(dep) ? departsParSuivi(dep) : null;
  // (8 nov., « à envoyer » prouvé) Les bordereaux (leur n° de suivi) et les preuves de départ :
  // le bilan compte les colis à envoyer avec la règle du widget et de Colis (§11).
  const [bordsB, preuves, mailsVentes, litigesL] = await Promise.all([
    lireBordsAvecRelus(BORD_COLIS),
    lirePreuvesDepart((p) => fetchPaginated(scoped(p)), (x) => avecSuiviDuSujet(relireLigneMeta(x))),
    // (8 nov.) Les e-mails de vente récents (scalaires `meta->>`, la requête de l'app).
    fetchPaginated(scoped(reqVentesEmail(Date.now()))),
    // (28 déc.) Les litiges lus dans les conversations (lignes légères, scalaires) : la même lecture que l'app.
    // (28 déc., réunion) + les conversations déjà rangées qui le disent (côté prouvé), la lecture de l'app (`lireLignesLitiges`).
    lireLignesLitiges((q) => fetchPaginated(scoped(`app_data?${q}`))).catch(() => null),
  ]);
  const comptes = Array.isArray(comptesL)
    ? comptesL.map((c) => ({ uid: String((c && c.vinted_user_id) || ''), login: String((c && c.login) || '') })).filter((c) => c.uid)
    : null;
  let commandes = null;
  if (Array.isArray(lignes)) {
    commandes = {};
    for (const l of lignes) {
      const um = String((l && l.id) || '').match(/^harvest_(.+?)_orders_sold$/);
      if (um) commandes[um[1]] = { orders: Array.isArray(l.orders) ? commandesStatutFr(l.orders) : [], txns: Array.isArray(l.txns) ? l.txns : null, cap: l.cap || null };
    }
    // (16 nov. au soir, décision de Julien, lot deux-prix-compter) Sur un compte Vinted PRO, la règle des
    // deux prix de l'app (`appliquerPrixPro`, src/vintedPro.js) est posée sur ses ventes AVANT le bilan :
    // liste > article de 2 € au plus ⇒ prix de l'article ; sinon à part, dit. Une règle (§5).
    const lireP = (q) => fetchPaginated(scoped(`app_data?${q}`));
    await Promise.all(Object.entries(commandes).map(async ([u, c]) => { c.orders = await ventesAvecPrixPro(u, c.orders, lireP); }));
  }
  const mm = m === undefined ? null : objet(m);
  // (17 déc., lot-annule) une vente qu'IL a dite « annulée sur Vinted » est « Commande annulée » pour le bilan, comme dans l'app.
  if (commandes && mm) { const idx = indexDecisions(mm[CLE_ANNULEES_LUI]); if (idx.size) for (const [u, c] of Object.entries(commandes)) c.orders = appliquerDecisions(c.orders, idx, u, c.cap); }
  // (28 déc., matrice des états) Le litige lu dans la conversation et l'état RELU de la transaction, posés sur chaque vente comme
  // dans l'app (api/_lib/litige-fil.js `ventesEtatRelu`, copie de src/litigeFil.js) : une vente en litige, en retour ou annulée
  // n'entre pas dans le Vendu du bilan. Transactions ou litiges pas lus ⇒ les ventes « pas su » (`null`), jamais comptées à l'aveugle.
  if (commandes) commandes = commandesEtatRelu(commandes, txn, litigesL);
  return {
    comptes, commandes,
    masquesTx: mm ? new Set() : null,   // (29 oct.) une vente ne se masque plus
    masquesComptes: mm ? ensemble(mm.vinted_accounts_hidden) : null,
    roles: mm ? objet(mm.vrm_roles_comptes) : null,   // (21 nov.) le rôle des comptes : « perso » hors des totaux
    exclusAutres: mm ? objet(mm.vrm_comptes_exclus) : null,
    panneau: panneau === undefined ? null : objet(panneau),
    regle: regle || null,
    lbc: lbcL === undefined ? null : Object.values(objet(lbcL && lbcL.ventes)),
    // Les colis Leboncoin et Vestiaire à poster (`txsAExpedier`) : les mêmes lignes.
    lbcVentes: lbcL === undefined ? null : (objet(lbcL && lbcL.ventes) || {}),
    vc: (vcV === undefined || vcL === undefined) ? null : { ventes: (vcV && vcV.ventes) || null, liens: (vcL && vcL.liens) || {}, auto: numerosVcAvecLiens((mm && mm.vrm_vc_numeros) || {}, mm && mm.vrm_vc_liens), fait: (mm && mm.vrm_vc_colis_done) || {}, departs },
    departs, bords: bordsB, preuves,
    // (29 déc., revue api-sécurité) Les états relus et les litiges : le résumé « à expédier » passe par la pose du widget.
    etatsTxn: Array.isArray(txn) ? txn : null, litiges: Array.isArray(litigesL) ? litigesL : null,
    mailsVentes: Array.isArray(mailsVentes) ? mailsVentes : null,
    ebay: ebayL,
    versements: versementsDeLignes(txn, releveL, versConvL, versMailL),
    // (27 déc.) SES choix que l'app applique : vente personnelle, date Leboncoin saisie, lien Leboncoin, numérotation.
    ventesPerso: mm ? objet(mm.vrm_ventes_perso) : null, datesLbc: mm ? objet(mm.vrm_lbc_dates) : null, liensLbc: mm ? objet(mm.vrm_lbc_liens) : null, numerotation: mm ? mm.vrm_numerotation || null : null,
    // (11 nov., saisie rapide) « Vendu ailleurs » et la table transaction → annonce (jamais un titre).
    decisions: mm && Array.isArray(txn) ? objet(mm.vrm_cycle_decisions) : null,   // table illisible ⇒ pas de dédoublonnage sûr ⇒ rien
    txItem: Array.isArray(txn) ? Object.fromEntries(txn.filter((r) => r && r.tx && r.it).map((r) => [String(r.tx), String(r.it)])) : {},
    // `null` = illisible (le bilan le NOMME) ; ligne absente = aucune vente.
    vestiaire: (vcV === undefined || vcL === undefined) ? null : ventesVcDe({ ventes: (vcV && vcV.ventes) || null, liens: (vcL && vcL.liens) || {}, auto: numerosVcAvecLiens((mm && mm.vrm_vc_numeros) || {}, mm && mm.vrm_vc_liens) }),
    main: mm,
    // (16 nov.) Ses ventes importées (un tableau ; absent ⇒ aucune). `main` illisible ⇒ `null`, le bilan le NOMME.
    importees: mm ? (Array.isArray(mm.vrm_ventes_importees) ? mm.vrm_ventes_importees : []) : null,
    // (10 déc.) La MÊME règle que l'app (api/_lib/ventes-email-sites.js) : la capture du même n° gagne, une capture pas sue ⇒
    // rien de ce site ; `null` = e-mails illisibles (rien d'ajouté, jamais un faux zéro).
    ...(() => { const l = ventesEmailDuBanc(ventesMailSites, lbcL, vcV, ebayL); return { ventesEmail: l, ventesEmailVendu: l ? venduDe(l) : [] }; })(),
  };
}

// « À expédier maintenant » : EXACTEMENT la composition du widget
// (api/widget.js) — le résumé posé par l'extension, sinon `aExpedier` sur les
// ventes, moins ce qu'il a coché « posté » ou masqué. Le banc
// `bancs/bilan-semaine.cjs` exécute les DEUX routes et exige le même nombre.
// (29 déc., revue api-sécurité) LA composition du nombre, une seule : le bilan, le matin ET le résumé du soir (qui oubliait
// les colis connus par e-mail : « 3 colis à envoyer » le soir quand le widget et le bilan en disaient 4).
const totalColis = (t) => t.vinted.size + (t.ebay ? t.ebay.total : 0) + (t.leboncoin ? t.leboncoin.total : 0) + (t.vestiaire ? t.vestiaire.total : 0) + (t.email ? t.email.total : 0);
function colisAExpedier(d, maintenant = Date.now()) {
  const t = txsAExpedier(d, maintenant);
  if (!t) return null;
  return totalColis(t);
}
// Un site illisible parmi ceux qui portent des colis : le nombre est « au moins ».
// (29 déc., revue api-sécurité) + les ventes connues par e-mail (illisibles ⇒ nommées) : la même liste que le widget.
// (31 déc.) LE TÉMOIN du garde-fou (bilan-coherence.js) : un colis « à vérifier » (limite passée, Vinted pas relu) n'est plus « à envoyer »,
// mais il PROUVE toujours des ventes — un bilan « Vendu : — » à côté de lui reste retenu, au lieu de passer pour « rien à dire ».
const colisAVerifier = (d, maintenant = Date.now()) => { const t = txsAExpedier(d, maintenant); return t && t.aVerifier ? t.aVerifier.size : 0; };
const colisManque = (t) => (t ? [!t.ebay && 'eBay', !t.leboncoin && 'Leboncoin', !t.vestiaire && 'Vestiaire', (!t.email || t.emailPasSu) && 'ventes par e-mail'].filter(Boolean) : []);
// Les transactions Vinted à expédier (un Set) et le résumé eBay (`null` =
// illisible) — la composition du widget, partagée par le bilan du lundi et le
// rappel du soir (§11 : une règle, deux lecteurs). `null` = pas su.
function txsAExpedier(d, maintenant = Date.now()) {   // (29 déc.) `maintenant` : l'heure du bilan (« à vérifier » se juge à cette heure)
  if (!d.commandes || !d.main || !Array.isArray(d.comptes)) return null;
  const vivants = new Set(d.comptes.map((c) => c.uid));
  const shipDone = objet(d.main.vinted_ship_done), bordsShipped = objet(d.main.vinted_bords_shipped);
  const masquees = new Set();   // (29 oct.) une vente ne se masque plus
  // (17 déc., lot-annule) une vente qu'IL a dite « annulée sur Vinted » (par SON n° de transaction) n'est plus à envoyer.
  const decisionsLui = indexDecisions(d.main[CLE_ANNULEES_LUI]);
  for (const t of decisionsLui.keys()) if (annuleeParDecision(decisionsLui, t)) masquees.add(String(t));
  // (8 nov.) + parti d'après le transporteur (le n° du bordereau de CETTE
  // transaction pris en charge, api/_lib/depart-colis.js — la règle de Colis).
  // (8 nov., « à envoyer » prouvé) LA RÈGLE DE COLIS (api/_lib/depart-vente.js) : + l'e-mail
  // du transporteur pour le n° EXACT du bordereau de CETTE transaction et le panneau de
  // l'extension. Une preuve illisible (`null`) manque, rien d'autre : le colis reste compté.
  const resume = new Set(); let resumeTrouve = false;
  const parTx = {};
  for (const [uid, l] of Object.entries(d.commandes)) {
    if (vivants.size && !vivants.has(uid)) continue;            // compte retiré : sa moisson reste en base
    if (Array.isArray(l.txns)) { resumeTrouve = true; for (const t of l.txns) resume.add(String(t)); }
    for (const o of l.orders) if (o && o.transaction_id != null) parTx[o.transaction_id] = o;
  }
  let txs = resumeTrouve ? [...resume] : Object.values(parTx).filter((o) => aExpedier(o)).map((o) => String(o.transaction_id));
  // ⚠️ (29 déc., revue api-sécurité) LE RÉSUMÉ RELU, la pose du widget (api/_lib/txns-a-jour.js) : une transaction relue APRÈS la
  // liste (annulée, retour, litige ouvert, colis parti) sort du compte — le même nombre que le widget et l'écran Colis.
  if (resumeTrouve) txs = txnsAJour(txs, d.etatsTxn === undefined ? null : d.etatsTxn, d.litiges === undefined ? null : d.litiges);
  // (7 déc., lot serveur) `txs` PASSÉ à la règle, comme le widget (api/widget.js) : sans lui, `ventesPartiesParPreuve`
  // ne consultait que les ventes qui ont un bordereau, une coche ou une date — une vente postée par QR (sans e-mail de
  // bordereau) puis FINALISÉE, ou dont l'e-mail du transporteur cite le n° de transaction, restait « à envoyer » au
  // rappel du matin, au résumé du soir et au bilan du lundi, quand le widget disait 0 (deux chiffres, une notion).
  const pr = d.preuves || {};
  const partisVinted = ventesPartiesParPreuve({ txs, bordsParTx: Array.isArray(d.bords) ? bordsDuVendeur(d) : {}, shipDone, bordsShipped,
    panelBordsDone: pr.panelBordsDone || {}, lignesEmail: pr.lignesEmail || null, departs: d.departs, entrants: pr.entrants || null, etiquettes: pr.etiquettes || null, finalisees: pr.finalisees || null,
    // (11 déc., colis-deduits) « <acheteur> a reçu sa commande » : la même règle que le widget et l'app.
    recuesLignes: pr.recues || null, acheteurs: pr.acheteurs || null,
    convParTx: Object.fromEntries(Object.values(parTx).filter((o) => o && o.conversation_id != null).map((o) => [String(o.transaction_id), String(o.conversation_id)])) });
  const pasPartie = (t) => !masquees.has(t) && !partisVinted.has(String(t));
  // (19 octobre) Les ventes eBay à poster comptent aussi — la MÊME règle que le
  // widget et l'app (`colisEbay`, §11). eBay illisible ⇒ le nombre Vinted seul,
  // dit « au moins » par l'appelant (jamais un total partiel présenté complet).
  const eb = resumeColisEbay(colisEbay(d.ebay));
  // (1er nov., audit A4) Leboncoin et Vestiaire : la règle de Colis
  // (`resumeColisSites`). Illisible ⇒ `null`, nommé par l'appelant.
  const autres = resumeColisSites({ lbc: d.lbcVentes, vc: d.vc, fait: d.main.vrm_lbc_colis_done });
  const vinted = new Set(txs.map(String).filter(pasPartie));
  // (8 nov.) + les ventes vues par e-mail dont le bordereau est là — le nombre de Ma journée et du widget.
  const vec = ventesEmailColis(d);
  for (const t of vec.txs) if (!masquees.has(String(t))) vinted.add(String(t));
  // (29 déc., revue api-sécurité) « À VÉRIFIER » (la règle `douteEnvoi` du widget) : limite d'envoi passée et Vinted pas relu
  // depuis ⇒ comptée à part, plus « à envoyer ». États des transactions pas lus ⇒ rien ne sort (pas su ne cache rien).
  const aVerifier = new Set();
  if (Array.isArray(d.etatsTxn)) {
    const capListe = {};
    for (const [uid, l] of Object.entries(d.commandes)) {
      if (vivants.size && !vivants.has(uid)) continue;
      const c = l.cap || null;
      if (Array.isArray(l.txns)) for (const t of l.txns) capListe[String(t)] = c;
      for (const o of l.orders) if (o && o.transaction_id != null) capListe[String(o.transaction_id)] = c;
    }
    for (const t of ventesDouteuses({ txs: [...vinted], ventesTx: ventesParTx(d), bordsTx: Array.isArray(d.bords) ? bordsDuVendeur(d) : {}, capListe, capsTxn: capsDesTxn(d.etatsTxn), maintenant })) { vinted.delete(t); aVerifier.add(t); }
  }
  // (10 déc.) + les colis Leboncoin / eBay connus PAR E-MAIL seulement (sûres, ni reçues, ni versées) ; pas su ⇒ rien ajouté.
  return { vinted, aVerifier, ebay: eb, leboncoin: autres.leboncoin, vestiaire: autres.vestiaire, email: colisEmailAEnvoyer(d.ventesEmail), emailPasSu: !!vec.pasSu };
}
// (8 nov.) LES VENTES VUES PAR E-MAIL DONT LE BORDEREAU EST LÀ (api/_lib/colis-ventes-email.js — les
// règles de l'app, importées telles quelles). Les listes lues ici sont ENTIÈRES (`orders`) : « n°
// absent de la liste » se juge sur elles ; leur lecture (`capturedAt`) date chaque compte. Une source
// illisible (e-mails, comptes, réglages, panneau) ⇒ aucune (pas su), jamais un colis inventé.
function ventesEmailColis(d) {
  if (!d || !d.commandes || !d.main || !Array.isArray(d.comptes)) return { txs: [], ventes: {}, pasSu: true };
  // (29 déc., revue api-sécurité) E-mails ou panneau illisibles : aucun colis ajouté, mais NOMMÉ (« au moins »), jamais complet.
  if (!Array.isArray(d.mailsVentes) || !d.panneau) return { txs: [], ventes: {}, pasSu: true };
  const vivants = new Set(d.comptes.map((c) => c.uid));
  const connues = [], lectures = {};
  for (const [uid, l] of Object.entries(d.commandes)) {
    if (vivants.size && !vivants.has(uid)) continue;
    connues.push(...txsDeCommandes(l.orders));
    const c = Date.parse(l.cap || '');
    if (Number.isFinite(c)) lectures[uid] = Math.max(lectures[uid] || 0, c);
  }
  const pr = d.preuves || {};
  return colisVentesEmailServeur({ mails: d.mailsVentes, comptes: [...vivants], masques: d.main.vinted_accounts_hidden, panneau: d.panneau, connues, lectures,
    bordsParTx: Array.isArray(d.bords) ? bordsDuVendeur(d) : {}, shipDone: objet(d.main.vinted_ship_done), bordsShipped: objet(d.main.vinted_bords_shipped),
    panelBordsDone: pr.panelBordsDone || {}, lignesEmail: pr.lignesEmail || null, departs: d.departs, entrants: pr.entrants || null, etiquettes: pr.etiquettes || null, finalisees: pr.finalisees || null });
}

// (7 déc., fix-mails-bilan-masse) Les DONNÉES de la notification du bilan (la sorte `bilanSemaine`, api/_lib/argent-notif.js) :
// des états et des nombres, jamais un nom de compte ni un identifiant. Un « Vendu » partiel NUL ⇒ « ventes pas toutes lues ».
function redactionSemaine(b, sem) {
  const v = b.vendu, r = b.recu, c = b.colis, dm = b.dorment;
  return {
    sorte: 'bilanSemaine', lundi: sem.lundi, dimanche: sem.dimanche,
    colis: c && (c.etat === 'su' || c.etat === 'partiel') && Number.isInteger(c.n) ? { n: c.n, auMoins: c.etat === 'partiel' } : null,
    vendu: v.etat === 'pas-su' || (v.etat === 'partiel' && !(v.n > 0)) ? { pasLu: true } : { n: v.n, eur: v.eur, auMoins: v.etat === 'partiel' },
    recu: r.etat === 'pas-su' ? null : { eur: r.eur, auMoins: r.etat === 'partiel' },
    dorment: dm && dm.etat === 'su' ? { n: dm.n, auMoins: !!dm.auMoins } : null,
    // (15 déc., bilan du dimanche) Le bénéfice brut (« — » = absent, jamais 0 €) et le NOMBRE de gestes (l'écran les nomme).
    benefice: b.benefice && (b.benefice.etat === 'su' || b.benefice.etat === 'partiel') && b.vendu && b.vendu.n > 0
      ? { eur: b.benefice.eur, n: b.benefice.n, nCout: b.benefice.nCout } : null,
    gestes: Array.isArray(b.gestes) ? b.gestes.length : null,
  };
}
// `soir` : le bilan du DIMANCHE SOIR (26 oct.). Il porte la semaine EN COURS
// mais sa clé de dédoublonnage est le lundi de cette semaine — exactement celle
// que le bilan du lundi matin utilisera le lendemain : un seul bilan part, le
// dimanche soir, et le lundi devient un rattrapage (si le dimanche a échoué).
async function bilanDeLaSemaine(maintenant = Date.now(), soir = false) {
  const sem = soir ? semaineCourante(maintenant) : semainePassee(maintenant);
  if (soir ? sem.jour !== 7 : sem.jour > 3) return null;          // soir → dimanche seul · matin → lundi (rattrapage mar/mer)
  const deja = await getRow('bilan_semaine_dedup');
  if (deja === undefined) return 'mémo illisible — rien envoyé';   // pas su ⇒ on ne risque pas un doublon
  if (deja && deja.semaine === sem.lundi) return 'déjà envoyé';
  if (!(await pushCategorieActive('bilan'))) return 'désactivé par le vendeur';
  if (await comptaFermee()) return 'offre sans compta — rien envoyé';
  const d = await lireDonneesBilan();
  // (7 déc., fix-mails-bilan-masse) La règle des e-mails : s'arrêter seulement si AUCUNE source ne porte une vente. Avant :
  // « aucun compte Vinted lié » ⇒ un vendeur Leboncoin, eBay ou Vestiaire seul ne recevait jamais son bilan (§2.11).
  if (aucuneSourceDeVente(d)) return 'aucun compte lié';
  const b = calculerBilan({
    ...d, colis: colisAExpedier(d, maintenant), colisAuMoins: colisManque(txsAExpedier(d, maintenant)).length > 0, colisManque: colisManque(txsAExpedier(d, maintenant)),
    dorment: d.main ? d.main.vrm_paires_dorment : null,
    debut: sem.debut, fin: sem.fin, seuilCapture: sem.seuilCapture, maintenant,
  });
  if (!bilanAEnvoyer(b)) return 'données illisibles — réessai demain';
  // (15 déc., « Bilan du dimanche », choix de Julien) Le bénéfice brut de la semaine et ses 3 gestes : `main` illisible ⇒
  // publication « pas sue » (`undefined`), jamais un bénéfice de 0 € ; les gestes ne se tirent que de faits LUS.
  b.benefice = beneficeSemaine(d.main ? (d.main.vrm_benefice_jours || null) : undefined, sem, b.vendu);
  b.gestes = gestesDuBilan(b);
  // (7 déc.) LE GARDE-FOU : « Vendu : — » à côté de colis à expédier ou d'e-mails de vente ⇒ rien ne part, le mémo
  // n'est pas pris (le passage suivant réessaie, jusqu'au mercredi), l'écart est noté pour le contrôle de nuit.
  const inc = incoherenceVentes({ vendu: b.vendu, colis: Number.isFinite(b.colis && b.colis.n) ? b.colis.n + colisAVerifier(d, maintenant) : null });
  if (inc) { await noterRetenu({ lire: getRow, ecrire: ecrireDedup, quoi: 'semaine-notif', periode: sem.lundi, inc, maintenant }); return raisonRetenue(inc); }
  // Le mémo AVANT l'envoi, et CONFIRMÉ : un bilan par semaine, jamais deux.
  // (7 déc., fix-mails-bilan-masse) RÉSERVÉ par comparer-et-échanger (`reserverDedup`, la règle des mémos d'envoi du 11 nov.).
  const notreAt = new Date(maintenant).toISOString();
  const res = await reserverDedup('bilan_semaine_dedup', (x) => !!(x && x.semaine === sem.lundi), (x) => ({ ...(x || {}), semaine: sem.lundi, at: notreAt, avant: (x && x.semaine) || null }));
  if (!res.reserve) return res.raison === 'deja' ? 'déjà envoyé' : 'mémo non écrit — rien envoyé';
  const t = texteBilan(b, sem, motsServeur(d.main && d.main[MAIN_MOTS], proprietaireCourant()));   // (11 nov.) « paire » / « article »
  // (7 déc., fix-mails-bilan-masse) Le texte REFAIT par la règle de rédaction (`bilanSemaine`, notif-redaction.js) dans la
  // langue du compte, le geste d'abord : le texte français ci-dessus n'est plus qu'un repli.
  const envoi = await sendPushToAll({ cat: 'bilan', title: t.titre, body: t.corps, tag: 'bilan-' + sem.lundi, url: DESTINATIONS.semaine({ lundi: sem.lundi }), redaction: redactionSemaine(b, sem) });   // (10 nov., lot BC) l'écran « Ma semaine », sur CETTE semaine
  // (7 déc., fix-mails-bilan-masse) Rien de remis NI rangé (appareils illisibles : base muette) ⇒ le mémo est RENDU (sous
  // condition : seulement s'il est encore le nôtre), pour que le lundi rattrape. L'idempotence du jour de `sendPushToAll`
  // protège d'un doublon.
  if (envoi && envoi.erreur === 'base-injoignable') {
    await modifierCas('bilan_semaine_dedup', (x) => (x && x.semaine === sem.lundi && x.at === notreAt ? { ...x, semaine: x.avant || null, at: notreAt, rendu: true } : undefined));
    return { semaine: sem.lundi, vendu: b.vendu.etat, recu: b.recu.etat, colis: b.colis.n, envoi: 'base-injoignable — mémo rendu, réessai' };
  }
  await leverRetenu({ lire: getRow, ecrire: ecrireDedup, quoi: 'semaine-notif' });
  // Le bilan rendu ne porte AUCUN montant (la réponse d'un cron se lit dans un
  // tableau de bord) : seulement les états, et le nombre de colis.
  return { semaine: sem.lundi, vendu: b.vendu.etat, recu: b.recu.etat, colis: b.colis.n, colisEtat: b.colis.etat || null, benefice: b.benefice.etat, gestes: b.gestes.map((g) => g.id), envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

// ── LES COLIS À RETIRER : « DERNIER JOUR » ET « À VÉRIFIER » (23 octobre) ────
// Julien : « que ça me prévienne dès qu'il y a une mise à jour d'un colis » ;
// « il ne doit plus y avoir de problème avec les retraits, je me suis déplacé
// pour rien ». Au cron du matin (10 h à Paris), pour CE vendeur :
//   · « 📍 Dernier jour pour retirer … » quand la date limite LUE dans l'e-mail
//     est aujourd'hui (heure de Paris) ;
//   · « Colis à vérifier : n°… » le jour où un colis passe sa date limite ou la
//     garde de son transporteur (29 oct. : plus « sans doute reparti » — seul le
//     transporteur ou Vinted le disent).
// LA règle de l'app (api/_lib/suivi-colis.js → `etatRetrait`, `gardeDe`, §11).
// Une fois par colis et par état : mémo `colis_retrait_dedup` lu en TROIS états
// (illisible ⇒ rien), écrit AVANT l'envoi et confirmé. Préférence « colis »
// coupée ⇒ rien ; abonnement coupé ⇒ rien (`sendPushToAll`) ; une lecture ratée
// (lignes de suivi, réglages, bordereaux) ⇒ rien. Jamais un colis retiré,
// reparti, coché « J'ai retiré », qu'il envoie, ou que l'app a dit fini.
// (29 oct.) + `vinted_pickup_done` : un colis que SEUL le transporteur dit
// disponible (aucun e-mail) n'est jamais rappelé si sa commande Vinted, reliée
// par son n° de suivi, est cochée « Je l'ai retiré » (la règle de l'app).
const MAIN_RETRAIT = ['vrm_colis_collected', 'vrm_colis_retirer', 'vinted_pickup_done', 'vinted_accounts_hidden'];   // (29 déc.) + comptes masqués : les colis arrivés depuis la photo (relectureRetraits)
const MEMO_RETRAIT_J = 60;
async function rappelsColisRetrait(maintenant = Date.now()) {
  const deja = await getRow('colis_retrait_dedup');
  if (deja === undefined) return 'mémo illisible — rien envoyé';
  if (!(await pushCategorieActive('colis'))) return 'désactivé par le vendeur';
  const r = await retraitsDuJour(maintenant, 0);
  if (typeof r === 'string') return r;
  // (13 nov.) + LA VEILLE : les colis dont la date limite LUE est demain (« 📍 Demain dernier jour · … »), une fois
  // par colis (clé `demain-{n°}`, par identité). Lecture ratée ⇒ rien de plus (le jour même reste).
  const r1 = await retraitsDuJour(maintenant, 1);
  const veille = typeof r1 === 'string' ? [] : r1.liste.filter((x) => x.etat === 'demain');
  const liste = [...r.liste, ...veille];
  const txsPar = new Map([...(typeof r1 === 'string' ? [] : r1.txsPar), ...r.txsPar]);
  const today = parisDate(0);
  const envoyes = objet(deja && deja.envoyes);
  const nouveaux = liste.filter((x) => !envoyes[x.cle]);
  if (!nouveaux.length) return { retrait: 'rien à dire', n: 0 };
  // Le mémo AVANT l'envoi, et CONFIRMÉ (purgé au-delà de 60 jours).
  const limiteMemo = parisDate(-MEMO_RETRAIT_J);
  const memo = {};
  for (const [k, v] of Object.entries(envoyes)) if (String(v) >= limiteMemo) memo[k] = v;
  for (const x of nouveaux) memo[x.cle] = today;
  if (!(await ecrireDedup('colis_retrait_dedup', { envoyes: memo, at: new Date(maintenant).toISOString() }))) return 'mémo non écrit — rien envoyé';
  let envoi = null;
  // (3 nov.) « Colis à vérifier » ne sonne plus : un délai dépassé ne dit pas où
  // est le colis (mesuré le 29 oct. : 5 sur 5 avaient été retirés) — ce n'est
  // pas un fait. Il reste dans Colis → « à vérifier ». Seul « dernier jour » sonne.
  // (26 déc., Julien) UNE par point et par jour : les colis du même point au même dernier jour sonnent ensemble (le premier nommé, « + 2 ») — seulement
  // ceux dont l'achat est PROUVÉ par leur n° : un colis que rien ne nomme garde son rappel à lui, avec son n°.
  const parPoint = new Map();
  for (const y of nouveaux.filter((z) => z.etat === 'dernier' || z.etat === 'demain')) { const k = y.lieu && txUniqueDe(txsPar, y.suivi) ? [y.etat, y.limite || '', String(y.lieu).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()].join('|') : y.cle; if (!parPoint.has(k)) parPoint.set(k, []); parPoint.get(k).push(y); }
  for (const groupe of parPoint.values()) {
    const x = groupe.length > 1 ? { ...groupe[0], article: `${groupe[0].article || 'Colis ' + nomTransporteurSuivi(groupe[0].transporteur)} + ${groupe.length - 1}`, code: '' } : groupe[0];
    const t = texteRappelRetrait(x);
    // (7 déc., lot notifs-serveur) L'ÉCHÉANCE est toujours dite : l'heure LUE, sinon la fin du jour limite (Paris).
    // Sans elle, un jour calme rangeait « Dernier jour » jusqu'au lendemain (colis reparti). Le texte se refait dans
    // la langue du vendeur (`redaction`) ; rangé pour plus tard, il dit le JOUR en clair, jamais « aujourd'hui ».
    const echeance = x.limiteAt || finDuJourParis(x.limite) || null;
    envoi = await sendPushToAll({ cat: 'colis', evt: 'retirer', title: t.title, body: t.body, echeance, tag: 'retrait-' + x.cle, url: DESTINATIONS.retrait({ suivi: x.suivi, tx: txUniqueDe(txsPar, x.suivi) }),
      // (29 déc., revue colis) Groupés : l'article du PREMIER et le nombre des autres, la sorte écrit « Parcel Mondial Relay + 2 »
      // dans la langue du compte (avant : « Colis Mondial Relay + 2 », le français passait tel quel).
      redaction: { sorte: 'retrait', etat: x.etat, article: groupe.length > 1 ? (groupe[0].article || '') : (x.article || ''), autres: groupe.length - 1, transporteur: nomTransporteurSuivi(x.transporteur), lieu: lieuCourt(x.lieu), code: String(x.code || '').trim(), suivi: x.suivi, limite: x.limite || '', limiteAt: x.limiteAt || null } });
  }
  // Aucun n° de suivi ni lieu dans la réponse d'un cron : des nombres.
  return { retrait: 'envoyé', dernier: nouveaux.filter((x) => x.etat === 'dernier').length, veille: nouveaux.filter((x) => x.etat === 'demain').length, aVerifier: nouveaux.filter((x) => x.etat === 'a_verifier').length,
    envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}
// La transaction d'un colis quand elle est UNIQUE (sinon '' : l'écran s'ouvre sur la colonne).
const txUniqueDe = (txsPar, suivi) => { const t = txsPar.get(suivi); return t && t.size === 1 ? [...t][0] : ''; };
// (10 nov., lot AT) LES COLIS À RETIRER D'UN JOUR, la règle du matin (`rappelsRetraitDuJour`)
// partagée avec le résumé du soir : `jourCible` 0 = aujourd'hui (« dernier jour », « à vérifier »),
// 1 = demain (« demain » : la date limite LUE tombe demain). Rend { liste, txsPar } ou la
// raison (texte) d'une lecture ratée — « pas su » n'annonce rien.
async function retraitsDuJour(maintenant = Date.now(), jourCible = 0) {
  // (revue du 23 oct., n° 2) Les scalaires dont la règle partagée a besoin pour
  // RELIRE une ligne comme l'app (code, QR, extraits gardés, date de l'e-mail).
  // (24 oct.) + le statut lu chez le TRANSPORTEUR (lignes `transp_*`, scalaires) :
  // un colis retiré ou reparti chez lui ne reçoit aucun rappel ; illisible ⇒
  // « pas su » ⇒ rien n'est envoyé (un « dernier jour » pour un colis retiré
  // ferait courir pour rien).
  const [lignes, m, bords, transp0] = await Promise.all([
    // (29 déc., revue colis) + « transit » : relue, une ligne peut devenir « à retirer » (code + date
    // limite lus) ; `rappelsRetraitDuJour` ne garde que « available » APRÈS la relecture.
    fetchPaginated(scoped(`app_data?id=like.email_track_*&meta->>status=in.(available,transit,delivered,retour,info)&select=${SELECT_SUIVI_META}`)),
    getRowProjete('main', MAIN_RETRAIT),
    fetchPaginated(scoped(`app_data?id=like.${prefixeLike('email_bord_')}&select=suivi:meta->>suivi`)),
    fetchPaginated(scoped(`app_data?id=like.transp_*&select=${SELECT_TRANSP_META}`)),
  ]);
  if (!Array.isArray(lignes) || m === undefined || !Array.isArray(bords) || !Array.isArray(transp0)) return 'lecture ratée — rien envoyé';
  // (29 oct.) Toutes les lignes, quel que soit leur âge : une ligne finie qu'on
  // ne lirait plus ferait revenir un colis RETIRÉ (rien lu ≠ pas fini).
  const transp = transp0.map(ligneTranspDeMeta).filter(Boolean);
  const mm = objet(m);
  const pub = objet(mm.vrm_colis_retirer);
  const today = parisDate(0);
  const entree = {
    lignes, collectes: Array.isArray(mm.vrm_colis_collected) ? mm.vrm_colis_collected : [],
    envoyes: bords.map((b) => b && b.suivi).filter(Boolean), finis: Array.isArray(pub.finis) ? pub.finis : [],
    maintenant, aujourdhui: today, transp,
    cocheTx: new Set(Object.keys(objet(mm.vinted_pickup_done)).map(String)),
  };
  // (revue du 23 oct., n° 3) LA FIN D'UN ACHAT, LUE ICI — pas seulement dans la
  // publication de l'app (`finis`) : absente (app pas ouverte depuis) ou plus
  // ancienne qu'une capture des achats, « pas su » valait « pas fini », et
  // « 📍 Dernier jour pour retirer » partait pour un colis déjà retiré. La
  // commande d'un colis se trouve par IDENTITÉ (code de retrait, n° de suivi),
  // sa fin par la règle de l'app (`finDeCommandeAchat`). Ces lectures ne partent
  // que s'il y a un rappel à envoyer ; ratées ⇒ rien n'est envoyé.
  const candidats = rappelsRetraitDuJour({ ...entree, jourCible });
  if (!candidats.length) return { liste: [], txsPar: new Map() };
  const [relaisRow, suivisV, suivisM] = await Promise.all([
    getRow('panel_colis_relais'),
    fetchPaginated(scoped('app_data?id=like.harvest_%25_suivi_%25&select=id,tx:meta->>tx,suivi:meta->>suivi,sv:meta->>suivisVinted,sl:meta->>suivisLusAt')),
    fetchPaginated(scoped('app_data?id=like.colis_suivi_%25&select=id,suivi:meta->>suivi,tx:meta->>tx,uid:meta->>uid')),
  ]);
  const liens = liensDesLignes(suivisV, suivisM);
  const relais = relaisRow === undefined ? null : objet(relaisRow);
  if (liens === null || relais === null) return 'lecture ratée — rien envoyé';
  const txsPar = new Map();
  for (const x of candidats) { const t = txDuColis({ suivi: x.suivi, code: x.code }, relais, liens); txsPar.set(x.suivi, t); }
  const tousTx = [...new Set([...txsPar.values()].flatMap((t) => (t ? [...t] : [])))].filter((t) => /^\d{3,20}$/.test(t));
  let achats = [], etats = new Map(), retours = null;
  // (13 nov.) La conversation d'une commande est aussi une identité (la jonction de l'écran) :
  // les commandes sont lues pour elle aussi, pour le nom de la paire.
  if (tousTx.length || candidats.some((x) => x.conv)) {
    // (15 nov.) + les BORDEREAUX DE RETOUR de ces achats (`email_bordretour_{tx}`, scalaires `meta->>` seulement) :
    // un achat en retour n'est jamais « à retirer » (api/_lib/suivi-colis.js `txAchatsEnRetour`, la règle de l'app).
    const [a, e, br, dm] = await Promise.all([
      fetchPaginated(scoped('app_data?id=like.harvest_%25_orders_purchased&select=id,orders:data->payload->my_orders,txns:data->resume->txns')),
      fetchPaginated(scoped(`app_data?id=like.harvest_%25_txn_%25&meta->>id=in.(${tousTx.join(',')})&select=tx:meta->>id,s:meta->>status,ss:meta->>ship_status_title`)),
      fetchPaginated(scoped('app_data?id=like.email_bordretour_%25&select=transaction:meta->>transaction,sens:meta->>sens')),
      fetchPaginated(scoped('app_data?id=like.email_retourdemande_%25&select=conv:meta->>conv,sens:meta->>sens')),
    ]);
    if (!Array.isArray(a) || !Array.isArray(e) || !Array.isArray(br) || !Array.isArray(dm)) return 'lecture ratée — rien envoyé';
    achats = a; retours = txAchatsEnRetour(br, { demandes: dm, achats: a.flatMap((row) => (Array.isArray(row && row.orders) ? row.orders : [])) });
    for (const r of e) if (r && r.tx && r.s != null && Number.isFinite(Number(r.s))) etats.set(String(r.tx), { s: Number(r.s), ss: String(r.ss || '') });
  }
  const liste = rappelsRetraitDuJour({ ...entree, liens, jourCible,
    finParCommande: ({ suivi, code }) => finDesTransactions(txDuColis({ suivi, code }, relais, liens), achats, etats, retours) });
  // (13 nov., Julien : « avec le n° de suivi on va voir quelle paire est à l'intérieur ») LE NOM DE
  // LA PAIRE : la commande reliée par IDENTITÉ — la jonction de l'écran (api/_lib/commande-colis.js :
  // conversation, n° de suivi, code de retrait), jamais le titre, le lieu ou la date (§5). Les
  // commandes sont celles déjà lues ci-dessus (projection `my_orders`, aucune lecture de plus).
  // Personne ⇒ l'article de l'e-mail de CE colis, sinon « Colis {transporteur} ».
  if (achats.length) {
    const flat = achatsDesLignes(achats);
    const j = { achats: flat, index: indexDesLiens(liens), txParCode: txParCodeDe(relais), achatParTx: new Map(flat.map((o) => [String(o.transaction_id), o])) };
    for (const x of liste) x.article = titreDuColis(commandeDuColisRegle({ suivi: x.suivi, code: x.code, conv: x.conv }, j), x.article);
  }
  return { liste, txsPar };
}

// ── OFFRE AU-DESSUS DE TON PRIX MINI (27 oct., demande de Julien) ───────────
// Il pose un « prix mini » à côté du N° (vinted_annonce_numeros[id].min) ; dès
// qu'une offre le dépasse, on le prévient sur le téléphone pour qu'il l'accepte
// en 1 tap dans VRM. RIEN n'est accepté tout seul — c'est son tap qui vend (§3).
// DÉTECTION SERVEUR, app fermée : les offres vivent dans les conversations
// captées par l'extension, les planchers dans `main`. Vinted ne donne aucun
// signal instantané : c'est le cron QUOTIDIEN (le bandeau in-app reste
// l'instantané). Dédoublé par identité de l'offre (`offer_request_id`).
const OFFRES_MINI_FILTRE = 'data->payload->conversation->messages=cs.' + encodeURIComponent(JSON.stringify([{ entity_type: 'offer_request_message', entity: { status: 10 } }]));
// (7 nov., audit « 1 000 vendeurs ») LA LECTURE RÉDUITE. Le filtre `cs` ouvre
// le JSON de CHAQUE conversation du vendeur (des milliers à l'échelle). Sans
// migration, on borne ce que la base examine et renvoie par deux filtres :
//   · la DATE de capture, scalaire déjà copié dans `meta` (déclencheur de la
//     migration 004) : seules les conversations captées depuis
//     `OFFRES_MINI_JOURS` jours. Rien n'est perdu : le cron passe chaque jour et
//     chaque offre est dédoublée par son identité — une offre captée il y a plus
//     d'une semaine a déjà eu ses passages (et une offre Vinted de cet âge a expiré) ;
//   · l'ARTICLE : seulement les conversations des annonces qui ont un prix mini
//     (`item_id=in.(…)`, identifiants numériques seuls), quand il y en a au plus
//     `OFFRES_MINI_ARTICLES_MAX` (au-delà l'URL serait trop longue : filtre de date seul).
// Ce qu'une migration apporterait (pas faite ici) : copier dans `meta` l'item et
// un témoin « offre en attente » des lignes `harvest_*_conv_*` (comme pour les
// transactions), pour que la base ne décompresse plus aucun `data`.
const OFFRES_MINI_JOURS = 7;
const OFFRES_MINI_ARTICLES_MAX = 200;
export function filtresOffresMini(planchers, maintenant = Date.now()) {
  const depuis = new Date(maintenant - OFFRES_MINI_JOURS * 86400000).toISOString();
  const ids = [...planchers.keys()].map(String).filter((x) => /^\d{1,20}$/.test(x));
  const parArticle = ids.length && ids.length <= OFFRES_MINI_ARTICLES_MAX ? `&data->payload->conversation->transaction->>item_id=in.(${ids.join(',')})` : '';
  return `meta->>capturedAt=gte.${encodeURIComponent(depuis)}${parArticle}`;
}
// Copie FIDÈLE de `offreEnAttenteDe` (src/App.jsx, §11) : le serveur ne peut pas
// importer App.jsx. `scripts/bancs/offres-mini-push.cjs` EXÉCUTE la règle, et
// l'audit compare au besoin. Toute dérive = deux chiffres pour une notion.
function offreCouranteServeur(opp, msgs) {
  let d = null;
  for (const m of (Array.isArray(msgs) ? msgs : [])) {
    if (!m || m.entity_type !== 'offer_request_message') continue;
    const e = m.entity || {};
    if (opp != null && (e.user_id == null || String(e.user_id) !== String(opp))) continue;
    if (e.current === false || e.status !== 10) continue;
    if (/accept|refus|reject|expir|annul|cancel|retir/i.test(String(e.status_title || ''))) continue;
    const px = e.price && (e.price.amount != null ? e.price.amount : e.price);
    const prix = Number(String(px == null ? '' : px).replace(',', '.'));
    if (!isFinite(prix) || prix <= 0 || e.offer_request_id == null) continue;
    d = { prix, oid: String(e.offer_request_id) };
  }
  return d;
}
async function rappelsOffresMini(maintenant = Date.now()) {
  if (!(await pushCategorieActive('offremini'))) return 'désactivé par le vendeur';
  const main = await getRowProjete('main', ['vinted_annonce_numeros']);
  if (main === undefined) return 'main illisible — rien envoyé';           // « pas su » ⇒ on ne pousse pas
  const nums = (main && main.vinted_annonce_numeros) || {};
  const planchers = new Map();                                              // item_id → prix mini
  for (const [id, e] of Object.entries(nums)) {
    const v = e && e.min != null ? Number(String(e.min).replace(',', '.')) : NaN;
    if (isFinite(v) && v > 0) planchers.set(String(id), v);
  }
  if (!planchers.size) return 'aucun prix mini posé';
  const rows = await fetchPaginated(scoped(`app_data?id=like.harvest_%25_conv_%25&${filtresOffresMini(planchers, maintenant)}&${OFFRES_MINI_FILTRE}&select=id,opp:data->payload->conversation->opposite_user->>id,item:data->payload->conversation->transaction->>item_id,msgs:data->payload->conversation->messages`));
  if (rows === null) return 'conversations illisibles — rien envoyé';       // « pas su » ⇒ rien
  // (9 nov., suites serveur) SOLO : les offres d'un compte d'achat sont hors de son offre
  // (api/_lib/plan-regle.js : « ventes, annonces, colis à envoyer, offres et compta » du
  // compte vendeur). Le compte = celui de la LIGNE (`harvest_{uid}_conv_{id}`, une identité).
  // Offre illisible (`null`) ⇒ rien n'est bridé.
  const regle = await regleDuVendeur(proprietaireCourant()).catch(() => null);
  const auMini = [];
  const convDe = new Map();   // offre → sa conversation (l'identité de la LIGNE, harvest_{uid}_conv_{id})
  for (const r of rows) {
    const item = r && r.item != null && r.item !== '' ? String(r.item) : null;
    if (!item || !planchers.has(item)) continue;
    const cpt = /^harvest_(\d+)_conv_/.exec(String((r && r.id) || ''));
    if (cpt && venteHorsPlan(regle, cpt[1])) continue;
    const off = offreCouranteServeur(r && r.opp != null ? r.opp : null, r && r.msgs);
    if (off && off.prix >= planchers.get(item)) { auMini.push(off.oid); const m = /^harvest_(\d+)_conv_(\d+)$/.exec(String((r && r.id) || '')); if (m) convDe.set(off.oid, { compte: m[1], conv: m[2] }); }
  }
  const deja = await getRow('offres_mini_dedup');
  if (deja === undefined) return 'mémo illisible — rien envoyé';            // « pas su » ⇒ rien
  const vus = new Set(Array.isArray(deja && deja.oids) ? deja.oids : []);
  const nouveaux = [...new Set(auMini)].filter((o) => !vus.has(o));
  if (!nouveaux.length) return auMini.length ? 'déjà notifiées' : 'aucune offre au-dessus du mini';
  const garde = [...vus, ...nouveaux].slice(-400);                          // mémo borné
  if (!(await ecrireDedup('offres_mini_dedup', { oids: garde, at: new Date(maintenant).toISOString() }))) return 'mémo non écrit — rien envoyé';
  const n = nouveaux.length;
  // Une seule offre ⇒ sa conversation, ouverte, avec la carte d'offre ; plusieurs ⇒ le filtre « Offres ».
  const uneSeule = n === 1 ? (convDe.get(nouveaux[0]) || null) : null;
  // (revue du 5 nov.) Une seule offre ⇒ cible=offre : SA conversation ouverte ET la carte de l'offre en évidence.
  const envoi = await sendPushToAll({
    ...texteOffresMini(n),
    tag: 'offremini', url: n === 1 && uneSeule ? DESTINATIONS.offre(uneSeule) : DESTINATIONS.offres() });
  return { offremini: 'envoyé', n, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

// ── COMPTE VINTED PAS RELU DEPUIS PLUS DE 24 H (5 nov.) ─────────────────────
// Au passage du MATIN seulement, pour CE vendeur : les comptes Vinted gardés
// dans les totaux dont la dernière lecture a plus de 24 h, nommés, avec le geste
// (api/_lib/comptes-a-relire.js, les règles de l'app). UNE notification par
// jour au plus : mémo `relecture_rappel_dedup` lu en trois états (illisible ⇒
// rien), écrit AVANT l'envoi et confirmé. Famille « Rappels » coupée ⇒ rien ;
// heures calmes ⇒ rangée dans le centre, pas sonnée (`sendPushToAll`). Une
// lecture ratée (comptes, réglages, lignes captées) ⇒ rien : « pas su » ne
// nomme personne. Seulement des scalaires (§4.4), paginés (§4.5).
async function rappelComptesARelire(maintenant = Date.now(), dejaEnPanne = new Set()) {
  if (!(await pushCategorieActive(CAT_RELECTURE))) return 'désactivé par le vendeur';
  const [comptesL, m, panneau, etats, noirs, lignes] = await Promise.all([
    fetchPaginated(scoped('vinted_accounts?select=vinted_user_id,login')),
    getRowProjete('main', ['vinted_accounts_hidden']),
    getRow('panel_accounts_off'),
    getRowProjete('panel_comptes_etat', ['comptes']),
    getRowProjete('vrm_blocked_accounts', ['uids']),
    fetchPaginated(scoped(`app_data?id=like.harvest_%25&meta->>supprime=is.null&select=${SELECT_CAPTURES}`)),
  ]);
  if (!Array.isArray(comptesL) || m === undefined || panneau === undefined || etats === undefined || noirs === undefined || !Array.isArray(lignes)) return 'lecture ratée — rien envoyé';
  const liste = comptesARelire({
    comptes: comptesL,
    captures: dernieresCaptures(lignes),
    masques: ensemble(m && m.vinted_accounts_hidden),
    panneau: objet(panneau),
    etats: objet(etats && etats.comptes),
    supprimes: ensemble(noirs && noirs.uids),
    maintenant,
  });
  // (8 nov.) Un compte déjà nommé par l'alerte de panne (même passage) ne sonne pas deux fois.
  if (Array.isArray(liste) && dejaEnPanne.size) for (let i = liste.length - 1; i >= 0; i--) if (dejaEnPanne.has(liste[i].uid)) liste.splice(i, 1);
  const today = parisDate(0);
  const memo = liste && liste.length ? await getRow(ID_MEMO_RELECTURE) : null;
  const d = decisionRelecture({ liste, memo, jour: today });
  if (!d.envoyer) return { relecture: d.raison, n: Array.isArray(liste) ? liste.length : null };
  if (!(await ecrireDedup(ID_MEMO_RELECTURE, { jour: today, n: liste.length, uids: cleComptesRelecture(liste), at: new Date(maintenant).toISOString() }))) return 'mémo non écrit — rien envoyé';
  const t = texteComptesARelire(liste);
  const envoi = await sendPushToAll({ cat: CAT_RELECTURE, ...t, tag: 'relecture-' + today, url: DESTINATIONS.comptes() });
  // Aucun pseudo dans la réponse d'un cron : un nombre.
  return { relecture: 'envoyé', n: liste.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

// ── UN COMPTE QUI N'ARRIVE PLUS, ALORS QUE L'EXTENSION TRAVAILLE (8 nov.) ───
// Matin ET soir, pour CE vendeur. Les extensions 5.327+ publient leur appareil
// (`ext_appareil_*` : version, envois réussis/refusés, comptes lus) ; un compte
// Vinted, Leboncoin ou Vestiaire pas relu depuis plus de 12 h ALORS QU'un
// appareil a travaillé sur ce site depuis moins de 12 h — et l'a VU ouvert, ou
// a vu son dernier envoi REFUSÉ — est une panne (api/_lib/garde-capture.js,
// la règle de l'app). UNE notification par panne (mémo `capture_panne_dedup`,
// clé site:compte:dernière relecture), famille « Rappels », heures calmes et
// plafond de `sendPushToAll`. Toute lecture ratée ⇒ rien (« pas su »). Aucun
// appareil actif ⇒ rien (le rappel « pas relu depuis 24 h » reste le filet).
// Rend { bilan, uids } : les comptes Vinted en panne (le rappel de 24 h se tait pour eux).
async function rappelPannesCapture(maintenant = Date.now()) {
  const vide = (b) => ({ bilan: b, uids: new Set() });
  if (!(await pushCategorieActive(CAT_CAPTURE))) return vide('désactivé par le vendeur');
  const rowsApp = await fetchPaginated(scoped(`app_data?id=like.${PREFIXE_APPAREIL}%25&select=${SELECT_APPAREILS}`));
  const appareils = lireAppareils(rowsApp, maintenant);
  if (!appareils) return vide('appareils illisibles — rien envoyé');
  if (!appareils.some((a) => maintenant - a.at <= 12 * 3600e3)) return vide('aucun appareil actif');
  const [comptesL, m, panneau, etats, noirs, lignes, lbcA, lbcL, vcS, vcL, vcV] = await Promise.all([
    fetchPaginated(scoped('vinted_accounts?select=vinted_user_id,login')),
    getRowProjete('main', ['vinted_accounts_hidden']),
    getRow('panel_accounts_off'),
    getRowProjete('panel_comptes_etat', ['comptes']),
    getRowProjete('vrm_blocked_accounts', ['uids']),
    fetchPaginated(scoped(`app_data?id=like.harvest_%25&meta->>supprime=is.null&select=${SELECT_CAPTURES}`)),
    getRowProjete('lbc_accounts', ['accounts']),
    getRowProjete('lbc_listings', ['lectures']),
    getRowProjete('vc_session', ['id', 'at', 'comptes']),
    getRowProjete('vc_listings', ['capturedAt']),
    getRowProjete('vc_ventes', ['capturedAt']),
  ]);
  if (!Array.isArray(comptesL) || m === undefined || panneau === undefined || etats === undefined || noirs === undefined || !Array.isArray(lignes)
    || lbcA === undefined || lbcL === undefined || vcS === undefined || vcL === undefined || vcV === undefined) return vide('lecture ratée — rien envoyé');
  const caps = dernieresCaptures(lignes) || {};
  // (11 déc.) la date de la liste des VENTES de chaque compte : une extension trop ancienne n'est une panne que si elle est figée.
  const ventesCap = {}; for (const r of lignes) { const mm = /^harvest_(\d+)_orders_sold$/.exec(String((r && r.id) || '')); if (mm) { const t = dateCapture(r); if (t > 0) ventesCap[mm[1]] = t; } }
  const masques = ensemble(m && m.vinted_accounts_hidden), supprimes = ensemble(noirs && noirs.uids), et = objet(etats && etats.comptes), pan = objet(panneau);
  const comptes = [];
  for (const c of comptesL) {
    const uid = String((c && c.vinted_user_id) || ''); if (!/^\d+$/.test(uid)) continue;
    const ecarte = supprimes.has(uid) || compteEcarte(uid, masques, pan) || !!(et[uid] && et[uid].etat === 'banni');
    comptes.push({ plateforme: 'vinted', id: uid, nom: String((c && c.login) || '').trim(), lu: Number.isFinite(caps[uid]) ? caps[uid] : null, ventesLu: Number.isFinite(ventesCap[uid]) ? ventesCap[uid] : null, ecarte });
  }
  for (const c of comptesLbcLies(objet(lbcA && lbcA.accounts), objet(lbcL && lbcL.lectures))) comptes.push({ ...c, ecarte: false });
  for (const c of comptesVcLies(vcS, { captures: [vcL && vcL.capturedAt, vcV && vcV.capturedAt] })) comptes.push({ ...c, ecarte: !!c.nonIdentifie });
  const liste = pannesCapture({ comptes, appareils, maintenant });
  const uids = new Set((liste || []).filter((p) => p.plateforme === 'vinted').map((p) => p.id));
  const memo = liste && liste.length ? await getRow(ID_MEMO_CAPTURE) : null;
  const d = decisionPannes({ liste, memo, maintenant });
  if (!d.envoyer) return { bilan: { capture: d.raison, n: Array.isArray(liste) ? liste.length : null }, uids };
  // Le mémo d'abord (confirmé) : un mémo pas écrit ⇒ rien envoyé (on ne resonnerait pas sans fin).
  if (!(await ecrireDedup(ID_MEMO_CAPTURE, d.memo))) return { bilan: 'mémo non écrit — rien envoyé', uids };
  const tx = textePannes(d.nouvelles);
  const envoi = await sendPushToAll({ cat: CAT_CAPTURE, ...tx, tag: 'capture-' + d.nouvelles.map((p) => p.cle).join('|').slice(0, 60), url: DESTINATIONS.toutVaBien() });
  return { bilan: { capture: 'envoyé', n: d.nouvelles.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) }, uids };
}

// ── LE CHIEN DE GARDE DE LA FRAÎCHEUR (1er déc.) ────────────────────────────
// Matin ET soir, pour CE vendeur : chaque flux jugé à part (api/_lib/garde-fraicheur.js).
// La ligne `vrm_fraicheur` (incidents en cours) est écrite AVANT la notification ;
// une lecture ratée ⇒ rien écrit ni envoyé. Famille « capture » (celle des pannes).
async function gardeFraicheur(maintenant = Date.now()) {
  return passageFraicheur({
    lireToutes: (p) => fetchPaginated(scoped(p)), lireLigne: getRowProjete, lireDonnee: getRow,
    ecrireMemo: (data) => ecrireDedup(LIGNE_FRAICHEUR, data),
    envoyer: (notif) => sendPushToAll({ cat: CAT_CAPTURE, ...notif, url: DESTINATIONS.toutVaBien() }),
    normaliserRegistre, comptesActifs, maintenant,
  });
}

// (5 nov.) L'AGENT eBAY EST ARRÊTÉ (Julien : « le bot eBay, arrête-le, c'est nul »).
// Sa notification du matin (« 🛒 N paires prêtes pour eBay ») ne part plus : le
// cron ne lit plus `vrm_agent_ebay_resume` ni `agent_ebay_dedup` (données gardées
// en base, plus lues). Ne pas la remettre sans qu'il le demande.

// Le traitement d'UN vendeur (celui du `contexteVendeur` courant, ou l'unique
// vendeur d'une base non cloisonnée). Rend un bilan, n'écrit jamais dans `res`.
// ── (20 octobre) RELIRE eBAY AVANT DE COMPTER, APP FERMÉE ──────────────────
// Julien : « pour eBay ça doit se relire tout seul […] je dois rien avoir à
// faire ». Les commandes eBay ne se relisaient que VRM ouvert : une vente de la
// nuit n'entrait pas dans le rappel du matin. On les relit donc ICI, pour CE
// vendeur, compte par compte avec SON jeton (`relireCommandesVendeur`, la
// même lecture que l'app), puis on compte. Pas de nouveau cron (plan Hobby),
// pas de 13e fonction. Une relecture ratée ne bloque RIEN : le rappel part sur
// la dernière capture (eBay illisible ⇒ « au moins », comme avant), et elle
// est bornée dans le temps (les 300 s d'une fonction Vercel se partagent entre
// tous les vendeurs).
const RELECTURE_EBAY_MAX_MS = 20000;
async function relireEbayDuVendeur() {
  const owner = proprietaireCourant() || '';
  let minuteur;
  try {
    return await Promise.race([
      relireCommandesVendeur(owner),
      new Promise((ok) => { minuteur = setTimeout(() => ok({ fait: false, reason: 'delai' }), RELECTURE_EBAY_MAX_MS); }),
    ]);
  } catch (e) { return { fait: false, reason: 'erreur' }; }
  finally { clearTimeout(minuteur); }
}
// Le bilan ne porte aucun jeton ni montant : l'état de chaque compte.
const resumeRelecture = (r) => !r ? null : (!r.fait ? { fait: false, reason: r.reason } : { fait: true, ok: r.comptes.filter((c) => c.ok === true).length, ko: r.comptes.filter((c) => c.ok === false).length });
// ── (24 oct.) LIRE LE STATUT CHEZ LES TRANSPORTEURS AVANT DE COMPTER ────────
// Le matin ET le soir, pour CE vendeur, en même temps que la relecture d'eBay
// (des hôtes différents) : au plus 12 lectures et 20 s, puis les rappels
// comptent avec ce qui a été lu. Un abonnement coupé ⇒ aucune lecture ; « pas
// su » ne coupe pas. Un échec ne bloque RIEN (les rappels partent sur ce qu'on
// savait). Le bilan ne porte que des nombres — aucun n° de suivi.
async function lireTransporteursDuVendeur({ max = MAX_CRON, maxDeparts = MAX_DEPARTS_CRON, budgetMs = BUDGET_CRON_MS } = {}) {
  const owner = proprietaireCourant() || '';
  if (!owner) return { fait: false, reason: 'vendeur' };
  if ((await accesVendeur(owner)) === false) return { fait: false, reason: 'abonnement' };
  // (29 oct., revue n° 20) La borne TIENT : le passage ne lance un élément que
  // s'il peut le finir dans son budget, et à l'expiration du filet l'ARRÊT lui
  // est signalé (`AbortController`) — plus aucune lecture, écriture ni
  // notification après la réponse du cron. Le bilan dit ce qui a été FAIT.
  const arret = new AbortController();
  let minuteur;
  try {
    const r = await Promise.race([
      passageTransporteurs({ max, maxDeparts, budgetMs: budgetMs - 2000, signal: arret.signal }),
      new Promise((ok) => { minuteur = setTimeout(() => ok({ ok: false, raison: 'delai' }), budgetMs); }),
    ]);
    if (!r || !r.ok) return { fait: false, reason: (r && r.raison) || 'pas-su' };
    return { fait: true, lus: r.lus.filter((x) => x.res === 'ok').length, echecs: r.lus.filter((x) => x.res !== 'ok').length, changes: r.lus.filter((x) => x.change).length, navigateur: r.besoinNavigateur.length, ...(r.arrete ? { arrete: true } : {}) };
  } catch (_) { return { fait: false, reason: 'erreur' }; }
  finally { clearTimeout(minuteur); arret.abort(); }   // l'arrêt, dès la réponse (le filet ou le passage)
}
// ── LE BILAN DU MOIS PAR E-MAIL (8 nov., api/_lib/bilan-mois.js) ─────────────
// Du 1er au 7 du mois, pour le mois écoulé, seulement si le vendeur l'a ACTIVÉ
// (`bilan_mois_choix`, écrit par le serveur seul). Les lectures sont celles du
// bilan de la semaine (projetées, paginées) + la publication du bénéfice. Le
// canal : le serveur SMTP des e-mails de l'essai (RELANCES_SMTP_*). La part du
// jour est posée par le handler, partagée par les lots DE CE PASSAGE.
// (12 nov., M79) Elle voyage dans le contexte du vendeur (`contexteVendeur`,
// `compteurBilan`), plus dans une variable de module : deux passages simultanés
// sur la même instance ne se volent plus le plafond. Sans compteur : rien.
// (24 déc., mails-lissage) Le résumé du mois et « Ta semaine » sont NON VITAUX : ils entrent dans la FILE
// (api/_lib/mails-file.js) au lieu de partir tout de suite — budget du jour, 1 par jour et par personne, regroupés,
// désinscription relue au serveur (`actif: false` de SON réglage). « En file » est rendu comme parti au registre du
// bilan (la file ne le perd jamais) ; une file pas confirmée ⇒ « refusé » (rien n'est parti, la période reste à faire).
async function bilanEnFile(owner, nature, choixId, m, maintenant) {
  const lu = /^<(https:\/\/[^>]+)>$/.exec(String((m && m.entetes && m.entetes['List-Unsubscribe']) || ''));
  const f = await enfilerMail(owner, { cle: `${nature}:${new Date(maintenant).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })}`, nature,
    sujet: m.sujet, texte: m.texte, html: m.html, desinscription: lu ? lu[1] : '', choixId }, { maintenant });
  return f === 'en file' || f === 'déjà en file' ? { issue: 'envoye', enFile: true } : { issue: 'refuse', etape: `file ${f}` };
}
async function bilanDuMoisVendeur(maintenant = Date.now(), lireDonnees = lireDonneesBilan) {
  const owner = proprietaireCourant();
  if (!owner) return null;
  const store = contexteVendeur.getStore && contexteVendeur.getStore();
  const compteur = store && store.compteurBilan;
  if (!compteur) return null;
  const cfg = configurationRelances();
  return bilanMoisVendeur({
    owner, maintenant, compteur, config: cfg, service: process.env.SUPABASE_SERVICE_KEY || '',
    lireChoix: () => getRow(ID_CHOIX_BILAN_MOIS), lireEnvois: () => getRow(ID_ENVOIS_BILAN_MOIS),
    ecrireEnvois: (data) => ecrireDedup(ID_ENVOIS_BILAN_MOIS, data),
    // (7 déc., fix-mails-bilan-masse) Le mois RÉSERVÉ par comparer-et-échanger (`reserverDedup`, la règle des mémos d'envoi).
    reserver: (ym, entree) => reserverMoisOuSemaine(ID_ENVOIS_BILAN_MOIS, 'mois', ym, entree),
    // (7 déc.) « Qui ne paie plus ne reçoit plus rien » (4 oct.) : la porte de `sendPushToAll`, avant toute lecture.
    acces: () => accesVendeur(owner),
    lireDonnees,
    lirePub: async () => { const m = await getRowProjete('main', ['vrm_benefice_jours']); return m === undefined ? undefined : (m && m.vrm_benefice_jours) || null; },
    // (22 nov., résumé du mois) Les colis à retirer publiés par l'app et les réglages URSSAF : `main` PROJETÉ (§4.4).
    lireMain: () => getRowProjete('main', MAIN_RESUME_MOIS),
    lireComptesEbay: () => lireRegistreComptesEbay(),   // (22 déc.) précompte URSSAF : le type LU de chaque compte eBay
    lireProfilsVinted: () => lireProfilsVinted(),   // (22 déc.) et de chaque compte Vinted
    relireRetraits: (m) => relectureRetraits(m),   // (7 déc.) la photo « à retirer » relue comme le widget
    // (7 déc.) Les colis à envoyer (la règle du widget et de Colis) : une preuve d'activité pour le garde-fou.
    colis: async () => { const d = await lireDonnees(); const n = colisAExpedier(d, maintenant); return Number.isInteger(n) ? { n, aVerifier: colisAVerifier(d, maintenant) } : null; },
    ...retenueBilan(maintenant),
    adresse: () => adresseDuCompte(owner),
    envoyer: (m) => bilanEnFile(owner, 'bilan-mois', ID_CHOIX_BILAN_MOIS, m, maintenant),
  });
}
// (7 déc., fix-mails-bilan-masse) La réservation d'un e-mail de bilan (mois ou semaine) : `{ [champ]: { [cle]: entree } }`
// écrit SOUS CONDITION de version ; déjà « envoyé / incertain / en cours » ⇒ false ; pas su ⇒ null. Avant : un upsert
// simple — deux passages qui se chevauchent (bail « pas su », relance GitHub) envoyaient chacun le même e-mail.
async function reserverMoisOuSemaine(id, champ, cle, entree) {
  const r = await reserverDedup(id,
    (d) => { const x = d && d[champ] && d[champ][cle]; return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)); },
    (d) => ({ ...(d || {}), [champ]: { ...((d && d[champ]) || {}), [cle]: entree } }));
  return r.reserve ? true : r.raison === 'deja' ? false : null;
}
// (7 déc.) La note du garde-fou des bilans (`vrm_bilans_retenus`, lue par le contrôle de nuit), au nom du vendeur du contexte.
function retenueBilan(maintenant = Date.now()) {
  return {
    retenir: (quoi, periode, inc) => noterRetenu({ lire: getRow, ecrire: ecrireDedup, quoi, periode, inc, maintenant }),
    lever: (quoi) => leverRetenu({ lire: getRow, ecrire: ecrireDedup, quoi }),
  };
}
// (1er déc., lot mails-cycle) « CE QUE VRM A FAIT POUR TOI » pendant l'essai : les MÊMES lectures et la MÊME règle
// que le bilan (`lireDonneesBilan` + `calculerBilan`, miroir de `ventesFaites`), au nom de CE vendeur, sur la période
// de son essai. Rend { debut, ventes, comptes } ; une lecture ratée ⇒ null (l'e-mail n'a alors pas de chiffres).
async function chiffresEssai(owner, debut, fin) {
  if (!/^[0-9a-f-]{36}$/i.test(String(owner || '')) || !Number.isFinite(debut) || !Number.isFinite(fin) || !(debut > 0) || fin <= debut) return null;
  try {
    return await contexteVendeur.run({ owner }, async () => {
      const d = await lireDonneesBilan();
      if (!d) return null;
      const b = calculerBilan({ ...d, debut, fin, seuilCapture: fin, maintenant: Date.now() });
      return { debut, ventes: b.vendu, comptes: Array.isArray(d.comptes) ? d.comptes.length : null };
    });
  } catch (_) { return null; }
}
// (1er déc., ajout validé par Julien) « Pendant ton absence » (essai inactif 7 jours) : les chiffres de « Ta semaine »
// (ventes, bénéfice et sa couverture, colis à envoyer et à retirer) sur la période de l'essai, par les MÊMES règles.
async function semaineEssai(owner, debut, fin) {
  if (!/^[0-9a-f-]{36}$/i.test(String(owner || '')) || !Number.isFinite(debut) || !(debut > 0) || fin <= debut) return null;
  try {
    return await contexteVendeur.run({ owner }, async () => {
      const d = await lireDonneesBilan();
      if (!d) return null;
      const [m, main] = await Promise.all([getRowProjete('main', ['vrm_benefice_jours']), getRowProjete('main', MAIN_RESUME_MOIS)]);
      const n = colisAExpedier(d);
      const lundi = new Date(debut).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
      const dimanche = new Date(fin).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
      let relecture = null; try { relecture = main ? await relectureRetraits(main) : null; } catch (_) { relecture = null; }   // (7 déc.) comme le widget
      return calculerSemaine({ d, pub: (m && m.vrm_benefice_jours) || null, main, colis: Number.isInteger(n) ? { n, auMoins: colisManque(txsAExpedier(d)).length > 0 } : null,
        sem: { lundi, dimanche, debut, fin }, maintenant: Date.now(), relecture });
    });
  } catch (_) { return null; }
}
// (1er déc., lot mails-cycle) « Ta semaine » par e-mail, au nom du vendeur du contexte (le lundi, rattrapage mardi).
async function semaineMailVendeur(maintenant = Date.now(), lireDonnees = lireDonneesBilan) {
  const owner = proprietaireCourant();
  if (!owner) return null;
  const store = contexteVendeur.getStore && contexteVendeur.getStore();
  const compteur = store && store.compteurBilan;
  if (!compteur) return null;
  const cfg = configurationRelances();
  return semaineVendeur({
    owner, maintenant, compteur, config: cfg, service: process.env.SUPABASE_SERVICE_KEY || '',
    lireChoix: () => getRow(ID_CHOIX_SEMAINE_MAIL), lireEnvois: () => getRow(ID_ENVOIS_SEMAINE_MAIL),
    ecrireEnvois: (data) => ecrireDedup(ID_ENVOIS_SEMAINE_MAIL, data),
    reserver: (lundi, entree) => reserverMoisOuSemaine(ID_ENVOIS_SEMAINE_MAIL, 'semaines', lundi, entree),
    acces: () => accesVendeur(owner),
    lireDonnees,
    lirePub: async () => { const m = await getRowProjete('main', ['vrm_benefice_jours']); return m === undefined ? undefined : (m && m.vrm_benefice_jours) || null; },
    lireMain: () => getRowProjete('main', MAIN_RESUME_MOIS),
    relireRetraits: (m) => relectureRetraits(m),   // (7 déc.) la photo « à retirer » relue comme le widget
    // Les colis à envoyer : la règle du widget et de Colis (la même que la notification du bilan).
    colis: async () => { const d = await lireDonnees(); const n = colisAExpedier(d, maintenant); return Number.isInteger(n) ? { n, aVerifier: colisAVerifier(d, maintenant), auMoins: colisManque(txsAExpedier(d, maintenant)).length > 0 } : null; },
    ...retenueBilan(maintenant),
    adresse: () => adresseDuCompte(owner),
    envoyer: (m) => bilanEnFile(owner, 'bilan-semaine', ID_CHOIX_SEMAINE_MAIL, m, maintenant),
  });
}
// (9 nov. au soir) La passe des étiquettes au nom du vendeur du contexte — le matin ET au passage de 15 min.
function etiquettesCron({ max, budgetMs }) {
  return passeTransporteursPdf({
    lireTout: (p) => fetchPaginated(scoped(p)), getRow, ecrire: ecrireDedup, max, budgetMs,
    lirePdf: async (id) => { const r = await fetchPaginated(scoped(reqPdf(id))); if (!Array.isArray(r)) return null; return (r[0] && typeof r[0].pdf === 'string' && r[0].pdf !== 'None') ? r[0].pdf : ''; },
  });
}
// (15 nov., lot retour-parfait) LES RETOURS D'ACHAT (api/_lib/retour-notifs.js) : le rappel de la date
// limite d'un retour PAS ENCORE DÉPOSÉ (le soir : la limite est demain ; le matin : c'est aujourd'hui), et
// « Retour déposé » / « Retour livré au vendeur » quand le fait vient de la lecture chez le transporteur
// (`depart_*`). Une fois chacune (`push_dedup`, la clé de la voie e-mail) ; une lecture ratée n'envoie rien.
async function notifsRetoursAchat(moment = 'matin', maintenant = instantNotif()) {
  return passeNotifsRetours({
    moment, maintenant,
    lire: (q) => fetchPaginated(scoped(q)),
    lireDeparts: async () => { const rows = await fetchPaginated(scoped(`app_data?id=like.depart_%25&select=${SELECT_DEPART_META}`)); return Array.isArray(rows) ? (departsParSuivi(rows) || new Map()) : null; },
    // Les DEUX endroits où il dit « C'est déjà parti » : l'app et le panneau (pas encore repris) — une seule règle (`deposesVus`).
    lireDeposes: async () => { const [m, x] = await Promise.all([getRowProjete('main', [ID_RETOURS_DEPOSES_CHAMP, CLE_DEPOSES_LU]), getRowProjete(LIGNE_DEPOSES_EXT, ['l'])]); if (m === undefined || x === undefined) return undefined; return deposesVus(m && m[ID_RETOURS_DEPOSES_CHAMP], m && m[CLE_DEPOSES_LU], x && x.l).deposes; },
    reserver: async (cle) => {
      const r = await modifierCas('push_dedup', (d) => { const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : []; if (ks.includes(cle)) return undefined; return { ...(d || {}), keys: [cle, ...ks].slice(0, 300) }; });
      return r === true ? true : r === false ? false : null;
    },
    envoyer: (n) => sendPushToAll(n),
    texte: (n) => (n.sorte === 'retourRappel' ? texteRetourRappel(n) : n.sorte === 'retourDepose' ? texteRetourDepose({ article: n.article, transporteur: n.transporteur ? nomTransporteur(n.transporteur) : '' }) : texteRetourLivre({ article: n.article })),
    active: () => pushCategorieActive('colis'),
    lien: (n) => DESTINATIONS.retour({ tx: n.tx }),
  });
}
// (23 nov., « Colis en danger », api/_lib/colis-danger.js) Le colis d'une VENTE au point relais de l'acheteur
// (Vinted Go), pas encore retiré, avec la date où il repart LUE : la veille et le jour même, une fois chacun
// (`push_dedup`). Une lecture ratée n'envoie rien. Appelée au cron du matin et à chaque passage « colis ».
async function notifsColisDanger(maintenant = Date.now()) {
  return passeColisDanger({
    maintenant,
    lire: (q) => fetchPaginated(scoped(q)),
    reserver: async (cle) => {
      const r = await modifierCas('push_dedup', (d) => { const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : []; if (ks.includes(cle)) return undefined; return { ...(d || {}), keys: [cle, ...ks].slice(0, 300) }; });
      return r === true ? true : r === false ? false : null;
    },
    envoyer: (n) => sendPushToAll(n),
    texte: (n) => texteColisDanger({ article: n.article, limite: n.limiteAt }),
    active: () => pushCategorieActive('colisdanger'),
    lien: (n) => DESTINATIONS.vente({ tx: n.tx }),
  });
}
// (24 nov., lot suivi-ventes, api/_lib/suivi-envoi.js) Le colis d'une VENTE lu chez le transporteur : « au point
// relais » puis « retiré par l'acheteur » — une fois par colis et par étape (`push_dedup`), seulement d'une lecture
// fraîche d'un événement récent. Une lecture ratée n'envoie rien. Cron du matin et chaque passage « colis ».
async function notifsSuiviEnvoi(maintenant = Date.now()) {
  return passeSuiviEnvoi({
    maintenant,
    lire: (q) => fetchPaginated(scoped(q)),
    reserver: async (cle) => {
      const r = await modifierCas('push_dedup', (d) => { const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : []; if (ks.includes(cle)) return undefined; return { ...(d || {}), keys: [cle, ...ks].slice(0, 300) }; });
      return r === true ? true : r === false ? false : null;
    },
    envoyer: (n) => sendPushToAll(n),
    texte: (n) => (n.etape === 'aupoint' ? texteEnvoiPoint({ article: n.article, lieu: n.lieu }) : texteEnvoiRetire({ article: n.article })),
    active: () => pushCategorieActive('envoi'),
    lien: (n) => DESTINATIONS.vente({ tx: n.tx }),
  });
}
// (15 nov.) La purge des PDF de bordereaux pour le vendeur du tour : lectures `scoped` et
// paginées (`fetchPaginated`, §4.5), l'écriture par la fonction de la base (migration 044).
async function purgeBordereauxDuVendeur(maintenant = Date.now()) {
  const owner = proprietaireCourant();
  if (!owner) return { fait: false, raison: 'base non cloisonnée — rien écrit' };
  return passePurgeBordereaux({
    lireTout: (p) => fetchPaginated(scoped(p)), getRow, ecrire: ecrireDedup, owner, maintenant,
    rpc: rpcPostgrest({ url: SUPABASE_URL, entetes: HEADERS, fetcher: fetchAvecDelai }),
  });
}
// Des nombres seulement dans la réponse du cron (jamais un identifiant de ligne).
const resumePurge = (r) => (!r ? null : { fait: !!r.fait, candidats: r.candidats || 0, supprimes: r.supprimes || 0, octets: r.octets || 0, ...(r.gardes ? { gardes: r.gardes } : {}), ...(r.migration ? { migration: r.migration } : {}), ...(r.fait ? {} : { raison: r.raison || 'pas-su' }) });
async function traiterVendeur() {
  const [relu, transp] = await Promise.all([relireEbayDuVendeur(), lireTransporteursDuVendeur()]);
  // (28 nov., lot ebay-crm) Messages et évaluations automatiques eBay (éteints par défaut), APRÈS la relecture des commandes.
  const crmEbay = relu && relu.fait && (await moteurEbayOuvert(proprietaireCourant() || '', 'crmpasser')) ? await passerCrmVendeur(proprietaireCourant() || '').catch(() => ({ fait: false, raison: 'erreur' })) : { fait: false, raison: 'pas-relu' };
  // Un échec du bilan du mois n'empêche aucun rappel (et inversement).
  let bilanMois = null;
  const sansCompta = await comptaFermee();
  // (15 nov., lot argent-plus) Les lectures du bilan, UNE fois pour l'e-mail ET la notification.
  let memoBilan = null;
  const lireDonneesUneFois = () => (memoBilan || (memoBilan = lireDonneesBilan()));
  if (sansCompta) bilanMois = 'offre sans compta — rien envoyé';
  else try { bilanMois = await bilanDuMoisVendeur(Date.now(), lireDonneesUneFois); } catch (e) { bilanMois = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
  // (1er déc., lot mails-cycle) « Ta semaine » par e-mail (lundi, rattrapage mardi) : les mêmes lectures, une fois.
  let semaineMail = null;
  if (sansCompta) semaineMail = 'offre sans compta — rien envoyé';
  else try { semaineMail = await semaineMailVendeur(Date.now(), lireDonneesUneFois); } catch (e) { semaineMail = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
  // (15 nov., lot argent-plus) Le bilan de fin de mois en notification (le 1er, rattrapage au 7)
  // et les seuils de l'année (chaque matin) — api/_lib/argent-passes.js. Un échec n'empêche rien.
  let bilanMoisPush = null, seuils = null;
  const lireMainArgent = () => getRowProjete('main', MAIN_ARGENT);
  if (sansCompta) { bilanMoisPush = 'offre sans compta — rien envoyé'; seuils = 'offre sans compta — rien envoyé'; }
  else try {
    bilanMoisPush = await passeBilanMoisPush({
      actif: () => pushCategorieActive('bilan'), lireDedup: () => getRow(ID_BILAN_PUSH),
      reserver: (deja, nouveau) => reserverDedup(ID_BILAN_PUSH, deja, nouveau),
      lireDonnees: lireDonneesUneFois,
      lirePub: async () => { const m = await getRowProjete('main', ['vrm_benefice_jours']); return m === undefined ? undefined : (m && m.vrm_benefice_jours) || null; },
      lireMain: lireMainArgent, pousser: sendPushToAll, lireComptesEbay: lireRegistreComptesEbay, lireProfils: lireProfilsVinted,
    });
  } catch (e) { bilanMoisPush = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
  if (!sansCompta) try {
    seuils = await passeSeuilsPush({
      actif: () => pushCategorieActive('seuil'), lireDedup: () => getRow(ID_SEUILS),
      reserver: (deja, nouveau) => reserverDedup(ID_SEUILS, deja, nouveau),
      lireMain: lireMainArgent, pousser: sendPushToAll,
    });
  } catch (e) { seuils = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
  // (9 nov.) Le transporteur des ANCIENS bordereaux, relu dans le texte gardé de
  // LEUR e-mail (api/_lib/transporteur-anciens.js) : N par passage, idempotent ;
  // une lecture ratée n'écrit rien, et un échec n'empêche aucun rappel.
  let transporteursAnciens = null;
  try {
    transporteursAnciens = await passeTransporteursAnciens({
      lireTout: (p) => fetchPaginated(scoped(p)), getRow, ecrire: ecrireDedup,
    });
  } catch (e) { transporteursAnciens = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // (9 nov., transporteurs inconnus) Le transporteur écrit sur l'ÉTIQUETTE des anciens bordereaux
  // (le PDF de CETTE transaction, api/_lib/transporteur-pdf.js), un par requête. (9 nov. au soir,
  // « transporteurs parfaits ») Plus 6 par jour : jusqu'à MAX_PDF_MATIN dans BUDGET_PDF_MATIN_MS, puis
  // le passage de 15 min (`?moment=colis`) continue tant que la ligne dit qu'il en reste (`pdfReste`).
  let transporteursPdf = null;
  try { transporteursPdf = await etiquettesCron({ max: MAX_PDF_MATIN, budgetMs: BUDGET_PDF_MATIN_MS }); }
  catch (e) { transporteursPdf = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // (15 nov., décision de Julien) Le PDF des bordereaux d'une vente FINALISÉE dont l'argent est
  // REÇU (api/_lib/purge-bordereaux.js) — APRÈS la lecture des étiquettes (un PDF pas encore lu
  // pour son transporteur n'est jamais retiré). Lots bornés ; une lecture ratée n'écrit rien ;
  // un échec n'empêche aucun rappel. La réponse ne porte que des nombres.
  let purgeBordereaux = null;
  try { purgeBordereaux = resumePurge(await purgeBordereauxDuVendeur()); }
  catch (e) { purgeBordereaux = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // (11 nov., lot agent2-veille) Le contrôle de nuit, en LECTURE SEULE (api/_lib/controle-nuit.js) :
  // une seule écriture, SA ligne `vrm_controle_nuit` ; un échec n'empêche aucun rappel.
  let controle = null;
  // (15 nov., lot fiabilite-auto) + ventes récentes sans N°, liste des N° rétrécie, annonces lues il y a
  // plus de 24 h, totaux du mois publiés comparés à leur source (la lecture et la règle du bilan).
  try { controle = await controleVendeur({ lireTout: (p) => fetchPaginated(scoped(p)), ecrire: ecrireDedup, lireRetenus: () => getRow(ID_RETENUS), lireBilan: lireDonneesBilan, calculer: calculerBilan }); }
  catch (e) { controle = { ecrit: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // ⚠️⚠️ (18 déc., Julien : « encore un truc de débile ») Le contrôle de nuit et la veille des chiffres sont des
  // contrôles INTERNES : ils rangent leurs lignes (lues en silence dans Réglages → « Tout va bien ? ») et ne font
  // AUCUNE notification, aucun e-mail. Ni `notifierControle` ni `notifierAlertesChiffres` ne sont plus appelés ici ;
  // `CATS_SILENCIEUSES` (api/_lib/push.js) coupe de toute façon la famille `veille`.
  if (controle) delete controle.data;
  // (15 nov., lot retour-parfait) Les retours d'achat : « Dernier jour pour ton retour » (la limite est aujourd'hui), déposé/livré lus chez le transporteur.
  let retoursAchat = null;
  try { retoursAchat = await notifsRetoursAchat('matin'); } catch (e) { retoursAchat = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // (23 nov.) « Colis en danger » : le colis d'une vente qui va repartir du point de l'acheteur.
  let colisDanger = null;
  try { colisDanger = await notifsColisDanger(); } catch (e) { colisDanger = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // (24 nov.) « Au point » et « retiré » : le colis d'une vente, lu chez le transporteur.
  let suiviEnvoi = null;
  try { suiviEnvoi = await notifsSuiviEnvoi(); } catch (e) { suiviEnvoi = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  const out = await traiterVendeurApresRelecture();
  const rappels = await rappelsPersoSur();
  return { ...out, rappels, retoursAchat, colisDanger, suiviEnvoi, ...(bilanMois ? { bilanMois } : {}), ...(semaineMail ? { semaineMail } : {}), ...(bilanMoisPush ? { bilanMoisPush } : {}), seuils, ebayRelu: resumeRelecture(relu), crmEbay, transporteurs: transp, transporteursAnciens, transporteursPdf, purgeBordereaux, controle };
}
// (26 déc., ro-gestion) Ce qu'il a noté depuis l'extension (« J'ai déclaré », statut, rythme) compte tout de suite : plus de rappel d'un mois
// déjà déclaré parce que l'app n'a pas été rouverte. Ligne illisible ⇒ `main` seul.
async function mainUrssaf() {
  const m = await getRowProjete('main', [...MAIN_URSSAF, CLE_LU]);
  if (!m || typeof m !== 'object') return m;
  const e = await getRow(LIGNE_EXT).catch(() => undefined);
  return e ? superposerDeltas(m, e) : m;
}
async function traiterVendeurApresRelecture() {
    const today = parisDate(0);

    // RAPPEL URSSAF — le 1er de chaque mois (Julien, 30 sept. : « envoie
    // simplement une notification le premier de chaque mois pour la faire »).
    // Posé AVANT le calcul des colis : ce dernier se tait quand le résumé
    // manque, le rappel mensuel ne doit pas se taire avec lui. Une seule fois
    // par mois (ligne `urssaf_reminder_dedup`), et une écriture ratée du mémo
    // n'empêche pas le reste du rappel.
    // (22 oct.) LA RÈGLE DE L'APP ET LE MONTANT PUBLIÉ (api/_lib/rappel-urssaf.js) :
    // le rythme, les mois déjà notés « déclarés » (plus de rappel), et « à
    // payer » lu dans la ligne publiée par l'écran Ventes. `main` illisible ⇒ le
    // rappel d'avant, sans montant. La réponse du cron ne porte aucun montant.
    let urssaf = null;
    // (1er janv. 2027, offres) L'URSSAF est de la compta (Pro et Elite) : à 9,99 €, ni rappel ni « X € à déclarer » — comme les bilans.
    const sansCompta = await comptaFermee();
    try {
      const mois = today.slice(0, 7);
      if (sansCompta) urssaf = 'offre sans compta — rien envoyé';
      else if (today.endsWith('-01')) {
        const deja = await getRow('urssaf_reminder_dedup');
        if (deja === undefined) urssaf = 'mémo illisible — rien';
        else if ((deja || {}).mois !== mois && await pushCategorieActive('urssaf')) {
          const n = notificationUrssaf({ today, main: await mainUrssaf(), comptesEbay: await lireRegistreComptesEbay(), profilsVinted: await lireProfilsVinted() });
          let res = { reserve: false, raison: '' };
          if (n.envoyer) {
            res = await reserverDedup('urssaf_reminder_dedup', (d) => !!d && d.mois === mois, (d) => ({ ...(d || {}), mois }));
            if (res.reserve) await sendPushToAll({ cat: 'urssaf', title: (n.court && n.court.titre) || n.titre, body: (n.court && n.court.corps) || n.corps, tag: 'urssaf-' + mois, url: n.url });   // (15 nov.) ≤ 40 / ≤ 90
          }
          urssaf = !n.envoyer ? n.raison : res.reserve ? 'envoyé · ' + n.raison : res.raison === 'deja' ? 'déjà rappelé ce mois' : 'mémo illisible — rien';
        }
      } else {
        // (13 nov., point 17) LA VEILLE DE L'ÉCHÉANCE (api/_lib/rappel-urssaf.js,
        // `rappelVeilleUrssaf`) — remplace le rappel « 3 jours ou moins » du 29 oct. :
        // « Demain : déclaration URSSAF · X € à déclarer », la règle et le montant de la
        // carte « Déclarer » (où vit « Copier »). Une fois par échéance : son identité
        // (`veilleEcheance` dans le même mémo), réservée AVANT l'envoi. Famille
        // « Rappels » ; heures calmes ⇒ rangée dans la cloche, dite au réveil (`sendPushToAll`).
        const n = rappelVeilleUrssaf({ today, main: await mainUrssaf(), comptesEbay: await lireRegistreComptesEbay(), profilsVinted: await lireProfilsVinted() });
        if (!n.envoyer) urssaf = n.raison;
        else {
          const deja = await getRow('urssaf_reminder_dedup');
          if (deja && deja.veilleEcheance === n.cle) urssaf = 'déjà rappelé la veille de l\'échéance';
          else if (deja === undefined) urssaf = 'mémo illisible — rien';
          else if (!(await pushCategorieActive('urssaf'))) urssaf = 'rappels coupés par le vendeur';
          else {
            const res = await reserverDedup('urssaf_reminder_dedup', (d) => !!d && d.veilleEcheance === n.cle, (d) => ({ ...(d || {}), veilleEcheance: n.cle }));
            if (res.reserve) await sendPushToAll({ cat: 'urssaf', title: n.titre, body: n.corps, tag: 'urssaf-veille-' + n.cle, cle: 'urssaf-veille:' + n.cle, url: n.url });
            urssaf = res.reserve ? 'envoyé · ' + n.raison : res.raison === 'deja' ? 'déjà rappelé la veille de l\'échéance' : 'mémo illisible — rien';
          }
        }
      }
    } catch (_) { urssaf = 'échec'; }

    // (16 nov., confiance-clients, point 8) LA VEILLE DE LA CFE ET DES LIMITES DE LA DÉCLARATION DE REVENUS
    // (api/_lib/rappel-fiscal.js, le calendrier fiscal de l'app). Une fois par échéance (`veilleFiscale` dans le
    // mémo URSSAF, réservé AVANT l'envoi), famille « Rappels », heures calmes tenues par `sendPushToAll`.
    let fiscal = null;
    try {
      const n = sansCompta ? { envoyer: false, raison: 'offre sans compta — rien envoyé' } : rappelVeilleFiscal({ today, main: await getRowProjete('main', MAIN_FISCAL) });
      if (!n.envoyer) fiscal = n.raison;
      else if (!(await pushCategorieActive('urssaf'))) fiscal = 'rappels coupés par le vendeur';
      else {
        const res = await reserverDedup('urssaf_reminder_dedup', (d) => !!d && d.veilleFiscale === n.cle, (d) => ({ ...(d || {}), veilleFiscale: n.cle }));
        if (res.reserve) await sendPushToAll({ cat: 'urssaf', title: n.titre, body: n.corps, tag: 'fiscal-veille-' + n.cle, cle: 'fiscal-veille:' + n.cle, url: n.url });
        fiscal = res.reserve ? 'envoyé · ' + n.raison : res.raison === 'deja' ? 'déjà rappelé' : 'mémo illisible — rien';
      }
    } catch (_) { fiscal = 'échec'; }

    // BILAN DE LA SEMAINE — le lundi (rattrapage mardi et mercredi). Posé ici,
    // AVANT le calcul des colis du jour : celui-ci se tait quand le résumé
    // manque, le bilan ne doit pas se taire avec lui. Un échec du bilan
    // n'empêche jamais le rappel d'expédition.
    let bilan = null;
    try { bilan = await bilanDeLaSemaine(); } catch (e) { bilan = 'échec : ' + String((e && e.message) || e).slice(0, 120); }

    // LES COLIS À RETIRER (23 oct.) — posé AVANT le calcul des colis à poster,
    // qui se tait quand le résumé manque : un échec ici n'empêche rien d'autre.
    let retrait = null;
    try { retrait = await rappelsColisRetrait(); } catch (e) { retrait = 'échec : ' + String((e && e.message) || e).slice(0, 120); }

    // OFFRE AU-DESSUS DE TON PRIX MINI — à accepter en 1 tap (27 oct.). Posé
    // comme les autres : un échec ici n'empêche rien, et le calcul des colis
    // continue. Rien n'est accepté tout seul (§3).
    let offremini = null;
    try { offremini = await rappelsOffresMini(); } catch (e) { offremini = 'échec : ' + String((e && e.message) || e).slice(0, 120); }

    // COMPTE VINTED PAS RELU (5 nov.) — posé comme les autres : un échec ici
    // n'empêche rien, et le calcul des colis continue.
    // (8 nov.) UN COMPTE QUI N'ARRIVE PLUS alors que l'extension travaille — avant
    // le rappel de 24 h, qui se tait pour les comptes qu'elle vient de nommer.
    let capture = null, enPanne = new Set();
    try { const r = await rappelPannesCapture(); capture = r.bilan; enPanne = r.uids; } catch (e) { capture = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
    // (1er déc.) UN FLUX CASSÉ (ventes, achats… alors que le reste arrive) : une fois par incident.
    let fraicheur = null;
    try { fraicheur = await gardeFraicheur(); } catch (e) { fraicheur = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
    // (8 nov.) UN COMPTE RELIÉ POUR LA PREMIÈRE FOIS, app fermée partout : le filet
    // (l'app ouverte prévient tout de suite, api/push.js action `comptes`). Une fois par compte.
    let comptesRelies = null;
    try { const r = await notifierComptesRelies(); comptesRelies = { envoye: r.envoye, n: r.n, raison: r.raison }; } catch (e) { comptesRelies = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
    // (11 nov., ext. 5.350) VINTED A MASQUÉ / FAIT DISPARAÎTRE / LIMITE, envoi de l'extension raté :
    // le filet (une fois par événement, la mémoire du serveur décide).
    let moderation = null;
    try { const r = await notifierModeration(); moderation = { envoye: r.envoye, n: r.n, raison: r.raison }; } catch (e) { moderation = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
    // (19 nov., lot compte-bloque) « Vinted a bloqué … » / « … est débloqué » : le filet (et le seul chemin
    // d'une extension d'avant la 5.409, qui range l'état du profil sans appeler la route).
    let comptesBloques = null;
    try { const r = await notifierComptesBloques(); comptesBloques = { envoye: r.envoye, n: r.n, raison: r.raison }; } catch (e) { comptesBloques = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
    // (11 nov., lot avis-negatif) UN AVIS ≤ SEUIL, extension sans réseau au moment de sa lecture : le filet.
    let avisBas = null;
    try { const r = await notifierAvisBas(); avisBas = { envoye: r.envoye, n: r.n, raison: r.raison }; } catch (e) { avisBas = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
    // (11 nov., saisie rapide) « Vendu 80 € · N°124 : combien tu l'avais payée ? », app fermée partout :
    // le filet (l'app ouverte prévient tout de suite). Mêmes règles : vente relue, une fois, jamais la nuit.
    let prixAchat = null;
    try { const r = await demandesPrixAchat(); prixAchat = { envoye: r.envoye, n: r.n, raison: r.raison }; } catch (e) { prixAchat = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
    let relecture = null;
    try { relecture = await rappelComptesARelire(Date.now(), enPanne); } catch (e) { relecture = 'échec : ' + String((e && e.message) || e).slice(0, 120); }


    // ── LES COLIS DU MATIN : LA RÈGLE DU SOIR, DU WIDGET ET DE L'APP (22 oct.) ──
    // ⚠️⚠️ CE RAPPEL ANNONÇAIT « RIEN À ENVOYER » À TORT. Mesuré le 22 octobre
    // sur sa base : `ship_reminder_dedup` = {total 0} le matin, alors que le
    // rappel de la veille au soir en comptait 3 et qu'UN colis (vendeurx_b, limite
    // le 23 à 10 h) était dû le lendemain. Deux défauts, deux règles à lui :
    //   · il sautait un bordereau IMPRIMÉ (`vinted_bords_printed`) comme si le
    //     colis était parti — l'app a décidé l'inverse (« imprimer ne suffit
    //     pas ») : le colis de vendeurx_b faisait partie d'un lot imprimé le 20 ;
    //   · il ne partait QUE des bordereaux reçus par EMAIL : une vente sans
    //     email n'existait pas pour lui. Mesuré sur 30 jours : vendeurx_k 0/18,
    //     vendeurx_a 0/8, vendeurx_e 1/10 — 36 ventes jamais comptées.
    // ⇒ La LISTE est celle du soir et du widget (`txsAExpedier`), la DATE
    //   LIMITE celle de l'app (`limiteExpedition`, avec son heure — l'email du
    //   bordereau, sinon vente + 7 jours, dite estimée). Une règle, §11.
    const d = await lireDonneesColis();
    const t = txsAExpedier(d);
    // (19 octobre) Les ventes eBay à poster : la MÊME règle que l'app et le
    // widget (`colisEbay`, §11), lue indépendamment de Vinted — un vendeur qui
    // ne vend que sur eBay a aussi son rappel. Illisible ⇒ `null`, on n'invente
    // rien pour eBay (ni « 0 », ni un rappel).
    let eb = null;
    try { eb = resumeColisEbay(colisEbay(d.ebay)); } catch (_) { eb = null; }
    // ⚠️ « Pas su » se tait pour Vinted, jamais « 0 » : ventes, comptes ou
    //    réglages (colis cochés « posté », masqués) illisibles ; ou les
    //    bordereaux illisibles (leur heure limite manquerait : une date estimée,
    //    jour seul, prendrait la place de l'heure lue dans l'email).
    let vintedSkip = null;
    if (!t) vintedSkip = 'ventes ou réglages illisibles';
    else if (!Object.keys(d.commandes).length) vintedSkip = 'aucune vente Vinted captée';
    else if (!Array.isArray(d.bords)) vintedSkip = 'bordereaux illisibles';
    // Vinted illisible et rien à dire pour eBay : on se tait, sans mémo (le
    // passage suivant, tout lu, ne doit pas se croire « déjà notifié »).
    // (1er nov., audit A4) Les ventes Vestiaire : leur date limite, la règle de Colis.
    const vcR = t ? t.vestiaire : resumeColisSites({ vc: d.vc }).vestiaire;
    const vcDus = vcR ? vcR.overdue + vcR.today + vcR.tomorrow : 0;
    if (vintedSkip && !vcDus && (!eb || (!(eb.overdue + eb.today + eb.tomorrow) && !eb.nePasPoster))) return { urssaf, fiscal, bilan, retrait, offremini, relecture, capture, fraicheur, comptesRelies, moderation, comptesBloques, avisBas, prixAchat, skipped: vintedSkip + ' — aucune notification envoyée' };

    const c = vintedSkip ? null : compterEcheances({ txs: [...t.vinted], ventes: ventesParTx(d), bords: bordsDuVendeur(d), maintenant: Date.now() });
    // ⚠️ (revue du 22 oct.) `overdue` = une limite LUE (email du bordereau, ou
    // la date d'eBay) et dépassée. Une limite ESTIMÉE dépassée (vente + 7 j,
    // pas d'email) n'est PAS un retard — la vraie tombe jusqu'à 3 jours plus
    // tard (62 ventes sur 202, mesuré) : elle est comptée à part
    // (`aVerifier`), dans le total, et dite « à vérifier sur Vinted ».
    let overdue = c ? c.retard : 0, dueToday = c ? c.aujourdhui : 0, dueTomorrow = c ? c.demain : 0;
    const aVerifier = c ? c.estimeeDepassee : 0;
    const ebayDus = eb ? eb.overdue + eb.today + eb.tomorrow : 0;
    if (eb) { overdue += eb.overdue; dueToday += eb.today; dueTomorrow += eb.tomorrow; }
    if (vcR) { overdue += vcR.overdue; dueToday += vcR.today; dueTomorrow += vcR.tomorrow; }
    const total = overdue + aVerifier + dueToday + dueTomorrow;
    const nePasPoster = eb ? eb.nePasPoster : 0;
    // (7 déc., lot notifs-serveur) LES SITES PAS RELUS, NOMMÉS (« au moins … · eBay pas relu : peut-être plus »),
    // comme le résumé du soir : eBay illisible, Vestiaire illisible, ou les colis Vinted pas lus (ventes,
    // réglages ou bordereaux illisibles alors que des ventes existent). Le total n'est alors qu'un plancher.
    // Leboncoin n'entre pas dans le matin (ses colis n'ont pas de date limite) : il n'y est pas nommé.
    const vintedManque = vintedSkip && vintedSkip !== 'aucune vente Vinted captée' && (!t || t.vinted.size > 0);
    const manque = [vintedManque && 'Vinted', !eb && 'eBay', !vcR && 'Vestiaire'].filter(Boolean);
    // (7 déc.) L'ÉCHÉANCE DU JOUR passée à l'envoi : une limite LUE aujourd'hui (Vinted : l'e-mail du bordereau,
    // avec son heure ; eBay : l'instant `shipByDate`), pas encore passée — la plus proche. Une limite avant 10 h
    // sonne alors pendant les heures calmes (`echeancePressante`), comme le rappel des retraits ; sinon il
    // attendait le récapitulatif du réveil (8 h 07 au plus tôt).
    const echeancesDuJour = [];
    if (c && c.premierLu && c.premierLu.aujourdhui && c.premierLu.aujourdhui.heure) echeancesDuJour.push(c.premierLu.aujourdhui.at);
    if (eb) { try { const ce = colisEbay(d.ebay); for (const x of ((ce && ce.aPoster) || [])) if (x && x.jours === 0 && Number.isFinite(x.limite)) echeancesDuJour.push(x.limite); } catch (_) {} }
    const maintenantMatin = Date.now();
    const echeanceMatin = echeancesDuJour.filter((x) => Number.isFinite(x) && x > maintenantMatin).sort((a, b) => a - b)[0] || null;

    // Anti-doublon : une seule notification par jour pour un même total.
    const dedupLu = await getRow('ship_reminder_dedup');
    // (11 nov., M81) un mémo illisible n'est pas « jamais notifié » : rien ne part.
    if (dedupLu === undefined) return { urssaf, fiscal, bilan, retrait, offremini, relecture, capture, fraicheur, comptesRelies, moderation, comptesBloques, avisBas, prixAchat, skipped: 'mémo illisible — rien', total };
    // (7 déc.) + les sites pas relus : un passage suivant qui lit TOUT n'est pas « déjà notifié » (il dit le vrai total).
    const manqueCle = manque.join(',');
    const memeJour = (d) => !!d && d.date === today && d.total === total && (d.nePasPoster || 0) === nePasPoster && String(d.manque || '') === manqueCle;
    if (memeJour(dedupLu)) return { urssaf, fiscal, bilan, retrait, offremini, relecture, capture, fraicheur, comptesRelies, moderation, comptesBloques, avisBas, prixAchat, skipped: 'déjà notifié', total };

    // (5 déc., lot 1) Une RELANCE après 9 h (heure de Paris — un cron GitHub qui a glissé) : le rappel
    // « du matin » ne part plus ce jour-là ; il est NOTÉ dans le bilan, jamais tu ; rien n'est réservé.
    // (Le cron de Vercel passe à 6 h ou 7 h à Paris : il n'est pas concerné.)
    if ((total > 0 || nePasPoster > 0) && (contexteVendeur.getStore() || {}).relance === true && heureParisMinutes(Date.now()) >= HEURE_LIMITE_MATIN_MIN) return { urssaf, fiscal, bilan, retrait, offremini, relecture, capture, fraicheur, comptesRelies, moderation, comptesBloques, avisBas, prixAchat, skipped: 'après 9 h (heure de Paris) : le rappel du matin ne part plus aujourd’hui', tardif: true, total };
    if ((total > 0 || nePasPoster > 0) && await pushCategorieActive('expedier')) {
      // (11 nov., B130) réservé AVANT l'envoi : deux passages ⇒ une seule notification.
      const res = await reserverDedup('ship_reminder_dedup', memeJour, () => ({ date: today, total, nePasPoster, ...(manqueCle ? { manque: manqueCle } : {}) }));
      if (!res.reserve) return { urssaf, fiscal, bilan, retrait, offremini, relecture, capture, fraicheur, comptesRelies, moderation, comptesBloques, avisBas, prixAchat, skipped: res.raison === 'deja' ? 'déjà notifié' : 'mémo illisible — rien', total };
      const donneesMatin = { overdue, aVerifier, dueToday, dueTomorrow, ebayDus, vestiaireDus: vcDus, nePasPoster, vinted: c ? { premier: c.premier, estimees: c.estimees } : null, manque };
      const txt = texteMatin(donneesMatin);
      // (11 nov.) Des colis dus aujourd'hui (ou en retard) : urgent — il passe un jour calme.
      // (7 déc.) + l'échéance du jour (heures calmes : une limite avant 10 h sonne) et la rédaction dans la langue du compte.
      await sendPushToAll({ cat: 'expedier', ...txt, tag: 'ship-reminder', url: DESTINATIONS.colis({}), redaction: { sorte: 'colisMatin', ...donneesMatin }, ...(echeanceMatin ? { echeance: echeanceMatin } : {}), ...(overdue + dueToday > 0 ? { urgent: true } : {}) });
    } else await ecrireDedup('ship_reminder_dedup', { date: today, total, nePasPoster, ...(manqueCle ? { manque: manqueCle } : {}) });
    return { urssaf, fiscal, bilan, retrait, offremini, relecture, capture, fraicheur, comptesRelies, moderation, comptesBloques, avisBas, prixAchat, overdue, aVerifier, dueToday, dueTomorrow, total,
      ...(c ? { heures: { aujourdhui: c.premier.aujourdhui ? c.premier.aujourdhui.heure : null, demain: c.premier.demain ? c.premier.demain.heure : null }, estimees: c.estimees, sansLimite: c.sansLimite } : {}),
      ebay: eb ? { aPoster: eb.total, dus: ebayDus, nePasPoster } : null, vestiaire: vcR ? { aPoster: vcR.total, dus: vcDus } : null, ...(vintedSkip ? { vintedSkip } : {}), ...(manque.length ? { manque } : {}) };
}

// Le texte du matin : une fonction pure (le banc la juge par la sortie de la
// route). L'HEURE limite est écrite quand l'email la donne (« 1 demain avant
// 10 h ») ; une date ESTIMÉE (pas de bordereau reçu) est dite estimée. Rien
// sur ce que fait Vinted après l'heure : on ne l'a pas mesuré.
// « du retard ! » ne part QUE sur une limite LUE et dépassée (`overdue`) ; une
// date ESTIMÉE dépassée est « à vérifier sur Vinted » (`aVerifier`), jamais un
// retard (revue du 22 octobre).
// (7 déc., lot notifs-serveur) Le texte vit dans api/_lib/colis-rappel-textes.js (cinq langues,
// le français mot pour mot celui d'avant) ; `manque` (un site pas relu) y est NOMMÉ : « au moins ».
export function texteMatin(d) { return redigerColisMatin(d || {}, 'fr'); }

// ── LES DONNÉES DES COLIS — LE MATIN ET LE SOIR LISENT LA MÊME CHOSE ────────
// La liste « à expédier » (`txsAExpedier`) et la date limite de chaque vente
// (`limiteExpedition`, api/_lib/limite-envoi.js) : comptes, réglages (`main`
// projeté, §4.4), ventes moissonnées (liste + résumé), commandes eBay, et les
// bordereaux reçus par email (leur date limite, AVEC l'heure). Chaque source
// vaut `null` quand sa lecture a échoué (« rien lu » ne vaut pas « rien »).
const MAIN_COLIS = [CLE_ANNULEES_LUI, 'vinted_ship_done', 'vinted_bords_shipped', 'vinted_bords_hidden', 'vrm_lbc_colis_done', 'vrm_vc_colis_done', 'vrm_vc_numeros', 'vrm_vc_liens', 'vinted_accounts_hidden'];
// (9 nov.) Les bordereaux + ce qui a été RELU dans le texte de l'e-mail des anciens
// (transporteur, n° Mondial Relay — api/_lib/transporteur-anciens.js), seulement là où
// le bordereau n'a rien : la même fusion que le widget et l'app. Ligne illisible ⇒ rien fusionné.
async function lireBordsAvecRelus(select) {
  const [b, relus] = await Promise.all([
    fetchPaginated(scoped(`app_data?id=like.${prefixeLike('email_bord_')}&select=${select}`)),
    fetchPaginated(scoped(REQ_RELUS)).catch(() => null),
  ]);
  return avecRelus(b, relus);
}
const BORD_COLIS = 'dateLimite:data->>dateLimite,transaction:data->>transaction,suivi:data->>suivi,numero:data->>numero,receivedAt:data->>receivedAt,filename:data->>filename';
// (9 nov., charge — scripts/charge/) LES LISTES DE VENTES SEULEMENT QUAND ELLES SERVENT.
// Le matin et le soir lisaient la liste ENTIÈRE de chaque compte (≈ 100 Ko par
// compte, ~2 Mo par vendeur et par jour au banc) pour trois usages : le résumé
// « à expédier » (posé par l'extension DANS la ligne), la date des ventes à
// expédier (limite estimée) et les n° connus (ventes vues par e-mail). On lit
// d'abord le résumé seul (`txns`, `dates`, `capturedAt`) ; la liste entière n'est
// relue QUE si un compte lié n'a pas de résumé (extension d'avant), si une vente
// vue par e-mail est à juger (tous les comptes, exactement comme avant), ou pour
// les comptes d'une vente à expédier sans date. Le résultat est le même qu'avec
// les listes entières (scripts/audit-charge-rappels.cjs le compare).
const SEL_RESUME_VENTES = 'id,txns:data->resume->txns,dates:data->resume->dates,cap:data->>capturedAt';
const SEL_LISTE_VENTES = 'id,orders:data->payload->my_orders,txns:data->resume->txns,cap:data->>capturedAt';
const uidLigneVentes = (id) => (String(id || '').match(/^harvest_(.+?)_orders_sold$/) || [])[1] || '';
async function lireVentesColis(comptesL, lireListes) {
  const resumes = await fetchPaginated(scoped(`app_data?id=like.harvest_%25_orders_sold&select=${SEL_RESUME_VENTES}`));
  if (!Array.isArray(resumes)) return null;
  const vivants = Array.isArray(comptesL) ? new Set(comptesL.map((c) => String((c && c.vinted_user_id) || '')).filter(Boolean)) : null;
  // Comptes liés pas sus, ou un compte lié sans résumé : la lecture d'avant.
  const sansResume = resumes.some((l) => { const u = uidLigneVentes(l && l.id); return u && (!vivants || !vivants.size || vivants.has(u)) && !Array.isArray(l.txns); });
  if (!vivants || !vivants.size || sansResume) return { lignes: await lireListes(), entieres: true };
  return { lignes: resumes.map((l) => ({ id: l.id, orders: null, txns: l.txns, cap: l.cap, dates: l.dates })), entieres: false };
}
// Complète `d` (lu par résumé) avec les listes entières là où elles servent.
// Rend `d` (inchangé quand rien ne manque) ; une relecture ratée rend `null`
// pour les commandes (« pas su », comme une lecture ratée d'avant).
async function completerVentesColis(d, lireListes) {
  if (!d || !d.commandes || d.listesEntieres) return d;
  const mettre = (lignes) => {
    if (!Array.isArray(lignes)) { d.commandes = null; return; }
    for (const l of lignes) { const u = uidLigneVentes(l && l.id); if (u && d.commandes[u]) d.commandes[u].orders = Array.isArray(l.orders) ? commandesStatutFr(l.orders) : []; }
  };
  // 1. Une vente vue par e-mail se juge sur les n° de TOUTES les listes : si le
  //    résumé seul en laisse une à juger, toutes les listes sont relues (comme avant).
  const avecResume = ventesEmailColis(d);
  if (avecResume.txs.length) { mettre(await lireListes()); d.listesEntieres = true; return d; }
  // 2. La date des ventes à expédier sans date dans le résumé : leurs seuls comptes.
  const t = txsAExpedier(d);
  if (!t) return d;
  const manque = new Set();
  for (const tx of t.vinted) {
    let date = null, uid = null;
    for (const [u, l] of Object.entries(d.commandes)) {
      if (!Array.isArray(l.txns) || !l.txns.map(String).includes(String(tx))) continue;
      uid = uid || u;
      const dl = l.dates && typeof l.dates === 'object' && !Array.isArray(l.dates) ? l.dates[String(tx)] : null;
      if (typeof dl === 'string' && Number.isFinite(Date.parse(dl))) { date = dl; break; }
    }
    if (!date && uid) manque.add(uid);
  }
  if (!manque.size) return d;
  const ids = [...manque].map((u) => encodeURIComponent(`harvest_${u}_orders_sold`)).join(',');
  mettre(await fetchPaginated(scoped(`app_data?id=in.(${ids})&select=${SEL_LISTE_VENTES}`)));
  return d;
}
async function lireDonneesColis() {
  const BORD = BORD_COLIS;
  const lireListes = () => fetchPaginated(scoped(`app_data?id=like.harvest_%25_orders_sold&select=${SEL_LISTE_VENTES}`));
  const comptesP = fetchPaginated(scoped('vinted_accounts?select=vinted_user_id,login'));
  const [comptesL, m, ventes, ebay, bords, lbcL, vcV, vcL, dep, mailsVentes, panneau, ventesMailSites] = await Promise.all([
    comptesP,
    getRowProjete('main', MAIN_COLIS),
    comptesP.then((c) => lireVentesColis(c, lireListes)),
    lireCommandesEbay(),
    lireBordsAvecRelus(BORD),
    // (1er nov., audit A4) Les colis Leboncoin et Vestiaire : leurs seules ventes (§4.4).
    getRowProjete('lbc_ventes', ['ventes']),
    getRowProjete('vc_ventes', ['ventes']),
    getRowProjete('vc_listings', ['liens']),
    // (8 nov.) Les départs prouvés chez le transporteur (api/_lib/depart-colis.js).
    fetchPaginated(scoped(`app_data?id=like.depart_*&select=${SELECT_DEPART_META}`)),
    // (8 nov.) Les ventes vues par e-mail (scalaires `meta->>`) et le choix « hors des totaux » du panneau.
    fetchPaginated(scoped(reqVentesEmail(Date.now()))),
    getRow('panel_accounts_off'),
    // (10 déc.) Les ventes Leboncoin / eBay lues dans leur e-mail (scalaires projetés) : le même « à envoyer » que l'app et le widget.
    fetchPaginated(scoped('app_data?' + requeteVentesEmailSites())),
  ]);
  const departs = Array.isArray(dep) ? departsParSuivi(dep) : null;
  // (8 nov., « à envoyer » prouvé) Les preuves de départ de la règle de Colis (api/_lib/depart-vente.js).
  const preuves = await lirePreuvesDepart((p) => fetchPaginated(scoped(p)), (x) => avecSuiviDuSujet(relireLigneMeta(x)));
  const comptes = Array.isArray(comptesL) ? comptesL.map((c) => ({ uid: String((c && c.vinted_user_id) || '') })).filter((c) => c.uid) : null;
  const lignes = ventes ? ventes.lignes : null;
  let commandes = null;
  if (Array.isArray(lignes)) {
    commandes = {};
    for (const l of lignes) {
      const um = String((l && l.id) || '').match(/^harvest_(.+?)_orders_sold$/);
      if (um) commandes[um[1]] = { orders: Array.isArray(l.orders) ? commandesStatutFr(l.orders) : [], txns: Array.isArray(l.txns) ? l.txns : null, cap: l.cap || null, ...(l.dates !== undefined ? { dates: l.dates } : {}) };
    }
  }
  const ventesEmail = ventesEmailDuBanc(ventesMailSites, lbcL, vcV, ebay);
  // (29 déc., revue api-sécurité) Les transactions du résumé, RELUES (scalaires `meta->>`, par leur n°, comme le widget) et les
  // litiges : la pose de `txsAExpedier` (api/_lib/txns-a-jour.js). Lecture ratée ⇒ `null` : le résumé tel quel.
  const { etatsTxn, litiges } = await etatsDuResume(commandes);
  return completerVentesColis({ ventesEmail, etatsTxn, litiges, comptes, commandes, listesEntieres: !ventes || ventes.entieres, main: m === undefined ? null : objet(m), ebay, bords, departs, preuves,
    mailsVentes: Array.isArray(mailsVentes) ? mailsVentes : null, panneau: panneau === undefined ? null : objet(panneau),
    lbcVentes: lbcL === undefined ? null : (objet(lbcL && lbcL.ventes) || {}),
    vc: (vcV === undefined || vcL === undefined) ? null : { ventes: (vcV && vcV.ventes) || null, liens: (vcL && vcL.liens) || {}, auto: numerosVcAvecLiens((objet(m) && objet(m).vrm_vc_numeros) || {}, objet(m) && objet(m).vrm_vc_liens), fait: (objet(m) && objet(m).vrm_vc_colis_done) || {}, departs } }, lireListes);
}
// (29 déc., revue api-sécurité) Les états relus des transactions des résumés (par n°, 40 à la fois) et les litiges lus.
async function etatsDuResume(commandes) {
  const txs = [...new Set(Object.values(commandes || {}).flatMap((l) => (Array.isArray(l && l.txns) ? l.txns.map(String) : [])))].filter((t) => /^\d{1,20}$/.test(t));
  const litP = lireLignesLitiges((q) => fetchPaginated(scoped(`app_data?${q}`))).catch(() => null);
  let etatsTxn = [];
  try {
    for (let i = 0; i < txs.length; i += 40) {
      const j = await fetchPaginated(scoped(`app_data?id=like.harvest_%25_txn_%25&meta->>id=in.(${txs.slice(i, i + 40).join(',')})&select=tx:meta->>id,s:meta->>status,su:meta->>status_updated_at,ss:meta->>ship_status_title,cap:meta->>capturedAt`));
      if (!Array.isArray(j)) { etatsTxn = null; break; }
      etatsTxn.push(...j);
    }
  } catch (_) { etatsTxn = null; }
  const litiges = await litP;
  return { etatsTxn, litiges: Array.isArray(litiges) ? litiges : null };
}
// (10 déc.) La liste des ventes e-mail des autres sites (api/_lib/ventes-email-sites.js), la règle de l'app : `null` = e-mails
// illisibles (rien ajouté). Une capture pas sue (Leboncoin, Vestiaire, eBay) ⇒ rien de ce site (on ne sait pas si c'est un double).
function ventesEmailDuBanc(lignes, lbcL, vcV, ebay) {
  if (!Array.isArray(lignes)) return null;
  const vc = vcV === undefined ? null : Object.entries(objet(vcV && vcV.ventes) || {}).map(([id, v]) => ({ id, productId: v && v.productId }));
  return ventesEmailSites({ lignes, vc, lbc: lbcL === undefined ? null : Object.values(objet(lbcL && lbcL.ventes) || {}), ebay: Array.isArray(ebay) ? ebay : null });
}
// Les ventes par transaction (leur DATE sert à la limite estimée), des seuls
// comptes encore liés — la même portée que `txsAExpedier`.
function ventesParTx(d) {
  const out = {};
  if (!d || !d.commandes) return out;
  const vivants = new Set((Array.isArray(d.comptes) ? d.comptes : []).map((c) => c.uid));
  for (const [uid, l] of Object.entries(d.commandes)) {
    if (vivants.size && !vivants.has(uid)) continue;
    for (const o of l.orders) if (o && o.transaction_id != null) out[String(o.transaction_id)] = o;
  }
  // (9 nov., charge) Liste pas relue : la date posée dans le résumé, par n° (même commande).
  for (const [uid, l] of Object.entries(d.commandes)) {
    if (vivants.size && !vivants.has(uid)) continue;
    const dl = l.dates && typeof l.dates === 'object' && !Array.isArray(l.dates) ? l.dates : null;
    if (!dl || !Array.isArray(l.txns)) continue;
    for (const t of l.txns) { const k = String(t); if (!out[k] && typeof dl[k] === 'string' && Number.isFinite(Date.parse(dl[k]))) out[k] = { transaction_id: k, date: dl[k] }; }
  }
  // (8 nov.) La vente vue par e-mail : sa date (l'arrivée de l'e-mail), comme dans l'app.
  for (const [t, o] of Object.entries(ventesEmailColis(d).ventes)) if (!out[t]) out[t] = o;
  return out;
}
// Le bordereau email de chaque transaction — la table de l'écran Colis
// (`bordsParTransaction`) : un bordereau qu'il a MASQUÉ ne donne pas la date.
const cleBord = (b) => String((b && (b.transaction || b.suivi || b.numero)) || '');
function bordsDuVendeur(d) {
  const cachees = objet(d && d.main && d.main.vinted_bords_hidden);
  return bordsParTransaction(d && Array.isArray(d.bords) ? d.bords : [], (b) => !!cachees[cleBord(b)]);
}

// ── LE RAPPEL DE LA VEILLE AU SOIR (retenu par Julien le 11 octobre) ────────
// ── devenu LE RÉSUMÉ DU SOIR (10 nov., lot AT : api/_lib/resume-soir.js) ─────
// Second cron (vercel.json, 18:00 UTC = 20 h à Paris l'été, 19 h l'hiver — le
// plan Hobby décale d'au plus une heure), MÊME route (`?moment=soir`, plafond de
// 12 fonctions), même garde CRON_SECRET, même catégorie `soir`, même mémo : UNE
// notification par soir. Elle ne dit plus « N colis à poster » mais ce qu'il y a
// à faire DEMAIN : colis dont la date limite LUE tombe demain (et ceux déjà en
// retard, les dates estimées passées), colis à retirer dont le dernier jour lu
// est demain, offres Vestiaire reçues qui expirent avant demain soir. Rien de
// tout ça ⇒ rien ne sonne. Les colis viennent de la règle du widget et du bilan
// (`txsAExpedier`, §11) et des dates limites de `compterEcheances` (l'heure lue
// dans l'e-mail, 22 octobre) ; `n` (le total à poster) reste dans la réponse du
// cron. Rien ne part : ventes Vinted illisibles (pas su), préférence « soir »
// coupée, déjà parti ce jour-là (mémo `soir_reminder_dedup` écrit AVANT l'envoi
// et confirmé). eBay (etc.) illisible ⇒ « au moins », nommé. Un retrait ou une
// offre pas lus ne sont pas dits (et le cron le rapporte).
// Le texte : `texteSoir`, fabriqué dans api/_lib/notif-apercus.js (l'aperçu de
// Paramètres → Notifications l'appelle aussi) — réexporté ici.
export { texteSoir };
// (11 nov., décision C8) `horaire` : le passage HORAIRE (GitHub, `passage=heure`) ne sert que
// les vendeurs qui ont CHOISI une heure ; le cron de Vercel sert les autres, comme avant. Les
// deux attendent que l'heure de Paris ait atteint la sienne (`soirALHeure`) ; le mémo du jour
// fait qu'un seul part. Préférences pas lues : le passage horaire ne fait rien, le cron d'avant
// garde son défaut (on ne devine pas une heure choisie).
// (16 nov., lot alerte-soir-colis) Les N° des colis Vinted, PAR IDENTITÉ : l'identifiant d'annonce
// de la transaction (`meta->>item_id` du détail lu, scalaire), puis `vinted_annonce_numeros[item].numero`
// projeté article par article (jamais la ligne `main` entière, §4.4). Rien de lu ⇒ {}.
async function numerosVintedDuSoir(txs) {
  const ids = [...new Set((txs || []).map(String).filter((t) => /^\d{1,20}$/.test(t)))].slice(0, 40);
  if (!ids.length) return {};
  const rows = await fetchPaginated(scoped(`app_data?id=like.harvest_%25_txn_%25&meta->>id=in.(${ids.join(',')})&select=tx:meta->>id,it:meta->>item_id`));
  if (!Array.isArray(rows)) return {};
  const itemDeTx = {};
  for (const r of rows) if (r && ids.includes(String(r.tx)) && /^\d{1,20}$/.test(String(r.it || ''))) itemDeTx[String(r.tx)] = String(r.it);
  const items = [...new Set(Object.values(itemDeTx))];
  if (!items.length) return {};
  // (23 nov., intégration) La clé (n° d'annonce) ENTRE GUILLEMETS : sans eux, PostgREST lit un rang de tableau (audit-chemin-json-guillemets).
  const sel = items.map((i) => `n${i}:data->vinted_annonce_numeros->"${i}"->>numero`).join(',');
  const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${scoped(`app_data?id=eq.main&select=${sel}`)}`, { headers: HEADERS });
  if (!r.ok) return {};
  const lignes = await r.json();
  const m = Array.isArray(lignes) && lignes[0] ? lignes[0] : {};
  const numeroDItem = {};
  for (const i of items) if (typeof m['n' + i] === 'string') numeroDItem[i] = m['n' + i];
  return numerosDesColis(ids.map((tx) => ({ tx })), itemDeTx, numeroDItem);
}
async function rappelDuSoir(maintenant = Date.now(), { horaire = false } = {}) {
  const today = parisDate(0);
  const deja = await getRow('soir_reminder_dedup');
  if (deja === undefined) return { soir: 'mémo illisible — rien envoyé' };
  if (deja && deja.date === today) return { soir: 'déjà envoyé' };
  const prefsSoir = await prefsDuVendeur();
  // (9 déc., lot resume-soir-20h) Préférences pas lues ⇒ rien (le cron comme le passage horaire) : on ne
  // devine ni son heure ni s'il a éteint le résumé (« pas su » ne vaut pas « oui »).
  if (!prefsSoir) return { soir: 'préférences pas lues — rien envoyé' };
  // (9 déc.) Sans heure choisie : 20 h, heure de Paris (HEURE_SOIR_DEFAUT, api/_lib/notif-textes.js), été comme
  // hiver — le cron de Vercel de 18:00 UTC (19 h l'hiver) attend ; le passage horaire et les relances la servent.
  if (!(await pushCategorieActive('soir'))) return { soir: 'désactivé par le vendeur' };
  if (!resumeSoirActif(prefsSoir)) return { soir: 'résumé du soir éteint par le vendeur' };
  if (!soirALHeure(prefsSoir, maintenant)) return { soir: `pas encore ${reglageSoir(prefsSoir).heure ?? HEURE_SOIR_DEFAUT} h` };
  // (12 déc., crons-supabase) Après 23 h 30 (Paris), un passage en retard n'envoie plus le résumé du soir (rien n'est mémorisé).
  if (soirTropTard(maintenant)) return { soir: 'trop tard (après 23 h 30, heure de Paris) — rien envoyé' };
  const d = await lireDonneesColis();
  const t = txsAExpedier(d);
  if (!t) return { soir: 'lecture ratée — rien envoyé' };
  // (1er nov., audit A4) + Leboncoin et Vestiaire : le nombre de Colis (§11).
  const manque = colisManque(t);
  const n = totalColis(t);
  // Les échéances : seulement CES ventes. Demain, une limite d'aujourd'hui (ou
  // d'avant) est déjà passée : « en retard ». ⚠️ (revue du 22 oct.) Une limite
  // ESTIMÉE (vente + 7 j) passée demain n'est pas « en retard » : `aVerifier`.
  // (10 nov.) « Demain » = les limites LUES seulement (une estimée n'est qu'un
  // plancher) ; l'heure = la plus proche des lues. Bordereaux illisibles ⇒ les
  // dates Vinted ne sont pas sues : Vinted nommé (« au moins »).
  // (16 nov., lot alerte-soir-colis) COLIS PAR COLIS, par identité (api/_lib/soir-colis.js) : chaque colis déjà
  // dit un soir précédent ne fait plus sonner — sauf si sa date limite est demain. (7 déc., #1851) Vestiaire aussi,
  // par l'identifiant de SA vente.
  // (9 déc., lot resume-soir-20h) Quand le résumé PART, il compte TOUT (les colis déjà dits compris) : un
  // total partiel ne se présente jamais comme complet. Les N°, eux, ne sont redits que pour les colis neufs.
  const manqueDates = [...manque];
  let vintedSoir = [];
  if (Array.isArray(d.bords)) vintedSoir = colisVintedDuSoir({ txs: [...t.vinted], ventes: ventesParTx(d), bords: bordsDuVendeur(d), maintenant });
  else if (t.vinted.size) manqueDates.unshift('Vinted');
  let ebaySoir = [];
  if (t.ebay) { try { const ce = colisEbay(d.ebay, maintenant); ebaySoir = colisEbayDuSoir(ce && ce.aPoster, maintenant); } catch (_) { ebaySoir = []; } }
  // (7 déc., lot notifs-serveur) Vestiaire COLIS PAR COLIS, par identité (`c:<id de la vente>`) : un colis
  // Vestiaire en retard était redit chaque soir (il était ajouté en nombres, sans mémoire).
  let vcSoir = [];
  if (t.vestiaire) { try { vcSoir = colisVcDuSoir(colisVcAPoster(d.vc, maintenant), maintenant); } catch (_) { vcSoir = []; } }
  const memoColis = deja && typeof deja.colis === 'object' ? deja.colis : {};
  const tous = [...vintedSoir, ...ebaySoir, ...vcSoir];
  const dits = aDireCeSoir(tous, memoColis, today);
  const deJa = tous.length - dits.length;
  const nb = (cl) => tous.filter((c) => c.classe === cl).length;
  const retard = nb('retard'), aVerifier = nb('verifier'), demain = nb('demain'), ceSoir = nb('ceSoir');
  const premiereHeure = (cl) => { const l = tous.filter((c) => c.classe === cl && c.heure && c.cle.startsWith('v:')).sort((a, b) => a.at - b.at); return l.length ? l[0].heure : null; };
  // L'heure n'est dite que si TOUS les colis de la classe sont des Vinted (eBay, Vestiaire : pas d'heure ici).
  const seulVinted = (cl) => !tous.some((c) => c.classe === cl && !c.cle.startsWith('v:'));
  // Les N° des colis Vinted NEUFS ce soir (identité : item_id de la transaction → N°). Pas su ⇒ sans N°.
  let nums = null;
  try {
    const parTx = await numerosVintedDuSoir(dits.filter((c) => c.tx).map((c) => c.tx));
    const liste = (cl) => dits.filter((c) => c.classe === cl && c.tx && parTx[c.tx]).map((c) => parTx[c.tx]);
    nums = { demain: liste('demain'), ceSoir: liste('ceSoir'), retard: liste('retard') };
  } catch (_) { nums = null; }
  const colis = { demain, ceSoir, retard, aVerifier, manque: manqueDates, nums,
    heure: seulVinted('demain') ? premiereHeure('demain') : null, heureCeSoir: seulVinted('ceSoir') ? premiereHeure('ceSoir') : null };
  // (9 déc.) TOUS les colis à retirer : arrivée prouvée, aucune fin prouvée par aucune identité (la règle du
  // matin, `rappelsRetraitDuJour`, jourCible 'tous') ; 'demain' = dernier jour LU demain. Lecture ratée ⇒
  // « pas su » : les retraits ne sont pas dits (et ne font pas sonner), le cron le rapporte.
  // Font sonner : un colis arrivé depuis le dernier résumé (mémo `retraits` de `soir_reminder_dedup`, par
  // n° de suivi), ou un dernier jour demain qui n'a pas eu son « 📍 Demain dernier jour » ce matin (13 nov. :
  // une notification par colis et par jour, mémo `colis_retrait_dedup`).
  let retraits = null, retraitsNeufs = 0, memoRetraits = null;
  try {
    const rr = await retraitsDuJour(maintenant, 'tous');
    const memo = typeof rr === 'string' ? undefined : await getRow('colis_retrait_dedup');
    if (typeof rr !== 'string' && memo !== undefined) {
      const dejaDits = objet(memo && memo.envoyes);
      const vusSoir = objet(deja && deja.retraits);
      // `veille` : son vrai état (dernier jour demain) ; `etat` : ce que le résumé en DIT — un dernier jour déjà
      // rappelé ce matin reste COMPTÉ (le total n'est jamais partiel) mais son « dernier jour » n'est pas redit.
      retraits = rr.liste.filter((x) => x.etat === 'demain' || x.etat === 'present').map((x) => ({ suivi: x.suivi, lieu: x.lieu, tx: txUniqueDe(rr.txsPar, x.suivi),
        veille: x.etat === 'demain', etat: x.etat === 'demain' && dejaDits[x.cle] !== today ? 'demain' : 'present', cle: x.cle }));
      retraitsNeufs = retraits.filter((x) => !vusSoir[x.suivi] || (x.veille && dejaDits[x.cle] !== today && vusSoir[x.suivi] !== 'demain:' + today)).length;
      memoRetraits = {};
      for (const x of retraits) memoRetraits[x.suivi] = x.veille ? 'demain:' + today : (vusSoir[x.suivi] || today);
    }
  } catch (_) { retraits = null; }
  // Les offres Vestiaire reçues qui expirent avant demain soir (projetées, jamais `select=data`).
  let offres = null;
  try {
    const [ligne, regle] = await Promise.all([getRowProjete('vc_offres', ['offres', 'capturedAt']), regleDuVendeur(proprietaireCourant()).catch(() => null)]);
    offres = offresVcDemain(ligne, { maintenant, demain: parisDate(1), horsPlan: (cpt) => venteAutreHorsPlan(regle, 'vestiaire', cpt) });
  } catch (_) { offres = null; }
  const neuf = dits.length > 0 || retraitsNeufs > 0 || (Array.isArray(offres) && offres.length > 0);
  let langue = 'fr';
  try { langue = await langueDuVendeur(); } catch (_) { langue = 'fr'; }
  const r = resumeDuSoir({ colis, retraits, offres, neuf, langue });
  const bilan = { n, retard, ceSoir, aVerifier, demain, dejaDits: deJa, auMoins: manqueDates.length > 0, manque: manqueDates,
    retraits: retraits === null ? 'pas su' : retraits.length, retraitsNeufs, offres: offres === null ? 'pas su' : offres.length };
  if (!r.envoyer) return { soir: r.raison, ...bilan };
  if (!(await ecrireDedup('soir_reminder_dedup', { date: today, n, compte: r.compte, colis: memoColisApres(memoColis, dits, today), retraits: memoRetraits || objet(deja && deja.retraits) }))) return { soir: 'mémo non écrit — rien envoyé' };
  const envoi = await sendPushToAll({ cat: 'soir', title: r.title, body: r.body, tag: 'soir-' + today, url: r.url, redaction: { sorte: 'resumeSoir', ...r.donnees } });   // (7 déc., #1851) refait dans la langue du compte
  return { soir: 'envoyé', ...bilan, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}
// (5 nov.) `?moment=reveil` : à la fin de ses heures calmes, UNE notification
// dit ce qui est arrivé pendant (api/_lib/reveil-calme.js). Rien d'autre.
// Le mémo du jour est écrit AVANT l'envoi (un envoi raté ne part pas deux fois) ;
// mémo pas écrit ⇒ rien ne part.
// (11 nov.) Le passage du réveil sert AUSSI les rappels posés par le vendeur (« Me le rappeler ») :
// ils sonnent à 9 h (Paris), après les heures calmes. Un échec de l'un n'empêche pas l'autre.
async function traiterVendeurReveil(maintenant = instantNotif()) {   // (11 nov.) l’horloge des notifications (bancs : simulée ; production : maintenant)
  let r;
  try { r = await recapReveil(maintenant); } catch (e) { r = { reveil: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  return { ...r, rappels: await rappelsPersoSur() };
}
// ── « ME LE RAPPELER » (11 nov., api/_lib/rappels-perso.js) ──────────────────
// Les rappels que le VENDEUR a posés lui-même (jamais proposés par VRM, §3) :
// `main` lu PROJETÉ sur `vrm_rappels` seulement (§4.4), le mémo `rappels_perso_dedup`
// lu en trois états (illisible ⇒ rien) et écrit AVANT l'envoi, confirmé (sinon
// rien ne part, et rien ne part deux fois). Famille « Rappels » coupée ⇒ rien.
// Heures calmes ⇒ on N'ENVOIE PAS et on n'écrit pas le mémo : le passage suivant
// (réveil toutes les 30 min le matin, puis le soir) le fera sonner à son heure.
// La réponse ne porte que des nombres : jamais une note, un N° ou un titre.
async function rappelsPersoSur() {
  try {
    const maintenant = instantNotif();
    const main = await getRowProjete('main', [CLE_RAPPELS]);
    if (main === undefined) return { etat: 'pas-su' };
    const rappels = lireRappels(main && main[CLE_RAPPELS]);
    if (!rappels.some((r) => r.etat === 'actif')) return { etat: 'aucun' };
    const memo = await getRow(MEMO_RAPPELS);
    if (memo === undefined) return { etat: 'memo-illisible' };
    let envoyes = memo && memo.envoyes;
    let dus = rappelsDus(rappels, envoyes, maintenant);
    if (!dus.length) return { etat: 'rien-de-du' };
    // (5 déc., lot 4) Repris du créneau d'avant (retard du SERVEUR) : au-delà de 30 min, sauté et NOTÉ
    // (le mémo le marque traité : il ne sonnera pas plus tard dans la journée). Sinon : la règle d'avant.
    let sautes = 0;
    if ((contexteVendeur.getStore() || {}).repris === true) {
      const p = partagerRetardServeur(dus, maintenant);
      if (p.sautes.length) {
        if (!(await ecrireDedup(MEMO_RAPPELS, { envoyes: memoApres(envoyes, p.sautes, maintenant), at: new Date(maintenant).toISOString() }))) return { etat: 'memo-non-ecrit', n: dus.length };
        sautes = p.sautes.length;
        if (!p.garder.length) return { etat: 'saute-retard-serveur', sautes };
        const memo2 = await getRow(MEMO_RAPPELS);
        if (memo2 === undefined) return { etat: 'memo-illisible', sautes };
        envoyes = memo2 && memo2.envoyes;
      }
      dus = p.garder;
    }
    if (!(await pushCategorieActive('rappel'))) return { etat: 'coupe', n: dus.length };
    const prefs = await prefsDuVendeur();
    if (dansHeuresCalmes(prefs || {}, 'rappel', instantCalme())) return { etat: 'heures-calmes', n: dus.length };
    if (!(await ecrireDedup(MEMO_RAPPELS, { envoyes: memoApres(envoyes, dus, maintenant), at: new Date(maintenant).toISOString() }))) return { etat: 'memo-non-ecrit', n: dus.length };
    let envoi;
    if (dus.length === 1) {
      const r = dus[0], t = texteRappel(r);
      envoi = await sendPushToAll({ cat: 'rappel', title: t.title, body: t.body, tag: TAG_RAPPEL(r.id), url: lienRappel(r, lienNotif) });
    } else {
      const t = texteRappels(dus);
      envoi = await sendPushToAll({ cat: 'rappel', title: t.title, body: t.body, tag: TAG_RAPPEL('jour-' + dus[0].jour), url: lienNotif('journee', { section: 'rappels' }) });
    }
    return { etat: 'envoye', n: dus.length, ...(sautes ? { sautes } : {}), envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
  } catch (e) { return { etat: 'echec' }; }
}
async function recapReveil(maintenant = instantNotif()) {
  const prefs = await prefsDuVendeur();
  // (8 nov.) Heures calmes allumées par défaut : seul un `actif: false` posé les éteint.
  // Préférences pas sues ⇒ rien (« pas su » n'envoie pas un récapitulatif inventé).
  if (!prefs) return { reveil: 'pas-su' };
  // (11 nov.) Des jours calmes posés suffisent (heures calmes éteintes ou non).
  const rj = reglageJours(prefs);
  if (!reglageCalme(prefs).actif && !rj.jours.length && !rj.conges) return { reveil: 'calme-eteint' };
  const memo = await getRow(ID_REVEIL);
  if (memo === undefined) return { reveil: 'pas-su' };
  const [journal, lu] = await Promise.all([lireJournal(), lireLu()]);
  const r = resumeReveil({ prefs, journal, lu, dejaJour: memo && memo.jour, dejaSeq: memo && Number.isSafeInteger(memo.seq) ? memo.seq : null, dejaAt: memo && memo.at, maintenant });
  if (!r.envoyer) return { reveil: r.raison };
  if (!(await ecrireDedup(ID_REVEIL, { jour: r.jour, n: r.n, at: new Date(maintenant).toISOString(), ...(Number.isSafeInteger(r.seq) ? { seq: r.seq } : {}) }))) return { reveil: 'memo-non-ecrit' };
  const envoi = await sendPushToAll({ title: r.title, body: r.body, url: r.url, tag: 'vrm-reveil' });
  return { reveil: 'envoye', n: r.n, sent: envoi && envoi.sent };
}
// (11 nov., lot `notifs-groupees`) LE PASSAGE DE 15 MIN. Seuls les vendeurs qui
// ont une fenêtre échue (`push_journal.data->>attenteJusqua` ≤ maintenant, une
// projection : aucun `select=data`). (L'heure du résumé du soir a son passage
// horaire, décision C8 : `traiterVendeurSoirHeure`.) Une
// lecture ratée ⇒ rien (503, on repassera). Un vendeur qui plante n'arrête pas
// les autres. Budget : 240 s.
async function passageGroupe(maintenant = Date.now(), { jusqua = Infinity } = {}) {
  const debut = Date.now();
  const iso = new Date(maintenant).toISOString();
  const dus = await fetchPaginated(`app_data?id=eq.push_journal&data->>attenteJusqua=lte.${encodeURIComponent(iso)}&select=owner`);
  if (!dus) return { fait: false, raison: 'pas su' };
  const uniq = (l) => [...new Set(l.map((x) => x && x.owner && String(x.owner)).filter(Boolean))];
  const aVider = uniq(dus);
  let echecs = 0, envoyes = 0, budgetAtteint = false;
  const bilans = [];
  const tache = async (o, f) => { try { return await contexteVendeur.run({ owner: o }, f); } catch (e) { echecs += 1; return { erreur: String((e && e.message) || e).slice(0, 120) }; } };
  // (5 déc.) L'ordre tourne à chaque passage, une file plutôt que des paquets (api/_lib/cron-lots.js, `passerTour`).
  const tour = await passerTour({ owners: aVider, cle: 'groupe|' + creneauPassage(maintenant), budgetMs: Math.min(GROUPE_BUDGET_MS, jusqua - debut), parallele: VENDEURS_EN_PARALLELE, debut,
    traiter: (o) => tache(o, () => vidangerResume()) });
  budgetAtteint = tour.budgetAtteint;
  tour.resultats.forEach((r) => { if (r && r.vidange === 'envoye') envoyes += 1; bilans.push(r && typeof r === 'object' ? r : {}); });
  return { fait: true, fenetres: aVider.length, resumes: envoyes, echecs, budgetAtteint, bilans: bilans.slice(0, 50) };
}
// (16 nov., lot plateformes-restes) « VENDU ! » LEBONCOIN, eBAY, VESTIAIRE — api/_lib/ventes-sites-notif.js.
// Une vente NOUVELLE vue dans ce que VRM lit déjà (lbc_ventes, ebay_orders*, vc_ventes) sonne UNE fois
// (mémo `vrm_ventes_sites_vues` écrit AVANT l'envoi, puis le tag réservé dans `push_dedup`) ; la 1re
// lecture d'un compte ne sonne jamais (l'historique). Une lecture ratée ⇒ rien d'écrit, rien d'envoyé.
async function notifsVentesSites(maintenant = Date.now()) {
  try {
    const [memo, lbcL, ebay, vcV, vcL, mm] = await Promise.all([
      getRow(MEMO_VENTES_SITES), getRowProjete('lbc_ventes', ['ventes']), lireCommandesEbay(),
      getRowProjete('vc_ventes', ['ventes', 'lectures']), getRowProjete('vc_listings', ['liens']), getRowProjete('main', ['vrm_vc_numeros', 'vrm_vc_liens']),
    ]);
    if (memo === undefined) return { etat: 'memo-illisible' };
    const vcLu = vcV === undefined || vcL === undefined || mm === undefined ? null
      : vcV && vcV.ventes ? ventesVcDe({ ventes: vcV.ventes, lectures: vcV.lectures || null, liens: (vcL && vcL.liens) || {}, auto: numerosVcAvecLiens((mm && mm.vrm_vc_numeros) || {}, mm && mm.vrm_vc_liens) }) : null;
    const parSite = ventesDesSites({ lbc: lbcL && lbcL.ventes ? lbcL.ventes : null, ebay, vestiaire: vcLu },
      { lbcAnnulee: lbcAnnuleeServeur, etatCommandeEbay: etatCommandeEbayServeur, vcVenteAnnulee: vcVenteAnnuleeServeur, dateVenteVc: dateVenteVcServeur });
    const r = ventesANotifier(memo, parSite, maintenant);
    const change = JSON.stringify(r.memoApres.vus) !== JSON.stringify((memo && memo.vus) || {}) || JSON.stringify(r.memoApres.comptes) !== JSON.stringify((memo && memo.comptes) || {});
    if (!change) return { etat: 'rien', n: 0 };
    if (!(await ecrireDedup(MEMO_VENTES_SITES, r.memoApres))) return { etat: 'memo-non-ecrit', n: r.nouvelles.length };
    if (!r.nouvelles.length) return { etat: 'rien', premieres: r.premieres, n: 0 };
    if (!(await pushCategorieActive('vente'))) return { etat: 'coupe', n: r.nouvelles.length };
    let envoyees = 0;
    for (const v of r.nouvelles.slice(0, 10)) {
      const res = await modifierCas('push_dedup', (d) => { const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : []; if (ks.includes(v.tag)) return undefined; return { ...(d || {}), keys: [v.tag, ...ks].slice(0, 300) }; });
      if (res !== true) continue;                                  // déjà sonnée (e-mail Vestiaire) ou pas su : rien
      const url = v.site === 'vestiaire' ? DESTINATIONS.vcVente({ id: v.id }) : v.site === 'leboncoin' ? lienNotif('ventes', { site: 'leboncoin', cible: 'lbcvente', tx: v.id }) : lienNotif('ventes', { site: 'ebay' });
      await sendPushToAll({ ...texteVendu(donneesVendu(v)), tag: v.tag, url, cat: 'vente', evt: 'vente', site: v.site });
      envoyees++;
    }
    return { etat: 'envoye', n: r.nouvelles.length, envoyees };
  } catch (e) { return { etat: 'echec' }; }
}
// (30 nov., lot ebay-complet-lecture) LA VEILLE eBAY : seuls les vendeurs qui ont un jeton principal ou un registre eBay
// (projection `owner,id`, §4.4) ; un abonnement coupé ⇒ rien ; `VENDEURS_EN_PARALLELE` à la fois, 80 s pour commencer un lot, 40 s par vendeur. La réponse
// ne porte que des NOMBRES (aucun vendeur, aucun acheteur, aucun titre).
// (4 déc., lot ebay-temps-reel) `rapide` : la relecture des 15 min — seuls les comptes PAS en direct, au plus
// `RAPIDE_COMPTES_MAX` comptes pour tout le passage.
// (24 déc., ebay-quota) Le versement du compteur à la fin d'un passage : 3 s au plus (une lecture ratée n'écrit rien, le panier attend).
const verserQuotaBorne = () => Promise.race([verserQuotaEbay({ modifierDonnee: modifierDonneeEbay }).catch(() => null), new Promise((ok) => { const t = setTimeout(() => ok(null), 3000); if (t && t.unref) t.unref(); })]);
// Le contrôle « vendu ailleurs, encore sur eBay » (api/_lib/ebay-encore-serveur.js) : les mêmes dépendances à l'heure et toutes les 15 min.
const DEPS_ENCORE = () => ({ lire: fetchPaginated, lireDonnee: lireDonneeEbay, modifierDonnee: modifierDonneeEbay, lireReglageVendeur: lireReglageEbay, accessToken: jetonEbayVendeur,
  lireComptes: lireComptesEbay, comptesActifs, lireProjection: lireProjectionEbay, acces: accesVendeur, exclus: [PROPRIETAIRE_NEUTRE], maintenant: Date.now(),
  pousser: (o, n) => contexteVendeur.run({ owner: o }, () => sendPushToAll(n)) });
async function passageVeilleEbay({ rapide = false } = {}) {
  const debut = Date.now();
  // (24 déc., ebay-quota) LA VEILLE EST UNE RELECTURE AUTOMATIQUE : près du plafond d'eBay (commun à tout VRM), elle ralentit
  // (dès 70 % plus de relecture à 15 min, dès 80 % une heure sur trois), quota épuisé elle attend le jour suivant — les gestes du vendeur passent avant elle. Dit dans la réponse.
  const permis = await passageAutoPermis({ modifierDonnee: modifierDonneeEbay, rapide }).catch(() => ({ ok: true, niveau: 'inconnu' }));
  if (!permis.ok) return { fait: true, ralenti: permis.raison, quota: { niveau: permis.niveau, pct: permis.pct, api: permis.api }, vendeurs: 0, comptes: 0, lus: 0, echecs: 0 };
  let places = RAPIDE_COMPTES_MAX;
  const quota = () => (places-- > 0);
  // Ids EXACTS (jamais un balayage du préfixe gardé `ebay_tokens…`, où vit aussi le compteur des recherches :
  // audit-ebay-recherche « I ») : le jeton du compte principal et le registre des comptes eBay.
  const lignes = await fetchPaginated('app_data?or=(id.eq.ebay_tokens,id.eq.ebay_comptes)&select=owner,id');
  const owners = vendeursAvecEbay(lignes, [PROPRIETAIRE_NEUTRE]);
  if (!owners) return { fait: false, raison: 'pas su' };
  let comptes = 0, lus = 0, aReconnecter = 0, poussees = 0, echecs = 0, budgetAtteint = false, enDirect = 0, enAttente = 0, appels = 0, plafonnes = 0;
  const direct = { allumes: 0, echecs: 0, choisis: 0 };   // (18 déc., ebay-direct-defaut) « eBay en direct » allumé par défaut : des NOMBRES
  const tour = await passerTour({ owners, cle: 'ebay|' + (rapide ? 'r' : 'p') + '|' + creneauPassage(), budgetMs: 80000, parallele: VENDEURS_EN_PARALLELE, debut,
    surErreur: () => ({ fait: false, raison: 'erreur' }),
    traiter: (o) => avecAppelsEbay(o, () => contexteVendeur.run({ owner: o }, async () => {
      if ((await accesVendeur(o)) === false) return { fait: false, raison: 'abonnement' };
      const r = await veilleEbayVendeur(o, { pousser: (n) => sendPushToAll(n), budgetMs: 40000, rapide, quota });
      return r && typeof r === 'object' ? { ...r, appels: bilanAppels() } : r;
    })) });
  budgetAtteint = tour.budgetAtteint;
  {
    for (const r of tour.resultats) {
      if (r && r.appels) { appels += r.appels.appels || 0; if (r.appels.refus) plafonnes++; }
      if (!r || !r.fait) { if (r && r.raison !== 'abonnement') echecs++; continue; }
      if (r.directAllume) { direct.allumes += r.directAllume.allumes || 0; direct.echecs += r.directAllume.echecs || 0; direct.choisis += r.directAllume.choisis || 0; }
      for (const c of r.comptes || []) { if (c && c.saute) { if (c.raison === 'direct') enDirect++; else enAttente++; continue; } comptes++; if (c.commandes) lus++; if (['reconnecter', 'refuse-ebay', 'refresh-failed'].includes(c.raison)) aReconnecter++; poussees += c.poussees || 0; }
    }
  }
  await verserQuotaBorne();
  return { fait: true, vendeurs: owners.length, comptes, lus, aReconnecter, poussees, echecs, budgetAtteint, appels, plafonnes, quota: { niveau: permis.niveau, ralenti: !!permis.ralenti }, ...(rapide ? { rapide: true, enDirect, enAttente } : { direct }) };
}
// (22 déc., finitions-22dec) « LES MÊMES NOTIFS QUE VINTED » : le flux de notifications capté par l'extension, type par type
// (api/_lib/vinted-flux.js), au passage de 15 min. Seuls les vendeurs qui ont ALLUMÉ un type sont visités (le filtre est fait
// par la base sur `push_prefs.vintedFlux`, §4.4) ; le reste ne coûte rien. Réservé avant l'envoi (api/_lib/vinted-flux-notif.js).
async function passageFluxVinted(maintenant = Date.now(), { jusqua = Infinity } = {}) {
  const debut = Date.now();
  const lignes = await fetchPaginated('app_data?id=eq.push_prefs&data->vintedFlux=not.is.null&select=owner');
  if (!lignes) return { fait: false, raison: 'pas su' };
  const owners = [...new Set(lignes.map((x) => x && x.owner && String(x.owner)).filter((o) => o && o !== PROPRIETAIRE_NEUTRE))];
  let envoyees = 0, echecs = 0;
  const tour = await passerTour({ owners, cle: 'flux-vinted|' + creneauPassage(maintenant), budgetMs: Math.min(60000, jusqua - debut), parallele: VENDEURS_EN_PARALLELE, debut,
    traiter: (o) => contexteVendeur.run({ owner: o }, async () => notifierFluxVinted({ prefs: await prefsDuVendeur().catch(() => null), lire: (chemin) => fetchPaginated(scoped(chemin)),
      cas: (id, modif) => modifierCas(id, modif), pousser: (n) => sendPushToAll(n), maintenant })) });
  tour.resultats.forEach((r) => { if (r && r.envoyees) envoyees += r.envoyees; if (r && r.etat === 'echec') echecs += 1; });
  return { fait: true, vendeurs: owners.length, envoyees, echecs, budgetAtteint: tour.budgetAtteint };
}
async function passageVentesSites(maintenant = Date.now(), { jusqua = Infinity } = {}) {
  const debut = Date.now();
  const lignes = await fetchPaginated('app_data?or=(id.eq.lbc_ventes,id.eq.vc_ventes,id.like.ebay_orders*)&select=owner');
  if (!lignes) return { fait: false, raison: 'pas su' };
  const owners = [...new Set(lignes.map((x) => x && x.owner && String(x.owner)).filter((o) => o && o !== PROPRIETAIRE_NEUTRE))];
  let envoyees = 0, echecs = 0, budgetAtteint = false;
  const tour = await passerTour({ owners, cle: 'ventes-sites|' + creneauPassage(maintenant), budgetMs: Math.min(90000, jusqua - debut), parallele: VENDEURS_EN_PARALLELE, debut,
    traiter: (o) => contexteVendeur.run({ owner: o }, () => notifsVentesSites(maintenant)) });
  budgetAtteint = tour.budgetAtteint;
  tour.resultats.forEach((r) => { if (r && r.envoyees) envoyees += r.envoyees; if (r && r.etat === 'echec') echecs += 1; });
  return { fait: true, vendeurs: owners.length, envoyees, echecs, budgetAtteint };
}
// (11 nov., lot lbc-plus) LES REMISES EN MAIN PROPRE (api/_lib/remises-main-propre.js) :
// UNE notification une heure avant le rendez-vous qu'IL a posé (jamais proposé par VRM).
// Seuls les vendeurs dont `main.data->>vrm_remise_fin` est à venir sont visités (une
// projection filtrée par la base, §4.4) ; `main` lu PROJETÉ sur `vrm_remises` seule ; le
// mémo `remises_rappel_dedup` lu en trois états (illisible ⇒ rien) et écrit AVANT l'envoi,
// confirmé (sinon rien ne part, et rien ne part deux fois). Famille « Rappels » coupée ⇒
// rien. L'échéance (l'heure du rendez-vous) accompagne la notification : la porte commune
// la laisse passer tout de suite (< 24 h), heures calmes selon sa règle. La réponse ne
// porte que des nombres : jamais un lieu, un N° ou un titre.
async function rappelsRemisesSur(maintenant = instantNotif()) {
  try {
    const main = await getRowProjete('main', [CLE_REMISES]);
    if (main === undefined) return { etat: 'pas-su' };
    const remises = lireRemises(main && main[CLE_REMISES]);
    if (!remises.some((r) => r.etat === 'prevue')) return { etat: 'aucune' };
    const memo = await getRow(MEMO_REMISES);
    if (memo === undefined) return { etat: 'memo-illisible' };
    const envoyes = memo && memo.envoyes;
    const dus = remisesDues(remises, envoyes, maintenant);
    if (!dus.length) return { etat: 'rien-de-du' };
    if (!(await pushCategorieActive('rappel'))) return { etat: 'coupe', n: dus.length };
    if (!(await ecrireDedup(MEMO_REMISES, { envoyes: memoRemisesApres(envoyes, dus, maintenant), at: new Date(maintenant).toISOString() }))) return { etat: 'memo-non-ecrit', n: dus.length };
    const t = dus.length === 1 ? texteRappelRemise(dus[0]) : texteRappelsRemise(dus);
    const premier = dus.slice().sort((a, b) => instantRemise(a.jour, a.heure) - instantRemise(b.jour, b.heure))[0];
    const envoi = await sendPushToAll({ cat: 'rappel', title: t.title, body: t.body, tag: TAG_REMISE(dus.length === 1 ? dus[0].id : 'lot-' + premier.id), cle: 'remise-' + dus.map((r) => r.id).sort().join('-'),
      echeance: instantRemise(premier.jour, premier.heure), url: lienNotif('ventes', { site: 'leboncoin', cible: 'vente', tx: premier.tx }) });
    return { etat: 'envoye', n: dus.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
  } catch (e) { return { etat: 'echec' }; }
}
async function passageRemises(maintenant = instantNotif(), { jusqua = Infinity } = {}) {
  const debut = Date.now();
  const iso = new Date(maintenant).toISOString();
  const lignes = await fetchPaginated(`app_data?id=eq.main&data->>vrm_remise_fin=gte.${encodeURIComponent(iso)}&select=owner`);
  if (!lignes) return { fait: false, raison: 'pas su' };
  const owners = [...new Set(lignes.map((x) => x && x.owner && String(x.owner)).filter(Boolean))];
  let envoyees = 0, echecs = 0, budgetAtteint = false;
  const tour = await passerTour({ owners, cle: 'remises|' + creneauPassage(maintenant), budgetMs: Math.min(120000, jusqua - debut), parallele: VENDEURS_EN_PARALLELE, debut,
    traiter: (o) => contexteVendeur.run({ owner: o }, () => rappelsRemisesSur(maintenant)) });
  budgetAtteint = tour.budgetAtteint;
  tour.resultats.forEach((r) => { if (r && r.etat === 'envoye') envoyees += 1; if (r && r.etat === 'echec') echecs += 1; });
  return { fait: true, vendeurs: owners.length, envoyees, echecs, budgetAtteint };
}
// (16 nov., lot extension-restes) LA REPUBLICATION PROGRAMMÉE QU'AUCUN APPAREIL N'A LANCÉE
// (api/_lib/repub-programme-notif.js) : seuls les vendeurs dont l'index de `vrm_repub_programme`
// (`prochaineFin`, posé par l'app) est passé depuis plus de 15 min et moins de 24 h sont visités
// (filtre de la base, §4.4) ; la ligne lue PROJETÉE sur `attentes` seule (jamais les réglages) ;
// le mémo `repub_programme_notif` lu en trois états (illisible ⇒ rien) et écrit AVANT l'envoi,
// confirmé. Famille « Rappels » coupée ⇒ rien. Le serveur ne lance rien, n'écrit jamais la ligne.
async function repubProgrammeSur(maintenant = instantNotif()) {
  try {
    const l = await getRowProjete(LIGNE_REPUB_PROG, ['attentes']);
    if (l === undefined) return { etat: 'pas-su' };
    const attentes = l && Array.isArray(l.attentes) ? l.attentes : [];
    const memo = await getRow(MEMO_REPUB_PROG);
    if (memo === undefined) return { etat: 'memo-illisible' };
    const envoyes = memo && memo.envoyes;
    const dus = programmesManques(attentes, envoyes, maintenant);
    if (!dus || !dus.length) return { etat: 'rien-de-du' };
    if (!(await pushCategorieActive('rappel'))) return { etat: 'coupe', n: dus.length };
    if (!(await ecrireDedup(MEMO_REPUB_PROG, { envoyes: memoRepubApres(envoyes, dus, maintenant), at: new Date(maintenant).toISOString() }))) return { etat: 'memo-non-ecrit', n: dus.length };
    const t = texteRepubManque(dus);
    // (29 déc., revue api) rédigée dans la langue du vendeur (sorte `repubManque`) ; le texte français reste le repli.
    const envoi = await sendPushToAll({ cat: 'rappel', title: t.title, body: t.body, redaction: { sorte: 'repubManque', n: dus.length, at: dus.length === 1 ? dus[0].at : null, compte: dus.length === 1 ? String(dus[0].compte || '') : '' }, tag: 'repub-prog-' + dus.map((a) => a.id).sort().join('-').slice(0, 60), cle: 'repub-prog-' + dus.map(cleRepubManque).sort().join('|').slice(0, 120), url: URL_REPUBLIER });
    return { etat: 'envoye', n: dus.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
  } catch (e) { return { etat: 'echec' }; }
}
async function passageRepubProgramme(maintenant = instantNotif(), { jusqua = Infinity } = {}) {
  const debut = Date.now();
  const avant = new Date(maintenant - MARGE_REPUB_MS).toISOString(), apres = new Date(maintenant - AGE_REPUB_MS + FENETRE_REPUB_MS).toISOString();
  const lignes = await fetchPaginated(`app_data?id=eq.${LIGNE_REPUB_PROG}&and=(data->>prochaineFin.lt.${encodeURIComponent(avant)},data->>prochaineFin.gt.${encodeURIComponent(apres)})&select=owner`);
  if (!lignes) return { fait: false, raison: 'pas su' };
  const owners = [...new Set(lignes.map((x) => x && x.owner && String(x.owner)).filter(Boolean))];
  let envoyees = 0, echecs = 0, budgetAtteint = false;
  const tour = await passerTour({ owners, cle: 'repub|' + creneauPassage(maintenant), budgetMs: Math.min(60000, jusqua - debut), parallele: VENDEURS_EN_PARALLELE, debut,
    traiter: (o) => contexteVendeur.run({ owner: o }, () => repubProgrammeSur(maintenant)) });
  budgetAtteint = tour.budgetAtteint;
  tour.resultats.forEach((r) => { if (r && r.etat === 'envoye') envoyees += 1; if (r && r.etat === 'echec') echecs += 1; });
  return { fait: true, vendeurs: owners.length, envoyees, echecs, budgetAtteint };
}
// (11 nov., décision C8) Le passage horaire : le résumé seul (ni eBay relu, ni bilan de la semaine).
async function traiterVendeurSoirHeure() {
  const out = await rappelDuSoir(Date.now(), { horaire: true });
  return { ...out, rappels: await rappelsPersoSur() };
}
async function traiterVendeurSoir() {
  // Le soir : lire et notifier les changements, puis le rappel du soir.
  const [relu, transp] = await Promise.all([relireEbayDuVendeur(), lireTransporteursDuVendeur()]);
  // (28 nov., lot ebay-crm) Messages et évaluations automatiques eBay (éteints par défaut), APRÈS la relecture des commandes.
  const crmEbay = relu && relu.fait && (await moteurEbayOuvert(proprietaireCourant() || '', 'crmpasser')) ? await passerCrmVendeur(proprietaireCourant() || '').catch(() => ({ fait: false, raison: 'erreur' })) : { fait: false, raison: 'pas-relu' };
  const out = await rappelDuSoir();
  const rappels = await rappelsPersoSur();
  // (15 nov., lot retour-parfait) « Retour à déposer avant demain 10 h » (la limite LUE est demain), déposé/livré lus chez le transporteur.
  let retoursAchat = null;
  try { retoursAchat = await notifsRetoursAchat('soir'); } catch (e) { retoursAchat = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  // Le bilan de la semaine part le DIMANCHE SOIR (26 oct.) — même dédoublonnage
  // que le lundi matin (un seul bilan par semaine). Un échec du bilan n'empêche
  // jamais le rappel d'expédition du soir.
  let bilan = null;
  try { bilan = await bilanDeLaSemaine(Date.now(), true); } catch (e) { bilan = 'échec : ' + String((e && e.message) || e).slice(0, 120); }
  // (1er déc.) Le chien de garde de la fraîcheur, aussi le soir (APRÈS la relecture d'eBay et des transporteurs).
  let fraicheur = null;
  try { fraicheur = await gardeFraicheur(); } catch (e) { fraicheur = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
  return { ...out, rappels, bilan, retoursAchat, ebayRelu: resumeRelecture(relu), crmEbay, transporteurs: transp, fraicheur };
}

// ── LA VEILLE DES PLANTAGES (6 nov., filet 4) ─────────────────────────────────
// Une lecture PROJETÉE (jamais `select=data`, §4.4), filtrée par la base sur la
// date copiée dans `meta` (migration 004), paginée ; TOUS les vendeurs (un écran
// mort chez un autre vendeur doit se voir). Le mémo et la notification : au nom
// du PROPRIÉTAIRE de l'installation (VRM_OWNER_UID), jamais d'un vendeur.
const SELECT_VEILLE = 'owner,id,message:data->>message,ecran:data->>ecran,navigateur:data->>navigateur,version:data->>version,origine:data->>origine,at:data->>at';
async function veilleDesPlantages(maintenant = Date.now()) {
  const proprietaire = process.env.VRM_OWNER_UID || '';
  return contexteVendeur.run({ owner: proprietaire }, () => passageVeillePlantages({
    proprietaire, maintenant,
    lireMemo: () => getRow(ID_MEMO_VEILLE),
    lireLignes: (depuisIso) => fetchPaginated(`app_data?id=like.${prefixeLike('plantage_')}&meta->>at=gte.${encodeURIComponent(depuisIso)}&select=${SELECT_VEILLE}`),
    ecrireMemo: (memo) => ecrireDedup(ID_MEMO_VEILLE, memo),
    // (8 nov.) Au propriétaire seul ; une catégorie (`signalement`) : rangée dans sa
    // cloche et soumise à ses heures calmes (la veille tourne vers 6 h — elle attend 8 h).
    envoyer: (notif) => sendPushToAll({ ...notif, cat: 'signalement' }),
  }));
}

// (24 déc., props 49-50) « ERREURS DU JOUR » : les erreurs des clients regroupées par cause et les e-mails du jour, en UNE
// notification au propriétaire (api/_lib/erreurs-du-jour.js) ; le mémo est écrit AVANT d'envoyer.
async function erreursDuMatin(maintenant = Date.now()) {
  const proprietaire = (await proprietaireInstallation()) || '';
  return contexteVendeur.run({ owner: proprietaire }, () => passageErreursDuMatin({
    proprietaire, maintenant,
    calculer: () => calculerErreursDuJour({ proprio: proprietaire, maintenant }),
    reserver: (deja, nouveau) => reserverDedup(ID_MEMO_ERREURS_MATIN, deja, nouveau),
    envoyer: (notif) => sendPushToAll({ ...notif, cat: 'signalement' }),
  }));
}

// (6 nov., v36) LA VEILLE DES LENTEURS : les deux derniers jours d'agrégats du
// PROPRIÉTAIRE (deux jours, éclats compris, `h` seul projeté), un p75 qui se dégrade de
// plus de 30 % ⇒ une notification à lui (api/_lib/veille-plantages.js).
async function veilleDesLenteurs(maintenant = Date.now()) {
  const proprietaire = process.env.VRM_OWNER_UID || '';
  return contexteVendeur.run({ owner: proprietaire }, () => passageVeilleLenteurs({
    proprietaire, maintenant,
    lireMemo: () => getRow(ID_MEMO_LENTEURS),
    // (7 nov.) Les éclats du jour additionnés (et l'ancienne ligne d'avant les éclats).
    lireJours: (jours) => histosDesJours({ lire: fetchPaginated, proprio: proprietaire, jours }),
    ecrireMemo: (memo) => ecrireDedup(ID_MEMO_LENTEURS, memo),
    // (8 nov.) Au propriétaire seul ; une catégorie (`signalement`) : rangée dans sa
    // cloche et soumise à ses heures calmes (la veille tourne vers 6 h — elle attend 8 h).
    envoyer: (notif) => sendPushToAll({ ...notif, cat: 'signalement' }),
  }));
}

// ── (9 nov.) LES SONDES DE vrm.center/statut (api/_lib/statut-sondes.js) ─────
// `?moment=sondes` (GitHub, toutes les 10 min : .github/workflows/sondes-statut.yml),
// et aussi au cron du matin et du soir. Une vraie connexion SMTP (aucun message)
// une fois par heure au plus. L'incident ouvert part au PROPRIÉTAIRE seul
// (VRM_OWNER_UID ou le propriétaire rangé en base), dans SON contexte.
// `_bancSondes.envoyer` : le banc compte les notifications sans service de push.
export const _bancSondes = { envoyer: null, courriel: null };
async function sondesStatut(maintenant = Date.now()) {
  const proprietaire = (await proprietaireInstallation()) || '';
  const cfg = configurationRelances();
  return passageSondes({
    maintenant, proprietaire, pushPret: pushConfigure(), configSmtp: cfg,
    smtp: () => envoyerSmtp({ seulementConnexion: true, hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE, de: process.env.RELANCES_EXPEDITEUR, a: process.env.RELANCES_EXPEDITEUR }),
    envoyer: (notif) => (_bancSondes.envoyer ? _bancSondes.envoyer(notif, proprietaire) : contexteVendeur.run({ owner: proprietaire }, () => sendPushToAll({ ...notif, cat: 'signalement' }))),
    // (11 nov.) Les incidents et les sondes muettes passent par le journal des alertes
    // de production ; à chaque passage, ce qui attendait la fin de l'heure part aussi.
    alerter: (signaux) => alerterProduction(proprietaire, { signaux }),
    // (24 déc., lot comptes-confiance) Début et fin d'un incident : aux vendeurs qui l'ont demandé (opt-in), lien de désinscription signé.
    prevenir: (ch) => prevenirAbonnes(ch, {
      pret: cfg.pret, service: process.env.SUPABASE_SERVICE_KEY || '',
      lister: async () => { const l = await fetchPaginated(`app_data?id=eq.${ID_STATUT_ABO}&data->>abonne=eq.true&select=owner`); return Array.isArray(l) ? l.map((x) => x && x.owner) : null; },
      adresse: adresseDuCompte,
      envoyer: (m) => (_bancSondes.courriel ? _bancSondes.courriel(m) : envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE, de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', ...m })),
    }),
  });
}
// ── (24 déc.) « LECTURE VINTED EN PANNE » AU PROPRIÉTAIRE (api/_lib/lectures-panne.js) ──
// À chaque passage `?moment=sondes` (pg_cron `vrm-sondes`, toutes les 10 min) : les pannes de lecture (`pl`) des fiches
// `ext_appareil_*` de TOUS les vendeurs (projection, toutes les pages), regroupées sur 1 h par clé · code · chemin. 2 vendeurs
// différents sur la même lecture ⇒ UNE notification au PROPRIÉTAIRE seul (jamais un vendeur : la cassure n'a pas de geste
// pour eux, garde de fraîcheur du 24 déc.), mémo réservé avant l'envoi (comparer-et-échanger), une fois par incident.
// `_bancLectures.envoyer` : le banc compte sans service de push (jamais posé en production).
export const _bancLectures = { envoyer: null };
async function alerteLecturesProprio(maintenant = Date.now()) {
  const proprietaire = String((await proprietaireInstallation()) || '').toLowerCase();
  if (!proprietaire) return { fait: false, raison: 'propriétaire inconnu — rien écrit ni envoyé' };
  return passageLecturesPanne({
    maintenant, horloge: instantNotif(), nuit: estNuitParis,
    lireAppareils: () => fetchPaginated(REQ_APPAREILS_PL),
    modifierMemo: (fn) => modifierCas(MEMO_LECTURES, fn, 6, { owner: proprietaire }),
    envoyer: (notif) => (_bancLectures.envoyer ? _bancLectures.envoyer(notif, proprietaire)
      : contexteVendeur.run({ owner: proprietaire }, () => sendPushToAll({ ...notif, cat: 'signalement', url: '/?tab=settings' }))),
  });
}
// ── (1er déc.) LA SONDE DES CAPTURES (api/_lib/sonde-captures.js) ────────────
// Au matin et au soir : la dernière écriture de chaque type de capture sur tous les comptes
// actifs, les adresses Vinted en 404/410 (`seen_urls`) et les compteurs des navigateurs
// (`ext_appareil_*.diag`) — projections seules, toutes les pages. Un problème ⇒ le
// PROPRIÉTAIRE prévenu (journal des alertes, type `captures`) et un e-mail si l'envoi est
// configuré, une fois par jour et par problème. La ligne d'état est au propriétaire NEUTRE
// (comparer-et-échanger sur `rev`). `_bancSondeCaptures` : le banc compte les envois et
// les e-mails sans service (jamais posé en production).
export const _bancSondeCaptures = { alerter: null, courriel: null };
async function lireEtatSonde() {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${NEUTRE_SONDE}&id=eq.${ID_SONDE}&select=data&limit=1`, { headers: HEADERS });
    if (!r.ok) return undefined;
    const j = await r.json().catch(() => undefined);
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].data) || null;
  } catch (_) { return undefined; }
}
async function ecrireEtatSonde(precedent, etat) {
  try {
    const data = { ...etat, rev: (Number(precedent && precedent.rev) || 0) + 1 };
    if (precedent) {
      const filtre = precedent.rev != null && Number.isFinite(Number(precedent.rev)) ? `data->>rev=eq.${Number(precedent.rev)}` : 'data->>rev=is.null';
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${NEUTRE_SONDE}&id=eq.${ID_SONDE}&${filtre}&select=id`, {
        method: 'PATCH', headers: { ...HEADERS, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ data, updated_at: new Date().toISOString() }) });
      if (!r.ok) return false;
      const j = await r.json().catch(() => null);
      return Array.isArray(j) && j.length === 1;
    }
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data`, {
      method: 'POST', headers: { ...HEADERS, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify([{ owner: NEUTRE_SONDE, id: ID_SONDE, data, updated_at: new Date().toISOString() }]) });
    return !!(r && r.ok);
  } catch (_) { return false; }
}
async function sondeDesCaptures(maintenant = Date.now()) {
  const proprietaire = (await proprietaireInstallation()) || '';
  return passageSondeCaptures({
    maintenant, jourDe: jourParisSonde,
    lireLignes: async () => { const parts = await Promise.all(requetesLignes().map((q) => fetchPaginated(q))); return parts.some((p) => !Array.isArray(p)) ? null : parts.flat(); },
    lireReponses: () => fetchPaginated(REQ_REPONSES),
    lireDiags: () => fetchPaginated(REQ_DIAGS),
    // (23 déc., arrêt fantôme) « Tout arrêter » du PROPRIÉTAIRE (le seul à qui l'alerte parle) : nommé comme cause, avec « Reprendre ».
    lireArrets: async () => {
      if (!proprietaire) return null;
      const [lignes, main] = await Promise.all([fetchPaginated(reqArretsLignes(proprietaire)), fetchPaginated(reqArretTout(proprietaire))]);
      if (!Array.isArray(lignes) || !Array.isArray(main)) return null;
      return { lignes, tout: main[0] ? main[0].tout : null };
    },
    lireEtat: lireEtatSonde,
    ecrireEtat: ecrireEtatSonde,
    alerter: (signal) => (_bancSondeCaptures.alerter ? _bancSondeCaptures.alerter(signal, proprietaire) : alerterProduction(proprietaire, { signaux: [signal], vidange: false })),
    courriel: async ({ sujet, texte, html }) => {
      if (_bancSondeCaptures.courriel) return _bancSondeCaptures.courriel({ sujet, texte }, proprietaire);
      const cfg = configurationRelances();
      if (!cfg.pret || cfg.modeTest || !proprietaire) return null;   // pas configuré : rien (la notification suffit)
      const adr = await adresseDuCompte(proprietaire);
      if (!adr || adr.etat !== 'ok' || !adr.email) return null;
      return envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE, de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet, texte, html });
    },
  });
}
// (11 nov.) Le journal des alertes de production (api/_lib/alertes-production.js),
// au PROPRIÉTAIRE seul. `_bancSondes.envoyer` : le banc compte sans service de push.
function alerterProduction(proprietaire, groupe) {
  if (!proprietaire) return Promise.resolve({ fait: false, raison: 'VRM_OWNER_UID absent : personne à prévenir' });
  return groupeProduction({ proprio: proprietaire, groupe,
    pousser: (notif) => (_bancSondes.envoyer ? _bancSondes.envoyer(notif, proprietaire) : contexteVendeur.run({ owner: proprietaire }, () => sendPushToAll(notif))) });
}
// Un passage `?moment=colis` : en panne (pas fait, ou un vendeur qui plante) ·
// transporteur refusé en série. 2 passages de suite ⇒ une alerte. Le journal ne
// gagne une écriture que si une série bouge.
async function alerterColis(r) {
  try {
    const proprietaire = (await proprietaireInstallation()) || '';
    const panne = !(r && r.fait) || Number(r.echecs) > 0;
    const refus = r && r.fait ? refusEnSerie(r.bilans) : null;
    return await alerterProduction(proprietaire, { vidange: false, suites: [
      { cle: 'colis:passage', echec: panne, seuil: ECHECS_COLIS, signal: SIGNAUX_PROD.colisPassage },
      { cle: 'colis:transporteur', echec: refus, seuil: ECHECS_COLIS, signal: SIGNAUX_PROD.colisTransporteur },
    ] });
  } catch (e) { return { fait: false, erreur: String((e && e.message) || e).slice(0, 120) }; }
}

// ── (12 nov., agent2-fiabilite-prod) L'EXPORT QUOTIDIEN DES LIGNES DE CHAQUE VENDEUR ──
// api/_lib/sauvegarde-quotidienne.js : un fichier chiffré par vendeur et par jour,
// seau Storage PRIVÉ `sauvegardes`, 14 jours. (5 déc.) Plus au cron du soir :
// seulement `?moment=sauvegarde` (GitHub, .github/workflows/sauvegarde.yml) ; une
// relance le même jour ne refait que ce qui manque. Vendeurs pas sus ⇒ rien.
async function sauvegardeDuJour(budgetMs) {
  const cle = sourceCle(process.env);
  const mains = await ownersActifs();
  const comptes = mains ? await fetchPaginated('vinted_accounts?select=owner') : null;
  const owners = mains && comptes ? [...new Set([...mains, ...comptes.map((c) => c && c.owner).filter(Boolean).map(String)])] : null;
  return passageSauvegarde({ owners, lire: fetchPaginated, stockage: stockageSupabase({ url: SUPABASE_URL, entetes: HEADERS }), cle, budgetMs });
}

// ── LES LIGNES DU PROPRIÉTAIRE NEUTRE (le curseur du cron) ─────────────────
// Trois états : objet · `null` (absente) · `undefined` (pas su).
async function lireNeutre(id) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${encodeURIComponent(id)}&select=data&limit=1`, { headers: HEADERS });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].data) || null;
  } catch (_) { return undefined; }
}
async function ecrireNeutre(id, data) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...HEADERS, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner: PROPRIETAIRE_NEUTRE, id, data, updated_at: new Date().toISOString() }]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}
async function retirerNeutre(id) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { ...HEADERS, Prefer: 'return=minimal' } });
    return !!(r && r.ok);
  } catch (_) { return false; }
}

// (9 nov., revue sécurité) Les clés sont comparées en temps constant, comme la clé du script Gmail
// (email-inbound) : jamais une comparaison qui s'arrête au premier écart.
// (12 déc., crons-supabase) DEUX clés acceptées : `CRON_SECRET` (crons de Vercel, workflows GitHub de garde) et
// la clé de pg_cron, dont Vercel ne garde que l'EMPREINTE : `CRON_SECRET_PG_SHA256` = sha256 (hexadécimal) de la
// clé rangée dans le Vault de Supabase (`vrm_cron_secret`, migration 061). La clé elle-même n'existe que dans le
// Vault : ni Vercel, ni le dépôt, ni un journal ne la portent. Une clé vide, une empreinte absente ou mal formée
// n'ouvrent jamais rien. Rend `null` si aucune des deux n'est configurée (503), sinon vrai / faux.
export function cronAutorise(authorization, env = process.env) {
  const secret = String(env.CRON_SECRET || '');
  const empreintePg = String(env.CRON_SECRET_PG_SHA256 || '').trim().toLowerCase();
  const pgPret = /^[0-9a-f]{64}$/.test(empreintePg);
  if (!secret && !pgPret) return null;
  const auth = String(authorization || '');
  const h = (t) => crypto.createHash('sha256').update(String(t)).digest();
  let ok = false;
  if (secret) ok = crypto.timingSafeEqual(h(auth), h(`Bearer ${secret}`)) || ok;
  if (pgPret) {
    const m = /^Bearer (\S+)$/.exec(auth);
    const jeton = m ? m[1] : '';
    const egal = crypto.timingSafeEqual(h(jeton), Buffer.from(empreintePg, 'hex'));
    ok = (jeton.length > 0 && egal) || ok;
  }
  return ok;
}

// (24 déc., moment-inconnu) les seuls `?moment=` que cette route sait servir ('' = absent = le matin).
// ── (28 déc., lot v18-mcp) LE CONNECTEUR CLAUDE : POST /mcp (vercel.json → `?moment=mcp`) ──────────────────────────────────
// Public (ce sont les serveurs de Claude qui appellent), gardé par SON jeton OAuth : vérifié AVANT toute lecture ; le vendeur
// est celui du jeton (signé ET retrouvé dans SA ligne `vrm_claude`), jamais un argument. Sans jeton valable ⇒ 401 et l'en-tête
// `WWW-Authenticate` qui dit où s'autoriser. Débit : par jeton (avant la base) et par connexion. Les lectures : celles du bilan,
// au nom de CE vendeur (`contexteVendeur`), gardées 60 s (Claude enchaîne plusieurs outils sur une question : une lecture).
const memoClaude = new Map();
function lecteursClaude(owner) {
  const vu = memoClaude.get(owner);
  if (vu && Date.now() - vu.t < 60000) return vu.l;
  // Une lecture par source ; une lecture RATÉE (`undefined`) n'est pas gardée : l'outil suivant relit.
  const une = (f) => { let p = null; return () => p || (p = Promise.resolve().then(f).catch(() => undefined).then((x) => { if (x === undefined) p = null; return x; })); };
  const L = {};
  L.donnees = une(async () => (await lireDonneesBilan()) || undefined);
  L.pub = une(async () => { const m = await getRowProjete('main', ['vrm_benefice_jours']); return m === undefined ? undefined : (m && m.vrm_benefice_jours) || null; });
  // (29 déc., revue api) RATÉE ⇒ `undefined` (pas gardée 60 s, l'outil suivant relit) ; `colis` en fait « pas su » (`main || null`).
  L.main = une(() => getRowProjete('main', MAIN_RESUME_MOIS));
  L.relecture = (m) => relectureRetraits(m).catch(() => null);
  L.colis = une(async () => { const d = await L.donnees(); if (!d) return null; const n = colisAExpedier(d); if (!Number.isInteger(n)) return null; const manque = colisManque(txsAExpedier(d)); return { n, auMoins: manque.length > 0, manque }; });
  L.widget = une(() => getRow('widget_stats'));
  L.favoris = une(() => fetchPaginated(scoped('app_data?id=like.favoris_reponses_%25&select=id,e:data->e')));
  memoClaude.delete(owner);
  if (memoClaude.size >= 20) memoClaude.delete(memoClaude.keys().next().value);
  memoClaude.set(owner, { t: Date.now(), l: L });
  return L;
}
async function routeClaudeMcp(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const repondreMcp = (r) => { for (const [k, v] of Object.entries(r.entetes || {})) res.setHeader(k, v); res.status(r.status); return r.corps == null ? res.end() : res.json(r.corps); };
  const refus = (status, error) => { if (status === 401) res.setHeader('WWW-Authenticate', enteteNonAutorise()); return res.status(status).json({ error }); };
  const brut = String((req.headers && req.headers.authorization) || '');
  const jeton = /^Bearer\s+/i.test(brut) ? brut.replace(/^Bearer\s+/i, '').trim() : '';
  if (!jeton || jeton.length > 4000) return refus(401, 'invalid_token');
  { const d = prendreDebit('claude-jeton', jeton.slice(-24)); if (!d.ok) return refuserTropVite(res, d); }
  const v = await verifierAcces({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', env: process.env, jeton });
  if (!v.ok) return v.status === 401 ? refus(401, 'invalid_token') : refus(503, 'temporarily_unavailable');
  { const d = prendreDebit('claude', `${v.owner}:${v.x}`); if (!d.ok) return refuserTropVite(res, d); }
  const corps = await new Promise((ok) => {
    if (req.body != null) return ok(req.body);
    const parts = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n <= 100000) parts.push(c); });
    req.on('end', () => ok(n > 100000 ? '' : Buffer.concat(parts).toString('utf8')));
    req.on('error', () => ok(''));
  });
  // L'offre : abonnement coupé ⇒ rien ; 9,99 € Vinted ⇒ rien (l'app est fermée) ; sans les calculs ⇒ pas d'argent ni de ventes.
  // « Pas su » (null) ne coupe pas, comme le widget.
  const [acces, regle] = await Promise.all([accesVendeur(v.owner).catch(() => null), regleDuVendeur(v.owner).catch(() => null)]);
  const droits = droitsDeRegle(acces, regle);
  return contexteVendeur.run({ owner: v.owner }, async () => {
    const r = await traiterMcp({ methode: req.method, entetes: req.headers || {}, corps, lecteurs: lecteursClaude(v.owner), droits, maintenant: Date.now() });
    return repondreMcp(r);
  });
}

export const MOMENTS_CONNUS = Object.freeze(['', 'matin', 'soir', 'reveil', 'sondes', 'sauvegarde', 'colis', 'factures', 'groupe', 'alertes', 'ebayauto', 'ebayveille', 'ebayprevues', 'mcp']);

export default async function handler(req, res) {
  // CRON_SECRET est obligatoire : un endpoint public ne doit pas déclencher des envois.
  // (Vercel envoie « Authorization: Bearer <CRON_SECRET> » sur les crons).
  res.setHeader?.('Cache-Control','no-store');
  // (28 déc., lot v18-mcp) Le connecteur Claude : SA porte (le jeton OAuth du vendeur), jamais la clé du cron. Rien d'autre
  // ne se fait par ce chemin (aucun envoi, aucune écriture : api/_lib/claude-mcp.js n'a que des lectures).
  if (String((req.query && req.query.moment) || '') === 'mcp') return routeClaudeMcp(req, res);
  const autorise = cronAutorise(req.headers?.authorization);
  if (autorise === null) { res.status(503).json({ok:false,error:'cron-non-configure'});return; }
  if (!autorise) { res.status(401).json({error:'clé invalide'});return; }
  // (24 déc., moment-inconnu) LISTE FERMÉE des `?moment=` : une valeur INCONNUE (`ebayprevues` avant sa route, une
  // tâche pg_cron mal réglée, une faute de frappe) tombait dans le passage par défaut, celui du MATIN, qui écrit à
  // TOUS les vendeurs — toutes les 5 min si la tâche tourne toutes les 5 min. Désormais : 400 `moment-inconnu`, et
  // RIEN d'autre (aucun bail, aucune lecture de vendeur). Le matin ne part que pour `moment` absent ou `matin`.
  // Ajouter un moment = l'ajouter ICI en même temps que sa branche (scripts/audit-moment-inconnu.cjs).
  const momentDemande = String((req.query && req.query.moment) || '');
  if (!MOMENTS_CONNUS.includes(momentDemande)) { res.status(400).json({ ok: false, raison: 'moment-inconnu' }); return; }
  // (7 nov.) Sans clé de service, la clé publique ne voit rien sous RLS : 503 dit, jamais « rien à faire ».
  if (repondreSansCleService(res)) return;


  // `?moment=soir` : le rappel de la veille au soir (second cron), rien d'autre
  // (ni URSSAF, ni bilan, ni rappel du matin).
  const moment = String((req.query && req.query.moment) || '');
  // (9 nov.) `?moment=sondes` : les sondes de /statut, RIEN d'autre (aucun vendeur).
  // État pas lu ou pas écrit ⇒ 503 (le workflow GitHub échoue : GitHub prévient).
  if (moment === 'sondes') {
    // (17 déc., securite-serveur, S3-3) AU PLUS un passage des sondes par 4 min, toutes instances confondues : /api/sante
    // (route PUBLIQUE) relance ce passage quand l'état est vieux, et son frein vivait en mémoire (chaque instance froide en
    // relançait un). Un bail en base (`cron_bail_sondes`, propriétaire neutre, comparer-et-échanger), PAS rendu à la fin :
    // c'est l'espacement. 4 min < les 10 min de GitHub : un passage prévu n'est jamais sauté. Tenu ⇒ rien n'est relancé
    // (200, dit). Pas su (base muette) ⇒ comme avant.
    const bailS = await prendreBail({ moment: 'sondes', jeton: crypto.randomUUID(), modifier: modifierNeutre, maintenant: Date.now(), dureeMs: BAIL_SONDES_MS });
    if (bailS.pris === false) { res.status(200).json({ ok: true, moment: 'sondes', saute: 'passage-recent', jusqua: new Date(bailS.jusqua).toISOString() }); return; }
    let s = null;
    try { s = await sondesStatut(); } catch (e) { s = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; }
    // (24 déc.) Les lectures Vinted en panne chez 2 vendeurs ou plus ⇒ le propriétaire prévenu (n'agit pas sur le statut).
    let lectures = null;
    try { lectures = await alerteLecturesProprio(); } catch (e) { lectures = { fait: false, raison: 'échec : ' + String((e && e.message) || e).slice(0, 120) }; }
    res.status(s && s.fait ? 200 : 503).json({ ok: !!(s && s.fait), moment: 'sondes', sondes: s, lectures: lectures && { fait: !!lectures.fait, raison: lectures.raison, groupes: lectures.groupes, neufs: lectures.neufs } });
    return;
  }
  // (12 nov., agent2-fiabilite-prod) `?moment=sauvegarde` : l'export du jour, RIEN d'autre.
  // La réponse ne porte que des NOMBRES ; pas fait ⇒ 503 (le workflow échoue, GitHub prévient).
  if (moment === 'sauvegarde') {
    let r = null;
    try { r = await sauvegardeDuJour(200000); } catch (e) { r = { fait: false, raison: String((e && e.message) || e).slice(0, 200) }; }
    // (10 déc., echelle-base-serveur) Puis la purge du journal des écritures (> 90 jours, migration 060).
    // Elle ne décide PAS du statut : l'export des vendeurs est ce qui compte ; son issue est dite à part.
    let journal = null;
    try { journal = await purgerJournalNuit({ url: SUPABASE_URL, entetes: HEADERS, fetcher: fetchAvecDelai }); } catch (_) { journal = { fait: false, installee: null, raison: 'exception' }; }
    res.status(r && r.fait && !r.echecs ? 200 : 503).json({ ok: !!(r && r.fait) && !r.echecs, moment: 'sauvegarde', ...r, journal });
    return;
  }
  // (11 nov., H14) UN SEUL PASSAGE À LA FOIS par moment (api/_lib/cron-lots.js `prendreBail`) :
  // un second appel simultané (cron Vercel + GitHub, rejeu) ne fait rien et le dit (200).
  // Bail pas su (base muette) ⇒ le passage se fait comme avant, la réponse le dit.
  const momentBail = moment === 'soir' && String((req.query && req.query.passage) || '') === 'heure' ? 'soir_heure' : (moment || 'matin');
  const jetonBail = crypto.randomUUID();
  const bail = await prendreBail({ moment: momentBail, jeton: jetonBail, modifier: modifierNeutre, maintenant: Date.now() });
  if (bail.pris === false) { res.status(200).json({ ok: true, moment: momentBail, saute: 'passage-en-cours', jusqua: new Date(bail.jusqua).toISOString() }); return; }
  try { await passageDuCron(req, res, moment, bail.pris === true ? 'pris' : 'pas-su'); }
  finally { if (bail.pris === true) await rendreBail({ moment: momentBail, jeton: jetonBail, modifier: modifierNeutre, maintenant: Date.now() }); }
}

async function passageDuCron(req, res, moment, bailEtat) {
  // (9 nov., retraits frais) `?moment=colis` : le statut des colis ACTIFS chez le transporteur, et RIEN
  // d'autre (ni rappel, ni bilan, ni sonde) — GitHub toutes les 15 min (.github/workflows/colis-frais.yml).
  // Seuls les vendeurs qui ont une ligne due sont visités (api/_lib/colis-frequent.js) ; sélection pas
  // lue ⇒ 503, personne n'est visité.
  if (moment === 'colis') {
    let r = null;
    const debutColis = Date.now();
    let clOk = false;
    try {
      const cl = await cloisonnee();
      if (!cl) { const alerte = await alerterColis(null); res.status(503).json({ ok: false, moment: 'colis', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis', alerte: alerte && { fait: !!alerte.fait, notifiees: alerte.notifiees || 0 } }); return; }
      clOk = true;
      r = await passageColisFrequent({
        lire: fetchPaginated, exclus: [PROPRIETAIRE_NEUTRE], maintenant: Date.now(),
        // (23 nov.) Puis « Colis en danger » sur ce qui vient d'être relu (une panne n'efface pas le bilan des lectures).
        traiter: (o) => contexteVendeur.run({ owner: o }, async () => {
          const bilan = await lireTransporteursDuVendeur({ max: MAX_LECTURES_VENDEUR, maxDeparts: MAX_DEPARTS_VENDEUR, budgetMs: BUDGET_VENDEUR_MS });
          try { await notifsColisDanger(); } catch (_) { /* dit au cron du matin ; rien envoyé */ }
          try { await notifsSuiviEnvoi(); } catch (_) { /* (24 nov.) dit au cron du matin ; rien envoyé */ }
          return bilan;
        }),
      });
    } catch (e) { r = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; }
    // (9 nov. au soir, « transporteurs parfaits ») PUIS les étiquettes pas encore lues (api/_lib/colis-frequent.js
    // `passageEtiquettes`) : les vendeurs dont la ligne dit qu'il en reste, dans le temps qui reste au passage
    // (le job GitHub attend 150 s ; le passage des statuts en prend 100 au plus). Une panne ici ne change pas
    // le code de réponse des statuts : elle est dite dans `etiquettes`.
    let et = null;
    try {
      const temps = Math.min(BUDGET_ETIQUETTES_MS, 128000 - (Date.now() - debutColis));
      et = !clOk ? { fait: false, raison: 'pas-su' } : temps < 4000 ? { fait: true, dus: null, raison: 'plus-de-temps' } : await passageEtiquettes({
        lire: fetchPaginated, exclus: [PROPRIETAIRE_NEUTRE], maintenant: Date.now(), budgetMs: temps,
        traiter: (o, { budgetMs }) => contexteVendeur.run({ owner: o }, () => etiquettesCron({ max: MAX_PDF_VENDEUR_FREQUENT, budgetMs })),
      });
    } catch (e) { et = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; }
    // Le bilan ne porte que des NOMBRES (aucun vendeur nommé, aucun n° de suivi) : il part dans le journal GitHub.
    const bilans = (r && r.bilans) || [];
    const alerte = await alerterColis(r);
    res.status(r && r.fait ? (r.echecs ? 500 : 200) : 503).json({ ok: !!(r && r.fait) && !r.echecs, moment: 'colis', alerte: alerte && { fait: !!alerte.fait, notifiees: alerte.notifiees || 0 }, dus: r && r.dus, traites: r && r.traites, restants: r && r.restants, echecs: r && r.echecs, budgetAtteint: r && r.budgetAtteint,
      lus: bilans.reduce((t, b) => t + (Number(b.lus) || 0), 0), changes: bilans.reduce((t, b) => t + (Number(b.changes) || 0), 0), ...(r && !r.fait ? { raison: r.raison || r.erreur || 'pas-su' } : {}),
      etiquettes: et && { fait: !!et.fait, dus: et.dus, traites: et.traites, lus: et.lus, ranges: et.ranges, vus: et.vus, restants: et.restants, echecs: et.echecs, budgetAtteint: et.budgetAtteint, ...(et.fait ? {} : { raison: et.raison || et.erreur || 'pas-su' }) } });
    return;
  }
  // (10 nov., lot Q) `?moment=factures` : l'envoi AUTOMATIQUE des factures Pro, et RIEN d'autre —
  // GitHub toutes les 30 min (.github/workflows/factures-auto.yml). Seuls les vendeurs qui l'ont
  // ALLUMÉ sont visités (api/_lib/factures-auto.js) ; sélection pas lue ⇒ 503, personne n'est visité.
  // ⚠️ (18 déc., décision de Julien) Ce passage n'ENVOIE plus rien : il note seulement les pauses. Une facture ne part seule
  // que pour la vente dont l'e-mail vient d'arriver (api/email-inbound.js). Le cron `vrm-factures` est DÉSACTIVÉ.
  // La réponse ne porte que des NOMBRES.
  if (moment === 'factures') {
    let r = null;
    try {
      const cl = await cloisonnee();
      if (!cl) { res.status(503).json({ ok: false, moment: 'factures', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis' }); return; }
      r = await passageFacturesAuto({ lire: fetchPaginated, exclus: [PROPRIETAIRE_NEUTRE], maintenant: Date.now(), budgetMs: 100000 });
    } catch (e) { r = { fait: false, raison: String((e && e.message) || e).slice(0, 200) }; }
    res.status(r && r.fait ? (r.echecs ? 500 : 200) : 503).json({ ok: !!(r && r.fait) && !r.echecs, moment: 'factures', vendeurs: r && r.vendeurs, traites: r && r.traites, envoyees: r && r.envoyees, refusees: r && r.refusees, pauses: r && r.pauses, echecs: r && r.echecs, budgetAtteint: r && r.budgetAtteint, ...(r && !r.fait ? { raison: r.raison || 'pas-su' } : {}) });
    return;
  }
  // (11 nov., lot `notifs-groupees`) `?moment=groupe` : toutes les 15 min
  // (.github/workflows/notifs-groupees.yml). Le résumé des fenêtres échues, et
  // le résumé du soir de ceux qui ont choisi leur heure. RIEN d'autre.
  if (moment === 'groupe') {
    const finGroupe = Date.now() + GROUPE_ECHEANCE_MS;
    let r = null;
    try {
      const cl = await cloisonnee();
      if (!cl) { res.status(503).json({ ok: false, moment: 'groupe', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis' }); return; }
      r = await passageGroupe(instantNotif(), { jusqua: finGroupe });
    } catch (e) { r = { fait: false, raison: String((e && e.message) || e).slice(0, 200) }; }
    // (11 nov., lot lbc-plus) Le même passage de 15 min sert le rappel « une heure avant »
    // des remises en main propre. Un échec de l'un n'empêche pas l'autre.
    let remises = null;
    try { remises = await passageRemises(instantNotif(), { jusqua: finGroupe }); } catch (e) { remises = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (16 nov.) Et la republication programmée qu'aucun appareil n'a lancée (un échec n'empêche rien d'autre).
    let repubProg = null;
    try { repubProg = await passageRepubProgramme(instantNotif(), { jusqua: finGroupe }); } catch (e) { repubProg = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (16 nov., lot plateformes-restes) « Vendu ! » Leboncoin, eBay, Vestiaire : le même passage de 15 min.
    let ventesSites = null;
    try { ventesSites = await passageVentesSites(Date.now(), { jusqua: finGroupe }); } catch (e) { ventesSites = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (24 déc., mails-lissage) LA FILE DES E-MAILS NON VITAUX : budget du jour (VRM_MAILS_BUDGET_JOUR, 200), 1 par jour et
    // par personne (3 par semaine), regroupés, de 8 h à 21 h de Paris. Un compteur muet ⇒ rien ne part (dit dans `mails`).
    let mails = null;
    try { mails = await passageFile({ maintenant: Date.now(), heure: instantNotif(), jusqua: finGroupe }); } catch (e) { mails = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (22 déc., finitions-22dec) Le flux de notifications de Vinted (éteint par défaut) : le même passage de 15 min.
    let fluxVinted = null;
    try { fluxVinted = await passageFluxVinted(Date.now(), { jusqua: finGroupe }); } catch (e) { fluxVinted = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (26 déc.) Le rôle « Abonné » sur Discord : donné à qui paie, retiré à qui ne paie plus. Pas réglé ⇒ rien. Des nombres.
    let rolesDiscord = null;
    if (roleConfigure()) try { rolesDiscord = await passageRoles({ lireTout: fetchPaginated, jusqua: finGroupe }); } catch (_) { rolesDiscord = { fait: false, raison: 'erreur' }; }
    res.status(r && r.fait ? (r.echecs ? 500 : 200) : 503).json({ ok: !!(r && r.fait) && !r.echecs, moment: 'groupe', ...r, remises, repubProg, ventesSites, mails, fluxVinted, ...(rolesDiscord ? { rolesDiscord } : {}) });
    return;
  }
  // (11 nov., lot alertes-ebay) `?moment=alertes` : les ALERTES D'ACHAT eBAY, et RIEN d'autre —
  // GitHub chaque heure (.github/workflows/alertes-ebay.yml). Seuls les vendeurs qui ont allumé
  // l'alerte d'une recherche sont visités (api/_lib/ebay-alertes.js) ; sélection pas lue ⇒ 503.
  // La réponse ne porte que des NOMBRES (aucun vendeur, aucune annonce).
  if (moment === 'alertes') {
    let r = null;
    try {
      const cl = await cloisonnee();
      if (!cl) { res.status(503).json({ ok: false, moment: 'alertes', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis' }); return; }
      // (24 déc., ebay-quota) Les alertes d'achat relisent eBay (Browse) toutes seules : ralenties près du plafond, comme la veille.
      const permisAl = await passageAutoPermis({ modifierDonnee: modifierDonneeEbay }).catch(() => ({ ok: true }));
      if (!permisAl.ok) { res.status(200).json({ ok: true, moment: 'alertes', ralenti: permisAl.raison, quota: { niveau: permisAl.niveau, pct: permisAl.pct, api: permisAl.api } }); return; }
      r = await passageAlertesEbay({
        lire: fetchPaginated, lireDonnee: lireDonneeEbay, modifierDonnee: modifierDonneeEbay, jetonApplication, oublierJetonApplication,
        acces: async (o) => ((await accesVendeur(o)) === false ? false : moteurEbayOuvert(o, 'alertes')),   // (1er janv. 2027) l'accès ET l'offre, comme les automatismes
        notifier: (o, nv) => contexteVendeur.run({ owner: o }, () => sendPushToAll(notifAlertes(nv))),
        exclus: [PROPRIETAIRE_NEUTRE], maintenant: Date.now(), budgetMs: 100000,
      });
    } catch (e) { r = { fait: false, raison: String((e && e.message) || e).slice(0, 200) }; }
    await verserQuotaBorne();
    const { fait, ...nombres } = r || {};
    res.status(fait ? (r.echecs || r.panne ? 500 : 200) : 503).json({ ok: !!fait && !r.echecs && !r.panne, moment: 'alertes', ...nombres });
    return;
  }
  // (28 nov., lot ebay-automatismes) `?moment=ebayauto` : LES AUTOMATISMES eBAY (baisse par règle, offres aux
  // observateurs, contre-offres par paliers, remise en vente des invendus), et RIEN d'autre — GitHub chaque heure
  // (.github/workflows/ebay-automatismes.yml). Seuls les vendeurs dont un moteur est ALLUMÉ sont visités
  // (api/_lib/ebay-automatismes.js) ; sélection pas lue ⇒ 503. La réponse ne porte que des NOMBRES.
  // (4 déc., lot ebay-temps-reel) `?moment=ebayveille` : LA RELECTURE RAPPROCHÉE eBAY, et RIEN d'autre — GitHub aux
  // minutes 8, 38 et 53 (.github/workflows/ebay-veille-rapide.yml ; la minute 23 est la veille de `ebayauto`) : les
  // comptes eBay qui ne sont PAS en direct sont relus toutes les 15 min. Sélection pas lue ⇒ 503.
  if (moment === 'ebayveille') {
    let v = null;
    try {
      const cl = await cloisonnee();
      if (!cl) { res.status(503).json({ ok: false, moment: 'ebayveille', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis' }); return; }
      v = await passageVeilleEbay({ rapide: true });
    } catch (e) { v = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (31 déc., v19-ebay — Julien : « vendu sur Vinted ⇒ retiré d'eBay automatiquement ») Toutes les 15 min, app fermée : une vente
    // Vinted CAPTÉE et pas encore jugée dont le N° est sur eBay. Rien de neuf ⇒ une petite lecture de la base, aucun appel à eBay.
    let encore = null;
    try { encore = await passageEncoreEbay({ ...DEPS_ENCORE(), nouvelles: true, budgetMs: 45000 }); } catch (e) { encore = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    const { fait, ...nombres } = v || {};
    res.status(fait && !v.echecs ? 200 : fait ? 500 : 503).json({ ok: !!fait && !v.echecs, moment: 'ebayveille', ...nombres, encore });
    return;
  }
  // (23 déc., finitions-ebay — Julien : « oui fais tout ») `?moment=ebayprevues` : LES ANNONCES eBAY « PRÉVUES » publiées à
  // l'heure MÊME APP FERMÉE, et RIEN d'autre — pg_cron toutes les 5 min (supabase/migrations/075-prevues-ebay-cron.sql, appliquée
  // par Julien). Seuls les vendeurs dont la ligne `ebay_brouillons` est DUE (`data.prochaine` passée) sont lus
  // (api/_lib/ebay-prevues.js) ; sélection pas lue ⇒ 503. Jamais publiée deux fois (identifiant d'envoi rangé avant l'envoi).
  if (moment === 'ebayprevues') {
    let r = null;
    try {
      const cl = await cloisonnee();
      if (!cl) { res.status(503).json({ ok: false, moment: 'ebayprevues', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis' }); return; }
      r = await passagePrevuesEbay({
        lire: fetchPaginated, lireDonnee: lireDonneeEbay, modifierDonnee: modifierDonneeEbay, ebay: (o, c, a, b) => contexteVendeur.run({ owner: o }, () => actionEbayServeur(o, c, a, b)),
        pousser: (o, n) => contexteVendeur.run({ owner: o }, () => sendPushToAll(n)),
        uuid: () => crypto.randomUUID().replace(/-/g, '').toUpperCase(), exclus: [PROPRIETAIRE_NEUTRE], budgetMs: 200000,
      });
    } catch (e) { r = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    const { fait, ...nombres } = r || {};
    res.status(fait ? (r.echecs ? 500 : 200) : 503).json({ ok: !!fait && !r.echecs, moment: 'ebayprevues', ...nombres });
    return;
  }
  if (moment === 'ebayauto') {
    const t0EbayAuto = Date.now();
    let r = null;
    try {
      const cl = await cloisonnee();
      if (!cl) { res.status(503).json({ ok: false, moment: 'ebayauto', raison: cl === null ? 'base injoignable' : 'cloisonnement-requis' }); return; }
      r = await passageAutomatismesEbay({
        lire: fetchPaginated, lireDonnee: lireDonneeEbay, modifierDonnee: modifierDonneeEbay, lireReglageVendeur: lireReglageEbay, accessToken: jetonEbayVendeur,
        lireComptes: lireComptesEbay, comptesActifs, lireProjection: lireProjectionEbay, exclus: [PROPRIETAIRE_NEUTRE], maintenant: Date.now(), budgetMs: 100000,
        // (26 déc., acces-matrice) l'accès ET l'offre : un moteur eBay hors de SON offre (autre site, 9,99 €) ne tourne plus.
        acces: async (o) => ((await accesVendeur(o)) === false ? false : moteurEbayOuvert(o, 'autoregler')),
        // (23 déc., ext. 5.791) ce que le moteur a fait SEUL, dit au vendeur (une notification par passage, chaque geste une fois).
        notifierGestes: (o, journal) => contexteVendeur.run({ owner: o }, () => notifierGestesEbay(journal)),
      });
    } catch (e) { r = { fait: false, raison: String((e && e.message) || e).slice(0, 200) }; }
    // (30 nov., lot ebay-complet-lecture) LA VEILLE eBAY : commandes, messages, offres, retours de CHAQUE vendeur
    // qui a un eBay relié, chaque heure, app fermée (api/_lib/ebay-veille.js). Un échec n'empêche rien d'autre ;
    // elle ne change pas le code de réponse des automatismes (sa panne se lit dans `veille`).
    // (24 déc., ebay-quota) Le plafond RÉEL d'eBay (Developer Analytics), une fois par heure au plus : il prime sur la table documentée.
    try { await rafraichirLimitesEbay({ jetonApplication }); } catch (_) {}
    // (24 déc., ebay-quota) Le rappel « Application Growth Check » : 20 comptes eBay reliés ou 50 % du quota global 3 jours
    // d'affilée ⇒ une carte dans l'espace du propriétaire et UNE notification à lui seul (api/_lib/ebay-growth-check.js).
    let growthCheck = null;
    try {
      const proprioGc = await proprietaireInstallation();
      const lignesGc = await fetchPaginated('app_data?or=(id.eq.ebay_tokens,id.eq.ebay_comptes)&select=owner,id,c:data->comptes');
      growthCheck = await passageGrowthCheck({ lireDonnee: lireDonneeEbay, modifierDonnee: modifierDonneeEbay, comptes: compterComptesEbay(lignesGc), proprietaire: proprioGc,
        pousser: (n) => contexteVendeur.run({ owner: proprioGc }, () => sendPushToAll(n)) });
    } catch (e) { growthCheck = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    let veille = null;
    try { veille = await passageVeilleEbay(); } catch (e) { veille = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (11 déc., ebay-vendue-ailleurs-serveur) VENDU AILLEURS, ENCORE EN VENTE SUR eBAY, app fermée (api/_lib/ebay-encore-serveur.js) :
    // la liste publiée par l'app × une lecture COMPLÈTE faite ici × la règle de l'app recopiée ; un écart prouvé ⇒ la règle
    // du 9 déc. (réglage lu allumé) + UNE notification par article. Sa panne se lit dans `encore`, sans changer le code.
    let encore = null;
    // Le temps qui reste sous les 300 s de la fonction (marge 30 s) : au plus 45 s ; moins de 5 s ⇒ ce passage attend l'heure suivante.
    const tempsEncore = Math.min(45000, 270000 - (Date.now() - t0EbayAuto));
    if (tempsEncore < 5000) encore = { fait: false, raison: 'temps' };
    else try {
      encore = await passageEncoreEbay({ ...DEPS_ENCORE(), budgetMs: tempsEncore });
    } catch (e) { encore = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    // (23 déc., lot ebay-gestion) eBay → Gérer, app fermée (api/_lib/ebay-gerer.js) : retour accepté selon SA règle (éteinte par
    // défaut), suivis connus envoyés par identité, enchères qui finissent dans l'heure. Sa panne se lit dans `gerer`, sans changer le code.
    let gerer = null;
    const tempsGerer = Math.min(30000, 270000 - (Date.now() - t0EbayAuto));
    if (tempsGerer < 5000) gerer = { fait: false, raison: 'temps' };
    else try {
      gerer = await passageGererEbay({ lire: fetchPaginated, lireDonnee: lireDonneeEbay, modifierDonnee: modifierDonneeEbay, accessToken: jetonEbayVendeur,
        lireComptes: lireComptesEbay, comptesActifs, lireProjection: lireProjectionEbay, budgetMs: tempsGerer,
        // (27 déc., audit serveur) l'accès ET l'offre, comme `passageAutomatismesEbay` : ces règles acceptent des retours et des annulations SEULES.
        acces: async (o) => ((await accesVendeur(o)) === false ? false : moteurEbayOuvert(o, 'autoregler')),
        // (24 déc., ebay-lancement) le plancher des enchères remises à prix fixe, et « fait seul » (registre vrm_auto_dit) pour
        // les retours, annulations et enchères traités par SES règles.
        // (24 déc.) le train ext 18 est fusionné (gestes-auto-notif.js) : la notification « fait seul » est branchée.
        lireReglageVendeur: lireReglageEbay, notifierGestes: (o, journal) => contexteVendeur.run({ owner: o }, () => notifierGestesEbay(journal)),
        pousser: (o, n) => contexteVendeur.run({ owner: o }, () => sendPushToAll(n)) });
    } catch (e) { gerer = { fait: false, raison: String((e && e.message) || e).slice(0, 120) }; }
    await verserQuotaBorne();
    const { fait, ...nombres } = r || {};
    res.status(fait ? (r.echecs ? 500 : 200) : 503).json({ ok: !!fait && !r.echecs, moment: 'ebayauto', ...nombres, veille, encore, gerer, growthCheck: growthCheck && { fait: growthCheck.fait, etat: growthCheck.etat || growthCheck.raison, pousse: !!growthCheck.pousse } });
    return;
  }
  const soir = moment === 'soir';
  const reveil = moment === 'reveil';
  // (11 nov., décision C8) `?moment=soir&passage=heure` : le passage horaire du résumé du soir.
  const horaire = soir && String((req.query && req.query.passage) || '') === 'heure';
  const debutCron = Date.now();
  const relance = !reveil && !horaire && String((req.query && req.query.relance) || '') === '1';
  if (relance && !dansFenetreRelance(soir ? 'soir' : 'matin', debutCron)) {
    res.status(200).json({ ok: true, moment: soir ? 'soir' : 'matin', relance: true, saute: 'hors-fenetre', heureParis: heureParisMinutes(debutCron) });
    return;
  }
  const globales = !relance;
  const traiter = reveil ? traiterVendeurReveil : horaire ? traiterVendeurSoirHeure : soir ? traiterVendeurSoir : traiterVendeur;
  try {
    const cl = await cloisonnee();
    // Pas su : on ne devine pas (ni passe globale, ni passe par vendeur). 503 =
    // visible dans le tableau de bord des crons ; demain le cron repassera.
    if (cl === null) { res.status(503).json({ ok: false, skipped: 'base injoignable — aucun rappel envoyé' }); return; }
    // Sans colonne owner, aucun rappel ne peut être attribué avec certitude.
    if (!cl) {res.status(503).json({ok:false,error:'cloisonnement-requis'});return;}
    // ── Base cloisonnée : UNE passe PAR vendeur, chacun dans son contexte ─────
    //    (ses bordereaux, son dédoublonnage, ses appareils). On ne pousse JAMAIS
    //    hors contexte : si on ne peut pas énumérer, on ne devine pas.
    const owners = await ownersActifs();
    if (!owners) { res.status(503).json({ ok: false, skipped: 'vendeurs non énumérables (lecture en panne)' }); return; }

    // ── (7 nov., audit « 1 000 vendeurs ») LES TÂCHES GLOBALES D'ABORD ─────────
    //    Elles étaient APRÈS la boucle des vendeurs : un jour de grosse charge,
    //    la fonction était coupée avant elles et elles ne tournaient jamais. Le
    //    MATIN seulement ; chacune est bornée (les e-mails de l'essai ne
    //    COMMENCENT plus après `RELANCES_JUSQUA_MS`), et une panne de l'une ne
    //    fait échouer ni les autres ni les rappels (elle est dite dans la réponse).
    // (5 nov.) Les e-mails de l'essai gratuit (api/_lib/relances-essai.js). Sans
    // envoi configuré elle ne fait rien (et le dit dans la réponse).
    // (9 nov.) Les sondes de /statut, aussi au matin et au soir (si GitHub ne passe pas).
    let sondes = null;
    if (globales && !reveil && !horaire) { try { sondes = await sondesStatut(debutCron); } catch (e) { sondes = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (1er déc.) La sonde des captures, au matin et au soir (une alerte par jour et par problème au plus).
    let sondeCaptures = null;
    if (globales && !reveil && !horaire) { try { sondeCaptures = await sondeDesCaptures(debutCron); } catch (e) { sondeCaptures = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (5 déc., lot 2 « milliers de vendeurs ») L'export du jour n'est PLUS au cron du soir : il y mangeait
    // 90 s des 240 du passage des vendeurs. Il a SON créneau (GitHub, `?moment=sauvegarde`, 02:23 puis
    // reprise à 03:23 : .github/workflows/sauvegarde.yml), incrémental (api/_lib/sauvegarde-quotidienne.js).
    const sauvegarde = null;
    let relances = null;
    if (globales && !soir && !reveil) { try { relances = await passageRelances({ jusqua: debutCron + RELANCES_JUSQUA_MS }); } catch (e) { relances = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (16 nov., lot abonnement-clair) Le rappel 3 jours avant chaque prélèvement (renouvellement, fin d'essai) :
    // date et montant LUS chez Stripe (api/_lib/rappel-prelevement.js) ; sans STRIPE_SECRET_KEY rien ne part (dit).
    // (22 déc., Julien : « une cagnotte qui grossit ») Un gain de parrainage devenu disponible (14 jours après le paiement) :
    // une notification au parrain, une fois par facture (api/_lib/parrainage-suivi.js), jamais d'e-mail.
    let parrainsDisponibles = null;
    if (globales && !soir && !reveil) { try { parrainsDisponibles = await passageParrainsDisponibles(); } catch (e) { parrainsDisponibles = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (23 déc., Julien : « Oui, 1 à 3 mois ») LA PAUSE D'ABONNEMENT : la ligne passe `en_pause` à la fin du mois payé et
    // revient `active` à la reprise, si le webhook du renouvellement ne l'a pas déjà fait (api/_lib/pause-abonnement.js).
    // AVANT le rappel des prélèvements, qui lit ce statut.
    let pauses = null;
    if (globales && !soir && !reveil) { try { pauses = await passagePauses({ url: SUPABASE_URL, service: process.env.SUPABASE_SERVICE_KEY || '' }); } catch (e) { pauses = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (26 déc.) Les rétractations en ligne : jamais un remboursement ici ; seulement l'arrêt chez Stripe et l'accusé pas encore partis.
    let retractations = null;
    if (globales && !soir && !reveil && stripePret()) { try { retractations = await reprendreRetractations(depsRetractation({ stripeApi, ecrireStatut: async () => {}, ligneDeLAbonnement: () => null })); } catch (e) { retractations = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    let rappelsPrelevement = null;
    if (globales && !soir && !reveil) { try { rappelsPrelevement = await passageRappelsPrelevement({ jusqua: debutCron + RELANCES_JUSQUA_MS + 30000, pousser: (owner, n) => contexteVendeur.run({ owner }, () => sendPushToAll(n)), chiffres: chiffresEssai }); } catch (e) { rappelsPrelevement = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (1er déc., lot mails-cycle) Le cycle des e-mails d'abonnement (api/_lib/cycle-mails.js) : essai J-3 résilié et
    // J-1, essai fini J0/J+3/J+10, paiement en attente J+3/J+7, accès en aperçu, carte qui expire, « toujours là ».
    // Sans STRIPE_SECRET_KEY ni envoi configuré : rien ne part, et la réponse du cron le dit.
    let cycleMails = null;
    if (globales && !soir && !reveil) { try { cycleMails = await passageCycle({ jusqua: debutCron + RELANCES_JUSQUA_MS + 60000, chiffres: chiffresEssai, semaineDe: semaineEssai }); } catch (e) { cycleMails = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (1er déc., lot mails-neuf) « Inscrit sans abonnement » (api/_lib/inscrits-mails.js) : un compte créé qui n'a
    // jamais démarré d'essai. ÉTEINT tant que RELANCES_INSCRITS=1 n'est pas posé (choix de Julien).
    let inscritsMails = null;
    // (23 déc., lancement) LA BIENVENUE (api/_lib/bienvenue-mails.js) AVANT « inscrit sans abonnement » : J+0 l'extension, la
    // veille de la fin de l'essai, J+7 ce que VRM a fait (chiffres sûrs). Allumée ; `BIENVENUE_MAILS=0` l'éteint.
    let bienvenueMails = null;
    if (globales && !soir && !reveil) { try { bienvenueMails = await passageBienvenue({ jusqua: debutCron + RELANCES_JUSQUA_MS + 75000, semaineDe: semaineEssai }); } catch (e) { bienvenueMails = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    let nouvellesMails = null;
    if (globales && !soir && !reveil) { try { nouvellesMails = await passageNouvelles({ jusqua: debutCron + RELANCES_JUSQUA_MS + 80000 }); } catch (e) { nouvellesMails = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    if (globales && !soir && !reveil && process.env.RELANCES_INSCRITS === '1') { try { inscritsMails = await passageInscrits({ jusqua: debutCron + RELANCES_JUSQUA_MS + 90000, semaineDe: semaineEssai }); } catch (e) { inscritsMails = { erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (8 nov.) La part du plafond d'e-mails laissée au bilan du mois : 300 par jour
    // pour tout VRM (Brevo gratuit, `VRM_EMAILS_PAR_JOUR`), moins les e-mails de
    // l'essai déjà partis, 150 au plus (api/_lib/bilan-mois.js `partBilan`).
    // (14 déc., défaut 66) …TENUE EN BASE pour la journée (`prendrePartBilan`) : une relance ne repart plus à 150.
    const partPrise = !soir && !reveil ? await partDuPassage({ maintenant: debutCron, autres: ((relances && relances.envoyes) || 0) + ((cycleMails && cycleMails.envoyes) || 0) + ((inscritsMails && inscritsMails.envoyes) || 0) + ((bienvenueMails && bienvenueMails.envoyes) || 0) + ((nouvellesMails && nouvellesMails.envoyes) || 0) }) : { jour: null, part: 0 };
    const compteurBilan = { reste: partPrise.part };
    // (8 nov.) L'identité de l'éditeur au pied du bilan (public/legal/editeur.js), lue une fois.
    if (compteurBilan.reste > 0) { try { await lireMentions(); } catch (_) {} }
    // (6 nov., filet 4) La veille des plantages.
    let veille = null;
    if (globales && !soir && !reveil) { try { veille = await veilleDesPlantages(debutCron); } catch (e) { veille = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (24 déc., props 49-50) « Erreurs du jour » : le résumé du matin au PROPRIÉTAIRE (api/_lib/erreurs-du-jour.js), une fois par
    // jour de Paris ; les 7 premiers matins toujours, ensuite seulement s'il y a quelque chose à dire. Aucun nouveau `moment`.
    let erreursDuJour = null;
    if (globales && !soir && !reveil) { try { erreursDuJour = await erreursDuMatin(debutCron); } catch (e) { erreursDuJour = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (8 nov.) Les alertes de plantage groupées encore en attente (api/_lib/alertes-plantages.js).
    let alertesPlantages = null;
    if (globales && !soir && !reveil && process.env.VRM_OWNER_UID) {
      const proprio = String(process.env.VRM_OWNER_UID).trim().toLowerCase();
      try { alertesPlantages = await vidangerAlertesPlantages({ proprio, maintenant: debutCron, pousser: (n) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(n)) }); } catch (e) { alertesPlantages = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; }
    }
    // (11 nov.) Les erreurs (plantages) gardées 30 jours au plus.
    let purgeErreurs = null;
    if (globales && !soir && !reveil) { try { purgeErreurs = await purgerErreursAnciennes({ url: SUPABASE_URL, headers: HEADERS, proprio: await proprietaireInstallation(), maintenant: debutCron }); } catch (e) { purgeErreurs = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (9 nov.) Un point par jour pour les courbes du tableau du propriétaire (api/_lib/pilotage.js).
    let pilotage = null;
    if (globales && !soir && !reveil) { try { pilotage = await noterPilotageDuJour({ maintenant: debutCron }); } catch (e) { pilotage = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (6 nov.) Le HTML d'origine des e-mails (30 jours) : une purge ratée ne fait
    // échouer rien (elle est dite dans la réponse).
    let purgeHtml = null;
    if (globales && !soir && !reveil) purgeHtml = await purgerHtml({ url: SUPABASE_URL, headers: HEADERS, maintenant: debutCron });
    // (29 déc., RGPD) Les e-mails sans vendeur (quarantaine du neutre) de plus de 90 jours, et leurs pièces.
    let purgeQuarantaine = null;
    if (globales && !soir && !reveil) { try { purgeQuarantaine = await purgerQuarantaine({ url: SUPABASE_URL, headers: HEADERS, maintenant: debutCron }); } catch (e) { purgeQuarantaine = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    let purgeCandidatures = null;
    if (globales && !soir && !reveil) { try { purgeCandidatures = await purgerCandidatures({ url: SUPABASE_URL, headers: HEADERS, maintenant: debutCron }); } catch (e) { purgeCandidatures = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (6 nov., v36) Les lenteurs.
    let lenteurs = null;
    if (globales && !soir && !reveil) { try { lenteurs = await veilleDesLenteurs(debutCron); } catch (e) { lenteurs = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (7 nov.) Les temps réels de plus de 90 jours (`mesures_jour_*` du propriétaire,
    // éclats compris) : lecture projetée, une lecture ratée ne supprime rien.
    let purgeMesures = null;
    if (globales && !soir && !reveil) { try { purgeMesures = await purgerMesuresAnciennes({ url: SUPABASE_URL, headers: HEADERS, proprietaire: await proprietaireInstallation(), maintenant: debutCron }); } catch (e) { purgeMesures = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (9 nov.) Les clients partis (api/_lib/clients-partis.js) : avis à 11 mois après
    // la fin de l'abonnement, suppression à 12 (la fonction de « Supprimer mon compte »),
    // bornés par passage ; une lecture ratée ne fait rien (dit dans la réponse).
    // (14 déc., défaut 67) Les suppressions DEMANDÉES passent AVANT les clients partis (une demande RGPD ne
    // dépend plus de leur durée), et les clients partis ont un temps compté (`CLIENTS_PARTIS_MS`).
    // (13 nov., lot 51) Les suppressions DEMANDÉES il y a 30 jours (api/_lib/suppression-differee.js) :
    // relues une à une (une annulation gagne), la même fonction d'effacement, bornées par passage.
    let suppressionsPrevues = null;
    if (globales && !soir && !reveil) { try { suppressionsPrevues = await passageSuppressionsPrevues({ maintenant: debutCron }); } catch (e) { suppressionsPrevues = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (22 déc.) LES CRÉATEURS PARTENAIRES : la règle du premier mois (préavis J-7, fermeture et pause du code à
    // l'échéance, une phrase sobre à l'adresse de SON compte VRM) puis les versements Stripe Connect — seulement si
    // Julien a allumé `partenaire_versement_auto` (api/_lib/partenaires-connect.js). Des nombres dans la réponse.
    let partenairesPassage = null;
    if (globales && !soir && !reveil) {
      try {
        partenairesPassage = await passagePartenaires({ maintenant: debutCron,
          envoyerMail: async (owner, sujet, texte, quoi = null) => {
            const cfg = configurationRelances(process.env);
            if (!cfg.pret) return false;
            const adr = await adresseDuCompte(owner);
            if (!adr || adr.etat !== 'ok') return false;
            ({ sujet, texte } = mailPartenaire({ sujet, texte, quoi, langue: adr.langue }));
            const g = gabaritMail({ titre: sujet, paras: [texte], famille: 'compte', langue: adr.langue });
            const v = await envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE,
              de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet, texte: g.texte, html: g.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
            return !!v && (v.issue === 'envoye' || v.issue === 'incertain');
          },
          // (23 déc.) Le relevé d'un virement et l'échec : dans la langue du compte qui reçoit.
          envoyerMailCle: async (owner, cleSujet, cleTexte, vars = {}) => {
            const cfg = configurationRelances(process.env);
            if (!cfg.pret) return false;
            const adr = await adresseDuCompte(owner);
            if (!adr || adr.etat !== 'ok') return false;
            const L = adr.langue || 'fr';
            const v = { ...vars, montant: eurosMail(Number(vars.centimes) / 100, L), mois: moisMail(vars.mois, L) || '', date: vars.date ? dateMail(Date.parse(vars.date), L) : '' };
            const sujet = tm(L, cleSujet, v), texte = tm(L, cleTexte, v);
            if (!sujet || !texte) return false;
            const g = gabaritMail({ titre: sujet, paras: [texte], famille: 'compte' });
            const e = await envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE,
              de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet, texte: g.texte, html: g.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
            return !!e && (e.issue === 'envoye' || e.issue === 'incertain');
          },
          listeParrains: async () => { const l = await listeAVerser(debutCron); return l && l.corps && l.corps.ok && l.corps.installe ? { ok: true, parrains: (l.corps.parrains || []).map((x) => ({ parrain: x.parrain, centimes: x.centimes })) } : { ok: false }; },
        });
      } catch (e) { partenairesPassage = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; }
    }
    // (22 déc., « gratuits légers ») Les Gratuits sans utilisation depuis 3 mois : ÉTEINT tant que Julien n'a pas posé
    // `vrm_reglages.effacement_gratuits` ('simulation' : compte seulement ; '1' : réel). Éteint ⇒ une seule lecture.
    let effacementGratuits = null;
    if (globales && !soir && !reveil) { try { effacementGratuits = await passageEffacementGratuits({ maintenant: debutCron }); } catch (e) { effacementGratuits = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    let clientsPartis = null;
    if (globales && !soir && !reveil) { try { clientsPartis = await passageClientsPartis({ maintenant: debutCron, jusqua: Date.now() + CLIENTS_PARTIS_MS }); } catch (e) { clientsPartis = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; } }
    // (11 nov., lot agent2-veille) Le contrôle de nuit de l'INSTALLATION (lecture seule) : e-mails en
    // quarantaine sans vendeur, abonnements Stripe incohérents — rangé chez le propriétaire seul.
    let controleInst = null;
    if (globales && !soir && !reveil) {
      try {
        controleInst = await controleInstallation({
          lire: fetchPaginated, proprio: await proprietaireInstallation(), maintenant: debutCron,
          stripe: { pret: stripePret, api: stripeApi },
          ecrire: (owner, id, data) => contexteVendeur.run({ owner }, () => ecrireDedup(id, data)),
        });
      } catch (e) { controleInst = { fait: false, erreur: String((e && e.message) || e).slice(0, 200) }; }
    }

    // ── LES VENDEURS, PAR LOTS (api/_lib/cron-lots.js) ─────────────────────────
    //    UNE passe PAR vendeur, chacun dans SON contexte (AsyncLocalStorage : deux
    //    vendeurs simultanés ne partagent ni filtre, ni mémo, ni appareils),
    //    VENDEURS_EN_PARALLELE à la fois — ce sont NOS lectures, pas des requêtes
    //    à Vinted (le garde-fou « une à la fois » du §3 n'est pas ici). Un vendeur
    //    qui plante n'arrête pas les autres (500 à la fin, visible).
    //    Un BUDGET de temps : passé, plus aucun vendeur ne commence et un CURSEUR
    //    `cron_curseur_{moment}_{jour}` (propriétaire neutre) dit qui est fait —
    //    relancé, le cron ne refait personne ; le lendemain, les oubliés d'abord.
    //    L'ordre tourne chaque jour : jamais les mêmes en dernier.
    // (11 nov., C8) Le passage horaire a SON curseur par heure : un vendeur passé à 17 h (pas encore
    // son heure) doit être revu à 18 h — jamais marqué « fait » pour la journée.
    // (11 nov., rappels perso) Le réveil aussi : GitHub le lance toutes les 30 min le matin, et la
    // route décide seule (fin des heures calmes, 9 h des rappels). Un curseur PAR JOUR marquait chaque
    // vendeur « fait » dès le premier passage (4 h) : le récapitulatif de 8 h ne partait plus. Un
    // curseur par demi-heure (le mémo de chaque envoi évite les doublons).
    const dt = new Date(debutCron);
    const momentCurseur = reveil ? `reveil-h${dt.getUTCHours()}${dt.getUTCMinutes() < 30 ? 'a' : 'b'}` : horaire ? `soir-h${new Date(debutCron).getUTCHours()}` : soir ? 'soir' : 'matin';
    // (5 déc., lot 4) Le créneau d'avant (même jour) : ses oubliés passent en tête de celui-ci.
    const dtAvant = new Date(debutCron - (reveil ? 30 : 60) * 60000);
    const momentPrecedent = dtAvant.toISOString().slice(0, 10) !== dt.toISOString().slice(0, 10) ? null
      : reveil ? `reveil-h${dtAvant.getUTCHours()}${dtAvant.getUTCMinutes() < 30 ? 'a' : 'b'}` : horaire ? `soir-h${dtAvant.getUTCHours()}` : null;
    const budget = Number(process.env.VRM_CRON_BUDGET_MS) > 0 ? Number(process.env.VRM_CRON_BUDGET_MS) : BUDGET_VENDEURS_MS;
    const lot = await passerVendeurs({
      precedent: momentPrecedent,
      owners, moment: momentCurseur, jour: parisDate(0), debut: debutCron, budgetMs: budget, parallele: VENDEURS_EN_PARALLELE,
      tempsVendeurMs: Number(process.env.VRM_CRON_VENDEUR_MS) > 0 ? Number(process.env.VRM_CRON_VENDEUR_MS) : TEMPS_VENDEUR_MS,   // (11 nov.) un vendeur énorme ne garde pas sa place
      traiter: (o, info = {}) => contexteVendeur.run({ owner: o, compteurBilan, relance, repris: info.repris === true, memoLectures: new Map() }, () => traiter()),   // (7 déc.) lectures communes au passage
      lireCurseur: lireNeutre, ecrireCurseur: ecrireNeutre, retirerCurseur: retirerNeutre,
    });
    const { bilans, echecs } = lot;
    // (14 déc., défaut 66) La part pas utilisée est rendue au jour (les passages suivants la reprennent).
    if (partPrise.part > 0 && compteurBilan.reste > 0) { try { await rendrePartDuPassage(partPrise, compteurBilan.reste); } catch (_) {} }
    res.status(echecs ? 500 : 200).json({ ok: !echecs, ...(bailEtat === 'pas-su' ? { bail: 'pas-su' } : {}), ...(soir ? { moment: 'soir', ...(horaire ? { passage: 'heure' } : {}) } : reveil ? { moment: 'reveil' } : {}), vendeurs: owners.length, echecs,
      lot: { traites: lot.traites, dejaFaits: lot.dejaFaits, restants: lot.restants, prioritaires: lot.prioritaires, budgetAtteint: lot.budgetAtteint, reportes: lot.reportes, curseur: lot.curseur },
      bilans, ...(sondes ? { sondes } : {}), ...(sondeCaptures ? { sondeCaptures: { fait: !!sondeCaptures.fait, problemes: sondeCaptures.problemes || 0, envoye: !!sondeCaptures.envoye, ...(sondeCaptures.raison ? { raison: sondeCaptures.raison } : {}) } } : {}), ...(sauvegarde ? { sauvegarde } : {}), ...(relances ? { relances } : {}), ...(pauses ? { pauses } : {}), ...(bienvenueMails ? { bienvenueMails } : {}), ...(nouvellesMails ? { nouvellesMails } : {}), ...(rappelsPrelevement ? { rappelsPrelevement } : {}), ...(parrainsDisponibles ? { parrainsDisponibles } : {}), ...(cycleMails ? { cycleMails } : {}), ...(inscritsMails ? { inscritsMails } : {}), ...(veille ? { veille } : {}), ...(erreursDuJour ? { erreursDuJour: { fait: !!erreursDuJour.fait, envoye: !!erreursDuJour.envoye, ...(erreursDuJour.deja ? { deja: true } : {}), ...(Number.isInteger(erreursDuJour.causes) ? { causes: erreursDuJour.causes } : {}), ...(erreursDuJour.raison ? { raison: erreursDuJour.raison } : {}), ...(erreursDuJour.erreur ? { erreur: erreursDuJour.erreur } : {}) } } : {}), ...(alertesPlantages ? { alertesPlantages } : {}), ...(purgeErreurs ? { purgeErreurs } : {}), ...(pilotage ? { pilotage } : {}), ...(purgeHtml ? { purgeHtml } : {}), ...(purgeQuarantaine ? { purgeQuarantaine } : {}), ...(purgeCandidatures ? { purgeCandidatures } : {}), ...(lenteurs ? { lenteurs } : {}), ...(purgeMesures ? { purgeMesures } : {}), ...(clientsPartis ? { clientsPartis } : {}), ...(suppressionsPrevues ? { suppressionsPrevues } : {}), ...(effacementGratuits ? { effacementGratuits } : {}), ...(partenairesPassage ? { partenairesPassage } : {}), ...(controleInst ? { controleInstallation: controleInst } : {}) });
  } catch (e) {
    // Une tâche planifiée qui répond 200 sur une panne n'apparaît nulle part :
    // le tableau de bord la compte réussie, et les rappels d'expédition
    // cessent en silence. 500 = visible.
    res.status(500).json({ ok: false, erreur: 'panne', message: String((e && e.name) || 'erreur') + ' : ' + String((e && e.message) || '').slice(0, 160) });   // (11 nov., B127) borné, sans pile
  }
}

// (14 déc., défaut 66) La part du bilan PRISE sur le plafond du JOUR (ligne neutre `vrm_emails_jour`), et rendue.
async function partDuPassage({ maintenant = Date.now(), autres = 0 } = {}) {
  return prendrePartBilan({ modifier: modifierNeutre, maintenant, autres });
}
async function rendrePartDuPassage(prise, reste) {
  if (!prise || !(prise.part > 0)) return true;
  return rendrePartBilan({ modifier: modifierNeutre, jour: prise.jour, n: Math.min(Math.max(0, Number(reste) || 0), prise.part) });
}

// (8 nov., « à envoyer » prouvé) Pour le banc seulement (scripts/audit-a-envoyer-preuves.cjs) : la
// composition « à expédier » du soir, du bilan et du matin, exécutée sur une fausse base.
export const _banc = { traiterVendeurApresRelecture, alerteLecturesProprio, partDuPassage, rendrePartDuPassage, reserverMoisOuSemaine, semaineEssai, txsAExpedier, lireDonneesColis, lireDonneesBilan, bilanDuMoisVendeur, purgeBordereauxDuVendeur, sondeDesCaptures, gardeFraicheur, colisAExpedier, colisManque, bilanDeLaSemaine };   // (7 déc.) + la composition des colis et la notification du bilan (audit-bilan-ventes-email)   // (12 nov.) + le bilan du mois (M79, audit-revue-fin)
