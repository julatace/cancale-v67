// ── LE N° TAPÉ EN TÊTE (22 déc., regard revendeur n° 12) ─────────────────────────────────────────────────────────────────────
// « 3 » sortait d'abord les tailles 36, 37… : une ligne dont le N° (`l.numero`, posé par l'écran) a l'identité du texte tapé
// remonte en tête. Identité = la règle `cleNum` (src/ebay/skuLot.js : « 007 » = « 7 », « B007 » = « B7 »). L'ordre seul change :
// rien n'est retiré, rien n'est deviné (aucune ressemblance, §5). Module pur : scripts/audit-architecture-sites.cjs l'exécute.
import { cleNum } from '../ebay/skuLot.js';

export function cleRechercheNumero(q) {
  const t = String(q == null ? '' : q);
  if (!/^\s*(n\s*°?\s*)?[a-z]?\d+\s*$/i.test(t)) return '';
  return cleNum(t.replace(/^\s*n\s*°?\s*/i, ''));
}
export function numeroEnTete(lignes, q) {
  const k = cleRechercheNumero(q);
  if (!k || !Array.isArray(lignes)) return lignes;
  const haut = lignes.filter((l) => l && l.numero != null && cleNum(l.numero) === k);
  return haut.length ? [...haut, ...lignes.filter((l) => !haut.includes(l))] : lignes;
}
