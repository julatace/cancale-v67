// ── src/aujourdhui/Branche.jsx — « Aujourd'hui » chargé à la demande AVEC son modèle (19 nov.) ──
// Le modèle (src/aujourdhui/modele.js, pur) et l'écran natif (src/natif/ecrans/Aujourdhui.jsx, ses composants et leur CSS)
// partent dans le MÊME morceau, chargé quand l'écran s'affiche : le budget de démarrage (scripts/budget-vitesse.json)
// reste tenu. L'app (src/App.jsx) passe ses sources et ses outils ; une prop qui est une FONCTION reçoit le modèle `Mo`
// et rend la valeur. Aucune règle ici : on relie les propriétaires, on ne calcule rien de neuf.
import React from 'react';
import Aujourdhui from '../natif/ecrans/Aujourdhui.jsx';
import EnDirect from '../extension/EnDirect.jsx';
import { activiteApp } from '../App.jsx';   // (1er janv. 2027) « En direct » : les AUTRES ordinateurs (celui-ci a déjà sa carte)
import TeteDroite from './TeteDroite.jsx';
import { useRienLu, useGesteRienLu } from '../rienLu.js';   // (24 déc., nouvel-utilisateur)   // (22 nov. soir) la droite de l'en-tête à l'ordinateur
import LigneOrdinateur from '../aDistance/LigneOrdinateur.jsx';   // (22 nov., ext. 5.436) « Ton ordinateur · allumé · N comptes » ⇒ Mes comptes   // (21 nov., ext. 5.428) « En direct »
import LigneLectureAncienne from './LigneLectureAncienne.jsx';
import LigneAVerifier from '../coherence/LigneAVerifier.jsx';   // (11 déc., lot coherence-donnees)
import { FAMILLES as FAMILLES_COHERENCE } from '../coherence/invariants.js';
import { AlerteGroupee } from './AlertesGroupees.jsx';   // (30 nov.) les alertes d'Aujourd'hui en une ligne   // (27 nov.) « Vestiaire pas lu depuis 5 jours », une fois
import { poserIcone, iconePosee } from '../natif/index.js';   // les glyphes des composants = les tracés de l'app (posés ici : le morceau natif part à la demande)
import { beneficeBrutFenetre, chiffresAujourdhui, statsPeriodes, dernieresVentes, alerteDuJour, courbe30, courbeMois, joursSemaine, pointFenetre, bornesFenetre, chiffresFenetre, parCompteEtSite, vrmDuJour, capteDuJour, releveParPeriode } from './modele.js';
import { sansMontantSemaine } from './parSite.js';   // (29 déc., semaine-site) une ligne « à vérifier » n'est pas une vente
import { useCalculsVite } from '../abonnement/calculsVite.js';   // (31 déc.) les sommes suivent l'offre
import { useCartes } from './cartes.js';
import { fusionner } from '../capteNotif/arrivee.js';
import { useLectures, lignesReleve } from './lectures.js';   // (21 nov.) partagées avec Statistiques
import { progressionObjectif, joursRestantsMois, lireSaisieObjectif, objectifAEnregistrer, resteObjectif, resteEnVentes } from '../objectifMois.js';
import { raisonCourte, bornesPeriode } from '../design/carteChiffres.js';
import { localeCourante } from '../i18n/index.js';
import { delaisPar, margesPar } from '../statsVentes.js';
import { previsionMois } from '../previsionMois.js';
import { lireValeurStock } from '../coutVente.js';
import { lireStockValeur, EVT_STOCK_VALEUR } from '../stockValeurAffiche.js';
import { lireVuesFavoris, EVT_VUES_FAVORIS } from '../vuesFavoris.js';
import { lirePriorite, rangeeAujourdhui, EVT_REPUB_PRIORITE } from '../republierPriorite.js';   // (21 nov., prio-recherche)
// (9 déc., lot mode-vacances) le jour du retour : « Je suis rentré » — chargé seulement pendant un séjour parti.
import RappelSiParti from '../vacances/RappelSiParti.jsx';
import { lazySur } from '../chargementSur.js';
// (22 déc., bilan-vacances) « Ton bilan de {mois} », une fois par mois : chargé SEULEMENT du 1er au 10 (budget de vitesse) ;
// la règle (src/bilanMoisPartage.js `bilanAProposer`) décide ensuite.
const RappelBilanMois = lazySur(() => import('../natif/RappelBilanMois.jsx'));
const jourRappelBilan = () => new Date().getDate() <= 10;
import CalendrierSemaine from '../calendrierSemaine/CalendrierSemaine.jsx';   // (23 nov., lot calendrier-semaine) les 7 prochains jours des colis

const SEL_TOUT = { site: 'toutes', compte: null, periode: null };
const JOUR = 86400000;

// Les cartes en plus, à partir de la question au propriétaire (`valeurSel`) — aucune règle neuve.
function cartesEnPlus({ valeurSel, objectif: O, live, maintenant, regles, beneficeMois }, { releve, extras, outils, onNav }) {
  // JOUR · SEMAINE · MOIS (19 nov., « plus de stats […] le CA, le bénéfice ») : les mêmes `valeurChiffre` ; la période
  // d'avant coupée au MÊME moment (les règles de période de la carte des chiffres, `regles`).
  const precedente = (p) => {
    const de = p === 'jour' ? new Date(new Date(maintenant).setHours(0, 0, 0, 0)) : regles.debutPeriode(maintenant, p);
    const avant = p === 'jour' ? new Date(de.getFullYear(), de.getMonth(), de.getDate() - 1) : regles.decalerPeriode(de, p, -1);
    return { de: avant.getTime(), a: Math.min(de.getTime(), avant.getTime() + (maintenant - de.getTime())), label: '' };
  };
  const stats = statsPeriodes({ valeur: (id, p) => valeurSel(id, p, SEL_TOUT), precedente, raisonCourte, beneficeMois });
  const moisAvant = new Date(new Date(maintenant).getFullYear(), new Date(maintenant).getMonth() - 1, 1).toLocaleDateString(localeCourante(), { month: 'long' });
  // Toucher un chiffre ouvre Argent sur la période (le graphique du CA retient `vrm_compta_periode` : semaine ou mois).
  const ouvrirPeriode = (p) => { try { localStorage.setItem('vrm_compta_periode', p === 'mois' ? 'mois' : 'semaine'); } catch (_) {} if (onNav) onNav('compta'); };
  // (7 déc., jour-ventes) `duMois` : les jours du 1er à aujourd'hui, tous (le 31, le 1er tombait hors des 30 jours).
  const courbe = { jours: courbe30({ valeur: (id, p) => valeurSel(id, p, SEL_TOUT), maintenant }), duMois: courbeMois({ valeur: (id, p) => valeurSel(id, p, SEL_TOUT), maintenant }) };
  // (22 nov., style-clarte — le tableau de bord) LES FENÊTRES 7 ET 30 JOURS du graphique : chaque total DEMANDÉ au propriétaire
  // (`valeurSel` sur { de, a }), jamais une somme des barres ; la fenêtre d'avant (même longueur) pour l'écart nommé.
  // (22 nov. soir, maquettes de Julien) « Mois » : du 1er à maintenant, comparé au mois d'avant coupé au MÊME jour et à la même heure.
  const bornesFen = (jours) => bornesFenetre(jours, maintenant);
  const fen = (jours) => {
    const { p, pa } = bornesFen(jours);
    return chiffresFenetre({ V: valeurSel('vendu', p, SEL_TOUT), N: valeurSel('ventes', p, SEL_TOUT), Bb: valeurSel('brut', p, SEL_TOUT), A: valeurSel('vendu', pa, SEL_TOUT), raisonCourte });
  };
  // (24 déc., semaine-alignee) La courbe sous « Vendu cette semaine » : lundi → dimanche, à partir du lundi DU CHIFFRE
  // (`regles.debutPeriode`, la règle que `precedente` et `statsPeriodes` lisent) — une seule règle de semaine.
  courbe.semaine = joursSemaine({ valeur: (id, p) => valeurSel(id, p, SEL_TOUT), debut: regles.debutPeriode(maintenant, 'semaine').getTime(), maintenant });
  courbe.fenetres = { 7: fen(7), 30: fen(30), mois: fen('mois') };
  courbe.joursMois = new Date(maintenant).getDate();   // le nombre de jours du mois écoulés (la fenêtre « Mois » du graphique)
  // REÇU CE MOIS (la règle d'Argent : date de VERSEMENT, `recu`) — pour le pied du héros ; pas su ⇒ « — ».
  { const R = valeurSel('recu', null, SEL_TOUT) || {}; courbe.recu = { valeur: R.valeur == null ? null : R.valeur, partiel: !!R.partiel }; }
  // PAR SITE (la répartition du graphique) : le vendu de chaque site DEMANDÉ au propriétaire avec sa sélection { site }.
  // (29 déc., revue) Un site PAS LU (nommé dans `venduManque`, la règle de `ventesParSite`) reste dans la liste avec « — » (v null),
  // à la fin : jamais une répartition « Vinted 80 % · Leboncoin 20 % » présentée complète alors qu'eBay n'est pas lu.
  courbe.parSite = (() => {
    const out = {};
    const pasLus = new Set(live && Array.isArray(live.venduManque) ? live.venduManque.map(String) : []);
    const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
    const autres = new Set(['Leboncoin', 'eBay', 'Vestiaire']);
    const siteManque = (site) => pasLus.has(NOMS[site]) || (site === 'vinted' && [...pasLus].some((x) => !autres.has(x)));
    for (const jours of [7, 30, 'mois']) {
      const { p } = bornesFen(jours);
      out[jours] = ['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((site) => {
        const V = valeurSel('vendu', p, { site, compte: null, periode: null }) || {}, N = valeurSel('ventes', p, { site, compte: null, periode: null }) || {};
        return { site, v: V.valeur == null ? null : V.valeur, vp: !!V.partiel || (V.valeur != null && siteManque(site)), n: N.valeur == null ? null : N.valeur, pasLu: V.valeur == null && siteManque(site) };
      }).filter((x) => (x.v || 0) > 0 || x.pasLu).sort((a, b) => (a.v == null) - (b.v == null) || (b.v || 0) - (a.v || 0));
    }
    return out;
  })();
  // (14 déc., Julien : « fais plutôt graphique en bâton ») LES SEMAINES ET LES MOIS PASSÉS des bâtons de Ma journée : le vendu (et le
  // bénéfice brut) de chaque semaine (lundi → lundi) et de chaque mois du calendrier, CLOS, DEMANDÉ au propriétaire (`valeurSel` sur { de, a },
  // les règles de période de la carte des chiffres, `regles`) — jamais une somme des barres ni un chiffre inventé ; pas su ⇒ null.
  // La période en cours n'est PAS ici : son bâton est le CA de la case (`stats[p].vendu`, la même source, src/natif/ecrans/IndicateursJournee.jsx).
  courbe.passees = (() => { try {
    const out = {};
    for (const [p, n] of [['semaine', 7], ['mois', 5]]) {
      const debut = regles.debutPeriode(maintenant, p);
      out[p] = [];
      for (let k = n; k >= 1; k--) {
        const de = regles.decalerPeriode(debut, p, -k), a = regles.decalerPeriode(debut, p, -k + 1);
        // le vendu ET le bénéfice brut de la fenêtre, par la règle de la courbe des jours (`pointFenetre`, src/aujourdhui/modele.js).
        out[p].push({ de: de.getTime(), ...pointFenetre((id, q) => valeurSel(id, q, SEL_TOUT), { de: de.getTime(), a: a.getTime(), label: '' }) });
      }
    }
    return out;
  } catch (_) { return null; } })();
  const lignesV = live && Array.isArray(live.venduLignes) ? live.venduLignes : (live ? null : undefined);
  const comptes = parCompteEtSite({ lignes: lignesV || null, valeur: valeurSel });
  // (19 déc., revue-logique) CE QUI N'EST PAS LU, porté avec les lignes : « Ventes de la semaine par site » dit « — » pour un
  // site pas lu (src/aujourdhui/parSite.js), jamais « 0 ».
  // Et les ventes de la semaine SANS montant lu (`venduNonComptees`, datées) : une vente reste une vente, elle compte dans le
  // nombre de SON site (le héros les dit « +N sans montant ») ; sans elles, une vente eBay au montant pas lu faisait « eBay 0 ».
  if (comptes) {
    comptes.manque = live && Array.isArray(live.venduManque) ? live.venduManque : null; comptes.enAttente = !!(live && live.venduEnAttente);
    try { const de = regles.debutPeriode(maintenant, 'semaine').getTime(); comptes.sansMontant = sansMontantSemaine(live && Array.isArray(live.venduNonComptees) ? live.venduNonComptees : [], de, maintenant); } catch (_) { comptes.sansMontant = null; }   // (29 déc.) une ligne « à vérifier » n'est pas une vente
  }
  // L'objectif du mois (src/objectifMois.js).
  const type = O.mois ? O.mois.type : 'ca';
  // (23 nov., lot objectif-mois) `enregistrer(saisie, type)` : le TYPE est son choix (Vendu ou Bénéfice), le reste inchangé.
  const base = { type, cible: O.mois ? O.mois.valeur : null, jours: joursRestantsMois(maintenant).jours,
    enregistrer: (saisie, t = type) => { const v = lireSaisieObjectif(t, saisie); if (v == null) return false; const r = objectifAEnregistrer(O.brut, { type: t, valeur: v }, maintenant); if (!r) return false; O.poser(r); return true; },
    retirer: () => { const r = objectifAEnregistrer(O.brut, null, maintenant); if (r) O.poser(r); } };
  let objectif;
  if (!O.mois) objectif = { ...base, etat: 'aucun' };
  else {
    // (29 déc., revue Aujourd'hui) Un objectif BÉNÉFICE se lit sur la MÊME population que la case « Bénéfice · Mois » juste dessous
    // (`beneficeBrutFenetre` : finalisées + en cours, la décision du 14 déc. « UNE population partout ») — l'anneau disait 180 € (les
    // finalisées seules) au-dessus d'une case à 610 €. Le reste en ventes compte les ventes de CETTE population (k au prix connu, n).
    const bF = type === 'benefice' ? beneficeBrutFenetre(valeurSel('brut', 'mois', SEL_TOUT), valeurSel('ventes', 'mois', SEL_TOUT)) : null;
    const x0 = O.valeur(O.mois);
    const x = bF ? (bF.valeur != null ? { valeur: bF.valeur, partiel: !!bF.partiel, couverture: bF.couverture || '', manque: (x0 && x0.manque) || [], n: bF.n, nCout: bF.k }
      : { valeur: null, raison: x0 && x0.raison === 'encours' ? 'encours' : bF.raison || '' }) : x0;
    const prog = progressionObjectif(O.mois, x);
    objectif = !prog || prog.pct == null ? { ...base, etat: x && x.raison === 'encours' ? 'encours' : 'passu', raison: raisonCourte(x || {}) || '', valeur: null, pct: null }
      : { ...base, etat: 'lu', valeur: prog.valeur, pct: prog.pct, partiel: !!prog.partiel, atteint: !!prog.atteint,
        // (17 déc., objectif-mois-17dec) CE QUI MANQUE au total (sites ou comptes pas lus) : la ligne de couverture de l'anneau.
        manque: Array.isArray(prog.manque) ? [...new Set(prog.manque.filter(Boolean).map(String))] : [] };
    // (23 nov., lot objectif-mois) CE QUI RESTE, en € et en ventes moyennes (src/objectifMois.js `resteEnVentes`) :
    // la moyenne du MOIS, sur les ventes qui portent le chiffre — `nCout` (au prix d'achat connu) pour le bénéfice, le
    // nombre de ventes LU EN ENTIER pour le vendu ; les ventes sans prix d'achat sont NOMMÉES (`sansPrix`).
    if (objectif.etat === 'lu') {
      const r = resteObjectif(prog, maintenant);
      const N = type === 'benefice' ? x || {} : valeurSel('ventes', 'mois', SEL_TOUT) || {};
      const mois = type === 'benefice' ? { n: N.n, nCout: N.nCout } : { n: N.valeur != null && !N.partiel ? N.valeur : null };
      const rv = resteEnVentes(prog, mois, maintenant);
      objectif.reste = r && !r.atteint ? r.reste : null;
      objectif.resteAuPlus = !!(r && r.auPlus);
      objectif.ventesRestantes = rv && rv.ventes != null && !rv.atteint ? rv.ventes : null;
      objectif.ventesAuPlus = !!(rv && rv.auPlus);
      objectif.sansPrix = rv ? rv.sansPrix : 0;
    }
  }
  const v = (id, p = null) => valeurSel(id, p, SEL_TOUT) || {};
  // STOCK EN LIGNE : le nombre en ligne (`enligne`), la valeur au prix d'achat publiée par Annonces (`lireValeurStock` :
  // « au moins … · sur N » quand des prix manquent).
  const EL = v('enligne');
  const VS = outils && outils.uid ? lireValeurStock(outils.uid()) : null;
  // (29 déc., revue Aujourd'hui) Un nombre en ligne PARTIEL (un compte pas lu, un site manquant : `valeurChiffre('enligne').partiel`)
  // n'est qu'un minimum : il le dit (« au moins », le manque nommé) et l'écoulement ne s'en sert pas (il serait gonflé).
  const stock = { enLigne: EL.valeur == null ? null : EL.valeur, enLignePartiel: EL.valeur != null && !!EL.partiel,
    manqueEnLigne: EL.valeur != null && EL.partiel && Array.isArray(EL.manque) ? EL.manque.filter(Boolean).map(String) : [],
    raisonEnLigne: EL.valeur == null ? raisonCourte(EL) : '',
    achat: VS && VS.centimes != null ? VS.centimes / 100 : null, achatPartiel: !!VS && (VS.partiel || Number(VS.nSans) > 0), achatN: VS ? VS.n : null, achatNPrix: VS ? VS.nPrix : null,
    raisonAchat: !VS ? 'annonces' : VS.centimes == null ? 'achats' : '' };
  // (29 déc., coutures-aujourdhui) La répartition PAR SITE du même nombre (la règle de tous les sites, `enLigneTousSites`, rendue avec lui) :
  // la rangée « En ligne » ouvre les annonces de CHAQUE site, jamais Annonces · Vinted pour un total de quatre sites.
  stock.enLigneParSite = EL.valeur != null && EL.parSite && typeof EL.parSite === 'object' ? EL.parSite : null;
  // (20 nov., « ce qui manque ») AU PRIX AFFICHÉ : la publication de l'écran Annonces (src/stockValeurAffiche.js) — une
  // paire comptée une fois, prix Vinted sinon le plus bas ; null = jamais publiée (« — · ouvre Annonces »).
  const VA = outils && outils.uid ? lireStockValeur(outils.uid()) : null;
  stock.affiche = VA ? { centimes: VA.centimes, n: VA.n, nPrix: VA.nPrix, auMoins: !!VA.partiel || VA.nPrix < VA.n } : null;
  // VUES ET FAVORIS : la publication de l'écran Annonces (src/vuesFavoris.js) ; null = jamais publiée.
  const vues = outils && outils.uid ? lireVuesFavoris(outils.uid()) : null;
  // LES CHIFFRES DU RELEVÉ par période (vitesse, marge, marques) — relevé pas lu ⇒ null.
  const bornes = (p) => { try { return bornesPeriode(p, regles, maintenant); } catch (_) { return null; } };
  const lignesR = releve === undefined ? undefined : lignesReleve(releve, extras, outils && outils.enLigne);
  const parPeriode = lignesR ? releveParPeriode({ lignes: lignesR, bornes, delaisPar, margesPar }) : (lignesR === undefined ? undefined : null);
  // Taux d'écoulement 30 j : les ventes des 30 derniers jours ÷ les annonces en ligne (présentation de deux chiffres lus).
  const V30 = v('ventes', { de: maintenant - 30 * JOUR, a: maintenant + 1, label: '' });
  const ecoulement = V30.valeur != null && !V30.partiel && !EL.partiel && EL.valeur > 0 ? { pct: Math.round((V30.valeur / EL.valeur) * 100), ventes: V30.valeur, enLigne: EL.valeur } : null;
  // PRÉVISION DU MOIS : la règle d'Argent (src/previsionMois.js), fourchette comprise.
  const prevision = previsionMois({ vendu: lignesV, manque: live && live.venduManque, nonComptees: live && live.venduNonComptees, releve: Array.isArray(releve) ? releve : null, maintenant });
  const dorment = v('dorment');
  const avenir = v('attente');
  return { chiffresPlus: { stats, moisAvant, ouvrirPeriode }, courbe, comptes, objectif, stats2: { stock, vues, parPeriode, ecoulement, prevision,
    dorment: { valeur: dorment.valeur == null ? null : dorment.valeur, partiel: !!dorment.partiel, raison: dorment.valeur == null ? raisonCourte(dorment) : '' },
    avenir: { valeur: avenir.valeur == null ? null : avenir.valeur, partiel: !!avenir.partiel, raison: avenir.valeur == null ? raisonCourte(avenir) : '' } } };
}

const Mo = Object.freeze({ chiffresAujourdhui, statsPeriodes, dernieresVentes, alerteDuJour, courbe30, courbeMois, bornesFenetre, chiffresFenetre, parCompteEtSite, vrmDuJour, capteDuJour, fusionner });

export default function AujourdhuiBranche({ calculer = null, alerte = null, ventes = null, outils = null, ...reste }) {
  if (reste.Icon && !iconePosee()) poserIcone(reste.Icon);
  const cartes = useCartes(outils);
  const calculs = useCalculsVite();   // true · false (hors offre) · undefined (l'offre arrive) · null (pas su)
  // Une publication neuve d'Annonces (valeur au prix affiché, vues et favoris) redessine la carte, sans relire.
  const [nPublie, publie] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { window.addEventListener(EVT_STOCK_VALEUR, publie); window.addEventListener(EVT_VUES_FAVORIS, publie); window.addEventListener(EVT_REPUB_PRIORITE, publie);
    return () => { window.removeEventListener(EVT_STOCK_VALEUR, publie); window.removeEventListener(EVT_VUES_FAVORIS, publie); window.removeEventListener(EVT_REPUB_PRIORITE, publie); }; }, []);
  // (29 déc., revue Aujourd'hui) Ni le journal de VRM ni le journal capté : l'écran v4 ne les montre pas (la grille qui les lisait n'est
  // plus jamais rendue, src/natif/ecrans/Aujourdhui.jsx) — 10 visites faisaient 10 appels serveur et 10 lectures paginées pour rien.
  const L = useLectures(outils, { avecCapte: false, avecJournal: false });
  const [semaine, setSemaine] = React.useState(false);
  // (24 déc., nouvel-utilisateur) Rien de lu (PROUVÉ, src/rienLu.js) : l'écran pose l'état vide et LE premier geste.
  const rienLu = useRienLu();
  const gesteRienLu = useGesteRienLu(reste.onNav || null);
  let plus = {};
  try { plus = typeof calculer === 'function' ? (calculer(Mo) || {}) : {}; } catch (_) { plus = {}; /* pas su ⇒ l'écran dit « — » */ }
  // ⚠️ (31 déc., Julien : « voir comme Gratuit : je vois mon chiffre d'affaires, mes bénéfices ») HORS OFFRE, AUCUNE SOMME N'EST CALCULÉE
  // NI PASSÉE à l'écran (jamais un flou posé sur le vrai chiffre) : reste le détail (annonces en ligne, colis, chaque vente).
  if (calculs !== true) {
    let enLigne = null;
    try { const E = plus.plus && plus.plus.valeurSel ? plus.plus.valeurSel('enligne', null, SEL_TOUT) : null; enLigne = E && E.valeur != null ? E.valeur : null; } catch (_) { enLigne = null; }
    const c = plus.chiffres || {};
    plus = { chiffres: { etat: calculs === undefined ? 'encours' : calculs === false ? 'ferme' : 'passu', montant: c.montant, mois: c.mois }, courbe: null, comptes: null, objectif: null, aVenir: null, stats2: { stock: { enLigne } } };
  }
  // (29 déc., revue « vitesse ») LES CARTES EN PLUS ne se recalculent que si LEURS sources changent : ~300 demandes au propriétaire
  // (chacune parcourt toutes les ventes) refaites à CHAQUE rendu du grand écran parent pendant le chargement. La clé : les sources
  // de la carte (`cle`, stables, posées par l'appelant), la coque, le relevé, les publications d'Annonces et la MINUTE.
  // Sans `cle` (un autre appelant), rien n'est gardé : le calcul de toujours.
  const memoE = React.useRef(null);
  const navRef = React.useRef(null); navRef.current = reste.onNav || null;   // la navigation du jour, jamais une ancienne gardée
  const navStable = React.useCallback((...a) => (navRef.current ? navRef.current(...a) : undefined), []);
  if (plus.plus) { try { const P = plus.plus;
    const cle = Array.isArray(P.cle) ? [...P.cle, P.live, L.releve, L.extras, nPublie, Math.floor(Number(P.maintenant) / 60000), !!reste.onNav, outils] : null;
    const m = memoE.current;
    const E = cle && m && m.cle.length === cle.length && m.cle.every((x, i) => x === cle[i]) ? m.E
      : cartesEnPlus(P, { releve: L.releve, extras: L.extras, outils, onNav: reste.onNav ? navStable : null });
    if (cle) memoE.current = { cle, E };
    plus = { ...plus, ...E, chiffres: { ...(plus.chiffres || {}), ...E.chiffresPlus } }; delete plus.chiffresPlus; } catch (_) { /* pas su ⇒ les cartes disent « — » */ } delete plus.plus; }
  const a = typeof alerte === 'function' ? alerte(Mo) : alerte;
  const v = typeof ventes === 'function' ? ventes(Mo) : ventes;
  const lu = (f) => { try { return typeof f === 'function' ? f(Mo) : (f === undefined ? null : f); } catch (_) { return null; } };
  const maintenant = Date.now();
  const capte = L.capte === undefined || !outils ? undefined : L.capte ? lu(() => Mo.capteDuJour(Mo.fusionner(L.capte), maintenant)) : null;
  const vrm = L.journal === undefined || !outils ? undefined : lu(() => Mo.vrmDuJour(L.journal, maintenant));
  // (30 nov., décision de Julien « ok fais tout ») L'ordinateur et la lecture ancienne vont dans la feuille « N choses à régler »
  // (src/aujourdhui/AlertesGroupees.jsx) : plus une ligne qui paraît puis disparaît au-dessus des cartes.
  return <><AlerteGroupee cle="ordinateur"><LigneOrdinateur onNav={reste.onNav} Icon={reste.Icon}/></AlerteGroupee><AlerteGroupee cle="lecture-ancienne"><LigneLectureAncienne Icon={reste.Icon}/></AlerteGroupee>
    {/* (11 déc., lot coherence-donnees) Des données qui se contredisent : UNE ligne « N données à vérifier » dans la même feuille. */}
    <AlerteGroupee cle="coherence"><LigneAVerifier famille={FAMILLES_COHERENCE} Icon={reste.Icon}/></AlerteGroupee>
    <RappelSiParti load={outils && outils.load} onOuvrir={reste.onReglage || null} Icon={reste.Icon}/>
    <Aujourdhui {...reste} {...plus} calculs={calculs} porteMonnaie={calculs === true || reste.porteMonnaie === false ? reste.porteMonnaie : calculs === undefined ? undefined : null} rienLu={rienLu} gesteRienLu={gesteRienLu} suggestion={jourRappelBilan() && calculs === true && reste.onNav ? <>{reste.suggestion || null}<React.Suspense fallback={null}><RappelBilanMois onNav={reste.onNav} Icon={reste.Icon}/></React.Suspense></> : (reste.suggestion || null)} semaine={outils && typeof outils.load === 'function' ? { ouvrir: () => setSemaine(true) } : null} teteDroite={reste.Icon ? <TeteDroite Icon={reste.Icon}/> : null} enDirect={<><EnDirect lieu="journee"/>{activiteApp('journee')}</>} ligneOrdi={null} ligneLecture={null} alerte={a} ventes={v} capte={capte} vrm={vrm} cartes={cartes}
    onDorment={outils && outils.vue ? () => { outils.vue('dorment'); if (reste.onNav) reste.onNav('cat_annonces'); } : null}
    aRepublier={(() => { const r = outils && outils.uid ? rangeeAujourdhui(lirePriorite(outils.uid())) : null;
      return r && outils.vue ? { ...r, ouvrir: () => { outils.vue('arepublier'); try { window.dispatchEvent(new CustomEvent('vrm:vue', { detail: 'arepublier' })); } catch (_) {} if (reste.onNav) reste.onNav('cat_annonces'); } } : null; })()}
    onAVenir={outils && outils.aVenir ? () => outils.aVenir() : null}/>
    {semaine ? <CalendrierSemaine onFermer={() => setSemaine(false)} load={outils.load} onNav={reste.onNav} Icon={reste.Icon}/> : null}</>;
}
