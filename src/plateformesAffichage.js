// Préférence du vendeur : présentation seulement, jamais un filtre de calcul.
import { IDS_PLATEFORMES } from './plateformes.js';
export const CLE_PLATEFORMES = 'vrm_plateformes_affichees';
export function lirePlateformes(r) {
  if (!r || !Array.isArray(r.sites)) return null;
  return { sites: IDS_PLATEFORMES.filter(id => r.sites.includes(id)), at: r.at || null };
}
// Sans choix posé : Vinted et les sites reliés. (9 déc., vendeur eBay seul) SAUF quand on SAIT qu'il n'a aucun
// compte Vinted (`relies.vinted === false`) et qu'un autre site est relié : il ne vend pas sur Vinted (§2.11),
// Vinted n'est pas proposé. « Pas su » (null) garde Vinted ; un choix posé gagne toujours.
export function plateformesAffichees(reglage, relies = {}) {
  const r = lirePlateformes(reglage);
  const sansVinted = !r && relies.vinted === false && IDS_PLATEFORMES.some(id => id !== 'vinted' && relies[id] === true);
  return IDS_PLATEFORMES.filter(id => (r ? r.sites.includes(id) : (id === 'vinted' && !sansVinted)) || relies[id] === true);
}
