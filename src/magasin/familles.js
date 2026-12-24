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
  // Les lignes que l'extension range pour Vestiaire, lues ensemble par la cloche et Ma journée (`in.(vc_ventes,
  // vc_messages,vc_achats,vc_listings,vc_offres)`) : une lecture. Seules les clés lues par l'app partent (jamais
  // `vc_messages.conversations`).
  vestiaire: Object.freeze({
    ids: Object.freeze(['vc_listings', 'vc_ventes', 'vc_messages', 'vc_achats', 'vc_offres', 'vc_session']),
    // `ids` : aucune de ces lignes ne l'a (lue nulle) — demandée avec `vinted_lbc_posted` dans une même lecture.
    cles: Object.freeze(['items', 'liens', 'capturedAt', 'complet', 'total', 'formeInconnue', 'compteurs', 'ventes', 'lectures', 'ids',
      'compteur', 'achats', 'offres', 'id', 'at', 'comptes', 'lecture']),
    // Volontairement HORS du magasin (lourdes ou lues par un seul écran) : une lecture qui les demande part telle quelle.
    exclues: Object.freeze(['conversations']),
  }),
  // (lot S1b) Leboncoin : `lbc_accounts` ×5, `lbc_listings` ×4, `lbc_ventes` ×3 à l'ouverture (même banc).
  // Les comptes : une petite ligne (`{ accounts, updatedAt }`), lue ENTIÈRE (trois lecteurs demandent `select=data`).
  leboncoinComptes: Object.freeze({ ids: Object.freeze(['lbc_accounts']), entiere: true }),
  leboncoin: Object.freeze({
    ids: Object.freeze(['lbc_listings', 'lbc_ventes', 'lbc_publiees']),
    cles: Object.freeze(['items', 'lectures', 'updatedAt', 'ventes', 'accounts', 'publiees', 'marques']),   // (24 déc.) + `marques` (stats-tous-sites : la marque LUE d'une annonce Leboncoin)
  }),
  // Les paires publiées par VRM sur Leboncoin (`{ ids, limit, plan, updatedAt }`) et les comptes éteints : petites, entières.
  publieesLbc: Object.freeze({ ids: Object.freeze(['vinted_lbc_posted']), entiere: true }),
  comptesEteints: Object.freeze({ ids: Object.freeze(['panel_accounts_off']), entiere: true }),
  // eBay : une ligne PAR COMPTE (`ebay_orders`, `ebay_orders_{16 hex}`) — chaque ligne est son propre groupe, jamais
  // les lignes des autres comptes lues pour en servir une. `ebay_orders` ×4, `ebay_listings` ×3 à l'ouverture.
  ebayCommandes: Object.freeze({ motif: /^ebay_orders(_[0-9a-f]{16})?$/, cles: Object.freeze(['orders', 'capturedAt', 'complet', 'lues', 'total']) }),
  ebayAnnonces: Object.freeze({ motif: /^ebay_listings(_[0-9a-f]{16})?$/, cles: Object.freeze(['items', 'capturedAt', 'complet']) }),
});
// ⚠️ Volontairement HORS du magasin : les lignes des NUMÉROS (`panel_num_reserves`, `main`…) — une décision
// irréversible ne part que d'une lecture du serveur faite pour elle (§5) ; les lignes lourdes (`harvest_*`, bordereaux).

// La famille d'une ligne, ou null.
export const familleDe = (id, familles = FAMILLES) => {
  for (const [nom, f] of Object.entries(familles)) if ((f.ids && f.ids.includes(String(id))) || (f.motif && f.motif.test(String(id)))) return nom;
  return null;
};
// Les lignes à liste fixe (gardées sur l'appareil, rechargées au démarrage).
export const IDS_FIXES = Object.freeze(Object.values(FAMILLES).flatMap((f) => f.ids || []));
