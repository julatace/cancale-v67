// ── src/ebay/premiereVente.js — L'ÉCRAN DE RÉUSSITE À LA PREMIÈRE VENTE eBAY (9 déc. 2026, lot ebay-import-reussite) ──
// Une règle PURE, sans import (la coque d'App.jsx la lit à chaque rendu : rien de lourd au démarrage). L'écran
// (src/ebay/PremiereVenteEbay.jsx) ne se charge que quand elle dit « montrer ». Une fois, JAMAIS deux : le marqueur
// est écrit AU MOMENT où la feuille s'ouvre (pas à sa fermeture), dans SYNC_KEYS (vu sur un appareil, vu partout),
// et rien n'est montré avant l'arrivée du nuage (le marqueur posé ailleurs n'est pas encore là).
// L'écran de réussite vu : { at, tx } ou { at, sans: true }.
export const CLE_PREMIERE_VENTE_EBAY = 'vrm_ebay_premiere_vente';

// ── L'ÉCRAN DE RÉUSSITE : LA PREMIÈRE VENTE eBAY ─────────────────────────────────────────────────────────────
// `lignes`       : les lignes de `ventesFaites` (toutes plateformes) — LA règle « vendu » de l'app, jamais refaite ;
// `nonComptees`  : ses ventes dont l'argent ne se lit pas (frais eBay inconnus, autre devise) ;
// `marqueur`     : la clé `CLE_PREMIERE_VENTE_EBAY` lue (null : jamais vue) ;
// `pret`         : le nuage est arrivé (`isCloudReady`) — avant, le marqueur d'un autre appareil n'est pas encore là ;
// `exemple`      : le mode exemple (données de démonstration) ⇒ jamais.
// Rend { montrer: true, montant: nombre|null, tx } · { marquer: true } (déjà plus d'une vente eBay : on ne fête pas
// une 2e vente comme la 1re, on note seulement) · { montrer: false }.
const estEbay = (l) => !!l && /^ebay$/i.test(String(l.plateforme || ''));
export function premiereVenteEbay({ lignes, nonComptees = [], marqueur = null, pret = false, exemple = false } = {}) {
  if (!pret || exemple || marqueur) return { montrer: false };
  if (!Array.isArray(lignes)) return { montrer: false };   // ventes pas lues : rien (pas su ≠ aucune)
  const vues = new Map();
  // Une ligne « vendu » porte `tx` (le n° de commande eBay) ; une vente non comptée (frais pas lus) n'en porte pas :
  // elle compte quand même pour une vente (son montant sera « — »).
  for (const l of lignes) if (estEbay(l)) { const k = String(l.tx || l.id || ''); if (k && !vues.has(k)) vues.set(k, { tx: k, eur: Number.isFinite(l.eur) ? l.eur : null }); }
  (Array.isArray(nonComptees) ? nonComptees : []).forEach((l, i) => { if (!estEbay(l)) return; const k = String(l.tx || l.id || ('nc:' + i + ':' + (l.ts || ''))); if (!vues.has(k)) vues.set(k, { tx: l.tx || l.id ? k : null, eur: null }); });
  if (vues.size === 0) return { montrer: false };
  if (vues.size > 1) return { montrer: false, marquer: true };
  const [v] = vues.values();
  return { montrer: true, montant: v.eur != null && v.eur > 0 ? Math.round(v.eur * 100) / 100 : null, tx: v.tx };
}
export const marqueurPremiereVente = (r, maintenant = Date.now()) => (r && r.tx ? { at: maintenant, tx: String(r.tx) } : { at: maintenant, sans: true });
