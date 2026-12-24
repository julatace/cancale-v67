// ════════════════════════════════════════════════════════════════════════════
//  LES BÂTONS DES STATISTIQUES (20 déc. 2026, lot argent-stats). Julien, sur sa capture de l'Aperçu (1512, sombre) : « fais des
//  graphiques en bâton, mais beaux, bien lisibles, bien séparés, très clairs, très précis ». Ce qui était laid et qui ne revient pas :
//   · des montants posés sur CHAQUE barre, qui se chevauchent (« 8,5 k€ » dans « 8,3 k€ ») ou mélangent « 935,00 € » ⇒ ici deux
//     montants au plus, à la forme courte (« 8,5 k€ ») : la plus haute barre et la période en cours ; les autres dans la bulle ;
//   · des mois serrés (« JanvFévrMars ») ⇒ une lettre au-delà de 8 colonnes, trois lettres sinon ; la période en cours en gras + un
//     point discret (plus de « en cours » qui passe sur deux lignes) ;
//   · une rangée de fractions écrasées sous le bénéfice ⇒ la couverture dans la bulle de chaque barre, et UNE phrase sous le graphe ;
//   · des barres blanches qui éblouissent ⇒ une teinte d'ardoise sourde, la période en cours en CONTOUR (pas finie), repères pâles ;
//   · des tirets qui flottent à 0 ⇒ une case pas sue n'a pas de barre ; la bulle dit « — ».
//  UNE VUE, aucune règle : les nombres arrivent calculés (src/aujourdhui/StatsBranche.jsx, src/statsComparees.js). Chaque colonne garde
//  les data-* que les bancs lisent (`data-sg-mois`, `data-sg-v` en centimes, `data-sg-barre`, `data-sg-val`, `data-courant`).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, localeCourante } from '../../i18n/index.js';
import { graduations } from './StatsGraphes.jsx';

export const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
// LA forme courte d'un montant (axe, étiquettes) : « 935 € », « 8,5 k€ », « 12 k€ » — jamais de centimes sur un graphe.
export function court(v) {
  if (v == null || !Number.isFinite(Number(v))) return '—';
  const a = Math.abs(Number(v)), s = Number(v) < 0 ? '−' : '';
  if (a >= 10000) return s + nombre(Math.round(a / 1000)) + '\u00a0k€';
  if (a >= 1000) return s + nombre(Math.round(a / 100) / 10) + '\u00a0k€';
  return s + nombre(Math.round(a)) + '\u00a0€';
}
const premiereMaj = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);
// Le nom d'une case sous sa barre : une lettre (mois, > 8 colonnes), trois lettres (mois), le jour du mois (jours, semaines).
function nomCase(pas, de, n) {
  try {
    const d = new Date(de);
    if (pas === 'mois') return n > 8 ? d.toLocaleDateString(localeCourante(), { month: 'narrow' }).toLocaleUpperCase(localeCourante())
      : premiereMaj(d.toLocaleDateString(localeCourante(), { month: 'short' }).replace('.', '')).slice(0, 4);
    return String(d.getDate());
  } catch (_) { return ''; }
}
// Le nom complet d'une case (la bulle) : « novembre 2026 », « semaine du 8 déc. », « mar. 16 déc. ».
export function nomLong(pas, de) {
  try {
    const d = new Date(de);
    if (pas === 'mois') return premiereMaj(d.toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }));
    if (pas === 'semaine') return tr('st2.semaineDu', { date: d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) });
    return premiereMaj(d.toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short' }));
  } catch (_) { return ''; }
}

function Bulle({ x, texte, attrs = {} }) {
  if (x == null || !texte) return null;
  const cote = x < 22 ? 'gauche' : x > 78 ? 'droite' : 'centre';
  return <div className="n-bt-bulle" data-cote={cote} style={{ left: x + '%' }} role="status" {...attrs}>{texte}</div>;
}

// points : [{ cle, de, v (€ | 0 | null), courant, partiel? }] ; `max`/`min` : l'échelle PARTAGÉE (deux graphes côte à côte se comparent
// à l'œil) ; `texteBulle(p)` : la phrase complète d'une case ; `enfantCase(p)` : un élément de plus dans la colonne (lecteur d'écran).
export function Batons({ points, pas = 'mois', max = null, min = null, texteBulle, nomSerie = '', attrs = {}, enfantCase = null }) {
  const [sel, setSel] = React.useState(null);
  // Au doigt, le toucher FOCALISE (la bulle s'ouvre) puis CLIQUE : sans ce repère, le clic la refermait aussitôt.
  const ouverteAvant = React.useRef(false);
  const connus = points.filter((p) => p.v != null);
  const hi = max != null ? max : Math.max(0, ...connus.map((p) => p.v));
  const lo = min != null ? min : Math.min(0, ...connus.map((p) => p.v));
  const G = graduations(lo, hi);
  const y = (v) => ((G.haut - v) / (G.haut - G.bas)) * 100;
  const base = y(0);
  const N = points.length;
  // Deux montants écrits au plus : la plus haute barre et la période en cours (une seule fois si c'est la même).
  let iMax = -1; connus.forEach((p) => { const i = points.indexOf(p); if (p.v > 0 && (iMax < 0 || p.v > points[iMax].v)) iMax = i; });
  const iCour = points.findIndex((p) => p.courant);
  // Une période en cours à 0 (lundi matin) ne s'écrit pas « 0 € » au-dessus du vide : sa bulle le dit.
  const ecrit = (i) => points[i] && points[i].v != null && points[i].v !== 0 && (i === iMax || i === iCour);
  return (
    <div className="n-bt" style={{ '--n-bt-n': N }} data-bt-pas={pas} data-bt-n={String(N)} {...attrs} onPointerLeave={() => setSel(null)}>
      <div className="n-bt-trace">
        {G.reperes.map((r) => (
          <div key={r} className="n-bt-repere" data-zero={r === 0 ? '1' : undefined} style={{ top: y(r) + '%' }} aria-hidden="true">
            <span className="n-bt-repere-v">{r === 0 ? '0' : court(r)}</span>
          </div>
        ))}
        <ol className="n-bt-cols" aria-label={nomSerie}>
          {points.map((p, i) => {
            const haut = p.v == null ? 0 : Math.abs(y(p.v) - base);
            const top = p.v == null ? base : Math.min(y(p.v), base);
            const neg = p.v != null && p.v < 0;
            return (
              <li key={p.cle} className="n-bt-col" data-sg-mois={p.cle} data-sg-v={cents(p.v)} data-courant={p.courant ? '1' : undefined} data-neg={neg ? '1' : undefined}
                data-bt-ecrit={ecrit(i) ? '1' : undefined} data-bt-choisie={sel === i ? '1' : undefined}>
                {p.v != null && haut > 0 ? <span className="n-bt-barre" data-sg-barre="" style={{ top: top + '%', height: haut + '%' }}/> : null}
                <span className="n-bt-val" data-sg-val="" style={{ top: `calc(${neg ? base : top}% - 20px)` }}>{ecrit(i) ? court(p.v) : ''}</span>
                <button type="button" className="n-bt-cible" aria-label={texteBulle(p)} aria-pressed={sel === i}
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(i); }} onFocus={() => setSel(i)} onBlur={() => setSel(null)}
                  onPointerDown={() => { ouverteAvant.current = sel === i; }}
                  onClick={() => { setSel(ouverteAvant.current ? null : i); ouverteAvant.current = false; }}/>
                <span className="n-bt-nom" aria-hidden="true">{nomCase(pas, p.de, N)}</span>
                {p.courant ? <span className="n-bt-point" data-sg-encours=""><span className="n-bt-sr">{tr('sg.enCours')}</span></span> : null}
                {enfantCase ? enfantCase(p) : null}
              </li>
            );
          })}
        </ol>
        <Bulle x={sel == null ? null : ((sel + 0.5) / N) * 100} texte={sel == null ? '' : texteBulle(points[sel])} attrs={{ 'data-sg-bulle': sel == null ? '' : points[sel].cle }}/>
      </div>
    </div>
  );
}

// La plus haute valeur connue de plusieurs séries (l'échelle partagée).
// Un choix (jour · semaine · mois, Ventes · Achats, les rubriques) : une tuile un peu plus claire marquée d'une diode, rayon 10 —
// jamais la pilule blanche (Julien, 20 déc. : « les boutons arrondis comme ça, j'aime pas trop »). Flèches du clavier comme un radio.
export function Choix({ valeurs, valeur, onChoix, libelle, attr, className = '' }) {
  const clavier = (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = Math.max(0, valeurs.findIndex(([k]) => k === valeur));
    const k = valeurs[(i + d + valeurs.length) % valeurs.length][0];
    onChoix(k);
    const g = e.currentTarget;
    requestAnimationFrame(() => { const c = g.querySelector('[role="radio"][aria-checked="true"]'); if (c) c.focus(); });
  };
  return (
    <div className={'n-st2-choix ' + className} role="radiogroup" aria-label={libelle} onKeyDown={clavier}>
      {valeurs.map(([k, l]) => (
        <button key={k} type="button" role="radio" aria-checked={k === valeur ? 'true' : 'false'} tabIndex={k === valeur ? 0 : -1} className="n-st2-choix-c" {...{ [attr]: k }} onClick={() => onChoix(k)}>
          <i className="n-st2-diode" aria-hidden="true"/>{l}
        </button>
      ))}
    </div>
  );
}

export const maxDe = (...series) => Math.max(0, ...series.flat().filter((p) => p && p.v != null).map((p) => p.v));
