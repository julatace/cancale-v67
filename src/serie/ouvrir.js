// (21 déc., publier-serie) Ouvrir « Publier en série » d'un geste (le « + » : il choisit ses photos, la feuille s'ouvre avec elles).
export const EVT_SERIE = 'vrm:publier-serie';
export function ouvrirSerie(opts) {
  const fichiers = opts && Array.isArray(opts.fichiers) && opts.fichiers.length ? opts.fichiers : null;
  try { window.dispatchEvent(new CustomEvent(EVT_SERIE, { detail: { fichiers } })); } catch (_) {}
}
