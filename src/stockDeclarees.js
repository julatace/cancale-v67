// ═══════════════════════════════════════════════════════════════════════════
// LES ANNONCES DÉCLARÉES PARTIES, INDEXÉES UNE FOIS (29 déc., revue Stock n° 1)
// ═══════════════════════════════════════════════════════════════════════════
// La MÊME règle que `annonceDeclareePartie(id, fiches, perdues)` (src/App.jsx) : une annonce est déclarée partie si une
// déclaration porte SON identifiant, ou si une ancienne déclaration (sans identifiant) porte SON N° et qu'aucune autre fiche
// n'a ce N°. Mais l'index est bâti UNE fois (O(fiches + déclarations)) au lieu de reparcourir toutes les déclarations pour
// chaque fiche (O(fiches × déclarations) : 1,6 s par rendu à 5 000 fiches et 1 000 déclarations).
// `cle` : la clé de N° de l'app (`cleNum`).
export function indexDeclarees(fiches, perdues, cle) {
  const F = fiches && typeof fiches === 'object' ? fiches : {};
  const P = perdues && typeof perdues === 'object' ? perdues : null;
  if (!P) return () => false;
  const ids = new Set(), anciennes = new Set();
  for (const k in P) { const e = P[k]; if (!e) continue; if (e.id != null) ids.add(String(e.id)); else { const n = cle(k); if (n) anciennes.add(n); } }
  let parNum = null;   // N° → nombre de fiches qui le portent (bâti seulement s'il y a une ancienne déclaration)
  return (id) => {
    const moi = String(id);
    if (ids.has(moi)) return true;
    if (!anciennes.size) return false;
    const n = cle(F[moi] && F[moi].numero);
    if (!n || !anciennes.has(n)) return false;
    if (!parNum) { parNum = new Map(); for (const a in F) { const m = cle((F[a] || {}).numero); if (m) parNum.set(m, (parNum.get(m) || 0) + 1); } }
    return (parNum.get(n) || 0) <= (F[moi] ? 1 : 0);
  };
}

// (29 déc., revue Stock n° 3) La publication des doublons de N° (`vrm_num_doublons`, écrite par Annonces : `{ nums, at, lu }`) ne vaut
// « vérifié » que FRAÎCHE : relue (`lu`, sinon `at`) il y a moins de 24 h. Absente, illisible ou vieille ⇒ false (« pas vérifiés »).
export const DOUBLONS_FRAIS_MS = 24 * 3600 * 1000;
export function doublonsPublicationFraiche(sig, maintenant = Date.now()) {
  if (!sig || typeof sig !== 'object' || !Array.isArray(sig.nums)) return false;
  const t = Number.isFinite(sig.lu) ? sig.lu : Number.isFinite(sig.at) ? sig.at : null;
  return t != null && t <= maintenant + 60000 && maintenant - t < DOUBLONS_FRAIS_MS;
}
