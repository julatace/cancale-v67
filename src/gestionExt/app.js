// L'app publie `vrm_gestion` et reprend les gestes du panneau (26 déc., ro-gestion) : le branchement (src/gestionExt/publier.js).
import { AUTH, SB_CONFLICT, SUPABASE_URL, isCloudReady, load, save, sbAuth, withOwner } from '../App.jsx';
import { reprendreGestesPanneau } from './reprise.js';
export const contexteGestion = () => ({ url: SUPABASE_URL, owner: (AUTH.user && AUTH.user.id) || '', entetes: (x) => sbAuth(x), conflit: SB_CONFLICT, avecOwner: (r) => withOwner(r) });
let _enVol = null;
// (29 déc., vitesse — Julien : « tout doit être plus fluide », la charge de la base) Chaque moteur Comptabilite monté (chaque écran, chaque
// moteur en coulisses) relisait la ligne du panneau à SON montage, sans passer par le partage (`no-store`) : 10 fois sur un parcours des
// onglets (banc reseau-onglets). `reprendreGestion({ recente: ms })` (le montage) : une reprise RÉUSSIE de moins de `ms`, sans signal de
// l'extension ni nuage relu depuis, suffit ; le retour au premier plan et tout autre appel relisent toujours, comme avant.
let _repriseAt = 0;
try { const oublier = () => { _repriseAt = 0; }; window.addEventListener('vrm:ext', oublier); window.addEventListener('vrm:nuage-relu', oublier); window.addEventListener('vrm:neuf', oublier); } catch (_) {}
export const REPRISE_RECENTE_MS = 30000;
export const reprendreGestion = (o = {}) => {
  if (_enVol) return _enVol;
  const recente = o && Number(o.recente) > 0 ? Number(o.recente) : 0;
  if (recente && _repriseAt && Date.now() - _repriseAt < recente) return Promise.resolve([]);
  const pret = isCloudReady();
  const p = (pret ? reprendreGestesPanneau({ ctx: contexteGestion, load, save }).then((k) => { if (Array.isArray(k)) _repriseAt = Date.now(); return k; }) : Promise.resolve([]));
  return (_enVol = p.catch(() => []).finally(() => { _enVol = null; }));
};
// (27 déc.) L'envoi et ses calculs (graphiques, catégories, points relais) ne pèsent plus sur l'ouverture de l'app : ils arrivent une fois
// l'écran posé, puis `planifierGestion` (publier.js) garde sa règle (4 s de calme, une écriture au plus toutes les 10 minutes).
const APRES_OUVERTURE_MS = 25000;
let pret = null;
export function planifierGestion(entree) {
  let annuler = null, fini = false;
  const lancer = (m) => { pret = m; if (!fini) annuler = m.planifierGestion(entree); };
  const t = pret ? null : setTimeout(() => { import('./publier.js').then(lancer).catch(() => {}); }, APRES_OUVERTURE_MS);
  if (pret) lancer(pret);
  return () => { fini = true; if (t) clearTimeout(t); if (annuler) annuler(); };
}
