// (18 déc., lot pilotage-admin) NOTER UNE ÉTAPE DE PARCOURS — minuscule, sans dépendance : le code pose
// `noterUsage('fav-lance')` au bon endroit ; la collecte (src/usage/collecte.js, chargée à part) vide la
// file. La clé est jugée plus tard contre la liste FERMÉE `ETAPES` (src/usage/regle.js) : une autre est jetée.
export function noterUsage(cle) {
  try { const q = (window.__vrmUsageQ = window.__vrmUsageQ || []); if (q.length < 200) q.push('e:' + String(cle).slice(0, 40)); if (window.__vrmUsageVider) window.__vrmUsageVider(); } catch (_) {}
}
// L'écran ouvert (appelé à chaque rendu de la coque) : compté une fois par changement d'écran.
export function noterEcranUsage(tab) {
  try { if (window.__vrmUsageEcran === tab) return; window.__vrmUsageEcran = tab; const q = (window.__vrmUsageQ = window.__vrmUsageQ || []); if (q.length < 200) q.push('f:' + String(tab).slice(0, 40)); if (window.__vrmUsageVider) window.__vrmUsageVider(); } catch (_) {}
}
