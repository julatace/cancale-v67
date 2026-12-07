// ── src/argentComparaison.js — « par rapport au mois d'avant » (5 déc., Argent lisible) ─────────────────────────────
// Julien (5 déc.) : « Argent compréhensible en 3 secondes ». Sous le grand chiffre du mois : l'écart au mois d'avant, en %.
// UNE règle, utilisée par Argent · Mois (onglet Vendu) et Statistiques · Aperçu, sur les MÊMES six mois (`valeurChiffre('vendu')`
// mois par mois, leur couverture) — aucun chiffre neuf.
//   · le mois d'avant pas su, à 0 ou lui-même un minimum (« au moins ») ⇒ null : on ne compare pas (jamais un % inventé) ;
//   · le mois en cours pas su ⇒ null ;
//   · le mois en cours est un minimum ⇒ le % est un minimum aussi (`auMoins`).
// JS pur, sans React : scripts/audit-argent-comparaison.cjs l'exécute.
export function comparerMois(courant, precedent) {
  const c = courant && courant.v != null && Number.isFinite(Number(courant.v)) ? Number(courant.v) : null;
  const p = precedent && precedent.v != null && Number.isFinite(Number(precedent.v)) ? Number(precedent.v) : null;
  if (c == null || p == null || !(p > 0) || (precedent && precedent.partiel)) return null;
  const pct = Math.round(((c - p) / p) * 100);
  return { pct, auMoins: !!(courant && courant.partiel), cle: precedent.cle || '', hausse: pct > 0, baisse: pct < 0 };
}
// « +12 % » · « −8 % » · « 0 % » (le vrai signe moins).
export const textePct = (pct) => (pct > 0 ? '+' : pct < 0 ? '−' : '') + Math.abs(pct) + ' %';

// Les bornes « au même moment du mois d'avant » : du 1er du mois d'avant jusqu'au même jour et la même heure (bornée à la fin
// de ce mois-là : le 31 mars se compare au 1er–28 février entier). Rend { de, a, ym } (ms, heure locale) — la plage passée à
// `valeurChiffre('vendu', { de, a })`, la règle du vendu (PLAGE_IDS), jamais une autre.
export function memeMomentMoisAvant(maintenant = Date.now()) {
  const n = new Date(maintenant);
  const debut = new Date(n.getFullYear(), n.getMonth(), 1).getTime();
  const debutAvant = new Date(n.getFullYear(), n.getMonth() - 1, 1);
  const a = Math.min(debutAvant.getTime() + (n.getTime() - debut), debut);
  return { de: debutAvant.getTime(), a, ym: `${debutAvant.getFullYear()}-${String(debutAvant.getMonth() + 1).padStart(2, '0')}` };
}
