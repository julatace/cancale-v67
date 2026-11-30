// (30 nov., lot marque-lue) Ouvrir « Préparer mes photos » d'un geste, depuis n'importe quel écran (le « + » de la barre du bas,
// la barre latérale, le Menu). JS pur : la coque écoute l'évènement et monte la feuille à la demande (src/enAttente/PreparerPhotos.jsx).
export const EVT_PREPARER = 'vrm:preparer-photos';
export function ouvrirPreparerPhotos() { try { window.dispatchEvent(new Event(EVT_PREPARER)); } catch (_) {} }
