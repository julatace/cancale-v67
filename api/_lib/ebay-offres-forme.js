// ════════════════════════════════════════════════════════════════════════════
//  LA FORME DE GetBestOffers (24 déc. 2026, lot ebay-finitions3) — pure, lue par `offresEbay` (api/_lib/ebay-gestion.js)
//  et `lireOffres` (api/_lib/ebay-stats.js).
//
//  La documentation de la Trading API (GetBestOffers, « Output ») décrit :
//    GetBestOffersResponse
//      ├ BestOfferArray › BestOffer…            ← quand la requête porte un ItemID (avec Item à la racine)
//      ├ Item
//      └ ItemBestOffersArray › ItemBestOffers… ← sans ItemID (toutes les annonces) ou par BestOfferID
//            ├ BestOfferArray › BestOffer…
//            └ Item
//  Jusqu'ici VRM ne lisait que `ItemBestOffers › BestOffers › BestOffer` — un nom (`BestOffers`) que la documentation ne
//  donne pas : sur la forme documentée, AUCUNE offre n'était lue (liste vide, statistiques à zéro). Les deux noms sont
//  acceptés (rien de ce qui marchait ne casse), une offre vue deux fois (même BestOfferID) n'est comptée qu'une fois.
//  ⚠️ NON MESURÉ sur son compte (aucune offre reçue pendant ce lot) : la forme vient de la documentation d'eBay.
// ════════════════════════════════════════════════════════════════════════════
const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? '') : String(v));

// `root` : la réponse analysée (fast-xml-parser, préfixes retirés). Rend [{ item, offres: [BestOffer…] }].
export function groupesOffres(root) {
  if (!root || typeof root !== 'object') return [];
  const groupes = [...liste(root.ItemBestOffers), ...liste(root.ItemBestOffersArray && root.ItemBestOffersArray.ItemBestOffers)];
  if (root.BestOfferArray || root.BestOffers) groupes.push({ Item: root.Item, BestOfferArray: root.BestOfferArray, BestOffers: root.BestOffers });
  const vus = new Set();
  return groupes.filter((g) => g && typeof g === 'object').map((g) => {
    const offres = [...liste(g.BestOfferArray && g.BestOfferArray.BestOffer), ...liste(g.BestOffers && g.BestOffers.BestOffer)]
      .filter((o) => { const id = texte(o && o.BestOfferID).trim(); if (!id || vus.has(id)) return false; vus.add(id); return true; });
    return { item: g.Item || null, offres };
  });
}
