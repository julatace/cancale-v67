// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { ModaleAccessible } from '../natif/modaleAccessible.js';   // (28 nov., boutons-donnees-2 — audit a11y O1) les fenêtres faites main : role=dialog, focus piégé, Échap
import { observerTaille } from '../tailleObservee.js';
import { messageErreurPdf } from '../erreurLisible.js';   // (7 déc., revue n° 61) jamais l'anglais de pdf-lib dans un toast
import { quandLectureLbc } from '../enLigneLbc.js';
import { useEssentiel } from '../AttenteEcran.jsx';
import { unParArticle, planchesCases, planchesRangees } from '../stockRegles.js';
// (15 nov., étagères) Meubles libres (forme, taille, couleurs, ordre) et LA RÈGLE DES PILES : une règle pure, partagée
// avec la sortie automatique, « Enlever du stock », « Vendu ailleurs » et « Où ranger » (src/stockEtageres.js).
import { reglagesDe, avecReglages } from '../etageres/reglages.js';   // (20 nov.) « Personnaliser » : le style (affichage) du meuble
import { placerMeuble, tasserApres, opsSortieCases, ordonner, deplacerMeuble, couleurCase, colonnesEnPile, typeDe, TYPES, TYPES_ORDRE, COULEURS, COLS_MAX, RANGEES_MAX, peindre, couleursDans } from '../stockEtageres.js';
import { phraseDescentes, listeNumeros, descentesDesOps } from '../etageresTextes.js';
import { appliquerReglage, meubleNeuf, dupliquerMeuble as copieMeuble, meubleRegle, placeDe } from '../stockPlaces.js';
import { placeSeule } from '../stockV2/placeMots.js';   // (29 déc., revue stock) la place dite comme le plan   // (4 déc., stock-simple) tout personnalisable
import { annuaireLbc, nomPlateforme } from '../plateformes.js';
import { MarqueSite, EtatSite } from '../plateformes/MarqueSite.jsx';   // (15 nov.) les logos des sites où la paire est en ligne, sur sa case ; (15 déc.) la marque unique, l'état dit par un mot
// (5 déc., ligne-plateforme-partout) LA RANGÉE PLATEFORMES · COMPTES de Ventes, Annonces et Messages, en haut du Stock aussi.
import { BarreSitesComptes, useFiltreSites, useFiltreComptes } from '../natif/FiltrePlateformes.jsx';
import { optionsSites, sitesEffectifs, comptesEffectifs, optionsComptesArticles, gardeSitesComptes } from '../filtrePlateforme.js';
import '../styles-etageres.css';   // (15 nov.) formes, couleurs, piles — chargée avec l'écran, donc après le studio
import '../natif/visuel/stock-inventaire.css';   // (24 nov., lot visuel-annonces) l'habit « inventaire » (étiquette papier, creux, tuiles) — après les styles du Stock
import { requeteDeLaVoix } from '../rechercheVocale.js';
import React, { useState, useMemo, useEffect } from 'react';
import { useMemoLu, memesDeps } from '../memoLu.js';   // (22 déc., stock-rapide) le modèle du Stock calculé une fois, pas à chaque touche
import { tr, nombre, monnaie, localeCourante } from '../i18n/index.js';   // (11 nov., lot rangement-guide) ; (14 nov.) `nombre` : « 1 024 » dans la langue
import DansFiche, { useLigneIci } from '../DansFiche.jsx';
import { ouvrirLigne, fermerLigne, attrsFicheLigne } from '../ficheLigne.js';   // (15 nov.) la fiche se referme après un geste de case : il voit la pile bouger
import { attrsAvantSite, clicAvantSite, PaireAvantSiteHote } from '../paires/PaireAvantSite.jsx';   // (16 nov.) la rangée touchée monte à sa place, comme Annonces
import { montant } from '../format.js';
import { ChiffreConseil } from '../Conseils.jsx';
import { casesProposees, caseEnMots, caseLibreDans, premiereCaseLibre } from '../ouRanger.js';
import { poseDansCase, choixPlaces, avecPlaces, placesCase } from '../caseCapacite.js';   // (1er déc., etagere-plusieurs) plusieurs articles dans une case
// (17 nov., lot stock-rangement) Le nouveau design (essai, `vrm_design_v2`) : le Stock « Ranger » en séance (src/stockV2/).
import { useDesignV2 } from '../designV2/reglage.js';
import StockV2 from '../stockV2/StockV2.jsx';
import { idsVintedNus } from '../stockV2/serieStock.js';
import { indexDeclarees, doublonsPublicationFraiche, porteursDuStock, porteursComplets } from '../stockDeclarees.js';
import { rechercheStock } from '../stockRecherche.js';   // (29 déc., revue Stock n° 28) la recherche jugée une fois par requête   // (29 déc., revue Stock n° 1) une fois, pas par fiche   // (29 déc., revue Stock n° 0) Annonces retrouve l'annonce par l'identifiant Vinted NU
import { methodeDe, CLE_ETIQUETAGE, ecrituresMethode } from '../etiquetage/methode.js';
import { appliquerPlan as appliquerPlanRangement } from '../rangement/plan.js';   // (28 nov., agent-rangement) l'assistant de rangement : le plan VALIDÉ, recalculé avant d'écrire   // (19 nov., lot stock-etiquetage) la méthode choisie, LUE (jamais écrite ici)
import { imprimerEtiquettes } from '../etiquetage/impression.js';
import { attrCible } from '../cibleNotif.js';
import { remettreCase, peutRemettre, resteAuStock, etatCase, annulerSortieSeule, libererCasesPartis } from '../stockSortie.js';
import { sortiesSeulesDuJour, statutDitParti } from '../sortieExpedition.js';
import { etatsVenteStock, imageStock, depuisDerniereVisite, changementsStock } from '../stockVenteEtat.js';   // (19 déc., stock-sans-vendus) la preuve de vente lue par le Stock lui-même   // (14 déc., N° 213) « 3 paires sorties seules aujourd'hui »
import { annoncesActuelles, annoncesVcStock, classerRangees, partagerParEtat } from '../stockAnnonces.js';
import { useBaseKO } from '../baseJoignable.js';
import { enLigneDeuxFois } from '../enLigneDeuxFois.js';
import { CLE_FUSIONS, pairesFusionnees } from '../fusionFiches.js';
import { fichesAPoster, statutEtagere } from '../etagereStatut.js';
import { regleARanger } from '../stockARanger.js';   // (19 déc.) « À ranger » : en ligne, fiche à poster — une seule règle   // (1er déc., etagere-a-poster) « À poster » sur l'étagère
import { publicationColisFraiche } from '../design/carteChiffres.js';   // (13 déc., n° 18) « Vendu, à expédier » = la publication de Ventes
import { lireVignettesStudio } from '../enAttente/vignettes.js';
import { pointureArticle } from '../idees29/tailles.js';   // (29 nov., idees-29) le Stock par pointure
import { filtrerVisibles } from '../plateformesVisibles.js';
import { lireDepart, CLE_DEPART } from '../etiquetage/modeles.js';
import { demanderNumeros } from '../calculs/fond.js';
import { LIGNE_INVENTAIRE, indexerAttendu } from '../inventaire.js';
import InventaireTournant from '../InventaireTournant.jsx';   // (14 nov., lot 129) 10 N° par jour à vérifier
import { CLE_TOURNANT } from '../inventaireTournant.js';
import { ValeurStockCarte, useValeurStock } from '../CascadeVente.jsx';   // (10 nov., lot BF) la valeur du stock, publiée par Annonces
import { EmballagesCarte } from '../EmballagesCarte.jsx';
import { useSelectionSerie, CaseSerie, BarreSerie, OuvrirSerie } from '../composants/SelectionSerie.jsx';   // (11 nov., lot actions-serie)
import { trierSerie, resumeSerie, csvDe } from '../selectionSerie.js';   // (10 nov., lot L) le stock d'emballages
import { CLE_EMBALLAGES, colisFaits } from '../emballages.js';
import { CLE_STOCK_IMPORTE } from '../importStockCles.js';
import { importeesAuStock } from '../stockImporteVue.js';   // (16 nov., lot ecrans-restes) le stock importé d'un autre outil, montré
import { conflitsDeNumeros, lirePreuvesVenteVinted, numeroEcritActif, useVentesCoque, isCloudReady, aExpedier as aExpedierVente, demanderActionAnnonces, useProfilVendeur, enTeteSession, achatDuNumeroLu, useMotsArticle, useExemplesVendeur, NotePaireCoque, gesteVrm, InfoPop, Pourquoi, AUTH, Badge, Bouton, C, COL_H, Card, ChoixPlanches, DEMANDE_SAISIE_PRIX, DEMANDE_STOCK_CASE, DEMANDE_STOCK_CHERCHE, DEMANDE_STOCK_INVENTAIRE, INVENTAIRE_FEUILLE, DICTEE_OK, FermeAuRetour, INV_STATUS, Icon, LAYOUT, MicDictee, NAV, NOM_PLAT_STOCK, PhotoVinted, STUDIO_BASE, SUPABASE_URL, ScreenHead, Segmente, SheetShell, StatBox, annonceDeclareePartie, fetchTxnItemIds, annotateAndDownloadBordereau, archiveNumeros, askChoix, askConfirm, classifyOrderStatus, cleDeclarationPartie, cleNum, comptesStockEcartes, estTamponAnnule, fetchHarvest, fetchVintedListings, fetchVintedOrders, filtreInventaire, lireBaseRelue, lireEbayEnLigne, lireLbcEnVente, load, loadRoomPlan, masqueesPresentes, normTitle, normalizePlan, onCloudReady, orderPhoto, ouDansMeubles, ouEstNumero, ouvrirRecherchePhoto, extractSize, photoKey, placeDansMeubles, poserCible, save, saveTout, sbAuth, toast, tod, triNum, uid, useStateCle, useVcLocal, withOwner } from '../App.jsx';
import { optionsMemeArticle } from '../App.jsx';   // (1er janv. 2027) ce qu'IL a dit du même fichier photo

// ⟦← App.jsx #1⟧
import StockExplication from "../StockExplication.jsx";
// ⟦← App.jsx #2⟧
import { InventaireStock } from "../InventaireStock.jsx";
import { InventaireAnnuel } from "../InventaireAnnuel.jsx";   // (10 nov., lot W) l'inventaire de fin d'année
import { DEMANDE_INVENTAIRE_ANNUEL } from "../inventaireAnnuel.js";   // (11 nov.) ouverte depuis « Clôturer l'année »
const BANDE_MAX = 60;   // la bande « À ranger » (pire cas, 11 nov.)
import { figerAttendu, ecrireAttendu } from "../inventaireHorsLigne.js";
// (13 nov., point 45) Le Stock SANS RÉSEAU : la dernière lecture gardée sur l'appareil, les photos déjà vues.
import { figerLecture, ecrireLectureHl, lireLectureHl, etatStockVieux, adressePhotoHl, retenirPhoto } from "../stockHorsLigne.js";
import { horsLigneActif, suivreHorsLigne } from "../porteHorsLigne.js";
import { quandEtat } from "../journeeHorsLigne.js";
import { motsVendeur, vendReel } from '../profilVendeur.js';   // (11 déc.) les fonctions de Sneakers (taille lue, explication) : ce qu'il vend VRAIMENT
import { jourParis } from '../dateParis.js';   // (11 nov.) jour à l'heure de Paris
import { planSynchroInventaire, relierProposition } from "../inventaireSynchro.js";   // (11 nov.) synchro par identité
import { trj } from '../i18n/react.js';
import * as Natif from '../natif/index.js';   // (14 déc., finition-vieux-ecrans) Stock Vinted aux composants natifs
import { BandeChiffres, LigneAFaire, BoutonIcone } from '../ui/index.js';
import { changementNumeroPresent } from '../numerosNouvelles.js';   // (11 déc.) le N° changé, une information passive dans la fiche

// ⟦← App.jsx #3⟧

// Detecte un numero de paire ecrit dans un titre Vinted, au format "nXX",
// "n XX" ou "n°XX" (ex: "Adidas spezial n20" -> "20"). Sert UNIQUEMENT de
// suggestion lors de l'import : l'attribution du numero reste manuelle.
const extractPairNumber = (text) => {
  if (!text) return null;
  const m = /\bn\s*°?\s*(\d{1,5})\b/i.exec(text);
  return m ? m[1] : null;
};
// ⟦← App.jsx #4⟧
// (28 oct.) Les PLANCHES d'un meuble et la GRAVITÉ. Julien : « quand on enlève
// un article, ceux du dessus descendent — il faut pouvoir faire des barres »,
// puis « pas imaginaires justement » : ce sont les vraies planches de son
// meuble, dessinées. `m.planches` = les rangées (1 = celle du haut) SOUS
// lesquelles il y a une planche ; le bas du meuble en est toujours une.
// `m.gravite` : dans chaque colonne, entre deux planches, les articles posent
// sur celui du dessous — un vide se comble par le haut. On ne déplace que des
// articles PRÉSENTS (`presents`), jamais leur numéro ; seule la case change.
// Rend { slots, bouges: { cle: nbRangéesDescendues } }.
// (28 oct., suite) « rends les planches réglables colonne par colonne » : une
// planche peut ne couvrir que certaines colonnes. Rangé dans `m.planches` :
// un NOMBRE = une planche sur toute la largeur (la forme d'avant, toujours lue),
// une chaîne « r:c » = un morceau sous la rangée r, colonne c (1 = la gauche).
// Une règle (§11) : `planchesCases` lit, `planchesRangees` range, et tout le
// reste (dessin, éditeur, gravité) passe par elles.
function planchesDe(m) { return planchesRangees(planchesCases(m && m.planches, m && m.cols, m && m.rows), m && m.cols, m && m.rows); }
// (16 nov., lot stock-mieux) Un meuble plus large que l'écran (8 colonnes à 390 px : 44 px au doigt × 8 ne tiennent
// pas) défile de côté DANS sa carte. Ce défilement se voit : `data-deborde` dit de quel côté il reste des cases
// (« droite », « gauche », les deux) ⇒ un fondu sur ce bord, et les numéros de rangée restent collés à gauche.
// Ref de rappel au niveau du module (stable) : elle suit le défilement et la taille, une seule fois par élément.
function suivreDebord(el) {
  if (!el || el.__vrmDebord) return;
  const maj = () => {
    const reste = el.scrollWidth - el.clientWidth - el.scrollLeft;
    const cotes = [el.scrollLeft > 2 ? 'gauche' : '', reste > 2 ? 'droite' : ''].filter(Boolean).join(' ');
    if (cotes) el.setAttribute('data-deborde', cotes); else el.removeAttribute('data-deborde');
  };
  el.__vrmDebord = maj;
  el.addEventListener('scroll', maj, { passive: true });
  if (typeof ResizeObserver === 'function') observerTaille([el, el.firstElementChild], maj); else window.addEventListener('resize', maj);
  maj();
}
// (15 nov., étagères) `tasserMeuble` (28 oct.) ne comptait que les paires MONTRÉES : une paire d'un compte écarté, ou
// toutes pendant le chargement, laissaient « vide » une case qui porte un carton, et celles du dessus descendaient à
// travers lui. La gravité est maintenant `tasserApres` (src/stockEtageres.js) : une case est occupée dès que `vrm_slots`
// la désigne ; seule une sortie prouvée la vide.
// ⟦← App.jsx #5⟧
// (9 nov.) Exportées : l'app les rejoue au retour du réseau quand un inventaire fait
// hors connexion attend encore (`rejouerInventaireLocal`, App.jsx).
export const lireLigneInventaire = async () => {
  if (!AUTH.user) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${LIGNE_INVENTAIRE}${filtreInventaire()}&select=data`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j) || j.length > 1) return null;
    if (!j[0]) return { existe: false, data: {} };
    const d = j[0].data;
    return { existe: true, data: d && typeof d === 'object' && !Array.isArray(d) ? d : {} };
  } catch (_) { return null; }
};
export const ecrireLigneInventaire = async ({ existe, rev, data }) => {
  if (!AUTH.user) return 'ko';
  try {
    if (!existe) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data`, {
        method: 'POST', headers: { ...sbAuth(), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify([withOwner({ id: LIGNE_INVENTAIRE, data })]),
      });
      if (r.ok) { try { window.dispatchEvent(new Event('vrm:inventaire')); } catch (_) {} return 'ok'; }
      return r.status === 409 ? 'conflit' : 'ko';
    }
    const garde = rev == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev}`;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${LIGNE_INVENTAIRE}${filtreInventaire()}&${garde}&select=id`, {
      method: 'PATCH', headers: { ...sbAuth(), 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ data, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) return 'ko';
    const j = await r.json().catch(() => null);
    if (Array.isArray(j) && j.length === 1) { try { window.dispatchEvent(new Event('vrm:inventaire')); } catch (_) {} return 'ok'; }
    return Array.isArray(j) && j.length === 0 ? 'conflit' : 'ko';
  } catch (_) { return 'ko'; }
};
// ⟦← App.jsx #6⟧
// (6 nov.) Le conseil « Ton premier inventaire » (src/accompagnement.js) : SA ligne relue
// (scalaires : y a-t-il un inventaire en cours, et d'anciens ?), et la copie de cet appareil.
// Lecture ratée ⇒ `null` (pas su ⇒ aucun conseil). Jamais fait = ni en cours, ni ancien.
function ChiffreInventaire({ numeros }) {
  const [jamais, setJamais] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    const lire = async () => {
      let local = false;
      try { const t = localStorage.getItem('vrm_inventaire_local_' + (AUTH.user?.id || 'anon')); const d = t ? JSON.parse(t) : null; local = !!(d && (d.courant || (Array.isArray(d.anciens) && d.anciens.length))); } catch (_) {}
      if (local) { if (vivant) setJamais(false); return; }
      if (!AUTH.user) { if (vivant) setJamais(null); return; }
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${LIGNE_INVENTAIRE}${filtreInventaire()}&select=c:data->courant->>id,a:data->anciens->0->>id`, { headers: sbAuth(), cache: 'no-store' });
        if (!r.ok) { if (vivant) setJamais(null); return; }
        const j = await r.json();
        if (!Array.isArray(j)) { if (vivant) setJamais(null); return; }
        const l = j[0];
        if (vivant) setJamais(!l || (!l.c && !l.a));
      } catch (_) { if (vivant) setJamais(null); }
    };
    lire();
    window.addEventListener('vrm:inventaire', lire);
    return () => { vivant = false; window.removeEventListener('vrm:inventaire', lire); };
  }, []);
  return <ChiffreConseil cle="stock.inventaire" valeur={jamais === undefined || numeros === undefined ? undefined : (jamais === null || numeros === null ? null : { jamais, numeros })}/>;
}
// ⟦← App.jsx #7⟧

// (11 déc., budget-stable) `lireAnnoncesStock` (et `lireVcStock`) vivent dans src/lectureAnnoncesStock.js : Ma journée
// (« pas en ligne », src/ecrans/Comptabilite.jsx) les lit sans tirer cet écran entier au démarrage. Même code.
import { lireAnnoncesStock } from '../lectureAnnoncesStock.js';
import { useFeuilleEtat } from '../reprise/useReprise.js';   // (15 déc., reprise-partout)
export { lireAnnoncesStock };
const NOM_PLAT_FILTRE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const depuisQuand = (ms) => { if (!Number.isFinite(ms)) return 'jamais lu'; const h = (Date.now() - ms) / 3600000; return h < 48 ? `lu il y a ${Math.max(1, Math.round(h))} h` : `lu il y a ${Math.round(h / 24)} j`; };

// (13 nov., point 45) Sans réseau : `navigator.onLine` faux, ou l'app ouverte hors ligne (la porte, src/porteHorsLigne.js).
function useStockHorsLigne() {
  const lire = () => { try { return (typeof navigator !== 'undefined' && navigator.onLine === false) || horsLigneActif(); } catch (_) { return false; } };
  const [h, setH] = React.useState(lire);
  React.useEffect(() => {
    const f = () => setH(lire());
    window.addEventListener('online', f); window.addEventListener('offline', f);
    const off = suivreHorsLigne(f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); off(); };
  }, []);
  return h;
}
// Une photo de vignette SANS réseau : celle que le service worker a gardée (déjà vue en ligne),
// sinon l'initiale — jamais une image cassée, jamais une demande au serveur.
function PhotoStockHl({ src, style, initiale }) {
  const [ko, setKo] = React.useState(false);
  const a = adressePhotoHl(src);
  // (15 nov., étagères) Sans photo : une vignette NEUTRE (un carton dessiné), jamais une lettre — une initiale « B »
  // au milieu d'une case se lisait comme un N° d'archive « B… ».
  if (!a || ko) return <span className="vrm-s2d-sansphoto" aria-hidden="true" data-photo-hl="absente" data-sans-photo=""><Icon name="box" size={18} /></span>;
  return <img src={a} alt="" decoding="async" style={style} data-photo-hl="gardee" onError={() => setKo(true)} />;
}
// (1er déc., debutant-2 — Julien, capture à l'ordinateur : la feuille « Ranger dans … » est « trop serrée, pas ouf ») LA FEUILLE
// « RANGER EN RANGÉE R, COLONNE C » : en-tête clair + un mini-plan du meuble (la case visée allumée), une recherche (N° ou
// modèle), « À ranger » d'abord (les articles présents sans case — la même liste `aRanger`), puis « Déjà rangés » REPLIÉS
// (les poser ici les DÉPLACE, par le même `poser`, avec ses questions sur l'occupant). Rangées de 64 px : vignette 48 aux coins
// arrondis SANS pastille « N° » superposée, titre sur une ligne, la taille dessous, le N° sur sa plaque à droite. Aucune règle de
// rangement ni de numéro ne change : le toucher appelle `onChoisir(cle)` (= `poser(cle, meuble, case)`), comme avant.
function MiniPlan({ cols, rows, rangee, colonne }) {
  const C2 = Math.max(1, Math.min(14, Number(cols) || 1)), R2 = Math.max(1, Math.min(14, Number(rows) || 1));
  const t = Math.floor(Math.min(64 / C2, 64 / R2)); const w = C2 * t, h = R2 * t;
  const cases = [];
  for (let r = 0; r < R2; r++) for (let c = 0; c < C2; c++) {
    const vise = r === rangee - 1 && c === colonne - 1;
    cases.push(<rect key={r + ':' + c} x={c * t + 1} y={r * t + 1} width={t - 2} height={t - 2} rx={Math.min(3, t / 4)} className={vise ? 'is-vise' : undefined}/>);
  }
  return <svg className="vrm-placer-plan" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-placer-plan={`${rangee}:${colonne}`}>{cases}</svg>;
}
export function FeuillePlacer({ meuble, place, aRanger, rangesAilleurs, rendrePhoto, taille, onChoisir }) {
  const [q, setQ] = React.useState('');
  const [autres, setAutres] = React.useState(false);
  const mots = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // (29 déc., revue Stock n° 33) « n12 », « no 12 », « n°12 » : le préfixe tapé n'est pas une série quand AUCUN article ne porte ce N° tel quel
  // (« N12 » reste un vrai N° s'il existe) ; puis le N° se cherche au début de la clé (la saisie au fil des touches).
  // (29 déc., contre-revue) Seuls les espaces APRÈS un préfixe de N° s'ôtent (« n° 12 » ⇒ « n°12 ») : « af1 42 » reste deux mots du titre, jamais le N° AF142.
  const qBrut = q.trim().replace(/^(numero|num|no|n)?\s*(°)?\s*(#)?\s*(?=\d)/i, (m0, p1, p2, p3) => (p1 || '') + (p2 || '') + (p3 || ''));
  const toutes = [...aRanger, ...rangesAilleurs];
  const qNum = !/^[a-z]{0,3}°?#?\d+$/i.test(qBrut) ? '' : (/^[a-z]{0,3}\d+$/i.test(qBrut) && toutes.some((f) => cleNum(f.numero) === cleNum(qBrut))) ? cleNum(qBrut) : cleNum(qBrut.replace(/^(numero|num|no|n)?°?#?(?=\d)/i, ''));
  const garde = (f) => !mots.length || (qNum ? String(cleNum(f.numero)).startsWith(qNum) : mots.every((m) => String(f.title || '').toLowerCase().includes(m)));
  const a = aRanger.filter(garde), b = rangesAilleurs.filter(garde);
  const ligne = (f, k) => {
    const t = taille(f);
    return (
      <button type="button" key={f.id} className="vrm-placer-ligne" data-placer-article={k} data-placer-num={String(f.numero)} onClick={() => onChoisir(k)}>
        <span className="vrm-placer-vig">{rendrePhoto(f)}</span>
        <span className="vrm-placer-txt"><span className="vrm-placer-titre">{f.title || '—'}</span>{t ? <span className="vrm-placer-sous">{tr('deb2.placer.taille', { t })}</span> : null}</span>
        <span className="n-plaque" aria-label={'N° ' + f.numero}>{f.numero}</span>
      </button>
    );
  };
  return (
    <div className="vrm-placer" data-placer="">
      <div className="vrm-placer-tete">
        {meuble ? <MiniPlan cols={meuble.cols} rows={meuble.rows} rangee={place.rangee} colonne={place.colonne}/> : null}
        <div className="vrm-placer-tete-t">
          <h3 data-placer-case={place ? `${place.rangee}:${place.colonne}` : ''}>{place ? tr('deb2.placer.titre', { r: place.rangee, c: place.colonne }) : tr('stock.case')}</h3>
          <span className="vrm-placer-meuble">{meuble ? meuble.name : ''}</span>
        </div>
      </div>
      {aRanger.length + rangesAilleurs.length > 6 ? <label className="vrm-placer-cherche">
        <Icon name="search" size={18}/>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('deb2.placer.cherche')} aria-label={tr('deb2.placer.cherche')} autoComplete="off" enterKeyHint="search" data-placer-cherche=""/>
      </label> : null}
      <div className="vrm-placer-liste">
        {aRanger.length ? <section data-placer-groupe="aranger"><h4>{tr('deb2.placer.aRanger', { n: a.length })}</h4>{a.map((f) => ligne(f, f.cle))}</section>
          : <p className="vrm-placer-vide">{tr('stock.tousArticlesSont')}</p>}
        {rangesAilleurs.length ? <details data-placer-groupe="ranges" data-placer-ouvert={autres || mots.length ? '1' : '0'} open={!!(autres || mots.length)}
          onToggle={(e) => { const o = e.currentTarget.open; if (!mots.length && o !== autres) setAutres(o); }}>
          <summary className="vrm-placer-plier"><span>{tr('deb2.placer.ranges', { n: b.length })}</span><Icon name="chevron" size={16}/></summary>
          {autres || mots.length ? b.map((f) => ligne(f, f.cle)) : null}
        </details> : null}
        {mots.length && !a.length && !b.length ? <p className="vrm-placer-vide" data-placer-rien="">{tr('deb2.placer.rien')}</p> : null}
      </div>
    </div>
  );
}

function StockMeubles({ locate = null, placeNum = null, onPlaced = null, accounts = null, comptesLus = false } = {}) {
  const motsStock = useMotsArticle();
  const designV2 = useDesignV2();   // (17 nov., lot stock-rangement) éteint : l'écran d'avant, à l'identique   // (11 nov., lot DJ2) « paire » seulement pour Sneakers
  const exemplesStock = useExemplesVendeur();   // (11 nov., lot DJ2) le nom d’emballage proposé
  const [meubles, setMeubles] = React.useState(() => { const m = load('vrm_meubles', []); return Array.isArray(m) ? m : []; });
  const [slots, setSlots] = React.useState(() => { const s = load('vrm_slots', {}); return s && typeof s === 'object' ? s : {}; });
  const [pairsLost, setPairsLost] = useStateCle('vinted_pairs_lost', () => load('vinted_pairs_lost', {}));
  // (10 nov., lot BF) « Valeur du stock » : LUE (`vrm_valeur_stock`, propriétaire : Annonces), jamais recalculée ici.
  const valeurStk = useValeurStock((AUTH.user && AUTH.user.id) || '');
  const [emballagesR, setEmballagesR] = useStateCle(CLE_EMBALLAGES, () => load(CLE_EMBALLAGES, null));
  const saisirPrixStock = () => { DEMANDE_SAISIE_PRIX.ouvrir(); };
  // Une demande venue d'ailleurs (Colis « où sont ces paires », la recherche
  // globale « Tout sur le N° ») : un seul N° remplit la recherche.
  const [demande] = React.useState(() => {
    const d = DEMANDE_STOCK_CHERCHE;
    if (Array.isArray(d.nums) && d.nums.length && Date.now() - d.at < 120000) { const n = d.nums.map(String); d.nums = null; return n; }
    return null;
  });
  const [q, setQ] = React.useState(() => (demande && demande.length === 1 ? demande[0] : ''));
  const [cibles, setCibles] = React.useState(() => (demande && demande.length > 1 ? demande.map((x) => cleNum(x)).filter(Boolean) : []));
  const [flash, setFlash] = React.useState(null);           // cleNum de la case montrée
  const chercheRef = React.useRef(null);
  // « Voir de plus loin » : la taille des cases, choisie par appareil
  // (commodité d'affichage, jamais une donnée). Par défaut : de loin.
  const ZOOMS = { loin: 64, normal: 100, pres: 150 };
  const [zoom, setZoomEtat] = React.useState(() => { try { const z = localStorage.getItem('vrm_meubles_zoom'); return ZOOMS[z] ? z : 'loin'; } catch (_) { return 'loin'; } });
  const setZoom = (z) => { setZoomEtat(z); try { localStorage.setItem('vrm_meubles_zoom', z); } catch (_) {} };
  const caseMax = ZOOMS[zoom] || 64;
  const [place, setPlace] = React.useState(null);           // cleNum en cours de pose
  // (6 nov., vague 3) LA CASE VISÉE ({ m, i }) — sélectionnée jusqu'au prochain toucher d'une case.
  const lireDemandeCase = () => { const d = DEMANDE_STOCK_CASE; if (d.m == null || Date.now() - d.at > 120000) return null; const c = { m: String(d.m), i: Number(d.i) }; d.m = null; d.i = null; return c; };
  const [choisie, setChoisie] = React.useState(lireDemandeCase);
  React.useEffect(() => { const f = () => { const c = lireDemandeCase(); if (c) setChoisie(c); }; window.addEventListener('vrm:stock-case', f); return () => window.removeEventListener('vrm:stock-case', f); }, []);
  const viserCase = (m, i) => poserCible({ type: 'case', meuble: String(m), i: String(i) }, 'garage');
  // (5 nov., revue) « Voir au stock » (Annonces, Ventes, Ma journée) cherche ce
  // N° ; « Ranger au stock » le prend en main : il ne reste qu'à toucher la case.
  // Avant, ces deux gestes arrivaient sur un Stock vide de toute demande (ils
  // ne parlaient qu'à l'ancienne grille et à la pièce 3D, plus affichées).
  // (6 nov., vague 3) Un N° qui a SA case : la case est sélectionnée, défilée et éclairée (avant, la
  // recherche s'ouvrait et la case restait hors de l'écran) ; sans case, la recherche comme avant.
  React.useEffect(() => {
    if (locate == null || !String(locate).trim()) return;
    const k = cleNum(locate); const s0 = k && slots[k];
    if (s0 && s0.m != null && Number.isInteger(Number(s0.i)) && meubles.some((x) => String(x.id) === String(s0.m))) { setQ(''); setCibles([k]); viserCase(s0.m, Number(s0.i)); }
    else { setQ(String(locate)); setCibles([]); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locate]);
  // « Ranger au stock » : la case proposée à CET article (`caseProposeeDe`, src/ouRanger.js : une par article
  // à ranger, jamais la même à deux) — sélectionnée, défilée, éclairée ; toucher une case y range
  // la paire (celle-ci ou une autre : c'est lui qui choisit).
  React.useEffect(() => {
    if (placeNum == null || !String(placeNum).trim()) return;
    const k = cleNum(placeNum);
    // (17 nov.) Nouveau design : la séance « Ranger » s'ouvre sur CE N° (src/stockV2/StockV2.jsx) — pas de « touche une case ».
    if (designV2 && k) { setPlace(k); setQ(''); if (onPlaced) onPlaced(); return; }
    if (k) {
      setPlace(k); setQ('');
      const libre = caseProposeeDe(k);
      if (libre) { viserCase(libre.meubleId, libre.i); toast(tr('stock.toucheCaseRanges', { placeNum: String(placeNum), caseEnMots: String(caseEnMots(libre)) })); }
      else toast(tr('stock.toucheCaseRanges2', { placeNum: String(placeNum) }));
    }
    if (onPlaced) onPlaced();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeNum]);
  const [modal, setModal] = React.useState(null);           // {type:'meuble'|'placer'|'fiche', …}
  // (6 nov.) L'INVENTAIRE (src/InventaireStock.jsx) : ouvert par le bouton « Inventaire »
  // du titre (`vrm:inventaire-ouvrir`) ou par Ma journée (`DEMANDE_STOCK_INVENTAIRE`).
  const [inventaire, setInventaire] = React.useState(() => { if (Date.now() - DEMANDE_STOCK_INVENTAIRE.at < 120000) { DEMANDE_STOCK_INVENTAIRE.at = 0; return true; } return false; });
  React.useEffect(() => { const f = () => { DEMANDE_STOCK_INVENTAIRE.at = 0; setInventaire(true); }; window.addEventListener('vrm:inventaire-ouvrir', f); return () => window.removeEventListener('vrm:inventaire-ouvrir', f); }, []);
  // (9 nov.) La feuille ouverte est dite à la coque : si le réseau coupe pendant le tour,
  // l'inventaire hors connexion la rouvre (les saisies sont sur l'appareil). Démontée AVEC
  // le réseau (changement d'écran), elle ne se rouvrira pas toute seule.
  // (10 nov., lot W) L'INVENTAIRE DE FIN D'ANNÉE (src/InventaireAnnuel.jsx) ; « Je vérifie mes
  // cartons » ouvre l'inventaire ci-dessus, et le referme sur la fin d'année.
  // (11 nov.) Ouverte depuis « Clôturer l'année » : la demande vaut 30 s et n'est consommée qu'à la
  // fermeture de la feuille (l'écran peut se monter deux fois pendant son chargement).
  const [annuel, setAnnuel] = React.useState(() => { const t = DEMANDE_INVENTAIRE_ANNUEL.at; return !!t && Date.now() - t < 30000; });
  const retourAnnuel = React.useRef(false);
  React.useEffect(() => { INVENTAIRE_FEUILLE.ouverte = !!inventaire; }, [inventaire]);
  React.useEffect(() => () => { try { if (typeof navigator === 'undefined' || navigator.onLine !== false) INVENTAIRE_FEUILLE.ouverte = false; } catch (_) {} }, []);
  // Rattrapage nuage (§5.49) : on ne remplace que si resté VIDE — jamais par-dessus
  // un meuble créé ou une case posée pendant le chargement.
  React.useEffect(() => onCloudReady(() => {
    setMeubles((prev) => (prev && prev.length) ? prev : (Array.isArray(load('vrm_meubles', [])) ? load('vrm_meubles', []) : []));
    // (7 déc.) L'écran ADOPTE la valeur de l'appareil : elle devient la base de la fusion par case (`relire`) — sinon une
    // case libérée ailleurs ensuite (sortie automatique) passait pour « changée par l'écran » et revenait.
    setSlots((prev) => { if (prev && Object.keys(prev).length) return prev; const lu = load('vrm_slots', {}) || {}; baseSlotsRef.current = lu; return lu; });
    setPairsLost((prev) => (prev && Object.keys(prev).length) ? prev : (load('vinted_pairs_lost', {}) || {}));
  }), []);
  // (5 nov.) La sortie automatique (`sortirPartisDuStock`) a libéré une case :
  // l'écran relit `vrm_slots` (sinon son état, plus ancien, la réécrirait).
  React.useEffect(() => {
    // ⚠️ (16 nov., train — perte de rangement mesurée à 390 px) FUSION PAR CASE, jamais un écrasement : l'appareil
    // (`vrm_slots`) peut être en retard sur l'écran (le Stock écrit 500 ms plus tard ; le geste annulable écrit après sa
    // vue). Relire en remplaçant tout rendait une paire sortie et effaçait une paire posée — puis « Modifier le meuble »
    // réenregistrait cet état périmé. Ici : une case que l'ÉCRAN a changée depuis la dernière lecture garde la valeur de
    // l'écran ; les autres prennent celle de l'appareil (l'autre geste : sortie automatique, fiche, vendu ailleurs).
    const relire = () => {
      const lu = load('vrm_slots', {}); const theirs = lu && typeof lu === 'object' ? lu : {};
      const base = baseSlotsRef.current || {}, mine = slotsRef.current || {};
      const pareil = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
      const fus = {};
      for (const c of new Set([...Object.keys(base), ...Object.keys(mine), ...Object.keys(theirs)])) {
        const v = pareil(mine[c], base[c]) ? theirs[c] : mine[c];
        if (v != null) fus[c] = v;
      }
      baseSlotsRef.current = theirs; slotsRef.current = fus;
      setSlots(fus); setJournal(load('vrm_stock_sortis', {}) || {});
    };
    window.addEventListener('vrm:stock-slots', relire);
    return () => window.removeEventListener('vrm:stock-slots', relire);
  }, []);
  // L'ANCIENNE PIÈCE 3D (retirée de l'écran le 5 nov.) : LUE seulement, jamais
  // écrite — une paire « à ranger » qui y avait une place la voit sur sa fiche.
  // undefined = en cours · null = pas lue ou vide · plan normalisé.
  const [ancienPlan, setAncienPlan] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; (async () => { const brut = await loadRoomPlan(); if (!vivant) return; setAncienPlan(brut && (Array.isArray(brut.items) || Array.isArray(brut.rooms)) ? normalizePlan(brut) : null); })(); return () => { vivant = false; }; }, []);
  const ancienneplace = (num) => { if (!ancienPlan) return null; try { return ouEstNumero(ancienPlan, num); } catch (_) { return null; } };
  const [journal, setJournal] = useStateCle('vrm_stock_sortis', () => load('vrm_stock_sortis', {}) || {});
  const [explication, setExplication] = React.useState(false);
  const [glisse, setGlisse] = React.useState(null);        // cleNum glissé à la souris
  // (16 nov., lot stock-mieux) Le meuble SOUS LES YEUX (le plus visible), marqué dans les onglets de la barre du plan.
  const [meubleVu, setMeubleVu] = React.useState(null);
  const reduitMouvement = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const nMeublesVus = Array.isArray(meubles) ? meubles.length : 0;
  React.useEffect(() => {
    if (nMeublesVus < 2 || typeof IntersectionObserver === 'undefined') return undefined;
    const parts = new Map();
    const io = new IntersectionObserver((ents) => {
      for (const x of ents) parts.set(x.target.getAttribute('data-meuble'), x.isIntersecting ? x.intersectionRect.height : 0);
      let best = null, h = 0; for (const [k, v] of parts) if (v > h) { h = v; best = k; }
      if (best) setMeubleVu((x) => (x === best ? x : best));
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    document.querySelectorAll('section[data-meuble]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [nMeublesVus]);
  const [menuMeuble, setMenuMeuble] = React.useState(null);   // (16 nov., lot stock-mieux) l'id du meuble dont le menu est ouvert
  React.useEffect(() => {
    if (!menuMeuble) return undefined;
    const hors = (e) => { if (!(e.target && e.target.closest && e.target.closest('.vrm-etag-menu-hote'))) setMenuMeuble(null); };
    const echap = (e) => { if (e.key === 'Escape') setMenuMeuble(null); };
    document.addEventListener('pointerdown', hors, true); document.addEventListener('keydown', echap);
    return () => { document.removeEventListener('pointerdown', hors, true); document.removeEventListener('keydown', echap); };
  }, [menuMeuble]);
  const [survol, setSurvol] = React.useState(null);        // 'mid:i' sous la souris pendant un glisser
  const souris = React.useMemo(() => { try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (_) { return false; } }, []);
  const ecrireMeubles = (u) => { setMeubles(u); save('vrm_meubles', u); };
  const [tombes, setTombes] = React.useState({});   // cle → rangées descendues (animation)
  const [descente, setDescente] = React.useState(null);   // (15 nov.) { m, texte, cles } : la dernière descente, DITE sur son meuble
  const ecrireSlotsBrut = (u) => { slotsRef.current = u; setSlots(u); save('vrm_slots', u); };
  // L'état des cases le plus frais (un geste en appelle un autre avant le rendu suivant) : base de `sortirAnnulable`.
  const slotsRef = React.useRef(slots); slotsRef.current = slots;
  const slotsVus = slots;
  // La dernière valeur de l'APPAREIL que l'écran a lue (base de la fusion par case de `relire`).
  const baseSlotsRef = React.useRef(null); if (baseSlotsRef.current === null) baseSlotsRef.current = slots;

  const numeros = useMemoLu(() => load('vinted_annonce_numeros', {}) || {}, []);   // (22 déc., stock-rapide) le même objet tant que les fiches n'ont pas changé
  // (16 nov., lot ecrans-restes) Le stock importé d'un autre outil (synchronisé) — relu quand le nuage le rapporte.
  const [stockImporte] = useStateCle(CLE_STOCK_IMPORTE, () => load(CLE_STOCK_IMPORTE, []));
  const [maxImp, setMaxImp] = useState(60);
  const horsCompte = comptesStockEcartes();
  // (13 déc., n° 18) Les N° des ventes À EXPÉDIER, la publication de Ventes (`vrm_colis_aposter`, règle `aExpedier`), fraîche
  // seulement (une publication de plus de 12 h ne compte pas : `publicationColisFraiche`). Un lot « 12 + 13 » donne ses deux N°.
  // (22 déc., stock-rapide) Lus une fois tant que leurs clés ne changent pas (`useMemoLu`) : les mêmes ensembles d'un rendu à l'autre.
  const { aExpCles, venduSig, vendusPublies } = useMemoLu(() => {
    const aExpPub = load('vrm_colis_aposter', null);
    const aExpCles = new Set(aExpPub && Array.isArray(aExpPub.liste) && publicationColisFraiche(aExpPub)
      ? aExpPub.liste.flatMap((x) => String((x && x.num) || '').split(/[\s,+·&/]+/)).map((x) => cleNum(x)).filter(Boolean) : []);
    const venduSig = load('vrm_stock_vendus', null);
    const vendusPublies = new Set((venduSig && Array.isArray(venduSig.nums) ? venduSig.nums : []).map((x) => cleNum(x)).filter(Boolean));
    return { aExpCles, venduSig, vendusPublies };
  }, []);
  // ⚠️⚠️ (19 déc., stock-sans-vendus — Julien : « le stock me propose de ranger des articles qui sont vendus, c'est débile ») LA CAUSE :
  // `vrm_stock_vendus` est une clé de l'APPAREIL (jamais au nuage), publiée par Annonces seulement. Sur un appareil où Annonces n'a pas
  // tourné depuis la vente, l'ensemble était vide ou vieux : la paire vendue repartait « à ranger ». Le Stock lit maintenant la PREUVE
  // dans la base (<preuve-vente-regle>, `lirePreuvesVenteVinted`) et l'état d'envoi dans les ventes de la coque (`aExpedier`,
  // `statutDitParti`) — la règle : src/stockVenteEtat.js. La publication d'Annonces reste lue (les autres sites). `vendus` et
  // `estVendu` sont posés plus bas, avant le modèle du Stock (`ev`, gardé par un mémo : le modèle ne se refait pas à chaque touche).
  // ⚠️⚠️ (5 nov.) Julien : « pour le stock onglet je veux que ça soit les annonces
  // actuelles ». Avant, le Stock proposait TOUTES les fiches numérotées jamais
  // vues (mesuré chez lui : 521 fiches, dont 401 « B » d'archive, pour 56
  // annonces présentes sur Vinted). Maintenant : ses ANNONCES ACTUELLES, toutes
  // plateformes, une fois par paire (`annoncesActuelles`, src/stockAnnonces.js),
  // lues par la règle unique « en ligne » (`lireAnnoncesStock`). Une paire posée
  // dans une case qui n'est plus une annonce actuelle ne disparaît pas : vendue
  // ⇒ « Vendues à sortir », sinon ⇒ « Plus en ligne » (`classerRangees`) — et si
  // une lecture qui pourrait la porter manque, on ne dit RIEN d'elle (« pas su »).
  const [lecture, setLecture] = React.useState(undefined);   // undefined = en cours
  useEssentiel('stock', lecture);                            // (6 nov.) l'écran Stock attend ses annonces actuelles (src/AttenteEcran.jsx)
  const vcLocStock = useVcLocal();                           // les N° Vestiaire (donnés, reliés) : redessine quand ils changent
  const cleComptesStock = (accounts || []).map((a) => String((a && a.vinted_user_id) || '')).filter(Boolean).sort().join(',');
  // (13 nov., point 45) SANS RÉSEAU, le Stock se dessine avec la DERNIÈRE lecture réussie gardée sur
  // l'appareil au nom de CE vendeur (src/stockHorsLigne.js), et le dit (`etatHl.at`) ; jamais gardée ⇒
  // `etatHl.at` null, rien d'inventé. En ligne, chaque lecture qui a répondu est gardée pour la prochaine
  // coupure. Aucune requête ne part hors réseau ; aucun N° n'est écrit (c'est une copie de lecture).
  const horsLigneStock = useStockHorsLigne();
  const [etatHl, setEtatHl] = React.useState(null);         // null en ligne · { at } hors réseau
  React.useEffect(() => {
    const uidV = (AUTH.user && AUTH.user.id) || '';
    if (horsLigneStock) {
      const f = lireLectureHl(uidV, localStorage);
      setEtatHl({ at: f ? f.at : null });
      setLecture(f ? f.lecture : null);
      return undefined;
    }
    if (!comptesLus) return undefined;
    let vivant = true;
    (async () => {
      const lu = await lireAnnoncesStock(accounts || []);
      if (!vivant) return;
      setLecture(lu); setEtatHl(null);
      try { if (lu && typeof navigator !== 'undefined' && navigator.onLine !== false && !horsLigneActif()) { const f = figerLecture({ uid: uidV, at: Number.isFinite(lu.at) ? lu.at : Date.now(), lecture: lu }); if (f) ecrireLectureHl(uidV, f, localStorage); } } catch (_) {}
    })();
    return () => { vivant = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comptesLus, cleComptesStock, horsLigneStock]);
  // (1er janv., v20-stock) Base injoignable avant la première lecture : « — » (pas su), plus un squelette sans fin. La base revenue, l'effet
  // du dessus relit (les comptes arrivent).
  const baseKOStock = useBaseKO();
  React.useEffect(() => { if (baseKOStock && !comptesLus) setLecture((l) => (l === undefined ? null : l)); }, [baseKOStock, comptesLus]);
  // Les filtres (commodité d'affichage, par appareil) : par défaut TOUT.
  // (5 déc., ligne-plateforme-partout — Julien : « partout ») La MÊME rangée que Ventes, Annonces et Messages (`BarreSitesComptes`) :
  // « Toutes », le logo de chaque site (plusieurs se cochent), « Comptes » à droite (cases) ; le choix est retenu comme sur ces écrans
  // (`vrm_filtre_plateformes`, `stock`). Remplace les deux capsules d'avant (un seul site, un seul compte Vinted).
  const [choixSitesSC, poserSitesSC] = useFiltreSites('stock');
  const [choixComptesSC, poserComptesSC] = useFiltreComptes('stock', (AUTH.user && AUTH.user.id) || '');
  const [maxListe, setMaxListe] = React.useState(60);
  const [aFaireOuvert, setAFaireOuvert] = React.useState(false);
  // (11 déc., Julien : « les numéros existent toujours bien sûr mais pas la suggestion de les écrire ») Plus aucun « N° à écrire »
  // dans le Stock : ni carte, ni compteur, ni ligne dans « À faire ». Le N° attribué s'affiche sur l'article, c'est tout
  // (docs/passation/2026-12-11-numeros-sans-suggestion.md, scripts/audit-numeros-sans-suggestion.cjs). Ne pas la remettre.
  const [, setTic] = React.useState(0);                      // relire après « Elle est encore là »
  const profilStock = useProfilVendeur();
  const sitesStock = Array.isArray(profilStock.plateformes) ? profilStock.plateformes : null;
  const [vigAP, setVigAP] = React.useState({});
  const [preuvesStock, setPreuvesStock] = React.useState(undefined);   // undefined en cours · null pas su · preuves
  const coqueVentes = useVentesCoque();
  const nVentesCoque = Array.isArray(coqueVentes.ventes) ? coqueVentes.ventes.length : coqueVentes.ventes === undefined ? -2 : -1;   // -2 en cours · -1 pas su
  // (budget-vitesse) La preuve attend les ventes de la COQUE (déjà lues pour toute l'app) : sans elles, elle relisait elle-même la liste
  // des ventes de chaque compte (≈ 450 Ko de plus à la 2ᵉ ouverture du Stock). La coque en échec (`null`) ⇒ la preuve lit seule ; la coque
  // muette 8 s ⇒ idem (jamais d'attente infinie).
  const [coqueTardive, setCoqueTardive] = React.useState(false);
  React.useEffect(() => { if (coqueVentes.ventes !== undefined) return undefined; const t = setTimeout(() => setCoqueTardive(true), 8000); return () => clearTimeout(t); }, [coqueVentes.ventes === undefined]);
  React.useEffect(() => {
    if (coqueVentes.ventes === undefined && !coqueTardive) return undefined;
    let vivant = true;
    const v = Array.isArray(coqueVentes.ventes) ? coqueVentes.ventes : null;
    const ko = new Set((coqueVentes.ko || []).map(String));
    const connues = v ? v.reduce((o, x) => { const u = x && x._acc && x._acc.vinted_user_id != null ? String(x._acc.vinted_user_id) : ''; if (u && !ko.has(u)) (o[u] = o[u] || []).push(x); return o; }, {}) : undefined;
    Promise.resolve().then(() => lirePreuvesVenteVinted(connues ? { ventesConnues: connues } : {})).then((p) => { if (vivant) setPreuvesStock(p || null); }).catch(() => { if (vivant) setPreuvesStock(null); });
    return () => { vivant = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nVentesCoque, coqueTardive]);
  // Les annonces Vinted PRÉSENTES (en ligne, à confirmer, masquées) par clé de N°, avec leur date de mise en ligne : une vente sous ce
  // N° par une AUTRE annonce, plus ancienne que l'annonce présente, ne la retire pas (« à vérifier »).
  // (stock-sans-vendus, sur le train stock-rapide) Calculé une fois par état des lectures et des ventes : `ev` entre dans les
  // dépendances du modèle du Stock (plus bas) ; refait à chaque rendu, il le referait à chaque touche.
  const { presentesVinted, actuellesVente, fermeesVendues, ev } = React.useMemo(() => {
    const presentesVinted = new Map();
    const fermeesVendues = new Set();
    for (const c of (lecture && Array.isArray(lecture.vinted) ? lecture.vinted : [])) {
      if (!c || !c.ok) continue;
      for (const id of (Array.isArray(c.soldIds) ? c.soldIds : [])) fermeesVendues.add(String(id));
      for (const it of [...(c.enLigne || []), ...(c.aConfirmer || []), ...(c.masquees || [])]) {
        if (!it || it.id == null) continue; const k = cleNum((numeros[String(it.id)] || {}).numero); if (!k) continue;
        const d = presentesVinted.get(k) || { ids: new Set(), depuis: null };
        d.ids.add(String(it.id));
        const t = Number.isFinite(it.createdTs) ? it.createdTs * (it.createdTs < 1e12 ? 1000 : 1) : null;
        if (t != null && (d.depuis == null || t > d.depuis)) d.depuis = t;
        presentesVinted.set(k, d);
      }
    }
    // (29 déc., revue stock) eBay et Leboncoin : leur date de mise en ligne, par N° — remis en vente là-bas après une vente Vinted ⇒ « à vérifier ».
    const dateAutre = (v) => { if (v == null || v === '') return null; const n = Number(v); const t = Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(String(v)); return Number.isFinite(t) && t > 0 ? t : null; };
    const autresLus = [...(lecture && lecture.ebay && Array.isArray(lecture.ebay.liste) ? lecture.ebay.liste : []), ...(lecture && Array.isArray(lecture.lbc) ? lecture.lbc : [])];
    const actuellesVente = new Map([...presentesVinted].map(([k, d]) => [k, { ...d }]));   // (presentesVinted reste Vinted seul : la sortie des cases le lit)
    for (const a of autresLus) {
      const k = a && a.numero != null ? cleNum(String(a.numero).trim()) : ''; const t = a ? dateAutre(a.depuis) : null; if (!k || t == null) continue;
      const d = actuellesVente.get(k) || { ids: new Set(), depuis: null };
      if (!Number.isFinite(d.depuisAutre) || t > d.depuisAutre) d.depuisAutre = t;
      actuellesVente.set(k, d);
    }
    const annuleeVente = (o) => classifyOrderStatus(String((o && o.status) || '')) === 'cancelled' || String((o && o.transaction_user_status) || '') === 'failed' || /retour|non\s+r[ée]clam/i.test(String((o && o.status) || ''));
    const ev = etatsVenteStock({ preuves: preuvesStock, ventes: Array.isArray(coqueVentes.ventes) ? coqueVentes.ventes : null, numeros, publies: vendusPublies, aExpPub: aExpCles,
      actuelles: actuellesVente, fermeesVendues, cle: cleNum,
      aExpedier: (o) => aExpedierVente(o), parti: (o) => !aExpedierVente(o) && statutDitParti(o.status, o.transaction_user_status), annulee: annuleeVente });
    return { presentesVinted, actuellesVente, fermeesVendues, ev };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preuvesStock, coqueVentes.ventes, lecture, numeros, vendusPublies, aExpCles]);
  const vendus = ev.vendus;
  // (1er janv., v20-stock) Deux articles PRÉSENTS sous un N°, jugés ici par la règle unique (`conflitsDeNumeros`) sur ce que le Stock
  // vient de lire — sans attendre qu'Annonces ait tourné sur cet appareil. Un même article en ligne deux fois (photo exacte, §5) : dispensé.
  // (1er janv.) `enCours` : ce qu'il juge se lit encore — « pas vérifiés » n'est dit qu'une fois la lecture finie (ou au bout de 20 s) ; dit pendant,
  // la ligne poussait le Stock de 68 px puis repartait (banc reperes-fixes, retour).
  const [lectureLongue, setLectureLongue] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setLectureLongue(true), 20000); return () => clearTimeout(t); }, []);
  const doublonsLus = React.useMemo(() => {
    const lectures = lecture && Array.isArray(lecture.vinted) ? lecture.vinted : null, ventes = coqueVentes.ventes;
    const enCours = !lectureLongue && (!lectures || !comptesLus || preuvesStock === undefined || (!Array.isArray(ventes) && !(Array.isArray(coqueVentes.ko) && coqueVentes.ko.length)));
    if (!lectures) return { cles: [], complet: false, enCours };
    const porteurs = porteursDuStock({ lectures, fiches: numeros, preuves: preuvesStock, ventes, cle: cleNum, aExpedier: aExpedierVente, annulee: (o) => classifyOrderStatus(String((o && o.status) || '')) === 'cancelled' });
    const memes = enLigneDeuxFois({ vinted: lectures, fiches: numeros, clePhoto: photoKey, cle: cleNum, memes: pairesFusionnees(load(CLE_FUSIONS, {}) || {}) }).vinted.map((g) => (g.annonces || []).map((a) => String(a.id)));
    return { enCours, cles: conflitsDeNumeros(porteurs, memes).map((c) => cleNum(c.numero)),
      complet: !!comptesLus && porteursComplets({ lectures, nComptes: (accounts || []).filter((a) => a && a.vinted_user_id != null).length, preuves: preuvesStock, ventes, ko: coqueVentes.ko }) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lecture, numeros, preuvesStock, coqueVentes.ventes, coqueVentes.ko, comptesLus, cleComptesStock, lectureLongue]);
  // (29 déc., revue Stock n° 2) `null` = la lecture des preuves a RATÉ : « pas su », jamais « lu ». Le repli `vrm_stock_vendus` est une
  // clé de l'appareil, sans fraîcheur (le défaut du 19 déc.) : « À ranger » dit « — » plutôt que proposer un article vendu.
  const preuvesLues = preuvesStock !== undefined && preuvesStock !== null;
  const preuvesEnCours = preuvesStock === undefined;
  const estVendu = (f) => vendus.has(cleNum(f.numero));
  // Vendu mais l'envoi pas lu : ni « en ligne », ni « vendu, à envoyer » (« pas su » ne compte dans aucun des deux) — il est dans « À vérifier ».
  const statutDe = (k) => (ev.envoiPasLu.has(k) ? null : statutEtagere(k, { actuelles: actuellesCles || new Set(), vendus, aPoster: aPosterCles }));
  const etatVenteDe = (k) => { const d = ev.etat.get(cleNum(k)); return d ? d.etat : null; };
  const memoV2 = React.useRef(null);   // (22 déc., stock-rapide) les rangées du Stock, gardées (plus bas)
  const memoV2f = React.useRef(null);  // (29 déc., revue stock) les mêmes, filtrées : le même tableau tant que rangées, ventes et cases n'ont pas changé
  // ── (22 déc., stock-rapide — Julien : « rapide même avec 1000 articles ») LE MODÈLE DU STOCK, CALCULÉ UNE FOIS ──────────
  // Tout ce qui suit ne dépend ni de la recherche, ni d'une feuille ouverte : gardé tant que ses entrées React (la liste
  // ci-dessous) et les clés du stockage qu'il lit n'ont pas changé (`useMemoLu`, src/memoLu.js). Avant : refait à chaque
  // touche — 8,9 s par touche à 3 000 articles (390, ×4). Le calcul lui-même n'a pas changé d'une ligne.
  const { doublonsVerifies, nEcartes, gardees, decisionsCycle, setARanger, cacheCases, articlesTries, garder, vcStock0, vcStock, aa, actuellesCles, fichesParCle, lusOk, vcNonJugeesCles, jugeable, neuvesArrivee, physRetours, retoursStock, retoursANumeroter, aPosterFiches, aPosterCles, cleVigAP, photoAP, etatsRangees, nomsVinted, annonceSC, ligneSC, enLigneSC, pasLusSC, optionsSitesSC, sitesSC, comptesTousSC, comptesSC, optionsComptesSC, gardeSC, correspondFiltre, reperesSC, filtreActif, fiches, vus, remises, ficheParCle, rangeeEtat, cleDeFiche, posee, parCase, tousCase, occupant, noteeIci, dblSigStock, doublonsStock, libelleRetour, photoKeyStock, regleAR, aRanger, clesARanger, comptesNoms, parEtat, articlesVus, nAffiche, nAConf, nMasq, articleRange, nRangees, nSansNum } = useMemoLu(() => {
  const horsCompte = comptesStockEcartes();   // relu ici : ses clés sont suivies par le mémo
  const declaree = indexDeclarees(numeros, pairsLost, cleNum);   // (29 déc., revue Stock n° 1) les déclarations indexées une fois
  const garder = { ...(load('vrm_stock_garde_hors_ligne', {}) || {}), ...(load('vrm_stock_garder', {}) || {}) };
  // Vestiaire : ses annonces jugées par la règle de Vestiaire, avec les N° du
  // moment (donnés par VRM, ou celui de Vinted qu'il a relié — `vrm_vc_liens`).
  const vcStock0 = lecture ? (lecture.vc ? annoncesVcStock({ lst: lecture.vc.lst, ventes: lecture.vc.ventes, auto: vcLocStock.auto }) : null) : undefined;
  // (9 déc., vendeur eBay seul) Un site absent de SES plateformes et JAMAIS lu (aucune ligne rangée) n'est pas une lecture qui
  // manque : il n'y vend pas. Vestiaire « jamais lu » ne fait plus « 12+ » ni « Pas lu : Vestiaire » chez un vendeur eBay seul.
  // Une lecture ratée (`null`) ou partielle reste dite ; un vendeur qui a Vestiaire dans ses plateformes, rien ne change.
  const vcStock = vcStock0 && vcStock0.lue === false && sitesStock && !sitesStock.includes('vestiaire') ? undefined : vcStock0;
  const aa = lecture ? annoncesActuelles({
    vinted: lecture.vinted.map((c) => (c.ok ? { ...c, masquees: masqueesPresentes(c.masquees, numeros, pairsLost) } : c)),
    numeros, ebay: lecture.ebay, lbc: lecture.lbc, vestiaire: vcStock, vendus, cle: cleNum, clePhoto: photoKey, ...optionsMemeArticle(),
  }) : null;
  // Une paire sous deux N° (même photo exacte, `aussi`) : chacun de ses N° est actuel.
  const actuellesCles = aa ? new Set(aa.articles.flatMap((a) => [a.cle, ...(a.aussi || []).map(cleNum)]).filter(Boolean)) : null;
  // Les fiches numérotées par N° : pour montrer une paire rangée qui n'est plus
  // une annonce actuelle, et savoir de quels comptes elle vient.
  const fichesParCle = {};
  for (const id of Object.keys(numeros)) {
    const f = numeros[id] || {}; const k = cleNum(f.numero); if (!k) continue;
    (fichesParCle[k] = fichesParCle[k] || []).push({ id, ...f });
  }
  // Toutes les lectures qui pourraient porter ce N° ont-elles répondu ? Sinon
  // « pas su » : la paire rangée n'est dite ni présente ni partie.
  const lusOk = new Set(lecture ? lecture.vinted.filter((c) => c.ok).map((c) => c.uid) : []);
  // Vestiaire : une lecture absente, ratée ou lue en partie, ou une annonce de
  // ce N° à l'état non dit ⇒ on ne dit rien de la paire rangée.
  const vcNonJugeesCles = new Set(aa ? (aa.vcNonJugees || []).map((x) => x.cle).filter(Boolean) : []);
  const jugeable = (k) => {
    if (!aa || !aa.su || !lecture.lbc || !lecture.ebay || (lecture.ebay.illisibles || []).length) return false;
    if (aa.manque.some((m) => m.plateforme === 'vestiaire') || vcNonJugeesCles.has(k)) return false;
    const cs = (fichesParCle[k] || []).map((f) => String(f.accountId || '')).filter(Boolean);
    return cs.length ? cs.every((u) => lusOk.has(u)) : lecture.vinted.every((c) => c.ok);
  };
  // (11 nov., lot rangement-guide) Les achats rangés à leur arrivée (fiche à publier, son achat par n° de transaction).
  const neuvesArrivee = {};
  for (const f of Object.values(load('vrm_fiches_neuves', {}) || {})) { if (f && f.origine === 'arrivee' && !f.retireeAt) { const k = cleNum(f.numero); if (k && !neuvesArrivee[k]) neuvesArrivee[k] = f; } }
  // (13 nov., point 29) Les articles revenus d'un retour PROUVÉ (remis à la main ou revenus tout seuls),
  // publiés avec les paires présentes par la règle `retoursEnCours` (src/retoursStock.js) : SON N°, la date
  // du retour lue. « À vérifier et remettre en ligne » ; aucun N° n'est changé ici.
  const physRetours = load('vinted_nums_physiques', null);
  const retoursStock = {};
  for (const a of (physRetours && Array.isArray(physRetours.retours) ? physRetours.retours : [])) { const k = cleNum(a && a.numero); if (k && !retoursStock[k]) retoursStock[k] = a; }
  const retoursANumeroter = physRetours ? (Number(physRetours.retoursANumeroter) || 0) : 0;
  // (1er déc., lot etagere-a-poster) LES FICHES PRÉPARÉES « À POSTER » (src/etagereStatut.js) : rangées avant d'être publiées.
  // Tant que les annonces actuelles ne sont pas lues, rien n'est dit « à poster » (pas su ≠ pas publiée).
  const aPosterFiches = aa && aa.su ? fichesAPoster(load('vrm_fiches_neuves', {}) || {}, { actuelles: actuellesCles || new Set(), vendus, cle: cleNum }) : {};
  const aPosterCles = new Set(Object.keys(aPosterFiches));
  const cleVigAP = [...aPosterCles].sort().join(',');
  const photoAP = (k, f) => vigAP[k] || (f && Array.isArray(f.photosOrigine) && f.photosOrigine[0]) || (f && f.photoAchat) || null;
  const etatsRangees = classerRangees({ slots, actuelles: actuellesCles, vendus, garder, jugeable, arrivees: new Set(Object.keys(neuvesArrivee)), retours: new Set(Object.keys(retoursStock)), aPoster: aPosterCles, cle: cleNum });
  // (5 déc., ligne-plateforme-partout) Le site et le compte d'un article = ceux de SES annonces, lues (src/stockAnnonces.js `sitesDe` :
  // le site de l'annonce, l'identifiant du compte qui l'a lue, son nom). Un article sans annonce lue (rangé, plus en ligne, à poster) n'a
  // aucun site : il n'est montré que sous « Toutes » — jamais un site deviné (§5). La règle : src/filtrePlateforme.js.
  const nomsVinted = new Map((lecture ? lecture.vinted : []).map((c) => [String(c.uid), c.nom]));
  const annonceSC = (x) => (x.plat === 'vinted'
    ? { site: 'vinted', compte: (x.compte && nomsVinted.get(String(x.compte))) || x.pseudo || '', compteCle: x.compte ? 'vinted:' + x.compte : '' }
    : { site: x.plat, compte: x.pseudo || '', compteCle: x.compte ? x.plat + ':' + x.compte : '' });
  const ligneSC = (f) => ({ annonces: (Array.isArray(f && f.sites) ? f.sites : []).map(annonceSC) });
  const enLigneSC = aa ? partagerParEtat(aa.articles).enLigne.map(ligneSC) : [];
  const pasLusSC = aa ? [...new Set(aa.manque.filter((x) => x.plateforme !== 'vinted' || !aa.articles.some((a) => (a.plateformes || []).includes('vinted'))).map((x) => x.plateforme))].filter((id) => !sitesStock || sitesStock.includes(id)) : [];
  const optionsSitesSC = optionsSites(enLigneSC, { pasLus: pasLusSC });
  const sitesSC = sitesEffectifs(choixSitesSC.join(','), optionsSitesSC);
  const comptesTousSC = optionsComptesArticles(enLigneSC);
  const comptesSC = comptesEffectifs(choixComptesSC, comptesTousSC);
  const optionsComptesSC = optionsComptesArticles(enLigneSC.filter(gardeSitesComptes(sitesSC, []))).filter((c) => !sitesSC.length || sitesSC.includes(c.site));
  const gardeSC = gardeSitesComptes(sitesSC, comptesSC);
  const correspondFiltre = (f) => gardeSC(ligneSC(f));
  // Les repères d'une rangée (bancs, lecteurs de la page) : les sites et les comptes de SES annonces, rien quand rien n'est lu.
  const reperesSC = (f) => { const L = ligneSC(f).annonces; return { scSites: [...new Set(L.map((x) => x.site))].join(','), scComptes: [...new Set(L.map((x) => (x.compte ? (x.compteCle || x.site + ':nom:' + x.compte) : '')).filter(Boolean))].join('|') }; };
  const filtreActif = sitesSC.length > 0 || comptesSC.length > 0;
  // Les articles montrés : les annonces actuelles (avec un N°), puis les paires
  // RANGÉES qui ne le sont plus (vendues, plus en ligne, gardées, pas su).
  const fiches = [];
  const vus = new Set();
  for (const a of (aa ? aa.articles : [])) {
    if (!a.cle || vus.has(a.cle)) continue; vus.add(a.cle);
    const v = (fichesParCle[a.cle] || [])[0];
    const fa = { id: a.ids[0], numero: a.numero, title: a.titre, photo: a.photo || (v && v.photo) || null, plateformes: a.plateformes, comptes: a.comptes, aussi: a.aussi, etatAnnonce: a.etat, actuelle: true, sites: Array.isArray(a.sites) ? a.sites : [] };
    fiches.push(fa);
    // Son autre N° (même photo) : la même paire, montrée sous CE numéro s'il est dans une case.
    for (const n of (a.aussi || [])) { const kn = cleNum(n); if (kn && !vus.has(kn)) { vus.add(kn); if (slots[kn]) fiches.push({ ...fa, id: fa.id + ':' + kn, numero: n, aussi: [a.numero], doublure: true }); } }
  }
  for (const k of Object.keys(etatsRangees)) {
    if (vus.has(k)) continue;
    const tout = fichesParCle[k] || [];
    if (tout.length && tout.every((f) => horsCompte(f))) continue;   // compte écarté : pas montrée (comme avant)
    const f = tout.find((x) => !horsCompte(x)) || null; const j = (journal || {})[k];
    vus.add(k);
    const na = neuvesArrivee[k] || aPosterFiches[k] || null;
    fiches.push({ id: f ? f.id : (na ? 'neuve:' + na.id : 'n:' + k), numero: f ? f.numero : (na && na.numero) || (j && j.num) || k, title: (f && f.title) || (na && na.titre) || (j && j.titre) || '', photo: (f && f.photo) || (aPosterFiches[k] ? photoAP(k, aPosterFiches[k]) : null) || (na && na.photoAchat) || null, plateformes: [], comptes: f && f.accountId ? [String(f.accountId)] : [], aussi: [], actuelle: false, rangee: etatsRangees[k], retour: retoursStock[k] || null, aPoster: aPosterCles.has(k) });
  }
  // (1er déc., lot etagere-a-poster) Une fiche « À poster » SANS case : elle attend dans « À ranger », sous SON N° réservé.
  for (const k of [...aPosterCles].sort(triNum)) {
    if (vus.has(k) || slots[k]) continue;
    const ea = aPosterFiches[k];
    vus.add(k); fiches.push({ id: 'neuve:' + ea.id, numero: ea.numero, title: ea.titre || '', photo: photoAP(k, ea), plateformes: [], comptes: [], aussi: [], actuelle: false, aPoster: true });
  }
  // (13 nov., point 29) Un article REVENU d'un retour, sans case : il attend dans « À ranger », sous SON N°.
  for (const k of Object.keys(retoursStock)) {
    if (vus.has(k) || slots[k]) continue;
    const tout = fichesParCle[k] || [];
    if (tout.length && tout.every((x) => horsCompte(x))) continue;
    const f = tout.find((x) => !horsCompte(x)) || null; const a = retoursStock[k];
    vus.add(k); fiches.push({ id: f ? f.id : 'retour:' + k, numero: f ? f.numero : a.numero, title: (f && f.title) || a.titre || '', photo: (f && f.photo) || null, plateformes: [], comptes: f && f.accountId ? [String(f.accountId)] : [], aussi: [], actuelle: false, remise: true, retour: a });
  }
  // Une paire REMISE à la main (« Remettre », sa case prise) attend dans « À
  // ranger », même hors des annonces actuelles : il a dit qu'elle est chez lui.
  const remises = load('vrm_stock_garder', {}) || {};
  for (const k of Object.keys(remises)) {
    if (vus.has(k) || slots[k]) continue;
    const f = (fichesParCle[k] || []).find((x) => !horsCompte(x) && !declaree(x.id)); if (!f) continue;
    if (!resteAuStock(f, { pose: false, vendus, physiques: null, garder: remises, cle: cleNum })) continue;
    vus.add(k); fiches.push({ id: f.id, numero: f.numero, title: f.title || '', photo: f.photo || null, plateformes: [], comptes: [], aussi: [], actuelle: false, remise: true });
  }
  const ficheParCle = {}; fiches.forEach((f) => { const k = cleNum(f.numero); if (k && !ficheParCle[k]) ficheParCle[k] = f; });
  const rangeeEtat = (f) => etatsRangees[cleNum(f.numero)] || null;

  const cleDeFiche = (f) => cleNum(f.numero);
  // Rangée si l'un de ses N° (le sien, ou l'autre N° de la même paire) a une case.
  const posee = (f) => !!slots[cleDeFiche(f)] || (f.aussi || []).some((n) => !!slots[cleNum(n)]);
  // (15 nov., étagères) LES CASES INDEXÉES une fois par rendu (1 000 paires : plus de balayage de toutes les cases pour
  // chaque case dessinée). `parCase` : la paire MONTRÉE d'une case ; `noteeCase` : un N° noté là mais pas montré ici
  // (compte écarté, lecture pas encore arrivée) — sa case est PRISE, jamais dite libre.
  const parCase = new Map(), noteeCase = new Map();
  // (1er déc., etagere-plusieurs) `tousCase` : TOUS les N° d'une case (plusieurs articles côte à côte), montrés ou non.
  const tousCase = new Map();
  for (const c of Object.keys(slots)) { const v = slots[c]; if (!v || v.m == null) continue; const kc = String(v.m) + ':' + Number(v.i); if (!tousCase.has(kc)) tousCase.set(kc, []); tousCase.get(kc).push(c); if (ficheParCle[c]) { if (!parCase.has(kc)) parCase.set(kc, ficheParCle[c]); } else if (!noteeCase.has(kc)) noteeCase.set(kc, c); }
  const occupant = (mid, i) => parCase.get(String(mid) + ':' + Number(i)) || null;
  const noteeIci = (mid, i) => (parCase.has(String(mid) + ':' + Number(i)) ? null : (noteeCase.get(String(mid) + ':' + Number(i)) || null));
  const dblSigStock = load('vrm_num_doublons', null);
  const doublonsStock = new Set((dblSigStock && Array.isArray(dblSigStock.nums) ? dblSigStock.nums : []).map((x) => cleNum(x)).filter(Boolean));
  // (1er janv., v20-stock) + le calcul du Stock lui-même (`doublonsLus`, plus haut) : complet, il remplace une publication vieille.
  if (doublonsLus.complet && !doublonsPublicationFraiche(dblSigStock)) doublonsStock.clear();
  for (const k of doublonsLus.cles) if (k) doublonsStock.add(k);
  // (29 déc., revue Stock n° 3) Le seul rouge (deux articles sous un N°) vient de la publication d'Annonces (`vrm_num_doublons`, clé de
  // l'APPAREIL). Absente ou relue il y a plus de 24 h ⇒ « doublons pas vérifiés », DIT — jamais un ensemble vide présenté comme « aucun ».
  const doublonsVerifies = doublonsLus.complet || doublonsPublicationFraiche(dblSigStock) ? true : doublonsLus.enCours ? null : false;
  // « À ranger » : les annonces actuelles SANS case (et les paires remises à la main).
  // (13 nov., point 29) « Retour du 2 oct. — à vérifier et remettre en ligne » : la date LUE, sinon rien.
  const libelleRetour = (a) => { const t = Date.parse((a && a.date) || ''); const d = isFinite(t) ? new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) : ''; return d ? tr('stock.retourDu', { date: d }) : tr('stock.retourSansDate'); };   // (29 déc., revue Stock n° 24) traduit
  // (1er déc., etagere-a-poster) Une photo PRÉPARÉE (dataURL de la ligne studio) n'est jamais une identité de fichier : deux
  // fiches aux photos identiques restent DEUX articles (§5 : jamais réunis par ressemblance).
  const photoKeyStock = (p) => (/^data:/i.test(String(p || '')) ? null : photoKey(p));
  // (4 déc., Julien : « ne me propose plus comme articles à ranger des articles que j'ai vendus ») Une paire VENDUE (preuve de
  // vente, toutes plateformes : `vrm_stock_vendus`) n'est JAMAIS à ranger — ni comptée, ni dans la séance, ni une case proposée.
  // Déjà rangée, elle garde sa case jusqu'à sa sortie (règles de sortie existantes) : rien n'est déplacé ici.
  // ⚠️ (19 déc., Julien : « que les articles qui sont en ligne, ou qui sont en fiche de préparation avant d'être postés ») LA règle
  // unique `regleARanger` (src/stockARanger.js) : en ligne, fiche préparée « à poster » — rien d'autre (masquées et « à confirmer » à part) (un retour
  // ou un article remis qui n'est ni en ligne ni préparé n'y est plus) ; lecture pas faite ⇒ `n` null (« — »), jamais 0.
  const regleAR = regleARanger({ fiches: fiches.slice().sort((a, b) => triNum(a.numero, b.numero)), su: !!(aa && aa.su) && preuvesLues, auMoins: !!(aa && aa.auMoins), lectureManque: !!(aa && aa.manque.length),   // (27 déc.) tant que les ventes ne sont pas lues, RIEN n'est proposé : un vendu y passait le temps de la lecture
    posee, estVendu, correspond: correspondFiltre, filtreActif, cle: cleNum, clePhoto: photoKeyStock, ...optionsMemeArticle() });
  const aRanger = regleAR.liste
    .map((f) => ({ ...f, aussi: [...new Set([...((ficheParCle[cleNum(f.numero)] || {}).aussi || []), ...(f.aussi || [])])] }));
  // (15 nov., Julien : « on range une ANNONCE, pas un achat ») UNE CASE PROPOSÉE PAR ARTICLE à ranger, dans l'ordre
  // de la liste, jamais la même à deux (src/ouRanger.js, `casesProposees`). Un article hors de la liste (vendu, plus
  // en ligne, filtré) reçoit la case qui suit toutes celles déjà proposées. `null` = pas su ou plus de case libre.
  const clesARanger = aRanger.map(cleDeFiche).filter(Boolean).join('|');
  const setARanger = new Set(aRanger.map(cleDeFiche).filter(Boolean));   // (22 déc., stock-rapide) « peut ranger ? » sans parcourir la liste
  const comptesNoms = new Map((lecture ? lecture.vinted : []).map((c) => [c.uid, c.nom]));
  // (11 nov., lot DJ4) Le Stock = les paires EN LIGNE ; « à confirmer » et « masquées par Vinted »
  // sont dites à part (`partagerParEtat`, src/stockAnnonces.js), jamais mêlées.
  // (19 déc., stock-sans-vendus) Vendu ET expédié : plus au Stock (une annonce restée en ligne chez Vinted après la vente n'en refait pas un article).
  const parEtat = partagerParEtat(aa ? aa.articles.filter((a) => correspondFiltre(a) && !(a.cle && ev.expedies.has(a.cle))) : []);
  const articlesVus = parEtat.enLigne;
  const nAffiche = articlesVus.length;
  const nAConf = parEtat.aConfirmer.length;
  const nMasq = parEtat.masquees.length;
  const articleRange = (a) => !!a.cle && (!!slots[a.cle] || (a.aussi || []).some((n) => !!slots[cleNum(n)]));
  const nRangees = articlesVus.filter(articleRange).length;
  const nSansNum = articlesVus.filter((a) => !a.cle).length;
  // (22 déc., stock-rapide) Ce que montre chaque case, calculé une fois par état du stock (la vue d'ensemble relisait les 2 500
  // cases à chaque rendu : places libres de chaque meuble, dessin de chaque meuble).
  const cacheCases = new Map();
  // (22 déc., stock-rapide) La liste triée une fois (rangées d'abord, puis par N°) : la liste d'avant et les rangées du Stock la lisent.
  const articlesTries = articlesVus.slice().sort((a, b) => (articleRange(a) - articleRange(b)) || triNum(a.numero, b.numero));
  // (29 déc., revue Stock n° 1) Calculés ICI, une fois par état du stock (avant : à chaque rendu, chaque touche tapée, avec
  // `annonceDeclareePartie` qui reparcourait toutes les déclarations pour chaque fiche) ; le test bon marché d'abord.
  const nEcartes = Object.keys(numeros).filter((id) => { const f = { id, ...(numeros[id] || {}) }; return String(f.numero == null ? '' : f.numero).trim() && horsCompte(f) && !declaree(f.id); }).length;
  const decisionsCycle = load('vrm_cycle_decisions', {}) || {};
  const gardees = (() => {
    const out = []; const vusG = new Set(aa ? aa.articles.flatMap((a) => [a.cle, ...(a.aussi || []).map(cleNum)]).filter(Boolean) : []);
    for (const id of Object.keys(decisionsCycle)) {
      const d = decisionsCycle[id]; if (!d || (d.choix !== 'chez-moi' && d.choix !== 'remise')) continue;
      const f = numeros[id]; if (!f) continue; const k = cleNum(f.numero); if (!k || vusG.has(k) || vendus.has(k)) continue;
      if (horsCompte({ id, ...f }) || declaree(id)) continue;
      vusG.add(k); out.push({ id, numero: String(f.numero), titre: f.title || '', photo: f.photo || null });
    }
    return out.sort((x, y) => triNum(x.numero, y.numero));
  })();
  return { doublonsVerifies, nEcartes, gardees, decisionsCycle, setARanger, cacheCases, articlesTries, garder, vcStock0, vcStock, aa, actuellesCles, fichesParCle, lusOk, vcNonJugeesCles, jugeable, neuvesArrivee, physRetours, retoursStock, retoursANumeroter, aPosterFiches, aPosterCles, cleVigAP, photoAP, etatsRangees, nomsVinted, annonceSC, ligneSC, enLigneSC, pasLusSC, optionsSitesSC, sitesSC, comptesTousSC, comptesSC, optionsComptesSC, gardeSC, correspondFiltre, reperesSC, filtreActif, fiches, vus, remises, ficheParCle, rangeeEtat, cleDeFiche, posee, parCase, tousCase, occupant, noteeIci, dblSigStock, doublonsStock, libelleRetour, photoKeyStock, regleAR, aRanger, clesARanger, comptesNoms, parEtat, articlesVus, nAffiche, nAConf, nMasq, articleRange, nRangees, nSansNum };
  }, [lecture, numeros, slots, meubles, journal, pairsLost, vcLocStock, choixSitesSC.join(','), choixComptesSC.join(','), sitesStock ? sitesStock.join(',') : null, vigAP, vendus, aExpCles, ev, preuvesLues, doublonsLus]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!cleVigAP) return undefined; let vivant = true;
    lireVignettesStudio(STUDIO_BASE, cleNum, cleVigAP.split(',')).then((v) => { if (vivant && v) setVigAP((o) => ({ ...o, ...v })); });
    return () => { vivant = false; };
  }, [cleVigAP]);
  const barreSC = aa && aa.su ? <div className="n-fsc-colle sm-fsc" data-fsc-haut="" data-stock-fsc-sites={sitesSC.join(',') || 'tous'} data-stock-fsc-comptes={comptesSC.join(',') || 'tous'}>
    <BarreSitesComptes ecran="stock" seulSansToutes seulSansNombre total={enLigneSC.length} sites={optionsSitesSC} choixSites={sitesSC} onSites={poserSitesSC}
      comptes={optionsComptesSC.map((c) => ({ cle: c.cle, libelle: c.libelle, site: c.site, n: c.n }))} choixComptes={comptesSC} onComptes={poserComptesSC}/>
  </div>
    // (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») Avant la lecture des annonces, la MÊME rangée (Toutes · Comptes) tient
    // sa place : elle arrivait après la recherche et poussait tout l'écran de 50 px.
    : <div className="n-fsc-colle sm-fsc" data-fsc-haut="" data-stock-fsc-sites="" aria-busy="true">
      <BarreSitesComptes ecran="stock" total={null} sites={[]} choixSites={[]} onSites={() => {}} comptes={[]} choixComptes={[]} onComptes={() => {}}/>
    </div>;
  // Toute écriture des cases passe par la gravité des meubles qu'elle touche (`tasserApres`, src/stockEtageres.js) :
  // une case n'est vide que si AUCUNE entrée ne la désigne (paire montrée ou non). Rend { slots, descentes, phrase } ;
  // la phrase (« N°34 et N°35 sont descendus d'un cran ») est dite par l'appelant, avec son propre message.
  const ecrireSlots = (u, ms, ids = []) => {
    const slots = slotsRef.current || slotsVus;   // (29 déc., revue stock) la base VIVANTE : une case changée pendant une question n'est jamais réécrite
    const r = tasserApres(slots, u, ms || meubles, ids); ecrireSlotsBrut(r.slots);
    const phrase = phraseDescentes(r.descentes);
    const bougent = [...r.descentes, ...(r.chutes || [])];
    if (bougent.length) { const b = {}; bougent.forEach((d) => { b[d.cle] = (b[d.cle] || 0) + d.crans; }); setTombes(b); setTimeout(() => setTombes({}), 700); }
    if (r.descentes.length) setDescente({ m: r.descentes[0].m, texte: phrase, cles: [...new Set(r.descentes.map((d) => d.cle))] });
    return { ...r, phrase };
  };
  const propositions = React.useMemo(() => casesProposees({ meubles, slots, cles: clesARanger ? clesARanger.split('|') : [] }), [meubles, slots, clesARanger]);
  const caseProposeeDe = (cle) => {
    const k = cleNum(cle); if (!k || !propositions) return null;
    if (Object.prototype.hasOwnProperty.call(propositions, k)) return propositions[k];
    const r = casesProposees({ meubles, slots, cles: [...(clesARanger ? clesARanger.split('|') : []), k] });
    return r ? r[k] || null : null;
  };
  const filtre = q.trim().toLowerCase();
  // Plusieurs mots : tous doivent y être (« nike 42 noir »). Un N° seul se juge
  // par IDENTITÉ (« 12 » ne montre pas la N°128) ; un mot cherche aussi le titre.
  const sansAccent = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // (29 déc., revue stock) « N12 » peut être un VRAI N° (série N, NO… : les modèles de numérotation le permettent) : le texte tapé
  // est d'abord jugé tel quel ; le préfixe « n », « no », « num » n'est ôté que devant un chiffre (« n 12 », « no12 »), et seulement
  // si aucun article ne porte le N° tapé. « n° », « # », « numero » s'ôtent toujours (ils ne sont jamais une série).
  const brutQ = sansAccent(filtre);
  const brutConnu = !!brutQ && !/\s/.test(brutQ) && /\d/.test(brutQ) && !!cleNum(brutQ) && fiches.some((f) => cleNum(f.numero) === cleNum(brutQ));
  const motsQ = (brutConnu ? brutQ : brutQ.replace(/^(numero|n°|#)\.?\s*(?=\w*\d)/, '').replace(/^(num|no|n)\.?\s*(?=\d)/, '')).split(/\s+/).filter(Boolean);
  // (29 déc., revue Stock n° 28, 32, 46) La règle de src/stockRecherche.js : un N° par IDENTITÉ (un mot ou plusieurs), une pointure
  // « 42.5 » jamais prise pour la N°425 ; les expressions bâties une fois par requête, la clé de chaque N° calculée une fois pour le tri.
  const { qEstNum, correspond: correspondQ, exactNum } = rechercheStock(motsQ, { cle: cleNum, sansAccent });
  const correspond = (f) => (!filtre ? true : correspondQ(f));
  const resultats = filtre ? (() => {
    const L = fiches.filter(correspond); const kN = new Map(L.map((f) => [f, [exactNum(f) ? 1 : 0, +cleNum(f.numero) || 0]]));
    return L.sort((a, b) => (kN.get(b)[0] - kN.get(a)[0]) || (kN.get(a)[1] - kN.get(b)[1]));
  })() : [];
  const ouEst = (f) => ouDansMeubles(f.numero, meubles, slots);
  // ── (19 déc., stock-sans-vendus) VENDU ET EXPÉDIÉ ⇒ SORTI DU STOCK TOUT SEUL, ICI AUSSI ───────────────────────────────────────
  // La sortie automatique ne tournait que sur l'écran Ventes (`sortirPartisDuStock`) : sans lui, la case d'un article parti restait
  // prise. Même règle (`libererCasesPartis`, src/stockSortie.js) : la vente PROUVÉE, le statut de la plateforme dit le colis parti
  // (`ev.expedies`), aucune annonce présente ne porte encore ce N° (§5 : son annonce lue en ligne contredit la vente ⇒ rien), jamais
  // une paire « Remettre » (`garder`). Seule la CASE se libère : le N° ne change jamais.
  const cleExpSortir = ev.su && Array.isArray(coqueVentes.ventes)
    ? [...ev.expedies].filter((k) => slots[k] && !garder[k] && !presentesVinted.has(k) && !(actuellesCles && actuellesCles.has(k))).sort().join(',') : '';
  React.useEffect(() => {
    if (!cleExpSortir || !isCloudReady()) return;
    const cand = cleExpSortir.split(',').map((k) => { const f = ficheParCle[k] || (fichesParCle[k] || [])[0] || null; const d = ev.etat.get(k);
      return { cle: k, num: String((f && f.numero) || k), tx: (d && d.tx) || '', titre: (f && (f.title || f.titre)) || '', statut: tr('stx.sortie.statut'), plateforme: 'Vinted', auto: true }; });
    const r = libererCasesPartis({ slots: slotsRef.current || {}, meubles: load('vrm_meubles', []) || [], candidats: cand, garder: load('vrm_stock_garder', {}) || {}, cle: cleNum });   // (29 déc.) la copie VIVANTE (une case posée il y a moins de 500 ms n'est pas encore sur l'appareil)
    if (!r.sortis.length) return;
    saveTout('vrm_slots', r.slots);
    // (29 déc., revue Stock n° 30) La sortie PROUVÉE est appliquée à l'écran directement (copie vivante, base de la fusion, état) : la
    // fusion de `relire` ne la prend plus pour « une case changée par l'écran » qui la garderait au plan.
    slotsRef.current = r.slots; baseSlotsRef.current = r.slots; setSlots(r.slots);
    const lim = Date.now() - 60 * 86400000; const j = {}; const ancien = load('vrm_stock_sortis', {}) || {};
    for (const k in ancien) if (ancien[k] && ancien[k].at > lim) j[k] = ancien[k];
    for (const x of r.sortis) j[x.cle] = x;
    saveTout('vrm_stock_sortis', j);
    try { window.dispatchEvent(new CustomEvent('vrm:stock-slots')); } catch (_) {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleExpSortir]);
  // ── (19 déc.) CE QUI EST MONTRÉ : « À expédier » (vendu, encore là, avec SON N° et SA case), « À vérifier » (pas sûr : il reste),
  // et ce qui a bougé — pendant l'écran (une animation, une phrase) ou depuis la dernière visite (UNE ligne, jamais une carte).
  const ficheDeCle = (k) => ficheParCle[k] || (fichesParCle[k] || []).map((f) => ({ ...f, title: f.title || '' }))[0] || null;
  const lignesAExpedier = ev.su || aExpCles.size ? [...ev.aExpedier].map((k) => { const f = ficheDeCle(k); if (!f) return null; const d = ev.etat.get(k);
    return { cle: k, numero: String(f.numero || k), titre: f.title || '', photo: f.photo || null, ou: ouEst({ numero: f.numero || k }), etat: d ? d.etat : 'vendue' }; }).filter(Boolean).sort((a, b) => triNum(a.numero, b.numero)) : [];
  const lignesAVerifier = [...[...ev.aVerifier].filter(([k]) => actuellesVente.has(k) || slots[k]), ...(coqueVentes.ventes === undefined ? [] : [...ev.envoiPasLu].filter((k) => slots[k] || !ev.partisDit.has(k))).map((k) => [k, 'envoi-pas-lu'])].map(([k, raison]) => { const f = ficheDeCle(k); if (!f) return null;
    return { cle: k, numero: String(f.numero || k), titre: f.title || '', photo: f.photo || null, ou: ouEst({ numero: f.numero || k }), raison }; }).filter(Boolean).sort((a, b) => triNum(a.numero, b.numero));
  const pretImage = !!(ev.su && aa && aa.su && lecture && Array.isArray(coqueVentes.ventes));
  const presentsCles = pretImage ? [...new Set([...aRanger.map(cleDeFiche), ...Object.keys(slots).filter((k) => ficheParCle[k] && !vendus.has(k)), ...aPosterCles].filter((k) => k && !vendus.has(k)))] : [];
  const imgCle = pretImage ? presentsCles.slice().sort().join(',') + '|' + [...ev.restants].sort().join(',') + '|' + [...ev.expedies].sort().join(',') : '';
  const [depuisVisite, setDepuisVisite] = React.useState(null);
  const [mouvements, setMouvements] = React.useState({ partants: [], arrivants: [] });
  const imgRef = React.useRef(null);
  const aExpVusRef = React.useRef([]);   // les lignes « À expédier » du dernier rendu (la case d'une ligne qui part)
  React.useEffect(() => {
    if (!imgCle) return undefined;
    const img = imageStock({ presents: presentsCles, expedies: ev.expedies, vendus: ev.restants });
    const cleVu = 'vrm_stock_vu:' + String((AUTH.user && AUTH.user.id) || '');
    if (!imgRef.current) {
      let avant = null; try { avant = JSON.parse(localStorage.getItem(cleVu) || 'null'); } catch (_) { avant = null; }
      const d = depuisDerniereVisite(avant, { presents: img.presents, expedies: img.expedies, vendus: img.vendus });
      if (d && (d.retires.length || d.revenus.length)) setDepuisVisite(d);
    } else {
      const ch = changementsStock(imgRef.current, img);
      const num = (k) => String((ficheDeCle(k) || {}).numero || k);
      // UN toast (l'île n'en montre qu'un) : la phrase précise quand une seule sorte a bougé, sinon « Stock à jour · 1 retiré, 1 revenu ».
      const sortes = [ch.sortis, ch.revenus, ch.aExpedier].filter((x) => x.length).length;
      if (sortes > 1) toast(tr('stx.toast.mix', { liste: [
        ch.sortis.length ? tr(ch.sortis.length === 1 ? 'stx.depuis.retire' : 'stx.depuis.retires', { n: nombre(ch.sortis.length) }) : '',
        ch.revenus.length ? tr(ch.revenus.length === 1 ? 'stx.depuis.revenu' : 'stx.depuis.revenus', { n: nombre(ch.revenus.length) }) : '',
        ch.aExpedier.length ? tr('stx.mix.aExpedier', { n: nombre(ch.aExpedier.length) }) : ''].filter(Boolean).join(', ') }));
      else if (ch.sortis.length) toast(ch.sortis.length === 1 ? tr('stx.toast.sorti', { num: num(ch.sortis[0]) }) : tr('stx.toast.sortis', { n: nombre(ch.sortis.length) }));
      else if (ch.revenus.length) toast(ch.revenus.length === 1 ? tr('stx.toast.revenu', { num: num(ch.revenus[0]) }) : tr('stx.toast.revenus', { n: nombre(ch.revenus.length) }));
      else if (ch.aExpedier.length) toast(ch.aExpedier.length === 1 ? tr('stx.toast.vendu', { num: num(ch.aExpedier[0]) }) : tr('stx.toast.vendus', { n: nombre(ch.aExpedier.length) }));
      if (ch.sortis.length || ch.revenus.length || ch.aExpedier.length) {
        // La ligne qui part garde SA place et SA case (celle du rendu d'avant) le temps de glisser : on voit ce qui sort, et d'où.
        const avantL = new Map((aExpVusRef.current || []).map((l) => [l.cle, l]));
        const partants = ch.sortis.map((k) => { const a = avantL.get(k); if (a) return { ...a, etat: 'expedie', partant: true }; const f = ficheDeCle(k) || {}; return { cle: k, numero: String(f.numero || k), titre: f.title || '', photo: f.photo || null, ou: null, etat: 'expedie', partant: true }; });
        setMouvements({ partants, arrivants: [...ch.revenus, ...ch.aExpedier], at: Date.now() });
      }
    }
    imgRef.current = img; try { localStorage.setItem(cleVu, JSON.stringify(img)); } catch (_) {}
    return undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgCle]);
  // APRÈS l'effet de l'image (même rendu : il lit d'abord les lignes d'avant) : les lignes « À expédier » de ce rendu.
  React.useEffect(() => { aExpVusRef.current = lignesAExpedier; });
  React.useEffect(() => {
    if (!mouvements.partants.length && !mouvements.arrivants.length) return undefined;
    const t = setTimeout(() => setMouvements({ partants: [], arrivants: [] }), 1400);
    return () => clearTimeout(t);
  }, [mouvements]);
  // Montrer une paire : défiler jusqu'à SA case et la faire clignoter.
  const montrer = (f) => {
    const k = cleDeFiche(f); setFlash(k); setQ(''); setCibles([k]);   // la liste se referme, la case reste désignée
    setTimeout(() => setFlash((x) => (x === k ? null : x)), 4000);
  };
  // Défiler APRÈS le rendu (la liste vient de se refermer, la page a bougé).
  React.useEffect(() => {
    if (!flash) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => {
      try {
        const el = document.querySelector(`[data-case-num="${CSS.escape(flash)}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // (16 nov., stock-mieux) Un meuble qui défile de côté : la case est centrée DANS son meuble (jamais sous le
          // fondu du bord). Seul le meuble défile de côté — `inline` de scrollIntoView poussait aussi la page.
          const d = el.closest('.vrm-s2d-defile');
          if (d && d.scrollWidth > d.clientWidth + 2) { const a = d.getBoundingClientRect(), q = el.getBoundingClientRect(); d.scrollTo({ left: d.scrollLeft + (q.left + q.width / 2) - (a.left + a.width / 2), behavior: 'smooth' }); }
        }
      } catch (_) {}
    }));
    return () => cancelAnimationFrame(id);
  }, [flash]);
  // Ordinateur : un chiffre tapé n'importe où sur le Stock ouvre la recherche.
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      if (document.querySelector('[data-stock-modale]') || document.querySelector('[data-inventaire]')) return;   // l'inventaire garde ses chiffres
      const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code || '');
      if (!m) return;
      e.preventDefault(); setQ(m[1]); setCibles([]);
      setTimeout(() => { try { chercheRef.current && chercheRef.current.focus(); } catch (_) {} }, 0);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  // (5 nov.) Ce qui est dans une case et n'est plus une annonce actuelle.
  const vendSortir = fiches.filter((f) => rangeeEtat(f) === 'vendue');
  const plusEnLigne = fiches.filter((f) => rangeeEtat(f) === 'plusenligne');
  const rangeesPasSu = fiches.filter((f) => rangeeEtat(f) === 'passu');
  const nVendus = vendSortir.length;

  // ⚠️⚠️ 1er nov. (audit X7) — UNE CASE OCCUPÉE DEMANDE. Avant, toucher par erreur
  // une case pleine y posait la paire et renvoyait l'OCCUPANTE dans « À ranger »
  // sans un mot (le toast ne parlait que de la nouvelle) : son carton restait dans
  // la case, « Où est la N°12 ? » ne la trouvait plus, et le plan mentait. Une case
  // qui porte une paire PRÉSENTE (`ficheParCle`) pose la question : échanger (si la
  // paire qu'on range avait une place), choisir la nouvelle case de l'occupante, ou
  // la remettre « À ranger » — chaque issue DITE ; « Annuler » ne change rien.
  // (17 nov.) `opts.muet` : la séance « Ranger » du nouveau design dit elle-même la pose (« ✓ N°201 · … », la case FINALE) ;
  // un échange avec une occupante (`suite`) se dit toujours ici.
  const poser = async (cle, mid, i, opts = {}) => {
    let u = { ...(slotsRef.current || slots) };
    const ancien = u[cle];
    const m = meubles.find((x) => x.id === mid); const f = ficheParCle[cle];
    const ici = (mm, ii) => { if (!mm) return tr('stock.cetteCase'); const p = placeDansMeubles(ii, mm); return tr('stock.rangeeColonne', { name: String(mm.name), rangee: String(p.rangee), colonne: String(p.colonne) }); };   // (29 déc., revue Stock n° 18) traduit
    let suite = null;
    // (1er déc., lot etagere-plusieurs — Julien : « 3 pulls sur le même niveau qu'une paire de chaussures […] ils sont
    // rangés à côté ») PLUSIEURS ARTICLES DANS UNE CASE (src/caseCapacite.js) : chacun garde SON N° (sa clé), c'est la
    // PLACE qui se partage. Une case qui a encore de la place le reçoit À CÔTÉ, sans question ; une case PLEINE demande
    // d'abord « À côté · la case tient N » (SON toucher écrit la place de la case, `places` du meuble) — puis les choix
    // d'hier quand une seule paire montrée l'occupe. « Annuler » ne change rien.
    const pc = poseDansCase({ meubles, slots: u, cle, mid, i });
    let mPlaces = null;
    if (pc.etat === 'acote') {
      suite = tr('cap.aCoteDe', { nums: pc.autres.map((k) => 'N°' + ((ficheParCle[k] || {}).numero || k)).join(', ') });
    } else if (pc.etat === 'pleine') {
      const nums = pc.autres.map((k) => 'N°' + ((ficheParCle[k] || {}).numero || k)).join(', ');
      const unSeul = pc.autres.length === 1;
      const fo = unSeul ? ficheParCle[pc.autres[0]] : null;
      const mAncien = ancien ? meubles.find((x) => x.id === ancien.m) : null;
      const options = choixPlaces(pc.n).map((n) => ['places' + n, tr('cap.aCote', { n })]);
      if (fo && ancien && mAncien) options.push(['echanger', tr('stock.echangerCase', { a: String(fo.numero), b: String(f ? f.numero : cle), ici: String(ici(mAncien, ancien.i)) })]);
      if (fo) { options.push(['choisir', tr('stock.choisirNouvelleCase', { num: String(fo.numero) })]); options.push(['aranger', tr('stock.repartARanger', { num: String(fo.numero) })]); }
      if (unSeul && !fo) options.push(['liberer', tr('etag.caseNoteeLiberer', { num: String(pc.autres[0]) })]);
      // (15 nov., étagères) Une case qui porte un N° PAS MONTRÉ ici (compte écarté, lecture pas encore arrivée) n'est pas
      // libre : la libérer est SON clic (une sortie qu'il prouve), le N° de l'autre ne change jamais.
      const notee = unSeul && !fo;
      const choix = await askChoix({
        title: fo ? tr('stock.contientDeja', { ici: String(ici(m, i)), numero: String(fo.numero) }) : notee ? tr('etag.caseNotee', { num: String(pc.autres[0]) }) : tr('cap.pleine', { ici: String(ici(m, i)), nums }),
        desc: notee ? tr('etag.caseNoteeDesc', { num: String(pc.autres[0]) }) : tr('cap.pleineDesc', { num: String(f ? f.numero : cle), nums }),
        options, cancel: tr('etag.annulerRien'),
      });
      // (29 déc., revue stock) Pendant la question, les cases ont pu bouger (sortie automatique, « Je l'ai sortie », relecture du nuage) :
      // le choix s'applique à la copie VIVANTE, jamais à celle d'avant la question (une case libérée n'est jamais réécrite).
      u = { ...(slotsRef.current || {}) };
      if (choix == null) { toast(fo ? tr('stock.rienChangeReste', { numero: String(fo.numero), ici: String(ici(m, i)) }) : tr('etag.rienChange')); return false; }
      const mp = /^places(\d+)$/.exec(String(choix));
      if (mp) { mPlaces = avecPlaces(meubles, mid, i, Number(mp[1])); suite = tr('cap.aCoteDe', { nums }); }
      else if (choix === 'liberer') { if (ancien) u[pc.autres[0]] = ancien; else delete u[pc.autres[0]]; }
      else if (fo) {
        const occ1 = pc.autres[0];
        if (choix === 'echanger' && ancien && mAncien) { u[occ1] = ancien; suite = tr('stock.maintenantDans', { num: String(fo.numero), ici: String(ici(mAncien, ancien.i)) }); }
        else { delete u[occ1]; suite = choix === 'choisir' ? tr('stock.toucheCaseOuPoser', { num: String(fo.numero) }) : tr('stock.estDansARanger', { num: String(fo.numero) }); if (choix === 'choisir') setPlace(occ1); }
      }
    }
    u[cle] = { m: mid, i };
    if (mPlaces) ecrireMeubles(mPlaces);
    const r = ecrireSlots(u, mPlaces || meubles);
    // (1er nov.) Un geste réussi se DIT : où la paire vient d'être posée, avec
    // les mots du meuble (rangée, colonne) — la case qui clignote peut être
    // hors de l'écran sur téléphone. (15 nov.) Dans une pile, la case FINALE (elle a pu tomber), et qui est descendu.
    const fin = r.slots[cle] || { m: mid, i };
    if (m && !(opts.muet && !suite)) toast(tr('stock.rangee', { x: String(f ? f.numero : cle), ici: String(ici(m, fin.i)), x2: String(suite ? ' ' + suite : '') }), 'ok');   // (15 nov.) la descente est dite UNE fois : le bandeau du meuble
    return true;
  };
  // Rend la phrase des descentes (vide si rien n'a bougé) : l'appelant l'ajoute à SON message.
  const retirerCase = (cle) => { const u = { ...slots }; delete u[cle]; return ecrireSlots(u).phrase; };

  // (16 nov., lot retirer-case-compact) Le toucher d'une case ALLUMÉE (vendue, encore dans sa case) : le geste « Je l'ai
  // sortie » d'avant — la déclaration `vinted_pairs_lost` de CE N° (par identité) et la case libérée, la pile tassée
  // (`sortieCaseStock`) — en un geste ANNULABLE (la pilule « Annuler », `stock.sortir`). Le N° n'est jamais redonné (§5).
  const sortirAnnulable = (f) => {
    const k = cleDeFiche(f);
    const perdues = load('vinted_pairs_lost', {}) || {};
    // ⚠️ (16 nov., train — perte de rangement mesurée à 390 px) Les opérations partent de l'état COURANT de l'écran
    // (`slotsRef`), jamais de `load('vrm_slots')` : le Stock écrit l'appareil 500 ms plus tard (`save`), la copie lue
    // était celle d'AVANT les gestes précédents — l'op « remettait » une paire sortie et effaçait une paire posée, puis
    // « Modifier le meuble » réenregistrait cet état périmé (voir aussi `relire`, fusion par case).
    const slotsAv = slotsRef.current || {};
    const cleD = cleDeclarationPartie(f.numero, f.id, numeros);
    const ops = [{ k: 'vinted_pairs_lost', type: 'cle', id: cleD, apres: { ...(perdues[cleD] || {}), id: String(f.id), at: new Date().toISOString(), title: f.title || '', from: 'stock' }, avant: perdues[cleD] }];
    if (k && slotsAv[k]) ops.push(...opsSortieCases({ slots: slotsAv, meubles, cles: [k] }).ops);
    // La descente d'une pile est DITE une fois, sur le meuble (le bandeau, comme « Ranger ») — pas dans la pilule.
    const desc = descentesDesOps(ops); const m0 = slotsAv[k] ? slotsAv[k].m : null;
    gesteVrm(tr(motsVendeur().e ? 'sortir.faitF' : 'sortir.fait', { num: String(f.numero) }), ops, { vinted_pairs_lost: setPairsLost, vrm_slots: setSlots }, (sens) => {
      if (sens === 'apres' && desc.length) {
        const b = {}; desc.forEach((d) => { b[d.cle] = (b[d.cle] || 0) + d.crans; }); setTombes(b); setTimeout(() => setTombes({}), 700);
        setDescente({ m: m0, texte: phraseDescentes(desc.map((d) => ({ ...d, m: m0 }))), cles: [...new Set(desc.map((d) => d.cle))] });
      } else if (sens === 'avant') setDescente(null);
      // ⚠️ Pas de `vrm:stock-slots` ici : la vue passe AVANT l'écriture (src/gesteAnnulable.js) — relire `vrm_slots`
      // maintenant rendrait la case d'avant (mesuré : la case restait allumée). Le setter `vrm_slots` suffit.
    }, 'stock.sortir');
  };
  const cliquerCase = (mid, i) => {
    setChoisie(null);
    const occ = occupant(mid, i);
    if (place) { const p = place; setPlace(null); poser(p, mid, i); return; }
    // (14 nov., proposition 62) La fiche de la paire s'ouvre TOUT DE SUITE (le magasin de la fiche) ; l'état du Stock
    // (ses gestes dans la fiche) suit en transition — à 1 000 articles, redessiner le Stock ne retarde pas la fiche.
    // (16 nov., lot retirer-case-compact — Julien : « dans l'onglet Stock, la case doit être en surbrillance si l'article
    // n'est pas rangé/retiré — pas de pop-up ») La case ALLUMÉE d'une vendue : son toucher la SORT (la déclaration + la
    // case libérée, la pile tassée), annulable 5 s par la pilule — ni fenêtre, ni fiche, ni bloc.
    if (occ && estVendu(occ)) { sortirAnnulable(occ); return; }
    if (occ) { ouvrirLigne(ligneFicheCase(cleDeFiche(occ), occ)); React.startTransition(() => setModal({ type: 'fiche', cle: cleDeFiche(occ) })); }
    else if (noteeIci(mid, i)) toast(tr('etag.caseNoteeToucher', { num: String(noteeIci(mid, i)) }));   // (15 nov.) une case prise par un N° pas montré ici
    else setModal({ type: 'placer', m: mid, i });
  };
  // (15 nov., étagères) Monter / descendre un meuble dans la pièce (son clic ; `ordre`, fusionné champ par champ).
  const deplacer = (id, sens) => { const u = deplacerMeuble(meubles, id, sens); if (u) ecrireMeubles(u); };
  // (16 nov., lot design-restes) « Monter / descendre » AU DOIGT : la poignée du meuble se glisse vers le haut ou le bas ;
  // au lâcher, le meuble prend la place où il est posé (`placerMeuble`, même écriture `ordre` que les touches, une fois).
  // Le meuble suit le doigt ; aucun délai fixe ; le clavier garde ↑ / ↓ (et les deux touches restent).
  const glisserMeuble = (e, id) => {
    if (e.button > 0) return;
    const poignee = e.currentTarget; const sec = poignee.closest('[data-meuble]');
    if (!sec) return;
    e.preventDefault();
    try { poignee.setPointerCapture(e.pointerId); } catch (_) {}
    // Les autres meubles dans l'ordre de l'écran (chacun peut avoir son propre conteneur).
    const autres = [...document.querySelectorAll('section[data-meuble]')].filter((x) => x !== sec && x.getClientRects().length);
    const milieux = autres.map((x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; });
    const y0 = e.clientY; let vers = null;
    sec.setAttribute('data-meuble-glisse', '1');
    const bouge = (ev) => {
      const dy = ev.clientY - y0; sec.style.transform = `translateY(${dy}px)`;
      const haut = sec.getBoundingClientRect(); const c = haut.top + haut.height / 2;
      vers = milieux.filter((y) => y < c).length;
      autres.forEach((x, n) => { if (n === vers) x.setAttribute('data-meuble-cible', '1'); else x.removeAttribute('data-meuble-cible'); });
    };
    const fin = (ev) => {
      poignee.removeEventListener('pointermove', bouge); poignee.removeEventListener('pointerup', fin); poignee.removeEventListener('pointercancel', fin);
      sec.style.transform = ''; sec.removeAttribute('data-meuble-glisse'); autres.forEach((x) => x.removeAttribute('data-meuble-cible'));
      if (ev.type !== 'pointerup' || vers == null) return;
      const u = placerMeuble(meubles, id, vers); if (u) ecrireMeubles(u);
    };
    poignee.addEventListener('pointermove', bouge); poignee.addEventListener('pointerup', fin); poignee.addEventListener('pointercancel', fin);
  };
  const meublesVus = ordonner(meubles);

  // ── Vignette d'un article dans une case ────────────────────────────────
  // (5 nov.) Le N° en bas à gauche, lisible sur toute photo (pastille encre) ;
  // « Vendue » en haut, à l'accent — jamais rouge (§7 : rien d'irréversible).
  // (5 nov.) Rangée mais plus une annonce actuelle : « Plus en ligne », à l'ambre.
  // ⚠️ (15 nov., étagères) APPELÉE comme une fonction (`{Vignette({ … })}`), jamais `<Vignette/>` : déclarée dans le
  //    rendu, elle était un composant NEUF à chaque rendu — React recréait chaque photo, dont le fondu d'arrivée
  //    (`img[loading=lazy]`, index.html) repartait de l'opacité 0 : à l'ordinateur, les photos des cases restaient
  //    invisibles (mesuré : 35 sur 35 à 0, fondu « en cours »), et 1 000 photos recréées à chaque geste.
  // (16 nov., lot retirer-case-compact) `dansCase` : sur le plan, la case d'une vendue est EN SURBRILLANCE (`is-vendue`), sans
  // aucun mot en plus (Julien : « la case doit juste être en surbrillance ») ; le mot « Vendue » reste sur la fiche et les listes.
  // (26 nov., zero-rouge-bancs) Le nom d'une vignette « à ranger » COMMENCE par ce qu'on y lit, dans l'ordre (« N°22 Vendue
  // Vestiaire +N°23 Retour »), puis le reste (titre, « seulement sur … ») : un nom qui intercalait le titre entre « N°22 » et
  // « Vestiaire » ne contenait plus le texte vu (axe label-content-name-mismatch, banc accessibilite, Stock 1512 px).
  const nomARanger = (f, sold) => {
    const seul = (f.plateformes || []).length && !f.plateformes.includes('vinted');
    const vu = [`N°${f.numero}`, sold ? tr('ventes.vendue2') : '', seul ? f.plateformes.map((x) => NOM_PLAT_STOCK[x] || x).join(' · ') : '',
      (f.aussi || []).length ? `+N°${f.aussi.join(', ')}` : '', f.retour ? tr('stock.retourBadge') : ''].filter(Boolean).join(' ');
    // (29 déc., revue Stock n° 25) Le nom lu par le lecteur d'écran, traduit (le `title` l'était déjà).
    return tr('stock.aria.rangerArticle', { vu }) + ((f.aussi || []).length ? tr('stock.aria.aussi', { liste: 'N°' + f.aussi.join(', N°') }) : '') + (f.title ? ' · ' + f.title : '') + (seul ? tr('stock.aria.seulementSur', { liste: f.plateformes.map((x) => NOM_PLAT_STOCK[x] || x).join(', ') }) : '') + (sold ? tr('stock.aria.vendu') : '');
  };
  const Vignette = ({ f, sold, hors = false, mini = false, dansCase = false }) => (
    <>
      {/* (13 nov., point 45) Sans réseau : la photo gardée par le service worker (déjà vue), sinon l'initiale.
          En ligne : une photo AFFICHÉE est retenue pour la prochaine coupure (`retenirPhoto`). */}
      {f.photo && etatHl
        ? <PhotoStockHl src={f.photo} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} initiale={String(f.title || '').trim().slice(0, 1).toUpperCase() || '·'} />
        : f.photo
        ? <PhotoVinted src={f.photo} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} onLoad={() => retenirPhoto(f.photo)} />
        : <span className="vrm-s2d-sansphoto" aria-hidden="true" data-sans-photo=""><Icon name="box" size={18} /></span>}
      {/* (11 nov., lot accessibilité) Dans une vignette MINI (44–48 px), « N°12 » était coupé (« N°1… ») :
          la pastille y est resserrée (styles-stock-2d.css) et porte le N° entier en `title` ; la ligne
          l'écrit aussi en clair, d'où `aria-hidden` (lu une fois). */}
      {/* (16 nov., lot stock-mieux — Julien : « tu peux faire mieux ») Dans une case du plan, le N° EST l'identité
          physique (§5) : une plaque pleine largeur en bas, le numéro SEUL en grand (16–19 px selon sa longueur, jamais
          coupé — « N° » est dit à l'aide vocale de la case), sur un fond opaque (≥ 4,5:1 sur toute photo). */}
      {dansCase
        ? <span className="vrm-s2d-num vrm-etag-plaque" data-case-n={String(f.numero)} data-long={String(f.numero).length > 4 ? '5' : String(f.numero).length > 3 ? '4' : undefined} data-vendue={sold ? '1' : undefined} data-hors-ligne={!sold && hors ? '1' : undefined} aria-hidden="true">{f.numero}</span>
        : <span className="vrm-s2d-num" data-vendue={sold ? '1' : undefined} data-hors-ligne={!sold && hors ? '1' : undefined}
        {...(mini ? { title: `N°${f.numero}`, 'aria-hidden': 'true', 'data-mini': '' } : {})}>N°{f.numero}</span>}
      {sold && !mini && !dansCase && <>{' '}<span className="vrm-s2d-vendue">{tr('ventes.vendue2')}</span></>}
      {!sold && hors && !mini && <>{' '}<span className="vrm-s2d-horsligne">{tr('stock.plusLigne2')}</span></>}
    </>
  );

  // (15 nov., Julien : « avec les numéros, mets les plateformes sur lesquelles la paire est et le compte ») Sur la case,
  // à côté de la plaque : les logos des sites où CETTE paire est (par identité : `sites` de `annoncesActuelles`), le site
  // « en ligne » plein, « à confirmer » / « masquée par Vinted » estompé ; puis le pseudo du compte (lu chez le site),
  // rien s'il est inconnu (jamais un identifiant). Plusieurs comptes : le premier et « +N ».
  const bandeSites = (f) => {
    const l = Array.isArray(f && f.sites) ? f.sites : [];
    if (!l.length) return null;
    const plats = []; for (const x of l) if (!plats.some((p) => p.plat === x.plat)) plats.push(x);
    const pseudos = [...new Set(l.filter((x) => x.pseudo).sort((a, b) => (a.etat === 'enligne' ? 0 : 1) - (b.etat === 'enligne' ? 0 : 1)).map((x) => x.pseudo))];
    // (16 nov., lot stock-mieux) Sur la case, « V j… » (logo + pseudo coupé) ne se lisait pas : les logos seulement
    // quand ils APPRENNENT quelque chose (un autre site que Vinted, ou une annonce pas « en ligne »), le pseudo
    // seulement « De près » et s'il tient EN ENTIER (jamais tronqué) ; tout reste dit à l'aide vocale et sur la fiche.
    const utiles = plats.some((x) => x.plat !== 'vinted' || x.etat !== 'enligne') || plats.length > 1;
    const compteTxt = pseudos.length ? `${pseudos[0]}${pseudos.length > 1 ? ` +${pseudos.length - 1}` : ''}` : '';
    const compteVu = zoom === 'pres' && compteTxt && compteTxt.length <= 14;
    return (
      <span className="vrm-etag-sites" data-case-sites={plats.map((x) => x.plat + ':' + x.etat).join(',')} data-case-compte={pseudos[0] || undefined} data-sites-vus={utiles || compteVu ? '' : undefined} aria-hidden="true">
        {utiles ? plats.map((x) => (x.etat === 'enligne' ? <MarqueSite key={x.plat} site={x.plat} taille={14} className="vrm-etag-site"/> : <EtatSite key={x.plat} site={x.plat} etat={x.etat === 'aconfirmer' ? 'a-confirmer' : x.etat} className="vrm-etag-site"/>)) : null}
        {compteVu ? <span className="vrm-etag-compte">{compteTxt}</span> : null}
      </span>);
  };
  // La même chose, en clair, pour l'aide vocale de la case et la fiche : une ligne par site (logo · compte · prix · depuis).
  const sitesEnMots = (f) => (Array.isArray(f && f.sites) ? filtrerVisibles(f.sites, (x) => x.plat) : []).map((x) => [nomPlateforme(x.plat), x.pseudo, x.etat === 'enligne' ? '' : tr('etag.site.' + x.etat)].filter(Boolean).join(' ')).join(' · ');
  const dateCourte = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
  const ligneSites = (f) => {
    const l = Array.isArray(f && f.sites) ? filtrerVisibles(f.sites, (x) => x.plat) : [];
    if (!l.length) return null;
    return (
      <div className="vrm-etag-fiche-sites" data-fiche-sites={l.map((x) => x.plat).join(',')}>
        {l.map((x, k) => (
          <div key={x.plat + k} className="vrm-etag-fiche-site" data-fiche-site={x.plat} data-etat={x.etat} data-compte={x.pseudo || undefined}>
            <MarqueSite site={x.plat} taille={16}/>
            <span className="vrm-etag-fs-nom">{nomPlateforme(x.plat)}{x.pseudo ? <span className="vrm-etag-fs-compte"> · {x.pseudo}</span> : null}</span>
            <span className="vrm-etag-fs-meta">{[x.prix != null ? monnaie(x.prix) : '', x.depuis ? tr('etag.site.depuis', { date: dateCourte(x.depuis) }) : '', x.etat !== 'enligne' ? tr('etag.site.' + x.etat) : ''].filter(Boolean).join(' · ')}</span>
          </div>))}
      </div>);
  };
  const total = (m) => m.cols * m.rows;
  // Glisser à la SOURIS (le doigt garde « touche un article puis une case ») :
  // la même pose que le toucher (`poser`, qui DEMANDE si la case est prise).
  const dragProps = (cle) => (souris ? {
    draggable: true,
    onDragStart: (e) => { try { e.dataTransfer.setData('text/plain', 'vrm-num:' + cle); e.dataTransfer.effectAllowed = 'move'; } catch (_) {} setGlisse(cle); setPlace(null); },
    onDragEnd: () => { setGlisse(null); setSurvol(null); },
  } : {});
  const dropProps = (mid, i) => (souris ? {
    onDragOver: (e) => { if (!glisse) return; e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (_) {} const k = mid + ':' + i; if (survol !== k) setSurvol(k); },
    onDragLeave: () => setSurvol((x) => (x === mid + ':' + i ? null : x)),
    onDrop: (e) => { e.preventDefault(); let k = glisse; try { const d = e.dataTransfer.getData('text/plain'); if (/^vrm-num:/.test(d)) k = d.slice(8); } catch (_) {} setGlisse(null); setSurvol(null); if (k) poser(k, mid, i); },
  } : {});
  // (16 nov., lot stock-mieux) Le menu d'un meuble (Modifier / Monter / Descendre), un seul ouvert ; il se ferme au
  // toucher ailleurs ou sur Échap.
  const ouvrirEditeurMeuble = (m) => { const coulM = COULEURS.includes(m.couleur) ? m.couleur : null; setModal({ type: 'meuble', id: m.id, name: m.name, cols: m.cols, rows: m.rows, planches: planchesDe(m), gravite: !!m.gravite, typeM: typeDe(m), couleur: coulM, couleurs: couleursDans(m.couleurs, m.cols, m.rows), piles: [...colonnesEnPile({ ...m, gravite: false, type: undefined })] }); };
  const cadreMeuble = (m, rang = 0) => {
    const T = total(m);
    let filled = 0, nIci = 0, nVenduesIci = 0;
    const cherche = !!(filtre || cibles.length);
    for (let i = 0; i < T; i++) { const o = occupant(m.id, i); if (o) { filled++; const k = cleDeFiche(o); if (cherche && (cibles.includes(k) || (filtre && correspond(o)))) nIci++; if (estVendu(o) || rangeeEtat(o) === 'plusenligne') nVenduesIci++; } else if (noteeIci(m.id, i)) filled++; }
    // Pendant une recherche, un meuble où rien ne correspond se replie : celui
    // qui contient l'article remonte sous les yeux.
    const replie = cherche && nIci === 0 && meubles.length > 1 && !(choisie && choisie.m === String(m.id));
    const casesPl = planchesCases(m.planches, m.cols, m.rows);
    const gap = zoom === 'loin' ? 4 : 6;
    // (15 nov., étagères) La forme, la couleur du meuble, ses colonnes en pile ; la dernière descente, DITE ici.
    const typeM = typeDe(m); const coulM = COULEURS.includes(m.couleur) ? m.couleur : undefined;
    // Une pile (forme « Pile », ou un meuble d'une colonne empilée — une pile d'hier) : des cartons, pas des cases géantes.
    const formePile = typeM === 'pile' || (Number(m.cols) === 1 && colonnesEnPile(m).size === 1);
    const cMax = formePile ? Math.min(caseMax, 64) : caseMax;
    const piles = colonnesEnPile(m);
    const desc = descente && descente.m === String(m.id) ? descente : null;
    return (
      <section key={m.id} data-meuble={m.id} data-meuble-type={typeM} data-forme-pile={formePile ? '' : undefined} data-couleur={coulM} data-meuble-ici={cherche ? nIci : undefined} className="vrm-s2d-meuble vrm-etag sb-plan vrm-etag-carte" data-meuble-actif={meublesVus.length > 1 && meubleVu === String(m.id) ? '' : undefined} data-replie={replie ? '1' : undefined}>
        <div className="vrm-s2d-tete" data-meuble-tete="">
          {/* (15 nov.) Le titre (nom, puis « 3/5 · 1×5 · empilé ») et les gestes : la tête ne fixe pas la largeur du
              meuble (une pile reste étroite) — elle passe sur deux lignes quand le meuble est étroit.
              (16 nov., lot stock-mieux) « 12 / 32 rangées » en mots (plus « 0/32 · 4×8 ») ; les gestes portent un MOT :
              « Modifier » (un seul meuble : l'éditeur ; plusieurs : un menu Modifier / Monter / Descendre) ; la poignée reste. */}
          <span className="vrm-etag-titre-m">
            <span className="vrm-etag-nom-l">{coulM ? <i className="vrm-etag-pastille" data-couleur={coulM} aria-hidden="true" /> : null}<span className="vrm-s2d-nom">{m.name}</span></span>
            <span className="vrm-etag-compte-l">
              <span className="vrm-s2d-compte" data-meuble-plein={filled} data-meuble-total={T}>{tr('etag.rangeesSur', { n: String(filled), total: String(T) })}{piles.size ? (piles.size === m.cols ? tr('stock.empile') : tr('etag.colonnesPile', { n: piles.size })) : ''}</span>
            {nVenduesIci > 0 && !cherche && <span className="vrm-s2d-pastille" data-meuble-vendues={nVenduesIci}>{trj('stock.sortir', { nVenduesIci: nVenduesIci })}</span>}
            {cherche && <span className="vrm-s2d-pastille" data-vide={nIci ? undefined : '1'}>{nIci ? tr('stock.ici', { nIci: String(nIci) }) : tr('stock.rienIci')}</span>}
            </span>
          </span>
          <span className="vrm-etag-actions">
          {meublesVus.length > 1 && <button className="sb-rond vrm-etag-rond vrm-etag-poignee" type="button" data-meuble-glisser={m.id} onPointerDown={(e) => glisserMeuble(e, m.id)}
              onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); deplacer(m.id, -1); } else if (e.key === 'ArrowDown') { e.preventDefault(); deplacer(m.id, 1); } }}
              aria-label={tr('etag.glisser', { nom: String(m.name) })} title={tr('etag.glisser', { nom: String(m.name) })}><Icon name="menu" size={16}/></button>}
          {meublesVus.length > 1
            ? <span className="vrm-etag-menu-hote">
                <Bouton variante="secondaire" icone="pencil" className="vrm-etag-modifier" data-meuble-menu={m.id} aria-haspopup="menu" aria-expanded={menuMeuble === m.id} aria-label={tr('etag.gerer', { nom: String(m.name) })}
                  onClick={() => setMenuMeuble((x) => (x === m.id ? null : m.id))}>{tr('etag.modifier')}</Bouton>
                <span className="vrm-etag-menu" role="menu" data-meuble-menu-liste={m.id} hidden={menuMeuble !== m.id}>
                  <button role="menuitem" type="button" data-meuble-modifier={m.id} aria-label={tr('stock.modifierMeuble')} onClick={() => { setMenuMeuble(null); ouvrirEditeurMeuble(m); }}><Icon name="pencil" size={15} /><span>{tr('stock.modifierMeuble')}</span></button>
                  <button role="menuitem" type="button" data-meuble-monter={m.id} disabled={rang === 0} aria-label={tr('etag.monter', { nom: String(m.name) })} onClick={() => { setMenuMeuble(null); deplacer(m.id, -1); }}><Icon name="chevron" size={15} style={{ transform: 'rotate(-90deg)' }} /><span>{tr('etag.monterCourt')}</span></button>
                  <button role="menuitem" type="button" data-meuble-descendre={m.id} disabled={rang === meublesVus.length - 1} aria-label={tr('etag.descendre', { nom: String(m.name) })} onClick={() => { setMenuMeuble(null); deplacer(m.id, 1); }}><Icon name="chevron" size={15} style={{ transform: 'rotate(90deg)' }} /><span>{tr('etag.descendreCourt')}</span></button>
                </span>
              </span>
            : <Bouton variante="secondaire" icone="pencil" className="vrm-etag-modifier" data-meuble-modifier={m.id} aria-label={tr('stock.modifierMeuble')} onClick={() => ouvrirEditeurMeuble(m)}>{tr('etag.modifier')}</Bouton>}
          </span>
        </div>
        {desc && !replie ? <div className="vrm-etag-descente" data-descente={desc.cles.join(',')} role="status" aria-live="polite"><span>{desc.texte}</span><button className="sb-lien" type="button" onClick={() => setDescente(null)}>{tr('etag.compris')}</button></div> : null}
        {!replie && (
        <div className="vrm-s2d-defile" ref={suivreDebord}>
        <div className="vrm-s2d-etagere" data-meuble-grille="" data-zoom={zoom} data-glisse={glisse ? '1' : undefined} style={{ gridTemplateColumns: `16px repeat(${m.cols},minmax(44px,${cMax}px))`, gap, maxWidth: `max(min(100%, ${m.cols * (cMax + gap) + 34}px), ${m.cols * (44 + gap) + 34}px)` }}>
          {/* Règle : colonnes numérotées au-dessus, rangées à gauche (comme sur le meuble). Une colonne en pile le dit. */}
          <span />
          {Array.from({ length: m.cols }).map((_, c) => <span key={'c' + c} data-regle-col={c + 1} data-pile={piles.has(c + 1) && piles.size < m.cols ? '' : undefined} className="vrm-s2d-regle" title={piles.has(c + 1) ? tr('etag.colonneEnPile') : undefined}>{c + 1}{piles.has(c + 1) && piles.size < m.cols ? <i className="vrm-etag-pile" aria-hidden="true">↓</i> : null}</span>)}
          {Array.from({ length: T }).map((_, i) => {
            const occ = occupant(m.id, i); const sold = occ && estVendu(occ); const kOcc = occ ? cleDeFiche(occ) : null;
            const notee = occ ? null : noteeIci(m.id, i);
            const estChoisie = !!(choisie && choisie.m === String(m.id) && choisie.i === i);
            const vise = estChoisie || (kOcc && (flash === kOcc || cibles.includes(kOcc) || (filtre && correspond(occ))));
            const dim = estChoisie ? false : occ ? ((cherche && !vise) || (filtreActif && !cherche && !correspondFiltre(occ))) : cherche;
            const pl = placeDansMeubles(i, m);
            const hors = !!occ && rangeeEtat(occ) === 'plusenligne';
            const etat = notee ? 'notee' : (hors && !sold ? 'plusenligne' : etatCase(occ, { vendus, cle: cleNum }));
            // (15 nov.) Deux paires présentes sous ce N° : le SEUL rouge (§5, §7).
            const dbl = !!(kOcc && doublonsStock.has(kOcc));
            const cc = couleurCase(m, i);
            const classes = ['vrm-s2d-case', 'is-' + etat, dbl ? 'is-double' : '', vise ? 'is-vise' : '', dim ? 'is-terne' : '', place ? 'is-cible' : '', survol === m.id + ':' + i ? 'is-survol' : '', glisse && glisse === kOcc ? 'is-glisse' : '',
              flash && flash === kOcc ? 'vrm-case-flash' : '', kOcc && tombes[kOcc] ? 'vrm-case-tombe' : ''].filter(Boolean).join(' ');
            return (
              <React.Fragment key={i}>
              {pl.colonne === 1 && <span data-regle-rang={pl.rangee} className="vrm-s2d-regle">{pl.rangee}</span>}
              <button type="button" onClick={() => cliquerCase(m.id, i)} aria-label={occ ? `N°${occ.numero}${dbl ? ' — ' + tr('etag.doublon') : ''}${sold ? tr('stock.aria.venduASortir') : (hors ? tr('stock.aria.plusEnLigne') : '')}${sitesEnMots(occ) ? ' — ' + sitesEnMots(occ) : ''} — ${tr('stock.rangeeColonne2', { rangee: String(pl.rangee), colonne: String(pl.colonne) })}` : (notee ? tr('etag.caseNoteeAria', { num: String(notee), rangee: String(pl.rangee), colonne: String(pl.colonne) }) : tr('stock.caseVideRangee', { rangee: String(pl.rangee), colonne: String(pl.colonne) }))} title={tr('stock.rangeeColonne2', { rangee: String(pl.rangee), colonne: String(pl.colonne) })}
                data-case-num={kOcc || undefined} data-case-notee={notee || undefined} data-case-double={dbl ? '' : undefined} data-couleur={cc.couleur || undefined} data-couleur-propre={cc.propre ? '' : undefined} data-case-vise={vise ? '' : undefined} data-case-choisie={estChoisie ? '' : undefined} aria-current={estChoisie ? 'location' : undefined} data-cible={attrCible(['case', m.id, i])} data-case-etat={etat} data-case-ici={m.id + ':' + i} data-tombe={kOcc && tombes[kOcc] ? tombes[kOcc] : undefined} className={classes}
                {...(occ ? dragProps(kOcc) : {})} {...dropProps(m.id, i)}
                style={kOcc && tombes[kOcc] ? { '--vrm-tombe': `calc(${-tombes[kOcc]} * (100% + ${gap}px))` } : undefined}>
                {occ ? Vignette({ f: occ, sold: sold, hors: hors, dansCase: true }) : null}
                {occ ? bandeSites(occ) : null}
                {occ ? null : (notee ? <span className="vrm-s2d-num vrm-etag-notee" aria-hidden="true">N°{notee}</span> : <span className="vrm-s2d-plus" aria-hidden="true">+</span>)}
              </button>
              {pl.colonne === m.cols && pl.rangee < m.rows && (() => {
                const ks = Array.from({ length: m.cols }, (_, c) => casesPl.has(pl.rangee + ':' + (c + 1)));
                if (ks.every(Boolean)) return <span data-planche={pl.rangee} aria-hidden="true" className="vrm-s2d-planche" style={{ gridColumn: '2 / -1' }} />;
                if (!ks.some(Boolean)) return null;
                return <>{<span aria-hidden="true" />}{ks.map((o, c) => <span key={'p' + c} data-planche-case={o ? pl.rangee + ':' + (c + 1) : undefined} aria-hidden="true" className={o ? 'vrm-s2d-planche' : 'vrm-s2d-planche-vide'} />)}</>;
              })()}
              </React.Fragment>
            );
          })}
          <span aria-hidden="true" className="vrm-s2d-socle" style={{ gridColumn: '1 / -1' }} />
        </div>
        </div>)}
      </section>
    );
  };

  // ── Modale (créer/modifier un meuble · choisir un article · fiche) ──────
  const fermerModal = () => setModal(null);
  // (14 nov., proposition 62) « La fiche » d'une case n'est plus une feuille du Stock : toucher une paire rangée
  // ouvre LA fiche de la paire (src/FichePaire.jsx, par son N°), sa place et ses gestes (Déplacer, Retirer de la
  // case, Je l'ai sortie, Encore là) rendus en haut (`DansFiche`). Fermer la fiche referme ce choix.
  // (15 déc., reprise-partout) La fiche d'une case (par la clé de SA fiche, le N°), « placer dans cette case » (le meuble et la case)
  // et l'inventaire reviennent après un rechargement. Fiche pas (encore) lue ⇒ on attend ; meuble disparu ⇒ rien.
  useFeuilleEtat('stock-fiche', modal && modal.type === 'fiche' && modal.cle ? { cle: String(modal.cle) } : null, (p) => {
    const f = ficheParCle[p.cle]; if (!f) return null;
    ouvrirLigne(ligneFicheCase(p.cle, f)); setModal({ type: 'fiche', cle: p.cle }); return true; }, { pret: fiches.length > 0 });
  useFeuilleEtat('stock-placer', modal && modal.type === 'placer' && modal.m != null ? { m: String(modal.m), i: String(modal.i) } : null, (p) => {
    const m = meubles.find((x) => String(x.id) === p.m); if (!m) return false; setModal({ type: 'placer', m: m.id, i: Number(p.i) }); return true; });
  useFeuilleEtat('stock-inventaire', inventaire ? {} : null, () => { setInventaire(true); return true; });
  const cleFicheStock = modal && modal.type === 'fiche' ? 'stock:vinted:s' + modal.cle : '';
  function ligneFicheCase(cle, f) { return { cle: 'stock:vinted:s' + cle, contexte: 'stock', site: 'vinted', nums: f && f.numero != null ? [String(f.numero)] : [], titre: (f && f.title) || '' }; }
  const ficheIci = useLigneIci(cleFicheStock);   // seule CETTE case se redessine (pas tout le Stock à chaque fiche)
  const ficheVue = React.useRef(false);
  useEffect(() => {
    if (!cleFicheStock) { ficheVue.current = false; return; }
    const f = ficheParCle[modal.cle]; if (!f) return;
    if (!ficheIci) {
      if (ficheVue.current) { ficheVue.current = false; setModal(null); return; }
      ouvrirLigne(ligneFicheCase(modal.cle, f));
    } else ficheVue.current = true;
    /* eslint-disable-next-line */
  }, [cleFicheStock, ficheIci]);
  // (20 nov., « ce qui manque ») L'ENREGISTREMENT D'UN MEUBLE, d'un seul endroit : l'éditeur complet (« Modifier le meuble »)
  // et la page native « Personnaliser » (src/stockV2/StockV2.jsx) passent ici — même écriture `vrm_meubles` / `vrm_slots`,
  // même question quand un meuble rétréci fait sortir des paires (« Annuler » ne change rien). Rend false si rien n'est écrit.
  const enregistrerMeuble = async (id, nom, cols, rows, extra = {}) => {
        const planches = planchesRangees(planchesCases(extra.planches, cols, rows), cols, rows), gravite = !!extra.gravite;
        // (15 nov., étagères) Forme, couleur du meuble, couleurs de cases (par rangée:colonne), colonnes en pile. Le
        // meuble d'ORIGINE est réécrit augmenté de ce qu'il change (`{ ...x, … }`) : rien d'autre n'est touché.
        const plus = { type: TYPES[extra.type] ? extra.type : 'etagere', couleur: COULEURS.includes(extra.couleur) ? extra.couleur : null,
          couleurs: couleursDans(extra.couleurs, cols, rows), piles: (Array.isArray(extra.piles) ? extra.piles : []).map(Number).filter((c) => c >= 1 && c <= cols) };
        if (extra.reglages) plus.reglages = extra.reglages;   // (20 nov.) le style choisi par « Personnaliser »
        if (id) { const ancien = meubles.find((x) => x.id === id) || {};
          const u = meubles.map((x) => x.id === id ? { ...x, name: nom, cols, rows, planches, gravite, ...plus } : x);
          // Les paires gardent leur rangée et leur colonne quand le nombre de
          // colonnes change ; celles hors des nouvelles cases repartent « à ranger ».
          // (15 nov.) … et c'est DEMANDÉ d'abord, avec leurs N° : un meuble rétréci ne fait plus sortir une paire en silence.
          // (29 déc., revue Stock n° 29) La carte des cases est REBÂTIE après la question, sur la copie VIVANTE (`slotsRef`) : une case
          // posée ou sortie pendant la question n'est jamais écrasée par la copie du rendu.
          const oc = Math.max(1, +ancien.cols || cols);
          const rebatir = () => { const us = { ...(slotsRef.current || slots) }; const dehors = [];
            Object.keys(us).forEach((c) => { const v = us[c]; if (!v || v.m !== id) return; const r = Math.floor(v.i / oc), co = v.i % oc; if (r >= rows || co >= cols) { delete us[c]; dehors.push(c); } else us[c] = { ...v, m: id, i: r * cols + co }; });
            return { us, dehors }; };
          const { dehors } = rebatir();
          if (dehors.length && !(await askConfirm({ title: tr('etag.retrecir', { n: dehors.length }), desc: tr('etag.retrecirDesc', { liste: listeNumeros(dehors.sort(triNum)) }), ok: tr('etag.retrecirOk') }))) return false;
          const { us } = rebatir();
          ecrireMeubles(u); ecrireSlots(us, u, [id]);
        } else {
          const ordre = meubles.reduce((mx, x) => Math.max(mx, Number.isFinite(Number(x && x.ordre)) && x.ordre !== null ? Number(x.ordre) : -1), meubles.length - 1) + 1;
          ecrireMeubles([...meubles, { id: 'm' + Date.now().toString(36), name: nom, cols, rows, planches, gravite, ...plus, ordre }]);
        }
    return true;
  };
  const Modale = () => {
    if (!modal) return null;
    let corps = null;
    if (modal.type === 'meuble') {
      corps = <EditeurMeuble modal={modal} onSave={async (nom, cols, rows, extra = {}) => {
        if (!(await enregistrerMeuble(modal.id, nom, cols, rows, extra))) return;
        fermerModal();
      }} onDelete={modal.id ? async () => {
        if (!(await askConfirm({ title: tr('stock.supprimerMeuble'), desc: tr('stock.articlesContientRepartent'), danger: true, ok: tr('stp.supprimerOk') }))) return;   // (29 déc., revue Stock n° 20) `title` (le seul que lit la feuille), le bouton traduit
        const us = { ...(slotsRef.current || slots) }; Object.keys(us).forEach((c) => { if (us[c] && us[c].m === modal.id) delete us[c]; });   // (29 déc., revue Stock n° 29) la copie VIVANTE, lue APRÈS la question
        ecrireMeubles(meubles.filter((x) => x.id !== modal.id)); ecrireSlots(us); fermerModal();
      } : null} />;
    } else if (modal.type === 'placer') {
      const m = meubles.find((x) => x.id === modal.m);
      const pl = m ? placeDansMeubles(modal.i, m) : null;
      const ailleurs = Object.keys(slots).filter((k) => slots[k] && !(slots[k].m === modal.m && slots[k].i === modal.i)).map((k) => ficheParCle[k]).filter((f) => f && !estVendu(f)).sort((x, y) => triNum(x.numero, y.numero));
      corps = <FeuillePlacer meuble={m} place={pl} aRanger={aRanger.map((f) => ({ ...f, cle: cleDeFiche(f) }))} rangesAilleurs={ailleurs.map((f) => ({ ...f, cle: cleDeFiche(f) }))}
        taille={(f) => (vendReel() === 'sneakers' ? extractSize(f.title || '') : null)}
        rendrePhoto={(f) => (f.photo && etatHl ? <PhotoStockHl src={f.photo} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} initiale={String(f.title || '').trim().slice(0, 1).toUpperCase() || '·'}/>
          : f.photo ? <PhotoVinted src={f.photo} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}/> : <span className="vrm-s2d-sansphoto" aria-hidden="true"><Icon name="box" size={18}/></span>)}
        onChoisir={(cle) => { fermerModal(); poser(cle, modal.m, modal.i); }}/>;
    } else if (modal.type === 'fiche') {
      const f = ficheParCle[modal.cle]; if (!f) { fermerModal(); return null; }
      const sold = estVendu(f); const s = slots[modal.cle]; const m = s && meubles.find((x) => x.id === s.m);
      const hors = !sold && rangeeEtat(f) === 'plusenligne';
      corps = (<>
        <div data-stock-fiche-tete="" style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 10 }}>
          <span style={{ position: 'relative', width: 72, height: 72, borderRadius: 12, overflow: 'hidden', flex: 'none', background: C.card2 }}>{Vignette({ f: f, sold: sold, hors: hors })}</span>
          <div><div style={{ fontSize: 17, fontWeight: 700, color: C.text, lineHeight: 1.25 }}>{f.title || '—'}</div><div data-fiche-statut={sold ? 'vendue' : (hors ? 'plusenligne' : (f.actuelle ? 'actuelle' : (rangeeEtat(f) === 'arrivee' ? 'arrivee' : (f.retour ? 'retour' : 'autre'))))} style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>{sold ? tr('stock.venduSortirStock') : (hors ? tr('stock.plusLignePlus') : (!f.actuelle && rangeeEtat(f) === 'arrivee' ? tr('ranger.stock.arrivee') : f.actuelle ? ((v) => `En ligne${v.length ? ' sur ' + v.map((x) => NOM_PLAT_FILTRE[x] || x).join(' et ') : ''}`)(filtrerVisibles(f.plateformes || [])) : (f.retour ? libelleRetour(f.retour) : tr('stock.stock'))))} · N°{f.numero}</div>{(() => { const c = changementNumeroPresent(numeros[String(f.id)], { present: !!(f.actuelle || f.remise), vendu: sold, cle: cleNum }); if (!c) return null;
            // (11 déc., décision de Julien) Le N° changé (doublon réglé…) : UNE ligne passive, article PRÉSENT et pas vendu — ni bouton, ni compteur.
            const t = Date.parse(c.at || ''); const date = Number.isFinite(t) ? new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) : '';
            return <div data-fiche-numero-change={c.de + '>' + c.vers} style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{date ? tr('nsug.change', { date, de: c.de, vers: c.vers }) : tr('nsug.changeSans', { de: c.de, vers: c.vers })}</div>; })()}</div>
        </div>
        <div style={{ textAlign: 'center', background: C.card2, border: `1px solid ${sold ? C.accent : C.line}`, borderRadius: 14, padding: 14, margin: '12px 0' }}>
          <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, letterSpacing: 0.5, textTransform:'none' }}>{sold ? tr('stock.vaChercher') : tr('stock.rangeDans')}</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: sold ? C.accent : C.text, marginTop: 4 }}>{m ? m.name : tr('stock.range')}</div>
          {m && (() => { const p = placeDansMeubles(s.i, m); return <div data-fiche-place="" style={{ fontSize: 15, fontWeight: 700, color: C.text, marginTop: 4 }}>{tr('stock.rangee2')} {p.rangee} <span style={{ color: C.muted, fontWeight: 400 }}>{tr('stock.partantHaut')}</span> {tr('stock.colonne2')} {p.colonne} <span style={{ color: C.muted, fontWeight: 400 }}>{tr('stock.depuisGauche')}</span></div>; })()}
          {!m && !sold && (() => { const c = caseProposeeDe(modal.cle); return c ? <div data-fiche-case-proposee={c.meubleId + ':' + c.i} style={{ fontSize: 15, fontWeight: 700, color: C.text, marginTop: 6 }}>{tr('stock.caseProposee', { meuble: c.meuble, rangee: c.rangee, colonne: c.colonne })}</div> : null; })()}
          {!m && (() => { const a = ancienneplace(f.numero); return a ? <div data-fiche-ancienne-place="" style={{ fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 1.4 }}>{tr('stock.anciennePlaceDans')} <b style={{ color: C.text }}>{[a.roomName, a.itemName, a.nom].filter(Boolean).join(' · ')}</b></div> : null; })()}
        </div>
        {/* (15 nov.) Où elle est : une ligne par site (logo · compte · prix · depuis), par identité. */}
        {ligneSites(f)}
        {/* (5 nov.) « Voir l'état » : la fiche complète du N°, avec tout ce qui se
            calcule (prix d'achat, temps achat → vente, réception → mise en ligne,
            mise en ligne → vente, republications) — `etatArticle`. */}
        <Bouton variante="secondaire" data-fiche-voir-etat={cleDeFiche(f)} onClick={() => { const n = String(f.numero); fermerModal(); try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n })); } catch (_) {} }} style={{ width: '100%', marginBottom: 9 }}>{tr('stock.voirEtat')}</Bouton>
        {/* (15 nov.) Un article sans case : « Ranger ici » le pose dans SA case proposée (SON toucher) ; « Autre case »
            garde le choix sur le plan. */}
        {!m && !sold && caseProposeeDe(modal.cle) ? <Bouton variante="primaire" data-fiche-ranger-ici={(() => { const c = caseProposeeDe(modal.cle); return c.meubleId + ':' + c.i; })()} onClick={() => { const c = caseProposeeDe(modal.cle); fermerModal(); fermerLigne(); if (c) poser(modal.cle, c.meubleId, c.i); }} style={{ ...btnPri, width: '100%', marginBottom: 9 }}>{tr('stock.rangerIci')}</Bouton> : null}
        <div style={{ display: 'flex', gap: 9 }}>
          {/* (1er nov.) Une paire PAS rangée : « Déplacer » et « Retirer de la case »
              ne voulaient rien dire. Le geste est de la ranger. */}
          <Bouton variante="secondaire" data-fiche-ranger={m ? 'deplacer' : 'ranger'} onClick={() => { setPlace(modal.cle); fermerModal(); fermerLigne(); }} style={btnSec}>{m ? tr('stock.deplacer') : (!sold && caseProposeeDe(modal.cle) ? tr('stock.autreCase') : tr('stock.rangerDansCase'))}</Bouton>
          {/* (16 nov., train — décision de Julien) « Retirer de la case » n'est plus dans la fiche ni dans sa feuille ⋯ :
              la case s'allume dans le Stock (lot retirer-case-compact) ; « Déplacer » reste. */}
        </div>
        {/* (16 nov.) Plus de « Je l'ai sorti » ici : le toucher de la case allumée (`sortirAnnulable`). */}
        {hors && <Bouton variante="secondaire" data-fiche-encore-la="" onClick={() => { encoreLa(f); fermerModal(); }} style={{ width: '100%', marginTop: 9 }}>{tr('stock.encore')}</Bouton>}
      </>);
    }
    if (modal.type === 'fiche') return <DansFiche cle={cleFicheStock} place="contexte" seulementFiche><div className="vrm-stock-dans-fiche" data-stock-fiche={modal.cle}>{corps}</div></DansFiche>;
    return (
      <ModaleAccessible onFermer={fermerModal} data-stock-modale="" data-stock-modale-type={modal.type} onClick={fermerModal} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 9400, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        {/* (23 nov., robot chaque-bouton) Une vraie feuille : rôle de dialogue (lu comme tel, le reste en dessous ne se touche plus),
            fermée par le geste retour et Échap (FermeAuRetour), × de 44 px au doigt. */}
        <FermeAuRetour fermer={fermerModal}/>
        <div className="vrm-feuille-surface" role="dialog" aria-modal="true" aria-label={modal.type === 'meuble' ? (modal.id ? tr('stock.modifierMeuble') : tr('stock.nouveauMeuble')) : undefined} onClick={(e) => e.stopPropagation()} style={{ width: 'min(540px,100%)', maxHeight: '86vh', overflowY: 'auto', background: C.card, border: `1px solid ${C.line}`, borderRadius: '20px 20px 0 0', padding: '18px 18px calc(20px + env(safe-area-inset-bottom,0px))' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button type="button" onClick={fermerModal} aria-label={tr('creerVinted.fermer')} style={{ background: 'transparent', border: 'none', color: C.muted, fontSize: 20, cursor: 'pointer', lineHeight: 1, minWidth: 44, minHeight: 44, margin: '-12px -12px 0 0' }}>×</button></div>
          {corps}
        </div>
      </ModaleAccessible>
    );
  };

  const btnSec = { flex: 1 };
  const btnPri = {};

  // (5 nov.) Rangée, plus en ligne, mais il dit qu'elle est encore là (une
  // annonce en pause, une paire à republier) : la case n'est plus signalée.
  const encoreLa = (f) => {
    const k = cleDeFiche(f); const g = { ...(load('vrm_stock_garde_hors_ligne', {}) || {}) }; g[k] = Date.now();
    saveTout('vrm_stock_garde_hors_ligne', g); setTic((x) => x + 1);
    toast(tr('stock.resteDansCase', { numero: String(f.numero) }), 'ok');
  };
  const sortirDeLaCase = (f) => {
    const k = cleDeFiche(f); const ou = ouEst(f); retirerCase(k);
    toast(tr('td.stk.retireCase', { num: f.numero, de: ou ? ' ' + tr('td.stk.de', { meuble: ou.meuble.name }) : '' }), 'ok');
  };

  // ── (5 nov.) LES CHIFFRES EN TÊTE : les annonces actuelles ─────────────────
  // N annonces actuelles (une par paire), dont « à confirmer » NOMMÉ, dont
  // masquées par Vinted ; « au moins » si une lecture manque (nommée) ; rien lu
  // ⇒ « — » et la raison, jamais « aucune annonce ».
  // Les lectures qui manquent, NOMMÉES : « compte_beta sur Vinted, Leboncoin ».
  // (5 nov.) Vestiaire : la raison est dite (« jamais lu », « lue en partie »), avec le geste.
  const MOT_MANQUE_VC = { 'pas lu': tr('stock.manque.vc.pasLu'), 'jamais lu': tr('stock.manque.vc.jamaisLu'), 'lue en partie': tr('stock.manque.vc.enPartie') };   // (29 déc.) traduit
  const manqueTxt = aa ? (() => { const v = aa.manque.filter((x) => x.plateforme === 'vinted').map((x) => x.nom); const e = aa.manque.filter((x) => x.plateforme === 'ebay').map((x) => (x.nom === 'eBay' ? 'eBay' : tr('stock.manque.surEbay', { nom: x.nom }))); const l = aa.manque.some((x) => x.plateforme === 'leboncoin') ? ['Leboncoin'] : [];
    const vc = aa.manque.filter((x) => x.plateforme === 'vestiaire').map((x) => MOT_MANQUE_VC[x.raison] || 'Vestiaire');
    return [...(v.length ? [tr('stock.manque.surVinted', { noms: v.join(', ') })] : []), ...e, ...l, ...vc].join(', '); })() : '';
  const sansNumAutres = aa ? (aa.sansNumero.ebay + aa.sansNumero.leboncoin) : 0;
  // (1er janv. 2027) Ouvert en premier, le Stock restait à « 21 sans N° » : la numérotation vit dans Annonces et Aujourd'hui. Il demande qu'elle
  // passe ici aussi, cachée — jamais quand il écrit ses N° lui-même, ni quand le départ attend SA réponse (src/etiquetage/modeles.js).
  const aNumeroterIci = nSansNum > 0 && !numeroEcritActif() && (() => { const d = lireDepart(load(CLE_DEPART, null));
    return d.choix === 'oui' || (!d.choix && !d.arrivee && (load('vinted_used_numeros', []) || []).length > 0); })() ? nSansNum : 0;
  React.useEffect(() => { demanderNumeros(aNumeroterIci); return () => { demanderNumeros(0); }; }, [aNumeroterIci]);
  const vcSansNum = aa ? (aa.vcSansNumero || []) : [];
  const vcNonDites = aa ? (aa.vcNonJugees || []) : [];
  const aConfVoir = aa ? aa.aConfirmerComptes.filter((c) => (!sitesSC.length || sitesSC.includes(c.plateforme)) && (!comptesSC.length || (c.plateforme === 'vinted' && comptesSC.includes('vinted:' + c.uid)))) : [];
  const aConfTxt = aConfVoir.map((c) => (c.plateforme === 'vestiaire' ? (c.vieille ? `Vestiaire, ${depuisQuand(c.lu)}` : tr('stock.aConf.vcListe')) : c.plateforme === 'leboncoin' ? `Leboncoin, ${quandLectureLbc(c.lu)}` : `${c.nom}, ${depuisQuand(c.lu)}`)).join(' ; ');
  const aConfGeste = [aConfVoir.some((c) => c.plateforme === 'vinted') ? tr('stock.aConf.geste.vinted') : '', aConfVoir.some((c) => c.plateforme === 'vestiaire') ? tr('stock.aConf.geste.vestiaire') : '', aConfVoir.some((c) => c.plateforme === 'leboncoin') ? tr('stock.aConf.geste.leboncoin') : ''].filter(Boolean).join(' ; ');
  // (13 nov., point 45) LA LIGNE DU DERNIER ÉTAT, sans réseau : « Hors connexion — dernier état du
  // 13 nov. à 14:02 » (le jour toujours), une fois ; plus d'un jour ⇒ une ligne ambre. Ce qui ne peut
  // pas attendre (changer un N°, publier) est DIT ici, une fois (`data-hl-refuse`) — jamais grisé en silence.
  // (24 déc., revue design 2, proposition 3) Trois phrases dans la carte : UNE ligne visible (l'état) et ce qui demande le réseau
  // (dit une fois, court) ; le conseil et « plus d'un jour » passent sous « Pourquoi ? ».
  // (31 déc., v19) Le dernier état et son heure se disent sur LA ligne du réseau (src/LigneReseau.jsx), une fois pour toute l'app : cette
  // carte ne reste que pour un Stock jamais lu ici. Elle arrivait après la liste et la poussait de 68 px.
  const blocHorsLigne = etatHl && !Number.isFinite(etatHl.at) ? (
    <div role="status" data-stock-hl-etat={Number.isFinite(etatHl.at) ? new Date(etatHl.at).toISOString() : 'jamais'}
      style={{ border: `1px solid ${C.border}`, background: C.card, borderRadius: 12, padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <span aria-hidden="true" style={{ display: 'flex', color: C.muted, flexShrink: 0, marginTop: 1 }}><Icon name="cloudOff" size={18} /></span>
      <span style={{ flex: '1 1 auto', fontSize: 13, color: C.text, lineHeight: 1.45, minWidth: 0 }}>
        <b style={{ fontWeight: 600 }}>{Number.isFinite(etatHl.at) ? tr('stock.hlDernierEtat', { quand: String(quandEtat(etatHl.at)) }) : tr('stock.hlJamais')}</b>
        <span data-hl-refuse="stock" style={{ display: 'block', color: C.muted, marginTop: 4 }}>{tr('stock.hlRefuse')}</span>
      </span>
      <Pourquoi>
        {etatStockVieux(etatHl.at) ? <span data-stock-hl-vieux="" style={{ display: 'block', marginBottom: 6 }}>{tr('stock.hlVieux')}</span> : null}
        {Number.isFinite(etatHl.at) ? tr('stock.hlDernierEtatSuite') : tr('stock.hlJamaisSuite')}
      </Pourquoi>
    </div>) : null;
  // (14 nov., refonte — AJOUT 3) Plus de carte : une BANDE de chiffres (en ligne · rangées · à ranger)
  // posée sur le fond, les puces d'état sur une ligne, puis les filtres (petites capsules, le compte en
  // UN menu). Les mêmes nombres, les mêmes attributs ; l'explication entière reste dans sa pop-up.
  // (19 déc.) Le même nombre que la liste « À ranger » (`regleARanger`) : en ligne + masquées + fiches à poster, sans case.
  // (29 déc., revue Stock n° 4) « pas su » (`n` null) reste « — », jamais 0 ; une lecture qui manque ⇒ « 3+ » (« au moins »), comme « en ligne ».
  const nARanger = regleAR.n;
  const nARangerTxt = nARanger == null ? '—' : regleAR.auMoins ? tr('ru.stock.auMoins', { n: nombre(nARanger) }) : nombre(nARanger);
  // (1er déc., debutant-2 — « Pas tout lu » ne disait ni quoi ni quand) DEUX faits vrais, de la MÊME lecture (`lecture`, `aa.manque`) :
  // « Dernière lecture : il y a 2 h » (la plus ANCIENNE des lectures Vinted réussies : vraie pour toutes) et, s'il manque une lecture,
  // ce qui n'est pas lu, NOMMÉ (« Pas encore lu : eBay, Leboncoin ») — la couverture du « 1 024+ », juste sous lui.
  const lusMs = lecture && Array.isArray(lecture.vinted) ? lecture.vinted.filter((c) => c && c.ok && Number.isFinite(c.lu)).map((c) => c.lu) : [];
  const luPlusVieux = lusMs.length ? Math.min(...lusMs) : null;
  const puceLu = luPlusVieux != null ? (() => { const h = (Date.now() - luPlusVieux) / 3600000;
    const t = h < 1 ? tr('deb2.stock.luRecent') : h < 48 ? tr('deb2.stock.luH', { n: Math.round(h) }) : tr('deb2.stock.luJ', { n: Math.round(h / 24) });
    return { texte: <span className="vrm-ms-lu"><Icon name="clock" size={15}/><span>{t}</span></span>, attrs: { 'data-stock-lu': String(luPlusVieux), 'aria-label': tr('deb2.stock.luAria', { t }) } }; })() : null;
  const NOM_MANQUE = { ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
  const nomsManque = aa ? [...new Set(aa.manque.map((x) => (x.plateforme === 'vinted' ? String(x.nom || '') : (x.plateforme === 'ebay' && x.nom && x.nom !== 'eBay' ? x.nom : NOM_MANQUE[x.plateforme] || x.plateforme))).filter(Boolean))] : [];
  const pucePasLu = nomsManque.length ? { texte: tr('deb2.stock.pasLu', { liste: nomsManque.slice(0, 2).join(', ') + (nomsManque.length > 2 ? ' +' + (nomsManque.length - 2) : '') }), ton: 'ambre', attrs: { 'data-stock-pas-lu': nomsManque.join(',') } } : null;
  const blocResume = (
    <div className="vrm-ms-stock-resume">
      <div className="vrm-s2d-resume" data-stock-actuelles={lecture === undefined ? 'encours' : (aa && aa.su ? nAffiche : 'passu')} data-stock-au-moins={aa && aa.auMoins ? '1' : '0'} data-stock-a-confirmer={aa && aa.su ? nAConf : undefined} data-stock-masquees={aa && aa.su ? nMasq : undefined} data-stock-rangees={aa && aa.su ? nRangees : undefined}>
        {/* (11 nov., états vides) « au moins 0 » ne se dit jamais (§5) : rien lu et une lecture qui manque ⇒ « — ». */}
        {/* (14 nov., refonte) La bande : le nombre en ligne (« au moins » À CÔTÉ du chiffre quand une lecture manque),
            puis rangées et à ranger — les mêmes nombres que la ligne d'avant, une seule fois chacun (§7). */}
        <BandeChiffres className="vrm-ms-bande" items={[
          { cle: 'enligne', garderVide: true, attrs: { className: 'vrm-ui-bande-item vrm-s2d-resume-n', 'data-stock-plus': aa && aa.auMoins ? '1' : undefined, title: aa && aa.auMoins ? tr('journee.moins') + ' ' + nombre(nAffiche) : undefined },
            // (1er déc., debutant-2) « au moins 1 024 » devient « 1 024+ » (la même convention que les autres écrans, `ru.stock.auMoins`) :
            // le « + » reste collé au chiffre, la lecture qui manque est NOMMÉE juste dessous (la ligne de fraîcheur).
            n: lecture === undefined ? '…' : (aa && aa.su && !(aa.auMoins && nAffiche === 0) ? (aa.auMoins ? tr('ru.stock.auMoins', { n: nombre(nAffiche) }) : nombre(nAffiche)) : null),
            l: <>{tr('deb2.stock.enLigne')}{filtreActif ? tr('stock.filtrees') : ''}</> },
          aa && aa.su && nAffiche > 0 ? { cle: 'aranger', garderVide: true, n: nARanger == null ? null : nARangerTxt, l: tr('ms.stock.aRanger'), attrs: { className: 'vrm-ui-bande-item', 'data-stock-n-a-ranger': nARanger == null ? 'passu' : String(nARanger), 'data-stock-plus': regleAR.auMoins ? '1' : undefined } } : null,
        ]}/>
        {/* (6 nov.) La lecture garde la place des lignes qui suivront (trois lignes) : le Stock ne saute plus quand elles arrivent. */}
        {lecture === undefined && <div className="vrm-s2d-resume-l" data-stock-resume-attente="" style={{ minHeight: 'calc(3 * 1.45em)' }}>{tr('stock.jeLisAnnonces')}</div>}
        {/* (11 nov., états vides) Aucun compte Vinted relié (liste LUE et vide) : le geste qui remplit le Stock. */}
        {comptesLus && Array.isArray(accounts) && accounts.length === 0 && lecture !== undefined && !(sitesStock && !sitesStock.includes('vinted')) && <div data-stock-sans-compte="" style={{ marginTop: 10 }}>
          <Bouton variante="primaire" icone="link" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=messites' })); } catch (_) {} }}>{tr('commun.relierCompte')}</Bouton>
        </div>}
        {lecture && !aa.su && <div className="vrm-s2d-resume-l" data-stock-passu="">{tr('stock.annoncesLues')}{manqueTxt ? ` (${manqueTxt})` : ''}{tr('stock.rienPerduOuvreNav', { nav: NAV.connu ? NAV.nom : tr('stock.tonNavigateur') })}</div>}   {/* (29 déc., revue Stock n° 22) une phrase traduite, le nom du navigateur dedans */}
        {/* (9 nov., lot AI — Julien : « ça fait très moche ») UNE ligne courte (rangées · à ranger, et le
            signal de ce qui manque) ; la phrase d'avant, entière, dans sa pop-up. Ambre : un geste à faire. */}
        {aa && aa.su && <InfoPop nom="stock-resume" titre={tr('stock.annoncesActuelles')} className="vrm-s2d-resume-l"
          ton={nAConf > 0 || aa.manque.length > 0 || aa.vcVieille ? 'ambre' : 'neutre'}
          attrs={{ 'data-stock-resume-court': '' }}
          puces={nAffiche > 0
            ? [pucePasLu, puceLu, nAConf > 0 ? { texte: tr('stock.confirmer', { nAConf: String(nAConf), n: nAConf }), ton: 'ambre' } : null,
               nSansNum + sansNumAutres + vcSansNum.length > 0 ? { texte: tr('stock.sans', { x: String(nSansNum + sansNumAutres + vcSansNum.length) }) } : null,
               { texte: tr('natif.pourquoi') }].filter(Boolean).slice(0, 3)
            : [{ texte: tr('stock.aucuneAnnonceLue') }, pucePasLu, puceLu].filter(Boolean).slice(0, 3)}
          phrase={aa.manque.length > 0 ? tr('stock.phraseLectureManque') : nAConf > 0 ? tr('stock.phraseAConfirmer') : nARanger == null || nARanger > 0 ? tr('stock.phraseRange') : tr('stock.phraseToutRange')}>
        <div data-stock-resume-detail="">
          {nAffiche > 0 ? <><b>{nRangees}</b> {tr('stock.rangeeN', { n: nRangees })} · <b data-stock-resume-a-ranger={nARanger == null ? 'passu' : String(nARanger)}>{nARangerTxt}</b> {tr('stock.encoreRangeeN', { n: nARanger == null ? 2 : nARanger })}</> : tr('stock.aucuneAnnonceLigne')}
          {nAConf > 0 && <span data-stock-a-confirmer-noms=""> {tr('stock.part')} <b>{nAConf}</b> {tr('stock.confirmer2', { n: nAConf })}{aConfTxt} — {aConfGeste})</span>}
          {aa.vcVieille && !aConfVoir.some((c) => c.plateforme === 'vestiaire') && <span data-stock-vc-vieille="">{trj('stock.vestiaireOuvreMes', { depuisQuand: depuisQuand(aa.vcVieille.lu) })}</span>}
          {nMasq > 0 && <> {tr('stock.part')} <b>{nMasq}</b> {tr('stock.masqueeN', { n: nMasq })} {tr('stock.vintedToujoursChez')}</>}
          {nSansNum > 0 && <> · <b>{nSansNum}</b> {tr('stock.sansDonneLeur', { n: nSansNum })}</>}
          {aa.manque.length > 0 && <span data-stock-manque="">{trj('stock.lu', { manqueTxt: manqueTxt })}</span>}
          {sansNumAutres > 0 && <> · {sansNumAutres} {tr('stock.annonceN', { n: sansNumAutres })} {aa.sansNumero.leboncoin && aa.sansNumero.ebay ? tr('ventes.leboncoinEbay') : (aa.sansNumero.leboncoin ? 'Leboncoin' : 'eBay')} {tr('stock.sansCompteeN', { n: sansNumAutres })} {tr('stock.rienDitLequel')}</>}
          {vcSansNum.length > 0 && <span data-stock-vc-sans-numero={vcSansNum.length}> · {vcSansNum.length} {tr('stock.annonceN', { n: vcSansNum.length })} {tr('stock.vestiaireSansCompteeN', { n: vcSansNum.length })} : {vcSansNum.slice(0, 4).map((x) => `« ${x.titre || tr('stock.sansTitreLu')} »`).join(', ')}{vcSansNum.length > 4 ? '…' : ''} {tr('stock.arriveQuandVrm')}</span>}
          {vcNonDites.length > 0 && <span data-stock-vc-non-dites={vcNonDites.length}>{trj('stock.annoncesVestiaireEtat', { n: vcNonDites.length })}</span>}
        </div></InfoPop>}
        {barreSC}
      </div>
    </div>
  );
  // (11 nov., lot actions-serie) Les rangées « Vendues à sortir » et « Plus en ligne » :
  // sélectionner plusieurs paires, agir une fois. « Enlever du stock » = le geste de la
  // ligne (« Je l'ai sortie » pour une vendue : partie + case libérée ; « Je l'ai retirée »
  // pour une plus en ligne : la case seule), écrit EN UNE FOIS (une écriture des cases,
  // pas N écritures qui s'écrasent), après une confirmation qui nomme les N°.
  // (16 nov., lot retirer-case-compact) Les vendues n'ont plus de rangée (la case allumée + la petite fenêtre) : la série ne
  // porte que les « Plus en ligne » (une vendue invisible ne se coche pas).
  const serieStock = useSelectionSerie(useMemo(() => plusEnLigne.map(cleDeFiche), [plusEnLigne.map(cleDeFiche).join('|')]), { nom: 'stock' });
  const actionsSerieStock = () => {
    const parCle = new Map([...vendSortir, ...plusEnLigne].map((f) => [cleDeFiche(f), f]));
    const lignes = (cles) => cles.map((k) => parCle.get(k)).filter(Boolean);
    return [
      { k: 'enlever', libelle: tr('stock.enleverStock'), icone: 'check', variante: 'primaire', faire: async (cles) => {
        const { ok, pasFaits } = trierSerie(lignes(cles), (f) => (ouEst(f) || slots[cleDeFiche(f)]) ? true : tr('stock.enlever.caseIntrouvable'));
        if (!ok.length) return resumeSerie({ faits: [], pasFaits }, { un: tr('stock.enlever.un'), plusieurs: tr('stock.enlever.plusieurs') });
        const nv = ok.filter((f) => rangeeEtat(f) === 'vendue').length;
        if (!(await askConfirm({ title: tr('stock.enleverPairesStock', { n: String(ok.length) }), desc: `${ok.map((f) => 'N°' + f.numero).join(', ')}\n${nv ? tr('stock.enlever.vendus', { n: nv }) + ' ' : ''}${ok.length - nv ? tr('stock.enlever.plusEnLigne', { n: String(ok.length - nv) }) + ' ' : ''}${tr('stock.enlever.numeros')}`, ok: tr('stock.enlever.ok'), cancel: tr('stock.enlever.annuler')}))) return { annule: true };
        const u = { ...(slotsRef.current || slots) }; for (const f of ok) delete u[cleDeFiche(f)];   // (29 déc.) la copie VIVANTE, après la question
        const vendues = ok.filter((f) => rangeeEtat(f) === 'vendue');
        if (vendues.length) setPairsLost((prev) => { const n = { ...prev }; const at = new Date().toISOString(); for (const f of vendues) n[cleDeclarationPartie(f.numero, f.id, numeros)] = { id: String(f.id), at, title: f.title || '', from: 'stock' }; save('vinted_pairs_lost', n); return n; });
        ecrireSlots(u);
        return resumeSerie({ faits: ok, pasFaits }, { un: tr('stock.enlever.faitUn'), plusieurs: tr('stock.enlever.faitPlusieurs') });
      } },
      { k: 'exporter', libelle: tr('reglages.donnees.exporter'), icone: 'doc', faire: (cles) => {
        const L = lignes(cles);
        // (29 déc., revue Stock n° 43) en-têtes et états traduits
        const csv = csvDe(['numero', 'article', 'etat', 'meuble', 'rangee', 'colonne'].map((k) => tr('stock.csv.' + k)), L.map((f) => { const ou = ouEst(f); return [f.numero, f.title || '', rangeeEtat(f) === 'vendue' ? tr('stock.csv.venduASortir') : tr('stock.csv.plusEnLigne'), ou ? ou.meuble.name : '', ou ? ou.rangee : '', ou ? ou.colonne : '']; }));
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = `stock-${jourParis()}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        return resumeSerie({ faits: L, pasFaits: [] }, { un: tr('stock.exporteUn'), plusieurs: tr('stock.exportePlusieurs') });
      } },
    ];
  };
  // ── Vendues à sortir · Plus en ligne : rangées, plus des annonces actuelles ──
  const ligneRangee = (f, gestes, sous = null) => { const ou = ouEst(f); const sold = estVendu(f); return (
    <div key={f.id} {...serieStock.ligne(cleDeFiche(f))} className="vrm-s2d-liste-ligne" data-stock-rangee={cleDeFiche(f)} style={{ flexWrap: 'wrap' }}>
      <span className="vrm-s2d-vig"><CaseSerie serie={serieStock} cle={cleDeFiche(f)} etiquette={'N°' + f.numero} surPhoto/>{Vignette({ f: f, sold: sold, hors: !sold && rangeeEtat(f) === 'plusenligne', mini: true })}</span>
      <span className="vrm-s2d-txt"><span className="vrm-s2d-txt-t"><b>N°{f.numero}</b> · {f.title || '—'}</span>
        {sous ? <span className="vrm-s2d-txt-s" data-stock-retour-libelle="">{sous}</span> : null}
        <span className="vrm-s2d-txt-s">{ou ? <><b>{ou.meuble.name}</b> {tr('stock.rangee4')} {ou.rangee}{tr('stock.colonne')} {ou.colonne}</> : (f.retour && !slots[cleDeFiche(f)] ? 'pas encore rangé — à mettre dans une case' : tr('stock.caseIntrouvable'))}</span></span>
      <div className="vrm-s2d-gestes">{ou && <Bouton variante="secondaire" onClick={() => montrer(f)}>{tr('stock.voirCase')}</Bouton>}{gestes}</div>
    </div>); };
  // (13 nov., point 29) LES ARTICLES REVENUS D'UN RETOUR : sous SON N°, « Retour du <date lue> — à vérifier
  // et remettre en ligne ». « Remettre en ligne » mène aux Retours (Colis → Envoyés), où SON clic ouvre
  // « Republier à la main ». Sans N° connu : comptés, « à numéroter » (un N° viendra à la remise en ligne).
  const revenus = fiches.filter((f) => f.retour && !f.actuelle && !f.doublure);
  const blocRetours = (revenus.length || retoursANumeroter) ? (
    <Card style={{ padding: '12px 13px' }}>
      <div data-stock-retours={revenus.length} data-stock-retours-a-numeroter={retoursANumeroter || undefined}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 4 }}>{revenus.length + retoursANumeroter > 1 ? tr('stock.revenusRetour', { n: revenus.length + retoursANumeroter }) : tr('stock.revenuRetourUn')}</div>
        {revenus.map((f) => ligneRangee(f, <Bouton variante="secondaire" data-stock-remettre-en-ligne={cleDeFiche(f)} onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=cat_bord' })); } catch (_) {} }}>{tr('stock.remettreEnLigne')}</Bouton>, libelleRetour(f.retour)))}
        {retoursANumeroter > 0 && <p data-stock-retours-sans-num="" style={{ fontSize: 13, color: C.muted, margin: '6px 0 0', lineHeight: 1.45 }}>{retoursANumeroter > 1 ? tr('stock.retoursSansNum', { n: retoursANumeroter }) : tr('stock.retourSansNumUn')}</p>}
      </div>
    </Card>) : null;
  // (16 nov., lot retirer-case-compact — Julien : « enlever la paire de sa case ça prend trop de place », puis « la case
  // doit être en surbrillance si l'article n'est pas rangé/retiré — pas de pop-up ») Le bloc « Vendues à sortir » (une
  // ligne par paire, « Je l'ai sortie ») n'est plus posé : la case de chaque vendue est allumée sur le plan (`is-vendue`),
  // son toucher la sort (`sortirAnnulable`). « À faire » désigne ces cases.
  const barreSerieStock = <BarreSerie serie={serieStock} actions={actionsSerieStock()} rendreIcone={(n, t) => <Icon name={n} size={t}/>}/>;
  const blocPlusEnLigne = plusEnLigne.length ? (
    <Card style={{ padding: '12px 13px' }}>
      <div data-stock-plus-en-ligne={plusEnLigne.length}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{trj('stock.plusLigne', { plusEnLigneN: plusEnLigne.length })}</div>
        <InfoPop nom="stock-plus-en-ligne" titre={tr('stock.plusLigne2')} style={{ margin: '2px 0 4px' }} resume={tr('stock.plusEnLigneResume')}>
          <p>{tr('stock.rangeesMaisPlus')}</p>
        </InfoPop>
        {plusEnLigne.map((f) => ligneRangee(f, <>
          <Bouton variante="secondaire" data-stock-retirer-case={cleDeFiche(f)} onClick={() => sortirDeLaCase(f)}>{tr('stock.jeAiRetiree')}</Bouton>
          <Bouton variante="discret" data-stock-encore-la={cleDeFiche(f)} onClick={() => encoreLa(f)}>{tr('stock.encore')}</Bouton>
        </>))}
      </div>
    </Card>) : null;
  const blocPasSu = rangeesPasSu.length && aa ? (
    // (9 nov., lot AI) Une ligne courte (« 3 rangées pas vérifiées · N°5, N°27… ») ; la phrase entière en pop-up.
    <InfoPop nom="stock-pas-verifiees" titre={tr('stock.rangesPasVerifies')} ton="neutre" style={{ margin: 0 }}
      attrs={{ 'data-stock-rangees-passu': rangeesPasSu.length }}
      puces={[{ texte: tr('stock.verifiees', { n: String(rangeesPasSu.length) }) }]}
      phrase={tr('ta17.d.stockPasSu')}>
      {/* (6 nov., onglets B) La lecture qui manque est déjà NOMMÉE en tête (« pas lu : … ») : elle ne se redit
          pas ici (§7, une phrase une fois — mesuré sur sa base : « Vestiaire (jamais lu : ouvre… ») deux fois). */}
      <p data-stock-rangees-passu-detail="">{tr('stock.rangesPasVerifiesN', { n: rangeesPasSu.length })} ({rangeesPasSu.slice(0, 6).map((f) => 'N°' + f.numero).join(', ')}{rangeesPasSu.length > 6 ? '…' : ''}) : {aa.manque.length > 0 && manqueTxt ? tr('stock.lectureManqueTout') : (manqueTxt || tr('stock.lectureCompteManque'))}{tr('stock.lignePartieSu')}</p>
    </InfoPop>) : null;
  // ── La liste de toutes les annonces actuelles, et où chacune est ────────────
  // (14 nov., refonte Messages · E-mails · Stock — AJOUT 2 et 3 de Julien) LA LISTE D'ABORD, DENSE :
  // une rangée de 68 px (vignette 52, le N° en pastille et le modèle sur UNE ligne, UNE sous-ligne :
  // sites · compte · où elle est rangée · sa note), le geste en texte d'action à droite. Plus de carte
  // autour (un groupe blanc inset, filets indentés) ; même contenu, mêmes attributs, même tri, 60 par 60.
  const blocListe = aa && aa.su && articlesVus.length ? (
    <section className="vrm-ms-section" aria-label={tr('stock.ligne')}>
      <div className="vrm-ms-groupe sb-liste" data-sb-liste="" onClick={clicAvantSite} data-stock-liste={articlesVus.length}>
        {articlesTries.slice(0, maxListe).map((a, i) => {
          const f = a.cle ? ficheParCle[a.cle] : null;
          const fOu = f ? ((ouEst(f) ? f : null) || (a.aussi || []).map((n) => ficheParCle[cleNum(n)]).filter(Boolean).find((x) => ouEst(x)) || null) : null;
          const ou = fOu ? ouEst(fOu) : null;
          // (16 nov.) Une paire NUMÉROTÉE monte à sa place au toucher (téléphone) ; à l'ordinateur sa fiche s'ouvre en plan.
          // Son identité : son N° (`a.cle`, par identité) ; le prix et la date lus par le premier site qui les donne ; la place
          // du Stock ; le prix d'achat saisi de ce N°. Sans N° : rien ne monte (aucune identité à ouvrir).
          const siteLu = (a.sites || []).find((x) => x && x.prix != null) || null;
          const depuisMs = siteLu && siteLu.depuis != null ? (typeof siteLu.depuis === 'number' ? siteLu.depuis : Date.parse(siteLu.depuis)) : NaN;
          const flS = a.cle ? attrsFicheLigne({ contexte: 'stock', site: 'stock', cle: 's' + a.cle, nums: [String(a.numero)], photo: a.photo || '', titre: a.titre || '' }) : {};
          const avS = a.cle ? attrsAvantSite({ site: 'stock', id: a.cle, prix: siteLu ? montant(siteLu.prix) : '', jours: Number.isFinite(depuisMs) && depuisMs <= Date.now() ? Math.floor((Date.now() - depuisMs) / 86400000) : null, num: a.numero,
            place: ou ? trj('stock.rangeeColonne', { name: ou.meuble.name, rangee: ou.rangee, colonne: ou.colonne }) : '' }) : {};
          return (
            <div key={a.ids[0]} {...flS} {...avS} className={'vrm-s2d-liste-ligne vrm-ms-rangee vrm-at-entree' + (a.cle ? ' sb-rangee-site' : '')} style={{ '--i': i }} data-stock-annonce={a.cle || 'sans:' + a.ids[0]} data-stock-annonce-etat={a.etat} data-stock-annonce-plats={a.plateformes.join(',')} data-stock-annonce-place={ou ? `${ou.meuble.name}|${ou.rangee}|${ou.colonne}` : (a.cle ? 'non-range' : 'sans-numero')}>
              <span className="vrm-s2d-vig">{Vignette({ f: { numero: a.numero || '—', title: a.titre, photo: a.photo }, sold: false, mini: true })}</span>
              <span className="vrm-s2d-txt">
                <span className="vrm-s2d-txt-t">{a.cle ? <b className="vrm-ms-num">N°{a.numero}</b> : null}<span className="vrm-ms-titre">{a.titre || '—'}</span></span>
                {/* UNE sous-ligne en texte (1 000 rangées : le moins de nœuds possible) : sites · comptes · état · aussi · où. */}
                <span className="vrm-s2d-txt-s vrm-ms-sous">
                  <span className="vrm-s2d-sites" data-stock-sites={a.plateformes.join(',')}>{a.plateformes.map((x) => NOM_PLAT_FILTRE[x] || x).join(', ')}</span>
                  {[a.comptes.length ? ' · ' + a.comptes.map((u) => comptesNoms.get(u) || u).join(', ') : '', a.etat === 'aconfirmer' ? tr('stock.confirmer3') : (a.etat === 'masquee' ? tr('stock.masqueeVinted') : ''), (a.aussi || []).length ? ' · aussi N°' + a.aussi.join(', N°') : '', ' · '].join('')}
                  <span className={ou ? 'vrm-ms-ou' : undefined}>{ou ? trj('stock.rangeeColonne', { name: ou.meuble.name, rangee: ou.rangee, colonne: ou.colonne }) : (a.cle ? tr('stock.encoreRangee') : tr('stock.sansRangeable'))}</span>
                  {/* (10 nov., lot BD) La note privée de la paire, par son N° (jamais le titre). */}
                  {a.cle ? <NotePaireCoque numero={a.numero} ajout rangee/> : null}
                </span>
              </span>
              {a.cle && f && (ou || !estVendu(f)) && <button className="vrm-ms-geste" type="button" data-stock-annonce-geste={ou ? 'voir' : 'ranger'} onClick={() => { if (ou) montrer(fOu); else if (designV2) setPlace(a.cle); else { setPlace(a.cle); const c = caseProposeeDe(a.cle); if (c) { viserCase(c.meubleId, c.i); toast(tr('stock.toucheCaseRanges', { placeNum: String(a.numero), caseEnMots: String(caseEnMots(c)) })); } else toast(tr('stock.toucheCaseRanges3', { numero: String(a.numero) })); } }}>{ou ? tr('stock.voir') : tr('stock.ranger2')}</button>}
              {a.cle ? <span className="sb-avant-place" data-sb-avant-place=""/> : null}
            </div>); })}
      </div>
      <PaireAvantSiteHote site="stock" achatDe={achatDuNumeroLu}/>
      {articlesVus.length > maxListe && <button className="vrm-ms-plus" type="button" data-stock-liste-plus="" onClick={() => setMaxListe((x) => x + 60)}>{trj('stock.voirPlus', { maxListe: maxListe, articlesVusN: articlesVus.length })}</button>}
    </section>) : null;

  // ── (16 nov., lot ecrans-restes) LES PAIRES IMPORTÉES D'UN AUTRE OUTIL (`vrm_stock_importe`) ──────────
  // Elles ne se voyaient nulle part (récit 2026-11-11-import-autre-outil.md). Montrées ici sous LEUR N°, avec
  // l'emplacement et le prix d'achat tels que son fichier les disait ; une paire reliée à une annonce (son clic)
  // ou dont le N° est porté par une fiche est déjà dans la liste au-dessus : pas deux fois (src/stockImporteVue.js).
  // Toucher une ligne ouvre SA fiche (« Tout sur le N° »). Rien n'est écrit ici.
  const portesImp = new Set([...Object.values(numeros || {}).map((x) => cleNum((x && x.numero) || '')).filter(Boolean), ...Object.keys(ficheParCle)]);
  const importees = importeesAuStock(stockImporte, { cleNum, numerosPortes: portesImp });
  const blocImportees = importees.length ? (
    <section className="vrm-ms-section" data-stock-importees={importees.length} aria-label={tr('er.stock.titre')}>
      <h2 className="vrm-ms-h2">{tr('er.stock.titreN', { n: importees.length })}</h2>
      <div className="vrm-ms-groupe">
        {importees.slice(0, maxImp).map((x) => (
          <button key={x.cle} type="button" className="vrm-s2d-liste-ligne vrm-ms-rangee" data-stock-importee={x.cle}
            onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:fiche-article', { detail: x.numero })); } catch (_) {} }}
            style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', minHeight: 44 }}>
            <span className="vrm-s2d-vig">{Vignette({ f: { numero: x.numero, title: x.titre, photo: null }, sold: false, mini: true })}</span>
            <span className="vrm-s2d-txt">
              <span className="vrm-s2d-txt-t"><b className="vrm-ms-num">N°{x.numero}</b><span className="vrm-ms-titre">{x.titre || '—'}</span></span>
              <span className="vrm-s2d-txt-s vrm-ms-sous" data-stock-importee-sous="">{[x.emplacement ? tr('er.stock.emplacement', { lieu: x.emplacement }) : tr('er.stock.sansEmplacement'), x.prix != null ? tr('er.stock.achat', { prix: x.prix }) : ''].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="vrm-ms-chevron" aria-hidden="true">›</span>
          </button>))}
      </div>
      {importees.length > maxImp && <button className="vrm-ms-plus" type="button" data-stock-importees-plus="" onClick={() => setMaxImp((v) => v + 60)}>{tr('er.stock.voirPlus', { n: importees.length - maxImp })}</button>}
    </section>) : null;

  // ── (11 nov., lot DJ4) À PART : ce qui n'est pas « en ligne » mais reste chez lui ──────
  // Trois replis fermés : « À confirmer » (lecture de plus de 24 h : la date de lecture dite),
  // « Masquées par Vinted », « Gardées chez toi » (SA réponse « Oui, je la garde » : hors ligne,
  // à republier). Rien n'y est compté dans « en ligne », rien n'y est supprimé.
  const ligneAPart = (a, sous) => (
    <div key={a.ids ? a.ids[0] : a.id} className="vrm-s2d-liste-ligne" data-stock-a-part={a.cle || cleNum(a.numero) || 'sans'}>
      <span className="vrm-s2d-vig">{Vignette({ f: { numero: a.numero || '—', title: a.titre, photo: a.photo }, sold: false, mini: true })}</span>
      <span className="vrm-s2d-txt"><span className="vrm-s2d-txt-t">{a.numero ? <b>N°{a.numero} · </b> : null}{a.titre || '—'}</span><span className="vrm-s2d-txt-s">{sous}</span></span>
    </div>);
  const repliAPart = (cle, titre, liste, rendu, pied = null) => (liste.length ? (
    <details className="vrm-repli vrm-s2d-a-part" data-stock-repli={cle} data-n={liste.length}>
      <summary><span>{titre} · {liste.length}</span></summary>
      <div>{liste.slice(0, 60).map(rendu)}{liste.length > 60 ? <p className="vrm-aide" style={{ fontSize: 12, color: C.muted }}>{trj('stock.plus', { x: liste.length - 60 })}</p> : null}{pied}</div>
    </details>) : null);
  const blocAPart = aa && aa.su && (nAConf || nMasq || gardees.length) ? (
    <Card style={{ padding: '6px 13px' }}>
      <div data-stock-a-part-blocs="">
        {repliAPart('aconfirmer', tr('annonces.confirmer3'), parEtat.aConfirmer, (a) => ligneAPart(a, `${a.plateformes.map((x) => NOM_PLAT_FILTRE[x] || x).join(' · ')}${a.comptes.length ? ' · ' + a.comptes.map((u) => comptesNoms.get(u) || u).join(', ') : ''}`),
          aConfTxt ? <p className="vrm-aide" data-stock-a-confirmer-quand="" style={{ fontSize: 12, color: C.muted, lineHeight: 1.45 }}>{aConfTxt} — {aConfGeste}</p> : null)}
        {repliAPart('masquees', tr('stock.masqueesVinted'), parEtat.masquees, (a) => ligneAPart(a, a.comptes.map((u) => comptesNoms.get(u) || u).join(', ') || 'Vinted'))}
        {repliAPart('gardees', tr('stock.gardeesChezToi'), gardees, (g) => ligneAPart(g, tr('stock.horsLigneRepublier')),
          <Bouton variante="secondaire" data-stock-republier="" style={{ width: '100%', marginTop: 6 }} onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=republier' })); } catch (_) {} }}>{tr('stock.republier')}</Bouton>)}
      </div>
    </Card>) : null;

  // ── (6 nov.) L'INVENTAIRE : l'ATTENDU est celui du Stock, tel quel (une source) ──
  // Les annonces actuelles (`aa`, la règle unique « en ligne »), les N° prouvés vendus
  // (`vrm_stock_vendus` — jamais publié ⇒ `null`, pas su), les paires gardées « encore
  // là », et `jugeable` (la même question que « Plus en ligne »). Les jugements, le
  // bilan, la fusion et l'écriture sont dans src/inventaire.js. AUCUN N° n'est changé :
  // l'écran n'écrit que `vrm_inventaire` ; « Je l'ai sortie » est `sortir` d'ici.
  // (27 déc.) La preuve lue par le Stock lui-même compte autant que la publication d'Annonces : sans elle, un vendu était « attendu »,
  // et l'inventaire tournant le proposait parmi les 10 à vérifier.
  const vendusSus = ev.su || !!(venduSig && Array.isArray(venduSig.nums));
  const fabriquerStockInv = () => {
    let stockInv;
    if (lecture === undefined) stockInv = undefined;
    else if (!aa) stockInv = null;
    else {
      const physSig = load('vinted_nums_physiques', null);
      const dblSig = load('vrm_num_doublons', null);
      const connues = new Set(Object.keys(fichesParCle));
      try { (load('vinted_used_numeros', []) || []).forEach((v) => { const c = cleNum(v); if (c) connues.add(c); }); } catch (_) {}
      try { Object.values(load('vinted_sale_overrides', {}) || {}).forEach((o) => { const c = cleNum(o && o.numero); if (c) connues.add(c); }); } catch (_) {}
      try { Object.values(vcLocStock.auto || {}).forEach((v) => { const c = cleNum(v); if (c) connues.add(c); }); } catch (_) {}
      const gardees = {};
      for (const k of Object.keys(garder)) { const f = (fichesParCle[k] || []).find((x) => !horsCompte(x)); if (f) gardees[k] = { numero: f.numero, titre: f.title || '', photo: f.photo || null }; }
      stockInv = { su: aa.su, articles: aa.articles, manque: aa.manque,
        vendus: vendusSus ? vendus : null,
        physiques: physSig && Array.isArray(physSig.nums) ? new Set(physSig.nums.map((x) => cleNum(x)).filter(Boolean)) : null,
        garder, gardees, jugeable, connues, archive: archiveNumeros(),
        doublons: dblSig && Array.isArray(dblSig.nums) ? new Set(dblSig.nums.map((x) => cleNum(x)).filter(Boolean)) : null, slots };
    }
    return stockInv;
  };
  // (9 nov.) L'INVENTAIRE HORS CONNEXION : la liste des paires attendues, FIGÉE sur cet
  // appareil au nom de CE vendeur (src/inventaireHorsLigne.js), chaque fois que le Stock
  // l'a LUE (`aa.su`) — jamais une liste « pas su ». Les réponses de `jugeable` sont
  // rejouées pour chaque N° qui a une fiche ; aucune écriture de N° (sa seule clé).
  const sigAttendu = aa && aa.su ? [aa.articles.length, aa.manque.length, lecture && lecture.at, Object.keys(slots || {}).length, Object.keys(garder).length, meubles.length, vendusSus ? [...vendus].sort().join(',') : -1].join('|') : '';
  React.useEffect(() => {
    if (!sigAttendu || etatHl) return;   // (13 nov.) hors réseau, la liste n'est pas « relue » : jamais refigée à l'heure d'aujourd'hui
    const uidV = AUTH.user && AUTH.user.id; if (!uidV) return;
    const t = setTimeout(() => {
      try {
        const st = fabriquerStockInv(); if (!st || !st.su) return;
        const f = figerAttendu({ uid: uidV, at: Date.now(), stock: st, fichesCles: Object.keys(fichesParCle), meubles, noms: Object.fromEntries(comptesNoms) });
        if (f) ecrireAttendu(uidV, f, localStorage);
      } catch (_) {}
    }, 800);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sigAttendu, etatHl]);
  // (14 nov., lot 129) L'INVENTAIRE TOURNANT : les unités de l'attendu (src/inventaire.js, la même règle
  // que « Faire l'inventaire » : paires présentes, par N°), recalculées quand l'attendu change (`sigAttendu`).
  // (27 déc.) Jamais un vendu parmi les 10 du jour (`indexerAttendu` ne dit pas « vendu » : la preuve l'écarte ici).
  const unitesTournant = React.useMemo(() => {
    if (!sigAttendu) return null;
    try { const st = fabriquerStockInv(); return st && st.su ? indexerAttendu(st, cleNum).unites.filter((u) => !(st.vendus && u.cles.some((k) => st.vendus.has(k)))) : null; } catch (_) { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sigAttendu]);
  const elInventaire = inventaire ? (() => {
    const stockInv = fabriquerStockInv();
    const ficheDe = (k) => ficheParCle[k] || (fichesParCle[k] || [])[0] || null;
    return <InventaireStock stock={stockInv} meubles={meubles} slots={slots} owner={AUTH.user?.id || ''} cle={cleNum}
      lire={lireLigneInventaire} ecrire={ecrireLigneInventaire} Feuille={SheetShell} Micro={MicDictee} confirmer={askConfirm} nomsComptes={comptesNoms}
      horsLigne={etatHl && Number.isFinite(etatHl.at) ? { at: etatHl.at } : null}
      onFermer={() => { setInventaire(false); if (retourAnnuel.current) { retourAnnuel.current = false; setAnnuel(true); } }}
      onFiche={(n) => { try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(n) })); } catch (_) {} }}
      onVoirCase={(k) => { const f = ficheDe(k); setInventaire(false); montrer(f ? { ...f, numero: f.numero } : { numero: k }); }}
      peutSortir={(k) => !!ficheDe(k)} onSortir={(k) => { const f = ficheDe(k); if (f) sortirAnnulable({ ...f, id: f.id, numero: f.numero, title: f.title || "" }); }}/>;
  })() : null;

  // (5 nov.) Qui découvre : l'explication animée (données inventées), puis le
  // geste. Sans annonce actuelle ni meuble, il n'y a rien d'autre à montrer.
  // (11 nov.) La feuille de fin d'année, montée sur les DEUX chemins (Stock vide compris : « Clôturer l'année » l'ouvre).
  const elAnnuel = annuel ? <InventaireAnnuel owner={AUTH.user?.id || ''} cle={cleNum} Feuille={SheetShell} lire={lireLigneInventaire} onFermer={() => { DEMANDE_INVENTAIRE_ANNUEL.at = 0; setAnnuel(false); }} onSaisirPrix={saisirPrixStock}
      onVerifier={() => { retourAnnuel.current = true; setAnnuel(false); setInventaire(true); }}
      onAnnonces={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vinted_annonces' })); } catch (_) {} }}/> : null;
  if (!designV2 && !fiches.length && !meubles.length) return (<>
    {elInventaire}
    {elAnnuel}
    {blocHorsLigne}
    {blocResume}
    <StockExplication sneakers={vendReel() === 'sneakers'} />
    {aa && aa.su && !aa.n && <Card style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{aa.auMoins ? tr('stock.aucuneAnnonceLue2') : tr('stock.aucuneAnnonceLigne2')}</Card>}
  </>);

  // (5 nov.) Ce qui est sorti TOUT SEUL des meubles (colis parti) : dit, avec
  // « Remettre » (sur son clic : sa case si elle est libre ; une paire remise
  // n'est plus jamais sortie toute seule — `vrm_stock_garder`).
  const limJ = Date.now() - 14 * 86400000;
  const sortisMeubles = Object.values(journal || {}).filter((x) => x && x.source === 'meubles' && x.at > limJ).sort((a, b) => b.at - a.at);
  const jourCourt = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
  // (4 déc., sortis-remettre) JAMAIS pour un article VENDU et pas annulé (`peutRemettre` : la preuve de vente ; une vente
  // annulée en sort) — rien n'est écrit, le bouton n'est pas proposé. SA case si elle a encore de la place ; sinon il
  // attend dans « À ranger » (`garder` le garde montré), dit.
  const remettre = (x) => {
    const k = cleNum(x.cle || x.num);
    if (!peutRemettre(x, { vendus, cle: cleNum })) return false;
    const g = { ...(load('vrm_stock_garder', {}) || {}) }; g[k] = Date.now(); saveTout('vrm_stock_garder', g);
    const nj = { ...(journal || {}) }; delete nj[x.cle]; saveTout('vrm_stock_sortis', nj); setJournal(nj);
    const r = remettreCase({ slots, meubles, sorti: x, vendus, cle: cleNum });
    if (r.remise) { if (r.slots !== slots) ecrireSlots(r.slots); const mm = meubles.find((m) => String(m.id) === String(x.meubleId)); const pp = mm ? placeDe(mm, x.i) : null;   // (29 déc.) les mots de la place, à l'affichage (comme le plan et « Où est… »)
      toast(tr('stock.remiseDansSera', { num: String(x.num), itemName: String(mm ? mm.name : x.itemName), nom: String(pp ? placeSeule(pp) : x.nom) }), 'ok'); }
    else if (designV2) toast(tr('stp.sortis.aRanger', { num: String(x.num) }));
    else { setPlace(k); toast(tr('stock.toucheCasePoses', { num: String(x.num), raison: r.code ? tr('stock.raison.' + r.code) : String(r.raison) })); }
    return true;
  };
  // (14 déc., N° 213 — Julien : « elle doit l'enlever toute seule ») « ANNULER » une sortie SEULE (`auto`, posée par la sortie
  // automatique), sur SON clic, si VRM s'est trompé : même pour un vendu (il dit qu'il est chez lui). `garder` d'abord : elle ne
  // sortira plus jamais toute seule ; SA case si elle a de la place, sinon elle attend dans « À ranger » (dit).
  const annulerSortie = (x) => {
    if (!x || x.auto !== true) return false;
    const k = cleNum(x.cle || x.num);
    const g = { ...(load('vrm_stock_garder', {}) || {}) }; g[k] = Date.now(); saveTout('vrm_stock_garder', g);
    const nj = { ...(journal || {}) }; delete nj[x.cle]; saveTout('vrm_stock_sortis', nj); setJournal(nj);
    const r = annulerSortieSeule({ slots, meubles, sorti: x, cle: cleNum });
    if (r.remise) { if (r.slots !== slots) ecrireSlots(r.slots); toast(tr('stp.sortis.annulee', { num: String(x.num) }), 'ok'); }
    else toast(tr('stp.sortis.aRanger', { num: String(x.num) }));
    return true;
  };
  const blocSortis = sortisMeubles.length ? (
    <div className="vrm-s2d-sortis" data-stock-sortis-meubles={sortisMeubles.length}>
      <div className="vrm-s2d-sortis-titre">{trj('stock.casesLibereesToutes', { sortisMeublesN: sortisMeubles.length })}</div>
      <div className="vrm-aide" style={{ fontSize: 12, color: C.muted, lineHeight: 1.45 }}>{tr('stock.colisPartiCase')}</div>
      {sortisMeubles.map((x) => (
        <div key={x.cle} className="vrm-s2d-sorti" data-stock-sorti-meuble={x.cle}>
          <span style={{ flex: '1 1 220px', minWidth: 0, fontSize: 13, color: C.text, lineHeight: 1.4 }}>
            <b>N°{x.num}</b>{x.titre ? ` · ${x.titre}` : ''}
            <span style={{ display: 'block', color: C.muted, fontSize: 12 }}>{x.itemName}{x.nom ? ` · ${x.nom}` : ''} {tr('stock.texte')} {jourCourt(x.at)} — {x.plateforme || 'Vinted'} : {x.statut || tr('stock.colisParti')}</span>
            {/* (15 nov., étagères) Dans une pile : qui est descendu quand ce colis est parti (l'emplacement, jamais le N°). */}
            {Array.isArray(x.descendus) && x.descendus.length ? <span data-sorti-descendus={x.descendus.join(',')} style={{ display: 'block', color: C.text, fontSize: 12 }}>{phraseDescentes(x.descendus.map((k) => ({ cle: k, crans: 1 })))}</span> : null}
          </span>
          <Bouton variante="secondaire" data-stock-remettre-meuble={x.cle} onClick={() => remettre(x)}>{tr('stock.remettre')}</Bouton>
        </div>
      ))}
    </div>
  ) : null;

  // Ce que la recherche montre : chaque article trouvé, et OÙ il est.
  const MAX_RES = 30;
  const blocCherche = (
    <div data-stock-recherche="" style={{ position: 'sticky', top: 6, zIndex: 25, background: C.bg, paddingBottom: 6 }}>
      <div style={{ position: 'relative' }}>
        <span aria-hidden="true" style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: C.muted, display: 'flex' }}><Icon name="search" size={18} /></span>
        <input ref={chercheRef} value={q} onChange={(e) => { setQ(e.target.value); setCibles([]); }}
          onKeyDown={(e) => { if (e.key === 'Escape') { setQ(''); setCibles([]); } if (e.key === 'Enter' && resultats.length === 1) { e.preventDefault(); const f = resultats[0]; if (ouEst(f)) montrer(f); else setModal({ type: 'fiche', cle: cleDeFiche(f) }); }
            else if (e.key === 'Enter' && resultats.length > 1) { e.preventDefault(); setCibles(resultats.map(cleDeFiche)); setQ(''); try { e.currentTarget.blur(); } catch (_) {} } }}
          type="search" enterKeyHint="search" autoComplete="off"
          placeholder={tr('stock.marqueTaille')} aria-label={tr('stock.retrouverArticleDans')}
          style={{ width: '100%', boxSizing: 'border-box', padding: `13px ${DICTEE_OK ? 92 : 40}px 13px 40px`, borderRadius: 12, border: `1.5px solid ${filtre ? C.accent : C.line}`, background: C.card, color: C.text, fontSize: 17, outline: 'none', minHeight: 48 }} />
        <span style={{ position: 'absolute', right: (q || cibles.length > 0) ? 46 : 5, top: '50%', transform: 'translateY(-50%)' }}><MicDictee titre={vendReel() === 'sneakers' ? tr('stock.chercherVoixNumero') : tr('stock.chercherVoixNumero2')} onText={(t) => { setQ(requeteDeLaVoix(t).requete); setCibles([]); }} /></span>
        {(q || cibles.length > 0) && <button type="button" onClick={() => { setQ(''); setCibles([]); }} aria-label={tr('reglages.recherche.effacer')} style={{ position: 'absolute', right: 2, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, background: 'transparent', border: 'none', color: C.muted, fontSize: 20, cursor: 'pointer' }}>×</button>}
      </div>
      {filtre && (
        <div data-stock-resultats={resultats.length} style={{ marginTop: 6, background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, maxHeight: '46vh', overflowY: 'auto' }}>
          {resultats.length === 0
            ? <div data-stock-rien="" style={{ padding: '14px 14px', fontSize: 15, color: C.muted, lineHeight: 1.45 }}>{qEstNum
                ? <>{tr('stock.aucunArticle')}{motsQ[0].toUpperCase()} {tr('stock.stockPeutEtre')}</>
                : <>{tr('stock.aucunArticleStock')} {q.trim()} ».</>}</div>
            : resultats.slice(0, MAX_RES).map((f) => { const ou = ouEst(f); const sold = estVendu(f);
              return (
                <button type="button" key={f.id} data-stock-res={cleDeFiche(f)} onClick={() => { if (ou) montrer(f); else setModal({ type: 'fiche', cle: cleDeFiche(f) }); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', width: '100%', minHeight: 64, border: 'none', borderBottom: `1px solid ${C.line}`, background: 'transparent', color: C.text, cursor: 'pointer', textAlign: 'left' }}>
                  <span style={{ position: 'relative', width: 48, height: 48, borderRadius: 12, overflow: 'hidden', flex: 'none', background: C.card2 }}>{Vignette({ f: f, sold: sold })}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}><b>N°{f.numero}</b> · {f.title || '—'}</span>
                    <span data-stock-ou={ou ? `${ou.meuble.name}|${ou.rangee}|${ou.colonne}` : 'non-range'} style={{ display: 'block', fontSize: 13, marginTop: 2, color: ou ? C.text : C.muted, fontWeight: ou ? 700 : 500 }}>
                      {ou ? <>{ou.meuble.name} {tr('stock.rangee4')} {ou.rangee}{tr('stock.colonne')} {ou.colonne}</> : tr('stock.encoreRangeDans')}{sold ? <span style={{ color: C.accentTexte, fontWeight: 700 }}> {tr('stock.vendue')}</span> : null}
                    </span>
                  </span>
                  <span style={{ color: C.accentTexte, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{ou ? tr('stock.voir') : tr('stock.ranger2')}</span>
                </button>
              ); })}
          {resultats.length > 1 && <Bouton variante="discret" data-stock-tout-montrer={resultats.length} onClick={() => { setCibles(resultats.map(cleDeFiche)); setQ(''); }} style={{ width: '100%' }}>{trj('stock.montrerToutesDans', { resultatsN: resultats.length })}</Bouton>}
          {resultats.length > MAX_RES && <div style={{ padding: '9px 12px', fontSize: 12, color: C.muted }}>{trj('stock.trouveesAfficheesPrecise', { resultatsN: resultats.length, MAX_RES: MAX_RES })}</div>}
        </div>
      )}
      {cibles.length > 0 && !filtre && (() => {
        // Dans l'ordre du chemin : meuble par meuble, de haut en bas, de gauche à droite.
        const rang = (k) => { const f = ficheParCle[k]; const ou = f && ouEst(f); if (!ou) return [9999, 0]; return [meublesVus.findIndex((x) => x.id === ou.meuble.id), ou.i]; };
        const tri = [...cibles].sort((a, b) => { const x = rang(a), y = rang(b); return x[0] - y[0] || x[1] - y[1]; });
        return (
        // (16 nov., lot stock-mieux) Plaque opaque (jetons `--etag-plaque`, jour et nuit) : sur la barre collée bleue,
        // le fond `C.card` (7 % d'encre) laissait « À aller chercher » sombre sur bleu, et « Fermer » (marge −12 px du
        // bouton discret) sortait du panneau qui défile ⇒ coupé. Couleurs et marge : `.vrm-etag-cibles`.
        <div data-stock-cibles={cibles.length} className="vrm-etag-cibles" style={{ marginTop: 6, border: `1px solid ${C.accent}`, borderRadius: 12, padding: '6px 6px 8px 12px', fontSize: 15, maxHeight: '40vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
            <b>{tr('stock.allerChercher')}{cibles.length > 1 ? ` · ${cibles.length}` : ''}</b>
            <span style={{ flex: 1 }} />
            <Bouton variante="discret" onClick={() => setCibles([])}>{tr('creerVinted.fermer')}</Bouton>
          </div>
          {tri.map((k) => { const f = ficheParCle[k]; const ou = f && ouEst(f);
            return (
              <button type="button" key={k} data-aller-chercher={k} onClick={() => { if (f && ou) montrer(f); else if (f) setModal({ type: 'fiche', cle: k }); }}
                style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 8, padding: '6px 4px', minHeight: 44, background: 'transparent', border: 'none', borderTop: `1px solid ${C.line}`, color: C.text, cursor: 'pointer', textAlign: 'left', fontSize: 15 }}>
                <b style={{ minWidth: 48 }}>N°{f ? f.numero : k}</b>
                <span style={{ flex: 1, minWidth: 0, color: ou ? C.text : C.muted, fontWeight: ou ? 600 : 400 }}>{ou ? tr('stock.rangeeColonne', { name: String(ou.meuble.name), rangee: String(ou.rangee), colonne: String(ou.colonne) }) : (f ? tr('stock.encoreRange') : tr('stock.plusStock'))}</span>
              </button>
            ); })}
        </div>); })()}
    </div>
  );

  // (14 nov., refonte — AJOUT 3 de Julien : « la liste arrive après 1,5 écran ») L'ORDRE DU STOCK :
  // la bande de chiffres, la recherche collée, UNE ligne « À faire · N › », puis LA LISTE. Les gestes
  // (vendues à sortir, retours, plus en ligne, pas vérifiées, cases libérées, à ranger) gardent leur bloc,
  // posé sous la liste dans « À faire » ; la feuille de la ligne les nomme et y mène. « Mes meubles »
  // (la vue 2D, ses cases, le glisser) et « Plus » (valeur, emballages, inventaire de l'année) suivent.
  // Rien n'est retiré : on déplace.
  const aFaire = [
    // (16 nov.) Les vendues : leurs cases allumées, désignées sur le plan (le « chemin pour les sortir » d'avant).
    vendSortir.length ? { k: 'vendues', cible: '[data-case-etat="vendue"]', avant: () => { setQ(''); setCibles(vendSortir.map(cleDeFiche)); }, mot: tr('ms.stock.af.vendues', { n: vendSortir.length }) } : null,
    (revenus.length || retoursANumeroter) ? { k: 'retours', cible: '[data-stock-retours]', mot: tr('ms.stock.af.retours', { n: revenus.length + retoursANumeroter }) } : null,
    plusEnLigne.length ? { k: 'plusenligne', cible: '[data-stock-plus-en-ligne]', mot: tr('ms.stock.af.plusEnLigne', { n: plusEnLigne.length }) } : null,
    rangeesPasSu.length && aa ? { k: 'passu', cible: '[data-stock-rangees-passu]', mot: tr('ms.stock.af.pasVerifiees', { n: rangeesPasSu.length }) } : null,
    sortisMeubles.length && !designV2 ? { k: 'sortis', cible: '[data-stock-sortis-meubles]', mot: tr('ms.stock.af.sortis', { n: sortisMeubles.length }) } : null,
    aRanger.length ? { k: 'aranger', cible: '[data-bande-a-ranger]', mot: tr('ms.stock.af.aRanger', { n: aRanger.length }) } : null,
  ].filter(Boolean);
  const sectionAFaire = aFaire.length && (blocRetours || blocPlusEnLigne || blocPasSu || (!designV2 && blocSortis)) ? <section className="vrm-ms-section" data-stock-section="afaire" aria-label={tr('listes.afaire')}>
      <h2 className="vrm-ms-h2">{tr('listes.afaire')}</h2>
      {blocRetours}
      {blocPlusEnLigne}
      {barreSerieStock}
      {blocPasSu}
      {designV2 ? null : blocSortis}
    </section> : <>{barreSerieStock}</>;
  const sectionPlus = (
    <section className="vrm-ms-section" data-stock-section="plus" aria-label={tr('ms.stock.plus')}>
    <h2 className="vrm-ms-h2">{tr('ms.stock.plus')}</h2>
    {/* (14 nov., lot 129, de main) L'inventaire tournant : 10 N° par jour à vérifier — dans « Plus », sous la liste. */}
    {unitesTournant ? <div style={{ marginBottom: 14 }}><InventaireTournant unites={unitesTournant} uid={AUTH.user?.id || ''} lire={() => load(CLE_TOURNANT, {})} ecrire={(v) => save(CLE_TOURNANT, v)} prixDe={achatDuNumeroLu}
      onFiche={(n) => { try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(n) })); } catch (_) {} }}/></div> : null}
    <ValeurStockCarte v={valeurStk} onSaisir={saisirPrixStock} mots={motsStock}/>
    {/* (10 nov., lot L) Le stock d'emballages : écrit sur SON clic ; le reste dérive des « Colis fait ». */}
    <EmballagesCarte reglage={emballagesR} Feuille={SheetShell} exemple={exemplesStock.emballage} ecrire={(r) => { setEmballagesR(r); save(CLE_EMBALLAGES, r); }}
      lireFaits={() => colisFaits({ vinted: load('vinted_ship_done', {}), leboncoin: load('vrm_lbc_colis_done', {}), vestiaire: load('vrm_vc_colis_done', {}) })}/>
    <button type="button" className="vrm-ia-entree" data-ia-ouvrir="" onClick={() => setAnnuel(true)}><span>{tr('stock.inventaireFinAnnee')}</span><span aria-hidden="true">›</span></button>
    </section>);
  // ── (17 nov., lot stock-rangement) LE NOUVEAU DESIGN (essai) : le même état, les mêmes gestes, rendus par
  // src/stockV2/StockV2.jsx (séance « Ranger », « Où est… », « Mes places »). Éteint : rien de ceci n'est rendu.
  const compteMeuble = (m) => {
    const T = total(m); let pleines = 0, aSortir = 0, ici = 0;
    for (let i = 0; i < T; i++) { const o = occupant(m.id, i); if (o) { pleines++; if (estVendu(o)) aSortir++; if (cibles.includes(cleDeFiche(o)) || (filtre && correspond(o))) ici++; } else if (noteeIci(m.id, i)) pleines++; }
    return { total: T, pleines, aSortir, ici };
  };
  // Les paires du nouveau design : les annonces actuelles EN LIGNE (la même liste et le même tri que « blocListe »),
  // chacune avec sa place par identité de N° (son N° ou l'autre N° de la même paire).
  // (22 déc., stock-rapide) Les rangées gardées tant que leurs entrées n'ont pas changé (une touche tapée ne les refait plus :
  // 3 000 articles triés, leur place, leur pointure, leurs sites à chaque touche). Une référence, pas un hook : l'écran d'avant
  // rend plus haut sans arriver ici (l'ordre des hooks ne doit pas changer).
  const depsV2 = [designV2, aa, articlesVus, fichesParCle, ficheParCle, slots, meubles, doublonsStock, actuellesCles, vendus, aPosterCles, fiches, aExpCles, reperesSC, vendReel(), ev];
  let lignesV2;
  if (memoV2.current && memesDeps(memoV2.current.deps, depsV2)) lignesV2 = memoV2.current.val;
  else {
    // (29 déc., revue Stock n° 7) Un article déjà montré par son annonce (vendu ailleurs, l'annonce Vinted pas encore retirée) ne
    // revient pas une deuxième fois par sa fiche « vendue » : une rangée par N°.
    const clesDejaV2 = new Set(articlesTries.map((a) => a.cle).filter(Boolean));
    lignesV2 = !designV2 || !(aa && aa.su) ? [] : articlesTries.map((a) => {
      const f = a.cle ? ficheParCle[a.cle] : null;
      const fOu = f ? ((ouEst(f) ? f : null) || (a.aussi || []).map((n) => ficheParCle[cleNum(n)]).filter(Boolean).find((x) => ouEst(x)) || null) : null;
      return { key: a.ids[0], ids: idsVintedNus(a.ids), cle: a.cle && f ? a.cle : '', numero: a.numero, titre: a.titre, photo: a.photo || (f && f.photo) || null, ou: fOu ? ouEst(fOu) : null,
        taille: vendReel() === 'sneakers' ? extractSize(a.titre) : null, double: !!(a.cle && doublonsStock.has(a.cle)),
        // (29 nov., idees-29) « Par pointure » : la pointure d'un CHAMP (annonce, sinon une fiche de SON N°) — jamais du titre.
        pointure: pointureArticle(a, a.cle ? (fichesParCle[a.cle] || []) : []),
        statut: a.cle ? statutDe(a.cle) : 'enligne', ...reperesSC(a) };
    }).concat(!designV2 || !(aa && aa.su) ? [] : fiches.filter((f) => (f.aPoster || rangeeEtat(f) === 'vendue') && !f.doublure && !clesDejaV2.has(cleDeFiche(f)) && correspondFiltre(f)).map((f) => {
      // (1er déc., lot etagere-a-poster) Les fiches PRÉPARÉES « À poster » (rangées ou pas) et les VENDUES encore sur l'étagère
      // (« Vendu, à expédier ») : la même rangée, leur statut à côté (src/etagereStatut.js). Aucun N° n'est écrit ici.
      const k = cleDeFiche(f);
      return { key: 'st:' + k, cle: k, numero: f.numero, titre: f.title, photo: f.photo || null, ou: ouEst(f), taille: vendReel() === 'sneakers' ? extractSize(f.title) : null,
        double: doublonsStock.has(k), pointure: pointureArticle({ titre: f.title }, fichesParCle[k] || []), statut: statutDe(k), ...reperesSC(f) };
    })).concat([]);
    // (13 déc., chiffres incohérents n° 18) « VENDU, À EXPÉDIER » SUIT LA RÈGLE UNIQUE `aExpedier` : les N° des ventes à expédier
    // publiés par Ventes (`vrm_colis_aposter`, sa liste par N° — la même publication que la cloche, le widget et Aujourd'hui),
    // qu'ils aient une case ou non. Avant, seule une vendue POSÉE sur une étagère comptait : sans meuble, « 0 » pour toujours
    // à côté de « Ventes 30 ». Une ligne par N° (jamais deux) ; un N° publié sans fiche connue ne s'invente pas.
    if (lignesV2.length || (designV2 && aa && aa.su)) {
      // (19 déc., stock-sans-vendus) + les vendus que le Stock PROUVE lui-même (`ev.aExpedier`) : « Vendu, à envoyer » = « À expédier », le même nombre.
      const aEnvoyerV2 = new Set([...aExpCles, ...ev.aExpedier]);
      for (let i = 0; i < lignesV2.length; i++) if (lignesV2[i].cle && aEnvoyerV2.has(lignesV2[i].cle) && lignesV2[i].statut !== 'vendue') lignesV2[i] = { ...lignesV2[i], statut: 'vendue' };
      const vusV2 = new Set(lignesV2.map((x) => x.cle).filter(Boolean));
      for (const k of aEnvoyerV2) {
        if (vusV2.has(k)) continue;
        const f = (fichesParCle[k] || [])[0]; if (!f) continue;
        vusV2.add(k);
        lignesV2.push({ key: 'ae:' + k, cle: k, numero: f.numero, titre: f.title || '', photo: f.photo || null, ou: ouEst(f), taille: vendReel() === 'sneakers' ? extractSize(f.title || '') : null,
          double: doublonsStock.has(k), pointure: pointureArticle({ titre: f.title }, fichesParCle[k] || []), statut: 'vendue', ...reperesSC(f) });
      }
    }
  memoV2.current = { deps: depsV2, val: lignesV2 };
  }
  // (19 déc., stock-sans-vendus) Vendu et expédié, sans case : plus sur l'étagère (la case d'un rangé se libère seule, plus haut).
  // (sur le train stock-rapide) un NOUVEAU tableau : les rangées gardées par `memoV2` ne sont jamais modifiées en place.
  if (memoV2f.current && memoV2f.current.src === lignesV2 && memoV2f.current.ev === ev && memoV2f.current.slots === slots) lignesV2 = memoV2f.current.val;
  else { const src = lignesV2; lignesV2 = src.filter((l) => !(l.cle && (ev.expedies.has(l.cle) || (ev.envoiPasLu.has(l.cle) && ev.partisDit.has(l.cle))) && !slots[l.cle])); memoV2f.current = { src, ev, slots, val: lignesV2 }; }   // (27 déc.) + livré selon SA transaction
  // Ce qui n'est pas compté « en ligne », DIT avec son geste (dans « ⋯ ») — les mêmes nombres que la bande d'avant.
  const nSansTout = aa ? nSansNum + sansNumAutres + vcSansNum.length : 0;
  // (29 déc., revue stock) « sans N° » et « à confirmer » : la raison et le geste PAR SITE (les mêmes sources que la bande d'avant) ;
  // le bouton ouvre l'écran du site qui a quelque chose à faire (eBay : le SKU ; Leboncoin : relier), jamais un écran où il n'y a rien.
  const sansNumV2 = (() => {
    if (!aa || nSansTout <= 0) return { geste: '', vers: null };
    const nE = aa.sansNumero.ebay || 0, nL = aa.sansNumero.leboncoin || 0, nV = vcSansNum.length, moi = numeroEcritActif();
    const g = [nSansNum > 0 ? tr(moi ? 'sr.etat.sansNum.vintedMoi' : 'sr.etat.sansNum.vintedVrm', { n: String(nSansNum) }) : '', nE > 0 ? tr('sr.etat.sansNum.ebay', { n: String(nE) }) : '',
      nL > 0 ? tr('sr.etat.sansNum.lbc', { n: String(nL) }) : '', nV > 0 ? tr('sr.etat.sansNum.vc', { n: String(nV) }) : ''].filter(Boolean).join(' · ');
    return { geste: g, vers: nE > 0 ? '?tab=ebay_annonces' : nL > 0 ? '?tab=leboncoin' : null };
  })();
  const gesteAConfV2 = [
    aConfVoir.some((c) => c.plateforme === 'vinted') ? tr('sr.etat.aConfGeste.vinted', { qui: aConfVoir.filter((c) => c.plateforme === 'vinted').map((c) => c.nom).filter(Boolean).join(', ') }) : '',
    aConfVoir.some((c) => c.plateforme === 'vestiaire') ? tr(aConfVoir.some((c) => c.plateforme === 'vestiaire' && c.vieille) ? 'sr.etat.aConfGeste.vestiaireVieille' : 'sr.etat.aConfGeste.vestiaire') : '',
    aConfVoir.some((c) => c.plateforme === 'leboncoin') ? tr('sr.etat.aConfGeste.leboncoin') : ''].filter(Boolean).join(' · ');
  const etatsV2 = !designV2 || !(aa && aa.su) ? [] : [
    nAConf > 0 ? { k: 'aconfirmer', ambre: true, titre: tr('sr.etat.aConf', { n: nAConf }), geste: gesteAConfV2 } : null,
    aa.manque.length > 0 ? { k: 'pastoutlu', titre: tr('sr.etat.pasLu'), geste: tr('sr.etat.pasLuGeste', { liste: nomsManque.join(', ') }) }   /* (29 déc.) les NOMS seuls : le geste est dit une fois, par la clé */ : null,
    nSansTout > 0 ? { k: 'sansnum', titre: tr('sr.etat.sansNum', { n: nSansTout }), geste: sansNumV2.geste, faire: sansNumV2.vers ? () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: sansNumV2.vers })); } catch (_) {} } : undefined } : null,
    nMasq > 0 ? { k: 'masquees', titre: tr('sr.etat.masquees', { n: nMasq }), geste: tr('sr.etat.masqueesGeste') } : null,
  ].filter(Boolean);
  const sV2 = designV2 ? {
    Segmente, Retour: FermeAuRetour, lignes: lignesV2, etats: etatsV2, barreSC,
    // (19 déc., stock-sans-vendus) « À expédier » (SON N°, SA case), « À vérifier », ce qui a bougé (src/stockV2/AExpedier.jsx).
    aExpedier: [...lignesAExpedier.map((l) => (mouvements.arrivants.includes(l.cle) ? { ...l, arrivant: true } : l)), ...mouvements.partants.filter((p) => !lignesAExpedier.some((l) => l.cle === p.cle))].sort((a, b) => triNum(a.numero, b.numero)), aVerifier: lignesAVerifier,
    // (27 déc.) Les achats dont l'article (relié à SON n° de transaction, jamais au titre) est prouvé vendu : plus « arrivés, à ranger ».
    achatsVendus: new Set([...Object.values(numeros || {}).filter((f) => f && f.buyFromId).map((f) => [f.numero, f.buyFromId]), ...Object.values(load('vrm_fiches_neuves', {}) || {}).filter((f) => f && f.achat && f.achat.tx && !f.retireeAt).map((f) => [f.numero, f.achat.tx])]
      .filter(([n]) => vendus.has(cleNum(n))).map(([, tx]) => String(tx))),
    doublons: [...doublonsStock].map((k) => String((fichesParCle[k] && fichesParCle[k][0] && fichesParCle[k][0].numero) || k)).sort(triNum), meublesPasLus: !meubles.length && !isCloudReady(),
    doublonsVerifies, verifierDoublons: () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vinted_annonces' })); } catch (_) {} },
    arrivants: mouvements.arrivants, depuisVisite, oublierDepuis: () => setDepuisVisite(null),
    versAnnonces: () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=annonces' })); } catch (_) {} },   // (29 déc., revue Stock n° 36) les annonces de TOUS les sites (§2.11), plus l'espace Vinted
    // (11 déc., recherche-historique) LES GESTES EN SÉRIE DU STOCK qui partent chez Vinted (baisser, modifier, publier ailleurs) :
    // la MÊME demande que le bouton « Actions » d'Annonces (`demanderActionAnnonces` → `lancerActionSel`, la porte, les feuilles
    // existantes et leurs confirmations), par l'IDENTIFIANT des annonces de ces articles — rien ne part d'ici.
    versAnnoncesAction: (k, ids) => { const l = [...new Set((ids || []).map(String).filter(Boolean))]; if (!l.length) return false; demanderActionAnnonces(k, l.map((id) => ({ uid: '', id }))); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vinted_annonces' })); } catch (_) {} return true; },
    Icon, Photo: PhotoVinted, Mic: MicDictee, Feuille: SheetShell, dicteeOk: DICTEE_OK, mots: motsStock,
    nombres: { etat: lecture === undefined ? 'encours' : (aa && aa.su ? nAffiche : 'passu'), attente: lecture === undefined,
      enLigne: aa && aa.su && !(aa.auMoins && nAffiche === 0) ? nAffiche : null, auMoins: !!(aa && aa.auMoins), rangees: nRangees },
    aRanger, meubles: meublesVus,
    // (19 déc., stock-a-ranger) « À ranger » en groupes (en ligne · à poster) : la règle `regleARanger`, ses lignes
    // prêtes à dessiner (N°, photo, doublon — le seul rouge), et « pas su » (`n` null) jamais dit 0.
    aRangerInfo: { su: regleAR.su, n: regleAR.n, auMoins: regleAR.auMoins, attente: lecture === undefined || (preuvesEnCours && !!(aa && aa.su)),
      // (19 déc.) Ce qui n'est PAS dans « À ranger », DIT à part (les mêmes nombres que « ⋯ ») : sans N°, à confirmer, masquées.
      apart: aa && aa.su ? { sansNum: nSansTout, aConfirmer: nAConf, masquees: nMasq } : null,
      lignes: aRanger.map((f) => { const k = cleDeFiche(f); return { key: 'ar:' + k, cle: k, numero: f.numero, titre: f.title || '', photo: f.photo || null, groupe: f.groupeARanger,
        double: doublonsStock.has(k), statut: f.groupeARanger === 'aposter' ? 'aposter' : 'enligne', taille: vendReel() === 'sneakers' ? extractSize(f.title || '') : null,
        ids: idsVintedNus([f.id]), ...reperesSC(f) }; }) }, ficheDe: (k) => ficheParCle[k] || null, cleDe: cleDeFiche, ouEst, estVendu,
    peutRanger: (k) => (k ? setARanger.has(k) : aRanger.some((f) => cleDeFiche(f) === k)),
    occupee: (mid, i) => !!occupant(mid, i) || !!noteeIci(mid, i),
    occupantNum: (mid, i) => { const o = occupant(mid, i); return o ? String(o.numero) : (noteeIci(mid, i) || null); },
    placeCase: (i, m) => placeDansMeubles(i, m),
    placeEnMots: (ou) => tr('stock.rangeeColonne', { name: String(ou.meuble.name), rangee: String(ou.rangee), colonne: String(ou.colonne) }),
    // La dernière place utilisée d'abord (le même meuble), sinon la première case libre — les règles de src/ouRanger.js.
    caseProposee: (cle, derniere) => (derniere ? caseLibreDans({ meubles: meublesVus, slots, meubleId: derniere }) : null) || premiereCaseLibre({ meubles: meublesVus, slots }),
    poser, montrer, place, setPlace,
    // (19 nov., lot stock-etiquetage) Ce que le meuble DESSINÉ montre d'une case (lecture seule) : la paire montrée, ou le N°
    // noté là mais pas montré (case PRISE), et son état (à sortir, plus en ligne, en double — le seul rouge).
    caseInfo: (mid, i) => {
      // (1er déc., lot etagere-plusieurs) Une case peut porter PLUSIEURS articles côte à côte : `articles` (chacun SON N°, sa
      // photo, son état), `places` (combien la case tient, src/caseCapacite.js). Les champs d'hier décrivent le premier.
      // (1er janv. 2027) DEUX articles sous ce N°, aux photos différentes : la case n'en montre aucune. Avant, celle du premier lu s'affichait —
      // elle affirmait lequel des deux est dans la case (§5 : mieux vaut un blanc qu'un faux).
      const photoCase = (k, o) => { const ph = doublonsStock.has(k) ? new Set((fichesParCle[k] || []).map((x) => (x && x.photo ? photoKey(x.photo) || x.photo : '')).filter(Boolean)) : null;
        return ph && ph.size > 1 ? { photo: null, photoDouteuse: true } : { photo: o.photo || null }; };
      const decrire = (k0) => { const o = ficheParCle[k0]; if (!o) return { num: String(k0), cle: String(k0), etat: '', double: false, notee: true, photo: null };
        const k = cleDeFiche(o); const e = rangeeEtat(o); return { num: String(o.numero), cle: k, etat: estVendu(o) ? 'vendue' : e === 'plusenligne' ? 'plusenligne' : e === 'aposter' || (o.aPoster && !o.actuelle) ? 'aposter' : '', double: doublonsStock.has(k), ...photoCase(k, o), titre: o.title || '',
          statut: statutDe(k) }; };
      const kc = String(mid) + ':' + Number(i);
      if (cacheCases.has(kc)) return cacheCases.get(kc);
      const tous = tousCase.get(kc) || [];
      if (!tous.length) { cacheCases.set(kc, null); return null; }
      const articles = [...tous.filter((k) => ficheParCle[k]), ...tous.filter((k) => !ficheParCle[k])].map(decrire);
      const mm = meubles.find((x) => String(x.id) === String(mid));
      const rC = { ...articles[0], articles, places: mm ? placesCase(mm, i) : 1 };
      cacheCases.set(kc, rC); return rC;
    },
    // Le toucher d'UN article d'une case qui en porte plusieurs : ses gestes (fiche, sortie d'une vendue), ceux d'une case.
    // (4 déc., stock-simple) « ALLER CHERCHER » : les VENDUES (preuve de vente, toutes plateformes) qui ont encore une case, une
    // fois chacune, dans l'ordre des N°. « C'est sorti » = la sortie d'hier (`sortirAnnulable` : la déclaration, la case libérée,
    // la pile tassée, annulable 5 s). Une vente annulée sort de `vendus` : la surbrillance disparaît, la paire reste à sa place.
    aSortir: Object.keys(slots || {}).filter((k) => vendus.has(k) && ficheParCle[k]).sort(triNum),
    // (4 déc., sortis-remettre) « Sortis car partis » : le journal des 14 derniers jours, dans TOUTES les vues du Stock 2D.
    // `peut` : « Remettre » seulement hors des vendus (une vente annulée en sort) ; `remettre` rend vrai si le geste est fait.
    // Ceux qu'on PEUT remettre d'abord (le geste), puis les vendus (l'information) ; chaque groupe du plus récent au plus ancien.
    // (14 déc.) `annulable` : une sortie SEULE d'un vendu (« Annuler » si VRM s'est trompé) ; `jourDepot` : le jour de la preuve.
    sortis: sortisMeubles.map((x) => ({ ...x, peut: peutRemettre(x, { vendus, cle: cleNum }), annulable: x.auto === true, jour: jourCourt(x.at), jourDepot: jourCourt(x.depotAt || x.at) })).sort((a, b) => (b.peut ? 1 : 0) - (a.peut ? 1 : 0) || b.at - a.at),
    sortisDuJour: sortiesSeulesDuJour(journal),
    remettreSorti: remettre,
    annulerSortie,
    sortirVendue: (k) => { const o = ficheParCle[k]; if (o && estVendu(o)) { sortirAnnulable(o); return true; } return false; },
    toucherArticle: (mid, i, k) => {
      const o = ficheParCle[k];
      if (place || !o) { cliquerCase(mid, i); return; }
      setChoisie(null);
      if (estVendu(o)) { sortirAnnulable(o); return; }
      ouvrirLigne(ligneFicheCase(cleDeFiche(o), o)); React.startTransition(() => setModal({ type: 'fiche', cle: cleDeFiche(o) }));
    },
    // Le toucher de la place LIBRE d'une case qui tient plusieurs articles : y ranger (un article en main, sinon la liste).
    toucherPlaceLibre: (mid, i) => { setChoisie(null); if (place) { const p = place; setPlace(null); poser(p, mid, i); return; } setModal({ type: 'placer', m: mid, i }); },
    toucherCase: (mid, i) => cliquerCase(mid, i),   // les gestes d'une case, ceux d'avant (fiche, sortie d'une vendue, placer)
    estDouble: (k) => !!(k && doublonsStock.has(k)),
    etiquetage: (() => { const mE = methodeDe({ numeroEcrit: load('vrm_numero_ecrit', null), prefixe: load('vrm_num_prefixe', ''), etiquetage: load(CLE_ETIQUETAGE, null) });
      return mE.qui ? { ...mE, resume: tr(mE.qui === 'moi' ? 'etq.resume.moi' : mE.serie === 'lettre' ? 'etq.resume.lettre' : 'etq.resume.chiffres', { l: mE.lettre }) + (mE.support ? ' · ' + tr('etq.support.' + mE.support) : '') } : null; })(),
    // Les étiquettes imprimées : les N° TELS QU'ILS SONT (aucun N° calculé, donné ni réservé), au format choisi.
    imprimerEtiquettes: (liste) => { const mE = methodeDe({ etiquetage: load(CLE_ETIQUETAGE, null) }); return imprimerEtiquettes(liste, { format: mE.format, titre: mE.titre }).then((ok) => { toast(ok ? tr('sm.imprime', { n: liste.length }) : tr('sm.imprimeRate')); return ok; }); },
    ouvrirEtiquetage: () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&reglage=etiquetage' })); } catch (_) {} },
    q, qRendu: filtre, setQ: (v) => { setQ(v); setCibles([]); }, resultats, qEstNum, exactNum, cibles, setCibles, cherche: !!(filtre || cibles.length), chercheRef,
    compteMeuble, rendreMeuble: cadreMeuble, creerMeuble: () => { if (!meubles.length && !isCloudReady()) { toast(tr('stock.meublesPasLus'), 'info'); return; } setModal({ type: 'meuble' }); },   // (v20-stock) meubles pas lus ⇒ rien ne se crée : un meuble neuf passerait devant les siens
    modifierMeuble: (m) => { const coulM = COULEURS.includes(m.couleur) ? m.couleur : undefined; setModal({ type: 'meuble', id: m.id, name: m.name, cols: m.cols, rows: m.rows, planches: planchesDe(m), gravite: !!m.gravite, typeM: typeDe(m), couleur: coulM || null, couleurs: couleursDans(m.couleurs, m.cols, m.rows), piles: [...colonnesEnPile({ ...m, gravite: false, type: undefined })] }); },
    deplacerMeuble: (id, sens) => deplacer(id, sens),
    // (20 nov., « ce qui manque ») « Personnaliser » (page native) : nom, style (Cartons · Rayonnage · Plan), couleur, colonnes ×
    // rangées — par `enregistrerMeuble`, le meuble d'ORIGINE augmenté (forme, couleurs de cases, piles, planches gardées).
    personnaliserMeuble: async (id, { name, cols, rows, couleur, affichage }) => {
      const m = meubles.find((x) => x.id === id); if (!m) return false;
      const c = Math.max(1, Math.min(COLS_MAX, Math.floor(Number(cols)) || 1)), r = Math.max(1, Math.min(RANGEES_MAX, Math.floor(Number(rows)) || 1));
      return enregistrerMeuble(id, String(name || '').trim() || m.name || tr('etag.type.' + typeDe(m)), c, r, { planches: planchesDe(m), gravite: !!m.gravite, type: typeDe(m),
        couleur: COULEURS.includes(couleur) ? couleur : (COULEURS.includes(m.couleur) ? m.couleur : null), couleurs: couleursDans(m.couleurs, c, r),
        piles: [...colonnesEnPile({ ...m, gravite: false, type: undefined })], reglages: avecReglages(m, { ...reglagesDe(m), affichage }).reglages });
    },
    // (4 déc., stock-simple) RÉGLER UN MEUBLE — forme, pièce, rangées, cases, articles par place, case divisée / grande /
    // hors service — ou le SUPPRIMER (`apres` null). Les articles qu'il déloge sont NOMMÉS d'abord : rien n'est écrit sans
    // SON « Oui » ; appliqué, ils perdent seulement leur case (« À ranger », sous LEUR N° — src/stockPlaces.js). Le geste
    // est annulable 5 s (la pilule) : le meuble d'avant et les cases d'avant reviennent.
    slotsCourants: () => slotsRef.current || {},
    reglerMeuble: async (id, apres, { message = '' } = {}) => {
      const ms = Array.isArray(meubles) ? meubles : null; const ss = slotsRef.current;
      const avant = ms ? ms.find((x) => String(x.id) === String(id)) : null;
      if (!avant || !ss || typeof ss !== 'object') { toast(tr('stp.pasLu')); return false; }
      const neuf = apres ? meubleRegle(avant, apres) : null;
      const r = appliquerReglage({ avant, apres: neuf, slots: ss });
      if (r.deloges.length) {
        const nums = r.deloges.map((d) => { const f = ficheParCle[d.cle]; return f ? String(f.numero) : String(d.cle); });
        if (!(await askConfirm({ title: tr('etag.retrecir', { n: nums.length }), desc: tr('etag.retrecirDesc', { liste: listeNumeros(nums.sort(triNum)) }), ok: neuf ? tr('etag.retrecirOk') : tr('stp.supprimerOk'), danger: !neuf }))) return false;
      } else if (!neuf && !(await askConfirm({ title: tr('stp.supprimerTitre', { nom: String(avant.name || '') }), desc: tr('stp.supprimerVide'), ok: tr('stp.supprimerOk'), danger: true }))) return false;
      const msAvant = ms;
      const msApres = neuf ? ms.map((x) => (x === avant ? neuf : x)) : ms.filter((x) => x !== avant);
      const ops = Object.keys({ ...ss, ...r.slots }).filter((k) => JSON.stringify(ss[k]) !== JSON.stringify(r.slots[k])).map((k) => ({ k: 'vrm_slots', type: 'cle', id: k, apres: r.slots[k], avant: ss[k] }));
      ecrireMeubles(msApres);
      gesteVrm(message || (neuf ? tr('stp.regle', { nom: String(neuf.name || '') }) : tr('stp.supprime', { nom: String(avant.name || '') })), ops, { vrm_slots: setSlots }, (sens) => {
        if (sens === 'avant') ecrireMeubles(msAvant); else ecrireMeubles(msApres);
      }, 'stock.regler');
      return true;
    },
    // Un meuble NEUF d'une forme (étagère, portant, casier, pile, carton, commode), dans une pièce : ses dimensions proposées,
    // puis il les règle. Rend son id.
    ajouterMeubleForme: ({ type = 'etagere', piece = '', name = '' } = {}) => {
      const ms = Array.isArray(meubles) ? meubles : [];
      const id = 'm' + Date.now().toString(36);
      const ordre = ms.reduce((mx, x) => Math.max(mx, Number.isFinite(Number(x && x.ordre)) && x.ordre !== null ? Number(x.ordre) : -1), ms.length - 1) + 1;
      const memes = ms.filter((x) => typeDe(x) === type).length;
      const nom = String(name || '').trim() || (tr('etag.type.' + type) + ' ' + String.fromCharCode(65 + (memes % 26)));
      ecrireMeubles([...ms, { ...meubleNeuf({ id, type, name: nom, piece }), ordre }]);
      return id;
    },
    // (4 déc.) L'installation guidée : SES meubles créés d'un coup, à la suite (aucune case, aucun N°).
    ajouterMeubles: (liste) => {
      const ms = Array.isArray(meubles) ? meubles : []; if (!Array.isArray(liste) || !liste.length) return;
      let ordre = ms.reduce((mx, x) => Math.max(mx, Number.isFinite(Number(x && x.ordre)) && x.ordre !== null ? Number(x.ordre) : -1), ms.length - 1);
      const base = Date.now().toString(36);
      ecrireMeubles([...ms, ...liste.map((m, k) => ({ ...m, id: 'm' + base + k, ordre: ++ordre }))]);
      toast(tr('stp.inst.crees', { n: liste.length }));
    },
    dupliquerMeuble: (id) => {
      const ms = Array.isArray(meubles) ? meubles : []; const m = ms.find((x) => String(x.id) === String(id)); if (!m) return null;
      const nid = 'm' + Date.now().toString(36);
      const ordre = ms.reduce((mx, x) => Math.max(mx, Number.isFinite(Number(x && x.ordre)) && x.ordre !== null ? Number(x.ordre) : -1), ms.length - 1) + 1;
      ecrireMeubles([...ms, { ...copieMeuble(m, nid, tr('stp.copieDe', { nom: String(m.name || '') })), ordre }]);
      toast(tr('stp.duplique', { nom: String(m.name || '') }));
      return nid;
    },
    // « La pièce » : l'ordre des meubles (la même écriture `ordre` que Monter / Descendre).
    placerMeubleA: (id, vers) => { const u = placerMeuble(meubles, id, vers); if (u) ecrireMeubles(u); },
    limitesMeuble: { cols: COLS_MAX, rows: RANGEES_MAX },
    // (28 nov., lot agent-rangement) L'ASSISTANT DE RANGEMENT (src/rangement/AssistantRangement.jsx) : il lit les meubles et les
    // cases, propose un plan ; rien n'est écrit avant SON « Appliquer ce plan ». Alors le plan est RECALCULÉ sur l'état le plus
    // frais (`appliquerPlan`, src/rangement/plan.js) : si les déplacements ne sont plus ceux qu'il a vus (une pose, une sortie
    // entre-temps), RIEN n'est écrit et c'est dit. Puis les écritures d'hier : `vrm_meubles` (meubles augmentés de `piece` /
    // `porte`), `vrm_slots` (seulement m et i — aucun N° créé, changé ni réattribué, §5), et la méthode de numérotation par
    // `ecrituresMethode` (la lettre d'archive refusée) — toutes par `save` ⇒ lire-fusionner-réécrire de `cloudPush`.
    assistant: {
      meubles, slots, enTete: enTeteSession, archive: archiveNumeros() || '',
      articles: aa && aa.su ? new Set([...Object.keys(slots || {}), ...aRanger.map(cleDeFiche)].filter(Boolean)).size : null,
      methode: methodeDe({ numeroEcrit: load('vrm_numero_ecrit', null), prefixe: load('vrm_num_prefixe', ''), etiquetage: load(CLE_ETIQUETAGE, null) }),
      appliquer: async (vu, plan) => {
        const ms = Array.isArray(meubles) ? meubles : null, ss = slotsRef.current;
        if (!ms || !ss || typeof ss !== 'object') { toast(tr('rgt.pasLu')); return false; }
        const r = appliquerPlanRangement({ meubles: ms, slots: ss, plan, idNeuf: (k) => (vu && vu.nouveaux && vu.nouveaux[k]) || ('m' + Date.now().toString(36) + k) });
        const sig = (x) => JSON.stringify(x ? [x.deplacements, x.aRanger, x.meubles.map((m) => String(m.id))] : null);
        if (!r || sig(r) !== sig(vu)) { toast(tr('rgt.change')); return false; }
        ecrireMeubles(r.meubles);
        ecrireSlots(r.slots, r.meubles, r.meubles.map((m) => String(m.id)));
        if (plan.etiquetage) {
          const e = plan.etiquetage;
          const { ecritures, refus } = ecrituresMethode({ numeroEcrit: load('vrm_numero_ecrit', null), prefixe: load('vrm_num_prefixe', ''), etiquetage: load(CLE_ETIQUETAGE, null) },
            e.qui === 'moi' ? { qui: 'moi' } : { qui: 'vrm', serie: e.serie || 'chiffres', lettre: e.lettre || '' }, { archive: archiveNumeros() || '' });
          for (const w of ecritures) save(w.cle, w.valeur);
          if (refus) toast(tr('rgt.etiqRefus'));
        }
        toast(tr('rgt.applique'));
        return true;
      },
    },
    ouvrirPhoto: ouvrirRecherchePhoto, ouvrirInventaire: () => setInventaire(true),
    blocs: { inventaire: elInventaire, annuel: elAnnuel, horsLigne: blocHorsLigne, explication: <StockExplication sneakers={vendReel() === 'sneakers'} />,
      aFaire: sectionAFaire, liste: blocListe, importees: blocImportees, aPart: blocAPart, plus: sectionPlus, modale: Modale(),
      ecartes: nEcartes > 0 ? <div data-stock-ecartes={nEcartes} className="sr-note">{tr('stock.ecartesNote', { n: nEcartes })}</div> : null },
  } : null;
  if (designV2) return <StockV2 s={sV2}/>;
  const allerA = (sel) => { setAFaireOuvert(false); setTimeout(() => { try { const el = document.querySelector(sel); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.setAttribute('data-ms-vise', '1'); setTimeout(() => el.removeAttribute('data-ms-vise'), 1600); } } catch (_) {} }, 60); };
  return (<>
    {/* (6 nov.) Pour le conseil « Ton premier inventaire » : les N° des annonces actuelles (lus seulement). */}
    <ChiffreInventaire numeros={aa ? aa.articles.filter((a) => a.cle).length : (lecture === undefined ? undefined : null)}/>
    {elInventaire}
    {elAnnuel}
    {blocHorsLigne}
    {blocResume}
    {blocCherche}
    {place && (
      <div data-stock-place-barre="" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '11px 14px', borderRadius: 12, background: C.accent, color: C.onAccent, fontSize: 15, fontWeight: 700, position: 'sticky', top: 8, zIndex: 20, boxShadow: '0 3px 12px rgba(0,0,0,0.18)' }}>
        <span>{tr('stock.ranger4')} <b>N°{(ficheParCle[place] || {}).numero || place}</b> {tr('stock.toucheCase')}</span>
        <button type="button" onClick={() => setPlace(null)} style={{ background: 'rgba(0,0,0,0.18)', border: 'none', color: C.onAccent, borderRadius: 999, padding: '5px 11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>{tr('achats.annuler')}</button>
      </div>
    )}

    {/* (11 déc.) Plus de « N° à écrire » dans cette ligne (décision de Julien) : seules les rubriques du Stock. */}
    <LigneAFaire n={aFaire.length} ouvert={aFaireOuvert} onOuvert={setAFaireOuvert} data-stock-afaire={aFaire.length}>
      {aFaire.length ? <ul className="vrm-ui-choix vrm-ms-afaire-liste">
        {aFaire.map((x) => <li key={x.k}><button type="button" data-stock-afaire-aller={x.k} data-vendues-chercher={x.k === 'vendues' ? vendSortir.length : undefined} onClick={() => { if (x.avant) x.avant(); allerA(x.cible); }}><span>{x.mot}</span><span className="vrm-ms-chevron" aria-hidden="true">›</span></button></li>)}
      </ul> : null}
    </LigneAFaire>
    {blocListe}
    {blocImportees}
    {blocAPart}
    {nEcartes > 0 && <div data-stock-ecartes={nEcartes} style={{ fontSize: 12, color: C.muted }}>{tr('stock.ecartesNote', { n: nEcartes })}</div>}

    {/* (16 nov., lot retirer-case-compact) La section ne se pose que si elle a un bloc : sans « Vendues à sortir », « À
        faire » pouvait ne compter que des cibles ailleurs (« À ranger », les cases allumées) — un titre sur du vide. */}
    {sectionAFaire}

    <section className="vrm-ms-section" data-stock-section="meubles" aria-label={tr('ms.stock.meubles')}>
    <h2 className="vrm-ms-h2">{tr('ms.stock.meubles')}</h2>
    {/* (20 nov., NATIF §1 bis) Plus d'explication permanente sans meuble : « Comment ça marche ? » l'ouvre (le pied). */}
    {/* à ranger */}
    {aRanger.length > 0 && (
      <Card style={{ padding: '12px 13px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{tr('stock.ranger3')}</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: C.onAccent, background: C.accent, borderRadius: 999, padding: '1px 8px' }}>{aRanger.length}</span>
          <span style={{ fontSize: 12, color: C.muted, marginLeft: 'auto' }}>{souris ? tr('stock.glisseArticleDans') : tr('stock.toucheArticlePuis')}</span>
        </div>
        <div data-bande-a-ranger="" style={{ display: 'flex', gap: 9, overflowX: 'auto', paddingBottom: 3 }}>
          {/* (11 nov., pire cas) 60 vignettes au plus dans la bande : 2 000 « à ranger » y dessinaient
              1 700 photos d'un coup (1,1 s de gel au défilement). Les autres sont dans la liste, plus bas. */}
          {aRanger.slice(0, BANDE_MAX).map((f) => { const sold = estVendu(f); const sel = place === cleDeFiche(f);
            return (
              <button type="button" key={f.id} data-a-ranger={cleDeFiche(f)} data-paire-a-ranger={String(f.numero)} data-paire-plateformes={(f.plateformes || []).join(',')} data-paire-aussi={(f.aussi || []).join(',')} {...dragProps(cleDeFiche(f))} onClick={() => setPlace(sel ? null : cleDeFiche(f))} aria-pressed={sel} aria-label={nomARanger(f, sold)} style={{ position: 'relative', flex: 'none', width: 70, height: 88, borderRadius: 12, overflow: 'hidden', cursor: 'pointer', padding: 0, background: C.card2, border: sel ? `2px solid ${C.accent}` : (sold ? `2px solid ${C.accent}` : `1px solid ${C.border}`), opacity: filtre && !correspond(f) ? 0.3 : 1 }}>
                {Vignette({ f: f, sold: sold })}
                {/* (5 nov.) Une paire vue seulement sur eBay ou Leboncoin le dit ; une
                    même paire sous deux N° (même photo) dit l'autre N° (`unParArticle`). */}
                {/* (26 nov.) Un espace entre deux étiquettes : le texte VU se lit « N°22 Vestiaire », comme le nom dit (axe
                    label-content-name-mismatch : le nom d'un bouton contient ce qu'on y lit). */}
                {(f.plateformes || []).length && !f.plateformes.includes('vinted') ? <>{' '}<span className="vrm-s2d-plat">{f.plateformes.map((x) => NOM_PLAT_STOCK[x] || x).join(' · ')}</span></> : null}
                {(f.aussi || []).length ? <>{' '}<span className="vrm-s2d-aussi">+N°{f.aussi.join(', ')}</span></> : null}
                {f.retour ? <>{' '}<span className="vrm-s2d-plat" data-a-ranger-retour="">{tr('stock.retourBadge')}</span></> : null}
              </button>
            );
          })}
          {aRanger.length > BANDE_MAX ? <span className="vrm-s2d-bande-reste" data-bande-reste={aRanger.length - BANDE_MAX}>+{aRanger.length - BANDE_MAX}<small>{tr('stock.dansListe')}</small></span> : null}
        </div>
      </Card>
    )}

    {/* (16 nov., lot stock-mieux — Julien : « tu peux faire mieux ») LA BARRE DU PLAN, une carte lisible (le fond bleu
        ne porte plus de texte) : le compte « N rangées · N à sortir · N cases libres », les meubles en onglets (toucher =
        y aller ; celui sous les yeux est marqué), la taille des cases, la légende, « Comment ça marche ? ». */}
    {meubles.length > 0 && (() => {
      let pleines = 0, tot = 0;
      const parM = meublesVus.map((m) => { const T = total(m); let f = 0; for (let i = 0; i < T; i++) if (occupant(m.id, i) || noteeIci(m.id, i)) f++; pleines += f; tot += T; return { m, f, T }; });
      const nSortir = vendSortir.filter((f) => ouEst(f)).length;
      return (
        <div className="sb-plan vrm-etag-barre" data-stock-barre-plan="" data-plan-rangees={pleines} data-plan-sortir={nSortir} data-plan-libres={tot - pleines}>
          <p className="vrm-etag-somme" data-stock-somme="">
            <span><b>{nombre(pleines)}</b> {tr(pleines > 1 ? 'etag.somme.rangees' : 'etag.somme.rangee')}</span>
            {nSortir > 0 ? <span className="vrm-etag-somme-sortir"><b>{nombre(nSortir)}</b> {tr('etag.somme.sortir')}</span> : null}
            <span><b>{nombre(tot - pleines)}</b> {tr(tot - pleines > 1 ? 'etag.somme.libres' : 'etag.somme.libre')}</span>
          </p>
          {parM.length > 1 && <nav className="vrm-etag-onglets" aria-label={tr('ms.stock.meubles')} data-meubles-onglets="">
            {parM.map(({ m, f, T }) => <button key={m.id} type="button" className="vrm-etag-onglet" data-meuble-onglet={m.id} aria-current={meubleVu === String(m.id) ? 'true' : undefined}
              onClick={() => { setMeubleVu(String(m.id)); try { const el = document.querySelector(`section[data-meuble="${CSS.escape(String(m.id))}"]`); if (el) el.scrollIntoView({ behavior: reduitMouvement() ? 'auto' : 'smooth', block: 'start' }); } catch (_) {} }}>
              <span className="vrm-etag-onglet-nom">{m.name}</span><span className="vrm-etag-onglet-n">{f}/{T}</span></button>)}
          </nav>}
          <div className="vrm-etag-barre-bas">
            <div data-meubles-zoom={zoom}><Segmente label={tr('stock.tailleCases')} value={zoom} onChange={setZoom} options={[{ v: 'loin', l: tr('etag.zoom.loin'), data: { 'data-zoom-choix': 'loin' } }, { v: 'normal', l: tr('etag.zoom.normal'), data: { 'data-zoom-choix': 'normal' } }, { v: 'pres', l: tr('etag.zoom.pres'), data: { 'data-zoom-choix': 'pres' } }]} /></div>
            {/* (6 nov., onglets B) CE QUE VEULENT DIRE LES CASES, en une ligne : les MÊMES classes que les cases. */}
            <div className="vrm-s2d-legende-l" data-stock-legende="">
              <span data-legende="libre"><i className="vrm-s2d-pastille is-libre" aria-hidden="true" />{tr('stock.libre')}</span>
              <span data-legende="rangee"><i className="vrm-s2d-pastille is-rangee" aria-hidden="true" />{tr('stock.rangee3')}</span>
              <span data-legende="vendue"><i className="vrm-s2d-pastille is-vendue" aria-hidden="true" />{tr('stock.vendueSortir')}</span>
              <span data-legende="plusenligne"><i className="vrm-s2d-pastille is-plusenligne" aria-hidden="true" />{tr('stock.plusLigne3')}</span>
            </div>
            {!explication && <Bouton variante="discret" className="vrm-etag-aide" data-stock-explication-ouvrir="" onClick={() => setExplication(true)}>{tr('stock.commentCaMarche')}</Bouton>}
          </div>
        </div>);
    })()}

    {/* De loin, les meubles se rangent côte à côte : toute la pièce d'un coup d'œil. (15 nov., étagères) LA PIÈCE : un
        plan où les meubles sont POSÉS au sol (alignés par le bas), côte à côte dès que la largeur le permet ; un meuble
        étroit (une pile) prend la largeur de ses cartons, pas celle de l'écran. « De près » : un meuble par ligne. */}
    <div data-meubles-liste="" className="vrm-etag-piece" data-zoom={zoom}>
      {meublesVus.map((m, k) => <div key={m.id} className="vrm-etag-place" style={{ flex: zoom === 'pres' ? '1 1 100%' : '0 1 auto' }}>{cadreMeuble(m, k)}</div>)}
    </div>
    {/* (30 oct.) Pièce vide : créer un meuble est LE geste de l'écran (primaire) ; ensuite il redevient une touche. */}
    <div className="vrm-etag-pied" data-meubles-pied="">
      <button className={meubles.length ? 'sb-touche' : 'vrm-b vrm-b-primaire'} type="button" data-creer-meuble="" onClick={() => setModal({ type: 'meuble' })}>{tr('stock.ajouterMeuble')}</button>
      {/* (23 nov., intégration de stock-mieux) Avec des meubles, « Comment ça marche ? » est sous la légende ; pièce vide : ici. */}
      {!meubles.length && !explication && <Bouton variante="discret" data-stock-explication-ouvrir="" onClick={() => setExplication(true)}>{tr('stock.commentCaMarche')}</Bouton>}
    </div>
    {explication && <StockExplication sneakers={vendReel() === 'sneakers'} onFermer={() => setExplication(false)} />}

    </section>

    {sectionPlus}
    {Modale()}
  </>);
}
// ⟦← App.jsx #8⟧

// Éditeur de meuble (15 nov., étagères) : sa FORME (étagère, armoire, casier, pile, bac — un point de départ),
// son nom, le nombre de colonnes × rangées qu'il veut (1 à 30 × 1 à 50, tapé ou au + / −), sa COULEUR, la couleur
// de chaque case (un pinceau ; une rangée ou une colonne d'un toucher), les colonnes EN PILE (les cartons du dessus
// descendent quand celui du dessous sort), et les planches. Rien n'est écrit avant « Enregistrer ».
function EditeurMeuble({ modal, onSave, onDelete }) {
  const neuf = !modal.id;
  const [type, setType] = React.useState(() => (TYPES[modal.typeM] ? modal.typeM : 'etagere'));
  const [name, setName] = React.useState(modal.name || '');
  const [cols, setColsEtat] = React.useState(modal.cols || TYPES.etagere.cols);
  const [rows, setRowsEtat] = React.useState(modal.rows || TYPES.etagere.rows);
  const [planches, setPlanches] = React.useState(() => (Array.isArray(modal.planches) ? modal.planches : []));
  const [gravite, setGravite] = React.useState(!!modal.gravite);
  const [piles, setPiles] = React.useState(() => (Array.isArray(modal.piles) ? modal.piles.map(Number) : []));
  const [couleur, setCouleur] = React.useState(() => (COULEURS.includes(modal.couleur) ? modal.couleur : null));
  const [couleurs, setCouleurs] = React.useState(() => (modal.couleurs && typeof modal.couleurs === 'object' ? modal.couleurs : {}));
  const [pinceau, setPinceau] = React.useState(COULEURS[0]);   // la couleur posée par un toucher (null = la gomme)
  const borne = (v, max) => Math.max(1, Math.min(max, Math.floor(Number(v)) || 1));
  const setCols = (v) => setColsEtat(borne(v, COLS_MAX));
  const setRows = (v) => setRowsEtat(borne(v, RANGEES_MAX));
  const pl = planchesRangees(planchesCases(planches, cols, rows), cols, rows);
  // Une forme choisie sur un meuble NEUF propose ses dimensions ; une pile est empilée d'office.
  const choisirType = (t) => {
    setType(t);
    if (neuf) { setColsEtat(TYPES[t].cols); setRowsEtat(TYPES[t].rows); }
    if (TYPES[t].pile) setGravite(true);
  };
  const toutEnPile = gravite || type === 'pile';
  const basculerPile = (c) => setPiles((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c].sort((a, b) => a - b)));
  const peindreCles = (cles) => setCouleurs((u) => {
    // Une rangée ou une colonne déjà toute de cette couleur se dépeint (un toucher pose, le suivant retire).
    const deja = cles.every((k) => u[k] === pinceau);
    return peindre(u, cles, deja ? null : pinceau);
  });
  const nPeintes = Object.keys(couleursDans(couleurs, cols, rows)).length;
  const stepper = (v, set, max, label, cle) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 7 }}>{label}</div>
      <div className="vrm-etag-stepper">
        <button className="sb-touche" type="button" onClick={() => set(v - 1)} disabled={v <= 1} aria-label={tr('etag.moins', { quoi: label })}>−</button>
        <input type="number" inputMode="numeric" min={1} max={max} value={v} data-editeur-dim={cle} aria-label={label} onFocus={(e) => { try { e.target.select(); } catch (_) {} }} onChange={(e) => { if (e.target.value !== '') set(e.target.value); }} />
        <button className="sb-touche" type="button" onClick={() => set(v + 1)} disabled={v >= max} aria-label={tr('etag.plus', { quoi: label })}>+</button>
      </div>
    </div>
  );
  return (<div className="vrm-etag-editeur" data-editeur-meuble="">
    <div className="vrm-etag-ligne"><h3 style={{ margin: 0, fontSize: 20, color: C.text }}>{modal.id ? tr('stock.modifierMeuble') : tr('stock.nouveauMeuble')}</h3>
    {/* (29 déc., revue Stock n° 16) Une phrase courte par bloc : l'aide longue passe sous « Pourquoi ? ». */}
    <div data-editeur-aide=""><Pourquoi>{tr('etag.editeurAide')}</Pourquoi></div></div>

    <div className="vrm-etag-titre">{tr('etag.forme')}</div>
    <div className="vrm-etag-choix" role="group" aria-label={tr('etag.forme')}>
      {TYPES_ORDRE.map((t) => <button key={t} className="sb-touche" type="button" data-type-choix={t} aria-pressed={type === t} onClick={() => choisirType(t)}>{tr('etag.type.' + t)}</button>)}
    </div>

    <div style={{ margin: '14px 0' }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 7 }}>{tr('stock.nom')}</div>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('etag.nomExemple.' + type)} maxLength={30} data-editeur-nom="" style={{ width: '100%', boxSizing: 'border-box', background: C.card2, border: `1px solid ${C.line}`, color: C.text, borderRadius: 12, padding: '13px 14px', fontSize: 17, outline: 'none' }} />
    </div>
    <div style={{ display: 'flex', gap: 16, marginBottom: 4 }}>
      {stepper(cols, setCols, COLS_MAX, tr('stock.colonnes'), 'cols')}
      {stepper(rows, setRows, RANGEES_MAX, tr('etag.rangees'), 'rows')}
    </div>
    <div className="vrm-aide" data-editeur-total={cols * rows} style={{ fontSize: 13, color: C.muted, margin: '2px 0 12px' }}>{tr('etag.total', { n: cols * rows })}</div>

    <div className="vrm-etag-titre">{tr('etag.couleurMeuble')}</div>
    <div className="vrm-etag-palette" role="radiogroup" aria-label={tr('etag.couleurMeuble')}>
      <button className="sb-rond vrm-etag-pastille-btn" type="button" role="radio" aria-checked={!couleur} data-couleur-choix="" onClick={() => setCouleur(null)} aria-label={tr('etag.couleur.aucune')}><i className="vrm-etag-pastille" aria-hidden="true" /></button>
      {COULEURS.map((c) => <button key={c} className="sb-rond vrm-etag-pastille-btn" type="button" role="radio" aria-checked={couleur === c} data-couleur-choix={c} onClick={() => setCouleur(c)} aria-label={tr('etag.couleur.' + c)} title={tr('etag.couleur.' + c)}><i className="vrm-etag-pastille" data-couleur={c} aria-hidden="true" /></button>)}
    </div>

    <div className="vrm-etag-ligne" style={{ margin: '14px 0 4px' }}><label data-gravite-choix="" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0, cursor: 'pointer', minHeight: 44 }}>
      <input type="checkbox" checked={toutEnPile} disabled={type === 'pile'} onChange={(e) => setGravite(e.target.checked)} style={{ width: 22, height: 22, marginTop: 1, accentColor: C.accent, flexShrink: 0 }} />
      <span style={{ fontSize: 15, color: C.text, lineHeight: 1.4 }}><b>{tr('stock.articlesEmpiles')}</b></span>
    </label>
    <div data-editeur-pile-aide=""><Pourquoi>{tr('etag.pileAide')}</Pourquoi></div></div>
    {!toutEnPile && cols > 1 && <>
      <div className="vrm-etag-titre" style={{ marginTop: 8 }}>{tr('etag.colonnesEnPile')}</div>
      <div className="vrm-etag-choix vrm-etag-defile" role="group" aria-label={tr('etag.colonnesEnPile')}>
        {Array.from({ length: cols }, (_, c) => c + 1).map((c) => <button key={c} className="sb-touche" type="button" data-pile-choix={c} aria-pressed={piles.includes(c)} onClick={() => basculerPile(c)} aria-label={tr('etag.colonneN', { n: c })}>{c}</button>)}
      </div>
    </>}

    <details className="vrm-repli vrm-etag-peindre" data-editeur-peindre="">
      <summary><span>{tr('etag.couleursCases')}{nPeintes ? ' · ' + nPeintes : ''}</span></summary>
      <div style={{ fontSize: 13, color: C.muted, margin: '6px 0 8px', lineHeight: 1.45 }}>{tr('etag.peindreAide')}</div>
      <div className="vrm-etag-palette" role="radiogroup" aria-label={tr('etag.pinceau')}>
        {COULEURS.map((c) => <button key={c} className="sb-rond vrm-etag-pastille-btn" type="button" role="radio" aria-checked={pinceau === c} data-pinceau={c} onClick={() => setPinceau(c)} aria-label={tr('etag.couleur.' + c)} title={tr('etag.couleur.' + c)}><i className="vrm-etag-pastille" data-couleur={c} aria-hidden="true" /></button>)}
        <button className="sb-rond vrm-etag-pastille-btn" type="button" role="radio" aria-checked={pinceau === null} data-pinceau="" onClick={() => setPinceau(null)} aria-label={tr('etag.gomme')} title={tr('etag.gomme')}><i className="vrm-etag-pastille vrm-etag-gomme" aria-hidden="true" /></button>
      </div>
      <div className="vrm-etag-defile">
        <div className="vrm-etag-toile" data-couleur={couleur || undefined} style={{ gridTemplateColumns: `44px repeat(${cols}, 44px)` }}>
          <span />
          {Array.from({ length: cols }, (_, c) => c + 1).map((c) => <button key={'c' + c} className="sb-touche vrm-etag-regle" type="button" data-peindre-col={c} onClick={() => peindreCles(Array.from({ length: rows }, (_, r) => (r + 1) + ':' + c))} aria-label={tr('etag.peindreColonne', { n: c })}>{c}</button>)}
          {Array.from({ length: rows }, (_, r) => r + 1).map((r) => (
            <React.Fragment key={r}>
              <button className="sb-touche vrm-etag-regle" type="button" data-peindre-rang={r} onClick={() => peindreCles(Array.from({ length: cols }, (_, c) => r + ':' + (c + 1)))} aria-label={tr('etag.peindreRangee', { n: r })}>{r}</button>
              {Array.from({ length: cols }, (_, c) => c + 1).map((c) => { const k = r + ':' + c; const v = COULEURS.includes(couleurs[k]) ? couleurs[k] : null;
                return <button key={k} type="button" className="vrm-etag-toile-case" data-peindre-case={k} data-couleur={v || couleur || undefined} data-couleur-propre={v ? '' : undefined} onClick={() => peindreCles([k])} aria-label={tr('etag.peindreCase', { rangee: r, colonne: c })} aria-pressed={!!v} />; })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </details>

    {/* (29 déc., revue Stock n° 16) Plus de boîte dans la boîte : les planches posées sur la feuille. */}
    <div data-editeur-planches="" style={{ margin: '8px 0 4px', textAlign: 'center' }}>
      <ChoixPlanches cols={cols} rows={rows} planches={planches} setPlanches={setPlanches} />
    </div>
    <button className="sb-btn-plein sb-btn-plein--barre" type="button" data-meuble-enregistrer="" onClick={() => onSave((name || '').trim() || tr('etag.type.' + type), cols, rows, { planches: pl, gravite: toutEnPile, type, couleur, couleurs: couleursDans(couleurs, cols, rows), piles: toutEnPile ? [] : piles.filter((c) => c <= cols) })} style={{ width: '100%', marginTop: 9 }}>{modal.id ? tr('lbcplus.remise.enregistrer') : tr('stock.creerMeuble')}</button>
    {/* (29 déc., revue Stock n° 16) Supprimer n'a plus la forme d'un bouton neutre à côté du principal : un lien à part, confirmé (`onDelete`). */}
    {onDelete && <p style={{ textAlign: 'center', margin: '14px 0 0' }}><button className="sb-lien" type="button" data-meuble-supprimer="" onClick={onDelete} style={{ minHeight: 44 }}>{tr('stock.supprimerMeuble2')}</button></p>}
  </div>);
}

function Garage({catalog,garageGrid,setGarageGrid,blockedCells,setBlockedCells,extraCols,setExtraCols,cellColors,setCellColors,locate,onLocateConsumed,placeNum,onPlaced,accounts=null,comptesLus=false}) {
  const motsStock = useMotsArticle();   // (11 nov., lot DJ2) « paire » seulement pour Sneakers
  const designV2 = useDesignV2();   // (17 nov., lot stock-rangement)
  const [searchInput,setSearchInput]=useState('');
  const [garageSearch,setGarageSearch]=useState(''); // recherche validée
  // ⚠️ LA 3D EST LA VUE PAR DÉFAUT (Julien : « je veux vraiment que la 3D soit
  // une application dans l'application »). Le choix reste MÉMORISÉ par appareil :
  // qui préfère la grille la retrouve au prochain passage — on change le point
  // de départ, pas son habitude.
  // (17 oct.) Julien : « enlève aussi les autres types de rangement ». Le Stock
  // n'a plus que la pièce (3D + vue du dessus) et l'assistant « Ranger » ; la
  // grille de zones et la photo du local ne s'ouvrent plus (mesuré : vides chez
  // lui). Un choix mémorisé « grille »/« photo » retombe sur la pièce.
  // ⚠️ (5 nov.) Julien : « garder seulement la méthode de rangement annonce →
  // case sur des étagères que l'on modélise comme on veut, en vue 2D ». Le Stock
  // n'a plus qu'une vue : « Mes meubles » (`StockMeubles`). La pièce 3D, ses
  // cases et la grille de photos ne s'ouvrent plus d'ici — RIEN n'est effacé :
  // `vrm_room` (la pièce et ses piles), `vinted_garage_view` et chaque numéro
  // restent en base ; une paire notée dans l'ancienne pièce le dit sur sa fiche.

  // Localisation demandee depuis l'inventaire : amorce la recherche sur le numero.
  useEffect(()=>{
    if(locate){
      setSearchInput(String(locate));
      setGarageSearch(String(locate));
      onLocateConsumed && onLocateConsumed();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[locate]);
  const [blockMode,setBlockMode]=useState(false);
  const [colorMode,setColorMode]=useState(false);
  const [addMode,setAddMode]=useState(false); // masquer les cases vides par défaut
  const [activeColor,setActiveColor]=useState('#ffb830');   // couleur-objet : la couleur qu'il PEINT sur ses cases (son choix), pas un accent
  const [focusedCell,setFocusedCell]=useState(null); // {zid, ci, si}
  const highlightRef=React.useRef(null);
  // Rangement lancé DEPUIS le garage (bouton « Ranger » sur une paire à ranger),
  // en plus de celui lancé depuis Annonces (prop placeNum). placing = le N° en cours.
  const [localPlace,setLocalPlace]=useState(null);
  const [advanced,setAdvanced]=useState(false); // options avancées (modes, colonnes) repliées par défaut
  const placing = placeNum || localPlace;
  const clearPlacing = () => { setLocalPlace(null); onPlaced&&onPlaced(); };

  // Quand une recherche trouve une case, on défile automatiquement jusqu'à elle (centré)
  useEffect(()=>{
    if(garageSearch.trim()&&highlightRef.current){
      setTimeout(()=>{
        try{ highlightRef.current.scrollIntoView({behavior:'smooth',block:'center',inline:'center'}); }catch(e){}
      },100);
    }
  },[garageSearch]);
  
  const isBlocked=(zid,ci,si)=>blockedCells[`${zid}_${ci}_${si}`]===true;
  const toggleBlock=(zid,ci,si)=>{
    const k=`${zid}_${ci}_${si}`;
    const u={...blockedCells};
    if(u[k]) delete u[k]; else u[k]=true;
    setBlockedCells(u); save('vinted_blocked',u);
  };
  
  const getColor=(zid,ci,si)=>cellColors[`${zid}_${ci}_${si}`];
  const setColor=(zid,ci,si,color)=>{
    const k=`${zid}_${ci}_${si}`;
    const u={...cellColors};
    if(color===null||u[k]===color) delete u[k]; else u[k]=color;
    setCellColors(u); save('vinted_colors',u);
  };
  
  const soldIds=useMemo(()=>new Set(catalog.filter(p=>p.status==='vendu').map(p=>p.id)),[catalog]);
  const BW=46,BH=26,SW=6,TH=5;
  const CW=BW+SW,CH=BH+TH,GAP=3;
  
  // LAYOUT effectif avec colonnes ajoutées par l'utilisateur
  const effectiveLayout=useMemo(()=>LAYOUT.map(z=>{
    const extra=extraCols[z.id]||0;
    return {...z, cols:[...z.cols, ...Array(extra).fill(COL_H)]};
  }),[extraCols]);
  
  const globalMax=useMemo(()=>Math.max(...effectiveLayout.flatMap(z=>z.cols.map(b=>b+z.elev))),[effectiveLayout]);
  const TOTAL=useMemo(()=>effectiveLayout.reduce((s,z)=>s+z.cols.reduce((ss,b)=>ss+b,0),0),[effectiveLayout]);

  const allVals=useMemo(()=>
    Object.values(garageGrid).flatMap(a=>Array.isArray(a)?a:[]).filter(v=>v&&v.trim()!=='')
  ,[garageGrid]);
  
  // Set des valeurs en lowercase (recherche instantanée)
  const allValsSet=useMemo(()=>{
    const s=new Set();
    allVals.forEach(v=>s.add(v.trim().toLowerCase()));
    return s;
  },[allVals]);

  // Cohérence garage ↔ paires numérotées (annonces). Chargé depuis la même
  // source que l'onglet Comptes (clé vinted_annonce_numeros).
  const pairNumeros=useMemo(()=>load('vinted_annonce_numeros',{}),[]);
  // ⚠️ Seules les paires qui EXISTENT ENCORE ont une place à occuper. La photo
  // `vinted_nums_physiques` est publiée par l'écran Annonces (annonce en ligne
  // ou vente pas encore expédiée). Sans elle (écran jamais ouvert sur cet
  // appareil), on garde l'ancien comportement plutôt que de masquer à tort.
  const numsPhysiques=useMemo(()=>{
    const p=load('vinted_nums_physiques', null);
    if(!p || !Array.isArray(p.nums) || !p.nums.length) return null;
    return new Set(p.nums.map(x=>String(x).trim().toLowerCase()));
  },[]);
  const numberedSet=useMemo(()=>{
    const s=new Set();
    Object.values(pairNumeros).forEach(e=>{ const t=String((e&&e.numero)||'').trim().toLowerCase(); if(!t) return;
      if(numsPhysiques && !numsPhysiques.has(t)) return;   // paire partie : sa boîte est libre
      s.add(t); });
    return s;
  },[pairNumeros,numsPhysiques]);
  // Numérotées (paires connues) mais absentes du garage → à ranger.
  const numberedNotStored=useMemo(()=>Array.from(numberedSet).filter(n=>!allValsSet.has(n)).sort((a,b)=>(+a||0)-(+b||0)),[numberedSet,allValsSet]);
  // Au garage mais numéro inconnu (aucune paire numérotée) → doute/typo/ancien.
  const storedUnknown=useMemo(()=>Array.from(allValsSet).filter(n=>numberedSet.size>0&&!numberedSet.has(n)).sort((a,b)=>(+a||0)-(+b||0)),[allValsSet,numberedSet]);

  // Détection des doublons
  const duplicates=useMemo(()=>{
    const counts={};
    Object.entries(garageGrid).forEach(([key,arr])=>{
      if(!Array.isArray(arr)) return;
      arr.forEach((v,si)=>{
        const t=v&&v.trim();
        if(!t) return;
        if(!counts[t]) counts[t]=[];
        counts[t].push(`${key}_${si}`);
      });
    });
    return Object.entries(counts).filter(([k,v])=>v.length>1).map(([num,locs])=>({num,locs,count:locs.length}));
  },[garageGrid]);

  const getCol=(zid,ci,n)=>{
    const a=garageGrid[`${zid}_${ci}`];
    const r=Array.isArray(a)?[...a]:[];
    while(r.length<n) r.push('');
    return r.slice(0,n);
  };
  const setCol=(zid,ci,arr)=>{
    const u={...garageGrid,[`${zid}_${ci}`]:arr};
    setGarageGrid(u); save('vinted_garage_grid',u);
  };
  const onChange=(zid,ci,si,val,n)=>{const arr=getCol(zid,ci,n);arr[si]=val;setCol(zid,ci,arr);};
  
  // Compactage qui IGNORE les cases bloquées
  const onBlur=(zid,ci,n)=>{
    const arr=getCol(zid,ci,n);
    // Pour chaque position, savoir si elle est bloquée
    const blockedSet=new Set();
    for(let i=0;i<n;i++){
      if(isBlocked(zid,ci,i)) blockedSet.add(i);
    }
    // On extrait les valeurs non-bloquées avec leur statut
    const free=[]; // positions non-bloquées
    for(let i=0;i<n;i++){
      if(!blockedSet.has(i)) free.push({pos:i, val:arr[i]||''});
    }
    // Récupérer les valeurs remplies parmi free, en gardant l'ordre
    const filled=free.filter(f=>f.val.trim()!=='').map(f=>f.val);
    // Reconstruire : positions libres = vides en haut puis filled en bas
    const newArr=[...arr]; // garder les bloquées intactes
    let fillIdx=filled.length-1; // on remplit du bas vers le haut parmi les positions libres
    for(let i=free.length-1;i>=0;i--){
      const pos=free[i].pos;
      if(fillIdx>=0){
        newArr[pos]=filled[fillIdx];
        fillIdx--;
      } else {
        newArr[pos]='';
      }
    }
    setCol(zid,ci,newArr);
  };

  // Recherche : déclenchée seulement quand on appuie sur Entrée
  const triggerSearch=()=>setGarageSearch(searchInput);
  const clearSearch=()=>{setSearchInput('');setGarageSearch('');};
  const searchTrim=garageSearch.trim().toLowerCase();
  
  // Liste des cellules de chaque colonne pour navigation flèches
  const navigateFromCell=(zid,ci,si,direction)=>{
    // Trouve la zone et colonne courante dans effectiveLayout
    const zIdx=effectiveLayout.findIndex(z=>z.id===zid);
    if(zIdx<0) return;
    const z=effectiveLayout[zIdx];
    const maxBoxes=z.cols[ci];
    let newZ=zIdx, newCi=ci, newSi=si;
    if(direction==='up') newSi=Math.max(0,si-1);
    else if(direction==='down') newSi=Math.min(maxBoxes-1,si+1);
    else if(direction==='left') {
      if(ci>0){newCi=ci-1;}
      else if(zIdx>0){newZ=zIdx-1;newCi=effectiveLayout[zIdx-1].cols.length-1;}
      else return;
    }
    else if(direction==='right'){
      if(ci<z.cols.length-1){newCi=ci+1;}
      else if(zIdx<effectiveLayout.length-1){newZ=zIdx+1;newCi=0;}
      else return;
    }
    const targetZ=effectiveLayout[newZ];
    const targetMax=targetZ.cols[newCi];
    if(newSi>=targetMax) newSi=targetMax-1;
    setFocusedCell({zid:targetZ.id,ci:newCi,si:newSi});
    // Focus l'input après le rendu
    setTimeout(()=>{
      const inp=document.querySelector(`input[data-cell="${targetZ.id}_${newCi}_${newSi}"]`);
      if(inp) inp.focus();
    },10);
  };
  
  
  const addColumn=(zid)=>{
    const u={...extraCols, [zid]:(extraCols[zid]||0)+1};
    setExtraCols(u); save('vinted_extracols',u);
  };
  const removeColumn=(zid)=>{
    const u={...extraCols, [zid]:Math.max(0,(extraCols[zid]||0)-1)};
    setExtraCols(u); save('vinted_extracols',u);
  };

  let colN=0;
  // (17 nov., lot stock-rangement) Nouveau design (essai) : la tête est celle de src/stockV2/StockV2.jsx (grand titre, deux ronds).
  if (designV2) return (
    <div className="vrm-ms-stock sr-hote sm-hote" data-refonte-ms="stock" data-sr-garage="">
      <StockMeubles locate={locate} placeNum={placeNum} onPlaced={onPlaced} accounts={accounts} comptesLus={comptesLus}/>
    </div>
  );
  return (
    <div className="vrm-ms-stock" data-refonte-ms="stock" style={{padding:16,display:'flex',flexDirection:'column',gap:14}}>
      <ScreenHead icon="home" title={tr('nav.garage')} phrase="garage" desc={tr('ta17.stockDesc')}
        right={<div className="vrm-ms-tete-outils">
          {/* (14 nov., refonte — AJOUT 3) Deux outils en ICÔNES nettes à côté du titre (plus deux capsules grises
              pleine largeur) ; leur nom complet est dit au lecteur d'écran et au survol. */}
          <BoutonIcone label={tr('stock.trouverPhoto')} data-stock-recherche-photo="" onClick={ouvrirRecherchePhoto} title={tr('stock.photoTitre')}><Icon name="camera" size={22}/></BoutonIcone>
          <BoutonIcone label={tr('stock.faireInventaire')} data-stock-inventaire-ouvrir="" title={tr('stock.compterPresents')} onClick={() => { try { window.dispatchEvent(new Event('vrm:inventaire-ouvrir')); } catch (_) {} }}><Icon name="scan" size={22}/></BoutonIcone>
        </div>}/>
      {/* (1er déc., debutant-2) « N° à écrire » n'est plus posé ici en grand : replié dans la ligne « À faire » du Stock. */}
      <StockMeubles locate={locate} placeNum={placeNum} onPlaced={onPlaced} accounts={accounts} comptesLus={comptesLus}/>

      {/* (30 oct.) L'ancienne grille de zones (cases bloquées, couleurs, colonnes) n'était plus
          joignable depuis le 17 oct. (aucune vue « grid ») : ses ~20 boutons sont retirés. */}
    </div>
  );
}
// ⟦← App.jsx #9⟧

/* ── Stock Vinted ──────────────────────────────────────── */
// Suivi des annonces en ligne sur Vinted, avec réconciliation garage.
// - Saisie manuelle des numéros (à l'unité + collage en masse)
// - Une facture qui arrive => le numéro se retire automatiquement (géré dans App via useEffect)
// - Une facture supprimée => le numéro revient (géré dans App)
// - Nouveau numéro au catalogue (à partir de maintenant) => ajout auto (géré dans App)
// - Incohérences : compare le Stock Vinted avec les numéros présents dans le Garage
function StockVinted({stockVinted,setStockVinted,garageGrid,invoices}) {
  const [input,setInput]=useState('');
  const [bulk,setBulk]=useState('');
  const [showBulk,setShowBulk]=useState(false);
  const [search,setSearch]=useState('');

  // Normalise un numéro (string, trim)
  const norm=(v)=>cleNum(v);   // (11 nov., famille « N° par cleNum ») « 007 » au garage = « 7 » en ligne

  // Ajoute un numéro à l'unité
  const champNumRef=React.useRef(null);
  const addOne=()=>{
    const n=norm(input);
    // (23 nov., robot chaque-bouton) Champ vide : « Ajouter » met le doigt dans le champ (avant : rien ne se passait).
    if(!n){ try { champNumRef.current && champNumRef.current.focus(); } catch (_) {} return; }
    if(stockVinted.some(x=>norm(x)===n)){ toast(tr('td.stk.dejaDansStock', { num: n })); setInput(''); return; }   // (15 déc., revue-b) « 007 » déjà là = « 7 »
    const u=[...stockVinted,n];
    setStockVinted(u); save('vinted_stock_vinted',u);
    setInput('');
  };

  // Ajoute plusieurs numéros d'un coup (séparés par virgule, espace, point-virgule ou saut de ligne)
  const addBulk=()=>{
    const parts=bulk.split(/[\s,;]+/).map(norm).filter(Boolean);
    if(parts.length===0){ toast(tr('stock.aucunNumeroDetecte')); return; }
    const set=new Set(stockVinted.map(norm));   // (15 déc., revue-b) comparé par cleNum, comme la liste
    let added=0;
    parts.forEach(p=>{ if(!set.has(p)){ set.add(p); added++; } });
    const u=Array.from(set);
    setStockVinted(u); save('vinted_stock_vinted',u);
    setBulk(''); setShowBulk(false);
    toast(tr('td.stk.ajoutes', { n: added }));
  };

  // Retire un numéro manuellement
  // (15 déc., revue-b) La pastille montre le N° NORMALISÉ (cleNum) : un N° rangé « 007 » ou « b12 » (saisi avant le 11 nov.)
  // ne se retirait pas — `x!==n` ne trouvait rien, le toucher ne faisait rien. Comparé par cleNum.
  const removeOne=(n)=>{
    const u=stockVinted.filter(x=>norm(x)!==n);
    setStockVinted(u); save('vinted_stock_vinted',u);
  };

  // Numéros présents dans le garage (toutes les cases non vides)
  const garageNums=useMemo(()=>{
    const s=new Set();
    Object.values(garageGrid||{}).forEach(arr=>{
      if(Array.isArray(arr)) arr.forEach(v=>{ const t=norm(v); if(t) s.add(t); });
    });
    return s;
  },[garageGrid]);

  // Set du stock Vinted pour comparaisons rapides
  const stockSet=useMemo(()=>new Set(stockVinted.map(norm)),[stockVinted]);

  // Incohérences :
  //  - "en ligne mais pas au garage" : numéro dans Stock Vinted mais introuvable dans le garage
  //    (=> l'annonce est en ligne alors que la paire n'est plus là : à vérifier)
  //  - "au garage mais pas en ligne" : numéro présent au garage mais pas dans Stock Vinted
  //    (=> paire stockée mais pas annoncée : peut-être à mettre en ligne)
  const enLignePasGarage=useMemo(()=>
    [...new Set(stockVinted.map(norm))].filter(n=>n&&!garageNums.has(n)).sort(triNum)
  ,[stockVinted,garageNums]);

  // ⚠️ Le garage 3D est-il seulement utilise ? Sans ca, « en ligne mais absent
  // du garage » vaut mecaniquement 100 % et n'apprend rien.
  const garageVide = garageNums.size === 0;
  // Jamais des centaines de pastilles d'un coup : une tranche, et le total ecrit
  // sur le bouton (meme motif que Ventes et Achats).
  const [ecartsMax, setEcartsMax] = useState(200);
  const [listeMax, setListeMax] = useState(200);
  const garagePasEnLigne=useMemo(()=>
    Array.from(garageNums).filter(n=>!stockSet.has(n)).sort(triNum)
  ,[garageNums,stockSet]);

  // Une recherche remet la tranche a zero : sinon on croirait que les derniers
  // resultats manquent (meme regle que Ventes et Achats).
  useEffect(()=>{ setListeMax(200); },[search]);
  // Liste filtrée pour l'affichage
  const liste=useMemo(()=>{
    // (15 déc., revue-b) Un N° une fois (deux saisies « 7 » et « 007 » = deux pastilles de la même clé React) ; ordre triNum
    // (« B12 » après les N° simples, par valeur — avant, tous les N° à lettres valaient 0 et sautaient).
    const arr=[...new Set(stockVinted.map(norm).filter(Boolean))].sort(triNum);
    const q=norm(search).toLowerCase();
    if(!q) return arr;
    return arr.filter(n=>n.toLowerCase().includes(q));
  },[stockVinted,search]);

  // (14 déc., finition-vieux-ecrans — audit visuel #4) L'écran d'avant le design (double titre, « Coller en masse » violet,
  // « Ajouter » carré, ⓘ seul sur sa ligne, phrase d'explication permanente) refait aux composants natifs : un titre (la
  // coque), « Ajouter » (champ + bouton) puis « Coller plusieurs N° » replié, les écarts avec le Stock en groupes, la
  // recherche du natif, les N° en pastilles (toucher une pastille la retire, comme le × d'avant). Mêmes fonctions, même donnée (`vinted_stock_vinted`).
  return (
    <Natif.Page titre={tr('ecran.stockvinted')} className="vrm-vieux" attrs={{'data-vieux-ecran':'stockvinted'}}
      recherche={stockVinted.length>0?<Natif.ChampRecherche valeur={search} onChange={setSearch} placeholder={tr('stock.rechercherNumero')} micro={false} attrs={{inputMode:'numeric','data-stockv-recherche':''}}/>:null}>
      <Natif.Groupe titre={tr('vieux.sv.ajouter')} className="vrm-vieux-form" pied={tr('vieux.sv.ancienne')} attrs={{'data-stockv-ajout':''}}>
        <div className="vrm-vieux-ajout">
          <Natif.Champ libelle={tr('vieux.numero')} valeur={input} onChange={setInput} inputMode="numeric" placeholder="1908"
            attrs={{ref:champNumRef,onKeyDown:(e)=>{ if(e.key==='Enter') addOne(); },'data-stockv-num':''}}/>
          <Natif.Bouton variante="teinte" large onClick={addOne} attrs={{'data-stockv-ajouter':''}}>{tr('stock.ajouter')}</Natif.Bouton>
          {showBulk ? <>
            <label className="n-champ vrm-vieux-masse">
              <span className="n-champ-libelle">{tr('vieux.sv.masse')}</span>
              <textarea className="vrm-vieux-zone" value={bulk} onChange={e=>setBulk(e.target.value)} rows={4} placeholder="1908 1925 898" data-stockv-masse=""/>
            </label>
            <Natif.Bouton variante="teinte" large onClick={addBulk} attrs={{'data-stockv-masse-ajouter':''}}>{tr('stock.ajouterTout')}</Natif.Bouton>
            <Natif.Bouton variante="texte" onClick={()=>{ setShowBulk(false); setBulk(''); }}>{tr('creerVinted.fermer')}</Natif.Bouton>
          </> : <Natif.Bouton variante="texte" onClick={()=>setShowBulk(true)} attrs={{'data-stockv-coller':''}}>{tr('vieux.sv.collerPlusieurs')}</Natif.Bouton>}
        </div>
      </Natif.Groupe>
      <Natif.Pourquoi libelle={tr('stock.commentBouge')} attrs={{'data-stockv-pourquoi':''}}>{tr('stock.quandFactureArrive')}</Natif.Pourquoi>

      {/* Incohérences — ⚠️ rien à comparer tant que le Stock est vide : on le DIT, une fois. */}
      {garageVide && stockVinted.length>0 && (
        <Natif.Groupe attrs={{'data-stockv-stock-vide':''}}>
          <Natif.Rangee titre={tr('vieux.sv.stockVide')} lignes={2} sousTitre={trj('stock.aucunNumeroEncore', { stockVintedN: stockVinted.length })} sousLignes={2}/>
        </Natif.Groupe>
      )}
      {!garageVide && (enLignePasGarage.length>0) && (
        <Natif.Groupe titre={trj('stock.ligneMaisAbsent', { enLignePasGarageN: enLignePasGarage.length })} pied={tr('stock.cesAnnoncesSont')} attrs={{'data-stockv-ecart':'en-ligne'}}>
          <div className="vrm-vieux-puces">
            {enLignePasGarage.slice(0,ecartsMax).map(n=><span key={n} className="vrm-vieux-puce" data-ton="ambre">{n}</span>)}
          </div>
          {enLignePasGarage.length>ecartsMax && <Natif.Bouton variante="texte" onClick={()=>setEcartsMax(m=>m+200)}>{trj('stock.voirPlusAffiches', { ecartsMax: ecartsMax, enLignePasGarageN: enLignePasGarage.length })}</Natif.Bouton>}
        </Natif.Groupe>
      )}
      {!garageVide && garagePasEnLigne.length>0 && (
        <Natif.Groupe titre={trj('stock.stockMaisLigne', { garagePasEnLigneN: garagePasEnLigne.length })} pied={tr('stock.dansStockVinted')} attrs={{'data-stockv-ecart':'stock'}}>
          <div className="vrm-vieux-puces">
            {garagePasEnLigne.map(n=><span key={n} className="vrm-vieux-puce">{n}</span>)}
          </div>
        </Natif.Groupe>
      )}

      {/* Liste des numéros en ligne */}
      {liste.length===0 ? <Natif.Vide phrase={stockVinted.length===0?tr('vieux.sv.aucun'):tr('stock.aucunResultat')}/> : (
        <Natif.Groupe titre={tr('vieux.sv.n',{n:liste.length})} niveau={0} attrs={{'data-stockv-liste':String(Math.min(liste.length,listeMax))}}>
          <div className="vrm-vieux-puces">
            {liste.slice(0,listeMax).map(n=>{
              // ⚠️ Le contour ambre ne veut dire quelque chose que si le Stock sert : sinon il est sur toutes les pastilles à la
              // fois, donc sur aucune. Une alerte qui vise tout ne vise rien.
              const absentGarage=!garageVide && !garageNums.has(n);
              return (
                <button key={n} type="button" className="vrm-vieux-puce vrm-vieux-puce-retirer" data-ton={absentGarage?'ambre':undefined} data-stockv-num-ligne={n}
                  aria-label={tr('vieux.sv.retirer',{n})} title={tr('vieux.sv.retirer',{n})} onClick={()=>removeOne(n)}>
                  {n}<span aria-hidden="true" className="vrm-vieux-puce-x">×</span>
                </button>
              );
            })}
          </div>
          {liste.length>listeMax && <Natif.Bouton variante="texte" onClick={()=>setListeMax(m=>m+200)}>{trj('stock.voirPlusAffiches2', { listeMax: listeMax, listeN: liste.length })}</Natif.Bouton>}
        </Natif.Groupe>
      )}
    </Natif.Page>
  );
}
// ⟦← App.jsx #10⟧
function Inventory({ inventory, setInventory, accounts, garageGrid, labels, onLocate }) {
  const motsStock = useMotsArticle();   // (11 nov., lot DJ2) « paire » seulement pour Sneakers
  const exemplesInv = useExemplesVendeur();   // (11 nov., lot DJ2) l’exemple de titre suit ce qu’il vend
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all'); // all | online | sold | stock
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ numero:'', title:'', status:'stock' });
  const [showImport, setShowImport] = useState(false);
  const [importState, setImportState] = useState({}); // { [accId]: {loading, items, error} }
  const [importNums, setImportNums] = useState({});   // { [itemId]: numero }
  const [editing, setEditing] = useState(null);       // pair id
  const [editDraft, setEditDraft] = useState(null);
  const bordereauInputRef = React.useRef(null);
  const bordereauPairRef = React.useRef(null);        // paire ciblee par l'annotation

  const persist = (next) => { setInventory(next); save('vinted_inventory', next); };

  // Bordereau : on demande a l'utilisateur le PDF telecharge depuis Vinted, puis
  // on y imprime le numero + le titre de la paire avant de le retelecharger.
  const startBordereau = (pair) => { bordereauPairRef.current = pair; bordereauInputRef.current?.click(); };
  const onBordereauFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    const pair = bordereauPairRef.current;
    if (!file || !pair) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast(tr('stock.merciChoisirBordereau')); return;
    }
    try {
      const buf = await file.arrayBuffer();
      await annotateAndDownloadBordereau(pair.numero, pair.title, buf);
    } catch (err) {
      if (!estTamponAnnule(err)) toast(messageErreurPdf(err));
    }
  };

  // Index inverse garage : numero (normalise) -> present dans une case ?
  const garageNums = useMemo(() => {
    const s = new Set();
    Object.values(garageGrid || {}).forEach(arr => {
      if (Array.isArray(arr)) arr.forEach(v => { const t = cleNum(v); if (t) s.add(t); });
    });
    return s;
  }, [garageGrid]);
  const inGarage = (numero) => !!numero && garageNums.has(cleNum(numero));   // (11 nov.) par cleNum

  const accName = (accId) => (labels && labels[accId]) || accounts.find(a=>a.vinted_user_id===accId)?.login || `Compte #${accId}`;

  const numeroExists = (numero, exceptId=null) =>
    inventory.some(p => cleNum(p.numero) && cleNum(p.numero) === cleNum(numero) && p.id !== exceptId);   // (11 nov.) « 007 » = « 7 » (cleNum, §5)

  const addPair = () => {
    const numero = addForm.numero.trim();
    if (!numero) { toast(tr('stock.indiqueNumero')); return; }
    if (numeroExists(numero)) { toast(tr('stock.numeroDejaUtilise', { numero: String(numero) })); return; }
    const pair = { id: uid(), numero, title: addForm.title.trim(), status: addForm.status,
      vintedItemId:null, vintedAccountId:null, price:null, photo:null, soldAt:null, transactionId:null, createdAt: tod() };
    persist([pair, ...inventory]);
    setAddForm({ numero:'', title:'', status:'stock' });
    setShowAdd(false);
  };

  const deletePair = async (id)=>{
    if (!await askConfirm(tr('stock.supprimerArticleInventaire'))) return;
    persist(inventory.filter(p => p.id !== id));
  };

  const startEdit = (p) => { setEditing(p.id); setEditDraft({ ...p }); };
  const commitEdit = () => {
    const numero = String(editDraft.numero).trim();
    if (!numero) { toast(tr('stock.numeroPeutEtre')); return; }
    if (numeroExists(numero, editDraft.id)) { toast(tr('stock.numeroDejaUtilise', { numero: String(numero) })); return; }
    persist(inventory.map(p => p.id === editDraft.id ? { ...editDraft, numero } : p));
    setEditing(null); setEditDraft(null);
  };

  // Import : charge les annonces en ligne d'un compte.
  const loadListings = async (acc) => {
    setImportState(s => ({ ...s, [acc.vinted_user_id]: { loading:true } }));
    const res = await fetchVintedListings(acc);
    setImportState(s => ({ ...s, [acc.vinted_user_id]: { loading:false, items: res.ok?res.items:null, error: res.ok?null:res.error } }));   // (29 déc., revue Stock n° 44) une lecture ratée n'est pas une liste vide
    // Pre-remplit une suggestion de numero depuis le titre (nXX) - modifiable.
    if (res.ok) {
      setImportNums(prev => {
        const u = { ...prev };
        res.items.forEach(it => { if (u[it.id] === undefined) u[it.id] = extractPairNumber(it.title) || ''; });
        return u;
      });
    }
  };

  // Associe une annonce en ligne a un numero (cree ou met a jour la paire).
  const associate = (acc, listing) => {
    const numero = String(importNums[listing.id] || '').trim();
    if (!numero) { toast(tr('stock.indiqueNumeroAssocier')); return; }
    const existing = inventory.find(p => cleNum(p.numero) && cleNum(p.numero) === cleNum(numero));
    if (existing) {
      // On sauvegarde le titre EXACT de l'annonce : c'est ce même titre qui
      // reviendra dans la commande vendue, et qui permettra de retrouver le
      // numéro au moment de la vente (les commandes n'ont pas d'id d'article).
      persist(inventory.map(p => p.id === existing.id
        ? { ...p, title: listing.title, status:'online', vintedItemId: listing.id,
            vintedAccountId: acc.vinted_user_id, price: listing.price, photo: listing.photo }
        : p));
    } else {
      const pair = { id: uid(), numero, title: listing.title, status:'online', vintedItemId: listing.id,
        vintedAccountId: acc.vinted_user_id, price: listing.price, photo: listing.photo, soldAt:null, transactionId:null, createdAt: tod() };
      persist([pair, ...inventory]);
    }
  };

  const isListingLinked = (itemId) => inventory.some(p => p.vintedItemId === String(itemId));

  // Synchronise les VENTES depuis Vinted : recupere les commandes vendues de
  // chaque compte et bascule en "Vendu" les paires de l'inventaire dont le
  // numero (nXX) apparait dans le titre de la commande. Ne touche jamais une
  // paire deja marquee vendue, ni une commande annulee/remboursee.
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const syncSalesFromVinted = async () => {
    if (accounts.length === 0) { setSyncResult({ msg: tr('stock.aucunCompteVintedLier') }); return; }
    setSyncing(true); setSyncResult(null);
    // (11 nov., revue robustesse) PAR IDENTITÉ seulement (§5) : n° de transaction
    // posé sur la paire, ou transaction → identifiant d'annonce (Vinted). Un titre
    // identique n'est qu'une PROPOSITION, reliée par SON clic (src/inventaireSynchro.js).
    const itemDeTx = await fetchTxnItemIds();
    const toutes = [];
    let scanned = 0;
    for (const acc of accounts) {
      // Priorité aux ventes moissonnées par l'extension (aucun appel Vinted).
      // Sinon repli sur le proxy (jusqu'à 3 pages).
      const harvested = await fetchHarvest(acc.vinted_user_id, 'orders');
      let pages;
      if (harvested && Array.isArray(harvested.my_orders)) {
        pages = [harvested.my_orders];
      } else {
        pages = [];
        for (let page = 1; page <= 3; page++) {
          const res = await fetchVintedOrders(acc, 'sold', page, 'all');
          if (!res.ok) break;
          pages.push(res.items || []);
          if (!res.pagination || page >= (res.pagination.total_pages || 1)) break;
        }
      }
      for (const orders of pages) { scanned += orders.length; for (const o of orders) if (o) toutes.push({ ...o, _uid: acc.vinted_user_id }); }
    }
    const plan = planSynchroInventaire({ inventaire: inventory, commandes: toutes, itemDeTx, classer: classifyOrderStatus, normTitre: normTitle, photoDe: orderPhoto });
    const updates = plan.maj, sold = plan.sold, pending = plan.pending;
    setPropositions(plan.propositions);
    if (updates.size > 0) {
      persist(inventory.map(p => updates.has(p.id) ? { ...p, ...updates.get(p.id) } : p));
    }
    setSyncing(false);
    setSyncResult({ sold, pending, scanned, annulees: plan.annulees, propositions: plan.propositions.length });
  };
  // SON clic relie une proposition (même titre, sans identité) à UNE paire.
  const [propositions, setPropositions] = useState([]);
  const relierProp = (prop, pairId) => {
    const p = inventory.find(x => x.id === pairId);
    const patch = relierProposition(prop, p);
    if (!patch) return;
    persist(inventory.map(x => x.id === pairId ? { ...x, ...patch } : x));
    setPropositions(l => l.filter(x => x.tx !== prop.tx));
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return inventory
      .filter(p => filter === 'all' ? true : p.status === filter)
      .filter(p => !term || String(p.numero).toLowerCase().includes(term) || (p.title||'').toLowerCase().includes(term))
      .sort((a,b) => {
        const na = parseInt(a.numero,10), nb = parseInt(b.numero,10);
        if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
        return String(a.numero).localeCompare(String(b.numero));
      });
  }, [inventory, q, filter]);

  const counts = useMemo(() => ({
    all: inventory.length,
    online: inventory.filter(p=>p.status==='online').length,
    pending_sale: inventory.filter(p=>p.status==='pending_sale').length,
    sold: inventory.filter(p=>p.status==='sold').length,
    stock: inventory.filter(p=>p.status==='stock').length,
  }), [inventory]);

  const inputStyle = { padding:'8px 10px', borderRadius:12, border:`1px solid ${C.border}`, background:C.bg, color:C.text, fontSize:13 };
  const btn = (bg, fg='#fff') => ({ padding:'8px 12px', borderRadius:12, border:'none', background:bg, color:fg, fontWeight:400, fontSize:13, cursor:'pointer' });

  return (
    <div style={{padding:'0 4px'}}>
      <input ref={bordereauInputRef} type="file" accept="application/pdf,.pdf" onChange={onBordereauFile} style={{display:'none'}}/>
      <div style={{display:'flex',flexWrap:'wrap',gap:8,marginBottom:14}}>
        <StatBox label={tr('stock.articlesTitre')} value={counts.all}/>
        <StatBox label={tr('stock.ligne')} value={counts.online} color={INV_STATUS.online.color}/>
        <StatBox label={tr('stock.venteCours')} value={counts.pending_sale} color={INV_STATUS.pending_sale.color}/>
        <StatBox label={tr('stock.vendues')} value={counts.sold} color={INV_STATUS.sold.color} sub="argent reçu"/>
        <StatBox label={tr('stock.stock')} value={counts.stock} color={INV_STATUS.stock.color}/>
      </div>

      <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',marginBottom:12}}>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder={tr('stock.rechercherNumeroTitre')}
          style={{...inputStyle, flex:1, minWidth:180}}/>
        <button type="button" onClick={()=>{setShowAdd(v=>!v);setShowImport(false);}} style={btn(C.accent)}>{tr('stock.ajouter2')}</button>
        <button type="button" onClick={()=>{setShowImport(v=>!v);setShowAdd(false);}} style={btn(C.blue||C.accent)}>{tr('stock.importerMesAnnonces')}</button>
        <button type="button" onClick={syncSalesFromVinted} disabled={syncing} style={{...btn(INV_STATUS.sold.color),opacity:syncing?0.6:1,cursor:syncing?'default':'pointer'}}>
          {syncing ? tr('stock.synchronisation') : tr('stock.mettreJourVentes')}
        </button>
      </div>

      {syncResult && (
        <div style={{fontSize:12,marginBottom:12,padding:'8px 12px',borderRadius:12,background:C.surface,border:`1px solid ${C.border}`,color:C.text}}>
          {syncResult.msg
            ? syncResult.msg
            : ((syncResult.sold + syncResult.pending) > 0
                // (29 déc., revue Stock n° 19) traduit, avec de vrais pluriels (plus de « (s) » ni d'emoji)
                ? tr('stock.maj.finalisees', { n: syncResult.sold }) + (syncResult.pending ? tr('stock.maj.enCours', { n: syncResult.pending }) : '') + tr('stock.maj.sur', { n: syncResult.scanned })
                : tr('stock.aucuneVenteReporter2', { scanned: String(syncResult.scanned), n: Number(syncResult.scanned) || 0 }))}
          {syncResult.annulees ? tr('stock.maj.annulees', { n: syncResult.annulees }) : ''}
        </div>
      )}
      {propositions.length > 0 && (
        <div data-inv-propositions={propositions.length} style={{display:'flex',flexDirection:'column',gap:8,marginBottom:12,padding:'10px 12px',borderRadius:12,background:C.surface,border:`1px solid ${C.border}`}}>
          <div style={{fontSize:13,fontWeight:600,color:C.text}}>{tr('stock.memeTitreSans')}</div>
          {propositions.map(prop => (
            <div key={prop.tx} data-inv-proposition={prop.tx} style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:6,fontSize:13,color:C.text}}>
              <span style={{flex:'1 1 160px',minWidth:0}}>{prop.titre}{prop.finalisee ? tr('stock.vendue2') : tr('stats.cours')}</span>
              {prop.paires.map(id => { const p = inventory.find(x => x.id === id); return p ? (
                <button key={id} type="button" data-inv-relier={id} onClick={()=>relierProp(prop, id)} style={{minHeight:44,padding:'0 12px',borderRadius:12,border:`1px solid ${C.border}`,background:C.card,color:C.text,fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>{trj('stock.texte3', { numero: p.numero })}</button>
              ) : null; })}
            </div>
          ))}
        </div>
      )}

      <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
        {[['all','Toutes'],['online','En ligne'],['pending_sale','En cours'],['sold','Vendues'],['stock','Stock']].map(([id,label]) => (
          <button key={id} type="button" onClick={()=>setFilter(id)}
            style={{padding:'7px 14px',borderRadius:12,border:`1px solid ${filter===id?C.accent:C.border}`,
              background:filter===id?C.accent:'transparent',color:filter===id?'#fff':C.muted,fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit',
              boxShadow:filter===id?`0 2px 8px ${C.accent}44`:'none',transition:'all .18s ease'}}>
            {label} <span style={{opacity:0.7}}>({counts[id]})</span>
          </button>
        ))}
      </div>

      {showAdd && (
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:600,marginBottom:10,color:C.text}}>{tr('stock.nouvelArticle')}</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
            <input value={addForm.numero} onChange={e=>setAddForm(f=>({...f,numero:e.target.value}))} placeholder={tr('stock.numeroEx2057')} style={{...inputStyle,width:150}}/>
            <input value={addForm.title} onChange={e=>setAddForm(f=>({...f,title:e.target.value}))} placeholder={vendReel() === 'sneakers' ? tr('stock.titreExAdidas') : tr('stock.titre', { achat: String(exemplesInv.achat) })} style={{...inputStyle,flex:1,minWidth:180}}/>
            <select value={addForm.status} onChange={e=>setAddForm(f=>({...f,status:e.target.value}))} style={inputStyle}>
              <option value="stock">{tr('stock.stock2')}</option>
              <option value="online">{tr('stock.ligne2')}</option>
              <option value="sold">{tr('stock.vendu')}</option>
            </select>
            <button type="button" onClick={addPair} style={btn(C.accent)}>{tr('lbcplus.remise.enregistrer')}</button>
          </div>
        </Card>
      )}

      {showImport && (
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:600,marginBottom:4,color:C.text}}>{tr('stock.importerMesAnnonces2')}</div>
          <div style={{fontSize:12,color:C.muted,marginBottom:12}}>
            {tr('stock.chargeAnnoncesLigne')}
            {' '}<Pourquoi>{tr('stock.titreContientDeja')}</Pourquoi>
          </div>
          {/* (17 déc., sites-suite — audit des textes n° 20) Un état vide dit SON geste : « Ajouter un compte » (Mes comptes). */}
          {accounts.length === 0 && <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}} data-stock-sans-compte="">
            <span style={{fontSize:13,color:C.muted}}>{tr('stock.aucunCompteVinted')}</span>
            <button type="button" className="sb-touche" data-stock-ajouter-compte="" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vintedaccounts' })); } catch (_) {} }}>{tr('aj.ajouter')}</button>
          </div>}
          {accounts.map(acc => {
            const st = importState[acc.vinted_user_id] || {};
            return (
              <div key={acc.vinted_user_id} style={{marginBottom:14,paddingBottom:14,borderBottom:`1px solid ${C.border}`}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
                  <div style={{fontWeight:400,color:C.text,fontSize:13}}>{accName(acc.vinted_user_id)}</div>
                  <button type="button" onClick={()=>loadListings(acc)} style={{...btn(C.blue||C.accent),padding:'5px 10px',fontSize:12}}>
                    {st.loading ? tr('reglages.langue.chargement') : (st.items ? tr('erreur.recharger') : tr('stock.chargerAnnonces'))}
                  </button>
                </div>
                {st.error && <div style={{fontSize:12,color:C.muted}} data-stock-import-erreur="" title={String(st.error)}>{tr('stock.lectureImpossible')}</div>}
                {st.items && st.items.length === 0 && <div style={{fontSize:12,color:C.muted}}>{tr('stock.aucuneAnnonceLigne3')}</div>}
                {st.items && st.items.length > 0 && (
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))',gap:12}}>
                    {st.items.map(listing => {
                      const linked = isListingLinked(listing.id);
                      return (
                        <div key={listing.id} style={{border:`1px solid ${C.border}`,borderRadius:12,overflow:'hidden',background:C.bg,opacity:linked?0.6:1}}>
                          <div style={{width:'100%',aspectRatio:'1/1',background:C.border,display:'flex',alignItems:'center',justifyContent:'center'}}>
                            {listing.photo ? <PhotoVinted src={listing.photo} alt="" loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:28}}><Icon name="image" size={20} style={{color:C.muted,opacity:.55}}/></span>}
                          </div>
                          <div style={{padding:8}}>
                            <div title={listing.title} style={{fontSize:11,fontWeight:600,color:C.text,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',minHeight:28}}>{listing.title}</div>
                            {linked ? (
                              <div style={{fontSize:11,color:INV_STATUS.online.color,fontWeight:400,marginTop:6}}>{tr('stock.associee')}</div>
                            ) : (
                              <div style={{display:'flex',gap:4,marginTop:6}}>
                                <input value={importNums[listing.id] ?? ''} onChange={e=>setImportNums(n=>({...n,[listing.id]:e.target.value}))}
                                  placeholder="N°" style={{...inputStyle,width:52,padding:'5px 6px'}}/>
                                <button type="button" onClick={()=>associate(acc, listing)} style={{...btn(C.accent),padding:'5px 8px',fontSize:11,flex:1}}>{tr('stock.associer')}</button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {filtered.length === 0 && (
        <div style={{fontSize:13,color:C.muted,textAlign:'center',padding:'30px 0'}}>
          {inventory.length === 0 ? tr('stock.inventaireVideAjoute') : tr('stock.aucunArticleFiltre')}
        </div>
      )}

      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {filtered.map(p => {
          const stt = INV_STATUS[p.status] || INV_STATUS.stock;
          const garage = inGarage(p.numero);
          return (
            <div key={p.id} style={{display:'flex',gap:12,alignItems:'center',padding:11,borderRadius:12,border:`1px solid ${C.border}`,background:C.card,boxShadow:C.shadow||'none'}}>
              <div style={{width:52,height:52,borderRadius:12,background:C.border,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                {p.photo ? <PhotoVinted src={p.photo} alt="" loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:20}}><Icon name="image" size={20} style={{color:C.muted,opacity:.55}}/></span>}
              </div>
              <div style={{flexShrink:0,minWidth:54,textAlign:'center'}}>
                <div style={{fontSize:11,color:C.muted,textTransform:'none',letterSpacing:'normal'}}>N°</div>
                <div style={{fontSize:20,fontWeight:700,color:C.text,lineHeight:1}}>{p.numero}</div>
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:400,color:C.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{p.title || <span style={{color:C.muted,fontStyle:'italic'}}>{tr('annonces.sansTitre')}</span>}</div>
                <div style={{display:'flex',gap:6,alignItems:'center',marginTop:5,flexWrap:'wrap'}}>
                  <Badge color={stt.color}>{stt.icon} {stt.label}</Badge>
                  <button type="button" onClick={()=>garage && onLocate && onLocate(p.numero)}
                    title={garage?tr('stock.voirDansStock'):tr('stock.numeroApparaitDans')}
                    style={{border:'none',background:'transparent',cursor:garage?'pointer':'default',padding:0,fontSize:11,fontWeight:400,color:garage?C.blue||C.accent:C.muted}}>
                    {garage ? tr('stock.stock3') : tr('stock.absentStock')}
                  </button>
                  {p.price != null && <span style={{fontSize:11,color:C.muted}}>{p.price}&nbsp;€</span>}
                  {p.vintedItemId && <span style={{fontSize:11,color:C.muted}}>{tr('stock.annonceLiee')}</span>}
                </div>
              </div>
              <div style={{display:'flex',gap:6,flexShrink:0}}>
                <button className="vrm-icon-control" aria-label={tr('stock.genererBordereauAnnote')} type="button" title={tr('stock.genererBordereauAnnote')} onClick={()=>startBordereau(p)} style={{...btn('transparent',C.text),border:`1px solid ${C.border}`,padding:'6px 10px'}}><Icon name="doc" size={16}/></button>
                <button className="vrm-icon-control" aria-label={tr('stock.modifierArticle')} type="button" onClick={()=>startEdit(p)} style={{...btn('transparent',C.text),border:`1px solid ${C.border}`,padding:'6px 10px'}}>✏️</button>
                <button className="vrm-icon-control" aria-label={tr('stock.supprimerArticle')} type="button" onClick={()=>deletePair(p.id)} style={{...btn('transparent',C.danger),border:`1px solid ${C.border}`,padding:'6px 10px'}}>🗑️</button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && editDraft && (
        <ModaleAccessible onFermer={()=>{setEditing(null);setEditDraft(null);}} onClick={()=>{setEditing(null);setEditDraft(null);}} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
          <FermeAuRetour fermer={()=>{setEditing(null);setEditDraft(null);}}/>
          <div onClick={e=>e.stopPropagation()} style={{background:C.card,borderRadius:12,padding:20,width:'100%',maxWidth:420}}>
            <div style={{fontWeight:600,fontSize:15,color:C.text,marginBottom:14}}>{tr('stock.modifierArticle')}</div>
            <label style={{display:'block',fontSize:11,color:C.muted,marginBottom:4}}>{tr('stock.numero')}</label>
            <input value={editDraft.numero} onChange={e=>setEditDraft(d=>({...d,numero:e.target.value}))} style={{...inputStyle,width:'100%',marginBottom:12}}/>
            <label style={{display:'block',fontSize:11,color:C.muted,marginBottom:4}}>{tr('stock.titre2')}</label>
            <input value={editDraft.title||''} onChange={e=>setEditDraft(d=>({...d,title:e.target.value}))} style={{...inputStyle,width:'100%',marginBottom:12}}/>
            <label style={{display:'block',fontSize:11,color:C.muted,marginBottom:4}}>{tr('stock.statut')}</label>
            <select value={editDraft.status} onChange={e=>setEditDraft(d=>({...d,status:e.target.value}))} style={{...inputStyle,width:'100%',marginBottom:16}}>
              <option value="stock">{tr('stock.stock2')}</option>
              <option value="online">{tr('stock.ligne2')}</option>
              <option value="pending_sale">{tr('stock.venteCours2')}</option>
              <option value="sold">{tr('stock.vendu')}</option>
            </select>
            <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
              <Bouton variante="discret" onClick={()=>{setEditing(null);setEditDraft(null);}} style={{...btn('transparent',C.text),border:`1px solid ${C.border}`}}>{tr('achats.annuler')}</Bouton>
              <button type="button" onClick={commitEdit} style={btn(C.accent)}>{tr('lbcplus.remise.enregistrer')}</button>
            </div>
          </div>
        </ModaleAccessible>
      )}
    </div>
  );
}
export { Garage, StockVinted, Inventory };
