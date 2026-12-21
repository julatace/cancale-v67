// ═══════════════════════════════════════════════════════════════════════════
// LES PHOTOS D'UN ARTICLE À REPUBLIER SUR LEBONCOIN (21 déc., repub-lbc-photos, ext. `repubretoucheslbc`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien a validé que SES retouches de « Republier » (tourner, recadrer, retirer, réordonner) valent aussi sur Leboncoin.
// Sur Leboncoin, republier = le panneau de l'extension (SA confirmation « sans retour ») : l'app ne lance rien. La feuille
// « Republier » d'un article Leboncoin montre ses photos, il les retouche, puis SON plan est RANGÉ dans la ligne
// `vrm_repub_photos_lbc` de SA session (sous l'identifiant de l'annonce Leboncoin), et le panneau s'ouvre. L'extension relit
// le plan AVANT toute suppression et le pose sur la copie PAR IDENTITÉ (même liste photo pour photo, sinon rien n'est
// supprimé et c'est dit) — vinted-sync-extension/background.js `planPhotosRepubLbc`.
//
// LES PHOTOS MONTRÉES sont celles que la remise publiera (même règle que l'extension, `copieRepubLbc`) :
//   · l'article a UNE annonce Vinted en ligne ⇒ la remise reprend la fiche Vinted : ses photos (src/republier/photosRepub.js) ;
//   · sinon ⇒ les photos de l'annonce Leboncoin elle-même (`lbc_listings`, lecture PROJETÉE, §4.4).
// Une lecture ratée rend `null` (« pas su », §5) : la feuille le dit, et rien ne voyage.
import { cleDePhoto, PHOTOS_REPUB_MAX } from './retouchePhoto.js';
import { lirePhotosArticle } from './photosRepub.js';

export const LIGNE_PLANS_LBC = 'vrm_repub_photos_lbc';
const PLAN_GARDE_MS = 7 * 864e5;
const HOTE_LBC = /^https:\/\/(?:[a-z0-9-]+\.)*leboncoin\.fr\//i;

// [url…] ⇒ [{ k, u }] : une photo par identité (l'adresse sans sa requête), hôte Leboncoin seulement, 20 au plus.
export function listePhotosLbc(urls, max = PHOTOS_REPUB_MAX) {
  const vues = new Map(), ordre = [];
  for (const u of Array.isArray(urls) ? urls : []) {
    if (typeof u !== 'string' || !HOTE_LBC.test(u)) continue;
    const k = cleDePhoto(u);
    if (!vues.has(k)) { vues.set(k, u); ordre.push(k); }
  }
  return ordre.slice(0, max).map((k) => ({ k, u: vues.get(k) }));
}

// `a` : { id (annonce Leboncoin), compte } ; `vinted` : { compte, id } de SON annonce Vinted en ligne, ou null.
export async function lirePhotosArticleLbc(a, { url, entetes, vinted = null, fetchFn = (typeof fetch === 'function' ? fetch : null) } = {}) {
  if (vinted && vinted.id) return lirePhotosArticle(vinted, { url, entetes, fetchFn });
  const id = String((a && a.id) || '');
  if (!/^\d{6,12}$/.test(id) || !url || typeof fetchFn !== 'function') return null;
  try {
    const r = await fetchFn(`${url}/rest/v1/app_data?id=eq.lbc_listings&select=items:data->items`, { headers: entetes(), cache: 'no-store' });
    if (!r || !r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    const items = j[0] && j[0].items && typeof j[0].items === 'object' ? j[0].items : null;
    const it = items ? items[id] : null;
    return listePhotosLbc(it && Array.isArray(it.images) ? it.images : []);
  } catch (_) { return null; }
}

// La ligne, modifiée : le plan de CETTE annonce posé (ou retiré quand il n'a rien changé), ceux de plus de 7 jours effacés.
export function lignePlansAvec(actuel, id, plan, compte = '', maintenant = Date.now()) {
  const d = actuel && typeof actuel === 'object' && !Array.isArray(actuel) ? actuel : {};
  const pl = {};
  for (const [k, v] of Object.entries(d.plans && typeof d.plans === 'object' ? d.plans : {})) if (v && typeof v === 'object' && maintenant - Number(v.at || 0) < PLAN_GARDE_MS) pl[k] = v;
  const avant = JSON.stringify(pl[id] || null);
  if (plan) pl[id] = { plan, at: maintenant, ...(compte ? { compte: String(compte).slice(0, 80) } : {}) };
  else delete pl[id];
  if (!plan && avant === 'null' && Object.keys(pl).length === Object.keys(d.plans || {}).length) return undefined;   // rien à écrire
  return { ...d, v: 1, plans: pl, at: maintenant };
}

// SON plan (ou son absence) rangé AVANT d'ouvrir le panneau. `M` : { SUPABASE_URL, sbAuth, withOwner, AUTH } (l'app) ou
// `M.garderPlanLbc` (le banc). Rend { ok } | { ok: false, raison }. Une lecture ratée n'écrit rien (comparer-et-échanger).
export async function garderPlanLbc(M, { id, compte = '', plan = null }) {
  if (M && typeof M.garderPlanLbc === 'function') return M.garderPlanLbc({ id, compte, plan });
  const owner = (M && M.AUTH && M.AUTH.user && M.AUTH.user.id) || '';
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !owner || !/^\d{6,12}$/.test(String(id || ''))) return { ok: false, raison: 'session' };
  const { modifierLigneCas } = await import('../ligneCas.js');
  const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: LIGNE_PLANS_LBC, filtre: `&owner=eq.${encodeURIComponent(owner)}`, entetes: (x) => M.sbAuth(x),
    estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o), modifier: (actuel) => lignePlansAvec(actuel, String(id), plan, compte) });
  return r && r.ok ? { ok: true } : { ok: false, raison: (r && r.raison) || 'ecriture' };
}
