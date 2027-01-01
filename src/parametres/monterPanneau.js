// ── QUEL PANNEAU DE PARAMÈTRES EST MONTÉ (1er janv. 2027) ──
// Seul celui qu'on ouvre ; ensuite il reste là, caché : sa saisie en cours n'est pas perdue. Deux exceptions, parce que la première page
// les montre ou les lit : « Me prévenir » (posé DANS la page Notifications) et « Tout va bien ? » (il publie le nombre « à régler »),
// monté seul, `DELAI_VEILLE_MS` après l'arrivée. `paresseux` : démonté dès qu'on le ferme. scripts/audit-parametres-demande.cjs.
export const DELAI_VEILLE_MS = 1500;
export function panneauMonte(it, { ouvert = '', vus = null, veille = false, pushDansPage = false } = {}) {
  if (!it || !it.id) return false;
  if (ouvert === it.id) return true;
  if (it.paresseux) return false;
  if (it.id === 'push' && pushDansPage) return true;
  if (it.id === 'toutvabien' && veille) return true;
  return !!(vus && vus.has(it.id));
}
