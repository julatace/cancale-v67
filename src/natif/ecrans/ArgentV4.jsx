// ════════════════════════════════════════════════════════════════════════════
//  ARGENT v4 AU TÉLÉPHONE — les maquettes VALIDÉES par Julien le 9 déc. (13 Année · 14 Déclarer · 15 Factures · 16 Statistiques).
//  Julien : « fais exactement ça », « enlève les textes de merde », « que le chargement ne fasse pas bouger les boutons ».
//  AUCUN calcul ici : chaque chiffre arrive calculé par l'écran propriétaire (src/ecrans/Compta.jsx, src/ecrans/Stats.jsx,
//  src/FacturePro.jsx) par les MÊMES règles qu'hier. Trois états partout : `undefined` en lecture (squelette de la même taille) ·
//  `null` pas su (« — », §5) · la valeur lue. Rien de ce qui existait ne disparaît : ce qui n'a pas de place sur la maquette est
//  derrière le « ⋯ » du haut ou une rangée qui ouvre sa page.
// ════════════════════════════════════════════════════════════════════════════
import { voirFeuille } from '../../reprise/feuilles.js';   // (27 déc.) la vue reprise, dès la première image
import { QuatreCarres, BarresVenduRecu } from '../../argent/QuatreCarres.jsx';
import React from 'react';
import { createPortal } from 'react-dom';
import { useBaseKO } from '../../baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : « — », jamais une attente sans fin
import { tr } from '../../i18n/index.js';
import { Segmente, Pourquoi } from '../index.js';
import { GrandChiffre, Lab, ListeChiffres } from '../v4.jsx';
import { AvertAnnulation, NoteVentesVieilles } from '../../ventes/AnnulationNotes.jsx';   // (17 déc., lot-annule)
import { ListeGroupee, LigneListe, IconeV3, PiluleMenu } from '../v3.jsx';
import { cx } from '../outils.js';
import { montant } from '../../format.js';
import '../v4-argent.css';
import { lazySur } from '../../chargementSur.js';
import { PorteGraphes } from '../../graphes/Porte.jsx';   // (26 déc.) les graphiques d'Argent, à la demande
import ParSiteMorceau from './ArgentParSite.jsx';   // (10 déc. après-midi) avec la vue : rien ne bouge quand il arrive

// (10 déc., argent-benefice) « Par site » : un morceau à part (src/natif/ecrans/ArgentParSite.jsx), demandé par Mois et Année.
// (10 déc. après-midi) « Par site » est AU-DESSUS de « Ce qui sort » : chargé à part, il arrivait après et poussait la liste (banc
// argent-par-site P5). Il vient donc avec la vue (ses octets étaient de toute façon lus à l'ouverture d'Argent : budget inchangé).
export function ParSiteLazy(props) { return <ParSiteMorceau {...props}/>; }
// Le titre de la liste Ventes · Achats · Frais · Bénéfice : la BASE de ses chiffres (vendu ≠ reçu, §5), sous le reçu du héros.
// (10 déc., argent-benefice, revue du coordinateur) LA rangée Bénéfice, la même au Mois et à l'Année : le montant en ligne
// principale ; dessous, chacune sur SA ligne, « N prix manquants » (la rangée entière est la porte de la saisie en série) et
// « avant tes dépenses » quand aucune dépense n'a jamais été notée. Le bénéfice des ventes connues n'est PAS un plancher
// (une paire au prix inconnu peut être à perte, src/beneficeNoms.js) : jamais « ≥ » devant, le manque est NOMMÉ dessous.
export const valeurBenefice = (principal, manque, avantDep) => (!manque && !avantDep ? principal
  : <span className="n-v4a-benef">{principal == null ? '—' : principal}{manque ? <small data-arg-prix-ligne="">{manque}</small> : null}{avantDep ? <small data-arg-avant-dep="">{tr('v2.stats.netAvantDepenses')}</small> : null}</span>);
// Le nombre de lignes de la rangée (la hauteur suit : 54 px pour une, plus haut pour deux ou trois — jamais un texte qui déborde).
export const lignesBenefice = (manque, avantDep) => ({ 'data-arg-benef-lignes': String(1 + (manque ? 1 : 0) + (avantDep ? 1 : 0)) });
// (10 déc., décision de Julien : « fais pas le inférieur ou égal ») PLUS DE SIGNE « ≥ » SUR ARGENT. Un total partiel garde sa
// franchise (§5) par une ligne de COUVERTURE dessous : « prix connu 4/6 », « 2 frais pas lus », « 3 ventes à dater »… — à l'encre
// quand la rangée ouvre la correction. `couvrir` pose la ligne sur une rangée de `ListeChiffres` (montant, puis sa couverture).
export const couvrir = (ligne, couverture, onClick = null) => (!couverture || ligne.valeur == null ? ligne : {
  ...ligne, valeur: valeurBenefice(ligne.valeur, couverture, false), onClick: onClick || ligne.onClick || null,
  attrs: { ...(ligne.attrs || {}), 'data-arg-couverture': couverture, ...lignesBenefice(true, false), ...(onClick ? { 'data-v2-porte': 'prix' } : {}),
    'aria-label': ligne.libelle + ' : ' + ligne.valeur + ' · ' + couverture } });
// La ligne sous un grand chiffre partiel (« Reçu »), repérable par les bancs.
export const LigneCouverture = ({ texte }) => (texte ? <span data-arg-couverture="">{texte}</span> : '');
export const LabBaseVentes = () => <Lab attrs={{ 'data-arg-base': 'vente' }}>{tr('v4ps.base')}</Lab>;

// (10 déc. après-midi — Julien : « des graphiques dans Argent, hyper simples à comprendre, vraiment hyper minimalistes ») Le
// graphique est un morceau À LA DEMANDE (src/natif/ecrans/ArgentGraphe.jsx) ; sa place est réservée dès la 1re image par la même
// boîte (`.n-v4a-gr`, hauteur fixe dans v4-argent.css) : rien ne bouge quand il arrive.
const GrapheMorceau = lazySur(() => import('./ArgentGraphe.jsx'), { raison: 'fond' });   // jamais un React.lazy nu (audit-ouverture)
function GrapheReserve({ mode, titre }) {
  return <div className={cx('n-v4a-gr', 'is-' + mode)} data-arg-graphe-attente="" aria-busy="true"><div className="n-v4a-gr-tete"><p className="n-v4-lab" data-arg-base="vente">{titre}</p><p className="n-v4a-gr-total"><span className="n-v4-os n-v4a-os-total" aria-hidden="true"/></p></div><div className="n-v4a-gr-zone"/></div>;
}
export function GrapheLazy(props) {
  if (!props.points) return <GrapheReserve mode={props.mode} titre={props.titre}/>;
  return <React.Suspense fallback={<GrapheReserve mode={props.mode} titre={props.titre}/>}><GrapheMorceau {...props}/></React.Suspense>;
}

// (17 déc., « Partager mon mois » — choix de Julien) L'entrée, en bas du Mois : une rangée ; la feuille et l'image (canvas) sont des
// morceaux À LA DEMANDE (src/natif/ecrans/PartagerMois.jsx, src/natif/partageMoisImage.js) : rien au démarrage, rien à l'ouverture.
const PartagerMoisMorceau = lazySur(() => import('./PartagerMois.jsx'), { raison: 'fond' });
export function EntreePartageMois({ V, montant }) {
  const [ouverte, setOuverte] = React.useState(false);
  const [vu, setVu] = React.useState(false);
  // (17 déc., argent-fiche-achats — revue : « quatre cartes séparées, d'un autre gris, Partager décalé ») L'entrée est UNE RANGÉE de la liste
  // du bas d'Argent (Gains et argent reçu · Dépenses et frais · Rapports à partager), posée dans SA place réservée (`data-arg-partage-slot`,
  // src/ecrans/Compta.jsx) : une seule liste groupée, la même forme de rangée. Pas de place (un autre écran) : la rangée seule, ici.
  const [slot, setSlot] = React.useState(null);
  React.useLayoutEffect(() => { try { setSlot(document.querySelector('[data-arg-partage-slot]')); } catch (_) { setSlot(null); } }, []);
  if (!V || V.mode !== 'mois' || !(V.vendu || V.R)) return null;
  const rangee = (
    <button type="button" className="vrm-compta-repli-bouton" data-partage-entree="" aria-haspopup="dialog" onClick={() => { setVu(true); setOuverte(true); }}>
      <span className="vrm-compta-repli-tete">
        <span className="vrm-compta-repli-titre">{tr('partage.entree')}</span>
        <span className="vrm-compta-repli-resume">{tr('partage.entree.sous')}</span>
      </span>
    </button>
  );
  return (
    <>
      {slot ? createPortal(rangee, slot) : <div className="n-v4a-b-partage">{rangee}</div>}
      {vu ? <React.Suspense fallback={null}><PartagerMoisMorceau V={V} ouverte={ouverte} onFermer={() => setOuverte(false)} montant={montant}/></React.Suspense> : null}
    </>
  );
}

// (26 déc.) Les graphiques de chaque vue d'Argent (src/graphes/Graphes.jsx) et leur période.
// Quatre blocs courts, l'essentiel d'abord ; un sujet qui n'a pas de sens dans une période n'y est pas (la fin du mois).
const G_ARGENT = {
  mois: [['ventes', ['cumul', 'finMois', 'colonnes', 'prix']], ['argent', ['cascade', 'recu', 'avenir', 'meilleurs', 'margeMarque', 'margeAchat', 'vrm']], ['stock', ['stock', 'delai', 'auPlus']], ['ou', ['comptes', 'marque', 'site', 'chaleur']]],
  annee: [['ventes', ['cumul', 'comparer', 'colonnes', 'semaine', 'prix']], ['argent', ['cascade', 'recu', 'avenir', 'meilleurs', 'margeMarque', 'margeAchat', 'vrm']], ['stock', ['stock', 'delai', 'auPlus']], ['ou', ['comptes', 'marque', 'site', 'chaleur']]],
  tout: [['ventes', ['cumul', 'annees', 'comparer', 'colonnes', 'semaine', 'prix']], ['argent', ['cascade', 'avenir', 'meilleurs', 'margeMarque', 'margeAchat', 'vrm']], ['stock', ['stock', 'delai', 'auPlus']], ['ou', ['comptes', 'marque', 'site', 'chaleur']]],
};
// (26 déc., mise en ligne) Six sujets déjà écrits (src/graphes/argentPlus.jsx) attendent d'avoir été vus sur de vrais chiffres : ils ont besoin du
// relevé des articles de l'appareil. Retirer un nom d'ici suffit à le montrer.
const SUJETS_SUIVANTS = new Set(['meilleurs', 'margeMarque', 'margeAchat', 'vrm', 'stock', 'auPlus']);
// (29 déc., revue argent n° 7) Mois et Année montrent déjà le vendu (carré + courbe), le reçu, le bénéfice et l'à venir : la liste « Plus » ne les
// répète pas (§7, un nombre ne s'écrit jamais deux fois). « Depuis le début » n'a que la liste : il les garde.
const DEJA_ECRITS = new Set(['cumul', 'recu', 'cascade', 'avenir']);
for (const m of Object.keys(G_ARGENT)) G_ARGENT[m] = G_ARGENT[m].map(([g, L]) => [g, L.filter((k) => !SUJETS_SUIVANTS.has(k) && (m === 'tout' || !DEJA_ECRITS.has(k)))]).filter(([, L]) => L.length);
const BLOCS_ARGENT = Object.fromEntries(Object.entries(G_ARGENT).map(([k, G]) => [k, G.flatMap(([, L]) => L)]));
// La place du grand graphique et de sa liste, réservée AVANT leur arrivée : le bénéfice et ses gestes, dessous, ne sautent pas sous le doigt.
const placeGx = (mode) => { const n = (BLOCS_ARGENT[mode] || []).length, g = (G_ARGENT[mode] || []).length; let tel = false; try { tel = window.innerWidth < 760; } catch (_) { /* sans fenêtre */ } return tel ? 368 + n * 52 + g * 34 : n * 46 + g * 34; };
const periodeGx = (V) => { const [a, m] = String(V.cle || '').split('-').map(Number); return V.mode === 'annee' ? { type: 'annee', annee: a } : { type: 'mois', annee: a, mois: (m || 1) - 1 }; };
// ── DEPUIS LE DÉBUT : tout ce qu'il a vendu, depuis la première vente connue (`valeurChiffre('vendu')` sans borne, la même source). ──
export function VueArgentTout({ gx }) {
  return <div className="n-v4-col n-v4a-vue n-v4a-tout" data-arg-v4-vue="tout"><PorteGraphes place={1200} {...(gx || {})} blocs={BLOCS_ARGENT.tout} groupes={G_ARGENT.tout} periode={PERIODE_TOUT}/></div>;
}
const PERIODE_TOUT = { type: 'tout' };

// ── LA VUE D'ARGENT v4 (Mois et Année, téléphone et ordinateur) — 10 déc. après-midi. AUCUN calcul : tout arrive de
// src/ecrans/Compta.jsx (`ArgentMoisV2`) par les règles d'hier (`beneficePeriode`, `herosBenefice`, `recuPublieEntre`).
// En haut le BÉNÉFICE (sa marge, ou son manque NOMMÉ « 2 prix manquants » — la porte de la saisie, jamais « ≥ » ni « au moins »),
// puis « Reçu » (daté au versement) ; UN graphique de ce qui est vendu ; « Par site » ; ce qui sort ; à venir ; annulées et retours.
// Un nombre n'est écrit qu'UNE fois : les ventes = le total du graphique, le bénéfice = le héros.
// `V` : { mode, periode (libellé), choix, heros, recu, graphe, R, sorties, aVenir, annulees }.
const eurSigne = (x, montant) => (x == null || !Number.isFinite(Number(x)) ? null : (Number(x) < 0 && Math.round(Math.abs(Number(x)) * 100) ? '−' : '') + montant(Math.abs(Number(x))));
const courtEur = (v) => (v >= 1000 ? (Math.round(v / 100) / 10).toLocaleString(locale()) + ' k€' : Math.round(v).toLocaleString(locale()) + ' €');
const moisLettre = (ym, m = 'short') => { try { return new Date(ym + '-15T12:00:00').toLocaleDateString(locale(), { month: m }).replace('.', ''); } catch (_) { return ym; } };
const jourLettre = (j) => { try { return new Date(j + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }); } catch (_) { return j; } };
// (28 déc.) UN CÔTÉ (Vinted ou eBay) : sous ses carrés et ses barres, son bénéfice — SA rangée de « Par site » (`beneficeParSite`), avant
// les dépenses qui ne sont d'aucun site — et, côté Vinted, ses annulées. Ce qui mêle les sites (Par site, Ce qui sort, À venir, les autres
// graphiques) reste sur « Les deux » : jamais le total des deux sous le nom d'un seul.
function BlocCote({ C, A, montant }) {
  const B = C.benefice;
  const couv = B && B.n > 0 && B.nCout < B.n ? tr('cote.prixConnus', { k: B.nCout, n: B.n }) : '';
  // (28 déc., v18-defauts) Le côté retenu, encore en lecture (`C.attente`) : la brique du chiffre, jamais « — » (pas su) avant d'avoir lu.
  const val = C.attente ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : B && B.net != null ? (B.net < 0 && Math.round(Math.abs(B.net) * 100) ? '−' : '') + montant(Math.abs(B.net)) : '—';
  return (
    <div className="n-v4a-b-cote" data-arg-cote-bloc={C.valeur}>
      <ListeChiffres attrs={{ 'data-arg-cote-benef': B && B.net != null ? String(Math.round(B.net * 100)) : '' }} lignes={[{ cle: 'benefice', libelle: <span className="n-v4a-lib2">{tr('cote.benef')}<small>{C.attente ? '\u00a0' : B && B.n > 0 ? (couv || tr('q4.nVentes', { n: B.n })) : B && B.aucune ? tr('q4.nVentes', { n: 0 }) : tr('cote.pasSu')}</small></span>,
        valeur: val, attrs: { ...lignesBenefice(true, false), 'data-arg-cote-n': B ? String(B.n) : '', 'data-arg-cote-ncout': B ? String(B.nCout) : '' } }]}/>
      {A && !A.passu && A.n ? <ListeChiffres attrs={{ 'data-arg-annulees': String(A.n) }} lignes={[{ cle: 'annulees', libelle: <span className="n-v4a-lib2">{tr('v4g.annulees')}<small>{tr('v4g.annuleesSous')}</small></span>,
        valeur: <span className="n-v4a-benef">{montant(A.c / 100)}<small>{tr('v4.ventes', { n: A.n })}</small></span>, attrs: { ...lignesBenefice(true, false), 'data-arg-annulees-c': String(A.c) } }]}/> : null}
    </div>
  );
}
// (28 déc., v18-visuel2) La clé du souvenir du côté (lue aussi par la forme d'avant l'app : scripts/audit-demarrage-titres.cjs `F.compta`).
export const CLE_COTE_VU = 'vrm_argent_cote_vu';
// La place des points « Vendu et reçu » pendant la lecture : la MÊME boîte que `BarresVenduRecu` (titre, dessin de 220, légende), sans un point ni
// un chiffre inventé (« rien lu » ne vaut pas « rien ») — les blocs d'en dessous ne descendent plus quand les points arrivent.
function BarresAttente({ titre }) {
  return <section className="q4-g gx" data-q4-attente="" aria-busy="true"><p className="q4-lu">{titre}</p><div className="q4-g-attente" aria-hidden="true"/></section>;
}
const SansVenteEbay = lazySur(() => import('../../ebay/stats/SansVente.jsx'), { raison: 'fond' });
export function VueArgentV4({ V, montant, avant = null }) {
  // (17 déc., etats-erreur — audit F2, design réel) Base injoignable : le bénéfice et le graphique ne viendront pas. « — » et
  // la raison (sous « Pourquoi ? »), jamais un squelette pour toujours sous le bloc de panne.
  const baseKO = useBaseKO();
  const [plusGx, setPlusGx] = React.useState(false);
  const [suiteGx, setSuiteGx] = React.useState(null);   // la grille des graphiques, sous les chiffres du mois
  // (28 déc., v18-visuel2 — Julien : « ça bouge dans tous les sens ») Le côté Vinted · eBay · les deux n'existe que si les DEUX sites ont des
  // ventes lues : su seulement après la lecture. Cet appareil retient s'il était là (une préférence d'affichage, rien de métier) : pendant la
  // lecture, sa place est tenue (la même forme que celle d'avant l'app, public/demarrage-titres.js `F.compta`) ; tout ne descend plus d'un bloc.
  const [coteAvant] = React.useState(() => { try { return localStorage.getItem(CLE_COTE_VU) === '1'; } catch (_) { return false; } });
  const coteSu = V && Array.isArray(V.quatre) && !V.joursAttente ? (V.cote ? '1' : '0') : '';
  React.useEffect(() => { if (!coteSu) return; try { if (localStorage.getItem(CLE_COTE_VU) !== coteSu) localStorage.setItem(CLE_COTE_VU, coteSu); } catch (_) {} }, [coteSu]);
  // ⚠️ (30 déc., banc onglets-v3 V1 à 1512) La publication du mois (`V.annulees` undefined : pas encore lue) apporte « Par compte », « Ce qui
  // sort » et « Annulées » APRÈS le reste : le bloc du haut grandissait de 288 px et poussait « Plus d'analyses » et les questions dessous.
  // Pendant cette lecture (12 s au plus), ce qui est posé après le bloc du haut attend à sa place, invisible (`data-arg-bas-attente`, v4-argent.css).
  const [basFini, poserBasFini] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => poserBasFini(true), 12000); return () => clearTimeout(t); }, []);
  const basAttente = !!(V && (V.mode === 'mois' || V.mode === 'annee') && V.annulees === undefined && !baseKO && !basFini);
  const H = V ? (V.heros === undefined && baseKO ? { valeur: null, raison: 'base' } : V.heros) : undefined;
  const lu = H !== undefined;
  const hv = lu && H && H.valeur != null ? Number(H.valeur) : null;
  const marge = lu && H && H.marge != null ? tr('v4ps.marge', { p: (() => { try { return new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 0 }).format(H.marge); } catch (_) { return Math.round(H.marge * 100) + ' %'; } })() }) : '';
  const manque = lu && H && H.manque > 0 ? tr('jour.prixManquantsN', { n: H.manque }) : '';
  // Pas encore publié (sans compte en cause) : « Pas encore calculé » ici, le geste (« Ouvre Ventes une fois ») une seule fois, au graphique.
  // (17 déc., argent-fiche-achats) Pas su parce que des comptes ne sont pas lus : le dire (« 2 comptes pas lus »), jamais « ouvre Ventes une
  // fois » — Ventes ouvert ne publie rien tant qu'un compte n'a pas répondu (Comptabilite.jsx, la publication `vrm_benefice_jours`).
  const pasLusH = lu && H && H.raison === 'publication' && H.pasLus > 0 ? H.pasLus : 0;
  // (17 déc., revue du coordinateur : la même phrase quatre fois) Des comptes pas lus : la phrase ET son geste ICI, une seule fois à
  // l'écran (« 2 comptes pas lus : ouvre-les sur vinted.fr ») ; leurs noms sous « Pourquoi ? ». Le vendu partiel dit « une partie pas encore
  // lue », le graphique « Pas encore calculé ».
  const raison = lu && H && hv == null && !manque ? (pasLusH ? tr('v4g.pasPublieComptes', { n: pasLusH }) : H.raison === 'publication' ? tr('v4g.pasCalcule') : tr('v4g.raison.' + (H.raison || 'rien'))) : '';
  const nomsH = pasLusH && Array.isArray(H.pasLusNoms) ? H.pasLusNoms.filter(Boolean) : [];
  const pilManque = manque ? (H.onPrix ? <button type="button" className="n-v4a-manque" onClick={H.onPrix} data-arg-couverture={manque} data-v2-porte="prix" data-v2-prix-manquants={String(H.manque)}><span className="n-v4a-manque-pil">{manque}<span className="n-v4a-manque-chev" aria-hidden="true">›</span></span></button>
      : <span data-arg-couverture={manque}>{manque}</span>) : null;
  // (14 déc., chiffres-coherents) Bénéfice PAS SU avec des prix manquants : « — [42 prix manquants ›] » sur la ligne du grand
  // chiffre (jamais un grand « — » seul ni 0). La boîte garde la géométrie de l'attente (titre, ligne de 64, ligne de 28) : rien
  // ne bouge quand la lecture arrive (onglets-v3 V1, layout-shift = 0).
  // (14 déc., ordi-sobre — décision du coordinateur, fusionnée avec chiffres-coherents) la raison d'un bénéfice inconnu SANS prix
  // manquant va sous « Pourquoi ? » (repliée) : l'écran ne dit « Ouvre Ventes une fois » qu'UNE fois (le graphique) ; la tuile dit « — ».
  // Les prix manquants gardent leur pilule sur la ligne du grand chiffre (chiffres-coherents).
  // (17 déc., argent-fiche-achats — revue : « un — seul, puis un trou ») La raison est ÉCRITE sous le « — » (une ligne courte, jamais repliée
  // sous « Pourquoi ? ») : le grand chiffre inconnu dit toujours pourquoi.
  // (21 déc.) Pas encore calculé (publication absente, aucun compte pas lu) : la phrase OUVRE Ma journée, qui publie le bénéfice.
  const versCalcul = raison && !pasLusH && H.raison === 'publication' && typeof H.onCalculer === 'function' ? H.onCalculer : null;
  const raisonEl = versCalcul ? <button type="button" className="n-v4a-manque" onClick={versCalcul} data-arg-raison="publication" data-arg-calculer=""><span className="n-v4a-manque-pil">{raison.charAt(0).toUpperCase() + raison.slice(1)}<span className="n-v4a-manque-chev" aria-hidden="true">›</span></span></button>
    : raison ? <span className="n-v4a-raison" data-arg-raison={pasLusH ? 'comptes' : H.raison || 'rien'} data-arg-pas-lus={pasLusH ? String(pasLusH) : undefined}>{raison.charAt(0).toUpperCase() + raison.slice(1)}
    {nomsH.length ? <Pourquoi attrs={{ 'data-arg-pas-lus-noms': nomsH.join(',') }}>{tr('v4g.pasLusNoms', { noms: nomsH.join(', ') })}</Pourquoi> : null}</span> : null;
  const pilEnHaut = lu && hv == null && !!pilManque;
  // (1er janv. 2027) Aucune vente : la réponse prend la place du grand chiffre (« Aucune vente »), plus un trou au-dessus d'elle.
  const rienEnHaut = !!raison && !versCalcul && !pasLusH && (H.raison || 'rien') === 'rien';
  // (16 déc., revue-parfaite-c) Pas su avec la pilule en haut : la ligne du dessous GARDE sa place (la géométrie de l'attente,
  // onglets-v3 V1 : rien ne bouge à la lecture) et dit, en une phrase, ce que la pilule ouvre — plus de ligne vide.
  // (1er janv. 2027) La règle du 22 oct. : aucune dépense jamais notée ⇒ le bénéfice le dit LUI-MÊME. La rangée « Dépenses » ne le portait
  // plus depuis « aucune notée · ajouter ». Un bénéfice brut le dit déjà par son nom.
  const avDep = lu && hv != null && H && H.avantDepenses && H.notion !== 'brut' ? <span data-arg-heros-avant-dep="">{marge ? '· ' : ''}{tr('v2.stats.netAvantDepenses')}</span> : null;
  const sous = !lu || rienEnHaut ? '' : pilEnHaut ? (marge || <span data-arg-manque-sous="">{tr('v4g.manqueSous')}</span>) : <>{marge}{avDep}{(marge || avDep) && (manque || raison) ? ' · ' : ''}
    {pilManque}
    {raisonEl}</>;
  const R = V ? V.recu : null;
  const G = V ? V.graphe : undefined;
  // (10 déc., revue) Le reçu tombe sur le MÊME nombre que le vendu (tout versé) : deux notions, un seul nombre écrit — la rangée le dit.
  // (13 déc., n° 16) La rangée « Vendu en … » (le vendu du mois, la tuile « Ce mois » d'Aujourd'hui) est LE vendu quand elle est là.
  const VD = V && V.vendu ? V.vendu : null;
  const venduRef = VD ? (VD.valeur == null ? null : VD.valeur) : G && G.total != null ? G.total : null;
  const memeQueVendu = !!(R && R.valeur != null && venduRef != null && Math.round(R.valeur * 100) === Math.round(venduRef * 100));
  // (14 déc., intégration) Avec la rangée « Vendu en … », le graphique titre « Ventes finalisées en … » et écrit SON total : un reçu qui
  // tombe sur ce total le dit au lieu de redire le nombre (un nombre une fois par écran, §7 ; banc compta-finitions U).
  const memeQueFinal = !memeQueVendu && !!(VD && R && R.valeur != null && G && G.total != null && Math.round(R.valeur * 100) === Math.round(G.total * 100));
  // (14 déc., chiffres-coherents — audit visuel #20) Un montant ne se remplace jamais par une phrase : « Reçu en décembre · comme le
  // vendu » se lisait comme une valeur. Le reçu écrit SON montant (daté au versement) ; l'égalité reste lisible au banc, et la rangée
  // s'efface plus bas (`recuFondu`) : le nombre n'est écrit qu'une fois.
  const recuTexte = (x) => montant(x);
  const recuLigne = R ? [{ cle: 'recu', libelle: R.libelle, valeur: R.valeur === undefined ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : R.valeur == null ? null : recuTexte(R.valeur),
    attrs: { 'data-arg-panneau': 'recu', 'data-arg-recu': R.valeur == null ? '' : String(Math.round(R.valeur * 100)), 'data-arg-recu-egal-vendu': memeQueVendu ? '1' : undefined, 'data-arg-recu-egal-final': memeQueFinal ? '1' : undefined, 'data-arg-partiel': R.partiel ? '1' : undefined,
      'data-arg-vs': R.vs && R.vs.pct != null ? String(R.vs.pct) : '', 'data-arg-vs-raison': R.vs ? R.vs.raison || '' : 'absent' } }] : [];
  if (R && R.valeur != null && (R.couverture || (R.vs && R.vs.texte))) {
    const l = R.couverture || '';
    const vs = R.vs && R.vs.texte ? <span className={cx('n-v4a-vs', R.vs.bon && 'n-v4-bon')} data-signe={R.vs.bon ? '+' : undefined}>{R.vs.texte}{R.vs.suite ? ' ' + R.vs.suite : ''}</span> : null;
    recuLigne[0] = { ...recuLigne[0], valeur: <span className="n-v4a-benef">{recuTexte(R.valeur)}{vs ? <small>{vs}</small> : null}{l ? <small data-arg-couverture={l}>{l}</small> : null}</span>,
      onClick: R.onCouverture || null, attrs: { ...recuLigne[0].attrs, ...lignesBenefice(!!vs, !!l), 'aria-label': [R.libelle, montant(R.valeur), R.vs && R.vs.texte ? R.vs.texte + ' ' + (R.vs.suite || '') : '', l].filter(Boolean).join(' · ') } };
  }
  if (VD) {
    const c = VD.couverture || '';
    recuLigne.unshift({ cle: 'vendu', libelle: VD.libelle,
      // (22 déc., concurrents-vinted) « +12 % vs nov. au 22 » sous le vendu, comme sous le reçu (`VD.vs`, src/comparaisonVendu.js).
      valeur: VD.valeur === undefined ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : VD.valeur == null ? null
        : <span className="n-v4a-benef" key={(VD.valeur == null ? 'n' : 'v') + (VD.vs && VD.vs.texte ? 'c' : '')}>{montant(VD.valeur)}{VD.vs && VD.vs.texte ? <small><span className={cx('n-v4a-vs', VD.vs.bon && 'n-v4-bon')} data-signe={VD.vs.bon ? '+' : undefined} data-arg-vendu-vs={String(VD.vs.pct)}>{VD.vs.texte}{VD.vs.suite ? ' ' + VD.vs.suite : ''}</span></small> : <small aria-hidden="true" data-arg-vendu-vs-place="">{'\u00a0'}</small>}{c ? <small data-arg-couverture={c}>{c}</small> : null}</span>,
      attrs: { 'data-arg-panneau': 'vendu', 'data-arg-vendu': VD.valeur == null ? '' : String(Math.round(VD.valeur * 100)), 'data-arg-partiel': VD.partiel ? '1' : undefined,
        'data-arg-ventes': VD.n == null ? '' : String(VD.n), 'data-arg-en-cours': String(VD.enCours || 0), 'data-arg-vendu-vs-raison': VD.vs ? VD.vs.raison || '' : 'absent', // (23 déc.) la ligne de l'écart est TOUJOURS réservée sous le montant, et le montant aligné à droite se POSE (clé : su / pas su,
        // écart ou non) au lieu de glisser quand la comparaison arrive (banc onglets-v3 V1).
        ...lignesBenefice(true, !!c),
        ...(VD.valeur != null ? { 'aria-label': [VD.libelle, montant(VD.valeur), VD.vs && VD.vs.texte ? VD.vs.texte + ' ' + (VD.vs.suite || '') : '', c].filter(Boolean).join(' · ') } : {}) } });
  }
  // (14 déc., chiffres-coherents — revue du coordinateur) Reçu = vendu : UN nombre écrit, pas deux. La rangée « Reçu » s'efface ;
  // le grand total du graphique est LE chiffre, la comparaison au mois d'avant (celle du reçu) passe sur sa ligne, et le panneau
  // garde ses repères (`data-arg-panneau="recu"`, montant, écart) sur une marque cachée — §7 : un nombre ne s'écrit qu'une fois.
  const unCote = !!(V && V.cote && V.cote.valeur !== 'tous');   // (28 déc.) un seul côté : ses chiffres seulement
  const Q4 = V && Array.isArray(V.quatre) ? V.quatre : null;   // (27 déc.) les quatre carrés portent Vendu et Reçu : plus de rangée, plus de fusion
  const recuFondu = !Q4 && (memeQueVendu || memeQueFinal) && !R.couverture;   // (intégration) « Vendu en … » ou le total des finalisées : le même nombre
  const vsFondu = recuFondu && R.vs && R.vs.texte ? <span className={cx('n-v4a-vs', 'n-v4a-gr-vs', R.vs.bon && 'n-v4-bon')} data-signe={R.vs.bon ? '+' : undefined} data-arg-vs-fondu="">{R.vs.texte}{R.vs.suite ? ' ' + R.vs.suite : ''}</span> : null;
  // (intégration) Avec « Vendu en … » en tête de liste, seule la rangée « Reçu » s'efface ; la rangée du vendu reste.
  const recuLigneR = recuLigne.find((l) => l.cle === 'recu') || null;
  // (17 déc., bancs réparés — décision du coordinateur) « Vendu en … » = « Ventes finalisées en … » (rien en cours, rien de partiel, aucune
  // couverture) : le graphique écrit déjà ce nombre ⇒ la rangée du vendu s'efface (§7 : un nombre ne s'écrit qu'une fois), ses repères
  // (`data-arg-vendu`, ventes, en cours) passent sur le bloc du graphique, qui écrit ce même nombre.
  const venduFondu = !Q4 && !!(VD && VD.valeur != null && !VD.partiel && !(VD.enCours > 0) && !VD.couverture && G && G.total != null && Math.round(VD.valeur * 100) === Math.round(G.total * 100));
  const recuLigneV = recuLigne.find((l) => l.cle === 'vendu') || null;
  const recuVisible = recuLigne.filter((l) => !(Q4 && (l.cle === 'recu' || l.cle === 'vendu')) && !(recuFondu && l.cle === 'recu') && !(venduFondu && l.cle === 'vendu'));
  // (26 déc.) « Vendu depuis le début », en dernière rangée ; le même nombre que « Vendu en … » (un vendeur de l'année) ne s'écrit pas deux fois.
  const TT = V && V.tout ? V.tout : null;
  if (!Q4 && TT && !(VD && VD.valeur != null && Math.round(VD.valeur * 100) === Math.round(TT.valeur * 100))) {
    const sousT = [TT.n ? tr('v4g.nVentes', { n: TT.n }) : '', TT.partiel ? tr('v4ns.partiel') : ''].filter(Boolean).join(' · ');
    recuVisible.push({ cle: 'tout', libelle: tr('v4g.venduDebut'), valeur: <span className="n-v4a-benef">{montant(TT.valeur)}{sousT ? <small>{sousT}</small> : null}</span>,
      attrs: { 'data-arg-panneau': 'tout', 'data-arg-vendu-tout': String(Math.round(TT.valeur * 100)), 'data-arg-partiel': TT.partiel ? '1' : undefined, ...lignesBenefice(false, !!sousT), 'aria-label': [tr('v4g.venduDebut'), montant(TT.valeur), sousT].filter(Boolean).join(' · ') } });
  }
  const S = V ? V.sorties : null;
  const A = V ? V.annulees : undefined;
  // (10 déc., revue) À l'ordinateur, « Ce qui sort » et « À venir » vont sous le graphique quand « Par site » occupe la colonne de
  // droite ; un seul site (pas de « Par site ») ⇒ ils passent à droite. Au téléphone l'ordre ne change pas (v4-argent.css).
  const plusieursSites = !!(V && V.R && Array.isArray(V.R.parSite) && V.R.parSite.length >= 2);
  const blocAVenir = !Q4 && V && V.aVenir && V.aVenir.length ? <div className="n-v4a-b-avenir"><Lab attrs={{ 'data-arg-avenir': '' }}>{tr('v4g.aVenir')}</Lab><ListeChiffres lignes={V.aVenir} attrs={{ 'data-arg-avenir-liste': '' }}/></div> : null;
  const blocsBas = <>
    {S && S.lignes.length ? <div className="n-v4a-b-sorties"><Lab attrs={{ 'data-arg-sorties': '' }}>{tr('v4g.sort')}</Lab><ListeChiffres lignes={S.lignes} attrs={{ 'data-arg-repartition': V.mode === 'annee' ? 'annee' : '' }}/></div> : null}
    {plusieursSites ? null : blocAVenir}
  </>;
  return (
    <div className={cx('n-v4-col', 'n-v4a-vue')} data-arg-v4-vue={V ? V.mode : ''} data-arg-v4-periode={V && V.cle ? V.cle : ''} data-arg-bas-attente={basAttente ? '' : undefined}>
      {V && V.choix ? <div className={cx('n-v4a-choix', Array.isArray(V.quatre) && 'is-q4')} data-arg-choix-mois={V.choix.valeur}>
        <PiluleMenu libelle={V.choix.libelle} valeur={V.choix.valeur} options={V.choix.options} onChoisir={V.choix.onChoisir} attrs={{ 'data-arg-choix': 'mois', 'aria-label': tr('v4g.choixMois') }}/>
      </div> : null}
      {/* (10 déc., revue du coordinateur) Des BLOCS rangés : au téléphone une colonne (bénéfice, reçu, graphique, par site, ce qui
          sort, à venir, annulées) ; à l'ordinateur, à gauche le bénéfice et le reçu côte à côte, le graphique, ce qui sort et à venir ;
          à droite par site et annulées (v4-argent.css : `display: contents` + `order` au téléphone). */}
      {/* (26 déc., Julien : « je voudrais que des graphiques… l'argent, c'est toujours pas ouf ») LE PREMIER BLOC EST UN GRAPHIQUE : ce qu'il a
          vendu (date de vente, la source de « Vendu en … »), sa courbe contre la période d'avant ; à l'Année, les deux années côte à côte.
          Le bénéfice et sa saisie viennent ensuite ; rien n'est retiré. */}
      {/* (28 déc., Julien : « un côté Vinted, un côté eBay, un côté les deux ») Le côté : les mêmes lignes, gardées par plateforme (src/argent/cote.js). */}
      {V && !V.cote && coteAvant && Array.isArray(V.quatre) && V.joursAttente ? <div className="n-v4a-cote" data-arg-cote-attente="" aria-hidden="true"><div className="n-v4a-cote-attente"><i/><i/><i/></div></div> : null}
      {V && V.cote ? <div className="n-v4a-cote" data-arg-cote={V.cote.valeur}><Segmente forme="pilules" libelle={tr('cote.aria')} valeur={V.cote.valeur} onChange={V.cote.onChoisir}
        options={[{ cle: 'vinted', libelle: tr('cote.vinted'), attrs: { 'data-arg-cote-choix': 'vinted' } }, { cle: 'ebay', libelle: tr('cote.ebay'), attrs: { 'data-arg-cote-choix': 'ebay' } }, { cle: 'tous', libelle: tr(V.cote.autres ? 'cote.tous' : 'cote.deux'), attrs: { 'data-arg-cote-choix': 'tous' } }]}/></div> : null}
      {Q4 ? <QuatreCarres pasLus={V.pasLus || []} montant={montant} periode={V.periode} jours={V.jours || null} cases={Q4.map((q) => ({ ...q, valeur: q.valeur === undefined && baseKO ? null : q.valeur, attrs: { ...(q.attrs || {}), ...((!unCote && ((q.cle === 'vendu' && recuLigneV) || (q.cle === 'recu' && recuLigneR))) || { attrs: {} }).attrs, 'data-arg-benef-lignes': undefined } }))}/> : null}
      {Q4 && !V.jours && V.joursAttente && baseKO ? <p className="q4-g q4-lu" data-arg-jours-base="">{tr('ee.liste.pasLue')}</p> : Q4 && !V.jours && V.joursAttente ? <BarresAttente titre={tr(V.mode === 'annee' ? 'q4.parMois' : 'q4.parJour')}/> : null}
      {/* (31 déc., v19-ebay) eBay lu et sans aucune vente sur la période : ce qui est en ligne et la période lue, jamais une courbe plate à zéro. */}
      {Q4 && V.jours && V.cote && V.cote.valeur === 'ebay' && !V.jours.some((x) => x.v || x.r) ? <React.Suspense fallback={<div style={{ minHeight: 220 }} aria-busy="true"/>}><SansVenteEbay montant={false}/></React.Suspense> : Q4 && V.jours ? <BarresVenduRecu recuInconnu={Q4.some((q) => q.cle === 'recu' && q.valeur == null)} incomplet={Q4.some((q) => (q.cle === 'vendu' && q.valeur == null) || ((q.cle === 'vendu' || q.cle === 'recu') && !!q.auMoins))} titre={tr(V.mode === 'annee' ? 'q4.parMois' : 'q4.parJour')} J={V.jours} montant={montant} court={courtEur} libDe={(x) => (V.mode === 'annee' ? moisLettre(x.jour) : String(Number(x.jour.slice(8))))} nomDe={(x) => (V.mode === 'annee' ? moisLettre(x.jour, 'long') : jourLettre(x.jour))}/> : null}
      {unCote ? <BlocCote C={V.cote} A={V.cote.valeur === 'vinted' ? A : null} montant={montant}/> : <>
      <div className={cx('n-v4a-haut', Q4 && (V.jours || V.joursAttente) && 'is-q4')} data-arg-un-site={plusieursSites ? undefined : ''}>
        <div className="n-v4a-haut-g">
          <div className="n-v4a-tete2">
            <GrandChiffre libelle={!V ? '' : tr(H && H.notion === 'brut' ? 'v4g.brutEn' : 'v4g.beneficeEn', { p: V.periode })}
              valeur={!lu ? undefined : hv == null ? (pilEnHaut ? <><span className="n-v4-inconnu" data-v4-inconnu="">—</span>{pilManque}{raisonEl}</> : rienEnHaut ? raisonEl : null) : (hv < 0 && Math.round(Math.abs(hv) * 100) ? '−' : '') + chiffreHeros(Math.abs(hv))} unite={hv == null ? '' : '€'} sous={sous}
              attrs={{ 'data-arg-heros': 'benefice', 'data-arg-heros-inconnu': lu && hv == null ? (rienEnHaut ? 'rien' : '') : undefined, 'data-benef-notion': lu && H ? H.notion : '', 'data-arg-heros-cents': hv == null ? '' : String(Math.round(hv * 100)), 'data-arg-marge': lu && H && H.marge != null ? String(Math.round(H.marge * 1000) / 10) : '' }}/>
            {recuVisible.length ? <ListeChiffres lignes={recuVisible} attrs={{ 'data-arg-recu-liste': '' }}/> : null}
            {/* (17 déc., lot-annule) « Peut-être faux : 1 vente annulée non reliée » : le chiffre ne change pas, la ligne le dit. */}
            {V && V.cle ? <AvertAnnulation mois={String(V.cle)} lieu="argent"/> : null}
            <NoteVentesVieilles lieu="argent"/>
          </div>
          {/* (27 déc.) les barres « Vendu et reçu » du haut portent déjà ce graphique : il ne se redessine pas dessous */}
          {Q4 && (V.jours || V.joursAttente) ? null : <div className="n-v4a-b-graphe" data-arg-graphe-rien={G && (G.pasPublie || G.n === 0) ? '' : undefined}
            {...(venduFondu && recuLigneV ? { ...recuLigneV.attrs, 'aria-label': undefined, 'data-arg-panneau': undefined, 'data-arg-vendu-fondu': '' } : {})}>
            {recuFondu && recuLigneR ? <span hidden {...recuLigneR.attrs} aria-label={undefined} data-arg-recu-fondu=""/> : null}
            {baseKO && !(G && G.points) ? <div data-arg-graphe-base=""><p className="n-v4-lab">{V ? tr('v4g.venduEn', { p: V.periode }) : ''}</p><p className="n-v4-lab" style={{ margin: '6px 0 0' }}><b aria-hidden="true">—</b>{' '}{tr('ee.liste.pasLue')}</p></div> :
            <GrapheLazy mode={V ? V.mode : 'mois'} titre={V ? tr('v4g.venduEn', { p: V.periode }) : ''} points={G ? G.points : null} courbe={G ? G.courbe : null}
              suite={vsFondu || (venduFondu && VD.vs && VD.vs.texte ? <span className={cx('n-v4a-vs', 'n-v4a-gr-vs', VD.vs.bon && 'n-v4-bon')} data-signe={VD.vs.bon ? '+' : undefined} data-arg-vendu-vs-fondu={String(VD.vs.pct)}>{VD.vs.texte}{VD.vs.suite ? ' ' + VD.vs.suite : ''}</span> : null)} redit={!!(VD && VD.valeur != null && !VD.couverture && G && G.total != null && Math.round(VD.valeur * 100) === Math.round(G.total * 100))} total={G ? G.total : null} n={G ? G.n : null} montant={montant} vide={G && G.pasPublie ? (G.pasLus > 0 ? (pasLusH && raison ? tr('v4g.pasCalcule') : tr('v4g.pasPublieComptes', { n: G.pasLus })) : tr('v4g.pasPublie')) : G && G.passu ? tr('v4g.passu') : G && G.n === 0 ? tr('v4g.vide', { p: V.periode }) : ''}/>}
          </div>}
          {plusieursSites ? blocsBas : null}
        </div>
        <div className="n-v4a-haut-d">
          <div className="n-v4a-b-site"><ParSiteLazy R={V ? V.R : null} montant={montant}/></div>
          {plusieursSites ? null : blocsBas}
          {plusieursSites ? blocAVenir : null}
          {A ? <div className="n-v4a-b-annulees"><ListeChiffres attrs={{ 'data-arg-annulees': A.passu ? '' : String(A.n) }} lignes={[{ cle: 'annulees', libelle: <span className="n-v4a-lib2">{tr('v4g.annulees')}<small>{A.passu ? tr('v4g.raison.publication') : tr('v4g.annuleesSous')}</small></span>,
            valeur: <span className="n-v4a-benef">{A.passu ? '—' : A.n ? montant(A.c / 100) : tr('v4.ventes', { n: 0 })}{!A.passu && A.n ? <small>{[tr('v4.ventes', { n: A.n }), A.pasLu ? tr('v4g.annuleesPasLu', { n: A.pasLu }) : ''].filter(Boolean).join(' · ')}</small> : null}</span>,
            attrs: { ...lignesBenefice(true, false), 'data-arg-annulees-c': A.passu ? '' : String(A.c) } }]}/></div> : null}
          {avant}
          <EntreePartageMois V={V} montant={montant}/>
        </div>
      </div>
      {/* (27 déc.) Les autres graphiques : rangés derrière « Plus de graphiques », montés seulement quand on les demande (la page s'ouvre plus vite). */}
      {V && V.gx ? <button type="button" className="q4-plus sb-lien" aria-expanded={plusGx ? 'true' : 'false'} data-arg-plus="" onClick={() => setPlusGx((v) => !v)}>{tr(plusGx ? 'q4.moinsGraphes' : 'q4.plusGraphes')}</button> : null}
      {plusGx ? <div className="n-v4a-gx" data-arg-gx="haut"><PorteGraphes key={V.cle} place={placeGx(V.mode)} {...V.gx} suite={suiteGx} benefice={V.heros === undefined ? undefined : { ...(V.heros || {}), ...(V.R ? { cout: V.R.cout, n: V.R.n, nCout: V.R.nCout } : {}) }} blocs={BLOCS_ARGENT[V.mode]} groupes={G_ARGENT[V.mode]} recu={V.recu ? { valeur: V.recu.valeur, partiel: V.recu.partiel, couverture: V.recu.couverture, points: V.graphe && V.graphe.points, n: V.graphe ? V.graphe.n : null } : null} periode={periodeGx(V)}/></div> : null}
      <div className="n-v4a-gx is-bas" data-arg-gx="suite" ref={setSuiteGx} style={plusGx && V && V.gx ? { '--gx-place': `${Math.ceil(((BLOCS_ARGENT[V.mode] || []).length - 1) / 2) * 330}px` } : undefined}/>
      </>}
    </div>
  );
}

// ── LA VUE D'ARGENT (Mois · Année) : partagée entre l'écran Mois (src/natif/ecrans/ArgentMois.jsx) et les pilules de Déclarer
// (une autre partie de l'écran), pour qu'« Année » touché sur Déclarer ouvre l'année. Une variable de module + un événement :
// rien d'écrit, rien de synchronisé (un choix d'affichage, revenu à « Mois » au rechargement).
let VUE_ARGENT = 'mois';
const EV_VUE = 'vrm:arg-v4-vue';
export const poserVueArgentV4 = (v) => { VUE_ARGENT = v === 'annee' || v === 'tout' ? v : 'mois'; try { window.dispatchEvent(new CustomEvent(EV_VUE, { detail: VUE_ARGENT })); } catch (_) {} };
let vueReprise = false;
export function useVueArgentV4() {
  const [v, setV] = React.useState(() => {
    if (!vueReprise) { vueReprise = true; const f = voirFeuille('argent-vue'); if (f && VUE_ARGENT === 'mois' && (f.v === 'annee' || f.v === 'tout')) VUE_ARGENT = f.v; }
    return VUE_ARGENT;
  });
  React.useEffect(() => { const f = () => setV(VUE_ARGENT); window.addEventListener(EV_VUE, f); f(); return () => window.removeEventListener(EV_VUE, f); }, []);
  return [v, poserVueArgentV4];
}

// LES PILULES D'ARGENT : Mois · Année · Déclarer (maquettes 12, 13, 14). `data-section` garde les repères d'hier.
// (11 déc., décision de Julien : « Argent : même navigation pour Mois et Statistiques ») `avecPages` (dès 760 px) : les cinq
// entrées d'Argent sur UNE rangée — Mois · Année · Statistiques · Déclarer · Factures — la même que la tête des autres pages
// d'Argent (ArgentNav, src/App.jsx : `ENTREES_ARGENT_LARGE`).
export function PilulesArgentV4({ valeur, onChange, avecPages = false }) {
  const opts = [{ cle: 'mois', libelle: tr('v4.ar.mois'), attrs: { 'data-section': 'resume' } }, { cle: 'annee', libelle: tr('v4.ar.annee'), attrs: { 'data-section': 'annee' } }, { cle: 'tout', libelle: tr('v4.ar.tout'), attrs: { 'data-section': 'tout' } }];
  if (avecPages) opts.push({ cle: 'stats', libelle: tr('v4.ar.stats'), attrs: { 'data-section': 'stats' } });
  opts.push({ cle: 'declarer', libelle: tr('v4.ar.declarer'), attrs: { 'data-section': 'declarer' } });
  if (avecPages) opts.push({ cle: 'factures', libelle: tr('v4.ar.factures'), attrs: { 'data-section': 'factures' } });
  return (
    <div className="n-v3-pilules" data-arg-pilules="v4" data-arg-nav-large={avecPages ? '' : undefined}>
      <Segmente forme="pilules" libelle={tr('v2.ar.segments')} valeur={valeur} onChange={onChange} options={opts}/>
    </div>
  );
}

const locale = () => { try { return document.documentElement.lang || 'fr'; } catch (_) { return 'fr'; } };
const nb = (x) => Math.round(Number(x)).toLocaleString(locale());
// (17 déc., argent-fiche-achats) LA RÈGLE DES MONTANTS : listes, détails ET grands chiffres s'écrivent par `montant` (src/format.js), centimes
// toujours — « 1 467,00 € » comme « 667,00 € » sur Aujourd'hui. Le grand chiffre pose « € » à part (`unite`) : on retire l'unité du texte.
export const chiffreHeros = (x) => montant(Number(x)).replace(/[\s\u00a0\u202f]*€$/, '');
const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));

// LES DOUZE BARRES DE L'ANNÉE (maquette 13) : la pièce des six mois, sur douze colonnes ; un mois à venir n'a pas de barre (sa
// colonne reste, la lettre aussi) ; un mois pas su = une barre vide (pointillé), jamais une barre à 0 inventée.
export function BarresAnnee({ mois = [], libelle = '', attrs = null }) {
  const max = Math.max(0, ...mois.map((m) => (m.v != null ? Number(m.v) : 0)));
  return (
    <div className="n-v4-barres n-v4a-barres12" role="img" aria-label={libelle} data-v4-barres={mois.map((m) => (m.v == null ? '' : cents(m.v))).join(',')} {...(attrs || {})}>
      {mois.map((m) => (
        <div key={m.cle} className={cx(m.courant && 'on', m.v == null && !m.futur && 'is-passu', m.futur && 'is-futur')}>
          <i style={{ height: m.futur ? '0%' : m.v == null || max <= 0 ? '4%' : Math.max(4, Math.round((Number(m.v) / max) * 100)) + '%' }}/>
          <span>{m.libelle}</span>
        </div>
      ))}
    </div>
  );
}

// ── 13 · ANNÉE. `A` : { annee, mois, recu, partiel, ecart, lu, benefice, repartition } (src/ecrans/Compta.jsx `ArgentMoisV2`).
export function AnneeV4({ A, montant }) {
  const loc = locale();
  const lettre = (ym) => { try { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(loc, { month: 'narrow' }).toLocaleLowerCase(loc); } catch (_) { return ''; } };
  const lu = !!(A && A.lu);
  const R = A ? A.repartition : null;
  const eur = (x, signe = '') => (x == null || !Number.isFinite(Number(x)) ? null : (Math.abs(Number(x)) >= 0.005 ? signe : '') + montant(Math.abs(Number(x))));   // jamais « ≥ » (10 déc.) : la couverture dessous   // « 0 € », jamais « −0 € »
  const B = A && A.benefice != null && Number.isFinite(Number(A.benefice)) ? Number(A.benefice) : null;
  const lignes = [
    { cle: 'ventes', libelle: tr('v4.r.ventes'), valeur: R ? eur(R.ca) : null },
    { cle: 'achats', libelle: tr('v4.r.achats'), valeur: R && !(R.nCout === 0 && R.n > 0) ? eur(R.cout, '−') : null },   // aucun prix connu : « — » (§5)
    { cle: 'frais', libelle: tr('v4.r.frais'), valeur: R ? eur(R.frais, '−') : null },
    { cle: 'benefice', libelle: tr('v4.r.benefice'), valeur: B == null ? null : (B < 0 ? '−' : '') + montant(Math.abs(B)), bon: B != null && B > 0,
      attrs: { 'data-arg-benefice-annee': cents(B) } },
  ];
  // (10 déc., argent-benefice — la règle de Mois) Des prix d'achat manquent : « bénéfice des ventes connues · N prix manquants »
  // (`beneficeConnu`, sinon « — »), et la rangée ouvre la saisie en série (§5 : le chiffre faux est la porte).
  // (10 déc.) Achats et Frais partiels : le montant sans « ≥ », la couverture dessous (la rangée Achats ouvre la saisie).
  if (R && R.n > 0 && R.nCout > 0 && R.nCout < R.n) lignes[1] = couvrir(lignes[1], tr('v4ns.prixConnus', { k: R.nCout, n: R.n }), typeof R.saisirPrix === 'function' ? R.saisirPrix : null);
  if (R && R.fraisInconnus > 0) lignes[2] = couvrir(lignes[2], tr('v4ns.fraisPasLus', { n: R.fraisInconnus }));
  const PX = A && A.prix && Number(A.prix.n) > 0 ? A.prix : null;
  if (PX) {
    const C = A.beneficeConnu != null && Number.isFinite(Number(A.beneficeConnu)) ? Number(A.beneficeConnu) : null;
    const manque = tr('jour.prixManquantsN', { n: PX.n });
    lignes[3] = { ...lignes[3], valeur: valeurBenefice(C == null ? null : (C < 0 ? '−' : '') + montant(Math.abs(C)), manque, !!A.avantDepenses && C != null),
      bon: false, onClick: PX.onClick || null,
      attrs: { 'data-arg-benefice-annee': cents(C), 'data-arg-benefice-connu': C == null ? '' : '1', 'data-v2-prix-manquants': String(PX.n), 'data-v2-porte': 'prix', 'data-arg-prix-sur': String(PX.sur || ''),
        ...(A.avantDepenses && C != null ? { 'data-v2-avant-depenses': '' } : {}), ...lignesBenefice(true, !!A.avantDepenses && C != null),
        'aria-label': tr('v4.r.benefice') + ' : ' + [C == null ? '—' : (C < 0 ? '−' : '') + montant(Math.abs(C)), manque].join(' · ') } };
  } else if (A && A.avantDepenses && B != null) {
    lignes[3] = { ...lignes[3], valeur: valeurBenefice(lignes[3].valeur, null, true), attrs: { ...lignes[3].attrs, 'data-v2-avant-depenses': '', ...lignesBenefice(false, true) } };
  }
  // « +31 % vs 2025 au 9 déc. » : la comparaison au même point (src/comparaisonMemePoint.js, calculée par l'écran) ; pas sûre ⇒ rien.
  const E = A && A.vs && A.vs.texte ? A.vs : null;
  const ecart = E ? { texte: E.texte, suite: E.suite, bon: E.bon } : null;
  return (
    <div className="n-v4-col" data-arg-v4-annee="">
      <GrandChiffre libelle={tr('v4.recuAnnee', { annee: String(A ? A.annee : new Date().getFullYear()) })}
        valeur={!lu ? undefined : A.recu == null ? null : chiffreHeros(A.recu)} unite="€"
        sous={lu && A.recu != null && A.partiel ? <LigneCouverture texte={A.couverture || tr('v4ns.partiel')}/> : ''} ecart={ecart}
        attrs={{ 'data-arg-panneau': 'annee', 'data-arg-recu-annee': cents(A && A.recu), 'data-arg-partiel': A && A.partiel ? '1' : undefined, 'data-arg-vs': E ? String(E.pct) : '', 'data-arg-vs-raison': A && A.vs ? A.vs.raison || '' : 'absent' }}/>
      <BarresAnnee libelle={tr('v4a.mois12', { annee: A ? String(A.annee) : '' })} mois={(A ? A.mois : []).map((m) => ({ ...m, libelle: lettre(m.cle) }))}/>
      <LabBaseVentes/>
      <ListeChiffres lignes={lignes} attrs={{ 'data-arg-repartition': 'annee' }}/>
      <ParSiteLazy R={R} montant={montant}/>
    </div>
  );
}

// (17 déc., urssaf-accompagne) « 14 · Déclarer » (`DeclarerV4`, `SitesDeclarer`) est remplacé par le guide en cinq étapes
// (src/natif/ecrans/DeclarerGuide.jsx), au téléphone et à l'ordinateur.

// ── 15 · FACTURES. `F` : { lignes (undefined lecture · null pas su · [{ id, numero, acheteur, jour, mois, ttc, avoir }]),
// ouvrir(id), maFacture(), abonnement(), autres: [{ cle, titre, onClick }] }.
// (14 déc., lot factures-simples — Julien : « Il faut qu'on puisse voir lesquels ont déjà été envoyés ») chaque ligne porte
// `envoyee` (« Envoyée le 12 déc. à 14:32 », la trace du serveur d'envoi, '' sinon : aucun état) et `rang` ; la page se
// range : À envoyer · Envoyées · Toutes (avec leur nombre). Par défaut « À envoyer » s'il y en a, sinon « Toutes ».
export function FacturesV4({ F, montant }) {
  const loc = locale();
  const L0 = F ? F.lignes : undefined;
  const [rangChoisi, setRang] = React.useState('');
  // (1er janv. 2027) `F.pretes` : les ventes Pro prêtes (la liste de l'ordinateur), `F.nPretes` leur nombre ; une facture émise déjà dans
  // cette liste (`dite`) n'est pas comptée deux fois.
  const nP = (F && F.nPretes) || 0;
  const nA = nP + (Array.isArray(L0) ? L0.filter((l) => l.rang === 'a-envoyer' && !l.dite).length : 0);
  const nE = Array.isArray(L0) ? L0.filter((l) => l.rang === 'envoyee').length : 0;
  const rang = rangChoisi || (nA ? 'a-envoyer' : 'toutes');
  const L = !Array.isArray(L0) ? L0 : rang === 'a-envoyer' ? L0.filter((l) => l.rang === 'a-envoyer' && !l.dite) : rang === 'envoyees' ? L0.filter((l) => l.rang === 'envoyee') : L0;
  const groupes = React.useMemo(() => {
    if (!Array.isArray(L)) return [];
    const out = []; const par = new Map();
    for (const l of L) { const k = l.mois || ''; if (!par.has(k)) { const g = { cle: k, lignes: [] }; par.set(k, g); out.push(g); } par.get(k).lignes.push(l); }
    return out;
  }, [L]);
  const nomMois = (ym) => { try { const [y, m] = String(ym).split('-').map(Number); const t = new Date(y, m - 1, 1).toLocaleDateString(loc, y === new Date().getFullYear() ? { month: 'long' } : { month: 'long', year: 'numeric' }); return t.charAt(0).toLocaleUpperCase(loc) + t.slice(1); } catch (_) { return ym; } };
  return (
    <div className="n-v4-col" data-arg-v4-factures="" data-fac-v4-n={Array.isArray(L) ? String(L.length) : ''}>
      {/* (29 déc., revue argent-declarer) Plus de contrôle « Émises · Abonnement » : « Abonnement » NAVIGUAIT (un lien déguisé en choix) et
          « Émises » répétait le compteur du filtre voisin, deux segmentés empilés. Une seule rangée de pilules (les rangs) ; l'abonnement est
          une rangée à chevron sous « Ma facture ». */}
      {Array.isArray(L0) && (L0.length || nP) ? <div className="n-v3-pilules" data-fac-v4-rangs={rang}>
        <Segmente forme="pilules" libelle={tr('fa.rang')} valeur={rang} onChange={(k) => setRang(k)}
          options={[{ cle: 'a-envoyer', libelle: tr('fa.filtre.a-envoyer'), n: nA || null, place: true, attrs: { 'data-fac-v4-rang': 'a-envoyer' } },
            { cle: 'envoyees', libelle: tr('fa.filtre.envoyees'), n: nE || null, place: true, attrs: { 'data-fac-v4-rang': 'envoyees' } },
            { cle: 'toutes', libelle: tr('fa.filtre.toutes'), attrs: { 'data-fac-v4-rang': 'toutes' } }]}/>
      </div> : null}
      {F && F.pretes ? <div data-fac-v4-pretes={nP} hidden={rang !== 'a-envoyer' || !nP}>{F.pretes}</div> : null}
      {Array.isArray(L) && Array.isArray(L0) && (L0.length || nP) && !L.length && !(rang === 'a-envoyer' && nP) ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-rang-vide': rang }}>
        <LigneListe icone={<IconeV3 nom="doc" taille={18}/>} titre={tr(rang === 'a-envoyer' ? 'fa.rang.videAEnvoyer' : 'fa.rang.videEnvoyees')}/>
      </ListeGroupee> : null}
      {L === undefined ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-lecture': '' }}>
        {[0, 1].map((k) => <LigneListe key={k} icone={<IconeV3 nom="doc" taille={18}/>} titre={<span className="n-v4-os n-v4a-os-titre" aria-hidden="true"/>} sous={<span className="n-v4-os n-v4a-os-sous" aria-hidden="true"/>}/>)}
      </ListeGroupee> : null}
      {L === null ? <ListeGroupee className="n-v4a-liste"><LigneListe icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('v4a.fac.pasLuesTitre')} valeur="—"/></ListeGroupee> : null}
      {/* (13 déc., chiffres incohérents n° 19) Lues, aucune émise : une ligne le DIT sous « Émises » (jamais un vide muet). */}
      {Array.isArray(L0) && L0.length === 0 && !nP ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-aucune': '' }}><LigneListe icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('v4a.fac.aucune')}/></ListeGroupee> : null}
      {/* (1er janv. 2027) Aucune facture : le geste est là, en toutes lettres (le « + » de la barre ne se voyait pas). */}
      {Array.isArray(L0) && L0.length === 0 && !nP ? <button type="button" className="sb-btn-plein n-v4a-fac-nouvelle" data-fac-v4-creer="" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:fac-v4-nouvelle')); } catch (_) {} }}>{tr('v4a.fac.nouvelle')}</button> : null}
      {groupes.map((g) => (
        <React.Fragment key={g.cle}>
          <Lab>{nomMois(g.cle)}</Lab>
          <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-mois': g.cle }}>
            {g.lignes.map((l) => <LigneListe key={l.id} icone={<IconeV3 nom="doc" taille={18}/>} titre={l.numero} sous={<>{[l.acheteur, l.jour].filter(Boolean).join(' · ')}{l.envoyee ? <span className="n-v4a-envoyee" data-fac-v4-envoyee="">{l.envoyee}</span> : null}</>}
              valeur={l.ttc == null ? '—' : (l.avoir ? '−' : '') + montant(Math.abs(l.ttc) / 100)} fin="chevron" onClick={F && F.ouvrir ? () => F.ouvrir(l.id) : null}
              attrs={{ 'data-fac-v4-ligne': l.numero, 'data-fac-v4-etat': l.rang || '' }}/>)}
          </ListeGroupee>
        </React.Fragment>
      ))}
      <ListeGroupee className="n-v4a-liste n-v4a-seul" attrs={{ 'data-fac-v4-fiche': '' }}>
        <LigneListe icone={<IconeV3 nom="personne" taille={18}/>} titre={tr('compta.maFacture')} valeur={tr('v4a.fac.siret')} fin="chevron" onClick={F ? F.maFacture : null} attrs={{ 'data-fac-v4-ma-facture': '' }}/>
        {F && F.abonnement ? <LigneListe icone={<IconeV3 nom="euro" taille={18}/>} titre={tr('v4a.fac.abonnement')} fin="chevron" onClick={F.abonnement} attrs={{ 'data-fac-v4': 'abonnement' }}/> : null}
      </ListeGroupee>
      {/* (13 déc., n° 19) Factures reçues, facture électronique : un groupe TITRÉ, hors de « Émises ». */}
      {F && Array.isArray(F.autres) && F.autres.length ? <Lab attrs={{ 'data-fac-v4-autres-titre': '' }}>{tr('v4a.fac.autres')}</Lab> : null}
      {F && Array.isArray(F.autres) && F.autres.length ? <ListeGroupee className="n-v4a-liste n-v4a-seul" attrs={{ 'data-fac-v4-autres': '' }}>
        {F.autres.map((a) => <LigneListe key={a.cle} icone={<IconeV3 nom={a.icone || 'doc'} taille={18}/>} titre={a.titre} valeur={a.valeur == null ? null : a.valeur} fin="chevron" onClick={a.onClick} attrs={{ 'data-fac-v4-autre': a.cle }}/>)}
      </ListeGroupee> : null}
    </div>
  );
}

// ── 16 · STATISTIQUES : depuis le 18 déc. (stats-comme-journee), src/natif/ecrans/StatsQuestions.jsx.
