// ── src/natif/GaleriePhotos.jsx — TOUTES les photos d'une annonce (23 déc. 2026, demande de Julien) ─────────────────────────────
// « Je veux qu'un gars qui publie une annonce sur VRM puisse voir toutes les photos de son annonce. »
// La fiche v4 ne montrait que la première photo. Ici : une bande qui se glisse (téléphone, points d'index), des vignettes à
// toucher (ordinateur), le compteur « 3/8 », et au toucher la visionneuse plein écran (portail, pincer pour zoomer, double toucher,
// glisser vers le bas pour fermer, ← / → / Échap au clavier, retour du téléphone par FermeAuRetour).
// Rien n'est inventé : les photos sont celles déjà captées (`photos[]` de l'annonce) ; une seule lue ⇒ « 1 photo lue » ; une
// photo qui ne charge pas (404) garde sa place, grise, avec l'icône image — jamais remplacée par une autre.
// Mouvement (5 règles, src/natif/mouvement-v5.css) : la visionneuse naît de la photo touchée (origine du toucher), 260 ms à
// l'entrée, 180 ms à la sortie, par le même chemin ; mouvement réduit ⇒ rien ne bouge.
import React from 'react';
import { createPortal } from 'react-dom';
import { verrouillerDefilement } from '../verrouDefilement.js';
import { VignetteV4 } from './v4.jsx';
import { origineDuToucher } from './origineToucher.js';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import { tr } from '../i18n/index.js';
import './galerie-photos.css';

const Z_VISIONNEUSE = 20000;   // = Z_CONFIRMATION d'App.jsx : au-dessus des feuilles
const POINTS_MAX = 10;         // au-delà, les points deviennent illisibles : le compteur seul

function surLeRetour(fermer) { return <FermeAuRetourUi fermer={fermer}/>; }

// ── La visionneuse plein écran ─────────────────────────────────────────────────────────────────────────────────────────────────
export function VisionneusePhotos({ photos = [], depart = 0, onFermer, attrs = null }) {
  const n = photos.length;
  const [i, setI] = React.useState(Math.min(Math.max(0, depart), Math.max(0, n - 1)));
  const [zoom, setZoom] = React.useState({ s: 1, x: 0, y: 0 });
  const [tire, setTire] = React.useState(0);             // glisser vers le bas (px), photo non zoomée
  const [sortie, setSortie] = React.useState(false);
  const origine = React.useRef(origineDuToucher());
  const bande = React.useRef(null);
  const doigts = React.useRef(new Map());
  const geste = React.useRef(null);
  const dernierToucher = React.useRef(0);

  const fermer = React.useCallback(() => {
    const reduit = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduit) { onFermer && onFermer(); return; }
    setSortie(true);
    setTimeout(() => onFermer && onFermer(), 180);
  }, [onFermer]);

  const aller = React.useCallback((k) => {
    const j = Math.min(n - 1, Math.max(0, k));
    setZoom({ s: 1, x: 0, y: 0 });
    const el = bande.current;
    if (el) el.scrollTo({ left: j * el.clientWidth, behavior: 'smooth' });
    setI(j);
  }, [n]);

  React.useLayoutEffect(() => { const el = bande.current; if (el) el.scrollLeft = i * el.clientWidth; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    // Phase de capture + arrêt : Échap et les flèches n'atteignent jamais la feuille du dessous (seule la couche du dessus se ferme).
    const k = (e) => {
      if (e.key === 'ArrowRight') aller(i + 1);
      else if (e.key === 'ArrowLeft') aller(i - 1);
      else if (e.key === 'Escape') fermer();
      else return;
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', k, true);
    const rendre = verrouillerDefilement(document.body);   // (30 déc.) le verrou COMPTÉ (src/verrouDefilement.js)
    return () => { window.removeEventListener('keydown', k, true); rendre(); };
  }, [i, aller, fermer]);

  const surDefile = () => { const el = bande.current; if (!el || !el.clientWidth || zoom.s > 1) return; const k = Math.round(el.scrollLeft / el.clientWidth); if (k !== i) setI(k); };

  // Pincer (deux doigts), déplacer une photo zoomée (un doigt), glisser vers le bas pour fermer (un doigt, non zoomée).
  const bas = (e) => {
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...doigts.current.values()];
    if (pts.length === 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      geste.current = { sorte: 'pince', d0: d, s0: zoom.s };
    } else if (pts.length === 1) {
      const t = Date.now();
      if (t - dernierToucher.current < 280) { setZoom((z) => (z.s > 1 ? { s: 1, x: 0, y: 0 } : { s: 2.5, x: 0, y: 0 })); geste.current = null; dernierToucher.current = 0; return; }
      dernierToucher.current = t;
      geste.current = { sorte: zoom.s > 1 ? 'pan' : 'tire', x0: e.clientX, y0: e.clientY, zx: zoom.x, zy: zoom.y, decide: false };
    }
  };
  const bouge = (e) => {
    if (!doigts.current.has(e.pointerId)) return;
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = geste.current; if (!g) return;
    if (g.sorte === 'pince') {
      const pts = [...doigts.current.values()]; if (pts.length < 2) return;
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const s = Math.min(4, Math.max(1, g.s0 * (d / g.d0)));
      setZoom((z) => (s === 1 ? { s: 1, x: 0, y: 0 } : { ...z, s }));
    } else if (g.sorte === 'pan') {
      setZoom((z) => ({ ...z, x: g.zx + (e.clientX - g.x0), y: g.zy + (e.clientY - g.y0) }));
    } else if (g.sorte === 'tire') {
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.decide && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) { g.decide = true; g.vertical = dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.2; }
      if (g.decide && g.vertical) setTire(Math.max(0, dy));
    }
  };
  const haut = (e) => {
    doigts.current.delete(e.pointerId);
    const g = geste.current;
    if (g && g.sorte === 'tire' && g.vertical) { if (tire > 110) fermer(); else setTire(0); }
    if (doigts.current.size === 0) geste.current = null;
    else if (g && g.sorte === 'pince') geste.current = null;
  };

  if (!n || typeof document === 'undefined') return null;
  const style = { zIndex: Z_VISIONNEUSE, ...(origine.current || {}), ...(tire ? { '--gp-tire': tire + 'px' } : {}) };
  return createPortal(
    <div className="gp-vis" role="dialog" aria-modal="true" aria-label={tr('galerie.visionneuse', { i: i + 1, n })}
      data-gp-sortie={sortie ? '1' : undefined} data-gp-tire={tire ? '1' : undefined} data-gp-zoom={zoom.s > 1 ? '1' : undefined} style={style} {...(attrs || {})}>
      {surLeRetour(fermer)}
      <div className="gp-vis-haut">
        <span className="gp-vis-compteur" data-gp-compteur={`${i + 1}/${n}`} aria-live="polite">{tr('galerie.compteur', { i: i + 1, n })}</span>
        <button type="button" className="gp-vis-fermer" onClick={fermer} aria-label={tr('verbe.fermer')} data-gp-fermer="">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
        </button>
      </div>
      <div className="gp-vis-bande" ref={bande} onScroll={surDefile} data-gp-bande="">
        {photos.map((s, k) => (
          <div key={s + k} className="gp-vis-page" onPointerDown={k === i ? bas : undefined} onPointerMove={k === i ? bouge : undefined}
            onPointerUp={k === i ? haut : undefined} onPointerCancel={k === i ? haut : undefined}>
            <div className="gp-vis-cadre" style={k === i ? { transform: `translate3d(${zoom.x}px, ${zoom.y}px, 0) scale(${zoom.s})` } : undefined}>
              {Math.abs(k - i) <= 1 ? <VignetteV4 src={s} taille={0} attrs={{ 'data-gp-vis-photo': String(k) }}/> : <span className="n-v4-vig n-v4-vig-plein" data-v4-vig="attente"/>}
            </div>
          </div>
        ))}
      </div>
      {n > 1 ? <>
        <button type="button" className="gp-vis-fleche gp-vis-prec" onClick={() => aller(i - 1)} disabled={i === 0} aria-label={tr('galerie.precedente')}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <button type="button" className="gp-vis-fleche gp-vis-suiv" onClick={() => aller(i + 1)} disabled={i === n - 1} aria-label={tr('galerie.suivante')}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </> : null}
    </div>,
    document.body,
  );
}

// ── La galerie dans la fiche ───────────────────────────────────────────────────────────────────────────────────────────────────
// `ordi` : vignettes à toucher sous la grande photo ; sinon bande qui se glisse + points. `attrs` sur le conteneur (les bancs de
// la fiche lisent data-fd-photo-agrandir / data-fiche-heros-photo).
export default function GaleriePhotos({ photos = [], ordi = false, rayon = 24, attrs = null, libelleVide = '' }) {
  const n = photos.length;
  const [vue, setVue] = React.useState(0);
  const [grand, setGrand] = React.useState(null);
  const bande = React.useRef(null);
  const surDefile = () => { const el = bande.current; if (!el || !el.clientWidth) return; const k = Math.round(el.scrollLeft / el.clientWidth); if (k !== vue) setVue(k); };
  const aller = (k) => { const el = bande.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' }); setVue(k); };

  return (
    <div className="gp" data-gp={n} data-gp-ordi={ordi ? '1' : undefined} style={{ '--gp-rayon': rayon + 'px' }} {...(attrs || {})}>
      <div className="gp-cadre">
        <div className="gp-bande" ref={bande} onScroll={surDefile} data-gp-bande="">
          {n ? photos.map((s, k) => (
            <button key={s + k} type="button" className="gp-photo" onClick={() => setGrand(k)} data-gp-photo={String(k)}
              aria-label={n > 1 ? tr('galerie.photoN', { i: k + 1, n }) : tr('galerie.agrandir')}>
              {Math.abs(k - vue) <= 1 || ordi ? <VignetteV4 src={s} taille={0} rayon={0}/> : <span className="n-v4-vig n-v4-vig-plein" data-v4-vig="attente"/>}
            </button>
          )) : <span className="gp-photo gp-vide" aria-label={libelleVide || undefined}><VignetteV4 src="" taille={0} rayon={0}/></span>}
        </div>
        {n > 1 ? <span className="gp-compteur" data-gp-compteur={`${vue + 1}/${n}`}>{tr('galerie.compteur', { i: vue + 1, n })}</span> : null}
        {n === 1 ? <span className="gp-compteur gp-une" data-gp-une="">{tr('galerie.unePhoto')}</span> : null}
      </div>
      {n > 1 && !ordi && n <= POINTS_MAX ? (
        <div className="gp-points" role="group" aria-label={tr('galerie.voir', { n })} data-gp-points={n}>
          {photos.map((s, k) => <button key={s + k} type="button" className="gp-point" data-gp-actif={k === vue ? '1' : undefined} aria-label={tr('galerie.photoN', { i: k + 1, n })} onClick={() => aller(k)}><span/></button>)}
        </div>
      ) : null}
      {n > 1 && ordi ? (
        <div className="gp-vignettes" data-gp-vignettes={n}>
          {photos.map((s, k) => (
            <button key={s + k} type="button" className="gp-vignette" data-gp-actif={k === vue ? '1' : undefined} aria-label={tr('galerie.photoN', { i: k + 1, n })} onClick={() => aller(k)}>
              <VignetteV4 src={s} taille={56} rayon={10} reduire/>
            </button>
          ))}
        </div>
      ) : null}
      {grand != null ? <VisionneusePhotos photos={photos} depart={grand} onFermer={() => { setGrand(null); }} attrs={{ 'data-fd-visionneuse': n }}/> : null}
    </div>
  );
}
