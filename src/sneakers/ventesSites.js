// ═════════════════════════════════════════════════════════════════════════════
//  LES VENTES DE CHAQUE SITE, RENDUES COMPARABLES POUR LA COTE ET L'ENTONNOIR (28 nov. 2026, lot cote-entonnoir-prix)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (28 nov.) « fais le reste » : la cote VRM prend aussi ses ventes LEBONCOIN et VESTIAIRE (pas seulement Vinted
// et eBay), et la couverture est DITE PAR SITE (« Vinted 12 · eBay 3 · Leboncoin pas lu · Vestiaire 0 »).
//
// ⚠️ §5 L'IDENTITÉ : une vente ne reçoit un N° que par SON identité, fournie par l'app (§11) — Leboncoin : le lien posé,
//    la référence VRM, le N° écrit, l'annonce créée par VRM (`numeroLbcIdentite`) ; Vestiaire : le N° du produit
//    (`numVcVente`). Ce module ne lit JAMAIS un N° dans un titre et ne cherche jamais une paire par sa référence : la
//    référence fabricant vient ENSUITE de la fiche de CE N° (`avecFiches`, stockage.js), sinon de l'unique du titre.
// ⚠️ « Pas su ne vaut pas 0 » : une source pas lue ⇒ `etat: 'passu'` (dit par site), jamais une liste vide. Un prix pas
//    lu, une autre devise, une vente pas datée ⇒ écartée ET comptée (jamais 0 €, jamais convertie).
// Prix retenu = le PRIX DE VENTE (comme Vinted et eBay) : Leboncoin `price` (centimes, le prix final du détail) ;
// Vestiaire `prixVente` sous la clé `sellerPrice` en euros (pas le versé : la commission n'est pas la cote).
// Module PUR, règles de l'app injectées. Exécuté par scripts/audit-cote-entonnoir-prix.cjs.
// ═════════════════════════════════════════════════════════════════════════════

export const SITES_COTE = Object.freeze(['vinted', 'ebay', 'leboncoin', 'vestiaire']);
const str = (v) => String(v == null ? '' : v).trim();
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const DATE_JOUR = /^\d{4}-\d{2}-\d{2}$/;
const ecarteesVides = () => ({ prix: 0, date: 0, devise: 0, annulees: 0 });

// LEBONCOIN. `ventes` : l'objet `lbc_ventes.data.ventes` ({ [txId]: v }) · null (pas su) · undefined (pas encore lu).
//   numeroDe(v) : le N° PAR IDENTITÉ (règle de l'app), '' sinon · annulee(v) : `lbcAnnulee` · dates : `vrm_lbc_dates`.
// Seule une vente PROUVÉE (`isSeller === true`) compte (§5) ; la date lue gagne sur la date saisie.
export function ventesLbcCote(ventes, { numeroDe = null, annulee = null, dates = null } = {}) {
  if (ventes === undefined) return { etat: 'lecture', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
  const o = objet(ventes);
  if (!o) return { etat: 'passu', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
  const out = [], ec = ecarteesVides();
  let sansNum = 0;
  const vus = new Set();
  for (const [k, v] of Object.entries(o)) {
    if (!v || typeof v !== 'object' || v.isSeller !== true) continue;
    const tx = str(v.txId || k);
    if (!tx || vus.has(tx)) continue;
    vus.add(tx);
    if (typeof annulee === 'function' && annulee(v)) { ec.annulees++; continue; }
    const c = Number(v.price);
    if (v.price == null || v.price === '' || !Number.isFinite(c) || c <= 0) { ec.prix++; continue; }
    let d = str(v.dateVente);
    if (!d && dates && typeof dates[tx] === 'string' && DATE_JOUR.test(dates[tx])) d = dates[tx] + 'T12:00:00';
    const t = Date.parse(d);
    if (!d || !Number.isFinite(t) || t <= 0) { ec.date++; continue; }
    const num = str(typeof numeroDe === 'function' ? numeroDe(v) : '');
    if (!num) sansNum++;
    out.push({ site: 'leboncoin', prixC: Math.round(c), venduMs: t, misEnLigneMs: null, titre: str(v.title), taille: str(v.taille), num, itemId: v.itemId == null ? '' : str(v.itemId) });
  }
  return { etat: 'lu', ventes: out, ecartees: ec, sansNum };
}

// VESTIAIRE. `ventes` : la liste de `ventesVcDe` (N° par identité déjà posé : `num`) · null (pas su) · undefined.
//   annulee(v) : `vcVenteAnnulee` · dateDe(v) : `dateVenteVc` (ms).
export function ventesVcCote(ventes, { annulee = null, dateDe = null } = {}) {
  if (ventes === undefined) return { etat: 'lecture', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
  if (!Array.isArray(ventes)) return { etat: 'passu', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
  const out = [], ec = ecarteesVides();
  let sansNum = 0;
  const vus = new Set();
  for (const v of ventes) {
    if (!v || typeof v !== 'object' || !str(v.id) || vus.has(str(v.id))) continue;
    vus.add(str(v.id));
    if (typeof annulee === 'function' && annulee(v)) { ec.annulees++; continue; }
    const pv = objet(v.prixVente);
    if (!pv || typeof pv.valeur !== 'number' || !Number.isFinite(pv.valeur) || pv.valeur <= 0 || str(pv.cle) !== 'sellerPrice') { ec.prix++; continue; }
    if (str(pv.devise).toUpperCase() !== 'EUR') { ec.devise++; continue; }
    const t = Number(typeof dateDe === 'function' ? dateDe(v) : NaN);
    if (!Number.isFinite(t) || t <= 0) { ec.date++; continue; }
    const num = str(v.num);
    if (!num) sansNum++;
    out.push({ site: 'vestiaire', prixC: Math.round(pv.valeur * 100), venduMs: t, misEnLigneMs: null, titre: str(v.titre), taille: str(v.taille), num, itemId: v.productId == null ? '' : str(v.productId) });
  }
  return { etat: 'lu', ventes: out, ecartees: ec, sansNum };
}

// Une liste déjà rendue (Vinted, eBay : construites par l'app) ⇒ la même forme. null ⇒ pas su.
export function ventesListeCote(site, liste) {
  if (liste === undefined) return { etat: 'lecture', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
  if (!Array.isArray(liste)) return { etat: 'passu', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
  const l = liste.filter((v) => v && typeof v === 'object').map((v) => ({ ...v, site }));
  return { etat: 'lu', ventes: l, ecartees: ecarteesVides(), sansNum: l.filter((v) => !str(v.num)).length };
}

// Les quatre sites ensemble : { ventes (à plat), sites: { [site]: { etat, n, ecartees, sansNum } } }.
// `ventes` est null seulement si AUCUN site n'est lu (sinon on cote sur ce qui est lu, et la couverture le dit).
export function assemblerVentes(parSite) {
  const p = objet(parSite) || {};
  const sites = {}, ventes = [];
  let unLu = false;
  for (const s of SITES_COTE) {
    const x = objet(p[s]) || { etat: 'passu', ventes: [], ecartees: ecarteesVides(), sansNum: 0 };
    sites[s] = { etat: x.etat, n: x.etat === 'lu' ? x.ventes.length : null, ecartees: x.ecartees || ecarteesVides(), sansNum: x.sansNum || 0 };
    if (x.etat === 'lu') { unLu = true; ventes.push(...x.ventes); }
  }
  return { ventes: unLu ? ventes : null, sites };
}

// La couverture DITE par site, pour l'écran : [{ site, etat: 'lu'|'passu'|'lecture', n, ecartees (total) }].
export function couvertureSites(sites) {
  const s = objet(sites) || {};
  return SITES_COTE.map((site) => {
    const x = objet(s[site]);
    if (!x) return { site, etat: 'passu', n: null, ecartees: 0 };
    const e = objet(x.ecartees) || {};
    return { site, etat: x.etat === 'lu' ? 'lu' : x.etat === 'lecture' ? 'lecture' : 'passu', n: x.etat === 'lu' ? x.n : null, ecartees: (e.prix || 0) + (e.date || 0) + (e.devise || 0) };
  });
}
