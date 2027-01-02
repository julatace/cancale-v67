// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { zeroPasSu } from '../periodeLue.js';   // (1er janv. 2027) un 0 se prouve
import { chargeDesEcheances, tarifsLus, avecNouveauTarif } from '../tarifsAbonnements.js';   // (24 déc., compta-juste-2, 154)
import { chargesFaceAbattement } from '../abattementCharges.js';   // (24 déc., compta-juste-2, 157)
import { AbattementCarte, NoteVentesPerso, PertesSortiesCarte } from '../comptaJuste/ComptaJuste.jsx';   // (24 déc., compta-juste-2, 157, 165)
const DEPS_CJ2 = { load: (k, d) => load(k, d), prixAchat: (n) => achatDuNumeroLu(n) };   // (24 déc., compta-restes) + le prix d'achat SAISI d'un N° (les pertes)
import { moyenPaiementRecu } from '../moyenPaiementAchat.js';   // (24 déc., compta-juste-2, 163)
import { CLE_VENTES_PERSO, estPersoDe } from '../ventePersonnelle.js';   // (24 déc., compta-juste-2, 165) les ventes « affaire personnelle », hors CA
const ventesPersoLues = () => { try { return estPersoDe(load(CLE_VENTES_PERSO, null)); } catch (_) { return null; } };
import { achatsRetenus, txDesVentes } from '../achatsRetenus.js';
import { ventilationImport } from '../importAchatsCsv.js';   // (12 déc., lot chiffres-alignes) les achats qui comptent
import { PlaceRetenue } from '../PlaceRetenue.jsx';
import { PlaceRobot } from '../robot/ici.jsx';   // (11 déc., robot-conseiller) la ligne du robot sous le titre
import { useEnPreparation, useCalculEnCours } from '../preparations.js';   // (24 nov., livrable-2) « Pas encore calculé » seulement quand c'est vrai
import { LigneDatesVersement } from '../composants/LigneDatesVersement.jsx';
import { CaParAnnee } from '../composants/CaParAnnee.jsx';
import { lirePubStatsAchats, achatsFenetre, EVT_STATS_ACHATS } from '../achats/statsAchats.js';   // (28 déc.) les achats PAYÉS de l'année (Déclarer, « Ce qu'il te reste »)
import { estimeSurMois } from '../estimationVersement.js';   // (13 déc.) l'estimation de la période, À CÔTÉ du montant à déclarer   // (13 déc.) ventes par année, estimation au mois de la vente
import '../natif/ecrans/argent-pont.css';   // (20 nov., lot argent-natif) titres des cartes d'avant au style §2 bis
import { CLE_FOURNISSEURS, lireRegistre } from '../fournisseurs.js';
import { motsVendeur } from '../profilVendeur.js';
import { CLE_HORS_MASQUES, horsVisibles } from '../achatsDoubles.js';
import { avecRemboursementsPublies } from '../coutAchatNet.js';   // (21 nov., lot relier-retires) remboursé = hors registre, partiel = le reste
import { DEMANDE_COMMANDE } from '../annulerCommandes.js';
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { montant } from '../format.js';
import { ecrireDifference } from '../ligneCas.js';
import { fusion3 } from '../fusionNuage.js';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { L, VERBES, PAS_SU } from '../libelles.js';
import { dateVenteVc } from '../../api/_lib/vestiaire-regle.js';
import { compteDeVente, exclusNormes, excluAutreDe, CLE_COMPTES_EXCLUS } from '../../api/_lib/comptes-exclus.js';
import { achatsAutresPourRelier } from '../achatsAutresRelier.js';
import { nomCompteLie } from '../comptesLies.js';
import { avecVentesEmail } from '../venteEmailFraiche.js';
import { indexRecusParTransaction } from '../../api/_lib/recu-achat.js';
import { prendreDemande } from '../rechercheEcran.js';
import { recuPublieEntre } from '../design/carteChiffres.js';
import { NOM_BENEFICE, NOM_BENEFICE_BRUT, chiffreBenefice, chiffreBrut } from '../beneficeNoms.js';
import { livreDesRecettes, registreDesAchats, moisDePeriode } from '../registres.js';
// (11 nov., lot livre-registre) Les registres CONFORMES : mentions obligatoires, sources, exports horodatés.
import { completerRecettes, completerAchats, facturesParVente, SELECT_FACTURES_REGISTRE, idsTxLignes, lirePseudosTx, csvConforme, pdfConforme, feuillesConformes, nomFichierConforme } from '../registresConformes.js';
import RegistresVue from '../RegistresVue.jsx';
import { facturesFx } from '../argent/facturesFx.js';
import { recuParMois, recuDiffere, finaliseesDuMoisVendu } from '../argent/sourceUnique.js';   // (27 déc.) la ligne publiée et le calcul frais disent-ils la même chose ?
import CalendrierFiscalCarte from '../composants/CalendrierFiscal.jsx';   // (16 nov., confiance-clients) les échéances de l'année
import { xlsxClasseur } from '../xlsxSimple.js';
import { tr, localeCourante, nombre as nombreLoc } from '../i18n/index.js';
import { comparaisonMemePoint } from '../comparaisonMemePoint.js';
import { comparaisonVendu } from '../comparaisonVendu.js';   // (22 déc., concurrents-vinted) le vendu comparé à la période d'avant
import { serieJours, serieMois, herosBenefice, annuleesPeriode } from '../argentGraphes.js';   // (10 déc. après-midi) Argent : le graphique, le bénéfice en tête
import { jourVente } from '../ventesJours.js';
import { useModaleAccessible } from '../natif/modaleAccessible.js';
import { cascadeDe } from '../argent/reste.js';
import { listeVendu, listeRecu, parJour, parMois, sommeC, nombreSousMontant } from '../argent/quatre.js';
import { CLE_COTE, coteValide, duCote, sitesDe, choixCotes, beneficeDuCote } from '../argent/cote.js';   // (28 déc.) un côté Vinted, un côté eBay, les deux
import { lireLocal, ecrireLocal } from '../stockageSur.js';
import { heureLue, Plus } from '../argent/QuatreCarres.jsx';
import { usePatience } from '../calculs/useCalcul.js';
import { moisVente } from '../ventesJours.js';
import { aVenirPour } from '../argentAVenir.js';   // (15 nov., verre 2) la part « à venir », la règle de la coque
import { resumeEtapes, ouvrirArgentAVenir, Groupe as GroupeAVenir } from '../ArgentAVenirEcran.jsx';
import LivrePoliceCarte from '../LivrePoliceCarte.jsx';   // (10 nov., lot R) le livre de police
import { lireFactures, lireContenuFacture } from '../factureAchat.js';   // (10 nov., lot AN) les factures d'achat jointes, mentionnées dans l'export
import { TYPES_PERIODE, periodesExport, libellePeriode, donneesExportComptable, resumeExport, couvertureExport, csvExportComptable, pdfExportComptable, nomFichierExport, csvImportComptable, nomFichierImport, lignesImport } from '../exportComptable.js';
import { rythmeChoisi, periodesUrssaf as periodesExportUrssaf, periodeUrssafParDefaut, donneesExportUrssaf, lignesARecopier, csvExportUrssaf, pdfExportUrssaf, nomFichierUrssaf } from '../exportUrssaf.js';   // (27 nov.) « Pour l'URSSAF »
import { ResumeRecusFactures } from '../mentor/RecuAchat.jsx';   // (15 déc., mentor) « N achats sans reçu cette année · Recevoir mes reçus »
import { justificatifsDuMois, pdfJustificatifsMois, nomFichierJustificatifs } from '../justificatifsAchat.js';   // (29 nov., lot achats-plus) le PDF des justificatifs d'achat du mois
import { periodeBouclee, lireJustificatifs, zipExportComptable, partagerOuTelecharger } from '../exportComptableZip.js';   // (11 nov.) le zip « Pour mon comptable »
import { lectureSeuleActive, EXPORT_FERME } from '../abonnement/etatAbonnement.js';   // (11 déc.) l'export comptable fermé sans abonnement
import { signalerArgentPerime, beneficeAnneePub, achatDuNumeroLu, Badge, Bouton, Btn, C, COMPTA_DEFAUT, Card, CarteStatsApp, ChoixDepenses, DEMANDE_DEPENSE, DEMANDE_SAISIE_PRIX, DEPS_FACTURE, ENTREPRISE_VIDE, EXT_CAPACITES, FermeAuRetour, Icon, IconeReglage, MOIS_COMPTA, PRIX_CGV_LISIBLE, Pourquoi, RAISON_NON_COMPTEE, REGIMES_FISCAUX, regimesFiscaux, REGLAGE_PAS_LU, SB_CONFLICT, SERIE_DECLARATION, SUPABASE_URL, ScreenHead, Segmente, SheetShell, TAUX_URSSAF_DEFAUT, VENTES_MASQUEES_AUCUNE, _startOfDay, aLaDemande, aPayerUrssaf, askConfirm, askText, avecDatesLbc, beneficeDesJours, beneficeDuMoisPub, joursAuVersement, bilanLignes, buildFacturXBytes, chargeAbonnement, chercherEntreprise, cleNum, compressImage, comptaChargesAnnee, comptaChargesMois, compteEcarte, compteEcarteChoix, couvertureBenefice, dateLocaleISO, debutPeriode, decalerPeriode, demanderDeclaration, echeancesAbonnement, ecouterFenetreCsp, enTeteSession, entForInvoice, extSait, fetchEmailAchats, fetchProInvoices, fetchVersementsVinted, fmt, fmtDate, isCloudReady, lbcAnnulee, lbcFinalisee, libellePeriodeCa, libelleRegime, libelleSourceAchat, lireAchatsLies, lireBaseRelue, lireBeneficeJours, lireComptaSynchro, lireDatesLbc, lireDeclarations, lireMontantSaisi, lireReglage, lireReglageMontage, lireReleveVentes, lireTout, load, logoFacture, moisDeclare, moisPeriodeUrssaf, montantPeriodeUrssaf, netApresUrssafDe, nextUrssafDeadline, onCloudReady, payeDe, pctFr, phraseNonComptees, prixAchatHorsNombre, recuAvecADater, recusAchatDe, regimeFiscal, repondreSansDepenses, save, sbAuth, tauxUrssaf, telechargerFichier, toast, tod, tsCommande, uid, uidsLies, useBeneficeCalcul, useComptesAutresSites, useComptesExclus, useExcluAutre, useLigneSynchro, useLigneUrssaf, useRegimeFiscal, useStateCle, useVentesCoque, useVentesEmailFraiches, useVentesVestiaire, ventesDeclarables, ventesFaites, ventilationRecuAchat, withOwner, xmlEsc, ymCompta, ymCourant, ymDeTs, ventesAilleursDe, useTxnItemVer, lireComptaPourEcrire } from '../App.jsx';

// ⟦← App.jsx #1⟧
import {jaugeSeuils,optionsMicro,calendrierUrssaf,phraseRythme,seuilsDe,declarationRevenus,rappelCfe,cotisationsAnnee,caAnnee as caAnneeLigne} from '../microEntreprise.js';
import { moisAtteinte, dac7ParPlateforme } from '../seuilsAnnee.js';
import { previsionUrssaf } from '../previsionUrssaf.js';
import TresorerieCas from '../TresorerieCas.jsx';   // (24 déc., lot tresorerie-cas-24dec)
import { ecrireCompta } from '../tresorerieCas.js';
import { prochainNumeroFacture, noterNumeroPris } from '../factureNumero.js';   // (11 nov.) numérotation continue, jamais réutilisée
import { reserverNumeroFacture, accesCompteurFactures } from '../factureNumeroCas.js';   // (12 nov.) réservé en base, deux appareils
import { achatVenteManuelle, beneficeVenteManuelle, totauxVentesManuelles } from '../venteManuelle.js';   // (11 nov.) achat inconnu = pas su, jamais 0
// (9 nov.) Le profil fiscal (src/profilFiscal.js) : le statut, l'activité du micro, la TVA d'une société.
import { useProfilFiscal, vendActuel, exemplesActuels, useProfilVendeur, usePaysFiscal } from '../App.jsx';
import { horsFrance, CLE_PAYS, paysDevine } from '../pays.js';
import { PaysAuBonMoment } from '../PaysVendeur.jsx';   // (1er janv. 2027) le pays, demandé ici et plus à l'inscription   // (22 déc., international-22dec) hors de France : aucun écran URSSAF
import { DeclarerPays, FicheEntreprisePays } from '../PaysVendeur.jsx';
import { ventesEbayHorsEuro } from '../ebay/argentDevise.js';   // (23 déc., international-ebay)
import { marcheEbayDeRef, commandeEbayEngagee } from '../App.jsx';   // (11 nov., lot DJ2) l'exemple suit ce qu'il vend
import { gesteCorbeille, lireVentesImportees, importeesVendu, useVentesEmailSites, ventesCoqueLues, lireAchatsImportes, achatsMasques } from '../App.jsx';   // (10 nov., lot Y) la corbeille 30 jours
import { LiveStatsCarte, REGLES_CARTE, useSourcesCarte, ArgentAVenirCarte, useNumAVenir } from '../App.jsx';
// (11 nov., lot rapport-mois) « Rapport du mois » : le PDF (src/rapportMois.js), les lectures de catégories partagées.
import { AUTH, lireExtrasRepartition } from '../App.jsx';
import { lireEbayTous } from '../App.jsx';   // (1er déc., tout-compter-2) ses achats eBay rangés (`ebay_achats{suffixe}`)
import { oublierReglageMontage } from '../App.jsx';   // (11 nov., intégration) l'écriture directe de la fiche oublie la lecture gardée
import { moisRapportParDefaut, moisRapportChoix, donneesRapportMois, pdfRapportMois, nomFichierRapport, bornesMois, libelleMoisRapport } from '../rapportMois.js';
import { margeParPlateforme } from '../margePlateforme.js';
import { statsParCategorie, afficherCategories, cleVente as cleVenteCat, CLE_CATEGORIES_MAIN } from '../statsCategories.js';
import { lireTableFamilles, lireCategoriesFiches, fabriqueFamDe } from '../categoriesLecture.js';
import { lireValeurStock } from '../coutVente.js';
import { bornesPeriode as bornesPeriodeExport, raisonUrssaf } from '../exportComptable.js';
import { CLE_JE_VENDS, lireReglageJeVends } from '../profilVendeur.js';
import { valeurChiffre, raisonCourte, sansCompteSur, zeroSansCompte } from '../design/carteChiffres.js';
import { useBaseKO } from '../baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : « — », jamais « Lecture en cours… »
import { questionsArgent } from '../argent.js';
const AnalysesArgentLazy = lazySur(() => import('../argent/AnalysesArgent.jsx'), { raison: 'fond' });   // (23 déc., lot argent-analyses)
import { useDesignV2 } from '../designV2/reglage.js';   // (17 nov.) le nouveau design, en essai
import { useAucunCompte } from '../aucunCompte.js';
import { useRienLu, useGesteRienLu, texteGesteRienLu } from '../rienLu.js';   // (24 déc., nouvel-utilisateur)   // (10 déc., bugs iPhone)
import { VideV4 } from '../natif/v4.jsx';   // (10 déc., bugs iPhone) l'état vide v4
import ArgentMoisV2Vue from '../natif/ecrans/ArgentMois.jsx';
import { PilulesArgentV4, poserVueArgentV4, FacturesV4 } from '../natif/ecrans/ArgentV4.jsx';   // (9 déc.) maquettes 14 et 15 au téléphone
import { useArgentLarge } from '../natif/ecrans/argentQuestion.js';
import { ArgentARevenirTuile, usePubARevenir } from '../natif/ecrans/ArgentARevenir.jsx';   // (1er déc., achats-suivi-complet)
import { JaugesSeuils, AVenirCartes } from '../natif/ecrans/ArgentVisuel.jsx';   // (24 nov., visuel-argent) seuils en jauges, à venir en cartes
import { useObjectifMois } from '../App.jsx';
import { usePrecompte } from '../UrssafPrecompte.jsx';
import { EcranCotisations, TeteCotisations } from '../declare/EcranCotisations.jsx';   // (22 déc.) cotisations prélevées par eBay (comptes pro)
import { precomptePour, partageMois, entreeDuMois, apresCotisations, montantHorsPrecompte, montantAComparer } from '../urssafPrecompte.js';
import { montantAPayerUrssaf, ctxPrecompte } from '../App.jsx';
import { preleveDit } from '../exportComptable.js';
import ObjectifDuMois from './ObjectifDuMois.jsx';   // (5 déc.) l'objectif du mois se règle dans Mois (plus dans Statistiques)
import { progressionObjectif } from '../objectifMois.js';
import { valeurObjectif, valeurObjectifMois } from '../design/carteChiffres.js';
import { useOrdinateur, Carte as NCarte, Rangee as NRangee, Bouton as NBouton, Feuille as NFeuille } from '../natif/index.js';
import * as Natif from '../natif/index.js';   // (14 déc., finition-vieux-ecrans) le Catalogue aux composants natifs
import { Reforme } from '../facturx/FacturesRecuesCarte.jsx';   // (2 déc., lot argent-v2) « En savoir plus » de la feuille Facturation électronique
import '../natif/ecrans/argent.css';   // (20 nov., lot argent-natif) Mois au style natif §2 bis
import ARegler from '../designV2/ARegler.jsx';   // (19 nov.) « À régler » : déclarer, ventes sans prix d'achat   // (17 nov., phase 2) Argent · Mois
import { BoutonV2, BoutonIconeV2, SegmentV2 } from '../designV2/BoutonV2.jsx';
import { ChampRecherche } from '../composants/ChampRecherche.jsx';
import { tauxMicro, detailTaux, AIDE_NEUTRE, SOURCES_OFFICIELLES, TAUX_ACTIVITE } from '../profilFiscal.js';
import { CLE_DEBUT, lireDebut, etatAcre, tauxEnVigueur, varianteAcre, ligneAcre } from '../acre.js';   // (24 déc., compta-juste) 152 · 156
// (10 nov., lot T) La jauge et l'alerte du seuil de TVA, à côté des factures (src/seuilTvaFacture.js).
const SeuilTvaFactures = aLaDemande(() => import('../SeuilTvaFactures.jsx'));
// (11 nov., lot tva-marge) La déclaration de TVA sur marge — rendue seulement en régime « marge ».
const TvaMargeCarte = aLaDemande(() => import('../TvaMargeCarte.jsx'));
// ⟦← App.jsx #2⟧
import PorteMonnaie from "../PorteMonnaie.jsx";
// (6 nov., vitesse 2) Dac7Comptes : à la demande.
import { dac7ParCompte, indexComptesVentes, emailsFiscaux, blocagesFiscauxVinted, csvDac7, pdfDac7, nomFichierDac7 } from "../dac7Comptes.js";
import { preuvesAnnees } from '../aDaterAnnee.js';   // (27 déc.) l'année finie garde sa preuve
import { porteMonnaieParCompte } from "../porteMonnaie.js";
// ⟦← App.jsx #5⟧
import { etatFacturation, factureDepuisVente, pdfFacturX, nomFichierFacture, recapEReporting, recapCsv, recapJson, eurDe, frJour } from "../facturationElectronique.js";
import { lireSuperPdp, appelSuperPdp, enBase64, libelleEnvoi, ENV_LIBELLE } from "../superpdp.js";
// ⟦← App.jsx #6⟧
import { CHIFFRES as CHIFFRES_CARTE } from "../design/carteChiffres.js";
// ⟦← App.jsx #7⟧
import { donneesRecapMois, csvRecapMois, pdfRecapMois, libelleMois, nomFichierRecap } from "../recapMois.js";
import { donneesRecapPeriode } from '../recapPeriode.js';   // (17 déc., recap-pdf-17dec) le récap d'une période, en PDF
import { pageRecapImprimable } from '../recapImprimable.js';   // (13 nov., point 16) le récap d'UNE page, imprimé par le navigateur
import { bilanDuMois, meilleurCompte, pdfBilanMois, nomFichierBilan, texteBilan } from "../bilanMois.js";
import { urssafDuBilan, lignesFinMois } from "../bilanFinMois.js";   // (15 nov., lot argent-plus) URSSAF du mois et articles qui dorment
import { ExportBilanMois } from "../BilanFinMois.jsx";
import { AlertesSeuils } from "../AlertesSeuils.jsx";   // (15 nov., lot argent-plus) les seuils à 80 % puis 100 %, une fois chacun
import { vuesAvec, CLE_SEUILS_VUS } from "../alertesSeuils.js";
import { dormentDe } from "../../api/_lib/bilan-semaine.js";
import { DEMANDE_BILAN_MOIS, attrCible } from "../cibleNotif.js";   // (13 nov., lot 53) le mois demandé par l'e-mail du bilan mensuel
import { delaisPaiement, texteDelai } from "../delaiPaiement.js";
// ⟦← App.jsx #8⟧
import DepensesMois from '../natif/ecrans/DepensesMois.jsx';   // (21 nov., transp-depenses) « + Dépense » en deux touchers
import { attrsAttente } from '../natif/outils.js';   // (25 nov., chargement propre) un chiffre en cours de lecture = un squelette
import { nouvelleDepense, ecrireDepense, depensesDuMois, idCat } from '../depensesRapides.js';
import { CATEGORIES_DEPENSE, idTicket, montantDuTicket, texteMontantSaisie, texteDuTicket } from "../depensesTicket.js";

// ⟦← App.jsx #3⟧
const Dac7Comptes = aLaDemande(() => import('../Dac7Comptes.jsx'));
import MoisBoucle, { portesMoisBoucle } from '../MoisBoucle.jsx';
import { ecartNonCompte } from '../vintedPro.js';   // (16 nov. au soir, lot deux-prix-compter)
import NonComptees, { groupesNonComptees } from '../composants/NonComptees.jsx';   // (16 nov., lot argent-mieux)   // (10 nov., lot BK)
// (14 nov., lot argent-prix — 115 lien comptable, 116 révision du mois)
import { LienComptable, RevisionMoisCarte } from '../ArgentPrix.jsx';
import { revisionMois, moisRevision, moisPrecedent } from '../revisionMois.js';
// Le lien comptable, sur SA session (api/_lib/comptable-lien.js). Une réponse illisible ⇒ null (« — »).
const appelComptable = async (methode, corps) => {
  try {
    const r = await fetch('/api/compte?mode=comptable', { method: methode, headers: { ...enTeteSession(), ...(corps ? { 'Content-Type': 'application/json' } : {}) }, ...(corps ? { body: JSON.stringify(corps) } : {}) });
    const j = await r.json().catch(() => null);
    return r.ok && j && j.ok === true ? j : null;
  } catch (_) { return null; }
};
// (116) La révision : le relevé de Ventes (`vrm_stats_ventes`), le mois passé d'abord ; chaque ligne ouvre la porte existante.
function RevisionMoisCompta({ pasLus = null, onNav, ouvrirRepli }) {
  const [releve, pret] = useLigneSynchro('vrm_stats_ventes', lireReleveVentes);
  const [ym, setYm] = React.useState(() => moisPrecedent());
  const R = React.useMemo(() => revisionMois({ releve: !pret ? undefined : (releve && Array.isArray(releve.l) ? releve.l : null), ym }), [releve, pret, ym]);
  const P = portesMoisBoucle({ onNav, ouvrirRepli });
  return <RevisionMoisCarte R={R} mois={moisRevision()} ym={ym} setYm={setYm} portes={{ pasLus, achat: P.prix, versement: P.adater, relier: () => onNav && onNav('ventes') }}/>;
}
import ClotureAnnee from '../ClotureAnnee.jsx';   // (11 nov.) « Clôturer l'année »
import { DEMANDE_INVENTAIRE_ANNUEL } from '../inventaireAnnuel.js';
import { jourParis } from '../dateParis.js';   // (11 nov.) jour à l'heure de Paris
import { valeurSue } from '../sommeConnue.js';   // (11 nov.) « pas su » ≠ 0
import { trj } from '../i18n/react.js';
import DeclarationAnnuelle from '../composants/DeclarationAnnuelle.jsx';   // (14 nov., lot argent-choix — proposition 82)
import { declarationAnnuelle } from '../declarationAnnuelle.js';
import { sitesDeclarer } from '../declare/declareSites.js';   // (15 déc.) Déclarer → Par site, lu sur chaque site, rien à saisir
// ⟦← App.jsx #4⟧
import { accompagner } from '../accompagnement.js';   // (14 nov.) après / échec d'un geste
import { AccAvant, AccEchec } from '../ui/Accompagne.jsx';
import { CLE_ROLES_COMPTES, comptesHorsTotauxLus, CLES_HORS_TOTAUX } from '../rolesComptes.js';   // (20 nov., lot bleam-suite) compte personnel hors totaux déclarés
const FicheFacturation = aLaDemande(() => import('../FacturePro.jsx').then((m) => ({ default: m.FicheFacturation })));
const ListeFacturesPro = aLaDemande(() => import('../FacturePro.jsx').then((m) => ({ default: m.ListeFacturesPro })));
const BanqueCarteL = aLaDemande(() => import('../banque/BanqueCarte.jsx'));   // (28 nov., lot banque-factures)
const FacturesRecuesCarteL = aLaDemande(() => import('../facturx/FacturesRecuesCarte.jsx'));
const FacturesAEnvoyer = aLaDemande(() => import('../FacturePro.jsx').then((m) => ({ default: m.FacturesAEnvoyer })));
import { lazySur } from '../chargementSur.js';
import { deposerTotal } from '../coherence/totaux.js';   // (11 déc., lot coherence-donnees)
import { prendreRepliArgent } from '../argentRepli.js';   // (13 déc., n° 15) une carte demandée par un autre écran
import { useFeuilleEtat } from '../reprise/useReprise.js';   // (15 déc., reprise-partout)
import { sansFormule } from '../celluleCsv.js';   // (29 déc.) jamais une formule dans le tableur
import '../stats-vitrine.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app
const FacturesV4Hote = lazySur(() => import('../FacturePro.jsx').then((m) => ({ default: m.FacturesV4Hote })));   // (9 déc., maquette v4 15) jamais React.lazy nu (audit-ouverture)
const SiVentePro = aLaDemande(() => import('../FacturePro.jsx').then((m) => ({ default: m.SiVentePro })));   // (1er déc., lot argent-simple)
// ⟦← App.jsx #9⟧
// Le taux est un RÉGLAGE, pas une constante : il dépend de l'activité et de
// l'option pour le versement libératoire, et lui seul connaît le sien.
// (27 oct., Julien : « tu dois te baser sur de vrais taux ».) Le défaut n'est
// plus 13,5 % (aucune source) mais le taux de l'ACHAT-REVENTE en micro-entreprise
// (BIC, vente de marchandises) : 12,3 % de cotisations sociales + 0,1 % de
// contribution à la formation (commerçant) = 12,4 %. Le versement libératoire
// ajoute 1 % (13,4 %) ; l'ACRE divise les cotisations par deux la première
// année (6,2 % + 0,1 %). `tauxMicroVente` les compose (`TAUX_MICRO`).
// (2 nov., audit P5 — décret n° 2026-69 du 6 février 2026) L'ACRE dépend de la DATE
// DE DÉBUT d'activité : avant le 1er juillet 2026, 50 % des cotisations (6,2 %) ;
// à partir du 1er juillet 2026, 75 % (12,3 × 0,75 = 9,225 %). `acre` : false · true
// ou 'avant' (l'ancienne réponse « Oui ») · 'apres'.
// (9 nov.) `tauxMicroVente` est gardée (audit-plateformes-2nov l'exécute) : elle vaut
// `tauxMicro({ activite: 'vente' })` de src/profilFiscal.js, qui compose aussi les
// PRESTATIONS (audit-configuration-depart compare les deux).
const TAUX_MICRO = { cotisations: 12.3, acre: 6.2, acre2026: 9.225, formation: 0.1, liberatoire: 1 };
const tauxMicroVente = ({ liberatoire = false, acre = false } = {}) =>
  Math.round(((acre === 'apres' ? TAUX_MICRO.acre2026 : acre ? TAUX_MICRO.acre : TAUX_MICRO.cotisations) + TAUX_MICRO.formation + (liberatoire ? TAUX_MICRO.liberatoire : 0)) * 10) / 10;
// ⟦← App.jsx #10⟧
// ── LE SUIVI DE SES DÉCLARATIONS URSSAF (29 octobre) ─────────────────────
// Julien : « pour l'URSSAF fait un vrai suivi ». Une ligne par période (mois ou
// trimestre, SON rythme), des 12 derniers mois : son échéance, son état
// (déclarée · à déclarer · en retard · en cours), ce qu'il a DÉCLARÉ (le CA et
// le montant notés par « J'ai déclaré ce mois », `vrm_urssaf_declare`) à côté de
// ce que VRM compte AUJOURD'HUI (la ligne publiée, `montantPeriodeUrssaf` — la
// règle du rappel et de la carte, §11). L'écart se DIT, jamais corrigé : une
// déclaration faite est faite (un compte retiré, une vente annulée font baisser
// le chiffre de VRM ; une vente arrivée après la déclaration le fait monter).
// Registre pas lu ⇒ `null` (« pas su », aucune ligne dite « en retard »).
const periodesUrssaf = (freq, now = new Date()) => {
  const out = [];
  const Y = now.getFullYear(), M = now.getMonth();
  if (freq === 'mensuel') {
    for (let k = 11; k >= 0; k--) {
      const ps = new Date(Y, M - k, 1), pe = new Date(ps.getFullYear(), ps.getMonth() + 1, 0);
      out.push({ periodStart: ps, periodEnd: pe, dueDate: new Date(ps.getFullYear(), ps.getMonth() + 2, 0), label: `${MOIS_NOMS_FR[ps.getMonth()]} ${ps.getFullYear()}` });
    }
  } else {
    const q0 = Math.floor(M / 3);
    for (let k = 4; k >= 0; k--) {
      const qi = q0 - k, y = Y + Math.floor(qi / 4), q = ((qi % 4) + 4) % 4;
      const ps = new Date(y, q * 3, 1), pe = new Date(y, q * 3 + 3, 0);
      out.push({ periodStart: ps, periodEnd: pe, dueDate: new Date(y, q * 3 + 4, 0), label: `T${q + 1} ${y}` });
    }
  }
  return out;
};
// (29 oct., suite « parfait ») Ce que porte une période notée :
//   `ca`      = le CA que VRM comptait quand il l'a notée ;
//   `montant` = le CA tel qu'il l'a TAPÉ depuis son espace URSSAF (facultatif) —
//               c'est LUI le chiffre déclaré quand il est là ;
//   `paye`    = les cotisations qu'il a PAYÉES (facultatif, ajouté le 29 oct.).
// ⚠️ `montant` n'est PAS un paiement (le formulaire du rapport le dit : « montant
// de ta déclaration ») — la première version du suivi l'affichait « payé ».
// (29 déc., revue argent-declarer) Sans montant tapé : ce qui a été DÉCLARÉ est le reste après le précompte (`montantAComparer`, la règle
// du registre), plus le CA brut noté. `precompteNote` : la part déjà déclarée par la plateforme, rangée avec la déclaration (centimes).
const caDeclareDe = (d) => (d && d.montant != null && isFinite(Number(d.montant))) ? Number(d.montant) : (d ? montantAComparer(d) || 0 : 0);
const precompteNoteC = (d) => (d && d.precompte && typeof d.precompte === 'object' ? Math.round((Number(d.precompte.couvert) || 0) * 100) + Math.round((Number(d.precompte.aVerifier) || 0) * 100) : 0);
// ⟦← App.jsx #11⟧
const suiviUrssaf = ({ freq, now = new Date(), declare, ligne, taux = tauxUrssaf(), precompte = null } = {}) => {
  if (!declare || typeof declare !== 'object' || Array.isArray(declare)) return null;
  const aujourdhui = _startOfDay(now);
  const r2 = (x) => Math.round(x * 100) / 100;
  const lignes = [];
  for (const p of periodesUrssaf(freq, now)) {
    const yms = moisPeriodeUrssaf(p);
    const notes = yms.filter((ym) => moisDeclare(declare, ym));
    const finie = aujourdhui > _startOfDay(p.periodEnd);
    const etat = notes.length === yms.length ? 'declaree' : !finie ? 'en_cours' : aujourdhui > _startOfDay(p.dueDate) ? 'en_retard' : 'a_declarer';
    const joursRestants = Math.round((_startOfDay(p.dueDate) - aujourdhui) / 86400000);
    const plein = montantPeriodeUrssaf(p, ligne, taux);
    const calc = montantHorsPrecompte({ montant: plein, precompte: precompte ? precompte(yms) : null, payer: aPayerUrssaf, taux: typeof taux === 'function' ? taux(yms[0]) : taux });   // (31 déc.) sans ce que Vinted ou eBay a déjà déclaré
    let caDecl = null, caTape = false, paye = null, aPayerDecl = null, at = 0, regle = null;
    const aCompleter = [];   // mois notés sans le CA tapé ou sans les cotisations payées
    if (notes.length) {
      caDecl = r2(notes.reduce((t, ym) => t + caDeclareDe(declare[ym]), 0));
      caTape = notes.every((ym) => declare[ym].montant != null && isFinite(Number(declare[ym].montant)));
      const ps = notes.map((ym) => payeDe(declare[ym]));
      paye = ps.every((x) => x != null) ? r2(ps.reduce((t, x) => t + x, 0)) : null;
      aPayerDecl = aPayerUrssaf(caDecl, taux);
      at = Math.max(...notes.map((ym) => Number(declare[ym].at) || 0));
      regle = notes.map((ym) => declare[ym].regle).includes('vente') ? 'vente' : 'versement';
      for (const ym of notes) if (declare[ym].montant == null || payeDe(declare[ym]) == null) aCompleter.push(ym);
    }
    // L'écart ne se juge que sur une période ENTIÈREMENT notée et un chiffre de
    // VRM complet (« au moins » ne prouve aucun écart). Sous 1 € : 0 (arrondis).
    // (29 déc., revue) Le montant tapé est le RESTE après le précompte eBay (22 déc.) : le CA de VRM se compare donc sans la part que la
    // plateforme a déjà déclarée (rangée avec chaque mois noté). Sans ce retrait, un compte PRO voyait un « écart » égal au précompte.
    // (31 déc.) Ce que `calc` a DÉJÀ retiré (la règle 2027) ne se retire pas une seconde fois : seulement ce qui manque encore.
    const precC = Math.max(0, notes.reduce((t, ym) => t + precompteNoteC(declare[ym]), 0) - (plein.ca != null && calc.ca != null ? Math.round((plein.ca - calc.ca) * 100) : 0));
    const brut = etat === 'declaree' && calc.ca != null && !calc.partiel ? r2((Math.round(calc.ca * 100) - precC) / 100 - caDecl) : null;
    const ecart = brut == null ? null : (Math.abs(brut) >= 1 ? brut : 0);
    // Une période finie sans rien (aucune vente comptée, rien noté) ne s'affiche pas.
    if (!notes.length && finie && calc.ca === 0 && !calc.partiel) continue;
    lignes.push({
      label: p.label, yms, aNoter: yms.filter((ym) => !moisDeclare(declare, ym)), aCompleter,
      periodEnd: p.periodEnd, dueDate: p.dueDate, joursRestants, etat,
      urgent: etat === 'a_declarer' && joursRestants <= 7,
      caCalc: calc.ca, aPayerCalc: calc.apayer, partiel: calc.partiel,
      caDecl, caTape, paye, aPayerDecl, at, regle, ecart,
      // Une régularisation (VRM compte PLUS que la déclaration) : ses cotisations.
      aPayerEcart: ecart != null && ecart > 0 ? aPayerUrssaf(ecart, taux) : null,
    });
  }
  // L'année civile : ce qu'il a déclaré (le CA tapé, sinon celui de VRM) et ses
  // cotisations — payées si toutes notées, sinon ESTIMÉES (et dit).
  const annee = String(now.getFullYear());
  // (29 oct., revue 3) `periodes` compte les PÉRIODES déclarées (un trimestre =
  // trois mois) : une seule ⇒ l'en-tête ne redit pas le détail de sa ligne.
  let caAnnee = 0, payeAnnee = 0, payesConnus = true, nAnnee = 0;
  const periodesAnnee = new Set();
  for (const [ym, d] of Object.entries(declare)) {
    if (!d || !Array.isArray(d.ids) || ym.slice(0, 4) !== annee) continue;
    nAnnee++; caAnnee += caDeclareDe(d);
    periodesAnnee.add(freq === 'mensuel' ? ym : `${ym.slice(0, 4)}-T${Math.floor((Number(ym.slice(5, 7)) - 1) / 3)}`);
    const x = payeDe(d); if (x != null) payeAnnee += x; else payesConnus = false;
  }
  const rev = lignes.reverse();
  return {
    lignes: rev,
    annee: { annee, n: nAnnee, periodes: periodesAnnee.size, ca: r2(caAnnee), paye: nAnnee && payesConnus ? r2(payeAnnee) : null, estime: nAnnee ? aPayerUrssaf(caAnnee, taux) : null },
    enRetard: rev.filter((l) => l.etat === 'en_retard').length,
    // La prochaine échéance à faire (la plus proche, pas notée, période finie).
    prochaine: rev.filter((l) => l.etat === 'a_declarer').sort((a, b) => a.joursRestants - b.joursRestants)[0] || null,
    aRegulariser: r2(rev.reduce((t, l) => t + (l.ecart > 0 ? l.ecart : 0), 0)),
    aCompleter: rev.reduce((t, l) => t + l.aCompleter.length, 0),
  };
};
// ⟦← App.jsx #12⟧
const completerDeclaration = (ym, { montant, paye } = {}) => {
  if (!isCloudReady()) return false;
  const reg = lireDeclarations();
  const d = reg[ym];
  if (!d || !Array.isArray(d.ids)) return false;
  const u = { ...reg, [ym]: { ...d, montant: montant === undefined ? d.montant : montant, paye: paye === undefined ? (d.paye ?? null) : paye, corrigeLe: Date.now() } };
  save('vrm_urssaf_declare', u);
  return true;
};
// Le suivi en CSV (pour un comptable) — une ligne par période, des faits.
const suiviUrssafCsv = (suivi) => {
  const ETAT = { declaree: 'déclarée', a_declarer: 'à déclarer', en_retard: 'pas notée (échéance passée)', en_cours: 'en cours' };
  const n = (x) => x == null ? '' : Number(x).toFixed(2).replace('.', ',');
  const d = (x) => x ? new Date(x).toLocaleDateString(localeCourante()) : '';
  const L = [['Période', 'Échéance', 'État', 'Notée le', 'Règle', 'CA déclaré', 'CA tapé depuis l\'URSSAF', 'Cotisations payées', 'Cotisations estimées', 'CA compté par VRM aujourd\'hui', 'Chiffre VRM partiel', 'Écart (VRM − déclaré)']];
  for (const l of suivi.lignes) L.push([l.label, d(l.dueDate), ETAT[l.etat], d(l.at), l.regle === 'vente' ? 'date de vente' : l.regle ? 'date de réception' : '', n(l.caDecl), l.caDecl == null ? '' : (l.caTape ? 'oui' : 'non'), n(l.paye), n(l.etat === 'declaree' ? l.aPayerDecl : l.aPayerCalc), n(l.caCalc), l.partiel ? 'oui (au moins)' : '', n(l.ecart)]);
  return L.map((r) => r.map((v) => { const c = sansFormule(v); return /[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(';')).join('\n');
};
// ⟦← App.jsx #13⟧
const fmtN = n => isNaN(+n)?'—':Number(n).toFixed(2).replace('.',',');
// ⟦← App.jsx #14⟧

/* ── Editable cell ───────────────────────────────────── */
function Cell({value, onChange, align="left", mono=false}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  const commit = () => { setEditing(false); if(String(val)!==String(value)) onChange(val); };
  if(editing) return (
    <input autoFocus value={val}
      onChange={e=>setVal(e.target.value)}
      onBlur={commit}
      onKeyDown={e=>{if(e.key==='Enter')commit();if(e.key==='Escape'){setVal(value);setEditing(false);}}}
      style={{background:C.surface,border:`1px solid ${C.accent}`,borderRadius:12,
        color:C.text,padding:'3px 6px',fontSize:12,fontFamily:'inherit',
        width:'100%',boxSizing:'border-box',textAlign:align,outline:'none'}}
    />
  );
  return (
    <span onClick={()=>{setVal(value);setEditing(true);}} title={tr('annonces.cliquerModifier')}
      style={{cursor:'text',display:'block',padding:'3px 6px',borderRadius:12,minHeight:22,
        textAlign:align,fontFamily:mono?'monospace':'inherit'}}
      onMouseEnter={e=>e.currentTarget.style.background=C.bg}
      onMouseLeave={e=>e.currentTarget.style.background='transparent'}
    >{value||<span style={{color:C.muted,fontSize:11}}>—</span>}</span>
  );
}
// ⟦← App.jsx #15⟧
function Input({label,...p}) {
  return (
    <label className="vrm-field" style={{display:'flex',flexDirection:'column',gap:4}}>
      {label&&<span style={{fontSize:11,color:C.muted,textTransform:'none',letterSpacing:'normal'}}>{label}</span>}
      <input {...p} className={['vrm-input',p.className].filter(Boolean).join(' ')} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,
        color:C.text,padding:'8px 12px',fontSize:13,fontFamily:'inherit',...(p.style||{})}}
        onFocus={e=>e.target.style.borderColor=C.accent}
        onBlur={e=>e.target.style.borderColor=C.border}
      />
    </label>
  );
}
// ⟦← App.jsx #16⟧
// (3 nov.) Le TICKET d'une dépense : SA ligne (`depense_ticket_{id}`), jamais
// `main`. true seulement si la base l'a acceptée ; lu à la demande (un toucher).
const ecrireTicket = async (id, b64) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=${SB_CONFLICT}`, {
      method: 'POST',
      headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([withOwner({ id: idTicket(id), data: b64 ? { b64, at: new Date().toISOString() } : { b64: null, supprime: true, at: new Date().toISOString() } })]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
};
const lireTicket = async (id) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${idTicket(id)}&select=b:data->>b64`, { headers: sbAuth() });
    if (!r.ok) return null;
    const j = await r.json();
    const b = Array.isArray(j) && j[0] ? j[0].b : null;
    return typeof b === 'string' && b.startsWith('data:image/') ? b : null;
  } catch (_) { return null; }
};
// ⟦← App.jsx #17⟧
const demanderSerieDeclaration = (liste, onNav) => {
  const l = [...new Set((liste || []).filter((ym) => /^\d{4}-\d{2}$/.test(String(ym || ''))))].sort();
  if (!l.length) return;
  SERIE_DECLARATION.liste = l; SERIE_DECLARATION.total = l.length; SERIE_DECLARATION.at = Date.now();
  demanderDeclaration(l[0], onNav);
};
// ⟦← App.jsx #18⟧
// La même phrase, depuis le compte PUBLIÉ (`vinted_urssaf_mois.nonComptees.par`
// = { 'Vestiaire|montant pas sûr': 2, … }) : la carte URSSAF la lit.
function phraseNonCompteesPar(par) {
  return Object.entries(par || {}).filter(([, n]) => n > 0).map(([k, n]) => { const [pl, r] = k.split('|'); return `${n} vente${n > 1 ? 's' : ''} ${pl} (${RAISON_NON_COMPTEE[r] || r})`; }).join(' · ');
}
// ⟦← App.jsx #19⟧

/* ── Catalogue ───────────────────────────────────────── */
// (14 déc., finition-vieux-ecrans — audit visuel #3) L'écran d'avant le design, cassé à 390 (double titre, champ coupé,
// « Chercher » et sa consigne écrasés, boutons gris faits main, tableau à 5 colonnes), refait aux composants natifs :
// la recherche du natif (le N° filtre en direct), un segmenté Tous / Stock / Vendus, « Ajouter » en tête (N° · +1 · prix),
// une liste groupée (N° · prix · statut · ajouté le), chaque article modifié dans SA feuille (N°, prix, date, statut,
// supprimer). Mêmes fonctions, mêmes données (`vinted_catalog`), même export.
function Catalog({catalog,setCatalog,onDeleteId}) {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('all');
  const [newRow,setNewRow]=useState({id:'',buyPrice:''});
  const [lastAddedId,setLastAddedId]=useState(null); // dernier n° ajouté
  const priceInputRef=React.useRef(null);
  const [page,setPage]=useState(null); // null = dernière page
  const [showAll,setShowAll]=useState(false);
  const [fiche,setFiche]=useState(null); // l'article ouvert : { id, num, prix, date, status }
  const PER_PAGE=50;
  const lirePrix=(v)=>Number(String(v==null?'':v).trim().replace(',','.'));

  const remove=(id)=>{
    const u=catalog.filter(p=>p.id!==id);
    setCatalog(u); save('vinted_catalog',u);
    if(onDeleteId) onDeleteId(id);
  };
  const addRow=()=>{
    const id=newRow.id.trim();
    const prixLu=lirePrix(newRow.buyPrice);
    if(!id||!String(newRow.buyPrice||'').trim()||!Number.isFinite(prixLu)) return;
    if(catalog.find(p=>p.id===id)){toast(tr('compta.numeroDejaExistant'));return;}
    const u=[...catalog,{id,buyPrice:prixLu,status:'stock',addedAt:tod()}];
    setCatalog(u); save('vinted_catalog',u);
    setLastAddedId(id);
    // Pré-remplit automatiquement le numéro suivant (ex: après 50 → 51 prêt pour le prix)
    setNewRow({id:/^\d+$/.test(id)?String(parseInt(id,10)+1):'',buyPrice:''});
    setPage(null);
    setTimeout(()=>{ if(priceInputRef.current) priceInputRef.current.focus(); },50);
  };
  // « +1 » : le N° qui suit le dernier ajouté (sinon le plus grand du catalogue).
  const fillNextId=()=>{
    let base;
    if(lastAddedId!==null && /^\d+$/.test(lastAddedId)) base=parseInt(lastAddedId,10);
    else { const nums=catalog.map(p=>parseInt(p.id,10)).filter(n=>!isNaN(n)); base=nums.length?Math.max(...nums):0; }
    setNewRow(r=>({...r,id:String(base+1)}));
    setTimeout(()=>{ if(priceInputRef.current) priceInputRef.current.focus(); },50);
  };
  const ouvrirFiche=(p)=>setFiche({id:p.id,num:String(p.id),prix:String(p.buyPrice==null?'':p.buyPrice).replace('.',','),date:p.addedAt||'',status:p.status==='vendu'?'vendu':'stock'});
  const enregistrerFiche=()=>{
    if(!fiche) return;
    const num=String(fiche.num||'').trim();
    const prix=lirePrix(fiche.prix);
    if(!num||!Number.isFinite(prix)) return;
    if(num!==fiche.id&&catalog.find(p=>p.id===num)){toast(tr('compta.numeroDejaExistant'));return;}
    const u=catalog.map(p=>p.id===fiche.id?{...p,id:num,buyPrice:prix,addedAt:String(fiche.date||'').trim(),status:fiche.status}:p);
    setCatalog(u); save('vinted_catalog',u);
    setFiche(null);
  };
  const exporter=()=>{
    if(fullList.length===0){toast(tr('compta.aucunArticleExporter'));return;}
    const headers=['N° Article','Prix Achat (€)','Statut','Date ajout'];
    const rows=fullList.map(p=>[p.id||'',String(p.buyPrice||'').replace('.',','),p.status||'',p.addedAt||'']);
    const csv='﻿'+[headers,...rows].map(r=>r.map(c=>`"${sansFormule(c).replace(/"/g,'""')}"`).join(';')).join('\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url; a.download=`catalogue-${jourParis()}.csv`;
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const parStatut=useMemo(()=>({all:catalog.length,stock:catalog.filter(p=>p.status==='stock').length,vendu:catalog.filter(p=>p.status==='vendu').length}),[catalog]);
  const fullList=useMemo(()=>catalog
    .filter(p=>String(p.id==null?'':p.id).toLowerCase().includes(search.trim().toLowerCase())&&(filter==='all'||p.status===filter))
    // (15 déc., revue-b) Un N° à lettres (« B125 », l'archive de la 013) : `+a.id-+b.id` rendait NaN et le tri sautait au hasard
    // (une page de 50 mélangée). Ordre stable : les N° simples par valeur, puis les N° à lettres par lettre et valeur.
    .sort((a,b)=>String(a.id).localeCompare(String(b.id),'fr',{numeric:true,sensitivity:'base'})),[catalog,search,filter]);
  const totalPages=Math.max(1,Math.ceil(fullList.length/PER_PAGE));
  const currentPage=page===null?totalPages-1:Math.min(page,totalPages-1);
  const list=showAll?fullList:fullList.slice(currentPage*PER_PAGE,(currentPage+1)*PER_PAGE);
  const joursDepuis=(addedAt)=>{ const parts=String(addedAt||'').split('/'); if(parts.length!==3) return null; const d=new Date(+parts[2],+parts[1]-1,+parts[0]); const j=Math.floor((new Date()-d)/86400000); return Number.isFinite(j)?j:null; };
  const oldStockCount=useMemo(()=>catalog.filter(p=>{ if(p.status!=='stock') return false; const j=joursDepuis(p.addedAt); return j!==null&&j>30; }).length,[catalog]);
  const manqueAjout=!String(newRow.id||'').trim()||!String(newRow.buyPrice||'').trim()||!Number.isFinite(lirePrix(newRow.buyPrice));
  const ficheOk=fiche&&String(fiche.num||'').trim()&&Number.isFinite(lirePrix(fiche.prix));

  return (
    <Natif.Page titre={tr('ecran.catalog')} className="vrm-vieux" attrs={{'data-vieux-ecran':'catalog'}}
      recherche={<Natif.ChampRecherche valeur={search} onChange={(t)=>{setSearch(t);setPage(null);}} placeholder={tr('stock.rechercherNumero')} micro={false} attrs={{inputMode:'numeric','data-catalogue-recherche':''}}/>}>
      <Natif.Segmente libelle={tr('vieux.cat.filtrer')} valeur={filter} onChange={(f)=>{setFilter(f);setPage(null);}}
        options={[{cle:'all',libelle:tr('compta.tous'),n:parStatut.all},{cle:'stock',libelle:tr('nav.garage'),n:parStatut.stock},{cle:'vendu',libelle:tr('compta.vendus'),n:parStatut.vendu}]}/>
      <Natif.Groupe titre={tr('vieux.cat.ajouter')} className="vrm-vieux-form" attrs={{'data-catalogue-ajout':''}}>
        <div className="vrm-vieux-ajout">
          <div className="vrm-vieux-ajout-num">
            <Natif.Champ libelle={tr('vieux.numero')} valeur={newRow.id} onChange={(v)=>setNewRow(n=>({...n,id:v}))} inputMode="numeric" attrs={{onKeyDown:(e)=>{if(e.key==='Enter')addRow();},'data-catalogue-num':''}}/>
            <Natif.Bouton variante="teinte" onClick={fillNextId} attrs={{title:tr('compta.numeroSuivantDernier'),'aria-label':tr('compta.numeroSuivantDernier'),'data-catalogue-suivant':''}}>+1</Natif.Bouton>
          </div>
          <Natif.Champ libelle={tr('vieux.prixAchat')} valeur={newRow.buyPrice} onChange={(v)=>setNewRow(n=>({...n,buyPrice:v.replace(/[^0-9.,]/g,'')}))} inputMode="decimal" suffixe="€"
            attrs={{ref:priceInputRef,onKeyDown:(e)=>{if(e.key==='Enter')addRow();},'data-catalogue-prix':''}}/>
          <Natif.Bouton variante="teinte" large onClick={addRow} indisponible={manqueAjout} raison={manqueAjout?tr('compta.ajouterManque'):''} attrs={{'data-catalogue-ajouter':''}}>{tr('stock.ajouter')}</Natif.Bouton>
        </div>
      </Natif.Groupe>
      {catalog.length===0&&!search ? <Natif.Vide phrase={tr('compta.aucunArticle')}/> : (
        <Natif.Groupe titre={tr('vieux.cat.n',{n:fullList.length})} pied={oldStockCount>0?trj('compta.articlesStockDepuis',{n:oldStockCount}):''} niveau={0}
          action={fullList.length?<Natif.Bouton variante="texte" onClick={exporter} attrs={{'data-catalogue-exporter':''}}>{tr('compta.exporterExcel')}</Natif.Bouton>:null}
          attrs={{'data-catalogue-liste':String(list.length)}}>
          {list.length===0?<Natif.Rangee titre={tr('stock.aucunResultat')}/>:list.map(p=>{ const j=p.status==='stock'?joursDepuis(p.addedAt):null; return (
            <Natif.Rangee key={p.id} titre={tr('vieux.cat.numero',{n:p.id})}
              sousTitre={[p.status==='stock'?tr('nav.garage'):tr('stats.vendu2'),p.addedAt?tr('vieux.cat.ajoute',{d:p.addedAt}):'',j!==null&&j>30?tr('vieux.cat.jours',{n:j}):''].filter(Boolean).join(' · ')}
              valeur={Number.isFinite(+p.buyPrice)?montant(+p.buyPrice):'—'} fin="chevron" onClick={()=>ouvrirFiche(p)} attrs={{'data-catalogue-article':p.id}}/>
          ); })}
        </Natif.Groupe>
      )}
      {!showAll&&totalPages>1&&<div className="vrm-vieux-pages" data-catalogue-pages="">
        <Natif.Bouton variante="texte" onClick={()=>setPage(p=>Math.max(0,(p===null?totalPages-1:p)-1))} indisponible={currentPage<=0}>{tr('vieux.precedent')}</Natif.Bouton>
        <span className="vrm-vieux-page">{tr('vieux.page',{n:currentPage+1,total:totalPages})}</span>
        <Natif.Bouton variante="texte" onClick={()=>setPage(p=>Math.min(totalPages-1,(p===null?totalPages-1:p)+1))} indisponible={currentPage>=totalPages-1}>{tr('vieux.suivant')}</Natif.Bouton>
        <Natif.Bouton variante="texte" onClick={()=>setShowAll(true)}>{tr('compta.voirTout')}</Natif.Bouton>
      </div>}
      {showAll&&totalPages>1&&<div className="vrm-vieux-pages"><Natif.Bouton variante="texte" onClick={()=>setShowAll(false)}>{tr('compta.revenirPagination')}</Natif.Bouton></div>}
      <Natif.Feuille ouverte={!!fiche} onFermer={()=>setFiche(null)} titre={fiche?tr('vieux.cat.numero',{n:fiche.id}):''} attrs={{'data-catalogue-fiche':fiche?fiche.id:''}}
        pied={<Natif.Bouton variante="plein" onClick={enregistrerFiche} indisponible={!ficheOk} attrs={{'data-catalogue-enregistrer':''}}>{tr('vieux.enregistrer')}</Natif.Bouton>}>
        {fiche?<>
          <div className="vrm-vieux-fiche">
            <Natif.Champ libelle={tr('vieux.numero')} valeur={fiche.num} onChange={(v)=>setFiche(f=>({...f,num:v}))} inputMode="numeric"/>
            <Natif.Champ libelle={tr('vieux.prixAchat')} valeur={fiche.prix} onChange={(v)=>setFiche(f=>({...f,prix:v.replace(/[^0-9.,]/g,'')}))} inputMode="decimal" suffixe="€"/>
            <Natif.Champ libelle={tr('vieux.cat.date')} valeur={fiche.date} onChange={(v)=>setFiche(f=>({...f,date:v}))} placeholder="31/12/2025"/>
          </div>
          <Natif.Segmente libelle={tr('vieux.cat.statut')} valeur={fiche.status} onChange={(s)=>setFiche(f=>({...f,status:s}))}
            options={[{cle:'stock',libelle:tr('nav.garage')},{cle:'vendu',libelle:tr('stats.vendu2')}]}/>
          <div className="vrm-vieux-pages">
            <Natif.Bouton variante="destructif" confirmation={tr('vieux.supprimerPourDeBon')} onClick={()=>{ const id=fiche.id; setFiche(null); remove(id); }} attrs={{'data-catalogue-supprimer':''}}>{tr('vieux.supprimer')}</Natif.Bouton>
          </div>
        </>:null}
      </Natif.Feuille>
    </Natif.Page>
  );
}

/* ── Ventes ──────────────────────────────────────────── */
function Sales({catalog,setCatalog,sales,setSales,invoices,invoiceSettings,entreprises,activeEnt}) {
  const [searchInput,setSearchInput]=useState('');
  const [search,setSearch]=useState('');
  const [newRow,setNewRow]=useState({productId:'',saleDate:'',receiveDate:'',sellPrice:'',buyPrice:''});
  const [err,setErr]=useState('');
  const [page,setPage]=useState(null); // null = dernière page (init)
  const [showAll,setShowAll]=useState(false);
  const [selectMode,setSelectMode]=useState(false);
  const [selectedIds,setSelectedIds]=useState(new Set());
  const [isDragging,setIsDragging]=useState(false);
  const dragModeRef=React.useRef('add');
  const selectedIdsRef=React.useRef(new Set());
  selectedIdsRef.current=selectedIds;
  const PER_PAGE=50;
  
  // Recherche : sur Entrée ou bouton
  const triggerSearch=()=>{setSearch(searchInput);setPage(null);};
  const clearSearch=()=>{setSearchInput('');setSearch('');setPage(null);};
  
  // Drag global avec écoute des événements window
  useEffect(()=>{
    if(!selectMode) return;
    
    const onMove=(e)=>{
      if(!isDragging) return;
      const t=e.touches?e.touches[0]:e;
      if(!t) return;
      const el=document.elementFromPoint(t.clientX,t.clientY);
      if(!el) return;
      const tr=el.closest('tr[data-vid]');
      if(!tr) return;
      const vid=tr.getAttribute('data-vid');
      if(!vid) return;
      const ns=new Set(selectedIdsRef.current);
      if(dragModeRef.current==='add') ns.add(vid); else ns.delete(vid);
      // Si pas de changement, on ne re-render pas
      if(ns.size===selectedIdsRef.current.size&&dragModeRef.current==='add'?selectedIdsRef.current.has(vid):!selectedIdsRef.current.has(vid)) return;
      setSelectedIds(ns);
    };
    
    const onUp=()=>setIsDragging(false);
    
    window.addEventListener('mousemove',onMove);
    window.addEventListener('touchmove',onMove,{passive:true});
    window.addEventListener('mouseup',onUp);
    window.addEventListener('touchend',onUp);
    return ()=>{
      window.removeEventListener('mousemove',onMove);
      window.removeEventListener('touchmove',onMove);
      window.removeEventListener('mouseup',onUp);
      window.removeEventListener('touchend',onUp);
    };
  },[selectMode,isDragging]);
  


  const updateSale=(id,field,val)=>{
    const u=sales.map(s=>{
      if(s.id!==id) return s;
      const ns={...s,[field]:val};
      // (11 nov.) Un achat vide ou illisible = « pas su » (null), jamais 0 € (§5).
      const b=beneficeVenteManuelle(ns), buy=achatVenteManuelle([],[],ns.buyPrice);
      ns.profit=b==null?null:+b.toFixed(2);
      ns.multi=b!=null&&buy>0?+((+String(ns.sellPrice).replace(',','.'))/buy).toFixed(2):null;
      return ns;
    });
    setSales(u); save('vinted_sales',u);
  };

  const del=async (sid,pid)=>{
    if(!await askConfirm(tr('compta.supprimerVente'))) return;
    const ns=sales.filter(s=>s.id!==sid); setSales(ns); save('vinted_sales',ns);
    const pids=String(pid||'').split('+').map(v=>v.trim()).filter(Boolean);
    const nc=catalog.map(p=>pids.includes(p.id)?{...p,status:'stock'}:p); setCatalog(nc); save('vinted_catalog',nc);
  };

  const addRow=()=>{
    setErr('');
    const rawPid=newRow.productId.trim();
    if(!rawPid||!newRow.saleDate||!newRow.sellPrice){setErr(tr('compta.articleDatePrix'));return;}
    const pids=rawPid.split(/[+,;]+/).map(v=>v.trim()).filter(Boolean);
    const pid=pids.join('+');
    const foundItems=pids.map(id=>catalog.find(x=>x.id===id)).filter(Boolean);
    const alreadySold=pids.find(id=>{const cp=catalog.find(x=>x.id===id);return cp&&cp.status==='vendu';});
    if(alreadySold){setErr(tr('compta.dejaVendue', { alreadySold: String(alreadySold) }));return;}
    // (11 nov., revue robustesse) Un N° du lot introuvable, ou l'achat vide : `null`
    // (« pas su »), jamais 0 € — sinon bénéfice = prix de vente (src/venteManuelle.js).
    const buy=achatVenteManuelle(pids,catalog,newRow.buyPrice);
    const sell=+newRow.sellPrice;
    const sale={id:uid(),productId:pid,buyPrice:buy==null?null:+buy.toFixed(2),sellPrice:sell,
      profit:buy==null?null:+(sell-buy).toFixed(2),multi:buy!=null&&buy>0?+(sell/buy).toFixed(2):null,
      saleDate:newRow.saleDate,receiveDate:newRow.receiveDate,createdAt:new Date().toISOString(),
      ...(pids.length>1?{isLot:true}:{})};
    const ns=[sale,...sales]; setSales(ns); save('vinted_sales',ns);
    if(foundItems.length>0){const nc=catalog.map(x=>pids.includes(x.id)?{...x,status:'vendu'}:x);setCatalog(nc);save('vinted_catalog',nc);}
    setNewRow({productId:'',saleDate:'',receiveDate:'',sellPrice:'',buyPrice:''});
  };

  const fullFiltered=useMemo(()=>sales.filter(s=>
    !search||(s.productId||'').toLowerCase().includes(search.toLowerCase())||(s.saleDate||'').includes(search)||(s.receiveDate||'').includes(search)
  ),[sales,search]);
  const totalPages=Math.max(1,Math.ceil(fullFiltered.length/PER_PAGE));
  const currentPage=page===null?totalPages-1:Math.min(page,totalPages-1);
  const filtered=showAll?fullFiltered:fullFiltered.slice(currentPage*PER_PAGE,(currentPage+1)*PER_PAGE);

  const totauxF=useMemo(()=>totauxVentesManuelles(fullFiltered),[fullFiltered]);
  const totalCA=totauxF.ca, totalProfit=totauxF.benefice;

  const _pids=newRow.productId.trim().split(/[+,;]+/).map(v=>v.trim()).filter(Boolean);
  const p=_pids.length===1?catalog.find(x=>x.id===_pids[0]):null;
  const _foundItems=_pids.map(id=>catalog.find(x=>x.id===id)).filter(Boolean);
  const previewBuy=achatVenteManuelle(_pids,catalog,newRow.buyPrice);
  const previewSell=newRow.sellPrice?+newRow.sellPrice:null;

  // CA + bénéfice du mois en cours (basé sur la date de réception JJ/MM/AAAA = argent encaissé)
  const moisVentes=useMemo(()=>{
    const now=new Date();
    const mm=String(now.getMonth()+1).padStart(2,'0');
    const yyyy=String(now.getFullYear());
    const duMois=sales.filter(v=>{
      const parts=(v.receiveDate||'').trim().split('/');
      return parts.length===3 && parts[1]===mm && parts[2]===yyyy;
    });
    const t=totauxVentesManuelles(duMois);
    const labels=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    return {ca:t.ca, profit:t.benefice, connus:t.nConnus, count:t.n, nom:labels[now.getMonth()]};
  },[sales]);

  return (
    <div style={{padding:16,display:'flex',flexDirection:'column',gap:14}}>
      {/* Bandeau mois en cours */}
      <div style={{display:'flex',flexWrap:'wrap',gap:14,background:C.card,
        border:`1px solid ${C.blue}44`,borderRadius:12,padding:'12px 16px'}}>
        <div style={{fontSize:11,color:C.blue,textTransform:'none',letterSpacing:'normal',fontWeight:400,width:'100%'}}>{trj('compta.moisCours', { nom: moisVentes.nom })}</div>
        <div><span style={{fontSize:11,color:C.muted}}>{tr('ventes.caFinalise')}</span><div style={{fontSize:20,fontWeight:600,color:C.text}}>{fmt(moisVentes.ca)}</div></div>
        <div><span style={{fontSize:11,color:C.muted}}>{tr('ventes.benefice')}</span><div data-ventes-man-benef={moisVentes.profit==null?'':moisVentes.profit} style={{fontSize:20,fontWeight:600,color:C.text}}>{moisVentes.profit==null?'—':fmt(moisVentes.profit)}</div>{moisVentes.connus<moisVentes.count?<div style={{fontSize:11,color:C.muted}}>{trj('compta.ventes2', { n: moisVentes.connus, x: moisVentes.count })}</div>:null}</div>
        <div><span style={{fontSize:11,color:C.muted}}>{tr('historiqueSites.type.ventes')}</span><div style={{fontSize:20,fontWeight:600,color:C.muted}}>{moisVentes.count}</div></div>
      </div>

      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
        <h2 style={{margin:0,color:C.accentTexte,fontSize:20,fontWeight:600}}>{trj('compta.ventes', { salesN: sales.length })}</h2>
        <div style={{display:'flex',gap:12,fontSize:13,flexWrap:'wrap',alignItems:'center'}}>
          <span style={{color:C.muted}}>{tr('compta.caFiltre')} <b style={{color:C.text}}>{fmt(totalCA)}</b></span>
          <span style={{color:C.muted}}>{tr('compta.benef')} <b data-ventes-man-total={totalProfit==null?'':totalProfit} style={{color:C.text}}>{totalProfit==null?'—':fmt(totalProfit)}</b>{totauxF.nConnus<totauxF.n?tr('compta.ventes3', { n: String(totauxF.nConnus), x: String(totauxF.n) }):''}</span>
          <Btn small onClick={()=>{
            if(fullFiltered.length===0){toast(tr('compta.aucuneVenteExporter'));return;}
            const headers=['ID','N° Article','Date vente','Date réception','Prix achat (€)','Prix vente (€)','Bénéfice (€)','Multi'];
            const rows=fullFiltered.map(s=>[
              s.id||'',s.productId||'',s.saleDate||'',s.receiveDate||'',
              String(s.buyPrice??'').replace('.',','),String(s.sellPrice??'').replace('.',','),
              String(s.profit??'').replace('.',','),String(s.multi??'').replace('.',','),
            ]);
            const csv='\ufeff'+[headers,...rows].map(r=>r.map(c=>`"${sansFormule(c).replace(/"/g,'""')}"`).join(';')).join('\n');
            const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
            const url=URL.createObjectURL(blob);
            const a=document.createElement('a');
            a.href=url;
            a.download=`ventes-${jourParis()}.csv`;
            document.body.appendChild(a);a.click();document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }} color={C.blue}>{tr('compta.exporterExcel2')}</Btn>
        </div>
      </div>
      <div style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap'}}>
        <Input value={searchInput}
          onChange={e=>setSearchInput(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter')triggerSearch();}}
          placeholder={tr('compta.articleDatePuis')}
          style={{maxWidth:280,flex:1,minWidth:160}}/>
        <Btn small onClick={triggerSearch} color={C.accent} disabled={!searchInput.trim()&&!search} title={!searchInput.trim()&&!search?tr('compta.tapeAbordDate'):undefined} style={{flexShrink:0,whiteSpace:'nowrap'}}>{tr('compta.chercher')}</Btn>
        {search&&<Btn small onClick={clearSearch} color={C.border} aria-label={tr('natif.recherche.effacer')}>✕</Btn>}
      </div>
      <Card style={{padding:0,overflow:'hidden'}}>
        <div className={selectMode?'sales-select-mode':''} style={{overflowX:'auto',position:'relative'}}>
          <style>{`
            .sales-select-mode tbody td > * { pointer-events: none !important; }
            .sales-select-mode tbody tr { pointer-events: auto !important; }
          `}</style>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,
            ...(selectMode?{userSelect:'none',WebkitUserSelect:'none'}:{})}}>
            <thead style={{background:C.surface,position:'sticky',top:0,zIndex:1}}><tr>
              {['Article','Date vente','Réception\u00a0€','Achat','Vente','Bénéfice','×','Facture',''].map(h=>(
                <th key={h} style={{textAlign:'left',padding:'10px 10px',color:C.muted,fontWeight:600,fontSize:11,textTransform:'none',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {/* (12 nov., finitions) À gauche : centré dans ce tableau large, « Aucune vente » sortait de l'écran du téléphone. */}
              {filtered.length===0&&<tr><td colSpan={9} data-ventes-vide="" style={{padding:20,textAlign:'left',color:C.muted}}>{tr('compta.aucuneVente')}</td></tr>}
              {filtered.map(v=>{
                const b=beneficeVenteManuelle(v);
                const isSelected=selectedIds.has(v.id);
                return (
                  <tr key={v.id}
                    onMouseDown={selectMode?(e)=>{
                      e.preventDefault();
                      const ns=new Set(selectedIds);
                      const willAdd=!ns.has(v.id);
                      if(willAdd) ns.add(v.id); else ns.delete(v.id);
                      setSelectedIds(ns);
                      dragModeRef.current=willAdd?'add':'remove';
                      setIsDragging(true);
                    }:undefined}
                    onTouchStart={selectMode?(e)=>{
                      const ns=new Set(selectedIds);
                      const willAdd=!ns.has(v.id);
                      if(willAdd) ns.add(v.id); else ns.delete(v.id);
                      setSelectedIds(ns);
                      dragModeRef.current=willAdd?'add':'remove';
                      setIsDragging(true);
                    }:undefined}
                    data-vid={v.id}
                    style={{borderTop:`1px solid ${C.border}`,background:isSelected?`${C.accent}33`:'transparent',cursor:selectMode?'pointer':'auto',userSelect:selectMode?'none':'auto',position:'relative'}}>
                    <td style={{padding:'2px 10px',minWidth:100,fontWeight:400,color:C.accentTexte}}>
                      <Cell value={v.productId||''} onChange={val=>updateSale(v.id,'productId',val)}/>
                    </td>
                    <td style={{padding:'2px 10px',minWidth:90}}>
                      <Cell value={v.saleDate||''} onChange={val=>updateSale(v.id,'saleDate',val)}/>
                    </td>
                    <td style={{padding:'2px 10px',minWidth:90}}>
                      <Cell value={v.receiveDate||''} onChange={val=>updateSale(v.id,'receiveDate',val)}/>
                    </td>
                    <td style={{padding:'2px 10px',minWidth:65}}>
                      <Cell value={v.buyPrice==null?'':String(v.buyPrice)} onChange={val=>updateSale(v.id,'buyPrice',val)} align="right"/>
                    </td>
                    <td style={{padding:'2px 10px',minWidth:65}}>
                      <Cell value={String(v.sellPrice)} onChange={val=>updateSale(v.id,'sellPrice',val)} align="right"/>
                    </td>
                    <td data-ventes-man-ligne={b==null?'':b} style={{padding:'2px 10px',color:b==null?C.muted:C.text,fontWeight:600,whiteSpace:'nowrap'}}>{b==null?'—':fmt(b)}</td>
                    <td style={{padding:'2px 10px',color:C.muted,whiteSpace:'nowrap'}}>{v.multi==null||b==null?'—':`×${fmtN(v.multi)}`}</td>
                    <td style={{padding:'2px 10px',whiteSpace:'nowrap'}}>
                      {(() => {
                        const inv=invoices&&invoices.find(i=>String(i.productId).trim()===String(v.productId||'').trim());
                        if(!inv) return <span style={{color:C.muted,fontSize:11}}>—</span>;
                        return <button type="button" onClick={()=>generatePDF(inv,entForInvoice(inv,entreprises,activeEnt,invoiceSettings||{...ENTREPRISE_VIDE}))}
                          title={tr('compta.voirFacture', { number: String(inv.number) })}
                          style={{background:`${C.blue}22`,border:`1px solid ${C.blue}66`,borderRadius:6,color:C.blue,padding:'2px 8px',fontSize:11,fontWeight:400,cursor:'pointer',fontFamily:'monospace'}}>
                          📄 {inv.number}
                        </button>;
                      })()}
                    </td>
                    <td style={{padding:'2px 10px'}}>
                      <Btn small danger onClick={()=>del(v.id,v.productId)} aria-label={tr('bd.supprimerLigne')}>✕</Btn>
                    </td>
                  </tr>
                );
              })}
              {/* Ligne d'ajout en bas */}
              <tr style={{borderTop:`2px solid ${C.accent}44`,background:'#00e5a008'}}>
                <td style={{padding:'6px 6px'}}>
                  <input value={newRow.productId} onChange={e=>{
                    const pid=e.target.value;
                    const parts=pid.trim().split(/[+,;]+/).map(v=>v.trim()).filter(Boolean);
                    const inv=parts.length===1?(invoices?invoices.find(i=>String(i.productId).trim()===parts[0]):null):null;
                    setNewRow(n=>({
                      ...n,
                      productId:pid,
                      ...(inv?{saleDate:inv.saleDate||n.saleDate}:{}),
                    }));
                  }}
                    placeholder={tr('compta.lot')} onKeyDown={e=>{if(e.key==='Enter')addRow();}}
                    style={{background:'transparent',border:`1px solid ${C.border}`,borderRadius:6,color:C.accentTexte,padding:'4px 6px',fontSize:12,width:90,fontFamily:'monospace',outline:'none',fontWeight:400}}
                    onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}
                  />
                </td>
                <td style={{padding:'6px 6px'}}>
                  <input value={newRow.saleDate} onChange={e=>setNewRow(n=>({...n,saleDate:e.target.value}))}
                    placeholder={tr('compta.jjMmAaaa')}
                    style={{background:'transparent',border:`1px solid ${C.border}`,borderRadius:6,color:C.text,padding:'4px 6px',fontSize:12,width:90,outline:'none',fontFamily:'inherit'}}
                    onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}
                  />
                </td>
                <td style={{padding:'6px 6px'}}>
                  <input value={newRow.receiveDate} onChange={e=>setNewRow(n=>({...n,receiveDate:e.target.value}))}
                    placeholder={tr('compta.jjMmAaaa')}
                    style={{background:'transparent',border:`1px solid ${C.border}`,borderRadius:6,color:C.text,padding:'4px 6px',fontSize:12,width:90,outline:'none',fontFamily:'inherit'}}
                    onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}
                  />
                </td>
                <td style={{padding:'6px 6px'}}>
                  {_foundItems.length>0?<span style={{color:C.muted,fontSize:12,padding:'0 6px'}}>{previewBuy==null?'—':fmt(previewBuy)}{_foundItems.length>1?<span style={{fontSize:11,color:C.text,fontWeight:600,marginLeft:3}}>{tr('compta.lot2')}</span>:null}</span>:
                  <input value={newRow.buyPrice} onChange={e=>setNewRow(n=>({...n,buyPrice:e.target.value}))}
                    type="number" placeholder={tr('compta.achat')}
                    style={{background:'transparent',border:`1px solid ${C.border}`,borderRadius:6,color:C.text,padding:'4px 6px',fontSize:12,width:70,outline:'none',fontFamily:'inherit'}}
                    onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}
                  />}
                </td>
                <td style={{padding:'6px 6px'}}>
                  <input value={newRow.sellPrice} onChange={e=>setNewRow(n=>({...n,sellPrice:e.target.value}))}
                    type="number" placeholder={tr('compta.vente')}
                    style={{background:'transparent',border:`1px solid ${C.border}`,borderRadius:6,color:C.text,padding:'4px 6px',fontSize:12,width:70,outline:'none',fontFamily:'inherit'}}
                    onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}
                  />
                </td>
                <td style={{padding:'6px 6px',color:previewBuy!==null&&previewSell!==null?C.text:C.muted,fontWeight:600,fontSize:12,whiteSpace:'nowrap'}}>
                  {previewBuy!==null&&previewSell!==null?fmt(previewSell-previewBuy):''}
                </td>
                <td style={{padding:'6px 6px',color:C.muted,fontSize:12}}>
                  {previewBuy&&previewBuy>0&&previewSell?`×${(previewSell/previewBuy).toFixed(2)}`:''}
                </td>
                <td style={{padding:'6px 6px'}}>
                  <Btn small onClick={addRow} color={C.accent}>{tr('journee.ajouter')}</Btn>
                </td>
              </tr>
              {err&&<tr><td colSpan={8} style={{padding:'6px 12px',color:C.danger,fontSize:12}}>⚠ {err}</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {/* Pagination */}
      {!showAll&&<div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,fontSize:12,padding:'4px 0',flexWrap:'wrap'}}>
        <Btn small onClick={()=>setPage(p=>Math.max(0,(p===null?totalPages-1:p)-1))} color={C.border} style={{opacity:currentPage===0?0.4:1}}>{tr('compta.precedent')}</Btn>
        <span style={{color:C.muted,minWidth:120,textAlign:'center'}}>
          {tr('compta.page')} <b style={{color:C.text}}>{currentPage+1}</b> / {totalPages} <span style={{color:C.muted,fontSize:11}}>{trj('compta.resultats2', { fullFilteredN: fullFiltered.length })}</span>
        </span>
        <Btn small onClick={()=>setPage(p=>Math.min(totalPages-1,(p===null?totalPages-1:p)+1))} color={C.border} style={{opacity:currentPage>=totalPages-1?0.4:1}}>{tr('compta.suivant')}</Btn>
        <Btn small onClick={()=>setShowAll(true)} color={C.border} style={{marginLeft:8}}>{tr('compta.voirTout')}</Btn>
      </div>}
      {showAll&&<div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,fontSize:12,padding:'4px 0'}}>
        <span style={{color:C.muted}}>{trj('compta.affichageCompletVentes', { fullFilteredN: fullFiltered.length })}</span>
        <Btn small onClick={()=>setShowAll(false)} color={C.border}>{tr('compta.revenirPagination')}</Btn>
      </div>}
      
      {/* Barre flottante en bas : bouton sélection + somme */}
      <div style={{position:'sticky',bottom:0,zIndex:20,padding:'8px 0',background:`linear-gradient(180deg, transparent 0%, ${C.bg} 30%)`}}>
        <Card style={{padding:'10px 14px',display:'flex',gap:12,flexWrap:'wrap',alignItems:'center',background:selectMode?`${C.accent}15`:C.card,borderColor:selectMode?`${C.accent}66`:C.border}}>
          <Btn small onClick={()=>{setSelectMode(!selectMode);if(selectMode)setSelectedIds(new Set());}} aria-pressed={selectMode} color={C.border} style={{color:selectMode?C.text:C.muted,boxShadow:selectMode?`inset 0 0 0 2px ${C.accent}`:'none'}}>
            {selectMode?tr('compta.modeSelectionActif'):tr('compta.activerSelection')}
          </Btn>
          {selectMode&&<>
            <span style={{fontSize:11,color:C.muted}}>
              {selectedIds.size===0?tr('compta.cliqueGlisseLignes'):tr('compta.ventesSelectionnees', { n: String(selectedIds.size) })}
            </span>
            {selectedIds.size>0&&(()=>{
              const sel=fullFiltered.filter(v=>selectedIds.has(v.id));
              const sumCA=sel.reduce((s,v)=>s+ +v.sellPrice,0);
              const totSel=totauxVentesManuelles(sel), sumProfit=totSel.benefice;
              const sumRecu=sel.filter(v=>v.receiveDate&&v.receiveDate.trim()!=='').reduce((s,v)=>s+ +v.sellPrice,0);
              return (<>
                <span style={{fontSize:13,color:C.muted,marginLeft:'auto'}}>Σ : <b style={{color:C.text}}>{fmt(sumCA)}</b></span>
                <span style={{fontSize:13,color:C.muted}}>{tr('compta.recu')} <b style={{color:C.accentTexte}}>{fmt(sumRecu)}</b></span>
                <span style={{fontSize:13,color:C.muted}}>{tr('compta.benef')} <b style={{color:C.text}}>{sumProfit==null?'—':fmt(sumProfit)}</b>{totSel.nConnus<totSel.n?tr('compta.texte10', { nConnus: String(totSel.nConnus), x: String(totSel.n) }):''}</span>
              </>);
            })()}
          </>}
        </Card>
      </div>
    </div>
  );
}
// ⟦← App.jsx #20⟧

/* ── Factures ───────────────────────────────────────── */
function Invoices({invoices,setInvoices,catalog,sales,invoiceSettings,setInvoiceSettings,entreprises,setEntreprises,activeEnt,setActiveEnt,argentNav=null,ouvrirAbonnement=null}) {
  const designV2 = useDesignV2();   // (17 nov., phase 2) allumé : les segments SOUS le titre, dans l'en-tête (avant les actions)
  const ordiFac = useOrdinateur();
  // (9 déc., maquette v4 15 VALIDÉE) Au téléphone : la page Factures (Émises · Abonnement, Ma facture) ; le « + » de la tête ouvre la
  // nouvelle facture ; les factures reçues (e-mails) et leurs gestes d'hier dans une feuille, ouverte par sa rangée.
  const largeFac = useArgentLarge();
  const telFac = !ordiFac && !largeFac;
  // (27 déc., audit « chiffres ») les Factur-X déjà numérotées, au registre de la page Factures (src/argent/facturesFx.js).
  const [comptaFx] = useLigneSynchro('vrm_compta', lireComptaSynchro);
  const fxEmises = React.useMemo(() => facturesFx(comptaFx, lireReleveVentes()), [comptaFx]);
  const [recuesV4, setRecuesV4] = useState(false);
  const [ficheV4, setFicheV4] = useState(false);
  const [searchInput,setSearchInput]=useState('');
  const [search,setSearch]=useState('');
  const [zone,setZone]=useState('attente'); // 'attente' | 'comptabilisees'
  const [page,setPage]=useState(null);
  // (6 nov., v36) Une facture choisie dans la loupe : l'écran s'ouvre cherché sur SON n°.
  useEffect(()=>{ const f=()=>{ const n=prendreDemande('facture'); if(n){ setSearchInput(n); setSearch(n); setPage(null); } }; f(); window.addEventListener('vrm:recherche-ouvrir',f); return ()=>window.removeEventListener('vrm:recherche-ouvrir',f); },[]);
  const [showAll,setShowAll]=useState(false);
  const [showForm,setShowForm]=useState(false);
  React.useEffect(() => { const f = () => setShowForm(true); window.addEventListener('vrm:fac-v4-nouvelle', f); return () => window.removeEventListener('vrm:fac-v4-nouvelle', f); }, []);
  const [showSettings,setShowSettings]=useState(false);
  // « Facturation Pro » vit ICI depuis le 30 sept. (Julien : « ça doit être dans
  // l'onglet Facture », plus dans Réglages). Même composant, même ligne
  // `vrm_pro_facture` — seul l'endroit change (§11 : un seul propriétaire).
  const [showPro,setShowPro]=useState(false);
  const [fetching,setFetching]=useState(false);
  const [menuFac,setMenuFac]=useState(false);   // (11 nov., C4) la feuille « … » des factures au téléphone
  const relireFacturesClic=async()=>{ setFetching(true); try{ const r=await import('../FacturePro.jsx').then((m)=>m.relireFactures(DEPS_FACTURE)).catch(()=>null); if(r) toast(tr('compta.facturesRelues')); else toast(tr('compta.facturesOntPu')); } finally { setFetching(false); } };
  const PER_PAGE=50;

  // ⚠️⚠️ CHEMIN GOOGLE SHEETS RETIRÉ (9 septembre) — IL ÉTAIT MORT, MESURÉ.
  // `fetchVintedInvoices` appelait un Apps Script
  // (`script.google.com/macros/s/…/exec`) au montage de l'écran ET TOUTES LES
  // 5 MINUTES, en silence (`silencieux=true`, donc aucun message). Interrogé
  // le 9 septembre : **404**, réponse HTML — donc `res.json()` levait, le
  // `catch` avalait, et l'écran retentait indéfiniment un endpoint qui
  // n'existe plus.
  // ⚠️ Et l'écran vide DISAIT à Julien « elles arrivent de tes emails Vinted,
  // par ta feuille Google », avec un bouton « Aller les chercher maintenant » :
  // il pouvait attendre des factures qui ne pouvaient PAS arriver, et cliquer
  // sur un bouton qui ne pouvait QUE échouer (avec « Erreur récupération : … »,
  // du vocabulaire d'informaticien par-dessus le marché).
  // ⚠️ Le dossier annonçait pourtant cette architecture retirée le 30 août
  // (« plus AUCUN appelant ») : c'était FAUX, ce caller-ci avait survécu.
  // Même famille que le tiroir `Nav` — sauf qu'ici le code mort TOURNAIT.
  // ⚠️ Et l'URL `/exec` d'un Apps Script est une URL-capacité : quiconque la
  // connaît peut l'invoquer. Elle vivait en clair dans un dépôt PUBLIC.
  //
  // La VRAIE source est juste à côté et elle est vivante : `fetchProInvoices`
  // lit `email_invoice_*` en base — les reçus Vinted arrivés par email
  // (`api/email-inbound`). Plus « + Nouvelle facture » pour la saisie.

  // (2 nov.) Les factures Pro se lisent dans `ListeFacturesPro` (src/FacturePro.jsx),
  // en scalaires — plus de relecture `select=data` toutes les 5 minutes (§4.4).

  // Numéro auto pour la prochaine facture — SÉQUENCE PROPRE À L'ENTITÉ ACTIVE.
  // Une facture sans `entrepriseId` appartient à la 1ʳᵉ entité (rétro-compat).
  // Chaque micro-entreprise garde ainsi sa propre numérotation continue (légal).
  const firstEntId=(Array.isArray(entreprises)&&entreprises[0]&&entreprises[0].id)||'ent_1';
  const invBelongsToActive=(i)=>{ const eid=i.entrepriseId||firstEntId; return eid===(activeEnt||firstEntId); };
  // (11 nov., revue robustesse) Continu et JAMAIS réutilisé : le compteur
  // `vrm_factures_pris` ne fait que monter ; une facture supprimée garde son numéro
  // pris (src/factureNumero.js). L'année est relue au moment d'ajouter.
  const numeroSuivant=()=>prochainNumeroFacture({ factures: invoices, pris: load('vrm_factures_pris', {}), ent: activeEnt||firstEntId, annee: new Date().getFullYear(), appartient: invBelongsToActive });
  const nextInvoiceNumber=useMemo(()=>numeroSuivant(),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [invoices,activeEnt,firstEntId]);
  
  // Set des productIds qui sont déjà dans Ventes (= comptabilisés)
  const accountedSet=useMemo(()=>{
    const s=new Set();
    sales.forEach(v=>{
      if(v.productId) String(v.productId).trim().split('+').forEach(id=>{const t=id.trim();if(t) s.add(t);});
    });
    return s;
  },[sales]);
  
  const triggerSearch=()=>{setSearch(searchInput);setPage(null);};
  const clearSearch=()=>{setSearchInput('');setSearch('');setPage(null);};
  
  // Filtrage par zone + recherche
  const fullList=useMemo(()=>{
    let list=invoices;
    // Si une recherche est active, on cherche dans TOUTES les zones (pratique pour retrouver/supprimer une facture)
    if(search.trim()){
      const q=search.trim().toLowerCase();
      list=list.filter(i=>(i.number||'').toLowerCase().includes(q)||
        String(i.productId||'').toLowerCase().includes(q)||
        (i.itemName||'').toLowerCase().includes(q)||
        (i.buyerName||'').toLowerCase().includes(q)||
        fmtDate(i.saleDate||'').toLowerCase().includes(q)||
        String(i.saleDate||'').toLowerCase().includes(q));
      return [...list].sort((a,b)=>(b.saleDate||'').localeCompare(a.saleDate||''));
    }
    // Sinon, filtrage normal par zone
    if(zone==='attente') list=list.filter(i=>!accountedSet.has(String(i.productId).trim()));
    else if(zone==='comptabilisees') list=list.filter(i=>accountedSet.has(String(i.productId).trim()));
    return [...list].sort((a,b)=>(b.saleDate||'').localeCompare(a.saleDate||''));
  },[invoices,zone,search,accountedSet]);
  
  const totalPages=Math.max(1,Math.ceil(fullList.length/PER_PAGE));
  const currentPage=page===null?0:Math.min(page,totalPages-1);
  const list=showAll?fullList:fullList.slice(currentPage*PER_PAGE,(currentPage+1)*PER_PAGE);
  
  // Compteurs par zone
  const counters=useMemo(()=>{
    const attente=invoices.filter(i=>!accountedSet.has(String(i.productId).trim())).length;
    const comptabilisees=invoices.filter(i=>accountedSet.has(String(i.productId).trim())).length;
    return {attente,comptabilisees};
  },[invoices,accountedSet]);
  
  const deleteInvoice=async (id)=>{
    const inv=invoices.find(i=>i.id===id);
    const isAcc=inv&&accountedSet.has(String(inv.productId).trim());
    const msg=isAcc
      ? `⚠️ L’article #${inv.productId} a une vente saisie dans ta compta.\nSupprimer cette facture quand même ?`
      : 'Supprimer cette facture ?';
    if(!await askConfirm(msg)) return;
    // Son numéro reste PRIS : la suivante ne le reprendra jamais (un avoir corrige une facture).
    if(inv&&inv.number) save('vrm_factures_pris', noterNumeroPris(load('vrm_factures_pris', {}), inv.number, inv.entrepriseId||firstEntId));
    // (29 déc., revue argent-declarer) Après l'attente de la confirmation, la liste COURANTE (le nuage a pu poser une facture d'un autre
    // appareil pendant ce temps) — jamais celle capturée avant l'`await`.
    setInvoices((prev)=>{ const u=(Array.isArray(prev)?prev:[]).filter(i=>i.id!==id); save('vinted_invoices',u); return u; });
  };
  
  // (12 nov., revue fin) Le numéro est RÉSERVÉ en base (comparer-et-échanger, src/factureNumeroCas.js) :
  // deux appareils qui créent une facture au même moment ne prennent plus le même n°. Pas su ⇒ aucune facture.
  const [reserveEnCours,setReserveEnCours]=useState(false);
  const addInvoice=async (data)=>{
    if(reserveEnCours) return false;
    setReserveEnCours(true);
    const ent=activeEnt||firstEntId;
    let r=null;
    try{
      const acces=accesCompteurFactures({ url: SUPABASE_URL, entetes: sbAuth, owner: AUTH.user && AUTH.user.id });
      r=await reserverNumeroFacture({ factures: invoices, pris: load('vrm_factures_pris', {}), ent, annee: new Date().getFullYear(), appartient: invBelongsToActive, lire: acces.lire, ecrire: acces.ecrire });
    }catch(_){ r=null; }
    setReserveEnCours(false);
    if(!r){ toast(tr('compta.numeroFactureReserve')); return false; }
    const newInvoice={
      id:'inv_'+Date.now(),
      entrepriseId:ent, // à quelle micro-entreprise cette facture appartient
      ...data,
      number:r.numero,
      createdAt:new Date().toISOString(),
    };
    save('vrm_factures_pris', noterNumeroPris(load('vrm_factures_pris', {}), newInvoice.number, newInvoice.entrepriseId));
    // (29 déc., revue) Repartir de la liste COURANTE après la réservation (aller-retour réseau), pas de celle d'avant l'`await`.
    setInvoices((prev)=>{ const u=[newInvoice,...(Array.isArray(prev)?prev:[])]; save('vinted_invoices',u); return u; });
    setShowForm(false);
  };
  
  // Export CSV/Excel
  const exportExcel=()=>{
    if(fullList.length===0){toast(tr('compta.aucuneFactureExporter'));return;}
    const multiEnt=Array.isArray(entreprises)&&entreprises.length>1;
    const headers=['N° Facture',...(multiEnt?['Entreprise','SIRET']:[]),'Date vente','N° Article','Désignation','Prix vente','Acheteur','Email','Adresse','N° Vinted','Statut'];
    const rows=fullList.map(i=>{
      const e=entForInvoice(i,entreprises,activeEnt,invoiceSettings);
      return [
      i.number||'',...(multiEnt?[e&&e.companyName||'',e&&e.siret||'']:[]),i.saleDate||'',i.productId||'',i.itemName||'',
      (i.sellPrice||'').toString().replace('.',','),
      i.buyerName||'',i.buyerEmail||'',i.buyerAddress||'',i.vintedNumber||'',
      accountedSet.has(String(i.productId).trim())?'Comptabilisée':'En attente',
    ];});
    const csv='\ufeff'+[headers,...rows].map(r=>r.map(c=>`"${sansFormule(c).replace(/"/g,'""')}"`).join(';')).join('\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`factures-${jourParis()}.csv`;
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  // (17 nov., nouveau design · phase 2) Le tableau et sa pagination : UNE écriture, posée par l'écran d'hier (éteint) et par
  // celui du nouveau design (allumé, sous la recherche et le segmenté).
  const tableauFactures = (<>
      {/* Tableau factures */}
      <Card style={{padding:0,overflowX:'auto'}}>
        {/* (12 nov., finitions) Le vide se dit HORS du tableau : dans un tableau de 700 px, sur
            téléphone, la phrase et « + Nouvelle facture » étaient coupés au bord de la carte. */}
        {list.length===0 ? <div data-factures-vide={zone} style={{padding:'28px 20px',textAlign:'center',color:C.muted,fontSize:13,lineHeight:1.5}}>
              {search.trim()
                ? <>{tr('compta.aucuneFactureTrouvee')} {search} ».</>
                : zone==='attente'
                  ? <>{tr('compta.aucuneFactureAttente')}<br/>
                      {/* ⚠️ Cette phrase parlait d'une « feuille Google » : le
                          pipeline Apps Script est mort (404, mesuré). Il aurait
                          attendu des factures qui ne pouvaient pas arriver. Ce
                          qui remplit vraiment cet écran, ce sont les reçus
                          Vinted reçus par email, et sa propre saisie. */}
                      
                      {/* (14 nov., Studio) « + Nouvelle facture » était écrit deux fois sur l'écran : le geste
                          reste UNE fois, le plein de l'écran (en tête, `data-fac-principal` au téléphone). */}
                    </>
                  : <>{tr('compta.aucuneFactureComptabilisee')}<br/>
                      <span style={{fontSize:12}}>{tr('compta.factureArriveIci')}</span>
                    </>}

        </div> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:700}}>
          <thead>
            <tr style={{background:C.surface,borderBottom:`1px solid ${C.border}`}}>
              <th style={{padding:'10px 8px',textAlign:'left',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('compta.article')}</th>
              <th style={{padding:'10px 8px',textAlign:'left',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('compta.facture')}</th>
              <th style={{padding:'10px 8px',textAlign:'left',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('compta.dateVente')}</th>
              <th style={{padding:'10px 8px',textAlign:'left',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('compta.designation')}</th>
              <th style={{padding:'10px 8px',textAlign:'right',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('partout.part.prix')}</th>
              <th style={{padding:'10px 8px',textAlign:'left',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('ventes.acheteur')}</th>
              <th style={{padding:'10px 8px',textAlign:'right',color:C.muted,fontWeight:400,fontSize:11,letterSpacing:0.5,textTransform:'none'}}>{tr('ventes.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {/* ⚠️ UN ÉCRAN VIDE DOIT DIRE QUOI FAIRE (§7 : il n'est pas
                développeur — « Aucune facture en attente » ne se rattrape
                nulle part). D'où l'origine des lignes, et la porte : le même
                « Récupérer Vinted » que le haut de l'écran, à l'endroit où il
                constate le vide. */}
            {list.map(inv=>{
              const isAccounted=accountedSet.has(String(inv.productId).trim());
              return (
                <tr key={inv.id} style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:'8px',color:C.text,fontWeight:600,fontFamily:'monospace',fontSize:15}}>#{inv.productId||'?'}</td>
                  <td style={{padding:'8px',color:C.accentTexte,fontWeight:400,fontFamily:'monospace',fontSize:11}}>{inv.number||'—'}{(entreprises&&entreprises.length>1)&&(()=>{const e=entForInvoice(inv,entreprises,activeEnt,invoiceSettings);return e&&e.companyName?<div style={{marginTop:2,fontFamily:'inherit',fontSize:11,color:C.muted,fontWeight:600,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:110}}>🏢 {e.companyName}</div>:null;})()}</td>
                  <td style={{padding:'8px',color:C.text,fontFamily:'monospace',fontSize:11}}>{fmtDate(inv.saleDate)}</td>
                  <td style={{padding:'8px',color:C.text}}>{String(inv.itemName||'—').replace(/\bimages?\s*:\s*/gi,'').replace(/\bimages?\b/gi,'').replace(/\s+/g,' ').trim()||'—'}</td>
                  <td style={{padding:'8px',textAlign:'right',color:C.accentTexte,fontWeight:400}}>{fmt(valeurSue(inv.sellPrice))}</td>
                  <td style={{padding:'8px',color:C.muted,fontSize:11}}>{inv.buyerName||'—'}</td>
                  <td style={{padding:'8px',textAlign:'right',whiteSpace:'nowrap'}}>
                    <Btn small onClick={()=>generatePDF(inv,entForInvoice(inv,entreprises,activeEnt,invoiceSettings))} color={C.blue} style={{marginRight:4}} aria-label={tr('compta.imprimerFacture')} title={tr('compta.imprimerFacture')}><Icon name="printer" size={15}/></Btn>
                    <Btn small onClick={()=>generateFacturXPdf(inv,entForInvoice(inv,entreprises,activeEnt,invoiceSettings))} color={C.muted} style={{marginRight:4}} title={tr('compta.factureElectroniqueFactur')}>🧾</Btn>
                    <Btn small onClick={()=>deleteInvoice(inv.id)} color={C.danger}>🗑</Btn>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>}
      </Card>
      
      {/* Pagination */}
      {!showAll&&totalPages>1&&<div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,fontSize:12,padding:'4px 0',flexWrap:'wrap'}}>
        <Btn small onClick={()=>setPage(p=>Math.max(0,(p===null?0:p)-1))} color={C.border} style={{opacity:currentPage===0?0.4:1}}>{tr('compta.precedent')}</Btn>
        <span style={{color:C.muted,minWidth:120,textAlign:'center'}}>
          {tr('compta.page')} <b style={{color:C.text}}>{currentPage+1}</b> / {totalPages} <span style={{color:C.muted,fontSize:11}}>{trj('compta.resultats', { fullListN: fullList.length })}</span>
        </span>
        <Btn small onClick={()=>setPage(p=>Math.min(totalPages-1,(p===null?0:p)+1))} color={C.border} style={{opacity:currentPage>=totalPages-1?0.4:1}}>{tr('compta.suivant')}</Btn>
        <Btn small onClick={()=>setShowAll(true)} color={C.border} style={{marginLeft:8}}>{tr('compta.voirTout')}</Btn>
      </div>}
      {showAll&&<div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,fontSize:12,padding:'4px 0'}}>
        <span style={{color:C.muted}}>{trj('compta.affichageCompletFactures', { fullListN: fullList.length })}</span>
        <Btn small onClick={()=>setShowAll(false)} color={C.border}>{tr('compta.revenirPagination')}</Btn>
      </div>}
      
  </>);
  // (17 nov., nouveau design · phase 2, revue du coordinateur) FACTURES ALLUMÉ : la tête du design (« Argent » + le plein
  // « Nouvelle facture » sur la ligne du titre, la cloche à droite), la ligne comptes et le segmenté d'Argent, puis UNE
  // recherche (+ « ⋯ » : relire, Excel, ma facture, réglages — les mêmes gestes, la même feuille), UN segmenté
  // En attente · Comptabilisées, la liste (le même tableau) ou un état vide dessiné ; les cartes d'hier dessous.
  // (20 nov., lot argent-natif) Au téléphone, « Argent » est le grand titre de la coque : l'écran ne le redit pas.
  const pleinFacture = <BoutonV2 role="principal" compact icone={<Icon name="plus" size={20}/>} titre={tr('compta.nouvelleFacture')} attrs={{ 'data-v2-principal': 'facture', 'data-fac-principal': '' }} onClick={()=>setShowForm(true)}>{tr('v2.fac.nouvelle')}</BoutonV2>;
  const facAucune = !search.trim() && !(counters.attente > 0) && !(counters.comptabilisees > 0);
  const corpsFac = (<>
      <div className="v2-fac-outils" data-v2-fac-outils="" data-fac-aucune={facAucune ? '1' : undefined}>
        <div className="v2-fac-champ" hidden={facAucune}><ChampRecherche valeur={searchInput} onChange={(v)=>{ setSearchInput(v); setSearch(v); setPage(null); }} placeholder={tr('v2.fac.chercher')} label={tr('v2.fac.chercher')} data-v2-fac-recherche=""/></div>
        {ordiFac ? null : <SiVentePro deps={DEPS_FACTURE} oui={pleinFacture}/>}
        <BoutonIconeV2 icone={<Icon name="more" size={22}/>} label={tr('compta.autresActionsFactures')} onClick={()=>setMenuFac(true)} attrs={{ 'data-fac-plus': '', 'aria-haspopup': 'dialog', 'aria-expanded': menuFac }}/>
      </div>
      {menuFac && <SheetShell onClose={()=>setMenuFac(false)} maxWidth={420} titre={tr('compta.factures')} data-fac-menu="">
        <div className="vrm-fiche-menu" onClickCapture={(ev)=>{ const b = ev.target && ev.target.closest && ev.target.closest('button'); if (b) setTimeout(()=>setMenuFac(false), 0); }}>
          {/* (19 déc., sans-doublons) « Nouvelle facture » ici SEULEMENT quand l'écran n'en porte aucune : le plein du titre
              (une vente Pro) ou « Créer une facture » de l'état vide la disent déjà — pas deux fois. */}
          <SiVentePro deps={DEPS_FACTURE} oui={null} non={list.length === 0 && !search.trim() && zone === 'attente' ? null
            : <button type="button" data-fac-menu-geste="nouvelle" onClick={()=>setShowForm(true)}><Icon name="plus" size={16}/>{tr('compta.nouvelleFacture')}</button>}/>
          <button type="button" data-fac-menu-geste="relire" disabled={fetching} onClick={relireFacturesClic}><Icon name="sync" size={16}/>{fetching?tr('reglages.langue.chargement'):tr('compta.relireFactures')}</button>
          <button type="button" data-fac-menu-geste="excel" onClick={exportExcel}><Icon name="save" size={16}/>{tr('compta.exporterExcel')}</button>
          <button type="button" data-fac-menu-geste="fiche" onClick={()=>setShowPro(v=>!v)}><Icon name="receipt" size={16}/>{tr('compta.maFacture')}</button>
          <button type="button" data-fac-menu-geste="reglages" onClick={()=>setShowSettings(true)}><Icon name="gear" size={16}/>{tr('compta.reglagesFactures')}</button>
        </div>
      </SheetShell>}
      {/* (30 nov., lot facture-acheteur-pro-bouton — Julien : « c'est atroce, on dirait une liste de courses ») Ce qui demande un
          geste d'abord : « À envoyer » (les factures Pro) en tête, avant la liste des reçus et son état vide (une ligne). */}
      {showPro && <FicheFacturation deps={DEPS_FACTURE}/>}
      <FacturesAEnvoyer deps={DEPS_FACTURE}/>
      {facAucune ? null : <SegmentV2 label={tr('compta.factures')} value={zone} onChange={(z)=>{ setZone(z); setPage(null); }} attrs={{ 'data-fac-zones': '' }}
        options={[{ v: 'attente', l: tr('compta.attente'), n: counters.attente }, { v: 'comptabilisees', l: tr('compta.comptabilisees'), n: counters.comptabilisees }]}/>}
      {search.trim() ? <p className="v2-ar-reste" style={{margin:0}}>{trj('compta.resultatsDansToutes', { n: fullList.length, search: search })}</p> : null}
      {/* (1er déc., lot argent-simple) « En attente » vide, sans recherche : un état vide beau, UNE phrase, UN geste (secondaire
          s'il n'y a aucune vente Pro — le plein reste au titre quand il y en a une). */}
      {list.length === 0 && !search.trim() && zone === 'attente'
        ? <SiVentePro deps={DEPS_FACTURE}
            passu={<div className="v2-fac-vide v2-fac-vide-beau ars-fac-heros" data-factures-passu=""><b className="ars-fac-heros-titre">{tr('v4a.fac.pasLuesTitre')}</b>
              <Bouton variante="secondaire" icone="sync" disabled={fetching} onClick={relireFacturesClic} data-fac-passu-geste="">{tr('beau.reessayer')}</Bouton></div>}
            oui={facAucune ? null : <div className="v2-fac-vide" data-factures-vide={zone}><span className="v2-fac-vide-ic" aria-hidden="true"><Icon name="receipt" size={24}/></span><b>{tr('compta.aucuneFactureAttente')}</b></div>}
            non={<div className="v2-fac-vide v2-fac-vide-beau ars-fac-heros" data-factures-vide={zone} data-fac-vide-beau="">
              {/* (2 déc., lot argent-v2 — « je ne veux plus de texte ») l'état principal : une grande icône, trois mots, UN geste ; la phrase sous « Pourquoi ? ». */}
              <span className="ars-fac-heros-ic is-fait" aria-hidden="true"><Icon name="check" size={32}/></span>
              <b className="ars-fac-heros-titre">{tr('ars.fac.vide')}</b>
              <Bouton variante="secondaire" icone="plus" onClick={()=>setShowForm(true)} data-fac-vide-geste="">{tr('ars.fac.creer')}</Bouton>
              <Pourquoi>{tr('ars.fac.videDetail')}</Pourquoi></div>}/>
      : list.length === 0
        ? <div className="v2-fac-vide" data-factures-vide={zone}><span className="v2-fac-vide-ic" aria-hidden="true"><Icon name="receipt" size={24}/></span>
            <b>{search.trim() ? <>{tr('compta.aucuneFactureTrouvee')} {search} ».</> : zone === 'attente' ? tr('compta.aucuneFactureAttente') : tr('compta.aucuneFactureComptabilisee')}</b>
            {!search.trim() && zone !== 'attente' ? <span>{tr('compta.factureArriveIci')}</span> : null}</div>
        : tableauFactures}
      <ListeFacturesPro deps={DEPS_FACTURE}/>
      <SeuilTvaFactures deps={DEPS_FACTURE}/>
      <TvaMargeCarte deps={DEPS_FACTURE}/>
  </>);
  if (designV2 && argentNav && telFac) return (
    <div data-espace="argent" data-argent-factures="" className="v2-fac n-arg-v4page" data-fac-v4="">
      <React.Suspense fallback={<FacturesV4 F={{ lignes: undefined }} montant={fmt}/>}>
        <FacturesV4Hote deps={DEPS_FACTURE} montant={fmt} F={{ fx: fxEmises, ouvrirFx: () => { try { window.dispatchEvent(new Event('vrm:fac-v4-electronique')); } catch (_) {} }, abonnement: ouvrirAbonnement, maFacture: () => setFicheV4(true),
          autres: [{ cle: 'recues', icone: 'doc', titre: tr('v4a.fac.recues'), valeur: (counters.attente || 0) + (counters.comptabilisees || 0) || null, onClick: () => setRecuesV4(true) },
            { cle: 'electronique', icone: 'doc', titre: tr('v4a.fac.electronique'), onClick: () => { try { window.dispatchEvent(new Event('vrm:fac-v4-electronique')); } catch (_) {} } }] }}/>
      </React.Suspense>
      {/* (1er janv. 2027) En régime de la marge seulement (sinon elle ne rend rien) : au téléphone, la carte n'était plus sur aucun écran. */}
      <TvaMargeCarte deps={DEPS_FACTURE}/>
      <ResumeRecusFactures lireAchats={lireAchatsResumeRecus}/>{/* (15 déc., mentor) en fin de page : rien dessous ne bouge quand il arrive ou part */}
      <NFeuille ouverte={recuesV4} onFermer={() => setRecuesV4(false)} titre={tr('v4a.fac.recues')} detente="pleine" attrs={{ 'data-fac-v4-recues-feuille': '' }}>{corpsFac}</NFeuille>
      <NFeuille ouverte={ficheV4} onFermer={() => setFicheV4(false)} titre={tr('compta.maFacture')} detente="pleine" attrs={{ 'data-fac-v4-fiche-feuille': '' }}><FicheFacturation deps={DEPS_FACTURE}/></NFeuille>
      {showForm&&<InvoiceForm onClose={()=>setShowForm(false)} onSave={addInvoice} nextNumber={nextInvoiceNumber} catalog={catalog}/>}
      {showSettings&&<InvoiceSettings settings={invoiceSettings} setSettings={(s)=>{setInvoiceSettings(s);save('vinted_invoice_settings',s);}} entreprises={entreprises} setEntreprises={setEntreprises} activeEnt={activeEnt} setActiveEnt={setActiveEnt} onClose={()=>setShowSettings(false)}/>}
    </div>
  );
  if (designV2 && argentNav) return (
    <div data-espace="argent" data-argent-factures="" className="v2-fac" style={{padding:ordiFac?'6px 0 0':16}}>
      {/* (15 déc., revue parfaite C) À l'ordinateur, « Argent » et ses onglets restent à LEUR place en passant de « Mois » à
          « Factures » (avant : +16 px à droite et +10 px en bas, le titre sautait ; les cartes du dessous restaient, elles, au bord). Les 6 px du haut
          sont l'air de la tête de « Mois » (ScreenHead) : banc revue-parfaite-c C8. */}
      <header className="v2-tete-tache v2-tete-argent" data-v2-factures-tete="">
        {/* (1er déc., lot argent-simple) Le plein « Nouvelle facture » seulement s'il y a une vente Pro (`SiVentePro`) ; sinon le
            geste vit dans l'état vide et dans « ⋯ ». */}
        {ordiFac ? <div className="v2-titre-ligne"><h1>{L.argent}</h1>
          <SiVentePro deps={DEPS_FACTURE} oui={pleinFacture}/></div> : null}
        {argentNav}
      </header>
      {/* (2 déc., lot argent-v2) Aucune facture du tout : ni recherche ni onglets (rien à chercher, « 0 · 0 ») ; « ⋯ » reste. */}
      {corpsFac}
      <ResumeRecusFactures lireAchats={lireAchatsResumeRecus}/>
      {showForm&&<InvoiceForm onClose={()=>setShowForm(false)} onSave={addInvoice} nextNumber={nextInvoiceNumber} catalog={catalog}/>}
      {showSettings&&<InvoiceSettings settings={invoiceSettings} setSettings={(s)=>{setInvoiceSettings(s);save('vinted_invoice_settings',s);}} entreprises={entreprises} setEntreprises={setEntreprises} activeEnt={activeEnt} setActiveEnt={setActiveEnt} onClose={()=>setShowSettings(false)}/>}
    </div>
  );
  return (
    <div data-espace="argent" data-argent-factures="" style={{padding:16,display:'flex',flexDirection:'column',gap:14}}>
      {/* ⚠️ LES BOUTONS PASSENT DANS LE `right` DE `ScreenHead`. Posés à côté
          dans une rangée à part, ils sortaient de la zone protégée et
          glissaient SOUS l'île d'actions flottante : « ⚙ Réglages » était
          invisible (vu en capture). Le slot `right` existe pour ça. */}
      <div>
        <ScreenHead icon={argentNav?"euro":"receipt"} title={argentNav?L.argent:tr('compta.factures')} desc={tr('ta17.facturesDesc')}
          right={<>
          {/* (11 nov., décision C4 — Julien : « tranche ») Au téléphone, les cinq boutons tassaient la
              ligne du titre : le geste principal reste visible, les quatre autres passent dans « … »
              (une feuille en portail, des lignes de 44 px). Sur ordinateur, rien ne change. */}
          <div className="vrm-fac-actions" data-fac-actions="large" style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
          <Btn small primaire onClick={()=>setShowForm(true)}>{tr('compta.nouvelleFacture')}</Btn>
          {/* ⚠️ « Récupérer Vinted » appelait l'Apps Script mort : le bouton ne
              pouvait QUE échouer. Il relit maintenant les reçus arrivés par
              email — la source qui remplit vraiment cet écran. */}
          <Btn small outline color={C.muted} disabled={fetching} onClick={relireFacturesClic} style={{display:'inline-flex',alignItems:'center',gap:5}}>
            <Icon name="sync" size={13}/>{fetching?tr('reglages.langue.chargement'):tr('compta.relireFactures')}
          </Btn>
          <Btn small outline color={C.muted} onClick={exportExcel} style={{display:'inline-flex',alignItems:'center',gap:5}}><Icon name="save" size={13}/>{tr('compta.exporterExcel')}</Btn>
          <Btn small outline color={C.muted} onClick={()=>setShowPro(v=>!v)} aria-expanded={showPro} style={{display:'inline-flex',alignItems:'center',gap:5}}><Icon name="receipt" size={13}/>{tr('compta.maFacture')}</Btn>
          <Btn small outline color={C.muted} onClick={()=>setShowSettings(true)} style={{display:'inline-flex',alignItems:'center',gap:5}}><Icon name="gear" size={13}/>{tr('compta.reglagesFactures')}</Btn>
          </div>
          <div className="vrm-fac-actions-tel" data-fac-actions="tel">
            <Btn small primaire onClick={()=>setShowForm(true)} data-fac-principal="">{tr('compta.nouvelleFacture')}</Btn>
            <button type="button" className="vrm-icon-control vrm-fac-plus" data-fac-plus="" aria-haspopup="dialog" aria-expanded={menuFac} aria-label={tr('compta.autresActionsFactures')} onClick={()=>setMenuFac(true)}><Icon name="more" size={20}/></button>
          </div>
        </>}/>
        {menuFac && <SheetShell onClose={()=>setMenuFac(false)} maxWidth={420} titre={tr('compta.factures')} data-fac-menu="">
          <div className="vrm-fiche-menu" onClickCapture={(ev)=>{ const b = ev.target && ev.target.closest && ev.target.closest('button'); if (b) setTimeout(()=>setMenuFac(false), 0); }}>
            <button type="button" data-fac-menu-geste="relire" disabled={fetching} onClick={relireFacturesClic}><Icon name="sync" size={16}/>{fetching?tr('reglages.langue.chargement'):tr('compta.relireFactures')}</button>
            <button type="button" data-fac-menu-geste="excel" onClick={exportExcel}><Icon name="save" size={16}/>{tr('compta.exporterExcel')}</button>
            <button type="button" data-fac-menu-geste="fiche" onClick={()=>setShowPro(v=>!v)}><Icon name="receipt" size={16}/>{tr('compta.maFacture')}</button>
            <button type="button" data-fac-menu-geste="reglages" onClick={()=>setShowSettings(true)}><Icon name="gear" size={16}/>{tr('compta.reglagesFactures')}</button>
          </div>
        </SheetShell>}
        {/* (10 nov., Argent) Les segments SOUS la ligne du titre, pas dedans : cinq actions y
            tassaient la piste (« Statistiqu… », vu en capture à 1512 px). */}
        {argentNav}
      </div>
      <SeuilTvaFactures deps={DEPS_FACTURE}/>
      <TvaMargeCarte deps={DEPS_FACTURE}/>
      {showPro && <FicheFacturation deps={DEPS_FACTURE}/>}
      <FacturesAEnvoyer deps={DEPS_FACTURE}/>
      <ListeFacturesPro deps={DEPS_FACTURE}/>

      {/* Barre de recherche : par n° de paire ou date de vente (cherche dans toutes les zones) */}
      <div style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap'}}>
        <input
          value={searchInput}
          onChange={e=>setSearchInput(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter')triggerSearch();}}
          placeholder={tr('compta.articleDateVente')}
          style={{flex:1,minWidth:200,padding:'9px 12px',background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,
            color:C.text,fontSize:13,fontFamily:'inherit',outline:'none'}}
        />
        <Btn small onClick={triggerSearch} color={C.accent} disabled={!searchInput.trim()&&!search} title={!searchInput.trim()&&!search?tr('compta.tapeAbordDate'):undefined} style={{flexShrink:0,whiteSpace:'nowrap'}}>{tr('compta.chercher')}</Btn>
        {search&&<Btn small onClick={clearSearch} color={C.border}>{tr('compta.effacer')}</Btn>}
      </div>
      {search&&<div style={{fontSize:12,color:C.muted}}>{trj('compta.resultatsDansToutes', { n: fullList.length, search: search })}</div>}
      
      {/* Sous-onglets zones — (14 nov., Studio) un segmenté (creusé, le choisi posé + diode), plus un soulignement bleu. */}
      <div className="vrm-seg" role="group" aria-label={tr('compta.factures')} data-fac-zones="" style={{display:'inline-flex',alignSelf:'flex-start',maxWidth:'100%',gap:0,borderBottom:`1px solid ${C.border}`,overflowX:'auto',opacity:search?0.4:1,pointerEvents:search?'none':'auto'}}>
        {[
          {id:'attente',icon:'clock',label:tr('compta.attente'),count:counters.attente},
          {id:'comptabilisees',icon:'check',label:tr('compta.comptabilisees'),count:counters.comptabilisees},
        ].map(z=>(
          <button key={z.id} type="button" className="vrm-seg-btn" aria-pressed={zone===z.id} onClick={()=>{setZone(z.id);setPage(null);}}
            style={{background:'transparent',border:'none',borderBottom:zone===z.id?`3px solid ${C.accent}`:'3px solid transparent',
              color:zone===z.id?C.accentTexte:C.muted,padding:'8px 14px',cursor:'pointer',fontSize:13,fontWeight:400,fontFamily:'inherit',whiteSpace:'nowrap'}}>
            <span style={{display:'inline-flex',alignItems:'center',gap:5}}><Icon name={z.icon} size={13}/>{z.label} ({z.count})</span>
          </button>
        ))}
      </div>
      {/* (Une seule barre de recherche, au-dessus des onglets — la deuxième,
          identique, faisait doublon.) */}
      {search.trim()&&<div style={{fontSize:11,color:C.muted,marginTop:6}}>{tr('compta.rechercheActiveDans')}</div>}
      
      {tableauFactures}
      <ResumeRecusFactures lireAchats={lireAchatsResumeRecus}/>{/* (15 déc., mentor) Argent → Factures : en fin de page */}

      {/* Modale création facture */}
      {showForm&&<InvoiceForm onClose={()=>setShowForm(false)} onSave={addInvoice} nextNumber={nextInvoiceNumber} catalog={catalog}/>}
      
      {/* Modale réglages */}
      {showSettings&&<InvoiceSettings settings={invoiceSettings} setSettings={(s)=>{setInvoiceSettings(s);save('vinted_invoice_settings',s);}} entreprises={entreprises} setEntreprises={setEntreprises} activeEnt={activeEnt} setActiveEnt={setActiveEnt} onClose={()=>setShowSettings(false)}/>}
    </div>
  );
}

// Formulaire de création d'une facture
function InvoiceForm({onClose,onSave,nextNumber,catalog}) {
  const refModale = useModaleAccessible(onClose);   // (28 nov., audit a11y O1) role=dialog, focus dedans, Tab piégé, Échap
  const [data,setData]=useState({
    // (4 déc., audit-site-3) La date du jour au format du champ date (AAAA-MM-JJ, heure locale) : « 04/12/2026 » (tod) laissait
    // le champ VIDE à l'écran et rangeait une date que le tri des factures (localeCompare) classait mal. Banc facture-numero.
    productId:'',itemName:'',sellPrice:'',saleDate:(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;})(),
    buyerName:'',buyerEmail:'',buyerAddress:'',
    vintedNumber:'',source:'manual',
  });
  const [err,setErr]=useState('');
  
  const submit=()=>{
    setErr('');
    if(!data.productId.trim()){setErr(tr('compta.numeroArticleObligatoire'));return;}
    const prixLu=/^\d+(?:[.,]\d{1,2})?$/.test(String(data.sellPrice||'').trim())?Number(String(data.sellPrice).trim().replace(',','.')):NaN;
    if(!(prixLu>0)){setErr(tr('compta.prixVenteInvalide'));return;}
    if(!data.itemName.trim()){setErr(tr('compta.designationObligatoire'));return;}
    onSave({...data,sellPrice:prixLu.toFixed(2)});
  };
  
  // (29 déc., revue argent-declarer) Par un PORTAIL, au-dessus des feuilles (19000) : ouverte depuis « Factures reçues » (une NFeuille),
  // elle restait dessous (zIndex 999, §7 « les feuilles et confirmations passent par un portail »).
  return createPortal((
    <div ref={refModale} role="dialog" aria-modal="true" aria-label={tr('compta.nouvelleFacture2')} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',zIndex:Z_REGISTRES,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}
      onClick={onClose}>
      <FermeAuRetour fermer={onClose}/>
      <div onClick={e=>e.stopPropagation()} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,maxWidth:480,width:'100%',maxHeight:'90vh',overflowY:'auto'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <h3 style={{margin:0,color:C.accentTexte}}>{tr('compta.nouvelleFacture2')}</h3>
          <button type="button" onClick={onClose} aria-label={tr('bd.fermer')} style={{background:'none',border:'none',color:C.muted,fontSize:20,cursor:'pointer',padding:0,minWidth:44,minHeight:44}}>×</button>
        </div>
        <div style={{fontSize:11,color:C.muted,marginBottom:14}}>{tr('compta.numeroAuto')} <b style={{color:C.accentTexte}}>{nextNumber}</b></div>
        
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Field label={tr('compta.articleEtiquetage')}>
            {/* (4 déc., audit-site-3) Un N° peut porter des lettres (« B125 », l'archive du 11 oct., §5) : un champ texte, jamais
                `type="number"` (il refusait « B125 » et le robot y voyait un montant qui perd sa virgule). Banc facture-numero. */}
            <Input type="text" inputMode="text" autoComplete="off" spellCheck={false} data-facture-numero="" value={data.productId} onChange={e=>{
              const id=e.target.value;
              const p=catalog.find(p=>p.id===id);
              setData(d=>({...d,productId:id, itemName:p?(d.itemName||''):d.itemName}));
            }} placeholder={tr('compta.ex1280')}/>
          </Field>
          <Field label={tr('compta.designation2')}>
            <Input value={data.itemName} onChange={e=>setData(d=>({...d,itemName:e.target.value}))} placeholder={vendActuel()==='sneakers' ? tr('compta.exAdidasSpezial') : exemplesActuels().achat}/>
          </Field>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
            <Field label={tr('compta.prixVente')}>
              {/* (4 déc., audit-site-3) Un montant français s'écrit « 12,50 » : champ texte décimal (le `type="number"` avalait la
                  virgule ⇒ 1250 €). Ramené au point à l'enregistrement. Banc facture-numero. */}
              <Input type="text" inputMode="decimal" autoComplete="off" data-facture-prix="" value={data.sellPrice} onChange={e=>setData(d=>({...d,sellPrice:e.target.value.replace(/[^0-9.,]/g,'')}))} placeholder="38,00"/>
            </Field>
            <Field label={tr('compta.dateVente')}>
              <Input type="date" value={data.saleDate} onChange={e=>setData(d=>({...d,saleDate:e.target.value}))}/>
            </Field>
          </div>

          <div style={{borderTop:`1px solid ${C.border}`,paddingTop:10,marginTop:4}}>
            <div style={{fontSize:11,color:C.muted,textTransform:'none',letterSpacing:'normal',marginBottom:8,fontWeight:400}}>{tr('ventes.acheteur')}</div>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <Field label={tr('compta.nomComplet')}><Input value={data.buyerName} onChange={e=>setData(d=>({...d,buyerName:e.target.value}))} placeholder={tr('compta.prenomNom')}/></Field>
              <Field label={tr('auth.champ.emailPlaceholder')}><Input type="email" value={data.buyerEmail} onChange={e=>setData(d=>({...d,buyerEmail:e.target.value}))} placeholder={tr('compta.prenomNomExemple')}/></Field>
              <Field label={tr('compta.adresseComplete')}><Input value={data.buyerAddress} onChange={e=>setData(d=>({...d,buyerAddress:e.target.value}))} placeholder={tr('compta.rueCodePostal')}/></Field>
            </div>
          </div>

          <Field label={tr('compta.transactionVinted')}>
            <Input value={data.vintedNumber} onChange={e=>setData(d=>({...d,vintedNumber:e.target.value}))} placeholder="19921523337"/>
          </Field>

          {err&&<div style={{color:C.danger,fontSize:12}}>⚠ {err}</div>}

          <div style={{display:'flex',gap:8,marginTop:6}}>
            <Btn primaire onClick={submit} style={{flex:1}}>{tr('compta.creerFacture')}</Btn>
            <Bouton variante="discret" onClick={onClose}>{tr('achats.annuler')}</Bouton>
          </div>
        </div>
      </div>
    </div>
  ), document.body);
}

// Réglages personnalisables
// Réglages factures — gère PLUSIEURS micro-entreprises. Rétro-compatible : si une
// seule entité, c'est exactement comme avant. `setSettings` continue de refléter
// l'entité ACTIVE dans `vinted_invoice_settings` (pour tout code hérité qui le lit).
function InvoiceSettings({settings,setSettings,entreprises,setEntreprises,activeEnt,setActiveEnt,onClose}) {
  const refModale = useModaleAccessible(onClose);   // (28 nov., audit a11y O1) role=dialog, focus dedans, Tab piégé, Échap
  const list = (Array.isArray(entreprises)&&entreprises.length) ? entreprises : [{id:'ent_1',...settings}];
  const [sel,setSel]=useState(()=>{ const a=list.find(e=>e.id===activeEnt); return (a&&a.id)||list[0].id; });
  const cur = list.find(e=>e.id===sel)||list[0];
  const [data,setData]=useState(cur);
  // Quand on change d'entité sélectionnée, charge ses champs dans le formulaire.
  const pick=(id)=>{ setSel(id); const e=list.find(x=>x.id===id); if(e) setData(e); };
  const mirror=(entList,activeId)=>{ const act=entList.find(e=>e.id===activeId)||entList[0]; if(act) setSettings({companyName:act.companyName||'',companyType:act.companyType||'',companyAddress:act.companyAddress||'',siret:act.siret||'',footer:act.footer||''}); };
  const persist=(entList,activeId)=>{ setEntreprises(entList); if(activeId!==undefined){ setActiveEnt(activeId); } mirror(entList, activeId!==undefined?activeId:activeEnt); };
  const saveCur=()=>{ const next=list.map(e=>e.id===sel?{...e,...data,id:sel}:e); persist(next); onClose(); };
  const addEnt=()=>{ const id='ent_'+Date.now(); const blank={id,companyName:'',companyType:'Entrepreneur individuel',companyAddress:'',siret:'',tvaMention:'TVA non applicable, art. 293 B du CGI',footer:'Merci pour votre achat !'}; const next=[...list,blank]; setEntreprises(next); setSel(id); setData(blank); };
  const delEnt=()=>{ if(list.length<=1) return; const next=list.filter(e=>e.id!==sel); const newActive=(activeEnt===sel)?next[0].id:activeEnt; persist(next,newActive); const nsel=next[0].id; setSel(nsel); setData(next[0]); };
  const makeActive=()=>{ const next=list.map(e=>e.id===sel?{...e,...data,id:sel}:e); persist(next,sel); };
  // (29 déc., revue argent-declarer) Par un PORTAIL, au-dessus des feuilles (19000) : ouverte depuis « Factures reçues » (une NFeuille),
  // elle restait dessous (zIndex 999, §7 « les feuilles et confirmations passent par un portail »).
  return createPortal((
    <div ref={refModale} role="dialog" aria-modal="true" aria-label={tr('compta.reglagesFactures2')} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',zIndex:Z_REGISTRES,display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={onClose}>
      <FermeAuRetour fermer={onClose}/>
      <div onClick={e=>e.stopPropagation()} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,maxWidth:480,width:'100%',maxHeight:'90vh',overflowY:'auto'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <h3 style={{margin:0,color:C.accentTexte}}>{tr('compta.reglagesFactures2')}</h3>
          <button type="button" onClick={onClose} aria-label={tr('bd.fermer')} style={{background:'none',border:'none',color:C.muted,fontSize:20,cursor:'pointer',padding:0,minWidth:44,minHeight:44}}>×</button>
        </div>
        {/* Sélecteur de micro-entreprise */}
        <div style={{marginBottom:12}}>
          <div style={{fontSize:11,color:C.muted,fontWeight:600,marginBottom:5}}>{tr('compta.mesMicroEntreprises')}</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
            {list.map(e=>(
              <button key={e.id} type="button" onClick={()=>pick(e.id)}
                style={{border:`1px solid ${e.id===sel?C.accent:C.border}`,background:e.id===sel?`${C.accent}18`:'transparent',color:e.id===sel?C.accent:C.text,borderRadius:12,padding:'5px 11px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>
                {e.id===activeEnt?'⭐ ':''}{e.companyName||tr('compta.sansNom')}
              </button>
            ))}
            <button type="button" onClick={addEnt} style={{border:`1px dashed ${C.border}`,background:'transparent',color:C.muted,borderRadius:12,padding:'5px 11px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>{tr('journee.ajouter')}</button>
          </div>
          <div className="vrm-aide" style={{fontSize:11,color:C.muted,marginTop:5}}>{tr('compta.entiteUtiliseeNouvelles')}</div>
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Field label={tr('compta.nomEntreprise')}><Input value={data.companyName||''} onChange={e=>setData(d=>({...d,companyName:e.target.value}))}/></Field>
          <Field label={tr('compta.formeJuridique')}><Input value={data.companyType||''} onChange={e=>setData(d=>({...d,companyType:e.target.value}))}/></Field>
          <Field label={tr('compta.adresse')}><Input value={data.companyAddress||''} onChange={e=>setData(d=>({...d,companyAddress:e.target.value}))}/></Field>
          <Field label="SIRET"><Input value={data.siret||''} onChange={e=>setData(d=>({...d,siret:e.target.value}))}/></Field>
          <Field label={tr('compta.mentionTvaBas')}><Input value={data.tvaMention!=null?data.tvaMention:'TVA non applicable, art. 293 B du CGI'} onChange={e=>setData(d=>({...d,tvaMention:e.target.value}))}/></Field>
          <Field label={tr('compta.messageBasPage')}><Input value={data.footer||''} onChange={e=>setData(d=>({...d,footer:e.target.value}))}/></Field>
          {sel!==activeEnt&&<Btn onClick={makeActive} color={C.blue} style={{fontSize:12}}>{tr('compta.utiliserNouvellesFactures')}</Btn>}
          <div style={{display:'flex',gap:8,marginTop:6}}>
            <Btn primaire onClick={saveCur} style={{flex:1}}>{tr('lbcplus.remise.enregistrer')}</Btn>
            {list.length>1&&<Btn onClick={delEnt} color={C.red||'#c0392b'}>{tr('compta.supprimer2')}</Btn>}
            <Bouton variante="discret" onClick={onClose}>{tr('achats.annuler')}</Bouton>
          </div>
        </div>
      </div>
    </div>
  ), document.body);
}

// Helper pour les champs du formulaire
function Field({label,children}) {
  return <label className="vrm-field" style={{display:'flex',flexDirection:'column',gap:4}}>
    <span style={{fontSize:11,color:C.muted,fontWeight:600}}>{label}</span>
    {children}
  </label>;
}
// ⟦← App.jsx #21⟧

// Génération du PDF (HTML imprimable qui s'ouvre dans une nouvelle fenêtre)
// ⚠️⚠️ UN DOCUMENT IMPRIMABLE N'EXÉCUTE RIEN (sécurité, 5 octobre).
// `window.open('')` ouvre une fenêtre de MÊME ORIGINE que l'app : un script qui
// s'y glisse lit la session de Julien. Or une facture porte le nom, l'adresse et
// l'email de l'ACHETEUR — écrits par l'acheteur lui-même sur Vinted — et ils
// partaient tels quels dans le document (« <img src=x onerror=…> » suffisait).
// Mesuré dans Chromium : sans politique, le code injecté s'exécute ; avec cette
// politique écrite EN TÊTE du document, plus rien ne s'exécute, et l'app garde
// la main pour lancer l'impression (`w.print()` depuis cette page).
// Les valeurs sont AUSSI échappées (xmlEsc) : la politique couvre ce qui est
// déjà rangé en base (factures construites avant ce correctif).
const CSP_DOCUMENT = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob: https: http:; style-src 'unsafe-inline'; font-src data: https:">`;
// (13 nov.) `wDeja` : une fenêtre ouverte AU CLIC (avant une préparation asynchrone —
// sinon le navigateur bloque la fenêtre), remplie ensuite par la même règle.
function ouvrirDocumentImprimable(html, wDeja = null) {
  const w = wDeja || window.open('', '_blank'); if (!w) return null;
  const doc = String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '');
  const tete = /<head(\s[^>]*)?>/i;
  // Le journal des violations écoute ce document aussi (22 oct., revue).
  try { w.document.open(); } catch (_) {}
  try { ecouterFenetreCsp(w, 'facture'); } catch (_) {}
  w.document.write(tete.test(doc) ? doc.replace(tete, (m) => m + CSP_DOCUMENT) : CSP_DOCUMENT + doc);
  w.document.close();
  setTimeout(() => { try { w.focus(); w.print(); } catch (_) {} }, 400);
  return w;
}
// ⟦← App.jsx #22⟧
function generatePDF(inv,settings) {
  let _logo=logoFacture(settings);
  const html=`<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Facture ${xmlEsc(inv.number)}</title>
<style>
body{font-family:Arial,sans-serif;color:#222;max-width:800px;margin:30px auto;padding:30px;background:#fff;}
.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:30px;}
.logo{width:140px;height:140px;background:#000000;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-weight:800;text-align:center;padding:10px;box-sizing:border-box;}
.logo .top{font-size:15px;letter-spacing:2px;border:1.5px solid #fff;border-radius:6px;padding:2px 8px;}
.logo .shoe{font-size:50px;margin:8px 0;}
.logo .bot{font-size:11px;letter-spacing:3px;}
.title{text-align:right;}
.title h1{margin:0;font-size:34px;letter-spacing:1px;}
.title .num{color:#666;font-size:15px;margin-top:6px;}
.parties{display:flex;justify-content:space-between;margin-bottom:30px;}
.party{flex:1;}
.party-label{font-weight:700;font-size:13px;color:#666;margin-bottom:4px;}
.party-info{font-size:13px;line-height:1.5;}
.party-info b{font-size:15px;}
table{width:100%;border-collapse:collapse;margin-bottom:20px;}
th{background:#F2F2F7;text-align:left;padding:10px;font-size:13px;border-bottom:2px solid #ddd;}
th.right{text-align:right;}
td{padding:10px;font-size:13px;border-bottom:1px solid #eee;}
td.right{text-align:right;}
.totals{margin-left:auto;width:50%;}
.totals .row{display:flex;justify-content:space-between;padding:6px 0;font-size:13px;}
.totals .row b{font-weight:700;}
.totals .total{border-top:1px solid #ccc;margin-top:6px;padding-top:8px;font-size:15px;}
.acquittee{color:#27a85d;text-align:right;margin-top:14px;font-size:15px;font-weight:700;}
.remarques{margin-top:40px;padding-top:20px;border-top:1px solid #eee;}
.remarques .label{font-weight:700;font-size:13px;color:#666;margin-bottom:6px;}
.remarques p{margin:4px 0;font-size:13px;}
.footer{margin-top:50px;text-align:center;color:#999;font-size:11px;}
@media print{body{margin:0;}}
</style></head><body>
<div class="header">
  ${_logo?`<div class="logo">
    <img src="${xmlEsc(_logo)}" alt="${xmlEsc((settings&&settings.companyName)||'Logo')}" style="width:140px;height:auto;border-radius:12px;" />
  </div>`:`<div style="font-size:17px;font-weight:800;color:#222;max-width:300px">${xmlEsc((settings&&settings.companyName)||'')}</div>`}
  <div class="title">
    <h1>FACTURE</h1>
    <div class="num"># ${xmlEsc(inv.number)}</div>
    <div class="num">Date : ${fmtDate(inv.saleDate)}</div>
  </div>
</div>
<div class="parties">
  <div class="party">
    <div class="party-label">De :</div>
    <div class="party-info"><b>${xmlEsc(settings.companyName)}</b><br>${xmlEsc(settings.companyType)}<br>${xmlEsc(settings.companyAddress)}<br>SIRET : ${xmlEsc(settings.siret)}</div>
  </div>
  <div class="party" style="text-align:right">
    <div class="party-label">À :</div>
    <div class="party-info"><b>${xmlEsc(inv.buyerName||inv.buyerEmail||'Client')}</b>${inv.buyerAddress?'<br>'+xmlEsc(inv.buyerAddress):''}${inv.buyerEmail&&inv.buyerName?'<br>'+xmlEsc(inv.buyerEmail):''}</div>
  </div>
</div>
<table>
  <thead><tr><th>Objet</th><th class="right">Quantité</th><th class="right">Prix unitaire (HT)</th><th class="right">Montant (HT)</th></tr></thead>
  <tbody><tr><td>${xmlEsc(inv.itemName||'')}</td><td class="right">1</td><td class="right">${(+inv.sellPrice).toFixed(2)}\u00a0€</td><td class="right">${(+inv.sellPrice).toFixed(2)}\u00a0€</td></tr></tbody>
</table>
<div class="totals">
  <div class="row"><b>Sous-total :</b> <b>${(+inv.sellPrice).toFixed(2)}\u00a0€</b></div>
  <div class="row total"><b>Total :</b> <b>${(+inv.sellPrice).toFixed(2)}\u00a0€</b></div>
  <div class="row"><b>Montant payé :</b> <b>${(+inv.sellPrice).toFixed(2)}\u00a0€</b></div>
</div>
<div style="text-align:right;font-size:11px;color:#555;margin-top:6px;font-style:italic">${xmlEsc(settings.tvaMention||'TVA non applicable, art. 293 B du CGI')}</div>
<div class="acquittee">Facture acquittée</div>
<div class="remarques">
  <div class="label">Remarques :</div>
  ${inv.vintedNumber?`<p>Transaction Vinted n°${xmlEsc(inv.vintedNumber)}</p>`:''}
  <p>${xmlEsc(settings.footer||'Merci pour votre achat !')}</p>
</div>
<div class="footer">N° d'étiquetage : ${xmlEsc(inv.productId)}</div>
</body></html>`;
  ouvrirDocumentImprimable(html);
}
// ⟦← App.jsx #23⟧
async function generateFacturXPdf(inv, ent){
  try{
    const out = await buildFacturXBytes(inv, ent);
    const blob=new Blob([out],{type:'application/pdf'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url; a.download=`facture-${String(inv.number||'').replace(/[^\w-]/g,'_')||'facturx'}.pdf`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(e){ try{toast(tr('td.fx.impossible', { msg: e.message }));}catch(_){} }
}
// ⟦← App.jsx #24⟧
const COMPTA_CATS = ['Emballage', 'Fournitures', 'Abonnement', 'Frais plateforme', 'Transport', 'Matériel', 'Autre'];
// (3 nov.) Les catégories choisies par Julien (src/depensesTicket.js).
const DEPENSE_CATS = CATEGORIES_DEPENSE;
// Les abonnements les plus courants d'un revendeur : un clic remplit le NOM.
// Le prix n'est rempli que pour VRM (celui des CGV, §11) — les autres, on ne
// connaît pas son offre : il le tape (jamais un tarif deviné, §2.3).
const ABONNEMENTS_COURANTS = [
  { nom: 'VRM', prix: () => (String(PRIX_CGV_LISIBLE).match(/\d+(?:,\d+)?/) || [''])[0] },
  { nom: 'Canva' },
  { nom: 'Lightroom' },
];
const rCompId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// (22 oct.) « Je n'ai pas de dépenses à noter » est une RÉPONSE, rangée dans la
// même ligne (`vrm_compta.sansDepenses = { at }`, synchronisée) : elle compte
// comme une saisie — le rattrapage du nuage (§5.49) ne l'écrase pas.
const comptaVide = (d) => !((d.depenses || []).length || (d.fixes || []).length || (d.packs || []).length || (d.abonnements || []).length || d.sansDepenses);
// ⟦← App.jsx #25⟧
// Montant saisi « 12,50 » ou « 12.50 » → nombre. Jamais NaN silencieux : on
// renvoie null, et l'appelant refuse d'ajouter (mieux vaut un blanc qu'un faux).
// (11 nov.) LA lecture d'un montant saisi (`lireMontantSaisi`) : « 1.234,56 » ou « 12.5.3 » sont refusés, jamais lus 1,23 € / 12,5 €.
const parseMontant = (s) => { const n = lireMontantSaisi(s); return n != null && n > 0 ? n : null; };
// ⟦← App.jsx #26⟧
// (3 nov.) Les LIGNES des charges d'un mois — les mêmes que `comptaChargesMois`
// somme (fixes, dépenses et packs du mois, échéances d'abonnement) : le récap du
// mois les liste, son total est celui de la règle.
const lignesChargesMois = (data, ym) => {
  const d = (data && typeof data === 'object') ? data : {};
  const duMois = (x) => String(x || '').slice(0, 7) === ym;
  const L = [];
  for (const x of (d.fixes || [])) L.push({ date: '', libelle: String(x.label || x.libelle || 'Coût fixe'), montant: Number(x.montant) || 0 });
  for (const x of (d.depenses || []).filter((x) => duMois(x.date))) L.push({ date: x.date, libelle: [x.libelle, x.cat].filter(Boolean).join(' · '), montant: Number(x.montant) || 0 });
  for (const x of (d.packs || []).filter((x) => duMois(x.date))) L.push({ date: x.date, libelle: `Pack ${x.plateforme || ''}`.trim(), montant: Number(x.montant) || 0 });
  for (const a of (d.abonnements || [])) { const m = chargeAbonnement(a, (m) => m === ym, ym); if (m) L.push({ date: '', libelle: String(a.libelle || 'Abonnement'), montant: m }); }
  // (24 déc., n° 70) Les frais eBay liés à aucune vente : une ligne quand ils sont LUS (« au moins » si le mois n'est pas
  // couvert) ; pas lus ⇒ aucune ligne chiffrée, la raison dite (`ebayPasLu`), jamais un 0.
  const cm = comptaChargesMois(data, ym);
  if (cm.ebay && cm.ebay.etat === 'lu' && cm.ebay.euros) L.push({ date: '', libelle: tr(cm.ebay.couvert ? 'ebv.frais.ligne' : 'ebv.frais.ligneAuMoins'), montant: cm.ebay.euros });
  return { lignes: L, total: cm.total, ebayPasLu: !!(cm.ebay && cm.ebay.etat === 'pas-lu') };
};
// ── PROFIL FISCAL : le SIREN se vérifie, il ne se bloque pas (16 octobre) ────
// SIREN = 9 chiffres, SIRET = SIREN + 5 chiffres ; les deux portent une clé de
// Luhn. On DIT qu'il est invalide (une faute de frappe part sur chaque reçu
// envoyé au comptable, §5), on n'empêche jamais d'enregistrer : lui seul sait.
// Exception connue : La Poste (SIREN 356000000) — ses SIRET ne suivent pas Luhn
// mais une somme de chiffres multiple de 5.
const luhnOk = (ch) => { let s = 0; for (let i = 0; i < ch.length; i++) { let n = Number(ch[ch.length - 1 - i]); if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } s += n; } return s % 10 === 0; };
const verifierSiren = (brut) => {
  const ch = String(brut || '').replace(/[\s.-]/g, '');
  if (!ch) return { etat: 'vide' };
  if (!/^\d+$/.test(ch)) return { etat: 'invalide', raison: tr('compta.doitContenirChiffres') };
  if (ch.length !== 9 && ch.length !== 14) return { etat: 'invalide', raison: tr('compta.chiffresSiren9', { n: String(ch.length) }) };
  const type = ch.length === 9 ? 'SIREN' : 'SIRET';
  const siren = ch.slice(0, 9);
  if (!luhnOk(siren)) return { etat: 'invalide', type, raison: tr('compta.cleControleSiren') };
  if (type === 'SIRET' && !(siren === '356000000' ? ch.split('').reduce((s, c) => s + Number(c), 0) % 5 === 0 : luhnOk(ch))) return { etat: 'invalide', type, raison: tr('compta.cleControleSiret') };
  return { etat: 'ok', type, siren };
};
// ⟦← App.jsx #27⟧
// `series` = { vendu, finalise, recu } — chacune une liste `{ts, eur}` ou `null`
// (« pas su » ⇒ la colonne vaut `null`, jamais 0).
const caParPeriodes = (series, p, n = 6, maintenant = Date.now()) => {
  const s0 = debutPeriode(maintenant, p);
  const somme = (liste, a, b) => {
    if (!Array.isArray(liste)) return null;
    let eur = 0, nb = 0;
    for (const l of liste) if (l && l.ts >= a && l.ts < b) { eur += Number(l.eur) || 0; nb += 1; }
    return { eur: Math.round(eur * 100) / 100, n: nb };
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = decalerPeriode(s0, p, -i), f = decalerPeriode(d, p, 1);
    out.push({ cle: d.toISOString(), libelle: libellePeriodeCa(d, p), enCours: i === 0,
      vendu: somme(series.vendu, d.getTime(), f.getTime()), finalise: somme(series.finalise, d.getTime(), f.getTime()), recu: somme(series.recu, d.getTime(), f.getTime()) });
  }
  return out;
};

// ── CA PAR PÉRIODE — vendu · finalisé · reçu (versé) ─────────────────────────
// Julien appelle « encaissé » l'argent versé ; le CA déclaré ne dit jamais
// « encaissé » (§5 : l'app ne connaît pas les recettes encaissées au sens de
// l'URSSAF, et Leboncoin n'est pas daté au versement). D'où « reçu (versé) ».
// AUCUNE règle de vente n'est écrite ici (§11) :
//   · VENDU    = `ventesFaites` (au jour de la vente, en cours comprises, hors
//                annulées et hors ventes/comptes cachés — la règle de Ma journée) ;
//   · FINALISÉ = `ventesDeclarables` (lignes + « à dater »), au jour de la VENTE ;
//   · REÇU     = `ventesDeclarables`, au jour du VERSEMENT (Vinted), de la vente
//                (Leboncoin), de la commande (eBay) — `recuDuMois`, la date des
//                barres de Ma journée, sans le registre des déclarations.
// Les sources sont celles que la COQUE lit déjà (ventes de tous les comptes,
// Leboncoin, eBay) : aucune lecture de plus, sauf les dates de versement.
// Trois états partout : `undefined` lecture en cours · `null` pas su · lu.
const PERIODES_CA = [['semaine', 'Semaine'], ['mois', 'Mois'], ['trimestre', 'Trimestre'], ['annee', 'Année']];   // (17 déc.) l'id fait foi ; le mot affiché : tr('per.ca.<id>')
// (15 nov., extension 5.390) « Dater une vente Leboncoin à la main » (29 oct.) est RETIRÉ de
// l'écran : Julien ne date plus rien lui-même. MESURÉ (base de prod, lecture seule) : aucun
// compte n'a jamais écrit `vrm_lbc_dates` (clé absente de toutes les lignes `main`). La clé
// reste LUE (une date posée par « Remis en main propre », SON geste de remise, compte encore ;
// une date relevée par l'extension gagne toujours).
// (29 oct.) Le nom de la carte, UNE source : son titre, le sommaire de
// Comptabilité et les phrases qui y renvoient (la carte URSSAF du mois) le lisent.
const TITRE_CARTE_CA = 'Vendu et reçu';   // (17 déc.) le titre affiché : tr('per.ca.titre')
function CaParPeriodeCarte({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, dansRepli = false }) {
  const excluAutre = useExcluAutre();
  const { ventes, ko } = useVentesCoque();
  // (6 nov.) VENDU compte aussi les ventes vues par e-mail pas encore relues (src/venteEmailFraiche.js) ;
  // REÇU (daté au versement) ne les voit jamais.
  const hAccCle = [...comptesHorsTotauxLus(load)].sort().join(',');
  const ventesEmailCa = useVentesEmailFraiches(ventes, ko, accounts, (u) => compteEcarte(u, new Set(hAccCle ? hAccCle.split(',') : []), panelOff || {}), hAccCle + '|' + JSON.stringify(panelOff || {}));
  const ventesVendu = React.useMemo(() => avecVentesEmail(ventes, ventesEmailCa), [ventes, ventesEmailCa]);
  const [datesLbc] = useLigneSynchro('vrm_lbc_dates', lireDatesLbc);
  const [decAilleurs] = useLigneSynchro('vrm_cycle_decisions', () => load('vrm_cycle_decisions', {}));   // (11 nov.) « Vendu ailleurs »
  const txnVer = useTxnItemVer();   // (4 déc.) la table transaction → annonce arrivée ⇒ recalculé
  const ventesVc = useVentesVestiaire();
  // (12 déc., lot chiffres-alignes) + les ventes Leboncoin / eBay / Vestiaire connues PAR E-MAIL : la MÊME entrée que Vendu
  // d'Aujourd'hui (`importeesVendu`, App.jsx) — dans VENDU seulement, jamais dans le Reçu (daté au versement).
  const ventesEmailSitesCa = useVentesEmailSites({ vc: ventesVc, lbc: lbcCoqueLu === true ? ((lbcVentes && lbcVentes.ventes) || []) : null, ebay: ebayCommandes });
  const [periode, setPeriode] = React.useState(() => { try { const v = localStorage.getItem('vrm_compta_periode'); return PERIODES_CA.some(([k]) => k === v) ? v : 'mois'; } catch (_) { return 'mois'; } });
  const choisir = (p) => { setPeriode(p); try { localStorage.setItem('vrm_compta_periode', p); } catch (_) {} };
  const [versements, setVersements] = React.useState(undefined);
  React.useEffect(() => { let mort = false; fetchVersementsVinted().then((m) => { if (!mort) setVersements(m); }).catch(() => { if (!mort) setVersements(null); }); return () => { mort = true; }; }, []);
  // Les ventes et comptes masqués sont des réglages synchronisés (§5.49).
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => onCloudReady(() => setTick((t) => t + 1)), []);
  React.useEffect(() => { const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vinted_sales_hidden' || CLES_HORS_TOTAUX.includes(k)) setTick((t) => t + 1); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const calc = React.useMemo(() => {
    if (ventes === undefined) return { etat: 'encours' };
    if (!Array.isArray(ventes)) return { etat: 'passu' };
    const hTx = new Set(VENTES_MASQUEES_AUCUNE().map(String));
    const hAcc = comptesHorsTotauxLus(load);   // (20 nov.) + les comptes PERSONNELS (src/rolesComptes.js)
    const ecarte = (uid) => compteEcarte(uid, hAcc, panelOff || {});
    const uidDe = (o) => o && o._acc && o._acc.vinted_user_id;
    const lbc = lbcCoqueLu === true ? avecDatesLbc(((lbcVentes && lbcVentes.ventes) || []), datesLbc) : [];
    const ebay = Array.isArray(ebayCommandes) ? ebayCommandes : [];
    const vestiaire = ventesVc || [];
    const vf = ventesFaites({ vinted: ventesVendu || ventes, lbc, ebay, vestiaire, cachee: (o) => hTx.has(String(o && o.transaction_id)) || ecarte(uidDe(o)), excluAutre, importees: importeesVendu(ventesEmailSitesCa), main: ventesAilleursDe(ventesVendu || ventes, { lbc, ebay, vestiaire }), versements: versements || undefined });
    // (11 déc., lot coherence-donnees) Le VENDU du mois qu'Argent affiche, déposé pour la garde : il doit être celui de Ma journée.
    try { deposerTotal('argent', { lignes: vf.lignes, complet: lbcCoqueLu === true && Array.isArray(ebayCommandes) && Array.isArray(ventesVc) && !!ventesEmailSitesCa && !(ko || []).filter((uid) => !ecarte(uid)).length }); } catch (_) {}
    const decl = ventesDeclarables({ vinted: ventes, lbc, ebay, vestiaire, masquee: (o) => hTx.has(String(o && o.transaction_id)), exclu: (o) => ecarte(uidDe(o)), excluAutre, versements: versements || {}, importees: lireVentesImportees(), main: ventesAilleursDe(ventes, { lbc, ebay, vestiaire }), perso: ventesPersoLues() });
    let finSansDate = 0;
    const finalise = [];
    for (const l of [...decl.lignes, ...decl.aDater]) {
      // (4 déc., chasse chiffres) Au jour de la VENTE : Vestiaire, eBay et les ventes importées portent `tsVente`
      // (leur `ts` est le VERSEMENT) ; sans date de vente ⇒ sans date, jamais celle du versement.
      const t = l.o ? tsCommande(l.o) : (l.tsVente !== undefined ? (l.tsVente || 0) : (l.ts || 0));
      if (t) finalise.push({ ts: t, eur: l.eur }); else finSansDate += 1;
    }
    const recu = versements ? decl.lignes.filter((l) => l.ts).map((l) => ({ ts: l.ts, eur: l.eur })) : null;
    const aDater = versements ? decl.aDater : [];
    const loginDe = (uid) => { const a = (accounts || []).find((x) => String(x.vinted_user_id) === String(uid)); return (a && a.login) || String(uid); };
    const manque = [
      ...(ko || []).filter((uid) => !ecarte(uid)).map(loginDe),
      ...(lbcCoqueLu === null ? ['Leboncoin'] : []),
      ...(ebayCommandes === null ? ['eBay'] : []),
      ...(ventesVc === null ? ['Vestiaire'] : []),
    ];
    const attente = lbcCoqueLu === undefined || ebayCommandes === undefined || ventesVc === undefined;
    // (1er nov., audits A2/A10) Les ventes dont l'argent ne se lit pas : dites, jamais 0 €.
    return { etat: 'lu', vendu: vf.lignes, finalise, recu, aDater, nDatees: versements ? decl.lignes.length : 0, venduSansDate: vf.sansDate, venduEbayEcartees: vf.ecartees || 0, finSansDate, manque, attente, venduNonComptees: vf.nonComptees || [], recuNonComptees: (decl.ecartees || []).filter((x) => x && x.manque), ecart: ecartNonCompte([...decl.lignes, ...decl.aDater]) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ventes, ventesVendu, ko, lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, versements, accounts, tick, datesLbc, ventesVc, excluAutre, decAilleurs, txnVer, ventesEmailSitesCa]);
  const lignes = calc.etat === 'lu' ? caParPeriodes({ vendu: calc.vendu, finalise: calc.finalise, recu: calc.recu }, periode, 6) : null;
  const cur = lignes ? lignes[0] : null;
  // Les périodes d'avant, sans les plus anciennes toutes vides (même règle qu'avant).
  const lignesPassees = (() => { if (!lignes) return []; const L = lignes.slice(1); let n = L.length; while (n > 0 && ['vendu', 'finalise', 'recu'].every((k) => L[n - 1][k] && L[n - 1][k].n === 0)) n--; return L.slice(0, n); })();
  const partiel = calc.etat === 'lu' && (calc.manque.length > 0 || calc.attente || calc.venduNonComptees.length > 0 || calc.recuNonComptees.length > 0);
  // (30 oct.) Des ventes finalisées SANS date de versement ne sont dans aucune
  // période « reçu » : chaque « reçu » est alors un minimum, comme la prochaine
  // déclaration le dit (« au moins »), jamais un « 0,00 € » présenté comme vrai
  // (§5, une règle pour le « reçu pas su »).
  const recuMin = calc.etat === 'lu' && calc.aDater.length > 0;
  const montant = (x) => x == null ? '—' : fmt(x.eur);
  // (2 nov.) « Au moins 0,00 € » ne se dit jamais (§5) : un minimum nul s'écrit « — ».
  const minNul = (x, k) => (partiel || (k === 'recu' && recuMin)) && x != null && !(Number(x.eur) > 0);
  const nb = (x) => x == null ? '' : tr('q4.nVentes', { n: x.n });   // (29 déc., revue argent-resume n° 16) traduits, pluriel compris
  const COLS = [
    ['vendu', tr('rvr.ca.vendu'), tr('rvr.ca.venduSous')],
    ['finalise', tr('rvr.ca.finalise'), tr('rvr.ca.finaliseSous')],
    ['recu', tr('rvr.ca.recu'), versements === undefined ? tr('rvr.ca.recuLecture') : versements === null ? tr('rvr.ca.recuIllisible') : tr('rvr.ca.recuSous')],
  ];
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <div data-ca-periode={periode} data-ca-etat={calc.etat} data-ca-partiel={partiel ? '1' : '0'}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '13px 16px', borderBottom: `1px solid ${C.border}`, flexWrap: 'wrap' }}>
          {!dansRepli && <span aria-hidden="true" className="vrm-ic-tuile" style={{ '--ic-tuile-taille': '30px' }}><Icon name="chart" size={16} /></span>}
          <div style={{ flex: '1 1 160px', minWidth: 0 }}>
            {/* (29 oct., revue) Deux cartes, deux périodes : la phrase dit que ce
                choix ne vaut que pour CETTE carte (le bénéfice a le sien).
                (2 nov.) Dans « Le détail », le repli porte le titre. */}
            {!dansRepli && <div data-titre-carte-ca="" style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{tr('per.ca.titre')}</div>}
            <div data-ca-sa-periode="" style={{ fontSize: dansRepli ? 13 : 11, color: C.muted, marginTop: 1, lineHeight: 1.45 }}>{dansRepli ? <>{tr('compta.venduJourVente')}</> : tr('compta.toutesPlateformesPeriode')}</div>
          </div>
          {/* (16 oct.) Le contrôle segmenté PARTAGÉ (`.vrm-seg`, celui des
              sous-onglets de plateforme) : plus de segment rempli d'accent. */}
          {/* (28 nov., boutons-donnees — audit a11y R1) un groupe de choix, pas un repère de navigation : <div role=group>. */}
          <div role="group" aria-label={tr('stats.periodeChiffreAffaires')} className="vrm-seg" data-segment="" style={{ '--seg-ink': C.text, '--seg-muted': C.muted, '--seg-point': C.accent, flex: '1 1 260px', maxWidth: 360, margin: 0 }}>
            {PERIODES_CA.map(([k, l]) => (
              <button key={k} type="button" onClick={() => choisir(k)} aria-pressed={periode === k} aria-current={periode === k ? 'page' : undefined} data-ca-choix={k} className="vrm-seg-btn">{tr('per.ca.' + k)}</button>
            ))}
          </div>
        </div>
        {calc.etat !== 'lu' ? (
          <div style={{ padding: '16px', fontSize: 13, color: C.muted, lineHeight: 1.55 }}>
            {calc.etat === 'encours' ? tr('stats.jeLisVentes') : tr('compta.jeAiPu')}
          </div>
        ) : (<>
          <div className="vrm-ca-periode-tuiles" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', borderBottom: `1px solid ${C.border}` }}>
            {COLS.map(([k, l, s], i) => (
              <div key={k} data-ca-cur={k} data-ca-eur={cur[k] == null ? '' : String(cur[k].eur)} data-ca-min={((partiel || (k === 'recu' && recuMin)) && cur[k] != null) ? '1' : undefined} style={{ padding: '14px 16px', borderLeft: i ? `1px solid ${C.border}` : 'none' }}>
                <div style={{ fontSize: 11, color: C.muted, fontWeight: 400 }}>{l} · {cur.libelle}</div>
                <div className="vrm-display" style={{ fontSize: 20, fontWeight: 700, color: cur[k] == null || minNul(cur[k], k) ? C.muted : C.text, marginTop: 4, letterSpacing: -0.5 }}>{(partiel || (k === 'recu' && recuMin)) && cur[k] != null && !minNul(cur[k], k) ? <span style={{ fontSize: 13, fontWeight: 600, color: C.muted }}>{tr('journee.moins')} </span> : null}{minNul(cur[k], k) ? '—' : montant(cur[k])}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{cur[k] == null ? s : `${nb(cur[k])} · ${s}`}</div>
              </div>
            ))}
          </div>
          {/* (29 oct., revue) Sans période passée à montrer (« Année » quand
              les années d'avant sont vides), pas d'en-tête de tableau tout seul. */}
          {lignesPassees.length > 0 && <div style={{ overflowX: 'auto' }}>
            <table data-ca-table className="vrm-ca-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ color: C.muted, textAlign: 'right' }}>
                  <th style={{ textAlign: 'left', fontWeight: 600, padding: '9px 16px', fontSize: 11 }}>{tr('stats.periode')}</th>
                  {COLS.map(([k, l]) => <th key={k} style={{ fontWeight: 600, padding: '9px 16px 9px 8px', fontSize: 11, whiteSpace: 'nowrap' }}>{l}</th>)}
                </tr>
              </thead>
              <tbody>
                {lignesPassees.map((r) => (
                  <tr key={r.cle} data-ca-ligne={r.libelle} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: '9px 16px', color: C.text, whiteSpace: 'nowrap' }}>{r.libelle}</td>
                    {COLS.map(([k]) => <td key={k} data-ca-cellule={k} data-ca-min={((partiel || (k === 'recu' && recuMin)) && r[k] != null) ? '1' : undefined} style={{ padding: '9px 16px 9px 8px', textAlign: 'right', color: r[k] == null || minNul(r[k], k) ? C.muted : C.text, whiteSpace: 'nowrap' }}>{(partiel || (k === 'recu' && recuMin)) && r[k] != null && !minNul(r[k], k) ? <span style={{ color: C.muted, fontSize: 12 }}>{tr('journee.moins')} </span> : null}{minNul(r[k], k) ? '—' : montant(r[k])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
          {(partiel || calc.aDater.length > 0 || calc.venduSansDate > 0 || calc.venduEbayEcartees > 0 || versements === null || calc.venduNonComptees.length > 0 || calc.recuNonComptees.length > 0 || calc.ecart.n > 0) && (
            <div data-ca-couverture style={{ padding: '10px 16px 13px', borderTop: `1px solid ${C.border}`, fontSize: 11, color: C.muted, lineHeight: 1.55 }}>
              {calc.manque.length > 0 && <div>{trj('compta.totauxPartielsSans', { x: calc.manque.join(', ') })}</div>}
              {!calc.manque.length && calc.attente && <div>{tr('compta.leboncoinEbayLit')}</div>}
              {versements === null && <div>{tr('compta.datesVersementVinted')}</div>}
              {/* (15 nov., 5.390) Plus « N ventes finalisées sans date de réception » : la ligne discrète, sans geste. */}
              {calc.aDater.length > 0 && <LigneDatesVersement avecDelai={extSait('versementsauto') === 'ok'} as="div" ad={{ n: calc.aDater.length, total: calc.aDater.length + (Number(calc.nDatees) || 0), raisons: [{ cle: 'vinted-detail', n: calc.aDater.filter((l) => l && l.plateforme === 'Vinted').length }] }} style={{ fontSize: 'inherit' }}/>}
              {calc.venduSansDate > 0 && <div>{tr('versement.lbcSans', { n: calc.venduSansDate })}</div>}
              {/* (2 nov., audit des données G1) La commande eBay au montant pas lu est dans « non comptées » ci-dessous (une phrase, §7). */}
              {/* (1er nov., audits A2/A10) Des ventes faites dont l'argent ne se lit pas : dans AUCUNE colonne, dites (jamais 0 €). */}
              {calc.venduNonComptees.length > 0 && <div data-ca-non-comptees={calc.venduNonComptees.length}>{trj('compta.dansVenduChaque', { phraseNonComptees: phraseNonComptees(calc.venduNonComptees) })}</div>}
              {/* (16 nov., lot argent-mieux) Groupées : une ligne par raison, le nombre, « au moins », le geste ; le détail replié. */}
              {calc.recuNonComptees.length > 0 && <div data-ca-recu-non-comptees={calc.recuNonComptees.length}><NonComptees liste={calc.recuNonComptees}/></div>}
              {/* (16 nov. au soir, décision de Julien) Ventes Pro à deux prix COMPTÉES au prix de l'article : l'écart, dit, jamais compté. */}
              {calc.ecart.n > 0 && <div data-ca-ecart-pro={calc.ecart.c} data-ca-ecart-n={calc.ecart.n}>{tr('nc.ecart', { n: calc.ecart.n, x: fmt(calc.ecart.c / 100) })}</div>}
            </div>
          )}
        </>)}
      </div>
    </Card>
  );
}
// ⟦← App.jsx #28⟧
const PROFIL_CHAMPS = [['siret', 'SIRET (14 chiffres) ou SIREN', '1 1 100%'], ['nom', "Nom de l'entreprise", '1 1 100%'], ['tva', 'N° TVA intracom. (si assujetti)', '1 1 200px'], ['adresse', 'Adresse', '1 1 100%'], ['codePostal', 'Code postal', '0 1 140px'], ['ville', 'Ville', '1 1 160px']];
function EntrepriseSection({ liveStats, onNav }) {
  const regime = useRegimeFiscal();
  return (<>
    <StatutFiscal partie="statut" liveStats={liveStats} onNav={onNav} />
    {regime === 'particulier' ? null : <>
      <div className="vrm-compta-q-tete" data-entreprise-titre=""><h2 className="vrm-compta-question">{tr('compta.tonEntreprise')}</h2></div>
      <ProfilFiscalCarte onNav={onNav} />
    </>}
  </>);
}
function ProfilFiscalCarte({ onNav }) {
  const paysCarte = usePaysFiscal();
  const [cfg, setCfg] = React.useState(undefined);          // undefined = en cours · null = pas su · objet = lu
  const [statut, setStatut] = React.useState('');
  const minuteur = React.useRef(null);
  // (12 nov., revue de robustesse, point 21) `lue` : la ligne telle que la base l'a
  //    (lue, puis écrite) — on n'y pose que ce qui a changé ICI depuis.
  const lue = React.useRef(null);
  React.useEffect(() => { let mort = false; lireReglageMontage('vrm_pro_facture').then((d) => { if (!mort) { lue.current = d === null ? null : { ...(d || {}) }; setCfg(d === null ? null : { ...d }); } }).catch(() => { if (!mort) setCfg(null); }); return () => { mort = true; }; }, []);
  const ecrire = (next) => {
    if (!cfg) return;                                      // pas lu : on n'écrit rien
    setCfg(next); setStatut(tr('compta.enregistrement'));
    try { window.dispatchEvent(new CustomEvent('vrm:profil-fiscal', { detail: next })); } catch (_) {}
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = setTimeout(async () => {
      oublierReglageMontage('vrm_pro_facture');
      // Plus jamais la ligne ENTIÈRE lue à l'ouverture : un SIRET, un régime de TVA
      // saisis ailleurs entre-temps (Ma facture, Ma configuration) restent.
      try {
        const res = await ecrireDifference({ base: SUPABASE_URL, id: 'vrm_pro_facture', entetes: (x) => ({ ...sbAuth(), ...(x || {}) }), estampille: withOwner, avant: lue.current || {}, apres: next });
        if (res && res.ok && res.data && typeof res.data === 'object') { lue.current = { ...res.data }; setCfg((c) => fusion3(next, c || {}, res.data)); }   // ce qui vient d'ailleurs s'affiche ; une frappe faite depuis reste
        setStatut(res && res.ok ? tr('compta.enregistre') : tr('compta.enregistreBaseRepondu'));
      } catch (_) { setStatut(tr('compta.enregistreBaseRepondu')); }
    }, 600);
  };
  const regime = useRegimeFiscal();
  const virgule = (n) => String(n).replace('.', ',');
  const [taux, setTaux] = React.useState(() => virgule(tauxUrssaf()));
  React.useEffect(() => onCloudReady(() => setTaux((v) => v === virgule(TAUX_URSSAF_DEFAUT) ? virgule(tauxUrssaf()) : v)), []);
  const siren = verifierSiren(cfg && cfg.siret);
  // Le registre : interrogé quand le numéro est VALIDE (clé de contrôle), une
  // fois par numéro. Trouvé ⇒ le nom (et l'adresse si elle est vide) sont posés,
  // sauf s'il a tapé lui-même un autre nom.
  const [registre, setRegistre] = React.useState(null);   // null · {etat:'encours'|'trouve'|'inconnu'|'passu', …}
  const chiffres = String((cfg && cfg.siret) || '').replace(/\D/g, '');
  const cfgRef = React.useRef(cfg); cfgRef.current = cfg;
  const pret = !!cfg;
  React.useEffect(() => {
    if (!pret || siren.etat !== 'ok') { setRegistre(null); return undefined; }
    let mort = false;
    setRegistre({ etat: 'encours' });
    chercherEntreprise(chiffres).then((j) => {
      if (mort) return;
      setRegistre(j);
      const c = cfgRef.current;
      if (j.etat !== 'trouve' || !c || String(c.siret || '').replace(/\D/g, '') !== chiffres) return;
      const libre = !String(c.nom || '').trim() || c.nom === c.nomAuto;
      const next = { ...c };
      let change = false;
      if (libre && c.nom !== j.nom) { next.nom = j.nom; next.nomAuto = j.nom; change = true; }
      if (j.etabTrouve && !String(c.adresse || '').trim() && j.adresse) { next.adresse = j.adresse; change = true; }
      if (j.etabTrouve && !String(c.codePostal || '').trim() && j.codePostal) { next.codePostal = j.codePostal; change = true; }
      if (j.etabTrouve && !String(c.ville || '').trim() && j.ville) { next.ville = j.ville; change = true; }
      if (change) ecrire(next);
    });
    return () => { mort = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiffres, siren.etat, pret]);
  // (22 déc., international-22dec) Hors de France : la MÊME fiche (`vrm_pro_facture`, écrite par `ecrire` ci-dessus — une seule
  // source avec Ma facture), avec les numéros de SON pays à la place du SIRET (src/PaysVendeur.jsx).
  if (paysCarte && horsFrance(paysCarte)) {
    if (cfg === undefined) return null;
    if (cfg === null) return <div className="vrm-compta-carte"><p className="vrm-compta-phrase" style={{ margin: 0 }}>{tr('pays.pasEnregistre')}</p></div>;
    return <Card style={{ padding: 16 }}><FicheEntreprisePays pays={paysCarte} cfg={cfg} upd={(k, v) => ecrire({ ...cfg, [k]: v })}/>{statut ? <small role="status" style={{ color: C.muted }}>{statut}</small> : null}</Card>;
  }
  const inp = { border: `1px solid ${C.border}`, background: C.bg, color: C.text, borderRadius: 12, padding: '9px 11px', fontSize: 15, fontFamily: 'inherit', minWidth: 0, outline: 'none', boxSizing: 'border-box' };
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <div data-profil-fiscal={cfg === undefined ? 'encours' : cfg === null ? 'passu' : 'lu'}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '13px 16px', borderBottom: `1px solid ${C.border}` }}>
          <span aria-hidden="true" style={{ flexShrink: 0, width: 30, height: 30, borderRadius: 10, background: C.card2 || C.bg, color: C.muted, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="doc" size={16} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{tr('reglages.pilotage.lib')}</div>
            <div className="vrm-aide" style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{tr('compta.siretSuffitNom')}</div>
          </div>
          {statut && <span style={{ fontSize: 11, color: /⚠/.test(statut) ? C.warn : C.muted, whiteSpace: 'nowrap' }} data-profil-statut>{statut}</span>}
        </div>
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {cfg === undefined && <div style={{ fontSize: 13, color: C.muted }}>{tr('compta.jeLisEntite')}</div>}
          {cfg === null && <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.55 }}><span style={{ display: 'inline-block', fontSize: 11, fontWeight: 600, color: C.muted, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 999, padding: '2px 9px', marginRight: 6 }}>{REGLAGE_PAS_LU}</span>{tr('compta.baseMuetteRien')}</div>}
          {cfg && (<>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {PROFIL_CHAMPS.map(([k, ph, flex]) => (
                <input key={k} data-profil-champ={k} value={cfg[k] || ''} placeholder={ph} aria-label={ph} inputMode={k === 'siret' || k === 'codePostal' ? 'numeric' : undefined}
                  onChange={(e) => ecrire({ ...cfg, [k]: e.target.value })}
                  data-profil-auto={k === 'nom' && cfg.nom && cfg.nom === cfg.nomAuto ? '1' : undefined}
                  style={{ ...inp, flex, borderColor: k === 'siret' && siren.etat === 'invalide' ? C.warn : C.border }} />
              ))}
            </div>
            <div data-siren={siren.etat} data-registre={registre ? registre.etat : undefined} style={{ fontSize: 11, lineHeight: 1.5, color: siren.etat === 'invalide' ? C.warn : C.muted, marginTop: -4 }}>
              {siren.etat === 'vide' ? tr('compta.tapeSiret14')
                : siren.etat !== 'ok' ? tr('compta.numeroSembleValide', { raison: String(siren.raison) })
                : !registre || registre.etat === 'encours' ? tr('compta.valideJeCherche', { type: String(siren.type) })
                : registre.etat === 'trouve' ? <>{tr('compta.trouveeRegistreEntreprises')} <b className="vrm-sensible" data-stream-type="compte" style={{ color: C.text }}>{registre.nom}</b>{registre.ferme ? tr('compta.registreDitFermee') : '.'}{cfg.nom && cfg.nom !== registre.nom ? tr('compta.asGardePropre') : ''}</>
                : registre.etat === 'inconnu' ? tr('compta.valideMaisAucune', { type: String(siren.type) })
                : tr('compta.valideRegistreMuet', { type: String(siren.type) })}
            </div>
          </>)}
          {/* (5 nov., chantier F, revue 2.27) Le statut ne se choisit plus ICI : un seul endroit,
              « Statut » (la question 2 tant qu'il n'est pas choisi, puis Déclarer →
              Statut · Changer). Reste le taux de cotisations, pour un micro-entrepreneur. */}
          {regime === 'micro' ? (
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>{tr('compta.tauxCotisations')}</span>
                <input type="text" inputMode="decimal" value={taux} onChange={(e) => setTaux(e.target.value)} data-profil-taux aria-label={tr('compta.tauxCotisations2')}
                  onBlur={() => { const v = parseFloat(String(taux).replace(',', '.')); const ok = (isFinite(v) && v >= 0 && v <= 50) ? v : TAUX_URSSAF_DEFAUT; setTaux(virgule(ok)); save('vinted_urssaf_taux', ok); }}
                  style={{ ...inp, width: 72, padding: '6px 9px', fontWeight: 600, minHeight: 44 }} />
                <span style={{ fontSize: 13, color: C.muted }}>{tr('compta.caDeclareCelui')}</span>
              </div>
          </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

// ── FACTURATION ÉLECTRONIQUE — Factur-X et récap e-reporting (16 octobre) ────
// VRM PRÉPARE, le vendeur ENVOIE depuis sa plateforme agréée gratuite : aucune
// connexion à une plateforme, aucune fonction payante (§2.9). Les règles vivent
// dans `src/facturationElectronique.js` ; les ventes viennent de
// `ventesDeclarables` (datées au versement, comme le CA déclaré) — AUCUNE règle
// de vente n'est écrite ici (§11). Le numéro de facture : une série par année
// (`FX-AAAA-0001`), rangée dans `vrm_compta.facturx` (synchronisé), donnée UNE
// fois par vente (regénérer la même vente redonne le même numéro et la même
// date). ⚠️ Tant que le nuage n'est pas arrivé, on ne numérote pas : un appareil
// neuf repartirait de 0001 et doublerait un numéro déjà donné.
const ymListe = (n = 12, maintenant = Date.now()) => { const out = []; const d = new Date(maintenant); d.setDate(1); for (let i = 0; i < n; i++) { out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); d.setMonth(d.getMonth() - 1); } return out; };
const libelleYm = (ym) => { const [a, m] = String(ym).split('-'); return `${MOIS_COMPTA[Number(m) - 1] || ''} ${a}`; };
// ⟦← App.jsx #29⟧
// ── (3 nov.) LES VENTES DÉCLARABLES DE COMPTABILITÉ — une lecture, deux cartes ──
// Factur-X et les registres (livre des recettes) lisent les MÊMES ventes, par la
// MÊME règle (`ventesDeclarables`, datées au versement) et les MÊMES comptes
// écartés (`compteEcarte`, `excluAutre`). Pure : `scripts/audit-registres.cjs`
// l'EXÉCUTE. Les ventes Vinted ne passent que si les dates de versement sont
// lues (sinon une vente serait datée à tort).
// (27 nov., lot compta-export) `declare` : le registre « J'ai déclaré » (`vrm_urssaf_declare`) — passé par l'export
// URSSAF seulement : une vente déclarée compte alors dans le mois de SA déclaration (la règle de `ventesDeclarables`).
const declarablesCompta = ({ ventes, ko, lbc = [], ebay = [], vestiaire = [], rates = [], versements, hTx, hAcc, panelOff, excluAutre, loginDe = (u) => String(u), importees = [], main = [], declare = undefined }) => {
  const ecarte = (uid) => compteEcarte(uid, hAcc, panelOff || {});
  const uidDe = (o) => o && o._acc && o._acc.vinted_user_id;
  const decl = ventesDeclarables({ vinted: versements ? ventes : [], lbc, ebay, vestiaire, masquee: (o) => hTx.has(String(o && o.transaction_id)), exclu: (o) => ecarte(uidDe(o)), excluAutre, versements: versements || {}, importees, main, declare, perso: ventesPersoLues() });
  // (1er nov., audits A2/A10) Vestiaire pas lu, et les ventes dont l'argent ne
  // se lit pas : NOMMÉES dans ce qui manque (jamais un total partiel complet).
  const ncER = phraseNonComptees((decl.ecartees || []).filter((x) => x && x.manque));
  const manque = [...(ko || []).filter((uid) => !ecarte(uid)).map(loginDe), ...rates, ...(ncER ? [ncER] : [])];
  return { decl, manque };
};
function useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, avecDeclarations = false, comparer = false }) {
  const excluAutre = useExcluAutre();
  // (27 nov., lot compta-export) L'export URSSAF lit AUSSI le registre de ses déclarations ; pas encore arrivé ⇒ « en cours ».
  const [regDecl, regDeclPret] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  const { ventes, ko } = useVentesCoque();
  const [datesLbc] = useLigneSynchro('vrm_lbc_dates', lireDatesLbc);
  const ventesVcER = useVentesVestiaire();
  const [decAilleurs] = useLigneSynchro('vrm_cycle_decisions', () => load('vrm_cycle_decisions', {}));   // (11 nov.) « Vendu ailleurs »
  const txnVer = useTxnItemVer();   // (4 déc.) la table transaction → annonce arrivée ⇒ recalculé
  const [versements, setVersements] = React.useState(undefined);
  React.useEffect(() => { let mort = false; fetchVersementsVinted().then((m) => { if (!mort) setVersements(m); }).catch(() => { if (!mort) setVersements(null); }); return () => { mort = true; }; }, []);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => { const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vinted_sales_hidden' || CLES_HORS_TOTAUX.includes(k)) setTick((t) => t + 1); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const calc = React.useMemo(() => {
    if (ventes === undefined) return { etat: 'encours' };
    if (!Array.isArray(ventes)) return { etat: 'passu' };
    if (avecDeclarations && !regDeclPret) return { etat: 'encours' };
    const hTx = new Set(VENTES_MASQUEES_AUCUNE().map(String));
    const hAcc = comptesHorsTotauxLus(load);   // (20 nov.) + les comptes PERSONNELS (src/rolesComptes.js)
    const loginDe = (uid) => { const a = (accounts || []).find((x) => String(x.vinted_user_id) === String(uid)); return (a && a.login) || String(uid); };
    const lbc = lbcCoqueLu === true ? avecDatesLbc(((lbcVentes && lbcVentes.ventes) || []), datesLbc) : [];
    const ebay = Array.isArray(ebayCommandes) ? ebayCommandes : [];
    const rates = [...(lbcCoqueLu === null ? ['Leboncoin'] : []), ...(ebayCommandes === null ? ['eBay'] : []), ...(ventesVcER === null ? ['Vestiaire'] : [])];
    const entree = { ventes, ko, lbc, ebay, vestiaire: ventesVcER || [], rates, versements, hTx, hAcc, panelOff, excluAutre, loginDe, importees: lireVentesImportees(), main: ventesAilleursDe(ventes, { lbc, ebay, vestiaire: ventesVcER }) };
    const { decl, manque } = declarablesCompta({ ...entree, declare: avecDeclarations ? regDecl : undefined });
    // (27 déc.) Pour COMPARER à la ligne publiée, la même règle qu'elle : SES déclarations comprises (sinon un écart permanent, jamais une ligne périmée).
    const declCompare = comparer && regDeclPret ? declarablesCompta({ ...entree, declare: regDecl }).decl : null;
    // (27 déc.) `entier` : tout a répondu (comptes et sites) — le seul calcul qui peut dire la ligne publiée périmée.
    const entier = !rates.length && !(ko || []).some((uid) => !compteEcarte(uid, hAcc, panelOff || {}));
    return { etat: 'lu', decl, declCompare, manque, entier, attente: lbcCoqueLu === undefined || ebayCommandes === undefined || versements === undefined || ventesVcER === undefined };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ventes, ko, lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, versements, accounts, tick, datesLbc, ventesVcER, excluAutre, decAilleurs, txnVer, avecDeclarations, comparer, regDecl, regDeclPret]);
  return { calc, versements };
}
// ── (28 nov., lot banque-factures) RELEVÉ BANCAIRE ET FACTURES REÇUES ─────────
// Les versements connus = les MÊMES lignes que le CA déclaré (`useDeclarablesCompta`, datées
// au versement ; Leboncoin, eBay, Vestiaire — une vente Vinted reste dans le porte-monnaie et
// n'est jamais un virement : ses retraits sont lus par la carte) ; les achats connus = le
// registre des achats (cette année et la précédente). Aucune règle n'est écrite ici : tout
// vit dans src/banque/ et src/facturx/. Le CA déclaré n'est NI lu NI changé par le rapprochement.
const depsBanque = () => ({ base: SUPABASE_URL, entetes: () => sbAuth(), estampille: (o) => withOwner(o), lireTout: (q, o) => lireTout(q, o) });
function BanqueEtFacturesRecues({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts }) {
  const DEPS_BANQUE = React.useMemo(depsBanque, []);
  const { calc } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts });
  const [achatsLus, setAchatsLus] = React.useState(undefined);
  const [recus, setRecus] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    lireAchatsRegistre().then((a) => { if (!mort) setAchatsLus(a); }).catch(() => { if (!mort) setAchatsLus(null); });
    fetchEmailAchats().then((r) => { if (!mort) setRecus(recusAchatDe(r)); }).catch(() => { if (!mort) setRecus(null); });
    return () => { mort = true; };
  }, []);
  const [M, setM] = React.useState(null);
  React.useEffect(() => { let mort = false; import('../banque/rapprochement.js').then((m) => { if (!mort) setM(m); }).catch(() => {}); return () => { mort = true; }; }, []);
  const versementsAutres = React.useMemo(() => {
    if (!M || calc.etat === 'encours') return undefined;
    if (calc.etat !== 'lu') return null;
    return M.versementsAutresDe((calc.decl && calc.decl.lignes) || []);
  }, [M, calc]);
  const achats = React.useMemo(() => {
    if (!M || achatsLus === undefined || recus === undefined) return undefined;
    if (achatsLus === null) return null;
    const an = new Date().getFullYear();
    const lignes = [String(an), String(an - 1)].flatMap((p) => { const r = registreAchatsDe({ achats: achatsLus, recus, periode: p, panelOff }); return r ? r.lignes : []; });
    return M.achatsConnusDe({ lignes });
  }, [M, achatsLus, recus, panelOff]);
  return (
    // (2 déc., lot argent-v2) Deux tuiles côte à côte (icône + verbe) tant que rien n'est rangé ; une liste prend toute la largeur.
    <div className="ars-tuiles" data-ars-tuiles="">
      <BanqueCarteL deps={DEPS_BANQUE} versementsAutres={versementsAutres} achats={achats} icone={<Icon name="wallet" size={26}/>} />
      <FacturesRecuesCarteL deps={DEPS_BANQUE} achats={achats} icone={<Icon name="doc" size={26}/>} />
    </div>
  );
}
// ── (3 nov.) LES REGISTRES : LIVRE DES RECETTES ET REGISTRE DES ACHATS ──────
// Les règles vivent dans src/registres.js. Les recettes = `useDeclarablesCompta`
// (la MÊME lecture que Factur-X, datée au versement) ; le N° et le compte d'une
// vente viennent du relevé de Ventes (`vrm_stats_ventes`, par identité) et de
// la vente elle-même. Les achats sont lus comme « Exporter mes données » :
// paginés (`lireTout`), PROJETÉS (jamais `select=data`), avec leur reçu relié
// par SON n° de transaction. Une lecture ratée ⇒ « — » et le manque nommé.
// (6 nov., vitesse 2) Seulement les achats des comptes LIÉS (`lireAchatsLies`), comme
// les recettes d'à côté (`useVentesCoque`, comptes liés) : la liste des comptes lue
// d'abord. Illisible ⇒ tous, comme avant ; réponse vide ⇒ relue par motif (§4.1).
// (12 déc., lot chiffres-alignes) Les n° de transaction de SES ventes Vinted, pour écarter un transfert entre ses comptes :
// celles de la coque (comptes liés) si elles sont lues, sinon la liste des ventes PROJETÉE (§4.4) ; illisible ⇒ null.
const txVentesRegistre = async () => {
  const v = ventesCoqueLues();
  if (Array.isArray(v)) return txDesVentes(v);
  const rows = await lireTout('id=like.harvest_%25_orders_sold&select=mo:data->payload->my_orders').catch(() => null);
  if (!Array.isArray(rows)) return null;
  return txDesVentes(rows.flatMap((r) => (Array.isArray(r && r.mo) ? r.mo : [])));
};
const lireAchatsRegistre = async () => {
  const comptesLus = fetch(`${SUPABASE_URL}/rest/v1/vinted_accounts?select=vinted_user_id,login`, { headers: sbAuth() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [lignes, comptesV] = await Promise.all([
    comptesLus.then((c) => lireAchatsLies(Array.isArray(c) ? uidsLies(c) : null)),
    comptesLus,
  ]);
  if (!Array.isArray(lignes)) return null;
  const login = new Map((Array.isArray(comptesV) ? comptesV : []).map((c) => [String(c.vinted_user_id), String(c.login || '')]));
  const captes = lignes.flatMap((r) => { const k = /^harvest_(\d+)_orders_purchased$/.exec(String((r && r.id) || '')); const uid = k ? k[1] : ''; return (Array.isArray(r && r.orders) ? r.orders : []).map((o) => ({ ...o, _uid: uid, compte: login.get(uid) || uid })); });
  // (12 déc., lot chiffres-alignes) LA population des achats de l'écran Achats (`achatsRetenus`, src/achatsRetenus.js) :
  // sans les TRANSFERTS entre ses comptes (la transaction est aussi une de SES ventes), sans les achats qu'il a masqués,
  // avec les achats IMPORTÉS (fichier, Kops). Ses ventes : celles de la coque, sinon relues projetées ; pas sues
  // ⇒ aucun transfert écarté et c'est NOMMÉ dans ce qui manque (`_ventesTxPasSu`).
  const [ventesTx, imp] = await Promise.all([txVentesRegistre(), lireAchatsImportes().catch(() => null)]);
  const out = achatsRetenus(captes, { ventesTx, masques: achatsMasques(), importes: imp })
    .map((o) => (o && o._importe && o._uid == null ? { ...o, _uid: String((o._acc && o._acc.vinted_user_id) || ''), compte: String((o._acc && o._acc.login) || '') } : o));
  if (ventesTx === null) out._ventesTxPasSu = true;
  // (1er déc., tout-compter — Julien : « comptabilise toutes les ventes, les achats ») Les achats LEBONCOIN (`lbc_ventes`,
  // côté acheteur `isSeller === false`) et VESTIAIRE (`vc_achats`), projetés, sous LA forme de la feuille « Relier un achat »
  // (`achatsAutresPourRelier`). Portés À CÔTÉ des achats Vinted (`_autres`) : `null` = pas lus (le registre le NOMME).
  // (1er déc., tout-compter-2) + ses achats eBAY, rangés par le serveur (`ebay_achats{suffixe}`, chaque compte actif, PROJETÉS) :
  // un compte illisible ⇒ « eBay » nommé dans ce qui manque (jamais compté vide).
  const [lbc, vc, eb] = await Promise.all([
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_ventes&select=ventes:data->ventes`).catch(() => null),
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_achats&select=achats:data->achats`).catch(() => null),
    lireEbayTous('ebay_achats', 'achats:data->achats', 'achats').catch(() => null),
  ]);
  const lbcAchats = Array.isArray(lbc) ? Object.values((lbc[0] && lbc[0].ventes) || {}) : null;
  const vcAchats = Array.isArray(vc) ? ((vc[0] && vc[0].achats) || {}) : null;
  const ebayAchats = eb && !eb.illisibles.length ? eb.items : null;
  const brutLbc = new Map((lbcAchats || []).filter((x) => x && x.txId != null).map((x) => ['lbc:' + String(x.txId).trim(), x]));
  out._autres = {
    achats: achatsAutresPourRelier({ lbcAchats, vcAchats, ebayAchats, annulee: lbcAnnulee }).map((o) => ({ ...o, _brut: brutLbc.get(String(o.transaction_id)) || null })),
    manque: [...(lbcAchats ? [] : ['Leboncoin']), ...(vcAchats ? [] : ['Vestiaire']), ...(ebayAchats ? [] : ['eBay'])],
  };
  return out;
};
// Le registre des achats d'une période : UNE écriture pour la carte « Registres » et
// « Exporter pour mon comptable » (9 nov.) — mêmes fiches, mêmes reçus, mêmes comptes écartés.
const registreAchatsDe = ({ achats, recus, periode, panelOff }) => {
  const hAcc = comptesHorsTotauxLus(load);
  const delies = load('vrm_recus_delies', {}) || {};
  const index = indexRecusParTransaction(Array.isArray(recus) ? recus.filter((r) => !(r && r.id && delies[r.id])) : recus, (r) => ventilationRecuAchat(r && r.texte).trouve);
  let fiches = null; try { fiches = load('vinted_annonce_numeros', {}) || {}; } catch (_) { fiches = null; }
  // (5 nov.) Les achats en gros (Achats → Fournisseurs) : UNE ligne chacun, par
  // leur total + frais, lus par LA règle du registre (`lireRegistre`).
  // (10 nov., lot BH) Un achat hors plateforme masqué comme DOUBLE d'un autre n'est pas compté deux fois.
  return registreDesAchats({ achats: avecRemboursementsPublies(achats), hors: horsVisibles(load('vinted_offvinted_buys', []) || [], load(CLE_HORS_MASQUES, []) || []), fiches, periode,
    // (12 déc., chiffres-alignes) le reçu de CET achat par SON n°, sinon le total d'un achat IMPORTÉ (Kops, fichier).
    ventilationDe: (tx, o) => { const r = tx ? index.get(String(tx)) : null; return (r ? ventilationRecuAchat(r.texte) : null) || ventilationImport(o); },
    // (24 déc., compta-juste-2, 163) le moyen de paiement lu sur le reçu de CET achat (par SON n°), juste au centime sur son « Montant payé ».
    moyenDe: (tx, vent) => { const r = tx ? index.get(String(tx)) : null; return r ? moyenPaiementRecu(r.texte, { paye: vent && Number.isSafeInteger(vent.paye) ? vent.paye : null }) : null; },
    exclu: (o) => compteEcarteChoix(o && o._uid, hAcc, panelOff || {}), montantHors: prixAchatHorsNombre, sourceHors: libelleSourceAchat,
    gros: lireRegistre(load(CLE_FOURNISSEURS, null)), cleNum,
    // (1er déc., tout-compter) Leboncoin et Vestiaire : un compte qu'il a écarté (Paramètres → Plateformes → Mes comptes) n'entre pas
    // (son choix seul : l'offre Solo borne les comptes VENDEURS, jamais les achats).
    autres: (achats && achats._autres && achats._autres.achats) || [], autresManque: achats && achats._autres ? achats._autres.manque : [],
    excluAutre: excluAutreDe(load(CLE_COMPTES_EXCLUS, {}), null),
    manque: [...(recus === null ? ['reçus d’achat'] : []), ...(achats && achats._ventesTxPasSu ? ['ventes (transferts entre tes comptes)'] : [])] });
};
// Les recettes d'une période : la carte « Registres » et l'export comptable (même lecture).
const recettesDe = ({ calc, periode, versements, lbcVentes, ebayCommandes, ventesVcER }) => {
  const rel = lireReleveVentes();
  const parId = new Map();
  for (const l of ((rel && rel.l) || [])) if (Array.isArray(l)) parId.set(l[0] === 'Vinted' ? 'vinted:' + l[2] : String(l[2]), l);
  const compteAutre = new Map();
  for (const v of ((lbcVentes && lbcVentes.ventes) || [])) if (v && v.txId) compteAutre.set('lbc:' + v.txId, compteDeVente('leboncoin', v) || '');
  for (const o of (Array.isArray(ebayCommandes) ? ebayCommandes : [])) if (o && o.orderId) compteAutre.set('ebay:' + o.orderId, compteDeVente('ebay', o) || '');
  for (const v of (ventesVcER || [])) if (v && v.id) { const c = compteDeVente('vestiaire', v); compteAutre.set('vestiaire:' + v.id, c && c !== '-' ? c : ''); }
  const parLigne = new Map([...calc.decl.lignes, ...(calc.decl.aDater || [])].filter((l) => l && l.o).map((l) => [String(l.id), l.o]));
  const compteDe = (id) => { const o = parLigne.get(id); if (o && o._acc) return o._acc.login || String(o._acc.vinted_user_id || ''); const r = parId.get(id); return (r && r[1]) || compteAutre.get(id) || ''; };
  const numDe = (id) => { const r = parId.get(id); return (r && r[8]) || ''; };
  return livreDesRecettes({ decl: calc.decl, periode, numDe, compteDe, manque: [...calc.manque, ...(versements === null ? ['dates de réception Vinted'] : [])] });
};
const Z_REGISTRES = 19100;   // (17 déc., D2) au-dessus d'une feuille natif (19000), sous une confirmation (Z_CONFIRMATION 20000)
function RegistresCarte({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts }) {
  const designV2 = useDesignV2();   // (17 nov., AIR) « Voir » + « ⋯ » au lieu de trois boutons serrés
  const [menuReg, setMenuReg] = React.useState(null);
  const { calc, versements } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, comparer: true });
  const ventesVcER = useVentesVestiaire();
  const an = new Date().getFullYear();
  const periodes = React.useMemo(() => [String(an), String(an - 1), ...ymListe(13)], [an]);
  const [periode, setPeriode] = React.useState(String(an));
  // Achats : undefined en cours · null pas su · tableau lu. Reçus : idem (un reçu pas lu ⇒ « article seul »).
  const [achats, setAchats] = React.useState(undefined);
  const [recus, setRecus] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    lireAchatsRegistre().then((a) => { if (!mort) setAchats(a); }).catch(() => { if (!mort) setAchats(null); });
    fetchEmailAchats().then((r) => { if (!mort) setRecus(recusAchatDe(r)); }).catch(() => { if (!mort) setRecus(null); });
    return () => { mort = true; };
  }, []);
  const [enCours, setEnCours] = React.useState('');
  // Un achat en gros, un rattachement, une fiche reliée changés (ici ou sur un
  // autre appareil) : le registre des achats se relit.
  const [ticAchats, setTicAchats] = React.useState(0);
  React.useEffect(() => { const f = (e) => { const k = e && e.detail && e.detail.k; if (k === CLE_FOURNISSEURS || k === 'vinted_annonce_numeros' || k === 'vinted_offvinted_buys' || k === CLE_HORS_MASQUES) setTicAchats((t) => t + 1); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  // (27 déc., audit « chiffres ») Le reste de la page (« Reçu », montant à déclarer, seuils) lit la ligne publiée : un calcul frais, entier et
  // différent la fait refaire, et ce total attend qu'elle arrive — jamais deux « reçu » différents sur la même page.
  const lignePub = useLigneUrssaf();
  const [ticPub, setTicPub] = React.useState(0);
  React.useEffect(() => { const f = () => setTicPub((t) => t + 1); window.addEventListener('vrm:argent-perime-fini', f); return () => window.removeEventListener('vrm:argent-perime-fini', f); }, []);
  const [refait, setRefait] = React.useState(false);
  React.useEffect(() => {
    const frais = calc.etat === 'lu' && calc.entier && !calc.attente && versements && calc.declCompare ? recuParMois(calc.declCompare.lignes, ymDeTs) : null;
    setRefait(!!frais && !!lignePub && recuDiffere(frais, lignePub.recu) && signalerArgentPerime());
  }, [calc, versements, lignePub, ticPub]);
  const recettes = React.useMemo(() => {
    if (refait) return undefined;
    if (calc.etat !== 'lu') return calc.etat === 'passu' ? null : undefined;
    if (versements === undefined) return undefined;   // (27 nov.) dates de réception en lecture : aucune vente Vinted datée encore, jamais « 0 »
    return recettesDe({ calc, periode, versements, lbcVentes, ebayCommandes, ventesVcER });
  }, [refait, calc, periode, versements, lbcVentes, ebayCommandes, ventesVcER]);
  const registreAchats = React.useMemo(() => (achats === undefined ? undefined : registreAchatsDe({ achats, recus, periode, panelOff })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [achats, recus, periode, panelOff, ticAchats]);
  // (11 nov., lot livre-registre) Les mentions obligatoires LUES par identité, au besoin
  // (feuille ouverte ou export) : pseudos des transactions Vinted (projection), factures Pro
  // de CETTE vente, factures d'achat jointes. Pas lu ⇒ « Particulier » et le manque dit.
  const [vue, setVue] = React.useState(null);
  const [extras, setExtras] = React.useState({});
  const extrasRef = React.useRef(new Map());
  const cleExtras = `${periode}:${recettes ? recettes.n + '/' + recettes.horsPeriode.length : '-'}:${registreAchats ? registreAchats.n + '/' + registreAchats.horsPeriode.length : '-'}`;
  const chargerExtras = React.useCallback(() => {
    const k = cleExtras;
    if (extrasRef.current.has(k)) return extrasRef.current.get(k);
    const lignes = [...(recettes ? [...recettes.lignes, ...recettes.horsPeriode] : []), ...(registreAchats ? [...registreAchats.lignes, ...registreAchats.horsPeriode] : [])];
    const pr = (async () => {
      const ids = idsTxLignes(lignes);
      const [pseudos, rowsFac, jointes] = await Promise.all([
        ids.length ? lirePseudosTx(ids, { lireTout }) : Promise.resolve(new Map()),
        lireTout(`id=like.email_invoice_*&select=${SELECT_FACTURES_REGISTRE}`, { strict: true }).catch(() => null),
        lireFactures({ fetch: (...a) => fetch(...a), url: SUPABASE_URL, auth: sbAuth }),
      ]);
      const x = { pseudos, factures: facturesParVente(rowsFac), jointes };
      setExtras((e) => ({ ...e, [k]: x }));
      return x;
    })().catch(() => { extrasRef.current.delete(k); return { pseudos: null, factures: null, jointes: null }; });
    extrasRef.current.set(k, pr);
    return pr;
  }, [cleExtras, recettes, registreAchats]);
  React.useEffect(() => { if (vue && recettes !== undefined && registreAchats !== undefined) chargerExtras(); }, [vue, recettes, registreAchats, chargerExtras]);
  const recuTx = React.useMemo(() => {
    if (!Array.isArray(recus)) return null;
    const delies = load('vrm_recus_delies', {}) || {};
    return indexRecusParTransaction(recus.filter((r) => !(r && r.id && delies[r.id])), () => false);
  }, [recus]);
  const completer = React.useCallback((type, ex) => {
    if (type === 'recettes') return recettes ? completerRecettes(recettes, { pseudos: ex ? ex.pseudos : null, factures: ex ? ex.factures : null }) : recettes;
    return registreAchats ? completerAchats(registreAchats, { pseudos: ex ? ex.pseudos : null, recuDe: (tx) => !!(recuTx && recuTx.has(String(tx))), facturesJointes: ex ? ex.jointes : null }) : registreAchats;
  }, [recettes, registreAchats, recuTx]);
  const exCourant = extras[cleExtras];
  const complets = React.useMemo(() => ({ recettes: completer('recettes', exCourant), achats: completer('achats', exCourant) }), [completer, exCourant]);
  const exporter = async (type, forme) => {
    if (enCours || !(type === 'recettes' ? recettes : registreAchats)) return;
    setEnCours(type + forme);
    try {
      const ex = await chargerExtras();
      const R = completer(type, ex);
      const maintenant = Date.now();
      let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
      const entreprise = ent && String(ent.nom || '').trim() ? { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim() } : null;
      if (forme === 'csv') telechargerFichier(new Blob([csvConforme(R, { entreprise, maintenant })], { type: 'text/csv;charset=utf-8' }), nomFichierConforme(R, 'csv', maintenant), 'text/csv;charset=utf-8');
      else if (forme === 'xlsx') telechargerFichier(new Blob([xlsxClasseur(feuillesConformes(R, { entreprise, maintenant }), { titre: nomFichierConforme(R, 'xlsx', maintenant), quand: new Date(maintenant) })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nomFichierConforme(R, 'xlsx', maintenant), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      else telechargerFichier(new Blob([await pdfConforme(R, { entreprise, maintenant })], { type: 'application/pdf' }), nomFichierConforme(R, 'pdf', maintenant), 'application/pdf');
    } catch (err) { toast(tr('td.registrePasCree', { msg: (err && err.message) || err })); }
    setEnCours('');
  };
  const ligne = (type, nom, R) => (
    <div className="vrm-registre" data-registre={type} data-registre-etat={R === undefined ? 'encours' : R === null ? 'passu' : 'lu'}
      data-registre-n={R ? R.n : ''} data-registre-total={R ? String(Math.round(R.total * 100)) : ''} data-registre-sans-montant={R ? R.sansMontant : ''}
      data-registre-partiel={R ? (R.complet ? '0' : '1') : ''} data-registre-hors={R ? R.horsPeriode.length : ''}
      data-registre-gros={R && R.type === 'achats' ? R.nGros : ''} data-registre-a-verifier={R && R.type === 'achats' ? R.aVerifier : ''}
      style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '12px 0', borderTop: `1px solid ${C.border}` }}>
      <span style={{ flex: '1 1 160px', minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: C.text }}>{nom}</span>
        <span className="vrm-display" style={{ display: 'block', fontSize: 13, color: C.muted, fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>
          {R === undefined ? '…' : R === null ? '—' : `${R.n} · ${R.complet ? '' : 'au moins '}${fmt(R.total)}${R.type === 'achats' && R.nGros ? ` · dont ${R.nGros} achat${R.nGros > 1 ? 's' : ''} en gros` : ''}`}
          {R && R.type === 'achats' && R.aVerifier ? <span data-registre-a-verifier-txt="" style={{ color: C.warn }}>{trj('compta.verifierAussiDans', { aVerifier: R.aVerifier })}</span> : null}
        </span>
      </span>
      {designV2 ? (
        // (17 nov., nouveau design · AIR) Trois boutons serrés ⇒ UN geste « Voir » + « ⋯ » (PDF, Tableur) : les mêmes exports.
        <span className="v2-registre-gestes">
          <Bouton variante="secondaire" data-registre-voir={type} disabled={R === undefined} onClick={() => setVue(type)}>{tr('registres.voir')}</Bouton>
          <BoutonIconeV2 icone={<Icon name="more" size={22}/>} label={tr('v2.reg.exporter', { nom: String(nom) })} onClick={() => setMenuReg(type)} attrs={{ 'data-registre-plus': type, 'aria-haspopup': 'dialog' }}/>
        </span>
      ) : (
      <span style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
        <Bouton variante="secondaire" icone="doc" data-registre-pdf={type} aria-label={tr('compta.telechargerPdf', { nom: String(nom) })} title={tr('compta.telechargerPdf', { nom: String(nom) })} disabled={!R || !!enCours} onClick={() => exporter(type, 'pdf')}>{enCours === type + 'pdf' ? '…' : 'PDF'}</Bouton>
        <Bouton variante="secondaire" icone="save" data-registre-csv={type} aria-label={tr('compta.telechargerTableur', { nom: String(nom) })} title={tr('compta.telechargerTableurExcel', { nom: String(nom) })} disabled={!R || !!enCours} onClick={() => exporter(type, 'csv')}>{enCours === type + 'csv' ? '…' : tr('compta.tableur')}</Bouton>
        <Bouton variante="secondaire" data-registre-voir={type} disabled={R === undefined} onClick={() => setVue(type)}>{tr('registres.voir')}</Bouton>
      </span>
      )}
    </div>
  );
  return (
    <Card><div className="vrm-registres" data-registres={periode}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
        <span data-titre-section="" style={{ fontSize: 15, fontWeight: 600, color: C.text, letterSpacing: -0.15, flex: '1 1 auto' }}>{tr('compta.registres')}</span>
        <select aria-label={tr('compta.periodeRegistres')} data-registres-periode="" value={periode} onChange={(e) => setPeriode(e.target.value)} style={{ height: 44, borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, color: C.text, fontSize: 15, padding: '0 10px', fontFamily: 'inherit' }}>
          {periodes.map((p) => <option key={p} value={p}>{p.length === 4 ? p : libelleYm(p)}</option>)}
        </select>
      </div>
      {ligne('recettes', tr('compta.livreRecettes'), recettes)}
      {ligne('achats', tr('compta.registreAchats'), registreAchats)}
      {/* (17 déc., ci-vrai-design D2) Au téléphone, la carte vit DANS la feuille « Déclaration » (src/natif/Feuille.jsx, couche 19000) :
          à 2000, ce menu s'ouvrait SOUS elle et « Tableur » tombait sur la carte derrière. Au-dessus des feuilles, sous les confirmations (20000). */}
      {designV2 && menuReg ? <SheetShell onClose={() => setMenuReg(null)} maxWidth={420} z={Z_REGISTRES} titre={menuReg === 'recettes' ? tr('compta.livreRecettes') : tr('compta.registreAchats')} data-registre-menu={menuReg}>
        <div className="vrm-fiche-menu" onClickCapture={(ev) => { const b = ev.target && ev.target.closest && ev.target.closest('button'); if (b) setTimeout(() => setMenuReg(null), 0); }}>
          <button type="button" data-registre-pdf={menuReg} disabled={!(menuReg === 'recettes' ? recettes : registreAchats) || !!enCours} onClick={() => exporter(menuReg, 'pdf')}><Icon name="doc" size={16}/>{tr('v2.reg.pdf')}</button>
          <button type="button" data-registre-csv={menuReg} disabled={!(menuReg === 'recettes' ? recettes : registreAchats) || !!enCours} onClick={() => exporter(menuReg, 'csv')}><Icon name="save" size={16}/>{tr('compta.tableur')}</button>
        </div>
      </SheetShell> : null}
      {vue && <RegistresVue z={Z_REGISTRES} type={vue} setType={setVue} periode={periode} setPeriode={setPeriode} periodes={periodes} registres={complets}
        onClose={() => setVue(null)} exporter={(R, forme) => exporter(R.type, forme)} enCours={enCours} />}
    </div></Card>
  );
}
// ── (9 nov.) « EXPORTER POUR MON COMPTABLE » (src/exportComptable.js) ──────────
// Une période (mois, trimestre, année) ⇒ un tableur (CSV pour Excel) et un PDF d'une
// page. AUCUNE règle ici : les ventes = `recettesDe` (le livre des recettes, la même
// lecture que « Registres »), les achats = `registreAchatsDe`, le CA déclaré = la ligne
// publiée par Ventes et `montantPeriodeUrssaf` (la carte « Prochaine déclaration »),
// l'URSSAF = `aPayerUrssaf` pour un micro-entrepreneur seulement (`useRegimeFiscal`).
// Rien n'est lu tant qu'il n'a pas ouvert la carte (« Préparer »).
function ExportComptableCarte(props) {
  const [ouvert, setOuvert] = React.useState(false);
  // (11 nov.) « Clôturer l'année » → « Export pour ton comptable » : la carte s'ouvre sur l'année
  // demandée (rien n'est lu ni téléchargé avant son clic sur Tableur / PDF).
  const [periodeVoulue, setPeriodeVoulue] = React.useState('');
  React.useEffect(() => {
    const f = () => { const p = DEMANDE_COMMANDE.exportPeriode; if (p && /^\d{4}(-\d{2})?$/.test(p)) { DEMANDE_COMMANDE.exportPeriode = ''; setPeriodeVoulue(p); setOuvert(true); } };   // (15 nov.) + un mois (« Pour ton comptable » du bilan)
    f(); window.addEventListener('vrm:export-comptable', f); return () => window.removeEventListener('vrm:export-comptable', f);
  }, []);
  return (
    <Card><div className="vrm-export-comptable" data-export-comptable={ouvert ? 'ouvert' : 'ferme'}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          {/* (15 déc.) Sous le titre « Pour ton comptable », la carte ne redit pas « Pour mon comptable » : un titre, une fois. */}
          {props.sansTitre ? null : <div data-titre-section="" style={{ display: 'block', fontSize: 15, fontWeight: 600, color: C.text, letterSpacing: -0.15 }}>{tr('compta.monComptable')}</div>}
          <div data-export-comptable-sous="" style={{ display: 'block', fontSize: props.sansTitre ? 15 : 13, color: props.sansTitre ? C.text : C.muted, marginTop: props.sansTitre ? 0 : 2 }}>{tr('compta.zipTableurRecap')}</div>
        </div>
        {!ouvert && <Bouton variante="secondaire" icone="doc" data-export-preparer="" onClick={() => setOuvert(true)}>{tr('compta.preparer')}</Bouton>}
      </div>
      {ouvert && <ExportComptableCorps key={periodeVoulue || 'x'} {...props} anneeVoulue={periodeVoulue} />}
    </div></Card>
  );
}
// (29 nov., lot achats-plus) LES JUSTIFICATIFS D'ACHAT DU MOIS, EN UN PDF (src/justificatifsAchat.js) : un reçu par achat Vinted
// du mois, relié par SON n° de transaction ; la couverture dite (« N reçus sur M achats »), chaque manque nommé. Lecture seule ;
// sans abonnement, l'aperçu arrête tout clic (src/abonnement/apercu.js). Comptes écartés et reçus « déliés » par lui : dehors.
// (15 déc., mentor) Les achats de Factures pour le résumé du conseiller : ceux des comptes gardés (un compte masqué n'entre nulle part).
const lireAchatsResumeRecus = () => lireAchatsRegistre().then((a) => { if (!Array.isArray(a)) return a; const h = new Set((load('vinted_accounts_hidden', []) || []).map(String)); return a.filter((o) => !compteEcarteChoix(o && o._uid, h, {})); });
function JustificatifsMois({ achats, recus, periode, panelOff }) {
  const j = React.useMemo(() => {
    if (!Array.isArray(achats) || !Array.isArray(recus)) return achats === undefined || recus === undefined ? undefined : null;
    const hAcc = comptesHorsTotauxLus(load);
    const delies = load('vrm_recus_delies', {}) || {};
    return justificatifsDuMois({ achats: achats.filter((o) => !compteEcarteChoix(o && o._uid, hAcc, panelOff || {})), recus: recus.filter((r) => !(r && r.id && delies[r.id])), ym: periode });
  }, [achats, recus, periode, panelOff]);
  const [enCours, setEnCours] = React.useState(false);
  const [fin, setFin] = React.useState('');
  React.useEffect(() => { setFin(''); }, [periode]);
  const faire = async () => {
    if (!j || !j.m || enCours) return;
    setEnCours(true); setFin('');
    try {
      let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
      const acheteur = ent && String(ent.nom || '').trim() ? { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim(), adresse: String(ent.adresse || '').trim() } : null;
      const octets = await pdfJustificatifsMois(j, { acheteur, ventiler: (t) => ventilationRecuAchat(t), compteDe: (o) => String((o && o.compte) || ''), etabliLe: new Date().toLocaleDateString(localeCourante()) });
      telechargerFichier(new Blob([octets], { type: 'application/pdf' }), nomFichierJustificatifs(periode), 'application/pdf');
      setFin('ok');
    } catch (err) { setFin('ko'); }
    setEnCours(false);
  };
  return (
    <div className="vrm-justificatifs-mois" data-justificatifs-mois={periode} data-justificatifs-n={j ? j.n : ''} data-justificatifs-m={j ? j.m : ''} data-justificatifs-etat={j === undefined ? 'encours' : j === null ? 'passu' : 'lu'}
      style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{tr('ap.just.titre')}</div>
      <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
        {j === undefined ? tr('ap.just.lecture') : j === null ? tr('ap.just.pasLu') : !j.m ? tr('ap.just.aucun') : tr('ap.just.couverture', { n: j.n, m: j.m })}
      </div>
      {j && j.manque.length ? <div data-justificatifs-manque={j.manque.length} style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{tr('ap.just.manque', { x: j.manque.slice(0, 3).map((x) => (x.titre ? `${x.titre} (n° ${x.tx})` : `n° ${x.tx}`)).join(' · ') + (j.manque.length > 3 ? ` … +${j.manque.length - 3}` : '') })}</div> : null}
      <Bouton variante="secondaire" icone="doc" data-justificatifs-pdf="" disabled={!j || !j.m || enCours} onClick={faire} style={{ marginTop: 10, width: '100%' }}>{enCours ? '…' : tr('ap.just.bouton')}</Bouton>
      {fin === 'ko' ? <div role="status" data-justificatifs-fin="ko" style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{tr('ap.just.pasLu')}</div> : fin === 'ok' ? <span data-justificatifs-fin="ok" hidden/> : null}
    </div>
  );
}
function ExportComptableCorps({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, anneeVoulue = '' }) {
  const { calc, versements } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts });
  const ventesVcER = useVentesVestiaire();
  const ligne = useLigneUrssaf();
  const PCx = usePrecompte();   // (31 déc.) ce que les plateformes ont déjà prélevé sur la période
  const regime = useRegimeFiscal();
  // (11 nov.) Défaut : le dernier mois BOUCLÉ ; changer de type choisit la dernière période bouclée.
  // (11 nov.) « Clôturer l'année » → l'export s'ouvre sur l'année demandée (`anneeVoulue`).
  const anneeOk = anneeVoulue && periodesExport('annee').includes(anneeVoulue) ? anneeVoulue : '';
  const moisOk = anneeVoulue && periodesExport('mois').includes(anneeVoulue) ? anneeVoulue : '';   // (15 nov.) le mois du bilan
  const [type, setTypeBrut] = React.useState(anneeOk ? 'annee' : 'mois');
  const choix = React.useMemo(() => periodesExport(type), [type]);
  const [periode, setPeriode] = React.useState(() => anneeOk || moisOk || periodeBouclee('mois'));
  const setType = (t) => { setTypeBrut(t); setPeriode(periodeBouclee(t)); };
  React.useEffect(() => { if (!choix.includes(periode)) setPeriode(periodeBouclee(type)); }, [choix, periode, type]);
  const [achats, setAchats] = React.useState(undefined);
  const [recus, setRecus] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    lireAchatsRegistre().then((a) => { if (!mort) setAchats(a); }).catch(() => { if (!mort) setAchats(null); });
    fetchEmailAchats().then((r) => { if (!mort) setRecus(recusAchatDe(r)); }).catch(() => { if (!mort) setRecus(null); });
    return () => { mort = true; };
  }, []);
  // (10 nov., lot AN) Les factures d'achat jointes (liste sans contenu) : mentionnées sur leur ligne d'achat ; pas lues ⇒ aucune mention.
  const [facturesJointes, setFacturesJointes] = React.useState(null);
  React.useEffect(() => { let mort = false; lireFactures({ fetch: (...a) => fetch(...a), url: SUPABASE_URL, auth: sbAuth }).then((m) => { if (!mort) setFacturesJointes(m); }); return () => { mort = true; }; }, []);
  // (27 nov., lot compta-export) Le relevé de Ventes (prix de vente, prix d'achat, frais notés, par identité) : pas
  // publié ⇒ null (les colonnes disent « — » et le récap le nomme).
  const [releveV, relevePret] = useLigneSynchro('vrm_stats_ventes', lireReleveVentes);
  const pret = calc.etat !== 'encours' && achats !== undefined && recus !== undefined && regime !== undefined && relevePret && versements !== undefined;   // (27 nov.) dates de réception encore en lecture ⇒ aucune vente Vinted n'est datée : on attend, jamais « 0 vente »
  const D = React.useMemo(() => {
    if (!pret) return undefined;
    const recettes = calc.etat === 'lu' ? recettesDe({ calc, periode, versements, lbcVentes, ebayCommandes, ventesVcER }) : null;
    const registre = registreAchatsDe({ achats, recus, periode, panelOff });
    // La référence de l'achat d'une vente : les achats de l'année de la période et de celle d'avant (le même registre).
    const an = Number(String(periode).slice(0, 4));
    const achatsRef = [String(an), String(an - 1)].flatMap((p) => { const r = registreAchatsDe({ achats, recus, periode: p, panelOff }); return r ? r.lignes : []; });
    // (23 nov., lot export-comptable) + les dépenses notées : la ligne de Comptabilité (`vrm_compta`, la même que « + Dépense ») ;
    // illisible ⇒ null (« dépenses pas lues », jamais 0). Jamais notée ⇒ {} (lue : aucune dépense).
    let compta = null;
    try { const c = load('vrm_compta', null); compta = c == null ? {} : (typeof c === 'object' && !Array.isArray(c) ? c : null); } catch (_) { compta = null; }
    return donneesExportComptable({ periode, recettes, achats: registre, ligne, regime, taux: tauxUrssaf(moisDePeriode(periode)[0]), montantPeriode: montantPeriodeUrssaf, aPayer: aPayerUrssaf, libelleRegime, factures: facturesJointes, compta, releve: releveV && Array.isArray(releveV.l) ? releveV.l : null, achatsRef, precompte: precomptePour({ ligne, ...PCx.ctx })(moisDePeriode(periode)) });
  }, [PCx.ctx, pret, calc, periode, versements, lbcVentes, ebayCommandes, ventesVcER, achats, recus, panelOff, ligne, regime, facturesJointes, releveV]);
  const [enCours, setEnCours] = React.useState('');
  const telecharger = async (forme) => {
    if (!D || enCours) return;
    if (lectureSeuleActive()) { toast(EXPORT_FERME); return; }   // (11 déc., confiance-argent) sans abonnement : aucun export (§3), pas seulement l'écran voilé
    setEnCours(forme);
    try {
      let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
      const d = ent && String(ent.nom || '').trim() ? { ...D, entreprise: { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim() } } : D;
      if (forme === 'csv') telechargerFichier(new Blob([csvExportComptable(d)], { type: 'text/csv;charset=utf-8' }), nomFichierExport(periode, 'csv'), 'text/csv;charset=utf-8');
      // (27 nov., lot compta-export) Le tableau PLAT pour Pennylane, Tiime, Indy : une ligne d'en-tête, une ligne par vente.
      else if (forme === 'import') telechargerFichier(new Blob([csvImportComptable(d)], { type: 'text/csv;charset=utf-8' }), nomFichierImport(periode), 'text/csv;charset=utf-8');
      else telechargerFichier(new Blob([await pdfExportComptable(d)], { type: 'application/pdf' }), nomFichierExport(periode, 'pdf'), 'application/pdf');
      accompagner('export.comptable', { vars: { nom: forme === 'import' ? nomFichierImport(periode) : nomFichierExport(periode, forme) } }).fini();
    } catch (err) { accompagner('export.comptable').echec(err, { reessayer: () => telecharger(forme) }); }
    setEnCours('');
  };
  // (11 nov.) LE ZIP, en un clic : justificatifs lus au clic, puis partage natif sinon téléchargement.
  const [retourZip, setRetourZip] = React.useState(null);
  React.useEffect(() => { setRetourZip(null); }, [periode]);
  const preparerZip = async () => {
    if (!D || enCours) return;
    if (lectureSeuleActive()) { toast(EXPORT_FERME); return; }   // (11 déc.) idem pour le zip « Pour mon comptable »
    setEnCours('zip'); setRetourZip(null);
    try {
      let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
      const d = ent && String(ent.nom || '').trim() ? { ...D, entreprise: { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim() } } : D;
      const j = await lireJustificatifs(d, {
        lireTout,
        lireFactureAchat: (cle) => lireContenuFacture(cle, { fetch: (...a) => fetch(...a), url: SUPABASE_URL, auth: sbAuth }),
        pdfFacture: async (c) => (await import('../facturePro/pdf.js')).pdfFacture(c),
      });
      const z = await zipExportComptable(d, j);
      const fin = await partagerOuTelecharger(z.octets, z.nom, { telecharger: telechargerFichier });
      setRetourZip({ fin, nom: z.nom, n: z.fichiers.length, ventes: j.ventes.length, achats: j.achats.length, manque: j.manque });
    } catch (err) { setRetourZip({ fin: 'ko', raison: (err && err.message) || String(err) }); }
    setEnCours('');
  };
  // Le libellé dit ce qui va se passer : feuille de partage si le navigateur sait partager un fichier.
  const partageable = React.useMemo(() => { try { return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof File === 'function' && navigator.canShare({ files: [new File([new Uint8Array(1)], 'x.zip', { type: 'application/zip' })] }); } catch (_) { return false; } }, []);
  const cv = D ? couvertureExport(D) : [];
  const cts = (x) => (x == null ? '' : String(Math.round(x * 100)));
  return (
    <div style={{ marginTop: 12 }} data-export-periode={periode} data-export-etat={D === undefined ? 'encours' : 'lu'}
      data-export-ca={D ? cts(D.caDeclare) : ''} data-export-urssaf={D ? cts(D.urssaf) : ''} data-export-ventes-total={D ? cts(D.totalVentes) : ''}
      data-export-ventes-n={D && D.nVentes != null ? D.nVentes : ''} data-export-achats-n={D && D.nAchats != null ? D.nAchats : ''}
      data-export-sans-cout={D && D.sansCout != null ? D.sansCout : ''} data-export-adater={D && D.nADater != null ? D.nADater : ''}
      data-export-benefice={D ? cts(D.beneficeVentes) : ''} data-export-benefice-n={D && D.nBenefice != null ? D.nBenefice : ''} data-export-hors-euro={D && D.nHorsEuro != null ? D.nHorsEuro : ''}>
      <Segmente label={tr('compta.periodeExport')} value={type} onChange={setType} options={TYPES_PERIODE.map(([v, l]) => ({ v, l, data: { 'data-export-type': v } }))} />
      <select aria-label={tr('stats.periode')} data-export-choix="" value={periode} onChange={(e) => setPeriode(e.target.value)} style={{ marginTop: 10, width: '100%', height: 44, borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, color: C.text, fontSize: 15, padding: '0 10px', fontFamily: 'inherit' }}>
        {choix.map((p) => <option key={p} value={p}>{libellePeriode(p)}</option>)}
      </select>
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 0 }}>
        {D === undefined ? <div style={{ fontSize: 13, color: C.muted, padding: '8px 0' }}>{tr('compta.jeLisVentes')}</div>
          : resumeExport(D).map(([k, v, cle]) => (
            <div key={cle} data-export-ligne={cle} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: `1px solid ${C.border}`, fontSize: 15 }}>
              <span style={{ color: C.muted }}>{k}</span><span className="vrm-display" style={{ color: C.text, fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{v}</span>
            </div>))}
      </div>
      {cv.length > 0 && <ul data-export-manque={cv.length} style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{cv.map((c) => <li key={c}>{c}</li>)}</ul>}
      <Bouton variante="primaire" icone="archive" data-export-zip="" data-export-zip-voie={partageable ? 'partage' : 'telechargement'} disabled={!D || !!enCours} onClick={preparerZip} style={{ marginTop: 12, width: '100%' }} title={tr('compta.tableurRecapPdf')}>{enCours === 'zip' ? tr('compta.jePrepareZip') : partageable ? tr('compta.partagerZip') : tr('compta.telechargerZip')}</Bouton>
      {!retourZip && D ? <AccAvant geste="export.comptable"/> : null}
      {retourZip && <p role="status" data-export-zip-fin={retourZip.fin} {...(retourZip.fin === 'ko' ? { 'data-acc-echec': 'export.comptable' } : retourZip.fin === 'annule' ? {} : { 'data-acc-apres': 'export.comptable' })} data-export-zip-manque={retourZip.manque ? retourZip.manque.length : ''} style={{ margin: '8px 0 0', fontSize: 13, color: retourZip.fin === 'ko' ? C.warn : C.muted, lineHeight: 1.5 }}>
        {retourZip.fin === 'ko' ? <AccEchec geste="export.comptable" erreur={retourZip.raison} onReessayer={preparerZip}/>
          : retourZip.fin === 'annule' ? tr('compta.partageAnnuleRien')
          : <>{retourZip.fin === 'partage' ? tr('compta.zipPartage') : tr('compta.zipTelecharge')} : {retourZip.n} {tr('compta.fichiersDont')} {retourZip.ventes} {tr('compta.factureN', { n: retourZip.ventes })} {tr('compta.vente2')} {retourZip.achats} {tr('compta.achat2')}
            {retourZip.manque.length > 0 && <span data-export-zip-absents="" style={{ display: 'block', color: C.warn }}>{trj('compta.dedans', { x: retourZip.manque.join(' · ') })}</span>}</>}
      </p>}
      <details className="vrm-repli" data-export-a-part="" style={{ marginTop: 8 }}>
        <summary style={{ fontSize: 13, color: C.muted }}>{tr('compta.fichierSeul')}</summary>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <Bouton variante="secondaire" icone="save" data-export-csv="" disabled={!D || !!enCours} onClick={() => telecharger('csv')} style={{ flex: '1 1 140px' }} title={tr('compta.fichierExcelNumbers')}>{enCours === 'csv' ? '…' : tr('compta.tableurCsv')}</Bouton>
          <Bouton variante="secondaire" icone="doc" data-export-pdf="" disabled={!D || !!enCours} onClick={() => telecharger('pdf')} style={{ flex: '1 1 140px' }}>{enCours === 'pdf' ? '…' : tr('compta.recapPdf')}</Bouton>
          {/* (27 nov., lot compta-export) Le tableau plat qu'un logiciel de compta importe (Pennylane, Tiime, Indy). */}
          <Bouton variante="secondaire" icone="save" data-export-import="" data-export-import-n={D ? lignesImport(D).length : ''} disabled={!D || !!enCours} onClick={() => telecharger('import')} style={{ flex: '1 1 140px' }} title={tr('cexp.logicielAide')}>{enCours === 'import' ? '…' : tr('cexp.logiciel')}</Bouton>
        </div>
      </details>
      {type === 'mois' ? <JustificatifsMois achats={achats} recus={recus} periode={periode} panelOff={panelOff}/> : null}
      {/* (14 nov., lot argent-prix — 115) Le lien lecture seule pour son comptable : la période choisie, réduite à la compta par le serveur. */}
      <LienComptable vue={D || null} appel={appelComptable} />
    </div>
  );
}
// ── (27 nov., lot compta-export — Julien : « Fais aussi l'export comptable pour l'URSSAF ») « POUR L'URSSAF » ──
// UNE période de déclaration, selon SON rythme enregistré (`vinted_urssaf_freq` ; pas choisi ⇒ il le choisit ici,
// jamais deviné). AUCUNE règle ici (src/exportUrssaf.js) : le montant = la ligne publiée par Ventes et
// `montantPeriodeUrssaf` (la carte « Prochaine déclaration »), la cotisation = `aPayerUrssaf` (micro seulement),
// les ventes = le livre des recettes sur `ventesDeclarables` AVEC le registre des déclarations (`avecDeclarations`).
// Rien n'est lu avant « Préparer ».
const lireRythmeUrssaf = () => rythmeChoisi(load('vinted_urssaf_freq', null));
function ExportUrssafCarte(props) {
  const [ouvert, setOuvert] = React.useState(false);
  return (
    <Card><div className="vrm-export-urssaf" data-export-urssaf={ouvert ? 'ouvert' : 'ferme'}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div data-titre-section="" style={{ display: 'block', fontSize: 15, fontWeight: 600, color: C.text, letterSpacing: -0.15 }}>{tr('cexp.urssafTitre')}</div>
          <div style={{ display: 'block', fontSize: 13, color: C.muted, marginTop: 2 }}>{tr('cexp.urssafSous')}</div>
        </div>
        {!ouvert && <Bouton variante="secondaire" icone="doc" data-urssaf-export-preparer="" onClick={() => setOuvert(true)}>{tr('compta.preparer')}</Bouton>}
      </div>
      {ouvert && <ExportUrssafCorps {...props} />}
    </div></Card>
  );
}
function ExportUrssafCorps({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts }) {
  const { calc, versements } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, avecDeclarations: true });
  const ventesVcER = useVentesVestiaire();
  const ligne = useLigneUrssaf();
  const regime = useRegimeFiscal();
  const PC = usePrecompte();   // (29 déc., revue argent n° 6) le reste après précompte, comme le guide et la prévision
  const [rythme] = useLigneSynchro('vinted_urssaf_freq', lireRythmeUrssaf);
  const choix = React.useMemo(() => periodesExportUrssaf(rythme), [rythme]);
  const [periodeBrute, setPeriode] = React.useState('');
  const periode = choix.includes(periodeBrute) ? periodeBrute : (periodeUrssafParDefaut(rythme) || '');
  const U = React.useMemo(() => {
    if (calc.etat === 'encours' || versements === undefined || regime === undefined || ligne === undefined || !rythme || !periode) return undefined;
    const recettes = calc.etat === 'lu' ? recettesDe({ calc, periode, versements, lbcVentes, ebayCommandes, ventesVcER }) : null;
    const D = donneesExportComptable({ periode, recettes, achats: null, ligne, regime, taux: tauxUrssaf(moisDePeriode(periode)[0]), montantPeriode: montantPeriodeUrssaf, aPayer: aPayerUrssaf, libelleRegime });
    const an = Number(periode.slice(0, 4));
    const precompte = precomptePour({ ligne, ...PC.ctx })(moisDePeriode(periode));
    return donneesExportUrssaf(D, { rythme, caAn: caAnneeLigne(ligne, an), seuils: seuilsDe(an), dac7: dac7ParPlateforme({ ligne, annee: an }), precompte, aPayer: aPayerUrssaf });
  }, [calc, regime, ligne, rythme, periode, versements, lbcVentes, ebayCommandes, ventesVcER, PC]);
  const [enCours, setEnCours] = React.useState('');
  const telecharger = async (forme) => {
    if (!U || enCours) return;
    setEnCours(forme);
    try {
      let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
      const u = ent && String(ent.nom || '').trim() ? { ...U, entreprise: { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim() } } : U;
      if (forme === 'csv') telechargerFichier(new Blob([csvExportUrssaf(u)], { type: 'text/csv;charset=utf-8' }), nomFichierUrssaf(periode, 'csv'), 'text/csv;charset=utf-8');
      else telechargerFichier(new Blob([await pdfExportUrssaf(u)], { type: 'application/pdf' }), nomFichierUrssaf(periode, 'pdf'), 'application/pdf');
    } catch (err) { toast(tr('cexp.pasCree', { x: String((err && err.message) || err) })); }
    setEnCours('');
  };
  const cts = (x) => (x == null ? '' : String(Math.round(x * 100)));
  // Son rythme n'est pas enregistré : il le choisit (SON clic écrit `vinted_urssaf_freq`), rien n'est deviné.
  if (!rythme) return (
    <div data-urssaf-export-etat="rythme" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{ fontSize: 15, color: C.text }}>{tr('cexp.rythmeAChoisir')}</span>
      <Segmente label={tr('compta.rythmeDeclaration')} value={null} onChange={(f) => save('vinted_urssaf_freq', f)}
        options={[{ v: 'mensuel', l: tr('cexp.parMois'), data: { 'data-urssaf-export-rythme': 'mensuel' } }, { v: 'trimestriel', l: tr('cexp.parTrimestre'), data: { 'data-urssaf-export-rythme': 'trimestriel' } }]} />
    </div>
  );
  const recopier = U ? lignesARecopier(U) : [];
  const valeur = (cle, v) => (cle === 'ligne' ? tr('cexp.ligneUrssaf') : cle === 'taux' && U.taux == null ? (U.regime == null ? tr('cexp.regimeAChoisir') : tr('cexp.nonCalcule')) : cle === 'periode' ? U.libelle : v);
  return (
    <div style={{ marginTop: 12 }} data-urssaf-export-periode={periode} data-urssaf-export-etat={U === undefined ? 'encours' : U.etat} data-urssaf-export-rythme-lu={rythme}
      data-urssaf-export-montant={U ? cts(U.montant) : ''} data-urssaf-export-partiel={U && U.partiel ? '1' : ''} data-urssaf-export-cotisation={U ? cts(U.cotisation) : ''} data-urssaf-export-taux={U && U.taux != null ? String(U.taux) : ''}
      data-urssaf-export-ventes-total={U ? cts(U.totalVentes) : ''} data-urssaf-export-ventes-n={U && U.nVentes != null ? U.nVentes : ''} data-urssaf-export-adater={U && U.nADater != null ? U.nADater : ''}
      data-urssaf-export-declares={U ? U.declares.length : ''} data-urssaf-export-ids={U && U.ventes ? U.ventes.map((v) => v.id).join(',') : ''}>
      <select aria-label={tr('cexp.periodeDeclaration')} data-urssaf-export-choix="" value={periode} onChange={(e) => setPeriode(e.target.value)} style={{ width: '100%', height: 44, borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, color: C.text, fontSize: 15, padding: '0 10px', fontFamily: 'inherit' }}>
        {choix.map((p) => <option key={p} value={p}>{libellePeriode(p)}</option>)}
      </select>
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column' }}>
        {U === undefined ? <div style={{ fontSize: 13, color: C.muted, padding: '8px 0' }}>{tr('stats.jeLisVentes')}</div>
          : recopier.map(([, v, cle]) => (
            <div key={cle} data-urssaf-export-ligne={cle} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: `1px solid ${C.border}`, fontSize: 15 }}>
              <span style={{ color: C.muted }}>{tr('cexp.l.' + cle)}</span><span className="vrm-display" style={{ color: C.text, fontWeight: cle === 'montant' || cle === 'cotisation' ? 700 : 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{valeur(cle, v)}</span>
            </div>))}
      </div>
      {U ? <div data-urssaf-export-notes="" style={{ margin: '8px 0 0', fontSize: 13, color: C.muted, lineHeight: 1.5 }}>
        {U.nVentes != null ? tr('cexp.ventesDerriere', { n: String(U.nVentes) }) : tr('cexp.ventesPasLues')}
        {U.nADater ? <> · {tr('cexp.aDaterJamais', { n: String(U.nADater) })}</> : null}
        {U.declares.length ? <> · {tr('cexp.dejaDeclares', { x: U.declares.join(', ') })}</> : null}
        {U.partiel ? <> · {tr('cexp.auMoins')}</> : null}
      </div> : null}
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <Bouton variante="secondaire" icone="doc" data-urssaf-export-pdf="" disabled={!U || !!enCours} onClick={() => telecharger('pdf')} style={{ flex: '1 1 160px' }}>{enCours === 'pdf' ? '…' : tr('cexp.pdfRecopier')}</Bouton>
        <Bouton variante="secondaire" icone="save" data-urssaf-export-csv="" disabled={!U || !!enCours} onClick={() => telecharger('csv')} style={{ flex: '1 1 140px' }}>{enCours === 'csv' ? '…' : tr('compta.tableurCsv')}</Bouton>
      </div>
    </div>
  );
}
// ── (5 nov.) DAC7 COMPTE PAR COMPTE — Comptabilité → Le détail → « DAC7 » ──
// Julien : « mettre les rapports DAC7 pour chaque compte, capter tout ce qu'on
// peut ». La règle : src/dac7Comptes.js (les cartes) et src/seuilsAnnee.js (le
// seuil, partagé avec « DAC7 par plateforme »). Les ventes : `useDeclarablesCompta`,
// la MÊME lecture que les registres et le CA déclaré (datées au versement,
// comptes exclus dehors). Le compte d'une vente : celui qu'elle PORTE
// (`indexComptesVentes`). Les comptes connus : Vinted (`accounts`) et les
// autres sites (`useComptesAutresSites`, l'écran Comptes liés). Lectures
// PROJETÉES : les sujets d'e-mails fiscaux (filtrés par la base, jamais
// `select=data`) et `taxpayer_restricted` du porte-monnaie Vinted.
const ETAT_LECTURE = (v, lu) => (v === undefined ? 'encours' : lu ? 'lu' : 'passu');
const MOTS_FISCAUX = ['dac', 'fiscal', 'impot', 'impôt', 'contribuable', 'taxpayer', 'recapitulatif', 'récapitulatif', 'releve annuel', 'relevé annuel', 'rapport annuel'];
const lireEmailsFiscaux = async () => {
  // ⚠️ `meta->>` (migration 004), jamais `data->>` : filtrer sur `data` décompresse
  //    chaque ligne `email_*`, bordereaux et leurs PDF compris (§5). Mesuré le 5 nov. :
  //    35 527 blocs lus et 115 ms par `data`, 5 807 et 30 ms par `meta`, mêmes lignes.
  const ou = MOTS_FISCAUX.map((m) => `meta->>subject.ilike.*${m}*`).join(',');
  const q = `id=like.email_*&or=(${encodeURIComponent(ou)})&select=id,s:meta->>subject,f:meta->>from,to:meta->>to,at:meta->>receivedAt`;
  const l = await lireTout(q).catch(() => null);
  return Array.isArray(l) ? l : null;
};
function Dac7ComptesCarte({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts }) {
  const { calc, versements } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts });
  const { ventes, ko } = useVentesCoque();
  const ventesVcER = useVentesVestiaire();
  const [autres] = useComptesAutresSites();
  const [exclusAutres] = useComptesExclus();
  const an = new Date().getFullYear();
  const annees = React.useMemo(() => [an, an - 1], [an]);
  const [annee, setAnnee] = React.useState(an);
  const [emailsLus, setEmailsLus] = React.useState(undefined);
  const [billing, setBilling] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    lireEmailsFiscaux().then((l) => { if (!mort) setEmailsLus(l); }).catch(() => { if (!mort) setEmailsLus(null); });
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.harvest_*_billing&select=id,tr:data->payload->>taxpayer_restricted,cap:data->>capturedAt`)
      .then((b) => { if (!mort) setBilling(Array.isArray(b) ? b : null); }).catch(() => { if (!mort) setBilling(null); });
    return () => { mort = true; };
  }, []);
  const [enCours, setEnCours] = React.useState('');
  const R = React.useMemo(() => {
    if (calc.etat === 'encours') return { etat: 'encours', annee };
    if (calc.etat !== 'lu') return { etat: 'passu', annee };
    const hAcc = comptesHorsTotauxLus(load);
    const labels = load('vinted_account_labels', {}) || {};
    const nomVinted = (uid, login) => labels[uid] || login || uid;
    const ecarteV = (uid) => compteEcarte(uid, hAcc, panelOff || {});
    const ex = exclusNormes(exclusAutres);
    const P = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
    const comptes = [], exclus = [], nomsAutres = {};
    for (const a of (accounts || [])) {
      if (!a || a.vinted_user_id == null) continue;
      const uid = String(a.vinted_user_id);
      const c = { plateforme: 'Vinted', cle: uid, nom: nomVinted(uid, a.login) };
      (ecarteV(uid) ? exclus : comptes).push(c);
    }
    for (const [k, nomP] of Object.entries(P)) {
      for (const c of ((autres && autres[k]) || [])) {
        if (!c || !c.id) continue;
        nomsAutres[`${nomP}|${c.id}`] = c.nom || '';
        (ex[k] && ex[k].has(String(c.id)) ? exclus : comptes).push({ plateforme: nomP, cle: String(c.id), nom: nomCompteLie(c) });
      }
    }
    const lbc = lbcCoqueLu === true ? ((lbcVentes && lbcVentes.ventes) || []) : [];
    const index = indexComptesVentes({ vinted: Array.isArray(ventes) ? ventes : [], lbc, ebay: Array.isArray(ebayCommandes) ? ebayCommandes : [], vestiaire: ventesVcER || [],
      nomVinted, nomAutre: (p, cle) => nomsAutres[`${p}|${cle}`] || '' });
    const rel = lireReleveVentes();
    const numParId = new Map();
    for (const l of ((rel && rel.l) || [])) if (Array.isArray(l)) numParId.set(l[0] === 'Vinted' ? 'vinted:' + l[2] : String(l[2]), l[8] || '');
    const etats = {
      Vinted: versements === undefined ? 'encours' : versements === null ? 'passu' : 'lu',
      Leboncoin: ETAT_LECTURE(lbcCoqueLu, lbcCoqueLu === true),
      eBay: ETAT_LECTURE(ebayCommandes, Array.isArray(ebayCommandes)),
      Vestiaire: ETAT_LECTURE(ventesVcER, Array.isArray(ventesVcER)),
    };
    return dac7ParCompte({ decl: calc.decl, annee, compteDe: (id) => index.get(id) || null, comptes, etats,
      comptesKO: (ko || []).map((uid) => ({ plateforme: 'Vinted', cle: String(uid) })), exclus, numDe: (id) => numParId.get(id) || '', prouve: preuvesAnnees(load('vinted_urssaf_mois', null)) });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calc, annee, versements, ventes, ko, ventesVcER, autres, exclusAutres, accounts, panelOff, lbcVentes, lbcCoqueLu, ebayCommandes]);
  const emails = React.useMemo(() => (emailsLus === undefined ? undefined : emailsFiscaux(emailsLus, annee)), [emailsLus, annee]);
  const blocages = React.useMemo(() => (Array.isArray(billing) ? blocagesFiscauxVinted(billing) : null), [billing]);
  const exporter = async (k, forme) => {
    const id = `${k.plateforme}|${k.cle}`;
    if (enCours || k.etat !== 'lu') return;
    setEnCours(id + forme);
    try {
      let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
      const entreprise = ent && String(ent.nom || '').trim() ? { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim() } : null;
      if (forme === 'csv') telechargerFichier(new Blob([csvDac7(k, annee, { entreprise })], { type: 'text/csv;charset=utf-8' }), nomFichierDac7(k, annee, 'csv'), 'text/csv;charset=utf-8');
      else telechargerFichier(new Blob([await pdfDac7(k, annee, { entreprise })], { type: 'application/pdf' }), nomFichierDac7(k, annee, 'pdf'), 'application/pdf');
    } catch (err) { toast(tr('td.dac7PasCree', { msg: (err && err.message) || err })); }
    setEnCours('');
  };
  return <Dac7Comptes R={R} annee={annee} annees={annees} onAnnee={setAnnee} emails={emails} blocages={blocages} onExport={exporter} enCours={enCours} />;
}
let _spdpOuvert = false;
function FacturationElectroniqueCarte({ data, maj, lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts }) {
  // (3 nov.) Les ventes déclarables : la lecture partagée avec les registres (`useDeclarablesCompta`).
  const { calc, versements } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts });
  // Le profil fiscal : relu à l'ouverture, et suivi quand la carte « Profil
  // fiscal » juste au-dessus l'écrit (même ligne, §11).
  const [cfg, setCfg] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    lireReglageMontage('vrm_pro_facture').then((d) => { if (!mort) setCfg(d === null ? null : { ...d }); }).catch(() => { if (!mort) setCfg(null); });
    const f = (e) => { if (e && e.detail && typeof e.detail === 'object') setCfg({ ...e.detail }); };
    window.addEventListener('vrm:profil-fiscal', f);
    return () => { mort = true; window.removeEventListener('vrm:profil-fiscal', f); };
  }, []);
  // Le régime BRUT : jamais choisi ⇒ null (on ne retombe pas sur « micro »).
  const [regime, setRegime] = useStateCle('vinted_regime', () => load('vinted_regime', null));
  const [nuage, setNuage] = React.useState(() => isCloudReady());
  React.useEffect(() => onCloudReady(() => { setNuage(true); setRegime(load('vinted_regime', null)); }), []);
  React.useEffect(() => { const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vinted_regime') setRegime(load('vinted_regime', null)); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const etat = etatFacturation({ cfg, regime, verifier: verifierSiren });
  const mois = React.useMemo(() => ymListe(12), []);
  const [ym, setYm] = React.useState(mois[0]);
  const [msg, setMsg] = React.useState('');
  const [enCours, setEnCours] = React.useState('');
  // ── SUPER PDP : SA connexion (le navigateur ne relit jamais ses identifiants)
  // Trois états : `undefined` en cours · `null` pas su · l'objet du serveur.
  const [spdp, setSpdp] = React.useState(undefined);
  const [feOuverte, setFeOuverte] = React.useState(false);   // (2 déc., lot argent-v2) la feuille pas à pas
  useFeuilleEtat('facture-pas-a-pas', feOuverte ? {} : null, () => { setFeOuverte(true); return true; });   // (15 déc., reprise-partout) rien de saisi n'est rangé
  // (1er déc.) Le formulaire Super PDP, ouvert sur son toucher — et qui le RESTE si la carte se remonte (relecture).
  const [spOuvert, setSpOuvertEtat] = React.useState(() => _spdpOuvert);
  const setSpOuvert = (v) => { _spdpOuvert = !!v; setSpOuvertEtat(!!v); };
  const relireSpdp = React.useCallback(() => lireSuperPdp(enTeteSession()).then((j) => setSpdp(j)), []);
  React.useEffect(() => { let mort = false; lireSuperPdp(enTeteSession()).then((j) => { if (!mort) setSpdp(j); }); return () => { mort = true; }; }, []);
  const [spEnv, setSpEnv] = React.useState('sandbox');
  const [spId, setSpId] = React.useState('');
  const [spSecret, setSpSecret] = React.useState('');
  const [spOccupe, setSpOccupe] = React.useState('');
  const [spMsg, setSpMsg] = React.useState('');
  const connecterSpdp = async () => {
    setSpMsg(''); setSpOccupe('connexion');
    const corps = { action: 'connecter', environnement: spEnv, client_id: spId, client_secret: spSecret };
    // Les identifiants quittent le champ DÈS l'envoi : ils ne restent pas dans la page.
    setSpId(''); setSpSecret('');
    const { code, j } = await appelSuperPdp(enTeteSession(), corps);
    setSpOccupe('');
    if (code === 200 && j.ok) { setSpMsg(`Compte Super PDP connecté (${ENV_LIBELLE[j.env] || j.env}). Tes identifiants sont rangés sur le serveur — VRM ne te les remontrera plus.`); relireSpdp(); }
    else setSpMsg(j.message || (code === 0 ? "Le serveur n'a pas répondu : je ne sais pas si la connexion a été rangée. Rouvre cet écran." : 'La connexion a échoué.'));
  };
  const deconnecterSpdp = async () => {
    setSpMsg(''); setSpOccupe('deconnexion');
    const { code, j } = await appelSuperPdp(enTeteSession(), { action: 'deconnecter' });
    setSpOccupe('');
    if (code === 200 && j.ok) { setSpMsg(tr('compta.compteSuperPdp')); relireSpdp(); }
    else setSpMsg(j.message || "Le serveur n'a pas répondu : la connexion est peut-être toujours rangée.");
  };
  const envoiDe = (num) => (spdp && spdp.envois && num && spdp.envois[num.numero]) || null;
  const noterEnvoiLocal = (numero, envoi) => { if (!envoi) return; setSpdp((cur) => (cur && cur.envois ? { ...cur, envois: { ...cur.envois, [numero]: envoi } } : cur)); };

  const recap = calc.etat === 'lu' ? recapEReporting({ lignes: calc.decl.lignes, aDater: versements ? calc.decl.aDater : [], ym, ymDe: ymDeTs, manque: calc.manque, attente: calc.attente, versementsLus: versements !== null }) : null;

  const fx = (data && data.facturx) || {};
  const numeroDe = (id) => (fx.parVente && fx.parVente[id]) || null;
  // Le numéro et les octets d'UNE vente : le même chemin pour « Facture »
  // (téléchargement) et « Envoyer à Super PDP » — une vente garde son numéro.
  const preparerFacture = async (l) => {
    let deja = numeroDe(l.id);
    let next = data;
    if (!deja) {
      const emiseLe = Date.now(), an = String(new Date(emiseLe).getFullYear());
      const compteur = { ...(fx.compteur || {}) }; const n = (Number(compteur[an]) || 0) + 1; compteur[an] = n;
      deja = { numero: `FX-${an}-${String(n).padStart(4, '0')}`, emiseLe };
      next = { ...data, facturx: { ...fx, compteur, parVente: { ...(fx.parVente || {}), [l.id]: deja } } };
    }
    const f = factureDepuisVente(l, { numero: deja.numero, emiseLe: deja.emiseLe });
    if (!isFinite(f.centimes)) throw new Error('montant illisible');
    const octets = await pdfFacturX(f, etat.vendeur);
    if (next !== data) maj(next);
    return { f, octets };
  };
  // (29 déc., revue argent n° 16) Une facture pas préparée dit QUOI faire, dans la langue de l'app — jamais le message brut du code.
  const raisonFacture = (e) => (e && e.message === 'montant illisible' ? tr('compta.facture.montantPasLu') : tr('compta.facture.pasPreparee'));
  const envoyerSpdp = async (l, relireSeulement) => {
    setMsg('');
    if (!etat.ok) { setMsg(etat.raison + ' ' + etat.geste); return; }
    if (!nuage) { setMsg(tr('compta.jeRelisAbord')); return; }
    setEnCours(l.id);
    try {
      if (relireSeulement) {
        const numero = numeroDe(l.id) && numeroDe(l.id).numero;
        const { code, j } = await appelSuperPdp(enTeteSession(), { action: 'relire', numero });
        if (j.envoi) noterEnvoiLocal(numero, j.envoi);
        // (29 déc., revue argent n° 29) Code 0 = la route de VRM ou le réseau, pas Super PDP : on ne l'accuse pas.
        setMsg(code === 200 ? tr('compta.statutReluChez', { numero: String(numero) }) : (j.message || (code === 0 ? tr('compta.relirePasArrive') : tr('compta.superPdpRepondu'))));
        return;
      }
      const { f, octets } = await preparerFacture(l);
      noterEnvoiLocal(f.numero, { etat: 'en-cours' });
      const { code, j } = await appelSuperPdp(enTeteSession(), { action: 'envoyer', numero: f.numero, pdf: enBase64(octets) });
      if (j.envoi) noterEnvoiLocal(f.numero, j.envoi);
      // La réponse n'est pas arrivée : INCERTAIN, jamais « refusé ».
      else if (code === 0) noterEnvoiLocal(f.numero, { etat: 'incertain' });
      if (code === 200) setMsg(j.deja ? tr('compta.factureDejaChez', { numero: String(f.numero) }) : tr('compta.factureEnvoyeeSuper', { numero: String(f.numero) }));
      else setMsg(j.message || (code === 0 ? tr('compta.reponseServeurArrivee') : tr('compta.envoiEchoue')));
      relireSpdp();
    } catch (e) { setMsg(raisonFacture(e)); }
    finally { setEnCours(''); }
  };
  const genererFacture = async (l) => {
    setMsg('');
    if (!etat.ok) { setMsg(etat.raison + ' ' + etat.geste); return; }
    if (!nuage) { setMsg(tr('compta.jeRelisAbord')); return; }
    setEnCours(l.id);
    try {
      const { f, octets } = await preparerFacture(l);
      telechargerFichier(new Blob([octets], { type: 'application/pdf' }), nomFichierFacture(f.numero), 'application/pdf');
      setMsg(tr('compta.factureTelechargeeDeposer', { numero: String(f.numero) }));
    } catch (e) { setMsg(raisonFacture(e)); }
    finally { setEnCours(''); }
  };
  const exporter = (format) => {
    if (!recap) return;
    const v = etat.ok ? etat.vendeur : null;
    if (format === 'csv') telechargerFichier(recapCsv(recap, v), `e-reporting-${ym}.csv`, 'text/csv;charset=utf-8');
    else telechargerFichier(recapJson(recap, v), `e-reporting-${ym}.json`, 'application/json');
  };

  const chip = (icon) => <span aria-hidden="true" className="vrm-ic-tuile" style={{ '--ic-tuile-taille': '30px' }}><Icon name={icon} size={16} /></span>;
  const btn2 = (actif) => ({ border: `1px solid ${C.border}`, background: C.card, color: actif ? C.text : C.muted, borderRadius: 12, padding: '8px 13px', fontSize: 13, fontWeight: 600, cursor: actif ? 'pointer' : 'not-allowed', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, opacity: actif ? 1 : 0.6 });
  const peutFacturer = etat.ok && nuage;
  const raisonGrise = !etat.ok ? etat.raison : !nuage ? "Je relis d'abord les numéros de facture déjà donnés." : '';
  const parPlat = recap ? Object.entries(recap.parPlateforme) : [];
  // (2 déc., lot argent-v2 — Julien : « moche », « je ne veux plus de texte ») Au premier niveau, UNE rangée : l'icône, le nom,
  // l'état (prêt / à préparer / « — » pas su). Tout le reste — plateforme, récap du mois, factures, ce que dit la réforme —
  // vit dans une feuille pas à pas (mêmes données, mêmes gestes, mêmes data-*), le jargon dedans seulement.
  const etatCourt = etat.etat === 'encours' ? '' : etat.ok ? tr('ars.fe.pret') : etat.etat === 'passu' ? '—' : tr('ars.fe.aPreparer');
  const numEtape = (n) => <span className="ars-fe-etape" aria-hidden="true">{n}</span>;
  const corps = (
    <div className="ars-fe-corps">
      <div data-fe-carte data-fe-etat={etat.etat} data-fe-nuage={nuage ? '1' : '0'}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '0 0 13px', borderBottom: `1px solid ${C.border}`, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 200px', minWidth: 0, fontSize: 13, color: C.muted, fontWeight: 600 }}>{tr('achats.mois')}</div>
          <select value={ym} onChange={(e) => { setYm(e.target.value); setMsg(''); }} aria-label={tr('achats.mois')} data-fe-mois
            style={{ border: `1px solid ${C.border}`, background: C.bg, color: C.text, borderRadius: 12, padding: '8px 10px', fontSize: 13, fontFamily: 'inherit', fontWeight: 600, minHeight: 44 /* (4 déc., audit-site-3) 40 px au doigt */ }}>
            {mois.map((m) => <option key={m} value={m}>{libelleYm(m)}</option>)}
          </select>
        </div>

        {/* ── SUPER PDP : SON compte ── */}
        <div data-spdp data-spdp-etat={spdp === undefined ? 'encours' : spdp === null ? 'passu' : spdp.connecte ? 'connecte' : spdp.illisible ? 'illisible' : 'deconnecte'} style={{ padding: '14px 16px', borderBottom: `1px solid ${C.border}` }}>
          <div className="ars-fe-titre">{numEtape(1)}{tr('compta.plateformeAgreeeSuper')}</div>
          {spdp === undefined && <div style={{ fontSize: 13, color: C.muted, marginTop: 8 }}>{tr('compta.jeLisConnexion')}</div>}
          {/* (2 déc., lot argent-v2) pas lu : un état discret, « — » et « Réessayer » en lien ; la phrase sous « Pourquoi ? ». */}
          {spdp === null && <div className="ars-fe-passu" data-spdp-passu="" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: C.text }}>—</span>
            <NBouton variante="texte" onClick={() => { setSpdp(undefined); relireSpdp(); }} attrs={{ 'data-spdp-reessayer': '' }}>{tr('ranger.reessayer')}</NBouton>
            <Pourquoi>{tr('compta.connexionSuperPdp')}</Pourquoi></div>}
          {spdp && spdp.connecte && <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
            <div style={{ flex: '1 1 220px', fontSize: 13, color: C.text, lineHeight: 1.5 }} data-spdp-env={spdp.env}>
              <strong>{tr('compta.connecteSuperPdp2')}</strong> · {ENV_LIBELLE[spdp.env] || spdp.env}{spdp.env === 'sandbox' ? tr('compta.rienPartReellement') : ''}
              <div className="vrm-aide" style={{ fontSize: 11, color: C.muted }}>{tr('compta.identifiantsRestentChiffres')} <Pourquoi label={tr('compta.environnement')}>{tr('compta.choixCeluiAs')}</Pourquoi></div>
            </div>
            <button type="button" data-spdp-deconnecter disabled={!!spOccupe} onClick={deconnecterSpdp} className="sb-touche" style={btn2(!spOccupe)}>{spOccupe === 'deconnexion' ? '…' : tr('annonces.deconnecter2')}</button>
          </div>}
          {/* Pas connecté : une ligne calme et un bouton ; le formulaire s'ouvre sur SON toucher. */}
          {spdp && !spdp.connecte && !spOuvert && <div data-spdp-ferme="" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ flex: '1 1 180px', fontSize: 13, color: C.text }}>{tr('fe.pasConnecte')}</span>
            <NBouton variante="teinte" onClick={() => setSpOuvert(true)} attrs={{ 'data-spdp-ouvrir': '' }}>{tr('fe.connecter')}</NBouton>
          </div>}
          {spdp && !spdp.connecte && spOuvert && <div style={{ marginTop: 8 }}>
            {spdp.illisible && <div data-spdp-illisible style={{ fontSize: 13, color: C.text, lineHeight: 1.5, marginBottom: 8 }}>{tr('compta.connexionSuperPdp2')}</div>}
            {spdp.coffre === false && <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5, marginBottom: 8 }}>{tr('compta.serveurCoffreConfigure')}</div>}
            <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{tr('compta.colleIdentifiantSecret')} <Pourquoi label={tr('compta.trouver')}>{tr('compta.dansEspaceDeveloppeur')}</Pourquoi></div>
            <div role="radiogroup" aria-label={tr('compta.environnement2')} style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              {[['sandbox', 'Bac à sable'], ['production', 'Production']].map(([k, t]) => (
                <button key={k} type="button" role="radio" aria-checked={spEnv === k} data-spdp-choix={k} onClick={() => setSpEnv(k)}
                  className="sb-touche" style={{ ...btn2(true), borderColor: spEnv === k ? C.accent : C.border, color: spEnv === k ? C.accent : C.text }}>{t}</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <input data-spdp-id value={spId} onChange={(e) => setSpId(e.target.value)} placeholder={tr('compta.identifiantClientClient')} autoComplete="off" spellCheck={false}
                style={{ flex: '1 1 200px', minWidth: 0, border: `1px solid ${C.border}`, background: C.bg, color: C.text, borderRadius: 12, padding: '8px 10px', fontSize: 13, fontFamily: 'inherit' }} />
              <input data-spdp-secret type="password" value={spSecret} onChange={(e) => setSpSecret(e.target.value)} placeholder={tr('compta.secretClientClient')} autoComplete="new-password" spellCheck={false}
                style={{ flex: '1 1 200px', minWidth: 0, border: `1px solid ${C.border}`, background: C.bg, color: C.text, borderRadius: 12, padding: '8px 10px', fontSize: 13, fontFamily: 'inherit' }} />
              <button type="button" data-spdp-connecter disabled={!!spOccupe || !spId.trim() || !spSecret.trim() || spdp.coffre === false} onClick={connecterSpdp} className="sb-touche" style={btn2(!spOccupe && !!spId.trim() && !!spSecret.trim() && spdp.coffre !== false)}>{spOccupe === 'connexion' ? tr('compta.verification') : tr('compta.connecter')}</button>
            </div>
          </div>}
          {spMsg && <div data-spdp-msg role="status" style={{ fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>{spMsg}</div>}
        </div>

        {/* ── RÉCAP E-REPORTING ── */}
        <div style={{ padding: '14px 16px', borderBottom: `1px solid ${C.border}` }}>
          <div className="ars-fe-titre">{numEtape(2)}{trj('compta.declarationVentesAdministration', { libelleYm: libelleYm(ym) })}</div>
          {!recap ? (
            <div style={{ fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 1.55 }} data-fe-recap-etat={calc.etat}>
              {calc.etat === 'encours' ? tr('stats.jeLisVentes') : tr('compta.jeAiPu2')}
            </div>
          ) : (<div data-fe-recap data-recap-ym={ym} data-recap-total={eurDe(recap.centimes)} data-recap-n={recap.n} data-recap-partiel={recap.partiel ? '1' : '0'}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <div className="vrm-display" style={{ fontSize: 20, fontWeight: 700, color: C.text, letterSpacing: -0.6 }}>
                {recap.partiel && <span style={{ fontSize: 13, fontWeight: 600, color: C.muted }}>{tr('journee.moins')} </span>}{fmt(recap.centimes / 100)}
              </div>
              <div style={{ fontSize: 13, color: C.muted }}>{trj('compta.ventesDateesComme', { n: recap.n })}</div>
            </div>
            {parPlat.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {parPlat.map(([p, x]) => <span key={p} data-recap-plateforme={p} style={{ fontSize: 11, color: C.text, border: `1px solid ${C.border}`, borderRadius: 999, padding: '3px 10px' }}>{p} · {fmt(x.centimes / 100)} · {x.n}</span>)}
            </div>}
            {recap.partiel && <div data-fe-manque style={{ fontSize: 11, color: C.muted, lineHeight: 1.55, marginTop: 8 }}>{trj('compta.totalPartielManque', { x: recap.manques.join(' ; ') })}</div>}
            <div className="vrm-aide" style={{ fontSize: 11, color: C.muted, lineHeight: 1.5, marginTop: 8 }}>{tr('compta.toutesVentesMois')} <Pourquoi>{tr('compta.vrmSaitAcheteur')}</Pourquoi></div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <button type="button" onClick={() => exporter('csv')} data-fe-recap-csv className="sb-touche" style={btn2(true)} title={tr('compta.recapitulatifFacturesExcel')}><Icon name="save" size={14} />{tr('compta.recapitulatifTableur')}</button>
              <button type="button" onClick={() => exporter('json')} data-fe-recap-json className="sb-touche" style={btn2(true)} title={tr('compta.memeRecapitulatifFichier')}><Icon name="save" size={14} />{tr('compta.recapitulatifFichier')}</button>
            </div>
            {spdp && spdp.connecte && <div data-spdp-recap style={{ fontSize: 11, color: C.muted, lineHeight: 1.5, marginTop: 8 }}>{tr('compta.recapitulatifPartTout')} <Pourquoi>{tr('compta.formeEnvoiApi')}</Pourquoi></div>}
          </div>)}
        </div>

        {/* ── FACTURES FACTUR-X ── */}
        <div style={{ padding: '14px 16px' }}>
          <div className="ars-fe-titre">{numEtape(3)}{trj('compta.facturesElectroniquesVentes', { libelleYm: libelleYm(ym) })}</div>
          {raisonGrise && <div data-fe-raison style={{ marginTop: 8, fontSize: 13, color: C.text, lineHeight: 1.55, border: `1px solid ${C.border}`, background: C.bg, borderRadius: 12, padding: '10px 12px' }}>
            {raisonGrise}{!etat.ok && etat.geste ? <span style={{ color: C.muted }}> {etat.geste}</span> : null}
          </div>}
          {etat.ok && <div style={{ fontSize: 11, color: C.muted, marginTop: 6, lineHeight: 1.5 }}>{trj('compta.vendeurSirenAcheteur', { nom: etat.vendeur.nom, siren: etat.vendeur.siren, mention: etat.vendeur.mention })}</div>}
          {recap && recap.lignes.length === 0 && <div style={{ fontSize: 13, color: C.muted, marginTop: 8 }}>{tr('compta.aucuneVenteDatee')}{recap.partiel ? tr('compta.avecPuEtre') : ''}.</div>}
          {recap && recap.lignes.length > 0 && <div style={{ border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginTop: 10 }}>
            {recap.lignes.map((l, i) => {
              const num = numeroDe(l.id);
              const env = envoiDe(num), lib = libelleEnvoi(env);
              const peutEnvoyer = peutFacturer && spdp && spdp.connecte && enCours !== l.id && !(env && (env.etat === 'envoye' || env.etat === 'en-cours'));
              const peutRelire = spdp && spdp.connecte && enCours !== l.id && env && (env.etat === 'incertain' || env.etat === 'envoye');
              return (
                <div key={l.id} data-fe-vente={l.id} data-spdp-ligne={env ? env.etat : ''} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderTop: i ? `1px solid ${C.border}` : 'none', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: C.text, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.titre || 'Article'}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{l.plateforme} · {l.plateforme === 'Vinted' ? tr('compta.versee') : l.plateforme === 'eBay' ? tr('compta.payee') : 'vendue'} {tr('compta.texte')} {frJour(l.ts)}{num ? ` · ${num.numero}` : ''}</div>
                    {lib && <div data-spdp-statut={env.etat} style={{ fontSize: 11, marginTop: 2, lineHeight: 1.45, color: lib.ton === 'attention' ? C.warn : C.muted, overflowWrap: 'anywhere' }}>{lib.texte}</div>}
                  </div>
                  <span className="vrm-display" style={{ fontSize: 13, fontWeight: 700, color: C.text, whiteSpace: 'nowrap' }}>{fmt(l.eur)}</span>
                  <button type="button" data-fe-facture={l.id} disabled={!peutFacturer || enCours === l.id} title={raisonGrise || tr('compta.telechargerFactureFactur')}
                    onClick={() => genererFacture(l)} className="sb-touche" style={btn2(peutFacturer && enCours !== l.id)}>
                    <Icon name="receipt" size={14} />{enCours === l.id ? '…' : tr('achats.facture')}
                  </button>
                  {spdp && spdp.connecte && (peutRelire
                    ? <button type="button" data-spdp-relire={l.id} onClick={() => envoyerSpdp(l, true)} className="sb-touche" style={btn2(true)}>{tr('compta.relire')}</button>
                    : <button type="button" data-spdp-envoyer={l.id} disabled={!peutEnvoyer} title={!peutFacturer ? raisonGrise : tr('compta.envoyerFactureFactur')}
                        onClick={() => envoyerSpdp(l, false)} className="sb-touche" style={btn2(peutEnvoyer)}>{enCours === l.id ? '…' : tr('compta.envoyerSuperPdp')}</button>)}
                </div>
              );
            })}
          </div>}
          {msg && <div data-fe-msg role="status" style={{ fontSize: 13, color: C.muted, marginTop: 8 }}>{msg}</div>}
          <div className="vrm-aide" style={{ fontSize: 11, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>{tr('compta.numerosFxAaaa')} <Pourquoi label={tr('compta.fichierConforme')}>{tr('compta.conformiteFichierEte')}</Pourquoi></div>
        </div>
      </div>
      {/* Ce que dit la réforme, et les trois repères d'avant : sous « En savoir plus », jamais au premier niveau. */}
      <details className="ars-fe-savoir" data-fe-savoir="">
        <summary>{tr('ars.fe.savoir')}</summary>
        <p className="ars-fe-savoir-p" data-fe-phrase=""><b>{tr('fe.phrase')}</b> {tr('fe.pourquoi')}</p>
          <Reforme/>
      </details>
    </div>
  );
  return (
    <>
      <button type="button" className="ars-fe-rangee" data-fe-entree={etat.etat} data-fe-ouvrir="" aria-haspopup="dialog" onClick={() => setFeOuverte(true)}>
        <span className="ars-tuile-ic" aria-hidden="true"><Icon name="shield" size={22}/></span>
        <span className="ars-fe-rangee-titre">{tr('ars.fe.titre')}</span>
        {etatCourt ? <span className={'ars-fe-rangee-etat' + (etat.ok ? ' is-pret' : '')}>{etatCourt}</span> : null}
        <span className="ars-fe-rangee-chevron" aria-hidden="true"><Icon name="chevron" size={16}/></span>
      </button>
      {feOuverte ? <NFeuille ouverte onFermer={() => setFeOuverte(false)} titre={tr('ars.fe.titre')} detente="pleine" attrs={{ 'data-fe-feuille': '' }}>{corps}</NFeuille> : null}
    </>
  );
}
// ⟦← App.jsx #30⟧
const MOIS_NOMS_FR = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
// ── TON STATUT (27 octobre) — la carte qui ADAPTE Comptabilité à la personne ──
// Jamais choisi ⇒ la question, posée ICI (pas au démarrage, rien n'est forcé).
// Micro-entrepreneur ⇒ la carte URSSAF, et le taux composé à partir de SES
// options (versement libératoire, ACRE la première année) — les vrais taux de
// l'achat-revente (`TAUX_MICRO`), toujours modifiables à la main dans Réglages.
// Particulier, société, régime de la marge ⇒ AUCUNE cotisation estimée, et une
// phrase qui dit pourquoi (un particulier lit aussi les seuils de Vinted).
// (29 oct., revue) `apresMois` : ce que Comptabilité veut voir JUSTE après la
// carte URSSAF du mois (ses dépenses), avant le suivi et « Ta micro-entreprise »
// — rendu dans TOUS les états (statut en lecture, pas choisi, autre régime) :
// les dépenses ne disparaissent jamais avec le statut.
// (2 nov., « surtout comptabilité ») L'écran répond à trois questions dans
// l'ordre ; ce composant y est rendu en TROIS endroits (`partie`), chacun sa
// place : `declarer` (la question 2 : la carte URSSAF, ou la question du
// statut, ou la phrase d'un autre régime), `suivi` (dans « Le détail » : les
// déclarations passées et « Ta micro-entreprise »), `statut` (dans « Documents
// et réglages » : le statut et « Changer »). Aucune règle ne change ; les
// dépenses ne passent plus par ici (elles sont rendues par Comptabilité, à une
// place fixe : la saisie ne se démonte jamais à l'arrivée du nuage).
function StatutFiscal({ liveStats, onNav, partie = 'declarer' }) {
  const regime = useRegimeFiscal();
  const [changer, setChanger] = useState(false);
  const [taux, setTaux] = useState(() => tauxUrssaf());
  useEffect(() => { const f = (e) => { if (e && e.detail && (e.detail.k === 'vinted_urssaf_taux' || e.detail.k === 'vrm_debut_activite' || e.detail.k === 'vrm_micro_options')) setTaux(tauxUrssaf()); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);   // (24 déc.) + la date de début et l'ACRE : le taux du jour en dépend
  useEffect(() => onCloudReady(() => setTaux(tauxUrssaf())), []);
  const pf = useProfilFiscal();
  if (regime === undefined) return partie === 'declarer' ? <div className="vrm-compta-carte"><p className="vrm-compta-phrase" style={{ margin: 0 }}>{tr('compta.jeLisStatut')}</p></div> : null;
  const choisir = (k) => { save('vinted_regime', k); setChanger(false); };
  // (9 nov.) L'activité du micro-entrepreneur (achat-revente ou prestations) : SES taux.
  const activite = pf.activite === 'services' ? 'services' : 'vente';
  const vl = [false, 'avant', 'apres'].some((a) => tauxMicro({ activite, liberatoire: true, acre: a }) === taux);
  const acre = ['apres', 'avant'].find((a) => [false, true].some((l) => tauxMicro({ activite, acre: a, liberatoire: l }) === taux)) || false;
  const officiel = [false, 'avant', 'apres'].some((a) => [false, true].some((l) => tauxMicro({ activite, acre: a, liberatoire: l }) === taux));
  const poserTaux = (o) => { const t = tauxMicro({ ...o, activite }); save('vinted_urssaf_taux', t); setTaux(t); };
  const choix = (
    <div data-statut-choix="" className="vrm-statut-grille">
      {regimesFiscaux().map(([k, t, sous, effet]) => (
        <button key={k} type="button" data-statut={k} aria-pressed={regime === k} onClick={() => choisir(k)} className="vrm-statut-option">
          <span className="vrm-statut-t">{t}</span>
          <span className="vrm-statut-s">{sous}</span>
        </button>
      ))}
    </div>
  );
  // (12 déc., argent-ecrans) Une option = son nom + une ligne ; ce que VRM fait pour chacune passe sous « Pourquoi ? » (§7).
  const effetsStatut = <div data-statut-effets=""><Pourquoi label={tr('natif.pourquoi')}>{regimesFiscaux().map(([k, t, , effet]) => <p key={k} style={{ margin: '0 0 6px' }}><b>{t}</b> : {effet}</p>)}</Pourquoi></div>;
  const carteChoix = (
    <Card style={{ padding: 18 }}>
      <div data-statut-carte={regime ? 'changer' : 'question'}>
        <h3 className="vrm-titre-compta" style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700, color: C.text }}>{regime ? tr('compta.changeStatut') : tr('compta.quelStatut')}</h3>
        <p className="vrm-aide" style={{ margin: '0 0 14px', fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{tr('compta.urssafApparaitMicro')}</p>
        {choix}
        {effetsStatut}
        {!regime && pf.etat === 'inconnu' ? <AideStatutNeutre /> : null}
        {regime && <button type="button" className="vrm-lien-action" onClick={() => setChanger(false)} style={{ marginTop: 10, border: 'none', background: 'transparent', color: C.muted, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer', padding: 0 }}>{tr('achats.annuler')}</button>}
      </div>
    </Card>
  );
  if (partie === 'statut') {
    if (!regime) return null;                      // la question est posée en haut (question 2)
    if (changer) return carteChoix;
    return (
      <div className="vrm-set-groupe vrm-compta-groupe" style={{ margin: 0 }}>
        <h3 className="vrm-titre-compta" data-titre-section="" style={{ fontSize: 15, fontWeight: 600, color: C.text, letterSpacing: -0.15, margin: '0 16px 8px' }}>{L.statut}</h3>
        <div className="vrm-set-liste" style={{ background: C.card, border: `1px solid ${C.border}`, '--vrm-set-filet': C.border }}>
          <div className="vrm-set-ligne">
            <span className="vrm-set-lib" data-statut-actuel={regime}><b style={{ color: C.text }}>{libelleRegime(regime)}</b><small style={{ color: C.muted }}>{tr('compta.vrmAdapteComptabilite')}</small></span>
            <button type="button" className="vrm-lien-action" data-statut-changer="" onClick={() => setChanger(true)} style={{ border: 'none', background: 'transparent', color: C.accentTexte, fontWeight: 600, fontFamily: 'inherit', fontSize: 15, cursor: 'pointer', padding: '0 4px', minHeight: 44 }}>{tr('achats.changer')}</button>
          </div>
        </div>
      </div>
    );
  }
  if (partie === 'suivi') {
    if (regime !== 'micro') return null;
    return (<>
      <ComptaRepli id="compta-suivi" titre={tr('compta.declarationsUrssaf')} resume={tr('rvr.rep.suivi')}>
        <SuiviUrssaf onNav={onNav} sansTitre />
      </ComptaRepli>
      <MicroEntreprise taux={taux} poserTaux={(o) => poserTaux(o)} officiel={officiel} vlTaux={vl} acreTaux={acre} activite={activite} />
    </>);
  }
  // partie === 'declarer'
  if (!regime) return carteChoix;
  if (regime !== 'micro') {
    const texte = regime === 'particulier'
      ? <>{tr('compta.vendsPropresAffaires')} <b>{tr('compta.30Ventes2')}</b> {tr('compta.detailCompteCompte')}</>
      : regime === 'marge'
        ? <>{tr('compta.regimeMargeVrm')}</>
        : <>{tr('compta.societeImpotsCotisations')}</>;
    // (9 nov.) Société : la TVA qu'il a CHOISIE (jamais déduite), et le livre des recettes et
    // l'export comptable remontés juste en dessous (`pf.exportEnAvant`).
    const tvaTexte = { franchise: 'Franchise en base de TVA : tes factures portent « TVA non applicable ».', normale: 'TVA collectée : ton comptable la déclare à partir de ton export.', marge: 'TVA sur la marge.' };
    return <div className="vrm-compta-carte"><div data-statut-carte={regime} data-profil-fiscal={pf.etat || ''} style={{ fontSize: 15, color: C.text, lineHeight: 1.6 }}>{texte}
      {pf.livre ? <div data-profil-tva={pf.tva || 'pasdit'} style={{ marginTop: 8, fontSize: 13, color: C.muted }}>{pf.tva ? tvaTexte[pf.tva] : tr('compta.tvaDiteChoisis')} {tr('compta.livreRegistreExport')}</div> : null}
    </div></div>;
  }
  // (17 déc., urssaf-accompagne) Micro : l'échéance, son montant, « J'ai déclaré » et le mois en cours sont dans le guide (Argent →
  // Déclarer, src/natif/ecrans/DeclarerGuide.jsx). La carte d'hier reste MONTÉE, cachée (ses lectures et ses repères), jamais montrée.
  return <div className="v2-cache-ancienne" hidden style={{ display: 'none' }} data-carte-urssaf-cachee=""><CarteUrssafMois liveStats={liveStats} onNav={onNav} /></div>;
}
// (9 nov.) « Je ne sais pas encore » (Ma configuration) : une aide COURTE et NEUTRE, et les
// pages officielles — jamais un conseil fiscal personnalisé (src/profilFiscal.js).
function AideStatutNeutre() {
  return (
    <div data-statut-aide="" style={{ marginTop: 14, fontSize: 13, color: C.muted, lineHeight: 1.55 }}>
      {AIDE_NEUTRE.map((t) => <p key={t} style={{ margin: '0 0 6px' }}>{t}</p>)}
      <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
        {SOURCES_OFFICIELLES.map((s) => <li key={s.url} style={{ margin: '4px 0' }}><a href={s.url} target="_blank" rel="noopener noreferrer" style={{ color: C.accentTexte, fontWeight: 600, textDecoration: 'none' }}>{s.nom}</a></li>)}
      </ul>
    </div>
  );
}
// ── LES REPLIS DE « LE DÉTAIL » (2 nov.) ─────────────────────────────────
// Une rangée de 44 px : le titre, une ligne qui dit ce qu'il y a dedans (sans
// chiffre : un nombre ne s'écrit qu'une fois sur l'écran), le chevron. Non
// contrôlé : `ouvrirRepliCompta(id)` l'ouvre depuis un renvoi (« dater dans
// « Vendu et reçu » »), sans qu'un état React le referme au rendu suivant.
function ComptaRepli({ id, titre, resume, children, attrs }) {
  const [ouvert, setOuvert] = React.useState(false);
  // (13 déc., chiffres incohérents n° 15) Demandée par un autre écran (une case d'Aujourd'hui) : elle s'ouvre et vient à l'écran.
  React.useEffect(() => { if (prendreRepliArgent(id)) setTimeout(() => ouvrirRepliCompta(id), 0); }, [id]);
  return (
    <details id={id} className="vrm-repli vrm-compta-repli" data-compta-repli={id} data-compta-repli-etat={ouvert ? 'ouvert' : 'ferme'} onToggle={(e) => setOuvert(e.currentTarget.open)} {...(attrs || {})}>
      <summary>
        <span className="vrm-compta-repli-tete">
          <span className="vrm-compta-repli-titre">{titre}</span>
          {resume ? <span className="vrm-compta-repli-resume">{resume}</span> : null}
        </span>
      </summary>
      {/* Rendu même replié : les cartes gardent leur état et leurs lectures. */}
      <div className="vrm-compta-repli-corps">{children}</div>
    </details>
  );
}
// (7 déc.) « Voir » doit AMENER la carte, même quand la page bouge encore. Mesuré en CI (banc cloture-portes) :
// la carte s'ouvrait mais restait exactement à sa place d'avant le toucher (« haut 1571 ») — ni le défilement doux
// ni une reprise sur l'élément gardé n'avaient d'effet. On ne garde donc pas l'élément (il peut être remplacé au
// rendu suivant) : on le RETROUVE à chaque essai (`trouver`), et on revérifie à 0,7 s, 1,6 s et 3 s ; pas arrivé ⇒
// on y va sans animation. Un défilement de la personne (molette, doigt, touche) arrête tout : on ne lutte jamais.
const amenerCompta = (trouver) => {
  let fini = false;
  const stop = () => { fini = true; };
  const ecoute = ['wheel', 'touchstart', 'keydown'];
  ecoute.forEach((t) => { try { window.addEventListener(t, stop, { passive: true, once: true }); } catch (_) {} });
  const lacher = () => ecoute.forEach((t) => { try { window.removeEventListener(t, stop); } catch (_) {} });
  try { const d = trouver(); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
  [250, 700, 1600, 3000].forEach((ms, i, l) => setTimeout(() => {
    try {
      if (!fini) {
        const d = trouver();
        if (d && d.isConnected) {
          const b = d.getBoundingClientRect();
          // (7 déc., train) Au téléphone le grand titre se replie APRÈS le défilement : la carte remontait sous la barre
          // du haut (CI : « haut 27 » puis « 36 », < 44 px). Sous la barre compte comme « pas arrivée » : on y revient.
          if (b.top < 44 || b.top > window.innerHeight * 0.5) d.scrollIntoView({ block: 'start' });
        }
      }
    } catch (_) {}
    if (i === l.length - 1) lacher();
  }, ms));
};
const ouvrirRepliCompta = (id, essai = 0) => {
  try {
    const d = document.getElementById(id);
    if (!d) return;
    // (10 nov., Argent) La carte est dans un AUTRE segment (caché) : on y va d'abord, puis on l'ouvre.
    const part = d.closest('[data-argent-vue]');
    if (part && part.hidden && essai < 10) {
      try { window.dispatchEvent(new CustomEvent('vrm:argent-vue', { detail: part.getAttribute('data-argent-vue') })); } catch (_) {}
      setTimeout(() => ouvrirRepliCompta(id, essai + 1), 60);
      return;
    }
    if (!d.open) d.open = true;
    // (1er déc., lot argent-simple) La carte est rangée dans un groupe replié : il s'ouvre aussi.
    for (let p = d.parentElement && d.parentElement.closest('details'); p; p = p.parentElement && p.parentElement.closest('details')) if (!p.open) p.open = true;
    amenerCompta(() => document.getElementById(id));
  } catch (_) {}
};
// ── TA MICRO-ENTREPRISE (29 octobre) ─────────────────────────────────────
// Julien : « vois si la personne a choisi le versement libératoire », « si elle
// paie tous les mois, elle déclare août mais paie en septembre », « une jauge
// avec le plafond et le seuil de TVA », « une interface plus pro ». Trois cartes,
// une règle pure (`src/microEntreprise.js`, chiffres officiels vérifiés) :
//   1. Ton profil URSSAF — le rythme (UN réglage, `vinted_urssaf_freq`, partagé
//      par la carte du mois et le suivi), le versement libératoire DEMANDÉ
//      (`vrm_micro_options` : VRM ne lit pas son espace URSSAF), l'ACRE, et le
//      taux détaillé ligne par ligne.
//   2. Ton calendrier — quel mois se paie quand, avec SES dates.
//   3. Tes seuils — CA de l'année (la ligne publiée, datée au versement) face
//      au seuil de TVA et au plafond du régime ; « au moins » quand c'est un
//      minimum ; une projection à ce rythme, jamais sur un total partiel.
const lireFreqUrssaf = () => load('vinted_urssaf_freq', 'trimestriel') === 'mensuel' ? 'mensuel' : 'trimestriel';
function useFreqUrssaf() {
  const [f, setF] = React.useState(lireFreqUrssaf);
  React.useEffect(() => onCloudReady(() => setF(lireFreqUrssaf())), []);
  React.useEffect(() => {
    const h = (e) => { if (e && e.detail && e.detail.k === 'vinted_urssaf_freq') setF(lireFreqUrssaf()); };
    window.addEventListener('vrm:save', h); return () => window.removeEventListener('vrm:save', h);
  }, []);
  return f;
}
const lireOptionsMicro = () => optionsMicro(load('vrm_micro_options', null));
// (6 nov., v36-visuel-2) La règle unique des euros : centimes seulement s'ils existent (« 1 395 € »).
const eurMicro = (n) => n == null ? '—' : montant(Number(n));
const eurRond = (n) => `${Math.round(Number(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}\u00a0€`;
// ⟦← App.jsx #31⟧
function LigneProfil({ titre, aide, children, attr }) {
  return (
    <div className="vrm-micro-ligne" {...(attr || {})} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 0', borderTop: `1px solid ${C.border}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px 12px', flexWrap: 'wrap' }}>
        {/* (6 nov., v36-visuel-2) Une explication en phrase (texte seul) suit le titre en « ⓘ » (une
            feuille) au lieu d'un paragraphe de 3 à 4 lignes ; une aide qui porte une QUESTION à
            trancher (élément) reste à l'écran. */}
        <span style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{titre}{typeof aide === 'string' ? <>{' '}<Pourquoi titre={titre}>{aide}</Pourquoi></> : null}</span>
        {children}
      </div>
      {aide && typeof aide !== 'string' ? <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{aide}</div> : null}
    </div>
  );
}
function JaugeBarre({ pct, marques = [], etat, attr }) {
  const alerte = etat && etat !== 'ok';
  const fond = alerte ? C.warn : C.text;
  return (
    <div {...(attr || {})} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(pct))} style={{ position: 'relative', height: 10, borderRadius: 999, background: C.card2 || C.bg, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(0, Math.min(100, pct))}%`, background: fond, opacity: alerte ? 0.9 : 0.55, borderRadius: 999 }} />
      {marques.map((m) => <div key={m} aria-hidden="true" style={{ position: 'absolute', top: -1, bottom: -1, left: `${m}%`, width: 2, background: C.muted, opacity: 0.7 }} />)}
    </div>
  );
}
// ── DAC7 PAR PLATEFORME (3 nov.) ── `dac7ParPlateforme` (src/seuilsAnnee.js) sur
// la ligne publiée : les MÊMES ventes que le CA déclaré (datées au versement,
// comptes exclus retirés). Ton informatif (historique « 6 octobre ») : aucun
// ambre, un seuil atteint se dit par le mot ; une plateforme pas lue ⇒ « — » ;
// il manque des ventes ⇒ « au moins », jamais « sous ».
function Dac7Plateformes({ ligne, annee }) {
  const D = React.useMemo(() => dac7ParPlateforme({ ligne, annee }), [ligne, annee]);
  if (!D || !D.plateformes.length) return null;
  const eur = (c) => eurMicro(c / 100);
  return (
    <div data-dac7="" data-dac7-annee={annee} style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, marginBottom: 4 }}>
        <span style={{ fontWeight: 600, color: C.text }}>{tr('compta.dac7')}</span>
        <span style={{ color: C.muted }}>{tr('compta.30VentesPlus')}</span>
      </div>
      {D.plateformes.map((p) => {
        const pct = p.etat !== 'lu' ? 0 : Math.min(100, Math.max(p.n / 30, p.centimes / 200000) * 100);
        const droite = p.etat !== 'lu' ? '—'
          : p.verdict === 'atteint' ? <b style={{ color: C.text }}>{tr('compta.atteint')}</b>
          : p.verdict === 'atteintSi' ? <>{tr('compta.atteint2')} {p.nAd} {tr('versement.dac7Si')}</>
          // (11 nov., restes) Aucune vente sur cette plateforme : le reste EST le seuil, déjà écrit dans
          // l'en-tête — le redire sur chaque ligne l'écrivait trois fois (§7). La jauge vide le dit.
          : p.verdict === 'sous' ? (p.n === 0 && p.centimes === 0 ? null : <>{tr('compta.encore')} {p.reste.n} {tr('compta.venteN', { n: p.reste.n })} {tr('annonces.texte5')} {eur(p.reste.centimes)}</>)
          : <>{tr('journee.moins')}</>;
        return (
          <div key={p.plateforme} data-dac7-plateforme={p.plateforme} data-etat={p.etat} data-n={p.n == null ? '' : p.n} data-cts={p.centimes == null ? '' : p.centimes} data-verdict={p.verdict || ''} data-a-dater={p.nAd || ''} style={{ padding: '8px 0', borderTop: `1px solid ${C.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', fontSize: 13 }}>
              <span style={{ color: C.text, fontWeight: 600 }}>{p.plateforme}</span>
              <span style={{ color: C.muted, fontVariantNumeric: 'tabular-nums' }}>{p.etat !== 'lu' || (p.partiel && !p.n && !p.centimes) ? '—' : <>{p.partiel ? tr('journee.moins3') : ''}{p.n} {tr('compta.venteN', { n: p.n })} · {eur(p.centimes)}</>}</span>
            </div>
            {p.etat === 'lu' ? <div style={{ marginTop: 6 }}><JaugeBarre attr={{ 'data-dac7-jauge': p.plateforme }} pct={pct} etat="ok" /></div> : null}
            {droite == null ? null : <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{droite}</div>}
          </div>
        );
      })}
    </div>
  );
}
function MicroEntreprise({ taux, poserTaux, officiel, vlTaux, acreTaux, activite = 'vente' }) {
  const freq = useFreqUrssaf();
  const [opts, optsPret] = useLigneSynchro('vrm_micro_options', lireOptionsMicro);
  const ligne = useLigneUrssaf();
  const [debutBrut] = useLigneSynchro(CLE_DEBUT, () => load(CLE_DEBUT, null));
  const [regLu, regPret] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  const now = new Date();
  const jauge = React.useMemo(() => jaugeSeuils({ ligne, now, activite, debut: debutBrut }), [ligne, activite, debutBrut]); // eslint-disable-line react-hooks/exhaustive-deps   (24 déc., 155) le prorata de l'année de création
  const cal = React.useMemo(() => calendrierUrssaf(freq, now, 3), [freq]); // eslint-disable-line react-hooks/exhaustive-deps
  const vl = opts.liberatoire;                     // 'oui' · 'non' · null (pas répondu)
  const acre = opts.acre || (opts.at === 0 && acreTaux) || false;   // false · 'avant' · 'apres'
  // (24 déc., compta-juste, 152 · 156) SA date de début d'activité, demandée une fois (`vrm_debut_activite`, 'AAAA-MM-JJ' ;
  // l'ancienne forme 'AAAA-MM' reste lue). Écrite SEULEMENT par son geste dans le champ ci-dessous. L'ACRE (src/acre.js) :
  // dite par lui, datée par cette date — fin = dernier jour du 3e trimestre civil suivant, le taux remonte SEUL (aucune écriture).
  const debutLu = lireDebut(debutBrut);
  const eAcre = etatAcre({ options: acre ? { ...opts, acre } : opts, debut: debutBrut, jour: now });
  const tVig = tauxEnVigueur({ tauxBrut: load('vinted_urssaf_taux', null), options: acre ? { ...opts, acre } : opts, debut: debutBrut, jour: now });
  const dateLongue = (isoJ) => new Date(isoJ + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric' });
  const poserDebut = (v) => { const d = lireDebut(v); save(CLE_DEBUT, d && d.jour != null ? d.iso : null); };
  const auj = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const phraseAcre = !eAcre.dite ? null
    : !eAcre.debut ? <span data-acre-fin="passu">{tr('compta.acreSansDebut')}</span>
      : auj <= eAcre.fin ? <span data-acre-fin={eAcre.fin} data-acre-etat="encours">{tr('compta.acreJusqua', { date: dateLongue(eAcre.fin) })}</span>
        : <span data-acre-fin={eAcre.fin} data-acre-etat="finie">{tr('compta.acreFinie', { date: dateLongue(eAcre.fin), taux: pctFr(tVig.taux) })}</span>;
  const varianteDate = eAcre.dite && eAcre.debut ? varianteAcre(eAcre.debut) : null;
  const s = seuilsDe(now.getFullYear(), activite);
  const [microOuvert, setMicroOuvert] = React.useState(false);
  const besoin = (optsPret && opts.liberatoire == null) || !!(jauge && ((jauge.tva && jauge.tva.etat && jauge.tva.etat !== 'ok') || (jauge.plafond && jauge.plafond.etat && jauge.plafond.etat !== 'ok')));
  React.useEffect(() => { if (besoin) setMicroOuvert(true); }, [besoin]);
  const poserOptions = (o) => {
    const n = { ...opts, ...o, at: Date.now() };
    // (9 nov.) L'activité (achat-revente / prestations) choisie dans « Ma configuration » est GARDÉE.
    save('vrm_micro_options', { liberatoire: n.liberatoire, acre: n.acre === 'apres' ? 'apres' : n.acre ? 'avant' : false, ...(opts.activite ? { activite: opts.activite } : {}), at: n.at });
    // Le taux suit ses réponses — sauf un taux posé À LA MAIN (Réglages), qu'on
    // ne remplace jamais en silence.
    if (officiel) poserTaux({ liberatoire: n.liberatoire === 'oui', acre: n.acre === 'apres' ? 'apres' : !!n.acre });
  };
  const poserFreq = (f) => save('vinted_urssaf_freq', f);
  const jour = (d) => `${d.getDate() === 1 ? '1er' : d.getDate()} ${d.toLocaleDateString(localeCourante(), { month: 'long' })}`;
  const sTitre = { fontSize: 15, fontWeight: 700, color: C.text, letterSpacing: -0.15 };
  const sCarte = { padding: '16px 18px', margin: 0, height: '100%', boxSizing: 'border-box' };
  // (9 nov.) Le détail vient de src/profilFiscal.js (`detailTaux`), selon SON activité.
  const lignesTaux = detailTaux({ activite, liberatoire: vl === 'oui' || (vl == null && !!vlTaux), acre }).map((l) => [l.quoi, l.taux, l.note]);
  const tauxLib = TAUX_ACTIVITE[activite === 'services' ? 'services' : 'vente'].liberatoire;
  // ── 1. Profil ──
  const profil = (
    <Card style={sCarte}>
      <div data-micro-profil={vl || 'passu'}>
        <div style={{ ...sTitre, marginBottom: 6 }}>{tr('compta.profilUrssaf')}{' '}<Pourquoi titre={tr('compta.profilUrssaf')}>{tr('compta.vrmLitEspace')}</Pourquoi></div>
        <LigneProfil titre={tr('compta.declares')} attr={{ 'data-micro-freq': freq }} aide={phraseRythme(freq, now) + " L'URSSAF ne propose que ces deux rythmes (pas d'annuel)."}>
          <Segmente label={tr('compta.rythmeDeclaration')} value={freq} onChange={poserFreq}
            options={[{ v: 'mensuel', l: 'Par mois', data: { 'data-micro-freq-choix': 'mensuel' } }, { v: 'trimestriel', l: 'Par trimestre', data: { 'data-micro-freq-choix': 'trimestriel' } }]} />
        </LigneProfil>
        <LigneProfil titre={tr('compta.versementLiberatoireImpot')} attr={{ 'data-micro-vl': vl || 'passu' }}
          aide={<>
            {vl == null && optsPret ? <div data-micro-vl-question="" style={{ color: C.warn, fontWeight: 600, marginBottom: 4 }}>{tr('compta.confirmerAsChoisi')}{vlTaux ? tr('compta.tauxActuelLaisse', { pctFr: String(pctFr(taux)) }) : ''}</div> : null}
            {vl === 'oui' ? <>{tr('compta.impotRevenu')}{String(tauxLib).replace('.', ',')}{tr('compta.partAvecCotisations')} {freq === 'mensuel' ? tr('compta.chaqueMois') : tr('compta.chaqueTrimestre')}.</> : vl === 'non' ? <>{tr('compta.impotRevenuCalcule')}</> : <>{tr('compta.impotRevenuPaye')}{String(tauxLib).replace('.', ',')}{tr('compta.partDeclarationRevenus')}</>}
            <Pourquoi label={tr('compta.commentSavoirJe')}>{tr('compta.autoentrepreneurUrssafFr')}{String(tauxLib).replace('.', ',')}{tr('compta.texte2')} {activite === 'services' ? tr('compta.prestationsServices') : tr('compta.achatRevente')}{tr('compta.payeMemeRythme')}{s ? <> {tr('compta.possibleRevenuFiscal')} {eurRond(s.rfrLiberatoire)} {tr('compta.personneSeuleDemande')}</> : null}</Pourquoi>
          </>}>
          <Segmente label={tr('compta.versementLiberatoire')} value={vl} onChange={(v) => poserOptions({ liberatoire: v })}
            options={[{ v: 'oui', l: 'Oui', data: { 'data-taux-option': 'liberatoire' } }, { v: 'non', l: 'Non', data: { 'data-micro-vl-choix': 'non' } }]} />
        </LigneProfil>
        <LigneProfil titre={tr('compta.debutActivite')} attr={{ 'data-micro-debut': debutLu ? debutLu.iso : 'passu' }}
          aide={debutLu && debutLu.jour == null ? <span data-micro-debut-jour="">{tr('compta.debutJourManque')}</span> : !debutLu ? <span>{tr('compta.debutPourquoi')}</span> : null}>
          <input type="date" value={debutLu && debutLu.jour != null ? debutLu.iso : ''} max={auj} onChange={(e) => poserDebut(e.target.value)} data-micro-debut-champ=""
            aria-label={tr('compta.debutActivite')} style={{ border: `1px solid ${C.border}`, background: C.bg, color: C.text, borderRadius: 12, padding: '9px 11px', fontSize: 15, fontFamily: 'inherit', minHeight: 44, boxSizing: 'border-box' }} />
        </LigneProfil>
        <LigneProfil titre={tr('compta.acrePremiereAnnee')} attr={{ 'data-micro-acre': acre === 'apres' ? 'apres' : acre ? 'oui' : 'non', 'data-acre-source': tVig.source }}
          aide={<>
            {phraseAcre}
            {varianteDate && varianteDate !== (acre === 'apres' ? 'apres' : 'avant') ? <div data-acre-variante={varianteDate}>{tr(varianteDate === 'apres' ? 'compta.acreDateApres' : 'compta.acreDateAvant')}</div> : null}
            <Pourquoi titre={tr('compta.acrePremiereAnnee')}>{tr('compta.acreAide')}</Pourquoi>
          </>}>
          <Segmente label={tr('compta.acre')} value={acre === 'apres' ? 'apres' : acre ? 'oui' : 'non'} onChange={(v) => poserOptions({ acre: v === 'apres' ? 'apres' : v === 'oui' })}
            options={[{ v: 'non', l: tr('compta.acreNon') }, { v: 'oui', l: tr('compta.acreAvant'), data: { 'data-taux-option': 'acre' } }, { v: 'apres', l: tr('compta.acreApres'), data: { 'data-taux-option': 'acre2026' } }]} />
        </LigneProfil>
        <div data-statut-taux={String(taux)} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{tr('compta.taux')}</span>
            <span className="vrm-display" style={{ fontSize: 20, fontWeight: 700, color: C.text, fontVariantNumeric: 'tabular-nums' }}>{pctFr(taux)}</span>
          </div>
          {officiel ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '4px 12px', marginTop: 8, fontSize: 13, color: C.muted }}>
              {lignesTaux.map(([l, t, n]) => <React.Fragment key={l}><span>{l} <span style={{ fontSize: 12 }}>· {n}</span></span><span style={{ color: C.text, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{pctFr(t)}</span></React.Fragment>)}
            </div>
          ) : <div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{tr('compta.poseMainDans')}</div>}
          <div data-micro-activite={activite} style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>{tr('compta.tauxOfficiels2026')} {activite === 'services' ? tr('compta.prestationsServicesBic') : tr('compta.achatRevente2')}{tr('compta.verifierEspaceUrssaf')}</div>
        </div>
      </div>
    </Card>
  );
  // ── 2. Calendrier ──
  const calendrier = (
    <Card style={sCarte}>
      <div data-micro-calendrier={freq}>
        <div style={sTitre}>{tr('compta.calendrier')}{' '}<Pourquoi titre={tr('compta.calendrier')}>
          {freq === 'mensuel' ? tr('compta.chiffreAffairesMois') : tr('compta.chiffreAffairesTrimestre')}
          {vl === 'oui' ? tr('compta.impotPartMeme', { replace: String(String(tauxLib).replace('.', ',')) }) : vl === 'non' ? tr('compta.impotRevenuPaie') : ''}
        </Pourquoi></div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8 }}>
          {cal.map((p, i) => {
            const notee = regPret && p.ym.every((ym) => moisDeclare(regLu, ym));
            const presse = !notee && p.ouverte && p.joursRestants <= 7;
            return (
              <div key={p.periode} data-micro-echeance={p.ym.join(',')} data-micro-echeance-etat={notee ? 'notee' : p.ouverte ? 'ouverte' : 'avenir'}
                style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '2px 12px', alignItems: 'baseline', padding: '10px 0', borderTop: i ? `1px solid ${C.border}` : 'none' }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: C.text, textTransform: 'capitalize' }}>{p.periode}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: notee ? C.muted : presse ? C.warn : C.muted, whiteSpace: 'nowrap' }}>
                  {/* (29 oct., revue) « notée déclarée » est déjà dit par le suivi juste
                      au-dessus : ici, une coche (son nom reste pour un lecteur d'écran). */}
                  {notee ? <span role="img" aria-label={tr('compta.noteeDeclaree')}>✓</span> : !p.ouverte ? tr('compta.venir') : p.joursRestants <= 0 ? tr('compta.dernierJourAujourd') : tr('compta.restants', { joursRestants: String(p.joursRestants) })}
                </span>
                <span style={{ gridColumn: '1 / -1', fontSize: 13, color: C.muted }}>{trj('compta.declarerPayer', { jour: jour(p.ouvre), jour2: jour(p.limite) })}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
  // ── 3. Seuils ──
  let seuils;
  if (!s) seuils = null;
  else if (!jauge) seuils = (
    <Card style={sCarte}><div data-micro-seuils="passu"><div style={sTitre}>{trj('compta.seuils', { getFullYear: now.getFullYear() })}</div><div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{tr('compta.encoreCalcule')}</div></div></Card>
  );
  else {
    const j = jauge, am = j.partiel ? 'au moins ' : '';
    const tvaTxt = {
      due_depuis_janvier: <>{tr('compta.chiffreAffaires')} {j.annee - 1} {tr('compta.depasse')} {eurRond(j.seuils.tvaBase)} {tr('compta.tvaDueDepuis')} {j.annee}{tr('compta.verifieAvecService')}</>,
      majore_depasse: <>{tr('compta.seuilMajore')} {eurRond(j.seuils.tvaMajore)} {tr('compta.depasseTvaDue')} <b>{tr('compta.depuisJourDepassement')}</b>{tr('compta.contacteServiceImpots')}</>,
      base_depasse: <>{tr('compta.seuil')} {eurRond(j.seuils.tvaBase)} {tr('compta.depasseRestesSans')} {j.annee + 1}{tr('compta.attentionDela')} {eurRond(j.seuils.tvaMajore)} {tr('compta.encore2')} {eurMicro(j.tva.resteMajore)}{tr('compta.seraitDueTout')}</>,
      proche: <>{tr('compta.plus')} {eurMicro(j.tva.reste)} {tr('compta.avantSeuil')} {eurRond(j.seuils.tvaBase)}.</>,
      ok: <>{tr('messages.encore')} {am ? tr('compta.plus2') : ''}{eurMicro(j.tva.reste)} {tr('compta.avant')} {eurRond(j.seuils.tvaBase)}{tr('compta.delaFacturesTva')}</>,
      // (24 déc., 155) L'année de création : le CA (un minimum) ramené à 365 jours dépasse déjà le seuil de base (293 B, BOFiP).
      ramene_depasse: <>{trj('compta.tvaRamene', { ramene: eurRond(j.tva.ramene || 0), jours: j.tva.rameneJours || 0, seuil: eurRond(j.seuils.tvaBase), annee: j.annee + 1 })}</>,
    }[j.tva.etat];
    const plafTxt = {
      sortie: <>{tr('compta.plafondDepasseDeux')} {j.annee + 1}{tr('compta.parlesComptable')}</>,
      depasse: <>{tr('compta.plafondDepasseAnnee')}</>,
      proche: <>{tr('compta.plus')} {eurMicro(j.plafond.reste)} {tr('compta.avantPlafond')}</>,
      ok: <>{tr('messages.encore')} {am ? tr('compta.plus2') : ''}{eurMicro(j.plafond.reste)} {tr('compta.marge')}</>,
    }[j.plafond.etat];
    seuils = (
      <Card style={sCarte}>
        <div data-micro-seuils="lu" data-micro-ca={String(j.ca)} data-micro-partiel={j.partiel ? '1' : ''} data-micro-tva={j.tva.etat} data-micro-plafond={j.plafond.etat} data-micro-projection={j.projection == null ? '' : String(j.projection)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span style={sTitre}>{trj('compta.seuils2', { annee: j.annee })}</span>
            <span style={{ fontSize: 13, color: C.muted }}>{tr('journee.recu')} {j.annee} : <b className="vrm-display" style={{ color: C.text, fontSize: 17 }}>{am && !j.ca ? '—' : <>{am}{eurMicro(j.ca)}</>}</b><SourceChiffre id="seuils-ca">{tr('compta.sommeMois')} {j.annee} {tr('compta.chiffreAffairesDeclare')}{j.mois} {tr('compta.moisPortentVentes')}{j.aDaterSur ? <>{tr('compta.plus3')} {j.aDaterSur.n} {tr('compta.venteN', { n: j.aDaterSur.n })} {tr('compta.vendueN', { n: j.aDaterSur.n })} {tr('compta.texte3')} {j.annee} {tr('compta.encoreDateeN', { n: j.aDaterSur.n })} ({eurMicro(j.aDaterSur.ca)})</> : null}.</SourceChiffre></span>
          </div>
          {j.aDaterSur ? <div data-micro-adater-sur={String(j.aDaterSur.n)} style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{trj('compta.dontVentesVendues', { n: j.aDaterSur.n, annee: j.annee, eurMicro: eurMicro(j.aDaterSur.ca) })}</div> : null}
          {j.partiel ? <div data-micro-partiel-texte="" style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{trj('compta.minimum', { x: j.raisons.join(' · ') })}</div> : null}
          <div style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, marginBottom: 6 }}>
              <span style={{ fontWeight: 600, color: C.text }}>{tr('compta.franchiseTva')}</span>
              <span style={{ color: j.tva.etat === 'ok' ? C.muted : C.warn, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{trj('compta.texte4', { pctFr: pctFr(Math.round(j.tva.pct)), eurRond: eurRond(j.seuils.tvaBase) })}</span>
            </div>
            <JaugeBarre attr={{ 'data-micro-jauge': 'tva' }} pct={j.ca / j.seuils.tvaMajore * 100} marques={[j.seuils.tvaBase / j.seuils.tvaMajore * 100]} etat={j.tva.etat} />
            <div style={{ position: 'relative', height: 16, fontSize: 11, color: C.muted, marginTop: 3 }}>
              <span style={{ position: 'absolute', left: 0 }}>0</span>
              <span style={{ position: 'absolute', right: `${100 - j.seuils.tvaBase / j.seuils.tvaMajore * 100}%`, transform: 'translateX(50%)', whiteSpace: 'nowrap' }}>{eurRond(j.seuils.tvaBase)}</span>
            </div>
            <div style={{ fontSize: 12, color: C.muted }}>{tr('compta.traitSeuil')}{' '}<Pourquoi titre={tr('compta.franchiseTva')}>{trj('compta.traitMarqueSeuil', { eurRond: eurRond(j.seuils.tvaMajore) })}</Pourquoi></div>
            <div data-micro-tva-texte="" style={{ fontSize: 13, color: j.tva.etat === 'ok' ? C.muted : C.text, marginTop: 6, lineHeight: 1.5 }}>{tvaTxt}</div>
            {j.tva.ramene != null && j.tva.etat !== 'ramene_depasse' ? <div data-micro-tva-ramene={String(j.tva.ramene)} style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{trj('compta.tvaRameneInfo', { ramene: eurRond(j.tva.ramene), jours: j.tva.rameneJours, seuil: eurRond(j.seuils.tvaBase), annee: j.annee + 1 })} <Pourquoi titre={tr('compta.franchiseTva')}>{tr('compta.prorataSourceTva')}</Pourquoi></div> : null}
          </div>
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, marginBottom: 6 }}>
              <span style={{ fontWeight: 600, color: C.text }}>{tr('compta.plafondMicroEntreprise')}</span>
              <span style={{ color: j.plafond.etat === 'ok' ? C.muted : C.warn, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{trj('compta.texte4', { pctFr: pctFr(Math.round(j.plafond.pct)), eurRond: eurRond(j.plafond.seuil) })}</span>
            </div>
            <JaugeBarre attr={{ 'data-micro-jauge': 'plafond' }} pct={j.plafond.pct} etat={j.plafond.etat} />
            <div data-micro-plafond-texte="" style={{ fontSize: 13, color: j.plafond.etat === 'ok' ? C.muted : C.text, marginTop: 6, lineHeight: 1.5 }}>{plafTxt}</div>
            {j.plafond.prorata ? <div data-micro-plafond-prorata={String(j.plafond.seuil)} style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{trj('compta.plafondProrata', { seuil: eurRond(j.plafond.seuil), jours: j.plafond.prorata.jours, annuel: eurRond(j.plafond.annuel) })} <Pourquoi titre={tr('compta.plafondMicroEntreprise')}>{tr('compta.prorataSourcePlafond')}</Pourquoi></div>
              : j.plafond.prorataManque ? <div data-micro-plafond-prorata="jour" style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{tr('compta.plafondProrataJour')}</div> : null}
          </div>
          {/* (3 nov.) « Vers quel mois » : projection LINÉAIRE sur les mois finis
              (`moisAtteinte`, src/seuilsAnnee.js) — seulement si le total est complet
              et porte au moins 2 mois finis ; sinon rien. Remplace « tu finirais
              l'année vers X € » (jour par jour, mois en cours compris) : deux
              estimations sur une carte se seraient contredites. */}
          {(() => {
            const at = [['tva', 'TVA', j.seuils.tvaBase, j.tva.etat === 'ok' || j.tva.etat === 'proche'], ['plafond', 'Plafond', j.seuils.plafondVente, j.plafond.etat === 'ok' || j.plafond.etat === 'proche']]
              .map(([k, lib, seuil, sous]) => ({ k, lib, r: sous ? moisAtteinte({ ligne, now, seuil }) : null }))
              .filter((x) => x.r && x.r.mois != null);
            return at.length ? (
              <div data-micro-projection-texte="" style={{ marginTop: 14, paddingTop: 10, borderTop: `1px solid ${C.border}`, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {at.map((x) => (
                  <div key={x.k} data-micro-atteinte={x.k} data-mois={x.r.mois} data-base={x.r.base} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
                    <span style={{ color: C.text, fontWeight: 600, whiteSpace: 'nowrap' }}>{trj('compta.vers', { lib: x.lib, nom: x.r.nom })}</span>
                    <span style={{ color: C.muted, whiteSpace: 'nowrap' }}>{tr('compta.estimation')}</span>
                  </div>
                ))}
              </div>
            ) : null;
          })()}
          <Dac7Plateformes ligne={ligne} annee={j.annee} />
          <Pourquoi label={tr('compta.viennentCesSeuils')}>{trj('compta.seuilsVenteMarchandises', { annee: j.annee, verifie: j.seuils.verifie, eurRond: eurRond(j.seuils.tvaBase), eurRond2: eurRond(j.seuils.tvaMajore), eurRond3: eurRond(j.seuils.plafondVente) })}</Pourquoi>
        </div>
      </Card>
    );
  }
  // ── 4. Ta déclaration de revenus (et la CFE) ──
  const dr = declarationRevenus({ ligne, now, liberatoire: vl });
  const cfe = rappelCfe(now);
  const impots = (
    <Card style={sCarte}>
      <div data-micro-impots={dr ? 'lu' : 'passu'} data-micro-impots-annee={dr ? String(dr.annee) : ''} data-micro-impots-ca={dr ? String(dr.ca) : ''} data-micro-impots-cases={dr ? dr.cases.join(',') : ''}>
        <div style={sTitre}>{tr('compta.declarationRevenus')}</div>
        {!dr ? <div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{tr('compta.encoreCalcule')}</div> : (<>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 1.5 }}>
            {dr.enCours ? <>{tr('compta.revenus')} {dr.annee}{tr('compta.declarerPrintemps')} {dr.annee + 1} {tr('compta.instant')}</> : <>{tr('compta.revenus')} {dr.annee}{tr('compta.declarerPrintempsDeclaration')}</>}
          </div>
          {/* (14 nov., lot argent-choix) Le montant, la case et leur source vivent dans « Ta déclaration de
              revenus », en tête de Déclarer : ici, un renvoi (§7 : un nombre s'écrit une fois sur un écran). */}
          <button type="button" className="vrm-lien-action" data-micro-impots-voir="" onClick={() => { try { document.getElementById('compta-revenus').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {} }}
            style={{ marginTop: 6, border: 'none', background: 'transparent', color: C.accentTexte, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, padding: 0, minHeight: 44, cursor: 'pointer', textAlign: 'left' }}>{tr('ac.dr.voir')}</button>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 1.5 }}>
            {dr.liberatoire === 'oui' ? <>{tr('compta.impotDejaPaye')}</>
              : <>{tr('compta.chiffreAffairesBrut')}</>}
            {dr.partiel ? <> {tr('compta.minimum2')} {dr.raisons.join(' · ')}.</> : null}
            {' '}{tr('compta.compareAvecTotal')} <Pourquoi>{tr('compta.vrmCompteCapte')}</Pourquoi>
          </div>
        </>)}
        {cfe ? <div data-micro-cfe="" style={{ fontSize: 13, color: C.text, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.border}`, lineHeight: 1.5 }}>{tr('compta.cfeAsRecu')} <b>{cfe.limite}</b> {tr('compta.impotsGouvFr')} <Pourquoi label={tr('compta.avis')}>{tr('compta.payerDansEspace')}</Pourquoi></div> : null}
      </div>
    </Card>
  );
  // (29 oct.) Sur ordinateur, le calendrier et les seuils côte à côte (puis le
  // profil et l'impôt) : une carte pleine largeur de 1 300 px pour trois lignes
  // de dates laissait l'écran à moitié vide. Au téléphone, une colonne.
  // (29 oct., « c'est trop incompréhensible ») Ces quatre cartes se LISENT de
  // temps en temps : repliées sous une ligne qui dit ce qu'il y a dedans. Elles
  // s'ouvrent d'elles-mêmes quand quelque chose demande son attention (le
  // versement libératoire pas encore répondu, un seuil proche ou dépassé).
  // (16 nov., confiance-clients, point 8) Le calendrier fiscal de l'année : SON rythme tel qu'enregistré (absent ⇒
  // « rythme à choisir », jamais le défaut), SON registre « déclaré », la ligne publiée (TVA seulement si dépassée).
  const calendrierAn = <CalendrierFiscalCarte regime="micro" freq={load('vinted_urssaf_freq', null)} declare={regPret ? regLu : null} ligne={ligne || null} activite={activite} debut={load('vrm_debut_activite', null)} now={now} Carte={Card} style={sCarte} titreStyle={sTitre}/>;
  const aConfirmer = optsPret && vl == null;
  const seuilAlerte = besoin && !aConfirmer;
  const prochaine = (cal || []).find((c) => !(regPret && c.ym.every((m) => moisDeclare(regLu, m))));
  return (<details className="vrm-repli vrm-micro-repli" data-micro-repli={microOuvert ? 'ouvert' : 'ferme'} data-micro-attention={besoin ? '1' : ''} open={microOuvert} onToggle={(e) => setMicroOuvert(e.currentTarget.open)} style={{ margin: '12px 0', background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '4px 16px 12px' }}>
    <summary>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: '1 1 auto', minWidth: 0 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{tr('compta.microEntreprise')}</span>
        <span style={{ fontSize: 13, color: besoin ? (C.warn || 'var(--n-ambre)') : C.muted, fontWeight: 400, lineHeight: 1.4 }}>{aConfirmer ? tr('compta.1QuestionConfirmer') : ''}{seuilAlerte ? tr('compta.seuilApproche') : ''}{tr('compta.taux2')} {String(taux).replace('.', ',')}&nbsp;%{prochaine ? ` · ${prochaine.periode} à déclarer avant le ${prochaine.limite.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' })}` : ''} {tr('compta.seuilsImpots')}</span>
      </span>
    </summary>
    <div data-micro-entreprise="" className="vrm-micro-grille" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))', gap: 12, alignItems: 'stretch', marginTop: 8 }}>{calendrier}{seuils}{profil}{impots}{calendrierAn}</div>
  </details>);
}
// (14 nov., lot argent-choix — proposition 82) « Ta déclaration de revenus » PRÊTE, en tête de Déclarer :
// chaque montant avec sa case et sa source (src/declarationAnnuelle.js, sur `declarationRevenus`).
// Les mêmes entrées que la carte de la micro-entreprise : statut (jamais deviné), ligne publiée, SA réponse.
function DeclarationAnnuelleCarte() {
  const regime = useRegimeFiscal();
  const ligne = useLigneUrssaf();
  const [opts, optsPret] = useLigneSynchro('vrm_micro_options', lireOptionsMicro);
  const D = React.useMemo(() => declarationAnnuelle({ ligne: ligne === undefined ? undefined : ligne, now: new Date(), liberatoire: optsPret ? opts.liberatoire : null, regime: optsPret ? regime : undefined }), [ligne, opts, optsPret, regime]);
  // (24 déc., compta-juste-2, 157 et 165) Tes charges face aux 71 % (à titre d'information) et les ventes « affaire personnelle » DITES.
  const [releveAb] = useLigneSynchro('vrm_stats_ventes', lireReleveVentes);
  const [comptaAb, comptaAbPret] = useLigneSynchro('vrm_compta', lireComptaSynchro);
  const Ab = React.useMemo(() => {
    if (!D || !D.annee || regime !== 'micro' || !Array.isArray(releveAb && releveAb.l)) return null;
    let charges = null; try { charges = comptaAbPret ? comptaChargesAnnee(comptaAb, D.annee).total : null; } catch (_) { charges = null; }
    return chargesFaceAbattement(releveAb.l, { annee: D.annee, chargesAnnee: charges });
  }, [D, regime, releveAb, comptaAb, comptaAbPret]);
  return <><DeclarationAnnuelle D={D} fmt={eurMicro} /><NoteVentesPerso d={DEPS_CJ2}/><AbattementCarte R={Ab}/></>;
}
function SuiviUrssaf({ onNav, sansTitre = false }) {
  const v = useLigneUrssaf();
  const [regLu, regPret] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  // Son rythme : synchronisé (§5.49) et suivi s'il le change ailleurs.
  const freq = useFreqUrssaf();
  const PCs = usePrecompte();
  const [ouvert, setOuvert] = React.useState(false);
  const [edit, setEdit] = React.useState(null);   // { ym, montant, paye, erreur? }
  const suivi = React.useMemo(() => regPret ? suiviUrssaf({ freq, declare: regLu, ligne: v, precompte: precomptePour({ ligne: v, ...PCs.ctx }) }) : undefined, [regPret, regLu, v, freq, PCs.ctx]);
  const eur = (n) => n == null ? '—' : `${Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`;
  const jour = (d) => new Date(d).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', year: 'numeric' });
  const nomMois = (ym) => MOIS_NOMS_FR[Number(String(ym).slice(5)) - 1];
  const ETAT = { declaree: 'Notée déclarée', a_declarer: 'À déclarer', en_retard: 'Pas notée', en_cours: 'En cours' };
  const ambre = C.warn || C.amber || 'var(--n-ambre)';
  // (2 nov.) Dans « Le détail », le repli porte déjà le titre : pas de redite.
  const titre = sansTitre ? null : <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{tr('compta.suiviDeclarationsUrssaf')}</div>;
  if (suivi === undefined) return <Card style={{ padding: '14px 16px', marginTop: sansTitre ? 0 : 12 }}><div data-suivi-urssaf="charge">{titre}<div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{tr('compta.lectureDeclarations')}</div></div></Card>;
  if (suivi === null) return <Card style={{ padding: '14px 16px', marginTop: sansTitre ? 0 : 12 }}><div data-suivi-urssaf="passu">{titre}<div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{tr('compta.jeAiPu3')}</div></div></Card>;
  const lignes = ouvert ? suivi.lignes : suivi.lignes.slice(0, 4);
  const a = suivi.annee;
  const exporter = () => telechargerFichier(new Blob(['﻿' + suiviUrssafCsv(suivi)], { type: 'text/csv;charset=utf-8' }), `vrm-suivi-urssaf-${jourParis()}.csv`, 'text/csv;charset=utf-8');
  const ouvrirEdit = (ym) => { const d = (regLu || {})[ym] || {}; setEdit({ ym, montant: d.montant != null ? String(d.montant).replace('.', ',') : '', paye: d.paye != null ? String(d.paye).replace('.', ',') : '' }); };
  const enregistrer = () => {
    const m = lireMontantSaisi(edit.montant), p = lireMontantSaisi(edit.paye);
    if (m === undefined || p === undefined) { setEdit((e) => ({ ...e, erreur: 'Un montant en euros, avec au plus deux chiffres après la virgule (ex. 1 234,50).' })); return; }
    if (!completerDeclaration(edit.ym, { montant: m, paye: p })) { setEdit((e) => ({ ...e, erreur: "Tes déclarations ne sont pas encore chargées — rien n'est écrit, réessaie dans un instant." })); return; }
    setEdit(null);
  };
  const champ = { border: `1px solid ${C.border}`, borderRadius: 12, padding: '8px 10px', fontSize: 17, background: C.bg, color: C.text, width: '100%', maxWidth: 200, minHeight: 44, boxSizing: 'border-box', fontFamily: 'inherit' };
  const btn = { fontSize: 13, fontWeight: 600, color: C.text, background: 'transparent', border: `1px solid ${C.border}`, borderRadius: 12, padding: '8px 14px', minHeight: 44, cursor: 'pointer', fontFamily: 'inherit' };
  return (
    <Card style={{ padding: '14px 16px', marginTop: sansTitre ? 0 : 12 }}>
      <div data-suivi-urssaf="lu" data-suivi-retard={String(suivi.enRetard)} data-suivi-regul={String(suivi.aRegulariser)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {titre}
          {suivi.lignes.length ? <button type="button" className="vrm-lien-action" data-suivi-export="" onClick={exporter} style={{ background: 'none', border: 'none', color: C.accentTexte, fontSize: 13, fontWeight: 600, padding: 0, minHeight: 44, cursor: 'pointer', fontFamily: 'inherit' }}>{tr('compta.exporterCsv')}</button> : null}
        </div>
        <div data-suivi-annee={a.annee} data-suivi-annee-ca={String(a.ca)} data-suivi-annee-paye={a.paye == null ? '' : String(a.paye)} style={{ fontSize: 13, color: C.muted, marginTop: 2, lineHeight: 1.5 }}>
          {a.n === 0 ? <>{tr('compta.aucuneDeclarationNotee')} {a.annee}{tr('compta.apresChaqueDeclaration')}</>
            : a.periodes === 1 ? <>{a.annee} : {freq === 'mensuel' ? tr('compta.1MoisNote') : tr('compta.1PeriodeNotee')} {tr('compta.detailJusteDessous')}</>
            : <>{a.annee} : <b style={{ color: C.text }}>{eur(a.ca)}</b> {tr('compta.declares2')} {a.n} {tr('compta.mois')} {a.paye != null ? <>{tr('compta.cotisationsPayees')} <b style={{ color: C.text }}>{eur(a.paye)}</b></> : <>{tr('compta.cotisations')} <b style={{ color: C.text }}>{eur(a.estime)}</b> {tr('compta.estimeesNoteAs')}</>}</>}
        </div>
        {suivi.enRetard > 0 ? <div data-suivi-retard-texte="" style={{ fontSize: 13, color: C.text, marginTop: 8, lineHeight: 1.5 }}>{suivi.enRetard === 1 ? tr('compta.1PeriodePassee') : tr('compta.periodesPasseesSont', { enRetard: String(suivi.enRetard) })} {tr('compta.noteeN', { n: suivi.enRetard })} {tr('compta.declaree')}{(() => { const n = suivi.lignes.filter((l) => l.etat === 'a_declarer').length; return n ? <span data-suivi-a-declarer={n}> {tr('compta.texte5')} {n === 1 ? tr('compta.1Autre') : tr('compta.autresSont', { x: String(n) })} {tr('compta.declarerMaintenant')}</span> : null; })()}.{suivi.enRetard > 1 ? tr('compta.asDejaDeclarees') : tr('compta.asDejaDeclaree')} {tr('compta.declarationRetardPeut')}</div> : null}
        {(() => {
          const aNoter = suivi.lignes.filter((l) => l.etat === 'en_retard' || l.etat === 'a_declarer').flatMap((l) => l.aNoter);
          return aNoter.length >= 2 ? (
            <button type="button" data-suivi-serie={aNoter.length} onClick={() => demanderSerieDeclaration(aNoter, onNav)} style={{ ...btn, marginTop: 8, alignSelf: 'flex-start' }}>{trj('compta.noterMesMois', { aNoterN: aNoter.length })}</button>) : null;
        })()}
        {suivi.aRegulariser > 0 ? <div data-suivi-regul-texte="" style={{ fontSize: 13, color: C.text, marginTop: 8, lineHeight: 1.5 }}>{tr('compta.ajouterProchaineDeclaration')} <b>{eur(suivi.aRegulariser)}</b> (≈ {eur(aPayerUrssaf(suivi.aRegulariser, tauxUrssaf()))} {tr('compta.cotisations2')} <Pourquoi>{tr('compta.ventesVrmCompte')}</Pourquoi></div> : null}
        {suivi.lignes.length === 0 ? <div style={{ fontSize: 13, color: C.muted, marginTop: 10 }}>{tr('compta.rienSuivre12')}</div> : (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 10 }}>
            {lignes.map((l) => {
              const ambreEtat = l.etat === 'en_retard' || l.urgent;
              const sousEtat = l.etat === 'declaree' && l.at ? ` le ${jour(l.at)}`
                : l.etat === 'en_cours' ? ` · à déclarer avant le ${jour(l.dueDate)}`
                : l.etat === 'en_retard' ? ` · échéance passée le ${jour(l.dueDate)}`
                : l.joursRestants <= 0 ? " · dernier jour aujourd'hui" : l.joursRestants === 1 ? ' · avant demain soir' : ` · avant le ${jour(l.dueDate)} (${l.joursRestants} j)`;
              const editeIci = edit && l.yms.includes(edit.ym);
              return (
                <div key={l.label} data-suivi-periode={l.label} data-suivi-etat={l.etat} data-suivi-urgent={l.urgent ? '1' : ''} data-suivi-calc={l.caCalc == null ? '' : String(l.caCalc)} data-suivi-decl={l.caDecl == null ? '' : String(l.caDecl)} data-suivi-paye={l.paye == null ? '' : String(l.paye)} data-suivi-ecart={l.ecart == null ? '' : String(l.ecart)}
                  style={{ borderTop: `1px solid ${C.border}`, padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 15, fontWeight: 600, color: C.text, textTransform: 'capitalize' }}>{l.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: ambreEtat ? ambre : C.muted }}>{ETAT[l.etat]}{sousEtat}</span>
                  </div>
                  {l.etat === 'declaree' ? (
                    <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>
                      {tr('compta.declare')} <b style={{ color: C.text }}>{eur(l.caDecl)}</b>{l.caTape ? '' : tr('compta.chiffreVrmQuand')}{l.regle === 'vente' ? tr('compta.dateVente2') : ''}
                      {' · '}{l.paye != null ? <>{tr('compta.cotisationsPayees')} <b style={{ color: C.text }}>{eur(l.paye)}</b></> : <>{tr('compta.cotisations')} {eur(l.aPayerDecl)} <span>{tr('compta.notees')}</span></>}
                      {l.ecart ? <div data-suivi-ecart-texte="" style={{ marginTop: 2 }}>{l.ecart < 0
                        ? <>{tr('compta.vrmCompteAujourd')} <b style={{ color: C.text }}>{eur(-l.ecart)}</b> {tr('compta.moinsVentesDeclarees')}</>
                        : <>{tr('compta.vrmCompteAujourd')} <b style={{ color: C.text }}>{eur(l.ecart)}</b> {tr('compta.plusVentesPeriode')} {eur(l.aPayerEcart)} {tr('compta.cotisations2')}</>}</div> : null}
                      {l.partiel && l.caCalc > 0 ? <div style={{ marginTop: 2 }}>{trj('compta.vrmCompteMoins', { eur: eur(l.caCalc) })}</div> : null}
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>
                      {/* (29 oct., revue) Le mois EN COURS : son « à payer » est déjà dans
                          « Ta déclaration URSSAF » juste au-dessus (§7, une phrase une fois) ;
                          ici, seulement ce qui est reçu jusqu'ici. */}
                      {l.caCalc == null ? tr('compta.encoreCalcule') : l.etat === 'en_cours' ? <>{tr('compta.recuJusquIci')} {l.partiel && !l.caCalc ? '—' : <>{l.partiel ? tr('journee.moins3') : ''}<b style={{ color: C.text }}>{eur(l.caCalc)}</b></>}</> : l.partiel && !l.caCalc ? <>{tr('stats.recu')} —</> : <>{tr('stats.recu')} {l.partiel ? tr('journee.moins3') : ''}<b style={{ color: C.text }}>{eur(l.caCalc)}</b> {tr('compta.payer')} {l.partiel ? tr('journee.moins3') : ''}<b style={{ color: C.text }}>{eur(l.aPayerCalc)}</b></>}
                      {l.yms.length > 1 && l.aNoter.length < l.yms.length ? <> {tr('compta.note')} {l.yms.length - l.aNoter.length} {tr('compta.mois2')} {l.yms.length}</> : null}
                    </div>
                  )}
                  {editeIci ? (
                    <div data-suivi-edit={edit.ym} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                      {l.yms.length > 1 ? <div style={{ fontSize: 13, color: C.text, fontWeight: 600, textTransform: 'capitalize' }}>{nomMois(edit.ym)}</div> : null}
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12, color: C.muted }}>{tr('compta.caDeclareTel')}
                        <input data-suivi-edit-ca inputMode="decimal" value={edit.montant} onChange={(e) => setEdit((x) => ({ ...x, montant: e.target.value, erreur: null }))} placeholder={tr('compta.ex1234')} style={champ} /></label>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12, color: C.muted }}>{tr('compta.cotisationsPayees2')}
                        <input data-suivi-edit-paye inputMode="decimal" value={edit.paye} onChange={(e) => setEdit((x) => ({ ...x, paye: e.target.value, erreur: null }))} placeholder={tr('compta.ex15320')} style={champ} /></label>
                      {edit.erreur ? <div role="alert" style={{ fontSize: 13, color: ambre }}>{edit.erreur}</div> : null}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="sb-btn-plein" data-suivi-edit-ok="" onClick={enregistrer} style={{ ...btn, background: C.accent, color: C.onAccent || '#fff', border: 'none' }}>{tr('lbcplus.remise.enregistrer')}</button>
                        <Bouton variante="discret" onClick={() => setEdit(null)} style={btn}>{tr('achats.annuler')}</Bouton>
                      </div>
                      <div style={{ fontSize: 12, color: C.muted }}>{tr('compta.seulsCesDeux')}</div>
                    </div>
                  ) : null}
                  {!editeIci && ((l.etat === 'a_declarer' || l.etat === 'en_retard') && l.aNoter.length > 0 || l.aCompleter.length > 0 || (l.etat === 'declaree')) ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                      {(l.etat === 'a_declarer' || l.etat === 'en_retard') && l.aNoter.length > 0 ? (
                        <button type="button" data-suivi-noter={l.aNoter[0]} onClick={() => demanderDeclaration(l.aNoter[0], onNav)} style={btn}>
                          {l.yms.length > 1 ? tr('compta.noterMaDeclaration', { nomMois: String(nomMois(l.aNoter[0])) }) : tr('compta.noterMaDeclaration2')}
                        </button>) : null}
                      {l.aCompleter.length > 0 ? (
                        <button type="button" data-suivi-completer={l.aCompleter[0]} onClick={() => ouvrirEdit(l.aCompleter[0])} style={btn}>
                          {l.yms.length > 1 ? tr('compta.completer', { nomMois: String(nomMois(l.aCompleter[0])) }) : tr('journee.completer')}
                        </button>) : l.etat === 'declaree' ? (
                        <button type="button" className="vrm-lien-action" data-suivi-corriger={l.yms[l.yms.length - 1]} onClick={() => ouvrirEdit(l.yms[l.yms.length - 1])} style={{ background: 'none', border: 'none', color: C.muted, fontSize: 13, padding: 0, minHeight: 44, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline' }}>{tr('compta.corrigerMontants')}</button>) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
            {suivi.lignes.length > 4 ? <button type="button" className="vrm-lien-action" data-suivi-tout="" onClick={() => setOuvert((o) => !o)} style={{ background: 'none', border: 'none', color: C.accentTexte, fontSize: 13, fontWeight: 600, padding: 0, minHeight: 44, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>{ouvert ? tr('stock.moins') : tr('compta.voirPeriodes', { x: String(suivi.lignes.length) })}</button> : null}
          </div>
        )}
      </div>
    </Card>
  );
}
function CarteUrssafMois({ liveStats, onNav }) {
  const v = useLigneUrssaf();
  // (28 nov., compta-finitions, point 3) La carte « Déclarer {période} » (`PrevisionUrssafCarte`, en tête de Déclarer) porte DÉJÀ
  // le montant à recopier, les cotisations, « J'ai déclaré » et « Ouvrir l'URSSAF » de la période ouverte : la même lecture
  // (`usePrevisionUrssaf`) dit ici si elle est montrée, pour ne pas les redire (§7 : un nombre, un geste, une fois).
  const { P: Pparcours } = usePrevisionUrssaf();
  const urssafMois = v ? v.mois : null;
  // `declare` : le registre « J'ai déclaré ce mois » était-il lu quand la ligne
  // a été publiée (`lu`) ou pas encore (`pasSu`) ? (revue du 6 octobre)
  // (11 nov., revue robustesse) `nonComptees` recopié : sans lui, « ce total est un minimum » ne s'affichait jamais.
  const urssafInfo = v ? { aDater: v.aDater || null, sources: v.sources || null, declare: v.declare || null, nonComptees: v.nonComptees || null } : null;
  const TAUX_URSSAF = tauxUrssaf() / 100;
  const now0 = new Date();
  const moisCourant = { nom: MOIS_NOMS_FR[now0.getMonth()] };
  const ymCour = `${now0.getFullYear()}-${String(now0.getMonth() + 1).padStart(2, '0')}`;
  const eCour = urssafMois ? urssafMois.find((m) => m.ym === ymCour) : null;
  const moisCourantCA = urssafMois ? (eCour ? eCour.ca : 0) : null;
  // Le nombre vient de la MÊME ligne que le montant : ils ne peuvent pas diverger.
  const moisCourantN = urssafMois ? (eCour ? (eCour.n || 0) : 0) : null;
  // (22 déc.) LE PRÉCOMPTE (src/urssafPrecompte.js), lu AVANT sa première lecture (audit-tdz).
  const PC = usePrecompte();
  // (22 déc.) Mois en cours avec un compte eBay PRO : à mettre de côté sur le RESTE seulement (`partageMois`) ; en lecture ⇒ « — ».
  const pcMois = eCour ? partageMois({ entree: entreeDuMois(v, ymCour) || eCour, ...PC.ctx }) : null;
  const pcMoisIci = pcMois && pcMois.concerne ? pcMois : null;
  const caMoisADeclarer = moisCourantCA == null ? null : !pcMoisIci ? moisCourantCA : (pcMoisIci.resteC == null || pcMoisIci.etat === 'encours' ? null : pcMoisIci.resteC / 100);
  const urssafEstime = caMoisADeclarer == null ? null : aPayerUrssaf(caMoisADeclarer, TAUX_URSSAF * 100);
  const netApresUrssaf = moisCourantCA == null ? null : netApresUrssafDe(moisCourantCA, TAUX_URSSAF * 100);
  // (29 oct.) UN réglage, posé dans « Ton profil URSSAF » : la carte le suit.
  const urssafFreq = useFreqUrssaf();
  const urssafDue = React.useMemo(() => nextUrssafDeadline(urssafFreq), [urssafFreq]);
  // (22 oct.) Le registre « J'ai déclaré ce mois », en TROIS états : `null` tant
  // que le nuage n'est pas arrivé (pas su ⇒ on ne dit pas « déclarée »).
  const [regLu, regPret] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  const registreDecl = regPret ? regLu : null;
  // Le « CA finalisé » de la prochaine échéance : les mois PUBLIÉS qui tombent
  // dans la période ; sans ligne publiée, `null` — un tiret, jamais un zéro.
  // (22 oct.) La MÊME règle que le rappel de Ma journée et la notification du 1er
  // (`montantPeriodeUrssaf`, §11) : des ventes sans date de versement, ou une
  // ligne publiée avant la fin de la période ⇒ le montant est un MINIMUM (§5).
  const montantEcheance = montantPeriodeUrssaf(urssafDue, v, tauxUrssaf);   // (29 déc., revue argent n° 18) le taux de la période, pas celui du jour
  // (3 nov.) LA PRÉVISION de la prochaine échéance (`previsionUrssaf`,
  // src/previsionUrssaf.js) : les MÊMES règles d'argent (passées en argument),
  // plus — un rythme jamais choisi ⇒ « — » et le geste (jamais « trimestriel »
  // deviné) ; un mois de la période déjà noté « déclaré » n'est pas recompté ;
  // « au moins » + le nombre de ventes à dater. Registre pas encore lu ⇒ la
  // lecture d'avant (`montantEcheance`), sans rien retirer.
  const rythmeChoisi = (() => { const r = load('vinted_urssaf_freq', null); return r === 'mensuel' || r === 'trimestriel' ? r : null; })();
  // (22 déc.) LE PRÉCOMPTE eBAY (src/urssafPrecompte.js) : le CA déjà déclaré par eBay pour un compte PRO n'est pas à redéclarer.
  const prev = previsionUrssaf({ regime: 'micro', rythme: rythmeChoisi, now: new Date(), ligne: v, declare: registreDecl, taux: tauxUrssaf,
    regle: { nextUrssafDeadline, moisPeriodeUrssaf, montantPeriodeUrssaf, moisDeclare, aPayerUrssaf }, precompte: precomptePour({ ligne: v, ...PC.ctx }) });
  const prevIci = (prev.etat === 'lu' || prev.etat === 'passu') && urssafDue && prev.label === urssafDue.label ? prev : null;
  const pcEcheance = (prevIci || montantEcheance).precompte, caEcheance = prevIci ? prevIci.ca : montantEcheance.ca;
  const urssafPeriodCA = caEcheance === 0 && pcEcheance && pcEcheance.aVerifierC > 0 ? null : caEcheance;   // (1er janv.) tout est « à vérifier » ⇒ « — », jamais 0 €
  const echeancePartiel = (prevIci ? prevIci.partiel : montantEcheance.partiel) ? 1 : 0;
  // (11 nov., restes) MOIS EN COURS = LA PÉRIODE DE LA CARTE DU HAUT (rythme mensuel) : son montant
  // est déjà écrit en tête de Déclarer (`PrevisionUrssafCarte`, même règle, « au moins » compris).
  // Ici, plus de second « 7,44 € » : la phrase dit d'où il vient (§7 : un nombre, une fois).
  const montantEnHaut = prev.etat === 'lu' && prev.enCours && Array.isArray(prev.mois) && prev.mois.length === 1 && prev.mois[0] === ymCour && urssafEstime != null;
  const Mt = ({ v: x }) => <span style={{whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums'}}>{fmt(x)}</span>;
  const sTitre = {fontSize:15,fontWeight:600,color:C.text,letterSpacing:-0.15};
  const sLib = {fontSize:13,color:C.muted,fontWeight:400};
  const sNote = {fontSize:13,color:C.muted,lineHeight:1.5};
  const sHero = {fontWeight:700,color:C.text,letterSpacing:-1,lineHeight:1.05,fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap'};
  const sCarte = {padding:18,background:C.card,border:`1px solid ${C.border}`,borderRadius:12,boxShadow:C.shadow};
  return (
    <section data-compta-urssaf="" data-cible="urssaf" style={{display:'flex',flexDirection:'column',gap:8}}>
      {/* ── LE MOIS EN COURS, EN UNE SEULE CARTE ────────────────────────────
          ⚠️ Il y en avait DEUX à la suite, toutes deux titrées du même mois
          (« Mois en cours — septembre », puis « À payer pour septembre »), et
          la première répétait un « CA du mois » déjà affiché quatre lignes plus
          haut — arrondi différemment (296 € contre 296,40 €). Le même nombre,
          deux fois, deux valeurs : c'est ce qui fait douter de tous les autres
          (§11). Une carte, un mois, et chaque chiffre une seule fois. */}
      {/* (16 oct., passe « premium ») Une carte, quatre chiffres, une ligne de
          calcul et la couverture en lignes courtes : tout ce qui empêche un total
          partiel de se faire passer pour complet reste VISIBLE (§5). Ce qui
          s'explique (le détail du calcul, les gestes pour dater les ventes, la
          réserve « je ne suis pas comptable ») se replie dans « Comment c'est
          calculé » au lieu de quatre pavés colorés de même poids. L'ambre ne
          reste que là où il y a vraiment quelque chose à faire (§7). */}
      {(() => {
        const now=new Date(); const ym=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
        const e = (urssafMois||[]).find(m=>m.ym===ym) || {};
        const nA = Number(e.nAilleurs)||0, caA = Number(e.caAilleurs)||0;
        const ou = Object.keys(e.ailleurs||{}).sort().map(k=>{ const [y,m]=k.split('-'); return new Date(Number(y),Number(m)-1,1).toLocaleDateString(localeCourante(),{month:'long',year:'numeric'}); }).join(', ');
        const decl = (urssafInfo && urssafInfo.declare) || '';
        // La couverture : de la MÊME ligne publiée que le total (§5) — les
        // « dont » somment au total, et ce qui MANQUE est dit à côté.
        const par = Object.entries(e.par||{}).filter(([,v])=>v && v.n>0);
        const src = (urssafInfo && urssafInfo.sources) || {};
        const pasSu = Object.entries(src).filter(([,v])=>v==='pasSu').map(([k])=>k);
        const ad = urssafInfo && urssafInfo.aDater;
        const ncInfo = urssafInfo && urssafInfo.nonComptees;
        const adV = ad && ad.par && ad.par.Vinted;
        const adL = ad && (ad.par ? ad.par.Leboncoin : (ad.n > 0 ? ad : null));
        const morceaux = [];
        const Puce = ({ children, warn }) => (
          <div style={{display:'flex',gap:8,alignItems:'baseline',color:warn?C.warn:C.muted}}>
            <span aria-hidden="true" style={{width:4,height:4,borderRadius:999,background:'currentColor',opacity:.55,flexShrink:0,transform:'translateY(-2px)'}}/>
            <span style={{minWidth:0}}>{children}</span>
          </div>
        );
        if (moisCourantCA!=null) {
          if (par.length > 1 || (par.length === 1 && par[0][0] !== 'Vinted')) morceaux.push(<Puce key="d">{tr('compta.dont')} {par.map(([k,v],i)=><React.Fragment key={k}>{i?' · ':''}{k} <Mt v={v.ca}/></React.Fragment>)}</Puce>);
          if (pasSu.length) morceaux.push(<Puce key="p" warn>{pasSu.join(' et ')} {tr('compta.puLire')} {pasSu.length>1?'leurs':'ses'} {tr('compta.ventesSontDans')}</Puce>);
          // (1er nov., audits A2/A10) Les ventes dont l'argent ne se lit pas (prix
          // Vinted pas lu, montant Vestiaire pas sûr…) : comptées NULLE PART, dites
          // ici, des mêmes lignes que le total — le chiffre est un minimum (§5).
          // (16 nov., lot argent-mieux) Plus une phrase par vente (« le mur ») : une ligne par raison, groupée (src/composants/NonComptees.jsx).
          if (ncInfo && ncInfo.n > 0) morceaux.push(<div key="nc" data-urssaf-non-comptees={ncInfo.n}><NonComptees par={ncInfo.par} parC={ncInfo.parC} det={ncInfo.det}/>{ncInfo.par && Object.keys(ncInfo.par).some(k => k.startsWith('Vestiaire|')) ? <p className="vrm-nc-geste">{tr('compta.vrmSaitEncore').replace(/^\.\s*/, '')}.</p> : null}</div>);
          // (16 nov. au soir, décision de Julien) Ventes Pro à deux prix COMPTÉES au prix de l'article : l'écart du mois (ligne publiée), dit, jamais compté.
          if (Number(e.nEcart) > 0 && Number.isSafeInteger(e.ecartC)) morceaux.push(<Puce key="ec"><span data-urssaf-ecart-pro={e.ecartC} data-urssaf-ecart-n={e.nEcart}>{tr('nc.ecart', { n: Number(e.nEcart), x: fmt(e.ecartC / 100) })}</span></Puce>);
          if (Number(e.nVerif) > 0) morceaux.push(<Puce key="vf"><span data-urssaf-verif-pro={e.nVerif}>{tr('nc.verif', { n: Number(e.nVerif) })}</span></Puce>);   // (27 déc.) comptées au prix de la liste
          // (15 nov., 5.390) Les ventes sans date de versement : UNE ligne, sans geste (ni « mets l’extension à jour », ni renvoi pour dater à la main).
          if (ad && Number(ad.n) > 0) morceaux.push(<Puce key="av"><LigneDatesVersement avecDelai={extSait('versementsauto') === 'ok'} as="span" ad={ad} style={{fontSize:'inherit',color:'inherit'}}/></Puce>);
          // (29 oct.) « Vestiaire Co : pas encore relié » retiré : affiché à tous, même sans compte Vestiaire, il n'apprenait rien.
        }
        return (
      <div data-stats-carte="mois" className="vrm-compta-carte">
        {/* Prochaine échéance de DÉCLARATION (rappel) — un encart neutre ; la
            couleur ne vient QUE si l'échéance presse (≤ 14 j) ou est passée. */}
        <div data-compta-echeance="">
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10,flexWrap:'wrap'}}>
            <span className="vrm-compta-libelle" style={{flex:1,margin:0}}>{tr('compta.prochaineDeclaration')}</span>
            {rythmeChoisi ? <span data-urssaf-rythme={urssafFreq} style={{fontSize:13,color:C.muted}}>{urssafFreq==='mensuel'?tr('compta.chaqueMois'):tr('compta.chaqueTrimestre')}</span> : null}
          </div>
          {prev.etat === 'rythme' ? (
            <div data-prevision-urssaf="rythme" style={{background:C.card2||C.bg,borderRadius:12,padding:'12px 14px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px 12px',flexWrap:'wrap'}}>
              <span className="vrm-display" style={{fontSize:20,fontWeight:700,color:C.muted}}>—</span>
              <Segmente label={tr('compta.rythmeDeclaration')} value={null} onChange={(f) => save('vinted_urssaf_freq', f)}
                options={[{ v: 'mensuel', l: 'Par mois', data: { 'data-prevision-rythme': 'mensuel' } }, { v: 'trimestriel', l: 'Par trimestre', data: { 'data-prevision-rythme': 'trimestriel' } }]} />
            </div>
          ) : urssafDue ? (()=>{
            // (22 oct.) « C'EST DÉCLARÉ » ICI, À CÔTÉ DU LIEN : le rappel envoie sur
            // cet écran, et le geste n'existait que dans Ventes → Outils → Rapport
            // comptable. Le bouton ouvre CE formulaire-là sur le mois à noter (un
            // seul formulaire, ses gardes, §11). Période pas finie : rien à noter.
            // Tout noté : la ligne le dit, et l'échéance ne se colore plus (§7 :
            // la couleur seulement s'il reste quelque chose à faire).
            const ymsDue = moisPeriodeUrssaf(urssafDue);
            const finie = _startOfDay(new Date()) > _startOfDay(urssafDue.periodEnd);
            const aNoter = registreDecl == null ? ymsDue : ymsDue.filter((ym) => !moisDeclare(registreDecl, ym));
            const faite = registreDecl != null && ymsDue.length > 0 && aNoter.length === 0;
            const nomYm = (ym) => { const [y, m] = ym.split('-'); return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(localeCourante(), { month: 'long' }); };
            const parcoursLa = finie && aNoter.length > 0 && !!Pparcours && (Pparcours.etat === 'lu' || Pparcours.etat === 'passu') && !Pparcours.enCours
              && Array.isArray(Pparcours.mois) && ymsDue.some((ym) => Pparcours.mois.includes(ym));
            const late=!faite&&urssafDue.daysLeft<0, soon=!faite&&urssafDue.daysLeft>=0&&urssafDue.daysLeft<=14;
            const col=late?C.danger:soon?C.warn:C.text;
            // (29 oct., revue) PÉRIODE DÉJÀ NOTÉE « DÉCLARÉE » : plus de compte à
            // rebours ni de montant pour elle (« dans 4 j · à payer 37,20 € » pour
            // une période déjà faite, pendant que « Ta micro-entreprise » donnait
            // une autre échéance — deux « prochaines » sur un écran). Une ligne dit
            // qu'elle est notée, et la suivante est NOMMÉE (la même règle,
            // `nextUrssafDeadline`, lancée au lendemain de l'échéance faite). Son
            // montant se lit dans la ligne du suivi juste en dessous (§7, une fois).
            if (faite) {
              const lendemain = new Date(urssafDue.dueDate); lendemain.setDate(lendemain.getDate() + 1);
              const suivanteBrute = nextUrssafDeadline(urssafFreq, lendemain);
              // Le compte à rebours part d'AUJOURD'HUI, pas du lendemain de l'échéance faite.
              const suivante = suivanteBrute ? { ...suivanteBrute, daysLeft: Math.round((_startOfDay(suivanteBrute.dueDate) - _startOfDay(new Date())) / 86400000) } : null;
              return (
                <div data-urssaf-declaree={ymsDue.join(',')} style={{background:C.card2||C.bg,borderRadius:12,padding:'12px 14px',fontSize:13,lineHeight:1.5,color:C.muted}}>
                  {suivante ? (<>
                    <div data-echeance-suivante={suivante.label} style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:'2px 10px',flexWrap:'wrap'}}>
                      <span style={{fontSize:15,fontWeight:700,color:C.text,letterSpacing:-0.2,whiteSpace:'nowrap'}}>{suivante.dueDate.toLocaleDateString(localeCourante(),{day:'numeric',month:'long',year:'numeric'})}</span>
                      <span data-echeance-suivante-jours={suivante.daysLeft} style={{fontSize:13,fontWeight:600,whiteSpace:'nowrap'}}>{trj('compta.dans2', { daysLeft: suivante.daysLeft })}</span>
                    </div>
                    {/* (11 nov., restes) Plus de « À payer ≈ » ici : le montant de cette période est
                        celui de la carte « URSSAF » en tête de Déclarer (même `previsionUrssaf`) — §7, une fois. */}
                    <div style={{marginTop:4}}>{tr('compta.texte8')} <b style={{color:C.text,fontWeight:600}}>{suivante.label}</b>{_startOfDay(new Date()) <= _startOfDay(suivante.periodEnd) ? (urssafFreq==='mensuel' ? <>{tr('compta.moisCours2')}</> : <>{tr('compta.periodeCours')}</>) : null}.</div>
                  </>) : null}
                  <div style={{marginTop:suivante?6:0}}><span style={{textTransform:'capitalize'}}>{urssafDue.label}</span> {tr('compta.declarationNotee')}</div>
                </div>
              );
            }
            // La période ouverte est déjà dans la carte « Déclarer » du haut : ici, l'échéance et la période seulement.
            if (parcoursLa) return (
              <div data-prevision-urssaf={prevIci ? prevIci.etat : 'avant'} data-prevision-label={urssafDue.label} data-prevision-dans-parcours="" style={{background:C.card2||C.bg,borderRadius:12,padding:'12px 14px',fontSize:13,lineHeight:1.5,color:C.muted}}>
                <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:'2px 10px',flexWrap:'wrap'}}>
                  <span style={{fontSize:15,fontWeight:700,color:C.text,letterSpacing:-0.2,whiteSpace:'nowrap'}}>{urssafDue.dueDate.toLocaleDateString(localeCourante(),{day:'numeric',month:'long',year:'numeric'})}</span>
                  <span style={{fontSize:13,fontWeight:600,whiteSpace:'nowrap',color:(late||soon)?C.text:C.muted}}>{late?tr('compta.retard', { x: String(-urssafDue.daysLeft) }):urssafDue.daysLeft===0?tr('compta.aujourdHui'):tr('compta.dans2', { daysLeft: String(urssafDue.daysLeft) })}</span>
                </div>
                <div style={{marginTop:4}}>{tr('stats.periode')}{tr('commun.deuxPoints')}<b style={{color:C.text,fontWeight:600}}>{urssafDue.label}</b></div>
              </div>
            );
            return (
              <div data-prevision-urssaf={prevIci ? prevIci.etat : 'avant'} data-prevision-label={urssafDue.label} data-prevision-ca={prevIci && prevIci.ca != null ? String(prevIci.ca) : ''} data-prevision-partiel={prevIci && prevIci.partiel ? '1' : ''} style={{background:C.card2||C.bg,borderRadius:12,padding:'14px 14px 12px',border:(late||soon)?`1px solid ${col}55`:`1px solid transparent`}}>
                <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:'2px 10px',flexWrap:'wrap'}}>
                  <span style={{fontSize:15,fontWeight:700,color:col,letterSpacing:-0.2,whiteSpace:'nowrap'}}>{urssafDue.dueDate.toLocaleDateString(localeCourante(),{day:'numeric',month:'long',year:'numeric'})}</span>
                  <span style={{fontSize:13,fontWeight:600,color:(late||soon)?col:C.muted,whiteSpace:'nowrap'}}>{late?tr('compta.retard', { x: String(-urssafDue.daysLeft) }):urssafDue.daysLeft===0?tr('compta.aujourdHui'):tr('compta.dans2', { daysLeft: String(urssafDue.daysLeft) })}</span>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'auto 1fr',gap:'4px 12px',marginTop:10,fontSize:13,color:C.muted}}>
                  <span>{tr('stats.periode')}</span><span style={{color:C.text,fontWeight:400,textAlign:'right'}}>{urssafDue.label}</span>
                  {/* (revue du 19 oct.) Ce montant vient de la ligne publiée, datée au
                      VERSEMENT : c'est le « Reçu » du tableau juste au-dessus,
                      pas son « Finalisé ». Le libellé « CA finalisé » le contredisait
                      sur le même écran (septembre : 0,00 € ici, 4 224,77 € là). */}
                  <span>{tr('compta.declarerArgentRecu')}</span><span data-echeance-ca={urssafPeriodCA==null?'':String(urssafPeriodCA)} data-echeance-de={urssafDue.periodStart.toISOString()} data-echeance-a={urssafDue.periodEnd.toISOString()} data-echeance-partiel={echeancePartiel||undefined} style={{color:urssafPeriodCA==null?C.muted:C.text,fontWeight:400,textAlign:'right'}}>{urssafPeriodCA==null?'—':<>{echeancePartiel>0?tr('journee.moins3'):''}<Mt v={urssafPeriodCA}/></>}</span>
                  <span>{tr('compta.payer2')}</span><span data-echeance-apayer={urssafPeriodCA==null?'':String(aPayerUrssaf(urssafPeriodCA, TAUX_URSSAF*100))} style={{color:urssafPeriodCA==null?C.muted:C.text,fontWeight:700,textAlign:'right'}}>{urssafPeriodCA==null?'—':<>{echeancePartiel>0?tr('journee.moins3'):''}<Mt v={aPayerUrssaf(urssafPeriodCA, TAUX_URSSAF*100)}/></>}</span>
                  {prevIci && prevIci.declares.length > 0 ? <><span>{tr('compta.dejaDeclare')}</span><span data-prevision-declares={prevIci.declares.join(',')} style={{color:C.muted,textAlign:'right'}}>{prevIci.declares.map(ym=>new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7))-1,1).toLocaleDateString(localeCourante(),{month:'long'})).join(', ')}</span></> : null}
                </div>
                {(
                <div style={{display:'flex',alignItems:'center',gap:'6px 12px',flexWrap:'wrap',marginTop:12}}>
                  <a href="https://www.autoentrepreneur.urssaf.fr" target="_blank" rel="noopener noreferrer" data-declarer-urssaf="" style={{fontSize:13,fontWeight:600,color:C.accentTexte||C.accent,background:'transparent',borderRadius:12,padding:'8px 4px',textDecoration:'none',minHeight:44,boxSizing:'border-box',display:'inline-flex',alignItems:'center'}}>{tr('compta.declarerUrssaf')}</a>
                  {finie && aNoter.length > 0 && (
                    <button type="button" data-urssaf-cest-declare={aNoter[0]} onClick={() => demanderDeclaration(aNoter[0], onNav)}
                      style={{fontSize:13,fontWeight:600,color:C.text,background:'transparent',border:`1px solid ${C.border}`,borderRadius:12,padding:'8px 14px',minHeight:44,cursor:'pointer',fontFamily:'inherit'}}>
                      {ymsDue.length > 1 ? tr('compta.noterMaDeclaration3', { nomYm: String(nomYm(aNoter[0])) }) : tr('compta.noterMaDeclaration2')}
                    </button>
                  )}
                  <span style={{fontSize:11,color:C.muted,lineHeight:1.4,flex:'1 1 160px'}}>{tr('compta.estimation2')}{String(tauxUrssaf()).replace('.',',')}{tr('compta.chiffreOfficielSaisit')}{finie && aNoter.length > 0 ? <> {tr('compta.foisDeclareNote')}</> : null}{finie && ymsDue.length > 1 && aNoter.length > 0 && aNoter.length < ymsDue.length ? <> {ymsDue.length - aNoter.length} {tr('compta.mois2')} {ymsDue.length} {tr('compta.dejaNoteN', { n: ymsDue.length - aNoter.length })}.</> : null}</span>
                </div>
                )}
              </div>
            );
          })() : <div style={{fontSize:13,color:C.muted}}>{tr('compta.aucuneEcheanceVenir')}</div>}
        </div>
        <div data-compta-mois="" style={{marginTop:16,paddingTop:16,borderTop:`1px solid ${C.border}`}}>
          <div className="vrm-compta-libelle"><span style={{textTransform:'capitalize'}}>{moisCourant.nom}</span>{tr('compta.cours')}{montantEnHaut ? null : <> {tr('compta.payer3')}{String(tauxUrssaf()).replace('.',',')}&nbsp;%)</>}</div>
          <div className="vrm-compta-hero vrm-compta-hero-2 vrm-display" data-compta-chiffre="urssaf-mois" data-eur={urssafEstime==null?'':String(urssafEstime)} data-precompte-mois={pcMoisIci ? (pcMoisIci.aVerifierC > 0 ? 'partiel' : pcMoisIci.etat) : undefined} data-montant-en-haut={montantEnHaut ? '1' : undefined} hidden={montantEnHaut} style={{color:urssafEstime==null?C.muted:C.text}}>{urssafEstime==null?'—':fmt(urssafEstime)}</div>
          {/* (2 nov.) La phrase vient de la MÊME ligne publiée que le chiffre :
              le CA reçu du mois (`moisCourantCA`) et son nombre de ventes. « Net
              après paiement » et la tuile « Ventes finalisées » sont retirés :
              le premier redisait le bénéfice autrement, le second se lit ici. */}
          <p className="vrm-compta-phrase" data-compta-phrase="urssaf-mois">
            {moisCourantCA==null
              ? <>{tr('compta.encoreCalcule')}</>
              : <span data-urssaf-declare={decl} data-urssaf-mois-n={moisCourantN}>{tr('journee.mettreCote')}{montantEnHaut ? tr('compta.montantHaut') : ''} : {String(tauxUrssaf()).replace('.',',')}{tr('compta.argentRecu')} {moisCourant.nom}{tr('compta.toutesPlateformes')}{ncInfo && ncInfo.n > 0 ? tr('compta.moinsVoirCi') : ''} (<b style={{color:'inherit',fontWeight:600}}><Mt v={moisCourantCA}/></b>{moisCourantN>0 ? <>, {moisCourantN} {tr('compta.venteN', { n: moisCourantN })}</> : null})
                {nA > 0 && <span data-urssaf-ailleurs={Math.round(caA*100)} data-urssaf-ailleurs-n={nA}>{tr('compta.hors')} {nA} {tr('compta.venteN', { n: nA })} (<Mt v={caA}/>{tr('compta.dejaDansDeclaration')}{ou ? <> {tr('annonces.texte7')} {ou}</> : null}</span>}
                .
                {decl === 'pasSu' && <span style={{color:C.warn}}> {tr('compta.declarationsPasseesAi')} <b>{tr('historiqueSites.type.ventes')}</b> {tr('compta.mettreJour')}</span>}
              </span>}
          </p>
        {pcMoisIci && urssafEstime != null ? <p data-precompte-hors="" style={{...sNote,margin:'6px 0 0'}}>{pcMoisIci.aVerifierC > 0 ? tr('upc.horsPrecompteAuMoins') : tr('upc.horsPrecompte')}</p> : null}
        {morceaux.length > 0 && <div data-urssaf-couverture style={{...sNote,marginTop:8,display:'flex',flexDirection:'column',gap:4}}>{morceaux}</div>}
        {/* ⚠️ HONNÊTETÉ (§5.57) : l'URSSAF veut le CA ENCAISSÉ, et l'app dit
            comment elle date chaque vente — replié, pas retiré. */}
        <details className="vrm-stats-calcul" style={{marginTop:10}}>
          <summary style={{cursor:'pointer',fontSize:13,fontWeight:400,color:C.muted,padding:'6px 0'}}>{tr('compta.commentCalcule')}</summary>
          <div style={{...sNote,display:'flex',flexDirection:'column',gap:8,padding:'4px 0 6px'}}>
            {moisCourantCA!=null && <div>{tr('compta.additionneVentes')} <b>{tr('compta.finalisees')}</b> {tr('compta.argentVerse')} {moisCourant.nom}, <b>{tr('compta.toutesPlateformes2')}</b>{tr('compta.ventesMasqueesComprises')}{nA > 0 && <> — {nA>1?tr('compta.ventesVersees'):tr('compta.venteVersee')} {tr('compta.moisCiMais')}{ou ? <> {tr('annonces.texte7')} {ou}</> : null} {nA>1?tr('compta.sontRecomptees'):tr('compta.recomptee')} {tr('compta.ici')}</>}{tr('compta.sommeVerserFin')}</div>}
            {moisCourantCA!=null && adV && adV.n > 0 && extSait('versement')!=='retard' && <div>{tr('compta.ventesVintedSans')} {extSait('versement')==='ok' ? <>{tr('compta.extensionVaChercher')}</> : <>{tr('compta.extensionInstalleeVa')}</>}.</div>}
            {moisCourantCA!=null && adL && adL.n > 0 && <div>{tr('compta.ventesLeboncoinSans2')} {tr('versement.lbcReleve')}.</div>}
            {moisCourantCA!=null && (e.par||{}).Leboncoin && <div>{tr('compta.leboncoinDateJour')}</div>}
            {/* (2 nov., audit P7) eBay ne transmet pas la date de son versement : le dire. */}
            {moisCourantCA!=null && (e.par||{}).eBay && <div data-ca-ebay-date="">{tr('compta.ebayDateJour')}</div>}
            <div>{tr('compta.cesVentesSont')} <b>{tr('compta.verseArgent')}</b> {tr('compta.commandeFinaliseeAcheteur')}</div>
          </div>
        </details>
        </div>
      </div>
        );
      })()}


    </section>
  );
}
// ⟦← App.jsx #32⟧
// (13 nov., point 16) LA PÉRIODE URSSAF D'UN MOIS (pour le récap imprimé) : la déclaration qui le
// contient, par les règles de l'app — `nextUrssafDeadline` (au 1er du mois suivant, l'échéance
// qui le couvre), `moisPeriodeUrssaf`, `montantPeriodeUrssaf` (la ligne publiée, datée au
// versement, « au moins » si partielle) et le registre (`moisDeclare`). Rythme jamais choisi ⇒
// `null` (jamais « trimestriel » deviné). Rien de recalculé autrement.
const periodeUrssafDuMois = (ym, ligne, declare, taux) => {
  const rythme = load('vinted_urssaf_freq', null);
  if (rythme !== 'mensuel' && rythme !== 'trimestriel') return null;
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return null;
  const due = nextUrssafDeadline(rythme, new Date(y, m, 1, 12));
  const yms = moisPeriodeUrssaf(due);
  if (!due || !yms.includes(ym)) return null;
  const { ca, partiel } = montantPeriodeUrssaf(due, ligne, taux);
  const nDeclares = yms.filter((x) => moisDeclare(declare, x)).length;
  return { label: due.label, date: due.dueDate.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric' }),
    declaree: nDeclares === yms.length, nDeclares, memeQueMois: yms.length === 1, ca, partiel };
};
function RecapComptableMensuel({ liveStats, compta: comptaEcran, panelOff, accounts, onNav = null }) {
  const v = useLigneUrssaf();
  const urssafMois = v ? v.mois : null;
  const TAUX_URSSAF = tauxUrssaf() / 100;
  // (3 nov.) La colonne « Bénéfice » disait « — » pour TOUS les mois (`profit:
  // null` en dur) alors que la règle le sait : c'est la MÊME que Comptabilité,
  // Ma journée et Statistiques (`beneficePeriode` du mois, `chiffreBenefice`).
  // « — » seulement quand elle dit « pas su » (prix d'achat manquant, mois plus
  // ancien que la publication, rien publié). « Net estimé » (CA − URSSAF, sans
  // prix d'achat) n'était pas un bénéfice : il s'appelle « CA après URSSAF ».
  const [pubB] = useLigneSynchro('vrm_benefice_jours', lireBeneficeJours);
  const [comptaB] = useLigneSynchro('vrm_compta', lireComptaSynchro);
  const regimeB = useRegimeFiscal();
  const beneficeDuMois = (ym) => {
    const B = beneficeDuMoisPub({ pub: pubB, compta: comptaB, ligneUrssaf: v, regime: regimeB }, ym);
    return B ? chiffreBenefice(B).valeur : null;
  };
  const moisNoms = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const moisRecap = !urssafMois ? [] : urssafMois.map((m) => {
    const [y, mo] = String(m.ym || '').split('-');
    return { ym: m.ym, label: `${moisNoms[Number(mo) - 1] || mo} ${y}`, ca: Number(m.ca) || 0, profit: beneficeDuMois(m.ym), count: m.n,
             urssaf: aPayerUrssaf(m.ca, tauxUrssaf(m.ym)), net: netApresUrssafDe(m.ca, tauxUrssaf(m.ym)), taux: tauxUrssaf(m.ym) };   // (24 déc., 153) le taux de CE mois
  });
  const exportCompta = () => {
    try {
      const rows = [['Mois','Ventes','CA finalise','Benefice',(moisRecap.some((m) => m.taux !== tauxUrssaf()) ? 'Cotisations+impot (taux du mois)' : `Cotisations+impot ${String(tauxUrssaf()).replace('.',',')}%`),'CA apres URSSAF']];
      moisRecap.forEach((m) => rows.push([m.label, m.count, m.ca.toFixed(2), m.profit == null ? '' : m.profit.toFixed(2), m.urssaf.toFixed(2), m.net.toFixed(2)]));
      const csv = rows.map((r) => r.join(';')).join('\n');
      telechargerFichier(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), `vrm-comptabilite-${jourParis()}.csv`, 'text/csv;charset=utf-8');
    } catch (err) { toast(tr('td.erreurExport', { msg: err.message })); }
  };
  // ── (3 nov.) « RÉCAP DE [MOIS] » : un PDF et un tableur (src/recapMois.js) ──
  // Les MÊMES chiffres que le tableau ci-dessous et que Comptabilité : le bénéfice
  // par `beneficeDuMois` (la règle), le CA déclaré et l'URSSAF de la ligne publiée,
  // les charges de `comptaChargesMois` ; les ventes du relevé de Ventes.
  const ymNow = ymCourant(Date.now());
  const moisChoix = [...new Set([ymNow, ...moisRecap.map((m) => m.ym)])].sort().reverse().slice(0, 13);
  const [ymRecap, setYmRecap] = React.useState(ymNow);
  const [recapEnCours, setRecapEnCours] = React.useState('');
  const donneesRecap = async (ym) => {
    const B = beneficeDuMoisPub({ pub: pubB, compta: comptaB, ligneUrssaf: v, regime: regimeB }, ym);
    const m = moisRecap.find((x) => x.ym === ym) || null;
    const rel = lireReleveVentes();
    let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
    return donneesRecapMois({ ym, releve: rel ? rel.l : null, benefice: chiffreBenefice(B, B ? 'lu' : 'passu'), B, caDeclare: m ? { ca: m.ca, n: m.count } : (urssafMois ? { ca: 0, n: 0 } : null),
      urssaf: m ? m.urssaf : (urssafMois ? 0 : null), taux: tauxUrssaf(ym), charges: lignesChargesMois(comptaB, ym), entreprise: ent, preleve: regimeB === 'micro' ? preleveDit(precomptePour({ ligne: v, ...ctxPrecompte() })([ym]), aPayerUrssaf, tauxUrssaf(ym)) : null });
  };
  const exporterRecap = async (forme) => {
    if (recapEnCours) return;
    setRecapEnCours(forme);
    try {
      const d = await donneesRecap(ymRecap);
      if (forme === 'csv') telechargerFichier(new Blob([csvRecapMois(d)], { type: 'text/csv;charset=utf-8' }), nomFichierRecap(ymRecap, 'csv'), 'text/csv;charset=utf-8');
      else telechargerFichier(new Blob([await pdfRecapMois(d)], { type: 'application/pdf' }), nomFichierRecap(ymRecap, 'pdf'), 'application/pdf');
    } catch (err) { toast(tr('td.recapPasCree', { msg: (err && err.message) || err })); }
    setRecapEnCours('');
  };
  // (13 nov., point 16) « Imprimer » : UNE page A4 (src/recapImprimable.js) dans la fenêtre
  // d'impression du navigateur (imprimer, ou « Enregistrer en PDF »). Les données sont celles du
  // « Rapport du mois » (`assembleRapportMois`, la même assemblée), sans les catégories ni le top 10
  // que la page n'imprime pas. La fenêtre s'ouvre AU CLIC (sinon le navigateur la bloque), puis
  // se remplit ; un échec la referme et le dit.
  const [declareB] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  const pretImprimer = regimeB !== undefined && liveStats !== undefined;
  const imprimerRecap = async () => {
    if (recapEnCours || !pretImprimer) return;
    const w = window.open('', '_blank');
    if (!w) { toast(tr('compta.recapFenetreBloquee')); return; }
    try { w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${xmlEsc(trj('compta.recap', { libelleMois: libelleMois(ymRecap) }))}</title></head><body style="font:15px -apple-system,system-ui,sans-serif;padding:24px;color:#000;background:#fff">${xmlEsc(tr('compta.recapPrepare'))}</body></html>`); } catch (_) {}
    setRecapEnCours('imprimer');
    try {
      const d = await assembleRapportMois({ ym: ymRecap, liveStats, compta: comptaEcran || comptaB, pub: pubB, ligneUrssaf: v, regime: regimeB, panelOff, accounts, complet: false });
      ouvrirDocumentImprimable(pageRecapImprimable(d, { periode: regimeB === 'micro' ? periodeUrssafDuMois(ymRecap, v, declareB, tauxUrssaf(ymRecap)) : null }), w);
    } catch (err) { try { w.close(); } catch (_) {} toast(tr('td.recapPasCree', { msg: (err && err.message) || err })); }
    setRecapEnCours('');
  };
  return (
    <>
      <Card><div className="vrm-recap-mois" data-recap-mois={ymRecap}>
        <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
          <span data-titre-section="" style={{fontSize:15,fontWeight:600,color:C.text,letterSpacing:-0.15,flex:'1 1 auto'}}>{trj('compta.recap', { libelleMois: libelleMois(ymRecap) })}</span>
          <select aria-label={tr('compta.moisRecap')} data-recap-mois-choix="" value={ymRecap} onChange={(e)=>setYmRecap(e.target.value)} style={{height:44,borderRadius:12,border:`1px solid ${C.border}`,background:C.card,color:C.text,fontSize:15,padding:'0 10px',fontFamily:'inherit'}}>
            {moisChoix.map((ym)=><option key={ym} value={ym}>{libelleMois(ym)}</option>)}
          </select>
        </div>
        {/* (20 nov., lot argent-natif) Trois RANGÉES sobres (icône, geste, chevron) au lieu de trois gros boutons empilés
            pleine largeur (une règle du design du 17 nov. étire tout groupe de trois boutons dans Argent). */}
        <div className="n-arg n-arg-rangees" data-recap-gestes="">
          <NRangee icone={<Icon name="printer" size={22}/>} titre={recapEnCours==='imprimer'?'…':tr('compta.recapImprimer')} fin="chevron" indisponible={!!recapEnCours || !pretImprimer} onClick={imprimerRecap} attrs={{ 'data-recap-imprimer': '', title: tr('compta.recapImprimerTitre') }}/>
          <NRangee icone={<Icon name="doc" size={22}/>} titre={recapEnCours==='pdf'?'…':tr('compta.telechargerPdf2')} fin="chevron" indisponible={!!recapEnCours} onClick={()=>exporterRecap('pdf')} attrs={{ 'data-recap-pdf': '' }}/>
          <NRangee icone={<Icon name="save" size={22}/>} titre={recapEnCours==='csv'?'…':tr('compta.telechargerTableur2')} fin="chevron" indisponible={!!recapEnCours} onClick={()=>exporterRecap('csv')} attrs={{ 'data-recap-csv': '', title: tr('compta.fichierExcelNumbers') }}/>
          {/* (28 nov., compta-finitions, point 4) Le RAPPORT COMPTABLE du même mois (ventes, registre d'achats, CSV) : il ne
              s'ouvrait plus que par « J'ai déclaré » depuis que le menu « Outils » de Ventes n'est plus rendu. Le même chemin,
              sans le formulaire de déclaration (`demanderDeclaration(…, { rapport: true })`). */}
          {onNav ? <NRangee icone={<Icon name="receipt" size={22}/>} titre={tr('cf.rapportComptable')} fin="chevron" onClick={()=>demanderDeclaration(ymRecap, onNav, { rapport: true })} attrs={{ 'data-recap-rapport': ymRecap }}/> : null}
        </div>
        <div data-recap-imprimer-note="" style={{margin:'8px 0 0',fontSize:13,color:C.muted,lineHeight:1.5}}><Pourquoi ecrit label={tr('compta.recapImprimerAide')}>{tr('compta.recapImprimerNote')}</Pourquoi></div>
      </div></Card>
      {/* Récap comptable mensuel */}
      {moisRecap.length>0&&(
        <Card><details className="vrm-repli" data-recap-repli="">
          <summary style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
            <span data-titre-section="" style={{fontSize:15,fontWeight:600,color:C.text,letterSpacing:-0.15}}>{tr('compta.recapComptableMensuel')}</span><span style={{fontSize:13,color:C.muted,fontWeight:400,marginLeft:'auto'}}>{trj('compta.mois3', { moisRecapN: moisRecap.length })}</span>
          </summary>
          <div style={{display:'flex',justifyContent:'flex-end',margin:'8px 0 10px'}}><Btn small outline onClick={exportCompta} style={{fontSize:13}}>{tr('compta.exporterCsv')}</Btn></div>

          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
              <thead>
                <tr style={{borderBottom:`1px solid ${C.border}`}}>
                  {['Mois','Ventes','CA finalisé',NOM_BENEFICE,(moisRecap.some((m) => m.taux !== tauxUrssaf()) ? tr('compta.cotisTauxMois') : `Cotis.+impôt ${String(tauxUrssaf()).replace('.',',')}\u00a0%`),'CA après URSSAF'].map(h=>(
                    <th key={h} style={{textAlign:h==='Mois'?'left':'right',padding:'8px 10px',color:C.muted,fontWeight:600,fontSize:11,textTransform:'none',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {moisRecap.map(m=>(
                  <tr key={m.label} style={{borderBottom:`1px solid ${C.border}`}}>
                    <td style={{padding:'8px 10px',fontWeight:600,color:C.text,whiteSpace:'nowrap'}}>{m.label}</td>
                    <td style={{padding:'8px 10px',textAlign:'right'}}>{m.count}</td>
                    <td style={{padding:'8px 10px',textAlign:'right',fontWeight:400,whiteSpace:'nowrap'}}>{fmt(m.ca)}</td>
                    <td data-benef-notion="benefice" data-benef-mois={m.ym} data-benef-valeur={m.profit==null?'':String(Math.round(m.profit*100))} style={{padding:'8px 10px',textAlign:'right',color:m.profit==null?C.muted:C.text,whiteSpace:'nowrap'}}>{m.profit==null?'—':fmt(m.profit)}</td>
                    <td style={{padding:'8px 10px',textAlign:'right',color:C.muted,whiteSpace:'nowrap'}}>{fmt(m.urssaf)}</td>
                    <td style={{padding:'8px 10px',textAlign:'right',color:C.text,fontWeight:600,whiteSpace:'nowrap'}}>{fmt(m.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* ⚠️ (revue des chiffres, 17 octobre) Cette phrase disait « ventes que
              Vinted a marquées finalisées, à leur date de vente » — sous un
              tableau qui lit la ligne publiée par Ventes (`vinted_urssaf_mois`) :
              TOUTES plateformes, datée au VERSEMENT depuis le 3 octobre, et au
              mois de déclaration quand il l'a notée. La carte du mois, au-dessus,
              disait le contraire sur le même écran. La phrase qui explique un
              chiffre vient de la même source que lui (§5) : `data-regle` dit
              laquelle a produit les lignes. */}
          <div data-recap-regle={urssafMois?'versement':'archive'} style={{fontSize:11,color:C.muted,marginTop:12,lineHeight:1.5}}>
            {urssafMois
              ? <>{tr('historiqueSites.type.ventes')} <b>{tr('compta.finalisees')}</b>{tr('compta.toutesPlateformesComptees')}</>
              : <>{tr('compta.ventesAncienneArchive')}</>} {tr('compta.beneficeLuiCelui')} {String(tauxUrssaf()).replace('.',',')}{tr('compta.tauxReglableDans')}
          </div>
        </details></Card>
      )}


    </>
  );
}
// ⟦← App.jsx #33⟧

// (24 déc., revue design 2, proposition 4) « supprimer » : le rond du système (`.sb-rond`, 44 px), plus un inline-flex posé à la main
// avec une marge de -10 px qui le faisait sortir de la carte.
function ComptaLigne({ gauche, droite, onDel, extra, attrs }) {
  return (
    <div className="vrm-set-ligne" {...(attrs || {})}>
      <span className="vrm-set-lib">{gauche}</span>
      <span className="vrm-display" style={{ fontSize: 15, fontWeight: 600, color: C.text, whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{droite}</span>
      {extra}
      <button type="button" onClick={onDel} title={tr('journee.supprimer')} aria-label={tr('journee.supprimer')} data-compta-supprimer="" className="sb-rond" style={{ color: C.muted }}><Icon name="close" size={16} /></button>
    </div>
  );
}
// (16 oct.) Une section = un GROUPE comme dans Réglages : le titre en casse
// normale au-dessus (son total à droite), une liste à lignes, la note en pied.
// Le formulaire d'ajout ne s'ouvre plus d'office : une ligne « + Ajouter… »
// le déplie dans la liste (trois formulaires toujours ouverts écrasaient
// l'écran, placeholders tronqués compris).
function ComptaSection({ titre, note, total, totalSub, children, data }) {
  return (
    <section className="vrm-set-groupe vrm-compta-groupe" data-compta-section={data} style={{ margin: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, margin: '0 16px 8px' }}>
        <h3 className="vrm-titre-compta" data-titre-section="" style={{ fontSize:15,fontWeight:600,color:C.text,letterSpacing:-0.15, margin: 0 }}>{titre}</h3>
        {total != null && <span style={{ fontSize: 13, color: C.muted, whiteSpace: 'nowrap' }}><b className="vrm-display" style={{ color: C.text, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmt(total)}</b>{totalSub ? ` ${totalSub}` : ''}</span>}
      </div>
      <div className="vrm-set-liste" style={{ background: C.card, border: `1px solid ${C.border}`, '--vrm-set-filet': C.border }}>{children}</div>
      {note && <div className="vrm-set-pied" style={{ color: C.muted }}><Pourquoi label={tr('compta.quoiCaSert')} ecrit>{note}</Pourquoi></div>}
    </section>
  );
}
// Ligne « + Ajouter… » d'une section : déplie le formulaire dans la liste.
function ComptaAjout({ ouvert, onClick, libelle, data }) {
  return (
    <button type="button" className="vrm-set-ligne" onClick={onClick} aria-expanded={ouvert} {...data} style={{ color: C.accentTexte }}>
      <span className="vrm-set-lib"><b style={{ color: C.accentTexte, fontWeight: 600 }}>{ouvert ? tr('creerVinted.fermer') : `+ ${libelle}`}</b></span>
    </button>
  );
}
// ── TON BÉNÉFICE, BRUT ET NET (19 octobre, Julien : « le bénéfice brut et net ») ─
// AUCUNE règle de vente ni aucun prix d'achat n'est relu ici (§11) :
//   · BRUT et NET DES VENTES = la somme des jours publiés par l'écran Ventes
//     (`vrm_benefice_jours`, `ajouterVenteBenefice`) — le même nombre que ses
//     cartes « Bénéfice brut / net » sur la même période ;
//   · CHARGES = `comptaChargesMois` / `comptaChargesAnnee` (celles de cet écran) ;
//   · COTISATIONS = `aPayerUrssaf` sur la part VINTED du CA déclaré publié
//     (`vinted_urssaf_mois`) ; depuis la publication `v: 2` (Leboncoin et eBay
//     reliés par identité), sur le CA déclaré des trois (`caBeneficeDuMois`).
// Le NET final n'est écrit que si TOUTES les ventes de la période ont leur prix
// d'achat : sinon un « — », la raison, et la porte (saisie en série). Trois
// états : `encours` (nuage pas arrivé) · `passu` (jamais publié) · `lu`.
const PERIODES_BENEF = [['mois', 'Mois'], ['trimestre', 'Trimestre'], ['annee', 'Année']];
// ⟦← App.jsx #34⟧
// ── (2 nov.) COMPTA « FUSION » (le style choisi par Julien sur les maquettes) ──
// Sous « Combien j'ai gagné ? » (dont la carte devient la carte SOMBRE, en CSS) :
// l'anneau (où passe l'argent vendu du mois) et les barres des six derniers mois.
// AUCUN chiffre n'est calculé ici (§5) et AUCUN montant n'est redit (§7) : le
// grand chiffre et le détail du calcul vivent dans `BeneficeCompta` ; ici, des
// PARTS (en %) et des hauteurs de barre (le montant de chaque mois en infobulle).
//   · le mois = `useBeneficeCalcul(compta, 'mois')` — la MÊME lecture que la carte ;
//   · les six mois = `beneficeDesJours` sur la même publication (`vrm_benefice_jours`),
//     brut des ventes au prix d'achat connu ; un mois sans aucun prix connu ⇒ barre
//     en pointillé (« pas su », jamais 0).
// L'anneau ne se dessine que si le NET du mois se calcule (tous les prix d'achat,
// frais et cotisations connus) : ses parts somment alors au vendu du mois.
// ── (3 nov.) LA PRÉVISION URSSAF, VISIBLE EN STYLE FUSION ─────────────────
// La carte « Prochaine déclaration » (`CarteUrssafMois`) est masquée par la
// Fusion (fusion.css §15) : la prévision de la prochaine échéance vit ICI, en
// tête de « Combien je dois déclarer ? ». Une règle : `previsionUrssaf`
// (src/previsionUrssaf.js) avec les règles d'argent de l'app. Aucune phrase :
// la période, le montant (« au moins » si partiel), la date, « N à dater ».
// ── (5 nov., chantier F) « URSSAF EN UN GESTE » ────────────────────────────
// La période finie (la déclaration est ouverte), la carte devient la feuille à
// recopier : le chiffre d'affaires EXACT de la période (`previsionUrssaf`, la
// ligne publiée datée au versement — rien de recalculé), « Copier » à côté, les
// cotisations estimées pour contrôler ce que le site affichera, ce qui MANQUE
// (« 3 ventes sans date de versement », avec le geste), puis le site et « J'ai
// déclaré » (le registre `vrm_urssaf_declare`, sur SON clic seulement). Période
// en cours : une prévision, sans « Copier » (on ne recopie pas un minimum).
// Jamais « encaissé » (§5).
const copierPresse = async (texte) => {
  try { await navigator.clipboard.writeText(String(texte)); return true; } catch (_) {}
  try {
    const t = document.createElement('textarea'); t.value = String(texte); t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return !!ok;
  } catch (_) { return false; }
};
// Le montant tel qu'il se tape dans un formulaire : chiffres et virgule, sans espace ni « € ».
const montantARecopier = (v) => (v == null || !Number.isFinite(Number(v)) ? '' : (Math.round(Number(v) * 100) / 100).toFixed(2).replace(/\.00$/, '').replace('.', ','));
// (10 nov., Argent) La prévision de la prochaine échéance, lue UNE fois de la même façon par
// la carte « Prochaine déclaration » et par le widget « À déclarer » du Résumé (§5 : une règle).
function usePrevisionUrssaf() {
  const regime = useRegimeFiscal();
  const ligne = useLigneUrssaf();
  const [regLu, regPret] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  const [rythme, setRythme] = React.useState(() => load('vinted_urssaf_freq', null));
  React.useEffect(() => onCloudReady(() => setRythme(load('vinted_urssaf_freq', null))), []);
  React.useEffect(() => { const h = (e) => { if (e && e.detail && e.detail.k === 'vinted_urssaf_freq') setRythme(load('vinted_urssaf_freq', null)); }; window.addEventListener('vrm:save', h); return () => window.removeEventListener('vrm:save', h); }, []);
  const PC = usePrecompte();   // (22 déc.) le précompte eBay : le montant à recopier est le RESTE (src/urssafPrecompte.js)
  const P = previsionUrssaf({ regime, rythme, now: new Date(), ligne, declare: regPret ? regLu : null, taux: tauxUrssaf,   // (29 déc., revue argent n° 18) la RÈGLE du taux daté : la période prend le taux de SON premier mois
    regle: { nextUrssafDeadline, moisPeriodeUrssaf, montantPeriodeUrssaf, moisDeclare, aPayerUrssaf }, precompte: precomptePour({ ligne, ...PC.ctx }) });
  return { P, ligne, regLu, regPret };
}
// ── (10 nov., Argent) LES QUATRE RÉPONSES EN TÊTE DU RÉSUMÉ ─────────────────
// « Combien j'ai vendu ce mois ? », « Combien j'ai reçu ? », « Mon bénéfice ? »,
// « Combien je dois déclarer, et quand ? ». Aucun calcul ici : `valeurChiffre` (les
// MÊMES valeurs que la carte de Ma journée), `previsionUrssaf` (la carte « Prochaine
// déclaration ») et `profilFiscal`, mis en mots par `questionsArgent` (src/argent.js).
// Toucher un widget = son détail : Statistiques, « Vendu et reçu », « Ton bénéfice »,
// « Déclarer ».
const dateArgentCourte = (t) => new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
// (15 nov.) Le résumé « À venir » sur Argent : la règle de la coque (`liveStats.aVenir`), le même
// composant que Ventes ; toucher ouvre l'écran « Argent à venir ».
function AVenirArgent({ liveStats }) {
  const liveCoque = React.useContext(LiveStatsCarte);
  const L = liveStats || liveCoque;
  // (1er déc., chargement sans écran vide) La carte arrivait après l'écran et poussait l'URSSAF et la suite (CLS 0,06 à 0,18) :
  // sa place de la dernière fois est tenue pendant la lecture (src/PlaceRetenue.jsx).
  const A = L && L.aVenir;
  return <div className="vrm-a-venir-hote vrm-a-venir-argent vg-a-venir-hote"><PlaceRetenue nom="avenir-argent" enLecture={!A || !!A.enCours}><AVenirVerre A={A}/></PlaceRetenue></div>;
}
// (15 nov., maquette « Verre dépoli » validée par Julien) L'ARGENT À VENIR SUR ARGENT : le total, la barre PAR ÉTAPE
// (une part par étape, à la proportion de son montant : ambre = à envoyer, un geste ; encre = en route ; ardoise =
// livrée ; hachuré = versement en cours) et la légende de chaque étape avec son montant. AUCUN calcul : la règle
// `argentAVenir` (`parEtape`, `aVenirPour`, `resumeEtapes`). Les data-* du résumé d'avant restent (bancs) ; toute
// la carte se touche et ouvre l'écran « Argent à venir ».
function AVenirVerre({ A }) {
  const numDe = useNumAVenir();
  const [tout, setTout] = React.useState(() => new Set());
  if (!A || A.enCours) return null;
  const T = aVenirPour(A, {});
  const etapes = resumeEtapes(A);
  const parEtape = (A.parEtape || []).filter((g) => g.n > 0);
  if (!parEtape.length && !T.partiel && !etapes.length) return null;
  const c = (x) => String(Math.round(Number(x || 0) * 100));
  return (
    <section className="vrm-a-venir vg-a-venir vg-carte" data-a-venir={T.valeur == null ? '' : c(T.valeur)} data-a-venir-n={String(T.n)} data-a-venir-site="toutes" data-a-venir-partiel={T.partiel ? '1' : undefined}>
      <button type="button" className="vg-a-venir-btn" data-a-venir-ouvrir="" onClick={ouvrirArgentAVenir}
        title={`${tr('avenir.ouvrir')} — ${T.partiel && T.valeur != null ? tr('journee.moins') + ' ' : ''}${T.valeur == null ? '—' : montant(T.valeur)}`}>
        <span className="vg-a-venir-tete">
          <span className="vg-ds">{tr('journee.venir')}</span>
          <b className="vg-a-venir-total" data-a-venir-total="">{T.partiel && T.valeur != null ? <small>{tr('journee.moins')} </small> : null}{T.valeur == null ? '—' : montant(T.valeur)}</b>
          <span className="vg-chev" aria-hidden="true"><Icon name="chevron" size={18}/></span>
        </span>
        {T.valeur > 0 && parEtape.length ? (
          <span className="vrm-av-barre vg-av-barre" aria-hidden="true">
            {parEtape.map((g) => <span key={g.etape} className={'vrm-av-barre-seg is-' + g.etape} style={{ flexGrow: Math.max(1, Math.round(g.eur * 100)) }}/>)}
          </span>
        ) : null}
        <span className="vg-a-venir-legende" data-a-venir-etapes={etapes.map((e) => e.cle + '=' + e.n).join(' ')}>
          {parEtape.map((g) => (
            <span key={g.etape} className="vg-a-venir-l" data-a-venir-etape={g.etape} data-eur={c(g.eur)}>
              <i className={'vrm-av-pastille is-' + g.etape} aria-hidden="true"/>
              <span>{tr('verre2.etape.' + g.etape)}</span>
              <em>{parEtape.length > 1 ? montant(g.eur) : tr('avenir.ventes', { n: g.n })}</em>
            </span>
          ))}
          {A.bloquees && A.bloquees.n > 0 ? <span className="vg-a-venir-l is-hors" data-a-venir-etape="bloquee"><i className="vrm-av-pastille is-bloquee" aria-hidden="true"/><span>{tr('avenir.court.bloquee', { n: A.bloquees.n })}</span></span> : null}
        </span>
        {T.partiel && T.manque.length ? <span className="vg-a-venir-manque" data-a-venir-manque={T.manque.join(',')}>{tr('compta.sans')} {T.manque.join(', ')} {tr('ventes.lu2')}</span> : null}
      </button>
      {/* (15 nov., maquette ORDINATEUR validée) À l'ordinateur, la carte montre les étapes et leurs ventes (N° par identité),
          la même liste que l'écran « Argent à venir » ; au téléphone, elle est cachée (la carte s'ouvre). */}
      <ul className="vg-av-groupes vg-a-venir-detail" aria-label={tr('avenir.etapes.titre')}>
        {parEtape.map((g) => (
          <GroupeAVenir key={g.etape} id={'etape:' + g.etape} tout={tout.has(g.etape)} basculer={() => setTout((s0) => { const n = new Set(s0); if (n.has(g.etape)) n.delete(g.etape); else n.add(g.etape); return n; })}
            lignes={A.lignes.filter((l) => (l.etape || 'autre') === g.etape)} numDe={numDe} pastille={<span className={'vrm-av-pastille is-' + g.etape}/>}
            titre={tr('verre2.etape.' + g.etape)} date={null} eur={g.eur} sansMontant={parEtape.length === 1} attrs={{ 'data-a-venir-groupe': g.etape }}/>
        ))}
      </ul>
    </section>
  );
}
// (17 déc., etats-erreur — audit F2) Base injoignable : une réponse « en lecture » (l'URSSAF, la prévision) ne viendra pas —
// « — · pas lu », jamais une brique de chargement pour toujours sous le bloc de panne.
const sousPanneQ = (Q, S) => (S && S.baseKO ? Q.map((q) => (q && q.valeur == null && !q.texte && q.raison === 'encours' ? { ...q, raison: 'pasSu', note: raisonCourte({ valeur: null, raison: 'pasSu' }) } : q)) : Q);
function ArgentQuestions({ liveStats, onNav, allerVue }) {
  const liveCoque = React.useContext(LiveStatsCarte);
  const S = useSourcesCarte(liveStats || liveCoque);
  const { P, regLu, regPret } = usePrevisionUrssaf();
  const profil = useProfilFiscal();
  // (20 nov. soir) Plus de sélecteur de plateforme : Argent porte sur tous les sites (la sélection « toutes » de la carte).
  const sel = { site: 'toutes', compte: null, periode: null };
  const v = (id) => zeroSansCompte(sansCompteSur(valeurChiffre(id, { id, p: 'mois' }, S, sel, REGLES_CARTE), S), S);   // (17 déc., #2176) aucun compte relié : un 0 pas su ⇒ « — » (audit F6)
  const mois = new Date().toLocaleDateString(localeCourante(), { month: 'short' });   // « nov. » : le libellé tient sur une ligne au téléphone
  const moisLong = new Date().toLocaleDateString(localeCourante(), { month: 'long' });
  const Q = sousPanneQ(questionsArgent({ vendu: v('vendu'), recu: v('recu'), benefice: v('benefice'), prevision: P, profil, raisonCourte, mois, dateCourte: dateArgentCourte }), S);
  const aller = (q) => {
    if (q.aller === 'stats') { if (onNav) onNav('dashboard'); return; }
    if (q.aller === 'declarer') { if (allerVue) allerVue('declarer'); try { window.scrollTo({ top: 0 }); } catch (_) {} return; }
    ouvrirRepliCompta(q.aller);
  };
  // (17 déc., argent-fiche-achats) UNE écriture des montants : « 1 467,00 € » comme « 53,00 € » (la règle de `montant`, centimes toujours) ;
  // au-delà de 1 000 €, l'arrondi à l'euro changeait le montant écrit (1 467,50 € ⇒ « 1 468 € »).
  const somme = (x) => montant(x);
  // (14 nov., Studio) Le chiffre d'affiche : « 1 625 » puis « € » plus petit, remonté (rien d'autre ne change :
  // le même texte, le même `aria-label`, les mêmes data-*).
  const sommeAffiche = (t) => { const m = /^(.*?)[\s\u00a0\u202f]*€$/.exec(String(t)); return m ? <bdi className="sb-nb vrm-sensible" data-stream-type="montant">{m[1]}<span className="eur">{'\u00a0'}€</span></bdi> : t; };
  const nom = (q) => (q.valeur == null && !q.texte
    ? tr('compta.su', { libelle: String(q.libelle), x: String(q.note ? q.note + ', ' : ''), question: String(q.question) })
    : `${q.libelle} : ${q.valeur == null ? q.texte : (q.partiel ? 'au moins ' : '') + somme(q.valeur)}${q.note ? ', ' + q.note : ''} — ${q.question}`);
  const attrs = (q) => ({ 'data-argent-q': q.id, 'data-argent-valeur': q.valeur == null ? '' : String(Math.round(q.valeur * 100)), 'data-argent-partiel': q.partiel ? '1' : undefined,
    'data-argent-raison': q.raison || undefined, 'data-argent-echeance': q.echeance ? String(q.echeance) : undefined, title: nom(q), onClick: () => aller(q) });
  // (16 nov.) Le nom d'une case = son texte visible (WCAG 2.5.3 : un aria-label différent cachait le chiffre lu) ;
  // la phrase complète (« au moins », la question) reste en `title`.
  // (25 nov., chargement propre) Un chiffre EN COURS de lecture : squelette à sa place, sa note invisible (place gardée).
  const enLectureQ = (q) => !!q && q.valeur == null && !q.texte && q.raison === 'encours';
  const noteAttente = (q) => attrsAttente(enLectureQ(q), 'note') || {};
  const chiffre = (q, affiche = false) => (
    <b className="vrm-argent-w-n" data-argent-pas-su={q.valeur == null && !q.texte ? '' : undefined} {...(attrsAttente(enLectureQ(q), 'valeur') || {})}>
      {q.valeur != null ? <>{q.partiel ? <small>{tr('journee.moins')} </small> : null}{affiche ? sommeAffiche(somme(q.valeur)) : somme(q.valeur)}</> : (q.texte || '—')}
    </b>
  );
  const [qV, qR, qB, qD] = ['vendu', 'recu', 'benefice', 'declarer'].map((id) => Q.find((x) => x.id === id));
  // Le nombre de ventes du mois (la même population que « vendu », `valeurChiffre('ventes')`).
  const nV = v('ventes');
  // LE BÉNÉFICE : « Bénéfice » (le net, sa seule règle) quand il est su. Sinon, si des prix d'achat manquent, le
  // « Bénéfice brut » des ventes au prix connu, AVEC sa couverture (« 14 ventes sur 17 ») et la porte pour saisir
  // les prix qui manquent — jamais « au moins » sur le brut : une paire au prix inconnu peut être vendue à perte,
  // ce n'est pas un plancher (src/beneficeNoms.js). `data-argent-valeur` reste le net (le banc le compare).
  const vb = v('benefice');
  const Bn = vb && vb.B ? vb.B : null;
  const manquent = Bn && Bn.n > Bn.nCout ? Bn.n - Bn.nCout : 0;
  const brut = qB.valeur == null && Bn && Bn.nCout > 0 && manquent > 0 ? chiffreBrut({ n: Bn.n, nCout: Bn.nCout, brut: Bn.brut }) : null;
  // (21 nov., lot rentabilite — choix n° 41) Des prix d'achat manquent : le BÉNÉFICE DES VENTES CONNUES (la somme de leurs nets −
  // les dépenses du mois − leur URSSAF, `beneficePeriode().netConnu`), sa couverture dite par la phrase des prix à saisir
  // (« 13 prix d'achat à saisir sur 15 », la même source `Bn`). Pas su ⇒ le brut d'avant.
  const netConnu = qB.valeur == null && Bn && manquent > 0 && Bn.netConnu != null ? Bn.netConnu : null;
  const versSaisiePrix = () => { DEMANDE_SAISIE_PRIX.ouvrir(); };
  // L'URSSAF : à payer (les cotisations, `P.apayer`) en grand ; « 12,4 % de 1 102 € reçus » (le CA de la période,
  // daté au versement, `P.ca`) dessous ; « J'ai déclaré » seulement quand la déclaration est ouverte (période finie)
  // et qu'un mois reste à noter — le registre n'est écrit que sur SON clic (`demanderDeclaration`).
  const ouverte = P && (P.etat === 'lu' || P.etat === 'passu') && !P.enCours;
  const aNoter = ouverte && regPret ? (P.mois || []).filter((ym) => !moisDeclare(regLu, ym)) : [];
  const cotis = P && P.etat === 'lu' && P.apayer != null ? P.apayer : null;
  const tauxTxt = String(P && P.taux != null && Number.isFinite(Number(P.taux)) ? P.taux : tauxUrssaf()).replace('.', ',');   // (29 déc., revue) le taux de la période
  return (
    <section className="vrm-argent-q vg-argent" aria-label={tr('compta.argentMois')} data-argent-questions="">
      {/* Vendu : le chiffre d'affiche, en blanc sur le fond (pas de carte) */}
      <button type="button" className="vg-a-vendu" {...attrs(qV)}>
        <span className="vrm-argent-w-l vg-sr">{qV.libelle}</span>
        {chiffre(qV, true)}
        <span className="vg-a-vendu-sous">{tr('verre2.argent.venduEn', { mois: moisLong })}{nV && nV.valeur != null ? ` · ${tr('avenir.ventes', { n: nV.valeur })}` : ''}{qV.note ? <span className="vrm-argent-w-note" {...noteAttente(qV)}> · {qV.note}</span> : null}</span>
      </button>
      <div className="vg-a-duo">
        <button type="button" className="vg-carte vg-a-case" {...attrs(qR)}>
          <span className="vrm-argent-w-l vg-ds">{tr('verre2.argent.recu')}</span>
          {chiffre(qR)}
          <small className="vg-a-petit">{qR.note ? <span className="vrm-argent-w-note" {...noteAttente(qR)}>{qR.note}</span> : tr('verre2.argent.auVersement')}</small>
        </button>
        <div className="vg-carte vg-a-case vg-a-benef">
          <button type="button" className="vg-a-case-corps" {...attrs(qB)}>
            <span className="vrm-argent-w-l vg-ds">{netConnu != null ? tr('cr.beneficeConnu.court') : brut ? tr('pano.brut') : tr('verre2.argent.benefice')}</span>
            {netConnu != null ? <b className="vrm-argent-w-n vg-a-brut" data-benef-notion="connu" data-benef-valeur={String(Math.round(netConnu * 100))} data-arg-net-connu={`${Bn.nCout}/${Bn.n}`}>{somme(netConnu)}</b>
              : brut ? <b className="vrm-argent-w-n vg-a-brut" {...brut.attrs}>{somme(brut.valeur)}</b> : chiffre(qB)}
            <small className="vg-a-petit">{brut || netConnu != null ? <span data-benef-couverture="">{tr('verre2.argent.ventesSur', { k: Bn.nCout, n: Bn.n })}</span> : qB.note ? <span className="vrm-argent-w-note" {...noteAttente(qB)}>{qB.note}</span> : (Bn && Bn.n > 0 ? tr('avenir.ventes', { n: Bn.n }) : null)}</small>
          </button>
          {manquent > 0 ? <button type="button" className="vg-a-ambre" data-benef-porte="" data-benef-manque={manquent} onClick={versSaisiePrix}>{tr('verre2.argent.prixASaisir', { n: manquent })}<Icon name="chevron" size={13}/></button> : null}
        </div>
      </div>
      <div className="vg-carte vg-a-urssaf" data-argent-urssaf={P ? P.etat : ''} data-argent-apayer={cotis == null ? '' : String(Math.round(cotis * 100))}>
        <button type="button" className="vg-a-case-corps" {...attrs(qD)}>
          <span className="vg-a-urssaf-tete">
            <span className="vrm-argent-w-l vg-ds">{P && P.label && (P.etat === 'lu' || P.etat === 'passu') ? tr('verre2.argent.urssafPour', { periode: P.label }) : tr('verre2.argent.urssaf')}</span>
            {qD.note ? <span className="vrm-argent-w-note vg-a-echeance" {...noteAttente(qD)}>{qD.note}</span> : null}
          </span>
          {cotis != null
            ? <b className="vrm-argent-w-n">{P.partiel ? <small>{tr('journee.moins')} </small> : null}{somme(cotis)}</b>
            : chiffre(qD)}
        </button>
        {/* (28 nov., compta-finitions, point 2 — §7 « un nombre, une fois ») La base de l'URSSAF (« 12,4 % de 60 € reçus ») redisait
            le « Reçu » écrit juste au-dessus : elle n'est plus écrite sous le montant, elle s'ouvre sous « Pourquoi ? » (la même
            source, `P.ca`). */}
        {cotis != null && P.ca != null ? <span className="vg-a-urssaf-pied" data-argent-urssaf-base={String(Math.round(P.ca * 100))}><Pourquoi label={tr('cf.urssafPourquoi')}>{tr('verre2.argent.tauxDe', { taux: tauxTxt, ca: montant(P.ca) })}</Pourquoi></span> : null}
        {aNoter.length ? <Bouton variante="secondaire" className="vg-a-declare" data-urssaf-cest-declare={aNoter[0]} onClick={() => demanderDeclaration(aNoter[0], onNav)}>{tr('compta.aiDeclare')}</Bouton> : null}
      </div>
    </section>
  );
}
// ── (17 nov., nouveau design, phase 2) ARGENT · MOIS ─────────────────────────
// Allumé seulement. Les MÊMES sources et règles qu'`ArgentQuestions` (au caractère près : `valeurChiffre`,
// `questionsArgent`, le brut et sa couverture, `DEMANDE_SAISIE_PRIX`), plus :
//   · le reçu des cinq mois d'avant : `recuPublieEntre` (mois entier) sur la ligne publiée `vinted_urssaf_mois` — la
//     lecture de « Comparer deux mois » ; le mois en cours EST l'affiche, la même valeur ;
//   · disponible et en attente : `valeurChiffre('dispo' | 'attente')` (le porte-monnaie lu, l'argent à venir) ;
//   · les versements du mois : le livre des recettes (`recettesDe`, la lecture de « Registres »), daté au versement.
// Rien n'est recalculé ; aucun chiffre n'est écrit deux fois sur l'écran.
// (17 déc., recap-pdf-17dec) La carte de « Rapports à partager » : un bouton ouvre la feuille (chargée au toucher).
const RecapPdfFeuilleL = lazySur(() => import('../natif/ecrans/RecapPdfFeuille.jsx'), { raison: 'fond' });
function RecapPeriodeCarte({ liveStats, accounts = null, panelOff = null }) {
  const liveCoque = React.useContext(LiveStatsCarte);
  const S = useSourcesCarte(liveStats || liveCoque);
  const [ouvert, setOuvert] = React.useState(false);
  return (
    <div className="vrm-recap-periode" data-rcp-carte="">
      <Bouton variante="secondaire" icone="doc" data-rcp-entree-rapports="" onClick={() => setOuvert(true)} style={{ width: '100%' }}>{tr('rcp.choisir')}</Bouton>
      {ouvert ? <React.Suspense fallback={null}><RecapPdfFeuilleL recap={{ donnees: (periode) => donneesRecapArgent(periode, S, comptesRecapNommes(accounts, panelOff)) }} onFermer={() => setOuvert(false)}/></React.Suspense> : null}
    </div>
  );
}
// (17 déc., recap-pdf-17dec) « Récap comptable » d'Argent : les données d'une période, prises chez LEURS propriétaires (aucune règle
// ici — src/recapPeriode.js range) : le vendu et le nombre de ventes par `valeurChiffre` sur la période (le chiffre de Ma journée,
// les comptes choisis, chaque site), la liste = les lignes de `ventesFaites`, le reçu et la base URSSAF = la ligne publiée par Ventes,
// le coût d'achat = `beneficeDesJours` de la période, les cotisations = `aPayerUrssaf` au taux réglé (micro seulement), son nom =
// « Ma facture » (`vrm_pro_facture`). Lu au toucher de « Télécharger le PDF », jamais avant.
// Sans fiche « Ma facture », l'en-tête nomme SES comptes vendeurs (même règle que le Rapport du mois) ; un compte écarté par SON
// choix n'est nommé nulle part (§5).
function comptesRecapNommes(accounts, panelOff) {
  const hAcc = comptesHorsTotauxLus(load);   // (29 déc., revue argent-resume n° 18) + les comptes PERSONNELS (src/rolesComptes.js), comme le Rapport du mois
  const c = [...new Set((accounts || []).filter((x) => x && !compteEcarteChoix(x.vinted_user_id, hAcc, panelOff || {})).map((x) => x.login || '').filter(Boolean))];
  return c.length ? c.slice(0, 3).join(' · ') + (c.length > 3 ? ` +${c.length - 3}` : '') : '';
}
async function donneesRecapArgent(periode, S, comptes = '') {
  const valeur = (id, sel) => sansCompteSur(valeurChiffre(id, { id, p: { de: periode.de, a: periode.a, label: '' } }, S, sel, REGLES_CARTE), S);
  const jours = S && S.joursBenef && S.joursBenef.jours;
  const achats = jours ? REGLES_CARTE.beneficeDesJours(jours, new Date(periode.de), new Date(periode.a)) : null;
  const rel = lireReleveVentes();
  const micro = regimeFiscal() === 'micro';
  let ent = null; try { ent = await lireReglage('vrm_pro_facture'); } catch (_) { ent = null; }
  return donneesRecapPeriode({ periode, valeur, lignes: S && S.vendu && Array.isArray(S.vendu.lignes) ? S.vendu.lignes : null, ligneUrssaf: S ? S.ligneUrssaf : null,
    achats, releve: rel && Array.isArray(rel.l) ? rel.l : null, cotis: micro ? (ca) => aPayerUrssaf(ca, tauxUrssaf()) : null, taux: micro ? tauxUrssaf() : null,
    vendeur: ent && String(ent.nom || '').trim() ? { nom: String(ent.nom).trim(), siret: String(ent.siret || '').trim() } : comptes ? { nom: comptes, siret: '' } : null });
}
// (17 déc., argent-fiche-achats) Ce qui manque à un total partiel, en NOMBRES (les mots d'Aujourd'hui, `v4.manque.*`) : les comptes
// Vinted pas lus, les sites pas lus. « lecture en cours » n'est pas un compte.
const SITES_MANQUE = ['Leboncoin', 'eBay', 'Vestiaire'];
const manquants = (m) => (Array.isArray(m) ? m : []).filter((x) => x && x !== 'lecture en cours');
// (17 déc., revue du coordinateur) Les comptes pas lus : leurs NOMS (sous « Pourquoi ? » du héros). `manque` vient de `venduManque`
// (App.jsx), qui écarte déjà les comptes exclus ou retirés (`compteEcarte`) : un compte hors sélection n'est jamais compté ni nommé.
// (21 déc.) Les comptes pas lus viennent de l'ÉTAT DE LECTURE (`pasLus` de `valeurChiffre` : les comptes dont la lecture des ventes
// a échoué, `venduManque`), jamais de `manque` entier : `manque` nomme aussi la PLATEFORME d'une vente au prix illisible (« Vinted »),
// et Argent disait « 1 compte pas lu : ouvre-le sur vinted.fr » d'un compte LU (publication du bénéfice pas encore posée, une vente
// au prix illisible dans le mois). Banc argent-pas-calcule.
// (1er janv. 2027) Un total partiel SANS montant connu (`raison` 'partiel', valeur nulle : les premiers jours d'un mois, aucune vente lue) a
// les MÊMES comptes pas lus : sans lui, Argent disait « Pas encore calculé » d'un mois dont un compte n'avait pas répondu.
const nomsPasLus = (x) => (x && (x.partiel || x.raison === 'partiel') ? manquants(Array.isArray(x.pasLus) ? x.pasLus : x.manque).filter((k) => !SITES_MANQUE.includes(k)) : []);
// La phrase « N comptes pas lus : ouvre-les sur vinted.fr » s'écrit UNE fois (le héros) ; ailleurs, la marque courte du partiel.
const manqueCourt = (m) => {
  const l = manquants(m), sites = l.filter((k) => SITES_MANQUE.includes(k)).length;
  return sites ? tr('v4.manque.sitesPasLus', { n: sites }) : tr('v4ns.partiel');
};
// (31 déc., capture de Julien) LE JOUR J : l'échéance URSSAF en tête d'Argent, plus seulement dans la feuille « ⋯ ». Période, montant et date : la réponse
// « À déclarer » (`declarerDe` sur `previsionUrssaf`, qui saute une période déjà notée « déclarée ») ; elle n'attend pas qu'Aujourd'hui ait été ouvert.
function EcheanceJour({ declarer, montant, Icon, onNav }) {
  const due = declarer && declarer.echeance ? new Date(declarer.echeance) : null;
  if (!due || !Number.isFinite(due.getTime()) || due.toDateString() !== new Date().toDateString()) return null;
  const periode = declarer.periode || (declarer.mois || []).map((ym) => { const [a, m] = String(ym).split('-').map(Number); return new Date(a, m - 1, 15).toLocaleDateString(localeCourante(), { month: 'long' }); }).join(', ');
  const sous = [tr('arg31.ech.jour'), declarer.valeur != null ? tr(declarer.partiel ? 'arg31.ech.moins' : 'arg31.ech.montant', { m: montant(declarer.valeur) }) : ''].filter(Boolean).join(' · ');
  return <div className="n-arg-echeance" data-arg-echeance-jour=""><Natif.Groupe><Natif.Rangee icone={Icon ? <Icon name="receipt" size={22}/> : null} titre={tr('arg31.ech.titre', { periode })} sousTitre={sous} lignes={2} ton="ambre" fin="chevron" onClick={() => { if (onNav) onNav('argent_declarer'); }}/></Natif.Groupe></div>;
}
function ArgentMoisV2({ liveStats, onNav, lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, comptesLus = true, depenses = null, aRegler = null, sansCompte = null }) {
  const liveCoque = React.useContext(LiveStatsCarte);
  const S = useSourcesCarte(liveStats || liveCoque);
  const { P } = usePrevisionUrssaf();
  const profil = useProfilFiscal();
  // (17 déc., ebay-seul — « Annulées et retours · hors chiffre d'affaires · Vinted » chez un vendeur eBay seul) « Annulées et
  // retours » ne compte QUE les ventes Vinted annulées (src/ventesJours.js) : un vendeur sans Vinted (ses sites, aucun compte Vinted)
  // n'a pas cette rangée — elle lui parlait d'un site qu'il n'a pas, avec « 0 vente ».
  const profilSites = useProfilVendeur();
  const sansVintedArg = Array.isArray(profilSites.plateformes) && !profilSites.plateformes.includes('vinted') && !(Array.isArray(accounts) && accounts.length);
  // (20 nov. soir) Plus de sélecteur de plateforme : Argent porte sur tous les sites (la sélection « toutes » de la carte).
  const sel = { site: 'toutes', compte: null, periode: null };
  // (29 déc., revue argent n° 13) Une notion lue UNE fois par rendu (le bénéfice, les ventes… étaient recalculés à chaque appel).
  const cacheV = new Map();
  const v = (id) => { if (!cacheV.has(id)) cacheV.set(id, zeroSansCompte(sansCompteSur(valeurChiffre(id, { id, p: 'mois' }, S, sel, REGLES_CARTE), S), S)); return cacheV.get(id); };   // (17 déc., #2176) aucun compte relié : un 0 pas su ⇒ « — » (audit F6)
  const mois = new Date().toLocaleDateString(localeCourante(), { month: 'short' });
  const moisLong = new Date().toLocaleDateString(localeCourante(), { month: 'long' });
  const vVendu = v('vendu'), vRecu = v('recu'), vBenef = v('benefice');
  const Q = sousPanneQ(questionsArgent({ vendu: vVendu, recu: vRecu, benefice: vBenef, prevision: P, profil, raisonCourte, mois, dateCourte: dateArgentCourte }), S);   // (17 déc., #2176) base injoignable : la question se tait
  const qR = Q.find((x) => x.id === 'recu'), qB = Q.find((x) => x.id === 'benefice'), qV = Q.find((x) => x.id === 'vendu');
  // (17 déc., argent-fiche-achats) Un total partiel dit CE QUI MANQUE en mots de l'app (« 1 compte pas lu »), jamais le pseudo brut
  // (« sans boutique_runner », la note de `questionsArgent`) : les mêmes mots que la ligne d'Aujourd'hui (`texteManque`).
  const pasLusNoms = nomsPasLus(vVendu), nPasLus = pasLusNoms.length, patienceArg = [usePatience(), useCalculEnCours(CLES_CALCUL_ARG)].some(Boolean);   // (1er janv. 2027) le calcul est en cours : « lecture… », jamais « Pas encore calculé »
  for (const [q, x] of [[qV, vVendu], [qR, vRecu], [qB, vBenef]]) { if (q && x && x.valeur != null && !(x.aDater > 0) && x.partiel && Array.isArray(x.manque) && x.manque.length) q.note = manqueCourt(x.manque); }
  // (17 déc., argent-fiche-achats) UNE écriture des montants : « 1 467,00 € » comme « 53,00 € » (la règle de `montant`, centimes toujours) ;
  // au-delà de 1 000 €, l'arrondi à l'euro changeait le montant écrit (1 467,50 € ⇒ « 1 468 € »).
  const somme = (x) => montant(x);
  // La phrase de l'affiche : la note de la MÊME règle (le manque, les ventes à dater), sinon « au jour du versement ».
  const phrase = qR.valeur == null ? (qR.note || tr('v2.ar.pasSu')) : qR.note ? qR.note : tr('v2.ar.auVersement');
  // Les six mois : le mois en cours = l'affiche (la même valeur) ; avant, la ligne publiée, mois par mois.
  // (9 déc., v4 Année) UN mois = une barre : la règle d'hier, sortie de la boucle pour servir aussi aux douze mois de l'année.
  const barreDe = (de, k) => {
    {
      const ym = `${de.getFullYear()}-${String(de.getMonth() + 1).padStart(2, '0')}`;
      const R = k === 0 ? { valeur: qR.valeur, partiel: qR.partiel } : recuPublieEntre(S.ligneUrssaf, { ym, complet: true });
      // (22 nov., chasse P1-4) Les ventes de CE mois sans date de versement (à dater) : le mois est un minimum, dit
      // « au moins · N à dater ». Publication d'avant (sans `parMois`) : un mois dans la période des ventes à dater est partiel.
      const AD = S.ligneUrssaf && S.ligneUrssaf.aDater && typeof S.ligneUrssaf.aDater === 'object' ? S.ligneUrssaf.aDater : null;
      const nAD = AD && AD.parMois && typeof AD.parMois === 'object' ? (Number(AD.parMois[ym]) || 0) : 0;
      const finM = new Date(de.getFullYear(), de.getMonth() + 1, 1).getTime();
      const dansPeriode = !!(AD && !AD.parMois && Number(AD.n) > 0 && Number(AD.de) < finM && Number(AD.a) >= de.getTime());
      // (24 nov., visuel-argent — « rien lu ne vaut pas rien », §5) Un mois passé à 0 € n'est un VRAI zéro que si l'historique
      // lu le couvre : une vente lue AVANT ce mois (la règle `couvert` de `valeurObjectifMois`, src/design/carteChiffres.js).
      // Sinon l'historique commence peut-être après : « — » et une piste vide, jamais « 0 € ».
      const couvert = k === 0 || !!(S.vendu && Array.isArray(S.vendu.lignes) && S.vendu.lignes.some((l) => Number(l.ts) < de.getTime()));
      const zeroNonCouvert = k > 0 && R.valeur === 0 && !couvert;
      return { cle: ym, l: de.toLocaleDateString(localeCourante(), { month: 'narrow' }), long: de.toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }), v: R.valeur == null || zeroNonCouvert || (R.valeur === 0 && !R.partiel && (nAD > 0 || dansPeriode)) ? null : R.valeur, partiel: !!R.partiel || (R.valeur != null && (nAD > 0 || dansPeriode)), aDater: nAD, courant: k === 0, couvert };
      // ⚠️ « au moins 0 € » ne se dit jamais (§5) : un mois à 0 € reçu dont des ventes sont à dater se dit « — · N à dater ».
    }
  };
  const barres = (() => {
    const d = new Date(); const out = [];
    for (let k = 5; k >= 0; k--) out.push(barreDe(new Date(d.getFullYear(), d.getMonth() - k, 1), k));
    return out;
  })();
  // (9 déc., ajout validé par Julien) « +18 % vs nov. au 9 » : le reçu du mois en cours (LE grand chiffre, `qR`) comparé au mois
  // d'avant du 1er au même jour (`recuPublieEntre`, la même ligne publiée, les mêmes comptes) ; ventes à dater, couverture
  // partielle, mois d'avant à 0 ou pas su ⇒ la ligne se tait (src/comparaisonMemePoint.js).
  const vsMois = (() => {
    const AD = S.ligneUrssaf && S.ligneUrssaf.aDater && typeof S.ligneUrssaf.aDater === 'object' ? S.ligneUrssaf.aDater : null;
    const ymDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
    const aDaterEntre = (de, fin) => {
      if (!AD || !(Number(AD.n) > 0)) return 0;
      if (AD.parMois && typeof AD.parMois === 'object') { let n = 0; for (const [ymK, k] of Object.entries(AD.parMois)) if (ymK >= ymDe(de) && ymK <= ymDe(fin - 1)) n += Number(k) || 0; return n; }
      return Number(AD.de) < fin && Number(AD.a) >= de ? Number(AD.n) : 0;
    };
    const C = comparaisonMemePoint({ mode: 'mois', cur: { valeur: qR.valeur, partiel: qR.partiel },
      recuEntre: (de, a) => (S.ligneUrssaf ? recuPublieEntre(S.ligneUrssaf, { de, a }) : { valeur: null }), aDaterEntre,
      couvert: (de) => !!(S.vendu && Array.isArray(S.vendu.lignes) && S.vendu.lignes.some((l) => Number(l.ts) < de)) });
    if (C.pct == null) return { texte: '', raison: C.raison };
    const mois = new Date(C.prev.de).toLocaleDateString(localeCourante(), { month: 'short' });
    return { texte: nombreLoc(C.pct / 100, { style: 'percent', signDisplay: 'exceptZero' }), suite: tr('v4.ar.vsMois', { mois, j: C.jour }), bon: C.pct > 0, pct: C.pct, raison: '' };
  })();
  // (22 déc., concurrents-vinted) « Vendu en décembre · +12 % vs nov. au 22 » : le VENDU comparé au même point de la période d'avant,
  // par la MÊME règle que la rangée (`valeurChiffre('vendu')` sur une plage, les mêmes comptes) ; pas sûr ⇒ la ligne se tait.
  const venduEntre = (de, a) => sansCompteSur(valeurChiffre('vendu', { id: 'vendu', p: { de, a, label: '' } }, S, { ...sel, periode: { de, a, label: '' } }, REGLES_CARTE), S);
  const vsVendu = (mode, x) => {
    const C = comparaisonVendu({ mode, cur: x ? { valeur: x.valeur, partiel: !!x.partiel } : null, lire: venduEntre, lignes: S.vendu && Array.isArray(S.vendu.lignes) ? S.vendu.lignes : null });
    if (C.pct == null) return { texte: '', raison: C.raison };
    const suite = mode === 'annee' ? tr('v4.ar.vsAnnee', { annee: String(C.anneePrev), date: new Date(C.prev.a).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) })
      : tr('v4.ar.vsMois', { mois: new Date(C.prev.de).toLocaleDateString(localeCourante(), { month: 'short' }), j: C.jour });
    return { texte: nombreLoc(C.pct / 100, { style: 'percent', signDisplay: 'exceptZero' }), suite, bon: C.pct > 0, pct: C.pct, raison: '' };
  };
  // Le bénéfice : la règle de la case d'hier (le net ; sinon le brut des ventes au prix connu, jamais « au moins »).
  const vb = v('benefice');
  const Bn = vb && vb.B ? vb.B : null;
  const manquent = Bn && Bn.n > Bn.nCout ? Bn.n - Bn.nCout : 0;
  const brut = qB.valeur == null && Bn && Bn.nCout > 0 && manquent > 0 ? chiffreBrut({ n: Bn.n, nCout: Bn.nCout, brut: Bn.brut }) : null;
  // (21 nov., lot rentabilite — choix n° 41) Des prix d'achat manquent : le BÉNÉFICE DES VENTES CONNUES (la somme de leurs nets −
  // les dépenses du mois − leur URSSAF, `beneficePeriode().netConnu`), sa couverture dite par la phrase des prix à saisir
  // (« 13 prix d'achat à saisir sur 15 », la même source `Bn`). Pas su ⇒ le brut d'avant.
  const netConnu = qB.valeur == null && Bn && manquent > 0 && Bn.netConnu != null ? Bn.netConnu : null;
  const versSaisiePrix = () => { DEMANDE_SAISIE_PRIX.ouvrir(); };
  const fait = (id, l, x, onClick) => ({ id, l, onClick, cents: x && x.valeur != null ? String(Math.round(x.valeur * 100)) : '',
    v: x && x.valeur != null ? somme(x.valeur) : '—', pasSu: !(x && x.valeur != null), auMoins: !!(x && x.valeur != null && x.partiel),
    sous: x && x.valeur == null ? (raisonCourte(x) || tr('v2.ar.pasSu')) : '' });
  const faits = [
    fait('dispo', tr('v2.ar.dispo'), v('dispo'), () => ouvrirRepliCompta('compta-porte-monnaie')),
    // (1er déc., un client sans commandes lues) « En attente » se calcule sur les ventes en cours : pas sues ⇒ « — ». Le
    // porte-monnaie LU chez Vinted (`pending_balance`, la ligne billing de chaque compte) dit pourtant ce qui attend : montré
    // sous SON nom (« En attente chez Vinted »), jamais comme l'argent à venir des ventes, et seulement s'il a été lu.
    (() => { const a = v('attente'), L = S.live; if (a && a.valeur == null && L && L.walletAttente != null && Number.isFinite(Number(L.walletAttente)))
      return { ...fait('attente', tr('v2.ar.attenteVinted'), { valeur: Number(L.walletAttente), partiel: false }, () => ouvrirRepliCompta('compta-porte-monnaie')), source: 'porte-monnaie' };
      // (13 déc., chiffres incohérents n° 15) L'argent des ventes en cours porte le nom de SON écran (« Argent à venir », celui
      // que Ma semaine lui donne aussi) : « En attente » seul nommait aussi le porte-monnaie Vinted sur Aujourd'hui.
      return fait('attente', tr('avenir.titre'), a, () => ouvrirArgentAVenir()); })(),
    netConnu != null
      ? { id: 'benefice', l: tr('cr.beneficeConnu'), v: somme(netConnu), cents: String(Math.round(netConnu * 100)), connu: true, nCout: Bn.nCout, n: Bn.n, onClick: () => ouvrirRepliCompta('compta-benefice'), sous: '' }
      : brut
      ? { id: 'benefice', l: tr('pano.brut'), notion: NOM_BENEFICE_BRUT, v: somme(brut.valeur), cents: String(Math.round(brut.valeur * 100)), brut: true, onClick: () => ouvrirRepliCompta('compta-benefice'), sous: '' }
      : { ...fait('benefice', tr('v2.ar.benefice'), { valeur: qB.valeur, partiel: qB.partiel, raison: qB.raison }, () => ouvrirRepliCompta('compta-benefice')), sous: qB.valeur == null ? (qB.note || tr('v2.ar.pasSu')) : '' },
    { id: 'couts', l: tr('v2.ar.couts'), v: Bn && Bn.n > 0 ? tr('v2.ar.coutsSur', { k: Bn.nCout, n: Bn.n }) : '—', pasSu: !(Bn && Bn.n > 0), cents: Bn && Bn.n > 0 ? `${Bn.nCout}/${Bn.n}` : '',
      onClick: manquent > 0 ? versSaisiePrix : () => ouvrirRepliCompta('compta-benefice'), sous: '' },
  ];
  // (28 nov., compta-finitions, point 1 — règle du 22 oct.) Rien n'a JAMAIS été noté en dépenses (et il n'a pas répondu
  // « pas de dépenses ») : le bénéfice affiché n'est qu'un net AVANT ses dépenses — la rangée le dit (`depensesEtat`, la même
  // règle que « Net avant tes dépenses »). Pas avant l'arrivée du nuage (pas su ≠ jamais noté). Le brut l'est par son nom.
  { const fb = faits.find((x) => x.id === 'benefice'); if (fb && !fb.brut && !fb.pasSu && Bn && Bn.depenses === 'jamais' && isCloudReady()) fb.avantDepenses = true; }
  // (21 nov., argent-vintex) `sur` : la population des prix (Bn.n) — la phrase « 13 prix d'achat à saisir sur 15 » vient
  // de la MÊME source que la couverture (n − nCout sur n), plus de second chiffre à côté.
  const geste = manquent > 0 ? { id: 'saisir-prix', n: manquent, sur: Bn.n, libelle: tr('v2.ar.saisirPrix', { n: manquent }), onClick: versSaisiePrix } : null;
  // (21 nov., argent-vintex) « Comptes · N › » : la même règle qu'ArgentNav (`compteEcarte`), posée en rangée sur Mois.
  const comptesV = (() => {
    const liste = Array.isArray(accounts) ? accounts.filter((a) => a && a.vinted_user_id != null) : null;
    // (8 déc., CI « rien ne bouge ») Tant que les comptes ne sont pas LUS, la rangée « Comptes » tient sa place (un squelette,
    // jamais « 0 ») : elle arrivait après la carte et poussait « Statistiques » de 52 px. Lus et aucun ⇒ pas de rangée.
    if (!liste || !liste.length) return comptesLus ? null : { dedans: null, texte: null, onClick: () => { if (onNav) onNav('vintedaccounts'); } };
    const hAcc = comptesHorsTotauxLus(load);
    const dedans = liste.filter((a) => !compteEcarte(String(a.vinted_user_id), hAcc, panelOff || {})).length;
    return { dedans, texte: dedans === liste.length ? String(dedans) : `${dedans}/${liste.length}`, onClick: () => { if (onNav) onNav('vintedaccounts'); } };
  })();
  // Les versements du mois : le livre des recettes (la lecture de « Registres »), du plus récent au plus ancien.
  // (29 déc., revue argent-resume n° 1, 2 et 6) `comparer` : la MÊME règle que la ligne publiée (SES déclarations comprises, `declCompare`) —
  // la liste derrière le carré « Reçu » vient d'elle (le mois au VERSEMENT `ts` comme `recu[ym]`, l'année au mois `ym` déclaré comme
  // `mois[].ca`) ; le livre des versements reste au versement (`decl`).
  const { calc, versements } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, comparer: true });
  // UNE SEULE SOURCE PAR PAGE (le contrôle de Registres) : un calcul frais, ENTIER et différent de la ligne publiée la fait refaire, et la
  // liste attend la ligne fraîche — jamais un carré à 1 245 € qui ouvre une liste de 1 200 €.
  const [ticPubR, setTicPubR] = React.useState(0);
  React.useEffect(() => { const f = () => setTicPubR((t) => t + 1); window.addEventListener('vrm:argent-perime-fini', f); return () => window.removeEventListener('vrm:argent-perime-fini', f); }, []);
  const [refaitR, setRefaitR] = React.useState(false);
  React.useEffect(() => {
    const L = S.ligneUrssaf, frais = calc.etat === 'lu' && calc.entier && !calc.attente && versements && calc.declCompare ? recuParMois(calc.declCompare.lignes, ymDeTs) : null;
    setRefaitR(!!frais && !!L && recuDiffere(frais, L.recu) && signalerArgentPerime());
  }, [calc, versements, S.ligneUrssaf, ticPubR]);
  const ventesVcER = useVentesVestiaire();
  const ym = ymCourant();
  const livre = React.useMemo(() => (calc.etat === 'lu' ? recettesDe({ calc, periode: ym, versements, lbcVentes, ebayCommandes, ventesVcER }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calc, ym, versements, ventesVcER]);
  const MAX = 30;
  const lignesV = livre ? [...livre.lignes].sort((a, b) => (b.ts || 0) - (a.ts || 0)) : [];
  const jour = (t) => (t == null ? '' : new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }));   // « 19 nov. » (21 nov. : court, la rangée ne se coupe plus)
  // Le prix d'achat et la marge d'une vente : le relevé de Ventes (`vrm_stats_ventes` : [4] vente, [5] achat), la
  // règle de « Ce qui rapporte » (marge = vente − achat), par l'identité de la ligne (celle de `recettesDe`). Pas su ⇒ rien.
  const achatDe = React.useMemo(() => {
    const m = new Map(); const rel = lireReleveVentes();
    for (const r of ((rel && rel.l) || [])) if (Array.isArray(r)) m.set(r[0] === 'Vinted' ? 'vinted:' + r[2] : String(r[2]), r);
    return m;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livre]);
  const coutDe = (id) => {
    const r = achatDe.get(String(id)); if (!r || r[5] == null || !Number.isFinite(Number(r[5]))) return { achat: null, marge: null };
    const a = Math.round(Number(r[5]) * 100), v = r[4] == null || !Number.isFinite(Number(r[4])) ? null : Math.round(Number(r[4]) * 100);
    return { achat: a / 100, marge: v == null ? null : (v - a) / 100 };
  };
  const vers = {
    etat: calc.etat === 'encours' || (calc.etat === 'lu' && versements === undefined) ? 'encours' : !livre ? 'passu' : 'lu', n: lignesV.length, reste: Math.max(0, lignesV.length - MAX),
    lignes: lignesV.slice(0, MAX).map((l) => ({ id: l.id, num: l.num, titre: l.titre, plateforme: l.plateforme, montant: l.montant, date: jour(l.ts), ...coutDe(l.id),
      onClick: () => { try { window.dispatchEvent(new CustomEvent('vrm:fiche-article', { detail: String(l.num) })); } catch (_) {} } })),
  };
  // (24 nov., visuel-argent) L'OBJECTIF DU MOIS : la règle de la carte des chiffres (`valeurObjectif` puis
  // `progressionObjectif`, src/objectifMois.js) — la même que Statistiques. Pas d'objectif ⇒ rien.
  const [objM] = useObjectifMois();
  const progO = objM ? progressionObjectif(objM, valeurObjectif(objM, S, REGLES_CARTE)) : null;
  const objectif = !objM ? { etat: 'aucun' } : !progO || progO.pct == null ? { etat: 'passu', type: objM.type, cible: objM.valeur }
    : { etat: 'lu', type: objM.type, cible: objM.valeur, valeur: progO.valeur, pct: progO.pct, partiel: !!progO.partiel, atteint: !!progO.atteint };
  // LES SEUILS DE L'ANNÉE : `jaugeSeuils` sur la ligne publiée (datée au VERSEMENT), le régime CHOISI seulement (micro) ;
  // un régime pas choisi ⇒ aucune jauge (jamais deviné, §5).
  const regime = useRegimeFiscal();
  const [activite] = useLigneSynchro('vrm_micro_options', lireActiviteMicro);
  const now = new Date();
  const jauge = React.useMemo(() => (S.ligneUrssaf ? jaugeSeuils({ ligne: S.ligneUrssaf, now, activite: activite || 'vente', debut: load('vrm_debut_activite', null) }) : null), [S.ligneUrssaf, activite]); // eslint-disable-line react-hooks/exhaustive-deps
  const seuils = regime === 'micro' && seuilsDe(now.getFullYear(), activite || 'vente')
    ? <JaugesSeuils J={jauge} annee={now.getFullYear()} montant={somme} etat={S.ligneUrssaf === undefined ? 'encours' : 'lu'}/> : null;
  // L'ARGENT À VENIR : la règle de la coque (`liveStats.aVenir`), une carte par étape ; toucher ouvre son écran.
  const aV = (liveStats || liveCoque) ? (liveStats || liveCoque).aVenir : null;
  // (1er déc., achats-suivi-complet) + « Argent à revenir » : les achats repartis chez le vendeur, remboursement pas encore lu
  // (publié par Achats, src/argentARevenir.js) ; toucher ouvre Achats. Rien à revenir ⇒ rien ; pas su ⇒ « — ».
  const aRevenir = usePubARevenir((AUTH.user && AUTH.user.id) || null);
  const avenir = <><AVenirCartes A={aV} montant={somme} onOuvrir={ouvrirArgentAVenir} Icon={Icon}/><ArgentARevenirTuile P={aRevenir} onOuvrir={onNav ? () => onNav('achats') : null}/></>;
  // (4 déc., F9 argent-visuel) « Combien j'ai vendu ? » : les six mois du VENDU (date de vente), la règle de l'objectif
  // (`valeurObjectifMois('ca')` = `valeurChiffre('vendu')` sur le mois plein, et SA couverture `couvert`) ; le mois en cours
  // EST le grand chiffre (la même valeur `qV`). Un mois passé à 0 € que l'historique lu ne couvre pas ⇒ « — », jamais 0.
  const vendu6 = (() => {
    const d = new Date(); const out = [];
    for (let k = 5; k >= 0; k--) {
      const de = new Date(d.getFullYear(), d.getMonth() - k, 1), a = new Date(d.getFullYear(), d.getMonth() - k + 1, 1);
      const ym = `${de.getFullYear()}-${String(de.getMonth() + 1).padStart(2, '0')}`;
      const R = k === 0 ? { valeur: qV ? qV.valeur : null, partiel: !!(qV && qV.partiel), couvert: true }
        : (valeurObjectifMois('ca', S, REGLES_CARTE, { de: de.getTime(), a: a.getTime(), ym }) || { valeur: null, partiel: false, couvert: false });
      const zero = k > 0 && R.valeur === 0 && !R.couvert;
      out.push({ cle: ym, long: de.toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }), v: R.valeur == null || zero ? null : R.valeur, partiel: !!R.partiel && R.valeur != null, courant: k === 0, couvert: k === 0 || !!R.couvert, aDater: 0 });
    }
    return out;
  })();
  // « Combien je déclare ? » : la prochaine déclaration, la réponse « À déclarer » de `questionsArgent` (`declarerDe`).
  const qD = Q.find((x) => x.id === 'declarer') || null;
  const declarer = qD ? { valeur: qD.valeur, partiel: !!qD.partiel, texte: qD.texte || null, note: qD.note || '', raison: qD.raison || '', periode: qD.periode || '', echeance: qD.echeance || null, mois: P && Array.isArray(P.mois) ? P.mois.slice() : [] } : null;
  // (9 déc., maquette v4 VALIDÉE 13-argent-annee.png) L'ANNÉE : les douze mois de l'année civile, chaque barre par la MÊME règle
  // (`barreDe` : le reçu daté au VERSEMENT, la couverture de l'historique) ; un mois à venir n'a pas de barre. Le total = la somme des
  // mois connus ; un mois pas su ou partiel ⇒ « ≥ » (§5, le total partiel le dit) ; rien de connu ⇒ « — » (jamais « au moins 0 »).
  // Le bénéfice et sa répartition : `valeurChiffre('benefice', p: 'annee')` (la règle de la case Bénéfice, sur l'année).
  const annee = (() => {
    const d = new Date(), y = d.getFullYear(), m = d.getMonth();
    const pad = (n) => String(n).padStart(2, '0');
    const moisA = [];
    for (let i = 0; i < 12; i++) moisA.push(i > m ? { cle: `${y}-${pad(i + 1)}`, v: null, futur: true } : barreDe(new Date(y, i, 1), m - i));
    const passes = moisA.filter((x) => !x.futur), connus = passes.filter((x) => x.v != null);
    const c = connus.reduce((t, x) => t + Math.round(Number(x.v) * 100), 0);
    // (27 déc., Julien : « UNE base par année ») Le total de l'année = `caAnnee` : les mois connus + les ventes finalisées sûres de l'année
    // dont le mois n'est pas lu (`sansMois`), la même base que le plafond micro, la TVA, DAC7 et les cotisations.
    const CA = caAnneeLigne(S.ligneUrssaf, y);
    // « Au moins » : le même verdict que Déclarer et les seuils (`caAnnee.partiel`) ; un mois sans vente n'est pas un manque.
    const partiel = CA && CA.ca > 0 ? CA.partiel : connus.length < passes.length || connus.some((x) => x.partiel);
    const recu = CA && CA.ca > 0 ? CA.ca : !connus.length || (partiel && !(c > 0)) ? null : c / 100;
    // (9 déc., coordinateur) La comparaison AU MÊME POINT de l'année d'avant (src/comparaisonMemePoint.js, mode « annee ») : le reçu
    // du 1er janvier au jour J contre l'année d'avant du 1er janvier au même jour. Le reçu entre deux instants : les MOIS ENTIERS
    // par `recu[ym]` (la ligne publiée), le mois coupé par `recuJours` — et seulement si les jours publiés remontent jusqu'au début
    // de ce mois (sinon « pas su » : une somme de jours absents ne vaut pas 0). Ventes à dater, couverture, zéro ⇒ la ligne se tait.
    const AD = S.ligneUrssaf && S.ligneUrssaf.aDater && typeof S.ligneUrssaf.aDater === 'object' ? S.ligneUrssaf.aDater : null;
    const ymDe = (t) => { const x = new Date(t); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`; };
    const aDaterEntre = (de, fin) => {
      if (!AD || !(Number(AD.n) > 0)) return 0;
      if (AD.parMois && typeof AD.parMois === 'object') { let n = 0; for (const [ymK, k] of Object.entries(AD.parMois)) if (ymK >= ymDe(de) && ymK <= ymDe(fin - 1)) n += Number(k) || 0; return n; }
      return Number(AD.de) < fin && Number(AD.a) >= de ? Number(AD.n) : 0;
    };
    const jourCle = (t) => { const x = new Date(t); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
    const recuEntre = (de, a) => {
      const L = S.ligneUrssaf; if (!L) return { valeur: null };
      const D = new Date(de), F = new Date(a);
      let t = 0, partiel = false;
      for (let k = D.getMonth(); k < F.getMonth(); k++) { const R = recuPublieEntre(L, { ym: `${D.getFullYear()}-${pad(k + 1)}`, complet: true }); if (R.valeur == null) return { valeur: null }; partiel = partiel || !!R.partiel; t += Math.round(R.valeur * 100); }
      const debutCoupe = new Date(F.getFullYear(), F.getMonth(), 1).getTime();
      const jours = L.recuJours && typeof L.recuJours === 'object' && !Array.isArray(L.recuJours) ? Object.keys(L.recuJours) : [];
      if (!jours.some((k) => k <= jourCle(debutCoupe))) return { valeur: null };
      const R = recuPublieEntre(L, { de: debutCoupe, a }); if (R.valeur == null) return { valeur: null };
      return { valeur: (t + Math.round(R.valeur * 100)) / 100, partiel: partiel || !!R.partiel };
    };
    const C = comparaisonMemePoint({ mode: 'annee', cur: { valeur: recu, partiel }, recuEntre, aDaterEntre,
      couvert: (de) => !!(S.vendu && Array.isArray(S.vendu.lignes) && S.vendu.lignes.some((l) => Number(l.ts) < de)) });
    const date = new Date(C.prev.a).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
    const vs = C.pct == null ? { texte: '', raison: C.raison }
      : { texte: nombreLoc(C.pct / 100, { style: 'percent', signDisplay: 'exceptZero' }), suite: tr('v4.ar.vsAnnee', { annee: String(C.anneePrev), date }), bon: C.pct > 0, pct: C.pct, raison: '' };
    const vbA = sansCompteSur(valeurChiffre('benefice', { id: 'benefice', p: 'annee' }, S, sel, REGLES_CARTE), S);
    const BA = vbA && vbA.B ? vbA.B : null;
    // (10 déc., argent-benefice) Des prix d'achat manquent sur l'année : la MÊME règle que Mois — le bénéfice des ventes connues
    // (`netConnu`), et la ligne est la porte de la saisie en série (« N prix manquants », la même source `BA`).
    const manqueA = BA && BA.n > BA.nCout ? BA.n - BA.nCout : 0;
    return { annee: y, mois: moisA, recu, sansMois: CA && CA.aDaterSur ? CA.aDaterSur : null, partiel, vs, lu: S.ligneUrssaf !== undefined,
      benefice: vbA && vbA.valeur != null ? vbA.valeur : null,
      beneficeConnu: vbA && vbA.valeur == null && manqueA > 0 && BA.netConnu != null ? BA.netConnu : null,
      prix: manqueA > 0 ? { n: manqueA, sur: BA.n, onClick: versSaisiePrix } : null,
      // (10 déc., revue) « avant tes dépenses » à l'Année comme au Mois (la même condition : aucune dépense jamais notée).
      avantDepenses: !!(BA && BA.depenses === 'jamais' && isCloudReady()),
      // (10 déc., décision de Julien : plus de « ≥ ») Le reçu partiel de l'année dit POURQUOI dessous : ventes à dater, mois pas lus.
      couverture: partiel ? [moisA.reduce((t, x) => t + (Number(x.aDater) || 0), 0), passes.length - connus.length]
        .map((n, i) => (n > 0 ? tr(i ? 'v4ns.moisPasLus' : 'v4ns.aDater', { n }) : '')).filter(Boolean).join(' · ') : '',
      repartition: BA ? { ca: BA.ca, cout: BA.cout, frais: BA.frais, n: BA.n, nCout: BA.nCout, fraisInconnus: BA.fraisInconnus || 0, parSite: BA.parSite || [], parCompte: BA.parCompte || null, parEur: BA.parEur !== false, saisirPrix: versSaisiePrix } : null,
      B: BA, etatB: vbA ? vbA.etat : undefined };
  })();
  // ── (10 déc. après-midi — Julien : « des graphiques dans Argent, hyper simples à comprendre, vraiment hyper minimalistes ») LA VUE
  // v4 D'ARGENT : le bénéfice en tête (sa marge, son manque nommé), « Reçu », le graphique de ce qui est vendu, par site, ce qui
  // sort, à venir, annulées. AUCUNE règle neuve : `beneficePeriode` (Bn du mois en cours, `beneficeDuMoisPub` d'un mois choisi),
  // `herosBenefice` (src/argentGraphes.js : la notion des rangées d'hier), `barreDe` (le reçu daté au VERSEMENT), la publication
  // `vrm_benefice_jours` rangée en barres (`serieJours`, `serieMois`) — le total écrit = `B.ca` = la somme des barres, au centime.
  const [pubG, pubPret] = useLigneSynchro('vrm_benefice_jours', lireBeneficeJours);
  // (14 déc., argent-recu-encaissement — Julien : « c'est à chaque fois qu'une vente est finalisée en décembre, pas que la vente est
  // faite ») Le graphique « Ventes finalisées en {mois} » range chaque vente au jour où l'argent est VERSÉ (`versees`, la même
  // publication), comme le bénéfice du héros (`beneficeDuMoisPub`/`beneficeDe` : `joursAuVersement`) et le « Reçu » : avant, il la
  // rangeait au jour de la VENTE (décembre : 1 vente, 40 € « finalisés en décembre » pour 18 ventes versées). Publication sans
  // `versees` ⇒ le geste « Ouvre Ventes une fois », jamais la date de vente à la place.
  const pubV = joursAuVersement(pubG);
  const [comptaG] = useLigneSynchro('vrm_compta', lireComptaSynchro);
  const ymNow = ymCourant();
  const [ymSel, setYmSel] = React.useState(ymNow);
  // (28 déc., Julien : « fais un côté Vinted, un côté eBay, un côté les deux ») Le côté choisi, retenu sur CET appareil (un choix d'affichage).
  const [coteArg, setCoteArg] = React.useState(() => coteValide(lireLocal(CLE_COTE, 'tous')));
  // (28 déc., v18-defauts — banc argent-graphiques C5b) Un autre côté choisi : la COPIE de l'écran (src/CopieEcran.jsx), prise sur l'ancien,
  // rouvrirait sur lui 1 à 3 s (« Les deux », puis le saut). Elle est périmée (src/EtatLecture.jsx, même signal) : la prochaine ouverture part
  // du squelette et s'ouvre directement sur le côté retenu ; la visite suivante reprend une copie juste.
  const choisirCote = (c) => { const x = coteValide(c); if (x !== coteArg) { try { window.dispatchEvent(new CustomEvent('vrm:copie-perimee', { detail: 'compta' })); } catch (_) {} } setCoteArg(x); ecrireLocal(CLE_COTE, x); };
  const vues = (() => {
    const auj = jourVente(Date.now());
    const d0 = new Date(), yNow = d0.getFullYear();
    const nomMois = (ym, avecAn) => { const [y, m] = ym.split('-').map(Number); const t = new Date(y, m - 1, 1).toLocaleDateString(localeCourante(), avecAn ? { month: 'long', year: 'numeric' } : { month: 'long' }); return t; };
    const maj = (t) => (t ? t.charAt(0).toLocaleUpperCase(localeCourante()) + t.slice(1) : t);
    const eurL = (x, s = '−') => (x == null || !Number.isFinite(Number(x)) ? null : (Math.round(Math.abs(Number(x)) * 100) ? s : '') + somme(Math.abs(Number(x))));   // §4.12 : jamais « −0 € »
    const ligneCouv = (l, couv, onClick = null) => (!couv || l.valeur == null ? l : { ...l, valeur: <span className="n-v4a-benef">{l.valeur}<small data-arg-couverture={couv}>{couv}</small></span>, onClick: onClick || l.onClick || null,
      attrs: { ...(l.attrs || {}), 'data-arg-couverture': couv, 'data-arg-benef-lignes': '2', ...(onClick ? { 'data-v2-porte': 'prix' } : {}), 'aria-label': `${l.libelle} : ${typeof l.valeur === 'string' ? l.valeur : ''} · ${couv}` } });
    // Ce qui sort d'une période : achats, frais, dépenses, URSSAF (la même `B` que le bénéfice ; rien de recalculé).
    const sorties = (B) => {
      if (!B) return { lignes: [] };
      const L = [];
      const sansPrix = B.n > 0 && !(B.nCout > 0);
      L.push(ligneCouv({ cle: 'achats', libelle: tr('v4.r.achats'), valeur: sansPrix ? null : eurL(B.cout), attrs: { 'data-arg-sortie': 'achats' } }, B.n > 0 && B.nCout > 0 && B.nCout < B.n ? tr('v4ns.prixConnus', { k: B.nCout, n: B.n }) : '', B.n > B.nCout ? versSaisiePrix : null));
      L.push(ligneCouv({ cle: 'frais', libelle: tr('v4.r.frais'), valeur: eurL(B.frais), attrs: { 'data-arg-sortie': 'frais' } }, B.fraisInconnus > 0 ? tr('v4ns.fraisPasLus', { n: B.fraisInconnus }) : ''));
      const jamais = B.depenses === 'jamais' && isCloudReady();
      L.push(ligneCouv({ cle: 'depenses', libelle: tr('v4g.depenses'), valeur: jamais ? '—' : eurL(B.charges), onClick: () => ouvrirRepliCompta('compta-charges'), attrs: { 'data-arg-sortie': 'depenses', ...(jamais ? { 'data-v2-avant-depenses': '' } : {}) } }, jamais ? tr('v4g.avantDep') : ''));
      if (!B.sansCotis) L.push({ cle: 'urssaf', libelle: tr('v4g.urssaf'), valeur: eurL(B.cotis), attrs: { 'data-arg-sortie': 'urssaf' } });
      return { lignes: L };
    };
    // (17 déc., vestiaire-passu) Rien de finalisé lu (`n` 0) ET le reçu de la période pas su (`null`) ⇒ le total des finalisées est pas su.
    const passuFinal = (B, recu) => !!B && Number(B.n) === 0 && recu === null;
    // (21 déc.) Publication du bénéfice pas encore posée (aucun compte en cause) : « Pas encore calculé » est la porte de Ma journée,
    // l'écran qui la publie (§11) — jamais un montage caché de Ventes (il écrit les clés des numéros).
    const herosDe = (B, etat) => (etat === 'encours' ? undefined : { ...herosBenefice(B), avantDepenses: !!B && B.depenses === 'jamais' && isCloudReady(), onPrix: versSaisiePrix, pasLus: nPasLus, pasLusNoms, onCalculer: onNav ? () => onNav('journee') : null });
    // À venir (pas lié à la période) : l'argent en attente des ventes en cours, et ce qui doit revenir des achats.
    const fA = faits.find((f) => f.id === 'attente');
    const aVenirL = [];
    if (fA) aVenirL.push({ cle: 'attente', libelle: fA.l, valeur: fA.pasSu ? null : fA.v, onClick: fA.onClick || null, attrs: { 'data-arg-avenir': 'attente', 'data-v2-argent-valeur': fA.cents } });
    if (aRevenir && aRevenir.n > 0) aVenirL.push(ligneCouv({ cle: 'revenir', libelle: tr('v4g.aRevenir'), valeur: aRevenir.eurC == null ? null : somme(aRevenir.eurC / 100), onClick: onNav ? () => onNav('achats') : null,
      attrs: { 'data-arg-avenir': 'revenir', 'data-rv-eur': aRevenir.eurC == null ? '' : String(aRevenir.eurC) } }, aRevenir.pasSu && aRevenir.eurC != null ? tr('v4ns.partiel') : ''));
    // MOIS (le mois choisi ; le mois en cours par défaut).
    const courant = ymSel === ymNow;
    const [ys, ms] = ymSel.split('-').map(Number);
    const BS = courant ? Bn : beneficeDuMoisPub({ pub: pubG, compta: comptaG, ligneUrssaf: S.ligneUrssaf, regime }, ymSel);
    const etatS = (nPasLus > 0 || !patienceArg) && (courant ? vb && vb.etat === 'encours' : !pubG) ? 'passu' : courant ? (vb ? vb.etat : undefined) : (pubG ? 'lu' : 'encours');
    const bS = courant ? null : barreDe(new Date(ys, ms - 1, 1), (yNow - ys) * 12 + d0.getMonth() - (ms - 1));
    // (17 déc., etats-erreur — règle des trois états, §5) La publication absente mais EN PRÉPARATION (`qR.raison` 'encours')
    // n'est pas lue : la ligne « Reçu » garde sa brique, comme « Vendu » — « — » seulement quand la lecture a échoué (pas su).
    // (1er janv. 2027) … mais un compte PAS LU ne publiera rien : ne pas attendre ; et jamais plus de 2 s de barre vide.
    const sansAttendre = nPasLus > 0 || !patienceArg;
    const recuLu = qR.valeur != null || sansAttendre || (S.ligneUrssaf !== undefined && qR.raison !== 'encours');
    const recuM = courant ? { valeur: recuLu ? qR.valeur : undefined, partiel: !!qR.partiel, couverture: qR.valeur != null && qR.partiel ? (qR.note || tr('v4ns.partiel')) : '', vs: vsMois }
      : { valeur: recuLu ? bS.v : undefined, partiel: !!bS.partiel, couverture: bS.v != null && bS.partiel ? (bS.aDater > 0 ? tr('v4ns.aDater', { n: bS.aDater }) : tr('v4ns.partiel')) : '', vs: null };
    const options = [];
    for (let k = 0; ; k++) { const de = new Date(yNow, d0.getMonth() - k, 1); const ym = `${de.getFullYear()}-${String(de.getMonth() + 1).padStart(2, '0')}`; if (ym < `${yNow - 1}-01`) break; options.push({ cle: ym, libelle: maj(nomMois(ym, true)) }); }
    const pM = nomMois(ymSel, ys !== yNow);
    const RS = BS ? { ca: BS.ca, cout: BS.cout, frais: BS.frais, n: BS.n, nCout: BS.nCout, fraisInconnus: BS.fraisInconnus || 0, parSite: BS.parSite || [], parCompte: BS.parCompte || null, parEur: BS.parEur !== false, saisirPrix: versSaisiePrix } : null;
    // (13 déc., chiffres incohérents n° 16) LE VENDU DU MOIS EN COURS : la tuile « Ce mois » d'Aujourd'hui ouvre Argent, son chiffre
    // doit s'y retrouver. La MÊME source (`questionsArgent` sur `valeurChiffre('vendu')`, date de vente, `ventesFaites`), le nombre
    // de ventes (`valeurChiffre('ventes')`) et combien sont finalisées (le graphique) : un jour à 0 finalisée n'est plus muet.
    const venduM = (() => {
      if (!courant || !qV) return null;
      const nV = (() => { const x = v('ventes'); return x && x.valeur != null && !x.partiel ? Number(x.valeur) : null; })();
      // (27 déc., audit « chiffres ») Finalisées PARMI les ventes vendues ce mois-ci (`jours`, au jour de la VENTE). Avant : les ventes
      // finalisées ce mois-ci, souvent vendues le mois d'avant — « 38 pas encore finalisées » pour 52.
      const nFin = finaliseesDuMoisVendu(pubG, ymSel);
      const enCoursN = nV != null && nFin != null && nV > nFin ? nV - nFin : 0;
      return { libelle: tr('v4g.venduMois', { p: pM }), valeur: qV.valeur == null ? (S.vendu === undefined ? undefined : null) : qV.valeur, partiel: !!qV.partiel,
        couverture: qV.valeur != null && qV.partiel ? (qV.note || tr('v4ns.partiel')) : enCoursN > 0 ? tr('v4g.pasFinalisees', { n: enCoursN }) : '', n: nV, enCours: enCoursN, vs: vsVendu('mois', vVendu) };
    })();
    const mois = { mode: 'mois', cle: ymSel, periode: pM,
      choix: { valeur: ymSel, libelle: maj(nomMois(ymSel, true)), options, onChoisir: (k) => setYmSel(k) },
      heros: herosDe(BS, etatS), vendu: venduM,
      recu: { ...recuM, libelle: tr('v4.recu', { mois: pM }) },
      // (17 déc., vestiaire-passu) Aucune vente finalisée LUE et le reçu du mois « pas su » (un montant versé illisible, une lecture
      // ratée) : le total n'est pas 0, il n'est pas su — « — », jamais « 0,00 € · 0 vente » (§5 : « rien lu » ne vaut pas « rien »).
      graphe: pubV ? (passuFinal(BS, recuM.valeur) ? { points: serieJours(pubV.jours, ymSel, auj), total: null, n: null, passu: true } : { points: serieJours(pubV.jours, ymSel, auj), total: BS ? BS.ca : null, n: BS ? BS.n : null }) : (pubG || pubPret) && etatS !== 'encours' ? { points: serieJours(null, ymSel, auj), total: null, n: null, pasPublie: true, pasLus: nPasLus, pasLusNoms } : undefined,   // jamais publié : « — » et le geste, jamais un squelette sans fin
      R: RS, sorties: sorties(BS), aVenir: aVenirL,
      annulees: sansVintedArg ? null : pubG ? (annuleesPeriode(pubG.annulees, [ymSel]) || { passu: true }) : undefined };
    // ANNÉE (l'année civile en cours) : les douze mois vendus, et la petite courbe du bénéfice de chaque mois (la notion du héros ;
    // un « brut » ou un « — » coupe la courbe, jamais un point inventé).
    const BA2 = annee.B;
    const courbe = Array.from({ length: 12 }, (_, i) => {
      const ym = `${yNow}-${String(i + 1).padStart(2, '0')}`; if (ym > ymNow) return null;
      const h = herosBenefice(beneficeDuMoisPub({ pub: pubG, compta: comptaG, ligneUrssaf: S.ligneUrssaf, regime }, ym));
      return h.valeur == null || h.notion === 'brut' ? null : Math.round(h.valeur * 100);
    });
    // (17 déc., argent-fiche-achats) « Vendu en 2026 » à l'Année comme « Vendu en décembre » au Mois : la MÊME règle (`valeurChiffre('vendu')`,
    // date de vente, `ventesFaites`) sur l'année civile ; partiel ⇒ ce qui manque, nommé dessous.
    const venduA = (() => {
      const x = sansCompteSur(valeurChiffre('vendu', { id: 'vendu', p: 'annee' }, S, sel, REGLES_CARTE), S);
      if (!x) return null;
      const nX = sansCompteSur(valeurChiffre('ventes', { id: 'ventes', p: 'annee' }, S, sel, REGLES_CARTE), S);
      return { libelle: tr('v4g.venduMois', { p: String(yNow) }), valeur: x.valeur == null ? (S.vendu === undefined ? undefined : null) : x.valeur, partiel: !!x.partiel,
        couverture: x.valeur != null && x.partiel ? (Array.isArray(x.manque) && x.manque.length ? manqueCourt(x.manque) : tr('v4ns.partiel')) : '', n: nX && nX.valeur != null && !nX.partiel ? Number(nX.valeur) : null, enCours: 0, vs: vsVendu('annee', x) };
    })();
    const an = { mode: 'annee', cle: String(yNow), periode: String(yNow),
      heros: herosDe(BA2, annee.etatB), vendu: venduA,
      recu: { libelle: tr('v4.recuAnnee', { annee: String(yNow) }), valeur: annee.lu || sansAttendre ? (annee.recu == null ? null : annee.recu) : undefined, partiel: !!annee.partiel, couverture: annee.recu != null && annee.partiel ? (annee.couverture || tr('v4ns.partiel')) : '', vs: annee.vs },
      graphe: pubV ? (passuFinal(BA2, annee.lu ? annee.recu : undefined) ? { points: serieMois(pubV.jours, yNow, auj), courbe, total: null, n: null, passu: true } : { points: serieMois(pubV.jours, yNow, auj), courbe, total: BA2 ? BA2.ca : null, n: BA2 ? BA2.n : null }) : (pubG || pubPret) && annee.etatB !== 'encours' ? { points: serieMois(null, yNow, auj), courbe: null, total: null, n: null, pasPublie: true, pasLus: nPasLus, pasLusNoms } : undefined,
      R: annee.repartition, sorties: sorties(BA2), aVenir: aVenirL,
      annulees: sansVintedArg ? null : pubG ? (annuleesPeriode(pubG.annulees, Array.from({ length: d0.getMonth() + 1 }, (_, i) => `${yNow}-${String(i + 1).padStart(2, '0')}`)) || { passu: true }) : undefined };
    // (26 déc., Julien : « j'avais fait 100 000 € sur Vinted et je ne les ai plus depuis le début ») LE TOTAL DEPUIS LE DÉBUT, à la vue, au
    // Mois comme à l'Année : la MÊME règle que « Vendu en … » (`valeurChiffre('vendu')`, date de VENTE), sans borne. Le reçu, lui, est daté
    // au versement : une vente sans date de versement n'y entre pas, et le total de sa vie de vendeur semblait perdu.
    const tout = (() => {
      const p = { de: 1, a: Date.now() + 86400000 };
      const x = sansCompteSur(valeurChiffre('vendu', { id: 'vendu', p }, S, sel, REGLES_CARTE), S), nX = sansCompteSur(valeurChiffre('ventes', { id: 'ventes', p }, S, sel, REGLES_CARTE), S);
      return x && x.valeur > 0 ? { valeur: x.valeur, partiel: !!x.partiel, n: nX && nX.valeur != null ? Number(nX.valeur) : null } : null;
    })();
    if (tout) { mois.tout = tout; an.tout = tout; }
    // (27 déc., Julien : « pas de phrase, dans des carrés ») LES QUATRE CARRÉS et leurs barres : les valeurs ci-dessus, et la liste
    // exacte de chacune (src/argent/quatre.js). Le porte-monnaie est un état d'aujourd'hui : le même au Mois et à l'Année.
    { const LP = S.live || null, pcP = LP && Array.isArray(LP.walletParCompte) ? LP.walletParCompte : null, titres = new Map([...achatDe].map(([k, r]) => [k, String(r[7] || '')])), titreDe = (id) => titres.get(String(id)) || '';
      const sousP = LP && LP.walletComptes === 0 && LP.walletSur ? tr('q4.ouvreVinted') : LP && LP.walletAt ? [LP.walletSur > LP.walletComptes ? tr('q4.comptesSur', { n: LP.walletComptes, m: LP.walletSur }) : heureLue(LP.walletAt)].join('') : LP && LP.walletDispo === null ? tr('q4.ouvreVinted') : '';
      const netP = LP && !(LP.walletSur > LP.walletComptes) ? apresCotisations(LP.walletParCompte, S.ligneUrssaf) : null;   // (31 déc.) à côté du montant de Vinted
      const porte = (cle, champ) => ({ cle, valeur: !LP ? undefined : LP[champ] == null ? null : LP[champ], auMoins: !!(LP && LP.walletSur > LP.walletComptes && LP[champ] != null), couverture: !!(LP && LP.walletSur > LP.walletComptes && LP.walletComptes > 0) /* « 2 comptes sur 3 » dit déjà la part lue : « au moins » devant la coupait à 390 px */, sous: LP && LP[champ] === null && LP.walletComptes > 0 && LP.walletSur > LP.walletComptes ? tr('v4.pm.autres') : cle === 'attente' && netP ? [tr('cot.apres', { x: fmt(netP.c / 100) }), sousP].filter(Boolean).join(' · ') : sousP,   // (31 déc., v19-vrai) « — » dit le geste, le même que sur Aujourd'hui
        // (29 déc., banc argent-mois) Le carré dit le PORTE-MONNAIE lu chez Vinted : son identité est `data-v2-argent-porte`, jamais
        // `data-v2-argent-fait="attente"`, qui nomme l'argent à venir des VENTES (`valeurChiffre('attente')`, l'écran « Argent à venir »).
        // Deux notions sous un même nom : le premier venu était lu pour l'autre (« 0,00 € » au lieu des 318,73 € à venir).
        attrs: { 'data-v2-argent-porte': cle, 'data-v2-argent-source': 'porte-monnaie', 'data-v2-argent-valeur': LP && LP[champ] != null ? String(Math.round(LP[champ] * 100)) : '' },
        liste: pcP ? () => pcP.filter((x) => x[cle] != null).map((x) => ({ id: x.uid, ts: x.at || null, compte: x.login || x.uid, c: Math.round(Number(x[cle]) * 100) })).sort((a, b) => b.c - a.c) : null });
      const VL = S.vendu && Array.isArray(S.vendu.lignes) ? S.vendu.lignes : null, decl = calc.etat === 'lu' && !calc.attente && !refaitR ? calc.declCompare : null, prouve = S.ligneUrssaf && S.ligneUrssaf.aDater ? S.ligneUrssaf.aDater.prouve || null : null;
      // (29 déc., revue argent-resume n° 1 et 2) Les lignes du reçu : en lecture (`undefined`) tant que les sites, les dates de versement ou la
      // ligne fraîche ne sont pas là ; les dates de versement Vinted pas lues (`null`) ⇒ le reçu Vinted est PAS SU, jamais « 0,00 € ».
      const recuLecture = calc.etat === 'encours' || (calc.etat === 'lu' && !decl), versLus = !!versements && typeof versements === 'object';
      const poser = (V, de, a) => {
        const venduT = VL ? listeVendu(VL, { de, a }, titreDe) : null, recuT = decl ? listeRecu(decl, V.cle, { prouve, vues: (versements && versements.__vrmVues) || null, titreDe }) : null;
        // (28 déc.) LE CÔTÉ : les MÊMES lignes, gardées par plateforme ; « Les deux » = toutes (rien de recompté). Un côté ne s'offre que si
        // Vinted ET eBay ont des ventes lues (`choixCotes`) ; sinon « Les deux », comme avant.
        const LSr = liveStats || liveCoque, ch0 = choixCotes(sitesDe(VL ? VL.map((l) => ({ site: l.plateforme })) : null, recuT), VL && VL.length ? LSr && LSr.sitesRelies : null);
        // (28 déc., v18-defauts) Rechargé sur le côté RETENU (eBay, Vinted) : tant que les sites sont EN LECTURE (`venduEnAttente`, la coque
        // n'a pas encore tout lu), l'écran tient CE côté, ses chiffres en attente — jamais « Les deux » 0,4 à 1,8 s puis le saut. Lu sans les
        // deux côtés (eBay pas su, plus de vente eBay) ⇒ « Les deux », comme avant ; rien n'est inventé (« rien lu » ne vaut pas « rien »).
        const coteAttend = !ch0 && coteArg !== 'tous' && (S.vendu === undefined || !!(S.vendu && S.vendu.enAttente));
        const ch = ch0 || (coteAttend ? { autres: false } : null), cote = ch ? coteArg : 'tous';
        // (31 déc.) eBay pas pu être lu ⇒ son côté est « — » ; lu et vide ⇒ 0 € (jamais les ventes des autres sites).
        const ebayKO = cote === 'ebay' && !!(S.vendu && (S.vendu.manque || []).includes('eBay')) && !(duCote(venduT, cote) || []).length;
        const vendu = ebayKO ? null : duCote(venduT, cote), recu = ebayKO || (recuT && !versLus && cote !== 'ebay') ? null : duCote(recuT, cote), unCote = cote !== 'tous';   // en attente (`coteAttend`) : ni montant, ni liste, ni barres (ci-dessous)
        const vV = coteAttend ? undefined : unCote ? (vendu ? sommeC(vendu) / 100 : S.vendu === undefined ? undefined : null) : V.vendu ? V.vendu.valeur : vendu ? sommeC(vendu) / 100 : S.vendu === undefined ? undefined : null;
        const vR = coteAttend ? undefined : unCote ? (recu ? sommeC(recu) / 100 : (recuLecture && !sansAttendre) || V.recu.valeur === undefined ? undefined : null) : V.recu.valeur;
        // Pas sur eBay : le porte-monnaie est celui de Vinted (dit, jamais un 0).
        const pasEbay = (cle) => ({ cle, valeur: null, auMoins: false, sous: tr('cote.pasEbay'), attrs: { 'data-q4-hors-cote': 'ebay' }, liste: null });
        // « au moins » d'un côté : celui de l'ensemble (prudent : une partie pas lue peut être de ce côté), jamais retiré.
        // (28 déc.) L'ÉCART sur les carrés Vendu et Reçu : la RÈGLE d'Argent déjà là (`comparaisonMemePoint`, « +12 % vs nov. au 28 » ;
        // période en cours seulement, au même jour J). « Les deux » : l'écart déjà calculé (V.vendu.vs, V.recu.vs) ; un côté : la même
        // règle sur les MÊMES lignes de ce côté (comptes compris). Une vente à dater, une couverture partielle, l'historique qui ne
        // couvre pas la période d'avant, une période d'avant à 0 ⇒ pas de pourcentage, dit « pas de comparaison ».
        const modeC = V.mode === 'mois' ? 'mois' : 'annee', enCoursC = modeC === 'mois' ? V.cle === ymNow : String(V.cle) === String(yNow);
        const tousV = duCote(VL ? listeVendu(VL, { de: 0, a: Infinity }) : null, cote);
        const entre = (L, de, a) => (Array.isArray(L) ? { valeur: L.reduce((t, l) => t + (l.ts >= de && l.ts < a ? l.c : 0), 0) / 100, partiel: false } : { valeur: null });
        const adN = S.ligneUrssaf && S.ligneUrssaf.aDater && typeof S.ligneUrssaf.aDater === 'object' ? Number(S.ligneUrssaf.aDater.n) || 0 : null;
        const recuAvant = (de) => { if (!decl || (!versLus && cote !== 'ebay')) return null; const d = new Date(de), k = modeC === 'mois' ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : String(d.getFullYear()); return duCote(listeRecu(decl, k, { prouve, vues: (versements && versements.__vrmVues) || null }), cote); };
        const pctDe = (C) => (C && C.pct != null ? { texte: nombreLoc(C.pct / 100, { style: 'percent', signDisplay: 'exceptZero' }), pct: C.pct, bon: C.pct > 0, raison: '',
          suite: modeC === 'annee' ? tr('v4.ar.vsAnnee', { annee: String(C.anneePrev), date: new Date(C.prev.a).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) }) : tr('v4.ar.vsMois', { mois: new Date(C.prev.de).toLocaleDateString(localeCourante(), { month: 'short' }), j: C.jour }) } : { texte: '', raison: (C && C.raison) || 'pasSu' });
        const ecartV = !enCoursC ? null : !unCote ? (V.vendu ? V.vendu.vs || { texte: '', raison: 'pasSu' } : null)
          : pctDe(comparaisonVendu({ mode: modeC, cur: vV == null ? null : { valeur: vV, partiel: !!(V.vendu && V.vendu.partiel) }, lire: (de, a) => entre(tousV, de, a), lignes: tousV }));
        const ecartR = !enCoursC ? null : !unCote ? (V.recu.vs || { texte: '', raison: 'pasSu' })
          : pctDe(comparaisonMemePoint({ mode: modeC, cur: vR == null ? null : { valeur: vR, partiel: !!V.recu.partiel },
            recuEntre: (de, a) => { const L = recuAvant(de); return L && !L.some((l) => l.sansDate || l.ts == null) ? entre(L, de, a + 1) : { valeur: null }; },   // (29 déc., revue argent n° 31) une ligne sans date ⇒ pas de comparaison (jamais une population plus petite)
            aDaterEntre: () => (adN == null ? null : adN || (recu && recu.some((l) => l.sansDate) ? 1 : 0)), couvert: (de) => !!tousV && tousV.some((l) => l.ts < de) }));
        // (28 déc., bancs v18) « — · 36 ventes » : le nombre de ventes sous un montant « pas su » ne vient pas de la même source que lui
        // (§5 « la phrase qui explique un chiffre vient de la même source que lui ») ; il ne s'écrit que sous un montant lu.
        // (29 déc., revue argent n° 30) Les petites courbes AVANT les carrés qui les demandent (`mini`) : avant, `V.jours` était posé après.
        if (coteAttend) V.jours = null;
        else if (V.mode === 'mois') V.jours = parJour(vendu, recu, V.cle, Date.now(), S.vendu && S.vendu.luAt);
        else V.jours = parMois(vendu, recu, yNow);   // (28 déc.) le reçu au mois du VERSEMENT, les mois à venir en trou (src/argent/quatre.js)
        // (29 déc., revue argent n° 19) Un MOIS PASSÉ n'a pas `V.vendu` : la couverture de SA période (`venduEntre`, la règle de la carte),
        // jamais « complet » faute de l'avoir lue (un compte pas lu ⇒ « au moins », comme le mois en cours et l'année).
        const partielV = V.vendu ? !!V.vendu.partiel : (() => { const x = venduEntre(de, a); return !!(x && x.partiel); })();
        const pubR = !unCote && V.mode === 'mois' && S.ligneUrssaf && Array.isArray(S.ligneUrssaf.mois) ? S.ligneUrssaf.mois.find((m) => m && m.ym === V.cle) : null;
        const nR = nombreSousMontant(recu, vR, pubR && Math.round(Number(pubR.ca) * 100) === Math.round(Number(vR) * 100) ? pubR.n : null), nV = nombreSousMontant(vendu, vV);
        // (1er janv. 2027) « — » d'une période pas relue depuis son début : sa raison, la même que sur Aujourd'hui (src/periodeLue.js).
        const pasRelu = S.vendu && zeroPasSu({ valeur: 0, luAt: S.vendu.luAt, de }) ? tr('cc.raison.pasRelu') : '';
        // « Aucune vente », « 0,00 € d'achats », « 0 annulée » : pas su non plus tant que les ventes sont en lecture, ou pas relues depuis.
        if (pasRelu || S.vendu === undefined) {
          if (V.heros && V.heros.valeur == null && (!V.heros.raison || V.heros.raison === 'rien')) V.heros = pasRelu ? { ...V.heros, raison: 'pasRelu' } : undefined;
          if (vV == null && V.sorties && Array.isArray(V.sorties.lignes)) V.sorties = { ...V.sorties, lignes: V.sorties.lignes.map((l) => (['achats', 'frais', 'urssaf'].includes(l.cle) ? { ...l, valeur: null } : l)) };
          if (V.annulees && !V.annulees.passu && !(Number(V.annulees.n) > 0)) V.annulees = { passu: true };
        }
        const platE = cote === 'ebay' && Array.isArray(V.jours) && !V.jours.some((x) => x.v || x.r);   // (31 déc.) eBay sans vente : pas de trait plat
        // « — » du reçu dit pourquoi : les comptes pas lus (nommés sous les carrés, avec le geste), sinon la lecture encore en route.
        const raisonR = nPasLus ? manqueCourt(pasLusNoms) : qR.raison === 'encours' || S.ligneUrssaf === undefined ? tr('cg.r.enCours') : tr('cg.r.aVenirPasLu');
        V.pasLus = vR == null && cote !== 'ebay' ? pasLusNoms : [];
        V.quatre = [
          { cle: 'vendu', valeur: vV, auMoins: partielV, sous: nV != null ? tr('q4.nVentes', { n: nV }) : vV === null ? pasRelu : '', liste: vendu && !coteAttend ? () => vendu : null, ecart: ecartV, mini: V.jours && !platE ? 'v' : '' },
          { cle: 'recu', valeur: vR, auMoins: !!V.recu.partiel, sous: nR != null ? tr('q4.nVentes', { n: nR }) : vR === null ? pasRelu || raisonR : '', liste: recu && !coteAttend ? () => recu : null, ecart: ecartR, mini: V.jours && !platE ? 'r' : '' },
          ...(cote === 'ebay' ? [pasEbay('attente'), pasEbay('dispo')] : [porte('attente', 'walletAttente'), porte('dispo', 'walletDispo')])];
        V.cote = ch ? { valeur: cote, autres: ch.autres, onChoisir: choisirCote, attente: coteAttend, benefice: coteAttend ? undefined : unCote ? beneficeDuCote(V.R, cote, { aucune: !!vendu && !vendu.length && !!recu && !recu.length }) : null } : null;
        V.joursAttente = !V.jours && (S.vendu === undefined || coteAttend);   // (28 déc., v18-visuel2) en lecture : la place des points est tenue (ArgentV4 `BarresAttente`)
      };
      poser(mois, new Date(ys, ms - 1, 1).getTime(), new Date(ys, ms, 1).getTime());
      poser(an, new Date(yNow, 0, 1).getTime(), new Date(yNow + 1, 0, 1).getTime()); }
    // (26 déc.) LES GRAPHIQUES : les lignes VENDU telles quelles (`ventesFaites`, la source de `valeurChiffre('vendu')`) ; `undefined` en
    // lecture · `null` pas su. Partiel ⇒ dit sur le graphique, comme sur la rangée.
    const LG = liveStats || liveCoque, gx = { V: S.vendu === undefined ? undefined : S.vendu && Array.isArray(S.vendu.lignes) ? S.vendu.lignes : null, partiel: !!(tout && tout.partiel), owner: (AUTH.user && AUTH.user.id) || '', onPrix: versSaisiePrix, onAchats: onNav ? () => onNav('achats') : null, aVenir: LG ? LG.aVenir : undefined, manqueV: (LG && LG.venduManque) || [], nonCompteesV: (LG && LG.venduNonComptees) || [] };
    mois.gx = gx; an.gx = gx;
    return { mois, annee: an };
  })();
  const coteSeul = !!(vues && vues.mois && vues.mois.cote && vues.mois.cote.valeur !== 'tous');
  return <ArgentMoisV2Vue vsMois={vsMois} vsVendu={qV ? vsVendu('mois', vVendu) : null} echeanceJour={<EcheanceJour declarer={declarer} montant={somme} Icon={Icon} onNav={onNav}/>} aRegler={aRegler} sansCompte={sansCompte} vues={vues} couvertureRecu={qR.partiel ? (qR.note || '') : ''} annee={annee} poster={{ valeur: qR.valeur, partiel: qR.partiel }} vendu6={vendu6}
    reglageObjectif={coteSeul ? null /* (31 déc.) l'objectif est celui de TOUS les sites : jamais sous le côté d'un seul */ : <div className="vrm-objectif-argent" data-objectif-argent=""><ObjectifDuMois liveStats={liveStats} dejaDit={objectif.etat === 'lu' && objectif.type === 'ca' && !!qV && qV.valeur != null}/></div>} declarer={declarer} depenses={depenses}
    allerDeclarer={() => { if (onNav) onNav('argent_declarer'); }} allerStats={() => { if (onNav) onNav('stats'); }} allerFactures={() => { if (onNav) onNav('invoices'); }} phrase={phrase} moisLong={moisLong} barres={barres} faits={faits} geste={geste} versements={vers} montant={somme} note={qR.note || ''} comptes={comptesV} onPasSu={() => { if (onNav) onNav('ventes'); }}
    objectif={coteSeul ? { etat: 'aucun' } : objectif} seuils={seuils} avenir={avenir}
    recap={{ donnees: (periode) => donneesRecapArgent(periode, S, comptesRecapNommes(accounts, panelOff)) }}
    aVenirA={aV} aRevenirP={aRevenir} ouvrirAVenir={ouvrirArgentAVenir} ouvrirARevenir={onNav ? () => onNav('achats') : null} Icon={Icon}
    allerGains={() => { const part = document.querySelector('[data-argent-vue="resume"]'); if (part) part.removeAttribute('data-arg-q-v3'); ouvrirRepliCompta('compta-groupe-gains'); }}
    // (9 déc., v4) Ventes · Achats · Frais du mois : le cumul du bénéfice (`resumeBenefice`, déjà calculé pour la case Bénéfice).
    repartition={Bn ? { ca: Bn.ca, cout: Bn.cout, frais: Bn.frais, n: Bn.n, nCout: Bn.nCout, fraisInconnus: Bn.fraisInconnus || 0, parSite: Bn.parSite || [], parCompte: Bn.parCompte || null, parEur: Bn.parEur !== false, saisirPrix: versSaisiePrix } : null}
    vendu={qV ? { valeur: qV.valeur, partiel: qV.partiel, note: qV.note, onClick: () => { if (onNav) onNav('stats'); } } : null}/>;
}
// (15 nov., extension 5.390) Julien : « Enlève les 1741 ventes à dater, cela n'a aucun sens.
// Le but est que l'extension récupère ces infos, pas que ça soit à nous de le faire. »
// La carte « ce qui est daté / pourquoi / le geste » (lot DJ7) est RETIRÉE : plus aucun
// « Ouvrir Vinted », « Dater à la main », « Les dater ». Il reste UNE ligne discrète
// (`LigneDatesVersement`), et le total dit sa couverture (« au moins », §5).
// ⚠️⚠️ (9 déc., maquette v4 VALIDÉE 14-argent-declarer.png) DÉCLARER AU TÉLÉPHONE : « À déclarer pour novembre », le montant (le CA de la
// période, `usePrevisionUrssaf` — daté au VERSEMENT, « ≥ » s'il est partiel), « cotisations … · 12,4 % » (la même ligne, `tauxUrssaf()`),
// LE bouton blanc « J'ai déclaré novembre » (le geste d'hier, `demanderDeclaration` sur le premier mois pas noté ; désactivé à sa place
// quand rien n'est à noter), « Ventes à dater » et « Plafond micro » (`jaugeSeuils`, régime micro seulement), puis les mois DÉJÀ notés
// de l'année (le registre `vrm_urssaf_declare`, écrit sur SON clic seulement). Tout le détail d'hier (copier, ouvrir l'URSSAF, mois
// bouclé, révision, statut, exports, DAC7, comptable…) : la feuille « Déclaration », ouverte par les rangées et par le « ⋯ ».
// (24 déc., compta-restes — Julien : « mets-le bien si la personne est là ») L'ACRE DANS « DÉCLARER » : SA réponse (`vrm_micro_options`)
// et SA date de début (`vrm_debut_activite`), lues comme le profil URSSAF ; dite ⇒ une ligne (fin datée, finie, ou « date à dire »).
function useLigneAcre() {
  const [opts] = useLigneSynchro('vrm_micro_options', lireOptionsMicro);
  const [debut] = useLigneSynchro(CLE_DEBUT, () => load(CLE_DEBUT, null));
  return ligneAcre({ options: opts, debut, jour: new Date() });
}
const dateAcre = (iso) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch (_) { return iso; } };
const texteAcre = (A) => (!A ? '' : A.etat === 'passu' ? tr('compta.acreLigneSansDebut') : A.etat === 'encours' ? tr('compta.acreLigneJusqua', { date: dateAcre(A.fin) }) : tr('compta.acreLigneFinie', { date: dateAcre(A.fin) }));
// ⚠️⚠️ (17 déc., lot urssaf-accompagne — Julien : « un accompagnement pour la déclaration URSSAF, beau, clair, précis ; des
// données un peu partout, mal isolé ») ARGENT → DÉCLARER = UN GUIDE EN CINQ ÉTAPES, au téléphone ET à l'ordinateur
// (src/natif/ecrans/DeclarerGuide.jsx, chargé à la demande). Il remplace la maquette 14 (`DeclarerV4`), la carte « Déclarer
// {période} » (`PrevisionUrssafCarte`) et la carte « Prochaine échéance / mois en cours » (`CarteUrssafMois`), qui disaient
// les mêmes nombres à trois endroits. AUCUNE RÈGLE NEUVE (§5, §11) — tout vient du propriétaire unique :
//   · période, montant, partiel, échéance : `usePrevisionUrssaf` (`previsionUrssaf` sur la ligne publiée `vinted_urssaf_mois`,
//     datée au VERSEMENT, comptes choisis seulement ; un mois déjà noté n'est pas recompté) ;
//   · par site : `sitesDeclarer` (la même ligne) ; ce qui manque : `ligne.aDater`, `ligne.nonComptees` (`groupesNonComptees`),
//     `ligne.sources` (site pas lu), `estimeSurMois` (à côté, jamais dans le montant) ;
//   · cotisations : `P.apayer` (`aPayerUrssaf` au taux réglé, `tauxUrssaf()`, 12,4 % par défaut) ; statut jamais deviné ;
//   · « J'ai déclaré » : `demanderDeclaration` (SON clic ; le relevé du mois dans Ventes enregistre `vrm_urssaf_declare` avec
//     l'identité des ventes — le même formulaire, pas une copie) ; la confirmation et l'historique LISENT le registre.
// Jamais « encaissé », jamais « ≥ » : un total partiel dit sa couverture dessous, le manque nommé à l'étape 2.
const DeclarerGuideMorceau = lazySur(() => import('../natif/ecrans/DeclarerGuide.jsx'), { raison: 'fond' });   // jamais React.lazy nu (audit-ouverture)
const LIEN_URSSAF = 'https://www.autoentrepreneur.urssaf.fr';
// Les comptes Vinted dont les ventes n'ont pas pu être lues, par leur nom (un compte exclu, masqué ou hors totaux n'y est pas).
function useComptesPasLus(accounts, panelOff) {
  const { ko } = useVentesCoque();
  return (Array.isArray(ko) ? ko : []).filter((u) => !compteEcarte(u, comptesHorsTotauxLus(load), panelOff || {})).map((u) => { const a = (accounts || []).find((x) => String(x && x.vinted_user_id) === String(u)); return a ? a.login || String(u) : String(u); });
}
function GuideDeclarerCompta({ onNav, ouvrirDetail, ouvrirStatut, montant, retour = null, accounts = null, panelOff = null }) {
  const { P, ligne, regLu, regPret } = usePrevisionUrssaf();
  const regime = useRegimeFiscal();
  const pf = useProfilFiscal();
  const [activite] = useLigneSynchro('vrm_micro_options', lireActiviteMicro);
  const act = (pf && pf.activite === 'services') || activite === 'services' ? 'services' : 'vente';
  const J = React.useMemo(() => (ligne ? jaugeSeuils({ ligne, now: new Date(), activite: act, debut: load('vrm_debut_activite', null) }) : null), [ligne, act]);
  const loc = localeCourante();
  const maj = (t) => (t ? t.charAt(0).toLocaleUpperCase(loc) + t.slice(1) : t);
  const nomMois = (ym, an = false) => { try { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(loc, an ? { month: 'long', year: 'numeric' } : { month: 'long' }); } catch (_) { return String(ym || ''); } };
  const jourLong = (d) => { try { return new Date(d).toLocaleDateString(loc, { day: 'numeric', month: 'long' }); } catch (_) { return ''; } };
  const isoJour = (d) => { try { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; } catch (_) { return ''; } };
  const mois = Array.isArray(P.mois) ? P.mois : [];
  const trimestre = mois.length > 1;
  const periodeTitre = !mois.length ? '' : trimestre
    ? tr('dg.trimestre', { q: String(Math.floor((Number(mois[0].slice(5, 7)) - 1) / 3) + 1), annee: mois[0].slice(0, 4), de: nomMois(mois[0]), a: nomMois(mois[mois.length - 1]) })
    : maj(nomMois(mois[0], true));
  const periodeCourt = !mois.length ? '' : trimestre ? tr('dg.trimestreCourt', { q: String(Math.floor((Number(mois[0].slice(5, 7)) - 1) / 3) + 1) }) : nomMois(mois[0]);
  const mesure = P.etat === 'lu' || P.etat === 'passu';
  const ouverte = mesure && !P.enCours;
  const aNoter = ouverte && regPret ? mois.filter((ym) => !moisDeclare(regLu, ym)) : [];
  // (31 déc., cotisations 2027) L'ÉCRAN « COTISATIONS » (src/declare/EcranCotisations.jsx) : les périodes de `suiviUrssaf` (la même règle que
  // le suivi), celle de la prévision d'abord. `choix` : la période touchée ; `pas` : le pas-à-pas ouvert par « Déclarer ».
  const PC = usePrecompte(), [choix, setChoix] = React.useState(null), [pas, setPas] = React.useState(false);
  const suiviC = React.useMemo(() => (regPret && ligne && P.rythme ? suiviUrssaf({ freq: P.rythme, declare: regLu, ligne, precompte: precomptePour({ ligne, ...PC.ctx }) }) : null), [regPret, regLu, ligne, P.rythme, PC.ctx]);
  const allerVentes = () => onNav && onNav('ventes');
  // (1er janv. 2027) LES COMPTES DONT LES VENTES NE SONT PAS LUES. Ventes ne publie rien tant qu'il en manque un (jamais un montant partiel
  // présenté comme complet) : l'écran disait alors « VRM calcule, ça arrive ici » sans fin. Le compte est NOMMÉ, avec son geste ; et quand un
  // ancien montant reste affiché, il dit que ce compte n'y est pas à jour. Un compte exclu (masqué, hors totaux) ne bloque rien.
  const pasLusD = useComptesPasLus(accounts, panelOff);
  // (26 déc., Julien : « applique exactement ça » devant la Comptabilité de l'extension) L'ANNÉE REÇUE mois par mois (la ligne publiée, datée
  // au versement), CE QU'IL TE RESTE (la règle du bénéfice, `beneficePeriode`) et LES SEUILS (`jaugeSeuils`). Aucune règle ici.
  const [pubB] = useLigneSynchro('vrm_benefice_jours', lireBeneficeJours);
  const [comptaB] = useLigneSynchro('vrm_compta', lireComptaSynchro);
  const recuAn = (an) => { const ymC = ymCourant(), AD = ligne && ligne.aDater && ligne.aDater.parMois ? ligne.aDater.parMois : {}; return Array.from({ length: 12 }, (_, i) => { const ym = `${an}-${String(i + 1).padStart(2, '0')}`, futur = ym > ymC, R = futur || !ligne ? { valeur: null } : recuPublieEntre(ligne, { ym, complet: true });
    return { ym, c: R.valeur == null ? null : Math.round(R.valeur * 100), futur, courant: ym === ymC, partiel: !!R.partiel || Number(AD[ym]) > 0, lecture: Number(AD[ym]) > 0 ? Number(AD[ym]) : 0, declare: !!(regPret && moisDeclare(regLu, ym)) }; }); };
  // (28 déc., Julien : « Achats 4 200 €, j'ai dépensé bien plus ») Ce qu'il a PAYÉ en achats cette année : la publication des achats
  // (`vrm_achats_stats`, la règle de « Dépensé » : tous ses comptes et sites, un lot une fois, annulés écartés), du 1er janvier à maintenant.
  const owner = (AUTH.user && AUTH.user.id) || '';
  const [pubAchats, setPubAchats] = React.useState(() => lirePubStatsAchats(owner));
  React.useEffect(() => { const lire = () => setPubAchats(lirePubStatsAchats(owner)); lire(); window.addEventListener(EVT_STATS_ACHATS, lire); window.addEventListener('storage', lire);
    return () => { window.removeEventListener(EVT_STATS_ACHATS, lire); window.removeEventListener('storage', lire); }; }, [owner]);
  const achatsAn = React.useMemo(() => { if (!pubAchats) return null; const d = new Date(new Date().getFullYear(), 0, 1).getTime(); return achatsFenetre(pubAchats, d, Date.now() + 60000); }, [pubAchats]);
  const yG = new Date().getFullYear(), BAn = React.useMemo(() => (pubB && comptaB !== undefined ? beneficeAnneePub({ pub: pubB, compta: comptaB, ligneUrssaf: ligne, regime }) : null), [pubB, comptaB, ligne, regime]);
  const tableau = { an: yG, annees: { [yG]: recuAn(yG), [yG - 1]: recuAn(yG - 1) }, partiel: !!(J && J.partiel), totaux: { [yG]: caAnneeLigne(ligne, yG), [yG - 1]: caAnneeLigne(ligne, yG - 1) },
    // (27 déc.) UNE base : l'année de `caAnnee` (la même qu'aux seuils), les cotisations sur elle, le reste par la règle de l'extension (src/argent/reste.js).
    achatsAn, reste: (() => { const A = caAnneeLigne(ligne, yG), k = regime === 'micro' ? cotisationsAnnee({ ligne, annee: yG, taux: tauxUrssaf, payer: aPayerUrssaf }) : null; return cascadeDe(BAn, A ? { ca: A.ca, n: A.n, cotis: k ? k.total : null } : null); })(), onPrix: () => DEMANDE_SAISIE_PRIX.ouvrir(),
    seuils: regime === 'micro' && J ? { an: J.annee, ca: J.ca, partiel: J.partiel, plafond: { pct: J.plafond.pct, max: J.plafond.seuil != null ? J.plafond.seuil : J.plafond.annuel, prorata: !!J.plafond.prorata }, tva: { pct: J.tva.pct, max: J.seuils.tvaBase } } : null };   // (29 déc., revue) plafond : le seuil du pourcentage (au prorata), nommé
  const plafond = regime === 'micro' && J && J.plafond && J.plafond.pct != null ? Math.round(J.plafond.pct) : null;
  // Les rangées « Aussi » : le statut et le taux, le plafond micro, puis le reste (documents, suivi, DAC7) — la feuille au
  // téléphone, le détail sous le guide à l'ordinateur. Rien n'est perdu : tout ce qui n'est pas l'une des cinq étapes est là.
  // (24 déc., compta-restes — Julien : « mets-le bien si la personne est là ») L'ACRE dans Déclarer : SA réponse et SA date de
  // début, une rangée (fin datée, finie, ou « date à dire ») — seulement au régime micro et si l'ACRE est dite.
  const acre = useLigneAcre();
  const plus = [
    { cle: 'statut', titre: tr('dg.plus.statut'), valeur: regime ? libelleRegime(regime) : null, onClick: ouvrirStatut },
    regime === 'micro' && acre ? { cle: 'acre', titre: texteAcre(acre), onClick: ouvrirStatut, attrs: { 'data-dg-acre': acre.etat, 'data-urssaf-ligne': 'acre', 'data-acre-declarer': acre.etat, 'data-acre-fin': acre.fin || '' } } : null,
    plafond != null ? { cle: 'plafond', titre: tr('dg.plus.plafond'), valeur: nombreLoc(plafond) + ' %', onClick: ouvrirDetail, attrs: { 'data-arg-v4-plafond': String(plafond) } } : null,
    { cle: 'detail', titre: tr('dg.plus.detail'), onClick: ouvrirDetail, attrs: { 'data-dg-detail': '' } },
  ];
  let D;
  if (P.etat === 'encours' || regime === undefined) D = { etat: 'lecture' };
  // Statut à choisir : la rangée « Mon statut » redirait le bouton de la question ⇒ retirée.
  else if (P.etat === 'statut') D = { etat: 'statut', plus: plus.filter((x) => x && x.cle !== 'statut'), question: { titre: tr('dg.statut.titre'), phrase: tr('dg.statut.phrase'), pourquoi: tr('dg.statut.pq'), geste: { libelle: tr('dg.statut.geste'), onClick: ouvrirStatut } } };
  else if (P.etat === 'horsMicro') D = { etat: 'horsMicro', plus: plus.filter((x) => x && x.cle !== 'statut'), question: { titre: tr('dg.hors.titre'), phrase: tr('dg.hors.phrase'), geste: { libelle: tr('dg.hors.geste'), onClick: ouvrirStatut } } };
  else if (P.etat === 'rythme') D = { etat: 'rythme', plus, question: { titre: tr('dg.rythme.titre'), phrase: tr('dg.rythme.phrase'), pourquoi: tr('dg.rythme.pq'),
    choix: [{ cle: 'mensuel', libelle: tr('dg.rythme.mois'), onClick: () => save('vinted_urssaf_freq', 'mensuel') }, { cle: 'trimestriel', libelle: tr('dg.rythme.trimestre'), onClick: () => save('vinted_urssaf_freq', 'trimestriel') }] } };
  else if (P.etat === 'passu' && !ligne && pasLusD.length) D = { etat: 'comptes', plus, question: { titre: tr('dg.comptes.titre', { n: pasLusD.length, comptes: pasLusD.join(', ') }), phrase: tr('dg.comptes.phrase', { n: pasLusD.length }), geste: { libelle: tr('dg.g.ouvrirVinted'), href: 'https://www.vinted.fr' } } };
  else if (P.etat === 'passu' && !ligne) D = { etat: 'ventes', plus, question: { titre: tr('dg.ventes.titre'), phrase: tr('dg.ventes.phrase'), geste: { libelle: tr('dg.ventes.geste'), onClick: allerVentes } } };
  else if (P.etat === 'aucune') D = { etat: 'aucune', plus, question: { titre: tr('dg.aucune.titre'), phrase: tr('dg.aucune.phrase') } };
  else {
    // (1er janv. 2027) Rien de sûr à déclarer ET des ventes « à vérifier » (type du compte pas lu) : « — », jamais « 0,00 € » — la règle de
    // l'écran Cotisations (`EcranCotisations`, « ouvert »). Les ventes à vérifier restent dites dessous, avec leur montant.
    const resteInconnu = P.etat === 'lu' && P.ca === 0 && !!P.precompte && P.precompte.aVerifierC > 0;
    const ca = P.etat === 'lu' && !resteInconnu ? P.ca : null;
    // (29 déc., revue argent-declarer) Chaque site mène à SES ventes : Leboncoin à Ventes · Leboncoin (plus ses annonces), Vinted à Ventes ·
    // Vinted. Un site que VRM ne sait pas ouvrir (« Ailleurs », le nom libre d'un import) n'a AUCUN geste — jamais Ventes · Vinted par défaut.
    const CIBLE_SITE = { Vinted: 'cat_ventes', Leboncoin: 'leboncoin_ventes', eBay: 'ebay_ventes', Vestiaire: 'vestiaire_ventes' };
    const sitesOuvrir = (p) => onNav && CIBLE_SITE[p] && onNav(CIBLE_SITE[p]);
    const gesteSite = (p, libelle) => (CIBLE_SITE[p] ? { libelle, onClick: () => sitesOuvrir(p) } : null);
    // ── 2 · CE QUI MANQUE : chaque manque, sa raison, SON geste.
    const manque = [];
    const ad = ligne && ligne.aDater && Number(ligne.aDater.n) > 0 ? ligne.aDater : null;
    // (29 déc., revue) Le montant en grand retire les mois déjà notés « déclaré » (`previsionUrssaf`, `ligneSansMois`) : le détail par site,
    // le nombre « à vérifier » et l'estimation se lisent sur les MÊMES mois — sinon « Vinted 2 100 € » sous un total de 1 200 €.
    const moisMontant = mois.filter((ym) => !(Array.isArray(P.declares) ? P.declares : []).includes(ym));
    const est = mesure ? estimeSurMois(ligne, moisMontant) : null;
    if (ad) {
      const par = ad.par && typeof ad.par === 'object' ? Object.entries(ad.par).filter(([, v]) => v && Number(v.n) > 0) : [['Vinted', { n: ad.n }]];
      for (const [site, v] of par) {
        const n = Number(v.n) || 0;
        // (28 déc., Julien : « enlève les ventes sans date de versement ») Vinted : la date de réception EST la transaction « Commande
        // finalisée » de la vente, et l'extension va la lire seule (une requête à la fois, dans le budget de lecture). Plus de rangée ni de
        // geste : le montant dit seulement combien de ventes de la période sont en lecture (`enLectureV`, ci-dessous).
        if (site === 'Vinted') continue;
        // (29 déc., revue) Leboncoin : la saisie de date a été retirée le 15 nov. — « Dater » menait à une liste sans champ. La vraie voie
        // est dite (l'extension relève « Mes transactions »), sans bouton mort.
        const geste = site === 'Leboncoin' ? null : gesteSite(site, tr('dg.g.ouvrir'));
        const sous = site === 'Leboncoin' ? tr('dg.m.aDaterLbc', { n }) : tr('dg.m.aDaterSous', { n });
        manque.push({ cle: 'adater-' + site, titre: tr('dg.m.aDater', { n, site: NOM_SITE_DG[site] || site }), sous, geste,
          attrs: { 'data-dg-adater': String(n), 'data-dg-adater-site': site } });
      }
    }
    // (29 déc., revue) Seules les ventes non comptées des mois du montant (et celles sans date) : plus une vente eBay de mars 2025 sous
    // le montant de décembre 2026. Une ligne publiée avant (sans `mois`) : toutes, comme avant.
    const ncSrc = (() => { const N = ligne && ligne.nonComptees; if (!N) return null; const M = N.mois && typeof N.mois === 'object' ? N.mois : null; if (!M) return { par: N.par, parC: N.parC };
      const par = {}, parC = {}; for (const ym of Object.keys(M)) { if (!(ym === '' || moisMontant.includes(ym))) continue; const g = M[ym] || {};
        for (const [k, v] of Object.entries(g.par || {})) { par[k] = (par[k] || 0) + (Number(v) || 0); const c = g.parC ? g.parC[k] : null; parC[k] = parC[k] === null || c == null ? null : (parC[k] || 0) + c; } }
      return { par, parC }; })();
    const nc = ncSrc ? groupesNonComptees(ncSrc) : [];
    for (const g of nc) {
      const code = g.code === 'deux-prix-releve' ? 'deux-prix' : g.code === 'montant-pas-lu' ? 'montant-pas-sur' : g.code;
      const cle = ['devise', 'frais-ebay', 'deux-prix', 'pro-pas-lu', 'prix-pas-lu', 'montant-pas-sur', 'pas-datee'].includes(code) ? code : 'autre';
      const geste = cle === 'deux-prix' || cle === 'pro-pas-lu' ? { libelle: tr('dg.g.ouvrirVinted'), href: 'https://www.vinted.fr/balance' }
        : cle === 'prix-pas-lu' ? gesteSite(g.plateforme, tr('dg.g.ouvrirVentes'))   // (29 déc., revue) les ventes de SON site
        : cle === 'devise' || cle === 'montant-pas-sur' ? gesteSite(g.plateforme, tr('dg.g.voir')) : null;
      manque.push({ cle: 'nc-' + g.cle, titre: tr('dg.m.nc', { n: g.n, site: NOM_SITE_DG[g.plateforme] || g.plateforme }), sous: tr('dg.nc.' + cle, { n: g.n }), geste,
        attrs: { 'data-dg-nc': cle, 'data-dg-nc-n': String(g.n), 'data-dg-nc-site': g.plateforme } });
    }
    if (ligne && pasLusD.length) manque.push({ cle: 'comptes', titre: tr('dg.comptes.titre', { n: pasLusD.length, comptes: pasLusD.join(', ') }), sous: tr('dg.comptes.sous', { n: pasLusD.length }), geste: { libelle: tr('dg.g.ouvrirVinted'), href: 'https://www.vinted.fr' }, attrs: { 'data-dg-comptes-paslus': String(pasLusD.length) } });
    const src = ligne && ligne.sources && typeof ligne.sources === 'object' ? ligne.sources : {};
    for (const site of ['Leboncoin', 'eBay', 'Vestiaire']) if (src[site] === 'pasSu') manque.push({ cle: 'paslu-' + site, titre: tr('dg.m.pasLu', { site: NOM_SITE_DG[site] }), sous: tr('dg.m.pasLuSous'), geste: gesteSite(site, tr('dg.g.ouvrir')), attrs: { 'data-dg-paslu': site } });
    if (P.etat === 'passu' && ligne && !P.enCours && !manque.length) manque.push({ cle: 'ventes', titre: tr('dg.m.ventes'), sous: tr('dg.m.ventesSous'), geste: { libelle: tr('dg.g.ouvrirVentes'), onClick: allerVentes }, attrs: { 'data-dg-ventes': '' } });
    // Période en cours sans aucun mois publié : la règle dit « pas su » (jamais « au moins 0 € ») ; on le dit en clair.
    // (17 déc., revue du coordinateur) Jamais « au moins » (Julien : « fais pas le inférieur ou égal ») : sous le montant, le manque
    // NOMMÉ en une ligne — « 2 ventes pas encore dedans · voir 2 » —, compté sur les MÊMES rangées que l'étape 2, qui y mène.
    const nVentesManque = manque.reduce((a, m) => a + (m.attrs && m.attrs['data-dg-adater'] ? Number(m.attrs['data-dg-adater']) || 0 : m.attrs && m.attrs['data-dg-nc-n'] ? Number(m.attrs['data-dg-nc-n']) || 0 : 0), 0);
    const nSitesManque = manque.filter((m) => m.attrs && m.attrs['data-dg-paslu']).length;
    const quoiManque = [nVentesManque ? tr(nVentesManque === 1 ? 'dg.e1.uneVente' : 'dg.e1.nVentes', { n: nVentesManque }) : '',
      nSitesManque ? tr(nSitesManque === 1 ? 'dg.e1.unSite' : 'dg.e1.nSites', { n: nSitesManque }) : ''].filter(Boolean);
    // (27 déc., audit « chiffres ») Les ventes Pro au détail pas encore lu sont DANS le montant, au prix de la liste : leur nombre, dit à côté.
    const nVerif = ca == null ? 0 : (ligne && Array.isArray(ligne.mois) ? ligne.mois : []).reduce((t, m) => t + (m && moisMontant.includes(m.ym) ? Number(m.nVerif) || 0 : 0), 0);
    // (28 déc.) Les ventes Vinted de la période dont la date de réception est en lecture : leur nombre, à côté du montant (sans lien ni geste).
    // `estimeSurMois` (src/estimationVersement.js) : les ventes VINTED sans date de réception que l'estimation place dans ces mois — un compte, jamais ajouté au montant.
    // (29 déc.) L'estimation ne sait pas placer les ventes (`estimeSurMois` rend null : pas d'estimation publiée) : « pas su » ne vaut
    // pas « rien » (§5) — les ventes Vinted à dater restent NOMMÉES en lecture (toutes, comme avant le 28 déc.), jamais tues.
    const adVinted = ad ? (ad.par && typeof ad.par === 'object' ? Number(ad.par.Vinted && ad.par.Vinted.n) || 0 : Number(ad.n) || 0) : 0;
    const enLectureV = ad && est && Number(est.n) > 0 ? Number(est.n) : ad && !est && adVinted > 0 ? adVinted : 0;
    const couverture = ca != null && P.partiel ? (manque.length ? tr('dg.e1.couvManque', { quoi: quoiManque.length ? quoiManque.join(tr('dg.e1.et')) : tr('dg.e1.desVentes'), e: 2 }) : enLectureV ? ''
      // (29 déc., revue) Seules les ventes PRO « à vérifier » rendent le montant partiel : la ligne du précompte, juste dessous, nomme le geste.
      : P.precompte && P.precompte.aVerifierC > 0 && P.partielVentes === false ? '' : tr('v4ns.partiel'))
      : ca == null && !resteInconnu && P.enCours ? tr('dg.e1.pasEncore') : '';
    // ── 5 · le registre : la dernière déclaration notée (la confirmation calme) et celles de l'année.
    const decl = regPret && regLu && typeof regLu === 'object' ? Object.keys(regLu).filter((ym) => /^\d{4}-\d{2}$/.test(ym) && moisDeclare(regLu, ym)).sort().reverse() : [];
    const annee = String(new Date().getFullYear());
    const historique = decl.filter((ym) => ym.slice(0, 4) === annee || decl.indexOf(ym) < 3).slice(0, 12)
            // (29 déc., revue) Ce qui a été DÉCLARÉ : la règle du registre (`montantAComparer`, le reste après le précompte eBay), plus le CA brut.
      .map((ym) => { const e = regLu[ym] || {}; const c = e.ca != null && Number.isFinite(Number(e.ca)) ? montantAComparer(e) : null; return { ym, libelle: maj(nomMois(ym, true)), ca: c }; });
    const dernier = decl[0] || null;
    const atDernier = dernier ? Number(regLu[dernier].at) || null : null;
    // La confirmation : la période d'avant la période montrée, notée (au plus 62 jours, sinon c'est de l'historique).
    const confirme = dernier && !aNoter.includes(dernier) && atDernier && Date.now() - atDernier < 62 * 86400000
      ? { ym: dernier, texte: tr('dg.e5.fait', { mois: maj(nomMois(dernier)), date: jourLong(atDernier) }) } : null;
    // (29 déc., revue) Le taux de la PÉRIODE (`P.taux`, celui des cotisations `P.apayer`, ACRE datée) — plus celui d'aujourd'hui.
    const tauxTxt = String(P.taux != null && Number.isFinite(Number(P.taux)) ? P.taux : tauxUrssaf()).replace('.', ',');
    D = {
      etat: P.enCours ? 'encours' : 'pret', yms: mois, periodeTitre,
      quand: P.enCours ? tr('dg.quandEnCours', { de: jourLong(new Date(P.periodEnd).getTime() + 86400000), date: jourLong(P.dueDate) })
        : P.daysLeft == null ? '' : P.daysLeft <= 0 ? tr('dg.quandDernier', { date: jourLong(P.dueDate) }) : tr('dg.quand', { date: jourLong(P.dueDate), n: P.daysLeft }),
      joursRestants: P.daysLeft == null ? null : P.daysLeft, limiteTexte: P.dueDate ? jourLong(P.dueDate) : '', limiteIso: P.dueDate ? isoJour(P.dueDate) : '',
      ouvreLe: P.enCours && P.periodEnd ? jourLong(new Date(P.periodEnd).getTime() + 86400000) : '',
      caseNom: tr(act === 'services' ? 'dg.case.services' : 'dg.case.vente'),
      ca, partiel: !!P.partiel, estime: enLectureV ? { c: est ? Number(est.c) || 0 : 0, n: enLectureV } : null, couverture: [couverture, enLectureV ? tr('dg.e1.enLecture', { n: enLectureV, v: nombreLoc(enLectureV) }) + (est && est.c > 0 ? ' · ' + tr('cest.plusEstimes', { m: montant(est.c / 100) }) : '') : '', nVerif ? tr('nc.verif', { n: nVerif }) : ''].filter(Boolean).join(' · '), couvertureVers: ca != null && P.partiel && manque.length ? 'manque' : null,
      // (24 déc., report dans le train) Le précompte eBay (22 déc., `precomptePour`) : le montant ci-dessus est ce qui RESTE à déclarer ;
      // ce que la plateforme a déjà déclaré est dit À CÔTÉ, sous le montant (la rangée de l'ancienne carte « Déclarer {période} »).
      precompte: P.precompte && (ca != null || resteInconnu) ? { couvertC: P.precompte.couvertC, aVerifierC: P.precompte.aVerifierC } : null,
      // (31 déc.) Une réponse « ton site prélève-t-il ? » manque : le montant est un minimum, il ne se recopie pas.
      auMoins: !!(ca != null && P.precompte && P.precompte.aVerifierC > 0),
      copier: ca != null && !(P.precompte && P.precompte.aVerifierC > 0) ? { texte: montantARecopier(ca), faire: () => copierPresse(montantARecopier(ca)).then((ok) => { if (!ok) toast(tr('compta.copieImpossibleIci')); return ok; }) } : null,
      sites: P.etat === 'lu' ? (sitesDeclarer({ ligne, yms: moisMontant }) || []) : [],
      manque,
      cotis: P.etat === 'lu' && !resteInconnu ? P.apayer : null, taux: tauxTxt,
      regimeNom: tr('dg.regime', { statut: libelleRegime('micro'), activite: tr(act === 'services' ? 'dg.activite.services' : 'dg.activite.vente') }),
      lien: LIEN_URSSAF,
      // (29 déc., revue) « J'ai déclaré T4 » ouvrait octobre SEUL (le relevé ne connaît qu'un mois) : le trimestre entier part en SÉRIE
      // (`demanderSerieDeclaration`, chaque mois noté à la suite par le même formulaire) ; un mois seul reste nommé par son mois.
      declarer: aNoter.length ? (trimestre && aNoter.length === mois.length && aNoter.length > 1
        ? { ym: aNoter[0], serie: aNoter, libelle: tr('dg.e5.bouton', { mois: periodeCourt }), onClick: () => demanderSerieDeclaration(aNoter, onNav) }
        : { ym: aNoter[0], libelle: tr('dg.e5.bouton', { mois: nomMois(aNoter[0]) }), onClick: () => demanderDeclaration(aNoter[0], onNav) }) : null,
      confirme, historique,
      pqMontant: tr(P.enCours ? 'dg.e1.pqEnCours' : 'dg.e1.pq', { periode: periodeTitre }),
      // (29 déc., revue) Montant partiel : les cotisations portent la même couverture (le manque nommé sous elles) et leur « Pourquoi ? » le dit.
      pqCotis: ca != null && P.apayer != null ? tr(P.partiel ? 'dg.e3.pqPartiel' : 'dg.e3.pq', { ca: montant(ca), taux: tauxTxt, cotis: montant(P.apayer) }) : tr('dg.e3.pqSans', { taux: tauxTxt }),
      pqOu: tr(trimestre ? 'dg.e4.pqTrimestre' : 'dg.e4.pqMois'),
      plus,
    };
  }
  if (D.etat !== 'lecture' && !D.question) D.tableau = tableau;
  // Les périodes de l'écran « Cotisations » : le suivi, et celle de la prévision si le suivi la tait.
  const anC = String(new Date().getFullYear()), nomPer = (yms) => (yms.length > 1 ? `T${Math.floor((Number(yms[0].slice(5, 7)) - 1) / 3) + 1}` + (yms[0].slice(0, 4) === anC ? '' : ` ${yms[0].slice(0, 4)}`) : maj(yms[0].slice(0, 4) === anC ? nomMois(yms[0]) : new Date(Number(yms[0].slice(0, 4)), Number(yms[0].slice(5, 7)) - 1, 1).toLocaleDateString(loc, { month: 'short', year: 'numeric' })));
  let periodes = [], per = null, suivante = null;
  if (D.etat !== 'lecture' && !D.question && mois.length) {
    const cleP = mois.join(',');
    // (1er janv. 2027, eBay de A à Z) Une AUTRE période que celle proposée taisait ses ventes non comptées : « 580 € » net pour décembre, trois
    // ventes eBay à part. Le même compte que le montant (`montantPeriodeUrssaf`) : ses mois, et les ventes sans date. Déjà déclarée ⇒ rien.
    const ncMoisC = ligne && ligne.nonComptees && ligne.nonComptees.mois && typeof ligne.nonComptees.mois === 'object' ? ligne.nonComptees.mois : {};
    const manqueDe = (yms) => Object.keys(ncMoisC).filter((ym) => ym === '' || yms.includes(ym)).reduce((t, ym) => t + Object.values((ncMoisC[ym] && ncMoisC[ym].par) || {}).reduce((a, b) => a + (Number(b) || 0), 0), 0);
    const ditDe = (n) => (n > 0 ? tr('cot.manqueQuoi', { quoi: tr(n === 1 ? 'dg.e1.uneVente' : 'dg.e1.nVentes', { n }) }) : '');
    periodes = (suiviC ? suiviC.lignes : []).map((l) => ({ cle: l.yms.join(','), yms: l.yms, nom: nomPer(l.yms), etat: l.etat, ca: l.caCalc, apayer: l.aPayerCalc, avant: jourLong(l.dueDate), ouvreLe: jourLong(new Date(l.periodEnd).getTime() + 86400000),
      faitLe: l.at ? jourLong(l.at) : '', payeC: l.paye != null ? Math.round(l.paye * 100) : l.aPayerDecl != null ? Math.round(l.aPayerDecl * 100) : null, ecart: l.ecart, apayerEcart: l.aPayerEcart, declareC: l.caDecl != null ? Math.round(l.caDecl * 100) : null, partiel: !!l.partiel, manque: manqueDe(l.yms), ditManque: ditDe(manqueDe(l.yms)),
      declarer: () => demanderDeclaration(l.aNoter[0] || l.yms[0], onNav), corriger: () => demanderDeclaration(l.yms[0], onNav, { rapport: true }), detail: () => demanderDeclaration(l.aNoter[0] || l.yms[0], onNav, { rapport: true }) }));
    const nManqueC = (D.manque || []).reduce((t, m) => t + Number((m.attrs && (m.attrs['data-dg-adater'] || m.attrs['data-dg-nc-n'])) || 0), D.estime ? Number(D.estime.n) || 0 : 0);
    // (1er janv.) Un site pas lu n'est pas une vente : il comptait pour 1 (« 3 ventes pas encore dedans » pour 2 ventes et 1 site). Nommé à part.
    const nSitesC = (D.manque || []).filter((m) => m.attrs && m.attrs['data-dg-paslu']).length;
    const motsManqueC = [nManqueC ? tr(nManqueC === 1 ? 'dg.e1.uneVente' : 'dg.e1.nVentes', { n: nManqueC }) : '', nSitesC ? tr(nSitesC === 1 ? 'dg.e1.unSite' : 'dg.e1.nSites', { n: nSitesC }) : ''].filter(Boolean);
    const ditManqueC = (D.manque || []).length || nManqueC ? tr('cot.manqueQuoi', { quoi: motsManqueC.length ? motsManqueC.join(tr('dg.e1.et')) : tr('dg.e1.desVentes') }) : '';
    const ouvrirPas = () => { setPas(true); try { window.scrollTo(0, 0); } catch (_) {} };
    // La période de la prévision porte SES nombres, et « Déclarer » ouvre le pas-à-pas (copier, où, « J'ai déclaré »).
    const vueP = { cle: cleP, yms: mois, nom: nomPer(mois), etat: P.enCours ? 'en_cours' : P.daysLeft != null && P.daysLeft < 0 ? 'en_retard' : 'a_declarer', ca: D.ca, apayer: D.cotis, avant: P.dueDate ? jourLong(P.dueDate) : '', ouvreLe: D.ouvreLe, faitLe: '', payeC: null, ecart: null, partiel: !!D.partiel, manque: nManqueC, ditManque: ditManqueC, declarer: ouvrirPas, corriger: ouvrirPas, detail: ouvrirPas };
    const iP = periodes.findIndex((x) => x.cle === cleP);
    if (iP < 0) periodes = [vueP, ...periodes].sort((a, b) => (a.cle < b.cle ? 1 : -1)); else if (periodes[iP].etat !== 'declaree') periodes[iP] = vueP;
    // Rien de choisi : la déclaration à faire ; déjà notée (62 jours au plus) ⇒ elle, « Tout est en règle », et la suivante dessous.
    const faite = P.enCours && D.confirme ? periodes.find((x) => x.etat === 'declaree' && x.yms.includes(D.confirme.ym)) : null;
    per = periodes.find((x) => x.cle === choix) || faite || periodes.find((x) => x.cle === cleP) || null;
    suivante = per && per.etat === 'declaree' ? periodes.find((x) => x.cle === cleP && x.etat !== 'declaree' && x.cle > per.cle) || null : null;
    if (per && !pas) D.heros = <EcranCotisations p={per} suivante={suivante} onChoix={setChoix} ligne={ligne} PC={PC} accounts={accounts}/>;
  }
  const aideC = D.question || D.etat === 'lecture' ? null : [D.precompte || mois.some((ym) => ym >= '2027-01') ? tr('cot.aideRegle') : '', D.pqMontant, D.pqCotis];
  // La prévision publiée, telle quelle, sur la racine du guide (les bancs lisent ces nombres ; aucun n'est recalculé ici).
  if (D.etat !== 'lecture') D.racine = { 'data-prevision-carte': P.etat, 'data-prevision-label': P.label || '', 'data-prevision-ca': P.ca == null ? '' : String(P.ca),
    'data-prevision-apayer': P.apayer == null ? '' : String(P.apayer), 'data-prevision-adater': P.aDater || '', 'data-prevision-partiel': P.partiel ? '1' : '',
    'data-prevision-encours': P.enCours ? '1' : '', 'data-urssaf-parcours': '5' };
  return <>
    <TeteCotisations retour={pas ? () => setPas(false) : retour} periodes={pas ? [] : periodes} choix={per ? per.cle : null} onChoix={setChoix} aide={aideC}/>
    <React.Suspense fallback={<div className="n-dg n-dg-attente" data-dg="lecture" aria-busy="true"><span className="n-v4-os n-dg-os-bloc" aria-hidden="true"/></div>}>
      <DeclarerGuideMorceau D={D} montant={montant}/>
    </React.Suspense>
  </>;
}
const NOM_SITE_DG = { Vinted: 'Vinted', eBay: 'eBay', Leboncoin: 'Leboncoin', Vestiaire: 'Vestiaire Collective' };
// (24 déc., lot tresorerie-cas-24dec) Le pont vers src/TresorerieCas.jsx : la prévision URSSAF (la MÊME que la carte
// ci-dessous), les ventes de la coque et les sites lus (pour les ventes en main propre comptées une fois), et l'écriture
// « lire, fusionner, réécrire » de `vrm_compta` (une lecture ratée n'écrit rien). Un site encore en lecture ⇒ `sites` null.
function TresorerieCasBranche({ data, setData, liveStats, lbcVentes, lbcCoqueLu, ebayCommandes }) {
  const { P } = usePrevisionUrssaf();
  const { ventes } = useVentesCoque();
  const vestiaire = useVentesVestiaire();
  const sites = lbcCoqueLu === undefined || ebayCommandes === undefined || vestiaire === undefined ? null
    : { lbc: lbcCoqueLu === true ? ((lbcVentes && lbcVentes.ventes) || []) : [], ebay: Array.isArray(ebayCommandes) ? ebayCommandes : [], vestiaire: Array.isArray(vestiaire) ? vestiaire : [] };
  const ecrire = (changer) => ecrireCompta({ pret: isCloudReady, lire: lireComptaPourEcrire, ecrire: (v) => { save('vrm_compta', v); setData({ ...COMPTA_DEFAUT, ...v }); } }, changer);
  return <TresorerieCas compta={data} ecrire={ecrire} liveStats={liveStats} prevision={P} ventesVinted={Array.isArray(ventes) ? ventes : null} sites={sites} />;
}
// (17 déc., urssaf-accompagne) `PrevisionUrssafCarte` (« Déclarer {période} » en trois étapes, 6 nov. → 20 nov.) est remplacée par
// le guide en cinq étapes (`GuideDeclarerCompta` ci-dessus) : mêmes nombres, mêmes règles, une seule place.
// (6 nov.) « D'OÙ VIENT CE CHIFFRE ? » — un « ? » à côté d'un chiffre, qui déplie UNE
// phrase écrite par l'appelant à partir de la MÊME source que le chiffre (§5 : la
// phrase qui explique un chiffre vient de la même source que lui). 44 px au doigt
// (la zone de toucher déborde du rond dessiné).
function SourceChiffre({ id, children }) {
  const [ouvert, setOuvert] = React.useState(false);
  return <>
    <button type="button" className="vrm-source-q" data-source-chiffre={id} aria-expanded={ouvert} aria-label={tr('compta.vientChiffre')} onClick={(e) => { e.stopPropagation(); setOuvert((v) => !v); }}>?</button>
    {ouvert ? <span className="vrm-source-texte" role="note" data-source-texte={id}>{children}</span> : null}
  </>;
}
function ComptaFusion({ compta, onNav }) {
  const { pub, etat, B } = useBeneficeCalcul(compta, 'mois');
  if (etat === 'encours' || !pub) return null;
  const moisLong = new Date().toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' });
  const anneau = (() => {
    if (!B || B.netFinal == null || !(B.ca > 0) || B.nCout !== B.n) return null;
    const cotis = B.cotis || 0, achat = B.cout || 0, benef = B.netFinal;
    const frais = Math.round((B.ca - achat - cotis - benef) * 100) / 100;
    if (benef < 0 || frais < -0.01) return null;
    const pc = (v) => Math.round((v / B.ca) * 100);
    return { total: B.ca, pct: pc(benef), parts: [['benef', 'Bénéfice', benef, pc(benef)], ...(B.sansCotis ? [] : [['cotis', 'URSSAF', cotis, pc(cotis)]]), ['achat', "Prix d'achat", achat, pc(achat)], ['frais', 'Frais, dépenses', Math.max(0, frais), pc(Math.max(0, frais))]] };
  })();
  const R = 52, L = 2 * Math.PI * R;
  let cumul = 0;
  const mois6 = (() => {
    const d = new Date(); const out = [];
    for (let k = 5; k >= 0; k--) {
      const de = new Date(d.getFullYear(), d.getMonth() - k, 1), a = new Date(d.getFullYear(), d.getMonth() - k + 1, 1);
      const r = beneficeDesJours(pub.jours, de, a);
      out.push({ cle: `${de.getFullYear()}-${de.getMonth() + 1}`, l: de.toLocaleDateString(localeCourante(), { month: 'short' }), long: de.toLocaleDateString(localeCourante(), { month: 'long' }), v: r.nCout > 0 ? r.brut : (r.n === 0 ? 0 : null), n: r.n, nCout: r.nCout, courant: k === 0 });
    }
    return out;
  })();
  const max6 = Math.max(1, ...mois6.map((m) => (m.v != null && m.v > 0 ? m.v : 0)));
  return (
    <div className="vrm-fu-compta vrm-fu-ecran vrm-fu-compta-grille" data-fu-compta="">
      {/* (5 nov., chantier F, revue 2.26) Pas d'anneau à dessiner ⇒ pas de panneau : plus de carte
          blanche vide. La raison (prix d'achat à saisir) est déjà dite, avec son geste, sur la carte du dessus. */}
      {anneau ? <section className="vrm-fu-panneau" aria-label={tr('compta.passeArgentVendu')} data-fu-anneau={String(anneau.pct)}>
        {anneau ? (
          <div className="vrm-fu-anneau">
            <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`Il te reste ${anneau.pct}\u00a0% de ce que tu as vendu`}>
              <circle cx="66" cy="66" r={R} fill="none" stroke="var(--fu-piste)" strokeWidth="16"/>
              {anneau.parts.map(([cle, , v]) => { const part = anneau.total > 0 ? v / anneau.total : 0; const seg = <circle key={cle} className={'vrm-fu-arc is-' + cle} cx="66" cy="66" r={R} fill="none" strokeWidth="16" strokeDasharray={`${Math.max(0, part * L - 2)} ${L}`} strokeDashoffset={-cumul * L} transform="rotate(-90 66 66)"/>; cumul += part; return seg; })}
              <text x="66" y="68" textAnchor="middle" className="vrm-fu-anneau-centre">{anneau.pct}&nbsp;%</text>
              <text x="66" y="87" textAnchor="middle" className="vrm-fu-anneau-sous">te reste</text>
            </svg>
            <ul className="vrm-fu-legende">
              {anneau.parts.filter(([cle, , v]) => !(cle === 'frais' && !(v > 0))).map(([cle, lib, , p]) => <li key={cle} data-fu-part={cle} data-fu-pct={String(p)}><i className={'is-' + cle}/><span>{lib}</span><b>{p}&nbsp;%</b></li>)}
            </ul>
          </div>
        ) : null}
      </section> : null}
      {/* (5 nov., chantier F) Aucun mois au bénéfice brut connu : une ligne (la raison et le geste), plus six barres plates. */}
      {!mois6.some((m) => m.v != null && m.n > 0) ? (
        <section className="vrm-fu-panneau vrm-fu-mois6-vide" aria-label={tr('compta.beneficeBrutVentes')} data-fu-mois6={mois6.map((m) => (m.v == null ? '' : Math.round(m.v))).join(',')} data-fu-mois6-vide="">
          <div className="vrm-fu-panneau-tete"><h3>{tr('compta.6DerniersMois')}</h3><span data-benef-notion="brut">{tr('pano.brut').toLocaleLowerCase(localeCourante())}</span></div>
          <p className="vrm-fu-note">{mois6.some((m) => m.n > 0) ? <>{tr('compta.encorePrixAchat')} <Bouton variante="discret" data-fu-mois6-porte="" onClick={() => { DEMANDE_SAISIE_PRIX.ouvrir(); }}>{tr('compta.saisir')}</Bouton></> : tr('compta.aucuneVenteFinalisee')}</p>
        </section>
      ) : (
      <section className="vrm-fu-panneau" aria-label={tr('compta.beneficeBrutVentes')} data-fu-mois6={mois6.map((m) => (m.v == null ? '' : Math.round(m.v))).join(',')}>
        <div className="vrm-fu-panneau-tete"><h3>{tr('compta.6DerniersMois')}</h3>{/* (3 nov.) Ces barres sont le BRUT (ventes − prix d'achat) : elles portent son nom (src/beneficeNoms.js), jamais « bénéfice » seul. */}<span data-benef-notion="brut">{tr('pano.brut').toLocaleLowerCase(localeCourante())}</span></div>
        <div className="vrm-fu-barres">
          {mois6.map((m) => (
            <div key={m.cle} className="vrm-fu-barre" data-courant={m.courant ? '' : undefined} data-vide={m.v == null ? '' : undefined}
              title={m.v == null ? tr('compta.aucunPrixAchat', { n: String(m.n), long: String(m.long) }) : `${m.long} : ${fmt(m.v)}${m.nCout < m.n ? ` · ${m.nCout} vente${m.nCout > 1 ? 's' : ''} sur ${m.n} au prix d'achat connu` : ''}`}>
              <div className="vrm-fu-barre-piste"><i style={{ height: m.v == null ? '24%' : `${Math.max(3, (Math.max(0, m.v) / max6) * 100)}%` }}/></div>
              <span>{m.l}</span>
            </div>
          ))}
        </div>
      </section>
      )}
      {/* (5 nov., chantier F) « Déclaration URSSAF · J'ai déclaré » vit dans la carte « À recopier sur l'URSSAF » (question 2) : un seul endroit. */}
    </div>
  );
}
// ⟦← App.jsx #35⟧
function BeneficeCompta({ compta, onNav, onSansDepenses, onAjouterDepense, sansCompte = false }) {
  const [nuagePret, setNuagePret] = React.useState(() => isCloudReady());
  React.useEffect(() => onCloudReady(() => setNuagePret(true)), []);
  const [periode, setPeriode] = React.useState(() => { try { const v = localStorage.getItem('vrm_compta_periode_benef'); return PERIODES_BENEF.some(([k]) => k === v) ? v : 'mois'; } catch (_) { return 'mois'; } });
  const choisir = (p) => { setPeriode(p); try { localStorage.setItem('vrm_compta_periode_benef', p); } catch (_) {} };
  const { pub, etat, B } = useBeneficeCalcul(compta, periode);
  // (5 nov., chantier F, revue 1.7) « À déclarer » sans statut choisi (ou pour un particulier,
  // qui n'a rien à déclarer) : « — » et la raison, jamais un « 0 € » qui se lirait « rien à
  // déclarer ». La case reste la même (`declarer`) ; seule sa valeur est dite « pas su ».
  const regimeCarte = useRegimeFiscal();
  const declarerSansStatut = regimeCarte === null || regimeCarte === 'particulier';
  const locauxCarte = declarerSansStatut ? { declarer: { ...CHIFFRES_CARTE.declarer, valeur: null, raison: 'statut',
    titre: regimeCarte === null ? tr('compta.declarerChoisisAbord') : tr('compta.declarerRienUrssaf'),
    // (chantier E1) La raison courte écrite sous le « — » de la case (`raisonCourte`, carteChiffres.js).
    raisonCourte: regimeCarte === null ? 'statut à choisir' : 'particulier',
    attrs: { 'data-declarer-sans-statut': regimeCarte === null ? 'pas-choisi' : 'particulier' } } } : null;
  const versSaisiePrix = () => { DEMANDE_SAISIE_PRIX.ouvrir(); };
  const e2 = (x) => x == null ? '' : String(Math.round(x * 100) / 100);
  const sansAchat = B ? B.n - B.nCout : 0;
  const Ligne = ({ lib, val, sous, fort, data }) => (
    <div className="vrm-set-ligne" {...(data || {})}>
      <span className="vrm-set-lib"><b style={{ color: C.text }}>{lib}</b>{sous ? <small style={{ color: C.muted }}>{sous}</small> : null}</span>
      <span className="vrm-display" style={{ fontSize: fort ? 20 : 15, fontWeight: fort ? 700 : 600, color: val == null ? C.muted : C.text, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{val == null ? '—' : fmt(val)}</span>
    </div>
  );
  const lienSaisie = <button type="button" onClick={versSaisiePrix} data-benef-porte="" className="vrm-lien-action" style={{ background: 'none', border: 0, padding: 0, color: C.accentTexte, fontWeight: 600, cursor: 'pointer', fontSize: 'inherit', fontFamily: 'inherit' }}>{tr('reglages.prixachat.lib')}</button>;
  // (2 nov., « surtout comptabilité ») LA PREMIÈRE QUESTION : « Combien j'ai
  // gagné ? ». Un chiffre (le net de `beneficePeriode`, inchangé), une phrase
  // venue du MÊME calcul (sa raison, sa couverture), le geste qui le complète ;
  // les lignes du calcul (brut, frais, charges, cotisations) se replient sous
  // « Le détail du calcul » — elles redisaient sur l'écran le « à payer »
  // URSSAF et les dépenses du mois (§7 : un nombre, une fois).
  const titreNet = B && B.depenses === 'jamais' ? 'Net avant tes dépenses' : 'Ton bénéfice';
  const phrase = !B ? null
    : B.raison === 'achats' ? <>{tr('compta.manquePrixAchat')} {sansAchat} {tr('compta.venteN', { n: sansAchat })} {tr('journee.texte2')} {B.n} {tr('compta.sansLuiVrm')}</>
    : B.raison === 'frais' ? <>{tr('compta.fraisEbaySont')}</>
    : B.raison === 'cotisations' ? <>{tr('compta.attenteChiffreAffaires')}</>
    : B.raison === 'rien' ? <>{tr('compta.aucuneVenteFinalisee2')}</>
    : B.n === 0 ? <>{tr('compta.aucuneVenteFinalisee3')}{B.depenses === 'jamais' ? '' : tr('compta.seulesDepensesComptent')}.</>
    : <>{tr('compta.reste')}{B.depenses === 'jamais' ? tr('compta.avantDepenses') : ''} {tr('compta.ventesFinaliseesMoins2')} {motsVendeur().noms}{B.fraisCouverts > 0 ? tr('compta.fraisVente') : ''}{B.depenses === 'jamais' ? '' : tr('compta.depenses')}{B.sansCotis ? '' : tr('compta.urssaf')}.</>;
  // La couverture n'est redite que si la phrase ne la dit pas déjà (raison « achats »).
  const couverture = !B || B.n === 0 || B.raison === 'achats' ? null
    : B.nCout === B.n ? <>{tr('annonces.prixAchat')} {B.n === 1 ? tr('compta.connu1Vente') : tr('compta.connusVentes', { x: String(B.n) })}.</>
    : <span data-benef-manque="" style={{ color: C.warn }}>{trj('compta.prixAchatConnus', { n: B.nCout, x: B.n })}</span>;
  return (
    <section className="vrm-compta-q" data-compta-q="gagne" style={{ margin: 0 }}
      data-benef-etat={etat} data-benef-periode={periode}
      data-benef-n={B ? String(B.n) : ''} data-benef-ncout={B ? String(B.nCout) : ''}
      data-benef-brut={B && B.nCout > 0 ? e2(B.brut) : ''} data-benef-ventes-net={B && B.nCout > 0 ? e2(B.net) : ''}
      data-benef-charges={B ? e2(B.charges) : ''} data-benef-cotis={B ? e2(B.cotis) : ''}
      data-benef-net={B ? e2(B.netFinal) : ''} data-benef-raison={B ? B.raison : ''}
      data-benef-couverture={B ? couvertureBenefice(B) : ''} data-benef-plateformes={B ? (B.toutes ? 'toutes' : 'vinted') : ''}
      data-benef-depenses={B ? (nuagePret ? B.depenses : 'passu') : ''}>
      <div className="vrm-compta-q-tete">
        <h2 className="vrm-compta-question" data-compta-question="gagne"><span className="vrm-compta-q-n" aria-hidden="true">1</span>{tr('compta.combienAiGagne')}</h2>
        {/* (30 oct.) Sans bénéfice publié, changer de période ne changeait rien : le choix attend. */}
        {B && <Segmente label={tr('compta.periodeBenefice')} plein value={periode} onChange={choisir} className="vrm-compta-periode"
          options={PERIODES_BENEF.map(([k, l]) => ({ v: k, l, data: { 'data-benef-choix': k } }))} />}
      </div>
      <div className="vrm-compta-carte" data-fu-carte="">
        {!B ? (
          <p className="vrm-compta-phrase" data-compta-phrase="gagne" style={{ margin: 0 }}>
            {etat === 'encours' ? tr('compta.jeLisBenefice') : sansCompte ? <span data-benefice-sans-compte="">{tr('compta.beneficeArriveraIci')}</span> : <>{tr('compta.beneficeCalculeDans')}{onNav ? <> (<a href="?tab=ventes" onClick={(ev) => { ev.preventDefault(); onNav('ventes'); }} style={{ color: C.accentTexte, fontWeight: 600, textDecoration: 'none' }}>{tr('historiqueSites.type.ventes')}</a>)</> : null}{tr('compta.arriveraIci')}</>}
          </p>
        ) : (<>
          {/* (2 nov., 22 h, maquette FusionCompta « à l'identique ») « Ce que tu as gagné », le
              chiffre, UNE ligne courte (le vendu, le manque nommé et son geste), trois cases. */}
          {/* (3 nov., carte réglable par page) Le grand chiffre et les trois cases de cette carte se
              choisissent (« Modifier ») ; défaut = la maquette : bénéfice (`chiffreBenefice`, CETTE
              lecture), à déclarer, URSSAF, ventes finalisées — de la période choisie au-dessus. */}
          <CarteStatsApp page="compta" nu ici="compta" onNav={onNav} sel={{ site: 'toutes', compte: null, periode }} locaux={locauxCarte} attrs={{ 'data-benef-titre': '', title: `${titreNet} · ${B.libelle}` }}
            attrsDe={(x) => x.place.id === 'benefice' ? { 'data-compta-chiffre': 'gagne', 'data-eur': e2(x.valeur) } : (x.place.id === 'declarer' || x.place.id === 'urssaf') ? { 'data-fu-case': x.place.id, 'data-eur': e2(x.valeur) } : null}/>
          {/* (3 nov., finitions) Aucune vente finalisée : plus de phrase sous la carte (la carte dit « — »/0). */}
          {(() => {
            // (5 nov., chantier F) La phrase sous la carte : seulement ce qu'elle a À DIRE (plus de
            // paragraphe vide), chaque morceau séparé par « · » sans jamais en commencer un.
            const morceaux = [];
            if (B.n > 0) morceaux.push((B.caDecl != null && Math.round(B.caDecl * 100) === Math.round(B.ca * 100)) ? <span key="v">{B.libelle}</span> : <span key="v" data-benef-population="finalisees">{trj('cf.finaliseesSur', { fmt: fmt(B.ca) })}</span>);
            if (B.nCout < B.n) morceaux.push(<button key="p" type="button" onClick={versSaisiePrix} data-benef-porte="" data-benef-manque="" className="vrm-lien-action">{trj('compta.prixAchatSaisir', { sansAchat: sansAchat })}</button>);
            if (B.raison === 'frais') morceaux.push(<span key="f">{tr('compta.fraisEbayConnus')}</span>);
            else if (B.raison === 'cotisations') morceaux.push(<span key="c">{tr('compta.caDeclareEncore')}</span>);
            if (regimeCarte === null) morceaux.push(<span key="s" data-declarer-raison="">{tr('compta.declarerChoisisStatut')}</span>);
            if (!morceaux.length) return null;
            return <p className="vrm-compta-phrase vrm-fu-compta-sous" data-compta-phrase="gagne" title={typeof phrase === 'string' ? phrase : undefined}>
              {morceaux.map((m, i) => <React.Fragment key={i}>{i ? ' · ' : ''}{m}</React.Fragment>)}
            </p>;
          })()}
          {/* (28 nov., compta-finitions) « Ton bénéfice » est daté à la VENTE (après dépenses et URSSAF) quand « Reçu » / « Par mois »
              sont datés au VERSEMENT : deux chiffres, deux noms, et chacun dit sa date sous son « Pourquoi ? ». */}
          <div className="vrm-compta-pourquoi-date" data-benef-pourquoi-date="versement"><Pourquoi ecrit>{tr('cf.beneficeDate')}</Pourquoi></div>
          {B.depenses === 'jamais' && nuagePret && onSansDepenses ? (
            <div className="vrm-compta-geste"><ChoixDepenses onAucune={onSansDepenses} onAjouter={onAjouterDepense} /></div>
          ) : onAjouterDepense && nuagePret ? (
            <div className="vrm-compta-geste"><button type="button" className="vrm-lien-action" data-benef-ajouter-depense="" onClick={onAjouterDepense} style={{ background: 'none', border: 0, padding: 0, color: C.accentTexte, fontWeight: 600, cursor: 'pointer', fontSize: 'inherit', fontFamily: 'inherit' }}>{tr('compta.ajouterDepense')}</button></div>
          ) : null}
          {/* Le calcul, ligne par ligne : replié (il se lit une fois). */}
          <details className="vrm-repli vrm-compta-calcul" data-benef-calcul="">
            <summary>{tr('compta.detailCalcul')}</summary>
            <div className="vrm-set-liste vrm-compta-lignes" style={{ '--vrm-set-filet': C.border }}>
              <Ligne lib={tr('pano.brut')} val={chiffreBrut(B).valeur}
                sous={B.n === 0 ? (B.toutes ? 'aucune vente finalisée sur la période' : 'aucune vente Vinted finalisée sur la période')
                  : B.nCout === B.n ? (B.n === 1 ? "prix de vente − prix d'achat · prix d'achat connu pour 1 vente" : `prix de vente − prix d'achat · prix d'achat connus pour les ${B.n} ventes`)
                  : `prix de vente − prix d'achat · prix d'achat connus pour ${B.nCout} vente${B.nCout > 1 ? 's' : ''} sur ${B.n}`}
                data={{ 'data-benef-ligne': 'brut', ...chiffreBrut(B).attrs }} />
              {B.nCout > 0 && (B.fraisCouverts > 0 || B.fraisInconnus > 0) && <Ligne lib="− boosts et frais de vente" val={B.fraisInconnus > 0 ? null : B.fraisCouverts} sous={B.fraisInconnus > 0 ? `frais eBay pas connus pour ${B.fraisInconnus} vente${B.fraisInconnus > 1 ? 's' : ''}` : 'des mêmes ventes'} data={{ 'data-benef-ligne': 'frais' }} />}
              <Ligne lib="− tes dépenses" val={B.depenses === 'jamais' ? null : B.charges}
                sous={B.depenses === 'jamais' ? 'aucune dépense notée' : B.depenses === 'aucune' ? 'aucune — tu as indiqué ne pas avoir de dépenses à noter' : 'abonnements, dépenses, packs et coûts fixes de la période'}
                data={{ 'data-benef-ligne': 'charges' }} />
              {B.sansCotis ? <div className="vrm-set-ligne" data-benef-ligne="cotis" data-benef-sans-cotis=""><span className="vrm-set-lib"><small style={{ color: C.muted, marginTop: 0 }}>{tr('compta.aucuneCotisationUrssaf')} {regimeFiscal() ? tr('compta.statut', { libelleRegime: String(libelleRegime(regimeFiscal())) }) : tr('compta.statutEncoreChoisi')}.</small></span></div> :
              <Ligne lib="− URSSAF" val={B.cotis}
                sous={B.cotis == null ? tr('compta.benef.urssafPasLu') : tr('compta.benef.urssafTaux', { t: String(B.tauxCotis != null ? B.tauxCotis : tauxUrssaf()).replace('.', ','), ca: fmt(B.ca) })}   // (29 déc., revue argent n° 28) la VRAIE cause : le montant des ventes pas lu
                data={{ 'data-benef-ligne': 'cotis' }} />}
              <div className="vrm-set-ligne" data-benef-ligne="net"><span className="vrm-set-lib"><b style={{ color: C.text }}>= {titreNet.toLowerCase()}</b></span><span className="vrm-set-lib" style={{ flex: '0 0 auto', textAlign: 'right' }}><small style={{ color: C.muted, marginTop: 0 }}>{tr('compta.chiffreDessus')}</small></span></div>
            </div>
            <small style={{ color: C.muted, lineHeight: 1.5, display: 'block', padding: '10px 2px 4px' }}>
              {B.toutes ? <>{tr('compta.ventesFinaliseesVinted')}{couvertureBenefice(B) ? tr('compta.prixAchatConnus2', { couvertureBenefice: String(couvertureBenefice(B)) }) : ''} {tr('compta.venteLeboncoinEbay')}</> : <>{tr('compta.ventesVintedFinalisees')}</>} {tr('compta.urssafDeduiteCelle')}{pub.at ? ` Calculé avec tes ventes lues le ${new Date(pub.at).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long' })}.` : ''}
            </small>
          </details>
        </>)}
      </div>
    </section>
  );
}
// ⟦← App.jsx #36⟧
// ══════════════════════════════════════════════════════════════════════════════
// COMPTA · PORTE-MONNAIE (4 nov.) — le solde LU de chaque compte Vinted (disponible ·
// en attente), sa date de lecture, « — » si jamais lu ; les comptes écartés nommés à
// part ; les virements vers la banque quand le relevé les donne. La règle :
// src/porteMonnaie.js. Lectures PROJETÉES (jamais `select=data`).
// ══════════════════════════════════════════════════════════════════════════════
function PorteMonnaieCompta({ accounts, panelOff }) {
  const [lu, setLu] = React.useState(undefined);
  const relire = React.useCallback(async () => {
    const [b, r] = await Promise.all([
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.harvest_*_billing&select=id,cap:data->>capturedAt,main:data->payload->main,escrow:data->payload->escrow,balance:data->payload->balance,pending:data->payload->pending_balance,lignes:data->payload->invoice_lines`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.harvest_*_releve_*&select=id,lignes:data->lignes`),
    ]);
    setLu({ billing: Array.isArray(b) ? b : null, releves: Array.isArray(r) ? r : null });
  }, []);
  React.useEffect(() => { relire(); }, [relire]);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => onCloudReady(() => setTick((t) => t + 1)), []);
  React.useEffect(() => { const f = (e) => { const k = e && e.detail && e.detail.k; if (CLES_HORS_TOTAUX.includes(k)) setTick((t) => t + 1); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const pm = React.useMemo(() => {
    if (lu === undefined) return { etat: 'encours' };
    const hAcc = comptesHorsTotauxLus(load);
    const noms = load('vinted_account_labels', {}) || {};
    const comptes = (accounts || []).filter((a) => a && a.vinted_user_id != null).map((a) => ({ uid: String(a.vinted_user_id), nom: noms[String(a.vinted_user_id)] || a.login || String(a.vinted_user_id) }));
    return porteMonnaieParCompte({ billing: lu.billing, releves: lu.releves, comptes, ecarte: (uid) => compteEcarte(uid, hAcc, panelOff || {}) });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lu, accounts, panelOff, tick]);
  return <PorteMonnaie pm={pm} ligne={load('vinted_urssaf_mois', null)}/>;
}
// ── (5 nov., chantier F) LE BILAN DU MOIS EN UNE PAGE ──────────────────────
// Vendu · Reçu · Dépensé · Bénéfice (et sa couverture) · Paires vendues ·
// Meilleur compte, pour ce mois ou le mois d'avant ; « Télécharger en PDF ».
// Chaque valeur vient de SA règle (src/bilanMois.js le dit) : rien n'est
// recalculé ici. « — » = pas su ; « au moins » = un minimum, le manque nommé.
// (11 nov., lot rapport-mois) L'ASSEMBLAGE DU BILAN D'UN MOIS, sorti de la carte telle quelle :
// la carte « Bilan du mois » et le « Rapport du mois » le partagent (les mêmes chiffres, §11).
// Chaque valeur vient de SA règle (src/bilanMois.js le dit) : rien n'est recalculé ici.
// (15 nov., lot argent-plus) + `dorment` (la publication `vrm_paires_dorment` de l'écran Annonces) :
// le bilan dit aussi l'URSSAF du mois (régime CHOISI, `montantPeriodeUrssaf` sur le mois) et les
// articles qui dorment (`dormentDe`, la règle du bilan de la semaine) — src/bilanFinMois.js.
// (15 nov., lot argent-plus) LES ALERTES DE SEUILS (src/AlertesSeuils.jsx) : la ligne publiée par Ventes,
// le régime CHOISI, l'activité de « Ma configuration », et le registre « Compris » (`vrm_seuils_vus`, synchronisé).
// Rien d'atteint, ou tout déjà compris ⇒ rien n'est rendu (aucune place prise).
const lireSeuilsVus = () => { try { const v = load(CLE_SEUILS_VUS, null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
const lireActiviteMicro = () => { try { const v = load('vrm_micro_options', null); return v && v.activite === 'services' ? 'services' : 'vente'; } catch (_) { return 'vente'; } };
function AlertesSeuilsArgent() {
  const ligne = useLigneUrssaf();
  const regime = useRegimeFiscal();
  const [activite] = useLigneSynchro('vrm_micro_options', lireActiviteMicro);
  const [vues, vuesPretes] = useLigneSynchro(CLE_SEUILS_VUS, lireSeuilsVus);
  return <AlertesSeuils ligne={ligne} regime={regime} activite={activite || 'vente'} debut={load('vrm_debut_activite', null)} vues={vuesPretes ? vues : undefined} onCompris={(cles) => save(CLE_SEUILS_VUS, vuesAvec(lireSeuilsVus(), cles))} />;
}
const lireDormentBilan = () => { try { const v = load('vrm_paires_dorment', null); return v && typeof v === 'object' ? v : null; } catch (_) { return null; } };
const assembleBilanMois = ({ ym, enCours, liveStats, compta, pub, ligneUrssaf, regime, maintenant = Date.now(), dorment = undefined }) => {
  const [y, m] = ym.split('-').map(Number);
  const de = new Date(y, m - 1, 1).getTime(), finMois = new Date(y, m, 1).getTime();
  const a = enCours ? maintenant : finMois;
  const V = liveStats && !liveStats.venduPasSu && Array.isArray(liveStats.venduLignes) ? liveStats.venduLignes : null;
  const vendu = (() => {
    if (!V) return null;
    const r = bilanLignes(V, de, a - 1);
    const nc = (liveStats.venduNonComptees || []).filter((x) => x && x.ts != null && x.ts >= de && x.ts < a);
    const manque = [...new Set([...(liveStats.venduManque || []), ...(liveStats.venduEnAttente ? ['lecture en cours'] : []), ...nc.map((x) => x.plateforme)])];
    return { n: r.n, eur: r.eur, manque };
  })();
  const recu = recuAvecADater(recuPublieEntre(ligneUrssaf, { de, a, ym, complet: !enCours }, maintenant), ligneUrssaf);
  const charges = compta ? comptaChargesMois(compta, ym).total : null;
  const Bm = beneficeDuMoisPub({ pub, compta, ligneUrssaf, regime }, ym, null);
  const CB = Bm ? chiffreBenefice(Bm, 'lu') : { valeur: null, raison: pub ? tr('stats.moisCouvert') : 'publication' };
  const nomGroupe = (l) => (l.plateforme === 'Vinted' ? (l.compte || 'Vinted') : (l.compte ? `${l.compte} (${l.plateforme})` : l.plateforme));
  const meilleur = V ? meilleurCompte(V.filter((l) => l.ts >= de && l.ts < a), nomGroupe) : null;
  const urssaf = urssafDuBilan({ regime, montant: regime === 'micro' ? montantAPayerUrssaf(bornesPeriodeExport(ym), ligneUrssaf, tauxUrssaf) : null });
  const enPlus = lignesFinMois({ urssaf, dorment: dorment === undefined ? null : dormentDe(dorment, maintenant) }, tr);
  const D = bilanDuMois({ ym, vendu, recu, depense: charges, benefice: CB, B: Bm, meilleur, maintenant, enCours, enPlus });
  return { D, vendu, recu, Bm, CB, V, de, a, nomGroupe, urssaf };
};
// (13 nov., lot 53) Le mois que demande le bouton de l'e-mail du bilan mensuel
// (`?tab=compta&cible=bilanmois&mois=AAAA-MM`, src/cibleNotif.js) : « Mois dernier »
// s'il l'est, « Ce mois-ci » s'il l'est ; un autre mois ⇒ rien n'est choisi à sa place
// (la cible ne répond pas, la ligne de `phraseAbsente` le dit).
const ymPrecedent = (ymA) => { const [y, m] = ymA.split('-').map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const quelDemande = (ymA) => {
  const d = DEMANDE_BILAN_MOIS;
  if (!d.ym || Date.now() - d.at > 60000) return null;
  return d.ym === ymA ? 'courant' : d.ym === ymPrecedent(ymA) ? 'precedent' : null;
};
function BilanMoisCarte({ liveStats, compta }) {
  const [quel, setQuel] = React.useState(() => quelDemande(ymCourant(Date.now())) || 'courant');
  // La carte vit dans un repli (« Bilan du mois ») : un repli fermé garde ses boîtes dans Chrome
  // (`content-visibility`), la cible le croirait visible — la demande l'OUVRE, puis est consommée.
  React.useEffect(() => {
    const f = () => { const q = quelDemande(ymCourant(Date.now())); if (!q) return; setQuel(q); DEMANDE_BILAN_MOIS.ym = null; setTimeout(() => ouvrirRepliCompta('compta-bilan'), 0); };
    f(); window.addEventListener('vrm:bilan-mois', f); return () => window.removeEventListener('vrm:bilan-mois', f);
  }, []);
  const [pub] = useLigneSynchro('vrm_benefice_jours', lireBeneficeJours);
  const ligneUrssaf = useLigneUrssaf();
  const regime = useRegimeFiscal();
  const [envoi, setEnvoi] = React.useState(false);
  const maintenant = Date.now();
  const ymA = ymCourant(maintenant);
  const ym = quel === 'courant' ? ymA : ymPrecedent(ymA);
  const enCours = quel === 'courant';
  const [dorment] = useLigneSynchro('vrm_paires_dorment', lireDormentBilan);
  const { D, vendu } = assembleBilanMois({ ym, enCours, liveStats, compta, pub, ligneUrssaf, regime, maintenant, dorment });
  const telecharger = async () => {
    if (envoi) return;
    setEnvoi(true);
    try { telechargerFichier(new Blob([await pdfBilanMois(D, { fmt })], { type: 'application/pdf' }), nomFichierBilan(ym), 'application/pdf'); }
    catch (_) { toast(tr('compta.pdfPuEtre')); }
    setEnvoi(false);
  };
  // (15 nov., lot argent-plus) « Pour ton comptable » : l'export complet (zip), ouvert sur CE mois.
  const ouvrirComptable = (m) => { DEMANDE_COMMANDE.export = Date.now(); DEMANDE_COMMANDE.exportPeriode = String(m); try { window.dispatchEvent(new Event('vrm:export-comptable')); } catch (_) {} setTimeout(() => { const el = document.querySelector('[data-export-comptable]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); };
  return (
    <div className="vrm-bilan-mois" data-bilan-mois={ym} data-bilan-en-cours={enCours ? '1' : '0'} data-cible={attrCible(['bilanmois', ym])}>
      <div className="vrm-bilan-tete">
        <Segmente label={tr('compta.moisBilan')} value={quel} onChange={setQuel}
          options={[{ v: 'courant', l: 'Ce mois-ci', data: { 'data-bilan-choix': 'courant' } }, { v: 'precedent', l: 'Mois dernier', data: { 'data-bilan-choix': 'precedent' } }]} />
      </div>
      {D.lignes.map((l) => (
        <div key={l.cle} className="vrm-bilan-ligne" data-bilan-ligne={l.cle} data-valeur={l.valeur == null ? '' : String(l.valeur)} data-au-moins={l.auMoins ? '1' : undefined} data-bilan-etat={l.etat || undefined}>
          <span><b>{l.nom}</b>{l.note ? <small>{l.note}</small> : null}{l.geste === 'regime' ? <button type="button" className="vrm-lien-action vrm-bilan-regime" data-bilan-regime="" onClick={() => { const el = document.getElementById('compta-avance'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }}>{tr('argentPlus.bilan.choisirRegime')}</button> : null}</span>
          <span className="vrm-bilan-val" data-vide={l.valeur == null ? '1' : undefined}>{texteBilan(l, fmt)}</span>
        </div>
      ))}
      <div className="vrm-bilan-ligne" data-bilan-ligne="meilleur" data-valeur={D.meilleur ? D.meilleur.nom : ''}>
        <span><b>{tr('compta.meilleurCompte')}</b><small>{D.meilleur ? tr('compta.ventesVendus', { n: String(D.meilleur.n), fmt: String(fmt(D.meilleur.eur)) }) : (vendu && vendu.manque.length ? tr('compta.designeVentesSont') : vendu && vendu.n ? tr('compta.egalite') : tr('compta.aucuneVenteMois'))}</small></span>
        <span className="vrm-bilan-val" data-vide={D.meilleur ? undefined : '1'}>{D.meilleur ? D.meilleur.nom : '—'}</span>
      </div>
      <ExportBilanMois D={D} ym={ym} Bouton={Bouton} telechargerPdf={telecharger} telecharger={telechargerFichier} ouvrirComptable={ouvrirComptable} />
    </div>
  );
}
// ── (11 nov., lot rapport-mois) « RAPPORT DU MOIS » EN PDF, EN UN CLIC ─────────
// Un mois (défaut : le dernier BOUCLÉ) ⇒ un PDF de 2 à 4 pages (src/rapportMois.js),
// partagé par la feuille native, sinon téléchargé. AUCUNE règle ici : le bilan est
// `assembleBilanMois` (la carte « Bilan du mois »), les plateformes `margeParPlateforme`,
// les catégories `statsParCategorie` (lectures de src/categoriesLecture.js), le stock
// `lireValeurStock`, les achats `registreAchatsDe`, l'URSSAF `montantPeriodeUrssaf` pour
// le régime CHOISI. Rien n'est lu avant SON clic (le relevé et les achats sont lourds).
const relevePourRapport = () => {
  const r = lireReleveVentes();
  return r ? r.l.filter(Array.isArray).map(([plateforme, compte, id, ts, eur, achat, frais, titre, num]) => ({ plateforme, compte, id, ts, eur, achat, frais, titre, num })) : null;
};
// (13 nov., point 16) L'ASSEMBLAGE DU RAPPORT D'UN MOIS, sorti tel quel de « Rapport du mois » :
// le PDF de 2 à 4 pages ET le « Récap de <mois> » d'une page (src/recapImprimable.js) lisent
// les MÊMES données (§11) — rien n'est recalculé pour l'un ou pour l'autre.
const assembleRapportMois = async ({ ym, liveStats, compta, pub, ligneUrssaf, regime, panelOff, accounts, complet = true }) => {
  const maintenant = Date.now();
  const enCours = ym === ymCourant(maintenant);
  const { D: bilan, Bm, CB, V, de, a } = assembleBilanMois({ ym, enCours, liveStats, compta, pub, ligneUrssaf, regime, maintenant });
  const manque = [...(liveStats && liveStats.venduManque || []), ...(liveStats && liveStats.venduEnAttente ? ['lecture en cours'] : [])];
  const nonComptees = (liveStats && liveStats.venduNonComptees) || [];
  const releve = relevePourRapport();
  const b = bornesMois(ym, maintenant);
  const dansMois = (l) => l && Number.isFinite(Number(l.ts)) && l.ts >= b.de && l.ts < b.a;
  const lignesMois = V ? V.filter(dansMois) : null;
  const releveMois = releve ? releve.filter(dansMois) : null;
  const plateformes = V ? margeParPlateforme({ vendu: V, manque, nonComptees, releve: releveMois, de, a }) : null;
  // Les lectures du clic : l'annonce de chaque vente, les catégories, les achats, la fiche de facturation.
  // (13 nov.) Le récap d'UNE page n'imprime ni les catégories ni le top 10 : il ne les lit pas (`complet: false`).
  const [extras, table, achatsLus, recusLus, ent] = await Promise.all([
    complet ? lireExtrasRepartition().catch(() => ({ txn: null, items: null, dates: null })) : Promise.resolve({ txn: null, items: null, dates: null }),
    complet ? lireTableFamilles().catch(() => null) : Promise.resolve(null),
    lireAchatsRegistre().catch(() => null),
    fetchEmailAchats().then(recusAchatDe).catch(() => null),
    lireReglage('vrm_pro_facture').catch(() => null),
  ]);
  // Titre et N° : le relevé de Ventes PAR IDENTITÉ, sinon le titre de SON annonce Vinted (reliée par SA transaction).
  const titres = {};
  for (const l of (releve || [])) { const k = cleVenteCat(l.plateforme, l.id); if (k && (l.titre || l.num)) titres[k] = { titre: l.titre || '', num: l.num || '' }; }
  for (const l of (lignesMois || [])) {
    if (l.plateforme !== 'Vinted') continue;
    const k = cleVenteCat('Vinted', l.tx); const t = extras && extras.txn ? extras.txn[String(l.tx)] : null; const it = t && t.item && extras.items ? extras.items[t.item] : null;
    if (k && !(titres[k] && titres[k].titre) && it && it.title) titres[k] = { titre: it.title, num: (titres[k] && titres[k].num) || '' };
  }
  let categories;
  if (lignesMois && complet) {
    const manquent = [];
    for (const l of lignesMois) if (l.plateforme === 'Vinted') { const t = extras && extras.txn ? extras.txn[String(l.tx)] : null; const it = t && t.item ? String(t.item) : ''; if (it && !(extras.items && extras.items[it] && extras.items[it].cat)) manquent.push(it); }
    const fiches = await lireCategoriesFiches(manquent).catch(() => null);
    let main = {}; try { const v = load(CLE_CATEGORIES_MAIN, {}); main = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { main = {}; }
    const S = statsParCategorie({ vendu: lignesMois, releve: releveMois, famDe: fabriqueFamDe({ extras, fiches, table, main }), stock: null });
    let jeVends = 'auto'; try { jeVends = lireReglageJeVends(load(CLE_JE_VENDS, null)).choix; } catch (_) { jeVends = 'auto'; }
    categories = afficherCategories(S, jeVends) ? S : (table === null && fiches === null ? null : undefined);
  }
  const achats = achatsLus === null ? null : registreAchatsDe({ achats: achatsLus, recus: recusLus, periode: ym, panelOff });
  const taux = tauxUrssaf();
  const urssaf = regime == null ? null : { regime, regimeTexte: libelleRegime(regime), taux, raison: raisonUrssaf(regime),
    ...(regime === 'micro' ? montantPeriodeUrssaf(bornesPeriodeExport(ym), ligneUrssaf, taux) : {}) };
  // L'en-tête : SA fiche de facturation, sinon ses comptes vendeurs (jamais un acheteur).
  // Un compte écarté par SON choix n'est nommé nulle part (§5 : « ne plus lui parler des comptes retirés »).
  const hAcc = comptesHorsTotauxLus(load);
  const comptes = [...new Set((accounts || []).filter((x) => x && !compteEcarteChoix(x.vinted_user_id, hAcc, panelOff || {})).map((x) => x.login || '').filter(Boolean))];
  const boutique = ent && String(ent.nom || '').trim() ? { nom: String(ent.nom).trim(), sous: String(ent.siret || '').trim() ? `SIRET ${String(ent.siret).trim()}` : '' }
    : comptes.length ? { nom: comptes.slice(0, 3).join(' · ') + (comptes.length > 3 ? ` +${comptes.length - 3}` : ''), sous: 'Comptes vendeurs' } : null;
  const d = donneesRapportMois({ ym, maintenant, boutique, bilan, vendu: V ? { lignes: V, manque, nonComptees } : null, B: Bm, benefice: CB, brut: Bm ? chiffreBrut(Bm) : null,
    recuJours: ligneUrssaf && ligneUrssaf.recuJours, plateformes, categories, titres, stock: lireValeurStock(AUTH.user && AUTH.user.id), achats, urssaf });
  if (!d) throw new Error('mois invalide');
  return d;
};
function RapportMoisCarte({ liveStats, compta, panelOff, accounts }) {
  const choix = React.useMemo(() => moisRapportChoix(), []);
  const [ym, setYm] = React.useState(() => moisRapportParDefaut());
  const [pub] = useLigneSynchro('vrm_benefice_jours', lireBeneficeJours);
  const ligneUrssaf = useLigneUrssaf();
  const regime = useRegimeFiscal();
  const [occupe, setOccupe] = React.useState(false);
  const [retour, setRetour] = React.useState(null);
  React.useEffect(() => { setRetour(null); }, [ym]);
  const partageable = React.useMemo(() => { try { return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof File === 'function' && navigator.canShare({ files: [new File([new Uint8Array(1)], 'x.pdf', { type: 'application/pdf' })] }); } catch (_) { return false; } }, []);
  const pret = regime !== undefined && liveStats !== undefined;
  const creer = async () => {
    if (occupe || !pret) return;
    setOccupe(true); setRetour(null);
    try {
      const d = await assembleRapportMois({ ym, liveStats, compta, pub, ligneUrssaf, regime, panelOff, accounts });
      const octets = await pdfRapportMois(d);
      const fin = await partagerOuTelecharger(octets, nomFichierRapport(ym), { telecharger: telechargerFichier, type: 'application/pdf' });
      setRetour({ fin, manques: d.manques.length });
    } catch (err) { setRetour({ fin: 'ko', raison: (err && err.message) || String(err) }); }
    setOccupe(false);
  };
  return (
    <div className="vrm-rapport-mois" data-rapport-mois={ym} data-rapport-voie={partageable ? 'partage' : 'telechargement'}>
      <p style={{ margin: '0 0 10px', fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{tr('compta.ventesArgentStock')}</p>
      <select aria-label={tr('compta.moisRapport')} data-rapport-choix="" value={ym} onChange={(e) => setYm(e.target.value)} style={{ width: '100%', height: 44, borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, color: C.text, fontSize: 15, padding: '0 10px', fontFamily: 'inherit' }}>
        {choix.map((p) => <option key={p} value={p}>{libelleMoisRapport(p)}{p === ymCourant() ? tr('stats.cours3') : ''}</option>)}
      </select>
      <Bouton variante="discret" icone="doc" data-rapport-creer="" disabled={!pret || occupe} occupe={occupe} onClick={creer} style={{ marginTop: 10 }}>
        {occupe ? tr('compta.jePrepareRapport') : partageable ? tr('compta.partagerRapportPdf') : tr('compta.telechargerRapportPdf')}
      </Bouton>
      {retour && <p role="status" data-rapport-fin={retour.fin} data-rapport-manques={retour.manques != null ? retour.manques : ''} style={{ margin: '8px 0 0', fontSize: 13, color: retour.fin === 'ko' ? C.warn : C.muted, lineHeight: 1.5 }}>
        {retour.fin === 'ko' ? tr('compta.rapportCree', { raison: String(retour.raison) })
          : retour.fin === 'annule' ? tr('compta.partageAnnuleRien')
          : `${retour.fin === 'partage' ? 'Rapport partagé' : 'Rapport téléchargé'}${retour.manques ? ` · ${retour.manques} point${retour.manques > 1 ? 's' : ''} à compléter, listé${retour.manques > 1 ? 's' : ''} à la fin` : ' · rien ne manque'}.`}
      </p>}
    </div>
  );
}
// ── (5 nov., chantier F) LE DÉLAI DE PAIEMENT PAR SITE ──────────────────────
// Le délai MÉDIAN entre la vente et le versement, sur les versements LUS
// seulement (Vinted : transaction finalisée ; Vestiaire : date de versement),
// avec le nombre de ventes mesurées. Leboncoin et eBay ne donnent pas leur date
// de versement : « — », dit. La règle : src/delaiPaiement.js.
function DelaiPaiementCarte({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts }) {
  const { calc } = useDeclarablesCompta({ lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts });
  const ventesVcER = useVentesVestiaire();
  const baseKOD = useBaseKO();
  const R = React.useMemo(() => {
    if (calc.etat !== 'lu') return calc.etat === 'passu' ? null : undefined;
    const venteVc = new Map((ventesVcER || []).filter((v) => v && v.id).map((v) => ['vestiaire:' + v.id, dateVenteVc(v) || null]));
    const dateVenteDe = (l) => (l.plateforme === 'Vinted' ? (Date.parse((l.o && l.o.date) || l.dateVente || '') || null) : l.plateforme === 'Vestiaire' ? venteVc.get(String(l.id)) || null : null);
    return delaisPaiement({ lignes: calc.decl.lignes, dateVenteDe });
  }, [calc, ventesVcER]);
  // (17 déc., etats-erreur — audit F2) Base injoignable : rien n'arrivera — « — » et la raison, jamais « Lecture en cours… » pour toujours.
  if (R === undefined && baseKOD) return <p className="vrm-compta-phrase" data-delai-etat="base" style={{ margin: 0 }}>{tr('ee.delai.pasLu')}</p>;
  if (R === undefined) return <p className="vrm-compta-phrase" data-delai-etat="encours" style={{ margin: 0 }}><span {...attrsAttente(true, 'valeur')}>{PAS_SU.enCours}</span></p>;
  if (R === null) return <EtatPanne quoi={tr('compta.delai.quoi')} raison={tr('compta.delai.passu')} compact />;   // (29 déc., revue argent n° 27) dans SA langue, avec le geste
  if (!R.sites.length) return <p className="vrm-compta-phrase" data-delai-etat="vide" style={{ margin: 0 }}>{tr('compta.aucuneVenteRecue')}</p>;
  return (
    <div className="vrm-delai-paiement" data-delai-etat="lu">
      {R.sites.map((x) => (
        <div key={x.plateforme} className="vrm-delai-ligne" data-delai-site={x.plateforme} data-delai-mediane={x.mediane == null ? '' : String(x.mediane)} data-delai-n={String(x.n)} data-delai-lu={x.lu ? '1' : '0'}>
          <span><b>{x.plateforme}</b><small>{!x.lu ? tr('compta.dateVersementLue') : x.n ? `médiane sur ${x.n} vente${x.n > 1 ? 's' : ''} reçue${x.n > 1 ? 's' : ''}${x.n > 1 && x.min != null && x.max > x.min ? ` · entre ${String(x.min).replace('.', ',')} et ${texteDelai(x.max)}` : ''}${x.nSans ? ` · ${x.nSans} sans date` : ''}` : `aucun versement daté${x.nSans ? ` · ${x.nSans} sans date` : ''}`}</small></span>
          <span className="vrm-delai-val" data-vide={x.mediane == null ? '1' : undefined}>{texteDelai(x.mediane)}</span>
        </div>
      ))}
    </div>
  );
}
// (11 nov.) Les portes de « Clôturer l'année » : chacune OUVRE l'écran existant qui règle
// l'étape (rien n'est fait à sa place). Un écran d'un autre segment : on y va d'abord.
const viserCompta = (sel, ouvrirDetails = true, essai = 0) => {
  try {
    const d = document.querySelector(sel);
    if (!d) { if (essai < 20) setTimeout(() => viserCompta(sel, ouvrirDetails, essai + 1), 80); return; }
    if (ouvrirDetails && d.tagName === 'DETAILS' && !d.open) d.open = true;
    amenerCompta(() => document.querySelector(sel));
  } catch (_) {}
};
const portesCloture = ({ onNav }) => ({
  // (15 nov., 5.390) Plus de porte « à dater » : l’extension récupère les dates de versement.
  prix: () => { DEMANDE_SAISIE_PRIX.ouvrir(); },
  inventaire: () => { DEMANDE_INVENTAIRE_ANNUEL.at = Date.now(); if (onNav) onNav('garage'); },
  ca: () => ouvrirRepliCompta('compta-ca'),
  urssaf: () => viserCompta('#compta-urssaf', false),
  // (4 déc., audit-site-3) La carte micro-entreprise n'existe que pour un micro-entrepreneur : sans elle, ces deux
  // « Voir » ne faisaient RIEN (robot chaque-bouton, banc cloture-portes). Statut pas choisi ⇒ la question du statut ;
  // un autre statut ⇒ « Impôt » mène à SA carte de statut, « Seuils » à DAC7 (la seule chose qui le concerne).
  revenus: () => viserCompta(document.querySelector('[data-micro-repli]') ? '[data-micro-repli]' : ':is([data-argent-vue="declarer"], [data-arg-v4-dec-detail]) [data-statut-carte]'),   // (9 déc., v4) la feuille du détail de Déclarer
  seuils: () => { if (document.querySelector('[data-micro-repli]')) viserCompta('[data-micro-repli]'); else ouvrirRepliCompta('compta-dac7'); },
  ventes: () => { if (onNav) onNav('ventes'); },   // (12 déc., argent-ecrans) « Ouvre Ventes une fois pour tout calculer », dit une fois
  export: (annee) => { DEMANDE_COMMANDE.export = Date.now(); DEMANDE_COMMANDE.exportPeriode = String(annee); try { window.dispatchEvent(new Event('vrm:export-comptable')); } catch (_) {} },
});
const CLES_PUB_ARGENT = ['vinted_urssaf_mois'];
const CLES_CALCUL_ARG = ['vrm_benefice_jours', 'vinted_urssaf_mois'];
function ComptaPro({ liveStats, onNav: onNavProp, lbcVentes, lbcCoqueLu, ebayCommandes, panelOff, accounts, comptesLus = false, vue = 'resume', allerVue = null, argentNav = null }) {
  // (9 déc., maquettes v4 14 et 15) Au téléphone, Déclarer et Factures suivent la maquette ; leur détail d'hier est dans une feuille.
  const ordiV4 = useOrdinateur(), largeV4 = useArgentLarge();
  const telV4 = !ordiV4 && !largeV4;
  // (22 déc., international-22dec) Le pays : hors de France, « Déclarer » montre SON pays (vendu, reçu, DAC7, l'explication),
  // jamais l'URSSAF, la micro-entreprise, la clôture française ni le livre de police (obligation française).
  const paysC = usePaysFiscal();
  const etranger = horsFrance(paysC);
  // (23 déc., international-ebay) « Cette année » hors de France : la publication de Ventes (le reçu en euros, DAC7) et les ventes
  // des comptes eBay HORS EURO dans la devise de LEUR compte (src/ebay/argentDevise.js) — lues, jamais converties.
  const ligneDeclPays = useLigneUrssaf();
  const excluAutreDecl = useExcluAutre();
  const horsEuroPays = React.useMemo(() => (!etranger ? undefined : ebayCommandes === undefined ? undefined : !Array.isArray(ebayCommandes) ? null
    : ventesEbayHorsEuro(ebayCommandes, { deviseDe: (o) => (marcheEbayDeRef(o && o._compte) || {}).devise, engagee: commandeEbayEngagee, exclu: (o) => !!(excluAutreDecl && excluAutreDecl('ebay', o)) })),
  [etranger, ebayCommandes, excluAutreDecl]);
  const designV2Dec = useDesignV2();   // (17 déc.) au téléphone, la tête d'Argent se tait avec lui : les pilules de Déclarer la remplacent
  const retourArgentC = (k) => { poserVueArgentV4(k); if (allerVue) allerVue('resume'); else if (onNav) onNav('argent'); };
  const [detailDecl, setDetailDecl] = React.useState(false);
  const [detailFac, setDetailFac] = React.useState(false);
  // (17 déc., urssaf-accompagne) Les deux portes du guide : « Mon statut et mon taux » et « Documents, suivi, DAC7 ». Au téléphone
  // la feuille « Déclaration » s'ouvre (puis la carte du statut vient sous les yeux) ; à l'ordinateur, la page y descend.
  const versCarteDecl = (sel) => { const f = (k = 0) => { const racine = telV4 ? document.querySelector('[data-arg-v4-dec-corps]') : document.querySelector('[data-argent-vue="declarer"]');
    const e = racine && [...racine.querySelectorAll(sel)].find((x) => !x.closest('.v2-cache-ancienne'));
    if (e) { for (let d = e.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; e.scrollIntoView({ block: 'start', behavior: 'smooth' }); } else if (k < 12) setTimeout(() => f(k + 1), 80); };
    if (telV4) setDetailDecl(true); f(); };
  const versStatutDecl = () => versCarteDecl('[data-statut-carte="question"], [data-micro-profil], [data-statut-carte]');
  const versDetailDecl = () => versCarteDecl('[data-compta-question="declarer"]');
  // (10 déc., suivi-urssaf 390 : « Noter ma déclaration » ouvrait le formulaire dans Ventes SOUS la feuille restée ouverte) Une
  // feuille du détail (portail) ne survit pas à un changement d'écran : tout geste qui mène ailleurs la ferme d'abord.
  const onNav = React.useMemo(() => (onNavProp ? (...a) => { setDetailDecl(false); setDetailFac(false); return onNavProp(...a); } : onNavProp), [onNavProp]);
  React.useEffect(() => {
    if (!telV4 || (vue !== 'declarer' && vue !== 'factures')) return undefined;
    const f = (e) => { if (e && e.detail && e.detail.tab === 'argent') { e.preventDefault(); if (vue === 'declarer') setDetailDecl(true); else setDetailFac(true); } };
    window.addEventListener('vrm:v4-plus', f); return () => window.removeEventListener('vrm:v4-plus', f);
  }, [telV4, vue]);
  React.useEffect(() => { const f = () => setDetailFac(true); window.addEventListener('vrm:fac-v4-electronique', f); return () => window.removeEventListener('vrm:fac-v4-electronique', f); }, []);
  const [data, setData] = React.useState(() => {
    try { const d = load('vrm_compta', null); return d && typeof d === 'object' ? { ...COMPTA_DEFAUT, ...d } : { ...COMPTA_DEFAUT }; }
    catch (_) { return { ...COMPTA_DEFAUT }; }
  });
  // Rattrapage nuage : on ne remplace QUE si rien n'a encore été saisi (§5.49).
  React.useEffect(() => onCloudReady(() => {
    try { const d = load('vrm_compta', null); if (d && typeof d === 'object') setData(cur => comptaVide(cur) ? { ...COMPTA_DEFAUT, ...d } : cur); } catch (_) {}
  }), []);
  // (29 déc., revue argent-resume n° 23) La ligne SYNCHRONISÉE, tenue à jour après le montage (une dépense notée sur le téléphone, « pas de
  // dépenses » répondu dans Ma journée, le nuage arrivé sur une copie ancienne) : la même lecture qu'ArgentMoisV2 — jamais deux montants
  // de dépenses sur le même écran.
  const [comptaS] = useLigneSynchro('vrm_compta', lireComptaSynchro);
  const comptaS0 = React.useRef(comptaS);
  React.useEffect(() => { if (comptaS === comptaS0.current) return; comptaS0.current = comptaS; if (comptaS && typeof comptaS === 'object') setData(comptaS); }, [comptaS]);
  const maj = (next) => { setData(next); try { save('vrm_compta', next); } catch (_) {} };
  const depenses = data.depenses || [], fixes = data.fixes || [], packs = data.packs || [], abonnements = data.abonnements || [];

  // ── Totaux, tous OWNED (aucun CA recalculé ici) ───────────────────────────
  const annee = new Date().getFullYear();
  const moisEcoules = new Date().getMonth() + 1;          // janvier = 1
  const moisCle = ymCourant();
  const cetteAnnee = (d) => String(d || '').slice(0, 4) === String(annee);
  const somme = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const fixesParMois = somme(fixes, x => x.montant);
  // Total annuel et total du mois : UNE seule règle, partagée avec le rapport annuel (§11).
  const charges = comptaChargesAnnee(data, annee);
  const chargesAnnee = charges.total;
  const chargesDuMois = comptaChargesMois(data, moisCle);
  const chargesMois = chargesDuMois.total;

  // ── RÉSULTAT = recettes déclarées − charges ───────────────────────────────
  // On CONSOMME la ligne publiée par l'écran Ventes (`vinted_urssaf_mois`, le CA
  // déclaré, toutes plateformes, §11) — on ne recalcule aucun CA. Ligne
  // absente/pas encore publiée ⇒ `null` (on n'invente pas de recettes).
  // ⚠️ Ce n'est PAS le bénéfice : le prix d'achat des paires n'est pas déduit
  // ici — le bénéfice brut et net vit dans `BeneficeCompta`, juste en dessous.
  // ⚠️ (17 octobre) TROIS ÉTATS, ET LA LIGNE SE RELIT QUAND ELLE CHANGE. Elle
  // était lue une fois au rendu : sur un appareil qui n'avait jamais ouvert
  // Ventes, la carte disait « ton CA déclaré arrive sur cet appareil » — rien ne
  // l'y amenait (la ligne n'était pas synchronisée) — pendant que la carte « CA
  // par période », juste en dessous, chiffrait déjà le reçu du mois. La ligne
  // est maintenant synchronisée (elle arrive avec le nuage) et la carte la relit
  // à l'arrivée du nuage et à chaque publication :
  //   `encours` (nuage pas encore arrivé) · `passu` (nuage arrivé, jamais
  //   publiée : « — » et où elle se calcule) · `lu`.
  const lireLigneCa = () => { try { const v = load('vinted_urssaf_mois', null); return v && Array.isArray(v.mois) ? v : null; } catch (_) { return null; } };
  const [ligneCa, setLigneCa] = React.useState(lireLigneCa);
  const [nuagePret, setNuagePret] = React.useState(() => isCloudReady());
  React.useEffect(() => onCloudReady(() => { setNuagePret(true); setLigneCa(lireLigneCa()); }), []);
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vinted_urssaf_mois') setLigneCa(lireLigneCa()); };
    const g = (e) => { if (e && e.key === 'vinted_urssaf_mois') setLigneCa(lireLigneCa()); };
    window.addEventListener('vrm:save', f); window.addEventListener('storage', g);
    return () => { window.removeEventListener('vrm:save', f); window.removeEventListener('storage', g); };
  }, []);
  const etatCa = ligneCa ? 'lu' : (nuagePret ? 'passu' : 'encours');
  const caAt = ligneCa && Number(ligneCa.at) > 0 ? Number(ligneCa.at) : null;
  const recettesAnnee = ligneCa
    ? ligneCa.mois.filter(m => String(m.ym || '').slice(0, 4) === String(annee)).reduce((s, m) => s + (Number(m.ca) || 0), 0)
    : null;
  const resultatAnnee = recettesAnnee == null ? null : recettesAnnee - chargesAnnee;
  // ⚠️ (revue des chiffres, 17 octobre) LA COUVERTURE DE LA MÊME LIGNE. Ce CA
  // se présentait comme complet alors que la ligne publiée peut dire « eBay :
  // pas pu lire » ou porter des ventes finalisées sans date (dans aucun mois) —
  // ce que la carte URSSAF du tableau de bord dit, sur la MÊME ligne. Un total
  // partiel qui se présente comme complet est pire qu'un total absent (§5).
  const couvertureCa = (() => {
    if (!ligneCa) return null;
    const pasSu = Object.entries(ligneCa.sources || {}).filter(([, e]) => e === 'pasSu').map(([k]) => k);
    const ad = ligneCa.aDater && Number(ligneCa.aDater.n) > 0 ? { n: Number(ligneCa.aDater.n), ca: Number(ligneCa.aDater.ca) || 0 } : null;
    return { pasSu, aDater: ad };
  })();
  const caPartiel = !!(couvertureCa && couvertureCa.pasSu.length);

  // ── Formulaires d'ajout (états locaux) ────────────────────────────────────
  // (2 nov., audit des données) Le jour LOCAL : en UTC, une charge saisie le 1er à 0 h 30 tombait le mois d'avant.
  const auj = dateLocaleISO();
  const [dDate, setDDate] = React.useState(auj);
  const [dLib, setDLib] = React.useState('');
  const [dCat, setDCat] = React.useState(COMPTA_CATS[0]);
  const [dMnt, setDMnt] = React.useState('');
  const [dErr, setDErr] = React.useState('');
  const [dPhoto, setDPhoto] = React.useState(null);          // (3 nov.) la photo du ticket (dataURL) avant « Ajouter »
  const [dLu, setDLu] = React.useState('');                   // '' · 'lecture' · 'lu' : le montant lu sur le ticket
  const [ticketVu, setTicketVu] = React.useState(null);       // { titre, src } : le ticket affiché
  const ticketRef = React.useRef(null);
  const dMntRef = React.useRef(''); dMntRef.current = dMnt;
  const [pPlat, setPPlat] = React.useState('Leboncoin');
  const [pCpt, setPCpt] = React.useState('');
  const [pMnt, setPMnt] = React.useState('');
  const [pDate, setPDate] = React.useState(auj);
  const [aLib, setALib] = React.useState('');
  const [aMnt, setAMnt] = React.useState('');
  const [aPer, setAPer] = React.useState('mois');
  const [aDeb, setADeb] = React.useState(auj);
  const [aFin, setAFin] = React.useState('');
  const [aErr, setAErr] = React.useState('');
  // (22 oct.) « Ajouter une dépense » depuis Ma journée : le formulaire des
  // dépenses s'ouvre déplié (drapeau `DEMANDE_DEPENSE`, 30 s au plus).
  const depenseDemandee = () => DEMANDE_DEPENSE.on && Date.now() - DEMANDE_DEPENSE.at < 30000;
  const [ouvert, setOuvert] = React.useState(() => depenseDemandee() ? 'dep' : '');          // '' · 'abo' · 'dep' · 'pack' : un formulaire à la fois
  const [versDepense, setVersDepense] = React.useState(() => depenseDemandee() ? 1 : 0);
  React.useEffect(() => { DEMANDE_DEPENSE.on = false; }, []);
  React.useEffect(() => {
    if (!versDepense) return;
    const t = setTimeout(() => { try { const el = document.querySelector('[data-dep-form]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } catch (_) {} }, 80);
    return () => clearTimeout(t);
  }, [versDepense]);
  const [packLbc, setPackLbc] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_pack_photo&select=actif:data->actif,at:data->>at`, { headers: sbAuth() })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (mort) return; const x = Array.isArray(j) ? j[0] : null; setPackLbc(x && typeof x.actif === 'boolean' ? { actif: x.actif, at: x.at || null } : null); })
      .catch(() => { if (!mort) setPackLbc(null); });
    return () => { mort = true; };
  }, []);
  const basculer = (k) => setOuvert(o => o === k ? '' : k);
  // (10 nov., Argent) « Documents et réglages » (le repli « Avancé ») n'existe plus : ses
  // cartes sont rangées dans le segment « Déclarer » (comptable, statut) et dans le détail
  // du Résumé (packs). Un geste qui vise une carte d'un autre segment y mène (`allerVue`).
  React.useEffect(() => {
    const f = (e) => { const v = e && e.detail; if (allerVue && (v === 'resume' || v === 'declarer' || v === 'factures')) allerVue(v); };
    window.addEventListener('vrm:argent-vue', f);
    return () => window.removeEventListener('vrm:argent-vue', f);
  }, [allerVue]);
  // « Ajouter une dépense » (Ma journée) : les dépenses vivent dans le Résumé.
  React.useEffect(() => { if (versDepense && vue !== 'resume' && allerVue) allerVue('resume'); }, [versDepense]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (9 nov.) Le profil fiscal : en société, le livre des recettes et l'export comptable
  // passent DEVANT (sous « Combien je dois déclarer ? ») au lieu d'être rangés dans
  // « Documents et réglages » — les mêmes cartes, rendues à UN seul endroit.
  const profilF = useProfilFiscal();
  const exportDevant = !!profilF.exportEnAvant;
  // (9 nov., lot B) ⌘K « Exporter pour mon comptable » : la carte est MONTRÉE (repli ouvert,
  // défilée, « Préparer » au focus) — rien n'est lu ni exporté avant son clic.
  React.useEffect(() => {
    const montrer = () => {
      if (!DEMANDE_COMMANDE.export || Date.now() - DEMANDE_COMMANDE.export > 30000) return;
      if (allerVue) allerVue('declarer');
      let essais = 0;
      const viser = () => {
        const c = document.querySelector('[data-export-comptable]');
        if (!c) { if (++essais < 100) setTimeout(viser, 100); return; }
        // Rangée dans « Documents et réglages » (replié) : le repli s'ouvre (son `onToggle` suit).
        const d = c.closest('details'); if (d && !d.open && ++essais < 100) { d.open = true; setTimeout(viser, 60); return; }
        // (11 nov., restes) La carte existe AVANT d'être affichée : « Déclarer » est encore `hidden` tant
        // que `allerVue` n'a pas rendu — un focus sur un bouton invisible échoue sans rien dire, et la
        // demande était effacée (banc annuler-commandes K5). On attend qu'elle ait une boîte à l'écran.
        if (!c.getClientRects().length && ++essais < 100) { setTimeout(viser, 60); return; }
        DEMANDE_COMMANDE.export = 0;
        try { c.scrollIntoView({ block: 'center' }); } catch (_) {}
        const b = c.querySelector('[data-export-preparer]'); try { if (b) b.focus({ preventScroll: true }); } catch (_) {}
      };
      setTimeout(viser, 0);
    };
    montrer();
    window.addEventListener('vrm:export-comptable', montrer);
    return () => window.removeEventListener('vrm:export-comptable', montrer);
  }, [exportDevant]);

  // (3 nov.) La photo du ticket : réduite dans le navigateur, puis le montant lu
  // DANS la page (gratuit, local) s'il est lisible et que le champ est vide.
  const choisirTicket = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    const b64 = await compressImage(f, 1100, 0.7);
    if (!b64) { setDErr(tr('compta.photoPuEtre')); return; }
    setDPhoto(b64); setDErr('');
    if (String(dMntRef.current || '').trim()) return;
    setDLu('lecture');
    const c = montantDuTicket(await texteDuTicket(b64));
    if (c != null && !String(dMntRef.current || '').trim()) { setDMnt(texteMontantSaisie(c)); setDLu('lu'); } else setDLu('');
  };
  const [dEnvoi, setDEnvoi] = React.useState(false);
  const ajouterDepense = async () => {
    if (dEnvoi) return;
    const m = parseMontant(dMnt);
    if (!dLib.trim() && !dPhoto) { setDErr(tr('compta.disDeuxMots')); return; }
    if (!m) { setDErr(tr('compta.montantDoitEtre')); return; }
    setDErr('');
    const id = rCompId();
    let ticket = false;
    if (dPhoto) { setDEnvoi(true); ticket = await ecrireTicket(id, dPhoto); setDEnvoi(false); }
    const libelle = dLib.trim() || dCat;
    majFraiche((cur) => ({ ...cur, depenses: [{ id, date: dDate || auj, libelle, cat: dCat, montant: m, ...(ticket ? { ticket: true } : {}) }, ...((cur && cur.depenses) || [])] }));
    if (dPhoto && !ticket) toast(tr('compta.depenseAjouteePhoto', { fmt: String(fmt(m)) }));
    else toast(tr('compta.depenseAjoutee', { fmt: String(fmt(m)) }));
    setDLib(''); setDMnt(''); setDCat(COMPTA_CATS[0]); setDDate(auj); setDPhoto(null); setDLu(''); setOuvert('');
  };
  // (21 nov., lot transp-depenses) « + DÉPENSE » EN DEUX TOUCHERS (src/natif/ecrans/DepensesMois.jsx) : la forme et
  // l'écriture viennent de src/depensesRapides.js ; la ligne écrite est `vrm_compta` (la même que ce formulaire, la même
  // règle des charges : `comptaChargesMois`). Le nuage pas arrivé, ou la ligne illisible ⇒ RIEN n'est écrit, c'est dit.
  // La photo du ticket a sa ligne (`ecrireTicket`), rangée sans lecture (§2.9).
  // (15 déc., lot stats-achats-2) « Dépense » du « + » (src/App.jsx `ouvrirDepenseDepuisPlus`) : la demande posée il y a moins de 15 s
  // ouvre la feuille au montage ; prise une fois (le signal qui suit, déjà ouverte, ne change rien).
  const demandeEnAttente = () => { try { const t = Number(window.__vrmDepenseDemandee) || 0; window.__vrmDepenseDemandee = 0; return t && Date.now() - t < 15000 ? Date.now() : 0; } catch (_) { return 0; } };
  const [demandeRapide, setDemandeRapide] = React.useState(demandeEnAttente);
  React.useEffect(() => { const f = () => { demandeEnAttente(); setDemandeRapide(Date.now()); }; window.addEventListener('vrm:depense-rapide', f); return () => window.removeEventListener('vrm:depense-rapide', f); }, []);
  // (29 déc., revue argent-resume n° 19) UN envoi à la fois : la photo du ticket part sur le réseau avant l'écriture ; un 2e toucher pendant
  // l'attente (rien ne bougeait) écrivait une 2e dépense sous un autre id — les charges du mois comptées deux fois.
  const envoiDepense = React.useRef(false);
  const enregistrerRapide = async ({ id, cat, montant: mt, date, note, photo }) => {
    if (!isCloudReady()) return { ok: false, raison: 'pas-lu' };
    if (envoiDepense.current) return { ok: false, raison: 'encours' };
    const nid = id || rCompId();
    const f = nouvelleDepense({ id: nid, cat, montant: mt, date, note });
    if (!f.ok) return f;
    envoiDepense.current = true;
    try { return await enregistrerDepense(id, nid, f, photo); } finally { envoiDepense.current = false; }
  };
  const enregistrerDepense = async (id, nid, f, photo) => {
    const ticket = photo ? await ecrireTicket(nid, photo) : false;
    const d = { ...f.d, ...(ticket ? { ticket: true } : {}) };
    const geste = id ? { type: 'modifier', id, champs: { date: d.date, libelle: d.libelle, cat: d.cat, montant: d.montant, ...(ticket ? { ticket: true } : {}) } } : { type: 'ajouter', d };
    const r = ecrireDepense({ pret: isCloudReady, lire: lireComptaPourEcrire, ecrire: (v) => { save('vrm_compta', v); setData({ ...COMPTA_DEFAUT, ...v }); } }, geste);
    if (r.ok) toast(tr(id ? 'dep.toast.modifiee' : 'dep.toast.ajoutee', { m: String(fmt(d.montant)), cat: tr('dep.cat.' + idCat(d.cat)) }) + (photo && !ticket ? ' · ' + tr('dep.toast.sansPhoto') : ''));
    return r;
  };
  const voirTicket = async (d) => {
    const src = await lireTicket(d.id);
    if (!src) { toast(tr('compta.ticketPuEtre')); return; }
    setTicketVu({ titre: d.libelle, src });
  };
  const ajouterPack = () => {
    const m = parseMontant(pMnt); if (!m) return;
    maj({ ...data, packs: [{ id: rCompId(), plateforme: pPlat, compte: pCpt.trim(), montant: m, date: pDate || auj }, ...packs] });
    toast(tr('compta.packAjoute', { fmt: String(fmt(m)) }));
    setPCpt(''); setPMnt(''); setPDate(auj); setOuvert('');
  };
  // Un abonnement mal saisi n'est pas ajouté, et on DIT pourquoi (jamais en silence).
  const ajouterAbonnement = () => {
    const m = parseMontant(aMnt);
    if (!aLib.trim()) { setAErr(tr('compta.donneLuiNom')); return; }
    if (!m) { setAErr(tr('compta.montantDoitEtre2')); return; }
    if (!ymCompta(aDeb)) { setAErr(tr('compta.fautDateDebut')); return; }
    if (aFin && aFin < aDeb) { setAErr(tr('compta.dateFinAvant')); return; }
    maj({ ...data, abonnements: [{ id: rCompId(), libelle: aLib.trim(), montant: m, periode: aPer === 'an' ? 'an' : 'mois', debut: aDeb, fin: aFin || '' }, ...abonnements] });
    toast(tr('compta.abonnementAjoute', { trim: String(aLib.trim()) }));
    setALib(''); setAMnt(''); setAPer('mois'); setADeb(auj); setAFin(''); setAErr(''); setOuvert('');
  };
  // (1er nov.) Le « × » d'une ligne supprimait la dépense d'un toucher, sans
  // demander ni rien dire ; « Arrêter » terminait un abonnement de même. Les
  // deux DEMANDENT (en nommant la ligne) puis disent ce qui est fait.
  // L'écriture part de l'état le plus frais (la confirmation est asynchrone).
  const majFraiche = (f) => setData((cur) => { const next = f(cur); try { save('vrm_compta', next); } catch (_) {} return next; });
  const nomLigneCompta = (cle, x) => !x ? '' : cle === 'packs' ? `Pack ${x.plateforme || ''}`.trim() : String(x.libelle || '');
  const terminerAbonnement = async (id) => {
    const a = abonnements.find((x) => x.id === id);
    if (!(await askConfirm({ title: `Arrêter « ${nomLigneCompta('abonnements', a)} » ?`, desc: tr('compta.moisCoursReste'), ok: 'Arrêter', cancel: 'Annuler' }))) return;
    majFraiche((cur) => ({ ...cur, abonnements: (cur.abonnements || []).map(x => x.id === id ? { ...x, fin: auj } : x) }));
    toast(tr('compta.abonnementArreteMois'));
  };
  // (24 déc., compta-juste-2, 154) « Nouveau prix » : SON prix et SON mois de départ ; les mois d'avant gardent l'ancien tarif
  // (src/tarifsAbonnements.js). Écrit sur l'état le plus frais (`majFraiche`), rien de deviné.
  const nouveauPrixAbonnement = async (id) => {
    const a = abonnements.find((x) => x.id === id); if (!a) return;
    const m = await askText({ title: tr('cj2.abo.montantQ', { nom: nomLigneCompta('abonnements', a) }), value: String(a.montant == null ? '' : a.montant).replace('.', ','), inputMode: 'decimal' });
    if (m == null) return;
    const depuis = await askText({ title: tr('cj2.abo.depuisQ'), value: auj.slice(0, 7) });
    if (depuis == null) return;
    if (!avecNouveauTarif(a, { depuis: String(depuis).trim(), montant: String(m).trim() })) { toast(tr('cj2.abo.refuse'), 'err'); return; }
    majFraiche((cur) => ({ ...cur, abonnements: (cur.abonnements || []).map((x) => (x.id === id ? (avecNouveauTarif(x, { depuis: String(depuis).trim(), montant: String(m).trim() }) || x) : x)) }));
    toast(tr('cj2.abo.fait', { nom: nomLigneCompta('abonnements', a), prix: fmt(Number(String(m).replace(',', '.'))), mois: String(depuis).trim() }));
  };
  // (10 nov., lot Y) Supprimer = à la corbeille 30 jours : la pilule dit « Mis à la corbeille » et offre
  // « Annuler » 5 s ; Paramètres → Corbeille la restaure ensuite. Le ticket n'est vidé qu'à la purge.
  const retirer = (cle, id) => {
    const rangee = load('vrm_compta', null);
    const L = (rangee && Array.isArray(rangee[cle]) ? rangee[cle] : data[cle]) || [];
    const i = L.findIndex((y) => y && y.id === id); const x = i >= 0 ? L[i] : null;
    if (!x) return;
    gesteCorbeille({ type: cle === 'depenses' ? 'depense' : cle === 'packs' ? 'pack' : cle === 'abonnements' ? 'abonnement' : 'cout', libelle: nomLigneCompta(cle, x),
      lignes: cle === 'depenses' && x.ticket ? [idTicket(id)] : [],
      morceaux: [{ k: 'vrm_compta', type: 'element', sous: cle, idCle: 'id', id, index: i, avant: x }] }, { vrm_compta: setData });
  };
  // Export CSV des charges pour le comptable (date · type · libellé · montant).
  const exporterCharges = () => {
    const e = (v) => `"${sansFormule(v).replace(/"/g, '""')}"`;
    const L = [[`Charges ${annee}`], [], ['Date', 'Type', 'Libelle', 'Montant']];
    depenses.filter(d => cetteAnnee(d.date)).forEach(d => L.push([d.date ? d.date.split('-').reverse().join('/') : '', 'Depense' + (d.cat ? ' (' + d.cat + ')' : ''), d.libelle || '', (Number(d.montant) || 0).toFixed(2)]));
    packs.filter(p => cetteAnnee(p.date)).forEach(p => L.push([p.date ? p.date.split('-').reverse().join('/') : '', 'Pack / option', `${p.plateforme || ''}${p.compte ? ' ' + p.compte : ''}`, (Number(p.montant) || 0).toFixed(2)]));
    charges.aboLignes.forEach(x => L.push([x.a.debut ? x.a.debut.split('-').reverse().join('/') : '', `Abonnement x${x.n} echeance${x.n > 1 ? 's' : ''}`, x.a.libelle || '', x.total.toFixed(2)]));
    fixes.forEach(f => L.push(['', `Cout fixe x${moisEcoules} mois`, f.libelle || '', ((Number(f.montant) || 0) * moisEcoules).toFixed(2)]));
    L.push(['', '', 'TOTAL', chargesAnnee.toFixed(2)]);
    const csv = L.map(r => r.map(e).join(';')).join('\n');
    try {
      const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `charges-${annee}.csv`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (_) {}
  };

  // (10 nov., Argent) La rangée « Factures — N reçues » qui menait à l'écran Factures est
  // retirée : Factures est un segment d'Argent, la liste elle-même s'y lit.

  // ── Palette d'écran (§7 : neutre partout, UN accent rare) ──────────────────
  const inp = { border: `1px solid ${C.border}`, background: C.bg, color: C.text, borderRadius: 12, padding: '9px 11px', fontSize: 15, fontFamily: 'inherit', minWidth: 0, outline: 'none', boxSizing: 'border-box', minHeight: 44 };
  const btnAdd = { border: 'none', background: C.accent, color: C.onAccent || '#fff', borderRadius: 12, padding: '9px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0, minHeight: 44 };
  const formBox = { padding: '12px 16px 14px', borderTop: `1px solid ${C.border}`, display: 'flex', flexDirection: 'column', gap: 8 };
  const lab = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, color: C.muted, flex: '1 1 140px', minWidth: 0 };
  const pastille = (actif) => ({ border: `1px solid ${actif ? C.text : C.border}`, background: actif ? C.text : 'transparent', color: actif ? C.card : C.text, borderRadius: 999, padding: '6px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', minHeight: 44 });
  // Section et Ligne vivent HORS du composant : définies ici, elles changeaient
  // d'identité à chaque rendu et React remontait leurs champs — le curseur
  // sautait à chaque lettre tapée.
  const Ligne = ComptaLigne, Section = ComptaSection;
  const vide = (txt) => <div className="vrm-set-ligne"><span className="vrm-set-lib"><small style={{ color: C.muted, marginTop: 0 }}>{txt}</small></span></div>;
  const listeBox = (items) => items;
  const dateFr = (s) => String(s || '').split('-').reverse().join('/');
  // (16 oct.) Un LIEN dans une phrase, pas un bouton : la règle des boutons
  // (hauteur plancher au doigt) étirait la ligne qui le portait — un
  // interligne de ~2 dans le paragraphe du résultat.
  const lienBtn = (txt, tab, fs = 13) => <a href={`?tab=${tab}`} onClick={(e) => { e.preventDefault(); if (onNav) onNav(tab); }} style={{ color: C.accentTexte, fontWeight: 600, cursor: 'pointer', fontSize: fs, textDecoration: 'none' }}>{txt}</a>;

  // (30 oct.) « Se calcule dans Ventes » était écrit ~9 fois sur cet écran : la cause
  // se dit UNE fois ici, avec le geste ; les cartes ne gardent que « — ».
  const ligneComptaPub = useLigneUrssaf();
  const pasLusPro = useComptesPasLus(accounts, panelOff);
  // (24 nov., livrable-2) « Pas encore calculé · Ouvrir Ventes » seulement quand c'est VRAI : pas tant que la coque lit ses
  // ventes ou que Ventes prépare la publication (src/preparations.js) — le même état que les chiffres (useSourcesCarte).
  const prepPubArgent = useEnPreparation(CLES_PUB_ARGENT);
  const pubEnLecture = !ligneComptaPub && (!liveStats || !Array.isArray(liveStats.venduLignes) && !liveStats.venduPasSu || prepPubArgent.has('vinted_urssaf_mois'));
  const designV2 = useDesignV2();
  // (9 déc., vendeur eBay seul) Sans Vinted dans SES plateformes, « ce calcul part de tes ventes Vinted » est faux : le
  // calcul part de ses ventes eBay (ou d'un autre site) ; la cause dite est celle de tout le monde (Ventes pas encore ouvert).
  const profilArgent = useProfilVendeur();
  const sansVintedArgent = Array.isArray(profilArgent.plateformes) && !profilArgent.plateformes.includes('vinted');
  const sansCompteVinted = comptesLus && Array.isArray(accounts) && accounts.length === 0 && !sansVintedArgent;
  const aucunCpt = useAucunCompte();   // (10 déc., bugs iPhone) aucun compte relié sur aucun site : l'état vide v4 au téléphone
  // L'état vide n'existe que dans la vue v2/v4 (ArgentMoisV2) : ailleurs, le paragraphe « aucun compte relié » reste la cause dite.
  // (12 déc., premier-contact) Aussi à l'ordinateur : « Ce calcul part de tes ventes Vinted » + « Ouvre Ventes une fois » ne disaient
  // pas quoi faire à un compte neuf ; l'état vide v4 (un titre, une ligne, LE plein « Relier un compte ») partout.
  const videCompte = designV2 && aucunCpt === true;
  // (24 déc., nouvel-utilisateur) Des comptes mais RIEN DE LU (src/rienLu.js, PROUVÉ) : « Ouvre Ventes une fois » (12 phrases) ne
  // disait pas la vraie cause — il n'y a encore rien à calculer. UN état clair à la place, et LE geste (Brancher · Ouvrir Vinted).
  const rienLuArgent = useRienLu();
  const gesteRienLu = useGesteRienLu(onNav || null);
  const videRien = designV2 && !videCompte && rienLuArgent === true;
  // (14 déc., chiffres-coherents — audit visuel #27, CLS Déclarer 0,50 à l'ordinateur) À Factures, la liste (src/ecrans/Compta.jsx
  // `Invoices`, montée À CÔTÉ) est posée AU-DESSUS de cette page ; en la quittant, la même page remontait de 900 px dans la même
  // image. Une page neuve quand on entre ou sort de Factures (`key`) : elle APPARAÎT à sa place, elle ne saute pas.
  return (
    <div key={vue === 'factures' ? 'factures' : 'argent'} className="vrm-finance-page vrm-fu-ecran vrm-argent" data-espace="argent" data-argent-ecran={vue} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* (10 nov., Argent) Statistiques et Comptabilité en UN endroit (src/argent.js) : le titre
          « Argent » et ses quatre segments. Chaque segment montre SES cartes ; les autres restent
          montées (`hidden` : mêmes lectures, mêmes états, mêmes data-*), jamais supprimées. */}
      {vue !== 'factures' ? <ScreenHead titreCoque icon="euro" title={L.argent} phrase="compta" sous={argentNav} desc={tr('ta17.argentDesc')} /> : null}
      {vue !== 'factures' ? <PaysAuBonMoment range={load(CLE_PAYS, null)} meta={AUTH.user && AUTH.user.user_metadata ? AUTH.user.user_metadata.pays : null} creeLe={AUTH.user ? AUTH.user.created_at : null} devine={paysDevine()} poser={(v) => (v ? save(CLE_PAYS, v) : false)}/> : null}
      {vue !== 'factures' ? <PlaceRobot ecran="compta"/> : null}
      {/* (23 nov., revue UX #15) Sur « Mois », la carte du reçu dit elle-même « Reçu en novembre : ouvre Ventes › » (une ligne ambre) : pas deux fois. */}
      {/* (12 déc., revue d'Argent) Au téléphone, Déclarer dit lui-même pourquoi et porte LE geste (DeclarerV4) : pas deux fois. */}
      {vue !== 'factures' && !videCompte && !videRien && (vue !== 'resume' || sansCompteVinted) && !(vue === 'declarer' && (telV4 || pasLusPro.length) && !sansCompteVinted) && !ligneComptaPub && !pubEnLecture && <div data-compta-pas-calcule="" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 14px', borderRadius: 12, background: 'var(--vrm-b-teinte)', fontSize: 13, color: C.text }}>
        {/* (2 nov.) Un compte neuf, sans compte Vinted : « ouvre Ventes » ne menait
            nulle part (Ventes n'a rien à publier). La cause vraie et son geste —
            seulement quand la liste des comptes est LUE (pas su ≠ aucun). */}
        {sansCompteVinted ? (<>
          <span style={{ flex: '1 1 220px' }} data-compta-sans-compte="">{tr('compta.calculPartVentes')}</span>
          <Bouton variante="discret" className="sb-lien" onClick={() => onNav && onNav('vintedaccounts')}>{tr('compta.relierMonCompte')}</Bouton>
        </>) : pasLusPro.length ? (<>
          <span style={{ flex: '1 1 220px' }} data-compta-comptes-paslus={String(pasLusPro.length)}>{tr('dg.comptes.titre', { n: pasLusPro.length, comptes: pasLusPro.join(', ') })}</span>
          <a className="sb-lien" href="https://www.vinted.fr" target="_blank" rel="noopener noreferrer">{tr('dg.g.ouvrirVinted')}</a>
        </>) : (<>
        <span style={{ flex: '1 1 220px' }}>{tr('stats.encoreCalcule')}</span>
        <Bouton variante="discret" className="sb-lien" onClick={() => onNav && onNav('ventes')}>{tr('compta.ouvrirVentes')}</Bouton>
        </>)}
      </div>}
      <div className="vrm-argent-partie" data-argent-vue="resume" hidden={vue !== 'resume'}>
        {/* (17 nov., nouveau design · phase 2) Allumé : « Mois » (src/designV2/ArgentMois.jsx) à la place des réponses, de
            « À venir » et des six mois — qui restent MONTÉS, cachés (mêmes lectures, mêmes data-*). Éteint : rien ne change. */}
        {/* (10 déc., bugs iPhone) Au téléphone (v4), « À régler · N » n'est plus posé AU-DESSUS d'Argent : arrivé après la publication
            d'Aujourd'hui, il poussait tout l'écran de 72 px (et sa gouttière de 38 n'était pas celle de la v4). Il est dans le « ⋯ »
            d'Argent, comme « À régler et retours » de Ventes ; ordinateur et iPad : inchangé. */}
        {designV2 && !telV4 ? <ARegler onglet="argent" Icon={Icon}/> : null}
        {designV2 ? <ArgentMoisV2 aRegler={telV4 ? <ARegler onglet="argent" Icon={Icon} ouvertDefaut/> : null} sansCompte={videCompte ? <VideV4 titre={tr('v4.vide.compte.titre')} ligne={tr('v4.vide.compte.ligne')} bouton={tr('commun.relierCompte')} icone={<Icon name="link" size={19}/>} onClick={onNav ? () => onNav('messites') : null} attrs={{ 'data-v4-vide': 'sans-compte' }}/>
          : videRien ? (() => { const g = texteGesteRienLu(gesteRienLu.cle); return <VideV4 titre={tr('v4.vide.rienLu.titre')} ligne={tr(g.ligne)} bouton={tr(g.bouton)} icone={<Icon name={g.icone} size={19}/>} onClick={gesteRienLu.faire} attrs={{ 'data-v4-vide': 'rien-lu', 'data-v4-rien-lu-geste': gesteRienLu.cle }}/>; })() : null} liveStats={liveStats} onNav={onNav} lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} comptesLus={comptesLus}
          depenses={<DepensesMois etat={nuagePret ? 'lu' : 'encours'} moisLong={new Date().toLocaleDateString(localeCourante(), { month: 'long' })} chargesMois={{ total: chargesMois }}
          lignes={depensesDuMois(data, moisCle)} montant={fmt} onEnregistrer={enregistrerRapide} onRetirer={(id) => retirer('depenses', id)} onPhoto={(f) => compressImage(f, 1100, 0.7)} ouvrirDemande={demandeRapide}
          jamais={nuagePret && comptaVide(data)} onAucune={() => repondreSansDepenses(data, maj)}/>}/> : null}
        {/* (13 déc., lot compta-estimation — décision de Julien) Chaque année : son reçu, la part ESTIMÉE (ventes finalisées pas encore
            datées, placées au mois de leur vente) et où en est la lecture des dates (src/composants/CaParAnnee.jsx). */}
        {/* (27 déc., Julien : « beaucoup plus simple ») Les années et les analyses, derrière « Plus d'analyses ». */}
        {videCompte ? null : <Plus nom="analyses" ouvrir={tr('q4.plusAnalyses')} fermer={tr('q4.moinsAnalyses')}>
        <CaParAnnee/>
        {/* (23 déc., lot argent-analyses — Julien : « beaucoup plus d'analyses poussées, bien encadré ») La section « Analyses » :
            une carte par question (panier moyen, bénéfice par article, stock, rotation, offres, jours, sites, pays eBay), sur les
            règles existantes (src/argent/analyses.js). Chargée à part, sous la ligne de flottaison. */}
        {videCompte || videRien ? null : <React.Suspense fallback={null}><AnalysesArgentLazy liveStats={liveStats} ebayCommandes={ebayCommandes} onNav={onNav}/></React.Suspense>}
        </Plus>}
        {(() => { const anciens = (<>
        {/* Les quatre réponses : vendu, reçu, bénéfice, à déclarer. Toucher = le détail. */}
        <ArgentQuestions liveStats={liveStats} onNav={onNav} allerVue={allerVue} />
        {/* (15 nov.) L'argent à venir, en résumé : un toucher ouvre son écran (src/ArgentAVenirEcran.jsx). */}
        <AVenirArgent liveStats={liveStats}/>
      {/* (2 nov., style « Fusion ») L'anneau et les six mois — des parts et des hauteurs, aucun montant redit. */}
      <ComptaFusion compta={data} onNav={onNav}/>
        </>); return designV2 ? <div className="v2-cache-ancienne" hidden style={{ display: 'none' }}>{anciens}</div> : anciens; })()}
        {/* (10 déc., bugs iPhone) Nouveau vendeur sans compte (téléphone) : l'état vide seul ; les rapports, vides, restent montés et cachés. */}
        <section id="compta-detail" className="vrm-compta-q" data-compta-q="detail" data-compta-cache={videCompte ? '' : undefined} style={{ scrollMarginTop: 72 }}>
          <div className="vrm-compta-q-tete">
            <h2 className="vrm-compta-question" data-compta-question="detail">{tr('compta.detail')}</h2>
          </div>
          <div className="vrm-compta-replis">
            {/* (1er déc., lot argent-simple — Julien : « simple mais beau ») Les huit rapports en TROIS rangées : ce que tu gagnes
                et reçois, tes frais, les rapports à partager. Les mêmes cartes, montées dedans (`ouvrirRepliCompta` ouvre le groupe). */}
            <ComptaRepli id="compta-groupe-gains" titre={tr('ars.gr.gains')} resume={tr('ars.gr.gainsSous')} attrs={{ 'data-compta-groupe': 'gains' }}>
            <div className="vrm-compta-replis vrm-compta-sous-replis">
            {/* (10 nov.) Le bénéfice ligne par ligne : son chiffre est en tête (widget « Bénéfice »), son calcul ici. */}
            <ComptaRepli id="compta-benefice" titre={tr('compta.benefice')} resume={tr('rvr.rep.benefice')}>
      <BeneficeCompta compta={data} onNav={onNav} sansCompte={comptesLus && Array.isArray(accounts) && accounts.length === 0}
        onSansDepenses={() => repondreSansDepenses(data, maj)}
        onAjouterDepense={() => { ouvrirRepliCompta('compta-charges'); setOuvert('dep'); setVersDepense((n) => n + 1); }} />
            </ComptaRepli>
          <ComptaRepli id="compta-ca" titre={tr('per.ca.titre')} resume={tr('per.ca.resume')}>
            <CaParPeriodeCarte dansRepli lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />
          </ComptaRepli>
          <ComptaRepli id="compta-delai" titre={tr('compta.delaiPaiement')} resume={tr('compta.r.delai')}>
            <DelaiPaiementCarte lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />
          </ComptaRepli>
          {/* (4 nov.) Le porte-monnaie de chaque compte Vinted, LU par l'extension (jamais déduit des ventes). */}
          <ComptaRepli id="compta-porte-monnaie" titre={tr('compta.porteMonnaie')} resume={tr('rvr.rep.porte')}>
            <PorteMonnaieCompta accounts={accounts} panelOff={panelOff}/>
          </ComptaRepli>
            </div>
            </ComptaRepli>
            <ComptaRepli id="compta-groupe-frais" titre={tr('ars.gr.frais')} resume={tr('ars.gr.fraisSous')} attrs={{ 'data-compta-groupe': 'frais' }}>
            <div className="vrm-compta-replis vrm-compta-sous-replis">
          <ComptaRepli id="compta-charges" titre={tr('compta.depenses2')} resume={(depenses.length || abonnements.length || packs.length || fixes.length)
              ? [depenses.length ? `${depenses.length} dépense${depenses.length > 1 ? 's' : ''}` : null, abonnements.length ? `${abonnements.length} abonnement${abonnements.length > 1 ? 's' : ''}` : null, packs.length ? `${packs.length} pack${packs.length > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ')
              : tr('compta.r.chargesVide')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Deux repères : le mois et l'année (les data-compta-kpi restent ; l'abonnement
                du mois n'est plus redit en tête : il est sur sa ligne, juste en dessous). */}
            <section className="vrm-set-groupe vrm-compta-groupe" data-compta-depenses="" style={{ margin: 0 }}>
              <div className="vrm-set-liste" style={{ background: C.card, border: `1px solid ${C.border}`, '--vrm-set-filet': C.border }}>
                <span hidden data-compta-kpi="abo" data-eur={String(Math.round(chargesDuMois.abo * 100) / 100)} />
                {[
                  { k: 'mois', l: tr('per.dep.mois'), v: chargesMois, s: tr('per.dep.moisSous') },
                  { k: 'annee', l: tr('per.dep.annee', { a: String(annee) }), v: chargesAnnee, s: tr('per.dep.anneeSous') },
                ].map((x) => (
                  <div key={x.k} className="vrm-set-ligne" data-compta-kpi={x.k} data-eur={String(Math.round(x.v * 100) / 100)}>
                    <span className="vrm-set-lib"><b style={{ color: C.text }}>{x.l}</b><small style={{ color: C.muted }}>{x.s}</small></span>
                    <span className="vrm-display" style={{ fontSize: 15, fontWeight: 600, color: C.text, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{fmt(x.v)}</span>
                  </div>
                ))}
                {chargesAnnee > 0 && (
                  <button type="button" className="vrm-set-ligne" onClick={exporterCharges}>
                    <span className="vrm-set-lib"><b style={{ color: C.accentTexte, fontWeight: 600 }}>{trj('compta.exporterMesDepenses', { annee: annee })}</b></span>
                    <span className="vrm-set-chev" aria-hidden="true" style={{ color: C.muted }}><Icon name="save" size={16} /></span>
                  </button>
                )}
              </div>
            </section>
        <div className="vrm-compta-grille" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))', gap: 16, alignItems: 'start' }}>
          {/* DÉPENSES PONCTUELLES */}
          <Section data="depenses" titre={tr('compta.depenses3')} note="Emballage, fournitures, frais… tout ce que tu paies pour ton activité." total={null}>
            {depenses.length === 0 && ouvert !== 'dep'
              ? vide(tr('compta.notePremiereDepense'))
              : listeBox(depenses.map((d) => <Ligne key={d.id} attrs={{ 'data-depense': d.id, 'data-depense-ticket': d.ticket ? '1' : '' }} gauche={<><b style={{ color: C.text }}>{d.libelle}</b><small style={{ color: C.muted }}>{d.cat} · {dateFr(d.date)}</small></>} droite={fmt(d.montant)}
                  extra={d.ticket ? <button type="button" data-depense-voir-ticket="" aria-label={tr('compta.voirTicket', { libelle: String(d.libelle) })} onClick={() => voirTicket(d)} style={{ border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name="camera" size={18} /></button> : null}
                  onDel={() => retirer('depenses', d.id)} />))}
            {ticketVu && createPortal(<div className="vrm-photo-viewer" data-ticket-vu="" onClick={() => setTicketVu(null)} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setTicketVu(null); } }}>
              <FermeAuRetour fermer={() => setTicketVu(null)} />
              <div role="dialog" aria-modal="true" aria-label={tr('compta.ticket', { titre: String(ticketVu.titre) })} className="vrm-photo-panel" onClick={(e) => e.stopPropagation()}>
                <div><span>{ticketVu.titre}</span><button className="vrm-icon-control" type="button" aria-label={tr('compta.fermerTicket')} onClick={() => setTicketVu(null)}><Icon name="close" size={22} /></button></div>
                <img src={ticketVu.src} alt={tr('compta.ticket', { titre: String(ticketVu.titre) })} style={{ width: '100%', height: '100%', objectFit: 'contain', minHeight: 0 }} />
              </div>
            </div>, document.body)}
            <ComptaAjout ouvert={ouvert === 'dep'} onClick={() => basculer('dep')} libelle={tr('ta17.d.ajDepense')} data={{ 'data-dep-ouvrir': '' }} />
            {ouvert === 'dep' && <div style={formBox} data-dep-form>
              <div className="vrm-dep-ticket" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {dPhoto ? <img data-dep-ticket-apercu="" src={dPhoto} alt="" style={{ width: 56, height: 56, borderRadius: 12, objectFit: 'cover', flexShrink: 0, border: `1px solid ${C.border}` }} /> : null}
                <Bouton variante={dPhoto ? 'secondaire' : 'primaire'} icone="camera" data-dep-ticket="" onClick={() => ticketRef.current && ticketRef.current.click()} style={{ minHeight: 44 }}>{dPhoto ? tr('achats.changerPhoto') : tr('achats.photoTicket')}</Bouton>
                {dPhoto ? <Bouton variante="discret" data-dep-ticket-retirer="" onClick={() => { setDPhoto(null); setDLu(''); }}>{tr('achats.retirer')}</Bouton> : null}
                <input ref={ticketRef} data-dep-ticket-fichier="" type="file" accept="image/*" capture="environment" onChange={choisirTicket} style={{ display: 'none' }} />
              </div>
              <div style={{ fontSize: 13, color: C.muted }}>{tr('compta.quoi')}</div>
              <div role="radiogroup" aria-label={tr('compta.categorie')} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {DEPENSE_CATS.map((c) => <button key={c.k} type="button" role="radio" aria-checked={dCat === c.k} data-dep-cat={c.k} onClick={() => { setDCat(c.k); setDErr(''); }} style={pastille(dCat === c.k)}>{tr('dep.cat.' + c.id)}</button>)}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <label style={{ ...lab, flex: '2 1 180px' }}>{tr('compta.asPaye')}
                  <input type="text" placeholder={tr('compta.ex', { ex: String((DEPENSE_CATS.find((c) => c.k === dCat) || DEPENSE_CATS[DEPENSE_CATS.length - 1]).ex) })} data-dep-libelle value={dLib} onChange={e => { setDLib(e.target.value); setDErr(''); }} onKeyDown={e => { if (e.key === 'Enter') ajouterDepense(); }} style={{ ...inp, width: '100%' }} />
                </label>
                <label style={{ ...lab, flex: '0 1 110px' }}>{tr('ventes.montant')}
                  <input type="text" inputMode="decimal" placeholder={dLu === 'lecture' ? '…' : '0,00\u00a0€'} data-dep-montant data-dep-montant-lu={dLu} value={dMnt} onChange={e => { setDMnt(e.target.value); setDErr(''); setDLu(''); }} onKeyDown={e => { if (e.key === 'Enter') ajouterDepense(); }} style={{ ...inp, width: '100%' }} />
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <label style={lab}>{tr('compta.paye')}
                  <input type="date" value={dDate} onChange={e => setDDate(e.target.value)} data-dep-date style={{ ...inp, width: '100%' }} />
                </label>
                <button type="button" onClick={ajouterDepense} data-dep-ajouter disabled={dEnvoi} style={btnAdd}>{dEnvoi ? '…' : tr('stock.ajouter')}</button>
              </div>
              {dErr && <div data-dep-erreur style={{ fontSize: 13, color: C.warn }}>{dErr}</div>}
            </div>}
          </Section>

          {/* ABONNEMENTS RÉCURRENTS */}
          <Section data="abonnements" titre={tr('compta.abonnements')} note="Logiciels et services qui reviennent tout seuls : comptés à chaque échéance (une échéance compte dès le début de son mois), jamais dans ton CA."
            total={null}>
            {abonnements.length === 0 && ouvert !== 'abo' ? vide(tr('compta.abonnementVrmCanva')) : null}
            {abonnements.length > 0 && listeBox(abonnements.map((a) => {
                const ech = echeancesAbonnement(a, moisCle);
                const cumul = chargeDesEcheances(a, ech);   // (24 déc., 154) chaque échéance à SON tarif
                const tarifsA = tarifsLus(a);
                const pasEncore = ymCompta(a.debut) > moisCle;
                const fini = a.fin && ymCompta(a.fin) < moisCle;
                return (
                    <Ligne key={a.id} attrs={{ 'data-abo': a.libelle, 'data-abo-cumul': String(Math.round(cumul * 100) / 100), 'data-abo-echeances': ech.length }}
                      gauche={<><b style={{ color: C.text }}>{a.libelle}</b>
                        <small style={{ color: C.muted }}>
                          {pasEncore ? tr('compta.commence', { dateFr: String(dateFr(a.debut)) }) : tr('compta.depuis', { dateFr: String(dateFr(a.debut)) })}{a.fin ? ` · ${fini ? 'terminé' : 'jusqu’au'} ${dateFr(a.fin)}` : ''}
                          {!pasEncore && tr('compta.echeancesTout', { n: String(ech.length), fmt: String(fmt(cumul)) })}
                          {tarifsA.length > 1 ? <span data-abo-tarifs={String(tarifsA.length)}>{' · '}{tr('cj2.abo.tarifs', { liste: tarifsA.map((t) => `${fmt(t.montant)} (${t.depuis})`).join(', ') })}</span> : null}
                        </small></>}
                      droite={fmt(a.montant) + (a.periode === 'an' ? ' /an' : ' /mois')}
                      extra={!a.fin && !pasEncore ? <span style={{ display: 'flex', gap: 6, flexShrink: 0 }}><Bouton variante="secondaire" taille="petit" data-abo-prix="" onClick={() => nouveauPrixAbonnement(a.id)} style={{ flexShrink: 0 }}>{tr('cj2.abo.nouveauPrix')}</Bouton><Bouton variante="secondaire" taille="petit" data-abo-arreter="" onClick={() => terminerAbonnement(a.id)} title={tr('compta.arreteMoisCi')} style={{ flexShrink: 0 }}>{tr('compta.arreter')}</Bouton></span> : null}
                      onDel={() => retirer('abonnements', a.id)} />
                );
              }))}
            <ComptaAjout ouvert={ouvert === 'abo'} onClick={() => basculer('abo')} libelle={tr('ta17.d.ajAbo')} data={{ 'data-abo-ouvrir': '' }} />
            {ouvert === 'abo' && <div style={formBox} data-abo-form>
            <div style={{ fontSize: 13, color: C.muted }}>{tr('compta.plusCourants')}</div>
            <div role="group" aria-label={tr('compta.abonnementsCourants')} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ABONNEMENTS_COURANTS.map((x) => <button key={x.nom} type="button" data-abo-courant={x.nom} aria-pressed={aLib === x.nom}
                onClick={() => { setALib(x.nom); if (x.prix) setAMnt(x.prix()); setAPer('mois'); setAErr(''); }} style={pastille(aLib === x.nom)}>{x.nom}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <label style={{ ...lab, flex: '2 1 170px' }}>{tr('stock.nom')}
                <input type="text" placeholder={tr('compta.exCanva')} data-abo-libelle value={aLib} onChange={e => { setALib(e.target.value); setAErr(''); }} onKeyDown={e => { if (e.key === 'Enter') ajouterAbonnement(); }} style={{ ...inp, width: '100%' }} />
              </label>
              <label style={{ ...lab, flex: '0 1 110px' }}>{tr('partout.part.prix')}
                <input type="text" inputMode="decimal" placeholder="0,00&nbsp;€" data-abo-montant value={aMnt} onChange={e => { setAMnt(e.target.value); setAErr(''); }} onKeyDown={e => { if (e.key === 'Enter') ajouterAbonnement(); }} style={{ ...inp, width: '100%' }} />
              </label>
              <label style={{ ...lab, flex: '1 1 140px' }}>{tr('compta.revient')}
                <select value={aPer} onChange={e => setAPer(e.target.value)} data-abo-periode style={{ ...inp, width: '100%' }}><option value="mois">{tr('compta.tousMois')}</option><option value="an">{tr('compta.tousAns')}</option></select>
              </label>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <label style={lab}>{tr('compta.depuis2')}
                <input type="date" value={aDeb} onChange={e => { setADeb(e.target.value); setAErr(''); }} data-abo-debut style={{ ...inp, width: '100%' }} />
              </label>
              <label style={lab}>{tr('compta.jusqu')} <span style={{ fontSize: 11 }}>{tr('compta.videContinue')}</span>
                <input type="date" value={aFin} onChange={e => { setAFin(e.target.value); setAErr(''); }} data-abo-fin style={{ ...inp, width: '100%' }} />
              </label>
              <button type="button" onClick={ajouterAbonnement} data-abo-ajouter style={btnAdd}>{tr('stock.ajouter')}</button>
            </div>
            {aErr && <div data-abo-erreur style={{ fontSize: 13, color: C.warn }}>{aErr}</div>}
            </div>}
          </Section>

        </div>
          </div>
          </ComptaRepli>
            <ComptaRepli id="compta-packs" titre={tr('compta.packsOptions')} resume={tr('compta.r.packs')}>
          <div className="vrm-compta-grille" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))', gap: 16, alignItems: 'start' }}>
            {/* PACKS ET OPTIONS PAYÉS (Leboncoin, eBay…) — § « packs de photos pris
                en compte du bénéfice ». ⚠️ Mesuré le 16 octobre : AUCUNE plateforme ne
                transmet à VRM ce que tu lui paies (ni pack, ni option, ni boost
                Leboncoin : aucune ligne captée). Un montant deviné serait un faux :
                seul ce qui est saisi ici compte. Les boosts Vinted, eux, se notent
                par annonce (champ « boost ») et sortent de la marge dans Statistiques. */}
            <Section data="packs" titre={tr('compta.packsOptionsFacultatif')} note={<>{tr('compta.rienObligatoireAs')} {lienBtn('Statistiques', 'dashboard')}.</>} total={packs.length ? somme(packs.filter(p => cetteAnnee(p.date)), x => x.montant) : null} totalSub={packs.length ? `en ${annee}` : null}>
              {packLbc && <div className="vrm-set-ligne" data-pack-lbc={packLbc.actif ? 'actif' : 'aucun'}>
                <span className="vrm-set-lib"><b style={{ color: C.text }}>{tr('compta.packPhotoLeboncoin')} {packLbc.actif ? 'pris' : 'aucun'}</b>
                  <small style={{ color: C.muted }}>{tr('compta.detecteExtension')}{packLbc.at && !isNaN(Date.parse(packLbc.at)) ? ` le ${new Date(packLbc.at).toLocaleDateString(localeCourante())}` : ''}{packLbc.actif ? tr('compta.prixTransmisAjoute') : ''}</small></span>
              </div>}
              {packs.length === 0 && ouvert !== 'pack'
                ? (packLbc ? null : vide(tr('compta.asAchetePack')))
                : listeBox(packs.map((p) => <Ligne key={p.id} gauche={<><b style={{ color: C.text }}>{p.plateforme}</b><small style={{ color: C.muted }}>{p.compte ? `${p.compte} · ` : ''}{dateFr(p.date)}</small></>} droite={fmt(p.montant)} onDel={() => retirer('packs', p.id)} />))}
              <ComptaAjout ouvert={ouvert === 'pack'} onClick={() => basculer('pack')} libelle={tr('ta17.d.ajPack')} data={{ 'data-pack-ouvrir': '' }} />
              {ouvert === 'pack' && <div style={formBox}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select value={pPlat} onChange={e => setPPlat(e.target.value)} aria-label={tr('compta.plateforme')} style={{ ...inp, flex: '1 1 130px' }}>{['Leboncoin', 'eBay', 'Vinted', 'Vestiaire', 'Autre'].map(p => <option key={p} value={p}>{p}</option>)}</select>
                  <input type="text" placeholder={tr('compta.compteFacultatif')} aria-label={tr('ventes.compte4')} value={pCpt} onChange={e => setPCpt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ajouterPack(); }} style={{ ...inp, flex: '1 1 150px' }} />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input type="date" value={pDate} onChange={e => setPDate(e.target.value)} aria-label={tr('compta.date')} style={{ ...inp, flex: '1 1 150px' }} />
                  <input type="text" inputMode="decimal" placeholder="€" aria-label={tr('ventes.montant')} value={pMnt} onChange={e => setPMnt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ajouterPack(); }} style={{ ...inp, width: 96 }} />
                  <button type="button" onClick={ajouterPack} style={btnAdd}>{tr('stock.ajouter')}</button>
                </div>
              </div>}
            </Section>

            {/* Les anciens COÛTS FIXES (sans date de début) : gardés tant qu'il en
                reste, comptés comme avant ; on n'en ajoute plus — un abonnement daté
                les remplace (rien n'est perdu, §4.11). */}
            {fixes.length > 0 && (
              <Section data="fixes" titre={tr('compta.coutsFixesSans')} note={`Comptés au tarif actuel × ${moisEcoules} mois depuis janvier. Pour un compte exact, recrée-les en abonnement avec leur date de début.`} total={fixesParMois} totalSub="par mois">
                {listeBox(fixes.map((f) => <Ligne key={f.id} gauche={<b style={{ color: C.text }}>{f.libelle}</b>} droite={fmt(f.montant) + ' /mois'} onDel={() => retirer('fixes', f.id)} />))}
              </Section>
            )}

              </div>
            </ComptaRepli>
            </div>
            </ComptaRepli>
            <ComptaRepli id="compta-groupe-rapports" titre={tr('ars.gr.rapports')} resume={tr('ars.gr.rapportsSous')} attrs={{ 'data-compta-groupe': 'rapports' }}>
            <div className="vrm-compta-replis vrm-compta-sous-replis">
          {/* (5 nov., chantier F) Le bilan du mois en une page, et le délai de paiement par site. */}
          <ComptaRepli id="compta-bilan" titre={tr('compta.bilanMois')} resume={tr('compta.r.bilan')}>
            <BilanMoisCarte liveStats={liveStats} compta={data} />
          </ComptaRepli>
          {/* (17 déc., recap-pdf-17dec) Le récap comptable d'une période (mois, trimestre, année), en PDF : la même feuille que le « ⋯ »
              d'Argent — ici aussi, parce qu'Argent ouvert depuis le Menu (barre avec eBay) n'a pas ce « ⋯ ». */}
          <ComptaRepli id="compta-recap-periode" titre={tr('rcp.entree')} resume={tr('rcp.resume')}>
            <RecapPeriodeCarte liveStats={liveStats} accounts={accounts} panelOff={panelOff}/>
          </ComptaRepli>
          {/* (11 nov., lot rapport-mois) Le rapport du mois en PDF, à partager. */}
          <ComptaRepli id="compta-rapport" titre={tr('compta.rapportMois')} resume={tr('rvr.rep.rapport')}>
            <RapportMoisCarte liveStats={liveStats} compta={data} panelOff={panelOff} accounts={accounts} />
          </ComptaRepli>
            </div>
            </ComptaRepli>
            {/* (17 déc., argent-fiche-achats) La place de « Partager mon mois » (src/natif/ecrans/ArgentV4.jsx `EntreePartageMois`) : la 4e rangée
                de CETTE liste, jamais une carte à part. Vide hors du Mois. */}
            <div className="vrm-compta-repli-slot" data-arg-partage-slot=""/>
          </div>
        </section>
        {/* (15 nov., lot argent-plus) Un seuil de l'année à 80 % ou 100 %, jusqu'à « Compris » (rien sinon).
            (1er déc., lot argent-simple) EN BAS : le chiffre du mois passe devant (Julien : « simple mais beau »). */}
        <AlertesSeuilsArgent />
      </div>

      <div className="vrm-argent-partie" data-argent-vue="declarer" hidden={vue !== 'declarer'}>
      {telV4 ? <section className="n-arg-v4dec" data-arg-v4dec="">
        {/* (17 déc., urssaf-accompagne) UNE rangée de navigation : avec le design de Julien (designV2), la tête d'Argent se tait au
            téléphone et les pilules « Mois · Année · Déclarer » sont la seule ; sans lui, la tête (Résumé · Statistiques · Déclarer ·
            Factures) est déjà là et les pilules la doubleraient. */}
        {/* (31 déc., dessin de Julien) « ‹ Cotisations » remplace les pilules au téléphone : le retour mène à Argent. */}
        {designV2Dec && etranger ? <PilulesArgentV4 valeur="declarer" onChange={(k) => { if (k !== 'declarer') retourArgentC(k); }}/> : null}
        {/* (24 déc., report dans le train) Hors de France, « Déclarer » montre SON pays (22 déc., international) : jamais le guide URSSAF. */}
        {etranger ? <DeclarerPays pays={paysC} ligne={ligneDeclPays} horsEuro={horsEuroPays}/> : <GuideDeclarerCompta accounts={accounts} panelOff={panelOff} retour={designV2Dec ? () => retourArgentC('mois') : null} onNav={onNav} montant={(x) => fmt(x)} ouvrirDetail={() => setDetailDecl(true)} ouvrirStatut={versStatutDecl}/>}
      </section> : null}
      {/* (17 déc., urssaf-accompagne) À l'ordinateur, le même guide en tête ; dessous, les documents et réglages (le détail). */}
      {!telV4 ? <section className="n-dg-ordi" data-dg-ordi="">
        {etranger ? <DeclarerPays pays={paysC} ligne={ligneDeclPays} horsEuro={horsEuroPays}/> : <GuideDeclarerCompta accounts={accounts} panelOff={panelOff} onNav={onNav} montant={(x) => fmt(x)} ouvrirDetail={versDetailDecl} ouvrirStatut={versStatutDecl}/>}
      </section> : null}
      {(() => { const avant = (<>
      <section id="compta-urssaf" className="vrm-compta-q" data-compta-q="declarer" data-cible="urssaf" style={{ scrollMarginTop: 72 }}>
        <div className="vrm-compta-q-tete">
          {/* (17 déc.) Le montant, ce qui manque, les cotisations, où et « J'ai déclaré » sont dans le guide : ici, le reste. */}
          <h2 className="vrm-compta-question" data-compta-question="declarer">{tr('dg.detail.titre')}</h2>
        </div>
        {/* (11 nov.) « Clôturer l'année » : de décembre à mai, la liste guidée (src/clotureAnnee.js, lecture et liens). */}
        {etranger ? null : <ClotureAnnee portes={{ ...portesCloture({ onNav }), pasLus: pasLusPro }} />}
        {/* (17 déc., urssaf-accompagne) La carte « Déclarer {période} » (PrevisionUrssafCarte) est retirée : ses étapes sont celles
            du guide, au-dessus (une notion, une place). */}
        {/* (10 nov., lot BK) « Mois bouclé » : ce qui manque avant de déclarer le mois choisi (src/moisBoucle.js). */}
        <MoisBoucle portes={portesMoisBoucle({ onNav, ouvrirRepli: ouvrirRepliCompta })} />
        {/* (14 nov., lot argent-prix — 116) La révision du mois : chaque vente à compléter, une liste à vider (src/revisionMois.js). */}
        <RevisionMoisCompta pasLus={pasLusPro} onNav={onNav} ouvrirRepli={ouvrirRepliCompta} />
        {etranger ? null : <StatutFiscal partie="declarer" liveStats={liveStats} onNav={onNav} />}
        {/* (27 nov., lot compta-export) « Pour l'URSSAF » : la déclaration de la période, à recopier (PDF + tableur). */}
        {etranger ? null : <ExportUrssafCarte lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />}
        {exportDevant ?<div data-compta-export-devant="" style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
          <ExportComptableCarte lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />
          <RegistresCarte lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />
        </div> : null}
      </section>
          {etranger ? null : <DeclarationAnnuelleCarte />}
          <StatutFiscal partie="suivi" liveStats={liveStats} onNav={onNav} />
          {/* (5 nov.) DAC7 compte par compte : ventes N/30, montant / 2 000 €, le rapport de la plateforme, l'export (src/dac7Comptes.js). */}
          <ComptaRepli id="compta-dac7" titre={tr('compta.dac7')} resume={tr('d7.resume')}>
            <Dac7ComptesCarte lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />
          </ComptaRepli>
        {/* (10 nov.) Ce qui part chez le comptable, à un seul endroit. */}
        <section className="vrm-compta-q" data-argent-groupe="comptable" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="vrm-compta-q-tete"><h2 className="vrm-compta-question">{tr('compta.comptable')}</h2></div>
          {!exportDevant && <ExportComptableCarte sansTitre lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />}
          {!exportDevant && <RegistresCarte lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />}
          <RecapComptableMensuel liveStats={liveStats} compta={data} panelOff={panelOff} accounts={accounts} onNav={onNav} />
          {/* (24 déc., compta-restes, 151) Les pertes de l'année : articles sortis du stock sans vente, au prix d'achat saisi. */}
          <PertesSortiesCarte d={DEPS_CJ2}/>
          {/* (10 nov., lot R) Le livre de police : un bloc isolé, statut pro seulement (src/livrePolice.js). */}
          {etranger ? null : <LivrePoliceCarte lireAchats={lireAchatsRegistre} registreDe={registreAchatsDe} panelOff={panelOff} />}
          {/* (24 déc., lot tresorerie-cas-24dec) Trésorerie et cas particuliers du micro-entrepreneur : 30 jours en trois lignes,
              frais fixes par compte, ventes sous le prix mini, espèces jusqu'à la banque, attestation de CA, CFE, variation du stock
              (src/TresorerieCas.jsx, règles src/tresorerieCas.js). Réservé à 19,99 € par la porte de cet écran (`porteCompta`). */}
          {etranger ? null : <ComptaRepli id="compta-tresorerie-cas" titre={tr('treso.repli')} resume={tr('treso.repliResume')} attrs={{ 'data-tc-repli': '' }}>
            <TresorerieCasBranche data={data} setData={setData} liveStats={liveStats} lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} />
          </ComptaRepli>}
          {/* ── HÉRO : LE RÉSULTAT ─────────────────────────────────────────────────
              Recettes déclarées (ligne publiée par Ventes, §11) − charges. Le seul
              endroit où l'accent est permis (§7 : rare) : le filet du haut. */}
          <Card id="compta-resultat" className="vrm-finance-result" style={{ padding: 0, overflow: 'hidden', scrollMarginTop: 72 }}>
            <div style={{ padding: '16px 18px' }} data-compta-resultat={resultatAnnee == null ? '' : String(Math.round(resultatAnnee * 100) / 100)} data-compta-ca={recettesAnnee == null ? '' : String(Math.round(recettesAnnee * 100) / 100)} data-compta-charges={String(Math.round(chargesAnnee * 100) / 100)} data-compta-ca-etat={etatCa} data-compta-ca-at={caAt ? new Date(caAt).toISOString() : ''}>
              <div style={{ fontSize: 13, color: C.muted, fontWeight: 400, marginBottom: 6 }}>{trj('compta.resultatCaDeclare', { annee: annee })}</div>
              {recettesAnnee == null ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
                    <div className="vrm-display" style={{ fontSize: 28, fontWeight: 700, color: C.muted, letterSpacing: -0.8 }}>—</div>
                    <div style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>{tr('compta.charges')} {annee} : <span className="vrm-display">{fmt(chargesAnnee)}</span></div>
                  </div>
                  <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5, marginTop: 8 }}>
                    {etatCa === 'encours'
                      ? tr('compta.jeLisCa')
                      : <>{tr('compta.caDeclareEncore2')} {lienBtn('Ventes', 'ventes')} {tr('compta.fois')}</>}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="vrm-display" style={{ fontSize: 28, fontWeight: 700, color: resultatAnnee < 0 ? C.warn : C.text, letterSpacing: -0.8, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{caPartiel ? <span style={{ fontSize: 15, fontWeight: 600, color: C.muted }}>{tr('journee.moins')} </span> : null}{fmt(resultatAnnee)}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 10, fontSize: 13, color: C.muted, lineHeight: 1.45 }}>
                    <span className="vrm-display" style={{ color: C.text, fontWeight: 600 }}>{caPartiel && !recettesAnnee ? '—' : <>{caPartiel ? tr('journee.moins3') : ''}{fmt(recettesAnnee)}</>}</span>
                    <span>{tr('compta.caDeclare')}</span>
                    <span style={{ color: C.muted }}>—</span>
                    <span className="vrm-display" style={{ color: C.text, fontWeight: 600 }}>{fmt(chargesAnnee)}</span>
                    <span>{tr('compta.charges2')}{charges.aboTotal > 0 ? tr('compta.dontAbonnements', { fmt: String(fmt(charges.aboTotal)) }) : ''}</span>
                  </div>
                  {couvertureCa && (caPartiel || couvertureCa.aDater) && (
                    <div data-compta-couverture={couvertureCa.pasSu.join(',')} data-compta-adater={couvertureCa.aDater ? String(couvertureCa.aDater.n) : '0'} style={{ fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 1.45 }}>
                      {caPartiel && <div>{tr('compta.sans')} {couvertureCa.pasSu.join(' ni ')} : {couvertureCa.pasSu.length > 1 ? 'leurs' : 'ses'} {tr('compta.ventesOntPu')}</div>}
                      {/* (17 oct., revue) La carte URSSAF, juste en dessous sur le même écran,
                          écrit déjà « N ventes sans date de réception (X €) » avec le
                          geste : ici on y renvoie, sans redire les mêmes nombres (§7). */}
                      {couvertureCa.aDater && <div>{tr('compta.ventesFinaliseesAttendent')}</div>}
                    </div>
                  )}
                  <div style={{ marginTop: 10 }}><Pourquoi label={tr('compta.resultatCompte')}>{tr('compta.caDeclareAnnee')}</Pourquoi></div>
                </div>
              )}
            </div>
          </Card>
        </section>
        <section id="compta-avance" className="vrm-compta-q" data-argent-groupe="statut" style={{ display: 'flex', flexDirection: 'column', gap: 16, scrollMarginTop: 72 }}>
          {/* (12 déc., argent-ecrans) « Ton statut » faisait doublon avec « Quel est ton statut ? » plus haut : la section dit ce qu'elle
              est (SIRET, nom, adresse) ; un particulier n'a pas d'entreprise ⇒ ni titre ni formulaire (statut pas choisi : montré). */}
          <EntrepriseSection liveStats={liveStats} onNav={onNav} />
        </section>
      </>);
      // (12 déc., argent-ecrans) La feuille est rendue HORS de `.vrm-main` (portail) : toutes les règles de Compta
      // (`.vrm-main[data-ecran="compta"] …`, `.vrm-main .vrm-compta-*`) la manquaient — titres collés au bord, deux fonds de
      // carte, « DAC7Ce que… » collés. Le corps de la feuille porte donc la MÊME portée (`vrm-main` + `data-ecran="compta"`),
      // sans les règles de la coque (`.vrm-app-shell .vrm-main` : la feuille n'est pas dans la coque). Banc : argent-ecrans.
      // (9 déc.) Feuille fermée : les cartes RESTENT MONTÉES, cachées (mêmes lectures, mêmes publications, mêmes data-*) —
      // une feuille fermée démonte son contenu, et rien de ce que Déclarer publiait ne doit s'arrêter au téléphone.
      return telV4 ? <>{detailDecl ? null : <div className="v2-cache-ancienne" hidden style={{ display: 'none' }}>{avant}</div>}
        <NFeuille ouverte={detailDecl} onFermer={() => setDetailDecl(false)} titre={tr('v4a.dec.detail')} detente="pleine" attrs={{ 'data-arg-v4-dec-detail': '' }}>{detailDecl ? <div className="vrm-main vrm-main-feuille" data-ecran="compta" data-arg-v4-dec-corps="" style={{ padding: "4px 16px 24px", display: "flex", flexDirection: "column", gap: 16 }}>{avant}</div> : null}</NFeuille></> : avant; })()}
      </div>

      <div className="vrm-argent-partie" data-argent-vue="factures" hidden={vue !== 'factures'}>
        {(() => { const avant = (<>
          {/* FACTURATION ÉLECTRONIQUE — Factur-X par vente + récap e-reporting du mois. */}
          <FacturationElectroniqueCarte data={data} maj={maj} lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} />
          {/* (28 nov., lot banque-factures) Relevé bancaire, rapprochement au clic, factures reçues — montés seulement ici. */}
          {vue === 'factures' ? <BanqueEtFacturesRecues lbcVentes={lbcVentes} lbcCoqueLu={lbcCoqueLu} ebayCommandes={ebayCommandes} panelOff={panelOff} accounts={accounts} /> : null}
        </>);
        // (9 déc., maquette 15) Au téléphone : la facturation électronique et la banque dans une feuille (rangée de Factures, ou « ⋯ »).
        return telV4 ? <>{detailFac ? null : <div className="v2-cache-ancienne" hidden style={{ display: 'none' }}>{avant}</div>}
          <NFeuille ouverte={detailFac} onFermer={() => setDetailFac(false)} titre={tr('v4a.fac.electronique')} detente="pleine" attrs={{ 'data-fac-v4-electronique-feuille': '' }}>{detailFac ? avant : null}</NFeuille></> : avant; })()}
      </div>
    </div>
  );
}
export { ComptaPro, Invoices, Catalog, Sales, registreAchatsDe, lireAchatsRegistre };
