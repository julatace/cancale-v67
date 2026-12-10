// ════════════════════════════════════════════════════════════════════════════
//  ARGENT · LE GRAPHIQUE (10 déc. 2026, Julien : « On doit avoir des graphiques dans Argent, hyper simples à comprendre,
//  vraiment hyper minimalistes. Tout doit être sobre, un petit peu comme ça l'est actuellement. »)
//  UN graphique : ce qui est VENDU, par jour (Mois) ou par mois (Année) — les barres de la v4 (gris de trace, la barre du jour ou
//  du mois en cours à l'encre), une ligne de base, trois ou quatre repères d'axe, AUCUNE grille, aucune légende sauf à l'Année où
//  une petite courbe dit le BÉNÉFICE de chaque mois (deux séries ⇒ deux clés écrites, jamais la couleur seule).
//  Le total est ÉCRIT en clair à côté (le même nombre que la somme des barres — `data-arg-graphe-total` = `data-arg-graphe-somme`,
//  banc argent-graphiques) ; une barre se lit au toucher, au survol ou aux flèches (l'emplacement de la valeur a sa hauteur fixe :
//  rien ne bouge). Une table équivalente, lue par le lecteur d'écran, porte chaque valeur.
//  AUCUNE règle ici : les séries arrivent rangées par src/argentGraphes.js depuis la publication `vrm_benefice_jours`.
//  Chargé À LA DEMANDE (`GrapheLazy`, src/natif/ecrans/ArgentV4.jsx) ; la place est réservée par la feuille (v4-argent.css).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../../i18n/index.js';
import { useToucheGraphe, EmplacementValeur } from '../v4.jsx';
import { cx } from '../outils.js';
import { echelle, totalCents, etiquettesJours } from '../../argentGraphes.js';

const langue = () => { try { return document.documentElement.lang || 'fr'; } catch (_) { return 'fr'; } };
const dateDe = (cle, o) => { try { return new Date(cle.length === 7 ? cle + '-01T12:00:00' : cle + 'T12:00:00').toLocaleDateString(langue(), o); } catch (_) { return cle; } };
const eurC = (c, montant) => (c == null ? '—' : (c < 0 && Math.round(Math.abs(c)) ? '−' : '') + montant(Math.abs(c) / 100));   // §4.12 : jamais « −0 € »

// `mode` 'mois' | 'annee' ; `points` (serieJours / serieMois) ; `courbe` (Année : centimes du bénéfice par mois, null = pas su) ;
// `total` (euros, la règle : `beneficePeriode().ca`) ; `n` (ventes) ; `titre`.
export default function GrapheArgent({ mode = 'mois', points = [], courbe = null, total = null, n = null, titre = '', vide = '', montant }) {
  // Le total pas su (« — ») : aucune barre n'est dessinée (jamais un zéro inventé), l'axe reste.
  const P = (points || []).map((p) => (total == null ? { ...p, c: 0, n: 0, futur: true } : p));
  const C = mode === 'annee' && Array.isArray(courbe) && courbe.some((x) => x != null) ? courbe : null;
  const E = echelle(P, C);
  const { i, attrs: tAttrs } = useToucheGraphe(P.length, true);
  const t = i != null ? P[i] : null;
  const somme = totalCents(P);
  const dateLongue = (p) => (mode === 'annee' ? dateDe(p.cle, { month: 'long', year: 'numeric' }) : dateDe(p.cle, { weekday: 'short', day: 'numeric', month: 'short' }));
  const valeurPoint = (p, k) => (p.futur ? '' : [eurC(p.c, montant), tr('v4.ventes', { n: p.n }), C && C[k] != null ? tr('v4g.beneficeDe', { m: eurC(C[k], montant) }) : ''].filter(Boolean).join(' · '));
  const axe = mode === 'annee' ? P.map((p) => p.j) : etiquettesJours(P.length);
  const lettre = (p) => (mode === 'annee' ? dateDe(p.cle, { month: 'narrow' }).toLocaleLowerCase(langue()) : String(p.j));
  // La courbe : un tracé par suite de mois connus (un mois pas su coupe la ligne), au CENTRE de la colonne de chaque mois.
  const traces = [];
  if (C) { let cur = []; C.forEach((c, k) => { if (c == null || P[k].futur) { if (cur.length) traces.push(cur); cur = []; } else cur.push([(k + 0.5) / P.length * 100, (1 - E.y(c)) * 100]); }); if (cur.length) traces.push(cur); }
  const totalCts = total == null ? null : Math.round(Number(total) * 100);
  return (
    <div className={cx('n-v4a-gr', 'is-' + mode, C && 'a-courbe')} data-arg-graphe={mode} data-arg-graphe-total={totalCts == null ? '' : String(totalCts)} data-arg-graphe-somme={String(somme)}
      data-arg-graphe-n={String(P.filter((p) => !p.futur).length)}>
      <div className="n-v4a-gr-tete">
        <p className="n-v4-lab" data-arg-base="vente" title={titre}>{titre}</p>
        <p className="n-v4a-gr-total" data-arg-graphe-ecrit=""><b>{totalCts == null ? '—' : eurC(totalCts, montant)}</b>{n != null ? <span>{tr('v4.ventes', { n })}</span> : null}</p>
      </div>
      <div className={cx('n-v4a-gr-zone', t && 'is-touche')} role="img" {...tAttrs}
        aria-label={tr('v4g.aria', { titre, total: totalCts == null ? '—' : eurC(totalCts, montant) }) + (t ? ' · ' + dateLongue(t) + ' · ' + valeurPoint(t, i) : '')}>
        <EmplacementValeur valeur={t ? valeurPoint(t, i) || '—' : ''} date={t ? dateLongue(t) : ''}/>
        <div className="n-v4a-gr-plot" style={{ '--gr-zero': (E.zero * 100).toFixed(2) + '%' }}>
          <span className="n-v4a-gr-base" aria-hidden="true"/>
          {vide && (!somme || totalCts == null) ? <span className="n-v4a-gr-vide" data-arg-graphe-vide="">{vide}</span> : null}
          <div className="n-v4a-gr-barres" aria-hidden="true">
            {P.map((p, k) => {
              const h = p.futur || !(p.c > 0) || E.max <= E.min ? 0 : (E.y(p.c) - E.zero) * 100;
              return <span key={p.cle} className={cx(p.courant && 'on', k === i && 'touche', p.futur && 'is-futur', !p.futur && !(p.c > 0) && 'is-zero')} data-gr-c={p.futur ? '' : String(p.c)}>
                <i style={{ height: h.toFixed(2) + '%' }}/>
              </span>;
            })}
          </div>
          {C ? <svg className="n-v4a-gr-courbe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-arg-courbe={C.map((c) => (c == null ? '' : String(c))).join(',')}>
            {traces.map((tr_, k) => (tr_.length > 1 ? <polyline key={k} points={tr_.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')} vectorEffect="non-scaling-stroke"/> : null))}
          </svg> : null}
          {C ? traces.flat().map(([x, y], k) => <span key={k} className="n-v4a-gr-point" style={{ left: x.toFixed(2) + '%', top: y.toFixed(2) + '%' }} aria-hidden="true"/>) : null}
        </div>
        <div className="n-v4a-gr-axe" aria-hidden="true" style={{ '--gr-n': P.length }}>
          {P.map((p) => <span key={p.cle} className={cx(p.courant && 'on')}>{axe.includes(p.j) ? lettre(p) : ''}</span>)}
        </div>
      </div>
      {mode === 'annee' ? <p className="n-v4a-gr-cles" data-arg-graphe-cles={C ? '2' : ''} aria-hidden={C ? undefined : 'true'}>{C ? <><span><i className="is-barre" aria-hidden="true"/>{tr('v4g.cleVendu')}</span><span><i className="is-courbe" aria-hidden="true"/>{tr('v4g.cleBenefice')}</span></> : null}</p> : null}
      <table className="n-v4a-sr" data-arg-graphe-table="">
        <caption>{titre}</caption>
        <thead><tr><th scope="col">{tr(mode === 'annee' ? 'v4g.colMois' : 'v4g.colJour')}</th><th scope="col">{tr('v4g.cleVendu')}</th><th scope="col">{tr('v4g.colVentes')}</th>{C ? <th scope="col">{tr('v4g.cleBenefice')}</th> : null}</tr></thead>
        <tbody>{P.filter((p) => !p.futur).map((p) => { const k = P.indexOf(p); return <tr key={p.cle}><th scope="row">{dateLongue(p)}</th><td>{eurC(p.c, montant)}</td><td>{p.n}</td>{C ? <td>{eurC(C[k], montant)}</td> : null}</tr>; })}</tbody>
      </table>
    </div>
  );
}
