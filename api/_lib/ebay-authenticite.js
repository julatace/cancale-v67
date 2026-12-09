// ════════════════════════════════════════════════════════════════════════════
//  « AUTHENTICITÉ GARANTIE » — CE QU'eBAY DIT D'UNE ANNONCE (9 déc. 2026, lot ebay-europe). La règle : src/ebay/authenticite.js.
//  Action `authenticite` de `api/ebay.js` (LECTURE seule) : pour 1 à 20 de SES annonces, la Browse API d'eBay
//  (`GET /buy/browse/v1/item/get_item_by_legacy_id`, jeton D'APPLICATION — aucun droit du vendeur, rien de payant)
//  dit si l'annonce est dans le programme (`qualifiedPrograms` ∋ AUTHENTICITY_GUARANTEE, ou `authenticityGuarantee`).
//  Trois états par annonce : true · false · null (pas su : eBay muet, forme inconnue) — jamais deviné.
//  Les annonces demandées doivent être des SIENNES (relues dans `ebay_listings{suffixe}`) : sinon rien n'est lu.
//  ⚠️ NON MESURÉ : la forme réelle de la réponse sur eBay.fr (doc Browse API, type Item).
// ════════════════════════════════════════════════════════════════════════════
import { agDitParEbay } from '../../src/ebay/authenticite.js';

const ID = /^\d{9,19}$/;
export const AG_MAX = 20;

export function creerAuthenticiteEbay(d) {
  const origine = d.apiOrigin || 'https://api.ebay.com';
  async function lire(b, ctx) {
    const ids = Array.isArray(b.itemIds) ? [...new Set(b.itemIds.map(String))].filter((x) => ID.test(x)).slice(0, AG_MAX) : [];
    if (!ids.length) return { status: 400, body: { ok: false, reason: 'annonces', error: 'Choisis de 1 à 20 annonces.' } };
    const siennes = await d.lireAnnonces(ctx);
    if (!(siennes instanceof Set)) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Je n\'ai pas pu relire tes annonces eBay.' } };
    const jeton = await d.jetonApplication();
    if (!jeton) return { status: 502, body: { ok: false, reason: 'jeton-app', error: 'eBay n\'a pas donné de jeton à VRM — réessaie dans un moment.' } };
    const m = d.marche();
    const etats = {};
    for (const id of ids) {
      if (!siennes.has(id)) { etats[id] = null; continue; }
      try {
        const r = await d.fetcher(`${origine}/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=${id}`, { headers: { Authorization: 'Bearer ' + jeton, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': m.marketplace } });
        const t = await r.text().catch(() => ''); let data = null; try { data = t ? JSON.parse(t) : null; } catch (_) {}
        etats[id] = r.ok ? agDitParEbay(data) : null;
      } catch (_) { etats[id] = null; }
    }
    return { status: 200, body: { ok: true, etats, site: m.site } };
  }
  return { lire };
}
