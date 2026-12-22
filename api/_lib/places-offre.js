// ════════════════════════════════════════════════════════════════════════════
//  LES PLACES DES COMPTES VINTED D'UNE OFFRE — LA RÈGLE PURE (21 déc. 2026, premier lancement)
// ════════════════════════════════════════════════════════════════════════════
//  Gratuit : 1 place, Extension : 5, Tout VRM : sans limite (api/_lib/plan-offres.js `LIMITES_OFFRES`). Une place est prise
//  par le premier compte Vinted vu agir (migration 064) ; elle se LIBÈRE sur son geste (migration 065,
//  `vrm_compte_offre_liberer`) et reste GELÉE `GEL_PLACE_JOURS` jours pour tout autre compte.
//  Ici, sans lecture ni écriture : ce que l'écran montre, à partir des lignes LUES par le serveur.
//  Trois états : une lecture ratée (`null`) ⇒ `null` (« pas su ») — jamais « aucune place », jamais « libre ».
// ════════════════════════════════════════════════════════════════════════════
import { GEL_PLACE_JOURS } from './plan-offres.js';
export { GEL_PLACE_JOURS };

export const COMPTE_VINTED = /^[1-9][0-9]{0,19}$/;

// `places` : [{ compte, rang, cree }] (comptes_offre) ; `liberations` : [{ rang, compte, libere, jusqua }] ;
// `plafond` : places de l'offre (null = sans limite). Rend
//   { plafond, places: [{ compte, rang, depuis }], gelees: [{ rang, jusqua }], utilises } — ou `null` si une lecture manque.
// `utilises` compte les places tenues ET les places gelées (une place gelée n'est pas libre pour un compte neuf).
export function etatPlaces(places, liberations, plafond, maintenant = Date.now()) {
  if (!Array.isArray(places) || !Array.isArray(liberations)) return null;
  if (!(Number.isInteger(plafond) && plafond >= 1)) return null;
  const tenues = places
    .filter((p) => p && COMPTE_VINTED.test(String(p.compte)) && Number.isInteger(Number(p.rang)) && Number(p.rang) >= 1 && Number(p.rang) <= plafond)
    .map((p) => ({ compte: String(p.compte), rang: Number(p.rang), depuis: typeof p.cree === 'string' ? p.cree : null }))
    .sort((a, b) => a.rang - b.rang);
  const occupes = new Set(tenues.map((p) => p.rang));
  const parRang = new Map();
  for (const l of liberations) {
    const rang = Number(l && l.rang);
    const t = Date.parse((l && l.jusqua) || '');
    if (!Number.isInteger(rang) || rang < 1 || rang > plafond || occupes.has(rang) || !Number.isFinite(t) || t <= maintenant) continue;
    if (!parRang.has(rang) || Date.parse(parRang.get(rang)) < t) parRang.set(rang, new Date(t).toISOString());
  }
  const gelees = [...parRang.entries()].map(([rang, jusqua]) => ({ rang, jusqua })).sort((a, b) => a.rang - b.rang);
  return { plafond, places: tenues, gelees, utilises: Math.min(plafond, tenues.length + gelees.length) };
}

// La date où une place libérée MAINTENANT resservira à un autre compte.
export function finGel(maintenant = Date.now()) {
  return new Date(maintenant + GEL_PLACE_JOURS * 864e5).toISOString();
}

// La réponse de la route `liberer-place` pour le résultat de la fonction SQL (`null` = pas su).
//   rang ≥ 1 ⇒ 200 libérée · 0 ⇒ 404 ce compte n'a pas de place (rien n'a changé) · autre / null ⇒ 503 pas su (rien n'a changé).
export function reponseLiberation(rang, maintenant = Date.now()) {
  if (Number.isInteger(rang) && rang >= 1) return { status: 200, corps: { ok: true, rang, libreLe: finGel(maintenant), jours: GEL_PLACE_JOURS } };
  if (rang === 0) return { status: 404, corps: { ok: false, erreur: 'pas-de-place' } };
  return { status: 503, corps: { ok: false, erreur: 'pas-su' } };
}
