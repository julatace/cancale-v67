// ════════════════════════════════════════════════════════════════════════════
//  LES PIÈCES DES GRAPHIQUES (26 déc. 2026) — SVG et HTML maison, aucune librairie, aucun calcul (src/graphes/calculs.js).
//  Chaque pièce : sa hauteur est réservée avant la mesure de sa largeur (rien ne saute) ; toucher, survol ou flèches ⇒ la valeur
//  dans une ligne à hauteur fixe au-dessus du dessin ; textes ≥ 12 px, à l'encre (jamais dans la couleur d'une série) ; un filet
//  pour les axes. Couleurs : `--vrm-vif` pour une série seule, `--gx-1…6` pour les sites et les comptes, gris pour « l'année d'avant ».
// ════════════════════════════════════════════════════════════════════════════
import { nomSecable } from '../nomSecable.jsx';   // (1er janv.) un pseudo long se lit en entier, replié à ses « _ »
import React from 'react';
import { tr } from '../i18n/index.js';
import { gradues } from './calculs.js';
import { geometrie, morceaux, chemin, reperesX, pointsVisibles, indexSous } from './lignePoints.js';

const cx = (...a) => a.filter(Boolean).join(' ');
export function useLargeur() {
  const ref = React.useRef(null); const [w, setW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const lire = () => { const x = Math.floor(el.clientWidth); if (x > 0) setW((v) => (v === x ? v : x)); };
    lire(); if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', lire); return () => window.removeEventListener('resize', lire); }
    const ro = new ResizeObserver(lire); ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w];
}
// Le choix d'une marque : `i` reste après un toucher (on lit la valeur sans garder le doigt), part avec la souris ou Échap.
function useChoix(n, indexDe, dernier = n - 1) {
  const [i, setI] = React.useState(null);
  React.useEffect(() => { setI(null); }, [n]);
  // (28 déc.) au doigt, toucher le point déjà choisi rend le total (le grand chiffre revient) ; la souris suit, et part avec elle.
  const pose = (e) => { const r = e.currentTarget.getBoundingClientRect(); const k = indexDe(e.clientX - r.left, e.clientY - r.top), ok = k == null || k < 0 || k >= n ? null : k; setI((v) => (e.type === 'pointerdown' && e.pointerType !== 'mouse' && ok === v ? null : ok)); };
  // (28 déc., bancs v18) Le MÊME graphique sert un autre jeu de points (Statistiques : d'un graphique à l'autre) : l'index d'avant vit encore un
  // rendu (l'effet qui le remet à zéro passe APRÈS) — lu tel quel, il désignait un point qui n'existe pas (« reading 'avant' », écran en erreur).
  const iSur = i != null && i >= 0 && i < n ? i : null;
  return [iSur, { tabIndex: 0, onPointerDown: pose, onPointerMove: (e) => { if (e.pointerType === 'mouse') pose(e); }, onPointerLeave: (e) => { if (e.pointerType === 'mouse') setI(null); }, onBlur: () => setI(null),
    onKeyDown: (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); setI((k) => (k == null ? (d > 0 ? 0 : dernier) : Math.max(0, Math.min(n - 1, k + d)))); } else if (e.key === 'Escape') setI(null); } }];
}
// La valeur touchée se lit dans l'en-tête du graphique (à la place de son grand chiffre, même hauteur) : rien ne bouge, rien ne se superpose.
export const LectureCtx = React.createContext(null);
export function Lecture({ texte }) { const dire = React.useContext(LectureCtx); React.useEffect(() => { if (dire) dire(texte || ''); }, [texte, dire]); return null; }
export const Legende = ({ L }) => <ul className="gx-legende">{L.map((x) => <li key={x.k}><i className={cx('gx-carre', x.tirets && 'is-tirets')} style={{ '--gx-c': x.couleur }} aria-hidden="true"/><span>{x.nom}</span></li>)}</ul>;
// (29 déc., v18-statsdesign) LA BULLE : la valeur EXACTE posée au point touché (ou survolé), à côté du viseur. Elle redit la ligne de lecture
// de l'en-tête (la même valeur, la même source), sans rien pousser : posée en absolu dans la zone, jamais hors d'elle, invisible aux lecteurs
// d'écran (l'en-tête `aria-live` le dit déjà).
function Bulle({ x, y, w, h, L }) {
  if (!L || !L.length || !w) return null;
  const bas = y < 56, gauche = Math.max(8, Math.min(w - 8, x));
  const cote = x < 72 ? 'is-g' : x > w - 72 ? 'is-d' : '';
  return <div className={cx('gx-bulle', bas && 'is-bas', cote)} aria-hidden="true" data-gx-bulle="" style={{ left: gauche, top: Math.max(4, Math.min(h - 4, y)) }}>{L.map((l) => <span key={l.k} className={cx('gx-bulle-l', l.avant && 'is-avant')}><i style={{ '--gx-c': l.couleur || 'var(--vrm-vif)' }}/>{l.t}</span>)}</div>;
}
const Zone = React.forwardRef(function Zone({ h, children }, ref) { return <div className="gx-zone" ref={ref} style={{ height: h }}>{children}</div>; });
// Un rectangle au bout arrondi (en haut, ou à droite), posé sur la ligne de base.
const barreV = (x, y, w, h, r = 3) => { const q = Math.min(r, w / 2, h); return h <= 0 ? '' : `M${x},${y + h}V${y + q}Q${x},${y} ${x + q},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y + h}Z`; };

// (29 déc., v18-statsdesign) Une grille clairsemée : au-delà de 4 graduations, une sur deux depuis la base (le pas reste régulier ; le haut
// du dessin ne bouge pas) ; les montants ne changent pas.
function AxeY({ G: G0, y, x0, x1, court }) {
  const G = G0.length > 4 ? G0.filter((g, k) => k % 2 === 0) : G0;
  return <g aria-hidden="true">{G.map((g) => <g key={g}><line x1={x0} x2={x1} y1={y(g)} y2={y(g)} className={cx('gx-trait', g === 0 && 'is-base')}/><text x={x0 - 8} y={y(g) + 4} textAnchor="end" className="gx-axe">{court(g)}</text></g>)}</g>;
}

// ── LA COURBE CUMULÉE : une aire à la couleur vive, l'année (le mois) d'avant en tirets gris. ──
export function Courbe({ C, montant, court, dateDe, reperes, nomSerie, nomAvant, h = 236 }) {
  const [ref, w] = useLargeur();
  const P = C.pts, Q = C.avant ? C.avant.pts : [], N = Math.max(2, C.nPas);
  const g = { g: 52, d: 12, h: 14, b: 26 };
  const [i, attrs] = useChoix(P.length, (x) => Math.max(0, Math.min(P.length - 1, Math.round(((x - g.g) / Math.max(1, w - g.g - g.d)) * (N - 1)))));
  const max = Math.max(1, ...P.map((p) => p.c), ...Q.map((p) => p.c)) / 100, G = gradues(max), top = G[G.length - 1];
  const X = (k) => g.g + (k / (N - 1)) * (w - g.g - g.d), Y = (v) => g.h + (1 - v / top) * (h - g.h - g.b);
  const ligne = (L) => L.map((p, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)},${Y(p.c / 100).toFixed(1)}`).join('');
  // Les repères : jamais deux qui se touchent (58 px au moins).
  const rep = w ? reperes(C, w).reduce((L, r) => { const x = X(r.k); if (!L.length || x - L[L.length - 1].x >= (L.length === 1 ? 78 : 58)) L.push({ ...r, x }); return L; }, []) : [];
  const p = i == null ? null : P[i], fin = P.length - 1, id = React.useId().replace(/:/g, '');
  return (
    <div>
      <Lecture texte={p ? `${dateDe(p.t - 1)} · ${montant(p.c)} · ${tr('gx.nVentes', { n: p.n })}${Q[i] ? ` · ${nomAvant} ${montant(Q[i].c)}` : ''}` : ''}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={`${nomSerie} : ${montant(C.total.c)}`} {...attrs} data-gx-courbe={P.length ? String(P[fin].c) : ''}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--vrm-vif)" stopOpacity=".24"/><stop offset="1" stopColor="var(--vrm-vif)" stopOpacity="0"/></linearGradient></defs>
          <AxeY G={G} y={Y} x0={g.g} x1={w - g.d} court={court}/>
          {rep.map((r) => <text key={r.k} x={Math.max(g.g, Math.min(w - g.d, X(r.k)))} y={h - 7} textAnchor={r.k === 0 ? 'start' : r.k >= N - 1 ? 'end' : 'middle'} className="gx-axe" aria-hidden="true">{r.t}</text>)}
          {P.length ? <path d={`${ligne(P)}L${X(fin)},${Y(0)}L${X(0)},${Y(0)}Z`} fill={`url(#${id})`}/> : null}
          {Q.length ? <path d={ligne(Q)} className="gx-ligne-avant"/> : null}
          {P.length ? <path d={ligne(P)} className="gx-ligne"/> : null}
          {P.length ? <circle cx={X(fin)} cy={Y(P[fin].c / 100)} r="5" className="gx-point"/> : null}
          {p ? <g><line x1={X(i)} x2={X(i)} y1={g.h} y2={h - g.b} className="gx-viseur"/><circle cx={X(i)} cy={Y(p.c / 100)} r="5" className="gx-point"/></g> : null}
        </svg>) : null}
        {p ? <Bulle x={X(i)} y={Y(p.c / 100)} w={w} h={h} L={[{ k: 'c', t: montant(p.c) }, ...(Q[i] ? [{ k: 'a', t: montant(Q[i].c), avant: true, couleur: 'var(--gx-avant)' }] : [])]}/> : null}</Zone>
      {Q.length ? <Legende L={[{ k: 'c', nom: nomSerie, couleur: 'var(--vrm-vif)' }, { k: 'a', nom: nomAvant, couleur: 'var(--gx-avant)', tirets: true }]}/> : null}
    </div>
  );
}

// ── LA COURBE À POINTS (28 déc., Julien : « des graphiques en points reliés ») : le vendu (le reçu) par jour ou par mois, un point par pas,
// reliés ; `null` = pas su ⇒ un TROU, jamais un zéro. La géométrie est src/graphes/lignePoints.js, la même que le panneau de l'extension.
// series : [{ k, nom, v: [centimes | null], avant (gris, tirets) }] · libs : [texte du bas] · lire(i) : la phrase du point touché.
export function Points({ series, libs, lire, court, aria, h = 230, legende = null, attrs: extra = null, exact = null }) {
  const [ref, w] = useLargeur();
  const n = libs.length, m = { g: 52, d: 14, h: 14, b: 26 };
  const geo = geometrie({ n, series, l: Math.max(1, w), h, m }), { X, Y, G } = geo;
  // (28 déc., bancs v18) Au clavier, la flèche ← part du DERNIER point connu : les jours à venir sont des trous (« — »), jamais le premier lu.
  let dernier = n - 1; while (dernier > 0 && series.every((s) => s.v[dernier] == null)) dernier--;
  const [i, attrs] = useChoix(n, (x) => indexSous(x, geo), dernier);
  const vis = pointsVisibles(geo.pas), larg = (k) => String(libs[k] || '').length * 7 + 4, bas = w ? reperesX(n, X, larg) : [];
  return (
    <div>
      <Lecture texte={i == null ? '' : lire(i)}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} {...(extra || {})} data-gx-points-serie={series.map((s) => s.v.map((x) => (x == null ? '' : x)).join(',')).join('|')}>
          <AxeY G={G} y={(g) => Y(g * 100)} x0={m.g} x1={w - m.d} court={court}/>
          {bas.map((k) => <text key={k} x={X(k)} y={h - 7} textAnchor={n > 1 && k === 0 ? 'start' : n > 1 && k === n - 1 ? 'end' : 'middle'} className="gx-axe" aria-hidden="true">{libs[k]}</text>)}
          {i != null ? <line x1={X(i)} x2={X(i)} y1={m.h} y2={h - m.b} className="gx-viseur"/> : null}
          {series.map((s) => morceaux(s.v).map((idx) => (idx.length > 1 ? <path key={s.k + idx[0]} d={chemin(idx, s.v, X, Y)} className={s.avant ? 'gx-ligne-avant' : 'gx-ligne'}/> : null)))}
          {series.map((s) => morceaux(s.v).map((idx) => idx.filter((k, j) => vis || j === idx.length - 1).map((k) => <circle key={s.k + k} cx={X(k)} cy={Y(s.v[k])} r={s.avant ? 2.5 : 3.5} className={s.avant ? 'gx-point-avant' : 'gx-point'} data-gx-pt={s.k}/>)))}
          {i != null ? series.map((s) => (s.v[i] == null ? null : <circle key={'c' + s.k} cx={X(i)} cy={Y(s.v[i])} r="5.5" className={s.avant ? 'gx-point-avant is-choisi' : 'gx-point is-choisi'}/>)) : null}
        </svg>) : null}
        {i != null && exact ? (() => { const L = series.filter((s) => s.v[i] != null), haut = L.length ? Math.min(...L.map((s) => Y(s.v[i]))) : null;
          return haut == null ? null : <Bulle x={X(i)} y={haut} w={w} h={h} L={L.map((s) => ({ k: s.k, t: exact(s.v[i]), avant: !!s.avant, couleur: s.avant ? 'var(--gx-avant)' : s.couleur }))}/>; })() : null}</Zone>
      {legende ? <Legende L={legende}/> : null}
    </div>
  );
}

// ── DES COLONNES : une ou deux par groupe (l'année d'avant en gris derrière, la nôtre devant), ou empilées par site. ──
// groupes : [{ k, lib, barres: [{ v, couleur, creux }] | piles: [[{ v, couleur }…]…], ecrit }] ; `lire(g)` : la phrase touchée.
export function Colonnes({ groupes, court, lire, aria, h: h0 = 230, legende = null, libs = null, axeEntier = false, attrs: extra = null, unite = '' }) {
  const [ref, w] = useLargeur();
  const h = h0;
  const n = groupes.length, sousL = groupes.some((g) => g.sous), m = { g: axeEntier ? 34 : 52, d: 6, h: 22, b: sousL ? 44 : 26 };
  const [i, attrs] = useChoix(n, (x) => Math.floor(((x - m.g) / Math.max(1, w - m.g - m.d)) * n));
  const tot = (b) => (Array.isArray(b.pile) ? b.pile.reduce((s, x) => s + x.v, 0) : b.v || 0);
  const max = Math.max(axeEntier ? 1 : 0.01, ...groupes.flatMap((g) => g.barres.map(tot))), G0 = gradues(max), G = axeEntier ? G0.filter((x) => Number.isInteger(x)) : G0, top = G0[G0.length - 1];
  const Y = (v) => m.h + (1 - v / top) * (h - m.h - m.b), pas = n ? (w - m.g - m.d) / n : 0;
  const idH = React.useId().replace(/:/g, '');
  const nb = Math.max(1, ...groupes.map((g) => g.barres.length)), lar = Math.max(2, Math.min(nb === 1 ? 44 : 22, (pas * (pas < 14 ? 0.86 : 0.7) - (nb - 1) * 2) / nb));
  const sel = i == null ? null : groupes[i];
  // Les libellés : tous s'ils tiennent, sinon un sur deux, trois… (jamais deux qui se touchent).
  const pasL = libs || Math.max(1, Math.ceil((Math.max(0, ...groupes.map((g) => String(g.lib).length)) * 7.4 + 9) / Math.max(1, pas)));
  // (28 déc., favoris-tel) Les nombres écrits au-dessus des colonnes : tous s'ils tiennent chacun dans SA colonne, sinon seulement
  //    le plus haut et le choisi (jamais deux qui se touchent — « 2124252665206837 » à l'iPhone sur les favoris).
  const ecrits = groupes.filter((g) => g.ecrit), tiennent = ecrits.every((g) => String(g.ecrit).length * 7 + 6 <= pas);
  const kHaut = tiennent ? -1 : groupes.reduce((b, g, k) => (g.ecrit && (b < 0 || Math.max(...g.barres.map(tot)) > Math.max(...groupes[b].barres.map(tot))) ? k : b), -1);
  const ecritVu = (k) => tiennent || k === (i != null ? i : kHaut);
  return (
    <div>
      <Lecture texte={sel ? lire(sel) : ''}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} {...(extra || {})}>
          {groupes.some((g) => g.barres.some((b) => b.hachure)) ? <defs><pattern id={idH} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" style={{ fill: 'var(--gx-doux)' }}/><rect width="2.5" height="6" style={{ fill: 'var(--gx-carte)' }}/></pattern></defs> : null}
          <AxeY G={G} y={Y} x0={m.g} x1={w - m.d} court={court}/>
          {/* (29 déc., v18-stats — « 500 / 400 / 300 : des ventes ou des euros ? ») l'axe dit son unité, en haut à gauche. */}
          {unite ? <text x={2} y={11} textAnchor="start" className="gx-axe" data-gx-unite={unite}>{unite}</text> : null}
          {groupes.map((g, k) => {
            const larg = g.barres.length * lar + (g.barres.length - 1) * 2, x0 = m.g + pas * k + (pas - larg) / 2;
            return (
              <g key={g.k} className={cx('gx-groupe', i != null && i !== k && 'is-eteint')}>
                {g.barres.map((b, j) => {
                  const x = x0 + j * (lar + 2), cle = b.k || String(j);
                  if (Array.isArray(b.pile)) {
                    let bas = 0; const der = b.pile.length - 1;
                    return <g key={cle}>{b.pile.map((s, q) => { const y1 = Y(bas), y2 = Y(bas + s.v); bas += s.v; const hh = Math.max(0, y1 - y2 - (q < der ? 1 : 0)); return <path key={s.k} d={q === der ? barreV(x, y2, lar, hh) : hh > 0 ? `M${x},${y2 + 1}h${lar}v${hh}h${-lar}Z` : ''} style={{ fill: s.couleur }}/>; })}</g>;
                  }
                  const hh = b.v > 0 ? Math.max(2, Y(0) - Y(b.v)) : 0;
                  return <path key={cle} d={barreV(x, Y(0) - hh, lar, hh)} style={{ fill: b.hachure ? `url(#${idH})` : b.couleur }}/>;
                })}
                {g.ecrit && ecritVu(k) ? <text x={m.g + pas * (k + 0.5)} y={Math.max(13, Y(Math.max(...g.barres.map(tot))) - 7)} textAnchor="middle" className="gx-valeur">{g.ecrit}</text> : null}
                {g.sous ? <text x={m.g + pas * (k + 0.5)} y={h - 5} textAnchor="middle" className="gx-coche" aria-hidden="true">{g.sous}</text> : null}
                {k % pasL === 0 ? <text x={m.g + pas * (k + 0.5)} y={h - (sousL ? 25 : 7)} textAnchor="middle" className={cx('gx-axe', g.fort && 'is-fort')} aria-hidden="true">{g.lib}</text> : null}
              </g>);
          })}
        </svg>) : null}</Zone>
      {legende ? <Legende L={legende}/> : null}
    </div>
  );
}

// ── L'ANNEAU : le total au centre, une légende à carrés de couleur ; toucher une part ou sa ligne la met en avant. ──
export function Anneau({ parts, centre, sousCentre, aria, valeurDe, taille = 184, attrs = null }) {
  const [sel, setSel] = React.useState('');
  const total = parts.reduce((s, p) => s + Math.max(0, p.v), 0), R = 42, T = 2 * Math.PI * R, vus = parts.filter((p) => p.v > 0), ecart = vus.length > 1 ? 1.4 : 0;
  let d = 0; const arcs = total > 0 ? vus.map((p) => { const l = (p.v / total) * T, a = { p, d, l: Math.max(0.6, l - ecart) }; d += l; return a; }) : [];
  const s = parts.find((p) => p.k === sel) || null;
  const bascule = (k) => setSel((x) => (x === k ? '' : k));
  return (
    <div className="gx-anneau" data-gx-parts={parts.map((p) => `${p.k}:${p.v}:${p.pct}`).join(',')} {...(attrs || {})}>
      <div className="gx-anneau-rond" style={{ width: taille, height: taille }}>
        <svg viewBox="0 0 100 100" role="img" aria-label={aria}>
          {arcs.map(({ p, d: deb, l }) => <circle key={p.k} cx="50" cy="50" r={R} fill="none" strokeWidth={sel === p.k ? 15 : 12} style={{ stroke: p.couleur }} className={cx('gx-part', sel && sel !== p.k && 'is-eteint')}
            strokeDasharray={`${l} ${T - l}`} strokeDashoffset={-deb} transform="rotate(-90 50 50)" onClick={() => bascule(p.k)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(p.k); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSel(''); }}/>)}
        </svg>
        <Lecture texte={s ? `${s.nom} · ${valeurDe(s)} · ${s.pct}\u00a0%` : ''}/>
        <span className="gx-anneau-centre" aria-hidden="true"><b>{s ? `${s.pct}\u00a0%` : centre}</b><span>{s ? s.nom : sousCentre}</span></span>
      </div>
      <ul className="gx-parts">{parts.map((p) => (
        <li key={p.k} className={cx(sel && sel !== p.k && 'is-eteint')} onClick={() => bascule(p.k)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(p.k); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSel(''); }}>
          <i className="gx-carre" style={{ '--gx-c': p.couleur }} aria-hidden="true"/><span className="gx-parts-nom" title={p.nom}>{nomSecable(p.nom)}</span><b>{valeurDe(p)}</b><span className="gx-parts-pct">{p.pct}&nbsp;%</span>
        </li>))}
      </ul>
    </div>
  );
}

// ── DES BARRES COUCHÉES : le nom au-dessus de SA barre (jamais tronqué), la valeur au bout. ──
export function Barres({ L, aria, max: max0 = 0, attrs = null }) {
  const max = max0 || Math.max(0, ...L.map((x) => x.v));
  return (
    <ul className="gx-barres" aria-label={aria} {...(attrs || {})}>{L.map((x, i) => (
      <li key={x.k} className={cx(i === 0 && 'is-premier', x.neutre && 'is-neutre')} data-gx-barre={x.k} data-v={String(x.v)}>
        <span className="gx-barres-tete"><span className="gx-barres-nom">{x.nom}</span><b>{x.ecrit}</b></span>
        <span className="gx-barres-piste" aria-hidden="true"><i style={{ width: `${max > 0 ? Math.max(1, (x.v / max) * 100) : 0}%`, ...(x.couleur ? { background: x.couleur } : {}) }}/></span>
        {x.sous ? <span className="gx-barres-sous">{x.sous}</span> : null}
      </li>))}
    </ul>
  );
}

// ── LA CASCADE : on part du prix de vente, chaque sortie descend, ce qu'il reste se pose à la fin. ──
export function Cascade({ etapes, montant, court, aria, h = 240 }) {
  const [ref, w] = useLargeur();
  const m = { g: 8, d: 8, h: 26, b: 42 }, n = etapes.length;
  const [i, attrs] = useChoix(n, (x) => Math.floor(((x - m.g) / Math.max(1, w - m.g - m.d)) * n));
  let cours = 0; const P = etapes.map((e) => { const de = e.total ? 0 : cours, a = e.total ? e.v : cours - e.v; cours = a; return { ...e, haut: Math.max(de, a), bas: Math.min(de, a), fin: a }; });
  const hi = Math.max(1, ...P.map((p) => p.haut)), lo = Math.min(0, ...P.map((p) => p.bas));
  const Y = (v) => m.h + ((hi - v) / (hi - lo)) * (h - m.h - m.b), pas = w ? (w - m.g - m.d) / n : 0, lar = Math.min(96, pas * 0.72), s = i == null ? null : P[i];
  return (
    <div>
      <Lecture texte={s ? `${s.nom} · ${s.total || !Math.round(s.v) ? '' : '−'}${montant(s.v)}` : ''}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} data-gx-cascade={etapes.map((e) => e.v).join(',')}>
          <line x1={m.g} x2={w - m.d} y1={Y(0)} y2={Y(0)} className="gx-trait is-base"/>
          {P.map((p, k) => { const x = m.g + pas * k + (pas - lar) / 2, y = Y(p.haut), hh = Math.max(2, Y(p.bas) - y), fin = k === n - 1 && !!p.total; return (
            <g key={p.k} className={cx('gx-groupe', i != null && i !== k && 'is-eteint')}>
              <rect x={x} y={y} width={lar} height={hh} rx="3" style={{ fill: p.couleur }}/>
              {k < n - 1 ? <line x1={x + lar} x2={x + pas} y1={Y(p.fin)} y2={Y(p.fin)} className="gx-lien"/> : null}
              {/* (29 déc., v18-stats — Julien : « Il reste » sans montant) Chaque marche dit SON montant, la dernière aussi (dans la grille, la carte
                  ne porte pas d'en-tête chiffré) ; une marche pas sue (`ecrit`) dit « — », jamais « −0 € ». */}
              <text x={x + lar / 2} y={y - 8} textAnchor="middle" className="gx-valeur" data-gx-marche={p.k}>{p.ecrit != null ? p.ecrit : `${Math.round(Math.abs(p.v)) === 0 ? '' : p.total ? (p.v < 0 ? '−' : '') : '−'}${court(Math.abs(p.v) / 100)}`}</text>
              <text x={x + lar / 2} y={h - 22} textAnchor="middle" className="gx-axe is-fort">{p.lib}</text>
              {p.part && !fin ? <text x={x + lar / 2} y={h - 6} textAnchor="middle" className="gx-axe">{p.part}</text> : null}
            </g>); })}
        </svg>) : null}</Zone>
    </div>
  );
}

// ── L'ENTONNOIR : trois marches qui se resserrent, le nombre dans la marche. ──
export function Entonnoir({ marches, aria, h = 240 }) {
  const [ref, w] = useLargeur();
  const n = marches.length, hm = h / n, max = Math.max(1, marches[0].v), larM = Math.min(w, 640), c = w / 2, L = (v) => Math.max(150, (v / max) * larM);
  return (
    <Zone h={h} ref={ref}>{w ? (
      <svg width={w} height={h} role="img" aria-label={aria} data-gx-entonnoir={marches.map((m) => m.v).join(',')}>
        {marches.map((m, k) => { const l1 = L(m.v), l2 = k < n - 1 ? L(marches[k + 1].v) : l1 * 0.94, y = k * hm; return (
          <g key={m.k} className={k === n - 1 ? 'is-fin' : ''}>
            <path d={`M${c - l1 / 2},${y}H${c + l1 / 2}L${c + l2 / 2},${y + hm - 4}H${c - l2 / 2}Z`} style={{ fill: 'var(--vrm-vif)', fillOpacity: [0.2, 0.42, 1][k] || 1 }}/>
            <text x={c} y={y + hm / 2 - 3} textAnchor="middle" className="gx-gros">{m.ecrit}</text>
            <text x={c} y={y + hm / 2 + 16} textAnchor="middle" className="gx-dedans">{m.sous}</text>
          </g>); })}
      </svg>) : null}</Zone>
  );
}

// ── LA PILE COUCHÉE : une ligne = 100 %, ses morceaux côte à côte (les transporteurs), la légende dessous. ──
export function Piles({ lignes, legende, attrs = null }) {
  const [sel, setSel] = React.useState('');
  return (
    <div {...(attrs || {})}>
      <Lecture texte={(() => { const [a, b] = sel.split('|'); const l = lignes.find((x) => x.k === a), p = l && l.parts.find((x) => x.k === b); return p ? `${l.nom} · ${p.nom} · ${p.ecrit}` : ''; })()}/>
      {lignes.map((l) => (
        <div key={l.k} className="gx-pile"><p className="gx-pile-nom"><span>{l.nom}</span><b>{l.ecrit}</b></p>
          <div className="gx-pile-barre">{l.parts.filter((p) => p.v > 0).map((p) => <span key={p.k} className={cx(sel && sel !== `${l.k}|${p.k}` && 'is-eteint')} style={{ flexGrow: p.v, background: p.couleur }} onClick={() => setSel((x) => (x === `${l.k}|${p.k}` ? '' : `${l.k}|${p.k}`))}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(`${l.k}|${p.k}`); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSel(''); }} data-v={String(p.v)}/>)}</div>
        </div>))}
      <Legende L={legende}/>
    </div>
  );
}

// ── LE PETIT DESSIN D'UNE LIGNE (72 × 28) : la forme du graphique, sans texte ; la valeur est écrite à côté. ──
export function Mini({ m }) {
  const L = 72, H = 28; let d = null;
  if (m && m.t === 'ligne' && m.v.length > 1) { const mx = Math.max(1, ...m.v), X = (i) => 1 + (i / (m.v.length - 1)) * (L - 2), Y = (v) => H - 2 - (v / mx) * (H - 4), p = m.v.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(''); d = <><path d={`${p}L${L - 1},${H}L1,${H}Z`} className="gx-mini-aire"/><path d={p} className="gx-mini-ligne"/></>; }
  else if (m && m.t === 'barres' && m.v.length) { const mx = Math.max(1, ...m.v), p = L / m.v.length, l = Math.max(1, p - (p > 4 ? 2 : p > 2.4 ? 1 : 0.4)); d = m.v.map((v, i) => <rect key={i * 1} x={i * p} width={l} y={H - Math.max(v > 0 ? 1.5 : 0, (v / mx) * (H - 1))} height={Math.max(v > 0 ? 1.5 : 0, (v / mx) * (H - 1))} rx={Math.min(1.5, l / 3)} style={{ fill: m.c ? m.c[i % m.c.length] : i === m.i ? 'var(--vrm-vif)' : 'var(--gx-doux)' }}/>); }
  else if (m && m.t === 'parts' && m.v.length) { const tot = m.v.reduce((s, x) => s + x.v, 0) || 1; let x = 0; d = m.v.map((q) => { const w = (q.v / tot) * L, r = <rect key={q.k} x={x} y={9} width={Math.max(0.5, w - 1.5)} height={10} rx="2" style={{ fill: q.couleur }}/>; x += w; return r; }); }
  else if (m && m.t === 'jauge') d = <><rect x="0" y="9" width={L} height="10" rx="2" style={{ fill: 'var(--gx-trait)' }}/><rect x="0" y="9" width={Math.max(1, Math.min(1, Math.max(0, m.v)) * L)} height="10" rx="2" style={{ fill: 'var(--vrm-vif)' }}/></>;
  return <svg className="gx-mini" viewBox={`0 0 ${L} ${H}`} width={L} height={H} aria-hidden="true">{d}</svg>;
}

// ── LA FIN DU MOIS : le vendu jusqu'à aujourd'hui (plein), la suite à ce rythme (tirets) et sa fourchette (voile), l'objectif (filet). ──
export function Projection({ pts, jours, bas, haut, centre, objectif, court, montant, noms, h = 236 }) {
  const [ref, w] = useLargeur(), m = { g: 52, d: 12, h: 18, b: 26 }, G = gradues(Math.max(haut, objectif || 0, 1) / 100), top = G[G.length - 1];
  const X = (j) => m.g + ((j - 1) / Math.max(1, jours - 1)) * (w - m.g - m.d), Y = (c) => m.h + (1 - c / 100 / top) * (h - m.h - m.b), n = pts.length, der = pts[n - 1] || { c: 0 };
  const [i, attrs] = useChoix(jours, (x) => Math.max(0, Math.min(jours - 1, Math.round(((x - m.g) / Math.max(1, w - m.g - m.d)) * (jours - 1)))));
  const t = i == null ? '' : i < n ? `${noms.jour(i + 1)} · ${montant(pts[i].c)}` : `${noms.jour(i + 1)} · ${montant(der.c + ((centre - der.c) * (i + 1 - n)) / Math.max(1, jours - n))}`;
  return (
    <div>
      <Lecture texte={t}/>
      <Zone h={h} ref={ref}>{w ? <svg width={w} height={h} role="img" aria-label={`${noms.centre} : ${montant(centre)}`} {...attrs} data-gx-projection={[bas, centre, haut].join(',')}>
        <AxeY G={G} y={(g) => Y(g * 100)} x0={m.g} x1={w - m.d} court={court}/>
        {[1, 8, 15, 22, jours].map((j) => <text key={j} x={X(j)} y={h - 7} textAnchor={j === 1 ? 'start' : j === jours ? 'end' : 'middle'} className="gx-axe" aria-hidden="true">{j}</text>)}
        <path d={`M${X(n)},${Y(der.c)}L${X(jours)},${Y(haut)}V${Y(bas)}Z`} className="gx-voile"/>
        <path d={`M${X(n)},${Y(der.c)}L${X(jours)},${Y(centre)}`} className="gx-ligne" strokeDasharray="5 6"/>
        {objectif ? <line x1={m.g} x2={w - m.d} y1={Y(objectif)} y2={Y(objectif)} className="gx-objectif"/> : null}
        <path d={pts.map((p, k) => `${k ? 'L' : 'M'}${X(k + 1).toFixed(1)},${Y(p.c).toFixed(1)}`).join('')} className="gx-ligne"/>
        <circle cx={X(n)} cy={Y(der.c)} r="5" className="gx-point"/><circle cx={X(jours)} cy={Y(centre)} r="5" className="gx-point"/>
        {i != null ? <line x1={X(i + 1)} x2={X(i + 1)} y1={m.h} y2={h - m.b} className="gx-viseur"/> : null}
      </svg> : null}</Zone>
      <Legende L={[{ k: 'd', nom: noms.deja, couleur: 'var(--vrm-vif)' }, { k: 'c', nom: noms.centre, couleur: 'var(--vrm-vif)', tirets: true }, ...(objectif ? [{ k: 'o', nom: noms.objectif, couleur: 'var(--gx-encre)' }] : [])]}/>
    </div>
  );
}
// ── DES ARTICLES : la photo, le titre entier, acheté → vendu, ce qu'il a rapporté (la barre dit la proportion). ──
export const Articles = ({ L, Photo }) => <ul className="gx-articles">{L.map((x) => <li key={x.k}>
  <span className="gx-art-photo">{x.photo ? <Photo src={x.photo} alt="" loading="lazy" decoding="async"/> : null}{x.num ? <i>{x.num}</i> : null}</span>
  <span className="gx-art-t"><span>{x.titre}</span><small>{x.sous}</small></span><span className="gx-art-v"><b>{x.val}</b><small>{x.marge}</small></span>
  <span className="gx-art-barre" aria-hidden="true"><i style={{ width: `${Math.max(1, Math.min(1, x.part) * 100)}%` }} data-perte={x.perte ? '' : undefined}/></span></li>)}</ul>;
// ── DES COMPTES CÔTE À CÔTE : une ligne par compte, une colonne par mesure, chaque barre à l'échelle de SA colonne. ──
export function Comparatif({ tetes, L }) {
  const mx = tetes.map((_, j) => Math.max(0, ...L.map((l) => l.v[j][0] || 0)));
  return <div className="gx-comparatif" role="table" style={{ '--gx-nc': tetes.length }}><div role="row" className="gx-comp-tete"><span role="columnheader"/>{tetes.map((t) => <span role="columnheader" key={t}>{t}</span>)}</div>
    {L.map((l) => <div role="row" key={l.k} className="gx-comp-ligne"><span role="rowheader">{l.nom}</span>{l.v.map(([v, t], j) => <span role="cell" key={tetes[j]} data-t={tetes[j]}><b>{t}</b><i aria-hidden="true"><u style={{ width: `${mx[j] > 0 && v > 0 ? Math.max(2, (v / mx[j]) * 100) : 0}%` }} data-max={v === mx[j] && v > 0 ? '' : undefined}/></i></span>)}</div>)}</div>;
}

// ── LE TABLEAU des mêmes valeurs. ──
export const Tableau = ({ table, remplit = false }) => <div className={cx('gx-table', remplit && 'is-remplit')}><table><thead><tr>{table.tetes.map((t) => <th key={t} scope="col">{t}</th>)}</tr></thead>
  <tbody>{table.lignes.map((l) => <tr key={l.k}>{l.c.map((c, k) => (k === 0 ? <th key={table.tetes[k]} scope="row">{c}</th> : <td key={table.tetes[k]}>{c}</td>))}</tr>)}</tbody></table></div>;

// ── LE CADRE D'UN GRAPHIQUE : son nom, SA valeur (et sa couverture en chiffres), le dessin. Rien d'autre : la phrase et les précisions sont
// derrière « ? », le tableau derrière sa grille (ou sous le dessin, à l'ordinateur, dans le grand cadre). ──
// (29 déc., v18-statsdesign) La couverture, puis SA période en étiquette : le même texte (« 391 ventes · 2026 »), la période posée à part
// pour qu'on la voie d'un coup d'œil ; le séparateur reste dans le texte (lu tel quel), seulement effacé à l'œil.
function Couv({ couv, periode }) {
  const c = String(couv), fin = periode && c.endsWith(periode) ? c.slice(0, c.length - periode.length).replace(/ · $/, '') : null;
  if (fin == null) return <span className="gx-couv">{c}</span>;
  return <span className="gx-couv">{fin}{fin ? <span className="gx-sep"> · </span> : null}<span className="gx-periode" data-gx-periode-tag="">{periode}</span></span>;
}
export function Cadre({ d, h = 220, grand = false, tableVue = false, agrandir = null, classe = '', attrs = null, sansVal = false, entre = null }) {
  const [plus, setPlus] = React.useState(''), [lu, setLu] = React.useState('');
  React.useEffect(() => { setPlus(''); setLu(''); }, [d.id]);
  const vide = d.etat !== 'lu', aide = (d.aide || []).filter(Boolean), table = !vide && d.table && d.table.lignes.length ? d.table : null, sous = table && tableVue;
  const bascule = (k) => setPlus((x) => (x === k ? '' : k));
  return (
    <section className={cx('gx-carte', grand && 'is-grand', classe)} data-gx={d.id} data-gx-etat={d.etat} aria-busy={d.etat === 'lecture' ? 'true' : undefined} {...(attrs || {})}>
      <header className="gx-entete">
        <h3 className="gx-nom" data-gx-titre="">{d.nom}</h3>
        <span className="gx-outils">
          {agrandir ? <button type="button" className="gx-outil" aria-label={tr('gx.agrandir', { n: d.nom })} onClick={agrandir} data-gx-agrandir=""><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></button> : null}
          {d.dates && !sansVal ? <button type="button" className="gx-outil" aria-haspopup="dialog" aria-label={tr('gx.dates.ouvrir', { n: d.nom })} onClick={d.dates} data-gx-dates=""><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></button> : null}
          {aide.length ? <button type="button" className="gx-outil" aria-expanded={plus === 'aide' ? 'true' : 'false'} aria-label={tr('gx.aide')} onClick={() => bascule('aide')} data-gx-aide="">?</button> : null}
          {table && !sous ? <button type="button" className="gx-outil" aria-expanded={plus === 'table' ? 'true' : 'false'} aria-label={tr('gx.voirChiffres')} onClick={() => bascule('table')} data-gx-table=""><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 10v9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg></button> : null}
        </span>
      </header>
      <p className="gx-val" aria-live="polite" data-gx-lecture={lu ? '1' : ''}>{lu ? <span className="gx-lu">{lu}</span> : <>{sansVal ? null : <b className={String(d.val || '').length > 13 ? 'is-long' : undefined}>{d.etat === 'lecture' ? '\u00a0' : d.val || '—'}</b>}{d.couv && !sansVal ? <Couv couv={d.couv} periode={d.periode}/> : null}</>}</p>
      {plus === 'aide' ? <div className="gx-aide" data-gx-aide-texte="">{aide.map((t) => <p key={t}>{t}</p>)}</div> : null}
      {d.choix || null}
      {entre}
      <LectureCtx.Provider value={setLu}>
        <div key={d.periode || '_'} className="gx-corps" style={vide && !h ? { display: 'none' } : { minHeight: vide ? Math.min(h, 260) : undefined }}>{d.etat === 'lu' ? d.corps(h) : d.etat === 'passu' && h ? <div className="gx-vide" data-gx-case-vide="" style={{ height: Math.min(h, 260) }}><i/><i/><i/><i/><span>{aide[0] || ''}</span></div> : null}</div>
      </LectureCtx.Provider>
      {d.geste ? <div className="gx-geste">{d.geste}</div> : null}
      {sous || (table && plus === 'table') ? <Tableau table={table} remplit={sous}/> : null}
    </section>
  );
}
