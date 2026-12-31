// ── src/natif/GrapheSemaine.jsx — LE GRAPHIQUE D'AUJOURD'HUI (31 déc. 2026) ────────────────────────────────────────────────────────────
// Julien : « je trouve qu'il est pas très très beau, tu pourrais faire 10 fois mieux ; c'est juste le graphique, le reste est bien ». Même place, même
// hauteur (le bloc fait 140 px, 133 avant : la phrase du dessous ne touche plus les lettres). DEUX DESSINS, un seul jeu de nombres (calculé par `CourbeSept`, src/natif/v4.jsx, qui ne change pas) :
//   · 'barres' : une barre par jour, aujourd'hui en plein, et sur chaque jour le TRAIT de la semaine passée : au-dessus ou au-dessous, d'un regard ;
//   · 'courbe' : la ligne adoucie (elle passe PAR chaque point et ne dépasse jamais les valeurs), la semaine passée en ombre pleine derrière.
// À venir = vide (le trait ou l'ombre de la semaine passée y reste, plus pâle : c'est un fait lu, pas une prévision). Pas su = un petit tiret à la base, jamais
// une barre à 0. 0 € lu = un socle de 3 px. La valeur a SA ligne en haut (elle ne touche plus la phrase du dessus) : aujourd'hui au repos, le jour sous
// le doigt pendant qu'il glisse, avec la semaine passée à côté. Mouvement réduit : plus aucune transition.
import React from 'react';
import { tr } from '../i18n/index.js';
import { cx } from './outils.js';
import './graphe-semaine.css';

export const W = 350, H = 76;
const CLE_FORME = 'vrm_banc_graphe_semaine';   // pour comparer les deux dessins ; sans elle, FORME
export const FORME = 'barres';
const formeVoulue = () => { try { const v = localStorage.getItem(CLE_FORME); return v === 'courbe' || v === 'barres' ? v : FORME; } catch (_) { return FORME; } };
export const colonneX = (i, n = 7) => ((i + 0.5) * W) / n;
export const hauteurDe = (v, max) => (v == null ? null : max > 0 ? Math.max(v > 0 ? 5 : 3, ((H - 6) * v) / max) : 3);
// Interpolation cubique MONOTONE (Fritsch-Carlson) : la courbe passe par les points et n'invente ni bosse ni creux entre eux.
export function cheminDoux(P) {
  const n = P.length; if (!n) return ''; const f = (x) => x.toFixed(1); if (n === 1) return `M${f(P[0][0])},${f(P[0][1])}`;
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  let s = `M${f(P[0][0])},${f(P[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const h = (P[i + 1][0] - P[i][0]) / 3; s += ` C${f(P[i][0] + h)},${f(P[i][1] + m[i] * h)} ${f(P[i + 1][0] - h)},${f(P[i + 1][1] - m[i + 1] * h)} ${f(P[i + 1][0])},${f(P[i + 1][1])}`; }
  return s;
}
const morceaux = (V, y) => { const M = []; let c = []; V.forEach((v, i) => { if (v == null) { if (c.length) M.push(c); c = []; } else c.push([colonneX(i, V.length), y(v)]); }); if (c.length) M.push(c); return M; };

// `jours` : [{ cle, lettre }] · `vals` / `avant` : null = pas su · `avenir` : [bool] · `auj` : son rang · `choisi` : le jour touché ou null.
// `lire` : { valeur, date, avant } la ligne du haut.
export function DessinSemaine({ jours, vals, avant, avecAvant, avenir, auj, choisi, lire, defaut }) {
  const forme = formeVoulue(), id = React.useId().replace(/:/g, ''), n = jours.length || 7;
  const max = Math.max(0, ...vals.filter((v) => v != null), ...(avecAvant ? avant.filter((v) => v != null) : [])), y = (v) => H - hauteurDe(v, max);
  const pct = (i) => (colonneX(i, n) / W) * 100 + '%', dernier = (() => { for (let k = vals.length - 1; k >= 0; k--) if (vals[k] != null) return k; return -1; })();
  const actif = choisi != null ? choisi : -1;
  return (<>
    <div className="gs-tete"><span className={cx('n-v4-touche-val gs-val', defaut && 'is-defaut')} aria-hidden="true" data-v4-val-defaut={defaut && lire.valeur ? '' : undefined}>{lire.valeur ? <><b>{lire.valeur}</b><span>{lire.date}</span></> : null}</span>
      {avecAvant ? <span className="gs-legende" aria-hidden="true" data-v4-legende=""><i className={'gs-marque is-' + forme}/>{choisi != null ? lire.avant + ' · ' : ''}{tr('v4.courbe.semPassee')}</span> : null}</div>
    <div className={'gs-zone is-' + forme} data-gs-forme={forme} style={{ height: H }}>
      {forme === 'courbe' ? <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><linearGradient id={'gs' + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--vrm-vif)" stopOpacity=".34"/><stop offset="1" stopColor="var(--vrm-vif)" stopOpacity="0"/></linearGradient></defs>
        {avecAvant ? <g className="n-v4-courbe-avant" data-v4-avant="">{morceaux(avant, y).filter((m) => m.length > 1).map((m) => <path key={m[0][0]} className="gs-ombre" d={cheminDoux(m) + ` L${m[m.length - 1][0].toFixed(1)},${H} L${m[0][0].toFixed(1)},${H} Z`}/>)}</g> : null}
        {morceaux(vals, y).filter((m) => m.length > 1).map((m) => <React.Fragment key={m[0][0]}><path d={cheminDoux(m) + ` L${m[m.length - 1][0].toFixed(1)},${H} L${m[0][0].toFixed(1)},${H} Z`} fill={`url(#gs${id})`}/><path className="gs-ligne" d={cheminDoux(m)} vectorEffect="non-scaling-stroke"/></React.Fragment>)}
      </svg> : null}
      <span className="gs-base" aria-hidden="true"/>
      {choisi != null ? <span className="n-v4-touche-trait gs-trait" aria-hidden="true" style={{ left: pct(choisi) }}/> : null}
      {jours.map((j, i) => { const v = vals[i], a = avecAvant ? avant[i] : null, h = hauteurDe(v, max), ha = hauteurDe(a, max);
        return <React.Fragment key={j.cle || 'case' + i}>
          {!avenir[i] && jours[i].cle ? <span className={cx('n-v4-point', 'gs-point', v == null && 'is-passu')} aria-hidden="true" data-v4-point={i} data-v4-point-etat={v == null ? 'passu' : 'lu'} style={{ left: pct(i), top: v == null ? H - 2 : H - h }}/> : null}
          {forme === 'barres' && v != null && !avenir[i] ? <span className={cx('gs-barre', i === auj && 'is-auj', v === 0 && 'is-zero', actif >= 0 && actif !== i && 'is-pale')} aria-hidden="true" data-v4-dernier={i === dernier ? i : undefined} data-gs-barre={i} style={{ left: pct(i), height: h }}/> : null}
          {forme === 'courbe' && i === dernier && !avenir[i] ? <span className={cx('gs-pastille', i === auj && 'is-auj')} aria-hidden="true" data-v4-dernier={i} style={{ left: pct(i), top: H - h }}/> : null}
          {forme === 'courbe' && i === choisi && i !== dernier && v != null ? <span className="gs-pastille" aria-hidden="true" style={{ left: pct(i), top: H - h }}/> : null}
          {forme === 'barres' && ha != null ? <span className={cx('gs-avant', avenir[i] && 'is-avenir', v != null && !avenir[i] && v > a && 'is-sur')} aria-hidden="true" data-gs-avant={i} style={{ left: pct(i), bottom: Math.max(0, ha - 1) }}/> : null}
        </React.Fragment>; })}
    </div>
    <div className="n-v4-jours gs-jours" aria-hidden="true">{jours.map((j, i) => <span key={j.cle ? 'j' + j.cle : 'case' + i} className={cx(i === auj && 'on', i === choisi && 'is-choisi', avenir[i] && 'is-avenir') || undefined} data-v4-jour={i} data-v4-jour-avenir={avenir[i] ? '' : undefined} style={{ left: pct(i) }}>{j.lettre}</span>)}</div>
  </>);
}
export default DessinSemaine;
