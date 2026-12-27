// ── src/natif/CartePoints.jsx — LA CARTE DES POINTS RELAIS (21 nov., « Colis à aller chercher ») ─────────────────
// Julien : « une carte avec les colis à aller chercher pour chaque point relais, comme ça on peut faire les prévisions ».
// Un repère par point qui a une position SÛRE (`repere` de `pointsARetirer` : la liste de points de Vinted, lue — jamais un
// géocodage deviné, aucune API payante) ; sur le repère, le nombre de colis À RETIRER (plein) ou EN ROUTE (cerclé). Fond
// OpenFreeMap (src/fondCarte.js, sans clé), MapLibre chargé seulement quand la carte est ouverte. Toucher un repère =
// aller à la carte du point dans la liste. Pas de WebGL, fond injoignable ⇒ RIEN n'est dessiné : la liste reste.
import React from 'react';
import { chargerMaplibre, poserFond, webglDispo, ATTRIBUTION_TEXTE } from '../fondCarte.js';

export const PICTO_COLIS = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8 12 4l8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>';
// [{ cle, lat, lon, n, sorte: 'aretirer' | 'enroute', nom }]
// `fige` : pas de déplacement au doigt (la page défile par-dessus) ; `marge` : l'air autour des repères ; `picto` : un colis devant le nombre ;
// `onEtat` : 'dessine' | 'echec' (l'hôte garde sa place et son dessin de secours).
export function CartePoints({ reperes = [], onPoint = null, label = '', fige = false, marge = 48, picto = false, noir = false, actif = '', onEtat = null }) {
  const boite = React.useRef(null);
  const [etat, setEtat] = React.useState('attente');   // attente · dessine · echec
  const reps = React.useRef(new Map());
  const vue = React.useRef(null), refs = React.useRef({}); refs.current = { onPoint, fige, marge };
  const poser = (e) => { setEtat(e); if (onEtat) onEtat(e); };
  const doigt = (c, fig) => { for (const k of ['dragPan', 'scrollZoom', 'touchZoomRotate', 'doubleClickZoom']) { try { c[k][fig ? 'disable' : 'enable'](); } catch (_) {} } };
  const cle = reperes.map((r) => `${r.cle}:${r.lat},${r.lon}:${r.n}:${r.sorte}`).join('|');
  React.useEffect(() => {
    if (!reperes.length || !boite.current) return undefined;
    if (!webglDispo()) { poser('echec'); return undefined; }
    let carte = null, fini = false;
    const sombre = () => { try { return document.documentElement.getAttribute('data-theme') === 'dark'; } catch (_) { return false; } };
    (async () => {
      try {
        const ml = await chargerMaplibre(); if (fini || !boite.current) return;
        const lons = reperes.map((r) => Number(r.lon)), lats = reperes.map((r) => Number(r.lat));
        carte = new ml.Map({ container: boite.current, style: { version: 8, sources: {}, layers: [] }, center: [lons[0], lats[0]], zoom: 13, attributionControl: false, dragRotate: false, pitchWithRotate: false });
        await poserFond(carte, { sombre: noir || sombre(), annule: () => fini });
        if (fini) return;
        for (const r of reperes) {
          const el = document.createElement('button');
          el.type = 'button';
          el.className = 'n-cp-repere' + (r.sorte === 'enroute' ? ' is-enroute' : '');
          el.textContent = String(r.n);
          if (picto) el.insertAdjacentHTML('afterbegin', PICTO_COLIS);
          el.setAttribute('aria-label', `${r.nom || ''} · ${r.n}`);
          el.setAttribute('data-cp-repere', r.cle);
          el.addEventListener('click', (e) => { e.stopPropagation(); const f = refs.current.onPoint; if (f) f(r.cle, r); });
          reps.current.set(r.cle, { el, r });
          new ml.Marker({ element: el }).setLngLat([Number(r.lon), Number(r.lat)]).addTo(carte);
        }
        // Deux repères qui se toucheraient n'en font qu'un, avec leur somme ; en s'approchant, ils se séparent (recalculé à chaque arrêt).
        const separer = () => { if (!picto) return; const poses = [];
          for (const [, x] of reps.current) { const p = carte.project([Number(x.r.lon), Number(x.r.lat)]); const v = poses.find((y) => Math.abs(y.p.x - p.x) < 48 && Math.abs(y.p.y - p.y) < 30); if (v) { v.n += Number(x.r.n) || 0; v.l.push(x); } else poses.push({ p, x, n: Number(x.r.n) || 0, l: [x] }); }
          for (const y of poses) for (const x of y.l) { if (x === y.x) x.el.style.removeProperty('display'); else x.el.style.setProperty('display', 'none', 'important'); if (x === y.x) { x.el.lastChild.textContent = String(y.n); x.el.setAttribute('aria-label', y.l.map((q) => `${q.r.nom || ''} · ${q.r.n}`).join(', ')); x.el.setAttribute('data-cp-n', String(y.n)); x.el.setAttribute('data-cp-ensemble', String(y.l.length)); } } };
        carte.on('moveend', separer); carte.on('resize', separer);
        const cadrer = () => { if (reperes.length > 1) carte.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: typeof refs.current.marge === 'object' ? refs.current.marge : Number(refs.current.marge), maxZoom: 15, duration: 0 }); };
        cadrer(); separer(); doigt(carte, refs.current.fige);
        vue.current = { carte, cadrer };
        poser('dessine');
      } catch (_) { if (!fini) poser('echec'); try { if (carte) carte.remove(); } catch (__) {} carte = null; }
    })();
    return () => { fini = true; vue.current = null; try { if (carte) carte.remove(); } catch (_) {} carte = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  // Agrandie ou réduite : la carte reprend sa taille, se recadre, et ne se déplace au doigt que grande.
  React.useEffect(() => { const v = vue.current; if (!v) return; try { v.carte.resize(); v.cadrer(); doigt(v.carte, fige); } catch (_) {} }, [fige]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Le point qu'on regarde dans la liste : son repère se marque, la carte glisse vers lui.
  React.useEffect(() => { for (const [k, x] of reps.current) x.el.classList.toggle('is-actif', k === actif); const v = vue.current, x = reps.current.get(actif); if (!v || !x || reps.current.size < 2) return;
    try { let doux = true; try { doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {} v.carte.easeTo({ center: [Number(x.r.lon), Number(x.r.lat)], duration: doux ? 300 : 0 }); } catch (_) {} }, [actif, etat]);
  if (!reperes.length || etat === 'echec') return null;
  return (
    <div className="n-cp" data-cp={etat} data-cp-n={String(reperes.length)} role="region" aria-label={label}>
      <div className="n-cp-fond" ref={boite}/>
      {etat === 'dessine' ? (picto ? <details className="n-cp-attr n-cp-attr-pli"><summary aria-label={ATTRIBUTION_TEXTE}>i</summary><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{ATTRIBUTION_TEXTE}</a></details> : <span className="n-cp-attr">{ATTRIBUTION_TEXTE}</span>) : null}
    </div>
  );
}

export default CartePoints;
