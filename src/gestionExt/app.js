// L'app publie `vrm_gestion` et reprend les gestes du panneau (26 déc., ro-gestion) : le branchement (src/gestionExt/publier.js).
import { AUTH, SB_CONFLICT, SUPABASE_URL, isCloudReady, load, save, sbAuth, withOwner } from '../App.jsx';
import { reprendreGestesPanneau } from './reprise.js';
export const contexteGestion = () => ({ url: SUPABASE_URL, owner: (AUTH.user && AUTH.user.id) || '', entetes: (x) => sbAuth(x), conflit: SB_CONFLICT, avecOwner: (r) => withOwner(r) });
let _enVol = null;
export const reprendreGestion = () => _enVol || (_enVol = (isCloudReady() ? reprendreGestesPanneau({ ctx: contexteGestion, load, save }) : Promise.resolve([])).catch(() => []).finally(() => { _enVol = null; }));
// (27 déc.) L'envoi et ses calculs (graphiques, catégories, points relais) ne pèsent plus sur l'ouverture de l'app : ils arrivent une fois
// l'écran posé, puis `planifierGestion` (publier.js) garde sa règle (4 s de calme, une écriture au plus toutes les 10 minutes).
const APRES_OUVERTURE_MS = 12000;
let pret = null;
export function planifierGestion(entree) {
  let annuler = null, fini = false;
  const lancer = (m) => { pret = m; if (!fini) annuler = m.planifierGestion(entree); };
  const t = pret ? null : setTimeout(() => { import('./publier.js').then(lancer).catch(() => {}); }, APRES_OUVERTURE_MS);
  if (pret) lancer(pret);
  return () => { fini = true; if (t) clearTimeout(t); if (annuler) annuler(); };
}
