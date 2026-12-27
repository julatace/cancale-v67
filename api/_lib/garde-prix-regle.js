// LE GARDE-FOU SUR LE PRIX, côté serveur (eBay `revise`) — COPIE FABRIQUÉE de src/gardePrix.js par
// `node scripts/audit-garde-prix.cjs --recopie`. Ne pas modifier ici : modifier src/gardePrix.js puis recopier.
// (23 déc.) Le plancher sans prix minimum (SA règle générale) : COPIE de src/plancherPrix.js (node scripts/audit-sans-achat-10.cjs --recopie).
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
// LE PRIX DE RÉFÉRENCE de SA règle générale : le PLUS HAUT prix affiché jamais vu pour CETTE annonce (clé « site:id »),
// jamais redescendu — sinon chaque baisse faite par VRM redescendrait le plancher (80 % de 100 €, puis 80 % de 85 €…) et une
// offre sous le plancher qu'il a posé passerait. UNE règle pour TOUS les gestes (baisse, offres, contre-offres, paliers,
// republication, publier ailleurs, eBay) ; rangée dans une ligne SYNCHRONISÉE (`vrm_prix_ref`, { v: 1, refs }), la même
// pour l'extension (chaque ordinateur) et le serveur (eBay). `refs` illisible ⇒ seul le prix affiché compte.
const PRIX_REF_LIGNE = 'vrm_prix_ref';
const PRIX_REF_MAX = 5000;
function prixReferenceDe(refs, cle, prixC) {
  const p = Number.isInteger(prixC) && prixC > 0 ? prixC : 0;
  const v = refs && typeof refs === 'object' && cle ? Number(refs[String(cle)]) : 0;
  const r = Math.max(p, Number.isInteger(v) && v > 0 ? v : 0);
  return r > 0 ? r : null;
}
// Fusionner deux tables de références : le plus haut gagne, toujours (deux ordinateurs ne se contredisent jamais).
function fusionPrixRef(a, b) {
  const out = {};
  for (const t of [a, b]) if (t && typeof t === 'object') for (const k in t) { const v = Number(t[k]); if (Number.isInteger(v) && v > 0 && !(out[k] >= v)) out[k] = v; }
  const k = Object.keys(out); for (let i = 0; i < k.length - PRIX_REF_MAX; i++) delete out[k[i]];
  return out;
}
// </plancher-prix-regle>
// <garde-prix-regle>
const GARDE_SEUIL_DEFAUT = 40;
const GARDE_SEUIL_BORNES = [10, 90];
const GARDE_RAISONS = ['zero', 'plancher', 'chute', 'frappe', 'actuel-inconnu', 'plancher-pas-lu'];
// Le seuil réglé (un entier de 10 à 90), sinon le défaut.
function gardeSeuil(v) {
  const n = Number(v && typeof v === 'object' ? v.seuil : v);
  return Number.isInteger(n) && n >= GARDE_SEUIL_BORNES[0] && n <= GARDE_SEUIL_BORNES[1] ? n : GARDE_SEUIL_DEFAUT;
}
// Des euros (nombre, « 45,50 », `{ amount }`) en centimes entiers, sinon null.
function gardeCentimes(v) {
  if (v == null || v === '') return null;
  const n = Number(typeof v === 'object' ? v.amount : String(v).replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null;
}
// Le plancher en centimes : le prix mini, sinon SA règle générale (`sansPrixMini` : { prixC, regle }), sinon null.
// (23 déc.) Le second argument n'est plus un prix d'achat : un nombre y est IGNORÉ (l'achat + 10 % est retiré).
function gardePlancher(miniC, sans) {
  if (Number.isInteger(miniC) && miniC > 0) return { c: miniC, de: 'mini' };
  return sans && typeof sans === 'object' ? sansPrixMini(sans) : null;
}
// La règle. `prixC` : le prix FINAL qui partirait ; `actuelC` : le prix actuel LU (annonce) ; `plancher` :
// { c, de } ou null ; `mode` : 'main' (SON geste, confirmable) | 'auto' (tout le reste) ; `confirmeC` : le
// prix qu'il a confirmé, en centimes. Rend { ok, raisons, aConfirmer, bloque, … }.
function gardePrixRegle({ prixC, actuelC = null, plancher = null, plancherLu = true, seuil = GARDE_SEUIL_DEFAUT, mode = 'auto', confirmeC = null, accordPlancher = false } = {}) {
  const s = gardeSeuil(seuil);
  const m = mode === 'main' ? 'main' : 'auto';
  const raisons = [];
  const p = Number.isInteger(prixC) ? prixC : NaN;
  const a = Number.isInteger(actuelC) && actuelC > 0 ? actuelC : null;
  const pl = plancher && Number.isInteger(plancher.c) && plancher.c > 0 ? plancher : null;
  if (!(p > 0)) raisons.push('zero');
  else {
    if (pl && p < pl.c) raisons.push('plancher');
    if (a != null) {
      // (27 déc., audit) `accordPlancher` : la réponse à une OFFRE d'acheteur, au plancher POSÉ PAR LUI ou au-dessus — ce plancher est déjà son accord.
      if (p * 100 < a * (100 - s) && !(accordPlancher === true && pl && p >= pl.c)) raisons.push('chute');
      const r = a / p;
      if ((r >= 9.5 && r <= 10.5) || (r >= 1 / 10.5 && r <= 1 / 9.5)) raisons.push('frappe');
    } else if (m === 'auto') raisons.push('actuel-inconnu');
    if (plancherLu === false && m === 'auto') raisons.push('plancher-pas-lu');
  }
  const confirmable = raisons.length > 0 && !raisons.includes('zero') && !raisons.includes('actuel-inconnu') && !raisons.includes('plancher-pas-lu');
  const confirme = m === 'main' && confirmable && Number.isInteger(confirmeC) && confirmeC === p;
  const ok = raisons.length === 0 || confirme;
  return {
    ok, raisons, mode: m, seuil: s, confirme,
    prixC: p > 0 ? p : (Number.isFinite(p) ? p : null), actuelC: a,
    plancherC: pl ? pl.c : null, plancherDe: pl ? pl.de : null,
    chutePct: a != null && p > 0 ? Math.round((1 - p / a) * 100) : null,
    aConfirmer: !ok && m === 'main' && confirmable,
    bloque: !ok && !(m === 'main' && confirmable),
  };
}
// La phrase (française : le journal du fond et la notification ; l'écran passe par ses propres textes).
function gardePhrase(g) {
  const e = (c) => (Number.isInteger(c) ? (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €' : '—');
  if (!g || g.ok) return '';
  if (g.raisons.includes('zero')) return 'un prix de 0 € ou moins ne part jamais';
  const q = g.actuelC != null ? `${e(g.prixC)} au lieu de ${e(g.actuelC)}` : e(g.prixC);
  const pourquoi = [];
  if (g.raisons.includes('frappe')) pourquoi.push('une faute de frappe probable (×10)');
  if (g.raisons.includes('plancher')) pourquoi.push(`sous ${g.plancherDe === 'mini' ? 'ton prix mini' : 'ta règle générale'} (${e(g.plancherC)})`);
  if (g.raisons.includes('chute')) pourquoi.push(`${g.chutePct} % sous le prix actuel (seuil ${g.seuil} %)`);
  if (g.raisons.includes('actuel-inconnu')) pourquoi.push('le prix actuel n’est pas lu');
  if (g.raisons.includes('plancher-pas-lu')) pourquoi.push('ton prix mini n’a pas pu être relu');
  return `${q} : ${pourquoi.join(', ')}`;
}
// </garde-prix-regle>
export { REGLE_PRIX_CLE, regleGeneralePct, sansPrixMini, sansProtection, PRIX_REF_LIGNE, prixReferenceDe, fusionPrixRef, GARDE_SEUIL_DEFAUT, gardeSeuil, gardeCentimes, gardePlancher, gardePrixRegle, gardePhrase };
