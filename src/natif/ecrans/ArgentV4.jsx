// ════════════════════════════════════════════════════════════════════════════
//  ARGENT v4 AU TÉLÉPHONE — les maquettes VALIDÉES par Julien le 9 déc. (13 Année · 14 Déclarer · 15 Factures · 16 Statistiques).
//  Julien : « fais exactement ça », « enlève les textes de merde », « que le chargement ne fasse pas bouger les boutons ».
//  AUCUN calcul ici : chaque chiffre arrive calculé par l'écran propriétaire (src/ecrans/Compta.jsx, src/ecrans/Stats.jsx,
//  src/FacturePro.jsx) par les MÊMES règles qu'hier. Trois états partout : `undefined` en lecture (squelette de la même taille) ·
//  `null` pas su (« — », §5) · la valeur lue. Rien de ce qui existait ne disparaît : ce qui n'a pas de place sur la maquette est
//  derrière le « ⋯ » du haut ou une rangée qui ouvre sa page.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { useBaseKO } from '../../baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : « — », jamais une attente sans fin
import { tr } from '../../i18n/index.js';
import { Segmente, Pourquoi } from '../index.js';
import { GrandChiffre, BoutonBlanc, Lab, ListeChiffres } from '../v4.jsx';
import { AvertAnnulation, NoteVentesVieilles } from '../../ventes/AnnulationNotes.jsx';   // (17 déc., lot-annule)
import { ListeGroupee, LigneListe, IconeV3, PiluleMenu } from '../v3.jsx';
import { cx } from '../outils.js';
import { montant } from '../../format.js';
import '../v4-argent.css';
import { lazySur } from '../../chargementSur.js';
import { LogoSite } from '../LogoSite.jsx';   // (15 déc., combien-je-declare dans l’app) Déclarer → Par site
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

// ── LA VUE D'ARGENT v4 (Mois et Année, téléphone et ordinateur) — 10 déc. après-midi. AUCUN calcul : tout arrive de
// src/ecrans/Compta.jsx (`ArgentMoisV2`) par les règles d'hier (`beneficePeriode`, `herosBenefice`, `recuPublieEntre`).
// En haut le BÉNÉFICE (sa marge, ou son manque NOMMÉ « 2 prix manquants » — la porte de la saisie, jamais « ≥ » ni « au moins »),
// puis « Reçu » (daté au versement) ; UN graphique de ce qui est vendu ; « Par site » ; ce qui sort ; à venir ; annulées et retours.
// Un nombre n'est écrit qu'UNE fois : les ventes = le total du graphique, le bénéfice = le héros.
// `V` : { mode, periode (libellé), choix, heros, recu, graphe, R, sorties, aVenir, annulees }.
const eurSigne = (x, montant) => (x == null || !Number.isFinite(Number(x)) ? null : (Number(x) < 0 && Math.round(Math.abs(Number(x)) * 100) ? '−' : '') + montant(Math.abs(Number(x))));
export function VueArgentV4({ V, montant, avant = null }) {
  // (17 déc., etats-erreur — audit F2, design réel) Base injoignable : le bénéfice et le graphique ne viendront pas. « — » et
  // la raison (sous « Pourquoi ? »), jamais un squelette pour toujours sous le bloc de panne.
  const baseKO = useBaseKO();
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
  // (16 déc., revue-parfaite-c) Pas su avec la pilule en haut : la ligne du dessous GARDE sa place (la géométrie de l'attente,
  // onglets-v3 V1 : rien ne bouge à la lecture) et dit, en une phrase, ce que la pilule ouvre — plus de ligne vide.
  const sous = !lu ? '' : pilEnHaut ? (marge || <span data-arg-manque-sous="">{tr('v4g.manqueSous')}</span>) : <>{marge}{marge && (manque || raison) ? ' · ' : ''}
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
  const recuFondu = (memeQueVendu || memeQueFinal) && !R.couverture;   // (intégration) « Vendu en … » ou le total des finalisées : le même nombre
  const vsFondu = recuFondu && R.vs && R.vs.texte ? <span className={cx('n-v4a-vs', 'n-v4a-gr-vs', R.vs.bon && 'n-v4-bon')} data-signe={R.vs.bon ? '+' : undefined} data-arg-vs-fondu="">{R.vs.texte}{R.vs.suite ? ' ' + R.vs.suite : ''}</span> : null;
  // (intégration) Avec « Vendu en … » en tête de liste, seule la rangée « Reçu » s'efface ; la rangée du vendu reste.
  const recuLigneR = recuLigne.find((l) => l.cle === 'recu') || null;
  // (17 déc., bancs réparés — décision du coordinateur) « Vendu en … » = « Ventes finalisées en … » (rien en cours, rien de partiel, aucune
  // couverture) : le graphique écrit déjà ce nombre ⇒ la rangée du vendu s'efface (§7 : un nombre ne s'écrit qu'une fois), ses repères
  // (`data-arg-vendu`, ventes, en cours) passent sur le bloc du graphique, qui écrit ce même nombre.
  const venduFondu = !!(VD && VD.valeur != null && !VD.partiel && !(VD.enCours > 0) && !VD.couverture && G && G.total != null && Math.round(VD.valeur * 100) === Math.round(G.total * 100));
  const recuLigneV = recuLigne.find((l) => l.cle === 'vendu') || null;
  const recuVisible = recuLigne.filter((l) => !(recuFondu && l.cle === 'recu') && !(venduFondu && l.cle === 'vendu'));
  const S = V ? V.sorties : null;
  const A = V ? V.annulees : undefined;
  // (10 déc., revue) À l'ordinateur, « Ce qui sort » et « À venir » vont sous le graphique quand « Par site » occupe la colonne de
  // droite ; un seul site (pas de « Par site ») ⇒ ils passent à droite. Au téléphone l'ordre ne change pas (v4-argent.css).
  const plusieursSites = !!(V && V.R && Array.isArray(V.R.parSite) && V.R.parSite.length >= 2);
  const blocAVenir = V && V.aVenir && V.aVenir.length ? <div className="n-v4a-b-avenir"><Lab attrs={{ 'data-arg-avenir': '' }}>{tr('v4g.aVenir')}</Lab><ListeChiffres lignes={V.aVenir} attrs={{ 'data-arg-avenir-liste': '' }}/></div> : null;
  const blocsBas = <>
    {S && S.lignes.length ? <div className="n-v4a-b-sorties"><Lab attrs={{ 'data-arg-sorties': '' }}>{tr('v4g.sort')}</Lab><ListeChiffres lignes={S.lignes} attrs={{ 'data-arg-repartition': V.mode === 'annee' ? 'annee' : '' }}/></div> : null}
    {plusieursSites ? null : blocAVenir}
  </>;
  return (
    <div className={cx('n-v4-col', 'n-v4a-vue')} data-arg-v4-vue={V ? V.mode : ''} data-arg-v4-periode={V && V.cle ? V.cle : ''}>
      {V && V.choix ? <div className="n-v4a-choix" data-arg-choix-mois={V.choix.valeur}>
        <PiluleMenu libelle={V.choix.libelle} valeur={V.choix.valeur} options={V.choix.options} onChoisir={V.choix.onChoisir} attrs={{ 'data-arg-choix': 'mois', 'aria-label': tr('v4g.choixMois') }}/>
      </div> : null}
      {/* (10 déc., revue du coordinateur) Des BLOCS rangés : au téléphone une colonne (bénéfice, reçu, graphique, par site, ce qui
          sort, à venir, annulées) ; à l'ordinateur, à gauche le bénéfice et le reçu côte à côte, le graphique, ce qui sort et à venir ;
          à droite par site et annulées (v4-argent.css : `display: contents` + `order` au téléphone). */}
      <div className="n-v4a-haut" data-arg-un-site={plusieursSites ? undefined : ''}>
        <div className="n-v4a-haut-g">
          <div className="n-v4a-tete2">
            <GrandChiffre libelle={!V ? '' : tr(H && H.notion === 'brut' ? 'v4g.brutEn' : 'v4g.beneficeEn', { p: V.periode })}
              valeur={!lu ? undefined : hv == null ? (pilEnHaut ? <><span className="n-v4-inconnu" data-v4-inconnu="">—</span>{pilManque}{raisonEl}</> : null) : (hv < 0 && Math.round(Math.abs(hv) * 100) ? '−' : '') + chiffreHeros(Math.abs(hv))} unite={hv == null ? '' : '€'} sous={sous}
              attrs={{ 'data-arg-heros': 'benefice', 'data-arg-heros-inconnu': lu && hv == null ? '' : undefined, 'data-benef-notion': lu && H ? H.notion : '', 'data-arg-heros-cents': hv == null ? '' : String(Math.round(hv * 100)), 'data-arg-marge': lu && H && H.marge != null ? String(Math.round(H.marge * 1000) / 10) : '' }}/>
            {recuVisible.length ? <ListeChiffres lignes={recuVisible} attrs={{ 'data-arg-recu-liste': '' }}/> : null}
            {/* (17 déc., lot-annule) « Peut-être faux : 1 vente annulée non reliée » : le chiffre ne change pas, la ligne le dit. */}
            {V && V.cle ? <AvertAnnulation mois={String(V.cle)} lieu="argent"/> : null}
            <NoteVentesVieilles lieu="argent"/>
          </div>
          <div className="n-v4a-b-graphe" data-arg-graphe-rien={G && (G.pasPublie || G.n === 0) ? '' : undefined}
            {...(venduFondu && recuLigneV ? { ...recuLigneV.attrs, 'aria-label': undefined, 'data-arg-panneau': undefined, 'data-arg-vendu-fondu': '' } : {})}>
            {recuFondu && recuLigneR ? <span hidden {...recuLigneR.attrs} aria-label={undefined} data-arg-recu-fondu=""/> : null}
            {baseKO && !(G && G.points) ? <div data-arg-graphe-base=""><p className="n-v4-lab">{V ? tr('v4g.venduEn', { p: V.periode }) : ''}</p><p className="n-v4-lab" style={{ margin: '6px 0 0' }}><b aria-hidden="true">—</b>{' '}{tr('ee.liste.pasLue')}</p></div> :
            <GrapheLazy mode={V ? V.mode : 'mois'} titre={V ? tr('v4g.venduEn', { p: V.periode }) : ''} points={G ? G.points : null} courbe={G ? G.courbe : null}
              suite={vsFondu || (venduFondu && VD.vs && VD.vs.texte ? <span className={cx('n-v4a-vs', 'n-v4a-gr-vs', VD.vs.bon && 'n-v4-bon')} data-signe={VD.vs.bon ? '+' : undefined} data-arg-vendu-vs-fondu={String(VD.vs.pct)}>{VD.vs.texte}{VD.vs.suite ? ' ' + VD.vs.suite : ''}</span> : null)} redit={!!(VD && VD.valeur != null && !VD.couverture && G && G.total != null && Math.round(VD.valeur * 100) === Math.round(G.total * 100))} total={G ? G.total : null} n={G ? G.n : null} montant={montant} vide={G && G.pasPublie ? (G.pasLus > 0 ? (pasLusH && raison ? tr('v4g.pasCalcule') : tr('v4g.pasPublieComptes', { n: G.pasLus })) : tr('v4g.pasPublie')) : G && G.passu ? tr('v4g.passu') : G && G.n === 0 ? tr('v4g.vide', { p: V.periode }) : ''}/>}
          </div>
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
    </div>
  );
}

// ── LA VUE D'ARGENT (Mois · Année) : partagée entre l'écran Mois (src/natif/ecrans/ArgentMois.jsx) et les pilules de Déclarer
// (une autre partie de l'écran), pour qu'« Année » touché sur Déclarer ouvre l'année. Une variable de module + un événement :
// rien d'écrit, rien de synchronisé (un choix d'affichage, revenu à « Mois » au rechargement).
let VUE_ARGENT = 'mois';
const EV_VUE = 'vrm:arg-v4-vue';
export const poserVueArgentV4 = (v) => { VUE_ARGENT = v === 'annee' ? 'annee' : 'mois'; try { window.dispatchEvent(new CustomEvent(EV_VUE, { detail: VUE_ARGENT })); } catch (_) {} };
export function useVueArgentV4() {
  const [v, setV] = React.useState(VUE_ARGENT);
  React.useEffect(() => { const f = () => setV(VUE_ARGENT); window.addEventListener(EV_VUE, f); f(); return () => window.removeEventListener(EV_VUE, f); }, []);
  return [v, poserVueArgentV4];
}

// LES PILULES D'ARGENT : Mois · Année · Déclarer (maquettes 12, 13, 14). `data-section` garde les repères d'hier.
// (11 déc., décision de Julien : « Argent : même navigation pour Mois et Statistiques ») `avecPages` (dès 760 px) : les cinq
// entrées d'Argent sur UNE rangée — Mois · Année · Statistiques · Déclarer · Factures — la même que la tête des autres pages
// d'Argent (ArgentNav, src/App.jsx : `ENTREES_ARGENT_LARGE`).
export function PilulesArgentV4({ valeur, onChange, avecPages = false }) {
  const opts = [{ cle: 'mois', libelle: tr('v4.ar.mois'), attrs: { 'data-section': 'resume' } }, { cle: 'annee', libelle: tr('v4.ar.annee'), attrs: { 'data-section': 'annee' } }];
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

// (15 déc., combien-je-declare dans l’app — Julien : « ça ne doit pas demander le relevé, ça doit aller le chercher ») Le montant
// de la période DÉCOMPOSÉ par site, lu dans la ligne publiée (src/declare/declareSites.js `sitesDeclarer`) : chaque site à sa
// marque, l'argent reçu et le nombre de ventes ; un site pas lu ⇒ « — », « Pas lu : non compté », et la rangée ouvre SON écran
// (le geste qui le lit). Aucun champ, aucune saisie.
const LOGO_SITE = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
const NOM_SITE = { Vinted: 'Vinted', Leboncoin: 'Leboncoin', eBay: 'eBay', Vestiaire: 'Vestiaire Collective' };
function SitesDeclarer({ D, montant }) {
  const S = D && Array.isArray(D.sites) ? D.sites : null;
  if (!S || !S.length) return null;
  return <>
    <Lab>{tr('v4a.ds.titre')}</Lab>
    <ListeGroupee className="n-v4a-liste" attrs={{ 'data-arg-v4-sites': String(S.length) }}>
      {S.map((s) => {
        const pasLu = s.etat === 'pasLu';
        const nom = NOM_SITE[s.site] || s.site;
        const ouvrir = pasLu && typeof D.ouvrirSite === 'function' ? () => D.ouvrirSite(s.site) : null;
        return <LigneListe key={s.site} icone={LOGO_SITE[s.site] ? <LogoSite site={LOGO_SITE[s.site]} taille={20}/> : null} titre={nom}
          sous={pasLu ? tr('v4a.ds.pasLu') : tr(s.n === 1 ? 'v4a.ds.vente' : 'v4a.ds.ventes', { n: nb(s.n) })}
          valeur={pasLu || s.centimes == null ? '—' : montant(s.centimes / 100)} fin={ouvrir ? 'chevron' : null} onClick={ouvrir}
          attrsCorps={ouvrir ? { 'aria-label': tr('v4a.ds.ouvrir', { site: nom }) } : null}
          attrs={{ 'data-arg-v4-site': s.site, 'data-etat': s.etat, 'data-cts': s.centimes == null ? '' : String(s.centimes) }}/>;
      })}
    </ListeGroupee>
    <Pourquoi attrs={{ 'data-arg-v4-sites-pq': '' }}>{tr('v4a.ds.pq')}</Pourquoi>
  </>;
}

// ── 14 · DÉCLARER. `D` : { lu, periode, ca, partiel, cotis, taux, geste: { libelle, onClick|null, attrs }, aDater, plafond, declares,
// ouvrirDetail } (src/ecrans/Compta.jsx `DeclarerV4Compta`). Les rangées ouvrent le détail d'hier (la feuille « Déclaration »).
export function DeclarerV4({ D, montant }) {
  const lu = !!(D && D.lu);
  const coche = <span className="n-v4a-coche" aria-hidden="true"><IconeV3 nom="coche" taille={18}/></span>;
  // (12 déc., revue d'Argent) Rien à déclarer de calculable (statut pas choisi, rythme pas choisi, Ventes jamais ouvert) : plus de
  // « — » seul en grand ni de « J'ai déclaré » grisé pleine largeur. UNE ligne dit pourquoi, UN bouton fait le geste qui le règle ;
  // « J'ai déclaré » reste possible (en lien) s'il y a un mois à noter. Le chiffre faux est la porte (§5).
  const cause = lu && D.ca == null && D.cause ? D.cause : null;
  if (cause) return (
    <div className="n-v4-col" data-arg-v4-declarer="" data-arg-v4-cause={cause.cle}>
      <section className="n-v4-heros" {...{ 'data-arg-panneau': 'declarer', 'data-prevision-ca-v4': '' }}>
        <p className="n-v4-lab">{D.periode ? tr('v4a.dec.titre', { mois: D.periode }) : tr('v4a.dec.titreSans')}</p>
        <p className="n-v4-sous n-v4a-cause" data-arg-v4-cause-texte="">{cause.texte}</p>
      </section>
      <div className="n-v4a-geste">
        <BoutonBlanc onClick={cause.onClick} attrs={{ 'data-arg-v4-cause-geste': cause.cle }}>{cause.geste}</BoutonBlanc>
        {D.geste && D.geste.onClick ? <button type="button" className="sb-lien n-v4a-lien" onClick={D.geste.onClick} {...(D.geste.attrs || {})}>{D.geste.libelle}</button> : null}
      </div>
      {/* Seulement ce qui est connu : une rangée « — » sous une raison déjà dite ne dit rien de plus. */}
      {D.aDater != null || D.plafond != null ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-arg-v4-dec-lignes': '' }}>
        {D.aDater != null ? <LigneListe titre={tr('v4a.dec.aDater')} valeur={nb(D.aDater)} fin="chevron" onClick={D.ouvrirDetail} attrs={{ 'data-arg-v4-adater': String(D.aDater) }}/> : null}
        {D.plafond != null ? <LigneListe titre={tr('v4a.dec.plafond')} valeur={nb(D.plafond) + ' %'} fin="chevron" onClick={D.ouvrirDetail} attrs={{ 'data-arg-v4-plafond': String(D.plafond) }}/> : null}
      </ListeGroupee> : null}
    </div>
  );
  return (
    <div className="n-v4-col" data-arg-v4-declarer="">
      <GrandChiffre libelle={D && D.periode ? tr('v4a.dec.titre', { mois: D.periode }) : tr('v4a.dec.titreSans')}
        valeur={!lu ? undefined : D.ca == null ? null : nb(D.ca)} unite="€"
        sous={lu ? <>{D.cotis != null ? tr('v4a.dec.cotis', { m: montant(D.cotis), taux: D.taux }) : ''}{D.cotis != null && D.ca != null && D.partiel ? ' · ' : ''}{D.ca != null && D.partiel ? <LigneCouverture texte={Number(D.aDater) > 0 ? tr('v4ns.aDater', { n: Number(D.aDater) }) : tr('v4ns.partiel')}/> : null}</> : ''}
        attrs={{ 'data-arg-panneau': 'declarer', 'data-prevision-ca-v4': cents(D && D.ca), 'data-arg-partiel': D && D.partiel ? '1' : undefined }}/>
      <div className="n-v4a-geste">
        {/* (12 déc.) Un bouton qui ne peut rien faire ne se montre pas (jamais un « J'ai déclaré » grisé pleine largeur). */}
        {D && D.geste && D.geste.onClick ? <BoutonBlanc icone={<IconeV3 nom="coche" taille={18}/>} onClick={D.geste.onClick} attrs={D.geste.attrs || null}>{D.geste.libelle}</BoutonBlanc> : null}
      </div>
      <ListeGroupee className="n-v4a-liste" attrs={{ 'data-arg-v4-dec-lignes': '' }}>
        {/* (13 déc., lot compta-estimation) Les ventes pas encore datées de la période, estimées : À CÔTÉ du montant, jamais dedans. */}
        {lu && D.est && D.est.c > 0 ? <LigneListe titre={tr('cest.urssafEstime')} valeur={tr('cest.plusEstimes', { m: montant(D.est.c / 100) })} fin="chevron" onClick={D.ouvrirDetail}
          attrs={{ 'data-arg-v4-estime-c': String(D.est.c), 'data-arg-v4-estime-n': String(D.est.n) }}/> : null}
        <LigneListe titre={tr('v4a.dec.aDater')} sous={lu && D.lectureEnCours && Number(D.aDater) > 0 ? <span data-arg-v4-adater-encours="">{tr('v4a.dec.aDaterEnCours')}</span> : null} valeur={!lu ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : D.aDater == null ? '—' : nb(D.aDater)} fin="chevron" onClick={D ? D.ouvrirDetail : null}
          attrs={{ 'data-arg-v4-adater': lu && D.aDater != null ? String(D.aDater) : '' }}/>
        <LigneListe titre={tr('v4a.dec.plafond')} valeur={!lu ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : D.plafond == null ? '—' : nb(D.plafond) + ' %'} fin="chevron" onClick={D ? D.ouvrirDetail : null}
          attrs={{ 'data-arg-v4-plafond': lu && D.plafond != null ? String(D.plafond) : '' }}/>
      </ListeGroupee>
      <SitesDeclarer D={D} montant={montant}/>
      {D && Array.isArray(D.declares) && D.declares.length ? <>
        <Lab>{String(D.annee)}</Lab>
        <ListeGroupee className="n-v4a-liste" attrs={{ 'data-arg-v4-declares': String(D.declares.length) }}>
          {D.declares.map((x) => <LigneListe key={x.ym} titre={x.libelle} valeur={x.ca == null ? '—' : montant(x.ca)} fin={coche} attrs={{ 'data-arg-v4-declare': x.ym }}/>)}
        </ListeGroupee>
      </> : null}
    </div>
  );
}

// ── 15 · FACTURES. `F` : { lignes (undefined lecture · null pas su · [{ id, numero, acheteur, jour, mois, ttc, avoir }]),
// ouvrir(id), maFacture(), abonnement(), autres: [{ cle, titre, onClick }] }.
// (14 déc., lot factures-simples — Julien : « Il faut qu'on puisse voir lesquels ont déjà été envoyés ») chaque ligne porte
// `envoyee` (« Envoyée le 12 déc. à 14:32 », la trace du serveur d'envoi, '' sinon : aucun état) et `rang` ; la page se
// range : À envoyer · Envoyées · Toutes (avec leur nombre). Par défaut « À envoyer » s'il y en a, sinon « Toutes ».
export function FacturesV4({ F, montant }) {
  const loc = locale();
  const L0 = F ? F.lignes : undefined;
  const [rangChoisi, setRang] = React.useState('');
  const nA = Array.isArray(L0) ? L0.filter((l) => l.rang === 'a-envoyer').length : 0;
  const nE = Array.isArray(L0) ? L0.filter((l) => l.rang === 'envoyee').length : 0;
  const rang = rangChoisi || (nA ? 'a-envoyer' : 'toutes');
  const L = !Array.isArray(L0) ? L0 : rang === 'a-envoyer' ? L0.filter((l) => l.rang === 'a-envoyer') : rang === 'envoyees' ? L0.filter((l) => l.rang === 'envoyee') : L0;
  const groupes = React.useMemo(() => {
    if (!Array.isArray(L)) return [];
    const out = []; const par = new Map();
    for (const l of L) { const k = l.mois || ''; if (!par.has(k)) { const g = { cle: k, lignes: [] }; par.set(k, g); out.push(g); } par.get(k).lignes.push(l); }
    return out;
  }, [L]);
  const nomMois = (ym) => { try { const [y, m] = String(ym).split('-').map(Number); const t = new Date(y, m - 1, 1).toLocaleDateString(loc, { month: 'long' }); return t.charAt(0).toLocaleUpperCase(loc) + t.slice(1); } catch (_) { return ym; } };
  return (
    <div className="n-v4-col" data-arg-v4-factures="" data-fac-v4-n={Array.isArray(L) ? String(L.length) : ''}>
      <div className="n-v3-pilules" data-fac-v4-pilules="">
        <Segmente forme="pilules" libelle={tr('compta.factures')} valeur="emises" onChange={(k) => { if (k === 'abonnement' && F && F.abonnement) F.abonnement(); }}
          options={[{ cle: 'emises', libelle: tr('v4a.fac.emises'), n: Array.isArray(L) && L.length ? L.length : null, place: true, attrs: { 'data-fac-v4': 'emises' } }, { cle: 'abonnement', libelle: tr('v4a.fac.abonnement'), attrs: { 'data-fac-v4': 'abonnement' } }]}/>
      </div>
      {Array.isArray(L0) && L0.length ? <div className="n-v3-pilules" data-fac-v4-rangs={rang}>
        <Segmente forme="pilules" libelle={tr('fa.rang')} valeur={rang} onChange={(k) => setRang(k)}
          options={[{ cle: 'a-envoyer', libelle: tr('fa.filtre.a-envoyer'), n: nA || null, place: true, attrs: { 'data-fac-v4-rang': 'a-envoyer' } },
            { cle: 'envoyees', libelle: tr('fa.filtre.envoyees'), n: nE || null, place: true, attrs: { 'data-fac-v4-rang': 'envoyees' } },
            { cle: 'toutes', libelle: tr('fa.filtre.toutes'), attrs: { 'data-fac-v4-rang': 'toutes' } }]}/>
      </div> : null}
      {Array.isArray(L) && Array.isArray(L0) && L0.length && !L.length ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-rang-vide': rang }}>
        <LigneListe icone={<IconeV3 nom="doc" taille={18}/>} titre={tr(rang === 'a-envoyer' ? 'fa.rang.videAEnvoyer' : 'fa.rang.videEnvoyees')}/>
      </ListeGroupee> : null}
      {L === undefined ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-lecture': '' }}>
        {[0, 1].map((k) => <LigneListe key={k} icone={<IconeV3 nom="doc" taille={18}/>} titre={<span className="n-v4-os n-v4a-os-titre" aria-hidden="true"/>} sous={<span className="n-v4-os n-v4a-os-sous" aria-hidden="true"/>}/>)}
      </ListeGroupee> : null}
      {L === null ? <ListeGroupee className="n-v4a-liste"><LigneListe icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('v4a.fac.pasLues')} valeur="—"/></ListeGroupee> : null}
      {/* (13 déc., chiffres incohérents n° 19) Lues, aucune émise : une ligne le DIT sous « Émises » (jamais un vide muet). */}
      {Array.isArray(L) && L.length === 0 ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-fac-v4-aucune': '' }}><LigneListe icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('v4a.fac.aucune')}/></ListeGroupee> : null}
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
