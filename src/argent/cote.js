// ── ARGENT : UN CÔTÉ VINTED, UN CÔTÉ EBAY, UN CÔTÉ LES DEUX (28 déc. 2026) — module PUR ───────────────────────────────────
// Julien : « fais un côté Vinted, un côté eBay, un côté les deux ». AUCUNE règle neuve : un côté garde les lignes de SA plateforme
// parmi celles que les règles d'hier ont déjà comptées (`ventesFaites` pour Vendu, `ventesDeclarables` pour Reçu — eBay au montant
// reçu `totalDueSeller − totalMarketplaceFee`, une autre devise ou des frais inconnus déjà écartés et dits par ces règles). Rien
// n'est recompté, rien n'est ajouté : Vinted + eBay (+ les autres sites déjà comptés) = « Les deux », au centime.
// Le bénéfice d'un côté : SA rangée de « Par site » (`beneficeParSite`, la même règle) — avant les dépenses, qui ne sont d'aucun site.
// Le porte-monnaie (En attente, Disponible) est celui de Vinted : sur le côté eBay il n'existe pas (dit, jamais « 0 »).
export const COTES = ['vinted', 'ebay', 'tous'];
export const CLE_COTE = 'vrm_argent_cote';   // un choix d'affichage, sur CET appareil (jamais synchronisé)
const PLATEFORME = { vinted: 'Vinted', ebay: 'eBay' };
export const coteValide = (c) => (COTES.includes(c) ? c : 'tous');
export const plateformeDuCote = (c) => PLATEFORME[c] || null;

// Les lignes d'un côté (`site` : la plateforme de la ligne, celle de `listeVendu` / `listeRecu`). Pas lu (null) reste pas lu.
export function duCote(L, cote) {
  const p = plateformeDuCote(cote);
  if (!Array.isArray(L) || !p) return L;
  return L.filter((l) => l && l.site === p);
}

// Les sites présents dans des lignes lues (pour savoir s'il y a deux côtés, et si « Les deux » porte aussi d'autres sites).
export function sitesDe(...listes) {
  const s = new Set();
  for (const L of listes) for (const l of (Array.isArray(L) ? L : [])) if (l && l.site) s.add(String(l.site));
  return s;
}
// Le choix n'a de sens que si les DEUX plateformes ont des ventes lues ; « Les deux » se dit « Tous les sites » quand d'autres sites
// (Leboncoin, Vestiaire) sont comptés eux aussi.
// ⚠️ (31 déc., Julien : « ça me montre mon chiffre d'affaires Vinted alors que j'ai fait 0 € sur eBay ») `relies` : les sites où un compte est
// RELIÉ ({ vinted, ebay } ou une liste) — eBay relié sans aucune vente a SON côté, à 0 €, au lieu de disparaître derrière les totaux de Vinted.
const relie = (relies, s) => (Array.isArray(relies) ? relies.includes(s) : !!(relies && relies[s] === true));
export function choixCotes(sites, relies = null) {
  const S = new Set(sites || []);
  for (const [k, p] of Object.entries(PLATEFORME)) if (relie(relies, k)) S.add(p);
  if (!(S.has('Vinted') && S.has('eBay'))) return null;
  return { autres: [...S].some((x) => x !== 'Vinted' && x !== 'eBay') };
}

// Le bénéfice d'un côté : sa rangée de la répartition (`R.parSite`), sinon « pas su » (null). Jamais un 0 inventé.
// `aucune` : ce côté est LU et n'a aucune vente ⇒ 0 (un 0 lu), jamais « — ».
export function beneficeDuCote(R, cote, { aucune = false } = {}) {
  const p = plateformeDuCote(cote);
  if (!p || !R || !Array.isArray(R.parSite)) return null;
  const x = R.parSite.find((s) => s && s.site === p);
  if (!x) return aucune ? { net: 0, n: 0, nCout: 0, aucune: true } : { net: null, n: 0, nCout: 0 };
  return { net: x.net == null ? null : x.net, n: x.n || 0, nCout: x.nCout || 0, ca: x.ca == null ? null : x.ca };
}
