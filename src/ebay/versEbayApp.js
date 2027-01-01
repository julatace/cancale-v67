// ════════════════════════════════════════════════════════════════════════════
//  VINTED → eBAY, CÔTÉ APP (1er janv. 2027, lot v22-vers-ebay) — la règle est ./versEbay.js (pure, la même que le serveur)
// ════════════════════════════════════════════════════════════════════════════
// Ici : les lectures (l'API Taxonomy par la route `parametres`, lecture seule) et ce qui se RETIENT, sur SON toucher seulement :
//   · sa réponse « quelle catégorie eBay ? » par catégorie Vinted (`vrm_correspondances`, la mémoire de « Publier partout ») ;
//   · sa réponse à une caractéristique d'eBay (`vrm_ebay_reponses`).
// Les articles suivants de la même catégorie Vinted n'ont plus rien à demander, et la publication automatique les lit aussi.
import { CLE_CORRESPONDANCES, lireMemoire, retenir } from '../correspondances.js';
import { trouverCategorieEbay, CLE_REPONSES_EBAY, lireReponses, retenirReponse } from './versEbay.js';

const TTL = 10 * 60e3;
const memo = new Map();                                  // recherche → { at, l } : une réponse LUE seulement, jamais un échec
export const __oublierRecherchesEbay = () => memo.clear();
const estId = (v) => /^\d{1,7}$/.test(String(v == null ? '' : v));

// Une recherche de catégorie chez eBay : [{ id, nom, chemin }] · [] (eBay n'a rien) · null (pas su).
export async function chercherCategoriesEbay(M, q) {
  const t = String(q || '').trim().slice(0, 80);
  if (!t) return [];
  const m = memo.get(t); if (m && Date.now() - m.at < TTL) return m.l;
  let l = null;
  try {
    if (M && typeof M.categoriesEbayPour === 'function') l = await M.categoriesEbayPour(t);
    else { const r = await M.appelEbay({ action: 'parametres', q: t }); l = r && r.j && r.j.ok && Array.isArray(r.j.categories) ? r.j.categories : null; }
  } catch (_) { l = null; }
  if (!Array.isArray(l)) return null;
  memo.set(t, { at: Date.now(), l });
  return l;
}
const lireCle = (M, k) => { try { return M && typeof M.load === 'function' ? M.load(k, null) : null; } catch (_) { return null; } };
const pretEcrire = (M) => !!(M && typeof M.save === 'function' && (typeof M.isCloudReady !== 'function' || M.isCloudReady()));
export const memoireCategorie = (M, catalogId) => (estId(catalogId) ? ((lireMemoire(lireCle(M, CLE_CORRESPONDANCES)).cat[String(catalogId)] || {}).ebay || null) : null);
export const memoireReponses = (M) => lireReponses(lireCle(M, CLE_REPONSES_EBAY));

// LA PROPOSITION pour un article : { etat, choix, candidats, requete } (voir `jugerCategories`). `choix` est posé dès qu'eBay propose
// quelque chose ; `aVerifier` : tout, sauf SA réponse passée. 'passu' ⇒ eBay n'a pas répondu (« Réessayer »).
export async function proposerCategorieEbay(M, { catalogId = '', chemin = '', titre = '' } = {}) {
  let ch = String(chemin || '');
  if (!ch && estId(catalogId)) { try { ch = (await import('./arbreVinted.js')).cheminArbreVinted(catalogId); } catch (_) { ch = ''; } }
  const r = await trouverCategorieEbay({ memoire: memoireCategorie(M, catalogId), catalogId: estId(catalogId) ? String(catalogId) : '', chemin: ch, titre, chercher: (q) => chercherCategoriesEbay(M, q) });
  return { ...r, aVerifier: r.etat !== 'memoire' };
}
// SA réponse : la catégorie eBay de CETTE catégorie Vinted. Rend false si rien n'a pu être retenu (elle vaut quand même pour l'article).
export function retenirCategorieEbay(M, catalogId, c) {
  if (!estId(catalogId) || !c || !/^\d{1,9}$/.test(String(c.id || '')) || !pretEcrire(M)) return false;
  M.save(CLE_CORRESPONDANCES, retenir(lireCle(M, CLE_CORRESPONDANCES), String(catalogId), 'ebay', 'categorie', { id: String(c.id), nom: String(c.nom || ''), chemin: String(c.chemin || '') }));
  return true;
}
// SES réponses aux caractéristiques : [{ nom, valeur }] dans SA catégorie eBay.
export function retenirAspectsEbay(M, { categorie = '', reponses = [], faits = {}, vintedId = '' } = {}) {
  if (!reponses.length || !pretEcrire(M)) return false;
  let b = lireCle(M, CLE_REPONSES_EBAY);
  for (const r of reponses) b = retenirReponse(b, { categorie, nom: r.nom, valeur: r.valeur, faits, vintedId, cle: r.cle || '' });
  M.save(CLE_REPONSES_EBAY, b);
  return true;
}
