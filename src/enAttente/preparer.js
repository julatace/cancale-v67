// (30 nov., lot marque-lue) Ouvrir « Préparer mes photos » d'un geste, depuis n'importe quel écran (le « + » de la barre du bas,
// la barre latérale, le Menu). JS pur : la coque écoute l'évènement et monte la feuille à la demande (src/enAttente/PreparerPhotos.jsx).
// (1er déc., rafale-plus) `{ appareil: true }` : la feuille s'ouvre ET l'appareil photo de VRM avec (la tuile « Photos » du « + »).
export const EVT_PREPARER = 'vrm:preparer-photos';
export function ouvrirPreparerPhotos(opts) {
  const appareil = !!(opts && opts.appareil === true);
  try { window.dispatchEvent(new CustomEvent(EVT_PREPARER, { detail: { appareil } })); } catch (_) {}
}
// (1er déc., rafale-plus — Julien : « Fusionne tout avec le bouton + du milieu, mais fais un truc plus beau ») LE « + » : une
// feuille d'actions (src/enAttente/Nouveau.jsx) — Photos, Préparer une annonce, Publier, Scanner, Relier.
export const EVT_NOUVEAU = 'vrm:nouveau';
export function ouvrirNouveau() { try { window.dispatchEvent(new Event(EVT_NOUVEAU)); } catch (_) {} }
