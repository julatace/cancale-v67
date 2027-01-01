// ── LES FAVORIS DE CHAQUE SITE, POUR LE CHOIX DU MENU (31 déc. 2026) ─────────────────────────────────────────────────
// Le nombre LU par l'écran Annonces (`vrm_vues_favoris`, src/vuesFavoris.js : favoris Vinted, observateurs eBay des annonces en
// ligne). Aucune règle neuve, aucune lecture de plus. Pas lu, ou lu pour aucune annonce ⇒ null (« — »), jamais 0 ; une partie
// seulement des annonces lue ⇒ `partiel` (« au moins »).
export function favorisParSite(pub) {
  const un = (site) => {
    const s = pub && pub.parSite && pub.parSite[site]; const f = s && s.favoris;
    if (!f || !Number.isFinite(f.total) || !(f.n > 0)) return null;
    return { n: f.total, partiel: Number.isFinite(s.n) && f.n < s.n };
  };
  return { vinted: un('vinted'), ebay: un('ebay') };
}
