// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES · APERÇU — LES GRAPHIQUES (5 déc., Julien : « les graphiques sont pas ouf », « on peut faire un CA et un bénef »).
//  Des colonnes posées sur une ligne de base, 2 ou 3 repères discrets et leur valeur sur l'axe (jamais un rail de fond),
//  une seule encre pour les mois finis, le mois en cours en CONTOUR (« en cours », jamais projeté) ; la courbe du rythme du
//  mois (cumul, le mois d'avant en pointillé) ; les comptes en PART du total. HTML + SVG, aucune bibliothèque.
//  AUCUNE règle ici : les nombres arrivent de src/aujourdhui/StatsBranche.jsx (`valeurSel('vendu')`, `vraiBenefice`). Pas su ⇒
//  « — » et pas de colonne, jamais 0. Chaque nombre porte un data-* (centimes) : les bancs mesurent, jamais un libellé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MQ_ORDINATEUR } from '../../coque.js';
import { tr, nombre, localeCourante } from '../../i18n/index.js';
import { comparerMois, textePct } from '../../argentComparaison.js';

export const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const moisCourt = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: 'short' }).replace('.', ''); } catch (_) { return ''; } };
const moisLongAnnee = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }); } catch (_) { return ''; } };
const moisAnnee = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: 'short', year: 'numeric' }); } catch (_) { return ''; } };
const moisLong = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: 'long' }); } catch (_) { return ''; } };
const majuscule = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);

// 12 mois à l'ordinateur, 6 au téléphone : la règle de coque (src/coque.js, 17 déc. — l'iPad au doigt dès 744 px compris).
export function useLarge() {
  const q = MQ_ORDINATEUR;
  const [l, setL] = React.useState(() => { try { return window.matchMedia(q).matches; } catch (_) { return false; } });
  React.useEffect(() => { let m; try { m = window.matchMedia(q); } catch (_) { return undefined; } const f = () => setL(m.matches); m.addEventListener ? m.addEventListener('change', f) : m.addListener(f); return () => { m.removeEventListener ? m.removeEventListener('change', f) : m.removeListener(f); }; }, []);
  return l;
}

// Les repères : 2 ou 3 valeurs rondes (1 · 2 · 2,5 · 5 × 10ⁿ) qui couvrent [min, max] ; 0 est toujours la ligne de base.
export function graduations(min, max) {
  const lo = Math.min(0, min), hi = Math.max(0, max);
  if (!(hi - lo > 0)) return { bas: 0, haut: 1, reperes: [0] };
  const brut = (hi - lo) / 3, mag = Math.pow(10, Math.floor(Math.log10(brut)));
  const pas = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((x) => x >= brut) || 10 * mag;
  const bas = Math.floor(lo / pas) * pas, haut = Math.ceil(hi / pas) * pas;
  const reperes = []; for (let x = bas; x <= haut + pas / 2; x += pas) reperes.push(Math.round(x * 100) / 100);
  return { bas, haut, reperes };
}

// La bulle d'un point touché ou survolé, posée au-dessus de lui, gardée dans la carte.
function Bulle({ x, texte, attrs = {} }) {
  if (x == null || !texte) return null;
  const cote = x < 18 ? 'gauche' : x > 82 ? 'droite' : 'centre';
  return <div className="n-sg-bulle" data-cote={cote} style={{ left: x + '%' }} role="status" {...attrs}>{texte}</div>;
}

// ── LES COLONNES DES MOIS ─────────────────────────────────────────────────────────────────────────────────────────────
// points : [{ cle, de, v (euros | null), courant, partiel, n?, sous?, auPlus? }] ; `texteBulle(p)`, `etiquette(p)` : les mots.
export function ColonnesMois({ points, montant = null, etiquette, texteBulle, sousEtiquette = null, attrs = {}, nomSerie = '' }) {
  const [sel, setSel] = React.useState(null);
  const connus = points.filter((p) => p.v != null);
  const G = graduations(Math.min(0, ...connus.map((p) => p.v)), Math.max(0, ...connus.map((p) => p.v)));
  const y = (v) => ((G.haut - v) / (G.haut - G.bas)) * 100;   // % depuis le haut du tracé
  const base = y(0);
  const N = points.length;
  const plusHaut = connus.length ? connus.reduce((m, p) => (Math.abs(p.v) > Math.abs(m.v) ? p : m), connus[0]) : null;
  return (
    <div className="n-sg-col" style={{ '--n-sg-n': N }} data-sg-sous={sousEtiquette ? '1' : undefined} data-sg-dense={N > 8 ? '1' : undefined} {...attrs} onPointerLeave={() => setSel(null)}>
      <div className="n-sg-trace">
        {/* (17 déc., 3e revue — « les barres de statistiques de merde ») Ni lignes de grille ni graduations : la ligne de base seule ;
            le montant n'est écrit que sur la plus haute colonne et sur le mois en cours (la bulle dit chaque mois). */}
        <div className="n-sg-repere" data-zero="1" style={{ top: base + '%' }} aria-hidden="true"/>
        <ol className="n-sg-cols" aria-label={nomSerie}>
          {points.map((p, i) => {
            const haut = p.v == null ? 0 : Math.abs(y(p.v) - base);
            const top = p.v == null ? base : Math.min(y(p.v), base);
            const neg = p.v != null && p.v < 0;
            const lib = p.v == null || (p !== plusHaut && !p.courant) ? '' : etiquette(p);   // (17 déc.) un mois pas su : ni barre ni tiret ; la bulle et le lecteur d'écran disent « — »
            return (
              <li key={p.cle} className="n-sg-colonne" data-sg-mois={p.cle} data-sg-v={cents(p.v)} data-courant={p.courant ? '1' : undefined} data-neg={neg ? '1' : undefined}>
                {p.v != null ? <span className="n-sg-barre" data-sg-barre="" style={{ top: top + '%', height: haut + '%' }}/> : null}
                <span className="n-sg-val" data-sg-val="" style={{ top: `calc(${neg ? base : top}% - 18px)` }}>{lib}</span>
                <button type="button" className="n-sg-cible" aria-label={texteBulle(p)} aria-pressed={sel === i}
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(i); }} onFocus={() => setSel(i)} onBlur={() => setSel(null)}
                  onClick={() => setSel(sel === i ? null : i)}/>
                <span className="n-sg-mois">{majuscule(moisCourt(p.de))}</span>
                {p.courant ? <span className="n-sg-sous" data-sg-encours="">{tr('sg.enCours')}</span> : null}
                {sousEtiquette ? sousEtiquette(p) : null}
              </li>
            );
          })}
        </ol>
        <Bulle x={sel == null ? null : ((sel + 0.5) / N) * 100} texte={sel == null ? '' : texteBulle(points[sel])} attrs={{ 'data-sg-bulle': sel == null ? '' : points[sel].cle }}/>
      </div>
    </div>
  );
}

// ── MOINS DE QUATRE MOIS : une liste, pas un graphique ──────────────────────────────────────────────────────────────
// (17 déc., 3e revue) Deux barres serrées à droite d'une grande grille vide ne disent rien : sous 4 mois qui ont un montant, chaque mois
// est une rangée « Septembre 2026 · 125 € » (montant à droite), le mois en cours marqué « en cours ». Un mois sans montant n'a pas de rangée.
export const MOIS_POUR_GRAPHIQUE = 4;
export const moisAvecMontant = (points) => points.filter((p) => p.v != null && p.v !== 0);
export function ListeMois({ points, etiquette, attrs = {}, nomSerie = '' }) {
  const rangs = points.filter((p) => p.v != null && (p.v !== 0 || p.courant));
  return (
    <ul className="n-sg-liste" aria-label={nomSerie} {...attrs}>
      {rangs.slice().reverse().map((p) => (
        <li key={p.cle} className="n-sg-liste-ligne" data-sg-mois={p.cle} data-sg-v={cents(p.v)} data-courant={p.courant ? '1' : undefined}>
          <span className="n-sg-liste-mois">{majuscule(moisLongAnnee(p.de))}{p.courant ? <span className="n-sg-liste-encours" data-sg-encours=""> · {tr('sg.enCours')}</span> : null}</span>
          <span className="n-sg-liste-v" data-sg-val="">{etiquette(p)}</span>
        </li>
      ))}
    </ul>
  );
}

// Le texte d'une colonne du chiffre d'affaires : « Nov. 2026 · 3 723 € · 104 ventes » (pas su ⇒ « — »).
export const bulleCa = (montant) => (p) => [majuscule(moisAnnee(p.de)), p.v == null ? '—' : (p.partiel ? tr('journee.moins') + ' ' : '') + montant(p.v),
  p.n != null ? tr('sg.ventesN', { n: p.n, v: nombre(p.n) }) : '', p.courant ? tr('sg.enCours') : ''].filter(Boolean).join(' · ');

// ── LE RYTHME DU MOIS : le cumul jour par jour, ce mois-ci (plein) et le mois d'avant aux mêmes jours (pointillé) ──────
export function CourbeRythme({ R, courant = null, avant, montant, attrs = {} }) {
  const [jSel, setJSel] = React.useState(null);
  const ref = React.useRef(null);
  if (!R) return null;
  const cur = R.cur || [], prev = R.prev || null;
  const vals = [...cur, ...(prev || [])].filter((x) => x && x.v != null).map((x) => x.v);
  const G = graduations(0, Math.max(0, ...vals));
  const X = (j) => (R.nj > 1 ? ((j - 1) / (R.nj - 1)) * 100 : 0);
  const Y = (v) => ((G.haut - v) / (G.haut - G.bas)) * 100;
  const chemin = (S) => { let d = ''; S.forEach((x, k) => { if (!x || x.v == null) return; d += (d ? 'L' : 'M') + X(k + 1).toFixed(2) + ' ' + Y(x.v).toFixed(2); }); return d; };
  const dernier = cur.length ? cur[cur.length - 1] : null;
  // La pastille : LA comparaison de Mois (`comparerMois` sur le vendu du mois et le même moment du mois d'avant), le même nombre.
  const C = courant && courant.v != null ? comparerMois(courant, avant) : null;
  const surDeplacer = (e) => { const b = ref.current && ref.current.getBoundingClientRect(); if (!b || !b.width) return; const j = Math.round(((e.clientX - b.left) / b.width) * (R.nj - 1)) + 1; setJSel(Math.max(1, Math.min(cur.length, j))); };
  const pt = jSel == null ? null : cur[jSel - 1];
  const pp = jSel == null || !prev ? null : prev[jSel - 1];
  const dateJ = (j) => { try { const [a, m] = R.cle.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return String(j); } };
  const nomAvant = (() => { try { const [a, m] = R.cleAvant.split('-').map(Number); return moisLong(new Date(a, m - 1, 15)); } catch (_) { return ''; } })();
  const nomCe = (() => { try { const [a, m] = R.cle.split('-').map(Number); return moisLong(new Date(a, m - 1, 15)); } catch (_) { return ''; } })();
  const texteJ = pt ? [dateJ(jSel), pt.v == null ? '—' : (pt.partiel ? tr('journee.moins') + ' ' : '') + montant(pt.v), prev ? tr('sg.rythme.avantJour', { mois: nomAvant, v: pp && pp.v != null ? montant(pp.v) : '—' }) : ''].filter(Boolean).join(' · ') : '';
  return (
    <div className="n-sg-rythme" {...attrs} data-sg-cur={cur.map((x) => (x ? cents(x.v) : '')).join(',')} data-sg-prev={prev ? prev.map((x) => (x ? cents(x.v) : '')).join(',') : ''}
      data-sg-ecart={C ? String(C.pct) : ''}>
      <ul className="n-sg-legende">
        <li data-sg-legende="courant"><span className="n-sg-trait" aria-hidden="true"/>{majuscule(nomCe)}</li>
        <li data-sg-legende="avant"><span className="n-sg-trait is-avant" aria-hidden="true"/>{prev ? tr('sg.rythme.memesJours', { mois: nomAvant }) : tr('sg.rythme.avantPasSu', { mois: nomAvant })}</li>
      </ul>
      <div className="n-sg-trace n-sg-trace-courbe" ref={ref} onPointerMove={surDeplacer} onPointerDown={surDeplacer} onPointerLeave={() => setJSel(null)}
        role="img" aria-label={tr('sg.rythme.aria', { v: dernier && dernier.v != null ? montant(dernier.v) : '—', ecart: C ? textePct(C.pct) : '—' })}>
        {G.reperes.map((r) => (
          <div key={r} className="n-sg-repere" data-zero={r === 0 ? '1' : undefined} style={{ top: Y(r) + '%' }} aria-hidden="true"><span className="n-sg-repere-v">{r === 0 ? '0' : montant(r)}</span></div>
        ))}
        <svg className="n-sg-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {prev ? <path className="n-sg-ligne is-avant" data-sa-serie="avant" d={chemin(prev)} vectorEffect="non-scaling-stroke"/> : null}
          <path className="n-sg-ligne" data-sa-serie="courant" d={chemin(cur)} vectorEffect="non-scaling-stroke"/>
          {jSel != null ? <line className="n-sg-croix" x1={X(jSel)} x2={X(jSel)} y1="0" y2="100" vectorEffect="non-scaling-stroke"/> : null}
        </svg>
        {dernier && dernier.v != null ? <span className="n-sg-point" style={{ left: X(cur.length) + '%', top: Y(dernier.v) + '%' }} aria-hidden="true"/> : null}
        {C ? <span className="n-sg-ecart" data-sg-pastille={String(C.pct)} data-cote={X(cur.length) > 70 ? 'droite' : 'gauche'} style={{ left: X(cur.length) + '%', top: Y(dernier.v) + '%' }}>
          {(C.auMoins ? tr('journee.moins') + ' ' : '') + textePct(C.pct)}</span> : null}
        <Bulle x={jSel == null ? null : X(jSel)} texte={texteJ} attrs={{ 'data-sg-bulle': jSel == null ? '' : String(jSel) }}/>
      </div>
      <div className="n-sg-axe-x" aria-hidden="true"><span>1</span><span>{Math.ceil(R.nj / 2)}</span><span>{R.nj}</span></div>
    </div>
  );
}

// ── QUEL COMPTE VEND : une barre fine par compte, sa PART du total (jamais à l'échelle du meilleur) ─────────────────────
export function ComptesPart({ comptes, montant }) {
  const L = comptes.filter((x) => x && x.v != null && Number(x.v) > 0).map((x) => ({ ...x, v: Number(x.v) })).sort((a, b) => b.v - a.v);
  const total = L.reduce((t, x) => t + x.v, 0);
  let c = 0;
  const P = L.map((x, k) => { const pct = total > 0 ? (k === L.length - 1 ? Math.max(0, 100 - c) : Math.round((x.v / total) * 100)) : 0; c += pct; return { ...x, pct }; });
  return (
    <ul className="n-sg-comptes" data-sa-comptes-total={cents(total)}>
      {P.map((x) => (
        <li key={x.cle} className="n-sg-compte" data-sa-compte={x.cle} data-sa-v={cents(x.v)} data-sa-part={String(x.pct)}>
          <span className="n-sg-compte-tete"><span className="n-sg-compte-nom">{x.nom}</span>
            <span className="n-sg-compte-d">{[(x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v), x.pct + ' %', x.n != null ? tr('sg.ventesN', { n: x.n, v: nombre(x.n) }) : ''].filter(Boolean).join(' · ')}</span></span>
          <span className="n-sg-compte-barre" data-sa-largeur="" style={{ width: (total > 0 ? (x.v / total) * 100 : 0).toFixed(2) + '%' }} aria-hidden="true"/>
        </li>
      ))}
    </ul>
  );
}
