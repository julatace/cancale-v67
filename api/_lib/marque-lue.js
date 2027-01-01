// ═══════════════════════════════════════════════════════════════════════════
// LA MARQUE LUE D'UNE ANNONCE eBAY — une règle (17 déc., lot stats-tous-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « pour toutes les statistiques, pour absolument tout, tu prends absolument tous les sites ».
// La marque d'une vente eBay vient du CHAMP structuré de SON annonce (caractéristique « Marque » / « Brand »
// de `GetItem`, rangée par la synchro dans `detail.specifics`), reliée par SON n° d'annonce (`legacyItemId`)
// — jamais du titre (§5). Une annonce vendue quitte la liste des annonces en ligne : la synchro garde donc
// une carte `marques` { n° d'annonce → marque } dans `ebay_listings{suffixe}`, qui ne perd rien d'une
// relecture à l'autre (une capture qui ne porte pas une marque ne l'efface pas).
// Pur : exécuté par scripts/audit-stats-tous-sites.cjs (section M) et lu par l'app (Ventes → relevé).
// ═══════════════════════════════════════════════════════════════════════════

export const NOMS_MARQUE_EBAY = Object.freeze(['Marque', 'Brand', 'Marke', 'Marca']);
// « Sans marque », « Unbranded », « Ne s'applique pas » : eBay les accepte comme valeur, ce n'est pas une marque.
const PAS_UNE_MARQUE = /^(sans marque|unbranded|no brand|ohne marke|sin marca|senza marca|does not apply|ne s'applique pas|n\/a|-)$/i;
export const MARQUES_EBAY_MAX = 4000;
const ID_ANNONCE = /^\d{6,20}$/;

// La marque des caractéristiques d'une annonce ({ Nom: 'valeur' }), ou '' (absente, vide ou « sans marque »).
export function marqueDesSpecifics(specs) {
  if (!specs || typeof specs !== 'object') return '';
  for (const n of NOMS_MARQUE_EBAY) {
    const v = typeof specs[n] === 'string' ? specs[n].replace(/\s+/g, ' ').trim() : '';
    if (v && !PAS_UNE_MARQUE.test(v)) return v.slice(0, 60);
  }
  return '';
}

// La carte { n° d'annonce → marque } après une synchro : celle d'avant, plus les marques lues des annonces
// détaillées de cette synchro (une marque lue remplace l'ancienne pour la même annonce). Bornée aux
// MARQUES_EBAY_MAX plus récentes (ordre d'insertion), jamais vidée par une capture sans détail.
export function fusionMarquesEbay(avant, items, max = MARQUES_EBAY_MAX) {
  const m = new Map();
  if (avant && typeof avant === 'object' && !Array.isArray(avant)) {
    for (const [k, v] of Object.entries(avant)) if (ID_ANNONCE.test(k) && typeof v === 'string' && v.trim()) m.set(k, v.trim().slice(0, 60));
  }
  for (const it of (Array.isArray(items) ? items : [])) {
    const id = String((it && it.itemId) || '');
    if (!ID_ANNONCE.test(id)) continue;
    const b = marqueDesSpecifics(it.detail && it.detail.specifics);
    if (!b) continue;
    m.delete(id); m.set(id, b);
  }
  const l = [...m.entries()];
  return Object.fromEntries(l.slice(Math.max(0, l.length - max)));
}

// ── LA DATE DE PUBLICATION, GARDÉE APRÈS LA VENTE (1er janv. 2027) ──────────────────────────────────────────
// { n° d'annonce → ms } : le `StartTime` d'eBay. Sans elle, un N° redonné après la publication passait pour celui de l'annonce
// (`numEbayLu`, src/App.jsx). La PREMIÈRE date lue gagne ; une capture sans date n'efface rien.
export function fusionDepuisEbay(avant, items, max = MARQUES_EBAY_MAX) {
  const m = new Map();
  if (avant && typeof avant === 'object' && !Array.isArray(avant)) for (const [k, v] of Object.entries(avant)) if (ID_ANNONCE.test(k) && Number(v) > 0) m.set(k, Number(v));
  for (const it of (Array.isArray(items) ? items : [])) {
    const id = String((it && it.itemId) || ''), t = Date.parse((it && it.depuis) || '');
    if (!ID_ANNONCE.test(id) || !(t > 0)) continue;
    const a = m.get(id); m.delete(id); m.set(id, a > 0 && a < t ? a : t);
  }
  const l = [...m.entries()];
  return Object.fromEntries(l.slice(Math.max(0, l.length - max)));
}

// La marque d'une commande eBay : celle de SES annonces (`lineItems[].legacyItemId`) dans la carte ; '' si une
// annonce n'a pas de marque lue, ou si deux annonces de la commande portent deux marques différentes.
export function marqueCommandeEbay(commande, marques) {
  if (!commande || !marques || typeof marques !== 'object') return '';
  const lis = Array.isArray(commande.lineItems) ? commande.lineItems : [];
  let b = '';
  for (const li of lis) {
    const id = String((li && (li.legacyItemId || li.itemId)) || '');
    const v = ID_ANNONCE.test(id) && typeof marques[id] === 'string' ? marques[id].trim() : '';
    if (!v) return '';
    if (b && b.toLowerCase() !== v.toLowerCase()) return '';
    b = b || v;
  }
  return b;
}
