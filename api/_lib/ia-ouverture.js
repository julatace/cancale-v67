// ═══════════════════════════════════════════════════════════════════════════
// L'IA EN LIGNE EST-ELLE OUVERTE AUX CLIENTS ? (22 déc. 2026, lot ia-banc-prod)
// ═══════════════════════════════════════════════════════════════════════════
// Lit les VERDICTS du banc qualité serveur (api/_lib/ia-banc.js) dans la ligne du propriétaire de l'installation
// (`app_data` id `vrm_ia_banc`, projection `data->verdicts` seulement : jamais `select=data`, la ligne porte le rapport).
// Rend l'objet des verdicts, `null` (aucun banc encore : fermée) ou `undefined` (pas su : fermée, 503 côté route).
// La décision elle-même est `iaOuverteDe` (api/_lib/ia-en-ligne.js) : verdict « PRÊT », réel, complet, consignes du jour.
// Mémoire d'une minute par instance (une lecture de plus par demande serait inutile) ; « pas su » n'est jamais gardé.
// ═══════════════════════════════════════════════════════════════════════════
import { ID_BANC } from './ia-en-ligne.js';
import { proprietaireInstallation } from './signalement.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

const MEMOIRE_MS = 60000;
let memoire = null;
export function viderMemoireVerdicts() { memoire = null; }
export async function lireVerdictsBanc({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (memoire && maintenant >= memoire.t && maintenant - memoire.t < MEMOIRE_MS) return memoire.v;
  const service = env.SUPABASE_SERVICE_KEY || '';
  if (!service) return undefined;
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return undefined;
  const url = env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${encodeURIComponent(proprio)}&id=eq.${ID_BANC}&select=verdicts:data->verdicts&limit=1`, { headers: sbCle(service) });
    if (!r || !r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    const v = j[0] && j[0].verdicts && typeof j[0].verdicts === 'object' ? j[0].verdicts : null;
    memoire = { t: maintenant, v };
    return v;
  } catch (_) { return undefined; }
}
