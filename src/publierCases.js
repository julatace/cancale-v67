// ── PUBLIER LES CASES SANS OUVRIR L'ÉCRAN (21 déc. 2026, lot publier-cases) ─────────────────────────────────────────────
// Revue de l'onglet Vinted : « il ouvre l'onglet Vinted et voit des tirets ». Les quatre nombres des cases (à envoyer, à retirer,
// favoris nouveaux, republier proposées) ont UN propriétaire chacun — Colis et Ma journée, dans src/ecrans/Comptabilite.jsx — qui
// les publie quand il est monté. Rien ne change de propriétaire ni de règle : la coque monte, CACHÉ, ce même propriétaire en mode
// « publier seulement » (`publierSeul`, il ne rend rien), et seulement :
//   · quand l'onglet Vinted est montré ;
//   · quand l'une des quatre publications manque ou a plus de 12 h (`casesAPublier`) ;
//   · une fois par visite de l'onglet, démonté dès que les quatre sont fraîches, ou au plus tard après `DUREE_MAX_MS` (une
//     donnée jamais lue ne fait pas tourner une boucle : la case dit alors « — » et sa raison).
// Module PUR : il lit par `lire(k)` (le `load` de l'app), il n'écrit rien.
export const CLES_CASES = Object.freeze(['vrm_colis_aposter', 'vrm_colis_retirer', 'vrm_favoris_nouveaux', 'vrm_republier_proposees']);
export const FRAIS_MS = 12 * 3600000;          // la règle des cases (src/ecrans/espaceNombres.js : RETIRER_MAX_MS, `publie`)
export const DUREE_MAX_MS = 90000;

// Une publication est FRAÎCHE quand elle est datée (`at`) de moins de 12 h ; `vrm_colis_aposter` sans date compte comme fraîche,
// comme `publicationColisFraiche` (src/design/carteChiffres.js) — la règle de sa case.
export function publicationFraiche(k, v, maintenant = Date.now()) {
  if (!v || typeof v !== 'object') return false;
  const at = Number(v.at);
  if (k === 'vrm_colis_aposter' && (v.at == null || !Number.isFinite(at))) return true;
  return Number.isFinite(at) && maintenant - at < FRAIS_MS;
}

// Les clés à publier (manquantes ou trop vieilles) ; [] = rien à faire.
export function casesAPublier(lire, maintenant = Date.now()) {
  const out = [];
  for (const k of CLES_CASES) {
    let v; try { v = lire(k); } catch (_) { v = null; }
    if (!publicationFraiche(k, v, maintenant)) out.push(k);
  }
  return out;
}
