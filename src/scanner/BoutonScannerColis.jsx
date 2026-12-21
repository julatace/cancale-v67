// ── src/scanner/BoutonScannerColis.jsx — « Scanner » dans l'en-tête d'un groupe de colis (21 déc., scanner-colis) ──────────
// Julien : « je vise le code-barres d'un colis, VRM me montre l'article ». Posé dans l'en-tête de « À envoyer » (Ventes) et de
// « À retirer » (Achats) : il ouvre LE scanner de colis (src/ScannerRetrouver.jsx, `ouvrirRetrouver`) — aucun second scanner.
// Un bouton texte (le geste discret du contrat natif, 44 au doigt) : l'écran garde son seul plein.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import { ouvrirRetrouver } from '../retrouverColis.js';
import './bouton-scanner-colis.css';

const ICONE = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 9v6M11 9v6M14 9v6M17 9v6"/>
  </svg>
);

export default function BoutonScannerColis({ depuis }) {
  return (
    <Bouton variante="texte" taille="compact" icone={ICONE} onClick={() => ouvrirRetrouver(depuis)}
      attrs={{ 'data-scc-groupe': depuis, 'aria-label': tr('scc.boutonAria') }}>{tr('scc.bouton')}</Bouton>
  );
}
