// ════════════════════════════════════════════════════════════════════════════
// LA VITRINE ET LA RÈGLE D'ACCÈS DISENT LA MÊME CHOSE (18 déc., revue de lancement n°5)
// ════════════════════════════════════════════════════════════════════════════
// L'interrupteur du jour J vit en deux endroits :
//   · la BASE : `vrm_reglages.abonnement_obligatoire` ('1' = abonnement exigé ; absent ou autre ⇒ offert,
//     le même `coalesce(…, '0') = '1'` que `vrm_acces`) — c'est LUI qui coupe l'accès ;
//   · la VITRINE : `ACCES_OFFERT` (src/accueil-reglages.js), lu au build — « Gratuit pour l'instant »,
//     « Sans carte bancaire » (SANS_CARTE_BANCAIRE en est dérivée).
// La page publique ne lit rien en base (elle s'affiche sans session, sans attendre). Ce module relit les deux
// et dit s'ils concordent ; /api/sante publie le verdict (`vitrine`), et la sonde après mise en ligne
// (scripts/verifier-production.mjs) comme la surveillance horaire (scripts/surveiller-prod.mjs) crient si
// la page promet « sans carte » alors que l'accès est coupé, ou l'inverse.
// La valeur de la vitrine est IMPORTÉE (jamais recopiée) : elle ne peut pas diverger de la page servie.
// Trois états : 'ok' · 'diverge' · 'pas-su' (base muette) — « pas su » n'est jamais un ✓.
// Jugé par scripts/audit-vitrine-acces.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { ACCES_OFFERT } from '../../src/accueil-reglages.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';   // chaque appel sortant a un délai

// Rend 'exige' | 'offert' | null (pas su).
export async function lireAccesBase({ url, cle, fetcher = fetchAvecDelai, strict = false } = {}) {
  if (!url || !cle) return null;
  let r;
  try {
    r = await fetcher(`${url}/rest/v1/vrm_reglages?cle=eq.abonnement_obligatoire&select=valeur&limit=1`, { headers: sbCle(cle) });
  } catch (_) { return null; }
  if (!r || !r.ok) return null;
  let j;
  try { j = await r.json(); } catch (_) { return null; }
  if (!Array.isArray(j)) return null;
  if (strict && !(j[0] && ['0', '1'].includes(String(j[0].valeur)))) return null;   // (26 déc.) ouvrir des droits demande la ligne LUE
  // Même règle que la base (vrm_acces) : seul '1' exige l'abonnement.
  return j.length && j[0] && String(j[0].valeur == null ? '0' : j[0].valeur) === '1' ? 'exige' : 'offert';
}

export function jugerVitrine(base, accesOffert = ACCES_OFFERT) {
  const vitrine = accesOffert === true ? 'offert' : 'exige';
  if (base !== 'exige' && base !== 'offert') return { etat: 'pas-su', base: null, vitrine };
  return { etat: base === vitrine ? 'ok' : 'diverge', base, vitrine };
}

export async function concordanceVitrine(opts = {}) {
  return jugerVitrine(await lireAccesBase(opts), opts.accesOffert === undefined ? ACCES_OFFERT : opts.accesOffert);
}

// /api/sante est public et appelé souvent : le verdict est gardé 30 s en mémoire (comme l'état public) ;
// un « pas su » n'est pas gardé (la lecture suivante réessaie).
const MEMOIRE_MS = 30e3;
let memoire = null;
export function oublierVitrine() { memoire = null; }
export async function concordanceVitrineMemo(opts = {}, maintenant = Date.now()) {
  if (memoire && maintenant - memoire.at < MEMOIRE_MS && maintenant >= memoire.at) return memoire.v;
  const v = await concordanceVitrine(opts);
  memoire = v && v.etat !== 'pas-su' ? { at: maintenant, v } : null;
  return v;
}
