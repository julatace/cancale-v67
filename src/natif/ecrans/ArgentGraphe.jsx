// ════════════════════════════════════════════════════════════════════════════
//  ARGENT · LE GRAPHIQUE (10 déc. 2026, Julien : « On doit avoir des graphiques dans Argent, hyper simples à comprendre,
//  vraiment hyper minimalistes. Tout doit être sobre, un petit peu comme ça l'est actuellement. »)
//  UN graphique : ce qui est VENDU, par jour (Mois) ou par mois (Année). Les barres à l'encre (55 %), celle du jour ou du mois en
//  cours à l'encre pleine, haut arrondi, une hauteur minimale pour un jour qui a vendu, une ligne de base pâle, AUCUNE grille ;
//  les jours à venir sont de petits points sur la ligne de base (un début de mois ne paraît pas « cassé »).
//  À l'Année, le BÉNÉFICE de chaque mois a SON petit graphique, sous le premier, avec SA propre échelle (deux graphiques, jamais
//  deux échelles sur un même tracé) : un petit bénéfice reste lisible ; le meilleur mois est écrit au-dessus de sa barre.
//  Le total est ÉCRIT en clair (le même nombre que la somme des barres — `data-arg-graphe-total` = `data-arg-graphe-somme`,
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
// `redit` (17 déc., ebay-seul — « Vendu en décembre 443,80 € » puis « Ventes finalisées en décembre 443,80 € ») : le total est déjà
// écrit au-dessus (la rangée « Vendu en … ») ⇒ il n'est pas redit ici (§7 : un nombre une fois par écran) ; ses repères restent.
export default function GrapheArgent({ mode = 'mois', points = [], courbe = null, total = null, n = null, titre = '', vide = '', montant, suite = null, redit = false }) {
  // Le total pas su (« — ») : aucune barre n'est dessinée (jamais un zéro inventé), l'axe reste.
  const P = (points || []).map((p) => (total == null ? { ...p, c: 0, n: 0, futur: true } : p));
  const C = mode === 'annee' && Array.isArray(courbe) && courbe.some((x) => x != null) ? courbe : null;
  const E = echelle(P, null);
  const { i, attrs: tAttrs } = useToucheGraphe(P.length, true);
  const t = i != null ? P[i] : null;
  const somme = totalCents(P);
  const dateLongue = (p) => (mode === 'annee' ? dateDe(p.cle, { month: 'long', year: 'numeric' }) : dateDe(p.cle, { weekday: 'short', day: 'numeric', month: 'short' }));
  const valeurPoint = (p, k) => (p.futur ? '' : [eurC(p.c, montant), tr('v4.ventes', { n: p.n }), C && C[k] != null ? tr('v4g.beneficeDe', { m: eurC(C[k], montant) }) : ''].filter(Boolean).join(' · '));
  const axe = mode === 'annee' ? P.map((p) => p.j) : etiquettesJours(P.length);
  const lettre = (p) => (mode === 'annee' ? dateDe(p.cle, { month: 'narrow' }).toLocaleLowerCase(langue()) : String(p.j));
  const totalCts = total == null ? null : Math.round(Number(total) * 100);
  // LE BÉNÉFICE PAR MOIS (Année) : SA propre échelle, de min(0, plus bas) à max(0, plus haut) ; la ligne zéro où elle tombe.
  const B = C ? (() => {
    const vals = C.filter((x, k) => x != null && !P[k].futur);
    const max = Math.max(0, ...vals), min = Math.min(0, ...vals), e = max - min;
    const zero = e > 0 ? -min / e : 0;
    let meilleur = -1; C.forEach((x, k) => { if (x != null && !P[k].futur && x > 0 && (meilleur < 0 || x > C[meilleur])) meilleur = k; });
    return { zero, h: (x) => (e > 0 ? Math.abs(x) / e : 0), meilleur };
  })() : null;
  return (
    <div className={cx('n-v4a-gr', 'is-' + mode, C && 'a-courbe')} data-arg-graphe={mode} data-arg-graphe-total={totalCts == null ? '' : String(totalCts)} data-arg-graphe-somme={String(somme)}
      data-arg-graphe-n={String(P.filter((p) => !p.futur).length)}>
      <div className="n-v4a-gr-tete">
        <p className="n-v4-lab" data-arg-base="vente">{titre}</p>
        <p className="n-v4a-gr-total" data-arg-graphe-ecrit="" data-arg-graphe-redit={redit && totalCts != null ? '1' : undefined}>{redit && totalCts != null ? null : <b data-v4-inconnu={totalCts == null ? '' : undefined}>{totalCts == null ? '—' : eurC(totalCts, montant).replace(/\u202f/g, '\u00a0')}</b>}{n != null ? <span>{tr('v4.ventes', { n })}</span> : null}{suite}</p>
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
              return <span key={p.cle} className={cx(p.courant && 'on', k === i && 'touche', p.futur && 'is-futur', !p.futur && p.c > 0 && 'is-plein', !p.futur && !(p.c > 0) && 'is-zero')} data-gr-c={p.futur ? '' : String(p.c)}>
                <i style={{ height: h.toFixed(2) + '%' }}/>
              </span>;
            })}
          </div>
        </div>
        <div className="n-v4a-gr-axe" aria-hidden="true">
          {P.map((p) => <span key={p.cle} className={cx(p.courant && 'on')}>{axe.includes(p.j) ? lettre(p) : ''}</span>)}
        </div>
        {mode === 'annee' ? (
          <div className="n-v4a-gr-benef" data-arg-courbe={C ? C.map((c) => (c == null ? '' : String(c))).join(',') : ''} aria-hidden="true">
            <p className="n-v4a-gr-benef-titre">{tr('v4g.beneficeParMois')}{C ? '' : ' · —'}</p>
            <div className="n-v4a-gr-benef-plot" hidden={!C} style={{ '--gb-zero': ((B ? B.zero : 0) * 100).toFixed(2) + '%' }}>
              <span className="n-v4a-gr-base"/>
              <div className="n-v4a-gr-barres">
                {P.map((p, k) => {
                  const x = C && !p.futur ? C[k] : null;
                  const h = x == null || !B ? 0 : B.h(x) * 100;
                  return <span key={p.cle} className={cx(p.courant && 'on', k === i && 'touche', x != null && x < 0 && 'is-neg', x != null && x !== 0 && 'is-plein')} data-gb-c={x == null ? '' : String(x)}>
                    <i style={{ height: h.toFixed(2) + '%' }}/>
                    {B && k === B.meilleur ? <em className="n-v4a-gr-benef-val" data-arg-benef-meilleur={String(x)}>{eurC(x, montant)}</em> : null}
                  </span>;
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <table className="n-v4a-sr n-lu-seul" data-arg-graphe-table="">
        <caption>{titre}</caption>
        <thead><tr><th scope="col">{tr(mode === 'annee' ? 'v4g.colMois' : 'v4g.colJour')}</th><th scope="col">{tr('v4g.cleVendu')}</th><th scope="col">{tr('v4g.colVentes')}</th>{C ? <th scope="col">{tr('v4g.cleBenefice')}</th> : null}</tr></thead>
        <tbody>{P.filter((p) => !p.futur).map((p) => { const k = P.indexOf(p); return <tr key={p.cle}><th scope="row">{dateLongue(p)}</th><td>{eurC(p.c, montant)}</td><td>{p.n}</td>{C ? <td>{eurC(C[k], montant)}</td> : null}</tr>; })}</tbody>
      </table>
    </div>
  );
}
