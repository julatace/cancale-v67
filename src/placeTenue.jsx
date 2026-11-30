// ════════════════════════════════════════════════════════════════════════════
//  LA PLACE TENUE D'UN BLOC QUI SE DÉCIDE APRÈS L'ÉCRAN (30 nov., apparition fluide — 2e vidéo de Julien : la ligne
//  « Extension ancienne 5.459.3 : installe la 5.467.0 » arrivait APRÈS Aujourd'hui et poussait tout l'écran de ~70 px).
//  Un bloc de tête dont la présence dépend d'une lecture (rien tant qu'on lit, rien quand tout va bien, une ligne quand un
//  geste attend) garde, sur CET appareil et à CETTE largeur, sa hauteur de la dernière fois (des pixels, aucune donnée :
//  `vrm_places_h`). Pendant sa lecture, cette place vide est réservée ; il arrive DANS sa place. Rien la dernière fois ⇒
//  aucune place (la règle de `placeAlertesHaut`, src/ecrans/Comptabilite.jsx, rendue commune).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';

const CLE = 'vrm_places_h';
export const PLACE_CNX_JOURNEE = 'journee:connexions';
let memo = null;
const largeur = () => { try { return Math.round((window.innerWidth || 0) / 10) * 10; } catch (_) { return 0; } };
function lire() {
  if (memo == null) { try { memo = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (_) { memo = {}; } }
  if (!memo || typeof memo !== 'object') memo = {};
  return memo;
}
export function hauteurTenue(cle) {
  const m = lire()[cle];
  const h = m && typeof m === 'object' ? Number(m[String(largeur())]) : 0;
  return Number.isFinite(h) && h > 0 ? Math.min(400, Math.round(h)) : 0;
}
export function retenirHauteur(cle, h) {
  const v = Math.max(0, Math.min(400, Math.round(Number(h) || 0)));
  const m = lire(); const k = String(largeur());
  const e = m[cle] && typeof m[cle] === 'object' ? m[cle] : (m[cle] = {});
  if (e[k] === v) return;
  e[k] = v; try { localStorage.setItem(CLE, JSON.stringify(m)); } catch (_) {}
}
// La place vide pendant la lecture (ou rien).
export function PlaceReservee({ cle }) {
  const h = hauteurTenue(cle);
  return h > 0 ? <div aria-hidden="true" data-place-tenue={cle} style={{ height: h }}/> : null;
}
// Le bloc décidé : mesuré une fois posé (hauteur visible, marges comprises) ; `null` (rien à dire) ⇒ hauteur 0 retenue.
export function BlocTenu({ cle, children }) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!children) { retenirHauteur(cle, 0); return; }
    if (!el) return;
    try { const r = el.getBoundingClientRect(); if (r.height > 0) retenirHauteur(cle, r.height); } catch (_) {}
  });
  return children ? <div ref={ref} data-bloc-tenu={cle} style={{ display: 'flow-root' }}>{children}</div> : null;
}
