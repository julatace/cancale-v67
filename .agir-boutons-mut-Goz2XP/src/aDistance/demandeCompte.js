// (13 déc., constat 35) « Ouvre CE compte » depuis un autre écran (Mode ordinateur allumé) : une demande d'UN compte,
// servie une fois par « À distance » quand ce compte est dans SA liste (par identité : site + identifiant, jamais un nom).
// Compte absent de la liste lue ⇒ la demande tombe, l'écran reste sur sa liste (rien deviné).
export const DEMANDE_COMPTE = { site: null, id: null };
export function demanderCompte(site, id) { DEMANDE_COMPTE.site = site ? String(site) : null; DEMANDE_COMPTE.id = id != null ? String(id) : null; }
// Rend le compte demandé trouvé dans `comptes` ([{ site, id, … }]) et vide la demande ; `liste` pas encore lue ⇒ null, la
// demande attend ; lue sans lui ⇒ null, la demande tombe.
export function servirDemandeCompte(comptes, lue) {
  if (!DEMANDE_COMPTE.site || DEMANDE_COMPTE.id == null || !lue) return null;
  const c = (Array.isArray(comptes) ? comptes : []).find((x) => x && x.site === DEMANDE_COMPTE.site && String(x.id) === DEMANDE_COMPTE.id) || null;
  DEMANDE_COMPTE.site = null; DEMANDE_COMPTE.id = null;
  return c;
}
