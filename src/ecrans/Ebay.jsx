// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { ordreRecent, quandEbay } from '../ordreRecent.js';
import { passerPorteSite } from '../navigation/porteSite.js';
import { useSommesEtat } from '../abonnement/ChiffreFerme.jsx';
import { RangeeVerrou } from '../abonnement/ProposerOffre.jsx';
import { uuidPublication, cleEnvoiEbay } from '../ebay/gerer/regles.js';   // (23 déc., lot ebay-gestion) point 44
import DansFiche, { useLigneIci } from '../DansFiche.jsx';
import { attrsFicheLigne, ouvrirLigne } from '../ficheLigne.js';
import { attrsAvantSite, basculerAvant, PaireAvantSiteHote } from '../paires/PaireAvantSite.jsx';   // (16 nov.) la rangée touchée monte à sa place
import { suivi } from '../suiviTravail.js';   // (11 nov., lot suivi-travail) VRM figé, détail et barre pendant la publication
import { modifierLigneCas } from '../ligneCas.js';
import BilanSynchronisation from '../BilanSynchronisation.jsx';
import { problemesAnnonce } from '../verifAnnonce.js';
import FiabiliteVentes from '../FiabiliteVentes.jsx';
import { libelleEtatEbay } from '../ebay/etatCommandeTexte.js';   // (29 déc., revue) l'état d'une commande dans la langue de l'app
import { preuvesFriseEbay } from '../friseSites.js';
import { ventesParPaysEbay, nomPays } from '../ebay/paysVentes.js';   // (23 déc., décision D) les ventes eBay par pays — un constat
import { ETATS_VENTES_EBAY, rangerVentesEbay, etatVenteEbay, sousEtatEnCours, retenueEnCours } from '../ebay/ventesEtats.js';
import { colisEbay } from '../../api/_lib/ebay-a-expedier.js';   // (29 déc., coutures) « À envoyer » ⇒ LA liste de son nombre
import { ventesDuMoisEbayListe, cleVenteEbay } from '../ebay/bandeChiffres.js';   // (29 déc., coutures) « Ventes ce mois » ⇒ LA liste de son nombre   // (10 déc.) l'onglet eBay : les ventes par état
import React from 'react';
import { lazySur } from '../chargementSur.js';   // (15 nov.) un morceau qui rate : relancé, puis rechargement propre ou « Mettre à jour VRM »
import { montant } from '../format.js';
import { Numero } from '../composants/Numero.jsx';
import { ChiffreConseil } from '../Conseils.jsx';
import { etatCommandeEbay } from '../../api/_lib/ebay-etat-commande.js';
import { photoCommande } from '../photosArticles.js';
import { friseVente } from '../recapVente.js';
import Frise from '../design/Frise.jsx';
import { friseVenteFusion } from '../design/friseFusion.js';
import { attrCible } from '../cibleNotif.js';
import { champsFacultatifs, motsVendeur, motArticle, vendCourant } from '../profilVendeur.js';
import { observateursAnnonce, publierEbayIci } from '../ebay/espace.js';   // (9 déc., lot espace-ebay)
import { numEbayAVerifier, avecToutesPhotos, lireBaseRelue, achatDuNumeroLu, STUDIO_BASE, chargerPublie, modifierCle, AUTH, Bouton, BoutonBordereau, C, CompteVente, DEMANDE_EBAY_PAIRE, EBAY_SKIN, EXT_ATTENDUE, EbayCommande, Icon, KpiVentes, LIENS_EBAY, LISTE_VENTES_FRAICHE_MS, MOIS_COURTS, NUM_OK, PhotoVente, PhotoVinted, Pourquoi, SB_CONFLICT, SEL_EBAY_ANNONCES, SEL_EBAY_COMMANDES, SUPABASE_URL, ScreenHead, SheetShell, Skeleton, URL_ITEM_EBAY, _fichesEbayMemo, aExpedier, allerComptesEbay, appelEbay, askConfirm, askChoix, askText, caEbayPayees, centsR, cheminCatalogueVinted, clavierNum, cleNum, compteVenteEbay, compterReglesEbay, comptesBloquesVinted, connexionExtensionVrm, corpsCompteEbay, dansVueEbay, descriptionDeFaits, descriptionEbayPropre, doublesVenteEbay, ebayTitre, enTeteSession, etatEnClair, etatRegleOffre, eurEbay, extSait, extractBrand, extractSize, familleArticle, fichesPourEbay, fmt, isCloudReady, jumellesParPhoto, lbcAnnoncesSession, lienEbay, lienItemEbay, lireEbayParCompte, lireEbayTous, lireFichesPage, lireObjet, lirePreuvesVenteVinted, lireReglesEbay, load, marcheEbayDeRef, marquerEbay, nomCompteEbay, numDeSkuEbay, numEbayLu, numLigneEbay, numerosDejaVendus, onCloudReady, onVmrExt, ouVenduesTexte, prixAchatDe, prixCompatibleRegle, raisonExtGlobale, regleEngage, reglesEngagees, resultatReviseEbay, retraitsEbayAutoPermis, save, sbAuth, seuilTropBas, signalerComptesEbay, siteCompteEbayTexte, skuEbayDe, texteReglesQuiRestent, toast, triNum, typeCompteEbayTexte, useEbayPaires, useEstProprietaire, useSansSouris, useStateCle, useVentesVestiaire, useVueSession, verifierAvantPublication, vmrCmd, vmrExtPresent, withOwner, vendActuel, exemplesActuels, dejaEnLigneEbay, optsNumeroVerif } from '../App.jsx';
import { ChipsModeles, CoutAchatVente, FiltresVentes, LigneVente } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran

// ⟦← App.jsx #1⟧
import { versionNumerotation } from '../App.jsx';   // (23 déc., finitions-ebay) rangée avec une prévue : le serveur refuse un N° d'avant une remise à zéro
import { prochaineEcheanceEbay, codeEchec } from '../ebay/prevuesHorloge.js';   // (23 déc., finitions-ebay) l'horloge serveur des prévues
import { PhotosAnnonceEbay } from '../ebay/PhotosAnnonce.jsx';
import { ventesParCategorie } from '../ebay/ventesCategorie.js';   // (9 déc., ebay-photos-sante) SES ventes par catégorie
const VideoAnnonceEbay = lazySur(() => import('../ebay/VideoAnnonce.jsx'));   // (9 déc., lot ebay-retour-video) sa vidéo dans l'annonce (API Media), à la demande
const FeuilleVersVinted = lazySur(() => import('../ebay/FeuilleVersVinted.jsx'));   // (1er janv. 2027, v25-deux-sens) eBay → Vinted : une annonce ou plusieurs, complétées dans les mots de Vinted
const FaqAnnonceEbay = lazySur(() => import('../ebay/FaqAnnonceEbay.jsx'));
// (23 déc., lot idees-dix, chantier 9) eBay → Vinted en un toucher : la fiche recopiée de l'annonce eBay (même N°), envoyée
// par la feuille « Créer sur Vinted » existante (brouillon par l'extension, sur SON toucher) — src/ebay/versVinted.js.
import { ficheVintedDepuisEbay, carteSurVinted, surVintedDeAnnonce } from '../ebay/versVinted.js';
import { identiteParLien, liensDesBrouillons, liensARanger, Q_BROUILLONS_EBAY } from '../ebay/liensEbayVinted.js';
import { photosAnnonce, photosBrouillonReparees } from '../photosAnnonce.js';
import { PHOTOS_AJOUT_MAX, PHOTOS_EBAY_MAX, estPhotoAjoutee, placesPhotos, deplacerPhoto, avecPhotosAjoutees, photoEnJpegBase64 } from '../photosEbayAjout.js';
// ⟦← App.jsx #2⟧
import {etatSourceMemoire} from '../suiviComptes.js';
// ⟦← App.jsx #3⟧
import {bilanCommandeEbay} from '../ebayParcours.js';
// ⟦← App.jsx #4⟧
import {formaterMontantEbay} from '../montantsEbay.js';
// ⟦← App.jsx #5⟧
import { relanceProposable, numeroSorti } from '../ebayRelance.js';
import { FeuilleOffresEbay, FeuilleRelanceEbay, lignesOffres } from '../ebay/SeriesEbay.jsx';   // (23 nov.) eBay en série, sur SON clic
import { useFeuilleReprise, useReprendreFeuille } from '../reprise/useReprise.js';   // (15 déc., repub-sites) « Remettre en vente » revient après un rechargement
import { FeuilleVariantesEbay, FeuilleStockEbay, lignesStock } from '../ebay/VariationsEbay.jsx';   // (9 déc.) une annonce, plusieurs variantes · le stock relu
import { MAJORATION_CLE, planchersAPublier } from '../ebay/automatismes.js';   // (28 nov., lot ebay-automatismes) « +x % sur eBay »
// (9 déc., lot ebay-import-reussite) « Importer mes annonces Vinted » : brouillons seulement, publiés sur SON toucher.
import { annoncesAImporter, planchersParNum, gardePublication, publierLot, IMPORT_MAX_LOT } from '../ebay/importVinted.js';
import { EntreeImportVinted, FeuilleImportVinted } from '../ebay/ImportVinted.jsx';
import { ficheSite } from '../correspondances.js';
// ⟦← App.jsx #6⟧
import { GroupeIos, RangeeIos } from "../composants/Ios.jsx";
// (11 nov., lot ebay-complet) Tous les réglages de publication, les questions, les fenêtres guidées.
import { tr, date as dateTr, monnaie as monnaieTr, langueCourante, aCle as aCleTr, localeCourante, nombre as nombreTr } from '../i18n/index.js';
import { messageServeurEbay } from '../ebay/erreurServeur.js';   // (12 déc., lot ebay)
import { noterAnnonceEbayRetiree, oublierAnnonceEbayRetiree, estAnnonceEbayRetiree, useAnnoncesEbayRetirees } from '../ebay/annoncesRetirees.js';   // (23 déc., fiche eBay) un seul état « supprimée »
import { remettreSurEbay } from '../ebayParite.js';   // (23 déc., fiche eBay) « Remettre en vente » d'une annonce supprimée
import { ChampEbay, MenuEbay, TitreEbay, idChamp } from '../ebay/FormulaireEbay.jsx';   // (27 déc.) les champs du formulaire « Vendre sur eBay »
import { marqueAffichee } from '../ebay/marqueAffichee.js';   // (23 déc., fiche eBay) « autry » ⇒ « Autry » dans la puce Marque
import { partir as partirVoyage, issueEbay } from '../natif/voyage.js';   // (3 déc., animations-voyage) l'article vers eBay, ItemID rendu seulement
import { clesErreur } from '../ebay/parametres.js';   // (24 déc., ebay-p0) une table d'erreurs, un jeu de textes
import { CLE_DEFAUTS_EBAY, CLE_GUIDE_VU, defautsDepuis, fusionner as fusionnerReglagesEbay, parametresServeur, apresPublication, resume as resumeReglagesEbay, preRemplir, questions as questionsEbay, traduireErreur, DEFAUTS_USINE as REGLAGES_EBAY_USINE } from '../ebay/parametres.js';
import FeuilleParametresEbay from '../ebay/FeuilleParametresEbay.jsx';
import RuptureEbay from '../ebay/RuptureEbay.jsx';   // (24 déc., ebay-p0) « En rupture de stock » en un toucher
import { etatEbayDeVinted as etatEbayDeVintedJ, symboleDevise, nettoyerPourEbay, signauxHorsEbay, fuseauDuSite } from '../ebay/justesse.js';   // (24 déc., ebay-p0)
import TitresEbay from '../ebay/titreFeuille.jsx';   // (9 déc., ebay-fiche-texte) « Titres au maximum », sur SON toucher
import { convertirPointure, aspectsPointure, systemeAspect, lirePointure } from '../ebay/pointures.js';   // (9 déc.) pointures sans erreur
import { composerTitreEbay } from '../ebay/titre.js';
import { ficheTitre } from '../ebay/titreSources.js';
import { groupesAspects, validerAspects, phraseAspect } from '../ebay/aspectsPublication.js';   // (30 nov., ebay-publication-complete)
import { livraisonPublication } from '../../api/_lib/ebay-livraison.js';
import { CLE_LIVRAISON_EBAY, livraisonCompte, avecLivraisonCompte, choixLivraison, ID_POLITIQUE } from '../ebay/livraisonEbay.js';   // (11 déc., lot ebay-publier)
import ChoixLivraisonEbay from '../ebay/ChoixLivraisonEbay.jsx';
import RecapPublierEbay from '../ebay/RecapPublierEbay.jsx';
import AidesIaEbay from '../ebay/publierIa/AidesIaEbay.jsx';   // (23 déc., ebay-publier-ia) l'IA remplit l'annonce eBay, Tout VRM 19,99
import { useAidesIaEbay } from '../ebay/publierIa/useAidesIaEbay.jsx';
import { htmlMobile, codeRefuse } from '../ebay/publierIa/description.js';
import { texteMesures } from '../ebay/publierIa/mesures.js';
import { recapPublication } from '../ebay/recapPublier.js';
import { echecVisible } from '../../api/_lib/ebay-retrait-serveur.js';   // (30 nov.) retraits faits par le serveur, et ceux qui n'ont pas pu
import { FenetreGuideeEbay, QuestionsEbay, BoutonGuideEbay } from '../ebay/FenetresEbay.jsx';
import { CLE_DEPART, CLE_COMPTE_DEFAUT, compteDefaut as compteDefautEbay, departDepuis, ouvert as departOuvert, ouvrirSeul as departOuvrirSeul } from '../ebay/connexionBelle.js';
import { appelerEbay as appelerEbayGuide } from '../ebayRequetes.js';
// (9 déc., ebay-connexion-belle) La connexion, les comptes, l'accompagnement (src/ebay/ConnexionEbayBelle.jsx) : un morceau
// À LA DEMANDE. Ce fichier porte aussi `EbayVentes`, que l'écran Ventes charge : un import direct mettait ces 28 Ko dans
// Ventes (budget-vitesse, « appareil neuf » +15 Ko). Le morceau part quand l'écran du compte eBay s'ouvre (`EbayConnexion`).
const morceauConnexionEbay = () => import('../ebay/ConnexionEbayBelle.jsx');
const enAttenteConnexion = (nom) => {
  const L = lazySur(() => morceauConnexionEbay().then((m) => ({ default: m[nom] })));
  return function PieceConnexionEbay(props) { return <React.Suspense fallback={null}><L {...props}/></React.Suspense>; };
};
const AccueilEbay = enAttenteConnexion('AccueilEbay');
const RetourEbay = enAttenteConnexion('RetourEbay');
const ComptesEbay = enAttenteConnexion('ComptesEbay');
const GuideEbay = enAttenteConnexion('GuideEbay');
// (11 déc., ebay-incroyable) Le robot qui conseille (règles : src/ebay/conseils.js) : un morceau à la demande, jamais dans Ventes.
const ConseilEbayL = lazySur(() => import('../ebay/ConseilEbay.jsx'));
// (11 déc., Julien : « prendre les photos que j'ai prises dans l'application ») « Photos préparées dans VRM », en tête du bloc Photos.
const ChoixPhotosVrmL = lazySur(() => import('../ebay/ChoixPhotosVrm.jsx'));
// (23 déc.) Les trois sources de « Créer une nouvelle annonce » (galerie · prise de vue du Studio · déjà photographiés, PAR
// article) : le MÊME composant que le parcours Vinted — jamais deux façons d'ajouter une photo.
const SourcesPhotosL = lazySur(() => import('../enAttente/SourcesPhotos.jsx'));
const BASE_PHOTOS_VRM = { url: SUPABASE_URL, auth: (e) => sbAuth(e), get owner() { return (AUTH.user && AUTH.user.id) || ''; } };
import { SOURCE_EBAY_COMPTE } from '../ebay/conseils.js';
import '../ebay/conseil-ebay.css';   // le rond « Actualiser » de « eBay relié »
import '../ebay/refonte-tel-ebay.css';   // (26 déc.) la refonte du téléphone
import '../ebay/sobre-ebay.css';   // (28 déc., v18-ebay2) l'espace eBay sobre : carré, encadré, rien ne bouge au chargement
function ConseilEbay(props) { return <React.Suspense fallback={null}><ConseilEbayL {...props}/></React.Suspense>; }
import VendreEurope from '../ebay/VendreEurope.jsx';   // (9 déc.) eBay « de ouf » : vendre en Europe, soldes, authenticité
import SoldesEbay from '../ebay/SoldesEbay.jsx';
import AuthenticiteEbay, { ParcoursAuthenticite } from '../ebay/AuthenticiteEbay.jsx';
import { TeteSite, EtatSite } from '../sites/SiteSoigne.jsx';   // (28 nov.) les pages des sites soignées
import * as Natif from '../natif/index.js';
import { usePasLu } from '../ebay/PasLuUneFois.jsx';   // (19 déc., audit design §7) Promotion : « pas lu » une fois
import { Bouton as BoutonNatif } from '../natif/Bouton.jsx';
// (9 déc., lot ebay-accompagnement) « Aperçu acheteur » : la page d'annonce comme l'acheteur la verra, construite depuis l'item qui part
import { ApercuAcheteur } from '../ebay/Accompagnement.jsx';
import { apercuDe } from '../ebay/accompagnement.js';
import { usePeutAgir as usePeutAgirE, compteConnecteIci } from '../agir/porte.js';
import { voieLireAnnonce, cleRaisonLecture, lireAnnonceExt, CAP_LIRE_ANNONCE } from '../lireAnnonce.js';   // (28 déc., lireannonce) l'extension lit l'annonce, jamais « ouvre-la sur Vinted »   // (1er déc., agir-connecte-partout) la porte eBay : SON jeton pour CE compte
import { PasConnectee as PasConnecteeE } from '../agir/Agir.jsx';
// (10 nov., lot S) La facture Pro d'une commande eBay (src/FactureAutres.jsx), chargée à la demande.
import { DEPS_FACTURE, MicDictee, DEMANDE_RETOUR_EBAY, lireComptesEbay, montantRecuEbay, recuEbayDuCompte } from '../App.jsx';
// ⚠️ (29 déc., revue) Le reçu d'UNE commande dans la liste des Ventes : la règle d'Argent (`recuEbayDuCompte`), dans la devise du compte
// de la commande — un compte eBay.co.uk lit « 71,00 £ », plus « — » sans raison.
const recuLigneEbay = (o) => { const R = recuEbayDuCompte((o && o._compte) || 'principal'); const r = R.de(o) || {}; return { eur: Number.isFinite(r.eur) ? r.eur : null, devise: r.devise || R.devise || 'EUR' }; };
import { requeteDeLaVoix } from '../rechercheVocale.js';
import { lienApresPublication } from '../ebay/lienPublication.js';
import { brouillonsPublies } from '../ebay/brouillonPublie.js';
import { gardeVenteEbay, calculLimiteEbay } from '../ebay/gardeVente.js';   // (29 déc., revue) vendue ailleurs / pas su ⇒ rien ne part : formulaire, liste, planificateur   // (28 déc.) le brouillon du même article sort à la publication prouvée
import { bilanPhotosEnvoi, controleAspects, planPublierPrets, completudeBrouillon, trierParCompletude } from '../ebay/controleEbay.js';   // (28 déc., v18-ebay2) le contrôle eBay
import { BilanPhotosEbay, PhotosApresPublication, AspectsAvantEnvoi, PretsEbay, CompletudeBrouillon, DifferencesVintedEbay } from '../ebay/ControleEbay.jsx';
import { quotaCourant } from '../ebay/quotaEbay.js';
// (9 déc., lot ebay-lot-boite-defauts) Vendre un lot · boîte et accessoires · défauts (règles pures + morceaux du formulaire).
import { CLE_DETAILS_EBAY, detailsDe, avecDetails, skuLot, numerosDeSkuLot, photosDuLot, aspectsAccessoires, aspectsAvecAccessoires, composerDescription } from '../ebay/lotDetails.js';
import { ChoixLotEbay, ResumeLotEbay, PlancherLotEbay, DetailsArticleEbay } from '../ebay/LotDetailsEbay.jsx';
import { ChoixPrixEbay, LignePrixChoix } from '../ebay/ChoixPrixEbay.jsx';   // (22 déc., ebay-plus-22dec) SON choix de prix eBay (même prix, même net, + X %, à chaque fois)
import { choixPrixEbay, prixSelonChoix, modeleFraisEbay, avecFraisPublies } from '../ebay/prixMemeNet.js';
import { commandeEbayEngagee as commandeEbayEngageeRegle } from '../../api/_lib/ventes-regle.js';   // (19 nov.) le lien posé à la publication, par identité
import { commandesDuCompte } from '../ebay/commandesCompte.js';   // (23 déc.) « la meilleure heure » retirée (Julien : aucune suggestion où / quand ça se vend)
import { motsInsecables } from '../motsInsecables.jsx';
import { MarqueNouveau } from '../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » : une commande eBay captée pas encore vue
import { completerAspects, etatPourCategorie } from '../ebay/versEbay.js';   // (1er janv. 2027, v22-vers-ebay)
import { proposerCategorieEbay, retenirCategorieEbay, memoireReponses } from '../ebay/versEbayApp.js';
import { aspectsDepuisFiche } from '../ebay/vintedVersEbay.js';   // (23 déc., ebay-innov) remplir depuis la fiche, en un toucher
import { QualiteFormulaire } from '../ebay/QualiteAnnonce.jsx';   // (23 déc., ebay-innov) la qualité de l'annonce avant de publier
import { iaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc., ebay-innov) les aides à la publication dès 19,99 €
import { AttenteLignes } from '../ebay/AttenteEbay.jsx';   // (27 déc.) des rangées à la taille des vraies pendant la lecture
import { useLiaison, texteLiaison } from '../LiaisonEntree.jsx';
import { AFaireSite } from '../plateformes/AFaireSite.jsx';   // (14 nov., refonte visible) « À faire · N › »
import { BarreOutils, Filtres } from '../ui/index.js';
import { retourModif, DELAI_ANNULER_MS } from '../ebay/annulerModif.js';   // (23 déc., lot ebay-bases) « Annuler » 10 s après un prix / stock changé   // (14 nov., passe 2) « Gel-1130 » ne se coupe pas au trait d'union
import '../ebay-interface.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app
const FactureEbayParesseuse = lazySur(() => import('../FactureAutres.jsx').then((m) => ({ default: m.FactureAutreVente })));
const FactureEbayVente = (props) => <React.Suspense fallback={null}><FactureEbayParesseuse {...props}/></React.Suspense>;
// (9 déc., ebay-photos-sante) La santé d'une annonce : chargée à l'ouverture d'une fiche, pas avec l'écran.
const SanteAnnonceParesseuse = lazySur(() => import('../ebay/SanteAnnonce.jsx').then((m) => ({ default: m.SanteAnnonceEbay })));
const SanteAnnonceEbay = (props) => <React.Suspense fallback={null}><SanteAnnonceParesseuse {...props}/></React.Suspense>;

// ⟦← App.jsx #7⟧

// ── PUBLIER une annonce sur eBay depuis VRM ─────────────────────────────────
// Piloté par la MESURE : on demande à eBay (action pubinfo) la catégorie et les
// attributs OBLIGATOIRES à partir du titre, et on ne montre QUE les champs
// qu'eBay exige. L'humain confirme tout avant l'envoi (aucune publication à
// l'aveugle). Un refus eBay s'affiche tel quel ; aucune annonce n'est créée.
const EBAY_CONDITIONS = [['3000', 'ebm.cond.occasion'], ['1000', 'ebm.cond.neufBoite'], ['1500', 'ebm.cond.neufSansBoite'], ['1750', 'ebm.cond.neufDefauts']];   // (24 déc.) des clés : le texte par tr() à l'affichage
// ⟦← App.jsx #8⟧
// (27 déc.) UN seul cadre, celui du formulaire : une partie = un titre et un filet, jamais une carte dans une carte (src/ebay/formulaire-ebay.css).
function BlocEbay({ n, titre: t, right, children, ancre = '' }) {
  return (
    <section className="ebf-bloc" data-ebay-bloc={ancre || n}>
      <div className="ebf-bloc-tete"><h3 className="ebf-h">{t}</h3>{right}</div>
      {children}
    </section>
  );
}
// ⟦← App.jsx #9⟧
// (17 oct.) L'ÉTAT eBay à partir de l'état que VINTED a écrit sur l'annonce —
// seulement vers un état qu'eBay PROPOSE pour cette catégorie (sa liste,
// `conditions`), jamais deviné : « Neuf avec étiquette » → 1000, « Neuf sans
// étiquette » → 1500, un état d'occasion (« Très bon état », « Bon état »,
// « Satisfaisant ») → 3000. Inconnu ou absent de la liste d'eBay ⇒ null.
// (24 déc., ebay-p0) PAR L'IDENTIFIANT D'ÉTAT DE VINTED (`status_id`), puis son libellé EXACT dans ses cinq langues — plus
// l'expression régulière en français (« Neu mit Etikett » ne donnait rien) : src/ebay/justesse.js.
// (1er janv. 2027, v22-vers-ebay) … sinon le plus proche que CETTE catégorie accepte, jamais meilleur que le vrai (src/ebay/versEbay.js).
const etatEbayDeVinted = (etat, conditions, etatId) => etatEbayDeVintedJ(etat, conditions, etatId) || (etatPourCategorie(etat, conditions, etatId) || {}).id || null;
// `faits` : ce que Vinted a ENREGISTRÉ pour la paire (marque, pointure) — pas
// une déduction. Ils remplissent aussi un champ eBay en texte libre (la marque
// n'a souvent pas de liste chez eBay) ; une déduction du titre, jamais.
// (28 oct.) Le GENRE (« Département ») et la COULEUR ne se remplissent que d'un
// FAIT de Vinted (catégorie de l'annonce, couleur choisie par le vendeur), avec
// une valeur EXACTE de la liste d'eBay — jamais déduits du titre.
// Le catalogue Vinted (`vinted_catalogue`, ~550 Ko) n'est lu qu'au choix d'un
// article dans le formulaire eBay (§4.4), gardé une heure. Illisible ⇒ chemin
// vide ⇒ aucun genre (« Département » reste à choisir, rien n'est deviné).
let _catVintedApp = null, _catVintedAppAt = 0, _catVintedAppEnVol = null;
async function cheminVintedApp(id) {
  if (id == null || id === '') return '';
  // (1er janv. 2027) L'arbre public d'abord (embarqué) : `vinted_catalogue` (~550 Ko) ne se lit que pour une catégorie plus récente que lui.
  try { const c = (await import('../ebay/arbreVinted.js')).cheminArbreVinted(id); if (c) return c; } catch (_) {}
  if (!_catVintedApp || Date.now() - _catVintedAppAt > 3600000) {
    if (!_catVintedAppEnVol) _catVintedAppEnVol = (async () => {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_catalogue&select=c:data->>corps`, { headers: sbAuth() });
        const rows = r.ok ? await r.json() : null; const c = rows && rows[0] && rows[0].c;
        if (c) { _catVintedApp = JSON.parse(c); _catVintedAppAt = Date.now(); }
      } catch (_) {}
      _catVintedAppEnVol = null;
    })();
    await _catVintedAppEnVol;
  }
  return cheminCatalogueVinted(_catVintedApp, id);
}
// (27 déc.) Les noms des couleurs de Vinted, par identifiant (`vinted_listes`, écrite par l'extension) : lus une fois, au besoin.
let _couleursVinted = null;
async function couleurVintedApp(p) {
  if (p && p.couleur) return String(p.couleur);
  const ids = Array.isArray(p && p.couleurIds) ? p.couleurIds : [];
  if (ids.length !== 1) return '';                 // deux couleurs : laquelle eBay veut n'est pas su
  if (!_couleursVinted) { const l = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_listes&select=c:data->couleurs`).catch(() => null); if (Array.isArray(l) && l[0] && l[0].c && typeof l[0].c === 'object') _couleursVinted = l[0].c; }
  const c = _couleursVinted && _couleursVinted[String(ids[0])];
  return typeof c === 'string' ? c.trim() : '';
}
// Les FAITS de Vinted qui demandent une lecture (catégorie ⇒ genre et type, couleur). Illisible ⇒ vide, jamais deviné.
// `typeSur` : le type vient du chemin de SA catégorie Vinted, pas d'un mot du titre.
async function faitsVintedApp(p) {
  // (1er janv. 2027) `cheminVinted` : le chemin de SA catégorie Vinted écrit sur la fiche (« Hommes > Chaussures > Baskets »), un fait comme l'identifiant.
  const chemin = (p && p.catalogId != null && p.catalogId !== '' ? await cheminVintedApp(p.catalogId).catch(() => '') : '') || String((p && p.cheminVinted) || '');
  const parChemin = chemin ? familleArticle({ chemin }) : { genre: '', sous: '' };
  const f = parChemin.sous ? parChemin : familleArticle({ titre: (p && p.title) || '', taille: (p && p.taille) || '', marque: (p && p.marque) || '' });
  return { genre: parChemin.genre || '', type: f.sous || '', typeSur: !!parChemin.sous, chemin, couleur: await couleurVintedApp(p).catch(() => '') };
}
// Le TYPE d'article (« Type » eBay) d'après la famille de l'article (§ familleArticle) :
// seulement une valeur de la liste d'eBay EXACTEMENT égale, et une seule.
const TYPE_EBAY = { baskets: ['basket', 'baskets', 'sneaker', 'sneakers', 'baskets mode', 'tennis'], bottes: ['botte', 'bottes', 'boots', 'bottine', 'bottines'], sandales: ['sandale', 'sandales'], mocassins: ['mocassin', 'mocassins'], derbies: ['derby', 'derbies', 'richelieu', 'richelieus'], escarpins: ['escarpin', 'escarpins'], ballerines: ['ballerine', 'ballerines'], espadrilles: ['espadrille', 'espadrilles'] };
const DEPARTEMENT_EBAY = { homme: ['homme', 'hommes', 'men', "men's", 'herren', 'uomo', 'hombre'], femme: ['femme', 'femmes', 'women', "women's", 'damen', 'donna', 'mujer'] };
// (24 déc., ebay-finitions2, point 46) Les mots d'eBay.de, .it et .es aussi (« Herren », « Damen », « Turnschuhe »…) : toujours une
// valeur de la liste d'eBay EXACTEMENT égale, et une seule — sur eBay.de, le champ ne restait jamais rempli.
for (const [k, mots] of Object.entries({ baskets: ['turnschuhe', 'sneaker', 'scarpe da ginnastica', 'zapatillas', 'zapatillas deportivas'], bottes: ['stiefel', 'stiefeletten', 'stivali', 'stivaletti', 'botas', 'botines'], sandales: ['sandalen', 'sandali', 'sandalias'], mocassins: ['mokassins', 'mocassini', 'mocasines'], derbies: ['schnürschuhe', 'stringate', 'zapatos de cordones'], escarpins: ['pumps', 'décolleté', 'zapatos de tacón'], ballerines: ['ballerinas', 'ballerine', 'bailarinas'], espadrilles: ['espadrilles', 'espadrillas', 'alpargatas'] })) if (TYPE_EBAY[k]) TYPE_EBAY[k] = [...new Set([...TYPE_EBAY[k], ...mots])];
// (27 déc., Julien : « Tout est nul sur eBay », la marque Paraboot vide) LA MARQUE VIDE : la route coupe la liste d'eBay à 200
// valeurs (`complete: false`) et une marque absente de ces 200 était jetée, alors qu'eBay accepte toute marque (`FREE_TEXT`).
// Un FAIT de Vinted s'écrit tel quel là où eBay prend du texte libre ; une liste FERMÉE sans elle ⇒ rien (§5).
// `deduits` (facultatif) reçoit ce qui vient du TITRE et non d'un fait : l'écran le dit « à vérifier ».
function autoRemplirAttributs(attributs, { titre, marque, taille, faits = {}, deduits = null }) {
  const out = {};
  const plat = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const dit = (nom, v, duTitre) => { out[nom] = v; if (duTitre && deduits) deduits[nom] = v; };
  // Le fait : la valeur d'eBay (casse et accents près), sinon le texte de Vinted quand eBay accepte le texte libre.
  const fait = (a, v) => { const t = String(v || '').trim(); if (!t) return ''; const m = a.valeurs.find((x) => plat(x) === plat(t)); return m || (a.mode === 'FREE_TEXT' && t.length <= (Number(a.longueurMax) > 0 ? Number(a.longueurMax) : 65) ? t : ''); };
  const hay = ' ' + String(titre || '').toLowerCase() + ' ';
  const echap = (s) => String(s).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // (9 déc., ebay-fiche-texte) « US Shoe Size », « UK Shoe Size », « EU Shoe Size » : la valeur de la table de SA marque et
  // de SON genre (src/ebay/pointures.js), jamais la pointure EU recopiée dans US/UK ; sans table sûre, rien.
  const pz = String(faits.taille || '');   // la pointure ENREGISTRÉE seulement (jamais lue dans le titre)
  // Les tables ne servent qu'à un vendeur de Sneakers (comme l'outil Sneakers) : ailleurs, US/UK restent vides, EU telle quelle.
  const conv = vendCourant() === 'sneakers' ? convertirPointure({ marque: faits.marque, genre: faits.genre, taille: pz }) : { etat: 'aucune', raison: 'genre' };
  const pointuresSys = aspectsPointure(attributs, conv, { pointure: conv.etat === 'ok' ? null : lirePointure(pz, 'EU') });
  for (const a of attributs || []) {
    if (!a) continue;
    if (systemeAspect(a.nom)) { if (pointuresSys[a.nom]) out[a.nom] = pointuresSys[a.nom]; continue; }
    const nl = String(a.nom || '').toLowerCase();
    if (!Array.isArray(a.valeurs) || !a.valeurs.length) {   // texte libre : jamais deviné — seulement un FAIT capté
      if (/marque|brand|marca|marke/.test(nl) && faits.marque) out[a.nom] = String(faits.marque);
      else if (/couleur|colou?r|farbe|colore/.test(nl) && faits.couleur) out[a.nom] = String(faits.couleur);
      else if (/pointure|taille|size/.test(nl) && faits.taille) out[a.nom] = String(faits.taille).replace('.', ',');
      continue;
    }
    if (/d[ée]partement|department|\bgenre\b|gender|abteilung|reparto|departamento/.test(nl)) {   // (24 déc., point 46) les noms d'eBay.de, .it, .es
      const voulus = DEPARTEMENT_EBAY[faits.genre] || [];
      const m = voulus.length ? a.valeurs.find((v) => voulus.includes(String(v).trim().toLowerCase())) : null;
      if (m) out[a.nom] = m;
      continue;                                   // le genre ne se devine jamais du titre
    }
    if (/^(type|style|produktart|stil|tipo|stile|estilo)\b/.test(nl) && faits.type) {
      const voulus = TYPE_EBAY[faits.type] || [];
      let hits = a.valeurs.filter((v) => voulus.includes(String(v).trim().toLowerCase()));
      // « Derby » et « Richelieu » sont la même famille : celui que le titre ÉCRIT (singulier ou pluriel), et lui seul.
      if (hits.length > 1) { const mots = new Set(plat(titre).split(/[^a-z0-9]+/)); hits = hits.filter((v) => { const x = plat(v); return [x, x + 's', x.replace(/y$/, 'ies'), x.replace(/s$/, '')].some((y) => mots.has(y)); }); }
      if (hits.length === 1) { dit(a.nom, hits[0], !faits.typeSur); continue; }
    }
    if (/couleur|colou?r|farbe|colore/.test(nl) && faits.couleur) {
      const m = fait(a, faits.couleur);
      if (m) { out[a.nom] = m; continue; }
    }
    if (/pointure|taille|size/.test(nl) && taille) {
      const t = String(taille).replace(',', '.');
      // Vinted écrit « M / 38 / 10 » : la LETTRE est la même partout, les chiffres non (src/ebay/taillesVetements.js).
      const lettre = (/^\s*(x{0,4}s|m|x{0,4}l)\s*\//i.exec(t) || [])[1];
      const m = a.valeurs.find(v => String(v).replace(',', '.') === t) || (lettre ? a.valeurs.find((v) => plat(v) === plat(lettre)) : null);
      if (m) { dit(a.nom, m, !String(faits.taille || '').trim()); continue; }
    }
    if (/^(marque|brand|marca|marke)\b/.test(nl)) {
      const m = faits.marque ? fait(a, faits.marque) : (a.valeurs.find((v) => plat(v) === plat(marque)) || '');
      if (m) { dit(a.nom, m, !faits.marque); continue; }
      if (faits.marque) continue;                  // la marque de Vinted hors d'une liste fermée : jamais une autre à sa place
    }
    // Générique : une valeur eBay (≥ 3 lettres) présente comme MOT du titre, et
    // une seule — sinon on ne tranche pas.
    const hits = a.valeurs.filter(v => { const w = echap(v); return String(v).length >= 3 && new RegExp('(^|[^a-z0-9])' + w + '([^a-z0-9]|$)').test(hay); });
    if (hits.length === 1) dit(a.nom, hits[0], true);
  }
  return out;
}
// ════════════════════════════════════════════════════════════════════════════
// eBay — BROUILLONS ET PLANIFICATEUR (5 octobre)
// Julien : « tout doit être personnalisable : le nombre d'annonces qu'il peut
// poster, sélectionner ses brouillons, ce qu'il veut mettre en ligne, etc.
// Tout doit être parfait. »
// ⚠️ C'EST eBAY QUI MET EN LIGNE, à l'heure demandée (`<ScheduleTime>`) : VRM
//    n'a ni file ni minuterie (une publication VRM en son absence ressemblerait
//    au motif refusé au §3). L'espacement est FIXE, choisi par lui, sans aucun
//    hasard — ce sont des heures qu'il voit, une par une, avant de confirmer.
// ════════════════════════════════════════════════════════════════════════════

// ── L'HEURE DE PARIS, explicitement ──────────────────────────────────────────
// L'écran dit « heure de Paris » : la conversion passe donc par le fuseau
// Europe/Paris, JAMAIS par l'heure locale du navigateur (un téléphone réglé
// ailleurs décalerait l'heure promise). Le changement d'heure du 25 octobre
// 2026 est géré par Intl : 19:00 le samedi = 17:00 UTC, 19:00 le dimanche =
// 18:00 UTC.
// (24 déc., ebay-p0) Le fuseau DU SITE eBay du compte (eBay.co.uk ⇒ Londres), Paris par défaut : posé par l'écran qui programme
// (`poserFuseauEbay`, src/ebay/justesse.js `fuseauDuSite`). Avant : Paris forcé, « 19 h » sur eBay.co.uk partait à 18 h, heure de Londres.
let FUSEAU_PARIS = 'Europe/Paris';
let _fmtParis = null, _fmtParisZone = '';
// (7 nov., vitesse) Mémoire à la minute (le résultat est à la minute).
// ⚠️ (29 déc., revue) …PAR FUSEAU : deux comptes de deux sites (eBay.fr, eBay.co.uk) affichés ensemble ne partagent plus une heure.
const _memoPartsParis = new Map();
function poserFuseauEbay(tz) {
  const z = String(tz || 'Europe/Paris');
  if (z === FUSEAU_PARIS) return;
  FUSEAU_PARIS = z;
}
// (29 déc., revue) Un calcul fait dans le fuseau d'UN compte, sans laisser ce fuseau posé pour les autres écrans : chaque ligne
// des Programmées (vue « Tous les comptes ») se lit et se déplace à l'heure de SON site.
function avecFuseauEbay(tz, fn) {
  const avant = FUSEAU_PARIS;
  poserFuseauEbay(tz);
  try { return fn(); } finally { poserFuseauEbay(avant); }
}
const fuseauCompteEbay = (ref) => fuseauDuSite((marcheEbayDeRef(ref || 'principal') || {}).site);
function partsParis(ms) {
  const cle = FUSEAU_PARIS + '|' + Math.floor(ms / 60000);
  const vu = _memoPartsParis.get(cle);
  if (vu) return { ...vu };
  const r = partsParisCalc(ms);
  if (_memoPartsParis.size > 20000) _memoPartsParis.clear();
  _memoPartsParis.set(cle, r);
  return { ...r };
}
function partsParisCalc(ms) {
  if (!_fmtParis || _fmtParisZone !== FUSEAU_PARIS) { _fmtParisZone = FUSEAU_PARIS; _fmtParis = null; }
  if (!_fmtParis) _fmtParis = new Intl.DateTimeFormat(localeCourante(), { timeZone: FUSEAU_PARIS, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = {};
  for (const p of _fmtParis.formatToParts(new Date(ms))) o[p.type] = p.value;
  const y = +o.year, mo = +o.month, d = +o.day, h = (+o.hour) % 24, mi = +o.minute;
  const pad = (n) => String(n).padStart(2, '0');
  return { y, mo, d, h, mi, date: `${y}-${pad(mo)}-${pad(d)}`, heure: `${pad(h)}:${pad(mi)}`, jour: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() };
}
// « 2026-10-23 » + « 19:00 » (heure de Paris) → instant UTC. TROIS issues :
// `{ms}` · `{ambigu, ms}` (la nuit du changement d'heure, 02:00–02:59 existe
// deux fois : `ms` = la première) · `{inexistant}` (l'heure sautée au
// printemps) · `{invalide}`.
function parisVersUtc(date, heure) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || '')), h = /^(\d{1,2}):(\d{2})$/.exec(String(heure || ''));
  if (!m || !h) return { invalide: true };
  const y = +m[1], mo = +m[2], d = +m[3], hh = +h[1], mi = +h[2];
  if (hh > 23 || mi > 59 || mo < 1 || mo > 12) return { invalide: true };
  const base = Date.UTC(y, mo - 1, d, hh, mi);
  if (new Date(base).getUTCDate() !== d) return { invalide: true };
  const voulu = `${String(hh).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
  const ok = [];
  for (const dec of [1, 2]) { const t = base - dec * 3600000; const p = partsParis(t); if (p.date === `${m[1]}-${m[2]}-${m[3]}` && p.heure === voulu) ok.push(t); }
  if (!ok.length) return { inexistant: true };
  if (ok.length > 1) return { ambigu: true, ms: Math.min(...ok) };
  return { ms: ok[0] };
}
// Le jour suivant, dans le calendrier (pas « + 24 h » : après le 25 octobre
// une journée dure 25 h, et « 18:00 tous les jours » deviendrait 17:00).
const jourSuivant = (date) => { const [y, mo, d] = date.split('-').map(Number); const t = new Date(Date.UTC(y, mo - 1, d + 1)); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`; };   // calendrier pur (aucun instant)
const minutesDe = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '')); return m ? (+m[1]) * 60 + (+m[2]) : NaN; };
// (29 déc., revue) Les jours dans la langue de l'app (Intl, `localeCourante`), plus en français écrit en dur : 0 = dimanche.
const _joursMemo = new Map();
const nomsJours = (style) => {
  const k = localeCourante() + '|' + style; const vu = _joursMemo.get(k); if (vu) return vu;
  let l; try { const f = new Intl.DateTimeFormat(localeCourante(), { weekday: style, timeZone: 'UTC' }); l = Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2024, 0, 7 + i)))); } catch (_) { l = ['D', 'L', 'M', 'M', 'J', 'V', 'S']; }
  _joursMemo.set(k, l); return l;
};
// ⟦← App.jsx #10⟧
// « ven. 23 oct. » (un jour de Paris, donné « YYYY-MM-DD »).
const jourParisTexte = (date) => { const [y, mo, d] = String(date).split('-').map(Number); try { return new Intl.DateTimeFormat(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, mo - 1, d))); } catch (_) { return `${d}/${mo}`; } };
// « ven. 23 oct. à 19:00 » pour un instant.
const quandParisTexte = (ms) => { const p = partsParis(ms); return tr('rea.jourA', { jour: jourParisTexte(p.date), heure: p.heure }); };   // (29 déc., revue) « à » de SA langue

// ── LES HEURES D'UN LOT (une fonction PURE du temps, sans aucun hasard) ──────
// Règle, dans le calendrier de Paris :
//   · la première annonce part au premier moment AUTORISÉ à partir du départ
//     (un jour coché, dans la plage « de–à ») ;
//   · les suivantes, un ÉCART FIXE plus tard (des minutes réelles) ;
//   · au plus `parJour` par jour ; plage dépassée ou quota du jour atteint ⇒
//     le prochain jour coché, à l'ouverture de la plage ;
//   · « Maintenant » : la première part tout de suite (sans programmation) si
//     le moment est autorisé ; jamais une annonce programmée à moins de
//     20 minutes (eBay en exige 15 ; 5 de marge pour confirmer) ;
//   · au-delà de 3 semaines (la limite d'eBay), on s'arrête : les brouillons
//     restants RESTENT des brouillons, et on dit combien.
const PLANIF_MIN_MS = 20 * 60 * 1000;
const PLANIF_HORIZON_MS = 21 * 86400000 - 10 * 60 * 1000;
function heuresDuLot({ depart, parJour, de, a, jours, ecart, n, maintenant }) {
  const deMin = minutesDe(de), aMin = minutesDe(a);
  const pas = Number(ecart), quota = Math.floor(Number(parJour));
  if (!(Number.isFinite(deMin) && Number.isFinite(aMin) && deMin <= aMin)) return { erreur: tr('ebm.plan.plage') };
  if (!(pas >= 1 && quota >= 1)) return { erreur: tr('ebm.plan.rythme') };
  if (!Array.isArray(jours) || !jours.some(Boolean)) return { erreur: tr('ebm.plan.jour') };
  const ouverture = (date) => { const r = parisVersUtc(date, de); return r.ms != null ? r.ms : parisVersUtc(date, `${String(Math.min(23, Math.floor(deMin / 60) + 1)).padStart(2, '0')}:${String(deMin % 60).padStart(2, '0')}`).ms; };
  let cur, immediatPossible = false;
  if (depart === 'maintenant') { cur = maintenant; immediatPossible = true; }
  else {
    const r = parisVersUtc(depart && depart.date, depart && depart.heure);
    if (r.invalide) return { erreur: tr('ebm.plan.depart') };
    if (r.inexistant) return { erreur: tr('ebm.plan.inexistant') };
    if (r.ambigu) return { erreur: tr('ebx.cetteHeureExisteDeux') };
    cur = Math.max(r.ms, maintenant + PLANIF_MIN_MS);
  }
  const heures = []; let horsHorizon = 0; let jourCourant = null, nJour = 0, garde = 0;
  while (heures.length + horsHorizon < n && garde++ < 20000) {
    if (horsHorizon || cur > maintenant + PLANIF_HORIZON_MS) { horsHorizon++; continue; }
    const p = partsParis(cur); const min = p.h * 60 + p.mi;
    if (!jours[p.jour] || min > aMin || (jourCourant === p.date && nJour >= quota)) { cur = ouverture(jourSuivant(p.date)); immediatPossible = false; continue; }
    if (min < deMin) { cur = ouverture(p.date); immediatPossible = false; continue; }
    const immediat = immediatPossible && heures.length === 0 && cur === maintenant;
    if (!immediat && cur < maintenant + PLANIF_MIN_MS) { cur = maintenant + PLANIF_MIN_MS; immediatPossible = false; continue; }
    if (jourCourant !== p.date) { jourCourant = p.date; nJour = 0; }
    heures.push({ ms: cur, immediat, date: p.date, heure: p.heure, utc: immediat ? '' : new Date(cur).toISOString() });
    nJour++; immediatPossible = false;
    cur += pas * 60000;
  }
  return { heures, horsHorizon };
}

// ── LE RYTHME : un réglage SYNCHRONISÉ, propre à chaque vendeur ───────────────
// (`vrm_ebay_rythme`, rattrapé par `onCloudReady` seulement s'il est resté au
// défaut, §5.49). Les préréglages de départ sont modifiables : « Ce soir
// 20 h » n'est qu'une habitude, pas une mesure.
const EBAY_ECARTS = [15, 30, 45, 60, 90, 120, 180];
const EBAY_RYTHME_DEFAUT = {
  parJour: 3, de: '18:00', a: '21:00', jours: [true, true, true, true, true, true, true], ecart: 30, ordre: 'selection',
  preregles: [
    { id: 'maintenant', jour: 'maintenant', heure: '' },
    { id: 'soir', jour: 'auj', heure: '20:00' },
    { id: 'demain', jour: 'demain', heure: '12:30' },
    { id: 'dimanche', jour: 'dow0', heure: '20:00' },
  ],
  risqueCompris: false,
};
const rythmeEbay = (v) => {
  const r = { ...EBAY_RYTHME_DEFAUT, ...(v && typeof v === 'object' ? v : {}) };
  if (!Array.isArray(r.jours) || r.jours.length !== 7) r.jours = EBAY_RYTHME_DEFAUT.jours;
  if (!Array.isArray(r.preregles) || !r.preregles.length) r.preregles = EBAY_RYTHME_DEFAUT.preregles;
  return r;
};
const libellePreregle = (p) => {
  if (!p || p.jour === 'maintenant') return tr('ebm.pre.maintenant');
  const h = String(p.heure || '').replace(/^0/, '').replace(':00', ' h').replace(':', ' h ');
  if (p.jour === 'auj') return tr(minutesDe(p.heure) >= 17 * 60 ? 'ebm.pre.soir' : 'ebm.pre.auj', { h });
  if (p.jour === 'demain') return tr('ebm.pre.demain', { h });
  const k = /^dow(\d)$/.exec(p.jour || ''); return k ? nomsJours('long')[+k[1]].replace(/^./, (c) => c.toUpperCase()) + ' ' + h : h;
};
// Le départ concret d'un préréglage : `'maintenant'` ou `{date, heure}` (Paris).
function departDePreregle(p, maintenant) {
  if (!p || p.jour === 'maintenant') return 'maintenant';
  const auj = partsParis(maintenant).date;
  if (p.jour === 'auj') return { date: auj, heure: p.heure };
  if (p.jour === 'demain') return { date: jourSuivant(auj), heure: p.heure };
  const k = /^dow(\d)$/.exec(p.jour || ''); if (!k) return { date: auj, heure: p.heure };
  let d = auj;
  for (let i = 0; i < 8; i++) {
    const [y, mo, dd] = d.split('-').map(Number);
    const r = parisVersUtc(d, p.heure);
    if (new Date(Date.UTC(y, mo - 1, dd)).getUTCDay() === +k[1] && r.ms != null && r.ms > maintenant) return { date: d, heure: p.heure };
    d = jourSuivant(d);
  }
  return { date: auj, heure: p.heure };
}

// ── LES FRAIS D'eBAY, EN FRANÇAIS ─────────────────────────────────────────────
// Lus PAR NOM par le serveur (`frais.total` = ListingFee, le total) ; un nom
// qu'on ne connaît pas s'affiche tel quel plutôt que d'être deviné.
const NOMS_FRAIS_EBAY = { InsertionFee: 'ebm.frais.insertion', SchedulingFee: 'ebm.frais.programmation', GalleryFee: 'ebm.frais.galerie', GalleryPlusFee: 'ebm.frais.galeriePlus', SubtitleFee: 'ebm.frais.sousTitre', BoldFee: 'ebm.frais.gras', FeaturedFee: 'ebm.frais.miseEnAvant', InternationalInsertionFee: 'ebm.frais.international', ListingDesignerFee: 'ebm.frais.modele' };   // (24 déc.) des clés, lues par tr()
// ⟦← App.jsx #11⟧
// (23 octobre, revue) Un prix eBay avec SA devise : « 95,00 € », « 95,00 USD »,
// devise inconnue ⇒ aucun symbole. UNE règle pour la carte des annonces et les
// inactives (§11) — `eurEbay` ajoutait « € » à un prix en dollars (« 95,00 € USD »).
// (6 nov., v36-visuel-2) La règle unique des euros (`montant`, src/format.js) : les centimes
// seulement s'ils existent (« 84 € », « 74,50 € ») ; SA devise dite (« 95,00 $ ») ; devise
// inconnue ⇒ aucun symbole (« 60 »). Jamais convertie (§1).
const prixEbayTexte = (n, c) => { if ((c === 'GBP' || c === 'USD') && Number.isFinite(Number(n))) return formaterMontantEbay(Number(n).toFixed(2), c); const t = montant(Number(n), { devise: c || 'EUR' }); return c ? t : t.replace(/\s€$/, ''); };
// Les lignes à montrer pour une vérification : la programmation TOUJOURS (son
// montant, ou « pas su » quand eBay ne l'a pas annoncée sur une annonce
// programmée), la mise en vente, puis tout autre frais non nul.
function lignesFraisEbay(frais, programmee) {
  const f = frais || {};
  const out = [];
  if (programmee) out.push({ cle: 'programmation', nom: tr('ebm.frais.programmation'), montant: f.programmation == null ? null : f.programmation });
  out.push({ cle: 'insertion', nom: tr('ebm.frais.insertion'), montant: f.insertion == null ? null : f.insertion });
  for (const l of (f.lignes || [])) if (!/^(InsertionFee|Schedul)/i.test(l.nom)) out.push({ cle: l.nom, nom: NOMS_FRAIS_EBAY[l.nom] ? tr(NOMS_FRAIS_EBAY[l.nom]) : l.nom, montant: l.montant });
  return out;
}

// ── LES BROUILLONS eBAY : une ligne DÉDIÉE par vendeur (`ebay_brouillons`) ───
// Jamais dans `main` (la ligne la plus lue du projet, §4.4). Lue projetée.
// TROIS états : `null` = pas su (la base n'a pas répondu) · un objet = lu
// (vide si aucun brouillon). Une modification relit, fusionne, réécrit — et
// n'écrit RIEN si la lecture a échoué : repartir d'un objet vide effacerait
// tous ses brouillons (la famille « lecture KO, écriture OK », §5).
async function lireBrouillonsEbay() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.ebay_brouillons&select=items:data->items`, { headers: sbAuth() });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    const it = rows[0] && rows[0].items;
    const out = (it && typeof it === 'object' && !Array.isArray(it)) ? it : {};
    // Un brouillon publié garde l'IDENTITÉ de sa paire (`pairId`) et son annonce.
    // (19 nov.) Un brouillon relu plus tard : sa paire seulement (son N° a pu changer de fiche depuis — panne du 11–18 oct.).
    try { for (const b of Object.values(out)) { const iid = b && ((b.programme && b.programme.itemId) || b.itemId); if (b && b.pairId && iid) noterLienEbay(iid, b.pairId, b.numero, 'brouillon'); } } catch (_) {}
    return out;
  } catch (_) { return null; }
}
// (12 nov., revue de robustesse, point 20) Par COMPARER-ET-ÉCHANGER sur `data.rev`
// (src/ligneCas.js), relue PROJETÉE (`items`, `rev` : jamais `select=data`) : deux
// onglets, ou l'agent eBay, qui touchent deux brouillons différents en même temps
// gardent les deux — devancé ⇒ relu, `changer` rejoué sur la ligne fraîche.
async function modifierBrouillonsEbay(changer) {
  let items = null, inchange = false, erreur = false;
  const res = await modifierLigneCas({ base: SUPABASE_URL, id: 'ebay_brouillons', entetes: (x) => sbAuth(x), estampille: withOwner,
    select: 'items:data->items,rev:data->rev', deLigne: (row) => ({ items: row.items, rev: row.rev }),
    modifier: (actuel) => {
      const it = actuel && actuel.items;
      const cur = (it && typeof it === 'object' && !Array.isArray(it)) ? it : {};
      try { items = changer({ ...cur }); } catch (_) { erreur = true; return undefined; }
      // (6 octobre) `false` : rien à changer (la relecture a montré qu'il ne fallait
      // pas écrire) — on n'écrit RIEN, pas même la ligne telle qu'on l'a lue.
      if (items === false) { items = cur; inchange = true; return undefined; }
      inchange = false;
      // (23 déc., finitions-ebay) L'échéance de la ligne (src/ebay/prevuesHorloge.js) : l'horloge serveur ne relit que les lignes dues.
      return { items, majAt: Date.now(), prochaine: prochaineEcheanceEbay(items, Date.now()) };
    } });
  if (erreur) return { ok: false, raison: 'erreur' };
  if (!res.ok) return { ok: false, raison: res.raison === 'lecture' ? 'lecture' : 'ecriture' };
  return inchange ? { ok: true, items, inchange: true } : { ok: true, items };
}
const idBrouillonEbay = () => { try { if (crypto && crypto.randomUUID) return 'b-' + crypto.randomUUID().slice(0, 13); } catch (_) {} return 'b-' + Date.now().toString(36); };
// L'identifiant d'ENVOI (32 hex) : eBay refuse un second ajout portant le même
// (488) — c'est ce qui empêche une coupure réseau de créer deux annonces.
const uuidEnvoiEbay = () => { try { if (crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '').toUpperCase(); } catch (_) {} const h = () => Math.floor(Date.now() * 1000 % 65536).toString(16).padStart(4, '0'); return (Date.now().toString(16) + h() + h() + h() + h() + h()).toUpperCase().slice(0, 32).padEnd(32, '0'); };
// Un brouillon → l'annonce qui part chez eBay. UNE règle pour le formulaire
// (« Vérifier », « Publier ») ET la liste des brouillons (§11) : impossible de
// vérifier autre chose que ce qu'on programme.
// (28 déc., ext. 5.818 `lireannonce` — Julien : « des erreurs comme ça, on ne peut pas en avoir d'autres ») Les photos qui manquent :
// l'extension connectée à CE compte les relit sur Vinted (commande `lireAnnonce`, ou `photos` d'une extension plus ancienne), sinon
// la raison PRÉCISE (`lireAnnonce.raison.*`) — jamais « ouvre Vinted ». `uid` inconnu ⇒ c'est l'extension qui vérifie le compte.
function voiePhotosVinted(uid) {
  const connecte = uid ? compteConnecteIci('vinted', String(uid)) : null;
  const v = voieLireAnnonce({ sait: extSait(CAP_LIRE_ANNONCE), connecte });
  return v.ok ? { ok: true, nouvelle: true } : (vmrExtPresent() && connecte === true ? { ok: true, nouvelle: false } : v);
}
const gestePhotosVinted = (uid, cle = 'ebm.photos.relitExt') => { const v = voiePhotosVinted(uid); return v.ok ? tr(cle) : tr(cleRaisonLecture(v.raison)); };
function itemDeBrouillon(d) {
  if (!d) return { err: tr('ebm.br.introuvable') };
  const cat = d.categorie || {};
  if (!cat.id) return { err: tr('ebm.br.categorie') };
  const asp = d.aspects || {};
  const manquants = (cat.requis || []).filter((n) => !String(asp[n] || '').trim());
  if (manquants.length) return { err: tr('ebm.br.completer', { liste: manquants.join(', ') }) };
  const urls = (d.photos || []).map((s) => String(s || '').trim()).filter((s) => /^https?:\/\//.test(s));
  if (!urls.length) return { err: tr('ebm.br.article') };
  if (Number(d.photosTotal) > urls.length) return { err: tr('ebm.photos.partielles', { n: urls.length, total: Number(d.photosTotal) }) + ' · ' + gestePhotosVinted(null, 'ebm.photos.rouvrirBrouillon') };
  if (!String(d.prix == null ? '' : d.prix).trim()) return { err: tr('ebm.br.prix') };
  // (19 oct., revue « argent ») « 1.250 » partait en 1,25 €, « 74 € » en NaN :
  // la MÊME lecture que toute saisie de montant (`montantSaisi`) — le serveur
  // refuse aussi (`prixLu`), ceci dit pourquoi AVANT d'envoyer.
  { const px = montantSaisi(typeof d.prix === 'number' ? String(d.prix) : d.prix); if (!(px > 0)) return { err: tr('ebm.br.prixLu') }; }
  // L'IDENTITÉ de la paire part avec l'annonce : le serveur en fait le SKU
  // `VRM-{n°}` (§5). Un numéro illisible ne part pas : mieux vaut pas de lien
  // qu'un faux.
  // (24 déc., ebay-p0) L'ÉTAT est EXIGÉ, comme pour la programmation : vide, rien ne part (avant : « Occasion » en silence,
  // une paire neuve partait d'occasion, moins chère, et appelait les retours).
  if (!/^\d{4}$/.test(String(d.etat == null ? '' : d.etat))) return { err: tr('ebp0.etat.manque') };
  const numero = d.numero && skuEbayDe(d.numero) ? cleNum(d.numero) : '';
  // (9 octobre) LA RÈGLE D'OFFRE de la nouvelle annonce : c'est eBay qui
  // acceptera, au montant fixé. Validée ici (la même règle que la carte et la
  // route, `valideRegleOffre`) ; sans règle, l'`item` est EXACTEMENT celui
  // d'avant (même clé de vérification, mêmes corps envoyés).
  const offreA = String(d.offreAccepte == null ? '' : d.offreAccepte).trim();
  const offreR = String(d.offreRefuse == null ? '' : d.offreRefuse).trim();
  let offre;
  if (offreA || offreR) {
    const a = montantSaisi(offreA), r = montantSaisi(offreR);      // null (vide) · nombre · NaN (illisible ⇒ refusé par valideRegleOffre)
    const prix = Number(String(d.prix).replace(',', '.'));
    const v = valideRegleOffre({ accepte: a, refuse: r, prix });
    if (!v.ok) return { err: tr('ebm.br.regle', { raison: texteRegleOffre(v) }) };
    if (v.accepte != null) {
      const bas = seuilTropBas(v.accepte, prix);
      if (bas && d.offreSousMoitie !== true) return { err: tr('ebm.br.moitie') };
      offre = { accepte: v.accepte, refuse: v.refuse == null ? null : v.refuse, ...(bas ? { sousMoitie: true } : {}) };
    }
  }
  // (11 nov., ebay-complet) TOUS LES RÉGLAGES eBAY de ce brouillon (feuille « Tous
  // les réglages ») : seul ce qui DIFFÈRE d'avant part (`parametresServeur`) ; un
  // brouillon sans réglage garde EXACTEMENT l'item d'avant. Le serveur relit tout.
  const pa = d.reglages ? parametresServeur(d.reglages, { type: d.typeCompte || '' }) : null;
  if (pa && pa.format === 'enchere' && String(d.quantite || '1').trim() !== '1') return { err: tr('ebay.err.enchereQuantite') };
  if (pa && pa.format === 'enchere' && offre) return { err: tr('ebay.err.enchereOffre') };
  // (9 déc., lot ebay-lot-boite-defauts) UN LOT (ses N°, choisis par SES touchers) part sous le SKU `VRM-LOT-…` ; SES
  // défauts en tête de la description et dans ConditionDescription ; SES cases (boîte, étiquettes…) dites, et posées
  // dans la caractéristique eBay qui leur correspond. Rien de tout ça ⇒ l'item d'avant AU CARACTÈRE PRÈS.
  const lotN = Array.isArray(d.lot) && d.lot.length ? d.lot.map(cleNum) : null;
  if (lotN && !skuLot(lotN)) return { err: tr('ebld.err.lot') };
  if (lotN && String(d.quantite || '1').trim() !== '1') return { err: tr('ebld.err.quantite') };
  let store = {}; try { store = load(CLE_DETAILS_EBAY, {}) || {}; } catch (_) { store = {}; }
  const titres = Array.isArray(d.lotTitres) ? d.lotTitres : [];
  const arts = lotN ? lotN.map((n, i) => ({ num: n, titre: titres[i] || '', details: detailsDe(store, n) })) : (numero ? [{ num: numero, titre: '', details: detailsDe(store, numero) }] : []);
  const comp = composerDescription({ texte: descriptionEbayPropre(d.description) || (lotN ? '' : d.titre), articles: arts, lot: !!lotN, photos: urls, t: tr });
  const aspF = aspectsAvecAccessoires(asp, cat.accAspects, arts.map((a) => a.details));
  // (23 déc., ebay-publier-ia) Une annonce préparée par l'IA : SES mesures (posées ou lues) ajoutées sous la description, puis le
  // HTML simple lisible au téléphone — seulement quand rien d'autre n'a déjà composé la description (lot, défauts, cases) et
  // qu'aucun code refusé par eBay n'y est (codeRefuse). Sans `d.ia` : l'item d'avant AU CARACTÈRE PRÈS.
  if (d.ia && d.ia.mobile === true && !comp.ajoute) {
    const mes = d.ia.mesures && typeof d.ia.mesures === 'object' ? d.ia.mesures : {};
    const nomsMes = Object.fromEntries(['longueur', 'aisselles', 'epaules', 'manches', 'taille', 'hanches', 'entrejambe'].map((k) => [k, tr('epia.mes.' + k)]));
    const blocMes = d.ia.forme ? texteMesures(mes, d.ia.forme, nomsMes, tr('epia.mesures')) : '';
    const base = String(comp.description || d.titre || '');
    const t = blocMes && !base.includes(blocMes) ? base + '\n\n' + blocMes : base;
    const h = htmlMobile(t);
    if (!codeRefuse(h).length) comp.description = h;
  }
  // (11 déc., lot ebay-publier) SA règle d'expédition (choisie dans « Livraison ») : l'`item` la porte ; sans elle,
  // livraison gérée par eBay, l'item d'avant au caractère près (§2.8).
  const livP = d.livraison && d.livraison.mode === 'politique' && ID_POLITIQUE.test(String(d.livraison.politique || '')) ? String(d.livraison.politique) : '';
  if (d.livraison && d.livraison.mode === 'politique' && !livP) return { err: tr('epubl.bloque.livraison.choisir') };
  return { item: { title: d.titre, categoryId: cat.id, price: String(d.prix).trim().replace(',', '.'), quantity: d.quantite || '1', conditionId: String(d.etat), description: comp.description || d.titre, photos: urls, aspects: aspF, ebayGere: true, ...(livP ? { livraison: 'politique', politiqueExpedition: livP } : {}), ...(numero && !lotN ? { numero } : {}), ...(lotN ? { lot: lotN } : {}), ...(comp.conditionDescription ? { conditionDescription: comp.conditionDescription } : {}), ...(offre ? { offre } : {}), ...(pa ? { parametres: pa } : {}) } };
}
// (11 nov.) La phrase d'une erreur d'eBay : ce qui ne va pas, puis le geste ; le
// message d'eBay reste dit tel quel à côté (`traduireErreur`, src/ebay/parametres.js).
function erreurEbay(j, repli) {
  const t = traduireErreur(j);
  const nom = t.nom ? ` « ${t.nom} »` : '';
  // (24 déc., ebay-p0) Un code connu de LA table d'erreurs : le même texte et le même geste que Gérer (`clesErreur`).
  const k = clesErreur(t);
  return { cle: t.cle, phrase: tr(k.phrase, { nom }) + (t.eec && nom ? nom : ''), geste: tr(k.geste, { nom }), brut: (j && j.error) || repli || '' };
}
// (29 déc., revue) Un refus d'eBay en une ligne : ce qui ne va pas, puis le geste (traduits) — jamais le message brut seul,
// jamais un repli sans geste. Le texte d'eBay, s'il y en a un, se lit sous « Pourquoi ? » là où l'écran en a la place.
// `repliCle` : la phrase (avec SON geste) à dire quand eBay n'a donné aucune raison connue — plus « eBay refuse cette annonce »
// pour une offre, une promotion ou une remise en vente.
const texteRefusEbay = (j, repliCle) => {
  const t = traduireErreur(j);
  if (repliCle && !t.eec && (!t.cle || t.cle === 'autre')) return tr(repliCle);
  const e = erreurEbay(j); return [e.phrase, e.geste].filter(Boolean).join(' ');
};
// (29 déc., revue) eBay n'a rien répondu (réseau coupé, 504) — ce n'est pas un refus.
const coupureEbay = (code, j) => code === 0 || code === 504 || !j || (j && j.reason === 'incertain');
// Ce qui rend une vérification caduque : l'annonce OU l'heure ont changé.
const cleVerifEbay = (item, utc) => { try { return JSON.stringify([item, utc || '']); } catch (_) { return ''; } };
// ⟦← App.jsx #12⟧
// (24 déc., ebay-p0) « 45 £ », jamais « 45 GBP » : le symbole de la devise du site, lu par Intl (src/ebay/justesse.js).
const symboleEbayDeRef = (ref) => symboleDevise(marcheEbayDeRef(ref).devise || 'EUR', localeCourante());
// ⟦← App.jsx #13⟧
// ════════════════════════════════════════════════════════════════════════════
// eBay — LA RÈGLE D'OFFRE (9 octobre) : « au-dessus, ça accepte » — c'est
// eBAY qui accepte, au seuil que Julien fixe, annonce par annonce, sur SON clic.
// Julien : « je veux juste définir une règle sur chaque annonce et à chaque
// offre au-dessus ça accepte » (puis « eBay seulement »). Le réglage NATIF
// d'eBay (Offre directe : seuil d'acceptation, refus facultatif) : VRM pose le
// seuil sur l'annonce, il n'appelle jamais une route d'acceptation. Vinted
// n'est PAS touché (§3 : retiré le 5 octobre, à sa demande).
// Trois états par annonce, jamais deux : connue · aucune · pas su — « pas su »
// n'affiche aucun montant et ne dit jamais « aucune ».
// ════════════════════════════════════════════════════════════════════════════
// LA RÈGLE PARTAGÉE (§11) : copies IDENTIQUES de `api/_lib/ebay.js` —
// `audit-ebay-route.cjs` compare leurs sorties.
// accepte : number | null (null = pas de règle d'acceptation)
// refuse  : number | null | undefined (undefined = « ne touche pas au refus »)
// prix    : number | null (null = pas encore connu : la route le relit chez eBay)
const MONTANT_MAX = 99999.99;
// ⚠️ (11 octobre, revue) Au moins UN centime une fois arrondi (1e-9 passait
// « > 0 » et partait à eBay en 0.00) — la copie de la route, au caractère près.
function montantOk(v) {
  return typeof v === 'number' && Number.isFinite(v) && v <= MONTANT_MAX && Math.round(v * 100) >= 1
    && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
}
function valideRegleOffre({ accepte, refuse, prix }) {
  if (accepte !== null && !montantOk(accepte)) return { ok: false, code: 'montant', err: 'Un montant en euros, par exemple 72 ou 72,50.' };
  if (refuse !== undefined && refuse !== null && !montantOk(refuse)) return { ok: false, code: 'refuse-montant', err: 'Le refus : un montant en euros, par exemple 50.' };
  const A = accepte === null ? null : Math.round(accepte * 100);
  const R = (refuse === undefined || refuse === null) ? refuse : Math.round(refuse * 100);
  if (A === null && R != null) return { ok: false, code: 'refuse-seul', err: 'Le refus va avec un montant d\'acceptation.' };
  if (A !== null && R != null && R >= A) return { ok: false, code: 'refuse', err: 'Le refus doit être sous le montant d\'acceptation.' };
  if (A !== null && prix != null && Number.isFinite(prix) && A >= Math.round(prix * 100)) return { ok: false, code: 'seuil-prix', err: `Ce montant doit rester sous le prix de l'annonce (${(prix).toFixed(2).replace('.', ',')}\u00a0€) : eBay refuse une règle égale ou supérieure au prix.` };
  return { ok: true, accepte: A === null ? null : A / 100, refuse: R === undefined ? undefined : (R === null ? null : R / 100) };
}
// (24 déc., traduction) Le texte d'un refus de `valideRegleOffre` dans la langue : par son CODE (la règle reste celle du serveur).
function texteRegleOffre(v) {
  if (!v || !v.code) return (v && v.err) || '';
  if (v.code === 'seuil-prix') return tr('ebm.regle.seuilPrix', { prix: v.err.match(/\(([^)]*)\)/) ? v.err.match(/\(([^)]*)\)/)[1] : '' });
  return aCleTr('ebm.regle.' + v.code) ? tr('ebm.regle.' + v.code) : v.err;
}
// (24 déc., traduction) « ce que je n'ai pas pu lire » : l'identité reste la phrase française (elle se compare d'un écran à
// l'autre, `dejaDit`) ; seul l'AFFICHAGE passe par tr(). Une phrase inconnue s'affiche telle quelle.
const LIB_PAS_SU = { 'tes ventes Vinted': 'ebm.ps.ventesVinted', 'tes ventes eBay': 'ebm.ps.ventesEbay', 'tes ventes Leboncoin': 'ebm.ps.ventesLbc', 'tes annonces Vinted': 'ebm.ps.annoncesVinted', 'tes annonces Leboncoin': 'ebm.ps.annoncesLbc' };
const libPasSu = (l) => (LIB_PAS_SU[l] ? tr(LIB_PAS_SU[l]) : (/^les ventes Vinted de /.test(String(l)) ? tr('ebm.ps.ventesDe', { comptes: String(l).replace(/^les ventes Vinted de /, '') }) : l));
const listePasSu = (l) => (l.length === 1 ? libPasSu(l[0]) : tr('ebm.ni', { a: l.slice(0, -1).map(libPasSu).join(', '), b: libPasSu(l[l.length - 1]) }));
// ⟦← App.jsx #14⟧
// Un montant TAPÉ : '' ⇒ null · « 72 », « 72,5 », « 72.50 » ⇒ nombre · le reste
// ⇒ NaN (`valideRegleOffre` le refuse avec la phrase qui dit quoi taper).
function montantSaisi(s) {
  const t = String(s == null ? '' : s);
  if (!t.trim()) return null;
  if (!/^\s*\d{1,5}([.,]\d{1,2})?\s*$/.test(t)) return NaN;
  return Number(t.trim().replace(',', '.'));
}
// « Une règle pour toutes » : le seuil d'un pourcentage du prix, arrondi au
// centime SUPÉRIEUR (jamais sous le pourcentage choisi : l'arrondi à l'euro du
// dessous perdait jusqu'à 3 points sur les petits prix, au profit de
// l'acheteur). 50 à 99 % ; null si le prix est trop bas pour un seuil.
function seuilDePourcent(prix, pct) {
  const C = Math.round(Number(prix) * 100);
  if (!(C > 0) || !Number.isInteger(pct) || pct < 50 || pct > 99) return null;
  const X = Math.ceil(C * pct / 100);
  return (X > 0 && X < C) ? X / 100 : null;
}
// ⟦← App.jsx #15⟧
// L'ÂGE d'une règle lue, en jours entiers — UNE règle pour la carte (« lue il y
// a N j ») ET le bloc d'en haut (« dont N lue(s) il y a plus de 7 jours »), §11.
// (11 octobre) Deux seuils pour une même notion — `> 7 × 24 h` en haut, jours
// arrondis `> 7` sur la carte — faisaient dire au bloc, pour une lecture de
// 7 j ½, ce qu'aucune carte ne disait.
const REGLE_VIEILLE_J = 7;
function ageRegleJ(et, maintenant) {
  if (!et || et.etat !== 'connue' || !(Number(et.lueA) > 0)) return null;
  return Math.floor(((Number.isFinite(maintenant) ? maintenant : Date.now()) - Number(et.lueA)) / 86400000);
}
const regleVieille = (et, maintenant) => { const a = ageRegleJ(et, maintenant); return a != null && a > REGLE_VIEILLE_J; };
// ⟦← App.jsx #16⟧
// ⚠️⚠️ (11 octobre, revue) Les « pas su » qu'une relecture chez eBay NE LÈVE PAS
// — UNE règle pour la ligne du haut, « Relire chez eBay » et « Une règle pour
// toutes » (§11) : notre propre lecture ratée (« illisible » : rouvrir
// l'écran), une autre devise, et « offres-inconnues » — eBay a RELU le seuil
// mais ne montre pas si les offres y sont activées : relire rend la même
// chose, le geste est de regarder l'annonce sur eBay. La carte le disait ; la
// ligne du haut et l'aperçu du lot disaient « pas encore lue — relis-la », et
// la relecture tournait en boucle sur la même annonce.
// (11 octobre, revue — tour 3) + « pas-sur-ce-compte » : eBay vient de dire,
// sur sa liste COMPLÈTE, que l'annonce n'est plus en vente sur ce compte
// (terminée, vendue, déplacée) — relire rendrait la même chose ; le geste est
// de relire la LISTE (une synchro), que l'écran lance lui-même.
const PAS_SU_SANS_RELECTURE = ['illisible', 'devise', 'offres-inconnues', 'pas-sur-ce-compte'];
const seRelitChezEbay = (e) => !!e && e.etat === 'pas-su' && !PAS_SU_SANS_RELECTURE.includes(e.raison);
// ⟦← App.jsx #17⟧
// UNE phrase pour la carte ET le lot (§11) : une offre déjà faite, qui attend
// encore la réponse, peut être acceptée par eBay au moment même de la pose.
const texteOffresDejaFaites = (n, total) => (!(n > 0) ? '' : (total === 1 ? tr('ebm.offreDejaFaite')
  : tr('ebm.offresDejaFaites', { n })));
// UNE conséquence pour toutes les confirmations d'une règle d'offre (carte,
// « Une règle pour toutes », publication, planificateur) — la décision du
// 9 octobre : la confirmation DIT qu'une offre acceptée vend la paire.
const OFFRE_VEND_LA_PAIRE = () => tr('ebm.offreVend');   // (24 déc.) une fonction : le texte dans la langue du moment
// La règle que l'écran MONTRE, envoyée à la route comme garde (`attendu`) :
// connue/aucune ⇒ ce qu'eBay tenait à la dernière lecture ; « pas su » ⇒
// 'inconnu' — sauf « offres-inconnues », dont le seuil a été relu et que le
// panneau montre (11 octobre, revue).
const attenduDe = (et) => (et && (et.etat === 'connue' || et.etat === 'aucune' || (et.etat === 'pas-su' && et.raison === 'offres-inconnues')) && et.lu) ? { accepte: et.lu.accepte, refuse: et.lu.refuse } : 'inconnu';
// ⟦← App.jsx #18⟧
// LES ISSUES D'UNE POSE / D'UN RETRAIT (la carte ET le geste groupé, §11) —
// sept issues : ok · ecart · offres-inconnues · non-relu · a-revoir · incertain
// · ko. Seul `ok` (eBay relu, conforme) compte « réglée ». `nonNote` : eBay l'a
// fait, VRM n'a pas pu le noter.
// ⚠️ (11 octobre) `verifie: null` veut dire DEUX choses, et la phrase doit venir
// de la même source que la donnée (§5) : SANS lecture, la route n'a pas pu
// relire (« non-relu ») ; AVEC une lecture, elle a relu et le montant est le
// bon — seul l'état des offres (activées ou non) n'est pas montré par eBay
// (« offres-inconnues »). Dire « je n'ai pas pu le relire » sur un seuil relu
// envoyait relire pour un résultat qui serait le même.
function resultatRegleOffre({ code, j }) {
  const lecture = j && j.lecture && typeof j.lecture === 'object' ? j.lecture : null;
  const nonNote = !!(j && j.ok && j.range !== true);
  if (j && j.ok && j.verifie === true) return { issue: 'ok', lecture, inchange: !!j.inchange, apresIncertain: !!j.apresIncertain, nonNote, avertissements: j.avertissements || [], erreurs: j.erreurs || [] };
  if (j && j.ok && j.verifie === false) return { issue: 'ecart', lecture, nonNote, avertissements: j.avertissements || [], erreurs: j.erreurs || [] };
  if (j && j.ok && lecture) return { issue: 'offres-inconnues', lecture, nonNote, avertissements: j.avertissements || [], erreurs: j.erreurs || [] };
  if (j && j.ok) return { issue: 'non-relu', lecture, nonNote, avertissements: j.avertissements || [], erreurs: j.erreurs || [] };
  if (code === 409 && j && ['prix-change', 'regle-changee', 'regle-existante', 'refuse-existant'].includes(j.reason)) return { issue: 'a-revoir', reason: j.reason, lecture, prix: j.prix, msg: j.error || '' };
  if (code === 0 || !j || code === 504 || j.reason === 'incertain') return { issue: 'incertain', lecture, msg: (j && j.error) || tr('ebm.regle.incertain') };
  return { issue: 'ko', lecture, reason: j.reason || '', msg: j.error || tr('ebm.regle.refusee') };
}
// ⚠️ (11 octobre, revue — tour 3) CE QUE LA PUBLICATION A FAIT DE LA RÈGLE :
// la MÊME classification que la carte (`resultatRegleOffre`, §11). Elle ne
// connaissait que `verifie` : `null` AVEC une lecture (seuil relu, offres
// activées ou non pas montré) s'écrivait « pas encore relue » en ambre, pendant
// que la carte et la ligne du haut disaient « eBay montre ton seuil ».
// `offreRep` : l'objet `offre` de la réponse ; `envoyee` : ce qui est parti.
// Rend { issue, ok, msg } — `ok` seulement quand eBay a relu la règle conforme.
function messageOffreCreation(offreRep, envoyee) {
  const o = offreRep && typeof offreRep === 'object' ? offreRep : {};
  const res = resultatRegleOffre({ code: 200, j: { ok: true, verifie: o.verifie, lecture: o.lecture || null, range: o.range === false ? false : true } });
  const L = res.lecture;
  const nonNote = o.range === false ? ' ' + tr('ebm.nonNoteCarte') : '';
  if (res.issue === 'ok') return { issue: 'ok', ok: !nonNote, msg: tr('ebm.creation.ok', { montant: eurEbay(L && L.accepte != null ? L.accepte : envoyee.accepte) }) + nonNote };
  if (res.issue === 'ecart') return { issue: 'ecart', ok: false, msg: (L && L.offresActives === true && L.accepte == null ? tr('ebm.creation.sansMontant') : tr('ebm.creation.pasGardee', { etat: etatEnClair(L) })) + ' — ' + tr('ebm.creation.definir') + nonNote };
  if (res.issue === 'offres-inconnues') return { issue: 'offres-inconnues', ok: false, msg: tr('ebm.creation.inconnues', { montant: eurEbay(L.accepte != null ? L.accepte : envoyee.accepte) }) + nonNote };
  return { issue: 'non-relu', ok: false, msg: tr('ebm.creation.nonRelue') };
}
// La règle d'offre qu'un brouillon a ENVOYÉE avec sa programmation (eBay ne la
// relit pas avant le départ) — la liste des programmées ET l'alerte « à
// annuler » la lisent ici (§11). Un nombre, ou null.
function offreEnvoyeeProgrammee(brouillons, itemId) {
  for (const d of Object.values(brouillons && typeof brouillons === 'object' ? brouillons : {})) {
    if (d && d.programme && String(d.programme.itemId) === String(itemId)) { const a = montantSaisi(d.offreAccepte); return Number.isFinite(a) && a > 0 ? a : null; }
  }
  return null;
}
// L'état LOCAL qu'une issue laisse sur la carte (la carte ET le geste groupé,
// §11) : la lecture rendue par la route quand il y en a une ; sinon « posée
// mais pas relue » ou « incertaine » ; un refus SANS lecture ne change rien.
// `prix` : le prix relu chez eBay (409 « prix-change »), que la carte suit.
function localApresRegle(res) {
  const L = res && res.lecture;
  const prix = res && res.issue === 'a-revoir' && res.reason === 'prix-change' && res.prix != null && Number.isFinite(Number(res.prix)) ? Number(res.prix) : undefined;
  if(L)return {entree:{...L,lu:L.lu!==false},prix};
  if (res && res.issue === 'non-relu') return { entree: { lu: false, raison: 'apres-ecriture', lueA: Date.now() }, prix };
  if (res && res.issue === 'incertain') return { entree: { lu: false, raison: 'incertain', lueA: Date.now() }, prix };
  return { entree: undefined, prix };
}
// Le prix d'achat d'une paire PAR SON N° — seulement si UNE seule fiche porte
// ce N° (ambigu ⇒ absent : rien n'est dit). Le prix d'achat ne se devine
// jamais : la valeur est un nombre (connu) ou null (paire reliée, pas saisi).
function achatParNum(fiches, buyByNum) {
  const n = new Map(), v = new Map();
  for (const f of Object.values(fiches || {})) { const k = cleNum(f && f.numero); if (!k) continue; n.set(k, (n.get(k) || 0) + 1); v.set(k, prixAchatDe(f, buyByNum)); }
  const out = new Map();
  for (const [k, c] of n) if (c === 1) out.set(k, v.get(k));
  return out;
}
// ⟦← App.jsx #19⟧
// ── LE PRIX D'ACHAT D'UNE PAIRE : UNE LECTURE (§11) ─────────────────────────
// Celui saisi sur la fiche, sinon celui saisi PAR NUMÉRO (`vinted_buyprice_by_num`,
// le miroir qui survit à une republication). La carte lisait les deux ; le
// plancher « jamais sous le prix d'achat » des baisses n'en lisait qu'un — mesuré,
// la N°385 (achat 15 € saisi par numéro) se voyait proposer 13 € sur eBay.
// Rend un nombre, ou `null` (inconnu : aucun plancher n'est inventé).
// (29 oct.) Sortie d'`EbayPublier` : l'agent eBay prépare ses annonces avec la
// MÊME lecture de la réponse `pubinfo` (§11).
function catDepuisPubinfoEbay(j, nomForce) {
  if (!(j && j.ok && (j.categorie && (j.categorie.categoryId || j.categorie.suggeree)))) return null;
  const attributs = Array.isArray(j.attributs) && j.attributs.length
    ? j.attributs
    : (j.attributsObligatoires || []).map(n => ({ nom: n, requis: true, mode: 'FREE_TEXT', valeurs: [] }));
  const required = attributs.filter(a => a.requis).map(a => a.nom);
  const catId = (j.categorie && j.categorie.categoryId) || (j.categorie && j.categorie.suggeree && j.categorie.suggeree.categoryId) || '';
  const catNom = nomForce || (j.categorie && j.categorie.suggeree && j.categorie.suggeree.categoryName) || catId;
  const conditions = Array.isArray(j.conditions) && j.conditions.length ? j.conditions : null;
  return { categoryId: catId, categoryName: catNom, required, attributs, cats: Array.isArray(j.categories) ? j.categories : [], conditions };
}
// ── « PUBLIER PARTOUT » → eBay (11 nov., src/publierPartout.js) ─────────────
// La voie eBay de « Publier partout » : un BROUILLON (`ebay_brouillons`), jamais
// une publication. Les MÊMES règles que le formulaire « Vendre une paire » :
// catégorie suggérée par eBay (`pubinfo` → `catDepuisPubinfoEbay`), critères
// remplis par des FAITS Vinted seulement (`autoRemplirAttributs`), état traduit
// vers un état qu'eBay propose (`etatEbayDeVinted`, sinon rien), le N° qui
// devient le SKU `VRM-{n°}` (identité, §5), livraison gérée par eBay (§2.8 :
// aucun port ici, `itemDeBrouillon` pose `ebayGere`). La mise en ligne reste
// celle des brouillons (frais annoncés, une confirmation, P12).
// Lire-fusionner-écrire (`modifierBrouillonsEbay`) : lecture ratée ⇒ RIEN écrit ;
// un brouillon de la même paire (même identifiant d'annonce) ⇒ pas de second.
// p : la paire (`useEbayPaires`) ; { prix, titre } : ce que la feuille a réglé.
// Rend { accepte, etape: 'brouillon', complet, manque, brouillonId, deja } ou { accepte:false, code, raison }.
// (1er janv. 2027) CE QUE VRM REMPLIT POUR eBAY, UNE SEULE FOIS : le brouillon l'écrit, « Vérifier » le juge (`manquesEbayPour`). `lue` :
// eBay a rendu les caractéristiques de SA catégorie (sinon rien n'est dit « prêt »). Aucune écriture ici.
const siteFrEbay = () => { const m = marcheEbayDeRef('principal'); return !m || !m.site || /^(France|FR|EBAY_FR)$/i.test(String(m.site)); };
async function calculerBrouillonEbay(p, { titre: t = '', categorie = null, aspects: aspectsChoisis = null, etatEbay = '', lire = appelEbay } = {}) {
  let cat = null, lue = false;
  let catChoisie = categorie && /^\d{1,9}$/.test(String(categorie.id || '')) ? { id: String(categorie.id), nom: String(categorie.nom || '') } : null;
  const M = { load, appelEbay };
  let lus = { genre: '', type: '', typeSur: false, couleur: '' }; try { lus = await faitsVintedApp(p); } catch (_) {}
  // (1er janv. 2027, Julien : « on doit pouvoir bien publier un article de Vinted à eBay, même si les catégories ne sont pas exactement
  // les mêmes ») Aucune catégorie donnée ⇒ la meilleure qu'eBay propose pour SA catégorie Vinted, dite « à vérifier » sur le brouillon ;
  // SA réponse passée ⇒ la sienne. Avant, le brouillon restait sans catégorie. eBay muet ⇒ aucune, comme avant.
  let catVerifier = !!(catChoisie && categorie.aVerifier);
  if (!catChoisie && (lus.chemin || (p && p.catalogId))) {
    const r = await proposerCategorieEbay(M, { catalogId: (p && p.catalogId) || '', chemin: lus.chemin || '', titre: t || (p && p.title) || '' }).catch(() => null);
    if (r && r.choix) { catChoisie = { id: r.choix.id, nom: r.choix.nom }; catVerifier = r.aVerifier; }
  }
  if (catChoisie) {
    try { const { j } = await lire({ action: 'pubinfo', title: t, categoryId: catChoisie.id }); cat = catDepuisPubinfoEbay(j, catChoisie.nom || ''); lue = !!cat && (cat.attributs.length > 0 || (j && j.aspectsLus === true)); } catch (_) { cat = null; }
    if (cat && String(cat.categoryId) !== catChoisie.id) { cat = null; lue = false; }          // jamais une autre que la sienne
    if (!cat) cat = { categoryId: catChoisie.id, categoryName: catChoisie.nom || catChoisie.id, required: [], attributs: [], cats: [], conditions: null };
  }
  const deduits = {};
  let aspects = cat ? autoRemplirAttributs(cat.attributs, { titre: p.title || '', marque: p.marque || extractBrand(p.title || '') || '', taille: p.taille || extractSize(p.title || '') || '',
    faits: { marque: p.marque || '', taille: p.tailleVinted || '', ...lus }, deduits }) : {};
  // … puis les équivalents écrits (couleurs, matières, genre, type, tailles dans LEUR système) et SES réponses passées (src/ebay/versEbay.js).
  if (cat) aspects = completerAspects(cat.attributs, { deja: aspects, faits: { marque: p.marque || '', taille: p.tailleVinted || p.taille || '', couleur: lus.couleur || p.couleur || '', couleurs: p.couleurs, matiere: p.matiere || '', genre: lus.genre || '' },
    chemin: lus.chemin || '', categorie: cat.categoryId, memoire: memoireReponses(M), siteFr: siteFrEbay() }).aspects;
  // (16 déc., fiche-sites) SES caractéristiques choisies dans la fiche (« Sur chaque site » → eBay), pour CETTE catégorie : elles
  // passent devant celles remplies d'après le titre. Seulement avec SA catégorie (jamais reportées sur une autre).
  if (cat && catChoisie && aspectsChoisis && typeof aspectsChoisis === 'object') {
    for (const [k, v] of Object.entries(aspectsChoisis)) { const n = String(k || '').slice(0, 65), x = String(v == null ? '' : v).trim().slice(0, 65); if (n && x) { aspects[n] = x; delete deduits[n]; } }
  }
  // (23 déc., publier-deux-sites) L'état choisi DANS la colonne eBay (un ConditionID d'eBay) passe devant la traduction de l'état Vinted —
  // seulement s'il est parmi ceux que SA catégorie accepte (liste pas lue ⇒ pris tel quel, eBay le refusera à la vérification).
  const conds = cat ? cat.conditions : null;
  const etatChoisi = /^\d{4}$/.test(String(etatEbay || '')) && (!Array.isArray(conds) || !conds.length || conds.some((c) => String(c && c.id) === String(etatEbay))) ? String(etatEbay) : null;
  const etat = etatChoisi || etatEbayDeVinted(p.etat, conds, p.etatId);
  return { cat, lue, aspects, deduits, etat, catVerifier };
}
// (1er janv. 2027, « Publier cet article ») CE QU'eBAY EXIGE ENCORE, nommé, AVANT d'écrire quoi que ce soit : une caractéristique
// obligatoire vide ou refusée par la liste d'eBay (`validerAspects`), l'état. null = pas su (catégorie ou caractéristiques pas lues).
// La lecture d'eBay est gardée 10 min par catégorie (une réponse lue seulement, jamais un échec).
const _pubinfoMemo = new Map();
async function lirePubinfoGarde(corps) {
  const k = String(corps.categoryId || ''), m = _pubinfoMemo.get(k);
  if (m && Date.now() - m.at < 600000) return m.r;
  const r = await appelEbay(corps);
  if (r && r.j && r.j.ok && (r.j.aspectsLus === true || (Array.isArray(r.j.attributs) && r.j.attributs.length))) _pubinfoMemo.set(k, { at: Date.now(), r });
  return r;
}
async function manquesEbayPour(p, { categorie = null, aspects: choisis = null, etatEbay = '' } = {}) {
  const c = await calculerBrouillonEbay(p, { titre: String((p && p.title) || '').trim(), categorie, aspects: choisis, etatEbay, lire: lirePubinfoGarde });
  if (!c.cat || !c.lue) return null;
  const de = (nom) => c.cat.attributs.find((a) => a && a.nom === nom) || {};
  const manque = validerAspects(c.cat.attributs, c.aspects).map((x) => ({ champ: 'aspect:' + x.nom, nom: x.nom, cle: x.cle, valeurs: (Array.isArray(de(x.nom).valeurs) ? de(x.nom).valeurs : []).map(String), libre: de(x.nom).mode !== 'SELECTION_ONLY' }));
  if (!c.etat) manque.push({ champ: 'etat-ebay', nom: '', cle: 'manque', valeurs: (c.cat.conditions || []).map((x) => ({ v: String(x.id), t: String(x.label || x.id) })), libre: false });
  const requis = new Set(c.cat.required || []);
  return { manque, verifier: Object.entries(c.deduits || {}).filter(([n]) => requis.has(n)).map(([nom, valeur]) => ({ champ: 'aspect:' + nom, nom, valeur: String(valeur), valeurs: (Array.isArray(de(nom).valeurs) ? de(nom).valeurs : []).map(String), libre: de(nom).mode !== 'SELECTION_ONLY' })) };
}
// (1er janv. 2027) UN BROUILLON DÉJÀ LÀ (préparé plus tôt, sans catégorie ou incomplet) : à « Publier », ce qui y est VIDE prend ce que la
// fiche dit, et le prix devient celui qu'il voit (§5 : le prix envoyé est le prix vu). Avant, l'ancien brouillon repartait tel quel :
// toujours incomplet, ou à l'ancien prix. Rien de ce qu'il a saisi n'est écrasé ; une autre catégorie choisie par lui est gardée ; un
// brouillon déjà parti, ou qui porte un identifiant d'envoi (peut-être reçu par eBay), ne change jamais.
async function completerBrouillonDeja(d, p, { prix, categorie, aspects: choisis, etatEbay }) {
  const libre = (b) => !!b && (!b.etatBrouillon || b.etatBrouillon === 'brouillon') && !b.uuid && !(b.programme && b.programme.itemId);
  if (!libre(d) || !(categorie && /^\d{1,9}$/.test(String(categorie.id || '')))) return d;
  const sienne = d.categorie && d.categorie.id ? String(d.categorie.id) : '';
  const c = sienne && sienne !== String(categorie.id) ? null : await calculerBrouillonEbay(p, { titre: String(d.titre || (p && p.title) || '').trim(), categorie, aspects: choisis, etatEbay });
  const rempli = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => String(v == null ? '' : v).trim()));
  let fait = null;
  const w = await modifierBrouillonsEbay((items) => { const b = items[d.id]; if (!libre(b)) return false;
    fait = { ...b, prix: String(prix).replace('.', ','), majLe: Date.now() };
    if (c && c.cat) { fait.categorie = { id: c.cat.categoryId, nom: c.cat.categoryName, requis: c.cat.required || [] }; fait.aspects = { ...c.aspects, ...rempli(b.aspects), ...rempli(choisis) }; if (!b.etat && c.etat) fait.etat = c.etat; }
    items[d.id] = fait; return items; });
  return !w.ok ? null : fait || d;   // pas écrit ⇒ null : rien ne part à l'ancien prix
}
async function preparerBrouillonPartout(p, { prix, titre, categorie, aspects: aspectsChoisis = null, etatEbay = '' } = {}) {
  const pairId = String((p && p.id) || '');
  const numero = p && p.num ? cleNum(p.num) : '';
  if (!pairId || !numero || !skuEbayDe(numero)) return { accepte: false, code: 'numero', raison: tr('ebm.acc.numero') };
  const px = Number(prix);
  if (!(px > 0)) return { accepte: false, code: 'prix', raison: tr('ebm.acc.prix') };
  const cur = await lireBrouillonsEbay();
  if (cur === null) return { accepte: false, code: 'lecture', raison: tr('ebm.acc.lecture') };
  // (9 déc., import Vinted) Le même N° dans un brouillon PAS ENCORE PARTI compte aussi : jamais deux brouillons pour un carton.
  const memePaire = (items) => Object.values(items || {}).find((b) => b && (String(b.pairId || '') === pairId
    || (b.numero != null && cleNum(b.numero) === numero && (!b.etatBrouillon || b.etatBrouillon === 'brouillon')))) || null;
  const dejaLa = (b) => ({ accepte: true, etape: 'brouillon', deja: true, brouillonId: b.id || null, complet: !(b.etatBrouillon && b.etatBrouillon !== 'brouillon') && !itemDeBrouillon(b).err, manque: [] });
  { const d = memePaire(cur); if (d) { const x = await completerBrouillonDeja(d, p, { prix: px, categorie, aspects: aspectsChoisis, etatEbay }); return x ? dejaLa(x) : { accepte: false, code: 'ecriture', raison: tr('ebm.acc.ecriture') }; } }
  const t = String(titre || (p && p.title) || '').trim();
  // (15 nov.) LA catégorie eBay qu'il a choisie dans Publier partout, parmi celles qu'eBay propose
  // (src/correspondances.js, retenue par catégorie Vinted). Aucune ⇒ (1er janv. 2027) celle qu'eBay propose pour SA catégorie
  // Vinted, « à vérifier » — jamais la première suggestion du titre (des chaussures de randonnée partaient en « Baskets »).
  const { cat, aspects, deduits, etat, catVerifier } = await calculerBrouillonEbay(p, { titre: t, categorie, aspects: aspectsChoisis, etatEbay });
  const id = idBrouillonEbay(), at = Date.now();
  const b = { id, pairId, numero, titre: t, prix: String(px).replace('.', ','), quantite: '1', ...(etat ? { etat } : {}),
    description: (p.desc || descriptionDeFaits(p) || ''), photos: (p.photos || []).map((u) => String(u || '').trim()).filter((u) => /^https?:\/\//.test(u)),
    categorie: cat && cat.categoryId ? { id: cat.categoryId, nom: cat.categoryName, requis: cat.required || [], ...(catVerifier ? { aVerifier: true } : {}) } : null, aspects, ...(Object.keys(deduits).length ? { aspVerifier: deduits } : {}), cover: p.cover || null, ...(p.photosCompletes === false && p.nPhotos ? { photosTotal: Number(p.nPhotos) } : {}),
    creeLe: at, majLe: at, etatBrouillon: 'brouillon', verif: null, envoi: null, origine: 'partout' };
  const manque = [];
  if (!b.categorie) manque.push(tr('ebm.acc.categorie'));
  else manque.push(...(cat.required || []).filter((n) => !String(aspects[n] || '').trim()));
  if (!etat) manque.push(tr('ebm.acc.etat'));
  let doublon = null;
  const w = await modifierBrouillonsEbay((items) => { const d = memePaire(items); if (d) { doublon = d; return false; } items[id] = b; return items; });
  if (!w.ok) return { accepte: false, code: w.raison === 'lecture' ? 'lecture' : 'ecriture', raison: w.raison === 'lecture' ? tr('ebm.acc.lecture2') : tr('ebm.acc.ecriture') };
  if (doublon) return dejaLa(doublon);
  return { accepte: true, etape: 'brouillon', complet: !manque.length && !itemDeBrouillon(b).err, manque, brouillonId: id, categorie: b.categorie };
}
// ── (9 déc., atelier-publier) LA MISE EN LIGNE D'UN BROUILLON, TOUT DE SUITE — le chemin des brouillons (« Programmer »,
// `confirmer` de la liste) pour UN brouillon : l'UUID d'envoi rangé AVANT (488 : jamais deux annonces après une coupure), la
// vérification d'eBay (`pubverify`) et SES frais, puis `programmer` (heure vide = tout de suite) avec `fraisVus`. L'item est
// celui de `itemDeBrouillon` (livraison gérée par eBay, §2.8 ; SKU `VRM-{n°}` ; le prix du brouillon = le prix vu).
// Des frais annoncés > 0 ne partent jamais sans SON accord (`fraisOk` = le montant qu'il a vu et accepté).
// Rend { etat: 'en-ligne', itemId } · { etat: 'frais', fees } · { etat: 'manque', err } · { etat: 'refus', err }
//      · { etat: 'incertain', err } (la route a PEUT-ÊTRE créé l'annonce : jamais renvoyé seul).
// (23 déc., ebay-complet) `heure` (ms, facultatif) : PROGRAMMER plutôt que publier. eBay programme lui-même (15 min – 3 semaines)
// seulement si c'est GRATUIT (frais « Schedule… » lus à 0, sinon site vérifié gratuit — src/ebay/programmationEbay.js) ⇒
// { etat: 'programmee', itemId, ms }. Payant, pas su ou au-delà de 3 semaines ⇒ le brouillon garde `prevu` et VRM s'en charge
// (`traiterPrevuesEbay`) ⇒ { etat: 'prevue', ms, chemin, gratuit }. Rien ne part sans N°, frais vus, UUID (inchangé).
async function publierBrouillonEbayMaintenant(brouillonId, { compte = 'principal', fraisOk = null, heure = null } = {}) {
  const tous = await lireBrouillonsEbay();
  if (tous === null) return { etat: 'refus', err: 'lecture' };
  const d = tous[brouillonId];
  if (!d) return { etat: 'refus', err: 'introuvable' };
  if (d.programme && d.programme.itemId) return { etat: 'en-ligne', itemId: String(d.programme.itemId) };
  const b = itemDeBrouillon(d);
  if (b.err) return { etat: 'manque', err: b.err };
  let quandIso = '';
  if (heure != null) {
    const PE = await import('../ebay/programmationEbay.js');
    const c0 = PE.cheminProgrammation({ ms: heure, fraisProgrammation: null, site: '' });
    if (c0.refus) return { etat: 'refus', err: 'heure-' + c0.refus };
    let gratuit = null, chemin = c0.chemin;
    if (c0.chemin !== 'plus-tard') {
      const v0 = await appelEbay({ action: 'pubverify', item: b.item, scheduleTime: new Date(heure).toISOString(), ...corpsCompteEbay(compte) });
      if (!(v0.j && v0.j.ok)) return { etat: 'refus', err: (v0.j && v0.j.error) || '' };
      const fp = v0.j.frais && typeof v0.j.frais.programmation === 'number' ? v0.j.frais.programmation : null;
      const c1 = PE.cheminProgrammation({ ms: heure, fraisProgrammation: fp, site: String(v0.j.marche || '') });
      gratuit = c1.gratuit; chemin = c1.chemin;
    } else {
      const v0 = await appelEbay({ action: 'pubverify', item: b.item, scheduleTime: '', ...corpsCompteEbay(compte) });
      if (!(v0.j && v0.j.ok)) return { etat: 'refus', err: (v0.j && v0.j.error) || '' };
      gratuit = PE.cheminProgrammation({ ms: Date.now() + 3600e3, site: String(v0.j.marche || '') }).gratuit;
    }
    if (chemin !== 'ebay') {
      const w = await modifierBrouillonsEbay((items) => { if (!items[brouillonId]) return false; items[brouillonId] = { ...items[brouillonId], etatBrouillon: 'prevu', prevu: { ms: Number(heure), gratuit, chemin, compte, at: Date.now(), item: b.item, numerotation: versionNumerotation() } }; return items; });
      if (!w.ok) return { etat: 'refus', err: 'ecriture' };
      return { etat: 'prevue', ms: Number(heure), chemin, gratuit };
    }
    quandIso = new Date(heure).toISOString();
  }
  const v = await appelEbay({ action: 'pubverify', item: b.item, scheduleTime: quandIso, ...corpsCompteEbay(compte) });
  if (!(v.j && v.j.ok)) return { etat: 'refus', err: (v.j && v.j.error) || '' };
  const fees = typeof v.j.fees === 'number' ? v.j.fees : null;
  if (fees == null || (fees > 0 && !(typeof fraisOk === 'number' && Math.abs(fraisOk - fees) < 0.005))) return { etat: 'frais', fees };
  let uuid = d.uuid || '';
  if (!uuid) {
    const neuf = uuidEnvoiEbay(); let dejaRange = '';
    const w = await modifierBrouillonsEbay((items) => { const cur = items[brouillonId]; if (cur && cur.uuid) { dejaRange = String(cur.uuid); return false; } if (cur) items[brouillonId] = { ...cur, uuid: neuf }; return items; });
    if (!w.ok) return { etat: 'refus', err: 'ecriture' };
    uuid = dejaRange || neuf;
  }
  const sku = d.numero ? skuEbayDe(d.numero) : '';
  const corps = { action: 'programmer', confirme: true, uuid, fraisVus: fees, scheduleTime: quandIso, item: b.item, ...corpsCompteEbay(compte) };
  const incertain = (x) => x.code === 0 || !x.j || x.code === 504 || (x.j && x.j.reason === 'incertain');
  let r = await appelEbay(corps);
  const repris = incertain(r);
  if (repris) {
    const lu = await appelEbay({ action: 'programmees', ...corpsCompteEbay(compte) });
    const trouve = lu.j && lu.j.ok && sku ? [...(lu.j.items || []), ...(lu.j.enLigne || [])].find((x) => x && skuEbayDe(numDeSkuEbay(x.sku)) === sku) : null;
    if (trouve) r = { code: 200, j: { ok: true, itemId: trouve.itemId, debut: trouve.debut || null, retrouvee: true } };
    else if (lu.j && lu.j.ok) r = await appelEbay(corps);
  }
  let j = r.j || {};
  // (29 déc., revue) un 409 « deja-… » qui PORTE un ItemID est la preuve que l'annonce existe — à la reprise comme au premier
  // essai (un brouillon pas rangé après une publication réussie se rangeait sinon en « Pas publiée · Réessayer » sans fin).
  if (!j.ok && r.code === 409 && /^deja-/.test(String(j.reason || '')) && j.itemId) j = { ok: true, itemId: String(j.itemId), retrouvee: true };
  if (j.ok && j.itemId) {
    const prog = !!quandIso;
    const wRange = await modifierBrouillonsEbay((items) => { if (items[brouillonId]) { const { prevu: _p, ...reste } = items[brouillonId]; items[brouillonId] = { ...reste, etatBrouillon: prog ? 'programmee' : 'en-ligne', programme: { itemId: String(j.itemId), debut: j.debut || (prog ? quandIso : null), fin: j.fin || null, demande: prog ? quandIso : null, sku, enLigneMaintenant: !prog, at: Date.now(), compte, pseudo: '', ...(items[brouillonId].prevu && Number.isFinite(Number(items[brouillonId].prevu.ms)) ? { depuisPrevue: Number(items[brouillonId].prevu.ms) } : {}) }, envoi: { ok: true, at: Date.now() } }; } brouillonsPublies(items, { pairId: d.pairId || '', numero: (Array.isArray(d.lot) && d.lot.length) ? '' : (d.numero || ''), itemId: String(j.itemId), sku: sku || '', programmee: prog, cle: cleNum }); return items; });   // (28 déc.) les autres brouillons du même article sortent aussi
    try { const li = lienApresPublication({ itemId: j.itemId, pairId: d.pairId || '', numero: d.numero || '', fiches: fichesPourEbay(), cle: cleNum }); if (li) noterLienEbay(li.itemId, li.pairId, li.numero, 'publication'); } catch (_) {}
    const pasRange = !(wRange && wRange.ok) ? tr('rea.pub.pasRange', { id: String(j.itemId) }) : '';   // (29 déc., revue) en ligne, brouillon pas rangé : dit
    return prog ? { etat: 'programmee', itemId: String(j.itemId), ms: Date.parse(quandIso), pasRange } : { etat: 'en-ligne', itemId: String(j.itemId), pasRange };
  }
  if (repris || incertain(r)) return { etat: 'incertain', err: j.error || '' };
  await modifierBrouillonsEbay((items) => { if (items[brouillonId]) items[brouillonId] = { ...items[brouillonId], envoi: { ok: false, err: j.error || '', at: Date.now() } }; return items; });
  return { etat: 'refus', err: j.error || '' };
}
// (23 déc., ebay-complet) LES ANNONCES « PRÉVUES » rangées dans VRM (programmation payante, pas sue, ou au-delà de 3 semaines) :
// relues à l'ouverture de l'onglet eBay (et toutes les 5 min tant qu'il est ouvert). Gratuit et dans la fenêtre d'eBay ⇒ envoyée
// PROGRAMMÉE à SON heure ; l'heure est là ⇒ publiée maintenant (frais d'insertion > 0 ⇒ rien ne part : « frais » dit, SON accord).
// Une tentative par annonce et par passage ; un refus est rangé (`prevu.err`) et n'est jamais rejoué en boucle.
let prevuesEnCours = false;
async function traiterPrevuesEbay() {
  if (prevuesEnCours) return [];
  prevuesEnCours = true;
  const faits = [];
  try {
    const tous = await lireBrouillonsEbay();
    if (!tous) return faits;
    const PE = await import('../ebay/programmationEbay.js');
    for (const [id, d] of Object.entries(tous)) {
      const p = d && d.prevu;
      if (!p || p.err || (d.programme && d.programme.itemId)) continue;
      const g = PE.gestePrevue({ ms: p.ms, gratuit: p.gratuit });
      if (g === 'attendre') continue;
      const r = await publierBrouillonEbayMaintenant(id, { compte: p.compte || 'principal', ...(g === 'programmer' ? { heure: p.ms } : {}) });
      faits.push({ id, geste: g, etat: r && r.etat });
      if (r && (r.etat === 'refus' || r.etat === 'frais' || r.etat === 'manque' || r.etat === 'incertain')) {
        await modifierBrouillonsEbay((items) => { if (items[id] && items[id].prevu) items[id] = { ...items[id], prevu: { ...items[id].prevu, err: r.etat + (r.err ? ' · ' + String(r.err).slice(0, 160) : ''), errAt: Date.now() } }; return items; });
      }
    }
  } catch (_) {} finally { prevuesEnCours = false; }
  return faits;
}
// (23 déc., ebay-complet) Les gestes de « Programmée · … » / « Prévue · … » dans le suivi de « Nouvel article » (sur SON toucher).
//   annulerHeureEbay : prévue ⇒ la date est retirée (le brouillon reste) ; programmée chez eBay ⇒ `deprogrammer`, puis le
//   brouillon redevient brouillon (comme « Programmées »). changerHeureEbay : prévue ⇒ nouvelle date ; programmée ⇒ `reprogrammer`.
// ⇒ { ok:true } | { ok:false, err, incertain? } — une réponse muette d'eBay n'est jamais dite « annulée ».
async function annulerHeureEbay(brouillonId) {
  const tous = await lireBrouillonsEbay(); const d = tous && tous[brouillonId];
  if (!d) return { ok: false, err: tous ? 'introuvable' : 'lecture' };
  if (d.programme && d.programme.itemId && !d.programme.enLigneMaintenant) {
    const { code, j } = await appelEbay({ action: 'deprogrammer', itemId: String(d.programme.itemId), confirme: true, ...corpsCompteEbay(d.programme.compte || 'principal') });
    if (!(j && j.ok)) return { ok: false, err: (j && j.error) || '', incertain: code === 0 || !j || code === 504 || (j && j.reason === 'incertain') };
    const w = await modifierBrouillonsEbay((items) => { if (items[brouillonId]) items[brouillonId] = { ...items[brouillonId], etatBrouillon: 'brouillon', programme: null, uuid: null, verif: null }; return items; });
    return w.ok ? { ok: true } : { ok: false, err: 'ecriture' };
  }
  const w = await modifierBrouillonsEbay((items) => { if (!items[brouillonId]) return false; const { prevu: _p, ...reste } = items[brouillonId]; items[brouillonId] = { ...reste, etatBrouillon: 'brouillon' }; return items; });
  return w.ok ? { ok: true } : { ok: false, err: 'ecriture' };
}
async function changerHeureEbay(brouillonId, ms) {
  const tous = await lireBrouillonsEbay(); const d = tous && tous[brouillonId];
  if (!d) return { ok: false, err: tous ? 'introuvable' : 'lecture' };
  if (d.programme && d.programme.itemId && !d.programme.enLigneMaintenant) {
    const { code, j } = await appelEbay({ action: 'reprogrammer', itemId: String(d.programme.itemId), scheduleTime: new Date(ms).toISOString(), confirme: true, ...corpsCompteEbay(d.programme.compte || 'principal') });
    if (!(j && j.ok)) return { ok: false, err: (j && j.error) || '', incertain: code === 0 || !j || code === 504 || (j && j.reason === 'incertain') };
    await modifierBrouillonsEbay((items) => { if (items[brouillonId] && items[brouillonId].programme) items[brouillonId] = { ...items[brouillonId], programme: { ...items[brouillonId].programme, debut: new Date(ms).toISOString(), demande: new Date(ms).toISOString() } }; return items; });
    return { ok: true, etat: 'programmee', ms };
  }
  const { prevu: _p, ...reste } = d;
  const w = await modifierBrouillonsEbay((items) => { if (!items[brouillonId]) return false; const { prevu: _q, ...r2 } = items[brouillonId]; items[brouillonId] = { ...r2, etatBrouillon: 'brouillon' }; return items; });
  if (!w.ok) return { ok: false, err: 'ecriture' };
  const r = await publierBrouillonEbayMaintenant(brouillonId, { compte: (d.prevu && d.prevu.compte) || 'principal', heure: ms });
  return r && (r.etat === 'programmee' || r.etat === 'prevue') ? { ok: true, ...r } : { ok: false, err: (r && (r.err || r.etat)) || '' };
}
// (23 déc., finitions-ebay) LES PRÉVUES QUI N'ONT PAS PU PARTIR (horloge serveur, ou l'app) : « Pas publiée · raison », puis
// Réessayer / Annuler, sur SON toucher. La notification « Pas publiée · … · Réessayer » (api/_lib/ebay-prevues.js) mène ici.
// Réessayer : l'heure encore à venir (plus de 15 min) ⇒ reprogrammée à SON heure ; sinon publiée maintenant — des frais d'eBay
// ne partent qu'après SA confirmation du montant vu (comme partout). Annuler : la date est retirée, le brouillon reste.
function PrevuesEchouees() {
  const [liste, setListe] = React.useState(null);
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState({});
  const relire = React.useCallback(async () => {
    const t = await lireBrouillonsEbay();
    setListe(t ? Object.entries(t).filter(([, d]) => d && d.prevu && d.prevu.err && !(d.programme && d.programme.itemId)).map(([id, d]) => ({ id, d })) : null);
  }, []);
  React.useEffect(() => { relire(); const t = setInterval(relire, 5 * 60e3); return () => clearInterval(t); }, [relire]);
  if (!Array.isArray(liste) || !liste.length) return null;
  const dire = (id, texte) => setMsg((m) => ({ ...m, [id]: texte }));
  const reessayer = async (id, d) => {
    setOccupe(id); dire(id, '');
    try {
      const ms = Number(d.prevu.ms), compte = d.prevu.compte || 'principal';
      if (Number.isFinite(ms) && ms - Date.now() > 15 * 60e3 + 60e3) {
        const r = await changerHeureEbay(id, ms);
        dire(id, r && r.ok ? (r.pasRange || tr('efin.prevue.reprogrammee')) : tr('efin.prevue.refus', { raison: (r && r.err) || '' }));
      } else {
        const a = await annulerHeureEbay(id);
        if (!(a && a.ok)) { dire(id, tr('efin.prevue.refus', { raison: (a && a.err) || '' })); return; }
        let r = await publierBrouillonEbayMaintenant(id, { compte });
        if (r && r.etat === 'frais' && typeof r.fees === 'number') {
          const ok = await askConfirm({ title: tr('efin.frais.titre', { f: r.fees.toFixed(2).replace('.', ',') + ' €' }), desc: tr('efin.frais.desc'), ok: tr('efin.frais.ok'), cancel: tr('efin.annuler') });
          if (ok) r = await publierBrouillonEbayMaintenant(id, { compte, fraisOk: r.fees });
        }
        dire(id, r && r.etat === 'en-ligne' ? (r.pasRange || tr('efin.prevue.enligne')) : r && r.etat === 'frais' ? tr('efin.prevue.fraisRefuses') : tr('efin.prevue.refus', { raison: (r && (r.err || r.etat)) || '' }));
      }
    } finally { setOccupe(''); relire(); }
  };
  const annuler = async (id) => {
    setOccupe(id); dire(id, '');
    try { const a = await annulerHeureEbay(id); dire(id, a && a.ok ? tr('efin.prevue.annulee') : tr('efin.prevue.refus', { raison: (a && a.err) || '' })); }
    finally { setOccupe(''); relire(); }
  };
  return (
    <Natif.Groupe titre={tr('efin.prevue.titre')} attrs={{ 'data-efin-prevues': String(liste.length) }}>
      {liste.map(({ id, d }, i) => {
        const c = codeEchec(d.prevu.err);
        const titre = String(d.titre || (d.prevu.item && d.prevu.item.title) || '').slice(0, 80) || tr('efin.prevue.sansTitre');
        return (
          <Natif.Rangee key={id} titre={titre} lignes={2} sousLignes={2} plaque={d.numero ? <Natif.Plaque numero={d.numero}/> : null}
            sousTitre={c.code === 'refus' && c.detail ? c.detail : tr('efin.raison.' + c.code)}
            attrs={{ 'data-efin-prevue': id, 'data-efin-code': c.code }}
            pied={<>
              <Natif.Actions elements={[
                { cle: 'reessayer', plein: i === 0, libelle: tr('efin.reessayer'), icone: <Icon name="sync" size={18}/>, onClick: () => reessayer(id, d), indisponible: !!occupe, attrs: { 'data-efin-reessayer': id } },
                { cle: 'annuler', libelle: tr('efin.annuler'), icone: <Icon name="close" size={18}/>, onClick: () => annuler(id), indisponible: !!occupe, attrs: { 'data-efin-annuler': id } },
              ]}/>
              {msg[id] ? <p role="status" style={{ fontSize: 13, margin: "6px 0 0", color: "var(--n-texte-2, inherit)" }} data-efin-msg={id}>{msg[id]}</p> : null}
            </>}/>
        );
      })}
    </Natif.Groupe>
  );
}
// Les catégories qu'eBay PROPOSE pour un titre (`pubinfo`) : [{ id, nom }] (la suggérée d'abord), [] rien, null pas su.
// Une proposition : c'est SON toucher qui choisit (15 nov. : aucune catégorie devinée).
async function categoriesEbayPour(titre) {
  let r = null; try { r = await appelEbay({ action: 'pubinfo', title: String(titre || '').slice(0, 80) }); } catch (_) { r = null; }
  if (!(r && r.j && r.j.ok !== false && r.code === 200)) return null;
  const c = catDepuisPubinfoEbay(r.j, '');
  const out = []; const vus = new Set();
  const ajoute = (id, nom) => { const k = String(id || ''); if (!/^\d{1,9}$/.test(k) || vus.has(k)) return; vus.add(k); out.push({ id: k, nom: String(nom || k).slice(0, 120) }); };
  if (c.categoryId) ajoute(c.categoryId, c.categoryName);
  for (const x of c.cats || []) ajoute(x && x.categoryId, x && x.categoryName);
  return out.slice(0, 30);
}
// ⟦← App.jsx #20⟧

// `brouillon` (5 octobre) : un brouillon à rouvrir pour le modifier ; il
// remplit le formulaire. `onBrouillon` : appelé après un enregistrement.
// (6 octobre) `dejaSurEbay` : N° → { etat: 'en-vente'|'programmee', debut } ;
// `ventes` : le verdict « déjà vendue, toutes plateformes » (`numerosDejaVendus`,
// §11) ; `enLigne` / `vendusVinted` : les annonces Vinted en vente / prouvées
// vendues (Set ; `undefined` en cours ; `null` pas su).
// (5 nov.) LES PHOTOS DE L'ANNONCE eBAY — défini au niveau module (identité
// stable, voir BlocEbay). Les photos de l'annonce dans SON ordre (‹ › déplace,
// × retire, la 1ʳᵉ est la couverture), puis celles en cours d'envoi chez eBay
// (aperçu local), et deux gestes : prendre une photo (appareil arrière) ou en
// choisir plusieurs dans la galerie. Rien n'est publié ici.
let _seqPhotoEbay = 0;
function PhotosEbayEditeur({ urls, envois, places, message, onUrls, onAjouter, onReessayer, onRetirerEnvoi, numero = null }) {
  const C = EBAY_SKIN;
  const tuile = { position: 'relative', width: 96, height: 96, borderRadius: 12, overflow: 'hidden', border: `1px solid ${C.border}`, background: C.bg };
  const croix = { position: 'absolute', top: 0, right: 0, width: 44, height: 44, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end' };
  const rond = { margin: 4, width: 26, height: 26, borderRadius: 13, background: 'rgba(0,0,0,.62)', color: '#fff', fontSize: 15, lineHeight: '26px', textAlign: 'center' };
  const fleche = (off) => ({ flex: 1, height: 44, border: 'none', background: 'transparent', color: off ? C.border : C.text, fontSize: 20, fontWeight: 700, cursor: off ? 'default' : 'pointer', fontFamily: 'inherit' });
  const M_PHOTOS = React.useMemo(() => ({ load, chargerPublie, cleNum, STUDIO_BASE }), []);
  const nEchec = envois.filter((x) => x.etat === 'echec').length;
  return (
    <div data-ebay-photos-editeur={urls.length} data-ebay-photos-envoi={envois.length - nEchec} data-ebay-photos-echec={nEchec}>
      {/* D'ABORD les photos déjà dans VRM (le dossier du N° : studio, « + », En attente) ; l'appareil et la galerie dessous. */}
      <React.Suspense fallback={null}>
        {numero ? <ChoixPhotosVrmL key={numero} numero={numero} cleNum={cleNum} base={BASE_PHOTOS_VRM} places={places} recents={false} onAjouter={(fichiers) => onAjouter(fichiers)}/> : null}
      </React.Suspense>
      {urls.length + envois.length > 0 ? (
        <div className="vrm-rangee" data-ebay-photos-bande="" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 4px 4px', scrollPaddingInline: 4 }}>
          {urls.map((u, i) => (
            <div key={u + i} data-ebay-photo={i} data-ebay-photo-ajoutee={estPhotoAjoutee(u) ? '1' : '0'} data-ebay-photo-url={u} style={{ flexShrink: 0, width: 96 }}>
              <div style={tuile}>
                <PhotoVinted src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button type="button" data-ebay-photo-retirer={i} onClick={() => onUrls(urls.filter((_, j) => j !== i))} aria-label={tr('ebx.retirerPhoto', { v: i + 1 })} style={croix}><span style={rond}>×</span></button>
                <span data-ebay-photo-rang={i + 1} aria-hidden="true" style={{ position: 'absolute', top: 4, left: 4, minWidth: 18, height: 18, padding: '0 4px', boxSizing: 'border-box', borderRadius: 3, background: 'rgba(0,0,0,.62)', color: '#fff', fontSize: 11, lineHeight: '18px', fontWeight: 700, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
                {i === 0 && <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, fontSize: 11, textAlign: 'center', background: 'rgba(0,0,0,.6)', color: '#fff', padding: '2px 0', fontWeight: 600 }}>{tr('ebx.couverture')}</span>}
              </div>
              {urls.length > 1 && <div style={{ display: 'flex' }}>
                <button type="button" data-ebay-photo-avant={i} disabled={i === 0} onClick={() => onUrls(deplacerPhoto(urls, i, -1))} aria-label={tr('ebx.photoPlacePlusTot', { v: i + 1 })} style={fleche(i === 0)}>‹</button>
                <button type="button" data-ebay-photo-apres={i} disabled={i === urls.length - 1} onClick={() => onUrls(deplacerPhoto(urls, i, 1))} aria-label={tr('ebx.photoPlacePlusLoin', { v: i + 1 })} style={fleche(i === urls.length - 1)}>›</button>
              </div>}
            </div>
          ))}
          {envois.map((e) => (
            <div key={e.id} data-ebay-photo-envoi={e.etat} style={{ flexShrink: 0, width: 96 }}>
              <div style={tuile}>
                {e.apercu ? <img src={e.apercu} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }} /> : null}
                <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, fontSize: 11, textAlign: 'center', background: 'rgba(0,0,0,.6)', color: '#fff', padding: '2px 0', fontWeight: 600 }}>{e.etat === 'envoi' ? tr('edirect.envoi') : tr('vcBaisse.etat.refus')}</span>
                {e.etat === 'echec' && <button type="button" data-ebay-photo-envoi-retirer="" onClick={() => onRetirerEnvoi(e)} aria-label={tr('td.retirerPhoto')} style={croix}><span style={rond}>×</span></button>}
              </div>
              {e.etat === 'echec' && <button type="button" data-ebay-photo-reessayer="" onClick={() => onReessayer(e)} style={{ width: '100%', height: 44, border: 'none', background: 'transparent', color: C.accentTexte, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{tr('natif.copie.reessayer')}</button>}
            </div>
          ))}
        </div>
      ) : null}
      {nEchec > 0 && <div role="status" data-ebay-photos-raison="" style={{ fontSize: 12, color: C.warn, marginTop: 8, lineHeight: 1.45 }}>{tr('ebm.photos.echec', { n: nEchec, raison: (envois.find((x) => x.etat === 'echec') || {}).raison || tr('ebx.raisonInconnue') })}</div>}
      {message && <div role="status" data-ebay-photos-trop="" style={{ fontSize: 12, color: C.warn, marginTop: 8, lineHeight: 1.45 }}>{message}</div>}
            {places ? (
        <div style={{ marginTop: 12 }} data-ebay-sources="">
          <React.Suspense fallback={null}>
            <SourcesPhotosL M={M_PHOTOS} site="ebay" avecVrm={!numero} onPhotos={(blobs) => onAjouter(blobs)} onArticle={(_f, blobs) => { if (blobs && blobs.length) onAjouter(blobs); }}/>
          </React.Suspense>
        </div>
      ) : null}
      {urls.length > 1 || !places ? (
        <div className="vrm-aide" data-ebay-photos-consigne="" style={{ fontSize: 12, color: C.muted, marginTop: 8, lineHeight: 1.45 }}>
          {places ? tr('ebp.photos.ordre') : tr('ebp.photos.plein', { a: PHOTOS_AJOUT_MAX, t: PHOTOS_EBAY_MAX })}
        </div>
      ) : null}
    </div>
  );
}
// L'article en une ligne : sa photo, son N°, son titre en entier, son prix.
function ApercuArticleEbay({ photo, numero = null, titre, prix, detail }) {
  return (
    <div className="ebf-apercu">
      <span className="ebf-photo">{photo ? <PhotoVinted src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name="tag" size={20} />}</span>
      <div className="ebf-apercu-textes">
        {numero != null ? <span className="ebf-num">N°{'\u00a0'}{numero}</span> : null}
        <p className="ebf-apercu-titre">{titre}</p>
        <p className="ebf-apercu-prix"><b>{prix}</b> <span className="ebf-note">{detail}</span></p>
      </div>
    </div>
  );
}
function EbayPublier({ onPublie, paires = [], dejaSurEbay = null, brouillon = null, onBrouillon, ventes = null, enLigne, vendusVinted, comptesPub = [], compteDefaut = 'principal', onCompte, commandes, planchers = null, onOuvertOrdi = null }) {
  const C = EBAY_SKIN;   // peau eBay : tout ce formulaire est au look de l'appli eBay (§ ci-dessus)
  const [ouvert, setOuvert] = React.useState(false);
  const ordiPub = Natif.useOrdinateur();
  // (29 déc., revue) À l'ordinateur, le formulaire s'ouvre DANS la page, au-dessus des brouillons : la liste le sait (un seul plein).
  React.useEffect(() => { if (onOuvertOrdi) onOuvertOrdi(!!(ouvert && ordiPub)); }, [ouvert, ordiPub]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ── SUR QUEL COMPTE eBAY (9 octobre) ── pré-choisi sur le compte affiché (un
  // seul choisi en haut), sinon le dernier utilisé. Le choix n'apparaît qu'à
  // partir de deux comptes reliés ; la confirmation NOMME le compte.
  const [compteChoisi, setCompteChoisi] = React.useState(null);
  const plusieursPub = Array.isArray(comptesPub) && comptesPub.length >= 2;
  const comptePub = (compteChoisi && comptesPub.some((c) => c.ref === compteChoisi)) ? compteChoisi : compteDefaut;
  const nomComptePub = nomCompteEbay(comptesPub.find((c) => c.ref === comptePub) || { principal: true });
  // (23 déc., ebay-innov) « Programmer à la meilleure heure » RETIRÉ — Julien : aucune suggestion où / quand ça se vend
  // (`audit-sans-meilleure-heure-ebay`). La programmation choisie par LUI reste ailleurs (programmationEbay).
  const quandTr = (ms) => dateTr(ms, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: fuseauDuSite((marcheEbayDeRef(comptePub) || {}).site) });   // (24 déc., ebay-p0) l'heure du site
  // ── LE BROUILLON EN COURS (5 octobre) ──
  const [brouillonId, setBrouillonId] = React.useState(null);     // null = nouvelle annonce
  const [numeroBrouillon, setNumeroBrouillon] = React.useState(''); // le N° gardé si la paire n'est plus listée
  const [brouillonMsg, setBrouillonMsg] = React.useState('');
  const [brouillonCode, setBrouillonCode] = React.useState('');   // (24 déc.) la raison d'un échec, lue par les bancs (jamais le libellé)
  const [enregistre, setEnregistre] = React.useState(false);
  const racine = React.useRef(null);
  const [titre, setTitre] = React.useState('');
  const [prix, setPrix] = React.useState('');
  const [baseMajoree, setBaseMajoree] = React.useState(null);   // (28 nov.) { prix, pct, propose } : le prix proposé « +x % » et sa base
  const [qty, setQty] = React.useState('1');
  const [cond, setCond] = React.useState('');   // (24 déc., ebay-p0) vide tant qu'IL ne l'a pas choisi (ou que Vinted ne l'a pas dit) : jamais « Occasion » en silence
  const [desc, setDesc] = React.useState('');
  const refDescEb = React.useRef(null);
  const [photos, setPhotos] = React.useState('');
  const [cat, setCat] = React.useState(null);          // {categoryId, categoryName, required:[]}
  const [asp, setAsp] = React.useState({});
  const [analyse, setAnalyse] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [res, setRes] = React.useState(null);          // {ok,url}|{err}
  const [renvoiPhotos, setRenvoiPhotos] = React.useState(false);   // (29 déc.) « Renvoyer les photos » proposé ⇒ c'est LUI le plein
  const [check, setCheck] = React.useState(null);      // {ok,fees}|{err} — vérif à blanc eBay
  const [verif, setVerif] = React.useState(false);
  const [apercuAch, setApercuAch] = React.useState(null);   // (9 déc., ebay-accompagnement) { item } ou { err } : l'aperçu acheteur ouvert
  const [pairId, setPairId] = React.useState(null);    // paire choisie (ses photos partent avec)
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [pairQ, setPairQ] = React.useState('');        // recherche dans le sélecteur de paires
  const [plusAttr, setPlusAttr] = React.useState(false);  // afficher les caractéristiques facultatives
  // (11 nov., ebay-complet) TOUS LES RÉGLAGES eBAY de cette annonce : ses choix
  // (`reglagesA`) par-dessus ses défauts (Paramètres → Comptes et sites → eBay).
  const [reglagesA, setReglagesA] = React.useState({});
  const [feuilleReglages, setFeuilleReglages] = React.useState(false);
  const [compteParamsPub, setCompteParamsPub] = React.useState(undefined);
  const [questionsPub, setQuestionsPub] = React.useState(null);     // null · [questions] (l'app DEMANDE)
  const [guidePremiere, setGuidePremiere] = React.useState(null);   // null · fonction de reprise
  const reglagesPub = fusionnerReglagesEbay(load(CLE_DEFAUTS_EBAY, null), reglagesA);
  const typeComptePub = ((Array.isArray(comptesPub) ? comptesPub : []).find((c) => c.ref === comptePub) || {}).type || '';
  // ── (11 déc., lot ebay-publier) LA LIVRAISON CHOISIE : le défaut de CE compte (SON réglage, repris seul), changé pour
  // CET article seulement (`livA`), sauf « Garder pour ce compte ». Ses règles d'expédition ne sont LUES chez eBay que
  // s'il les veut (mode « Mes règles eBay ») : `undefined` en cours · `null` pas su · [règles]. src/ebay/livraisonEbay.js.
  const [registreLiv, setRegistreLiv] = React.useState(() => { try { return load(CLE_LIVRAISON_EBAY, {}) || {}; } catch (_) { return {}; } });
  React.useEffect(() => onCloudReady(() => setRegistreLiv((v) => (v && Object.keys(v).length ? v : (load(CLE_LIVRAISON_EBAY, {}) || {})))), []);
  const [livA, setLivA] = React.useState(null);
  const [politiquesExp, setPolitiquesExp] = React.useState({ compte: '', liste: undefined });
  const livCompte = livraisonCompte(registreLiv, comptePub);
  const politiquesLues = politiquesExp.compte === comptePub ? politiquesExp.liste : undefined;
  const choixLiv = choixLivraison({ compte: livCompte, article: livA, politiques: politiquesLues });
  const relirePolitiques = React.useCallback(async () => {
    const ref = comptePub;
    setPolitiquesExp({ compte: ref, liste: undefined });
    const { j } = await appelEbay({ action: 'parametres', avecCompte: true, ...corpsCompteEbay(ref) });
    setPolitiquesExp({ compte: ref, liste: j && j.ok && j.compte && Array.isArray(j.compte.expedition) ? j.compte.expedition : null });
  }, [comptePub]);
  const veutPolitiques = ouvert && choixLiv.mode === 'politique' && politiquesExp.compte !== comptePub;
  React.useEffect(() => { if (veutPolitiques) relirePolitiques(); }, [veutPolitiques, relirePolitiques]);
  // (11 déc.) L'interrupteur « Garder pour ce compte » : allumé ⇒ CE choix devient celui du compte ; éteint ⇒ le compte
  //  revient à « Gérée par eBay » (le défaut), le choix de CET article reste à l'écran.
  const garderLivraison = (garder = true) => {
    if (choixLiv.etat !== 'pret') return;
    const n = garder
      ? avecLivraisonCompte(registreLiv, comptePub, { mode: choixLiv.mode, politique: choixLiv.politique ? choixLiv.politique.id : '' })
      : avecLivraisonCompte(registreLiv, comptePub, { mode: 'geree', politique: '' });
    if (!garder) { setRegistreLiv(n); try { save(CLE_LIVRAISON_EBAY, n); } catch (_) {} setLivA({ mode: choixLiv.mode, politique: choixLiv.politique ? choixLiv.politique.id : '' }); return; }
    setRegistreLiv(n); try { save(CLE_LIVRAISON_EBAY, n); } catch (_) {}
    setLivA(null);
  };
  const livParDefaut = choixLiv.etat === 'pret' && livCompte.mode === choixLiv.mode && (choixLiv.mode === 'geree' || livCompte.politique === (choixLiv.politique && choixLiv.politique.id));
  // ── (11 déc.) LE RÉCAPITULATIF AVANT « PUBLIER » : la vérification à blanc d'eBay est faite à l'ouverture, pour CET item.
  const [recapOuvert, setRecapOuvert] = React.useState(false);
  const [verifRecap, setVerifRecap] = React.useState({ cle: '', v: undefined });
  const ouvrirReglages = async () => {
    setFeuilleReglages(true); setCompteParamsPub(undefined);
    const { j } = await appelEbay({ action: 'parametres', avecCompte: true, ...corpsCompteEbay(comptePub) });
    setCompteParamsPub(j && j.ok ? (j.compte || null) : null);
  };
  // La 1re publication : une fenêtre dit les trois étapes, une fois (cet appareil).
  const guideAvant = () => new Promise((resolve) => {
    let vu = false; try { vu = !!load(CLE_GUIDE_VU, false); } catch (_) { vu = false; }
    if (vu) { resolve(true); return; }
    setGuidePremiere(() => (ok) => { setGuidePremiere(null); if (ok) { try { save(CLE_GUIDE_VU, true); } catch (_) {} } resolve(ok); });
  });
  const chercherCategorie = async (q) => {
    const { j } = await appelEbay({ action: 'parametres', q, ...corpsCompteEbay(comptePub) });
    return j && j.ok ? (Array.isArray(j.categories) ? j.categories : null) : null;
  };
  const repondreQuestion = async (q, v) => {
    if (q.type === 'categorie') { aides.toucher('categorie'); await analyser(v.id, v.nom); return; }
    if (q.type === 'caracteristique') { poserAsp({ nom: q.nom }, v); return; }
    if (q.type === 'etat') { aides.toucher('etat'); setCond(String(v.id)); setCheck(null); return; }
    if (q.type === 'descripteur') { setReglagesA((r) => ({ ...r, descripteurs: [...(r.descripteurs || []).filter((d) => d.nom !== q.id), { nom: q.id, valeur: v.id }] })); return; }
  };
  // (9 octobre) LA RÈGLE D'OFFRE de la nouvelle annonce (facultative) : eBay
  // acceptera toute offre à partir de ce montant. Validée en direct contre le
  // prix tapé (la même règle que la carte et la route, §11).
  const [offreA, setOffreA] = React.useState('');
  const [offreR, setOffreR] = React.useState('');
  const [offreBasOk, setOffreBasOk] = React.useState(false);
  const prixTapeN = Number(String(prix).replace(',', '.'));
  const prixOffre = Number.isFinite(prixTapeN) && prixTapeN > 0 ? prixTapeN : null;
  const offreAN = montantSaisi(offreA), offreRN = montantSaisi(offreR);
  const vOffre = (offreA.trim() || offreR.trim()) ? valideRegleOffre({ accepte: offreAN, refuse: offreRN, prix: prixOffre }) : null;
  const offreTropBas = !!(vOffre && vOffre.ok && vOffre.accepte != null && seuilTropBas(vOffre.accepte, prixOffre));
  const pairSel = paires.find(p => p.id === pairId) || null;
  // (22 déc., ebay-plus-22dec) SON CHOIX DE PRIX eBAY (src/ebay/prixMemeNet.js) : la part des frais LUE sur les commandes
  // de CE compte (donc de SON marché), publiée pour la publication automatique ; le plancher de SA fiche (planchers publiés).
  const modeleFrais = React.useMemo(() => modeleFraisEbay({ commandes: commandesDuCompte(commandes, comptePub), marketplace: marcheEbayDeRef(comptePub).marketplace, R: { commandeEbayEngagee: commandeEbayEngageeRegle }, statut: typeComptePub, categorieId: cat && cat.categoryId ? String(cat.categoryId) : '' }), [commandes, comptePub, typeComptePub, cat]);
  React.useEffect(() => { if (modeleFrais.etat !== 'lu') return; try { const avant = load(MAJORATION_CLE, null); const apres = avecFraisPublies(avant, comptePub, modeleFrais); if (apres !== avant) save(MAJORATION_CLE, apres); } catch (_) {} }, [modeleFrais, comptePub]);
  const [choixPrix, setChoixPrix] = React.useState(() => choixPrixEbay(load(MAJORATION_CLE, null), comptePub));
  React.useEffect(() => { setChoixPrix(choixPrixEbay(load(MAJORATION_CLE, null), comptePub)); }, [comptePub]);
  const plancherDuNum = (num) => { const k = num != null ? cleNum(num) : ''; const p = k && planchers && typeof planchers.get === 'function' ? planchers.get(k) : null; return p && Number.isInteger(p.c) ? p : null; };
  const prixChoisi = (p, ch) => prixSelonChoix({ choix: ch, prixVinted: p && p.prix, modele: modeleFrais, plancher: plancherDuNum(p && p.num), mini: p && p.min });
  const appliquerChoix = (ch) => { setChoixPrix(ch); if (!pairSel) return; const r = prixChoisi(pairSel, ch); setBaseMajoree({ r }); if (r.etat === 'ok') setPrix(String(r.prixC / 100).replace('.', ',')); else if (r.etat === 'choisir') setPrix(''); setCheck(null); setOffreBasOk(false); };
  // (9 déc.) VENDRE UN LOT : `lotChoix` = les articles touchés (identifiants, dans SON ordre) ; `lotPret` = le lot
  // préparé (titre, photos remplis). Le registre des cases et des défauts, par N° (`vrm_ebay_details`, synchronisé).
  const [lotChoix, setLotChoix] = React.useState(null);     // null = un article seul · [] = il choisit un lot
  const [lotPret, setLotPret] = React.useState(false);
  const [details, setDetails] = React.useState(() => { try { return load(CLE_DETAILS_EBAY, {}) || {}; } catch (_) { return {}; } });
  React.useEffect(() => onCloudReady(() => setDetails((v) => (v && Object.keys(v).length ? v : (load(CLE_DETAILS_EBAY, {}) || {})))), []);
  const poserDetails = (num, d) => { setDetails((avant) => { const n = avecDetails(avant, num, d); try { save(CLE_DETAILS_EBAY, n); } catch (_) {} return n; }); setCheck(null); };
  const lotArts = lotPret && Array.isArray(lotChoix) ? lotChoix.map((id) => paires.find((p) => String(p.id) === String(id))).filter(Boolean) : [];
  const enLot = lotPret && lotArts.length >= 2;
  const basculerLot = (p) => setLotChoix((l) => { const a = Array.isArray(l) ? l.map(String) : []; const id = String(p.id); return a.includes(id) ? a.filter((x) => x !== id) : [...a, id]; });
  const preparerLot = (ids) => {
    const arts = (ids || lotChoix || []).map((id) => paires.find((p) => String(p.id) === String(id))).filter(Boolean);
    if (arts.length < 2) return;
    pairCourante.current = null; setPairId(null); setPickerOpen(false); setLotPret(true);
    setTitre(tr('ebld.lot.titreAuto', { n: String(arts.length) }));
    setPhotos(photosDuLot(arts).join('\n')); setQty('1');
    setCat(null); setCheck(null); setRes(null);
  };
  const retirerDuLot = (a) => { const ids = (lotChoix || []).filter((x) => String(x) !== String(a.id)); setLotChoix(ids); preparerLot(ids); };
  const quitterLot = () => { setLotChoix(null); setLotPret(false); setCheck(null); };
  // Un champ de caractéristique rendu comme eBay : liste déroulante quand eBay
  // fournit ses valeurs, texte libre sinon. On ne propose QUE les valeurs d'eBay.
  const champAttr = (a) => {
    const n = (a.valeurs || []).length;
    // Liste COURTE (≤ 12) → menu déroulant. Liste LONGUE (marques : des
    // centaines) → champ avec SUGGESTIONS (datalist) : on tape « aut » et « Autry »
    // apparaît, comme les sites de marques. Les suggestions restent les valeurs
    // d'eBay ; « Vérifier » refuse ce qui n'en est pas.
    const id = idChamp(a.nom), requis = a.requis === true;
    if (n === 0) return (
      <input id={id} data-ebf-valeur="" value={asp[a.nom] || ''} aria-required={requis || undefined} onChange={e => poserAsp(a, e.target.value)} placeholder={/pointure|taille|size/i.test(a.nom) ? tr('ebx.texte3') : /marque|brand/i.test(a.nom) ? tr('ebx.zara') : /couleur|color/i.test(a.nom) ? tr('ebx.bleu') : tr('ebf.ecrire')} />
    );
    if (n > 12) {
      const dlId = 'dl-' + a.nom.replace(/[^a-z0-9]/gi, '');
      return (<>
        <input id={id} data-ebf-valeur="" list={dlId} value={asp[a.nom] || ''} aria-required={requis || undefined} onChange={e => poserAsp(a, e.target.value)} placeholder={tr('ebf.chercher')} />
        <datalist id={dlId}>{a.valeurs.map(v => <option key={v} value={v} />)}</datalist>
      </>);
    }
    return <MenuEbay id={id} valeur={asp[a.nom] || ''} requis={requis} vide={tr('ebf.choisir')} options={a.valeurs.map((v) => [v, v])} onChange={(v) => poserAsp(a, v)}/>;
  };
  // (28 nov., lot ia-sans-cle) « Optimiser le titre avec l'IA » (retiré de l'écran le 30 sept.) : son code mort, dernier
  // envoi de `vrm_ai_key` au serveur, est SUPPRIMÉ. Aucune IA ne passe plus par le serveur (api/ai.js).
  // Choisir une paire remplit le titre (règle §11 partagée), sa pointure et
  // TOUTES ses photos captées — plus aucun lien à coller. Le titre reste
  // modifiable ; la pointure sera reportée sur l'attribut eBay après l'analyse.
  // (16 oct.) Le PRIX Vinted aussi (« je veux le même prix d'une plateforme à
  // l'autre ») — seulement si le champ est vide : un prix tapé n'est jamais
  // écrasé. Et si la paire a moins de photos captées que Vinted n'en annonce
  // (publiée il y a deux minutes : rien n'est encore capté), on demande à
  // l'extension de lire sa page TOUT DE SUITE (`cmd: 'photos'`, sur ce clic).
  const [photosPartiellesOk, setPhotosPartiellesOk] = React.useState(false);   // SON choix : publier avec les seules photos lues
  // (28 déc., v18-ebay2) les photos de Vinted qu'IL a retirées à la main (pas un manque) ; le nombre de Vinted d'un brouillon rouvert.
  const [retireesMain, setRetireesMain] = React.useState(0);
  const [photosTotalBr, setPhotosTotalBr] = React.useState(null);
  const [photosEtat, setPhotosEtat] = React.useState(null);   // null · 'cherche' · 'fait' · {raison}
  // (5 nov.) LES PHOTOS AJOUTÉES DEPUIS LE TÉLÉPHONE (appareil ou galerie) :
  // chacune est envoyée à l'hébergement d'images d'eBay (action `photo`) ; tant
  // qu'elle n'a pas d'adresse i.ebayimg.com, elle est une vignette « en envoi »
  // ou « pas envoyée » — jamais une photo de l'annonce, et la publication
  // attend (gardePublier). Envoyées UNE PAR UNE, dans l'ordre où il les ajoute.
  const [envois, setEnvois] = React.useState([]);   // [{ id, fichier, apercu, etat: 'envoi' | 'echec', raison }]
  const [photosMsg, setPhotosMsg] = React.useState('');
  const fileEnvois = React.useRef(Promise.resolve());
  const genEnvois = React.useRef(0);                 // change au reset : un envoi d'avant ne rejoint pas la nouvelle annonce
  React.useEffect(() => () => { genEnvois.current++; }, []);
  // (17 oct.) Choisir une paire lance l'analyse eBay (catégorie + caractéristiques)
  // sans attendre un second clic : c'est ELLE qui remplit marque, pointure et
  // état. Une LECTURE chez eBay (Taxonomy), rien n'est publié.
  const [autoAnalyse, setAutoAnalyse] = React.useState(0);
  const pairCourante = React.useRef(null);
  // (28 oct.) Le genre de l'article, lu dans la catégorie Vinted (jamais deviné) :
  // l'analyse l'attend avant de remplir « Département ».
  const faitsRef = React.useRef(null);
  // (27 déc.) SES champs tapés (jamais réécrits par une autre catégorie) et ce qui vient du TITRE (« à vérifier » tant qu'il ne l'a pas changé).
  const aspTapes = React.useRef(new Set());
  const [aspVerifier, setAspVerifier] = React.useState({});
  const poserAsp = (a, v) => { const nom = a.nom; aides.toucher('asp:' + a.nom); aspTapes.current.add(nom); setAsp((x) => ({ ...x, [nom]: v })); setAspVerifier((x) => { if (!(nom in x)) return x; const n = { ...x }; delete n[nom]; return n; }); setCheck(null); };
  // (27 déc., vers-ebay) TOUTES les photos de CETTE annonce, relues : la fiche de sa page et l'annonce enregistrée (jamais la ligne
  // entière). null = la base n'a pas répondu.
  const relirePhotosPaire = async (p) => {
    const fx = await lireFichesPage([p.id]); if (fx === null) return null;
    const y = await avecToutesPhotos(fx, [{ id: p.id, uid: p.uid, nPhotos: p.nPhotos, couverture: p.cover }]);
    const d = y[String(p.id)] || {};
    return { ...photosAnnonce({ page: d.photos, couverture: p.cover, attendu: p.nPhotos }), description: d.description || '' };
  };
  // Posées seulement si c'est toujours CETTE paire, sans écraser des photos retirées à la main.
  const poserPhotosLues = (p, x) => {
    if (pairCourante.current !== p.id) return;
    setPhotos((old) => { const l = old.split(/\s+/).filter(Boolean); return l.filter((u) => !estPhotoAjoutee(u)).length <= Math.max(1, (p.photos || []).length) ? avecPhotosAjoutees(x.photos, l).join('\n') : old; });
    if (!String(p.desc || '').trim() && descriptionEbayPropre(x.description)) setDesc((old) => old.trim() ? old : descriptionEbayPropre(x.description));
    if (x.complete !== false) setPhotosEtat('fait');
  };
  // Il en manque : VRM attend en le disant, et relit (20 s, écran visible) ce que l'extension vient de ranger quand il ouvre Vinted.
  const attendPhotos = !!(ouvert && pairSel && pairSel.photosCompletes === false && photosEtat !== 'fait');
  React.useEffect(() => {
    if (!attendPhotos) return undefined;
    let vivant = true, enVol = false; const p = pairSel, fin = Date.now() + 15 * 60000;
    const lire = async () => {
      if (enVol || Date.now() > fin || document.visibilityState === 'hidden') return; enVol = true;
      try { const x = await relirePhotosPaire(p); if (vivant && x && x.photos.length > (p.photos || []).length) poserPhotosLues(p, x); } catch (_) { /* relue au tour suivant */ } finally { enVol = false; }
    };
    const t = setInterval(lire, 20000); document.addEventListener('visibilitychange', lire);
    return () => { vivant = false; clearInterval(t); document.removeEventListener('visibilitychange', lire); };
  }, [attendPhotos, pairSel && pairSel.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const choisirPaire = (p) => {
    // (5 nov., revue) Les photos AJOUTÉES ici (appareil, galerie) ont été prises
    // pour l'article déjà choisi : passer à un AUTRE article les retire, celles
    // en cours d'envoi comprises (leur adresse ne rejoindra pas cette annonce).
    // Une photo de la N°31 sur l'annonce de la N°35, c'est la mauvaise chaussure
    // vendue (§5 : mieux vaut un blanc qu'un faux). Sans article choisi avant
    // (il photographie d'abord, choisit ensuite), elles restent.
    const autrePaire = pairId != null && String(pairId) !== String(p.id);
    const nAjouteesAvant = autrePaire ? photos.split(/\s+/).filter(estPhotoAjoutee).length + envois.length : 0;
    if (autrePaire) {
      genEnvois.current++;
      setEnvois((l) => { l.forEach((x) => { try { URL.revokeObjectURL(x.apercu); } catch (_) {} }); return []; });
      setPhotosMsg(nAjouteesAvant ? tr('ebm.photos.avantRetirees', { n: nAjouteesAvant, num: String(p.num) }) : '');
    }
    pairCourante.current = p.id; setLotChoix(null); setLotPret(false);
    faitsRef.current = faitsVintedApp(p).catch(() => ({ genre: '', type: '', typeSur: false, couleur: '' }));
    // (27 déc.) Un AUTRE article : les caractéristiques de celui d'avant (sa marque, sa pointure) ne le suivent pas.
    if (autrePaire) { setAsp({}); setAspVerifier({}); aspTapes.current = new Set(); }
    setPairId(p.id); setPickerOpen(false); setPairQ('');
    const titre0 = ebayTitre(p.title || '', p.taille || '');
    setTitre(titre0);   // « taille 36 », pas « T36 »
    // (9 déc., ebay-fiche-texte) Dès que le genre de SA catégorie Vinted est lu : le titre au maximum (marque, modèle, coloris,
    // référence, pointures converties par la table de SA marque, état) — seulement s'il n'a pas déjà retouché le champ.
    faitsRef.current.then(({ genre: g }) => { if (pairCourante.current !== p.id) return; const c = composerTitreEbay(ficheTitre(p, g), { langue: String(marcheEbayDeRef(comptePub).langue || 'fr').slice(0, 2) }).titre; if (c && c.length >= 3) setTitre((t) => (t === titre0 ? c : t)); }).catch(() => {});
    setPhotos((old) => avecPhotosAjoutees(p.photos || [], autrePaire ? [] : old.split(/\s+/).filter(Boolean)).join('\n'));   // (5 nov.) ses photos ajoutées restent — pas d'un article à l'autre
    setDesc(p.desc || descriptionDeFaits(p));              // sa description Vinted ; à défaut, ses FAITS captés (jamais inventés)
    // (28 nov., lot ebay-automatismes) Le prix ajusté pour eBay (« +x % », SON réglage par compte, eBay › Automatismes) :
    // proposé dans le champ, la base dite dessous ; c'est le prix du champ qui part (le prix vu), il le change à volonté.
    // (22 déc., ebay-plus-22dec) Le prix selon SON choix (même prix · même net · + X % · à chaque fois), jamais sous le plancher.
    if (!String(prix).trim()) { const ch = choixPrixEbay(load(MAJORATION_CLE, null), comptePub); setChoixPrix(ch); const r = prixChoisi(p, ch);
      setBaseMajoree({ r }); if (r.etat === 'ok') setPrix(String(r.prixC / 100).replace('.', ',')); }
    { const ce = etatEbayDeVinted(p.etat, null, p.etatId); if (ce) setCond(ce); }   // l'état Vinted de la paire (vérifié contre la liste d'eBay à l'analyse)
    setCat(null); setCheck(null);
    setAutoAnalyse((n) => n + 1);   // la catégorie et ses caractéristiques (marque, pointure, état) se cherchent tout de suite
    setPhotosEtat(null);
    setPhotosPartiellesOk(false); setRetireesMain(0); setPhotosTotalBr(null);
    const manque = p.photosCompletes !== true;   // (27 déc.) toutes les photos de l'annonce, ou on va les chercher
    // (28 déc., `lireannonce`) Sa description manque aussi : la même lecture la range (jamais « ouvre-la sur Vinted »).
    if (manque || (!String(p.desc || '').trim() && voiePhotosVinted(p.uid).nouvelle === true)) chercherPhotosVinted(p);
  };
  // (28 déc., v18-ebay2) la relecture des photos de SON annonce Vinted, aussi sur « Relire Vinted » du bilan des photos.
  // (28 déc., ext. 5.818 `lireannonce`) Par la page vinted.fr (description, photos, SA raison en cas d'échec) ; une extension plus
  //    ancienne garde sa commande `photos` ; pas connectée à CE compte ici ⇒ la raison précise, rien n'est envoyé.
  const chercherPhotosVinted = (p) => {
    const voie = p && p.uid ? voiePhotosVinted(p.uid) : null;
    if (voie && !voie.ok) { setPhotosEtat({ raison: tr(cleRaisonLecture(voie.raison)) }); return; }
    if (p && p.uid && voie && voie.ok) {
      setPhotosEtat('cherche');
      (voie.nouvelle ? lireAnnonceExt(vmrCmd, { uid: p.uid, id: p.id }).then((x) => (x.ok ? { accepte: true, etape: 'fait' } : { accepte: false, raison: x.raison })) : vmrCmd({ cmd: 'photos', uid: p.uid, id: p.id }, 30000)).then(async (r) => {
        if (pairCourante.current !== p.id) return;
        if (!(r && r.accepte && r.etape === 'fait')) { setPhotosEtat({ raison: (r && r.raison) || tr('ebm.photos.extMuette') }); return; }
        try {
          // (6 nov.) SA fiche seule, par sa clé (`lireFichesPage`) — plus jamais la
          // ligne entière en repli (§4.4). Base muette ⇒ « la base ne répond pas ».
          const x = await relirePhotosPaire(p);
          if (x === null) throw new Error('base');
          if (pairCourante.current !== p.id) return;
          if (x.photos.length) {
            poserPhotosLues(p, x);
            if (x.complete === false) setPhotosEtat(null);   // toujours pas toutes : le nombre et le geste restent dits, la relecture continue
          } else setPhotosEtat({ raison: tr('ebm.photos.aucune') });
        } catch (_) { setPhotosEtat({ raison: tr('ebm.photos.base') }); }
      });
    }
  };
  // Applique une réponse pubinfo → catégorie + caractéristiques eBay + pré-
  // remplissage prouvé. `nomForce` sert quand on CHOISIT une autre catégorie
  // (eBay renvoie toujours la 1ʳᵉ suggestion en `suggeree`, on garde le nom cliqué).
  // La catégorie telle qu'eBay la décrit (pubinfo), ou null.
  const catDepuisPubinfo = catDepuisPubinfoEbay;
  const appliquerPubinfo = (j, nomForce, fresh, lus) => {
    const c = catDepuisPubinfo(j, nomForce);
    // (11 nov.) eBay ne propose aucune catégorie : l'app DEMANDE (fenêtre
    // « Quelle catégorie ? », recherche par mots) — jamais une catégorie devinée.
    if (!c) { setRes({ err: (j && j.error) || tr('ebay.q.categorie.aucune') }); if (j && j.ok) setQuestionsPub([{ type: 'categorie', choix: [], pasSu: false }]); return; }
    const { attributs, conditions } = c;
    setCat(c);
    // Si eBay donne SA liste d'états pour cette catégorie et que l'état courant
    // n'y est pas, on prend « Occasion » (3000) si présent, sinon le premier.
    const condVinted = pairSel ? etatEbayDeVinted(pairSel.etat, conditions, pairSel.etatId) : null;
    if (condVinted) setCond(condVinted);
    // (24 déc., ebay-p0) Un état absent de la liste d'eBay est VIDÉ (il le choisit) : plus de « Occasion » posé en silence.
    else if (conditions && cond && !conditions.some(c => c.id === cond)) setCond('');
    // Pré-remplissage PROUVÉ (§5) ; on n'écrase pas une saisie manuelle.
    // La marque : celle que VINTED a enregistrée pour la paire d'abord, sinon
    // celle reconnue dans le titre (une liste de marques, jamais inventée).
    const src = pairSel ? pairSel.title : titre;
    const marqueV = (pairSel && pairSel.marque) || '';
    const deduits = {};
    let auto = autoRemplirAttributs(attributs, { titre: src, marque: marqueV || extractBrand(src) || '', taille: (pairSel && pairSel.taille) || extractSize(src) || '', faits: { marque: marqueV, taille: (pairSel && pairSel.tailleVinted) || '', genre: '', couleur: (pairSel && pairSel.couleur) || '', type: familleArticle({ titre: src, taille: (pairSel && pairSel.taille) || '', marque: marqueV }).sous, ...(lus || {}) }, deduits });
    // (1er janv. 2027, v22-vers-ebay) … puis les équivalents écrits (type, matière, genre, couleur) et SES réponses passées.
    if (pairSel && lus) auto = completerAspects(attributs, { deja: auto, faits: { marque: marqueV, taille: pairSel.tailleVinted || pairSel.taille || '', couleur: lus.couleur || pairSel.couleur || '', matiere: pairSel.matiere || '', genre: lus.genre || '' }, chemin: lus.chemin || '', categorie: c.categoryId, memoire: memoireReponses({ load }), siteFr: siteFrEbay() }).aspects;
    // Changement de catégorie ⇒ on repart des valeurs prouvées (les anciennes
    // caractéristiques n'ont pas de sens dans la nouvelle catégorie).
    // (27 déc.) …sauf ce qu'IL a tapé, quand la nouvelle catégorie a le même champ.
    const noms = new Set(attributs.map((a) => a && a.nom));
    if (fresh) setAsp((a) => ({ ...auto, ...Object.fromEntries(Object.entries(a).filter(([k]) => aspTapes.current.has(k) && noms.has(k))) }));
    else if (Object.keys(auto).length) setAsp(a => ({ ...auto, ...a }));
    setAspVerifier((v) => ({ ...(fresh ? {} : v), ...deduits }));
  };
  const analyser = async (categoryId, nomForce) => {
    if (!titre.trim()) { setRes({ err: tr('ebm.pub.titre') }); return; }
    setAnalyse(true); setRes(null); setCheck(null);
    try {
      const body = { action: 'pubinfo', title: titre, ...corpsCompteEbay(comptePub) };
      // (1er janv. 2027, v22-vers-ebay) Un article de Vinted : la catégorie vient de SA catégorie Vinted (src/ebay/versEbay.js), pas du seul
      // titre ; elle est choisie, dite « à vérifier », et les autres restent à un toucher. SA réponse passée ⇒ la sienne.
      let prop = null; const demandee = !!categoryId;
      if (!categoryId && pairSel) {
        let lus0 = null; try { lus0 = await (faitsRef.current || Promise.resolve(null)); } catch (_) { lus0 = null; }
        const chemin0 = (lus0 && lus0.chemin) || String(pairSel.cheminVinted || '');
        if (chemin0 || pairSel.catalogId) prop = await proposerCategorieEbay({ load, appelEbay: (x) => appelEbay({ ...x, ...corpsCompteEbay(comptePub) }) }, { catalogId: pairSel.catalogId, chemin: chemin0, titre }).catch(() => null);
        if (prop && prop.choix) { categoryId = prop.choix.id; nomForce = prop.choix.nom; }
      }
      if (categoryId) body.categoryId = categoryId;   // choisir une autre catégorie → ses caractéristiques
      const { j } = await appelEbay(body); if (!j) throw new Error('reseau');   // (24 déc.) le chemin commun : jamais levé, illisible ⇒ « réseau » comme avant
      let lus = null; try { lus = await (faitsRef.current || Promise.resolve(null)); } catch (_) { lus = null; }
      appliquerPubinfo(j, nomForce, demandee, lus);
      if (prop && prop.choix) setCat((c) => (c && String(c.categoryId) === prop.choix.id ? { ...c, aVerifier: prop.aVerifier, chemin: prop.choix.chemin || '', cats: prop.candidats.slice(0, 6).map((x) => ({ categoryId: x.id, categoryName: x.nom })) } : c));
      else if (demandee && pairSel) retenirCategorieEbay({ load, save, isCloudReady }, pairSel.catalogId, { id: categoryId, nom: nomForce || '' });
    } catch (_) { setRes({ err: tr('ebm.pub.analyse') }); }
    setAnalyse(false);
  };
  React.useEffect(() => { if (autoAnalyse && titre.trim() && !analyse) analyser(); /* eslint-disable-line */ }, [autoAnalyse]);
  // (3 nov.) Venu d'« Articles qui dorment » → « Mettre sur eBay » : le formulaire
  // s'ouvre sur CET article (son identifiant Vinted), comme si on l'avait choisi.
  // (4 déc., F2) Formulaire déjà monté : une nouvelle demande (`signalerDemandeSite`) est relue aussi.
  const [demandeVue, setDemandeVue] = React.useState(0);
  React.useEffect(() => { const f = () => setDemandeVue((n) => n + 1); window.addEventListener('vrm:demande-site', f); return () => window.removeEventListener('vrm:demande-site', f); }, []);
  React.useEffect(() => {
    const d = DEMANDE_EBAY_PAIRE;
    if (!d.id || Date.now() - d.at > 60000 || !Array.isArray(paires) || !paires.length) return;
    const p = paires.find((x) => String(x.id) === String(d.id));
    d.id = null;
    if (p) { setOuvert(true); choisirPaire(p); try { setTimeout(() => { if (racine.current && racine.current.scrollIntoView) racine.current.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); } catch (_) {} }
  }, [paires, demandeVue]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le formulaire, sous la forme d'un BROUILLON (5 octobre) : c'est ce qui est
  // enregistré, et c'est de lui que part l'annonce — `itemDeBrouillon`, la
  // MÊME règle que la liste des brouillons (§11). ebayGere: eBay gère la
  // livraison (mesuré : son compte refuse un tarif fixe envoyé par l'API).
  const accAspectsDe = (c) => { const m = aspectsAccessoires(c && c.attributs); return Object.keys(m).length ? m : ((c && c.accAspects) || null); };
  const nVinted = photos.split(/\s+/).filter((u) => /^https?:\/\//.test(u) && !estPhotoAjoutee(u)).length;   // celles de l'annonce Vinted (pas celles ajoutées ici)
  // (27 déc., vers-ebay — Julien : « ça a capté qu'une photo sur les 14 de l'annonce, donc ça marche pas ») Il en manque : Vinted en
  // annonce plus que VRM n'en a. Dit avec le nombre et LE geste ; l'annonce n'est jamais « prête », sauf SON choix (« Publier avec
  // ces photos ») ou les photos qu'il ajoute lui-même. Rien à lire ⇒ `null`. Une photo qu'IL retire n'est pas un manque.
  const photosPartielles = !enLot && pairSel && !photosPartiellesOk && photosEtat !== 'fait' && pairSel.photosCompletes === false && nVinted <= (pairSel.photos || []).length && !(photos.split(/\s+/).some((u) => estPhotoAjoutee(u)) || envois.length)
    ? { n: nVinted, total: pairSel.nPhotos } : null;
  // (28 déc., v18-ebay2, Julien : « 14 photos sur 14 ») LE BILAN DES PHOTOS : combien partent, sur combien l'annonce Vinted en a
  // (son nombre lu, sinon la liste complète lue) ; moins ⇒ rien ne part, la raison et le geste (src/ebay/controleEbay.js).
  const totalVintedPhotos = enLot ? null : pairSel ? (Number(pairSel.nPhotos) > 0 ? Number(pairSel.nPhotos) : (pairSel.photosCompletes === true ? (pairSel.photos || []).length : null)) : photosTotalBr;
  const bilanPhotos = bilanPhotosEnvoi({ total: totalVintedPhotos, envoi: photos.split(/\s+/), retirees: retireesMain, choix: photosPartiellesOk });
  const photosManquent = !enLot && bilanPhotos.cle === 'manque' && !envois.length;
  const brouillonCourant = () => ({
    pairId: enLot ? null : (pairId || null),
    numero: enLot ? '' : (pairSel ? pairSel.num : numeroBrouillon),
    // (9 déc.) Le lot : ses N° et leurs titres (la description les liste) — `undefined` hors lot (forme d'avant).
    lot: enLot ? lotArts.map((a) => a.num) : undefined,
    lotTitres: enLot ? lotArts.map((a) => a.title || '') : undefined,
    // (27 déc.) Il manque des photos : le brouillon retient combien Vinted en a (aucune publication « prête » avec 1 sur 14), ou SON choix.
    photosTotal: photosPartielles ? photosPartielles.total : (photosManquent ? bilanPhotos.total : undefined),
    titre, prix, quantite: qty, etat: cond, description: desc,
    photos: photos.split(/\s+/).map(s => s.trim()).filter(s => /^https?:\/\//.test(s)),
    categorie: cat ? { id: cat.categoryId, nom: cat.categoryName, requis: cat.required || [], ...(cat.aVerifier ? { aVerifier: true } : {}), ...(accAspectsDe(cat) ? { accAspects: accAspectsDe(cat) } : {}) } : null,
    aspects: asp,
    aspVerifier: (() => { const v = Object.fromEntries(Object.entries(aspVerifier).filter(([k, x]) => asp[k] === x)); return Object.keys(v).length ? v : undefined; })(),
    cover: (pairSel && pairSel.cover) || null,
    // Le compte eBay choisi (seulement s'il y a un choix) : le brouillon rouvert
    // le retrouve, et la vue d'un compte ne montre que les siens.
    ...(plusieursPub ? { compte: comptePub } : {}),
    // ⚠️ `undefined`, jamais '' : `{ ...avant, ...brouillonCourant() }` doit
    // EFFACER une ancienne valeur, et JSON jette `undefined` — un brouillon sans
    // règle garde exactement la forme d'avant.
    // (11 déc.) SA règle d'expédition choisie (seulement en « Mes règles eBay ») ; `undefined` en livraison gérée.
    livraison: choixLiv.mode === 'politique' ? { mode: 'politique', politique: choixLiv.politique ? choixLiv.politique.id : '' } : undefined,
    offreAccepte: offreA.trim() || undefined,
    offreRefuse: offreR.trim() || undefined,
    offreSousMoitie: (offreTropBas && offreBasOk) || undefined,
    // (11 nov.) Ses réglages eBay, entiers (les défauts du moment compris), et
    // le type du compte (la TVA n'est permise qu'à un pro constaté) ; `undefined`
    // quand rien ne diffère d'avant ⇒ brouillon et item de la forme d'avant.
    reglages: (parametresServeur(reglagesPub, { type: typeComptePub }) || apresPublication(reglagesPub)) ? reglagesPub : undefined,
    typeCompte: (parametresServeur(reglagesPub, { type: typeComptePub }) || apresPublication(reglagesPub)) ? (typeComptePub || undefined) : undefined,
    // (23 déc., ebay-publier-ia) Ce que l'IA a posé, SES touches, « À vérifier », SES mesures : le brouillon partagé (téléphone /
    // ordinateur) les garde ; `undefined` tant que les aides IA ne sont pas ouvertes (forme d'avant).
    ia: aides.props && (aides.props.porte === 'ouverte' || aides.props.porte === 'offertes') ? aides.iaBrouillon() : undefined,
  });
  // (23 déc., ebay-publier-ia) LES AIDES IA DE PUBLICATION : la porte (serveur), la génération, la fusion qui ne réécrit jamais
  // un champ qu'il a touché (`aides.toucher` dans chaque onChange), les feuilles « Plusieurs d'un coup » et « Mon modèle ».
  const lirePubinfo = async (categoryId, title) => {
    try {
      const { j } = await appelEbay({ action: 'pubinfo', title: title || titre || 'article', categoryId, ...corpsCompteEbay(comptePub) });
      return j;
    } catch (_) { return null; }
  };
  const enregistrerBrouillonObjet = async (b) => {
    const id = idBrouillonEbay(); const maintenant = Date.now();
    const r = await modifierBrouillonsEbay((items) => { items[id] = { ...b, id, creeLe: maintenant, majLe: maintenant, etatBrouillon: 'brouillon', verif: null, envoi: null, ...(plusieursPub ? { compte: comptePub } : {}) }; return items; });
    if (r.ok && onBrouillon) onBrouillon(r.items);
    return r.ok ? id : null;
  };
  const poserDepuisBrouillon = (d) => {
    setBrouillonId(null); setNumeroBrouillon(''); pairCourante.current = null; setPairId(null); setLotChoix(null); setLotPret(false);
    setTitre(String(d.titre || '')); setPrix(String(d.prix == null ? '' : d.prix)); setQty(String(d.quantite || '1'));
    setCond(/^\d{4}$/.test(String(d.etat || '')) ? String(d.etat) : ''); setDesc(String(d.description || '')); setPhotos(''); setAsp(d.aspects || {}); aspTapes.current = new Set(Object.keys(d.aspects || {})); setAspVerifier(d.aspVerifier && typeof d.aspVerifier === 'object' ? d.aspVerifier : {}); setRes(null); setCheck(null);
    setBrouillonMsg(tr('epia.semblable.fait'));
    aides.restaurer(d.ia);
  };
  const aides = useAidesIaEbay({
    ouvert, pairSel, paires, cat, titre, desc, cond, asp, prix, urls: photos.split(/\s+/).map((x) => x.trim()).filter((x) => /^https?:\/\//.test(x)),
    modeleFrais, plancherC: (() => { const pl = pairSel ? plancherDuNum(pairSel.num) : null; if (pl) return pl.c; const m = pairSel ? Number(String(pairSel.min == null ? '' : pairSel.min).replace(',', '.')) : NaN; return Number.isFinite(m) && m > 0 ? Math.round(m * 100) : null; })(),
    prixAchat: (() => { try { return pairSel ? prixAchatDe((load('vinted_annonce_numeros', {}) || {})[pairSel.id], load('vinted_buyprice_by_num', {}) || {}) : null; } catch (_) { return null; } })(),
    load, save, setTitre, setDesc, setCond, setAsp, setPrix, appliquerPubinfo: (j, nom, fresh) => appliquerPubinfo(j, nom, fresh, null), chercherCategorie, lirePubinfo,
    dejaSurEbay: (x) => !!(x && x.num && dejaSurEbay && typeof dejaSurEbay.get === 'function' && dejaSurEbay.get(cleNum(x.num))), choisirPaire,
    enregistrerBrouillonObjet, rouvrirBrouillon: poserDepuisBrouillon, brouillonCourant, preparerLot: (ids) => { setLotChoix(ids); preparerLot(ids); }, entetes: enTeteSession(),
  });
  // Construit le payload OU dit ce qui manque — une seule règle pour vérifier
  // ET publier (§11) : impossible de vérifier autre chose que ce qu'on publie.
  // (30 nov., ebay-publication-complete) …et les caractéristiques jugées par les règles d'eBay pour CETTE catégorie
  // (obligatoire vide, hors liste fermée, trop long, une seule valeur) AVANT tout appel : rien ne part, la phrase dit
  // laquelle et le geste. Les attributs d'un brouillon rouvert sans leurs listes ne jugent que l'obligatoire.
  const problemesAspects = () => (cat ? validerAspects(cat.attributs || [], asp) : []);
  const buildItem = () => {
    // (11 déc.) La livraison pas prête (règles pas lues, à choisir…) : rien ne part, pas même « vérifier » — jamais une
    // annonce qui partirait en livraison gérée à la place de SA règle.
    if (choixLiv.blocage) return { err: tr('epubl.bloque.livraison.' + choixLiv.blocage.cle) + ' — ' + tr('epubl.bloque.livraison.' + choixLiv.blocage.cle + '.geste'), livraison: true };
    const b = itemDeBrouillon(brouillonCourant());
    if (b.err) return b;
    const pb = problemesAspects();
    // (28 déc., v18-ebay2) TOUTES les caractéristiques obligatoires qui manquent, nommées ensemble, avant tout appel.
    { const ca = controleAspects(cat ? cat.attributs || [] : [], asp); if (ca.manquent.length) return { err: tr('ebq.asp.manquent', { liste: ca.manquent.join(', ') }), aspects: pb }; }
    if (pb.length) { const f = phraseAspect(pb[0]); return { err: tr(f.cle, f.vars) + (pb.length > 1 ? ' ' + tr('ebpub.asp.etAutres', { n: String(pb.length - 1) }) : ''), aspects: pb }; }
    return b;
  };
  // ── ENREGISTRER EN BROUILLON : rien ne part chez eBay ─────────────────────
  // Relire-fusionner-écrire sur SA ligne `ebay_brouillons` ; une lecture ratée
  // n'écrit RIEN (sinon ses autres brouillons seraient effacés) — et on le dit.
  const enregistrerBrouillon = async () => {
    if (!titre.trim()) { setBrouillonMsg(tr('ebl.br.titre')); return; }
    setEnregistre(true); setBrouillonMsg(''); setBrouillonCode('');
    const id = brouillonId || idBrouillonEbay();
    const maintenant = Date.now();
    // (6 octobre) Un brouillon déjà PARTI (programmé ou publié entre-temps,
    // depuis la liste ou un autre onglet) ne se réécrit pas : le remettre en
    // « brouillon » le ferait ressortir de la liste des programmées, avec un
    // identifiant d'envoi déjà consommé chez eBay — et « Publier » créerait
    // une seconde annonce. On relit la ligne, on ne touche à rien, on le dit.
    let parti = '';
    const r = await modifierBrouillonsEbay((items) => {
      const avant = items[id] || {};
      if (avant.etatBrouillon && avant.etatBrouillon !== 'brouillon') { parti = avant.etatBrouillon; return false; }
      items[id] = { ...avant, ...brouillonCourant(), id, creeLe: avant.creeLe || maintenant, majLe: maintenant, etatBrouillon: 'brouillon', verif: null, envoi: null };
      return items;
    });
    setEnregistre(false);
    if (r.ok && parti) { setBrouillonMsg(parti === 'programmee' ? tr('ebl.br.programme') : tr('ebl.br.publie')); if (onBrouillon) onBrouillon(r.items); return; }
    if (r.ok) { setBrouillonId(id); setBrouillonMsg('✓ ' + tr('ebl.br.ok')); if (onBrouillon) onBrouillon(r.items); }
    else { setBrouillonMsg(r.raison === 'lecture' ? tr('ebl.br.lecture') : tr('ebl.br.ecriture')); setBrouillonCode(r.raison === 'lecture' ? 'lecture' : 'ecriture'); }
  };
  // ── ROUVRIR UN BROUILLON ───────────────────────────────────────────────────
  React.useEffect(() => {
    if (!brouillon || !brouillon.id) return;
    const d = brouillon;
    setBrouillonId(d.id); setNumeroBrouillon(d.numero ? String(d.numero) : '');
    // (5 nov., revue) Rouvrir un brouillon : une photo encore en envoi pour le
    // formulaire d'avant ne le rejoint pas, ni une relecture Vinted en cours.
    genEnvois.current++; setEnvois((l) => { l.forEach((x) => { try { URL.revokeObjectURL(x.apercu); } catch (_) {} }); return []; }); setPhotosMsg('');
    pairCourante.current = d.pairId || null;
    setPairId(d.pairId || null); setPickerOpen(false);
    setTitre(String(d.titre || '')); setPrix(String(d.prix == null ? '' : d.prix)); setQty(String(d.quantite || '1'));
    setCond(/^\d{4}$/.test(String(d.etat || '')) ? String(d.etat) : ''); setDesc(String(d.description || '')); setPhotosPartiellesOk(false); setPhotosEtat(null); setRetireesMain(0); setPhotosTotalBr(Number(d.photosTotal) > 0 ? Number(d.photosTotal) : null);
    { const rep = photosBrouillonReparees(d, d.pairId ? paires.find((p) => String(p.id) === String(d.pairId)) : null, estPhotoAjoutee); setPhotos((rep || d.photos || []).join('\n')); }   // (27 déc.) un brouillon fait avec la seule couverture retrouve toutes ses photos
    setAsp(d.aspects || {}); aspTapes.current = new Set(Object.keys(d.aspects || {})); setAspVerifier(d.aspVerifier && typeof d.aspVerifier === 'object' ? d.aspVerifier : {}); setRes(null); setCheck(null); setBrouillonMsg('');
    aides.restaurer(d.ia);   // (23 déc., ebay-publier-ia) ce que l'IA avait posé, SES touches, SES mesures
    // (9 déc.) Un brouillon de LOT : ses N° retrouvés par identité parmi les articles en vente ; un seul manque ⇒ dit.
    if (Array.isArray(d.lot) && d.lot.length) {
      const ids = d.lot.map((n) => (paires.find((p) => cleNum(p.num) === cleNum(n)) || {}).id).filter((x) => x != null);
      if (ids.length === d.lot.length) { setLotChoix(ids.map(String)); setLotPret(true); } else { setLotChoix(null); setLotPret(false); setBrouillonMsg(tr('ebld.lot.brouillonPerdu')); }
    } else { setLotChoix(null); setLotPret(false); }
    setCompteChoisi(d.compte ? String(d.compte) : null);
    setOffreA(String(d.offreAccepte || '')); setOffreR(String(d.offreRefuse || '')); setOffreBasOk(d.offreSousMoitie === true);
    setReglagesA(d.reglages && typeof d.reglages === 'object' ? d.reglages : {});
    setLivA(d.livraison && d.livraison.mode === 'politique' ? { mode: 'politique', politique: String(d.livraison.politique || '') } : null);
    const c0 = d.categorie && d.categorie.id ? d.categorie : null;
    if (c0) {
      const requis = c0.requis || [];
      const autres = Object.keys(d.aspects || {}).filter((n) => !requis.includes(n));
      setCat({ categoryId: c0.id, categoryName: c0.nom || c0.id, ...(c0.aVerifier ? { aVerifier: true } : {}), required: requis, accAspects: c0.accAspects || null, attributs: [...requis.map((n) => ({ nom: n, requis: true, mode: 'FREE_TEXT', valeurs: [] })), ...autres.map((n) => ({ nom: n, requis: false, mode: 'FREE_TEXT', valeurs: [] }))], cats: [], conditions: null });
    } else setCat(null);
    setOuvert(true);
    try { setTimeout(() => { if (racine.current && racine.current.scrollIntoView) racine.current.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); } catch (_) {}
    // Les listes de valeurs d'eBay (pour les menus) se rechargent à côté ; ses
    // valeurs à lui ne sont jamais remplacées.
    if (c0 && d.titre) {
      let stop = false;
      appelEbay({ action: 'pubinfo', title: d.titre, categoryId: c0.id, ...corpsCompteEbay(d.compte || comptePub) }).then(({ j }) => { if (stop) return; const c = catDepuisPubinfo(j, c0.nom); if (c) setCat({ ...c, ...(c0.aVerifier ? { aVerifier: true } : {}) }); });
      return () => { stop = true; };
    }
  }, [brouillon]);
  // VÉRIFIER À BLANC (VerifyAddFixedPriceItem) : eBay valide exactement ce qu'on
  // publierait et renvoie les frais, SANS rien créer. Le filet pour la première
  // publication — les refus (attribut, photo) remontent avant d'engager.
  const verifier = async () => {
    const b = buildItem(); if (b.err) { setRes({ err: b.err }); setCheck(null); return; }
    setVerif(true); setRes(null); setCheck(null);
    try {
      const { j } = await appelEbay({ action: 'pubverify', item: b.item, ...corpsCompteEbay(comptePub) }); if (!j) throw new Error('reseau');
      // Les frais LUS PAR NOM (le total est `ListingFee`, jamais une somme).
      // (9 octobre) Les avertissements d'eBay se VOIENT (la route les rendait,
      // l'écran les jetait) — une catégorie qui n'accepte pas les offres le dit ici.
      if (j && j.ok) setCheck({ ok: true, fees: j.fees, frais: j.frais || null, avertissements: Array.isArray(j.avertissements) ? j.avertissements.filter(Boolean).map(String) : [] });
      else setCheck({ err: (j && j.error) || tr('ebm.pub.refuserait'), ebay: erreurEbay(j) });
    } catch (_) { setCheck({ err: tr('ebm.pub.verifReseau') }); }
    setVerif(false);
  };
  // ── CE QUI EMPÊCHE DE PUBLIER (6 octobre) ─────────────────────────────────
  // Revue contradictoire, prouvée : « Publier » ne vérifiait RIEN, alors que le
  // planificateur refuse une paire vendue ou déjà sur eBay. Un brouillon rouvert
  // d'une paire vendue partait ; une paire PROGRAMMÉE recevait une seconde
  // annonce. Les MÊMES règles (§11) : déjà vendue (toutes plateformes, par le
  // N°), « pas su » ⇒ rien ne part, déjà en vente ou programmée sur eBay, plus
  // en vente sur Vinted. Sans N°, aucune identité : elle part « pas reliée »,
  // comme avant. Le bouton est grisé et la raison dite UNE fois (jamais caché).
  const gardePublier = () => {
    // (5 nov.) Une photo ajoutée qui n'est pas (encore) chez eBay ne partirait
    // pas : on attend, ou il la retire — jamais une annonce sans elle en silence.
    if (envois.some((x) => x.etat === 'envoi')) return { k: 'photos-envoi', t: tr('ebm.pub.photosEnvoi') };
    if (envois.length) return { k: 'photos-echec', t: tr('ebm.pub.photosEchec', { n: envois.length }) };
    if (photosPartielles) return { k: 'photos-partielles', t: tr('ebm.photos.partielles', photosPartielles) + ' · ' + gestePhotosVinted(pairSel && pairSel.uid) };
    if (photosManquent) return { k: 'photos-manquent', t: tr(Number(bilanPhotos.manque) === 1 ? 'ebq.photos.manque.un' : 'ebq.photos.manque', { n: String(bilanPhotos.manque) }) + ' · ' + gestePhotosVinted(pairSel && pairSel.uid) };
    const d = brouillonCourant();
    // (29 déc., revue) LA règle partagée avec la liste des brouillons et le planificateur (src/ebay/gardeVente.js) : vendu ailleurs,
    // ventes pas lues, déjà sur eBay ⇒ rien ne part. Chaque chemin la dit avec ses mots.
    const g = gardeVenteEbay(d, { ventes, dejaSurEbay, vendusVinted: pairSel ? null : vendusVinted, cle: cleNum });
    if (Array.isArray(d.lot) && d.lot.length) {
      if (!g) return null;
      if (g.k === 'en-cours') return { k: 'en-cours', t: tr('ebld.garde.enCours') };
      if (g.k === 'pas-su') return { k: 'pas-su', t: tr('ebld.garde.pasSu') };
      if (g.k === 'vendue') return { k: 'vendue', t: tr('ebld.garde.vendu', { num: g.num, ou: g.ou }) };
      return { k: 'deja-en-ligne', t: tr('ebld.garde.deja', { num: g.num }) };
    }
    const n = d.numero ? cleNum(d.numero) : '';
    if (!n) return null;
    if (g && g.k === 'vendue') return { k: 'vendue', t: tr('ebm.pub.vendueSur', { num: String(n), ou: g.ou }) };
    if (g && g.k === 'vendue-vinted') return { k: 'vendue', t: tr('ebm.pub.vendueVinted', { num: String(n) }) };
    if (g && g.k === 'en-cours') return { k: 'en-cours', t: tr('ebm.pub.verifEnCours', { num: String(n) }) };
    if (!g && plancherPasLu(planchers, d)) return { k: 'plancher-pas-lu', t: tr('rea.plancherPasLu') };   // (29 déc., revue) prix mini pas lu ≠ aucun
    if (g && g.k === 'pas-su') return { k: 'pas-su', t: tr('ebm.pub.pasSu', { quoi: listePasSu(g.pasSu && g.pasSu.length ? g.pasSu : ['tes ventes Vinted']) }) };
    const deja = g && g.k === 'deja' ? g.deja : null;
    if (deja) {
      const t = deja.debut && Number.isFinite(Date.parse(deja.debut)) ? ` (${quandParisTexte(Date.parse(deja.debut))})` : '';
      return deja.etat === 'programmee'
        ? { k: 'deja-programmee', t: tr('ebm.pub.dejaProgrammee', { num: String(n), t }) }
        : { k: 'deja-en-ligne', t: deja.via ? tr('ebm.pub.dejaEnLigneVia', { via: String(deja.via), num: String(n) }) : tr('ebm.pub.dejaEnLigne', { num: String(n) }) };
    }
    if (!pairSel) {
      if (enLigne && typeof enLigne.has === 'function') return { k: 'plus-en-vente', t: tr('ebm.pub.plusEnVente', { num: String(n) }) };
      return { k: 'pas-su', t: tr('ebm.pub.enVentePasSu', { num: String(n) }) };
    }
    return null;
  };
  const garde = gardePublier();
  // ── PUBLIER EN UN CLIC (28 oct.) ─────────────────────────────────────────────
  // Julien : « quand j'appuie sur publier, l'annonce se publie toute seule avec
  // les critères et la description de la plateforme d'où elle vient ». Le clic
  // sur « Publier » d'un article fait, dans l'ordre, ce qu'il faisait à la main :
  //   1. l'article choisi : titre, prix, état, photos et description de Vinted ;
  //   2. la catégorie suggérée par eBay et ses critères remplis par des FAITS de
  //      Vinted (marque, pointure, état, genre d'après la catégorie Vinted,
  //      couleur) — jamais devinés ;
  //   3. un critère OBLIGATOIRE resté vide ⇒ on s'arrête, on le NOMME, le
  //      formulaire est ouvert pour le choisir (rien n'est publié) ;
  //   4. la vérification à blanc d'eBay (frais lus par nom) ; un refus ⇒ on s'arrête ;
  //   5. UNE confirmation qui dit tout (titre, prix, catégorie, critères, compte,
  //      frais), puis la publication — les gardes de `gardePublier` d'abord.
  // (3 nov.) Vérifier avant de publier (`src/verifAnnonce.js`) : ce qui partira
  // (titre, prix, photos, caractéristiques, catégorie) contre SON prix d'achat connu.
  // (11 nov., lot verif-publication) « La même paire déjà en ligne sur eBay ? » : lu
  // UNE fois par paire choisie (base VRM, lecture < 24 h) ; pas su ⇒ `null`, rien dit.
  const dejaEbayRef = React.useRef({ num: '', v: null });
  React.useEffect(() => {
    const n = (pairSel && pairSel.num) || ''; dejaEbayRef.current = { num: n, v: null };
    if (!n) return undefined;
    let vivant = true;
    dejaEnLigneEbay(n).then((v) => { if (vivant && dejaEbayRef.current.num === n) dejaEbayRef.current = { num: n, v }; }).catch(() => {});
    return () => { vivant = false; };
  }, [pairSel && pairSel.num]);   // eslint-disable-line react-hooks/exhaustive-deps
  const verifEbay = (item) => {
    const deja = dejaEbayRef.current && dejaEbayRef.current.num === ((pairSel && pairSel.num) || '') ? dejaEbayRef.current.v : null;
    const aspects = (item && item.aspects) || asp || {};
    const cle = (re) => Object.keys(aspects).find((k) => re.test(k));
    const kMarque = cle(/^(marque|brand)$/i), kTaille = cle(/pointure|taille|size/i);
    const marque = kMarque ? aspects[kMarque] : ((pairSel && pairSel.marque) || '');
    const taille = kTaille ? aspects[kTaille] : ((pairSel && pairSel.taille) || '');
    let achat = null;
    try { if (pairSel) achat = prixAchatDe((load('vinted_annonce_numeros', {}) || {})[pairSel.id], load('vinted_buyprice_by_num', {}) || {}); } catch (_) { achat = null; }
    const nPh = String(photos || '').split(/\s+/).filter((u) => /^https?:\/\//.test(u.trim())).length;
    // (11 nov., lot verif-publication) Le N° : le SKU « VRM-{n°} » (référence native) ou la
    // fin de la description qui partira ; « déjà en ligne sur eBay » est posé par l'appelant.
    const num = (pairSel && pairSel.num) || '';
    const desc = item && typeof item.description === 'string' ? item.description.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '') : undefined;
    return problemesAnnonce({ titre, taille: String(taille || ''), famille: familleArticle({ titre, taille: String(taille || ''), marque: String(marque || '') }).famille, marque: String(marque || ''), categorie: (cat && cat.categoryId) || '', nPhotos: nPh, prix: item ? item.price : prix, achat, facultatifs: champsFacultatifs(vendActuel()),
      numero: num, ...(desc !== undefined ? { description: desc } : {}), ref: (item && item.sku) || '', ...optsNumeroVerif(), ...(deja === true ? { dejaEnLigne: true, dejaEnLigneOu: 'sur eBay' } : {}) }, 'ebay');
  };
  const [autoPub, setAutoPub] = React.useState(null);   // null · { id, etape: 'analyse' | 'verif' }
  const publierEnUnClic = async (p) => { if (!(await guideAvant())) return; setRes(null); setCheck(null); setAutoPub({ id: p.id, etape: 'analyse' }); choisirPaire(p); };
  // Ce que ses réglages ajoutent à la confirmation : les choix qui diffèrent
  // d'avant, les options payantes, et l'annonce sponsorisée avec son coût.
  const lignesReglagesConfirmation = () => {
    const r = resumeReglagesEbay(reglagesPub, { type: typeComptePub });
    const sp = apresPublication(reglagesPub);
    return [
      r.length ? tr('ebay.conf.reglages', { liste: r.map((x) => tr(x.cle, x.vars)).join(' · ') }) : '',
      sp ? tr('ebay.param.sponsorisee.cout', { n: Number(sp.promouvoir.taux) }) : '',
    ];
  };
  React.useEffect(() => {
    if (!autoPub || autoPub.etape !== 'analyse' || analyse || pairId !== autoPub.id || !autoAnalyse) return;
    if (!cat) { if (res && res.err) setAutoPub(null); return; }
    const manquants = (cat.required || []).filter((n) => !String(asp[n] || '').trim());
    if (manquants.length) {
      // (11 nov.) L'app DEMANDE ce que Vinted ne donne pas, une question à la
      // fois, avec les valeurs d'eBay ; la publication reprend quand tout est dit.
      const qs = questionsEbay({ categoryId: cat.categoryId, aspects: (cat.attributs || []).filter((a) => a.requis), valeurs: asp });
      if (qs.length) { setAutoPub({ id: autoPub.id, etape: 'questions' }); setQuestionsPub(qs); return; }
      setAutoPub(null);
      setRes({ err: tr('ebm.pub.criteres', { n: manquants.length, liste: manquants.join(', ') }) });
      try { setTimeout(() => { const el = racine.current; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80); } catch (_) {}
      return;
    }
    setAutoPub({ id: autoPub.id, etape: 'verif' });
    (async () => {
      const b = buildItem();
      if (b.err) { setAutoPub(null); setRes({ err: b.err }); return; }
      const g = gardePublier();
      if (g) { setAutoPub(null); setRes({ err: g.t }); return; }
      if (!(await verifierAvantPublication(verifEbay(b.item), { site: 'ebay' }))) { setAutoPub(null); return; }
      setVerif(true);
      const { j } = await appelEbay({ action: 'pubverify', item: b.item, ...corpsCompteEbay(comptePub) });
      setVerif(false);
      if (!(j && j.ok)) { setAutoPub(null); setCheck({ err: (j && j.error) || tr('ebm.pub.refuseraitRien'), ebay: erreurEbay(j) }); return; }
      const avertissements = Array.isArray(j.avertissements) ? j.avertissements.filter(Boolean).map(String) : [];
      setCheck({ ok: true, fees: j.fees, frais: j.frais || null, avertissements });
      // (11 déc., lot ebay-publier) Plus de fenêtre de texte : LE récapitulatif (chaque ligne se touche), avec CETTE
      // vérification d'eBay déjà faite ; « Publier » y part sur SON toucher.
      setVerifRecap({ cle: cleVerifEbay(b.item, ''), v: { ok: true, frais: j.frais && typeof j.frais.total === 'number' ? j.frais.total : (typeof j.fees === 'number' ? j.fees : null) } });
      setAutoPub(null);
      setRecapOuvert(true);
    })();
  }, [autoPub, analyse, cat, asp, pairId]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fermerQuestions = (fini) => {
    setQuestionsPub(null);
    // Toutes les réponses données : la publication en un clic reprend (l'effet
    // revérifie tout). « Plus tard » : elle s'arrête, rien n'est publié, c'est dit.
    setAutoPub((a) => (a && a.etape === 'questions' ? (fini === true ? { id: a.id, etape: 'analyse' } : null) : a));
    if (fini !== true) setRes((r) => (r && r.ok ? r : { err: tr('ebay.q.arrete') }));
  };
  const publier = async (opts = {}) => {
    if (!(opts && opts.dejaConfirme) && !(await guideAvant())) return;
    const b = buildItem(); if (b.err) { setRes({ err: b.err }); return; }
    const g = gardePublier(); if (g) { setRes({ err: g.t }); return; }
    // (23 déc., article-pilote) Aides IA ouvertes : rien ne part tant que le prix attend SON « oui » (« Tu es d'accord avec ce prix ? »).
    if (aides.prixBloque) { setRes({ err: tr('epia.prix.attend') }); try { const n = document.querySelector('[data-epia-prix]'); if (n) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {} return; }
    if (!(opts && opts.verifie) && !(await verifierAvantPublication(verifEbay(b.item), { site: 'ebay' }))) return;
    // (9 octobre) Une RÈGLE D'OFFRE part avec l'annonce : eBay vendra la paire
    // sans lui demander. TOUJOURS une confirmation qui le dit (même avec un
    // seul compte) — le compte y est nommé s'il y en a plusieurs.
    const offre = b.item.offre || null;
    // (9 déc.) UN LOT ne part JAMAIS sans SA confirmation, qui nomme chaque N° vendu ensemble.
    if (b.item.lot && !(opts && opts.dejaConfirme)) {
      const ok = await askConfirm({ title: tr('ebld.conf.titre', { n: String(b.item.lot.length) }),
        desc: [tr('ebld.conf.desc', { liste: b.item.lot.map((n) => 'N°\u00a0' + n).join(', '), prix: eurEbay(Number(String(b.item.price).replace(',', '.'))) }), plusieursPub ? tr('ebld.conf.compte', { compte: nomComptePub }) : '', offre ? tr('ebld.conf.offre', { montant: eurEbay(offre.accepte) }) : '', ...lignesReglagesConfirmation()].filter(Boolean).join('\n\n'),
        ok: tr('ebld.conf.ok'), cancel: tr('ebld.conf.annuler') });
      if (!ok) return;
    } else if (offre && !(opts && opts.dejaConfirme)) {
      const prixP = Number(String(b.item.price).replace(',', '.'));
      let achatP;
      try { if (pairSel) achatP = prixAchatDe((load('vinted_annonce_numeros', {}) || {})[pairSel.id], load('vinted_buyprice_by_num', {}) || {}); } catch (_) { achatP = undefined; }
      const lignes = [
        tr(plusieursPub ? 'ebm.conf.miseCompte' : 'ebm.conf.mise', { titre: titre || tr('ebm.cetArticle'), prix: eurEbay(prixP), compte: nomComptePub, offre: eurEbay(offre.accepte), suite: OFFRE_VEND_LA_PAIRE() }),
        offre.refuse != null && tr('ebm.conf.refus', { montant: eurEbay(offre.refuse) }),
        !b.item.numero && tr('ebm.conf.sansArticle') + ' ' + tr('ebm.conf.choisirArticle'),
        typeof achatP === 'number' && offre.accepte < achatP && tr('ebm.conf.sousAchat', { montant: eurEbay(achatP) }),
        offre.sousMoitie && tr('ebm.conf.pct', { pct: Math.round(offre.accepte / prixP * 100) }),
        b.item.numero && plusieursPub && tr('ebm.conf.aucunCompte', { num: String(b.item.numero) }),
        ...lignesReglagesConfirmation(),
      ].filter(Boolean);
      const ok = await askConfirm({ title: tr('ebx.publierLaisserEbayAccepter', { v: eurEbay(offre.accepte) }), desc: lignes.join('\n\n'), ok: tr('ebm.ok.publier'), cancel: tr('rt.annuler') });
      if (!ok) return;
    } else if (!(opts && opts.dejaConfirme) && !plusieursPub && lignesReglagesConfirmation().some(Boolean)) {
      // (11 nov.) Une option payante ou sponsorisée : toujours une confirmation qui la dit.
      const ok = await askConfirm({ title: tr('ebay.conf.titre'), desc: [`« ${titre || ''} »`, ...lignesReglagesConfirmation()].filter(Boolean).join('\n\n'), ok: tr('ebay.conf.ok'), cancel: tr('ebay.conf.annuler') });
      if (!ok) return;
    } else if (plusieursPub && !(opts && opts.dejaConfirme)) {
      // Plusieurs comptes : la confirmation NOMME le compte où elle part.
      const ok = await askConfirm({
        title: tr('ebx.publierCompteEbay', { nomComptePub }),
        desc: [tr('ebm.conf.toutDeSuite', { titre: titre || tr('ebm.cetArticle'), compte: nomComptePub }) + (b.item.numero ? ' ' + tr('ebm.conf.aucunCompte', { num: String(b.item.numero) }) : ''), ...lignesReglagesConfirmation()].filter(Boolean).join('\n\n'),
        ok: tr('ebm.ok.publier'), cancel: tr('rt.annuler'),
      });
      if (!ok) return;
    }
    const prog = null;   // (23 déc.) plus de « meilleure heure » : la mise en ligne part tout de suite
    setBusy(true); setRes(null); setCheck(null);
    // (11 nov., lot suivi-travail) La feuille « VRM travaille » : envoi, puis la réponse d'eBay telle quelle.
    const t = suivi.demarrer({ sorte: 'publier-ebay', titre: tr('eba.publier'), etapes: [['envoi', tr('ebm.suivi.envoi')], ['accepte', tr('ebm.suivi.accepte')]],
      articles: [{ id: 'ebay', num: (b.item && b.item.numero) || '', titre: titre || '' }], seuilMs: 1000 });
    if (t) t.etape('ebay', 'envoi');
    // `appelEbay` ne lève jamais : une coupure (code 0) ou une réponse illisible
    // n'est PAS « impossible » — la requête a pu arriver, l'annonce exister.
    // (3 déc., animations-voyage) L'île « eBay · envoi… » ; « En ligne sur eBay » seulement avec l'ItemID rendu (src/natif/voyage.js).
    const voy = partirVoyage({ source: document.querySelector('[data-ebay-photos]'), photo: (b.item && Array.isArray(b.item.photos) && b.item.photos[0]) || '', numero: (b.item && b.item.numero) || '', titre: (b.item && b.item.title) || '', sites: ['ebay'] });
    // (23 déc., lot ebay-gestion, point 44) L'identifiant d'envoi est posé AUSSI sur la publication immédiate : le MÊME article,
    // le même compte, le même jour ⇒ le même UUID (src/ebay/gerer/regles.js `cleEnvoiEbay`) ; un double toucher ou une coupure
    // rejouée rend 488 chez eBay, relue par la route (`confirmerDoublon`) — jamais deux annonces.
    const { code, j } = await appelEbay({ action: 'publish', item: b.item, confirme: true, uuid: uuidPublication(cleEnvoiEbay(b.item, comptePub, Date.now())), ...(prog || {}), ...corpsCompteEbay(comptePub) });   // posé après SON clic (P12)
    if (issueEbay(code, j) === 'arrive') voy.arrive('ebay', { lien: (j && j.url) || '' });
    else { const refus = !!(j && j.ok === false && code !== 0 && code !== 504 && j.reason !== 'incertain');
      // UN geste : amener à l'écran ce qu'eBay a dit (le message sous le formulaire).
      const pourquoi = () => setTimeout(() => { try { const n = document.querySelector('[data-ebay-erreur], [data-ebay-res-err]'); if (n) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {} }, 60);
      voy.retour('ebay', tr(refus ? 'voy.ebay.refus' : 'voy.ebay.incertain'), { libelle: tr('voy.act.pourquoi'), faire: pourquoi }); }
    if (j && j.ok) {
      if (plusieursPub && onCompte) onCompte(comptePub);
      aides.noterPublie((b.item && b.item.numero) || '');
      // Ce qu'eBay a fait de la règle (relue après l'ajout), et ce qu'il signale.
      const mo = offre ? messageOffreCreation(j.offre, offre) : null;
      const avert = Array.isArray(j.avertissements) ? j.avertissements.filter(Boolean).map(String) : [];
      // (19 nov.) Le lien est posé par IDENTITÉ même quand l'écran a perdu la paire : LA fiche qui porte le N° envoyé en SKU
      // (une seule), sinon rien — src/ebay/lienPublication.js (mesuré : 0 lien « publication » sur ses annonces).
      try { const li = lienApresPublication({ itemId: j.itemId, pairId: (b && b.pairId) || pairId, numero: (b && b.item && b.item.numero) || (j.sku ? numDeSkuEbay(j.sku) : ''), fiches: fichesPourEbay(), cle: cleNum }); if (li) noterLienEbay(li.itemId, li.pairId, li.numero, 'publication'); } catch (_) {}
      // (11 nov.) L'annonce SPONSORISÉE (éteinte par défaut) : sur ce même clic
      // confirmé, la promotion « coût par vente » est posée chez eBay (Marketing
      // API, `promouvoir`) ; un refus ne défait pas l'annonce et se dit.
      let sponsorMsg = '';
      const sp = apresPublication(reglagesPub);
      if (sp && j.itemId) {
        const pr = await appelEbay({ action: 'promouvoir', confirme: true, listingId: String(j.itemId), taux: sp.promouvoir.taux, ...corpsCompteEbay(comptePub) });
        sponsorMsg = pr.j && pr.j.ok ? tr('ebay.pub.sponsorOk', { n: Number(sp.promouvoir.taux) }) : tr('ebay.pub.sponsorKo', { raison: (pr.j && pr.j.error) || '' });
      }
      setRes({ photosEnvoyees: (b.item && Array.isArray(b.item.photos)) ? b.item.photos.slice() : null, photosVoulues: (pairSel && pairSel.photosCompletes === true && Array.isArray(pairSel.photos) && pairSel.photos.length) ? pairSel.photos.slice() : ((b.item && b.item.photos) || []),
        ok: true, url: j.url, itemId: j.itemId, sku: j.sku || null, compte: plusieursPub ? nomComptePub : '', offreMsg: mo ? mo.msg : '', offreOk: !!(mo && mo.ok), offreIssue: mo ? mo.issue : '', avertissements: avert, sponsorMsg, programme: prog && j.demande && !j.enLigneMaintenant ? (j.debut || j.demande) : '' }); if (onPublie) onPublie(comptePub);
      // Publiée depuis un brouillon : il sort de la liste des brouillons.
      // (28 déc., v18-ebay) …et les AUTRES brouillons de CE même article (import, « Publier partout », un « Enregistrer » d'avant),
      // par identité (son annonce Vinted, son N°) et sur PREUVE seulement (l'ItemID rendu) : jamais deux fois en ligne (src/ebay/brouillonPublie.js).
      const pidPub = String((b && b.pairId) || pairId || ''), numPub = (b && b.item && b.item.numero) || '';
      if (brouillonId || (j.itemId && (pidPub || numPub))) { const id = brouillonId; modifierBrouillonsEbay((items) => { let n = 0; if (id && items[id]) { n++; items[id] = { ...items[id], etatBrouillon: prog && j.demande && !j.enLigneMaintenant ? 'programmee' : 'en-ligne', programme: { itemId: j.itemId, debut: (prog && j.debut) || null, fin: (prog && j.fin) || null, demande: (prog && j.demande) || null, sku: j.sku || null, enLigneMaintenant: !!j.enLigneMaintenant, at: Date.now() } }; }
        if (j.itemId) n += brouillonsPublies(items, { pairId: pidPub, numero: numPub, itemId: j.itemId, sku: j.sku || '', programmee: !!(prog && j.demande && !j.enLigneMaintenant), cle: cleNum }).length;
        return n ? items : false; }).then((w) => { if (w && w.ok && !w.inchange && onBrouillon) onBrouillon(w.items); else if (!(w && w.ok)) setRes((x) => (x && x.ok ? { ...x, avertissements: [...(x.avertissements || []), tr('rea.pub.pasRange', { id: String(j.itemId || '') })] } : x)); })
          .catch(() => setRes((x) => (x && x.ok ? { ...x, avertissements: [...(x.avertissements || []), tr('rea.pub.pasRange', { id: String(j.itemId || '') })] } : x))); }
    }
    else if (code === 0 || !j || code === 504 || (j && j.reason === 'incertain')) setRes({ err: (j && j.error) || tr('ebm.pub.incertain') });
    else setRes({ err: (j && j.error) || tr('ebm.pub.refusee'), ebay: erreurEbay(j) });
    if (t) {
      if (j && j.ok) { t.etape('ebay', 'accepte'); t.fin('ebay', { etat: 'ok', lien: j.url || '' }); }
      else if (code === 0 || !j || code === 504 || (j && j.reason === 'incertain')) t.fin('ebay', { etat: 'main', raison: tr('ebm.suivi.peutEtre'), geste: tr('ebm.suivi.rafraichir') });
      else t.fin('ebay', { etat: 'refus', raison: (j && j.error) || tr('ebm.suivi.refus') });
      t.terminer('');
      // (intégration g1) Comme « Imprimer les bordereaux » : une publication réussie en moins d'une seconde
      // n'est pas un « travail » — la feuille ne s'ouvre pas (l'écran dit déjà le résultat) ; sinon elle se montre.
      { const s1 = t.etat && t.etat(); const toutBon = s1 && s1.articles.every((x) => x.etat === 'ok'); if (s1 && toutBon && s1.visibleDes && Date.now() < s1.visibleDes) suivi.oublier(); else suivi.montrer(); }
    }
    setBusy(false);
  };
  const urls = photos.split(/\s+/).map(s => s.trim()).filter(s => /^https?:\/\//.test(s));
  const setUrls = (arr) => { setPhotos(arr.join('\n')); setCheck(null); };
  const envoyerPhoto = async (e, g) => {
    if (g !== genEnvois.current) return;
    let b64 = null, raison = '', url = '';
    try { b64 = await photoEnJpegBase64(e.fichier); } catch (_) { raison = tr('ebm.photos.illisible'); }
    if (b64) {
      const { code, j } = await appelEbay({ action: 'photo', image: b64, ...corpsCompteEbay(comptePub) });
      if (j && j.ok && estPhotoAjoutee(j.url)) url = j.url;
      else raison = (j && j.error) || (code === 0 ? tr('ebm.photos.reseau') : tr('ebm.photos.refusee'));
    }
    if (g !== genEnvois.current) return;
    if (url) {
      setPhotos((old) => { const l = old.split(/\s+/).filter(Boolean); return l.includes(url) ? old : [...l, url].join('\n'); });
      setCheck(null);
      setEnvois((l) => l.filter((x) => x.id !== e.id));
      try { URL.revokeObjectURL(e.apercu); } catch (_) {}
    } else setEnvois((l) => l.map((x) => (x.id === e.id ? { ...x, etat: 'echec', raison } : x)));
  };
  const enfilerPhoto = (e) => { const g = genEnvois.current; fileEnvois.current = fileEnvois.current.then(() => envoyerPhoto(e, g)).catch(() => {}); };
  const ajouterPhotos = (fichiers) => {
    const libres = placesPhotos(urls, envois.length);
    const pris = fichiers.slice(0, libres);
    const reste = fichiers.length - pris.length;
    setPhotosMsg(reste > 0 ? tr('ebm.photos.trop', { n: reste, max: PHOTOS_AJOUT_MAX, total: PHOTOS_EBAY_MAX }) : '');
    const nouveaux = pris.map((f) => ({ id: 'ph' + (++_seqPhotoEbay), fichier: f, apercu: (() => { try { return URL.createObjectURL(f); } catch (_) { return ''; } })(), etat: 'envoi', raison: '' }));
    if (!nouveaux.length) return;
    setEnvois((l) => [...l, ...nouveaux]);
    nouveaux.forEach(enfilerPhoto);
  };
  const reessayerPhoto = (e) => { setEnvois((l) => l.map((x) => (x.id === e.id ? { ...x, etat: 'envoi', raison: '' } : x))); enfilerPhoto(e); };
  const retirerEnvoi = (e) => { setEnvois((l) => l.filter((x) => x.id !== e.id)); try { URL.revokeObjectURL(e.apercu); } catch (_) {} };
  const reset = () => { genEnvois.current++; pairCourante.current = null; setEnvois((l) => { l.forEach((x) => { try { URL.revokeObjectURL(x.apercu); } catch (_) {} }); return []; }); setPhotosMsg(''); setOuvert(false); setRes(null); setCheck(null); setTitre(''); setPrix(''); setCat(null); setAsp({}); setAspVerifier({}); aspTapes.current = new Set(); setPhotos(''); setDesc(''); setPairId(null); setBrouillonId(null); setNumeroBrouillon(''); setBrouillonMsg(''); setOffreA(''); setOffreR(''); setOffreBasOk(false); setReglagesA({}); setBaseMajoree(null); setLotChoix(null); setLotPret(false); setLivA(null); setRecapOuvert(false); setVerifRecap({ cle: '', v: undefined }); };
  // (17 oct.) Une paire n'est proposée qu'UNE fois, même sous deux N° (même
  // photo exacte, `jumellesParPhoto`) : on garde celle déjà sur eBay, sinon
  // l'annonce la plus récente ; l'autre numéro est dit sur la ligne.
  const jumelles = React.useMemo(() => jumellesParPhoto(paires, (k) => !!(dejaSurEbay && typeof dejaSurEbay.has === 'function' && dejaSurEbay.has(k) && !(dejaSurEbay.get(k) || {}).via)), [paires, dejaSurEbay]);
  // ⚠️ (31 déc., Julien : « ça me propose surtout des articles que j'ai vendus ») Un article VENDU (preuve, toutes plateformes, par son N° :
  // `numerosDejaVendus`) n'est plus proposé — avant, il était dans la liste avec « déjà vendu » à côté. Leur nombre est dit, une fois.
  const estVendueP = (p) => !!(ventes && ventes.vendus && typeof ventes.vendus.get === 'function' && ventes.vendus.get(cleNum(p.num))) || !!(vendusVinted && typeof vendusVinted.has === 'function' && vendusVinted.has(String(p.id)));
  const nVendusCaches = paires.filter(estVendueP).length, ventesEnLecture = !!(ventes && ventes.enCours);
  const listePaires = ventesEnLecture ? [] : paires.filter(p => { if (estVendueP(p)) return false; const j = jumelles.get(String(p.id)); if (j && j.gardeId !== String(p.id)) return false; const q = pairQ.trim().toLowerCase(); return !q || p.num.includes(q) || (p.title || '').toLowerCase().includes(q) || String(p.taille).toLowerCase().includes(q); });
  const nJumellesMasquees = paires.filter(p => { const j = jumelles.get(String(p.id)); return j && j.gardeId !== String(p.id); }).length;
  // (24 déc., ebay-p0) Le prix du formulaire dans la devise DU COMPTE choisi (« 45,00 £ » sur eBay.co.uk), jamais « € » en dur.
  const eur=n=>n==null?'—':monnaieTr(Math.round(n*100)/100, marcheEbayDeRef(comptePub).devise || 'EUR');
  const condLabel = (() => { const k = (EBAY_CONDITIONS.find(([v]) => v === cond) || [, ''])[1]; return k ? tr(k) : ''; })();
  // (11 déc., lot ebay-publier) LE RÉCAPITULATIF : l'item EXACT que « Publier » enverrait (`buildItem`), jugé ligne par
  // ligne (src/ebay/recapPublier.js) ; la vérification à blanc d'eBay est relancée quand l'item change.
  const itemRecap = recapOuvert ? buildItem() : null;
  const cleRecap = itemRecap && itemRecap.item ? cleVerifEbay(itemRecap.item, '') : '';
  const verifierRecap = React.useCallback(async (item, cle) => {
    setVerifRecap({ cle, v: 'en-cours' });
    const { code, j } = await appelEbay({ action: 'pubverify', item, ...corpsCompteEbay(comptePub) });
    if (j && j.ok) setVerifRecap({ cle, v: { ok: true, frais: j.frais && typeof j.frais.total === 'number' ? j.frais.total : (typeof j.fees === 'number' ? j.fees : null), avertissements: Array.isArray(j.avertissements) ? j.avertissements.filter(Boolean).map(String) : [] } });
    else setVerifRecap({ cle, v: { err: (j && j.error) || '', reseau: !j || code === 0 || code === 504 || code >= 500, ebay: j && j.ok === false && code && code < 500 ? erreurEbay(j) : null } });
  }, [comptePub]);
  React.useEffect(() => {
    if (!recapOuvert || !cleRecap || (verifRecap.cle === cleRecap && verifRecap.v !== undefined)) return;
    verifierRecap(itemRecap.item, cleRecap);
  }, [recapOuvert, cleRecap]);   // eslint-disable-line react-hooks/exhaustive-deps
  const recap = React.useMemo(() => {
    if (!recapOuvert || !itemRecap) return null;
    const it = itemRecap.item || null;
    const aspects = it ? (it.aspects || {}) : asp;
    const val = (re) => { const k = Object.keys(aspects || {}).find((x) => re.test(x)); const v = k ? aspects[k] : ''; return Array.isArray(v) ? v.join(' ') : String(v || ''); };
    const m = marcheEbayDeRef(comptePub);
    return recapPublication({
      item: it, err: itemRecap.err || '', photos: urls, titre, prix, etat: (cat && cat.conditions && (cat.conditions.find((c) => c.id === cond) || {}).label) || condLabel,
      categorie: cat ? { id: cat.categoryId, nom: cat.categoryName } : null, aspects, problemes: problemesAspects(), livraison: choixLiv,
      site: { code: (m && m.site) || '', nom: (m && (m.domaine || m.nom || m.site)) || 'eBay' }, compte: plusieursPub ? nomComptePub : '',
      offre: it && it.offre ? it.offre : null, numero: it && it.numero ? String(it.numero) : !it && !enLot ? String((pairSel ? pairSel.num : numeroBrouillon) || '') : '' /* (1er janv. 2027) formulaire incomplet : l'article choisi garde SON N°, jamais « Pas relié » */, lot: it && Array.isArray(it.lot) ? it.lot : null,
      // (24 déc.) le prix qui attend SON « Oui » bloque AUSSI le récapitulatif : avant, « Tout est prêt » s'affichait et « Publier »
      // ne faisait rien (le refus restait caché derrière la feuille).
      garde: gardePublier() || (aides.prixBloque ? { k: 'prix-attend', t: tr('epia.prix.attend') } : null), verif: verifRecap.cle === cleRecap ? verifRecap.v : undefined,
      faits: { marque: val(/^(marque|brand)$/i) || (pairSel && pairSel.marque) || '', modele: val(/^(mod[eè]le|model)$/i), taille: val(/pointure|taille|size/i) || (pairSel && pairSel.taille) || '' },
    });
  }, [recapOuvert, itemRecap && JSON.stringify(itemRecap), verifRecap, urls.join('|'), titre, prix, cond, cat, comptePub, choixLiv.etat, ventes, dejaSurEbay, envois, aides.prixBloque]);   // eslint-disable-line react-hooks/exhaustive-deps
  const revoirRecap = React.useMemo(() => {
    if (!(recap && itemRecap && itemRecap.item)) return [];
    // (comme l'ancienne confirmation) ce qu'eBay signale à la vérification à blanc, puis les remarques de VRM.
    const av = verifRecap.cle === cleRecap && verifRecap.v && Array.isArray(verifRecap.v.avertissements) ? verifRecap.v.avertissements : [];
    const doute = Object.keys(aspVerifier).filter((k) => asp[k] && asp[k] === aspVerifier[k]);
    return [...(doute.length ? [{ texte: tr('ebf.recap', { noms: doute.join(', ') }), geste: '', code: 'titre-a-verifier' }] : []), ...av.slice(0, 3).map((t) => ({ texte: tr('epubl.recap.ebaySignale', { texte: t }), geste: '', code: 'ebay' })), ...verifEbay(itemRecap.item).map((l) => ({ texte: l.texte, geste: l.geste, code: l.code }))];
  }, [recap]);   // eslint-disable-line react-hooks/exhaustive-deps
  const allerAuBloc = (bloc) => {
    setRecapOuvert(false);
    setTimeout(() => { try { const el = racine.current && racine.current.querySelector(`[data-ebay-bloc="${bloc}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, 280);
  };
  const publierDepuisRecap = async () => {
    if (!recap || !recap.pret) return;
    await publier({ dejaConfirme: true, verifie: true });
    setRecapOuvert(false);
  };
  // (23 déc., capture de Julien) Choisir l'article replie la liste au-dessus : le formulaire remonterait SOUS l'en-tête collant
  // (la carte de l'article à moitié cachée). On ramène son début en vue, sous l'en-tête (`scrollMarginTop`), une fois la liste repliée.
  const allerEnTeteFormulaire = () => { try { requestAnimationFrame(() => requestAnimationFrame(() => { const el = racine.current; if (!el || !el.scrollIntoView) return;
    const reduit = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); el.scrollIntoView({ block: 'start', behavior: reduit ? 'auto' : 'smooth' });
    // Ce qui se charge à la demande au-dessus (liste repliée, photos) peut encore bouger la page : on vérifie une fois posé.
    const recale = () => { try { const marge = parseFloat(getComputedStyle(el).scrollMarginTop) || 0; const ecart = el.getBoundingClientRect().top - marge; if (ecart >= -2) return;
      let sc = el.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      if (sc) sc.scrollTo({ top: sc.scrollTop + ecart, behavior: 'auto' }); else window.scrollBy(0, ecart); } catch (_) {} };
    setTimeout(recale, 800); setTimeout(recale, 1600); })); } catch (_) {} };
  const entreeVendre = (
    // (6 nov.) UNE entrée pour vendre sur eBay : elle remplace le gros bouton
    // « Vendre un article sur eBay » ET l'entrée « Publier une annonce Vinted sur
    // eBay » (qui menait au même formulaire, `DEMANDE_EBAY_PAIRE`). Le choix de
    // l'article se fait dedans (ses annonces Vinted numérotées).
    <div className="vrm-pa-entree vrm-eb-vendre" data-ebay-vendre="">
      <button type="button" data-poster="ebay" onClick={() => setOuvert(true)}>
        <span aria-hidden="true" className="vrm-ic-tuile"><Icon name="tag" size={17}/></span>
        <span>{tr('plateformes.vendreEbay')}<small>{tr('ebx.vrmPrepareAnnonceVerifies')}</small></span>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  );
  if (!ouvert) return entreeVendre;
  const formulaire = (
    <div ref={racine} className="ebf" data-publier-brouillon-id={brouillonId || ''} data-saisie-en-cours={ouvert && (pairId || titre.trim() || photos.trim() || desc.trim()) ? 'ebay' : undefined}>
      <div className="ebf-tete">
        <div className="ebf-tete-textes">
          <h2 className="ebf-tete-titre">{tr('plateformes.vendreEbay')}</h2>
          <p className="ebf-note">{brouillonId ? tr('ebx.brouillonEnregistreModifieEnregistre') : tr('ebf.sous')}</p>
        </div>
        <button type="button" className="ebf-fermer" onClick={() => setOuvert(false)} aria-label={tr('fd.fermer')}><Icon name="close" size={18}/></button>
      </div>

      {res && res.ok ? (
        <div className="ebf-bloc ebf-fait">
          <span className="ebf-fait-signe" aria-hidden="true"><Icon name="check" size={24}/></span>
          <h3 className="ebf-h">{tr('ebx.annoncePublieeEbay')}{res.compte ? <span data-publie-compte={res.compte}> · {res.compte}</span> : null}</h3>
          <p className="ebf-note">{tr('ebx.annonceEbayN', { id: res.itemId })}</p>   {/* (29 déc.) « N° » est le carton, jamais le n° d'eBay */}
          {/* (28 déc., v18-ebay2) les photos RELUES chez eBay ; il en manque ⇒ « Renvoyer les photos manquantes » (un toucher). */}
          {res.itemId && !res.programme ? <PhotosApresPublication itemId={res.itemId} voulues={res.photosVoulues || []} envoyees={res.photosEnvoyees} appel={appelEbay} corpsCompte={corpsCompteEbay(comptePub)} onRenvoi={setRenvoiPhotos} /> : null}
          {/* Le lien à la paire se DIT : c'est lui qui fera apparaître « vendue
              sur Vinted → retire-la d'eBay » le jour où elle part ailleurs. */}
          <div data-publie-sku={res.sku || ''} style={{ fontSize: 12, color: C.muted, marginBottom: 14, lineHeight: 1.5 }}>{res.sku
            ? <>{tr('rea.publie.relie', { sku: res.sku })} <Pourquoi titre={tr('rea.publie.relie', { sku: res.sku })}>{tr('ebx.relieeArticleReference')} {res.sku} {tr('ebx.vendVintedVrmProposera')}</Pourquoi></>
            : <>{tr('ebx.relieeArticleRelieDepuis')}</>}</div>
          {res.programme ? <div data-publie-programme={res.programme} style={{ fontSize: 13, color: C.text, marginBottom: 10, lineHeight: 1.5 }}>{tr('ebh.publie.programme', { quand: Number.isFinite(Date.parse(res.programme)) ? quandTr(Date.parse(res.programme)) : '—' })}</div> : null}
          {res.sponsorMsg && <div data-publie-sponsor="" style={{ fontSize: 13, color: C.text, marginBottom: 10, lineHeight: 1.5 }}>{res.sponsorMsg}</div>}
          {res.offreMsg && <div data-publie-offre={res.offreOk ? 'ok' : 'warn'} data-publie-offre-issue={res.offreIssue || ''} style={{ fontSize: 13, color: res.offreOk ? C.text : C.warn, marginBottom: 10, lineHeight: 1.5 }}>{res.offreMsg}</div>}
          {Array.isArray(res.avertissements) && res.avertissements.length > 0 && <div data-publie-avertissements={res.avertissements.length} style={{ fontSize: 12, color: C.warn, marginBottom: 12, lineHeight: 1.5 }}>{tr('ebx.ebaySignale', { v: res.avertissements.map((a) => `« ${a} »`).join(' · ') })}</div>}
          <a href={res.url} target="_blank" rel="noreferrer" className={'ebf-touche' + (renvoiPhotos && !res.programme ? '' : ' est-plein')}>{tr('ebx.voirAnnonceEbay')}</a>
          <button type="button" className="ebf-touche" onClick={reset}>{tr('grp.creer.termine')}</button>
        </div>
      ) : (<>
        <div className="ebf-corps">

          {/* (9 octobre) SUR QUEL COMPTE eBAY — seulement s'il y en a plusieurs. */}
          {plusieursPub && (
            <div className="ebf-bloc ebf-compte" data-ebay-publier-compte={comptePub} data-ebay-bloc="compte">
              <ChampEbay nom={tr('ebx.publierCompte')} pour="vrm-ebay-compte-pub">
                <MenuEbay id="vrm-ebay-compte-pub" valeur={comptePub} sansVide vide="" options={comptesPub.map((c) => [c.ref, nomCompteEbay(c)])} onChange={(v) => { setCompteChoisi(v); setCheck(null); }}/>
              </ChampEbay>
            </div>
          )}

          {/* APERÇU — comme la vignette d'annonce eBay : photo, titre, prix. Ne
              s'affiche que s'il y a de quoi montrer (pas de cadre vide). */}
          {/* (27 déc.) L'article choisi montre déjà tout cela dans « L'article à vendre » : son titre ne s'écrit plus trois fois. */}
          {(urls.length > 0 || titre.trim()) && !(pairSel && !lotChoix && !pickerOpen) && (
            <div className="ebf-bloc">
              <ApercuArticleEbay photo={urls[0]} titre={titre.trim() || tr('ebx.titreAnnonce')} prix={prix.trim() ? eur(Number(String(prix).replace(',', '.')) || 0) : '—'} detail={condLabel + (urls.length ? ' ' + tr('ebx.photo', { n: urls.length }) : '')}/>
            </div>
          )}

          {/* 1 — LA PAIRE : on CHOISIT une paire (comme sur eBay on choisit son
              objet), ses photos partent toutes seules — plus aucun lien à coller. */}
          <BlocEbay n="1" ancre="article" titre={lotChoix ? tr('ebld.lot.titre') : tr('ebx.articleVendre')} right={pairSel && !lotChoix ? <button type="button" className="ebf-touche" onClick={() => setPickerOpen(true)}>{tr('sp.det.changer')}</button> : null}>
            {lotChoix && !enLot ? (
              <ChoixLotEbay C={C} articles={listePaires} choisis={lotChoix} Photo={PhotoVinted} onBasculer={basculerLot} onPreparer={() => preparerLot()} onAnnuler={quitterLot}
                bloque={(p) => { const k = cleNum(p.num); const ou = ventes && ventes.vendus && typeof ventes.vendus.get === 'function' ? ventes.vendus.get(k) : null; if (ou) return tr('ebld.lot.venduSur', { ou }); const dj = dejaSurEbay && typeof dejaSurEbay.get === 'function' ? dejaSurEbay.get(k) : null; return dj ? tr('ebld.lot.dejaEbay') : null; }} />
            ) : enLot ? (
              <ResumeLotEbay C={C} articles={lotArts} onRetirer={retirerDuLot} onChanger={() => setLotPret(false)} />
            ) : (!pairSel || pickerOpen) ? (
              paires.length === 0 ? (
                <div className="ebf-note">{tr('ebx.aucunArticleIciOuvre')} <b>{tr('accueil.demo.dressing.ecran')}</b> {tr('ebx.foisOrdinateur')}</div>
              ) : (<>
                {paires.length >= 2 ? <div style={{ marginBottom: 10 }}><button type="button" className="ebf-touche" data-ebay-vendre-lot="" onClick={() => { setLotChoix(pairSel ? [String(pairSel.id)] : []); setLotPret(false); }}>{tr('ebld.lot.ouvrir')}</button></div> : null}
                <input value={pairQ} onChange={e => setPairQ(e.target.value)} placeholder={vendActuel() === 'sneakers' ? tr('ebx.chercherMarquePointure') : tr('ebx.chercherTitreMarqueTaille')} className="ebf-saisie" style={{ marginBottom: 6 }} />
                <div className="ebf-liste">
                  {listePaires.length === 0 && <div className="ebf-note" data-choix-paire-etat={ventesEnLecture ? 'lecture' : 'vide'} aria-busy={ventesEnLecture || undefined}>{tr(ventesEnLecture ? 'ebv19.lectureVentes' : 'deb2.placer.rien')}</div>}
                  {!ventesEnLecture && nVendusCaches > 0 ? <div className="ebf-note" data-vendus-caches={nVendusCaches}>{tr('ebv19.vendusCaches', { n: nVendusCaches })}</div> : null}
                  {nJumellesMasquees > 0 && <div data-jumelles-masquees={nJumellesMasquees} className="ebf-note">{nJumellesMasquees === 1 ? tr('ebx.articleDeuxProposeFois') : tr('ebx.articlesDeuxProposesFois', { nJumellesMasquees })}</div>}
                  {listePaires.slice(0, 120).map(p => { const kP = cleNum(p.num); const bloqueP = !!((ventes && ventes.vendus && typeof ventes.vendus.get === 'function' && ventes.vendus.get(kP)) || (dejaSurEbay && typeof dejaSurEbay.get === 'function' && dejaSurEbay.get(kP))); return (
                    <div key={p.id} className="ebf-article">
                    <button type="button" className="ebf-article-choix" data-choix-paire={p.num} onClick={() => { choisirPaire(p); allerEnTeteFormulaire(); }}>
                      <span className="ebf-photo">{p.cover ? <PhotoVinted src={p.cover} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name="image" size={20}/>}</span>
                      <span className="ebf-article-textes">
                        <span className="ebf-num">N°{'\u00a0'}{p.num}</span>
                        <span className="ebf-article-titre">{p.title || tr('ebx.titreEncoreCapte')}</span>
                        <span className="ebf-note">{p.taille ? tr(vendActuel() === 'sneakers' ? 'ebm.choix.pointure' : 'ebm.choix.taille', { t: p.taille }) + ' · ' : ''}{tr('ebm.choix.photos', { n: p.photos.length })}{(() => { const k = cleNum(p.num); const ou = ventes && ventes.vendus && typeof ventes.vendus.get === 'function' ? ventes.vendus.get(k) : null; const deja = dejaSurEbay && typeof dejaSurEbay.get === 'function' ? dejaSurEbay.get(k) : null;
                          const jm = jumelles.get(String(p.id));
                          return <>{ou ? <b data-paire-vendue={k} style={{ color: C.warn }}>{' '}{tr('ebx.dejaVendue', { ou })}</b> : deja ? <b data-paire-deja-ebay={deja.etat} style={{ color: C.warn }}> · {deja.etat === 'programmee' ? tr('ebx.dejaProgrammeeEbay') : tr('ebx.dejaVenteEbay')}{deja.via ? ' ' + tr('ebx.sousMemePhoto', { via: deja.via }) : ''}</b> : null}{jm ? <span data-paire-jumelle={jm.autres.map(cleNum).join(',')}>{' '}{tr('ebx.memeArticleMemePhoto', { v: jm.autres.join(', N°') })}</span> : null}</>; })()}</span>
                      </span>
                    </button>
                    {!bloqueP && <button type="button" data-publier-un-clic={p.num} onClick={() => publierEnUnClic(p)} disabled={!!autoPub || busy} title={tr('td.categorieCriteresDescriptionVinted')} className="ebf-touche">{autoPub && autoPub.id === p.id ? (autoPub.etape === 'verif' ? tr('eba.verif') : tr('rg3.prep.bouton')) : tr('crm.avis.confirmer.ok')}</button>}
                    </div>
                  ); })}
                </div>
              </>)
            ) : (<>
              {/* L'article choisi : sa photo, son N°, le titre ENTIER qui partira, son prix. Ses photos sont dans le bloc « Photos ». */}
              <ApercuArticleEbay photo={urls[0]} numero={pairSel.num} titre={titre.trim() || pairSel.title} prix={prix.trim() ? eur(Number(String(prix).replace(',', '.')) || 0) : '—'} detail={condLabel + (urls.length ? ' ' + tr('ebx.photo', { n: urls.length }) : '')}/>
              {/* ⚠️ HONNÊTE sur le nombre : si Vinted a plus de photos que ce qu'on a capté, on le DIT. */}
              {nVinted === 0 && <p className="ebf-note">{photosEtat === 'cherche' ? tr('lbcPhotos.enCours') : tr('photosFond.aucuneOuAjoute')}</p>}
              {photosEtat === 'cherche' && nVinted > 0 ? (
                <p className="ebf-note" data-ebay-photos="cherche">{tr('ebx.recupereAutresPhotosVinted')}</p>
              ) : photosEtat && photosEtat.raison ? (
                <p className="ebf-note est-fort" data-ebay-photos="echec">{photosPartielles ? tr('ebm.photos.partielles', photosPartielles) + ' · ' : ''}{tr('ebx.photosRecupereesOuvreAnnonce', { raison: photosEtat.raison })}</p>
              ) : photosPartielles ? (
                <p className="ebf-note est-fort" data-ebay-photos="partielles">{tr('ebm.photos.partielles', photosPartielles)} · {gestePhotosVinted(pairSel.uid)}</p>
              ) : (
                <p className="ebf-note vrm-aide">{tr('ebx.photosVintedSontReprises')}</p>
              )}
              {photosPartielles && nVinted > 0 ? <button type="button" className="ebf-touche" data-ebay-photos-partielles-ok={nVinted} onClick={() => setPhotosPartiellesOk(true)}>{tr('ebm.photos.publierAvec', { n: nVinted })}</button> : null}
            </>)}
          </BlocEbay>

          {/* 1 bis — LES PHOTOS (5 nov.) : celles de l'annonce Vinted et celles
              qu'il prend ou choisit ici ; l'ordre est le sien (la 1ʳᵉ est la
              couverture), chacune se retire. */}
          <BlocEbay n="1b" ancre="photos" titre={tr('rt.ac.f.photos')} right={<span className="ebf-compte-n" data-ebay-photos-n={urls.length}>{!enLot && bilanPhotos && bilanPhotos.total > 0 ? tr('ebq.photos.bloc', { n: String(bilanPhotos.n), total: String(bilanPhotos.total) }) : `${urls.length}/${PHOTOS_EBAY_MAX}`}</span>}>
            {/* (28 déc., revue) UN compte (celui de Vinted, dans le titre du bloc), UNE rangée de vignettes (celle qu'il modifie,
                numérotée) : le bilan ne dit que le manque et ses deux gestes. */}
            {!enLot && urls.length ? <BilanPhotosEbay compact plafond={PHOTOS_EBAY_MAX} bilan={bilanPhotos} relireEnCours={photosEtat === 'cherche'} onRelire={pairSel && pairSel.uid ? () => chercherPhotosVinted(pairSel) : null}
              onChoisir={photosPartielles && nVinted > 0 ? null : () => setPhotosPartiellesOk(true)} /> : null}
            <PhotosEbayEditeur urls={urls} envois={envois} places={placesPhotos(urls, envois.length)} message={photosMsg}
              onUrls={(l) => { const k = (x) => x.filter((u) => !estPhotoAjoutee(u)).length; const d0 = k(urls) - k(l); if (d0 > 0) setRetireesMain((n) => n + d0); setUrls(l); }} onAjouter={ajouterPhotos} onReessayer={reessayerPhoto} onRetirerEnvoi={retirerEnvoi} numero={!enLot && pairSel && pairSel.num ? String(pairSel.num) : null} />
          </BlocEbay>

          {/* (9 déc.) BOÎTE, ACCESSOIRES ET DÉFAUTS : par article (son N°), écrits sur SES gestes. */}
          {(enLot || (pairSel && !lotChoix)) ? (
            <BlocEbay n="1c" titre={tr('ebld.bloc.titre')}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 18, minWidth: 0 }}>
                {(enLot ? lotArts : [pairSel]).map((a) => (
                  <DetailsArticleEbay key={a.id} C={C} Photo={PhotoVinted} titre={enLot} article={enLot ? a : { ...a, photos: urls }} details={detailsDe(details, a.num)} onChange={(d) => poserDetails(a.num, d)} />
                ))}
              </div>
            </BlocEbay>
          ) : null}

          {/* (23 déc., ebay-publier-ia) L'IA remplit l'annonce — visible, éteinte hors offre */}
          <AidesIaEbay {...aides.props}/>
          {aides.feuilles}

          {/* 2 — TITRE & CATÉGORIE */}
          <BlocEbay n="2" ancre="titre" titre={tr('td.t.titreCategorie')} right={<span className="ebf-compte-n">{titre.length}/80</span>}>
            <TitreEbay valeur={titre} libelle={tr('ebx.titreAnnonce')} exemple={tr('ebp.exemple', { t: vendActuel() === 'sneakers' ? 'Nike Air Max 1, taille 44' : exemplesActuels().annonce.titre })} onChange={(v) => { aides.toucher('titre'); setTitre(v); setCat(null); setCheck(null); }}/>
            {/* Bouton IA retiré le 30 septembre (rédaction IA abandonnée) ; son code supprimé le 28 nov. (ia-sans-cle). */}
            <div className="ebf-cat">
              {!cat ? (
                <button type="button" className="ebf-touche est-large" onClick={() => analyser()} disabled={analyse || !titre.trim()}>{analyse ? tr('eba.cat.lecture') : tr('ebx.trouverCategorieEbay')}</button>
              ) : (<>
                <p className="ebf-cat-choisie"><Icon name="check" size={15} /><span>{tr('ebx.categorieEbay')} <b>{cat.categoryName}</b> <span className="ebf-gris">({cat.categoryId})</span>{cat.aVerifier ? <> · <b data-ebay-categorie-verifier="">{tr('cve.aVerifier')}</b></> : null}</span></p>
                {cat.aVerifier ? <button type="button" className="ebf-lien" data-ebay-categorie-confirmer="" onClick={() => { if (pairSel) retenirCategorieEbay({ load, save, isCloudReady }, pairSel.catalogId, { id: cat.categoryId, nom: cat.categoryName, chemin: cat.chemin || '' }); setCat((c) => (c ? { ...c, aVerifier: false } : c)); }}>{tr('cve.confirmer')}</button> : null}
                {/* Les autres catégories proposées par eBay — si la 1ʳᵉ n'est pas
                    la bonne, on en choisit une autre (ses caractéristiques se
                    rechargent). Comme sur eBay ; rien n'est deviné. */}
                {Array.isArray(cat.cats) && cat.cats.filter(c => c.categoryId !== cat.categoryId).length > 0 && (
                  <div>
                    <p className="ebf-note vrm-aide">{tr('ebx.bonneAutresCategoriesProposees')}</p>
                    <div className="ebf-puces">
                      {cat.cats.filter(c => c.categoryId !== cat.categoryId).map(c => (
                        <button key={c.categoryId} type="button" className="ebf-puce" onClick={() => { aides.toucher('categorie'); analyser(c.categoryId, c.categoryName); }} disabled={analyse}>{c.categoryName}</button>
                      ))}
                    </div>
                  </div>
                )}
                <button type="button" className="ebf-lien" data-ebay-chercher-categorie="" onClick={() => setQuestionsPub([{ type: 'categorie', choix: (cat.cats || []).map((c) => ({ id: c.categoryId, nom: c.categoryName })), pasSu: false }])}>{tr('ebay.q.categorie.autre')}</button>
              </>)}
            </div>
          </BlocEbay>

          {cat && (<>
            {/* 3 — CARACTÉRISTIQUES : la MÊME interface qu'eBay. Chaque champ et ses
                valeurs viennent d'eBay (get_item_aspects_for_category) — listes
                déroulantes quand eBay en fournit, comme sur son site. Les
                obligatoires d'abord ; les facultatives sous un dépliant. */}
            <BlocEbay n="3" ancre="aspects" titre={tr('eba.ap.caracteristiques')} right={(() => { const reste = (cat.required || []).filter(n => !String(asp[n] || '').trim()).length; return <span className={'ebf-compte-n' + (reste ? ' est-reste' : '')}>{reste ? tr('ebx.requis', { reste }) : tr('ebx.complet')}</span>; })()}>
              <AspectsAvantEnvoi controle={controleAspects(cat.attributs || [], asp)} />
              {(() => { const g = groupesAspects(cat.attributs); const pb = new Map(validerAspects(cat.attributs || [], asp).filter((x) => x.cle !== 'manque').map((x) => [x.nom, x]));
                const probleme = (a) => { const x = pb.get(a.nom); if (!x) return null; const f = phraseAspect(x); return <div className="ebf-probleme" data-ebay-aspect-probleme={x.cle}>{tr(f.cle, f.vars)}</div>; };
                const verifier = (a) => !!asp[a.nom] && aspVerifier[a.nom] === asp[a.nom];
                return (<>
                  <p className="ebf-note">{tr('ebx.cesChampsViennentEbay', { categoryName: cat.categoryName })}</p>
                  <h4 className="ebf-sh">{tr('ebf.obligatoires')}</h4>
                  <div className="ebf-champs">
                    <ChampEbay nom={tr('rt.ac.f.etat')} pour="ebf-etat-ebay">
                      <MenuEbay id="ebf-etat-ebay" valeur={cond} requis sansVide={!!cond} vide={tr('ebf.choisir')} attrs={{ 'data-ebay-etat-choisi': cond || 'vide' }}
                        options={cat.conditions && cat.conditions.length ? cat.conditions.map((c) => [c.id, c.label]) : EBAY_CONDITIONS.map(([v, k]) => [v, tr(k)])} onChange={(v) => { aides.toucher('etat'); setCond(v); setCheck(null); }}/>
                    </ChampEbay>
                    {g.requis.map((a) => <ChampEbay key={a.nom} nom={a.nom} verifier={verifier(a)} sous={probleme(a)} data-ebay-aspect="requis">{champAttr(a)}</ChampEbay>)}
                  </div>
                  {g.recommandes.length ? <h4 className="ebf-sh">{tr('ebf.conseillees')}</h4> : null}
                  {g.recommandes.length ? <div className="ebf-champs" data-ebay-aspects-conseilles={g.recommandes.length}>
                    {g.recommandes.map((a) => <ChampEbay key={a.nom} nom={a.nom} conseille verifier={verifier(a)} sous={probleme(a)} data-ebay-aspect="conseille">{champAttr(a)}</ChampEbay>)}
                  </div> : null}
                </>); })()}
              {(() => {
                const opt = groupesAspects(cat.attributs).autres;
                if (!opt.length) return null;
                return (<>
                  <button type="button" className="ebf-lien" aria-expanded={plusAttr} onClick={() => setPlusAttr(v => !v)}>{plusAttr ? tr('ebx.moinsCaracteristiques') : tr('ebx.plusCaracteristiques', { length: opt.length })}</button>
                  {plusAttr && (
                    <div className="ebf-champs">
                      {opt.map((a) => <ChampEbay key={a.nom} nom={a.nom} verifier={!!asp[a.nom] && aspVerifier[a.nom] === asp[a.nom]}>{champAttr(a)}</ChampEbay>)}
                    </div>
                  )}
                </>);
              })()}
            </BlocEbay>

            {/* 4 — PRIX & LIVRAISON : on CHOISIT le mode de livraison (comme sur
                eBay), pas juste un montant. Le jeton part à eBay ; « Vérifier »
                confirme qu'il est accepté avant toute publication. */}
            <BlocEbay n="4" ancre="prix" titre={tr('epubl.prix.titre')}>
              {/* (22 déc.) La question de la PREMIÈRE publication : SON choix de prix, demandé une fois (réglable ensuite dans eBay › Automatismes). */}
              {pairSel && !enLot && !choixPrix.pose ? <ChoixPrixEbay compte={comptePub} load={load} save={save} premiere onChoisi={appliquerChoix}/> : null}
              <div className="ebf-champs">
                <ChampEbay nom={tr('ebx.prix', { v: symboleEbayDeRef(comptePub) })} pour="ebf-prix" labelAttrs={{ 'data-ebay-prix-devise': symboleEbayDeRef(comptePub) }} sous={(enLot || (baseMajoree && baseMajoree.r)) ? <>
                    {enLot ? <PlancherLotEbay C={C} articles={lotArts} prixC={(() => { const n = montantSaisi(prix); return n > 0 ? Math.round(n * 100) : null; })()} /> : null}
                    {!enLot && baseMajoree && baseMajoree.r ? <LignePrixChoix C={C} r={baseMajoree.r} prix={prix} onUtiliser={(c) => { setPrix(String(c / 100).replace('.', ',')); setCheck(null); setOffreBasOk(false); }}/> : null}
                  </> : null}>
                  <input id="ebf-prix" className="est-prix" data-ebf-valeur="" value={prix} onChange={e => { aides.toucher('prix'); /* (1er janv. 2027) un prix TAPÉ est le sien : aucune question (src/ebay/publierIa/prix.js) */ setPrix(e.target.value); setCheck(null); setOffreBasOk(false); }} inputMode="decimal" placeholder={tr('td.ex74')} />
                </ChampEbay>
                <ChampEbay nom={tr('ebx.quantite')} pour="ebf-quantite"><input id="ebf-quantite" data-ebf-valeur="" value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" /></ChampEbay>
              </div>
              {/* (9 octobre) LA RÈGLE D'OFFRE, facultative : c'est eBay qui
                  acceptera, au montant fixé ici. Validée contre le prix tapé. */}
              <h4 className="ebf-sh">{tr('ebf.offres')}</h4>
              <div className="ebf-champs" data-ebay-bloc="offre">
                <ChampEbay nom={tr('ebx.accepterOffresFacultatif')} pour="ebf-offre-oui"><input id="ebf-offre-oui" data-ebf-valeur="" value={offreA} onChange={e => { setOffreA(e.target.value); setCheck(null); setOffreBasOk(false); }} inputMode="decimal" placeholder={tr('td.montant')} data-publier-offre-accepte="1" /></ChampEbay>
                <ChampEbay nom={tr('ebx.refuserOffresSousFacultatif')} pour="ebf-offre-non"><input id="ebf-offre-non" data-ebf-valeur="" value={offreR} onChange={e => { setOffreR(e.target.value); setCheck(null); }} inputMode="decimal" placeholder={tr('td.montant')} data-publier-offre-refuse="1" /></ChampEbay>
              </div>
              {offreA.trim() && vOffre && vOffre.ok && <p className="ebf-note">{tr('ebx.ebayAccepteraSeulToute')}</p>}
              {vOffre && !vOffre.ok && <p className="ebf-note est-fort" data-publier-offre-erreur="1">{vOffre.err}</p>}
              {offreTropBas && (
                <label className="ebf-case" data-publier-offre-sous-moitie="1">
                  <input type="checkbox" checked={offreBasOk} onChange={(e) => { setOffreBasOk(e.target.checked); setCheck(null); }} />
                  <span>{tr('ebx.fixeVolontairementPrix', { eurEbay: eurEbay(vOffre.accepte), v: Math.round(vOffre.accepte / prixOffre * 100) })}</span>
                </label>
              )}
              {/* (11 déc., lot ebay-publier) La livraison a SON bloc, juste dessous (« Livraison ») : le mode, SA règle, ce que
                  l'acheteur verra. ⚠️ Gérée par eBay (mesuré le 27 sept.) : aucun <ShippingDetails> envoyé par VRM. */}
              {/* (11 nov., ebay-complet) TOUS LES RÉGLAGES qu'eBay propose : format,
                  enchères, offres, délai, lieu, retours, politiques, TVA (pro),
                  programmation, sponsorisée, options payantes, annonce privée. */}
              <div data-ebay-reglages-ligne="">
                <button type="button" className="ebf-ligne" data-ebay-tous-reglages="" aria-haspopup="dialog" onClick={ouvrirReglages}>
                  <span className="ebf-ligne-textes"><b>{tr('ebay.param.titre')}</b>
                    <span className="ebf-note" data-ebay-reglages-resume={resumeReglagesEbay(reglagesPub, { type: typeComptePub }).length}>{resumeReglagesEbay(reglagesPub, { type: typeComptePub }).map((x) => tr(x.cle, x.vars)).join(' · ') || tr('ebay.param.commeAvant')}</span></span>
                  <span className="ebf-ligne-fin">{tr('ebay.param.regler')}<Natif.Glyphe nom="chevron" taille={14}/></span>
                </button>
              </div>
            </BlocEbay>

            {/* 4 bis — LA LIVRAISON (11 déc., lot ebay-publier) : le mode, SA règle lue chez eBay, « L'acheteur choisit : … ». */}
            <BlocEbay n="4b" ancre="livraison" titre={tr('epubl.liv.titre')}>
              <ChoixLivraisonEbay choix={choixLiv} politiques={politiquesLues} parDefaut={livParDefaut}
                colisTexte={(() => { const L = livraisonPublication({ ebayGere: true, colis: (parametresServeur(reglagesPub, { type: typeComptePub }) || {}).colis || null }); return L.cle === 'ebpub.liv.geree' ? tr('epubl.liv.colis', L.vars) : ''; })()}
                onMode={(m) => { setLivA(m === livCompte.mode ? null : { mode: m, politique: m === 'politique' ? livCompte.politique : '' }); setCheck(null); }}
                onPolitique={(id) => { setLivA({ mode: 'politique', politique: id }); setCheck(null); }}
                onGarder={garderLivraison} onRelire={relirePolitiques}
                // §2.8 (son compte en livraison gérée) : la phrase reste À L'ÉCRAN ; le détail d'avant, sous « Pourquoi ? ».
                noteGeree={<div className="vrm-aide" data-ebay-liv-jamais="">{tr('ebx.paiesJamaisPort')}</div>}
                pourquoiGeree={<Pourquoi>{tr('ebx.transporteurMondialRelayChronopost')} {tr('epubl.liv.pourquoi')}</Pourquoi>}/>
            </BlocEbay>

            {/* 5 — DESCRIPTION */}
            <BlocEbay n="5" titre={tr('rt.ac.f.description')}>
              <ChipsModeles site="ebay" valeur={desc} surChange={setDesc} champ={refDescEb} vars={{ titre, prix: Number(String(prix).replace(',', '.')), numero: (pairSel && pairSel.num) || numeroBrouillon, taille: pairSel && pairSel.tailleVinted, marque: (pairSel && pairSel.marque) || (asp && (asp.Marque || asp.Brand)) }}/>
              <textarea ref={refDescEb} value={desc} onChange={e => { aides.toucher('description'); setDesc(e.target.value); }} rows={4} placeholder={tr('td.etatParticularitesAuthenticiteTitre')} aria-label={tr('rt.ac.f.description')} className="ebf-saisie" />
            </BlocEbay>

            {/* (23 déc., ebay-innov chantiers 9-10) LA QUALITÉ DE L'ANNONCE : note sur 100, ce qui manque nommé, correction en un
                toucher (titre fait pour la recherche, caractéristiques depuis la fiche). Ouverte dès 19,99 € ; en dessous, éteinte. */}
            <QualiteFormulaire titre={titre} attributs={cat.attributs} valeurs={asp} photos={urls.length} description={desc}
              fiche={{ marque: (pairSel && pairSel.marque) || '', taille: (pairSel && pairSel.taille) || '', couleur: (pairSel && pairSel.couleur) || '' }}
              etat={(cat.conditions && (cat.conditions.find((c) => c.id === cond) || {}).label) || ''} horsOffre={iaHorsOffre()}
              surTitre={(t) => { setTitre(t.slice(0, 80)); setCheck(null); }}
              surAspects={() => { const r = aspectsDepuisFiche(cat.attributs, { marque: (pairSel && pairSel.marque) || '', taille: (pairSel && pairSel.tailleVinted) || '', couleur: (pairSel && pairSel.couleur) || '', genre: (pairSel && pairSel.genre) || '' });
                setAsp((v) => { const n = { ...v }; for (const [k, x] of Object.entries(r.aspects)) if (!String(n[k] || '').trim()) n[k] = x; return n; }); setCheck(null); allerAuBloc('aspects'); }}
              surAller={(b) => { if (b === 'description') { try { refDescEb.current && refDescEb.current.focus(); } catch (_) {} } else allerAuBloc(b); }}/>

            {/* Vérif à blanc : eBay contrôle tout et donne les frais, sans rien créer. */}
            {/* Les frais LUS PAR NOM (5 octobre) : le total est `ListingFee`,
                jamais la somme de tous les frais (elle doublait). Absent ⇒ « — ». */}
            {check && check.ok && <div className="ebf-bloc ebf-dit" data-publier-frais={check.fees == null ? 'pas-su' : String(check.fees)}>✓ <b>{tr('ebx.ebayAccepteraitCetteAnnonce')}</b> {tr('ebx.fraisAnnoncesEbay')} {lignesFraisEbay(check.frais, false).map((l) => `${l.nom} ${l.montant == null ? '—' : eurEbay(l.montant)}`).join(' · ')} · <b>{tr('ebx.total')} {check.fees == null ? tr('ebx.ebayAnnonce') : eurEbay(check.fees)}</b>{tr('ebx.peuxPublier')}</div>}
            {check && check.ok && Array.isArray(check.avertissements) && check.avertissements.length > 0 && <div className="ebf-bloc ebf-dit" data-publier-avertissements={check.avertissements.length}>{tr('ebx.ebaySignale', { v: check.avertissements.map((a) => `« ${a} »`).join(' · ') })}</div>}
            {check && check.err && (check.ebay
              ? <div className="ebf-bloc ebf-dit est-refus" data-ebay-erreur={check.ebay.cle}><b>{check.ebay.phrase}</b><br/>{check.ebay.geste}{check.ebay.brut ? <Pourquoi>{tr('ebay.err.ebayDit', { message: check.ebay.brut })}</Pourquoi> : null}</div>
              : <div className="ebf-bloc ebf-dit est-refus">{tr('ebx.ebaySignale2')} {check.err}<br /><span className="ebf-gris">{tr('ebx.etePublieCorrigeReverifie')}</span></div>)}

            {/* (9 déc., ebay-accompagnement) AVANT de publier ou de modifier un brouillon : l'annonce comme l'acheteur la verra, faite
                de l'item EXACT que « Publier » enverrait (`buildItem`), jamais du formulaire. Rien ne part d'ici. */}
            <Natif.Feuille ouverte={!!apercuAch} onFermer={() => setApercuAch(null)} titre={tr('ebay.apercu.titre')} detente="pleine">
              {apercuAch && apercuAch.err ? <p data-ebay-apercu-err="" style={{ margin: 0, fontSize: 15, lineHeight: 1.45 }}>{apercuAch.err}</p>
                : apercuAch ? <ApercuAcheteur modele={apercuDe(apercuAch.item, { etats: cat && cat.conditions, categorie: cat && cat.categoryName })}/> : null}
            </Natif.Feuille>
            {/* (11 déc., ebay-publier) UN bouton plein (le jeton d'encre) : « Publier sur eBay », qui ouvre le récapitulatif ;
                éteint, sa raison dessous. « Vérifier sans publier » : un lien, plus discret. */}
            <div className="ebf-bloc ebf-fin" data-ebay-bloc="verif">
              <BoutonNatif variante="plein" large chargement={busy} indisponible={busy || verif || !!garde}
                raison={garde ? '' : (verif ? tr('epubl.recap.raisonVerif') : '')}
                onClick={() => { setRes(null); setRecapOuvert(true); }} attrs={{ 'data-publier-ebay': '1' }}>{busy ? tr('epubl.recap.publication') : tr('epubl.recap.ouvrir')}</BoutonNatif>
              {garde && <p className="ebf-note est-centre" data-publier-garde={garde.k}>{garde.t}</p>}
            </div>
            <div className="ebf-bloc ebf-fin-suite">
              <div className="ebf-fin-deux">
                <BoutonNatif variante="texte" indisponible={verif || busy} onClick={verifier} attrs={{ 'data-ebay-verifier': '' }}>{verif ? tr('ebl.verif.encours') : tr('ebl.verif.sans')}</BoutonNatif>
                <BoutonNatif variante="texte" onClick={() => { const b = buildItem(); setApercuAch(b.err ? { err: b.err } : { item: b.item }); }} attrs={{ 'data-ebay-apercu-acheteur': '' }}>{tr('ebay.apercu.ouvrir')}</BoutonNatif>
              </div>
            </div>
          </>)}
          {/* ENREGISTRER EN BROUILLON (5 octobre) : rien ne part chez eBay. Il
              le retrouve dans « Brouillons », pour le reprendre ou le
              programmer plus tard. Possible dès qu'il y a un titre. */}
          {titre.trim() && (
            <div className="ebf-brouillon"><button type="button" className="ebf-touche est-large" data-publier-brouillon={brouillonId || 'nouveau'} onClick={enregistrerBrouillon} disabled={enregistre || busy}>
              {enregistre ? tr('ebl.br.encours') : (brouillonId ? tr('ebl.br.maj') : tr('ebl.br.enregistrer'))}
            </button></div>
          )}
          {brouillonMsg && <div data-brouillon-msg="1" data-brouillon-raison={brouillonCode || undefined} className="ebf-note est-fort est-centre ebf-brouillon-dit">{brouillonMsg}</div>}
        </div>
      </>)}
      {res && res.err && (res.ebay
        ? <div className="ebf-dit ebf-res" data-ebay-erreur={res.ebay.cle}><b>{res.ebay.phrase}</b> {res.ebay.geste}{res.ebay.brut ? <Pourquoi>{tr('ebay.err.ebayDit', { message: res.ebay.brut })}</Pourquoi> : null}</div>
        : <div className="ebf-dit ebf-res" data-ebay-res-err="">{res.err}</div>)}
      {feuilleReglages && <FeuilleParametresEbay Feuille={SheetShell} C={C} mode="annonce" valeurs={reglagesPub} onChange={(v) => { setReglagesA(v); setCheck(null); }} onClose={() => setFeuilleReglages(false)} compte={compteParamsPub} typeCompte={typeComptePub} devise={symboleEbayDeRef(comptePub)}
        onProgrammer={titre.trim() ? async () => { setFeuilleReglages(false); await enregistrerBrouillon(); setBrouillonMsg(tr('ebay.param.programmation.fait')); } : null}/>}
      <RecapPublierEbay ouverte={recapOuvert} onFermer={() => setRecapOuvert(false)} recap={recap} devise={marcheEbayDeRef(comptePub).devise || 'EUR'}
        horsEbay={recapOuvert ? signauxHorsEbay(desc) : null} onNettoyer={() => { setDesc((d) => nettoyerPourEbay(d)); setCheck(null); }} livraison={choixLiv} revoir={revoirRecap} reglages={recapOuvert ? lignesReglagesConfirmation().filter(Boolean) : []} photo={urls[0] || ''} titre={titre}
        colisTexte={(() => { const b = itemRecap && itemRecap.item; if (!b || b.livraison === 'politique') return ''; const L = livraisonPublication({ ebayGere: b.ebayGere !== false, colis: (b.parametres && b.parametres.colis) || null }); return tr(L.cle, L.vars); })()}
        occupe={busy} onAller={allerAuBloc} onPublier={publierDepuisRecap} onReessayer={() => { if (itemRecap && itemRecap.item) verifierRecap(itemRecap.item, cleRecap); }}/>
      {questionsPub && <QuestionsEbay questions={questionsPub} Feuille={SheetShell} C={C} titre={titre} onClose={fermerQuestions} onRepondre={repondreQuestion} onChercherCategorie={chercherCategorie}/>}
      {guidePremiere && <FenetreGuideeEbay id="premiere" Feuille={SheetShell} C={C} onClose={() => guidePremiere(false)} action={<Bouton variante="primaire" data-ebay-guide-continuer="" onClick={() => guidePremiere(true)}>{tr('ebay.guide.continuer')}</Bouton>}/>}
    </div>
  );
  if (ordiPub) return formulaire;
  // (27 déc., capture iPhone de Julien : « il s'ouvre DANS la liste, encadré, tout en bas, et reste ouvert ») Au téléphone, une vraie page :
  // « ‹ », glisser du bord ou retour ⇒ SES annonces, l'entrée restée à sa place dessous. Le même formulaire, les mêmes gestes.
  return <>{entreeVendre}<Natif.PagePoussee ouverte titre={tr('plateformes.vendreEbay')} onRetour={() => setOuvert(false)} attrs={{ 'data-ebay-vendre-page': '' }}>{formulaire}</Natif.PagePoussee></>;
}
// ⟦← App.jsx #21⟧
// (17 oct.) UNE PAIRE, UNE PROPOSITION — Julien : « une paire est deux fois
// proposée, la 80 et la 81 … et ça me propose de la publier sur eBay, je l'ai
// donc publiée deux fois ». La liste se dédoublonnait par NUMÉRO : deux fiches
// (deux annonces Vinted : une republication, ou un numéro posé deux fois) se
// présentaient comme deux paires. L'IDENTITÉ est la PHOTO EXACTE (§5 : même
// fichier = certain, mesuré 0 collision sur 261 annonces — le dossier seul en
// donne 17, il ne compte pas ici). Jamais le titre. Rend id → { gardeId,
// gardeNum, autres:[N°] } pour les paires qui partagent une photo ; la paire
// retenue est celle déjà sur eBay, sinon l'annonce la plus récente.
// ── « DÉJÀ SUR eBAY » : N° → { etat, debut, via } (6 octobre ; 29 oct. sortie
// d'`EbayAnnonces` pour que l'agent eBay lise LA MÊME carte, §11). Les annonces
// en ligne (`pris`, `prisEbay`), celles qu'eBay dit parties d'une programmation,
// les programmées, et la jumelle par photo exacte d'une paire déjà sur eBay.
// (28 déc., v18-ebay2) le N° d'une annonce eBay par IDENTITÉ (son lien posé, son SKU VRM-…) — `numEbayLu`, jamais le titre.
const numDeAnnonceEbay = (x) => numEbayLu(x && x.sku, x && x.itemId, null, x && x.depuis);
function prisEbay(items) { const m = new Map(); for (const a of (Array.isArray(items) ? items : [])) { const k = numEbayLu(a && a.sku, a && a.itemId, null, a && a.depuis, true); if (k && !m.has(k)) m.set(k, String(a.itemId)); } return m; }
function carteDejaSurEbay({ pris, programmees, listeProgrammees, paires }) {
  const m = new Map();
  for (const k of pris.keys()) m.set(k, { etat: 'en-vente' });
  for (const x of ((programmees && typeof programmees === 'object' && Array.isArray(programmees.enLigne)) ? programmees.enLigne : [])) { const k = numEbayLu(x && x.sku, x && x.itemId, null, x && x.depuis, true); if (k && !m.has(k)) m.set(k, { etat: 'en-vente' }); }
  for (const p of listeProgrammees) { const k = numEbayLu(p && p.sku, p && p.itemId, null, p && p.depuis, true); if (k && !m.has(k)) m.set(k, { etat: 'programmee', debut: p.debut || null }); }
  // (17 oct.) LA MÊME PAIRE SOUS UN AUTRE N° (photo exacte, `jumellesParPhoto`) :
  // si l'une est déjà sur eBay, l'autre l'est aussi — « une paire, une
  // annonce » vaut pour la paire, pas pour le numéro (la 80 publiée, la 81
  // repartait). Toutes les gardes (Publier, planificateur, sélecteur) lisent
  // cette carte : une seule règle (§11).
  const base = new Map(m);
  const jum = jumellesParPhoto(paires, (k) => base.has(k));
  for (const x of (Array.isArray(paires) ? paires : [])) {
    const j = jum.get(String(x.id)); const k = cleNum(x.num);
    if (!j || !k || m.has(k)) continue;
    const autre = j.autres.find((n) => base.has(cleNum(n)));
    if (autre) m.set(k, { ...base.get(cleNum(autre)), via: cleNum(autre) });
  }
  return m;
}
// ⟦← App.jsx #22⟧

// Les raisons d'échec de la connexion eBay, dites en clair (la route renvoie
// un code ; un code inconnu est montré tel quel plutôt que caché).
// (11 nov.) Les raisons d'un retour de connexion raté sont traduites par `raisonConnexion` (src/ebay/parametres.js).
function EbayConnexion({ onAnnonces, vue = '*', comptesEbay, vintedRelie = false }) {
  const C = EBAY_SKIN;   // tout l'espace eBay est au look de l'appli eBay (Julien : « je veux exactement le même visuel que dans eBay »)
  const [st, setSt] = React.useState(null);          // {ready, canConsent} | null = en cours
  const [connected, setConnected] = React.useState(undefined); // true/false/null(pas su)/undefined(en cours)
  // (9 octobre) Ses comptes eBay, tels que la route les dit (pseudo, relié) —
  // jamais un jeton. `undefined` en cours · `null` pas su · tableau.
  const [comptesStatut, setComptesStatut] = React.useState(undefined);
  const [busy, setBusy] = React.useState(false);
  const [retour, setRetour] = React.useState('');
  const [retourCx, setRetourCx] = React.useState(null);   // { statut, raison, compte, nouveau } lus au retour d'eBay
  // (11 nov.) Les réglages de publication PAR DÉFAUT (Paramètres → Comptes et sites → eBay) :
  // chaque nouvelle annonce les reprend (synchronisés, `vrm_ebay_publication_defaut`).
  const [feuilleDefauts, setFeuilleDefauts] = React.useState(false);
  const [defautsEbay, setDefautsEbay] = React.useState(() => defautsDepuis(load(CLE_DEFAUTS_EBAY, null)));
  const [compteParams, setCompteParams] = React.useState(undefined);
  const ouvrirDefauts = async () => {
    setDefautsEbay(defautsDepuis(load(CLE_DEFAUTS_EBAY, null))); setFeuilleDefauts(true); setCompteParams(undefined);
    const { j } = await appelEbay({ action: 'parametres', avecCompte: true });
    setCompteParams(j && j.ok ? (j.compte || null) : null);
  };
  const changerDefauts = (v) => { const d = defautsDepuis(v); setDefautsEbay({ ...d, tauxSponsor: v.tauxSponsor, tva: v.tva }); save(CLE_DEFAUTS_EBAY, { ...d, tauxSponsor: v.tauxSponsor, tva: v.tva }); };
  // (1er nov.) La configuration eBay Developer / Vercel ne parle qu'au
  // propriétaire de l'installation ; un autre vendeur lit « pas encore activé ».
  const proprio = useEstProprietaire();
  const [deconnexion, setDeconnexion] = React.useState({});   // ref → '…' | message
  // (9 déc., ebay-connexion-belle) L'accompagnement (synchronisé, `vrm_ebay_depart`) et le compte par défaut (le réglage de la
  // publication, `vrm_ebay_compte_pub`) : rangés sur SON toucher seulement.
  React.useEffect(() => { morceauConnexionEbay().catch(() => {}); }, []);   // le morceau de la connexion, dès l'ouverture de l'écran
  const [depart, setDepart] = React.useState(() => departDepuis(load(CLE_DEPART, null)));
  const [guide, setGuide] = React.useState(false);
  const [defautMemo, setDefautMemo] = React.useState(() => { const v = load(CLE_COMPTE_DEFAUT, ''); return typeof v === 'string' ? v : ''; });
  React.useEffect(() => onCloudReady(() => { setDepart(departDepuis(load(CLE_DEPART, null))); const v = load(CLE_COMPTE_DEFAUT, ''); setDefautMemo(typeof v === 'string' ? v : ''); }), []);
  const poserDepart = (n) => { const d = departDepuis(n); setDepart(d); save(CLE_DEPART, d); };
  const ouvrirGuide = () => { poserDepart(departOuvert(depart, Date.now())); setGuide(true); };
  React.useEffect(() => {
    try {
      // (11 nov.) Le retour gardé par la coque (adresse sans onglet), servi une fois.
      if (DEMANDE_RETOUR_EBAY.v) { const v = DEMANDE_RETOUR_EBAY.v; DEMANDE_RETOUR_EBAY.v = null; setRetourCx(v); if (v.statut === 'connecte') signalerComptesEbay(); return; }
      const p = new URLSearchParams(window.location.search);
      const e = p.get('ebay');
      if (e) {
        const compte = p.get('compte') || '';
        const r = p.get('raison') || '';
        // (11 nov., ebay-complet) Ce qui a été CONSTATÉ au retour, ou l'erreur
        // traduite avec son geste (`raisonConnexion`) — jamais un code brut.
        setRetourCx({ statut: e, raison: r, compte, nouveau: p.get('nouveau') === '1' });
        p.delete('ebay'); p.delete('raison'); p.delete('compte'); p.delete('nouveau');
        window.history.replaceState(window.history.state, '', window.location.pathname + (p.toString() ? '?' + p.toString() : ''));
        if (e === 'connecte') signalerComptesEbay();
      }
    } catch (_) {}
  }, []);
  const lireStatut = React.useCallback(() => {
    return appelEbay({ action: 'status' }).then(({ j }) => {
        setConnected(j && j.ok ? !!j.connected : null);
        setComptesStatut(j && j.ok ? (Array.isArray(j.comptes) ? j.comptes : null) : null);
      });
  }, []);
  React.useEffect(() => {
    let stop = false;
    // (20 oct., audit) TROIS ÉTATS : une route qui ne répond pas (503, coupure,
    // réponse illisible) n'est PAS « eBay pas configuré ». Avant, tout échec
    // affichait « Ajoute tes clés eBay dans Vercel » — le mauvais geste, sur un
    // simple hoquet. Seul un `ready` booléen rendu par la route décide.
    appelEbay(null, { methode: 'GET' }).then(({ code, j: j0 }) => { const j = code >= 200 && code < 300 ? j0 : null; if (stop) return; setSt(j && typeof j.ready === 'boolean' ? { ready: j.ready, canConsent: !!j.canConsent } : { passu: true }); });
    lireStatut();
    return () => { stop = true; };
  }, [lireStatut]);
  // `ajout` : « Connecter un AUTRE compte eBay » — eBay montre sa page de
  // connexion même si un compte est déjà ouvert dans ce navigateur.
  const connecter = async (ajout) => {
    if (!passerPorteSite('ebay')) return;   // (1er janv. 2027) eBay hors de son offre : la feuille de l'offre, rien ne part
    setBusy(true);
    try {
      const { j } = await appelEbay({ action: 'authurl', state: 'vrm', ...(ajout === true ? { ajout: true } : {}) });
      if (j && j.ok && j.url) { window.location.href = j.url; return; }
      // (10 déc. soir, connexion « parfaite ») Un refus de la route : la feuille de retour, son code traduit et son geste.
      if (j && j.error) { setBusy(false); setRetourCx({ statut: 'erreur', raison: String(j.error), compte: '', nouveau: ajout === true }); return; }
    } catch (_) {}
    setBusy(false);
    setRetourCx({ statut: 'erreur', raison: 'reseau', compte: '', nouveau: ajout === true });
  };
  // DÉCONNECTER UN compte : confirmé, et il NOMME le compte. Les autres ne sont
  // pas touchés (la route l'exige aussi : `confirme:true`).
  const deconnecter = async (c) => {
    const ref = c.principal ? 'principal' : c.cle;
    const nom = nomCompteEbay(c);
    // (9 octobre) Ses RÈGLES D'OFFRE restent posées chez eBay : eBay continuera
    // d'accepter — et VRM ne verra plus ces ventes. On le dit, avec le nombre.
    // (11 octobre, revue — tour 3) La MÊME règle que l'écran : une règle qu'eBay
    // tient peut-être est dite aussi ; une annonce terminée ne compte plus.
    const tR = texteReglesQuiRestent(await compterReglesEbay(comptesEbay, ref), 'deconnecter');
    const texteRegles = tR ? '\n\n' + tr('ebm.surCeCompte', { regles: tR }) : '';
    // (10 déc. soir, connexion « parfaite ») La confirmation en deux lignes (plus de paragraphe) ; les règles d'offre qui restent
    // chez eBay sont toujours dites (9 oct.).
    const ok = await askConfirm({
      title: tr('ecx.dec.titre', { compte: nom }),
      // (11 déc.) Plusieurs comptes : on dit que les autres ne bougent pas (la route ne touche que celui-ci).
      desc: tr('ecx.dec.desc') + ((Array.isArray(comptesStatut) ? comptesStatut.length : 0) > 1 ? '\n' + tr('ecx.dec.autres') : '') + texteRegles,
      ok: tr('ecx.dec.ok'), cancel: tr('ecx.dec.annuler'), danger: true,
    });
    if (!ok) return false;
    setDeconnexion((m) => ({ ...m, [ref]: '…' }));
    const { j } = await appelEbay({ action: 'deconnecter', confirme: true, ...(c.principal ? {} : { compte: c.cle }) });
    if (j && j.ok) {
      setDeconnexion((m) => { const n = { ...m }; delete n[ref]; return n; });
      setRetour(tr('ecx.dec.fait', { compte: nom }));
      signalerComptesEbay();
      lireStatut();
      return true;
    }
    setDeconnexion((m) => ({ ...m, [ref]: tr('ecx.dec.rate') }));
    return false;
  };
  // ── Données eBay captées (annonces + ventes), lues dans la base comme le
  //    reste de l'app, et rafraîchies via l'action serveur `sync`. (9 octobre)
  //    CHAQUE compte a ses lignes ; on lit ceux de la vue (un, ou tous). ──
  const [data, setData] = React.useState(null);   // {listings, orders, capturedAt, illisibles} | null
  const [syncing, setSyncing] = React.useState(false);
  const syncLock=React.useRef(false);
  const [syncResult,setSyncResult]=React.useState({});
  const [commandesSuite,setCommandesSuite]=React.useState({});
  const [soldes, setSoldes] = React.useState(null);  // [{compte, solde}] — solde : {ok,dispo,enAttente,retenu}|{reason:'scope'}|null
  const autoFait = React.useRef(false);
  const comptesVue = React.useMemo(() => (Array.isArray(comptesEbay) ? comptesEbay : []).filter((c) => dansVueEbay({ _compte: c.ref }, vue)), [comptesEbay, vue]);
  // Solde à virer (getSellerFundsSummary), compte par compte. Lecture seule.
  const lireSolde = React.useCallback(async () => {
    const liste = comptesVue.length ? comptesVue : [{ ref: 'principal', principal: true, pseudo: '' }];
    const out = await Promise.all(liste.map(async (c) => {
      try {
        const { j } = await appelEbay({ action: 'finances', ...corpsCompteEbay(c.ref) });
        return { compte: c, solde: j };
      } catch (_) { return { compte: c, solde: null }; }
    }));
    setSoldes(out);
  }, [comptesVue]);
  const lireData = React.useCallback(async () => {
    if (!Array.isArray(comptesEbay)) return null;
    const [L, O] = await Promise.all([
      lireEbayTous('ebay_listings', 'items:data->items,capturedAt:data->>capturedAt,complet:data->complet', 'items', comptesVue),
      lireEbayTous('ebay_orders', 'orders:data->orders,capturedAt:data->>capturedAt,complet:data->complet,lues:data->lues,total:data->total,lecture:data->pagination->lues,totalLecture:data->pagination->total', 'orders', comptesVue),
    ]);
    if (!L || !O) return null;
    const caps = [...L.lignes, ...O.lignes].map((x) => x.ligne && Number(x.ligne.capturedAt)).filter((n) => Number.isFinite(n) && n > 0);
    const cap = caps.length ? Math.min(...caps) : null;
    setData({ lectures:L.lignes.map(l=>({compte:l.compte,annonces:l.ligne,commandes:O.lignes.find(o=>o.compte.ref===l.compte.ref)?.ligne})),listings: L.items, orders: O.items, capturedAt: cap, illisibles: [...new Set([...L.illisibles, ...O.illisibles])] });
    return cap;
  }, [comptesEbay, comptesVue]);
  const chargerPlusCommandes=async ref=>{
    if(syncLock.current)return;
    syncLock.current=true;setSyncing(true);setCommandesSuite(prev=>({...prev,[ref]:{etat:'lecture'}}));
    try{
      const {code,j}=await appelEbay({action:'commandessuite',...corpsCompteEbay(ref)});
      if(!(code>=200&&code<300) || !j || !j.ok)throw new Error((j && j.error) || tr('ebm.pageSuivante'));
      setCommandesSuite(prev=>({...prev,[ref]:{etat:'ok',lues:Number(j.lues)||0,total:j.total!=null?Number(j.total):null,complete:!!j.complete}}));
      signalerComptesEbay();await lireData();
    }catch(e){setCommandesSuite(prev=>({...prev,[ref]:{etat:'erreur'}}));}
    finally{syncLock.current=false;setSyncing(false);}
  };
  const synchroniser = React.useCallback(async (refCible) => {
    if(syncLock.current)return;
    if(!Array.isArray(comptesStatut)){setRetour(tr('ecx.sync.comptesPasLus'));return;}
    const ref=typeof refCible==='string'?refCible:null;
    const liste=comptesStatut.filter(c=>c.relie===true && (ref?(c.principal?'principal':c.cle)===ref:dansVueEbay({_compte:c.principal?'principal':c.cle},vue)));
    if(!liste.length){setRetour(tr('ecx.sync.aucun'));return;}
    syncLock.current=true;setSyncing(true);let erreurs=0,partielles=0;
    try{
      for(const c of liste){
        const id=c.principal?'principal':c.cle;
        setSyncResult(prev=>({...prev,[id]:{etat:'lecture'}}));
        try{
          const {code,j:j0}=await appelEbay({action:'sync',...(c.principal?{}:corpsCompteEbay(c.cle))});if(!j0)throw new Error('reseau');
          const j=j0;const ok=code>=200&&code<300 && j.ok===true;
          const manque=ok?['annonces','commandes'].filter(k=>j.lu?.[k]!==true):[];
          const incompletes=ok?['annonces','commandes'].filter(k=>j.lu?.[k]===true && j.complet?.[k]!==true):[];
          if(!ok)erreurs++;else if(manque.length || incompletes.length)partielles++;
          setSyncResult(prev=>({...prev,[id]:{etat:!ok?'erreur':manque.length || incompletes.length?'partiel':'ok',manque,incompletes,reason:j.reason || null,at:Date.now()}}));
        }catch(_){erreurs++;setSyncResult(prev=>({...prev,[id]:{etat:'erreur',at:Date.now()}}));}
      }
      signalerComptesEbay();await lireData();
      setRetour(erreurs?tr('ecx.sync.echec'):partielles?tr('ecx.sync.partiel'):'');   // (11 déc.) réussi : la rangée de la lecture le dit, pas une boîte de plus
    }finally{syncLock.current=false;setSyncing(false);}
  }, [lireData,comptesStatut,vue]);
  // ⚠️ (29 déc., revue) La lecture de montage dépend des comptes PAR LEUR CONTENU (leurs refs dans la vue), plus du tableau :
  // `signalerComptesEbay()` après une synchro rend un NOUVEAU tableau des MÊMES comptes, qui relançait cet effet — deux lectures
  // des lignes les plus lourdes (annonces + commandes de tous les comptes) et un appel `finances` de plus par compte, à chaque ⟳.
  const cleComptesVue = Array.isArray(comptesEbay) ? comptesVue.map((c) => String(c.ref)).join('|') : null;
  const fnLecture = React.useRef({});
  fnLecture.current = { lireData, lireSolde, synchroniser };
  React.useEffect(() => {
    if (connected !== true || cleComptesVue == null) return;
    let stop = false;
    const { lireData, lireSolde, synchroniser } = fnLecture.current;
    (async () => {
      const cap = await lireData();
      lireSolde();
      if (stop || autoFait.current) return;
      // Première capture (jamais synchronisé) OU données vieilles de +6 h → on
      // rafraîchit une seule fois automatiquement (comme la moisson Vinted).
      if (cap == null || (Date.now() - cap) > 6 * 3600 * 1000) { autoFait.current = true; synchroniser(); }
    })();
    return () => { stop = true; };
  }, [connected, cleComptesVue]);
  const eti = { fontSize: 11, color: C.muted, textTransform:'none', letterSpacing:'normal', fontWeight: 400 };
  const boite = (bg, bord) => ({ border: `1px solid ${bord || C.border}`, background: bg || C.card, borderRadius: 12, padding: '14px 16px' });
  return (
    <div data-ebay-cx-page="" className="ss-ebay-cx">
      {/* (10 déc. soir, connexion minimaliste) Le bilan des lectures seulement quand un compte est relié : pas relié, rien à lire. */}
      {connected === true ? <BilanSynchronisation owner={AUTH.user?.id||''} sources={['annonces','commandes'].map(type=>({id:'ebay-'+type,libelle:type==='annonces'?tr('ebm.sync.annonces'):tr('ebm.sync.commandes'),comptes:(data?.lectures||[]).map(l=>({uid:l.compte.ref,nom:nomCompteEbay(l.compte)})),items:data?(type==='annonces'?data.listings:data.orders).map(x=>({id:type==='annonces'?x.itemId:x.orderId,compte:x._compte||'principal',titre:x.title||x.lineItems?.[0]?.title,valeurs:type==='annonces'?[x.title,x.price,x.quantity,x.listingStatus]:[x.orderPaymentStatus,x.orderFulfillmentStatus,x.cancelStatus]})):null,charge:syncing,echecs:(data?.lectures||[]).filter(l=>!l[type]||syncResult[l.compte.ref]?.etat==='erreur'||syncResult[l.compte.ref]?.manque?.includes(type)).map(l=>l.compte.ref),partiel:(data?.lectures||[]).some(l=>l[type]?.complet!==true),revision:(data?.lectures||[]).map(l=>[l.compte.ref,l[type]?.capturedAt])}))}/> : null}
      {retour && <p className="ecx-retour" role="status" data-ebay-cx-retour="">{retour}</p>}
      {retourCx && <RetourEbay retour={retourCx} comptes={comptesStatut} listings={data ? data.listings : null} headers={enTeteSession} guideAOuvrir={departOuvrirSeul(depart, retourCx.statut === 'connecte' ? 'connecte' : '')}
        onReessayer={() => { setRetourCx(null); connecter(retourCx.nouveau === true); }}
        onFermer={() => { if (departOuvrirSeul(depart, retourCx.statut === 'connecte' ? 'connecte' : '')) poserDepart(departOuvert(depart, Date.now())); setRetourCx(null); }}
        onCommencer={() => { setRetourCx(null); ouvrirGuide(); }}/>}
      {guide && <GuideEbay depart={depart} onDepart={poserDepart} onFermer={() => setGuide(false)} comptes={comptesStatut} listings={data ? data.listings : null} syncing={syncing}
        onImporter={() => synchroniser()}
        lirePolitiques={async () => { try { const j = await appelerEbayGuide('parametres', { avecCompte: true, ...corpsCompteEbay(compteDefautEbay(comptesStatut, defautMemo) || 'principal') }, enTeteSession); return j.compte || null; } catch (_) { return null; } }}
        activerPolitiques={async () => { try { return await appelerEbayGuide('politiquesactiver', { confirme: true, ...corpsCompteEbay(compteDefautEbay(comptesStatut, defautMemo) || 'principal') }, enTeteSession, { write: true }); } catch (e) { return { ok: false, error: (e && e.message) || '' }; } }}
        lireAutomatismes={async () => { try { return await appelerEbayGuide('autolire', { ...corpsCompteEbay(compteDefautEbay(comptesStatut, defautMemo) || 'principal') }, enTeteSession); } catch (_) { return null; } }}
        onAnnonces={onAnnonces} vintedRelie={vintedRelie} onImporterVinted={() => { setGuide(false); onAnnonces(); }}
        onAutomatismes={() => { setGuide(false); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=plat_ebay&section=auto' })); } catch (_) {} }}/>}
      {feuilleDefauts && <FeuilleParametresEbay Feuille={SheetShell} C={C} mode="defauts" valeurs={defautsEbay} onChange={changerDefauts} onClose={() => setFeuilleDefauts(false)} compte={compteParams} typeCompte={Array.isArray(comptesStatut) && comptesStatut.length === 1 ? (comptesStatut[0].type || '') : (Array.isArray(comptesStatut) && comptesStatut.every((c) => c.type === 'pro') && comptesStatut.length ? 'pro' : '')} onUsine={() => changerDefauts(REGLAGES_EBAY_USINE)}/>}
      {/* (28 nov., sites soignés) Chaque état dit comme la page de connexion (tuile du logo, titre, une phrase ou des
          étapes, UN geste) ; relié : une liste groupée native (comptes, publication, données), plus des boîtes grises. */}
      {st === null ? (
        <p className="ss-etat-note" role="status">{tr('ss.cx.verif')}</p>
      ) : st.passu ? (
        <EtatSite site="ebay" sorte="panne" titre={tr('ss.cx.passu.titre')} phrase={tr('ss.cx.passu.phrase')} attrs={{ 'data-ebay-statut': 'passu' }}/>
      ) : !st.ready ? (
        <EtatSite site="ebay" sorte="jamais" titre={tr(proprio ? 'ss.cx.config.titre' : 'ss.cx.pasActive.titre')} phrase={tr(proprio ? 'ss.cx.config.phrase' : 'ss.cx.pasActive.phrase')} attrs={{ 'data-ebay-statut': 'non-configure', 'data-ebay-admin': proprio ? 'proprietaire' : 'vendeur' }}/>
      ) : !st.canConsent ? (
        <EtatSite site="ebay" sorte="jamais" titre={tr(proprio ? 'ss.cx.runame.titre' : 'ss.cx.pasActive.titre')} phrase={tr(proprio ? 'ss.cx.runame.phrase' : 'ss.cx.pasActive.phrase')} attrs={{ 'data-ebay-statut': 'sans-runame', 'data-ebay-admin': proprio ? 'proprietaire' : 'vendeur' }}/>
      ) : connected === true ? (
        <div className="ss-ebay-relie" data-ebay-relie="">
          {/* (11 déc., ebay-incroyable — capture renvoyée par Julien) L'écran relié, de haut en bas : un titre court et UN rond
              « Actualiser » (plus de phrase permanente ni de mot répété) ; le conseil du robot (une ligne, src/ebay/conseils.js) ;
              ce que le vendeur veut voir d'abord (son argent, ses dernières ventes) ; puis ses comptes et la publication ; l'état
              des lectures et « En direct » en bas. L'en-tête ne colle plus : rien ne passe à moitié dessous au repos. */}
          {(() => {
            const liste = Array.isArray(comptesStatut) ? comptesStatut : [];
            const plusieurs = liste.length >= 2;
            return <>
              <TeteSite site="ebay" section="compte" titre={plusieurs ? tr('ss.cx.relies', { n: liste.length }) : tr('ss.cx.relie')} ligne=""
                droite={<button type="button" className="sb-rond ecx-rond-actualiser" aria-label={syncing ? tr('ecx.annonces.lecture') : tr('ss.cx.actualiser')} title={tr('ss.cx.actualiser')}
                  disabled={syncing} aria-busy={syncing ? 'true' : undefined} onClick={() => synchroniser()} data-ebay-actualiser="" data-lecture={syncing ? '1' : undefined}><Icon name="sync" size={18}/></button>}/>
              <ConseilEbay publier source={SOURCE_EBAY_COMPTE} donnees={{ comptes: liste }}/>
              <DonneesArgentEbay partie="argent" data={data} syncing={syncing} syncResult={syncResult} commandesSuite={commandesSuite} soldes={soldes}
                comptesEbay={comptesEbay} busy={busy} onSync={synchroniser} onPlus={chargerPlusCommandes} onConnecter={connecter}/>
              {/* (9 déc., ebay-connexion-belle) Les comptes : initiales, pseudo, site · statut LUS chez eBay, « Par défaut » ;
                  un toucher ouvre la feuille du compte (src/ebay/ConnexionEbayBelle.jsx). */}
              <ComptesEbay comptes={liste} busy={busy} defaut={compteDefautEbay(liste, defautMemo)} depart={depart} deconnexion={deconnexion}
                onAjouter={() => connecter(true)} onReconnecter={(c) => connecter(!c.principal)} onDeconnecter={deconnecter}
                onDefaut={(ref) => { setDefautMemo(ref); save(CLE_COMPTE_DEFAUT, ref); }} onGuide={ouvrirGuide}/>
              <Natif.Groupe titre={tr('ss.cx.publication')} attrs={{ 'data-ebay-defauts-ligne': '' }}>
                <Natif.Rangee titre={tr('ebay.param.titreDefauts')} fin="chevron" onClick={ouvrirDefauts} attrs={{ 'data-ebay-defauts-ouvrir': '' }}
                  sousTitre={<span data-ebay-defauts-resume={resumeReglagesEbay(defautsEbay).length}>{resumeReglagesEbay(defautsEbay).length ? resumeReglagesEbay(defautsEbay).map((x) => tr(x.cle, x.vars)).join(' · ') : tr('ebay.param.commeAvant')}</span>}/>
              </Natif.Groupe>
              <DonneesArgentEbay partie="lectures" data={data} syncing={syncing} syncResult={syncResult} commandesSuite={commandesSuite} soldes={soldes}
                comptesEbay={comptesEbay} busy={busy} onSync={synchroniser} onPlus={chargerPlusCommandes} onConnecter={connecter}/>
            </>;
          })()}
        </div>
      ) : (
        <>
          {/* (11 nov., ebay-complet) La connexion GUIDÉE : ce qui va se passer,
              dit AVANT ; ce qui a été constaté, dit APRÈS (RetourConnexionEbay). */}
          <AccueilEbay busy={busy} onConnecter={connecter} passu={connected === null}/>
        </>
      )}
    </div>
  );
}
// (11 déc.) LES LECTURES ET L'ARGENT D'eBAY, en rangées v4 (écran eBay relié). Tout LU (api/ebay, `ebay_listings`,
// `ebay_orders`, `getSellerFundsSummary`) : pas lu ⇒ « — », jamais 0 ; « au moins » seulement avec un montant connu.
// (23 déc., décision D de Julien) LES VENTES eBAY PAR PAYS — un CONSTAT (nombre, part, argent reçu), jamais une suggestion.
// Règle : src/ebay/paysVentes.js. Rien lu ⇒ rien d'affiché ; « pays pas su » dit en dernier ; argent partiel ⇒ « sur N ».
function VentesParPaysEbay({ commandes, recu, eur }) {
  const r = ventesParPaysEbay(commandes, recu);
  if (!r || !r.ventes) return null;
  const langue = langueCourante();
  return (
    <Natif.Groupe titre={tr('ecx.pays.titre')} attrs={{ 'data-ebay-pays': r.lignes.length, 'data-ebay-pays-ventes': r.ventes }}
      pied={<span data-ebay-pays-pied="">{tr('ecx.pays.pied')}{r.argentSur < r.ventes ? ' ' + tr('ecx.pays.sur', { n: r.argentSur, total: r.ventes }) + '.' : ''}</span>}>
      {r.lignes.map((l) => {
        const part = Math.round((l.ventes / r.ventes) * 100);
        return <Natif.Rangee key={l.pays || '?'} titre={l.pays ? nomPays(l.pays, langue) : tr('ecx.pays.pasSu')}
          sousTitre={<span className="ecx-pays-sous">
            <span className="ecx-pays-barre" aria-hidden="true"><span style={{ width: Math.max(4, part) + '%' }}/></span>
            {l.ventes === 1 ? tr('ecx.pays.une', { part }) : tr('ecx.pays.n', { n: l.ventes, part })}</span>}
          valeur={l.argent == null ? '—' : eur(l.argent)}
          attrs={{ 'data-ebay-pays-ligne': l.pays || 'pas-su', 'data-ventes': l.ventes, 'data-argent': l.argent == null ? 'passu' : l.argent.toFixed(2), 'data-argent-sur': l.argentSur }}/>;
      })}
    </Natif.Groupe>
  );
}
function DonneesArgentEbay({ partie = 'argent', data, syncing, syncResult, commandesSuite, soldes, comptesEbay, busy, onSync, onPlus, onConnecter }) {
  const sommes = useSommesEtat();
  const plusieurs = Array.isArray(comptesEbay) && comptesEbay.length >= 2;
  // (11 déc., ebay-incroyable) « pas encore lu » (aucune ligne) n'est PAS une panne ; la date de la dernière lecture RÉUSSIE est dite.
  const quand = (v) => v === undefined ? tr('ecx.don.pasEncore') : v === null ? tr('ecx.don.jamais') : Number(v.capturedAt) > 0 ? tr('ecx.don.lu', { date: dateTr(Number(v.capturedAt), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) : tr('ecx.don.pasEncore');
  const eur = (n, devise) => (n == null || !Number.isFinite(Number(n)) ? '—' : devise && devise !== 'EUR' ? prixEbayTexte(n, devise) : monnaieTr(Number(n), 'EUR'));
  if (data == null) return partie === 'argent' ? (
    <Natif.Groupe titre={tr('ecx.arg.titre')} attrs={{ 'data-ebay-donnees': 'lecture' }}>
      <Natif.Rangee titre={tr('ecx.don.premiere')} valeur={<span className="n-v4-os ecx-os" aria-hidden="true"/>}/>
    </Natif.Groupe>
  ) : null;
  const majuscule = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);
  const etatSync = (r) => !r ? '' : r.etat === 'lecture' ? tr('ecx.don.enCours') : r.etat === 'ok' ? tr('ecx.don.ok')
    : r.etat === 'partiel' ? (r.manque && r.manque.length ? majuscule(tr('ecx.don.manque', { quoi: r.manque.map((x) => tr(/annonce/i.test(x) ? 'ecx.don.annonces' : 'ecx.don.commandes')).join(tr('ecx.don.et')) })) : tr('ecx.don.partiel'))
    : tr('ecx.don.rate');
  const etatSuite = (c) => !c ? '' : c.etat === 'lecture' ? tr('ecx.don.enCours') : c.etat === 'ok' ? tr('ecx.don.plusLues', { n: c.lues, total: c.total == null ? '—' : c.total }) : tr('ecx.don.rate');
  const ords = Array.isArray(data.orders) ? data.orders : [];
  const recu = (o) => montantRecuEbay(o).eur;
  // ⚠️ (29 déc., revue) « Argent reçu » = LA règle du CA eBay : payée ET engagée (une commande annulée garde PAID : écartée, comme
  // la tuile « Payé » et la carte Pays) ; une commande remboursée EN PARTIE n'est pas sommée mais COMPTÉE dans « sur N » (nommée :
  // « au moins »), comme le Bilan et le CA — jamais un total qui se présente comme complet.
  const vente = (o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PAID' && commandeEbayEngageeRegle(o);
  const partielle = (o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PARTIALLY_REFUNDED';
  const payees = ords.filter(vente);
  const nSur = payees.length + ords.filter(partielle).length;
  const connus = payees.filter((o) => recu(o) != null);
  const total = connus.length ? connus.reduce((x, o) => x + recu(o), 0) : null;
  // (29 déc., revue) « Dernières ventes » : les VENTES (même règle), du plus récent au plus ancien tous comptes mêlés, l'état de LA règle.
  const dernieres = ordreRecent(ords.filter((o) => vente(o) || partielle(o)), quandEbay).slice(0, 5);
  if (partie === 'lectures') return (
    <Natif.Groupe titre={tr('ecx.don.titre')} attrs={{ 'data-ebay-donnees': 'lu' }}>
      {(data.lectures || []).map((l) => {
        const ref = l.compte.ref, r = syncResult[ref], c = commandesSuite[ref];
        const partiel = (l.annonces && l.annonces.complet !== true) || (l.commandes && l.commandes.complet !== true);
        const sous = etatSync(r) || etatSuite(c) || (partiel ? tr('ecx.don.partiel') : '');
        const rate = !!(r && (r.etat === 'erreur' || r.etat === 'partiel'));
        // Un compte : la rangée DIT (le rond du haut relit) ; plusieurs : toucher la rangée relit CE compte (aucun mot « Actualiser » répété).
        return <React.Fragment key={ref}>
          <Natif.Rangee titre={plusieurs ? nomCompteEbay(l.compte) : quand(l.commandes)} sousTitre={plusieurs ? [quand(l.commandes), sous].filter(Boolean).join(' · ') : sous}
            valeur={plusieurs ? <Icon name="sync" size={16}/> : null} ton={rate ? 'geste' : undefined}
            onClick={plusieurs && !syncing ? () => onSync(ref) : null} indisponible={plusieurs && syncing}
            attrs={{ 'data-ebay-sync-compte': ref, 'data-ebay-sync-etat': r ? r.etat : '', ...(plusieurs ? { 'aria-label': tr('ecx.don.relireCompte', { compte: nomCompteEbay(l.compte) }) } : {}) }}/>
          {l.commandes && l.commandes.complet !== true && !(c && c.etat === 'ok' && c.complete)
            ? <Natif.Rangee titre={tr('ecx.don.plus')} fin="chevron" onClick={syncing ? null : () => onPlus(ref)} indisponible={syncing} attrs={{ 'data-ebay-plus-commandes': ref }}/> : null}
        </React.Fragment>;
      })}
    </Natif.Groupe>
  );
  // « Aucune vente » seulement quand les commandes de CHAQUE compte ont été lues EN ENTIER ; sinon, « pas encore lues » (« rien lu »
  // ne vaut pas « rien » — §5) : une vente apprise en direct avant la relecture ne se contredit plus avec « Aucune vente ».
  const commandesToutesLues = (data.lectures || []).length > 0 && (data.lectures || []).every((l) => l.commandes && l.commandes.complet === true);
  return (<>
    <Natif.Groupe titre={tr('ecx.arg.titre')} attrs={{ 'data-ebay-argent': '' }}
      pied={data.illisibles && data.illisibles.length ? <span data-ebay-compte-illisible={data.illisibles.length}>{tr('ecx.arg.illisible', { comptes: data.illisibles.map(nomCompteEbay).join(', ') })}</span> : null}>
      {(soldes || []).map(({ compte: cpt, solde }) => {
        const nom = plusieurs ? ' · ' + nomCompteEbay(cpt) : '';
        if (solde && solde.reason === 'scope') return <Natif.Rangee key={cpt.ref} titre={tr('ecx.arg.autoriser')} sousTitre={tr('ecx.arg.autoriserSous') + nom} fin="chevron"
          onClick={busy ? null : () => onConnecter(!cpt.principal)} indisponible={busy} attrs={{ 'data-ebay-solde-scope': cpt.ref }}/>;
        if (!(solde && solde.ok && (solde.dispo != null || solde.retenu != null || solde.enAttente != null))) return null;
        const enRoute = (solde.enAttente != null || solde.retenu != null) ? Number(solde.enAttente || 0) + Number(solde.retenu || 0) : null;
        return <React.Fragment key={cpt.ref}>
          <Natif.Rangee titre={tr('ecx.arg.dispo') + nom} valeur={eur(solde.dispo, solde.devise)} valeurForte attrs={{ 'data-ebay-solde': cpt.ref }}/>
          {enRoute != null && enRoute > 0 ? <Natif.Rangee titre={tr('ecx.arg.attente') + nom} valeur={eur(enRoute, solde.devise)}/> : null}
        </React.Fragment>;
      })}
      {/* (1er janv. 2027) « Argent reçu » et « par pays » sont des SOMMES : hors de son offre, la rangée au cadenas (jamais le montant). */}
      {sommes !== true ? (sommes === false ? <RangeeVerrou raison="calculs" titre={tr('ecx.arg.recu')} attrs={{ 'data-ebay-argent-recu': 'ferme' }}/> : null) : ords.length ? <Natif.Rangee titre={tr('ecx.arg.recu')} sousTitre={total != null && connus.length < nSur ? tr('ecx.arg.recuSur', { n: connus.length, total: nSur }) : tr('ecx.arg.recuSous')}
        valeur={total == null ? '—' : eur(total)} valeurForte attrs={{ 'data-ebay-argent-recu': total == null ? 'passu' : total.toFixed(2), 'data-ebay-argent-sur': `${connus.length}/${nSur}` }}/>
        : commandesToutesLues ? <Natif.Rangee titre={tr('ecx.arg.aucune')} attrs={{ 'data-ebay-argent-recu': 'aucune' }}/>
          : <Natif.Rangee titre={tr('ecx.arg.pasLues')} valeur="—" attrs={{ 'data-ebay-argent-recu': 'pas-lues' }}/>}
      <Natif.Rangee titre={tr('ecx.arg.versements')} href="https://www.ebay.fr/sh/fin" fin="chevron" attrs={{ 'data-ebay-retirer': '' }}/>
    </Natif.Groupe>
    {sommes === true ? <VentesParPaysEbay commandes={ords} recu={recu} eur={eur}/> : null}
    {dernieres.length ? <Natif.Groupe titre={tr('ecx.arg.dernieres')} attrs={{ 'data-ebay-dernieres': dernieres.length }}>
      {dernieres.map((o, i) => {
        const li = (o.lineItems && o.lineItems[0]) || {};
        const etat = libelleEtatEbay(etatCommandeEbay(o));
        return <Natif.Rangee key={(o._compte || '') + (o.orderId || i)} titre={li.title || tr('ecx.arg.vente')}
          sousTitre={<>{etat} · <CompteVente compte={compteVenteEbay(o, comptesEbay)} plateforme="ebay" ou="ebay-reglage"/></>}
          valeur={recu(o) == null ? '—' : eur(recu(o))} attrs={{ 'data-ebay-ligne-recu': recu(o) == null ? 'passu' : recu(o).toFixed(2) }}/>;
      })}
    </Natif.Groupe> : null}
  </>);
}
// ⟦← App.jsx #23⟧
// (10 déc., onglet eBay — Julien : « ventes annulées, en cours, litige, retour. Du coup, retour va avec litige. ») `parEtat` : dans
// l'onglet eBay, une pilule par état (En cours · Terminées · Annulées · Retours et litiges, src/ebay/ventesEtats.js), chaque
// commande dans UNE case ; `retours` : les retours et litiges LUS chez eBay (la section `retours` de l'app), montrés dans leur case.
function EbayVentes({ baseKO,vue='*',comptesEbay,cible,onClearCible,parEtat=false,retours=null,filtreListe=null,onClearFiltre=null,garder=null }) {
  const E = EBAY_SKIN;
  const [filtre,setFiltre]=useVueSession('ebay-ventes-filtre','all');
  const [etatVu,setEtatVu]=useVueSession('ebay-ventes-etat','encours');
  const [ouverte,setOuverte]=React.useState('');
  const [voirN,setVoirN]=React.useState(60);
  const [recherche,setRecherche]=useVueSession('ebay-ventes-recherche','');
  const [couts,setCouts]=useStateCle('vrm_ebay_couts', ()=>load('vrm_ebay_couts',{}));
  const touched=React.useRef(false);
  React.useEffect(()=>onCloudReady(()=>{if(!touched.current)setCouts(load('vrm_ebay_couts',{}));}),[]);
  const sauverCouts=(compte,id,patch)=>{touched.current=true;setCouts(prev=>{const k=JSON.stringify([compte,String(id)]),next={...prev,[k]:{...(prev[k]||{}),...patch}};save('vrm_ebay_couts',next);return next;});};
  const [annonces, setAnnonces] = React.useState([]);
  const [lectureAnnonces,setLectureAnnonces]=React.useState(undefined);
  const [lu,setLu]=React.useState(undefined);
  React.useEffect(()=>{if(comptesEbay===undefined)return;let stop=false;(async()=>{
    if(comptesEbay===null){if(!stop)setLu(null);return;}
    // (29 déc., revue eBay) les deux lectures EN MÊME TEMPS ; les ventes s'affichent dès qu'elles arrivent (les annonces ne
    // servent qu'aux vignettes, elles suivent).
    const pPhotos=lireEbayTous('ebay_listings',SEL_EBAY_ANNONCES,'items',comptesEbay).catch(()=>null);
    const r=await lireEbayTous('ebay_orders',SEL_EBAY_COMMANDES,'orders',comptesEbay);
    if(!stop)setLu(r);
    const photos=await pPhotos;
    if(!stop){setAnnonces(photos?.items || []);setLectureAnnonces(photos);}
  })();return()=>{stop=true;};},[comptesEbay]);
  const illisibles=lu?lu.illisibles.filter(c=>dansVueEbay({_compte:c.ref},vue)):[];
  const orders=lu===undefined?undefined:lu===null?null:lu.items.filter(o=>dansVueEbay(o,vue));
  const wrap = (kids) => <div className="vrm-ebay-sales" style={{ padding: 16, paddingBottom: 48 }}>{kids}</div>;
  const head = parEtat ? null : <><ScreenHead icon="cash" title={tr('td.ventesEbay')}/><GuidesEbay ids={['vente']}/></>;
  // (17 déc., etats-erreur — audit F4) Base injoignable : le bloc de la coque le dit, une fois.
  if (baseKO) return wrap(<>{head}<p data-panne-dite-en-haut="" style={{ color: E.muted, fontSize: 13, marginTop: 10 }}>— {tr('ee.liste.pasLue')}</p></>);
  if (orders === undefined) return wrap(<>{head}<Skeleton variant="row" count={3}/></>);
  if (orders === null) return wrap(<>{head}<div style={{ color: E.muted, fontSize: 13, marginTop: 10 }}>{tr('ebx.lireVentesEbayReessaie')}</div></>);
  // (17 oct.) Les trois cases, même sans vente (Julien : « ça motive à remplir
  // ces cases »). Lu et vide ⇒ 0 ; un compte illisible ⇒ « — » (pas su).
  const plusieursEbay = Array.isArray(comptesEbay) && comptesEbay.length >= 2;
  const kpi = (() => {
    // (17 oct., revue) Aucune ligne de commandes rangée (jamais synchronisé,
    // aucun compte relié) : rien n'a été LU — « — », pas un 0 inventé (§5).
    const jamais = !!(lu && Array.isArray(lu.lignes) && lu.lignes.length && lu.lignes.every((x) => x.ligne === null) && !orders.length);
    const passu = illisibles.length > 0 || jamais;
    const enCours = orders.filter((o) => { const e = etatCommandeEbay(o); return e.peutExpedier || e.kind === 'review' || e.kind === 'payment'; });
    const exp = orders.filter((o) => etatCommandeEbay(o).expedie);
    const ca = caEbayPayees(orders);
    const aPayee = orders.some((o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PAID');
    // (29 déc., revue) Une commande remboursée EN PARTIE n'entre pas dans « Payé » : le total est alors « au moins », jamais complet.
    const nPartielles = orders.filter((o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PARTIALLY_REFUNDED').length;
    const caVal0 = passu ? null : (aPayee ? (ca == null ? null : fmt(ca)) : (nPartielles ? null : fmt(0)));
    const caVal = caVal0 != null && nPartielles ? tr('ebrv.auMoins', { montant: caVal0 }) : caVal0;
    return <KpiVentes plateforme="ebay" compte={plusieursEbay && vue !== '*' ? { uid: vue, login: '', nom: nomCompteEbay(comptesEbay.find((c) => c.ref === vue) || {}) } : null} tuiles={[
      { cle: 'encours', lib: tr('vq.cours'), val: passu ? null : enCours.length },
      { cle: 'finalisees', lib: tr('ebx.expediees'), val: passu ? null : exp.length },
      { cle: 'ca', lib: tr('ebx.paye'), val: caVal, brut: caVal == null ? null : (aPayee ? ca : 0), sub: plusieursEbay ? (vue === '*' ? `${comptesEbay.length} comptes` : nomCompteEbay(comptesEbay.find((c) => c.ref === vue) || {})) : null },
    ]} note={jamais ? tr('ebm.ventes.aucune') : passu ? tr(illisibles.length > 1 ? 'ebm.ventes.illisiblesPl' : 'ebm.ventes.illisibles1', { comptes: illisibles.map(nomCompteEbay).join(', ') }) : !orders.length ? ((Array.isArray(comptesEbay) && comptesEbay.length)
      // (28 oct.) Compte relié et ventes LUES, aucune : « relie ton compte » lui
      // demandait un geste déjà fait (shcanc0 est relié).
      ? tr('ebm.ventes.aucune')
      : tr('ebm.ventes.aucuneRelie')) : null}/>;
  })();
  // (10 déc.) L'onglet eBay : les pilules d'état d'abord, la liste de la case choisie dessous (« pas su » d'un compte : dit, jamais 0).
  const ranges = parEtat && !cible ? rangerVentesEbay(orders) : null;
  const etatCourant = ranges && ETATS_VENTES_EBAY.includes(etatVu) ? etatVu : 'encours';
  // (29 déc., coutures — « chaque nombre égale sa liste ») « À envoyer » et « Ventes ce mois » de la bande ouvrent CETTE liste-ci : les
  // commandes que LA règle du nombre retient, par identité (compte + n°) — `colisEbay` (à poster) · `ventesDuMoisEbayListe` (créées ce
  // mois à Paris, payées et engagées). Le nombre n'est pas redit (la bande le porte) ; « ‹ Toutes les ventes » rend les pilules.
  const cleFiltre = (o) => (o._compte || 'principal') + ':' + o.orderId;
  const filtreCles = ranges && filtreListe ? (() => {
    if (filtreListe === 'envoyer') { const c = colisEbay(orders); return c ? new Set(c.aPoster.map((e) => e.compte + ':' + e.orderId)) : null; }
    if (filtreListe === 'mois') { const l = ventesDuMoisEbayListe(orders, garder); return Array.isArray(l) ? new Set(l.map(cleVenteEbay)) : null; }
    return null;
  })() : null;
  const barreFiltre = filtreCles ? (
    <div className="vrm-ebe-filtre" data-ebe-ventes-filtre={filtreListe} data-n={illisibles.length ? 'pas-su' : filtreCles.size}>
      <button type="button" className="sb-lien" style={{ minHeight: 44 }} onClick={() => { if (onClearFiltre) onClearFiltre(); }} data-ebe-filtre-toutes="">{tr('ebe.v.toutes')}</button>
      <h3 className="vrm-ebe-sous">{tr(filtreListe === 'envoyer' ? 'ebe.tuile.expedier' : 'journee.ventesMois')}</h3>
    </div>
  ) : null;
  // (10 déc., revue) Les quatre états en COMPTEURS (le nombre au-dessus, le libellé dessous : quatre cases égales, tous lisibles à 390).
  const pilulesEtat = ranges ? (
    <Natif.Compteurs libelle={tr('ebe.v.libelle')} valeur={etatCourant} onChange={setEtatVu} attrs={{ 'data-ebe-ventes-etats': etatCourant }}
      options={ETATS_VENTES_EBAY.map((k) => ({ cle: k, libelle: tr(k === 'retours' ? 'ebe.v.court.retours' : 'ebe.v.' + k), n: illisibles.length ? null : (k === 'retours' && parEtat && retours) ? (ranges[k].length ? nombreTr(ranges[k].length) + '+' : null) : ranges[k].length,   /* (29 déc., revue) la case « Retours » montre aussi les demandes LUES par sa liste : ses remboursements partiels sont un « au moins » (N+), jamais un 0 au-dessus d'une demande */
        attrs: { 'data-ebe-ventes-etat': k, 'data-n': illisibles.length ? 'pas-su' : ranges[k].length } }))}/>
  ) : null;
  const noteIllisibles = parEtat && illisibles.length ? <p role="status" className="vrm-ebe-note" data-ebe-ventes-illisibles={illisibles.length}>{tr(illisibles.length > 1 ? 'ebm.ventes.illisiblesPl' : 'ebm.ventes.illisibles1', { comptes: illisibles.map(nomCompteEbay).join(', ') })}</p> : null;
  const listeRetours = parEtat && etatCourant === 'retours' && retours ? <div data-ebe-ventes-retours-lus="">{retours}</div> : null;
  // Un état vide dit une phrase utile et UN geste (publier quand rien n'est en cours ; sinon revenir aux ventes en cours).
  if (filtreCles && !filtreCles.size) return wrap(<>{barreFiltre}{noteIllisibles}
    <div className="vrm-ebe-vide" data-ebe-ventes-vide={'filtre-' + filtreListe}><p>{tr('ebe.v.vide.encours')}</p></div></>);
  if (ranges && !filtreCles && !ranges[etatCourant].length) return wrap(<>{pilulesEtat}{noteIllisibles}
    <div className="vrm-ebe-vide" data-ebe-ventes-vide={etatCourant}><p>{tr(etatCourant === 'retours' && listeRetours ? 'ebrv.vide.partiels' : 'ebe.v.vide.' + etatCourant)}</p>
      {etatCourant === 'retours' && listeRetours ? null : etatCourant === 'encours'
        ? <button type="button" className="sb-touche vrm-ebe-vide-geste" onClick={() => { try { window.dispatchEvent(new Event('vrm:ebe-publier')); } catch (_) {} }} data-ebe-vide-geste="publier">{tr('ebe.v.publier')}</button>
        : <button type="button" className="sb-touche vrm-ebe-vide-geste" onClick={() => setEtatVu('encours')} data-ebe-vide-geste="encours">{tr('ebe.v.voirEnCours')}</button>}
    </div>{listeRetours}</>);
  if (!orders.length && !cible) return wrap(<>{head}{kpi}</>);
  const euro = formaterMontantEbay;
  const payees = orders.filter(o => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PAID').length;
  // (9 nov., soir, lot AJ) La commande la plus RÉCENTE en haut, TOUS COMPTES eBay MÉLANGÉS (avant : l'ordre
  // de lecture, compte par compte) ; sans date en bas — la règle unique (src/ordreRecent.js).
  // ⚠️ (29 déc., revue) Les annonces rangées UNE fois par compte (O(annonces) par rendu), plus un filtre de toutes les annonces par
  // commande (O(commandes × annonces) à chaque frappe de la recherche).
  const annoncesParCompte = new Map();
  for (const a of (Array.isArray(annonces) ? annonces : [])) { const k = (a && a._compte) || 'principal'; let l = annoncesParCompte.get(k); if (!l) { l = []; annoncesParCompte.set(k, l); } l.push(a); }
  const annoncesDuCompte = (o) => annoncesParCompte.get((o && o._compte) || 'principal') || [];
  const visibles=ordreRecent(orders.filter(o=>{
    if(cible)return String(o.orderId)===cible.id && (o._compte || 'principal')===cible.compte;
    const termes=[o.orderId,o.buyer?.username,o._pseudo,...(o.lineItems || []).flatMap(li=>[li.title,li.sku,li.legacyItemId])].filter(Boolean).join(' ').toLocaleLowerCase('fr-FR');
    const etat=etatCommandeEbay(o);
    if(filtreCles)return filtreCles.has(cleFiltre(o));
    if(ranges)return (!recherche.trim() || termes.includes(recherche.trim().toLocaleLowerCase('fr-FR'))) && etatVenteEbay(o)===etatCourant;
    return (!recherche.trim() || termes.includes(recherche.trim().toLocaleLowerCase('fr-FR'))) && (filtre==='all' || (filtre==='done'?etat.expedie:etat.peutExpedier));
  }), quandEbay);
  // En cours : à expédier d'abord, puis à vérifier, puis en route (l'ordre de la règle), chacun du plus récent au plus ancien.
  if (ranges && (filtreCles || etatCourant === 'encours')) { const rg = { envoyer: 0, averifier: 1, enroute: 2 }; visibles.sort((a, b) => rg[sousEtatEnCours(a)] - rg[sousEtatEnCours(b)]); }
  // ⚠️ (10 déc., revue — « le dessin d'avant la v4 ») L'ONGLET eBAY : chaque vente en rangée v4 (vignette 64, titre, N° · acheteur ·
  // date, montant reçu à droite, l'état en étiquette, la frise discrète Vendue · Envoyée · Argent libéré) ; à l'ordinateur, un TABLEAU
  // (Article · N° · Acheteur · Date · État · Tu reçois · ⋯), même rangée, mêmes données. Le détail (étiquette PRÉPAYÉE d'eBay, suivi,
  // message) s'ouvre au toucher, sous la rangée. 60 rangées puis « Voir plus » (200 ventes : rien ne rame).
  if (ranges) {
    const vues = visibles.slice(0, voirN);
    return wrap(<>
      {filtreCles ? barreFiltre : pilulesEtat}{noteIllisibles}
      {!filtreCles && etatCourant === 'retours' ? <h3 className="vrm-ebe-sous">{tr('ebe.v.partiels')}</h3> : null}
      <div className="ebv-liste" aria-label={filtreCles ? tr(filtreListe === 'envoyer' ? 'ebe.tuile.expedier' : 'journee.ventesMois') : tr('ebe.v.' + etatCourant)} data-ebe-ventes-liste={filtreCles ? 'filtre-' + filtreListe : etatCourant}>
        <div className="ebv-tete" aria-hidden="true">{['article', 'num', 'acheteur', 'date', 'etat', 'montant'].map((c) => <span key={c} className={'ebv-c-' + c}>{tr('ebe.col.' + c)}</span>)}<span className="ebv-c-plus" aria-hidden="true"/></div>
        {vues.map((o) => {
          const id = (o._compte || 'principal') + ':' + o.orderId;
          const li = (o.lineItems && o.lineItems[0]) || {};
          const etat = etatCommandeEbay(o);
          const sousE = sousEtatEnCours(o);
          const libEtat = etatVenteEbay(o) === 'encours' && sousE === 'enroute' ? tr('ebe.etape.envoyee') : libelleEtatEbay(etat);
          const pf = preuvesFriseEbay(o);
          const etapes = [['vendue', true], ['envoyee', !!(pf && pf.deposee && pf.deposee.lu)], ['payee', !!(pf && pf.argent && pf.argent.lu)]];
          const num = numLigneEbay(o, li) || '';   // (29 déc., revue) LA règle du N° d'une commande : datée à la commande (un SKU d'avant la coupure 013 ⇒ B…)
          const r = recuLigneEbay(o);
          const img = photoCommande(o, annoncesDuCompte(o));
          const quand = o.creationDate && !isNaN(Date.parse(o.creationDate)) ? new Date(o.creationDate).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' }) : '';
          const ouvert = ouverte === id;
          return (
            <div key={id} className={'ebv-bloc' + (ouvert ? ' is-ouvert' : '')} data-ebay-vente={o.orderId} data-ebay-compte={o._compte || 'principal'}>
              <button type="button" className="ebv-ligne" aria-expanded={ouvert} onClick={() => setOuverte(ouvert ? '' : id)}>
                <span className="ebv-c-article"><Natif.VignetteV4 src={img || ''} alt="" taille={64}/>
                  <span className="ebv-textes"><b className="ebv-titre"><MarqueNouveau genre="ebay" id={(o._compte || 'principal') + ':' + o.orderId} t={o.creationDate}/>{li.title || '—'}</b>
                    <small className="ebv-sous">{[num ? 'N° ' + num : numEbayAVerifier(o, li) ? tr('vn.numAVerifier') : tr('ebe.ligne.sansNum'), o.buyer && o.buyer.username, quand].filter(Boolean).join(' · ')}</small>
                    <span className="ebv-frise" aria-label={etapes.filter((e) => e[1]).map((e) => tr('ebe.etape.' + e[0])).join(', ')}>{etapes.map(([k, f]) => <i key={k} className={f ? 'is-fait' : ''}/>)}</span>
                  </span></span>
                <span className="ebv-c-num">{num ? 'N° ' + num : '—'}</span>
                <span className="ebv-c-acheteur">{(o.buyer && o.buyer.username) || '—'}</span>
                <span className="ebv-c-date">{quand || '—'}</span>
                <span className="ebv-c-etat"><span className={'ebv-etiquette is-' + (etat.peutExpedier ? 'geste' : 'calme')} data-ton={!etat.peutExpedier && etatVenteEbay(o) === 'encours' && sousE === 'enroute' ? 'teal' : undefined}>{libEtat}</span></span>
                <span className="ebv-c-montant">{r.eur == null ? '—' : formaterMontantEbay(r.eur.toFixed(2), r.devise)}</span>
                <span className="ebv-c-plus" aria-hidden="true"><Natif.IconeV3 nom="points" taille={16}/></span>
              </button>
              {ouvert ? <div className="ebv-detail"><EbayCommande owner={AUTH.user?.id || 'installation'} order={o} ouvrir achatLu={num ? achatDuNumeroLu(num) : null} costs={couts[JSON.stringify([o._compte || 'principal', String(o.orderId)])] || {}} onCosts={(patch) => sauverCouts(o._compte || 'principal', o.orderId, patch)} compte={o._compte || 'principal'} headers={enTeteSession} confirm={askConfirm} theme={C}/></div> : null}
            </div>
          );
        })}
      </div>
      {visibles.length > vues.length ? <button type="button" className="sb-lien ebv-plus" onClick={() => setVoirN((n) => n + 60)} data-ebe-voir-plus="">{tr('ebe.voirPlus', { n: vues.length, total: visibles.length })}</button> : null}
      {filtreCles ? null : listeRetours}
    </>);
  }
  return wrap(<>
    {head}
    {!cible && !ranges && kpi}
    {pilulesEtat}{noteIllisibles}
    {ranges && etatCourant === 'retours' ? <h3 className="vrm-ebe-sous">{tr('ebe.v.partiels')}</h3> : null}
    {illisibles.length>0 && cible && <p role="status" style={{fontSize:12,color:E.muted}}>{tr('ebx.lectureIndisponibleAutresComptes', { v: illisibles.map(nomCompteEbay).join(', ') })}</p>}
    {/* (11 déc. nuit) Une vente ouverte depuis l'accueil eBay (« Envoyer cette vente ») : un lien pour revenir à toutes, rien d'autre au-dessus. */}
    {cible && (parEtat ? <button type="button" className="sb-lien" style={{minHeight:44,marginBottom:6}} onClick={onClearCible} data-ebv-toutes="">{tr('ebe.v.toutes')}</button> : <div className="ro-ebv-cible" style={{fontSize:12,marginBottom:10}}>{tr('emails.ref.commande')} {cible.id} <button type="button" onClick={onClearCible}>{tr('ebx.voirToutesCommandes')}</button></div>)}
    {cible && !orders.some(o=>String(o.orderId)===cible.id && (o._compte || 'principal')===cible.compte) && <div className="vrm-ebay-order" data-ebay-vente={cible.id} data-ebay-compte={cible.compte}><p style={{fontSize:12,color:E.muted}}>{tr('ebx.lectureDirecteCommande', { id: String(cible.id) })}</p><EbayCommande owner={AUTH.user?.id || 'installation'} key={cible.compte+':'+cible.id} order={{orderId:cible.id}} ouvrir compte={cible.compte} headers={enTeteSession} confirm={askConfirm} theme={C} costs={couts[JSON.stringify([cible.compte,cible.id])] || {}} onCosts={patch=>sauverCouts(cible.compte,cible.id,patch)}/></div>}
    {ranges || (parEtat && cible) ? null : <FiabiliteVentes partiel={illisibles.length>0} perimetre={tr('ebm.ventes.perimetre')} lignes={visibles.map(o=>{const b=bilanCommandeEbay(o,couts[JSON.stringify([o._compte||'principal',String(o.orderId)])]||{});return {incluse:String(o.orderPaymentStatus||'').toUpperCase()==='PAID',supporte:!!b.entry,achatConnu:b.achat!=null,prixConnu:b.vente!=null,valide:b.valid,fraisConfirmes:b.complet};})}/>}
    {!ranges&&!(parEtat&&cible)&&lu?.lignes&&<details className="vrm-suivi-comptes"><summary>{tr('ebx.ebaySynchronisationCompte')}</summary><p>{tr('ebx.ventesLuesToutesAnnonces')}</p>{lu.lignes.filter(x=>dansVueEbay({_compte:x.compte.ref},vue)).map(x=>{const photos=lectureAnnonces?.lignes?.find(y=>y.compte.ref===x.compte.ref);return <section key={x.compte.ref}><h4>{nomCompteEbay(x.compte)}</h4><p>{tr('ebx.ventes')} {etatSourceMemoire(x.ligne,'orders')} {tr('ebx.annonces')} {etatSourceMemoire(photos?.ligne,'items')}</p></section>;})}</details>}
    {!cible && !ranges && <FiltresVentes plateforme="ebay" value={filtre} onChange={setFiltre} search={recherche} onSearch={setRecherche} count={visibles.length} doneLabel="Expédiées"/>}
    {/* (24 déc., ebay-finitions2, point 36) Aucune vente et aucun filtre : pas de consigne de recherche, mais où elles arriveront et « Publier ». */}
    {!cible && !visibles.length && (Array.isArray(orders) && !orders.length && !recherche.trim() && filtre==='all' && !ranges
      ? <div className="vrm-ebay-empty" data-ebay-ventes-vide="premiere"><b>{tr('ebf2.ventes.vide')}</b><p>{tr('ebf2.ventes.vide.phrase')}</p><button type="button" className="sb-touche" style={{minHeight:44}} data-ebay-ventes-publier="" onClick={()=>{ publierEbayIci(); }}>{tr('ebf2.publier')}</button></div>
      : <div className="vrm-ebay-empty"><b>{tr('ebx.aucuneCommandeCetteSelection')}</b><p>{tr('ebx.essaieTitreAcheteurReference')}</p></div>)}
    <div style={{ background: E.card, border: `1px solid ${E.border}`, borderRadius: 14, overflow: 'hidden' }}>
      {/* (29 déc., revue) paginé comme la vue par état : 60 lignes, puis « Voir plus » (chaque ligne monte EbayCommande et sa facture). */}
      {visibles.slice(0, voirN).map((o, i) => {
        const li = (o.lineItems && o.lineItems[0]) || {};
        const img = photoCommande(o, annoncesDuCompte(o));
        const etat=etatCommandeEbay(o);
        const statut=libelleEtatEbay(etat);

        const coutsO = couts[JSON.stringify([o._compte || 'principal',String(o.orderId)])] || {};
        const bilanO = bilanCommandeEbay(o, coutsO);
        // (31 oct.) Prix d'achat inconnu : il se tape SUR la ligne (même écriture
        // que « Bénéfice de l'article » du détail : `costs.buyPrice`). eBay n'a
        // pas de liaison à un achat : seul le prix est proposé.
        const gestesEbay = bilanO.entry && bilanO.achat == null ? <CoutAchatVente surLigne onSaisir={p=>sauverCouts(o._compte || 'principal',o.orderId,{buyPrice:p})}/> : null;
        // (3 nov.) La frise de Vinted : Postée = commande « FULFILLED » lue chez eBay, Payée = argent LIBÉRÉ lu (src/friseSites.js).
        const pfE = preuvesFriseEbay(o);
        const fuE = pfE ? friseVenteFusion(friseVente(pfE), { geste: etat.peutExpedier }) : null;
        return <div className="vrm-ebay-order" data-ebay-vente={o.orderId} data-ebay-compte={o._compte || 'principal'} key={(o._compte || 'principal')+':'+(o.orderId || i)}><LigneVente gestes={gestesEbay} frise={fuE ? <Frise etapes={fuE} cle={'ebay' + (o._compte || 'principal') + o.orderId} className="vrm-fu-ligne-frise" label={tr('ventes.vente3')}/> : null} numerosArticle={(o.lineItems||[]).map(l=>numLigneEbay(o,l)).filter(Boolean)} plateforme="ebay" photo={img} titre={(li.title||'Commande')+(o.lineItems?.length>1?` · ${o.lineItems.length} articles`:'')} etat={statut} ton={etat.peutExpedier ? 'action' : ''}
          compte={compteVenteEbay(o, comptesEbay)} sous={o.creationDate && !isNaN(Date.parse(o.creationDate)) ? new Date(o.creationDate).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' }) : ''}
          etatNoeud={<><span className="vrm-ebay-sale-status" data-state={etat.peutExpedier?'pending':etat.expedie?'shipped':'neutral'} style={{display:'inline-flex',alignItems:'center',gap:5,padding:0,background:'transparent',boxShadow:'none',borderRadius:0,fontSize:'inherit',color:C.text,fontWeight:600}}><span aria-hidden="true" style={{width:7,height:7,borderRadius:999,flexShrink:0,display:'inline-block',background:etat.peutExpedier?C.warn:etat.expedie?(C.blue||C.accent):C.muted}}/>{statut}</span></>}
          meta={<>{ranges && etat.kind==='shipped' && sousEtatEnCours(o)==='enroute' && retenueEnCours(o) ? tr('ebe.v.enroute') : statut}{o.buyer?.username ? ` · ${o.buyer.username}` : ''}{o.lineItems?.length>1?' ' + tr('ebx.articles', { length: o.lineItems.length }):''}</>}
          montant={(() => { const r = recuLigneEbay(o); return r.eur == null ? '—' : euro(r.eur.toFixed(2), r.devise); })()} details={<><ParcoursAuthenticite order={o}/><EbayCommande owner={AUTH.user?.id || 'installation'} order={o} ouvrir={!!cible && cible.id===String(o.orderId) && cible.compte===(o._compte || 'principal')} achatLu={(()=>{ const n=numLigneEbay(o,(o.lineItems&&o.lineItems[0])||{}); return n?achatDuNumeroLu(n):null; })()} costs={couts[JSON.stringify([o._compte || 'principal',String(o.orderId)])] || {}} onCosts={patch=>sauverCouts(o._compte || 'principal',o.orderId,patch)} compte={o._compte || 'principal'} headers={enTeteSession} confirm={askConfirm} theme={C}/></>} suite={<FactureEbayVente plateforme="ebay" vente={o} deps={DEPS_FACTURE}/>}/></div>;

      })}
      {visibles.length > voirN ? <button type="button" className="sb-lien ebv-plus" onClick={() => setVoirN((n) => n + 60)} data-ebe-voir-plus="liste">{tr('ebe.voirPlus', { n: voirN, total: visibles.length })}</button> : null}
    </div>
    {listeRetours}
  </>);
}
// Une annonce eBay : résumé + détail DÉPLIABLE qui montre TOUTES les
// caractéristiques captées (specifics, catégorie, état, nb de photos, description).
// Julien veut voir que « tout est capté » ; c'est aussi la matière du
// remplissage complet à la republication. Lecture seule.
// (5 octobre) Elle porte aussi SON lien à une paire (le SKU `VRM-{n°}`), le geste
// « Relier à une paire » quand il manque, et « Faire une offre aux observateurs »
// quand eBay dit qu'il y a quelqu'un à qui l'envoyer. Rien ne part sans son clic,
// et ce qui engage (une offre) passe par une confirmation.
//   numero      : '' (pas reliée) ou le N° lu dans le SKU (`numDeSkuEbay`) ;
//   eligible    : true (eBay accepte une offre) · false · undefined (pas su) ;
//   paires      : ses paires en ligne (`useEbayPaires`) ; numsConnus : les N°
//                 connus de VRM ; titreDeNum : N° → titre ; pris : N° → annonce
//                 eBay qui le porte déjà (une paire, une annonce).
function EbayAnnonceCard({ v4 = false, ordi = false, it, first, onSaved, numero = '', surVinted = null, onVersVinted = null, eligible, paires = [], numsConnus = null, titreDeNum = null, pris = null, onSku, onOffre, compteNom = '',
  regle = null, bloquee = null, achat, onRegle, enLot = false, prixAffiche, nomCompteConfirm = '',onRelire, offreEnCours = null, ventesCat = null }) {
  const E = EBAY_SKIN;
  // (1er déc., agir-connecte-partout) Modifier, faire une offre, supprimer : seulement si eBay est connecté sur CE compte (la porte :
  // SON jeton, jamais l'extension). Sinon les gestes sont éteints d'avance, la ligne courte dessous ; voir l'annonce reste possible.
  const vE = usePeutAgirE('ebay', it._compte || 'principal', 'x');
  const pE = vE.ok ? {} : { 'data-agir': 'lecture', 'data-agir-site': 'ebay', 'data-agir-raison': vE.raison, 'aria-disabled': 'true' };
  // (14 nov., proposition 62) Toucher l'annonce (ou « … ») ouvre LA fiche de la paire (son N° lu dans SON SKU,
  // par identité) ; la fiche de l'annonce eBay (modifier, règle d'offre, supprimer…) y est rendue en haut.
  const flEb = attrsFicheLigne({ contexte: 'annonce', site: 'ebay', cle: 'e' + (it._compte || '') + ':' + (it.itemId || ''), nums: numero ? [String(numero)] : [], photo: typeof it.photo === 'string' ? it.photo : '', titre: it.title || '' });
  const open = useLigneIci(flEb['data-fiche-ligne']);
  const setOpen = () => { if (flEb['data-fiche-ligne']) ouvrirLigne({ cle: flEb['data-fiche-ligne'], contexte: 'annonce', site: 'ebay', nums: numero ? [String(numero)] : [], photo: typeof it.photo === 'string' ? it.photo : '', titre: it.title || '' }); };
  // ── RELIER À UNE PAIRE (action `sku`) ────────────────────────────────────
  const [relierOuvert, setRelierOuvert] = React.useState(false);
  const [numSaisi, setNumSaisi] = React.useState('');
  const [geste, setGeste] = React.useState('');   // '' · 'relier' · 'offre' : un envoi en cours
  const [info, setInfo] = React.useState('');      // le résultat du dernier geste, dit sur la carte
  // La couleur du message est FIXÉE par celui qui l'écrit (9 octobre) : 'ok'
  // (texte) pour un ✓ sans réserve, 'warn' pour tout le reste — jamais déduite
  // d'un « ✓ » en tête, jamais du vert, jamais du rouge (§7). null ⇒ l'ancienne
  // règle (✓ en tête), pour les gestes d'avant.
  const [infoTon, setInfoTon] = React.useState(null);
  const dire = (t, ton) => { setInfo(t); setInfoTon(ton || null); };
  // ── OFFRE AUX OBSERVATEURS (action `offre`) ──────────────────────────────
  const [offreOuverte, setOffreOuverte] = React.useState(false);
  const [remise, setRemise] = React.useState('10');
  const [mot, setMot] = React.useState('');
  // ── LA RÈGLE D'OFFRE (9 octobre) : c'est eBay qui accepte, au seuil fixé ──
  const [regleOuverte, setRegleOuverte] = React.useState(false);
  const [saisieA, setSaisieA] = React.useState('');
  const [saisieR, setSaisieR] = React.useState('');
  const [sousMoitieOk, setSousMoitieOk] = React.useState(false);
  const [envoiRegle, setEnvoiRegle] = React.useState('');      // '' · 'pose' · 'retrait'
  const envoiRef = React.useRef(false);                        // jamais deux envois, même sur un double clic
  const [regleSignal, setRegleSignal] = React.useState('');    // 'prix-change' · 'existante' : le panneau reste ouvert
  const prixCarte = prixAffiche != null ? prixAffiche : it.price;
  const prixBase = Number(String(prixCarte == null ? '' : prixCarte).replace(',', '.'));
  const remiseN = /^\d{1,2}$/.test(String(remise).trim()) ? parseInt(remise, 10) : NaN;
  const remiseOk = Number.isInteger(remiseN) && remiseN >= 5 && remiseN <= 50;
  const prixRemise = (isFinite(prixBase) && prixBase > 0 && remiseOk) ? Math.round(prixBase * (100 - remiseN)) / 100 : null;
  const eurE = (n) => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + '\u00a0€';
  // Les observateurs : `WatchCount` d'eBay. Les captures d'avant le rangeaient
  // sous `vues` (le mot était faux : ce sont des personnes qui SUIVENT
  // l'annonce, pas des vues). Absent ⇒ on ne donne pas de nombre.
  // (9 déc., lot espace-ebay) La règle vit dans src/ebay/espace.js (l'onglet eBay en fait le total) : une règle, un propriétaire.
  const obs = observateursAnnonce(it);
  const relier = async (brut) => {
    dire('');
    // « n125 » (l'écriture de ses titres) vaut 125, comme sur Leboncoin.
    const c = cleNum(brut);
    const n = (numsConnus && numsConnus.has(c)) ? c : c.replace(/^N[°O]?(?=\d)/, '');
    if (!NUM_OK.test(n)) { dire(tr('ebx.tapeNumeroArticle125')); return; }
    if (numsConnus && !numsConnus.has(n)) { dire(tr('ebx.aucunArticlePorteVrm', { n })); return; }
    if (pris && pris.has(n) && pris.get(n) !== String(it.itemId)) { dire(tr('ebx.articleDejaRelieAutre', { n })); return; }
    const tp = (titreDeNum && titreDeNum.get(n)) || '';
    const ok = await askConfirm({
      title: tr('ebx.relierCetteAnnonceEbay', { n }),
      desc: `eBay : « ${it.title || it.itemId} »\nVRM : ${tp ? `« ${tp} »` : tr('ebm.relier.article', { num: String(n) })}${numero && numero !== n ? '\n' + tr('ebm.relier.aujourdhui', { num: String(numero) }) : ''}\n\n` + tr('ebm.relier.sku', { num: String(n) }),
      ok: tr('ebm.ok.relier'), cancel: tr('rt.annuler'),
    });
    if (!ok) return;
    setGeste('relier');
    try {
      const { code, j: j0 } = await appelEbay({ action: 'sku', itemId: it.itemId, numero: n, ...corpsCompteEbay(it._compte) }); if (code === 0) throw new Error('reseau');
      const j = j0 || {};
      if (j && j.ok) { try { const fs = fichesPourEbay(); const ids = Object.keys(fs).filter((k) => fs[k] && cleNum(fs[k].numero) === cleNum(n)); if (ids.length === 1) noterLienEbay(it.itemId, ids[0], n, 'main'); } catch (_) {} dire(tr('ebx.relieeArticle', { n, sku: String(j.sku) })); setRelierOuvert(false); setNumSaisi(''); if (onSku) onSku(it.itemId, j.sku); }
      else dire(messageServeurEbay(j, { langue: langueCourante(), traduire: (k) => (aCleTr(k) ? tr(k) : null), repli: tr('ebm.relier.refus') }));
    } catch (_) { dire(tr('ebx.liaisonImpossibleReseauChange')); }
    setGeste('');
  };
  const envoyerOffre = async () => {
    dire('');
    if (!remiseOk) { dire(tr('ebx.remiseDoitEtreNombre')); return; }
    if (mot.length > 2000) { dire(tr('ebx.messageTropLong000')); return; }
    const prix = prixRemise != null ? eurE(prixRemise) : '';
    const ok = await askConfirm({
      title: tr('ebx.envoyerOffre', { remiseN }),
      desc: tr('ebx.personnesSuiventEbayRecevront', { v: it.title || it.itemId, v2: obs ? ` (${obs})` : '', v3: prix ? ' ' + tr('rea.aPrix', { prix }) : '' }),
      ok: tr('ebm.ok.envoyer'), cancel: tr('rt.annuler'),
    });
    if (!ok) return;
    setGeste('offre');
    try {
      // (23 nov.) Le prix VU part avec l'offre : la route relit celui d'eBay et refuse s'il a changé (§2.8).
      const corps = { action: 'offre', listingId: String(it.itemId), remise: remiseN, confirme: true, prixVu: prixBase > 0 ? prixBase.toFixed(2) : '', ...corpsCompteEbay(it._compte) };
      if (mot.trim()) corps.message = mot.trim();
      const { code, j: j0 } = await appelEbay(corps); if (code === 0) throw new Error('reseau');
      const j = j0 || {};
      if (j && j.ok) {
        const n = Number(j.envoyees) || 0;
        const aPrix = Number.isFinite(Number(j.prixOffre)) && Number(j.prixOffre) > 0 ? ' ' + tr('rea.aPrix', { prix: eurE(Number(j.prixOffre)) }) : '';   // (29 déc., revue) la préposition de SA langue
        dire(n ? tr('ebx.offreEnvoyeePersonneValable', { aPrix, remiseN, n: n }) : tr('ebx.offreEnvoyeeEbayValable', { aPrix, remiseN }));
        setOffreOuverte(false); if (onOffre) onOffre(it.itemId);
      } else dire(texteRefusEbay(j, 'rea.refus.offre'));   // (29 déc., revue) la phrase ET le geste, plus le texte brut du serveur
    } catch (_) { dire(tr('ebx.envoiImpossibleReseauRegarde')); }
    setGeste('');
  };
  // Les paires proposées : d'abord celles dont une PHOTO est exactement celle
  // de l'annonce eBay (une identité, §5) — jamais un classement par
  // ressemblance de titre. Sinon simplement par numéro.
  // ⚠️ (29 déc., revue) …calculées seulement quand « Relier » est OUVERT (et une fois par changement) : chaque carte refaisait,
  // à chaque rendu de la liste (chaque frappe de la recherche), un tri de toutes les annonces et une comparaison de chaque photo.
  const choix = React.useMemo(() => {
  if (!relierOuvert) return [];
  const photosEbay = new Set([it.photo, ...(((it.detail || {}).photos) || [])].filter(Boolean).map(String));
  const memePhoto = (p) => (p.photos || []).concat(p.cover ? [p.cover] : []).some((u) => photosEbay.has(String(u)));
  const qN = numSaisi.trim().toLowerCase();
  return paires
    // Une paire déjà reliée à une AUTRE annonce eBay n'est pas proposée (une
    // paire, une annonce) — la taper reste possible, et le refus le dit.
    .filter((p) => !(pris && pris.has(cleNum(p.num)) && pris.get(cleNum(p.num)) !== String(it.itemId)))
    .filter((p) => !qN || String(p.num).toLowerCase().startsWith(qN.replace(/^n[°o]?/, '')) || String(p.title || '').toLowerCase().includes(qN))
    .map((p) => ({ ...p, memePhoto: memePhoto(p) }))
    .sort((a, b) => (Number(b.memePhoto) - Number(a.memePhoto)) || triNum(b.num, a.num))
    .slice(0, 6);
  }, [relierOuvert, paires, pris, numSaisi, it.itemId, it.photo, it.detail]);
  const btnE = { border: `1px solid ${E.border}`, background: 'transparent', color: E.text, borderRadius: 12, padding: '8px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };
  // ── LA RÈGLE D'OFFRE (9 octobre) ─────────────────────────────────────────
  // Julien : « je veux juste définir une règle sur chaque annonce et à chaque
  // offre au-dessus ça accepte ». C'est eBay qui accepte, au seuil qu'il fixe :
  // VRM le pose sur SON clic (confirmation qui dit la conséquence), le retire
  // d'un clic, et dit ce qu'eBay a VRAIMENT gardé (la route relit après).
  const cleRegle = ((it && it._compte) || 'principal') + ':' + String(it.itemId);
  const et = regle;
  const prixVuN = Number.isFinite(prixBase) && prixBase > 0 ? Math.round(prixBase * 100) / 100 : null;
  // Le seuil RELU (connue, aucune, ou « offres-inconnues » : seuil lu, offres
  // activées ou non pas montré) — ce que le panneau montre et la garde porte.
  const seuilLu = !!(et && et.lu && (et.etat === 'connue' || et.etat === 'aucune' || (et.etat === 'pas-su' && et.raison === 'offres-inconnues')));
  const refuseLu = seuilLu ? et.lu.refuse : null;
  const aN = montantSaisi(saisieA), rN = montantSaisi(saisieR);
  const vSaisie = aN == null ? null : valideRegleOffre({ accepte: aN, refuse: rN == null ? undefined : rN, prix: prixVuN });
  const errSaisie = vSaisie && !vSaisie.ok ? vSaisie.err : '';
  const tropBas = !!(vSaisie && vSaisie.ok && seuilTropBas(vSaisie.accepte, prixVuN));
  const pctSaisi = vSaisie && vSaisie.ok && prixVuN ? Math.round(vSaisie.accepte / prixVuN * 100) : null;
  const sousAchat = !!(vSaisie && vSaisie.ok && typeof achat === 'number' && vSaisie.accepte < achat);
  const gesteBloque = !!bloquee || !!enLot;
  const peutEnregistrer = !!prixVuN && aN != null && !!vSaisie && vSaisie.ok && (!tropBas || sousMoitieOk) && !envoiRegle && !gesteBloque;
  const fmtMontant = (n) => (n == null ? '' : String(Math.round(Number(n) * 100) / 100).replace('.', ','));
  const ouvrirRegle = () => {
    const ouvrir = !regleOuverte;
    setRegleOuverte(ouvrir); setRelierOuvert(false); setOffreOuverte(false); if (ouvrir) setEdit(false); dire(''); setRegleSignal('');   // (29 déc., revue) un panneau à la fois : un seul plein
    if (ouvrir) {
      setSaisieA(et && et.etat === 'connue' ? fmtMontant(et.accepte) : (seuilLu && et.lu.accepte != null ? fmtMontant(et.lu.accepte) : ''));
      setSaisieR(refuseLu != null ? fmtMontant(refuseLu) : '');
      setSousMoitieOk(false);
    }
  };
  // Ce qu'eBay signale (avertissements), en clair.
  const avertissementsTexte = (res) => {
    const out = []; const errs = Array.isArray(res.erreurs) ? res.erreurs : [];
    const warns = errs.filter((e) => e && e.severite === 'Warning');
    if (warns.length) { for (const w of warns) out.push(String(w.code) === '21992' ? tr('ebm.regle.refusSaute') : tr('ebm.ebaySignale', { m: w.message || '' })); }
    else for (const a of (res.avertissements || [])) out.push(tr('ebm.ebaySignale', { m: a }));
    return out.join(' ');
  };
  const [relectureNecessaire,setRelectureNecessaire]=React.useState(false);
  const [lienEbayInfo, setLienEbayInfo] = React.useState(false);
  const appliquerIssue = (res, gesteFait, X) => {
    const L=res.lecture;setRelectureNecessaire(!!res.nonNote || L?.lu===false);
    // L'état local de la carte : la MÊME règle que le geste groupé (§11).
    const loc = localApresRegle(res);
    if (onRegle && (loc.entree !== undefined || loc.prix !== undefined)) onRegle(cleRegle, loc.entree, loc.prix);
    setLienEbayInfo(false);
    if (res.issue === 'ok') {
      let t = res.inchange ? tr('ebm.regle.dejaLa')
        : (gesteFait === 'retrait' ? tr('ebm.regle.retiree')
          : tr('ebm.regle.accepteDes', { montant: eurEbay(L && L.accepte != null ? L.accepte : X) }) + (L && L.refuse != null ? ' ' + tr('ebm.regle.refusSous', { montant: eurEbay(L.refuse) }) : ''));
      let ton = 'ok';
      const av = avertissementsTexte(res);
      if (av) { t += ' ' + av; ton = 'warn'; }
      if (res.nonNote) { t = t.replace(/^✓\s*/, '') + ' ' + tr('ebm.regle.faitPasNote'); ton = 'warn'; }
      dire(t, ton); setRegleOuverte(false); return;
    }
    if(res.issue==='ecart' && L?.lu===false){dire(tr('ebx.regleConfirmeeDerniereObservation'),'warn');setRegleOuverte(false);return;}
    if (res.issue === 'ecart') {
      const t = (L && L.offresActives === true && L.accepte == null)
        ? tr('ebm.regle.sansMontant')
        : tr('ebm.regle.faitMontre', { etat: etatEnClair(L) });
      const av = avertissementsTexte(res);
      dire(t + (av ? ' ' + av : '') + (res.nonNote ? ' ' + tr('ebm.nonNote') : ''), 'warn'); setRegleOuverte(false); return;
    }
    if (res.issue === 'offres-inconnues') {
      // Relu : le montant est celui demandé ; eBay ne montre pas si les offres
      // sont activées. « Relire » rendrait la même chose : le geste est de
      // regarder l'annonce sur eBay.
      const av = avertissementsTexte(res);
      const seuilLu = L && L.accepte != null ? tr('ebm.regle.accepteDesCourt', { montant: eurEbay(L.accepte) }) + (L.refuse != null ? ' · ' + tr('ebm.regle.refuseSousCourt', { montant: eurEbay(L.refuse) }) : '') : etatEnClair(L);
      dire(tr('ebm.regle.faitSeuil', { seuil: seuilLu }) + (av ? ' ' + av : '') + (res.nonNote ? ' ' + tr('ebm.nonNote') : ''), 'warn');
      setLienEbayInfo(true); setRegleOuverte(false); return;
    }
    if (res.issue === 'non-relu') {
      dire(tr('ebx.ebayReponduFaitRelire'), 'warn'); setRegleOuverte(false); return;
    }
    if (res.issue === 'a-revoir') {
      if (res.reason === 'regle-changee' || res.reason === 'regle-existante') { dire(tr('ebx.ebayDejaRegleRemplacer', { v: etatEnClair(L), v2: eurEbay(X) }), 'warn'); setRegleSignal('existante'); }
      else { dire(res.msg || tr('ebx.reglePrixChangeEbay'), 'warn'); setRegleSignal(res.reason === 'prix-change' ? 'prix-change' : 'a-revoir'); }
      setSousMoitieOk(false);
      return;
    }
    if (res.issue === 'incertain') {
      dire(res.msg, 'warn'); setRegleOuverte(false); return;
    }
    dire(res.msg + (gesteFait === 'retrait' ? ' ' + tr('ebm.regle.retireSurEbay') : ''), 'warn');
    if (gesteFait === 'retrait') setLienEbayInfo(true);
  };
  const enregistrerRegle = async () => {
    if (envoiRef.current || !peutEnregistrer) return;
    envoiRef.current = true;
    try {
      const X = vSaisie.accepte;
      // `refuse` : un nombre s'il est saisi ; null si un refus LU a été effacé ;
      // ABSENT sinon (on ne retire jamais un refus qu'on n'a pas vu).
      let refuseCle;
      if (rN != null) refuseCle = vSaisie.refuse;
      else if (refuseLu != null) refuseCle = null;
      const titre = it.title || String(it.itemId);
      const lignes = [
        tr(nomCompteConfirm ? 'ebm.conf.carteCompte' : 'ebm.conf.carte', { titre, prix: eurEbay(prixVuN), compte: nomCompteConfirm, offre: eurEbay(X), suite: OFFRE_VEND_LA_PAIRE() }),
      ];
      if (typeof refuseCle === 'number') lignes.push(tr('ebm.conf.refus', { montant: eurEbay(refuseCle) }));
      else if (refuseCle === null && refuseLu != null) lignes.push(tr('ebm.conf.refusRetire', { montant: eurEbay(refuseLu) }));
      if (et && et.etat !== 'pas-su' && et.offresActives === false) lignes.push(tr('ebm.conf.offresActivees'));
      else if (!et || et.etat === 'pas-su' || et.offresActives == null) lignes.push(tr('ebm.conf.offresSiPas'));
      if (!numero) lignes.push(tr('ebm.conf.sansArticle') + ' ' + tr('ebm.conf.relierDabord'));
      if (sousAchat) lignes.push(tr('ebm.conf.sousAchat', { montant: eurEbay(achat) }));
      if (tropBas) lignes.push(tr('ebm.conf.pct', { pct: pctSaisi }));
      if (et && et.offresFaites > 0) lignes.push(texteOffresDejaFaites(1, 1));
      const ok = await askConfirm({ title: tr('ebx.ebayAccepteraSeulOffres', { v: eurEbay(X) }), desc: lignes.join('\n\n'), ok: tr('ebm.ok.poser'), cancel: tr('rt.annuler') });
      if (!ok) return;
      setEnvoiRegle('pose');
      const corps = { action: 'regleoffre', itemId: String(it.itemId), accepte: X };
      if (refuseCle !== undefined) corps.refuse = refuseCle;
      corps.prixVu = prixVuN;
      corps.attendu = attenduDe(et);
      if (tropBas && sousMoitieOk) corps.sousMoitie = true;
      corps.confirme = true;
      Object.assign(corps, corpsCompteEbay(it._compte));
      appliquerIssue(resultatRegleOffre(await appelEbay(corps)), 'pose', X);
    } finally { setEnvoiRegle(''); envoiRef.current = false; }
  };
  // Retirer : un clic, sans feuille — retirer rend la main, ça n'engage rien.
  const retirerRegle = async () => {
    if (envoiRef.current || enLot) return;
    envoiRef.current = true; setEnvoiRegle('retrait');
    try {
      appliquerIssue(resultatRegleOffre(await appelEbay({ action: 'regleoffre', itemId: String(it.itemId), accepte: null, refuse: null, confirme: true, ...corpsCompteEbay(it._compte) })), 'retrait', null);
    } finally { setEnvoiRegle(''); envoiRef.current = false; }
  };
  // ── MODIFIER L'ANNONCE (prix / stock) DEPUIS VRM, comme l'onglet Compte ────
  // Julien : « pouvoir modifier les annonces dans l'application ». Passe par
  // l'action serveur `revise` (Trading ReviseInventoryStatus) : ça change la
  // VRAIE annonce eBay. Geste explicite (✏️ → Enregistrer), jamais automatique.
  const [edit, setEdit] = React.useState(false);
  // ⚠️⚠️ (11 octobre, revue) Le champ Prix part du prix que la CARTE affiche
  // (`prixCarte` : relu chez eBay après une 409 « prix-change » ou un
  // changement de prix), jamais d'une copie figée de la liste. Il était
  // initialisé UNE fois sur `it.price` (90 €) : la carte disait 95 €, le champ
  // 90 — et changer le STOCK seul renvoyait 90 € à eBay, avec « ✓ Modifié sur
  // eBay ». `price` vaut `null` tant qu'il n'est pas TAPÉ : le champ montre
  // alors le prix de la carte, et le prix ne part pas (§11 : une source).
  const [price, setPrice] = React.useState(null);
  const champPrix = price != null ? price : (prixCarte == null || prixCarte === '' ? '' : String(prixCarte).replace('.', ','));
  const [qty, setQty] = React.useState(String(it.qty ?? ''));
  const descSimple=String(it.detail?.description || '').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&');
  const [titreEdite,setTitreEdite]=React.useState(it.title || '');
  const [descEditee,setDescEditee]=React.useState(descSimple);
  const refDescEbM=React.useRef(null);
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [msgTon, setMsgTon] = React.useState('ok');
  // (23 déc., lot ebay-bases) « Annuler » pendant DELAI_ANNULER_MS : renvoie l'avant (src/ebay/annulerModif.js), l'après attendu chez eBay.
  const [annuler, setAnnuler] = React.useState(null);
  React.useEffect(() => { if (!annuler) return undefined; const t = setTimeout(() => setAnnuler(null), DELAI_ANNULER_MS); return () => clearTimeout(t); }, [annuler]);
  const defaire = async () => {
    const a = annuler; setAnnuler(null);
    const r = a ? retourModif(a.avant, a.changes, { itemId: it.itemId, at: a.at }) : null;
    if (!r || !r.possible) { setMsg(tr('ebd.annuler.trop')); setMsgTon('warn'); return; }
    setSaving(true);
    const res = resultatReviseEbay(await appelEbay({ ...r.corps, ...corpsCompteEbay(it._compte) }));
    setSaving(false);
    if (res.etat === 'ok') { setMsg(tr('ebd.annule')); setMsgTon('ok'); if (onSaved) onSaved(); } else { setMsg(res.msg); setMsgTon('warn'); }
  };
  // Le prix TAPÉ, lu par la règle de toute saisie de montant (`montantSaisi`,
  // §11) : '' ⇒ null (on n'y touche pas) · un nombre · NaN (illisible).
  const prixTape = montantSaisi(price == null ? '' : price);
  // (11 octobre) Une saisie non vide qu'on ne sait pas lire (« 72 € », « 0 »)
  // ne vaut PAS « prix inchangé » : avant, rien ne partait et l'écran disait
  // « ✓ Modifié sur eBay » sur un prix qui n'avait pas bougé.
  const prixIllisible = prixTape !== null && !(prixTape > 0);
  // (9 octobre) Le prix ne part QUE s'il a changé (au centime) : changer le
  // stock seul ne touche pas la règle d'offre.
  const prixChange = Number.isFinite(prixTape) && prixTape > 0 && centsR(prixTape) !== centsR(prixBase);
  const enregistrer = async ({ avecTexte = false } = {}) => {
    setMsg('');
    if (prixIllisible) { setMsg(tr('ebx.prixEurosExempleEte')); setMsgTon('warn'); return false; }
    if (prixChange) { const g = prixCompatibleRegle(prixTape, et); if (!g.ok) { setMsg(g.msg); setMsgTon('warn'); return false; } }
    setSaving(true);
    // Trois issues (`resultatReviseEbay`) : une coupure n'est pas un refus.
    const changes={...(prixChange?{price:String(price).trim().replace(',','.')}:{}),...(qty!==String(it.qty ?? '')?{quantity:qty}:{})};
    if(!Object.keys(changes).length){setMsg(tr('ebx.aucuneModification'));setSaving(false);return false;}
    if(!await askConfirm({title:tr('ebx.modifierPrixStockEbay'),desc:`${it.title || it.itemId}${nomCompteConfirm?` · ${nomCompteConfirm}`:''}\n${prixChange?tr('ebm.modif.prix', { avant: prixCarte, apres: `${price} ${it.currency || it.detail?.currency || ''}` })+'\n':''}${'quantity' in changes?tr('ebm.modif.stock', { avant: it.qty ?? '—', apres: qty }):''}`,ok: tr('ebm.ok.modifier'),cancel: tr('rt.annuler')})){setSaving(false);return false;}
    const res=resultatReviseEbay(await appelEbay({action:'modifierannonce',itemId:it.itemId,...changes,expectedPrice:prixCarte,expectedQuantity:it.qty,confirme:true,...corpsCompteEbay(it._compte)}));
    if (res.etat === 'ok') {
      if (res.regleLecture !== undefined && onRegle) onRegle(cleRegle, res.regleLecture, prixChange ? prixTape : undefined);
      setMsg(res.msg || tr('ebx.modifieEbay')); setMsgTon(res.msg ? res.ton : 'ok'); if (!avecTexte) { setEdit(false); setPrice(null); } if (onSaved) onSaved();
      setAnnuler({ avant: { price: prixCarte, quantity: it.qty }, changes, at: Date.now() });
      setSaving(false);
      return { ok: true, prix: 'price' in changes ? changes.price : null, qty: 'quantity' in changes ? changes.quantity : null };
    }
    else { setMsg(res.msg); setMsgTon('warn'); }
    setSaving(false);
    return false;
  };
  const enregistrerTexte=async(apres=null)=>{   // `apres` : le prix et le stock qu'eBay vient d'accepter (enregistrés juste avant)
    const changes={};
    if(titreEdite!==(it.title || ''))changes.title=titreEdite;
    if(descEditee!==descSimple)changes.description=descEditee;
    if(!Object.keys(changes).length){setMsg(tr('ebx.aucuneModification'));return;}
    if(('price' in changes && !/^\d+(?:[,.]\d{1,2})?$/.test(price)) || ('quantity' in changes && !/^\d{1,6}$/.test(qty)) || ('title' in changes && !titreEdite.trim()) || ('description' in changes && !descEditee.trim())){setMsg(tr('ebx.verifieChampsModifies'));return;}
    if(!await askConfirm({title:tr('ebx.modifierTexteCetteAnnonce'),desc:`${it.title || it.itemId}\n${'price' in changes?tr('ebm.modif.prix', { avant: it.price, apres: `${price} ${it.currency || ''}` })+'\n':''}${'quantity' in changes?tr('ebm.modif.stock', { avant: it.qty ?? '—', apres: qty })+'\n':''}${'title' in changes?tr('ebm.modif.titre', { titre: titreEdite })+'\n':''}${'description' in changes?tr('ebm.modif.description'):''}`,ok: tr('ebm.ok.modifier'),cancel: tr('rt.annuler')}))return;
    setSaving(true);setMsg('');
    try{
      const {code,j}=await appelEbay({action:'modifierannonce',itemId:it.itemId,...corpsCompteEbay(it._compte),...changes,expectedPrice:apres&&apres.prix!=null?apres.prix:it.price,expectedQuantity:apres&&apres.qty!=null?apres.qty:it.qty,expectedTitle:it.title,confirme:true});if(!j)throw new Error('incertain');
      if(code>=200&&code<300 && j?.ok){setMsg(tr('ebx.modificationsAccepteesEbay'));setEdit(false);if(onSaved)onSaved();}else setMsg(messageServeurEbay(j, { langue: langueCourante(), traduire: (k) => (aCleTr(k) ? tr(k) : null), repli: tr('ebm.modif.refus') }));
    }catch(_){setMsg(tr('ebx.etatIncertainActualiseAnnonce'));}
    finally{setSaving(false);}
  };
  // ⚠️ (29 déc., revue) UN « Enregistrer », sous tous les champs : il envoie TOUT ce qui a changé. Avant, le plein n'envoyait que le
  // prix et le stock et fermait le panneau — un titre tapé était perdu sans un mot ; « Enregistrer le texte » était un 2e bouton.
  // Prix/stock d'abord (la garde de la règle d'offre, l'annulation possible), puis le texte, avec le prix que eBay a désormais.
  const texteChange = titreEdite !== (it.title || '') || descEditee !== descSimple;
  const prixStockChange = prixIllisible || prixChange || qty !== String(it.qty ?? '');
  const enregistrerTout = async () => {
    if (!texteChange) return enregistrer();
    if (!prixStockChange) return enregistrerTexte();
    const r = await enregistrer({ avecTexte: true });
    if (r && r.ok) await enregistrerTexte(r);
  };
  // (23 déc., capture de Julien) UN état « supprimée » : celui que la rangée du site lit aussi (src/ebay/annoncesRetirees.js).
  useAnnoncesEbayRetirees();
  const [supprimeeIci,setSupprimee]=React.useState(false);
  const supprimee = supprimeeIci || estAnnonceEbayRetiree(it.itemId);
  const remettre=async()=>{
    if(!numero)return;setSaving(true);setMsg('');
    let r=null;try{r=await remettreSurEbay({ site:'ebay', id:it.itemId, prix:it.price, titre:it.title, compte:it._compte }, numero, { appel:appelEbay, confirmer:askConfirm, corps:corpsCompteEbay, t:tr, euros:eurEbay });}catch(_){r={etat:'incertain',texte:tr('ebpar.incertain')};}
    setSaving(false);
    if(r&&r.etat==='ok'){oublierAnnonceEbayRetiree(it.itemId);setSupprimee(false);setMsg(r.texte||'');if(onSaved)onSaved();}
    else if(r&&r.texte)setMsg(r.texte);
  };
  const [photosOuvert,setPhotosOuvert]=React.useState(false);
  const [videoOuvert,setVideoOuvert]=React.useState(false);
  const [faqOuvert,setFaqOuvert]=React.useState(false);
  // (1er janv. 2027, v25-deux-sens) « Publier sur Vinted » : la feuille de l'écran (catégorie, état, ce qui manque), N° ou pas.
  const motVinted=surVinted==='oui'?tr('ebayVinted.deja'):'';
  const aVinted = !supprimee && surVinted === 'non' && !!onVersVinted;   // (1er janv. 2027) « Vinted » sur la rangée : seulement quand VRM SAIT qu'elle n'y est pas
  const publierVinted=()=>{
    const r=ficheVintedDepuisEbay({ ...it, supprimee }, numero);
    if(r.manque){setMsg(tr('ebayVinted.manque.'+r.manque));return;}
    if(surVinted==='oui'){setMsg(motVinted);return;}
    if(onVersVinted)onVersVinted(it);
  };
  const terminer=async()=>{
    if(!await askConfirm({title:tr('ebx.supprimerCetteAnnonceEbay'),desc:tr('ebx.termineeToutSuiteEbay', { v: it.title || it.itemId, v2: nomCompteConfirm?` · ${nomCompteConfirm}`:'' }),ok: tr('ebm.ok.supprimerEbay'),cancel: tr('rt.annuler'),danger:true,irreversible:true}))return;
    setSaving(true);setMsg('');try{const {code,j}=await appelEbay({action:'terminerannonce',itemId:it.itemId,...corpsCompteEbay(it._compte),confirme:true});if(!j)throw new Error('incertain');if(code>=200&&code<300 && j?.ok){noterAnnonceEbayRetiree(it.itemId);setMsg('');setSupprimee(true);setEdit(false);setPhotosOuvert(false);setVideoOuvert(false);setOffreOuverte(false);setRegleOuverte(false);if(onSaved)onSaved();}else setMsg(texteRefusEbay(j, 'rea.refus.action'));}catch(_){setMsg(tr('ebx.etatIncertainActualiseAnnonce'));}finally{setSaving(false);}
  };
  const inpE = { width: 92, boxSizing: 'border-box', border: `1px solid ${E.border}`, background: E.bg || E.card, color: E.text, borderRadius: 12, padding: '9px 10px', fontSize: 17, fontFamily: 'inherit' };
  const euro=p=>{if(p==null || String(p).trim()==='')return '—';const n=Number(p),c=it.currency || it.detail?.currency;return Number.isFinite(n)?prixEbayTexte(n,c):'';};
  const motSupprimee = supprimee ? tr('ebx.supprimee') : '';
  const j = (() => { const t = Date.parse(it.depuis || ''); return isNaN(t) ? null : Math.max(0, Math.round((Date.now() - t) / 86400000)); })();
  const url = it.url || (it.itemId ? lienItemEbay(it.itemId, it._compte) : null);
  const d = it.detail || {};
  const specs = (d.specifics && typeof d.specifics === 'object') ? Object.entries(d.specifics).filter(([, v]) => v != null && String(v).trim()) : [];
  const nb = Array.isArray(d.photos) ? d.photos.length : null;
  const desc = String(d.description || '').replace(/&lt;br&gt;|<br\s*\/?>/gi, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const chip = { fontSize: 11, color: E.text, background: E.card2, border: `1px solid ${E.border}`, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap' };
  // (16 nov.) Au téléphone, toucher la carte la fait MONTER à sa place (la même carte qu'Annonces · Vinted) : prix, jours
  // en ligne, observateurs lus par eBay, prix d'achat de SON N° (lu dans son SKU) ; « ⋯ » ouvre la fiche, comme avant.
  const avEb = attrsAvantSite({ site: 'ebay', id: (it._compte || '') + ':' + (it.itemId || ''), prix: euro(prixCarte), jours: supprimee ? null : j, observateurs: obs != null ? obs : null, num: numero, lien: url || '' });
  return (
    <div className="vrm-eb-carte sb-rangee-site" {...flEb} {...avEb} data-regle-envoi={envoiRegle || undefined} data-ouverte={open ? '1' : undefined}>
      {/* ── (6 nov., Julien : « eBay, c'est vraiment pas ouf ») LA CARTE : photo ·
          titre (2 lignes) · N° · prix ; UNE ligne d'état ; UN geste (« Relier »
          quand le lien manque) et « … » pour la fiche. « Pas reliée » n'est plus
          écrit en ambre sur chaque carte : le filtre « À relier » et la note sous
          la liste le disent UNE fois (§7). La règle d'offre, la suppression, la
          modification et l'offre aux observateurs vivent dans la fiche. ── */}
      {/* ⚠️ (10 déc. fin d'après-midi — « rangées d'Annonces en v4 : vraie vignette, prix avec €, « Relier » en pilule ») DANS L'ONGLET
          eBAY : la rangée v4 des ventes (vignette 64, « Modèle · taille », N° · jours · observateurs, le prix ÉCRIT avec sa monnaie),
          toute la rangée se touche (la fiche, comme avant) ; « Relier » est une pilule quand le lien manque. Mêmes data-*. */}
      {v4 ? (
        <div className="vrm-eb-tete ebe-a" data-ebe-annonce-v4="">
          <button type="button" className="ebv-ligne ebe-a-ligne" data-ebay-carte-ouvrir={it.itemId} aria-expanded={open} onClick={() => { if (basculerAvant(avEb['data-sb-avant-cle'])) return; setOpen((o) => !o); }}>
            <span className="ebv-c-article"><Natif.VignetteV4 src={typeof it.photo === 'string' ? it.photo : ''} alt="" taille={64}/>
              <span className="ebv-textes"><b className="ebv-titre">{Natif.titreTaille(it.title || '—', '')}</b>
                <small className="ebv-sous" data-relie={numero} data-ebay-etat={supprimee ? 'supprimee' : 'enligne'}>{[numero ? 'N° ' + numero : '', supprimee ? tr('ebx.supprimee') : j != null ? tr('ebe.a.jours', { n: j }) : '', obs ? tr('ebe.a.obs', { n: obs }) : '', compteNom].filter(Boolean).join(' · ')}</small></span></span>
            <span className="ebv-c-montant" data-ebay-prix={prixVuN != null ? prixVuN.toFixed(2) : ''}>{prixVuN != null ? formaterMontantEbay(prixVuN.toFixed(2), it.currency || (it.detail && it.detail.currency) || 'EUR') : '—'}</span>
          </button>
          {aVinted ? <Natif.Pilule className="ebe-a-vinted" onClick={publierVinted} libelle={`${tr('ebayVinted.publier')} : ${it.title || it.itemId}`} attrs={{ 'data-ebay-vers-vinted-rangee': it.itemId }}>{tr('ebayVinted.court')}</Natif.Pilule> : null}
          {!numero && !supprimee ? <Natif.Pilule className="ebe-a-relier" onClick={() => { setRelierOuvert((o) => !o); setOffreOuverte(false); setRegleOuverte(false); dire(''); }} libelle={`${tr('ebe.a.relier')} : ${it.title || it.itemId}`} attrs={{ 'data-relier-ouvrir': it.itemId, 'aria-expanded': relierOuvert }}>{tr('ebe.a.relier')}</Natif.Pilule> : null}
        </div>
      ) : ordi ? (
        // (26 déc., refonte de l'ordinateur) La rangée du TABLEAU (et la carte de la grille) : photo · titre, N° · état · observateurs · prix
        // avec SA monnaie · Relier, ⋯. Mêmes gestes, mêmes data-*.
        <div className="vrm-eb-tete ro-eba">
          <button type="button" className="vrm-eb-ouvrir" data-ebay-carte-ouvrir={it.itemId} aria-expanded={open} onClick={() => { if (basculerAvant(avEb['data-sb-avant-cle'])) return; setOpen((o) => !o); }}>
            <span className="ro-eba-photo"><PhotoVente src={it.photo} size={56} /></span>
            <span className="vrm-eb-texte">
              <span className="vrm-eb-titre">{it.title || tr('ebm.sansTitreParen')}</span>
              <span className="vrm-eb-meta" data-relie={numero} data-sku-douteux={!numero && skuEbayDouteux(it) ? String(it.sku) : undefined}>
                {numero ? <Numero n={numero} taille="petit" /> : null}
                <span>{[nb ? tr('ebx.photos', { n: nb }) : '', compteNom].filter(Boolean).join(' · ')}</span>
              </span>
            </span>
            <span className="ro-eba-etat" data-ebay-etat={supprimee ? 'supprimee' : 'enligne'}><i aria-hidden="true"/>{supprimee ? motSupprimee : tr('ebx.enligne').replace(/^./, (c) => c.toUpperCase())}{!supprimee && j != null ? <small>{/* (27 déc.) « En ligne » est déjà écrit devant : « 6 j », pas « En ligne en ligne · 6 j » */ tr('ebe.a.jours', { n: j }).split('·').pop().trim()}</small> : null}</span>
            <span className="ro-eba-obs">{obs != null ? <><Icon name="eye" size={14}/>{obs}</> : '—'}</span>
            <span className="vrm-eb-prix" data-ebay-prix={prixVuN != null ? prixVuN.toFixed(2) : ''}>{prixVuN != null ? formaterMontantEbay(prixVuN.toFixed(2), it.currency || (it.detail && it.detail.currency) || 'EUR') : euro(prixCarte)}</span>
          </button>
          <span className="vrm-eb-gestes">
            {aVinted ? <Bouton variante="secondaire" taille="petit" data-ebay-vers-vinted-rangee={it.itemId} aria-label={`${tr('ebayVinted.publier')} : ${it.title || it.itemId}`} onClick={publierVinted}>{tr('ebayVinted.court')}</Bouton> : null}
            {!numero && !supprimee && <Bouton variante="secondaire" taille="petit" data-relier-ouvrir={it.itemId} aria-label={tr('ebx.relierArticle', { v: it.title || it.itemId })} onClick={() => { setRelierOuvert((o) => !o); setOffreOuverte(false); setRegleOuverte(false); dire(''); }}>{tr('rg.relier-leboncoin.g')}</Bouton>}
            <Bouton variante="discret" taille="petit" icone="more" data-ebay-carte-plus={it.itemId} aria-expanded={open} aria-label={open ? tr('ebx.fermerFicheAnnonce') : tr('ebx.ficheAnnonceModifierRegle')} onClick={() => setOpen((o) => !o)} />
          </span>
        </div>
      ) : <div className={'vrm-eb-tete' + (aVinted && !numero ? ' a-vinted' : '')}>
        <button type="button" className="vrm-eb-ouvrir" data-ebay-carte-ouvrir={it.itemId} aria-expanded={open} onClick={() => { if (basculerAvant(avEb['data-sb-avant-cle'])) return; setOpen((o) => !o); }}
          /* (11 nov., lot accessibilité) Nommé par ce qu'il montre (titre, N°, état) ; ouvert/fermé : aria-expanded. */>
          <PhotoVente src={it.photo} size={56} />
          <span className="vrm-eb-texte">
            <span className="vrm-eb-titre">{motsInsecables(it.title || tr('ebm.sansTitreParen'))}</span>
            <span className="vrm-eb-meta" data-relie={numero} data-sku-douteux={!numero && skuEbayDouteux(it) ? String(it.sku) : undefined}>
              {numero ? <Numero n={numero} taille="petit" /> : null}
              <span className="vrm-eb-etat" data-ebay-etat={supprimee ? 'supprimee' : 'enligne'}>{/* (29 déc., « en raccord avec VRM ») la ligne grise d'Annonces · Vinted : « 74 j », le nombre de photos replié au téléphone (.ebv-photos) */}<span className="ebv-mot-enligne">{supprimee ? motSupprimee : (j != null ? tr('ebe.a.jours', { n: j }) : tr('ebx.enligne'))}</span>{nb ? <span className="ebv-photos">{' · ' + tr('ebx.photos', { n: nb })}</span> : null}{obs ? <><span className="ebt-obs-mots">{' · ' + tr('ebe.a.obs', { n: obs })}</span><span className="ebt-obs" hidden aria-hidden="true"><Icon name="eye" size={14}/>{obs}</span></> : null}{compteNom ? <span data-ebay-carte-compte="">{` · ${compteNom}`}</span> : null}</span>
            </span>
          </span>
        </button>
        <div className="vrm-eb-droite">
          <span className="vrm-eb-prix" data-ebay-prix={prixVuN != null ? prixVuN.toFixed(2) : ''}>{euro(prixCarte)}</span>
          <span className="vrm-eb-gestes">
            {aVinted ? <Bouton variante="secondaire" taille="petit" data-ebay-vers-vinted-rangee={it.itemId} aria-label={`${tr('ebayVinted.publier')} : ${it.title || it.itemId}`} onClick={publierVinted}>{tr('ebayVinted.court')}</Bouton> : null}
            {!numero && !supprimee && <Bouton variante="secondaire" taille="petit" data-relier-ouvrir={it.itemId} aria-label={tr('ebx.relierArticle', { v: it.title || it.itemId })} onClick={() => { setRelierOuvert((o) => !o); setOffreOuverte(false); setRegleOuverte(false); dire(''); }}>{tr('rg.relier-leboncoin.g')}</Bouton>}
            <Bouton variante="discret" taille="petit" icone="more" data-ebay-carte-plus={it.itemId} aria-expanded={open} aria-label={open ? tr('ebx.fermerFicheAnnonce') : tr('ebx.ficheAnnonceModifierRegle')} onClick={() => setOpen((o) => !o)} />
          </span>
        </div>
      </div>}
      {relierOuvert && (
        <div data-relier-panneau={it.itemId} className="vrm-eb-panneau" style={{ background: E.card2, borderRadius: 12, padding: '11px 12px' }}>
          <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 8 }}>{tr('rea.relier.court')}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: choix.length ? 2 : 0 }}>
            <input value={numSaisi} onChange={(e) => setNumSaisi(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') relier(numSaisi); }} data-relier-num={it.itemId}
              inputMode={clavierNum()} placeholder={tr('td.nArticle')} aria-label={tr('td.nArticle')} style={{ ...inpE, width: 140 }} />
            <button type="button" data-relier-valider={it.itemId} disabled={!!geste || !numSaisi.trim()} onClick={() => relier(numSaisi)} style={{ ...btnE, opacity: (geste || !numSaisi.trim()) ? 0.5 : 1 }}>{geste === 'relier' ? tr('prixPartout.envoi') : tr('rg.relier-leboncoin.g')}</button>
          </div>
          {choix.map((p) => (
            <button key={p.id} type="button" data-relier-paire={p.num} disabled={!!geste} onClick={() => relier(p.num)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', border: `1px solid ${E.border}`, borderRadius: 12, background: E.card, padding: '7px 9px', marginTop: 6, cursor: 'pointer', fontFamily: 'inherit' }}>
              <PhotoVente src={p.cover || (p.photos || [])[0]} size={38} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: E.text }}>N°{'\u00a0'}{p.num}{p.memePhoto ? <span style={{ color: E.accentSoft, fontWeight: 600 }}> {tr('ebx.memePhoto')}</span> : null}</span>
                <span style={{ display: 'block', fontSize: 12, color: E.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title || '—'}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {info && <div data-ebay-info={it.itemId} data-ebay-info-ton={infoTon || (/^✓/.test(info) ? 'ok' : 'warn')} {...((infoTon ? infoTon === 'ok' : /^✓/.test(info)) ? { 'data-acc-apres': 'offre.ebay' } : { 'data-acc-echec': 'offre.ebay' })} style={{ fontSize: 12, color: (infoTon ? infoTon === 'ok' : /^✓/.test(info)) ? E.text : E.warn, margin: '0 16px 11px', lineHeight: 1.45 }}>{info}{lienEbayInfo && url ? <> <a href={url} target="_blank" rel="noreferrer" style={{ color: E.accentSoft, fontWeight: 700 }}>{tr('alertesEbay.voir')}</a></> : null}</div>}
      {open && (<DansFiche cle={flEb['data-fiche-ligne']} place="contexte" seulementFiche>
        <div className="vrm-eb-fiche" data-ebay-fiche={it.itemId}>
          {/* La référence VRM d'une annonce « à vérifier » : dite ICI, sur la fiche
              de cette annonce — plus en ambre sur la liste (§7). */}
          {!numero && skuEbayDouteux(it) && <div className="vrm-eb-regle" data-ebay-sku-douteux-fiche={String(it.sku)}>{tr('ebx.referenceDouteuseCompteeTouche', { sku: String(it.sku) })}</div>}
          {!supprimee && et && (() => {
        const age = ageRegleJ(et), vieille = regleVieille(et);
        // (23 déc., capture de Julien) Une règle lue il y a plus de 24 h n'est plus dite comme actuelle : « à confirmer » (comme « en ligne »).
        const aConfirmer = et.etat === 'connue' && Number(et.lueA) > 0 && Date.now() - Number(et.lueA) > 86400000;
        const attrs = { 'data-regle-offre-ligne': it.itemId, 'data-regle-offre': et.etat };
        if (et.etat === 'connue') { attrs['data-regle-accepte'] = Number(et.accepte).toFixed(2); attrs['data-regle-refuse'] = et.refuse != null ? Number(et.refuse).toFixed(2) : ''; if (vieille) attrs['data-regle-age'] = String(age); }
        if (et.etat === 'pas-su') attrs['data-regle-raison'] = et.raison;
        if (bloquee) attrs['data-regle-bloquee'] = bloquee.k;
        // (11 octobre, revue — tour 3) « Seuil relu, offres activées ou non pas
        // montré » ne ressemble plus à « jamais lue » : la carte dit le seuil que
        // eBay MONTRE (relu, ce n'est pas une donnée périmée) et donne SON geste,
        // le lien vers l'annonce — deux cartes « — » identiques ne disaient pas
        // laquelle regarder, et la ligne du haut n'avait pas de lien.
        const seuilMontre = et.etat === 'pas-su' && et.raison === 'offres-inconnues' && et.lu && et.lu.accepte != null;
        if (seuilMontre) attrs['data-regle-seuil-lu'] = Number(et.lu.accepte).toFixed(2);
        const montant = et.etat === 'connue'
          ? <>{tr('ebx.ebayAccepte')} <b style={{ color: E.text }}>{eurEbay(et.accepte)}</b>{et.refuse != null ? <>{' '}{tr('ebx.refuseSous', { eurEbay: eurEbay(et.refuse) })}</> : null}{aConfirmer ? <span data-regle-a-confirmer={String(age)}>{` · ${tr('ebfi.regle.aConfirmer')}`}</span> : ''}</>
          : (et.etat === 'aucune' && et.refuse != null && et.offresActives === true ? <>{tr('ebx.ebayRefuseSous', { eurEbay: eurEbay(et.refuse) })}</>
            : (seuilMontre ? <>{tr('ebx.ebayMontreSeuil')} {eurEbay(et.lu.accepte)} {tr('ebx.activeesNonMontre')}{url ? <> · <a href={url} target="_blank" rel="noreferrer" data-regle-offres-inconnues-lien={it.itemId} onClick={(ev) => ev.stopPropagation()} style={{ color: E.accentSoft, fontWeight: 700, textDecoration: 'none' }}>{tr('alertesEbay.voir')}</a></> : null}</>
              : (et.etat === 'pas-su' ? '—' : null)));
        const btnR = { ...btnE, border: 'none', background: 'transparent', color: E.accentSoft, padding: '6px 2px', fontSize: 13, fontWeight: 700, opacity: (gesteBloque || envoiRegle) ? 0.45 : 1, cursor: (gesteBloque || envoiRegle) ? 'default' : 'pointer' };
        return (
          <div {...attrs} className="vrm-eb-regle">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: (montant === '—' || montant == null) ? 'nowrap' : 'wrap' }}>
              {montant != null && <span style={{ minWidth: 0 }}>{tr('ebx.offres', { montant })}</span>}
              {et.etat === 'connue'
                ? <button type="button" data-regle-modifier={it.itemId} disabled={gesteBloque || !!envoiRegle} onClick={ouvrirRegle} style={btnR}>{tr('ebfi.regle.changer')}</button>
                : <button type="button" data-regle-ouvrir={it.itemId} disabled={gesteBloque || !!envoiRegle} onClick={ouvrirRegle} style={{ ...btnR, whiteSpace: 'nowrap' }}>{tr('ebx.definirRegle')}</button>}
              {onRelire && (relectureNecessaire || aConfirmer) && <button type="button" data-ebay-regle-relire-carte={it.itemId} onClick={async()=>{await onRelire();setRelectureNecessaire(false);}} style={btnR}>{tr('ebfi.regle.verifier')}</button>}
              {bloquee && regleEngage(et) && <button type="button" data-regle-retirer-direct={it.itemId} disabled={!!envoiRegle || enLot} onClick={retirerRegle} style={{ ...btnR, opacity: (envoiRegle || enLot) ? 0.45 : 1, cursor: (envoiRegle || enLot) ? 'default' : 'pointer' }}>{envoiRegle === 'retrait' ? tr('prixPartout.envoi') : tr('protp.regle.eteindre')}</button>}
            </div>
            {bloquee && bloquee.t && <div data-regle-bloquee-texte={bloquee.k} style={{ fontSize: 12, color: E.warn, marginTop: 4 }}>{bloquee.t}</div>}
          </div>
        );
      })()}
      {regleOuverte && !edit && et && (
        <div data-regle-panneau={it.itemId} data-acc-pendant={envoiRegle ? 'offre.ebay' : undefined} {...(regleSignal === 'prix-change' ? { 'data-regle-prix-change': '1' } : {})} {...(regleSignal === 'existante' ? { 'data-regle-existante': '1' } : {})}
          style={{ margin: '0 0 12px', background: E.card2, borderRadius: 12, padding: '11px 12px' }}>
          <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 8 }}>
            <span data-acc-avant="offre.ebay">{prixVuN ? <>{tr('ebx.prixAnnonce')} <b style={{ color: E.text }}>{eurEbay(prixVuN)}</b>. </> : null}{tr('rea.regle.court')} <Pourquoi titre={tr('rea.regle.court')}>{tr('ebx.offreMontantEbayAccepte')} {tr('acc.offre.ebay.pas')}</Pourquoi></span>
            {et.etat === 'pas-su' && et.raison === 'offres-inconnues' && et.lu
              ? <span data-regle-panneau-offres-inconnues={it.itemId}>{' ' + tr('ebm.carte.seuilInconnu', { des: et.lu.accepte != null ? ' ' + tr('ebm.carte.des', { montant: eurEbay(et.lu.accepte) }) : '', refus: et.lu.refuse != null ? ' ' + tr('ebm.carte.refusParen', { montant: eurEbay(et.lu.refuse) }) : '' })}</span>
              : (et.etat === 'pas-su' ? ' ' + tr('ebx.regleActuelleLueRemplace') : '')}
          </div>
          {!prixVuN && <div style={{ fontSize: 12, color: E.warn, marginBottom: 8 }}>{tr('ebx.prixAnnonceRouvreEcran')}</div>}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <label style={{ fontSize: 12, color: E.muted, flex: '1 1 150px', minWidth: 0 }}>{tr('ebx.accepterOffres')}<br />
              <input value={saisieA} onChange={(e) => { setSaisieA(e.target.value); setSousMoitieOk(false); }} inputMode="decimal" placeholder={tr('td.montant')} data-regle-saisie-accepte={it.itemId} style={{ ...inpE, width: '100%', maxWidth: 160 }} /></label>
            <label style={{ fontSize: 12, color: E.muted, flex: '1 1 150px', minWidth: 0 }}>{tr('ebx.refuserOffresSousFacultatif')}<br />
              <input value={saisieR} onChange={(e) => setSaisieR(e.target.value)} inputMode="decimal" placeholder={tr('td.montant')} data-regle-saisie-refuse={it.itemId} style={{ ...inpE, width: '100%', maxWidth: 160 }} /></label>
          </div>
          {errSaisie && <div data-regle-erreur={it.itemId} style={{ fontSize: 12, color: E.warn, marginTop: 6 }}>{errSaisie}</div>}
          {tropBas && (
            <label data-regle-sous-moitie={it.itemId} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12, color: E.warn, marginTop: 8, lineHeight: 1.4, cursor: 'pointer' }}>
              <input type="checkbox" checked={sousMoitieOk} onChange={(e) => setSousMoitieOk(e.target.checked)} style={{ marginTop: 2 }} />
              <span>{tr('ebx.fixeVolontairementPrixAnnonce', { eurEbay: eurEbay(vSaisie.accepte), pctSaisi })}</span>
            </label>
          )}
          {typeof achat === 'number' && (sousAchat
            ? <div data-regle-achat="sous" data-regle-sous-achat={it.itemId} style={{ fontSize: 12, color: E.warn, marginTop: 6, lineHeight: 1.45 }}>{tr('ebx.sousPrixAchatAvant', { eurEbay: eurEbay(achat) })}</div>
            : <div data-regle-achat="connu" style={{ fontSize: 12, color: E.muted, marginTop: 6 }}>{tr('ebx.prixAchat', { eurEbay: eurEbay(achat) })}</div>)}
          {achat === null && <div data-regle-achat="pas-saisi" style={{ fontSize: 12, color: E.muted, marginTop: 6 }}>{tr('ebx.prixAchatSaisiVinted')}</div>}
          {et.offresFaites > 0 && <div data-regle-offres-faites={et.offresFaites} style={{ fontSize: 12, color: E.muted, marginTop: 6, lineHeight: 1.45 }}>{tr('ebx.dejaOffreAtteintMontant', { n: et.offresFaites })}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <BoutonNatif variante="plein" ajuste indisponible={!peutEnregistrer} onClick={enregistrerRegle} attrs={{ 'data-regle-enregistrer': it.itemId, disabled: !!(!peutEnregistrer) }}>{envoiRegle === 'pose' ? tr('prixPartout.envoi') : tr('ebx.enregistrerRegle')}</BoutonNatif>
            <button className="vrm-b vrm-b-discret" type="button" data-regle-annuler={it.itemId} onClick={() => { setRegleOuverte(false); setRegleSignal(''); }} style={{ ...btnE, color: E.muted }}>{tr('dec.annuler')}</button>
            {et.lu && (et.lu.accepte != null || et.lu.refuse != null) && <button type="button" data-regle-retirer={it.itemId} disabled={!!envoiRegle || enLot} onClick={retirerRegle} style={{ ...btnE, opacity: (envoiRegle || enLot) ? 0.45 : 1 }}>{envoiRegle === 'retrait' ? tr('prixPartout.envoi') : tr('protp.regle.eteindre')}</button>}
          </div>
        </div>
      )}
          {/* (9 déc., ebay-photos-sante) La santé de l'annonce : chaque fait lu chez eBay, chaque point faible ouvre SON geste. */}
          {!supprimee && <SanteAnnonceEbay it={it} lien={url || ''} ventes={ventesCat} appel={appelEbay} corpsCompte={corpsCompteEbay(it._compte)} confirm={askConfirm} nomCompte={nomCompteConfirm} Bouton={Bouton} desactive={!vE.ok}
            onGeste={(g) => { if (g === 'photos') { setEdit(false); setPhotosOuvert(true); } else { setEdit(true); setRegleOuverte(false); setOffreOuverte(false); setRelierOuvert(false); setMsg(''); setPrice(null); setQty(String(it.qty ?? '')); setTitreEdite(it.title || ''); setDescEditee(descSimple); } }}/>}
          {/* (23 déc., capture de Julien) SUPPRIMÉE D'eBAY : un ÉTAT, dit une fois (ni bouton mort, ni seconde phrase) ; plus aucun geste
              d'une annonce vivante (modifier, photos, vidéo, offres) ; restent « Remettre en vente » (SON clic) et « Changer l'article relié ». */}
          {supprimee && !edit ? (
            <div className="vrm-eb-fiche-gestes" data-ebay-fiche-supprimee={it.itemId}>
              <span className="vrm-eb-etat-ligne" data-ebay-etat-ligne="supprimee" style={{ flexBasis: '100%', fontSize: 14, fontWeight: 600, color: E.text }}>{tr('ebfi.etat.supprimee')}</span>
              {numero ? <Bouton variante="secondaire" taille="petit" icone="restore" data-ebay-remettre={it.itemId} disabled={saving || !vE.ok} {...pE} onClick={remettre}>{tr('ebfi.remettre')}</Bouton> : null}
              <Bouton variante="discret" taille="petit" icone="link" data-relier-changer={it.itemId} onClick={() => { setRelierOuvert((o) => !o); setOffreOuverte(false); setRegleOuverte(false); dire(''); }}>{numero ? tr('ebx.changerArticleRelie') : tr('ebe.a.relier')}</Bouton>
              {vE.ok ? null : <PasConnecteeE verdict={vE} attrs={{ style: { flexBasis: '100%' } }}/>}
            </div>
          ) : !edit ? (
            <div className="vrm-eb-fiche-gestes">
              <Bouton variante="secondaire" taille="petit" icone="pencil" data-ebay-revise-ouvrir={it.itemId} disabled={supprimee || !vE.ok} {...pE} onClick={() => { setEdit(true);setRegleOuverte(false);setOffreOuverte(false);setRelierOuvert(false);setMsg('');setPrice(null);setQty(String(it.qty ?? ''));setTitreEdite(it.title || '');setDescEditee(descSimple); }}>{tr('adist.g.modifier')}</Bouton>
              {eligible === true && offreEnCours && <span data-offre-en-cours={it.itemId} style={{ fontSize: 13, color: E.muted, alignSelf: 'center' }}>{tr('ebaySeries.offres.enCours', { date: dateTr(offreEnCours.jusqua, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) })}</span>}
              {eligible === true && !offreEnCours && <Bouton variante="secondaire" taille="petit" data-offre-ouvrir={it.itemId} disabled={!vE.ok} {...pE} onClick={() => { setOffreOuverte((o) => !o); setEdit(false); setRelierOuvert(false); setRegleOuverte(false); dire(''); }} aria-label={obs ? tr('ebx.faireOffreObservateur', { n: obs }) : tr('ebx.faireOffreObservateurs')}>{obs ? tr('ebx.offreObservateur', { n: obs }) : tr('rf.geste.observateurs')}</Bouton>}
              {/* Le lien se change ici (la confirmation dit « tu pourras la
                  changer ») ; il ne s'affiche en façade que quand il MANQUE. */}
              {/* (4 déc., F2) Les photos de l'annonce en ligne : retirer, mettre en premier, ajouter (src/ebay/PhotosAnnonce.jsx). */}
              <Bouton variante="secondaire" taille="petit" icone="camera" data-ebay-photos-ouvrir={it.itemId} disabled={supprimee} aria-expanded={photosOuvert} onClick={() => setPhotosOuvert((o) => !o)}>{nb != null ? tr('ebayPhotos.ouvrir', { n: nb }) : tr('ebayPhotos.ouvrirSans')}</Bouton>
              <Bouton variante="secondaire" taille="petit" icone="play" data-ebay-video-ouvrir={it.itemId} disabled={supprimee} aria-expanded={videoOuvert} onClick={() => setVideoOuvert((o) => !o)}>{tr('ebayVideo.ouvrir')}</Bouton>
              <Bouton variante="secondaire" taille="petit" icone="chat" data-ebay-faq-ouvrir={it.itemId} disabled={supprimee} aria-expanded={faqOuvert} onClick={() => setFaqOuvert((o) => !o)}>{tr('ebayFaq.ouvrir')}</Bouton>
              {/* (23 déc., lot idees-dix) eBay → Vinted : même N°, sur SON toucher ; « déjà sur Vinted » dit, jamais deux fois. */}
              <Bouton variante="secondaire" taille="petit" icone="sites" data-ebay-vers-vinted={it.itemId} data-ebay-vers-vinted-etat={surVinted || 'pas-su'} disabled={supprimee || surVinted === 'oui'} title={motVinted || undefined} onClick={publierVinted}>{surVinted === 'oui' ? tr('ebayVinted.dejaCourt') : tr('ebayVinted.publier')}</Bouton>
              {numero && <Bouton variante="discret" taille="petit" icone="link" data-relier-changer={it.itemId} onClick={() => { setRelierOuvert((o) => !o); setOffreOuverte(false); setRegleOuverte(false); dire(''); }}>{tr('ebx.changerArticleRelie')}</Bouton>}
              {url && <Bouton variante="discret" taille="petit" href={url} target="_blank" rel="noreferrer">{tr('alertesEbay.voir')}</Bouton>}
              {/* (26 octobre) Julien : « sur eBay je veux pouvoir supprimer les annonces ».
                  Dans la fiche (6 nov.), toujours derrière la confirmation « sans retour ». */}
              <Bouton variante="danger" taille="petit" icone="trash" data-ebay-supprimer={it.itemId} disabled={saving || !vE.ok} {...pE} onClick={terminer}>{tr('ebx.supprimerEbay')}</Bouton>
              {vE.ok ? null : <PasConnecteeE verdict={vE} attrs={{ style: { flexBasis: '100%' } }}/>}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label style={{ fontSize: 12, color: E.muted }}>{tr('accueil.nav.prix')} {it.currency || it.detail?.currency || '—'}<br /><input value={champPrix} onChange={e => setPrice(e.target.value)} inputMode="decimal" data-ebay-revise-prix={it.itemId} style={inpE} /></label>
              <label style={{ fontSize: 12, color: E.muted }}>{tr('loupe.num.stock')}<br /><input value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" data-ebay-revise-stock={it.itemId} style={{ ...inpE, width: 72 }} /></label>
              <label style={{fontSize:12,color:E.muted,flex:'1 1 100%'}}>{tr('rt.ac.f.titre')}<input aria-label={tr('td.titreAnnonceEbay')} maxLength={80} value={titreEdite} onChange={e=>setTitreEdite(e.target.value)} style={{...inpE,width:'100%',marginTop:4}}/></label>
              <label style={{fontSize:12,color:E.muted,flex:'1 1 100%'}}>{tr('rt.ac.f.description')}<ChipsModeles valeur={descEditee} surChange={setDescEditee} champ={refDescEbM} vars={{ titre:titreEdite, numero, prix:Number(it.price) }}/><textarea ref={refDescEbM} aria-label={tr('td.descriptionAnnonceEbay')} value={descEditee} onChange={e=>setDescEditee(e.target.value)} rows={4} style={{...inpE,width:'100%',marginTop:4}}/></label>
              <BoutonNatif variante="plein" ajuste indisponible={saving} onClick={enregistrerTout} attrs={{ 'data-ebay-revise-enregistrer': it.itemId, 'data-ebay-revise-tout': texteChange ? (prixStockChange ? 'tout' : 'texte') : 'prix', disabled: !!(saving) }}>{saving ? tr('prixPartout.envoi') : tr('rt.note.ok')}</BoutonNatif>
              <button className="vrm-b vrm-b-discret" type="button" onClick={() => { setEdit(false); setMsg(''); }} style={{ border: `1px solid ${E.border}`, background: 'transparent', color: E.muted, borderRadius: 12, padding: '10px 12px', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{tr('dec.annuler')}</button>
            </div>
          )}
          {faqOuvert && !edit && !supprimee && <React.Suspense fallback={null}><FaqAnnonceEbay it={it} Bouton={Bouton} appel={appelEbay} confirm={askConfirm} corpsCompte={corpsCompteEbay(it._compte)} nomCompte={nomCompteConfirm} onFait={() => { if (onSaved) onSaved(); }}/></React.Suspense>}
          {videoOuvert && !edit && !supprimee && <React.Suspense fallback={null}><VideoAnnonceEbay it={it} Bouton={Bouton} appel={appelEbay} confirm={askConfirm} corpsCompte={corpsCompteEbay(it._compte)} nomCompte={nomCompteConfirm} marche={marcheEbayDeRef(it._compte)}/></React.Suspense>}
          {photosOuvert && !edit && !supprimee && <PhotosAnnonceEbay it={it} Bouton={Bouton} appel={appelEbay} confirm={askConfirm} corpsCompte={corpsCompteEbay(it._compte)} nomCompte={nomCompteConfirm} onFait={() => { if (onSaved) onSaved(); }}/>}
          {offreOuverte && !edit && eligible === true && !offreEnCours && (
        <div data-offre-panneau={it.itemId} style={{ margin: '10px 0 0', background: E.card2, borderRadius: 12, padding: '11px 12px' }}>
          <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 8 }}>{tr('rea.offre.court')} <Pourquoi titre={tr('rea.offre.court')}>{tr('ebx.envoyeeCeuxSuiventAnnonce')}</Pourquoi></div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <label style={{ fontSize: 12, color: E.muted }}>{tr('ebx.remise')}<br /><input value={remise} onChange={(e) => setRemise(e.target.value)} inputMode="numeric" data-offre-remise={it.itemId} style={{ ...inpE, width: 76 }} /></label>
            <div style={{ fontSize: 13, color: E.muted, paddingBottom: 10 }}>{tr('ebx.soit')} <b data-offre-prix={prixRemise != null ? prixRemise.toFixed(2) : ''} style={{ color: E.text, fontSize: 15 }}>{prixRemise != null ? eurE(prixRemise) : '—'}</b>{isFinite(prixBase) && prixBase > 0 ? <>{' '}{tr('ebx.lieu', { eurE: eurE(prixBase) })}</> : null}</div>
          </div>
          {!remiseOk && <div style={{ fontSize: 12, color: E.warn, marginTop: 6 }}>{tr('ebaySeries.offres.remiseErr')}</div>}
          {/* (9 octobre) La règle d'offre ne joue pas sur une offre qu'il ENVOIE. */}
          {et && et.etat === 'connue' && prixRemise != null && prixRemise < et.accepte && (
            <div data-offre-sous-regle={it.itemId} style={{ fontSize: 12, color: E.warn, marginTop: 6, lineHeight: 1.45 }}>{tr('ebx.sousRegleOffreAccepte', { eurEbay: eurEbay(et.accepte), eurEbay2: eurEbay(prixRemise) })}</div>
          )}
          <textarea value={mot} onChange={(e) => setMot(e.target.value)} maxLength={2000} rows={2} placeholder={tr('td.messageFacultatif')} data-offre-message={it.itemId}
            style={{ ...inpE, width: '100%', marginTop: 9, resize: 'vertical', lineHeight: 1.45 }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 9, flexWrap: 'wrap' }}>
            <BoutonNatif variante="plein" ajuste indisponible={!!geste || !remiseOk} onClick={envoyerOffre} attrs={{ 'data-offre-envoyer': it.itemId, disabled: !!(!!geste || !remiseOk) }}>{geste === 'offre' ? tr('prixPartout.envoi') : tr('ebx.envoyerOffre2')}</BoutonNatif>
            <button className="vrm-b vrm-b-discret" type="button" onClick={() => setOffreOuverte(false)} style={{ ...btnE, color: E.muted }}>{tr('dec.annuler')}</button>
          </div>
        </div>
      )}
          {/* (9 octobre) Une règle d'offre connue : le nouveau prix la touche peut-être. */}
          {edit && et && et.etat === 'connue' && prixChange && (
            <div data-regle-rappel={it.itemId} style={{ fontSize: 12, color: E.muted, marginTop: 7, lineHeight: 1.45 }}>{tr('ebx.regleEbayAccepteNouveau', { eurEbay: eurEbay(et.accepte), v: Math.round(et.accepte / prixTape * 100) })}</div>
          )}
          {/* Couleur FIXÉE (9 octobre) : jamais le vert ni le rouge (§7). */}
          {msg && <div data-ebay-revise-msg={it.itemId} data-ebay-revise-ton={msgTon} style={{ fontSize: 12, color: msgTon === 'ok' ? E.text : E.warn, marginTop: 7, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><span>{msg}</span>{annuler ? <button type="button" className="sb-lien" style={{ minHeight: 44 }} disabled={saving} onClick={defaire} data-ebay-annuler-modif={it.itemId}>{tr('ebd.annuler')}</button> : null}</div>}
          {(d.categoryName || d.condition) && (
            <div style={{ fontSize: 12, color: E.muted, margin: '12px 0 8px', lineHeight: 1.45 }}>
              {d.condition ? <>{tr('ebx.etat')} <b style={{ color: E.text }}>{d.condition}</b></> : null}
              {d.categoryName ? <>{d.condition ? ' · ' : ''}{tr('ebx.categorie')} <b style={{ color: E.text }}>{String(d.categoryName).split(':').pop()}</b></> : null}
            </div>
          )}
          {specs.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: desc ? 10 : 0 }}>
              {specs.map(([k, v]) => <span key={k} style={chip} data-ebay-spec={k}><span style={{ color: E.muted }}>{k} : </span>{/^(marque|brand|marke|marca)$/i.test(String(k)) ? marqueAffichee(v) : String(v)}</span>)}
            </div>
          )}
          {desc && <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 10 }}>{desc.slice(0, 280)}{desc.length > 280 ? '…' : ''}</div>}
          {specs.length === 0 && !d.categoryName && !desc && <div style={{ fontSize: 12, color: E.muted, marginTop: 8 }}>{tr('ebx.caracteristiquesEncoreCapteesCette')}</div>}
        </div>
      </DansFiche>)}
      <div className="sb-avant-place" data-sb-avant-place=""/>
    </div>
  );
}
// ── (9 déc.) LE STOCK SUR eBAY : les annonces à plusieurs exemplaires ou à variantes, relues chez eBay. ──
function BlocStockEbay({ annonces }) {
  const [ouvert, setOuvert] = React.useState(false);
  const lignes = React.useMemo(() => lignesStock(annonces), [annonces]);
  if (!lignes.length) return null;
  return (
    <div data-ebay-stock-ouvrir={lignes.length} style={{ margin: '12px 0 0' }}>
      <Bouton variante="secondaire" onClick={() => setOuvert(true)} style={{ minHeight: 44 }}>{tr('ebstock.ouvrir', { n: lignes.length })}</Bouton>
      {ouvert && <FeuilleStockEbay annonces={annonces} onFermer={() => setOuvert(false)} appel={appelEbay} corpsCompte={corpsCompteEbay} />}
    </div>
  );
}
// (29 déc., revue eBay · Annonces) Ce que dit `gardeVenteEbay` (src/ebay/gardeVente.js) dans la liste et le planificateur :
// les mots du formulaire (un article) ou du lot (plusieurs N°).
function texteGardeVenteEbay(g, d) {
  if (!g) return '';
  const lot = !!(d && Array.isArray(d.lot) && d.lot.length);
  const num = String(g.num || '');
  if (g.k === 'vendue') return lot ? tr('ebld.garde.vendu', { num, ou: g.ou }) : tr('ebm.pub.vendueSur', { num, ou: g.ou });
  if (g.k === 'vendue-vinted') return tr('ebm.pub.vendueVinted', { num });
  if (g.k === 'en-cours') return lot || !num ? tr('ebld.garde.enCours') : tr('ebm.pub.verifEnCours', { num });
  if (g.k === 'pas-su') return lot || !num ? tr('ebld.garde.pasSu') : tr('ebm.pub.pasSu', { quoi: listePasSu(g.pasSu && g.pasSu.length ? g.pasSu : ['tes ventes Vinted']) });
  const deja = g.deja || {};
  if (lot) return tr('ebld.garde.deja', { num });
  if (deja.etat === 'programmee') return tr('ebm.pub.dejaProgrammee', { num, t: deja.debut && Number.isFinite(Date.parse(deja.debut)) ? ` (${quandParisTexte(Date.parse(deja.debut))})` : '' });
  return deja.via ? tr('ebm.pub.dejaEnLigneVia', { via: String(deja.via), num }) : tr('ebm.pub.dejaEnLigne', { num });
}
// (29 déc., revue) Un montant d'un compte eBay s'écrit dans la devise de SON site (eBay.co.uk ⇒ £), comme le formulaire —
// plus « € » d'office (`eurEbay`).
const deviseEbayTexte = (x, ref) => monnaieTr(x, ((marcheEbayDeRef(ref || 'principal') || {}).devise) || 'EUR');
// (29 déc., revue) Le prix mini d'un N° n'est jugé que LU : `planchers` undefined (nuage pas prêt) ou null (calcul raté) ⇒ pas su.
// Un brouillon sans N° n'a pas de prix mini à lire.
const plancherPasLu = (planchers, d) => {
  const nums = d && Array.isArray(d.lot) && d.lot.length ? d.lot : (d && d.numero != null && String(d.numero).trim() ? [d.numero] : []);
  return nums.length > 0 && !(planchers && typeof planchers.get === 'function');
};
// ── eBay → Annonces · BROUILLONS (5 octobre) ─────────────────────────────────
// Ses annonces eBay prêtes mais pas parties : on en coche une, plusieurs ou
// toutes, on les VÉRIFIE chez eBay (à blanc : rien n'est créé, les frais
// remontent par nom), puis on les PROGRAMME. Ce qui manque est dit brouillon
// par brouillon — la MÊME règle que le formulaire (`itemDeBrouillon`, §11).
function EbayBrouillons({ brouillons, connected, paires = [], onModifier, onPlanifier, onBrouillons, vue = '*', comptesPub = [], planchers = null, compteDefaut = 'principal', onPublie, onImporter = null, ventes = null, dejaSurEbay = null, vendusVinted = null, autrePlein = false }) {
  const E = EBAY_SKIN;
  const [choix, setChoix] = React.useState(() => new Set());
  const [variantes, setVariantes] = React.useState(false);   // (9 déc.) les brouillons cochés en UNE annonce à variantes
  const [verifs, setVerifs] = React.useState({});      // id → {etat:'en-cours'|'ok'|'refus'|'erreur', frais, err, cle}
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  // (9 octobre) La vue d'UN compte ne montre que ses brouillons rattachés — et
  // ceux qui ne le sont à aucun (ils ne sont à personne d'autre).
  const liste = React.useMemo(() => {
    if (!brouillons || typeof brouillons !== 'object') return [];
    const l0 = Object.values(brouillons).filter((d) => d && d.id && (!d.etatBrouillon || d.etatBrouillon === 'brouillon'))
      .filter((d) => vue === '*' || !d.compte || d.compte === vue);
    // (28 déc., v18-ebay2) les plus COMPLETS d'abord (src/ebay/controleEbay.js), puis le plus récent.
    return trierParCompletude(l0).map((x) => x.d);
  }, [brouillons, vue]);
  const plusieurs = Array.isArray(comptesPub) && comptesPub.length >= 2;
  // Les coches suivent la liste : un brouillon parti (programmé, supprimé)
  // n'est plus coché en douce.
  const ids = liste.map((d) => d.id);
  const coches = ids.filter((id) => choix.has(id));
  // (29 déc., revue) rangés UNE fois (les rendus d'une série — un par brouillon vérifié ou publié — ne refont plus 300 × 5 000) :
  // la couverture par identifiant d'annonce, l'item eBay de chaque brouillon de la liste.
  const pairesParId = React.useMemo(() => { const m = new Map(); for (const p of (Array.isArray(paires) ? paires : [])) if (p && p.id != null && !m.has(p.id)) m.set(p.id, p); return m; }, [paires]);
  const couverture = (d) => d.cover || (d.photos || [])[0] || (pairesParId.get(d.pairId) || {}).cover || '';
  const itemsListe = React.useMemo(() => new Map(liste.map((d) => [d.id, itemDeBrouillon(d)])), [liste]);
  const itemDe = (d) => itemsListe.get(d.id) || itemDeBrouillon(d);
  const basculer = (id) => setChoix((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const tout = () => setChoix((s) => (coches.length === ids.length ? new Set() : new Set(ids)));
  // VÉRIFIER LA SÉLECTION : une vérification à blanc PAR brouillon, l'une après
  // l'autre (on attend chaque réponse). Le résultat est gardé dans le
  // brouillon (une écriture à la fin, jamais sur une lecture ratée).
  const verifierSelection = async () => {
    const lot = liste.filter((d) => choix.has(d.id));
    if (!lot.length) return;
    setBusy(true); setMsg('');
    const res = {};
    for (const d of lot) {
      const b = itemDeBrouillon(d);
      if (b.err) { res[d.id] = { etat: 'refus', err: b.err, at: Date.now() }; setVerifs((v) => ({ ...v, [d.id]: res[d.id] })); continue; }
      setVerifs((v) => ({ ...v, [d.id]: { etat: 'en-cours' } }));
      const r = await appelEbay({ action: 'pubverify', item: b.item, ...corpsCompteEbay(d.compte) });
      const j = r.j;
      res[d.id] = (j && j.ok) ? { etat: 'ok', frais: j.frais || null, fees: j.fees == null ? null : j.fees, cle: cleVerifEbay(b.item, ''), at: Date.now() }
        : (r.code === 200 && j) ? { etat: 'refus', err: j.error || tr('ebm.pub.refuserait'), at: Date.now() }
        : { etat: 'erreur', err: (j && j.error) || tr('ebm.br.pasReponduReessaie'), at: Date.now() };
      setVerifs((v) => ({ ...v, [d.id]: res[d.id] }));
    }
    const w = await modifierBrouillonsEbay((items) => { for (const id in res) if (items[id]) items[id] = { ...items[id], verif: res[id] }; return items; });
    if (w.ok) { if (onBrouillons) onBrouillons(w.items); }
    else setMsg(tr('ebx.verifieGarderResultatBrouillons'));
    setBusy(false);
  };
  const supprimer = async (d) => {
    const ok = await askConfirm({ title: tr('ebm.br.supprimerQ', { titre: d.titre || tr('ebm.sansTitre') }), desc: tr('ebx.partiChezEbaySeul'), ok: tr('ebm.ok.supprimer'), cancel: tr('rt.annuler'), danger: true });
    if (!ok) return;
    const w = await modifierBrouillonsEbay((items) => { delete items[d.id]; return items; });
    if (w.ok) { setChoix((s) => { const n = new Set(s); n.delete(d.id); return n; }); if (onBrouillons) onBrouillons(w.items); }
    else setMsg(w.raison === 'lecture' ? tr('ebx.relireBrouillonsEteSupprime') : tr('ebx.suppressionEchoueReessaie'));
  };
  // (9 déc., lot ebay-import-reussite) PUBLIER un brouillon, ou la sélection, d'UN toucher + UNE confirmation.
  // Un à la fois (on attend chaque réponse), au plus IMPORT_MAX_LOT ; son plancher jamais franchi
  // (`gardePublication`, sans « confirmer quand même ») ; l'identifiant d'envoi RANGÉ avant l'envoi
  // (un second essai ne crée jamais une seconde annonce, erreur 488 d'eBay) ; le premier échec ARRÊTE tout
  // et dit le geste. La route revérifie le N° sur TOUS ses comptes eBay (`dejaChezEbay`).
  const [pub, setPub] = React.useState(null);        // null · { i, n } · { faits, arret, restants }
  const publierBrouillons = async (lot0) => {
    const lot = lot0.filter(Boolean).slice(0, IMPORT_MAX_LOT);
    if (!lot.length || connected !== true || busy) return;
    const refs = [...new Set(lot.map((d) => d.compte || compteDefaut))];
    const nomRef = (ref) => nomCompteEbay(comptesPub.find((c) => c.ref === ref) || { principal: ref === 'principal' });
    const ok = await askConfirm({
      title: tr('eimp.pub.titre', { n: lot.length }),
      desc: [tr('eimp.pub.desc'), plusieurs ? tr('eimp.pub.descCompte', { compte: refs.map(nomRef).join(', ') }) : '', lot0.length > lot.length ? tr('eimp.pub.max', { n: IMPORT_MAX_LOT }) : ''].filter(Boolean).join('\n\n'),
      ok: tr('eimp.pub.oui'), cancel: tr('eimp.annuler'),
    });
    if (!ok) return;
    setBusy(true); setMsg(''); setPub({ i: 0, n: lot.length });
    const plancherDe = (d) => (planchers && typeof planchers.get === 'function' && d.numero != null ? planchers.get(cleNum(d.numero)) || null : null);
    const r = await publierLot(lot, {
      suite: true,   // (11 déc., lot ebay-publier) un refus net n'arrête plus la série : un résultat par article
      surPas: (i, n) => setPub({ i, n }),
      avant: (d) => {
        // ⚠️ (29 déc., revue — critique) vendu ailleurs, ventes pas lues, déjà sur eBay ⇒ rien ne part : LA règle du formulaire.
        const gv = gardeVenteEbay(d, { ventes, dejaSurEbay, vendusVinted, cle: cleNum });
        if (gv) return { ok: false, raison: gv.k, geste: texteGardeVenteEbay(gv, d) };
        // ⚠️ (29 déc., revue) un prix mini PAS LU n'est pas « aucun prix mini » : rien ne part tant qu'il n'est pas lu.
        if (plancherPasLu(planchers, d)) return { ok: false, raison: 'plancher-pas-lu', geste: tr('rea.plancherPasLu') };
        const g = gardePublication(d.prix, plancherDe(d));
        if (!g.ok) return { ok: false, raison: g.raison, plancherC: g.plancherC, geste: g.raison === 'plancher' ? tr('eimp.pub.plancher', { plancher: deviseEbayTexte((g.plancherC || 0) / 100, d.compte || compteDefaut) }) : tr('eimp.pub.zero') };
        if (itemDeBrouillon(d).err) return { ok: false, raison: 'incomplet', geste: tr('eimp.pub.incomplet') };
        return { ok: true };
      },
      faire: async (d) => {
        const b = itemDeBrouillon(d);
        const ref = d.compte || compteDefaut;
        let uuid = d.uuid || '';
        if (!uuid) {
          const neuf = uuidEnvoiEbay(); let dejaRange = '';
          const w = await modifierBrouillonsEbay((items) => { const cur = items[d.id]; if (cur && cur.uuid) { dejaRange = String(cur.uuid); return false; } if (cur) items[d.id] = { ...cur, uuid: neuf }; return items; });
          if (!w.ok) return { ok: false, raison: 'lecture', geste: tr('eimp.pub.lecture') };
          uuid = dejaRange || neuf;
        }
        const { code, j } = await appelEbay({ action: 'publish', item: b.item, confirme: true, uuid, ...corpsCompteEbay(ref) });   // posé après SON toucher
        if (j && j.ok) {
          try { const li = lienApresPublication({ itemId: j.itemId, pairId: d.pairId, numero: d.numero || (j.sku ? numDeSkuEbay(j.sku) : ''), fiches: fichesPourEbay(), cle: cleNum }); if (li) noterLienEbay(li.itemId, li.pairId, li.numero, 'publication'); } catch (_) {}
          const wRange = await modifierBrouillonsEbay((items) => { if (items[d.id]) items[d.id] = { ...items[d.id], etatBrouillon: 'en-ligne', programme: { itemId: j.itemId, debut: null, demande: null, at: Date.now(), compte: ref }, envoi: { ok: true, at: Date.now() } }; brouillonsPublies(items, { pairId: d.pairId || '', numero: (Array.isArray(d.lot) && d.lot.length) ? '' : (d.numero || ''), itemId: String(j.itemId || ''), cle: cleNum }); return items; });
          // (29 déc., revue) en ligne mais le brouillon pas rangé : DIT (il ne doit pas être republié), jamais en silence.
          if (!(wRange && wRange.ok)) setMsg(tr('rea.pub.pasRange', { id: String(j.itemId || '') }));
          return { ok: true, itemId: j.itemId };
        }
        if (code === 0 || !j || code === 504 || (j && j.reason === 'incertain')) {
          // Peut-être partie : l'identifiant d'envoi reste rangé, le brouillon n'est JAMAIS marqué « échec ».
          await modifierBrouillonsEbay((items) => { if (items[d.id]) items[d.id] = { ...items[d.id], envoi: { incertain: true, at: Date.now() } }; return items; });
          return { ok: false, incertain: true, raison: 'incertain', geste: tr('eimp.pub.incertain') };
        }
        const err = String((j && j.error) || '');
        await modifierBrouillonsEbay((items) => { if (items[d.id]) items[d.id] = { ...items[d.id], envoi: { ok: false, err, at: Date.now() } }; return items; });
        return { ok: false, raison: 'refus', geste: tr('eimp.pub.refus', { raison: err || '—' }) };
      },
    });
    setPub(r);
    const fin = await lireBrouillonsEbay();
    if (fin && onBrouillons) onBrouillons(fin);
    if (r.faits.length) { setChoix(new Set()); if (onPublie) onPublie(); }
    setBusy(false);
  };
  const etatListe = brouillons === undefined ? 'charge' : brouillons === null ? 'pas-su' : 'lu';
  // (28 déc., v18-ebay2) « Publier les N prêts » : les COMPLETS seulement (et la règle entière `itemDeBrouillon`), dans les plafonds
  // (série d'un toucher, quota eBay de VRM) ; la livraison reste payée par l'acheteur (§2.8). Le même `publierBrouillons` (confirmation, plancher).
  const planPrets = planPublierPrets(liste, { quota: quotaCourant(), estPret: (d) => !itemDe(d).err });
  const [menuBr, setMenuBr] = React.useState(null);   // (24 déc.) le « ⋯ » ouvert d'un brouillon (Supprimer)
  const btn = { border: `1px solid ${E.border}`, background: 'transparent', color: E.text, borderRadius: 12, padding: '8px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };
  // (6 nov., v36-visuel) Une ligne ; le « comment » derrière le « ⓘ ».
  if (etatListe === 'lu' && !liste.length) return <div data-ebay-brouillons="lu" data-nb="0" className="vrm-note-ligne" style={{ fontSize: 13, color: E.muted, margin: '16px 2px 0', lineHeight: 1.4 }}>{tr('ebx.aucunBrouillon')}{connected === true ? <>{' '}<Pourquoi label={tr('td.preparerBrouillon')} titre={tr('td.t.lesBrouillonsEbay')}>{tr('ebx.prepareAnnonceVendreEbay')}</Pourquoi></> : null}{connected === true && onImporter ? <div style={{ marginTop: 8 }}><button type="button" className="sb-touche" style={{ ...btn, minHeight: 44 }} data-ebay-brouillons-importer="" onClick={onImporter}>{tr('ebf2.ecx.vinted.bouton')}</button></div> : null}</div>;   /* (24 déc., ebay-finitions2, point 37) un geste dans la liste vide */
  return (
    <div data-ebay-brouillons={etatListe} data-nb={liste.length} style={{ background: E.card, border: `1px solid ${E.border}`, borderRadius: 14, padding: '12px 14px', marginTop: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
        <span style={{ flex: '1 1 auto', fontSize: 17, fontWeight: 700, color: E.text }}>{tr('ebx.brouillons', { v: liste.length ? ` (${liste.length})` : '' })}</span>
        {liste.length > 1 && <button type="button" data-brouillons-tout="1" onClick={tout} style={{ ...btn, border: 'none', padding: '4px 0', color: E.accentSoft }}>{coches.length === ids.length ? tr('favoris.liste.rien') : tr('favoris.liste.tout')}</button>}
      </div>
      {etatListe === 'lu' && liste.length ? <PretsEbay plan={planPrets} total={liste.length} occupe={busy} connecte={connected === true} secondaire={autrePlein} onPublier={(lot) => publierBrouillons(lot)} /> : null}
      {etatListe === 'charge' && <span className="ebt-os ebv-os" role="status" data-lecture-os=""><span className="vrm-sr">{tr('fpx.lectureEnCours')}</span></span>}
      {etatListe === 'pas-su' && <div style={{ fontSize: 13, color: E.warn, lineHeight: 1.5 }}>{tr('ebx.lireBrouillonsRouvreMoment')}</div>}
      {liste.map((d, i) => {
        const b = itemDe(d);
        const v0 = verifs[d.id] || d.verif || null;
        const cle = b.item ? cleVerifEbay(b.item, '') : '';
        // Une vérification ne vaut que pour l'annonce TELLE QU'ELLE EST : un
        // brouillon modifié depuis redevient « à vérifier ».
        const v = v0 && (v0.etat !== 'ok' || v0.cle === cle) ? v0 : null;
        const etat = b.err ? 'incomplet' : v ? (v.etat === 'en-cours' ? 'verif-en-cours' : v.etat === 'ok' ? 'verifie' : 'refuse') : 'a-verifier';
        const coche = choix.has(d.id);
        const sansCat = !(d.categorie && d.categorie.id);   // (29 déc.) sans catégorie : le toucher ouvre le brouillon SUR la catégorie
        return (
          <div key={d.id} data-brouillon={d.id} data-brouillon-etat={etat} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderTop: i ? `1px solid ${E.border}` : 'none' }}>
            {/* (29 déc., Julien : « Moche ») la case de l'app (`.n-case`, comme les rangées natif) — la case du navigateur tombait en carré noir plein sur iPhone, en sombre. */}
            <label style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, margin: '2px -8px 0 -10px', flexShrink: 0, cursor: 'pointer' }}>
              <input type="checkbox" className="n-case" checked={coche} onChange={() => basculer(d.id)} data-brouillon-choix={d.id} aria-label={tr('ebm.br.choisir', { titre: d.titre || tr('ebm.br.ceBrouillon') })} />
              <span className="n-case-dessin" aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 6 }}><Natif.Glyphe nom="check" taille={14}/></span>
            </label>
            {/* (24 déc., audit qualité) la rangée se TOUCHE pour ouvrir le brouillon (« Modifier ») ; « Publier » est la seule touche ;
                « Supprimer » passe derrière « ⋯ » — avant, trois boutons empilés (~150 px par brouillon à 390). */}
            <button type="button" data-brouillon-modifier={d.id} onClick={() => onModifier && onModifier(d, sansCat ? 'titre' : '')} aria-label={tr('ebl.br.ouvrir', { titre: d.titre || '' })}
              style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: '1 1 220px', minWidth: 0, minHeight: 44, padding: 0, margin: 0, border: 0, background: 'transparent', color: 'inherit', textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
            <PhotoVente src={couverture(d)} size={48} />
            <div style={{ flex: '1 1 auto', minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: E.text, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{d.numero ? <b>N°{'\u00a0'}{cleNum(d.numero)} · </b> : null}{d.titre || tr('journee.sansTitre')}</div>
              <div style={{ fontSize: 12, color: E.muted, marginTop: 2 }}>{d.prix ? deviseEbayTexte(Number(String(d.prix).replace(',', '.')) || 0, d.compte || compteDefaut) : tr('vcp.prixTiret')}{d.categorie && d.categorie.nom ? ` · ${String(d.categorie.nom).split(':').pop()}` : ''}{d.categorie && d.categorie.aVerifier ? <b data-brouillon-cat-verifier={d.id}>{' · ' + tr('cve.aVerifier')}</b> : null}{plusieurs && vue === '*' && d.compte ? <span data-brouillon-compte={d.compte}>{` · ${nomCompteEbay(comptesPub.find((c) => c.ref === d.compte) || { principal: d.compte === 'principal' })}`}</span> : null}{!d.numero ? <span style={{ color: E.warn }}> {tr('ebx.texte4')}</span> : null}{(() => { const a = montantSaisi(d.offreAccepte); return Number.isFinite(a) && a > 0 ? <span data-brouillon-offre={a.toFixed(2)}>{' ' + tr('ebx.offres2', { v: eurEbay(a) })}</span> : null; })()}</div>
              {(() => { const c = completudeBrouillon(d); return <CompletudeBrouillon c={c} court={!!b.err && c.manque.length <= 1} />; })()}
              {d.envoi && d.envoi.ok === false && <div data-brouillon-echec={d.id} style={{ fontSize: 12, color: E.warn, marginTop: 3, lineHeight: 1.45 }}>{tr('ebx.echecProgrammation', { err: d.envoi.err })}</div>}
              {b.err && sansCat ? <span data-brouillon-categorie={d.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: '100%', fontSize: 13, fontWeight: 600, color: E.text, marginTop: 4, lineHeight: 1.35 }}><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{b.err}</span><Natif.Glyphe nom="chevron" taille={13}/></span>
                : b.err ? <div style={{ fontSize: 12, color: E.warn, marginTop: 3, lineHeight: 1.45 }}>{b.err}</div>
                : etat === 'verif-en-cours' ? <div style={{ fontSize: 12, color: E.muted, marginTop: 3 }}>{tr('eba.verif')}</div>
                : etat === 'verifie' ? <div data-brouillon-frais={v.fees == null ? 'pas-su' : String(v.fees)} style={{ fontSize: 12, color: E.text, marginTop: 3, lineHeight: 1.45 }}>{tr('ebx.ebayAccepterait')} {lignesFraisEbay(v.frais, false).map((l) => `${l.nom} ${l.montant == null ? '—' : deviseEbayTexte(l.montant, d.compte || compteDefaut)}`).join(' · ')} {tr('ebx.total2')} {v.fees == null ? tr('ebx.annonce') : deviseEbayTexte(v.fees, d.compte || compteDefaut)}</div>
                : etat === 'refuse' ? <div data-brouillon-refus={d.id} style={{ fontSize: 12, color: E.warn, marginTop: 3, lineHeight: 1.45 }}>⚠️ {v.err}</div>
                : null}
            </div>
            </button>
            {/* (28 déc., revue) « ⋯ » À GAUCHE de « Publier », sur la même ligne : la rangée ne double plus de hauteur. */}
            {/* (29 déc., Julien : « Moche ») à 390, les gestes passent SOUS la rangée (à droite) : le titre et ce qui manque gardent la largeur. */}
            <div data-brouillon-gestes="" style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 4, flexShrink: 0, maxWidth: 160, marginLeft: 'auto', position: 'relative' }}>
              <button type="button" className="sb-touche" data-brouillon-publier={d.id} disabled={busy || connected !== true || !!b.err} onClick={() => publierBrouillons([d])}
                style={{ ...btn, order: 1, minHeight: 44, opacity: (busy || connected !== true || b.err) ? 0.5 : 1 }}>{tr('eimp.pub.un')}</button>
              <button type="button" className="sb-rond" data-brouillon-plus={d.id} aria-haspopup="menu" aria-expanded={menuBr === d.id ? 'true' : 'false'} aria-label={tr('ebl.br.plus')} onClick={() => setMenuBr((m) => (m === d.id ? null : d.id))}
                style={{ ...btn, order: 0, minWidth: 44, minHeight: 44, padding: 0, borderColor: 'transparent', fontSize: 18, lineHeight: 1 }}>⋯</button>
              {/* (29 déc., revue) « ⋯ » ouvre un MENU posé au-dessus de la liste : la rangée ne change plus de hauteur. */}
              {menuBr === d.id ? <div role="menu" data-brouillon-menu={d.id} onKeyDown={(e) => { if (e.key === 'Escape') setMenuBr(null); }}
                style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 20, minWidth: 160, background: E.card, border: `1px solid ${E.border}`, borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.18)', padding: 4 }}>
                <button type="button" role="menuitem" autoFocus data-brouillon-supprimer={d.id} onClick={() => { setMenuBr(null); supprimer(d); }} aria-label={tr('td.supprimerBrouillon')} style={{ ...btn, width: '100%', minHeight: 44, borderColor: 'transparent', color: E.text, textAlign: 'left' }}>{tr('ebl.br.supprimer')}</button>
              </div> : null}
            </div>
          </div>
        );
      })}
      {/* (29 déc., Julien : « trop vibe codé ») les gestes de la sélection n'apparaissent qu'avec une sélection : une barre, pas trois boutons empilés. */}
      {coches.length > 0 && (
        <div className="ebv-selection" data-ebv-selection={coches.length} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <button type="button" data-brouillons-verifier={coches.length} disabled={busy || !coches.length || connected !== true} onClick={verifierSelection}
            style={{ ...btn, flex: '1 1 160px', maxWidth: 320, padding: '11px 14px', opacity: (busy || !coches.length || connected !== true) ? 0.5 : 1 }}>{busy ? tr('eba.verif') : tr('ebx.verifierSelection', { v: coches.length ? ` (${coches.length})` : '' })}</button>
          <button type="button" data-brouillons-programmer={coches.length} disabled={busy || !coches.length || connected !== true} onClick={() => onPlanifier && onPlanifier(coches)}
            style={{ ...btn, flex: '1 1 160px', maxWidth: 320, padding: '11px 14px', opacity: (busy || !coches.length || connected !== true) ? 0.5 : 1 }}>{tr('ebx.programmerSelection', { v: coches.length ? ` (${coches.length})` : '' })}</button>
          <button type="button" data-brouillons-publier={coches.length} disabled={busy || !coches.length || connected !== true} onClick={() => publierBrouillons(liste.filter((d) => choix.has(d.id)))}
            style={{ ...btn, flex: '1 1 160px', maxWidth: 320, padding: '11px 14px', opacity: (busy || !coches.length || connected !== true) ? 0.5 : 1 }}>{tr('eimp.pub.selection', { n: coches.length })}</button>
          {coches.length >= 2 && <button type="button" data-brouillons-variantes={coches.length} disabled={busy || connected !== true} onClick={() => setVariantes(true)}
            style={{ ...btn, flex: '1 1 160px', maxWidth: 320, padding: '11px 14px', minHeight: 44, opacity: (busy || connected !== true) ? 0.5 : 1 }}>{tr('ebvar.ouvrir', { n: coches.length })}</button>}
        </div>
      )}
      {pub && pub.i != null && <div data-brouillons-pub-pas={`${pub.i}/${pub.n}`} role="status" style={{ fontSize: 13, color: E.muted, marginTop: 8 }}>{tr('eimp.pub.enCours', { i: pub.i, n: pub.n })}</div>}
      {pub && pub.faits && (
        <div data-brouillons-pub-bilan={pub.faits.length} data-arret={pub.arret ? pub.arret.raison : ''} role="status" style={{ fontSize: 13, color: E.text, marginTop: 8, lineHeight: 1.45 }}>
          {pub.faits.length > 0 && <div>{tr('eimp.pub.fini', { n: pub.faits.length })}</div>}
          {(pub.refus || []).map((x, i) => <div key={'r' + i} data-brouillons-pub-refus={(x.element && x.element.id) || ''} data-raison={x.raison}><b>{tr('epubl.serie.refus', { titre: (x.element && (x.element.titre || (x.element.numero ? `N°\u00a0${cleNum(x.element.numero)}` : ''))) || '—' })}</b> {x.geste}</div>)}
          {pub.arret && <div><b>{tr('eimp.pub.arret', { titre: (pub.arret.element && (pub.arret.element.titre || (pub.arret.element.numero ? `N°\u00a0${cleNum(pub.arret.element.numero)}` : ''))) || '—' })}</b> {pub.arret.geste}</div>}
        </div>
      )}
      {variantes && <FeuilleVariantesEbay brouillons={liste.filter((d) => choix.has(d.id))} itemDe={itemDeBrouillon} onFermer={() => setVariantes(false)}
        appel={appelEbay} corpsCompte={corpsCompteEbay} confirmer={askConfirm} uuid={uuidEnvoiEbay}
        rangerUuid={async (ids, neuf) => {   // (29 déc., revue) l'identifiant d'envoi RANGÉ avant l'envoi, comme « Publier » (CAS ; celui déjà rangé gagne)
          const groupe = [...ids].map(String).sort().join(','); let deja = '';
          const w = await modifierBrouillonsEbay((items) => { for (const id of ids) { const v = items[id] && items[id].variantesEnvoi; if (v && v.uuid && v.groupe === groupe) { deja = String(v.uuid); return false; } } for (const id of ids) if (items[id]) items[id] = { ...items[id], variantesEnvoi: { uuid: neuf, groupe } }; return items; });
          return deja ? { ok: true, uuid: deja } : (w && w.ok ? { ok: true, uuid: neuf } : { ok: false });
        }}
        surFini={(j, ids) => { const ref = (liste.find((d) => ids.includes(d.id)) || {}).compte || compteDefaut; modifierBrouillonsEbay((items) => { for (const id of ids) if (items[id]) items[id] = { ...items[id], etatBrouillon: 'en-ligne', programme: { itemId: j.itemId, variantes: true, debut: null, demande: null, at: Date.now(), compte: ref } }; return items; })
          .then((w) => { if (w && w.ok) { setChoix(new Set()); if (onBrouillons) onBrouillons(w.items); } else setMsg(tr('rea.var.publieeNonRangee', { id: String(j.itemId || '') })); })
          .catch(() => setMsg(tr('rea.var.publieeNonRangee', { id: String(j.itemId || '') }))); }}/>}
      {liste.length > 0 && connected !== true && <div style={{ fontSize: 12, color: E.muted, marginTop: 6 }}>{connected === false ? tr('ebx.relieCompteEbayParametres') : connected === null ? tr('ebx.savoirCompteEbayRelie') : ''}</div>}
      {msg && <div style={{ fontSize: 12, color: E.warn, marginTop: 8, lineHeight: 1.45 }}>{msg}</div>}
    </div>
  );
}

// ── LE PLANIFICATEUR (5 octobre) ─────────────────────────────────────────────
// « Programmer la sélection » : il règle TOUT — le départ (préréglages qu'il
// modifie, ou une date et une heure), le nombre par jour, la plage horaire,
// les jours, l'écart fixe entre deux annonces, l'ordre. L'aperçu donne
// l'heure EXACTE de chaque paire (heure de Paris), puis les frais LUS chez
// eBay pour CETTE heure, avant la moindre confirmation.
// ⚠️ Ce qu'on ne peut pas prouver est DIT, jamais promis : l'annulation d'une
//    annonce programmée par l'API n'est pas garantie, et une paire vendue
//    ailleurs avant son heure peut quand même partir. Il le lit et coche
//    « j'ai compris » avant sa PREMIÈRE programmation — c'est sa décision.
function EbayPlanificateur({ brouillons = [], annoncesEbay, programmees, ventes, dejaSurEbay = null, onFermer, onBrouillons, onFini, comptesPub = [], compteDefaut = 'principal', onCompte, planchers = null }) {
  const E = EBAY_SKIN;
  // (9 octobre) Le lot part sur UN compte eBay, choisi ici (pré-choisi comme le
  // formulaire) ; la confirmation le NOMME. `annoncesEbay` et `programmees`
  // sont l'union de TOUS les comptes : une paire en vente ou programmée sur un
  // compte est écartée du lot, quel que soit le compte choisi.
  const plusieursPub = Array.isArray(comptesPub) && comptesPub.length >= 2;
  const [compteLotChoisi, setCompteLotChoisi] = React.useState(null);
  const compteLot = (compteLotChoisi && comptesPub.some((c) => c.ref === compteLotChoisi)) ? compteLotChoisi : compteDefaut;
  const nomCompteLot = nomCompteEbay(comptesPub.find((c) => c.ref === compteLot) || { principal: true });
  // (29 déc., revue) Les montants du lot dans la devise de SON compte (eBay.co.uk ⇒ £) ; les limites lues disent la leur.
  const deviseCompteLot = ((marcheEbayDeRef(compteLot) || {}).devise) || 'EUR';
  const eurEbay = (x) => monnaieTr(x, deviseCompteLot);
  poserFuseauEbay(fuseauDuSite((marcheEbayDeRef(compteLot) || {}).site));   // (24 déc., ebay-p0) les heures du lot : celles du site du compte
  const [rythme, setRythmeBrut] = React.useState(() => rythmeEbay(load('vrm_ebay_rythme', null)));
  // §5.49 : un réglage synchronisé lu au montage — rattrapé à l'arrivée du
  // nuage, et seulement s'il est resté au défaut (jamais par-dessus un choix).
  React.useEffect(() => onCloudReady(() => {
    setRythmeBrut((r) => (JSON.stringify(r) === JSON.stringify(rythmeEbay(null)) ? rythmeEbay(load('vrm_ebay_rythme', null)) : r));
  }), []);
  const changerRythme = (patch) => { const n = rythmeEbay({ ...rythme, ...patch }); setRythmeBrut(n); save('vrm_ebay_rythme', n); };
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 30000); return () => clearInterval(t); }, []);
  // ── L'ANCRE DU PLANNING (6 octobre) : figée tant qu'il ne touche à rien. ──
  // Revue contradictoire, prouvée : les heures partaient de `maintenant`, qui
  // avance toutes les 30 s. Avec « Maintenant » (le préréglage par défaut) ou un
  // départ à moins de 20 min, CHAQUE heure bougeait à chaque tic — donc la clé
  // des frais vérifiés aussi : « Programmer 3 annonces » retombait à « 1 » sans
  // un mot, et une vérification de plus de 30 s ne pouvait jamais aboutir. Les
  // heures se calculent sur l'ANCRE (à la minute) ; le tic ne sert plus qu'à
  // voir qu'une heure est passée sous 16 min — et là on réancre, pour de vrai.
  const ancreDe = () => Math.floor(Date.now() / 60000) * 60000;
  const [ancre, setAncre] = React.useState(ancreDe);
  const [depart, setDepart] = React.useState(() => ({ mode: 'preset', id: (rythme.preregles[0] || {}).id || 'maintenant' }));
  const [editPre, setEditPre] = React.useState(false);
  const [verifs, setVerifs] = React.useState({});
  const [verifEnCours, setVerifEnCours] = React.useState(false);
  const [limites, setLimites] = React.useState(undefined);   // undefined · null · {quantite, montant, devise} · {reason:'scope'}
  const [compris, setCompris] = React.useState(false);
  const [envoi, setEnvoi] = React.useState(null);            // {en: n/total} pendant · {bilan} après
  React.useEffect(() => { let stop = false;
    setLimites(undefined);
    appelEbay({ action: 'limites', ...corpsCompteEbay(compteLot) }).then(({ j }) => { if (stop) return; setLimites(j && j.ok ? j : (j && j.reason === 'scope' ? { reason: 'scope' } : null)); });
    return () => { stop = true; }; }, [compteLot]);

  // ── Ce qui peut partir, et pourquoi pas le reste ──
  // (6 octobre) Sur la forme CANONIQUE du SKU (`numDeSkuEbay`, la lecture de
  // l'anti double vente) : « VRM-030 », « vrm-30 », « VRM 30 » sont la N°30 — en
  // comparant la chaîne brute, une seconde annonce partait.
  const skuCanon = (sku) => skuEbayDe(numDeSkuEbay(sku));
  // (9 déc.) …et le SKU de chaque VARIANTE d'une annonce à variantes (le même N°, déjà en vente).
  const skusEnLigne = React.useMemo(() => new Set((Array.isArray(annoncesEbay) ? annoncesEbay : []).flatMap((a) => a ? [a.sku, ...(Array.isArray(a.variantes) ? a.variantes.map((v) => v && v.sku) : [])] : []).map((x) => skuCanon(x)).filter(Boolean)), [annoncesEbay]);
  const progParSku = React.useMemo(() => { const m = new Map(); for (const p of (Array.isArray(programmees) ? programmees : [])) { const k = p && skuCanon(p.sku); if (k) m.set(k, p); } return m; }, [programmees]);
  // Déjà vendue, toutes plateformes, par le N° (`numerosDejaVendus`, §11).
  const vendusPartout = ventes && ventes.vendus && typeof ventes.vendus.get === 'function' ? ventes.vendus : null;
  const analyse = React.useMemo(() => { const dansLeLot = new Set(); return brouillons.map((d) => {
    const b = itemDeBrouillon(d);
    if (b.err) return { d, raison: b.err };
    const sku = d.numero ? skuEbayDe(d.numero) : '';
    if (!sku) return { d, raison: tr('ebm.ex.sansNum') };
    // ⚠️ (29 déc., revue) son prix mini, jamais franchi — la règle de « Publier » (`gardePublication`) ; pas lu ⇒ écarté.
    if (plancherPasLu(planchers, d)) return { d, raison: tr('rea.plancherPasLu') };
    const gp = gardePublication(d.prix, planchers.get(cleNum(d.numero)) || null);
    if (!gp.ok) return { d, raison: gp.raison === 'plancher' ? tr('eimp.pub.plancher', { plancher: eurEbay((gp.plancherC || 0) / 100) }) : tr('eimp.pub.zero') };
    if (skusEnLigne.has(sku)) return { d, raison: tr('ebx.dejaVenteEbay') };
    // (17 oct.) La même paire déjà sur eBay sous un AUTRE N° (photo exacte).
    const jv = dejaSurEbay && typeof dejaSurEbay.get === 'function' ? dejaSurEbay.get(numDeSkuEbay(sku)) : null;
    if (jv && jv.via) return { d, raison: tr(jv.etat === 'programmee' ? 'ebm.ex.viaProgrammee' : 'ebm.ex.viaEnVente', { via: String(jv.via) }) };
    const p = progParSku.get(sku);
    if (p) return { d, raison: tr('ebx.dejaProgrammeeEbay') + (p.debut && Number.isFinite(Date.parse(p.debut)) ? ` (${quandParisTexte(Date.parse(p.debut))})` : '') };
    const ou = vendusPartout && vendusPartout.get(numDeSkuEbay(sku));
    if (ou) return { d, raison: tr('ebm.ex.vendueSur', { ou }) };
    // Une paire, une annonce — AUSSI à l'intérieur du lot : deux brouillons du
    // même N° partiraient avec deux identifiants d'envoi (le 488 d'eBay ne
    // protège pas). Le premier part, les suivants sont écartés et c'est dit.
    if (dansLeLot.has(sku)) return { d, raison: tr('ebm.ex.dansLot') };
    dansLeLot.add(sku);
    return { d, item: b.item, sku };
  }); }, [brouillons, skusEnLigne, progParSku, vendusPartout, dejaSurEbay, planchers]);
  const ordonnes = React.useMemo(() => {
    const ok = analyse.filter((x) => x.item);
    if (rythme.ordre === 'numero') return [...ok].sort((a, b) => triNum(a.d.numero, b.d.numero));
    if (rythme.ordre === 'prix') return [...ok].sort((a, b) => (Number(a.item.price) || 0) - (Number(b.item.price) || 0));
    return ok;
  }, [analyse, rythme.ordre]);
  const preregle = rythme.preregles.find((p) => p.id === depart.id) || rythme.preregles[0];
  const departConcret = depart.mode === 'libre' ? { date: depart.date, heure: depart.heure } : departDePreregle(preregle, ancre);
  const plan = React.useMemo(() => heuresDuLot({ depart: departConcret, parJour: rythme.parJour, de: rythme.de, a: rythme.a, jours: rythme.jours, ecart: rythme.ecart, n: ordonnes.length, maintenant: ancre }),
    [JSON.stringify(departConcret), rythme.parJour, rythme.de, rythme.a, JSON.stringify(rythme.jours), rythme.ecart, ordonnes.length, ancre]);
  const lignes = React.useMemo(() => (plan.heures || []).map((h, i) => {
    const x = ordonnes[i];
    return { ...x, h, cle: cleVerifEbay(x.item, h.utc) };
  }), [plan, ordonnes]);
  const verifDe = (l) => { const v = verifs[l.d.id]; return v && v.cle === l.cle ? v : null; };
  // Réancrer : quand il change un réglage (départ, rythme, préréglages) — et
  // quand une heure est VRAIMENT passée sous 16 min (eBay en exige 15). Jamais
  // pendant une vérification ni pendant un envoi : ce qui part est ce qui a été vu.
  const reglageCle = JSON.stringify([depart, rythme.parJour, rythme.de, rythme.a, rythme.jours, rythme.ecart, rythme.preregles]);
  const premierRendu = React.useRef(true);
  React.useEffect(() => {
    if (premierRendu.current) { premierRendu.current = false; return; }
    if (envoi || verifEnCours) return;
    setAncre(ancreDe());
  }, [reglageCle]);
  React.useEffect(() => {
    if (envoi || verifEnCours) return;
    if (lignes.some((l) => !l.h.immediat && l.h.ms < Date.now() + 16 * 60000)) setAncre(ancreDe());
  }, [maintenant]);
  const verifier = async () => {
    setVerifEnCours(true);
    for (const l of lignes) {
      setVerifs((v) => ({ ...v, [l.d.id]: { cle: l.cle, etat: 'en-cours' } }));
      const r = await appelEbay({ action: 'pubverify', item: l.item, scheduleTime: l.h.utc || '', ...corpsCompteEbay(compteLot) });
      const j = r.j;
      const res = (j && j.ok) ? { cle: l.cle, etat: 'ok', frais: j.frais || {}, fees: j.fees == null ? null : j.fees }
        : (r.code === 200 && j) ? { cle: l.cle, etat: 'refus', err: j.error || tr('ebm.pub.refuserait') }
        : { cle: l.cle, etat: 'erreur', err: (j && j.error) || tr('ebm.br.pasReponduReverifie') };
      setVerifs((v) => ({ ...v, [l.d.id]: res }));
    }
    setVerifEnCours(false);
  };
  // ── Les totaux : seulement ce qui est CONNU, et la couverture à côté (§5) ──
  const verifiees = lignes.map((l) => ({ l, v: verifDe(l) }));
  const pretes = verifiees.filter(({ v }) => v && v.etat === 'ok' && v.fees != null);
  const totalConnu = pretes.length === lignes.length && lignes.length > 0;
  const total = pretes.reduce((s, { v }) => s + v.fees, 0);
  const progConnues = pretes.filter(({ l, v }) => !l.h.immediat && v.frais && v.frais.programmation != null);
  const progPasSu = pretes.filter(({ l, v }) => !l.h.immediat && !(v.frais && v.frais.programmation != null)).length;
  const totalProg = progConnues.reduce((s, { v }) => s + v.frais.programmation, 0);
  const progPayante = progConnues.some(({ v }) => v.frais.programmation > 0);
  const nonVerifiees = verifiees.filter(({ v }) => !v || v.etat !== 'ok').length;
  const perime = pretes.some(({ l }) => !l.h.immediat && l.h.ms < Date.now() + 16 * 60000);
  // ⚠️ (29 déc., revue) Les limites d'eBay sont celles du compte du LOT : on compte SES annonces (en ligne, programmées), pas l'union
  // de tous les comptes ; le montant ne somme que la devise de la limite (une annonce d'une autre devise est écartée et dite), et une
  // liste PAS LUE ne vaut jamais 0 (« montant en vente pas su »).
  const limiteCompte = calculLimiteEbay({ annoncesEbay, programmees, compte: compteLot, devise: (limites && limites.devise) || deviseCompteLot });
  const programmees0 = limiteCompte.programmees, enLigne0 = limiteCompte.enLigne;
  const montantLot = lignes.reduce((s, l) => s + (Number(l.item.price) || 0), 0);
  const montantEnVente = limiteCompte.montant;
  const eurLimite = (x) => monnaieTr(x, (limites && limites.devise) || deviseCompteLot);
  const besoinCompris = !rythme.risqueCompris;
  // « Pas su » ne vaut pas « pas vendue » : sans les ventes Vinted, eBay ET
  // Leboncoin lues, rien ne part (§5).
  const ventesSues = !!(ventes && !ventes.enCours && Array.isArray(ventes.pasSu) && !ventes.pasSu.length);
  const peutConfirmer = !envoi && !verifEnCours && pretes.length > 0 && ventesSues && !perime && (!besoinCompris || compris);
  // ── ENVOYER : une par une, chacune avec son UUID (gardé dans le brouillon
  //    AVANT l'envoi : un second essai après une coupure réutilise le même). ──
  const confirmer = async () => {
    const lot = pretes.map(({ l, v }) => ({ l, v }));
    const premiere = lot[0].l.h, derniere = lot[lot.length - 1].l.h;
    const quand = (h) => h.immediat ? tr('ebx.toutSuite') : tr('ebm.lot.jourA', { jour: jourParisTexte(h.date), heure: h.heure });
    // (9 octobre) Les annonces qui partent avec une RÈGLE D'OFFRE : chaque
    // montant est écrit — eBay vendra à ce prix sans lui demander.
    const avecOffre = lot.filter(({ l }) => l.item && l.item.offre);
    // (11 octobre, revue — tour 3) La feuille ne disait pas qu'une offre
    // acceptée VEND la paire — la forme exigée par la décision du 9 octobre, et
    // ce que disent la carte, le lot et la publication (§11). Avec
    // « Maintenant », la règle est active dès la confirmation.
    const texteOffres = avecOffre.length
      ? '\n' + tr('ebm.lot.avecOffre', { n: avecOffre.length, suite: OFFRE_VEND_LA_PAIRE() }) + avecOffre.map(({ l }) => {
        const p = Number(String(l.item.price).replace(',', '.')); const o = l.item.offre;
        return `\n« ${l.item.title || ''} » ` + tr('ebm.lot.ligneOffre', { prix: eurEbay(p), offre: eurEbay(o.accepte), pct: p > 0 ? Math.round(o.accepte / p * 100) : '—' }) + (o.sousMoitie ? ' — ' + tr('ebm.lot.moitie') : '');
      }).join('')
      : '';
    const ok = await askConfirm({
      title: tr(plusieursPub ? 'ebm.lot.titreCompte' : 'ebm.lot.titre', { n: lot.length, compte: nomCompteLot }),
      desc: tr('ebm.lot.deA', { de: quand(premiere), a: quand(derniere) })
        + '\n' + tr('ebm.lot.frais', { montant: eurEbay(lot.reduce((s, x) => s + x.v.fees, 0)) }) + (progConnues.length ? ' ' + tr('ebm.lot.dontProg', { montant: eurEbay(totalProg) }) : '') + (progPayante ? ' — ' + tr('ebm.lot.facturees') : '.')
        + (progPasSu ? '\n' + tr('ebm.lot.progPasSu', { n: progPasSu }) : '')
        + '\n' + tr('ebm.lot.ebayMet')
        + texteOffres,
      ok: tr('ebm.ok.programmer'), cancel: tr('rt.annuler'),
    });
    if (!ok) return;
    if (besoinCompris) changerRythme({ risqueCompris: true });
    if (plusieursPub && onCompte) onCompte(compteLot);
    const bilan = { programmees: [], refusees: [], incertaines: [] };
    setEnvoi({ en: 0, total: lot.length });
    for (let i = 0; i < lot.length; i++) {
      const { l, v } = lot[i];
      setEnvoi({ en: i + 1, total: lot.length });
      // (6 octobre) L'UUID déjà RANGÉ en base est GARDÉ : la copie de l'écran
      // peut être périmée (un essai « incertain » qui l'a rangé, un autre
      // onglet). En tirer un nouveau ôterait la protection 488 d'eBay — et un
      // second essai créerait une seconde annonce. On relit, on garde l'existant ;
      // écriture ratée ⇒ on n'envoie pas celle-là.
      let uuid = l.d.uuid || '';
      if (!uuid) {
        const neuf = uuidEnvoiEbay();
        let dejaRange = '';
        const w = await modifierBrouillonsEbay((items) => { const cur = items[l.d.id]; if (cur && cur.uuid) { dejaRange = String(cur.uuid); return false; } if (cur) items[l.d.id] = { ...cur, uuid: neuf }; return items; });
        if (!w.ok) { bilan.refusees.push({ d: l.d, err: tr('ebl.br.preparer') }); continue; }
        uuid = dejaRange || neuf;
        if (onBrouillons) onBrouillons(w.items);
      }
      const corps = { action: 'programmer', confirme: true, uuid, fraisVus: v.fees, scheduleTime: l.h.utc || '', item: l.item, ...corpsCompteEbay(compteLot) };
      let r = await appelEbay(corps);
      const incertain = (x) => x.code === 0 || !x.j || x.code === 504 || (x.j && x.j.reason === 'incertain');
      // Le premier envoi a PEUT-ÊTRE créé l'annonce : ce doute ne s'efface plus.
      const repris = incertain(r);
      if (repris) {
        // On regarde d'abord CHEZ eBAY si elle est partie (par son SKU, forme
        // canonique), avant de redemander quoi que ce soit — puis UN seul
        // nouvel essai, avec le MÊME identifiant d'envoi.
        const p = await appelEbay({ action: 'programmees', ...corpsCompteEbay(compteLot) });
        const trouve = p.j && p.j.ok ? [...(p.j.items || []), ...(p.j.enLigne || [])].find((x) => x && skuCanon(x.sku) === l.sku) : null;
        if (trouve) r = { code: 200, j: { ok: true, itemId: trouve.itemId, debut: trouve.debut || null, retrouvee: true } };
        else if (p.j && p.j.ok) r = await appelEbay(corps);
      }
      let j = r.j || {};
      // Au second essai, la route peut retrouver la paire elle-même (« déjà
      // programmée / déjà en ligne », avec son numéro d'annonce) : c'est la
      // PREUVE qu'elle existe — le premier envoi est passé.
      if (repris && !j.ok && r.code === 409 && /^deja-/.test(String(j.reason || '')) && j.itemId) j = { ok: true, itemId: String(j.itemId), debut: j.debut && Number.isFinite(Date.parse(j.debut)) ? j.debut : null, retrouvee: true };
      if(j.ok && l.item.offre && (repris || !j.offre)){
        const expected={accepte:l.item.offre.accepte,refuse:l.item.offre.refuse ?? null};
        const lu=await appelEbay({action:'regleoffrelire',itemIds:[String(j.itemId)],attendues:{[String(j.itemId)]:expected},...corpsCompteEbay(compteLot)});
        const lecture=lu.j?.lectures?.[String(j.itemId)];
        const conforme=lecture?.lu===true && lecture.offresActives===true && centsR(lecture.accepte)===centsR(expected.accepte) && centsR(lecture.refuse)===centsR(expected.refuse);
        j.offre={lecture:lecture || null,verifie:lecture?.lu===true?conforme:null,range:lu.j?.range===true};
      }
      if (j.ok) {
        const enLigne = !!(l.h.immediat || j.enLigneMaintenant);
        const offre=l.item.offre?messageOffreCreation(j.offre,l.item.offre):null;
        bilan.programmees.push({d:l.d,debut:j.debut,enLigne,offre});
        const wRange = await modifierBrouillonsEbay((items) => { if (items[l.d.id]) items[l.d.id] = { ...items[l.d.id], etatBrouillon: enLigne ? 'en-ligne' : 'programmee', programme: { itemId: j.itemId, debut: j.debut || null, fin: j.fin || null, demande: l.h.utc || null, sku: l.sku, enLigneMaintenant: !!j.enLigneMaintenant, at: Date.now(), compte: compteLot, pseudo: plusieursPub ? nomCompteLot : '' }, ...(plusieursPub ? { compte: compteLot } : {}), envoi: { ok: true, at: Date.now() } }; return items; });
        if (!(wRange && wRange.ok)) bilan.pasRanges = [...(bilan.pasRanges || []), String(j.itemId || '')];   // (29 déc., revue) dit à la fin du lot
      } else if (repris || incertain(r)) {
        // ⚠️ Un REFUS au second essai (frais, vérification, liste illisible)
        // ne prouve pas que le premier n'a rien créé : ça reste « incertaine »,
        // et le brouillon n'est JAMAIS marqué « échec » (il serait reprogrammé
        // ou republié — une seconde annonce).
        const pourquoi = j.error && repris && !incertain(r) ? ' ' + tr('ebm.lot.secondEssai', { m: j.error }) : '';
        bilan.incertaines.push({ d: l.d, err: repris && !incertain(r)
          ? tr('ebm.lot.premierEnvoi', { pourquoi })
          : (j.error || tr('ebm.lot.incertain')) });
      } else {
        const err = texteRefusEbay(j, 'rea.refus.lot');   // (29 déc., revue) ce qui ne va pas, puis le geste
        bilan.refusees.push({ d: l.d, err });
        await modifierBrouillonsEbay((items) => { if (items[l.d.id]) items[l.d.id] = { ...items[l.d.id], envoi: { ok: false, err, at: Date.now() } }; return items; });
      }
    }
    setEnvoi({ bilan });
    const fin = await lireBrouillonsEbay();
    if (fin && onBrouillons) onBrouillons(fin);
    if (onFini) onFini();
  };

  // ── RENDU ──
  const inp = { boxSizing: 'border-box', border: '1px solid transparent', background: E.card2, color: E.text, borderRadius: 12, padding: '10px 11px', fontSize: 17, fontFamily: 'inherit', outline: 'none' };
  const lab = { fontSize: 12, color: E.muted, display: 'block', marginBottom: 5, fontWeight: 400 };
  const pastille = (actif) => ({ border: `1px solid ${actif ? E.accent : E.border}`, background: actif ? `${E.accent}22` : 'transparent', color: actif ? E.text : E.muted, borderRadius: 999, padding: '7px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' });
  const groupes = [];
  for (const l of lignes) { const g = groupes[groupes.length - 1]; if (g && g.date === l.h.date) g.lignes.push(l); else groupes.push({ date: l.h.date, lignes: [l] }); }
  const exclues = analyse.filter((x) => !x.item);
  const auj = partsParis(maintenant).date;
  const dateLibre = depart.mode === 'libre' ? depart.date : (departConcret && departConcret.date) || auj;
  const heureLibre = depart.mode === 'libre' ? depart.heure : (departConcret && departConcret.heure) || '20:00';
  const bilan = envoi && envoi.bilan;
  return (
    <div data-planif="1" style={{ background: E.card, border: `1px solid ${E.accent}`, borderRadius: 14, padding: '14px', marginTop: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{ flex: 1, fontSize: 17, fontWeight: 700, color: E.text }}>{tr('ebx.programmerSelection2', { length: brouillons.length })}</span>
        <button type="button" className="sb-rond" data-planif-fermer="" onClick={onFermer} aria-label={tr('fd.fermer')} style={{ width: 44, height: 44, minWidth: 44, minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', color: E.muted, cursor: 'pointer', padding: 0 }}><Icon name="close" size={18}/></button>
      </div>
      <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 10 }}>{tr('rea.plan.court')} <Pourquoi titre={tr('rea.plan.court')}>{tr('ebx.ebayMetLigneHeures')}</Pourquoi></div>

      {bilan ? (
        <div data-planif-bilan="1" data-programmees={bilan.programmees.length} data-refusees={bilan.refusees.length} data-incertaines={bilan.incertaines.length} style={{ fontSize: 13, color: E.text, lineHeight: 1.55 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{tr('ebl.prog.bilan', { n: bilan.programmees.length, total: bilan.programmees.length + bilan.refusees.length + bilan.incertaines.length })}{bilan.refusees.length ? ' · ' + tr('ebl.prog.refusees', { n: bilan.refusees.length }) : ''}{bilan.incertaines.length ? ' · ' + tr('ebl.prog.incertaines', { n: bilan.incertaines.length }) : ''}</div>
          {bilan.programmees.filter((x) => x.enLigne).length > 0 && <div style={{ color: E.warn, marginTop: 4 }}>{tr('ebl.prog.toutDeSuite')} {bilan.programmees.filter((x) => x.enLigne).map((x) => (x.d.numero ? `N°\u00a0${cleNum(x.d.numero)}` : x.d.titre)).join(', ')}</div>}
          {(bilan.pasRanges || []).length > 0 && <div data-planif-pas-range={bilan.pasRanges.length} style={{ color: E.warn, marginTop: 4 }}>{bilan.pasRanges.map((id) => tr('rea.pub.pasRange', { id })).join(' ')}</div>}
          {bilan.programmees.filter(x=>x.offre).map(x=><div key={x.d.id} data-planif-offre={x.d.id} style={{fontSize:12,color:x.offre.ok?E.muted:E.warn,marginTop:6}}>{x.d.titre} · {x.offre.msg}</div>)}
          {[...bilan.refusees.map((x) => ({ ...x, k: 'refusée' })), ...bilan.incertaines.map((x) => ({ ...x, k: 'incertaine' }))].map((x) => (
            <div key={x.d.id} data-planif-refus={x.d.id} style={{ color: E.warn, marginTop: 4 }}>{x.d.numero ? `N°\u00a0${cleNum(x.d.numero)}` : x.d.titre} — {x.err}</div>
          ))}
          <button type="button" onClick={onFermer} style={{ marginTop: 10, border: `1px solid ${E.border}`, background: 'transparent', color: E.text, borderRadius: 12, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{tr('ebl.prog.termine')}</button>
        </div>
      ) : (<>
        {/* (9 octobre) SUR QUEL COMPTE eBAY — seulement s'il y en a plusieurs.
            Changer de compte efface les frais vérifiés (ils sont propres à
            chaque compte). */}
        {plusieursPub && (
          <div data-planif-compte={compteLot} style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label htmlFor="vrm-ebay-compte-lot" style={{ ...lab, marginBottom: 0 }}>{tr('ebx.programmerCompte')}</label>
            <select id="vrm-ebay-compte-lot" value={compteLot} disabled={!!envoi || verifEnCours} onChange={(e) => { setCompteLotChoisi(e.target.value); setVerifs({}); }}
              style={{ flex: '0 1 240px', maxWidth: '100%', padding: '8px 11px', borderRadius: 12, border: `1px solid ${E.border}`, background: E.card2, color: E.text, fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' }}>
              {comptesPub.map((c) => <option key={c.ref} value={c.ref}>{nomCompteEbay(c)}</option>)}
            </select>
          </div>
        )}
        {/* DÉPART */}
        <div style={{ marginBottom: 10 }}>
          <span style={lab}>{tr('ebx.premiereMiseLigne')}</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {rythme.preregles.map((p) => <button key={p.id} type="button" data-planif-preset={p.id} aria-pressed={depart.mode === 'preset' && depart.id === p.id} onClick={() => { setDepart({ mode: 'preset', id: p.id }); if (!envoi && !verifEnCours) setAncre(ancreDe()); }} style={pastille(depart.mode === 'preset' && depart.id === p.id)}>{libellePreregle(p)}</button>)}
            <button type="button" data-planif-libre="1" aria-pressed={depart.mode === 'libre'} onClick={() => setDepart({ mode: 'libre', date: dateLibre, heure: heureLibre })} style={pastille(depart.mode === 'libre')}>{tr('partout.demande.choisir')}</button>
            <button type="button" data-planif-preregles="1" onClick={() => setEditPre((x) => !x)} style={{ ...pastille(false), border: 'none', color: E.accentSoft }}>{editPre ? tr('ebx.fermerPrereglages') : tr('ebx.modifierPrereglages')}</button>
          </div>
          {depart.mode === 'libre' && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <input type="date" data-planif-depart-date="1" value={depart.date || ''} min={auj} onChange={(e) => setDepart((x) => ({ ...x, date: e.target.value }))} style={{ ...inp, width: 170 }} />
              <input type="time" data-planif-depart-heure="1" value={depart.heure || ''} onChange={(e) => setDepart((x) => ({ ...x, heure: e.target.value }))} style={{ ...inp, width: 120 }} />
            </div>
          )}
          {editPre && (
            <div data-planif-edit-preregles="1" style={{ marginTop: 8, background: E.card2, borderRadius: 12, padding: '10px 11px' }}>
              {rythme.preregles.map((p, i) => p.jour === 'maintenant' ? null : (
                <div key={p.id} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                  <select value={p.jour} onChange={(e) => changerRythme({ preregles: rythme.preregles.map((q, k) => k === i ? { ...q, jour: e.target.value } : q) })} style={{ ...inp, padding: '8px 9px' }}>
                    <option value="auj">{tr('se.prog.aujourdhui')}</option><option value="demain">{tr('grp.coucou.plafondCourt')}</option>
                    {nomsJours('long').map((n, k) => <option key={k} value={'dow' + k}>{n.replace(/^./, (c) => c.toUpperCase())}</option>)}
                  </select>
                  <input type="time" value={p.heure} onChange={(e) => changerRythme({ preregles: rythme.preregles.map((q, k) => k === i ? { ...q, heure: e.target.value } : q) })} style={{ ...inp, width: 120, padding: '8px 9px' }} />
                  <button type="button" onClick={() => changerRythme({ preregles: rythme.preregles.filter((_, k) => k !== i) })} style={{ ...pastille(false), padding: '6px 10px' }}>{tr('rpg.retirer')}</button>
                </div>
              ))}
              {rythme.preregles.length < 8 && <button type="button" onClick={() => changerRythme({ preregles: [...rythme.preregles, { id: 'p' + Date.now().toString(36), jour: 'demain', heure: '20:00' }] })} style={{ ...pastille(false), border: 'none', color: E.accentSoft, padding: '4px 0' }}>{tr('ebx.ajouterPrereglage')}</button>}
              <div style={{ fontSize: 11, color: E.muted, marginTop: 4 }}>{tr('ebx.enregistresTousAppareils')}</div>
            </div>
          )}
        </div>
        {/* RYTHME */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginBottom: 10 }}>
          <label><span style={lab}>{tr('sa.par.jour')}</span><input type="number" min="1" max="50" inputMode="numeric" data-planif-parjour="1" value={rythme.parJour} onChange={(e) => changerRythme({ parJour: Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)) })} style={{ ...inp, width: '100%' }} /></label>
          <label><span style={lab}>{tr('fm.de')}</span><input type="time" data-planif-de="1" value={rythme.de} onChange={(e) => changerRythme({ de: e.target.value })} style={{ ...inp, width: '100%' }} /></label>
          <label><span style={lab}>À</span><input type="time" data-planif-a="1" value={rythme.a} onChange={(e) => changerRythme({ a: e.target.value })} style={{ ...inp, width: '100%' }} /></label>
          <label><span style={lab}>{tr('ebx.toutes')}</span><select data-planif-ecart="1" value={rythme.ecart} onChange={(e) => changerRythme({ ecart: Number(e.target.value) })} style={{ ...inp, width: '100%' }}>{EBAY_ECARTS.map((m) => <option key={m} value={m}>{m < 60 ? tr('srv.d.m', { m }) : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`}</option>)}</select></label>
          <label><span style={lab}>{tr('lbcplus.repub.ordre')}</span><select data-planif-ordre="1" value={rythme.ordre} onChange={(e) => changerRythme({ ordre: e.target.value })} style={{ ...inp, width: '100%' }}><option value="selection">{tr('ebx.selection')}</option><option value="numero">{tr('ebx.croissant')}</option><option value="prix">{tr('ebx.prixCroissant')}</option></select></label>
        </div>
        <div style={{ marginBottom: 12 }}>
          <span style={lab}>{tr('ebay.remise.duree')}</span>
          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5, 6, 0].map((k) => <button key={k} type="button" data-planif-jour={k} aria-pressed={!!rythme.jours[k]} aria-label={nomsJours('long')[k]} onClick={() => changerRythme({ jours: rythme.jours.map((v, i) => i === k ? !v : v) })} style={{ ...pastille(!!rythme.jours[k]), minWidth: 44, minHeight: 44, padding: '7px 0', textAlign: 'center' }}>{nomsJours('narrow')[k]}</button>)}
          </div>
        </div>

        {/* LIMITES DE VENTE (lues chez eBay) */}
        <div data-planif-limites={limites === undefined ? 'charge' : limites && limites.ok ? 'lu' : 'pas-su'} style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 10 }}>
          {limites === undefined ? tr('ebx.lisLimitesVenteEbay')
            : limites && limites.ok ? (<>{tr('ebx.limiteEbay')} <b style={{ color: E.text }}>{limites.quantite != null ? tr('ebx.annonces2', { quantite: limites.quantite }) : tr('ebx.annonces3')}</b> {tr('achats.texte2')} <b style={{ color: E.text }}>{limites.montant != null ? eurLimite(limites.montant) : '—'}</b> {tr('ebx.mois')}
                {limites.quantite != null && enLigne0 != null && programmees0 != null && lignes.length + enLigne0 + programmees0 > limites.quantite && <span data-planif-limite-depassee="1" style={{ color: E.warn }}>{' '}{tr('ebx.lotAnnonceLigneProgrammee', { length: lignes.length, n: enLigne0 + programmees0, quantite: limites.quantite })}</span>}
                {limites.montant != null && montantEnVente != null && montantLot + montantEnVente > limites.montant && <span data-planif-montant-depasse="1" style={{ color: E.warn }}>{' '}{tr('ebx.montantLotDepasseLimite', { eurEbay: eurLimite(montantLot + montantEnVente) })}</span>}
                {limites.montant != null && montantEnVente == null ? <span data-planif-montant="pas-su">{' '}{tr('rea.montantPasSu')}</span> : null}
                {limites.montant != null && montantEnVente != null && limiteCompte.ecartees > 0 ? <span data-planif-montant-ecartees={limiteCompte.ecartees}>{' '}{tr('rea.montantEcartees', { n: limiteCompte.ecartees })}</span> : null}</>)
            : <>{tr('ebx.limitesVenteEbay')}{limites && limites.reason === 'scope' ? ' ' + tr('ebx.ebayAutoriseVrmLire') : ' ' + tr('ebx.ebayRepondu')} {tr('ebx.ebayRefuseraLuiMeme')}</>}
        </div>

        {/* APERÇU EXACT */}
        {plan.erreur ? <div data-planif-erreur="1" style={{ fontSize: 13, color: E.warn, marginBottom: 10 }}>{plan.erreur}</div> : (
          <div data-planif-apercu={lignes.length} style={{ background: E.card2, borderRadius: 12, padding: '10px 12px', marginBottom: 10 }}>
            {groupes.map((g) => (
              <div key={g.date} data-planif-jour-groupe={g.date} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: E.muted, textTransform:'none', letterSpacing: 0.6, marginBottom: 4 }}>{jourParisTexte(g.date)}</div>
                {g.lignes.map((l) => {
                  const v = verifDe(l);
                  return (
                    <div key={l.d.id} data-planif-ligne={l.d.id} data-heure-paris={`${l.h.date} ${l.h.heure}`} data-utc={l.h.utc} data-immediat={l.h.immediat ? '1' : '0'} style={{ display: 'flex', gap: 10, alignItems: 'baseline', padding: '4px 0', flexWrap: 'wrap' }}>
                      <span className="vrm-display" style={{ fontSize: 15, fontWeight: 700, color: E.text, width: 92, flexShrink: 0 }}>{l.h.immediat ? tr('ebx.toutSuite') : l.h.heure}</span>
                      <span style={{ flex: '1 1 140px', minWidth: 0, fontSize: 13, color: E.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.d.numero ? <b>N°{'\u00a0'}{cleNum(l.d.numero)} · </b> : null}{l.d.titre}</span>
                      {v && v.etat === 'ok' && <span data-planif-frais={l.d.id} data-frais-total={v.fees == null ? 'pas-su' : String(v.fees)} data-frais-programmation={l.h.immediat ? 'sans' : (v.frais && v.frais.programmation != null ? String(v.frais.programmation) : 'pas-su')} style={{ flexBasis: '100%', paddingLeft: 102, fontSize: 12, color: E.muted, lineHeight: 1.45 }}>
                        {lignesFraisEbay(v.frais, !l.h.immediat).map((f) => `${f.nom} ${f.montant == null ? tr('ebm.pasSu') : eurEbay(f.montant)}`).join(' · ')} {tr('ebx.total2')} {v.fees == null ? tr('stats.su') : eurEbay(v.fees)}
                      </span>}
                      {v && v.etat === 'en-cours' && <span style={{ flexBasis: '100%', paddingLeft: 102, fontSize: 12, color: E.muted }}>{tr('eba.verif')}</span>}
                      {v && (v.etat === 'refus' || v.etat === 'erreur') && <span data-planif-verif-refus={l.d.id} style={{ flexBasis: '100%', paddingLeft: 102, fontSize: 12, color: E.warn, lineHeight: 1.45 }}>⚠️ {v.err}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
            {!lignes.length && <div style={{ fontSize: 13, color: E.muted }}>{tr('ebx.programmerCetteSelection')}</div>}
            {plan.horsHorizon > 0 && <div data-planif-hors-horizon={plan.horsHorizon} style={{ fontSize: 12, color: E.warn, lineHeight: 1.45, marginTop: 4 }}>{tr('ebm.lot.horsHorizon', { n: plan.horsHorizon })}</div>}
          </div>
        )}
        {exclues.length > 0 && (
          <div data-planif-exclues={exclues.length} style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 10 }}>
            <b style={{ color: E.text }}>{tr('ebm.lot.exclues', { n: exclues.length })}</b> {exclues.map((x) => `${x.d.numero ? 'N°\u00a0' + cleNum(x.d.numero) : (x.d.titre || tr('ebm.sansTitre'))} (${x.raison})`).join(' · ')}.
          </div>
        )}
        {ventes && Array.isArray(ventes.pasSu) && ventes.pasSu.length > 0 && <div data-planif-pas-su={ventes.pasSu.length} style={{ fontSize: 13, color: E.warn, lineHeight: 1.5, marginBottom: 10 }}>{tr('ebm.plan.pasSu', { quoi: listePasSu(ventes.pasSu) })}</div>}
        {(!ventes || ventes.enCours) && lignes.length > 0 && <div data-planif-ventes-en-cours="1" style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 10 }}>{tr('ebx.verifieCesArticlesSont')}</div>}

        {/* LES FRAIS, LUS CHEZ eBAY */}
        {lignes.length > 0 && !plan.erreur && (
          <button type="button" data-planif-verifier="1" disabled={verifEnCours} onClick={verifier} style={{ width: '100%', border: `1px solid ${E.border}`, background: E.card2, color: E.text, borderRadius: 999, padding: '12px 16px', fontSize: 15, fontWeight: 700, cursor: verifEnCours ? 'default' : 'pointer', fontFamily: 'inherit', opacity: verifEnCours ? 0.6 : 1, marginBottom: 10 }}>{verifEnCours ? tr('eba.verif') : (nonVerifiees ? tr('ebx.verifierFraisChezEbay', { length: lignes.length }) : tr('ebx.reverifierFrais'))}</button>
        )}
        {pretes.length > 0 && (
          <div data-planif-total={totalConnu ? String(Math.round(total * 100) / 100) : 'partiel'} data-planif-prog-total={String(Math.round(totalProg * 100) / 100)} data-planif-prog-pas-su={progPasSu} style={{ fontSize: 13, color: E.text, lineHeight: 1.55, marginBottom: 10 }}>
            {tr('ebx.fraisAnnoncesEbay')} <b>{eurEbay(total)}</b>{totalConnu ? ' ' + tr('ebx.annonce2', { n: pretes.length }) : ' ' + tr('ebx.annonceVerifiee', { n: pretes.length, length2: lignes.length })}{progConnues.length ? <> {tr('ebx.dontProgrammation')} <b>{eurEbay(totalProg)}</b></> : null}{progPasSu ? <> {tr('ebm.plan.fraisProgPasSu', { n: progPasSu })}</> : null} {tr('ebx.avantRemiseEventuelle')}
            {progPayante && <div data-planif-non-rembourse="1" style={{ color: E.warn }}>{tr('ebx.programmationFactureeCreationNon')}</div>}
          </div>
        )}
        {perime && <div style={{ fontSize: 13, color: E.warn, marginBottom: 10 }}>{tr('ebx.heureMoinsMinChange')}</div>}
        {/* LE RISQUE, DIT AVANT SA PREMIÈRE PROGRAMMATION */}
        {besoinCompris && pretes.length > 0 && (
          <label data-planif-risque="1" style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: 13, color: E.text, lineHeight: 1.5, background: `${E.warn}14`, border: `1px solid ${E.warn}`, borderRadius: 12, padding: '10px 12px', marginBottom: 10, cursor: 'pointer' }}>
            <input type="checkbox" data-planif-compris="1" checked={compris} onChange={(e) => setCompris(e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0, marginTop: 1, accentColor: E.accent }} />
            <span><b>{tr('ebx.annulationGarantie')}</b> ; <b>{tr('ebx.venduAilleursAvantHeure')}</b>{tr('ebx.peutPartirCompris')}</span>
          </label>
        )}
        {envoi && !envoi.bilan && <div style={{ fontSize: 13, color: E.muted, marginBottom: 8 }}>{tr('ebx.envoiEbay', { en: envoi.en, total: envoi.total })}</div>}
        <BoutonNatif variante="plein" large indisponible={!peutConfirmer} onClick={confirmer} attrs={{ 'data-planif-confirmer': pretes.length, disabled: !!(!peutConfirmer) }}>
          {pretes.length ? tr('ebx.programmerAnnonce', { n: pretes.length, v2: totalConnu ? ` — ${eurEbay(total)}` : '' }) : tr('ebx.verifieAbordFrais')}
        </BoutonNatif>
      </>)}
    </div>
  );
}

// ── eBay → Annonces · PROGRAMMÉES (5 octobre) ────────────────────────────────
// Ce qu'eBay mettra en ligne, groupé par jour (heure de Paris). La vérité est
// la liste qu'eBay rend (`ebay_programmees`) ; ce que VRM vient de programmer
// s'y ajoute en attendant la relecture. Statuts : Programmée · En ligne ·
// « Pas partie à l'heure » (plus de 30 min après l'heure, eBay la garde
// toujours en attente) · « à relire » (l'heure est passée depuis la dernière
// lecture : on ne suppose rien).
const SELLER_HUB_PROGRAMMEES = 'https://www.ebay.fr/sh/lst/scheduled';   // adresse non mesurée (eBay bloque nos lectures) : un repli, pas une promesse
// ── UN BROUILLON « PROGRAMMÉE » N'EST QU'UN REPLI EN ATTENDANT eBAY (6 octobre)
// Revue contradictoire, prouvée : rien ne faisait sortir un brouillon de l'état
// « programmee » (sauf « Annuler » de la liste). Annulée depuis l'alerte, dans
// le Seller Hub, passée en ligne, ou terminée : l'entrée revenait depuis le
// brouillon, et l'alerte « à annuler » réapparaissait AUSSITÔT — avec, au
// second clic, « annule-la dans le Seller Hub » pour une chose qui n'existe
// plus ; une annonce terminée restait « je relis chez eBay » pour toujours.
// UNE règle pour la liste des programmées ET l'alerte (§11) : le brouillon
// compte tant qu'eBay n'a pas été relu, COMPLET, APRÈS la programmation (2 min
// de marge : l'horloge du serveur n'est pas celle de l'appareil, et eBay met
// un moment à lister une annonce neuve) ; partie en ligne ⇒ elle n'est plus
// « programmée ». `P` : `ebay_programmees` lue ({items, enLigne, capturedAt,
// complet}) ; pas lue ⇒ on garde ce que VRM sait.
const BROUILLON_RELU_MARGE_MS = 2 * 60000;
function brouillonEncoreAttendu(pr, P) {
  if (!pr || !pr.itemId) return false;
  if (!P || typeof P !== 'object') return true;
  const id = String(pr.itemId);
  if ((Array.isArray(P.enLigne) ? P.enLigne : []).some((x) => String(x && x.itemId) === id)) return false;
  const lu = Number(P.capturedAt) || 0, fait = Number(pr.at) || 0;
  if (P.complet !== false && lu && fait && lu > fait + BROUILLON_RELU_MARGE_MS) return false;
  return true;
}
// Les programmées connues : la liste d'eBay, puis ce que VRM vient de
// programmer et qu'eBay n'a pas encore relu. UNE règle pour l'écran et
// l'alerte (§11) — `listeProgrammees` et `EbayProgrammees` la rendent.
function programmeesConnues(P, brouillons, avecLu) {
  const out = [];
  const vus = new Set();
  for (const p of ((P && Array.isArray(P.items)) ? P.items : [])) { if (!p || !p.itemId) continue; vus.add(String(p.itemId)); out.push(avecLu ? { ...p, lu: true } : p); }
  for (const d of Object.values(brouillons && typeof brouillons === 'object' ? brouillons : {})) {
    const pr = d && d.etatBrouillon === 'programmee' && d.programme;
    if (!pr || !pr.itemId || vus.has(String(pr.itemId)) || !brouillonEncoreAttendu(pr, P)) continue;
    vus.add(String(pr.itemId));
    // (9 octobre) Le compte eBay où VRM l'a programmée (rangé avec l'envoi).
    const p = { itemId: String(pr.itemId), sku: pr.sku || (d.numero ? skuEbayDe(d.numero) : ''), title: d.titre, price: d.prix, debut: pr.debut || pr.demande, photo: d.cover || (d.photos || [])[0] || '', _compte: pr.compte || 'principal', _pseudo: pr.pseudo || '' };
    out.push(avecLu ? { ...p, lu: false } : p);
  }
  return out;
}
function EbayProgrammees({ enLecture = false, programmees, brouillons, onRelire, onAnnule, vue = '*', comptesEbay }) {
  const E = EBAY_SKIN;
  const [deplacer, setDeplacer] = React.useState(null);   // {itemId, date, heure}
  const [infos, setInfos] = React.useState({});           // itemId → {texte, refus, lien}
  const [geste, setGeste] = React.useState('');
  const maintenant = Date.now();
  const relu = React.useRef(false);
  const P = programmees && typeof programmees === 'object' ? programmees : null;
  const etat = programmees === undefined ? 'charge' : programmees === null ? 'pas-su' : programmees === 'jamais' ? 'jamais' : 'lu';
  // La liste d'eBay, puis ce que VRM vient de programmer et qu'eBay n'a pas
  // encore relu — tant qu'il est encore attendu (`brouillonEncoreAttendu`).
  // (9 octobre) La vue d'UN compte ne montre que ses programmées.
  const lignes = React.useMemo(() => programmeesConnues(P, brouillons, true)
    .filter((l) => dansVueEbay(l, vue))
    .sort((a, b) => (Date.parse(a.debut) || 0) - (Date.parse(b.debut) || 0)), [programmees, brouillons, vue]);
  const melangeProg = Array.isArray(comptesEbay) && comptesEbay.length >= 2 && new Set(lignes.map((l) => l._compte)).size > 1;
  // (24 déc., ebay-p0) Les heures montrées et déplacées : celles du site du compte.
  // ⚠️ (29 déc., revue) …du compte de CHAQUE ligne (`avecFuseauEbay`), plus celui de la première ligne pour toutes : en « Tous les
  // comptes », une annonce eBay.fr prévue à 19:00 s'affichait 18:00 (heure de Londres) et se déplaçait d'une heure.
  const fz = (l, fn) => avecFuseauEbay(fuseauCompteEbay(l && l._compte), fn);
  const enLigneIds = new Set(((P && P.enLigne) || []).map((x) => String(x && x.itemId)));
  const capture = P && P.capturedAt ? Number(P.capturedAt) : null;
  const statut = (l) => {
    if (enLigneIds.has(String(l.itemId))) return 'en-ligne';
    const t = Date.parse(l.debut || '');
    if (!Number.isFinite(t) || maintenant < t) return 'programmee';
    if (l.lu && capture && capture > t + 30 * 60000 && maintenant > t + 30 * 60000) return 'pas-partie';
    return 'a-relire';
  };
  // Une heure passée depuis la dernière lecture : on relit chez eBay (une fois).
  const aRelire = lignes.some((l) => statut(l) === 'a-relire');
  React.useEffect(() => { if (aRelire && !relu.current && onRelire) { relu.current = true; onRelire(); } }, [aRelire]);
  const annuler = async (l) => {
    const t = Date.parse(l.debut || '');
    const ok = await askConfirm({
      title: Number.isFinite(t) ? tr('ebm.annul.titreLe', { quand: fz(l, () => quandParisTexte(t)) }) : tr('ebm.annul.titre'),
      desc: tr('ebx.annulationVrmGarantieVrm', { v: l.title || l.itemId, v2: numDeSkuEbay(l.sku) ? ` · N°${numDeSkuEbay(l.sku)}` : '' }),
      ok: tr('ebm.ok.annulation'), cancel: 'Non', danger: true,
    });
    if (!ok) return;
    setGeste('annuler:' + l.itemId);
    const { code, j } = await appelEbay({ action: 'deprogrammer', itemId: String(l.itemId), confirme: true, ...corpsCompteEbay(l._compte) });
    let info;
    if (j && j.ok) info = { texte: j.verifie === true ? tr('ebx.ebayAnnuleProgrammationVerifie') : tr('ebx.ebayReponduAnnuleeReverifier'), ok: true };
    else if (code === 0 || !j || code === 504 || (j && j.reason === 'incertain')) info = { texte: (j && j.error) || tr('ebm.annul.incertain'), refus: true, lien: true };
    else info = { texte: tr('ebm.ebayRepondu', { m: (j && j.error) || tr('ebm.refus') }) + (j && j.enLigne ? '' : ' ' + tr('ebm.annul.sellerHub')), refus: true, lien: !(j && j.enLigne) };
    setInfos((m) => ({ ...m, [l.itemId]: info }));
    setGeste('');
    if (info.ok && onAnnule) onAnnule(String(l.itemId));
  };
  const validerDeplacer = async (l) => {
    const r = fz(l, () => parisVersUtc(deplacer.date, deplacer.heure));
    if (r.ambigu || r.inexistant || r.invalide) { setInfos((m) => ({ ...m, [l.itemId]: { texte: r.ambigu ? tr('ebx.cetteHeureExisteDeux') : r.inexistant ? tr('ebx.cetteHeureExisteCette') : tr('p2.quand.choisis'), refus: true } })); return; }
    if (r.ms < Date.now() + PLANIF_MIN_MS || r.ms > Date.now() + PLANIF_HORIZON_MS) { setInfos((m) => ({ ...m, [l.itemId]: { texte: tr('ebx.entreMinutesSemainesAvance'), refus: true } })); return; }
    const ok = await askConfirm({ title: tr('ebx.mettreLigne', { v: fz(l, () => quandParisTexte(r.ms)) }), desc: tr('ebx.heureParisMinEbay', { v: l.title || l.itemId }), ok: tr('ebm.ok.deplacer'), cancel: tr('rt.annuler') });
    if (!ok) return;
    setGeste('deplacer:' + l.itemId);
    const { code, j } = await appelEbay({ action: 'reprogrammer', itemId: String(l.itemId), scheduleTime: new Date(r.ms).toISOString(), confirme: true, ...corpsCompteEbay(l._compte) });
    const incertaine = !(j && j.ok) && (code === 0 || !j || code === 504 || (j && j.reason === 'incertain'));
    setInfos((m) => ({ ...m, [l.itemId]: j && j.ok ? { texte: tr('ebx.ebayMettraLigne', { v: fz(l, () => quandParisTexte(Date.parse(j.debut || j.demande))) }), ok: true }
      : incertaine ? { texte: (j && j.error) || tr('ebm.heure.incertain'), refus: true }
      : { texte: texteRefusEbay(j, 'rea.refus.deplacer'), refus: true } }));   // (29 déc., revue) la phrase et le geste d'eBay, traduits — plus « « refus » » en dur
    setGeste(''); setDeplacer(null);
    if (j && j.ok && onRelire) onRelire();
  };
  if (etat === 'lu' && !lignes.length) return null;
  const groupes = [];
  for (const l of lignes) { const t = Date.parse(l.debut || ''); const date = Number.isFinite(t) ? fz(l, () => partsParis(t).date) : 'inconnue'; const g = groupes[groupes.length - 1]; if (g && g.date === date) g.lignes.push(l); else groupes.push({ date, lignes: [l] }); }
  const btn = { border: `1px solid ${E.border}`, background: 'transparent', color: E.text, borderRadius: 12, padding: '7px 11px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };
  const inp = { boxSizing: 'border-box', border: '1px solid transparent', background: E.card2, color: E.text, borderRadius: 12, padding: '8px 10px', fontSize: 17, fontFamily: 'inherit', outline: 'none' };
  return (
    <div data-ebay-programmees={etat} data-nb={lignes.length} style={{ background: E.card, border: `1px solid ${E.border}`, borderRadius: 14, padding: '12px 14px', marginTop: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
        <span style={{ flex: '1 1 auto', fontSize: 17, fontWeight: 700, color: E.text }}>{tr('ebx.programmeesEbay', { v: lignes.length ? ` (${lignes.length})` : '' })}</span>
        {onRelire && <button type="button" data-prog-relire="1" onClick={onRelire} style={{ ...btn, border: 'none', padding: '4px 0', color: E.accentSoft }}>{tr('epubl.liv.relire')}</button>}
      </div>
      {etat === 'charge' && <span className="ebt-os ebv-os" role="status" data-lecture-os=""><span className="vrm-sr">{tr('fpx.lectureEnCours')}</span></span>}
      {etat === 'jamais' && enLecture && <span className="ebt-os ebv-os" role="status" data-lecture-os=""><span className="vrm-sr">{tr('sp.lecture')}</span></span>}
      {(etat === 'pas-su' || (etat === 'jamais' && !enLecture)) && <div style={{ fontSize: 13, color: E.warn, lineHeight: 1.5 }}>{tr('ebx.lireAnnoncesProgrammeesRelire')}</div>}
      {groupes.map((g) => (
        <div key={g.date} data-prog-jour={g.date} style={{ marginTop: 6 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: E.muted, textTransform:'none', letterSpacing: 0.6, marginBottom: 2 }}>{g.date === 'inconnue' ? tr('ebx.heureInconnue') : jourParisTexte(g.date)}</div>
          {g.lignes.map((l) => {
            const s = statut(l);
            const t = Date.parse(l.debut || '');
            const derniereHeure = Number.isFinite(t) && t - maintenant < 60 * 60000;
            const n = numEbayLu(l.sku, l.itemId, null, l.depuis);
            const info = infos[l.itemId];
            return (
              <div key={(l._compte || '') + l.itemId} data-prog={l.itemId} data-prog-statut={s} data-ebay-compte={l._compte || ''} style={{ padding: '8px 0', borderTop: `1px solid ${E.border}` }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <PhotoVente src={l.photo} size={44} />
                  <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}><span style={{ color: n ? E.text : E.warn, fontWeight: 700 }}>{n ? `N°\u00a0${n}` : tr('ap.rev.m.relier')}</span> · {l.title || l.itemId}</div>
                    <div style={{ fontSize: 12, color: s === 'pas-partie' ? E.warn : E.muted, marginTop: 2 }}>
                      {s === 'en-ligne' ? tr('apv.etat.en-ligne') : s === 'pas-partie' ? tr('ebx.partieHeurePrevueRelis', { v: Number.isFinite(t) ? fz(l, () => partsParis(t).heure) : '?' }) : s === 'a-relire' ? tr('ebx.devraitEtreLigneDepuis', { v: Number.isFinite(t) ? fz(l, () => partsParis(t).heure) : '?' }) : tr('ebm.programmeeA', { heure: Number.isFinite(t) ? fz(l, () => partsParis(t).heure) : tr('ebx.heureInconnue') })}
                      {l.price ? ` · ${eurEbay(Number(String(l.price).replace(',', '.')) || 0)}` : ''}
                      {/* (9 octobre) La règle d'offre ENVOYÉE avec la programmation
                          (eBay ne la relit pas avant le départ) — dite comme telle. */}
                      {(() => { const a = offreEnvoyeeProgrammee(brouillons, l.itemId); return a != null ? <span data-programmee-offre={a.toFixed(2)}>{' ' + tr('ebx.offres2', { v: eurEbay(a) })}</span> : null; })()}
                      {melangeProg ? ` · ${nomCompteEbay((comptesEbay || []).find((c) => c.ref === l._compte) || { pseudo: l._pseudo })}` : ''}
                    </div>
                  </div>
                </div>
                {s === 'programmee' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 7, paddingLeft: 54 }}>
                    <button type="button" data-prog-deplacer={l.itemId} disabled={derniereHeure || !!geste} title={derniereHeure ? tr('ebx.partMoinsHeureEbay') : ''}
                      onClick={() => { const p = fz(l, () => (Number.isFinite(t) ? partsParis(t) : partsParis(Date.now() + 86400000))); setDeplacer({ itemId: l.itemId, date: p.date, heure: p.heure }); }}
                      style={{ ...btn, opacity: (derniereHeure || geste) ? 0.45 : 1, cursor: derniereHeure ? 'default' : 'pointer' }}>{tr('rhs.stock.deplacer')}</button>
                    <button type="button" data-prog-annuler={l.itemId} disabled={!!geste} onClick={() => annuler(l)} style={{ ...btn, opacity: geste ? 0.5 : 1 }}>{geste === 'annuler:' + l.itemId ? tr('ebx.demandeEbay') : tr('dec.annuler')}</button>
                    {derniereHeure && <span data-prog-derniere-heure={l.itemId} style={{ fontSize: 11, color: E.muted, alignSelf: 'center' }}>{tr('ebx.partMoinsHeurePlus')}</span>}
                  </div>
                )}
                {deplacer && deplacer.itemId === l.itemId && (
                  <div data-prog-deplacer-panneau={l.itemId} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 7, paddingLeft: 54 }}>
                    <input type="date" value={deplacer.date} onChange={(e) => setDeplacer((x) => ({ ...x, date: e.target.value }))} style={{ ...inp, width: 160 }} />
                    <input type="time" value={deplacer.heure} onChange={(e) => setDeplacer((x) => ({ ...x, heure: e.target.value }))} style={{ ...inp, width: 110 }} />
                    <BoutonNatif variante="plein" ajuste indisponible={!!geste} onClick={() => validerDeplacer(l)} attrs={{ 'data-prog-deplacer-valider': l.itemId, disabled: !!(!!geste) }}>{geste ? tr('prixPartout.envoi') : tr('rt.ask.valider')}</BoutonNatif>
                    <button type="button" onClick={() => setDeplacer(null)} style={{ ...btn, color: E.muted }}>{tr('aox.fermer')}</button>
                  </div>
                )}
                {info && <div data-prog-info={l.itemId} data-prog-refus={info.refus ? '1' : '0'} style={{ fontSize: 12, color: info.ok ? E.text : E.warn, marginTop: 5, paddingLeft: 54, lineHeight: 1.45 }}>{info.texte}{info.lien && <> <a href={SELLER_HUB_PROGRAMMEES} target="_blank" rel="noreferrer" data-prog-seller-hub="1" style={{ color: E.accentSoft, fontWeight: 700 }}>{tr('ebx.ouvrirSellerHub')}</a></>}</div>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ── eBay · INACTIVES : terminées SANS vente (23 octobre) ─────────────────────
// Julien demandait si les onglets de l'app eBay sont dans VRM : il manquait
// « Inactives » — les annonces terminées sans vente, qu'eBay garde 60 à 90 jours.
// LECTURE SEULE : VRM ne remet RIEN en vente (une remise en vente peut coûter des
// frais d'insertion chez eBay — §2, §3) ; chaque ligne mène à SA page eBay.
// La liste vient de `ebay_inactives{_clé}`, rangée par la synchro et la relecture
// sans geste, dans le MÊME GetMyeBaySelling que les annonces en ligne (aucun
// appel de plus). TROIS états — jamais lue · lue vide · lue — et « pas su » ;
// plus (revue du 23 octobre) « ancienne ».
// ⚠️ Rien de ce qui PROTÈGE ne lit cette liste (garde de publication, anti
//    double vente, règles d'offre) : une inactive n'est pas en vente.
// ⚠️ Le N° seulement par le SKU (`numEbayLu`), lu avec la date de PUBLICATION :
//    une annonce d'avant la remise à zéro (013) parle de l'ancienne série (§5).
// ⚠️ « Retirer d'eBay » une paire vendue sur Vinted l'envoie ICI. « Remettre en
//    vente » n'est donc pas proposé pour une paire vendue ailleurs (`ventes`), ni
//    pour une paire déjà de retour sur eBay sous une AUTRE annonce (`dejaSurEbay`,
//    `relanceeEn`), ni tant que ses ventes n'ont pas pu être vérifiées : le lien
//    reste, il dit « Voir sur eBay ».
// ⚠️⚠️ (revue du 23 octobre) UNE CAPTURE ANCIENNE N'EST PAS LA LISTE DU JOUR. Un
//    conteneur `UnsoldList` absent vaut « pas lu » (décision : la dernière
//    capture n'est jamais écrasée par une liste vide) — mais alors rien ne la
//    remplaçait ni ne la vieillissait : rangée il y a 95 jours, elle s'affichait
//    « Inactives (1) · ces 60 derniers jours » au-dessus d'une annonce terminée il
//    y a 100 jours, avec « Remettre en vente ». Une capture est ANCIENNE quand
//    elle n'a pas été relue depuis 24 h, ou quand les annonces EN LIGNE du même
//    compte ont été relues APRÈS elle (plus de 15 min d'écart : la route les
//    range dans le MÊME appel — eBay ne l'a donc pas rendue à cette relecture).
//    Ancienne ⇒ l'âge est dit (« lue le … »), aucun « (N) », « Voir sur eBay »
//    seulement. Et une annonce terminée hors de la fenêtre de 60 jours n'est
//    jamais montrée (la route ne la range plus non plus).
// ⚠️ (revue) « La liste se lit à la prochaine relecture » n'est pas promis quand
//    une relecture des annonces a DÉJÀ eu lieu sans rendre la liste : eBay ne la
//    rend peut-être pas quand il n'y a rien (non mesuré) — on dit ce qui est su.
// ⚠️ (revue, §7) Une panne déjà dite sur l'écran (ventes illisibles, registre
//    eBay illisible) n'est pas redite ici : `dejaDit` porte ce que l'écran a
//    déjà écrit ; la section garde ses `data-*` (le banc les lit).
const INACTIVES_PAGE = 20;
const INACTIVES_JOURS = 60;   // la fenêtre demandée à eBay (`DurationInDays`, api/ebay.js)
const INACTIVES_FRAICHE_MS = 24 * 3600000;   // au-delà, une capture est « ancienne »
const INACTIVES_ECART_MS = 15 * 60000;
// ⟦← App.jsx #24⟧
// « Terminée dans la fenêtre » : une fin illisible est GARDÉE (eBay l'a mise
// dans sa liste des 60 jours — mieux vaut un blanc qu'un faux).
const dansFenetreInactives = (fin, maintenant) => { const t = Date.parse(fin || ''); return !Number.isFinite(t) || t >= maintenant - INACTIVES_JOURS * 86400000; };
function EbayInactives({ comptesEbay, tick, vue = '*', connected, ventes, dejaSurEbay, surEbay, annoncesLuesA, dejaDit, paires, enLigne, onSku, retraitsAuto = null, onRelance }) {
  const E = EBAY_SKIN;
  // (3 nov.) « Remettre en vente » sur SON clic : vérification à blanc (frais),
  // confirmation, puis la route `relancer` (règle serveur : api/_lib/ebay-relance.js).
  const [geste, setGeste] = React.useState('');
  const [infos, setInfos] = React.useState({});
  const perdues = lireObjet('vinted_pairs_lost');
  // (24 déc., ebay-finitions3, point 44) « À un autre prix » : SON prix tapé, envoyé tel quel ; le SERVEUR relit son prix mini et
  // juge (plancher, chute, faute de frappe, seuil d'offre d'eBay). Sous le plancher : SA confirmation explicite, au centime près
  // (`gardeConfirmeC`), comme pour une modification de prix ; rien n'est jugé ici à sa place.
  const remettre = async (l, n) => {
    if (geste) return;
    const id = String(l.itemId);
    const dire = (texte, ton) => setInfos((m) => ({ ...m, [id]: { texte, ton } }));
    setGeste(id); dire('', '');
    const devise = l.currency || 'EUR';
    const base = { itemId: id, numero: n, prixVu: String(l.price), ...corpsCompteEbay(l._compte) };
    let v = await appelEbay({ action: 'relanceverif', ...base });
    if (!v.j || v.j.ok !== true) { dire(coupureEbay(v.code, v.j) ? tr('ebf3.rel.muet') : texteRefusEbay(v.j, 'rea.refus.remise'), 'ko'); setGeste(''); return; }   // (29 déc., revue) « n'a pas répondu » seulement s'il n'a pas répondu
    const choix = await askChoix({ title: tr('ebf3.rel.titre', { n }), desc: `« ${l.title || id} »`,
      options: [['meme', tr('ebf3.rel.meme', { p: prixEbayTexte(v.j.prix, devise) })], ['autre', tr('ebf3.rel.autre')]], cancel: tr('ebf3.rel.annuler') });
    if (choix !== 'meme' && choix !== 'autre') { setGeste(''); return; }
    let plus = {};
    if (choix === 'autre') {
      const t = await askText({ title: tr('ebf3.rel.prix.titre', { n }), desc: tr('ebf3.rel.prix.desc', { p: prixEbayTexte(v.j.prix, devise) }), value: String(v.j.prix).replace('.', ','), decimal: true, ok: tr('ebf3.rel.prix.ok'), cancel: tr('ebf3.rel.annuler') });
      if (t == null || !String(t).trim()) { setGeste(''); return; }
      plus = { nouveauPrix: String(t).trim() };
      v = await appelEbay({ action: 'relanceverif', ...base, ...plus });
      // Le serveur demande SA confirmation (sous le plancher, chute, frappe, prix mini pas relu) : elle part au centime près.
      if (v.j && v.j.reason === 'garde-prix' && v.j.garde && v.j.garde.aConfirmer) {
        const g = v.j.garde;
        const pourquoi = g.raisons.includes('plancher') ? tr('ebf3.rel.garde.plancher', { pl: prixEbayTexte(g.plancherC / 100, devise) })
          : g.raisons.includes('plancher-pas-lu') ? tr('ebf3.rel.garde.passu') : g.raisons.includes('frappe') ? tr('ebf3.rel.garde.frappe') : tr('ebf3.rel.garde.chute', { pct: g.chutePct });
        const okG = await askConfirm({ title: tr('ebf3.rel.garde.titre', { p: prixEbayTexte(g.prixC / 100, devise) }), desc: pourquoi, ok: tr('ebf3.rel.garde.ok'), cancel: tr('ebf3.rel.annuler') });
        if (!okG) { setGeste(''); return; }
        plus = { ...plus, gardeConfirmeC: g.prixC };
        v = await appelEbay({ action: 'relanceverif', ...base, ...plus });
      }
      if (!v.j || v.j.ok !== true) { dire(coupureEbay(v.code, v.j) ? tr('ebf3.rel.muet') : texteRefusEbay(v.j, 'rea.refus.remise'), 'ko'); setGeste(''); return; }
    }
    const fr = v.j.frais && v.j.frais.total != null ? prixEbayTexte(v.j.frais.total, v.j.frais.devise || devise) : '—';
    const ok = await askConfirm({ title: tr('ebf3.rel.conf.titre', { n }), desc: tr('ebf3.rel.conf.desc', { titre: l.title || id, p: prixEbayTexte(v.j.prix, devise), f: fr }), ok: tr('ebf3.rel.conf.ok'), cancel: tr('ebf3.rel.annuler') });
    if (!ok) { setGeste(''); return; }
    const r = await appelEbay({ action: 'relancer', ...base, ...plus, confirme: true });
    if (r.j && r.j.ok) { dire(tr(r.j.verifie === false ? 'ebf3.rel.ok.relire' : 'ebf3.rel.ok'), 'ok'); if (onRelance) onRelance(); }
    else if (r.code === 0 || !r.j || r.code === 504 || (r.j && r.j.reason === 'incertain')) dire((r.j && r.j.error) || tr('ebf3.rel.incertain'), 'muet');
    else dire(texteRefusEbay(r.j, 'rea.refus.remise'), 'ko');
    setGeste('');
  };
  // undefined en cours · null registre illisible · { lignes: [{compte, ligne}] }
  const [lu, setLu] = React.useState(undefined);
  const [voirTout, setVoirTout] = React.useState(false);
  const [ficheIna, setFicheIna] = React.useState(null);   // (6 nov.) la fiche d'une inactive (feuille)
  const [serieRelance, setSerieRelance] = React.useState(false);   // (23 nov.) « Remettre en vente » en série
  React.useEffect(() => {
    if (comptesEbay === undefined) return undefined;
    if (comptesEbay === null) { setLu(null); return undefined; }
    let stop = false;
    lireEbayParCompte('ebay_inactives', 'items:data->items,complet:data->>complet,capturedAt:data->>capturedAt', comptesEbay)
      .then((r) => { if (!stop) setLu(r || null); }, () => { if (!stop) setLu(null); });
    return () => { stop = true; };
  }, [comptesEbay, tick]);
  const maintenant = Date.now();
  const comptesVue = lu && Array.isArray(lu.lignes) ? lu.lignes.filter((x) => !vue || vue === '*' || (x.compte && x.compte.ref === vue)) : [];
  const illisibles = comptesVue.filter((x) => x.ligne === undefined).map((x) => x.compte);
  const jamais = comptesVue.filter((x) => x.ligne === null).map((x) => x.compte);
  // Les comptes LUS, chacun avec l'âge de SA capture.
  const lues = comptesVue.filter((x) => x.ligne && typeof x.ligne === 'object').map((x) => {
    const cap = Number(x.ligne.capturedAt);
    const ann = annoncesLuesA && typeof annoncesLuesA.get === 'function' ? annoncesLuesA.get(x.compte && x.compte.ref) : undefined;
    const ancienne = !(cap > 0) || maintenant - cap > INACTIVES_FRAICHE_MS || (Number.isFinite(ann) && ann - cap > INACTIVES_ECART_MS);
    return { ...x, cap: cap > 0 ? cap : null, ancienne };
  });
  const fraiches = lues.filter((x) => !x.ancienne), anciennes = lues.filter((x) => x.ancienne);
  const lignes = lues.flatMap((x) => marquerEbay(Array.isArray(x.ligne.items) ? x.ligne.items : [], x.compte).map((l) => (l && typeof l === 'object' ? { ...l, _ancienne: x.ancienne } : l)))
    .filter((l) => l && /^\d{1,19}$/.test(String(l.itemId || '')) && dansFenetreInactives(l.fin, maintenant))
    .sort((a, b) => (Date.parse(b.fin || '') || 0) - (Date.parse(a.fin || '') || 0));
  const etat = lu === undefined ? 'charge'
    : (lu === null || illisibles.length) ? 'pas-su'
    : !lues.length ? 'jamais'
    : !fraiches.length ? 'ancienne'
    : lignes.length ? 'lu' : 'vide';
  // Le CHIFFRE seulement quand la liste est entière ET du jour (§5 : un total
  // partiel présenté comme complet est pire qu'un total absent).
  const entiere = etat === 'lu' && !jamais.length && !anciennes.length && fraiches.every((x) => String(x.ligne.complet) !== 'false');
  const plafond = etat === 'lu' && !jamais.length && !anciennes.length && !entiere;   // eBay en a plus que la page lue
  const melange = Array.isArray(comptesEbay) && comptesEbay.length >= 2 && new Set(lignes.map((l) => l._compte)).size > 1;
  const plusieurs = comptesVue.length >= 2;
  const nomsDe = (l) => l.map((c) => nomCompteEbay(c)).join(', ');
  // Une relecture des annonces a-t-elle déjà eu lieu pour ces comptes jamais lus ?
  const relusSansListe = jamais.filter((c) => { const ann = annoncesLuesA && typeof annoncesLuesA.get === 'function' ? annoncesLuesA.get(c.ref) : undefined; return Number.isFinite(ann) && ann > 0; });
  const sousEtatJamais = jamais.length && relusSansListe.length === jamais.length ? 'non-rendue' : 'pas-relue';
  const vendus = ventes && ventes.vendus && typeof ventes.vendus.get === 'function' ? ventes.vendus : null;
  // Ventes pas vérifiées : « pas su » (une source illisible) ou en cours (on
  // attend, sans rien dire). Dans les deux cas, pas de « Remettre en vente ».
  const pasSuVentes = ventes && Array.isArray(ventes.pasSu) ? ventes.pasSu : [];
  const ventesPasSu = !vendus || pasSuVentes.length > 0;
  const ventesEnCours = !!(ventes && ventes.enCours);
  // §7 : ce que l'écran a DÉJÀ dit de cette panne n'est pas redit ici.
  const dits = new Set(Array.isArray(dejaDit) ? dejaDit : []);
  const nonDits = pasSuVentes.filter((l) => !dits.has(l) && !(l === 'tes annonces Leboncoin' && dits.has('tes ventes Leboncoin')));
  const verifDiteAilleurs = dits.size > 0 && nonDits.length === 0;
  const enLigneVinted = enLigne && typeof enLigne.has === 'function' && Array.isArray(paires);
  const idsSurEbay = surEbay && surEbay.ids && typeof surEbay.ids.has === 'function' ? surEbay.ids : null;
  const parNumSurEbay = surEbay && surEbay.parNum && typeof surEbay.parNum.get === 'function' ? surEbay.parNum : null;
  // Une inactive reliée par son SKU a besoin du verdict « vendue ailleurs ? » :
  // l'écran le fait lire (`aVerifier`) même sans aucune annonce en ligne.
  const avecSku = lignes.some((l) => numDeSkuEbay(l.sku));
  React.useEffect(() => { if (onSku) onSku(avecSku); }, [avecSku]);
  const vues = voirTout ? lignes : lignes.slice(0, INACTIVES_PAGE);
  let attenteVerif = 0;
  const lienS = { flexShrink: 0, marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 2px', fontSize: 13, fontWeight: 700, color: E.accentSoft, textDecoration: 'none', whiteSpace: 'nowrap' };
  // (23 nov.) Les inactives proposables (la MÊME règle que le bouton de chaque ligne, `relanceProposable`), sur TOUTE
  // la liste (pas seulement la page affichée) : la feuille « Remettre en vente » en série.
  const proposables = new Map();
  const rendre = (l) => {
    const t = Date.parse(l.fin || '');
    const finJour = Number.isFinite(t) ? partsParis(t).date : '';
    const pub = Date.parse(l.depuis || '');
    const n = numEbayLu(l.sku, l.itemId, Number.isFinite(pub) ? pub : null, l.depuis);
    const vendue = n && vendus ? vendus.get(n) : null;
    // (revue) La MÊME annonce vue en ligne (ou programmée) ET inactive : les deux
    // captures se contredisent — « à relire », jamais « de nouveau en vente ».
    const memeEnLigne = !!(idsSurEbay && idsSurEbay.has(String(l.itemId)));
    // « Déjà de nouveau en vente » seulement sous une AUTRE annonce (ou la même
    // paire sous un autre N°, `via`) — une identité d'annonce, §5.
    const d = !memeEnLigne && n && dejaSurEbay && typeof dejaSurEbay.get === 'function' ? dejaSurEbay.get(n) : null;
    const autres = n && parNumSurEbay ? parNumSurEbay.get(n) : null;
    const deja = d && (d.via || !autres || [...autres].some((id) => id !== String(l.itemId))) ? d : null;
    const relancee = /^\d{1,19}$/.test(String(l.relanceeEn || '')) ? String(l.relanceeEn) : '';
    const surVinted = !!(n && enLigneVinted && paires.some((p) => cleNum(p.num) === n));
    const verifManque = !!(n && !vendue && (ventesPasSu || ventesEnCours));
    if (n && !vendue && ventesPasSu) attenteVerif++;
    // (28 oct.) Retirée d'eBay PAR VRM parce que la paire s'est vendue sur Vinted
    // (son journal `ebay_retraits_auto`, par l'identifiant de l'annonce) : vue sur
    // ses vraies données « pas reliée · Remettre en vente » — le contraire de ce
    // que VRM venait de faire. Journal illisible ⇒ rien n'est dit (pas su).
    const retraitAuto = retraitsAuto && typeof retraitsAuto.get === 'function' ? retraitsAuto.get(String(l.itemId)) : null;
    // (3 nov.) La règle de l'écran, une fonction pure (`src/ebayRelance.js`) : identité
    // (N° du SKU), vendue nulle part (verdict lu), toujours chez lui (`vinted_pairs_lost`).
    const sortie = numeroSorti(n, perdues);
    const relancer = relanceProposable({ n, ancienne: l._ancienne, vendue, retraitAuto, verifManque, sortie, memeEnLigne, relancee, deja, prix: l.price }).propose;
    const url = lienItemEbay(l.itemId, l._compte);   // (29 déc., revue) le site du compte (eBay.co.uk…), plus ebay.fr d'office
    const prix = Number(String(l.price || '').replace(',', '.'));
    if (relancer && url) proposables.set((l._compte || '') + ':' + l.itemId, { cle: (l._compte || '') + ':' + l.itemId, itemId: String(l.itemId), compte: l._compte || '', titre: String(l.title || l.itemId), numero: n, prixVu: String(l.price), devise: l.currency || 'EUR' });
    const etatLigne = vendue ? tr('ebm.ina.vendue', { ou: vendue })
      : retraitAuto ? tr(Number.isFinite(Number(retraitAuto.at)) ? 'ebm.ina.retireeLe' : 'ebm.ina.retiree', { date: Number.isFinite(Number(retraitAuto.at)) ? new Date(Number(retraitAuto.at)).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' }) : '', ou: retraitAuto.ou || 'Vinted' })
      : memeEnLigne ? tr('ebm.ina.memeEnLigne')
      : relancee ? tr('ebm.ina.relancee')
      : sortie ? tr('ebm.ina.sortie')
      : deja ? (deja.etat === 'programmee' ? tr('ebm.ina.dejaProgrammee') : tr('ebm.ina.dejaEnVente'))
      : surVinted ? tr('ebm.ina.surVinted') : '';
    // (6 nov.) La pastille : l'état en deux ou trois mots (la phrase entière : la fiche).
    const etatCourt = vendue ? tr('ebm.ex.vendueSur', { ou: vendue })
      : retraitAuto ? tr('ebm.ex.vendueSur', { ou: retraitAuto.ou || 'Vinted' })
      : memeEnLigne ? tr('ebm.val.aRelire')
      : relancee ? tr('ebm.ina.c.relancee')
      : sortie ? tr('ebm.ina.sortie')
      : deja ? (deja.etat === 'programmee' ? tr('ebm.ina.c.reprogrammee') : tr('ebm.ina.c.enVente'))
      : surVinted ? tr('ebm.ina.c.surVinted') : '';
    return (
      <div key={(l._compte || '') + l.itemId} data-ebay-inactive={l.itemId} data-inactive-num={n || ''} data-inactive-fin={finJour}
        data-inactive-compte={l._compte || ''}
        {...(l._ancienne ? { 'data-inactive-ancienne': '1' } : {})}
        {...(vendue ? { 'data-inactive-vendue': vendue } : {})}
        {...(retraitAuto ? { 'data-inactive-retrait-auto': '1' } : {})}
        {...(memeEnLigne || relancee || deja ? { 'data-inactive-deja': memeEnLigne ? 'a-relire' : relancee ? 'relancee' : (deja.etat || 'en-vente') } : {})}
        {...(surVinted ? { 'data-inactive-vinted': 'en-ligne' } : {})}
        data-inactive-lien={url || ''} className="vrm-eb-ina-ligne">
        {/* (6 nov., v36-visuel — Julien : « des lignes de 3-4 lignes de texte gris, Voir sur
            eBay sur chaque ligne ») UNE rangée : photo · titre · « terminée le … » ·
            une pastille d'état COURTE · chevron. Toute la rangée ouvre la FICHE (feuille) :
            la phrase entière de l'état, les observateurs, « Voir sur eBay ». La phrase
            entière reste lue par VoiceOver (vrm-sr). « Remettre en vente » reste le geste. */}
        <button type="button" className="vrm-eb-ina-zone" data-inactive-ouvrir={l.itemId} onClick={() => setFicheIna({ l, n, prix, etatLigne, url, finJour })}>
          <PhotoVente src={l.photo || null} size={48} />
          <span className="vrm-eb-ina-texte">
            <span className="vrm-eb-ina-titre">{l.title || l.itemId}</span>
            <span className="vrm-eb-ina-sous">
              {etatLigne ? <><span className="vrm-pastille-etat" data-ton={vendue || retraitAuto ? 'fin' : undefined} data-inactive-etat="1">{etatCourt}<span className="vrm-sr">{` · ${etatLigne}`}</span></span>{' '}</> : null}
              {/* « pas reliée » cède la place à la pastille (la fiche le redit dans son sous-titre). */}
              {n ? <><span style={{ color: E.text, fontWeight: 600 }}>{`N°\u00a0${n}`}</span>{' · '}</> : etatLigne ? null : <><span style={{ color: E.muted }}>{tr('ap.rev.m.relier')}</span>{' · '}</>}
              {/* (revue) Le prix avec SA devise, la règle de la carte des annonces (§11). */}
              {Number.isFinite(prix) && prix > 0 ? <><span data-inactive-prix="1">{prixEbayTexte(prix, l.currency)}</span>{' · '}</> : ''}
              {finJour ? (etatLigne ? jourParisTexte(finJour).replace(/^\S+ /, '') : tr('ebm.ina.termineeLe', { date: jourParisTexte(finJour).replace(/^\S+ /, '') })) : tr('ebx.dateFinInconnue')}
              {melange ? ` · ${nomCompteEbay((comptesEbay || []).find((c) => c.ref === l._compte) || { pseudo: l._pseudo })}` : ''}
            </span>
          </span>
          <span className="vrm-ios-chevron" aria-hidden="true"><svg width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m1.5 1.5 5 5-5 5"/></svg></span>
        </button>
        {url && relancer && !(infos[l.itemId] && infos[l.itemId].ton === 'ok') && (
          <Bouton variante="secondaire" className="vrm-eb-ina-geste" data-inactive-relancer={url} disabled={!!geste} onClick={() => remettre(l, n)} style={{ opacity: geste && geste !== String(l.itemId) ? 0.5 : 1 }}>{geste === String(l.itemId) ? 'eBay…' : tr('rg.feuille.remettre')}</Bouton>
        )}
        {infos[l.itemId] && infos[l.itemId].texte ? <div role="status" data-inactive-resultat={infos[l.itemId].ton} style={{ flexBasis: '100%', fontSize: 12, color: infos[l.itemId].ton === 'ko' ? E.warn : infos[l.itemId].ton === 'ok' ? E.text : E.muted, paddingLeft: 54, lineHeight: 1.45 }}>{infos[l.itemId].texte}</div> : null}
      </div>
    );
  };
  for (const l of lignes) rendre(l);
  attenteVerif = 0;   // compté sur la page affichée seulement (comme avant)
  const rendues = vues.map(rendre);
  const aRelancer = [...proposables.values()].filter((x) => !(infos[x.itemId] && infos[x.itemId].ton === 'ok'));
  // (15 déc., repub-sites) La feuille « Remettre en vente » revient après un rechargement (src/reprise/) : rouverte quand les
  // inactives sont lues, lignes revérifiées chez eBay ; plus rien à remettre ⇒ oubliée, la phrase courte le dit.
  useFeuilleReprise('ebay-relance', serieRelance ? { quoi: 'relance' } : null);
  // Les remises proposables dépendent de lectures qui arrivent APRÈS les inactives (N°, Vinted) : la feuille attend qu'il y en
  // ait (le nombre change ⇒ réessayé) ; aucune ⇒ rien n'est rouvert ni renvoyé.
  useReprendreFeuille('ebay-relance', lu && lu.lignes ? aRelancer.length : 0, () => { if (aRelancer.length) { setSerieRelance(true); return true; } return null; });
  // Pas d'eBay relié (ou pas encore su) et rien de rangé : on ne promet pas une
  // relecture qui n'aura pas lieu. (Après les crochets : un retour anticipé
  // avant eux changerait leur nombre d'un rendu à l'autre.)
  if (connected !== true && (etat === 'charge' || etat === 'jamais')) return null;
  // §7 : le registre eBay illisible est déjà dit par l'écran (« Je n'ai pas pu
  // lire tes annonces eBay ») — ici, une pastille, pas une phrase de plus.
  const pasSuDitAilleurs = etat === 'pas-su' && comptesEbay === null;
  const fraichesVides = fraiches.filter((x) => !lignes.some((l) => l._compte === x.compte.ref));
  const noteVide = fraichesVides.length > 0 && (etat === 'vide' || anciennes.length > 0 || jamais.length > 0);
  const quandCap = (c) => (c ? tr('ebm.ina.le', { quand: quandParisTexte(c) }) : tr('ebm.ina.dateInconnueA'));
  const plusVieille = anciennes.reduce((m, x) => (x.cap != null && (m == null || x.cap < m) ? x.cap : m), null);
  const petit = { fontSize: 12, color: E.muted, lineHeight: 1.5, marginBottom: 4 };
  return (
    <div data-ebay-inactives={etat}
      {...(entiere ? { 'data-ebay-inactives-n': lignes.length } : {})}
      {...(plafond ? { 'data-ebay-inactives-aumoins': lignes.length } : {})}
      {...(jamais.length ? { 'data-inactives-jamais': sousEtatJamais, 'data-inactives-jamais-comptes': jamais.map((c) => c.ref).join(',') } : {})}
      {...(anciennes.length ? { 'data-inactives-anciennes': anciennes.map((x) => x.compte.ref).join(','), ...(plusVieille != null ? { 'data-inactives-lue-le': partsParis(plusVieille).date } : {}) } : {})}
      {...(attenteVerif > 0 ? { 'data-inactives-verif': attenteVerif } : {})}
      {...(pasSuDitAilleurs || (attenteVerif > 0 && verifDiteAilleurs) ? { 'data-inactives-dit': 'ecran' } : {})}
      className="vrm-eb-inactives">
      <div className="vrm-eb-inactives-tete">
        <div className="vrm-eb-inactives-titre">
          {tr('ebx.inactivesEbay')}{entiere ? ` (${lignes.length})` : plafond ? ' ' + tr('ebx.moins', { length: lignes.length }) : ''}{' '}
          <Pourquoi label={tr('td.inactivesPourquoiVrmNe')}>{tr('ebx.termineesSansVenteRemettre', { INACTIVES_JOURS })}</Pourquoi>
        </div>
        {pasSuDitAilleurs && <span data-inactives-pastille="pas-lue" style={{ fontSize: 12, fontWeight: 700, color: E.muted, border: `1px solid ${E.border}`, borderRadius: 999, padding: '2px 8px' }}>{tr('rg.vide.marque')}</span>}
      </div>
      {etat === 'charge' && <span className="ebt-os ebv-os" role="status" data-lecture-os=""><span className="vrm-sr">{tr('fpx.lectureEnCours')}</span></span>}
      {etat === 'jamais' && <div data-inactives-note="jamais" style={{ fontSize: 13, color: E.muted, lineHeight: 1.5 }}>{sousEtatJamais === 'non-rendue'
        ? tr('ebx.encoreRendueEbayRedemandee', { v: plusieurs ? ` (${nomsDe(jamais)})` : '' })
        : tr('ebx.encoreLueLitRelecture')}</div>}
      {etat === 'pas-su' && !pasSuDitAilleurs && <div data-inactives-note="pas-su" data-inactives-illisibles={illisibles.map((c) => c.ref).join(',')} style={{ fontSize: 13, color: E.warn, lineHeight: 1.5 }}>{tr('ebx.lireAnnoncesInactivesPerdu', { v: illisibles.length && Array.isArray(comptesEbay) && comptesEbay.length >= 2 ? ` (${nomsDe(illisibles)})` : '' })}</div>}
      {noteVide && <div data-inactives-note="vide" style={{ ...petit, fontSize: 13 }}>{tr('ebx.aucuneAnnonceTermineeSans')} {INACTIVES_JOURS} {tr('ebx.derniersJours')}{plusieurs && fraichesVides.length < comptesVue.length ? ' ' + tr('svd.objectifSur', { v: nomsDe(fraichesVides.map((x) => x.compte)) }) : ''}.</div>}
      {/* (6 nov.) Une ligne ; « elle a pu changer… » derrière le « ⓘ ». */}
      {anciennes.length > 0 && <div data-inactives-note="ancienne" style={petit}>{anciennes.length === 1
        ? tr('ebx.lueRelueDepuis', { v: quandCap(anciennes[0].cap), v2: plusieurs ? ` (${nomCompteEbay(anciennes[0].compte)})` : '' })
        : tr('ebx.luesReluesDepuis', { v: anciennes.map((x) => `${quandCap(x.cap)} (${nomCompteEbay(x.compte)})`).join(', ') })}{' '}<Pourquoi label={tr('td.listePasRelue')} titre={tr('td.t.inactivesPasRelues')}>{anciennes.length === 1 ? tr('ebx.changerEbay') : tr('ebx.ellesOntChangerEbay')} {tr('ebx.remiseVenteFaitEbay')}</Pourquoi></div>}
      {etat === 'lu' && !anciennes.length && <div data-inactives-fenetre="1" style={petit}>{tr('ebx.termineesSansVenteCes', { INACTIVES_JOURS })}</div>}
      {jamais.length > 0 && lues.length > 0 && <div data-inactives-note="partielle" style={petit}>{sousEtatJamais === 'non-rendue' ? tr('ebm.ina.pasRendue', { noms: nomsDe(jamais) }) : tr('ebm.ina.pasLue', { noms: nomsDe(jamais) })}</div>}
      {attenteVerif > 0 && !verifDiteAilleurs && <div data-inactives-verif-texte="1" style={{ fontSize: 12, color: E.warn, lineHeight: 1.5, marginBottom: 4 }}>{tr('ebm.ina.attente', { n: attenteVerif, details: nonDits.length ? ` (${nonDits.map(libPasSu).join(', ')})` : '' })}</div>}
      {aRelancer.length >= 2 && (
        <div data-ebay-serie-ouvrir="relance" style={{ margin: '4px 0 8px' }}>
          <Bouton variante="secondaire" disabled={!!geste} onClick={() => setSerieRelance(true)} style={{ minHeight: 44 }}>{tr('ebaySeries.relance.ouvrir', { n: aRelancer.length })}</Bouton>
        </div>
      )}
      <div className="vrm-eb-ina-liste">{rendues}</div>
      {serieRelance && <FeuilleRelanceEbay lignes={aRelancer} onFermer={() => setSerieRelance(false)} appel={appelEbay} corpsCompte={corpsCompteEbay} confirmer={askConfirm}
        surFini={() => { if (onRelance) onRelance(); }}/>}
      {ficheIna && (
        <SheetShell onClose={() => setFicheIna(null)} titre={ficheIna.l.title || ficheIna.l.itemId} sousTitre={ficheIna.n ? `N°\u00a0${ficheIna.n}` : tr('ebm.pasReliee')} data-inactive-fiche={ficheIna.l.itemId}>
          <div className="vrm-feuille-info">
            <GroupeIos>
              {Number.isFinite(ficheIna.prix) && ficheIna.prix > 0 && <RangeeIos titre={tr('accueil.nav.prix')} valeur={prixEbayTexte(ficheIna.prix, ficheIna.l.currency)} />}
              <RangeeIos titre={tr('rpg.mot.terminee')} valeur={ficheIna.finJour ? jourParisTexte(ficheIna.finJour) : tr('ebm.dateInconnue')} />
              {Number.isInteger(ficheIna.l.observateurs) && ficheIna.l.observateurs > 0 && <RangeeIos titre={tr('ebe.tuile.observateurs')} valeur={String(ficheIna.l.observateurs)} />}
            </GroupeIos>
            {ficheIna.etatLigne ? <p style={{ margin: '16px 4px 0' }}>{ficheIna.etatLigne.charAt(0).toUpperCase() + ficheIna.etatLigne.slice(1)}.</p> : null}
            {ficheIna.url && <div style={{ marginTop: 20 }}><a href={ficheIna.url} target="_blank" rel="noreferrer" data-inactive-voir={ficheIna.url} className="vrm-b vrm-b-secondaire" style={{ width: '100%', boxSizing: 'border-box' }}>{tr('alertesEbay.voir')}</a></div>}
          </div>
        </SheetShell>
      )}
      {!voirTout && lignes.length > INACTIVES_PAGE && (
        <button type="button" data-inactives-plus="1" onClick={() => setVoirTout(true)}
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 4, border: `1px solid ${E.border}`, background: 'transparent', color: E.text, borderRadius: 12, padding: '0 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{tr('ebx.voirPlusAffichees', { INACTIVES_PAGE, length: lignes.length })}</button>
      )}
    </div>
  );
}

// ── eBay · ANNONCES (captées par l'API officielle) ──────────────────────────
// Julien : « l'extension ne capte rien, pourtant j'ai des annonces » — en fait
// elles ÉTAIENT captées (ebay_listings), mais aucun onglet ne les montrait (le
// Aperçu ne les affichait que connexion OUVERTE). Cet onglet lit les annonces
// captées DIRECTEMENT : « rien lu ≠ rien », on montre ce qu'on a même si la
// connexion OAuth est momentanément tombée.
// ⚠️⚠️ 5 octobre — Julien : « pour eBay je ne sais pas pourquoi le site est si
// peu développé, tu as accès à mon compte et tu ne fais rien de ouf ». Mesuré le
// jour même : ses 2 annonces eBay n'avaient AUCUN lien à une paire, donc une
// paire vendue sur Vinted pouvait rester en vente ici sans que VRM le voie.
// L'écran porte maintenant, dans cet ordre :
//   1. l'anti double vente (`doublesVenteEbay`, la MÊME règle que le centre de
//      notifications, §11) : « vendue sur Vinted → retire-la d'eBay » (un clic +
//      une confirmation, eBay seul : sans retour) et « vendue sur eBay → retire-la
//      de Vinted » (le lien ; VRM ne touche jamais une annonce Vinted, §3) ;
//   2. ce qui n'a pas pu être lu, dit UNE fois (§7) — jamais « rien à retirer » ;
//   3. le publieur, qui pose désormais le SKU `VRM-{n°}` ;
//   4. l'offre aux observateurs (eBay choisit les destinataires, §3) et les
//      annonces pas encore reliées, chacune dite une fois au-dessus de la liste.
// ── « UNE RÈGLE POUR TOUTES » (9 octobre) ───────────────────────────────────
// Un pourcentage du prix de chaque annonce de la VUE : un aperçu, ligne par
// ligne, de ce qui partirait — rien ne part avant la confirmation, puis une
// annonce après l'autre (jamais en parallèle : 4 à 9 appels eBay chacune), et
// un bilan COMPLET (la somme des issues vaut le total). Le montant est calculé
// une fois et FIXÉ (eBay ne connaît qu'un montant). Le refus n'est jamais
// touché par ce geste (le serveur renvoie celui qui existe).
// Ce qui n'est pas cochable : une paire vendue ou en vente sur deux comptes,
// une vente pas vérifiée, une règle pas encore lue (« relis-la d'abord » : on
// ne remplace pas ce qu'on n'a pas vu), un prix trop bas, un refus au-dessus.
// Ce qui est décoché par défaut : remplacer une règle par une PLUS BASSE, et une
// annonce reliée à aucune paire (eBay la vendrait sans que VRM sache laquelle).
const REGLES_LOT_MAX = 25;
// `prixDe(it)` : le prix que la CARTE affiche (relu chez eBay après une 409 ou un
// changement de prix) — la même source que `etatDe` (§11) : l'aperçu calculait
// son seuil sur l'ancien prix de la ligne lue, et proposait 85,50 € sur une
// annonce que la carte disait à 80 €.
function EbayReglesToutes({ items = [], etatDe, prixDe, regleBloquee, achats, nomRef, plusieursComptes = false, relit = false, onRelire, onRelireBase, onLot, onRegle, onDebut, onFini, onInterrompu }) {
  const E = EBAY_SKIN;
  const [pct, setPct] = React.useState('');
  const [choix, setChoix] = React.useState(() => new Map());   // clé → coché, ce qu'il a changé à la main
  const [lot, setLot] = React.useState(null);                   // l'aperçu FIGÉ au moment du « oui »
  const [issues, setIssues] = React.useState({});               // clé → issue (`resultatRegleOffre`)
  const [progres, setProgres] = React.useState(0);
  const [bilan, setBilan] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);
  const vivant = React.useRef(true);
  const arret = React.useRef(false);
  const envoyes = React.useRef(0);
  const lotRef = React.useRef(null);
  // Démonté pendant un lot (changer de sous-onglet démonte l'écran, une sonde
  // de connexion qui hoquette ferme le panneau) : plus aucun envoi après, et ce
  // qui n'est pas parti est NOTÉ sur l'appareil — une liste qui s'arrête sans un
  // mot se lirait « tout est fait ». Et (11 octobre) l'écran PARENT, s'il est
  // encore là, le DIT tout de suite (`onInterrompu`) : la note n'était lue qu'à
  // son prochain montage, donc jamais quand seul le panneau se fermait.
  const rappels = React.useRef({});
  rappels.current = { onInterrompu };
  React.useEffect(() => {
    vivant.current = true;
    return () => {
      vivant.current = false;
      const l = lotRef.current;
      if (l && l.enCours) {
        const n = l.items.length - envoyes.current;
        if (n > 0) { try { sessionStorage.setItem('vrm_regles_lot_interrompu', JSON.stringify({ n, at: Date.now() })); } catch (_) {} }
        if (n > 0 && rappels.current.onInterrompu) rappels.current.onInterrompu({ n, at: Date.now() });
      }
    };
  }, []);
  const pctN = /^\s*\d{1,2}\s*$/.test(pct) ? parseInt(pct, 10) : NaN;
  const pctOk = Number.isInteger(pctN) && pctN >= 50 && pctN <= 99;
  const cents = (v) => Math.round(Number(v) * 100);
  const lignes = !pctOk ? [] : items.map((it) => {
    const cle = ((it && it._compte) || 'principal') + ':' + String(it.itemId);
    const e = etatDe(it);
    const b = regleBloquee(it);
    const p0 = prixDe ? prixDe(it) : it.price;
    const prix = Number(String(p0 == null ? '' : p0).replace(',', '.'));
    const seuil = seuilDePourcent(prix, pctN);
    const numero = numDeSkuEbay(it.sku);
    const achat = numero ? (achats && achats.has(numero) ? achats.get(numero) : undefined) : undefined;
    const base = { cle, it, etat: e, prix: Number.isFinite(prix) ? Math.round(prix * 100) / 100 : null, seuil, numero, achat, cochable: false, defaut: false, plusBas: false };
    if (b) return { ...base, statut: 'exclue', note: b.k === 'vendue' ? tr('ebm.lotr.vendue') : (b.k === 'deux-comptes' ? tr('ebm.lotr.deuxComptes') : tr('ebm.lotr.pasVerifiee')) };
    if (e && e.etat === 'pas-su' && e.raison === 'devise') return { ...base, statut: 'exclue', note: tr('ebm.lotr.devise') };
    // (11 octobre, revue) Seuil RELU, offres activées ou non pas montré : une
    // relecture rendrait la même chose (`seRelitChezEbay`) — le geste est de
    // regarder l'annonce sur eBay, pas de « la relire d'abord ».
    if (e && e.etat === 'pas-su' && e.raison === 'offres-inconnues') return { ...base, statut: 'a-voir-ebay', note: tr('ebm.lotr.seuilLu') };
    // ⚠️ (11 octobre, revue — tour 3) Seules les raisons qu'une relecture CHEZ
    // eBAY lève sont « à relire » (`seRelitChezEbay`, la règle de la ligne du
    // haut, §11). Notre propre lecture ratée proposait « Relire ces 9 annonces
    // chez eBay » — un bouton qui n'envoyait rien.
    if (e && e.etat === 'pas-su' && e.raison === 'illisible') return { ...base, statut: 'illisible', note: tr('ebm.lotr.illisible') };
    if (e && e.etat === 'pas-su' && e.raison === 'pas-sur-ce-compte') return { ...base, statut: 'exclue', note: tr('ebm.lotr.plusSurCompte') };
    if (!e || e.etat === 'pas-su') return { ...base, statut: 'a-relire', note: tr('ebm.lotr.pasLue') };
    if (seuil == null) return { ...base, statut: 'exclue', note: tr('ebm.lotr.prixBas') };
    if (e.refuse != null && cents(e.refuse) >= cents(seuil)) return { ...base, statut: 'exclue', note: tr('ebm.lotr.refusDeja', { montant: eurEbay(e.refuse) }) };
    if (e.etat === 'connue' && cents(e.accepte) === cents(seuil)) return { ...base, statut: 'inchange', note: tr('rea.lot.deja', { montant: eurEbay(e.accepte) }) };
    if (e.etat === 'connue') {
      const plusBas = cents(seuil) < cents(e.accepte);
      return { ...base, statut: 'remplace', cochable: true, defaut: !plusBas, plusBas, note: tr(plusBas ? 'ebm.lotr.remplaceBas' : 'ebm.lotr.remplace', { montant: eurEbay(e.accepte) }) };
    }
    return { ...base, statut: 'nouvelle', cochable: true, defaut: !!numero, note: numero ? '' : tr('ebm.lotr.sansArticle') };
  });
  const coche = (l) => l.cochable && (choix.has(l.cle) ? choix.get(l.cle) : l.defaut);
  const selection = lignes.filter(coche);
  const n = selection.length;
  const trop = n > REGLES_LOT_MAX;
  const aRelire = lignes.filter((l) => l.statut === 'a-relire' && seRelitChezEbay(l.etat || { etat: 'pas-su', raison: 'jamais' })).map((l) => l.it);
  const nIllisibles = lignes.filter((l) => l.statut === 'illisible').length;
  const pctReel = (l) => { const v = Math.round(l.seuil / l.prix * 1000) / 10; return String(v).replace('.', ','); };
  const sousAchat = (l) => typeof l.achat === 'number' && l.seuil != null && l.seuil < l.achat;
  const appliquer = async () => {
    if (enCours || !n || trop) return;
    const k = selection.filter((l) => l.statut === 'remplace').length;
    const jBas = selection.filter((l) => l.statut === 'remplace' && l.plusBas).length;
    const o = selection.filter((l) => !(l.etat && l.etat.offresActives === true)).length;
    const sA = selection.filter(sousAchat).length;
    const pA = selection.filter((l) => l.numero && l.achat === null).length;
    const r = selection.filter((l) => !l.numero).length;
    // (11 octobre, revue — tour 3) La conséquence que la feuille de la CARTE
    // dit déjà, sur la même annonce : une offre faite et en attente peut être
    // acceptée au moment même du lot (§11 : une phrase, deux feuilles).
    const f = selection.filter((l) => l.etat && Number(l.etat.offresFaites) > 0).length;
    const parCompte = new Map();
    for (const l of selection) { const ref = l.it._compte || 'principal'; parCompte.set(ref, (parCompte.get(ref) || 0) + 1); }
    const desc = [
      tr('ebm.lotr.chacune', { suite: OFFRE_VEND_LA_PAIRE() }),
      k > 0 && (tr('ebm.lotr.remplacent', { n: k }) + (jBas ? ' ' + tr('ebm.lotr.dontBas', { n: jBas }) : '') + '.'),
      o > 0 && tr('ebm.lotr.activees', { n: o }),
      sA > 0 && tr('ebm.lotr.sousAchat', { n: sA }),
      pA > 0 && tr('ebm.lotr.sansAchat', { n: pA }),
      r > 0 && tr('ebm.lotr.sansRelie', { n: r }),
      texteOffresDejaFaites(f, n),
      parCompte.size > 1 && tr('ebm.lotr.surComptes', { liste: [...parCompte.entries()].map(([ref, c]) => `${nomRef(ref)} (${c})`).join(', ') }),
      tr('ebm.lotr.uneParUne'),
    ].filter(Boolean);
    const ok = await askConfirm({ title: tr('ebx.laisserEbayAccepterOffres', { n: n }), desc: desc.join('\n\n'), ok: n > 1 ? tr('ebm.lotr.okN', { n }) : tr('ebm.lotr.ok1'), cancel: tr('rt.annuler') });
    if (!ok || !vivant.current) return;
    // L'APERÇU EST FIGÉ : la suite ne lit que lui (l'écran peut changer pendant).
    const fige = selection.map((l) => ({ cle: l.cle, itemId: String(l.it.itemId), compte: l.it._compte || 'principal', seuil: l.seuil, prixVu: l.prix, attendu: attenduDe(l.etat), titre: l.it.title || String(l.it.itemId), prix: l.prix }));
    lotRef.current = { items: fige, enCours: true };
    envoyes.current = 0; arret.current = false;
    setLot(fige); setIssues({}); setBilan(null); setEnCours(true); setProgres(0);
    if (onDebut) onDebut();
    if (onLot) onLot(fige.map((x) => x.itemId));
    const res = {};
    for (let i = 0; i < fige.length; i++) {
      if (!vivant.current || arret.current) break;
      const x = fige[i];
      envoyes.current = i + 1;
      setProgres(i + 1);
      const rep = await appelEbay({ action: 'regleoffre', itemId: x.itemId, accepte: x.seuil, prixVu: x.prixVu, attendu: x.attendu, confirme: true, ...corpsCompteEbay(x.compte) });
      // L'issue porte le montant ENVOYÉ : elle ne se montre que sous une ligne
      // qui propose ce montant-là (un autre pourcentage ⇒ un autre montant).
      const r0 = { ...resultatRegleOffre(rep), seuilEnvoye: x.seuil };
      res[x.cle] = r0;
      // ⚠️ (11 octobre) La réponse d'eBay s'applique à la CARTE même si le
      // panneau a été fermé pendant l'envoi : l'écran parent est souvent encore
      // là, et sauter cette ligne lui laissait dire « aucune règle » sur une
      // annonce qu'eBay vendait dès le seuil.
      const loc = localApresRegle(r0);
      if (onRegle && (loc.entree !== undefined || loc.prix !== undefined)) onRegle(x.cle, loc.entree, loc.prix);
      if (!vivant.current) break;
      setIssues((m) => ({ ...m, [x.cle]: r0 }));
    }
    lotRef.current = { items: fige, enCours: false };
    if (!vivant.current) {
      // Le panneau n'est plus là : on rend les cartes (elles restaient grisées
      // pour toujours) et on relit ce que la base a rangé.
      if (onLot) onLot([]);
      if (onFini) await onFini();
      return;
    }
    const compte = { ok: 0, ecart: 0, 'offres-inconnues': 0, 'non-relu': 0, 'a-revoir': 0, incertain: 0, ko: 0 };
    const refus = new Map();
    let nonNote = 0;
    for (const x of fige) {
      const r1 = res[x.cle];
      if (!r1) continue;
      compte[r1.issue] = (compte[r1.issue] || 0) + 1;
      if (r1.nonNote) nonNote++;
      if (r1.issue === 'ko') refus.set(r1.msg, (refus.get(r1.msg) || 0) + 1);
    }
    setBilan({ total: fige.length, ...compte, nonEnvoyees: fige.filter((x) => !res[x.cle]).length, nonNote, refus: [...refus.entries()] });
    setEnCours(false);
    setChoix(new Map());
    if (onLot) onLot([]);
    if (onFini) await onFini();
  };
  const TEXTE_ISSUE = { ok: 'ebm.iss.ok', ecart: 'ebm.iss.ecart', 'offres-inconnues': 'ebm.iss.inconnues', 'non-relu': 'ebm.iss.nonRelu', 'a-revoir': 'ebm.iss.aRevoir', incertain: 'ebm.iss.incertain', ko: 'ebm.iss.ko' };   // (24 déc.) des clés
  // ⚠️ (11 octobre, revue — tour 3) eBay l'a fait, VRM n'a pas pu le NOTER
  // (`nonNote`, la même issue que la carte, §11) : jamais « ✓ réglée » en
  // couleur de texte — la carte, sur la même réponse, le dit en ambre.
  const NON_NOTE = tr('ebm.iss.nonNote');
  const texteIssue0 = (r) => {
    if (r.issue === 'ko') return tr('ebm.iss.koMsg', { m: r.msg });
    if (r.issue === 'ecart' && r.lecture) return tr('ebm.iss.ecartMontre', { etat: etatEnClair(r.lecture) });
    // (11 octobre, revue) « À revoir » dit CE qui a changé : le prix relu chez
    // eBay (le montant au-dessus est déjà recalculé dessus), ou la règle lue.
    if (r.issue === 'a-revoir' && r.reason === 'prix-change' && r.prix != null && Number.isFinite(Number(r.prix))) return tr('ebm.iss.prixChange', { montant: eurEbay(Number(r.prix)) });
    if (r.issue === 'a-revoir' && r.lecture) return tr('ebm.iss.dejaRegle', { etat: etatEnClair(r.lecture) });
    return TEXTE_ISSUE[r.issue] ? tr(TEXTE_ISSUE[r.issue]) : '';
  };
  const texteIssue = (r) => {
    if (!r) return '';
    if (r.nonNote && r.issue === 'ok') return tr('ebm.iss.poseeParEbay') + ' — ' + NON_NOTE;
    const t = texteIssue0(r);
    return r.nonNote ? `${t} — ${NON_NOTE}` : t;
  };
  const couleurIssue = (r) => (r.issue === 'ok' && !r.nonNote ? E.text : E.warn);
  const bilanTexte = (b) => {
    const morceaux = [tr('ebm.bil.ok', { n: b.ok, total: b.total })];
    if (b.ecart) morceaux.push(tr('ebm.bil.ecart', { n: b.ecart }));
    if (b['offres-inconnues']) morceaux.push(tr('ebm.bil.inconnues', { n: b['offres-inconnues'] }));
    if (b['non-relu']) morceaux.push(tr('ebm.bil.nonRelu', { n: b['non-relu'] }));
    if (b['a-revoir']) morceaux.push(tr('ebm.bil.aRevoir', { n: b['a-revoir'] }));
    if (b.incertain) morceaux.push(tr('ebm.bil.incertain', { n: b.incertain }));
    if (b.ko) morceaux.push(tr('ebm.bil.ko', { n: b.ko, refus: b.refus.map(([m, c]) => `« ${m} »${c > 1 ? ` (×${c})` : ''}`).join(' · ') }));
    if (b.nonEnvoyees) morceaux.push(tr('ebm.bil.nonEnvoyees', { n: b.nonEnvoyees }));
    if (b.nonNote) morceaux.push(tr('ebm.bil.nonNote', { n: b.nonNote }));
    return morceaux.join(' · ') + '.';
  };
  const lienE = { flexShrink: 0, border: `1px solid ${E.border}`, borderRadius: 12, padding: '7px 11px', fontSize: 13, fontWeight: 700, color: E.text, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' };
  const inp = { width: 72, boxSizing: 'border-box', border: `1px solid ${E.border}`, background: E.bg || E.card, color: E.text, borderRadius: 12, padding: '8px 10px', fontSize: 17, fontFamily: 'inherit' };
  const ligneRendu = (l, r0) => {
    // (11 octobre) Une issue n'est montrée que sous une ligne qui propose le
    // montant qui a été ENVOYÉ : changer le pourcentage après un lot laissait
    // « ✓ réglée » sous « dès 72,00 € », comme si 72 € était posé.
    // ⚠️⚠️ (11 octobre, revue) SAUF « à revoir » : RIEN n'a été posé, et le
    // montant de la ligne a changé justement PARCE QUE le prix relu chez eBay
    // l'a recalculé (`prixDe`). Le bilan disait « 1 à revoir » et plus aucune
    // ligne ne disait laquelle. Chaque ligne affiche son issue.
    const r = r0 && (r0.issue === 'a-revoir' || (l.seuil != null && cents(r0.seuilEnvoye) === cents(l.seuil))) ? r0 : null;
    const statutAttr = { 'data-regles-ligne': String(l.it.itemId), 'data-regles-statut': l.statut, 'data-regles-seuil': l.seuil != null && (l.cochable || l.statut === 'inchange') ? l.seuil.toFixed(2) : '' };
    return (
      <div key={l.cle} {...statutAttr} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '7px 0', borderTop: `1px solid ${E.border}`, flexWrap: 'wrap' }}>
        <span style={{ width: 22, flexShrink: 0 }}>
          {l.cochable && <input type="checkbox" data-regles-choix={String(l.it.itemId)} checked={coche(l)} disabled={enCours}
            onChange={(ev) => { const v = ev.target.checked; setChoix((m) => { const nm = new Map(m); nm.set(l.cle, v); return nm; }); }} />}
        </span>
        <div style={{ flex: '1 1 160px', minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.it.title || l.it.itemId}</div>
          <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.45 }}>
            {l.prix != null ? eurEbay(l.prix) : '—'}{l.seuil != null && l.statut !== 'exclue' && l.statut !== 'a-relire' && l.statut !== 'a-voir-ebay' && l.statut !== 'illisible' ? <> {tr('ebx.texte8')} <b style={{ color: E.text }}>{eurEbay(l.seuil)}</b> ({pctReel(l)}&nbsp;%)</> : null}
            {/* Une cause, une phrase (§7) : l'issue « offres-inconnues » dit déjà ce que la note dirait. */}
            {l.note && !(r && r.issue === 'offres-inconnues' && l.statut === 'a-voir-ebay') ? ` · ${l.note}` : ''}
            {plusieursComptes ? ` · ${nomRef(l.it._compte || 'principal')}` : ''}
          </div>
          {l.cochable && sousAchat(l) && <div data-regles-sous-achat={String(l.it.itemId)} style={{ fontSize: 12, color: E.warn }}>{tr('ebx.sousPrixAchat', { eurEbay: eurEbay(l.achat) })}</div>}
          {r && <div data-regles-issue={r.issue} {...(r.nonNote ? { 'data-regles-non-note': '1' } : {})} style={{ fontSize: 12, color: couleurIssue(r) }}>{texteIssue(r)}</div>}
        </div>
      </div>
    );
  };
  return (
    <div data-regles-toutes style={{ background: E.card, border: `1px solid ${E.border}`, borderRadius: 14, padding: '12px 14px', marginBottom: 12 }}>
      {(enCours || bilan) && (
        <div style={{ position: 'sticky', top: 0, zIndex: 2, background: E.card, padding: '4px 0 8px', marginBottom: 6, borderBottom: `1px solid ${E.border}` }}>
          {enCours && lot && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <span data-regles-progres={`${progres}/${lot.length}`} style={{ fontSize: 13, fontWeight: 700, color: E.text }}>{tr('ebx.reglageCours', { progres, length: lot.length })}</span>
              <button type="button" data-regles-arreter onClick={() => { arret.current = true; }} style={lienE}>{tr('ap.arreter')}</button>
            </div>
          )}
          {!enCours && bilan && (
            <div data-regles-bilan data-regles-total={bilan.total} data-regles-ok={bilan.ok} data-regles-ecart={bilan.ecart} data-regles-offres-inconnues={bilan['offres-inconnues']} data-regles-non-relu={bilan['non-relu']}
              data-regles-a-revoir={bilan['a-revoir']} data-regles-incertain={bilan.incertain} data-regles-ko={bilan.ko} data-regles-non-envoyees={bilan.nonEnvoyees} data-regles-non-note={bilan.nonNote || 0}
              style={{ fontSize: 13, color: bilan.ok === bilan.total && !bilan.nonNote ? E.text : E.warn, lineHeight: 1.5 }}>{bilanTexte(bilan)}</div>
          )}
        </div>
      )}
      <div style={{ fontSize: 15, fontWeight: 700, color: E.text }}>{tr('ebx.regleToutes')}</div>
      <div style={{ fontSize: 12, color: E.muted, lineHeight: 1.5, margin: '3px 0 8px' }}>{tr('ebx.prixCalculeMaintenantPuis')}</div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13, color: E.text }}>
        {tr('ebx.accepterOffres2')}
        <input value={pct} onChange={(ev) => { setPct(ev.target.value); setChoix(new Map()); }} inputMode="numeric" placeholder="90" data-regles-pct disabled={enCours} style={inp} />
        {tr('ebx.prix2')}
      </label>
      {pct.trim() !== '' && !pctOk && <div data-regles-pct-erreur style={{ fontSize: 12, color: E.warn, marginTop: 6 }}>{tr('ebx.entreDessousFixeMontant')}</div>}
      {enCours && lot ? (
        <div style={{ marginTop: 10 }}>
          {lot.map((x) => {
            const r = issues[x.cle];
            return (
              <div key={x.cle} data-regles-lot-ligne={x.itemId} style={{ padding: '7px 0', borderTop: `1px solid ${E.border}` }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.titre}</div>
                <div style={{ fontSize: 12, color: E.muted }}>{tr('ebx.texte9', { eurEbay: eurEbay(x.prix), eurEbay2: eurEbay(x.seuil), v: plusieursComptes ? ` · ${nomRef(x.compte)}` : '' })}</div>
                {r ? <div data-regles-issue={r.issue} {...(r.nonNote ? { 'data-regles-non-note': '1' } : {})} style={{ fontSize: 12, color: couleurIssue(r) }}>{texteIssue(r)}</div> : <div style={{ fontSize: 12, color: E.muted }}>{tr('lt.offre.attente')}</div>}
              </div>
            );
          })}
        </div>
      ) : pctOk && (
        <div data-regles-apercu style={{ marginTop: 10 }}>
          {nIllisibles > 0 && (
            <div data-regles-toutes-illisibles={nIllisibles} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: E.warn, flex: '1 1 200px', minWidth: 0 }}>{tr('ebx.annonceRegleLueRemplace', { n: nIllisibles })}</span>
              {onRelireBase && <button type="button" data-regles-toutes-relire-base disabled={relit} onClick={() => onRelireBase()} style={{ ...lienE, opacity: relit ? 0.55 : 1 }}>{relit ? tr('sp.lecture') : tr('natif.copie.reessayer')}</button>}
            </div>
          )}
          {aRelire.length > 0 && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: E.muted, flex: '1 1 200px', minWidth: 0 }}>{tr('ebx.annonceRegleLueRelis', { n: aRelire.length })}</span>
              <button type="button" data-regles-toutes-relire disabled={relit} onClick={() => onRelire && onRelire(aRelire)} style={{ ...lienE, opacity: relit ? 0.55 : 1 }}>{relit ? tr('sp.lecture') : tr('ebx.relireCesAnnonceChez', { n: aRelire.length })}</button>
            </div>
          )}
          {lignes.map((l) => ligneRendu(l, issues[l.cle]))}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
            <BoutonNatif variante="plein" ajuste indisponible={!n || trop || enCours} onClick={appliquer} attrs={{ 'data-regles-appliquer': '', disabled: !!(!n || trop || enCours) }}>{tr('ebx.appliquerAnnonce', { n: n })}</BoutonNatif>
            {trop && <span data-regles-trop style={{ fontSize: 12, color: E.warn }}>{tr('ebx.plusFoisDecocheChoisis', { REGLES_LOT_MAX })}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
// ═══════════════════════════════════════════════════════════════════════════
//  (5 nov.) L'AGENT eBAY EST ARRÊTÉ — Julien : « le bot eBay, arrête-le, c'est
//  nul » (docs/passation/demandes-2026-11-05.md, confirmé dans le vocal). Plus
//  rien ne PROPOSE ni ne PRÉPARE de paires pour eBay : la section « Agent eBay »
//  d'eBay → À traiter, son calcul en fond (`AgentEbayFond`), sa ligne de Ma
//  journée et la notification du matin sont retirés. Les données déjà écrites
//  (`vrm_agent_ebay_*`) restent en base, plus lues. ⚠️ Ne pas le remettre sans
//  qu'il le demande. Publier sur eBay passe par eBay → Annonces, sur SON clic.
// ═══════════════════════════════════════════════════════════════════════════
// La demande d'ouvrir un brouillon dans le formulaire d'eBay → Annonces
// (ancien « Compléter » de l'agent eBay, arrêté le 5 nov.) : lue au montage de l'écran Annonces.
const DEMANDE_EBAY_BROUILLON = { id: null, at: 0 };
// ⟦← App.jsx #25⟧

// (10 déc., onglet eBay) `partie` : '' (tout, comme avant) · 'enligne' (la liste seule) · 'brouillons' (brouillons, planificateur,
// programmées) · 'terminees' (les annonces terminées sans vente, à recréer). `pilules` : la rangée de l'onglet, posée en tête.
function EbayAnnonces({ baseKO, comptes = [], vue = '*', comptesEbay, partie = '', pilules = null, tete = null, relier = null, resume = null }) {
  const E = EBAY_SKIN;
  // (26 déc., refonte de l'ordinateur) La liste en TABLEAU ou en GRILLE, comme Annonces · Vinted (son choix, gardé sur cet appareil).
  const ordiAnn = Natif.useOrdinateur() && !partie;
  // (27 déc., Julien, son onglet Annonces : « À faire · 1 », « Importer », « 36 ventes pas encore reliées » et quatre boutons AVANT la
  // première annonce) AU TÉLÉPHONE : la recherche, « Vendre sur eBay » et « Importer », puis UNE rangée de cases dont la première est
  // « À faire · N » ; sa feuille porte chaque bloc d'avant et son geste, tel quel. Une vente en double (à retirer) reste en haut.
  const telAnn = !ordiAnn && !partie && !tete;
  const liaisonAnn = useLiaison(telAnn && !!relier);
  const tLiaisonAnn = telAnn && relier ? texteLiaison(liaisonAnn, 'eBay') : null;
  const [vueAnn, setVueAnnBrut] = React.useState(() => { try { return localStorage.getItem('vrm_ebay_ann_vue') === 'grille' ? 'grille' : 'liste'; } catch (_) { return 'liste'; } });
  const setVueAnn = (v) => { setVueAnnBrut(v); try { localStorage.setItem('vrm_ebay_ann_vue', v); } catch (_) {} };
  // (23 déc., ebay-complet) Les annonces « Prévues » (Nouvel article → Programmer) : relues à l'ouverture, puis toutes les 5 min.
  React.useEffect(() => { if (baseKO || partie === 'terminees') return undefined; let vivant = true; const go = () => { if (vivant) traiterPrevuesEbay().catch(() => {}); };
    const t0 = setTimeout(go, 4000); const t = setInterval(go, 5 * 60e3); return () => { vivant = false; clearTimeout(t0); clearInterval(t); }; }, [baseKO, partie]);
  // (9 octobre) PLUSIEURS COMPTES eBAY. `items`, `commandes`, `programmees`,
  // `journalAuto`, `eligibles` portent TOUS les comptes actifs (chaque ligne
  // marquée de son compte) : c'est sur eux que tournent l'anti double vente, le
  // retrait automatique et la garde de publication — le sélecteur ne change que
  // ce qu'on VOIT (`vue`), jamais ce qui protège.
  const [items, setItems] = React.useState(undefined); // undefined=en cours · null=pas su · []=lu
  // (23 octobre) Les INACTIVES se chargent seules ; ce compteur les fait relire
  // à chaque rechargement de l'écran (après une synchro, une publication).
  const [inactivesTick, setInactivesTick] = React.useState(0);
  const [inactivesSku, setInactivesSku] = React.useState(false);   // une inactive reliée par son SKU ⇒ vérifier les ventes
  // (23 octobre, revue) QUAND les annonces en ligne de chaque compte ont été
  // rangées (ref → ms · null jamais · undefined illisible) : la route range les
  // inactives dans le MÊME appel ; des annonces relues plus tard qu'elles disent
  // qu'eBay ne les a pas rendues à cette relecture (`EbayInactives`).
  const [annoncesLuesA, setAnnoncesLuesA] = React.useState(null);
  // ── LA RÈGLE D'OFFRE (9 octobre) : `ebay_offres{_clé}` de chaque compte. ──
  // `regles` : undefined en cours · { map, illisibles }. Les gestes posent un
  // état LOCAL (`reglesLocales`, même clé `${ref}:${itemId}`) qui prime sur la
  // ligne lue jusqu'au prochain chargement ; `prixLocaux` : le prix relu chez
  // eBay (409 « prix-change », changement de prix).
  const [regles, setRegles] = React.useState(undefined);
  const [reglesLocales, setReglesLocales] = React.useState(() => new Map());
  const [prixLocaux, setPrixLocaux] = React.useState(() => new Map());
  // (11 octobre, revue — tour 3) Les annonces qu'eBay vient de dire ABSENTES de
  // ce compte (liste complète, « Relire chez eBay ») : gardé tant que l'écran
  // est ouvert — un rechargement de la base ne doit pas les faire redevenir
  // « jamais lues », relues sans fin, si la synchro qui suit n'a pas abouti.
  const [absentesEbay, setAbsentesEbay] = React.useState(() => new Set());
  // Quand VRM a relu les ventes eBay de chaque compte : Map(ref → ms | null
  // jamais | undefined illisible) ; null = pas su du tout.
  const [ventesEbayLues, setVentesEbayLues] = React.useState(undefined);
  const [enLot, setEnLot] = React.useState(() => new Set());         // annonces d'un lot « une règle pour toutes » en cours
  const [lotInterrompu, setLotInterrompu] = React.useState(() => { try { const v = JSON.parse(sessionStorage.getItem('vrm_regles_lot_interrompu') || 'null'); return v && Number(v.n) > 0 ? v : null; } catch (_) { return null; } });
  const [relectureRegles, setRelectureRegles] = React.useState('');   // ce que « Relire chez eBay » a à dire
  const [relitRegles, setRelitRegles] = React.useState(false);
  const [relitVentes, setRelitVentes] = React.useState(false);
  const [toutesOuvert, setToutesOuvert] = React.useState(false);       // le panneau « Une règle pour toutes »
  const [reglagesEbay, setReglagesEbay] = React.useState(null);        // (6 nov.) la feuille « Réglages eBay » : null · 'liste' · 'regle'
  const [titresOuvert, setTitresOuvert] = React.useState(false);       // (9 déc.) la feuille « Titres au maximum »
  const [illisiblesAnnonces, setIllisiblesAnnonces] = React.useState([]);   // comptes dont les annonces n'ont pas pu être lues
  const [comptesStatut, setComptesStatut] = React.useState(undefined);      // {cle,pseudo,principal,relie}[] — la route
  const [connected, setConnected] = React.useState(undefined); // true/false/null(pas su)/undefined(en cours)
  const { paires, enLigne, toutesLues, doubles: doublesVinted, pret: pairesPretes } = useEbayPaires(comptes);  // source partagée avec l'onglet Compte (§11)
  const [commandes, setCommandes] = React.useState(undefined);       // ebay_orders : undefined · null · []
  const [vendusVinted, setVendusVinted] = React.useState(undefined); // prouvées vendues : undefined · null · Set
  // (11 octobre) Les ventes Vinted EN COURS qu'aucune preuve ne relie encore à
  // leur annonce : `undefined` en cours · `null` pas su · [{ uid, tx }].
  const [sansPreuve, setSansPreuve] = React.useState(undefined);
  // (revue du 11 octobre) Les comptes dont les ventes n'ont pas pu être lues
  // pour cette ligne : on le DIT, sinon « pas encore reliées » disparaît en
  // silence — l'écran d'une panne serait celui où tout est relié (§4.1).
  const [sansPreuveKO, setSansPreuveKO] = React.useState([]);
  // Le geste de la ligne « pas reliées » suit l'extension de CE navigateur (sa
  // version, sa session VRM) et l'appareil (téléphone : rien à générer ici).
  const sansSouris = useSansSouris();
  const [, majExt] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => onVmrExt(majExt), []);
  // L'extension prévient quand elle a rangé une preuve (une transaction lue,
  // un bordereau, des ventes) : on relit, regroupé (une rafale = une lecture).
  const [preuveRelue, setPreuveRelue] = React.useState(0);
  // (9 nov., Julien : « qu'est-ce que ça fait dans eBay ? c'est moche et mal présenté ») la liste des ventes
  // Vinted pas reliées s'ouvre dans une FEUILLE ; sur l'écran, une seule ligne et un bouton.
  const [sansPreuveOuvert, setSansPreuveOuvert] = React.useState(false);
  React.useEffect(() => {
    let t = null;
    const f = (e) => { const d = e && e.detail; if (!d || d.type !== 'maj' || !['preuves', 'label', 'ventes'].includes(d.quoi)) return; clearTimeout(t); t = setTimeout(() => setPreuveRelue((n) => n + 1), 1500); };
    window.addEventListener('vrm:ext', f);
    return () => { clearTimeout(t); window.removeEventListener('vrm:ext', f); };
  }, []);
  // (26 oct.) PRATIQUE À 2000 ARTICLES — on ne rend pas 2000 cartes d'un coup
  // (jank, DOM énorme) et on ne cherche pas à l'œil : une recherche, des
  // filtres-conseils (à relier, qui dorment, à retirer) avec leur compte, et
  // « Voir plus » — le motif éprouvé de l'écran Ventes (§ perf). La recherche
  // est différée pour garder la frappe instantanée ; la tranche repart à 60 à
  // chaque changement de recherche ou de filtre.
  const [q, setQ] = React.useState('');
  const [filtreAnn, setFiltreAnn] = React.useState('toutes');   // toutes · relier · dorment · retirer
  const [annMax, setAnnMax] = React.useState(60);
  const qAnn = React.useDeferredValue(q);
  React.useEffect(() => { setAnnMax(60); }, [qAnn, filtreAnn]);
  const [eligibles, setEligibles] = React.useState(undefined);       // offre : undefined · null · { ids:Set, complet }
  const [retraits, setRetraits] = React.useState({});                // itemId → '…' (en cours) | message
  // Retrait automatique (proposition 8) : l'interrupteur, et ce qui a été retiré
  // en son nom (`ebay_retraits_auto`, écrit par la route). Trois états pour le
  // journal : `undefined` en cours · `null` pas su · tableau.
  const [retraitAuto, setRetraitAuto] = useStateCle('vrm_ebay_retrait_auto', () => load('vrm_ebay_retrait_auto', true) !== false);
  // (revue du 11 octobre) À l'arrivée du nuage, le réglage EST celui du nuage :
  // `v || …` ne pouvait jamais repasser à faux — éteint sur un autre appareil,
  // l'écran disait ALLUMÉ (« VRM retire tout seul ») pendant que le retrait
  // automatique, qui lit `load(…)`, ne faisait rien. Aucune saisie n'est à
  // protéger ici : le bouton est désactivé tant que le nuage n'est pas lu.
  React.useEffect(() => onCloudReady(() => setRetraitAuto(load('vrm_ebay_retrait_auto', true) !== false)), []);
  const [journalAuto, setJournalAuto] = React.useState(undefined);
  const [echecsRetrait, setEchecsRetrait] = React.useState(undefined);   // (30 nov.) undefined · null (pas su) · [] · [échecs]
  // Le réglage est SYNCHRONISÉ : tant que le nuage n'est pas arrivé, on ne sait
  // pas s'il est allumé (trois états, jamais deux).
  const [reglageAutoLu, setReglageAutoLu] = React.useState(() => isCloudReady());
  React.useEffect(() => onCloudReady(() => setReglageAutoLu(true)), []);
  React.useEffect(() => { if (comptesEbay === undefined) return; let stop = false; (async () => {
    // Le journal de CHAQUE compte (`ebay_retraits_auto{_clé}`) : un seul
    // illisible ⇒ « pas su » (on ne présente pas une liste partielle).
    const r = comptesEbay === null ? null : await lireEbayTous('ebay_retraits_auto', 'items:data->items', 'items', comptesEbay);
    if (!stop) setJournalAuto(!r || r.illisibles.length ? null : r.items.slice().sort((a, b) => (Number(b && b.at) || 0) - (Number(a && a.at) || 0)));
    // (30 nov., ebay-publication-complete) Les retraits que le SERVEUR n'a pas pu faire (`ebay_retraits_echecs`, une ligne
    // par vendeur, écrite par api/_lib/ebay-retrait-serveur.js) : lue avec le principal ; pas su ⇒ `null`, rien dit.
    const e = comptesEbay === null ? null : await lireEbayTous('ebay_retraits_echecs', 'items:data->items', 'items', comptesEbay);
    if (!stop) setEchecsRetrait(!e || e.illisibles.length ? null : e.items);
  })(); return () => { stop = true; }; }, [retraits, comptesEbay]);
  const basculerRetraitAuto = async () => {
    if (retraitAuto) { setRetraitAuto(false); save('vrm_ebay_retrait_auto', false); return; }
    const ok = await askConfirm({
      title: tr('ebx.retirerEbaySansDemander'),
      desc: tr('ebx.seulementQuandToutSinon', { CONDITIONS_RETRAIT_AUTO: CONDITIONS_RETRAIT_AUTO() }),
      ok: tr('ebm.ok.allumer'), cancel: tr('rt.annuler'),
    });
    if (!ok) return;
    setRetraitAuto(true); save('vrm_ebay_retrait_auto', true);
  };
  // ── BROUILLONS ET PROGRAMMÉES (5 octobre) ──
  const [brouillons, setBrouillons] = React.useState(undefined);     // ebay_brouillons : undefined · null · {id: brouillon}
  const [programmees, setProgrammees] = React.useState(undefined);   // ebay_programmees : undefined · null · 'jamais' · {items, enLigne, capturedAt}
  const [progEnLecture, setProgEnLecture] = React.useState(false);   // une lecture des programmées est en cours chez eBay (sinon « jamais » = pas su, jamais « Lecture… » sans fin)
  const [ouvrirBrouillon, setOuvrirBrouillon] = React.useState(null); // le brouillon à rouvrir dans le formulaire
  const [planif, setPlanif] = React.useState(null);                  // ids des brouillons à programmer
  const [annulations, setAnnulations] = React.useState({});          // itemId → réponse d'eBay à « annuler »
  // (29 déc., revue) Une programmation ANNULÉE chez eBay dont le brouillon n'a pas pu être remis : elle ne revient pas dans la liste
  // (ni dans l'alerte « vendu ailleurs, programmé sur eBay ») jusqu'au prochain chargement — et c'est dit.
  const [annuleesIci, setAnnuleesIci] = React.useState(() => new Set());
  const [nuage, setNuage] = React.useState(0);
  React.useEffect(() => onCloudReady(() => setNuage((n) => n + 1)), []);
  // (31 déc., v19-ebay) Un N° ou un lien posé pendant que l'écran est ouvert (VRM numérote ses annonces eBay au chargement, « Relier »,
  // une relecture du nuage) : la ligne montrait son N° pendant que « À relier 2 » et « 2 annonces pas reliées » la comptaient encore.
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vrm_ebay_liens' || k === 'vinted_annonce_numeros') setNuage((n) => n + 1); };
    window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f);
  }, []);
  // La ligne `ebay_programmees` (écrite par la route, au nom du vendeur) —
  // projetée (§4.4). Ligne ABSENTE = « jamais lue », pas « aucune » : on
  // demande alors à eBay, une fois.
  // Les programmées de CHAQUE compte (sa ligne `ebay_programmees{_clé}`),
  // réunies et marquées. Un compte illisible ⇒ `null` (« pas su ») ; un compte
  // dont la ligne n'a jamais été écrite est noté (`jamais`) et relu chez eBay.
  const chargerProgrammees = React.useCallback(async () => {
    if (comptesEbay === undefined) return;
    const r = comptesEbay === null ? null : await lireEbayParCompte('ebay_programmees', 'items:data->items,enLigne:data->enLigne,capturedAt:data->>capturedAt,complet:data->>complet', comptesEbay);
    if (!r || r.lignes.some((x) => x.ligne === undefined)) { setProgrammees(null); return; }
    const absents = r.lignes.filter((x) => x.ligne === null).map((x) => x.compte);
    if (absents.length === r.lignes.length) { setProgrammees('jamais'); return; }
    const lus = r.lignes.filter((x) => x.ligne);
    const caps = lus.map((x) => Number(x.ligne.capturedAt) || 0);
    setProgrammees({
      items: lus.flatMap((x) => marquerEbay(x.ligne.items, x.compte)),
      enLigne: lus.flatMap((x) => marquerEbay(x.ligne.enLigne, x.compte)),
      // La capture la plus ANCIENNE : prudent — un brouillon programmé reste
      // attendu tant que SON compte n'a pas été relu (`brouillonEncoreAttendu`).
      capturedAt: caps.every((n) => n > 0) ? Math.min(...caps) : null,
      complet: lus.every((x) => x.ligne.complet !== 'false'),
      jamais: absents.map((c) => c.ref),
    });
  }, [comptesEbay]);
  // Les comptes RELIÉS (la route le dit) — ceux à qui on peut demander quelque
  // chose. Avant d'avoir la réponse : aucun.
  const comptesRelies = React.useMemo(() => (Array.isArray(comptesStatut) ? comptesStatut : []).filter((c) => c.relie === true).map((c) => ({ ...c, ref: c.principal ? 'principal' : c.cle })), [comptesStatut]);
  const relireProgrammees = React.useCallback(async (refs) => {
    const liste = comptesRelies.filter((c) => !Array.isArray(refs) || refs.includes(c.ref));
    setProgEnLecture(true);
    try {
      for (const c of (liste.length || Array.isArray(refs) ? liste : [{ ref: 'principal' }])) await appelEbay({ action: 'programmees', ...corpsCompteEbay(c.ref) });
      await chargerProgrammees();
    } finally { setProgEnLecture(false); }
  }, [chargerProgrammees, comptesRelies]);
  // Chargement rechargeable (pour rafraîchir après une publication / modif).
  const charger = React.useCallback(async () => {
    lireBrouillonsEbay().then((b) => {
      setBrouillons(b);
      // « Compléter » de l'agent : le brouillon préparé s'ouvre dans le formulaire.
      const dm = DEMANDE_EBAY_BROUILLON;
      if (dm.id && Date.now() - dm.at < 60000 && b && b[dm.id]) { setOuvrirBrouillon({ ...b[dm.id], id: dm.id }); dm.id = null; }
    });
    if (comptesEbay === undefined) return;
    setInactivesTick((t) => t + 1);
    chargerProgrammees();
    if (comptesEbay === null) { setItems(null); setCommandes(null); setRegles({ map: new Map(), illisibles: new Set(['*']) }); setVentesEbayLues(null); return; }
    const [L, O, RG] = await Promise.all([
      lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items', comptesEbay),
      // Les commandes eBay : seulement la liste (§4.4), pour « vendue sur eBay » —
      // et (9 octobre) QUAND elles ont été relues (la fenêtre où eBay vend
      // sans que VRM le voie, dite à côté des règles d'offre).
      lireEbayTous('ebay_orders', SEL_EBAY_COMMANDES, 'orders', comptesEbay),
      lireReglesEbay(comptesEbay),
    ]);
    setRegles(RG); setReglesLocales(new Map()); setPrixLocaux(new Map());
    setAnnoncesLuesA(L && Array.isArray(L.lignes) ? new Map(L.lignes.map(({ compte, ligne }) => [compte.ref, ligne === undefined ? undefined : (ligne && Number(ligne.capturedAt) > 0 ? Number(ligne.capturedAt) : null)])) : null);
    setVentesEbayLues(O ? new Map(O.lignes.map(({ compte, ligne }) => [compte.ref, ligne === undefined ? undefined : (ligne && Number(ligne.capturedAt) > 0 ? Number(ligne.capturedAt) : null)])) : null);
    // Annonces : les comptes lisibles sont montrés, l'illisible est NOMMÉ ;
    // tous illisibles ⇒ « pas su » (comme avant).
    setIllisiblesAnnonces(L ? L.illisibles : []);
    setItems(!L || (L.illisibles.length && L.illisibles.length === L.comptes.length) ? null : L.items);
    // Commandes : un seul compte illisible ⇒ « pas su » (une vente eBay de ce
    // compte-là ne lèverait pas « retire-la de Vinted »).
    setCommandes(!O || O.illisibles.length ? null : O.items);
  }, [chargerProgrammees, comptesEbay]);
  React.useEffect(() => { charger(); }, [charger]);
  // Sonde de connexion eBay : le publieur ne sert à rien si aucun compte n'est
  // relié — on l'affiche alors seulement quand c'est le cas, sinon on renvoie
  // vers l'onglet « Compte eBay » (jamais un formulaire mort).
  React.useEffect(() => { let stop = false;
    appelEbay({ action: 'status' }).then(({ j }) => {
        if (stop) return;
        setConnected(j && j.ok ? !!j.connected : null);
        // Une route d'avant (sans `comptes`) : le principal seul, relié si `connected`.
        setComptesStatut(j && j.ok ? (Array.isArray(j.comptes) ? j.comptes : [{ cle: '', pseudo: '', principal: true, relie: !!j.connected }]) : null);
      });
    return () => { stop = true; }; }, [comptesEbay]);
  // Quelles annonces eBay accepte-t-il d'offrir aux observateurs ? Compte par
  // compte relié (un identifiant d'annonce est unique chez eBay). Trois états :
  // on ne montre un bouton que sur un OUI d'eBay ; un compte qui ne répond pas
  // ⇒ la liste n'est pas complète.
  const chargerEligibles = React.useCallback(async () => {
    const liste = comptesRelies.length ? comptesRelies : [{ ref: 'principal' }];
    const reps = await Promise.all(liste.map(async (c) => {
      try {
        const { j } = await appelEbay({ action: 'offreinfo', ...corpsCompteEbay(c.ref) });
        return j;
      } catch (_) { return null; }
    }));
    const lus = reps.filter((j) => j && j.ok && Array.isArray(j.eligibles));
    if (!lus.length) { setEligibles(null); return; }
    // (23 nov.) Les offres en cours (journal de VRM, 48 h) : ce qui est lu ; `null` quand aucun compte ne l'a dit.
    const jours = lus.filter((j) => j.enCours && typeof j.enCours === 'object');
    setEligibles({ ids: new Set(lus.flatMap((j) => j.eligibles.map(String))), complet: lus.length === reps.length && lus.every((j) => j.complet !== false),
      enCours: jours.length ? Object.assign({}, ...jours.map((j) => j.enCours)) : null });
  }, [comptesRelies]);
  const [serieOffres, setSerieOffres] = React.useState(false);   // (23 nov.) la feuille « Offre aux observateurs » en série
  React.useEffect(() => { if (connected === true) chargerEligibles(); }, [connected, chargerEligibles]);
  // Jamais lue : on demande à eBay, une fois, compte relié.
  const programmeesDemandees = React.useRef(false);
  React.useEffect(() => {
    if (connected !== true || programmeesDemandees.current) return;
    if (programmees === 'jamais') { programmeesDemandees.current = true; relireProgrammees(); }
    else if (programmees && typeof programmees === 'object' && Array.isArray(programmees.jamais) && programmees.jamais.length && comptesRelies.length) { programmeesDemandees.current = true; relireProgrammees(programmees.jamais); }
  }, [programmees, connected, relireProgrammees, comptesRelies]);
  // Les programmées connues : la liste d'eBay + ce que VRM vient de programmer.
  // (6 octobre) La MÊME règle que la liste rendue (`programmeesConnues`, §11) :
  // un brouillon annulé, terminé ou passé en ligne ne ressuscite plus l'alerte.
  const listeProgrammees = React.useMemo(() => programmeesConnues(programmees && typeof programmees === 'object' ? programmees : null, brouillons, false).filter((p) => !annuleesIci.has(String(p.itemId))), [programmees, brouillons, annuleesIci]);
  // La preuve de vente Vinted n'est lue que s'il y a quelque chose à vérifier :
  // une annonce eBay reliée, une commande eBay qui porte un SKU VRM, une annonce
  // PROGRAMMÉE, ou un brouillon (on ne programme pas une paire déjà vendue).
  // (6 octobre) + le formulaire de mise en vente : il refuse une paire déjà
  // vendue, il a donc besoin de la même preuve.
  const aVerifier = (Array.isArray(items) && items.some((a) => a && numDeSkuEbay(a.sku)))
    || (Array.isArray(commandes) && commandes.some((o) => o && Array.isArray(o.lineItems) && o.lineItems.some((li) => li && numDeSkuEbay(li.sku))))
    || listeProgrammees.some((p) => p && numDeSkuEbay(p.sku))
    || !!(brouillons && typeof brouillons === 'object' && Object.keys(brouillons).length)
    || connected === true || !!ouvrirBrouillon || inactivesSku;
  // Les ventes Leboncoin (5 Ko, projetées §4.4) : une paire vendue LÀ-BAS ne se
  // programme pas sur eBay. TROIS états : `undefined` en cours · `null` pas su
  // (la base n'a pas répondu) · objet lu (`{}` = aucune vente captée).
  const [ventesLbc, setVentesLbc] = React.useState(undefined);
  const [lbcItems, setLbcItems] = React.useState(undefined);   // annonces Leboncoin : lues SEULEMENT si une vente ne se relie pas sans elles
  // Les comptes dont on compte les ventes pas encore reliées : ceux qui sont
  // liés et pas mis de côté par lui (un compte exclu ne se réclame pas, §7).
  const comptesPreuve = React.useMemo(() => {
    const masques = new Set((load('vinted_accounts_hidden', []) || []).map(String));
    return (Array.isArray(comptes) ? comptes : []).map((a) => String((a && a.vinted_user_id) || '')).filter((u) => /^\d+$/.test(u) && !masques.has(u));
  }, [comptes, nuage]);
  // Les ventes de tous ses comptes (~190 Ko mesurés, la liste des commandes) ne
  // sont lues pour « pas encore reliées » que s'il y a ici une annonce reliée
  // (en ligne ou programmée) qu'une double vente pourrait toucher (§4.4).
  const avecSku = (Array.isArray(items) && items.some((a) => a && numDeSkuEbay(a.sku))) || listeProgrammees.some((p) => p && numDeSkuEbay(p.sku));
  const clePreuve = avecSku ? comptesPreuve.join(',') : '';
  // ⚠️ (29 déc., revue) Relu quand les N° RELIÉS changent (une clé stable), plus à chaque nouveau tableau `items` : chaque relier,
  // chaque resynchro refaisait les deux lectures (~190 Ko de preuves + lbc_ventes) sans que rien de ce qu'elles lisent ait changé.
  const cleItemsPreuve = Array.isArray(items) ? [...new Set(items.map((a) => (a ? cleNum(numDeSkuEbay(a.sku) || '') : '')).filter(Boolean))].sort().join(',') : String(items);
  React.useEffect(() => {
    if (!aVerifier) return;
    let stop = false;
    lirePreuvesVenteVinted({ comptes: avecSku ? comptesPreuve : null }).then((p) => { if (!stop) { setVendusVinted(p ? p.vendus : null); setSansPreuve(p ? p.sansPreuve : null); setSansPreuveKO(p && Array.isArray(p.sansPreuveKO) ? p.sansPreuveKO : []); } });
    (async () => {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_ventes&select=ventes:data->ventes`, { headers: sbAuth() });   // (22 nov.) projetée (§4.4)
        if (!r.ok) { if (!stop) setVentesLbc(null); return; }
        const rows = await r.json();
        if (!Array.isArray(rows)) { if (!stop) setVentesLbc(null); return; }
        const v = rows[0] && rows[0].ventes;
        if (!stop) setVentesLbc(v && typeof v === 'object' && !Array.isArray(v) ? v : {});
      } catch (_) { if (!stop) setVentesLbc(null); }
    })();
    return () => { stop = true; };
  }, [aVerifier, cleItemsPreuve, clePreuve, preuveRelue]);
  // Après une publication / modif : on resynchronise depuis eBay puis on relit.
  // (9 octobre) Chaque compte relié est relu, l'un après l'autre — ou seulement
  // celui qu'on vient de toucher (`ref`).
  const resync=React.useCallback(async(ref)=>{
   const liste=typeof ref==='string' && ref?[{ref}]:(comptesRelies.length?comptesRelies:[{ref:'principal'}]);let ok=true;
   for(const c of liste){try{const {code,j}=await appelEbay({action:'sync',...corpsCompteEbay(c.ref)});if(!(code>=200&&code<300) || !j || !j.ok || (j.lu && (!j.lu.commandes || !j.lu.annonces)))ok=false;}catch(_){ok=false;}}
   await charger();return {ok};
  },[charger,comptesRelies]);
  // ── (9 octobre) eBAY VEND SANS ATTENDRE VRM ──────────────────────────────
  // Une règle d'offre active, c'est eBay qui vend : VRM ne voit cette vente
  // qu'en relisant les ventes eBay. Une fois par ouverture, pour chaque compte
  // RELIÉ qui a au moins une règle active et dont les ventes ont plus de 6 h
  // (ou n'ont jamais été lues), on les relit — l'un après l'autre. Sans règle,
  // rien ne change.
  // ⚠️⚠️ (11 octobre, revue — tour 3) « Une règle active » se juge par LA règle
  // de l'écran (`reglesEngagees` : `etatRegleOffre` + `regleEngage`, §11) —
  // une règle qu'eBay tient PEUT-ÊTRE compte aussi (seuil relu sans l'état des
  // offres, pose incertaine, en cours, posée mais pas relue alors qu'eBay a
  // répondu « Success », programmée). Le filtre brut `offresActives === true`
  // les laissait toutes de côté : eBay vendait au seuil, VRM ne relisait rien.
  const ventesRelues = React.useRef(false);
  React.useEffect(() => {
    if (ventesRelues.current || connected !== true || !regles || items === undefined || !(ventesEbayLues instanceof Map) || comptesStatut === undefined) return;
    ventesRelues.current = true;
    const parRef = new Map();
    const de = (ref) => { if (!parRef.has(ref)) parRef.set(ref, { ref, entrees: {}, annonces: Array.isArray(items) ? [] : null, programmees: null, cap: null }); return parRef.get(ref); };
    for (const [k, e] of regles.map) { const i = k.lastIndexOf(':'); de(k.slice(0, i)).entrees[k.slice(i + 1)] = e; }
    for (const a of (Array.isArray(items) ? items : [])) { const c = parRef.get(a._compte || 'principal'); if (c) c.annonces.push(a); }
    const avecRegle = reglesEngagees([...parRef.values()]).refs;
    const relies = new Set(comptesRelies.map((c) => c.ref));
    const vieux = [...avecRegle].filter((ref) => relies.has(ref) && ventesEbayLues.has(ref) && ventesEbayLues.get(ref) !== undefined && (ventesEbayLues.get(ref) == null || Date.now() - ventesEbayLues.get(ref) > 6 * 3600000));
    if (!vieux.length) return;
    (async () => { for (const ref of vieux) await resync(ref); })();
  }, [connected, regles, items, ventesEbayLues, comptesStatut, comptesRelies, resync]);
  // ⚠️⚠️ (11 octobre, revue — tour 3) UNE PROGRAMMÉE PARTIE (le planificateur,
  // « Maintenant » ou à l'heure dite) : eBay la dit EN LIGNE (`programmees.enLigne`,
  // relu après le planificateur) mais la liste des annonces ne la porte pas
  // encore — elle sortait des programmées sans entrer ici, avec la règle
  // d'offre que VRM venait lui-même d'envoyer, et rien sur cet écran ne
  // relisait la liste. On relit le compte (une synchro : la liste ET la règle,
  // lue dans son GetItem), une fois par annonce et par ouverture.
  const partiesVues = React.useRef(new Set());
  React.useEffect(() => {
    if (connected !== true || !Array.isArray(items) || !programmees || typeof programmees !== 'object' || !Array.isArray(comptesStatut)) return;
    const presentes = new Set(items.map((a) => (a._compte || 'principal') + ':' + String(a.itemId)));
    const relies = new Set(comptesRelies.map((c) => c.ref));
    const refs = new Set();
    for (const x of (Array.isArray(programmees.enLigne) ? programmees.enLigne : [])) {
      if (!x || x.itemId == null) continue;
      const ref = x._compte || 'principal', cle = ref + ':' + String(x.itemId);
      if (presentes.has(cle) || partiesVues.current.has(cle)) continue;
      partiesVues.current.add(cle);
      if (relies.has(ref)) refs.add(ref);
    }
    if (!refs.size) return;
    (async () => { for (const ref of refs) await resync(ref); })();
  }, [connected, items, programmees, comptesStatut, comptesRelies, resync]);
  // ── L'ANTI DOUBLE VENTE : la règle partagée, sur ce que l'écran a lu ───────
  const fiches = React.useMemo(() => load('vinted_annonce_numeros', {}) || {}, [nuage, items]);
  // (29 déc., revue) « Aussi sur Vinted ? » de chaque carte : une carte des N° bâtie une fois (plus une copie des fiches par carte).
  // (1er janv. 2027, v25-deux-sens) Le LIEN d'abord (annonce créée d'un site à l'autre : identifiants), le N° ensuite.
  const [brouillonsV, setBrouillonsV] = React.useState(undefined);   // annonces Vinted créées depuis eBay : undefined · null (pas su) · [{ ebay, vinted }]
  const [versVinted, setVersVinted] = React.useState(null);          // null · une annonce · 'plusieurs'
  const relireBrouillonsV = React.useCallback(async () => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?${Q_BROUILLONS_EBAY}&limit=1000`, { headers: sbAuth() });
      const l = r.ok ? await r.json() : null;
      if (!Array.isArray(l)) { setBrouillonsV((v) => v || null); return; }
      const b = liensDesBrouillons(l);
      setBrouillonsV(b);
      if (b.length && isCloudReady()) modifierCle(LIENS_EBAY, {}, (c) => { const plus = liensARanger(c, b); return Object.keys(plus).length ? { ...c, ...plus } : undefined; });
    } catch (_) { setBrouillonsV((v) => v || null); }
  }, []);
  React.useEffect(() => { if (connected === true) relireBrouillonsV(); }, [connected, nuage, relireBrouillonsV]);
  const identiteV = React.useMemo(() => (brouillonsV ? identiteParLien(load(LIENS_EBAY, {}) || {}, { brouillons: brouillonsV, fiches }) : null), [brouillonsV, fiches]);
  const surVintedDe = React.useMemo(() => {
    const parNumero = carteSurVinted({ enLigne, fiches, cleNum }), liens = load(LIENS_EBAY, {}) || {};
    return (it) => surVintedDeAnnonce({ itemId: it.itemId, numero: numEbayLu(it.sku, it.itemId, null, it.depuis), liens, identite: identiteV, enLigne, parNumero });
  }, [enLigne, fiches, identiteV]);
  const numeroDeIt = React.useCallback((it) => numEbayLu(it.sku, it.itemId, null, it.depuis), []);
  // (9 déc., ebay-photos-sante) SES ventes eBay par catégorie (catégorie de l'annonce vendue, par son n°) : pas lues ⇒ null.
  const ventesCats = React.useMemo(() => (Array.isArray(commandes) && Array.isArray(items) ? ventesParCategorie(commandes, items) : null), [commandes, items]);
  // ── UNE PAIRE DÉJÀ VENDUE, TOUTES PLATEFORMES (6 octobre) : LE verdict que
  //    consomment le planificateur, le formulaire et l'alerte « à annuler » (§11).
  // (1er nov., audit A1) Vendue sur Vestiaire (par identité) = déjà vendue aussi.
  const ventesVcDv = useVentesVestiaire();
  const ventesConnues = React.useMemo(() => numerosDejaVendus({
    numeros: fiches,
    autres: Object.values(brouillons && typeof brouillons === 'object' ? brouillons : {}).map((d) => d && { numero: d.numero, id: d.pairId }),
    enLigne,
    vendusVinted, commandes, ventesLbc, itemsLbc: lbcItems,
    liensLbc: load('vrm_lbc_liens', {}) || {}, ventesVc: ventesVcDv,
  }), [fiches, brouillons, enLigne, vendusVinted, commandes, ventesLbc, lbcItems, ventesVcDv]);
  // Une vente Leboncoin qui ne se relie pas sans son annonce : on lit les
  // annonces (une fois par session, comme le tableau de bord) — `null` = pas su.
  React.useEffect(() => {
    if (!(ventesConnues.lbcSansPaire > 0) || lbcItems !== undefined) return;
    let stop = false;
    lbcAnnoncesSession().then((it) => { if (!stop) setLbcItems(it && typeof it === 'object' ? it : null); });
    return () => { stop = true; };
  }, [ventesConnues.lbcSansPaire, lbcItems]);
  const dv = React.useMemo(() => doublesVenteEbay({
    annonces: Array.isArray(items) ? items : [],
    commandes: Array.isArray(commandes) ? commandes : [],
    numeros: fiches,
    enLigne: enLigne || null,
    vendusVinted: vendusVinted || null,
    programmees: listeProgrammees,
    ventes: ventesConnues,
  }), [items, commandes, fiches, enLigne, vendusVinted, listeProgrammees, ventesConnues]);
  // ⚠️ (9 octobre) LA MÊME PAIRE EN VENTE SUR DEUX DE SES COMPTES eBAY (une
  // annonce publiée avant la garde, ou à la main sur eBay) : deux acheteurs
  // possibles pour une seule paire. Identité par SKU (§5) ; VRM ne choisit pas
  // laquelle retirer — il le dit, avec les deux annonces.
  const surDeuxComptes = React.useMemo(() => {
    const m = new Map();
    for (const a of (Array.isArray(items) ? items : [])) { const n = numDeSkuEbay(a && a.sku); if (!n) continue; const l = m.get(n) || []; l.push(a); m.set(n, l); }
    return [...m.entries()].filter(([, l]) => new Set(l.map((a) => a._compte)).size > 1).map(([numero, annonces]) => ({ numero, annonces }));
  }, [items]);
  // (revue du 8 octobre) Retrait automatique allumé : POURQUOI chaque paire
  // « à retirer » n'est pas partie toute seule — la MÊME règle que le passage de
  // la coque (`retraitsEbayAutoPermis`, §11), sur ce que l'écran a lu. Trois
  // états : `null` éteint / rien à retirer · `undefined` lectures en cours ·
  // Map(itemId → raison | 'permis').
  const autoJuge = React.useMemo(() => {
    if (!retraitAuto || !dv.aRetirerEbay.length) return null;
    if (vendusVinted === undefined || toutesLues === undefined) return undefined;
    const { permis, ecartes } = retraitsEbayAutoPermis({ aRetirerEbay: dv.aRetirerEbay, numeros: fiches, vendusVinted, toutesLues: toutesLues === true, comptesBloques: comptesBloquesVinted() });
    const m = new Map();
    for (const e of ecartes) if (e && e.itemId != null) m.set(String(e.itemId), e.raison);
    for (const d of permis) m.set(String(d.annonce.itemId), 'permis');
    return m;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retraitAuto, dv, fiches, vendusVinted, toutesLues, nuage]);
  // Les retraits automatiques dont eBay n'a pas dit l'issue (note de l'appareil).
  const autoIncertains = React.useMemo(() => load('vrm_ebay_auto_incertains', {}) || {}, [retraits, nuage, dv]);
  const numsConnus = React.useMemo(() => new Set(Object.values(fiches).map((f) => cleNum(f && f.numero)).filter(Boolean)), [fiches]);
  const titreDeNum = React.useMemo(() => { const m = new Map(); for (const f of Object.values(fiches)) { const k = cleNum(f && f.numero); if (k && !m.has(k)) m.set(k, (f && f.title) || ''); } return m; }, [fiches]);
  const pris = React.useMemo(() => prisEbay(items), [items]);
  // (9 octobre) Le prix d'achat de chaque paire, par son N° (une seule fiche ⇒
  // sa valeur ; ambigu ⇒ rien n'est dit). Déclaré APRÈS `fiches` (§4.6).
  const buyByNum = React.useMemo(() => load('vinted_buyprice_by_num', {}) || {}, [nuage, items]);
  const achats = React.useMemo(() => achatParNum(fiches, buyByNum), [fiches, buyByNum]);
  // POURQUOI on ne pose pas de règle d'offre sur une annonce : la paire est
  // déjà vendue (toutes plateformes, par le N°), ou en vente sur deux comptes,
  // ou on ne sait pas encore. Elle LIT le verdict de l'écran (§11), elle n'en
  // écrit pas un second. Retirer une règle, elle, reste toujours possible.
  const regleBloquee = (it) => {
    const n = numEbayLu(it && it.sku, it && it.itemId, null, it && it.depuis);
    if (!n) return null;            // pas reliée : la preuve de vente ne s'applique pas (le risque est dit à part)
    const id = String(it.itemId);
    if (dv.aRetirerEbay.some((d) => String(d.annonce && d.annonce.itemId) === id)) return { k: 'vendue', t: tr('ebm.bl.vendueVinted') };
    const ou = ventesConnues.vendus.get(n);
    if (ou) return { k: 'vendue', t: tr('ebm.bl.dejaVendu', { ou }) };
    if (surDeuxComptes.some((d) => d.numero === n)) return { k: 'deux-comptes', t: tr('ebm.bl.deuxComptes') };
    if (ventesConnues.enCours || vendusVinted === undefined) return { k: 'en-cours' };
    if (ventesConnues.pasSu.length || vendusVinted === null) return { k: 'pas-su' };
    return null;
  };
  // L'état local d'une carte : la ligne lue, ou ce qu'un geste vient de poser.
  const surRegle = React.useCallback((cle, entree, prix) => {
    if (entree !== undefined) setReglesLocales((m) => { const n = new Map(m); n.set(cle, entree); return n; });
    if (prix != null && Number.isFinite(Number(prix))) setPrixLocaux((m) => { const n = new Map(m); n.set(cle, Number(prix)); return n; });
  }, []);
  const cleAnnonce = (it) => ((it && it._compte) || 'principal') + ':' + String(it && it.itemId);
  // L'ÉTAT de la règle d'une annonce (`etatRegleOffre`, une fonction pour tout
  // l'écran, §11) — sur le prix connu (relu chez eBay après une 409).
  // Le prix d'une annonce tel que la CARTE l'affiche : relu chez eBay (409
  // « prix-change », changement de prix), sinon celui de la liste. UNE source
  // pour l'état de la règle ET l'aperçu « Une règle pour toutes » (§11).
  const prixDe = (it) => { const cle = cleAnnonce(it); return prixLocaux.has(cle) ? prixLocaux.get(cle) : (it && it.price); };
  const etatDe = (it) => {
    if (regles === undefined) return null;                       // en cours : ni ligne, ni bloc (pas de clignotement)
    const cle = cleAnnonce(it);
    if (absentesEbay.has(cle)) return { etat: 'pas-su', raison: 'pas-sur-ce-compte', risque: false };
    const itP = prixLocaux.has(cle) ? { ...it, price: prixDe(it) } : it;
    const l = reglesLocales.get(cle);
    return l ? etatRegleOffre(itP, new Map([[cle, l]]), null) : etatRegleOffre(itP, regles.map, regles.illisibles);
  };
  // La règle qu'un brouillon a ENVOYÉE avec sa programmation (eBay ne la relit
  // pas avant le départ) — dite comme telle.
  const offreDeProgrammee = (itemId) => offreEnvoyeeProgrammee(brouillons, itemId);
  // Le nom d'un compte eBay, pour les messages (son pseudo, sinon « compte principal »).
  const nomRef = (ref) => nomCompteEbay((Array.isArray(comptesEbay) ? comptesEbay : []).find((c) => c.ref === ref) || comptesRelies.find((c) => c.ref === ref) || {});
  // « Relire chez eBay » (la ligne « pas su » ET le geste groupé, §11) : seules
  // les raisons qui se relisent chez eBay (pas notre propre lecture ratée, pas
  // une autre devise) ; 50 au plus par clic ; compte par compte, par paquets de
  // 20, l'un après l'autre ; un compte qui ne répond pas est NOMMÉ. Tant qu'on
  // ne sait pas quels comptes sont reliés, rien ne part ; si on n'a pas pu le
  // savoir, on le dit — sans déclarer aucun compte « non relié ».
  const relireReglesEnCours = React.useRef(false);
  const relireRegles = async (cibles,forcer=false) => {
    if (relireReglesEnCours.current || comptesStatut === undefined) return;
    if (comptesStatut === null) { setRelectureRegles(tr('ebx.verifierConnexionsEbayRouvre')); return; }
    const aRelire = (cibles || []).filter((it) => forcer || seRelitChezEbay(etatDe(it)));
    if (!aRelire.length) { setRelectureRegles(tr('ebx.relireChezEbayRouvre')); return; }
    relireReglesEnCours.current = true; setRelitRegles(true); setRelectureRegles('');
    const lot = aRelire.slice(0, 50);
    const relies = new Map(comptesRelies.map((c) => [c.ref, c]));
    const parCompte = new Map();
    for (const it of lot) { const ref = it._compte || 'principal'; if (!parCompte.has(ref)) parCompte.set(ref, []); parCompte.get(ref).push(it); }
    const notes = [];
    let ratees = 0;
    // (11 octobre, revue — tour 3) eBay dit, sur sa liste COMPLÈTE, que
    // l'annonce n'est plus en vente sur ce compte (terminée, vendue, déplacée) :
    // un fait mesuré, qui était AVALÉ — la carte restait « en ligne », la ligne
    // du haut « jamais lue », et « Relire » renvoyait la même relecture sans
    // fin. On le dit, la carte le porte, et on relit la LISTE de ce compte.
    const absentes = new Map();   // ref → nombre
    try {
      for (const [ref, liste] of parCompte) {
        if (!relies.has(ref)) { notes.push(tr('ebm.rel.plusConnecte', { compte: nomRef(ref) })); continue; }
        for (let i = 0; i < liste.length; i += 20) {
          const paquet = liste.slice(i, i + 20);
          const { j } = await appelEbay({ action: 'regleoffrelire', itemIds: paquet.map((it) => String(it.itemId)), ...corpsCompteEbay(ref) });
          if (!(j && j.ok && j.lectures && typeof j.lectures === 'object')) { notes.push(tr('ebm.rel.pasRepondu', { compte: nomRef(ref) })); break; }
          // ⚠️⚠️ (11 octobre, revue) Une lecture RATÉE ne remplace pas ce qu'on
          // savait : la route ne la range que sur une place vide, l'écran ne la
          // pose pas non plus par-dessus une règle connue (rien lu ne vaut pas
          // rien). On relit la base juste après, et on DIT combien ont raté.
          for (const [id, l] of Object.entries(j.lectures)) {
            if (l && typeof l === 'object' && l.lu === true) surRegle(ref + ':' + id,l,l.prix);
            else if (l && typeof l === 'object' && l.raison === 'pas-sur-ce-compte') { const k = ref + ':' + id; setAbsentesEbay((x) => { const n = new Set(x); n.add(k); return n; }); absentes.set(ref, (absentes.get(ref) || 0) + 1); }
            else if (l && typeof l === 'object' && (l.raison === 'lecture-ratee' || l.raison === 'pas-su')) ratees++;
          }
        }
      }
      if (ratees) notes.push(tr('ebm.rel.ratees', { n: ratees }));
      for (const [ref, n] of absentes) notes.push(relies.size > 1 ? tr('ebm.rel.absentesCompte', { n, compte: nomRef(ref) }) : tr('ebm.rel.absentes', { n }));
      if (aRelire.length > lot.length) notes.push(tr('ebm.rel.lot', { n: lot.length, total: aRelire.length }));
      // Ce que la base en garde (la route vient de le ranger) ; l'état local,
      // posé à l'instant, prime jusqu'au prochain chargement.
      if (comptesEbay) { const RG = await lireReglesEbay(comptesEbay); setRegles(RG); }
    } finally { relireReglesEnCours.current = false; setRelitRegles(false); setRelectureRegles(notes.join(' ')); }
    // La liste des comptes où eBay ne montre plus une annonce : une synchro
    // (elle la sort d'ici si elle n'y est plus, et relit sa règle si elle y est).
    for (const ref of absentes.keys()) await resync(ref);
  };
  // (6 octobre) Ce que le formulaire de mise en vente doit savoir : la paire est
  // déjà EN VENTE sur eBay, ou déjà PROGRAMMÉE (elle n'était pas vue — une
  // publication immédiate créait une seconde annonce, et la programmée
  // s'ajoutait à son heure). N° → { etat, debut }.
  const dejaSurEbay = React.useMemo(() => carteDejaSurEbay({ pris, programmees, listeProgrammees, paires }), [pris, programmees, listeProgrammees, paires]);
  // (23 octobre, revue) Les annonces eBay EN LIGNE ou PROGRAMMÉES, par
  // identifiant et par N° : une inactive n'est « déjà de nouveau en vente » que
  // sous une AUTRE annonce, et la MÊME annonce vue des deux côtés est « à relire ».
  const surEbayIds = React.useMemo(() => {
    const ids = new Set(), parNum = new Map();
    const ajoute = (x) => {
      if (!x || x.itemId == null) return;
      const id = String(x.itemId); ids.add(id);
      const k = numEbayLu(x.sku, x.itemId, null, x.depuis);
      if (k) { if (!parNum.has(k)) parNum.set(k, new Set()); parNum.get(k).add(id); }
    };
    for (const a of (Array.isArray(items) ? items : [])) ajoute(a);
    for (const x of ((programmees && typeof programmees === 'object' && Array.isArray(programmees.enLigne)) ? programmees.enLigne : [])) ajoute(x);
    for (const p of listeProgrammees) ajoute(p);
    return { ids, parNum };
  }, [items, programmees, listeProgrammees]);
  const surSku = React.useCallback((itemId, sku) => {
    setItems((l) => Array.isArray(l) ? l.map((a) => String(a.itemId) === String(itemId) ? { ...a, sku } : a) : l);
  }, []);
  // Retirer d'eBay une paire VENDUE sur Vinted : sans retour côté eBay, donc
  // une confirmation qui le dit — et le serveur exige `confirme:true` lui aussi.
  const retirer = async (d) => {
    const a = d.annonce;
    const ok = await askConfirm({
      title: tr('ebx.retirerEbay', { v: a.title || a.itemId }),
      desc: tr('ebx.articleVenduAnnonceEbay', { numero: String(d.numero), v: d.ou || 'Vinted' }),
      ok: tr('ebm.ok.retirer'), cancel: tr('rt.annuler'), danger: true,
    });
    if (!ok) return;
    const id = String(a.itemId);
    setRetraits((m) => ({ ...m, [id]: '…' }));
    // (6 octobre) Une réponse sans résultat lisible (coupure, page d'erreur,
    // 504 « incertain ») n'est PAS un refus : l'annonce a pu être terminée.
    const { code, j } = await appelEbay({ action: 'retirer', itemId: id, confirme: true, ...corpsCompteEbay(a._compte) });
    if (j && j.ok) {
      setRetraits((m) => { const n = { ...m }; delete n[id]; return n; });
      setItems((l) => Array.isArray(l) ? l.filter((x) => String(x.itemId) !== id) : l);
      toast(tr('td.eb.retiree', { num: d.numero }), 'ok');
      resync();
    } else if (code === 0 || !j || code === 504 || (j && j.reason === 'incertain')) setRetraits((m) => ({ ...m, [id]: (j && j.error) || tr('ebm.ret.incertain') }));
    else setRetraits((m) => ({ ...m, [id]: (j && j.error) || tr('ebm.ret.refus') }));
  };
  const wrap = (kids) => <div className="vrm-ebay-annonces" style={{ padding: 16, paddingBottom: 24 }}>{!baseKO && partie !== 'terminees' ? <PrevuesEchouees/> : null}{kids}</div>;
  // (14 nov., refonte visible) « Annonces eBay (4) » redisait l'onglet « Annonces » : il reste pour un lecteur
  // d'écran ; le nombre est dans le filtre « Toutes ». La liste commence tout de suite.
  const head = (n, suite = null) => <>{pilules}<h2 className="vrm-sr">{tr('ebx.annoncesEbay', { v: n != null ? ` (${n})` : '' })}</h2>{tete ? <div className="ro-ebay-barre" data-ebay-barre="">{tete}{suite}</div> : null}</>;
  // Le publieur, EN HAUT de l'onglet Annonces (Julien : « poster plus naturel »).
  // Affiché seulement si le compte est relié ; sinon une ligne qui renvoie au
  // compte, jamais un bouton mort.
  // (5 octobre) Un brouillon rouvert s'édite aussi sans connexion : il ne part
  // de toute façon chez eBay qu'au clic, et la route dit alors ce qui manque.
  // ── CE QU'ON VOIT (9 octobre) : le compte choisi en haut, ou tous. ──
  const plusieursComptes = Array.isArray(comptesEbay) && comptesEbay.length >= 2;
  const vueSeule = plusieursComptes && vue !== '*';
  const dansVue = (x) => !vueSeule || dansVueEbay(x, vue);
  // (9 octobre) Le compte où publier / programmer : celui de la vue s'il n'y en
  // a qu'un de choisi, sinon le dernier utilisé (réglage synchronisé), sinon le
  // premier relié. `dejaSurEbay` reste l'union de TOUS les comptes : une paire
  // en vente sur un compte reste bloquée sur l'autre, quelle que soit la vue.
  const [comptePubMemo, setComptePubMemo] = React.useState(() => { const v = load('vrm_ebay_compte_pub', ''); return typeof v === 'string' ? v : ''; });
  React.useEffect(() => onCloudReady(() => setComptePubMemo((v) => v || (() => { const n = load('vrm_ebay_compte_pub', ''); return typeof n === 'string' ? n : ''; })())), []);
  const choisirComptePub = (ref) => { setComptePubMemo(ref); save('vrm_ebay_compte_pub', ref); };
  const comptesPub = comptesRelies.map((c) => ({ ...c, pseudo: c.pseudo || ((Array.isArray(comptesEbay) ? comptesEbay : []).find((x) => x.ref === c.ref) || {}).pseudo || '' }));
  const compteDefautPub = (vueSeule && comptesPub.some((c) => c.ref === vue)) ? vue
    : (comptesPub.some((c) => c.ref === comptePubMemo) ? comptePubMemo : ((comptesPub[0] && comptesPub[0].ref) || 'principal'));
  // (9 déc., lot ebay-import-reussite) « IMPORTER MES ANNONCES VINTED » : ce qui est EN LIGNE sur Vinted, avec un N°,
  // pas encore sur eBay (SKU VRM-{n°}, tous comptes, programmées comprises), pas en brouillon, pas vendue ; son
  // plancher jamais franchi. Tout ce qui n'est pas LU ⇒ « pas su », rien proposé (src/ebay/importVinted.js).
  const [importOuvert, setImportOuvert] = React.useState(false);
  // (29 déc., revue) Le planificateur ou le formulaire (à l'ordinateur) ouvert ⇒ « Publier les prêts » n'est plus plein : un seul plein.
  const [formOrdiOuvert, setFormOrdiOuvert] = React.useState(false);
  const planchersImport = React.useMemo(() => { if (!nuage && !isCloudReady()) return undefined; /* (29 déc., revue) nuage pas prêt : prix mini PAS LUS, jamais « aucun » */ try { return planchersParNum(planchersAPublier(fiches, load('vinted_buyprice_by_num', {}) || {}, null).parNum); } catch (_) { return null; } }, [fiches, nuage]);
  const analyseImport = React.useMemo(() => {
    const ebayLu = (items === undefined || programmees === undefined) ? undefined
      : (Array.isArray(items) && !(illisiblesAnnonces && illisiblesAnnonces.length) && (programmees === 'jamais' || (programmees && typeof programmees === 'object')));
    // (22 déc., ebay-plus-22dec) Le prix du brouillon suit SON choix de prix eBay (même prix · même net · + X %) ; « à chaque
    // fois » ou frais pas lus ⇒ le prix Vinted (un brouillon se relit et se change avant « Publier ») ; plancher : `prixImport`.
    const choixImp = choixPrixEbay(load(MAJORATION_CLE, null), compteDefautPub);
    const modeleImp = modeleFraisEbay({ commandes: commandesDuCompte(commandes, compteDefautPub), marketplace: marcheEbayDeRef(compteDefautPub).marketplace, R: { commandeEbayEngagee: commandeEbayEngageeRegle }, statut: ((comptesPub || []).find((c) => c.ref === compteDefautPub) || {}).type || '' });
    const majorer = (px) => { const r = prixSelonChoix({ choix: choixImp, prixVinted: px, modele: modeleImp, relever: false }); return r.etat === 'ok' ? r.brutC / 100 : px; };
    return annoncesAImporter({
      paires: pairesPretes ? paires : undefined, enLigne, doubles: doublesVinted, ventes: ventesConnues, dejaSurEbay, ebayLu,
      brouillons: brouillons === undefined ? undefined : (brouillons && typeof brouillons === 'object' ? brouillons : null),
      jumelles: jumellesParPhoto(paires, (k) => !!(dejaSurEbay.has(k) && !(dejaSurEbay.get(k) || {}).via)),
      planchers: planchersImport, majorer, cle: cleNum,
    });
  }, [paires, enLigne, doublesVinted, ventesConnues, dejaSurEbay, items, programmees, illisiblesAnnonces, brouillons, planchersImport, compteDefautPub, pairesPretes, commandes]);
  // UN brouillon par annonce cochée (le chemin de « Publier partout » : identité, N°, catégorie retenue ou à compléter).
  // RIEN n'est publié ici : la mise en vente reste « Publier » dans les brouillons, sur SON toucher.
  const creerBrouillonImport = async (el) => {
    let categorie = null;
    try { const f = ficheSite('ebay', el.paire, load('vrm_correspondances', null)); categorie = (f && f.valeurs && f.valeurs.categorie) || null; } catch (_) { categorie = null; }
    const r = await preparerBrouillonPartout(el.paire, { prix: el.prix, titre: el.titre, categorie });
    if (r && r.accepte) return { ok: true, brouillonId: r.brouillonId, deja: !!r.deja };
    const code = (r && r.code) || '';
    const geste = { lecture: 'eimp.geste.lecture', ecriture: 'eimp.geste.ecriture', numero: 'eimp.geste.numero', prix: 'eimp.geste.prix' }[code] || 'eimp.geste.reessaie';
    return { ok: false, raison: code || 'refus', geste: tr(geste) };
  };
  // (27 déc., vers-ebay) Les brouillons déjà créés avec la SEULE couverture (la lecture d'avant) retrouvent toutes les photos de LEUR
  // annonce (par identité). Une fois par brouillon et par ouverture ; ses photos choisies à la main ne changent jamais.
  const reparesRef = React.useRef(new Set());
  React.useEffect(() => {
    if (!pairesPretes || !brouillons || typeof brouillons !== 'object') return;
    const parId = new Map(paires.map((p) => [String(p.id), p]));
    const a = Object.values(brouillons).filter((d) => d && d.id && !reparesRef.current.has(d.id) && photosBrouillonReparees(d, parId.get(String(d.pairId || '')), estPhotoAjoutee));
    if (!a.length) return;
    a.forEach((d) => reparesRef.current.add(d.id));
    const ids = new Set(a.map((d) => d.id));
    modifierBrouillonsEbay((it) => { let n = 0; for (const id of ids) { const l = it[id] && photosBrouillonReparees(it[id], parId.get(String(it[id].pairId || '')), estPhotoAjoutee); if (l) { it[id] = { ...it[id], photos: l, photosTotal: undefined, verif: null }; n++; } } return n ? it : false; })
      .then((w) => { if (w && w.ok && w.items) setBrouillons(w.items); }).catch(() => {});
  }, [paires, pairesPretes, brouillons]);
  // (28 déc., v18-ebay2) ce que « Vinted et eBay différents » compare : SES annonces Vinted (chez lui), SES annonces eBay en ligne.
  const articlesDiff = React.useMemo(() => (pairesPretes && Array.isArray(paires) ? paires.filter((p) => p && p.chezMoi).map((p) => ({ id: p.id, uid: p.uid, num: p.num, titre: p.title, prix: p.prix, photos: p.photosCompletes === true ? p.photos : [], nPhotos: p.nPhotos })) : null), [paires, pairesPretes]);
  const annoncesDiff = React.useMemo(() => (Array.isArray(items) ? items.map((x) => ({ itemId: x.itemId, title: x.title, price: x.price, currency: x.currency, sku: x.sku, depuis: x.depuis, photos: (x.detail && Array.isArray(x.detail.photos)) ? x.detail.photos : null })) : null), [items]);
  const apresImport = async () => { const b = await lireBrouillonsEbay(); if (b) setBrouillons(b); };
  const voirBrouillons = () => { setImportOuvert(false); apresImport();
    // (29 déc., revue) Sous « En ligne », la liste des brouillons n'est pas montée : l'espace eBay passe sur la pilule « Brouillons ».
    if (partie === 'enligne') { try { window.dispatchEvent(new CustomEvent('vrm:ebe-brouillons')); } catch (_) {} }
    setTimeout(() => { try { const n = document.querySelector('[data-ebay-brouillons]'); if (n) n.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, partie === 'enligne' ? 400 : 80); };
  const publier = (connected === true || ouvrirBrouillon)
    ? <EbayPublier paires={paires} onPublie={resync} dejaSurEbay={dejaSurEbay} brouillon={ouvrirBrouillon} onBrouillon={(b) => setBrouillons(b)}
        enLigne={enLigne} vendusVinted={vendusVinted} ventes={ventesConnues}
        comptesPub={comptesPub} compteDefaut={compteDefautPub} onCompte={choisirComptePub} commandes={commandes} planchers={planchersImport} onOuvertOrdi={setFormOrdiOuvert} />
    : connected === false
      ? <div style={{ fontSize: 13, color: E.muted, lineHeight: 1.5, border: `1px solid ${E.border}`, background: E.card, borderRadius: 12, padding: '12px 14px', marginBottom: 14 }}>{tr('ebx.relieAbordCompteEbay')} <b style={{ color: E.text }}>{tr('ebx.compteEbay')}</b>).</div>
      : null; // en cours / pas su : on ne dit rien plutôt qu'une fausse invite
  // ── 3 bis. BROUILLONS · PLANIFICATEUR · PROGRAMMÉES (5 octobre) ────────────
  const brouillonsChoisis = planif && brouillons && typeof brouillons === 'object' ? planif.map((id) => brouillons[id]).filter(Boolean) : [];
  // (6 octobre) Le brouillon redevient un brouillon — UN geste pour « Annuler »
  // de la liste ET « Annuler sa programmation » de l'alerte (nouvel identifiant
  // d'envoi au prochain essai : l'ancien a déjà servi chez eBay).
  const remettreBrouillon = (itemId) => modifierBrouillonsEbay((items0) => { for (const id in items0) { const d = items0[id]; if (d && d.programme && String(d.programme.itemId) === String(itemId)) items0[id] = { ...d, etatBrouillon: 'brouillon', programme: null, uuid: null, verif: null }; } return items0; })
    .then((w) => { if (w && w.ok) setBrouillons(w.items); else { setAnnuleesIci((x) => new Set([...x, String(itemId)])); toast(tr('rea.annul.pasRange'), 'warn'); } return w; })
    .catch(() => { setAnnuleesIci((x) => new Set([...x, String(itemId)])); toast(tr('rea.annul.pasRange'), 'warn'); return { ok: false }; });
  // (16 oct., « premium » au téléphone) La LISTE des annonces est l'information
  // principale de l'écran : la mise en vente reste en haut, les brouillons et les
  // programmées passent SOUS la liste (`outilsSuite`), les notes aussi.
  // (23 octobre, revue) Une FONCTION de ce que l'écran a déjà dit d'une panne
  // (`dits`, les sources de `lignePasSu` et du bloc des règles) : les inactives
  // ne la redisent pas (§7). Appelée là où ces lignes sont calculées.
  // (1er janv. 2027) AU TÉLÉPHONE SANS AUCUNE ANNONCE eBAY — le vendeur qui débute : pas de rangée de cases, donc pas d'entrée « Importer ».
  // Elle se montre alors en entier, avec le nombre prêt ; le bouton du bloc « Aucun brouillon », qui ouvre la MÊME feuille, lui laisse la place.
  const importTelVide = telAnn && connected === true && Array.isArray(items) && !items.some((a) => dansVue(a)) && analyseImport.etat === 'lu'
    && (analyseImport.liste.length > 0 || Number(analyseImport.ecartees['photos-manquent']) > 0);
  const outilsSuite = (dits) => (partie === 'enligne' ? null : <>
    {partie === 'terminees' ? null : <>
    {/* (28 déc., v18-ebay2) Vinted et eBay différents : par identité, une correction par toucher, dans SON sens. */}
    <DifferencesVintedEbay articles={articlesDiff} annonces={annoncesDiff} numDe={numDeAnnonceEbay} cleNum={cleNum} appel={appelEbay}
      corpsDe={(id) => { const it = (Array.isArray(items) ? items : []).find((x) => String(x.itemId) === String(id)); return corpsCompteEbay((it && it._compte) || compteDefautPub); }}
      envoyeesDe={(id) => { const d = brouillons && typeof brouillons === 'object' ? Object.values(brouillons).find((x) => x && x.programme && String(x.programme.itemId) === String(id)) : null; return d && Array.isArray(d.photos) ? d.photos : null; }} />
    <BlocStockEbay annonces={Array.isArray(items) ? items : null} />
    <EbayBrouillons brouillons={brouillons} connected={connected} paires={paires} vue={vueSeule ? vue : '*'} comptesPub={comptesPub}
      ventes={ventesConnues} dejaSurEbay={dejaSurEbay} vendusVinted={vendusVinted}
      autrePlein={!!(planif && brouillonsChoisis.length) || formOrdiOuvert}
      planchers={planchersImport} compteDefaut={compteDefautPub} onPublie={() => resync()} onImporter={importTelVide ? null : () => setImportOuvert(true)}
      onModifier={(d, ancre) => { setOuvrirBrouillon({ ...d }); if (ancre) setTimeout(() => { try { const n = document.querySelector(`[data-ebay-bloc="${ancre}"]`); if (n) n.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, 350); }}
      onPlanifier={(ids) => setPlanif(ids)}
      onBrouillons={(b) => setBrouillons(b)} />
    {planif && brouillonsChoisis.length > 0 && (
      <EbayPlanificateur key={planif.join(',')} brouillons={brouillonsChoisis}
        comptesPub={comptesPub} compteDefaut={compteDefautPub} onCompte={choisirComptePub}
        annoncesEbay={Array.isArray(items) ? items : null} dejaSurEbay={dejaSurEbay}
        programmees={programmees && typeof programmees === 'object' ? listeProgrammees : (programmees === 'jamais' ? [] : null)}
        ventes={ventesConnues} planchers={planchersImport}
        onFermer={() => setPlanif(null)}
        onBrouillons={(b) => setBrouillons(b)}
        onFini={() => relireProgrammees()} />
    )}
    <EbayProgrammees enLecture={progEnLecture || connected === undefined} programmees={programmees} brouillons={brouillons} vue={vueSeule ? vue : '*'} comptesEbay={comptesEbay}
      onRelire={() => relireProgrammees()}
      onAnnule={(itemId) => {
        setProgrammees((p) => (p && typeof p === 'object' ? { ...p, items: (p.items || []).filter((x) => String(x.itemId) !== itemId) } : p));
        remettreBrouillon(itemId);
      }} />
    </>}
    {/* (23 octobre) Les annonces terminées SANS vente — lecture seule. */}
    {partie === 'brouillons' ? null : <EbayInactives comptesEbay={comptesEbay} tick={inactivesTick} vue={vueSeule ? vue : '*'} connected={connected}
      ventes={ventesConnues} dejaSurEbay={dejaSurEbay} surEbay={surEbayIds} annoncesLuesA={annoncesLuesA} dejaDit={dits}
      paires={paires} enLigne={enLigne} onSku={setInactivesSku} onRelance={() => { resync(); }}
      retraitsAuto={Array.isArray(journalAuto) ? new Map(journalAuto.filter((x) => x && x.itemId != null).map((x) => [String(x.itemId), x])) : null} />}
  </>);
  // (16 octobre, revue) « Vendre une paire » vient EN PREMIER, avant les
  // alertes : c'est le geste qu'on vient faire ici. `outils` ne garde que la suite.
  // Annuler la programmation d'une paire vendue sur Vinted : la réponse d'eBay
  // est dite telle quelle (l'annulation par l'API n'est pas garantie).
  const annulerVendue = async (d) => {
    const a = d.annonce; const id = String(a.itemId);
    const t = Date.parse(a.debut || '');
    const ok = await askConfirm({
      title: tr('ebx.annulerMiseLigneEbay', { numero: String(d.numero) }),
      desc: (Number.isFinite(t) ? tr('ebm.annul.vendueLe', { ou: d.ou || 'Vinted', quand: quandParisTexte(t) }) : tr('ebm.annul.vendueBientot', { ou: d.ou || 'Vinted' })) + '\n\n' + tr('ebm.annul.demande'),
      ok: tr('ebm.ok.annulation'), cancel: 'Non', danger: true,
    });
    if (!ok) return;
    setAnnulations((m) => ({ ...m, [id]: '…' }));
    const { code, j } = await appelEbay({ action: 'deprogrammer', itemId: id, confirme: true, ...corpsCompteEbay(a._compte) });
    if (j && j.ok) {
      setAnnulations((m) => { const n = { ...m }; delete n[id]; return n; });
      setProgrammees((p) => (p && typeof p === 'object' ? { ...p, items: (p.items || []).filter((x) => String(x.itemId) !== id) } : p));
      // Sans ça, le brouillon « programmee » la remettait aussitôt dans la
      // liste — et l'alerte revenait, pour une chose qui n'existe plus.
      remettreBrouillon(id);
      toast(tr('td.eb.programmationAnnulee', { num: d.numero }), 'ok');
    } else setAnnulations((m) => ({ ...m, [id]: code === 0 || !j || code === 504 || (j && j.reason === 'incertain') ? tr('ebm.annul.incertain') : tr('ebm.ebayRepondu', { m: (j && j.error) || tr('ebm.refus') }) + ' ' + tr('ebm.annul.sellerHub') }));
  };
  const bloc = (bord) => ({ background: E.card, border: `1px solid ${bord || E.border}`, borderRadius: 14, padding: '12px 14px', marginBottom: 12 });
  const lienE = { flexShrink: 0, border: `1px solid ${E.border}`, borderRadius: 12, padding: '7px 11px', fontSize: 13, fontWeight: 700, color: E.text, background: 'transparent', textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' };
  const euroE = (v) => { const n = Number(v); return isFinite(n) ? n.toFixed(2).replace('.', ',') + '\u00a0€' : ''; };
  // ── CE QU'ON VOIT : le compte choisi, ou tous (9 octobre). Les alertes sont
  //    CALCULÉES sur tous les comptes (`dv`) ; on n'en montre ici que celles du
  //    compte affiché — et celles des autres comptes sont COMPTÉES, une ligne :
  //    une alerte qui disparaît sans un mot se lirait « réglé ». ────────────
  const dvVue = {
    aAnnulerEbay: dv.aAnnulerEbay.filter((d) => dansVue(d.annonce)),
    aRetirerEbay: dv.aRetirerEbay.filter((d) => dansVue(d.annonce)),
    aRetirerEbayAilleurs: (dv.aRetirerEbayAilleurs || []).filter((d) => dansVue(d.annonce)),
    // ⚠️ (29 déc., Julien : « Arrête de faire du lien entre eBay et Vinted ») « À retirer de Vinted » (avec « Ouvrir sur Vinted ») est un geste
    // VINTED : il ne se montre plus sur un écran eBay (la règle « vendue ailleurs ⇒ retirée partout » garde sa feuille côté Vinted).
    aRetirerVinted: [],
    nonReliees: dv.nonReliees.filter((a) => dansVue(a)),
  };
  const deuxComptesVue = surDeuxComptes.filter((d) => d.annonces.some((a) => dansVue(a)));
  const alertesAilleurs = (dv.aAnnulerEbay.length - dvVue.aAnnulerEbay.length) + (dv.aRetirerEbay.length - dvVue.aRetirerEbay.length) + ((dv.aRetirerEbayAilleurs || []).length - dvVue.aRetirerEbayAilleurs.length) + (surDeuxComptes.length - deuxComptesVue.length);
  // Le compte d'une ligne, dit seulement quand la vue en MÉLANGE plusieurs (§7).
  const surCompte = (x) => (plusieursComptes && !vueSeule && x && x._compte) ? ` · ${nomCompteEbay(comptesEbay.find((c) => c.ref === x._compte) || { pseudo: x._pseudo })}` : '';
  // ── 1. ANTI DOUBLE VENTE — EN PREMIER, c'est le seul geste urgent ─────────
  const alertes = (<>
    {vueSeule && alertesAilleurs > 0 && (
      <div data-ebay-alertes-ailleurs={alertesAilleurs} style={{ ...bloc(E.warn), fontSize: 13, color: E.text, lineHeight: 1.5 }}>
        ⚠️ {tr('ebm.dv.ailleurs', { n: alertesAilleurs })}{' '}
        <Pourquoi>{tr('ebx.venduAilleursEncoreVente', { n: alertesAilleurs })}</Pourquoi>
      </div>
    )}
    {deuxComptesVue.length > 0 && (
      <div data-ebay-deux-comptes={deuxComptesVue.length} style={bloc(E.warn)}>
        <div style={{ fontSize: 15, fontWeight: 700, color: E.text }}>{tr('ebm.dv.deuxComptes', { n: deuxComptesVue.length })} <Pourquoi>{tr('ebx.deuxAcheteursPossiblesArticle')}</Pourquoi></div>
        {deuxComptesVue.map((d) => (
          <div key={d.numero} data-ebay-deux-comptes-paire={d.numero} style={{ padding: '8px 0', borderTop: `1px solid ${E.border}` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: E.text }}>N°{'\u00a0'}{d.numero} · {d.annonces[0].title || d.annonces[0].itemId}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 5 }}>
              {d.annonces.map((a) => <a key={a._compte + a.itemId} href={a.url || lienItemEbay(a.itemId, a._compte)} target="_blank" rel="noreferrer" data-ebay-deux-comptes-annonce={a._compte} style={lienE}>{nomCompteEbay((comptesEbay || []).find((c) => c.ref === a._compte) || { pseudo: a._pseudo })} ↗</a>)}
            </div>
          </div>
        ))}
      </div>
    )}
    {/* (5 octobre) PROGRAMMÉE sur eBay, VENDUE sur Vinted : eBay la mettra en
        ligne à l'heure dite si personne ne l'arrête. Identité par SKU (§5). */}
    {dvVue.aAnnulerEbay.length > 0 && (
      <div data-ebay-a-annuler={dvVue.aAnnulerEbay.length} style={bloc(E.warn)}>
        <div style={{ fontSize: 15, fontWeight: 700, color: E.text }}>{tr('ebx.articleVenduProgrammeEbay', { n: dvVue.aAnnulerEbay.length, v2: ouVenduesTexte(dvVue.aAnnulerEbay) })}</div>
        <Pourquoi>{tr('ebx.sinonEbayMettraVente', { n: dvVue.aAnnulerEbay.length })}</Pourquoi>
        {dvVue.aAnnulerEbay.map((d) => {
          const id = String(d.annonce.itemId); const etat = annulations[id]; const t = Date.parse(d.annonce.debut || '');
          return (
            <div key={id} data-ebay-a-annuler-paire={d.numero} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${E.border}`, flexWrap: 'wrap' }}>
              <PhotoVente src={d.annonce.photo} size={44} />
              <div style={{ flex: '1 1 150px', minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>N°{'\u00a0'}{d.numero} · {d.annonce.title || id}</div>
                <div data-ebay-a-annuler-ou={d.ou || 'Vinted'} style={{ fontSize: 11, color: E.muted }}>{d.ou || 'Vinted'} {tr('ebx.vendueEbayProgrammee')}{Number.isFinite(t) ? ' ' + tr('ebx.texte10', { v: quandParisTexte(t) }) : ''}{surCompte(d.annonce)}{(() => { const o = offreDeProgrammee(id); return o != null ? <span data-ebay-a-annuler-offre={o.toFixed(2)} style={{ color: E.warn }}>{' '}{tr('ebx.partRegleOffre', { eurEbay: eurEbay(o) })}</span> : null; })()}</div>
                {etat && etat !== '…' && <div style={{ fontSize: 11, color: E.warn, marginTop: 2 }}>{etat} <a href={SELLER_HUB_PROGRAMMEES} target="_blank" rel="noreferrer" style={{ color: E.accentSoft, fontWeight: 700 }}>{tr('ebx.sellerHub')}</a></div>}
              </div>
              <button type="button" data-annuler-ebay={id} disabled={etat === '…'} onClick={() => annulerVendue(d)} style={{ ...lienE, opacity: etat === '…' ? 0.6 : 1 }}>{etat === '…' ? tr('ebx.demandeEbay') : tr('ebx.annulerProgrammation')}</button>
            </div>
          );
        })}
      </div>
    )}
    {dvVue.aRetirerEbay.length > 0 && (
      <div data-ebay-a-retirer={dvVue.aRetirerEbay.length} data-cible="doublon:ebay" style={bloc(E.warn)}>
        <div style={{ fontSize: 15, fontWeight: 700, color: E.text }}>{tr('ebm.dv.retirer', { n: dvVue.aRetirerEbay.length })} <Pourquoi>{tr('ebx.retireEbaySinonQuelqu', { n: dvVue.aRetirerEbay.length })}</Pourquoi></div>
        {(() => {
          // Retrait automatique allumé : la raison commune à TOUTES les lignes se
          // dit une fois (§7) ; une raison qui distingue se dit sur sa ligne.
          if (!(autoJuge instanceof Map)) return null;
          const rs = dvVue.aRetirerEbay.map((d) => autoJuge.get(String(d.annonce.itemId)) || '');
          const r0 = rs[0];
          if (!(rs.length > 1 && r0 && r0 !== 'permis' && rs.every((x) => x === r0) && RAISON_RETRAIT_AUTO[r0])) return null;
          return <div data-ebay-auto-raison-commune={r0} style={{ fontSize: 12, color: E.muted, lineHeight: 1.45, margin: '0 0 4px' }}>{tr('ebx.retraitAutomatiqueRetire', { n: rs.length, v2: tr(RAISON_RETRAIT_AUTO[r0]) })}</div>;
        })()}
        {dvVue.aRetirerEbay.map((d, _i, tous) => {
          const id = String(d.annonce.itemId); const etat = retraits[id];
          const raison = autoJuge instanceof Map ? (autoJuge.get(id) || '') : null;
          const commune = autoJuge instanceof Map && tous.length > 1 && tous.every((x) => (autoJuge.get(String(x.annonce.itemId)) || '') === raison);
          const inc = autoIncertains && autoIncertains[id];
          return (
            <div key={id} data-ebay-doublon={d.numero} data-cible={attrCible(['doublon', 'ebay', d.numero])} data-ebay-compte={d.annonce._compte || ''} {...(raison != null ? { 'data-ebay-auto-raison': raison } : {})} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${E.border}`, flexWrap: 'wrap' }}>
              <PhotoVente src={d.annonce.photo} size={44} />
              <div style={{ flex: '1 1 150px', minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>N°{'\u00a0'}{d.numero} · {d.annonce.title || id}</div>
                <div style={{ fontSize: 11, color: E.muted }}>{tr('ebx.vintedVendueEbayEncore')}{d.annonce.price ? ' ' + tr('rea.aPrix', { prix: euroE(d.annonce.price) }) : ''}{surCompte(d.annonce)}{(() => { const k = regleEngage(etatDe(d.annonce)); return k ? <span data-ebay-doublon-regle={id} data-ebay-doublon-regle-k={k} style={{ color: E.warn, fontWeight: 700 }}>{k === 'oui' ? ' ' + tr('ebx.regleOffreEbayPeut') : ' ' + tr('ebx.peutEtreRegleOffre')}</span> : null; })()}</div>
                {raison && raison !== 'permis' && !commune && RAISON_RETRAIT_AUTO[raison] && <div data-ebay-auto-raison-texte={raison} style={{ fontSize: 11, color: E.muted, marginTop: 2 }}>{tr('ebx.retireeTouteSeule', { v: tr(RAISON_RETRAIT_AUTO[raison]) })}</div>}
                {inc && <div data-ebay-auto-incertain={id} style={{ fontSize: 11, color: E.warn, marginTop: 2 }}>{tr('ebx.retraitAutoSansReponse', { v: new Date(inc.at).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris' }) })}</div>}
                {etat && etat !== '…' && <div data-ebay-retrait-erreur={id} style={{ fontSize: 11, color: E.warn, marginTop: 2 }}>{etat}</div>}
              </div>
              <button type="button" data-retirer-ebay={id} disabled={etat === '…'} onClick={() => retirer(d)} style={{ ...lienE, opacity: etat === '…' ? 0.6 : 1 }}>{etat === '…' ? tr('rpg.etat.encours.vestiaire') : tr('ebx.retirerEbay2')}</button>
            </div>
          );
        })}
      </div>
    )}
    {dvVue.aRetirerEbayAilleurs.length > 0 && (
      <div data-ebay-a-retirer-ailleurs={dvVue.aRetirerEbayAilleurs.length} data-cible="doublon:ebay" style={bloc(E.warn)}>
        <div style={{ fontSize: 15, fontWeight: 700, color: E.text }}>{tr('ebm.dv.retirerAilleurs', { n: dvVue.aRetirerEbayAilleurs.length, ou: ouVenduesTexte(dvVue.aRetirerEbayAilleurs) })} <Pourquoi>{tr('ebx.retireEbaySinonQuelqu2', { n: dvVue.aRetirerEbayAilleurs.length })}</Pourquoi></div>
        {dvVue.aRetirerEbayAilleurs.map((d) => {
          const id = String(d.annonce.itemId); const etat = retraits[id];
          return (
            <div key={id} data-ebay-doublon-ailleurs={d.numero} data-cible={attrCible(['doublon', 'ebay', d.numero])} data-ebay-ailleurs-ou={d.ou} data-ebay-compte={d.annonce._compte || ''} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${E.border}`, flexWrap: 'wrap' }}>
              <PhotoVente src={d.annonce.photo} size={44} />
              <div style={{ flex: '1 1 150px', minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>N°{'\u00a0'}{d.numero} · {d.annonce.title || id}</div>
                <div style={{ fontSize: 11, color: E.muted }}>{d.ou} {tr('ebx.vendueEbayEncoreVente')}{d.annonce.price ? ' ' + tr('rea.aPrix', { prix: euroE(d.annonce.price) }) : ''}{surCompte(d.annonce)}{(() => { const k = regleEngage(etatDe(d.annonce)); return k ? <span data-ebay-ailleurs-regle={id} style={{ color: E.warn, fontWeight: 700 }}>{k === 'oui' ? ' ' + tr('ebx.regleOffreEbayPeut') : ' ' + tr('ebx.peutEtreRegleOffre')}</span> : null; })()}</div>
                {etat && etat !== '…' && <div data-ebay-retrait-erreur={id} style={{ fontSize: 11, color: E.warn, marginTop: 2 }}>{etat}</div>}
              </div>
              <button type="button" data-retirer-ebay-ailleurs={id} disabled={etat === '…'} onClick={() => retirer(d)} style={{ ...lienE, opacity: etat === '…' ? 0.6 : 1 }}>{etat === '…' ? tr('rpg.etat.encours.vestiaire') : tr('ebx.retirerEbay2')}</button>
            </div>
          );
        })}
      </div>
    )}
    {dvVue.aRetirerVinted.length > 0 && (
      <div data-ebay-retirer-vinted={dvVue.aRetirerVinted.length} style={bloc(E.warn)}>
        <div style={{ fontSize: 15, fontWeight: 700, color: E.text }}>{tr('ebm.dv.retirerVinted', { n: dvVue.aRetirerVinted.length })} <Pourquoi>{tr('ebx.sinonQuelquPeutAcheter')}</Pourquoi></div>
        {dvVue.aRetirerVinted.map((d, i) => (
          <div key={String((d.commande && d.commande.orderId) || i) + d.numero} data-ebay-vendue={d.numero} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${E.border}`, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 150px', minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: E.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>N°{'\u00a0'}{d.numero} · {(d.ligne && d.ligne.title) || titreDeNum.get(d.numero) || ''}</div>
              <div style={{ fontSize: 11, color: E.muted }}>
                eBay : {String((d.commande && d.commande.orderPaymentStatus) || '').toUpperCase() === 'PAID' ? tr('compta.payee') : tr('ebx.acheteePaiementAttente')}
                {d.vendueVinted.length > 0 && <span style={{ color: E.warn, fontWeight: 700 }}> {tr('ebx.vendueAussiVintedDeux')}</span>}
              </div>
            </div>
            {d.surVinted[0] && <a href={'https://www.vinted.fr/items/' + d.surVinted[0]} target="_blank" rel="noreferrer" style={lienE}>{tr('ebx.ouvrirVinted')}</a>}
          </div>
        ))}
      </div>
    )}
  </>);
  // Retrait automatique (proposition 8) — éteint par défaut, son choix. DÉMOTÉ
  // sous la liste (26 oct., Julien : « ça part dans tous les sens ») : c'est un
  // réglage, pas une action du moment. L'état se dit d'abord, en un mot, et ce
  // qu'il fait EN SON NOM ; tant que le nuage n'a pas répondu, on ne dit ni
  // « allumé » ni « éteint » (sur un appareil neuf, « éteint » serait un faux).
  // (6 nov., v36-visuel — Julien : « Retrait automatique : ALLUMÉ » en paragraphe de
  // 9 lignes avec « Éteindre ») UNE RANGÉE d'iOS : l'icône, le nom, l'état en un
  // mot (+ ce qui a été retiré en son nom), un « ⓘ » qui dit ce qu'il fait en son
  // nom, l'INTERRUPTEUR. Allumer garde sa confirmation (`basculerRetraitAuto`) ;
  // tant que le nuage n'a pas répondu, ni « allumé » ni « éteint » (« … »).
  const etatAuto = !reglageAutoLu ? 'pas-lu' : retraitAuto ? 'allume' : 'eteint';
  const reglageAuto = (
    <RangeeIos data-ebay-retrait-auto={etatAuto} icone={<Icon name="trash" size={17}/>} titre={tr('td.t.retraitAutomatique')}
      detail={<><span data-ebay-retrait-etat={etatAuto}>{!reglageAutoLu ? '…' : retraitAuto ? tr('auto.e.on') : tr('auto.e.off')}</span>{Array.isArray(journalAuto) && journalAuto.length > 0 ? ' · ' + tr('ebm.auto.retirees', { n: journalAuto.length }) : ''}</>}
      apres={<Pourquoi label={tr('td.retraitAutomatique')} titre={tr('td.t.retraitAutomatiqueDEbay')}>
        <div data-ebay-retrait-auto-regle>{!reglageAutoLu
          ? tr('ebx.relisReglage')
          : retraitAuto
            ? tr('ebx.vrmRetireToutSeul')
            : tr('ebx.vrmMontreArticlesRetirer')}</div>
        {Array.isArray(journalAuto) && journalAuto.length > 0 && (
          <div data-ebay-retraits-faits={journalAuto.length} style={{ marginTop: 12, color: E.muted, fontSize: 15 }}>
            {tr('ebx.retireesNom')} {journalAuto.slice(0, 5).map((x) => `${x.sku || x.itemId}${x.titre ? ' · ' + x.titre : ''} (${new Date(x.at).toLocaleDateString(localeCourante(), { timeZone: 'Europe/Paris' })})`).join(' — ')}{journalAuto.length > 5 ? ' ' + tr('ebx.autre', { n: journalAuto.length - 5 }) : ''}
          </div>
        )}
        {journalAuto === null && retraitAuto && <div style={{ marginTop: 12, color: E.muted, fontSize: 15 }}>{tr('ebx.relireRetraitsFaitsNom')}</div>}
      </Pourquoi>}
      interrupteur={{ on: reglageAutoLu ? retraitAuto : null, onChange: () => basculerRetraitAuto(), disabled: !reglageAutoLu, label: tr('ebx.retraitAutomatiqueEbay'), attrs: { 'data-ebay-retrait-auto-bouton': '' } }} />
  );
  // (24 déc., ebay-p0) « En rupture de stock » d'eBay, LUE par compte relié, activée en un toucher confirmé (src/ebay/RuptureEbay.jsx) :
  // sans elle, une vente ailleurs TERMINE l'annonce eBay ; avec elle, l'annonce est mise en pause.
  const rangeesRupture = Array.isArray(comptesEbay) && comptesEbay.some((c) => c && !c.implicite)
    ? <RuptureEbay comptes={comptesEbay.filter((c) => c && !c.implicite).map((c) => ({ ref: c.ref, nom: nomCompteEbay(c) }))} appel={appelEbay} corpsCompte={corpsCompteEbay} confirmer={askConfirm}/> : null;
  // (30 nov., ebay-publication-complete) VENDUE AILLEURS ⇒ RETIRÉE D'eBAY, VISIBLE : les 7 derniers jours, ce qui a été
  // retiré (par l'app ou par le serveur, « ✓ ») et ce qui n'a pas pu l'être (la raison, le geste). Un échec suivi d'un
  // retrait du même N° ne se montre plus. Pas su ⇒ rien (jamais « aucun »).
  const retraitsVisibles = (() => {
    const depuis = Date.now() - 7 * 86400000;
    const faits = Array.isArray(journalAuto) ? journalAuto.filter((x) => x && Number(x.at) >= depuis) : [];
    const numsFaits = new Set(faits.map((x) => numDeSkuEbay(x.sku)).filter(Boolean));
    const ratés = Array.isArray(echecsRetrait) ? echecsRetrait.filter((x) => x && Number(x.at) >= depuis && !numsFaits.has(cleNum(x.numero))) : [];
    if (!faits.length && !ratés.length) return null;
    return (
      <GroupeIos titre={tr('ebpub.retrait.titre')} data-ebay-retraits-visibles={faits.length + ':' + ratés.length}>
        {faits.slice(0, 8).map((x) => (
          <RangeeIos key={'f' + x.itemId + x.at} data-ebay-retrait-fait={x.par === 'serveur' ? 'serveur' : 'app'} icone={<Icon name="check" size={17}/>}
            titre={tr('ebpub.retrait.fait', { n: numDeSkuEbay(x.sku) || x.itemId, titre: x.titre || '' })}
            detail={tr(x.par === 'serveur' ? 'ebpub.retrait.faitServeur' : 'ebpub.retrait.faitApp', { ou: x.ou || 'Vinted', date: dateTr(x.at) })} />
        ))}
        {ratés.slice(0, 8).map((x) => { const v = echecVisible(x); return (
          <RangeeIos key={'e' + x.numero + (x.itemId || '') + x.raison} data-ebay-retrait-echec={x.raison} icone={<Icon name="alert" size={17}/>}
            titre={tr(v.cle, v.vars)} detail={tr(v.geste, v.vars)} />
        ); })}
      </GroupeIos>
    );
  })();
  // ── 2. CE QUI N'A PAS PU ÊTRE LU, DIT UNE FOIS (§7) ────────────────────────
  // « Pas su » ne vaut pas « rien à retirer » : sans les ventes Vinted, une
  // paire vendue là-bas reste ici sans alerte — on le dit, avec ce que ça empêche.
  const relieesEbay = Array.isArray(items) && items.some((a) => a && numDeSkuEbay(a.sku));
  const skuCommandes = Array.isArray(commandes) && commandes.some((o) => o && Array.isArray(o.lineItems) && o.lineItems.some((li) => li && numDeSkuEbay(li.sku)));
  // (6 octobre) + les programmées : une paire vendue sur Leboncoin (ou Vinted)
  // et programmée ici ne lève l'alerte que si ses ventes ont été lues.
  const progReliees = listeProgrammees.some((p) => p && numDeSkuEbay(p.sku));
  const lbcPasSu = progReliees && (ventesLbc === null || ventesConnues.pasSu.includes('tes annonces Leboncoin'));
  // (revue du 11 octobre) Les ventes d'AUTRES comptes illisibles : la preuve
  // tient (elle ne dépend pas d'eux), mais la ligne « pas encore reliées » ne
  // peut pas être écrite — on nomme les comptes et ce que ça empêche, sinon
  // l'écran d'une panne est celui où tout est relié (§4.1).
  const nomCompte = (u) => { const a = (Array.isArray(comptes) ? comptes : []).find((x) => String(x && x.vinted_user_id) === String(u)); return (a && a.login) || `#${u}`; };
  const ventesKO = (relieesEbay || progReliees) && vendusVinted instanceof Set && sansPreuve === null && Array.isArray(sansPreuveKO) && sansPreuveKO.length
    ? sansPreuveKO.map(nomCompte) : [];
  const pasSu = [
    (relieesEbay || progReliees) && vendusVinted === null && 'tes ventes Vinted',
    ventesKO.length > 0 && `les ventes Vinted de ${ventesKO.join(', ')}`,
    commandes === null && 'tes ventes eBay',
    lbcPasSu && 'tes ventes Leboncoin',
    skuCommandes && enLigne === null && 'tes annonces Vinted',
  ].filter(Boolean);
  const effets = [
    (relieesEbay || progReliees) && vendusVinted === null && tr('ebm.eff.parti'),
    ventesKO.length > 0 && tr(ventesKO.length > 1 ? 'ebm.eff.reliees' : 'ebm.eff.reliees1'),
    lbcPasSu && tr('ebm.eff.lbc'),
    (commandes === null || (skuCommandes && enLigne === null)) && tr('ebm.eff.vinted'),
  ].filter(Boolean);
  const ligneComptesIllisibles = illisiblesAnnonces.filter((c) => dansVue({ _compte: c.ref })).length > 0 && (
    <div data-ebay-annonces-illisibles={illisiblesAnnonces.length} style={{ ...bloc(E.warn), fontSize: 13, color: E.text, lineHeight: 1.5 }}>
      {tr('ebx.annonces4')} {illisiblesAnnonces.map(nomCompteEbay).join(', ')} {tr('ebx.luesRouvreEcranMoment')}{' '}
      <Pourquoi>{tr(illisiblesAnnonces.length > 1 ? 'ebm.ill.pourquoiN' : 'ebm.ill.pourquoi1', { comptes: illisiblesAnnonces.map(nomCompteEbay).join(', ') })}</Pourquoi>
    </div>
  );
  // ⚠️ (10 déc. fin d'après-midi — coordinateur : « supprimer l'avertissement Vinted dans l'espace eBay, une ligne d'état discrète au
  // plus, absente pour un vendeur eBay seul ») DANS L'ONGLET eBAY (`partie` posée) : UNE ligne grise courte ; ce qui parle de Vinted
  // ne paraît pas quand le vendeur n'a AUCUN compte Vinted (VRM eBay seul) ; la phrase entière reste sur l'écran Annonces · eBay.
  const sansVinted = !(Array.isArray(comptes) && comptes.length);
  const pasSuOnglet = pasSu.filter((x) => !(sansVinted && /Vinted/.test(x)));
  const lignePasSuOnglet = pasSuOnglet.length > 0 ? <p className="vrm-ebe-etat" role="status" data-ebay-pas-su={pasSuOnglet.length} data-ebe-etat-ligne="">{tr(pasSuOnglet.every((x) => /Vinted/.test(x)) ? 'ebe.passu.vinted' : 'ebe.passu.autres')}</p> : null;
  const lignePasSu = partie ? lignePasSuOnglet : pasSu.length > 0 && (
    // (28 déc., revue) ≈ 30 mots à l'écran ⇒ une phrase courte, la phrase entière sous « Pourquoi ? » (rien de retiré).
    <div data-ebay-pas-su={pasSu.length} style={{ ...bloc(E.warn), fontSize: 13, color: E.text, lineHeight: 1.5 }}>
      <span data-ebay-pas-su-court="">{tr(pasSu.every((x) => /Vinted/.test(x)) ? 'ebe.passu.vinted' : 'ebe.passu.autres')}</span>{' '}
      <Pourquoi ecrit label={tr('ebq.pourquoi')}>{tr('ebm.lignePasSu', { quoi: listePasSu(pasSu), effets: effets.join(tr('ebm.etSep')) }).replace(/^⚠️\s*/u, '')}</Pourquoi>
    </div>
  );
  // ── 2 bis. LES VENTES VINTED QUE L'ANTI DOUBLE VENTE NE VOIT PAS (11 octobre)
  // Une vente EN COURS (à poster, en route) qu'aucune preuve ne relie à son
  // annonce — ni transaction rangée, ni bordereau. Si sa paire est aussi en
  // vente ici, VRM ne peut pas le dire : c'était la N°553 du 10 octobre. Dit UNE
  // fois (§7), chaque compte NOMMÉ (le geste se fait compte par compte), et le
  // geste suit l'extension de CE navigateur (`extSait`, trois états) — jamais
  // la promesse qu'elle le fera si elle ne sait pas le faire.
  // ⚠️ (29 déc., Julien : « je ne veux pas voir les annonces de Vinted sur eBay ») Ces ventes sont des ventes VINTED (titre, compte Vinted,
  // lien vinted.fr) : plus jamais listées sur eBay · Annonces. La règle reste lue (le calcul est intact) ; rien ne s'en montre ici.
  const nSansPreuve = 0;   // avant : (relieesEbay || progReliees) && Array.isArray(sansPreuve) ? sansPreuve.length : 0
  const ligneSansPreuve = nSansPreuve > 0 && (() => {
    const parCompte = new Map();
    for (const v of sansPreuve) parCompte.set(v.uid, (parCompte.get(v.uid) || 0) + 1);
    const nom = nomCompte;
    const noms = [...parCompte.entries()].map(([u, n]) => parCompte.size > 1 ? `${nom(u)} (${n})` : nom(u));
    const un = nSansPreuve === 1, ce = parCompte.size === 1 ? tr('ebm.pv.ceCompte') : tr('ebm.pv.chacun');
    const cap = extSait('preuves');
    // ⚠️⚠️ (revue du 11 octobre) « ELLE LIT TOUTE SEULE » N'EST VRAI QUE SI ELLE
    //    PEUT ÉCRIRE : sans session VRM, la visite s'arrête avant de lire quoi que
    //    ce soit (`visite_sans_session`, prouvé dans le vm). La promesse ne se fait
    //    qu'à une extension connectée à CE compte VRM, ici, sur un ordinateur — la
    //    même règle que les annonces à confirmer (`connexionExtensionVrm`, §11) ;
    //    sinon on dit ce qui bloque, avec la phrase de l'indicateur
    //    (`raisonExtGlobale`) : une voix, pas deux.
    const ailleurs = cap === 'absente' || sansSouris;
    const blocage = cap === 'ok' && !ailleurs ? raisonExtGlobale(false, { cap: 'preuves', role: tr('ebm.pv.role') }) : null;
    const promet = cap === 'ok' && !ailleurs && !blocage && connexionExtensionVrm() === 'ok';
    // Une ligne a son bouton « Générer le bordereau » seulement si elle est à
    // poster, SANS bordereau déjà rangé (un bordereau capté au téléchargement ne
    // porte pas l'annonce : « Générer » répondrait « déjà fait » et ne relierait
    // rien — l'écran Ventes, lui, dit « prêt à imprimer », §11), et sur un
    // ordinateur (au doigt, un bouton grisé n'explique rien).
    // ⚠️ Relecture croisée de la 5.174 : « ou génère son bordereau (bouton
    //    ci-dessous) » s'écrivait au-dessus d'un bouton GRISÉ — deux extensions
    //    (« je n'en envoie aucune » dans le même paragraphe), code périmé, autre
    //    compte VRM, pas connectée, et sa 5.164 d'aujourd'hui. Le bouton ne sert
    //    ici qu'à RELIER la vente : il n'est monté — et proposé — que si
    //    l'extension de ce navigateur peut recevoir la commande (la règle de
    //    l'indicateur, `raisonExtGlobale`, §11). Sinon : ouvrir la vente sur
    //    vinted.fr, et le bouton reste sur l'écran Ventes (grisé, avec sa raison).
    const commandePossible = raisonExtGlobale(sansSouris, { cap: 'commande' }) === null;
    const aBouton = (v) => commandePossible && !v.bordCapte && aExpedier({ status: v.statut, transaction_user_status: v.tus });
    const generer = sansPreuve.some(aBouton);
    // (revue du 11 octobre) LE CHIFFRE, PAS LA PROMESSE : l'extension n'en lit
    // que `PREUVE_PAR_VISITE` par visite et par compte (`PREUVE_MAX_PAR_VISITE`
    // dans background.js, comparé par audit-preuve-vente) — « à ta prochaine
    // visite » n'est vrai que si aucun compte n'en a plus.
    const plusParCompte = Math.max(...parCompte.values());
    const quand = plusParCompte > PREUVE_PAR_VISITE ? tr('ebm.pv.auFil') : tr('ebm.pv.prochaine');
    const nv = un ? 1 : 2;
    const ouvre = tr('ebm.pv.ouvre', { n: nv, ce });
    const ouGenere = generer ? ' — ' + tr('ebm.pv.genere', { n: nv }) : '';
    const geste = promet
      ? tr('ebm.pv.promet', { n: nv, ce, parVisite: PREUVE_PAR_VISITE, quand })
      : ailleurs
        ? tr('ebm.pv.ailleurs', { n: nv, ce })
        : cap === 'retard'
          ? tr('ebm.pv.retard', { n: nv, version: EXT_ATTENDUE, ouvre: ouvre + ouGenere })
          : (blocage ? blocage.texte : tr('ebm.pv.verifie')) + ' ' + tr('ebm.pv.bloque', { ouvre: ouvre + ouGenere });
    // (revue du 11 octobre) « Ouvre la conversation de chaque vente » sans dire
    // LAQUELLE : il a neuf comptes et des dizaines de ventes. Chaque vente est
    // nommée (son titre, sinon son n° de transaction), avec le lien vers SA
    // conversation (ou sa transaction) — et, si elle est à poster, son bouton
    // « Générer le bordereau » : un bordereau capté porte l'annonce (§5).
    const lienVente = (v) => v.conv ? `https://www.vinted.fr/inbox/${encodeURIComponent(v.conv)}` : `https://www.vinted.fr/member/transactions/${encodeURIComponent(v.tx)}`;
    return (
      <div data-ebay-ventes-sans-preuve={nSansPreuve} data-ebay-sans-preuve-geste={cap} data-ebay-sans-preuve-promesse={promet ? '1' : '0'} data-ebay-sans-preuve-blocage={blocage ? blocage.code : ''} style={{ ...bloc(), fontSize: 13, color: E.text, lineHeight: 1.5 }}>
        {/* (16 octobre, revue) Un titre court, une ligne de pourquoi, le geste ;
            puis une liste dont chaque ligne a la MÊME forme (titre à gauche, lien
            texte à droite) — avant, les liens étaient des boutons placés de deux
            façons selon la longueur du titre. */}
        {/* (6 nov., Julien : « une ligne Adidas Ha… [Bordereau] ouvrir sur Vinted »)
            Le titre court, le compte en petit, UNE phrase (le geste) ; le pourquoi
            replié. Chaque vente : son titre LISIBLE (deux lignes), son compte, le
            bordereau s'il peut se commander d'ici, « Ouvrir sur Vinted ». */}
        {/* (6 nov., v36-visuel — Julien : « un mur de texte ») Le titre et son « ⓘ »,
            UNE ligne (le compte · le geste en trois mots), la liste. La phrase
            entière du geste et le pourquoi s'ouvrent en feuille (textContent les porte). */}
        <div className="vrm-alerte-ligne-titre">{tr('ebm.pv.titre', { n: nSansPreuve })}{' '}<Pourquoi label={tr('td.faire')} titre={tr(un ? 'ebm.pv.pourquoiTitre1' : 'ebm.pv.pourquoiTitreN')}>{geste} {tr(un ? 'ebm.pv.tantQue1' : 'ebm.pv.tantQueN')}</Pourquoi></div>
        <div className="vrm-alerte-ligne-sous" data-ebay-sans-preuve-court="">{noms.join(', ')} · {promet ? tr('ebx.relieTouteSeule', { quand }) : ailleurs ? tr('ebx.relierOuvreVintedExtension') : cap === 'retard' ? tr('ebx.metsExtensionJour', { EXT_ATTENDUE }) : blocage ? tr('ebx.extensionPeutLire') : tr('ebx.verifieExtension')}</div>
        <Bouton variante="secondaire" data-ebay-sans-preuve-voir={nSansPreuve} onClick={() => setSansPreuveOuvert(true)} style={{ minHeight: 44, marginTop: 8 }}>{un ? tr('bm.voirVente') : tr('ebx.voirVentes', { nSansPreuve })}</Bouton>
        {sansPreuveOuvert && <SheetShell onClose={() => setSansPreuveOuvert(false)} titre={tr(un ? 'ebm.pv.feuille1' : 'ebm.pv.feuilleN')} data-ebay-sans-preuve-feuille="">
          <p style={{ margin: '0 0 8px', fontSize: 15, color: E.muted, lineHeight: 1.45 }}>{tr('ebx.relieChaqueVenteAnnonce', { geste })}</p>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
          {sansPreuve.map((v) => (
            <div key={v.uid + ':' + v.tx} data-ebay-sans-preuve-vente={v.tx} className="vrm-eb-sanspreuve-vente">
              <span className="vrm-eb-sanspreuve-titre">{v.titre || tr('ebx.vente', { tx: v.tx })}{(parCompte.size > 1 || v.bordCapte) ? <small>{parCompte.size > 1 ? nom(v.uid) : ''}{v.bordCapte && <span data-ebay-sans-preuve-bord-capte={v.tx}>{tr('ebx.bordereauDejaVentes', { n: parCompte.size })}</span>}</small> : null}</span>
              {aBouton(v) && (
                <BoutonBordereau uid={v.uid} tx={String(v.tx)} conv={v.conv} login={nom(v.uid)} aGenerer pdf={false} sansRepli onFait={() => setPreuveRelue((n) => n + 1)} />
              )}
              <a href={lienVente(v)} target="_blank" rel="noreferrer" style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 2px', fontSize: 13, fontWeight: 600, color: E.accentSoft, textDecoration: 'none', whiteSpace: 'nowrap' }}>{tr('ebx.ouvrirVinted')} ↗</a>
            </div>
          ))}
        </div>
        </SheetShell>}
      </div>
    );
  })();
  // (9 déc.) L'entrée « Importer mes annonces Vinted » (compte eBay relié seulement) et sa feuille.
  // (1er janv. 2027) « Publier sur Vinted » : plusieurs à la fois, l'entrée jumelle d'« Importer mes annonces Vinted ».
  const itemsVersV = Array.isArray(items) ? items.filter((a) => dansVue(a)) : [];
  const nVersVinted = connected === true ? itemsVersV.filter((it) => it && surVintedDe(it) !== 'oui' && ficheVintedDepuisEbay(it, '1').fiche).length : 0;
  const entreeVersVinted = nVersVinted ? (
    <button type="button" className={'eimp-entree' + (telAnn ? ' is-court' : '')} data-ebay-vers-vinted-entree={nVersVinted} onClick={() => setVersVinted('plusieurs')} aria-label={`${tr('ebayVinted.publier')} · ${tr('ebayVinted.entree.n', { n: nVersVinted })}`}>
      <span className="eimp-entree-ic" aria-hidden="true"><Icon name="sites" size={20}/></span>
      <span className="eimp-entree-textes"><span className="eimp-entree-titre">{telAnn ? <>{tr('ebayVinted.court')} <span className="eimp-entree-court-n">{nVersVinted}</span></> : tr('ebayVinted.publier')}</span>
        {telAnn ? null : <span className="eimp-entree-detail">{tr('ebayVinted.entree.n', { n: nVersVinted })}</span>}</span>
      <span className="eimp-entree-chevron" aria-hidden="true"><Icon name="chevron" size={16}/></span></button>) : null;
  const importer = connected === true ? (<>
    {versVinted ? <React.Suspense fallback={null}><FeuilleVersVinted items={versVinted === 'plusieurs' ? itemsVersV : [versVinted]} seule={versVinted !== 'plusieurs'} numeroDe={numeroDeIt} surVintedDe={surVintedDe}
      M={{ load, modifierCle }} SheetShell={SheetShell} confirmer={askConfirm} onFermer={() => { setVersVinted(null); relireBrouillonsV(); }}/></React.Suspense> : null}
    {telAnn ? null : entreeVersVinted}
    {telAnn ? null : <EntreeImportVinted analyse={analyseImport} onOuvrir={() => setImportOuvert(true)} Icon={Icon} />}
    {importOuvert && <FeuilleImportVinted analyse={analyseImport} creer={creerBrouillonImport}
      onFermer={() => { setImportOuvert(false); apresImport(); }} onVoirBrouillons={voirBrouillons} SheetShell={SheetShell} Icon={Icon} />}
  </>) : null;
  // (27 déc.) LA BARRE de l'écran : la même pendant la lecture, sur une liste vide et sur la liste (rien ne bouge quand elle arrive).
  const barreAnn = (pretes, geste = false) => (
      <BarreOutils className="vrm-ebay-recherche-ligne vrm-pf-barre-ebay" valeur={q} onChange={setQ} placeholder={tr(telAnn ? 'etel.chercher' : 'plateformes.ebay.chercher')} label={tr('td.chercherAnnonceEbay')} champAttrs={{ 'data-ebay-recherche': '' }}>
        {partie ? null : <MicDictee titre={tr('achats.chercherVoixNumero')} onDirect={setQ} onText={(t) => setQ(requeteDeLaVoix(t).requete)}/>}
        {/* (6 nov.) Les réglages de l'écran, en feuille (règle d'offre, retrait automatique). (10 déc.) Dans l'onglet eBay : le « + » de
            la tête publie, les réglages sont en bas de la liste (« Réglages eBay ») — aucun bouton carré dans la barre. */}
        {partie ? null : <button type="button" className="vrm-icon-control vrm-ebay-reglages-bouton" aria-label={tr('plateformes.reglagesEbay')} title={tr('plateformes.reglagesEbay')} data-ebay-reglages-ouvrir="" data-geste={geste ? '1' : undefined} disabled={!pretes} onClick={() => setReglagesEbay('liste')}>
          <Icon name="gear" size={20}/>
        </button>}
        {/* (9 déc., ebay-fiche-texte) Les titres composés depuis la fiche, avant/après ; rien ne part sans SON toucher. (11 déc.) Dans
            l'onglet eBay (v4) aucun bouton carré dans la barre : la porte y est la rangée « Titres eBay » sous la liste. */}
        {/* (29 déc., Julien : « plus beau, en raccord avec VRM ») au téléphone, la porte des titres est la rangée « Titres eBay » des réglages, comme l'onglet. */}
        {partie || telAnn ? null : <button type="button" className="vrm-icon-control" aria-label={tr('ebft.ouvrir')} title={tr('ebft.ouvrir')} data-ebft-ouvrir="" disabled={!pretes} onClick={() => setTitresOuvert(true)}>
          <Icon name="pencil" size={20}/>
        </button>}
        {partie ? null : publier}
        {ordiAnn ? <span className="n-tt-vues" role="group" aria-label={tr('tableau.vue')}>
          {[['liste', 'menu', 'tableau.vueListe'], ['grille', 'grid', 'tableau.vueGrille']].map(([v, ic, lib]) => <button key={v} type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" aria-pressed={vueAnn === v} aria-label={tr(lib)} title={tr(lib)} data-ebay-ann-vue={v} onClick={() => setVueAnn(v)}><Icon name={ic} size={18}/></button>)}
        </span> : null}
      </BarreOutils>
  );
  const outilsTel = (dessous) => <div className="vrm-ebay-outils vrm-pf-collant" data-pf-outils="ebay" style={{ display: 'flex', flexDirection: 'column', gap: 2, margin: '0 0 10px' }}>{barreAnn(false)}{dessous}</div>;
  if (!baseKO && (partie === 'brouillons' || partie === 'terminees')) return wrap(<>{pilules}{partie === 'brouillons' ? <>{publier}{importer}</> : null}{outilsSuite(pasSu)}</>);
  if (baseKO) return wrap(<>{head()}<div style={{ color: E.muted, fontSize: 13, marginTop: 10 }}>{tr('ebx.lireDonneesPerduReessaie')}</div></>);
  if (telAnn && items === undefined) return wrap(<>{head()}{outilsTel(<div className="ebt-vues"><i className="ebt-os ebt-sq-case" aria-hidden="true"/><i className="ebt-os ebt-sq-case" aria-hidden="true"/></div>)}{importer}<AttenteLignes n={7} forme="annonce"/></>);
  if (items === undefined) return wrap(<>{head()}{publier}{alertes}{lignePasSu}{ligneSansPreuve}{outilsSuite(pasSu)}<div style={{ color: E.muted, fontSize: 13, marginTop: 10 }}>{tr('fpx.lectureEnCours')}</div></>);
  if (items === null) return wrap(<>{head()}{publier}{alertes}{lignePasSu}{ligneSansPreuve}{outilsSuite(pasSu)}<div style={{ color: E.muted, fontSize: 13, marginTop: 10 }}>{tr('ebx.lireAnnoncesEbayReessaie')}</div></>);
  // Les annonces du compte affiché (ou de tous) — l'union reste derrière pour
  // ce qui protège (`dv`, `pris`, `dejaSurEbay`).
  const itemsVue = items.filter((a) => dansVue(a));
  // ⚠️ Une paire VENDUE sur eBay sort de cette liste (l'annonce est terminée) :
  //    c'est justement quand il n'en reste aucune que « retire-la de Vinted »
  //    compte le plus. Les alertes passent donc AVANT ce cas.
  if (telAnn && !itemsVue.length) return wrap(<>{head(0)}{outilsTel(null)}{alertes}{importer}{/* (1er janv. 2027) « Importer » vit dans la rangée des cases (29 déc.), absente quand il n'a AUCUNE annonce eBay : l'entrée entière ici */}{importTelVide ? <div style={{ marginTop: 8 }}><EntreeImportVinted analyse={analyseImport} onOuvrir={() => setImportOuvert(true)} Icon={Icon}/></div> : null}{ligneComptesIllisibles}
    <p className="ebt-vide" data-ebay-annonces-vide="">{vueSeule ? tr('ebx.aucuneAnnonceCompte') : tr('ebx.aucuneAnnonceEbay')}</p>
    {connected === true ? null : <Bouton variante="primaire" data-vers-comptes-ebay="" onClick={allerComptesEbay} style={{ minHeight: 44 }}>{tr('rg.nom.relier-ebay')}</Bouton>}
    {relier}{lignePasSu}{ligneSansPreuve}{outilsSuite(pasSu)}{resume}</>);
  if (!itemsVue.length) return wrap(<>{head(0)}{publier}{alertes}{importer}{ligneComptesIllisibles}{lignePasSu}{ligneSansPreuve}{outilsSuite(pasSu)}<div style={{ color: E.muted, fontSize: 13, marginTop: 10, lineHeight: 1.5 }}>{vueSeule ? tr('ebx.aucuneAnnonceCompte') : tr('ebx.aucuneAnnonceEbay')}{connected === true ? null : <div style={{ marginTop: 8 }}><Bouton variante="primaire"  data-vers-comptes-ebay="" onClick={allerComptesEbay} style={{ minHeight: 44 }}>{tr('rg.nom.relier-ebay')}</Bouton></div>}</div></>);
  // ── 4. L'OFFRE AUX OBSERVATEURS et les annonces pas reliées : une phrase
  //    chacune, au-dessus de la liste ; sur la carte, seulement le bouton ou la
  //    pastille, qui distinguent (§7). ─────────────────────────────────────────
  const elig = eligibles && eligibles.ids;
  const nElig = elig ? itemsVue.filter((a) => elig.has(String(a.itemId))).length : 0;
  const nSans = elig && eligibles.complet ? itemsVue.length - nElig : 0;
  // §7 : le compte se dit UNE fois quand toutes les annonces affichées sont sur
  // le même ; sur chaque carte seulement quand la liste en mélange plusieurs.
  const melangeAnnonces = plusieursComptes && new Set(itemsVue.map((a) => a && a._compte)).size > 1;
  const compteUnique = plusieursComptes && !melangeAnnonces && itemsVue[0] ? nomCompteEbay(comptesEbay.find((c) => c.ref === itemsVue[0]._compte) || { pseudo: itemsVue[0]._pseudo }) : '';
  // ── 5. LA RÈGLE D'OFFRE (9 octobre) — sur ce qu'on VOIT (`itemsVue`) ──────
  // Une ligne par carte (ce qui distingue), et au-dessus de la liste, UNE fois
  // chacun (§7) : ce que ça engage, ce qui n'a pas pu être lu, ce qui bloque.
  const etatsVue = new Map(itemsVue.map((it) => [cleAnnonce(it), etatDe(it)]));
  const etatVue = (it) => etatsVue.get(cleAnnonce(it)) || null;
  const connues = itemsVue.filter((it) => regleEngage(etatVue(it)) === 'oui');
  // (11 octobre, revue — tour 3) Celles où eBay tient PEUT-ÊTRE une règle (la
  // même règle que la relecture des ventes, `regleEngage`, §11) : elles
  // engagent autant, tant que VRM ne sait pas — le bloc les compte à part.
  const peutEtreRegle = itemsVue.filter((it) => regleEngage(etatVue(it)) === 'peut-etre');
  const vieillesRegles = connues.filter((it) => regleVieille(etatVue(it))).length;
  // La fenêtre des ventes : depuis quand VRM n'a pas relu les ventes eBay des
  // comptes qui ont une règle active — ou peut-être active (le plus ancien) —
  // eBay vend sans attendre.
  const refsRegle = [...new Set([...connues, ...peutEtreRegle].map((it) => it._compte || 'principal'))];
  const ventesAge = (() => {
    if (!refsRegle.length || ventesEbayLues === undefined) return { etat: 'en-cours' };
    if (!(ventesEbayLues instanceof Map)) return { etat: 'illisible' };
    const v = refsRegle.map((ref) => ventesEbayLues.has(ref) ? ventesEbayLues.get(ref) : undefined);
    if (v.some((x) => x === undefined)) return { etat: 'illisible' };
    if (v.some((x) => x == null)) return { etat: 'jamais' };
    return { etat: 'lu', h: Math.max(0, Math.floor((Date.now() - Math.min(...v)) / 3600000)) };
  })();
  const ventesVieilles = ventesAge.etat === 'jamais' || ventesAge.etat === 'illisible' || (ventesAge.etat === 'lu' && ventesAge.h > 6);
  const relireVentesEbay = async () => {
    if (relitVentes) return;
    setRelitVentes(true);
    const relies = Array.isArray(comptesStatut) ? new Set(comptesRelies.map((c) => c.ref)) : null;
    try{const issues=[];for(const ref of refsRegle)if(!relies || relies.has(ref))issues.push(await resync(ref));setRelectureRegles(issues.some(x=>!x?.ok)?tr('ebx.ventesEbayOntEtre'):tr('ebx.ventesEbayActualisees'));}finally{setRelitVentes(false);}
  };
  // « Voir le retrait automatique » : il est PLUS HAUT (dans les alertes). On y
  // va, et on met le focus sur son bouton — rien n'est allumé ici (allumer
  // garde sa propre confirmation), aucune requête.
  // (6 nov.) Depuis la feuille « Règle d'offre » : elle se ferme d'abord, puis
  // l'écran va à la rangée du retrait automatique (sur l'écran, sous la liste).
  const versRetraitAuto = () => {
    setReglagesEbay(null);
    setTimeout(() => {
      try {
        const reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const bloc0 = document.querySelector('[data-ebay-retrait-auto]');
        if (bloc0 && bloc0.scrollIntoView) bloc0.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
        const b = document.querySelector('[data-ebay-retrait-auto-bouton]');
        if (b) b.focus({ preventScroll: true });
      } catch (_) {}
    }, 360);
  };
  // Les annonces dont la règle n'a pas pu être lue : la raison se dit ICI, une
  // fois (sur la carte elle serait la même partout, §7).
  const ORDRE_CAUSES_REGLE = ['illisible', 'jamais', 'prix-change', 'ancienne', 'offres-inconnues', 'lecture-ratee', 'apres-ecriture', 'incertain', 'en-cours', 'programmee', 'devise', 'pas-sur-ce-compte'];
  const pasSuRegle = itemsVue.filter((it) => { const e = etatVue(it); return e && e.etat === 'pas-su'; });
  const causesRegle = new Map();
  for (const it of pasSuRegle) { const r = etatVue(it).raison || 'jamais'; causesRegle.set(r, (causesRegle.get(r) || 0) + 1); }
  // ⚠️⚠️ (11 octobre, revue — tour 3) CHAQUE « pas su » AVEC SON GESTE, et
  // seulement le sien (`seRelitChezEbay` / `PAS_SU_SANS_RELECTURE`, §11) :
  //   · ce qu'une relecture chez eBay lève (jamais lue, prix changé, ancienne,
  //     lecture pas claire, programmée) ⇒ « Relire chez eBay » ;
  //   · seuil relu, offres activées ou non pas montré ⇒ le lien vers CHAQUE
  //     annonce (nommée), jamais un « regarde-les » sans lien ;
  //   · notre propre lecture ratée ⇒ « Réessayer » (relire VRM) — plus
  //     « Relire chez eBay », qui n'envoyait rien et répondait « rouvre l'écran » ;
  //   · une autre devise ⇒ dite, sans geste (VRM n'y pose pas de règle) ;
  //   · plus sur ce compte selon eBay ⇒ dite (l'écran relit déjà la liste).
  const relisablesRegle = pasSuRegle.filter((it) => seRelitChezEbay(etatVue(it)));
  const causesTexte = (() => {
    const n = (k) => relisablesRegle.filter((it) => (etatVue(it).raison || 'jamais') === k).length;
    const pasClaire = n('lecture-ratee') + n('apres-ecriture') + n('incertain') + n('en-cours');
    return [
      n('jamais') && tr('ebm.cause.jamais', { n: n('jamais') }),
      n('prix-change') && tr('ebm.cause.prix', { n: n('prix-change') }),
      n('ancienne') && tr('ebm.cause.ancienne', { n: n('ancienne') }),
      pasClaire && tr('ebm.cause.pasClaire', { n: pasClaire }),
      n('programmee') && tr('ebm.cause.programmee', { n: n('programmee') }),
    ].filter(Boolean).join(' · ');
  })();
  const risqueRegle = pasSuRegle.some((it) => etatVue(it).risque === true);
  // (11 octobre, revue) « Seuil relu, offres activées ou non pas montré » n'est
  // PAS « pas encore lue » : elle se dit à part, avec SON geste (regarder
  // l'annonce sur eBay), et « Relire chez eBay » ne s'affiche que s'il reste
  // une annonce vraiment pas lue (§11 : `PAS_SU_SANS_RELECTURE`).
  const offresInconnuesRegle = pasSuRegle.filter((it) => etatVue(it).raison === 'offres-inconnues');
  const nPasLueRegle = relisablesRegle.length;
  const nIllisibleRegle = causesRegle.get('illisible') || 0, nDeviseRegle = causesRegle.get('devise') || 0, nAbsenteRegle = causesRegle.get('pas-sur-ce-compte') || 0;
  const lienEbayDe = (it) => it.url || lienItemEbay(it.itemId, it._compte);
  // « Réessayer » : relit ce que VRM a rangé (notre base) — jamais eBay.
  const relireBase = async () => {
    if (relitRegles || !comptesEbay) return;
    setRelitRegles(true);
    try { const RG = await lireReglesEbay(comptesEbay); setRegles(RG); setRelectureRegles(RG.illisibles.size ? tr('ebx.vrmArriveToujoursRelire') : ''); }
    finally { setRelitRegles(false); }
  };
  // Une paire dont la vente n'a pas pu être vérifiée : pas de règle d'offre
  // (dit UNE fois pour toutes les cartes reliées ; une paire vendue ou en
  // vente sur deux comptes se dit sur SA carte, parce que ça distingue).
  const bloqueCommun = (() => {
    const ks = itemsVue.filter((it) => numDeSkuEbay(it.sku)).map((it) => { const b = regleBloquee(it); return b && b.k; });
    if (ks.includes('pas-su')) return 'pas-su';
    if (ks.includes('en-cours')) return 'en-cours';
    return null;
  })();
  const pasSuVentes = [...new Set([...(Array.isArray(ventesConnues.pasSu) ? ventesConnues.pasSu : []), ...(vendusVinted === null ? ['tes ventes Vinted'] : [])])];
  const nonRelieesRegle = dvVue.nonReliees.filter((a) => !!regleEngage(etatDe(a))).length;
  const nonRelieesPeutEtre = dvVue.nonReliees.some((a) => regleEngage(etatDe(a)) === 'peut-etre');
  // (11 octobre) Pendant un lot, la porte est grisée : fermer le panneau
  // arrêtait le lot sans le dire (le bandeau n'apparaissait qu'au montage
  // suivant), la réponse en vol n'était jamais appliquée — la carte disait
  // « aucune règle » sur une annonce qu'eBay vendait dès le seuil — et les
  // cartes du lot restaient grisées. On arrête par « Arrêter », juste au-dessus,
  // qui fait un bilan.
  const lotEnCours = enLot.size > 0;
  const porteGrisee = regles === undefined || lotEnCours;
  const porteToutes = connected === true && itemsVue.length > 0 && (
    <button type="button" data-regles-toutes-ouvrir disabled={porteGrisee} onClick={() => setToutesOuvert((o) => !o)}
      style={{ ...lienE, opacity: porteGrisee ? 0.55 : 1, cursor: porteGrisee ? 'default' : 'pointer' }}>{regles === undefined ? tr('ebx.lectureRegles') : (toutesOuvert ? tr('ebx.fermerRegleToutes') : tr('ebx.regleToutes'))}</button>
  );
  const blocEngagement = (connues.length > 0 || peutEtreRegle.length > 0) && (
    <div data-regles-engagement={connues.length} data-regles-engagement-peut-etre={peutEtreRegle.length} className="vrm-ebay-regle-detail" style={{ fontSize: 15, color: E.text, lineHeight: 1.47, marginBottom: 16 }}>
      <div>
        {connues.length > 0
          ? <>{tr('ebx.regleOffreActive')} <b>{tr('ebx.annonce3', { n: connues.length })}</b>{peutEtreRegle.length > 0 ? <>{tr('ebx.texte11')} <b>{tr('ebx.peutEtreAutre', { n: peutEtreRegle.length })}</b> {tr('ebx.vrmRelueDitPlus')}</> : null} {tr('ebx.ebayAccepteSansDemander')}</>
          : <>{tr('ebx.ebayTient')} <b>{tr('ebx.peutEtreRegleOffre2', { n: peutEtreRegle.length })}</b> {tr('ebx.vrmRelueDitPlus2')}</>}
        {' '}{tr('ebx.accepteeVendue')}{vieillesRegles > 0 ? ' ' + tr('ebx.dontLuePlusJours', { n: vieillesRegles }) : ''}{' '}
        <Pourquoi>{tr('ebx.offreAccepteeVentePrix')}</Pourquoi>
      </div>
      <div data-regles-fenetre-ventes {...(ventesAge.etat === 'lu' ? { 'data-regles-ventes-age-h': String(ventesAge.h) } : {})} style={{ marginTop: 12, color: ventesVieilles ? E.warn : E.muted, fontSize: 13, lineHeight: 1.45 }}>
        {tr('ebx.ebayVendSansAttendre')} {ventesAge.etat === 'lu' ? (ventesAge.h < 1 ? tr('ebm.age.moinsHeure') : ventesAge.h < 48 ? tr('ebm.age.heures', { n: ventesAge.h }) : tr('ebm.age.jours', { n: Math.floor(ventesAge.h / 24) })) : (ventesAge.etat === 'jamais' ? tr('ebx.encoreLues') : (ventesAge.etat === 'illisible' ? tr('ebx.savoirQuand') : tr('stats.vcFin.lecture')))}.
        {/* (6 nov.) Le bouton sur SA ligne, jamais au milieu d'une phrase. */}
        <div style={{ marginTop: 8 }}><Bouton variante="secondaire" data-regles-relire-ventes disabled={relitVentes} onClick={relireVentesEbay}  style={{ opacity: relitVentes ? 0.6 : 1 }}>{relitVentes ? tr('sp.lecture') : tr('ebx.relireMesVentesEbay')}</Bouton></div>
      </div>
      <div data-regles-fenetre style={{ marginTop: 12, color: E.muted, fontSize: 13, lineHeight: 1.45 }}>
        {tr('ebx.venduVintedRetireEbay')}{retraitAuto ? '' : ' ' + tr('ebx.retraitAutoEteintClic')}{tr('ebx.iciOffrePeutPasser')}
      </div>
      {!retraitAuto && <div style={{ marginTop: 6 }}><button type="button" data-regles-vers-retrait onClick={versRetraitAuto} style={{ ...lienE, padding: '5px 9px', fontSize: 12 }}>{tr('ebx.voirRetraitAutomatique')}</button></div>}
      {!pasSuRegle.length && porteToutes && <div style={{ marginTop: 8 }}>{porteToutes}</div>}
    </div>
  );
  const lienA = { color: E.accentSoft, fontWeight: 700, textDecoration: 'none' };
  const lignePasSuRegle = pasSuRegle.length > 0 && (
    <div data-regles-pas-su={pasSuRegle.length} data-regles-causes={ORDRE_CAUSES_REGLE.filter((k) => causesRegle.get(k)).map((k) => `${k}:${causesRegle.get(k)}`).join(',')}
      style={{ fontSize: 12, color: risqueRegle ? E.warn : E.muted, lineHeight: 1.5, margin: '0 2px 10px', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ flex: '1 1 220px', minWidth: 0 }}>
        {nPasLueRegle > 0 && tr('ebx.regleOffreEncoreLue', { n: nPasLueRegle, causesTexte })}
        {offresInconnuesRegle.length > 0 && <span data-regles-offres-inconnues-ligne={offresInconnuesRegle.length}>{nPasLueRegle > 0 ? ' ' : ''}{tr('ebm.rg.inconnues', { n: offresInconnuesRegle.length })}{' '}
          {offresInconnuesRegle.map((it, i) => <React.Fragment key={cleAnnonce(it)}>{i > 0 ? ' · ' : ''}<a href={lienEbayDe(it)} target="_blank" rel="noreferrer" data-regles-offres-inconnues-lien={it.itemId} style={lienA}>{offresInconnuesRegle.length === 1 ? tr('crm.geste.surEbay') : (it.title || it.itemId)} ↗</a></React.Fragment>)}.</span>}
        {nIllisibleRegle > 0 && <span data-regles-illisibles={nIllisibleRegle}>{(nPasLueRegle || offresInconnuesRegle.length) ? ' ' : ''}{tr('ebm.rg.illisibles', { n: nIllisibleRegle })}</span>}
        {nDeviseRegle > 0 && <span data-regles-devise={nDeviseRegle}>{(nPasLueRegle || offresInconnuesRegle.length || nIllisibleRegle) ? ' ' : ''}{tr('ebm.rg.devise', { n: nDeviseRegle })}</span>}
        {nAbsenteRegle > 0 && <span data-regles-absentes={nAbsenteRegle}>{(nPasLueRegle || offresInconnuesRegle.length || nIllisibleRegle || nDeviseRegle) ? ' ' : ''}{tr('ebm.rg.absentes', { n: nAbsenteRegle })}</span>}
      </span>
      {nPasLueRegle > 0 && <button type="button" data-regles-relire disabled={relitRegles || comptesStatut === undefined} onClick={() => relireRegles(relisablesRegle)}
        style={{ ...lienE, padding: '5px 9px', fontSize: 12, opacity: (relitRegles || comptesStatut === undefined) ? 0.55 : 1 }}>{relitRegles ? tr('sp.lecture') : tr('epubl.liv.relire')}</button>}
      {nIllisibleRegle > 0 && <button type="button" data-regles-relire-base disabled={relitRegles} onClick={relireBase}
        style={{ ...lienE, padding: '5px 9px', fontSize: 12, opacity: relitRegles ? 0.55 : 1 }}>{relitRegles ? tr('sp.lecture') : tr('natif.copie.reessayer')}</button>}
      {porteToutes}
    </div>
  );
  // ── Recherche + filtres-conseils + pagination (pratique à 2000) ──────────
  // Les comptes des chips sont calculés sur l'ENSEMBLE (itemsVue), pas sur la
  // tranche affichée — « À relier 150 » doit dire 150 même si on en voit 60.
  const DORT_ANN_J = 30;
  const estDortAnn = (it) => { const t = Date.parse((it && it.depuis) || ''); return Number.isFinite(t) ? (Date.now() - t) / 86400000 >= DORT_ANN_J : false; };
  const idSetAnn = (l) => new Set((l || []).map((d) => String((d && (d.annonce ? d.annonce.itemId : d.itemId)) || '')));
  const setRelierAnn = idSetAnn(dvVue.nonReliees);
  const setRetirerAnn = idSetAnn(dvVue.aRetirerEbay);
  const nDortAnn = itemsVue.filter(estDortAnn).length;
  const passeFiltreAnn = (it) => filtreAnn === 'relier' ? setRelierAnn.has(String(it.itemId))
    : filtreAnn === 'dorment' ? estDortAnn(it)
    : filtreAnn === 'retirer' ? setRetirerAnn.has(String(it.itemId))
    : true;
  const qnAnn = qAnn.trim().toLowerCase();
  const passeQAnn = (it) => { if (!qnAnn) return true; const num = numEbayLu(it.sku, it.itemId, null, it.depuis); return [it.title, it.sku, num, num && ('n°' + num)].filter(Boolean).some((s) => String(s).toLowerCase().includes(qnAnn)); };
  const itemsAffiches = itemsVue.filter((it) => passeFiltreAnn(it) && passeQAnn(it));
  const annVus = itemsAffiches.slice(0, annMax);
  const chipsAnn = [['toutes', tr('ebm.f.toutes'), itemsVue.length], ['relier', tr('ebm.f.relier'), setRelierAnn.size], ['dorment', tr('ebm.f.dorment'), nDortAnn], ['retirer', tr('ebm.f.retirer'), setRetirerAnn.size]].filter(([k, , n]) => k === 'toutes' || k === filtreAnn || n > 0);   // (29 déc., revue) la pilule du filtre ACTIF reste (à 0), pour en sortir
  // ── L'AGENT QUI CONSEILLE (26 oct., Julien : « un agent qui conseille ») :
  // « À faire sur eBay » — une liste RANGÉE du plus urgent au moins, calculée
  // sur les signaux déjà là (dvVue, à relier, qui dorment). Chaque ligne saute
  // au bloc détaillé OU applique le filtre. C'est un sommaire d'actions ; les
  // blocs détaillés restent dessous pour agir. Les libellés n'emploient jamais
  // « pas reliée »/« reliée à aucune » (le banc règle-offre compte ces mots).
  const nEligCons = elig ? itemsVue.filter((a) => elig.has(String(a.itemId))).length : 0;
  const plurCons = (n) => (n > 1 ? 's' : '');
  const conseils = [
    dvVue.aRetirerEbay.length && { k: 'retirer', urg: true, sel: '[data-ebay-a-retirer]', cta: tr('ebm.voir'), txt: tr('ebm.cs.retirer', { n: dvVue.aRetirerEbay.length }) },
    dvVue.aRetirerEbayAilleurs.length && { k: 'retirer-ailleurs', urg: true, sel: '[data-ebay-a-retirer-ailleurs]', cta: tr('ebm.voir'), txt: tr('ebm.cs.retirerAilleurs', { n: dvVue.aRetirerEbayAilleurs.length, ou: ouVenduesTexte(dvVue.aRetirerEbayAilleurs) }) },
    dvVue.aAnnulerEbay.length && { k: 'annuler', urg: true, sel: '[data-ebay-a-annuler]', cta: tr('ebm.voir'), txt: tr('ebm.cs.annuler', { n: dvVue.aAnnulerEbay.length }) },
    dvVue.aRetirerVinted.length && { k: 'retirer-vinted', urg: true, sel: '[data-ebay-retirer-vinted]', cta: tr('ebm.voir'), txt: tr('ebm.cs.retirerVinted', { n: dvVue.aRetirerVinted.length }) },
    setRelierAnn.size && { k: 'relier', filtre: 'relier', cta: tr('ebm.filtrer'), txt: tr('ebm.cs.relier', { n: setRelierAnn.size }) },
    nDortAnn && { k: 'dorment', filtre: 'dorment', cta: tr('ebm.filtrer'), txt: tr(nEligCons ? 'ebm.cs.dormentOffre' : 'ebm.cs.dorment', { n: nDortAnn }) },
  ].filter(Boolean);
  const allerConseil = (c) => () => {
    if (c.filtre) { setFiltreAnn(c.filtre); setAnnMax(60); }
    try { const el = document.querySelector(c.sel || '.vrm-ebay-outils'); if (el) el.scrollIntoView({ behavior: (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth', block: 'center' }); } catch (_) {}
  };
  // (6 nov., v36-visuel) La rangée « Règle d'offre » : l'état en un mot (le nombre
  // d'annonces où eBay accepte seul), une ligne, l'ambre SEULEMENT s'il y a un
  // geste (relecture ratée, lot interrompu, ventes pas vérifiées, ventes eBay pas
  // relues depuis longtemps, une règle peut-être posée). Le reste : sa feuille.
  const gesteRegle = !!(relectureRegles || lotInterrompu || bloqueCommun === 'pas-su' || risqueRegle || ((connues.length > 0 || peutEtreRegle.length > 0) && ventesVieilles));
  const valRegle = regles === undefined ? '…' : connues.length ? tr('ebx.annonce3', { n: connues.length }) : peutEtreRegle.length ? tr('ebm.val.peutEtre', { n: peutEtreRegle.length }) : pasSuRegle.length ? tr('ebm.val.aRelire') : tr('ebm.val.aucune');
  const detailRegle = (connues.length || peutEtreRegle.length)
    ? (ventesVieilles ? tr('ebm.regle.ventesARelire') : tr('ebm.regle.accepteSeul'))
    : pasSuRegle.length ? tr('ebx.pasLue', { n: pasSuRegle.length }) : tr('ebm.regle.accepteSeul');
  const rangeeRegle = (
    <RangeeIos data-ebay-reglage-regle={connues.length} icone={<Icon name="euro" size={17}/>} titre={tr('td.t.regleDOffre')} detail={detailRegle}
      valeur={valRegle} ton={gesteRegle ? 'geste' : undefined}
      onClick={() => setReglagesEbay((v) => (v === 'liste' ? 'liste>regle' : 'regle'))} />
  );
  // ⚠️ (10 déc., Julien : « pareil pour eBay » — les offres aux personnes intéressées) LA PARTIE « INTÉRESSÉS » de l'onglet eBay :
  // les annonces pour lesquelles eBay a quelqu'un à qui envoyer une offre (Negotiation API `find_eligible_items` — eBay choisit qui,
  // VRM ne nomme personne, §3), chacune avec SON plancher (prix mini, sinon ta règle générale : « jusqu'à N % ») ; « Faire une offre »
  // ouvre la feuille en quatre temps (choisir · remise et message · vérifier · envoyer), SON clic seul, le résultat par annonce.
  // Le serveur rejoue chaque garde (prix vu relu, une offre par annonce en 48 h, plancher : api/ebay.js `handleOffre`).
  if (partie === 'interesses') {
    const lignesI = lignesOffres({ items: itemsVue, eligibles, prixDe: (it) => { const c = cleAnnonce(it); return prixLocaux.has(c) ? prixLocaux.get(c) : it.price; },
      numeroDe: (it) => numEbayLu(it.sku, it.itemId, null, it.depuis), achatDe: (n) => (achats.has(n) ? achats.get(n) : null) }) || [];
    const plancherDe = (n) => { const k = n ? cleNum(n) : ''; const p = k && planchersImport ? planchersImport.get(k) : null; return p && Number.isInteger(p.c) ? p.c : null; };
    const jusqua = (l) => { const pl = plancherDe(l.numero); if (pl == null || !l.prixCents) return null; const m = Math.floor((1 - pl / l.prixCents) * 100); return m; };
    // (10 déc. fin d'après-midi, Julien : « trop d'écriture ») Aucun paragraphe : « N annonces suivies » (l'explication derrière le
    // « ? »), les rangées, et UN bouton plein « Faire une offre à N ».
    const pretes = lignesI.filter((l) => l.etat === 'prete').length;
    return wrap(<>
      {pilules}
      {eligibles === undefined || (eligibles && eligibles.enLecture) ? <div className="vrm-ebe-vide"><p>{tr('ebe.int.lecture')}</p></div>
        : !eligibles || !elig ? <div className="vrm-ebe-vide" data-ebe-interesses="pas-su"><p>{tr('ebe.int.passu')}</p></div>
          : !lignesI.length ? <div className="vrm-ebe-vide" data-ebe-interesses="0"><p>{tr('ebe.int.vide')}</p></div>
            : <>
              <div className="ebe-int-tete" data-ebe-interesses-tete=""><Natif.Lab>{tr('ebe.int.suivies', { n: lignesI.length })}</Natif.Lab><Pourquoi label={tr('ebe.int.aide')} titre={tr('ebe.int.aide')}>{tr('ebe.int.explique')}</Pourquoi></div>
              <div className="ebv-liste" data-ebe-interesses={lignesI.length}>
                {lignesI.map((l) => { const m = jusqua(l); return (
                  <div key={l.cle} className="ebv-bloc" data-ebe-interesse={l.itemId} data-etat={l.etat} data-remise-max={m == null ? '' : m}>
                    <div className="ebv-ligne ebv-ligne-fixe">
                      <span className="ebv-c-article"><Natif.VignetteV4 src={l.photo || ''} alt="" taille={64}/><span className="ebv-textes"><b className="ebv-titre">{l.titre || '—'}</b>
                        <small className="ebv-sous">{[l.numero ? 'N° ' + l.numero : tr('ebe.ligne.sansNum'), l.etat === 'en-cours' ? tr('ebe.int.enCours') : m == null ? tr('ebe.int.sansPlancher') : m >= 5 ? tr('ebe.int.jusqua', { n: m }) : tr('ebe.int.sous')].join(' · ')}</small></span></span>
                      <span className="ebv-c-montant">{l.prixCents == null ? '—' : formaterMontantEbay((l.prixCents / 100).toFixed(2), 'EUR')}</span>
                    </div>
                  </div>); })}
              </div>
              <div className="ebe-int-geste"><Natif.BoutonBlanc onClick={pretes ? () => setSerieOffres(true) : null} attrs={{ 'data-ebe-interesses-ouvrir': '' }}>{tr('ebe.int.faire', { n: pretes })}</Natif.BoutonBlanc></div>
            </>}
      {serieOffres && (
        <FeuilleOffresEbay onFermer={() => setSerieOffres(false)} appel={appelEbay} corpsCompte={corpsCompteEbay} confirmer={askConfirm} surFini={() => chargerEligibles()} lignes={lignesI}/>
      )}
    </>);
  }
  // (26 déc.) À l'ordinateur, « À faire » et « Importer » sont dans LA barre du haut (`head`) ; au téléphone, à leur place d'avant.
  /* (6 nov., Julien : « eBay, c'est vraiment pas ouf ») « À FAIRE » : chaque
        ligne EST le geste (toute la ligne se touche) — elle filtre la liste
        (« À relier », « Qui dorment » : appuyée, elle le montre ; retouchée, tout
        revient) ou mène au bloc. Plus de boutons « Filtrer » / « Voir ». Le texte :
        ce qu'il faut faire, puis pourquoi, en petit. */
  /* (14 nov., refonte visible — AJOUT 3) La carte « À faire sur eBay » (quatre lignes AVANT la liste) devient
        UNE ligne « • À faire · N › » ; sa feuille garde chaque ligne et son geste (filtrer, aller au bloc). */
  const nAFaireTel = telAnn ? conseils.length + (tLiaisonAnn ? (tLiaisonAnn.n ? 1 : 0) + (tLiaisonAnn.nContra ? 1 : 0) : 0) + (ligneSansPreuve ? 1 : 0) + (lignePasSu ? 1 : 0) : 0;
  const aFaireEbay = (
    <AFaireSite site="ebay" titre={tr('ebq.afaire.titre')} n={telAnn ? nAFaireTel : conseils.length}>   {/* (28 déc., revue) « À faire · 1 » se lisait comme « 1 brouillon à faire » à côté des brouillons prêts : ce sont des conseils */}
    {conseils.length > 0 && (
      <div className="vrm-eb-afaire" data-ebay-conseils={conseils.length}>
        <div className="vrm-eb-afaire-titre">{tr('ebx.faireEbay')}</div>
        {conseils.map((c) => {   // (29 déc., revue) TOUS les conseils comptés sont montrés (« À faire · 5 » montrait 4 lignes ; « Qui dorment » disparaissait)
          const [tete, ...raison] = String(c.txt).split(' — ');
          const actif = !!c.filtre && filtreAnn === c.filtre;
          return (
            <button key={c.k} type="button" className="vrm-eb-afaire-ligne" data-ebay-conseil={c.k} data-ebay-conseil-go={c.k} data-afaire-ferme="" data-urgent={c.urg ? '1' : undefined}
              {...(c.filtre ? { 'aria-pressed': actif } : {})}
              onClick={c.filtre && actif ? () => { setFiltreAnn('toutes'); setAnnMax(60); } : allerConseil(c)}>
              {/* (6 nov., v36-visuel-2) Une icône de Réglages par geste (lier, endormie, retirer…) au
                  lieu d'une puce grise ; l'ambre reste au geste pressé (`data-urgent`). */}
              <span className="vrm-eb-afaire-point vrm-eb-afaire-icone" aria-hidden="true"><Icon name={{ relier: 'link', dorment: 'sleep', annuler: 'clock' }[c.k] || 'trash'} size={16} /></span>
              <span>{tete}{raison.length ? <small>{raison.join(' — ')}</small> : null}</span>
              <Icon name="chevron" size={14} style={{ flexShrink: 0, color: E.muted, opacity: 0.7, transform: actif ? 'rotate(90deg)' : 'none' }} />
            </button>
          );
        })}
      </div>
    )}
    {telAnn ? <>{relier}{ligneSansPreuve}{lignePasSu}</> : null}
    </AFaireSite>
  );
  return wrap(<>
    {head(itemsVue.length, <>{aFaireEbay}{importer}</>)}
    {tete || telAnn ? null : aFaireEbay}
    {alertes}
    {tete ? null : importer}
    {ligneComptesIllisibles}
    {telAnn ? null : lignePasSu}
    {telAnn ? null : ligneSansPreuve}
    <div className="vrm-ebay-outils vrm-pf-collant" data-pf-outils="ebay" style={{ display: 'flex', flexDirection: 'column', gap: 2, margin: '0 0 10px' }}>
      {/* (14 nov., refonte visible) UNE barre (src/ui/BarreOutils) : le champ, le micro, « Vendre sur eBay » (sa porte
          devenue un « + » ; ouverte, la feuille de vente se déplie sous la barre) et les réglages de l'écran. */}
      {barreAnn(true, gesteRegle)}
      {/* (6 nov.) Pour le conseil « Annonces eBay à relier » : le compte du filtre « À relier ». */}
      <ChiffreConseil cle="ebay.aRelier" valeur={setRelierAnn.size}/>
      {chipsAnn.length > 1 && partie ? (
        // (10 déc.) L'onglet eBay : les pilules v4 (rondes), mêmes `data-ebay-filtre`.
        <Natif.RangeePilules defile libelle={tr('ta17.d.filtrerEbay')} attrs={{ 'data-ebe-filtres': filtreAnn }}>
          {chipsAnn.map(([k, label, n]) => <Natif.Pilule key={k} actif={filtreAnn === k} n={n} onClick={() => setFiltreAnn(k)} attrs={{ 'data-ebay-filtre': k }}>{label}</Natif.Pilule>)}
        </Natif.RangeePilules>
      ) : (telAnn || chipsAnn.length > 1) && (() => {
        // (14 nov.) Les petites capsules communes des listes (src/ui/Filtres) ; mêmes `data-ebay-filtre`.
        const cases = <Filtres label={tr('td.filtrerAnnoncesEbay')} valeur={filtreAnn} onChange={setFiltreAnn}
          options={chipsAnn.map(([k, label, n]) => ({ v: k, l: label, n, attrs: { 'data-ebay-filtre': k } }))}/>;
        // (29 déc.) « Importer » rejoint la rangée des cases : la barre garde une seule ligne (champ, micro, réglages, vendre).
        return telAnn ? <div className="ebt-vues" data-ebt-vues={nAFaireTel}>{aFaireEbay}{cases}{connected === true ? <EntreeImportVinted analyse={analyseImport} onOuvrir={() => setImportOuvert(true)} Icon={Icon} court /> : null}{entreeVersVinted}</div> : cases;
      })()}
    </div>
    <div className={partie ? 'vrm-ebay-liste ebv-liste ebe-a-liste' : 'vrm-ebay-liste sb-liste'} data-sb-liste="" data-ebay-vue-liste={ordiAnn ? vueAnn : undefined} style={partie ? undefined : { background: E.card, border: `1px solid ${E.border}`, borderRadius: 14, overflow: 'hidden' }}>
      {ordiAnn && annVus.length ? <div className="ro-eba-tete" aria-hidden="true"><span/><span>{tr('ebe.col.article')}</span><span>{tr('ebe.col.etat')}</span><span>{tr('verre2.eb.obs')}</span><span>{tr('verre2.eb.prix')}</span><span/></div> : null}
      {annVus.map((it, i) => {
        const n = numEbayLu(it.sku, it.itemId, null, it.depuis);
        const cle = cleAnnonce(it);
        return (
          <div key={(it._compte || '') + (it.itemId || i)} data-ebay-annonce={it.itemId || ''} data-ebay-compte={it._compte || ''}>
            <EbayAnnonceCard v4={!!partie} ordi={ordiAnn} it={it} first={i === 0} onSaved={() => resync(it._compte)} compteNom={melangeAnnonces ? nomCompteEbay(comptesEbay.find((c) => c.ref === it._compte) || { pseudo: it._pseudo }) : ''}
              numero={n}
              surVinted={surVintedDe(it)} onVersVinted={(x) => setVersVinted(x)}
              eligible={elig ? (elig.has(String(it.itemId)) ? true : (eligibles.complet ? false : undefined)) : undefined}
              paires={paires} numsConnus={numsConnus} titreDeNum={titreDeNum} pris={pris}
              onSku={(id, sku) => { surSku(id, sku); resync(); }}
              onOffre={() => chargerEligibles()} offreEnCours={eligibles && eligibles.enCours ? (eligibles.enCours[String(it.itemId)] || null) : null}
              regle={etatVue(it)} bloquee={regleBloquee(it)} achat={n && achats.has(n) ? achats.get(n) : undefined}
              onRegle={surRegle} enLot={enLot.has(String(it.itemId))} prixAffiche={prixLocaux.has(cle) ? prixLocaux.get(cle) : undefined}
              nomCompteConfirm={plusieursComptes ? nomRef(it._compte || 'principal') : ''} onRelire={()=>relireRegles([it],true)}
              ventesCat={ventesCats ? (ventesCats.get(String((it.detail && it.detail.categoryId) || '')) || []) : null}/>
          </div>
        );
      })}
    </div>
    <PaireAvantSiteHote site="ebay" achatDe={achatDuNumeroLu}/>
    {itemsAffiches.length > annVus.length && (
      <button type="button" data-ebay-voir-plus onClick={() => setAnnMax((m) => m + 60)}
        style={{ ...lienE, width: '100%', boxSizing: 'border-box', marginTop: 10, padding: '10px', textAlign: 'center' }}>{tr('ebx.voirPlusAffichees2', { length: annVus.length, length2: itemsAffiches.length })}</button>
    )}
    {annVus.length === 0 && (qnAnn || filtreAnn !== 'toutes') && (
      <div style={{ color: E.muted, fontSize: 13, textAlign: 'center', padding: '16px 0' }}>{tr('ebx.aucuneAnnonceCorrespond')}{qnAnn ? ' ' + tr('ebx.cetteRecherche') : ' ' + tr('ebx.filtre')}. <button type="button" onClick={() => { setQ(''); setFiltreAnn('toutes'); }} style={{ ...lienE, padding: '3px 9px', marginLeft: 6 }}>{tr('fsc.toutVoir')}</button></div>
    )}
    {/* (29 déc., Julien : « plus beau, en raccord avec VRM ») au téléphone, ce qui suit la liste est UN groupe titré, comme « Réglages eBay ». */}
    {telAnn ? <h3 className="vrm-ios-groupe-titre ebv-suite-titre">{tr('etel.suite.titre')}</h3> : null}
    <div className={telAnn ? 'vrm-ebay-suite ebv-suite-groupe' : 'vrm-ebay-suite'}>
    {!partie && (compteUnique || melangeAnnonces) && <div className="vrm-plat-intro" style={{ color: E.muted, fontSize: 12, margin: '12px 2px 0' }}>{compteUnique ? tr('ebx.compteEbay3', { compteUnique }) : tr('ebx.comptesEbay2', { size: new Set(itemsVue.map((a) => a._compte)).size })}</div>}
    {/* (6 nov., v36-visuel — Julien : « des murs de texte ») UNE ligne chacune ;
        la phrase entière derrière le « ⓘ » (le sens ne change pas, il se lit au toucher). */}
    {/* (23 nov.) « Fais pareil pour eBay » : l'offre aux observateurs en série — eBay choisit à qui (§3),
        chaque annonce part par la même route qu'à l'unité (prix vu relu, une offre par annonce en 48 h). */}
    {!partie && nElig > 0 && (
      <div className="vrm-ebay-serie" data-ebay-serie-ouvrir="offres" style={{ margin: '16px 2px 0' }}>
        <Bouton variante="secondaire" onClick={() => setSerieOffres(true)} style={{ minHeight: 44 }}>{tr('ebaySeries.offres.ouvrir', { n: nElig })}</Bouton>
      </div>
    )}
    {serieOffres && (
      <FeuilleOffresEbay onFermer={() => setSerieOffres(false)} appel={appelEbay} corpsCompte={corpsCompteEbay} confirmer={askConfirm} surFini={() => chargerEligibles()}
        lignes={lignesOffres({ items: itemsVue, eligibles, prixDe: (it) => { const c = cleAnnonce(it); return prixLocaux.has(c) ? prixLocaux.get(c) : it.price; },
          numeroDe: (it) => numEbayLu(it.sku, it.itemId, null, it.depuis), achatDe: (n) => (achats.has(n) ? achats.get(n) : null) }) || []}/>
    )}
    {!partie && nSans > 0 && (
      <div className="vrm-plat-note vrm-note-ligne" data-ebay-sans-observateur={nSans} style={{ fontSize: 13, color: E.muted, lineHeight: 1.4, margin: '16px 2px 0' }}>
        {nElig ? tr('ebx.offreObservateursAnnonce', { n: nElig, v2: nElig + nSans }) : tr('ebx.offreObservateursPersonneInstant')}{' '}
        <Pourquoi label={tr('gp.ecrire.ebay')} titre={tr('rf.geste.observateurs')}>{nElig ? tr('ebx.offreObservateursPossibleAnnonce', { n: nElig }) + ' ' : ''}{nElig ? (nSans === 1 ? tr('ebm.obs.sansAutre1') : tr('ebm.obs.sansAutres', { n: nSans })) : (nSans === 1 ? tr('ebm.obs.sansCelle') : tr('ebm.obs.sansCes', { n: nSans }))}</Pourquoi>
      </div>
    )}
    {dvVue.nonReliees.length > 0 && (
      <div className="vrm-plat-note vrm-note-ligne" data-ebay-non-reliees={dvVue.nonReliees.length} style={{ fontSize: 13, color: E.muted, lineHeight: 1.4, margin: '8px 2px 0' }}>
        <b style={{ color: E.text, fontWeight: 600 }}>{tr('ebx.annonceRelieeArticle', { n: dvVue.nonReliees.length })}</b>{nonRelieesRegle > 0 ? <span data-ebay-non-reliees-regles={nonRelieesRegle} style={{ color: E.warn }}> · {nonRelieesRegle} {tr('compta.avec')}{nonRelieesPeutEtre ? ' ' + tr('ebx.peutEtre') : ''} {tr('ebx.regleOffre')}</span> : null}{' '}
        <Pourquoi label={tr('td.annoncesPasReliees')} titre={tr('td.annoncesPasReliees')}>{nonRelieesRegle > 0 ? tr(nonRelieesPeutEtre ? 'ebm.nr.regleePeutEtre' : 'ebm.nr.reglee', { n: nonRelieesRegle }) + ' ' : ''}{tr('ebm.nr.sansLien', { n: dvVue.nonReliees.length })}{dvVue.nonReliees.some(skuEbayDouteux) ? ' ' + tr('ebm.nr.douteuses', { n: dvVue.nonReliees.filter(skuEbayDouteux).length }) : ''}</Pourquoi>
      </div>
    )}
      {outilsSuite(bloqueCommun === 'pas-su' ? [...pasSu, ...pasSuVentes] : pasSu)}
      {telAnn ? resume : null}
    </div>
    {/* ── Réglages eBay (6 nov., v36-visuel — Julien : « catastrophique, on dirait du
        travail bâclé ») ── Ce qui était « Réglages & sécurité de cet écran » (une carte
        à bord ambre de 10 lignes, un bouton au milieu d'une phrase, le retrait
        automatique en paragraphe de 9 lignes) devient un GROUPE de rangées d'iOS :
        « Règle d'offre » (l'état en un mot, ambre seulement s'il y a un geste) ouvre
        sa FEUILLE, où vivent toutes les phrases d'avant, mot pour mot ; « Retrait
        automatique » a son interrupteur et son « ⓘ ». Aucune règle ne change (§3) :
        mêmes data-*, mêmes textes, mêmes confirmations. Les ALERTES urgentes
        (vendue ici → retire là) restent en haut, dans {alertes}. */}
    {retraitsVisibles}
    <GroupeIos className="vrm-ebay-reglages" titre={tr('plateformes.reglagesEbay')} data-ebay-reglages="">
      {rangeeRegle}
      {partie || telAnn ? <RangeeIos data-ebft-ouvrir="" icone={<Icon name="pencil" size={17}/>} titre={tr('ebft.ouvrir')} onClick={() => setTitresOuvert(true)} /> : null}
      {reglageAuto}
      {rangeesRupture}
    </GroupeIos>
    {titresOuvert && <TitresEbay ouverte onFermer={() => { setTitresOuvert(false); resync(); }} items={itemsVue} paires={paires}
      numDe={(it) => numEbayLu(it.sku, it.itemId, null, it.depuis)} langueDe={(it) => String(marcheEbayDeRef(it._compte).langue || 'fr').slice(0, 2)}
      confirmer={askConfirm} envoyer={async (it, titre) => {
        // Le TITRE seul et le titre vu : le prix n'est pas dans le corps, il n'est jamais touché (api/_lib/ebay-gestion.js).
        const r = await appelEbay({ action: 'modifierannonce', itemId: it.itemId, title: titre, expectedTitle: it.title || '', confirme: true, ...corpsCompteEbay(it._compte) });
        if (r && r.j && r.j.ok) return { ok: true };
        return { ok: false, incertain: !r || !r.code || r.code >= 500, msg: r && r.j && r.j.error ? String(r.j.error) : '' };
      }}/>}
    {reglagesEbay && (
      <SheetShell onClose={() => { if (!lotEnCours) setReglagesEbay(null); }} titre={reglagesEbay === 'liste' ? tr('plateformes.reglagesEbay') : tr('td.t.regleDOffre')} maxWidth={560} data-ebay-reglages-feuille={reglagesEbay}>
        <div className="vrm-ebay-reglages-feuille">
          {reglagesEbay === 'liste' ? (
            <GroupeIos>{rangeeRegle}{reglageAuto}{rangeesRupture}</GroupeIos>
          ) : (<>
          {reglagesEbay === 'liste>regle' && <button type="button" className="vrm-lien-action vrm-ebay-reglages-retour" onClick={() => setReglagesEbay('liste')}>{tr('ebx.reglagesEbay')}</button>}
      {blocEngagement}
      {lignePasSuRegle}
      {!blocEngagement && !lignePasSuRegle && porteToutes && <div style={{ margin: '0 2px 10px' }}>{porteToutes}</div>}
      {relectureRegles && <div data-regles-relecture style={{ fontSize: 12, color: E.warn, lineHeight: 1.5, margin: '0 2px 10px' }}>{relectureRegles}</div>}
      {bloqueCommun && (
        <div data-regles-bloquees-commun={bloqueCommun} style={{ fontSize: 12, color: bloqueCommun === 'pas-su' ? E.warn : E.muted, lineHeight: 1.5, margin: '0 2px 10px' }}>
          {bloqueCommun === 'pas-su'
            ? tr('ebm.bloque.pasSu', { quoi: pasSuVentes.length ? listePasSu(pasSuVentes) : tr('ebm.tesVentes') })
            : tr('ebx.verifieIlsSontDeja')}
        </div>
      )}
      {lotInterrompu && (
        <div data-regles-lot-interrompu={lotInterrompu.n} style={{ ...bloc(E.warn), fontSize: 13, color: E.text, lineHeight: 1.5, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span style={{ flex: 1, minWidth: 0 }}>{tr('ebx.lotInterrompuAnnonceNon', { n: lotInterrompu.n })}</span>
          <button className="vrm-icon-control" type="button" data-regles-lot-interrompu-fermer aria-label={tr('td.effacerMessage')} onClick={() => { try { sessionStorage.removeItem('vrm_regles_lot_interrompu'); } catch (_) {} setLotInterrompu(null); }} style={{ ...lienE, padding: '4px 9px' }}>✕</button>
        </div>
      )}
      {toutesOuvert && connected === true && regles !== undefined && (
        <EbayReglesToutes items={itemsVue} etatDe={etatDe} prixDe={prixDe} regleBloquee={regleBloquee} achats={achats} nomRef={nomRef}
          plusieursComptes={melangeAnnonces} relit={relitRegles} onRelire={relireRegles} onRelireBase={relireBase}
          onLot={(ids) => setEnLot(new Set(ids))} onRegle={surRegle} onInterrompu={(v) => setLotInterrompu(v)}
          onDebut={() => { setLotInterrompu(null); try { sessionStorage.removeItem('vrm_regles_lot_interrompu'); } catch (_) {} }}
          onFini={async () => { if (comptesEbay) { const RG = await lireReglesEbay(comptesEbay); setRegles(RG); } }} />
      )}
          </>)}
        </div>
      </SheetShell>
    )}
  </>);
}
// ⟦← App.jsx #26⟧
// </preuve-vente-regle>
// Les annonces Vinted PROUVÉES vendues (§5) : la transaction porte l'annonce
// (`item_id`) et Vinted lui donne un ÉTAT DE COMMANDE qui ne la fait pas
// revenir — ou son BORDEREAU porte l'annonce et la vente est lue, vivante, dans
// les ventes du même compte. La MÊME règle que l'extension (`lireVentesProuvees`).
// Paginée et STRICTE (§4.5) : `null` = pas su (une des lectures n'a pas
// répondu), jamais une demi-liste.
// `comptes` (uids, facultatif) : l'appelant veut aussi les ventes EN COURS
// (à poster, en route) qu'AUCUNE preuve ne relie à leur annonce — l'anti double
// vente ne les voit pas ; l'écran eBay les compte, une fois.
// Rend `null` · `{ vendus: Set(annonce), sansPreuve: [{ uid, tx, titre, conv, statut, tus, bordCapte }] | null,
//   sansPreuveKO: [uid] (comptes demandés dont les ventes n'ont pas pu être lues),
//   ancienne: Set(annonce) }`.
// (revue du 11 octobre) `bordCapte` : un bordereau est DÉJÀ rangé pour cette
// vente, sans l'annonce (capté au téléchargement) — « Générer » ne ferait rien.
// `ancienne` : ce que la règle des extensions PUBLIÉES (transactions seules,
// jusqu'à la 5.170) dit vendu — l'écran Leboncoin ne propose pas « Publier » sur
// une paire que l'extension installée refusera (elle relit SA file).
// `sansPreuveKO` : on DIT quels comptes n'ont pas été lus — sinon « pas
// reliée » disparaît en silence, comme si tout était relié (§4.1).
// Combien de transactions l'extension lit par visite et par compte : le MIROIR
// de `PREUVE_MAX_PAR_VISITE` (background.js) — `audit-preuve-vente` exige
// l'égalité, sinon l'écran promettrait un rythme que l'extension ne tient pas.
const PREUVE_PAR_VISITE = 3;
// ⟦← App.jsx #27⟧
const noterLienEbay = (itemId, pairId, numero, quiPose) => {
  if (!itemId || !pairId) return;
  // (16 nov.) Par la file de la clé (src/modifierCle.js) : appelée EN BOUCLE sur les brouillons,
  // chaque lien part du précédent encore en attente — aucun n'efface l'autre.
  const v = modifierCle(LIENS_EBAY, {}, (l) => {
    if (quiPose === 'brouillon' && l[String(itemId)]) return undefined;   // un lien posé à la main gagne
    l[String(itemId)] = { pairId: String(pairId), numero: numero != null ? String(numero) : null, at: Date.now(), par: quiPose || 'vrm' };
    return l;
  });
  if (v) _fichesEbayMemo.at = 0;
};
// ⟦← App.jsx #28⟧
// Le numéro qu'une annonce eBay PORTE (son SKU) n'est pas fiable pour cette paire :
// la liste « à relier » le dit, avec le geste.
const skuEbayDouteux = (a) => !!(a && numDeSkuEbay(a.sku) && !lienEbay(a.itemId) && numEbayLu(a.sku, a.itemId, null, a.depuis) == null);
// ⟦← App.jsx #29⟧
// Pourquoi une paire « à retirer d'eBay » n'est PAS partie toute seule — dit
// sur sa ligne quand le retrait automatique est allumé (revue du 8 octobre :
// sans ça il lisait « allumé » au-dessus de deux paires qui restaient, et
// concluait que la fonction était cassée). En français, sans jargon (§2.7).
// Les conditions, dites avec les MÊMES bornes que la règle (§5 : la phrase qui
// explique vient de la même source) — pour la confirmation ET la ligne d'état.
const CONDITIONS_RETRAIT_AUTO = () => tr('ebm.retraitAuto.conditions', { h: LISTE_VENTES_FRAICHE_MS / 3600000 });   // (24 déc.) dans la langue du moment
const RAISON_RETRAIT_AUTO = {
  // (24 déc.) des clés de traduction : le texte par tr() à l'affichage
  'pas-su': 'ebm.ra.pas-su',
  'sku': 'ebm.ra.sku',
  'numero-partage': 'ebm.ra.numero-partage',
  'revenue-une-fois': 'ebm.ra.revenue-une-fois',
  'vente-non-confirmee': 'ebm.ra.vente-non-confirmee',
  'compte-bloque': 'ebm.ra.compte-bloque',
  'liste-perimee': 'ebm.ra.liste-perimee',
  'date-pas-sue': 'ebm.ra.date-pas-sue',
  'ebay-apres-vente': 'ebm.ra.ebay-apres-vente',
  'deja-terminee': 'ebm.ra.deja-terminee',
};
// (11 nov., ebay-complet) « Comment faire ? » après la vente : une offre reçue,
// une vente (l'étiquette PRÉPAYÉE se prend dans eBay — l'acheteur a payé le port,
// §2.8), un retour. Des fenêtres guidées, rien n'est envoyé.
function GuidesEbay({ ids = ['offre', 'vente', 'retour'] }) {
  const C = EBAY_SKIN;
  return (
    <div data-ebay-guides={ids.join(',')} style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
      {ids.map((id) => <span key={id} style={{ display: 'flex', alignItems: 'center' }}><span style={{ fontSize: 12, color: C.muted }}>{tr(`ebay.guide.${id}.court`)}</span><BoutonGuideEbay id={id} Feuille={SheetShell} C={C}/></span>)}
    </div>
  );
}
// (11 nov., ebay-complet — ajout validé par Julien) LES REMISES eBAY sur SON clic :
// sur une période (`item_price_markdown`) ou par quantité (`VOLUME_DISCOUNT`), posées
// et retirées ici, la date de FIN toujours dite. Jamais la livraison gratuite (§2.8 :
// la route envoie `applyFreeShipping:false`). Route : api/_lib/ebay-remises.js.
const finTexte = (ms) => dateTr(ms, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
// (9 déc., eBay « de ouf ») Vendre en Europe · Soldes · Authenticité garantie, pour CE compte eBay. Les annonces : la
// même lecture que les remises (`ebay_listings` du compte, projetée) ; undefined en cours · null pas su · [...].
function EbayOuf({ compte = 'principal' }) {
  const [annonces, setAnnonces] = React.useState(undefined);
  React.useEffect(() => { let stop = false; (async () => {
    const cs = await lireComptesEbay().catch(() => null);
    const c = Array.isArray(cs) ? cs.find((x) => x.ref === compte) : null;
    const r = c ? await lireEbayTous('ebay_listings', 'items:data->items,capturedAt:data->>capturedAt', 'items', [c]) : null;
    if (!stop) setAnnonces(r && !r.illisibles.length ? r.items.filter((x) => x && x.itemId) : null);
  })(); return () => { stop = true; }; }, [compte]);
  const corpsCompte = React.useCallback(() => corpsCompteEbay(compte), [compte]);
  const m = marcheEbayDeRef(compte);
  return (
    <div className="ebt-ouf" data-ebay-ouf={compte}>
      {m && m.devise === 'EUR' ? <VendreEurope annonces={annonces} appel={appelEbay} corpsCompte={corpsCompte} confirmer={askConfirm}/> : null}
      <SoldesEbay appel={appelEbay} corpsCompte={corpsCompte} confirmer={askConfirm}/>
      <AuthenticiteEbay annonces={annonces} site={(m && m.site) || 'FR'} appel={appelEbay} corpsCompte={corpsCompte}/>
    </div>
  );
}

function EbayRemises({ compte = 'principal' }) {
  const C = EBAY_SKIN;
  const [liste, setListe] = React.useState(undefined);      // undefined en cours · null pas su · [...]
  const [raison, setRaison] = React.useState('');
  const [annonces, setAnnonces] = React.useState(undefined);
  const [type, setType] = React.useState('periode');
  const remisesTete = usePasLu('remises', liste === null, raison);
  const [remise, setRemise] = React.useState('10');
  const [paliers, setPaliers] = React.useState(['5', '10', '15']);
  const [jours, setJours] = React.useState('7');
  const [choisies, setChoisies] = React.useState({});
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  const [ecartes, setEcartes] = React.useState([]);   // (9 déc.) les articles écartés : sous leur plancher, ou plancher pas su
  const relire = React.useCallback(async () => {
    setListe(undefined);
    const { j } = await appelEbay({ action: 'remises', ...corpsCompteEbay(compte) });
    if (j && j.ok) { setListe(Array.isArray(j.remises) ? j.remises : []); setRaison(''); } else { setListe(null); setRaison((j && j.error) || ''); }
  }, [compte]);
  React.useEffect(() => { relire(); }, [relire]);
  React.useEffect(() => { let stop = false; (async () => {
    const cs = await lireComptesEbay().catch(() => null);
    const c = Array.isArray(cs) ? cs.find((x) => x.ref === compte) : null;
    const r = c ? await lireEbayTous('ebay_listings', 'items:data->items,capturedAt:data->>capturedAt', 'items', [c]) : null;
    if (!stop) setAnnonces(r && !r.illisibles.length ? r.items.filter((x) => x && x.itemId) : null);
  })(); return () => { stop = true; }; }, [compte]);
  const ids = Object.keys(choisies).filter((k) => choisies[k]);
  const fin = Date.now() + Math.max(1, Math.min(30, Number(jours) || 0)) * 86400000;
  const prixApres = (p) => { const n = Number(String(p == null ? '' : p).replace(',', '.')); const r = Number(remise); return Number.isFinite(n) && n > 0 && r > 0 ? Math.round(n * (100 - r)) / 100 : null; };
  const poser = async () => {
    setMsg('');
    if (!ids.length) { setMsg(tr('ebay.remise.aucune')); return; }
    const corps = { action: 'poserremise', type, listingIds: ids, debut: new Date(Date.now() + 60000).toISOString(), fin: new Date(fin).toISOString(), ...(type === 'periode' ? { remise: Number(remise) } : { paliers: paliers.filter((x) => String(x).trim()).map(Number) }), ...corpsCompteEbay(compte) };
    // (9 déc., lot ebay-marketing) LE PLANCHER d'abord : la route dit, SANS rien envoyer, quels articles passeraient sous
    // leur prix plancher (prix mini, sinon ta règle générale) ; ils sont écartés et nommés ici, les autres partent.
    setOccupe(true);
    const { code: cAp, j: ap } = await appelEbay({ ...corps, action: 'remiseapercu' });
    setOccupe(false);
    // (29 déc., revue) une coupure n'est pas un refus ; un refus dit SA raison et le geste (plus « eBay refuse cette annonce »).
    if (!ap || !ap.ok) { setMsg(coupureEbay(cAp, ap) ? tr('rea.promo.coupureApercu') : texteRefusEbay(ap, 'rea.promo.refus')); return; }
    const titreDe = (id) => { const a = (annonces || []).find((x) => String(x.itemId) === String(id)); return (a && a.title) || String(id); };
    const ecartes = Array.isArray(ap.ecartes) ? ap.ecartes : [];
    setEcartes(ecartes);
    if (!(ap.retenus || []).length) { setMsg(tr('emk.remise.aucune')); return; }
    const ditEcartes = ecartes.length ? tr('emk.remise.ecartes', { n: ecartes.length, liste: ecartes.slice(0, 5).map((e) => titreDe(e.itemId)).join(' · ') }) : '';
    corps.listingIds = ap.retenus;
    const ok = await askConfirm({ title: tr('ebay.remise.conf.titre'), desc: [ditEcartes, type === 'periode' ? tr('ebay.remise.conf.periode', { n: corps.listingIds.length, r: Number(remise) }) : tr('ebay.remise.conf.quantite', { n: corps.listingIds.length, paliers: corps.paliers.map((p, i) => `${i + 2}+ : −${p} %`).join(' · ') }), tr('ebay.remise.conf.fin', { date: finTexte(fin) }), tr('ebay.remise.conf.port')].filter(Boolean).join('\n\n'), ok: tr('ebay.remise.conf.ok'), cancel: tr('ebay.conf.annuler') });
    if (!ok) return;
    setOccupe(true);
    const { code: cPose, j } = await appelEbay({ ...corps, confirme: true });
    setOccupe(false);
    setMsg(j && j.ok ? tr('ebay.remise.posee', { date: finTexte(Date.parse(j.fin)) }) : coupureEbay(cPose, j) ? tr('rea.promo.incertain') : texteRefusEbay(j, 'rea.promo.refus'));
    if (j && j.ok) { setChoisies({}); relire(); }
  };
  const retirer = async (p) => {
    const ok = await askConfirm({ title: tr('ebay.remise.retirer.titre', { nom: p.nom }), desc: tr(/RUNNING/i.test(p.etat) ? 'ebay.remise.retirer.pause' : 'ebay.remise.retirer.supprime'), ok: tr('ebay.remise.retirer.ok'), cancel: tr('ebay.conf.annuler') });
    if (!ok) return;
    const { code: cRet, j } = await appelEbay({ action: 'retirerremise', id: p.id, confirme: true, ...corpsCompteEbay(compte) });
    setMsg(j && j.ok ? tr('ebay.remise.retiree') : coupureEbay(cRet, j) ? tr('rea.promo.incertain') : texteRefusEbay(j, 'rea.promo.refusRetrait'));
    relire();
  };
  const inp = { boxSizing: 'border-box', border: `1px solid ${C.border}`, background: C.card2 || C.card, color: C.text, borderRadius: 12, padding: '9px 11px', fontSize: 17, fontFamily: 'inherit', minHeight: 44 };
  return (
    <section data-ebay-remises={liste === undefined ? 'charge' : liste === null ? 'passu' : String(liste.length)} style={{ marginTop: 16, border: `1px solid ${C.border}`, borderRadius: 14, background: C.card, padding: 14 }}>
      <h3 style={{ margin: '0 0 4px', fontSize: 17, color: C.text }}>{tr('ebay.remise.titre')}</h3>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: C.muted }}>{tr('ebay.remise.sous')}</p>
      {liste === undefined ? <p style={{ fontSize: 13, color: C.muted }}>…</p> : liste === null ? <p data-ebay-remises-passu style={{ fontSize: 13, color: C.muted }}>{remisesTete ? '—' : <>{tr('ebay.remise.passu')} {raison}</>}</p> : liste.length ? (
        <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
          {liste.map((p) => (
            <div key={p.id} data-ebay-remise={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
              <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{p.nom || tr(`ebay.remise.type.${p.type}`)}</div>
                <div data-ebay-remise-fin={p.fin || ''} style={{ fontSize: 12, color: C.muted }}>{tr(`ebay.remise.type.${p.type}`)} · {p.fin ? tr('ebay.remise.finLe', { date: finTexte(Date.parse(p.fin)) }) : tr('ebay.remise.finPasSu')}</div>
              </div>
              {!/ENDED/i.test(p.etat) && <Bouton variante="secondaire" data-ebay-remise-retirer={p.id} onClick={() => retirer(p)}>{tr('ebay.remise.retirer.ok')}</Bouton>}
            </div>
          ))}
        </div>
      ) : <p data-ebay-remises-vide style={{ fontSize: 13, color: C.muted }}>{tr('ebay.remise.aucuneEnCours')}</p>}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {['periode', 'quantite'].map((t) => <button key={t} type="button" aria-pressed={type === t} data-ebay-remise-type={t} onClick={() => setType(t)} style={{ minHeight: 44, border: `1px solid ${type === t ? C.accent : C.border}`, background: type === t ? `${C.accent}12` : 'transparent', color: C.text, borderRadius: 12, padding: '0 12px', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{tr(`ebay.remise.type.${t}`)}</button>)}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
        {type === 'periode'
          ? <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: C.text }}>{tr('ebay.remise.pourcent')}<input data-ebay-remise-pct inputMode="numeric" value={remise} onChange={(e) => setRemise(e.target.value.replace(/\D/g, '').slice(0, 2))} style={{ ...inp, width: 70 }}/>%</label>
          : paliers.map((v, i) => <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: C.text }}>{tr('ebay.remise.palier', { n: i + 2 })}<input data-ebay-remise-palier={i} inputMode="numeric" value={v} onChange={(e) => setPaliers((l) => l.map((x, k) => (k === i ? e.target.value.replace(/\D/g, '').slice(0, 2) : x)))} style={{ ...inp, width: 64 }}/>%</label>)}
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: C.text }}>{tr('ebay.remise.duree')}<input data-ebay-remise-jours inputMode="numeric" value={jours} onChange={(e) => setJours(e.target.value.replace(/\D/g, '').slice(0, 2))} style={{ ...inp, width: 64 }}/></label>
      </div>
      <p data-ebay-remise-fin-prevue style={{ fontSize: 13, color: C.text, margin: '0 0 10px' }}>{tr('ebay.remise.finPrevue', { date: finTexte(fin) })}</p>
      {annonces === undefined ? <p style={{ fontSize: 13, color: C.muted }}>…</p> : annonces === null ? <p style={{ fontSize: 13, color: C.muted }}>{tr('ebay.remise.annoncesPasSu')}</p> : (
        <div style={{ display: 'grid', gap: 4, maxHeight: 260, overflowY: 'auto', marginBottom: 10 }}>
          {annonces.slice(0, 200).map((a) => { const id = String(a.itemId); const pa = prixApres(a.price); return (
            <label key={id} data-ebay-remise-annonce={id} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15, color: C.text, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!choisies[id]} onChange={(e) => setChoisies((c) => ({ ...c, [id]: e.target.checked }))} style={{ width: 22, height: 22 }}/>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title || id}</span>
              {type === 'periode' && pa != null ? <span data-ebay-remise-prix={pa} style={{ flexShrink: 0, fontSize: 13, color: C.muted }}>{tr('ebay.remise.prixApres', { prix: eurEbay(pa) })}</span> : null}
            </label>
          ); })}
        </div>
      )}
      <Bouton variante="primaire" occupe={occupe} data-ebay-remise-poser="" onClick={poser}>{tr('ebay.remise.poser', { n: ids.length })}</Bouton>
      {ecartes.length ? <p data-ebay-remise-ecartes={ecartes.length} style={{ fontSize: 13, color: C.muted, margin: '8px 0 0' }}>{tr('emk.remise.ecartes.court', { n: ecartes.length })}</p> : null}
      {msg && <p role="status" data-ebay-remise-msg style={{ fontSize: 13, color: C.text, marginTop: 8 }}>{msg}</p>}
    </section>
  );
}
export { EbayAnnonces, EbayConnexion, EbayVentes, GuidesEbay, EbayRemises, EbayOuf, preparerBrouillonPartout, publierBrouillonEbayMaintenant, categoriesEbayPour, manquesEbayPour, traiterPrevuesEbay, annulerHeureEbay, changerHeureEbay };
