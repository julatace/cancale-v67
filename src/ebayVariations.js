// ══════════════════════════════════════════════════════════════════════════
//  eBAY — UNE ANNONCE, PLUSIEURS VARIANTES · LE STOCK RELU (9 déc., lot ebay-variations-quantite)
//  docs/passation/2026-12-09-ebay-variations.md
// ══════════════════════════════════════════════════════════════════════════
// Règles PURES de l'écran (la route a les siennes, api/_lib/ebay-variations.js, qu'elle relit) :
//   proposerVariantes  des brouillons qu'IL a cochés ⇒ UNE annonce à variantes, chaque variante
//                      désignée par le N° de SON brouillon (jamais par ressemblance, CLAUDE.md §5) ;
//   lignesStock        ses annonces lues (`ebay_listings`) qui portent plusieurs exemplaires ou des
//                      variantes, et ce qui est en vente — « pas su » vaut `null`, jamais 0.
import { preparerVariations, numeroDeSku, VARIANTES_MAX } from '../api/_lib/ebay-variations.js';

export { VARIANTES_MAX };
const str = (v) => (v == null ? '' : String(v).trim());
const valeurAspect = (asp, nom) => {
  const a = asp && typeof asp === 'object' ? asp : {};
  const k = Object.keys(a).find((n) => n.trim().toLowerCase() === str(nom).toLowerCase());
  const v = k == null ? '' : a[k];
  return Array.isArray(v) ? str(v.filter((x) => str(x)).join(' / ')) : str(v);
};
// La caractéristique qui « varie » le plus probablement d'abord (nom, pas valeur : aucun titre lu).
const PREFERE = /^(taille|size|talla|taglia|gr(ö|oe)(ss|ß)e|couleur|colou?r|color|colore|farbe)$/i;

// brouillons : les brouillons COCHÉS, dans l'ordre de la liste ; itemDe : `itemDeBrouillon` de l'écran ;
// nomVoulu : la caractéristique qu'il a choisie (sinon la première qui change).
// Rend { ok:false, raison } ou { ok:true, item, noms, nom, lignes:[{ id, numero, valeur, prix, titre, photo }], liste }.
export function proposerVariantes({ brouillons, itemDe, nomVoulu = '' } = {}) {
  const B = (Array.isArray(brouillons) ? brouillons : []).filter(Boolean);
  if (B.length < 2) return { ok: false, raison: 'trop-peu' };
  if (B.length > VARIANTES_MAX) return { ok: false, raison: 'trop' };
  const items = [];
  for (const d of B) {
    const r = typeof itemDe === 'function' ? itemDe(d) : { err: 'x' };
    if (!r || r.err || !r.item) return { ok: false, raison: 'incomplet', id: d.id };
    if (!str(r.item.numero)) return { ok: false, raison: 'sans-numero', id: d.id };
    if (r.item.offre) return { ok: false, raison: 'offre', id: d.id };
    items.push({ d, it: r.item });
  }
  if (new Set(items.map((x) => str(x.it.categoryId))).size !== 1) return { ok: false, raison: 'categorie' };
  if (new Set(items.map((x) => str(x.d.compte))).size !== 1) return { ok: false, raison: 'compte' };
  // Les caractéristiques présentes partout, à valeurs toutes différentes.
  const noms0 = Object.keys(items[0].it.aspects || {});
  const noms = noms0.filter((n) => {
    const vals = items.map((x) => valeurAspect(x.it.aspects, n).toLowerCase());
    return vals.every(Boolean) && new Set(vals).size === vals.length;
  }).sort((a, b) => (PREFERE.test(b.trim()) ? 1 : 0) - (PREFERE.test(a.trim()) ? 1 : 0));
  if (!noms.length) return { ok: false, raison: 'rien-ne-change' };
  const nom = noms.find((n) => n === nomVoulu) || noms[0];
  const lignes = items.map(({ d, it }) => ({ id: d.id, numero: str(it.numero), valeur: valeurAspect(it.aspects, nom), prix: str(it.price), titre: str(d.titre), photo: (it.photos || [])[0] || '' }));
  const liste = lignes.map((l) => ({ numero: l.numero, valeur: l.valeur, prix: l.prix }));
  const v = preparerVariations({ nom, liste });
  if (!v.ok) return { ok: false, raison: v.raison };
  // Le commun : le 1er brouillon, sans N°, sans prix ni quantité (portés par chaque variante).
  const { numero, price, quantity, offre, ...commun } = items[0].it;
  return { ok: true, item: commun, noms, nom, lignes, liste, compte: items[0].d.compte || '' };
}

// ── LE STOCK SUR eBAY ─────────────────────────────────────────────────────
// annonces : les annonces lues (`ebay_listings`, champs `qty`, `vendus`, `variantes`, `sku`).
// Rend les lignes qui ont plusieurs exemplaires ou des variantes : [{ itemId, titre, compte, numero, dispo, variantes }].
const ent = (v) => (/^\d{1,7}$/.test(str(v)) ? Number(str(v)) : null);
export function lignesStock(annonces) {
  const out = [];
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || !a.itemId) continue;
    const vs = Array.isArray(a.variantes) && a.variantes.length ? a.variantes : null;
    const dispo = ent(a.qty);
    if (!vs && !(dispo != null && dispo > 1)) continue;
    out.push({ itemId: String(a.itemId), titre: str(a.title), compte: a._compte || '', numero: vs ? '' : numeroDeSku(a.sku),
      dispo: vs ? null : dispo,
      variantes: vs ? vs.map((v) => ({ sku: str(v.sku), numero: numeroDeSku(v.sku), valeur: str(v.valeur), dispo: v.dispo == null ? null : Number(v.dispo) })) : null });
  }
  return out;
}
// Une relecture (`quantiteslire`) posée sur la ligne : `j` = la réponse lue, ou null (pas su ⇒ la ligne d'avant reste, dite).
export function ligneRelue(l, j) {
  if (!j || j.ok !== true) return { ...l, relue: false };
  return { ...l, relue: true, dispo: j.variantes ? null : (j.dispo == null ? null : Number(j.dispo)),
    variantes: Array.isArray(j.variantes) ? j.variantes.map((v) => ({ sku: str(v.sku), numero: numeroDeSku(v.sku), valeur: str(v.valeur), dispo: v.dispo == null ? null : Number(v.dispo) })) : l.variantes };
}
