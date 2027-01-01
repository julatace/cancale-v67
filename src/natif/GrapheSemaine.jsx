// ── src/natif/GrapheSemaine.jsx — LA LIGNE DE LA SEMAINE, sous « Vendu cette semaine » (Aujourd'hui) ────────────────────────────────────
// (1er janv. 2027, choisi par Julien : « J'aime bien celui de gauche. Je te demande juste un graphique simple ») UNE ligne de bord à bord, qui monte jour après jour jusqu'au
// grand chiffre : le total depuis lundi. Un voile dessous, un point à aujourd'hui, ce qu'il a vendu aujourd'hui à côté, les sept jours dessous. Rien d'autre.
// ⚠️ TOUT le dessin est ICI (et graphe-semaine.css). Les jours, les nombres et le toucher viennent de `CourbeSept` (src/natif/v4.jsx).
//   `jours` [{ cle, lettre }] (7) · `vals` (euros, null = pas su) · `avenir` [bool] · `auj` (rang, -1) · `choisi` (rang touché ou null) · `mots` { avant, fort, suite } : le libellé
//   du point (au repos ou touché), null pendant la lecture. Repères des bancs : `data-v4-jour`, `data-v4-point`, `data-v4-dernier`, `data-v4-val-defaut`, `data-gs-fin`.
// · Un jour pas lu : la ligne s'arrête au dernier jour lu d'affilée (un total ne saute pas un trou). Semaine à 0 : une ligne plate, basse, sans montant.
// · La hauteur n'est pas une échelle : la fin EST le grand chiffre, écrit au-dessus ; lundi, elle monte moins haut (un départ, pas un mur).
import React from 'react';
import { observerTaille } from '../tailleObservee.js';
import { cx } from './outils.js';
import './graphe-semaine.css';

export const H = 102, BAS = 94, HAUT = 38, ZERO = 78;   // la zone ; d'où part la ligne ; la semaine à 0 (le point ne touche pas les jours) ; le plus haut qu'elle monte (au-dessus : la place du libellé)
const X = (i) => i * 100;                   // 100 unités par jour, de lundi (0) à dimanche (600) ; dimanche soir d'avant = 0 €, coupé net au bord gauche
// Les totaux depuis lundi, en centimes, jusqu'au dernier jour lu d'affilée (`[]` si lundi n'est pas lu).
export const totaux = (vals, avenir = []) => { const out = []; let t = 0; for (let i = 0; i < vals.length; i++) { if (vals[i] == null || avenir[i]) break; t += Math.round(vals[i] * 100); out.push(t); } return out; };
// Les points de la ligne, le départ compris. Lundi monte à 55 % de la hauteur, jeudi et après à 100 %.
export function pointsDe(T) { const fin = T.length ? T[T.length - 1] : 0, h = (BAS - HAUT) * Math.min(1, 0.55 + 0.15 * (T.length - 1)); return [[X(-1), fin > 0 ? BAS : ZERO], ...T.map((t, i) => [X(i), fin > 0 ? BAS - (h * t) / fin : ZERO])]; }
// Une ligne douce qui ne dépasse jamais ses points (pentes monotones) : aucun sommet inventé entre deux jours. Rend les morceaux [p, c1, c2, q].
export function morceaux(P) {
  const n = P.length, s = [], m = []; for (let i = 0; i < n - 1; i++) s.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]));
  return s.map((_, i) => { const h = (P[i + 1][0] - P[i][0]) / 3; return [P[i], [P[i][0] + h, P[i][1] + m[i] * h], [P[i + 1][0] - h, P[i + 1][1] - m[i + 1] * h], P[i + 1]]; });
}
const r1 = (v) => Math.round(v * 10) / 10;
const trace = (M) => (M.length ? `M${r1(M[0][0][0])},${r1(M[0][0][1])}` + M.map(([, a, b, q]) => ` C${r1(a[0])},${r1(a[1])} ${r1(b[0])},${r1(b[1])} ${r1(q[0])},${r1(q[1])}`).join('') : '');
// La hauteur de la ligne à l'abscisse x (les x d'un morceau sont réguliers : t = la part du jour) ; après la fin, celle de la fin.
export const hauteurA = (M, x) => { if (!M.length) return BAS; const k = M.find(([p, , , q]) => x >= p[0] && x <= q[0]); if (!k) return x < M[0][0][0] ? M[0][0][1] : M[M.length - 1][3][1]; const t = (x - k[0][0]) / (k[3][0] - k[0][0]), u = 1 - t; return u * u * u * k[0][1] + 3 * u * u * t * k[1][1] + 3 * u * t * t * k[2][1] + t * t * t * k[3][1]; };
// `marge` : du bord du bloc au premier (et au dernier) jour. Où s'écrit le libellé (px) : à droite du point (rien n'y est tracé) ; s'il sortirait de l'écran, ou si un jour passé est touché, du côté où la ligne est plus basse que lui.
export function placeLibelle({ M, rang, large, l, h, fin, marge = 34, bord = 22 }) {
  const u = (large - 2 * marge) / 600, px = marge + X(rang) * u, py = hauteurA(M, X(rang)), droite = rang === fin && px + 16 + l <= large - bord;
  const x = droite ? px + 16 : rang === fin ? Math.max(bord, px - 16 - l) : Math.min(Math.max(bord, px - l / 2), large - bord - l);
  const ligne = droite ? py : Math.min(py, hauteurA(M, Math.min(X(fin), (x + l - marge) / u)));
  return { x: Math.round(x), y: Math.round(droite ? py - 8 - h : Math.min(py - 12, ligne - 8) - h) };
}
let DEJA = false;   // l'entrée ne se joue qu'une fois par ouverture de l'app
const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

export function DessinSemaine({ jours, vals, avenir, auj, choisi, mots = null }) {
  const n = jours.length || 7, T = totaux(vals, avenir), fin = T.length - 1, M = fin >= 0 ? morceaux(pointsDe(T)) : [], ligne = trace(M);
  const rang = choisi != null && choisi <= fin ? choisi : fin, id = React.useId().replace(/[^\w-]/g, '');
  const entree = React.useRef(null); if (fin >= 0 && mots && entree.current == null) entree.current = !DEJA && !calme();
  React.useEffect(() => { if (entree.current != null) DEJA = true; });
  const zone = React.useRef(null), lib = React.useRef(null), boite = React.useRef(null), placer = React.useRef(null);
  // Le libellé reste dans la colonne du bouton (22 px du bord de l'écran). Posé par `left` / `top` : aucune transformation ne reste sur un texte.
  placer.current = () => { const z = zone.current, e = lib.current; if (!z || !e) return; const large = z.clientWidth; if (!large) return; const p = placeLibelle({ M, rang: choisi != null ? choisi : fin, large, l: e.offsetWidth, h: e.offsetHeight, fin, marge: boite.current ? boite.current.offsetLeft : 34 }); e.style.setProperty('--gs-x', p.x + 'px'); e.style.setProperty('--gs-y', p.y + 'px'); };
  React.useLayoutEffect(() => { placer.current(); });
  React.useEffect(() => observerTaille([zone.current], () => placer.current()), []);
  const bout = X(Math.max(0, fin)), pct = (i) => (i / (n - 1)) * 100 + '%';
  return (<>
    <div ref={zone} className={cx('gs-zone', entree.current && 'is-entree')} style={{ height: H, '--gs-reste': 100 - ((fin + 1) / 7) * 100 + '%' }} data-gs-fin={fin >= 0 ? String(T[fin]) : ''} data-gs-rang={fin}>
      {fin >= 0 ? <div className="gs-trace" aria-hidden="true">
        <svg className="gs-lueur" viewBox={`0 0 600 ${H}`} preserveAspectRatio="none"><path d={ligne}/></svg>
        <svg viewBox={`0 0 600 ${H}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id={id + 'v'} x1="0" y1={HAUT} x2="0" y2={H} gradientUnits="userSpaceOnUse"><stop className="gs-v0" offset="0"/><stop className="gs-v1" offset=".55"/><stop className="gs-v2" offset="1"/></linearGradient>
            <linearGradient id={id + 'l'} x1="-50" y1="0" x2={bout} y2="0" gradientUnits="userSpaceOnUse"><stop className="gs-l0" offset="0"/><stop className="gs-l1" offset=".25"/><stop className="gs-l2" offset="1"/></linearGradient>
            <linearGradient id={id + 'm'} x1="-50" y1="0" x2={bout} y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff"/><stop offset=".65" stopColor="#fff"/><stop offset="1" stopColor="#000"/></linearGradient>
            <mask id={id + 'k'} maskUnits="userSpaceOnUse" x="-100" y="-20" width="750" height={H + 40}><rect x="-100" y="-20" width="750" height={H + 40} fill={`url(#${id}m)`}/></mask>
          </defs>
          {T[fin] > 0 ? <path d={`${ligne} L${bout},${H} L${X(-1)},${H}Z`} fill={`url(#${id}v)`} mask={`url(#${id}k)`}/> : null}
          <path className="gs-ligne" data-gs-ligne="" d={ligne} stroke={`url(#${id}l)`}/>
        </svg>
      </div> : null}
      <div ref={boite} className="gs-dessin">{vals.map((v, i) => (avenir[i] || !jours[i].cle ? null : <span key={jours[i].cle} className="n-v4-point" data-v4-point={i} data-v4-point-etat={v == null ? 'passu' : 'lu'} style={{ left: pct(i), top: BAS }}/>))}
      {fin >= 0 ? <span className="gs-point" data-v4-dernier={fin} aria-hidden="true" style={{ left: pct(rang), top: r1(hauteurA(M, X(rang))) }}><i/></span> : null}</div>
      {mots && (fin >= 0 || choisi != null) ? <span ref={lib} className="n-v4-touche-val gs-mots" aria-hidden="true" data-v4-val-defaut={choisi == null ? '' : undefined}>{mots.avant ? <span>{mots.avant}</span> : null}{mots.fort ? <b>{mots.fort}</b> : null}{mots.suite ? <span>{mots.suite}</span> : null}</span> : null}
    </div>
    <div className="n-v4-jours gs-jours" aria-hidden="true">{jours.map((j, i) => <span key={j.cle ? 'j' + j.cle : 'case' + i} className={cx((choisi != null ? i === choisi : i === auj) && 'on', avenir[i] && 'is-avenir') || undefined} data-v4-jour={i} data-v4-jour-avenir={avenir[i] ? '' : undefined} style={{ left: pct(i) }}>{j.lettre}</span>)}</div>
  </>);
}
export default DessinSemaine;
