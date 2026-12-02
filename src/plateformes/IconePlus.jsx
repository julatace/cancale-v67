// ── src/plateformes/IconePlus.jsx — le « + » des barres de liste (publier, vendre, ajouter) ──
// Le « + » de Lucide (ISC, NOTICE.md), au trait des autres icônes (grille 24, 1,75, bouts ronds) — le même que `plus` d'ICON_PATHS.
import React from 'react';
export function IconePlus({ size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>;
}
export default IconePlus;
