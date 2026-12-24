// ════════════════════════════════════════════════════════════════════════════
//  L'ARBRE DES CATÉGORIES D'eBAY, TEL QU'eBAY LE SERT (16 déc., fiche-sites)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « toutes les catégories de tous les sites pour pouvoir les sélectionner en amont […] pas des écritures ».
// LECTURE SEULE, sur SON clic « Charger les catégories d'eBay » : la Taxonomy API (`get_default_category_tree_id`, puis
// `get_category_tree/{id}`) du marché de SON compte. L'arbre entier pèse plusieurs Mo : on n'en garde que ce que la fiche
// montre — [identifiant, nom, parent, feuille] — dans l'ordre d'eBay. Rien n'est deviné : une forme inconnue ⇒ `null`.
// La route le RENVOIE ; l'app le range (`ebay_categories`, avec sa date de lecture et la version de l'arbre d'eBay).

import { fetchAvecDelai } from './fetch-delai.js';

const MAX = 60000;
// La réponse de `get_category_tree` ⇒ { racine, version, noeuds: [[id, nom, parentId, 0|1]] } · null.
export function compacterArbreEbay(data) {
  const r = data && typeof data === 'object' ? data.rootCategoryNode : null;
  if (!r || typeof r !== 'object' || !r.category) return null;
  const racine = String(r.category.categoryId == null ? '' : r.category.categoryId);
  if (!/^\d{1,9}$/.test(racine)) return null;
  const noeuds = [];
  // Parcours en largeur (l'ordre d'eBay, niveau par niveau), sans récursion (un arbre profond ne fait pas sauter la pile).
  const file = (Array.isArray(r.childCategoryTreeNodes) ? r.childCategoryTreeNodes : []).map((n) => [n, racine]);
  for (let i = 0; i < file.length && noeuds.length < MAX; i++) {
    const [n, parent] = file[i];
    const c = n && n.category;
    const id = c ? String(c.categoryId == null ? '' : c.categoryId) : '';
    const nom = c ? String(c.categoryName == null ? '' : c.categoryName).replace(/\s+/g, ' ').trim().slice(0, 120) : '';
    if (!/^\d{1,9}$/.test(id) || !nom) continue;
    const enfants = Array.isArray(n.childCategoryTreeNodes) ? n.childCategoryTreeNodes : [];
    noeuds.push([id, nom, parent, n.leafCategoryTreeNode === true || !enfants.length ? 1 : 0]);
    for (const e of enfants) file.push([e, id]);
  }
  return noeuds.length ? { racine, version: String(data.categoryTreeVersion || ''), noeuds } : null;
}

// L'action `categories` de api/ebay.js : { ok, arbre (id), marche, version, racine, noeuds } · une raison.
// L'arbre entier pèse plusieurs Mo : sa lecture a 45 s (la route en a 60), pas les 10 s des petites lectures.
async function lireGros(url, token, H, f) {
  try {
    const r = await f(url, { headers: Object.assign({ Authorization: `Bearer ${token}`, Accept: 'application/json' }, H) }, 45000);
    if (!r.ok) return { ok: false, status: r.status };
    return { ok: true, data: await r.json() };
  } catch (_) { return { ok: false, status: 0 }; }
}
export async function lireArbreEbay(ctx, { jetonDe, ebayJson, EBAY_API, marche, lecteur: f = fetchAvecDelai }) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason || 'jeton', error: at.error || '' } };
  const L = (marche && marche.langue) || 'fr-FR';   // (24 déc., ebay-p0) la langue DU SITE, pas le français partout
  const H = { 'Accept-Language': L, 'Content-Language': L };
  const MKT = marche.marketplace;
  const t = await ebayJson(`${EBAY_API}/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${encodeURIComponent(MKT)}`, at.token, H);
  const treeId = t && t.ok && t.data && /^\d{1,6}$/.test(String(t.data.categoryTreeId || '')) ? String(t.data.categoryTreeId) : '';
  if (!treeId) return { status: 502, body: { ok: false, reason: 'arbre-pas-lu', error: 'eBay n\'a pas dit quel arbre de catégories sert ton marché — rien n\'est rangé.' } };
  const a = await lireGros(`${EBAY_API}/commerce/taxonomy/v1/category_tree/${treeId}`, at.token, H, f);
  const c = a && a.ok ? compacterArbreEbay(a.data) : null;
  if (!c) return { status: 502, body: { ok: false, reason: 'arbre-pas-lu', error: 'L\'arbre des catégories d\'eBay n\'a pas pu être lu — rien n\'est rangé.' } };
  return { status: 200, body: { ok: true, arbre: treeId, marche: MKT, version: c.version, racine: c.racine, noeuds: c.noeuds } };
}
