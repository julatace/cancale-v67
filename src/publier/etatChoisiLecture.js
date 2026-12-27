// (27 déc.) SON choix sur l'état, lu et écrit dans SA ligne `vrm_etat_ia` (src/publier/etatChoisi.js) — la même que l'extension.
// L'appareil garde la dernière valeur lue (rien ne bouge à l'ouverture) ; une lecture ratée la garde ; une écriture refusée est
// rendue `false` : l'écran revient, jamais « enregistré » à tort.
import { modifierLigneCas } from '../ligneCas.js';
import { LIGNE_ETAT_IA, lireEtatIA } from './etatChoisi.js';

const app = () => import('../App.jsx');
const EVT = 'vrm:etat-ia';
const CLE = 'vrm_etat_ia_vu';
const proprio = (A) => String((A && A.AUTH && A.AUTH.user && A.AUTH.user.id) || '');
// La valeur gardée ici vaut pour SON compte VRM seulement (deux vendeurs sur un même appareil).
export function etatIAVu() { try { const o = JSON.parse(localStorage.getItem(CLE) || 'null'); return lireEtatIA(o && o.v); } catch (_) { return lireEtatIA(null); } }
const garder = (qui, v) => { try { localStorage.setItem(CLE, JSON.stringify({ qui, v })); } catch (_) {} };
const dire = (v) => { try { window.dispatchEvent(new CustomEvent(EVT, { detail: v })); } catch (_) {} };
export function ecouterEtatIA(f) { const g = (e) => f(lireEtatIA(e && e.detail)); window.addEventListener(EVT, g); return () => window.removeEventListener(EVT, g); }

// Rend le choix, ou `null` (pas su).
export async function chargerEtatIA(A0 = null) {
  const A = A0 && A0.SUPABASE_URL ? A0 : await app().catch(() => null);
  if (!A || !A.SUPABASE_URL || typeof A.sbAuth !== 'function') return null;
  const qui = proprio(A);
  try {
    const r = await fetch(`${A.SUPABASE_URL}/rest/v1/app_data?id=eq.${LIGNE_ETAT_IA}&select=mode:data->>mode,etat:data->>etat`, { headers: A.sbAuth(), cache: 'no-store' });
    const l = r && r.ok ? await r.json() : null; if (!Array.isArray(l)) return null;
    const v = lireEtatIA(l[0]); garder(qui, v); dire(v); return v;
  } catch (_) { return null; }
}
export async function garderEtatIA(v0, A0 = null) {
  const A = A0 && A0.SUPABASE_URL ? A0 : await app().catch(() => null); const v = lireEtatIA(v0);
  if (!A || !A.SUPABASE_URL || typeof A.sbAuth !== 'function') return false;
  const r = await modifierLigneCas({ base: A.SUPABASE_URL, id: LIGNE_ETAT_IA, entetes: (x) => ({ ...A.sbAuth(), ...(x || {}) }), estampille: A.withOwner,
    modifier: (d) => ({ ...(d || {}), v: 1, ...v, at: new Date().toISOString() }) }).catch(() => null);
  if (!(r && r.ok)) return false;
  garder(proprio(A), v); dire(v); return true;
}
