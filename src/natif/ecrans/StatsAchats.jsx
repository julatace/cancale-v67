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
import { GrandChiffre, DuoCases, Lab, BoutonBlanc, useToucheGraphe, EmplacementValeur } from '../v4.jsx';
import { ListeGroupee, LigneListe, BoutonTexteV3 } from '../v3.jsx';
import { Pourquoi } from '../Actions.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { cx } from '../outils.js';
import { nomPlateforme } from '../../plateformes.js';
import { statsAchats, lirePubStatsAchats, EVT_STATS_ACHATS, PERIODES_ACHATS } from '../../achats/statsAchats.js';
import { margesPar } from '../../statsVentes.js';
import { lignesReleve } from '../../aujourdhui/lectures.js';
import '../v4-argent.css';

const CLE_PERIODE = 'vrm_sa_periode';
// Un montant rond s'écrit sans centimes (« 265 € ») ; sinon toujours deux (« 74,90 € », jamais « 74,9 € »).
const deci = (x) => (Number.isInteger(Math.round(Number(x) * 100) / 100) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = (x) => (x == null ? '—' : monnaie(Number(x), 'EUR', deci(x)));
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

const ECART_RAISON = { prixManquants: 'sa.evol.prixManquants', rienAvant: 'sa.evol.rienAvant', avantPasLu: 'sa.evol.avantPasLu' };

export default function StatsAchats({ owner = '', outils = null, onOuvrirAchats = null }) {
  const P = usePubStatsAchats(owner);
  const [periode, setPeriode] = React.useState(() => { try { const v = localStorage.getItem(CLE_PERIODE); return PERIODES_ACHATS.includes(v) ? v : 'j30'; } catch (_) { return 'j30'; } });
  const choisir = (k) => { setPeriode(k); try { localStorage.setItem(CLE_PERIODE, k); } catch (_) { /* rien */ } };
  const S = React.useMemo(() => statsAchats(P, { periode, maintenant: Date.now() }), [P, periode]);
  const marges = useMargesMarque(outils, S ? S.de : 0, S ? S.a : 0);
  const libPer = tr('sa.' + periode);
  const pilules = (
    <div className="n-v3-pilules n-sa-pilules" data-sa-pilules="">
      <Segmente forme="pilules" libelle={tr('sa.periode')} valeur={periode} onChange={choisir}
        options={PERIODES_ACHATS.map((k) => ({ cle: k, libelle: tr('sa.' + k), attrs: { 'data-sa-periode': k } }))}/>
    </div>
  );
  if (!S) {
    return (
      <div className="n-v4-col n-sa" data-sa="pas-lu">
        <div className="n-v4-vide">
          <p className="n-v4-vide-titre">{tr('sa.pasLu')}</p>
          <p className="n-v4-vide-ligne">{tr('sa.pasLuLigne')}</p>
          {onOuvrirAchats ? <BoutonBlanc onClick={onOuvrirAchats} attrs={{ 'data-sa-ouvrir-achats': '' }}>{tr('sa.ouvrirAchats')}</BoutonBlanc> : null}
        </div>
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
    ev == null && S.raisonEvolution && S.n ? { k: 'evol', t: tr(ECART_RAISON[S.raisonEvolution]) } : null,
  ].filter(Boolean);
  const sites = S.parSite.filter((g) => g.n > 0);
  return (
    <div className="n-v4-col n-sa" data-sa="lu" data-sa-periode-choisie={periode} data-sa-total={S.total == null ? '' : String(Math.round(S.total * 100))}
      data-sa-n={String(S.n)} data-sa-sans-prix={String(S.sansPrix)} data-sa-autre-devise={String(S.autreDevise)} data-sa-annules={String(S.annules)}
      data-sa-evol={ev == null ? '' : String(ev)} data-sa-par-jour={S.parJour == null ? '' : String(Math.round(S.parJour * 100))}
      data-sa-moyen={S.moyenAchat == null ? '' : String(Math.round(S.moyenAchat * 100))} data-sa-top={S.topMarque ? S.topMarque.k : ''}>
      {pilules}
      <GrandChiffre libelle={tr('sa.depense', { p: libPer })} valeur={totalTexte} unite="€" sous={sous} ecart={ecart} attrs={{ 'data-sa-heros': '' }}/>
      <CourbeAchats serie={S.serie} pas={S.pas} libelle={tr(S.pas === 'mois' ? 'sa.courbeMois' : 'sa.courbeJour')}/>
      <DuoCases attrs={{ 'data-sa-duo': '' }} cases={[
        { cle: 'jour', valeur: S.parJour == null ? null : eur(S.parJour), libelle: tr('sa.parJour'), attrs: { 'data-sa-case': 'jour' } },
        { cle: 'moyen', valeur: S.moyenAchat == null ? null : eur(S.moyenAchat), libelle: tr('sa.prixMoyen'), attrs: { 'data-sa-case': 'moyen' } },
      ]}/>
      {notes.length ? <ul className="n-sa-notes" data-sa-notes="">{notes.map((n) => <li key={n.k} data-sa-note={n.k}>{n.t}</li>)}</ul> : null}
      {S.n === 0 ? <p className="n-sa-vide" data-sa-vide="">{tr('sa.aucun')}</p> : null}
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

// LA FEUILLE (Achats → « ⋯ », Argent → Statistiques) : montée par l'app (src/App.jsx), `Feuille` = SheetShell.
export function StatsAchatsFeuille({ Feuille, onClose, owner, outils }) {
  const ouvrirAchats = () => { onClose(); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })); } catch (_) { /* rien */ } };
  return (
    <Feuille titre={tr('sa.titre')} onClose={onClose} maxWidth={620} data-sa-feuille="">
      <StatsAchats owner={owner} outils={outils} onOuvrirAchats={ouvrirAchats}/>
    </Feuille>
  );
}
