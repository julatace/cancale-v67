// ══════════════════════════════════════════════════════════════════════════
//  ANNONCES — LE BRANCHEMENT DE L'ÉCRAN NATIF (19 nov. 2026)
//
//  Julien : « je veux que tout soit comme Vinted, avec toutes les informations à côté : les prix minimum
//  acceptés, relier un achat, relié à Vinted. Ce n'est pas parce que Vinted est ma plateforme principale
//  que c'est la plateforme principale des autres. »
//
//  Ici seulement les LECTURES et les ÉCRITURES ; la vue est src/natif/ecrans/Annonces.jsx, les règles
//  src/articles/ (modele, sources). Chaque site est lu par SES règles, celles que l'app applique déjà :
//    · Vinted : `fetchVintedListings` (<enligne-regle>), compte par compte, comme le Stock ;
//    · Leboncoin : `lbc_listings` (projeté) + `lbc_ventes`, `annonceLbcEnVente` / `etatEnLigneLbc`,
//      N° par `numeroLbcIdentite` — TOUTES ses annonces, plus seulement celles « reliées » (le défaut du 19 nov.) ;
//    · eBay : `lireEbayTous` (`ebay_listings`), N° par `numEbayLu` (SKU, lien, N° propre) ;
//    · Vestiaire : `vc_listings` projeté, `etatAnnonceVcBrut`, `numVcAnnonce`.
//  Une lecture ratée ⇒ ce site est « pas su », NOMMÉ en pied (jamais « aucune annonce »).
//  Les faits (acheté, prix mini) s'écrivent par `gesteVrm` (`opsFait` : la fiche Vinted si l'article en a une,
//  sinon `vrm_articles_sites` sous l'identifiant de l'annonce de SON site), relus juste avant : carte pas lue ⇒ rien.
//  Les actions passent par l'écran Annonces Vinted d'hier (monté, caché) : `demanderActionAnnonces`.
// ══════════════════════════════════════════════════════════════════════════
import { useHeureDonnees } from '../heureDonnees.js';
import { TRI_ANNONCES_DEFAUT, triAnnoncesVersTel, triTelVersAnnonces, triAnnoncesVersColonne, triColonneVersAnnonces, estFiltreAnnoncesAvant } from '../repriseSynchro.js';   // (4 déc.) le tri retenu
import { vendReel } from '../profilVendeur.js';   // (28 nov., main-vert) Sneakers seulement
import { agirMaintenant, envoyerSerie, envoyerGeste, dire, republierDansApp, useFaitsAgir, jugerCibles, agirOuPanneau, suivreCommande } from '../agir/porte.js';
import { ciblesSuppression, supprimerEnMasse, SUPPRESSION_MAX, SUPPRESSION_SERIE_OUVERTE } from '../agir/supprimerMasse.js';   // (22 déc., concurrents-vinted) supprimer plusieurs annonces, une à une   // (24 nov., lot agir-tout)
import { texteRaison, texteCourt } from '../agir/Agir.jsx';
// (1er déc., agir-connecte-partout) Le refus de la PORTE d'une action de sélection : la ligne courte (la même partout), le code et
// la phrase longue (infobulle) — `porte: true` éteint le geste d'avance sur la rangée et dans « ⋯ » (src/natif/ecrans/Annonces.jsx).
const refusPorte = (v) => ({ ok: false, porte: true, raison: texteCourt(v), code: (v && v.raison) || '', long: texteRaison(v), verdict: v });
import { useComptesBloques } from '../compteBloqueEtat.js';
import { etatLienLu, propositionLu, relierDepuisListe, queSurCeSite, ouvrirLiaison, abonnerLiaison, demanderLiaison } from '../liaisonEtat.js';   // (20 nov.) relier depuis la liste
import React from 'react';
import { lireEspacePage } from '../navigation/espaces.js';   // (23 déc.) l'espace d'un site (src/navigation/espaces.js)
import { useEcranGardeMontre } from '../ecransGardes.jsx';
import { etatsFiligrane, abonnerEtatsFiligrane, etatFiligraneArticle } from '../filigraneAttente.js';   // (20 déc.) la nouvelle annonce n'est jamais muette
import { ouvrirLigne, cleLigne } from '../ficheLigne.js';   // (12 déc., onglets-justes) la fiche d'un article s'ouvre par SON identité
import { lazySur } from '../chargementSur.js';
import { tr } from '../i18n/index.js';
import { poserArticlesSneakers, poserPreselectionSneakers } from '../sneakers/stockage.js';   // (28 nov., lot sneakers-cote)
import VueAnnonces, { FeuilleFait } from '../natif/ecrans/Annonces.jsx';
// (24 déc., etiquetage-depart) L'emplacement N° de chaque article : le toucher modifie le N° (src/etiquetage/numeroManuelApp.js) ;
// offre sans numérotation (Gratuit, 9,99 €) ⇒ la feuille propose l'offre à 19,99 € (l'écran des offres, jamais un paiement direct).
import { poserNumeroManuel, offreNumerosOuverte, annonceVintedDe, clavierNumeroManuel } from '../etiquetage/numeroManuelApp.js';
import { CLE_LIEN_NUMERO } from '../lienAnnonce.js';   // (24 déc., train ext 19 `numtuile`) ?annonce=<id>&numero=modifier
import { ouvrirOffres } from '../abonnement/ouvrirOffres.js';
import { lectureNumeroDe, attributionPermise } from '../abonnement/numerosOffre.js';
import { reglePlanCourante } from '../abonnement/planVentes.js';
import { suivreAbonnement, abonnementPublie } from '../abonnement/etatAbonnement.js';
import { numeroVendeurDe } from '../etiquetage/numeroVendeurApp.js';
import { CLE_NUMERO_ECRIT, lireReglageNumeroEcrit, lireNumeroEcrit } from '../numeroEcrit.js';
import { BrouillonsAValider as BrouillonsAValiderTous } from '../agir/BrouillonsAValider.jsx';   // (15 déc., republier-modes) « Brouillon prêt · à valider »
import { prixAVerifier, marquerVu as marquerVuPrix, CLE_PRIX_VERIFIES } from '../prixAVerifier.js';   // (24 déc., proposition 113) prix à vérifier
import PrixAVerifier from '../PrixAVerifier.jsx';
import { CLE_PRIX_LUS } from '../historiquePrix.js';
import { gardeCentimes as gardeCentimesPav } from '../gardePrix.js';   // (15 déc., republier-modes) « Brouillon prêt · à valider »
// (29 nov., lot en-attente) le dossier « En attente de publication » : chargé à la demande, en tête de la liste.
import { ouvrirPreparerPhotos } from '../enAttente/preparer.js';   // (1er déc., lot debutant-1) « Publier un article » = un nouvel article
const DossierEnAttente = lazySur(() => import('../enAttente/EnAttente.jsx'));
import { RangeePublications } from '../enAttente/publicationsEntree.jsx';   // (27 déc.) « Publications en attente · N »
import PlaceDossier from '../enAttente/PlaceDossier.jsx';   // (8 déc., cases-fixes) sa place, tenue pendant l'import
// (27 nov., choix de Julien) « Paires qui dorment » : LE plan (src/pairesDorment.js) et sa vue.
import { planPairesDorment, selectCourbesPlan } from '../pairesDorment.js';
import { sitesProposes, estBientotIci, usePlateformesOuvertes } from '../plateformesOuvertesApp.js';
import { EntreePairesDorment, FeuillePairesDorment } from '../natif/ecrans/PairesDorment.jsx';
import { issueTexte as issueTexteAgir } from '../agir/Agir.jsx';
import { BoutonBlanc } from '../natif/v4.jsx';
import { Bouton } from '../natif/index.js';
import { useGesteRienLu } from '../rienLu.js';   // (24 déc., nouvel-utilisateur) le geste de « Pas encore lu »
import { useAucunCompte } from '../aucunCompte.js';   // (17 déc., vendeur-neuf) « Relier un compte » : le MÊME plein blanc que Ventes, Achats, Messages
import { LogoSite } from '../natif/LogoSite.jsx';   // (25 nov., logo-vinted-pp) le logo du site dans l'en-tête de chaque compte : le MÊME V que sur Ventes (couleur de marque, 20 px) — l'ancien (SelecteurSites, à l'encre) sortait noir
import { poserSourcePhotosComptes } from '../natif/visuel/photosProfil.js';   // (25 nov.) la photo de profil de chaque compte, une lecture partagée
import { useFamillesTaille, familleArticleTaille } from '../famillesTailleLecture.js';
import { nomFamille, nomValeur } from '../famillesTailleNoms.js';
import { indexer as indexerFacettes, filtrerFacettes, filtrerFacettes as filtrerFacettesF, nombreChoix as nombreChoixF, optionsFacettes, choixPropre as choixPropreF, choixVide as choixVideF, signature as signatureF, lireChoix as lireChoixFacettes, ecrireChoix as ecrireChoixFacettes, libelleChoix as libelleFacette } from '../articles/facettes.js';   // (17 déc., annonces-filtres)
import { construireArticles, filtrerArticles, compterArticles, trierArticles, opsFait, limitesDe, NOM_SITE, CLE_ARTICLES, statutTableau, comptesDesArticles, SITES, STATUTS_EN_LIGNE } from '../articles/modele.js';
import { profilsVcDe } from '../vestiaire/compteVc.js';   // (12 déc., lot vestiaire) le pseudo LU d'un compte Vestiaire
import { annoncesVinted, annoncesLeboncoin, annoncesEbay, annoncesVestiaire, annoncesVintedVendues, compteVcAnnonce, etatLbcHorsVente } from '../articles/sources.js';
// (1er déc., ebay-parite ; 2 déc. : budget de démarrage) eBay comme Vinted : terminées, vendues et ses gestes vivent dans
// src/ebayAnnonces.js, chargé quand la liste se LIT (cet écran est préchargé au calme, ce module non).
let _EB = null;
const chargerEB = () => import('../ebayAnnonces.js').then((m) => { _EB = m; return m; });
import { LIENS_VENTE_MAIL } from '../venteMailAnnonce.js';
import { ventesEmailAnnonces } from '../ventesEmailAnnonces.js';   // (18 déc.) les ventes vues par e-mail, dans Annonces (même liste que Ventes)   // (24 nov.) l'annonce vendue par e-mail
import { photoArticle } from '../photosArticles.js';
import { groupesParCompte } from '../natif/ecrans/annoncesComptes.js';   // (22 nov.) le nombre de rangées d'un site (filtre Site)   // (22 nov.) la photo d'une vente Vinted (« Vendue »)
import { CLE_VUES_LUES, noterVuesLues, vuesFavorisEnLigne, publierVuesFavoris, lectureUtile } from '../vuesFavoris.js';
import { brouillonSorti, origineBrouillon } from '../articles/brouillonsOrigine.js';   // (31 déc.) d'où vient un brouillon, et s'il est encore là
import { grouperArticles } from '../articles/groupesArticles.js';
import { pubEnLigne, publierEnLigne } from '../annoncesEnLignePub.js';   // (19 déc., onglets-sites) « en ligne » par site, pour l'onglet d'un site
import { useSommes } from '../abonnement/ChiffreFerme.jsx';
import { valeurStockAffiche, publierStockValeur } from '../stockValeurAffiche.js';
import { etatEnLigneLbc, vueDansLectureLbc } from '../enLigneLbc.js';
import { annuaireLbc } from '../plateformes.js';
import { numVcAnnonce } from '../../api/_lib/vestiaire-regle.js';
import { etatDeVc } from '../enLigneVc.js';   // (26 nov.) « en ligne » / « vendue » Vestiaire : LA règle (Stock, écran Vestiaire)
import { annonceLbcALui, comptesLbcProuves, comptesLbcSession, fetchVintedListings, lbcListingsSession, lireBaseRelue, lireProfilsVestiaire, SUPABASE_URL, lireEbayTous, SEL_EBAY_ANNONCES, SEL_EBAY_COMMANDES, commandeEbayEngagee, appelEbay, corpsCompteEbay, numEbayLu, numeroLbcIdentite,
  BarreHautSlot, annonceLbcEnVente, annoncesLbcVendues, lbcSortieDe, useProfilVendeur, lienEbay, cleNum, fmt, gesteVrm, load, save, AUTH, Icon, PhotoVinted, ARegler, lireTout, useVueSession, numerosVcEffectifs, comptesStockEcartes, toast, demanderActionAnnonces, askConfirm, ANNONCES_RETIREES, lirePreuvesVenteVinted, prendreVue, fetchTxnItemIds, ventesCoqueLues, ventesEmailCoqueLues, ventesConnuesCoque, lireVentesEmail, photoKey, STUDIO_BASE , isCloudReady as nuageEstPret, onCloudReady as quandNuagePret, modifierCle, chargerPublie } from '../App.jsx';
import { optionsMemeArticle } from '../App.jsx';   // (1er janv. 2027) ce qu'IL a dit du même fichier photo
import { ouvrirPanneau, panneauEnRetard, gesteDuPanneau } from '../ouvrirPanneau.js';
// (22 nov., choix n° 35) « Photo en double » : la règle d'identité par le FICHIER photo exact (src/photoEnDouble.js).
import { numerotationReglee, abonnerNumerotation } from '../numerotationEtat.js';
import { photosEnDouble, numerosEnExemplaires, refuserGroupe, CLE_PHOTO_DOUBLE_NON } from '../photoEnDouble.js';
import PhotoEnDouble from '../natif/ecrans/PhotoEnDouble.jsx';
import { annoncesFroides } from '../qualite/annonces.js';   // (23 déc., ext-qualite) « Ne plaisent pas » : beaucoup vues, presque pas aimées
import AnnoncesFroides from '../qualite/AnnoncesFroides.jsx';
// (21 nov., prio-recherche) « À republier en priorité » : LA règle (src/republierPriorite.js), la vue, et ses exclusions.
import { republierEnPriorite, lireReglagePrio, publierPriorite, CLE_SEUIL_DORMENT, CLE_PAR_JOUR } from '../republierPriorite.js';
import RepublierPriorite, { usePrioSelection, PleinRepublier } from '../natif/ecrans/RepublierPriorite.jsx';
import Stagnantes from '../republier/Stagnantes.jsx';   // (24 déc., republier-stagnantes) « Ces N annonces stagnent » + « Republier ces N »
import { annoncesStagnantes } from '../republier/stagnantes.js';
import { CLE_REGLAGE as CLE_REGLAGE_STAG } from '../quoiRepublier.js';
// (23 déc., finitions-ebay — décision de Julien) Les « meilleures heures » par compte sont RETIRÉES (src/meilleureHeure/ supprimé ;
// `scripts/audit-sans-meilleure-heure.cjs`). L'heure de republication, c'est LUI qui la choisit.
import { NE_PAS_TOUCHER_CLE, negociationsPubliees, raisonSelection, cleRaisonSelection, gaProtege } from '../gardesAutomatismes.js';   // (24 déc., propositions 201-212)
import { CLE_PUB_OSR } from '../offresSansReponse.js';
import { comptesPersonnels, CLE_ROLES_COMPTES } from '../rolesComptes.js';
import { enLitigeConnus, abonnerLitiges } from '../litigesEnCours.js';
import { ACTIONS_EXTENSION, PANNEAU_DE_SELECTION } from '../actionsExtension.js';
import { plusVue, joursPlusVue, CLE_PLUS_VUE_JOURS } from '../plusVue.js';   // (22 nov., choix 27) « Plus vue depuis N j »
import { lireRelevesEnLigne } from '../plusVueLecture.js';
import { propositionsBaisse, noterProposees, avecJamais, CLE_BAISSE_JAMAIS, CLE_BAISSE_PROPOSEES } from '../baisseProposee.js';   // (1er déc., lot baisse-notif)
import { regleGeneraleApp, PRIX_REF_LIGNE } from '../plancherPrix.js';   // (23 déc.) règle générale, prix de référence
import { lireLigneVeille } from '../veilleLigne.js';
import { REGLE_CLE as CLE_REGLE_BAISSE } from '../reglesAuto.js';
import { BaissesProposees } from '../natif/ecrans/BaissesProposees.jsx';
import { courbesParCompte, jourParis } from '../essoufflement.js';   // (28 nov.) « S'essouffle » : LA règle (courbes plates, gain estimé)
import { lireCourbesEssoufflement } from '../essoufflementLecture.js';
import { useFiltreSites, useFiltreComptes, BarreSitesComptes } from '../natif/FiltrePlateformes.jsx';
import { useOrdinateur as useOrdiAE } from '../natif/Coque.jsx';   // (25 nov.) le filtre par plateforme de l'onglet
import { optionsSites, sitesEffectifs, comptesEffectifs } from '../filtrePlateforme.js';
import { deCoteDuNumero, CLE_DE_COTE } from '../argent/constatsDecisions.js';   // (29 déc., revue) mis de côté : jamais proposé à republier
import { lireSupprimes } from '../comptesSupprimes.js';   // (21 nov.) un compte supprimé pour de bon n'est jamais relu   // (20 nov.) la pause Leboncoin : dans l'extension

const JOUR = 24 * 3600 * 1000;
const ACTIONS = [
  // (14 déc., republier-main-cote — Julien : « quand tu appuies sur publier, tu choisis avec l'extension ou à la main ») UN geste
  // « Republier » : il ouvre le CHOIX (src/agir/ChoixRepublier.jsx, monté par l'écran Annonces Vinted caché) ; « à la main » n'est
  // plus une action à part. Pas de porte ici (la voie « à la main » ne demande pas l'extension) : le choix juge chaque voie.
  { cle: 'recreer', libelle: 'egalite.action.republier', icone: 'sync', etats: ['enligne'], courante: true, choix: true },
  { cle: 'versBrouillon', libelle: 'egalite.action.versBrouillon', icone: 'archive', etats: ['enligne'], robot: true },
  { cle: 'enLigne', libelle: 'egalite.action.enLigne', icone: 'play', etats: ['brouillon'], robot: true },
  // (17 déc., actions-groupees) « Baisser » : la feuille des actions groupées (src/agir/ActionsGroupees.jsx) — −x % ou −x €, sur
  // Vinted, Leboncoin et Vestiaire (la file `prix`), le PLANCHER jamais franchi (prix mini, sinon ta règle générale ; sans ⇒ sauté, dit).
  { cle: 'baisser', libelle: 'egalite.action.baisser', icone: 'tag', etats: ['enligne'], courante: true, tousSites: true, sites: ['vinted', 'leboncoin', 'vestiaire'] },
  // (17 déc., actions-groupees) « Masquer / Démasquer » (Vinted, la file `masquer` / `afficher`), réversible.
  { cle: 'masquer', libelle: 'ag.action.masquer', icone: 'eyeOff', etats: ['enligne', 'masquee'], groupe: true },
  // (7 déc., Julien : « tu fais tout comme Vintex ») « Modifier les articles » : la feuille « Éditer les annonces » (titre, description,
  // prix, taille) quand l'extension a le compte (la file) ; sinon le panneau de l'extension, comme avant. Sous « Avancé » (premier niveau plein).
  { cle: 'modifier', libelle: 'egalite.action.modifier', icone: 'pencil', etats: ['enligne'] },
  // (22 déc., concurrents-vinted) « Supprimer » plusieurs annonces Vinted : SON choix, SA confirmation « Supprimer N annonces ? »
  // (irréversible), puis une à une par l'extension (src/agir/supprimerMasse.js : arrêt au premier signal du compte, 10 au plus).
  // ÉTEINTE tant que Julien n'a pas validé (`SUPPRESSION_SERIE_OUVERTE`, src/agir/supprimerMasse.js) : absente de la liste.
  // (23 déc., Julien : « supprimer un brouillon ») + ses BROUILLONS Vinted : la même série, chaque brouillon part en « Supprimer le
  //    brouillon » (`brouillon: true` : l'extension relit son dressing et ne supprime QUE si c'est un brouillon de CE compte).
  ...(SUPPRESSION_SERIE_OUVERTE ? [{ cle: 'supprimer', libelle: 'sm.action', icone: 'trash', etats: ['enligne', 'masquee', 'brouillon'] }] : []),
  { cle: 'partout', libelle: 'egalite.action.partout', icone: 'plateformes', etats: ['enligne'], tousSites: true, courante: true },
  // (19 nov., publier-agent) « Publier sur… » : l'agent sans IA remplit chaque site depuis la fiche article neutre (src/publier/).
  { cle: 'agent', libelle: 'agent.action', icone: 'automatique', etats: ['enligne'], tousSites: true },
];
const cleActionTr = { supprimer: 'supprimer', masquer: 'masquer', recreer: 'republier', main: 'main', versBrouillon: 'versBrouillon', enLigne: 'enLigne', baisser: 'baisser', partout: 'partout', modifier: 'modifier' };
// (20 nov., chasse-bugs) `lazySur` comme partout (audit-ouverture) : un morceau qui rate après une mise en ligne est relancé,
// puis rechargement propre ou « Mettre à jour VRM » — plus « Cet écran a un souci » sur « Publier sur… ».
const PublierAgent = lazySur(() => import('./PublierAgent.jsx'));
// (17 déc., actions-groupees) La feuille Baisser · Masquer des actions groupées, chargée à la demande.
const FeuilleGroupee = lazySur(() => import('../agir/ActionsGroupees.jsx'));
const vintedDe = (a) => a.annonces.find((x) => x.site === 'vinted') || null;
const propreJournal = (journal, site, id) => { const e = journal && journal['propre:' + site + ':' + id]; return !!(e && typeof e === 'object' && e.actif !== false); };

// Toutes les annonces de tous ses sites, dans la forme commune. Rend { annonces, manque: [site] } ou null (rien lu).
// (21 nov., fluidité — capture iPhone de Julien : Annonces en squelette, qui ne finissait pas) Une lecture qui ne répond
// JAMAIS (réseau du téléphone qui se perd, requête pendue) retenait toute la liste : `Promise.all` attendait pour toujours.
// Chaque lecture a maintenant sa borne : passé ce temps, elle vaut « pas su » (le site est dit dans « ce qui manque »),
// jamais un squelette éternel. Une lecture lente qui finit APRÈS sa borne n'est pas perdue : elle demande une relecture de
// l'écran (`vrm:annonces-relire`), qui la trouve alors en cache ou la refait.
export const BORNE_LECTURE_MS = 8000;
export const EVT_RELIRE_ANNONCES = 'vrm:annonces-relire';
let _relireTardAt = 0;
// (1er janv. 2027, banc cases-fixes) Les lectures passées « pas su » par leur borne et TOUJOURS en route : leur réponse peut encore arriver.
let _enRetard = 0;
export const TENUE_RETARD_MS = 12000;
export const borneLecture = (p, ms = BORNE_LECTURE_MS, repli = null) => new Promise((ok) => {
  let passe = false;
  const t = setTimeout(() => { passe = true; _enRetard++; ok(repli); }, ms);
  Promise.resolve(p).then((v) => {
    clearTimeout(t);
    if (!passe) { ok(v); return; }
    _enRetard--;
    // Une fois par minute au plus : une lecture toujours plus lente que sa borne ne relance pas l'écran en boucle.
    if (v != null && Date.now() - _relireTardAt > 60000) { _relireTardAt = Date.now(); try { window.dispatchEvent(new CustomEvent(EVT_RELIRE_ANNONCES)); } catch (_) {} }
  }, () => { clearTimeout(t); if (passe) _enRetard--; else ok(repli); });
});
// (21 nov., Julien : « quand un compte est ban je veux quand même pouvoir voir les annonces qu'il y avait dessus »)
// Mesuré sur la base (lecture seule, 21 nov.) : deux comptes en pause ; le dressing de l'un, recapté APRÈS le blocage, ne porte
// plus que ses 3 ventes (ses 2 annonces en vente ont disparu de la capture), l'autre n'a plus de dressing ; aucune lecture publique.
// Elles disparaissaient pour TROIS raisons : (1) le compte en pause était retiré de la liste des comptes lus ; (2) un compte
// « retiré pour de bon » (`vrm_annonces_retirees`) ou masqué était écarté par `comptesStockEcartes` ; (3) la règle « en ligne »
// rend absentes celles que Vinted ne montre plus — et la capture d'après le blocage ne les porte plus du tout.
// Désormais un compte BLOQUÉ (« banni » lu, ou SON choix « pause », ou retiré pour de bon), lié et pas supprimé, est lu :
//   · en pause / retiré ⇒ toutes ses annonces passent « bloque » (hors de « en ligne » et des totaux, comme la pause le dit) ;
//   · « banni » lu sans pause ⇒ la règle « en ligne » décide de ce que Vinted montre encore ; le reste devient « bloque » ;
//   · la DERNIÈRE TRACE : ce que sa lecture ne montre plus sans vente (`autres`), puis SES FICHES (`vinted_annonce_numeros`,
//     même `accountId`) qu'aucune lecture ne porte, qu'aucune preuve ne dit vendues (dressing, transactions, bordereaux,
//     `vinted_annonces_vendues`) et qu'il n'a pas déclarées perdues. Preuves de vente pas lues ⇒ aucune fiche (on ne montre pas
//     une paire peut-être vendue). Datées : « lu le » (sa lecture), « vue en ligne le » (`vrm_vus_en_ligne`), « N° posé le ».
// Aucune règle « en ligne » n’est touchée : « bloque » a son segment à part (« Bloqués »), n’entre dans aucun total ni aucune action.
// (22 nov.) Les ventes de la coque : déjà lues, sinon attendues (au plus 20 s) — `null` (pas lues) ⇒ aucune « Vendue » ajoutée.
const ventesLuesBientot = () => new Promise((ok) => {
  const v = ventesCoqueLues(); if (v !== undefined) { ok(v); return; }
  let fin = false; const f = () => { const x = ventesCoqueLues(); if (x === undefined || fin) return; fin = true; window.removeEventListener('vrm:ventes-coque', f); clearTimeout(t); ok(x); };
  const t = setTimeout(() => { if (fin) return; fin = true; window.removeEventListener('vrm:ventes-coque', f); ok(null); }, 20000);
  window.addEventListener('vrm:ventes-coque', f);
});
// (29 déc., revue) Le registre des mis de côté (par SON N°, une identité) : la même lecture que Comptabilité.
const deCoteIci = () => { const reg = load(CLE_DE_COTE, {}) || {}; return (n) => !!deCoteDuNumero(reg, n, cleNum); };
const RienIci = () => null;   // (29 déc., revue) une carte qui n'a rien à faire sur ce site
export async function lireAnnoncesEgalite(accounts, { pause = new Set(), bannis = new Set() } = {}) {
  const horsCompte = comptesStockEcartes();
  const retirees = (() => { try { const m = load(ANNONCES_RETIREES, {}); return new Set(m && typeof m === 'object' && !Array.isArray(m) ? Object.keys(m).map(String) : []); } catch (_) { return new Set(); } })();
  const supprimes = (() => { try { return new Set([...(lireSupprimes() || [])].map(String)); } catch (_) { return new Set(); } })();
  const bloqueDe = (uid) => (pause.has(uid) || retirees.has(uid) ? 'horsLigne' : bannis.has(uid) ? 'banni' : '');
  const accs = (accounts || []).filter((a) => { if (!a || a.vinted_user_id == null) return false; const u = String(a.vinted_user_id);
    return !horsCompte({ accountId: u }) || (!!bloqueDe(u) && !supprimes.has(u)); });
  const manque = [];
  const [vinted, ls, vr, eb, vc, annu, vcv, ebSup, vcProf] = await Promise.all([
    Promise.all(accs.map(async (acc) => {
      const uid = String(acc.vinted_user_id);
      let r; try { r = await borneLecture(fetchVintedListings(acc, 1, {})); } catch (_) { r = null; }
      const bl = bloqueDe(uid);
      if (!r || !r.ok) return { uid, pseudo: String(acc.login || acc.username || ''), ok: false, bloque: bl, jamais: !!(r && r.jamais) };
      return { uid, pseudo: String(acc.login || acc.username || ''), ok: true, lu: Number.isFinite(r.lu) ? r.lu : null, enLigne: r.items || [], aConfirmer: r.aConfirmer || [], masquees: r.masquees || [], brouillons: r.brouillons || [],
        bloque: bl, autres: r.autres || [], capte: Number.isFinite(r.capte) ? r.capte : null, soldIds: r.soldIds || [], vendusDressing: r.vendusDressing || [],
        // (22 nov.) « Retirée » : ce que Vinted ne montre plus et qui n'est PAS une vente (fermée sans « sold », absente d'une
        // lecture plus récente) — un compte bloqué les garde en traces, les autres les montrent « retirée ».
        retirees: bl ? [] : (r.autres || []) };
    })),
    borneLecture(lbcListingsSession()),
    borneLecture(lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_ventes&select=ventes:data->ventes`)),
    borneLecture(lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items')),
    borneLecture(lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,liens:data->liens,capturedAt:data->>capturedAt`)),
    borneLecture(lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=a:data->accounts`)),
    // (26 nov., fiabilité VC) Les ventes Vestiaire (projetées) : une vente lue, pas annulée, prouve « vendue » — comme l'écran
    // Vestiaire et le Stock. Avant, aucune n'était lue ici : une annonce vendue restait « En ligne » jusqu'à la relecture.
    borneLecture(lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_ventes&select=ventes:data->ventes`)),
    // (1er déc., ebay-parite) eBay comme Vinted : ses annonces TERMINÉES sans vente (« Retirées ») et ses VENDUES (la commande
    // engagée prouve la vente ; une annonce vendue quitte la liste en ligne d'eBay). Projetées ; pas lues ⇒ rien n'en est tiré.
    borneLecture(chargerEB().then((m) => m.lireEbaySup({ lireEbayTous, SEL_EBAY_COMMANDES }), () => null)),
    // (12 déc., lot vestiaire) Le pseudo public des comptes Vestiaire (ext. 5.608, projeté) : le nom du groupe, comme Messages.
    // Une lecture ratée ⇒ le n° du compte, comme avant (rien d'inventé).
    borneLecture(lireProfilsVestiaire()).catch(() => null),
  ]);
  const journal = load('vrm_liaison_sites', {}) || {};
  const out = [];
  // (24 déc., nouvel-utilisateur) Un dressing JAMAIS lu (aucune ligne) n'est pas une lecture ratée : il va dans `jamais` (ses
  // pseudos), l'écran dit « Pas encore lu » et le geste. Une seule lecture vraiment ratée ⇒ « manque », comme avant.
  if (vinted.some((c) => !c.ok && !c.bloque && !c.jamais)) manque.push('vinted');
  const jamais = vinted.filter((c) => !c.ok && !c.bloque && c.jamais).map((c) => c.pseudo || ('#' + c.uid));
  out.push(...annoncesVinted(vinted.map((c) => {
    if (!c.bloque) return c;
    const t = (ms) => (Number.isFinite(ms) ? ms : null);
    // (1) ce que sa lecture porte encore mais ne montre plus (absente, fermée sans vente) — tout de suite.
    return { ...c, horsLigne: c.bloque === 'horsLigne', traces: (c.autres || []).map((it) => ({ it, le: t(c.lu) != null ? c.lu : t(c.capte), par: 'lecture' })) };
  })));
  // (2) SES fiches : en SECOND temps (`tracesFiches`, après les preuves de vente) — la liste ne les attend pas.
  const bloques = vinted.filter((c) => c.bloque).map((c) => ({ uid: c.uid, pseudo: c.pseudo, horsLigne: c.bloque === 'horsLigne', soldIds: c.soldIds || [],
    deja: [...(c.enLigne || []), ...(c.aConfirmer || []), ...(c.masquees || []), ...(c.brouillons || []), ...(c.autres || [])].map((x) => String(x && x.id)) }));
  // Leboncoin
  if (ls && ls.items && Array.isArray(vr)) {
    const vendues = annoncesLbcVendues((vr[0] && vr[0].ventes) || {});
    const liens = { ...(load('vrm_lbc_liens', {}) || {}) };
    const noms = Array.isArray(annu) ? annuaireLbc((annu[0] && annu[0].a) || {}) : null;
    // (20 nov.) Seules SES annonces : compte prouvé par une vente ou une session vue, ou référence VRM (`annonceLbcALui`).
    const prouves = new Set([...comptesLbcProuves((vr[0] && vr[0].ventes) || {}, ls.items), ...(Array.isArray(annu) ? comptesLbcSession((annu[0] && annu[0].a) || {}) : [])]);
    out.push(...annoncesLeboncoin(ls.items, {
      aLui: (ad) => annonceLbcALui(ad, prouves),
      etatDe: (ad) => { if (!annonceLbcEnVente(ad, vendues)) return etatLbcHorsVente(ad, { vendue: vendues.has(String(ad.id)), sortie: lbcSortieDe(ad) });
        const e = etatEnLigneLbc(ad, { enVente: (x) => annonceLbcEnVente(x, vendues), lectures: ls.lectures || {}, maintenant: Date.now() });
        return e.etat === 'enligne' ? 'active' : e.etat === 'aconfirmer' ? 'aconfirmer' : 'retiree'; },
      numeroDe: (ad) => numeroLbcIdentite({ itemId: ad.id }, ls.items, liens),
      pseudoDe: (ad) => { const c = String(ad.account || ad.lbcUser || '').replace(/^lbc-account:/i, ''); return (noms && noms[c]) || ad.accountName || ''; },
      propreDe: (ad) => propreJournal(journal, 'Leboncoin', ad.id),
      vueDe: (ad) => vueDansLectureLbc(ad, ls.lectures || {}) }));   // (14 déc.) la présence dans la dernière lecture complète
  } else manque.push('leboncoin');
  // eBay
  if (eb && Array.isArray(eb.items)) {
    // (1er déc., ebay-parite — bug mesuré) `capturedAt` est un NOMBRE de millisecondes (api/ebay.js), projeté en TEXTE :
    // `Date.parse` rendait NaN ⇒ chaque annonce eBay « à confirmer », hors des totaux. les deux formes sont lues (millisecondes d'abord).
    const luDe = new Map((eb.lignes || []).map(({ compte, ligne }) => { const c = ligne && ligne.capturedAt; return [compte && compte.ref, c == null || c === '' ? NaN : (Number(c) || Date.parse(String(c)))]; }));
    const extrasEb = ebSup && _EB ? _EB.extrasEbay(eb.items, ebSup, { engagee: commandeEbayEngagee }) : [];
    out.push(...annoncesEbay([...eb.items, ...extrasEb].map((x) => { const t = luDe.get(x && x._compte); return { ...x, frais: Number.isFinite(t) && Date.now() - t >= 0 && Date.now() - t < JOUR }; }), {
      numeroDe: (x) => numEbayLu(x && x.sku, x && x.itemId, null, x && x.depuis) || '',
      vintedDe: (x) => { const l = lienEbay(x && x.itemId); return l ? String(l.pairId) : ''; },
      propreDe: (x) => propreJournal(journal, 'eBay', x && x.itemId) }));
    if ((eb.illisibles || []).length) manque.push('ebay');
  } else manque.push('ebay');
  // Vestiaire
  if (Array.isArray(vc)) {
    const L = vc[0] || {};
    const auto = numerosVcEffectifs();
    const liensVc = load('vrm_vc_liens', {}) || {};
    const t = Date.parse(L.capturedAt || '');
    // Ventes pas lues ⇒ rien n'en est tiré (« vendue » seulement si l'annonce le dit), jamais une vente devinée.
    out.push(...annoncesVestiaire(L.items || {}, {
      etatDe: etatDeVc({ capturedAt: L.capturedAt, ventesLues: vcv }),
      numeroDe: (id, it) => numVcAnnonce(id, it, { ...(L.liens || {}) }, auto),
      vintedDe: (id) => { const x = liensVc[String(id)]; return x && typeof x === 'object' && x.item ? String(x.item) : ''; },
      vieille: !(Number.isFinite(t) && Date.now() - t < JOUR),
      // (1er déc.) Le compte d'une annonce lue sans compte : celui de SA vente (même article), sinon « Sans compte » dit.
      compteDe: (id, it) => compteVcAnnonce(id, it, Array.isArray(vcv) && vcv[0] ? vcv[0].ventes : null),
      pseudoDe: (() => { const pr = Array.isArray(vcProf) && vcProf[0] ? profilsVcDe(vcProf[0].v) : {}; return (c) => (pr[c] && pr[c].nom) || ''; })() }));
  } else manque.push('vestiaire');
  // (22 nov.) Les ventes Vinted (second temps, après les preuves) : les comptes lus et leurs annonces fermées « vendue ».
  const vendusCtx = { comptes: Object.fromEntries(vinted.filter((c) => c.ok || c.bloque).map((c) => [c.uid, c.pseudo])), dressing: Object.fromEntries(vinted.map((c) => [c.uid, c.vendusDressing || []])) };
  // (29 déc., revue vinted-annonces) Un site FERMÉ pour ce vendeur (« Bientôt », src/plateformesOuvertesApp.js) n'entre nulle part :
  // ni ses annonces (segments, valeur du stock, « en ligne » publié, actions), ni son « pas lu » — la règle de Ventes (VentesToutes).
  const ouvert = (site) => { try { return !estBientotIci(site); } catch (_) { return true; } };
  return { annonces: out.filter((x) => !x || ouvert(x.site)), manque: manque.filter(ouvert), bloques, vendusCtx, jamais };
}

// (21 nov.) La DERNIÈRE TRACE d'un compte bloqué, second temps : SES fiches (`vinted_annonce_numeros`, même `accountId`) qu'aucune
// lecture ne porte, qu'aucune preuve ne dit vendues, pas déclarées perdues. `preuves` = `lirePreuvesVenteVinted()` ; `null` (pas lues)
// ⇒ AUCUNE fiche (on ne montre pas une paire peut-être vendue). Rend des annonces « bloque », datées.
export function tracesFiches(bloques, preuves) {
  const vendusSur = preuves && preuves.vendus instanceof Set ? preuves.vendus : null;
  if (!vendusSur || !Array.isArray(bloques) || !bloques.length) return [];
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const vendusMain = new Set((load('vinted_annonces_vendues', []) || []).map(String));
  const perdues = load('vinted_pairs_lost', {}) || {};
  const vusEnLigne = load('vrm_vus_en_ligne', {}) || {};
  return annoncesVinted(bloques.map((c) => {
    const deja = new Set(c.deja || []), vendus = new Set((c.soldIds || []).map(String));
    const traces = [];
    for (const [id, f] of Object.entries(fiches)) {
      if (!f || typeof f !== 'object' || String(f.accountId || '') !== String(c.uid)) continue;
      if (deja.has(id) || vendus.has(id) || vendusSur.has(id) || vendusMain.has(id) || perdues[id]) continue;
      const vu = Date.parse(String(vusEnLigne[id] || '')), pose = Date.parse(String(f.numberedAt || ''));
      const prix = f.price != null && f.price !== '' ? Number(String(f.price).replace(',', '.')) : null;
      traces.push({ it: { id, title: f.title || '', photo: f.photo || null, price: Number.isFinite(prix) ? prix : null, size: f.size || '', brand: '', createdTs: null },
        le: Number.isFinite(vu) ? vu : Number.isFinite(pose) ? pose : null, par: Number.isFinite(vu) ? 'vu' : 'numero' });
    }
    return { uid: c.uid, pseudo: c.pseudo, ok: false, horsLigne: c.horsLigne, traces };
  }));
}

// (20 nov. soir) Plus de sélecteur de plateforme : la liste du téléphone montre TOUS les sites (le logo de chaque annonce, ses
// groupes par compte) ; le tableau de l'ordinateur garde un filtre « Site » discret dans son menu de filtres.
// (21 nov., fluidité — banc couches-chargement, Annonces au 2e toucher : le grand titre seul, puis ~1 s de squelette, puis
// la liste) La dernière lecture RÉUSSIE de cette page, par vendeur et par comptes : l'écran remonté repart d'elle (la même
// liste, à la même place) pendant que la lecture se refait, et elle la remplace à son arrivée. Mémoire de la page seulement
// (rien n'est écrit) ; une lecture ratée ne l'efface pas, elle ne s'y substitue pas non plus (« pas su » reste dit).
const _derniereLecture = { cle: '', lu: undefined };
const cleLecture = (cleComptes) => ((AUTH.user && AUTH.user.id) || '') + '|' + cleComptes;
// (25 nov., logo-vinted-pp) Le logo d'un site dans l'en-tête de chaque compte (liste et tableau) : celui des ventes.
const logoDuSite = (s) => <LogoSite site={s} taille={20}/>;
// La photo de profil de chaque compte (le rond `AvatarCompte`) : UNE lecture projetée, au premier rond monté, pour CETTE
// session ; rendue par PhotoVinted (la règle des photos du CDN de Vinted).
const PhotoProfil = (p) => <PhotoVinted {...p}/>;
poserSourcePhotosComptes({ lire: (q) => lireTout(q), qui: () => (AUTH.user && AUTH.user.id) || '', Photo: PhotoProfil });
// (12 déc., onglets-justes — regard extérieur P2 : « Adidas xt-6 · 37 · N°156 » ouvrait une fiche vide « Sans titre, 720 »)
// LA FICHE D'UN ARTICLE S'OUVRE PAR SON IDENTITÉ, jamais par le N° que la liste avait affiché : l'annonce Vinted (son id → SA
// fiche numérotée, `numeroDeLigne`, src/ficheLigne.js), sinon le N° que la carte de son site a trouvé par identité. La fiche
// relit le N° au moment du toucher ; une annonce sans fiche ouvre SA carte (titre, photo) qui dit « pas de paire reliée » —
// jamais une autre paire, jamais une fiche vide. Banc : scripts/bancs/numero-partout.cjs.
// (24 déc., etiquetage-design) L'ACTION du N° en place, une seule (identité stable : les rangées mémorisées ne se redessinent pas) ;
// `permis` relu à chaque toucher (la porte de l'offre `numerosVrm`).
let montrerOffreNumeros = null;   // posé par l'écran monté
const FeuilleOffreNumeros = lazySur(() => import('../abonnement/ProposerOffre.jsx').then((m) => ({ default: m.FeuilleOffre })));
const actionNumero = {
  get permis() { return offreNumerosOuverte(); },
  clavier: (a) => clavierNumeroManuel(a),
  poser: (a, texte) => poserNumeroManuel(a, texte),
  // (26 déc., Julien : « quand ils appuient dessus, ils voient ce qu'ils peuvent débloquer ») La feuille de l'offre, sur les numéros.
  offre: () => { if (montrerOffreNumeros) montrerOffreNumeros(); else ouvrirOffres('pro'); },
  // SON numéro, écrit par lui dans SON annonce (par son identifiant, jamais un titre qui ressemble) : la même lecture que son bordereau.
  sien: (a) => {
    const l = a && Array.isArray(a.annonces) ? a.annonces : [];
    for (const x of l) { const n = x && x.id != null ? numeroVendeurDe(x.site, x.id) : ''; if (n) return n; }
    try {
      const rg = lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null));
      for (const x of l) { if (!x || x.site !== 'vinted') continue; const r = lireNumeroEcrit({ titre: x.titre || a.titre || '', descriptionLue: lectureNumeroDe(x.id), ou: rg.ou, motif: rg.motif }); if (r.etat === 'lu') return r.cle; }
    } catch (_) { /* rien lu : la case reste vide */ }
    return '';
  },
  fait: (r) => { try { toast(tr('edp.num.fait', { n: r.numero })); } catch (_) {} },
};
export function ouvrirFicheArticle(a) {
  if (!a) return;
  const ann = Array.isArray(a.annonces) ? a.annonces : [];
  const v = ann.find((y) => y && y.site === 'vinted' && y.id != null && String(y.id) !== '');
  const ph = v && typeof v.photo === 'string' ? v.photo : (v && v.photo && typeof v.photo.url === 'string' ? v.photo.url : (typeof a.photo === 'string' ? a.photo : ''));
  const base = { contexte: 'annonce', titre: a.titre || '', photo: /^https?:/.test(ph) ? ph : '' };
  const l = v ? { ...base, site: 'vinted', item: String(v.id), nums: [] }
    : a.numero ? { ...base, site: (ann[0] && ann[0].site) || '', nums: [String(a.numero)] } : null;
  if (!l) return;
  ouvrirLigne({ ...l, cle: cleLigne({ ...l, cle: v ? 'a:' + String(v.id) : 'n:' + String(a.numero) }) });
}
export default function AnnoncesEgalite({ accounts: accountsTous = [], siteInitial = 'tous', onEcranSite = null, ecransRelies = [] }) {
  const aucunCpt = useAucunCompte();   // (17 déc., vendeur-neuf) true = aucun compte sur aucun site (PROUVÉ) : l'état vide simple
  useFaitsAgir();   // (25 nov.) les gestes du tableau se rejugent quand la porte change (extension connectée ou non)
  // (19 nov., intégration — lot compte-bloque) Un compte que Vinted a bloqué et que le vendeur a mis EN PAUSE (son choix) :
  // ses annonces sortent de la liste, comme dans l'écran d'avant (`annBase`) ; la ligne « N annonces en pause » les dit.
  // (21 nov.) Plus retirées : elles restent lisibles sous « Comptes bloqués » (dernière lecture connue, datée), hors de « en ligne »
  // et des totaux (`lireAnnoncesEgalite` : en pause ⇒ « bloque »), aucune action proposée.
  const { pause: pauseCB, bloques: bannisCB } = useComptesBloques();
  const accounts = accountsTous || [];
  // (29 déc., contre-revue) La lecture écarte les sites « Bientôt » (`lireAnnoncesEgalite`) : tant que le propriétaire n'est pas lu,
  // « pas su » = Vinted seul. La liste ouverte fait donc partie de la clé de lecture — lue ensuite (Julien sur un appareil neuf),
  // Annonces RELIT au lieu de garder (et publier comme complète) une lecture faite sans Leboncoin, eBay, Vestiaire.
  const { ouvertes: ouvertesPO } = usePlateformesOuvertes();
  const cleBloques = [...(pauseCB || [])].sort().join(',') + '|' + [...(bannisCB || [])].sort().join(',') + '|' + [...(ouvertesPO || [])].sort().join(',');
  const cleComptes = (accounts || []).map((a) => String((a && a.vinted_user_id) || '')).sort().join(',');
  // (intégration 21 nov.) La mémoire de la dernière lecture tient aussi compte des comptes bloqués (une pause change la liste).
  const memo = _derniereLecture.cle && _derniereLecture.cle === cleLecture(cleComptes + '|' + cleBloques) ? _derniereLecture : null;
  const [lu, setLu] = React.useState(() => (memo ? memo.lu : undefined));            // undefined lecture · null pas su · { annonces, manque }
  const luRef = React.useRef(lu); luRef.current = lu;
  const [tic, setTic] = React.useState(0);
  // (29 déc., revue vinted-annonces) `tic` RELIT le réseau (⟳, extension, enregistrements) ; `majLocal` ne fait que RECALCULER ce que
  // l'écran montre après SON geste (« Ne plus proposer », « Ce n'est pas un doublon », « C'est voulu », un fait noté) — un geste ne
  // relance plus la lecture de tous les sites. Les memos lisent la valeur EN ATTENTE de `save` (`chargerPublie`), jamais l'ancienne.
  const [majLocal, bumpLocal] = React.useReducer((n) => n + 1, 0);
  // (19 nov. soir, tableau de travail) « Mis à jour il y a … » : l'heure de la dernière lecture RÉUSSIE ; ⟳ relance la MÊME lecture.
  const [majLe, setMajLe] = React.useState(() => (memo ? memo.le : undefined));
  const lueVinted = useHeureDonnees('annonces');   // (31 déc., v19-vrai) l'heure où le dressing a été LU chez Vinted
  const [relit, setRelit] = React.useState(false);
  // (25 nov., Julien : « un filtre avec toutes les plateformes et par plateforme dans les onglets ») LE site de l'écran est le
  // filtre de l'onglet (src/filtrePlateforme.js, retenu sur cet appareil) : le même pour la liste du téléphone et le tableau.
  // (5 déc., Julien : « On ne peut sélectionner par plate-forme nulle part ») la rangée Plateformes · Comptes, choix multiples.
  const [choixS, poserSites] = useFiltreSites('annonces');
  const [choixCs, poserComptes] = useFiltreComptes('annonces', (AUTH.user && AUTH.user.id) || '');
  const profilPlateformes = useProfilVendeur().plateformes;   // (3 déc.) les sites qu'il utilise : seul un de ceux-là se dit « — pas lu »
  const [filtreT0, setFiltreT] = React.useState({ compte: '', dort: 'toutes' });
  // (15 déc., annonces-vc-parfait) Les statuts cochés du tableau (« Statut · N ») tenus ICI : la rangée des sites les compte aussi.
  const [statutsT, setStatutsT] = React.useState(() => [...STATUTS_EN_LIGNE, 'bloque']);
  const [filtreE, setFiltre] = React.useState({ etat: 'enligne' });
  // ⚠️ (26 nov., banc iphone-reprise R3) LA RECHERCHE REVIENT (5 nov., Julien : « quand on rouvre l'app, revenir au même endroit,
  // dans le même état ») : le même rangement que la recherche d'Annonces d'avant (`useVueSession('annonces-recherche')`, synchronisé
  // par compte VRM, rendu seulement s'il a été quitté il y a moins de 10 min) — l'écran natif la tenait en simple état local.
  const [q, setQ] = useVueSession('annonces-recherche', '');
  // (4 déc., lot reprise-ecrans-natif — banc reprise-ecrans) LE TRI REVIENT AUSSI, sur n'importe quel appareil : la vue d'avant
  // (`annonces-tri`, défaut 'oldest' = l'ordre par défaut de l'écran) porte le tri des colonnes du tableau (ordinateur) et la puce
  // « Plus récentes · Prix… » du téléphone (src/repriseSynchro.js) ; l'écran natif les tenait en simple état local.
  const [triVue, setTriVue] = useVueSession('annonces-tri', TRI_ANNONCES_DEFAUT);
  // (14 déc., audit visuel #16) Un filtre d'avant resté dans le tri (« Filtre : Republier » après `?tab=republier`) n'est pas appliqué ici :
  // il est remis au tri par défaut, plus de puce « Affiché avec » qui dit un filtre que la liste ne fait pas.
  React.useEffect(() => { if (estFiltreAnnoncesAvant(triVue)) setTriVue(TRI_ANNONCES_DEFAUT); }, [triVue]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const prendre = () => { try { if (prendreVue('arepublier')) setFiltre((f) => ({ ...f, etat: 'arepublier' })); else if (prendreVue('photodouble')) setFiltre((f) => ({ ...f, etat: 'photodouble' })); else if (prendreVue('dorment')) setFiltre((f) => ({ ...f, etat: 'dorment' })); } catch (_) {} };
    prendre(); window.addEventListener('vrm:vue', prendre);
    return () => window.removeEventListener('vrm:vue', prendre);
  }, []);
  const [agent, setAgent] = React.useState(null);           // les articles choisis pour « Publier sur… »
  const [offreNumeros, setOffreNumeros] = React.useState(false);
  React.useEffect(() => { const f = () => setOffreNumeros(true); montrerOffreNumeros = f; return () => { if (montrerOffreNumeros === f) montrerOffreNumeros = null; }; }, []);
  const [seulesMail, setSeulesMail] = React.useState([]);   // (18 déc.) les ventes vues par e-mail sans annonce reliée
  const [groupe, setGroupe] = React.useState(null);         // (17 déc., actions-groupees) { action, articles } — la feuille Baisser · Masquer
  React.useEffect(() => {
    let vivant = true, tenue = 0;
    const cleMemo = cleLecture(cleComptes + '|' + cleBloques);
    lireAnnoncesEgalite(accounts, { pause: pauseCB || new Set(), bannis: bannisCB || new Set() }).then((r) => {
      // (1er janv. 2027, banc cases-fixes ; loi 1 : une liste vide n'est jamais une réponse) Première lecture, RIEN à montrer, et une lecture encore
      // en route (passée sa borne) : l'attente reste à l'écran, 12 s de plus au plus, et la relecture la remplace. Avant, l'écran disait
      // « Aucune annonce » une seconde, puis les 84 arrivaient.
      const tenir = !!r && r.annonces.length === 0 && r.manque.length > 0 && _enRetard > 0;
      if (r && !tenir) { _derniereLecture.cle = cleMemo; _derniereLecture.lu = r; _derniereLecture.le = Date.now(); }
      if (!vivant) return;
      const poser = () => { setLu(r); setMajLe(r ? Date.now() : null); setRelit(false); };
      if (tenir && luRef.current === undefined) { tenue = setTimeout(poser, TENUE_RETARD_MS); return; }
      poser();
      // (21 nov.) Un compte bloqué : ses fiches arrivent en second temps, après les preuves de vente (la liste ne les attend pas).
      // (22 nov., Julien : « j'ai fait 3 ventes mais pas que sur Leboncoin ») … et les annonces Vinted VENDUES : prouvées
      // (<preuve-vente-regle>), reliées à leur vente par le n° de transaction (jamais le titre) — `annoncesVintedVendues`.
      // (26 nov., vitesse-webkit) Les preuves partent APRÈS les ventes de la coque et prennent celles déjà lues
      // (`ventesConnuesCoque`) : la relecture des ventes de tous les comptes (≈ 650 Ko, banc budget-vitesse, Annonces) ne
      // part plus que pour un compte que la coque n'a pas lu. Même règle, mêmes preuves.
      if (r) Promise.all([ventesLuesBientot().then(() => lirePreuvesVenteVinted({ ventesConnues: ventesConnuesCoque() || undefined })).catch(() => null), fetchTxnItemIds().catch(() => ({})), ventesLuesBientot(), lireVentesEmail().catch(() => null)]).then(([p, txnItem, ventes, mails]) => {
        const plus = r.bloques && r.bloques.length ? tracesFiches(r.bloques, p) : [];
        const vendues = annoncesVintedVendues({ ventes, txnItem, vendus: p && p.vendus instanceof Set ? p.vendus : null, comptes: (r.vendusCtx || {}).comptes, dressing: (r.vendusCtx || {}).dressing, photoDe: (o) => photoArticle(o) || null });
        // (24 nov., vente-mail-annonce) L'annonce EN LIGNE qu'un e-mail de vente désigne (son clic, ou la photo exacte — la règle
        // de src/venteMailAnnonce.js, la même que Ventes et la fiche), lue avant l'e-mail : « Vendue · par e-mail, en attente de
        // Vinted » — hors d'« En ligne » et des totaux, rien de supprimé ; la relecture du dressing fait foi ensuite.
        // (18 déc., ventes-email-annonces) … et « à confirmer » aussi (dressing de plus de 24 h : l'extension ne passe plus, cas
        // mesuré le 18 déc.) ; le n° de transaction relie aussi (identité) ; une vente vue par e-mail SANS annonce reliée reste
        // visible, seule (`seules`) — la liste de Ventes publiée par la coque, jamais recalculée ici (src/ventesEmailAnnonces.js).
        const fichesN = load('vinted_annonce_numeros', {}) || {};
        const { parMail, seules } = ventesEmailAnnonces({ mails, fraiches: ventesEmailCoqueLues(), annonces: r.annonces, txnItem, fiches: fichesN,
          comptes: (r.vendusCtx || {}).comptes || {}, cle: cleNum });
        if (vivant) setSeulesMail(seules);
        // (1er janv. 2027) Les ventes sont lues (`true`) ou n'ont pas pu l'être (`null`) : avant, l'onglet « Vendues » disait 0, puis 350.
        const venduesSu = p && Array.isArray(ventes) && (!ventes.length || Object.keys(txnItem || {}).length) ? true : null;
        if (!plus.length && !vendues.length && !parMail.size) { const su = { ...r, venduesSu }; if (_derniereLecture.lu === r) _derniereLecture.lu = su; if (vivant) setLu((x) => (x === r ? su : x)); return; }
        const parId = new Map(vendues.map((v) => [v.id, v]));
        // Une annonce déjà là (« retirée », trace) et PROUVÉE vendue devient « vendue » ; les autres s'ajoutent.
        const annonces = r.annonces.map((x) => (x && x.site === 'vinted' && parId.has(String(x.id)) ? { ...x, etat: 'vendue', bloque: null, venduLe: parId.get(String(x.id)).venduLe }
          : x && x.site === 'vinted' && (x.etat === 'enligne' || x.etat === 'aconfirmer') && parMail.has(String(x.id)) ? { ...x, etat: 'vendue', venteMail: true, bloque: null, venduLe: parMail.get(String(x.id)).t } : x));
        const deja = new Set(annonces.filter((x) => x && x.site === 'vinted').map((x) => String(x.id)));
        const complet = { ...r, venduesSu, annonces: [...annonces, ...plus.filter((x) => !parId.has(String(x.id))), ...vendues.filter((v) => !deja.has(v.id))] };
        if (_derniereLecture.lu === r) _derniereLecture.lu = complet;
        if (vivant) setLu((x) => (x === r ? complet : x));
      });
    }).catch(() => { if (vivant) { setLu(null); setMajLe(null); setRelit(false); } });
    return () => { vivant = false; clearTimeout(tenue); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleComptes, cleBloques, tic]);
  React.useEffect(() => {
    // Une lecture arrivée après sa borne (`borneLecture`) : une relecture, une seule à la fois (le minuteur les regroupe).
    let tr2 = 0; const h = () => { clearTimeout(tr2); tr2 = setTimeout(() => setTic((t) => t + 1), 300); };
    // (29 déc., revue annonces) Les enregistrements locaux et les signes de l'extension passent par le MÊME minuteur (une rafale = une
    // relecture) ; une étape de republication, un message, l'état du compte ne changent aucune annonce : ils ne relisent rien.
    const f = (e) => { const k = e && e.detail && e.detail.k; if (k === CLE_PHOTO_DOUBLE_NON) { bumpLocal(); return; }   // (29 déc.) un refus de doublon ne change aucune annonce : recalcul local
      if ([CLE_ARTICLES, LIENS_VENTE_MAIL, 'vinted_annonce_numeros', 'vinted_buyprice_by_num', 'vrm_lbc_liens', 'vrm_ebay_liens', 'vrm_vc_liens', 'vrm_slots', 'vinted_bleam', CLE_DE_COTE].includes(k)) h(); };
    const SANS_ANNONCE = ['repub', 'messages', 'etatcompte', 'capteReglage'];
    const g = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && !SANS_ANNONCE.includes(d.quoi)) h(); };
    // (16 déc., Julien : « comment l'app sait, sans que je recharge, que la vente par mail c'est le bon article et le retire des
    // annonces en ligne ? ») Un e-mail de VENTE rangé par le serveur (`email_sale_*`) fait signe (`ventesmail`, src/tempsReel.js) :
    // l'écran relit les e-mails de vente SANS la garde de 60 s, puis se relit — l'annonce que l'e-mail désigne par SON image
    // (src/venteMailAnnonce.js, jamais le titre) sort d'« En ligne » à l'écran ouvert. Avant : seulement au prochain montage.
    let mortN = false;
    const n = (e) => { const d = e && e.detail; if (!d || !Array.isArray(d.quoi) || !d.quoi.some((q) => q && q.quoi === 'ventesmail')) return;
      Promise.resolve(lireVentesEmail(0)).catch(() => null).then(() => { if (!mortN) h(); }); };
    window.addEventListener('vrm:save', f); window.addEventListener('vrm:ext', g); window.addEventListener(EVT_RELIRE_ANNONCES, h); window.addEventListener('vrm:neuf', n);
    window.addEventListener('vrm:ventes-email-coque', h);   // (18 déc.) la liste de Ventes vue par e-mail a changé : relire
    return () => { mortN = true; clearTimeout(tr2); window.removeEventListener('vrm:save', f); window.removeEventListener('vrm:ext', g); window.removeEventListener(EVT_RELIRE_ANNONCES, h); window.removeEventListener('vrm:neuf', n); window.removeEventListener('vrm:ventes-email-coque', h); };
  }, []);
  // (21 nov., prio-recherche) Le seuil de « Dorment » EST l'âge mini d'« À republier » (une règle, un réglage) : un état, relu
  // de cet appareil, réécrit sur SON choix (dans la feuille des réglages d'« À republier »).
  const lireRegPrio = () => { try { return lireReglagePrio({ jours: localStorage.getItem(CLE_SEUIL_DORMENT), parJour: localStorage.getItem(CLE_PAR_JOUR) }); } catch (_) { return lireReglagePrio({}); } };
  const [regPrio, setRegPrio] = React.useState(lireRegPrio);
  const poserRegPrio = (r) => setRegPrio((avant) => { const n = lireReglagePrio({ ...avant, ...r });
    try { localStorage.setItem(CLE_SEUIL_DORMENT, String(n.jours)); localStorage.setItem(CLE_PAR_JOUR, String(n.parJour)); } catch (_) {} return n; });
  const seuil = regPrio.jours;
  // (8 déc., cases-fixes-2) Les N° viennent du nuage (`vinted_annonce_numeros`) : avant lui, une rangée SANS son N° n'est pas
  // « sans numéro », c'est « pas su » — l'écran attend (ses rangées d'attente), puis les rangées arrivent avec leur N°. Avant, le N°
  // naissait après coup dans la ligne et poussait ses voisins (banc cases-fixes, Annonces froid).
  // Et les N° des annonces NEUVES : posés par l'écran Vinted caché après sa lecture (src/numerotationEtat.js) — avec un compte Vinted,
  // la liste attend aussi « réglée » (8 s au plus) ; une rangée encore SANS N° garde sa ligne d'infos invisible, à sa place
  // (`numPasSu`, 20 s au plus) : le N° qui arrive ne pousse rien.
  const [nuageIci, setNuageIci] = React.useState(() => nuageEstPret());
  const [numRegle, setNumRegle] = React.useState(() => numerotationReglee());
  const [borneN, setBorneN] = React.useState(0);   // 0 · 1 = la liste se montre (8 s) · 2 = plus rien n'attend (20 s)
  // (20 déc., repub-reconnu-20dec — src/filigraneAttente.js) Ce que la numérotation TIENT (photos pas encore lues, ancienne encore en
  // ligne) : dit sur la rangée, jamais une ligne vide ni cachée.
  const [filigraneE, setFiligraneE] = React.useState(() => etatsFiligrane());
  React.useEffect(() => abonnerEtatsFiligrane((E) => setFiligraneE(E)), []);
  React.useEffect(() => {
    const finN = nuageIci ? null : quandNuagePret(() => { setNuageIci(true); setTic((t) => t + 1); });
    const finR = numRegle ? () => {} : abonnerNumerotation((v) => { if (v) { setNumRegle(true); setTic((t) => t + 1); } });
    const t1 = setTimeout(() => setBorneN(1), 8000), t2 = setTimeout(() => setBorneN(2), 20000);
    return () => { clearTimeout(t1); clearTimeout(t2); try { finN && finN(); } catch (_) {} finR(); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const abo = React.useSyncExternalStore(suivreAbonnement, abonnementPublie, abonnementPublie);
  // (31 déc., Julien : « deux brouillons […] ne sont pas du tout sur mon Vinted ») Ce que VRM SAIT de ses brouillons, par identifiant :
  // enregistré par VRM, publié depuis, passage de republication pas fini. Lu seulement pour les brouillons montrés ; pas lu ⇒ `null`.
  const idsBr = React.useMemo(() => (lu && Array.isArray(lu.annonces) ? lu.annonces.filter((x) => x && x.site === 'vinted' && x.etat === 'brouillon' && /^\d{4,15}$/.test(String(x.id))).map((x) => String(x.id)).sort().join(',') : ''), [lu]);
  const [infosBr, setInfosBr] = React.useState({ infos: null, reprises: null });
  React.useEffect(() => {
    if (!idsBr) return undefined;
    let vivant = true;
    const ids = idsBr.split(',').slice(0, 200);
    Promise.all([
      lireTout('id=in.(' + ids.map((x) => 'vinted_brouillon_' + x).join(',') + ')&select=id,uid:meta->>uid,etat:meta->>etat,vrm:meta->>parVRM,at:meta->>at', { strict: true }).catch(() => null),
      lireTout('id=like.coffre_*&data->versBrouillon->>draftId=in.(' + ids.join(',') + ')&select=id,draftId:data->versBrouillon->>draftId,nouvelId:data->versBrouillon->>nouvelId', { strict: true }).catch(() => null),
    ]).then(([a, b]) => { if (!vivant) return;
      setInfosBr({ infos: Array.isArray(a) ? Object.fromEntries(a.map((x) => [String(x.id).replace(/^vinted_brouillon_/, ''), x])) : null,
        reprises: Array.isArray(b) ? new Set(b.filter((x) => x && x.draftId && !x.nouvelId).map((x) => String(x.draftId))) : null }); });
    return () => { vivant = false; };
  }, [idsBr]);
  const modele = React.useMemo(() => {
    if (!lu) return lu;
    const aVinted = (accounts || []).length > 0;
    const pret = nuageIci && (!aVinted || numRegle);
    if (!pret && !borneN) return undefined;
    // Une annonce Vinted sans N° est un état de passage (« toute annonce en ligne a un N° ») : la numérotation peut s'y reprendre à
    // plusieurs fois (dates, dressing complet), APRÈS le signal. Sa ligne d'infos reste donc invisible à sa place 20 s au plus.
    // (26 déc.) Une offre où VRM n'attribue AUCUN N° n'attend rien : la case VRM se montre tout de suite.
    const attribue = (() => { try { return attributionPermise((reglePlanCourante() || {}).plan, { moi: lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).actif }); } catch (_) { return true; } })();
    const pasSu = borneN < 2 && attribue;
    // (31 déc.) Un brouillon dont la sortie est PROUVÉE (publié depuis, écarté par lui) n'est plus dans la liste ni dans son nombre.
    const ecartesBr = load('vrm_brouillons_ecartes', {}) || {};
    const annoncesVues = lu.annonces.filter((x) => !(x && x.site === 'vinted' && x.etat === 'brouillon' && brouillonSorti({ id: x.id, _vrmBrLu: x.vuLe }, { ecartes: ecartesBr, infos: infosBr.infos, compte: x.compte })));
    const mod = construireArticles({ annonces: annoncesVues, fiches: load('vinted_annonce_numeros', {}) || {}, faits: load(CLE_ARTICLES, {}) || {},
      achatsParNum: load('vinted_buyprice_by_num', {}) || {}, slots: load('vrm_slots', {}) || {}, cle: cleNum, aVinted,
      clePhoto: photoKey, ...optionsMemeArticle(),
      meubleDe: (s) => { const m = (load('vrm_meubles', []) || []).find((x) => x && String(x.id) === String(s.m)); return m ? `${m.name || ''} · ${Number(s.i) + 1}` : ''; } });
    // (20 déc.) Une annonce que la numérotation tient (src/filigraneAttente.js) DIT pourquoi : jamais cachée par l'attente des 20 s.
    const avecF = (a) => { const f = etatFiligraneArticle(a, filigraneE); return f ? { ...a, filigrane: f } : a; };
    return { ...mod, articles: mod.articles.map((a0) => { const a = avecF(a0); return pasSu && !a.filigrane && !a.numero && (!pret || a.sites.includes('vinted')) ? { ...a, numPasSu: true } : a; }) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lu, tic, majLocal, nuageIci, numRegle, borneN, filigraneE, abo, infosBr]);
  // (28 nov., lot sneakers-cote) Les articles construits ici (tous sites, N° par identité) servent la feuille « Sneakers » (en masse, valeur).
  React.useEffect(() => { if (modele && Array.isArray(modele.articles)) poserArticlesSneakers(modele.articles); }, [modele]);
  const sites = React.useMemo(() => (modele ? [...new Set(modele.articles.flatMap((a) => a.sites))] : []), [modele]);
  // (20 nov., « ce qui manque ») CET écran est le propriétaire (§11) de deux chiffres qu'Aujourd'hui lit :
  //   · les VUES ET FAVORIS de ses annonces en ligne (src/vuesFavoris.js) : un point daté par lecture qui change quelque
  //     chose (`vrm_vues_lues`, synchronisé), puis les totaux et le gagné du jour, publiés (`vrm_vues_favoris`) ;
  //   · la VALEUR DU STOCK AU PRIX AFFICHÉ (src/stockValeurAffiche.js) : une paire comptée une fois, prix Vinted sinon le
  //     plus bas (`vrm_stock_valeur`).
  // Lecture ratée (`lu` null) ⇒ rien n'est écrit ni publié : les derniers chiffres restent. Un site pas lu ⇒ « au moins ».
  React.useEffect(() => {
    if (!modele || !lectureUtile(lu) || !AUTH.user?.id) return;
    // (29 déc., revue vinted-annonces) Un compte Vinted JAMAIS lu (`lu.jamais`) manque lui aussi : les chiffres publiés disent « au moins ».
    const jamaisV = Array.isArray(lu.jamais) && lu.jamais.length > 0;
    const manqueSitesP = [...(Array.isArray(lu.manque) ? lu.manque : []), ...(jamaisV && !(lu.manque || []).includes('vinted') ? ['vinted'] : [])];
    const owner = AUTH.user.id, manque = manqueSitesP.length > 0;
    let journal = load(CLE_VUES_LUES, null);
    try {
      const r = noterVuesLues(journal, modele.articles.flatMap((a) => a.annonces.filter((x) => x.etat === 'enligne')));
      if (r.ajoutes) { save(CLE_VUES_LUES, r.journal); journal = r.journal; }
    } catch (_) { /* journal illisible : la publication part sans le gagné du jour */ }
    publierVuesFavoris(vuesFavorisEnLigne(modele.articles, journal, { manque, manqueSites: manqueSitesP }), { owner });   // (17 déc.) + par site
    publierStockValeur(valeurStockAffiche(modele.articles, { partiel: manque }), { owner });
  }, [modele, lu]);
  const opts = { seuil, maintenant: Date.now(), cle: cleNum };
  // (21 nov.) Le conseil « Dort · N j » d'une carte : la RÈGLE du segment « Dorment » (`filtrerArticles` etat 'dorment', la date
  // de mise en ligne LUE, ≥ le seuil choisi) — rien d'autre ; date inconnue ⇒ aucun conseil.
  const dortDe = (a) => {
    if (!a || !filtrerArticles([a], { ...opts, etat: 'dorment' }).length) return null;
    const d = a.annonces.filter((x) => x.etat === 'enligne' && x.depuis != null).map((x) => x.depuis);
    return d.length ? Math.floor((opts.maintenant - Math.min(...d)) / JOUR) : null;
  };
  // (28 nov., vitesse-fluide) Les nombres des segments (30 passes de `filtrerArticles` sur tous les articles) et la liste
  // filtrée étaient refaits à CHAQUE rendu — chaque lettre de la recherche, chaque case. Gardés tant que les articles, le
  // seuil, le filtre et la recherche sont les mêmes ; l'heure de la règle « Dorment » (`opts.maintenant`) est reprise à la
  // minute (la même règle : une paire qui passe le seuil y entre à la minute suivante, comme à un rendu suivant).
  const minuteRendu = Math.floor(opts.maintenant / 60000);
  // (5 déc.) LA RANGÉE PLATEFORMES · COMPTES (src/natif/FiltrePlateformes.jsx `BarreSitesComptes`, choix multiples), tout en haut de
  // l'écran. Elle restreint les ANNONCES de chaque article aux sites et aux comptes cochés (un article n'est montré que s'il en garde
  // une) : la liste, les segments et le tableau lisent `modeleF` ; ce que l'écran PUBLIE pour les autres (vues et favoris, valeur
  // du stock, À republier en priorité, Sneakers) lit toujours `modele` entier. Un site dont les annonces n'ont pas pu être lues
  // (`lu.manque`), parmi ceux qu'il utilise : « — pas lu », jamais 0. Un compte = son site et son identifiant (`site:compte`).
  const plUtil = Array.isArray(profilPlateformes) ? profilPlateformes : null;
  const pasLusP = lu && Array.isArray(lu.manque) && plUtil ? lu.manque.filter((s) => plUtil.includes(s)) : [];
  const optionsSitesA = React.useMemo(() => (modele ? optionsSites(modele.articles, { pasLus: pasLusP }) : []), [modele, pasLusP.join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (26 déc.) Dans l'ESPACE d'un site, la LISTE elle-même est filtrée sur CE site — pas seulement la rangée de pilules. Sans ça, un
  // filtre de pilule resté sur « eBay » montrait des annonces eBay DANS l'espace Vinted, et la pilule verrouillée sur Vinted cachait
  // le réglage coincé (impossible de revenir). `siteEspAE` est l'espace en cours (vide hors espace : rien ne change).
  const siteEspAE = (lireEspacePage().espace || {}).site || '';
  const sitesP = siteEspAE ? [siteEspAE] : sitesEffectifs(choixS.join(','), optionsSitesA);
  // (1er janv. 2027, Julien : « sur Vinted, j'ai la possibilité de sélectionner un compte eBay ») Dans l'espace d'un site : SES comptes seuls.
  const comptesA = React.useMemo(() => (modele ? comptesDesArticles(modele.articles, siteEspAE || 'tous') : []), [modele, siteEspAE]);
  const comptesP = comptesEffectifs(choixCs, comptesA);
  const filtreSC = sitesP.length > 0 || comptesP.length > 0;
  const modeleSC = React.useMemo(() => {
    if (!modele || !filtreSC) return modele;
    const S = new Set(sitesP), K = new Set(comptesP);
    const garde = (x) => (!S.size || S.has(x.site)) && (!K.size || K.has(x.site + ':' + String(x.compte || '')));
    const articles = [];
    // (29 déc., coutures) `sitesTous` : les sites où l'article est VRAIMENT en annonce, avant la restriction — le filtre « Seulement sur
    // Vinted / Aussi sur eBay » de l'espace (src/navigation/relie.js) le lit : restreint à Vinted, « Aussi sur eBay » valait toujours 0.
    for (const a of modele.articles) { const ann = a.annonces.filter(garde); if (!ann.length) continue; articles.push(ann.length === a.annonces.length ? a : { ...a, annonces: ann, sites: [...new Set(ann.map((x) => x.site))], sitesTous: a.sites }); }
    return { ...modele, articles };
  }, [modele, filtreSC, sitesP.join(','), comptesP.join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ── (17 déc., annonces-filtres — Julien : « filtrer par marque […] les marques qui figurent sur les annonces ; les tailles, les
  // couleurs ») MARQUE · TAILLE · COULEUR (src/articles/facettes.js) : les champs STRUCTURÉS des annonces, jamais le titre ; un
  // article sans valeur est « Non renseignée ». ET entre sections, OU dans une section. Posés APRÈS la rangée Plateformes · Comptes :
  // `modeleF` (la liste, les pilules, le tableau) les porte ; ce que l'écran publie pour les autres lit toujours `modele` entier.
  // Le choix est retenu sur CET appareil (localStorage, try/catch : illisible ⇒ rien de coché).
  const [facettes, poserFacettesBrut] = React.useState(lireChoixFacettes);
  const poserFacettes = React.useCallback((c) => { const p = choixPropreF(c); poserFacettesBrut(p); ecrireChoixFacettes(p); }, []);
  // (revue 3) Des filtres posés : la copie de l'écran (src/copieEcran.js) n'est plus prise pendant cette visite, et celle qui
  // existe part — la prochaine ouverture ne peint jamais des puces inertes (src/achats/caseAchats.js `copieDAutreCase`).
  const nFacettesAE = nombreChoixF(facettes);
  React.useEffect(() => { if (nFacettesAE) { try { window.dispatchEvent(new CustomEvent('vrm:copie-perimee', { detail: 'annonces' })); } catch (_) {} } }, [nFacettesAE > 0]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (31 déc., Julien : « pour les stats de taille, adapte s'il y a des livres ou des vêtements ») la famille de chaque article vient de la
  // catégorie LUE de son annonce (src/famillesTaille.js) ; elle arrive après la liste, qui n'attend jamais.
  const annoncesCat = React.useMemo(() => (modele ? modele.articles.flatMap((a) => (a.annonces || []).filter((x) => x.site === 'vinted').map((x) => ({ id: x.id, catalogId: x.catalogId }))) : null), [modele]);
  const famillesT = useFamillesTaille(annoncesCat);
  const indexF = React.useMemo(() => (modele ? indexerFacettes(modele.articles, { familleDe: (a) => familleArticleTaille(a, famillesT) }) : null), [modele, famillesT]);
  const sigF = signatureF(facettes);
  const modeleF = React.useMemo(() => {
    if (!modeleSC || !indexF || choixVideF(facettes)) return modeleSC;
    return { ...modeleSC, articles: filtrerFacettes(modeleSC.articles, facettes, indexF) };
  }, [modeleSC, indexF, sigF]);   // eslint-disable-line react-hooks/exhaustive-deps
  const comptes = React.useMemo(() => (modeleF ? compterArticles(modeleF.articles, opts) : null),
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [modeleF, seuil, minuteRendu]);
  const siteP = sitesP.length === 1 ? sitesP[0] : 'tous';   // les annonces sont déjà restreintes : le site seul n'est qu'un repère (`data-eg-site`)
  const filtre = { ...filtreE, site: siteP };
  const filtreT = { ...filtreT0, site: siteP };
  // Les nombres de la rangée : ceux du SEGMENT montré (`compterArticles`), comptes compris (au site coché).
  // (17 déc.) Marque, taille, couleur comprises : la rangée des sites et la feuille disent le MÊME nombre.
  // (29 déc., revue vinted-annonces) … et les COMPTES cochés (`comptesP`), comme `nRangeesSite` à l'ordinateur : « Tous N » et chaque
  // pilule de site disent la liste qu'on verrait. Ce que l'écran publie (`comptesBruts`) reste sans filtre de compte.
  const sigK = comptesP.join('|');
  const articlesK = React.useMemo(() => {
    if (!modele) return null;
    if (!comptesP.length) return modele.articles;
    const K = new Set(comptesP);
    return modele.articles.map((a) => { const ann = a.annonces.filter((x) => K.has(x.site + ':' + String(x.compte || ''))); return !ann.length ? null : ann.length === a.annonces.length ? a : { ...a, annonces: ann, sites: [...new Set(ann.map((x) => x.site))] }; }).filter(Boolean);
  }, [modele, sigK]);   // eslint-disable-line react-hooks/exhaustive-deps
  const comptesTous = React.useMemo(() => (articlesK ? compterArticles(nombreChoixF(facettes) ? filtrerFacettesF(articlesK, facettes, indexF) : articlesK, opts) : null), [articlesK, seuil, minuteRendu, sigF, indexF]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nSeg = (c) => (c && Number.isFinite(c[filtre.etat]) ? c[filtre.etat] : null);
  // (17 déc.) La ligne « un article sur deux sites » se décide sur les nombres SANS marque/taille/couleur : elle ne bouge pas avec eux.
  const comptesBruts = React.useMemo(() => (modele && (nombreChoixF(facettes) || comptesP.length) ? compterArticles(modele.articles, opts) : comptesTous), [modele, comptesTous, sigF, sigK]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ⚠️ (19 déc., onglets-sites — « je ne vois que 2 annonces en ligne ») CET écran est le propriétaire (§5) du nombre « en ligne » de
  // chaque site : il PUBLIE le nombre de son segment « En ligne » (sans filtre de marque, de site ni de compte) et les articles « à
  // confirmer », pour l'onglet d'un site (src/ecrans/EspaceSite.jsx), qui ne recompte plus rien (src/annoncesEnLignePub.js). Un site
  // pas lu (`lu.manque`) n'est pas publié ; une lecture ratée ne publie rien.
  React.useEffect(() => {
    if (!modele || !comptesBruts || !lectureUtile(lu) || !AUTH.user?.id) return;
    // (29 déc., revue vinted-annonces) un compte Vinted jamais lu : Vinted n'est pas publié (pas un total complet).
    const jamaisV = Array.isArray(lu.jamais) && lu.jamais.length > 0;
    publierEnLigne(pubEnLigne({ compte: comptesBruts, articles: modele.articles, manque: [...(Array.isArray(lu.manque) ? lu.manque : []), ...(jamaisV ? ['vinted'] : [])], owner: AUTH.user.id }));
  }, [modele, comptesBruts, lu]);
  const plusieursFixe = (() => { if (!comptesBruts) return null; const t = nSeg(comptesBruts.tous); const ss = optionsSitesA.filter((o) => !o.pasLu); const somme = ss.reduce((n, o) => n + (nSeg(comptesBruts[o.cle]) || 0), 0); return Number.isFinite(t) ? ss.length > 1 && somme > t : null; })();
  // À l'ordinateur, le tableau montre TOUS les statuts : chaque site dit son nombre de RANGÉES (une par article et par compte,
  // `groupesParCompte`, Ancienneté appliquée — la règle du 22 nov.) ; au téléphone, le nombre du segment montré.
  const ordiAE = useOrdiAE();
  // (17 déc., annonces-filtres, revue) l'île du titre de la coque (à côté de la cloche) reçoit « Nouvel article ».
  const montreAE = useEcranGardeMontre();
  // (11 déc., décision de Julien) Plus de rangée « Nouveaux N° à écrire » dans le « ⋯ » : le N° s'affiche sur l'article, c'est tout.
  // (15 déc., annonces-vc-parfait) Le nombre d'un site = les rangées que le tableau MONTRE quand on le choisit : les STATUTS cochés
  // (« Statut · 5 » : en ligne, masquée, en pause, à confirmer, bloquée par défaut) et les comptes cochés compris. Avant, « Vinted 246 »
  // comptait tous les statuts (vendues, brouillons…) et la liste ouverte en montrait 82 : un nombre qui ne disait pas sa liste.
  const nRangeesSiteCalc = (s) => {
    if (!modele) return null;
    const K = new Set(comptesP);
    const arts0 = !K.size ? modele.articles : modele.articles.map((a) => { const ann = a.annonces.filter((x) => K.has(x.site + ':' + String(x.compte || ''))); return !ann.length ? null : ann.length === a.annonces.length ? a : { ...a, annonces: ann, sites: [...new Set(ann.map((x) => x.site))] }; }).filter(Boolean);
    const dort = filtreT0.dort === 'dorment' ? new Set(filtrerArticles(arts0, { ...opts, site: s, etat: 'dorment' }).map((a) => a.cle)) : null;
    const arts = arts0.filter((a) => statutTableau(a, { site: s }) && (!dort || dort.has(a.cle)));
    const S = new Set(statutsT);
    let n = 0;
    for (const g of groupesParCompte(arts, s)) for (const a of g.articles) {
      const st = (g.cle !== 'sans' && statutTableau(a, { site: g.site, compte: g.compte })) || statutTableau(a, { site: s });
      if (!S.size || S.has(st)) n++;
    }
    return n;
  };
  // (29 déc., revue vinted-annonces) Gardés tant que les articles, les comptes, les statuts, l'ancienneté et le seuil sont les
  // mêmes : chaque lettre de la recherche refaisait 5 passages complets (un par site, puis « tous »). Calculés à l'ordinateur seul.
  const nRangeesParSite = React.useMemo(() => {
    if (!modele || !ordiAE) return null;
    const m = {}; for (const s of ['tous', ...SITES]) m[s] = nRangeesSiteCalc(s); return m;
  }, [modele, ordiAE, comptesP.join('|'), statutsT.join(','), filtreT0.dort, seuil, minuteRendu]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nRangeesSite = (s) => (nRangeesParSite && Object.prototype.hasOwnProperty.call(nRangeesParSite, s) ? nRangeesParSite[s] : nRangeesSiteCalc(s));
  const sitesBarre = optionsSitesA.map((o) => (o.pasLu ? o : { ...o, n: (ordiAE ? nRangeesSite(o.cle) : nSeg(comptesTous && comptesTous[o.cle])) ?? o.n }));
  const optionsComptesA = React.useMemo(() => {
    if (!modele) return [];
    const parNom = new Map(); for (const c of comptesA) { const n = (c.pseudo || '#' + c.compte).toLocaleLowerCase('fr'); parNom.set(n, (parNom.get(n) || 0) + 1); }
    return comptesA.filter((c) => !sitesP.length || sitesP.includes(c.site)).map((c) => {
      const nom = c.pseudo || ('#' + c.compte);
      return { cle: c.cle, site: c.site, uid: c.compte, login: nom, libelle: parNom.get(nom.toLocaleLowerCase('fr')) > 1 ? nom + ' · ' + (NOM_SITE[c.site] || c.site) : nom,
        n: filtrerArticles(modele.articles, { ...opts, site: c.site, compte: c.compte, etat: filtre.etat }).length };
    });
  }, [modele, comptesA, sitesP.join(','), filtre.etat, seuil, minuteRendu]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (23 déc., navigation par espaces) Dans l'ESPACE d'un site, la plateforme EST l'espace : la rangée ne propose que CE site (une
  // pilule seule, cachée par `seulCache`) — les comptes restent. Hors espace, rien ne change.
  const sitesBarreVus = siteEspAE ? sitesBarre.filter((o) => o.cle === siteEspAE) : sitesBarre;
  // (29 déc., coutures — Julien : « la vente eBay qui renvoyait sur Vinted… tout doit être irréprochable ») Dans l'ESPACE d'un site, le
  // « ⋯ » d'Annonces ne propose JAMAIS l'écran d'un AUTRE site : « Écran eBay » / « Tout eBay » posaient l'espace eBay depuis
  // Vinted · Annonces (un toucher qui atterrissait chez un autre site). Les outils d'un site restent dans SON espace ; hors espace
  // (Annonces tous sites), rien ne change. Banc : scripts/bancs/coutures-vinted-annonces.cjs (E3).
  const ecransReliesVus = siteEspAE ? (Array.isArray(ecransRelies) ? ecransRelies : []).filter((s) => s === siteEspAE) : ecransRelies;
  const onEcranSiteVu = !onEcranSite ? null : siteEspAE ? (s) => { if (s === siteEspAE) onEcranSite(s); } : onEcranSite;
  const barreSC = modele ? <BarreSitesComptes ecran="annonces" seulCache plusieursFixe={ordiAE ? null : plusieursFixe} total={ordiAE ? nRangeesSite('tous') : nSeg(comptesTous && comptesTous.tous)} sites={sitesBarreVus} choixSites={sitesP} onSites={poserSites} comptes={optionsComptesA} choixComptes={comptesP} onComptes={poserComptes}/>
    // (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») Avant le modèle, la MÊME rangée (Toutes · Comptes, sans site ni
    // nombre) tient sa place : elle arrivait après la liste et poussait tout l'écran de 50 px.
    // (26 déc., chargement à sa place) Dans l'espace d'un site, elle porte DÉJÀ son nom : « Tous ⌄ » devenait « Vinted ⌄ » à l'arrivée
    // des annonces et poussait En ligne · Brouillons · Toutes de 50 px.
    : <BarreSitesComptes ecran="annonces" total={null} sites={[]} choixSites={siteEspAE ? [siteEspAE] : []} onSites={() => {}} comptes={[]} choixComptes={[]} onComptes={() => {}}/>;
  // ── (21 nov., prio-recherche) « À REPUBLIER EN PRIORITÉ » ── LA règle « Dorment » au site Vinted, ses exclusions (vendue,
  // masquée, litige ou retour en cours, compte bloqué ou en pause, compte personnel ou d'achats), son classement. Lecture en
  // cours ⇒ undefined ; ratée ⇒ null (jamais « rien à republier »). Publié pour Aujourd'hui (cet appareil), jamais sur un doute.
  const [nLitiges, majLitiges] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => abonnerLitiges(majLitiges), []);
  // ── (28 nov., choix de Julien) « S'ESSOUFFLE » ── les courbes (`courbes_annonces_*`, ext. 5.428) des annonces Vinted EN
  // LIGNE et de SES republications passées, lues PROJETÉES quand l'écran est calme ; en cours ⇒ undefined (personne n'est
  // dit essoufflé), ratées ⇒ null (« — », dit au pied). La règle : src/essoufflement.js, consommée par `republierEnPriorite`.
  const [courbesEss, setCourbesEss] = React.useState(undefined);
  const sigEss = React.useMemo(() => {
    if (!modele) return '';
    const par = {};
    for (const a of modele.articles) for (const x of a.annonces) if (x.site === 'vinted' && x.etat === 'enligne' && x.compte) (par[x.compte] = par[x.compte] || []).push(String(x.id));
    return JSON.stringify(par);
  }, [modele]);
  React.useEffect(() => {
    if (!sigEss || sigEss === '{}') return undefined;
    let mort = false, idle = 0;
    const lire = () => { if (mort) return; let sig = null; try { sig = JSON.parse(sigEss); } catch (_) { return; }
      lireCourbesEssoufflement(lireTout, sig).then((r) => { if (!mort) setCourbesEss(r ? courbesParCompte(r.rows, r.lus) : null); }, () => { if (!mort) setCourbesEss(null); }); };
    const t = setTimeout(() => { try { if (typeof window.requestIdleCallback === 'function') { idle = window.requestIdleCallback(lire, { timeout: 3000 }); return; } } catch (_) {} setTimeout(lire, 900); }, 700);
    return () => { mort = true; clearTimeout(t); try { if (idle) window.cancelIdleCallback(idle); } catch (_) {} };
  }, [sigEss]);
  const prio = React.useMemo(() => {
    if (!modele) return modele;
    const roles = load(CLE_ROLES_COMPTES, {}) || {};
    const horsVente = new Set(Object.keys(roles).filter((u) => roles[u] === 'achats'));
    const jv = load(CLE_VUES_LUES, null);
    return republierEnPriorite(modele.articles, { jours: regPrio.jours, parJour: regPrio.parJour, maintenant: Date.now(), cle: cleNum,
      comptesBloques: new Set([...(pauseCB || []), ...(bannisCB || [])].map(String)), comptesPersonnels: comptesPersonnels(roles), comptesHorsVente: horsVente,
      enLitige: enLitigeConnus(), journalVues: jv && jv.a && typeof jv.a === 'object' ? jv.a : null, courbes: courbesEss, deCote: deCoteIci() });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, regPrio.jours, regPrio.parJour, cleBloques, nLitiges, courbesEss]);
  // (29 déc., revue vinted-annonces) Jamais sur un doute : une lecture Vinted PARTIELLE (un compte raté ou jamais lu) ne publie rien
  // pour Aujourd'hui — la publication d'avant reste (un « 3 à republier » qui se dirait complet sur la moitié des comptes, §5).
  const vintedComplet = !!lu && !(Array.isArray(lu.manque) && lu.manque.includes('vinted')) && !(Array.isArray(lu.jamais) && lu.jamais.length);
  React.useEffect(() => { if (prio && lectureUtile(lu) && vintedComplet && AUTH.user?.id) publierPriorite(prio, { owner: AUTH.user.id }); }, [prio, lu, vintedComplet]);
  // (28 nov.) La notification « N annonces s'essoufflent » (ÉTEINTE par défaut, Réglages → Notifications) : le NOMBRE seul,
  // au plus un appel par jour et par appareil ; le serveur décide (allumée ? déjà dite aujourd'hui ?) — api/_lib/essoufflement-notif.js.
  const nEss = prio && prio.essouffle && prio.essouffle.etat === 'lu' ? prio.essouffle.n : null;
  React.useEffect(() => {
    if (!(nEss > 0) || !lectureUtile(lu) || !AUTH.user?.id) return;
    const jour = jourParis(), cleJ = 'vrm_essouffle_appel';
    try { if (localStorage.getItem(cleJ) === jour) return; localStorage.setItem(cleJ, jour); } catch (_) { return; }
    try { fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(AUTH.session && AUTH.session.access_token ? { Authorization: `Bearer ${AUTH.session.access_token}` } : {}) }, body: JSON.stringify({ action: 'essouffle', n: nEss }) }).catch(() => {}); } catch (_) {}
  }, [nEss, lu]);
  // ── (22 nov., choix n° 27) « PLUS VUE DEPUIS N J » ── les relevés quotidiens (`vinted_suivi_{uid}`, src/plusVue.js : LA règle)
  // des annonces Vinted EN LIGNE, lus projetés APRÈS la liste ; pas lu ⇒ aucune étiquette (jamais « plus vue » sur un doute).
  const [joursPV, setJoursPV] = React.useState(() => { try { return joursPlusVue(localStorage.getItem(CLE_PLUS_VUE_JOURS)); } catch (_) { return joursPlusVue(null); } });
  const poserJoursPV = (n) => { const v = joursPlusVue(n); try { localStorage.setItem(CLE_PLUS_VUE_JOURS, String(v)); } catch (_) {} setJoursPV(v); };
  const [releves, setReleves] = React.useState(undefined);
  const sigEnLigne = React.useMemo(() => {
    if (!modele) return '';
    const par = {};
    for (const a of modele.articles) for (const x of a.annonces) if (x.site === 'vinted' && x.etat === 'enligne' && x.compte) (par[x.compte] = par[x.compte] || []).push(String(x.id));
    return JSON.stringify(par);
  }, [modele]);
  React.useEffect(() => {
    if (!sigEnLigne || sigEnLigne === '{}') return undefined;
    let mort = false, idle = 0;
    // (24 nov., vitesse-lectures-toucher) Les relevés partent quand l'écran est CALME (`requestIdleCallback`, au plus 3 s ;
    // sans lui, Safari : 1,5 s) — ils ne prennent plus le réseau ni le processeur pendant les premières images de l'écran.
    const lire = () => { if (mort) return; let sig = null; try { sig = JSON.parse(sigEnLigne); } catch (_) { return; } lireRelevesEnLigne(STUDIO_BASE, sig).then((r) => { if (!mort) setReleves(r); }).catch(() => {}); };
    const t = setTimeout(() => { try { if (typeof window.requestIdleCallback === 'function') { idle = window.requestIdleCallback(lire, { timeout: 3000 }); return; } } catch (_) {} setTimeout(lire, 900); }, 600);
    return () => { mort = true; clearTimeout(t); try { if (idle) window.cancelIdleCallback(idle); } catch (_) {} };
  }, [sigEnLigne]);
  const plusVueAnnonce = (x) => {
    if (!releves || !x || x.site !== 'vinted' || x.etat !== 'enligne') return null;
    const s = releves[x.compte] && releves[x.compte][String(x.id)];
    const r = s ? plusVue(s, { jours: joursPV, maintenant: Date.now() }) : null;
    return r && r.etat === 'plus' ? r.jours : null;
  };
  const plusVueDe = (a) => { if (!releves || !a) return null; let m = null; for (const x of a.annonces) { const j = plusVueAnnonce(x); if (j != null && (m == null || j > m)) m = j; } return m; };
  // « Republier » d'une annonce plus vue : la feuille Avant | Après de CETTE paire dans le panneau (5.429, `republier-direct`).
  // (14 déc., republier-main-cote) le CHOIX (extension / à la main), comme partout.
  const republierUne = (x) => demanderActionAnnonces('republier', [{ uid: String(x.compte || x.uid || ''), id: String(x.id) }]);
  const plusVuesHorsPrio = React.useMemo(() => {
    if (!modele || !releves || !prio) return [];
    const dans = new Set(prio.liste.map((l) => 'vinted#' + l.annonce.id));
    const out = [];
    for (const a of modele.articles) for (const x of a.annonces) { const j = plusVueAnnonce(x); if (j != null && !dans.has('vinted#' + x.id)) out.push({ cle: 'pv|' + x.compte + '|' + x.id, article: a, annonce: x, jours: j }); }
    return out.sort((p, q) => q.jours - p.jours);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, releves, prio, joursPV]);
  // ── (1er déc., lot baisse-notif) « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » ── LA règle :
  // src/baisseProposee.js (plus vue depuis N j, la règle de baisse du compte, son plancher, la garde du prix ; la règle
  // ALLUMÉE sur un compte ⇒ rien ici, l'extension baisse déjà). Les NEUVES ouvrent leur période (`vrm_baisse_proposees`,
  // tous ses appareils) et sont données au serveur qui sonne une fois (api/_lib/baisse-notif.js). « Baisser » : SA confirmation
  // avant | après puis LA porte (l'extension, ses plafonds, le prix relu) — sinon le panneau ; « Ne plus proposer » : par identité.
  // (23 déc.) la base de SA règle générale : le prix de référence de chaque annonce (ligne synchronisée `vrm_prix_ref`, la même
  //    que l'extension et le serveur eBay). Pas lue ⇒ seul le prix affiché compte (l'extension revérifie au geste).
  const [prixRefs, setPrixRefs] = React.useState(null);
  React.useEffect(() => { let vivant = true; lireLigneVeille(PRIX_REF_LIGNE).then((d) => { if (vivant && d && d.refs) setPrixRefs(d.refs); }).catch(() => {}); return () => { vivant = false; }; }, []);
  const baisses = React.useMemo(() => {
    if (!modele || !releves) return [];
    const roles = load(CLE_ROLES_COMPTES, {}) || {};
    return propositionsBaisse(modele.articles, { joursDe: plusVueAnnonce, regles: load(CLE_REGLE_BAISSE, null), jamais: chargerPublie(CLE_BAISSE_JAMAIS, {}) || {},
      proposees: chargerPublie(CLE_BAISSE_PROPOSEES, {}) || {}, comptesExclus: new Set(Object.keys(roles).filter((u) => roles[u] === 'achats')), regleGenerale: regleGeneraleApp(), prixRefs, sitesOfferts: sitesProposes() });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, releves, joursPV, majLocal, prixRefs]);
  // (29 déc., revue vinted-annonces — boucle mesurée) Une proposition NEUVE est notée UNE fois par visite (`baissesNotees`) et
  // écrite par la file de sa clé (`modifierCle`, part de la valeur en attente) : avant, `save` n'écrivait qu'après 500 ms, le
  // `setTic` relisait l'ANCIENNE carte, les mêmes propositions restaient neuves, l'effet repartait sans fin (et relisait le réseau).
  const baissesNotees = React.useRef(new Set());
  React.useEffect(() => {
    const neuves = baisses.filter((p) => !p.deja && !baissesNotees.current.has(p.cle));
    if (!neuves.length || !lectureUtile(lu) || !AUTH.user?.id) return;
    for (const p of neuves) baissesNotees.current.add(p.cle);
    modifierCle(CLE_BAISSE_PROPOSEES, {}, (c) => noterProposees(c, neuves).proposees);   // la période s'ouvre AVANT l'appel : rejoué, rien ne repart (le serveur garde aussi la sienne)
    const corps = { action: 'baisse', propositions: neuves.map((p) => ({ cle: p.cle, prixC: p.prixC, vouluC: p.vouluC, jours: p.jours, num: p.num, periode: p.periode })) };
    try { fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(AUTH.session && AUTH.session.access_token ? { Authorization: `Bearer ${AUTH.session.access_token}` } : {}) }, body: JSON.stringify(corps) }).catch(() => {}); } catch (_) {}
    bumpLocal();   // recalcul local (« déjà proposée ») — jamais `tic`, qui relirait tous les sites
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baisses]);
  const baisserPropose = (p) => agirOuPanneau({ site: 'vinted', compte: p.compte, distGeste: 'prix', geste: 'baisser', args: { id: p.id, prix: p.vouluC / 100, prixAvant: p.prixC / 100 }, num: p.num || '', avant: p.prixC / 100,
    confirmer: () => askConfirm({ title: tr('baisseProp.confirmerTitre', { m: fmt(p.vouluC / 100) }), desc: tr('baisseProp.confirmer', { avant: fmt(p.prixC / 100), apres: fmt(p.vouluC / 100), plancher: p.plancher ? fmt(p.plancher.c / 100) : '—' }), ok: tr('baisseProp.oui') }),
    panneau: () => ouvrirPanneau({ site: 'vinted', compte: p.compte, page: 'prix', ids: [p.id], action: 'baisser' }),
    textes: { issue: (r) => issueTexteAgir(r) } });
  const jamaisPropose = (p) => { modifierCle(CLE_BAISSE_JAMAIS, {}, (c) => avecJamais(c, p.cle)); bumpLocal(); dire(tr('baisseProp.jamaisFait')); };
  // (1er déc., agir-connecte-partout) « Baisser à X € » éteint d'avance quand l'extension n'est pas connectée à CE compte :
  // la même porte que le geste (`agirOuPanneau` ⇒ `agirMaintenant(..., 'file')`), la ligne courte sous le bouton.
  const jugerBaisse = (p) => agirMaintenant('vinted', p.compte, 'baisser', 'file');
  // (24 déc., proposition 113) « PRIX À VÉRIFIER » : une baisse LUE sur Vinted (journal `vrm_prix_lus`) que VRM n'a pas faite, sous le
  // prix mini, ×10 (faute de frappe) ou sous le prix d'achat (une information, jamais un plancher) — src/prixAVerifier.js. « Remettre » :
  // SON toucher confirmé, par la porte (commande `modifier`) ; « C'est voulu » : rangé (`vrm_prix_a_verifier_vus`, tous ses appareils).
  const [pavVus, setPavVus] = React.useState(() => chargerPublie(CLE_PRIX_VERIFIES, {}) || {});
  const prixAVerifierListe = React.useMemo(() => {
    if (!modele) return [];
    const F = load('vinted_annonce_numeros', {}) || {};
    const annonces = [], achats = {};
    for (const a of modele.articles) for (const x of a.annonces) {
      if (!x || x.site !== 'vinted' || x.etat !== 'enligne') continue;
      annonces.push({ id: x.id, uid: x.compte, num: a.numero || x.numero || '', titre: a.titre, photo: x.photo || a.photo || null, prixC: Number.isFinite(x.prix) && x.prix > 0 ? Math.round(x.prix * 100) : null });
      if (Number.isFinite(a.achat) && a.achat > 0) achats[x.id] = Math.round(a.achat * 100);
    }
    return prixAVerifier({ annonces, journal: load(CLE_PRIX_LUS, null), vrm: load('vinted_prix_historique', []) || [], miniDe: (id) => gardeCentimesPav((F[id] || {}).min),
      achatDe: (id) => (achats[id] != null ? achats[id] : null), vus: pavVus || {} });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, pavVus, majLocal]);
  // (29 déc., revue vinted-annonces) Les cartes du haut suivent la rangée Plateformes · Comptes (et l'espace d'un site) : elles sont
  // CALCULÉES sur tous les articles (la notification, la publication restent entières) mais MONTRÉES pour les sites et comptes choisis.
  const vuIci = (site, compte) => (!sitesP.length || sitesP.includes(site)) && (!comptesP.length || comptesP.includes(site + ':' + String(compte || '')));
  const vintedIci = !sitesP.length || sitesP.includes('vinted');
  // « Brouillon prêt · à valider » (des coffres Vinted) : seulement quand Vinted fait partie des sites choisis ou de l'espace.
  const BrouillonsAValider = vintedIci ? BrouillonsAValiderTous : RienIci;
  const prixAVerifierVus = prixAVerifierListe.filter((x) => vuIci('vinted', x && x.uid));
  const baissesVues = baisses.filter((p) => vuIci('vinted', p && p.compte));
  const cartePrixAVerifier = prixAVerifierVus.length ? <PrixAVerifier liste={prixAVerifierVus} Photo={PhotoVinted} toast={dire}
    confirmer={(q) => askConfirm({ title: tr('pav.confirmerTitre'), desc: q, ok: tr('pav.confirmerOk') })}
    onVu={(x) => { const n = modifierCle(CLE_PRIX_VERIFIES, {}, (c) => marquerVuPrix(c, x.id, x.at)); setPavVus(n); }}/> : null;
  const carteBaisses = baissesVues.length ? <BaissesProposees propositions={baissesVues} euros={(n) => fmt(n)} onBaisser={baisserPropose} onJamais={jamaisPropose}
    juger={jugerBaisse} texteRaison={texteCourt} texteLong={texteRaison}/> : null;
  // La recherche tapée s'affiche tout de suite (`q`) ; les listes suivent en arrière-plan (`qListe`, interruptible).
  const qListe = React.useDeferredValue(q);
  const qPrio = String(qListe || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const lignesPrio = prio ? (qPrio ? prio.liste.filter((l) => [l.article.titre, l.numero ? 'n' + l.numero + ' ' + l.numero : '', l.annonce.pseudo].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(qPrio)) : prio.liste) : [];
  const selPrio = usePrioSelection(lignesPrio);
  // SON toucher sur « Republier N » : l'atelier Republier du PANNEAU de l'extension, sur vinted.fr, ces annonces cochées. Rien ne part d'ici.
  // (24 nov., lot agir-tout) « Republier N » DEPUIS VRM (la file, UNE confirmation, au nom du compte de la sélection) ;
  // la porte dit non ⇒ le panneau (gardé lui aussi, il dit pourquoi).
  // (14 déc., republier-main-cote) « Republier N » / « Republier » d'une ligne : le CHOIX (extension / à la main), par identité.
  const republierPrio = ({ ids, compte }) => demanderActionAnnonces('republier', (ids || []).map((id) => ({ uid: String(compte || ''), id: String(id) })));
  // (1er déc., agir-connecte-partout) Republier, sur CE compte : par la file (VRM) ou par le panneau — sinon éteint d'avance.
  // (14 déc., republier-main-cote) Plus éteint d'avance : « à la main » ne demande pas l'extension ; le CHOIX dit si elle peut agir.
  const porteRepub = () => null;
  // (24 déc., republier-stagnantes — Julien : « un bouton republier en un clic pour remonter les annonces qui stagnent ») LA règle
  // `quoiRepublier` (ancienneté, vues, favoris LUS ; son réglage `vrm_quoi_republier`), par compte, au plus le plafond du jour de
  // l'extension. « Republier ces N » = le MÊME chemin que « Republier N » : l'atelier (ChoixRepublier), SES réglages, SA confirmation.
  const stagnantesRes = React.useMemo(() => {
    if (!modele) return null;
    const roles = load(CLE_ROLES_COMPTES, {}) || {};
    const exclus = new Set([...Object.keys(roles).filter((u) => roles[u] === 'achats' || roles[u] === 'perso'), ...(pauseCB || []), ...(bannisCB || [])].map(String));
    let reglage = null; try { reglage = JSON.parse(localStorage.getItem(CLE_REGLAGE_STAG) || 'null'); } catch (_) { reglage = null; }
    // (29 déc., revue vinted-annonces) UN seuil d'ancienneté : celui de « Dorment » / « À republier » (`regPrio.jours`, son réglage) —
    // `vrm_quoi_republier` ne garde que ses seuils de vues et de favoris ici. Avant, deux réglages disaient « dort » sur le même écran.
    reglage = { ...(reglage && typeof reglage === 'object' && !Array.isArray(reglage) ? reglage : {}), jours: regPrio.jours };
    return annoncesStagnantes(modele.articles, { reglage, maintenant: Date.now(), comptesExclus: exclus, deCote: deCoteIci() });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, cleBloques, regPrio.jours]);
  const republierStagnantes = (sel) => { if (Array.isArray(sel) && sel.length) demanderActionAnnonces('republier', sel); };
  const blocStagnantes = <Stagnantes res={stagnantesRes} onRepublier={republierStagnantes} Icon={Icon}
    Photo={(src) => <PhotoVinted src={src} alt="" loading="lazy" decoding="async"/>}/>;
  const priorite = {
    n: prio ? prio.liste.length : undefined,
    plein: prio && lignesPrio.length ? <PleinRepublier lignes={lignesPrio} coches={selPrio.coches} onRepublier={republierPrio} porte={porteRepub}/> : null,
    contenu: <>{blocStagnantes}<RepublierPriorite res={prio} lignes={lignesPrio} coches={selPrio.coches} onBasculer={selPrio.onBasculer} onTout={selPrio.onTout} onReglage={(r) => { if (r && r.plusVue != null) { poserJoursPV(r.plusVue); return; } poserRegPrio(r); }}
      onRepublierUne={(l) => republierPrio({ ids: [l.annonce.id], compte: l.annonce.compte })} porte={porteRepub}
      plusVue={{ jours: joursPV, de: (l) => plusVueAnnonce(l.article.annonces.find((x) => x.site === 'vinted' && String(x.id) === String(l.annonce.id)) || null), autres: plusVuesHorsPrio, republier: republierUne }}
      Photo={(src, o) => <PhotoVinted src={src} alt="" loading="lazy" decoding="async" className={o && o.className} style={o && o.style}/>} Logo={logoDuSite} euros={(n) => fmt(n)} Icon={Icon}/></>,
  };
  // ── (22 nov., Julien — choix n° 35) « PHOTO EN DOUBLE » ── deux annonces Vinted EN LIGNE (l'état que <enligne-regle> a
  // donné, jamais « à confirmer » ni masquées) au MÊME fichier photo (`photoKey`, ou la clé `photoK` de leur fiche). Un
  // signal seulement : rien n'est modifié ni relié. Stock auto (quantité ≥ 2) écarté ; « Ce n'est pas un doublon » mémorisé.
  const photoRes = React.useMemo(() => {
    if (!modele) return modele;
    const annonces = modele.articles.flatMap((a) => a.annonces.filter((x) => x.site === 'vinted' && x.etat === 'enligne'));
    return photosEnDouble({ annonces, fiches: load('vinted_annonce_numeros', {}) || {}, clePhoto: photoKey, cle: cleNum,
      exemplaires: numerosEnExemplaires(load('vinted_bleam', null), cleNum), refus: chargerPublie(CLE_PHOTO_DOUBLE_NON, {}) || {} });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, majLocal]);
  const pasDoublon = (g) => { if (!g) return; modifierCle(CLE_PHOTO_DOUBLE_NON, {}, (c) => refuserGroupe(c, g.cle)); bumpLocal(); };
  // (23 déc., ext-qualite, idée 6) « Garder celle-ci » : c'est LUI qui choisit l'annonce qu'il garde ; l'autre (du MÊME compte d'abord)
  // s'ouvre dans le panneau sur « Supprimer » — le chemin existant, UNE annonce par clic, SA confirmation « sans retour ». Rien
  // n'est supprimé d'ici ni tout seul (§3).
  const garderDouble = (g, a) => {
    if (!g || !a) return;
    const autres = g.annonces.filter((x) => String(x.id) !== String(a.id));
    const cible = autres.find((x) => String(x.compte) === String(a.compte)) || autres[0];
    if (!cible) return;
    // (23 déc.) LA porte d'abord, comme chaque bouton d'action : extension pas connectée à CE compte ⇒ rien ne part, la raison courte dite.
    const j = agirMaintenant('vinted', String(cible.compte || ''), 'supprimer', 'panneau');
    if (!j.ok) { toast(texteCourt(j) || tr('agir.raison.lecture'), 'err'); return; }
    const ok = ouvrirPanneau({ site: 'vinted', compte: String(cible.compte || ''), page: 'annonces', ids: [String(cible.id)], action: 'supprimer' });
    if (ok) toast(tr('qual.df.panneau'));   // refusé (porte, extension en retard) : `ouvrirPanneau` l'a déjà dit
  };
  // (23 déc., ext-qualite, idée 4) « NE PLAISENT PAS » : les annonces Vinted EN LIGNE (état donné par <enligne-regle>) aux vues et
  // favoris LUS — la règle <annonces-froides-regle> (src/qualite/annonces.js). Pas su ⇒ rien. Un groupe replié, jamais une carte.
  const froidesRes = React.useMemo(() => {
    if (!modele) return null;
    return annoncesFroides(modele.articles.flatMap((a) => a.annonces.filter((x) => x.site === 'vinted' && x.etat === 'enligne')
      .map((x) => ({ id: x.id, compte: x.compte, vues: x.vues, favoris: x.favoris, depuis: x.depuis, titre: x.titre || a.titre, photo: x.photo || a.photo, numero: a.numero || '' }))));
  }, [modele]);
  const froidesVues = froidesRes ? { ...froidesRes, liste: froidesRes.liste.filter((x) => vuIci('vinted', x && x.compte)) } : froidesRes;
  const froides = froidesVues && froidesVues.liste.length ? <AnnoncesFroides res={froidesVues}
    onAnnonce={(x) => { if (x.numero) { try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(x.numero) })); } catch (_) {} } else { try { window.open('https://www.vinted.fr/items/' + encodeURIComponent(x.id), '_blank', 'noopener'); } catch (_) {} } }}/> : null;
  const photoDouble = {
    n: photoRes ? photoRes.groupes.length : undefined,
    contenu: <PhotoEnDouble res={photoRes} euros={(n) => fmt(n)} Icon={Icon} onPasDoublon={pasDoublon} onGarder={garderDouble}
      onAnnonce={(a) => { if (a.numero) { try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(a.numero) })); } catch (_) {} } else if (a.url) { try { window.open(a.url, '_blank', 'noopener'); } catch (_) {} } }}/>,
  };
  // (17 déc., annonces-filtres) Ce que la feuille « Filtrer » propose : chaque valeur avec le nombre d'articles qu'on verrait en la
  // cochant (les autres filtres gardés). La base : la liste montrée AVANT ces filtres — au téléphone, le segment et la recherche ;
  // à l'ordinateur, les statuts cochés du tableau. Plateforme et Compte : les mêmes articles, sans la rangée du haut.
  const ordiF = ordiAE;
  const sigStatuts = statutsT.join(',');
  const donneesFiltres = React.useMemo(() => {
    if (!modele || !modeleSC || !indexF) return null;
    const S = new Set(statutsT);
    const dans = (arts) => (ordiF ? arts.filter((a) => { const st = statutTableau(a, { site: 'tous' }); return st && (!S.size || S.has(st)); })
      : filtrerArticles(arts, { ...opts, site: 'tous', etat: filtre.etat, recherche: qListe }));
    const base = dans(modeleSC.articles);
    const options = optionsFacettes(base, facettes, indexF);
    const nSite = new Map(), nCompte = new Map();
    if (!ordiF) {
      // (téléphone) le MÊME compte que les puces de sites de l'écran : l'annonce de CE site dans l'état choisi (`filtrerArticles`).
      const f = filtrerFacettes(modele.articles, facettes, indexF);
      const q = { ...opts, etat: filtre.etat, recherche: qListe };
      for (const o of optionsSitesA) nSite.set(o.cle, nSeg(comptesTous && comptesTous[o.cle]) ?? filtrerArticles(f, { ...q, site: o.cle }).length);
      for (const c of comptesA) nCompte.set(c.cle, filtrerArticles(f, { ...q, site: c.site, compte: c.compte }).length);
      return { options, nSite, nCompte };
    }
    const tous = filtrerFacettes(dans(modele.articles), facettes, indexF);
    for (const a of tous) {
      const ss = new Set(), cs = new Set();
      for (const x of a.annonces) { ss.add(x.site); if (x.compte) cs.add(x.site + ':' + String(x.compte)); }
      for (const v of ss) nSite.set(v, (nSite.get(v) || 0) + 1);
      for (const v of cs) nCompte.set(v, (nCompte.get(v) || 0) + 1);
    }
    return { options, nSite, nCompte };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, modeleSC, indexF, sigF, ordiF, sigStatuts, filtre.etat, qListe, minuteRendu, seuil, optionsSitesA, comptesA, comptesTous]);
  const facettesVue = {
    choix: facettes, onChoix: poserFacettes, sig: sigF,
    options: donneesFiltres ? donneesFiltres.options : null,
    libelle: (sct, k) => { const r = sct === 'taille' && indexF ? indexF.rangees.get(k) : null; if (!r) return libelleFacette(indexF, sct, k); const n = nomValeur({ ...r, libelle: libelleFacette(indexF, sct, k).replace(/^[a-z]+:.*$/, '') }); return indexF.multi && n !== nomFamille(r.sec) ? n + ' · ' + nomFamille(r.sec) : n; },
    sections: indexF ? indexF.sections : [], nonLues: indexF ? indexF.nonLues : 0,
    sites: optionsSitesA.map((o) => ({ cle: o.cle, pasLu: !!o.pasLu, n: o.pasLu || !donneesFiltres ? null : (donneesFiltres.nSite.get(o.cle) || 0) })),
    comptes: optionsComptesA.map((c) => ({ ...c, n: donneesFiltres ? (donneesFiltres.nCompte.get(c.cle) || 0) : null })),
  };
  const liste = React.useMemo(() => (modeleF ? trierArticles(filtrerArticles(modeleF.articles, { ...opts, site: filtre.site, etat: filtre.etat, recherche: qListe })) : modeleF),
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [modeleF, seuil, minuteRendu, filtre.site, filtre.etat, qListe]);
  const nomSite = (s) => NOM_SITE[s] || s;
  // ── (31 déc., Julien : « une vision plus globale de mes annonces ; trier par marque, par taille ») LA VUE D'ENSEMBLE ── Sur les MÊMES
  // articles que les pilules (`modeleF` : l'espace, les comptes et les filtres posés) et par les MÊMES règles que ce que l'écran publie
  // (`vuesFavorisEnLigne`, `valeurStockAffiche`, `compterArticles`) : sans filtre, ces nombres SONT les nombres publiés. Téléphone seul.
  // (1er janv. 2027) « 910 € en vente » est une SOMME (23 déc., Julien : « le détail, pas la somme ») : elle se lisait au Gratuit et chez Starter eBay.
  const sommes = useSommes(AUTH.user?.id || '');   // 'oui' · 'non' (cadenas) · 'attente' · 'passu'
  const ensemble = React.useMemo(() => {
    if (ordiAE || !modeleF) return modeleF;
    const pasLus = lu && Array.isArray(lu.manque) ? lu.manque.filter((s) => !siteEspAE || s === siteEspAE) : [];
    const vf = vuesFavorisEnLigne(modeleF.articles, null, { manque: pasLus.length > 0, manqueSites: pasLus });
    const valeur = valeurStockAffiche(modeleF.articles, { partiel: pasLus.length > 0 });
    const c = comptes && comptes[filtre.site] ? comptes[filtre.site] : {};
    return { vues: vf.vues.total, vuesAuMoins: vf.manque || vf.vues.n < vf.nAnnonces, favoris: vf.favoris.total, favorisAuMoins: vf.manque || vf.favoris.n < vf.nAnnonces,
      valeur: sommes === 'oui' ? valeur.centimes : null, valeurFermee: sommes === 'non', valeurAuMoins: valeur.partiel || valeur.nSans > 0 || valeur.nDouble > 0, dorment: c.dorment, masquees: c.masquees };
  }, [modeleF, comptes, lu, ordiAE, siteEspAE, filtre.site, sommes]);   // eslint-disable-line react-hooks/exhaustive-deps
  // La valeur d'un groupe est une somme elle aussi : hors de son offre, le groupe ne porte que son nombre d'articles.
  const grouper = React.useCallback((arts, par) => { const g = grouperArticles(arts, par, { index: indexF, site: filtre.site }); return sommes === 'oui' || !Array.isArray(g) ? g : g.map((x) => ({ ...x, valeur: null, nEnLigne: 0, nSansPrix: 0, sansSomme: true })); }, [indexF, filtre.site, sommes]);
  const brouillonDe = React.useCallback((a) => { const x = a && Array.isArray(a.annonces) ? a.annonces.find((y) => y && y.site === 'vinted' && y.etat === 'brouillon') : null; return x ? { id: x.id, compte: x.compte, pseudo: x.pseudo, ...origineBrouillon(x, infosBr) } : null; }, [infosBr]);
  // « Retirer d'ici » (la règle de « Voir mes brouillons ») : il ne revient que si une lecture plus récente de son dressing le montre.
  const retirerBrouillon = (id) => { save('vrm_brouillons_ecartes', { ...(load('vrm_brouillons_ecartes', {}) || {}), [String(id)]: new Date().toISOString() }); setTic((t) => t + 1); };
  const limites = limitesDe(sites).map((l) => tr('egalite.limite.' + l.quoi, { site: nomSite(l.site) }));
  // (29 déc., revue vinted-annonces) Chaque site pas lu est NOMMÉ en pied, court (« Pas lu : Leboncoin »). Avant, le pied ne venait que
  // pour un site qui avait des annonces construites — un site raté n'en a aucune : Leboncoin, eBay, Vestiaire n'étaient jamais dits.
  // Les plateformes qu'il utilise, quand elles sont connues, bornent la liste (Vinted toujours) ; pas connues ⇒ tous les sites ratés.
  const manqueSites = lu && Array.isArray(lu.manque) ? lu.manque.filter((s) => s === 'vinted' || !plUtil || plUtil.includes(s) || sites.includes(s)) : [];
  const manque = manqueSites.length ? tr('egalite.pasLu.sites', { sites: manqueSites.map((s) => nomSite(s)).join(', ') }) : '';
  // (24 déc., nouvel-utilisateur) Des comptes Vinted dont AUCUN dressing n'a jamais été lu, rien d'autre de lu, aucune lecture
  // ratée : « Pas encore lu » et LE geste (`src/rienLu.js` : Ouvrir Vinted si l'extension répond ici, sinon Brancher l'extension).
  // Quelques comptes jamais lus à côté d'une liste : nommés une fois, en pied (jamais « VRM n'a pas pu lire »).
  const gesteJamais = useGesteRienLu();
  const nJamais = lu && Array.isArray(lu.jamais) ? lu.jamais.length : 0;
  const jamaisLu = nJamais > 0 && !manque && !!modele && Array.isArray(modele.articles) && modele.articles.length === 0
    ? { phrase: tr('egalite.jamaisLu'), ligne: tr('egalite.jamaisLu.ligne'),
      action: <Bouton variante="plein" onClick={gesteJamais.faire} attrs={{ 'data-eg-jamais-geste': gesteJamais.cle }}>{tr(gesteJamais.cle === 'ouvrir' ? 'v4.vide.rienLu.ouvrir' : 'v4.vide.rienLu.brancher')}</Bouton> }
    : null;
  const piedJamais = nJamais > 0 && !jamaisLu ? tr('egalite.jamaisLu.pied', { noms: lu.jamais.join(', ') }) : '';

  // Écrire un fait : les cartes RELUES maintenant ; `null` (pas lue) ⇒ rien n'est écrit.
  const onFait = async (article, champs) => {
    const lire = (k) => { try { const v = load(k, null); return v && typeof v === 'object' ? v : null; } catch (_) { return null; } };
    const r = opsFait({ article, champs, cartes: { fiches: lire('vinted_annonce_numeros'), faits: lire(CLE_ARTICLES) || {}, parNum: lire('vinted_buyprice_by_num') || {} } });
    if (!r || r.refus) return { refus: (r && r.refus) || 'pas-su' };
    gesteVrm(tr('egalite.enregistre', { quoi: tr('egalite.col.' + (champs.min !== undefined ? 'prixMini' : 'achat')) }), r.ops, {}, () => bumpLocal());   // (29 déc.) recalcul local ; l'écriture de la fiche fait relire (son `vrm:save`)
    return { ok: true };
  };
  // (24 déc., propositions 201, 202, 212) LES GARDES d'un article (src/gardesAutomatismes.js) : sa clé de raison, ou ''.
  const nptA = load(NE_PAS_TOUCHER_CLE, null);
  const negosA = (() => { try { return negociationsPubliees(JSON.parse(localStorage.getItem(CLE_PUB_OSR) || 'null'), { owner: AUTH.user?.id || '' }); } catch (_) { return null; } })();
  const gardeArticle = (a) => { const v = vintedDe(a);
    return cleRaisonSelection(raisonSelection({ it: v ? { reservee: v.reservee === true } : null, site: v ? 'vinted' : '', id: v ? v.id : '', numero: a.numero || '', nePasToucher: nptA,
      negociations: negosA })) || (gaProtege(nptA, { numero: a.numero || '', annonces: a.annonces }) ? 'ga.raison.nePasToucher' : ''); };
  const actions = ACTIONS.map((A) => ({
    cle: A.cle, libelle: tr(A.libelle), icone: A.icone, courante: !!A.courante, phrase: A.cle === 'agent' ? tr('agent.action.phrase') : A.cle === 'supprimer' ? tr('sm.phrase', { n: SUPPRESSION_MAX }) : A.cle === 'masquer' ? tr('ag.action.masquer.phrase') : tr('egalite.action.' + cleActionTr[A.cle] + '.phrase'),
    // (27 nov., banc annonces-actions S — règle du 5 nov., src/annoncesActions.js `raisonPasSelectionnable`) une annonce que Vinted
    // VÉRIFIE (lu, jamais deviné) ne se coche pour aucune action Vinted, et la raison est dite sur sa rangée.
    pour: (a) => (A.sites ? a.annonces.some((x) => x.etat === 'enligne' && A.sites.includes(x.site) && !x.verif) && !gardeArticle(a) : A.tousSites ? !!a.numero && a.annonces.some((x) => x.etat === 'enligne') : (() => { const v = vintedDe(a); return !!v && A.etats.includes(v.etat) && !v.verif && !gardeArticle(a); })()),
    // (24 déc., propositions 201, 202, 212) réservée (lu), « Ne pas toucher », une offre qui attend : la raison sur la rangée.
    raisonLigne: A.tousSites ? null : (a) => { const v = vintedDe(a); if (v && v.verif) return tr('egalite.action.verifVinted') + ' — ' + tr('egalite.verif.pourquoi'); const g = gardeArticle(a); return g ? tr(g) : ''; },
    juger: (sel) => {
      if (!sel.length) return { ok: false, raison: tr('egalite.selection.aucune') };
      // (25 nov., e2e-extension-vert) Un geste du panneau, et l'extension d'ici ne sait pas ouvrir le panneau : fermé, dit.
      if (A.choix) return { ok: true };   // (14 déc.) « Republier » : le choix dit si l'extension peut agir
      // (17 déc., actions-groupees) Baisser · Masquer : la feuille juge CHAQUE annonce par la porte et dit ce qui est sauté.
      if (A.cle === 'baisser' || A.cle === 'masquer') return { ok: true };
      // (22 déc.) Supprimer : chaque annonce passe par la porte de la FILE (`supprimer` : extension connectée, compte de l'onglet) ;
      //    aucune ⇒ éteint, la raison dite ; jamais le panneau (une suppression ne se rejoue pas à côté).
      if (A.cle === 'supprimer') {
        const comptes = [...new Set(sel.map((a) => (vintedDe(a) || {}).compte).filter((c) => c != null && c !== ''))];
        const j = jugerCibles(comptes.map((c) => ({ site: 'vinted', compte: String(c) })), 'supprimer', ['file']);
        return comptes.length && j.ok ? { ok: true } : comptes.length ? refusPorte(j.verdict) : { ok: false, raison: tr('egalite.action.vintedSeul') };
      }
      if (PANNEAU_DE_SELECTION[A.cle] && panneauEnRetard()) return { ok: false, raison: panneauEnRetard() };
      if (A.robot) { const c = new Set(sel.map((a) => (vintedDe(a) || {}).compte)); if (c.size > 1) return { ok: false, raison: tr('egalite.action.vintedSeul') }; }
      // (25 nov., décision du 24 nov. — CLAUDE.md §3) Aucun compte de la sélection n'est connecté (ni par la file, ni par le
      //    panneau) ⇒ le geste est ÉTEINT et dit pourquoi — avant : le bouton restait allumé et le toucher ne faisait rien.
      if (PANNEAU_DE_SELECTION[A.cle]) {
        const X = ACTIONS_EXTENSION[PANNEAU_DE_SELECTION[A.cle]] || {}, g = gesteDuPanneau(X.page, X.action);
        const comptes = [...new Set(sel.map((a) => (vintedDe(a) || {}).compte).filter((c) => c != null && c !== ''))];
        const j = jugerCibles(comptes.map((c) => ({ site: 'vinted', compte: String(c) })), g);
        // (7 déc.) « Modifier les articles » passe d'abord par la file (la feuille de VRM) : la porte du geste `modifier` suffit.
        if (A.cle === 'modifier' && comptes.length && jugerCibles(comptes.map((c) => ({ site: 'vinted', compte: String(c) })), 'modifier', ['file']).ok) return { ok: true };
        if (comptes.length && !j.ok) return refusPorte(j.verdict);
      }
      return { ok: true };
    },
  }));
  // (19 nov. soir, « tout doit marcher aussi pour Leboncoin et Vestiaire ») Les gestes que CHAQUE site permet, par les chemins
  // EXISTANTS : le prix sur tous ses sites d'un N° (la feuille « Changer le prix », `vrm:prix-partout` : Vinted, Leboncoin
  // `baisserPrixLbc`, Vestiaire `baisserPrixVestiaire`, chacun avec ses garde-fous) — un article à la fois ; la PAUSE Leboncoin
  // sur son geste CONFIRMÉ (`lbcPause`, une à la fois, la réponse de Leboncoin dite), jamais une suppression.
  const lbcEnLigne = (a) => a.annonces.filter((x) => x.site === 'leboncoin' && x.etat === 'enligne');
  actions.push(
    { cle: 'prixSites', libelle: tr('egalite.action.prixSites'), icone: 'cash', phrase: tr('egalite.action.prixSites.phrase'),
      pour: (a) => !!a.numero && a.annonces.some((x) => x.etat === 'enligne'),
      juger: (sel) => (sel.length === 1 ? { ok: true } : { ok: false, raison: sel.length ? tr('egalite.action.unALaFois') : tr('egalite.selection.aucune') }) },
    // (20 nov., décision de Julien) La pause Leboncoin se fait dans le panneau de l'extension, sur leboncoin.fr.
    { cle: 'pauseLbc', libelle: tr('actionsExt.pause'), icone: 'archive', phrase: tr('actionsExt.phrase', { site: 'Leboncoin' }),
      pour: (a) => lbcEnLigne(a).length > 0,
      juger: (sel) => { if (!sel.length) return { ok: false, raison: tr('egalite.selection.aucune') };
        if (panneauEnRetard()) return { ok: false, raison: panneauEnRetard() };
        // (1er déc.) aucun compte Leboncoin de la sélection connecté (ni file, ni panneau) ⇒ éteint d'avance, la ligne courte.
        const j = jugerCibles(sel.flatMap((a) => lbcEnLigne(a).map((x) => ({ site: 'leboncoin', compte: String(x.compte || '').replace(/^lbc-account:/i, '') }))), 'pause');
        return j.ok ? { ok: true } : refusPorte(j.verdict); } });
  // (1er déc., ebay-parite — Julien : « tout comme Vinted pour eBay ») Les gestes qu'eBay PERMET, par les routes de l'onglet eBay
  // (src/ebayAnnonces.js) : « Terminer sur eBay » et « Remettre en vente » (`relanceProposable`, frais dits). L'API eBay, pas
  // l'extension : SA confirmation, une à la fois.
  const perduesEb = (() => { try { return load('vinted_pairs_lost', {}); } catch (_) { return null; } })();
  if (_EB) actions.push(..._EB.actionsEbay({ tr, perdues: perduesEb }));
  // (28 nov., lot sneakers-cote) « Modifier en masse » : la sélection (tous sites) ouvre la feuille Sneakers · En masse, déjà cochée ;
  // là : −x % / prix / marque / pointure ⇒ récapitulatif (plancher prix mini / ta règle générale) ⇒ SON « Appliquer » (src/sneakers/masse.js).
  // (28 nov., main-vert) Sneakers seulement (Julien, 11 nov. : « arrête de faire allusion à des chaussures ») : référence, pointure, cote.
  if (vendReel() === 'sneakers') actions.push({ cle: 'masse', libelle: tr('snk.action.masse'), icone: 'grid', phrase: tr('snk.action.massePhrase'),
    pour: (a) => a.annonces.some((x) => x.etat === 'enligne'),
    juger: (sel) => (sel.length ? { ok: true } : { ok: false, raison: tr('egalite.selection.aucune') }) });
  const pauserLbc = (choisis) => {
    const l = choisis.flatMap((a) => lbcEnLigne(a).map((x) => ({ id: String(x.id), compte: String(x.compte || '').replace(/^lbc-account:/i, ''), numero: a.numero || '' })));
    if (!l.length) return;
    // (24 nov., lot agir-tout) DEPUIS VRM, compte par compte (la file, par la porte) ; ce qui n'y passe pas : le panneau (gardé).
    (async () => {
      const ok = l.filter((x) => agirMaintenant('leboncoin', x.compte, 'pause', 'file').ok), reste = l.filter((x) => !ok.includes(x));
      if (ok.length) { const r = await envoyerSerie('pause', 'pause', ok.map((x) => ({ site: 'leboncoin', compte: x.compte, num: x.numero, args: { id: x.id } }))); dire(r.n ? tr('agir.envoi.ici') + (r.n > 1 ? ' · ' + r.n : '') : (texteRaison(r.verdict) || tr('agir.envoi.base'))); }
      if (reste.length) { const c1 = [...new Set(reste.map((x) => x.compte))]; ouvrirPanneau({ site: 'leboncoin', compte: c1.length === 1 && c1[0] ? c1[0] : '*', page: 'annonces', ids: reste.map((x) => x.id), action: 'pause' }); }
    })();
  };
  // (22 déc., concurrents-vinted) SUPPRIMER PLUSIEURS ANNONCES VINTED : SA confirmation (irréversible), puis UNE commande à la
  // fois, la suivante seulement après l'issue de la précédente (src/agir/supprimerMasse.js) ; ce que la porte n'ouvre pas est sauté.
  const supprimerPlusieurs = async (choisis) => {
    const brut = choisis.map((a) => { const v = vintedDe(a); return v && !v.verif ? { compte: v.compte, id: v.id, numero: a.numero || '', titre: a.titre || '', brouillon: v.etat === 'brouillon' } : null; }).filter(Boolean);
    const brouillonDe = new Set(brut.filter((x) => x.brouillon).map((x) => x.compte + ':' + x.id));
    const { cibles: toutes, enTrop } = ciblesSuppression(brut);
    const cibles = toutes.filter((c) => agirMaintenant('vinted', c.compte, 'supprimer', 'file').ok);
    if (!cibles.length) { toast(tr('sm.aucune')); return; }
    const oui = await askConfirm({ title: tr('sm.titre', { n: cibles.length }), desc: tr('sm.desc') + (cibles.some((c) => brouillonDe.has(c.compte + ':' + c.id)) ? ' ' + tr('sm.brouillons') : '') + (enTrop ? ' ' + tr('sm.enTrop', { n: enTrop, max: SUPPRESSION_MAX }) : '') + (toutes.length > cibles.length ? ' ' + tr('sm.sautees', { n: toutes.length - cibles.length }) : ''),
      ok: tr('sm.ok', { n: cibles.length }), cancel: tr('sm.annuler'), danger: true, irreversible: true });
    if (!oui) return;
    const attendre = (id) => new Promise((res) => {
      let fin = null; const stop = suivreCommande(id, (v) => { if (v && ['fait', 'refuse', 'incertain', 'perimee', 'annulee'].includes(v.etat)) { clearTimeout(fin); stop(); res(v); } });
      fin = setTimeout(() => { stop(); res({ etat: 'incertain', code: 'attente' }); }, 10 * 60000);
    });
    dire(tr('sm.enCours', { n: cibles.length }));
    const b = await supprimerEnMasse({ cibles, confirme: true, attendre,
      envoyer: (c) => envoyerGeste({ site: 'vinted', compte: c.compte, geste: 'supprimer', distGeste: 'supprimer', args: { id: c.id, numero: c.numero, titre: c.titre, ...(brouillonDe.has(c.compte + ':' + c.id) ? { brouillon: true } : {}) }, num: c.numero, confirme: true }),
      surAvance: ({ i, total }) => { if (i + 1 < total) dire(tr('sm.avance', { i: i + 1, n: total })); } });
    dire(b.arret ? tr('sm.arret', { faites: b.faites, reste: b.nonEnvoyees }) : tr('sm.fini', { faites: b.faites, sautees: b.sautees }));
    try { window.dispatchEvent(new CustomEvent(EVT_RELIRE_ANNONCES)); } catch (_) {}
  };
  const onAction = (k, choisis) => {
    if (k === 'prixSites') { const a = choisis[0]; if (a && a.numero) { try { window.dispatchEvent(new CustomEvent('vrm:prix-partout', { detail: String(a.numero) })); } catch (_) {} } return; }
    if (k === 'pauseLbc') { pauserLbc(choisis); return; }
    if (_EB && _EB.GESTES_EBAY.includes(k)) { _EB.gesteEbay(k, choisis[0], { appel: appelEbay, confirmer: askConfirm, corps: corpsCompteEbay, t: tr, euros: (n) => fmt(n), perdues: perduesEb, dire,
      relire: () => { try { window.dispatchEvent(new CustomEvent(EVT_RELIRE_ANNONCES)); } catch (_) {} } }); return; }
    if (k === 'masse') { poserPreselectionSneakers(choisis.flatMap((a) => a.annonces.filter((x) => x.etat === 'enligne').map((x) => x.site + ':' + x.id))); try { window.dispatchEvent(new CustomEvent('vrm:sneakers', { detail: 'masse' })); } catch (_) {} return; }
    if (k === 'agent') { setAgent(choisis); return; }
    // (17 déc., actions-groupees) le plancher jamais franchi, chaque article par la porte (src/agir/groupees.js).
    if (k === 'baisser' || k === 'masquer') { setGroupe({ action: k, articles: choisis }); return; }
    if (k === 'supprimer') { if (SUPPRESSION_SERIE_OUVERTE) supprimerPlusieurs(choisis); return; }
    if (k === 'partout') { const nums = choisis.map((a) => a.numero).filter(Boolean); if (nums.length) { try { window.dispatchEvent(new CustomEvent('vrm:publier-partout', { detail: { nums } })); } catch (_) {} } return; }
    const sel = choisis.map(vintedDe).filter((v) => v && !v.verif).map((v) => ({ uid: v.compte, id: v.id }));
    if (!sel.length) { toast(tr('egalite.action.vintedSeul')); return; }
    // (14 déc., republier-main-cote) « Republier » (et l'ancien « à la main ») : le CHOIX extension / à la main.
    demanderActionAnnonces(k === 'recreer' || k === 'main' ? 'republier' : k, sel);
  };
  // (19 nov. soir) Le TABLEAU de l'ordinateur : les articles au site et au compte choisis, chacun avec SON état (`statutTableau`) ;
  // « Dorment » = la règle du segment (`filtrerArticles` etat 'dorment'), au même site et au même compte.
  // (5 déc.) Le site et le compte : la rangée du haut (`modeleF` porte déjà les seules annonces cochées).
  const siteT = filtreT.site, compteT = '';
  const lignesT = React.useMemo(() => {
    if (!modeleF) return modeleF;
    const dort = filtreT.dort === 'dorment' ? new Set(filtrerArticles(modeleF.articles, { ...opts, site: siteT, compte: compteT, etat: 'dorment' }).map((a) => a.cle)) : null;
    const out = [];
    for (const a of trierArticles(modeleF.articles)) { if (dort && !dort.has(a.cle)) continue; const st = statutTableau(a, { site: siteT, compte: compteT }); if (st) out.push({ a, statut: st }); }
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeleF, siteT, compteT, filtreT.dort, seuil]);
  const tableau = {
    site: siteT,   // (20 nov.) le site du tableau : les intertitres par compte s'y rangent
    statuts: statutsT, onStatuts: (l) => setStatutsT(Array.isArray(l) ? l : []),
    articles: jamaisLu ? null : lignesT, majLe: jamaisLu ? null : lueVinted && majLe != null ? lueVinted : majLe, rafraichit: relit, vendues: !lu || lu.venduesSu === undefined ? 'lecture' : lu.venduesSu ? 'su' : 'passu', onRafraichir: () => { setRelit(true); setTic((t) => t + 1); },
    compte: null,   // (5 déc.) un seul contrôle des comptes : « Comptes » de la rangée du haut
    // (20 nov., précision de Julien) Plus d'entrée « Automatisations » dans Annonces : elles vivent dans l'extension.
    filtres: [
      // (22 nov., Julien : « applique un filtre par plateforme, les filtres ne sont pas précis ») « Site », nommé, à côté de
      // Statut, chaque site avec SON nombre de rangées (tous statuts, Ancienneté appliquée) — la même règle que le tableau.
      // (25 nov.) Les entrées sont celles du filtre de l'onglet (sites PRÉSENTS, src/filtrePlateforme.js), chacune avec son logo.
      { cle: 'dort', libelle: tr('tableau.filtre.anciennete'), valeur: filtreT.dort, onChange: (v) => { if (v === 'arepublier') { setFiltre((f) => ({ ...f, etat: 'arepublier' })); return; } setFiltreT((f) => ({ ...f, dort: v })); },
        options: [{ cle: 'toutes', libelle: tr('tableau.filtre.toutes') }, { cle: 'dorment', libelle: tr('tableau.filtre.dorment', { n: seuil }) }, { cle: 'arepublier', libelle: tr('egalite.etat.arepublier') }] },
      // (22 nov., choix n° 35) « Photo » : Toutes · Photo en double (le nombre de groupes que la règle signale).
      ...(photoRes && photoRes.groupes.length ? [{ cle: 'photo', libelle: tr('photoDouble.filtre'), valeur: 'toutes', onChange: (v) => { if (v === 'photodouble') setFiltre((f) => ({ ...f, etat: 'photodouble' })); },
        options: [{ cle: 'toutes', libelle: tr('photoDouble.toutes') }, { cle: 'photodouble', libelle: tr('egalite.etat.photodouble'), n: photoRes.groupes.length }] }] : []),
    ],
  };
  // ── (27 nov., choix de Julien) « PAIRES QUI DORMENT », LE PLAN ── plus de 21 j en ligne, rangées par l'argent qui dort (l'achat
  // CONNU), vues et favoris LUS (la courbe de l'annonce, sinon le dressing), trois gestes par LA porte (`peutAgir`) : republier
  // (l'atelier, `republierDansApp`, SA confirmation), baisser jusqu'à SON plancher (la file `prix`, SA confirmation, la garde du
  // prix), favoris (la page favoris du panneau, CETTE annonce). Pas connectée ⇒ lecture seule, la raison dite. Rien ne part seul.
  const [planOuvert, setPlanOuvert] = React.useState(false);
  const [courbesPlan, setCourbesPlan] = React.useState(undefined);   // undefined lecture · null pas su · { rows, alias }
  const [saisiePlan, setSaisiePlan] = React.useState(null);
  const planBase = React.useMemo(() => {
    if (!modeleSC) return modeleSC;
    const roles = load(CLE_ROLES_COMPTES, {}) || {};
    const arts = modeleSC.articles;   // (5 déc.) les annonces des sites et comptes cochés (la rangée du haut) ; (17 déc.) pas les filtres Marque · Taille · Couleur
    return { arts, exclus: new Set(Object.keys(roles).filter((u) => roles[u] === 'achats')) };
  }, [modeleSC]);
  const plan = React.useMemo(() => (planBase ? planPairesDorment(planBase.arts, { seuil, comptesExclus: planBase.exclus, courbes: courbesPlan || undefined, regleGenerale: regleGeneraleApp(), prixRefs, sitesOfferts: sitesProposes() }) : planBase), [planBase, courbesPlan, prixRefs, seuil]);   // (29 déc., revue) le seuil de « Dorment », pas 21 j
  const sigCourbes = plan ? plan.lignes.filter((l) => l.site === 'vinted').map((l) => l.id).join(',') : '';
  React.useEffect(() => {
    // Les courbes ne se lisent qu'à l'OUVERTURE du plan (une requête projetée, jamais la ligne entière).
    if (!planOuvert || !sigCourbes) return undefined;
    const sel = selectCourbesPlan(sigCourbes.split(','));
    if (!sel) return undefined;
    let mort = false;
    lireTout('id=like.courbes_annonces_*&select=' + sel.select, { strict: true }).then((rows) => { if (!mort) setCourbesPlan(Array.isArray(rows) ? { rows, alias: sel.alias } : null); }, () => { if (!mort) setCourbesPlan(null); });
    return () => { mort = true; };
  }, [planOuvert, sigCourbes]);
  // (14 déc., republier-main-cote) « Republier » n'est plus éteint d'avance : le CHOIX dit si l'extension peut agir (« à la main » sinon).
  const jugerPlan = (site, compte, geste, par) => (geste === 'republier' ? { ok: true } : agirMaintenant(site, compte, geste, par));
  // (14 déc., republier-main-cote) le CHOIX (extension / à la main), comme partout.
  const republierPlan = (l) => { setPlanOuvert(false); demanderActionAnnonces('republier', [{ uid: String(l.compte || ''), id: String(l.id) }]); };
  const baisserPlan = (l, versC) => { if (!(versC > 0) || !(l.prixC > versC) || !l.plancher) return; (async () => {
    const m = fmt(versC / 100);
    const oui = await askConfirm({ title: tr('pdo.baisse.titre', { m }), desc: tr('pdo.baisse.desc', { avant: fmt(l.prixC / 100), apres: m, plancher: fmt(l.plancher.c / 100) }) + (l.aConfirmer ? ' ' + tr('pdo.baisse.garde') : ''), ok: tr('pdo.baisse.oui') });
    if (!oui) return;
    const r = await envoyerGeste({ site: l.site, compte: l.compte, geste: 'baisser', distGeste: 'prix', args: { id: l.id, prix: versC / 100, prixAvant: l.prixC / 100 }, num: l.numero || '', avant: l.prixC / 100 });
    dire(issueTexteAgir(r)); })(); };
  const favorisPlan = (l) => ouvrirPanneau({ site: 'vinted', compte: l.compte, page: 'favoris', ids: [l.id], action: 'envoyer' });
  // (17 déc., articles-dorment) « Publier aussi » : l'atelier « Publier sur un autre site » existant, par le N° (l'identité de
  // l'article) — c'est lui qui choisit le site et passe la porte site par site. Rien ne part d'ici.
  const aussiPlan = (ls) => { const nums = [...new Set((Array.isArray(ls) ? ls : [ls]).map((l) => String((l && l.numero) || '')).filter(Boolean))];
    if (!nums.length) return; setPlanOuvert(false); try { window.dispatchEvent(new CustomEvent('vrm:publier-partout', { detail: { nums } })); } catch (_) {} };
  // (17 déc.) La SÉRIE d'une sélection : les lignes arrivent déjà triées par `selectionPlan` (LA porte et le plancher de CHAQUE
  // ligne). Republier : LE CHOIX existant (extension / à la main) sur ces annonces Vinted. Baisser : UNE confirmation (avec la
  // garde du prix), puis la file `prix` de chaque annonce à SON plancher, au nom de SON compte (`envoyerSerie` repasse la porte).
  const seriePlan = (k, ls) => {
    if (!Array.isArray(ls) || !ls.length) return;
    if (k === 'republier') { setPlanOuvert(false); demanderActionAnnonces('republier', ls.filter((l) => l.site === 'vinted').map((l) => ({ uid: String(l.compte || ''), id: String(l.id) }))); return; }
    if (k === 'aussi') { aussiPlan(ls); return; }
    if (k !== 'baisser') return;
    // LA PORTE, ligne par ligne (peutAgir) : une ligne que la porte refuse ne part pas, même si la barre l'a laissée passer.
    const partent = ls.filter((l) => l.plancher && l.baisseC > 0 && l.prixC > l.baisseC && l.baisseC >= l.plancher.c).filter((l) => jugerPlan(l.site, l.compte, 'baisser', 'file').ok);
    if (!partent.length) return;
    (async () => {
      const gros = partent.filter((l) => l.aConfirmer).length;
      const oui = await askConfirm({ title: tr('pdo.serieBaisse.titre', { n: partent.length }), desc: tr('pdo.serieBaisse.desc') + (gros ? ' ' + tr('pdo.serieBaisse.garde', { n: gros }) : ''), ok: tr('pdo.baisse.oui') });
      if (!oui) return;
      const r = await envoyerSerie('baisser', 'prix', partent.map((l) => ({ site: l.site, compte: l.compte, id: l.id, num: l.numero || '', avant: l.prixC / 100, args: { id: l.id, prix: l.baisseC / 100, prixAvant: l.prixC / 100 } })));
      dire(r && r.n ? tr('agir.baisse.parti', { n: r.n }) : issueTexteAgir(r));
    })();
  };
  const entreeDorment = filtre.etat === 'dorment' || filtreT0.dort === 'dorment'
    ? <EntreePairesDorment plan={plan} sommes={sommes} euros={(n) => fmt(n)} onOuvrir={() => setPlanOuvert(true)}/> : null;
  // (20 nov.) RELIER DEPUIS LA LISTE — Julien : « on ne peut pas relier des annonces comme ça, on est obligé d'appuyer dessus,
  // regarder la fiche ». L'état du lien et LA proposition de chaque annonce d'un autre site sont LUS (src/liaisonEtat.js, calculés
  // par les règles du parcours) ; SON toucher passe par `relierDepuisListe` (la proposition relue, le geste du parcours).
  const [, majLiaison] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { const fin = abonnerLiaison(majLiaison); demanderLiaison(false); return fin; }, []);
  const liaison = {
    de: (a) => {
      const x = a && Array.isArray(a.annonces) ? a.annonces.find((y) => y.site !== 'vinted') : null;
      if (!x) return null;
      const site = NOM_SITE[x.site] || x.site, st = etatLienLu(site, x.id);
      if (st.etat === 'passu') return null;
      return { site, id: String(x.id), etat: st.etat, numero: st.numero, prop: st.etat === 'aRelier' ? propositionLu(site, x.id) : null };
    },
    relier: (l) => { if (l && l.prop) relierDepuisListe({ site: l.site, id: l.id, paireId: l.prop.paireId }); },
    autre: (l) => { if (l) ouvrirLiaison({ site: l.site, id: l.id }); },
    propre: (l) => { if (l) queSurCeSite({ site: l.site, id: l.id }); },
    lot: (ls) => { const cles = ls.filter((l) => l && l.prop && l.prop.niveau === 'sur').map((l) => `${l.site}:${l.id}`); if (cles.length) ouvrirLiaison({ vue: 'lot', cles }); },
    Photo: (src, o) => <PhotoVinted src={src} alt="" loading="lazy" decoding="async" className={o && o.className} style={o && o.style}/>,
  };
  // (24 déc., train ext 19) Le lien de la tuile du panneau (`?annonce=<id>&numero=modifier`, src/lienAnnonce.js) : la saisie du N°
  // de CETTE annonce (son identifiant Vinted, jamais un titre), une fois, dès qu'elle est dans la liste lue.
  React.useEffect(() => {
    let id = ''; try { id = sessionStorage.getItem(CLE_LIEN_NUMERO) || ''; } catch (_) { id = ''; }
    if (!id || !Array.isArray(liste)) return;
    const a = liste.find((x) => x && annonceVintedDe(x) === id);
    if (!a) return;
    try { sessionStorage.removeItem(CLE_LIEN_NUMERO); } catch (_) {}
    // (24 déc., etiquetage-design) plus de feuille : la rangée de CETTE annonce passe en saisie EN PLACE (AnnoncesCartes) ;
    // offre sans numérotation ⇒ l'écran des offres, comme au toucher.
    if (!actionNumero.permis) { actionNumero.offre(); return; }
    setTimeout(() => { try { window.dispatchEvent(new CustomEvent('vrm:numero-en-place', { detail: { vinted: id } })); } catch (_) { /* rien */ } }, 0);
  }, [liste]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
    <VueAnnonces ensemble={ensemble} grouper={grouper} brouillonDe={brouillonDe} onRetirerBrouillon={retirerBrouillon} froides={froides} dorment={entreeDorment ? { entree: entreeDorment } : null} siteFixe={!!siteEspAE} parMail={modeleSC && Array.isArray(modeleSC.articles) ? modeleSC.articles.filter((a) => a && a.venteMail) : null} ventesMailSeules={vintedIci ? seulesMail : []} priorite={priorite} photoDouble={photoDouble} plusVueDe={plusVueDe} videAction={!accounts.length ? <div className="vrm-vide-plein" data-vide-geste="relier"><BoutonBlanc onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vintedaccounts' })); } catch (_) {} }} attrs={{ 'data-ux-vide-geste': 'relier' }}>{tr('commun.relierCompte')}</BoutonBlanc></div> : null} sansCompte={aucunCpt === true ? <div className="vrm-vide-plein" data-vide-geste="relier"><BoutonBlanc onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vintedaccounts' })); } catch (_) {} }} attrs={{ 'data-ux-vide-geste': 'relier' }}>{tr('commun.relierCompte')}</BoutonBlanc></div> : null} filtreSite={false} Logo={logoDuSite} dortDe={dortDe} Photo={(src, o) => <PhotoVinted src={src} alt="" loading="lazy" decoding="async" className={o && o.className} style={o && o.style}/>}
      onCompleter={(sujet) => { try { window.dispatchEvent(new CustomEvent('vrm:completer', { detail: { sujet, num: '', lot: false, at: Date.now() } })); } catch (_) {} }} liaison={liaison} travail={tableau} articles={liste} jamaisLu={jamaisLu} piedJamais={piedJamais} comptes={comptes} filtre={filtre} onFiltre={setFiltre} barreSites={jamaisLu ? null : barreSC} sites={sites} recherche={q} onRecherche={setQ}
      triTel={triAnnoncesVersTel(triVue)} onTriTel={(t) => setTriVue(triTelVersAnnonces(t))} triTableau={triAnnoncesVersColonne(triVue)} onTriTableau={(t) => setTriVue(triColonneVersAnnonces(t))}
      actions={actions} onAction={onAction} onFait={onFait}
      onPrix={(a) => { if (a.numero) { try { window.dispatchEvent(new CustomEvent('vrm:prix-partout', { detail: String(a.numero) })); } catch (_) {} } }}
      onRelier={(a) => { const x = a.annonces.find((y) => y.site !== 'vinted'); if (x) { try { window.dispatchEvent(new CustomEvent('vrm:liaison-ouvrir', { detail: { site: NOM_SITE[x.site], id: String(x.id), vue: null } })); } catch (_) {} } }}
      // (23 nov., Julien : « pas de Relier à un achat dans le ⋯ d'une annonce, ce n'est pas normal ») La MÊME feuille que Ventes et Achats
      // (« Relier achats et ventes », src/relierGlisser.js) ouverte sur CETTE annonce (son identifiant Vinted, `a:{id}`) : c'est SON
      // toucher puis son « Oui » qui relient, jamais une ressemblance. Une annonce déjà reliée ouvre sa fiche (Délier, Reçu).
      onRelierAchat={(a) => { if (a.achat != null && a.numero) { ouvrirFicheArticle(a); return; }
        // (28 nov., relier-annonces-bug) Une annonce Leboncoin / eBay / Vestiaire (sans Vinted) : SA carte, par l'identifiant de son
        // annonce (`s:{site}:{id}`, la clé de la feuille) — elle s'ouvrait sans cible. `retour` : fermer ramène ici.
        const v = a.annonces.find((y) => y.site === 'vinted' && y.id != null);
        const cible = v ? 'a:' + String(v.id) : (a.porteur && a.porteur.type === 'site' && a.porteur.cle ? 's:' + a.porteur.cle : '');
        // (28 nov.) Le 2ᵉ toucher d'un double toucher tombait sur l'écran Achats qui arrive (il ouvrait la fiche d'un achat sous la
        // feuille) : 500 ms, un voile transparent le prend.
        try { const d = document.createElement('div'); d.setAttribute('data-relier-bouclier', ''); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:transparent;touch-action:none';
          const stop = (e) => { e.preventDefault(); e.stopPropagation(); }; for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend']) d.addEventListener(t, stop, true);
          document.body.appendChild(d); setTimeout(() => { try { d.remove(); } catch (_) {} }, 500); } catch (_) {}
        try { window.__vrmRelierCible = { cible, retour: 'annonces', at: Date.now() }; window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })); setTimeout(() => { try { window.dispatchEvent(new Event('vrm:relier-ouvrir')); } catch (_) {} }, 300); } catch (_) {} }}
      // (1er déc., lot debutant-1) « Publier un article » ouvre une NOUVELLE annonce (« Préparer mes photos », le « + » de la coque,
      // src/enAttente/preparer.js) ; publier un article EXISTANT ailleurs reste « Publier sur un autre site » (action `partout`).
      onPublier={ouvrirPreparerPhotos}
      // (19 nov., fiche directe) Un toucher sur un article numéroté ouvre SA fiche complète (par son N°, l'identité de l'article).
      onFiche={ouvrirFicheArticle}
      // (24 déc., etiquetage-design — « directement cliquer dessus et modifier ») Le N° se tape EN PLACE (src/etiquetage/NumeroEnPlace.jsx) :
      // plus de feuille ; un refus se dit sous le champ, rien n'est écrit tant que ce n'est pas valide (`poserNumeroManuel`, règle inchangée).
      // Offre sans numérotation (Gratuit, 9,99 €) ⇒ « inclus à 19,99 € » (l'écran des offres, jamais un paiement direct).
      onNumero={actionNumero}
      // (9 déc., maquette v4 02-04) Au téléphone, les baisses proposées passent dans « ⋯ » (leur feuille) ; Filtres lit les sites et comptes.
      // (15 déc., republier-modes) « Brouillon prêt · à valider » : les brouillons « En ligne → brouillon » qui attendent SON « Valider ».
      // (17 déc., ci-vrai-design D3) « À régler » publié par Aujourd'hui pour Annonces (« Publiée sans filigrane : un N° ? », …) : l'écran
      // d'hier qui le rendait (App.jsx, `rendreTache('annonces')`) est caché derrière cette liste — la question n'était montrée nulle part.
      // Un créneau à lui (pas `enAttente`, que la page v4 du téléphone ne pose que sous « À publier »).
      // (24 déc., proposition 113) « Prix à vérifier » vit dans CE créneau (posé au téléphone et à l'ordinateur, quel que soit le filtre).
      // (29 déc., coutures) `site` : dans l'espace d'un site, « À régler » tait les groupes d'un AUTRE site (src/designV2/aRegler.js
      // `groupePourSite`, la règle d'Ventes et Achats) — un groupe eBay posé ici ouvrait l'espace eBay depuis Vinted · Annonces.
      aReglerV2={<><RangeePublications/>{cartePrixAVerifier}<ARegler onglet="annonces" Icon={Icon} Photo={PhotoVinted} site={siteEspAE}/></>}
      enAttente={<>{carteBaisses}<BrouillonsAValider lireTout={lireTout} askConfirm={askConfirm} euros={(n) => fmt(n)}/><React.Suspense fallback={<PlaceDossier/>}><DossierEnAttente/></React.Suspense></>}
      sc={{ sites: sitesBarre, choixSites: sitesP, onSites: poserSites, comptes: optionsComptesA, choixComptes: comptesP, onComptes: poserComptes }} facettes={facettesVue}
      baisses={{ n: baisses.length, contenu: carteBaisses }} seuilDort={seuil}
      onEcranSite={onEcranSiteVu} ecransRelies={ecransReliesVus} limites={limites} manque={manque}
      euros={(n) => fmt(n)} depuisTexte={(ms) => tr('egalite.jours', { n: Math.max(0, Math.floor((Date.now() - ms) / JOUR)) })} nomSite={nomSite} Icon={Icon}/>
    <FeuillePairesDorment sommes={sommes} ouverte={planOuvert} onFermer={() => setPlanOuvert(false)} plan={plan} juger={jugerPlan} euros={(n) => fmt(n)} texteRaison={texteCourt}
      Photo={(src, o) => <PhotoVinted src={src} alt="" loading="lazy" decoding="async" className={o && o.className} style={o && o.style}/>}
      onRepublier={republierPlan} onBaisser={baisserPlan} onFavoris={favorisPlan} onAussi={(l) => aussiPlan([l])} onSerie={seriePlan} onAchat={(l) => { setPlanOuvert(false); setSaisiePlan({ article: l.article, champ: 'buyPrice' }); }}/>
    <FeuilleFait cible={saisiePlan} euros={(n) => fmt(n)} onFait={onFait} onFermer={() => { setSaisiePlan(null); setPlanOuvert(true); }}/>
    {offreNumeros ? <React.Suspense fallback={null}><FeuilleOffreNumeros raison="numeros" cible="pro" onFermer={() => setOffreNumeros(false)}/></React.Suspense> : null}
    {agent ? <React.Suspense fallback={null}><PublierAgent ouverte articles={agent} onRetour={() => setAgent(null)}/></React.Suspense> : null}
    {groupe ? <React.Suspense fallback={null}><FeuilleGroupee action={groupe.action} articles={groupe.articles} onFermer={() => setGroupe(null)}/></React.Suspense> : null}
    </>
  );
}
