// ── src/abonnement/Cadenas.jsx — LE PETIT CADENAS FIN (26 déc. 2026) ────────────────────────────────────────────────────────────────
// Julien : « tu mets un cadenas à chaque fois, un peu partout, comme ça les gens se rendent compte ». Le même trait partout, à la place
// d'une valeur que l'offre n'ouvre pas : jamais un chiffre derrière, ni vrai, ni flouté, ni inventé. Décoratif : le nom est sur le bouton.
import React from 'react';
export const Cadenas = ({ taille = 13 }) => <svg className="vrm-cadenas" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>;
export default Cadenas;
