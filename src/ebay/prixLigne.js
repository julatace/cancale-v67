// (1er janv. 2027, eBay de A à Z) LE PRIX VENDU D'UNE LIGNE DE COMMANDE eBAY, une seule règle (§11). `lineItemCost` est le prix AVANT la
// remise du vendeur : la facture, la TVA sur marge et la notification le prenaient tel quel, donc trop haut dès qu'il y a une remise.
// `discountedLineItemCost` est le prix après remise. Absent : une commande d'UN article dont la remise est lue (`pricingSummary.priceDiscount`)
// la retire ; une remise qu'on ne sait pas attribuer ⇒ `null` (pas su, dit à l'écran), jamais le prix d'avant à sa place.
const plein = (m) => !!(m && typeof m === 'object' && m.value != null && String(m.value).trim() !== '');
const num = (m) => Number(String(m.value).replace(',', '.'));
export function prixLigneEbay(li, commande) {
  if (!li || typeof li !== 'object') return null;
  if (plein(li.discountedLineItemCost)) return li.discountedLineItemCost;
  const cout = li.lineItemCost;
  if (!plein(cout)) return null;
  const lignes = commande && Array.isArray(commande.lineItems) ? commande.lineItems : [];
  const r = commande && commande.pricingSummary && commande.pricingSummary.priceDiscount;
  const remise = plein(r) ? Math.abs(num(r)) : 0;
  const promo = [li.appliedPromotions, li.discounts].some((x) => Array.isArray(x) && x.length);
  if (!remise) return promo ? null : cout;
  if (lignes.length !== 1) return !promo && lignes.some((l) => l && l !== li && plein(l.discountedLineItemCost)) ? cout : null;   // à plusieurs : la remise est portée par une autre ligne, ou pas attribuable
  if (!Number.isFinite(remise) || r.currency !== cout.currency || !(num(cout) - remise > 0)) return null;
  return { ...cout, value: (Math.round((num(cout) - remise) * 100) / 100).toFixed(2) };
}
