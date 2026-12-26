// ── src/ebay/paysVentes.js — LES VENTES eBAY PAR PAYS (23 déc. 2026, décision D de Julien) ──────────────────────────────────
// « Tu peux voir la répartition par pays » — pour eBay SEULEMENT (pas Vinted). Un CONSTAT : combien de ventes et combien
// d'argent reçu par pays de livraison. Jamais une suggestion (ni « où ça se vend le mieux », ni « vise tel pays ») : aucun
// texte de conseil ne sort d'ici, seulement des nombres.
//   · le pays d'une commande : la destination FINALE lue par `destinationEbay` (api/_lib/ebay-a-expedier.js, LA règle du
//     colis : programme international ⇒ `finalDestinationAddress`, envoi direct ⇒ `shipTo`), sinon l'adresse fiscale de
//     l'acheteur (`buyer.taxAddressDetails.countryCode`, celle qu'eBay retient pour la TVA). Garantie d'authenticité : le
//     colis part chez l'authentificateur, donc seule l'adresse fiscale compte. Rien lu ⇒ `null` (« pays pas su »), jamais
//     « France ». Une commande de l'historique allégé (sans adresse) est « pas su ».
//   · une vente = une commande payée, ni annulée ni remboursée en entier (`etatVenteEbay`, src/ebay/ventesEtats.js).
//   · l'argent : `recu(o)` (montantRecuEbay de l'app, en euros) ; inconnu ou autre devise ⇒ la vente compte, son argent non,
//     et le manque est dit (« sur N ») — jamais converti, jamais additionné à des euros.
// Rend null quand les commandes ne sont pas lues (pas su ≠ aucune).
import { destinationEbay } from '../../api/_lib/ebay-a-expedier.js';
import { etatVenteEbay } from './ventesEtats.js';

const code = (v) => { const c = String(v == null ? '' : v).trim().toUpperCase(); return /^[A-Z]{2}$/.test(c) ? c : null; };

export function paysCommandeEbay(o) {
  if (!o || typeof o !== 'object') return null;
  const fiscal = code(o.buyer && o.buyer.taxAddressDetails && o.buyer.taxAddressDetails.countryCode);
  let d = null;
  try { d = destinationEbay(o); } catch (_) { d = null; }
  if (d && d.programme === 'authentification') return fiscal;
  return (d && code(d.pays)) || fiscal;
}

const vendue = (o) => {
  if (String((o && o.orderPaymentStatus) || '').toUpperCase() !== 'PAID') return false;
  const e = etatVenteEbay(o);
  return e !== 'annulees';
};

// commandes : la liste lue (toutes les commandes de tous les comptes, `_compte` posé) ; recu(o) ⇒ euros | null.
// ⇒ null | { lignes: [{ pays|null, ventes, argent|null, argentSur }], ventes, argent|null, argentSur, pasSu }
//   triées par nombre de ventes (puis code), « pays pas su » toujours en dernier.
export function ventesParPaysEbay(commandes, recu) {
  if (!Array.isArray(commandes)) return null;
  const parPays = new Map(), vus = new Set();
  let ventes = 0, argent = 0, argentSur = 0;
  for (const o of commandes) {
    if (!o || typeof o !== 'object' || !o.orderId) continue;
    const cle = (o._compte || '') + ':' + o.orderId;
    if (vus.has(cle) || !vendue(o)) continue;
    vus.add(cle);
    const p = paysCommandeEbay(o);
    const k = p || '';
    const l = parPays.get(k) || { pays: p, ventes: 0, argentC: 0, argentSur: 0 };
    l.ventes++; ventes++;
    const r = typeof recu === 'function' ? recu(o) : null;
    if (r != null && Number.isFinite(Number(r))) { const c = Math.round(Number(r) * 100); l.argentC += c; l.argentSur++; argent += c; argentSur++; }
    parPays.set(k, l);
  }
  const lignes = [...parPays.values()].map((l) => ({ pays: l.pays, ventes: l.ventes, argent: l.argentSur ? l.argentC / 100 : null, argentSur: l.argentSur }))
    .sort((a, b) => (a.pays == null) - (b.pays == null) || b.ventes - a.ventes || String(a.pays).localeCompare(String(b.pays)));
  return { lignes, ventes, argent: argentSur ? argent / 100 : null, argentSur, pasSu: (parPays.get('') || { ventes: 0 }).ventes };
}

// Le nom du pays dans la langue de l'écran (Intl, sans liste à tenir) ; illisible ⇒ le code.
export function nomPays(c, langue = 'fr') {
  if (!c) return '';
  try { const n = new Intl.DisplayNames([langue], { type: 'region' }).of(c); return n || c; } catch (_) { return c; }
}
