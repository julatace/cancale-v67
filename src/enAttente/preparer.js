// (30 nov., lot marque-lue) Ouvrir « Préparer mes photos » d'un geste, depuis n'importe quel écran (le « + » de la barre du bas,
// la barre latérale, le Menu). JS pur : la coque écoute l'évènement et monte la feuille à la demande (src/enAttente/PreparerPhotos.jsx).
// (1er déc., rafale-plus) `{ appareil: true }` : la feuille s'ouvre ET l'appareil photo de VRM avec (la tuile « Photos » du « + »).
export const EVT_PREPARER = 'vrm:preparer-photos';
// `{ fichiers: [File] }` : les photos choisies dans la galerie depuis le « + » (la préparation part tout de suite).
export function ouvrirPreparerPhotos(opts) {
  const appareil = !!(opts && opts.appareil === true);
  const fichiers = opts && Array.isArray(opts.fichiers) && opts.fichiers.length ? opts.fichiers : null;
  try { window.dispatchEvent(new CustomEvent(EVT_PREPARER, { detail: { appareil, fichiers } })); } catch (_) {}
}
// (1er déc., rafale-plus — Julien : « Fusionne tout avec le bouton + du milieu, mais fais un truc plus beau ») LE « + » : une
// feuille d'actions (src/enAttente/Nouveau.jsx) — Photos, Préparer une annonce, Publier, Scanner, Relier.
export const EVT_NOUVEAU = 'vrm:nouveau';
export function ouvrirNouveau() { try { window.dispatchEvent(new Event(EVT_NOUVEAU)); } catch (_) {} }
// (4 déc., bouton-plus — Julien choisit « A · Île du milieu ») Le « + » du téléphone devient « × » tant que l'île est ouverte :
// la feuille dit son état (`signalerNouveau`, appelé par src/enAttente/Nouveau.jsx), la barre l'écoute (`EVT_NOUVEAU_ETAT`) ; le
// même rond rouvre ou referme (`basculerNouveau`). Fermer passe par la coque qui tient l'état (`EVT_NOUVEAU_FERMER`).
export const EVT_NOUVEAU_ETAT = 'vrm:nouveau-etat';
export const EVT_NOUVEAU_FERMER = 'vrm:nouveau-fermer';
let _nouveauOuvert = false;
export function nouveauOuvert() { return _nouveauOuvert; }
export function signalerNouveau(ouvert) {
  const v = !!ouvert; if (v === _nouveauOuvert) return; _nouveauOuvert = v;
  try { window.dispatchEvent(new CustomEvent(EVT_NOUVEAU_ETAT, { detail: { ouvert: v } })); } catch (_) {}
}
export function fermerNouveau() { try { window.dispatchEvent(new Event(EVT_NOUVEAU_FERMER)); } catch (_) {} }
export function basculerNouveau() { if (_nouveauOuvert) fermerNouveau(); else ouvrirNouveau(); }
// (1er déc., rafale-plus) « Mes N° en attente » depuis le « + » : la feuille du dossier, ouverte au-dessus de l'écran courant.
export const EVT_EN_ATTENTE = 'vrm:en-attente-ouvrir';
export function ouvrirEnAttente() { try { window.dispatchEvent(new Event(EVT_EN_ATTENTE)); } catch (_) {} }
