// ── src/navigation/relie.js — « Seulement sur Vinted / Sur les deux » dans l'espace d'un site (23 déc., navigation « comme Boursorama ») ──
// Décision de Julien (docs/passation/2026-12-23-vinted-ebay-archi.md §6) : sur chaque annonce, les pastilles des sites (pleine = en ligne
// là-bas, creuse = absente) ; dans l'espace d'un site, un filtre « Seulement sur <ce site> » / « Sur les deux ». Module PUR.
// La présence d'un article sur un site est SON champ `sites` (les annonces reliées par IDENTITÉ, §5) : jamais une ressemblance ; un
// article sans `sites` lisible n'est rangé dans aucun des deux choix (« pas su » ne vaut ni « seul » ni « les deux »).
export const CHOIX_RELIE = Object.freeze(['seul', 'deux']);

// (29 déc., coutures) `sitesTous` d'abord : dans l'espace d'un site, l'écran restreint les annonces de l'article à CE site (`sites` ne
// garde que lui) ; « Aussi sur eBay » se juge sur TOUS les sites où l'article est en annonce (src/ecrans/AnnoncesEgalite.jsx `modeleSC`).
const sitesDe = (a) => (a && Array.isArray(a.sitesTous) ? a.sitesTous : a && Array.isArray(a.sites) ? a.sites : null);
// `site` : l'espace ; `autres` : les autres sites PROUVÉS du vendeur.
export function estRelie(a, choix, site, autres) {
  const s = sitesDe(a); if (!s || !s.includes(site)) return false;
  const ailleurs = (autres || []).some((x) => x !== site && s.includes(x));
  return choix === 'seul' ? !ailleurs : choix === 'deux' ? ailleurs : true;
}
export function filtrerRelie(articles, choix, site, autres) {
  const l = Array.isArray(articles) ? articles : [];
  return CHOIX_RELIE.includes(choix) && site ? l.filter((a) => estRelie(a, choix, site, autres)) : l;
}
// Le nombre de chaque choix (le nombre dit sa liste) : { seul, deux }.
export function comptesRelie(articles, site, autres) {
  const l = Array.isArray(articles) ? articles : [];
  return { seul: l.filter((a) => estRelie(a, 'seul', site, autres)).length, deux: l.filter((a) => estRelie(a, 'deux', site, autres)).length };
}
