// ═══ CE QUI MANQUE À UNE ANNONCE eBay, SANS LA « COMPLIANCE API » (1er janv. 2027) ═══════════════════════════════
// eBay a ARRÊTÉ la Compliance API (`/sell/compliance/v1/…`) le 30 mars 2026 : developer.ebay.com/develop/get-started/api-deprecation-status.
// VRM lui demandait les caractéristiques manquantes ; depuis, « pas su » partout (santé du compte, diagnostic, « Corriger »).
// Source d'aujourd'hui, officielle : Taxonomy `get_item_aspects_for_category` (les caractéristiques qu'eBay EXIGE dans la
// catégorie, `aspectConstraint.aspectRequired`, ou exigera : `expectedRequiredByDate`) comparée à celles que porte
// l'annonce (`GetItem` → `ItemSpecifics`).
//   · « manque » : exigée par eBay et absente de l'annonce. Jamais une caractéristique seulement conseillée.
//   · « suggestions » : les valeurs de la LISTE d'eBay écrites mot pour mot dans le TITRE de l'annonce. Un nombre seul
//     (« 42 ») ou un sigle de 1-2 lettres ne compte que précédé de « taille », « pointure », « EU »… : « Air Max 90 »
//     n'est pas une pointure. Rien dans le titre ⇒ aucune suggestion (§2.3 : rien d'inventé) ; c'est SON toucher qui écrit.
// La réponse garde la forme que lisaient les écrans. `null` = pas su, jamais « rien ne manque ».
const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9.,/]+/g, ' ').trim();
const CAT = /^\d{1,10}$/;
const CONTEXTE = '(?:taille|pointure|size|eu|eur|fr|t|p|talla|numero|taglia|misura|grosse|gr)';
const echappe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const DUREE_ASPECTS_MS = 24 * 3600000;

export function valeursDuTitre(titre, valeurs) {
  const t = norm(titre); if (!t) return [];
  const vues = [];
  for (const v of liste(valeurs)) {
    const n = norm(v); if (!n) continue;
    const court = /^[\d.,/ ]+$/.test(n) || n.length <= 2;
    const re = court ? new RegExp(`(?:^| )${CONTEXTE} ?${echappe(n)}(?= |$)`) : new RegExp(`(?:^| )${echappe(n)}(?= |$)`);
    if (re.test(t) && !vues.some((x) => x.n === n)) vues.push({ v: String(v), n });
  }
  // « Air Max » ne se propose pas à côté de « Air Max 90 » : la plus précise seule.
  return vues.filter((x) => !vues.some((y) => y !== x && (' ' + y.n + ' ').includes(' ' + x.n + ' '))).map((x) => x.v).slice(0, 5);
}
// `annonce` : { titre, specs } ; `aspects` : la réponse de Taxonomy. null = pas su.
export function manquesAnnonce(annonce, data) {
  if (!annonce || !annonce.specs || !data || !Array.isArray(data.aspects)) return null;
  const remplies = new Set(Object.entries(annonce.specs).filter(([, v]) => liste(v).length).map(([n]) => norm(n)));
  const out = { manque: [], suggestions: {}, epid: '' };
  for (const a of data.aspects) {
    const nom = String((a && a.localizedAspectName) || '').trim(), c = (a && a.aspectConstraint) || {};
    if (!nom || (c.aspectRequired !== true && !c.expectedRequiredByDate) || remplies.has(norm(nom))) continue;
    out.manque.push(nom);
    const vs = valeursDuTitre(annonce.titre, liste(a.aspectValues).map((x) => x && x.localizedValue).filter(Boolean));
    if (vs.length) out.suggestions[nom] = vs;
  }
  return out;
}

// La lecture des caractéristiques d'une catégorie, gardée un jour par l'instance (elles changent rarement, et chaque
// lecture compte dans le quota de VRM). Une lecture ratée n'est jamais gardée.
export function creerAspects({ json, apiOrigin = 'https://api.ebay.com', marketplace, maintenant = () => Date.now(), garde = new Map() }) {
  const lireGarde = async (cle, lire) => {
    const g = garde.get(cle); if (g && maintenant() - g.le < DUREE_ASPECTS_MS) return g.v;
    const v = await lire(); if (v == null) return null;
    if (garde.size > 200) garde.delete(garde.keys().next().value);
    garde.set(cle, { v, le: maintenant() }); return v;
  };
  return async function aspectsDe(token, categorie) {
    if (!CAT.test(String(categorie || ''))) return null;
    const mk = typeof marketplace === 'function' ? marketplace() : marketplace;
    const arbre = await lireGarde('arbre:' + mk, async () => {
      const r = await json(`${apiOrigin}/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${mk}`, token);
      return r.ok && r.data && /^\d{1,6}$/.test(String(r.data.categoryTreeId || '')) ? String(r.data.categoryTreeId) : null;
    });
    if (arbre == null) return null;
    return lireGarde(`${arbre}:${categorie}`, async () => {
      const r = await json(`${apiOrigin}/commerce/taxonomy/v1/category_tree/${arbre}/get_item_aspects_for_category?category_id=${categorie}`, token);
      return r.ok && r.data && Array.isArray(r.data.aspects) ? { aspects: r.data.aspects } : null;
    });
  };
}
