// eBay : le SKU d'un LOT (9 déc., lot ebay-lot-boite-defauts) — `VRM-LOT-12-15-B7`, les N° du lot.
// À part de lotDetails.js exprès : App.jsx (le paquet chargé au démarrage) n'a besoin que de LIRE ce
// SKU pour vendre chaque N° ; le reste des règles du lot vit dans l'écran eBay, chargé à la demande.
// lotDetails.js réexporte tout ceci (une règle, un propriétaire).

export const LOT_MIN = 2;
export const LOT_MAX = 12;
export const SKU_MAX = 50;                 // la longueur d'un SKU chez eBay
export const PREFIXE_LOT = 'VRM-LOT-';
export const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
export const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;

// ── LE LOT : son SKU, et les N° qu'un SKU lu chez eBay désigne ──────────────
// Un N° illisible, en double, trop peu ou trop d'articles, ou un SKU trop long ⇒ '' (rien ne part).
export function skuLot(numeros) {
  if (!Array.isArray(numeros)) return '';
  const l = numeros.map(cleNum);
  if (l.length < LOT_MIN || l.length > LOT_MAX) return '';
  if (l.some((k) => !k || !NUM_OK.test(k))) return '';
  if (new Set(l).size !== l.length) return '';
  const s = PREFIXE_LOT + l.join('-');
  return s.length <= SKU_MAX ? s : '';
}
// STRICT, comme `numDeSkuEbay` : « VRM-LOT-12-15 » et rien d'autre ; null si ce n'est pas un lot.
export function numerosDeSkuLot(sku) {
  const m = /^\s*VRM-LOT-((?:[A-Z]{1,3})?\d{1,6}(?:-(?:[A-Z]{1,3})?\d{1,6})+)\s*$/i.exec(String(sku == null ? '' : sku));
  if (!m) return null;
  const l = m[1].split('-').map(cleNum);
  if (l.length < LOT_MIN || l.length > LOT_MAX || l.some((k) => !NUM_OK.test(k)) || new Set(l).size !== l.length) return null;
  return l;
}
