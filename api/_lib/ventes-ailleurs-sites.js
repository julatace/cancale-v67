// ── LES N° VENDUS SUR UN AUTRE SITE, CÔTÉ SERVEUR (27 déc., audit des chiffres) ─────────────────────────────────────────────
// La règle de l'app (`numerosVendusSites`, src/App.jsx) pour `ventesAilleursPour` : un article dit « Vendu ailleurs » dont le N° a une
// vente COMPTÉE sur eBay, Vestiaire ou Leboncoin n'est compté qu'une fois. Par identité seulement : SKU `VRM-{n°}` (lot compris, traduit
// par la numérotation 013), N° de l'annonce Vestiaire, lien posé à la main sur l'annonce Leboncoin. Jamais un titre.
import { cleNum, numeroExterne } from './numerotation.js';
import { numDeSku } from './double-vente.js';
import { numerosDeSkuLot } from '../../src/ebay/skuLot.js';
import { commandeEbayEngagee, lbcAnnulee } from './ventes-regle.js';
import { vcVenteAnnulee } from './vestiaire-regle.js';

export function numerosVendusSitesServeur({ ebay = [], vestiaire = [], lbc = [], liensLbc = {}, mk = null } = {}) {
  const m = new Map(), pose = (n, ou) => { const k = cleNum(n == null ? '' : n); if (k && !m.has(k)) m.set(k, ou); };
  for (const o of (Array.isArray(ebay) ? ebay : [])) {
    if (!o || String(o.orderPaymentStatus || '').toUpperCase() !== 'PAID' || !commandeEbayEngagee(o)) continue;
    const d = Date.parse(o.creationDate || '');
    for (const li of (Array.isArray(o.lineItems) ? o.lineItems : [])) {
      const n = numDeSku(li && li.sku);
      for (const k of (numerosDeSkuLot(li && li.sku) || (n ? [n] : []))) pose(numeroExterne(k, li && li.legacyItemId, 'ebayAnnonces', d, mk), 'eBay');
    }
  }
  for (const v of (Array.isArray(vestiaire) ? vestiaire : [])) if (v && !vcVenteAnnulee(v) && v.num != null) pose(v.num, 'Vestiaire');
  for (const v of (Array.isArray(lbc) ? lbc : [])) if (v && v.isSeller === true && v.txId && !lbcAnnulee(v) && v.itemId != null && liensLbc && liensLbc[String(v.itemId)]) pose(liensLbc[String(v.itemId)], 'Leboncoin');
  return m;
}
// Une date de vente Leboncoin qu'IL a donnée (« Remis », `vrm_lbc_dates`) : la règle de l'app (`avecDatesLbc`) ; une date LUE gagne toujours.
export function avecDatesLbcServeur(ventes, dates) {
  if (!Array.isArray(ventes) || !dates || typeof dates !== 'object') return ventes;
  return ventes.map((v) => {
    const d = v && !v.dateVente && v.txId ? dates[String(v.txId)] : null;
    return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Date.parse(d + 'T12:00:00') ? { ...v, dateVente: d + 'T12:00:00', dateSaisie: true } : v;
  });
}
