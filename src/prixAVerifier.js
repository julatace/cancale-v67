// ════════════════════════════════════════════════════════════════════════════
//  UN PRIX BAISSÉ SUR VINTED, HORS DE VRM, QUI MET L'ARTICLE EN DANGER (24 déc. 2026, proposition 113)
// ════════════════════════════════════════════════════════════════════════════
//  Une faute de frappe sur le téléphone (19 € au lieu de 190 €) vend l'article à perte. Le journal des prix LUS
//  (`vrm_prix_lus`, src/historiquePrix.js) voit chaque prix du dressing ; ici, une BAISSE lue que VRM n'a pas faite
//  (absente de `vinted_prix_historique`, ses prix changés et relus) et qui tombe :
//   · sous le PRIX MINIMUM posé sur l'article (`mini`) ;
//   · ou dix fois plus bas que le prix lu juste avant (×10, la faute de frappe — la même borne que la garde du prix,
//     src/gardePrix.js `frappe`) ;
//   · ou sous le PRIX D'ACHAT saisi : c'est une INFORMATION (« tu vendrais à perte »), jamais un plancher — le prix d'achat
//     ne sert jamais de plancher à un geste automatique (décision du 23 déc., src/plancherPrix.js) et rien d'automatique
//     ne part ici.
//  Le geste « Remettre l'ancien prix » est SON toucher, confirmé, par la porte de l'extension (commande `modifier`) ;
//  « C'est voulu » range CETTE baisse (par annonce ET date de lecture) : une autre baisse se redira.
//  IDENTITÉ seulement (§5) : l'identifiant de l'annonce. « Pas su » (journal sans le prix actuel, un seul point lu) ⇒ rien.
//  Module PUR : scripts/audit-propositions-101.cjs l'EXÉCUTE.
// ════════════════════════════════════════════════════════════════════════════

export const CLE_PRIX_VERIFIES = 'vrm_prix_a_verifier_vus';
export const FENETRE_PRIX_MS = 14 * 86400000;
// Une baisse faite par VRM est notée au moment du geste ; la lecture qui la voit vient après. Marge pour les horloges.
const MARGE_MS = 10 * 60000;
const str = (v) => String(v == null ? '' : v).trim();
const entier = (v) => (Number.isInteger(v) && v > 0 ? v : null);
const centimes = (v) => { const n = Number(typeof v === 'string' ? v.replace(',', '.') : v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const msDe = (v) => { if (Number.isFinite(Number(v)) && String(v).trim() !== '') return Number(v); const t = Date.parse(String(v || '')); return Number.isFinite(t) ? t : null; };
export const cleVu = (id, at) => str(id) + ':' + String(at);

// Une baisse faite par VRM (Republier, baisse en série…) entre les deux lectures, arrivée au prix lu.
function faiteParVrm(id, prev, dernier, vrm) {
  for (const h of Array.isArray(vrm) ? vrm : []) {
    if (!h || str(h.item) !== id) continue;
    const t = msDe(h.at), c = centimes(h.apres);
    if (t == null || c == null || c !== dernier[1]) continue;
    if (t >= prev[0] - MARGE_MS && t <= dernier[0] + MARGE_MS) return true;
  }
  return false;
}

// `annonces` : les annonces EN LIGNE [{ id, uid, num, titre, photo, prixC }] ; `journal` : `vrm_prix_lus` ; `vrm` :
// `vinted_prix_historique` ; `miniDe(id)`, `achatDe(id)` : centimes ou null ; `vus` : { [cleVu]: ms }.
// Rend [{ id, uid, num, titre, photo, avantC, apresC, at, raisons, miniC, achatC }], la plus récente d'abord.
export function prixAVerifier({ annonces, journal, vrm = [], miniDe = () => null, achatDe = () => null, vus = {}, maintenant = Date.now() } = {}) {
  const A = journal && journal.v === 1 && journal.a && typeof journal.a === 'object' ? journal.a : null;
  if (!A || !Array.isArray(annonces)) return [];
  const out = [];
  for (const it of annonces) {
    if (!it || it.id == null) continue;
    const id = str(it.id);
    const pts = Array.isArray(A[id]) ? A[id].filter((p) => Array.isArray(p) && Number.isFinite(Number(p[0])) && entier(Number(p[1]))).map((p) => [Number(p[0]), Number(p[1])]) : [];
    if (pts.length < 2) continue;
    const dernier = pts[pts.length - 1], prev = pts[pts.length - 2];
    // Le journal doit dire le prix AFFICHÉ maintenant (sinon il est en retard : pas su).
    if (entier(it.prixC) == null || dernier[1] !== it.prixC) continue;
    if (!(dernier[1] < prev[1])) continue;
    if (maintenant - dernier[0] > FENETRE_PRIX_MS || dernier[0] > maintenant + MARGE_MS) continue;
    if (vus && vus[cleVu(id, dernier[0])]) continue;
    if (faiteParVrm(id, prev, dernier, vrm)) continue;
    const miniC = entier(miniDe(id)), achatC = entier(achatDe(id));
    const raisons = [];
    if (miniC != null && dernier[1] < miniC) raisons.push('mini');
    const r = prev[1] / dernier[1];
    if (r >= 9.5 && r <= 10.5) raisons.push('frappe');
    if (achatC != null && dernier[1] < achatC) raisons.push('achat');
    if (!raisons.length) continue;
    out.push({ id, uid: str(it.uid), num: str(it.num), titre: str(it.titre), photo: it.photo || null, avantC: prev[1], apresC: dernier[1], at: dernier[0], raisons, miniC, achatC });
  }
  return out.sort((a, b) => b.at - a.at);
}

// « C'est voulu » : la baisse rangée (une copie ; les plus vieilles de 60 jours partent).
export function marquerVu(vus, id, at, maintenant = Date.now()) {
  const o = {};
  for (const [k, t] of Object.entries(vus && typeof vus === 'object' ? vus : {})) if (Number(t) > maintenant - 60 * 86400000) o[k] = Number(t);
  o[cleVu(id, at)] = maintenant;
  return o;
}
