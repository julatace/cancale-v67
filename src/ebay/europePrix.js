// ════════════════════════════════════════════════════════════════════════════
//  « UNE ANNONCE POUR TOUTE L'EUROPE » — LE PRIX ET LE PORT PAR PAYS (23 déc. 2026, lot ebay-innov, chantier 7)
//  Julien : « lance tout, innove, ça doit être incroyable ». Pure : lue par l'app (src/ebay/VendreEurope.jsx) ET par la
//  route (api/_lib/ebay-europe.js), qui RECALCULE tout — rien de ce que l'écran affiche ne part sans être refait ici.
//
//  LE PRIX D'UN PAYS EST SA RÈGLE À LUI, jamais un prix conseillé (le « prix conseillé à la mise en ligne » est REFUSÉ par
//  Julien, CLAUDE.md §3) ; VRM ne propose AUCUN écart, AUCUN taux de change :
//    · eBay.de, .it, .es (EUROS) : par défaut le MÊME prix que l'annonce d'origine relue chez eBay ; ou SON écart, en
//      pourcentage (−50 à +100) ou en montant (−100 € à +100 €), posé par lui pour CE pays ;
//    · eBay.co.uk (LIVRES) : un prix en livres SAISI par lui pour CETTE annonce. Rien n'est JAMAIS converti (aucun taux
//      n'existe dans VRM) : sans saisie, rien ne part. Une vente en livres suit la règle existante de la compta (une
//      commande dans une autre devise que celle du compte est écartée et dite — src/ebay/argentDevise.js).
//  LE PORT D'UN PAYS est la politique d'expédition QU'IL choisit parmi celles du site où l'ACHETEUR paie (§2.8) ; une
//  politique qui offre le port n'est jamais proposée ni envoyée.
//  Module PUR (aucune lecture, aucun appel) : scripts/audit-ebay-europe.cjs l'exécute derrière la vraie route.
// ════════════════════════════════════════════════════════════════════════════
import { politiqueAcheteurPaie } from './europe.js';

export const SITES_EURO = Object.freeze(['FR', 'DE', 'IT', 'ES', 'BE', 'NL', 'AT', 'IE']);   // (24 déc., ebay-finitions3, point 35) + .be, .nl, .at, .ie   // (24 déc., point 45) eBay.fr en arrivée, depuis un autre site
export const SITES_LIVRE = Object.freeze(['GB']);
export const MODES_EURO = Object.freeze(['meme', 'pourcent', 'montant']);
export const POURCENT_MIN = -50, POURCENT_MAX = 100;
export const MONTANT_MAX_C = 10000;          // ± 100 € d'écart au plus
export const PRIX_MIN_C = 100;               // 1,00 (eBay refuse en dessous sur ces sites)
export const PRIX_MAX_C = 9999900;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const entier = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? v : null) : /^-?\d{1,7}$/.test(String(v == null ? '' : v).trim()) ? Number(String(v).trim()) : null);

// La règle d'UN pays, relue strictement. Ce qui n'est pas lisible retombe sur « le même prix » (euros) ou « à saisir »
// (livres) — jamais sur un écart inventé.
export function reglePays(site, x) {
  const s = String(site || '').toUpperCase();
  if (SITES_LIVRE.includes(s)) return { mode: 'saisi' };
  if (!SITES_EURO.includes(s)) return null;
  const r = obj(x) || {};
  if (r.mode === 'pourcent') { const v = entier(r.valeur); if (v != null && v >= POURCENT_MIN && v <= POURCENT_MAX && v !== 0) return { mode: 'pourcent', valeur: v }; }
  if (r.mode === 'montant') { const v = entier(r.valeur); if (v != null && Math.abs(v) <= MONTANT_MAX_C && v !== 0) return { mode: 'montant', valeur: v }; }
  return { mode: 'meme' };
}
// Les règles de tous les pays (la ligne rangée `ebay_europe{suffixe}.regles`, ou la demande de l'écran).
export function reglesPays(x) {
  const r = obj(x) || {};
  return Object.fromEntries([...SITES_EURO, ...SITES_LIVRE].map((s) => [s, reglePays(s, r[s])]));
}

// LE prix d'un site, en centimes de SA devise. `prixSourceC` : le prix en euros RELU chez eBay ; `saisiC` : ce qu'il a
// tapé (livres, en pence). Rend { ok:true, prixC, devise } ou { ok:false, raison } :
//   'a-saisir' (livres sans saisie) · 'source' (prix d'origine pas lu en euros) · 'trop-bas' · 'trop-haut' · 'site'.
export function prixSurSite({ site, prixSourceC, regle, saisiC } = {}) {
  const s = String(site || '').toUpperCase();
  if (SITES_LIVRE.includes(s)) {
    const v = entier(saisiC);
    if (v == null || v <= 0) return { ok: false, raison: 'a-saisir', devise: 'GBP' };
    if (v < PRIX_MIN_C) return { ok: false, raison: 'trop-bas', devise: 'GBP' };
    if (v > PRIX_MAX_C) return { ok: false, raison: 'trop-haut', devise: 'GBP' };
    return { ok: true, prixC: v, devise: 'GBP' };
  }
  if (!SITES_EURO.includes(s)) return { ok: false, raison: 'site' };
  if (!Number.isInteger(prixSourceC) || prixSourceC <= 0) return { ok: false, raison: 'source', devise: 'EUR' };
  const r = reglePays(s, regle);
  let c = prixSourceC;
  if (r.mode === 'pourcent') c = Math.round(prixSourceC * (100 + r.valeur) / 100);
  if (r.mode === 'montant') c = prixSourceC + r.valeur;
  if (c < PRIX_MIN_C) return { ok: false, raison: 'trop-bas', devise: 'EUR' };
  if (c > PRIX_MAX_C) return { ok: false, raison: 'trop-haut', devise: 'EUR' };
  return { ok: true, prixC: c, devise: 'EUR', mode: r.mode };
}

// Une saisie de prix (« 89 », « 89,5 », « 89.50 ») en centimes, ou null. Jamais un nombre deviné dans du texte.
export function centimesSaisis(v) {
  const t = String(v == null ? '' : v).trim().replace(/\s/g, '');
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t.replace(',', '.')) * 100);
}

// LE PORT : les politiques du site où l'acheteur paie, et celle à prendre — CELLE QU'IL a choisie si elle est
// acceptable, sinon la première acceptable (l'ordre d'eBay). `data` : la réponse de fulfillment_policy ; undefined = pas su.
// Rend { etat:'ok', id, nom, choix:[{ id, nom }] } · { etat:'pas-su'|'politique-absente'|'port-offert'|'choix-port-offert' }.
export function politiqueDuPays(data, voulue) {
  if (data === undefined) return { etat: 'pas-su' };
  const l = obj(data) && Array.isArray(data.fulfillmentPolicies) ? data.fulfillmentPolicies : null;
  if (!l) return { etat: 'pas-su' };
  if (!l.length) return { etat: 'politique-absente' };
  const bonnes = l.filter((p) => politiqueAcheteurPaie(p).ok).map((p) => ({ id: String(p.fulfillmentPolicyId), nom: String(p.name || '').slice(0, 64) }));
  if (!bonnes.length) return { etat: 'port-offert', n: l.length };
  const v = String(voulue || '');
  if (v) {
    const p = bonnes.find((b) => b.id === v);
    // Il a choisi une politique qui n'est plus acceptable (port offert depuis, ou supprimée) : on ne la remplace pas en silence.
    if (!p) return { etat: l.some((x) => String(x && x.fulfillmentPolicyId) === v) ? 'choix-port-offert' : 'choix-absent', choix: bonnes };
    return { etat: 'ok', id: p.id, nom: p.nom, choix: bonnes };
  }
  return { etat: 'ok', id: bonnes[0].id, nom: bonnes[0].nom, choix: bonnes };
}
