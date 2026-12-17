// ═══════════════════════════════════════════════════════════════════════════
// LA MARQUE LUE D'UNE VENTE, TOUS SITES — une règle (17 déc., lot stats-tous-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « pour toutes les statistiques, pour absolument tout, tu prends absolument tous les sites ».
// La marque d'une vente vient du CHAMP structuré du site, jamais du titre (§5) :
//   · Vinted : `brand` de l'annonce reliée par SA transaction (l'index du dressing) ;
//   · eBay : la caractéristique « Marque » de SON annonce, reliée par le n° d'annonce (api/_lib/marque-lue.js),
//     rangée en [13] de la ligne du relevé (`releveVentes`, src/ceQuiRapporte.js) ;
//   · Leboncoin : l'attribut `brand` de SON annonce (carte `marques` de `lbc_listings`, ext. 5.677.0, par `itemId`) ;
//   · Vestiaire : `marque` de la vente (`brandName`, ext. 5.677.0) — les deux rangés en [13] eux aussi.
// Un site dont aucune vente de la période ne porte de marque lue est NOMMÉ (« marque non fournie par … »),
// jamais compté comme une marque. Pur : exécuté par scripts/audit-stats-tous-sites.cjs (section M).
// ═══════════════════════════════════════════════════════════════════════════

// La marque lue d'une ligne du relevé `r` (tableau) et de l'annonce Vinted reliée `it` (ou null) ; '' = pas lue.
export function marqueLueReleve(r, it) {
  const v = String((it && it.brand) || '').trim();
  if (v) return v;
  return Array.isArray(r) && typeof r[13] === 'string' ? r[13].trim().slice(0, 60) : '';
}

// Les sites (noms du relevé) qui ont des ventes dans `lignes` mais AUCUNE marque lue : « marque non fournie par … ».
// Un site dont une partie seulement des ventes porte une marque n'est pas nommé : ses ventes sans marque comptent
// dans « sans marque lue ». Ordre fixe : Vinted, Leboncoin, eBay, Vestiaire.
const ORDRE = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'];
export function marquesNonFournies(lignes) {
  if (!Array.isArray(lignes)) return [];
  const n = {}, lues = {};
  for (const l of lignes) {
    if (!l || !l.plateforme) continue;
    const s = String(l.plateforme);
    n[s] = (n[s] || 0) + 1;
    if (l.marqueLue) lues[s] = (lues[s] || 0) + 1;
  }
  return Object.keys(n).filter((s) => !lues[s]).sort((a, b) => (ORDRE.indexOf(a) + 1 || 99) - (ORDRE.indexOf(b) + 1 || 99));
}
