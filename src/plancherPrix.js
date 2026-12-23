// ── LE PLANCHER DES PRIX, SANS « ACHAT + 10 % » (23 déc. 2026, décision de Julien) ─────────────────────────────
// Julien (23 déc., 22 h) : « Prix d'achat plus 10 %, tu enlèves totalement cette règle, c'est pas possible. » Puis :
// « je ne veux pas mettre de prix minimum, je veux faire une règle générale, ou alors je mets un prix minimum ».
// LA RÈGLE, la même pour tout geste automatique qui baisse ou fixe un prix (baisse par règle, acceptation / refus
// automatique, contre-offre, offres aux favoris et aux observateurs, prix posé seul, automatismes eBay) :
//   1. le PRIX MINIMUM posé sur l'article gagne toujours ;
//   2. sinon la RÈGLE GÉNÉRALE, s'il l'a posée (`vrm_regle_prix` = { v: 1, pct }, un pourcentage du prix affiché
//      qu'IL choisit, 30 à 100 ; ÉTEINTE tant qu'il ne l'a pas posée, aucune valeur inventée) : prix affiché × pct,
//      arrondi à l'euro SUPÉRIEUR ;
//   3. sinon RIEN : aucun geste automatique sur le prix de cet article, et VRM le dit sur l'article
//      (« Attention : tu n'as pas rempli ton prix minimum pour cet article »).
// Le prix d'achat ne sert JAMAIS de plancher. La règle est du code déterministe ; l'IA rédige seulement dans ce cadre.
// `sansPrixMini` est le POINT D'ENTRÉE UNIQUE de ce qui se passe sans prix minimum. Le bloc ci-dessous est recopié tel
// quel dans vinted-sync-extension/background.js et api/_lib/garde-prix-regle.js (node scripts/audit-sans-achat-10.cjs
// --recopie) — jamais modifié là-bas à la main.
// <plancher-prix-regle>
const REGLE_PRIX_CLE = 'vrm_regle_prix';
const REGLE_PRIX_BORNES = [30, 100];          // % du prix affiché qu'il peut choisir
// Le pourcentage de SA règle générale (entier 30 à 100), sinon null (éteinte, absente, illisible).
function regleGeneralePct(v) {
  const o = v && typeof v === 'object' ? v : null;
  if (!o || o.v !== 1) return null;
  const n = Number(o.pct);
  return Number.isInteger(n) && n >= REGLE_PRIX_BORNES[0] && n <= REGLE_PRIX_BORNES[1] ? n : null;
}
// SANS PRIX MINIMUM : le plancher de SA règle générale, en centimes ({ c, de: 'regle', pct }), sinon null — et null veut
// dire : aucun geste automatique sur le prix. `prixC` : le prix affiché de référence (centimes entiers > 0).
function sansPrixMini({ prixC, regle } = {}) {
  const pct = regleGeneralePct(regle);
  if (pct == null || !Number.isInteger(prixC) || prixC <= 0) return null;
  return { c: Math.ceil(prixC * pct / 10000) * 100, de: 'regle', pct };
}
// L'article est-il sans protection (ni prix minimum, ni règle générale) ? C'est le SEUL cas où VRM avertit.
function sansProtection(miniC, regle) {
  return !(Number.isInteger(miniC) && miniC > 0) && regleGeneralePct(regle) == null;
}
// </plancher-prix-regle>

export { REGLE_PRIX_CLE, REGLE_PRIX_BORNES, regleGeneralePct, sansPrixMini, sansProtection };

// Côté app : SA règle générale telle que rangée sur cet appareil (`vrm_regle_prix`, clé synchronisée de `main` — SYNC_KEYS ;
// l'extension la lit par `lireMain`). Illisible ⇒ null (éteinte). `lire` remplaçable (bancs).
export function regleGeneraleApp(lire) {
  try {
    const brut = typeof lire === 'function' ? lire(REGLE_PRIX_CLE) : (typeof localStorage !== 'undefined' ? localStorage.getItem(REGLE_PRIX_CLE) : null);
    const v = typeof brut === 'string' ? JSON.parse(brut) : brut;
    return regleGeneralePct(v) != null ? v : null;
  } catch (_) { return null; }
}
