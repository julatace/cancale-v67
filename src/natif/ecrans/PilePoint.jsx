// ── LES COLIS D'UN POINT RELAIS (26 déc. 2026, refait le 31 déc.) ─────────────────────────────────────────────────────────────────
// Julien, 31 déc. : « quand il y en a plusieurs au même point, je veux qu'on voie une petite barre pour glisser et faire défiler les colis de
// gauche à droite, sans avoir besoin de marquer Retiré pour voir celui qui est derrière ». Plus de pile à dérouler : les colis sont côte à côte
// tout de suite (les cartes de l'ancien « En livraison », choisies par Julien : photo, transporteur, titre, prix, compte), un glissement passe au suivant (il s'arrête net sur chaque carte), le bord du suivant dépasse ; dessous, LA BARRE (sa part
// claire suit le doigt ; on peut aussi la tirer ou toucher un endroit) et « 2 / 5 ». Date limite la plus proche d'abord.
// DEUX GESTES NE PARTAGENT JAMAIS UNE SURFACE : à plusieurs, glisser fait défiler et rien d'autre, « Retiré » est le bouton de chaque carte
// (« Annuler » le rend). Un point qui a montré plusieurs colis garde ce bouton pour son dernier : le même glissement ne change pas de sens entre
// deux cartes. Un point à un seul colis : la carte seule, glisser à gauche = « Retiré » (décision du 27 déc.).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { parLimite } from '../../colis/gestesRetrait.js';

const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
// La carte montrée et la part du chemin (0..1), lues sur le défilement réel ; `places` : le bord gauche de chaque carte.
export const lireDefilement = ({ gauche, fin, places }) => {
  const n = places.length; if (n < 2 || !(fin > 0)) return { i: 0, part: 0 };
  const g = Math.min(fin, Math.max(0, gauche)); if (g >= fin - 2) return { i: n - 1, part: 1 };
  let i = 0; places.forEach((x, k) => { if (Math.abs(Math.min(x, fin) - g) < Math.abs(Math.min(places[i], fin) - g)) i = k; });
  return { i, part: g / fin };
};

// `rendre(item, { bouton })` : la carte. `limiteDe(item)` : sa date limite (AAAA-MM-JJ) ou ''.
export function PilePoint({ items, limiteDe, rendre, attrs = {} }) {
  const [i, setI] = React.useState(0);
  const rail = React.useRef(null), barre = React.useRef(null), tire = React.useRef(false), eteLot = React.useRef(false), image = React.useRef(0);
  const l = parLimite(items, limiteDe), n = l.length; if (n > 1) eteLot.current = true;
  const lire = () => { const r = rail.current; if (!r || !r.children.length) return; const x0 = r.children[0].offsetLeft;
    const d = lireDefilement({ gauche: r.scrollLeft, fin: r.scrollWidth - r.clientWidth, places: [...r.children].map((c) => c.offsetLeft - x0) });
    if (barre.current) barre.current.style.setProperty('--part', d.part.toFixed(4)); setI(d.i); };
  // Une mesure par image au plus ; un colis retiré (ou rendu) la refait : la barre et « 2 / 5 » disent toujours ce qui est à l'écran.
  const suivre = () => { if (image.current) return; image.current = requestAnimationFrame(() => { image.current = 0; lire(); }); };
  React.useLayoutEffect(() => { lire(); }, [n]);
  React.useEffect(() => { const r = rail.current; if (!r || typeof ResizeObserver !== 'function') return undefined; const o = new ResizeObserver(suivre); o.observe(r); return () => { o.disconnect(); if (image.current) cancelAnimationFrame(image.current); image.current = 0; }; }, [n > 1]);
  if (n < 2) return <div className="apt-pile" role="list" data-noswipe="1" {...attrs}>{l.map((x) => rendre(x, eteLot.current ? { bouton: true } : {}))}</div>;
  const vu = Math.min(i, n - 1);
  const aller = (k) => { const r = rail.current, c = r && r.children[Math.min(n - 1, Math.max(0, k))]; if (c) r.scrollTo({ left: c.offsetLeft - r.children[0].offsetLeft, behavior: calme() ? 'auto' : 'smooth' }); };
  // La barre se tire : la liste suit le doigt sans accroche, puis se pose sur la carte la plus proche au lever.
  const viser = (e) => { const r = rail.current, b = barre.current; if (!r || !b) return; const q = b.getBoundingClientRect(), w = Math.max(28, q.width / n); r.scrollLeft = Math.min(1, Math.max(0, (e.clientX - q.left - w / 2) / (q.width - w))) * (r.scrollWidth - r.clientWidth); };
  const lacher = () => { if (!tire.current) return; tire.current = false; const r = rail.current; if (!r) return; aller(vuDe());
    setTimeout(() => { if (!tire.current) r.classList.remove('est-tire'); }, calme() ? 0 : 420); };   // l'accroche ne revient qu'une fois posé : sinon la carte sautait
  const vuDe = () => { const r = rail.current; if (!r) return 0; const x0 = r.children[0].offsetLeft; return lireDefilement({ gauche: r.scrollLeft, fin: r.scrollWidth - r.clientWidth, places: [...r.children].map((c) => c.offsetLeft - x0) }).i; };
  const touche = (e) => { const k = { ArrowRight: vu + 1, ArrowLeft: vu - 1, Home: 0, End: n - 1 }[e.key]; if (k == null) return; e.preventDefault(); aller(k); };
  return (
    <div className="apt-empile est-ouvert" data-av-pile={String(n)} data-noswipe="1" {...attrs}>
      <div ref={rail} className="apt-deroule" role="list" onScroll={suivre}>{l.map((x) => rendre(x, { bouton: true }))}</div>
      <div className="apt-empile-pied">
        <div ref={barre} className="apt-glissiere" role="slider" tabIndex={0} aria-label={tr('atel.pile.n', { n })} aria-valuemin={1} aria-valuemax={n} aria-valuenow={vu + 1} aria-valuetext={tr('atel.pile.surN', { i: vu + 1, n })} data-av-glissiere=""
          style={{ '--n': n }} onKeyDown={touche} onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; tire.current = true; rail.current.classList.add('est-tire'); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} viser(e); }}
          onPointerMove={(e) => { if (tire.current) viser(e); }} onPointerUp={lacher} onPointerCancel={lacher}><i aria-hidden="true"/></div>
        <b className="apt-empile-n" aria-hidden="true" data-av-pile-position={`${vu + 1}/${n}`}>{vu + 1} / {n}</b>
      </div>
    </div>
  );
}
