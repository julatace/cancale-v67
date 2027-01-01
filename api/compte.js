import './_lib/sans-bruit.js';
import { routeNumeroter } from './_lib/numeroter-serveur.js';   // (27 déc.) le N° dès la capture
import { routeRisques, metaRisques, preuveRisques } from './_lib/risques.js';   // (27 déc.) le risque lié aux plateformes, accepté par une case à part
import { etatChiffrement } from './_lib/ebay-jeton-chiffre.js';   // (24 déc., n° 71) l'état du chiffrement du jeton eBay
import { plateformesOuvertes, plateformeOuverte, estProprietaireInstallation } from './_lib/plateformes-ouvertes.js';   // (22 déc., Julien) Leboncoin, Vestiaire et eBay « Bientôt » pour les clients
import {routeProfilAvatar,routeAvatarPublic} from './_lib/profil-avatar.js';
import { avatarPublicVerifie } from './_lib/avatar-discord.js';
import {configurationAuthPublique} from './_lib/auth-public.js';
import {verifierConfidentialite} from './_lib/confidentialite.js';
// ── /api/compte — santé du serveur ET abonnement du vendeur ──────────────────
// ⚠️ POURQUOI UNE SEULE FONCTION : le plan Vercel Hobby plafonne à 12 fonctions
// serverless et le projet en a 12 (voir api/ebay.js). `api/sante.js` est devenu
// le mode par défaut d'ici ; vercel.json garde les adresses publiques :
//   /api/sante            → ?mode=sante       (GET, public, oui/non seulement)
//   /api/stripe-webhook   → ?mode=webhook     (POST, Stripe, SIGNÉ)
//   /api/compte?mode=abonnement   (GET, session)  statut de MON abonnement
//   /api/compte?mode=checkout     (POST, session) ouvre le paiement Stripe
//   /api/compte?mode=portail      (POST, session) changer de carte (page Stripe)
//   /api/compte?mode=stripe-lien&j= (GET, SANS session, lien SIGNÉ d'un e-mail) → 302 vers le portail Stripe DE CE
//                                 client, la page de SA facture ouverte, ou la page Abonnement (api/_lib/cycle-mails.js)
//   /api/compte?mode=factures     (GET, session)  MES factures et MA carte
//   /api/compte?mode=resilier     (POST, session) résilier à la fin de la période
//   /api/compte?mode=reprendre    (POST, session) annuler la résiliation
//   /api/compte?mode=session-extension (POST, session) une session À ELLE pour
//                                 l'extension Chrome (même vendeur, autre famille)
//   /api/compte?mode=superpdp     (GET/POST, session) SA connexion Super PDP
//                                 (plateforme agréée de facturation électronique) :
//                                 statut · connecter · deconnecter · envoyer ·
//                                 relire — voir api/_lib/superpdp.js
//   /api/compte?mode=facture-pro  (GET/POST, session) LA FACTURE PRO : sa boîte
//                                 d'envoi (chiffrée), émettre, envoyer, avoir —
//                                 voir api/_lib/facture-pro.js
//   /api/compte?mode=facture-autre (POST, session) la facture Pro d'une vente
//                                 Leboncoin / eBay / Vestiaire : émettre —
//                                 voir api/_lib/facture-autres.js
//   /api/compte?mode=equipe       (GET/POST, session) LE MODE ÉQUIPE (migration
//                                 016) : lister · inviter · accepter · révoquer ·
//                                 quitter — voir api/_lib/equipe.js
//   /api/compte?mode=communaute   (GET/POST, session) LA CARTE DE LA COMMUNAUTÉ
//                                 (migration 018) — voir api/_lib/communaute.js
//   /api/compte?mode=entreprise&siret= (GET, session) le NOM de l'entreprise
//                                 d'un SIREN/SIRET (registre public, sans clé)
//   /api/compte?mode=signalement  (GET/POST, session) « SIGNALER UN PROBLÈME » :
//                                 POST envoyer (rangé chez le propriétaire de
//                                 l'installation, 5/h/compte, notifié) ; GET la
//                                 liste et POST {action:'traite'} au PROPRIÉTAIRE
//                                 seul — voir api/_lib/signalement.js
//   /api/compte?mode=aide         (GET/POST, session) « ÉCRIRE AU SUPPORT » (13 nov.) :
//                                 POST envoyer (rangé chez LUI, 5/h, scellé) ; GET la
//                                 liste et POST {action:'traitee'} au PROPRIÉTAIRE seul —
//                                 api/_lib/demande-aide.js, règle src/demandeAide.js
//   /api/compte?mode=rapport-extension (GET/POST, session) « ENVOYER UN RAPPORT » de
//                                 l'extension (5.371) : POST l'état technique (liste
//                                 blanche, 6/h, une ligne par vendeur) ; GET sa ligne,
//                                 ou tous les vendeurs pour le PROPRIÉTAIRE — api/_lib/rapport-extension.js
//   /api/compte?mode=commandes    (POST, session de l'extension) les ventes/achats
//                                 envoyés LÉGERS, fusionnés dans la ligne
//                                 `harvest_{uid}_orders_*` — api/_lib/commandes-leger.js
//   /api/compte?mode=agenda       (GET/POST, session ; GET &f=<jeton>.ics sans session) l'agenda .ics
//   /api/compte?mode=mail-essai   (POST, session) « M'envoyer un e-mail d'essai » :
//                                 à l'adresse de SON compte, 3/h — api/_lib/mail-essai.js
//   /api/compte?mode=supprimer    (GET/POST, session) SUPPRIMER MON COMPTE : GET
//                                 l'inventaire ; POST (« SUPPRIMER » + mot de passe
//                                 ou connexion récente) résilie, efface, puis son
//                                 compte (refusé au propriétaire de l'installation) ;
//                                 `?mode=fermer` = la même fonction
//
// L'abonnement (Julien, 4 octobre) : 12,99 € par mois depuis le 11 octobre
// (9,99 € avant — décision de Julien après l'étude des coûts), prélevé chaque
// mois à la date où la personne s'abonne, pour TOUT LE MONDE SAUF LUI (le
// propriétaire déclaré dans la base, `vrm_reglages`).
// ⚠️ Qui est qui : le serveur ne croit jamais un identifiant envoyé par le
//    navigateur — il prend le jeton de session et demande à Supabase (session.js).
// ⚠️ Le statut ne s'écrit QUE sur un événement Stripe dont la signature est
//    vérifiée, dans une table que le vendeur peut lire mais pas écrire
//    (supabase/migrations/005-abonnements.sql). Sinon on s'abonnerait soi-même
//    depuis la console du navigateur.
import { utilisateurDe, jetonDe, vendeurExige, baseCloisonnee, lireCommeVendeur } from './_lib/session.js';
import { routeAnnonce } from './_lib/annonce-incident.js';   // (18 déc., idée 3) le bandeau d'incident posé par Julien
import { stripeApi, stripePret, stripeModeTest, signatureValide, finPeriode } from './_lib/stripe.js';
import { apercuMontee, prochainMontant, avoirClient, dateProrataValide, APERCU_VALIDE_S } from './_lib/apercu-changement.js';   // (26 déc., ro-prorata) « tu paies X aujourd'hui, puis Y le … »
import { appliquerChangement, assurerConfigurationPortail, phaseAVenir, idSchedule, sensChangement, finPeriodeS, leverDescentePerimee } from './_lib/changement-offre.js';   // (23 déc., lancement) changer d'offre, portail (la pause : pause-regle.js)
import { configurationRappel } from './_lib/rappel-prelevement.js';
import { statutVrm, pauseDe, pauseEnCours, pausePossible, propositionsPause, montantReprise, STATUT_EN_PAUSE } from './_lib/pause-regle.js';   // (23 déc., Julien : « Oui, 1 à 3 mois ») la pause d'abonnement
import { routePause, routeReprendrePause } from './_lib/pause-abonnement.js';
import { passageCalculsDe, marquerPassageVu } from './_lib/passage-calculs.js';   // (24 déc., passage-1999) le passage à l'offre des calculs, une fois   // (16 nov.) le rappel 3 jours avant un prélèvement
import { lireMentions, mentionsManquantes } from './_lib/mentions-legales.js';
import { etatOuverture, lireWebhooksStripe, EVENEMENTS_ANNULATION, paiementsOuverts, REFUS_PAIEMENTS_FERMES, OFFRE_FERMEE } from './_lib/ouverture-paiements.js';   // (12 nov.) « Ouvrir les paiements »
import { sbCle } from './_lib/cle.js';
import { iaOuverteAuxClients } from './_lib/ia-ouverture.js';   // (26 déc.) les cartes ne promettent l'IA en ligne que quand elle répond
import { proLePlusUtilise } from './_lib/plus-utilise.js';   // (26 déc.) « Le plus utilisé » seulement quand c'est vrai
import { octetsUneFace } from '../src/impression/uneFace.js';   // (22 déc.) le bordereau du lien d'aide : une seule face
import { concordanceVitrineMemo } from './_lib/vitrine-acces.js';   // (18 déc.) la vitrine (ACCES_OFFERT) = la base (abonnement_obligatoire)
import { lirePhoto } from './_lib/photos.js';
import { routeSuperPdp } from './_lib/superpdp.js';
import { routeFacturePro } from './_lib/facture-pro.js';
import { routeFactureAutre } from './_lib/facture-autres.js';
import { routeEntreprise } from './_lib/entreprise.js';
import { accesVendeur } from './_lib/abonnement.js';
import { routeEquipe } from './_lib/equipe.js';
import { routeCommunaute } from './_lib/communaute.js';
import { pagePublique } from './_lib/formateur.js';
import { debutDiscord, retourDiscord, attenteDiscord } from './_lib/discord.js';
import { roleApresReponse } from './_lib/discord-role.js';   // (26 déc.) le rôle « Abonné » sur le serveur Discord
import { routeOperations } from './_lib/operations.js';
import { routePilotagePublic, routePilotageAdmin, recevoirPannes, routeConfigAvecCoupees } from './_lib/pilotage-extension.js';   // (23 déc.) la configuration distante SIGNÉE (11 déc.) + les coupures, version par étapes, retour, pannes anonymes
import { routeCanal, canalMemo, etatsExtension } from './_lib/canal-test.js';   // (22 déc.) le canal test : testeurs et nouveautés en test
import { configAvecCanal } from './_lib/config-extension.js';   // (22 déc., canal test) `&canal=1` : la configuration signée + l'état des nouveautés en test
import {routeFavoris} from './_lib/favoris.js';
import { routeCommandes } from './_lib/commandes-leger.js';
import { routeCommandesLecture } from './_lib/commandes-lecture.js';   // (20 nov., lectures-legeres) ventes et achats lus légers
import { routeDemarrage } from './_lib/demarrage.js';   // (30 nov., S4) les lignes de tête du magasin en UNE lecture, au nom de l'appelant
import { traiterAppareils, lireJournal } from './_lib/securite-compte.js';
import { verifierNouvelAppareil } from './_lib/appareil-nouveau.js';   // (10 nov., lot H)
import { traiterAgenda } from './_lib/agenda-ics.js';
import { traiterCatalogue, langueVisiteur, CSP_CATALOGUE, pageTropVite } from './_lib/catalogue-prive.js';   // (14 nov., lot messages-achats-plus) le catalogue privé                 // (10 nov., lot H)
import { traiterAidant } from './_lib/aidant-lien.js';
// (28 déc., lot v18-mcp) « Brancher Claude » : l'OAuth 2.1 + PKCE du connecteur (api/_lib/claude-acces.js) ; le serveur MCP lui-même
// est servi par api/ship-reminders.js (`?moment=mcp`), où vivent les lectures du bilan.
import { metaRessource, metaServeur, inscrireClient, autoriser, voirDemande, accorder, jeton as jetonClaude, revoquer as revoquerClaude, connexionsVendeur, cleSignature as cleClaude } from './_lib/claude-acces.js';   // (16 nov., lot partage-aidant) le stock en lecture seule pour un aidant sans compte
import { prendreDebit } from './_lib/debit-vendeur.js';
import { servirLienFacture } from './_lib/facture-lien.js';   // (29 nov., lot factures-acheteur) le PDF d'une facture par son lien signé
import { traiterComptable } from './_lib/comptable-lien.js';   // (14 nov., lot argent-prix — 115) le lien lecture seule pour son comptable                 // (10 nov., lot H)
import { PROPRIETAIRE_NEUTRE } from './_lib/proprietaire-email.js';
import { effacementDuCompte } from './_lib/clients-partis.js';   // (30 déc.) « Tes données seront effacées le … » (6 mois sans abonnement)
import { routeRetractation, etatDelai } from './_lib/retractation.js';   // (26 déc.) « Renoncer au contrat ici » : 14 jours, consommateur
import { depsRetractation } from './_lib/retractation-deps.js';
import { verifierConfirmation, verifierMotDePasse, inventaire, lireProprietaire, noterJournal, mailSuppression, FENETRE_RECENTE_MS, MOT_CONFIRMATION } from './_lib/suppression-compte.js';
import { effacerCompte } from './_lib/effacer-compte.js';
import { lirePrevue, poserPrevue, retirerPrevue, arreterAbonnement, reprendreAbonnement, compteVide, mailDemande, jourLong, DELAI_GRACE_JOURS } from './_lib/suppression-differee.js';   // (13 nov., lot 51) 30 jours de grâce
import { pageExport } from './_lib/export-rgpd.js';   // (12 nov.) RGPD : toutes ses données
import { compteOAuthAnnulable } from '../src/auth/compteNeuf.js';   // (11 nov., lot DJ6)
import { envoyerSmtp } from './_lib/smtp.js';
import { contactEmail } from '../src/contact.js';
import { envoyerSignalement, listerSignalements, marquerTraite, repondreSignalement, suiviSignalements, notifReponse, changerEtatSignalement, notifCorrige, proprietaireInstallation as proprioAlertes } from './_lib/signalement.js';
import { routeParcoursComptes } from './_lib/parcours-comptes.js';   // (15 nov.) Réglages → Nouveaux comptes : où les inscrits s'arrêtent (anonyme)
// (13 nov., lot 55) « Écrire au support » : la question, cinq faits techniques, rangée chez LUI (api/_lib/demande-aide.js).
import { mailerSignalement } from './_lib/signalement-mail.js';   // (21 déc., emails-signaler)
import { envoyerDemandeAide, listerDemandesAide, marquerDemandeTraitee, configAide, lireCaptureAide, mailerSmtp } from './_lib/demande-aide.js';
import { repondreDemande, joindreReponses, mesDemandes, ouvrirAcces, fermerAcces, monAcces, accesOuverts, lireCommeSupport } from './_lib/support-plus.js';   // (24 déc.) 55 réponse dans VRM · 75 accès du support en lecture seule
import { listerIdees, agirIdee } from './_lib/boite-idees.js';   // (24 déc.) 100 la boîte à idées
import { normaliserAvis, aDemander, debutPaye, lireAvis, ecrireAvis, lirePublies, ecrirePublies, tousLesAvis, avisPublics } from './_lib/avis-clients.js';   // (1er déc., lot avis-clients)
import { recevoirRapportExt, listerRapportsExt } from './_lib/rapport-extension.js';   // (12 nov., ext. 5.371) « Envoyer un rapport »
import { routeAlertes } from './_lib/alertes-production.js';
import { routePilotage, lireTout as lireToutPilotage } from './_lib/pilotage.js';
import { recevoirUsage, routeUsageAdmin, effacerUsage } from './_lib/usage-pilotage.js';   // (18 déc., lot pilotage-admin) la mesure d'usage
import { routeAdmin, lireUtilisateurs } from './_lib/admin-comptes.js';
import { routeTableauAdmin, FONCTIONS_API } from './_lib/admin-tableau.js';
import { routeEmailsIaAdmin } from './_lib/admin-emails-ia.js';   // (22 déc., lot emails-ia) « E-mails à mieux lire » : les gabarits de l'IA de secours, propriétaire seul
import { routeErreursDuJour } from './_lib/erreurs-du-jour.js';   // (24 déc., props 49-50) « Erreurs du jour » : erreurs des clients par cause + e-mails du jour, propriétaire seul
import { routeVintedAdmin } from './_lib/admin-vinted.js';   // (22 déc.) « Vinted a changé ? » : les écarts vus par les extensions, propriétaire seul   // (7 déc.) Administration lot 3 : « tout ce qui se passe »
import { routeTechniqueAdmin } from './_lib/admin-technique.js';   // (19 déc.) « Technique et statistiques » : base, services, comptes, produit, limites
import { routeStatsAdmin } from './_lib/admin-stats.js';   // (22 déc., lot admin-stats) Statistiques : ventes anonymes, retours, visites, départs, place
import { recevoirVisite } from './_lib/visites-accueil.js';   // (5 déc.) Administration lot 2   // (5 déc.) Administration, lot 1
import { recevoirMesures, listerMesures } from './_lib/mesures-terrain.js';
import { quotaPublic } from './_lib/ebay-quota.js';   // (24 déc., ebay-quota) le quota eBay de tout VRM : un niveau et des pourcentages
import { routeGrowthCheck } from './_lib/ebay-growth-check.js';   // (24 déc., ebay-quota) le rappel « Growth Check » d'eBay, au propriétaire seul
import { lireDonnee as lireDonneeEbayGc, modifierDonnee as modifierDonneeEbayGc } from './_lib/ebay.js';
import { etatPublic, emailsUniques } from './_lib/etat-public.js';   // (22 déc.) emailsUniques : la règle unique des e-mails
import { routeCompteurPublic } from './_lib/compteur-public.js';   // (24 déc., prop. 94) le compteur public de la vitrine
// (9 nov.) L'état rangé par les sondes automatiques (projection publique, api/_lib/statut-sondes.js).
import { statutPourSante, relancerSondesSiVieilles, oublierStatutPublic } from './_lib/statut-sondes.js';
// (1er déc.) La sonde des captures : ce que /api/sante en dit à tous (des types et des dates), le détail au propriétaire.
import { lireSondeCaptures, capturesPubliques, capturesProprietaire } from './_lib/sonde-captures.js';
import { sendPushToAll, pushConfigure, langueDuVendeur } from './_lib/push.js';
import { alerterLitige, listerLitiges } from './_lib/litiges-stripe.js';   // (24 déc., D6) un litige ⇒ alerte au propriétaire
import { contexteVendeur } from './_lib/owner.js';
import { prendreDebitPublic, refuserTropVite, porteDebitCompte } from './_lib/debit-vendeur.js';   // (16 nov.) liens publics à jeton
import { verrouCheckout, MESSAGES_VERROU } from './_lib/checkout-unique.js';   // (16 nov., H19)
import { freinFork } from './_lib/frein-fork.js';   // (12 nov., M54)
import { lireJetonBilan, lireChoixBilan, ecrireChoixBilan, lireEnvoisBilan, choixEffectif } from './_lib/bilan-mois.js';
import { lireJetonLettre, lireLigneLettre, ecrireLigneLettre, lireChoixLettre, appliquerDemande, toutCoupe } from './_lib/lettre-choix.js';   // (24 déc.) lettre des nouveautés, « préviens-moi »
import { envoyerMailEssai } from './_lib/mail-essai.js';
import { configurationRelances, lireJeton as lireJetonRelance, ecrireChoix as ecrireChoixRelance, lireChoix as lireChoixRelance, lireEnvois as lireEnvoisRelance, envoyerBienvenue, adresseDuCompte } from './_lib/relances-essai.js';
import { tm, langueMail, eurosMail, moisMail } from './_lib/mail-textes.js';
import { routeAffiliation } from './_lib/affiliation-route.js';   // (23 déc.) mode=affiliation
import { resoudreCode } from './_lib/affiliation.js';
// (23 déc.) Un code CHOISI (« SNEAKERJULES ») ou un ancien code (alias) ⇒ le code que les routes existantes comprennent.
// Pas su ou inconnu ⇒ le code tel quel (la route dira « code inconnu », jamais un autre parrain).
async function codeCanonique(brut, sorte) {
  const r = await resoudreCode(brut).catch(() => null);
  return r && r.ok && !r.inconnu && r.sorte === sorte ? r.code : brut;
}
import { gabaritMail as gabaritMailAff } from './_lib/mail-gabarit.js';   // (7 déc.) la page « ne plus recevoir » dans la langue du compte
// (1er déc., lot mails-cycle) Le cycle des e-mails d'abonnement (webhook) et les liens signés vers Stripe.
import { mailDuWebhook, routeStripeLien } from './_lib/cycle-mails.js';
import { routeBilanSemaineMail, lireJetonSemaine } from './_lib/bilan-semaine-mail.js';
import { corsExtension } from './_lib/cors-extension.js';
import { recevoirErreurs, listerErreurs } from './_lib/journal-erreurs.js';   // (22 déc.) le journal des erreurs, sans donnée personnelle, jamais par e-mail
import { codeDe, suiviDe, parrainageOuvert, rattacher, factureFilleulPayee, apercuCode, poserNom, nomDe, filleulsDe, filleulDetail } from './_lib/parrainage.js';
// (15 nov.) LE PROGRAMME PARTENAIRE : 3 € par mois et par client payant (api/_lib/partenaires.js, migration 043).
// (25 nov.) LE PARRAINAGE À 20 % : −10 % le 1er mois du filleul, 20 % de chaque facture payée au parrain
// (api/_lib/parrainage-gains.js, règle api/_lib/parrainage-regle.js, migration 049).
import { gainFacturePayee, annulerGains, reglerGains, parrainDe, vueGains, regleAffichee, poserChoix, poserIban, listeAVerser, noterVerseParrain, remiseFilleul, lireMontrer, poserMontrer, vueParrainAdmin, suivreOffreDuFilleul } from './_lib/parrainage-gains.js';
import { annoncerGain } from './_lib/parrainage-suivi.js';   // (22 déc.) « Ton filleul a payé » : une notification par facture
import { rattacherPartenaire, commissionFacturePayee, annulerCommissions, vuePartenaire, listeAdmin, csvAdmin, actionAdmin, couponDuFilleul, remiseCodePartenaire, rattacheAUnPartenaire, enregistrerClic, ouvrirAccesCreateur, csvDuJeton, partenaireDuJeton } from './_lib/partenaires.js';
import { lienConnectCreateur, lienConnectParrain, etatConnectParrain, reglerTransfertSuspens } from './_lib/partenaires-connect.js';   // (22 déc.) Stripe Connect
// (9 nov.) Solo et Pro : la règle (api/_lib/plan-regle.js, la même que l'app).
// (19 déc., offres 20/25) Solo = UNE plateforme (`META_PLATEFORME`), Pro = toutes ; le compte de plus n'existe plus.
import { illimiteOuvertAuxClients, planDeLAbonnement, plateformeDansOffre, prochainChangement, PLAN_PRO, PLAN_SOLO, PLAN_EXTENSION, PLAN_GRATUIT, CLE_PRIX_SOLO, CLE_PRIX_PRO, CLE_PRIX_SOLO_ANNUEL, CLE_PRIX_PRO_ANNUEL, CLE_PRIX_EXTENSION, CLE_PRIX_EXTENSION_ANNUEL, MOIS_PAYES_ANNUEL, NOMS_PLATEFORMES_SOLO, META_PLATEFORME, plateformeValide, PRIX_PRO_CENTIMES, PRIX_EXTENSION_CENTIMES, PLATEFORMES_EXTENSION, droitsDuPlan, iaEnLigneDuPlan, PLANS_PAYANTS, LIMITES_OFFRES, PLANS_UNE_PLATEFORME, siteAuPaiement, PLAN_ILLIMITE, CLE_PRIX_ILLIMITE, CLE_PRIX_ILLIMITE_ANNUEL, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES } from './_lib/plan-regle.js';
// (20 déc., offres 10/15/20) Le plan effectif, les quotas du Gratuit, l'essai sans carte, l'offre de lancement : api/_lib/offres-serveur.js.
import { routeAutomatismes } from './_lib/automatismes.js';   // (21 déc.) Gratuit et Extension : les réglages des automatismes, par le serveur
import { routeLignesGeste, routeCommandeEtat } from './_lib/lignes-geste.js';
import { routeLignesTiers } from './_lib/tiers-comptes.js';   // (24 déc.) Kops / Souk : un compte Vinted = un compte VRM, par la porte des gestes   // (21 déc.) Gratuit et Extension : les lignes d'un geste, par le serveur
import { placesOffreDe, libererPlace, quotasSimules } from './_lib/offres-serveur.js';
import { vueDemandee, appliquerVoirComme, ligneSimulee, MESSAGE_REFUS_VOIR_COMME } from './_lib/voir-comme.js';   // (23 déc.) « Voir comme », propriétaire seul   // (21 déc., premier lancement) libérer la place d'un compte Vinted
import { reponseLiberation } from './_lib/places-offre.js';
import { routeLecturePonctuelle } from './_lib/lecture-ponctuelle.js';   // (22 déc.) Gratuit : mis à jour seulement à l'ouverture
import { marqueALaSouscription, prixGaranti, lancementEnCours, META_PRIX_GARANTI } from './_lib/prix-garanti.js';
import { lireEssaiSansCarte, planServeur, routePermis, routeEssaiSansCarte, quotasDe, comptesOffreDe, remiseLancement, placesLancement, couponBienvenue, remisePremierPaiement, PLACES_LANCEMENT, REMISE_LANCEMENT_POURCENT, PLACES_PREMIERS, REMISE_PREMIERS_POURCENT } from './_lib/offres-serveur.js';
import { fonctionFermee } from './_lib/plan-vendeur.js';   // (1er janv. 2027) le stock partagé et l'URSSAF du calendrier suivent l'offre
import { routeParcours } from './_lib/parcours-essai.js';   // (23 déc., accueil-parcours) le parcours de démarrage : son état, une fois, au serveur
import { fetchAvecDelai } from './_lib/fetch-delai.js';
import { ID_ABONNEMENT as ID_STATUT_ABO, routeStatutAbonnement, lireJetonDesabonnement } from './_lib/statut-abonnes.js';   // (24 déc.) être prévenu des pannes   // (11 nov.) chaque appel sortant a un délai
import { lienAppelPour } from './_lib/appel-bienvenue.js';   // (14 nov., idée 147) le lien de l'appel de bienvenue, aux comptes Pro
import { VERRE } from './_lib/mail-verre.js';   // (29 déc., revue api) le noir du kit pour la page de désinscription
import { routeQrConnexion, depotPostgrest, cleSignature, aalDe, aDoubleVerif, lieuDeEntetes, emisDe } from './_lib/qr-connexion.js';   // (14 nov., lot 119) connexion par QR
import { routeLienAide, depotLienAide } from './_lib/lien-aide.js';   // (14 nov., lot 120) lien temporaire pour l'aide
import { empreinte } from './_lib/empreinte.js';   // (11 nov.) clé d'idempotence avec les paramètres
import { ESSAI_JOURS, ESSAI_METADONNEE, debutEssaiStripe } from './_lib/essai-regle.js';
import { routeEssaiDessus, routeProlongerEssai, essaiDessusPossible, essaiDessusEnCours, prolongationPossible, lireProlongation, extensionALu, FENETRE_PROLONGATION_MS } from './_lib/montee-offre.js';   // (24 déc.) l'essai du dessus, la prolongation d'un essai
import { mentionTvaDe } from './_lib/mention-tva.js';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI » à côté de chaque prix
import { avecApercuApp } from './_lib/apercu-app.js';   // (24 déc.) l'aperçu neutre de l'app complète (extension à 9,99 € Vinted)
import { clientDeSession, decisionPays, regimeFacture, piedFacture, exemptionStripe, MOTIF_REFUS_PAYS, MENTION_293B } from './_lib/fiscalite-client.js';   // (22 déc.) pays et TVA du client   // (15 déc.) l'essai de 3 jours, une règle

export const config = { api: { bodyParser: false } };

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const ANON = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';
// L'adresse de retour après paiement est FIXE : jamais l'en-tête Origin de la
// requête (on ne renvoie personne vers un site choisi par l'appelant).
const APP_URL = 'https://vrm.center';
// (21 déc., décision finale) Plus d'offre à 15 € : le prix de RÉFÉRENCE est celui de Tout VRM (`vrm_toutes_mensuel`, 20,00 €).
// La clé `vrm_solo_mensuel` ne sert plus qu'à RECONNAÎTRE un ancien abonnement (`optsPlan`).
const PRIX_CLE = CLE_PRIX_PRO;
// ⚠️ QUI A ACCÈS, SI C'EST OBLIGATOIRE, QUI EST LE PROPRIÉTAIRE : la BASE le
//    dit (`vrm_acces`, supabase/migrations/006-acces-abonnement.sql) — la même
//    règle qui ferme ses lignes (RLS) et qui coupe notifications et widget.
//    Ces réponses vivaient ici dans deux variables d'environnement : l'écran
//    aurait pu dire « abonné » pendant que la base refusait ses données (§11).
//    Le réglage `abonnement_obligatoire` vaut '0' : rien n'est bloqué tant que
//    Julien ne l'a pas passé à '1' (Stripe en mode réel, CGV à jour).
// Un abonnement « vivant » pour Stripe (la carte d'abonnement) : `past_due`,
// Stripe réessaie le prélèvement — on ne propose pas un second abonnement.
const STATUTS_ACTIFS = new Set(['active', 'trialing', 'past_due']);
export const abonnementActif = (statut) => STATUTS_ACTIFS.has(String(statut || ''));

// `{ obligatoire, proprietaire, acces }` lu avec le jeton du vendeur ;
// `undefined` = pas su (on ne devine pas une réponse sur l'accès).
// (23 déc., « Voir comme ») L'accès d'une requête : celui de la base, puis — si le propriétaire regarde VRM comme un
// client (`x-vrm-voir-comme`, déjà vérifié par le guichet de `handler`) — celui d'un client de CE plan.
async function accesDe(req) {
  const acc = await accesBrut(req);
  const v = appliquerVoirComme(req, acc);
  return v.refus ? undefined : v.acc;
}
async function accesBrut(req) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_acces`, {
      method: 'POST',
      headers: { apikey: ANON, Authorization: `Bearer ${jetonDe(req)}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!j || typeof j !== 'object' || typeof j.acces !== 'boolean') return undefined;
    // `lecture` (migration 027) : la base laisse LIRE quand l'accès est coupé
    // (lecture seule) — absent tant que la 027 n'est pas passée.
    return { obligatoire: j.obligatoire === true, proprietaire: j.proprietaire === true, acces: j.acces, lecture: j.lecture === true };
  } catch (_) { return undefined; }
}

const repondre = (res, code, corps) => { res.status(code).json(corps); };

// La ligne d'abonnement du vendeur. Lue avec SON jeton (RLS : il ne voit que la
// sienne) — aucune clé de service n'est nécessaire pour ça. `undefined` = pas
// su (lecture ratée), `null` = aucune ligne, sinon la ligne.
// (26 déc., acces-matrice) + `comptes_vendeurs` (030) : LE SITE de son offre (Vinted ou eBay) et sa pause. Sans elle, la réponse
// de `mode=abonnement` retombait sur Vinted pour un abonné eBay (app fermée, eBay « pas dans ton offre ») alors que la porte
// des gestes disait eBay. 030 absente (400) ⇒ relue sans la colonne, comme avant.
async function ligneDe(req) {
  const lire = (cols) => fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?select=${cols}&limit=1`, {
    headers: { apikey: ANON, Authorization: `Bearer ${jetonDe(req)}` },
  });
  const COLS = 'statut,plan,client_stripe,abonnement_stripe,fin_periode,annule_fin_periode,mode_test,impaye_depuis';
  try {
    let r = await lire(COLS + ',comptes_vendeurs');
    if (r.status === 400) r = await lire(COLS);
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return j[0] || null;
  } catch (_) { return undefined; }
}

// (1er déc., lot mails-cycle) La ligne d'abonnement d'UN vendeur, par la clé de service (le lien signé d'un e-mail
// n'a pas de session) : son client Stripe seulement. `undefined` = pas su, `null` = aucune.
async function ligneAbonnementDe(owner) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE || !/^[0-9a-f-]{36}$/i.test(String(owner || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?owner=eq.${encodeURIComponent(owner)}&select=client_stripe&limit=1`, { headers: sbCle(SERVICE), signal: AbortSignal.timeout(8000) });
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? (j[0] || null) : undefined;
  } catch (_) { return undefined; }
}

// (22 déc., TVA) Le refus « particulier d'un pays pas encore ouvert », rangé dans `comptes_vendeurs.refus` par le webhook :
// lu par la clé de service, seulement quand l'abonnement n'est pas vivant. `null` = rien ou pas su (rien n'est affiché).
async function refusPaysDe(owner) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE || !/^[0-9a-f-]{36}$/i.test(String(owner || ''))) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?owner=eq.${encodeURIComponent(owner)}&select=comptes_vendeurs&limit=1`, { headers: sbCle(SERVICE), signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const j = await r.json();
    const cv = Array.isArray(j) && j[0] ? j[0].comptes_vendeurs : null;
    return cv && cv.refus === MOTIF_REFUS_PAYS ? MOTIF_REFUS_PAYS : null;
  } catch (_) { return null; }
}

// (22 déc., TVA) Le pied des factures d'un client : 293 B, ou « Autoliquidation » seulement si VRM a son n° de TVA
// intracommunautaire ET le n° du client est vérifié par VIES (api/_lib/fiscalite-client.js). Lu chez Stripe (pays,
// n° et leur vérification), jamais du navigateur. Rend le régime, ou `null` si Stripe n'a pas répondu (rien n'est écrit :
// le pied par défaut, 293 B, reste).
async function regimeDuClient(client) {
  if (!client) return null;
  const c = await stripeApi('GET', `customers/${encodeURIComponent(client)}`, { 'expand[]': 'tax_ids' });
  if (!c.ok || !c.data) return null;
  const lues = await lireMentions();
  return regimeFacture({ pays: c.data.address && c.data.address.country, taxIds: c.data.tax_ids, editeur: lues && lues.editeur });
}

// (22 déc., TVA) Le pied d'un client CONNU, posé avant sa session : son régime relu (293 B, ou « Autoliquidation » aux deux
// conditions). Jamais bloquant ; Stripe muet ⇒ rien n'est écrit (le pied déjà posé reste).
async function piedDuClient(client) {
  try { const rg = await regimeDuClient(client); if (rg) await stripeApi('POST', `customers/${encodeURIComponent(client)}`, { invoice_settings: { footer: piedFacture(rg) }, tax_exempt: exemptionStripe(rg) }); } catch (_) {}
}
// (22 déc., TVA) Le client Stripe d'un vendeur qui n'en a pas encore dans `abonnements` : celui de SON e-mail portant SA
// métadonnée owner (jamais celui d'un autre compte au même e-mail), sinon un nouveau, pied 293 B (son pays et son n° ne sont
// pas encore connus : la 1re facture d'un nouveau client est toujours en 293 B, ce qui est juste tant que VRM n'a pas de
// n° de TVA intracom). Rend l'id, ou `null` (pas su : l'appelant garde `customer_email`).
async function clientAvecPied(u) {
  if (!u || !u.id || !u.email) return null;
  const email = normEmail(u.email);
  const l = await stripeApi('GET', 'customers', { email, limit: 100 });
  if (!l.ok || !l.data || !Array.isArray(l.data.data)) return null;
  const sien = l.data.data.find((c) => c && !c.deleted && c.metadata && c.metadata.owner === u.id);
  if (sien) { await piedDuClient(sien.id); return sien.id; }
  const c = await stripeApi('POST', 'customers', { email, metadata: { owner: u.id, app: 'vrm' }, invoice_settings: { footer: MENTION_293B }, tax_exempt: 'none' }, `vrm-client-${u.id}`);
  return c.ok && c.data && /^cus_/.test(String(c.data.id || '')) ? c.data.id : null;
}

// (21 déc.) Le prix de RÉFÉRENCE = Tout VRM (lu par `lirePrixPro`, même clé, même règle).
async function lirePrix() { return lirePrixPro(); }
// Un objet « prix » de Stripe (celui de la clé `vrm_mensuel`, ou celui de
// l'article d'un abonnement) → ce qu'on en lit. ⚠️ Sans montant unitaire (prix
// par paliers, à l'usage) : `montant` et `centimes` valent `null` — jamais 0,
// qui s'afficherait « 0,00 € », un chiffre inventé (§7).
const lirePrixStripe = (p) => ({
  montant: Number.isInteger(p.unit_amount) ? p.unit_amount / 100 : null,
  devise: p.currency, intervalle: p.recurring && p.recurring.interval,
  // Les CENTIMES tels que Stripe les donne (un entier) : on compare des
  // entiers, jamais 12.99 à 12.990000001.
  centimes: Number.isInteger(p.unit_amount) ? p.unit_amount : null,
  nIntervalles: p.recurring && p.recurring.interval_count != null ? Number(p.recurring.interval_count) : null,
});

// ⚠️ LE PRIX DE SON ABONNEMENT, PAS CELUI DE L'OFFRE DU MOMENT (revue du
//    11 octobre). Un abonnement Stripe garde le prix auquel il a été souscrit
//    (les CGV : « le prix payé est celui affiché au moment de la souscription ») :
//    quelqu'un abonné à 9,99 € le reste quand la clé `vrm_mensuel` passe à
//    12,99 €. La carte « Abonné · … » disait le prix de l'offre — 12,99 € au-dessus
//    de factures à 9,99 €. On lit donc l'ARTICLE de SON abonnement.
//    `null` = pas su (pas d'abonnement vivant, Stripe muet, abonnement d'un autre
//    client, plusieurs articles) : la carte écrit alors « Abonné » sans montant,
//    jamais un prix deviné.
// SON abonnement chez Stripe (vivant, à SON client) ; `null` = pas su.
// (23 déc.) Une ligne `en_pause` aussi (son abonnement vit chez Stripe : l'écran dit la reprise et le prix qui sera prélevé) ;
// les remises développées (`expand[]=discounts`) : le montant de la reprise, remise à vie comprise (`montantReprise`).
async function abonnementStripeDe(ligne) {
  if (!ligne || !ligne.abonnement_stripe || !ligne.client_stripe || !(abonnementActif(ligne.statut) || ligne.statut === STATUT_EN_PAUSE)) return null;
  const r = await stripeApi('GET', `subscriptions/${encodeURIComponent(ligne.abonnement_stripe)}`, { 'expand[]': 'discounts' });
  if (!r.ok || !r.data || r.data.customer !== ligne.client_stripe) return null;
  return r.data;
}
function prixDeLAbonnement(sub) {
  if (!sub) return null;
  // (13 nov., lot 56 ; retiré le 19 déc.) Un ancien article « comptes Vinted de plus » (`vrm_compte_sup`) ne change
  // pas le prix de l'OFFRE : un abonnement souscrit avant garde sa carte « Abonné · … » juste.
  const articles = (sub.items && Array.isArray(sub.items.data) ? sub.items.data : []).filter((x) => !(x && (x.price || x.plan) && String((x.price || x.plan).lookup_key || '') === 'vrm_compte_sup'));
  if (articles.length !== 1) return null;
  const a = articles[0], p = a && (a.price || a.plan);
  if (!p || (a.quantity != null && a.quantity !== 1)) return null;
  const lu = lirePrixStripe(p);
  return { montant: lu.montant, devise: lu.devise, intervalle: lu.intervalle, nIntervalles: lu.nIntervalles, texte: prixTexte(lu) };
}
// (29 déc., revue abonnement) LE MONTANT QUI SERA PRÉLEVÉ au prochain paiement (`dateIso` : la fin de la période en cours) :
// le prix de son abonnement MOINS ses remises encore valables à cette date (la règle de la reprise, `montantReprise` — coupon de
// lancement à vie compris). Avant : le prix de LISTE (« Abonné · 19,99 € / mois » pour quelqu'un qui paie 13,99 €). Une remise
// illisible (pas développée, autre devise…) ⇒ montant et texte `null` (le rythme gardé) : la carte écrit « Abonné » sans montant, jamais le prix de liste.
export function prixPreleveDe(sub, dateIso) {
  const base = prixDeLAbonnement(sub);
  if (!base) return null;
  const liste = Array.isArray(sub.discounts) ? sub.discounts : (sub.discount ? [sub.discount] : []);
  if (!liste.length) return base;
  // Montant pas su ⇒ AUCUN montant ni texte, mais le RYTHME reste (au mois / à l'année : la rangée « Formule » et « passer à
  // l'année » en dépendent, ils ne disent aucun prix de lui).
  const pasSu = { montant: null, devise: base.devise, intervalle: base.intervalle, nIntervalles: base.nIntervalles, texte: null };
  // Pendant un essai, une remise « once » portera sur le PREMIER paiement (la règle de la reprise la saute) : pas su.
  if (sub.status === 'trialing' && liste.some((d) => { const c = d && typeof d === 'object' && (d.coupon || (d.source && d.source.coupon)); return !c || c.duration === 'once'; })) return pasSu;
  const m = montantReprise(sub, dateIso);
  if (!m || String(m.devise) !== String(base.devise || '').toLowerCase()) return pasSu;
  const lu = { montant: m.centimes / 100, centimes: m.centimes, devise: base.devise, intervalle: base.intervalle, nIntervalles: base.nIntervalles };
  return { montant: lu.montant, devise: lu.devise, intervalle: lu.intervalle, nIntervalles: lu.nIntervalles, texte: prixTexte(lu), ...(m.remise ? { remise: m.remise } : {}) };
}

// ⚠️⚠️ LE PRIX DES CGV, ET CELUI QUE STRIPE FACTURERAIT (11 octobre).
//    Julien : « on va passer à 12,99 par mois ». Les CGV le disent
//    (public/legal/cgv.html) — mais le montant PRÉLEVÉ est celui du prix rangé
//    chez Stripe sous la clé `vrm_mensuel`, un réglage de SON tableau de bord
//    qu'aucun code ne change (et un prix Stripe ne se modifie pas : il se
//    recrée). Tant qu'il ne l'a pas recréé, Stripe facturerait encore 9,99 €
//    à quelqu'un qui vient d'accepter des CGV à 12,99 € — un prix qui n'est
//    pas celui des conditions acceptées.
//    ⇒ Le paiement ne s'ouvre QUE si Stripe dit exactement le prix des CGV :
//    même montant en centimes, en euros, une fois par mois. Sinon il reste
//    FERMÉ, et on le dit (au vendeur : « rien n'a été prélevé » ; au
//    propriétaire : le geste). Un prix illisible chez Stripe n'ouvre rien non
//    plus (`lirePrix` rend null ⇒ refus existant).
//    audit-lancement.cjs exige que cette valeur soit celle écrite dans les CGV
//    (et dans le repli de l'app) : une seule valeur (§11).
// ⚠️⚠️ 20 déc. 2026 (Julien : « 15 € une plateforme au choix, tout, illimité, compta comprise ») : 15,00 € / mois, la valeur
//    d'api/_lib/plan-offres.js (remplace Solo 20,00 € du 19 déc.).
// (21 déc., décision finale) Le prix de RÉFÉRENCE (paiement par défaut, parrainage) : Tout VRM, 20,00 € / mois.
export const PRIX_CGV = { centimes: PRIX_PRO_CENTIMES, devise: 'eur', intervalle: 'month' };
// ⚠️⚠️ (9 nov.) LE PRIX DE PRO : 19,99 € / mois (décision de Julien du 9 nov. ;
//    Solo reste 16,99 €). Écrit ICI, dans les CGV et dans l'app
//    (src/accueil-reglages.js `PRIX_PRO_MOIS`) — audit-plans-solo-pro les compare.
//    Le paiement Pro ne s'ouvre que quand le prix existe CHEZ STRIPE, que son
//    identifiant (ou sa clé de recherche `vrm_pro_mensuel`) est dans
//    `STRIPE_PRIX_PRO` sur Vercel, ET que Stripe dit exactement ce montant. Le
//    montant prélevé est toujours celui de Stripe : s'il diffère, le paiement
//    reste fermé et le propriétaire voit le montant de Stripe (`texteStripe`).
// ⚠️⚠️ 20 déc. 2026 : Toutes les plateformes 20,00 € / mois (api/_lib/plan-offres.js ; 25,00 € le 19 déc.). `STRIPE_PRIX_PRO` devient FACULTATIF : vide, VRM
//    cherche le prix par sa clé de recherche `vrm_pro_mensuel` (comme Solo par `vrm_mensuel`) — Julien n'a qu'à créer le
//    prix chez Stripe. Le paiement Pro s'ouvre dès que Stripe dit exactement 25,00 € par mois ; sinon il reste fermé.
export const PRIX_PRO_CGV = { centimes: PRIX_PRO_CENTIMES, devise: 'eur', intervalle: 'month' };
const prixProCle = () => String(process.env.STRIPE_PRIX_PRO || '').trim() || CLE_PRIX_PRO;
// ⚠️⚠️ (20 déc., Julien : « un plan à 10 balles où ça fait juste l'extension ») L'OFFRE EXTENSION : 10,00 € / mois, clé de
//    recherche `vrm_extension_mensuel`. Même porte que les deux autres : elle ne s'ouvre que si Stripe dit EXACTEMENT ce
//    montant, en euros, une fois par mois, sous cette clé.
export const PRIX_EXTENSION_CGV = { centimes: PRIX_EXTENSION_CENTIMES, devise: 'eur', intervalle: 'month' };
export const prixExtensionConforme = (p) => !!(p
  && p.centimes === PRIX_EXTENSION_CGV.centimes
  && String(p.devise || '').toLowerCase() === PRIX_EXTENSION_CGV.devise
  && p.intervalle === PRIX_EXTENSION_CGV.intervalle
  && (p.nIntervalles == null || p.nIntervalles === 1));
// (22 déc., nouvelle grille) L'OFFRE À 25 € (`illimite`, Vinted ET eBay, puis Leboncoin et Vestiaire) : 25,00 € / mois, clé
// `vrm_illimite_mensuel` (250,00 € / an, `vrm_illimite_annuel`). Même porte : ouverte seulement si Stripe dit EXACTEMENT ça.
export const PRIX_ILLIMITE_CGV = { centimes: PRIX_ILLIMITE_CENTIMES, devise: 'eur', intervalle: 'month' };
export const prixIllimiteConforme = (p) => !!(p && p.centimes === PRIX_ILLIMITE_CGV.centimes && String(p.devise || '').toLowerCase() === PRIX_ILLIMITE_CGV.devise
  && p.intervalle === PRIX_ILLIMITE_CGV.intervalle && (p.nIntervalles == null || p.nIntervalles === 1));
async function lirePrixIllimite() {
  const r = await stripeApi('GET', 'prices', { 'lookup_keys[]': CLE_PRIX_ILLIMITE, active: 'true', limit: 1 });
  const p = r.ok && r.data && Array.isArray(r.data.data) ? r.data.data[0] : null;
  return p && p.id && p.active !== false && p.lookup_key === CLE_PRIX_ILLIMITE ? { id: p.id, lookup_key: p.lookup_key, ...lirePrixStripe(p) } : null;
}
// (1er janv. 2027) CAISSE FERMÉE (`paiementsOuverts`, api/_lib/ouverture-paiements.js) ⇒ raison 'ferme', AVANT tout appel à Stripe.
// `brut` : l'état du prix LUI-MÊME, pour la liste du propriétaire et pour « Garder mon offre » d'un abonné — jamais pour vendre.
async function offreIllimite({ brut = false } = {}) {
  if (!brut && !paiementsOuverts()) return OFFRE_FERMEE;
  if (!stripePret()) return { ouvert: false, raison: 'stripe', texte: null };
  const p = await lirePrixIllimite();
  if (!p) return { ouvert: false, raison: 'sans-prix-stripe', texte: null };
  if (!prixIllimiteConforme(p)) return { ouvert: false, raison: 'prix-different', texte: null, texteStripe: prixTexte(p) };
  return { ouvert: true, raison: null, texte: prixTexte(p), id: p.id };
}
async function lirePrixExtension() {
  const r = await stripeApi('GET', 'prices', { 'lookup_keys[]': CLE_PRIX_EXTENSION, active: 'true', limit: 1 });
  const p = r.ok && r.data && Array.isArray(r.data.data) ? r.data.data[0] : null;
  return p && p.id && p.active !== false && p.lookup_key === CLE_PRIX_EXTENSION ? { id: p.id, lookup_key: p.lookup_key, ...lirePrixStripe(p) } : null;
}
async function offreExtension({ brut = false } = {}) {
  if (!brut && !paiementsOuverts()) return OFFRE_FERMEE;
  if (!stripePret()) return { ouvert: false, raison: 'stripe', texte: null };
  const p = await lirePrixExtension();
  if (!p) return { ouvert: false, raison: 'sans-prix-stripe', texte: null };
  if (!prixExtensionConforme(p)) return { ouvert: false, raison: 'prix-different', texte: null, texteStripe: prixTexte(p) };
  return { ouvert: true, raison: null, texte: prixTexte(p), id: p.id };
}
export const prixProConforme = (p) => !!(PRIX_PRO_CGV && p
  && p.centimes === PRIX_PRO_CGV.centimes
  && String(p.devise || '').toLowerCase() === PRIX_PRO_CGV.devise
  && p.intervalle === PRIX_PRO_CGV.intervalle
  && (p.nIntervalles == null || p.nIntervalles === 1));
// Le prix Pro lu chez Stripe : par identifiant (`price_…`) ou par clé de recherche.
async function lirePrixPro() {
  const cle = prixProCle();
  if (!cle) return null;
  const r = /^price_/.test(cle)
    ? await stripeApi('GET', `prices/${encodeURIComponent(cle)}`)
    : await stripeApi('GET', 'prices', { 'lookup_keys[]': cle, active: 'true', limit: 1 });
  const p = !r.ok || !r.data ? null : (Array.isArray(r.data.data) ? r.data.data[0] : r.data);
  // Par clé de recherche : seulement le prix qui porte EXACTEMENT cette clé (jamais un autre prix rendu par Stripe).
  return p && p.id && p.active !== false && (/^price_/.test(cle) || p.lookup_key === cle) ? { id: p.id, lookup_key: p.lookup_key || null, ...lirePrixStripe(p) } : null;
}
// L'offre Pro, telle que l'app la montre : ouverte (avec son prix) ou fermée,
// avec la RAISON (le geste du propriétaire). Rien n'est appelé chez Stripe si
// le prix n'est pas posé.
async function offrePro({ brut = false } = {}) {
  if (!brut && !paiementsOuverts()) return OFFRE_FERMEE;
  if (!stripePret()) return { ouvert: false, raison: 'stripe', texte: null };
  const p = await lirePrixPro();
  // Sans `STRIPE_PRIX_PRO` : le prix `vrm_toutes_mensuel` pas encore créé ⇒ « sans-prix-stripe » (le geste de Julien) ;
  // avec : l'identifiant posé est introuvable ou archivé ⇒ « prix-illisible ».
  if (!p) return { ouvert: false, raison: String(process.env.STRIPE_PRIX_PRO || '').trim() ? 'prix-illisible' : 'sans-prix-stripe', texte: null };
  if (!prixProConforme(p)) return { ouvert: false, raison: 'prix-different', texte: null, texteStripe: prixTexte(p) };
  return { ouvert: true, raison: null, texte: prixTexte(p), id: p.id };
}
// ── (1er déc., lot formule-annuelle) LES FORMULES ANNUELLES : « 2 MOIS OFFERTS » ────────────────────────────
// Julien (validé le 1er déc.) : Solo et Pro annuels = 10 × le mensuel. La SEULE valeur est celle du mois (PRIX_CGV,
// PRIX_PRO_CGV) multipliée par `MOIS_PAYES_ANNUEL` (api/_lib/plan-regle.js) : 20,00 € ⇒ 200,00 € / an, 25,00 € ⇒
// 250,00 € / an (19 déc.). Chez Stripe : deux prix récurrents ANNUELS, clés de recherche `vrm_solo_annuel` et `vrm_pro_annuel`
// (geste de Julien, aucun secret). L'option annuelle ne s'OUVRE (et ne se MONTRE) que si le prix existe, est actif et
// dit exactement ce montant, en euros, une fois par an ; sinon elle reste cachée — jamais un bouton mort.
export const PRIX_PRO_ANNUEL_CGV = { centimes: PRIX_ANNUEL_CENTIMES.pro, devise: 'eur', intervalle: 'year' };   // (22 déc., 19 h 45) 199,99 €
export const PRIX_EXTENSION_ANNUEL_CGV = { centimes: PRIX_ANNUEL_CENTIMES.extension, devise: 'eur', intervalle: 'year' };   // 99,99 €
export const PRIX_ILLIMITE_ANNUEL_CGV = { centimes: PRIX_ANNUEL_CENTIMES.illimite, devise: 'eur', intervalle: 'year' };   // 249,99 €
// (21 déc.) plus de 15 € (ni 150 € / an). (22 déc., grille) + 25 € (250 € / an).
const CGV_ANNUEL = { pro: PRIX_PRO_ANNUEL_CGV, extension: PRIX_EXTENSION_ANNUEL_CGV, illimite: PRIX_ILLIMITE_ANNUEL_CGV };
const CLE_ANNUEL = { pro: CLE_PRIX_PRO_ANNUEL, extension: CLE_PRIX_EXTENSION_ANNUEL, illimite: CLE_PRIX_ILLIMITE_ANNUEL };
export const prixAnnuelConforme = (p, plan) => { const c = CGV_ANNUEL[plan]; return !!(c && p
  && p.centimes === c.centimes
  && String(p.devise || '').toLowerCase() === c.devise
  && p.intervalle === c.intervalle
  && (p.nIntervalles == null || p.nIntervalles === 1)); };
async function lirePrixAnnuel(plan) {
  const cle = CLE_ANNUEL[plan];
  if (!cle) return null;
  const r = await stripeApi('GET', 'prices', { 'lookup_keys[]': cle, active: 'true', limit: 1 });
  const p = r.ok && r.data && Array.isArray(r.data.data) ? r.data.data[0] : null;
  return p && p.id && p.active !== false && p.lookup_key === cle ? { id: p.id, lookup_key: p.lookup_key, ...lirePrixStripe(p) } : null;
}
// L'offre annuelle d'un plan : { ouvert, texte, id, raison, texteStripe } — fermée sans Stripe, sans prix, ou prix ≠ 10 × mois.
async function offreAnnuelle(plan, { brut = false } = {}) {
  if (!brut && !paiementsOuverts()) return OFFRE_FERMEE;
  if (!stripePret()) return { ouvert: false, raison: 'stripe', texte: null };
  const p = await lirePrixAnnuel(plan);
  if (!p) return { ouvert: false, raison: 'sans-prix-stripe', texte: null };
  if (!prixAnnuelConforme(p, plan)) return { ouvert: false, raison: 'prix-different', texte: null, texteStripe: prixTexte(p) };
  return { ouvert: true, raison: null, texte: prixTexte(p), id: p.id, centimes: p.centimes, devise: p.devise };
}
// Les options de la règle : quel prix est Pro, quelle clé est Solo.
const optsPlan = () => ({ prixPro: prixProCle(), cleSolo: CLE_PRIX_SOLO });   // `cleSolo` : reconnaître un ANCIEN abonnement à 15 €
export const prixConforme = (p) => !!(p
  && p.centimes === PRIX_CGV.centimes
  && String(p.devise || '').toLowerCase() === PRIX_CGV.devise
  && p.intervalle === PRIX_CGV.intervalle
  && (p.nIntervalles == null || p.nIntervalles === 1));
// ⚠️ LE TEXTE D'UN PRIX STRIPE, ÉCRIT ICI UNE FOIS (revue du 11 octobre).
//    L'alerte du propriétaire (« le prix réglé chez Stripe n'est pas celui des
//    CGV ») sert à guider SON geste dans Stripe — c'est justement quand il se
//    trompe de devise ou de récurrence qu'elle doit le montrer. L'app
//    reformatait le prix de son côté en ignorant la devise et le rythme : elle
//    affirmait « 12,99 € / mois n'est pas 12,99 € / mois » pour un prix en
//    dollars, tous les 3 mois ou par semaine, et « 0,00 € » pour un prix sans
//    montant fixe. Le serveur rend désormais le texte (`texte`), et l'app
//    l'affiche tel quel : tout ce qui rend un prix non conforme (montant,
//    devise, rythme) se voit dans ce texte. `prixTexte(PRIX_CGV)` vaut
//    exactement le texte des CGV de l'app (« 12,99 € / mois ») — audit-abonnement
//    le vérifie, et vérifie qu'un prix non conforme ne s'écrit JAMAIS pareil.
// Les devises sans centimes chez Stripe : le montant y est déjà en unités.
const SANS_DECIMALES = new Set(['bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf']);
const montantTexte = (centimes, devise) => {
  const d = String(devise || '').toLowerCase();
  const n = SANS_DECIMALES.has(d) ? String(centimes) : (centimes / 100).toFixed(2).replace('.', ',');
  return d === 'eur' ? `${n} €` : `${n} ${d ? d.toUpperCase() : '(devise inconnue)'}`;
};
const eurosLisibles = (c) => montantTexte(c, 'eur');
const UNITES = { day: ['jour', 'jours'], week: ['semaine', 'semaines'], month: ['mois', 'mois'], year: ['an', 'ans'] };
export const prixTexte = (p) => {
  const c = p && p.centimes, iv = p && p.intervalle ? String(p.intervalle) : '';
  const n = p && Number.isInteger(p.nIntervalles) && p.nIntervalles > 1 ? p.nIntervalles : 1;
  const u = iv && Object.prototype.hasOwnProperty.call(UNITES, iv) ? UNITES[iv] : null;
  // Le rythme, en mots : « par mois », « tous les 3 mois », « en une fois ».
  const rythme = !iv ? 'en une fois (pas un abonnement)'
    : !u ? (n > 1 ? `tous les ${n} « ${iv} »` : `par « ${iv} »`)
    : n > 1 ? `tous les ${n} ${u[1]}` : `par ${u[0]}`;
  // Sans montant unitaire : on le DIT, jamais « 0,00 € » ni « ? € ».
  if (!Number.isInteger(c)) return `sans montant fixe, ${rythme}`;
  // « 12,99 € / mois » : la forme des CGV, pour un rythme simple.
  return u && n === 1 ? `${montantTexte(c, p.devise)} / ${u[0]}` : `${montantTexte(c, p.devise)} ${rythme}`;
};

// ── Corps BRUT (la signature Stripe porte sur l'octet près) ─────────────────
async function corpsBrut(req) {
  // ⚠️ On lit le FLUX d'abord : toucher `req.body` sur Vercel déclenche son
  //    analyse JSON, et un JSON re-sérialisé ne correspond plus à la signature.
  const morceaux = [];
  try { for await (const c of req) morceaux.push(Buffer.isBuffer(c) ? c : Buffer.from(c)); } catch (_) {}
  if (morceaux.length) return Buffer.concat(morceaux);
  const b = req.rawBody || req.body;
  if (Buffer.isBuffer(b)) return b;
  if (typeof b === 'string') return Buffer.from(b, 'utf8');
  return null;   // déjà analysé en objet : impossible de vérifier, on refuse
}

// (11 nov., robustesse) L'ÉVÉNEMENT D'UN AUTRE ABONNEMENT QUE CELUI DE LA LIGNE.
// Un vendeur qui a eu deux abonnements (un premier essai `incomplete_expired`,
// puis le bon) : un événement tardif du PREMIER écrasait la ligne du second et
// coupait l'accès. Il ne remplace la ligne que s'il est VIVANT (un nouvel
// abonnement qui prend la suite) ou si celui de la ligne est déjà terminé.
// Fonction PURE (scripts/audit-robustesse-serveur.cjs).
// (23 déc.) `en_pause` (une pause VRM, Stripe dit `active`) : l'abonnement de la ligne VIT — un événement tardif d'un
// ancien abonnement ne doit pas l'écraser.
const STATUTS_VIVANTS = ['active', 'trialing', 'past_due', STATUT_EN_PAUSE];
export function evenementDUnAncienAbonnement(avant, ligne) {
  const idAvant = avant && avant.abonnement_stripe, idNouveau = ligne && ligne.abonnement_stripe;
  if (!idAvant || !idNouveau || idAvant === idNouveau) return false;
  if (STATUTS_VIVANTS.includes(String(ligne.statut || ''))) return false;
  return STATUTS_VIVANTS.includes(String(avant.statut || ''));
}

// ── Écrire le statut (clé de service — elle seule écrit cette table) ────────
// ⚠️ (11 nov., H18 de la revue serveur) COMPARER-ET-ÉCHANGER. Avant : lire
//    `evenement_ts`, décider, puis un upsert sans condition — deux webhooks
//    simultanés lisaient la même ligne et le plus ANCIEN pouvait écrire en
//    dernier. Désormais l'écriture ne passe que si la ligne porte ENCORE ce qui a
//    été lu (`evenement_ts` et `maj`, que chaque écriture change) ; devancé ⇒ on
//    relit et on redécide (l'événement plus récent de l'autre gagne alors).
//    Ligne absente ⇒ une INSERTION simple : créée entre-temps ⇒ 409 (23505) ⇒ relu.
//    Aucune migration : PATCH filtré de PostgREST.
export const conditionStatut = (avant) => `evenement_ts=eq.${encodeURIComponent(String(avant.evenement_ts))}&${avant.maj == null ? 'maj=is.null' : `maj=eq.${encodeURIComponent(String(avant.maj))}`}`;
// (7 déc., lot serveur) `provisoire` : l'écriture d'une ROUTE (Résilier, Reprendre) depuis la réponse de Stripe.
//    Elle ne prend PAS l'heure du serveur comme heure d'événement : l'événement Stripe de ce même geste est créé
//    AVANT la réponse (S), la route écrivait S+1, et le webhook de S était « plus-ancien » ⇒ l'e-mail de
//    résiliation (sa seule voie d'envoi, art. L215-1-1) ne partait jamais. La ligne garde l'`evenement_ts` déjà
//    rangé : le webhook de S passe ensuite (`ignore` absent) et envoie la confirmation.
// (26 déc., acces-matrice) `relire` : deux événements de la MÊME SECONDE (Stripe date à la seconde) qui se contredisent sur le
//    statut — « incomplete » puis « active » à la souscription — arrivent dans n'importe quel ordre : aucun des deux ne fait
//    foi, on range l'état RELU chez Stripe. Pas relu ⇒ rien d'écrit, `ok: false` (Stripe rejoue).
export async function ecrireStatut(owner, ligne, evenementTs, { essais = 5, provisoire = false, relire = null } = {}) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return { ok: false, code: 'sans-cle' };
  const h = { ...sbCle(SERVICE), 'Content-Type': 'application/json' };
  for (let n = 0; n < essais; n++) {
    // Les webhooks arrivent dans le désordre : un événement plus ANCIEN que celui
    // déjà appliqué n'écrase rien (sinon un vieux « incomplete » effacerait un
    // « active » arrivé avant lui).
    let avant = null;
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?owner=eq.${encodeURIComponent(owner)}&select=evenement_ts,impaye_depuis,abonnement_stripe,statut,maj`, { headers: h, signal: AbortSignal.timeout(8000) });
      if (!r.ok) return { ok: false, code: 'lecture' };
      const j = await r.json();
      if (!Array.isArray(j)) return { ok: false, code: 'lecture' };
      avant = j[0] || null;
      if (avant && !provisoire && Number(avant.evenement_ts) > evenementTs) return { ok: true, ignore: 'plus-ancien' };
      if (evenementDUnAncienAbonnement(avant, ligne)) return { ok: true, ignore: 'ancien-abonnement' };
    } catch (_) { return { ok: false, code: 'lecture' }; }
    if (avant && !provisoire && typeof relire === 'function' && Number(avant.evenement_ts) === evenementTs
      && avant.abonnement_stripe && avant.abonnement_stripe === ligne.abonnement_stripe && String(avant.statut || '') !== String(ligne.statut || '')) {
      const fraiche = await relire().catch(() => null);
      if (!fraiche) return { ok: false, code: 'meme-seconde' };
      ligne = fraiche; relire = null;
    }
    // Depuis quand le prélèvement échoue : la base laisse 14 jours (Stripe
    // réessaie pendant ce temps), puis coupe. On garde la PREMIÈRE date d'échec —
    // chaque nouvel essai raté de Stripe ne doit pas relancer les 14 jours — et on
    // l'efface dès que le statut n'est plus « impayé ».
    const impaye_depuis = ligne.statut === 'past_due'
      ? ((avant && avant.impaye_depuis) || new Date((evenementTs || Math.floor(Date.now() / 1000)) * 1000).toISOString())
      : null;
    let r;
    try {
      // Rend la réponse ; `rangee` : vrai si la base a écrit, faux si devancé.
      const ecrire = async (l) => {
        const corps = { ...l, impaye_depuis, evenement_ts: provisoire ? (avant ? avant.evenement_ts : 0) : evenementTs, maj: new Date().toISOString() };
        if (avant) {
          const w = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?owner=eq.${encodeURIComponent(owner)}&${conditionStatut(avant)}&select=owner`, {
            method: 'PATCH', headers: { ...h, Prefer: 'return=representation' }, body: JSON.stringify(corps),
          });
          if (!w.ok) return { w, rangee: false };
          const out = await w.json().catch(() => null);
          return { w, rangee: Array.isArray(out) && out.length >= 1, devance: Array.isArray(out) && out.length === 0, illisible: !Array.isArray(out) };
        }
        const w = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements`, {
          method: 'POST', headers: { ...h, Prefer: 'return=minimal' }, body: JSON.stringify([{ owner, ...corps }]),
        });
        return { w, rangee: w.ok };
      };
      let e = await ecrire(ligne);
      if (e.rangee) return { ok: true };
      if (e.devance) continue;
      if (e.illisible) return { ok: false, code: 'ecriture-illisible' };
      r = e.w;
      let t = await r.text().catch(() => '');
      // (9 nov., Solo par plateforme) Migration 030 pas passée : la colonne
      // `comptes_vendeurs` n'existe pas. Le statut, le plan et le compte Vinted
      // passent sans elle (les autres plateformes : « pas su » côté serveur).
      if (/comptes_vendeurs/.test(t) && 'comptes_vendeurs' in ligne) {
        const { comptes_vendeurs: _cv, ...sans030 } = ligne;
        ligne = sans030;
        e = await ecrire(ligne);
        if (e.rangee) return { ok: true, sans030: true };
        if (e.devance) continue;
        if (e.illisible) return { ok: false, code: 'ecriture-illisible' };
        r = e.w; t = await r.text().catch(() => '');
      }
      // (9 nov.) Migration 028 pas passée : les colonnes `plan`/`compte_vendeur`
      // n'existent pas. Le STATUT compte plus que le plan : on le range sans elles
      // (le plan reste lu en direct chez Stripe par l'app ; « pas su » côté serveur).
      // (20 déc.) Migration 063 pas passée : `plan = 'extension'` refusé par la contrainte (23514). Le STATUT passe, le plan
      // vide (« pas su » ⇒ rien n'est bridé : il a payé ; l'app lit le plan en direct chez Stripe).
      if (/23514|abonnements_plan_valide/.test(t) && ligne.plan === PLAN_EXTENSION) {
        ligne = { ...ligne, plan: null };
        e = await ecrire(ligne);
        if (e.rangee) return { ok: true, sans063: true };
        if (e.devance) continue;
        if (e.illisible) return { ok: false, code: 'ecriture-illisible' };
        r = e.w; t = await r.text().catch(() => '');
      }
      if (/PGRST204|42703|'plan'|compte_vendeur/.test(t) && ('plan' in ligne || 'compte_vendeur' in ligne)) {
        const { plan: _p, compte_vendeur: _c, comptes_vendeurs: _cv2, ...sans } = ligne;
        e = await ecrire(sans);
        if (e.rangee) return { ok: true, sansPlan: true };
        if (e.devance) continue;
        if (e.illisible) return { ok: false, code: 'ecriture-illisible' };
        r = e.w; t = await r.text().catch(() => '');
      }
      // 23503 : ce vendeur n'existe pas (compte VRM supprimé) — réessayer n'y
      // changera rien, on l'acquitte et on le dit dans les journaux.
      if (/23503/.test(t)) return { ok: true, ignore: 'vendeur-inconnu' };
      // 23505 : la ligne a été créée entre la lecture et l'insertion ⇒ relire.
      if (r.status === 409 && /23505/.test(t)) continue;
      return { ok: false, code: 'ecriture-' + r.status };
    } catch (_) { return { ok: false, code: 'ecriture' }; }
  }
  return { ok: false, code: 'concurrence' };
}

// Le propriétaire VRM d'un abonnement Stripe : posé par NOUS dans `metadata`
// au moment du paiement (depuis une session vérifiée) — jamais deviné. En repli,
// la ligne qui porte déjà ce client Stripe.
// ⚠️ (11 nov., robustesse) TROIS ÉTATS : l'owner · '' (personne, constaté) ·
//    `undefined` (PAS SU : lecture ratée, clé de service absente). Avant, une
//    panne rendait '' et le webhook répondait 200 « sans propriétaire » : Stripe
//    ne rejouait plus, le statut n'était jamais écrit et le crédit de parrainage
//    perdu. Pas su ⇒ 503, Stripe rejoue.
async function proprietaireDe(sub, client) {
  const m = sub && sub.metadata && sub.metadata.owner;
  if (m && /^[0-9a-f-]{36}$/i.test(m)) return m;
  if (!client) return '';
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?client_stripe=eq.${encodeURIComponent(client)}&select=owner&limit=1`, { headers: sbCle(SERVICE), signal: AbortSignal.timeout(8000) });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].owner) || '';
  } catch (_) { return undefined; }
}

// (7 déc., lot serveur) LE PROPRIÉTAIRE D'UNE FACTURE. La ligne `abonnements` (client Stripe → owner) d'abord ;
// si elle n'existe pas ENCORE (le 1er `invoice.paid` arrive souvent avant `customer.subscription.created`, Stripe
// ne garantit aucun ordre), le propriétaire que VRM a lui-même posé dans `subscription_data.metadata.owner` au
// paiement et que Stripe recopie sur la facture (`parent.subscription_details.metadata`, ou
// `subscription_details.metadata` selon la version de l'API) — la même source que `proprietaireDe(sub)` pour un
// événement d'abonnement. Avant, ce cas répondait 200 « sans-propriétaire » : Stripe ne rejouait jamais, la
// commission partenaire, les 20 % du parrain et le reçu de la 1re facture étaient perdus.
export const metadonneesFacture = (obj) => {
  const p = obj && obj.parent && obj.parent.subscription_details && obj.parent.subscription_details.metadata;
  if (p && typeof p === 'object') return p;
  const s = obj && obj.subscription_details && obj.subscription_details.metadata;
  return s && typeof s === 'object' ? s : null;
};
async function proprietaireFacture(obj, client) {
  const owner = await proprietaireDe(null, client);
  if (owner !== '') return owner;
  const meta = metadonneesFacture(obj);
  return meta ? proprietaireDe({ metadata: meta }, '') : '';
}

// ── Essai gratuit : UNE seule fois par e-mail ET par compte Vinted ──────────
// Un registre de « clés consommées » — une ligne par e-mail et une par id de
// compte Vinted — lu et écrit par la SEULE clé de service (RLS ferme la table
// aux vendeurs : on ne doit pas pouvoir savoir qui a déjà essayé).
// `supabase/migrations/022-essais-gratuits.sql`. Tant que la table n'existe pas
// (migration non passée), la lecture échoue ⇒ `null` ⇒ AUCUN essai accordé : on
// n'offre pas un cadeau qu'on ne peut pas borner. L'essai s'active le jour où
// Julien passe la migration — jamais un faux « gratuit » entre-temps.
const normEmail = (e) => String(e || '').trim().toLowerCase();
const clesEssai = (email, ids) => (normEmail(email) ? ['email:' + normEmail(email)] : [])
  .concat((ids || []).map((v) => 'vinted:' + String(v)));
const enListe = (vals) => vals.map((v) => '%22' + encodeURIComponent(String(v)) + '%22').join(',');

// (11 nov., M51) Trois états : la liste lue · `null` = pas su (lecture ratée).
// `[]` sur une panne accordait l'essai sur le seul e-mail : un compte Vinted
// déjà essayé l'obtenait à nouveau. Pas su ⇒ `essaiDejaUtilise` rend `null` ⇒ pas d'essai.
async function lireVintedIds(owner) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE || !owner) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/vinted_accounts?owner=eq.${encodeURIComponent(owner)}&select=vinted_user_id`, { headers: sbCle(SERVICE) });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j.map((x) => x && x.vinted_user_id).filter(Boolean).map(String) : null;
  } catch (_) { return null; }
}

// true = un essai a DÉJÀ été consommé (par cet e-mail OU un de ces comptes
// Vinted) · false = aucun (éligible) · null = pas su (lecture impossible : on
// n'accorde alors AUCUN essai).
async function essaiDejaUtilise(email, ids) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return null;
  if (ids === null) return null;   // (11 nov., M51) comptes Vinted pas sus ⇒ pas su
  const cles = clesEssai(email, ids);
  if (!cles.length) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/essais_gratuits?cle=in.(${enListe(cles)})&select=cle&limit=1`, { headers: sbCle(SERVICE) });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    return j.length > 0;
  } catch (_) { return null; }
}

// Marque l'essai comme consommé (idempotent : la clé est la clé primaire).
async function enregistrerEssai(owner, email, ids, subId) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return false;
  const cles = clesEssai(email, ids);
  if (!cles.length) return true;   // rien à marquer (aucune clé) : ce n’est pas un échec
  const lignes = cles.map((cle) => ({ cle, owner: owner || null, abonnement_stripe: subId || null, cree: new Date().toISOString() }));
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/essais_gratuits?on_conflict=cle`, {
      method: 'POST',
      headers: { ...sbCle(SERVICE), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(lignes),
    });
    return r.ok;
  } catch (_) { return false; }
}

// ── 1 compte Vinted = 1 compte VRM (index unique global sur vinted_user_id).
// L'app demande, pour le compte Vinted ouvert dans le Chrome du vendeur : est-il
// DÉJÀ pris par un AUTRE compte VRM ? Réponse = un simple oui/non, JAMAIS qui le
// possède (aucun e-mail, aucun identifiant de propriétaire ne sort). Session
// obligatoire. « Pas su » (pas de clé de service, lecture ratée) ⇒ `pris:false` :
// on n'invente pas de fausse alerte — la base bloque de toute façon la capture
// en double, c'est seulement le message qui manquerait.
async function vintedPris(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  // (17 déc., securite-serveur, S3-7) un frein par vendeur (20/h) : la réponse oui/non ne doit pas servir à sonder en série.
  { const d = prendreDebit('vinted-pris', u.id); if (!d.ok) return refuserTropVite(res, d); }
  const id = String((req.query && req.query.id) || '').trim();
  if (!/^[0-9]{1,20}$/.test(id)) return repondre(res, 400, { ok: false, raison: 'id' });
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  // (11 nov., M52) « pas su » n'est pas « libre » : une lecture ratée répond 503
  // (`pris:null`) ; l'app ne dit alors rien, et la base bloque de toute façon.
  const pasSu = () => repondre(res, 503, { ok: false, pris: null, raison: 'pas-su' });
  if (!SERVICE) return pasSu();
  // ⚠️ (29 déc., revue sécurité v18 — oracle) La route ne lit PLUS `vinted_accounts` : elle répondait « relié ailleurs »
  // pour N'IMPORTE QUEL identifiant Vinted (public sur chaque profil), donc à quiconque voulait savoir qui est client de
  // VRM (plusieurs comptes gratuits contournaient le frein). Elle ne dit plus que ce que la PREUVE a établi pour CE
  // vendeur : le refus que `vinted-connect` a noté chez lui quand SON extension a présenté le jeton de ce compte Vinted
  // (`vrm_vinted_litige_{id}`, sa ligne). Rien sur les autres vendeurs ne se lit ici, ni ne se déduit.
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${encodeURIComponent(u.id)}&id=eq.vrm_vinted_litige_${id}&select=id`, { headers: sbCle(SERVICE) });
    if (!r.ok) return pasSu();
    const j = await r.json();
    if (!Array.isArray(j)) return pasSu();
    return repondre(res, 200, { ok: true, pris: j.length > 0 });
  } catch (_) { return pasSu(); }
}

// (19 déc., offres 20/25) La plateforme Solo, telle que l'app la lit : { id, le, prochainChangement } ou null.
const plateformeApp = (lu) => (lu && lu.plateforme ? { id: lu.plateforme, le: lu.plateformeLe, prochainChangement: prochainChangement(lu.plateformeLe) } : null);
const ligneDeLAbonnement = (sub, livemode, maintenant = Date.now()) => ({
  // (9 nov.) Le plan et le compte vendeur, lus du PRIX et des métadonnées que
  // NOUS avons posées (route `compte-vendeur`) — jamais d'un champ du navigateur.
  // Colonnes de la migration 028 : sans elle, l'écriture se refait sans ces deux.
  plan: planDeLAbonnement(sub, optsPlan()).plan,
  // (19 déc.) Plus de « compte vendeur » : Solo = une plateforme, tous ses comptes.
  compte_vendeur: null,
  // (9 nov., Solo par plateforme) Le compte vendeur de Leboncoin, eBay, Vestiaire
  // (migration 030, `jsonb`) : { leboncoin: id, ebay: ref, vestiaire: id }, seulement
  // les plateformes CHOISIES. Sans la 030 : l'écriture se refait sans cette colonne.
  // (19 déc., offres 20/25) La PLATEFORME Solo, dans la même colonne jsonb (030) : { plateforme } — lue par
  // `regleDuVendeur` (api/_lib/plan-vendeur.js) pour les notifications, bilans et widget.
  // (22 déc., TVA) `refus` : l'abonnement annulé et remboursé parce que le client est un particulier d'un pays pas encore
  // ouvert (métadonnée posée par NOTRE webhook) ; l'app le dit au retour de Stripe.
  // (23 déc., pause) La PAUSE VRM prévue ou en cours ({ debut, reprise, prelevement, mois }, api/_lib/pause-regle.js), tant
  // que sa reprise n'est pas passée : l'app dit les dates, le passage du matin sait quelles lignes relire.
  comptes_vendeurs: (() => { const pl = planDeLAbonnement(sub, optsPlan()).plateforme; const rf = sub.metadata && sub.metadata.vrm_refus === MOTIF_REFUS_PAYS;
    const pz = pauseDe(sub); const pzOk = pz && Date.parse(pz.reprise) > maintenant;
    return { ...(pl ? { plateforme: pl } : {}), ...(rf ? { refus: MOTIF_REFUS_PAYS } : {}), ...(pzOk ? { pause: pz } : {}) }; })(),
  // (23 déc.) `en_pause` pendant la fenêtre d'une pause VRM (Stripe dit `active`) : la base n'ouvre pas l'accès (006), la
  // règle serveur le traite comme « pas abonné ». Hors fenêtre : le statut de Stripe, tel quel.
  statut: statutVrm(sub, maintenant),
  client_stripe: typeof sub.customer === 'string' ? sub.customer : (sub.customer && sub.customer.id) || null,
  abonnement_stripe: sub.id || null,
  fin_periode: finPeriode(sub),
  annule_fin_periode: !!(sub.cancel_at_period_end || sub.cancel_at),
  mode_test: !livemode,
});


// (1er déc., lot mails-cycle) Les e-mails du cycle d'abonnement partent APRÈS que le webhook a rangé ce qu'il doit
// ranger, bornés à 20 s, et ne changent JAMAIS la réponse à Stripe (un e-mail raté ne fait pas rejouer ; un rejeu ne
// double rien : chaque e-mail a sa clé dans le registre `cycle_mails`).
async function mailCycleBorne(f) {
  try { return await Promise.race([f(), new Promise((ok) => setTimeout(() => ok(null), 20000))]); } catch (_) { return null; }
}
// (15 nov.) Les événements qui annulent une commission partenaire (à cocher chez Stripe). (18 déc.) Leur liste vit dans
// api/_lib/ouverture-paiements.js avec TOUS les événements à cocher (EVENEMENTS_WEBHOOK) : une seule source.
export { EVENEMENTS_ANNULATION };
// (22 déc., TVA) Rembourse la première facture d'une session refusée : ses paiements lus chez Stripe (`invoice_payments`,
// version d'API 2026), un remboursement par intention de paiement, clé d'idempotence par intention. Rien de payé ⇒ ok.
export async function rembourserPremiereFacture(session, api = stripeApi) {
  const inv = typeof session.invoice === 'string' ? session.invoice : (session.invoice && session.invoice.id) || '';
  if (!inv) return { ok: Number(session.amount_total || 0) === 0 };
  const p = await api('GET', 'invoice_payments', { invoice: inv });
  if (!p.ok || !p.data || !Array.isArray(p.data.data)) return { ok: false };
  for (const x of p.data.data) {
    const pi = x && x.payment && (typeof x.payment.payment_intent === 'string' ? x.payment.payment_intent : (x.payment.payment_intent && x.payment.payment_intent.id));
    if (!pi || (x.status && x.status !== 'paid')) continue;
    const r = await api('POST', 'refunds', { payment_intent: pi, metadata: { vrm_motif: MOTIF_REFUS_PAYS } }, `vrm-refus-rembourse-${pi}`);
    if (!r.ok && !(r.data && r.data.error && r.data.error.code === 'charge_already_refunded')) return { ok: false };
  }
  return { ok: true };
}

// (24 déc., claude/retractation-24dec) LA PREUVE DU CONSENTEMENT AU PAIEMENT, lue de la session `checkout.session.completed`
// (jamais du navigateur) : la case de Stripe cochée (`consent.terms_of_service` = 'accepted'), la date (celle que le serveur a
// posée en métadonnée à l'ouverture, sinon la création de la session), la version des CGV, la langue et l'identifiant du
// texte de la case. Pure (testée par scripts/audit-retractation.cjs). Une session sans case acceptée ⇒ `case: 'absente'`,
// jamais « acceptée » devinée.
export function preuveConsentement(session) {
  const o = session && typeof session === 'object' ? session : {};
  const m = o.metadata && typeof o.metadata === 'object' ? o.metadata : {};
  const iso = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? v : null);
  const cree = Number(o.created) > 0 ? new Date(Number(o.created) * 1000).toISOString() : null;
  const c = o.consent && typeof o.consent === 'object' ? o.consent.terms_of_service : null;
  return {
    session: typeof o.id === 'string' ? o.id.slice(0, 80) : null,
    case: c === 'accepted' ? 'acceptee' : 'absente',
    texte: typeof m.cgv_case === 'string' ? m.cgv_case.slice(0, 40) : null,
    cgv_version: typeof m.cgv_version === 'string' ? m.cgv_version.slice(0, 40) : null,
    langue: ['fr', 'en', 'es', 'it', 'de'].includes(m.cgv_langue) ? m.cgv_langue : (['fr', 'en', 'es', 'it', 'de'].includes(o.locale) ? o.locale : null),
    le: iso(m.cgv_acceptees_le) || cree,
    acces_immediat_le: iso(m.acces_immediat_demande_le),
    // (27 déc.) SON acceptation du risque lié aux plateformes (case à part, api/_lib/risques.js) ; absente ⇒ null, jamais devinée.
    risques: preuveRisques(m),
    paye_le: cree,
  };
}
// Rangée sur SA ligne d'abonnement (colonne `consentement_paiement`, migration 079 — à appliquer par Julien). Tant que la
// colonne manque, PostgREST refuse : on le journalise et on n'empêche RIEN (la preuve fait foi chez Stripe : métadonnées
// de l'abonnement et `consent` de la session, que le client ne peut pas modifier). Rend true · false.
async function rangerPreuveConsentement(owner, preuve) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE || !owner || !preuve) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?owner=eq.${encodeURIComponent(owner)}`, { method: 'PATCH', headers: { ...sbCle(SERVICE), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ consentement_paiement: preuve }), signal: AbortSignal.timeout(8000) });
    if (!r.ok) { console.warn('[stripe] preuve du consentement non rangée en base (HTTP', r.status, ') — migration 079 appliquée ? La preuve reste chez Stripe.'); return false; }
    return true;
  } catch (_) { console.warn('[stripe] preuve du consentement non rangée en base (réseau) — elle reste chez Stripe.'); return false; }
}

// (27 déc.) Une lecture de service (`undefined` = pas su) et l'écriture d'UNE ligne `app_data` d'un vendeur (true · false).
async function lireServiceJson(chemin) {
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S) return undefined;
  try { const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: sbCle(S), signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : undefined; } catch (_) { return undefined; }
}
async function ecrireLigneVendeur(owner, id, data) {
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S || !owner) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ owner, id, data, updated_at: new Date().toISOString() }]), signal: AbortSignal.timeout(8000) });
    return r.ok;
  } catch (_) { return false; }
}
async function webhook(req, res) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
  if (!secret) return repondre(res, 503, { erreur: 'webhook non configuré' });
  const brut = await corpsBrut(req);
  const entete = (req.headers && (req.headers['stripe-signature'] || req.headers['Stripe-Signature'])) || '';
  if (!brut || !signatureValide(brut, entete, secret)) return repondre(res, 400, { erreur: 'signature invalide' });
  let ev;
  try { ev = JSON.parse(brut.toString('utf8')); } catch (_) { return repondre(res, 400, { erreur: 'corps illisible' }); }
  const type = String(ev.type || ''), obj = (ev.data && ev.data.object) || {}, ts = Number(ev.created) || 0;

  let sub = null;
  if (type.startsWith('customer.subscription.')) sub = obj;
  else if (type === 'checkout.session.completed' && obj.mode === 'subscription' && obj.subscription) {
    // La session porte l'identifiant ; l'état complet vient de Stripe.
    const subId = typeof obj.subscription === 'string' ? obj.subscription : obj.subscription.id;
    const r = await stripeApi('GET', `subscriptions/${encodeURIComponent(subId)}`);
    if (!r.ok) return repondre(res, 503, { erreur: 'abonnement illisible chez Stripe', reessayer: true });
    sub = r.data;
    // Le propriétaire de la session (client_reference_id) fait foi s'il manque.
    if (!(sub.metadata && sub.metadata.owner) && obj.client_reference_id) sub.metadata = { ...(sub.metadata || {}), owner: obj.client_reference_id };
    // (22 déc., TVA) UN PARTICULIER D'UN PAYS PAS ENCORE OUVERT (Royaume-Uni sans n° de TVA britannique) : l'abonnement est
    // marqué, annulé et sa première facture remboursée. Chaque appel a SA clé d'idempotence (un rejeu ne double rien) ;
    // un appel raté ⇒ 503, Stripe rejoue. Le statut « annulé » est ensuite rangé comme d'habitude (plus bas).
    const dp = decisionPays(clientDeSession(obj));
    if (!dp.ok && sub.status !== 'canceled') {
      const m = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { metadata: { vrm_refus: MOTIF_REFUS_PAYS, vrm_refus_pays: dp.pays } }, `vrm-refus-meta-${sub.id}`);
      if (!m.ok) return repondre(res, 503, { erreur: 'refus pays non posé', reessayer: true });
      const rb = await rembourserPremiereFacture(obj);
      if (!rb.ok) return repondre(res, 503, { erreur: 'remboursement non fait', reessayer: true });
      const d = await stripeApi('DELETE', `subscriptions/${encodeURIComponent(sub.id)}`, null, `vrm-refus-annule-${sub.id}`);
      if (!d.ok && !(d.data && d.data.status === 'canceled')) return repondre(res, 503, { erreur: 'annulation non faite', reessayer: true });
      console.warn('[stripe] particulier', dp.pays, ': abonnement annulé et remboursé', String(sub.id).slice(0, 40));
      sub = { ...(d.data && d.data.id ? d.data : sub), status: 'canceled', metadata: { ...(sub.metadata || {}), ...((d.data && d.data.metadata) || {}), vrm_refus: MOTIF_REFUS_PAYS } };
    } else if (dp.ok) {
      // Le pied de ses factures suivantes (293 B, ou « Autoliquidation » aux deux conditions). Jamais bloquant.
      const client = typeof sub.customer === 'string' ? sub.customer : (sub.customer && sub.customer.id) || '';
      try { const rg = await regimeDuClient(client); if (rg) await stripeApi('POST', `customers/${encodeURIComponent(client)}`, { invoice_settings: { footer: piedFacture(rg) }, tax_exempt: exemptionStripe(rg) }); } catch (_) {}
    }
  } else if (type === 'invoice.paid') {
    // (8 nov.) LE PARRAINAGE : le premier paiement réel du filleul offre un
    // mois à chacun (api/_lib/parrainage.js). Le vendeur vient de NOTRE table
    // (client Stripe → owner), jamais d'un champ de la facture.
    const client = typeof obj.customer === 'string' ? obj.customer : (obj.customer && obj.customer.id) || '';
    const owner = await proprietaireFacture(obj, client);
    if (owner === undefined) return repondre(res, 503, { erreur: 'propriétaire pas su', reessayer: true });
    if (!owner) { console.warn('[stripe] invoice.paid sans propriétaire VRM', String(obj.id || '').slice(0, 40)); return repondre(res, 200, { recu: true, ignore: 'sans-proprietaire' }); }   // (11 nov., B133) journalisé
    // (22 déc., Julien : « c'est juste les 20 % ») Plus de semaine offerte : au 1er paiement réel, seulement les
    // vérifications « pas soi-même » (qui libèrent les 20 % du parrain) ; aucun crédit.
    const p = await factureFilleulPayee(owner, client, obj);
    // (15 nov.) LE PROGRAMME PARTENAIRE : une commission de 3 € par facture réelle d'un client
    // rattaché à un code (une par facture, une par mois). Pas rangée ⇒ 503, Stripe rejoue.
    const c = await commissionFacturePayee(owner, obj);
    // (25 nov.) LE PARRAINAGE À 20 % : 20 % de cette facture au parrain (une ligne par facture).
    const g = await gainFacturePayee(owner, obj);
    if (!p.ok) return repondre(res, 503, { erreur: 'parrainage non crédité', reessayer: true });
    if (!c.ok) return repondre(res, 503, { erreur: 'commission partenaire non rangée', reessayer: true });
    if (!g.ok) return repondre(res, 503, { erreur: 'gain de parrainage non rangé', reessayer: true });
    // (22 déc., Julien : « une notification quand son filleul paye ») Le gain vient d'être CRÉÉ : le parrain est
    // prévenu, une fois par facture (journal), sans e-mail. Jamais bloquant, jamais une raison de rejouer.
    if (g.cree) await mailCycleBorne(() => annoncerGain(g.cree));
    // (20 déc.) L'OFFRE DE LANCEMENT : au premier paiement réussi, une des 100 places (−10 % à vie), prise par la base
    // sous verrou, une fois par compte. Pas rangée ⇒ 503 (Stripe rejoue ; la place déjà prise est rendue à l'identique).
    const lc = await remiseLancement(owner, obj, stripeApi);
    if (!lc.ok) return repondre(res, 503, { erreur: 'offre de lancement non rangée', reessayer: true });
    // (26 déc., ro-prorata) Le prorata d'une montée est PAYÉ : l'abonnement relu chez Stripe est rangé tout de suite (ses droits
    // s'ouvrent même si l'événement d'abonnement tarde). Jamais bloquant : cet événement-là le refera.
    if (String(obj.billing_reason || '') === 'subscription_update') {
      try {
        const brut = (obj.parent && obj.parent.subscription_details && obj.parent.subscription_details.subscription) || obj.subscription;
        const id = typeof brut === 'string' ? brut : (brut && brut.id);
        const r = id ? await stripeApi('GET', `subscriptions/${encodeURIComponent(id)}`) : null;
        if (r && r.ok && r.data && r.data.id === id && r.data.customer === client) { await leverDescentePerimee(r.data, stripeApi); await ecrireStatut(owner, ligneDeLAbonnement(r.data, !!ev.livemode), ts, { provisoire: true }); }
      } catch (_) {}
    }
    // Ce qui est dû (à ce vendeur comme parrain, et à son parrain) part sur un solde Stripe : jamais bloquant.
    try { await reglerGains(owner); const pp = await parrainDe(owner); if (pp) await reglerGains(pp); } catch (_) {}
    // (1er déc.) « C'est réglé » (payée après un échec) ou le reçu — UNE clé par facture : jamais les deux.
    await mailCycleBorne(() => mailDuWebhook({ type, obj, owner, livemode: !!ev.livemode }));
    return repondre(res, 200, { recu: true });
  } else if (type === 'invoice.payment_failed') {
    // (1er déc., lot mails-cycle) LE PAIEMENT A ÉCHOUÉ : l'e-mail du jour J (1er essai raté seulement ; Stripe réessaie
    // ensuite, les rappels J+3 / J+7 partent du cron). Le statut, lui, arrive par customer.subscription.updated.
    const client = typeof obj.customer === 'string' ? obj.customer : (obj.customer && obj.customer.id) || '';
    const owner = await proprietaireFacture(obj, client);
    if (owner === undefined) return repondre(res, 503, { erreur: 'propriétaire pas su', reessayer: true });
    if (!owner) return repondre(res, 200, { recu: true, ignore: 'sans-proprietaire' });
    await mailCycleBorne(() => mailDuWebhook({ type, obj, owner, livemode: !!ev.livemode }));
    return repondre(res, 200, { recu: true });
  } else if (type === 'invoice.created') {
    // (25 nov.) Une heure avant la facture d'un abonné : ses gains de parrain DUS (mode crédit) partent
    // sur son solde, déduits de CETTE facture. Pas su ⇒ 503 (Stripe rejoue) ; rien à faire ⇒ 200.
    const client = typeof obj.customer === 'string' ? obj.customer : (obj.customer && obj.customer.id) || '';
    const owner = await proprietaireFacture(obj, client);
    if (owner === undefined) return repondre(res, 503, { erreur: 'propriétaire pas su', reessayer: true });
    if (!owner) return repondre(res, 200, { recu: true, ignore: 'sans-proprietaire' });
    // (23 déc., pause) Une facture ANNULÉE par la pause (`void`) : ses gains de parrain ne partent pas dessus (ils attendent la reprise).
    if (obj.status === 'void') return repondre(res, 200, { recu: true, ignore: 'facture-annulee' });
    // (22 déc., TVA) Le pied de CETTE facture brouillon, relu à l'heure de la facture (un n° vérifié par VIES entre-temps
    // compte) : 293 B, ou « Autoliquidation » aux deux conditions. Jamais bloquant (le pied par défaut reste 293 B).
    if (obj.status === 'draft' && obj.id) { try { const rg = await regimeDuClient(client); if (rg) await stripeApi('POST', `invoices/${encodeURIComponent(obj.id)}`, { footer: piedFacture(rg) }); } catch (_) {} }
    const r = await reglerGains(owner);
    if (!r.ok) return repondre(res, 503, { erreur: 'gains de parrainage non réglés', reessayer: true });
    return repondre(res, 200, { recu: true });
  } else if (EVENEMENTS_ANNULATION.includes(type)) {
    // (15 nov.) Remboursement, litige ou avoir : la commission partenaire de cette facture est annulée.
    const a = await annulerCommissions(type, obj);
    const ag = await annulerGains(type, obj);   // (25 nov.) et le gain de parrainage de cette facture
    if (!a.ok) return repondre(res, 503, { erreur: 'annulation partenaire non rangée', reessayer: true });
    if (!ag.ok) return repondre(res, 503, { erreur: 'annulation de parrainage non rangée', reessayer: true });
    // (24 déc., D6) UN LITIGE : le PROPRIÉTAIRE est prévenu (carte dans Paramètres → Tout va bien ?, une notification) avec
    // l'identifiant du client Stripe, le montant et le lien du litige. Rien n'est coupé : c'est LUI qui décide. Pas rangé ⇒
    // 503 (Stripe rejoue ; les annulations ci-dessus sont idempotentes, la notification ne sonne qu'au premier passage).
    if (type === 'charge.dispute.created') {
      const proprio = await proprioAlertes().catch(() => null);
      const al = await alerterLitige({ obj, livemode: ev.livemode !== false, proprio, stripeApi,
        langue: () => contexteVendeur.run({ owner: proprio }, () => langueDuVendeur()).catch(() => 'fr'),
        pousser: (n, p) => contexteVendeur.run({ owner: p }, () => sendPushToAll(n)) });
      if (!al.ok) return repondre(res, 503, { erreur: 'litige non rangé', reessayer: true });
    }
    return repondre(res, 200, { recu: true });
  } else {
    // Les autres (invoice.finalized…) : acquittés sans effet ; le statut qui compte arrive par customer.subscription.updated.
    return repondre(res, 200, { recu: true, ignore: type });
  }

  const client = typeof sub.customer === 'string' ? sub.customer : (sub.customer && sub.customer.id) || '';
  const owner = await proprietaireDe(sub, client);
  if (owner === undefined) return repondre(res, 503, { erreur: 'propriétaire pas su', reessayer: true });
  if (!owner) { console.warn('[stripe] abonnement sans propriétaire VRM', sub.id); return repondre(res, 200, { recu: true, ignore: 'sans-proprietaire' }); }
  // (26 déc., ro-prorata) Une montée confirmée après coup (3-D Secure) : la descente gardée d'ici là est levée. Pas confirmé ⇒ Stripe rejoue.
  if (!(await leverDescentePerimee(sub, stripeApi))) return repondre(res, 503, { erreur: 'calendrier non levé', reessayer: true });
  const relire = type.startsWith('customer.subscription.') && sub.id
    ? async () => { const r = await stripeApi('GET', `subscriptions/${encodeURIComponent(sub.id)}`); return r.ok && r.data && r.data.id === sub.id ? ligneDeLAbonnement(r.data, !!ev.livemode) : null; } : null;
  const ecrit = await ecrireStatut(owner, ligneDeLAbonnement(sub, !!ev.livemode), ts, { relire });
  // ⚠️ Tant que le statut n'est pas RANGÉ, on ne dit pas « reçu » : un 5xx fait
  //    réessayer Stripe (la leçon d'api/email-inbound, §5).
  if (!ecrit.ok) return repondre(res, 503, { erreur: 'statut non enregistré', detail: ecrit.code, reessayer: true });
  if (ecrit.ignore) console.warn('[stripe] événement acquitté sans écriture :', ecrit.ignore, sub.id);
  // (24 déc., retractation) Le paiement d'une session : SA preuve de consentement rangée sur sa ligne (jamais bloquant).
  if (type === 'checkout.session.completed' && !ecrit.ignore) await rangerPreuveConsentement(owner, preuveConsentement(obj));
  // Marque l'essai comme consommé quand il a réellement DÉMARRÉ (statut
  // « trialing » ou une date de fin d'essai), d'après ce qu'on a posé au
  // paiement. Idempotent (clé primaire) : un rejeu de webhook ne double rien.
  if (sub.metadata && sub.metadata.essai && (sub.status === 'trialing' || sub.trial_end)) {
    // (11 nov., robustesse) Pas enregistré ⇒ 503 : Stripe rejoue (le statut,
    // déjà rangé, se réécrit à l'identique) — sinon le même e-mail reprenait un essai.
    const essaiNote = await enregistrerEssai(owner, sub.metadata.essai_email, String(sub.metadata.essai_vinted || '').split(',').filter(Boolean), sub.id);
    if (!essaiNote) return repondre(res, 503, { erreur: 'essai non enregistré', reessayer: true });
  }
  // (1er déc., lot mails-cycle) Les e-mails qui suivent un changement d'abonnement : la BIENVENUE au début d'un essai
  // (même clé que le passage du matin), la résiliation confirmée, l'essai terminé, l'accès en aperçu après impayé.
  if (!ecrit.ignore) {
    if (sub.status === 'trialing' && (type === 'customer.subscription.created' || type === 'checkout.session.completed')) {
      await mailCycleBorne(() => envoyerBienvenue({ owner, fin: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null, livemode: !!ev.livemode }));
    }
    if (type === 'customer.subscription.updated' || type === 'customer.subscription.deleted') {
      await mailCycleBorne(() => mailDuWebhook({ type, obj: sub, prev: (ev.data && ev.data.previous_attributes) || null, owner, livemode: !!ev.livemode, evId: String(ev.id || '') }));
    }
    // (22 déc., Julien : « il doit aussi suivre l'évolution, si les personnes prennent un abonnement au-dessus ») Un
    // FILLEUL : son offre notée chez son parrain ; une offre plus chère ⇒ une notification (une par changement).
    if (type.startsWith('customer.subscription.')) await mailCycleBorne(() => suivreOffreDuFilleul(owner, sub, ligneDeLAbonnement(sub, !!ev.livemode).plan, String(ev.id || '')));
  }
  // (26 déc.) Le rôle « Abonné » sur Discord : APRÈS la réponse (Stripe n'attend pas), ne lève jamais, relit la base.
  const rendu = repondre(res, 200, { recu: true });
  await roleApresReponse(owner);
  return rendu;
}

// (1er déc., lot formule-annuelle) L'offre annuelle telle que l'app la reçoit : ouverte SEULEMENT si le mensuel du même
// plan l'est aussi (on ne vend pas l'année d'une offre fermée) ; la raison et le prix de Stripe au propriétaire seul.
function annuelApp(o, mensuelOuvert, proprietaire) {
  const ouvert = !!(o && o.ouvert && mensuelOuvert);
  return { ouvert, texte: ouvert ? o.texte : null, moisOfferts: 12 - MOIS_PAYES_ANNUEL,
    raison: proprietaire ? (o && !o.ouvert ? o.raison : (!mensuelOuvert ? 'mensuel-ferme' : null)) : undefined,
    texteStripe: proprietaire ? ((o && o.texteStripe) || null) : undefined };
}
// (22 déc., admin-visible) « EST-CE LE PROPRIÉTAIRE ? » SEUL : la MÊME source que `abonnement` (`vrm_acces`, lue avec le jeton du
// vendeur), sans Stripe, ni quotas, ni mentions, ni offres. L'app la lit d'abord (src/App.jsx `lireProprietaire`) : l'entrée
// « Administration » ne dépend plus de la route la plus lourde de l'installation (celle du propriétaire fait le plus d'appels).
// Pas su ⇒ 503 (jamais `false` deviné), sans session ⇒ 401.
async function proprietaireSeul(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  const acc = await accesDe(req);
  if (acc === undefined) return repondre(res, 503, { erreur: 'base-injoignable' });
  return repondre(res, 200, { ok: true, proprietaire: acc.proprietaire === true });
}

// (21 déc., premier lancement) POST /api/compte?mode=liberer-place { compte } — libère la place d'UN compte Vinted de
// l'offre, au nom du compte VRM de la SESSION (jamais d'un identifiant envoyé par le navigateur). La base (065) gèle la
// place 7 jours pour tout autre compte. Pas su ⇒ 503 et rien n'a changé ; ce compte sans place ⇒ 404.
async function routeLibererPlace(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  const corps = await lireCorpsJson(req);
  const compte = String((corps && corps.compte) || '');
  if (!/^[1-9][0-9]{0,19}$/.test(compte)) return repondre(res, 400, { erreur: 'compte' });
  const r = reponseLiberation(await libererPlace(u.id, compte));
  return repondre(res, r.status, r.corps);
}
// (22 déc., 17 h 55) Les places de l'offre de lancement, sans session (page /tarifs) : un nombre, jamais un nom ni un compte.
// (26 déc.) `proLePlusUtilise` : un oui / non mesuré (api/_lib/plus-utilise.js), jamais un nombre d'abonnés.
// (1er janv. 2027) LE PAIEMENT EST-IL OUVERT, pour les pages publiques : la MÊME règle que `offres.*.ouvert` de `mode=abonnement` (le prix conforme
// chez Stripe). `null` = pas su. L'accueil et /tarifs ne promettent l'essai comme disponible qu'à `true`.
async function paiementOuvertPublic() {
  if (!paiementsOuverts() || !stripePret()) return false;
  try { const o = await Promise.all([offreExtension(), offrePro()]); return o.some((x) => !!(x && x.ouvert)); } catch (_) { return null; }
}
async function routePlacesLancement(req, res) {
  const l = paiementsOuverts() && stripePret() ? await placesLancement(stripeApi).catch(() => null) : null;   // caisse fermée : aucune remise à annoncer
  try { res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300'); } catch (_) {}
  return repondre(res, 200, { ok: true, paiementOuvert: await paiementOuvertPublic(), prixGaranti: lancementEnCours(), proLePlusUtilise: await proLePlusUtilise({ url: SUPABASE_URL }), iaEnLigne: await iaOuverteAuxClients(), lancement: l === null ? null : {
    premiers: { places: PLACES_PREMIERS, restantes: l.restantesPremiers, pourcent: REMISE_PREMIERS_POURCENT },
    suivants: { places: PLACES_LANCEMENT, restantes: l.restantes, pourcent: REMISE_LANCEMENT_POURCENT } } });
}
// L'appel de bienvenue (idée 147) : un compte Pro seul, au plan LU chez Stripe, jamais le propriétaire.
async function appelBienvenueDe({ plan, lu, acc }) {
  const appelBienvenue = plan === PLAN_PRO && lu && lu.plan === PLAN_PRO && !acc.proprietaire ? await lienAppelPour({ plan: 'pro', proprietaire: acc.proprietaire, proprio: await proprioAlertes().catch(() => null) }) : '';
  return appelBienvenue;
}
async function abonnement(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  const [acc, ligneLue] = await Promise.all([accesDe(req), ligneDe(req)]);
  // (23 déc., « Voir comme ») La ligne d'abonnement d'un client de CE plan, jamais lue ni écrite en base.
  const ligne = acc && acc.voirComme ? ligneSimulee(acc.voirComme) : ligneLue;
  if (acc === undefined || ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Réessaie dans un instant." });
  // (1er janv. 2027) LA CAISSE : fermée ⇒ aucun prix n'est lu chez Stripe pour vendre ; SON abonnement, lui, est toujours lu.
  const caisse = paiementsOuverts();
  // Le prix de l'OFFRE (clé `vrm_mensuel`) et celui de SON abonnement, lus
  // ensemble : ce ne sont pas les mêmes quand l'offre a changé depuis.
  const [prix, sub, pro, anPro, ext, anExt, ill, anIll] = stripePret() ? await Promise.all([caisse || acc.proprietaire ? lirePrix() : null, abonnementStripeDe(ligne), offrePro(), offreAnnuelle(PLAN_PRO), offreExtension(), offreAnnuelle(PLAN_EXTENSION), offreIllimite(), offreAnnuelle(PLAN_ILLIMITE)]) : [null, null, await offrePro(), await offreAnnuelle(PLAN_PRO), await offreExtension(), await offreAnnuelle(PLAN_EXTENSION), await offreIllimite(), await offreAnnuelle(PLAN_ILLIMITE)];
  const prixAbo = prixPreleveDe(sub, ligne && ligne.fin_periode);   // (29 déc., revue abonnement) ce qui sera VRAIMENT prélevé, remises comprises
  // (9 nov.) LE PLAN : lu du PRIX Stripe réel de son abonnement (jamais d'un
  // champ du navigateur). Propriétaire : Pro. Pas su ⇒ `null` (rien n'est bridé).
  const lu = sub ? planDeLAbonnement(sub, optsPlan()) : null;
  // (20 déc., offres 10/15/20) LE PLAN EFFECTIF : abonnement vivant ⇒ son prix Stripe ; sinon l'essai sans carte en
  // cours ; sinon Gratuit (seulement quand l'abonnement est obligatoire — `vrm_acces`). Tout lu ICI, jamais du navigateur.
  const ps = await planServeur(u.id, { proprietaire: acc.proprietaire, obligatoire: acc.obligatoire, planStripe: lu ? lu.plan : undefined, plateformeStripe: lu ? lu.plateforme : undefined, ligne, simule: acc.voirComme });
  const planPaye = !acc.proprietaire && ps.toutOuvert ? ps.planPaye : null;   // (26 déc.) tout est ouvert à tous : son offre, à part
  const plan = acc.proprietaire ? PLAN_ILLIMITE : ps.plan;   // (22 déc., grille) le propriétaire : tout, toutes plateformes
  const quotas = acc.voirComme ? quotasSimules(plan) : await quotasDe(u.id, plan);   // la vue : affichés, jamais lus ni décomptés
  // (21 déc., décision finale) Les comptes Vinted de l'offre (« 1/1 compte Vinted ») : places prises (064) et plafond ;
  // `utilises: null` = pas su (« — »). Sans limite (Tout VRM, pas su, paiements pas ouverts) ⇒ `null`.
  const maxComptes = plan ? droitsDuPlan(plan).comptesVinted : null;
  const comptesPris = maxComptes != null ? await comptesOffreDe(u.id) : null;
  // (21 déc., premier lancement) Les places, une par une (tenues, gelées après une libération) ; `places: null` = pas su.
  const places = maxComptes != null && !acc.proprietaire && !acc.voirComme ? await placesOffreDe(u.id, maxComptes) : null;
  const comptesVinted = maxComptes != null ? { plafond: maxComptes, utilises: places ? places.utilises : (Array.isArray(comptesPris) ? Math.min(comptesPris.length, maxComptes) : null),
    places: places ? places.places : null, gelees: places ? places.gelees : null } : null;
  const lancement = caisse && stripePret() ? await placesLancement(stripeApi) : null;
  // (23 déc., piège légal n° 5) La remise que le paiement posera à CE compte (la même règle que `mode=checkout`) : l'écran dit
  // le prix réduit juste avant « S'abonner ». Déjà client Stripe, propriétaire, ou pas su ⇒ `null` (aucune remise dite).
  const remise1 = caisse && stripePret() && !acc.proprietaire && !(ligne && ligne.client_stripe)
    ? await remisePremierPaiement({ partenaire: () => couponDuFilleul(u.id), filleul: () => remiseFilleul(u.id), codePartenaire: () => remiseCodePartenaire(u.id), stripeApi, places: () => lancement }).catch(() => null) : null;   // (29 déc., revue abonnement) les places lues UNE fois (ligne du dessus)
  // Trois états : `true` le prix de Stripe est celui des CGV · `false` il en
  // diffère (le paiement est fermé) · `null` pas su (Stripe muet ou pas branché).
  const conforme = prix ? prixConforme(prix) : null;
  // 22 oct. — les mentions de l'éditeur : trois états (`null` = pas su). Vides ⇒
  // le paiement est fermé (comme `prixConforme: false`) ; la LISTE de ce qui
  // manque ne part qu'au propriétaire, le seul qui peut la remplir.
  const lues = await lireMentions();
  const manque = mentionsManquantes(lues);
  // (14 nov., idée 147) L'appel de bienvenue : le lien que Julien a rangé, rendu à un compte PRO seul
  // (le plan lu chez Stripe, jamais un champ du navigateur) ; '' sinon — rien n'apparaît.
  // (26 déc.) L'offre PAYÉE, pas les droits ouverts : tant que l'abonnement n'est pas exigé, `plan` est null pour tout le monde.
  const appelBienvenue = await appelBienvenueDe({ plan: planPaye || plan, lu, acc });
  // Essai gratuit encore disponible ? Jamais si propriétaire ou déjà abonné ;
  // `null` d'éligibilité ⇒ false (on n'annonce pas un essai qu'on ne pourrait
  // pas honorer). Une seule fois par e-mail ET par compte Vinted.
  // (23 déc., accueil-parcours) L'abonné Extension en règle a droit à SON essai de Tout VRM (offres-serveur.js, routeEssaiSansCarte) ; en pause : toujours abonné.
  const dejaAbo = !!(ligne && (abonnementActif(ligne.statut) || ligne.statut === STATUT_EN_PAUSE)) && !(String(ligne.statut || '') === 'active' && (lu ? lu.plan : ligne.plan) === 'extension');
  // (20 déc., Julien : « 3 jours gratuits pour les 15 et 20 euros, sans engagement et sans carte bancaire ») L'essai est
  // désormais SANS CARTE (route `essai-sans-carte`, api/_lib/offres-serveur.js) : il ne dépend plus de Stripe. Disponible
  // seulement si AUCUN essai n'est rangé pour ce compte (table lue : `null`) et que l'e-mail et ses comptes Vinted n'en
  // ont jamais eu. Table pas lue (063 absente) ⇒ pas d'essai annoncé.
  // (29 déc., revue abonnement) En « Voir comme », l'essai est SIMULÉ (comme les quotas) : le registre des essais n'est jamais lu
  // pour le propriétaire déguisé (son e-mail et ses vrais comptes Vinted n'ont rien à y faire).
  // Caisse fermée : pas d'essai (il serait le seul, brûlé pendant que VRM est gratuit).
  const essaiDispo = !caisse ? false : acc.voirComme ? (!dejaAbo && ps.essai === null)
    : (!acc.proprietaire && !dejaAbo && ps.essai === null)
    ? (await essaiDejaUtilise(u.email, await lireVintedIds(u.id))) === false
    : false;
  // (12 nov.) « OUVRIR LES PAIEMENTS » : au PROPRIÉTAIRE seul, chaque prérequis
  // LU (api/_lib/ouverture-paiements.js) — jamais à un vendeur.
  let ouverture;
  if (acc.proprietaire) {
    const webhookLu = stripePret() ? await lireWebhooksStripe(stripeApi) : null;
    // Caisse fermée : les prix EUX-MÊMES sont relus ici (jamais pour vendre), la liste dit ce qui est prêt et ce qui ferme.
    const [proL, extL, illL] = caisse ? [pro, ext, ill] : await Promise.all([offrePro({ brut: true }), offreExtension({ brut: true }), offreIllimite({ brut: true })]);
    ouverture = etatOuverture({
      caisse,
      cle: stripePret(), modeTest: stripePret() ? stripeModeTest() : null,
      secret: /^whsec_/.test(String(process.env.STRIPE_WEBHOOK_SECRET || '').trim()),
      webhook: webhookLu,
      pro: proL, extension: extL, illimite: illL, manque, contact: contactEmail(),
      editeurEmail: lues && lues.editeur ? (typeof lues.editeur.email === 'string' ? lues.editeur.email : '') : null,
    });
  }
  // (22 déc., TVA) Le refus « particulier d'un pays pas encore ouvert » : seulement si l'abonnement n'est pas vivant.
  const refusPays = ligne && !abonnementActif(ligne.statut) ? await refusPaysDe(u.id) : null;
  // (23 déc., lancement) CE QUI EST PRÉVU : une descente d'offre à la fin de la période payée (calendrier Stripe, posé par
  // `changer-plan` ou par le portail) — { plan, le }. (La pause : `pause` et `pausePossible` plus bas, api/_lib/pause-regle.js.)
  // Lus chez Stripe, jamais du navigateur ; pas su ⇒ null (l'écran ne promet rien).
  const prochainChangementOffre = sub && idSchedule(sub) ? await prochainChangementDe(sub).catch(() => null) : null;
  // (24 déc., propositions 62 et 84 — api/_lib/montee-regle.js) L'ESSAI DE L'OFFRE DU DESSUS d'un abonné qui paie (une fois par
  // compte) et LA PROLONGATION d'un essai sans carte (une fois, extension qui n'a rien lu, dernières 24 h). Lus par le serveur ;
  // pas su ⇒ rien proposé.
  const ouvertesClients = [ext.ouvert && 'extension', pro.ouvert && 'pro', ill.ouvert && (acc.proprietaire || illimiteOuvertAuxClients()) && 'illimite'].filter(Boolean);
  const dessusD = essaiDessusPossible({ proprietaire: !!acc.proprietaire || !!acc.voirComme, statut: ligne === undefined ? undefined : (ligne ? String(ligne.statut || '') : ''), plan: lu ? lu.plan : (ligne && ligne.plan), ed: ps.essaiDessus === undefined ? undefined : (ps.essaiDessus || null), ouvertes: ouvertesClients });
  const essaiDessus = { possible: dessusD.ok ? dessusD.plan : null, raison: dessusD.ok ? null : dessusD.raison,
    enCours: ps.essaiDessus && essaiDessusEnCours(ps.essaiDessus) ? { plan: ps.essaiDessus.plan, fin: ps.essaiDessus.fin } : null };
  let prolongation = null;
  const finEssaiBrute = ps.essai ? Date.parse(ps.essai.fin || '') : NaN;
  if (!acc.proprietaire && !acc.voirComme && Number.isFinite(finEssaiBrute) && Date.now() < finEssaiBrute && finEssaiBrute - Date.now() <= FENETRE_PROLONGATION_MS) {
    const [prolonge, aLu] = await Promise.all([lireProlongation(u.id), extensionALu(u.id)]);
    const pd = prolongationPossible({ essai: ps.essai, prolonge, aLu, abonne: !!(ligne && (abonnementActif(ligne.statut) || ligne.statut === STATUT_EN_PAUSE)) });
    prolongation = { possible: pd.ok, raison: pd.ok ? null : pd.raison, fin: pd.ok ? pd.fin : null };
  }
  // (24 déc., Julien : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ») LE
  // PASSAGE à l'offre qui ouvre les calculs, lu ICI (le plan effectif du serveur, la marque `vrm_passage_calculs`), une seule
  // fois : { id, de, vers, le } ou null. Propriétaire, « Voir comme », plan pas su, panne ⇒ null. Règle : api/_lib/passage-calculs.js.
  const passageCalculs = await passageCalculsDe(u.id, planPaye || plan, { proprietaire: acc.proprietaire, voirComme: acc.voirComme || null }).catch(() => null);
  // (24 déc., fin-essai) + `apercuApp` : l'aperçu NEUTRE de l'app complète pour le panneau de l'extension à 9,99 € Vinted
  // (api/_lib/apercu-app.js — formes fixes, aucune donnée ; `null` hors de la portée 'extension').
  return repondre(res, 200, avecApercuApp({
    prochainChangementOffre,
    essaiDessus,
    prolongation,
    // (24 déc., proposition 65) LA MENTION À CÔTÉ DE CHAQUE PRIX, lue dans public/legal/editeur.js (`tva`) : 'franchise'
    // (« TVA non applicable, art. 293 B du CGI ») ou 'ttc' — pas su ⇒ 'ttc', jamais une franchise devinée.
    mentionTva: mentionTvaDe(lues && lues.editeur),
    // (26 déc.) « Renoncer au contrat ici » : montré pendant les 14 jours SEULEMENT ({ limite }), lu de SON abonnement ; sinon null.
    retractation: (() => { if (!sub || acc.proprietaire) return null; const d = etatDelai(sub); return d.possible ? { limite: d.limite } : null; })(),
    passageCalculs,
    ok: true,
    voirComme: acc.voirComme || null,   // (23 déc.) la vue « client de ce plan » que le serveur applique, ou null
    ouverture,
    essaiDispo,
    refusPays,
    // (15 déc., décision de Julien) La durée de l'essai OFFERT à qui n'en a pas encore eu : api/_lib/essai-regle.js.
    essaiJours: ESSAI_JOURS,
    mentionsCompletes: manque === null ? null : manque.length === 0,
    mentionsManquantes: acc.proprietaire ? (manque === null ? null : manque.map((x) => x.libelle)) : undefined,
    // 23 oct. (revue) : pourquoi « pas su » (l'erreur de lecture du fichier) —
    // au propriétaire seul, comme la liste ; un vendeur n'en lit rien.
    mentionsErreur: acc.proprietaire && manque === null ? String((lues && lues.erreur) || 'illisible') : undefined,
    proprietaire: acc.proprietaire,
    configure: stripePret(),
    modeTest: stripePret() ? stripeModeTest() : null,
    obligatoire: acc.obligatoire,
    // ⚠️ Un prix qui n'est pas celui des CGV n'est JAMAIS relayé comme « le
    //    prix » : l'app dirait 9,99 € à côté de CGV à 12,99 €. Elle dit alors
    //    le prix des CGV et ne propose pas de payer (`prixConforme: false`).
    prix: prix && conforme ? { montant: prix.montant, devise: prix.devise, intervalle: prix.intervalle } : null,
    // (1er janv. 2027) CAISSE FERMÉE ⇒ `false`, le mot que TOUS les écrans lisent déjà comme « paiement fermé » : l'app, la porte
    // et le panneau de l'extension publiée (`paiementOuvert`) suivent sans nouvelle version. `paiementsOuverts` dit lequel des deux.
    prixConforme: caisse ? conforme : false,
    paiementsOuverts: caisse,
    // Le prix réglé chez Stripe, au SEUL propriétaire, quand il diffère :
    // c'est lui qui le corrige dans son tableau de bord. `texte` est écrit ICI
    // (`prixTexte` : montant, DEVISE et RYTHME) et l'app l'affiche tel quel —
    // c'est exactement ce qui le rend différent des CGV qu'il doit voir.
    prixStripe: acc.proprietaire && prix && conforme === false
      ? { montant: prix.montant, devise: prix.devise, intervalle: prix.intervalle, nIntervalles: prix.nIntervalles, texte: prixTexte(prix) }
      : null,
    // Le prix de SON abonnement (celui qu'il paie), pas celui de l'offre :
    // `null` = pas su ⇒ la carte écrit « Abonné » sans montant.
    prixAbonnement: prixAbo,
    statut: ligne ? ligne.statut : null,
    finPeriode: ligne ? ligne.fin_periode : null,
    // (30 déc., Julien : effacées après 6 mois sans abonnement) La date d'effacement de SES données, de la MÊME règle que le
    // passage du matin (api/_lib/clients-partis.js) ; `null` = rien ne sera effacé (accès offert, SMTP absent, accès ouvert, pas su).
    effacement: acc.voirComme ? null : await effacementDuCompte({ owner: u.id, sub, acces: acc.acces, proprietaire: acc.proprietaire }),
    annuleFinPeriode: ligne ? !!ligne.annule_fin_periode : false,
    peutGerer: !!(ligne && ligne.client_stripe),
    // `actif` : l'abonnement est vivant chez Stripe (ce que dit la carte).
    // `acces` : la base laisse entrer (ce que décide la porte) — LA règle.
    actif: acc.proprietaire || !!(ligne && abonnementActif(ligne.statut)),
    acces: acc.acces,
    // (8 nov.) La base laisse-t-elle LIRE quand l'accès est coupé ? (027) —
    // l'app passe alors en lecture seule au lieu de tout fermer.
    lecture: acc.lecture === true,
    lectureSeule: acc.acces === false && acc.lecture === true,
    // La fin de l'ESSAI : pendant « trialing », la période en cours EST l'essai
    // (Stripe : current_period_end = trial_end). Rien d'autre n'est deviné.
    finEssai: ligne && ligne.statut === 'trialing' ? (ligne.fin_periode || null) : null,
    // (15 déc., essai de 3 jours) Le DÉBUT de SON essai, lu chez Stripe (`trial_start` de SON abonnement) : un essai de
    // 7 jours souscrit avant le changement garde ses 7 jours (jauge, bilan). Pas lu ⇒ null (l'app ne devine rien).
    debutEssai: ligne && ligne.statut === 'trialing' && sub && sub.status === 'trialing' ? debutEssaiStripe(sub) : null,
    // (16 nov., lot abonnement-clair) Le rappel 3 jours avant chaque prélèvement : actif seulement avec la clé
    // Stripe (sinon rien n'est lu, rien ne part) ; `email` : l'envoi d'e-mails est configuré (sinon notification seule).
    rappelPrelevement: (() => { const c = configurationRappel(); return { actif: c.pret, email: c.pret && c.email, joursAvant: c.joursAvant }; })(),
    appelBienvenue,
    // (9 nov.) Solo / Pro. `plan` : 'solo' · 'pro' · null (pas su ⇒ rien bridé).
    // `planRaison` dit pourquoi `null` (prix inconnu, CGV d'avant Solo…).
    plan,
    // (26 déc.) `planPaye` : l'offre de l'abonné quand VRM est encore ouvert à tous (`plan` null = aucun droit retiré) ; sinon null.
    planPaye,
    planRaison: plan ? null : planPaye ? 'ouvert-a-tous' : (lu ? lu.raison : (sub === null && ligne && abonnementActif(ligne.statut) ? 'stripe-muet' : 'sans-abonnement')),
    // (19 déc., offres 20/25) La plateforme de SON Solo (choisie par LUI ; `null` = pas choisie ⇒ rien bridé).
    // (22 déc., grille) + les offres à UNE plateforme (10 € et 20 €), même champ : la règle de l'app la lit telle quelle.
    plateformeSolo: !acc.proprietaire && lu && (lu.plan === PLAN_SOLO || PLANS_UNE_PLATEFORME.includes(lu.plan)) ? plateformeApp(lu)
      : (!acc.proprietaire && (plan === PLAN_SOLO || PLANS_UNE_PLATEFORME.includes(plan)) && ps.regle && ps.regle.plateforme ? { id: ps.regle.plateforme, le: null, prochainChangement: null }
        : (planPaye && ps.plateformePayee ? { id: ps.plateformePayee, le: null, prochainChangement: null } : null)),
    // (20 déc., offres 10/15/20) Ce que l'offre ouvre (`droitsDuPlan`), les quotas du Gratuit (« 3/5 ce mois-ci »),
    // l'essai sans carte, la coupure d'un ancien abonné (ce qui date d'après est flouté), l'offre de lancement.
    // (22 déc., Julien : Leboncoin, Vestiaire et eBay « Bientôt ») les plateformes OUVERTES à ce compte (api/_lib/plateformes-ouvertes.js) :
    // le propriétaire de l'installation, les quatre ; tout autre compte, Vinted seul. Les autres s'affichent « Bientôt ».
    ouvertes: plateformesOuvertes({ proprietaire: estProprietaireInstallation({ uid: u.id, acces: acc }) }),
    // (24 déc., « 9,99 € = l'extension seule ; eBay garde l'app ») Les droits AVEC le site de son offre (rangé par VRM sur l'abonnement,
    // `META_PLATEFORME`) : `droits.app` = la portée de l'app (`porteeApp` : complete · apercu · extension · ebay). Site pas su ⇒ Vinted.
    droits: droitsDuPlan(plan, acc.proprietaire ? undefined : ((ps.regle && ps.regle.plateforme) || (lu && lu.plateforme) || undefined)),
    plateformesExtension: PLATEFORMES_EXTENSION,
    // (21 déc. soir) Chaque plateforme dans l'offre ? `plateformeDansOffre` (plan-regle.js), la règle de l'extension et d'eBay.
    // (22 déc., lancement Vinted seul) … ET ouverte à ce compte (api/_lib/plateformes-ouvertes.js : le propriétaire de
    // l'installation, les quatre ; tout autre compte, Vinted seul). `ouvertes` : la liste, la même règle que l'app.
    plateformes: Object.fromEntries(['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((s) => [s, plateformeDansOffre(plan == null ? plan : ps.regle, s) && plateformeOuverte({ proprietaire: estProprietaireInstallation({ uid: u.id, acces: acc }) }, s)])),
    quotas,
    comptesVinted,
    // (21 déc.) Les offres vendues et leurs limites, de la source (api/_lib/plan-offres.js) : l'écran n'en recopie aucune.
    limites: LIMITES_OFFRES,
    // (26 déc.) Ce que les cartes d'offres du panneau peuvent promettre AUJOURD'HUI : l'IA en ligne répond-elle aux clients, la porte de la
    // négociation est-elle posée, et les quantités d'IA de chaque offre (IA_EN_LIGNE). Les mêmes états que l'app (src/abonnement/mentionPro.js).
    etatOffres: { iaEnLigne: await iaOuverteAuxClients(), negociation: typeof droitsDuPlan(PLAN_PRO).negociation === 'boolean', ia: Object.fromEntries(['extension', 'pro', 'illimite'].map((k) => { const q = iaEnLigneDuPlan(k); return [k, q ? { annonces: q.annonces, reponses: q.reponses } : null]; })) },
    essaiServeur: ps.essai ? { plan: ps.essai.plan, plateforme: ps.essai.plateforme || null, debut: ps.essai.debut, fin: ps.essai.fin } : null,
    // (23 déc.) En pause : la coupure est le DÉBUT de la pause (api/_lib/offres-serveur.js `finAncienDe`).
    finAncien: ps.finAncien,
    // (23 déc., Julien : « Oui, 1 à 3 mois ») LA PAUSE : prévue ou en cours ({ debut, reprise, prelevement, mois, enCours }),
    // le montant qui sera prélevé à la reprise (SON prix, sa remise à vie comprise ; `null` = pas su), et — à un abonnement
    // actif — si une pause est possible et ses trois propositions. Tout lu de SON abonnement chez Stripe.
    pause: (() => { const p = sub ? pauseDe(sub) : null; if (!p || !(Date.parse(p.reprise) > Date.now())) return null;
      return { ...p, enCours: pauseEnCours(p), montant: montantReprise(sub, p.prelevement) }; })(),
    pausePossible: sub && !acc.proprietaire && ligne && ligne.statut === 'active'
      ? (() => { const pp = pausePossible(sub); return { ok: pp.ok, raison: pp.raison, prochaine: pp.prochaine, propositions: pp.ok ? propositionsPause(sub).map((q) => ({ ...q, montant: montantReprise(sub, q.prelevement) })) : [] }; })() : null,
    // (23 déc., offre-999-parcours) L'offre qu'un ANCIEN abonné avait (sa ligne finie, sinon son essai terminé) : « Reprendre
    // l'abonnement » rouvre CELLE-LÀ (une cliente à 9,99 € ne se voit pas proposer de « reprendre » à 19,99 €).
    planAncien: ps.finAncien && PLANS_PAYANTS.includes(ps.ligne && ps.ligne.plan) ? ps.ligne.plan
      : (ps.finAncien && ps.essai && PLANS_PAYANTS.includes(ps.essai.plan) ? ps.essai.plan : null),
    // (24 déc., prix garanti) SON abonnement est-il garanti (lu de SON abonnement chez Stripe, marque posée par le serveur) ;
    // et un abonnement souscrit MAINTENANT le serait-il (lancement en cours, jamais abonné) — `null` = pas su / sans objet.
    prixGaranti: sub ? prixGaranti(sub).garanti : null,
    prixGarantiNouveau: acc.proprietaire || !caisse ? null : (lancementEnCours() && !(ligne && ligne.client_stripe)),
    remisePremierMois: remise1 && !remise1.pasSu ? { source: remise1.source, pourcent: remise1.pourcent, premierMoisSeul: remise1.premierMoisSeul } : null,
    lancement: lancement === null ? null : { places: PLACES_LANCEMENT, restantes: lancement.restantes, pourcent: REMISE_LANCEMENT_POURCENT, premiers: { places: PLACES_PREMIERS, restantes: lancement.restantesPremiers, pourcent: REMISE_PREMIERS_POURCENT } },
    offres: {
      extension: { ouvert: !!ext.ouvert, texte: ext.ouvert ? ext.texte : null, raison: acc.proprietaire ? ext.raison : undefined, texteStripe: acc.proprietaire ? (ext.texteStripe || null) : undefined, annuel: annuelApp(anExt, ext.ouvert, acc.proprietaire) },
      // Le geste qui manque (`raison`) ne part qu'au propriétaire.
      pro: { ouvert: pro.ouvert, texte: pro.ouvert ? pro.texte : null, raison: acc.proprietaire ? pro.raison : undefined, texteStripe: acc.proprietaire ? (pro.texteStripe || null) : undefined, annuel: annuelApp(anPro, pro.ouvert, acc.proprietaire) },
      // (22 déc., grille) 25 € : Vinted ET eBay.
      illimite: { bientot: !illimiteOuvertAuxClients() && !acc.proprietaire, ouvert: !!ill.ouvert && (acc.proprietaire || illimiteOuvertAuxClients()), texte: ill.ouvert ? ill.texte : null, raison: acc.proprietaire ? ill.raison : undefined, texteStripe: acc.proprietaire ? (ill.texteStripe || null) : undefined, annuel: annuelApp(anIll, ill.ouvert, acc.proprietaire) },
    },
  }));
}

// La version des CGV acceptées : la date de « Dernière mise à jour » de
// public/legal/cgv.html (audit-lancement vérifie qu'elles concordent).
// 11 octobre : prix passé à 12,99 € (version précédente : 2026-10-04, 9,99 €).
// 22 octobre : case « accès immédiat » et formulaire de rétractation (art. 5).
// 27 octobre : prix 16,99 €, et essai gratuit de 7 jours (une seule fois par
//   adresse e-mail ET par compte Vinted).
// 31 octobre : prix 16,99 € (sa décision), essai de 7 jours inchangé.
// 15 décembre : essai gratuit de 3 jours (décision de Julien) ; un essai commencé garde sa date de fin.
// 8 novembre : fin de l'essai et rappels, lecture seule à l'expiration,
//   parrainage (article 2), chemins Paramètres → Abonnement.
// 9 novembre : deux offres, Solo (un compte vendeur + comptes d'achat) et Pro
//   (les ventes de tous les comptes, prix à venir) — `CGV_PLANS_DEPUIS`.
// 10 novembre (20 h, décision de Julien) : Pro = tous les comptes vendeurs, sans limite.
// 13 novembre (lot 56) : option Solo « compte Vinted vendeur de plus » (3 € / mois, à confirmer).
// 19 décembre (Julien : « on peut faire 20, et 25 ») : Solo 20,00 € = une plateforme, tous ses comptes ; Pro 25,00 € =
//   toutes les plateformes ; à l'année 200,00 € / 250,00 € ; plus de compte vendeur de plus — `CGV_PLANS_DEPUIS`.
const CGV_VERSION = '2026-12-27.13';   // (27 déc., version 13) article 9 « Les risques liés aux plateformes », accepté par une case à part au paiement ; aucun prix, aucune durée ne change.   // (27 déc., version 12, audit serveur) l'IA en ligne : messages aux favoris et prix dits, avec ce qui est envoyé ; aucun prix, aucune durée ne change. (26 déc., version 11, claude/ro-offres) les NOMS des offres : Starter (9,99 €), Pro (19,99 €), Elite (24,99 €) ; 10 annonces IA de test par mois à 9,99 € (décisions de Julien). Les acceptations d’avant gardent leur version : rien n’y est réécrit.   // (24 déc., version 10, claude/retractation-24dec) rétractation et résiliation : accès immédiat demandé ⇒ dans les 14 jours, remboursement de la seule part non écoulée (L221-25) ; ensuite résiliation en fin de période, sans remboursement (décision de Julien du 24 déc.) ; + l'essai de 3 jours vaut pour les trois offres payantes (claude/essai-toutes-offres-24dec)  //   // (23 déc., version 9, claude/ebay-complet-23dec) numérotation de VRM et filigrane à partir de 19,99 € (plus à 9,99 €), sur Vinted comme sur eBay — décision de Julien du 23 déc., 22 h 30   // (23 déc., version 8, claude/offre-999-parcours-23dec) + les places de l’offre à 9,99 € (§ « places » : les comptes qui l’avaient la gardent, les autres en lecture, gel de 7 jours, rien supprimé ; décision de Julien « Ceux qui les avaient »)   // (23 déc., version 7) le prix gelé (§2 « prix-gele ») et la pause de 1 à 3 mois (§4 « pause »)   // (23 déc., version 6) totaux, analyses et comptabilité à partir de 19,99 € (le détail reste à 9,99 €)   // (23 déc., version 5) + l'IA en ligne des offres à 19,99 € et 24,99 € (crédits, fournisseur, données)   // (23 déc., train 6) 24,99 souscrit seulement à l'ouverture d'eBay ; eBay « lorsqu'il est ouvert ». // (22 déc. soir, 3e version : 9,99 € = tout VRM sans IA) (22 déc., 19 h 45, 2e version du jour) prix à un centime de moins : 9,99 / 19,99 / 24,99 € ; annuel 99,99 / 199,99 / 249,99 € ; lancement 6,99 / 13,99 / 17,49 €. La chaîne reste ≥ CGV_GRILLE_DEPUIS ('2026-12-22' < '2026-12-22.2'). (22 déc.) grille 10 / 20 / 25 € : 10 € une plateforme (Vinted ou eBay) sans IA, 20 € une plateforme tout VRM, 25 € toutes ; annuel 100/200/250 €. (20 déc.) offres 10/15/20 : Gratuit sous quotas, Extension 10,00 €, Une plateforme 15,00 €, Toutes 20,00 € ; annuel 100/150/200 € ; essai de 3 jours sans carte ; offre de lancement −10 %. (19 déc.) offres 20/25 : Solo 20,00 € une plateforme, Pro 25,00 € toutes ; annuel 200,00 € / 250,00 €. (15 déc.) essai gratuit de 3 jours (décision de Julien ; un essai commencé garde sa fin). (1er déc.) formule annuelle « 2 mois offerts » (Solo 169,90 €, Pro 199,90 € / an). (29 nov.) parrainage : seuil du virement 50 €, gain réglé jamais repris, sans abonnement ⇒ virement (25 nov. : parrainage à 20 %)   // + (lancement, même version) « Changer d'offre » : montée immédiate au paiement confirmé, descente en fin de période payée ‖ (23 déc., version 8, aussi claude/affiliation-23dec) affiliation : gain dû à 30 jours, hors taxes après remise, premier lien 60 jours, une seule remise, virement mensuel sur IBAN chiffré
// (7 déc., accueil-parfait) La case des CGV chez Stripe, dans la langue de la page de paiement (le lien mène aux CGV de VRM).
// ⚠️⚠️ (24 déc., claude/retractation-24dec — Julien : « on ne fait pas de remboursement ; on peut juste résilier, et il
//    s'arrête à la fin de la période » ; « tu fais comme eux ») LA CASE PORTE TROIS ÉLÉMENTS, chacun exigé par
//    scripts/audit-retractation.cjs dans les 5 langues : (1) l'ACCÈS IMMÉDIAT demandé (art. L221-25) ; (2) la rétractation
//    dans les 14 jours rembourse SEULEMENT la part non écoulée ; (3) ensuite, résiliation à tout moment, effet en fin de
//    période payée, SANS remboursement. ⛔ PAS de « je renonce / je reconnais perdre mon droit de rétractation » : pour un
//    abonnement, la perte du droit (L221-28 1°) exige un service PLEINEMENT exécuté avant 14 jours — une telle case serait
//    inopérante et trompeuse (rapport abonnements-verif §3). Stripe : 1 200 caractères au plus (`custom_text.*.message`) ;
//    l'audit le mesure, lien compris. `CASE_CGV_TEXTE` : l'identifiant de CE texte, rangé avec la preuve du consentement.
export const CASE_CGV_TEXTE = 'case-2026-12-24';
export const CASE_CGV_STRIPE = {
  fr: (u) => `J'accepte les [conditions générales de vente de VRM](${u}) et je demande l'accès immédiat. Si je me rétracte dans les 14 jours, seule la part non écoulée me sera remboursée. Ensuite, je peux résilier à tout moment : l'abonnement s'arrête à la fin de la période payée, sans remboursement.`,
  en: (u) => `I accept the [VRM terms of sale](${u}) and request immediate access. If I withdraw within 14 days, only the unused part will be refunded. After that, I can cancel at any time: the subscription ends at the end of the paid period, with no refund.`,
  es: (u) => `Acepto las [condiciones generales de venta de VRM](${u}) y solicito el acceso inmediato. Si desisto en un plazo de 14 días, solo se me reembolsará la parte no transcurrida. Después, puedo cancelar en cualquier momento: la suscripción termina al final del período pagado, sin reembolso.`,
  it: (u) => `Accetto le [condizioni generali di vendita di VRM](${u}) e chiedo l'accesso immediato. Se recedo entro 14 giorni, mi sarà rimborsata solo la parte non goduta. Dopo, posso disdire in qualsiasi momento: l'abbonamento termina alla fine del periodo pagato, senza rimborso.`,
  de: (u) => `Ich akzeptiere die [Allgemeinen Verkaufsbedingungen von VRM](${u}) und verlange sofortigen Zugang. Widerrufe ich innerhalb von 14 Tagen, wird mir nur der nicht genutzte Teil erstattet. Danach kann ich jederzeit kündigen: Das Abo endet zum Ende des bezahlten Zeitraums, ohne Erstattung.`,
};
// (22 déc., audit-legal — art. L221-14 C. conso) Le bouton qui ENGAGE à payer est celui de Stripe (« S'abonner ») : juste
// au-dessus, la phrase qui le rend sans ambiguïté — commande avec obligation de paiement, durée, renouvellement automatique,
// résiliation, rétractation. `an` : la formule annuelle. Gardée même quand la case CGV de Stripe ne peut pas s'afficher.
export const MESSAGE_PAIEMENT_STRIPE = {
  fr: (an) => `En cliquant sur « S'abonner », tu passes une commande avec obligation de paiement. L'abonnement est prélevé aujourd'hui, puis renouvelé automatiquement ${an ? 'chaque année' : 'chaque mois'} au même prix jusqu'à ce que tu le résilies (VRM → Paramètres → Abonnement → Résilier, à tout moment, effet à la fin de la période payée, sans remboursement de la période en cours). Droit de rétractation de 14 jours : voir les CGV.`,
  en: (an) => `By clicking “Subscribe”, you place an order with an obligation to pay. The subscription is charged today, then renewed automatically ${an ? 'every year' : 'every month'} at the same price until you cancel it (VRM → Settings → Subscription → Cancel, at any time, effective at the end of the paid period, with no refund for the current period). 14-day right of withdrawal: see the terms of sale.`,
  es: (an) => `Al hacer clic en «Suscribirse», realizas un pedido con obligación de pago. La suscripción se cobra hoy y se renueva automáticamente ${an ? 'cada año' : 'cada mes'} al mismo precio hasta que la canceles (VRM → Ajustes → Suscripción → Cancelar, en cualquier momento, con efecto al final del período pagado, sin reembolso del período en curso). Derecho de desistimiento de 14 días: ver las condiciones de venta.`,
  it: (an) => `Cliccando su «Abbonati», effettui un ordine con obbligo di pagamento. L'abbonamento viene addebitato oggi e poi rinnovato automaticamente ${an ? 'ogni anno' : 'ogni mese'} allo stesso prezzo finché non lo disdici (VRM → Impostazioni → Abbonamento → Disdici, in qualsiasi momento, con effetto alla fine del periodo pagato, senza rimborso del periodo in corso). Diritto di recesso di 14 giorni: vedi le condizioni di vendita.`,
  de: (an) => `Mit einem Klick auf „Abonnieren“ gibst du eine zahlungspflichtige Bestellung auf. Das Abo wird heute abgebucht und danach automatisch ${an ? 'jedes Jahr' : 'jeden Monat'} zum gleichen Preis verlängert, bis du es kündigst (VRM → Einstellungen → Abo → Kündigen, jederzeit, wirksam zum Ende des bezahlten Zeitraums, ohne Erstattung des laufenden Zeitraums). 14-tägiges Widerrufsrecht: siehe AGB.`,
};
// (24 déc., prix garanti) La phrase ajoutée chez Stripe, sous « S'abonner », quand CET abonnement sera garanti (5 langues).
export const PHRASE_PRIX_GARANTI_STRIPE = {
  fr: 'Prix garanti à vie tant que tu restes abonné.',
  en: 'Price guaranteed for life as long as you stay subscribed.',
  es: 'Precio garantizado de por vida mientras sigas suscrito.',
  it: 'Prezzo garantito a vita finché resti abbonato.',
  de: 'Preis lebenslang garantiert, solange du abonniert bleibst.',
};
async function checkout(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  // ⚠️ LES CGV S'ACCEPTENT DANS VRM, AVANT STRIPE (décision du 6 octobre). La
  //    case de Stripe dépend d'un réglage de son tableau de bord (adresse des
  //    conditions) : tant qu'il manque, Stripe refusait d'ouvrir le paiement et
  //    personne ne pouvait s'abonner. L'acceptation est donc exigée ICI (case
  //    cochée dans l'app, `cgv: true`), datée et rangée dans les métadonnées de
  //    l'abonnement — c'est elle qui rend les CGV opposables. La case de Stripe
  //    reste demandée en plus quand il sait l'afficher.
  //    La case est jugée APRÈS « propriétaire » et « déjà abonné » (on ne
  //    demande pas de cocher une case pour un paiement qui n'aura pas lieu) et
  //    AVANT tout appel à Stripe (`lirePrix` compris) : sans elle, rien ne part.
  const corps = await lireCorpsJson(req);
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: "Le paiement n'est pas encore branché." });
  const [acc, ligne] = await Promise.all([accesDe(req), ligneDe(req)]);
  if (acc === undefined || ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu vérifier ton abonnement. Réessaie dans un instant." });
  if (acc.proprietaire) return repondre(res, 409, { erreur: 'proprietaire', message: 'Ton compte est gratuit : rien à payer.' });
  // Jamais deux abonnements pour un vendeur : déjà actif ⇒ on l'envoie gérer.
  if (ligne && abonnementActif(ligne.statut)) return repondre(res, 409, { erreur: 'deja', message: 'Tu es déjà abonné.' });
  // (1er janv. 2027) LA CAISSE EST FERMÉE : rien n'est vendu, rien n'est lu ni écrit chez Stripe.
  if (!paiementsOuverts()) return repondre(res, 503, REFUS_PAIEMENTS_FERMES);
  // (21 déc.) Une offre qui ne se vend pas (l'ancienne `solo` à 15 €) est refusée AVANT tout le reste : rien ne part.
  if (corps && corps.plan != null && corps.plan !== '' && !PLANS_PAYANTS.includes(corps.plan)) return repondre(res, 400, { erreur: 'plan', message: 'Offre inconnue.' });
  // ⚠️ 22 oct. — LES MENTIONS DE L'ÉDITEUR SONT VIDES (mesuré : 10 champs sur
  //    10 à `null` en production) : on n'ouvre RIEN. Même forme que le refus
  //    « prix ≠ CGV » plus bas : un message générique au VENDEUR (ce qui
  //    manque est un réglage du propriétaire, pas son affaire), le détail dans
  //    les journaux et sur la carte « Mon compte » du propriétaire. Fichier
  //    illisible = « pas su » = fermé aussi.
  const manque = mentionsManquantes(await lireMentions());
  if (manque === null || manque.length) {
    console.warn('[stripe] mentions de l’éditeur', manque === null ? 'illisibles' : 'incomplètes (' + manque.map((x) => x.libelle).join(', ') + ')', '— paiement refusé. Geste : remplir public/legal/editeur.js et src/contact.js.');
    return repondre(res, 503, { erreur: 'mentions-legales', message: "Le paiement n'est pas encore ouvert : rien n'a été prélevé. Réessaie plus tard." });
  }
  if (!corps || corps.cgv !== true) return repondre(res, 400, { erreur: 'cgv', message: "Coche « J'accepte les conditions générales de vente » avant de payer." });
  // 22 oct. — LA DEMANDE D'ACCÈS IMMÉDIAT (art. L221-25 C. conso), cochée dans
  //    l'app à côté des CGV, envoyée et rangée comme elles (même date). Sans
  //    elle, un abonné qui se rétracte sous 14 jours est remboursé en entier,
  //    même s'il a utilisé VRM. ⚠️ Ce n'est PAS une renonciation au droit de
  //    rétractation (L221-28 1° exige un service PLEINEMENT exécuté avant la fin
  //    des 14 jours, ce qu'un abonnement mensuel n'est pas, et l'article 5 des
  //    CGV garde ce droit) : il reste, au prorata de la période écoulée.
  if (corps.accesImmediat !== true) return repondre(res, 400, { erreur: 'acces-immediat', message: "Coche « Je demande l'accès immédiat » avant de payer." });
  // (27 déc., Julien : « quand elle prend le paiement, elle accepte bien de prendre les risques ») LE RISQUE LIÉ AUX PLATEFORMES :
  // une case à elle, non précochée, exigée ICI (article 9 des CGV). `undefined` : un écran d'avant cette case ⇒ on dit le geste.
  if (corps.risques !== true) return repondre(res, 400, { erreur: 'risques', message: corps.risques === undefined
    ? (/^(chrome|moz)-extension:\/\//.test(String((req.headers && req.headers.origin) || '')) ? "Mets l'extension VRM à jour, ou abonne-toi sur vrm.center : rien n'a été prélevé." : "Recharge VRM pour voir la nouvelle case, puis paie : rien n'a été prélevé.")
    : "Coche la case sur le risque pour tes comptes de vente avant de payer." });
  // (31 déc.) À la MINUTE : cette date est dans les paramètres envoyés à Stripe, donc dans la clé d'idempotence plus bas ; à la
  // milliseconde, deux touchers simultanés portaient deux clés et ouvraient deux paiements.
  const accepteLe = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
  // (9 nov.) S'abonner directement à Pro : seulement quand son prix est posé
  // (Stripe + `PRIX_PRO_CGV` + CGV) ; sinon rien ne part.
  // (22 déc., grille 10 / 20 / 25 €) `illimite` (25 €) ; `extension` (10 €) ; tout le reste ⇒ 20 € (`pro`, le prix de référence ;
  // plus d'offre à 15 €, un ancien écran qui n'envoie pas d'offre ⇒ 20 €).
  const veutIll = corps.plan === PLAN_ILLIMITE;
  const veutExt = corps.plan === PLAN_EXTENSION;
  const veutPro = !veutExt && !veutIll;
  if (veutExt && !(await offreExtension()).ouvert) return repondre(res, 503, { erreur: 'extension-ferme', message: "L'offre à 9,99 € n'est pas encore ouverte : rien n'a été prélevé." });
  // (23 déc., train 6) eBay dans « Bientôt » ⇒ 24,99 ne se paie pas (la même liste que l'ouverture d'eBay, plan-regle).
  if (veutIll && !illimiteOuvertAuxClients()) return repondre(res, 409, { erreur: 'bientot', raison: 'bientot', message: "L'offre à 24,99 € (Vinted et eBay) arrive avec eBay, bientôt : rien n'a été prélevé." });
  if (veutIll) { const o = await offreIllimite(); if (!o.ouvert && o.raison !== 'prix-different') return repondre(res, 503, { erreur: 'illimite-ferme', message: "L'offre à 24,99 € n'est pas encore ouverte : rien n'a été prélevé." }); }
  // (22 déc., grille) 10 € et 20 € : la PLATEFORME est choisie par LUI avant de payer, parmi celles OUVERTES aux clients
  // (`PLATEFORMES_EXTENSION`), rangée dans les métadonnées de SON abonnement (jamais devinée ; absente ⇒ Vinted, la seule
  // proposée tant qu'eBay est fermé). Ce premier choix est libre (aucune date posée). 25 € : rien à choisir.
  // (24 déc., Julien : « 2 offres à 10 € et 2 offres à 19,99 €, une pour Vinted et une pour eBay ») LE SITE se choisit au
  // paiement (`siteAuPaiement`, plan-regle.js) : une version OUVERTE seulement ; jamais devinée quand il y en a deux.
  const unePf = veutPro || veutExt;
  // (24 déc., train app 7) Le panneau de l'extension vend la version VINTED (« l'extension ne va pas dans eBay ») ; l'extension
  // servie (5.799) n'envoie pas encore le site (son geste arrive au train d'extension) : venue d'une page d'extension (Origin
  // chrome-extension:// ou moz-extension://) SANS site ⇒ Vinted. Depuis l'app, sans site, deux versions ouvertes ⇒ jamais deviné.
  const depuisExtension = /^(chrome|moz)-extension:\/\//.test(String((req.headers && req.headers.origin) || ''));
  const site = siteAuPaiement(veutExt ? PLAN_EXTENSION : PLAN_PRO, unePf ? (corps.plateforme || (depuisExtension ? 'vinted' : '')) : '');
  const plateformeSolo = unePf && site.ok ? site.plateforme : '';
  if (unePf && !site.ok) return repondre(res, 400, { erreur: 'plateforme', raison: site.raison, message: site.raison === 'bientot' ? "Ce site arrive bientôt : choisis la version Vinted. Rien n'a été prélevé." : "Choisis ton site (Vinted ou eBay) avant de payer : rien n'a été prélevé." });
  // Un prix Stripe DIFFÉRENT des CGV n'est pas « fermé » : il va au refus `prix-cgv` plus bas, qui le journalise (le geste du propriétaire).
  if (veutPro) { const o = await offrePro(); if (!o.ouvert && o.raison !== 'prix-different') return repondre(res, 503, { erreur: 'pro-ferme', message: "L'offre à 19,99 € n'est pas encore ouverte : rien n'a été prélevé." }); }
  // (1er déc., lot formule-annuelle) « À l'année, 2 mois offerts » : le prix annuel du plan, seulement s'il est OUVERT
  // (prix Stripe présent et = 10 × le mois). Sinon rien ne part — jamais un mensuel à la place de l'annuel demandé.
  const veutAnnuel = corps.intervalle === 'annuel';
  if (corps.intervalle != null && corps.intervalle !== 'annuel' && corps.intervalle !== 'mensuel') return repondre(res, 400, { erreur: 'intervalle', message: 'Formule inconnue.' });
  let annuel = null;
  if (veutAnnuel) {
    annuel = await offreAnnuelle(veutExt ? PLAN_EXTENSION : (veutIll ? PLAN_ILLIMITE : PLAN_PRO));
    if (!annuel.ouvert) return repondre(res, 503, { erreur: 'annuel-ferme', message: "La formule annuelle n'est pas encore ouverte : rien n'a été prélevé." });
  }
  const prix = veutExt ? await lirePrixExtension() : (veutIll ? await lirePrixIllimite() : await lirePrixPro());
  if (!prix) return repondre(res, 503, { erreur: 'prix', message: "Le prix de l'abonnement est introuvable chez Stripe." });
  // Le prix que Stripe facturerait n'est pas celui des CGV qu'il vient
  // d'accepter : on n'ouvre RIEN (voir `PRIX_CGV`). Le propriétaire le lit dans
  // les journaux et sur sa carte « Mon compte », avec le geste.
  if (veutExt ? !prixExtensionConforme(prix) : (veutIll ? !prixIllimiteConforme(prix) : !prixProConforme(prix))) {
    const cleP = veutExt ? CLE_PRIX_EXTENSION : (veutIll ? CLE_PRIX_ILLIMITE : prixProCle());
    const cP = veutExt ? PRIX_EXTENSION_CENTIMES : (veutIll ? PRIX_ILLIMITE_CENTIMES : PRIX_CGV.centimes);
    console.warn('[stripe] prix « ' + cleP + ' » =', prixTexte(prix), '≠ CGV', prixTexte({ ...PRIX_CGV, centimes: cP }), '— paiement refusé. Geste : Stripe → Produits → ajouter un prix de', eurosLisibles(cP), 'par mois, clé de recherche « ' + (veutExt ? CLE_PRIX_EXTENSION : (veutIll ? CLE_PRIX_ILLIMITE : PRIX_CLE)) + ' », « transférer la clé ».');
    // ⚠️ Ce refus ne part JAMAIS au propriétaire (il a répondu 409 plus haut) :
    //    c'est un VENDEUR qui le lit. Il ne nomme donc pas le montant réglé chez
    //    Stripe (9,99 € à côté de CGV à 12,99 € : un prix qu'il ne paiera pas,
    //    et un réglage interne qui ne le regarde pas). Le détail reste dans les
    //    journaux ci-dessus et sur la carte « Mon compte » du propriétaire.
    return repondre(res, 503, { erreur: 'prix-cgv', message: "Le paiement n'est pas encore ouvert : rien n'a été prélevé. Réessaie plus tard." });
  }
  // (16 nov., H19) Stripe RELU avant d'ouvrir : un abonnement vivant, ou un paiement qui vient
  // d'aboutir ⇒ refus ; une autre session encore ouverte (autre onglet) ⇒ expirée. Pas su ⇒ rien.
  let sessionsVues = 0;
  { const v = await verrouCheckout({ stripe: stripeApi, owner: u.id, client: (ligne && ligne.client_stripe) || '', email: u.email ? normEmail(u.email) : '' });
    if (!v.ok) { const m = MESSAGES_VERROU[v.raison] || MESSAGES_VERROU['pas-su']; return repondre(res, m.status, { erreur: m.erreur, message: m.message }); }
    sessionsVues = v.vues; }
  // (22 déc., TVA) LE CLIENT STRIPE AVANT LA SESSION, avec le pied de ses factures : ainsi la PREMIÈRE facture (finalisée au
  // paiement, avant tout webhook) porte déjà « TVA non applicable, art. 293 B du CGI », sans réglage dans le tableau de bord.
  // Retrouvé (même e-mail ET métadonnée owner = lui) ou créé (clé d'idempotence par vendeur) ; pas su ⇒ l'ancienne voie
  // (`customer_email`), le webhook pose alors le pied des factures suivantes. Un nouveau client est relu par le verrou.
  const clientPrepare = (ligne && ligne.client_stripe) ? null : await clientAvecPied(u);
  if (clientPrepare) {
    const v2 = await verrouCheckout({ stripe: stripeApi, owner: u.id, client: clientPrepare, email: '' });
    if (!v2.ok) { const m = MESSAGES_VERROU[v2.raison] || MESSAGES_VERROU['pas-su']; return repondre(res, m.status, { erreur: m.erreur, message: m.message }); }
    sessionsVues = v2.vues;
  } else if (ligne && ligne.client_stripe) await piedDuClient(ligne.client_stripe);
  // Essai gratuit de ESSAI_JOURS jours (3 depuis le 15 déc., api/_lib/essai-regle.js) — UNE seule fois par e-mail ET
  // par compte Vinted. Un essai déjà commencé garde SA fin : elle est posée par Stripe à sa souscription, jamais réécrite.
  // `false` = éligible ; `true` = déjà utilisé ; `null` = pas su ⇒ pas d'essai.
  // ⚠️⚠️ (20 déc., Julien) L'ESSAI EST SANS CARTE, sur le serveur (route `essai-sans-carte`) : la session de paiement
  //    n'ouvre plus d'essai chez Stripe (on paie ce qu'on a choisi, dès aujourd'hui). Un essai Stripe déjà en cours garde
  //    sa fin (posée par Stripe à sa souscription, jamais réécrite).
  const idsVinted = [];
  const avecEssai = false;
  const langueStripe = ['fr', 'en', 'es', 'it', 'de'].includes(corps.langue) ? corps.langue : 'fr';
  const params = {
    mode: 'subscription',
    line_items: [{ price: annuel ? annuel.id : prix.id, quantity: 1 }],
    success_url: `${APP_URL}/?tab=settings&vue=abonnement&abonnement=merci`,
    // (29 déc., revue abonnement) « ← » de Stripe : l'offre choisie revient avec lui (captée par capterOffreDeLAdresse), jamais perdue.
    cancel_url: `${APP_URL}/?tab=settings&vue=abonnement&abonnement=annule${['extension', 'pro', 'illimite'].includes(corps.plan) ? `&offre=${corps.plan}` : ''}`,
    client_reference_id: u.id,
    // (24 déc., retractation) La preuve du consentement : version des CGV, date, LANGUE de la case et identifiant de SON texte.
    metadata: { owner: u.id, app: 'vrm', cgv_version: CGV_VERSION, cgv_acceptees_le: accepteLe, acces_immediat_demande_le: accepteLe, cgv_langue: langueStripe, cgv_case: CASE_CGV_TEXTE, ...metaRisques({ langue: langueStripe, le: accepteLe }) },
    subscription_data: {
      // (23 déc., prix gelé) `vrm_plan` : l'offre achetée, rangée sur l'abonnement. Si Julien change un jour le prix d'une offre
      // (clé de recherche transférée au nouveau prix), l'ancien prix perd sa clé : le plan se relit d'ici
      // (planDeLAbonnement), l'abonné garde SON prix ET son offre (audit-pause-abonnement, Z).
      metadata: { owner: u.id, app: 'vrm', cgv_version: CGV_VERSION, cgv_acceptees_le: accepteLe, acces_immediat_demande_le: accepteLe, cgv_langue: langueStripe, cgv_case: CASE_CGV_TEXTE, ...metaRisques({ langue: langueStripe, le: accepteLe }),
        vrm_plan: veutExt ? PLAN_EXTENSION : (veutIll ? PLAN_ILLIMITE : PLAN_PRO),
        ...(plateformeSolo ? { [META_PLATEFORME]: plateformeSolo } : {}),
        ...(avecEssai ? { essai: ESSAI_METADONNEE, essai_email: normEmail(u.email), essai_vinted: idsVinted.join(',') } : {}) },
      ...(avecEssai ? { trial_period_days: ESSAI_JOURS } : {}),
    },
    // (7 déc., accueil-parfait) La page de paiement de Stripe dans la langue de VRM (fr, en, es, it, de ; sinon fr).
    locale: langueStripe,
    // ⚠️ LES CGV SE FONT ACCEPTER AVANT DE PAYER (5 octobre). Un abonnement
    //    vendu en ligne sans case « j'accepte les conditions de vente » n'a pas
    //    de CGV opposables : la case est OBLIGATOIRE (`required`), Stripe
    //    refuse le paiement tant qu'elle n'est pas cochée, et le lien mène à
    //    NOS CGV (public/legal/cgv.html), pas à un texte générique.
    // ⚠️ Stripe exige en plus l'adresse des conditions dans son tableau de bord
    //    (Paramètres → Détails publics). Tant qu'elle manque, il refuse d'ouvrir
    //    le paiement — c'est dit plus bas, jamais contourné en retirant la case.
    consent_collection: { terms_of_service: 'required' },
    custom_text: { terms_of_service_acceptance: { message: (CASE_CGV_STRIPE[langueStripe] || CASE_CGV_STRIPE.fr)(`${APP_URL}/legal/cgv.html`) },
      submit: { message: (MESSAGE_PAIEMENT_STRIPE[langueStripe] || MESSAGE_PAIEMENT_STRIPE.fr)(!!annuel) } },
    // (22 déc., TVA) L'adresse de facturation est OBLIGATOIRE (le pays du client : la preuve de la règle de TVA, et le
    // refus des particuliers du Royaume-Uni au webhook) ; le n° de TVA d'un professionnel se saisit s'il le veut.
    billing_address_collection: 'required',
    tax_id_collection: { enabled: true },
  };
  const clientSession = (ligne && ligne.client_stripe) || clientPrepare;
  if (clientSession) { params.customer = clientSession; params.customer_update = { name: 'auto', address: 'auto' }; }
  else if (u.email) params.customer_email = u.email;
  // (24 déc., prix garanti — Julien : « Oui, fais-le ») LA MARQUE « prix garanti à vie », posée ICI par le serveur sur
  // l'abonnement (jamais lue du corps de la requête) : premier abonnement pendant le lancement ⇒ '1' ; déjà abonné une fois
  // (sa ligne porte un client Stripe, ou Stripe montre un ancien abonnement de ce client) ⇒ '0' `reprise` : une résiliation
  // suivie d'un nouvel abonnement fait perdre la garantie. Pas su ⇒ rien n'ouvre (503). Règle : api/_lib/prix-garanti.js.
  {
    let dejaAbonne = !!(ligne && ligne.client_stripe);
    if (!dejaAbonne && clientSession) {
      const l = await stripeApi('GET', 'subscriptions', { customer: clientSession, status: 'all', limit: 1 }).catch(() => null);
      dejaAbonne = l && l.ok && l.data && Array.isArray(l.data.data) ? l.data.data.length > 0 : null;
    }
    const marque = marqueALaSouscription({ dejaAbonne });
    if (!marque) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu vérifier ton abonnement. Réessaie dans un instant." });
    Object.assign(params.subscription_data.metadata, marque);
    params.metadata[META_PRIX_GARANTI] = marque[META_PRIX_GARANTI];
    if (marque[META_PRIX_GARANTI] === '1') params.custom_text.submit.message += ' ' + (PHRASE_PRIX_GARANTI_STRIPE[langueStripe] || PHRASE_PRIX_GARANTI_STRIPE.fr);
  }
  // (15 nov.) L'AVANTAGE D'UN CODE PARTENAIRE (éteint par défaut : aucun coupon posé) : le coupon
  // que Julien a choisi pour ce partenaire, seulement pour un PREMIER abonnement. Pas su ⇒ rien n'ouvre.
  // (1er déc., lot formule-annuelle) À l'ANNÉE : ni coupon partenaire, ni −10 % du filleul. Ces remises sont écrites « sur
  // le 1er mois » ; posées sur une facture annuelle, elles retireraient 10 % d'une année entière — une autre règle, que
  // Julien n'a pas décidée. L'app le dit à côté du choix ; le mensuel garde sa remise. Le parrain garde ses 20 % (règle
  // inchangée : 20 % de chaque facture réellement payée).
  if (veutAnnuel) { params.metadata.vrm_formule = 'annuel'; params.subscription_data.metadata.vrm_formule = 'annuel'; }
  // (23 déc.) Le coupon du premier paiement : LA règle partagée avec l'écran (`remisePremierPaiement`, offres-serveur.js) —
  // une remise, la meilleure (partenaire, filleul, code, bienvenue), jamais à l'année ni pour un client qui revient.
  const remise1 = await remisePremierPaiement({ clientStripe: !!(ligne && ligne.client_stripe), annuel: veutAnnuel, partenaire: () => couponDuFilleul(u.id), filleul: () => remiseFilleul(u.id), codePartenaire: () => remiseCodePartenaire(u.id), stripeApi, places: () => placesLancement(stripeApi) });
  if (remise1 && remise1.pasSu) return repondre(res, 503, { erreur: 'base-injoignable', message: remise1.pasSu === 'filleul' ? "Je n'ai pas pu vérifier ton parrainage. Réessaie dans un instant." : remise1.pasSu === 'code' ? "Je n'ai pas pu vérifier ton code. Réessaie dans un instant." : "Je n'ai pas pu vérifier ton abonnement. Réessaie dans un instant." });
  if (remise1) {
    params.discounts = [{ coupon: remise1.coupon }];
    if (remise1.source === 'partenaire') params.metadata.partenaire_coupon = remise1.coupon;
    else if (remise1.source === 'code') { params.metadata.partenaire_remise = remise1.coupon; params.subscription_data.metadata.partenaire_remise = remise1.coupon; }
    else if (remise1.source === 'parrainage') { params.metadata.parrainage_remise = remise1.coupon; params.subscription_data.metadata.parrainage_remise = remise1.coupon; }
    else { params.metadata.lancement_remise = remise1.coupon; params.subscription_data.metadata.lancement_remise = remise1.coupon; }
  }
  // Un double clic ne crée pas deux sessions (même clé dans la même minute).
  // (11 nov., M55) Les PARAMÈTRES dans la clé (Solo ou Pro, essai) : deux clics
  // différents dans la même minute ne rejouent plus une clé avec d'autres
  // paramètres (Stripe répondait 400, affiché « panne » 502).
  // (31 déc.) Et le nombre de ses sessions déjà vues : un nouvel essai dans la même minute (la précédente vient d'être expirée)
  // ouvre une session NEUVE, jamais la réponse rejouée d'une session expirée.
  const cle = `vrm-co-${u.id}-${Math.floor(Date.now() / 60000)}-${sessionsVues}-${empreinte(JSON.stringify(params)).slice(0, 12)}`;
  let r = await stripeApi('POST', 'checkout/sessions', params, cle);
  // ⛔⛔ (24 déc., claude/retractation-24dec) PLUS DE PAIEMENT SANS LA CASE DE STRIPE. Ce repli existait depuis le 6 octobre :
  //    quand l'adresse des conditions manque dans le tableau de bord de Stripe (Paramètres → Détails publics), Stripe refuse
  //    d'afficher la case et donc d'ouvrir la session ; le repli rouvrait alors le paiement SANS `consent_collection`, en
  //    s'appuyant sur les cases cochées dans VRM. Or la case de Stripe porte désormais LE consentement complet (accès immédiat,
  //    part non écoulée dans les 14 jours, fin de période sans remboursement) et sa preuve (`consent.terms_of_service` de la
  //    session) ; l'extension paie par cette même route. Sans elle, ON REFUSE : rien n'est créé, rien n'est prélevé, et le
  //    geste du propriétaire est journalisé. Tenu par scripts/audit-retractation.cjs (et sa mutation « repli rouvert »).
  const erreurStripe = String((r.data && r.data.error && r.data.error.message) || '');
  if (!r.ok && /terms of service/i.test(erreurStripe)) {
    console.warn('[stripe] case CGV de Stripe indisponible — paiement REFUSÉ (jamais ouvert sans la case). Geste : Stripe → Paramètres → Détails publics → Conditions d’utilisation =', `${APP_URL}/legal/cgv.html`);
    return repondre(res, 503, { erreur: 'case-cgv-stripe', message: "Le paiement n'est pas encore ouvert : rien n'a été prélevé. Réessaie plus tard." });
  }
  if (!r.ok || !r.data.url) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas pu ouvrir le paiement. Réessaie dans un instant." });
  return repondre(res, 200, { url: r.data.url });
}

// (23 déc., lancement) Les prix proposés dans le portail : ceux que l'app vend AUJOURD'HUI (mêmes portes que `changer-plan`),
// mensuels et annuels, avec leur produit relu chez Stripe. Rien d'ouvert ⇒ null.
// (23 déc., lancement) La descente prévue de SON abonnement : la phase à venir de son calendrier, son plan lu du PRIX (la même
// règle que le webhook, `planDeLAbonnement`). `null` = rien de prévu ou pas su.
async function prochainChangementDe(sub) {
  const r = await stripeApi('GET', `subscription_schedules/${encodeURIComponent(idSchedule(sub))}`, { 'expand[]': 'phases.items.price' });
  if (!r || !r.ok || !r.data) return null;
  const ph = phaseAVenir(r.data);
  if (!ph) return null;
  const prixObj = ph.prix.recurring ? ph.prix : await stripeApi('GET', `prices/${encodeURIComponent(ph.prix.id)}`).then((x) => (x && x.ok ? x.data : null));
  if (!prixObj) return null;
  const meta = (r.data.phases.find((x) => Number(x.start_date) * 1000 === ph.le) || {}).metadata || {};
  const lu = planDeLAbonnement({ items: { data: [{ id: 'si', quantity: 1, price: prixObj }] }, metadata: { ...(sub.metadata || {}), ...meta } }, optsPlan());
  // (23 déc., audit prix-avant-paiement A2) Le montant DU PRIX STRIPE de la phase à venir (centimes, euros seulement), pas une table de
  // l'app : un abonnement à l'année passe à un prix annuel, « 9,99 € » serait faux. Inconnu ⇒ null (l'app dit la phrase sans prix).
  const montant = Number.isInteger(prixObj.unit_amount) && String(prixObj.currency || '').toLowerCase() === 'eur' ? prixObj.unit_amount : null;
  return lu.plan ? { plan: lu.plan, le: new Date(ph.le).toISOString(), intervalle: (prixObj.recurring && prixObj.recurring.interval) || null, montant } : null;
}
async function prixOuvertsPortail() {
  const ids = [];
  const [ext, pro, anExt, anPro] = await Promise.all([offreExtension(), offrePro(), offreAnnuelle(PLAN_EXTENSION), offreAnnuelle(PLAN_PRO)]);
  for (const o of [ext, pro, anExt, anPro]) if (o && o.ouvert && o.id) ids.push(o.id);
  if (illimiteOuvertAuxClients()) {
    const [ill, anIll] = await Promise.all([offreIllimite(), offreAnnuelle(PLAN_ILLIMITE)]);
    for (const o of [ill, anIll]) if (o && o.ouvert && o.id) ids.push(o.id);
  }
  const lus = await Promise.all(ids.map((id) => stripeApi('GET', `prices/${encodeURIComponent(id)}`)));
  return lus.map((r) => (r && r.ok && r.data && r.data.id && r.data.active !== false ? { id: r.data.id, product: r.data.product } : null)).filter(Boolean);
}
async function configurationPortailVrm() {
  // (1er janv. 2027) Caisse fermée : le portail reste ouvert (carte, factures, résilier), sans changement d'offre.
  if (!paiementsOuverts()) return assurerConfigurationPortail({ sansOffres: true, retour: `${APP_URL}/?tab=settings&vue=abonnement`, stripeApi });
  const prix = await prixOuvertsPortail();
  if (!prix.length) return null;
  return assurerConfigurationPortail({ prix, retour: `${APP_URL}/?tab=settings&vue=abonnement`, stripeApi });
}

async function portail(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: "Le paiement n'est pas encore branché." });
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Réessaie dans un instant." });
  if (!ligne || !ligne.client_stripe) return repondre(res, 404, { erreur: 'aucun', message: "Tu n'as pas encore d'abonnement." });
  // (1er déc., lot formule-annuelle) `?flux=formule` : la page de gestion ouvre DIRECTEMENT le changement d'offre de SON
  // abonnement (Mensuel ⇄ Annuel, Solo ⇄ Pro), tel que Julien l'a réglé dans le portail Stripe. Son abonnement est relu
  // (le sien, vivant) ; pas su ⇒ la page de gestion ordinaire.
  const corpsP = await lireCorpsJson(req).catch(() => null);
  const flux = (req.query && req.query.flux) || (corpsP && corpsP.flux);
  const sessionPortail = { customer: ligne.client_stripe, return_url: `${APP_URL}/?tab=settings&vue=abonnement` };
  if (flux === 'formule' && paiementsOuverts() && ligne.abonnement_stripe && abonnementActif(ligne.statut)) {
    const sub = await abonnementStripeDe(ligne);
    if (sub && sub.id) sessionPortail.flow_data = { type: 'subscription_update', subscription_update: { subscription: sub.id } };
  }
  // (23 déc., lancement) LA CONFIGURATION DU PORTAIL : seulement les prix ACTUELS de la grille, OUVERTS (aucun prix archivé,
  // aucune offre fermée — l'offre à 24,99 € attend eBay), descentes en fin de période. Pas su ⇒ la configuration par défaut.
  const configuration = await configurationPortailVrm().catch(() => null);
  if (configuration) sessionPortail.configuration = configuration;
  let r = await stripeApi('POST', 'billing_portal/sessions', sessionPortail);
  // Le portail n'a pas le changement d'offre réglé (Julien ne l'a pas encore activé) : la page ordinaire.
  if ((!r.ok || !r.data.url) && sessionPortail.flow_data) r = await stripeApi('POST', 'billing_portal/sessions', { customer: ligne.client_stripe, return_url: sessionPortail.return_url });
  if (!r.ok || !r.data.url) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas pu ouvrir la page de gestion. Réessaie dans un instant." });
  return repondre(res, 200, { url: r.data.url });
}

// ── SOLO : LA PLATEFORME QUI VEND (19 déc., offres 20/25 — remplace le compte vendeur du 9 nov.) ─────────
// POST { plateforme: 'vinted'|'leboncoin'|'ebay'|'vestiaire' } : le vendeur CHOISIT la plateforme de son Solo
// (Paramètres → Abonnement). Jamais devinée : la seule écriture est ce toucher. Rangée dans les MÉTADONNÉES de SON
// abonnement Stripe (`vrm_plateforme_solo`, `_le`) ; le webhook la recopie dans `abonnements.comptes_vendeurs`.
//   · l'abonnement est le sien (client relu chez Stripe) et c'est un Solo sûr ;
//   · premier choix libre, puis un changement tous les 30 jours (dit avec la date).
// Rien n'est lu des comptes : TOUS ses comptes de la plateforme vendent (Kops = Vinted).
const RIEN_CHANGE = "rien n'a changé, rien n'a été prélevé";
async function compteVendeur(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  const corps = await lireCorpsJson(req);
  if (corps && (corps.action === 'ajouter-sup' || corps.action === 'retirer-sup')) return repondre(res, 410, { erreur: 'compte-sup-retire', message: `Solo comprend désormais tous tes comptes de ta plateforme : ${RIEN_CHANGE}.` });
  if (corps && corps.plateforme === 'pro') return repondre(res, 409, { erreur: 'pro-illimite', message: 'En Pro, toutes tes plateformes vendent : rien à choisir.' });
  const plateforme = String((corps && corps.plateforme) || '');
  if (!plateformeValide(plateforme)) return repondre(res, 400, { erreur: 'plateforme', message: 'Choisis Vinted, Leboncoin, eBay ou Vestiaire Collective.' });
  const nomP = NOMS_PLATEFORMES_SOLO[plateforme];
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: "Le paiement n'est pas encore branché : rien à choisir." });
  const [acc, ligne] = await Promise.all([accesDe(req), ligneDe(req)]);
  if (acc === undefined || ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Rien n'a changé ; réessaie dans un instant." });
  if (acc.proprietaire) return repondre(res, 409, { erreur: 'proprietaire', message: 'Ton compte a tout : toutes tes plateformes vendent.' });
  const sub = await abonnementStripeDe(ligne);
  if (!sub) return repondre(res, 409, { erreur: 'aucun', message: "Je ne trouve pas ton abonnement chez Stripe : rien n'a changé." });
  const lu = planDeLAbonnement(sub, optsPlan());
  if (lu.plan === PLAN_ILLIMITE) return repondre(res, 409, { erreur: 'pro', message: 'Ton offre comprend toutes tes plateformes : rien à choisir.' });
  // (22 déc., Julien : « 10 € et 20 €, une seule plateforme au choix ; 25 € les deux ») Les offres à UNE plateforme
  // (`PLANS_UNE_PLATEFORME`) : SA plateforme parmi celles OUVERTES aux clients (`PLATEFORMES_EXTENSION` : Vinted seul tant
  // qu'eBay est fermé), sur SON toucher CONFIRMÉ (`confirme: true`), rangée dans la métadonnée de SON abonnement Stripe
  // (jamais par le navigateur), mêmes 30 jours entre deux changements.
  const unePf = PLANS_UNE_PLATEFORME.includes(lu.plan);
  if (unePf && !PLATEFORMES_EXTENSION.includes(plateforme)) return repondre(res, 409, { erreur: 'extension', message: `Ton offre couvre une plateforme au choix parmi : ${PLATEFORMES_EXTENSION.map((x) => NOMS_PLATEFORMES_SOLO[x]).join(', ')}. ${RIEN_CHANGE}. Pour plusieurs plateformes : l'offre à 24,99 €.` });
  if (unePf && corps.confirme !== true && corps.apercu !== true) return repondre(res, 400, { erreur: 'confirmation', message: `Confirme le passage à ${nomP} : ${RIEN_CHANGE}.` });
  if (lu.plan !== PLAN_SOLO && !unePf) return repondre(res, 409, { erreur: 'plan', message: `Ton abonnement a été souscrit avant cette offre : toutes tes plateformes vendent, ${RIEN_CHANGE}.` });
  if (lu.plateforme === plateforme) return repondre(res, 200, { ok: true, inchange: true, plateformeSolo: plateformeApp(lu) });
  const attendre = lu.plateforme ? prochainChangement(lu.plateformeLe) : null;
  if (attendre) return repondre(res, 429, { erreur: 'trop-tot', prochainChangement: attendre, message: `Tu as changé de plateforme il y a moins de 30 jours : prochain changement possible le ${new Date(attendre).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}. Pour vendre sur Vinted et eBay dès maintenant : Elite (24,99 €).` });
  const le = new Date().toISOString();
  // (26 déc., ro-prorata) L'aperçu d'un changement de site : rien à payer, le même prix à la même date ; rien n'est écrit.
  if (corps.apercu === true) {
    const it = sub.items && sub.items.data && sub.items.data[0], f = finPeriodeS(sub), leF = f ? new Date(f * 1000).toISOString() : null, arrete = !!(sub.cancel_at_period_end || sub.cancel_at);
    const p = prochainMontant(sub, it && it.price, leF);
    return repondre(res, 200, { ok: true, apercu: { sens: 'site', plan: lu.plan, site: plateforme, siteActuel: lu.plateforme || null, aujourdhui: 0, prochain: arrete || !leF ? null : { centimes: p.centimes, le: leF, remise: p.remise }, arretLe: arrete ? leF : null,
      // Le premier choix reste libre ; un CHANGEMENT bloque le suivant 30 jours.
      suivantLe: lu.plateforme ? prochainChangement(le) : null } });
  }
  // Le premier choix (aucune plateforme rangée) ne pose pas de date : il reste libre ; chaque CHANGEMENT la pose.
  const meta = lu.plateforme ? { [META_PLATEFORME]: plateforme, [META_PLATEFORME + '_le']: le, [META_PLATEFORME + '_avant']: lu.plateforme } : { [META_PLATEFORME]: plateforme };
  const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { metadata: meta }, `vrm-pf-${u.id}-${plateforme}-${Math.floor(Date.now() / 60000)}`);
  if (!r.ok || !r.data) return repondre(res, 502, { erreur: 'stripe', message: `Stripe n'a pas enregistré ${nomP} : rien n'a changé. Réessaie dans un instant.` });
  const relu = planDeLAbonnement(r.data, optsPlan());
  if (relu.plateforme !== plateforme) return repondre(res, 502, { erreur: 'stripe', message: `Stripe n'a pas enregistré ${nomP} : rien n'a changé. Réessaie dans un instant.` });
  // (26 déc., acces-matrice) Rangé tout de suite, comme Résilier : l'écran dit eBay, la porte des gestes aussi (sans attendre le
  // webhook, qui le refera ; raté ici ⇒ sans gravité).
  await ecrireStatut(u.id, ligneDeLAbonnement(r.data, !!r.data.livemode), Math.floor(Date.now() / 1000), { provisoire: true }).catch(() => {});
  return repondre(res, 200, { ok: true, plateformeSolo: plateformeApp(relu) });
}

// ── SOLO ⇄ PRO, AVEC PRORATA (9 nov.) ───────────────────────────────────────
// POST { plan: 'pro' | 'solo', cgv: true } : change le PRIX de SON abonnement
// (un seul article) ; Stripe calcule le prorata (`create_prorations`). Pro ne
// s'ouvre que quand son prix est posé (`offrePro`). Les CGV de la nouvelle offre
// s'acceptent dans VRM avant (case cochée), datées dans les métadonnées.
async function changerPlan(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  const corps = await lireCorpsJson(req);
  // (21 déc., décision finale) Vers Extension ou Tout VRM seulement (plus d'offre à 15 €).
  const cible = corps && PLANS_PAYANTS.includes(corps.plan) ? corps.plan : '';
  if (!cible) return repondre(res, 400, { erreur: 'plan', message: 'Offre inconnue.' });
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: "Le paiement n'est pas encore branché." });
  const [acc, ligne] = await Promise.all([accesDe(req), ligneDe(req)]);
  if (acc === undefined || ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Rien n'a changé ; réessaie dans un instant." });
  if (acc.proprietaire) return repondre(res, 409, { erreur: 'proprietaire', message: 'Ton compte est Pro, gratuit : rien à changer.' });
  // (23 déc., lancement) `garder: true` : GARDER son offre actuelle (annuler une descente prévue) — rien de nouveau n'est accepté
  // ni prélevé, la case des CGV n'est pas redemandée ; seulement vers SON plan actuel (vérifié plus bas).
  const garder = !!(corps && corps.garder === true);
  // (26 déc., ro-prorata — Julien : « mets aussi le prorata, si une personne change l'abonnement ») `apercu: true` : COMBIEN ÇA COÛTE,
  // lu de Stripe avec les paramètres du vrai changement — rien n'est écrit, aucune case à cocher pour regarder.
  const apercu = !!(corps && corps.apercu === true && !garder);
  // (1er janv. 2027) Caisse fermée : aucun changement d'offre (une montée prélève) ; « Garder mon offre » ne vend rien et reste permis.
  if (!garder && !paiementsOuverts()) return repondre(res, 503, REFUS_PAIEMENTS_FERMES);
  if (!corps || (corps.cgv !== true && !garder && !apercu)) return repondre(res, 400, { erreur: 'cgv', message: "Coche « J'accepte les conditions générales de vente » avant de changer d'offre." });
  let prix;
  if (cible === PLAN_PRO) {
    const pro = await offrePro({ brut: garder });
    if (!pro.ouvert) return repondre(res, 503, { erreur: 'pro-ferme', message: "L'offre Pro n'est pas encore ouverte : rien n'a changé, rien n'a été prélevé." });
    prix = await lirePrixPro();
    if (!prix || !prixProConforme(prix)) return repondre(res, 503, { erreur: 'pro-ferme', message: "L'offre Pro n'est pas encore ouverte : rien n'a changé, rien n'a été prélevé." });
  } else if (cible === PLAN_EXTENSION) {
    prix = await lirePrixExtension();
    if (!prix || !prixExtensionConforme(prix)) return repondre(res, 503, { erreur: 'extension-ferme', message: "L'offre Starter n'est pas encore ouverte : rien n'a changé, rien n'a été prélevé." });
  } else if (cible === PLAN_ILLIMITE) {
    if (!illimiteOuvertAuxClients()) return repondre(res, 409, { erreur: 'bientot', raison: 'bientot', message: "L'offre à 24,99 € (Vinted et eBay) arrive avec eBay, bientôt : rien n'a été prélevé." });
    // (22 déc., grille) 25 € : Vinted et eBay.
    prix = await lirePrixIllimite();
    if (!prix || !prixIllimiteConforme(prix)) return repondre(res, 503, { erreur: 'illimite-ferme', message: "L'offre à 24,99 € n'est pas encore ouverte : rien n'a changé, rien n'a été prélevé." });
  }
  const sub = await abonnementStripeDe(ligne);
  if (!sub) return repondre(res, 409, { erreur: 'aucun', message: "Je ne trouve pas ton abonnement chez Stripe : rien n'a changé." });
  // (23 déc.) Une pause prévue ou en cours : on ne change pas d'offre sous une pause (sa facture serait annulée) — reprendre d'abord.
  if (pauseDe(sub)) return repondre(res, 409, { erreur: 'pause', message: "Ton abonnement a une pause prévue ou en cours : reprends-le d'abord, puis change d'offre. Rien n'a changé." });
  const lu = planDeLAbonnement(sub, optsPlan());
  if (!lu.articleId) return repondre(res, 409, { erreur: 'article', message: "Ton abonnement a une forme que je ne sais pas changer : rien n'a changé. Écris-nous." });
  // (1er déc., lot formule-annuelle) Un abonnement À L'ANNÉE change d'offre en restant à l'année (le prix annuel du plan
  // visé, s'il est ouvert) — jamais basculé en mensuel en silence.
  // (26 déc., ro-prorata) `intervalle: 'annuel' | 'mensuel'` : changer de RYTHME en gardant son offre (l'un ou l'autre, jamais les deux
  // à la fois : le montant doit rester lisible). Au mois → à l'année : tout de suite, au prorata ; à l'année → au mois : à la fin de
  // l'année payée (la règle de changement-offre.js).
  const actuel = prixDeLAbonnement(sub);
  const ivActuel = (actuel && actuel.intervalle) || 'month';
  const ivDemande = corps.intervalle === 'annuel' ? 'year' : corps.intervalle === 'mensuel' ? 'month' : null;
  if (corps.intervalle != null && !ivDemande) return repondre(res, 400, { erreur: 'intervalle', message: 'Formule inconnue.' });
  if (ivDemande && ivDemande !== ivActuel && lu.plan !== cible) return repondre(res, 400, { erreur: 'intervalle', message: "Change d'abord d'offre, puis de rythme (au mois, à l'année) : rien n'a changé." });
  const intervalleCible = ivDemande || ivActuel;
  if (intervalleCible === 'year') {
    const an = await offreAnnuelle(cible, { brut: garder });
    if (!an.ouvert) return repondre(res, 503, { erreur: 'annuel-ferme', message: "Cette offre n'existe pas encore à l'année : rien n'a changé, rien n'a été prélevé." });
    prix = { id: an.id, centimes: an.centimes, devise: an.devise };
  }
  const le = new Date().toISOString();
  // (19 déc., offres 20/25) Vers Solo : la plateforme choisie par LUI dans la même feuille (`corps.plateforme`),
  // rangée avec le changement ; absente ⇒ celle d'avant (rangée), sinon « pas choisie » (rien bridé, il la choisit ensuite).
  const pfSolo = cible === PLAN_SOLO && plateformeValide(corps.plateforme) && corps.plateforme !== lu.plateforme ? String(corps.plateforme) : '';
  // (23 déc., lancement — Julien : « si j'augmente, toutes les fonctionnalités payées ; si je redescends, je perds ce que
  // j'avais ») MONTÉE : immédiate, appliquée seulement si le prorata est PAYÉ ; DESCENTE : à la fin de la période payée
  // (calendrier Stripe) ; même offre avec une descente prévue : la descente est annulée. La règle : api/_lib/changement-offre.js.
  if (garder && lu.plan !== cible) return repondre(res, 400, { erreur: 'garder', message: "« Garder mon offre » ne change pas d'offre : rien n'a changé." });
  // (24 déc., Julien : « 2 offres à 10 € et 2 offres à 19,99 €, une pour Vinted et une pour eBay ») Vers une offre à UN site :
  // Essentiel ⇄ Tout VRM GARDE le site de son abonnement (changer de site : « Changer de site », une fois tous les 30 jours,
  // route `compte-vendeur`) ; sans site rangé (venant de 24,99 €, ou d'un ancien abonnement), il le choisit ICI — une version
  // ouverte, jamais devinée quand il y en a deux (`siteAuPaiement`). Refusé ⇒ rien n'est envoyé à Stripe.
  let pfUne = '';
  if (PLANS_UNE_PLATEFORME.includes(cible) && !garder) {
    const garde = PLANS_UNE_PLATEFORME.includes(lu.plan) && lu.plateforme && PLATEFORMES_EXTENSION.includes(lu.plateforme) ? lu.plateforme : '';
    if (garde && corps.plateforme && String(corps.plateforme) !== garde) return repondre(res, 409, { erreur: 'site', message: `Ton offre est sur ${NOMS_PLATEFORMES_SOLO[garde]} : change d'abord de site (« Changer de site »), puis d'offre. Rien n'a changé.` });
    if (!garde) {
      const s = siteAuPaiement(cible, corps.plateforme);
      if (!s.ok) return repondre(res, 400, { erreur: 'plateforme', raison: s.raison, message: s.raison === 'bientot' ? "Ce site arrive bientôt : choisis la version Vinted. Rien n'a changé." : "Choisis ton site (Vinted ou eBay) : rien n'a changé." });
      pfUne = s.plateforme;
    }
  }
  const sens = sensChangement({ planActuel: lu.plan, intervalleActuel: actuel && actuel.intervalle, planCible: cible, intervalleCible }) || (lu.prixId && lu.prixId === prix.id ? 'meme' : 'monte');
  // Un abonnement déjà résilié (il s'arrête à la fin de la période) ne « descend » pas : la descente le ferait repartir.
  const arrete = !!(sub.cancel_at_period_end || sub.cancel_at);
  if (arrete && sens === 'descend') return repondre(res, 409, { erreur: 'resilie', message: "Ton abonnement est résilié : reprends-le d'abord, puis change d'offre. Rien n'a changé." });
  const finS = finPeriodeS(sub), debutS = Number(sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].current_period_start) || 0;
  const prixCible = { id: prix.id, unit_amount: prix.centimes, currency: prix.devise }, autreRythme = !!(actuel && actuel.intervalle) && actuel.intervalle !== intervalleCible;
  const lireMontee = (date) => apercuMontee({ sub, actuel: { articleId: lu.articleId }, prixCible, date, autreRythme, finEnCours: finS, stripeApi });
  const APERCU_RATE = { erreur: 'apercu', message: "Je n'ai pas pu lire chez Stripe ce que tu paierais : rien n'a changé, rien n'a été prélevé. Réessaie dans un instant." };
  // Ce que l'écran montre : payé aujourd'hui, crédit du temps non utilisé, puis le prochain prélèvement (sa remise comprise).
  const vueApercu = async (a, date) => {
    const garde = lu.plan || null, finIso = finS ? new Date(finS * 1000).toISOString() : null;
    const base = { sens, plan: cible, planActuel: garde, intervalle: intervalleCible, intervalleActuel: ivActuel, dateProrata: date, valideS: APERCU_VALIDE_S, prixGaranti: prixGaranti(sub).garanti === true };
    if (sens === 'monte') {
      const p = prochainMontant(sub, prixCible, a.le);
      return { ...base, aujourdhui: a.aujourdhui, reporte: a.reporte, credit: a.credit, nouveau: a.nouveau, solde: a.solde, soldeReste: a.soldeReste, montantVu: a.du,
        prochain: arrete ? null : { centimes: p.centimes, le: a.le, remise: p.remise }, arretLe: arrete ? finIso : null };
    }
    const p = prochainMontant(sub, prixCible, finIso);
    return { ...base, aujourdhui: 0, gardeJusquau: finIso, soldeReste: await avoirClient(ligne.client_stripe, stripeApi), prochain: { centimes: p.centimes, le: finIso, remise: p.remise }, arretLe: null };
  };
  if (apercu) {
    if (sens === 'meme') return repondre(res, 200, { ok: true, apercu: { sens: 'meme', plan: cible, aujourdhui: 0, prevu: !!idSchedule(sub) } });
    const date = Math.floor(Date.now() / 1000);
    if (!finS) return repondre(res, 502, APERCU_RATE);
    const a = sens === 'monte' ? await lireMontee(date) : null;
    if (sens === 'monte' && !a) return repondre(res, 502, APERCU_RATE);
    return repondre(res, 200, { ok: true, apercu: await vueApercu(a, date) });
  }
  // LE VRAI CHANGEMENT, À LA DATE DE L'APERÇU qu'il a vu : le montant prélevé est celui affiché. Aperçu de plus de 10 minutes, ou montant
  // qui n'est plus le même (un avoir arrivé entre-temps…) ⇒ rien n'est fait, le nouvel aperçu repart avec la réponse.
  let dateProrata = Math.floor(Date.now() / 1000);
  if (corps.dateProrata != null && sens === 'monte') {
    const dv = dateProrataValide(corps.dateProrata, { debutPeriode: debutS });
    const relire = async (erreur, message) => { const d = Math.floor(Date.now() / 1000), a = await lireMontee(d); return a ? repondre(res, 409, { erreur, message, apercu: await vueApercu(a, d) }) : repondre(res, 502, APERCU_RATE); };
    if (!dv.ok) return relire('apercu-perime', "Le montant affiché datait de plus de 10 minutes : je l'ai relu. Rien n'a été prélevé.");
    if (corps.montantVu != null) {
      const a = await lireMontee(dv.date);
      if (!a) return repondre(res, 502, APERCU_RATE);
      if (a.du !== Number(corps.montantVu)) return relire('montant-change', "Le montant a changé depuis l'aperçu : je l'ai relu. Rien n'a été prélevé.");
    }
    dateProrata = dv.date;
  }
  const meta = { cgv_version: CGV_VERSION, cgv_acceptees_le: le, vrm_plan: cible, vrm_plan_change_le: le, ...(pfSolo ? { [META_PLATEFORME]: pfSolo } : {}), ...(pfUne ? { [META_PLATEFORME]: pfUne } : {}) };
  const ch = await appliquerChangement({ sub, actuel: { plan: lu.plan, prixId: lu.prixId, articleId: lu.articleId, intervalle: actuel && actuel.intervalle },
    cible: { plan: cible, prixId: prix.id }, intervalleCible, meta, stripeApi, dateProrata,
    // Un double toucher porte la même date d'aperçu : la même clé, un seul changement (sans aperçu : la minute, comme avant).
    cle: `vrm-plan-${u.id}-${cible}-${intervalleCible}-${corps.dateProrata != null && sens === 'monte' ? 'd' + dateProrata : Math.floor(Date.now() / 60000)}` });
  // (26 déc., ro-prorata) LA BANQUE A REFUSÉ : rien n'a changé, la facture est annulée ; la descente prévue avant est de nouveau prévue.
  if (!ch.ok && ch.erreur === 'banque') return repondre(res, 402, { erreur: 'banque', descenteRemise: !!ch.descenteRemise, ...(ch.descenteAnnulee ? { descenteAnnulee: true } : {}),
    message: "Ta banque a refusé le paiement : ton offre n'a pas changé et rien n'a été prélevé." + (ch.descenteRemise ? ' Ton changement prévu en fin de période reste prévu.' : ch.descenteAnnulee ? " Ton changement prévu en fin de période est annulé : redemande-le si tu le veux toujours." : '') + ' Mets ta carte à jour, puis réessaie.' });
  if (!ch.ok) {
    // (12 déc., lot abonnement) DOUBLE TOUCHER : la 2e demande porte la même clé d'idempotence (même minute) — alors que la
    // 1re a peut-être CHANGÉ l'offre. Dire « rien n'a changé » serait faux : on RELIT l'abonnement et on dit ce qui est vrai.
    const sub2 = await abonnementStripeDe(ligne);
    const lu2 = sub2 ? planDeLAbonnement(sub2, optsPlan()) : null;
    if (lu2 && lu2.prixId === prix.id) return repondre(res, 200, { ok: true, plan: lu2.plan || cible, dejaFait: true, effet: 'immediat' });
    const doublon = ch.status === 409 || (ch.data && ch.data.error && ch.data.error.type === 'idempotency_error');
    if (doublon || !lu2) return repondre(res, 409, { erreur: 'en-cours', message: "Ton changement d'offre est peut-être déjà en cours : regarde ton offre dans un instant avant de réessayer." });
    // (26 déc., acces-matrice) Un changement PRÉVU a été levé avant la montée refusée : le dire (sinon il croit descendre et paie plein).
    if (ch.descenteAnnulee) return repondre(res, 502, { erreur: 'stripe', descenteAnnulee: true, message: "Stripe n'a pas changé ton offre et rien n'a été prélevé, mais ton changement prévu en fin de période est annulé : redemande-le si tu le veux toujours." });
    return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas changé ton offre : rien n'a changé, rien n'a été prélevé. Réessaie dans un instant." });
  }
  if (ch.effet === 'inchange') return repondre(res, 200, { ok: true, inchange: true, plan: cible, effet: 'inchange' });
  if (ch.effet === 'annule-prevu') return repondre(res, 200, { ok: true, plan: lu.plan, effet: 'annule-prevu' });
  if (ch.effet === 'fin-periode') return repondre(res, 200, { ok: true, plan: lu.plan, effet: 'fin-periode', prochainChangement: { plan: cible, le: ch.le } });
  if (ch.effet === 'en-attente') return repondre(res, 202, { ok: true, plan: lu.plan, effet: 'en-attente', lienPaiement: ch.lienPaiement || null, ...(ch.descenteAnnulee ? { descenteAnnulee: true } : {}), message: "Ton paiement doit être confirmé : ta nouvelle offre s'ouvre dès qu'il est passé." });
  const relu = planDeLAbonnement(ch.sub, optsPlan());
  // (26 déc., acces-matrice) La montée est PAYÉE : ce qu'il vient de payer s'ouvre tout de suite à la porte des gestes aussi,
  // sans attendre le webhook (la même écriture que Résilier, depuis la réponse de Stripe).
  await ecrireStatut(u.id, ligneDeLAbonnement(ch.sub, !!ch.sub.livemode), Math.floor(Date.now() / 1000), { provisoire: true }).catch(() => {});
  return repondre(res, 200, { ok: true, plan: relu.plan || cible, effet: 'immediat', preleve: ch.preleve == null ? null : ch.preleve });
}

// ── LE PARRAINAGE (8 nov.) ──────────────────────────────────────────────────
// GET : SON lien et des NOMBRES (inscrits, payés, mois offerts) — jamais qui.
// POST { action: 'rattacher', code } : le vendeur connecté devient filleul du
// code (règles dans api/_lib/parrainage.js). Tout ce qui le concerne vient de
// SA session (jamais du corps, sauf le code lui-même).
// (13 nov., lot 54) GET `?code=XXXXXXXX` SANS session : ce que voit la personne
// qui ouvre le lien (« Offert par <nom choisi> ») — le nom seul, jamais un
// identifiant, un e-mail ni un pseudo Vinted. POST { action: 'nom', nom } : le
// parrain choisit ce nom (règle `nomAffichable`, revalidée à chaque lecture).
async function parrainage(req, res) {
  if (req.method === 'GET' && req.query && req.query.code != null) {
    if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 200, { ok: true, ouvert: null, connu: false, nom: null });
    const a = await apercuCode(String(req.query.code));
    return repondre(res, a.ok ? 200 : 503, a.ok ? { ok: true, ouvert: a.ouvert, connu: a.connu, nom: a.nom } : { ok: false });
  }
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 200, { ok: true, installe: false });
  if (req.method === 'POST') {
    const corps = await lireCorpsJson(req);
    if (corps && corps.action === 'nom') {
      if (typeof corps.nom !== 'string' || corps.nom.length > 200) return repondre(res, 400, { ok: false, raison: 'nom' });
      const r = await poserNom(u.id, corps.nom);
      return repondre(res, r.http || (r.ok ? 200 : 400), { ok: r.ok, nom: r.ok ? r.nom : undefined, raison: r.raison, message: r.message });
    }
    // (25 nov.) Le choix du parrain (crédit sur l'abonnement / virement).
    if (corps && corps.action === 'choix') {
      const r = await poserChoix(u.id, String(corps.mode || ''));
      return repondre(res, r.http, { ok: r.ok, mode: r.mode, raison: r.raison });
    }
    // (25 nov.) Le FILLEUL choisit de montrer (ou non) son prénom à son parrain. Défaut : rien.
    if (corps && corps.action === 'montrer') {
      if (typeof corps.montrer !== 'boolean' || (corps.nom != null && (typeof corps.nom !== 'string' || corps.nom.length > 200))) return repondre(res, 400, { ok: false, raison: 'montrer' });
      const r = await poserMontrer(u.id, corps.montrer, corps.nom);
      return repondre(res, r.http, { ok: r.ok, montrer: r.montrer, nom: r.ok ? r.nom : undefined, raison: r.raison, message: r.message });
    }
    // (22 déc., Julien : « je demanderai à la personne de me contacter et on échangera ») Plus d'IBAN :
    // la route répond « retiré » (410) sans rien lire ni écrire.
    if (corps && corps.action === 'iban') {
      const r = await poserIban();
      return repondre(res, r.http, { ok: false, raison: r.raison, message: r.message });
    }
    // (22 déc.) Le parrain en mode virement ouvre son compte de versement (Stripe Connect Express) : SA session.
    if (corps && corps.action === 'connect') { const r = await lienConnectParrain(u.id); return repondre(res, r.http, r.corps); }
    if (!corps || corps.action !== 'rattacher') return repondre(res, 400, { ok: false, raison: 'action' });
    const [ligne, idsVinted] = await Promise.all([ligneDe(req), lireVintedIds(u.id)]);
    if (idsVinted === null) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Parrainage pas vérifié. Réessaie dans un instant.' });   // (11 nov., M51)
    // (15 nov.) Un compte venu par un code partenaire n'a pas, en plus, un parrain (une récompense par client).
    const chezPartenaire = await rattacheAUnPartenaire(u.id);
    if (chezPartenaire === null) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Parrainage pas vérifié. Réessaie dans un instant.' });
    if (chezPartenaire) return repondre(res, 409, { ok: false, raison: 'deja-partenaire', message: 'Ton compte est déjà venu par un code partenaire.' });
    const essaiDeja = await essaiDejaUtilise(u.email, idsVinted);
    const r = await rattacher(await codeCanonique(corps.code, 'parrain'), { u, ligne, idsVinted, essaiDeja });
    // (25 nov.) Coché à l'inscription par lien : « Montrer mon prénom à mon parrain » (son choix, revalidé).
    if (r.ok && corps.montrer === true && typeof corps.nom === 'string' && corps.nom.length <= 200) { try { await poserMontrer(u.id, true, corps.nom); } catch (_) {} }
    return repondre(res, r.http || (r.ok ? 200 : 400), { ok: r.ok, raison: r.raison, message: r.message });
  }
  const [ouvert, code, suivi, filleul, ligne, nom] = await Promise.all([parrainageOuvert(), codeDe(u.id), suiviDe(u.id), filleulDetail(u.id), ligneDe(req), nomDe(u.id)]);
  // Tables absentes (027 pas passée) ou base muette : on ne promet rien.
  if (code === undefined || suivi === undefined) return repondre(res, 200, { ok: true, installe: false, ouvert });
  // (13 nov., lot 54) L'état de CHAQUE filleul, sans identité (rang, jour d'inscription, état).
  const filleuls = await filleulsDe(u.id, ligne === undefined ? null : !!(ligne && ligne.client_stripe));
  // (25 nov.) Les 20 % : ce qui est dû part d'abord sur le solde (mode crédit), puis les NOMBRES.
  if (ouvert) { try { await reglerGains(u.id); } catch (_) {} }
  const gains = await vueGains(u.id, Date.now(), { solo: PRIX_CGV.centimes, pro: PRIX_PRO_CGV && PRIX_PRO_CGV.centimes, extension: PRIX_EXTENSION_CGV.centimes }, null, code);
  const montrer = filleul && filleul.parraine ? await lireMontrer(u.id) : undefined;
  // (22 déc.) Son compte de versement automatique (Stripe Connect) : 'aucun' · 'a-finir' · 'pret' · null (pas su).
  const connect = await etatConnectParrain(u.id).catch(() => null);
  // (11 nov.) `modeTest` : Stripe en clé de test (ou pas encore branché) — l'écran le DIT.
  return repondre(res, 200, { ok: true, installe: true, ouvert, code, suivi, filleuls: filleuls || null, nom: nom === undefined ? undefined : nom, filleul: filleul || null, moisCentimes: PRIX_CGV.centimes, regle: regleAffichee(), gains: gains === undefined ? null : gains, montrer: montrer === undefined ? null : montrer, modeTest: !stripePret() || stripeModeTest(), connect });
}

// ── LE PROGRAMME PARTENAIRE (15 nov., api/_lib/partenaires.js) ──────────────
// `mode=partenaire` :
//   GET `?j=<jeton>` SANS session — la page du partenaire (lecture seule, des NOMBRES) ;
//   POST { action:'rattacher', code } AVEC session — le compte connecté prend ce code
//   (mêmes règles que le parrainage). Tout ce qui le concerne vient de SA session.
async function partenaire(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Referrer-Policy', 'no-referrer');
    // (22 déc.) L'export CSV du partenaire lui-même : SES lignes, anonymes (« Abonné 3 »).
    if (req.query && req.query.csv === '1') {
      const c = await csvDuJeton(req.query.j);
      if (c.http !== 200) return repondre(res, c.http, { ok: false });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${c.nom}"`);
      res.status(200);
      return res.end(c.texte);
    }
    const v = await vuePartenaire(req.query && req.query.j);
    return repondre(res, v.http, v.corps);
  }
  const corps = await lireCorpsJson(req);
  // (1er déc.) Un clic sur le lien d'un partenaire : SANS session (le visiteur n'a pas de compte), le nombre du jour seulement.
  if (corps && corps.action === 'clic' && typeof corps.code === 'string' && corps.code.length <= 40) { const c = await enregistrerClic(corps.code); return repondre(res, c.http, c.corps); }
  // (22 déc.) Le compte de versement du créateur (Stripe Connect Express) : son lien privé suffit (le jeton).
  if (corps && corps.action === 'connect' && typeof corps.j === 'string' && corps.j.length <= 64) { const r = await lienConnectCreateur(corps.j); return repondre(res, r.http, r.corps); }
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  // (22 déc.) Le créateur ouvre SON accès gratuit : son lien privé (le jeton) ET sa session (le compte qui le reçoit),
  // les conditions acceptées (la version rangée).
  if (corps && corps.action === 'acces' && typeof corps.j === 'string' && corps.j.length <= 64) { const r = await ouvrirAccesCreateur(corps.j, u, typeof corps.conditions === 'string' ? corps.conditions : ''); return repondre(res, r.http, r.corps); }
  if (!corps || corps.action !== 'rattacher' || typeof corps.code !== 'string' || corps.code.length > 40) return repondre(res, 400, { ok: false, raison: 'action' });
  const [ligne, idsVinted, proprio] = await Promise.all([ligneDe(req), lireVintedIds(u.id), proprioAlertes()]);
  if (idsVinted === null) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Pas vérifié. Réessaie dans un instant.' });
  const essaiDeja = await essaiDejaUtilise(u.email, idsVinted);
  const arriveLe = typeof corps.arrive_le === 'string' && corps.arrive_le.length <= 40 ? corps.arrive_le : (corps.arrive_le == null ? undefined : 'illisible');
  const r = await rattacherPartenaire(await codeCanonique(corps.code, 'partenaire'), { u, ligne, idsVinted, essaiDeja, proprio, arriveLe });
  return repondre(res, r.http || (r.ok ? 200 : 400), { ok: r.ok, raison: r.raison, message: r.message, code: r.code });
}
// `mode=partenaires` : JULIEN SEUL (le propriétaire de l'installation). GET la liste et les
// chiffres (`&csv=<id>` : l'export pour la compta) ; POST creer · pause · lien · coupon · verse.
// (23 déc.) Ce que la route de l'affiliation emprunte à ce fichier (session, corps, propriétaire, actions créateur, e-mail).
const depsAffiliation = {
  utilisateurDe: (req) => utilisateurDe(req), lireCorpsJson: (req) => lireCorpsJson(req), repondre,
  proprio: async () => (await proprioAlertes().catch(() => null)) || undefined,
  actionAdmin: (c) => actionAdmin(c), partenaireDuJeton: (j) => partenaireDuJeton(j),
  listeAdmin: () => listeAdmin(), listeAVerser: () => listeAVerser(), noterVerseParrain: (c) => noterVerseParrain(c),
  // Un e-mail au COMPTE d'un bénéficiaire, dans la langue de son compte.
  envoyerMailCompte: async (owner, cleSujet, cleTexte, vars = {}) => {
    const adr = await adresseDuCompte(owner);
    if (!adr || adr.etat !== 'ok') return false;
    const L = adr.langue || 'fr';
    return depsAffiliation.envoyerMailAdresse(adr.email, L, cleSujet, cleTexte, { ...vars, montant: eurosMail(Number(vars.centimes) / 100, L), mois: moisMail(vars.mois, L) || '' });
  },
  // Un e-mail à une ADRESSE (candidat : pas encore de compte) dans SA langue (choisie sur le formulaire).
  envoyerMailAdresse: async (email, langue, cleSujet, cleTexte, vars = {}) => {
    const cfg = configurationRelances(process.env);
    if (!cfg.pret || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || ''))) return false;
    const L = ['fr', 'en', 'es', 'it', 'de'].includes(langue) ? langue : 'fr';
    const sujet = tm(L, cleSujet, vars), texte = tm(L, cleTexte, vars);
    if (!sujet || !texte) return false;
    const g = gabaritMailAff({ titre: sujet, paras: [texte], famille: 'compte' });
    const e = await envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE,
      de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: email, sujet, texte: g.texte, html: g.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
    return !!e && (e.issue === 'envoye' || e.issue === 'incertain');
  },
};
async function partenairesAdmin(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 503, { ok: false, raison: 'pas-su' });
  const proprio = await proprioAlertes();
  if (!proprio) return repondre(res, 503, { ok: false, raison: 'pas-su' });
  if (String(proprio) !== String(u.id)) return repondre(res, 403, { ok: false, raison: 'proprietaire' });
  if (req.method === 'GET') {
    const id = req.query && req.query.csv;
    if (id) {
      const c = await csvAdmin(String(id), Date.now(), req.query && req.query.sorte === 'abonnes' ? 'abonnes' : 'compta');
      if (c.http !== 200) return repondre(res, c.http, { ok: false });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${c.nom}"`);
      res.status(200);
      return res.end(c.texte);
    }
    // (25 nov.) « Parrains à verser » (mode virement) : la vue de Julien.
    if (req.query && req.query.vue === 'parrains') { const v = await listeAVerser(); return repondre(res, v.http, v.corps); }
    if (req.query && req.query.vue === 'parrain') { const v = await vueParrainAdmin(String(req.query.id || ''), { solo: PRIX_CGV.centimes, pro: PRIX_PRO_CGV && PRIX_PRO_CGV.centimes, extension: PRIX_EXTENSION_CGV.centimes }); return repondre(res, v.http, v.corps); }
    const l = await listeAdmin();
    return repondre(res, l.http, l.corps);
  }
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  if (corps.action === 'verse-parrain') { const v = await noterVerseParrain(corps); return repondre(res, v.http, v.corps); }
  // (22 déc.) Un versement automatique en suspens (refusé, sans réponse sûre) : Julien le règle d'un geste.
  if (corps.action === 'transfert') { const v = await reglerTransfertSuspens(String(corps.cle || '')); return repondre(res, v.http, v.corps); }
  const r = await actionAdmin(corps);
  return repondre(res, r.http, r.corps);
}

// ── MES FACTURES ET MA CARTE (onglet « Mon compte », 4 octobre) ─────────────
// Julien : « un onglet pour gérer l'abonnement et les factures dans les
// paramètres, avec ses infos de compte regroupées ».
// ⚠️ Le client Stripe vient de SA ligne d'abonnement (lue avec son jeton, RLS) :
//    jamais d'un identifiant envoyé par le navigateur — sinon on lirait les
//    factures d'un autre en changeant un paramètre.
const URL_STRIPE = /^https:\/\/(pay|invoice|files|invoicedata)\.stripe\.com\//;
const lienStripe = (u) => (typeof u === 'string' && URL_STRIPE.test(u) ? u : null);
export const factureLisible = (f) => ({
  id: String(f.id || ''),
  numero: f.number || null,
  date: f.created ? new Date(f.created * 1000).toISOString() : null,
  // Le montant FACTURÉ (total), pas ce qui reste à payer : une facture payée
  // dirait sinon « 0,00 € ».
  montant: Number.isFinite(f.total) ? f.total / 100 : null,
  devise: f.currency || 'eur',
  statut: String(f.status || ''),
  pdf: lienStripe(f.invoice_pdf),
  page: lienStripe(f.hosted_invoice_url),
});
export const carteLisible = (pm) => {
  const c = pm && pm.card;
  if (!c) return null;
  return { marque: String(c.display_brand || c.brand || ''), fin: String(c.last4 || ''), mois: c.exp_month || null, annee: c.exp_year || null };
};

async function factures(req, res) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: "Le paiement n'est pas encore branché." });
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Réessaie dans un instant." });
  // Aucun client Stripe = jamais abonné : la liste est VRAIMENT vide (on le sait).
  if (!ligne || !ligne.client_stripe) return repondre(res, 200, { ok: true, factures: [], carte: null });
  const [rf, rs] = await Promise.all([
    stripeApi('GET', 'invoices', { customer: ligne.client_stripe, limit: 100 }),   // (29 déc., revue abonnement) 100, la page la plus longue de Stripe
    ligne.abonnement_stripe
      ? stripeApi('GET', `subscriptions/${encodeURIComponent(ligne.abonnement_stripe)}`, { 'expand[]': 'default_payment_method' })
      : Promise.resolve(null),
  ]);
  // « Pas su » ne vaut pas « aucune facture » : une lecture ratée chez Stripe
  // répond une erreur, jamais une liste vide.
  if (!rf.ok || !rf.data || !Array.isArray(rf.data.data)) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas répondu pour tes factures. Réessaie dans un instant." });
  const liste = rf.data.data
    .filter((f) => f && f.status !== 'draft' && f.customer === ligne.client_stripe)
    .map(factureLisible);
  let carte = null;
  if (rs && rs.ok && rs.data && rs.data.customer === ligne.client_stripe) carte = carteLisible(rs.data.default_payment_method);
  if (!carte) {
    // Repli : la carte par défaut du client (celle posée depuis le portail).
    const rc = await stripeApi('GET', `customers/${encodeURIComponent(ligne.client_stripe)}`, { 'expand[]': 'invoice_settings.default_payment_method' });
    if (rc.ok && rc.data && rc.data.invoice_settings) carte = carteLisible(rc.data.invoice_settings.default_payment_method);
  }
  // (29 déc., revue abonnement) Une liste COUPÉE se dit (`coupees`) : jamais présentée comme complète (§5) ; les plus anciennes
  // restent chez Stripe (la rangée « Carte et factures »).
  return repondre(res, 200, { ok: true, factures: liste, carte, coupees: rf.data.has_more === true });
}

// ── RÉSILIER / REPRENDRE, DIRECTEMENT DEPUIS L'APP ──────────────────────────
// Julien : « il peut le résilier s'il le veut ». En France, un contrat conclu
// en ligne doit pouvoir être résilié en ligne, simplement (loi du 16 août
// 2022) : on ne renvoie pas la personne chercher le bouton chez Stripe.
// La résiliation prend effet à la FIN DE LA PÉRIODE payée (le portail est réglé
// pareil : `at_period_end`, sans prorata) — l'accès reste jusque-là, et aucun
// autre prélèvement ne part. « Reprendre » annule la résiliation tant que la
// période n'est pas finie.
async function resilier(req, res, reprendre) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: "Le paiement n'est pas encore branché." });
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Réessaie dans un instant." });
  if (!ligne || !ligne.abonnement_stripe || !ligne.client_stripe) return repondre(res, 404, { erreur: 'aucun', message: "Tu n'as pas d'abonnement en cours." });
  // L'abonnement doit être CELUI de ce client, et encore vivant.
  const lu = await stripeApi('GET', `subscriptions/${encodeURIComponent(ligne.abonnement_stripe)}`);
  if (!lu.ok || !lu.data) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas répondu. Réessaie dans un instant." });
  if (lu.data.customer !== ligne.client_stripe) return repondre(res, 403, { erreur: 'pas-a-toi' });
  if (!abonnementActif(lu.data.status)) return repondre(res, 409, { erreur: 'fini', message: "Ton abonnement est déjà terminé." });
  // (23 déc., lancement) Une descente d'offre prévue (calendrier Stripe) : libérée d'abord — Stripe refuse de résilier un
  // abonnement tenu par un calendrier. Il garde son offre jusqu'à la fin de la période, puis plus rien.
  if (!reprendre && idSchedule(lu.data)) {
    const rel = await stripeApi('POST', `subscription_schedules/${encodeURIComponent(idSchedule(lu.data))}/release`, {}, `vrm-res-rel-${idSchedule(lu.data)}-${Math.floor(Date.now() / 60000)}`);
    if (!rel.ok) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas pu enregistrer ton choix. Réessaie dans un instant." });
  }
  const effet = { cancel_at_period_end: reprendre ? 'false' : 'true' };   // jamais d'arrêt immédiat ni d'argent rendu : la période payée va à son terme
  // (31 déc.) SANS clé d'idempotence : poser « résilié » ou « repris » deux fois ne change rien de plus, alors qu'une clé à la
  // minute faisait REJOUER à Stripe sa première réponse (résilier → reprendre → résilier) sans rien exécuter.
  const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(ligne.abonnement_stripe)}`,
    // (26 déc.) Résilié depuis la page de Stripe : en facturation « flexible », elle pose une DATE d'arrêt (`cancel_at`), pas
    // `cancel_at_period_end` — « Reprendre » doit effacer celle-là, sinon l'abonnement s'arrêterait quand même.
    reprendre && lu.data.cancel_at && !lu.data.cancel_at_period_end ? { cancel_at: '' } : effet);
  if (!r.ok || !r.data || !r.data.id) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas pu enregistrer ton choix. Réessaie dans un instant." });
  // Le webhook mettra la ligne à jour ; on l'écrit aussi tout de suite, depuis
  // la réponse de Stripe elle-même, pour que l'écran rouvert dise juste. Une
  // écriture ratée ici n'est pas grave : le webhook la refera.
  await ecrireStatut(u.id, ligneDeLAbonnement(r.data, !!r.data.livemode), Math.floor(Date.now() / 1000), { provisoire: true }).catch(() => {});
  const l = ligneDeLAbonnement(r.data, !!r.data.livemode);
  return repondre(res, 200, { ok: true, annuleFinPeriode: l.annule_fin_periode, finPeriode: l.fin_periode });
}

// ── UNE SESSION À ELLE POUR L'EXTENSION (« session fourchée », 5 octobre) ───
// ⚠️ POURQUOI : l'app passait à l'extension SA PROPRE session (jeton d'accès ET
//    jeton de renouvellement). Les deux renouvelaient donc la MÊME famille de
//    jetons. Or Supabase fait tourner le jeton de renouvellement : chaque
//    renouvellement consomme l'ancien. Celle des deux qui renouvelle en second
//    présente un jeton déjà consommé → refusé (`refresh_token_already_used`) :
//    elle est déconnectée et réessaie — les journaux d'auth de la production
//    montrent ces refus et des rafales de 429 ; selon la configuration, Supabase
//    révoque en plus la famille entière (il croit à un vol de jeton), et l'app
//    tombe avec elle. Mesuré sur un GoTrue v2.197 local : après deux rotations,
//    l'ancien jeton est bien refusé avec cette erreur-là.
// ⇒ L'extension reçoit une session INDÉPENDANTE, fabriquée ici pour le MÊME
//    vendeur : un lien magique généré côté serveur (`admin/generate_link`,
//    AUCUN email envoyé), aussitôt échangé (`verify`) contre une session neuve
//    — autre `session_id`, autre famille. Chacune renouvelle la sienne ; la
//    révocation de l'une ne touche pas l'autre (prouvé : audit
//    `scripts/audit-session-extension.cjs --local`).
//
// ⚠️ QUI : la session de l'appelant, vérifiée par Supabase (vendeurExige). Son
//    ADRESSE vient de la réponse de Supabase sur ce jeton (/auth/v1/user) —
//    JAMAIS du corps ni de l'adresse de la requête (le corps n'est même pas lu) :
//    sinon on fabriquerait la session de n'importe qui en tapant son email.
//    Et on vérifie deux fois que la session fabriquée est bien à LUI (le lien
//    généré, puis la session rendue) : un écart ⇒ refus, aucun jeton rendu.
// ⚠️ CE QUE ÇA N'OUVRE PAS : une faille XSS dans l'app lirait déjà le jeton de
//    renouvellement de l'app dans le stockage du navigateur — cette route ne
//    donne donc aucun pouvoir de plus à qui détient déjà une session. La
//    connexion propre de l'extension (sa fenêtre, email + mot de passe VRM)
//    reste disponible : ceci n'en est que le raccourci.
// ⚠️ CE QUI NE SORT JAMAIS : `hashed_token`, `email_otp`, `action_link` (de quoi
//    ouvrir une session à volonté) ni le reste de la fiche Supabase. On rend
//    cinq champs, construits ici, et aucun secret n'est écrit dans les journaux.
// ⚠️ Effet de bord, mesuré sur le GoTrue local : générer un lien magique
//    invalide un lien de réinitialisation de mot de passe encore en attente pour
//    ce compte (`otp_expired` : Supabase n'en garde qu'un). Sans conséquence pour
//    quelqu'un déjà connecté — il n'a qu'à redemander le sien.
const FORK_DELAI = 5000;            // chaque appel à Supabase, au plus 5 s
// (12 nov., M54) Le frein (6 sessions par vendeur et par heure) vit EN BASE
// (`ext_fork_frein`, comparer-et-échanger) : plusieurs instances Vercel ne le
// multiplient plus. Base muette ⇒ le frein en mémoire d'avant (api/_lib/frein-fork.js).

// Un appel à l'authentification de Supabase. Rend l'objet JSON, ou `null` si
// Supabase a refusé, n'a pas répondu à temps ou a rendu autre chose que du JSON.
// ⚠️ Le corps de la réponse n'est JAMAIS journalisé (il porte des secrets).
async function appelAuth(chemin, entetes, corps) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/${chemin}`, {
      method: 'POST',
      headers: { ...entetes, 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(FORK_DELAI),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j === 'object' && !Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}

// Une session fabriquée qu'on ne rend pas ne doit pas rester vivante : on la
// ferme (au mieux — un échec ici ne change rien à la réponse, déjà un refus).
async function fermerSession(jeton) {
  if (typeof jeton !== 'string' || jeton.split('.').length !== 3) return;
  try {
    await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/logout?scope=local`, {
      method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${jeton}` }, signal: AbortSignal.timeout(FORK_DELAI),
    });
  } catch (_) {}
}

const REESSAIE = "Je n'ai pas pu préparer la connexion de l'extension. Réessaie dans un instant.";

// ── APPAREILS CONNECTÉS / JOURNAL (4 nov., api/_lib/securite-compte.js) ─────
// L'identifiant vient du JETON vérifié par Supabase (`vendeurExige`), jamais
// de la requête : un vendeur ne voit, ni ne ferme, que SES sessions.
async function appareils(req, res) {
  const u = await vendeurExige(req, res);
  if (!u) return;
  let corps = {};
  if (req.method === 'POST') {
    corps = await lireCorpsJson(req);
    if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
  }
  // (10 nov., lot H) « Nouvel appareil » : l'app le demande à chaque ouverture (api/_lib/appareil-nouveau.js).
  if (req.method === 'POST' && corps.action === 'verifier') {
    // (16 nov., confiance-clients) + l'e-mail au titulaire, par la voie des relances SEULEMENT si elle est configurée.
    const cm = configurationRelances(process.env);
    const envoyerMail = cm.pret ? (m) => envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cm.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE, de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: m.a, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } }) : null;
    const v = await verifierNouvelAppareil({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', user: u, pousser: (notif) => contexteVendeur.run({ owner: u.id }, () => sendPushToAll(notif)), envoyerMail });
    return repondre(res, v.status, v.body);
  }
  // ⚠️ (29 déc., revue-parametres #28) La liste des appareils et « Déconnecter » (clé de service : rpc vrm_sessions_de /
  // vrm_fermer_session) exigent la double vérification PASSÉE (aal2) pour un compte qui l'a : une session aal1 ne lit ni ne ferme rien.
  if (await refuseSansDoubleVerif(req, res)) return;
  const r = await traiterAppareils({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', user: u, jeton: jetonDe(req), methode: req.method, corps });
  // (16 nov., confiance-clients) La liste dit comment une nouvelle connexion est signalée (e-mail configuré ou non).
  if (req.method === 'GET' && r.status === 200 && r.body && typeof r.body === 'object') r.body.alerteEmail = configurationRelances(process.env).pret;
  return repondre(res, r.status, r.body);
}
// (10 nov., lot H) « Échéances dans l'agenda » (api/_lib/agenda-ics.js) : le calendrier
// par le jeton seul (`f`, réécrit depuis /agenda/<jeton>.ics), le réglage sur SA session.
async function agenda(req, res) {
  const fichier = req.query && req.query.f != null ? String(req.query.f) : null;
  // (16 nov.) Lien public à jeton : un débit par adresse et par jeton, AVANT toute lecture.
  if (fichier != null) { const d = prendreDebitPublic('agenda', req, fichier); if (!d.ok) return refuserTropVite(res, d); }
  let user = null, corps = null;
  if (fichier == null) {
    user = await vendeurExige(req, res);
    if (!user) return;
    if (req.method === 'POST') {
      corps = await lireCorpsJson(req);
      if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
    }
  }
  const r = await traiterAgenda({ horsOffre: (o) => fonctionFermee(o, 'compta'), base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', methode: req.method, fichier, user, corps, acces: accesVendeur });
  if (r.type === 'json') return repondre(res, r.status, r.body);
  res.statusCode = r.status;
  res.setHeader('Content-Type', r.type === 'ics' ? 'text/calendar; charset=utf-8' : 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  if (r.type === 'ics') res.setHeader('Content-Disposition', 'inline; filename="vrm-echeances.ics"');
  res.end(r.body);
}
// (14 nov., lot messages-achats-plus, n° 110) LE CATALOGUE PRIVÉ (api/_lib/catalogue-prive.js) :
//   GET  ?j=<jeton> (sans session)  ⇒ la page en lecture seule (HTML, aucun script) ;
//   GET  + session                  ⇒ ses liens ; POST + session { action: 'creer' | 'revoquer' }.
async function catalogue(req, res) {
  const jeton = req.query && req.query.j != null ? String(req.query.j) : null;
  // (29 déc., revue api-sécurité) Le débit d'un lien d'ACHETEUR répond par une PAGE dans sa langue (429, Retry-After gardé),
  // jamais par le JSON adressé au vendeur (« ferme les pages VRM ouvertes en double »).
  if (jeton != null) { const d = prendreDebitPublic('catalogue', req, jeton); if (!d.ok) { const s = Math.max(1, Math.ceil(Number(d.reessayerS) || 60)); res.statusCode = 429; res.setHeader('Retry-After', String(s)); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.setHeader('Content-Security-Policy', CSP_CATALOGUE); return res.end(pageTropVite(langueVisiteur(req.headers && req.headers['accept-language']), s)); } }   // (16 nov.)
  let user = null, corps = null;
  if (jeton == null) {
    user = await vendeurExige(req, res);
    if (!user) return;
    if (req.method === 'POST') {
      corps = await lireCorpsJson(req);
      if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
    }
  }
  const r = await traiterCatalogue({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', methode: req.method, jeton, user, corps,
    lireVendeur: (c) => lireCommeVendeur(req, c), acces: accesVendeur, langue: langueVisiteur(req.headers && req.headers['accept-language']) });
  if (r.type === 'json') return repondre(res, r.status, r.body);
  res.statusCode = r.status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', CSP_CATALOGUE);
  res.end(r.body);
}
// (14 nov., lot argent-prix — 115) Le lien comptable : `j` = le jeton (sans session, lecture seule de la
// compta projetée) ; sinon la session du vendeur (créer, publier, couper). Règle : api/_lib/comptable-lien.js.
async function comptable(req, res) {
  const jeton = req.query && req.query.j != null ? String(req.query.j) : null;
  if (jeton != null) { const d = prendreDebitPublic('comptable', req, jeton); if (!d.ok) return refuserTropVite(res, d); }   // (16 nov.)
  let user = null, corps = null;
  if (jeton == null) {
    user = await vendeurExige(req, res);
    if (!user) return;
    if (req.method === 'POST') {
      corps = await lireCorpsJson(req);
      if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
    }
  }
  // (20 déc., offres 10/15/20) La compta n'est pas dans l'offre Starter : ni créer le lien du comptable, ni le publier, ni le lire. Le plan vient
  // de la ligne rangée par le webhook. (1er janv. 2027) Sans abonnement non plus (avant : le lien se créait, puis répondait 404) ; « couper »
  // reste TOUJOURS permis (retirer un partage ne se refuse jamais, comme le stock partagé).
  if (user && !(corps && corps.action === 'couper')) {
    if (droitsDuPlan((await planServeur(user.id, { proprietaire: false, obligatoire: false })).plan).compta === false) return repondre(res, 403, { erreur: 'offre', message: "La compta est dans les offres Pro (19,99 €) et Elite (24,99 €)." });
    if (req.method === 'POST' && (await accesVendeur(user.id)) === false) return repondre(res, 402, { erreur: 'abonnement', message: "Ton abonnement VRM n'est plus actif." });
  }
  const accesCompta = async (owner) => { const a = await accesVendeur(owner); if (a === false) return false; const p = await planServeur(owner, { proprietaire: false, obligatoire: false }); return droitsDuPlan(p.plan).compta === false ? false : a; };
  const r = await traiterComptable({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', env: process.env, methode: req.method, jeton, user, corps,
    ua: req.headers && req.headers['user-agent'], acces: accesCompta });
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex');
  return repondre(res, r.status, r.body);
}
// (16 nov., lot partage-aidant) Le lien de l'aidant : `j` = le jeton (sans session, GET seulement, le stock
// projeté, débit limité par adresse ET par jeton) ; sinon la session du vendeur (créer, publier, couper).
// Règle : api/_lib/aidant-lien.js.
// (28 déc., lot v18-mcp) « BRANCHER CLAUDE » — l'OAuth du connecteur. Étapes publiques (métadonnées, inscription, autorisation,
// jeton, révocation : ce sont les serveurs de Claude qui appellent, sans session VRM) et étapes à SESSION (l'accord du vendeur,
// SES connexions). Règle : api/_lib/claude-acces.js ; tenu par scripts/audit-claude-mcp.cjs.
async function claudeOauth(req, res) {
  const etape = String((req.query && req.query.etape) || '');
  const m = req.method;
  const cle = process.env.SUPABASE_SERVICE_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const sig = cleClaude(process.env);
  if (etape === 'ressource' || etape === 'serveur') {
    if (m !== 'GET' && m !== 'HEAD') return repondre(res, 405, { error: 'method_not_allowed' });
    res.setHeader('Access-Control-Allow-Origin', '*');
    return repondre(res, 200, etape === 'ressource' ? metaRessource() : metaServeur());
  }
  if (!cle || !sig) return repondre(res, 503, { error: 'temporarily_unavailable' });
  // Le corps : JSON (inscription, app) ou formulaire (jeton, révocation — RFC 6749). Illisible ⇒ 400.
  const corpsDe = async () => {
    const b = await corpsBrut(req);
    const t = b && b.length ? b.toString('utf8') : '';
    if (t.length > 20000) return null;
    const type = String((req.headers && req.headers['content-type']) || '');
    if (/application\/x-www-form-urlencoded/i.test(type)) return Object.fromEntries(new URLSearchParams(t));
    if (!t) return {};
    try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; }
  };
  if (etape === 'inscrire') {
    if (m !== 'POST') return repondre(res, 405, { error: 'method_not_allowed' });
    const c = await corpsDe();
    if (!c) return repondre(res, 400, { error: 'invalid_client_metadata' });
    const r = inscrireClient(c, sig);
    return repondre(res, r.status, r.body);
  }
  if (etape === 'autoriser') {
    if (m !== 'GET') return repondre(res, 405, { error: 'method_not_allowed' });
    const r = autoriser(req.query || {}, sig);
    if (r.status === 302) { res.setHeader('Location', r.location); res.status(302); return res.end(); }
    return repondre(res, r.status, r.body);
  }
  if (etape === 'jeton' || etape === 'revoquer') {
    if (m !== 'POST') return repondre(res, 405, { error: 'method_not_allowed' });
    const c = await corpsDe();
    if (!c) return repondre(res, 400, { error: 'invalid_request' });
    const r = etape === 'jeton' ? await jetonClaude({ base: SUPABASE_URL, cle, env: process.env, corps: c }) : await revoquerClaude({ base: SUPABASE_URL, cle, env: process.env, corps: c });
    res.setHeader('Pragma', 'no-cache');
    return repondre(res, r.status, r.body);
  }
  if (etape === 'voir') {
    if (m !== 'GET') return repondre(res, 405, { ok: false });
    const r = voirDemande(String((req.query && req.query.d) || ''), sig);
    return repondre(res, r.status, r.body);
  }
  if (etape === 'accord' || etape === 'connexions') {
    const user = await vendeurExige(req, res);
    if (!user) return;
    const corps = m === 'POST' ? await corpsDe() : null;
    if (m === 'POST' && !corps) return repondre(res, 400, { ok: false, erreur: 'corps-invalide' });
    if (etape === 'accord') {
      if (m !== 'POST') return repondre(res, 405, { ok: false });
      if (await refuseSansDoubleVerif(req, res)) return;
      const r = await accorder({ base: SUPABASE_URL, cle, env: process.env, user, corps, acces: accesVendeur });
      return repondre(res, r.status, r.body);
    }
    const r = await connexionsVendeur({ base: SUPABASE_URL, cle, env: process.env, user, methode: m, corps });
    return repondre(res, r.status, r.body);
  }
  return repondre(res, 404, { error: 'not_found' });
}

async function aidant(req, res) {
  const jeton = req.query && req.query.j != null ? String(req.query.j) : null;
  let user = null, corps = null;
  if (jeton == null) {
    user = await vendeurExige(req, res);
    if (!user) return;
    if (req.method === 'POST') {
      corps = await lireCorpsJson(req);
      if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
    }
  }
  const ip = String((req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip'])) || '').split(',')[0].trim().slice(0, 64) || 'inconnue';
  const debit = (cleJeton) => prendreDebit('aidant', 'ip:' + ip).ok && prendreDebit('aidant', 'j:' + cleJeton).ok;
  const r = await traiterAidant({ horsOffre: (o) => fonctionFermee(o, 'stock'), base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', env: process.env, methode: req.method, jeton, user, corps, debit, acces: accesVendeur });   // (20 déc.) abonnement coupé ⇒ ni servi, ni créé
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (r.status === 429) res.setHeader('Retry-After', '60');
  return repondre(res, r.status, r.body);
}
async function journalVrm(req, res) {
  const u = await vendeurExige(req, res);
  if (!u) return;
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  const lireService = SERVICE ? async (chemin) => {
    try { const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: sbCle(SERVICE), signal: AbortSignal.timeout(12000) }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_) { return null; }
  } : null;
  const j = await lireJournal({ userId: u.id, lireVendeur: (c) => lireCommeVendeur(req, c), lireService, neutre: PROPRIETAIRE_NEUTRE });
  return repondre(res, 200, { ok: true, ...j });
}

// (29 déc., revue api) UN ACCÈS FABRIQUÉ PAR LE SERVEUR NE SAUTE PAS LA DOUBLE VÉRIFICATION : la règle de qr-connexion
// (`aDoubleVerif(u) && aalDe(jeton) !== 'aal2'` ⇒ 403 'mfa'), pour la session de l'extension et l'accord donné à Claude.
// Facteurs pas lus (Supabase injoignable) ⇒ 503, jamais « pas de double vérification ». Rend true si la réponse est partie.
async function refuseSansDoubleVerif(req, res) {
  const jeton = jetonDe(req);
  const uf = await utilisateurAvecFacteurs(jeton);
  if (uf === undefined) { repondre(res, 503, { ok: false, erreur: 'connexion-injoignable', message: "Je n'ai pas pu vérifier ta connexion : réessaie dans un instant." }); return true; }
  if (!uf) { repondre(res, 401, { ok: false, erreur: 'session' }); return true; }
  if (aDoubleVerif(uf) && aalDe(jeton) !== 'aal2') { repondre(res, 403, { ok: false, erreur: 'mfa', message: "Entre d'abord le code de ton application d'authentification dans VRM, puis réessaie." }); return true; }
  return false;
}

const SESSION_EXT_JETON_MAX_MS = 15 * 60 * 1000;
async function sessionExtension(req, res) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  // Sans clé de service, impossible de fabriquer quoi que ce soit : on le dit
  // tout de suite, sans aucun appel.
  if (!SERVICE) return repondre(res, 503, { erreur: 'non-configure', message: "La connexion automatique de l'extension n'est pas encore branchée sur le serveur. Connecte-toi depuis la fenêtre de l'extension." });
  const u = await vendeurExige(req, res);   // 401 déjà répondu, aucun appel d'administration
  if (!u) return;
  // L'adresse vient de Supabase (la fiche de CE jeton), jamais de la requête.
  const email = String(u.email || '').trim();
  if (!email) return repondre(res, 409, { erreur: 'sans-email', message: "Ton compte VRM n'a pas d'adresse email : connecte l'extension depuis sa fenêtre." });
  if (!u.emailConfirme) return repondre(res, 409, { erreur: 'email-non-confirme', message: "Ton adresse email n'est pas encore confirmée : clique le lien reçu par email, puis réessaie." });
  if (await refuseSansDoubleVerif(req, res)) return;
  // ⚠️ (29 déc., revue sécurité v18) UN JETON RÉCENT SEULEMENT : cette route change un jeton d'accès en une session NEUVE
  // et durable. Un jeton volé (journal, capture, extension curieuse) ne devait pas devenir un accès indéfini : il doit avoir
  // été émis il y a moins de `SESSION_EXT_JETON_MAX_MS` (l'app renouvelle le sien juste avant de demander). Un jeton dont
  // l'heure ne se lit pas a déjà été vérifié par Supabase (qui en émet toujours une) : il n'est pas refusé ici.
  { const emis = emisDe(jetonDe(req));
    if (emis !== null && Date.now() - emis > SESSION_EXT_JETON_MAX_MS) return repondre(res, 401, { ok: false, erreur: 'jeton-ancien', message: "Ta connexion doit être renouvelée : recharge la page, puis réessaie." }); }
  const attente = await freinFork({ uid: u.id, url: SUPABASE_URL, entetes: sbCle(SERVICE) });
  if (attente) {
    res.setHeader('Retry-After', String(attente));
    return repondre(res, 429, { erreur: 'trop-souvent', message: "L'extension a demandé sa connexion trop souvent. Réessaie dans un moment." });
  }

  // 1) Le lien magique, généré côté serveur — aucun email ne part.
  const lien = await appelAuth('admin/generate_link', sbCle(SERVICE), { type: 'magiclink', email });
  const idLien = String((lien && (lien.id || (lien.user && lien.user.id))) || '');
  const hache = lien && typeof lien.hashed_token === 'string' ? lien.hashed_token : '';
  // ⚠️ `magiclink` seulement : `signup` voudrait dire que Supabase vient de
  //    CRÉER un compte pour cette adresse — ce n'est plus la personne connectée.
  if (!lien || !hache || lien.verification_type !== 'magiclink') return repondre(res, 502, { erreur: 'auth', message: REESSAIE });
  if (idLien !== u.id) { console.warn('[session-extension] lien généré pour un autre compte — refusé'); return repondre(res, 502, { erreur: 'identite', message: REESSAIE }); }

  // 2) Échangé aussitôt contre une session NEUVE (clé publique, comme le
  //    navigateur le ferait en cliquant le lien).
  const v = await appelAuth('verify', sbCle(ANON), { type: 'magiclink', token_hash: hache });
  if (!v) return repondre(res, 502, { erreur: 'auth', message: REESSAIE });
  const acces = typeof v.access_token === 'string' ? v.access_token : '';
  const renouv = typeof v.refresh_token === 'string' ? v.refresh_token : '';
  const duree = Number(v.expires_in);
  const idSession = String((v.user && v.user.id) || '');
  if (idSession !== u.id) {
    console.warn('[session-extension] session fabriquée pour un autre compte — refusée et fermée');
    await fermerSession(acces);
    return repondre(res, 502, { erreur: 'identite', message: REESSAIE });
  }
  if (acces.split('.').length !== 3 || !renouv || !(duree > 0)) {
    await fermerSession(acces);
    return repondre(res, 502, { erreur: 'auth', message: REESSAIE });
  }
  // Cinq champs, construits ici — rien d'autre de la réponse de Supabase.
  return repondre(res, 200, {
    ok: true,
    session: {
      access_token: acces,
      refresh_token: renouv,
      // En millisecondes, comme `sessionFrom` dans l'app.
      expires_at: Date.now() + duree * 1000,
      user_id: u.id,
      email,
    },
  });
}

// ── (14 nov., lot 119) SE CONNECTER EN SCANNANT UN QR (api/_lib/qr-connexion.js) ──
// L'ordinateur demande un ticket signé, l'iPhone CONNECTÉ l'approuve (son clic,
// sa session, `aal2` si double vérification), l'ordinateur récupère une session
// NEUVE fabriquée ici par la voie de Supabase (lien magique d'administration
// aussitôt échangé, comme `session-extension`) — jamais le jeton de l'iPhone.
async function utilisateurAvecFacteurs(jeton) {
  if (!jeton || jeton.split('.').length !== 3 || jeton.length > 4096) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/user`, { signal: AbortSignal.timeout(10000), headers: { apikey: ANON, Authorization: `Bearer ${jeton}` } });
    if (!r.ok) return (r.status >= 500 || r.status === 429) ? undefined : null;
    const j = await r.json();
    const id = String((j && j.id) || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return { id, email: String((j && j.email) || ''), emailConfirme: !!(j && j.email_confirmed_at), factors: Array.isArray(j && j.factors) ? j.factors : [] };
  } catch (_) { return undefined; }
}
async function sessionNeuvePour(uid, email) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE || !email) return null;
  const lien = await appelAuth('admin/generate_link', sbCle(SERVICE), { type: 'magiclink', email });
  const hache = lien && typeof lien.hashed_token === 'string' ? lien.hashed_token : '';
  if (!lien || !hache || lien.verification_type !== 'magiclink') return null;
  if (String(lien.id || (lien.user && lien.user.id) || '') !== uid) return null;
  const v = await appelAuth('verify', sbCle(ANON), { type: 'magiclink', token_hash: hache });
  if (!v) return null;
  const acces = typeof v.access_token === 'string' ? v.access_token : '';
  if (!v.user || String(v.user.id || '') !== uid || acces.split('.').length !== 3 || typeof v.refresh_token !== 'string') { await fermerSession(acces); return null; }
  // Les seuls champs utiles à l'app (`sessionFrom`) : les facteurs TOTP pour la porte du code.
  const factors = (Array.isArray(v.user.factors) ? v.user.factors : []).filter((f) => f && f.factor_type === 'totp').map((f) => ({ id: f.id, factor_type: f.factor_type, status: f.status, friendly_name: f.friendly_name || '', created_at: f.created_at || '' }));
  return { access_token: acces, refresh_token: v.refresh_token, expires_in: Number(v.expires_in) || 3600, user: { id: uid, email: String(v.user.email || email), factors } };
}
async function qrConnexion(req, res) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return repondre(res, 503, { erreur: 'non-configure' });
  // (18 déc., anti-abus) Route SANS session : un débit par adresse IP AVANT tout (rien lu, rien écrit si refusé).
  { const d = prendreDebitPublic('qr', req, null); if (!d.ok) return refuserTropVite(res, d); }
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
  const r = await routeQrConnexion({
    corps, jeton: jetonDe(req), cle: cleSignature('QR_CONNEXION_SECRET'),
    // (29 déc., revue sécurité) Ce que le SERVEUR constate : User-Agent et lieu (en-têtes Vercel).
    ua: String((req.headers && req.headers['user-agent']) || ''), lieu: lieuDeEntetes(req.headers || {}),
    depot: depotPostgrest({ url: SUPABASE_URL, entetes: sbCle(SERVICE), owner: PROPRIETAIRE_NEUTRE, fetcher: fetchAvecDelai }),
    auth: { utilisateur: utilisateurAvecFacteurs, session: sessionNeuvePour },
  });
  res.setHeader('Cache-Control', 'no-store');
  return repondre(res, r.status, r.body);
}
// ── (14 nov., lot 120) LE LIEN TEMPORAIRE POUR L'AIDE (api/_lib/lien-aide.js) ──
// Public en LECTURE (`?t=`) : la photo filtrée de ses colis, un bordereau de la
// liste ; le vendeur crée / rafraîchit / coupe ses liens avec SA session.
async function lienAide(req, res) {
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return repondre(res, 503, { erreur: 'non-configure' });
  let corps = {};
  if (req.method === 'POST') {
    corps = await lireCorpsJson(req);
    if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return repondre(res, 400, { erreur: 'corps-invalide' });
  }
  const r = await routeLienAide({
    methode: req.method, query: req.query || {}, corps, jeton: jetonDe(req), ua: String((req.headers && req.headers['user-agent']) || ''),
    cle: cleSignature('LIEN_AIDE_SECRET'),
    depot: depotLienAide({ url: SUPABASE_URL, entetes: sbCle(SERVICE), fetcher: fetchAvecDelai }),
    auth: { utilisateur: async (j) => (j ? utilisateurAvecFacteurs(j) : null) },
    acces: accesVendeur,   // (4 déc., R7) abonnement coupé ⇒ ni servi, ni créé, ni rafraîchi
  });
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (r.pdf) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="bordereau.pdf"');
    // (22 déc.) Le bordereau servi à l'aide DEMANDE une seule face, comme tout PDF que VRM fait imprimer
    // (src/impression/uneFace.js) ; illisible ⇒ les octets d'origine, inchangés. pdf-lib chargé ici seulement.
    let octets = Buffer.from(r.pdf, 'base64');
    try { const PL = await import('pdf-lib'); octets = Buffer.from(await octetsUneFace(PL, octets)); } catch (_) { /* le PDF part tel quel */ }
    return res.end(octets);
  }
  return repondre(res, r.status, r.body);
}

// ── FERMER MON COMPTE (5 octobre) ────────────────────────────────────────────
// La politique de confidentialité promet l'effacement (« supprimées dans un
// délai de 30 jours après la clôture du compte ») — et aucun bouton ne le
// faisait : il fallait écrire à une adresse qui n'existe pas encore.
//
// ⚠️ MESURÉ SUR LA VRAIE BASE LE 5 OCTOBRE, AVANT D'ÉCRIRE : `app_data.owner`
//    et `vinted_accounts.owner` n'ont AUCUNE clé étrangère vers auth.users
//    (seule `abonnements` en a une, ON DELETE CASCADE). La migration 001 en
//    prévoyait une ; elle n'est pas en place. Supprimer l'utilisateur ne
//    supprimerait donc RIEN de ses données : on les efface nous-mêmes, une
//    table à la fois, AVANT l'utilisateur.
//
// ⚠️ CE QUI EST TOUCHÉ : uniquement les lignes `owner = <celui de la session>`.
//    L'identifiant vient de Supabase (le jeton), jamais du corps de la requête ;
//    il est vérifié comme un UUID ; chaque suppression porte `owner=eq.<lui>`
//    et RIEN d'autre (`scripts/audit-fermer-compte.cjs` sert deux vendeurs et
//    exige que l'autre reste intact).
// ⚠️ REFUSÉ AU PROPRIÉTAIRE DE L'INSTALLATION (VRM_OWNER_UID, ou ce que dit la
//    base) : c'est sa boutique — un clic de travers l'effacerait. « Pas su »
//    s'il est le propriétaire ⇒ refus aussi.
// ⚠️ L'ORDRE COMPTE, ET IL EST CHOISI POUR QU'UN ÉCHEC SE RATTRAPE :
//    1. l'abonnement s'arrête D'ABORD — on n'efface jamais un compte qui serait
//       encore prélevé. Résilié à la FIN de la période payée (comme « Résilier »,
//       aucun nouveau prélèvement) ; en IMPAYÉ, arrêté tout de suite (sinon
//       Stripe continuerait de retenter la carte d'un compte fermé).
//       Stripe muet ⇒ RIEN n'est effacé ;
//    2. ses sessions sont fermées (l'extension ne pourra plus renouveler la
//       sienne, donc plus rien écrire au-delà de l'heure de son jeton) ;
//    3. ses données, puis ses comptes Vinted (et leurs jetons), ses compteurs ;
//    4. son cache de photos détourées ;
//    5. EN DERNIER, son compte de connexion : tant qu'il existe, il peut se
//       reconnecter et relancer la fermeture si une étape a raté.
//    La réponse dit ce qui a été fait et ce qui ne l'a pas été — jamais
//    « compte fermé » si une seule étape a échoué.
// ⚠️ LIMITE CONNUE, DITE : un jeton d'accès déjà délivré reste valable jusqu'à
//    son expiration (≈ 1 h). Une extension encore installée peut donc écrire
//    une capture dans l'heure qui suit — d'où le conseil, à l'écran, de la
//    retirer de Chrome. Les copies de sauvegarde techniques (schéma
//    `sauvegarde`) ne sont pas touchées ici : la politique les autorise 90 jours.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function lireCorpsJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const b = await corpsBrut(req);
  if (!b || !b.length) return {};
  try { return JSON.parse(b.toString('utf8')); } catch (_) { return null; }
}

// (9 nov.) `effacer` et `viderCacheDetourage` vivent dans api/_lib/effacer-compte.js.

// Ferme TOUTES ses sessions (app, extension, autres appareils).
async function fermerSessions(req) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/logout?scope=global`, { method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${jetonDe(req)}` } });
    return r.ok;
  } catch (_) { return false; }
}

const NON_TOUCHE = "Rien n'a été effacé.";
const nb = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
const PROPRIO_REFUS = "Ce compte est celui du propriétaire de VRM : le supprimer effacerait toute la boutique. C'est désactivé exprès.";


// ── Discord déjà affiché sur un AUTRE compte VRM (30 octobre) ────────────────
// Julien avait relié Discord à son compte pour la carte (pseudo vérifié, ligne
// `vrm_discord`), puis « Se connecter avec Discord » a créé un compte neuf : la
// ligne de la carte n'est pas une méthode de connexion. Ici, le compte neuf
// demande si SON Discord (prouvé : il vient de s'y connecter) est celui qu'un
// autre compte VRM a vérifié — identité : l'identifiant Discord dans l'adresse
// de l'avatar, sinon le pseudo (unique chez Discord). Rend l'email MASQUÉ de ce
// compte, jamais rien d'autre. Pas su ⇒ { trouve: null }.
const masquerEmail = (e) => { const [l, d] = String(e || '').split('@'); if (!l || !d) return ''; return `${l.slice(0, 2)}•••@${d}`; };
async function discordDeja(req, res) {
  const jeton = jetonDe(req);
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!jeton || !SERVICE) return repondre(res, 200, { trouve: null });
  try {
    const ru = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/user`, { signal: AbortSignal.timeout(8000), headers: { apikey: ANON, Authorization: `Bearer ${jeton}` } });
    if (!ru.ok) return repondre(res, ru.status === 401 ? 401 : 200, { trouve: null });
    const u = await ru.json();
    const ident = (Array.isArray(u && u.identities) ? u.identities : []).find(i => i && i.provider === 'discord');
    if (!ident) return repondre(res, 200, { trouve: false });
    const did = String((ident.identity_data && (ident.identity_data.provider_id || ident.identity_data.sub)) || ident.id || '');
    const pseudo = String((ident.identity_data && (ident.identity_data.name || ident.identity_data.full_name)) || '').replace(/#0$/, '').toLowerCase();
    const h = sbCle(SERVICE);
    // (5 déc., chantier « milliers de vendeurs ») TOUTES les pages : une ligne par vendeur vérifié,
    // et Supabase coupe à 1 000 sans le dire (§4.5) — au-delà, le doublon d'un compte Discord passait.
    // Une page ratée ⇒ « pas su » (jamais « pas trouvé »).
    const rows = await lireToutPilotage({ SUPABASE_URL, SUPABASE_SERVICE_KEY: SERVICE }, (u, o) => fetchAvecDelai(u, { ...o, signal: AbortSignal.timeout(8000) }),
      'app_data?id=eq.vrm_discord&data->>verifie=eq.true&select=owner,discord:data->>discord,avatar:data->>avatar,pid:data->>pid,signatureAvatar:data->>signatureAvatar');
    if (!Array.isArray(rows)) return repondre(res, 200, { trouve: null });
    // (11 nov., revue de sécurité) La ligne `vrm_discord` peut être écrite par le
    // navigateur (RLS) : seule une ligne SIGNÉE par le serveur (signature de
    // l'avatar : propriétaire + pseudo + photo, api/_lib/avatar-discord.js) fait
    // foi — sinon n'importe qui « portait » le Discord d'un autre.
    const meme = rows.find(x => x && x.owner !== u.id && avatarPublicVerifie(x.owner, x) && ((/^\d{5,25}$/.test(did) && String(x.avatar || '').includes(`/avatars/${did}/`)) || (pseudo && String(x.discord || '').toLowerCase() === pseudo)));
    if (!meme) return repondre(res, 200, { trouve: false });
    const ra = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(meme.owner)}`, { headers: h, signal: AbortSignal.timeout(8000) });
    const a = ra.ok ? await ra.json() : null;
    const email = masquerEmail(a && a.email);
    if (!email) return repondre(res, 200, { trouve: null });
    return repondre(res, 200, { trouve: true, email, pseudo: String(meme.discord || '') });
  } catch (_) { return repondre(res, 200, { trouve: null }); }
}

// ── SUPPRIMER MON COMPTE (9 novembre, RGPD art. 17) ─────────────────────────
// `?mode=supprimer` (et l'ancien `?mode=fermer`, même fonction, même exigence) :
//   GET  ce qui SERA effacé et gardé (l'inventaire), sans rien toucher ;
//   POST la suppression, sur confirmation FORTE vérifiée ici
//        (api/_lib/suppression-compte.js : « SUPPRIMER » + mot de passe, ou
//        connexion de moins de 10 minutes).
// Les gardes, dans l'ordre (chacune refuse sans rien toucher) : session prouvée
// par Supabase · identifiant UUID, jamais le neutre · clé de service · jamais le
// propriétaire de l'installation (VRM_OWNER_UID, ce que dit `vrm_acces`, ET ce
// que dit `vrm_reglages` — « pas su » ⇒ refus) · confirmation · inventaire
// (une lecture ratée ⇒ rien) · l'abonnement arrêté chez Stripe (muet ⇒ rien).
// L'effacement : `effacerCompte` (api/_lib/effacer-compte.js), la MÊME fonction
// que le départ des clients partis.
async function gardesSuppression(req, res) {
  const u = await utilisateurDe(req);
  if (u === undefined) { repondre(res, 503, { erreur: 'session-pas-su', message: `Le service de connexion ne répond pas. ${NON_TOUCHE} Réessaie dans un instant.` }); return null; }
  if (!u) { repondre(res, 401, { erreur: 'session', message: `Connecte-toi à VRM pour supprimer ton compte. ${NON_TOUCHE}` }); return null; }
  // ⚠️ (29 déc., revue-parametres #4) La route tourne avec la clé de service : un vendeur à double vérification doit avoir PASSÉ
  // son code (jeton aal2) avant tout aperçu ou toute suppression — un mot de passe volé (session aal1) ne ferme pas son compte.
  // Facteurs pas lus ⇒ 503 (jamais « pas de double vérification »). Banc : scripts/audit-revue-parametres-api.cjs.
  if (await refuseSansDoubleVerif(req, res)) return null;
  if (!UUID_RE.test(u.id) || u.id === PROPRIETAIRE_NEUTRE) { repondre(res, 400, { erreur: 'identite', message: NON_TOUCHE }); return null; }
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) { repondre(res, 503, { erreur: 'non-configure', message: `La suppression de compte n'est pas encore branchée sur le serveur. ${NON_TOUCHE}` }); return null; }
  const env = String(process.env.VRM_OWNER_UID || '').trim().toLowerCase();
  if (env && env === u.id.toLowerCase()) { repondre(res, 403, { erreur: 'proprietaire', proprietaire: true, message: PROPRIO_REFUS }); return null; }
  const acc = await accesDe(req);
  if (acc === undefined) { repondre(res, 503, { erreur: 'base-injoignable', message: `Je n'ai pas pu vérifier ton compte. ${NON_TOUCHE} Réessaie dans un instant.` }); return null; }
  if (acc.proprietaire) { repondre(res, 403, { erreur: 'proprietaire', proprietaire: true, message: PROPRIO_REFUS }); return null; }
  const proprio = await lireProprietaire({ url: SUPABASE_URL, service: SERVICE });
  if (proprio === undefined) { repondre(res, 503, { erreur: 'base-injoignable', message: `Je n'ai pas pu vérifier ton compte. ${NON_TOUCHE} Réessaie dans un instant.` }); return null; }
  if (proprio && proprio === u.id.toLowerCase()) { repondre(res, 403, { erreur: 'proprietaire', proprietaire: true, message: PROPRIO_REFUS }); return null; }
  return { u, SERVICE, proprio };
}

async function apercuSuppression(req, res) {
  const g = await gardesSuppression(req, res);
  if (!g) return;
  const inv = await inventaire({ url: SUPABASE_URL, service: g.SERVICE, owner: g.u.id, proprio: g.proprio });
  if (!inv) return repondre(res, 503, { erreur: 'inventaire', message: "Je n'ai pas pu compter tes données. Réessaie dans un instant." });
  const [ligne, prevue] = await Promise.all([ligneDe(req), lirePrevue({ url: SUPABASE_URL, service: g.SERVICE, owner: g.u.id })]);
  return repondre(res, 200, { ok: true, proprietaire: false, nombres: inv,
    // (13 nov., lot 51) La suppression déjà demandée : `null` aucune · la demande · `prevueSu:false` pas su.
    prevue: prevue || null, prevueSu: prevue !== undefined, graceJours: DELAI_GRACE_JOURS, vide: compteVide(inv, ligne),
    abonnement: ligne === undefined ? null : { actif: !!(ligne && abonnementActif(ligne.statut)), resilie: !!(ligne && ligne.annule_fin_periode), fin: (ligne && ligne.fin_periode) || null },
    fenetreMinutes: FENETRE_RECENTE_MS / 60000, mot: MOT_CONFIRMATION });
}

// ── (12 nov.) « TÉLÉCHARGER TOUTES MES DONNÉES » (RGPD art. 15 et 20) ────────
// Une page à la fois (`suite`), pour le compte de SA session seulement : la règle
// et ce qui part sont dans api/_lib/export-rgpd.js. Ouvert avec ou sans
// abonnement (ce n'est pas utiliser VRM, c'est repartir avec ses données).
async function mesDonnees(req, res) {
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, erreur: 'pas-su', message: 'Connexion pas vérifiée. Réessaie dans un instant.' });
  if (!u) return repondre(res, 401, { ok: false, erreur: 'session' });
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  const proprio = SERVICE ? await lireProprietaire({ url: SUPABASE_URL, service: SERVICE }) : '';
  if (proprio === undefined) return repondre(res, 503, { ok: false, erreur: 'pas-su', message: "Je n'ai pas pu tout lire. Relance l'export dans un instant." });
  const r = await pageExport({ utilisateur: u, curseur: String((req.query && req.query.suite) || ''), url: SUPABASE_URL, service: SERVICE, proprio: proprio === u.id ? '' : proprio, pieces: String((req.query && req.query.pieces) || '') !== '0' });
  return repondre(res, r.code, r.corps);
}

// (13 nov., lot 51) La phrase d'une suppression PRÉVUE (la route la donne, l'écran l'affiche telle quelle).
function phrasePrevue(p, abonnement) {
  const quand = jourLong(Date.parse(p.effaceLe));
  const abo = abonnement === 'resilie' || abonnement === 'deja-resilie' ? ' Ton abonnement est résilié : aucun nouveau prélèvement.'
    : abonnement === 'arrete' ? ' Ton abonnement est arrêté.' : '';
  return abonnement === 'deja'
    ? `Ta suppression est déjà prévue le ${quand}. D'ici là, rien n'est effacé et tu peux l'annuler.`
    : `C'est noté : ton compte sera supprimé le ${quand}. D'ici là, rien n'est effacé et tu peux annuler.${abo}`;
}

// `?mode=suppression-prevue` (GET, session) : la demande en cours, pour le bandeau
// de la coque. `null` aucune ; 503 pas su (jamais « aucune » sur une lecture ratée).
async function suppressionPrevue(req, res) {
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, erreur: 'session-pas-su' });
  if (!u) return repondre(res, 401, { ok: false, erreur: 'session' });
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE || !UUID_RE.test(u.id) || u.id === PROPRIETAIRE_NEUTRE) return repondre(res, 200, { ok: true, prevue: null });   // sans clé, aucune demande n'a pu être posée
  const p = await lirePrevue({ url: SUPABASE_URL, service: SERVICE, owner: u.id });
  if (p === undefined) return repondre(res, 503, { ok: false, erreur: 'pas-su' });
  return repondre(res, 200, { ok: true, prevue: p || null });
}

// `?mode=supprimer-annuler` (POST, session) : annuler SA demande. Annuler ne
// détruit rien : sa session suffit. L'abonnement que la demande avait résilié est
// repris (Stripe relu) — sinon c'est DIT, avec le geste.
async function annulerSuppression(req, res) {
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, erreur: 'session-pas-su', message: 'Le service de connexion ne répond pas. Réessaie dans un instant.' });
  if (!u) return repondre(res, 401, { ok: false, erreur: 'session', message: 'Connecte-toi à VRM pour annuler la suppression.' });
  if (!UUID_RE.test(u.id) || u.id === PROPRIETAIRE_NEUTRE) return repondre(res, 400, { ok: false, erreur: 'identite' });
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  // (29 déc., revue api) Sans clé, la demande ne se LIT pas : « pas su », jamais « aucune suppression prévue ».
  if (!SERVICE) return repondre(res, 503, { ok: false, erreur: 'non-configure', message: "Je ne peux pas vérifier ta demande pour l'instant : rien n'a changé. Réessaie plus tard." });
  const p = await lirePrevue({ url: SUPABASE_URL, service: SERVICE, owner: u.id });
  if (p === undefined) return repondre(res, 503, { ok: false, erreur: 'pas-su', message: "Je n'ai pas pu lire ta demande : rien n'a changé. Réessaie dans un instant." });
  if (!p) return repondre(res, 200, { ok: true, annule: false, rien: true, message: "Aucune suppression n'était prévue : ton compte est là." });
  const n = await retirerPrevue({ url: SUPABASE_URL, service: SERVICE, owner: u.id });
  if (n === null) return repondre(res, 503, { ok: false, erreur: 'retrait', message: `La suppression n'est PAS annulée (le serveur n'a pas répondu) : elle est toujours prévue le ${jourLong(Date.parse(p.effaceLe))}. Réessaie dans un instant.` });
  let abonnement = 'rien';
  if (p.abonnement === 'resilie') {
    const ligne = await ligneDe(req);
    const r = ligne === undefined ? { etat: 'pas-su' } : await reprendreAbonnement({ ligne, owner: u.id, stripe: stripeApi, pret: stripePret });
    abonnement = r.etat;
    if (r.sub) await ecrireStatut(u.id, ligneDeLAbonnement(r.sub, !!r.sub.livemode), Math.floor(Date.now() / 1000), { provisoire: true }).catch(() => {});
  }
  const abo = abonnement === 'repris' ? ' Ton abonnement continue comme avant.'
    : abonnement === 'pas-su' ? ' Ton abonnement reste résilié pour la fin de la période : reprends-le dans Paramètres → Abonnement.'
    : abonnement === 'fini' ? ' Ton abonnement est terminé : tu peux te réabonner dans Paramètres → Abonnement.' : '';
  return repondre(res, 200, { ok: true, annule: true, abonnement, message: `Suppression annulée : ton compte et tes données restent.${abo}` });
}

async function supprimerCompte(req, res) {
  const g = await gardesSuppression(req, res);
  if (!g) return;
  const { u, SERVICE, proprio } = g;
  // La confirmation est vérifiée ICI, pas seulement à l'écran.
  const corps = await lireCorpsJson(req);
  const conf = await verifierConfirmation({ corps, utilisateur: u, jeton: jetonDe(req),
    verifier: (email, mdp) => verifierMotDePasse({ url: SUPABASE_URL, anon: ANON, email, motDePasse: mdp, id: u.id }) });
  if (!conf.ok) return repondre(res, conf.code, { ok: false, erreur: conf.erreur, message: conf.message });
  // (13 nov., lot 51) Déjà demandée : la même date (jamais repoussée, jamais avancée).
  const deja = await lirePrevue({ url: SUPABASE_URL, service: SERVICE, owner: u.id });
  if (deja === undefined) return repondre(res, 503, { ok: false, erreur: 'prevue-pas-su', message: `Je n'ai pas pu lire l'état de ton compte. ${NON_TOUCHE} Réessaie dans un instant.` });
  if (deja) return repondre(res, 200, { ok: true, deja: true, prevue: deja, message: phrasePrevue(deja, 'deja') });
  // L'inventaire : une lecture ratée ⇒ rien n'est effacé.
  const inv = await inventaire({ url: SUPABASE_URL, service: SERVICE, owner: u.id, proprio });
  if (!inv) return repondre(res, 503, { ok: false, erreur: 'inventaire', message: `Je n'ai pas pu compter tes données. ${NON_TOUCHE} Réessaie dans un instant.` });

  // 1) L'abonnement, d'abord : on n'efface jamais un compte encore prélevé,
  //    et une demande de suppression ne prélève plus (résilié, réversible).
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: `Je n'ai pas pu lire ton abonnement. ${NON_TOUCHE} Réessaie dans un instant.` });
  const etapes = { abonnement: 'aucun', confirmation: conf.par };
  const arret = await arreterAbonnement({ ligne, owner: u.id, stripe: stripeApi, pret: stripePret });
  if (!arret.ok) return repondre(res, arret.code, { ok: false, erreur: arret.erreur, message: arret.erreur === 'pas-a-toi' ? NON_TOUCHE : `Je n'ai pas pu arrêter ton abonnement chez Stripe. ${NON_TOUCHE} Réessaie dans un instant.` });
  etapes.abonnement = arret.etape;

  // (13 nov., lot 51) 30 JOURS DE GRÂCE : la demande est posée (ligne neutre),
  // RIEN n'est effacé ; le cron du matin efface à l'échéance
  // (api/_lib/suppression-differee.js). Seul un compte VIDE part tout de suite.
  if (!compteVide(inv, ligne)) {
    const p = await poserPrevue({ url: SUPABASE_URL, service: SERVICE, owner: u.id, abonnement: arret.etape });
    if (!p) {
      const abo = arret.etape === 'resilie' ? " Ton abonnement est résilié pour la fin de la période : tu peux le reprendre dans Paramètres → Abonnement." : '';
      return repondre(res, 503, { ok: false, erreur: 'prevue', etapes, message: `Ta demande n'est pas enregistrée. ${NON_TOUCHE}${abo} Réessaie dans un instant.` });
    }
    etapes.email = 'non-envoye';
    if (u.email && u.emailConfirme) {
      const cfg = configurationRelances();
      if (cfg.pret) {
        try {
          try { await lireMentions(); } catch (_) {}
          const m = mailDemande({ effaceLe: p.effaceLe, contact: contactEmail(), langue: u.langue });
          const v = await envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE,
            de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: u.email, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
          etapes.email = (v && v.issue) || 'incertain';
        } catch (_) { etapes.email = 'incertain'; }
      } else etapes.email = 'non-configure';
    }
    return repondre(res, 200, { ok: true, prevue: p, etapes, message: phrasePrevue(p, arret.etape) });
  }
  etapes.immediat = 'compte-vide';
  // 2) Ses sessions (l'extension ne pourra plus renouveler la sienne).
  etapes.sessions = (await fermerSessions(req)) ? 'fermees' : 'non-fermees';
  // 3) Tout le reste, compte de connexion en dernier.
  const r = await effacerCompte({ url: SUPABASE_URL, service: SERVICE, owner: u.id, proprio, inv });
  Object.assign(etapes, r.etapes);
  // (18 déc., lot pilotage-admin) Sa mesure d'usage (pseudonyme recalculé avec la clé secrète) part aussi ; table absente ou
  // effacement raté ⇒ dit dans les étapes, l'issue du reste ne change pas (les lignes partent de toute façon après 13 mois).
  etapes.usage = await effacerUsage(u.id).catch(() => 'non-efface');
  const fait = [];
  if (etapes.abonnement === 'resilie' || etapes.abonnement === 'deja-resilie') fait.push('abonnement résilié (aucun nouveau prélèvement)');
  if (etapes.abonnement === 'arrete') fait.push('abonnement arrêté');
  fait.push(...r.fait);
  // 4) Le journal minimal (sans contenu), puis l'e-mail — ni l'un ni l'autre ne
  //    change l'issue (elle est dite à part).
  etapes.journal = (await noterJournal({ url: SUPABASE_URL, service: SERVICE, owner: u.id, ok: r.ok, nombres: { ...inv, donneesEffacees: r.etapes.donnees } })) ? 'note' : 'non-note';
  etapes.email = 'non-envoye';
  if (r.ok && u.email && u.emailConfirme) {
    const cfg = configurationRelances();
    if (cfg.pret) {
      try {
        try { await lireMentions(); } catch (_) {}
        const m = mailSuppression({ fait, contact: contactEmail(), langue: u.langue, etapes: r.etapes, abonnement: etapes.abonnement });
        const v = await envoyerSmtp({ hote: process.env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: process.env.RELANCES_SMTP_UTILISATEUR, motDePasse: process.env.RELANCES_SMTP_MOT_DE_PASSE,
          de: process.env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: u.email, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
        etapes.email = (v && v.issue) || 'incertain';
      } catch (_) { etapes.email = 'incertain'; }
    } else etapes.email = 'non-configure';
  }
  const message = r.ok
    ? `Ton compte VRM est supprimé : ${fait.join(', ')}.`
    : `Suppression INCOMPLÈTE. Fait : ${fait.length ? fait.join(', ') : 'rien'}. Pas encore effacé : ${r.pasFait.join(', ')}. Reconnecte-toi et relance « Supprimer mon compte ».`;
  if (!r.ok) console.warn('[supprimer-compte] incomplet', JSON.stringify(etapes));
  return repondre(res, r.ok ? 200 : 502, { ok: r.ok, immediat: true, etapes, message });
}

// ── « CONTINUER AVEC DISCORD » SANS COMPTE VRM (11 nov., lot DJ6) ─────────────
// `?mode=oauth-sans-compte` (POST, session). Le bouton de CONNEXION (pas celui de
// l'inscription) a fait créer par Supabase un compte que personne n'a voulu. On
// l'annule, SEULEMENT si tout est prouvé ici (chaque garde refuse sans rien toucher) :
// les gardes de « Supprimer mon compte » (session, jamais le propriétaire) · la fiche
// lue avec la clé de service : UNE identité Discord/Google, créée il y a < 10 min,
// jamais reconnectée depuis (`compteOAuthAnnulable`, src/auth/compteNeuf.js) · un
// inventaire LU et entièrement à 0 (aucune donnée, aucun compte Vinted…) · aucune
// abonnement Stripe. Sinon 409 : l'app montre la porte d'avant (son choix).
async function annulerCompteOAuthNeuf(req, res) {
  const g = await gardesSuppression(req, res);
  if (!g) return;
  const { u, SERVICE, proprio } = g;
  const REFUS = (raison) => repondre(res, 409, { ok: false, annule: false, raison, message: NON_TOUCHE });
  let fiche = null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(u.id)}`, { headers: sbCle(SERVICE), signal: AbortSignal.timeout(8000) });
    if (!r.ok) return repondre(res, 503, { ok: false, annule: false, raison: 'fiche', message: NON_TOUCHE });
    fiche = await r.json();
  } catch (_) { return repondre(res, 503, { ok: false, annule: false, raison: 'fiche', message: NON_TOUCHE }); }
  if (!fiche || fiche.id !== u.id) return REFUS('fiche');
  const fournisseur = compteOAuthAnnulable(fiche);
  if (!fournisseur) return REFUS('pas-neuf');
  const inv = await inventaire({ url: SUPABASE_URL, service: SERVICE, owner: u.id, proprio });
  if (!inv) return repondre(res, 503, { ok: false, annule: false, raison: 'inventaire', message: NON_TOUCHE });
  if (Object.values(inv).some((n) => n !== 0)) return REFUS('pas-vide');
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { ok: false, annule: false, raison: 'abonnement', message: NON_TOUCHE });
  if (ligne && (ligne.abonnement_stripe || ligne.client_stripe)) return REFUS('abonnement');
  await fermerSessions(req);
  const r = await effacerCompte({ url: SUPABASE_URL, service: SERVICE, owner: u.id, proprio, inv });
  try { await noterJournal({ url: SUPABASE_URL, service: SERVICE, owner: u.id, ok: r.ok, nombres: { ...inv, oauthSansCompte: 1 } }); } catch (_) {}
  return repondre(res, r.ok ? 200 : 502, { ok: r.ok, annule: r.ok, fournisseur });
}

// La session est vérifiée avant toute lecture du CDN.
async function photo(req, res) {
  const vendeur = await vendeurExige(req,res);
  if (!vendeur) return;
  { const d = prendreDebit('photo', vendeur.id); if (!d.ok) return refuserTropVite(res, d); }
  const corps = await lireCorpsJson(req);
  const r = await lirePhoto(corps && corps.url);
  if (r.status!==200) return repondre(res,r.status,{erreur:'photo indisponible'});
  res.setHeader('Content-Type',r.type);
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','private, max-age=3600');
  res.setHeader('Vary','Authorization');
  return res.status(200).send(r.octets);
}

// ── Super PDP : la session d'abord, puis SA connexion (api/_lib/superpdp.js) ─
async function superpdp(req, res) {
  const vendeur = await vendeurExige(req, res);
  if (!vendeur) return;
  const corps = req.method === 'POST' ? await lireCorpsJson(req) : null;
  return routeSuperPdp(req, res, { vendeur, corps, acces: await accesVendeur(vendeur.id) });
}

// ── La facture Pro : émettre, numéroter, envoyer depuis SA boîte (api/_lib/facture-pro.js)
async function facturePro(req, res) {
  const vendeur = await vendeurExige(req, res);
  if (!vendeur) return;
  const corps = req.method === 'POST' ? await lireCorpsJson(req) : null;
  return routeFacturePro(req, res, { vendeur, corps, acces: await accesVendeur(vendeur.id), cloisonnee: await baseCloisonnee() });
}

// ── (10 nov., lot S) La facture Pro des ventes Leboncoin / eBay / Vestiaire (api/_lib/facture-autres.js)
async function factureAutre(req, res) {
  const vendeur = await vendeurExige(req, res);
  if (!vendeur) return;
  const corps = req.method === 'POST' ? await lireCorpsJson(req) : null;
  return routeFactureAutre(req, res, { vendeur, corps, acces: await accesVendeur(vendeur.id), cloisonnee: await baseCloisonnee() });
}

// ── SIRET → nom de l'entreprise (api/_lib/entreprise.js) : la session d'abord ─
async function entreprise(req, res) {
  const vendeur = await vendeurExige(req, res);
  if (!vendeur) return;
  // (16 déc., lot compte-pro-siret) un vendeur ne vide pas le quota du registre public pour les autres.
  const d = prendreDebit('entreprise', vendeur.id);
  if (!d.ok) return refuserTropVite(res, d);
  const r = await routeEntreprise(req.query && req.query.siret);
  return repondre(res, r.status, r.body);
}

// ── Le mode équipe : la session d'abord (api/_lib/equipe.js) ─────────────────
async function equipe(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  const corps = req.method === 'POST' ? await lireCorpsJson(req) : null;
  return routeEquipe(req, res, { utilisateur, corps });
}

// ── La carte de la communauté : la session d'abord (api/_lib/communaute.js) ──
async function communaute(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  const corps = req.method === 'POST' ? await lireCorpsJson(req) : null;
  return routeCommunaute(req, res, { utilisateur, corps: corps || {} });
}

// ── « Se connecter avec Discord » : la session d'abord (api/_lib/discord.js) ──
async function discordDebut(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  const corps = await lireCorpsJson(req);
  return debutDiscord(req, res, utilisateur, corps || {});
}

async function discordAttente(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  const corps = await lireCorpsJson(req);
  return attenteDiscord(req, res, utilisateur, corps || {});
}

// ── LES E-MAILS DE L'ESSAI GRATUIT (5 nov., api/_lib/relances-essai.js) ─────
//   GET  ?d=<jeton>        le lien « ne plus recevoir ces rappels » de l'e-mail :
//                          N'ÉCRIT RIEN, montre une page avec UN bouton (un
//                          antivirus de messagerie ouvre les liens tout seul :
//                          un GET qui désinscrit désinscrirait sans clic) ;
//   POST ?d=<jeton>&page=1 ce bouton : désinscrit CE compte, répond la page ;
//   POST ?d=<jeton>        le « un clic » du logiciel de messagerie
//                          (RFC 8058, `List-Unsubscribe-Post`), réponse JSON ;
//   GET  (session)         ce que Réglages montre : envoi configuré ? (ce qui
//                          manque, au propriétaire seul), en essai ?, inscrit ?,
//                          ce qui est parti ;
//   POST (session) {abonne} son choix depuis Réglages.
// (7 déc., fix-mails-cycle) LA PAGE PARLE LA LANGUE DE L'E-MAIL : celle du compte du jeton (`user_metadata.langue`,
// `adresseDuCompte`), sinon celle du navigateur (Accept-Language), sinon le français — les cinq langues de VRM, mots
// dans api/_lib/mail-textes.js (`desinsc.*`). Elle nomme ce qu'elle coupe : « les conseils et rappels de VRM » (essai,
// inscription, essai fini, retour — le choix `relances_essai_choix`), jamais « les e-mails de l'essai » à qui n'en a eu.
const langueNavigateurReq = (req) => { const m = /^\s*([a-z]{2})/i.exec(String((req && req.headers && req.headers['accept-language']) || '')); return langueMail(m ? m[1] : 'fr'); };
async function langueDeLaPage(owner, req) {
  if (owner) { try { const a = await adresseDuCompte(owner); if (a && a.etat === 'ok' && a.langue) return langueMail(a.langue); } catch (_) {} }
  return langueNavigateurReq(req);
}
// `quoi` : conseils · mois · semaine ; `etat` : question · fait · inconnu · echec.
const pageDesinscription = (res, code, langue, quoi, etat, bouton) => {
  const L = langueMail(langue), T = (k) => tm(L, `desinsc.${k}`);
  const titre = etat === 'question' ? T(`${quoi}Titre`) : etat === 'fait' ? T('faitTitre') : etat === 'inconnu' ? T('inconnuTitre') : T('echecTitre');
  const texte = etat === 'question' ? T(quoi) : etat === 'fait' ? T(`${quoi}Fait`) : etat === 'inconnu' ? T('inconnu') : T('echec');
  return pageRelance(res, code, titre, texte, bouton, L);
};
const pageRelance = (res, code, titre, texte, bouton, langue = 'fr') => {
  const L = langueMail(langue);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // (29 déc., revue api) Le noir du kit des e-mails (`VERRE`, api/_lib/mail-verre.js) : la page où l'on arrive depuis un
  // e-mail noir n'est plus un blanc et un bleu d'un autre produit ; LE bouton = la pilule blanche au mot noir ; le lien
  // « Ouvrir VRM » est un bloc de 44 px (le doigt), dans le gris du kit.
  const V = VERRE;
  res.status(code).send(`<!doctype html><html lang="${L}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>VRM</title><meta name="robots" content="noindex"></head>`
    + `<body style="margin:0;padding:40px 16px;background:${V.toile};color:${V.texte};font:17px/1.5 ${V.police}">`
    + `<main style="max-width:480px;margin:0 auto"><h1 style="font-size:22px;margin:0 0 12px;color:${V.titre}">${e(titre)}</h1><p style="margin:0 0 20px;color:${V.texte}">${e(texte)}</p>`
    + (bouton ? `<form method="post" action="${e(bouton)}" style="margin:0 0 20px"><button type="submit" style="font:inherit;font-weight:600;color:${V.pleinMot};background:${V.plein};border:0;border-radius:${V.rayonBouton}px;min-height:44px;padding:10px 24px;cursor:pointer">${e(tm(L, 'desinsc.bouton'))}</button></form>` : '')
    + `<a href="${APP_URL}" style="display:inline-flex;align-items:center;min-height:44px;color:${V.gris};text-decoration:underline">${e(tm(L, 'desinsc.ouvrir'))}</a></main></body></html>`);
};
// ── (24 déc., lot comptes-confiance) ÊTRE PRÉVENU DES PANNES (api/_lib/statut-abonnes.js) ──────────────────
//   GET/POST ?mode=statut-abonnement (session)   son choix, depuis Réglages → Notifications (opt-in) ;
//   GET  ?mode=statut-desabonner&d=<jeton>        la page « ne plus être prévenu » (un bouton : un GET ne désinscrit pas tout seul) ;
//   POST ?mode=statut-desabonner&d=<jeton>        le « un clic » de la messagerie (RFC 8058) ou le bouton de la page.
const cleServiceAbo = () => process.env.SUPABASE_SERVICE_KEY || '';
async function lireAboStatut(owner) {
  if (!cleServiceAbo()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_STATUT_ABO}&select=data&limit=1`, { headers: sbCle(cleServiceAbo()) });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return null;
    return (j[0] && j[0].data && typeof j[0].data === 'object') ? j[0].data : {};
  } catch (_) { return null; }
}
async function ecrireAboStatut(owner, data) {
  if (!cleServiceAbo()) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(cleServiceAbo()), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ owner, id: ID_STATUT_ABO, data, updated_at: new Date().toISOString() }]) });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}
async function statutAbonnement(req, res) {
  const corps = req.method === 'POST' ? await lireCorpsJson(req) : null;
  const r = await routeStatutAbonnement(req, corps, { utilisateurDe, lire: lireAboStatut, ecrire: ecrireAboStatut, pret: configurationRelances().pret });
  return repondre(res, r.code, r.corps);
}
async function statutDesabonner(req, res) {
  const m = req.method, d = String((req.query && req.query.d) || '');
  const owner = lireJetonDesabonnement(d, cleServiceAbo());
  if (!owner) return m === 'GET' ? pageDesinscription(res, 400, langueNavigateurReq(req), 'pannes', 'inconnu') : repondre(res, 400, { ok: false });
  if (m === 'GET') return pageDesinscription(res, 200, await langueDeLaPage(owner, req), 'pannes', 'question', `/api/compte?mode=statut-desabonner&d=${encodeURIComponent(d)}&page=1`);
  if (m !== 'POST') return repondre(res, 405, { ok: false });
  const ok = await ecrireAboStatut(owner, { abonne: false, at: new Date().toISOString(), par: 'lien' });
  if (String((req.query && req.query.page) || '') !== '1') return repondre(res, ok ? 200 : 503, { ok });
  const L = await langueDeLaPage(owner, req);
  return ok ? pageDesinscription(res, 200, L, 'pannes', 'fait') : pageDesinscription(res, 503, L, 'pannes', 'echec');
}
async function relances(req, res) {
  const m = req.method;
  const d = String((req.query && req.query.d) || '');
  if (d) {
    const owner = lireJetonRelance(d);
    if (!owner) return m === 'GET' ? pageDesinscription(res, 400, langueNavigateurReq(req), 'conseils', 'inconnu') : repondre(res, 400, { ok: false });
    if (m === 'GET') {
      return pageDesinscription(res, 200, await langueDeLaPage(owner, req), 'conseils', 'question', `/api/compte?mode=relances&d=${encodeURIComponent(d)}&page=1`);
    }
    if (m !== 'POST') return repondre(res, 405, { ok: false });
    const ok = await ecrireChoixRelance(owner, false);
    if (String((req.query && req.query.page) || '') !== '1') return repondre(res, ok ? 200 : 503, { ok });
    const L = await langueDeLaPage(owner, req);
    return ok ? pageDesinscription(res, 200, L, 'conseils', 'fait') : pageDesinscription(res, 503, L, 'conseils', 'echec');
  }
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'connexion-injoignable' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (m === 'POST') {
    const corps = await lireCorpsJson(req);
    if (!corps || typeof corps.abonne !== 'boolean') return repondre(res, 400, { ok: false, raison: 'corps' });
    if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 503, { ok: false, raison: 'non-configure' });
    const ok = await ecrireChoixRelance(u.id, corps.abonne);
    return repondre(res, ok ? 200 : 503, { ok, abonne: ok ? corps.abonne : undefined });
  }
  const cfg = configurationRelances();
  const [acc, ligne] = await Promise.all([accesDe(req), ligneDe(req)]);
  const service = !!process.env.SUPABASE_SERVICE_KEY;
  const [choix, envois] = service ? await Promise.all([lireChoixRelance(u.id), lireEnvoisRelance(u.id)]) : [null, null];
  return repondre(res, 200, {
    ok: true,
    configure: cfg.pret,
    // Les noms des variables manquantes : au propriétaire seul (lui seul les pose).
    manque: acc && acc.proprietaire ? cfg.manque : undefined,
    proprietaire: acc ? acc.proprietaire : null,
    essai: ligne === undefined ? null : !!(ligne && ligne.statut === 'trialing'),
    finEssai: ligne && ligne.statut === 'trialing' ? ligne.fin_periode : null,
    // Trois états : true inscrit · false désinscrit · null pas su.
    abonne: choix ? choix.desinscrit !== true : null,
    envois: envois && envois.envois && typeof envois.envois === 'object'
      ? Object.fromEntries(Object.entries(envois.envois).filter(([k]) => ['j1', 'j3', 'j6'].includes(k)).map(([k, v]) => [k, { at: v && v.at, issue: v && v.issue }]))
      : (envois ? {} : null),
  });
}

// ── LES NOUVELLES DEMANDÉES (24 déc., arrivee-client, api/_lib/lettre-choix.js) ─
//   GET  ?d=<jeton>        le lien « ne plus recevoir » : N'ÉCRIT RIEN, une page avec UN bouton (un antivirus ouvre les liens) ;
//   POST ?d=<jeton>&page=1 ce bouton : lettre éteinte, attentes closes ;
//   POST ?d=<jeton>        le « un clic » du logiciel de messagerie (RFC 8058) ;
//   GET  (session)         { lettre: bool|null, attente: { leboncoin: bool, vestiaire: bool }|null, configure } ;
//   POST (session) { lettre?: bool, attente?: { site: bool } } : lu, fusionné, réécrit — une lecture ratée n'écrit RIEN.
async function lettreRoute(req, res) {
  const m = req.method;
  const d = String((req.query && req.query.d) || '');
  if (d) {
    const owner = lireJetonLettre(d);
    if (!owner) return m === 'GET' ? pageDesinscription(res, 400, langueNavigateurReq(req), 'lettre', 'inconnu') : repondre(res, 400, { ok: false });
    if (m === 'GET') return pageDesinscription(res, 200, await langueDeLaPage(owner, req), 'lettre', 'question', `/api/compte?mode=lettre&d=${encodeURIComponent(d)}&page=1`);
    if (m !== 'POST') return repondre(res, 405, { ok: false });
    const ok = await ecrireLigneLettre(owner, toutCoupe());
    if (String((req.query && req.query.page) || '') !== '1') return repondre(res, ok ? 200 : 503, { ok });
    const L = await langueDeLaPage(owner, req);
    return ok ? pageDesinscription(res, 200, L, 'lettre', 'fait') : pageDesinscription(res, 503, L, 'lettre', 'echec');
  }
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'connexion-injoignable' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 503, { ok: false, raison: 'non-configure' });
  const lue = await lireLigneLettre(u.id);
  const vue = (x) => { const c = lireChoixLettre(x); return { lettre: c.lettre, attente: { leboncoin: !!c.attente.leboncoin, vestiaire: !!c.attente.vestiaire } }; };
  if (m === 'GET') {
    if (lue === undefined) return repondre(res, 200, { ok: true, lettre: null, attente: null, configure: configurationRelances().pret });
    return repondre(res, 200, { ok: true, ...vue(lue), configure: configurationRelances().pret });
  }
  const corps = await lireCorpsJson(req);
  if (lue === undefined) return repondre(res, 503, { ok: false, raison: 'lecture' });
  const nouvelle = appliquerDemande(lue, corps);
  if (!nouvelle) return repondre(res, 400, { ok: false, raison: 'corps' });
  const ok = await ecrireLigneLettre(u.id, nouvelle);
  return repondre(res, ok ? 200 : 503, ok ? { ok: true, ...vue(nouvelle) } : { ok: false });
}

// ── LE BILAN DU MOIS PAR E-MAIL (8 nov., api/_lib/bilan-mois.js) ─────────────
//   GET  ?d=<jeton>        le lien « ne plus recevoir ce bilan » : N'ÉCRIT RIEN,
//                          une page avec UN bouton (un antivirus ouvre les liens) ;
//   POST ?d=<jeton>&page=1 ce bouton : éteint le bilan de CE compte ;
//   POST ?d=<jeton>        le « un clic » du logiciel de messagerie (RFC 8058) ;
//   GET  (session)         { actif: true|false|null, defaut, configure, envois } — Réglages ;
//   POST (session) {actif} son choix depuis Réglages.
// (22 nov., remplace le défaut du 13 nov. par date de création) Le défaut : ALLUMÉ seulement si l'envoi est
// configuré (`choixEffectif(choix, configure)`, la règle du cron) ; un choix posé gagne toujours.
async function bilanMois(req, res) {
  const m = req.method;
  const d = String((req.query && req.query.d) || '');
  if (d) {
    const owner = lireJetonBilan(d);
    if (!owner) return m === 'GET' ? pageDesinscription(res, 400, langueNavigateurReq(req), 'mois', 'inconnu') : repondre(res, 400, { ok: false });
    if (m === 'GET') return pageDesinscription(res, 200, await langueDeLaPage(owner, req), 'mois', 'question', `/api/compte?mode=bilan-mois&d=${encodeURIComponent(d)}&page=1`);
    if (m !== 'POST') return repondre(res, 405, { ok: false });
    const ok = await ecrireChoixBilan(owner, false);
    if (String((req.query && req.query.page) || '') !== '1') return repondre(res, ok ? 200 : 503, { ok });
    const L = await langueDeLaPage(owner, req);
    return ok ? pageDesinscription(res, 200, L, 'mois', 'fait') : pageDesinscription(res, 503, L, 'mois', 'echec');
  }
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'connexion-injoignable' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (m === 'POST') {
    const corps = await lireCorpsJson(req);
    if (!corps || typeof corps.actif !== 'boolean') return repondre(res, 400, { ok: false, raison: 'corps' });
    if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 503, { ok: false, raison: 'non-configure' });
    const ok = await ecrireChoixBilan(u.id, corps.actif);
    return repondre(res, ok ? 200 : 503, { ok, actif: ok ? corps.actif : undefined });
  }
  const [choix, envois] = await Promise.all([lireChoixBilan(u.id), lireEnvoisBilan(u.id)]);
  const configure = configurationRelances().pret;
  return repondre(res, 200, {
    ok: true,
    configure,
    // Trois états : true allumé · false éteint · null pas su — la MÊME règle que le cron
    // (`choixEffectif`) ; `defaut` : il n'a rien choisi, c'est le défaut (22 nov. : allumé si l'envoi est configuré).
    actif: choixEffectif(choix, configure),
    defaut: !(choix && typeof choix === 'object' && typeof choix.actif === 'boolean'),
    envois: envois && envois.mois && typeof envois.mois === 'object'
      ? Object.fromEntries(Object.entries(envois.mois).slice(-6).map(([k, v]) => [k, { at: v && v.at, issue: v && v.issue }]))
      : (envois === undefined ? null : {}),
  });
}

// ── « M'ENVOYER UN E-MAIL D'ESSAI » (8 nov., api/_lib/mail-essai.js) ─────────
// Sur SON clic, à l'adresse de SON compte (jamais une adresse du corps), 3 par heure.
async function mailEssaiRoute(req, res) {
  const u = await utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'connexion-injoignable' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  const r = await envoyerMailEssai({ owner: u.id });
  return repondre(res, r.code, r.corps);
}

// ── « SIGNALER UN PROBLÈME » (6 nov., api/_lib/signalement.js) ───────────────
// La session d'abord : l'identifiant du compte VRM est celui de SA session,
// jamais un champ du corps. Le reste (où c'est rangé, l'anti-abus, la
// notification, la liste du propriétaire) vit dans la règle.
async function signalement(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  // (15 nov.) `?quoi=suivi` : SES signalements et la réponse (toute session, filtrés sur elle).
  if (req.method === 'GET' && req.query && req.query.quoi === 'suivi') { res.setHeader('Cache-Control', 'no-store'); const r = await suiviSignalements({ utilisateur }); return repondre(res, r.code, r.corps); }
  if (req.method === 'GET') { const r = await listerSignalements({ utilisateur, unId: (req.query && req.query.id) || null }); return repondre(res, r.code, r.corps); }
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  if (corps.action === 'traite') { const r = await marquerTraite({ utilisateur, corps }); return repondre(res, r.code, r.corps); }
  // (16 nov., satisfaction-clients) Reçu · en cours · corrigé : au passage à « corrigé », UNE notification à celui qui
  // l'a envoyé (ses appareils, son contexte). La notification ne décide jamais du « enregistré ».
  if (corps.action === 'etat') {
    const r = await changerEtatSignalement({ utilisateur, corps });
    if (r.code === 200 && r.prevenir) { try { const p = await contexteVendeur.run({ owner: r.de }, () => sendPushToAll(notifCorrige({ mot: r.mot }))); r.corps.notifie = !!(p && p.sent > 0); } catch (_) { r.corps.notifie = false; } }
    return repondre(res, r.code, r.corps);
  }
  // (15 nov.) La réponse du propriétaire : rangée sur le signalement, puis UNE notification à
  // celui qui l'a envoyé (ses appareils, son contexte). La notification ne décide jamais du « envoyé ».
  if (corps.action === 'repondre') {
    const r = await repondreSignalement({ utilisateur, corps });
    if (r.code === 200 && r.de) { try { const p = await contexteVendeur.run({ owner: r.de }, () => sendPushToAll(notifReponse({ reponse: r.reponse }))); r.corps.notifie = !!(p && p.sent > 0); } catch (_) { r.corps.notifie = false; } }
    return repondre(res, r.code, r.corps);
  }
  // (21 déc., emails-signaler) + l'e-mail à l'éditeur (capture jointe), une fois par id rangé ; SMTP pas configuré ⇒ rien ne part.
  const r = await envoyerSignalement({ utilisateur, corps, pousser: (notif, proprio) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(notif)), mailer: mailerSignalement() });
  return repondre(res, r.code, r.corps);
}

// ── « ÉCRIRE AU SUPPORT » (13 nov., lot 55, api/_lib/demande-aide.js) ────────
// POST (session) : envoyer — rangé chez LUI (owner = sa session), 5/h, scellé.
// GET et POST {action:'traitee'} : le PROPRIÉTAIRE de l'installation seul (403).
async function demandeAide(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  res.setHeader('Cache-Control', 'no-store');
  // (1er déc., lot aide-question) `vue=config` : le lien de la communauté Discord et « le relais existe » (oui/non).
  if (req.method === 'GET' && req.query && req.query.vue === 'config') return repondre(res, 200, configAide());
  if (req.method === 'GET' && req.query && req.query.capture) { const r = await lireCaptureAide({ utilisateur, cle: String(req.query.capture) }); return repondre(res, r.code, r.corps); }
  // (24 déc., 55 · 75) Le client : SES demandes et leurs réponses ; SON accès du support. Le propriétaire : les accès
  // ouverts, et la lecture pendant l'accès (journalisée chez le client, api/_lib/support-plus.js).
  const vue = String((req.query && req.query.vue) || '');
  if (req.method === 'GET' && vue === 'miennes') { const r = await mesDemandes({ utilisateur }); return repondre(res, r.code, r.corps); }
  if (req.method === 'GET' && vue === 'mon-acces') { const r = await monAcces({ utilisateur }); return repondre(res, r.code, r.corps); }
  if (req.method === 'GET' && vue === 'acces') { const r = await accesOuverts({ utilisateur }); return repondre(res, r.code, r.corps); }
  if (req.method === 'GET' && vue === 'lire') { const r = await lireCommeSupport({ utilisateur, de: req.query.de, ligne: req.query.ligne }); return repondre(res, r.code, r.corps); }
  if (req.method === 'GET') { const r = await listerDemandesAide({ utilisateur }); if (r.code === 200) r.corps.demandes = await joindreReponses(r.corps.demandes); return repondre(res, r.code, r.corps); }
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  if (corps.action === 'traitee') { const r = await marquerDemandeTraitee({ utilisateur, corps }); return repondre(res, r.code, r.corps); }
  if (corps.action === 'repondre') { const r = await repondreDemande({ utilisateur, corps, mailer: mailerSmtp(), pousser: (notif, owner) => contexteVendeur.run({ owner }, () => sendPushToAll(notif)) }); return repondre(res, r.code, r.corps); }
  if (corps.action === 'acces-ouvrir') { const r = await ouvrirAcces({ utilisateur }); return repondre(res, r.code, r.corps); }
  if (corps.action === 'acces-fermer') { const r = await fermerAcces({ utilisateur }); return repondre(res, r.code, r.corps); }
  const r = await envoyerDemandeAide({ utilisateur, corps, mailer: mailerSmtp(), pousser: (notif, proprio) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(notif)) });
  return repondre(res, r.code, r.corps);
}

// ── LA BOÎTE À IDÉES (24 déc., proposition 100, api/_lib/boite-idees.js) ─────────────────────────────────────────
async function boiteIdees(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') { const r = await listerIdees({ utilisateur }); return repondre(res, r.code, r.corps); }
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  const r = await agirIdee({ utilisateur, corps });
  return repondre(res, r.code, r.corps);
}

// ── LES AVIS DE VRAIS CLIENTS (1er déc., lot avis-clients, api/_lib/avis-clients.js) ─────────────────────────────
// GET `vue=publics` SANS session : les avis CHOISIS par Julien ET acceptés par leur auteur (prénom, note, texte, mois).
// GET (session) : faut-il poser la question, et SON avis. GET `vue=tous` : la liste, au PROPRIÉTAIRE seul (403 sinon).
// POST (session) { action: 'repondre' | 'plus-tard' | 'non-merci' | 'retirer-accord' | 'supprimer' } — toujours SA ligne
// (l'owner vient de SA session, jamais du corps) ; propriétaire seul : { action: 'publier', owner, publier }.
async function avisClients(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const vue = String((req.query && req.query.vue) || '');
  if (req.method === 'GET' && vue === 'publics') {
    const proprio = await proprioAlertes().catch(() => null);
    const [choisis, avis] = proprio ? await Promise.all([lirePublies(proprio), tousLesAvis()]) : [undefined, undefined];
    if (choisis === undefined || avis === undefined) return repondre(res, 503, { ok: false });
    res.setHeader('Cache-Control', 'public, max-age=300');
    return repondre(res, 200, { ok: true, avis: avisPublics(avis, choisis) });
  }
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!process.env.SUPABASE_SERVICE_KEY) return repondre(res, 503, { ok: false, raison: 'non-configure' });
  const owner = String(u.id).toLowerCase();
  const proprio = await proprioAlertes().catch(() => null);
  const estProprio = !!proprio && proprio === owner;
  // La liste et le choix : au propriétaire seul.
  if (vue === 'tous' || (req.method === 'POST' && req.query && req.query.action === 'publier')) {
    if (!estProprio) return repondre(res, 403, { ok: false, raison: 'proprietaire' });
  }
  if (req.method === 'GET' && vue === 'tous') {
    const [avis, choisis] = await Promise.all([tousLesAvis(), lirePublies(proprio)]);
    if (avis === undefined || choisis === undefined) return repondre(res, 503, { ok: false });
    const ch = new Set(choisis);
    // Jamais l'identifiant du client à l'écran : un rang ; l'owner sert seulement au geste « Afficher » (propriétaire).
    return repondre(res, 200, { ok: true, avis: avis.map((a) => ({ id: a.owner, note: a.d.note, texte: a.d.texte || '', accord: a.d.accordPrenom === true, prenom: a.d.accordPrenom ? (a.d.prenom || null) : null, at: a.d.at || null, choisi: ch.has(a.owner) && a.d.accordPrenom === true })) });
  }
  const [acc, ligne, avis] = await Promise.all([accesDe(req), ligneDe(req), lireAvis(owner)]);
  if (acc === undefined || ligne === undefined || avis === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su' });
  const sub = !acc.proprietaire && ligne && abonnementActif(ligne.statut) ? await abonnementStripeDe(ligne) : null;
  const etat = aDemander({ proprietaire: acc.proprietaire || estProprio, statut: ligne ? ligne.statut : null, debutMs: debutPaye(sub), avis });
  const mien = avis && Number.isInteger(avis.note) ? { note: avis.note, texte: avis.texte || '', accordPrenom: avis.accordPrenom === true, prenom: avis.prenom || null, at: avis.at || null } : null;
  if (req.method === 'GET') return repondre(res, 200, { ok: true, demander: etat.demander, plusTardPossible: etat.plusTardPossible, mien });
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  const at = new Date().toISOString();
  if (corps.action === 'publier') {
    if (!estProprio) return repondre(res, 403, { ok: false, raison: 'proprietaire' });
    const cible = String(corps.owner || '').toLowerCase();
    const [tous, choisis] = await Promise.all([tousLesAvis(), lirePublies(proprio)]);
    if (tous === undefined || choisis === undefined) return repondre(res, 503, { ok: false });
    const a = tous.find((x) => x.owner === cible);
    if (!a) return repondre(res, 404, { ok: false, raison: 'avis' });
    if (corps.publier === true && a.d.accordPrenom !== true) return repondre(res, 409, { ok: false, raison: 'sans-accord' });
    const liste = corps.publier === true ? [...choisis, cible] : choisis.filter((x) => x !== cible);
    return (await ecrirePublies(proprio, liste)) ? repondre(res, 200, { ok: true, choisi: corps.publier === true }) : repondre(res, 503, { ok: false, raison: 'ecriture' });
  }
  if (corps.action === 'repondre') {
    if (mien) return repondre(res, 409, { ok: false, raison: 'deja' });
    if (!etat.demander) return repondre(res, 409, { ok: false, raison: etat.raison || 'pas-maintenant' });
    const d = normaliserAvis(corps);
    if (!d) return repondre(res, 400, { ok: false, raison: 'note' });
    return (await ecrireAvis(owner, { ...d, at })) ? repondre(res, 200, { ok: true }) : repondre(res, 503, { ok: false, raison: 'ecriture' });
  }
  if (corps.action === 'plus-tard' || corps.action === 'non-merci') {
    if (!etat.demander) return repondre(res, 409, { ok: false, raison: etat.raison || 'pas-maintenant' });
    if (corps.action === 'plus-tard' && !etat.plusTardPossible) return repondre(res, 409, { ok: false, raison: 'plus-tard-deja' });
    const d = corps.action === 'plus-tard' ? { plusTard: at, at } : { ...(avis || {}), refus: at, at };
    return (await ecrireAvis(owner, d)) ? repondre(res, 200, { ok: true }) : repondre(res, 503, { ok: false, raison: 'ecriture' });
  }
  if (corps.action === 'retirer-accord' || corps.action === 'supprimer') {
    if (!mien) return repondre(res, 404, { ok: false, raison: 'avis' });
    const d = corps.action === 'supprimer' ? { refus: at, at } : { ...avis, accordPrenom: false, prenom: null, at: avis.at };
    return (await ecrireAvis(owner, d)) ? repondre(res, 200, { ok: true }) : repondre(res, 503, { ok: false, raison: 'ecriture' });
  }
  return repondre(res, 400, { ok: false, raison: 'action' });
}

// ── « ENVOYER UN RAPPORT » DE L'EXTENSION (12 nov., ext. 5.371, api/_lib/rapport-extension.js) ──
// POST : la session de l'extension ; l'état technique seulement (liste blanche
// rejouée ici). GET : le vendeur sa ligne ; le PROPRIÉTAIRE tous les vendeurs.
async function rapportExtension(req, res) {
  const utilisateur = await vendeurExige(req, res);
  if (!utilisateur) return;
  if (req.method === 'GET') { const r = await listerRapportsExt({ utilisateur, de: (req.query && req.query.de) || null }); return repondre(res, r.code, r.corps); }
  const corps = await lireCorpsJson(req);
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { ok: false, raison: 'corps' });
  const r = await recevoirRapportExt({ utilisateur, corps, pousser: (notif, proprio) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(notif)) });
  return repondre(res, r.code, r.corps);
}

// ── LES TEMPS RÉELS DES VENDEURS (6 nov., v36, api/_lib/mesures-terrain.js) ──
// POST : un `sendBeacon` de l'app (corps en texte, jeton DANS le corps — un
// beacon ne porte pas d'en-tête), au plus une fois par minute ; le jeton est
// vérifié, jamais rangé. GET : le PROPRIÉTAIRE de l'installation seulement.
async function mesures(req, res) {
  if (req.method === 'GET') {
    const utilisateur = await vendeurExige(req, res);
    if (!utilisateur) return;
    const r = await listerMesures({ utilisateur, quoi: String((req.query && req.query.quoi) || '') });
    return repondre(res, r.code, r.corps);
  }
  const brut = await corpsBrut(req);
  const corps = brut || (req.body && typeof req.body === 'object' ? req.body : null);
  // (8 nov.) Une alerte de plantage groupée part au PROPRIÉTAIRE (ses appareils), jamais au vendeur.
  const r = await recevoirMesures({ corps, jetonEntete: jetonDe(req), verifierJeton: (j) => utilisateurDe({ headers: { authorization: 'Bearer ' + j } }), pousser: (notif, proprio) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(notif)) });
  return repondre(res, r.code, r.corps);
}

// ── Santé : des OUI/NON (route publique), et l'état de la page /etat ─────────
// (6 nov.) `etat` : base · e-mails · notifications ('ok' | 'panne' | 'inconnu')
// et l'heure de la vérification, pour public/etat.html — aucune donnée d'un
// vendeur (api/_lib/etat-public.js). LÉGER : une requête de deux scalaires,
// gardée 30 s en mémoire, et 30 s au cache de Vercel (`s-maxage`).
// (12 nov., agent2-fiabilite-prod) Ce que la surveillance lit (ok, serviceKey, owner,
// `etat.base`) reste PUBLIC ; les oui/non de CONFIGURATION (détourage, Stripe,
// webhook Stripe, e-mails de l'essai) ne disent plus à n'importe qui quelles portes
// sont posées : ils ne partent (`config`) qu'au PROPRIÉTAIRE de l'installation, avec
// SA session, et jamais par le cache partagé. Tenu par scripts/audit-sante-publique.cjs.
async function configPourProprietaire(req) {
  if (!String((req.headers && (req.headers.authorization || req.headers.Authorization)) || '')) return undefined;
  const u = await utilisateurDe(req).catch(() => null);
  const proprio = u && u.id ? await proprioAlertes().catch(() => null) : null;
  if (!proprio || String(u.id).toLowerCase() !== proprio) return undefined;
  // (24 déc., lot ebay-europe-24dec, n° 71) Le jeton eBay est-il chiffré dans la base ? 'actif' · 'absente' · 'mal-formee'
  // (le NOM de la variable seulement, jamais sa valeur ; le propriétaire seul le voit, dans « Tout va bien ? »).
  return { stripe: stripePret(), stripeWebhook: !!process.env.STRIPE_WEBHOOK_SECRET, relancesEssai: configurationRelances().pret, jetonEbay: etatChiffrement() };
}
async function sante(req, res) {
  res.setHeader('Referrer-Policy', 'no-referrer');
  const config = await configPourProprietaire(req);
  res.setHeader('Cache-Control', config ? 'private, no-store' : 'public, max-age=0, s-maxage=30');
  if (config) res.setHeader('Vary', 'Authorization');
  const [etatSonde, statut0, sonde, vitrine, ebay] = await Promise.all([etatPublic({ pushPret: pushConfigure(), anon: ANON }), statutPourSante().catch(() => null), lireSondeCaptures().catch(() => null),
    // (18 déc., revue de lancement n°5) La page publique promet-elle ce que la base applique ? ('ok' · 'diverge' · 'pas-su')
    concordanceVitrineMemo({ url: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '' }).catch(() => null),
    // (24 déc., ebay-quota) Le quota eBay de TOUT VRM (api/_lib/ebay-quota.js) : niveau, panne, pourcentages — `null` = pas su.
    quotaPublic({ url: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '' }).catch(() => null)]);
  // (14 nov., fiabilité prod) GitHub ne lance les sondes que 3 à 4 fois par jour : un état de plus
  // de 15 min est relancé ICI (api/_lib/statut-sondes.js `relancerSondesSiVieilles`), puis relu.
  let statut = statut0;
  const relance = await relancerSondesSiVieilles({ statut: statut0 }).catch(() => null);
  if (relance && relance.ok) { oublierStatutPublic(); statut = await statutPourSante().catch(() => statut0); }
  // (22 déc.) LES E-MAILS : UNE RÈGLE, UNE RÉPONSE (api/_lib/etat-public.js `emailsUniques`). La sonde rangée qui ne dit
  // plus ce que dit la règle maintenant est relancée ; en attendant, `etat.emails` ET `statut.composants.emails` disent
  // la règle appliquée au collecteur relu à l'instant — jamais « ok » d'un côté et « panne » de l'autre.
  const collecteur = etatSonde ? etatSonde.collecteur : 'inconnu';
  const secretRecu = !!process.env.EMAIL_INBOUND_SECRET;
  const juger = (st) => emailsUniques({ secret: secretRecu, collecteur, composant: st && st.composants ? st.composants.emails : null, statutFrais: !!(st && !st.perime) });
  let emails = juger(statut);
  if (emails.diverge) {
    const r2 = await relancerSondesSiVieilles({ statut, divergence: true }).catch(() => null);
    if (r2 && r2.ok) { oublierStatutPublic(); statut = await statutPourSante().catch(() => statut); emails = juger(statut); }
  }
  const etat = etatSonde ? { ...etatSonde, emails: emails.public } : etatSonde;
  if (statut && !statut.perime && statut.composants && emails.diverge) {
    statut = { ...statut, composants: { ...statut.composants, emails: { etat: emails.verdict.etat, raison: emails.verdict.raison, ...(emails.verdict.reessai === true ? { reessai: true } : {}), at: (etat && etat.verifieA) || new Date().toISOString() } } };
  }
  // (1er déc.) `captures` : les lectures de Vinted en panne pour TOUS (sonde des captures) — des types et des dates,
  // `null` = pas su (jamais un feu vert) ; jugé par scripts/audit-sonde-captures.cjs (S11). Écrit en abrégé comme `statut`
  // (scripts/verifier-production.mjs prend les `clé:` du corps pour des oui/non).
  const captures = sonde ? capturesPubliques(sonde) : null;
  return repondre(res, 200, {
    ok: true,
    serviceKey: !!process.env.SUPABASE_SERVICE_KEY,
    owner: !!process.env.VRM_OWNER_UID,
    etat,
    statut,
    captures,
    vitrine,
    ebay,
    config,
  });
}

// (29 déc., revue abonnement) Les routes d'argent et d'abonnement qui écrivent (base ou Stripe) : jamais servies en « Voir comme ».
export const MODES_ARGENT = new Set(['checkout', 'portail', 'compte-vendeur', 'essai-sans-carte', 'essai-dessus', 'prolonger-essai', 'changer-plan',
  'retractation', 'resilier', 'reprendre', 'pause', 'reprendre-pause']);
const MESSAGE_VOIR_COMME_ARGENT = 'Pendant « Voir comme », rien ne se paie ni ne change.';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (corsExtension(req, res)) return;   // (8 nov.) Orion : préalable CORS des appels de l'extension
  const mode = String((req.query && req.query.mode) || 'sante');
  const m = req.method;
  // (23 déc., « Voir comme ») Le GUICHET : une requête qui pose `x-vrm-voir-comme` n'est servie que si `vrm_acces`, lu AU NOM
  // de SA session, dit propriétaire (le contrôle de l'Administration). Tout autre compte ⇒ 403, rien n'est servi.
  if (vueDemandee(req) !== null) {
    const v = appliquerVoirComme(req, await accesBrut(req));
    if (v.refus) return repondre(res, v.status, { ok: false, erreur: v.raison, raison: v.raison, message: MESSAGE_REFUS_VOIR_COMME });
    // (29 déc., revue abonnement) PENDANT « VOIR COMME », RIEN NE SE PAIE NI NE CHANGE : la vue rend `proprietaire: false`, ce qui
    // sautait le refus « propriétaire » de checkout, de l'essai sans carte (qui ÉCRIVAIT « essai utilisé » sur son e-mail et ses
    // vrais comptes Vinted), du changement d'offre, de la pause, de la résiliation… Refusées ici, avant toute écriture.
    if (MODES_ARGENT.has(mode) && m === 'POST') return repondre(res, 409, { ok: false, erreur: 'voir-comme', raison: 'voir-comme', message: MESSAGE_VOIR_COMME_ARGENT });
  }
  // (24 déc., prop. 43 « charge ») Le frein PAR VENDEUR des modes coûteux (api/_lib/debit-vendeur.js, `DEBITS_COMPTE`) : un
  // vendeur qui boucle reçoit un 429 qui dit quand réessayer, les autres sont servis. Jamais le webhook Stripe, jamais un
  // lien public ; sans session lisible, rien n'est compté (la route répond elle-même).
  if (await porteDebitCompte(req, res, mode, { utilisateurDe, jetonDe })) return;
  // (17 déc., urgence-ecran) UN FICHIER DU BUILD QUI N'EXISTE PAS (vercel.json : la réécriture `/assets/(.*)` ne s'applique
  // QUE si aucun fichier ne correspond). Avant, Vercel répondait son 404 avec l'en-tête de la règle `/assets/(.*)` —
  // `public, max-age=31536000, immutable` : un navigateur pouvait garder ce 404 un an (mise en ligne en cours de propagation,
  // l'iPhone de Julien à 20 h 41). Ici : 404, rien gardé nulle part (`no-store` d'une fonction l'emporte sur vercel.json).
  if (mode === 'asset-absent') {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(404);
    return res.end('NOT_FOUND\n');
  }
  if(mode==='profil-avatar')return routeProfilAvatar(req,res);
  if(mode==='avatar-public')return routeAvatarPublic(req,res);
  if(mode==='configuration-auth'){
    if(m!=='GET')return repondre(res,405,{ok:false});
    const cfg=configurationAuthPublique(SUPABASE_URL,ANON);
    return repondre(res,cfg?200:503,cfg?{ok:true,...cfg}:{ok:false});
  }
  if(mode==='confidentialite'){
    if(m!=='GET')return repondre(res,405,{ok:false});
    // (21 déc.) Le service de connexion qui ne répond pas (5xx, 429, délai : `undefined`) n'est PAS une session refusée : 503
    // « pas su » (le navigateur réessaie). Avant : 401, et la porte effaçait le laissez-passer et bloquait l'app.
    const u=await utilisateurDe(req);if(u===undefined)return repondre(res,503,{ok:false,raison:'verification-indisponible'});if(!u)return repondre(res,401,{ok:false,raison:'session'});
    const resultat=await verifierConfidentialite({url:SUPABASE_URL,anon:ANON,jeton:jetonDe(req),uid:u.id});
    return repondre(res,resultat.ok?200:503,{...resultat,...(resultat.ok?{uid:u.id}:{})});
  }
  // (23 déc.) `&quoi=pilotage` : les coupures et la version proposée à tous (api/_lib/pilotage-extension.js), publique, aucune donnée d'un vendeur.
  if (mode === 'config-extension' && req.query && req.query.quoi === 'pilotage') {
    if (m !== 'GET') return repondre(res, 405, { ok: false, erreur: 'GET seulement' });
    const r = await routePilotagePublic();
    res.setHeader('Cache-Control', r.code === 200 ? 'public, max-age=0, s-maxage=60' : 'no-store');
    return repondre(res, r.code, r.corps);
  }
  // (11 déc., ext. 5.613) public, des données signées ; (23 déc.) + la liste signée des fonctions coupées (`coupees`, ext. 5.774).
  if (mode === 'config-extension') {
    if (m !== 'GET') return repondre(res, 405, { ok: false, erreur: 'GET seulement' });
    // (22 déc., canal test) `&canal=1` (ext. 5.799+) : la MÊME configuration + `canal` (l'état des nouveautés en test) ;
    // canal pas lu ⇒ 503 (l'extension garde ce qu'elle a). Sans `&canal=1` : la configuration d'avant, octet pour octet.
    let config;
    if (req.query && req.query.canal === '1') {
      const d = await canalMemo().catch(() => undefined);
      if (d === undefined) { res.setHeader('Cache-Control', 'no-store'); return repondre(res, 503, { ok: false, raison: 'canal_pas_lu' }); }
      config = configAvecCanal(d, { etats: etatsExtension(d) });
    }
    const r = await routeConfigAvecCoupees({ config });
    res.setHeader('Cache-Control', r.code === 200 ? 'public, max-age=0, s-maxage=60' : 'no-store');
    return repondre(res, r.code, r.corps);
  }
  // (22 déc., canal test — docs/passation/2026-12-22-canal-test.md) GET : le statut de testeur de LA session et l'état des
  // nouveautés en test ; `&quoi=admin` et POST : le propriétaire seul (api/_lib/canal-test.js). La liste des testeurs vit
  // dans une ligne du propriétaire NEUTRE, écrite ICI avec la clé de service — jamais par un navigateur.
  if (mode === 'canal') {
    const r = await routeCanal({ methode: m, quoi: req.query && req.query.quoi, corps: m === 'POST' ? await lireCorpsJson(req).catch(() => null) : null,
      qui: async () => { const u = await utilisateurDe(req).catch(() => undefined); return u === undefined ? undefined : (u && u.id) || null; },
      proprio: () => proprioAlertes().catch(() => null), lireUtilisateurs });
    res.setHeader('Cache-Control', 'no-store');
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'operations') return routeOperations(req, res);
  // (8 nov., extension 5.326) Les ventes/achats envoyés LÉGERS par l'extension :
  // la fenêtre lue en abrégé, fusionnée ici dans la ligne (api/_lib/commandes-leger.js).
  // (20 nov., lectures-legeres) Les ventes et achats de la session, réduits, compressés, ETag/304.
  if (mode === 'commandes-lire') return routeCommandesLecture(req, res);
  // (30 nov., S4) La lecture groupée du démarrage : les groupes du magasin (src/magasin/familles.js) lus avec le jeton de
  // l'appelant (RLS), une réponse au lieu d'une par groupe (api/_lib/demarrage.js).
  if (mode === 'demarrage') return routeDemarrage(req, res);
  if (mode === 'commandes') {
    if (m === 'POST') { req.body = await lireCorpsJson(req); if (req.body === null) return repondre(res, 400, { ok: false, erreur: 'json' }); }
    return routeCommandes(req, res);
  }
  if(mode==='favoris'){
    if(m==='POST'){req.body=await lireCorpsJson(req);if(req.body===null)return repondre(res,400,{ok:false,erreur:'json'});}   // (11 nov., B145) un JSON illisible est un 400 net
    return routeFavoris(req,res);
  }
  if (mode === 'photo') return m === 'POST' ? photo(req,res) : repondre(res,405,{erreur:'POST seulement'});
  if (mode === 'drapeaux') { let d = {}; try { const o = JSON.parse(process.env.VRM_DRAPEAUX || '{}'); if (o && typeof o === 'object' && !Array.isArray(o)) d = o; } catch (_) {} res.setHeader('Cache-Control', 'no-store'); return repondre(res, 200, { drapeaux: d }); }
  if (mode === 'sante') return m === 'GET' ? sante(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'vinted-pris') return m === 'GET' ? vintedPris(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'webhook') return m === 'POST' ? webhook(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  // (22 déc., 17 h 55) PUBLIC : les places du lancement pour la page des prix (« −30 % à vie pour les 20 premiers, il en reste N »).
  // Lu par le serveur (base + coupons Stripe) ; pas su ⇒ `null`, et la page ne dit rien.
  if (mode === 'compteur-public') return routeCompteurPublic(req, res);   // (24 déc., prop. 94) public : un nombre agrégé, anonyme, en cache
  if (mode === 'places-lancement') return m === 'GET' ? routePlacesLancement(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'abonnement') return m === 'GET' ? abonnement(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'proprietaire') return m === 'GET' ? proprietaireSeul(req, res) : repondre(res, 405, { erreur: 'GET seulement' });   // (22 déc., admin-visible)
  if (mode === 'checkout') return m === 'POST' ? checkout(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'portail') return m === 'POST' ? portail(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'compte-vendeur') return m === 'POST' ? compteVendeur(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  // (20 déc., offres 10/15/20) La porte des gestes (quotas du Gratuit, plateformes de l'offre) et l'essai sans carte.
  if (mode === 'permis') return m === 'POST' ? routePermis(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'automatismes') return m === 'POST' ? routeAutomatismes(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe, planDe: (id, acc) => planServeur(id, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, simule: acc.voirComme }) }) : repondre(res, 405, { erreur: 'POST seulement' });   // (21 déc.) les réglages des automatismes, Gratuit et Extension
  // (23 déc., « À distance » à 9,99 €) la prise et l'issue d'une commande à distance, comparer-et-échanger (Gratuit refusé, dit)
  if (mode === 'commande-etat') return m === 'POST' ? routeCommandeEtat(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe, planDe: (id, acc) => planServeur(id, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, simule: acc.voirComme }) }) : repondre(res, 405, { erreur: 'POST seulement' });
  // (27 déc., Julien : « des annonces captées qui n'ont pas de numéro ») le N° donné dès la capture, app fermée (api/_lib/numeroter-serveur.js)
  if (mode === 'numeroter') return m === 'POST' ? routeNumeroter(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe, planDe: (id, acc) => planServeur(id, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, simule: acc.voirComme }) }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'lignes-geste') return m === 'POST' ? routeLignesGeste(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe, planDe: (id, acc) => planServeur(id, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, simule: acc.voirComme }) }) : repondre(res, 405, { erreur: 'POST seulement' });   // (21 déc.) les lignes de travail d'un geste, Gratuit et Extension
  if (mode === 'lignes-tiers') return m === 'POST' ? routeLignesTiers(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe }) : repondre(res, 405, { erreur: 'POST seulement' });   // (24 déc., compte-unique-tiers) les lignes lues chez un outil tiers, confrontées au registre des comptes Vinted
  if (mode === 'lecture-ponctuelle') return m === 'POST' ? routeLecturePonctuelle(req, res, { utilisateurDe, accesDe, planDe: (id, acc) => planServeur(id, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, simule: acc.voirComme }) }) : repondre(res, 405, { erreur: 'POST seulement' });   // (22 déc.) la fenêtre de lecture du Gratuit, sa dernière utilisation
  // (23 déc., accueil-parcours) GET/POST /api/compte?mode=parcours — l'état du parcours de démarrage (api/_lib/parcours-essai.js).
  if (mode === 'parcours') return (m === 'GET' || m === 'POST') ? routeParcours(req, res, m === 'POST' ? await lireCorpsJson(req) : null, { utilisateurDe, essaiDe: lireEssaiSansCarte }) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'essai-sans-carte') return m === 'POST' ? routeEssaiSansCarte(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe, ligneDe, lireVintedIds, essaiDejaUtilise, enregistrerEssai }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'liberer-place') return m === 'POST' ? routeLibererPlace(req, res) : repondre(res, 405, { erreur: 'POST seulement' });   // (21 déc.) migration 065
  if (mode === 'changer-plan') return m === 'POST' ? changerPlan(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  // (24 déc.) L'essai de 3 jours de l'offre du dessus (abonné qui paie, une fois) et la prolongation d'un essai (api/_lib/montee-offre.js).
  if (mode === 'essai-dessus') return m === 'POST' ? routeEssaiDessus(req, res, await lireCorpsJson(req), { utilisateurDe, accesDe, ligneDe, ouvertes: () => ['extension', 'pro', ...(illimiteOuvertAuxClients() ? ['illimite'] : [])] }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'prolonger-essai') return m === 'POST' ? routeProlongerEssai(req, res, { utilisateurDe, ligneDe, lireEssai: lireEssaiSansCarte }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'parrainage') return (m === 'GET' || m === 'POST') ? parrainage(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'partenaire') return (m === 'GET' || m === 'POST') ? partenaire(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });   // (15 nov.) programme partenaire
  if (mode === 'affiliation') return (m === 'GET' || m === 'POST') ? routeAffiliation(req, res, depsAffiliation) : repondre(res, 405, { erreur: 'GET ou POST' });   // (23 déc.) tableau, codes, candidatures
  if (mode === 'partenaires') return (m === 'GET' || m === 'POST') ? partenairesAdmin(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (27 déc.) L'acceptation du risque lié aux plateformes, au premier automatisme allumé (api/_lib/risques.js).
  if (mode === 'risques') return (m === 'GET' || m === 'POST') ? routeRisques(req, res, m === 'POST' ? await lireCorpsJson(req) : null, { utilisateurDe, repondre, lireJson: lireServiceJson, ecrire: ecrireLigneVendeur }) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'factures') return m === 'GET' ? factures(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  // (26 déc., art. L221-21) La rétractation en ligne d'un consommateur, 14 jours ; le remboursement reste le geste du propriétaire.
  if (mode === 'retractation') return (m === 'GET' || m === 'POST') ? routeRetractation(req, res, m === 'POST' ? await lireCorpsJson(req) : null, depsRetractation({ utilisateurDe, accesDe, ligneDe, stripeApi, ecrireStatut, ligneDeLAbonnement,
    prevenir: async (d) => { const p = await proprioAlertes().catch(() => null); if (p) await contexteVendeur.run({ owner: p }, () => sendPushToAll({ title: 'Une rétractation à rembourser', body: d.calcul ? `${(d.calcul.rendre / 100).toFixed(2).replace('.', ',')} €, sous 14 jours.` : 'Montant à calculer, sous 14 jours.', url: '/?tab=administration&onglet=demandes', cat: 'abonnement', tag: `retractation-${d.id}` })); } })) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'resilier') return m === 'POST' ? resilier(req, res, false) : repondre(res, 405, { erreur: 'POST seulement' });
  // (23 déc., Julien : « Oui, 1 à 3 mois ») La pause d'abonnement (api/_lib/pause-abonnement.js) : la même fonction, pas une 13e.
  // (24 déc., passage-1999) Le robot du passage a été montré jusqu'au bout : le serveur ne le rend plus (api/_lib/passage-calculs.js).
  if (mode === 'passage-calculs-vu') { if (m !== 'POST') return repondre(res, 405, { erreur: 'POST seulement' }); const u = await utilisateurDe(req); if (u === undefined) return repondre(res, 503, { erreur: 'connexion-injoignable' }); if (!u) return repondre(res, 401, { erreur: 'session' }); const corps = await lireCorpsJson(req).catch(() => null); const fait = await marquerPassageVu(u.id, corps && typeof corps.id === 'string' ? corps.id : ''); return repondre(res, fait ? 200 : 409, { ok: fait }); }
  if (mode === 'pause') return m === 'POST' ? routePause(req, res, await lireCorpsJson(req), { utilisateurDe, ligneDe, stripeApi, stripePret, ecrireStatut, ligneDeLAbonnement }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'reprendre-pause') return m === 'POST' ? routeReprendrePause(req, res, { utilisateurDe, ligneDe, stripeApi, stripePret, ecrireStatut, ligneDeLAbonnement }) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'reprendre') return m === 'POST' ? resilier(req, res, true) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'qr-connexion') return m === 'POST' ? qrConnexion(req, res) : repondre(res, 405, { erreur: 'POST seulement' });   // (14 nov., lot 119)
  if (mode === 'lien-aide') return (m === 'GET' || m === 'POST') ? lienAide(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });   // (14 nov., lot 120)
  if (mode === 'session-extension') return m === 'POST' ? sessionExtension(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'superpdp') return (m === 'GET' || m === 'POST') ? superpdp(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (29 nov., lot factures-acheteur) Le lien de la facture pour l'acheteur : SANS session, le jeton seul (api/_lib/facture-lien.js).
  if (mode === 'facture-lien') return m === 'GET' ? servirLienFacture(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'facture-autre') return m === 'POST' ? factureAutre(req, res) : repondre(res, 405, { erreur: 'POST' });
  if (mode === 'facture-pro') return (m === 'GET' || m === 'POST') ? facturePro(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (18 déc., sans-cle-detourage) La route de la clé du service de détourage tiers est RETIRÉE : le détourage se fait dans le
  //    navigateur (src/studioPhoto.js), sans clé. Les clés déjà rangées restent en base (rien n'est effacé), plus jamais lues.
  // (28 nov., lot ia-sans-cle) `ia-cle` RETIRÉ : aucune clé IA n'existe plus (l'IA tourne dans le navigateur). Aucune ligne
  //    `ia_cle` n'avait été rangée (mesuré le 28 nov. : 0).
  if (mode === 'equipe') return (m === 'GET' || m === 'POST') ? equipe(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'communaute') return (m === 'GET' || m === 'POST') ? communaute(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (10 nov., lot AR) La page PUBLIQUE d'un formateur (vrm.center/f/<adresse>) : SANS session,
  // clé publique ; la base (032) ne rend que nom, présentation et groupes montrés.
  if (mode === 'formateur') {
    if (m !== 'GET') return repondre(res, 405, { erreur: 'GET seulement' });
    res.setHeader('Cache-Control', 'no-store');
    const r = await pagePublique(req.query && req.query.f, ANON);
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'discord-debut') return m === 'POST' ? discordDebut(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'discord-attente') return m === 'POST' ? discordAttente(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'discord') return m === 'GET' ? retourDiscord(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'entreprise') return m === 'GET' ? entreprise(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'discord-deja') return m === 'GET' ? discordDeja(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  // (9 nov.) « Supprimer mon compte » : GET l'inventaire, POST la suppression ;
  // l'ancien `fermer` mène à la MÊME fonction (même confirmation forte).
  if (mode === 'oauth-sans-compte') return m === 'POST' ? annulerCompteOAuthNeuf(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'supprimer' || mode === 'fermer') return m === 'POST' ? supprimerCompte(req, res) : (m === 'GET' && mode === 'supprimer') ? apercuSuppression(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  // (6 nov.) « Signaler un problème » : envoyer (tous), lire et « Traité » (le propriétaire).
  if (mode === 'supprimer-annuler') return m === 'POST' ? annulerSuppression(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  if (mode === 'suppression-prevue') return m === 'GET' ? suppressionPrevue(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  if (mode === 'mes-donnees') return m === 'GET' ? mesDonnees(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  // (18 déc., idée 3) Le bandeau d'incident que Julien pose LUI-MÊME (api/_lib/annonce-incident.js) : GET public, POST le propriétaire seul.
  if (mode === 'annonce') {
    const r = await routeAnnonce({ methode: m, corps: m === 'POST' ? await lireCorpsJson(req).catch(() => null) : null,
      qui: async () => { const u = await utilisateurDe(req).catch(() => undefined); return u === undefined ? undefined : (u && u.id) || null; },
      proprio: () => proprioAlertes().catch(() => null) });
    if (m === 'GET' && r.code === 200) res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'signalement') return (m === 'GET' || m === 'POST') ? signalement(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'aide') return (m === 'GET' || m === 'POST') ? demandeAide(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'idees') return (m === 'GET' || m === 'POST') ? boiteIdees(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });   // (24 déc., 100) la boîte à idées
  if (mode === 'avis') return (m === 'GET' || m === 'POST') ? avisClients(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });   // (1er déc., lot avis-clients)
  // (23 déc.) Les signaux de panne ANONYMES de l'extension (migration 070 ; absente ⇒ 503 `migration-070`).
  if (mode === 'rapport-extension' && req.query && req.query.quoi === 'panne') {
    if (m !== 'POST') return repondre(res, 405, { ok: false, erreur: 'POST seulement' });
    const utilisateur = await vendeurExige(req, res);
    if (!utilisateur) return;
    const r = await recevoirPannes({ utilisateur, corps: await lireCorpsJson(req) });
    return repondre(res, r.code, r.corps);
  }
  // (22 déc.) Le journal des erreurs (api/_lib/journal-erreurs.js) : POST = SA session range ses erreurs (re-nettoyées,
  // bornées) ; GET = le propriétaire de l'installation seul lit la liste regroupée. Aucun e-mail, aucune notification.
  if (mode === 'erreurs') {
    if (m !== 'GET' && m !== 'POST') return repondre(res, 405, { erreur: 'GET ou POST' });
    const u = await utilisateurDe(req);
    if (u === undefined) return repondre(res, 503, { ok: false, raison: 'session-pas-su' });
    if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
    const r = m === 'GET' ? await listerErreurs({ utilisateur: u }) : await recevoirErreurs({ utilisateur: u, corps: await lireCorpsJson(req) });
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'rapport-extension') return (m === 'GET' || m === 'POST') ? rapportExtension(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (6 nov., v36) Les temps réels (anonymes, agrégés) : recevoir un lot, lire les agrégats (propriétaire).
  // (9 nov.) Le tableau de bord du PROPRIÉTAIRE de l'installation (api/_lib/pilotage.js) :
  // jeton vérifié d'abord, propriétaire seul (403 sinon), clé de service après.
  // (5 déc., lot 1 Administration) `&quoi=admin` : la liste des comptes et la santé (api/_lib/admin-comptes.js), même garde.
  // (7 déc., lot 3) `&quoi=tableau` : activité, garde de l'extension, sondes, désinscrits, support, communauté, quotas
  // (api/_lib/admin-tableau.js), même garde ; `&frais=1` passe outre la mémoire de 3 minutes.
  // (22 déc.) `&quoi=vinted` : « Vinted a changé ? » (api/_lib/admin-vinted.js) — lecture seule, aucun e-mail, aucune notification.
  // (19 déc.) `&quoi=technique` : la base, Supabase, Vercel, e-mails, notifications, extension, plantages, comptes, produit
  // et limites (api/_lib/admin-technique.js), même garde ; `SUPABASE_PAT` / `VERCEL_TOKEN` lus ici seulement, côté serveur.
  // (24 déc., props 49-50) `&quoi=erreurs-jour` : les erreurs des clients des dernières 24 h par cause, vendeurs touchés (identifiant
  // court seulement), première et dernière fois, geste ; e-mails du jour / 300 (api/_lib/erreurs-du-jour.js), même garde.
  // (23 déc.) `&quoi=extension` : interrupteurs, déploiement, retour, pannes (api/_lib/pilotage-extension.js) — propriétaire seul.
  // (24 déc., ebay-quota) `&quoi=growthcheck` : le rappel « Application Growth Check » d'eBay (api/_lib/ebay-growth-check.js) —
  // propriétaire seul (403 avant toute lecture) ; GET la carte, POST { fait: true } ⇒ plus jamais.
  if (mode === 'pilotage' && req.query && req.query.quoi === 'growthcheck') {
    if (m !== 'GET' && m !== 'POST') return repondre(res, 405, { erreur: 'GET ou POST' });
    const utilisateur = await vendeurExige(req, res);
    if (!utilisateur) return;
    res.setHeader('Cache-Control', 'no-store');
    const r = await routeGrowthCheck({ utilisateur, methode: m, corps: m === 'POST' ? await lireCorpsJson(req) : null, lireDonnee: lireDonneeEbayGc, modifierDonnee: modifierDonneeEbayGc, proprietaire: () => proprioAlertes() });
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'pilotage' && req.query && req.query.quoi === 'extension') {
    if (m !== 'GET' && m !== 'POST') return repondre(res, 405, { erreur: 'GET ou POST' });
    const utilisateur = await vendeurExige(req, res);
    if (!utilisateur) return;
    res.setHeader('Cache-Control', 'no-store');
    const r = await routePilotageAdmin({ utilisateur, methode: m, corps: m === 'POST' ? await lireCorpsJson(req) : null });
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'pilotage') {
    if (m !== 'GET') return repondre(res, 405, { erreur: 'GET seulement' });
    const utilisateur = await vendeurExige(req, res);
    if (!utilisateur) return;
    res.setHeader('Cache-Control', 'no-store');
    // (15 nov.) `&quoi=parcours` : Réglages → Nouveaux comptes (api/_lib/parcours-comptes.js), même garde.
    // (22 déc., lot admin-stats) `&quoi=stats` dans la même chaîne : api/_lib/admin-stats.js, même garde.
    const quoi = req.query && req.query.quoi;
    const r = quoi === 'parcours' ? await routeParcoursComptes({ utilisateur }) : quoi === 'stats' ? await routeStatsAdmin({ utilisateur, frais: !!(req.query && req.query.frais === '1'), noms: !!(req.query && req.query.noms === '1') }) : quoi === 'admin' ? await routeAdmin({ utilisateur }) : quoi === 'emails-ia' ? await routeEmailsIaAdmin({ utilisateur }) : quoi === 'tableau' ? await routeTableauAdmin({ utilisateur, frais: !!(req.query && req.query.frais === '1') }) : quoi === 'vinted' ? await routeVintedAdmin({ utilisateur, frais: !!(req.query && req.query.frais === '1') }) : quoi === 'erreurs-jour' ? await routeErreursDuJour({ utilisateur, frais: !!(req.query && req.query.frais === '1') }) : quoi === 'usage' ? await routeUsageAdmin({ utilisateur, frais: !!(req.query && req.query.frais === '1') }) : quoi === 'stats' ? await routeStatsAdmin({ utilisateur, frais: !!(req.query && req.query.frais === '1') }) : quoi === 'technique' ? await routeTechniqueAdmin({ utilisateur, frais: !!(req.query && req.query.frais === '1'), fonctions: FONCTIONS_API.length, prix: { solo: PRIX_CGV.centimes, pro: PRIX_PRO_CGV.centimes } }) : await routePilotage({ utilisateur, prix: { extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CGV.centimes } });
    return repondre(res, r.code, r.corps);
  }
  if (mode === 'mesures') return (m === 'GET' || m === 'POST') ? mesures(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (18 déc., lot pilotage-admin) « Aider à améliorer VRM » : un lot de compteurs (clés fermées, src/usage/regle.js), jeton vérifié,
  // pseudonyme rangé (api/_lib/usage-pilotage.js). Lu par le propriétaire seul : `mode=pilotage&quoi=usage`.
  if (mode === 'usage') {
    if (m !== 'POST') return repondre(res, 405, { erreur: 'POST seulement' });
    res.setHeader('Cache-Control', 'no-store');
    const brut = await corpsBrut(req);
    const r = await recevoirUsage({ corps: brut || (req.body && typeof req.body === 'object' ? req.body : null), verifierJeton: (j) => utilisateurDe({ headers: { authorization: 'Bearer ' + j } }) });
    return repondre(res, r.code, r.corps);
  }
  // (5 déc., Administration lot 2) Les visites de l'accueil public : SANS session, listes fermées,
  // aucun identifiant ni IP rangé (api/_lib/visites-accueil.js, src/visitesAccueil.js).
  if (mode === 'visite') {
    if (m !== 'POST') return repondre(res, 405, { erreur: 'POST seulement' });
    res.setHeader('Cache-Control', 'no-store');
    const brut = await corpsBrut(req);
    const r = await recevoirVisite({ corps: brut || (req.body && typeof req.body === 'object' ? req.body : null) });
    return repondre(res, r.code, r.corps);
  }
  // (11 nov.) Les alertes de production (api/_lib/alertes-production.js) : PROPRIÉTAIRE
  // seul (403 sinon). GET : les dernières et les interrupteurs ; POST { type, actif }.
  if (mode === 'alertes') {
    if (m !== 'GET' && m !== 'POST') return repondre(res, 405, { erreur: 'GET ou POST' });
    const utilisateur = await vendeurExige(req, res);
    if (!utilisateur) return;
    const corps = m === 'POST' ? await lireCorpsJson(req) : null;
    const r = await routeAlertes({ methode: m, utilisateur, corps, proprio: await proprioAlertes() });
    // (1er déc.) Au propriétaire seul (routeAlertes l'a vérifié : 200) : l'état de chaque type de lecture Vinted.
    if (r.code === 200 && r.corps && r.corps.ok) { const sonde = await lireSondeCaptures().catch(() => null); r.corps.captures = sonde ? capturesProprietaire(sonde) : null; }
    // (24 déc., D6) Les litiges Stripe (api/_lib/litiges-stripe.js) : `null` = pas su.
    if (r.code === 200 && r.corps && r.corps.ok && m === 'GET') r.corps.litiges = await listerLitiges({ proprio: utilisateur.id }).catch(() => null);
    return repondre(res, r.code, r.corps);
  }
  // (4 nov.) Paramètres → Mon compte : « Appareils connectés » et « Ce que VRM a fait ».
  if (mode === 'appareils') return (m === 'GET' || m === 'POST') ? appareils(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'catalogue') return (m === 'GET' || m === 'POST') ? catalogue(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'agenda') return (m === 'GET' || m === 'POST') ? agenda(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'comptable') return (m === 'GET' || m === 'POST') ? comptable(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'claude') return claudeOauth(req, res);   // (28 déc., lot v18-mcp) le connecteur Claude (OAuth)
  if (mode === 'aidant') return (m === 'GET' || m === 'POST') ? aidant(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'journal') return m === 'GET' ? journalVrm(req, res) : repondre(res, 405, { erreur: 'GET seulement' });
  // (5 nov.) Les e-mails de l'essai gratuit : état, choix, lien de désinscription.
  if (mode === 'relances') return (m === 'GET' || m === 'POST') ? relances(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'statut-abonnement') return (m === 'GET' || m === 'POST') ? statutAbonnement(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });   // (24 déc.)
  if (mode === 'statut-desabonner') return (m === 'GET' || m === 'POST') ? statutDesabonner(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (8 nov.) Le bilan du mois par e-mail : état, choix, lien « ne plus recevoir ».
  if (mode === 'bilan-mois') return (m === 'GET' || m === 'POST') ? bilanMois(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  // (24 déc., arrivee-client) La lettre des nouveautés (opt-in) et « Préviens-moi quand Leboncoin / Vestiaire ouvre ».
  if (mode === 'lettre') return (m === 'GET' || m === 'POST') ? lettreRoute(req, res) : repondre(res, 405, { erreur: 'GET ou POST' });
  if (mode === 'mail-essai') return m === 'POST' ? mailEssaiRoute(req, res) : repondre(res, 405, { erreur: 'POST seulement' });
  // (1er déc., lot mails-cycle) Le bouton d'un e-mail du cycle : lien SIGNÉ ⇒ 302 vers Stripe (portail de CE client,
  // page de SA facture ouverte) ou la page Abonnement. Aucune session exigée : le lien ne fait qu'ouvrir une page Stripe.
  if (mode === 'stripe-lien') {
    if (m !== 'GET') return repondre(res, 405, { erreur: 'GET seulement' });
    res.setHeader('Cache-Control', 'no-store');
    const r = await routeStripeLien({ jeton: req.query && req.query.j, lireLigne: ligneAbonnementDe });
    res.statusCode = 302; res.setHeader('Location', r.location); return res.end();
  }
  // (1er déc.) « Ta semaine » par e-mail : état, choix (session), lien « ne plus recevoir » (signé).
  if (mode === 'bilan-semaine-mail') {
    if (m !== 'GET' && m !== 'POST') return repondre(res, 405, { erreur: 'GET ou POST' });
    const r = await routeBilanSemaineMail({ req, methode: m, utilisateurDe, lireCorpsJson, configure: configurationRelances().pret });
    // (7 déc.) La page dans la langue du compte du jeton : la route (api/_lib/bilan-semaine-mail.js) décide QUOI
    // (inconnu 400 · question avec son bouton · fait 200 · échec 503), les mots viennent de `desinsc.semaine*`.
    if (r.page) {
      const d = String((req.query && req.query.d) || '');
      const owner = d ? lireJetonSemaine(d) : null;
      const etat = r.code === 400 ? 'inconnu' : r.page.action ? 'question' : r.code === 200 ? 'fait' : 'echec';
      return pageDesinscription(res, r.code, owner ? await langueDeLaPage(owner, req) : langueNavigateurReq(req), 'semaine', etat, r.page.action);
    }
    return repondre(res, r.code, r.corps);
  }
  return repondre(res, 404, { erreur: 'mode inconnu' });
}
