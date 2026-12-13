// Les quelques icônes dont les composants partagés ont besoin, au MÊME trait que
// `Icon` / `ICON_PATHS` de src/App.jsx (24×24, trait 1,5, bouts ronds ; tracés de Lucide, ISC — NOTICE.md ; `audit-icones` exige qu'ils restent identiques) — mêmes
// tracés, recopiés ici parce qu'un composant hors d'App.jsx ne peut pas lire
// `ICON_PATHS` (non exporté). Une icône absente rend `null` (jamais un carré vide).
import React from 'react';

const TRACES = {
  close: <><path d="M18 6 6 18"/><path d="m6 6 12 12"/></>,
  search: <><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></>,
  mic: <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></>,
  image: <><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></>,
};

export function IconeComposant({ nom, taille = 18, trait = 1.5 }) {
  const d = TRACES[nom]; if (!d) return null;
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      style={{ display: 'block', flexShrink: 0 }}>{d}</svg>
  );
}
