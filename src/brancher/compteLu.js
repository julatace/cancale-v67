// ═══════════════════════════════════════════════════════════════════════════
// « CE COMPTE EST-IL LU ? » — UNE règle, un propriétaire (30 déc. 2026, revue onboarding)
// ═══════════════════════════════════════════════════════════════════════════
// Avant, trois écrans en avaient chacun la leur : Brancher VRM (n'importe quelle ligne `harvest_{uid}_*`, profil et
// notifications compris), Premiers pas (annonces, ventes ou achats) et le voyant (annonces, ventes, messages). Le même
// écran disait « Fait » et « jamais lu » au même moment. La preuve qu'un compte est LU est désormais :
//   · Vinted : une lecture de SES annonces, de SES ventes ou de SES achats (`harvest_{uid}_listings` · `_orders_sold` ·
//     `_orders_purchased`) — le profil seul, les notifications ou la boîte ne prouvent pas que l'extension lit ce compte ;
//   · Leboncoin : « Mes annonces » lues de CE compte (`annoncesLues`) — une session vue ne suffit pas ;
//   · Vestiaire : une lecture de CE compte (`lu`) ;
//   · eBay : un compte relié au registre, ni délié ni implicite.
// Brancher VRM (src/brancher/useBrancher.js), Premiers pas (src/premiersPas/), le parcours d'un nouveau
// (src/parcoursNouveau/regle.js) et le voyant (src/etatExtension/captures.js) la CONSOMMENT ; aucun ne la recode
// (scripts/audit-revue-onboarding.cjs). Module pur.
// ═══════════════════════════════════════════════════════════════════════════

// Les lignes `harvest_{uid}_{sorte}` qui prouvent une lecture du compte Vinted.
export const SORTES_PREUVE_LU = Object.freeze(['listings', 'orders_sold', 'orders_purchased']);

const date = (v) => { const t = Number(v); return Number.isFinite(t) && t > 0 ? t : null; };

// `lireCapturesDetail()` ({ annonces, ventes, achats : { uid: ms } }) ⇒ { uid: ms } de la PREUVE ; null = pas su.
export function lusCompteVinted(d) {
  if (!d || typeof d !== 'object') return null;
  const out = {};
  for (const m of [d.annonces, d.ventes, d.achats]) if (m && typeof m === 'object') for (const [k, v] of Object.entries(m)) { const t = date(v); if (t && (!out[k] || t > out[k])) out[k] = t; }
  return out;
}

// Un compte d'un autre site est-il LU ? (une liste de src/comptesLies.js)
export function compteAutreLu(site, c) {
  if (!c || typeof c !== 'object') return false;
  if (site === 'leboncoin') return !!date(c.annoncesLues);
  if (site === 'vestiaire') return !!date(c.lu);
  if (site === 'ebay') return !c.delie && !c.implicite;
  return false;
}
