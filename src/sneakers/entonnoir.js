// ═════════════════════════════════════════════════════════════════════════════
//  L'ENTONNOIR VUES → FAVORIS → VENTE, PAR MODÈLE (28 nov. 2026, lot sneakers-cote)
// ═════════════════════════════════════════════════════════════════════════════
// Une LECTURE de ce qui existe déjà : les annonces de ses dressings (vues `view_count`, favoris `favourite_count`,
// fermée `is_closed`) et ses ventes reliées à l'annonce PAR IDENTITÉ (`item_id` de la vente = `id` de l'annonce,
// §5). Regroupé par référence fabricant (posée sur le N°, sinon l'unique du titre) ; sans référence ⇒ un groupe
// « sans référence » compté à part (jamais réparti par ressemblance).
// « Pas su ne vaut pas 0 » : une annonce aux vues pas lues n'entre pas dans la somme des vues, et la couverture
// le dit (« vues lues sur 12 annonces sur 15 »). Module PUR. Exécuté par scripts/audit-sneakers.cjs.
// ═════════════════════════════════════════════════════════════════════════════
import { refEffective } from './reference.js';

const nb = (v) => (Number.isFinite(v) && v >= 0 ? v : null);

// annonces : [{ id, titre, vues, favoris, fermee, ref (posée, par son N°) }]
// idsVendus : Set des id d'annonce dont une VENTE est prouvée (par identité)
// Rend [{ ref, annonces, vues, nVues, favoris, nFavoris, ventes, tauxFavoris, tauxVente }] trié par annonces,
// plus le groupe '' (sans référence) en dernier.
export function entonnoirParModele(annonces, idsVendus) {
  const g = new Map();
  for (const a of annonces || []) {
    if (!a || a.id == null) continue;
    const r = refEffective(a.ref, a.titre).ref;
    const x = g.get(r) || { ref: r, annonces: 0, vues: 0, nVues: 0, favoris: 0, nFavoris: 0, ventes: 0 };
    x.annonces++;
    const v = nb(a.vues), f = nb(a.favoris);
    if (v != null) { x.vues += v; x.nVues++; }
    if (f != null) { x.favoris += f; x.nFavoris++; }
    if (idsVendus && idsVendus.has(String(a.id))) x.ventes++;
    g.set(r, x);
  }
  const l = [...g.values()].map((x) => ({ ...x,
    // Les taux ne se calculent que sur une couverture COMPLÈTE de l'étape d'avant (sinon « — »).
    tauxFavoris: x.nVues === x.annonces && x.nFavoris === x.annonces && x.vues > 0 ? x.favoris / x.vues : null,
    tauxVente: x.annonces > 0 ? x.ventes / x.annonces : null }));
  return l.sort((a, b) => (a.ref === '') - (b.ref === '') || b.annonces - a.annonces || a.ref.localeCompare(b.ref));
}

// ═════════════════════════════════════════════════════════════════════════════
//  L'ENTONNOIR SUR TOUS LES SITES (28 nov. 2026, lot cote-entonnoir-prix — Julien : « fais le reste »)
// ═════════════════════════════════════════════════════════════════════════════
// Vinted, Leboncoin, eBay, Vestiaire, avec ce que CHAQUE site fournit (`FOURNIT`, la même vérité que `PARITE` de
// src/articles/modele.js — l'audit le vérifie) : Vestiaire ne donne pas les vues ⇒ « — » et c'est DIT, jamais 0 ;
// sur eBay les « favoris » sont les observateurs (watchers). Une vente compte par IDENTITÉ de l'annonce sur SON site
// (`site:id` : Vinted `item_id`, eBay `legacyItemId`, Leboncoin `itemId`, Vestiaire `productId`) ; les ventes d'un site
// pas lues ⇒ ce site dit « — » pour les ventes, et les taux qui en dépendent aussi.
export const FOURNIT = Object.freeze({
  vinted: Object.freeze({ vues: true, favoris: true }),
  leboncoin: Object.freeze({ vues: true, favoris: true }),
  ebay: Object.freeze({ vues: false, favoris: true }),         // favoris = observateurs ; (22 déc., PARITE) aucune vue lue chez eBay
  vestiaire: Object.freeze({ vues: false, favoris: true }),
});
const SITES_E = Object.keys(FOURNIT);
const nouveau = () => ({ annonces: 0, vues: 0, nVues: 0, favoris: 0, nFavoris: 0, ventes: 0, nVentesSu: 0 });
const ajouter = (x, a, vendu, ventesLues) => {
  x.annonces++;
  const f = FOURNIT[a.site] || { vues: false, favoris: false };
  const v = f.vues ? nb(a.vues) : null, fa = f.favoris ? nb(a.favoris) : null;
  if (v != null) { x.vues += v; x.nVues++; }
  if (fa != null) { x.favoris += fa; x.nFavoris++; }
  if (ventesLues) { x.nVentesSu++; if (vendu) x.ventes++; }
};
const finir = (x) => ({ ...x,
  vues: x.nVues ? x.vues : null, favoris: x.nFavoris ? x.favoris : null, ventes: x.nVentesSu ? x.ventes : null,
  tauxFavoris: x.nVues === x.annonces && x.nFavoris === x.annonces && x.vues > 0 ? x.favoris / x.vues : null,
  tauxVente: x.nVentesSu === x.annonces && x.annonces > 0 ? x.ventes / x.annonces : null });

// annonces : [{ site, id, titre, vues, favoris, ref (posée, par son N°) }]
// vendus : Set des `site:id` d'annonce dont une VENTE est prouvée (par identité)
// ventesLues : { [site]: true } — les ventes de ce site sont-elles lues ? (absent ⇒ pas su)
// site : '' (tous) ou un site — ne garde que ses annonces.
// Rend [{ ref, annonces, vues|null, nVues, favoris|null, nFavoris, ventes|null, nVentesSu, tauxFavoris, tauxVente,
//         parSite: { [site]: même forme + vuesFournies } }], le groupe '' (sans référence) en dernier.
export function entonnoirSites(annonces, vendus, ventesLues = {}, { site = '' } = {}) {
  const g = new Map();
  const lues = ventesLues && typeof ventesLues === 'object' ? ventesLues : {};
  for (const a of annonces || []) {
    if (!a || a.id == null || !FOURNIT[a.site] || (site && a.site !== site)) continue;
    const r = refEffective(a.ref, a.titre).ref;
    const x = g.get(r) || { ref: r, tous: nouveau(), parSite: {} };
    const ps = x.parSite[a.site] || (x.parSite[a.site] = nouveau());
    const vendu = !!(vendus && vendus.has(a.site + ':' + String(a.id)));
    ajouter(x.tous, a, vendu, lues[a.site] === true);
    ajouter(ps, a, vendu, lues[a.site] === true);
    g.set(r, x);
  }
  const l = [...g.values()].map((x) => ({ ref: x.ref, ...finir(x.tous),
    parSite: Object.fromEntries(SITES_E.filter((s) => x.parSite[s]).map((s) => [s, { ...finir(x.parSite[s]), vuesFournies: FOURNIT[s].vues }])) }));
  return l.sort((a, b) => (a.ref === '') - (b.ref === '') || b.annonces - a.annonces || a.ref.localeCompare(b.ref));
}
