// ══════════════════════════════════════════════════════════════════════════════
//  « ALLER CHERCHER » DEPUIS UN AUTRE ÉCRAN (4 déc. 2026, lot stock-simple)
//  Les VENDUES (preuve de vente publiée par Ma journée, `vrm_stock_vendus`, toutes plateformes) qui ont encore une case
//  (`vrm_slots`). Le même compte que le bandeau du Stock (src/ecrans/Stock.jsx `aSortir`, qui exige en plus la fiche) ;
//  une lecture ratée ⇒ 0 (aucun bouton), jamais un faux nombre. Le toucher ouvre le Stock sur la séance.
// ══════════════════════════════════════════════════════════════════════════════
import { cleNum } from '../api/_lib/numerotation.js';

const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
export function nombreAChercher() {
  const v = lire('vrm_stock_vendus'), s = lire('vrm_slots');
  if (!v || !Array.isArray(v.nums) || !s || typeof s !== 'object' || Array.isArray(s)) return 0;
  const vendus = new Set(v.nums.map(cleNum).filter(Boolean));
  return Object.keys(s).filter((k) => vendus.has(cleNum(k)) && s[k] && s[k].m != null).length;
}
export function allerChercher() {
  try { sessionStorage.setItem('vrm_stock_aller_chercher', '1'); } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=garage' })); } catch (_) {}
}
