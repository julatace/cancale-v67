// ══════════════════════════════════════════════════════════════════════════
//  eBAY COMME VINTED — CE QUE LE DÉMARRAGE LIT (1er déc. 2026, docs/passation/2026-12-01-ebay-parite.md)
//  Séparé de src/ebayParite.js (2 déc.) : App.jsx (Ventes · Toutes, fraîcheur eBay) n'emporte au démarrage que ces trois
//  petites règles ; le reste (Annonces) arrive avec son écran, chargé à la demande. Pures, exécutées par
//  scripts/audit-ebay-parite.cjs.
// ══════════════════════════════════════════════════════════════════════════

import { recuEbayEn } from './ebay/argentDevise.js';

const str = (v) => (v == null ? '' : String(v));

// ── L'HEURE D'UNE CAPTURE eBAY ────────────────────────────────────────────
// Le serveur (api/ebay.js) écrit `capturedAt: Date.now()` : un NOMBRE de millisecondes. Projeté par
// `data->>capturedAt`, il arrive en TEXTE (« 1796137010635 ») — et `Date.parse` de ce texte rend NaN.
// Mesuré le 1er déc. : Annonces lisait l'heure par `Date.parse` ⇒ chaque annonce eBay « à confirmer »
// (hors des totaux), même lue il y a une minute. Une heure ISO (ancienne forme) reste lue.
// → millisecondes, ou NaN (pas su).
export function tsCapture(v) {
  if (v == null || v === '' || typeof v === 'boolean') return NaN;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : NaN;
  const s = String(v).trim();
  if (/^\d{9,}$/.test(s)) { const n = Number(s); return n > 0 ? n : NaN; }
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : NaN;
}

// ── L'ÉTAT D'UNE VENTE eBAY DANS VENTES (le vocabulaire de Vinted) ──────────
// Avant : toute commande engagée s'écrivait « Payée » — une commande À EXPÉDIER ne portait pas le geste
// (« À envoyer », `motEtatVente`) qu'une vente Vinted ou Vestiaire porte, et une commande expédiée
// disait encore « Payée ». La règle d'état reste `etatCommandeEbay` (api/_lib/ebay-etat-commande.js).
export function etatVenteEbayLigne(c, { etat, engagee } = {}) {
  const e = typeof etat === 'function' ? (etat(c) || {}) : {};
  const ok = typeof engagee === 'function' ? !!engagee(c) : false;
  if (ok && e.peutExpedier) return 'À expédier';   // ⇒ « À envoyer » (src/ventesEcran.js), comme Vinted
  if (ok && e.expedie) return 'Expédiée';
  if (ok) return 'Payée';
  return e.label || 'Annulée ou remboursée';
}

// ── L'ARGENT D'UNE VENTE eBAY DANS VENTES (§5 « L'argent sur eBay ») ─────────
// Le montant de la rangée = ce que la vente RAPPORTE (`montantRecuEbay` : dû au vendeur − frais eBay, le
// port payé par l'acheteur retiré, §2.8) — la règle du CA, du vendu et du bénéfice. Frais inconnus ou
// autre devise ⇒ `null` (« — ») et la raison DITE sur la rangée, jamais le prix brut présenté comme reçu.
// `vendu` : le prix des articles (`priceSubtotal`), montré à part dans la fiche (« Vendu »).
// (27 déc., ouverture d'eBay) `devise` = celle du COMPTE eBay de la commande : un compte en livres ou en dollars voit SES montants dans
// SA devise (`recuEbayEn`, la même règle, décision du 23 déc.) — avant, toutes ses commandes disaient « en GBP, pas compté ». Jamais
// converti ; une commande dans une autre devise que celle du compte reste écartée et dite.
export function argentVenteEbayLigne(c, { recu, devise = 'EUR' } = {}) {
  let r = null;
  try { r = typeof recu === 'function' ? recu(c) : null; } catch (_) { r = null; }
  const st = c && c.pricingSummary && c.pricingSummary.priceSubtotal;
  const vendu = st && st.value != null && Number.isFinite(Number(st.value)) ? Number(st.value) : null;
  const deviseVendu = (st && st.currency) || 'EUR';
  const dc = str(devise).toUpperCase() || 'EUR';
  if (dc !== 'EUR') {
    const x = recuEbayEn(c, dc);
    if (x.montant != null) return { prix: x.montant, devise: dc, vendu, deviseVendu, raison: '' };
    const ad = /^devise\s+(.+)$/i.exec(str(x.raison));
    return { prix: null, devise: dc, vendu, deviseVendu, raison: ad ? 'devise' : /frais/i.test(str(x.raison)) ? 'frais' : 'montant', autreDevise: ad ? ad[1] : '' };
  }
  if (r && Number.isFinite(r.eur)) return { prix: r.eur, devise: 'EUR', vendu, deviseVendu, raison: '' };
  // La raison en CLÉ de texte (traduite par l'écran, `ebpar.raison.*`) : frais · devise · montant.
  const brut = str(r && r.raison);
  const dv = /^devise\s+(.+)$/i.exec(brut);
  return { prix: null, devise: 'EUR', vendu, deviseVendu, raison: dv ? 'devise' : /frais/i.test(brut) ? 'frais' : 'montant', autreDevise: dv ? dv[1] : '' };
}

