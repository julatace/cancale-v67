// ════════════════════════════════════════════════════════════════════════════
//  AUJOURD'HUI — « VRM natif » (docs/design/NATIF.md §4), 19 nov. Décisions de Julien, mot pour mot :
//    « le visuel de l'app doit être absolument parfait » ; « tout ça ne sert à rien, ça doit être rangé dans les
//    onglets dédiés justement à ça […] il y a d'autres choses plus intéressantes pour cet onglet » ; « l'outil doit
//    être pratique, pas chiant » ; « je veux quelque chose de drastique, nouveau, totalement différent ».
//  ⇒ PAS DE LISTE « À FAIRE » ICI : ses groupes sont PUBLIÉS (src/designV2/aRegler.js) et se lisent en tête de LEUR
//    onglet (« À régler »). Ne pas la remettre sur cet écran.
//  De haut en bas — ce qu'il regarde chaque matin, rien qui le gronde :
//    1+2. LES CHIFFRES (19 nov., « plus de stats […] le CA, le bénéfice ») : Jour · Semaine · Mois — le CA vendu en grand
//       et son écart nommé avec la période d'avant, puis Bénéfice · Ventes · Panier moyen (« — » si pas su, jamais 0) ;
//    3. « À envoyer » : le nombre, des vignettes nettes (chacune SA plaque, « +N » pour le reste) ; LE plein
//       « Imprimer N bordereaux » est celui de la page (collé en bas) ;
//    4. « À retirer » : le point sur une ligne, le code en grand ;
//    5. « Dernières ventes » (5). (« Argent à venir », « Reçu », les 7 barres : dans Argent.)
//  Au plus UNE alerte (une date limite LUE qui tombe aujourd'hui ou demain), dite DANS le groupe qu'elle concerne.
//  Écran natif : il COMPOSE les composants de src/natif/ — ni style en ligne, ni classe de mise en page, ni couleur.
//  AUCUNE règle ici : tout arrive calculé (src/aujourdhui/modele.js, les cartes de Ma journée dans src/App.jsx).
// ════════════════════════════════════════════════════════════════════════════
import { formatRelatif } from '../../formatRelatif.js';
import { AnneauDelai } from '../AnneauDelai.jsx';   // (21 déc.) le délai d'envoi : l'anneau qui se remplit, comme Ventes
import { DELAI_EXPEDITION_J } from '../../../api/_lib/limite-envoi.js';
import React from 'react';
import { useBaseKO } from '../../baseJoignable.js';
import { PlaceRobot } from '../../robot/ici.jsx';   // (11 déc., robot-conseiller) la ligne du robot sous le titre
import { Anneau, TuilePaire, CaseInventaire, useArrive } from '../Jeu.jsx';   // (24 nov., visuel-jeu) l'anneau des colis prêts, les ventes en tuiles
import { LogoSite } from '../LogoSite.jsx';   // (20 nov. soir) le logo du site de chaque colis
const NOM_SITE_VUES = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
import { EtapesVide } from '../../premiersPas/VideAccompagne.jsx';   // (31 déc., revue) les étapes d'un compte neuf
import { tr, nombre, localeCourante } from '../../i18n/index.js';
import { texteGesteRienLu } from '../../rienLu.js';   // (24 déc., nouveau-client) les mots/l'icône du geste « rien lu » (eBay compris)
import { PileLot, ListeArticlesLot } from '../ArticlesLot.jsx';   // (30 déc., v18-lotapp) une vente en lot, ses articles
import { Pourquoi, Actions, Glyphe, Page, Groupe, Rangee, Vignette, Plaque, Bouton, BoutonIcone, Vide, Segmente, Colonnes, Colonne, Carte, Tuiles, Tuile, TuileUne, Pastille, Faits, Fait, Feuille, Courbe, Progression, Champ, ListeOrdonnee, Editable, Toast, useOrdinateur, GrapheJours, Etincelle, Repartition, Heros, ActionsRondes, CasesChiffres, LienEntete } from '../index.js';
import { CARTES_AUJOURDHUI, CARTES_DEFAUT, cartesChoisies } from '../../aujourdhui/modele.js';
import { lignesCeMatin } from '../../aujourdhui/ceMatin.js';
import { uneDuJour } from '../../aujourdhui/une.js';   // (1er déc., lot une) le seul grand chiffre du jour   // (27 nov., lot scan-ce-matin) l'ordre de « Ce matin »
import { publierARegler } from '../../designV2/aRegler.js';
import { numsPhotoDouble } from './photoDoubleTexte.js';
import { libelleImprimer } from '../../lotSelection.js';   // (17 déc., D5) « Imprimer 4 bordereaux · dont 1 retour » : la règle du 17 nov.   // (22 nov.) « N°142 et N°157 »
import { PlaceGardee, placeConnue } from '../PlaceGardee.jsx';   // (25 nov.) « Par site » : la place de la dernière fois
import { MQ_ORDINATEUR } from '../../coque.js';   // (11 déc.) la coque de l'ordinateur dès 744/768 px (iPad compris)
import { LigneAlertes } from '../../aujourdhui/AlertesGroupees.jsx';   // (1er déc., lot debutant-1) « N choses à régler » SOUS le titre à l'ordinateur
import { GuichetDepot } from '../GuichetDepot.jsx';   // statique exprès : la feuille doit s'ouvrir HORS LIGNE au dépôt (un morceau à charger pourrait manquer)   // (9 déc., envois sans impression) le QR de dépôt, en grand
import './journee.css';   // (21 nov.) « Colis » à hauteur fixe
import { texteCommun, PointDit } from '../texteCommun.jsx';
import { GrandChiffre, CourbeSept, BoutonBlanc, DuoCases, Lab, PhotosQuatre, VideV4, SilhouetteV4, VignetteVenteV4 } from '../v4.jsx';   // (17 déc.) la vignette d'une vente : partagée avec l'onglet d'un site
import { LigneAlerte } from '../v3.jsx';
import { AvertAnnulation } from '../../ventes/AnnulationNotes.jsx';   // (17 déc., lot-annule)
// (17 déc., lot-annule) « Vendu cette semaine » part du lundi 0 h (la règle `debutPeriode` d'App.jsx) : l'avertissement aussi.
const debutSemaineLocale = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
import IndicateursPeriodes from './IndicateursJournee.jsx';   // (13 déc.) jour · semaine · mois, à l'ordinateur aussi
import { indicateursPeriodes, seriesBatons, indicateursEnLecture } from '../../aujourdhui/indicateurs.js';
import { useAucunCompte } from '../../aucunCompte.js';
import { lazySur } from '../../chargementSur.js';
import { ouvrirPreparerPhotos } from '../../enAttente/preparer.js';   // (23 déc., créer-une-annonce)
import { horsLigneActif, suivreHorsLigne } from '../../porteHorsLigne.js';   // (17 déc., hors-ligne-pareil) hors ligne : « — » tout de suite
import { demanderRepliArgent } from '../../argentRepli.js';   // (13 déc., n° 15) le porte-monnaie d'Argent s'ouvre depuis ses cases
// (11 déc., urgence ventes) « Ventes de … lues le … · ouvre Mes ventes » sous « Dernières ventes » : chargée seulement s'il y a à dire.
const ZoneRobot = lazySur(() => import('../../robot/assistant/ZoneRobot.jsx'), { raison: 'fond' });   // (22 déc., robot-ia) la zone du robot
const NoteVentesPasRelues = lazySur(() => import('../../ventes/NoteVentesPasRelues.jsx'));
const AujourdhuiV4Plus = lazySur(() => import('./AujourdhuiV4Plus.jsx'), { raison: 'fond' });   // (9 déc.) Ce mois, bénéfice, par site, la liste   // (9 déc.) la maquette v4 au téléphone   // (7 déc., telephone-moins-texte) la même échéance UNE fois
const AchatsJournee = lazySur(() => import('./AchatsJournee.jsx'), { raison: 'fond' });   // (15 déc. soir) la section « Achats » (coefficient, coût moyen, marques)
import { lireMontantPublie, texteMontant } from '../../ventes/montantAExpedier.js';
import { formaterMontantEbay } from '../../montantsEbay.js';   // (29 déc., revue) une vente eBay en £ / $ dite dans SA devise, comme Ventes   // (17 déc.) le chiffre d'affaires à expédier
import { ouvrirOffres } from '../../abonnement/ouvrirOffres.js';
import { OFFRE_CIBLE_CALCULS } from '../../abonnement/calculsOffre.js';
import { cleNomOffre } from '../../abonnement/offresInclus.js';
import { Cadenas } from '../../abonnement/Cadenas.jsx';
import { ChiffreFerme } from '../../abonnement/ChiffreFerme.jsx';
import { ChiffresFermesJournee, AvecOffreJournee } from './ChiffresFermesJournee.jsx';   // (31 déc.) les sommes hors offre
import { publicationColisFraiche } from '../../design/carteChiffres.js';
import { PlaceAchats } from './AchatsJourneePlace.jsx';   // sa place, tenue avant l'arrivée (rien ne saute)
import { allerVentesSite, cleDeSite } from '../../aujourdhui/parSite.js';   // (29 déc., coutures-aujourdhui) un compte ouvre les ventes de SON site
import { estBientotIci } from '../../plateformesOuvertesApp.js';
import { plateformeCachee } from '../../plateformesVisibles.js';
// Le morceau ne se charge que si la question PEUT se poser (aucun N° au pool, aucune réponse rangée) : un vendeur qui numérote déjà ne le charge jamais.
const departPossible = () => { try { const p = JSON.parse(localStorage.getItem('vinted_used_numeros') || '[]'); const d = JSON.parse(localStorage.getItem('vrm_etiquetage_depart') || 'null'); return !(Array.isArray(p) && p.length) && !(d && d.choix); } catch (_) { return false; } };
const DepartEtiquetage = lazySur(() => import('../../accueilReste/AccueilReste.jsx').then((m) => ({ default: m.DepartEtiquetageJournee })));   // (24 déc.) le départ de l'étiquetage   // sa place, tenue avant l'arrivée (rien ne saute)

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
// « 1 107 € » ⇒ [« 1 107 », « € »] : l'unité est posée à côté du chiffre par <Affiche>.
// (17 déc., capture de Julien : « En attente » et « Disponible » restés sur « ••• », pris pour un chargement bloqué) L'ŒIL « Cacher les
// montants » allumé (`vrm_montants_caches`, propre à l'appareil) se DIT à côté du grand chiffre : « Montants cachés ✕ », un toucher
// l'éteint (App.jsx `poserMontants`, par l'événement `vrm:montants-eteindre`). Éteint : rien. Banc : aujourdhui-reel (M2).
const montantsCachesIci = () => { try { const v = localStorage.getItem('vrm_montants_caches'); return v === '1' || v === 'true'; } catch (_) { return false; } };
function useMontantsCachesIci() {
  const [on, setOn] = React.useState(montantsCachesIci);
  React.useEffect(() => { const f = (e) => setOn(e && e.detail != null ? !!e.detail : montantsCachesIci()); window.addEventListener('vrm:montants', f); return () => window.removeEventListener('vrm:montants', f); }, []);
  return on;
}
function PastilleMontants({ Icon }) {
  const on = useMontantsCachesIci();
  if (!on) return null;
  return (
    <button type="button" className="n-v4-pastille-montants" data-pastille-montants="" data-stream-libre="" data-montant-visible=""
      aria-label={tr('montants.quitter')} title={tr('montants.quitter')} onClick={() => { try { window.dispatchEvent(new Event('vrm:montants-eteindre')); } catch (_) {} }}>
      {Icon ? <Icon name="eyeOff" size={15}/> : null}
      <span>{tr('montants.pastille')}</span>
      {Icon ? <Icon name="close" size={14}/> : null}
    </button>
  );
}
const coupe = (t) => { const m = /^(.*?)[\s  ]*€$/.exec(String(t)); return m ? [m[1], '€'] : [String(t), '']; };
// (25 nov., moins de texte) Un montant « au moins » en forme courte : « ≥ 1 234 € » à l'œil, « au moins 1 234 € » au lecteur
// d'écran (CLAUDE.md §5 : un total incomplet DIT qu'il est incomplet — le signe le dit, sans couper le chiffre à 390 px).
// (17 déc., finitions — Julien : « fais pas le inférieur ou égal ») CE QUI MANQUE à un total partiel, nommé en peu de mots :
// les ventes au montant pas lu, les comptes et les sites pas lus, sinon « lecture en cours ». Jamais un signe devant la somme.
export function texteManque(m) {
  if (!m) return tr('v4ns.partiel');
  const pasLus = (m.pasLus || []).filter((x) => x && x !== 'lecture en cours');
  const attente = !!m.attente || (m.pasLus || []).includes('lecture en cours');
  const out = [];
  // Des NOMBRES, pas des noms : la ligne tient sur 390 px même avec un long pseudo (« second_compte… » était coupé) ; les noms
  // sont sur l'écran du compte. Un site pas lu (Leboncoin, eBay, Vestiaire) se compte à part d'un compte Vinted.
  const SITES = ['Leboncoin', 'eBay', 'Vestiaire'];
  const sites = pasLus.filter((x) => SITES.includes(x)).length, comptes = pasLus.length - sites;
  if (m.sansMontant > 0) out.push(tr('v4.manque.sansMontant', { n: m.sansMontant }));
  if (comptes > 0) out.push(tr('v4.manque.pasLus', { n: comptes }));
  if (sites > 0) out.push(tr('v4.manque.sitesPasLus', { n: sites }));
  if (!out.length && attente) out.push(tr('v4.manque.lecture'));
  return out.length ? out.join(' · ') : tr('v4ns.partiel');
}
// (17 déc., revue « 2 comptes pas lus ») Sous « Pourquoi ? » : les comptes et les sites qui manquent au total, NOMMÉS, et le geste.
// La ligne du héros dit seulement « il manque 2 comptes » (six mots au plus, CLAUDE.md §7). Rien à nommer ⇒ rien.
export function nomsManque(m) {
  return m ? (m.pasLus || []).filter((x) => x && x !== 'lecture en cours').map(String) : [];
}
export const auMoinsCourt = (texte) => <><span aria-hidden="true">{'≥ '}</span><span className="n-lu-seul">{tr('journee.moins') + ' '}</span>{texte}</>;
// « il y a 3 h » dans la langue (Intl) ; pas de date ⇒ rien.


export function ilYaCourt(ts, maintenant = Date.now()) {
  if (!Number.isFinite(Number(ts))) return '';
  const min = Math.max(0, Math.round((maintenant - Number(ts)) / 60000));
  try {
    const f = formatRelatif(localeCourante(), { numeric: 'always', style: 'short' });
    if (min < 60) return f.format(-Math.max(1, min), 'minute');
    if (min < 24 * 60 && new Date(Number(ts)).toDateString() === new Date(maintenant).toDateString()) return f.format(-Math.round(min / 60), 'hour');
    // (reprise, captures de Julien : « il y a 31 h ») Au-delà du jour même : en JOURS DU CALENDRIER (« hier », « il y a 3 j »).
    const j0 = new Date(maintenant); j0.setHours(0, 0, 0, 0); const j1 = new Date(Number(ts)); j1.setHours(0, 0, 0, 0);
    const j = Math.max(1, Math.round((j0 - j1) / 86400000));
    return formatRelatif(localeCourante(), { numeric: 'auto', style: 'short' }).format(-j, 'day');
  } catch (_) { return ''; }
}

// LES CHIFFRES (19 nov., Julien : « je veux peut-être plus de stats dans l'onglet Ma journée, par exemple le CA, le
// bénéfice etc. »). Un segmenté Jour · Semaine · Mois, puis : le CA vendu en grand (« au moins » si un prix n'est pas lu)
// et son écart NOMMÉ avec la période d'avant au même moment ; Bénéfice · Ventes · Panier moyen. Tout vient de
// `chiffres.stats` (src/aujourdhui/modele.js `statsPeriodes` : les mêmes `valeurChiffre` que l'écran Argent) ; un chiffre
// pas su = « — » et sa raison, jamais 0. Toucher un chiffre ouvre Argent sur la période.
// `chiffres` : { etat: 'encours' | 'passu' | 'lu', raison, stats: { jour|semaine|mois: { vendu, ventes, panier, benefice,
// ecart } }, mois: { nom }, moisAvant, montant, ouvrirPeriode(p) }.
// La boîte a la MÊME forme dans les trois états : rien ne bouge quand le chiffre arrive.
const PERIODES = ['jour', 'semaine', 'mois'];
// (21 nov., lot journee-stats) Ma journée montre Aujourd'hui · Ce mois ; la semaine et les fenêtres 7 · 30 · 90 j vivent dans Statistiques.
// (31 déc.) Une vente d'une plateforme cachée (30 déc. : « rien de visuellement présent ») reste dans la liste comme dans les totaux ; son site ne se
// nomme pas : ni logo, ni nom lu à voix haute.
const sansNomCache = (l) => (l && l.site && plateformeCachee(l.site) ? { ...l, site: '' } : l);
// (25 nov.) Les dernières ventes déjà montrées dans cette page (voir `lignesV`) : { proprio, lignes }.
let LIGNES_V_VUES = null;
// (9 déc., capture iPhone de Julien : 2 des 4 « Dernières ventes » en carrés gris vides) LA VIGNETTE D'UNE VENTE, v4 : la photo
// trouvée par identité (Comptabilite.jsx `dernieresJ`) ; sans photo, ou photo qui ne vient pas (cassée, perdue, en attente de
// l'extension), une vignette sobre : le N° de la paire, sinon l'initiale de sa marque, sinon celle du site — jamais un carré vide.
const PERIODES_JOURNEE = ['jour', 'mois'];
// « Mardi 25 novembre » : la date du jour, la majuscule en tête (maquettes de Julien).
const dateLongue = () => { const t = new Date().toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const NOTE = { aucune: 'v2.stats.aucune', partiel: 'v2.stats.pasTout' };
function Chiffres({ chiffres, p, setP, objectif = null, onSaisirPrix = null, onVentes = null, courbe = null, v3 = false, suit = null }) {
  if (suit && suit.f === 'mois') p = 'mois';   // (12 déc., P12) le bloc suit le graphique : « Mois » lit la tuile du mois
  // (22 nov., style-clarte) La forme des 7 derniers jours sous chaque chiffre qui en a une (vendu, ventes, bénéfice brut).
  const sept = courbe && Array.isArray(courbe.jours) ? courbe.jours.slice(-7) : null;
  // (8 déc., maquette v3 — « rien ne bouge ») Au téléphone, la place de la petite courbe est TENUE sous Vendu, Ventes et Brut
  // avant que la courbe soit lue (elle arrivait après et grandissait la rangée de 24 px).
  // (8 déc., maquette v3, revue du coordinateur) Au téléphone, PAS de courbe à droite : sous le chiffre, un TRAIT court, centré, sur
  // Vendu, Ventes et Brut (la maquette), à la place de la ligne du détail quand il n'y a rien à dire — même hauteur pour tous, dès la 1re image.
  const etincelle = (cle) => (v3 ? null : sept ? <Etincelle valeurs={sept.map((x) => x[cle])}/> : null);
  const trait = v3 ? <span className="n-v3-trait" aria-hidden="true"/> : '';
  const ouTrait = (d) => (d ? d : trait);
  const { etat = 'encours', raison = '', stats = null, mois = null, moisAvant = '', montant = (x) => String(x), ouvrirPeriode = null } = chiffres;
  const S = etat === 'lu' && stats ? stats[p] : null;
  const V = S ? S.vendu : null;
  const [n, u] = V && V.valeur != null ? coupe(montant(V.valeur)) : [null, ''];
  const quand = tr('v2.stats.vendus.' + p, { mois: mois && mois.nom ? mois.nom.toLowerCase() : '' });
  const libelle = etat === 'encours' ? tr('v2.jour.lecture') : !V || V.valeur == null ? (raison || (V && V.note) || tr('v2.jour.pasSu'))
    : (V.partiel ? tr('journee.moins') + ' · ' : '') + quand;
  const signe = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x) + ' %';
  const ecart = S && S.ecart != null ? tr('v2.stats.ecart.' + p, { s: signe(S.ecart), mois: moisAvant }) : '';
  const ouvrir = ouvrirPeriode ? () => ouvrirPeriode(p) : null;
  const note = (x) => (!x ? '' : NOTE[x.note] ? tr(NOTE[x.note]) : (x.note || ''));
  // (21 nov., Julien : « bénéfice dans Ma journée — brut et net du mois, et d'aujourd'hui, les mêmes chiffres que
  // Comptabilité ») DEUX tuiles, chacune de SA règle (src/aujourdhui/modele.js `statsPeriodes` : `brut`, `net`).
  const Br = S ? S.brut : null, Nt = S ? S.net : null;
  const detailBr = !Br ? '' : Br.valeur == null ? '' : Br.couverture ? tr('v2.stats.surVentes', { c: Br.couverture }) : '';
  // (28 nov., boutons-donnees) Le net se calcule sur les MÊMES ventes que le brut : brut partiel (« au moins · 1/2 ventes ») ⇒ le
  // net le dit aussi (avant : « Net 58 € avant tes dépenses » à côté de « Brut 58 € au moins · 1/2 ventes »).
  const couvNt = Nt && Nt.valeur != null ? (Nt.couverture || (Br && Br.valeur != null ? Br.couverture : '') || '') : '';
  const detailNt = !Nt ? '' : Nt.valeur == null ? '' : [couvNt ? tr('v2.stats.surVentes', { c: couvNt }) : '', Nt.duJour ? tr('v2.stats.netDuJour') : Nt.auMois ? tr('v2.stats.netAuMois') : Nt.avantDepenses ? tr('v2.stats.netAvantDepenses') : tr('v2.stats.netComme')].filter(Boolean).join(' · ');
  // (21 nov., captures de Julien : « Bénéfice brut — pas calculé ») UNE TUILE SANS VALEUR N'EXISTE PAS (audit du 20 nov.,
  // R5) : un bénéfice pas su devient LA PORTE qui le complète, en accent — « Compléter » (des prix d'achat manquent : la
  // saisie en série) ou « Ouvrir Ventes » (pas encore calculé : l'écran Ventes le calcule). « Aucune vente » reste dit.
  const benef = (cle, X, lib, detail) => {
    const attrs = { 'data-v2-stat': cle, 'data-benef-notion': cle === 'net' ? 'benefice' : 'brut', 'data-benef-valeur': X ? cents(X.valeur) : '' };
    if (X && X.valeur != null) return <Tuile libelle={lib} valeur={coupe(montant(X.valeur))[0]} unite={coupe(montant(X.valeur))[1]} detail={cle === 'brut' ? ouTrait(detail) : detail} onClick={ouvrir} graphe={cle === 'brut' ? etincelle('b') : null} attrs={attrs}/>;
    const rien = !!S && S.ventes.valeur === 0;
    // (27 nov., Julien : « Bénéfice — ») Le NOMBRE de prix d'achat manquants (ventes sans prix, jamais deviné, un lot = une
    // vente) est LA porte : « 3 prix manquants » ouvre la saisie en série (§5 « le chiffre faux est la porte »).
    const nPrix = X && Number.isFinite(X.prixManquants) && X.prixManquants > 0 ? X.prixManquants : 0;
    const achats = !!X && (X.raison === 'achats' || /achat/.test(String(X.note || '')) || nPrix > 0);
    if (!S || rien) return <Tuile libelle={lib} valeur={null} detail={!S ? (etat === 'encours' ? tr('v2.jour.lecture') : (cle === 'brut' ? trait : '')) : tr('v2.stats.aucune')} attrs={attrs}/>;
    const porte = achats ? onSaisirPrix : onVentes;
    // (22 nov., style-clarte) Une tuile ne montre JAMAIS un lien comme valeur (« Ouvrir Ventes » écrit en grand se lisait
    // comme un chiffre) : « — » en valeur, la porte en petit dessous (ambre quand c'est un geste à faire : des prix d'achat).
    // (14 déc., chiffres-coherents) « prix manquants » est UNE notion (ventes finalisées sans prix d'achat) comptée sur la PÉRIODE de
    // l'écran : la tuile dit laquelle (« · décembre », « · aujourd'hui »), à côté du héros qui compte sa fenêtre (« · 7 j »).
    const perPrix = p === 'mois' ? (mois && mois.nom ? mois.nom.toLowerCase() : '') : tr('jour.periode.jour');
    // (12 déc., onglets-justes P13) Brut et Net sans valeur pour la MÊME raison : « 18 prix manquants » n'est écrit qu'une fois (sous
    // Brut) ; Net garde la même porte au toucher (§7 : le même nombre ne s'écrit jamais deux fois sur un écran).
    const redit = cle === 'net' && achats && ((suit && suit.f === 'mois') || (Br && Br.valeur == null && (Br.raison === 'achats' || /achat/.test(String(Br.note || '')) || (Number.isFinite(Br.prixManquants) && Br.prixManquants > 0))));
    return <Tuile libelle={lib} valeur={null} detail={redit ? trait : achats ? (nPrix ? (perPrix ? tr('jour.prixManquantsP', { n: nPrix, p: perPrix }) : tr('jour.prixManquantsN', { n: nPrix })) : tr('v2.ben.prixManquentGeste')) : tr('v2.ben.seCalculeGeste')} ton={achats && !redit ? 'ambre' : 'neutre'} onClick={porte}
      attrs={{ ...attrs, 'data-v2-porte': achats ? 'prix' : 'ventes', 'data-v2-prix-manquants': achats && nPrix ? String(nPrix) : undefined }}/>;
  };
  // Ce que le banc lit (les nombres, jamais un libellé) : chaque période, chaque chiffre, en centimes ; « » = pas su.
  const resume = !stats || etat !== 'lu' ? '' : JSON.stringify(Object.fromEntries(PERIODES.map((k) => { const x = stats[k]; return [k, {
    vendu: cents(x.vendu.valeur), vp: x.vendu.partiel ? 1 : 0, ventes: x.ventes.valeur == null ? '' : String(x.ventes.valeur), np: x.ventes.partiel ? 1 : 0, benefice: cents(x.benefice.valeur),
    brut: x.brut ? cents(x.brut.valeur) : '', brutCouv: x.brut ? x.brut.couverture || '' : '', net: x.net ? cents(x.net.valeur) : '',
    bp: x.benefice.partiel ? 1 : 0, couverture: x.benefice.couverture || '', panier: cents(x.panier.valeur), ecart: x.ecart == null ? '' : String(x.ecart) }]; })));
  // La MÊME hauteur en lecture, lu, pas su, et d'une période à l'autre : la ligne de l'écart et le détail de chaque fait
  // sont toujours là (une espace insécable quand il n'y a rien à dire) — rien ne saute quand le chiffre arrive.
  // (8 déc., maquette v3) au téléphone, la tuile Vendu dit sa valeur et sa courbe, comme les autres (l'écart vit dans Argent).
  const detailV = !V ? '' : V.valeur == null ? (raison || V.note || '') : [V.partiel ? tr('journee.moins') : '', v3 ? '' : ecart].filter(Boolean).join(' · ');
  // ⚠️ (12 déc., décision de Julien — onglets-justes P12) À L'ORDINATEUR, AVEC LE GRAPHIQUE, LES CHIFFRES SUIVENT SA PÉRIODE
  // (7 j · 30 j · Mois : le segmenté du graphique, un seul choix sur l'écran). Le graphique dit déjà le vendu, les ventes, le bénéfice
  // brut de la fenêtre et le reçu du mois, et la Une le vendu du jour : le bloc ne redit AUCUN de ces nombres (§7 ; banc une-frise
  // U3). Il montre les AUTRES chiffres de la même période : le bénéfice net du mois (les dépenses), le panier moyen, le vendu
  // moyen par jour de la fenêtre. Pas su ⇒ « — » (jamais 0).
  if (suit) {
    const f = suit.f, W = suit.W || null;
    const Sm = f === 'mois' ? S : null;   // la tuile du mois (`stats.mois`) : la même période que le graphique
    const nV = W && W.vendu != null && !W.partiel ? W.vendu : null, nN = W && W.ventes != null ? W.ventes : null;
    const panier = f === 'mois' ? (Sm && Sm.panier && Sm.panier.valeur != null ? Sm.panier.valeur : null) : (nV != null && nN > 0 ? Math.round((nV / nN) * 100) / 100 : null);
    const nJours = f === 'mois' ? (courbe && Number.isFinite(courbe.joursMois) && courbe.joursMois > 0 ? courbe.joursMois : null) : f;
    const parJour = nV != null && nJours ? Math.round((nV / nJours) * 100) / 100 : null;
    const tuileMontant = (cle, lib, v) => { const [a1, b1] = v != null ? coupe(montant(v)) : [null, '']; return <Tuile libelle={lib} valeur={a1} unite={b1} detail={etat === 'encours' ? tr('v2.jour.lecture') : ''} onClick={ouvrir} enCours={etat === 'encours'} attrs={{ 'data-v2-stat': cle, 'data-v2-stat-cents': cents(v) }}/>; };
    return (
      <Tuiles titre={tr('v2.stats.titreFen', { fen: f === 'mois' ? tr('pil.mois') : tr('pil.jours', { n: f }) })} pied={objectif && f === 'mois' ? <ObjectifLigne objectif={objectif} montant={montant}/> : null}
        attrs={{ 'data-v2-bloc': 'chiffres', 'data-v2-chiffres': etat, 'data-v2-periode': f === 'mois' ? 'mois' : 'f' + f, 'data-v2-suit': String(f), 'data-v2-stats': resume, 'aria-busy': etat === 'encours' ? 'true' : undefined, 'aria-label': tr('v2.stats.titre') }}>
        {f === 'mois' ? benef('net', Nt, tr('jour.t.net'), detailNt) : null}
        {tuileMontant('panier', tr('v2.stats.panier'), panier)}
        {tuileMontant('par-jour', tr('v2.stats.parJour'), parJour)}
      </Tuiles>
    );
  }
  // (19 nov., « entre Vintex et celui-là ») QUATRE TUILES à filet : CA vendu · Bénéfice · Ventes · Panier moyen, l'écart en
  // petit sous le CA ; le segmenté Jour · Semaine · Mois au-dessus (à droite à l'ordinateur). Même hauteur dans tous les états.
  return (
    <Tuiles titre={tr('v2.stats.titre')} pied={objectif && p === 'mois' ? <ObjectifLigne objectif={objectif} montant={montant}/> : null} action={<Segmente forme="pilules" libelle={tr('v2.stats.periode')} valeur={p} onChange={setP} options={PERIODES_JOURNEE.map((k) => ({ cle: k, libelle: tr('v2.stats.' + k) }))}/>}
      attrs={{ 'data-v2-bloc': 'chiffres', 'data-v2-chiffres': etat, 'data-v2-periode': p, 'data-v2-stats': resume, 'aria-busy': etat === 'encours' ? 'true' : undefined, 'aria-label': libelle,
        'data-v2-jour-vendu': etat === 'lu' && stats ? cents(stats.jour.vendu.valeur) : '', 'data-v2-jour-ventes': etat === 'lu' && stats && stats.jour.ventes.valeur != null ? String(stats.jour.ventes.valeur) : '' }}>
      {/* (25 nov., « trop de texte ») Les libellés en un mot (« Vendu · Ventes · Brut · Net ») : le titre et le segmenté disent le reste. */}
      <Tuile libelle={tr('jour.t.vendu')} valeur={n} unite={u} detail={etat === 'encours' ? tr('v2.jour.lecture') : ouTrait(detailV)} onClick={ouvrir} graphe={etincelle('v')} attrs={{ 'data-v2-stat': 'vendu' }}/>
      <Tuile libelle={tr('v2.stats.ventes')} valeur={S && S.ventes.valeur != null ? nombre(S.ventes.valeur) : null}
        detail={ouTrait(S && S.ventes.valeur == null ? note(S.ventes) : (S && S.ventes.partiel ? tr('journee.moins') : ''))} onClick={ouvrir} graphe={etincelle('n')} enCours={etat === 'encours'} attrs={{ 'data-v2-stat': 'ventes' }}/>
      {benef('brut', Br, tr('jour.t.brut'), detailBr)}
      {benef('net', Nt, tr('jour.t.net'), detailNt)}
    </Tuiles>
  );
}

// L'OBJECTIF DU MOIS (19 nov.) : la règle de la carte des chiffres (src/objectifMois.js `progressionObjectif`,
// `resteObjectif`) — « 1 840 € / 3 000 € · 61 % · il reste 11 j ». Pas d'objectif ⇒ un lien discret pour le fixer.
// `objectif` : { etat: 'aucun' | 'encours' | 'passu' | 'lu', type, cible, valeur, pct, partiel, atteint, jours, raison, ouvrir }.
function ObjectifLigne({ objectif: o, montant }) {
  if (o.etat === 'aucun') return <Bouton variante="texte" onClick={o.ouvrir} attrs={{ 'data-v2-objectif': 'aucun' }}>{tr('v2.obj.fixerCourt')}</Bouton>;
  const f = (x) => (o.type === 'ventes' ? nombre(x) : montant(x));
  const texte = tr('v2.obj.texte', { v: o.valeur == null ? '—' : f(o.valeur), c: f(o.cible) });
  const detail = o.etat !== 'lu' || o.pct == null ? (o.raison || tr('v2.jour.lecture'))
    : o.atteint ? tr('v2.obj.atteint', { pct: o.pct }) : (o.partiel ? tr('journee.moins') + ' ' : '') + tr('v2.obj.detail', { pct: o.pct, j: o.jours, n: o.jours });
  // (23 nov., lot objectif-mois) CE QUI RESTE : « encore 760 € · ≈ 8 ventes moyennes » (src/objectifMois.js `resteEnVentes`),
  // « au plus » sur un « au moins » ; les ventes sans prix d'achat NOMMÉES. Pas su ⇒ rien (jamais un reste inventé).
  const reste = o.etat === 'lu' && !o.atteint && o.reste != null ? [
    tr(o.resteAuPlus ? 'objr.resteAuPlus' : 'objr.reste', { reste: f(o.reste) }),
    o.ventesRestantes != null ? tr(o.ventesAuPlus ? 'objr.ventesAuPlus' : 'objr.ventes', { n: o.ventesRestantes }) : '',
    o.sansPrix > 0 ? tr('objr.sansPrix', { n: o.sansPrix }) : '',
  ].filter(Boolean).join(' · ') : '';
  return (
    <>
      <Progression pct={o.etat === 'lu' ? o.pct : null} texte={texte} detail={detail} onClick={o.ouvrir} attrs={{ 'data-v2-objectif': o.etat, 'data-v2-objectif-pct': o.pct == null ? '' : String(o.pct), 'data-v2-objectif-type': o.type }}/>
      {reste ? <p className="n-obj-reste" data-objectif-reste={o.type === 'ventes' ? String(o.reste) : String(Math.round(o.reste * 100))} data-objectif-ventes-restantes={o.ventesRestantes == null ? '' : String(o.ventesRestantes)}
        data-objectif-sans-prix={String(o.sansPrix || 0)} data-objectif-au-plus={o.resteAuPlus || o.ventesAuPlus ? '1' : '0'}>{reste}</p> : null}
    </>
  );
}

// LE TABLEAU DE BORD (22 nov., chantier style-clarte — Julien : « ici tu peux faire mieux avec des graphiques »).
// En tête : le vendu de la fenêtre (7 ou 30 jours) en grand, son écart NOMMÉ avec la fenêtre d'avant, puis le graphique
// des jours (barres = vendu du jour, ligne = bénéfice brut du jour, pointillés = la moyenne). Toucher un jour dit ses
// chiffres. Tout vient de `courbe` (src/aujourdhui/Branche.jsx : chaque nombre DEMANDÉ au propriétaire, `valeurSel`) ;
// un total pas su = « — » et sa raison ; un total incomplet = « au moins ».
const FENETRES = [7, 30, 'mois'];   // (22 nov. soir, maquettes de Julien) 7 j · 30 j · Mois
function Pilotage({ courbe, chiffres = null, f, setF, jour, setJour, montant, onVentes, onSaisirPrix = null, aVenir = null, telephone = false }) {
  const debutMois = (() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); })();
  const L = !Array.isArray(courbe.jours) ? [] : f === 'mois' ? (Array.isArray(courbe.duMois) ? courbe.duMois : courbe.jours.filter((x) => x.de >= debutMois)) : courbe.jours.slice(-f);
  const W = courbe.fenetres ? courbe.fenetres[f] : null;
  const k = jour == null || jour >= L.length ? L.length - 1 : jour;
  const j = L[k] || null;
  const loc = localeCourante();
  const court = (x, i) => {
    const d = new Date(x.de);
    if (f === 7) return d.toLocaleDateString(loc, { weekday: 'narrow' });
    if (f === 'mois' && L.length <= 10) return String(d.getDate());
    return i === 0 || i === L.length - 1 || d.getDate() === 1 || i % 7 === (L.length - 1) % 7 ? String(d.getDate()) : '';
  };
  // (29 déc., revue) Le bénéfice d'un jour INCOMPLET (`bp` de `pointFenetre` : prix d'achat manquants, ventes pas comptées) se dit
  // « (incomplet) » — au toucher, au lecteur d'écran et sur la ligne (rond creux) — comme les bâtons de Ma journée.
  const incomplet = (x) => (x && x.b != null && x.bp ? ' (' + tr('v4ns.partielCourt') + ')' : '');
  const jours = L.map((x, i) => ({ cle: x.cle, v: x.v, b: x.b, bp: !!x.bp, partiel: x.partiel, court: court(x, i),
    libelle: new Date(x.de).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + (x.v == null ? '—' : montant(x.v)) + (x.b != null ? ' · ' + tr('pil.benefice', { v: montant(x.b) }) + incomplet(x) : '') }));
  const signe = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x) + ' %';
  const quand = j ? new Date(j.de).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'short' }) : '';
  const detailJour = !j ? '' : [quand, j.v == null ? '—' : (j.partiel ? tr('journee.moins') + ' ' : '') + montant(j.v), j.n != null ? tr('v2.comptes.ventes', { n: j.n }) : '', j.b != null ? tr('pil.beneficeCourt', { v: montant(j.b) }) + incomplet(j) : ''].filter(Boolean).join(' · ');
  const aBenef = L.some((x) => x.b != null);
  // Le bénéfice brut du mois (la tuile du mois) : sa raison dit si des prix d'achat manquent (la porte « Saisir les prix d'achat »).
  const Sm = chiffres && chiffres.etat === 'lu' && chiffres.stats ? chiffres.stats.mois : null;
  const Bm = Sm ? Sm.brut : null;
  const manquePrix = !!Bm && (Bm.raison === 'achats' || /achat/.test(String(Bm.note || '')));
  const nomMois = chiffres && chiffres.mois && chiffres.mois.nom ? chiffres.mois.nom.toLowerCase() : '';
  const moisCourt = (() => { try { return new Date().toLocaleDateString(localeCourante(), { month: 'short' }); } catch (_) { return nomMois; } })();
  // (23 nov., style-clarte-3 — « le grand chiffre suit la fenêtre ») LE HÉROS DIT LA FENÊTRE CHOISIE : le VENDU des 7 j / 30 j / du mois
  // (`courbe.fenetres[f]`, la même source que la courbe et que « Par site »), l'écart nommé et le nombre de ventes dessous. Le
  // bénéfice brut du mois reste celui de la tuile du mois (`stats.mois.brut`) : il n'est plus le grand chiffre d'une autre période.
  // LE PIED : Bénéfice brut (la fenêtre, sa couverture) · Reçu (ce mois, date de VERSEMENT) · À venir (la règle d'Argent).
  const Rc = courbe.recu || null;
  const ecartTxt = W && W.ecart != null ? (f === 'mois' ? tr('pil.ecartMois', { s: signe(W.ecart), mois: (chiffres && chiffres.moisAvant) || '' }) : tr('pil.ecart', { s: signe(W.ecart), n: f })) : '';
  const ventesFen = W && W.ventes != null ? tr('pil.ventesFen', { n: W.ventes }) : '';
  const [hn, hu] = W && W.vendu != null ? coupe((W.partiel ? tr('journee.moins') + ' ' : '') + montant(W.vendu)) : [null, ''];
  // (25 nov., moins de texte) « Vendu » seul : la fenêtre est dite par le segmenté juste à côté (7 j · 30 j · Mois).
  const titreH = tr('pil.h.titreJours', { n: f });
  const sousFen = !W ? (!chiffres || chiffres.etat === 'encours' ? tr('v2.jour.lecture') : tr('v2.jour.pasSu'))
    : W.vendu == null ? (W.raison || tr('v2.jour.pasSu'))
    // (25 nov., moins de texte) L'écart en court (« +12 % ») ; la phrase entière (« … vs les 7 jours d'avant ») au lecteur d'écran
    // et au survol. ±0 % n'est NI une hausse NI une baisse : neutre, sans flèche (Julien : « ±0 % » vert avec ▲ était faux).
    : ecartTxt ? <><span className={W.ecart > 0 ? 'n-heros-hausse' : W.ecart < 0 ? 'n-heros-baisse' : 'n-heros-egal'} data-pil-ecart={String(W.ecart)} title={ecartTxt}>
        {W.ecart !== 0 ? <span aria-hidden="true">{W.ecart > 0 ? '▲ ' : '▼ '}</span> : null}<span aria-hidden="true">{signe(W.ecart)}</span><span className="n-lu-seul">{ecartTxt}</span></span>{ventesFen ? ' · ' + ventesFen : ''}</> : ventesFen;
  const benefFen = W && W.brut != null ? montant(W.brut) : null;
  const nPrixFen = W && Number.isFinite(W.prixManquants) ? W.prixManquants : 0;
  const trio = [
    { cle: 'benef', libelle: tr('pil.t.benef', { n: f }) + (W && W.brutCouv ? ' · ' + tr('pil.t.sur', { c: W.brutCouv }) : ''),
      valeur: benefFen, attrs: { 'data-pil-benef-fen': W ? cents(W.brut) : '', 'data-pil-couv': W && W.brutCouv ? W.brutCouv : undefined },
      // (23 nov.) « — » dit POURQUOI, et le chiffre faux est la porte pour le corriger (CLAUDE.md §5) : il ouvre la saisie des prix.
      // (23 nov., iPhone) au téléphone, la porte est une puce courte « Saisis 5 prix › » (le nombre de ventes sans prix d'achat
      // de la fenêtre, quand il est su) — plus de bouton pleine largeur dans le héros.
      // (27 nov., Julien : « Bénéfice — ») Le NOMBRE de prix d'achat manquants de la fenêtre, quand il est su : « 3 prix manquants ».
      ...(benefFen == null && (manquePrix || nPrixFen > 0) && onSaisirPrix ? { pourquoi: nPrixFen > 0 ? tr('jour.prixManquantsP', { n: nPrixFen, p: f === 'mois' ? (nomMois || moisCourt) : tr('pil.joursCourt', { n: f }) }) : telephone ? (W && W.manque > 0 ? tr('pil.t.saisisN', { n: W.manque }) : tr('pil.t.saisis')) : tr('pil.t.prixManquants'), onClick: onSaisirPrix,
        attrs: { 'data-pil-benef-fen': W ? cents(W.brut) : '', 'data-pil-couv': W && W.brutCouv ? W.brutCouv : undefined, 'data-pil-prix-manquants': nPrixFen > 0 ? String(nPrixFen) : undefined } } : {}) },
    // (25 nov., captures de Julien : « Reçu · novembre au moins 1… » coupé) « au moins » en forme courte « ≥ » (auMoinsCourt).
    { cle: 'recu', libelle: tr('pil.t.recu', { mois: moisCourt }), valeur: Rc && Rc.valeur != null ? (Rc.partiel ? auMoinsCourt(montant(Rc.valeur)) : montant(Rc.valeur)) : null, attrs: { 'data-pil-recu': Rc ? cents(Rc.valeur) : '', 'data-pil-recu-partiel': Rc && Rc.partiel ? '1' : undefined } },
    { cle: 'avenir', libelle: tr('pil.t.avenir'), valeur: aVenir && aVenir.valeur != null ? (aVenir.partiel ? auMoinsCourt(montant(aVenir.valeur)) : montant(aVenir.valeur)) : null, attrs: { 'data-pil-avenir': aVenir ? cents(aVenir.valeur) : '', ...(aVenir && aVenir.valeur > 0 ? { 'data-v2-avenir': cents(aVenir.valeur) } : {}) } },
  ];
  // (8 déc., cases-fixes) « Bénéfice — » garde la ligne de sa raison (« 32 prix manquants » arrivait après et grandissait le héros de 20 px).
  if (benefFen == null && !trio[0].pourquoi) trio[0].pourquoi = '\u00a0';
  return (
    <Heros titre={titreH} valeur={hn} unite={hu} sous={sousFen}
      action={<Segmente libelle={tr('pil.fenetre')} valeur={String(f)} onChange={(v) => { setF(v === 'mois' ? 'mois' : Number(v)); setJour(null); }} options={FENETRES.map((x) => ({ cle: String(x), libelle: x === 'mois' ? tr('pil.mois') : tr('pil.joursCourt', { n: x }) }))}/>}
      trio={trio}
      // (24 nov., livrable-2) Plus de bouton « Saisir les prix d'achat » sous le héros à l'ordinateur : le « — prix d'achat
      // manquants » du trio ouvre DÉJÀ la saisie (un geste, une fois), et le bouton arrivait après les chiffres (le héros
      // grandissait de 42 px et poussait la colonne).
      pied={null}
      attrs={{ 'data-v2-bloc': 'pilotage', 'data-pil-heros': 'fenetre', 'data-pil-fenetre': String(f), 'data-pil-vendu': W ? cents(W.vendu) : '', 'data-pil-brut-mois': Bm ? cents(Bm.valeur) : '', 'data-pil-jours': L.map((x) => cents(x.v)).join(','), 'data-pil-benef': L.map((x) => cents(x.b)).join(','),
        'data-pil-somme': (() => { const lus = L.filter((x) => x.v != null); return lus.length === L.length ? cents(lus.reduce((t, x) => t + x.v, 0)) : ''; })() }}
      graphe={<>
        <GrapheJours forme="aire" jours={jours} choisie={k} onChoisir={setJour} actif={jour != null} onQuitter={() => setJour(null)}
          bulle={jour != null && j ? [new Date(j.de).toLocaleDateString(loc, { weekday: 'short', day: 'numeric' }), j.v == null ? tr('pil.pasLu') : (j.partiel ? '≥ ' : '') + montant(j.v)].join(' · ') : null}
          libelle={f === 'mois' ? tr('pil.grapheMois') : tr('pil.graphe', { n: f })} moyenneLibelle={tr('pil.moyenne')} attrs={{ 'data-pil-jour': j ? j.cle : '' }}/>
        {/* (25 nov., « trop de texte ») Le détail d'un jour n'est dit qu'au toucher de ce jour (sa place est tenue : rien ne saute). */}
        <p className="n-heros-jour" data-pil-detail="" data-pil-touche={jour != null ? '1' : undefined}>{jour != null ? detailJour : '\u00a0'}</p>
        <ul className="n-pilotage-legende" aria-hidden="true">
          <li><span className="n-pilotage-cle" data-n-cle="aire"/>{tr('pil.cle.vendu')}</li>
          <li><span className="n-pilotage-cle" data-n-cle="moyenne"/>{tr('pil.cle.moyenne')}</li>
          {/* (8 déc., onglets v3 — « rien ne bouge ») La clé du bénéfice EN DERNIER : elle n'arrive qu'avec les prix d'achat lus, et
              posée au milieu elle poussait « Moyenne » de 54 px. */}
          {aBenef ? <li><span className="n-pilotage-cle" data-n-cle="ligne"/>{tr('pil.cle.benefice')}</li> : null}
        </ul>
      </>}/>
  );
}

// LE PORTE-MONNAIE VINTED (23 nov.) : les soldes lus par l'extension (src/ecrans/Comptabilite.jsx `porteMonnaie`). `pm` null = rien
// lu ⇒ « — » et le geste (ouvrir son porte-monnaie Vinted) ; partiel ⇒ « au moins » et « N comptes sur M lus ».
function PorteMonnaie({ pm, montant, Icon, enLecture = false, v3 = false }) {
  const partiel = !!pm && pm.m != null && pm.n < pm.m;
  const val = (v) => (v == null ? null : (partiel ? tr('journee.moins') + ' ' : '') + montant(v));
  const lu = !pm ? '' : [pm.jours == null ? '' : pm.jours === 0 ? tr('pm.luAuj') : tr('pm.luIlYa', { n: pm.jours }), partiel ? tr('pm.comptes', { n: pm.n, m: pm.m }) : ''].filter(Boolean).join(' · ');
  return (
    <Carte titre={tr('pm.titre')} attrs={enLecture ? { 'data-v2-bloc-attente': 'portemonnaie', 'aria-busy': 'true' } : { 'data-v2-bloc': 'portemonnaie', 'data-pm-attente': pm && pm.attente != null ? cents(pm.attente) : '', 'data-pm-dispo': pm && pm.dispo != null ? cents(pm.dispo) : '', 'data-pm-lus': pm ? String(pm.n) : '0' } }>
      <CasesChiffres className="n-ccs-pm" cases={[
        { cle: 'attente', icone: <Icon name="clock" size={18}/>, libelle: tr('pm.attente'), valeur: pm ? val(pm.attente) : null, sous: enLecture ? tr('v2.jour.lecture') : pm ? ([pm.apres != null && !partiel ? tr('cot.apres', { x: montant(pm.apres) }) : '', lu].filter(Boolean).join(' · ') || (v3 ? '\u00a0' : '')) : (v3 ? '\u00a0' : ''), enCours: enLecture || null },
        { cle: 'dispo', icone: <Icon name="euro" size={18}/>, libelle: tr('pm.dispo'), valeur: pm ? val(pm.dispo) : null, sous: v3 ? '\u00a0' : '', enCours: enLecture || null },
      ]}/>
      {/* (8 déc., moins-de-phrases — « que des boutons sinon ») rien lu ⇒ « — » et le geste en BOUTON (avant : « Ouvre ton porte-monnaie Vinted »). */}
      {!pm && !enLecture && !v3 ? <Actions attrs={{ 'data-pm-ouvrir': '' }} elements={[{ cle: 'pm-ouvrir', icone: <Icon name="wallet" size={18}/>, libelle: tr('pm.ouvrirBouton'),
        onClick: () => { try { window.open('https://www.vinted.fr/wallet/balance', '_blank', 'noopener'); } catch (_) {} } }]}/> : null}
    </Carte>
  );
}

// (24 nov., livrable-2) La place de « Par site » tenue pendant la lecture : son titre, une barre et une ligne en squelette.
// PAR SITE : la part de chaque site dans le vendu de la fenêtre (chaque total demandé au propriétaire avec { site }).
// (27 nov., lot scan-ce-matin) « CE MATIN » — Julien : en tête, ce qui m'attend, DANS L'ORDRE (acheteurs qui attendent ma réponse,
// bordereaux à imprimer, colis à retirer et l'heure où ferme le point, offres à trancher, comptes à vérifier). Une rangée par
// chose à faire (le verbe, le nombre, le chevron) : la toucher ouvre LE geste. Rien à faire ⇒ « Rien d'urgent », une rangée.
// Aucun nombre n'est compté ici : src/aujourdhui/ceMatin.js range ceux de leurs propriétaires. Tant qu'on lit, la place est
// tenue par une rangée « Je lis… » (rien ne saute) ; une source pas lue est NOMMÉE sous la liste (« pas su » ≠ « rien »).
// (30 nov., apparition fluide — vidéo de Julien : « Retirer les colis 3 » gagnait sa ligne « Ferme à 18:00 » après coup et la
// rangée grandissait) La rangée des retraits a TOUJOURS sa seconde ligne : l'heure quand elle est lue, sinon une ligne vide.
// (1er déc. 2026, lot une — Julien : « lance tout ») « LA UNE » : en tête de l'écran, LE nombre qui compte aujourd'hui et UNE
// ligne dessous. La règle (pure) est src/aujourdhui/une.js : ce qui presse (l'alerte du jour, son nombre) sinon le vendu du
// jour (« au moins » si partiel, « — » si pas su, jamais un faux 0). Toute la carte se touche (le geste de ce qu'elle montre) ;
// aucun bouton plein ici (le plein de l'écran reste « Imprimer »). La boîte a la MÊME forme en lecture, lue et pas sue.
export function Une({ une, montant = (x) => String(x) }) {
  const u = une || { sorte: 'vendu', etat: 'encours' };
  const presse = u.sorte !== 'vendu';
  const [chiffre, unite] = presse ? [nombre(u.n), ''] : u.etat === 'lu' ? coupe(montant(u.valeur)) : [null, ''];
  const ligne = presse ? tr(u.sorte === 'poster' && u.quand ? 'une.posterQuand' : 'une.' + u.sorte, { n: u.n, quand: u.quand || '' })
    : u.etat === 'encours' ? tr('v2.jour.lecture') : u.etat === 'passu' ? tr('une.vendu.passu')
    : u.partiel ? tr('une.vendu.auMoins') : u.valeur === 0 ? tr('une.vendu.rien') : tr('une.vendu.lu');
  const attrs = { 'data-une': u.sorte, 'data-une-etat': presse ? 'presse' : u.etat, 'data-une-n': presse ? String(u.n) : '', 'data-une-cents': !presse && u.etat === 'lu' ? cents(u.valeur) : '',
    'data-une-partiel': !presse && u.partiel ? '1' : undefined, 'data-v2-alerte': presse ? u.sorte : undefined, 'aria-busy': u.etat === 'encours' ? 'true' : undefined };
  const corps = <>
    <span className="n-une-chiffre" data-n-vide={chiffre == null ? '1' : undefined}>
      {chiffre == null ? '—' : chiffre}{unite ? <span className="n-une-unite">{unite}</span> : null}</span>
    <span className="n-une-ligne">{ligne}</span>
  </>;
  // Partiel : « au moins » est écrit EN TOUTES LETTRES dans la ligne (CLAUDE.md §5), le chiffre reste net.
  const libelle = (chiffre == null ? '—' : chiffre + (unite ? ' ' + unite : '')) + ', ' + ligne;
  return <TuileUne onClick={u.ouvrir || null} libelle={libelle} attrs={attrs}
    fin={<span className="n-une-fleche" aria-hidden="true"><Glyphe nom="chevron" taille={18}/></span>}>{corps}</TuileUne>;
}

const ICONE_CM = { messages: 'chat', bordereaux: 'printer', retraits: 'pin', offres: 'tag', verifications: 'shield', ebayRepondre: 'restore', ebayEncore: 'alert' };
// (11 déc., lot ebay-apres-vente) La seconde ligne d'une rangée eBay : la date LUE chez eBay (« Avant le 14 déc. »), sinon
// « Délai non lu » ; « Vendues ailleurs » pour une annonce encore achetable. Rien n'est calculé ici.
const dateCourteCM = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const sousCM = (l) => (l.cle === 'retraits' ? (l.ferme ? tr('cm.ferme', { h: l.ferme }) : '\u00a0')
  : l.cle === 'ebayRepondre' ? (l.quand ? tr('cm.avant', { date: dateCourteCM(l.quand) }) : tr('cm.delaiNonLu'))
  : l.cle === 'ebayEncore' ? tr('cm.vendueAilleurs') : '');
// (8 déc., captures iPhone de Julien : « ça bouge quand ça charge ») Pendant la lecture, la liste ne se remplit plus ligne par
// ligne (une ligne arrivée tard s'insérait AU-DESSUS d'une autre et poussait « Vendu ») : une seule forme d'attente, à la hauteur
// que « Ce matin » avait la dernière fois sur cet appareil (src/natif/PlaceGardee.jsx), sinon la rangée « Je lis… » ; la liste
// entière arrive d'un coup quand l'écran est lu. Banc : cases-fixes.
const PLACE_CE_MATIN = 'journee-ce-matin';
export function CeMatin({ ceMatin, lecture = false, Icon }) {
  if (lecture && placeConnue(PLACE_CE_MATIN)) return <PlaceGardee cle={PLACE_CE_MATIN} pret={false}/>;
  const r = lecture ? { etat: 'lecture', lignes: [], pasSu: [] } : lignesCeMatin(ceMatin, { lecture });
  // (8 déc., cases-fixes) La ligne « Pas lu : … » garde sa place même vide : une lecture qui finit plus tard ne fait plus
  // remonter tout ce qui est dessous (190 → 168 px, capture chaude du banc).
  const pied = r.etat === 'liste' ? (r.pasSu.length ? tr('cm.pasLu', { quoi: r.pasSu.map((k) => tr('cm.nom.' + k)).join(', ') }) : '\u00a0') : '';
  const groupe = (
    <Groupe titre={tr('cm.titre')} pied={pied} attrs={{ 'data-v2-bloc': 'ce-matin', 'data-cm-etat': r.etat, 'data-cm-ordre': r.lignes.map((l) => l.cle).join(','),
      'data-cm-n': r.lignes.map((l) => l.n).join(','), 'data-cm-passu': r.pasSu.join(','), 'aria-busy': r.etat === 'lecture' ? 'true' : undefined }}>
      {r.etat === 'liste' ? r.lignes.map((l) => (
        <Rangee key={l.cle} icone={<Icon name={ICONE_CM[l.cle]} size={22}/>} titre={tr('cm.l.' + l.cle)} sousTitre={sousCM(l)}
          valeur={nombre(l.n)} valeurForte fin={l.ouvrir ? 'chevron' : null} onClick={l.ouvrir}
          attrs={{ 'data-cm-ligne': l.cle, 'data-cm-ligne-n': String(l.n), 'data-cm-ferme': l.ferme || undefined, 'data-cm-quand': l.quand ? l.quand.slice(0, 10) : undefined }}/>
      )) : <Rangee icone={<Icon name={r.etat === 'rien' ? 'check' : 'clock'} size={22}/>} titre={r.etat === 'rien' ? tr('cm.rien') : r.etat === 'lecture' ? tr('v2.jour.lecture') : tr('cm.passu')}
        attrs={{ 'data-cm-vide': r.etat }}/>}
    </Groupe>
  );
  return lecture ? groupe : <PlaceGardee cle={PLACE_CE_MATIN} pret>{groupe}</PlaceGardee>;
}

function LignesEbayTelephone({ ceMatin, Icon }) {
  if (!ceMatin) return null;
  const l = lignesCeMatin({ ebayRepondre: ceMatin.ebayRepondre === undefined ? { n: 0 } : ceMatin.ebayRepondre, ebayEncore: ceMatin.ebayEncore === undefined ? { n: 0 } : ceMatin.ebayEncore }).lignes
    .filter((x) => x.cle === 'ebayRepondre' || x.cle === 'ebayEncore');
  if (!l.length) return null;
  return (
    <Groupe attrs={{ 'data-v2-bloc': 'ebay-apres-vente', 'data-cm-ordre': l.map((x) => x.cle).join(',') }}>
      {l.map((x) => (
        <Rangee key={x.cle} icone={<Icon name={ICONE_CM[x.cle]} size={22}/>} titre={tr('cm.l.' + x.cle)} sousTitre={sousCM(x)} valeur={nombre(x.n)} valeurForte
          fin={x.ouvrir ? 'chevron' : null} onClick={x.ouvrir} attrs={{ 'data-cm-ligne': x.cle, 'data-cm-ligne-n': String(x.n), 'data-cm-quand': x.quand ? x.quand.slice(0, 10) : undefined }}/>
      ))}
    </Groupe>
  );
}
const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
function ParSite({ courbe, f, montant, nomMois = '' }) {
  const L = courbe && courbe.parSite ? courbe.parSite[f] : null;
  // (25 nov., moins de texte) Un seul site a vendu : la barre pleine « Vinted 100 % » redit le grand chiffre du haut (CLAUDE.md §7 :
  // le même nombre ne s'écrit pas deux fois) — la carte n'est montrée qu'à partir de DEUX sites.
  if (!Array.isArray(L) || L.length < 2) return null;
  // (29 déc., revue) Un site pas lu (`pasLu`, v null) : « — » à la fin, hors de la barre (sa part n'est pas sue) — la répartition
  // ne se présente plus complète.
  const parts = L.map((x, i) => ({ cle: x.site, nom: plateformeCachee(x.site) ? tr('pf.autreSite') : NOM_SITE[x.site] || x.site, icone: plateformeCachee(x.site) ? null : <LogoSite site={x.site} taille={18}/>, valeur: x.v == null ? 0 : x.v, pasSu: x.v == null, ton: i + 1,
    texte: x.v == null ? '—' : (x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v) }));
  return (
    <Carte titre={f === 'mois' ? tr('pil.sitesMois', { mois: nomMois }) : tr('pil.sitesJours', { n: f })} attrs={{ 'data-v2-bloc': 'sites', 'data-pil-sites': L.map((x) => x.site + ':' + (x.v == null ? '' : cents(x.v))).join(','), 'data-pil-sites-pas-lus': L.filter((x) => x.v == null).map((x) => x.site).join(',') || undefined }}>
      <Repartition parts={parts} libelle={parts.map((p) => p.nom + ' ' + p.texte).join(', ')}/>
    </Carte>
  );
}

// `pret` : les lectures dont dépend l'écran sont arrivées (à envoyer ET à retirer). Avant : l'affiche et le mois à leur
// taille, RIEN d'autre — puis les groupes arrivent d'un coup, à leur place (17 nov., Julien : « quand ça charge tout bouge
// bizarrement » : aucun bloc qui apparaît puis s'en va, aucun ordre qui change).

// (17 déc., ci-vrai-design D5) Le bouton dit le MÊME nombre que Ventes (ventes prêtes + retours cochés) ET que l'un d'eux est un
// retour (« · dont 1 retour ») — src/lotSelection.js `libelleImprimer`, la règle du 17 nov. ; `plein.nRetours` absent ⇒ le libellé d'avant.
// Avec un retour, la forme courte (« Imprimer 4 · dont 1 retour ») : la longue était coupée au téléphone (« … dont 1 ret… »).
const texteImprimer = (plein) => { const nR = Number(plein && plein.nRetours) || 0; return libelleImprimer(tr, nR > 0 ? 'v2v.imprimerCourt' : 'v2.imprimer', Math.max(0, (Number(plein && plein.n) || 0) - nR), nR); };

// (17 déc., places-fixes — Julien : « quand j'ai des colis à expédier, le montant du chiffre d'affaires que j'ai à expédier ») LA
// PUBLICATION « à envoyer » (`vrm_colis_aposter`, publiée par l'écran qui a toutes les sources, §11) : son nombre et son MONTANT
// (src/ventes/montantAExpedier.js). Rien n'est recalculé ici ; une publication de plus de 12 h ne se croit pas (`publicationColisFraiche`).
const CLE_PUB_ENVOYER = 'vrm_colis_aposter';
const lirePubEnvoyer = () => { try { const v = JSON.parse(localStorage.getItem(CLE_PUB_ENVOYER) || 'null'); return v && typeof v === 'object' && publicationColisFraiche(v) ? v : null; } catch (_) { return null; } };
function usePubEnvoyer() {
  const [v, setV] = React.useState(lirePubEnvoyer);
  React.useEffect(() => {
    const f = () => setV(lirePubEnvoyer());
    // (1er janv. 2027) `vrm:colis` part AVANT que la sauvegarde (regroupée, 500 ms) ne soit écrite : la ligne lisait encore du vide et ne venait
    // pas à la première publication. `vrm:save` dit quand la clé EST écrite.
    const g = (e) => { if (e && e.detail && e.detail.k === CLE_PUB_ENVOYER) f(); };
    window.addEventListener('vrm:colis', f); window.addEventListener('vrm:save', g); window.addEventListener('storage', f);
    return () => { window.removeEventListener('vrm:colis', f); window.removeEventListener('vrm:save', g); window.removeEventListener('storage', f); };
  }, []);
  return v;
}
// La ligne « Montant des articles à envoyer · 612 € » sous la courbe, dans la place du geste (28 px, toujours là : rien ne bouge
// quand elle arrive). Le NOMBRE n'y est pas : la section « À envoyer » plus bas le dit déjà (un nombre ne s'écrit qu'une fois par écran).
// Rien à envoyer, ou pas su ⇒ la place reste vide (le bouton dit déjà « Aucun bordereau à imprimer »). Un montant inconnu est nommé.
// (29 déc., capture de Julien : « Vendu cette semaine 53,00 € » puis « Montant des articles à envoyer · 53 € ») `memeQue` : les centimes du
// grand chiffre. Le même montant ne s'écrit jamais deux fois sur un écran (§7) : quand tout ce qui est à envoyer vaut exactement le vendu
// de la semaine (sans montant inconnu ni autre devise), la ligne se tait — sa place reste (rien ne bouge), le bouton dit le geste.
// (31 déc., v19-vrai) « 82 € » au-dessus d'« Imprimer 1 bordereau » : deux ensembles (tout ce qui part · ce qui reste à imprimer). Quand ils
// n'ont pas le même nombre, la ligne dit le sien (« 82 € · 2 colis ») ; pareils ⇒ rien de plus (un nombre ne s'écrit qu'une fois).
export function LigneAEnvoyer({ pub, memeQue = null, nImprimer = null }) {
  const nT = pub && Number.isFinite(pub.total) ? pub.total : null;
  const m = pub ? lireMontantPublie(pub.montant) : null;
  const egal = !!m && memeQue != null && m.centimes != null && Number(m.centimes) === Number(memeQue) && !(m.inconnus > 0) && !(m.autres || []).length;
  const dit = nT != null && nT > 0 && m != null && !egal;
  return (
    <div className="n-v4-espace-geste n-v4-a-envoyer" data-v4-a-envoyer={dit ? String(nT) : ''} data-v4-montant={dit && m.centimes != null ? String(m.centimes) : ''} data-v4-montant-inconnus={dit ? String(m.inconnus) : ''} data-v4-a-envoyer-egal={egal ? '1' : undefined}
      aria-hidden={dit ? undefined : 'true'}>
      {dit ? <p className="n-v4-a-envoyer-l">
        {/* (29 déc., revue Aujourd'hui) À 390 px, « Montant des articles à envoyer » (6 mots) poussait le manque derrière le « … » : la ligne dit
            « À envoyer », la phrase entière reste au lecteur d'écran ; un montant INCONNU passe AVANT les montants (jamais coupé) ; le montant
            est sensible (les livres et dollars aussi, `vrm-sensible`). */}
        <span className="n-lu-seul"><span>{tr('vq.montantEnvoyer')}</span></span><span aria-hidden="true">{tr('vq.montantEnvoyerCourt')}</span><span aria-hidden="true">{' · '}</span>
        {m.inconnus > 0 ? <><span className="n-v4-a-envoyer-i" data-v4-a-envoyer-inconnus-avant="">{tr('vq.montantsInconnus', { n: m.inconnus })}</span><span aria-hidden="true">{' · '}</span></> : null}
        <b className="n-v4-a-envoyer-m vrm-sensible" data-stream-type="montant">{[m.connus > 0 || !(m.autres || []).length ? texteMontant(m) : '', ...(m.autres || []).map((a) => formaterMontantEbay(a.montant.toFixed(2), a.devise))].filter(Boolean).join(' + ')}</b>
        {Number.isFinite(nImprimer) && nImprimer !== nT ? <span data-v4-a-envoyer-colis={String(nT)}>{' · '}{tr('cg.n.colis', { n: nT })}</span> : null}
      </p> : null}
    </div>
  );
}
const PlaqueLotJ = ({ n }) => <Plaque numero={n}/>;   // (30 déc., v18-lotapp) le N° d'un article du lot
export default function Aujourdhui({ titre, rienLu = undefined, gesteRienLu = null, enDirect = null, pret: pretLu = true, affiche, colis = [], retraits = null, groupes = [], plein = null, Photo = null, Icon, onColis, onRetraits,
  onScanner = null, chiffres = null, alerte = null, ventes = null, aVenir = null, onVentes = null,
  objectif = null, courbe = null, comptes = null, capte = null, vrm = null, cartes = null, onMessages = null, onJournal = null,
  stats2 = null, onDorment = null, onAVenir = null, onNav = null, onSaisirPrix = null, haut = null, premiersPas = null, retrait = null, bas = null, aide = null, suggestion = null, teteDroite = null, onRelier = null, porteMonnaie = undefined, ligneOrdi = null, ligneLecture = null, aRepublier = null, offresSR = null, photoDouble = null, ceMatin = undefined, semaine = null, pretsSu = undefined, allerBordereaux = null, baseKO = false, envoisQr = null, calculs = true }) {   // (22 nov., choix n° 33 et 35) offresSR : { n, age, ouvrir } · photoDouble : { n, groupes, ouvrir } | null   // (21 nov., prio-recherche) aRepublier : { n, jours, ouvrir } | null   // (21 nov., ux-reglages) haut : « Bien démarrer », en tête
  const ordinateur = useOrdinateur();
  const aucunCpt = useAucunCompte();   // (10 déc., bugs iPhone) true = aucun compte relié sur aucun site (PROUVÉ), sinon rien ne change
  const pubEnvoyer = usePubEnvoyer();   // (17 déc.) « À envoyer · 18 · 612 € »
  // (11 déc., décision de Julien : « iPad (760–1023) = écrans du téléphone dans la coque ordinateur, UN seuil cohérent ») La coque
  // de l'ordinateur ne pose pas le grand titre du téléphone : sous 1 024 px, dans cette coque, l'écran du téléphone porte la MÊME
  // tête qu'à l'ordinateur (titre + île, la cloche dedans) — plus d'Aujourd'hui sans titre ni cloche sur iPad.
  const coqueOrdi = React.useSyncExternalStore((fn) => { try { const m = window.matchMedia(MQ_ORDINATEUR); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn); } catch (_) { return () => {}; } },
    () => { try { return window.matchMedia(MQ_ORDINATEUR).matches; } catch (_) { return false; } }, () => false);
  const [modifier, setModifier] = React.useState(false);
  const [depotQr, setDepotQr] = React.useState(null);   // (9 déc.) la feuille du QR de dépôt (src/natif/GuichetDepot.jsx)
  const [defait, setDefait] = React.useState(null);   // le choix d'avant « Remettre par défaut » (annulable 10 s)
  const [pChoisi, setP] = React.useState(null);
  const [fen, setFen] = React.useState(7);   // (22 nov., style-clarte) la fenêtre du graphique : 7 ou 30 jours
  const baseKOJ = useBaseKO();   // (17 déc., etats-erreur) base injoignable : « Vendu cette semaine » dit « — », jamais un squelette sans fin
  const [jourPil, setJourPil] = React.useState(null);
  const aPilotage = !!(courbe && Array.isArray(courbe.jours));
  const [jour, setJour] = React.useState(null);
  const [perso, setPerso] = React.useState(false);
  const [objOuvert, setObjOuvert] = React.useState(false);
  const [saisie, setSaisie] = React.useState('');
  const [saisieKo, setSaisieKo] = React.useState(false);
  const [typeObj, setTypeObj] = React.useState('ca');   // (23 nov., lot objectif-mois) Vendu ou Bénéfice : SON choix
  const choix = cartesChoisies(cartes ? cartes.brut : null);
  const montant = chiffres && chiffres.montant ? chiffres.montant : (x) => String(x);
  const obj = objectif ? { ...objectif, ouvrir: () => { setSaisie(objectif.cible ? String(objectif.cible) : ''); setTypeObj(objectif.type || 'ca'); setSaisieKo(false); setObjOuvert(true); } } : null;
  // Prêt une fois, prêt pour de bon ; une lecture qui ne répond pas n'enferme pas l'écran (10 s, puis « — » là où ce n'est pas su).
  const dejaPret = React.useRef(false);
  const [delai, setDelai] = React.useState(false);
  React.useEffect(() => { if (pretLu) return undefined; const t = setTimeout(() => setDelai(true), 10000); return () => clearTimeout(t); }, [pretLu]);
  // (17 déc., hors-ligne-pareil — revue : des briques grises sans fin sur « En attente » / « Disponible ») HORS LIGNE, rien ne
  // viendra : pas d'attente de 10 s, ce qui n'est pas dans la copie de l'appareil se dit « — » tout de suite.
  const [horsLigneIci, setHorsLigneIci] = React.useState(() => horsLigneActif() || (typeof navigator !== 'undefined' && navigator.onLine === false));
  React.useEffect(() => {
    const f = () => setHorsLigneIci(horsLigneActif() || navigator.onLine === false);
    const off = suivreHorsLigne(f); window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => { off(); window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  if (pretLu || delai || horsLigneIci) dejaPret.current = true;
  const pret = dejaPret.current;
  // (1er déc., lot debutant-1) Le geste du jour : true (des bordereaux prêts : le plein en tête) · 'place' (on lit : sa place tenue) · null.
  // (24 nov., livrable-2) Les places tenues (porte-monnaie, « Par site ») restent 3 s de plus après `pret` : leurs données
  // arrivent au rendu suivant — sans ce délai, la place disparaissait une seconde puis revenait (deux sauts au lieu d'aucun).
  const [graceFinie, setGraceFinie] = React.useState(false);
  React.useEffect(() => { if (!pret) return undefined; const t = setTimeout(() => setGraceFinie(true), 3000); return () => clearTimeout(t); }, [pret]);
  const tenirPlace = !pret || !graceFinie;
  // (8 déc., CI « rien ne bouge ») La place du geste du jour tient aussi les 3 s d'après la lecture : les bordereaux prêts arrivent
  // au rendu suivant (le bouton s'insérait 50 px au-dessus du héros, ou la place partait puis le bouton revenait).
  const geste = plein && plein.n > 0 && typeof plein.faire === 'function' ? true : tenirPlace ? 'place' : null;
  // ⚠️ « À FAIRE » QUITTE CET ÉCRAN : ses groupes sont PUBLIÉS pour leurs onglets, chacun avec son geste. Seulement une
  // fois les lectures arrivées ; des groupes absents (null) = la base ne répond pas : la publication d'avant reste.
  React.useEffect(() => { if (pret && pretLu && Array.isArray(groupes)) publierARegler(groupes); });
  // (1er déc., lot une) LA UNE : ce qui presse (l'alerte du jour) sinon le vendu du jour. Quand elle porte l'alerte, l'alerte n'est
  // plus redite dans Colis ni « Retour » (le même nombre ne s'écrit jamais deux fois, §7) ; quand elle porte le vendu du jour,
  // « Tes chiffres » s'ouvre sur le mois (le jour reste à un toucher).
  const une = uneDuJour({ alerte, chiffres, lecture: !pret });
  const alerteBlocs = une.sorte === 'vendu' ? alerte : null;
  // (8 déc., maquette v3) Au téléphone, « Jour » d'abord, et il ne change jamais seul (la bascule vers « Mois » à l'arrivée des chiffres
  // était un saut au chargement) ; à l'ordinateur, la règle d'avant.
  const p = pChoisi || (!ordinateur ? 'jour' : une.sorte === 'vendu' && une.etat === 'lu' ? 'mois' : 'jour');
  const n = affiche && !affiche.pasSu ? affiche.n : null;
  const nRet = retraits && !retraits.pasSu ? retraits.n : null;
  const rien = pret && n === 0 && nRet === 0;
  const point = retraits && Array.isArray(retraits.points) ? retraits.points[0] : null;
  const lignesVLues = ventes && ventes.etat === 'lu' && Array.isArray(ventes.lignes) ? ventes.lignes.slice(0, 6).map(sansNomCache) : [];
  // (25 nov., passages d'onglet — à l'ordinateur, au RETOUR sur Aujourd'hui : « Dernières ventes » absente les premières images, puis
  // insérée dans la grille, « Tes chiffres » poussé de 105 px) L'écran se remonte et ses lignes se recalculent une image plus tard :
  // pendant le temps de grâce (`tenirPlace`), les lignes DÉJÀ MONTRÉES dans cette page, pour CE compte (`vrm_local_owner`), restent
  // à leur place — les mêmes ventes, jamais une ligne inventée ; lues, ce sont les nouvelles qui comptent.
  const proprio = (() => { try { return localStorage.getItem('vrm_local_owner') || ''; } catch (_) { return ''; } })();
  if (lignesVLues.length) LIGNES_V_VUES = { proprio, lignes: lignesVLues };
  const lignesV = lignesVLues.length ? lignesVLues : tenirPlace && LIGNES_V_VUES && LIGNES_V_VUES.proprio === proprio ? LIGNES_V_VUES.lignes : [];
  // (17 déc., etats-erreur) Base injoignable : les dernières ventes ne viendront pas — pas de quatre cases d'attente pour toujours.
  // (29 déc., revue Aujourd'hui) … mais tant que les ventes sont EN LECTURE, les quatre cases d'attente restent, même après le temps de
  // grâce (elles disparaissaient à 3 s : une zone vide qui se lisait « aucune vente », puis les ventes poussaient la page). Et une lecture
  // PAS SUE (`passu`) dit « — » et pourquoi, jamais une grille vide (§4.1 : une liste vide n'est jamais une réponse).
  const ventesAttente = !baseKOJ && !lignesV.length && (!ventes || ventes.etat === 'encours' || ventes.etat === undefined);
  const ventesPasSu = !baseKOJ && !lignesV.length && !!ventes && ventes.etat === 'passu';
  const ventesArrivent = useArrive(lignesV.length > 0, 'journee-ventes');   // (24 nov., « sans latence ») déjà connues au montage ⇒ là d'un coup
  // « Argent à venir » : seulement s'il est lu ET qu'il y en a (« 0 € à venir » n'apprend rien).
  const aVenirLu = !!aVenir && aVenir.valeur != null && aVenir.valeur > 0;
  const image = (src, taille) => (src && Photo ? <Photo className="n-vignette" data-n-taille={taille} src={src} alt="" width={taille} height={taille} loading="lazy" decoding="async"/> : <Vignette taille={taille} icone={<Icon name="cintre" size={22}/>}/>);
  // LES GROUPES, dans l'ORDRE DE LEUR ARRIVÉE : l'ordre voulu quand tout est lu ensemble ; un groupe lu plus tard se pose
  // à la fin, jamais au-dessus d'un autre (rien ne pousse ce que l'œil lit).

  // (19 nov., « entre Vintex et celui-là ») DES CARTES-TABLEAUX à filet : l'en-tête dans la carte (petites capitales
  // grises, le compte, une ligne d'état), des rangées denses (vignette 44, titre, « N° · transporteur », l'échéance en
  // pastille, le prix à droite). LE plein « Imprimer N bordereaux » est dans l'en-tête d'« À envoyer », compact.
  const VISIBLES = 4;
  const montres = colis.slice(0, Math.min(VISIBLES, n || 0));
  const resteEnv = Math.max(0, (n || 0) - montres.length);
  const pts = retraits && Array.isArray(retraits.points) ? retraits.points : [];
  const ptsMontres = pts.slice(0, 3), restePts = Math.max(0, (retraits && retraits.nPoints ? retraits.nPoints : pts.length) - ptsMontres.length);
  const alerteEnv = alerteBlocs && alerteBlocs.id === 'poster';
  const BLOCS = {
    // (21 nov., lot journee-stats — « ce qui est à faire en haut ») « COLIS » : DEUX rangées, toujours là, à leur
    // place dès l'ouverture (« — » le temps de la lecture, jamais un bloc qui apparaît puis s'en va) : à envoyer (le nombre,
    // l'échéance qui presse) et à retirer (le premier point et son code). LE plein « Imprimer N » est dans l'en-tête.
    colis: () => {
      const lecture = !pret;
      const envSous = lecture ? tr('v2.jour.lecture') : n == null ? tr('v2.jour.pasSu') : alerteEnv ? alerteBlocs.txt : n === 0 ? tr('v2.af.rienEnvoyer') : (affiche && affiche.sous) || '';
      const retSous = lecture ? tr('v2.jour.lecture') : nRet == null ? tr('v2.jour.pasSu') : nRet === 0 ? tr('v2.af.rienRetirer')
        // (25 nov., captures de Julien : « Super U · 409796 · 4 points », confus) LE CODE du premier point, groupé par trois
        // (« code 409 796 ») ; sans code, le nom du point. Le lieu et le nombre de points restent dans l'écran À retirer (›).
        : point && point.code ? tr('v2.retirer.code', { code: String(point.code).replace(/^(\d{3})(\d{3})$/, '$1 $2') }) : point ? point.lieu || tr('v2.retirer.pointInconnu') : '';
      // (25 nov., « trop de texte ») Avec le tableau de bord, la carte n'a plus de titre « Colis » : ses deux cases le disent.
      return (
        <Carte titre={aPilotage ? undefined : tr('v2.af.titre')} action={null}
          attrs={{ 'data-v2-bloc': 'colis', 'data-v2-cj': lecture ? '' : [n == null ? '' : n, nRet == null ? '' : nRet].join(','), 'aria-busy': lecture ? 'true' : undefined }}>
          {/* (22 nov. soir, maquettes de Julien) DEUX CASES côte à côte : « 6 à envoyer » (l'échéance qui presse en ambre) |
              « 3 à retirer » (le point relais). Les mêmes nombres, les mêmes repères (`data-v2-cj-ligne`), le même toucher. */}
          {/* (1er déc., lot debutant-1 — revue « masque les tuiles à 0 ») Une case à ZÉRO LU est cachée quand l'autre a quelque chose
              (« À retirer 0 » à côté de « 6 à envoyer » n'apprend rien) ; les deux à zéro restent (elles disent « rien à faire »).
              « Pas su » (« — ») n'est jamais zéro : jamais caché. */}
          <CasesChiffres attrs={{ 'data-n-colis-duo': '', 'data-n-colis-cache': lecture ? '' : (n === 0 && nRet > 0 ? 'envoyer' : nRet === 0 && n > 0 ? 'retirer' : '') }} cases={[
            // (24 nov., visuel-jeu) L'ANNEAU des bordereaux prêts sur les colis à envoyer — les MÊMES nombres que la phrase
            // (`affiche.prets`, Comptabilite.jsx) ; pas lu ⇒ anneau en pointillé « — », jamais 0 ni plein ; rien à envoyer ⇒ pas d'anneau.
            { cle: 'envoyer', cache: !lecture && n === 0 && nRet > 0, icone: <Icon name="truck" size={18}/>, libelle: tr('v2.envoyer.titre'), valeur: lecture || n == null ? '—' : nombre(n), sous: envSous, tonSous: alerteEnv ? 'ambre' : undefined,
              visuel: lecture || n === 0 ? null : <Anneau valeur={n != null && affiche && affiche.prets ? affiche.prets.n : null} total={n} taille={40} epaisseur={5} centre={<Icon name="printer" size={15}/>}
                fait={!!(affiche && affiche.prets && affiche.prets.exact)} libelle={n != null && affiche && affiche.prets ? tr('jeu.anneauPrets', { n: affiche.prets.n, total: n }) : tr('jeu.pasSu')} className="n-cc-anneau"/>,
              onClick: () => onColis && onColis(null), attrs: { 'data-v2-cj-ligne': 'envoyer', 'data-v2-cj-n': n == null ? '' : String(n), 'data-v2-ecart': (affiche && affiche.sous) || '', 'data-v2-alerte': alerteEnv ? 'poster' : undefined } },
            { cle: 'retirer', cache: !lecture && nRet === 0 && n > 0, icone: <Icon name="pin" size={18}/>, libelle: tr('v2.retirer.titre'), valeur: lecture || nRet == null ? '—' : nombre(nRet), sous: retSous,
              tonSous: retraits && retraits.premier && retraits.premier.ambre ? 'ambre' : point && point.lieu && nRet > 0 ? 'lieu' : undefined,
              onClick: onRetraits, attrs: { 'data-v2-cj-ligne': 'retirer', 'data-v2-cj-n': nRet == null ? '' : String(nRet), 'data-v2-passe-lieu': point ? point.lieu || '' : '', 'data-v2-passe-code': point && point.code ? point.code : undefined, 'data-v2-alerte': alerteBlocs && alerteBlocs.id === 'retirer' ? 'retirer' : undefined } },
          ]}/>
          {/* (23 nov., lot calendrier-semaine) « Les 7 prochains jours › » : jour par jour, les envois et les retraits, leurs dates
              limites lues (estimations dites) — une feuille (src/calendrierSemaine/CalendrierSemaine.jsx), seulement s'il y a un colis. */}
          {!lecture && semaine && ((n || 0) > 0 || (nRet || 0) > 0) ? <Rangee icone={<Icon name="calendar" size={22}/>} titre={tr('cal.ligne')}
            fin="chevron" onClick={semaine.ouvrir} attrs={{ 'data-cal-ouvrir': '' }}/> : null}
          {/* (intégration 21 nov.) La prévision des points relais (ext. 5.411, relais-prevision) vivait dans la carte « À retirer » ;
              « Colis » la remplace par défaut (journee-stats) : la même rangée, la même source, ici — sinon elle disparaissait ; jamais deux fois. */}
          {!lecture && retraits && retraits.prevision && !choix.montrees.has('retirer') ? <Rangee icone={<Icon name="truck" size={22}/>} titre={retraits.prevision.phrase} lignes={2} fin="chevron" onClick={onRetraits}
            attrs={{ 'data-journee-prevision': retraits.prevision.quand }}/> : null}
          {/* (21 nov., prio-recherche) « N paires à republier en priorité › » : la publication de l'écran Annonces (src/republierPriorite.js),
              seulement quand elle propose au moins une paire ; le toucher ouvre Annonces sur « À republier ». Rien ne part d'ici. */}
          {!lecture && aRepublier && aRepublier.n > 0 ? <Rangee icone={<Icon name="sync" size={22}/>} titre={tr('prio.journee.art', { n: aRepublier.n })}
            fin="chevron" onClick={aRepublier.ouvrir} attrs={{ 'data-prio-journee': String(aRepublier.n) }}/> : null}
          {/* (22 nov., choix n° 33) « N offres sans réponse › » : la règle de Messages (src/offresSansReponse.js), seulement LUE et
              non vide ; le toucher ouvre Messages · Offres (la liste, puis le panneau de l'extension). */}
          {!lecture && offresSR && offresSR.n > 0 ? <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('osr.journee', { n: offresSR.n })} ton="ambre"
            valeur={offresSR.age ? tr('osr.age.' + offresSR.age.cle, { n: offresSR.age.n }) : ''}
            fin="chevron" onClick={offresSR.ouvrir} attrs={{ 'data-osr-journee': String(offresSR.n) }}/> : null}
          {/* (22 nov., choix n° 35) « Même photo sur deux annonces › » : la règle d'Annonces (src/photoEnDouble.js, le fichier exact) ;
              le toucher ouvre Annonces sur « Photo en double ». Rien n'est modifié ni relié. */}
          {!lecture && photoDouble && photoDouble.n > 0 ? <Rangee icone={<Icon name="image" size={22}/>} titre={photoDouble.n === 1 ? tr('photoDouble.journee1') : tr('photoDouble.journeeN', { n: photoDouble.n })} lignes={2}
            valeur={photoDouble.n === 1 ? numsPhotoDouble(photoDouble.groupes[0]) : ''}
            fin="chevron" onClick={photoDouble.ouvrir} attrs={{ 'data-photo-double-journee': String(photoDouble.n) }}/> : null}
        </Carte>
      );
    },
    // Rien à envoyer ni à retirer : à la place d'« À envoyer », UNE carte qui le dit (jamais deux cartes vides).
    envoyer: () => { const ech = (c) => (c.e && c.e.txt && !c.e.date ? c.e.txt : ''); const commun = texteCommun(montres.filter((c) => ech(c)), ech);
      // (7 déc., telephone-moins-texte — Julien : « pour le téléphone trop de texte ») « date limite à lire » sur CHAQUE ligne : la même
      // échéance (un mot, jamais une date) est écrite UNE fois sous le titre de la carte ; la ligne garde un point (le lecteur d'écran dit le mot).
      return (rien && !(n > 0) ? <Carte attrs={{ 'data-v2-bloc': 'rien', 'data-v2-rien': '' }}><Vide icone={<Icon name="check" size={40}/>} phrase={tr('v2.rien.titre')} detail={tr('v2.rien.sous')}/></Carte> : (
      <Carte titre={tr('v2.envoyer.titre')} n={nombre(n)} sousTitre={[alerteEnv ? alerteBlocs.txt : (affiche.sous || ''), commun].filter(Boolean).join(' · ')} tonSous={alerteEnv || commun ? 'ambre' : 'neutre'}
        action={null}   /* (1er déc., lot debutant-1) LE plein « Imprimer N » est le geste du jour, en tête de l'écran */
        attrs={{ 'data-v2-bloc': 'envoyer', 'data-v2-groupe': 'envoyer', 'data-v2-envoyer': String(n), 'data-v2-ecart': affiche.sous || '', 'data-v2-alerte': alerteEnv ? 'poster' : undefined, 'data-v2-bande': String(montres.length) }}>
        {montres.map((c) => (
          // (19 nov.) Le titre a SA ligne (2 au plus) et le prix à droite ; dessous « N° · échéance · transporteur ».
          // (30 déc., v18-lotapp) une vente en LOT : les photos de SES articles empilées, SES N° et une ligne par article (titre, taille).
          <Rangee key={c.cle} vignette={c.lot ? <PileLot lot={c.lot} PhotoVinted={Photo} taille={44}/> : image(c.photo, 44)} titre={c.titre || (c.num ? 'N° ' + c.num : tr('v2.dv.vente', { site: c.site || '' }))} lignes={2} plaque={<>{c.site ? <LogoSite site={c.site} taille={16}/> : null}{c.lot ? null : c.num ? <Plaque numero={c.num}/> : null}</>}
            pied={c.lot ? <ListeArticlesLot lot={c.lot} titre={c.titre} Numero={PlaqueLotJ}/> : null}
            sousTitre={[c.tr, c.compte].filter(Boolean).join(' · ')} pastilleSous={c.e && c.e.txt ? <>{c.e.anneau ? <AnneauDelai sorte="envoi" jours={c.e.anneau.jours} fenetre={DELAI_EXPEDITION_J} estimee={!!c.e.anneau.estimee} finMs={c.e.anneau.finMs} debutMs={c.e.anneau.debutMs} date={c.e.date ? c.e.txt : ''} attrs={{ 'data-v2-anneau': '' }}/> : null}{(commun && ech(c) === commun ? <PointDit texte={c.e.txt} ambre={!!c.e.ambre} attrs={{ 'data-v2-ech-commune': '' }}/> : <Pastille ton={c.e.ambre ? 'ambre' : 'neutre'}>{c.e.txt}</Pastille>)}</> : null}
            valeur={c.prix || ''} valeurForte onClick={() => onColis && onColis(c)} attrs={{ 'data-v2-colis': c.cle, 'data-v2-colis-presse': c.e && c.e.ambre ? '1' : undefined }}/>
        ))}
        {resteEnv > 0 ? <Rangee titre={tr('v2.bande.plus', { n: resteEnv })} fin="chevron" onClick={() => onColis && onColis(null)} attrs={{ 'data-n-plus': String(resteEnv) }}/> : null}
      </Carte>
    )); },
    retirer: () => (
      <Carte titre={tr('v2.retirer.titre')} n={nombre(nRet)} tonSous={retraits.premier && retraits.premier.ambre ? 'ambre' : 'neutre'}
        // (20 nov., chasse-bugs-2) Chaque nombre a SON pluriel : « 2 colis · 1 points » (l'ancienne clé accordait les points au nombre de colis).
        sousTitre={[pts.length ? tr('v2.retirer.resumeN', { n: nRet }) + ' · ' + tr('v2.retirer.points', { n: retraits.nPoints || 1 }) : tr('v2.retirer.resumeN', { n: nRet }), retraits.premier ? retraits.premier.txt : ''].filter(Boolean).join(' · ')}
        attrs={{ 'data-v2-bloc': 'retirer', 'data-v2-groupe': 'retirer', 'data-v2-alerte': alerteBlocs && alerteBlocs.id === 'retirer' ? 'retirer' : undefined }}>
        {ptsMontres.length ? ptsMontres.map((pt, k) => (
          <Rangee key={(pt.lieu || '?') + k} icone={<Icon name="pin" size={22}/>} titre={pt.lieu || tr('v2.retirer.pointInconnu')}
            valeur={pt.code ? <span data-v2-passe-code={pt.code}>{pt.code}</span> : ''} valeurForte fin="chevron" onClick={onRetraits}
            attrs={k === 0 ? { 'data-v2-passe-mini': '', 'data-v2-n': String(nRet), 'data-v2-passe-lieu': pt.lieu || '' } : null}/>
        )) : nRet ? <Rangee icone={<Icon name="pin" size={22}/>} titre={tr('v2.retirer.codesAVenir')} fin="chevron" onClick={onRetraits} attrs={{ 'data-v2-passe-mini': '', 'data-v2-n': String(nRet), 'data-v2-passe-lieu': '' }}/> : null}
        {restePts > 0 ? <Rangee titre={tr('v2.retirer.autresPoints', { n: restePts })} fin="chevron" onClick={onRetraits}/> : null}
        {/* (21 nov., ext. 5.411) LA PRÉVISION : les achats en route sous LEUR point (« Demain : 1 colis chez Relais X »), une date LUE
            seulement ; sans date lue, « En route : … » (src/relaisPrevision.js, la phrase publiée par l'écran des colis). */}
        {retraits && retraits.prevision ? <Rangee icone={<Icon name="truck" size={22}/>} titre={retraits.prevision.phrase} lignes={2} fin="chevron" onClick={onRetraits}
          attrs={{ 'data-journee-prevision': retraits.prevision.quand }}/> : null}
      </Carte>
    ),
    // (24 nov., livrable-2) Pendant la lecture, « Dernières ventes » tient sa place (cinq rangées en squelette) : à l'ordinateur,
    // arrivée après coup, elle poussait « Tes chiffres » de 330 px.
    ventes: () => (!lignesV.length && ventesAttente ? (
      <Carte titre={tr('v2.dv.titre')} attrs={{ 'data-v2-bloc-attente': 'ventes', 'aria-busy': 'true' }}>
        <div className="n-dv-attente" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="n-dv-os"><span className="n-os n-dv-os-photo"/><span className="n-dv-os-txt"><span className="n-os n-os-ligne" style={{ width: (62 - i * 6) + '%' }}/><span className="n-os n-os-second" style={{ width: '38%' }}/></span><span className="n-os n-os-ligne n-dv-os-prix"/></div>))}</div>
      </Carte>
    ) : (
      <Carte titre={tr('v2.dv.titre')} action={onVentes ? <LienEntete onClick={onVentes} attrs={{ 'data-v3-tout': 'ventes' }}>{tr('v3.tout')}</LienEntete> : null} attrs={{ 'data-v2-bloc': 'ventes', 'data-v2-dernieres': String(lignesV.length) }}>
        {/* (24 nov., visuel-jeu — « comme un inventaire ») Les dernières ventes en TUILES : la photo (celle que la source a trouvée
            par identité), l'étiquette du N°, le prix et « il y a » dessous ; défilement de côté au téléphone. */}
        {lignesV.length ? <div className="n-inventaire" data-n-jeu="ventes" role="group" aria-label={tr('v2.dv.titre')}>
          {lignesV.map((l, k) => (
            <CaseInventaire key={l.cle} i={k} arrive={ventesArrivent} onClick={l.ouvrir || onVentes} attrs={{ 'data-v2-vente': l.cle, 'data-n-vente-tx': l.tx || undefined,
              'aria-label': [l.titre || tr('v2.dv.vente', { site: l.site || tr('pf.autreSite') }), l.num ? 'N°' + l.num : '', l.prix, ilYaCourt(l.ts)].filter(Boolean).join(' · ') }}>
              <TuilePaire photo={l.photo || ''} numero={l.num || ''} icone={l.photo ? '' : 'cash'} genre="vente" Icon={Icon} taille="xl" Photo={Photo}/>
              <span className="n-inventaire-prix">{l.site ? <LogoSite site={String(l.site).toLowerCase()} taille={14}/> : null}<span>{l.prix || '—'}</span></span>
              {/* (25 nov., « trop de texte ») L'âge de chaque vente quitte la tuile : elles sont rangées de la plus récente à la plus
                  ancienne, et l'âge reste dans le nom de la tuile (aria-label) et dans Ventes. */}
            </CaseInventaire>
          ))}
        </div> : null}
        {ventes && Array.isArray(ventes.pasRelues) && ventes.pasRelues.length ? <React.Suspense fallback={null}><NoteVentesPasRelues liste={ventes.pasRelues} lieu="journee"/></React.Suspense> : null}
        {aVenirLu && !aPilotage ? <Rangee titre={tr('v2.dv.aVenir')} valeur={(aVenir.partiel ? tr('journee.moins') + ' ' : '') + aVenir.texte} fin="chevron" onClick={aVenir.ouvrir} attrs={{ 'data-v2-avenir': cents(aVenir.valeur) }}/> : null}
      </Carte>
    )),
    // LA COURBE DES 30 JOURS (vendu par jour) : toucher ou glisser choisit un jour ; ses chiffres dans l'en-tête.
    courbe: () => {
      const L = courbe && Array.isArray(courbe.jours) ? courbe.jours : [];
      const k = jour == null || jour >= L.length ? L.length - 1 : jour, j = L[k] || null;
      const quand = j ? new Date(j.de).toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'short' }) : '';
      const sous = !j ? '' : j.v == null ? quand + ' · —' : [quand, (j.partiel ? tr('journee.moins') + ' ' : '') + montant(j.v), j.n != null ? tr('v2.comptes.ventes', { n: j.n }) : ''].filter(Boolean).join(' · ');
      return (
        <Carte titre={tr('v2.courbe.titre')} sousTitre={sous} attrs={{ 'data-v2-bloc': 'courbe', 'data-v2-courbe': L.map((x) => cents(x.v)).join(','), 'data-v2-courbe-jour': j ? j.cle : '' }}>
          <Courbe libelle={tr('v2.courbe.titre')} choisie={k} onChoisir={setJour} barres={L.map((x) => ({ cle: x.cle, valeur: x.v, libelle: new Date(x.de).toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + (x.v == null ? '—' : montant(x.v)) }))}/>
          <Rangee titre={tr('v2.courbe.voir')} fin="chevron" onClick={onVentes}/>
        </Carte>
      );
    },
    // PAR COMPTE ET PAR SITE, sur la période choisie (la règle de « Quel compte vend le mieux »).
    comptes: () => {
      const L = comptes && comptes[p] ? comptes[p].slice(0, 6) : [];
      return (
        <Carte titre={tr('v2.comptes.titre')} sousTitre={tr('v2.stats.' + p)} attrs={{ 'data-v2-bloc': 'comptes', 'data-v2-comptes': L.map((x) => x.cle + ':' + cents(x.v) + ':' + (x.n == null ? '' : x.n)).join(',') }}>
          {L.length ? L.map((x) => (
            <Rangee key={x.cle} titre={x.nom} sousTitre={[x.site !== x.nom ? x.site : '', x.n != null ? tr('v2.comptes.ventes', { n: x.n }) : ''].filter(Boolean).join(' · ')}
              valeur={x.v == null ? '—' : (x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v)} valeurForte
              // (29 déc., coutures-aujourdhui) la rangée d'un compte eBay ouvrait Ventes · Vinted (`onVentes` = cat_ventes) : les ventes de SON site.
              onClick={() => { const cs = cleDeSite(x.site); if (!(cs && allerVentesSite(cs, { onNav, estBientot: estBientotIci })) && onVentes) onVentes(); }}
              attrs={{ 'data-v2-compte-site': cleDeSite(x.site) || '' }}/>
          )) : <Rangee titre={comptes ? tr('v2.comptes.vide') : tr('v2.jour.pasSu')}/>}
        </Carte>
      );
    },
    // SUR TES ANNONCES AUJOURD'HUI : ce que l'extension a capté depuis minuit (offres, messages) ; les favoris : pas captés.
    annonces: () => {
      const C = capte || null;
      const v = (x) => (C && x != null ? nombre(x) : null);
      const raison = C ? tr('v2.capte.pasCapte') : tr('v2.capte.pasLu');
      return (
        <Carte titre={tr('v2.capte.titre')} attrs={{ 'data-v2-bloc': 'annonces', 'data-v2-capte': C ? [C.offres, C.messages].join(',') : '' }}>
          <Faits colonnes={3}>
            <Fait libelle={tr('v2.capte.favoris')} valeur={v(C && C.favoris)} detail={C && C.favoris != null ? '' : raison}/>
            <Fait libelle={tr('v2.capte.offres')} valeur={v(C && C.offres)} detail={C ? '' : raison} onModifier={onMessages}/>
            <Fait libelle={tr('v2.capte.messages')} valeur={v(C && C.messages)} detail={C ? '' : raison} onModifier={onMessages}/>
          </Faits>
        </Carte>
      );
    },
    // CE QUE VRM A FAIT AUJOURD'HUI, en une ligne (les gestes acceptés du journal) ; « — » si rien.
    vrm: () => {
      const L = Array.isArray(vrm) ? vrm : null;
      const texte = !L ? '—' : L.length ? L.map((x) => tr('v2.vrm.' + x.cle, { n: x.n })).join(' · ') : '—';
      return (
        <Carte titre={tr('v2.vrm.titre')} attrs={{ 'data-v2-bloc': 'vrm', 'data-v2-vrm': L ? L.map((x) => x.cle + ':' + x.n).join(',') : '' }}>
          <Rangee titre={texte} lignes={2} sousTitre={!L ? tr('v2.vrm.pasLu') : L.length ? '' : tr('v2.vrm.rien')} fin="chevron" onClick={onJournal}/>
        </Carte>
      );
    },
    // (19 nov., « tu peux trouver mieux, peut-être d'autres stats ») — chaque carte dit pourquoi quand elle n'a rien.
    // STOCK EN LIGNE : en ligne · au prix d'achat (« au moins … · sur N » quand des prix manquent).
    stock: () => {
      const S2 = stats2 && stats2.stock;
      const detailA = !S2 ? '' : S2.achat == null ? tr('v2.st.raison.' + (S2.raisonAchat || 'achats')) : S2.achatPartiel ? tr('v2.st.auMoinsSur', { k: nombre(S2.achatNPrix || 0), n: nombre(S2.achatN || 0) }) : tr('v2.st.surN', { n: nombre(S2.achatN || 0) });
      const ouvrir = onNav ? () => onNav('cat_annonces') : null;
      // (20 nov., « ce qui manque ») AU PRIX AFFICHÉ : la publication d'Annonces (src/stockValeurAffiche.js) — une paire comptée
      // une fois même sur plusieurs sites, prix Vinted sinon le plus bas (dit), « au moins … sur N » quand un prix manque.
      const VA = S2 && S2.affiche;
      const detailP = !VA ? tr('v2.st.raison.annonces') : [VA.auMoins ? tr('v2.st.auMoinsSur', { k: nombre(VA.nPrix || 0), n: nombre(VA.n || 0) }) : tr('v2.st.surN', { n: nombre(VA.n || 0) }), tr('cqm.stock.source')].join(' · ');
      return (
        <Carte titre={tr('v2.st.stock.titre')} attrs={{ 'data-v2-bloc': 'stock', 'data-v2-stock': S2 ? [S2.enLigne == null ? '' : S2.enLigne, cents(S2.achat)].join(',') : '',
          'data-v2-stock-affiche': VA && VA.centimes != null ? [VA.centimes, VA.n, VA.nPrix].join(',') : '' }}>
          <Faits colonnes={3}>
            <Fait libelle={tr('v2.st.stock.enLigne')} valeur={S2 && S2.enLigne != null ? nombre(S2.enLigne) : null} detail={S2 && S2.enLigne == null ? (S2.raisonEnLigne || tr('v2.jour.pasSu')) : ''} onModifier={ouvrir}/>
            <Fait libelle={tr('cqm.stock.affiche')} valeur={VA && VA.centimes != null ? (VA.auMoins ? tr('journee.moins') + ' ' : '') + montant(VA.centimes / 100) : null} detail={detailP} onModifier={ouvrir} attrs={{ 'data-v2-stock-prix': VA && VA.centimes != null ? String(VA.centimes) : '' }}/>
            <Fait libelle={tr('v2.st.stock.achat')} valeur={S2 && S2.achat != null ? montant(S2.achat) : null} detail={detailA} onModifier={ouvrir}/>
          </Faits>
        </Carte>
      );
    },
    // VITESSE DE VENTE : le délai médian mise en ligne → vente (période choisie, « sur N »), l'écoulement sur 30 jours.
    vitesse: () => {
      const P = stats2 && stats2.parPeriode ? stats2.parPeriode[p] : null, Vt = P && P.vitesse, E = stats2 && stats2.ecoulement;
      const ouvrir = onNav ? () => onNav('stats') : null;
      return (
        <Carte titre={tr('v2.st.vitesse.titre')} sousTitre={tr('v2.stats.' + p)} attrs={{ 'data-v2-bloc': 'vitesse', 'data-v2-vitesse': [Vt && Vt.mediane != null ? Vt.mediane : '', E ? E.pct : ''].join(',') }}>
          <Faits colonnes={2}>
            <Fait libelle={tr('v2.st.vitesse.delai')} valeur={Vt && Vt.mediane != null ? tr('v2.st.jours', { n: Math.round(Vt.mediane), j: nombre(Math.round(Vt.mediane)) }) : null}
              detail={!stats2 || stats2.parPeriode === undefined ? tr('v2.jour.lecture') : !P ? tr('v2.st.raison.releve') : Vt && Vt.mediane != null ? tr('v2.st.mediane', { k: nombre(Vt.nDelai), n: nombre(Vt.n) }) : tr('v2.st.raison.dates')} onModifier={ouvrir}/>
            <Fait libelle={tr('v2.st.vitesse.ecoulement')} valeur={E ? E.pct + ' %' : null} detail={E ? tr('v2.st.ecoulementSur', { v: nombre(E.ventes), n: nombre(E.enLigne) }) : tr('v2.st.raison.ecoulement')} onModifier={ouvrir}/>
          </Faits>
        </Carte>
      );
    },
    // PRÉVISION DU MOIS : la règle d'Argent, avec sa fourchette (« entre … et … »).
    prevision: () => {
      const Pv = stats2 && stats2.prevision;
      const e = (c) => montant(Math.round(c / 100));
      const ok = !!Pv && Pv.etat === 'ok' && Pv.centre != null;
      const raison = !Pv || Pv.etat === 'encours' ? tr('v2.jour.lecture') : Pv.etat === 'tot' ? tr('v2.st.prev.tot', { n: Pv.joursManquants || 0 }) : Pv.etat === 'rien' ? tr('v2.st.prev.rien') : tr('v2.jour.pasSu');
      return (
        <Carte titre={tr('v2.st.prev.titre')} attrs={{ 'data-v2-bloc': 'prevision', 'data-v2-prevision': ok ? [Pv.centre, Pv.bas, Pv.haut].join(',') : '' }}>
          <Faits colonnes={2}>
            <Fait libelle={tr('v2.st.prev.vers')} valeur={ok ? (Pv.partiel ? tr('journee.moins') + ' ' : '') + e(Pv.centre) : null} detail={ok ? tr('v2.st.prev.entre', { bas: e(Pv.bas), haut: e(Pv.haut) }) : raison} onModifier={onNav ? () => onNav('compta') : null}/>
            <Fait libelle={tr('v2.st.prev.deja')} valeur={Pv && Pv.cumul != null ? e(Pv.cumul) : null} detail={Pv && Pv.cumul != null ? tr('v2.st.prev.jours', { n: Pv.jours, m: Pv.joursMois }) : raison} onModifier={onNav ? () => onNav('compta') : null}/>
          </Faits>
        </Carte>
      );
    },
    // MARGE : bénéfice brut ÷ CA des ventes au prix d'achat connu (période choisie), « sur N ventes au prix connu ».
    marge: () => {
      const P = stats2 && stats2.parPeriode ? stats2.parPeriode[p] : null, M = P && P.marge;
      const ouvrir = onNav ? () => onNav('stats') : null;
      return (
        <Carte titre={tr('v2.st.marge.titre')} sousTitre={tr('v2.stats.' + p)} attrs={{ 'data-v2-bloc': 'marge', 'data-v2-marge': M && M.pct != null ? String(M.pct) : '' }}>
          <Faits colonnes={2}>
            <Fait libelle={tr('v2.st.marge.pct')} valeur={M && M.pct != null ? nombre(M.pct) + ' %' : null} detail={!P ? tr('v2.st.raison.releve') : M && M.pct != null ? tr('v2.st.marge.sur', { k: nombre(M.nCout), n: nombre(M.n) }) : (M && M.n ? tr('v2.st.raison.achats') : tr('v2.comptes.vide'))} onModifier={ouvrir}/>
            <Fait libelle={tr('v2.stats.beneficeBrut')} valeur={M && M.brut != null ? montant(M.brut) : null} detail={M && M.brut != null ? '' : ' '} onModifier={ouvrir}/>
          </Faits>
        </Carte>
      );
    },
    // MARQUES : les ventes de la période par la marque LUE de l'annonce (jamais devinée) ; le reste « sans marque lue ».
    marques: () => {
      const P = stats2 && stats2.parPeriode ? stats2.parPeriode[p] : null, Q = P && P.marques;
      const L = Q ? Q.top : [];
      return (
        <Carte titre={tr('v2.st.marques.titre')} sousTitre={tr('v2.stats.' + p)} attrs={{ 'data-v2-bloc': 'marques', 'data-v2-marques': L.map((x) => x.k + ':' + cents(x.ca) + ':' + x.n).join(',') }}>
          {L.length ? L.map((x) => <Rangee key={x.k} titre={x.k} sousTitre={tr('v2.comptes.ventes', { n: x.n })} valeur={montant(x.ca)} valeurForte onClick={onNav ? () => onNav('stats') : null}/>)
            : <Rangee titre={!P ? tr('v2.st.raison.releve') : tr('v2.st.marques.aucune')}/>}
          {Q && Q.sansMarque ? <Rangee titre={tr('v2.st.marques.sans', { n: Q.sansMarque })}/> : null}
          {Q && Array.isArray(Q.nonFournie) && Q.nonFournie.length ? <div data-v2-marques-non-fournie={Q.nonFournie.join(',')}><Rangee titre={tr('sts.marqueNonFournie', { sites: Q.nonFournie.join(', ') })}/></div> : null}
        </Carte>
      );
    },
    // PAIRES QUI DORMENT : en ligne depuis plus de 30 jours sans vente (la publication d'Annonces) ; toucher ⇒ la liste.
    dorment: () => {
      const D = stats2 && stats2.dorment;
      return (
        <Carte titre={tr('v2.st.dorment.titre')} attrs={{ 'data-v2-bloc': 'dorment', 'data-v2-dorment': D && D.valeur != null ? String(D.valeur) : '' }}>
          <Rangee icone={<Icon name="sleep" size={22}/>} titre={D && D.valeur != null ? (D.partiel ? tr('journee.moins') + ' ' : '') + tr('v2.st.dorment.n', { n: D.valeur }) : '—'}
            sousTitre={D && D.valeur != null ? tr('v2.st.dorment.sous') : (D && D.raison) || tr('v2.jour.pasSu')} fin="chevron" onClick={onDorment}/>
        </Carte>
      );
    },
    // ARGENT À VENIR : la règle d'Argent (`attente`).
    avenir: () => {
      const A = stats2 && stats2.avenir;
      return (
        <Carte titre={tr('v2.dv.aVenir')} attrs={{ 'data-v2-bloc': 'avenir', 'data-v2-avenir2': A && A.valeur != null ? cents(A.valeur) : '' }}>
          <Rangee icone={<Icon name="euro" size={22}/>} titre={A && A.valeur != null ? (A.partiel ? tr('journee.moins') + ' ' : '') + montant(A.valeur) : '—'}
            sousTitre={A && A.valeur != null ? tr('v2.st.avenir.sous') : (A && A.raison) || tr('v2.jour.pasSu')} fin="chevron" onClick={onAVenir}/>
        </Carte>
      );
    },
    // VUES ET FAVORIS (20 nov., « ce qui manque ») : la publication d'Annonces (src/vuesFavoris.js) — les totaux des annonces
    // EN LIGNE lus dans le dressing (aucune requête de plus), « + N aujourd'hui » (le dernier point d'avant aujourd'hui), « sur N
    // annonces » ; jamais publiée ⇒ « — · ouvre Annonces » ; aucun chiffre lu ⇒ « — · pas fourni par le site ». Jamais un 0 inventé.
    vues: () => {
      const W = stats2 && stats2.vues;
      const ouvrir = onNav ? () => onNav('cat_annonces') : null;
      const signe = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nombre(Math.abs(x));
      const fait = (cle, X) => {
        const val = X && X.total != null ? (W.manque ? tr('journee.moins') + ' ' : '') + nombre(X.total) : null;
        const detail = !W ? tr('v2.st.raison.annonces') : !X || X.total == null ? tr('cqm.pasFourni')
          : [X.gagnes != null ? tr('cqm.vues.aujourdhui', { s: signe(X.gagnes) }) : '', tr('cqm.vues.sur', { n: X.n })].filter(Boolean).join(' · ');
        return <Fait libelle={tr('v2.st.vues.' + cle)} valeur={val} detail={detail} onModifier={ouvrir} attrs={{ 'data-v2-vues-fait': cle, 'data-v2-vues-total': X && X.total != null ? String(X.total) : '', 'data-v2-vues-gagnes': X && X.gagnes != null ? String(X.gagnes) : '' }}/>;
      };
      return (
        <Carte titre={tr('v2.st.vues.titre')} attrs={{ 'data-v2-bloc': 'vues', 'data-v2-vues': W ? 'lu' : 'passu' }}>
          <Faits colonnes={2}>
            {fait('vues', W && W.vues)}
            {fait('favoris', W && W.favoris)}
          </Faits>
          {/* (17 déc., lot stats-tous-sites) PAR SITE : les vues de chaque site lu ; un site qui ne les donne pas le dit (« pas
              fourni par Vestiaire »), un site pas lu dit « pas lu » — jamais 0. Même publication (`parSite`), même somme. */}
          {W && W.parSite ? (
            <ul className="n-v2-vues-sites" aria-label={tr('sts.parSite')} data-v2-vues-sites="">
              {['vinted', 'leboncoin', 'ebay', 'vestiaire'].filter((s) => (W.parSite[s] && W.parSite[s].n > 0) || (W.manqueSites || []).includes(s)).map((s) => {
                const X = W.parSite[s];
                const pasLu = !X;
                const fourni = !pasLu && X.vuesFournies !== false;
                const v = !pasLu && fourni && X.vues && X.vues.total != null ? X.vues.total : null;
                return (
                  <li key={s} data-v2-vues-site={s} data-v2-vues-site-total={v == null ? '' : String(v)}>
                    <LogoSite site={s} taille={16}/>
                    <span className="n-v2-vues-site-val">{v != null ? nombre(v) : '—'}</span>
                    <span className="n-v2-vues-site-dit">{pasLu ? tr('sts.pasLu') : !fourni ? tr('sts.pasFourni', { site: NOM_SITE_VUES[s] }) : v == null ? tr('sts.pasLu') : tr('sts.vues.sur', { n: X.n })}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Carte>
      );
    },
    // Un retour à déposer aujourd'hui ou demain n'a pas de carte à lui : UNE rangée, en fin de page.
    retour: () => (
      <Carte attrs={{ 'data-v2-bloc': 'retour' }}>
        <Rangee icone={<Icon name="restore" size={22}/>} titre={tr('v2.alerte.retourTitre')} sousTitre={alerteBlocs.txt} ton="ambre" fin="chevron" onClick={alerteBlocs.faire} attrs={{ 'data-v2-alerte': 'retour' }}/>
      </Carte>
    ),
  };
  const presents = { colis: true, chiffres: !!chiffres, envoyer: n > 0 || rien, retirer: !!nRet || !!(retraits && retraits.prevision), ventes: lignesV.length > 0 || aVenirLu || ventesAttente, courbe: !!courbe, comptes: true, annonces: true, vrm: true, stock: true, vitesse: true, prevision: true, marge: true, marques: true, dorment: true, avenir: true, vues: true, retour: !!alerteBlocs && alerteBlocs.id === 'retour' };
  // L'ordre et les cartes montrées sont LES SIENS (« Personnaliser », `vrm_aujourdhui_cartes`, synchronisé) ; avant que
  // les lectures soient là, seules les chiffres sont montrés à leur taille (rien qui saute ensuite).
  const montrees = choix.ordre.filter((k) => choix.montrees.has(k) && presents[k] && (k === 'chiffres' || k === 'colis' || pret || (k === 'ventes' && (ventesAttente || lignesV.length > 0))));   // (25 nov.) les lignes déjà vues restent montrées
  // « PERSONNALISER » (19 nov., « ça doit être bien fait ») : retirer / ajouter / déplacer ; l'écran derrière suit en direct.
  const poser = (ordre, m) => { if (cartes && cartes.poser) cartes.poser({ ordre, montrees: CARTES_AUJOURDHUI.filter((x) => m.has(x)) }); };
  const basculer = (k) => { const m = new Set(choix.montrees); if (m.has(k)) m.delete(k); else m.add(k); poser(choix.ordre, m); };
  // Déplacer parmi les cartes MONTRÉES : l'ordre complet garde les autres à leur place relative.
  const deplacerMontree = (de, vers) => {
    const vis = choix.ordre.filter((k) => choix.montrees.has(k));
    const a = vis[de], b = vis[vers]; if (!a || !b || a === b) return;
    const o = choix.ordre.filter((k) => k !== a); const ib = o.indexOf(b);
    o.splice(vers > de ? ib + 1 : ib, 0, a);
    poser(o, choix.montrees);
  };
  const deposer = (a, b) => { const vis = choix.ordre.filter((k) => choix.montrees.has(k)); deplacerMontree(vis.indexOf(a), vis.indexOf(b)); };
  const parDefaut = () => { setDefait({ ordre: [...choix.ordre], montrees: [...choix.montrees], id: Date.now() }); poser([...CARTES_AUJOURDHUI], new Set(CARTES_DEFAUT)); };
  // Ce que montre chaque carte, en une phrase, et l'aperçu de sa valeur actuelle.
  const ICONES = { colis: 'truck', chiffres: 'chart', envoyer: 'truck', retirer: 'pin', stock: 'box', vitesse: 'clock', prevision: 'target', courbe: 'chart', ventes: 'bag', comptes: 'users',
    marge: 'balance', marques: 'tag', dorment: 'sleep', avenir: 'euro', annonces: 'heart', vues: 'eye', vrm: 'check' };
  const S2 = stats2 || {};
  const apercu = (k) => {
    try {
      const st = chiffres && chiffres.stats ? chiffres.stats[p] : null;
      if (k === 'chiffres') return st && st.vendu.valeur != null ? montant(st.vendu.valeur) : '—';
      if (k === 'colis') return n == null && nRet == null ? '—' : [n == null ? '—' : nombre(n), nRet == null ? '—' : nombre(nRet)].join(' · ');
      if (k === 'envoyer') return n == null ? '—' : nombre(n);
      if (k === 'retirer') return nRet == null ? '—' : nombre(nRet);
      if (k === 'stock') return S2.stock && S2.stock.enLigne != null ? nombre(S2.stock.enLigne) : '—';
      if (k === 'vitesse') { const V = S2.parPeriode && S2.parPeriode[p] && S2.parPeriode[p].vitesse; return V && V.mediane != null ? tr('v2.st.jours', { n: Math.round(V.mediane), j: nombre(Math.round(V.mediane)) }) : '—'; }
      if (k === 'prevision') return S2.prevision && S2.prevision.etat === 'ok' ? montant(Math.round(S2.prevision.centre / 100)) : '—';
      if (k === 'courbe') return courbe && courbe.jours ? String(courbe.jours.length) + ' j' : '—';
      if (k === 'ventes') return nombre(lignesV.length);
      if (k === 'marge') { const M = S2.parPeriode && S2.parPeriode[p] && S2.parPeriode[p].marge; return M && M.pct != null ? nombre(M.pct) + ' %' : '—'; }
      if (k === 'dorment') return S2.dorment && S2.dorment.valeur != null ? nombre(S2.dorment.valeur) : '—';
      if (k === 'avenir') return S2.avenir && S2.avenir.valeur != null ? montant(S2.avenir.valeur) : '—';
      if (k === 'annonces') return capte ? nombre((capte.offres || 0) + (capte.messages || 0)) : '—';
      if (k === 'vrm') return Array.isArray(vrm) ? nombre(vrm.reduce((t, x) => t + x.n, 0)) : '—';
      return '—';
    } catch (_) { return '—'; }
  };
  const element = (k) => ({ cle: k, nom: tr('v2.perso.carte.' + k), phrase: tr('v2.perso.phrase.' + k), apercu: apercu(k), icone: <Icon name={ICONES[k] || 'check'} size={18}/> });
  const visibles = choix.ordre.filter((k) => choix.montrees.has(k));
  const aAjouter = choix.ordre.filter((k) => !choix.montrees.has(k));
  const libellesListe = { retirer: (x) => tr('v2.perso.retirerX', { x }), ajouter: (x) => tr('v2.perso.ajouterX', { x }), deplacer: (x) => tr('v2.perso.deplacerX', { x }), monter: tr('v2.perso.monter'), descendre: tr('v2.perso.descendre') };
  const enregistrerObjectif = () => { if (!objectif || !objectif.enregistrer) return; if (objectif.enregistrer(saisie, typeObj)) setObjOuvert(false); else setSaisieKo(true); };
  // Les mesures proposées : Vendu et Bénéfice ; un objectif posé ailleurs en ventes ou en reçu garde la sienne.
  const typesObj = ['ca', 'benefice', ...(objectif && (objectif.type === 'ventes' || objectif.type === 'recu') ? [objectif.type] : [])];
  const retenirDessous = !pret && ceMatin !== undefined && !placeConnue(PLACE_CE_MATIN);
  // ⚠️⚠️ (8 déc., maquette v3 de Julien — « Tout doit être comme ça appliqué ») AU TÉLÉPHONE, Aujourd'hui est EXACTEMENT la maquette
  // (boutons10/v3.png) : sous la tête et la ligne d'alerte (la coque, src/App.jsx), le PORTE-MONNAIE VINTED (En attente ·
  // Disponible), les CHIFFRES (Jour · Mois, quatre tuiles : Vendu, Ventes, Brut, Net, la forme des 7 jours sous les trois
  // premières), les DERNIÈRES VENTES en quatre photos (« Tout › ») — et RIEN d'autre. Ce qui en est parti reste joignable :
  // Imprimer (Ventes, « Imprimer N bordereaux »), Ce matin (Messages dans la tête ; bordereaux dans Ventes ; retraits dans Achats),
  // le graphique et l'objectif (Argent), Relier (Achats), Statistiques (Menu). CHAQUE BLOC A SA TAILLE FINALE DÈS LA PREMIÈRE
  // IMAGE (Julien, vidéo de son iPhone : « ça bouge quand ça charge ») : le porte-monnaie et les tuiles sont toujours posés
  // (« — » tant que rien n'est lu, jamais un faux 0), la rangée des quatre photos est réservée (une case vide reste une case).
  // Banc : onglets-v3 (V1 « vrai téléphone »), meme-contenu (la liste de la maquette).
  // ⚠️⚠️⚠️ (9 déc., maquette v4 VALIDÉE par Julien — « Ok pour ça », « Fais tout parfaitement, tu appliques ça maintenant ») AU
  // TÉLÉPHONE, Aujourd'hui est EXACTEMENT la maquette (docs/design/maquettes-validees/v4/proposition-aujourdhui.png) : sous la tête
  // (2 ronds : Scanner, Messages), « Vendu cette semaine » en GRAND CHIFFRE (« N ventes · ±N % », le vert seulement pour un écart
  // positif), la COURBE des 7 jours, LE bouton blanc « Imprimer N bordereaux », En attente · Disponible (le porte-monnaie Vinted),
  // DERNIÈRES VENTES en quatre photos — et RIEN d'autre (Julien : « on ne doit pas avoir d'infos de merde »). Ce qui en est parti
  // reste joignable : « N choses à régler » (Messages, en tête), Jour/Mois et Brut/Net (Argent), le reste des chiffres (Statistiques).
  // TAILLES FIXES (Julien : « les boutons doivent être figés ») : chaque bloc a sa hauteur dès la première image (src/natif/v4.css) ;
  // pas encore lu = squelette de la même taille, pas su = « — » (§5) ; le bouton reste à sa place, éteint, quand rien n'est à imprimer.
  // Les nombres viennent des MÊMES sources qu'avant (`chiffres.stats.semaine`, `courbe.jours`, `plein`, `porteMonnaie`, `ventes`).
  // (10 déc., bugs iPhone) UN NOUVEAU VENDEUR SANS AUCUN COMPTE RELIÉ (les quatre sites lus, aucun compte : src/aucunCompte.js) :
  // « Vendu cette semaine », En attente · Disponible et les ventes restaient en attente pour toujours — rien ne viendrait. L'état
  // vide v4 : un titre, une ligne, LE bouton « Relier un compte ». « Bien démarrer » (`haut`) reste au-dessus.
  if (!ordinateur && aucunCpt === true) {
    return (
      <Page titre={titre} attrs={{ 'data-v2-ecran': 'aujourdhui', 'data-espace': 'journee', 'data-v3-journee': '', 'data-v4-journee': '', 'data-v4-sans-compte': '' }}>
        <div className="n-v4-journee">
          {/* (12 déc., premier-contact — revue) Avec « Bien démarrer » au-dessus, le titre et la ligne de l'état vide redisaient
              « Relie ton premier compte » : il ne reste que LE plein. Sans la liste (fermée par sa croix), l'état vide entier.
              (17 déc., banc bugs-iphone-10dec B9) `haut` est un fragment toujours posé (retraits, reprise, Bien démarrer), même
              quand rien n'y est rendu : le tester cachait le titre et la ligne sans liste au-dessus (un bouton seul, muet). C'est
              la liste RENDUE qui les cache (src/natif/v4.css, `[data-ux-bien-demarrer]`). */}
          <VideV4 titre={tr('v4.vide.compte.titre')} ligne={tr('v4.vide.compte.ligne')} bouton={tr('commun.relierCompte')}
            onClick={onNav ? () => onNav('messites') : null} attrs={{ 'data-v4-vide': 'sans-compte' }}/>
          <EtapesVide/>
        </div>
      </Page>
    );
  }
  // ⚠️⚠️ (14 déc., ordi-sobre — Julien : « je veux que ce soit pareil que l'iPhone », « même le rendu est moins beau que sur
  // iPhone ») À L'ORDINATEUR AUSSI, Aujourd'hui est la maquette v4 — la validée pour l'ordinateur (docs/design/maquettes-validees/v4/
  // png/50-ordi-aujourdhui.jpg) : les MÊMES composants que le téléphone (GrandChiffre, CourbeSept, BoutonBlanc, DuoCases, Lab,
  // PhotosQuatre, AujourdhuiV4Plus), posés en deux colonnes (le chiffre, la courbe et LE bouton blanc à gauche ; le porte-monnaie
  // et les dernières ventes à droite). L'ancienne grille de cartes de l'ordinateur ne se montre plus (elle reste plus bas, pour
  // l'état sans compte). Les nombres viennent des mêmes sources : rien n'est recalculé.
  // (24 déc., nouvel-utilisateur — audit du parcours d'un compte neuf) DES COMPTES, MAIS RIEN DE LU (aucun dressing, aucune vente,
  // aucun achat rangé, aucun autre site : src/rienLu.js, PROUVÉ) : « — » partout, deux graphiques vides, des cases sans valeur et
  // « Imprimer les bordereaux » avec 0 bordereau ne disaient rien d'utile. L'état vide v4, comme sans compte : un titre, une ligne,
  // LE plein = le premier geste utile (Brancher l'extension, ou Ouvrir Vinted si elle répond ici), et « Créer une nouvelle
  // annonce » (créer ne dépend d'aucune lecture). La 1re lecture rangée ramène l'écran habituel (rienLu relu au signal).
  if (rienLu === true && aucunCpt !== true) {
    return (
      <Page titre={titre} attrs={{ 'data-v2-ecran': 'aujourdhui', 'data-espace': 'journee', 'data-v3-journee': '', 'data-v4-journee': '', 'data-v4-rien-lu': '' }}>
        <div className="n-v4-journee" data-v4-rien-lu-corps="">
          {coqueOrdi ? <header className="n-tb-tete" data-tb-tete-tablette=""><div className="n-tb-gauche"><span className="n-tb-titre-l"><h1 className="n-tb-titre">{titre}</h1>{aide}</span></div>{teteDroite}</header> : null}
          {ordinateur ? <div data-tb="alertes"><LigneAlertes Icon={Icon}/></div> : null}
          {(() => { const g = texteGesteRienLu(gesteRienLu ? gesteRienLu.cle : ''); return (
          <VideV4 titre={tr('v4.vide.rienLu.titre')} ligne={tr(g.ligne)}
            bouton={tr(g.bouton)}
            icone={<Icon name={g.icone} size={19}/>}
            onClick={gesteRienLu ? gesteRienLu.faire : null} attrs={{ 'data-v4-vide': 'rien-lu', 'data-v4-rien-lu-geste': gesteRienLu ? gesteRienLu.cle : '' }}/>
          ); })()}
          <Groupe><Rangee icone={<Icon name="camera" size={22}/>} titre={tr('v2.creerAnnonce')} fin="chevron" onClick={() => ouvrirPreparerPhotos()} attrs={{ 'data-na-creer': 'aujourdhui' }}/></Groupe>
        </div>
      </Page>
    );
  }
  if (!ordinateur || aucunCpt !== true) {
    const v4 = lignesV.slice(0, coqueOrdi ? 6 : 4);
    const ferme = calculs === false;   // (31 déc.) les sommes ne sont pas dans son offre : un cadenas à LEUR place, la même mise en page
    const inclus = ferme ? tr('calculs.inclusCourt', { offre: tr(cleNomOffre(OFFRE_CIBLE_CALCULS)) }) : '';
    const versOffre = () => ouvrirOffres(OFFRE_CIBLE_CALCULS);
    const lu = !!(chiffres && chiffres.etat === 'lu' && chiffres.stats && chiffres.stats.semaine);
    const S = lu ? chiffres.stats.semaine : null;
    const V = S ? S.vendu : null;
    const [nV, uV] = V && V.valeur != null ? coupe(montant(V.valeur)) : [null, ''];
    const valeurV = baseKOJ && !lu ? null : chiffres && chiffres.etat === 'encours' && !lu ? undefined : nV;
    const nbV = S && S.ventes && S.ventes.valeur != null ? S.ventes.valeur : null;
    // (17 déc., finitions — Julien : « fais pas le inférieur ou égal ») Un vendu partiel : la somme CONNUE en grand, le libellé
    // inchangé, et ce qui manque NOMMÉ dessous (« 3 ventes sans montant », « second_compte pas lu ») — plus « pas tout lu » (§5).
    const manqueV = V && V.partiel ? texteManque(V.manque) : V && V.valeur == null && V.note ? V.note : '';   // (1er janv. 2027) un « — » dit sa raison
    const enLectureV = !!(V && V.partiel && V.manque && (V.manque.attente || (Array.isArray(V.manque.pasLus) && V.manque.pasLus.includes('lecture en cours'))));
    const signe = (x) => (x > 0 ? '+' : x < 0 ? '\u2212' : '\u00b1') + nombre(Math.abs(x)) + ' %';
    // (24 déc., aujourdhui-finitions — capture de Julien : « 6 ventes · −59 % », −59 % par rapport à quoi ?) L'écart DIT à quoi il
    // se compare : la semaine passée coupée au MÊME MOMENT (`statsPeriodes`, `precedente`) — « vs sem. passée, même heure » à l'œil (31 déc. : avant, l'œil lisait la semaine entière), la phrase
    // entière au lecteur d'écran. Un chiffre qu'on ne peut pas vérifier est invendable (CLAUDE.md §2.7).
    const ecart = S && S.ecart != null ? { texte: signe(S.ecart), bon: S.ecart > 0, suite: tr('v4.ecart.vsSem') } : null;
    // (24 déc., semaine-alignee) La courbe suit la semaine DU CHIFFRE (lundi → dimanche, `courbe.semaine`, src/aujourdhui/modele.js
    // `joursSemaine`) : avant, les 7 derniers jours (V S D L M M J) sous « Vendu cette semaine », qui compte depuis lundi.
    const joursC = courbe && Array.isArray(courbe.semaine) ? courbe.semaine : null;
    const pm = porteMonnaie || null;
    const pmPartiel = !!pm && pm.m != null && pm.n < pm.m;
    // (10 déc., bugs iPhone) Jamais « ≥ » devant un montant : la couverture est NOMMÉE dans le libellé (« En attente · 2/3 comptes »).
    // (24 déc., aujourdhui-finitions — capture de Julien : « 2 447 € » à côté de « 0,00 € ») Les deux cases s'écrivent dans le MÊME
    // format : la règle des montants d'Aujourd'hui (`chiffres.montant`, Comptabilite.jsx : sans centimes dès 1 000 €) décide pour la
    // PAIRE — une case à 1 000 € ou plus ⇒ les deux sans centimes (« 2 447 € · 0 € »), sinon les deux avec.
    const pmEntier = !!pm && [pm.attente, pm.dispo].some((v) => v != null && Math.abs(Number(v)) >= 1000);
    const valPm = (v) => (porteMonnaie === undefined || (!pret && !pm) ? undefined : !pm || v == null ? null : montant(v, pmEntier ? { entier: true } : undefined));
    // (17 déc., finitions) Le libellé reste COURT (« En attente », « Disponible ») et la couverture passe en 2ᵉ ligne, discrète
    // (« 1 compte sur 2 ») : à 390 px, « En attente · 1/2 comptes » sur une ligne était coupé (« 1/2 co… »). La case garde sa
    // hauteur (97 px) : rien ne bouge en dessous quand la ligne arrive.
    const libPm = (cle) => tr(cle);
    const sousPm = pmPartiel ? tr('v4.pm.surComptes', { n: pm.n, m: pm.m }) : undefined;
    // (24 déc., aujourdhui-finitions — « 0,00 € Disponible ») Un disponible à 0 LU chez Vinted (le solde `balance`/`main` de chaque
    // porte-monnaie lu, src/App.jsx `fetchWalletEscrow`) n'est pas un « pas su » (lui s'écrit « — ») : la case dit d'où vient le 0
    // (« Solde lu chez Vinted », ou « lu il y a 3 j » quand la plus vieille lecture date). La case voisine garde sa ligne vide : même
    // hauteur, rien ne bouge. Une couverture partielle (« 1 compte sur 2 ») passe avant.
    const dispoZero = !!pm && pm.dispo != null && Number(pm.dispo) === 0;
    // (31 déc., v19-vrai — capture : « 3 102 € · Solde lu il y a 43 j », « — Disponible · Solde lu il y a 43 j ») Le total ne compte que les
    // comptes lus depuis moins de sept jours (src/porteMonnaie.js), sa ligne dit combien (« 3 comptes sur 9 ») ; un « — » dit le geste.
    const sousZero = dispoZero ? (Number.isFinite(pm.jours) && pm.jours >= 1 ? tr('v4.pm.zeroIlYa', { n: pm.jours }) : tr('v4.pm.zeroLu')) : undefined;
    const gestePm = pm && pm.n > 0 ? tr('v4.pm.autres') : tr('q4.ouvreVinted');
    const sousAttente = sousPm !== undefined ? (pm.attente == null ? gestePm : sousPm) : pm && pm.apres != null && pm.attente != null ? tr('cot.apres', { x: montant(pm.apres) }) : sousZero !== undefined ? '' : undefined;
    const sousDispo = sousPm !== undefined ? (pm.dispo == null ? gestePm : sousPm) : sousZero === undefined && pm && pm.apres != null ? '' : sousZero;
    // (13 déc., chiffres incohérents n° 15) Ces deux cases sont le PORTE-MONNAIE lu chez Vinted : « En attente » et « Disponible », les
    // noms du porte-monnaie d'Argent (sur Argent, « En attente » nommait AUSSI l'argent à venir des ventes en cours : renommé là-bas
    // « Argent à venir »). Toucher ouvre ce porte-monnaie, où les deux montants se retrouvent compte par compte (src/argentRepli.js).
    // (« En attente chez Vinted » en entier était coupé à 390 px.)
    const versPorteMonnaie = onNav ? () => { demanderRepliArgent('compta-porte-monnaie'); onNav('compta'); } : null;
    const peutImprimer = !!(plein && plein.n > 0 && typeof plein.faire === 'function');
    // (9 déc., capture de Julien : « Aucun bordereau à imprimer » alors qu'il y en avait) « Aucun » ne se dit que SU (`pretsSu`
    // true) ; pas su ⇒ le bouton mène aux bordereaux de Ventes (là où ils se lisent), jamais « aucun » (§5).
    const rienSu = !peutImprimer && pret && pretsSu === true;
    // (19 déc., clic partout) Base injoignable ou hors ligne : les bordereaux ne se lisent pas — le bouton menait à Ventes,
    // vide. Il s'éteint et dit pourquoi (`panneBords`), jamais un geste qui ne mène à rien.
    const panneBords = !peutImprimer && (baseKO === true || horsLigneIci);
    const versBordereaux = !peutImprimer && !panneBords && pretsSu === false && typeof allerBordereaux === 'function' ? allerBordereaux : null;
    // (9 déc., envois sans impression) Rien à imprimer mais des envois au QR : LE bouton blanc devient « Montrer le QR » (le geste
    // du jour), sans bloc en plus — la maquette v4 reste la même. Des PDF à imprimer : le bouton imprime, les QR restent dans Ventes.
    const qrSeul = !peutImprimer && Array.isArray(envoisQr) && envoisQr.length > 0;
    // (17 déc., ebay-seul — « Aucun bordereau à imprimer » alors que 2 commandes eBay attendaient) eBay fournit SON étiquette : VRM
    // n'invente aucune impression (§2.8). Rien à imprimer ici mais des commandes eBay à expédier (les colis d'« À envoyer », la MÊME
    // règle — `colisEbay`, site 'ebay' — rien de recompté) : LE bouton blanc dit « N commandes à expédier », la marque eBay devant,
    // et ouvre « À envoyer » où elles sont.
    const nEbayExp = Array.isArray(colis) ? colis.filter((c) => c && c.site === 'ebay').length : 0;
    // (29 déc., revue Aujourd'hui) Le bouton compte les commandes eBay SEULES : il ouvre les ventes d'eBay (le chemin partagé des sites,
    // src/aujourdhui/parSite.js), plus « À envoyer » de tous les sites (`cat_bord`) où les N commandes étaient mêlées aux colis Vinted.
    const versEbay = () => { if (allerVentesSite('ebay', { onNav, estBientot: estBientotIci })) return; if (typeof allerBordereaux === 'function') allerBordereaux(); else if (typeof onColis === 'function') onColis(); };
    const ebayExp = !peutImprimer && !qrSeul && pret && nEbayExp > 0;
    const sansPm = porteMonnaie === false;   // (17 déc., ebay-seul) aucun Vinted chez ce vendeur : pas de porte-monnaie Vinted
    return (
      <Page titre={titre} attrs={{ 'data-v2-ecran': 'aujourdhui', 'data-espace': 'journee', 'data-v3-journee': '', 'data-v4-journee': '', 'data-v2-affiche': !pret || n == null ? '' : String(n), 'data-v2-attente': pret ? undefined : '1', 'data-v2-cartes': sansPm ? 'chiffres,geste,ventes' : 'chiffres,geste,portemonnaie,ventes' }}>
        <div className="n-v4-journee">
          {coqueOrdi ? <header className="n-tb-tete" data-tb-tete-tablette=""><div className="n-tb-gauche"><span className="n-tb-titre-l"><h1 className="n-tb-titre">{titre}</h1>{aide}</span></div>{teteDroite}</header> : null}
          {coqueOrdi ? <PlaceRobot ecran="journee" marge={{ marginLeft: 16, marginRight: 16 }}/> : null}
          {/* (14 déc., ordi-sobre) À l'ordinateur la coque ne pose pas « N choses à régler » en tête de Messages (App.jsx, `!ordi`) :
              la ligne reste ICI, sous le titre, comme dans l'ancienne grille — aucune alerte ne disparaît de l'ordinateur. */}
          {ordinateur ? <div data-tb="alertes"><LigneAlertes Icon={Icon}/></div> : null}
          {/* (9 déc., retirer-partout-auto — Julien : « tu proposes au vendeur d'aller retirer lui-même les articles ») une vente
              prouvée encore en ligne ailleurs : SA carte, en tête, seulement tant qu'il y a quelque chose à retirer (connue dès la
              première image : rien ne pousse l'écran après coup). Sinon, rien de plus que la maquette. */}
          {retrait}
          {/* (24 déc., etiquetage-depart) « Commencer avec l’étiquetage VRM ? » : une fois, ≥ 19,99 €, aucun N° encore (rien sinon). */}
          {departPossible() ? <React.Suspense fallback={null}><DepartEtiquetage/></React.Suspense> : null}
          <div className="n-v4-j-gauche">
          <GrandChiffre libelle={tr('v4.vendu.semaine')} valeur={ferme ? <ChiffreFerme type="eur" etiquette={false} taille={34} className="n-v4-verrou" nomAcces={tr('v4.vendu.semaine')}/> : valeurV} unite={ferme ? '' : uV} coin={ferme ? null : <PastilleMontants Icon={Icon}/>}
            sous={ferme ? inclus : [nbV != null ? tr('v4.ventes', { n: nbV }) : '', manqueV].filter(Boolean).join(' · ')} ecart={manqueV ? null : ecart}
            attrs={{ 'data-v2-bloc': 'chiffres', 'data-v2-chiffres': chiffres ? chiffres.etat || 'encours' : 'encours', 'data-v2-periode': 'semaine', 'data-v4-vendu': V ? cents(V.valeur) : '', 'data-v4-ventes': nbV == null ? '' : String(nbV), 'data-v4-ecart': S && S.ecart != null ? String(S.ecart) : '', 'data-v4-manque': manqueV || undefined }}/>
          {/* (17 déc., lot-annule) « Peut-être faux » sous le vendu de la semaine : le chiffre ne change pas, la ligne le dit. */}
          <AvertAnnulation debut={debutSemaineLocale()} lieu="journee"/>
          {/* (27 déc., « tu dois être fixe ») sa place est tenue pendant la lecture quand elle était là la dernière fois : arrivée après, elle
              poussait la courbe, le geste et les cases de 42 px. */}
          <PlaceGardee cle="journee-manque" pret={nbV != null} rayon={8}>{manqueV && nomsManque(V.manque).length ? <Pourquoi attrs={{ 'data-v4-manque-pourquoi': nomsManque(V.manque).length }}><span className="vrm-sensible">{tr('v4.manque.pourquoi', { noms: nomsManque(V.manque).join(', ') })}</span></Pourquoi> : null}</PlaceGardee>
          {/* (17 déc., etats-erreur #2176) Base injoignable et rien de lu : pas de graphique vide (un grand trou noir sous « — »). */}
          {/* ⚠️ (30 déc., banc onglets-v3 V1) « Vendu cette semaine » se dit lu PENDANT que la lecture continue (partiel, « lecture en cours ») :
              les jours de la courbe arrivent après (lundi lu, mardi et mercredi « pas su »). La valeur au repos attend la fin de la lecture —
              elle disait « 75 € lundi » puis « 0 € aujourd'hui », et la ligne glissait. */}
          {ferme ? <ChiffresFermesJournee onVoir={versOffre}/> : baseKOJ && !lu ? null : <CourbeSept jours={joursC} libelle={tr('v4.courbe.semaine')} valeurDefaut={!enLectureV} lecture={enLectureV || valeurV === undefined} semaine/>}
          <LigneAEnvoyer memeQue={V && V.valeur != null ? Math.round(Number(V.valeur) * 100) : null} nImprimer={plein ? plein.n : pretsSu === true ? 0 : null} pub={calculs === true ? pubEnvoyer : null}/>
          <div className="n-v4-espace-geste" aria-hidden="true"/>
          {qrSeul ? <BoutonBlanc icone={<Icon name="qr" size={19}/>} onClick={() => setDepotQr({ depart: envoisQr[0].cle })}
            attrs={{ 'data-v2-geste-jour': 'qr', 'data-v2-qr': String(envoisQr.length), 'data-v2-qr-ouvrir': '', 'data-v2-qr-rien': '1', 'aria-label': tr('envoiQr.montrer') + ' · ' + tr('envoiQr.rien', { n: envoisQr.length }) }}>
            {tr('envoiQr.montrer')}
          </BoutonBlanc>
          : ebayExp ? <BoutonBlanc icone={<LogoSite site="ebay" taille={20}/>} onClick={versEbay}
            attrs={{ 'data-v2-geste-jour': 'ebay-expedier', 'data-v2-ebay-expedier': String(nEbayExp) }}>
            {tr('v4.ebayExpedier', { n: nEbayExp })}
          </BoutonBlanc>
          : <BoutonBlanc icone={<Icon name="printer" size={19}/>} onClick={peutImprimer ? plein.faire : versBordereaux} etat={rienSu}
            attrs={{ 'data-v2-geste-jour': peutImprimer ? 'imprimer' : panneBords ? 'panne' : rienSu ? 'rien' : versBordereaux ? 'passu' : 'lecture', 'data-v2-principal': peutImprimer ? String(plein.n) : undefined, 'data-v2-principal-exact': peutImprimer ? (plein.exact === false ? '0' : '1') : undefined }}>
            {peutImprimer ? texteImprimer(plein) : panneBords ? tr('v4.imprimerPanne') : rienSu ? tr('v4.rienImprimer') : tr('v4.imprimer')}
          </BoutonBlanc>}
          {/* (23 déc., créer-une-annonce) Au téléphone aussi : une rangée sous le geste du jour, jamais une carte de reproche. */}
          <Groupe className="n-v4-creer"><Rangee icone={<Icon name="camera" size={22}/>} titre={tr('v2.creerAnnonce')} fin="chevron" onClick={() => ouvrirPreparerPhotos()} attrs={{ 'data-na-creer': 'aujourdhui' }}/></Groupe>
          </div>
          <div className="n-v4-j-droite">
          {sansPm ? null : <DuoCases attrs={{ 'data-v2-bloc': pm || pret ? 'portemonnaie' : undefined, 'data-v2-bloc-attente': !pm && !pret ? 'portemonnaie' : undefined, 'data-pm-attente': pm && pm.attente != null ? cents(pm.attente) : '', 'data-pm-dispo': pm && pm.dispo != null ? cents(pm.dispo) : '' }} cases={[
            { cle: 'attente', valeur: ferme ? <Cadenas taille={20}/> : valPm(pm ? pm.attente : null), libelle: libPm('pm.attente'), sous: ferme ? undefined : sousAttente, onClick: ferme ? versOffre : versPorteMonnaie || undefined, attrs: { 'data-pm-case': 'attente', 'data-pm-partiel': pmPartiel ? '1' : undefined, 'data-pm-ouvre': versPorteMonnaie ? 'compta-porte-monnaie' : undefined } },
            { cle: 'dispo', valeur: ferme ? <Cadenas taille={20}/> : valPm(pm ? pm.dispo : null), libelle: libPm('pm.dispo'), sous: ferme ? undefined : sousDispo, onClick: ferme ? versOffre : versPorteMonnaie || undefined, attrs: { 'data-pm-case': 'dispo', 'data-pm-zero': dispoZero ? '1' : undefined, 'data-pm-partiel': pmPartiel ? '1' : undefined, 'data-pm-ouvre': versPorteMonnaie ? 'compta-porte-monnaie' : undefined } },
          ]}/>}
          {baseKOJ && !v4.length ? null : <><Lab>{tr('v2.dv.titre')}</Lab>
          {ventesPasSu ? <p className="n-v4-dv-passu" data-v4-ventes-passu=""><span aria-hidden="true">—</span> {tr('v4.dv.pasRelues')}</p> : null}
          <PhotosQuatre n={coqueOrdi ? 6 : 4} attente={ventesAttente} pied={v4.map((l) => l.prix || '')} attrs={{ 'data-v2-bloc': 'ventes', 'data-v2-dernieres': String(v4.length), 'data-v3-photos': '', 'aria-label': tr('v2.dv.titre') }}>
            {v4.map((l, k) => (
              <CaseInventaire key={l.cle} i={k} arrive={false} onClick={l.ouvrir || onVentes || undefined} attrs={{ className: 'n-inventaire-case n-v4-ph', 'data-v2-vente': l.cle, 'data-n-vente-tx': l.tx || undefined,
                'aria-label': [l.titre || tr('v2.dv.vente', { site: l.site || tr('pf.autreSite') }), l.num ? 'N°' + l.num : '', l.prix, ilYaCourt(l.ts)].filter(Boolean).join(' · ') }}>
                <VignetteVenteV4 l={l} Photo={Photo}/>
              </CaseInventaire>))}
          </PhotosQuatre></>}
          </div>
          {ventes && Array.isArray(ventes.pasRelues) && ventes.pasRelues.length ? <React.Suspense fallback={null}><NoteVentesPasRelues liste={ventes.pasRelues} lieu="journee"/></React.Suspense> : null}
          {/* (11 déc., lot ebay-apres-vente) Au téléphone « Ce matin » n'est plus sur Aujourd'hui (maquette v3) : ses deux lignes eBay
              (ce qu'eBay attend de toi, date LUE ; vendue ailleurs encore achetable sur eBay) viennent ICI, sous les ventes (rien ne
              pousse le haut de l'écran), seulement s'il y a quelque chose — chacune ouvre sa feuille. */}
          <LignesEbayTelephone ceMatin={ceMatin} Icon={Icon}/>
          {/* (23 déc., train ext 16 — banc republier-priorite) « N articles à republier › » (choix n° 12 de Julien, 21 nov.) vivait dans
              la carte des colis, que la maquette v4 (9 déc.) ne pose plus : la rangée avait disparu d'Aujourd'hui sans décision. Elle
              revient ICI, sous les ventes comme les lignes eBay (rien ne pousse le haut), seulement s'il y a des articles à republier ;
              le nombre est celui de la publication d'Annonces (`src/republierPriorite.js`), rien n'est recompté. */}
          {/* (31 déc., photo de Julien) Une rangée nue, hors de tout cadre : carrée, collée sous « N comptes pas à jour », texte au bord. La même
              ligne que sa voisine (`LigneAlerte`), avec un vrai espace entre les deux. */}
          {aRepublier && aRepublier.n > 0 ? <LigneAlerte className="n-j-republier" icone={<Icon name="sync" size={15}/>} texte={tr('prio.journee.art', { n: aRepublier.n })}
            lien="chevron" onClick={aRepublier.ouvrir} attrs={{ 'data-prio-journee': String(aRepublier.n), 'data-v3-alerte-feuille': '' }}/> : null}
          {/* (9 déc.) Ce mois · Bénéfice · Par site · l'essentiel en liste : chargés à part, en bas (rien au démarrage, rien ne bouge). */}
          <React.Suspense fallback={null}><AujourdhuiV4Plus calculs={calculs} chiffres={chiffres} lu={lu} objectif={objectif} comptes={comptes} stats2={stats2} offresSR={offresSR} pret={pret} n={n} nRet={nRet} nGeste={ebayExp ? nEbayExp : null}
            montant={montant} Icon={Icon} onVentes={onVentes} onNav={onNav} onColis={onColis} onRetraits={onRetraits} courbe={courbe}/></React.Suspense>
          {/* (14 déc., lot comptes-par-mails) Au téléphone, `bas` (parrainage, avis) reste absent (maquette v4) ; seule la suggestion
              « un compte vu dans tes mails » vient TOUT en bas, une fois par compte, fermable : son arrivée ne pousse rien au-dessus. */}
          {/* (15 déc. soir, Julien : « mets les statistiques d'achat dans Ma journée ») La section « Achats », chargée à part, sa place tenue. */}
          {/* (16 déc., lot achats-journee) … refaite dans la forme des indicateurs : la même période, les mêmes cases, les bâtons ventes
              ET achats ; les ventes de la comparaison sont les indicateurs du haut (la même règle que AujourdhuiV4Plus, jamais une autre). */}
          {ferme && pret ? <AvecOffreJournee nom={inclus} onVoir={versOffre}/> : null}
          {pret && calculs === true ? (() => { const SMa = lu || (chiffres && chiffres.stats && chiffres.stats.mois) ? ((chiffres && chiffres.stats) || {}) : null;
            const encA = indicateursEnLecture(chiffres, { lu, stats: SMa });
            const indA = indicateursPeriodes({ stats: SMa, parPeriode: stats2 ? stats2.parPeriode : undefined, ecoulement: stats2 ? stats2.ecoulement : null, enLecture: encA });
            return <React.Suspense fallback={<PlaceAchats/>}><AchatsJournee ind={indA} series={seriesBatons({ ind: indA, courbe, enLecture: encA })} onNav={onNav}/></React.Suspense>; })() : null}
          {pret && suggestion ? suggestion : null}
          {/* (15 déc., premier-jour) La carte « Premiers pas » (compte neuf, jusqu'à « tout est capté ») : TOUT en bas, comme la
              suggestion — son arrivée ne pousse rien au-dessus. Sans compte, elle vient avec « Bien démarrer » dans `haut`. */}
          {pret && premiersPas ? <div className="n-v4-pp" data-pp-v4="">{premiersPas}</div> : null}
          {/* (22 déc., robot-ia) La zone du robot : « Demander au robot », le conseil du jour, le bilan du lundi — TOUT en bas,
              posée avec les cartes (`pret`) : rien ne saute, rien ne se pose par-dessus. */}
          {pret ? <React.Suspense fallback={null}><ZoneRobot/></React.Suspense> : null}
        </div>
        {depotQr && qrSeul ? <GuichetDepot envois={envoisQr} depart={depotQr.depart} Icon={Icon} onFermer={() => setDepotQr(null)}/> : null}
      </Page>
    );
  }
  // (12 déc., premier-contact — Julien : « qu'on puisse se comprendre sans avoir besoin de m'appeler ») À L'ORDINATEUR, le même
  // état vide que le téléphone pour un compte NEUF sans aucun site relié (prouvé) : « — vendu aujourd'hui » et « Ce matin ·
  // Lecture… » attendaient pour toujours, sans geste. Ici : le titre, la ligne d'état, « Bien démarrer » (`haut`) et UN plein,
  // « Relier un compte » (l'écran Mes comptes, où chaque site se relie).
  if (ordinateur && aucunCpt === true) {
    return (
      <Page titre={titre} attrs={{ 'data-v2-ecran': 'aujourdhui', 'data-espace': 'journee', 'data-v4-sans-compte': '' }}>
        {/* (12 déc., revue) Ni « Aucun compte relié » (la liste le dit), ni « Mis à jour à l'instant » (rien n'est lu). */}
        <header className="n-tb-tete"><div className="n-tb-gauche"><span className="n-tb-titre-l"><h1 className="n-tb-titre">{titre}</h1>{aide}</span><span className="n-tb-date">{dateLongue()}</span></div>{React.isValidElement(teteDroite) ? React.cloneElement(teteDroite, { sansCompte: true }) : teteDroite}</header>
        <Colonnes className="n-colonnes-tb">
          {haut ? <Colonne pleine>{haut}</Colonne> : null}
          <Colonne pleine>
            <VideV4 titre={tr('v4.vide.compte.titre')} ligne={tr('v4.vide.compte.ligne')} bouton={tr('commun.relierCompte')}
              onClick={onNav ? () => onNav('messites') : null} attrs={{ 'data-v4-vide': 'sans-compte' }}/>
            <EtapesVide/>
          </Colonne>
        </Colonnes>
      </Page>
    );
  }
  return (
    <Page titre={titre}
      actions={onScanner && !aPilotage ? <BoutonIcone libelle={tr('v2.scanner')} icone={<Icon name="scan" size={22}/>} onClick={onScanner} attrs={{ 'data-v2-scanner': '' }}/> : null}
      attrs={{ 'data-v2-ecran': 'aujourdhui', 'data-espace': 'journee', 'data-v2-affiche': !pret || n == null ? '' : String(n), 'data-v2-attente': pret ? undefined : '1', 'data-v2-cartes': montrees.join(',') }}>
      {/* Une grille de cartes à l'ordinateur (les chiffres en pleine largeur), la même suite au téléphone. */}
      {/* (22 nov., style-clarte) À l'ordinateur la coque ne pose pas de grand titre sur cet écran : il manquait (« où suis-je ? »).
          Le titre et la date du jour, une ligne, au-dessus de la grille ; au téléphone c'est la coque qui le dessine. */}
      {/* (23 nov., style-clarte-5) À l'ordinateur, « En direct » (la puce de l'extension, ou l'action en cours) vit DANS l'en-tête, à
          gauche de « Mis à jour » — plus une rangée à part au-dessus du héros. */}
      {ordinateur ? <header className="n-tb-tete"><div className="n-tb-gauche"><span className="n-tb-titre-l"><h1 className="n-tb-titre">{titre}</h1>{aide}</span><span className="n-tb-date">{dateLongue()}</span></div>{enDirect ? <div className="n-tb-direct" data-tb-direct="">{enDirect}</div> : null}{enDirect && React.isValidElement(teteDroite) ? React.cloneElement(teteDroite, { directIci: true }) : teteDroite}</header> : null}
      {ordinateur ? <PlaceRobot ecran="journee" marge={{ marginLeft: 16, marginRight: 16 }}/> : null}
      {/* (1er déc., lot debutant-1 — revue « débutant ») À l'ordinateur, « N choses à régler » vient SOUS le titre (il passait au-dessus) ;
          au téléphone, la coque le pose sous SON grand titre (src/App.jsx). */}
      <Colonnes className="n-colonnes-tb">
        {ordinateur ? <Colonne pleine attrs={{ 'data-tb': 'alertes' }}><LigneAlertes Icon={Icon}/></Colonne> : null}
        {/* (1er déc., lot debutant-1) LE GESTE DU JOUR EN PREMIER : « Imprimer N bordereaux », UN bouton plein (le seul de l'écran ;
            le rond « Imprimer » des gestes n'est plus plein ; « Ce matin » garde sa liste, décision du 27 nov.). Sa place
            est TENUE pendant la lecture (rien ne pousse l'écran) ; lu sans bordereau prêt, elle se rend. */}
        {geste ? <Colonne pleine attrs={{ 'data-tb': 'geste', 'data-v2-geste-jour': geste === 'place' ? 'lecture' : 'imprimer' }}>
          {geste === 'place' ? <div className="n-geste-jour-place" aria-hidden="true"/> : <Bouton variante="plein" large icone={<Icon name="printer" size={20}/>} onClick={plein.faire}
            attrs={{ 'data-v2-principal': String(plein.n), 'data-v2-principal-exact': plein.exact === false ? '0' : '1' }}>{texteImprimer(plein)}</Bouton>}
        </Colonne> : null}
        {/* (9 déc., Julien : « Ok pour les envois sans impression ») LES ENVOIS AU QR, séparés de « Imprimer N » (qui ne les compte
            pas) : « À présenter au dépôt · QR », le toucher ouvre le QR en grand. La liste est la publication de Colis
            (`vrm_envois_qr`, src/envoiDepot.js) : aucune règle ici. */}
        {Array.isArray(envoisQr) && envoisQr.length ? <Colonne pleine attrs={{ 'data-tb': 'qr' }}><Groupe attrs={{ 'data-v2-qr': String(envoisQr.length) }}>
          <Rangee icone={<Icon name="qr" size={22}/>} titre={tr('envoiQr.ligne')} valeur={String(envoisQr.length)}
            sousTitre={plein && plein.n > 0 ? '' : tr('envoiQr.rien', { n: envoisQr.length })} fin="chevron" onClick={() => setDepotQr({ depart: envoisQr[0].cle })}
            attrs={{ 'data-v2-qr-ouvrir': '', 'data-v2-qr-rien': plein && plein.n > 0 ? '0' : '1' }}/>
        </Groupe></Colonne> : null}
        {haut ? <Colonne pleine>{haut}</Colonne> : null}
        {/* (23 déc., créer-une-annonce — Julien : « je vois pas où est l'endroit pour publier ») Une rangée, jamais une carte de reproche. */}
        <Colonne pleine attrs={{ 'data-tb': 'creer' }}><Groupe><Rangee icone={<Icon name="camera" size={22}/>} titre={tr('v2.creerAnnonce')} fin="chevron" onClick={() => ouvrirPreparerPhotos()} attrs={{ 'data-na-creer': 'aujourdhui' }}/></Groupe></Colonne>
        {/* (27 nov., lot scan-ce-matin) « Ce matin », en tête : la liste ordonnée de ce qui attend (src/aujourdhui/ceMatin.js). */}
        {/* (1er déc., lot une) LA UNE : le seul grand chiffre du jour, avant tout le reste (src/aujourdhui/une.js). */}
        <Colonne pleine attrs={{ 'data-tb': 'une' }}><Une une={une} montant={montant}/></Colonne>
        {ceMatin !== undefined ? <Colonne pleine attrs={{ 'data-tb': 'ce-matin' }}><CeMatin ceMatin={ceMatin || {}} lecture={!pret} Icon={Icon}/></Colonne> : null}
        {/* (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») Sur un appareil qui n'a jamais mesuré « Ce matin », sa hauteur
            n'est sue qu'une fois lu (1 à 5 lignes) : tant qu'il lit, RIEN n'est posé dessous (le héros arrivait puis descendait de
            98 px). Ce qui suit arrive d'un bloc, à sa place, quand « Ce matin » est lu. Banc : cases-fixes. */}
        {retenirDessous ? null : <>
        {/* (21 nov., ext. 5.428 `endirect`) Ce que fait l'extension EN CE MOMENT, en tête (src/extension/EnDirect.jsx). */}
        {/* (23 nov., Julien : « on n'a jamais d'extension sur iPhone ») au téléphone, plus rien de l'extension ici. */}
        {ligneOrdi ? <Colonne pleine>{ligneOrdi}</Colonne> : null}
        {/* (27 nov.) « Vestiaire pas lu depuis 5 jours » + le geste, une fois (src/aujourdhui/LigneLectureAncienne.jsx). */}
        {ligneLecture ? <Colonne pleine>{ligneLecture}</Colonne> : null}
        {courbe && Array.isArray(courbe.jours) ? <Colonne large attrs={{ 'data-tb': 'pilotage' }}><Pilotage courbe={courbe} chiffres={chiffres} aVenir={aVenir && aVenir.valeur != null ? aVenir : stats2 ? stats2.avenir : null} onSaisirPrix={onSaisirPrix} f={fen} setF={setFen} jour={jourPil} setJour={setJourPil} montant={montant} onVentes={onVentes} telephone={!ordinateur}/></Colonne> : null}
        {/* (22 nov., style-clarte) À l'ordinateur, la colonne de droite du haut : Colis (LE geste « Imprimer », attaché à ses
            colis) puis la répartition par site — aucune zone vide à côté du graphique. Au téléphone, la même suite. */}
        {aPilotage ? <Colonne attrs={{ 'data-tb': 'droite' }}>
          {/* (22 nov., « en noir ») LES GESTES DU JOUR en disques : Imprimer (LE plein, avec son nombre), Scanner, Annonces,
              Messages, Statistiques — le geste « Imprimer » n'est plus répété dans l'en-tête de Colis. */}
          {/* (8 déc., captures iPhone de Julien : la rangée se voyait DEUX fois, collée au-dessus des onglets sur « Vendu ») Une seule
              rangée, dans le flux, à sa place : plus de `dock` (la rangée posée en `position: fixed` couvrait le contenu). */}
          <ActionsRondes libelle={tr('pil.a.libelle')} elements={[
            // (1er déc., lot debutant-1) Le plein est LE geste du jour, en tête ; ce rond n'est plus plein et n'en reporte plus le repère.
            // (15 déc., revue A — banc boutons-parfaits, règle « aucun doublon ») Quand LE plein « Imprimer N bordereaux » est posé en
            // tête (`geste === true`), ce disque faisait EXACTEMENT le même geste : il se retire. Sans plein (rien de prêt, lecture),
            // le disque reste (son état « rien » se voit). Aucun accès perdu : le plein imprime, « Ce matin » ouvre la liste.
            geste === true ? null : { cle: 'imprimer', libelle: tr('pil.a.imprimer'), icone: <Icon name="printer" size={22}/>, n: plein ? plein.n : 0, plein: false, onClick: plein ? plein.faire : null, attrs: plein ? { 'data-v2-imprimer-rond': String(plein.n) } : { 'data-v2-imprimer-rien': '' } },
            onScanner ? { cle: 'scanner', libelle: tr('pil.a.scanner'), icone: <Icon name="scan" size={22}/>, onClick: onScanner, attrs: { 'data-v2-scanner': '' } } : null,
            // (23 nov., maquettes de Julien) Relier (la feuille d'Achats) ; sans lui, Statistiques comme avant.
            // ⚠️ (1er déc., rafale-plus — Julien : « Je n'aime pas trop le bouton + pour publier. Enlève-le de Ma journée. Fusionne
            // tout avec le bouton + du milieu ») « Publier » (+) n'est plus ici : il est dans la feuille du « + » de la barre
            // (src/enAttente/Nouveau.jsx), avec Photos, Préparer, Scanner, Relier. Ne pas le remettre (banc rafale-plus).
            onRelier ? { cle: 'relier', libelle: tr('pil.a.relier'), icone: <Icon name="link" size={22}/>, onClick: onRelier, attrs: { 'data-v2-relier': '' } } : null,
            onMessages ? { cle: 'messages', libelle: tr('pil.a.messages'), icone: <Icon name="chat" size={22}/>, onClick: onMessages } : null,
            !onRelier && onNav ? { cle: 'stats', libelle: tr('pil.a.stats'), icone: <Icon name="chart" size={22}/>, onClick: () => onNav('dashboard') } : null,
          ].filter(Boolean)}/>
          {/* (8 déc., Julien : « supprime les numéros à écrire, c'est nul ») Plus de carte « N° à écrire » sur Aujourd'hui (ni carte,
              ni pastille, ni rappel) : la liste vit dans Stock seulement (src/App.jsx `NumerosAEcrire`). Ne pas la remettre. */}
          {montrees.includes('colis') ? <Editable cle="colis" actif={modifier && ordinateur} libelleRetirer={tr('v2.perso.retirerX', { x: tr('v2.perso.carte.colis') })} onRetirer={() => basculer('colis')} onDeposer={deposer}>{BLOCS.colis()}</Editable> : null}
          {/* (23 nov., Julien) LE PORTE-MONNAIE VINTED : « Montant en attente » d'abord (les mots de Vinted), « Montant disponible »
              ensuite, la date de lecture ; jamais 0 € pour « pas lu ». */}
          {/* (24 nov., livrable-2 — « zéro saut ») Le porte-monnaie et « Par site » arrivaient ~9 s après l'ouverture (base lente) et
              poussaient « Tes chiffres » de 270 px. Tant que l'écran lit (`!pret`), leur place est TENUE : les mêmes cartes, chiffres
              en squelette (src/natif/outils.js) ; lu sans rien à montrer, la place se rend (un retrait, jamais une poussée). */}
          {porteMonnaie === false ? null : porteMonnaie !== undefined ? <PorteMonnaie pm={porteMonnaie} montant={montant} Icon={Icon}/> : tenirPlace ? <PorteMonnaie pm={undefined} enLecture montant={montant} Icon={Icon}/> : null}
          {/* (25 nov., régressions — passages d'onglet à 1512 : au retour sur Aujourd'hui, « Par site » en squelette ~2 s puis RIEN, et
              « Tes chiffres » remontait de 19 px) Depuis le 25 nov. (« moins de texte ») « Par site » n'existe qu'à partir de DEUX sites :
              un bloc qui finit le plus souvent vide ne tient plus une place fixe. Il tient la hauteur qu'il avait la dernière fois sur
              cet appareil (src/natif/PlaceGardee.jsx) : rien s'il n'y était pas, sa place exacte s'il y était. */}
          <PlaceGardee cle="journee-parsite" pret={!!(pret && courbe.parSite && courbe.parSite[fen])}>
            {pret && courbe.parSite && courbe.parSite[fen] && courbe.parSite[fen].length > 1 ? <ParSite courbe={courbe} f={fen} montant={montant} nomMois={chiffres && chiffres.mois && chiffres.mois.nom ? chiffres.mois.nom.toLowerCase() : ''}/> : null}
          </PlaceGardee>
        </Colonne> : null}
        {/* (13 déc., Julien : « une ligne journée, semaine, mois … sans texte ») À l'ordinateur, les trois périodes côte à côte, posées
            AVEC les cartes (`pret`) : leur arrivée ne pousse rien (cases de hauteur fixe, « — » quand ce n'est pas su). */}
        {pret && chiffres ? <Colonne pleine attrs={{ 'data-tb': 'indicateurs' }}>
          {(() => { const indO = indicateursPeriodes({ stats: chiffres.stats || null, parPeriode: stats2 ? stats2.parPeriode : undefined, ecoulement: stats2 ? stats2.ecoulement : null, enLecture: chiffres.etat === 'encours' });
            return <IndicateursPeriodes ind={indO} series={seriesBatons({ ind: indO, courbe, enLecture: chiffres.etat === 'encours' })}
            montant={montant} barreMois={objectif && objectif.etat && objectif.etat !== 'aucun' && Number.isFinite(objectif.pct) ? objectif.pct : null} onNav={onNav} cote/>; })()}
        </Colonne> : null}
        {/* (16 déc., lot achats-journee) Les ACHATS, juste dessous, dans la même forme : les trois périodes côte à côte. */}
        {pret && chiffres ? <Colonne pleine attrs={{ 'data-tb': 'achats' }}>
          {(() => { const indA = indicateursPeriodes({ stats: chiffres.stats || null, parPeriode: stats2 ? stats2.parPeriode : undefined, ecoulement: stats2 ? stats2.ecoulement : null, enLecture: chiffres.etat === 'encours' });
            return <React.Suspense fallback={<PlaceAchats cote/>}><AchatsJournee ind={indA} series={seriesBatons({ ind: indA, courbe, enLecture: chiffres.etat === 'encours' })} onNav={onNav} cote/></React.Suspense>; })()}
        </Colonne> : null}
        {montrees.filter((k) => k !== 'courbe' && !(aPilotage && k === 'colis')).map((k) => (
          // (23 nov.) Sans graphique, Colis (deux cases) prend la rangée entière : sinon « Dernières ventes », arrivée après la lecture,
          // venait remplir le trou à sa droite et poussait les chiffres vers le bas (banc journee-stats J3 à 1512).
          <Colonne key={k} pleine={k === 'chiffres' || (k === 'colis' && !aPilotage)} large={k === 'ventes'}>
            <Editable cle={k} actif={modifier && ordinateur} libelleRetirer={tr('v2.perso.retirerX', { x: tr('v2.perso.carte.' + k) })} onRetirer={() => basculer(k)} onDeposer={deposer}>
              {k === 'chiffres' ? <Chiffres chiffres={chiffres} p={p} setP={setP} objectif={obj} onSaisirPrix={onSaisirPrix} onVentes={onVentes} courbe={courbe} suit={ordinateur && aPilotage ? { f: fen, W: courbe.fenetres ? courbe.fenetres[fen] || null : null } : null}/> : BLOCS[k]()}
            </Editable>
          </Colonne>))}
        {modifier && ordinateur ? <Colonne><button type="button" className="n-ajout-carte" onClick={() => setPerso(true)} data-v2-ajout-carte="">{'+ ' + tr('v2.perso.ajouter')}</button></Colonne> : null}
        {pret && rien && !montrees.includes('envoyer') && !montrees.some((k) => k !== 'chiffres') ? <Colonne><Carte attrs={{ 'data-v2-bloc': 'rien', 'data-v2-rien': '' }}><Vide icone={<Icon name="check" size={40}/>} phrase={tr('v2.rien.titre')} detail={tr('v2.rien.sous')}/></Carte></Colonne> : null}
        {pret && presents.retour ? <Colonne>{BLOCS.retour()}</Colonne> : null}
        {/* (22 nov., « zéro saut ») « Toutes les statistiques » et « Personnaliser » closent l'écran : posés AVEC les cartes (`pret`),
            jamais avant — sinon les cartes arrivées ensuite les poussaient hors de la fenêtre (banc couches-chargement : CLS 0,05). */}
        {/* (1er déc., lot parrainage-visible) `bas` : la carte « Invite un vendeur », posée AVEC les cartes (`pret`) et sous elles —
            arrivée après sa lecture, elle ne pousse rien. */}
        {/* (14 déc., comptes-par-mails) À l'ordinateur, la suggestion « un compte vu dans tes mails » vient par SA prop (`suggestion`,
            comme au téléphone), en tête de la même colonne que `bas` (l'avis, puis le parrainage), posée avec les cartes : rien ne saute. */}
        {pret && bas ? <Colonne pleine attrs={{ 'data-tb': 'bas' }}>{suggestion}{bas}</Colonne> : null}
        {/* (22 déc., robot-ia) La zone du robot, à l'ordinateur aussi : sous les cartes, posée avec elles. */}
        {pret ? <Colonne pleine attrs={{ 'data-tb': 'robot' }}><React.Suspense fallback={null}><ZoneRobot/></React.Suspense></Colonne> : null}
        {pret && (onNav || (cartes && cartes.poser)) ? <Colonne attrs={{ 'data-tb': 'fin' }}>
        {onNav ? <Groupe><Rangee icone={<Icon name="chart" size={22}/>} titre={tr('v2.af.toutesStats')} fin="chevron" onClick={() => onNav('dashboard')} attrs={{ 'data-v2-vers-stats': '' }}/></Groupe> : null}
        {cartes && cartes.poser ? <div className="n-ecran-outils">
          {ordinateur ? <Bouton variante="texte" onClick={() => setModifier(!modifier)} attrs={{ 'data-v2-modifier': modifier ? '1' : '0' }}>{modifier ? tr('v2.perso.fini') : tr('v2.perso.modifier')}</Bouton> : null}
          <Bouton variante="texte" onClick={() => setPerso(true)} attrs={{ 'data-v2-perso': '' }}>{tr('v2.perso.ouvrir')}</Bouton>
        </div> : null}
        </Colonne> : null}
        </>}
      </Colonnes>
      <Feuille ouverte={perso} onFermer={() => setPerso(false)} titre={tr('v2.perso.titre')} terminer={tr('v2.perso.termine')} detente="pleine" attrs={{ 'data-v2-feuille-perso': '' }}>
        <Groupe titre={tr('v2.perso.affichees')} pied={tr('v2.perso.pied')}/>
        <ListeOrdonnee mode="montrees" elements={visibles.map(element)} onBasculer={basculer} onDeplacer={deplacerMontree} libelles={libellesListe}
          attrs={{ 'data-v2-perso-montrees': visibles.join(',') }} attrsElement={(x) => ({ 'data-v2-perso-carte': x.cle })}/>
        {aAjouter.length ? <Groupe titre={tr('v2.perso.aAjouter')}/> : null}
        {aAjouter.length ? <ListeOrdonnee mode="ajout" elements={aAjouter.map(element)} onBasculer={basculer} libelles={libellesListe}
          attrs={{ 'data-v2-perso-ajout': aAjouter.join(',') }} attrsElement={(x) => ({ 'data-v2-perso-carte': x.cle })}/> : null}
        <Groupe><Rangee titre={tr('v2.perso.defaut')} onClick={parDefaut} attrs={{ 'data-v2-perso-defaut': '' }}/></Groupe>
      </Feuille>
      {defait ? <Toast key={defait.id} message={tr('v2.perso.remis')} onAnnuler={() => { poser(defait.ordre, new Set(defait.montrees)); setDefait(null); }} onFin={() => setDefait(null)}/> : null}
      <Feuille ouverte={objOuvert} onFermer={() => setObjOuvert(false)} titre={tr('v2.obj.titre')} detente="moitie"
        pied={<Bouton variante="plein" onClick={enregistrerObjectif} attrs={{ 'data-v2-objectif-enregistrer': '' }}>{tr('v2.obj.enregistrer')}</Bouton>}>
        <div className="n-obj-type" data-v2-objectif-choix={typeObj}>
          <Segmente libelle={tr('objr.choix')} valeur={typeObj} onChange={(t) => { setTypeObj(t); setSaisieKo(false); }} options={typesObj.map((k) => ({ cle: k, libelle: tr('objr.type.' + k) }))}/>
        </div>
        <Champ libelle={typeObj === 'ca' ? tr('v2.obj.libelle') : tr('objr.libelle.' + typeObj)} valeur={saisie} onChange={(v) => { setSaisie(v); setSaisieKo(false); }} inputMode={typeObj === 'ventes' ? 'numeric' : 'decimal'} suffixe={typeObj === 'ventes' ? '' : '€'} attrs={{ 'data-v2-objectif-saisie': '' }}/>
        {saisieKo ? <Groupe pied={typeObj === 'ventes' ? tr('objr.invalideVentes') : tr('v2.obj.invalide')}/> : null}
        {objectif && objectif.cible && objectif.retirer ? <Groupe><Rangee titre={tr('v2.obj.retirer')} onClick={() => { objectif.retirer(); setObjOuvert(false); }}/></Groupe> : null}
      </Feuille>
      {depotQr && Array.isArray(envoisQr) ? <GuichetDepot envois={envoisQr} depart={depotQr.depart} Icon={Icon} onFermer={() => setDepotQr(null)}/> : null}
    </Page>
  );
}
