// ════════════════════════════════════════════════════════════════════════════
//  LE HALO « VENDUE » DU STOCK, SUR CHAQUE SITE (1er déc. 2026, lot tout-compter-2)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je veux que tu comptabilises toutes les ventes, les achats etc ». Le Stock allume un halo sur
// la paire PROUVÉE vendue (`vrm_stock_vendus`, publiée par Annonces) : jusqu'ici Vinted seul (60 jours).
// Les ventes Leboncoin, eBay et Vestiaire l'allument aussi — mais SEULEMENT par l'identité de la vente
// vers SON N°, avec LES règles de l'app (aucune copie ici, elles sont injectées) :
//   · eBay      : `numEbayLigne(commande, ligne)` = `numLigneEbay` (lien posé, SKU `VRM-{n°}` porté par UNE
//                 fiche, coupure du 11 oct. : `numeroExterne` ⇒ « B » pour une annonce / commande d'avant) ;
//   · Leboncoin : `numLbc(vente)` = `numeroLbcIdentite` (lien posé à la main, référence VRM, annonce créée par
//                 VRM, `lbcAnnonces` de la coupure) — jamais le « nXXX » d'un titre ;
//   · Vestiaire : `v.num` déjà posé par `ventesVcDe` (`numVcVente` : lien, référence, N° donné au produit).
// Aucune identité ⇒ aucun halo : un N° faux envoie la mauvaise paire (§5). Une vente annulée / qui revient ⇒
// aucun halo (la paire reste, jamais retirée seule). Même fenêtre que Vinted : 60 jours ; une vente sans date
// lisible compte (comme Vinted : on ne l'écarte pas sur une date qu'on ne sait pas).
// Trois états par site : `undefined` pas encore lu · `null` pas su · liste. Un site pas lu n'allume RIEN et
// est NOMMÉ (`pasLus`) ; il n'éteint jamais ce que les autres sites prouvent.
// Module PUR : l'écran Annonces et scripts/audit-tout-compter-2.cjs l'EXÉCUTENT.

export const JOURS_HALO = 60;

const dansFenetre = (ms, maintenant, jours) => !Number.isFinite(ms) || (maintenant - ms) / 86400000 <= jours;

export function numerosVendusSites({ ebay, lbc, vestiaire, numEbayLigne, ebayEngagee, numLbc, lbcAnnulee, dateLbc, vcAnnulee, dateVc, cleNum, maintenant = Date.now(), jours = JOURS_HALO } = {}) {
  const cles = new Set(), pasLus = [], parSite = { ebay: 0, leboncoin: 0, vestiaire: 0 };
  const poser = (site, n) => { const k = cleNum(n == null ? '' : String(n)); if (k) { cles.add(k); parSite[site] += 1; } };
  // eBay : chaque LIGNE d'une commande qui engage la paire (ni annulée, ni remboursée, ni paiement échoué).
  if (!Array.isArray(ebay)) pasLus.push('eBay');
  else for (const o of ebay) {
    if (!o || typeof o !== 'object' || (typeof ebayEngagee === 'function' && !ebayEngagee(o))) continue;
    if (!dansFenetre(Date.parse(o.creationDate || ''), maintenant, jours)) continue;
    for (const li of (Array.isArray(o.lineItems) ? o.lineItems : [])) { let n = null; try { n = numEbayLigne(o, li); } catch (_) { n = null; } poser('ebay', n); }
  }
  // Leboncoin : SES ventes (côté vendeur prouvé), non annulées.
  if (!Array.isArray(lbc)) pasLus.push('Leboncoin');
  else for (const v of lbc) {
    if (!v || v.isSeller !== true || (typeof lbcAnnulee === 'function' && lbcAnnulee(v))) continue;
    const d = typeof dateLbc === 'function' ? dateLbc(v) : Date.parse(v.dateVente || '');
    if (!dansFenetre(d, maintenant, jours)) continue;
    let n = null; try { n = numLbc(v); } catch (_) { n = null; }
    poser('leboncoin', n);
  }
  // Vestiaire : ses ventes, non annulées, par le N° que `ventesVcDe` a posé par identité.
  if (!Array.isArray(vestiaire)) pasLus.push('Vestiaire');
  else for (const v of vestiaire) {
    if (!v || (typeof vcAnnulee === 'function' && vcAnnulee(v))) continue;
    const d = typeof dateVc === 'function' ? dateVc(v) : NaN;
    if (!dansFenetre(d, maintenant, jours)) continue;
    poser('vestiaire', v.num);
  }
  return { cles, pasLus, parSite };
}

// La publication : Vinted (`null` = pas su ⇒ on ne publie pas, la dernière valeur reste) ∪ les autres sites.
export function stockVendusPublie(vinted, sites) {
  if (!vinted) return null;
  const s = new Set(vinted);
  if (sites && sites.cles) for (const k of sites.cles) s.add(k);
  return [...s].sort();
}
