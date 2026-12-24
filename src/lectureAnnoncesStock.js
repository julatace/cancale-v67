// ═══════════════════════════════════════════════════════════════════════════
// LES ANNONCES ACTUELLES POUR LE STOCK (11 déc., budget-stable) — sorti TEL QUEL de src/ecrans/Stock.jsx
// ═══════════════════════════════════════════════════════════════════════════
// Ma journée (« pas en ligne », src/ecrans/Comptabilite.jsx) appelait `import('./Stock.jsx')` pour cette seule
// lecture : tout l'écran Stock (≈ 77 Ko compressés) et le reste du français partaient à l'ouverture. Même code,
// même règle (§11) : l'écran Stock la réexporte.
// ═══════════════════════════════════════════════════════════════════════════
import { comptesStockEcartes, fetchVintedListings, lireEbayEnLigne, lireLbcEnVente, lireBaseRelue, SUPABASE_URL } from './App.jsx';
import { annuaireLbc } from './plateformes.js';

// (5 nov.) LES ANNONCES ACTUELLES, lues pour le Stock par les MÊMES lectures que
// l'écran Annonces (§11) : chaque compte Vinted gardé par `fetchVintedListings`
// (la règle <enligne-regle> : en ligne, à confirmer, masquées), eBay
// (`lireEbayEnLigne`) et Leboncoin (`lireLbcEnVente`). Un compte écarté du Stock
// (masqué, retiré, supprimé, plus lié — `comptesStockEcartes`) n'est pas lu.
// (5 nov., « ce qui reste ») Vestiaire : `vc_listings` et `vc_ventes`, PROJETÉS
// (les mêmes champs que l'écran Annonces → Vestiaire, jamais `select=data`) ;
// le jugement (`annoncesVcStock`) se fait au rendu, avec les N° du moment
// (`numerosVcEffectifs`, qui suivent un N° donné ou relié pendant que l'écran
// est ouvert). `vc: null` = la lecture a raté ; `{ lst: {} }` = jamais rangée.
// Rend `{ vinted: [{ uid, nom, ok, lu, enLigne, aConfirmer, masquees }], ebay, lbc, vc, at }`
// — une lecture ratée reste « pas su » (`ok: false`, `null`), jamais `[]`.
async function lireVcStock() {
  const [rl, rv] = await Promise.all([
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,liens:data->liens,capturedAt:data->>capturedAt,complet:data->complet`).catch(() => null),
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_ventes&select=ventes:data->ventes`).catch(() => null),
  ]);
  if (!Array.isArray(rl)) return null;
  const r = rl[0] || {};
  const ventes = Array.isArray(rv) && rv[0] && rv[0].ventes && typeof rv[0].ventes === 'object' ? rv[0].ventes : null;
  return { lst: { items: r.items && typeof r.items === 'object' ? r.items : null, liens: r.liens && typeof r.liens === 'object' ? r.liens : {}, capturedAt: r.capturedAt || '', complet: r.complet === true }, ventes };
}
export async function lireAnnoncesStock(accounts) {
  const horsCompte = comptesStockEcartes();
  const accs = (accounts || []).filter((a) => a && a.vinted_user_id != null && !horsCompte({ accountId: a.vinted_user_id }));
  const [vinted, ebay, lbc, vc, annuaire] = await Promise.all([
    Promise.all(accs.map(async (acc) => {
      const uid = String(acc.vinted_user_id), nom = String(acc.login || acc.username || uid);
      let r; try { r = await fetchVintedListings(acc, 1, {}); } catch (_) { r = null; }
      if (!r || !r.ok) return { uid, nom, ok: false };
      // (15 nov., étagères) Le PSEUDO du compte, pour la case : le login lu chez Vinted, jamais l'identifiant.
      return { uid, nom, pseudo: String(acc.login || acc.username || ''), ok: true, lu: Number.isFinite(r.lu) ? r.lu : null, enLigne: r.items || [], aConfirmer: r.aConfirmer || [], masquees: r.masquees || [], soldIds: Array.isArray(r.soldIds) ? r.soldIds.map(String) : [] };   // (19 déc.) + les annonces fermées « vendue » par Vinted : « à vérifier » si aucune preuve
    })),
    lireEbayEnLigne(), lireLbcEnVente(), lireVcStock().catch(() => null),
    // Les noms des comptes Leboncoin (`lbc_accounts`, projeté) : le pseudo d'une annonce par SON compte (§5).
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=a:data->accounts`).then((r) => (Array.isArray(r) ? annuaireLbc((r[0] && r[0].a) || {}) : null)).catch(() => null),
  ]);
  const lbcNoms = Array.isArray(lbc) ? lbc.map((a) => (a && typeof a === 'object' ? { ...a, pseudo: (annuaire && a.compteLbc && annuaire[a.compteLbc]) || '' } : a)) : lbc;
  return { vinted, ebay, lbc: lbcNoms, vc, at: Date.now() };
}
