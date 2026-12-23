// ══════════════════════════════════════════════════════════════════════════════
//  « N° 117 · RELIÉ PAR … » — la TRACE écrite où le N° est posé (16 déc. 2026, repub-reconnu)
// ══════════════════════════════════════════════════════════════════════════════
// Sortie de ./pourquoi.js (<pourquoi-regle>, qui la ré-exporte) : la numérotation, chargée au démarrage, n'importe que ceci,
// sans aucune phrase. Module PUR.

const str = (v) => String(v == null ? '' : v).trim();

// Les identités qui posent un N° (§5), dans les mots de Julien.
export const RAISONS_RELIE = Object.freeze(['filigrane', 'photo', 'annonce', 'reprise', 'toi', 'email', 'reference', 'ecrit', 'neuf']);

// La trace écrite sur la fiche, au moment où le N° est posé (`at` : maintenant). Rend un objet à fusionner dans la fiche.
export function trace(par, at = new Date().toISOString()) {
  return RAISONS_RELIE.includes(par) ? { relie: { par, at: str(at) } } : {};
}

// Les dernières lectures complètes, publiées par l'écran qui les lit (Comptabilite, la liste des annonces) et lues par la
// fiche du N° : { [uid]: ms }. Rien de publié ⇒ null (« pas su » : aucun conseil).
let _lues = null;
export function publierLues(lues) { _lues = lues && typeof lues === 'object' ? { ...lues } : null; }
export function lueDe(uid) {
  if (!_lues) return null;
  const v = Number(_lues[str(uid)]);
  return Number.isFinite(v) && v > 0 ? v : 0;
}
