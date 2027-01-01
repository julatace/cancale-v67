// src/ebay/ventesCategorie.js
// (9 déc., lot ebay-photos-sante) SES ventes eBay par catégorie, pour la santé d'une annonce
// (src/ebay/santeAnnonce.js). Petit module à part : l'écran eBay le calcule sans charger la santé
// (chargée à la demande, à l'ouverture d'une fiche). PUR.
import { prixLigneEbay } from './prixLigne.js';
const nombre = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };

// SES ventes eBay rangées par catégorie : la catégorie d'une vente est celle de l'ANNONCE vendue,
// connue par son n° d'annonce (`legacyItemId`) dans les annonces lues — jamais par le titre.
// Une commande annulée, une autre devise qu'EUR ou un montant illisible : écartés.
export function ventesParCategorie(commandes, annonces) {
  const cat = new Map();
  for (const a of Array.isArray(annonces) ? annonces : []) {
    const c = a && a.detail && /^\d{1,10}$/.test(String(a.detail.categoryId || '')) ? String(a.detail.categoryId) : '';
    if (c && a.itemId) cat.set(String(a.itemId), c);
  }
  const out = new Map();
  for (const o of Array.isArray(commandes) ? commandes : []) {
    if (!o || (o.cancelStatus && /^CANCEL/i.test(String(o.cancelStatus.cancelState || '')))) continue;
    for (const l of Array.isArray(o.lineItems) ? o.lineItems : []) {
      const c = cat.get(String((l && l.legacyItemId) || ''));
      const m = prixLigneEbay(l, o);
      if (!c || !m || m.currency !== 'EUR') continue;
      const q = Number.isInteger(l.quantity) && l.quantity > 0 ? l.quantity : 1;
      const v = nombre(m.value);
      if (v == null || v <= 0) continue;
      if (!out.has(c)) out.set(c, []);
      out.get(c).push(Math.round((v / q) * 100) / 100);
    }
  }
  return out;
}

