// ════════════════════════════════════════════════════════════════════════════
//  LES PIÈCES DES GRAPHIQUES (26 déc. 2026) — SVG et HTML maison, aucune librairie, aucun calcul (src/graphes/calculs.js).
//  Chaque pièce : sa hauteur est réservée avant la mesure de sa largeur (rien ne saute) ; toucher, survol ou flèches ⇒ la valeur
//  dans une ligne à hauteur fixe au-dessus du dessin ; textes ≥ 12 px, à l'encre (jamais dans la couleur d'une série) ; un filet
//  pour les axes. Couleurs : `--vrm-vif` pour une série seule, `--gx-1…6` pour les sites et les comptes, gris pour « l'année d'avant ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { gradues } from './calculs.js';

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
function useChoix(n, indexDe) {
  const [i, setI] = React.useState(null);
  React.useEffect(() => { setI(null); }, [n]);
  const pose = (e) => { const r = e.currentTarget.getBoundingClientRect(); const k = indexDe(e.clientX - r.left, e.clientY - r.top); setI(k == null || k < 0 || k >= n ? null : k); };
  return [i, { tabIndex: 0, onPointerDown: pose, onPointerMove: (e) => { if (e.pointerType === 'mouse') pose(e); }, onPointerLeave: (e) => { if (e.pointerType === 'mouse') setI(null); }, onBlur: () => setI(null),
    onKeyDown: (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); setI((k) => (k == null ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, k + d)))); } else if (e.key === 'Escape') setI(null); } }];
}
// La valeur touchée se lit dans l'en-tête du graphique (à la place de son grand chiffre, même hauteur) : rien ne bouge, rien ne se superpose.
export const LectureCtx = React.createContext(null);
export function Lecture({ texte }) { const dire = React.useContext(LectureCtx); React.useEffect(() => { if (dire) dire(texte || ''); }, [texte, dire]); return null; }
export const Legende = ({ L }) => <ul className="gx-legende">{L.map((x) => <li key={x.k}><i className={cx('gx-carre', x.tirets && 'is-tirets')} style={{ '--gx-c': x.couleur }} aria-hidden="true"/><span>{x.nom}</span></li>)}</ul>;
const Zone = React.forwardRef(function Zone({ h, children }, ref) { return <div className="gx-zone" ref={ref} style={{ height: h }}>{children}</div>; });
// Un rectangle au bout arrondi (en haut, ou à droite), posé sur la ligne de base.
const barreV = (x, y, w, h, r = 3) => { const q = Math.min(r, w / 2, h); return h <= 0 ? '' : `M${x},${y + h}V${y + q}Q${x},${y} ${x + q},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y + h}Z`; };

function AxeY({ G, y, x0, x1, court }) {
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
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--vrm-vif)" stopOpacity=".34"/><stop offset="1" stopColor="var(--vrm-vif)" stopOpacity="0"/></linearGradient></defs>
          <AxeY G={G} y={Y} x0={g.g} x1={w - g.d} court={court}/>
          {rep.map((r) => <text key={r.k} x={Math.max(g.g, Math.min(w - g.d, X(r.k)))} y={h - 7} textAnchor={r.k === 0 ? 'start' : r.k >= N - 1 ? 'end' : 'middle'} className="gx-axe" aria-hidden="true">{r.t}</text>)}
          {P.length ? <path d={`${ligne(P)}L${X(fin)},${Y(0)}L${X(0)},${Y(0)}Z`} fill={`url(#${id})`}/> : null}
          {Q.length ? <path d={ligne(Q)} className="gx-ligne-avant"/> : null}
          {P.length ? <path d={ligne(P)} className="gx-ligne"/> : null}
          {P.length ? <circle cx={X(fin)} cy={Y(P[fin].c / 100)} r="5" className="gx-point"/> : null}
          {p ? <g><line x1={X(i)} x2={X(i)} y1={g.h} y2={h - g.b} className="gx-viseur"/><circle cx={X(i)} cy={Y(p.c / 100)} r="5" className="gx-point"/></g> : null}
        </svg>) : null}</Zone>
      {Q.length ? <Legende L={[{ k: 'c', nom: nomSerie, couleur: 'var(--vrm-vif)' }, { k: 'a', nom: nomAvant, couleur: 'var(--gx-avant)', tirets: true }]}/> : null}
    </div>
  );
}

// ── DES COLONNES : une ou deux par groupe (l'année d'avant en gris derrière, la nôtre devant), ou empilées par site. ──
// groupes : [{ k, lib, barres: [{ v, couleur, creux }] | piles: [[{ v, couleur }…]…], ecrit }] ; `lire(g)` : la phrase touchée.
export function Colonnes({ groupes, court, lire, aria, h: h0 = 230, legende = null, libs = null, axeEntier = false, attrs: extra = null }) {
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
  return (
    <div>
      <Lecture texte={sel ? lire(sel) : ''}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} {...(extra || {})}>
          {groupes.some((g) => g.barres.some((b) => b.hachure)) ? <defs><pattern id={idH} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" style={{ fill: 'var(--gx-doux)' }}/><rect width="2.5" height="6" style={{ fill: 'var(--gx-carte)' }}/></pattern></defs> : null}
          <AxeY G={G} y={Y} x0={m.g} x1={w - m.d} court={court}/>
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
                {g.ecrit ? <text x={m.g + pas * (k + 0.5)} y={Math.max(13, Y(Math.max(...g.barres.map(tot))) - 7)} textAnchor="middle" className="gx-valeur">{g.ecrit}</text> : null}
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
        <span className="gx-anneau-centre" aria-hidden="true"><b>{s ? `${s.pct}\u00a0%` : centre}</b><span>{s ? s.nom : sousCentre}</span></span>
      </div>
      <ul className="gx-parts">{parts.map((p) => (
        <li key={p.k} className={cx(sel && sel !== p.k && 'is-eteint')} onClick={() => bascule(p.k)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(p.k); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSel(''); }}>
          <i className="gx-carre" style={{ '--gx-c': p.couleur }} aria-hidden="true"/><span className="gx-parts-nom" title={p.nom}>{p.nom}</span><b>{valeurDe(p)}</b><span className="gx-parts-pct">{p.pct}&nbsp;%</span>
        </li>))}
      </ul>
    </div>
  );
}

// ── LA GRILLE DE CHALEUR : une seule teinte, plus c'est vif plus c'est fort. `cases[ligne][colonne]` : { v, lire } | null (rien à dire). ──
export function Grille({ lignes, colonnes, cases, aria, hCase = 30, attrs: extra = null }) {
  const [ref, w] = useLargeur();
  const nl = lignes.length, nc = colonnes.length, gauche = 46, haut = 22;
  const [i, attrs] = useChoix(nl * nc, (x, y) => { const c = Math.floor((x - gauche) / ((w - gauche) / nc)), l = Math.floor((y - haut) / hCase); return c < 0 || l < 0 || c >= nc || l >= nl ? null : l * nc + c; });
  const max = Math.max(0, ...cases.flat().map((c) => (c ? c.v : 0))), h = haut + nl * hCase, pas = w ? (w - gauche) / nc : 0;
  const s = i == null ? null : cases[Math.floor(i / nc)][i % nc];
  const saute = Math.max(1, Math.ceil(Math.max(...colonnes.map((c) => String(c).length)) * 7.2 / Math.max(1, pas)));
  return (
    <div>
      <Lecture texte={s ? s.lire : ''}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} {...(extra || {})}>
          {colonnes.map((c, k) => (k % saute === 0 ? <text key={c + '-' + k * 1} x={gauche + pas * (k + 0.5)} y={14} textAnchor="middle" className="gx-axe" aria-hidden="true">{c}</text> : null))}
          {lignes.map((l, r) => <g key={l}>
            <text x={0} y={haut + hCase * (r + 0.5) + 4} className="gx-axe" aria-hidden="true">{l}</text>
            {cases[r].map((c, k) => <rect key={colonnes[k] + '-' + k * 1} x={gauche + pas * k + 1.5} y={haut + hCase * r + 1.5} width={Math.max(1, pas - 3)} height={hCase - 3} rx="3"
              className={cx('gx-case', !c && 'is-vide', i === r * nc + k && c && 'is-choisi')} style={c && c.v > 0 ? { fillOpacity: (0.16 + 0.84 * (c.v / max)).toFixed(3) } : undefined} data-v={c ? String(c.v) : ''}/>)}
          </g>)}
        </svg>) : null}</Zone>
      <div className="gx-echelle" aria-hidden="true"><span>{tr('gx.moins')}</span><i/><span>{tr('gx.plus')}</span></div>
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
      <Lecture texte={s ? `${s.nom} · ${s.total ? '' : '−'}${montant(s.v)}` : ''}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} data-gx-cascade={etapes.map((e) => e.v).join(',')}>
          <line x1={m.g} x2={w - m.d} y1={Y(0)} y2={Y(0)} className="gx-trait is-base"/>
          {P.map((p, k) => { const x = m.g + pas * k + (pas - lar) / 2, y = Y(p.haut), hh = Math.max(2, Y(p.bas) - y); return (
            <g key={p.k} className={cx('gx-groupe', i != null && i !== k && 'is-eteint')}>
              <rect x={x} y={y} width={lar} height={hh} rx="3" style={{ fill: p.couleur }}/>
              {k < n - 1 ? <line x1={x + lar} x2={x + pas} y1={Y(p.fin)} y2={Y(p.fin)} className="gx-lien"/> : null}
              <text x={x + lar / 2} y={y - 8} textAnchor="middle" className="gx-valeur">{p.total ? '' : '−'}{court(p.v / 100)}</text>
              <text x={x + lar / 2} y={h - 22} textAnchor="middle" className="gx-axe is-fort">{p.lib}</text>
              {p.part ? <text x={x + lar / 2} y={h - 6} textAnchor="middle" className="gx-axe">{p.part}</text> : null}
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

// ── LA MOSAÏQUE : une tuile par marque, sa surface = ses ventes ; toucher une tuile dit tout. ──
// L'algorithme « squarified » (Bruls, Huizing, van Wijk) : des tuiles aussi carrées que possible, la plus grande en premier.
export function mosaique(L, w, h) {
  const tot = L.reduce((s, x) => s + x.v, 0); if (!(tot > 0) || !(w > 0)) return [];
  const T = L.filter((x) => x.v > 0).map((x) => ({ x, a: (x.v / tot) * w * h })), out = [];
  let X = 0, Y = 0, W = w, H = h, i = 0;
  const pire = (R, c) => { const s = R.reduce((t, r) => t + r.a, 0); return Math.max(...R.map((r) => Math.max((c * c * r.a) / (s * s), (s * s) / (c * c * r.a)))); };
  while (i < T.length) {
    const c = Math.min(W, H); let R = [T[i]]; i += 1;
    while (i < T.length && pire([...R, T[i]], c) <= pire(R, c)) { R.push(T[i]); i += 1; }
    const s = R.reduce((t, r) => t + r.a, 0), e = s / c; let d = 0;
    for (const r of R) { const l = r.a / e; out.push(W >= H ? { p: r.x, x: X, y: Y + d, w: e, h: l } : { p: r.x, x: X + d, y: Y, w: l, h: e }); d += l; }
    if (W >= H) { X += e; W -= e; } else { Y += e; H -= e; }
  }
  return out;
}
const tient = (t) => t.w > t.p.nom.length * 7.6 + 16 && t.h > 26;
const deboutTient = (t) => t.h > (t.p.nom.length + t.p.ecrit.length + 1) * 7.8 + 16 && t.w > 28;
const nomme = (t) => tient(t) || deboutTient(t);
export function Mosaique({ L, aria, lire, h = 226, attrs: extra = null }) {
  const [ref, w] = useLargeur(); const T = mosaique(L, w, h);
  const [i, attrs] = useChoix(T.length, (x, y) => T.findIndex((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h));
  return (
    <div>
      <Lecture texte={i == null || !T[i] ? '' : lire(T[i].p)}/>
      <Zone h={h} ref={ref}>{w ? (
        <svg width={w} height={h} role="img" aria-label={aria} {...attrs} {...(extra || {})}>
          {T.map((t, k) => { const nom = t.p.nom, debout = !tient(t) && deboutTient(t), dit = tient(t), gros = t.w > nom.length * 10 + 20 && t.h > 74; return (
            <g key={t.p.k} className={cx('gx-groupe', i != null && i !== k && 'is-eteint')} data-ton={t.p.ton || 'n'} data-gx-tuile={t.p.k} data-v={String(t.p.v)}>
              <rect x={t.x + 1} y={t.y + 1} width={Math.max(1, t.w - 2)} height={Math.max(1, t.h - 2)} rx="4" style={{ fill: t.p.couleur }}/>
              {dit ? <text x={t.x + 11} y={t.y + (gros ? 26 : 20)} className={gros ? 'gx-tuile-gros' : 'gx-tuile'}>{nom}</text> : null}
              {debout ? <text transform={`translate(${t.x + 21} ${t.y + 11}) rotate(90)`} dy="4" className="gx-tuile">{nom} <tspan className="gx-tuile-n">{t.p.ecrit}</tspan></text> : null}
              {!debout && (dit ? t.h > 46 : t.h > 24 && t.w > 36) ? <text x={t.x + 11} y={t.y + (!dit ? 20 : gros ? 46 : 37)} className="gx-tuile-n">{t.p.ecrit}</text> : null}
            </g>); })}
        </svg>) : null}</Zone>
      {/* Un nom qui ne tient pas dans sa tuile est dit dessous, avec sa couleur : jamais une tuile muette, jamais un mot coupé. */}
      {T.some((t) => !nomme(t)) ? <Legende L={T.filter((t) => !nomme(t)).map((t) => ({ k: t.p.k, nom: t.p.nom, couleur: t.p.couleur }))}/> : null}
    </div>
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

// ── LE CALENDRIER : une case par jour, une colonne par semaine ; au téléphone deux moitiés d'année l'une sous l'autre (des cases qu'on voit). ──
export function Calendrier({ R, lire, moisCourt, aria, h = 0 }) {
  const [ref, w] = useLargeur();
  const deux = w > 0 && w < 560, moitie = deux ? new Date(R.annee, 6, 1).getTime() : Infinity, haut = 20;
  const blocs = (deux ? [R.jours.filter((j) => j.de < moitie), R.jours.filter((j) => j.de >= moitie)] : [R.jours]).map((L) => { const dec = (new Date(L[0].de).getDay() + 6) % 7; return { L, dec, sem: Math.ceil((L.length + dec) / 7) }; });
  const pas = w ? w / Math.max(...blocs.map((b) => b.sem)) : 0, hc = deux ? Math.max(8, pas) : Math.max(pas, Math.min(46, ((h || 0) - haut) / 7)), hb = haut + 7 * hc + (deux ? 14 : 0), H = w ? hb * blocs.length : h || 200;
  const [i, attrs] = useChoix(R.jours.length, (x, y) => { const q = Math.floor(y / hb), b = blocs[q]; if (!b) return null; const l = Math.floor((y - q * hb - haut) / hc), k = Math.floor(x / pas) * 7 + l - b.dec; return l < 0 || l > 6 || k < 0 || k >= b.L.length ? null : k + (q ? blocs[0].L.length : 0); });
  const s = i == null ? null : R.jours[i];
  return (
    <div>
      <Lecture texte={s && !s.futur && !(s.avant && !s.n) ? lire(s) : ''}/>
      <Zone h={H} ref={ref}>{w ? <svg width={w} height={H} role="img" aria-label={aria} {...attrs} data-gx-calendrier={String(R.c)}>
        {blocs.map((b, q) => <g key={b.L[0].de} transform={`translate(0 ${q * hb})`}>
          {b.L.map((j, k) => { const d = new Date(j.de), col = Math.floor((k + b.dec) / 7), lig = (k + b.dec) % 7, tot = k + (q ? blocs[0].L.length : 0), rien = j.futur || (j.avant && !j.n); return <React.Fragment key={j.de}>
            {d.getDate() === 1 && (pas * 4.3 > 30) ? <text x={Math.min(w - 26, col * pas)} y={12} className="gx-axe" aria-hidden="true">{moisCourt(d.getMonth())}</text> : null}
            <rect x={col * pas + 1} y={haut + lig * hc + 1} width={Math.max(1, pas - 2)} height={hc - 2} rx="2" className={cx('gx-case', rien && 'is-vide', i === tot && !rien && 'is-choisi')} style={j.c > 0 ? { fillOpacity: (0.22 + 0.78 * Math.sqrt(j.c / R.max)).toFixed(3) } : undefined} data-v={String(j.c)}/></React.Fragment>; })}
        </g>)}
      </svg> : null}</Zone>
    </div>
  );
}

// ── LE PETIT DESSIN D'UNE LIGNE (72 × 28) : la forme du graphique, sans texte ; la valeur est écrite à côté. ──
export function Mini({ m }) {
  const L = 72, H = 28; let d = null;
  if (m && m.t === 'ligne' && m.v.length > 1) { const mx = Math.max(1, ...m.v), X = (i) => 1 + (i / (m.v.length - 1)) * (L - 2), Y = (v) => H - 2 - (v / mx) * (H - 4), p = m.v.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(''); d = <><path d={`${p}L${L - 1},${H}L1,${H}Z`} className="gx-mini-aire"/><path d={p} className="gx-mini-ligne"/></>; }
  else if (m && m.t === 'barres' && m.v.length) { const mx = Math.max(1, ...m.v), p = L / m.v.length, l = Math.max(1, p - (p > 4 ? 2 : p > 2.4 ? 1 : 0.4)); d = m.v.map((v, i) => <rect key={i * 1} x={i * p} width={l} y={H - Math.max(v > 0 ? 1.5 : 0, (v / mx) * (H - 1))} height={Math.max(v > 0 ? 1.5 : 0, (v / mx) * (H - 1))} rx={Math.min(1.5, l / 3)} style={{ fill: m.c ? m.c[i % m.c.length] : i === m.i ? 'var(--vrm-vif)' : 'var(--gx-doux)' }}/>); }
  else if (m && m.t === 'parts' && m.v.length) { const tot = m.v.reduce((s, x) => s + x.v, 0) || 1; let x = 0; d = m.v.map((q) => { const w = (q.v / tot) * L, r = <rect key={q.k} x={x} y={9} width={Math.max(0.5, w - 1.5)} height={10} rx="2" style={{ fill: q.couleur }}/>; x += w; return r; }); }
  else if (m && m.t === 'grille' && m.v.length) { const nl = m.v.length, nc = m.v[0].length, mx = Math.max(1, ...m.v.flat()), a = L / nc, b = H / nl; d = m.v.flatMap((r, i) => r.map((v, k) => <rect key={i * nc + k} x={k * a} y={i * b} width={Math.max(0.6, a - (a > 3 ? 1 : 0.4))} height={Math.max(0.6, b - (b > 3 ? 1 : 0.4))} style={{ fill: 'var(--vrm-vif)', fillOpacity: (0.1 + 0.9 * (v / mx)).toFixed(2) }}/>)); }
  else if (m && m.t === 'jauge') d = <><rect x="0" y="9" width={L} height="10" rx="2" style={{ fill: 'var(--gx-trait)' }}/><rect x="0" y="9" width={Math.max(1, Math.min(1, Math.max(0, m.v)) * L)} height="10" rx="2" style={{ fill: 'var(--vrm-vif)' }}/></>;
  return <svg className="gx-mini" viewBox={`0 0 ${L} ${H}`} width={L} height={H} aria-hidden="true">{d}</svg>;
}

// ── LA FIN DU MOIS : le vendu jusqu'à aujourd'hui (plein), la suite à ce rythme (tirets) et sa fourchette (voile), l'objectif (filet). ──
export function Projection({ pts, jours, bas, haut, centre, objectif, court, montant, noms, h = 236 }) {
  const [ref, w] = useLargeur(), m = { g: 52, d: 12, h: 18, b: 26 }, G = gradues(Math.max(haut, objectif || 0, 1) / 100), top = G[G.length - 1];
  const X = (j) => m.g + ((j - 1) / Math.max(1, jours - 1)) * (w - m.g - m.d), Y = (c) => m.h + (1 - c / 100 / top) * (h - m.h - m.b), n = pts.length, der = pts[n - 1] || { c: 0 };
  const [i, attrs] = useChoix(jours, (x) => Math.max(0, Math.min(jours - 1, Math.round(((x - m.g) / Math.max(1, w - m.g - m.d)) * (jours - 1)))));
  const t = i == null ? '' : i < n ? `${noms.jour(i + 1)} · ${montant(pts[i].c)}` : `${noms.jour(i + 1)} · ≈ ${montant(der.c + ((centre - der.c) * (i + 1 - n)) / Math.max(1, jours - n))}`;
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
export function Cadre({ d, h = 220, grand = false, tableVue = false, agrandir = null, classe = '', attrs = null }) {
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
          {aide.length ? <button type="button" className="gx-outil" aria-expanded={plus === 'aide' ? 'true' : 'false'} aria-label={tr('gx.aide')} onClick={() => bascule('aide')} data-gx-aide="">?</button> : null}
          {table && !sous ? <button type="button" className="gx-outil" aria-expanded={plus === 'table' ? 'true' : 'false'} aria-label={tr('gx.voirChiffres')} onClick={() => bascule('table')} data-gx-table=""><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 10v9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg></button> : null}
        </span>
      </header>
      <p className="gx-val" aria-live="polite" data-gx-lecture={lu ? '1' : ''}>{lu ? <span className="gx-lu">{lu}</span> : <><b className={String(d.val || '').length > 13 ? 'is-long' : undefined}>{d.etat === 'lecture' ? '\u00a0' : d.val || '—'}</b>{d.couv ? <span className="gx-couv">{d.couv}</span> : null}</>}</p>
      {plus === 'aide' ? <div className="gx-aide" data-gx-aide-texte="">{aide.map((t) => <p key={t}>{t}</p>)}</div> : null}
      {d.choix || null}
      <LectureCtx.Provider value={setLu}>
        <div className="gx-corps" style={{ minHeight: vide ? Math.min(h, 260) : undefined }}>{d.etat === 'lu' ? d.corps(h) : null}</div>
      </LectureCtx.Provider>
      {d.geste ? <div className="gx-geste">{d.geste}</div> : null}
      {sous || (table && plus === 'table') ? <Tableau table={table} remplit={sous}/> : null}
    </section>
  );
}
