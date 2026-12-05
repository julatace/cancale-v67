// Découpé de Comptabilite.jsx (lot C0/C1…, 5 déc.) : le rendu du rôle « achats », chargé à la demande.
// Déplacement MÉCANIQUE (scripts/decouper-rendu.cjs) : le texte de l'enfant est celui de Comptabilite.jsx, inchangé ;
// ce qu'il lit du composant arrive par `c`. Voir docs/passation/2026-12-05-decoupe-comptabilite.md.
import { arriveeColisEmail, arriveeColisVinted, jourLocal, texteArrivee } from '../../../api/_lib/arrivee-colis.js';
import { cleReparti, statutRetourneExpediteur } from '../../../api/_lib/colis-non-retire.js';
import { normaliserSuivi } from '../../../api/_lib/etat-colis-email.js';
import { horairesDuPoint, texteHoraires } from '../../../api/_lib/horaires-relais.js';
import { GARDE_MAX_J, urgenceTri } from '../../../api/_lib/retrait-colis.js';
import { codePostalLu, repartiAffichable, suiviDeLigne, transporteurDeForme } from '../../../api/_lib/suivi-colis.js';
import { divisionActive, lotDeLAchat, peutRegrouper, totalADiviser } from '../../achatDivise.js';
import { poserVueAchats } from '../../achats/vitrineRetraits.js';
import { FILTRE_ANNULES, nombreAnnules } from '../../achatsAnnules.js';
import { categorieAchat, pointsDesAchats, rangerAchats, transporteurDAchat } from '../../achatsColis.js';
import { achatHorsRelier } from '../../achatsHorsRelier.js';
import { ongletAchat } from '../../achatsKops.js';
import { motAConfirmer, texteLimite } from '../../aConfirmer.js';
import { AUTH, AchatsTableau, Bouton, BoutonRappel, C, CARRIERS, CarteStatsApp, EXT_CAPACITES, FermeAuRetour, INV_STATUS, Icon, LigneSansDate, MicDictee, NOM_RECU_ACHAT, PeriodePicker, PhotoVinted, Pourquoi, ScreenHead, SheetShell, Skeleton, _harvestSeen, carrierKey, carrierName, cleNum, cleanLieu, codeRetrait, colisKey, dateFr, dateLocaleISO, etatColisEmail, extSait, extSaitLireCodes, extractBrand, extractColors, fetchEmailAchats, generateAchatJustificatif, iconeApp, joursAvant, lireTout, load, montantCommande, montantCommandeLu, numeroEcritActif, orderPhoto, prixAchatHorsNombre, qrImage, save, telechargerFichier, toast, tsCommande, txRecuAchat } from '../../App.jsx';
import { modeleSur } from '../../ceQuiRapporte.js';
import { attrCible } from '../../cibleNotif.js';
import Illustration from '../../composants/Illustration.jsx';
import { ParPaquets } from '../../composants/ParPaquets.jsx';
import { InputDiffere } from '../../composants/saisieDifferee.jsx';
import { BarreSerie, CaseSerie } from '../../composants/SelectionSerie.jsx';
import { coutAchatNet, enAttenteDe } from '../../coutAchatNet.js';
import DansFiche from '../../DansFiche.jsx';
import { cleFacture } from '../../factureAchat.js';
import { PastilleFacture } from '../../FactureAchat.jsx';
import { attrsFicheLigne, lireLigne, ouvrirLigne } from '../../ficheLigne.js';
import { FILTRES_ARTICLES, TRANCHES_PRIX, VIDE as VIDE_FILTRE, ecrireChoixFiltres, filtrerArticles, nombreChoisis, optionsFiltre } from '../../filtresArticles.js';
import { STYLE_FLOU } from '../../flouCompte.js';
import { montant } from '../../format.js';
import { FRAICHEUR_ACHATS_J } from '../../fraicheur.js';
import { localeCourante, tr } from '../../i18n/index.js';
import { trj } from '../../i18n/react.js';
import { achatDuColis, suivisAchat } from '../../liensColis.js';
import LigneGlissable from '../../LigneGlissable.jsx';
import { lireMeilleures } from '../../meilleuresSources.js';
import AchatsAVerifier from '../../natif/AchatsAVerifier.jsx';
import * as Natif from '../../natif/index.js';
import { quandCommandeVinted } from '../../ordreRecent.js';
import { texteNombrePasEnLigne } from '../../PasEnLigne.jsx';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { requeteDeLaVoix } from '../../rechercheVocale.js';
import { achatAnnule } from '../../registres.js';
import { lieuCompleteParTransporteur, nomRelaisPropre } from '../../relaisColis.js';
import { sorteRetrait } from '../../retraitSorte.js';
import { csvDe } from '../../selectionSerie.js';
import { medianeSue, sommeConnue, texteSomme } from '../../sommeConnue.js';
import { achatDisponible, lotDe, tailleDuTitre } from '../../suggestionsAchat.js';
import { LigneSuivi } from '../../SuiviCommande.jsx';
import { cleStatTransporteur } from '../../transporteursVisuels.js';
import React from 'react';
import { createPortal } from 'react-dom';
import { ACHAT_RETARD_J, AcctTag, AchatsEnDouble, AchatsHorsPlateforme, AchatsOutils, AchatsParEmail, AchatsPlus, AchatsVitrine, BoutonSuivreColis, CarrierBadge, CodeRetraitCopiable, DiviserAchat, EmptyState, EtatSuiviVinted, ExtEnRetard, LigneArrivee, LigneNouvelleVinted, LigneTransporteur, LoadError, MeilleuresSources, PropositionAchat, ReceptionEmails, RecusEmail, RetoursAVerifier, RetoursAchatBloc, SuivisManuels, TeteTransporteurs, apercuNumerosLot, casesLotApercu, compteAVCommun, creerGrosLot, dansPeriode, etapeDuSuiviManuel, garderPhotoHorsLigne, generateEtiquetteSku, generateRemboursementAttestation, idsCarteAchats, methodeDuPoint, nomPointRetrait, raisonAVCommune, raisonAVerifier, texteLimiteRetrait, trackUrl } from '../Comptabilite.jsx';

export function RenduAchats({ c }) {
  const { NoAcc, aConfirmer, aEncoreCode, aFilter, aVerifierRes, accName, accNameOf, accounts, acctOff, achatDiviser, achatLibreSerie, achatMenu, achatNotes, achatParTxPlus, achatPhKo, achatStage, achatsAffiches, achatsDoubles, achatsGroupees, achatsHorsRelierRes, achatsLusLe, achatsMax, achatsOutilsOuverts, achatsSansDate, achatsVidePur, actionsSerieAchats, addOffBuy, annBase, articlesDiviser, articlesLiaison, asoAnnuler, asoDeclarables, asoDeclarerLot, asoDelai, asoFichesLibres, asoFournisseurs, asoLots, asoRelier, asoRepartir, basculerRetourDepose, baseKO, boutonCalculette, boutonGlisser, buyNumByTxn, buys, buysBase, carteAchetees, changerListeRecherche, chezMoiDe, collected, compteDuColisEmail, curSub, dansPlateforme, delOffBuy, designV2, detailPasEnLigne, detailRetraitsDispo, detailsAchats, diviserAchatGeste, diviserTx, divisionsAchats, dropOffs, entreeSuiviAchat, estFloute, etatColisVinted, etatSuiviDe, facturesAchat, feuilleCreerPel, feuillePasEnLigne, fichesLibresDiviser, fileRelierA, filtreAchatsT, filtresAchatsArt, finsSuivis, fmtE0, foActions, garderAchatDouble, gestesRetraitAchats, horsLigneVue, horsMasques, imgMortes, importAchats, imprimerRetourAchat, indexSuivisAchats, lancerSerieAchats, liaison, libelleDiviser, lienConv, liensAchats, ligneSuiviAchat, linkedBuyIds, lireSuivis, lireTransp, lireVendeursAchats, listeRecherche, listings, liveStats, loadListings, loadOrders, lotDeRangee, markCollected, markPickupDone, markPickupDoneSerie, marquerRetourRegle, masquerAchat, masquerAchats, matchOrd, modeListeAchats, modeRetraits, nArticlesTx, nextNumero, nonRecusAchat, noterImgMorte, nouvelleDe, numeros, offBuys, offBuysTous, offSecOpen, onNav, only, openQrView, ordSearch, ordSearchDiff, ordiAchats, ordiCompta, ouvrirGlisser, pasEnLigneJ, periode, phaseReception, photosTxAchats, pickupDone, pickupUnion, preparerRetourPdf, prixVenteParNum, qrVivant, reafficherHorsDouble, receiptFor, recordUsed, recusAchat, recusRelies, refuserLiaison, regrouperAchatGeste, relaisDe, relierAchatAnnonce, relierAchatVente, relireSuivisManuelsPartout, relireSuivisVinted, repartirAchatGeste, retoursAchatVus, retoursClasses, retraitsOutils, rondsDansTete, serieAchats, setAFilter, setAchEmails, setAchatMenu, setAchatPhKo, setAchatsMax, setAchatsOutilsOuverts, setAsoOuvert, setBuyByNum, setBuys, setCodesAchatsA, setDetailRetraitsTel, setDiviserTx, setFeuillePasEnLigne, setFiltreAchatsT, setFiltresAchatsArt, setNoteEdit, setOffBuys, setOffSecOpen, setOrdSearch, setPeriode, setReceiptView, setRelierDepuis, setReventeVue, slotTeteOrdi, stockPourModele, suivisManuels, suivisVinted, tableauAchats, teteGroupe, texteLotRangee, trackForBuy, tracking, trackingKO, trackingRetrait, transp, transpMap, transporteurColis, unmarkCollected, unmarkPickupDone, updOffBuy, venduDuNum, ventilationDeTx, vitrineAchats } = c;
  return (<>{/* ⟦← rendu #achats-achats début⟧ */}
{curSub==='achats' && (<div className="vrm-achats" data-ecran-achats={modeRetraits?(retraitsOutils?'retraits-outils':'retraits'):'achats'}>
        {/* (26 oct.) Dans l'espace Vinted, l'onglet « Achats » sélectionné dit déjà le titre : pas deux fois (§7). */}
        {/* (9 nov., lot V) « Scanner » au point relais : la caméra lit le colis ⇒ l'achat qui porte CE n°
            de suivi ou CE code de retrait (src/scanColis.js), « J'ai retiré » sur SON toucher. */}
        {!dansPlateforme && (modeRetraits
          ? <ScreenHead icon="qr" title={tr('achats.colisRetirer2')} desc="Les colis à aller chercher : code de retrait, date limite, point relais." right={gestesRetraitAchats()}/>
          : <ScreenHead icon="bag" title={tr('historiqueSites.type.achats')} desc="En route, reçus, et le prix payé." right={<div className="vrm-achats-gestes" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>{boutonCalculette}{boutonGlisser}{gestesRetraitAchats}</div>}/>)}
        {/* (9 nov.) Pas dans Colis → À retirer : ce bloc y est rendu SOUS la liste (avant « Argent à vérifier ») et Colis porte
            déjà « Scanner » en tête de l'onglet (mode retrait) ; il ne reste que dans l'espace plateforme → Achats. */}
        {/* (11 nov., lot DJ3) « Scanner » au point relais vit dans la barre de la section « À retirer », en tête
            d'Achats (une fois) : ici, la calculette seule. */}
        {/* (14 nov., refonte Achats) La calculette vit dans la barre de recherche quand la liste a des achats (une barre d'outils). */}
        {dansPlateforme && !modeRetraits && !achatsVidePur ? (ordiAchats && slotTeteOrdi
          ? createPortal(<span className="vrm-achats-scan" data-achats-scan="tete">{boutonCalculette}{boutonGlisser}</span>, slotTeteOrdi)
          : <div className="vrm-achats-scan" data-achats-scan="" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>{ordiAchats ? <>{boutonCalculette}{boutonGlisser}</> : null}</div>) : null}
        {/* (3 nov.) LA carte d'Achats parle d'ACHATS (jamais « Vendu · mois ») : Dépensé du mois (la règle de la
            case « Dépensé » plus bas — hors annulés, `montantCommande` — sur le mois en cours), En route et Reçus
            (les nombres des onglets, `phaseReception`), À retirer (`vrm_colis_retirer`). Aucun nombre recalculé. */}
        {/* (4 déc., chantier A2) En vitrine, le mois et les nombres sont DANS la vitrine (une fois) : plus de carte de chiffres au-dessus. */}
        {dansPlateforme && !modeRetraits && !baseKO && !achatsVidePur && !(vitrineAchats && tableauAchats) && (() => {
          const lu = Array.isArray(buys.items);
          // (6 nov.) Les achats se lisent encore : « lecture… » (jamais « pas lu » qui deviendrait un nombre),
          // et la carte attend avec l'écran (src/AttenteEcran.jsx).
          const enLecture = !lu && !buys.error ? { raisonCourte: 'lecture…', enCours: true } : {};
          const m0 = new Date(); m0.setDate(1);
          const duMois = { from: m0, to: new Date() };
          const annule = achatAnnule;   // (3 nov.) la règle de « Dépensé », partagée avec le registre des achats (src/registres.js)
          const mois = lu ? buysBase.filter((o) => !annule(o) && dansPeriode(o, duMois)) : [];
          // (11 nov., famille « pas su ≠ 0 ») prix illisible ou compte pas relu : « au moins », la couverture dite.
          const depS = lu ? sommeConnue(mois, (o) => coutAchatNet(o, montantCommandeLu)) : null;   // (21 nov., lot relier-retires) remboursé = 0, partiel = le reste
          const attente = lu ? enAttenteDe(mois, montantCommandeLu) : null;   // non réclamé / retour : compté, « remboursement en attente » dit
          const comptesKO = lu ? (Array.isArray(buys.failedUids) ? buys.failedUids : []).map(String).filter((u) => !acctOff(u)).length : 0;
          const depPartiel = !!(depS && (depS.partiel || comptesKO > 0));
          // (16 nov., bancs-rouges-b) « Au moins 0 € » ne se dit JAMAIS (§5) : une somme partielle nulle est « pas su » (—),
          // et des comptes pas relus SANS aucun achat lu ne valent pas « 0 en route / 0 arrivés » (rien lu ≠ rien).
          const depense = depS ? (depPartiel && !depS.total ? null : depS.total) : null;
          const rienLu = lu && comptesKO > 0 && !buysBase.length;
          const n = { route: 0, recu: 0 }; if (lu) buysBase.forEach((o) => { const ph = phaseReception(o); if (n[ph] != null) n[ph]++; });
          // (14 nov., refonte Achats — AJOUT 3 de Julien : pas de carte sombre hors de Ma journée) LA même carte réglable,
          // dessinée en BANDE de chiffres compacte (styles-achats-photos.css §5) : mêmes chiffres, « Modifier », « ? ».
          // (23 nov., robot chaque-bouton) Sur Achats, la case « À retirer » mène à SA section, ici même : ouverte et mise en vue
          // (avant : `onNav('retraits')` revenait sur Achats déjà ouvert — rien ne bougeait, à l'ordinateur surtout).
          // (4 déc., audit-site-2, robot chaque-bouton) Rien à retirer ⇒ la section est cachée : le toucher le DIT (« Rien à retirer »),
          // il ne reste plus muet (bouton mort au téléphone).
          const allerRetirer = () => { try { window.dispatchEvent(new Event('vrm:retirer-ouvrir')); } catch (_) {} setTimeout(() => { try { const el = [...document.querySelectorAll('.vrm-achats-retirer-repli')].find((x) => x.getClientRects().length); if (el) { el.style.scrollMarginTop = '96px'; el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.setAttribute('data-vrm-signale', '1'); setTimeout(() => { try { el.removeAttribute('data-vrm-signale'); } catch (_) {} }, 1400); } else toast(tr('retraits.v.rien')); } catch (_) {} }, 60); };
          return <CarteStatsApp page="achats" aide liveStats={liveStats} className="vrm-fu-ecran vrm-achats-hero" ici="achats" onNav={onNav} clics={{ retirer: allerRetirer }} sel={{ site: 'toutes', compte: null, periode: null }}
            attrs={{ 'data-achats-hero': '' }}
            locaux={{
              depense: { nom: 'Dépensé du mois', court: tr('achats.depense'), type: 'eur', aide: tr('achats.achatsMoisHors') + (attente && attente.n ? ' ' + tr('rr.rembAttente', { n: String(attente.n) }) : ''), valeur: depense, partiel: depPartiel, manque: depPartiel ? [...(depS.partiel ? [`${depS.manque} prix pas lu${depS.manque > 1 ? 's' : ''}`] : []), ...(comptesKO ? [`${comptesKO} compte${comptesKO > 1 ? 's' : ''} pas relu${comptesKO > 1 ? 's' : ''}`] : [])] : [], couverture: depS && depS.partiel ? `${depS.connus} sur ${depS.n}` : '', ...enLecture, quand: (() => { const m = m0.toLocaleDateString('fr-FR', { month: 'long' }); return m.charAt(0).toUpperCase() + m.slice(1); })(), attrs: { 'data-n': lu ? String(mois.length) : '', 'data-remb-attente': attente ? String(attente.n) : '' } },
              enroute: { nom: 'En route', court: tr('achats.route'), type: 'n', aide: tr('achats.achatsPayesExpedies'), valeur: lu && !rienLu ? n.route : null, ...enLecture, attrs: { 'data-n': lu && !rienLu ? String(n.route) : '' } },
              recus: { nom: 'Arrivés', court: tr('achats.arrives'), type: 'n', aide: tr('achats.achatsLivresFinalises'), valeur: lu && !rienLu ? n.recu : null, ...enLecture, attrs: { 'data-n': lu && !rienLu ? String(n.recu) : '' } },
            }}/>;
        })()}
        {/* (5 nov.) Pourquoi des codes manquent (l'extension les lit dans les conversations, sur le
            compte connecté dans l'onglet) : dit ICI, sur l'écran où il le constate. Se tait si elle est à jour. */}
        {/* (11 nov., lot DJ3) Une fois sur Achats : la liste le dit, pas ses outils de retrait. */}
        {!retraitsOutils && <ExtEnRetard onNav={onNav}/>}
        {/* (5 nov., revue 2.16) Fournisseurs · Délai · Lots rangés derrière « … » : une seule carte de
            chiffres en tête, les outils à un geste (src/AchatsOutils.jsx, inchangé). */}
        {/* (23 nov., revue UX #7) Au téléphone, « ⋯ » porte aussi les gestes rares qui étaient posés au-dessus de la liste : Relier achats
            et ventes, le détail des retraits, la calculette (mêmes gestes, mêmes chemins). */}
        {!modeRetraits && !baseKO && achatsOutilsOuverts && !ordiAchats && dansPlateforme ? <Natif.Groupe attrs={{ 'data-achats-plus-gestes': '' }}>
          <Natif.Rangee icone={<Icon name="link" size={20}/>} titre={tr('glisser.entree')} fin="chevron" onClick={() => ouvrirGlisser()} attrs={{ 'data-glisser-ouvrir': 'achats' }}/>
          {detailRetraitsDispo ? <Natif.Rangee icone={<Icon name="qr" size={20}/>} titre={tr('v2.passe.detail')} fin="chevron" onClick={() => { setDetailRetraitsTel(true); setTimeout(() => { try { const el = document.querySelector('[data-v2-detail-retraits]'); if (el) { el.style.scrollMarginTop = '96px'; el.scrollIntoView({ block: 'start' }); } } catch (_) {} }, 120); }} attrs={{ 'data-achats-detail-retraits': '' }}/> : null}
          <Natif.Rangee icone={<Icon name="euro" size={20}/>} titre={tr('achats.calculette')} fin="chevron" onClick={() => { try { window.dispatchEvent(new Event('vrm:calculette')); } catch (_) {} }} attrs={{ 'data-achats-calculette': '' }}/>
        </Natif.Groupe> : null}
        {!modeRetraits && !baseKO && achatsOutilsOuverts && <div className="vrm-achats-outils" id="vrm-achats-outils" data-achats-outils="ouverts">
          <AchatsOutils fournisseurs={asoFournisseurs ? { ...asoFournisseurs, actions: foActions } : asoFournisseurs} delai={asoDelai} lots={asoLots} achatsDeclarables={asoDeclarables} fichesLibres={asoFichesLibres}
          onOuvrir={setAsoOuvert} onRelier={asoRelier} onRepartir={asoRepartir} onAnnulerRepartition={asoAnnuler} onDeclarerLot={asoDeclarerLot}
          onFiche={(n)=>{ try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(n) })); } catch (_) {} }}
          Retour={FermeAuRetour} Photo={(src)=><PhotoVinted src={src} alt="" loading="lazy"/>}/>
        </div>}
        {!retraitsOutils && <NoAcc/>}
        {/* (22 nov., lot achats-lot) La feuille « Diviser cet achat » (src/natif/ecrans/DiviserAchat.jsx). */}
        {diviserTx && achatDiviser ? (()=>{ const a = achatDiviser, tx = String(a.transaction_id); const dv = divisionActive(divisionsAchats, tx);
          return <DiviserAchat key={tx + (dv ? ':d' + dv.at : ':n')} ouverte onFermer={() => setDiviserTx(null)} Icon={Icon}
            achat={{ tx, titre: a.title || '', photo: orderPhoto(a) || '', prix: montant(montantCommande(a), { devise: a.price?.currency_code || 'EUR' }), date: a.date ? dateFr(a.date, { day: 'numeric', month: 'short', year: 'numeric' }) : '', compte: a._acc ? accNameOf(a._acc) : '' }}
            lot={lotDeLAchat({ achat: a, articles: articlesDiviser, nbTx: nArticlesTx[tx], division: dv })} articles={articlesDiviser}
            totalInfo={totalADiviser({ achat: a, ventilation: ventilationDeTx(tx) })} fichesLibres={fichesLibresDiviser}
            apercuNumeros={(k) => (k > 0 ? apercuNumerosLot(k) : [])} numeroEcrit={numeroEcritActif()} prixVenteDe={(n) => (prixVenteParNum && n ? prixVenteParNum.get(cleNum(n)) || null : null)}
            division={dv} regroupement={dv ? peutRegrouper(dv, { venduDe: venduDuNum }) : null}
            onDiviser={diviserAchatGeste} onRepartir={repartirAchatGeste} onRegrouper={regrouperAchatGeste}/>; })() : null}
        {/* ⚠️ LE BANDEAU DE L'EXTENSION VIT AUSSI ICI, PAS SEULEMENT SUR MA
            JOURNÉE. C'est sur CET écran que Julien compte les codes qui
            manquent — « il n'y a pas tous les codes de retrait ». Mesuré le
            6 septembre : `panel_colis_relais`, la ligne où l'extension dépose
            les codes lus dans les conversations, contenait **0 colis**, et
            aucun des colis Vinted à retirer n'avait de code. Lui dire pourquoi
            sur un autre écran que celui où il le constate, ça ne sert à rien.
            Le bandeau se cache tout seul dès que l'extension est à jour.
            (5 nov.) Il est rendu plus haut, en tête de l'écran. */}
        {/* ⚠️ MÊME ORDRE QUE L'ÉCRAN VENTES. Ici la période arrivait en 19e position,
            après les cartes — alors qu'elle est en 1re sur Ventes. Deux écrans
            jumeaux organisés différemment, c'est ce qui rend la navigation
            hésitante : ce qu'on manipule tous les jours passe en premier. */}
        {!modeRetraits && !tableauAchats && !achatsVidePur && <div className="vrm-achats-barre">
        <div className="vrm-seg vrm-seg-plein" role="group" aria-label={tr('achats.etapesAchats')}>
          {/* ⚠️ LES ONGLETS SONT LES ÉTAPES DU COLIS, pas des états de commande.
              C'est ça, un outil de réception : où en est chaque article entre
              « payée » et « dans le carton chez moi ». Le compte est affiché :
              un onglet vide se voit avant d'être ouvert. */}
          {(()=>{ const n={relais:0,route:0,recu:0};
            buysBase.forEach(o=>{ const p=phaseReception(o); if(n[p]!=null) n[p]++; });
            // ⚠️ « À retirer » DOIT afficher LE MÊME NOMBRE que la section juste
            // en dessous. `pickupUnion.total` est LA définition (union email +
            // statut Vinted, déjà partagée par Ma journée et cet onglet, §11) —
            // compter les achats « au relais » à la place donnait 2 en haut et
            // « 4 colis à retirer » en dessous, sur le même écran.
            // (revue du 23 oct.) E-mails de suivi pas lus ⇒ « — », jamais un total
            // partiel (les colis d'e-mail manqueraient) présenté comme complet.
            // (31 oct., soir) Sur « Achats », plus d'étape « À retirer » : c'est
            // l'écran voisin, « Colis à retirer » (pas deux fois la même chose).
            // (6 nov., onglets A, §7) LE MÊME NOMBRE UNE FOIS. Sur sa base : la carte disait « 28 En
            // route · 1806 Arrivés » et, juste dessous, les onglets « En route 28 · Arrivés 1,8 k » (deux
            // écritures du même nombre). Un onglet dont la carte du haut montre le chiffre se tait ;
            // `data-n` reste (le nombre de l'onglet, pour qui le lit).
            const surCarte = (dansPlateforme && !baseKO) ? idsCarteAchats() : null;
            const dejaDit = (id) => !!surCarte && surCarte.has(id === 'route' ? 'enroute' : id);
            // (17 nov.) Nouveau design : « Annulés · N » (les annulés n'apparaissent plus ailleurs), seulement s'il y en a. Ancien design : « Annulés · N » toujours là (chasse-bugs, `achatsAnnules.js`).
            const nAnnules = designV2 ? buysBase.filter((o) => achatStage(o, trackForBuy(o)).step === 0).length : 0;
            return (designV2 ? [...(modeListeAchats?[]:[['attente','À retirer',tracking===null?'—':pickupUnion.total]]),['route','En route',n.route],['recus','Arrivés',n.recu],['all','Tous',null],...(nAnnules > 0 || aFilter === 'annules' ? [['annules',tr('v2.achats.annules'),nAnnules]] : [])] : [...(modeListeAchats?[]:[['attente','À retirer',tracking===null?'—':pickupUnion.total]]),['route','En route',n.route],['recus','Arrivés',n.recu],['all','Tous',null],[FILTRE_ANNULES,tr('achats.filtreAnnules'),nombreAnnules(buysBase)]]).map(([id,label,cnt])=>(
            <button type="button" key={id} className="vrm-seg-btn" data-achats-onglet={id} data-n={cnt==null?undefined:String(cnt)} onClick={()=>setAFilter(id)} aria-pressed={aFilter===id} aria-label={cnt?`${label} ${cnt}`:undefined} style={{whiteSpace:'nowrap'}}>{label}{cnt&&!dejaDit(id)?<span className="vrm-seg-n" title={String(cnt)}> {cnt>=1000?`${(Math.floor(cnt/100)/10).toLocaleString('fr-FR')} k`:cnt}</span>:null}</button>
          )); })()}
        </div>
        {!rondsDansTete && (achatsAffiches.length>1 && !serieAchats.actif && serieAchats.total ? <Natif.BoutonIcone libelle={tr('achats.selectionner')} icone={<Icon name="check" size={20}/>} className="vrm-achats-selection" onClick={()=>serieAchats.ouvrir()} attrs={{'data-serie-ouvrir':serieAchats.nom}}/> : null)}
        {!rondsDansTete && (!baseKO && <Natif.BoutonIcone libelle={tr('achats.plusFournisseursDelai')} icone={<Icon name="more" size={20}/>} actif={achatsOutilsOuverts} className="vrm-achats-plus" onClick={()=>setAchatsOutilsOuverts(v=>!v)} attrs={{'data-achats-plus':achatsOutilsOuverts?'ouvert':'ferme','aria-expanded':achatsOutilsOuverts,'aria-controls':'vrm-achats-outils','aria-pressed':undefined}}/>)}
        </div>}
        {/* (23 nov., achats-ordi-casse) À l'ordinateur la barre des étapes laisse la place au tableau (il a ses filtres) : « … »
            (Fournisseurs · Délai · Lots) n'était plus nulle part (banc achats-sourcing à 1512). Il garde sa place, seul, à droite. */}
        {/* (4 déc., chantier A2) En vitrine : pas de second « ⋯ » entre le titre et le mois ; Fournisseurs, Délai, Lots restent sous « Tableau détaillé ». */}
        {!modeRetraits && tableauAchats && !achatsVidePur && !baseKO && !rondsDansTete && !vitrineAchats && <div className="vrm-achats-barre" data-achats-barre-ordi="" style={{display:'flex',justifyContent:'flex-end'}}><Natif.BoutonIcone libelle={tr('achats.plusFournisseursDelai')} icone={<Icon name="more" size={20}/>} actif={achatsOutilsOuverts} className="vrm-achats-plus" onClick={()=>setAchatsOutilsOuverts(v=>!v)} attrs={{'data-achats-plus':achatsOutilsOuverts?'ouvert':'ferme','aria-expanded':achatsOutilsOuverts,'aria-controls':'vrm-achats-outils','aria-pressed':undefined}}/></div>}
        {/* (31 oct., soir) Achats ne montre plus les colis à retirer : une ligne mène
            à Colis (colonne « À retirer » et son détail). Le nombre est celui de la
            règle (`pickupUnion.total`), seulement quand les e-mails de suivi sont lus. */}
        {/* (5 nov.) Le chemin vers Colis reste ; dans l'espace Vinted, la carte sombre dit déjà le nombre :
            le lien ne le répète pas (le même nombre une fois, §7). */}
        {/* (11 nov., lot DJ3) Plus de lien « → Colis » : la section « À retirer » est en tête de cet écran. */}
        {false && modeListeAchats && tracking!==null && pickupUnion.total>0 && (
          <div style={{margin:'0 0 12px'}}>
            <button type="button" className="vrm-lien-action" data-achats-vers-colis={pickupUnion.total} onClick={()=>onNav&&onNav('cat_achats')}
              style={{minHeight:44,background:'transparent',border:0,padding:0,color:C.text,fontSize:13,fontWeight:600,fontFamily:'inherit',cursor:'pointer'}}>
              {dansPlateforme ? tr('achats.voirColisRetirer') : tr('achats.colisRetirerColis', { total: String(pickupUnion.total) })}
            </button>
          </div>
        )}
        {/* ⚠️⚠️ UN ACHAT EN LITIGE NE SE CACHE PAS DERRIÈRE « TOUS » (revue du
            9 octobre). « Retour initié » range l'achat en « annulé » pour
            l'argent (aucune livraison à attendre) : il sortait donc de « En
            route », l'onglet par défaut n'affiche aucune liste, et le lien du
            bordereau de retour ne se voyait QUE sous « Tous », parmi des
            centaines d'achats. Une action de litige cachée est un colis oublié.
            Il a sa place en tête des onglets du quotidien — sans revenir dans
            le compte « En route » (il n'arrive pas, il repart). Sous « Tous »,
            sa carte porte déjà le lien : pas deux fois. */}
        {/* (21 oct., 5.204) À CONFIRMER AVANT LA DATE LIMITE — « Tout est OK »
            sur Vinted. Une ligne, le compte nommé une fois quand il est le même
            (§7), le lien vers SA conversation. « Pas su » se dit, jamais un
            « rien à confirmer ». */}
        {/* (31 oct., soir) « Tout est OK » avant la date limite : un geste sur le
            colis qu'on vient de retirer — sur « Colis à retirer », pas sur « Achats ». */}
        {!modeListeAchats && aConfirmer.etat==='passu' && !baseKO && <div data-a-confirmer="passu" style={{fontSize:13,color:C.muted,margin:'4px 0 10px'}}>{tr('achats.colisConfirmerPu')}</div>}
        {!modeListeAchats && aConfirmer.etat==='lu' && aConfirmer.liste.length>0 && (()=>{
          const l = aConfirmer.liste;
          const nomDe = (e)=>{ const a=(accounts||[]).find(x=>String(x.vinted_user_id)===String(e.uid)); return a?accNameOf(a):''; };
          const comptes = [...new Set(l.map(nomDe).filter(Boolean))];
          const unSeul = comptes.length===1;
          return (
            <div className="vrm-achats-bloc" data-a-confirmer={l.length} data-a-confirmer-limite={l[0].limite||''} style={{background:C.card,border:`1px solid ${C.border}`}}>
              <div className="vrm-achats-bloc-t" style={{color:C.text}}><span style={{color:C.warn}}>✓</span> {l.length} {motAConfirmer(l)} {tr('achats.confirmerAvant')} {texteLimite(l[0])}{unSeul?<span style={{fontWeight:400,color:C.muted}}>{trj('achats.compte4', { x: comptes[0] })}</span>:null} <Pourquoi label={tr('achats.commentConfirmer')}>{tr('achats.verifieArticlePuis')}</Pourquoi></div>
              {l.map(e=>(
                <div key={e.tx} data-confirmer-tx={e.tx} data-confirmer-sur={e.limiteMs!=null?'oui':'texte'} style={{display:'flex',alignItems:'center',gap:10,marginTop:9,flexWrap:'wrap'}}>
                  {e.photo && !imgMortes.has(e.photo) ? <PhotoVinted src={e.photo} alt="" loading="lazy" onError={()=>noterImgMorte(e.photo)} style={{width:38,height:38,borderRadius:12,objectFit:'cover',flexShrink:0,border:`1px solid ${C.border}`}}/> : null}
                  <div style={{flex:'1 1 160px',minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}} title={e.titre}>{e.titre||tr('achats.commande')}</div>
                    <div style={{fontSize:12,color:C.muted}}>{e.quoi==='retour'?tr('achats.retourRevient'):tr('ventes.achat')} {tr('achats.avant')} {texteLimite(e)}{!unSeul && nomDe(e)?tr('achats.compte2', { nomDe: String(nomDe(e)) }):''}</div>
                  </div>
                  {e.url ? <Bouton variante="secondaire" data-confirmer-lien={e.tx} href={e.url} target="_blank" rel="noreferrer" style={{flexShrink:0,minHeight:44}}>{tr('achats.ouvrirConversation')}</Bouton> : null}
                </div>
              ))}
            </div>
          );
        })()}
        {/* (15 nov., lot retours) Les achats « à renvoyer » (litige) n'ont plus leur bloc à part : ils sont des
            cartes « À renvoyer » juste dessous (src/retoursAchat.js, source « achat »), une seule liste. */}
        {/* (11 nov., lot retours-litiges) LES BORDEREAUX DE RETOUR reçus par e-mail : une carte par n° de
            transaction, « Imprimer le bordereau » tamponné « RETOUR · N°… », limite, suivi, remboursement. */}
        {/* Sur « Tous » (la liste des achats montrée), un achat « à renvoyer » SANS bordereau a déjà sa carte et son lien
            dans la liste : il n'est pas redit ici (§7, un geste une fois) — ses bordereaux et avis, eux, le sont. */}
        {!modeRetraits && <RetoursAchatBloc r={retoursAchatVus} sansAchatsSeuls={aFilter==='all' && !modeListeAchats}
          onImprimer={imprimerRetourAchat} onPreparer={preparerRetourPdf} onDepose={basculerRetourDepose} Photo={PhotoVinted}/>}
        {/* (15 nov., refonte-journee) Les retours sans nouvelles (date limite passée de plus de 7 jours, aucun fait) : « À vérifier ». */}
        {!modeRetraits && <RetoursAVerifier perimes={retoursClasses.perimes} onRegle={marquerRetourRegle} Photo={PhotoVinted}/>}
        {/* ⚠️ SUR « À RETIRER », CES TROIS COMMANDES N'AGISSENT SUR RIEN.
            Cet onglet n'affiche AUCUNE liste de commandes (`aFilter==='attente'`
            renvoie faux dans le filtre plus bas) : il montre les colis groupés
            par point relais. La période, la recherche et les quatre chiffres
            comptables portent donc sur du contenu qui n'est pas là — et ils
            repoussaient les colis, leur code et leur QR de plus d'un écran vers
            le bas, alors que c'est exactement ce qu'on vient chercher quand on
            part au relais. Ils reviennent tels quels sur En route / Reçus /
            Tous, où ils filtrent vraiment quelque chose. */}
        {/* (6 nov., v36-visuel-2) La recherche et la période sur UNE ligne (la période sans valeur =
            son icône seule, le libellé reste lu au lecteur d'écran) : la liste remonte d'un cran. */}
        {/* (22 nov., bugs-totale) À l'ordinateur la barre ne portait plus que la calculette, en icône seule (« € ») sur une bande grise
            qui dépassait de sa colonne : la calculette va à côté de « Relier achats et ventes », avec son nom. */}
        {buysBase.length>0 && aFilter!=='attente' && !tableauAchats && <div className="vrm-achats-filtres">
        {buysBase.length>0 && aFilter!=='attente' && !tableauAchats && (
          <label className="vrm-msg-search vrm-achats-search" style={{color:C.muted}}><Icon name="search" size={16}/><InputDiffere lourd type="search" aria-label={tr('achats.rechercherAchat')} value={ordSearch} onValeur={setOrdSearch} placeholder={tr('achats.titreVendeur')}
            style={{color:C.text,background:'transparent',border:0,boxShadow:'none'}}/><MicDictee nu titre={tr('achats.chercherVoixNumero')} onDirect={setOrdSearch} onText={(t)=>setOrdSearch(requeteDeLaVoix(t).requete)}/></label>
        )}
        {/* (23 nov., revue UX #9) Au téléphone, UN bouton nommé « Filtres » (la période des achats) ; la calculette passe dans « ⋯ ». */}
        {ordiAchats ? null : <span className="vrm-achats-filtre-btn" data-achats-filtres-btn={periode && (periode.from || periode.to) ? '1' : '0'}><PeriodePicker value={periode} onChange={setPeriode} titre={tr('achats.periodeAchats')} datation="Date d’achat" vide={tr('ru.achats.filtres')}/></span>}</div>}
        {/* ── LES CHIFFRES DE L'ACHAT (l'écran n'en avait AUCUN) ─────────────────
            « C'est mon métier, fais ça comme un pro. » L'écran Ventes porte
            quatre chiffres depuis toujours ; Achats, zéro — alors que l'achat,
            c'est la moitié de la marge. Mesuré sur ses 534 achats réels :
              reçus 326 · 8 064 €   ·   en route 62 · 1 672 €
              au relais 13 · 346 €  ·   ⚠️ annulés/remboursés 146 · 3 980 € = 27,3 %
            Plus d'un achat sur quatre n'aboutit pas, et rien ne le lui disait.
            ⚠️ Les chiffres suivent LA PÉRIODE choisie (`matchOrd`), comme sur
            Ventes — sinon deux écrans jumeaux ne compteraient pas pareil (§11).
            ⚠️ On ne remet PAS « à retirer » ici : ce compte-là a sa définition
            (`pickupUnion.total`, union email + statut Vinted) et il est déjà
            affiché deux fois plus haut. Deux nombres proches pour deux notions
            différentes sur le même écran, c'est exactement ce qu'on s'interdit. */}
        {/* (5 nov., revue 2.15) Une seule carte de chiffres : la grille ne s'affiche plus sous la carte
            sombre (espace Vinted), qui dit déjà Dépensé, En route, À retirer, Arrivés. */}
        {!dansPlateforme && buysBase.length>0 && aFilter!=='attente' && (()=>{
          const dans = buysBase.filter(o=>matchOrd(o));
          const M = (o)=>montantCommandeLu(o);
          const annule = achatAnnule;
          const enRoute = (o)=>!annule(o) && phaseReception(o)==='route';
          const somme = (l)=>sommeConnue(l, M);   // (11 nov.) prix illisible ≠ 0 € (src/sommeConnue.js)
          const vrais = dans.filter(o=>!annule(o));
          const ann = dans.filter(annule);
          const rte = dans.filter(enRoute);
          const tauxAnn = dans.length ? Math.round(100*ann.length/dans.length) : 0;
          const med = medianeSue(vrais.filter((o) => M(o) > 0), M);   // « — » sans prix lu ; vraie médiane (paire : moyenne des deux)
          return (
            // (16 oct.) Une seule surface, quatre cellules — plus quatre cartes de
            // même poids. La couleur ne reste que sur le taux d'annulation quand
            // il est anormal (≥ 20 %) : c'est le seul chiffre à rattraper (§7).
            <div className="vrm-achats-kpis" style={{background:C.card,border:`1px solid ${C.border}`}}>
              {[
                ['Dépensé', texteSomme(sommeConnue(vrais, (o)=>coutAchatNet(o, M)), fmtE0), `${vrais.length} article${vrais.length>1?'s':''}`, null],
                ['Prix médian', fmtE0(med), 'par article', null],
                ['En route', texteSomme(somme(rte), fmtE0), `${rte.length} article${rte.length>1?'s':''}`, null],
                ['Annulés', texteSomme(somme(ann), fmtE0), `${ann.length} sur ${dans.length} · ${tauxAnn}\u00a0%`, tauxAnn>=20?C.warn:null],
              ].map(([k,v,sub,col])=>(
                <div key={k} className="vrm-achats-kpi" style={{borderColor:C.border}}>
                  <div className="vrm-achats-kpi-k" style={{color:C.muted}}>{k}</div>
                  <div className="vrm-achats-kpi-v" data-montant="" style={{color:col||C.text}}>{v}</div>
                  <div className="vrm-achats-kpi-s" style={{color:col||C.muted}}>{sub}</div>
                </div>
              ))}
            </div>
          );
        })()}
        {/* Compte des colis à retirer PAR TRANSPORTEUR, pour que Chronopost,
            Mondial Relay et Vinted Go aient chacun leur ligne sur l'onglet
            Achats — même quand ils n'ont rien (demande de Julien). */}
        {/* ⚠️ CE BANDEAU N'A DE SENS QUE LÀ OÙ LES CODES MANQUENT. Il s'affichait
            sur les quatre onglets — donc au-dessus de la liste des achats en
            route, où il ne dit rien d'utile. C'est une information de
            configuration (une boîte mail qui ne transfère pas), pas une alerte
            de tous les jours. */}
        {/* À RETIRER — liste simple façon appli de colis : groupée par point relais,
            avec LE CODE de retrait en gros (c'est ça qu'on donne au comptoir) et un
            « Y aller ». Source = emails transporteur (qui portent le code), et non
            plus le statut Vinted (qui n'a pas les codes). La carte est en option. */}
        {/* (23 oct.) LA FRAÎCHEUR DES ACHATS, UNE FOIS. Les achats d'un compte ne
            sont relus que quand Chrome est connecté dessus : mesuré le 23 oct.,
            jujuf38 relu il y a 9 j, julatace35260 il y a 6 j. Un colis arrivé
            depuis sur ces comptes n'est pas encore ici, et un « déposé en point
            relais » lu à l'époque a pu changer. On le dit, avec le geste. */}
        {/* (revue du 23 oct.) LES E-MAILS DE SUIVI N'ONT PAS PU ÊTRE LUS : on le
            dit UNE fois, avec le geste. Les colis vus par Vinted restent
            affichés ; ceux arrivés par e-mail (codes, lieux, dates limites) ne
            sont pas là — et le compte « À retirer » dit « — ». */}
        {aFilter==='attente' && trackingKO && (
          <div data-suivis-ko={tracking===null?'jamais':'ancienne'} style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',fontSize:12,color:C.text,border:`1px solid ${C.warn}`,background:`${C.warn}0e`,borderRadius:12,padding:'8px 12px',marginBottom:10,lineHeight:1.45}}>
            <span style={{flex:'1 1 220px'}}>{tracking===null
              ? <>{tr('achats.eMailsSuivi')}</>
              : <>{tr('achats.derniereLectureE')}</>}</span>
            <Bouton variante="secondaire" icone="sync" data-suivis-reessayer="" onClick={()=>{ lireSuivis({ force:true }); try { window.dispatchEvent(new Event('vrm:suivis-relire')); } catch (_) {} }} style={{flexShrink:0,minHeight:44}}>{tr('ranger.reessayer')}</Bouton>
          </div>
        )}
        {/* (24 oct.) Ce que le statut chez les transporteurs ne peut pas dire ici,
            UNE fois en tête de liste (§7) : la lecture ratée, Mondial Relay sans
            l'extension à jour, un transporteur que VRM ne lit pas. */}
        {aFilter==='attente' && (()=>{
          const deAchat = (o) => { const su = suivisAchat(o, indexSuivisAchats)[0]; const e = entreeSuiviAchat(o); return su ? { suivi: su, carrier: (e && e.transporteur) || transporteurDeForme(su) || '' } : null; };
          const colis = [...pickupUnion.emailList.map(t => ({ suivi: suiviDeLigne(t), carrier: t.carrier })),
            ...pickupUnion.extra.map(deAchat).filter(Boolean),
            ...pickupUnion.aVerifier.map(x => x.kind === 'email' ? { suivi: suiviDeLigne(x.t), carrier: x.t.carrier } : deAchat(x.o)).filter(Boolean)].filter(x => x.suivi);
          return <TeteTransporteurs transp={transp} colis={colis} relire={lireTransp}/>;
        })()}
        {aFilter==='route' && (()=>{
          const colis = achatsAffiches.filter(({st}) => st && st.step>=1 && st.step<4 && !st.retour).map(({o,tk}) => { const su = (tk && tk.suivi) || suivisAchat(o, indexSuivisAchats)[0]; const e = entreeSuiviAchat(o); return su ? { suivi: su, carrier: (tk && tk.carrier) || (e && e.transporteur) || transporteurDeForme(su) || '' } : null; }).filter(Boolean);
          return <TeteTransporteurs transp={transp} colis={colis} relire={lireTransp}/>;
        })()}
        {/* (10 nov.) « Votre colis a changé de plan » : POINT RELAIS CHANGÉ, en ambre, avec le
            nouveau point LU dans l'e-mail et son itinéraire (src/AlerteRelaisChange.jsx). */}
        {/* (11 nov., lot DJ3) Sur Achats, l'alerte est rendue une fois, dans la section « À retirer » (ses outils). */}
        {/* (9 nov., lot AG) « Achats relus il y a N j sur compte_a — ouvre Vinted sur ce compte » n'est plus dit ici :
            des achats pas relus depuis plus de FRAICHEUR_ACHATS_J jours sont NOMMÉS, avec le geste, par la ligne de
            fraîcheur unique du haut de l'app (src/fraicheur.js, le même seuil) — une voix, pas deux (§7). */}
        {/* (1er nov.) Dans Colis, la colonne « À retirer » (`ColonneRetirer`) porte les
            points relais et leur carte : le détail ne la redessine pas (une carte, §7). */}
        {/* (11 nov., Julien : « enlève la carte pour les points relais, ça sert à rien ») Plus de carte ici. */}
        {/* (31 oct., soir) « Colis à retirer » sans rien à aller chercher le DIT —
            seulement quand tout est lu (e-mails de suivi, achats) : pas su ≠ rien. */}
        {modeRetraits && !retraitsOutils && !baseKO && tracking!==null && !trackingKO && Array.isArray(buys.items) && !buys.error && pickupUnion.total===0
          && !(pickupUnion.aVerifier||[]).length && !(pickupUnion.aConfirmer||[]).length && !(aConfirmer.etat==='lu' && aConfirmer.liste.length) && (
          <div data-retraits-vide="" className="vrm-vide-dessin" style={{fontSize:13,color:C.muted,padding:'18px 0',lineHeight:1.5}}><Illustration nom="boite" taille={110}/><p>{tr('achats.aucunColisAller')}</p></div>
        )}
        {(()=>{
          // (2 nov.) Sous Colis → « À retirer », chaque colis et son code sont dans la
          // liste par point relais (au-dessus) : ici, les outils seulement.
          if (retraitsOutils) return null;
          const avail = pickupUnion.emailList;   // colis avec CODE/lieu (email transporteur)
          const extra = pickupUnion.extra;       // colis « déposé » (statut Vinted) sans code encore
          // (la règle « un code de retrait est numérique » vit au niveau module :
          //  `codeRetrait`. Trois copies traînaient, c'est le doublon que §11 interdit.)
          if (!avail.length && !extra.length) return null;
          // ⚠️ UNE ÉTAPE = UN ÉCRAN. Les destinations sont le contenu de l'étape
          // « À retirer » : les afficher aussi au-dessus de « En route » ou de
          // « Reçus », c'était le même bloc répété sur trois onglets. La pastille
          // du haut porte le compte (« À retirer 4 ») : rien n'est caché, on sait
          // qu'il y a des colis à aller chercher même en regardant autre chose.
          if (aFilter !== 'attente') return null;
          // Photo de la paire par titre : les achats moissonnés portent la vraie
          // photo Vinted → on la montre à côté du code de retrait (savoir quelle
          // paire on va chercher / si on l'a déjà retirée).
          const photoColis=t=>{const achat=achatDuColis(t,buysBase,indexSuivisAchats);if(!achat)return t.photo||null;return orderPhoto(achat)||indexSuivisAchats[String(achat.transaction_id)]?.photo||null;};
          // ⚠️ MÊME RÈGLE QUE LE QR : une photo morte ne laisse pas un carré cassé.
          // Les photos viennent du CDN Vinted et leurs liens expirent ; l'icône
          // « image brisée » du navigateur au milieu d'une carte de colis, c'est
          // ce qui fait « pas fini » (vu en capture sur « Salomon sneakers »).
          const thumb = (src) => src && !imgMortes.has(src)
            ? <PhotoVinted src={src} alt="" loading="lazy" onError={()=>noterImgMorte(src)}
                className="vrm-pickup-thumb" style={{width:48,height:48,borderRadius:12,objectFit:'cover',flexShrink:0}}/>
            : <span className="vrm-pickup-thumb" style={{flexShrink:0,color:C.muted,background:C.card2||C.bg,width:48,height:48,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="bag" size={20}/></span>;
          // (17 oct.) UNE CARTE « COLIS VU PAR VINTED », UNE FORME : rendue dans le bloc
          // du lieu quand un email nomme le même endroit (un endroit = un bloc,
          // plus « Consigne Vinted Go » ici et « Kusmi Tea » là pour la même consigne),
          // sinon dans son propre bloc plus bas.
          const carteColisVinted = (o, i, melange, memeCompte) => {
                    // Ce que la CONVERSATION Vinted dit de ce colis : l'adresse du
                    // relais et le code de retrait. Pour Vinted Go c'est la seule
                    // source — aucun email ne les porte (voir `colisRelais`).
                    const rel = relaisDe(o); const cd = rel ? codeRetrait(rel.code) : '';
                    // (11 nov., gestes-glisser) Glisser vers la gauche : « Retiré » (principale, la pilule « Annuler »
                    // 5 s de `gesteVrm`) et le lien du code — les MÊMES gestes que les boutons de la carte.
                    const hrefCode = (rel && (rel.qr || rel.url)) || lienConv(o);
                    return (
                    <LigneGlissable key={'x'+i} cle={String(o.transaction_id||'')} libelle={o.title||'colis'} actions={[
                      { cle: 'retire', libelle: tr('achats.retire'), icone: <Icon name="check" size={18}/>, faire: ()=>markPickupDone(o), data: { 'data-lg-retire': String(o.transaction_id||'') } },
                      hrefCode ? { cle: 'code', libelle: tr('achats.code'), icone: <Icon name="qr" size={18}/>, href: hrefCode, data: { 'data-lg-code': String(o.transaction_id||'') } } : null,
                    ]}>{(gp, tiroirG) => (
                    <div className="vrm-pickup-card" {...gp} style={{display:'flex',gap:11,alignItems:'center',flexWrap:'wrap',background:C.card,border:`1px solid ${cd?INV_STATUS.online.color+'55':C.border}`,borderRadius:12,padding:'10px 12px'}}>
                      {thumb(orderPhoto(o)||(rel&&rel.photo))}
                      <div style={{flex:'1 1 150px',minWidth:0}}>
                        <div style={{fontSize:13,fontWeight:400,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{o.title||'Colis'}</div>
                        {/* (29 oct.) L'arrivée et la LIMITE lues chez le transporteur (son
                            n° de suivi, une identité) : la même ligne qu'un colis d'e-mail. */}
                        {(()=>{ const ev = etatColisVinted(o, Date.now(), transpMap); const jl = ev.limite ? joursAvant(ev.limite) : null;
                          return <>
                            <LigneArrivee arr={ev.arr}/>
                            {jl!=null && <div data-colis-limite={String(ev.limite).slice(0,10)} data-colis-limite-transp="" style={{fontSize:11,fontWeight:jl<=1?700:600,color:jl<=1?C.warn:C.text,marginTop:1,lineHeight:1.3}}>{texteLimiteRetrait(jl, ev.limite, ev.limiteAt)}</div>}
                            {jl==null && ev.limiteVers && <div data-colis-limite="vers" data-colis-limite-vers={String(ev.limiteVers)} style={{fontSize:11,color:C.text,marginTop:1}}>{tr('achats.retirerVers')} {new Date(String(ev.limiteVers).slice(0,10)+'T00:00:00').toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})} {tr('achats.estimeTransporteurDonne')}</div>}
                          </>; })()}
                        {/* (23 oct.) La dernière nouvelle de Vinted pour CETTE transaction. */}
                        <LigneNouvelleVinted nv={nouvelleDe(o)} transp={transpMap} suivi={suivisAchat(o, indexSuivisAchats)[0] || ''}/>
                        {/* (24 oct.) Ce que dit le transporteur, par le n° de suivi de CET achat. */}
                        {(()=>{ const e=entreeSuiviAchat(o); const su=suivisAchat(o, indexSuivisAchats)[0]; return su ? <LigneTransporteur transp={transpMap} suivi={su} carrier={(e&&e.transporteur)||transporteurDeForme(su)||''} court limiteCarte={(()=>{ const ev2 = etatColisVinted(o, Date.now(), transpMap); return (ev2 && (ev2.limite || ev2.limiteVers)) || ''; })()}/> : null; })()}
                        {/* (23 oct.) « DÉPOSÉ EN POINT RELAIS » EST CE QUE VINTED DISAIT
                            À LA DERNIÈRE LECTURE de ce compte, pas forcément aujourd'hui :
                            au-delà d'un jour, on dit depuis quand (le compte n'est relu
                            que quand Chrome est connecté dessus). */}
                        {/* (revue du 23 oct.) Seulement si la ligne de fraîcheur du haut
                            ne nomme pas déjà ce compte (≥ FRAICHEUR_ACHATS_J jours). */}
                        {(()=>{ const e = etatColisVinted(o); const cap = e.capMs; if (!cap) return null; const j = Math.floor((Date.now()-cap)/86400000); if (j < 1 || j >= FRAICHEUR_ACHATS_J) return null;
                          return <div data-capture-age={j} style={{fontSize:11,color:C.muted,marginTop:1}}>{trj('achats.etatLuVinted2', { j: j })}</div>; })()}
                        {/* ⚠️ « Il manque des infos utiles » (Julien). Le prix et
                            la date SONT portés par la commande Vinted (§5 retrait :
                            transaction_id, date, titre, prix, statut) — la MÊME
                            source et le MÊME format que le bloc « repartis chez
                            leurs vendeurs » plus bas (§11 : montantCommande + o.date).
                            Chacun ne s'affiche que s'il est connu — jamais un 0
                            inventé (§5/§7). */}
                        <details className="vrm-pickup-details"><summary>{tr('achats.detailsAchat')}</summary>{(()=>{ const m=montantCommande(o); const dt=o.date?new Date(o.date):null;
                          const jour = dt && !isNaN(dt.getTime()) ? dt.toLocaleDateString('fr-FR') : '';
                          const bits=[]; if(m>0) bits.push(m.toFixed(2).replace('.',',')+'\u00a0€'); if(jour) bits.push('commandé le '+jour);
                          return bits.length ? <div style={{fontSize:11,color:C.muted,marginTop:1}}>{bits.join(' · ')}</div> : null;
                        })()}</details>
                        {/* L'adresse est déjà en tête du bloc : ici on ne met que
                            ce qui est propre à CE colis. */}
                        {/* ⚠️ Seulement quand le groupe est MIXTE : là, la ligne
                            distingue vraiment ce colis de ses voisins. Si AUCUN
                            n'a de code, l'en-tête du bloc l'a déjà dit. */}
                        {!cd && melange && !(rel && rel.lieu) && <div style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.codeRetraitEncore')}</div>}
                        {/* ⚠️ LE COMPTE, PARCE QU'IL EN A NEUF. Mesuré le
                            7 septembre : ses cinq colis à retirer sont TOUS sur
                            `julatace3535`, dont la dernière capture datait de
                            4 jours — et leurs cinq conversations n'avaient
                            JAMAIS été captées. `capterRetraits` (extension,
                            depuis le 27 août) va pourtant les chercher TOUT
                            SEUL — mais seulement pour le compte connecté dans
                            l'onglet : encore faut-il savoir lequel. C'est tout
                            ce qui manquait. */}
                        {o && o._acc && !memeCompte && (
                          <div style={{fontSize:11,color:C.muted,marginTop:2}}>
                            {tr('ventes.compte2')} <b style={{color:C.text,fontWeight:600}}>{accName(o._acc)}</b>
                          </div>
                        )}
                        {!cd && !(rel && rel.qr) && rel && rel.lieu && <div data-colis-sans-code-conv="" style={{fontSize:11,color:C.muted,marginTop:2,lineHeight:1.35}}>{tr('achats.codeEMail')} <Pourquoi label={tr('achats.code2')}>{tr('achats.conversationVintedDonne')}</Pourquoi></div>}
                        {/* ⚠️ LE QR VIT DANS LA CONVERSATION, on n'en fabrique pas
                            (§17). Si le message porte le lien direct du code, on
                            l'ouvre ; sinon on ouvre le fil, où il est affiché. */}
                        {/* ⚠️ UNE LIGNE QUI DIT « en attente de leur code » SANS
                            RIEN À TOUCHER NE SERT À RIEN. Le lien de la
                            conversation existe toujours (`conversation_id` de la
                            commande) : même sans l'extension, il est à un tap du
                            code et du QR, à l'endroit exact où Vinted les met. */}
                        {(()=>{
                          const href = (rel && (rel.qr || rel.url)) || lienConv(o);
                          if (!href) return null;
                          // ⚠️ POUR UN NOVICE, LE GESTE DOIT DIRE CE QU'IL RAPPORTE
                          //    (Julien, 25 sept. : « quel code de retrait par
                          //    colis »). « Ouvrir la conversation » ne dit pas qu'on
                          //    y trouve LE CODE. Quand le code n'est pas encore
                          //    affiché ici, le bouton dit « Voir mon code de retrait »
                          //    et ressemble à un bouton (bordé, accent) : c'est LA
                          //    chose à toucher. Quand le code est déjà en gros à
                          //    côté (`cd`), le lien reste discret (rien de neuf à
                          //    aller chercher).
                          const qr = !!(rel && rel.qr);
                          const primaire = !cd;   // pas de code visible → c'est l'action principale
                          // (17 oct.) La conversation a été LUE (le lieu en vient) et ne
                          // porte aucun code : promettre « Voir mon code de retrait »
                          // enverrait chercher un code qui n'y est pas (mesuré : 3 colis
                          // Mondial Relay, lieu lu, code vide). Le bouton dit ce qu'il ouvre.
                          const luSansCode = !cd && !qr && !!(rel && rel.lieu);
                          const quoi = qr ? 'Voir le QR de retrait ↗'
                            : (cd || luSansCode) ? 'Ouvrir la conversation ↗'
                            : 'Voir mon code de retrait ↗';
                          return primaire ? (
                            <Bouton variante="secondaire" className="vrm-pickup-cta" href={href} target="_blank" rel="noreferrer" style={{marginTop:8}}>{quoi}</Bouton>
                          ) : (
                            <Bouton variante="discret" className="vrm-pickup-lien" href={href} target="_blank" rel="noreferrer">{quoi}</Bouton>
                          );
                        })()}
                      </div>
                      {cd&&(
                        <CodeRetraitCopiable label={tr('achats.codeRetrait')} code={cd}/>
                      )}
                      {(()=>{ const e=entreeSuiviAchat(o); const su=suivisAchat(o, indexSuivisAchats)[0]; return su ? <BoutonSuivreColis transporteur={(e&&e.transporteur)||transporteurDeForme(su)||''} suivi={su} codePostal={codePostalLu({lieu: rel && rel.lieu})} enLigne court/> : null; })()}
                      <button className="vrm-pickup-collect" type="button" onClick={()=>markPickupDone(o)} title={tr('achats.aiRetireColis')} aria-label={tr('achats.aiRetireColis2')} data-pickup-sans-code={cd?undefined:''} style={{flexShrink:0,marginLeft:cd?undefined:'auto',whiteSpace:'nowrap'}}><span aria-hidden="true">✓</span><span className="vrm-pickup-collect-label"> {tr('achats.aiRetire')}</span></button>
                      {tiroirG}
                    </div>
                    )}</LigneGlissable>
                    );
          };
          // ⚠️ ON NE DEVINE PLUS LE LIEU (Julien, 23 sept. : « ne prends plus en
          // compte la localisation, seulement les informations du mail »).
          // Avant, un email sans adresse de relais héritait du relais le plus
          // FRÉQUENT du transporteur (ex. Mondial Relay → « Maison de la Presse »).
          // C'était un rapprochement par ressemblance (§5) : ça l'envoyait à un
          // point qui n'était PAS celui du colis — Maison de la Presse a arrêté
          // Vinted, une consigne Pick-up n'a rien à voir avec son relais habituel.
          // Quand l'email ne nomme pas le lieu, on l'ÉCRIT (« lieu non indiqué »)
          // et on s'appuie sur le CODE / le QR, qui, eux, sont dans le mail —
          // jamais sur un lieu inventé. Mieux vaut un blanc qu'un faux.
          // ⚠️ COMPLÉTER L'ADRESSE DEPUIS LA LISTE OFFICIELLE DE VINTED.
          // L'email donne souvent le NOM du relais sans son adresse ni ses
          // horaires (mesuré : 13 lieux renseignés sur 94 suivis). Or la liste
          // des points captée par l'extension porte, elle, `drop_off_point_address`
          // et l'ouverture du jour. On rapproche **par NOM EXACT normalisé**
          // seulement — jamais par ressemblance (§24) : envoyer Julien au mauvais
          // comptoir serait pire que de ne rien afficher. Ce n'est donc PAS une
          // déduction : c'est la même enseigne, dans la liste de Vinted.
          // (23 oct.) Sans espaces ni ponctuation : l'e-mail écrit « TABA'VAP », la
          // conversation « TABAVAP » — le même nom, à la ponctuation près (mesuré).
          const normNom = (s)=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'').trim();
          const pointsConnus = {};
          ((dropOffs&&dropOffs.carriers)||[]).forEach(c=>c.points.forEach(p=>{ const k=normNom(p.nom); if(k&&!pointsConnus[k]) pointsConnus[k]=p; }));
          const groups = {};
          avail.forEach(t=>{ const cl=cleanLieu(t.lieu); const lieuInconnu=!cl.nom; const nom = nomPointRetrait(cl) || (t.consigne ? `Consigne Pick-up ${carrierName(t.carrier)}` : `${carrierName(t.carrier)} — lieu non indiqué dans l'e-mail`); const pc = lieuInconnu ? null : (pointsConnus[normNom(cl.nom)]||null); (groups[nom]=groups[nom]||{colis:[],carrier:t.carrier,adresse:cl.adresse||(pc&&pc.adresse)||'',horaires:(pc&&pc.ouverture)||'',geoPt:pc||null,lieuInconnu}).colis.push(t); if(!groups[nom].carrier) groups[nom].carrier=t.carrier; });
          // (17 oct.) UN ENDROIT = UN BLOC, QUELLE QUE SOIT LA SOURCE. Plainte de Julien :
          // « des colis à Vinted Go et d'autres à Kusmi Tea (aussi Vinted Go) ». Mesuré :
          // l'email nommait le lieu « *Consigne Vinted Go*, * Kusmi Tea *… » (rangé sous
          // « Consigne Vinted Go », avec la consigne de Vannes Speed Queen dans le même
          // bloc) et la conversation « Kusmi Tea, 13 Rue Saint-Vincent… » (un second
          // bloc). `cleanLieu` rend maintenant le même NOM pour les deux, et un colis
          // vu par Vinted dont le lieu porte le nom d'un bloc email rejoint ce bloc.
          // Identité : le nom EXACT normalisé du lieu, jamais une ressemblance.
          const nomsEmail = new Set(Object.keys(groups).filter(n => !groups[n].lieuInconnu).map(normNom));
          const extraFusion = {}; const extraSeul = [];
          extra.forEach(o => { const rel = relaisDe(o); const k = normNom(nomPointRetrait(cleanLieu(rel && rel.lieu))); if (k && nomsEmail.has(k)) (extraFusion[k] = extraFusion[k] || []).push(o); else extraSeul.push(o); });
          return (
            <div className="vrm-pickup-board">
              <div className="vrm-pickup-head">
                <div style={{flex:1,minWidth:0}}>
                  {/* ⚠️ UN TOTAL QUI NE DIT PAS LE HORS-DÉLAI EST TROMPEUR : sur
                      les 4 colis affichés, 3 avaient leur date limite passée.
                      Ce n'est pas la même liste de travail — soit tu l'as déjà
                      récupéré sans cocher, soit il est reparti chez l'expéditeur
                      et il faut le réclamer. On le dit sur la même ligne. */}
                  {/* ⚠️ ET CE QUI N'EST PAS ENCORE RETIRABLE. « 13 colis à retirer »
                      au-dessus de 13 lignes qui disent toutes « code pas encore
                      reçu », c'est un total qui envoie au comptoir pour rien.
                      Le nombre NE BOUGE PAS (un colis caché est un colis perdu) :
                      c'est la phrase qui dit ce qu'on peut en faire — exactement
                      ce que §5.83 a fait pour la tuile de Ma journée. */}
                  {(()=>{ const hd = pickupUnion.aVerifier.length, sc = pickupUnion.sansCode;   // §11 : calculés UNE fois, dans pickupUnion
                    /* Revue du 16 octobre : « 2 colis à retirer » sous l'onglet « À
                       retirer 2 » redisait le même nombre. Sans rien d'autre à
                       ajouter (à vérifier, sans code), le titre ne se dessine plus —
                       il reste lu par un lecteur d'écran (§7, une fois).
                       (23 oct.) Les colis « à vérifier » ne sont PAS dans ce
                       nombre : ils ont leur bloc plus bas. */
                    // (31 oct., soir) Sur « Colis à retirer », plus d'onglet « À retirer N »
                    // au-dessus : ce titre porte le nombre, visible. E-mails de suivi pas lus ⇒
                    // un total PARTIEL, dit « au moins » (§5), et `data-pickup-total` vaut « — ».
                    const partiel = tracking===null;
                    // Dans Colis, la colonne « À retirer » porte déjà le nombre : le titre
                    // reste pour un lecteur d'écran quand il n'a rien d'autre à dire (§7).
                    return (<div className={'vrm-pickup-title'+(hd===0&&sc===0&&!partiel?' vrm-sr':'')} style={{color:C.text}} data-pickup-total={partiel?'—':pickupUnion.total} data-pickup-au-moins={partiel?String(pickupUnion.total):undefined} data-pickup-a-verifier={hd}>
                      {partiel?tr('achats.moins'):''}{pickupUnion.total} {tr('achats.colisRetirer')}
                      {hd>0 && <span style={{color:C.warn,fontWeight:700}}>{trj('achats.verifierPlusBas2', { hd: hd })}</span>}
                      {sc>0 && <span style={{color:C.muted,fontWeight:600}}>{trj('achats.attenteLeurCode2', { sc: sc })}</span>}
                    </div>); })()}
                  {/* (23 oct.) UN COMPTE INCONNU NE FAIT JAMAIS DISPARAÎTRE UN COLIS :
                      il est dit, UNE fois. Mesuré : le Mondial Relay du 21 octobre est
                      arrivé le 21 sur une adresse reliée à un compte le 22. */}
                  {/* ⚠️ Le GESTE (relier l'adresse) n'est proposé que si l'adresse de
                      réception est connue ET toujours reliée à aucun compte : une
                      ligne rangée avant le 23 oct. ne la porte pas (on ne sait pas
                      laquelle c'était — elle a pu être reliée depuis). */}
                  {(()=>{ const sans = avail.filter(t => !compteDuColisEmail(t) && t.source !== 'sms'); const n = sans.length;   /* (6 nov.) un SMS n'a pas d'adresse de réception : il le dit sur sa carte */
                    const adresseLibre = sans.some(t => Array.isArray(t.recuSur) && t.recuSur.length);
                    return n ? <div data-pickup-sans-compte={n} style={{fontSize:12,color:C.muted,marginTop:3,lineHeight:1.4}}>{n>1?tr('achats.colisCompteNon', { x: String(n) }):tr('achats.1ColisCompte')}{adresseLibre?tr('achats.relieDansParametres'):''} <Pourquoi label={tr('achats.pourquoi')}>{tr('achats.eMailArrive')}</Pourquoi></div> : null; })()}
                  {/* ⚠️ « À chaque fois on doit voir le nombre de paires que l'on
                      reçoit » (Julien). On compte les colis dont on SAIT nommer
                      la paire — jamais un total gonflé : quand il en manque, ça
                      se voit, c'est justement l'information utile. */}

                  {/* ⚠️ POUR QUELQU'UN QUI NE CONNAÎT PAS VINTED (Julien, 25 sept. :
                      « une personne qui ne connaît pas du tout Vinted pourrait
                      savoir ce qu'elle doit faire »). Le geste, en 3 temps, écrit
                      une seule fois en haut — pas répété sur chaque fiche (§7).
                      Chaque fiche répond ensuite à OÙ · QUEL CODE · QUEL JOUR. */}
                  <details className="vrm-pickup-help"><summary>{tr('achats.commentRetirerColis')}</summary><div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:10}}>
                    {[['1','Va au point relais indiqué'],['2','Donne le code ou montre le QR'],['3','Coche ✓ « récupéré »']].map(([n,txt])=>(
                      <span key={n} style={{display:'inline-flex',alignItems:'center',gap:6,background:C.card,border:`1px solid ${C.border}`,borderRadius:999,padding:'4px 10px 4px 4px',fontSize:12,color:C.text,fontWeight:600}}>
                        <span style={{flexShrink:0,width:18,height:18,borderRadius:999,background:C.accent,color:'var(--vrm-on-accent)',fontSize:11,fontWeight:700,display:'inline-flex',alignItems:'center',justifyContent:'center'}}>{n}</span>
                        {txt}
                      </span>
                    ))}
                  </div></details>
                </div>
              </div>
              {/* ⚠️ UN ENDROIT DÉDIÉ PAR TRANSPORTEUR (demande de Julien). Chaque
                  transporteur a sa façon de remettre le colis (§28) : Chronopost
                  au QR, Mondial Relay au code. Les mélanger obligeait à relire le
                  logo de chaque ligne pour savoir quoi présenter. */}
              {(()=>{
                // ⚠️ L'ENDROIT D'ABORD (Julien : « sépare les différents endroits
                // pour bien savoir où je vais »). Avant, le niveau principal était
                // le TRANSPORTEUR, et le point relais en dessous : avec un seul
                // relais par transporteur, ça faisait un étage de titres pour rien
                // et l'adresse — la seule chose qui décide où on va — arrivait en
                // second. Maintenant : une destination = un bloc, et le GESTE à
                // faire là-bas est écrit dessus (§28 : chaque transporteur remet
                // le colis à sa façon).
                // Ordre : le point dont un colis expire le plus tôt d'abord — un
                // colis non retiré repart chez l'expéditeur, c'est ça l'urgence ;
                // à égalité, le point qui en porte le plus.
                // (23 oct.) Sans date limite, un bloc passait DERRIÈRE tous les
                // autres (urgence infinie) — le Mondial Relay du 21 octobre, seul dans
                // son bloc, toujours dernier. On trie sur la règle partagée
                // (`urgenceTri` : les jours qui restent, sinon ce qui reste de la
                // garde mesurée depuis l'arrivée). Ce chiffre n'est jamais affiché.
                const urgence = (g) => {
                  let min = Infinity;
                  for (const t of g.colis) { const u = urgenceTri(etatColisEmail(t)); if (u < min) min = u; }
                  return min;
                };
                const ordrePoints = Object.entries(groups).sort((a,b)=>{
                  const ua=urgence(a[1]), ub=urgence(b[1]);
                  if (ua !== ub) return ua - ub;
                  return b[1].colis.length - a[1].colis.length;
                });
                return ordrePoints.map(([nom,g])=>(
                <div className="vrm-pickup-point" key={nom} style={{marginBottom:14,border:`1px solid ${C.border}`,borderRadius:12,background:C.card,overflow:'hidden'}}>
                  {/* ── LA DESTINATION ────────────────────────────────────────
                      Le nom du lieu en premier (c'est là qu'on va), l'adresse
                      dessous, et LE GESTE à faire une fois sur place — chaque
                      transporteur remet le colis à sa façon (§28). */}
                  <div className="vrm-pickup-dest" style={{borderBottom:`1px solid ${C.border}`}}>
                    {g.carrier&&<CarrierBadge carrier={g.carrier} size={24}/>}
                    <div style={{flex:'1 1 140px',minWidth:0}}>
                      {/* ⚠️ « NE PRENDS PLUS EN COMPTE LA LOCALISATION, JUSTE LES
                          CODES » (Julien, 20 sept.). Plus d'adresse, d'horaires,
                          d'itinéraire ni de carte : le point relais exact est dans
                          l'e-mail du transporteur / son appli. Ce qui sert à retirer,
                          c'est le CODE / le QR juste en dessous. Le nom vient de
                          l'e-mail, jamais deviné (§5).
                          ⚠️ « OÙ EST-CE QUE JE DOIS ALLER » (Julien, 25 sept.) : on
                          préfixe « Va à : » quand le lieu est connu, pour qu'un
                          novice lise l'ADRESSE comme une destination, pas comme un
                          titre. Lieu inconnu → on ne ment pas, on renvoie à la
                          source (e-mail du transporteur). */}
                      <div className="vrm-pickup-location-label" style={{fontSize:11,fontWeight:700,color:C.muted,textTransform:'none',letterSpacing:'normal'}}>{g.lieuInconnu?tr('achats.pointRelais'):tr('achats.va')}</div>
                      <div style={{fontSize:15,fontWeight:700,color:C.text,whiteSpace:g.lieuInconnu?'normal':'nowrap',overflow:'hidden',textOverflow:'ellipsis',lineHeight:1.25}}>{nom}</div>
                      {g.lieuInconnu && <div style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.adresseExacteDans')}</div>}
                    </div>
                  </div>
                  {(()=>{ const M=methodeDuPoint(g.colis);
                    const urg=(()=>{ let m=null; for(const t of g.colis){ const j=joursAvant(t.limite); if(j!=null&&(m==null||j<m)) m=j; } return m; })();
                    return (
                      <details className="vrm-pickup-method"><summary aria-label={tr('achats.informationsRetrait')} title={tr('achats.informationsRetrait')}>i</summary><div style={{display:'flex',alignItems:'baseline',gap:6,flexWrap:'wrap',padding:'7px 12px',borderBottom:`1px solid ${C.border}`}}>
                        <span style={{fontSize:12,fontWeight:700,color:C.text,flexShrink:0}}>{trj('achats.colis3', { x: g.colis.length, titre: M.titre })}</span>
                        <span style={{fontSize:12,color:C.muted,flex:'1 1 140px',minWidth:0}}>{M.geste}</span>
                        {/* ⚠️ LE RÉSUMÉ N'A SA PLACE QUE S'IL AJOUTE QUELQUE CHOSE
                            (§5.64). Quand les 3 colis du point sont tous hors
                            délai, le badge « délai dépassé » répétait mot pour
                            mot ce que chaque ligne dit juste en dessous — quatre
                            fois la même information dans un bloc de six lignes.
                            On ne l'affiche que si les colis N'ONT PAS le même
                            état : là seulement « le plus urgent » veut dire
                            quelque chose. Le tri des blocs, lui, s'appuie
                            toujours sur `urg` — il n'a pas besoin d'être écrit. */}
                        {urg!=null && (()=>{
                          const seau=(j)=> j==null?'?':(j<0?'x':(j===0?'0':(j===1?'1':'+')));
                          const etats=new Set(g.colis.map(t=>seau(joursAvant(t.limite))));
                          if (etats.size<2) return null;
                          return (
                            <span style={{fontSize:11,fontWeight:700,flexShrink:0,color:urg<0?C.danger:(urg<=2?C.accent:C.muted)}}>
                              {tr('achats.plusTot')} {urg<0?tr('achats.delaiDepasse'):(urg===0?tr('achats.dernierJour'):(urg===1?'demain':`${urg} j`))}
                            </span>
                          );
                        })()}
                      </div></details>
                    ); })()}
                  <div style={{padding:'10px 12px 4px'}}>
                  {g.colis.map((t,i)=>{
                    const code=codeRetrait(t.code);
                    const ident=codeRetrait(t.code2);   // consigne Pickup : identifiant du casier
                    // ⚠️ AU CASIER IL FAUT LES DEUX NOMBRES. N'afficher que le code
                    //    d'ouverture ne permet PAS d'ouvrir la porte — défaut vu au
                    //    rendu réel, pas à la relecture. Et une consigne n'a pas de
                    //    comptoir : le geste n'est pas le même, le texte non plus.
                    const casier = !!t.consigne || !!ident;
                    const jours = joursAvant(t.limite);
                    // (11 nov., gestes-glisser) « Retiré » au glisser (le geste annulable `markCollected`) et
                    // « Le code » en grand quand la carte porte le bouton du QR (`openQrView`).
                    return (
                      <LigneGlissable key={i} cle={colisKey(t)} libelle={t.title||'colis'} actions={[
                        { cle: 'retire', libelle: tr('achats.retire'), icone: <Icon name="check" size={18}/>, faire: ()=>markCollected(t), data: { 'data-lg-retire': colisKey(t) } },
                        qrVivant(t) ? { cle: 'code', libelle: tr('achats.code'), icone: <Icon name="qr" size={18}/>, faire: ()=>openQrView(t), data: { 'data-lg-code': colisKey(t) } } : null,
                      ]}>{(gp, tiroirG) => (
                      <div className="vrm-pickup-card vrm-pickup-row" {...gp} style={{display:'flex',gap:11,alignItems:'center',flexWrap:'wrap',background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',marginBottom:7}}>
                        {thumb(photoColis(t))}
                        <div style={{flex:'1 1 150px',minWidth:0}}>
                          {/* ⚠️ LE N° DE SUIVI ÉTAIT ÉCRIT DEUX FOIS — vu en capture, pas à la
                              relecture : « Colis n°08448878300059 » en titre, puis
                              « n° 08448878300059 » juste en dessous. Un email de
                              transporteur ne nomme pas l'article (mesuré : artTitle
                              vide sur 127 lignes sur 127), donc à défaut on écrit ce
                              qu'on SAIT — le transporteur — et le n° reste sur sa
                              ligne, une seule fois. */}
                          <div style={{fontSize:13,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{t.artTitle||carrierName(t.carrier)}</div>
                          <LigneArrivee arr={arriveeColisEmail(t)}/>
                          {/* (23 oct.) LE N° DE SUIVI SUR LA LIGNE, PLUS DANS UN REPLI :
                              c'est le seul numéro qu'il a dans l'e-mail et dans la
                              notification (« Mondial Relay — n°… »). Il le
                              cherchait dans l'app sans le trouver. Le compte à côté
                              quand il est connu. */}
                          {(t.suivi || compteDuColisEmail(t)) && (
                            <div data-colis-suivi={t.suivi||''} data-colis-compte={compteDuColisEmail(t)||''} style={{fontSize:12,color:C.muted,marginTop:1,overflowWrap:'anywhere'}}>
                              {t.suivi && <span style={{fontFamily:'ui-monospace,monospace',letterSpacing:.4,color:C.text}}>n° {t.suivi}</span>}
                              {compteDuColisEmail(t) && <>{t.suivi?' · ':''}{tr('ventes.compte2')} <b style={{color:C.text,fontWeight:600}}>{compteDuColisEmail(t)}</b></>}
                            </div>
                          )}
                          {/* ⚠️ NI LE LIEU NI LE GESTE ICI : ils sont écrits une
                              fois, en tête de la destination. Les répéter sur
                              chaque ligne, c'était trois fois la même phrase sur
                              un écran de téléphone. Ne reste que ce qui est propre
                              à CE colis. */}
                          {/* (revue du 23 oct.) Un colis d'e-mail sans code lu : le code
                              EST dans l'e-mail du transporteur (« disponible »), c'est
                              VRM qui n'a pas su le lire — pas « pas encore reçu ». */}
                          {!code && !qrImage(t) && (t.viaTransporteur
                            // (24 oct.) « Disponible » LU CHEZ LE TRANSPORTEUR (aucun e-mail ne
                            // l'a encore dit) : VRM ne lit que le statut, jamais le code.
                            ? <div data-colis-code-pas-lu="transporteur" style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.codeDansE')}</div>
                            : <div data-colis-code-pas-lu="" style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.codeLuOuvre')}{t.suivi?tr('achats.suiviColis'):''}</div>)}
                          {/* Le n° de suivi sur SA ligne, en chiffres lisibles :
                              au comptoir c'est ce qu'on demande quand le scan
                              ou le code ne passe pas. */}
                          {/* n° de suivi + JOUR D'ARRIVÉE (demande de Julien) : savoir
                              depuis quand le colis attend, c'est ce qui dit s'il faut y
                              aller aujourd'hui. La date vient de l'email lui-même — et
                              un email rejoué garde SA date d'origine (api/email-rattacher). */}
                          {/* (21 oct.) La date d'arrivée est sortie de ce repli (ligne
                              visible au-dessus) : `receivedAt` était la date du DERNIER
                              email, souvent un rappel. */}
                          {/* DATE LIMITE : passé cette date le colis repart chez
                              l'expéditeur. Captée dans l'email, jamais déduite.
                              (23 oct.) Sans elle on le DIT : « date limite
                              inconnue » — jamais une date inventée. ⚠️ Pas « non
                              indiquée dans l'e-mail » : mesuré, l'e-mail du Mondial
                              Relay du 21 octobre la portait (« RETRAIT JUSQU'AU 26/10 »),
                              c'est la route qui ne savait pas la lire. */}
                          {jours==null && t.limiteVers && <div data-colis-limite="vers" data-colis-limite-vers={String(t.limiteVers)} style={{fontSize:11,color:C.text,marginTop:1}}>{tr('achats.retirerVers')} {new Date(String(t.limiteVers).slice(0,10)+'T00:00:00').toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})} {tr('achats.estimeTransporteurDonne')}</div>}
                          {jours==null && !t.limiteVers && <div data-colis-limite="inconnue" style={{fontSize:11,color:C.muted,marginTop:1}} title={tr('achats.pointRelaisGarde')}>{tr('achats.dateLimiteInconnue')}</div>}
                          {jours!=null && (
                            /* ⚠️ CETTE LIGNE-LÀ NE SE COUPE PAS. Elle était en
                               `nowrap + ellipsis` comme ses voisines : à 430 px
                               elle s'affichait « délai dépassé depuis 3 j
                               (29/08/2026) — va … », donc la consigne la plus
                               urgente de l'écran était la seule tronquée. Un
                               n° de suivi peut se couper, une date limite non. */
                            <div data-colis-limite={String(t.limite||'').slice(0,10)} style={{fontSize:11,fontWeight:jours<=1?700:600,color:jours<=1?C.warn:C.text,marginTop:1,lineHeight:1.3}}>
                              {/* ⚠️ « délai dépassé » tout court se lit comme une
                                  contradiction quand la ligne du dessus dit
                                  « arrivé il y a 6 j ». On donne LA date et de
                                  COMBIEN c'est dépassé : c'est ce qui décide si
                                  on court au relais ou si on réclame. */}
                              {/* (23 oct.) « jusqu'au » : c'est le mot du transporteur, le jour est compris. */}
                              {/* (29 oct.) + l'HEURE quand le transporteur la donne (« Dernier jour — avant 11 h 34 »). */}
                              {texteLimiteRetrait(jours, t.limite, t.limiteAt)}
                            </div>
                          )}
                          {/* (23 oct.) La dernière nouvelle de Vinted, par la commande reliée
                              par identité (n° de suivi ou code de retrait) — jamais le titre. */}
                          <LigneNouvelleVinted nv={nouvelleDe(pickupUnion.cmdParColis && pickupUnion.cmdParColis.get(colisKey(t)))} transp={transpMap} suivi={suiviDeLigne(t)}/>
                          {/* (24 oct.) Ce que dit le transporteur sur son site, par le n°. */}
                          <LigneTransporteur transp={transpMap} suivi={suiviDeLigne(t)} carrier={t.carrier} court limiteCarte={t.limite || t.limiteVers || ''}/>
                          {/* (23 oct.) Le suivi du transporteur, sur CHAQUE colis qui a un n°. */}
                          <BoutonSuivreColis transporteur={t.carrier} suivi={t.suivi} codePostal={codePostalLu(t)} attrs={{'data-colis-suivre':''}}/>
                        </div>
                        {/* ⚠️⚠️ LE QR MANQUAIT SUR CETTE CARTE — c'est CELLE-CI que
                            l'écran Achats utilise (groupée par point relais), pas
                            celle de Ma journée. Chronopost/Pickup se retire en
                            SCANNANT le Pickup Pass : sans lui, les nombres ne
                            servent qu'au casier, et en relais il n'y avait
                            littéralement rien à présenter au comptoir.
                            Il passe EN PREMIER : c'est le geste principal. */}
                        {/* ⚠️ SI L'IMAGE NE CHARGE PAS, ON NE LAISSE PAS UN CARRÉ CASSÉ.
                            Le repli existait UNIQUEMENT dans la modale plein écran
                            (§17) — sur la carte, une image morte restait une image
                            morte, et au comptoir il n'y avait rien à présenter.
                            Les 3 vrais QR de Julien répondent bien (PNG, 645-873 o),
                            mais un lien de transporteur expire, et c'est justement
                            au comptoir qu'on ne peut pas se le permettre.
                            `onError` efface la vignette : le code prend sa place. */}
                        {qrVivant(t) && (
                          <button className="vrm-icon-control" type="button" onClick={()=>openQrView(t)} title={tr('achats.qrRetraitAfficher')} aria-label={tr('achats.afficherQrRetrait')}
                            style={{flexShrink:0,border:`1.5px solid ${C.accent}`,background:'#fff',borderRadius:12,padding:3,cursor:'pointer',width:64,height:64,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                            <img src={qrVivant(t)} alt={tr('achats.qrRetrait')} onError={()=>noterImgMorte(qrImage(t))}
                              style={{width:'100%',height:'100%',objectFit:'contain'}}/>
                          </button>
                        )}
                        {/* ⚠️ NI QR NI CODE : on affiche le NUMÉRO DE COLIS en gros,
                            honnêtement (§17). Sans ça, un colis dont le seul moyen
                            de retrait était un QR mort ne laissait RIEN à présenter
                            au comptoir — vu en capture sur 09447431562792. */}
                        {(code||ident) && (
                          <div className="vrm-pickup-codes" style={{flexShrink:0,display:'flex',gap:6}}>
                            {ident && (
                              <CodeRetraitCopiable label={tr('achats.identifiant')} code={ident}/>
                            )}
                            {code && (
                              <CodeRetraitCopiable label={ident?tr('achats.codeOuverture'):tr('achats.codeRetrait')} code={code}/>
                            )}
                          </div>
                        )}
                        <button className="vrm-pickup-collect" type="button" onClick={()=>markCollected(t)} title={tr('achats.aiRetireColis')} aria-label={tr('achats.aiRetireColis2')} style={{flexShrink:0,whiteSpace:'nowrap'}}><span aria-hidden="true">✓</span><span className="vrm-pickup-collect-label"> {tr('achats.aiRetire')}</span></button>
                        {tiroirG}
                      </div>
                      )}</LigneGlissable>
                    );
                  })}
                  {(extraFusion[normNom(nom)]||[]).map((o,i)=>carteColisVinted(o,'f'+i,true,null))}
                  </div>
                </div>
                )); })()}
              {/* Colis vus « déposés » par Vinted mais dont le CODE n'est pas
                  encore arrivé par email → on les montre quand même (sinon le
                  compteur dirait 2 et la liste n'en montrerait qu'1). */}
              {extraSeul.length>0 && (()=>{
                // ⚠️ MÊME RÈGLE QUE CI-DESSUS : une destination = un bloc. Depuis
                // que la conversation nous donne l'adresse (Vinted Go, §5.72), ces
                // colis ont un ENDROIT eux aussi — les laisser en vrac dans une
                // liste « quelque part en point relais » obligerait à les relire un
                // par un pour savoir où aller. Les colis dont on ne connaît pas
                // encore le lieu restent groupés à part, et on le dit.
                const pts = {};
                // Le nom vient de `cleanLieu` (§11, la même règle que les blocs email) :
                // « point relais TABAVAP, TABAVAP, 29 RUE HOCHE » → « Tabavap ».
                extraSeul.forEach(o => {
                  const rel = relaisDe(o);
                  const cl = cleanLieu(rel && rel.lieu);
                  const k = normNom(cl.nom) || '__inconnu';
                  (pts[k] = pts[k] || { nom: cl.nom, adresse: cl.adresse || '', colis: [] }).colis.push(o);
                });
                const ordre = Object.entries(pts).sort((a,b)=>{
                  if ((a[0]==='__inconnu') !== (b[0]==='__inconnu')) return a[0]==='__inconnu' ? 1 : -1;
                  return b[1].colis.length - a[1].colis.length;
                });
                return ordre.map(([k,pt]) => {
                  // ⚠️ CALCULÉ UNE FOIS POUR LE GROUPE (§11) : l'en-tête ci-dessous
                  // dit déjà « le code arrive dans la conversation ». Le répéter
                  // sur chaque ligne donnait TREIZE fois la même phrase sous
                  // treize titres différents — vu en capture.
                  const aCode = (o) => { const r = relaisDe(o); return !!(r && codeRetrait(r.code)); };
                  const avecCode = pt.colis.some(aCode);
                  const melange  = avecCode && pt.colis.some(o => !aCode(o));
                  // ⚠️ LE COMPTE AUSSI EST UNE PHRASE DE GROUPE QUAND IL EST LE
                  //    MÊME. Vu en capture le 8 septembre : « compte
                  //    julatace3535 » écrit CINQ fois, sous cinq titres
                  //    différents, alors que les cinq colis sont sur ce
                  //    compte-là. C'est §7 mot pour mot — la ligne ne reprend la
                  //    phrase du groupe que si le groupe est MIXTE, là seulement
                  //    elle distingue. Il en a neuf, donc on le NOMME toujours :
                  //    une fois en tête si c'est le même, sur chaque ligne sinon.
                  const comptesGr = [...new Set(pt.colis.map(o => (o && o._acc) ? accName(o._acc) : '').filter(Boolean))];
                  const memeCompte = comptesGr.length === 1 ? comptesGr[0] : null;
                  // (16 oct.) LE TRANSPORTEUR DU GROUPE : celui que la conversation
                  // NOMME (extension ≥ 5.179), et seulement s'il est le même pour
                  // tous les colis du lieu. Avant : un badge « Vinted Go » écrit en
                  // dur sur un relais Mondial Relay. Inconnu ⇒ aucun badge.
                  const transpGr = [...new Set(pt.colis.map(o => { const r = relaisDe(o); return (r && r.transporteur) || ''; }))];
                  const transpUn = transpGr.length === 1 && transpGr[0] && CARRIERS[transpGr[0]] ? transpGr[0] : '';
                  const adresseSuite = pt.adresse || '';
                  return (
                <div className="vrm-pickup-point" key={'xg'+k} style={{marginBottom:14,border:`1px solid ${C.border}`,borderRadius:12,background:C.card,overflow:'hidden'}}>
                  <div className="vrm-pickup-dest" style={{borderBottom:`1px solid ${C.border}`}}>
                    {transpUn ? <CarrierBadge carrier={transpUn} size={24}/> : <span aria-hidden="true" style={{display:'inline-flex',width:24,height:24,alignItems:'center',justifyContent:'center',color:C.muted}}><Icon name="box" size={18}/></span>}
                    <div style={{flex:'1 1 140px',minWidth:0}}>
                      {/* Nom du relais quand la conversation Vinted le donne (une
                          identité, §5) ; sinon un libellé neutre. Plus d'adresse
                          ni d'itinéraire : juste le code de retrait, en dessous.
                          ⚠️ « OÙ EST-CE QUE JE DOIS ALLER » (25 sept.) : lieu connu →
                          « Va à : … » ; lieu inconnu → on le DIT en clair (le lieu
                          ET le code sont dans la conversation Vinted), jamais un
                          libellé vague qu'un novice ne comprend pas. */}
                      <div className="vrm-pickup-location-label" style={{fontSize:11,fontWeight:700,color:C.muted,textTransform:'none',letterSpacing:'normal'}}>{pt.nom?tr('achats.va'):tr('achats.pointRelais')}</div>
                      <div data-relais-nom="" style={{fontSize:15,fontWeight:700,color:C.text,lineHeight:1.25,overflowWrap:'anywhere'}}>{pt.nom || tr('achats.voirDansConversation')}</div>
                      {adresseSuite && <div data-relais-adresse="" style={{fontSize:12,color:C.muted,marginTop:2,lineHeight:1.35,overflowWrap:'anywhere'}}>{adresseSuite}</div>}
                      {(transpUn || memeCompte) && <div data-relais-transporteur={transpUn||''} style={{fontSize:11,color:C.muted,marginTop:2}}>{[transpUn ? CARRIERS[transpUn].name : '', memeCompte].filter(Boolean).join(' · ')}</div>}
                      {!pt.nom && <div className="vrm-aide" style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.lieuExactCode')}</div>}
                    </div>
                  </div>
                  <details className="vrm-pickup-method"><summary aria-label={tr('achats.informationsRetrait')} title={tr('achats.informationsRetrait')}>i</summary><div style={{display:'flex',alignItems:'baseline',gap:6,flexWrap:'wrap',padding:'7px 12px',borderBottom:`1px solid ${C.border}`}}>
                    {/* ⚠️ LE MÊME NOMBRE NE S'ÉCRIT PAS DEUX FOIS SUR UN ÉCRAN.
                        « 12 colis à retirer » en tête, puis « 12 colis · Au
                        comptoir » trois lignes dessous : le second ne distingue
                        rien tant qu'il n'y a qu'un point relais. Dès qu'il y en a
                        deux, il redevient l'information utile — combien dans
                        CELUI-là — donc il revient tout seul. */}
                    <span style={{fontSize:12,fontWeight:700,color:C.text,flexShrink:0}}>
                      {(ordre.length > 1 || pt.colis.length !== pickupUnion.total)
                        ? tr('achats.colisComptoir', { x: String(pt.colis.length) }) : tr('achats.comptoir')}
                    </span>
                    <span style={{fontSize:12,color:C.muted,flex:'1 1 140px',minWidth:0}}>
                      {avecCode
                        ? tr('achats.donneCodeRetrait')
                        : (()=>{ const e = extSaitLireCodes();
                            if (e === 'retard') return "Extension en retard : elle ne lit pas encore les codes. Mets-la à jour (Paramètres → État des connexions) ; en attendant, ouvre la conversation, le code y est.";
                            if (e === 'absente') return "Ouvre la conversation Vinted du colis : le code et le QR y sont.";
                            // ⚠️ Le chemin SÛR en premier : le code est dans la
                            //    conversation (bouton sous chaque colis), et il y
                            //    est tout de suite. L'extension la lit aussi toute
                            //    seule, mais pour les casiers Vinted Go il faut une
                            //    version récente — ne pas en faire la promesse
                            //    principale, sinon « j'ai attendu et rien n'est venu ».
                            return `Le code et le QR sont dans la conversation Vinted (bouton sous le colis). L'extension la lit aussi toute seule quand tu passes sur Vinted connecté ${memeCompte ? `sur ${memeCompte}` : 'avec le compte indiqué sur chaque ligne'}.`; })()}
                      {memeCompte && !avecCode && extSaitLireCodes() !== 'ok' && <> {tr('achats.ilsSontTous')} <b style={{color:C.text,fontWeight:600}}>{memeCompte}</b>.</>}
                    </span>
                  </div></details>
                  {/* ⚠️ DEUX COLONNES SUR ORDINATEUR, comme Colis et Ventes.
                      Une ligne de colis tient sur UNE ligne de texte et s'étirait
                      sur 1 080 px : le bouton « ✓ retiré » se retrouvait à un
                      mètre du titre qu'il concerne, et douze colis remplissaient
                      deux écrans. Le `min()` évite qu'une piste de 430 px déborde
                      un téléphone. */}
                  <div style={{padding:'10px 12px 4px',display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(min(430px,100%), 1fr))',gap:7,alignItems:'start'}}>
                  {pt.colis.map((o,i)=>carteColisVinted(o,i,melange,memeCompte))}
                  </div>
                </div>
                );}); })()}
              {/* Colis cochés « retiré » que Vinted n'a pas encore confirmés :
                  on les garde EN GRIS plutôt que de les faire disparaître d'un
                  coup — on voit que c'est fait, et on peut annuler. Ils sortent
                  tout seuls dès que Vinted enregistre le retrait. */}
              {/* Colis d'EMAIL cochés : en gris, AVEC leur QR (voir pickupUnion). */}
              {pickupUnion.attenteMail.length>0 && (
                <div style={{marginBottom:12}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.muted,marginBottom:8}}>{trj('achats.retiresAttenteConfirmation', { n: pickupUnion.attenteMail.length })}</div>
                  {pickupUnion.attenteMail.map((t,i)=>{
                    const qi = qrImage(t), cd = codeRetrait(t.code), id2 = codeRetrait(t.code2);
                    return (
                    <div key={'m'+i} style={{display:'flex',gap:11,alignItems:'center',flexWrap:'wrap',background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',marginBottom:7}}>
                      <span style={{opacity:.45,display:'flex',flexShrink:0}}>{thumb(photoColis(t))}</span>
                      <div style={{flex:'1 1 150px',minWidth:0,opacity:.6}}>
                        <div style={{fontSize:13,fontWeight:400,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',textDecoration:'line-through'}}>{t.artTitle||`Colis${t.suivi?' n°'+t.suivi:''}`}</div>
                        <div style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.cocheRecupereQr')}</div>
                        <LigneArrivee arr={arriveeColisEmail(t)}/>
                        {t.suivi&&<div style={{fontSize:11,color:C.muted,fontFamily:'monospace',letterSpacing:.5,marginTop:1,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>n° {t.suivi}</div>}
                      </div>
                      {qi && (
                        <button className="vrm-icon-control" type="button" onClick={()=>openQrView(t)} title={tr('achats.qrRetraitEncore')} aria-label={tr('achats.afficherQrRetrait')}
                          style={{flexShrink:0,border:`1.5px solid ${C.accent}`,background:'#fff',borderRadius:12,padding:3,cursor:'pointer',width:52,height:52,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                          <img src={qi} alt={tr('achats.qrRetrait')} style={{width:'100%',height:'100%',objectFit:'contain'}}/>
                        </button>
                      )}
                      {!qi && (cd||id2) && (
                        <div style={{flexShrink:0,display:'flex',gap:5}}>
                          {id2 && <div style={{textAlign:'center',border:`1px solid ${C.border}`,borderRadius:12,padding:'3px 8px'}}><div style={{fontSize:7.5,color:C.muted,textTransform:'none',letterSpacing:'normal',fontWeight:600}}>{tr('achats.identifiant')}</div><div style={{fontSize:15,fontWeight:700,color:C.text,fontFamily:'monospace',letterSpacing:'normal'}}>{id2}</div></div>}
                          {cd && <div style={{textAlign:'center',border:`1px solid ${C.border}`,borderRadius:12,padding:'3px 8px'}}><div style={{fontSize:7.5,color:C.muted,textTransform:'none',letterSpacing:'normal',fontWeight:600}}>{id2?tr('achats.ouverture'):tr('achats.code3')}</div><div className="vrm-sensible" data-stream-type="code" style={{fontSize:15,fontWeight:700,color:C.text,fontFamily:'monospace',letterSpacing:'normal'}}>{cd}</div></div>}
                        </div>
                      )}
                      <Bouton variante="discret" onClick={()=>unmarkCollected(t)} title={tr('achats.annulerJeAi')} aria-label={tr('achats.annulerJeAi')} style={{flexShrink:0,marginLeft:'auto'}}>{tr('achats.remettre')}</Bouton>
                    </div>
                    );
                  })}
                </div>
              )}
              {pickupUnion.attente.length>0 && (
                <div style={{marginBottom:12}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.muted,marginBottom:8}}>{trj('achats.retiresVintedEncore', { n: pickupUnion.attente.length })}</div>
                  {pickupUnion.attente.map((o,i)=>{
                    // ⚠️ LE QR RESTE ACCESSIBLE TANT QUE CE N'EST PAS CONFIRMÉ.
                    //    « Si jamais il y a un problème, j'ai quand même le QR
                    //    code » — au comptoir, un colis qu'on croyait retiré peut
                    //    devoir être rescanné. Le colis reliée par `trackForBuy`
                    //    (titre exact ET candidat unique des deux côtés, §5.39) :
                    //    jamais le QR d'un autre colis.
                    // ⚠️ L'opacité N'EST PAS sur la carte : elle se transmet aux
                    //    enfants et on ne peut pas la « défaire ». On grise donc
                    //    le texte et la photo, et le QR reste net.
                    const tk = trackForBuy(o);
                    const qi = qrImage(tk), cd = codeRetrait(tk&&tk.code), id2 = codeRetrait(tk&&tk.code2);
                    return (
                    <div key={'w'+i} style={{display:'flex',gap:11,alignItems:'center',flexWrap:'wrap',background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'10px 12px',marginBottom:7}}>
                      <span style={{opacity:.45,display:'flex',flexShrink:0}}>{thumb(orderPhoto(o))}</span>
                      <div style={{flex:'1 1 150px',minWidth:0,opacity:.6}}>
                        <div style={{fontSize:13,fontWeight:400,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',textDecoration:'line-through'}}>{o.title||'Colis'}</div>
                        <div style={{fontSize:11,color:C.muted,marginTop:1}}>{tr('achats.cocheRecupereVinted')}</div>
                        <LigneArrivee arr={tk ? arriveeColisEmail(tk) : arriveeColisVinted(relaisDe(o))}/>
                        {tk&&tk.suivi&&<div style={{fontSize:11,color:C.muted,fontFamily:'monospace',letterSpacing:.5,marginTop:1,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>n° {tk.suivi}</div>}
                      </div>
                      {qi && (
                        <button className="vrm-icon-control" type="button" onClick={()=>openQrView(tk)} title={tr('achats.qrRetraitEncore')} aria-label={tr('achats.afficherQrRetrait')}
                          style={{flexShrink:0,border:`1.5px solid ${C.accent}`,background:'#fff',borderRadius:12,padding:3,cursor:'pointer',width:52,height:52,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                          <img src={qi} alt={tr('achats.qrRetrait')} style={{width:'100%',height:'100%',objectFit:'contain'}}/>
                        </button>
                      )}
                      {!qi && (cd||id2) && (
                        <div style={{flexShrink:0,display:'flex',gap:5}}>
                          {id2 && <div style={{textAlign:'center',border:`1px solid ${C.border}`,borderRadius:12,padding:'3px 8px'}}><div style={{fontSize:7.5,color:C.muted,textTransform:'none',letterSpacing:'normal',fontWeight:600}}>{tr('achats.identifiant')}</div><div style={{fontSize:15,fontWeight:700,color:C.text,fontFamily:'monospace',letterSpacing:'normal'}}>{id2}</div></div>}
                          {cd && <div style={{textAlign:'center',border:`1px solid ${C.border}`,borderRadius:12,padding:'3px 8px'}}><div style={{fontSize:7.5,color:C.muted,textTransform:'none',letterSpacing:'normal',fontWeight:600}}>{id2?tr('achats.ouverture'):tr('achats.code3')}</div><div className="vrm-sensible" data-stream-type="code" style={{fontSize:15,fontWeight:700,color:C.text,fontFamily:'monospace',letterSpacing:'normal'}}>{cd}</div></div>}
                        </div>
                      )}
                      <Bouton variante="discret" onClick={()=>unmarkPickupDone(o)} title={tr('achats.annulerJeAi')} aria-label={tr('achats.annulerJeAi')} style={{flexShrink:0,marginLeft:'auto'}}>{tr('achats.remettre')}</Bouton>
                    </div>
                    );
                  })}
                </div>
              )}
              <div className="vrm-pickup-foot" style={{color:C.muted}}>{tr('achats.cocheQuandAs')}</div>
            </div>
          );
        })()}
        {/* ── « À VÉRIFIER » (23 octobre) ──────────────────────────────────────
            Remplace « colis jamais retirés » (> 14 j). « Pour l'instant c'est
            catastrophique ; il doit prendre en compte si une paire est repartie
            au vendeur » (Julien). Un colis dont la date limite ÉCRITE est passée,
            ou arrivé depuis plus que ce qu'un point relais garde (mesuré : 4 à
            7 j), n'est plus présenté « à retirer » : à vérifier (29 oct. : jamais
            « sans doute reparti » — 5 sur 5 avaient été retirés). On ne dit jamais « perdu »,
            on ne le cache pas (code et QR restent : il est peut-être encore là),
            et il ne compte dans AUCUN total (`pickupUnion.aVerifier`, §11). */}
        {/* (23 oct.) LE SUIVI VINTED DES ACHATS, DIT UNE FOIS (§7) : relevé par
            l'extension sur Vinted (ligne `harvest_{uid}_suivi_{tx}`). Sur chaque
            carte reliée : « Vinted : « … » ». Ici seulement ce qui MANQUE, et le
            geste — la promesse « l'extension le relève » n'est faite qu'à une
            extension qui sait le faire (`extSait('suivivinted')`). */}
        {aFilter==='attente' && <EtatSuiviVinted achats={[...pickupUnion.extra, ...(pickupUnion.aConfirmer||[]), ...pickupUnion.aVerifier.filter(x=>x.kind==='vinted').map(x=>x.o)]}
          suivisVinted={suivisVinted} etatDe={etatSuiviDe} accName={accName} relire={relireSuivisVinted}/>}
        {aFilter==='attente' && <SuivisManuels liste={suivisManuels} tracking={tracking} transp={transpMap} achats={buysBase} accName={accName} relire={relireSuivisManuelsPartout}
          etapeDe={(n)=>etapeDuSuiviManuel(n,{union:pickupUnion,fins:finsSuivis,tracking:trackingRetrait,collected,index:indexSuivisAchats,raison:raisonAVerifier})}/>}
        {/* (29 oct.) « EN COURS DE VÉRIFICATION » : des achats que Vinted dit
            « déposés en point relais », qu'AUCUNE identité ne relie encore à un
            colis montré au-dessus (ni code de retrait, ni n° de suivi), alors
            qu'un colis d'e-mail du même compte n'est relié à aucune commande —
            peut-être le même colis vu deux fois. Rien ne permet de le dire (§5 :
            jamais le lieu, la date ou le titre) : ils sont montrés ici, une fois,
            et ne comptent dans aucun total tant que leur n° n'est pas connu. */}
        {aFilter==='attente' && !retraitsOutils && (pickupUnion.aConfirmer||[]).length>0 && (()=>{ const l = pickupUnion.aConfirmer; const n = l.length;
          return (
          <div className="vrm-achats-bloc" data-en-verification={n} style={{background:C.card,border:`1px solid ${C.border}`,marginBottom:10}}>
            <div className="vrm-achats-bloc-t" style={{color:C.text}}>{trj('achats.achatsPointRelais', { n: n })}</div>
            <div className="vrm-achats-bloc-p" style={{color:C.muted}}>
              Vinted {n>1?tr('achats.dit'):tr('achats.dit2')} {tr('achats.depose')}{n>1?'s':''} {tr('achats.pointRelaisPeut')} {n>1?tr('achats.memesColis'):tr('achats.memeColis')}. <Pourquoi>{trj('achats.rienRelieEncore', { n: n })}</Pourquoi>{/* (tour 2 n° 4) Le geste (l'extension qui relève le suivi Vinted) est dit par `EtatSuiviVinted`, gardé par `extSait` — une voix, et jamais une promesse à un téléphone ni à une extension qui ne le fait pas. */}
            </div>
            <div style={{marginTop:8,display:'flex',flexDirection:'column',gap:6}}>
              {l.map((o,i)=>(
                <div key={'c'+(o.transaction_id||i)} data-en-verification-tx={String(o.transaction_id||'')} style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',border:`1px solid ${C.border}`,borderRadius:12,padding:'8px 10px'}}>
                  <div style={{flex:'1 1 150px',minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{o.title||'Colis'}</div>
                    <div style={{fontSize:11,color:C.muted}}>{o._acc?accName(o._acc):''}</div>
                  </div>
                  {lienConv(o) && <a href={lienConv(o)} target="_blank" rel="noreferrer" style={{flexShrink:0,textDecoration:'none',border:`1px solid ${C.border}`,color:C.muted,borderRadius:12,padding:'5px 9px',fontSize:12,fontWeight:600,minHeight:44,boxSizing:'border-box',display:'inline-flex',alignItems:'center'}}>{tr('achats.conversation')}</a>}
                  <button type="button" title={tr('achats.jeAvaisRecupere')} onClick={()=>markPickupDone(o)} style={{flexShrink:0,border:`1px solid ${C.accent}`,background:`${C.accent}14`,color:C.accentTexte,borderRadius:12,padding:'5px 10px',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit',minHeight:44}}>{tr('achats.jeAiEu')}</button>
                </div>
              ))}
            </div>
          </div>); })()}
        {aFilter==='attente' && !retraitsOutils && (pickupUnion.aVerifier||[]).length>0 && (
          <div data-oublies={pickupUnion.aVerifier.length} data-a-verifier={pickupUnion.aVerifier.length} style={{border:`1px solid ${C.warn}`,background:`${C.warn}0e`,borderRadius:12,padding:'12px 14px',marginBottom:10}}>
            <div style={{fontSize:15,fontWeight:700,color:C.text,display:'flex',alignItems:'center',gap:7}}>
              {/* ⚠️ (29 oct.) Plus « sans doute repartis » : mesuré le 29, les 5 colis
                  ainsi nommés avaient TOUS été retirés. Seuls le transporteur ou
                  Vinted disent « reparti » (le bloc « repartis » plus bas). */}
              <Icon name="alert" size={16} color={C.warn}/>{pickupUnion.aVerifier.length} {tr('achats.colisVerifier')}
            </div>
            <div style={{fontSize:12,color:C.muted,marginTop:4,lineHeight:1.45}}>
              {tr('achats.asEuCoche')} <Pourquoi label={tr('achats.pourquoiVerifier')}>{tr('achats.delaiRetraitDepasse')} {GARDE_MAX_J} {tr('achats.autres')}{pickupUnion.aVerifier.some(x=>x.e&&x.e.etat==='transporteur')?tr('achats.transporteurSignaleProbleme'):''}{tr('achats.ilsComptentPlus')}</Pourquoi>
              {/* (revue du 23 oct.) Le compte suit la MÊME règle que les lignes
                  (`aEncoreCode`) : un colis vu par Vinted dont la conversation
                  porte le code compte aussi — avant, seuls les e-mails comptaient. */}
              {(()=>{ const n=pickupUnion.aVerifier.filter(aEncoreCode).length;
                return n ? <><br/>{n>1?tr('achats.ontEncoreLeur', { x: String(n) }):tr('achats.1EncoreCode')} {tr('achats.peutEtreEncore')}</> : null; })()}
            </div>
            {(()=>{ const c=compteAVCommun(pickupUnion.aVerifier, compteDuColisEmail, accName), r=raisonAVCommune(pickupUnion.aVerifier); return (c||r) ? (
              <div data-a-verifier-commun={c||''} style={{fontSize:12,color:C.muted,marginTop:4,lineHeight:1.45}}>
                {c ? <>{tr('achats.tous')} <b style={{color:C.text,fontWeight:600}}>{c}</b></> : null}{c&&r ? ' · ' : ''}{r ? <b style={{color:C.warn,fontWeight:600}}>{r}</b> : null}
              </div>) : null; })()}
            <div style={{marginTop:10,display:'flex',flexDirection:'column',gap:7}}>
              {pickupUnion.aVerifier.map((x,i)=>{
                // (30 oct.) Compte et raison communs à tout le groupe : dits UNE fois au-dessus.
                const raisonC = raisonAVCommune(pickupUnion.aVerifier), compteC = compteAVCommun(pickupUnion.aVerifier, compteDuColisEmail, accName);
                const raison = raisonC ? '' : raisonAVerifier(x);
                if (x.kind==='email') {
                  const t=x.t; const cl=cleanLieu(t.lieu); const code=codeRetrait(t.code);
                  const arr=arriveeColisEmail(t); const cpt=compteDuColisEmail(t);
                  return (
                    <div key={'e'+(colisKey(t)||i)} data-oublie="" data-a-verifier-code={aEncoreCode(x)?'oui':'non'} data-a-verifier-raison={x.e.etat} data-colis-suivi={t.suivi||''} data-arrive-le={arr?jourLocal(arr.ms):'inconnue'} data-arrive-sur={arr?arr.sur:''} style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'8px 10px'}}>
                      <CarrierBadge carrier={t.carrier} size={20}/>
                      <div style={{flex:'1 1 150px',minWidth:0}}>
                        <div style={{fontSize:13,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                          {cl.nom || carrierName(t.carrier)}
                        </div>
                        <div data-oublie-info="" style={{fontSize:11,color:C.muted,overflowWrap:'anywhere'}}>
                          n° {t.suivi||'?'}{cpt&&!compteC?` · ${cpt}`:''}{raison ? <> · <b style={{color:C.warn,fontWeight:600}}>{raison}</b></> : null} · {texteArrivee(arr)}
                        </div>
                        <LigneNouvelleVinted nv={nouvelleDe(x.o)}/>
                        <LigneTransporteur transp={transpMap} suivi={suiviDeLigne(t)} carrier={t.carrier}/>
                      </div>
                      <div className="vrm-oublie-gestes">
                      {code && <span className="vrm-sensible" data-stream-type="code" style={{flexShrink:0,fontSize:12,fontWeight:700,color:C.text,fontFamily:'ui-monospace,monospace',border:`1px solid ${C.border}`,borderRadius:12,padding:'2px 7px'}}>{code}</span>}
                      {(()=>{ const qi=qrVivant(t); return qi ? (
                        <button className="vrm-icon-control" type="button" onClick={()=>openQrView(t)} title={tr('achats.qrRetraitPresente')} aria-label={tr('achats.afficherQrRetrait')}
                          style={{flexShrink:0,border:`1.5px solid ${C.accent}`,background:'#fff',borderRadius:12,padding:3,cursor:'pointer',width:46,height:46,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                          <img src={qi} alt={tr('achats.qrRetrait')} onError={()=>noterImgMorte(qi)} style={{width:'100%',height:'100%',objectFit:'contain'}}/>
                        </button>
                      ) : null; })()}
                      <BoutonSuivreColis transporteur={t.carrier} suivi={t.suivi} codePostal={codePostalLu(t)} enLigne court attrs={{'data-oublie-verifier':''}}/>
                      <Bouton variante="secondaire" title={tr('achats.jeAvaisRecupere')} data-oublie-eu="" onClick={()=>markCollected(t)} style={{flexShrink:0}}>{tr('achats.jeAiEu')}</Bouton>
                      </div>
                    </div>
                  );
                }
                const o=x.o; const rel=relaisDe(o); const cd=rel?codeRetrait(rel.code):''; const href=(rel&&(rel.qr||rel.url))||lienConv(o);
                const jCap = x.e.capMs ? Math.floor((Date.now()-x.e.capMs)/86400000) : null;
                return (
                  <div key={'v'+(o.transaction_id||i)} data-a-verifier-vinted={String(o.transaction_id||'')} data-a-verifier-code={aEncoreCode(x)?'oui':'non'} data-a-verifier-raison={x.e.etat} style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',border:`1px solid ${C.border}`,background:C.card,borderRadius:12,padding:'8px 10px'}}>
                    <div style={{flex:'1 1 150px',minWidth:0}}>
                      <div style={{fontSize:13,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{o.title||'Colis'}</div>
                      <div style={{fontSize:11,color:C.muted,overflowWrap:'anywhere'}}>
                        {[o._acc && !compteC ? accName(o._acc) : '', raison ? <b key="r" style={{color:C.warn,fontWeight:600}}>{raison}</b> : '',
                          /* (revue du 23 oct.) Un compte déjà nommé par la ligne de fraîcheur ne se redit pas ici. */
                          jCap!=null && jCap>=1 && jCap<FRAICHEUR_ACHATS_J ? `« déposé en point relais » lu il y a ${jCap} j` : ''].filter(Boolean).map((x,k)=><React.Fragment key={k}>{k?' · ':''}{x}</React.Fragment>)}
                      </div>
                      <LigneNouvelleVinted nv={nouvelleDe(o)}/>
                      {(()=>{ const e=entreeSuiviAchat(o); const su=suivisAchat(o, indexSuivisAchats)[0]; return su ? <LigneTransporteur transp={transpMap} suivi={su} carrier={(e&&e.transporteur)||transporteurDeForme(su)||''}/> : null; })()}
                    </div>
                    <div className="vrm-oublie-gestes">
                      {(()=>{ const e=entreeSuiviAchat(o); const su=suivisAchat(o, indexSuivisAchats)[0]; return su ? <BoutonSuivreColis transporteur={(e&&e.transporteur)||transporteurDeForme(su)||''} suivi={su} enLigne court/> : null; })()}
                      {cd && <span className="vrm-sensible" data-stream-type="code" style={{flexShrink:0,fontSize:12,fontWeight:700,color:C.text,fontFamily:'ui-monospace,monospace',border:`1px solid ${C.border}`,borderRadius:12,padding:'2px 7px'}}>{cd}</span>}
                      {href && <Bouton variante="secondaire" href={href} target="_blank" rel="noreferrer" style={{flexShrink:0}}>{tr('achats.conversation')}</Bouton>}
                      <Bouton variante="secondaire" title={tr('achats.jeAvaisRecupere')} onClick={()=>markPickupDone(o)} style={{flexShrink:0}}>{tr('achats.jeAiEu')}</Bouton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* ⚠️ SOUS LES COLIS, PAS AU-DESSUS. Ce panneau dit quelles boîtes mail
            ne transfèrent pas — une information de configuration, vraie pendant
            des semaines, qu'on règle une fois. Placé en tête, il repoussait
            chaque jour les colis, leurs codes et leurs QR d'une centaine de
            pixels : ce qu'on vient chercher passait après ce qu'on ne peut pas
            régler d'ici. Il reste sur cet onglet (c'est bien là que les codes
            manquent), simplement après — ET APRÈS LES COLIS JAMAIS RETIRÉS
            (revue du 11 octobre : déplié, il faisait 312 px et repoussait de
            l'argent perdu). Avec des comptes muets : une ligne (`MuetsCompact`). */}
        {aFilter==='attente' && <ReceptionEmails tracking={tracking} comptes={accounts}
          colisParTransporteur={(()=>{ const m={}; for(const t of (pickupUnion.emailList||[])){ const k=carrierKey(t&&t.carrier)||'autre'; m[k]=(m[k]||0)+1; } return m; })()}/>}
        {/* ── LES COLIS QUI SONT REPARTIS CHEZ LE VENDEUR ────────────────────
            ⚠️ MESURÉ SUR LA VRAIE BASE (6 septembre) : trois achats portent
            « Commande non réclamée - Retournée à l'expéditeur.rice », pour
            84,94 € et tous de moins de quinze jours — et AUCUN écran ne le
            disait. `phaseReception` les range en « annulé » (son test attrape
            « retour »), avec les remboursements : ils sortaient donc de
            « À retirer », de « En route » ET de « Reçus » sans un mot.
            Un colis caché est un colis perdu, et celui-là est le pire des
            trois : la paire est repartie chez le vendeur, et l'argent n'est
            pas forcément revenu.
            ⚠️ On n'écrit PAS « tu as perdu 84,94 € » : Vinted rembourse
            souvent tout seul, et un chiffre qu'on ne peut pas vérifier est
            invendable (§2.7). On dit ce que Vinted dit, on donne le montant à
            vérifier, et on ouvre la conversation — là où ça se règle. */}
        {(()=>{
          // (23 oct.) + ce que dit un SIGNAL CERTAIN, par identité (§5) : le
          // transporteur écrit que le colis repart (statut « retour »), ou la
          // commande liée au colis (n° de suivi, code de retrait) dit non
          // réclamée / remboursée / annulée, ou la transaction dit « non
          // réclamée » alors que la liste des achats disait encore « déposé ».
          // Le statut affiché est celui de Vinted ou du transporteur, tel quel.
          const vus = new Set(); const rendus = [];
          // (30 nov., lot colis-non-retire) La forme Vinted par LA règle (api/_lib/colis-non-retire.js) ; un achat REMBOURSÉ prouvé
          // (`_rembourse` : e-mail « … a été remboursée » ou transaction annulée lue — sans relire Vinted) dont le statut lu disait
          // « non réclamée » reste dit 30 jours, « Remboursé », hors du montant à vérifier.
          for (const o of (buysBase || []).filter(o => statutRetourneExpediteur(o.status || '') || (o._rembourse && statutRetourneExpediteur(o._statutLu || '') && repartiAffichable(new Date(o.date || 0).getTime(), Date.now())))) { vus.add(String(o.transaction_id)); rendus.push({ o, statut: String(o._statutLu || o.status || '') }); }
          for (const r of (pickupUnion.repartis || [])) {
            if (r.o) { const k = String(r.o.transaction_id); if (vus.has(k)) continue; vus.add(k); }
            else if (r.t) { const k = 'suivi:' + normaliserSuivi(r.t.suivi); if (vus.has(k)) continue; vus.add(k); }
            rendus.push(r);
          }
          rendus.sort((a,b) => {
            const da = a.o ? new Date(a.o.date||0).getTime() : Date.parse((a.t&&a.t.receivedAt)||0);
            const db = b.o ? new Date(b.o.date||0).getTime() : Date.parse((b.t&&b.t.receivedAt)||0);
            return (db||0) - (da||0);
          });
          if (!rendus.length) return null;
          // (11 nov., lot DJ3) Sur Achats, « Argent à vérifier » est dit une fois : sous « À retirer » (ses outils).
          if (modeListeAchats) return null;
          const rembourseR = (r) => !!(r && r.o && r.o._rembourse);
          const avecMontant = rendus.filter(r => r.o && !rembourseR(r) && montantCommande(r.o) > 0);
          const tot = avecMontant.reduce((t,r) => t + montantCommande(r.o), 0);
          const auMoins = avecMontant.length < rendus.filter(r => !rembourseR(r)).length;
          // (3 nov., Julien : « beaucoup trop brouillon ») Sous Colis → À retirer : une carte « À faire » courte
          // par colis reparti — sa photo (l'achat lui-même), « Remboursement à vérifier · 19,64 € », « Ouvrir »
          // (la conversation de LA commande). Mêmes listes, même montant (`montantCommande`), aucune phrase.
          if (retraitsOutils) return (
            <section className="vrm-rpf-section" data-rp-section="argent" data-rp-section-n={rendus.length}>
            <h3 className="vrm-rpf-section-titre" data-rp-section-titre="argent">{tr('achats.argentVerifier')}<span className="vrm-rpf-section-n" data-argent-attente="">{rendus.filter((r) => !rembourseR(r)).length}</span></h3>
            <div className="vrm-repartis-courts" data-repartis={rendus.length} data-repartis-total={tot > 0 ? tot.toFixed(2) : ''}>
              {rendus.map((r, ix) => { const o = r.o, t = r.t; const ph = o ? orderPhoto(o) : null; const m = o ? montantCommande(o) : 0;
                const href = o ? lienConv(o) : (t && t.suivi ? trackUrl(t.carrier || '', String(t.suivi)) : '');
                return (
                  <div key={o ? 'nr' + o.transaction_id : 'nrt' + ((t && t.suivi) || ix)} className="vrm-rpf-ligne vrm-reparti-court" {...(o ? { 'data-reparti-tx': String(o.transaction_id) } : { 'data-reparti-suivi': (t && t.suivi) || '' })}>
                    {/* (6 nov., v36-visuel-2) Une rangée de Wallet : la puce dit l'état en court (une ligne,
                        jamais coupée), le MONTANT vit à droite comme un prix ; toute la rangée ouvre la
                        conversation de LA commande (↗) — plus de « Ouvrir » qui serrait la puce sur 2 lignes. */}
                    {(() => { const corps = (<>
                      <span className={'vrm-rpf-vignette' + (ph && !imgMortes.has(ph) ? '' : ' is-sans')} aria-hidden="true">{ph && !imgMortes.has(ph) ? <PhotoVinted src={ph} alt="" loading="lazy" onError={() => noterImgMorte(ph)}/> : null}</span>
                      <span className="vrm-rpf-quoi"><span className="vrm-rpf-titre">{o ? (o.title || tr('ventes.achat')) : `${carrierName(t && t.carrier)} · n° ${(t && t.suivi) || ''}`}</span>
                        <span className="vrm-rpf-puces" data-non-retire={rembourseR(r) ? 'rembourse' : 'retourne'}>{rembourseR(r)
                          ? <span className="vrm-rpf-puce">{tr('colisnr.rembourse')}</span>
                          // (30 nov.) Deux puces courtes (390 px : la phrase entière débordait sur le montant) : « Retourné » · « Remboursement en attente ».
                          : <><span className="vrm-rpf-puce">{tr('tableau.achat.retourne')}</span><span className="vrm-rpf-puce is-ambre">{tr('colisnr.puce.retourne')}</span></>}</span></span>
                      {m > 0 ? <b className="vrm-rpf-montant" data-montant="">{montant(m)}</b> : null}
                      {href ? <span className="vrm-rpf-sortie" aria-hidden="true">↗</span> : null}
                    </>);
                    return href
                      ? <a className="vrm-rpf-rang vrm-rpf-rang-lien" href={href} target="_blank" rel="noreferrer" data-reparti-ouvrir="" aria-label={`${o ? (o.title || tr('ventes.achat')) : carrierName(t && t.carrier)} · ${tr(cleReparti(rembourseR(r) ? 'rembourse' : null))}${m > 0 ? ' ' + montant(m) : ''}`}>{corps}</a>
                      : <div className="vrm-rpf-rang" style={{cursor:'default'}}>{corps}</div>; })()}
                  </div>); })}
            </div>
            </section>
          );
          return (
            <div className="vrm-achats-bloc" data-repartis={rendus.length} style={{background:C.card,border:`1px solid ${C.border}`}}>
              {/* (6 nov., v36-visuel-2) Une carte d'alerte : icône · titre court + « ⓘ » (le pourquoi) ·
                  UNE ligne (le montant à vérifier) — plus 4 lignes de phrase avant la liste. */}
              <div className="vrm-achats-bloc-t vrm-alerte-tete" style={{color:C.text}}>
                <span aria-hidden="true" className="vrm-alerte-icone"><Icon name="alert" size={15}/></span>
                <span className="vrm-alerte-ligne-texte">
                  <span className="vrm-alerte-ligne-titre">{rendus.length} {tr('journee.colis3')} {rendus.length>1?'repartis':'reparti'} {tr('achats.chez')} {rendus.length>1?tr('achats.leursVendeurs'):tr('achats.vendeur')}{' '}<Pourquoi titre={tr('achats.colisReparti')}>{tr('achats.articleViendraVerifie')}</Pourquoi></span>
                  <span className="vrm-alerte-ligne-sous">{tot>0 ? <><span data-montant="" style={{whiteSpace:'nowrap'}}>{auMoins?tr('journee.moins3'):''}{montant(tot)}</span> {tr('achats.verifier')}</> : tr('achats.remboursementVerifier')}</span>
                </span>
              </div>
              <div className="vrm-achats-bloc-liste">
                {rendus.slice(0,8).map((r,ix)=>{
                  if (!r.o) {
                    const t = r.t;
                    return (
                      <div key={'nrt'+(t.suivi||ix)} data-reparti-suivi={t.suivi||''} className="vrm-achats-bloc-ligne" style={{borderColor:C.border}}>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:15,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{carrierName(t.carrier)} · n° {t.suivi}</div>
                          <div style={{fontSize:12,color:C.muted,marginTop:2}} data-non-retire="retourne">{tr('colisnr.retourne')} · {r.statut==='transporteur'?tr('achats.transporteurDitSite'):tr('achats.transporteurEcritRepart')}{compteDuColisEmail(t)?` · ${compteDuColisEmail(t)}`:''}</div>
                          <LigneTransporteur transp={transpMap} suivi={suiviDeLigne(t)} carrier={t.carrier}/>
                        </div>
                        {t.suivi && <Bouton variante="discret" className="vrm-pickup-lien" href={trackUrl(t.carrier||'', String(t.suivi))} target="_blank" rel="noreferrer" style={{flexShrink:0}}>{tr('achats.suivi')}</Bouton>}
                      </div>
                    );
                  }
                  const o = r.o;
                  const j = Math.round((Date.now() - new Date(o.date||0).getTime())/86400000);
                  const href = lienConv(o);
                  const st = r.statut === 'retour' ? "le transporteur écrit qu'il repart chez l'expéditeur" : r.statut === 'transporteur' ? "le transporteur dit sur son site qu'il repart chez l'expéditeur" : (r.statut && !/non r[ée]clam/i.test(r.statut) ? `Vinted : « ${r.statut} »` : '');
                  return (
                    <div key={'nr'+o.transaction_id} data-reparti-tx={String(o.transaction_id)} className="vrm-achats-bloc-ligne" style={{borderColor:C.border}}>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:15,fontWeight:600,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{o.title||tr('ventes.achat')}</div>
                        <div style={{fontSize:12,color:C.muted,marginTop:2}} data-non-retire={rembourseR(r) ? 'rembourse' : 'retourne'}>
                          {tr(cleReparti(rembourseR(r) ? 'rembourse' : null))} · {montant(montantCommande(o))}{isFinite(j) ? tr('achats.commandeJours', { n: String(j) }) : ''}{st?` · ${st}`:''}
                        </div>
                        {(()=>{ const su = r.t ? suiviDeLigne(r.t) : suivisAchat(o, indexSuivisAchats)[0]; const e = entreeSuiviAchat(o); return su ? <LigneTransporteur transp={transpMap} suivi={su} carrier={(r.t && r.t.carrier) || (e && e.transporteur) || transporteurDeForme(su) || ''}/> : null; })()}
                      </div>
                      {href && <Bouton variante="discret" className="vrm-pickup-lien" href={href} target="_blank" rel="noreferrer" style={{flexShrink:0}}>{tr('achats.conversation')}</Bouton>}
                    </div>
                  );
                })}
              </div>
              {rendus.length>8 && <div style={{fontSize:11,color:C.muted,marginTop:6}}>{trj('achats.autresIlsSont', { n: rendus.length-8 })}</div>}
            </div>
          );
        })()}
        {/* ACHATS HORS PLATEFORME (brocante, fournisseur, main propre…) : la
            liste se replie (saisie occasionnelle, l'écran reste léger), mais
            « + Ajouter » est TOUJOURS là, en un tap. Le composant porte la
            règle ; ici on ne fait que brancher la clé synchronisée (§11). */}
        {/* (31 oct., soir) Un achat, pas un colis à aller chercher : sur « Achats » seulement. */}
        {!modeRetraits && facturesAchat.champ}
        {/* (10 nov., lot BH) Un même achat saisi deux fois : les deux fiches côte à côte, « Garder celle-ci ». */}
        {!modeRetraits && <AchatsEnDouble groupes={achatsDoubles} masques={(offBuysTous || []).filter((b) => b && horsMasques.includes(String(b.id)))}
          onGarder={garderAchatDouble} onReafficher={reafficherHorsDouble} Photo={PhotoVinted} Icon={Icon} photo={(a) => (a.source === 'vinted' ? orderPhoto(a.achat) || '' : '')} prixAchat={(a) => (a.source === 'vinted' ? (a.achat && a.achat.price && a.achat.price.amount != null ? Number(a.achat.price.amount) : null) : prixAchatHorsNombre(a.achat))}
          compte={(a) => (a.source === 'vinted' && a.achat && a.achat._acc ? accNameOf(a.achat._acc) : '')} quand={(a) => (a.source === 'vinted' ? quandCommandeVinted(a.achat) : (a.achat && a.achat.date ? Date.parse(String(a.achat.date).length === 10 ? a.achat.date + 'T12:00:00' : a.achat.date) : null))}/>}
        {!modeRetraits && !achatsVidePur && <AchatsParEmail lireTout={lireTout} offBuys={offBuysTous || []} onAjouter={addOffBuy} onModifier={updOffBuy} C={C}/>}
        {/* (Ancien bloc « Colis en route » retiré : le suivi est maintenant DANS
            chaque ligne d'achat ci-dessous — photo + statut + progression + Suivre.) */}
        {/* (la barre d'outils est remontée sous le titre, comme sur Ventes) */}
        {/* (17 nov.) Nouveau design : l'attente d'Achats est celle de son bloc (rien de posé puis retiré, banc design-v2-chargement). */}
        {buys.loading && !buys.items && !designV2 && <Skeleton variant="row" count={5}/>}
        {buys.error && <LoadError onRetry={()=>loadOrders('purchased',setBuys,true)}/>}
        {!modeRetraits && buys.items && !buys.error && buysBase.length===0 && (buys.items.length>0
          // (5 nov.) Des achats existent, mais tous sur des comptes écartés : « aucun achat » serait faux.
          ? <div data-achats-vide="ecartes"><EmptyState icon="bag" title={tr('achats.achatsSontComptes')}
              desc="Les comptes écartés n'entrent dans aucun écran ni aucun total. Paramètres → Comptes liés pour les remettre."/></div>
          : <div data-achats-vide="aucun"><EmptyState icon="bag" title={tr('achats.aucunAchatInstant')}
              desc="Tes achats Vinted arrivent ici tout seuls dès que l'extension a capté ton compte. Rien à faire." vide="achats" lien="?tab=achats&achat=1"/></div>
        )}
        {/* (5 nov.) Un filtre ou une recherche qui ne trouve rien le DIT (avant : une liste vide, muette). */}
        {!modeRetraits && buys.items && !buys.error && buysBase.length>0 && achatsAffiches.length===0 && aFilter!=='attente' && (
          <div className="vrm-achats-vide" data-achats-vide={ordSearchDiff.trim() ? 'recherche' : aFilter} style={{color:C.muted}}>
            <span>{ordSearchDiff.trim() ? tr('achats.aucunAchat', { slice: String(ordSearchDiff.trim().slice(0,40)) }) : aFilter==='route' ? tr('achats.rienRouteMoment') : aFilter==='recus' ? tr('achats.aucunAchatArrive') : tr('achats.aucunAchatPeriode')}</span>
            {ordSearchDiff.trim() ? <button type="button" className="vrm-lien-action" data-achats-effacer="" onClick={()=>setOrdSearch('')}>{tr('reglages.recherche.effacer')}</button> : null}
          </div>
        )}
        {/* ⚠️ SUR ORDINATEUR, LA LISTE SE RANGE EN DEUX COLONNES.
            Une ligne de vente de 980 px pour une photo, un titre et un
            prix, c'est le meme defaut que les cartes d'action de Ma
            journee : on defile deux fois plus pour voir la meme chose.
            `auto-fit, minmax(min(430px, 100%), 1fr)` donne DEUX colonnes sur grand
            ecran et UNE sur telephone — la meme regle, sans test de
            largeur dans le JavaScript, donc rien a maintenir en double.
            Les lignes portent deja `flexWrap` et une largeur plancher
            (§26), elles supportent la colonne plus etroite. */}
        {/* Liste blanche groupée (style démo iOS) : une seule surface, des lignes
            séparées par un filet fin, beaucoup d'air — plus de cartes encadrées
            séparées. La couleur ne sert qu'au point de statut ; les actions sont
            de petites icônes discrètes à droite.
            (16 oct.) Ligne dense alignée : vignette · titre · statut · montant,
            et un seul bouton « ⋯ » au doigt (suivre et code de retrait passent
            dans ce menu sur téléphone). Le compte se nomme UNE fois en tête
            quand toute la liste est sur le même (§7) ; sur chaque ligne sinon. */}
        {/* (21 nov., lot fiche-sites) « N achats arrivés sans vente » : la série achat après achat (plusieurs seulement). */}
        {!modeRetraits && only === 'achats' && aVerifierRes && aVerifierRes.liste.length ? <AchatsAVerifier liste={aVerifierRes.liste} photo={(o) => orderPhoto(o) || ''}/> : null}
        {!modeRetraits && !vitrineAchats && only === 'achats' && Array.isArray(buys.items) && (()=>{ const n = (buysBase || []).filter(achatLibreSerie).length; if (n < 2) return null;
          return <button type="button" className="vrm-achats-serie" data-achats-serie={n} onClick={lancerSerieAchats}
            style={{display:'flex',alignItems:'center',gap:12,width:'100%',minHeight:56,margin:'0 0 10px',padding:'8px 14px',border:`1px solid ${C.border}`,borderRadius:12,background:C.card,color:C.text,textAlign:'left',cursor:'pointer',fontFamily:'inherit',boxSizing:'border-box'}}>
            <Icon name="link" size={18} style={{color:C.muted,flexShrink:0}}/>
            <span style={{flex:1,minWidth:0}}><span style={{display:'block',fontSize:15,fontWeight:600}}>{trj('achats.serie.titre', { n })}</span>
              <span style={{display:'block',fontSize:13,color:C.muted,marginTop:1}}>{tr('achats.serie.sous')}</span></span>
            <Icon name="chevron" size={16} style={{color:C.muted,flexShrink:0}}/>
          </button>; })()}
        {(()=>{
          // (19 nov. soir) L'ordinateur : TOUS ses achats en tableau (les mêmes, la même étape, le même ordre), Statut à compteurs.
          // (21 nov., ux-reglages, audit design n° 47) Aucun compte, aucun achat (PROUVÉ) : pas de tableau en « Lecture en cours… »
          // éternel — le Vide (« Relier un compte ») et « Achats hors plateforme » parlent seuls.
          if (tableauAchats && !modeRetraits && !achatsVidePur) {
            const cpts = [...new Set(buysBase.map((o) => (o._acc ? accNameOf(o._acc) : '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
            const depuis = { tout: null, j7: 7, j30: 30 }[filtreAchatsT.periode];
            // (1er déc., lot achats-colis — Julien : « il y a 3 Super U, ça ne suffit pas », « le transporteur n'est même pas mis »,
            // « réorganise comme les Annonces ») Chaque ligne porte le POINT EXACT (nom, rue, code postal, ville, identifiant du point
            // quand le transporteur le donne, horaires lus) — l'identité des points de « À retirer » (src/achatsColis.js
            // `pointsDesAchats`, jamais le nom seul) — et SES champs de filtre (src/filtresArticles.js). L'ordre : À retirer par point,
            // à renvoyer, en route, l'historique (`rangerAchats`). Les filtres « Filtres » réduisent la liste avec la fonction même
            // qui compte leurs options.
            const detA = detailsAchats || null;
            const lignesBrutes = buys.error && !buysBase.length ? null : !Array.isArray(buys.items) ? undefined : buysBase.filter((o) => (!filtreAchatsT.compte || (o._acc && accNameOf(o._acc) === filtreAchatsT.compte))
              && (depuis == null || ((quandCommandeVinted(o) || 0) >= Date.now() - depuis * 86400000))).map((o) => {
              const tx = String(o.transaction_id);
              const tk = trackForBuy(o); const st = achatStage(o, tk); const su = (tk && tk.suivi ? String(tk.suivi) : '') || suivisAchat(o, indexSuivisAchats)[0] || '';
              // (29 nov., lot achats-suivi) Le transporteur ÉCRIT par une source reliée PAR IDENTITÉ ; « autre » n'en est pas un.
              const e = entreeSuiviAchat(o);
              const car = transporteurDAchat([{ carrier: tk && tk.carrier }, { carrier: e && e.transporteur }, { carrier: su ? transporteurDeForme(su) : '' }]);
              const trA = car || su ? transporteurColis(car, su) : null;
              const ls = su && st.step !== 0 ? ligneSuiviAchat(o, su, car, trA, !st.retour && st.step >= 1 && st.step < 4) : null;
              const m = montantCommande(o);
              // Le POINT : le lieu LU dans l'e-mail relié par identité, complété par le suivi du transporteur du MÊME n° (Vinted Go :
              // rue + ville + identifiant du point) ou par la conversation de SA commande — jamais par un autre colis du même nom.
              const ra = relaisDe(o);
              const lieuBrut = st.step >= 2 && !st.retour ? ((tk && tk.lieu) || (ra && ra.lieu) || '') : '';
              const trLigne = su && transpMap && typeof transpMap.get === 'function' ? (transpMap.get(normaliserSuivi(su)) || null) : null;
              let lieuL = null;
              if (lieuBrut) { const cl = cleanLieu(lieuBrut); lieuL = lieuCompleteParTransporteur({ lieuNom: cl.nom || '', lieuAdresse: cl.adresse || '' }, trLigne, Date.parse((tk && (tk.emailAt || tk.receivedAt)) || '') || null); }
              const horairesL = (() => { try { const h = horairesDuPoint([tk && tk.horaires ? { horaires: tk.horaires, ms: Date.parse((tk.emailAt || tk.receivedAt) || '') } : null, trLigne && trLigne.horaires ? { horaires: trLigne.horaires, ms: Date.parse(trLigne.horairesAt || '') } : null].filter(Boolean), (c) => c.ms); return h ? (texteHoraires(h) || '') : ''; } catch (_) { return ''; } })();
              const limite = st.step === 3 && tk && /^\d{4}-\d{2}-\d{2}/.test(String(tk.limite || '')) ? String(tk.limite).slice(0, 10) : '';
              const manque = st.step === 0 || st.retour ? '' : su ? '' : st.step === 1 ? 'pas-expedie' : 'suivi-pas-lu';
              const d = detA && detA[tx] ? detA[tx] : null;
              const titre = o.title || '';
              const tailleLue = d && Array.isArray(d.tailles) && d.tailles.filter(Boolean).length === 1 ? String(d.tailles.filter(Boolean)[0]) : '';
              const tailleT = tailleLue || (() => { const t = tailleDuTitre(titre); return t ? String(t).replace('.', ',') : ''; })();
              const couleursT = (() => { try { const c = extractColors(titre); return Array.isArray(c) ? c.map((x) => (typeof x === 'string' ? x : (x && (x.nom || x.name || x.label)) || '')).filter(Boolean) : []; } catch (_) { return []; } })();
              return { cle: tx, o, tk, titre, photo: orderPhoto(o) || (photosTxAchats[tx] && photosTxAchats[tx].photo) || '',
                prix: m != null ? montant(m, { devise: o.price?.currency_code || 'EUR', centimes: 'toujours' }) : '', prixNombre: m,
                t: quandCommandeVinted(o), num: buyNumByTxn[tx] || '', compte: o._acc ? accNameOf(o._acc) : '', etape: st, statut: categorieAchat(st),
                transporteur: ls && ls.nom ? { cle: car, nom: ls.nom, logo: ls.logo } : trA && trA.cle && trA.nom ? { cle: trA.cle, nom: trA.nom, logo: <LogoTransporteur cle={trA.cle} taille={18}/> } : null,
                // (2 déc., lot achats-kops) Le code de retrait : le colis relié (e-mail), sinon SA conversation lue (`panel_colis_relais`, même
                // n° de transaction) ; le QR seulement s'il est FOURNI (lien lu, image vivante) — jamais fabriqué. L'onglet de statut, le délai.
                code: st.step === 3 ? (codeRetrait(tk && tk.code) || codeRetrait(ra && ra.code) || '') : '', limite, manque,
                qr: st.step === 3 ? ((tk && qrVivant(tk)) || (ra ? qrVivant(ra) : '') || '') : '',
                onglet: ongletAchat({ statut: categorieAchat(st), etape: st, statutVinted: o.status, tus: o.transaction_user_status }),
                arriveeMs: st.step === 3 && tk && tk.status === 'available' ? (Date.parse(tk.emailAt || tk.receivedAt || '') || null) : null,
                uid: o._acc && o._acc.vinted_user_id ? String(o._acc.vinted_user_id) : '', transpId: trLigne && trLigne.id ? String(trLigne.id) : '',
                conv: lienConv(o) || '', vendeur: (d && d.vendeur) || '',
                suivi: ls && ls.su ? { n: ls.su, lien: ls.lien || null } : null,
                _lieu: lieuL && (lieuL.lieuNom || lieuL.lieuAdresse) ? { nom: lieuL.lieuNom || '', adresse: lieuL.lieuAdresse || '', conflit: !!lieuL.lieuConflit, pointId: (trLigne && trLigne.pointId) || '', horaires: horairesL,
                  sorte: sorteRetrait({ lieu: lieuBrut, nom: lieuL.lieuNom, consigne: tk && tk.consigne, libelleTransp: (trLigne && trLigne.libelle) || '' }) } : null,
                champs: { marque: (() => { try { return extractBrand(titre) || ''; } catch (_) { return ''; } })(), taille: tailleT, couleurs: couleursT, couleurSource: couleursT.length ? 'titre' : '',
                  prix: m, vendeur: (d && d.vendeur) || '', transporteur: car || (trA && trA.cle) || '', point: '', compte: o._acc ? accNameOf(o._acc) : '', date: quandCommandeVinted(o), limite } };
            });
            // L'identité de chaque point (une fois pour la liste) ; le point de la ligne prend son nom propre, son adresse ENTIÈRE.
            const idsPoints = Array.isArray(lignesBrutes) ? pointsDesAchats(lignesBrutes.filter((l) => l._lieu).map((l) => ({ id: l.cle, nom: l._lieu.nom, adresse: l._lieu.adresse, transporteur: l.champs.transporteur, pointId: l._lieu.pointId, sorte: l._lieu.sorte }))) : null;
            const libellesPoints = new Map();
            const lignesP = Array.isArray(lignesBrutes) ? lignesBrutes.map((l) => {
              const p = idsPoints && l._lieu ? idsPoints.get(l.cle) : null;
              if (!p || p.inconnu) return l;
              const point = { cle: p.cle, nom: p.nom || p.rue || l._lieu.nom, adresse: p.adresse || l._lieu.adresse, rue: p.rue, cp: p.cp, ville: p.ville, pointId: p.pointId, horaires: l._lieu.horaires,
                consigne: l._lieu.sorte === 'consigne', conflit: l._lieu.conflit, transporteur: l.transporteur };
              libellesPoints.set(p.cle, [point.nom, [p.rue, p.cp || p.ville].filter(Boolean).join(', ')].filter(Boolean).join(' · '));   // l'adresse dans la puce : trois « Super U » ne se confondent pas
              return { ...l, point, champs: { ...l.champs, point: p.cle } };
            }) : lignesBrutes;
            const choixF = filtresAchatsArt.choix || {};
            const lignesF = Array.isArray(lignesP) ? filtrerArticles(lignesP, choixF) : lignesP;
            const lignesA = Array.isArray(lignesF) ? rangerAchats(lignesF) : lignesF;
            // « Compte » et « Statut » restent visibles ; le reste (période, marque, taille, couleur, prix, vendeur, transporteur, point)
            // vit sous « Filtres », avec un badge du nombre de filtres posés. Chaque option dit le nombre de lignes qu'elle montrerait.
            const filtresA = [
              ...(cpts.length > 1 ? [{ cle: 'compte', libelle: tr('tableau.filtre.compte'), valeur: filtreAchatsT.compte || 'tous', onChange: (v) => setFiltreAchatsT((f) => ({ ...f, compte: v === 'tous' ? '' : v })),
                options: [{ cle: 'tous', libelle: tr('tableau.tousComptes') }, ...cpts.map((x) => ({ cle: x, libelle: x }))] }] : []),
            ];
            const poserChoixF = (cle, v) => setFiltresAchatsArt((f) => { const choix = { ...(f.choix || {}) }; if (!v || choix[cle] === v) delete choix[cle]; else choix[cle] = v; const n = { ...f, choix }; ecrireChoixFiltres('achats', n); return n; });
            const libelleOption = (cle, v) => {
              if (v === VIDE_FILTRE) return tr('ac.filtre.pasLu');
              if (cle === 'prix') { const t = TRANCHES_PRIX.find((x) => x.cle === v); return t ? (t.max === Infinity ? tr('ac.prix.plus', { n: t.min }) : tr('ac.prix.entre', { a: t.min, b: t.max })) : v; }
              if (cle === 'transporteur') { const t = transporteurColis(v, ''); return (t && t.nom) || v; }
              if (cle === 'point') return libellesPoints.get(v) || v;
              return v;
            };
            const nFiltres = nombreChoisis(choixF) + (filtreAchatsT.periode !== 'tout' ? 1 : 0);
            const corpsFiltres = Array.isArray(lignesP) ? (
              <div className="ac-filtres" data-ac-filtres="">
                <div className="ac-filtre" data-ac-filtre="periode">
                  <p className="ac-filtre-titre">{tr('tableau.filtre.periode')}</p>
                  <div className="ac-puces">{[['tout', tr('tableau.filtre.toutePeriode')], ['j7', tr('tableau.filtre.jours', { n: 7 })], ['j30', tr('tableau.filtre.jours', { n: 30 })]].map(([k, lib]) => (
                    <button key={k} type="button" className="ac-puce" aria-pressed={filtreAchatsT.periode === k ? 'true' : 'false'} data-ac-puce={'periode:' + k} onClick={() => setFiltreAchatsT((f) => ({ ...f, periode: k }))}>{lib}</button>))}</div>
                </div>
                {FILTRES_ARTICLES.map((cle) => { const opts = optionsFiltre(lignesP, choixF, cle); if (!opts.length || (opts.length === 1 && opts[0].valeur === VIDE_FILTRE && !choixF[cle])) return null;
                  return <div key={cle} className="ac-filtre" data-ac-filtre={cle}>
                    <p className="ac-filtre-titre">{tr('ac.filtre.' + cle)}{cle === 'couleur' ? <span className="ac-filtre-note"> · {tr('ac.filtre.couleurTitre')}</span> : null}</p>
                    <div className="ac-puces">{opts.slice(0, 24).map((x) => (
                      <button key={x.valeur} type="button" className="ac-puce" aria-pressed={choixF[cle] === x.valeur ? 'true' : 'false'} data-ac-puce={cle + ':' + x.valeur} data-ac-n={String(x.n)} onClick={() => poserChoixF(cle, x.valeur)}>
                        <span>{libelleOption(cle, x.valeur)}</span><span className="ac-puce-n">{x.n.toLocaleString(localeCourante())}</span></button>))}</div>
                  </div>; })}
                {nFiltres ? <button type="button" className="n-tt-lien" data-ac-filtres-effacer="" onClick={() => { setFiltreAchatsT((f) => ({ ...f, periode: 'tout' })); setFiltresAchatsArt((f) => { const n = { ...f, choix: {} }; ecrireChoixFiltres('achats', n); return n; }); }}>{tr('tableau.effacerFiltres')}</button> : null}
              </div>) : null;
            const menusA = [{ cle: 'filtres', droite: true, libelle: nFiltres ? tr('ac.filtresN', { n: nFiltres }) : tr('ac.filtres'), corps: corpsFiltres, actif: nFiltres > 0, icone: <Icon name="filter" size={16}/>, attrs: { 'data-ac-filtres-n': String(nFiltres) } }];
            const ouvrirA = (l) => { const o = l.o; const numA = buyNumByTxn[String(o.transaction_id)];
              const a = attrsFicheLigne({ contexte: 'achat', site: 'vinted', cle: 'b' + String(o.transaction_id), nums: numA != null && numA !== '' ? [String(numA)] : [], photo: orderPhoto(o) || '', titre: o.title || '', prix: l.prix });
              const el = document.createElement('div'); for (const [k, v] of Object.entries(a)) el.setAttribute(k, v); const x = lireLigne(el); if (x) ouvrirLigne(x); };
            const peutRelierA = (l) => !!(l && l.o && l.etape && chezMoiDe(l.o).chez && !l.etape.retour && !achatHorsRelier(l.o, achatsHorsRelierRes) && achatDisponible(l.o, liensAchats));
            // (1er déc., Julien : « la sélection ne sert à rien ») LES ACTIONS DE LA SÉLECTION : les gestes EXISTANTS, aucune règle neuve.
            // « Relier » d'abord (LE bouton plein) : « Relier achats et ventes » s'ouvre sur le 1er achat coché, les suivants viennent
            // un par un après chaque liaison — il n'a plus qu'à toucher la vente, l'annonce ou l'article en attente.
            const actionsA = [
              { cle: 'relier', libelle: tr('ac.act.relier'), court: true, icone: 'link', pour: (l) => peutRelierA(l), aucune: tr('ac.act.relierAucune') },
              { cle: 'codes', libelle: tr('ac.act.codes'), court: true, icone: 'qr', pour: (l) => !!(l.tk && (l.code || qrVivant(l.tk))) && l.statut === 'retirer', aucune: tr('ac.act.codesAucune') },
              { cle: 'retire', libelle: tr('ac.act.retire'), court: true, icone: 'check', pour: (l) => l.statut === 'retirer' && !pickupDone[l.cle], aucune: tr('ac.act.retireAucune') },
              { cle: 'prix', libelle: tr('ac.act.prix'), court: true, icone: 'euro', juger: () => ({ ok: false, raison: tr('ac.act.prixLu') }) },
              { cle: 'vinted', libelle: tr('ac.act.vinted'), court: true, icone: 'sortir', pour: (l) => !!lienConv(l.o), juger: (c) => (c.length === 1 ? { ok: true } : { ok: false, raison: tr('ac.act.vintedUn') }), aucune: tr('ac.act.vintedAucune') },
              { cle: 'exporter', libelle: tr('ac.act.exporter'), court: true, icone: 'doc' },
              { cle: 'masquer', libelle: tr('ac.act.masquer'), court: true, icone: 'eyeOff' },
            ];
            const agirA = (cle, L) => {
              if (cle === 'relier') { const file = L.map((l) => l.cle); ouvrirGlisser({ achat: file[0] }); fileRelierA.current = file.slice(1); if (file.length > 1) toast(tr('ac.act.relierFile', { n: file.length }), 'info'); return; }
              if (cle === 'codes') { setCodesAchatsA(L.map((l) => ({ cle: l.cle, titre: l.titre, photo: l.photo, code: l.code, qr: qrVivant(l.tk), point: l.point ? [l.point.nom, l.point.adresse].filter(Boolean).join(', ') : '', limite: l.limite, tk: l.tk }))); return; }
              if (cle === 'retire') { markPickupDoneSerie(L.map((l) => l.o)); return; }
              if (cle === 'vinted') { const u = lienConv(L[0].o); if (u) window.open(u, '_blank', 'noopener'); return; }
              if (cle === 'exporter') { const csv = csvDe(['Date', 'Compte', 'Article', 'N°', 'Prix payé (€)', 'État', 'Transporteur', 'Point relais', 'N° de suivi', 'N° de transaction'],
                L.map((l) => { const o = l.o; return [o.date && Number.isFinite(new Date(o.date).getTime()) ? new Date(o.date).toLocaleDateString('fr-FR') : '', l.compte || '', o.title || '', buyNumByTxn[l.cle] ?? '', montantCommande(o).toFixed(2).replace('.', ','), (l.etape && l.etape.label) || '', (l.transporteur && l.transporteur.nom) || '', l.point ? [l.point.nom, l.point.adresse].filter(Boolean).join(', ') : '', (l.suivi && l.suivi.n) || '', l.cle]; }));
                telechargerFichier(csv, `achats-${dateLocaleISO()}.csv`, 'text/csv;charset=utf-8'); return; }
              if (cle === 'masquer') { masquerAchats(L.map((l) => l.o)); }
            };
            // (29 nov., lot achats-suivi) Les STATUTS d'achats sont ceux de la dernière lecture de « Mes commandes » par l'extension
            // (`_harvestSeen`, la date de SA capture). La plus ANCIENNE des comptes qui ont un achat en cours ; sans achat en cours, la
            // plus récente. (1er déc.) La note NOMME le compte dont la lecture est la plus ancienne : c'est là qu'il faut ouvrir Vinted.
            const uidsDe = (l) => [...new Set(l.map((o) => (o && o._acc && o._acc.vinted_user_id ? String(o._acc.vinted_user_id) : '')).filter(Boolean))];
            const luDe = (x) => { const v = Number(_harvestSeen[`${x}_orders_purchased`]); return Number.isFinite(v) && v > 0 ? v : null; };
            const lusDe = (u) => u.map(luDe).filter((x) => x != null);
            const enCoursA = buysBase.filter((o) => o && (!filtreAchatsT.compte || (o._acc && accNameOf(o._acc) === filtreAchatsT.compte)) && (o.transaction_user_status === 'waiting' || o.transaction_user_status === 'needs_action'));
            const uEnCours = uidsDe(enCoursA);
            const lusEnCours = lusDe(uEnCours), lusTous = lusDe(uidsDe(buysBase));
            const statutsLusLe = !Array.isArray(lignesA) ? achatsLusLe : lusEnCours.length ? Math.min(...lusEnCours) : lusTous.length ? Math.max(...lusTous) : achatsLusLe;
            const joursStatuts = lusEnCours.length && Number.isFinite(statutsLusLe) ? Math.floor((Date.now() - statutsLusLe) / 86400000) : 0;
            // (1er déc., Julien : « Mis à jour il y a 20 jours… aucun sens ») La date est VRAIE (la lecture de « Mes commandes »
            // la plus ancienne parmi les comptes qui ont un achat en cours, `harvestTs`) ; la note dit DE QUEL compte (le plus vieux).
            const uidVieux = joursStatuts >= 1 ? uidsDe(enCoursA).find((u) => Number(_harvestSeen[`${u}_orders_purchased`]) === statutsLusLe) : null;
            const accVieux = uidVieux ? (accounts || []).find((a) => String(a && a.vinted_user_id) === uidVieux) : null;
            const nomVieux = accVieux ? accNameOf(accVieux) : '';
            const nSansSuivi = Array.isArray(lignesA) ? lignesA.filter((l) => l.manque === 'suivi-pas-lu').length : 0;
            const hautA = joursStatuts >= 1 || nSansSuivi > 0 ? <div className="n-tt-notes" data-achats-notes="">
              {joursStatuts >= 1 ? <p className="n-tt-note" data-achats-statuts-vieux={String(joursStatuts)} data-achats-statuts-compte={nomVieux ? '1' : '0'} data-ton="geste">{nomVieux ? tr('as.statutsVieuxCompte', { n: joursStatuts, compte: nomVieux }) : tr('as.statutsVieux', { n: joursStatuts })}</p> : null}
              {nSansSuivi > 0 ? <p className="n-tt-note" data-achats-manque-phrase="suivi-pas-lu" data-n={String(nSansSuivi)}>{tr('as.phrase.suivi', { n: nSansSuivi })}</p> : null}
            </div> : null;
            // (2 déc., lot achats-kops) LA FRISE D'UN COLIS, lue à l'ouverture de « Suivi du colis » : deux lignes, projetées (§4) —
            // le suivi Vinted de SA transaction (`harvest_{uid}_suivi_{tx}`, `etapes`) et la lecture du transporteur de SON n°
            // (`transp_{transporteur}_{n°}`, `evenements`). Une lecture ratée rend `null` (« pas su »), jamais une frise vide.
            // (4 déc., audit-site-2) `frais` : « Relire maintenant » — un `signal` fait passer la lecture devant le partage des lectures
            // identiques (src/lecturesPartagees.js), sinon le toucher resservait la même réponse sans rien relire (robot chaque-bouton).
            const lireFriseA = async (l, o = {}) => {
              const frais = o && o.frais ? { signal: new AbortController().signal } : {};
              const uid = /^\d{1,20}$/.test(String(l.uid || '')) ? l.uid : '', tx = /^\d{4,20}$/.test(String(l.cle || '')) ? l.cle : '';
              const tid = /^transp_[a-z]+_[A-Z0-9]+$/.test(String(l.transpId || '')) ? l.transpId : '';
              // (4 déc., audit-site-2, robot) Aucune identité lisible (ni n° de transaction ni ligne transporteur) : rien à relire, on le DIT
              // (`aucuneSource`) — « Relire maintenant » ne s'affiche pas (avant : un bouton qui ne faisait rien).
              if (!(uid && tx) && !tid) return { vinted: [], transporteur: [], luVinted: null, luTransporteur: null, aucuneSource: true };
              const [v, t] = await Promise.all([
                uid && tx ? lireTout(`id=eq.harvest_${uid}_suivi_${tx}&select=e:data->etapes,cap:data->>capturedAt`, { strict: true, ...frais }).catch(() => null) : Promise.resolve([]),
                tid ? lireTout(`id=eq.${tid}&select=ev:data->evenements,lu:data->>lu`, { strict: true, ...frais }).catch(() => null) : Promise.resolve([]),
              ]);
              if (v == null && t == null) return null;
              const rv = Array.isArray(v) && v[0] ? v[0] : null, rt = Array.isArray(t) && t[0] ? t[0] : null;
              return { vinted: rv && Array.isArray(rv.e) ? rv.e : (v == null ? null : []), transporteur: rt && Array.isArray(rt.ev) ? rt.ev : (t == null ? null : []),
                luVinted: rv ? (Date.parse(rv.cap || '') || null) : null, luTransporteur: rt ? (Date.parse(rt.lu || '') || null) : null };
            };
            const exporterA = (L) => agirA('exporter', L);
            // (4 déc., chantier A2 — refonte Achats, Julien : « Le c est bien ») LA VITRINE : le mois, les pastilles, « À retirer » (les points
            // publiés par la section, src/achats/vitrineRetraits.js), les paires en grille. Le tableau reste derrière « Tableau détaillé ».
            if (vitrineAchats && Array.isArray(lignesP)) {
              const m0v = new Date(); m0v.setDate(1);
              const luV = Array.isArray(buys.items);
              const moisV = luV ? buysBase.filter((o) => !achatAnnule(o) && dansPeriode(o, { from: m0v, to: new Date() })) : [];
              const depV = luV ? sommeConnue(moisV, (o) => coutAchatNet(o, montantCommandeLu)) : null;   // la règle de la case « Dépensé » d'avant
              const koV = luV ? (Array.isArray(buys.failedUids) ? buys.failedUids : []).map(String).filter((u) => !acctOff(u)).length : 0;
              const partielV = !!(depV && (depV.partiel || koV > 0));
              const montantV = depV && !(partielV && !depV.total) ? montant(depV.total) : null;
              const libMois = (() => { const t = m0v.toLocaleDateString(localeCourante(), { month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); })();
              const nPaires = luV ? moisV.reduce((t, o) => t + Math.max(1, Number(nArticlesTx && nArticlesTx[String(o.transaction_id)]) || 1), 0) : null;
              const aRelierV = new Set((buysBase || []).filter(achatLibreSerie).map((o) => String(o.transaction_id)));
              return <AchatsVitrine mois={{ libelle: libMois, montant: montantV, auMoins: partielV, n: nPaires }} lignes={lignesP} aRelier={aRelierV}
                onOuvrir={ouvrirA} Photo={(src) => <PhotoVinted src={src} alt="" loading="lazy" decoding="async"/>} Icon={Icon} ordi={!!ordiAchats}/>;
            }
            return <>{vitrineAchats ? null : <button type="button" className="sb-lien vrm-achats-vers-vitrine" data-av-vitrine="" onClick={() => poserVueAchats('')} style={{ minHeight: 44 }}>{tr('av.vitrine')}</button>}<AchatsTableau lignes={lignesA} filtres={filtresA} menusPlus={menusA} actions={actionsA} onAction={agirA} total={Array.isArray(lignesP) ? lignesP.length : null} compte={filtreAchatsT.compte} majLe={statutsLusLe} haut={hautA}
              onRafraichir={() => { try { window.dispatchEvent(new Event('vrm:relire-coque')); } catch (_) {} }} onOuvrir={ouvrirA} onCode={(l) => { if (l.tk) openQrView(l.tk); }} Icon={Icon}
              peutRelier={peutRelierA} lireFrise={lireFriseA} onExporter={exporterA}
              onRelier={(l) => setRelierDepuis({ tx: String(l.o.transaction_id) })}
              lotDe={(l) => texteLotRangee(l.o)} libelleDiviser={(l) => libelleDiviser(l.o)} onDiviser={(l) => setDiviserTx(String(l.o.transaction_id))}/></>;
          }
          const tranche = achatsGroupees ? achatsGroupees.entrees : achatsAffiches.slice(0, achatsMax);
          const cptes = achatsGroupees ? [] : [...new Set(tranche.map(({o})=>o._acc?String(o._acc.vinted_user_id):'').filter(Boolean))];
          const unCompte = cptes.length===1 ? (tranche.find(({o})=>o._acc)||{}).o._acc : null;
          return (<>
        {unCompte && tranche.length>1 && <div className="vrm-buy-compte" style={{color:C.muted}}>{tr('achats.tous')} <AcctTag acc={unCompte} name={accNameOf(unCompte)}/></div>}
        {/* (14 nov., refonte Achats — AJOUT 3) « Sélectionner » vit dans la barre des étapes (une icône), plus sur sa ligne. */}
        <BarreSerie serie={serieAchats} actions={actionsSerieAchats()} rendreIcone={iconeApp}/>
        <div className="vrm-buy-list" style={{background:C.card,border:tranche.length?`1px solid ${C.border}`:'none'}}>
          <ParPaquets items={tranche} rendre={(x,i)=>{
            if (achatsGroupees && x.ligne === undefined) return x.sansDate != null ? <LigneSansDate key={'gc-sd-' + i} n={x.sansDate}/> : teteGroupe(x, i, 'achat');
            const {o,tk,st} = achatsGroupees ? x.ligne : x;
            const cancelled = st.step===0 && st.nonRetire !== 'retourne';   // (30 nov.) « Retourné · remboursement en attente » n'est pas éteint : de l'argent est attendu
            const suivi = tk && tk.suivi ? String(tk.suivi) : '';
            const rc = receiptFor(o);
            const numA = buyNumByTxn[String(o.transaction_id)];
            // (14 nov., proposition 62) Toucher l'achat ouvre LA fiche de la paire qu'il a payée (le N° relié par
            // SON n° de transaction, `buyNumByTxn`) ; sans N° relié, la fiche de l'achat seul (« pas de paire »).
            const flAchat = attrsFicheLigne({ contexte: 'achat', site: 'vinted', cle: 'b' + String(o.transaction_id), nums: numA != null && numA !== '' ? [String(numA)] : [], photo: orderPhoto(o) || '', titre: o.title || '', prix: montant(montantCommande(o), { devise: o.price?.currency_code || 'EUR' }) || '' });
            return (
            <React.Fragment key={o.transaction_id}>
            {!achatsGroupees && i === achatsSansDate.i ? <LigneSansDate n={achatsSansDate.n}/> : null}
            <div {...serieAchats.ligne(String(o.transaction_id))} {...flAchat} className="vrm-buy-row" data-cible={attrCible(['achat',String(o.transaction_id)])} data-achat-tx={String(o.transaction_id)} data-ordre-t={tsCommande(o) || ''} style={{opacity:cancelled?0.55:1,...(estFloute(o)?STYLE_FLOU:null),...(achatMenu!=null&&achatMenu===String(o.transaction_id||'')?{zIndex:42}:null)}}>{/* (8 nov.) la ligne dont le menu ⋯ est ouvert passe AU-DESSUS des suivantes : une ligne pressée (:active, scale) ou atténuée (opacité) devient un contexte d'empilement, et la ligne suivante recouvrait son menu (banc recu-achat) */}
              <div className="vrm-buy-ph" style={{background:C.card2||C.bg}}>
                <CaseSerie serie={serieAchats} cle={String(o.transaction_id)} etiquette={o.title} surPhoto/>
                {/* (29 nov., achats-suivi) Sans photo sur la commande : celle de SA transaction (même n°, une identité). */}
                {(()=>{ const u = orderPhoto(o) || (photosTxAchats[String(o.transaction_id)] && photosTxAchats[String(o.transaction_id)].photo) || ''; return u&&!achatPhKo.has(u)?<PhotoVinted src={u} alt="" loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover'}} onError={()=>{ setAchatPhKo(s=>{ if(s.has(u)) return s; const n=new Set(s); n.add(u); return n; }); }}/>:<Icon name="image" size={20} style={{color:C.muted,opacity:.55}}/>; })()}
              </div>
              <div className="vrm-buy-main">
                <div className="vrm-buy-title" style={{color:C.text}} title={o.title}>{o.title}</div>
                {/* (10 nov., lot AN) Une rangée DA6 : titre · sous-ligne (compte, date, depuis, N°) · une rangée de
                    pastilles (l'état, le reçu, la facture jointe). L'état n'est plus un point de couleur. */}
                {/* (23 nov., capture de Julien : « 12 nov. · · Relais », « 13 nov.   ·  N°247 ») La sous-ligne se construit des
                    seuls morceaux présents, un séparateur unique entre eux (`data-sep="js"` éteint les séparateurs dessinés en CSS). */}
                <div className="vrm-buy-meta" data-sep="js" style={{color:C.muted}}>
                  {/* (26 nov., capture de Julien : « ici c'est pas beau ») L'état en MOT, premier de la sous-ligne — plus une pilule seule sur sa ligne. */}
                  <span className="vrm-buy-statut" data-achat-etat={cancelled?'annule':(st.retour||st.step===3)?'geste':'neutre'}><i style={{background:st.color}}/>{st.label}</span>
                  {/* (5 nov., revue 2.16) Achats : le compte en mots, sans pastille de couleur (hors palette). */}
                  {!unCompte && !achatsGroupees && <AcctTag acc={o._acc} name={accNameOf(o._acc)} pastille={false}/>}
                  <span style={{whiteSpace:'nowrap'}}>{o.date?dateFr(o.date, new Date(o.date).getFullYear()===new Date().getFullYear() ? {day:'numeric',month:'short'} : {day:'numeric',month:'short',year:'numeric'}):''}
                  {/* DEPUIS COMBIEN DE TEMPS : « dois-je m'inquiéter ? ». Au-delà de
                      trois semaines, en rouge — le moment de relancer le vendeur. */}
                  {/* (6 nov., onglets A) AU RELAIS, ce qui compte est le temps passé AU RELAIS (le point le
                      renvoie au bout de quelques jours), pas l'âge de la commande — et « relance le vendeur »
                      n'a pas de sens pour un colis qui attend au point. Sur sa base : « 16 oct. · depuis 20 j »
                      pour un colis arrivé le 28 oct. L'arrivée est celle LUE dans l'e-mail du colis
                      (`arriveLe`, relié par identité) ; pas lue ⇒ rien d'écrit. */}
                  {!cancelled && !st.retour && st.step===3 && (()=>{ const a=Date.parse((tk&&tk.arriveLe)||''); if(!Number.isFinite(a)) return null; const j=Math.max(0,Math.floor((Date.now()-a)/86400000)); return <span data-achat-au-relais={j} style={{fontWeight:400,color:C.muted,whiteSpace:'normal'}}> {tr('achats.relais')} {j===0?tr('achats.depuisAujourdHui'):tr('achats.depuis', { j: String(j) })}</span>; })()}
                  {!cancelled && !st.retour && st.step>=1 && st.step<3 && (()=>{ const t=tsCommande(o); if(!t) return null; const j=Math.floor((Date.now()-t)/86400000); if(j<2) return null; const tard=j>ACHAT_RETARD_J; return <span style={{fontWeight:tard?700:500,color:tard?C.warn:C.muted,whiteSpace:'normal'}}> {tr('achats.depuis2')} {j} j{tard?tr('achats.relanceVendeur'):''}</span>; })()}</span>
                  {/* (29 nov., achats-suivi) Le point LU (e-mail relié par identité) dès qu'il est en route vers lui, puis où il a été retiré. */}
                  {tk && tk.lieu && st.step>=2 && !st.retour && !cancelled && <span style={{color:st.step===3?C.text:C.muted}} title={tk.lieu} data-achat-point="">{(nomRelaisPropre(cleanLieu(tk.lieu).nom) || cleanLieu(tk.lieu).nom || tk.lieu)}</span>}
                  {numA!=null && <span title={tr('achats.numeroArticleLien')} style={{fontWeight:600,color:C.text}}>N°{numA}</span>}
                  {o._fromEmail && <span title={tr('achats.reconstitueeDepuisEmail')} style={{fontSize:11,fontWeight:600,color:C.muted,border:`1px solid ${C.border}`,borderRadius:12,padding:'0 6px'}}>{tr('achats.email')}</span>}
                </div>
                {/* (29 oct.) « LES FACTURES SI TU LES REÇOIS PAR MAIL » (Julien) : le
                    reçu que Vinted envoie par email, relié à CET achat par son n°
                    de transaction (une identité, jamais le titre, §5). Visible sur
                    la ligne — il n'était que dans le menu ⋯. Son contenu (et un
                    PDF joint) ne se lit qu'au clic. */}
                {/* (26 nov.) La rangée des pastilles n'existe que si elle porte quelque chose (lot, reçu, facture). */}
                {((!cancelled && texteLotRangee(o)) || rc || (facturesAchat.factures && facturesAchat.factures[cleFacture('tx', o.transaction_id)])) ? <div className="vrm-buy-pastilles">
                  {/* (22 nov., lot achats-lot) Un lot PROUVÉ par SA transaction, peut-être un lot (le titre), ou un achat DIVISÉ (ses N°) :
                      l'étiquette se touche et ouvre « Diviser cet achat » (un toucher). Jamais affirmé par le titre seul. */}
                  {!cancelled && (()=>{ const tl = texteLotRangee(o); if (!tl) return null; const l = lotDeRangee(o);
                    // Court sur la rangée (le titre, le compte et la date gardent leur place) ; la phrase entière en `title` et dans la feuille.
                    const court = l.etat === 'divise' ? tr('lotachat.chipDivise', { n: l.n }) : l.etat === 'prouve' ? tr('lotachat.chipLot', { n: l.n }) : tr('lotachat.chipPeutEtre');
                    return <button type="button" className="vrm-lien-action vrm-buy-chip" data-achat-lot={l.etat} data-achat-lot-n={l.n != null ? String(l.n) : ''}
                      onClick={(e)=>{ e.stopPropagation(); setDiviserTx(String(o.transaction_id)); }} title={tl + ' · ' + libelleDiviser(o)} aria-label={tl + ' · ' + libelleDiviser(o)}>{court}</button>; })()}
                  {rc && (
                    <span className="vrm-buy-facture">
                      <button type="button" className="vrm-lien-action vrm-buy-chip" data-achat-facture={rc._pdf || rc.pdfB64 ? 'pdf' : 'email'} data-achat-facture-tx={String(txRecuAchat(rc))}
                        onClick={()=>setReceiptView(rc)} title={tr('achats.ouvrirRecuAchat')}>
                        <Icon name="receipt" size={13} style={{flexShrink:0}}/>{NOM_RECU_ACHAT}
                      </button>
                    </span>
                  )}
                  {(()=>{ const cf = cleFacture('tx', o.transaction_id); const fa = facturesAchat.factures && facturesAchat.factures[cf];
                    return fa ? <PastilleFacture cle={cf} f={fa} onOuvrir={facturesAchat.ouvrir} enCours={facturesAchat.enCours===cf} Icon={Icon}/> : null; })()}
                </div> : null}
                {/* (24 oct.) Ce que dit le transporteur, par le n° de CET achat.
                    (11 nov., soir — capture de Julien en production : « le logo prend toute la page, c'est moche […]
                    mettre le numéro de suivi à côté de chaque achat ») UNE ligne compacte, sur CHAQUE achat qui a un
                    n° PROUVÉ (Payé, en route, livré…) : logo 18 px · transporteur · n° copiable ↗ · statut court ·
                    « il y a … » ; la phrase exacte du transporteur (`LigneTransporteur`) en dépliant. Plus de puce grise
                    pleine largeur. L'incohérence prouvée (ambre) seulement en route (au relais ⇒ « À retirer »). */}
                {!cancelled && (()=>{ const su = suivi || suivisAchat(o, indexSuivisAchats)[0]; const e = entreeSuiviAchat(o);
                  // (29 nov., achats-suivi) Sans n° : le transporteur NOMMÉ par une source reliée par identité (jamais « autre », l'e-mail de Vinted).
                  if (!su) { const c0 = (tk && tk.carrier && tk.carrier !== 'autre' ? tk.carrier : '') || (e && e.transporteur) || ''; const t0 = c0 ? transporteurColis(c0, '') : null;
                    return t0 && t0.cle && t0.nom ? <div className="vrm-buy-transp" data-achat-transporteur={cleStatTransporteur(t0)} style={{display:'flex',alignItems:'center',gap:6,fontSize:13,color:C.muted}}><LogoTransporteur cle={t0.cle} taille={18}/><span>{t0.nom}</span></div> : null; }
                  const car = (tk && tk.carrier) || (e && e.transporteur) || transporteurDeForme(su) || '';
                  const trA = transporteurColis((tk && tk.carrier) || (e && e.transporteur) || '', su);
                  const enCours = !st.retour && st.step>=1 && st.step<4;
                  const ls = ligneSuiviAchat(o, su, car, trA, enCours); if (!ls) return null;
                  return <div className="vrm-buy-transp" data-achat-transporteur={cleStatTransporteur(trA)}>
                    <LigneSuivi C={C} cle={'a:' + o.transaction_id} suivi={ls.su} logo={ls.logo} nom={ls.nom} lien={ls.lien} court={ls.court} quand={ls.quand}
                      source={ls.source} etat={ls.etat} incoherences={ls.inc} toast={toast}
                      detail={<LigneTransporteur transp={transpMap} suivi={su} carrier={car} style={{marginTop:0}}/>}/>
                  </div>; })()}
                {/* ⚠️ LITIGE / RETOUR : il doit RENVOYER la paire, et générer le
                    bordereau de retour. VRM ne le crée PAS à sa place : la route
                    qui GÉNÈRE un retour n'a jamais été observée (§4.10), et agir
                    tout seul sur un compte en litige est le pire endroit (§3 —
                    un trafic inhabituel rend un blocage définitif). On l'amène en
                    UN tap sur la commande Vinted, où Vinted fabrique l'étiquette,
                    et on dit clairement ce que VRM fait et ne fait pas. Le lien
                    de commande est celui déjà utilisé par le bouton bordereau. */}
                {st.retour && (
                  <div className="vrm-buy-retour">
                    <Bouton variante="secondaire" href={`https://www.vinted.fr/member/transactions/${encodeURIComponent(o.transaction_id)}`} target="_blank" rel="noreferrer">{tr('achats.bordereauRetour')}</Bouton>
                    <div style={{fontSize:12,color:C.muted,marginTop:4,lineHeight:1.4}}>{tr('achats.litigeEtiquetteRetour')}</div>
                  </div>
                )}
              </div>
              {/* Prix à deux décimales et une virgule (jamais « 21.0 € » brut). */}
              <div className="vrm-buy-price" style={{color:C.text}}>{montant(montantCommande(o), { devise: o.price?.currency_code || 'EUR', centimes: 'toujours' })}</div>
              {/* Actions rapides : suivre · code en accès direct ; le reste dans un
                  menu « … » (attestations, étiquette SKU, note interne, masquer). */}
              {(() => {
                const tid = String(o.transaction_id || '');
                const note = achatNotes[tid] || '';
                const rembourse = /annul|rembours|refus|retour|cancel|refund/i.test(String(o.status || '') + ' ' + String((o.status_title||'')));
                // FICHE À L'ARRIVÉE (G11) : quand la paire achetée ARRIVE (à
                // retirer / reçue), elle est prête à remettre en vente. Le seul
                // pont honnête vers la revente est de reporter le PRIX PAYÉ vers
                // le numérotage (G1 le redemande à ce moment-là). On ne relie
                // RIEN automatiquement (§5) : il la renumérote/rephotographie.
                const arrive = st.step>=3 && !cancelled && !st.retour;
                const prixPaye = montantCommande(o).toFixed(2).replace('.',',');
                const peutSuivre = !!(suivi && (st.step===2||st.step===3));
                const peutCode = !!(st.step===3 && tk && (qrImage(tk)||codeRetrait(tk.code)));
                const item = { display:'flex',alignItems:'center',gap:10,width:'100%',textAlign:'left',border:'none',background:'transparent',color:C.text,fontSize:15,fontWeight:600,padding:'0 14px',minHeight:44,cursor:'pointer',fontFamily:'inherit',textDecoration:'none',boxSizing:'border-box' };
                const close = () => setAchatMenu(null);
                const itemsMenu = (<>
                    {/* (17 nov., Julien : « quand je fais les trois petits points, ça ne me propose pas de relier ») Un achat LIBRE
                        (pas annulé, ni en retour / litige, ni relié) : « Relier à une vente / annonce » ouvre le mode Relier, cet achat
                        déjà choisi (bandeau fixe) — un toucher sur la vente ou l'annonce, puis « Oui ». */}
                    {/* (21 nov., lot relier-code) La MÊME feuille que « Lier à un achat », vue depuis l'achat (LierArticleGrille) ; un LOT pas encore
                        complet reste proposé jusqu'à son nombre (`achatDisponible`). */}
                    {!cancelled && chezMoiDe(o).chez && (((numA == null || numA === '') && !linkedBuyIds.has(String(o.transaction_id))) || (lotDe(o).lot && achatDisponible(o, liensAchats))) && !achatHorsRelier(o, achatsHorsRelierRes) ? <button type="button" role="menuitem" data-achat-relier={tid} style={item} onClick={()=>{ close(); setRelierDepuis({ tx: String(o.transaction_id) }); }}><Icon name="link" size={15} style={{color:C.muted}}/>{tr('achats.relierA')}</button> : null}
                    {/* (22 nov., lot achats-lot) « Diviser cet achat » : un lot prouvé (« Diviser en 3 »), ou n'importe quel achat simple. */}
                    {!cancelled && <button type="button" role="menuitem" data-achat-diviser={tid} style={item} onClick={()=>{ close(); setDiviserTx(tid); }}><Icon name="grid" size={15} style={{color:C.muted}}/>{libelleDiviser(o)}</button>}
                    {peutCode && <button type="button" role="menuitem" className="vrm-buy-menu-tel" style={item} onClick={()=>{ close(); openQrView(tk); }}><Icon name="key" size={15} style={{color:C.muted}}/>{tr('achats.codeRetrait')}</button>}
                    {peutSuivre && <a role="menuitem" className="vrm-buy-menu-tel" href={trackUrl(tk.carrier||'', suivi)} target="_blank" rel="noreferrer" style={item} onClick={close}><Icon name="truck" size={15} style={{color:C.muted}}/>{tr('achats.suivreColis2')}</a>}
                    {arrive && <button type="button" role="menuitem" data-copier-prix={prixPaye} style={item} onClick={async ()=>{ close(); try { await navigator.clipboard.writeText(prixPaye); toast(tr('achats.prixPayeCopie', { prixPaye: String(prixPaye) })); } catch(_) { toast(tr('suivi.journal.pasCopie'),'error'); } }}><Icon name="cash" size={15} style={{color:C.muted}}/>{tr('achats.copierPrixPaye')}</button>}
                    <button type="button" role="menuitem" style={item} onClick={()=>{ close(); setNoteEdit({tid,title:o.title,val:note}); }}><Icon name="doc" size={15} style={{color:C.muted}}/>{note?tr('achats.modifierNoteInterne'):tr('achats.ajouterNoteInterne')}</button>
                    {/* (11 nov.) « Me le rappeler » : par le n° de transaction de l'achat (§5). */}
                    <BoutonRappel variante="menu" style={item} avant={close} cible={{ sorte: 'achat', tx: String(o.transaction_id || ''), num: numA || '', plat: 'vinted' }} libelle={numA ? `N°${numA} · ${o.title || ''}` : (o.title || '')}/>
                    <button type="button" role="menuitem" style={item} onClick={()=>{ close(); if(rc){ setReceiptView(rc); } else generateAchatJustificatif(o,{ account:accNameOf(o._acc), regime:load('vinted_regime','micro'), numero:numA||'' }); }}><Icon name="receipt" size={15} style={{color:C.muted}}/>{rc?NOM_RECU_ACHAT:tr('achats.attestationAchat')}</button>
                    {rembourse && <button type="button" role="menuitem" style={item} onClick={()=>{ close(); generateRemboursementAttestation(o,{ account:accNameOf(o._acc) }); }}><Icon name="receipt" size={15} style={{color:C.muted}}/>{tr('achats.attestationRemboursement')}</button>}
                    {(()=>{ const cf = cleFacture('tx', o.transaction_id); if (!cf) return null; const a = !!(facturesAchat.factures && facturesAchat.factures[cf]);
                      return <button type="button" role="menuitem" data-achat-joindre-facture={tid} style={item} onClick={()=>{ close(); facturesAchat.choisir(cf); }}><Icon name="doc" size={15} style={{color:C.muted}}/>{a?tr('achats.remplacerFacture'):tr('achats.joindreFacture')}</button>; })()}
                    {modeleSur('', o.title||'') && <button type="button" role="menuitem" data-achat-revente={tid} style={item} onClick={()=>{ close(); setReventeVue({ titre: String(o.title||'') }); }}><Icon name="chart" size={15} style={{color:C.muted}}/>{tr('achats.revenduCombien')}</button>}
                    {numA && <button type="button" role="menuitem" style={item} onClick={()=>{ close(); generateEtiquetteSku(numA,{ title:o.title, transaction_id:o.transaction_id }); }}><Icon name="tag" size={15} style={{color:C.muted}}/>{tr('achats.etiquette')}{numA}</button>}
                    <div style={{height:1,background:C.border,margin:'4px 0'}}/>
                    <button type="button" role="menuitem" data-achat-masquer={tid} style={{...item,color:C.muted}} onClick={()=>{ close(); masquerAchat(o); }}><Icon name="eyeOff" size={15} style={{color:C.muted}}/>{tr('achats.masquerAchat')}</button>
                </>);
                return (
              <div className="vrm-buy-act">
                {note && <button className="vrm-icon-control vrm-buy-quick" type="button" onClick={()=>setNoteEdit({tid,title:o.title,val:note})} title={tr('achats.note', { note: String(note) })} aria-label={tr('achats.noteInterne')} style={{color:C.accentTexte}}><Icon name="doc" size={15}/></button>}
                {peutSuivre && (
                  <a className="vrm-buy-quick" href={trackUrl(tk.carrier||'', suivi)} target="_blank" rel="noreferrer" title={tr('achats.suivreColis', { carrierName: String(carrierName(tk.carrier)), suivi: String(suivi) })} aria-label={tr('achats.suivreColis2')} style={{color:C.muted}}><Icon name="truck" size={16}/></a>
                )}
                {peutCode && (
                  <Natif.BoutonIcone libelle={tr('achats.codeRetrait')} icone={<Icon name="key" size={20}/>} className="vrm-buy-quick" onClick={()=>openQrView(tk)}/>
                )}
                <Natif.BoutonIcone libelle={tr('achats.plusActionsAchat')} icone={<Icon name="more" size={20}/>} actif={achatMenu===tid} className="vrm-buy-more" onClick={()=>setAchatMenu(m=>m===tid?null:tid)} attrs={{'aria-haspopup':'menu',title:tr('achats.codeRetraitSuivi')}}/>
                {achatMenu===tid && (<>
                  {/* (23 nov., robot chaque-bouton) Le geste retour (et Échap) referme le menu, sans quitter Achats. */}
                  <FermeAuRetour fermer={close}/>
                  {/* (23 nov., capture iPhone de Julien : le menu flottait sur la liste et passait sous la barre d'onglets) Au
                      téléphone, une FEUILLE d'actions qui monte du bas (portail) ; à l'ordinateur, le menu d'avant. */}
                  {!ordiCompta ? <Natif.Feuille ouverte onFermer={close} titre={o.title || tr('achats.plusActionsAchat')} attrs={{ 'data-achat-feuille': tid }}>
                    <div role="menu" className="vrm-buy-menu-feuille" data-achat-menu-feuille={tid}>{itemsMenu}</div>
                  </Natif.Feuille> : <>
                  <div onClick={close} style={{position:'fixed',inset:0,zIndex:40}}/>
                  {/* (23 nov., robot chaque-bouton) Ouvert sur un achat bas dans l'écran, le menu passait SOUS la barre d'onglets
                      (« Diviser », « Copier le prix »… invisibles) : à l'ouverture, l'écran défile juste assez pour le montrer. */}
                  <div role="menu" className="vrm-buy-menu" ref={(el)=>{ if(!el || el.dataset.vu) return; el.dataset.vu='1'; requestAnimationFrame(()=>{ try { const r=el.getBoundingClientRect(); const barre=document.querySelector('.n-onglets,[data-n-onglets]'); const bas=barre && barre.getClientRects().length ? barre.getBoundingClientRect().top - 8 : window.innerHeight - 8; if (r.bottom > bas) { el.style.scrollMarginBottom = Math.max(0, Math.round(window.innerHeight - bas)) + 'px'; el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } catch (_) {} }); }} style={{background:C.card,border:`1px solid ${C.border}`,boxShadow:C.shadowLg||'0 8px 24px rgba(0,0,0,.18)'}}>
                    {itemsMenu}
                  </div>
                  </>}
                </>)}
                {/* (14 nov., proposition 62) Les MÊMES gestes, dans « Actions » de la fiche ouverte depuis cet achat. */}
                <DansFiche cle={flAchat['data-fiche-ligne']} seulementFiche>
                  <div className="vrm-buy-menu-items" data-achat-actions-fiche={tid}>
                    {itemsMenu}
                  </div>
                </DansFiche>
              </div>
                );
              })()}
            </div>
            {/* (15 nov., liaison) Dans l'autre sens : un achat sans article relié ⇒ L'ARTICLE PROPOSÉ (src/liaisonAchat.js,
                la même affectation qu'Annonces → « Sans achat relié ») ; SON toucher relie, « Ce n'est pas lui » le range. */}
            {!cancelled && (numA == null || numA === '') && liaison && liaison.parAchat && liaison.parAchat[String(o.transaction_id)] ? (() => {
              const lp = liaison.parAchat[String(o.transaction_id)][0]; const art = articlesLiaison.get(lp.key);
              return art ? <PropositionAchat p={lp} art={art} onRelier={() => (art.genre === 'vente' ? relierAchatVente(art, o) : relierAchatAnnonce(art.item, o))} onRefus={() => refuserLiaison(lp.key, String(o.transaction_id))}/> : null;
            })() : null}
            </React.Fragment>
          );}}/>
        </div>
          </>); })()}
        {/* ⚠️ MÊME RÈGLE QUE LES VENTES : on dessine une tranche, le bouton
            porte le TOTAL, rien n'est caché. Mesuré : l'onglet « Tous »
            faisait 72 880 px sur iPhone — quatre-vingt-six écrans. */}
        {/* (4 déc. soir, A2) Sous la vitrine d'Achats, ce « Voir plus » paginait une liste qui n'est pas montrée (la vitrine a le sien). */}
        {vitrineAchats ? null : achatsGroupees ? (achatsGroupees.nets > achatsGroupees.netsDessinees && (
          <Bouton variante="secondaire" plein data-groupe-suite-nettes={achatsGroupees.nets - achatsGroupees.netsDessinees} onClick={()=>setAchatsMax(n=>n+120)} style={{marginTop:10}}>
            {achatsGroupees.nets - achatsGroupees.netsDessinees <= 120 ? tr('achats.voirDerniers', { x: String(achatsGroupees.nets - achatsGroupees.netsDessinees) }) : tr('achats.voirPlus')} — {achatsGroupees.netsDessinees} {tr('achats.affiches')} {achatsGroupees.nets.toLocaleString('fr-FR')}
          </Bouton>)) : <>
        {achatsAffiches.length > achatsMax && (
          <Bouton variante="secondaire" plein onClick={()=>setAchatsMax(n=>n+120)} style={{marginTop:10}}>
            {achatsAffiches.length - achatsMax <= 120 ? tr('achats.voirDerniers', { x: String(achatsAffiches.length - achatsMax) }) : tr('achats.voirPlus')} — {achatsMax} {tr('achats.affiches')} {achatsAffiches.length.toLocaleString('fr-FR')}
          </Bouton>
        )}
        </>}
        {/* (14 nov., refonte Achats — AJOUT 3 de Julien : « la liste d'abord ») « Achetés, pas en ligne » et « Achats hors
            plateforme » (avec « + Ajouter ») passent SOUS la liste : les mêmes blocs, les mêmes gestes, la liste arrive
            sur le premier écran. */}
        <div className="vrm-achats-apres-liste" data-achats-apres-liste="">
        {/* (11 nov., lot pas-en-ligne) « Achetés, pas en ligne » : l'entrée de la liste sur l'écran Achats,
            seulement quand il y a quelque chose (prouvé ou à confirmer). Le nombre écrit est le PROUVÉ. */}
        {!modeRetraits && pasEnLigneJ && (pasEnLigneJ.liste.length || pasEnLigneJ.aConfirmer.length) ? (
          <button type="button" className="vrm-pel-entree" data-pel-entree={String(pasEnLigneJ.liste.length)} onClick={() => setFeuillePasEnLigne(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 52, padding: '8px 14px', marginBottom: 12, border: `1px solid ${C.border}`, borderRadius: 12, background: C.card, color: C.text, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' }}>
            <Icon name="box" size={18} style={{ color: C.muted, flexShrink: 0 }}/>
            <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600 }}>{tr('pasEnLigne.titre')}</span>
            {/* (1er déc.) Le PROUVÉ seul, « au moins » s'il y a un doute, « — » si rien n'est prouvé (jamais « 2 001 à confirmer »). */}
            <span data-pel-entree-nombre="" style={{ fontSize: 13, color: C.muted, whiteSpace: 'nowrap' }}>{texteNombrePasEnLigne(pasEnLigneJ)} ›</span>
          </button>
        ) : null}
        {curSub === 'achats' && feuillePasEnLigne ? (
          <SheetShell titre={tr('pasEnLigne.titre')} sousTitre={tr('pasEnLigne.sousTitre')} onClose={() => setFeuillePasEnLigne(false)} maxWidth={620} data-feuille-pas-en-ligne="">
            {detailPasEnLigne}
          </SheetShell>
        ) : null}
        {curSub === 'achats' ? feuilleCreerPel : null}
        {!modeRetraits && <AchatsHorsPlateforme achats={offBuys} ouvert={offSecOpen} onBasculer={setOffSecOpen} facture={facturesAchat} importer={importAchats}
          onAjouter={addOffBuy} onModifier={updOffBuy} onSupprimer={delOffBuy}
          paires={annBase.filter(it=>String((numeros[it.id]||{}).numero||'').trim()).map(it=>({ id: it.id, num: String((numeros[it.id]||{}).numero), title: it.title||'' })).sort((a,b)=>String(a.num).localeCompare(String(b.num),'fr',{numeric:true}))}
          prochainNumero={horsLigneVue ? null : nextNumero} onReserverNumero={recordUsed} horsLigne={horsLigneVue} garderPhotoHorsLigne={garderPhotoHorsLigne}
          lot={horsLigneVue ? null : { creer: (d) => creerGrosLot(d, { vinted_offvinted_buys: setOffBuys, vinted_buyprice_by_num: setBuyByNum }), moiMeme: numeroEcritActif(), apercu: apercuNumerosLot, cases: casesLotApercu, cleNum }}
          stock={Array.isArray(listings.items)&&!listings.error?stockPourModele:null}
          chargerStock={()=>{ if (accounts.length && listings.items===null && !listings.loading) loadListings(false, true); }}
          onPrixParNumero={(nm,pr)=>setBuyByNum(prev=>{ const u={...prev,[nm]:pr}; save('vinted_buyprice_by_num',u); return u; })}/>}
        </div>
        {/* (11 nov.) Où acheter ce qui se revend le mieux : la carte lit la publication faite plus haut
            (`publierMeilleures`), la même qu'Argent → Statistiques. (Intégration colis, demande g) APRÈS la liste :
            posée avant, elle repoussait les achats et leurs colis (689 ⇒ 973 px sur ordinateur). */}
        {dansPlateforme && !modeRetraits && !baseKO && !achatsVidePur && <div className="vrm-achats-sources" data-achats-sources="" style={{ margin: '32px 0 0' }}><MeilleuresSources owner={AUTH.user?.id || ''} Retour={FermeAuRetour} ici="achats"/></div>}
        {/* (14 nov., lot messages-achats-plus) Même annonce achetée deux fois (131), carnet des vendeurs (125),
            liste de recherche (111) : sous la liste, comme les sources (la liste d'abord). */}
        {dansPlateforme && !modeRetraits && !baseKO && <div className="vrm-pour-acheter-bloc" style={{ margin: '0 16px' }}><AchatsPlus achats={buysBase} carte={carteAchetees} achatParTx={achatParTxPlus}
          nomCompte={(u) => { const a = (accounts || []).find((x) => String(x.vinted_user_id) === String(u)); return a ? accNameOf(a) : ''; }}
          lireVendeurs={lireVendeursAchats} lireBilan={() => lireMeilleures(AUTH.user?.id || '')} estAnnule={achatAnnule}
          montant={(o) => { const d = o && o.price && o.price.currency_code; return d && d !== 'EUR' ? null : montantCommandeLu(o); }}
          liste={listeRecherche} onChangerListe={changerListeRecherche} extEtat={extSait('rechercheachat')} extVersion={EXT_CAPACITES.rechercheachat.replace(/\.0$/, '')}/></div>}
        {/* (26 oct.) Les reçus par email sont une archive, pas le geste du jour :
            sous la liste, plus en tête (une carte « · 0 » poussait les colis vers le bas). */}
        {/* (31 oct., soir) Les reçus d'achat : sur « Achats », pas sur « Colis à retirer ». */}
        {!modeRetraits && !(achatsVidePur && !(Array.isArray(recusAchat) && recusAchat.length)) && <div className="vrm-achats-recus-bas"><RecusEmail recus={recusAchat} autres={nonRecusAchat} relies={recusRelies && { ...recusRelies, nomsKo: recusRelies.ko.map((u) => { const a = (accounts || []).find((x) => String(x.vinted_user_id) === u); return a ? accNameOf(a) : `#${u}`; }) }} nom={NOM_RECU_ACHAT} onOuvrir={r=>setReceiptView(r)} onActualiser={()=>{setAchEmails(undefined);fetchEmailAchats().then(setAchEmails);}}/></div>}
      </div>)}
{/* ⟦← rendu #achats-achats fin⟧ */}</>);
}
