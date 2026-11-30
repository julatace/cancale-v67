// ════════════════════════════════════════════════════════════════════════════
//  LES FAMILLES DU MAGASIN (30 nov., lot S1a : Vestiaire)
// ════════════════════════════════════════════════════════════════════════════
//  Une famille = des lignes `app_data` lues ensemble, et TOUTES les clés de `data` que l'app en lit (relevé dans le
//  source : `scripts/audit-magasin.cjs` échoue si un lecteur demande une clé absente d'ici — sa lecture partirait
//  alors sur le réseau, sans erreur, mais le magasin ne la servirait plus : la garde le dit).
//  ⚠️ Jamais `select=data` (§4.4) : la lecture large est une PROJECTION, clé par clé ; aucune de ces clés ne porte un
//  PDF ou une photo (lignes écrites par l'extension : `rangerVcAnnonces`, `rangerVcVentes`).
//  Pourquoi ces lignes d'abord : mesuré au banc `iphone-rapide` (390, ×4, ouverture au chaud, base inventée
//  `_base-volume`), `vc_listings` partait 8 fois et `vc_ventes` 6 fois sous 9 projections différentes.
// ════════════════════════════════════════════════════════════════════════════

export const FAMILLES = Object.freeze({
  vestiaire: Object.freeze({
    ids: Object.freeze(['vc_listings', 'vc_ventes']),
    cles: Object.freeze(['items', 'liens', 'capturedAt', 'complet', 'total', 'formeInconnue', 'compteurs', 'ventes', 'lectures']),
  }),
});

// La famille d'une ligne, ou null.
export const familleDe = (id, familles = FAMILLES) => {
  for (const [nom, f] of Object.entries(familles)) if (f.ids.includes(String(id))) return nom;
  return null;
};
