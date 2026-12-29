// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES ACHATS DE MA JOURNÉE (16 déc. 2026, lot achats-journee — remplace la section de tuiles du 15 déc.) — Julien : « je ne veux
//  pas les statistiques d'achat dans ma journée [comme ça]. Je veux vraiment que ce soit bien fait. Donc achat de la journée, de la
//  semaine, du mois, avec l'évolution, le panier moyen des achats, pour pouvoir comparer avec les ventes. »
//  LA FORME DES INDICATEURS DES VENTES, juste au-dessus (src/natif/ecrans/IndicateursJournee.jsx) : le même bloc (`n-v4-ind-bloc`),
//  les mêmes cases (`n-v4-ind-c`, hauteurs fixes), le même graphique en bâtons (`n-v4-ind-batons`, toucher = la valeur), et LA MÊME
//  période : au téléphone, le sélecteur Jour · Semaine · Mois du haut (`vrm_v4_ind_periode`, suivi au toucher, aucun second
//  sélecteur) ; à l'ordinateur, les trois périodes côte à côte (`cote`), comme les ventes.
//  · cases : Dépensé (grand) · Panier moyen · Achats, puis la comparaison aux ventes de la MÊME période : Part du CA, Écart de panier ;
//  · bâtons : les 7 jours / 8 semaines / 6 mois, deux barres par période — les ventes (le CA des bâtons du haut, la même série,
//    jamais recalculée) et les achats — sur une même échelle : l'évolution et la comparaison se lisent d'un regard.
//  AUCUN calcul ici : src/achats/statsAchats.js `indicateursAchats` (LA règle de « Dépensé », par la date de l'achat, comptes
//  sélectionnés) ; les ventes viennent de `indicateursPeriodes` / `seriesBatons` (leur propriétaire).
//  Couverture (§5) : un prix pas lu ne compte jamais pour 0 — la case dit « N sans prix › » et OUVRE Achats, où il se
//  complète ; jamais « ≥ » devant un chiffre (décision du 10 déc.). Trois états : `undefined` lecture · `null` « — » · la valeur.
//  Le détail (coefficient, marques, sites, rythme) reste dans la feuille d'avant (src/natif/ecrans/StatsAchats.jsx), UNE ligne.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, monnaie, localeCourante, date as dateLoc } from '../../i18n/index.js';
import { Lab, ListeChiffres, useToucheGraphe } from '../v4.jsx';
import { indicateursAchats, BATONS_ACHATS, EVT_OUVRIR_STATS_ACHATS, PERIODES_JOURNEE, partsMarques, partsMarquesReleve, fenetresAchats, MARQUE_INCONNUE, MARQUE_AUTRES } from '../../achats/statsAchats.js';
import Donut from '../Donut.jsx';   // (16 déc.) « pareil camembert pour les marques »
import { detailMarques } from '../../achats/detailMarques.js';   // (16 déc.) « fais plus qualitatif » : le détail par marque
import { lignesReleve } from '../../aujourdhui/lectures.js';
import { ownerAchats, outilsAchats } from '../../achats/outilsJournee.js';
import { usePubStatsAchats } from './StatsAchats.jsx';
import { PlaceAchats, CLE_PERIODE_JOURNEE } from './AchatsJourneePlace.jsx';

const TITRE_IND = { jour: 'v4.ind.jour', semaine: 'v4.ind.semaine', mois: 'v4.aj.ceMois' };
const lirePeriode = () => { try { const v = localStorage.getItem(CLE_PERIODE_JOURNEE); return PERIODES_JOURNEE.includes(v) ? v : 'jour'; } catch (_) { return 'jour'; } };
const deci = (x) => (Number.isInteger(Math.round(Number(x) * 100) / 100) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// La règle d'écriture des indicateurs : à l'euro près dès 100 €, les centimes en dessous.
const eur = (v) => (Math.abs(v) >= 100 ? monnaie(Math.round(v), 'EUR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : monnaie(Number(v), 'EUR', deci(v)));
const signe = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + eur(Math.abs(v));
const proche = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 3 * 3600000;   // un changement d'heure près
const etatDe = (x) => (x === undefined ? 'lecture' : x == null ? 'passu' : x.auMoins || x.partiel ? 'partiel' : 'lu');

// LA PÉRIODE DE MA JOURNÉE : le sélecteur du haut range SON choix ; un toucher sur l'un de ses boutons (`data-v4-ind-p`) est suivi.
function usePeriodeJournee() {
  const [p, setP] = React.useState(lirePeriode);
  React.useEffect(() => {
    const f = (e) => { const b = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-v4-ind-p]') : null; if (!b) return; const q = b.getAttribute('data-v4-ind-p'); if (PERIODES_JOURNEE.includes(q)) setP(q); };
    const g = () => setP(lirePeriode());
    document.addEventListener('click', f); document.addEventListener('keyup', g);
    return () => { document.removeEventListener('click', f); document.removeEventListener('keyup', g); };
  }, []);
  return p;
}

function lettre(p, de) {
  try {
    if (p === 'jour') return new Date(de).toLocaleDateString(localeCourante(), { weekday: 'narrow' }).toLocaleUpperCase(localeCourante());
    if (p === 'semaine') return new Date(de).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'numeric' });
    return new Date(de).toLocaleDateString(localeCourante(), { month: 'short' }).replace(/\.$/, '');
  } catch (_) { return ''; }
}
const quand = (p, de) => (p === 'jour' ? dateLoc(de, { weekday: 'short', day: 'numeric' })
  : p === 'semaine' ? tr('v4.ind.semaineDu', { date: dateLoc(de, { day: 'numeric', month: 'short' }) }) : dateLoc(de, { month: 'long', year: 'numeric' }));

// LES BÂTONS : deux barres par période, ventes (le gris clair du CA du haut) puis achats (l'encre), une seule échelle.
function BatonsAchats({ p, serie, ventes }) {
  const n = BATONS_ACHATS[p];
  const L = Array.isArray(serie) ? serie : [];
  const V = Array.isArray(ventes) ? ventes : [];
  // La barre des ventes d'une période : le bâton du haut qui commence le même jour (jamais par son rang) ; sinon aucune barre.
  const venteDe = (b) => { const x = V.find((y) => y && proche(Number(y.de), b.de)); return x && x.v != null && Number.isFinite(Number(x.v)) ? { v: Number(x.v), partiel: !!x.partiel } : null; };
  const lignes = L.map((b) => ({ ...b, vente: venteDe(b) }));
  const max = Math.max(0, ...lignes.map((b) => (b.v != null ? b.v : 0)), ...lignes.map((b) => (b.vente ? b.vente.v : 0)));
  const { i: ti, attrs: tAttrs } = useToucheGraphe(L.length, true);
  const tb = ti != null ? lignes[ti] : null;
  const ecrit = (v) => (v == null ? '—' : eur(v));
  const passu = lignes.filter((b) => b.v == null).length;
  const partiels = lignes.filter((b) => b.partiel).length;
  const ligne = serie === undefined ? '' : serie === null ? tr('v4.ind.passu')
    : tb ? [tr('aj.achats') + ' ' + ecrit(tb.v) + (tb.partiel ? ' (' + tr('v4ns.partielCourt') + ')' : '') + (tb.n ? ' · ' + tr('aj.nAchats', { n: tb.n }) : ''),
      tr('aj.ventes') + ' ' + (tb.vente ? eur(tb.vente.v) : '—'), quand(p, tb.de)].join(' · ')
      : [partiels ? tr('v4.ind.hachure') : '', passu ? tr('v4.ind.vides', { n: passu }) : ''].filter(Boolean).join(' · ');
  const titre = tr('v4.ind.batons.' + p);
  const h = (v) => (v == null || v <= 0 ? 0 : max > 0 ? Math.max(3, Math.round((v / max) * 100)) : 3);
  return (
    <div className="n-v4-ind-graphe n-aj-graphe">
      <div className="n-v4-ind-tete">
        <span className="n-v4-ind-titre">{titre}</span>
        <span className="n-v4-ind-cles" aria-hidden="true"><span><i className="is-ca"/>{tr('aj.ventes')}</span><span><i className="is-benef"/>{tr('aj.achats')}</span></span>
      </div>
      <div className={'n-v4-ind-batons n-aj-batons' + (tb ? ' is-touche' : '')} role="img" aria-label={titre + (ligne ? ' · ' + ligne : '')} {...(serie ? tAttrs : {})}
        data-aj-batons={serie === undefined ? 'lecture' : serie === null ? 'passu' : lignes.map((b) => (b.v == null ? '' : String(Math.round(b.v * 100)))).join(',')}
        data-aj-ventes={serie ? lignes.map((b) => (b.vente ? String(Math.round(b.vente.v * 100)) : '')).join(',') : ''}
        data-aj-partiels={lignes.map((b, k) => (b.partiel ? k : null)).filter((k) => k != null).join(',')}
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {Array.from({ length: n }, (_, k) => {
          const b = lignes[k];
          const cl = ['n-v4-ind-col', b && b.courant && 'on', b && b.v == null && 'is-passu', k === ti && 'touche', !b && 'is-attente'].filter(Boolean).join(' ');
          return (
            <div key={b ? 'de-' + b.de : 'attente-' + k} className={cl} data-aj-col={k} data-aj-etat-col={!b ? 'lecture' : b.v == null ? 'passu' : b.v === 0 ? 'zero' : 'lu'}>
              <span className="n-v4-ind-col-zone">
                {b && b.vente && b.vente.v > 0 ? <i className={'n-aj-v' + (b.vente.partiel ? ' is-partiel' : '')} style={{ height: h(b.vente.v) + '%' }}/> : b ? <i className="n-aj-v n-aj-rien" style={{ height: 0 }}/> : null}
                {b && b.v != null && b.v > 0 ? <i className={'n-aj-a' + (b.partiel ? ' is-partiel' : '')} style={{ height: h(b.v) + '%' }}/> : b && b.v == null ? <em aria-hidden="true">—</em> : b ? <i className="n-aj-a n-aj-rien" style={{ height: 0 }}/> : null}
              </span>
              <span className="n-v4-ind-col-l">{b ? lettre(p, b.de) : ' '}</span>
            </div>
          );
        })}
      </div>
      <p className="n-v4-ind-legende" data-aj-legende="">{ligne || ' '}</p>
    </div>
  );
}

// UNE CASE, la forme de celles du haut (libellé, valeur, une ligne dessous) ; un toucher l'ouvre quand elle a un geste.
function Case({ cle, x, valeur, sous, grand = false, onClick = null, titre }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={'n-v4-ind-c' + (grand ? ' is-grand' : '')} onClick={onClick || undefined} title={titre}
      data-aj-cle={cle} data-aj-v={x && x.valeur != null ? String(x.valeur) : ''} data-aj-etat={etatDe(x)} data-v4-partiel={x && (x.auMoins || x.partiel) ? '1' : undefined}>
      <span className="n-v4-ind-l">{tr('aj.c.' + cle)}</span>
      <span className="n-v4-ind-v">{x === undefined ? <span className="n-v4-os n-v4-os-case" aria-hidden="true"/> : x == null ? '—' : valeur}</span>
      <span className="n-v4-ind-s">{sous || ' '}</span>
    </Tag>
  );
}

// (16 déc., Julien : « pareil camembert pour les marques ») PAR MARQUE, la période de la section : l'anneau partagé (src/natif/Donut.jsx)
// sur `partsMarques` (LA règle de « Dépensé » ; marque = le CHAMP marque de l'achat, jamais le titre ; sans elle « Marque non
// renseignée », une part à elle). « Nombre » ou « Montant » (un toucher, retenu sur cet appareil) ; en euros, un achat sans prix est dit.
const CLE_MESURE_MARQUES = 'vrm_aj_marques_mesure';
const CLE_QUI_MARQUES = 'vrm_aj_marques_qui';
const lireMesure = () => { try { return localStorage.getItem(CLE_MESURE_MARQUES) === 'eur' ? 'eur' : 'n'; } catch (_) { return 'n'; } };
const lireQui = () => { try { return localStorage.getItem(CLE_QUI_MARQUES) === 'ventes' ? 'ventes' : 'achats'; } catch (_) { return 'achats'; } };
function Choix({ valeurs, valeur, onChoix, libelle, attr }) {
  return (
    <div className="n-v4-ind-seg n-aj-mesure" role="radiogroup" aria-label={libelle}>
      {valeurs.map(([m, l]) => <button key={m} type="button" role="radio" aria-checked={m === valeur ? 'true' : 'false'} className="n-v4-ind-seg-c"
        {...{ [attr]: m }} onClick={() => onChoix(m)}>{l}</button>)}
    </div>
  );
}
// (16 déc., « fais plus qualitatif ») LES VENTES DE STATISTIQUES (le relevé de Ventes, `vrm_stats_ventes`) en lignes de Statistiques
// (`lignesReleve` : la marque LUE de l'annonce reliée par SA transaction, le prix d'achat RELIÉ, la date de mise en ligne lue). Lu une
// fois pour la section (les trois colonnes de l'ordinateur le partagent). undefined = en lecture ; null = relevé pas publié ici.
export function useLignesVentes() { return useVentesEtExtras().lignes; }
// (21 déc., argent-stats) les mêmes lectures, avec l'index des annonces et des transactions (`lireExtrasRepartition`) : « Par marque »
// de Statistiques lit la marque de l'annonce reliée par identité (transaction → item_id → annonce), même sans relevé.
export function useVentesEtExtras() {
  const outils = outilsAchats();
  const [x, setX] = React.useState(undefined);
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => {
    if (!outils || typeof outils.lireExtrasRepartition !== 'function') { setX(null); return undefined; }
    let vivant = true;
    Promise.resolve(outils.lireExtrasRepartition()).then((v) => { if (vivant) setX(v || null); }, () => { if (vivant) setX(null); });
    return () => { vivant = false; };
  }, [outils]);
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.k === 'vrm_stats_ventes') setTic((t) => t + 1); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const lignes = React.useMemo(() => {
    if (x === undefined) return undefined;
    const rel = outils && typeof outils.lireReleveVentes === 'function' ? outils.lireReleveVentes() : null;
    if (!rel || !Array.isArray(rel.l)) return null;
    return lignesReleve(rel.l, x, outils.dateMiseEnLigneMs);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, outils, tic]);
  return { lignes, extras: x };
}

// LE DÉTAIL PAR MARQUE (src/achats/detailMarques.js, aucune règle ici) : un tableau aligné — marque (vendues · achetées), achat moyen
// RELIÉ, vente moyenne, marge brute par paire et son coefficient, délai moyen — la couverture dessous, et UNE phrase quand elle est vraie.
const DUREE_JOURS = (n) => tr('aj.d.jours', { n });
function DetailMarques({ D }) {
  if (D === undefined) return null;
  if (D === null) return <p className="n-aj-det-note" data-aj-det="passu">{tr('aj.d.passu')}</p>;
  if (!D.n) return null;
  const v = (x, f) => (x == null ? <span className="n-aj-det-rien">—</span> : f(x));
  const coef = (c) => '×' + nombre(c, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const phrase = !D.phrase ? '' : D.phrase.type === 'marge' ? tr('aj.d.phraseMarge', { nom: D.phrase.nom, coef: coef(D.phrase.coef) })
    : tr('aj.d.phraseVite', { nom: D.phrase.nom, n: D.phrase.jours });
  return (
    <div className="n-aj-det-bloc" data-aj-det={String(D.lignes.length)} data-aj-det-couv={D.nCout + '/' + D.n}
      data-aj-det-lignes={JSON.stringify(D.lignes.map((l) => [l.k, l.ventes, l.achats, l.achatMoy, l.venteMoy, l.brutPaire, l.coef, l.jours]))}>
      {phrase ? <p className="n-aj-det-phrase" data-aj-det-phrase={D.phrase.type + ':' + D.phrase.k}>{phrase}</p> : null}
      <table className="n-aj-det">
        <thead><tr>
          <th scope="col">{tr('aj.d.marque')}</th><th scope="col">{tr('aj.d.achat')}</th><th scope="col">{tr('aj.d.vente')}</th>
          <th scope="col">{tr('aj.d.marge')}</th><th scope="col">{tr('aj.d.delai')}</th>
        </tr></thead>
        <tbody>
          {D.lignes.map((l) => (
            <React.Fragment key={l.k}>
              {/* « Marque non renseignée » : trop long pour la colonne au téléphone ⇒ une rangée pleine largeur à elle (revue du 16 déc.). */}
              {!l.nom && <tr className="n-aj-det-l0 is-sans"><th scope="colgroup" colSpan={5}><span className="n-aj-det-nom">{tr('aj.m.inconnue')}</span></th></tr>}
              <tr data-aj-det-ligne={l.k} className={'n-aj-det-l1' + (l.nom ? '' : ' is-sans')}>
                {l.nom ? <th scope="row"><span className="n-aj-det-nom">{l.nom}</span></th> : <td/>}
                <td>{v(l.achatMoy, eur)}</td>
                <td>{v(l.venteMoy, eur)}</td>
                <td>{l.brutPaire == null ? v(null) : signe(l.brutPaire)}</td>
                <td>{v(l.jours, DUREE_JOURS)}</td>
              </tr>
              <tr className={'n-aj-det-l2' + (l.nom ? '' : ' is-sans')}>
                <td colSpan={3}>{[tr('aj.d.vendues', { n: l.ventes }), l.achats != null ? tr('aj.d.achetees', { n: l.achats }) : ''].filter(Boolean).join(' · ')}</td>
                <td>{l.coef != null ? coef(l.coef) : ''}</td>
                <td/>
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <p className="n-aj-det-note" data-aj-det-note="">{tr('aj.d.couv', { c: D.nCout, n: D.n })}{D.nDelai < D.n ? ' · ' + tr('aj.d.couvDelai', { c: D.nDelai }) : ''}{D.autres > 0 ? ' · ' + tr('aj.d.autres', { n: D.autres }) : ''}</p>
    </div>
  );
}

function MarquesAchats({ p, pub, lignesV }) {
  const [mesure, setMesure] = React.useState(lireMesure);
  const [qui, setQui] = React.useState(lireQui);
  const choisirQui = (m) => { setQui(m); try { localStorage.setItem(CLE_QUI_MARQUES, m); } catch (_) { /* rien */ } };
  const choisirMesure = (m) => { setMesure(m); try { localStorage.setItem(CLE_MESURE_MARQUES, m); } catch (_) { /* rien */ } };
  const minute = Math.floor(Date.now() / 60000);
  // (16 déc., revue) Les VENTES : les lignes de Statistiques (`lignesV`), LA source du détail dessous — même fenêtre, même clé.
  const src = qui === 'ventes' ? lignesV : pub;
  const F = React.useMemo(() => { const W = fenetresAchats(p, Date.now()); return W[W.length - 1]; }, [p, minute]);
  const M = React.useMemo(() => {
    if (!src) return src;
    return qui === 'ventes' ? partsMarquesReleve(src, F.de, F.a, mesure) : partsMarques(src, F.de, F.a, mesure);
  }, [src, qui, F, mesure]);
  const D = React.useMemo(() => (lignesV === undefined ? undefined : detailMarques({ ventes: lignesV, pub, de: F.de, a: F.a })), [lignesV, pub, F]);
  if (M === undefined) return null;
  const nomDe = (g) => (g.k === MARQUE_INCONNUE ? tr('aj.m.inconnue') : g.k === MARQUE_AUTRES ? tr('aj.m.autres', { n: g.nMarques || 0 }) : g.nom);
  const parts = M ? M.parts.map((g) => ({ ...g, nom: nomDe(g), neutre: g.k === MARQUE_INCONNUE || g.k === MARQUE_AUTRES })) : [];
  return (
    <div className="n-aj-marques" data-aj-marques={M == null ? 'passu' : String(parts.length)} data-aj-marques-mesure={mesure} data-aj-marques-qui={qui}
      data-aj-marques-parts={M ? JSON.stringify(M.parts.map((g) => [g.k, g.v, g.pct])) : ''} data-aj-marques-sans-prix={M ? String(M.sansPrix) : ''}>
      <div className="n-aj-marques-tete">
        <span className="n-v4-ind-titre">{tr("aj.m.titre")}</span>
        <div className="n-aj-marques-choix">
          <Choix valeurs={[['achats', tr('aj.achats')], ['ventes', tr('aj.ventes')]]} valeur={qui} onChoix={choisirQui} libelle={tr('aj.m.titre')} attr="data-aj-qui"/>
          <Choix valeurs={[['n', tr('aj.m.nombre')], ['eur', tr('aj.m.montant')]]} valeur={mesure} onChoix={choisirMesure} libelle={tr('aj.m.titre')} attr="data-aj-mesure"/>
        </div>
      </div>
      <div className="n-aj-marques-vue" key={qui + mesure}>
        {M == null ? <p className="n-v4-ind-legende">—</p>
          : !M.total ? <p className="n-v4-ind-legende" data-aj-marques-vide="">{tr(M.sansPrix ? 'aj.m.queSansPrix' : qui === 'ventes' ? 'aj.m.videV' : 'aj.m.vide', { n: M.sansPrix })}</p>
          : <Donut parts={parts} libelle={tr('aj.m.titre') + ' · ' + tr(qui === 'ventes' ? 'aj.ventes' : 'aj.achats')} centre={mesure === 'eur' ? eur(M.total) : nombre(M.total)}
              sousCentre={mesure === 'eur' ? '' : tr(qui === 'ventes' ? 'aj.m.ventes' : 'aj.m.achats', { n: M.total })}
              valeurDe={(g) => (mesure === 'eur' ? eur(g.v) : nombre(g.v))}/>}
        {M && M.total && mesure === 'eur' && M.sansPrix ? <p className="n-v4-ind-legende" data-aj-marques-note="">{tr('aj.m.sansPrix', { n: M.sansPrix })}</p> : null}
      </div>
      <DetailMarques D={D}/>
    </div>
  );
}

function BlocAchats({ p, A, serieVentes, ouvrirDetail, ouvrirAchats, pub, lignesV }) {
  const D = A.depense, N = A.achats, P = A.panier, Pc = A.partCa, E = A.ecartPanier;
  const sp = D ? D.sansPrix : N ? N.sansPrix : 0;
  // Un prix manque : la case le NOMME (« 2 sans prix › ») et ouvre Achats, où il se complète ; sinon le détail.
  // (17 déc., finitions — « fais pas le inférieur ou égal ») La somme connue, et le manque NOMMÉ (« 2 sans prix › ») : plus « au moins ».
  // (21 déc.) Un coût connu par le prix de l'article SEUL (ni reçu ni saisie) : le chiffre est un minimum, la case le NOMME.
  const seul = D && D.articleSeul > 0 ? D.articleSeul : 0;
  const sousDep = sp > 0 ? tr('aj.sansPrix', { n: sp }) + ' ›' : seul > 0 ? tr('aj.articleSeul', { n: seul }) + ' ›' : '';
  const partielCourt = (x) => (x && (x.partiel || x.auMoins) ? tr('v4ns.partielCourt') : '');
  return (
    <section className="n-v4-ind-bloc" data-aj-periode={p} aria-label={tr('aj.titre') + ' · ' + tr(TITRE_IND[p])}>
      <div className="n-v4-ind">
        <Case cle="depense" x={D} grand valeur={D ? eur(D.valeur) : ''} sous={sousDep} onClick={sp > 0 || seul > 0 ? ouvrirAchats : ouvrirDetail}/>
        <Case cle="panier" x={P} valeur={P ? eur(P.valeur) : ''} sous={partielCourt(P)} onClick={ouvrirDetail}/>
        <Case cle="achats" x={N} valeur={N ? nombre(N.valeur) : ''} onClick={ouvrirDetail}/>
      </div>
      <div className="n-v4-ind n-v4-ind-deux n-aj-compare">
        <Case cle="partCa" x={Pc} valeur={Pc ? nombre(Pc.valeur) + ' %' : ''} sous={partielCourt(Pc) || tr('aj.s.partCa')} titre={tr('aj.t.partCa')}/>
        <Case cle="ecart" x={E} valeur={E ? signe(E.valeur) : ''} sous={partielCourt(E) || tr('aj.s.ecart')} titre={tr('aj.t.ecart')}/>
      </div>
      <BatonsAchats p={p} serie={A.serie} ventes={serieVentes}/>
      <MarquesAchats p={p} pub={pub} lignesV={lignesV}/>
    </section>
  );
}

// ind : les indicateurs des VENTES (`indicateursPeriodes`) ; series : leurs bâtons (`seriesBatons`) ; onNav : la navigation de l'app.
export default function AchatsJournee({ ind = null, series = null, cote = false, onNav = null }) {
  const owner = ownerAchats();
  const P = usePubStatsAchats(owner);
  const lignesV = useLignesVentes();
  const periode = usePeriodeJournee();
  // L'heure figée à la relecture de la publication (et une fois par minute au plus) : les fenêtres ne bougent pas à chaque rendu.
  const minute = Math.floor(Date.now() / 60000);
  const A = React.useMemo(() => indicateursAchats(P, { ind, maintenant: Date.now() }), [P, ind, minute]);
  const ouvrirDetail = () => { try { window.dispatchEvent(new CustomEvent(EVT_OUVRIR_STATS_ACHATS, { detail: { periode } })); } catch (_) { /* rien */ } };
  // (29 déc., coutures-aujourdhui) « 2 sans prix › » ouvre la LISTE d'Achats, où le prix se complète : `cat_achats` est un ancien chemin
  // vers Colis (src/colisPlace.js) qui ouvrait le panneau « À retirer » — rien à voir avec un prix manquant.
  const ouvrirAchats = onNav ? () => onNav('achats') : ouvrirDetail;
  const S = series || {};
  const valeurs = JSON.stringify(Object.fromEntries(PERIODES_JOURNEE.map((q) => [q, Object.fromEntries(['depense', 'achats', 'panier', 'partCa', 'ecartPanier'].map((k) => {
    const x = A[q][k]; return [k, { v: x && x.valeur != null ? String(x.valeur) : '', etat: etatDe(x), sansPrix: x && x.sansPrix != null ? x.sansPrix : '' }];
  }))])));
  const detail = <ListeChiffres attrs={{ 'data-aj-detail': '' }} lignes={[{ cle: 'detail', libelle: tr('aj.detail'), valeur: tr('sa.journee.voir'), onClick: ouvrirDetail, attrs: { 'data-sa-journee-ouvrir': 'detail' } }]}/>;
  if (cote) {
    return (
      <section className="n-sa-journee n-aj" data-sa-journee="indicateurs" data-aj="" data-aj-cote="" data-aj-valeurs={valeurs} data-aj-pub={P ? 'lue' : 'passu'}>
        <Lab>{tr('aj.titre')}</Lab>
        <div className="n-v4-ind-tout n-v4-ind-cote">
          {PERIODES_JOURNEE.map((q) => (
            <div key={q} className="n-v4-ind-col-periode">
              <Lab>{tr(TITRE_IND[q])}</Lab>
              <BlocAchats p={q} A={A[q]} serieVentes={S[q]} ouvrirDetail={ouvrirDetail} ouvrirAchats={ouvrirAchats} pub={P} lignesV={lignesV}/>
            </div>
          ))}
        </div>
        {detail}
      </section>
    );
  }
  return (
    <section className="n-sa-journee n-aj" data-sa-journee="indicateurs" data-aj="" data-aj-choix={periode} data-sa-journee-periode={periode} data-aj-valeurs={valeurs} data-aj-pub={P ? 'lue' : 'passu'}>
      <Lab>{tr('aj.titre')}</Lab>
      <div className="n-v4-ind-tout">
        <BlocAchats key={periode} p={periode} A={A[periode]} serieVentes={S[periode]} ouvrirDetail={ouvrirDetail} ouvrirAchats={ouvrirAchats} pub={P} lignesV={lignesV}/>
      </div>
      {detail}
    </section>
  );
}

export { PlaceAchats };
