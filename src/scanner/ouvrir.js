// (20 déc. 2026, lot scanner-filigrane) Ouvrir « Scanner une photo » d'un geste, depuis n'importe quel écran (le Menu « Plus »,
// la colonne de l'ordinateur). JS pur : la coque écoute l'évènement et monte la feuille à la demande (src/scanner/ScannerFiligrane.jsx).
export const EVT_SCANNER_FILIGRANE = 'vrm:scanner-filigrane';
export function ouvrirScannerFiligrane() { try { window.dispatchEvent(new Event(EVT_SCANNER_FILIGRANE)); } catch (_) {} }
