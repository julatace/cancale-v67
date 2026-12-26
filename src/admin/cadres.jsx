// ── src/admin/cadres.jsx — LES PIÈCES DE L'ADMINISTRATION REFAITE (26 déc. 2026) ─────────────────────────────────────────
// Julien : « que des statistiques, que des graphiques, que des données, pas beaucoup de phrases », « sobre, minimaliste ».
// Un CADRE = un nom court, SA valeur, son dessin ; l'explication est derrière « ? ». Dessins maison (SVG et HTML), une seule couleur
// vive (`--vrm-vif`), aucune librairie, aucun calcul ici. Trois états (§5) : `undefined` en lecture · `null` « — » · la valeur.
// Toucher, survol ou flèches ⇒ la valeur du point se lit à la place du grand nombre : rien ne bouge, rien ne se superpose.
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import './cadres.css';

const Lecture = React.createContext(null);
const cx = (...a) => a.filter(Boolean).join(' ');
// Le mur : ses cadres se rangent sur six colonnes dès que SA largeur le permet (3 et 3, 4 et 2, 2 et 2 et 2), l'un sous l'autre sinon.
export const Mur = ({ children, attrs = null }) => <div className="ad-mur-boite"><div className="ad-mur" {...(attrs || {})}>{children}</div></div>;

export function Cadre({ titre, valeur, couv = '', aide = null, taille = 1, outil = null, children, attrs = null }) {
  const [ouvert, poser] = React.useState(false);
  const [lu, poserLu] = React.useState('');
  const aAide = Array.isArray(aide) ? aide.filter(Boolean) : aide ? [aide] : [];
  return (
    <section className={cx('ad-cadre', taille === 2 && 'is-large', taille === 'petit' && 'is-petit', taille === 'plein' && 'is-plein')} {...(attrs || {})}>
      <header className="ad-tete">
        <h3 className="ad-nom">{titre}</h3>
        {outil}
        {aAide.length ? <button type="button" className="ad-aide-bouton" aria-expanded={ouvert} aria-label={tr('ad.aide', { nom: String(titre || '') })} data-ad-aide="" onClick={() => poser((v) => !v)}>?</button> : null}
      </header>
      {valeur !== undefined || couv || lu ? (
        <p className="ad-valeur" aria-live="polite">{lu ? <span className="ad-lu">{lu}</span> : <><b>{valeur == null ? '—' : valeur}</b>{couv ? <span className="ad-couv">{couv}</span> : null}</>}</p>
      ) : null}
      {ouvert ? <div className="ad-aide" data-ad-aide-texte="">{aAide.map((t, k) => <p key={k * 1}>{t}</p>)}</div> : null}
      <Lecture.Provider value={poserLu}><div className="ad-corps">{children}</div></Lecture.Provider>
    </section>
  );
}

// UNE RANGÉE DE CHIFFRES dans un cadre : [{ cle, libelle, valeur, sous, fort, attrs }].
export function Chiffres({ cases, attrs = null }) {
  return (
    <div className="ad-chiffres" data-n={cases.length} data-impair={cases.length % 2 ? '1' : undefined} style={{ '--ad-n': cases.length, '--ad-n2': cases.length > 4 ? Math.ceil(cases.length / 2) : cases.length }} {...(attrs || {})}>
      {cases.map((c) => (
        <div key={c.cle} className={cx('ad-chiffre', c.fort && 'is-fort')} aria-busy={c.valeur === undefined ? 'true' : undefined} {...(c.attrs || {})}>
          <span className="ad-chiffre-l">{c.libelle}</span>
          <b className="ad-chiffre-v">{c.valeur === undefined ? <i className="ad-os" aria-hidden="true"/> : c.valeur == null ? '—' : c.valeur}</b>
          {c.sous ? <span className="ad-chiffre-s">{c.sous}</span> : null}
        </div>
      ))}
    </div>
  );
}

function useLargeur() {
  const ref = React.useRef(null); const [w, setW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const lire = () => { const x = Math.floor(el.clientWidth); if (x > 0) setW((v) => (v === x ? v : x)); };
    lire(); if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', lire); return () => window.removeEventListener('resize', lire); }
    const ro = new ResizeObserver(lire); ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w];
}
const gradues = (max) => { const m = Math.max(1, max), p = 10 ** Math.floor(Math.log10(m)); const pas = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => m / k <= 3) || p * 10; const G = []; for (let v = 0; v < m + pas; v += pas) { G.push(v); if (v >= m) break; } return G; };
const court = (v) => (v >= 10000 ? nombre(Math.round(v / 1000)) + 'k' : v >= 1000 ? nombre(Math.round(v / 100) / 10) + 'k' : nombre(v));
function usePoint(L, dire) {
  const [i, poser] = React.useState(null);
  const annoncer = React.useContext(Lecture);
  const n = L.length;
  const choisir = (k) => { const v = k == null || k < 0 || k >= n ? null : k; poser(v); if (annoncer) annoncer(v == null ? '' : dire(L[v])); };
  const depuis = (e) => { const r = e.currentTarget.getBoundingClientRect(); choisir(Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left - 40) / Math.max(1, r.width - 40)) * n)))); };
  return [i, { tabIndex: 0, onPointerDown: depuis, onPointerMove: (e) => { if (e.pointerType === 'mouse') depuis(e); }, onPointerLeave: () => choisir(null), onBlur: () => choisir(null),
    onKeyDown: (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); choisir(i == null ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, i + d))); } } }];
}

// UNE SÉRIE DANS LE TEMPS. `forme` : « aire » (un niveau : abonnés, revenu) ou « colonnes » (un nombre par jour ou par mois).
// serie : [{ cle, n }] ; un `n` null = pas mesuré (un trou, jamais un zéro).
export function Serie({ serie, etiquette = (x) => x.cle, format = (v) => nombre(v), forme = 'colonnes', titre = '', h = 168, attrs = null }) {
  const L = Array.isArray(serie) ? serie : [];
  const [ref, w] = useLargeur();
  const [i, gestes] = usePoint(L, (x) => etiquette(x) + ' · ' + (x.n == null ? '—' : format(x.n)));
  const G = gradues(Math.max(0, ...L.map((x) => Number(x.n) || 0))), haut = G[G.length - 1], b = 22, t = 8, g = 40;
  const Y = (v) => t + (1 - v / haut) * (h - t - b), pas = L.length ? (w - g) / L.length : 0, X = (k) => g + pas * (k + 0.5);
  const P = L.map((x, k) => ({ x, k })).filter((p) => p.x.n != null);
  const id = React.useId().replace(/:/g, '');
  const tous = Math.max(1, Math.ceil(58 / Math.max(1, pas)));
  const ligne = P.map((p, k) => `${k ? 'L' : 'M'}${X(p.k).toFixed(1)},${Y(p.x.n).toFixed(1)}`).join('');
  return (
    <div className="ad-serie" ref={ref} style={{ height: h }} {...(attrs || {})}>
      {w && L.length ? (
        <svg width={w} height={h} role="img" aria-label={titre} {...gestes}>
          {G.map((v) => <g key={v} aria-hidden="true"><line x1={g} x2={w} y1={Y(v)} y2={Y(v)} className="ad-filet"/><text x={g - 8} y={Y(v) + 4} textAnchor="end" className="ad-axe">{court(v)}</text></g>)}
          {forme === 'aire' && P.length ? (<>
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--vrm-vif)" stopOpacity=".28"/><stop offset="1" stopColor="var(--vrm-vif)" stopOpacity="0"/></linearGradient></defs>
            {P.length > 1 ? <path d={`${ligne}L${X(P[P.length - 1].k)},${Y(0)}L${X(P[0].k)},${Y(0)}Z`} fill={`url(#${id})`}/> : null}
            <path d={ligne} className="ad-ligne"/>
            <circle cx={X(i != null && L[i].n != null ? i : P[P.length - 1].k)} cy={Y(i != null && L[i].n != null ? L[i].n : P[P.length - 1].x.n)} r="4.5" className="ad-point"/>
          </>) : P.map(({ x, k }) => { const l = Math.max(2, Math.min(28, pas * 0.68)), hh = x.n > 0 ? Math.max(2, Y(0) - Y(x.n)) : 0;
            return hh ? <rect key={x.cle} x={X(k) - l / 2} y={Y(0) - hh} width={l} height={hh} rx={Math.min(2, l / 2)} className={cx('ad-colonne', i != null && i !== k && 'is-eteint')} data-n={x.n}/> : null; })}
          {L.map((x, k) => ((L.length - 1 - k) % tous === 0 && X(k) > g + 14 && (k === L.length - 1 || w - X(k) > 80) ? <text key={x.cle} x={Math.min(w, X(k) + (k === L.length - 1 ? pas / 2 : 0))} y={h - 4} textAnchor={k === L.length - 1 ? 'end' : 'middle'} className="ad-axe" aria-hidden="true">{etiquette(x)}</text> : null))}
        </svg>
      ) : null}
    </div>
  );
}

// DES BARRES COUCHÉES : le nom, la valeur, la piste dessous. [{ cle, libelle, n, valeur?, attrs? }]
export function BarresH({ lignes, attrs = null, vide = '', max: max0 = null, limite = 0 }) {
  const L = Array.isArray(lignes) ? lignes : [];
  const [tout, poser] = React.useState(false);
  if (!L.length) return <p className="ad-vide" {...(attrs || {})}>{vide || tr('adst.aucun')}</p>;
  const max = max0 || Math.max(1, ...L.map((l) => Number(l.n) || 0));
  const coupe = limite && L.length > limite + 1;
  return (<>
    <ul className="ad-barres" {...(attrs || {})}>
      {L.map((l, k) => (
        <li key={l.cle} className={k === 0 ? 'is-premier' : undefined} hidden={!!(coupe && !tout && k >= limite)} data-adst-barre={l.cle} data-n={l.n} {...(l.attrs || {})}>
          <span className="ad-barres-l" title={typeof l.libelle === 'string' ? l.libelle : undefined}>{l.libelle}</span>
          <b className="ad-barres-v">{l.valeur != null ? l.valeur : nombre(Number(l.n) || 0)}</b>
          <span className="ad-barres-p" aria-hidden="true"><i style={{ width: Math.max(Number(l.n) > 0 ? 1.5 : 0, Math.min(100, ((Number(l.n) || 0) / max) * 100)) + '%' }}/></span>
        </li>
      ))}
    </ul>
    {coupe ? <button type="button" className="ad-tout" aria-expanded={tout} onClick={() => poser((v) => !v)}>{tout ? tr('ad.moins') : tr('ad.tout', { n: L.length })}</button> : null}
  </>);
}

// DES LIGNES « nom … valeur » (un compte, un coût, un état).
export function Lignes({ lignes, attrs = null }) {
  return (
    <dl className="ad-lignes" {...(attrs || {})}>
      {lignes.map((l) => <div key={l.cle} className={l.total ? 'is-total' : undefined} {...(l.attrs || {})}><dt>{l.libelle}</dt><dd>{l.valeur == null || l.valeur === '' ? '—' : l.valeur}</dd></div>)}
    </dl>
  );
}

// UNE TABLE de chiffres : la première colonne à gauche, le reste aligné à droite ; elle défile dans SON cadre.
export function Table({ tetes, lignes, libelle, attrs = null, limite = 0 }) {
  const [tout, poser] = React.useState(false);
  const coupe = limite && lignes.length > limite + 1;
  return (<>
    <div className="ad-table" role="table" aria-label={libelle} {...(attrs || {})} style={{ '--ad-col': tetes.length - 1 }}>
      <div role="row" className="ad-table-tete">{tetes.map((t, k) => <span key={k * 1} role="columnheader">{t}</span>)}</div>
      {lignes.map((l, k) => <div role="row" key={l.cle} hidden={!!(coupe && !tout && k >= limite)} {...(l.attrs || {})}>{l.c.map((c, j) => <span key={j * 1} role="cell" title={j === 0 && l.titre ? l.titre : undefined}>{c}</span>)}</div>)}
    </div>
    {coupe ? <button type="button" className="ad-tout" aria-expanded={tout} onClick={() => poser((v) => !v)}>{tout ? tr('ad.moins') : tr('ad.tout', { n: lignes.length })}</button> : null}
  </>);
}

// UNE JAUGE : la part d'un plafond (0–100). Sans part, rien n'est dessiné.
export const Jauge = ({ part }) => (Number.isFinite(part) ? <span className="ad-jauge" aria-hidden="true"><i style={{ width: Math.max(part > 0 ? 1.5 : 0, Math.min(100, part)) + '%' }}/></span> : null);
