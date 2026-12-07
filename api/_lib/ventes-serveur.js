// (4 déc., R7 bug 3) LES VENTES QUE LE SERVEUR A APPRISES (e-mail de vente Vinted ou Vestiaire), PAR N°.
//
// La remise en vente automatique eBay (E4, api/_lib/ebay-automatismes.js) ne remet une annonce en vente que si
// l'app a publié la paire « en vente ailleurs » (`presents`, jusqu'à 48 h). Une vente apprise APRÈS cette
// publication (l'app pas rouverte) ne s'y voyait pas : E4 remettait en vente une paire déjà vendue.
// Ce registre, écrit par api/email-inbound.js à chaque e-mail de vente, est relu par E4 :
//   · une vente de CE N° apprise depuis la publication (marge MARGE_MS) ⇒ rien ne repart ;
//   · une vente dont le N° n'est pas prouvé (identité pas sûre) ⇒ AUCUNE remise en vente tant que l'app
//     n'a pas republié sa liste après elle (« pas su » ne vaut pas « non vendue ») ;
//   · registre illisible ⇒ pas su ⇒ rien ne repart.
// Ligne `ebay_tokens_ventes_serveur` du vendeur : { v: 1, items: [{ n: N° | '', v: venteMs, at: apprisMs }] }, la plus
// récente d'abord, GARDE_MS au plus, ITEMS_MAX au plus. Aucun montant, aucun acheteur, aucun titre.
import { cleNum } from './numerotation.js';

export const ID_VENTES_SERVEUR = 'ebay_tokens_ventes_serveur';   // préfixe gardé en base (014 §6) : le serveur seul l'écrit
export const GARDE_MS = 14 * 864e5;
export const ITEMS_MAX = 400;
export const MARGE_MS = 6 * 3600e3;
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);

// Le modificateur (rejouable : il ne dépend que de ce qu'il reçoit). `numeros` : les N° PROUVÉS de la vente ;
// vide ⇒ une entrée sans N° (vente apprise, paire pas sûre).
export function ajouterVenteServeur(d, { numeros, venteMs, at }) {
  const t = Number(at), v = Number(venteMs);
  if (!Number.isFinite(t) || t <= 0) return undefined;
  const ns = [...new Set((Array.isArray(numeros) ? numeros : []).map(cleNum).filter((n) => n && NUM_OK.test(n)))];
  const neufs = (ns.length ? ns : ['']).map((n) => ({ n, v: Number.isFinite(v) && v > 0 ? v : t, at: t }));
  const avant = (obj(d) && Array.isArray(d.items) ? d.items : []).filter((e) => obj(e) && t - Number(e.at) < GARDE_MS);
  const cle = (e) => [e.n || '', e.v].join('|');
  const deja = new Set(avant.map(cle));
  const ajout = neufs.filter((e) => !deja.has(cle(e)));
  if (!ajout.length && avant.length === (obj(d) && Array.isArray(d.items) ? d.items.length : 0)) return undefined;
  return { v: 1, items: [...ajout, ...avant].slice(0, ITEMS_MAX) };
}

// La paire `num` s'est-elle vendue (ou une vente sans N° sûr est-elle arrivée) depuis la publication `presentsAt` ?
// `registre` : la ligne lue (`undefined` pas su · `null` absente). Rend true (vendue depuis / pas sûr) · false · undefined (pas su).
export function venduDepuis(registre, num, presentsAt) {
  if (registre === undefined) return undefined;
  const p = Number(presentsAt);
  if (!Number.isFinite(p) || p <= 0) return undefined;
  if (registre === null) return false;
  const d = obj(registre);
  if (!d || (d.items != null && !Array.isArray(d.items))) return undefined;
  const k = cleNum(num);
  for (const e of d.items || []) {
    if (!obj(e)) continue;
    const quand = Math.max(Number(e.v) || 0, Number(e.at) || 0);
    if (!(quand >= p - MARGE_MS)) continue;
    if (!e.n || cleNum(e.n) === k) return true;
  }
  return false;
}
