// ── src/ventes/marquesVentes.js — la MARQUE de chaque vente, par IDENTITÉ (16 déc. 2026, lot achats-journee) ──────────────────────
// Julien : « pareil camembert pour les marques » (comparer ce qu'il achète à ce qui part). Une vente lue n'a pas de champ marque
// à elle : sa marque est celle de SON annonce, reliée par identité (§5) — l'identifiant d'annonce de la vente (`identiteAnnonce`)
// ⇒ l'annonce lue au dressing (vendue : `listings.vendus[id].brand`, en ligne : `listings.items[].brand`, le champ `brand_title`
// de Vinted), sinon le champ marque de la commande elle-même (`brand_title`, jamais son titre). Sans identité ou sans champ
// marque ⇒ « non renseignée » (lue = 0). JAMAIS le titre : deux ventes au même titre peuvent être deux marques.
// LA LISTE des ventes est `ventesFaites` (la règle « vendu », date de la vente, annulées écartées) : ce fichier ne recompte rien.
export const CLE_VENTES_MARQUES = 'vrm_ventes_marques';
export const EVT_VENTES_MARQUES = 'vrm:ventes-marques';
const str = (x) => (x == null ? '' : String(x).trim());

// lignes : `ventesFaites(...).lignes` ; ordreDe(tx) → la commande Vinted ; idAnnonce(o) → son identifiant d'annonce (ou rien) ;
// marqueAnnonce(id) → le champ marque de l'annonce lue (ou ''). Rend [[t, marque, lue (1|0), centimes | null]], du plus récent.
export function lignesVentesMarques({ lignes = [], ordreDe = () => null, idAnnonce = () => null, marqueAnnonce = () => '', depuis = 0 } = {}) {
  const L = [];
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || !Number.isFinite(l.ts) || l.ts < depuis) continue;
    let marque = '';
    if (l.plateforme === 'Vinted' && l.tx) {
      const o = ordreDe(String(l.tx));
      if (o) {
        let id = null; try { id = idAnnonce(o); } catch (_) { id = null; }
        if (id != null && str(id)) marque = str(marqueAnnonce(String(id)));
        if (!marque) marque = str(o.brand_title || (typeof o.brand === 'string' ? o.brand : ''));
      }
    }
    const c = Number.isFinite(l.eur) ? Math.round(l.eur * 100) : null;
    L.push([l.ts, marque.slice(0, 60), marque ? 1 : 0, c]);
  }
  return L.sort((a, b) => b[0] - a[0]);
}

export function lirePubVentesMarques(owner, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!owner || !stockage) return null;
  try { const v = JSON.parse(stockage.getItem(CLE_VENTES_MARQUES) || 'null'); return v && Array.isArray(v.L) && v.owner === owner ? v : null; } catch (_) { return null; }
}
