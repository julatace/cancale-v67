// L'app publie `vrm_gestion` et reprend les gestes du panneau (26 déc., ro-gestion) : le branchement (src/gestionExt/publier.js).
import { AUTH, SB_CONFLICT, SUPABASE_URL, isCloudReady, load, save, sbAuth, withOwner } from '../App.jsx';
import { reprendreGestesPanneau } from './publier.js';
export const contexteGestion = () => ({ url: SUPABASE_URL, owner: (AUTH.user && AUTH.user.id) || '', entetes: (x) => sbAuth(x), conflit: SB_CONFLICT, avecOwner: (r) => withOwner(r) });
let _enVol = null;
export const reprendreGestion = () => _enVol || (_enVol = (isCloudReady() ? reprendreGestesPanneau({ ctx: contexteGestion, load, save }) : Promise.resolve([])).catch(() => []).finally(() => { _enVol = null; }));
