// (1er janv. 2027) Un site CACHÉ (« Autres sites ») n'a pas d'écran à lui : ses rangées ouvrent toutes les ventes. Une affaire d'écran, jamais de total.
import { plateformeCachee } from '../plateformesVisibles.js';

export const siteVers = (site) => (plateformeCachee(site) ? '' : site);
