// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES D'ACHATS (13 déc. 2026, lot stats-achats) — Achats → « ⋯ » et Argent → Statistiques.
//  Julien : « je veux bien voir combien est-ce que je dépense par jour […] faire des évolutions. Pareil, je dépense combien par
//  marque. […] Des statistiques sur mes achats. »
//  AUCUNE RÈGLE ICI : chaque chiffre vient de `statsAchats` (src/achats/statsAchats.js) sur LA publication `vrm_achats_stats`
//  (l'écran Achats, la règle de « Dépensé ») ; la marge par marque vient du relevé des ventes (`vrm_stats_ventes`, prix d'achat
//  relié par IDENTITÉ) et de la règle de Statistiques (`margesPar`, src/statsVentes.js) — la marque LUE de l'annonce vendue.
//  Trois états : publication pas lue ⇒ « Ouvre Achats » (jamais une page de zéros) ; « pas su » = « — » ; lu.
//  Chaque nombre porte `data-sa-*` (le banc lit les nombres, jamais un libellé).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, monnaie, date as dateLoc, localeCourante } from '../../i18n/index.js';
import { Segmente } from '../index.js';
import { GrandChiffre, DuoCases, Lab, BoutonBlanc, useToucheGraphe, EmplacementValeur, ListeChiffres } from '../v4.jsx';
import { ListeGroupee, LigneListe, BoutonTexteV3 } from '../v3.jsx';
import { Pourquoi } from '../Actions.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { cx } from '../outils.js';
import { nomPlateforme } from '../../plateformes.js';
import { statsAchats, lirePubStatsAchats, EVT_STATS_ACHATS, PERIODES_JOURNEE, bornesPeriode } from '../../achats/statsAchats.js';
import { coefficientAchats, venteCoef, debutReleve, delaiAchatVente, NIVEAUX_COEF, CLE_NIVEAU_COEF, MIN_COEF } from '../../achats/coefficientAchats.js';   // (15 déc.) le coefficient moyen
import { lireMeilleures, EVT_MEILLEURES } from '../../meilleuresSources.js';   // (15 déc.) le délai achat → vente (par identité)
import { margesPar } from '../../statsVentes.js';
import { lignesReleve } from '../../aujourdhui/lectures.js';
import { CLE_PARCOURS_COEF, lireReponse, repondre, comptesAchat, etapeParcours } from '../../achats/parcoursCoef.js';   // (15 déc.) le parcours avant le calcul
import CoefParcours, { RappelParcours } from './CoefParcours.jsx';
import '../v4-argent.css';

// (15 déc. soir, Julien : « mets les statistiques d'achat dans Ma journée […] pas du tout raccord avec le reste ») PLUS DE FEUILLE À
// PART : ni onglets Achats/Coefficient, ni pilules de période, ni entrée dans Achats, Argent ou Statistiques. La section « Achats »
// de Ma journée (src/natif/ecrans/AchatsJournee.jsx) montre les tuiles ; une tuile touchée ouvre CE détail, sur LA période de Ma
// journée (Jour · Semaine · Mois, `vrm_v4_ind_periode`).
const lireLocal = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const poserLocal = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* rien : la feuille marche sans */ } };
// Un montant rond s'écrit sans centimes (« 265 € ») ; sinon toujours deux (« 74,90 € », jamais « 74,9 € »).
const deci = (x) => (Number.isInteger(Math.round(Number(x) * 100) / 100) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = (x) => (x == null ? '—' : monnaie(Number(x), 'EUR', deci(x)));
// Le titre de la période, celui de Ma journée (« Aujourd'hui », « Cette semaine », « Ce mois »).
export const TITRE_PERIODE = Object.freeze({ jour: 'v4.ind.jour', semaine: 'v4.ind.semaine', mois: 'v4.aj.ceMois' });
const nomSite = (s) => (s === 'hors' ? tr('sa.hors') : nomPlateforme(s) || s);

// La publication, relue quand l'écran Achats la réécrit (signal, puis une fois l'écriture faite : `save` écrit après un délai).
export function usePubStatsAchats(owner) {
  const [P, setP] = React.useState(() => lirePubStatsAchats(owner));
  React.useEffect(() => {
    let minuteurs = [];
    const lire = () => setP(lirePubStatsAchats(owner));
    const relire = () => { lire(); minuteurs.forEach(clearTimeout); minuteurs = [400, 1500].map((ms) => setTimeout(lire, ms)); };
    relire(); window.addEventListener(EVT_STATS_ACHATS, relire); window.addEventListener('storage', relire);
    return () => { minuteurs.forEach(clearTimeout); window.removeEventListener(EVT_STATS_ACHATS, relire); window.removeEventListener('storage', relire); };
  }, [owner]);
  return P;
}

// LA COURBE (le dessin de `CourbeSept`, Ma journée) sur 7, 30 jours ou 12 mois : ligne d'encre 2 px, léger dégradé dessous ;
// une case pas sue (v null) coupe la ligne. Toucher ou glisser : la valeur et sa date au-dessus (`useToucheGraphe`).
function CourbeAchats({ serie = [], pas = 'jour', libelle = '' }) {
  const L = Array.isArray(serie) ? serie : [];
  const W = 346, H = 90, haut = 8, bas = 58;
  const vals = L.map((j) => (j && j.v != null && Number.isFinite(Number(j.v)) ? Number(j.v) : null));
  const max = Math.max(0, ...vals.filter((v) => v != null));
  const x = (i) => (L.length > 1 ? (i * W) / (L.length - 1) : 0);
  const y = (v) => (max > 0 ? bas - ((bas - haut) * v) / max : bas);
  const morceaux = []; let cour = [];
  vals.forEach((v, i) => { if (v == null) { if (cour.length) morceaux.push(cour); cour = []; } else cour.push([x(i), y(v)]); });
  if (cour.length) morceaux.push(cour);
  const chemin = (m) => m.map(([a, b], k) => (k ? 'L' : 'M') + a.toFixed(1) + ',' + b.toFixed(1)).join(' ');
  const ligne = morceaux.map(chemin).join(' ');
  const aire = morceaux.filter((m) => m.length > 1).map((m) => chemin(m) + ` L${m[m.length - 1][0].toFixed(1)},${H} L${m[0][0].toFixed(1)},${H} Z`).join(' ');
  const id = React.useId().replace(/:/g, '');
  const { i: ti, attrs: tAttrs } = useToucheGraphe(L.length);
  const tj = ti != null ? L[ti] : null;
  const tVal = tj ? eur(vals[ti]) : '';
  const tDate = tj ? dateLoc(tj.de, pas === 'mois' ? { month: 'long', year: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  // Les repères sous la courbe : chaque jour (7 j), chaque mois (12 mois, une lettre), quatre dates (30 j).
  const loc = localeCourante();
  const repere = (j, k) => {
    try {
      if (pas === 'mois') return new Date(j.de).toLocaleDateString(loc, { month: 'narrow' }).toLocaleUpperCase(loc);
      if (L.length <= 7) return new Date(j.de).toLocaleDateString(loc, { weekday: 'narrow' }).toLocaleUpperCase(loc);
      return [0, 10, 20, L.length - 1].includes(k) ? new Date(j.de).toLocaleDateString(loc, { day: 'numeric', month: 'short' }) : '';
    } catch (_) { return ''; }
  };
  const reperes = L.map((j, k) => ({ k, t: repere(j, k) })).filter((r) => pas === 'mois' || L.length <= 7 || r.t);
  return (
    <figure className={cx('n-v4-graphe', 'n-sa-courbe', tj && 'is-touche')} role="img" aria-label={tj ? libelle + ' · ' + tVal + ' · ' + tDate : libelle} {...tAttrs}
      data-sa-courbe={vals.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',')}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><linearGradient id={'g' + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".14"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
        {aire ? <path d={aire} fill={`url(#g${id})`}/> : null}
        {ligne ? <path d={ligne} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/> : null}
      </svg>
      <EmplacementValeur valeur={tVal} date={tDate}/>
      {tj ? <span className="n-v4-touche-trait" aria-hidden="true" style={{ left: (x(ti) / W) * 100 + '%' }}>{vals[ti] != null ? <i style={{ top: y(vals[ti]) + 'px' }}/> : null}</span> : null}
      <div className={cx('n-v4-jours', L.length > 12 && 'n-sa-jours-epars')} aria-hidden="true">
        {reperes.map((r) => <span key={r.k} className={r.k === L.length - 1 ? 'on' : undefined}>{r.t || ' '}</span>)}
      </div>
    </figure>
  );
}

// UNE LISTE DE GROUPES EN BARRES (marque, site, compte) : le montant à droite, le nombre dessous, une barre à l'échelle du plus
// gros groupe (une teinte, l'encre). `nom(g)` : le titre ; `icone(g)` : facultative. `max` : combien avant « Tout voir ».
function Barres({ groupes, nom, icone = null, max = 6, cle, attrs = null }) {
  const [tout, setTout] = React.useState(false);
  const G = Array.isArray(groupes) ? groupes : [];
  const haut = Math.max(0, ...G.map((g) => g.eur || 0));
  const vus = tout ? G : G.slice(0, max);
  return (
    <>
      <ListeGroupee plate className="n-v4a-liste n-sa-barres" attrs={{ 'data-sa-liste': cle, 'data-sa-n': String(G.length), ...(attrs || {}) }}>
        {vus.map((g) => (
          <LigneListe key={g.k || '_'} icone={icone ? icone(g) : null} titre={nom(g)}
            sous={<><span>{tr('sa.nAchats', { n: g.n })}{g.sansPrix ? ' · ' + tr('sa.sansPrixCourt', { n: g.sansPrix }) : ''}</span>
              <span className="n-sa-barre" aria-hidden="true"><i style={{ width: (haut > 0 ? Math.max(2, Math.round(((g.eur || 0) / haut) * 100)) : 0) + '%' }}/></span></>}
            valeur={g.sansPrix && !g.eur ? '—' : eur(g.eur)}
            attrs={{ 'data-sa-groupe': g.k, 'data-sa-eur': String(Math.round((g.eur || 0) * 100)), 'data-sa-groupe-n': String(g.n) }}/>
        ))}
      </ListeGroupee>
      {G.length > max ? <div className="n-sa-tout"><BoutonTexteV3 onClick={() => setTout((v) => !v)} presse={tout} attrs={{ 'data-sa-tout': cle }}>{tout ? tr('sa.moins') : tr('sa.toutVoir', { n: G.length })}</BoutonTexteV3></div> : null}
    </>
  );
}

// LA MARGE PAR MARQUE (bonus) : les ventes FINALISÉES de la période au prix d'achat relié par identité (le relevé), groupées
// par la marque LUE de l'annonce vendue. `outils` : { lireReleveVentes, lireExtrasRepartition, dateMiseEnLigneMs }.
function useMargesMarque(outils, de, a) {
  const [x, setX] = React.useState(undefined);
  React.useEffect(() => {
    if (!outils || typeof outils.lireExtrasRepartition !== 'function') { setX(null); return undefined; }
    let vivant = true;
    Promise.resolve(outils.lireExtrasRepartition()).then((v) => { if (vivant) setX(v || null); }, () => { if (vivant) setX(null); });
    return () => { vivant = false; };
  }, [outils]);
  return React.useMemo(() => {
    if (x === undefined) return undefined;
    const rel = outils && typeof outils.lireReleveVentes === 'function' ? outils.lireReleveVentes() : null;
    if (!rel || !Array.isArray(rel.l) || !x) return null;
    const L = (lignesReleve(rel.l, x, outils.dateMiseEnLigneMs) || []).filter((l) => l && l.ts >= de && l.ts < a);
    const M = margesPar(L, (l) => l.marqueLue || '');
    if (!M) return null;
    return M.groupes.filter((g) => g.nCout > 0 && g.marge != null).sort((p, q) => q.nCout - p.nCout || q.brut - p.brut).slice(0, 6);
  }, [x, outils, de, a]);
}

// (15 déc., lot stats-achats-2) QUAND IL ACHÈTE : des barres d'encre (une teinte, la plus haute pleine), le NOMBRE d'achats par jour de
// la semaine (7) ou par heure (24). Toucher une barre : le nombre et son jour (ou son heure) au-dessus, comme les autres graphiques.
function BarresQuand({ valeurs = [], libelles = [], nom = (k) => String(k), libelle = '', top = null, cle = '' }) {
  const max = Math.max(0, ...valeurs);
  const { i: ti, attrs: tAttrs } = useToucheGraphe(valeurs.length, true);
  const tVal = ti != null ? tr('sa.nAchats', { n: valeurs[ti] }) : '';
  const tNom = ti != null ? nom(ti) : '';
  return (
    <div className={cx('n-v4-barres', 'n-sa-quand', valeurs.length > 7 && 'n-sa-quand-24', ti != null && 'is-touche')} role="img"
      aria-label={ti != null ? libelle + ' · ' + tVal + ' · ' + tNom : libelle} {...tAttrs} data-sa-quand={cle} data-sa-quand-n={valeurs.join(',')} data-sa-quand-top={top == null ? '' : String(top)}>
      <EmplacementValeur valeur={tVal} date={tNom}/>
      {valeurs.map((v, k) => (
        <div key={nom(k)} className={cx(k === top && 'on', k === ti && 'touche')}>
          <i style={{ height: max > 0 && v > 0 ? Math.max(4, Math.round((v / max) * 100)) + '%' : '2px' }}/>
          <span>{libelles[k] || ' '}</span>
        </div>
      ))}
    </div>
  );
}
// Les noms des jours (lundi = 0) dans la langue de l'app : une lettre sous la barre, le nom entier au toucher.
const LUNDI = new Date(2026, 0, 5, 12);   // un lundi
const nomJour = (k, forme = 'long') => { try { const d = new Date(LUNDI); d.setDate(d.getDate() + k); return d.toLocaleDateString(localeCourante(), { weekday: forme }); } catch (_) { return String(k); } };
const nomHeure = (h) => tr('sa.heure', { h });

// (15 déc.) LES VENTES DU COEFFICIENT : le relevé de l'écran Ventes (`vrm_stats_ventes`, ventes finalisées, lots éclatés), la marque
// LUE de l'annonce vendue (index du dressing) sinon le nom de marque écrit dans SON titre (`extractBrand`, la règle du filtre
// « Marque ») — la même règle que la marque d'un achat. undefined = en lecture ; null = relevé pas publié sur cet appareil.
export function useVentesCoef(outils) {
  const [x, setX] = React.useState(undefined);
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => {
    if (!outils || typeof outils.lireExtrasRepartition !== 'function') { setX(null); return undefined; }
    let vivant = true;
    Promise.resolve(outils.lireExtrasRepartition()).then((v) => { if (vivant) setX(v || null); }, () => { if (vivant) setX(null); });
    return () => { vivant = false; };
  }, [outils]);
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.k === 'vrm_stats_ventes') setTic((t) => t + 1); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  return React.useMemo(() => {
    if (x === undefined) return undefined;
    const rel = outils && typeof outils.lireReleveVentes === 'function' ? outils.lireReleveVentes() : null;
    if (!rel || !Array.isArray(rel.l)) return null;
    const L = (lignesReleve(rel.l, x, outils.dateMiseEnLigneMs) || []).map((l) => venteCoef(l)).filter(Boolean);
    return { L, debut: debutReleve(rel) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, outils, tic]);
}
// (15 déc., parcours) SA réponse (synchronisée, `vrm_coef_parcours`) et SES comptes d'achat connus. La réponse se relit à chaque
// `vrm:save` de sa clé (un autre appareil, le nuage relu) ; elle ne s'écrit que par `repondreGeste` (SES touchers).
export function useParcours(outils, P) {
  const peutLire = !!(outils && typeof outils.load === 'function');
  const lire = React.useCallback(() => lireReponse(peutLire ? outils.load(CLE_PARCOURS_COEF, null) : null), [outils, peutLire]);
  const [rep, setRep] = React.useState(lire);
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.k === CLE_PARCOURS_COEF) setRep(lire()); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, [lire]);
  const [src, setSrc] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    const v = outils && typeof outils.fetchVintedAccounts === 'function' ? Promise.resolve(outils.fetchVintedAccounts()).catch(() => null) : Promise.resolve(null);
    const t = outils && typeof outils.lireComptesTiers === 'function' ? Promise.resolve(outils.lireComptesTiers()).catch(() => null) : Promise.resolve(null);
    Promise.all([v, t]).then(([vinted, tiers]) => { if (vivant) setSrc({ vinted, tiers }); });
    return () => { vivant = false; };
  }, [outils]);
  const comptes = React.useMemo(() => (src === undefined ? undefined : comptesAchat({ pub: P, vinted: src.vinted, tiers: src.tiers })), [src, P]);
  const pret = !!(outils && typeof outils.save === 'function');
  const touche = React.useRef(false);   // l'étape a avancé par SON toucher (jamais par les données qui arrivent)
  const repondreGeste = (g) => { touche.current = true; const r = repondre(rep, g); setRep(r); if (pret) { try { outils.save(CLE_PARCOURS_COEF, r); } catch (_) { /* l'écran garde le choix ; la synchro le reprend */ } } };
  return { rep, comptes, pret, repondreGeste, touche };
}
function useDelai(owner) {
  const [d, setD] = React.useState(() => delaiAchatVente(lireMeilleures(owner)));
  React.useEffect(() => { const f = () => setD(delaiAchatVente(lireMeilleures(owner))); f(); window.addEventListener(EVT_MEILLEURES, f); return () => window.removeEventListener(EVT_MEILLEURES, f); }, [owner]);
  return d;
}

// L'ACCOMPAGNEMENT (Julien : « il faut que ça soit vraiment bien accompagné ») : c'est LE PARCOURS (src/natif/ecrans/CoefParcours.jsx)
// qui explique, avant tout chiffre ; plus de carte d'étapes au-dessus du calcul (elle doublait le parcours).
const fois = (c) => (c == null ? null : '×' + nombre(c, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const RAISON_COEF = { achatsSansPrix: 'sa.coef.r.achatsSansPrix', ventesSansPrix: 'sa.coef.r.ventesSansPrix', aucuneVente: 'sa.coef.r.aucuneVente', pasAssez: 'sa.coef.r.pasAssez' };

// LE COEFFICIENT d'une période (un seul calcul, partagé par la section de Ma journée et par le détail) : la publication des achats,
// le relevé des ventes, SA réponse au parcours, le niveau. (15 déc. soir, décision de Julien) PAR MARQUE par défaut : le coût moyen
// des achats d'une marque LUE s'applique aux ventes de la même marque ; une marque sous le seuil, ou vendue sans achat de sa marque,
// se replie sur le coût de tous ses achats (compté, dit) ; « Tous mes achats » reste au choix pour comparer.
export function useCoef({ owner = '', outils = null, periode = 'mois' } = {}) {
  const P = usePubStatsAchats(owner);
  const ventes = useVentesCoef(outils);
  const parcours = useParcours(outils, P);
  const [niveau, setNiveau] = React.useState(() => { const v = lireLocal(CLE_NIVEAU_COEF); return NIVEAUX_COEF.includes(v) ? v : 'marque'; });
  const choisirNiveau = (k) => { setNiveau(k); poserLocal(CLE_NIVEAU_COEF, k); };
  const maintenant = React.useMemo(() => Date.now(), [P, periode]);
  const K = React.useMemo(() => {
    if (!P || ventes === undefined) return undefined;
    const B = bornesPeriode(periode, maintenant, P.depuis);
    // « Tout » : la fenêtre que les DEUX sources couvrent (achats depuis `depuis`, ventes depuis le début du relevé).
    const de = periode === 'tout' && ventes ? Math.max(B.de, ventes.debut) : B.de;
    return coefficientAchats({ pub: P, ventes: ventes ? ventes.L : null, de, a: B.a, niveau });
  }, [P, ventes, periode, niveau, maintenant]);
  // (15 déc., parcours) AVANT le calcul : la lecture complète, « relier toi-même ? », « tous tes comptes d'achat ? ». Aucun
  // chiffre estimé n'est montré tant que l'étape n'est pas 'calcul' (src/achats/parcoursCoef.js `etapeParcours`).
  const etat = etapeParcours({ pub: P, ventes: ventes === undefined ? undefined : ventes ? ventes.L : null, reponse: parcours.rep, comptes: parcours.comptes });
  return { P, ventes, parcours, etat, K, niveau, choisirNiveau, periode };
}

// LE DÉTAIL DU COEFFICIENT : ses deux niveaux (par marque · tous les achats), les marques achetées et vendues côte à côte, le
// coefficient par site de vente, le délai achat → vente. AUCUN calcul ici (src/achats/coefficientAchats.js).
function VueCoefficient({ C, libPer, owner, outils, onOuvrirAchats, onFermer }) {
  const { ventes, parcours, etat, K, niveau, choisirNiveau } = C;
  const delai = useDelai(owner);
  const [tout, setTout] = React.useState(false);
  const niveaux = (
    <div className="n-v3-pilules n-sa-niveaux" data-sa-niveaux="">
      <Segmente forme="pilules" libelle={tr('sa.coef.niveau')} valeur={niveau} onChange={choisirNiveau}
        options={['marque', 'tout'].map((k) => ({ cle: k, libelle: tr('sa.coef.niv.' + k), attrs: { 'data-sa-niveau': k } }))}/>
    </div>
  );
  const nVentes = ventes && Array.isArray(ventes.L) ? ventes.L.length : null;
  const nRelies = ventes && Array.isArray(ventes.L) ? ventes.L.filter((l) => l.relie).length : null;
  // Une étape NEUVE (un toucher l'a fait avancer) commence en haut de la feuille : jamais la question suivante, ni le chiffre, à
  // moitié hors de vue sous la position du toucher d'avant. La première ouverture ne bouge rien.
  const haut = React.useRef(null), etapeAvant = React.useRef(etat.etape);
  React.useEffect(() => {
    if (etapeAvant.current === etat.etape) return;
    etapeAvant.current = etat.etape;
    // (27 déc.) Les données lues changent aussi l'étape : Statistiques s'ouvrait alors 5 000 px plus bas, sur le parcours.
    if (!parcours.touche.current) return;
    parcours.touche.current = false;
    const e = haut.current; if (!e || typeof e.scrollIntoView !== 'function') return;
    let doux = true; try { doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { /* rien */ }
    try { e.scrollIntoView({ block: 'start', behavior: doux ? 'smooth' : 'auto' }); } catch (_) { /* rien */ }
  }, [etat.etape]);
  if (etat.etape !== 'calcul') {
    // (une étape neuve commence en haut : jamais la nouvelle question à moitié hors de la feuille)
    const fermer = () => { if (typeof onFermer === 'function') onFermer(); };   // la feuille se ferme : l'écran visé n'est pas caché dessous
    const ouvrirVentes = () => { fermer(); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=ventes' })); } catch (_) { /* rien */ } };
    const relier = () => { if (outils && typeof outils.relier === 'function') { fermer(); outils.relier(); } };
    return (
      <div className="n-sa-coef" data-sa-coef="parcours" data-sa-etape={etat.etape} ref={haut}>
        <CoefParcours etat={etat} comptes={parcours.comptes} relies={nRelies} total={nVentes} pret={parcours.pret}
          onRepondre={parcours.repondreGeste} onRelier={relier} onOuvrirAchats={onOuvrirAchats} onOuvrirVentes={ouvrirVentes}/>
      </div>
    );
  }
  const rappel = <RappelParcours n={(parcours.comptes || []).length} onRevoir={() => parcours.repondreGeste({ type: 'revoir' })}/>;
  if (K === undefined) {
    return <div className="n-sa-coef" data-sa-coef="lecture">{niveaux}<GrandChiffre libelle={tr('sa.coef.titre', { p: libPer })} valeur={undefined}/></div>;
  }
  if (!K) return null;
  if (K.ventes == null) {
    const ouvrirVentes = () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=ventes' })); } catch (_) { /* rien */ } };
    return (
      <div className="n-sa-coef" data-sa-coef="ventes-pas-lues">
        <div className="n-v4-vide">
          <div className="n-v4-vide-titre">{tr('sa.coef.ventesPasLues')}</div>
          <p className="n-v4-vide-ligne">{tr('sa.coef.ventesPasLuesLigne')}</p>
          <BoutonBlanc onClick={ouvrirVentes} attrs={{ 'data-sa-ouvrir-ventes': '' }}>{tr('sa.coef.ouvrirVentes')}</BoutonBlanc>
        </div>
      </div>
    );
  }
  const eurSigne = (x) => (x == null ? null : (x < 0 ? '−' : '') + eur(Math.abs(x)));
  const sous = tr('sa.nAchats', { n: K.achats.n }) + ' · ' + tr('sa.coef.nVentes', { n: K.ventes.n });
  const notes = [
    K.achats.sansPrix ? { k: 'achats-sans-prix', t: tr('sa.coef.n.achatsSansPrix', { n: K.achats.sansPrix }) } : null,
    K.ventes.sansPrix ? { k: 'ventes-sans-prix', t: tr('sa.coef.n.ventesSansPrix', { n: K.ventes.sansPrix }) } : null,
    K.ecartStock > 0 ? { k: 'stock', t: tr('sa.coef.n.stock', { n: K.ecartStock }) } : K.ecartStock < 0 ? { k: 'stock', t: tr('sa.coef.n.stockAvant', { n: -K.ecartStock }) } : null,
    // (15 déc. soir) Par marque : les marques repliées sur le coût de tous ses achats, en UNE ligne ; les ventes sans marque lue à part.
    K.niveau === 'marque' && K.marquesRepli ? { k: 'repli', t: tr('sa.coef.n.marquesRepli', { n: K.marquesRepli }) } : null,
    K.niveau === 'marque' && K.sansMarque ? { k: 'sans-marque', t: tr('sa.coef.n.sansMarque', { n: K.sansMarque }) } : null,
    K.fraisInconnus ? { k: 'frais', t: tr('sa.coef.n.frais', { n: K.fraisInconnus }) } : null,
    K.coef == null && K.raison ? { k: 'raison', t: tr(RAISON_COEF[K.raison] || 'sa.coef.r.pasAssez', { n: MIN_COEF }) } : null,
  ].filter(Boolean);
  const benef = K.beneficeEstime == null ? null : K.auPlus ? <><span aria-hidden="true">{'≤ '}</span><span className="n-lu-seul">{tr('sa.coef.auPlus') + ' '}</span>{eurSigne(K.beneficeEstime)}</> : eurSigne(K.beneficeEstime);
  const M = K.marques.filter((m) => m.achats.n || m.ventes.n);
  const vusM = tout ? M : M.slice(0, 6);
  return (
    <div className="n-sa-coef" ref={haut} data-sa-coef="lu" data-sa-coef-niveau={K.niveau} data-sa-coef-valeur={K.coef == null ? '' : String(Math.round(K.coef * 10))}
      data-sa-coef-tout={K.coefTout == null ? '' : String(Math.round(K.coefTout * 10))} data-sa-coef-cout={K.coutMoyen == null ? '' : String(Math.round(K.coutMoyen * 100))}
      data-sa-coef-vente={K.venteMoyenne == null ? '' : String(Math.round(K.venteMoyenne * 100))} data-sa-coef-benef={K.beneficeEstime == null ? '' : String(Math.round(K.beneficeEstime * 100))}
      data-sa-coef-au-plus={K.auPlus ? '1' : ''} data-sa-coef-achats={String(K.achats.n)} data-sa-coef-ventes={String(K.ventes.n)} data-sa-coef-repli={String(K.repli)} data-sa-coef-marques-repli={String(K.marquesRepli || 0)}
      data-sa-coef-stock={String(K.ecartStock)} data-sa-coef-raison={K.raison}>
      {rappel}
      {niveaux}
      <GrandChiffre libelle={tr('sa.coef.titre', { p: libPer })} valeur={K.coef == null ? null : <><span className="n-lu-seul">{tr('sa.coef.environ') + ' '}</span><span aria-hidden="true">{'≈ '}</span>{fois(K.coef)}</>} sous={sous} attrs={{ 'data-sa-coef-heros': '' }}/>
      <DuoCases attrs={{ 'data-sa-coef-duo': 'moyennes' }} cases={[
        { cle: 'cout', valeur: K.coutMoyen == null ? null : '≈ ' + eur(K.coutMoyen), libelle: tr('sa.coef.coutMoyen'), attrs: { 'data-sa-coef-case': 'cout' } },
        { cle: 'vente', valeur: K.venteMoyenne == null ? null : eur(K.venteMoyenne), libelle: tr('sa.coef.venteMoyenne'), attrs: { 'data-sa-coef-case': 'vente' } },
      ]}/>
      <DuoCases attrs={{ 'data-sa-coef-duo': 'benefice' }} cases={[
        { cle: 'benef', valeur: benef, libelle: tr('sa.coef.beneficeEstime'), attrs: { 'data-sa-coef-case': 'benef' } },
        { cle: 'ecart', valeur: K.ecartArticle == null ? null : (K.ecartArticle > 0 ? '+' : '') + eurSigne(K.ecartArticle), libelle: tr('sa.coef.parArticle'), attrs: { 'data-sa-coef-case': 'ecart' } },
      ]}/>
      {notes.length ? <ul className="n-sa-notes" data-sa-coef-notes="">{notes.map((n) => <li key={n.k} data-sa-coef-note={n.k}>{n.t}</li>)}</ul> : null}
      <div className="n-sa-pourquoi"><Pourquoi attrs={{ 'data-sa-coef-pourquoi': '' }}>{tr('sa.coef.pourquoi', { n: MIN_COEF }) + ' ' + tr('sa.coef.pourquoiLien')}</Pourquoi></div>
      <Lab>{tr('sa.coef.marques')}</Lab>
      <DuoCases attrs={{ 'data-sa-coef-duo': 'tetes' }} cases={[
        { cle: 'achetee', valeur: K.topAchetee ? <span translate="no">{K.topAchetee.nom}</span> : null, libelle: tr('sa.coef.plusAchetee'), attrs: { 'data-sa-top-achetee': K.topAchetee ? K.topAchetee.k : '' } },
        { cle: 'vendue', valeur: K.topVendue ? <span translate="no">{K.topVendue.nom}</span> : null, libelle: tr('sa.coef.plusVendue'), attrs: { 'data-sa-top-vendue': K.topVendue ? K.topVendue.k : '' } },
      ]}/>
      {M.length ? <>
        <ListeGroupee plate className="n-v4a-liste n-sa-marques" attrs={{ 'data-sa-coef-marques': String(M.length) }}>
          {vusM.map((m) => (
            <LigneListe key={m.k} titre={<span translate="no">{m.nom}</span>}
              sous={<>
                <span>{tr('sa.coef.achetees', { n: m.achats.n })}{m.achats.moyen != null ? ' · ' + tr('sa.coef.moy', { m: eur(m.achats.moyen) }) : ''}</span>
                <span>{tr('sa.coef.vendues', { n: m.ventes.n })}{m.ventes.moyen != null ? ' · ' + tr('sa.coef.moy', { m: eur(m.ventes.moyen) }) : ''}</span>
              </>}
              valeur={m.coef == null ? '—' : fois(m.coef)}
              attrs={{ 'data-sa-marque-coef': m.k, 'data-sa-mc-a': String(m.achats.n), 'data-sa-mc-v': String(m.ventes.n), 'data-sa-mc-coef': m.coef == null ? '' : String(Math.round(m.coef * 10)) }}/>
          ))}
        </ListeGroupee>
        {M.length > 6 ? <div className="n-sa-tout"><BoutonTexteV3 onClick={() => setTout((v) => !v)} presse={tout} attrs={{ 'data-sa-tout': 'marques-coef' }}>{tout ? tr('sa.moins') : tr('sa.toutVoir', { n: M.length })}</BoutonTexteV3></div> : null}
      </> : <p className="n-sa-vide" data-sa-coef-marques="0">{tr('sa.coef.aucuneMarque')}</p>}
      {K.parSite.length ? <>
        <Lab>{tr('sa.coef.parSite')}</Lab>
        <ListeGroupee plate className="n-v4a-liste" attrs={{ 'data-sa-coef-sites': String(K.parSite.length) }}>
          {K.parSite.map((g) => {
            const site = String(g.k).toLowerCase();
            return <LigneListe key={g.k} icone={<LogoSite site={site} taille={16}/>} titre={nomPlateforme(site) || g.k}
              sous={tr('sa.coef.vendues', { n: g.n }) + (g.moyen != null ? ' · ' + tr('sa.coef.moy', { m: eur(g.moyen) }) : '')}
              valeur={g.coef == null ? '—' : fois(g.coef)} attrs={{ 'data-sa-site-coef': site, 'data-sa-sc-coef': g.coef == null ? '' : String(Math.round(g.coef * 10)) }}/>;
          })}
        </ListeGroupee>
      </> : null}
      <Lab>{tr('sa.coef.delaiTitre')}</Lab>
      <ListeGroupee plate className="n-v4a-liste" attrs={{ 'data-sa-delai': delai == null ? 'pas-lu' : delai.jours == null ? 'aucun' : String(delai.jours), 'data-sa-delai-n': delai ? String(delai.n) : '' }}>
        <LigneListe titre={tr('sa.coef.delai')} sous={delai == null ? tr('sa.coef.delaiPasLu') : delai.n ? tr('sa.coef.delaiSur', { n: delai.n }) : tr('sa.coef.delaiAucun')}
          valeur={delai && delai.jours != null ? tr('sa.coef.jours', { n: delai.jours }) : '—'}/>
      </ListeGroupee>
    </div>
  );
}

const ECART_RAISON = { prixManquants: 'sa.evol.prixManquants', rienAvant: 'sa.evol.rienAvant', avantPasLu: 'sa.evol.avantPasLu' };

// LE DÉTAIL (la feuille ouverte par une tuile de Ma journée) : le coefficient (ou SON parcours tant qu'il n'est pas calculable),
// puis les achats de la période — le rythme, quand il achète, par marque, par site, par compte. UNE page qui défile : ni onglets, ni
// pilules de période (la période est celle de Ma journée, `periode`).
export default function StatsAchats({ owner = '', outils = null, onOuvrirAchats = null, periode: periodeDemandee = 'mois', onFermer = null }) {
  const periode = PERIODES_JOURNEE.includes(periodeDemandee) ? periodeDemandee : 'mois';
  const C = useCoef({ owner, outils, periode });
  const P = C.P;
  const S = React.useMemo(() => statsAchats(P, { periode, maintenant: Date.now() }), [P, periode]);
  const marges = useMargesMarque(outils, S ? S.de : 0, S ? S.a : 0);
  const libPer = tr(TITRE_PERIODE[periode]);
  const coef = <VueCoefficient C={C} libPer={libPer} owner={owner} outils={outils} onOuvrirAchats={onOuvrirAchats} onFermer={onFermer}/>;
  if (!S) {
    return (
      <div className="n-v4-col n-sa" data-sa="pas-lu" data-sa-periode-choisie={periode}>
        {/* (15 déc., parcours) Le coefficient pas encore calculable : SON étape « lecture en cours », avec l'avancement des deux sources. */}
        {coef}
      </div>
    );
  }
  const ev = S.evolution;
  const ecart = ev != null ? { texte: (ev > 0 ? '+' : ev < 0 ? '−' : '') + nombre(Math.abs(ev)) + ' %', suite: tr('sa.vsAvant'), bon: ev < 0 } : null;
  // La marque où il dépense le plus : dite par son NOM sous le chiffre (son montant n'est écrit qu'une fois, dans « Par marque »).
  const sous = [tr('sa.nAchats', { n: S.n }), S.topMarque ? tr('sa.surtout', { m: S.topMarque.nom }) : ''].filter(Boolean).join(' · ');
  // Un prix manque : « ≥ 430 € » (lu « au moins 430 € »), le manque nommé dans les notes — jamais un total qui se dit complet.
  const totalNombre = S.total == null ? null : nombre(S.total, deci(S.total));
  const totalTexte = totalNombre == null ? null : S.auMoins ? <><span aria-hidden="true">{'≥\u00a0'}</span><span className="n-lu-seul">{tr('sa.auMoins') + ' '}</span>{totalNombre}</> : totalNombre;
  const notes = [
    S.sansPrix ? { k: 'sans-prix', t: tr('sa.sansPrix', { n: S.sansPrix }) } : null,
    S.autreDevise ? { k: 'devise', t: tr('sa.autreDevise', { n: S.autreDevise }) } : null,
    S.annules ? { k: 'annules', t: tr('sa.annules', { n: S.annules }) } : null,
    ev == null && ECART_RAISON[S.raisonEvolution] && S.n ? { k: 'evol', t: tr(ECART_RAISON[S.raisonEvolution]) } : null,
  ].filter(Boolean);
  const sites = S.parSite.filter((g) => g.n > 0);
  return (
    <div className="n-v4-col n-sa" data-sa="lu" data-sa-periode-choisie={periode} data-sa-total={S.total == null ? '' : String(Math.round(S.total * 100))}
      data-sa-n={String(S.n)} data-sa-sans-prix={String(S.sansPrix)} data-sa-autre-devise={String(S.autreDevise)} data-sa-annules={String(S.annules)}
      data-sa-evol={ev == null ? '' : String(ev)} data-sa-par-jour={S.parJour == null ? '' : String(Math.round(S.parJour * 100))}
      data-sa-moyen={S.moyenAchat == null ? '' : String(Math.round(S.moyenAchat * 100))} data-sa-top={S.topMarque ? S.topMarque.k : ''}
      data-sa-rythme={['jour', 'semaine', 'mois'].map((u) => (S.rythme[u].n == null ? '' : String(Math.round(S.rythme[u].n * 10)))).join(',')}
      data-sa-rythme-eur={['jour', 'semaine', 'mois'].map((u) => (S.rythme[u].eur == null ? '' : String(Math.round(S.rythme[u].eur * 100)))).join(',')}>
      {coef}
      <Lab attrs={{ 'data-sa-achats-titre': '' }}>{tr('sa.journee.titre')}</Lab>
      <GrandChiffre libelle={tr('sa.depense', { p: libPer })} valeur={totalTexte} unite="€" sous={sous} ecart={ecart} attrs={{ 'data-sa-heros': '' }}/>
      {/* Une courbe d'UN point ne dit rien : elle n'est dessinée qu'à partir de deux jours (Semaine, Mois). Le coût moyen est déjà
          écrit au-dessus (le même nombre jamais deux fois). */}
      {Array.isArray(S.serie) && S.serie.length > 1 ? <CourbeAchats serie={S.serie} pas={S.pas} libelle={tr(S.pas === 'mois' ? 'sa.courbeMois' : 'sa.courbeJour')}/> : null}
      {notes.length ? <ul className="n-sa-notes" data-sa-notes="">{notes.map((n) => <li key={n.k} data-sa-note={n.k}>{n.t}</li>)}</ul> : null}
      {S.n === 0 ? <p className="n-sa-vide" data-sa-vide="">{tr('sa.aucun')}</p> : null}
      {S.n > 0 ? <>
        {/* (15 déc.) LE RYTHME : combien d'achats par jour, par semaine, par mois (la dépense par jour est déjà dans la case du dessus). */}
        <Lab>{tr('sa.rythme')}</Lab>
        <ListeChiffres attrs={{ 'data-sa-rythme-liste': '' }} lignes={['jour', 'semaine', 'mois'].map((u) => {
          const r = S.rythme[u];
          const n = r.n == null ? null : tr('sa.nAchatsDec', { n: r.n, x: nombre(r.n, { maximumFractionDigits: 1 }) });
          const e = r.eur != null ? (S.auMoins ? '≥ ' : '') + eur(r.eur) : '';
          return { cle: u, libelle: tr('sa.par.' + u), valeur: n == null ? null : e ? n + ' · ' + e : n, attrs: { 'data-sa-rythme-u': u } };
        })}/>
        {/* QUAND IL ACHÈTE : le jour de la semaine, puis l'heure (seulement les heures LUES). */}
        <Lab>{tr('sa.quand')}</Lab>
        <BarresQuand cle="jour" valeurs={S.quand.jours} libelles={S.quand.jours.map((_, k) => nomJour(k, 'narrow').toLocaleUpperCase(localeCourante()))} nom={(k) => nomJour(k)} libelle={tr('sa.quandJour')} top={S.quand.topJour}/>
        <p className="n-sa-quand-phrase" data-sa-quand-phrase="jour">{S.quand.topJour == null ? tr('sa.quandPasAssez', { n: 5 }) : tr('sa.surtoutJour', { j: nomJour(S.quand.topJour) })}</p>
        {S.quand.avecHeure ? <>
          <BarresQuand cle="heure" valeurs={S.quand.heures} libelles={S.quand.heures.map((_, h) => (h % 6 === 0 ? String(h) : ''))} nom={nomHeure} libelle={tr('sa.quandHeure')} top={S.quand.topHeure}/>
          <p className="n-sa-quand-phrase" data-sa-quand-phrase="heure">{S.quand.topHeure == null ? tr('sa.quandPasAssez', { n: 5 }) : tr('sa.surtoutHeure', { h: S.quand.topHeure })}</p>
        </> : null}
        {S.quand.sansHeure ? <ul className="n-sa-notes"><li data-sa-note="sans-heure" data-sa-sans-heure={String(S.quand.sansHeure)}>{tr('sa.sansHeure', { n: S.quand.sansHeure })}</li></ul> : null}
      </> : null}
      {S.parMarque.length || S.sansMarque ? <>
        <Lab>{tr('sa.parMarque')}</Lab>
        <Barres cle="marque" groupes={[...S.parMarque, ...(S.sansMarque ? [{ ...S.sansMarque, k: '' }] : [])]} nom={(g) => (g.k ? g.nom : tr('sa.sansMarque'))}/>
      </> : null}
      {sites.length ? <>
        <Lab>{tr('sa.parSite')}</Lab>
        <Barres cle="site" groupes={sites} nom={(g) => nomSite(g.k)} icone={(g) => (g.k === 'hors' ? null : <LogoSite site={g.k} taille={16}/>)}/>
      </> : null}
      {S.parCompte ? <>
        <Lab>{tr('sa.parCompte')}</Lab>
        <Barres cle="compte" groupes={S.parCompte} nom={(g) => <span translate="no">{g.compte || tr('sa.sansCompte')}</span>} icone={(g) => (g.site && g.site !== 'hors' ? <LogoSite site={g.site} taille={16}/> : null)}/>
      </> : null}
      <Lab>{tr('sa.marge')}</Lab>
      <ListeGroupee plate className="n-v4a-liste" attrs={{ 'data-sa-marges': marges === undefined ? 'lecture' : marges === null ? 'pas-lu' : String(marges.length) }}>
        {marges === undefined ? <LigneListe titre={<span className="n-v4-os n-v4a-os-titre" aria-hidden="true"/>}/>
          : marges === null || !marges.length ? <LigneListe titre={tr(marges === null ? 'sa.margePasLue' : 'sa.margeAucune')} valeur="—"/>
            : marges.map((g) => <LigneListe key={g.k} titre={g.k} sous={tr('sa.margeSur', { n: g.nCout })} valeur={nombre(g.marge) + ' %'} attrs={{ 'data-sa-marge': g.k, 'data-sa-marge-pct': String(g.marge) }}/>)}
      </ListeGroupee>
      <div className="n-sa-pourquoi"><Pourquoi>{tr('sa.pourquoi')}</Pourquoi></div>
    </div>
  );
}

// LA FEUILLE (une tuile de la section « Achats » de Ma journée) : montée par l'app (src/App.jsx), `Feuille` = SheetShell.
export function StatsAchatsFeuille({ Feuille, onClose, owner, outils, periode = 'mois' }) {
  const ouvrirAchats = () => { onClose(); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })); } catch (_) { /* rien */ } };
  return (
    <Feuille titre={tr('sa.journee.titre')} onClose={onClose} maxWidth={620} data-sa-feuille="">
      <StatsAchats owner={owner} outils={outils} onOuvrirAchats={ouvrirAchats} periode={periode} onFermer={onClose}/>
    </Feuille>
  );
}
