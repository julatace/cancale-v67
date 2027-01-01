// ── src/messages/nonLuesEcran.js — LE NOMBRE DE MESSAGES, PUBLIÉ PAR L'ÉCRAN (29 déc., revue messages n° 11) ─────────────────
// La pastille de Messages (bulle, onglet, colonne) et la vue « Non lues » de l'écran disaient deux nombres : la pastille ne
// comptait que Vinted (+ les questions eBay), l'écran tous les sites (Leboncoin, Vestiaire compris). Un seul propriétaire : l'écran
// Messages (src/ecrans/FilsTous.jsx) publie, sur TOUS ses fils (tous sites, tous comptes), les non lues de 7 jours (`filNonLu`) et
// les questions eBay sans réponse ; la coque le lit tant que l'écran est monté. Démonté ⇒ null (la coque garde sa règle d'avant).
export const EVT_NON_LUES_ECRAN = 'vrm:msg-nonlues-ecran';
let n = null;
export const lireNonLuesEcran = () => n;
export function publierNonLuesEcran(v) {
  const x = Number.isFinite(v) && v >= 0 ? Math.round(v) : null;
  if (x === n) return;
  n = x;
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVT_NON_LUES_ECRAN)); } catch (_) {}
}
// Le nombre de l'écran : une conversation compte UNE fois (non lue de 7 jours, ou question eBay sans réponse).
export const compterNonLuesEcran = (fils, nonLu, questionEbay) => (Array.isArray(fils) ? fils.filter((f) => f && (nonLu(f) || questionEbay(f))).length : null);
