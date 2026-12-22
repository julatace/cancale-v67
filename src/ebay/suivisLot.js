// ════════════════════════════════════════════════════════════════════════════
// eBAY · LES N° DE SUIVI EN LOT (22 déc. 2026, chantier `dropshipping-22dec`, point 2 — pour TOUS les vendeurs eBay)
// ════════════════════════════════════════════════════════════════════════════
// « Envoi et suivi en masse : n° de suivi importés par fichier et renvoyés à eBay en lot, vérification qu'un n° est
// valide et pas déjà utilisé, liste des commandes sans suivi près de la date limite. »
//
// LE JUGEMENT D'UNE LIGNE (le même dans l'app, avant l'envoi, et dans la route, qui a le dernier mot) :
//   · la commande : un n° de commande eBay de forme valable, CONNU parmi ses commandes rangées, payée, pas annulée, et
//     encore à expédier (`etatCommande` fourni par l'appelant) ; sinon la ligne n'est PAS envoyée, et la raison est dite ;
//   · le transporteur : un code de la liste d'eBay (GeteBayDetails · ShippingCarrierDetails, lue chez eBay) ;
//   · le n° : la FORME du transporteur quand VRM la connaît (table ci-dessous, des formats publics des transporteurs) ;
//     transporteur sans forme connue ⇒ forme générale seulement, et la ligne le dit (« forme non vérifiée ») ;
//   · le DOUBLON : le même n° deux fois dans le fichier (toutes ses lignes refusées : lequel est le bon ? on ne devine
//     pas), ou déjà envoyé par VRM pour UNE AUTRE commande (journal `ebay_suivis_envoyes`, tenu par la route) ;
//     déjà posé sur CETTE commande ⇒ « déjà fait », rien n'est renvoyé.
// « Valide » veut dire « bien formé et pas déjà pris » — jamais « le colis existe » : eBay et le transporteur jugent.
// AUCUN plafond de lignes posé par VRM. PUR.
// ════════════════════════════════════════════════════════════════════════════
import { lireTableau } from './fichierLot.js';

export const COLONNES_SUIVI = Object.freeze({
  orderId: ['commande', 'n commande', 'numero de commande', 'order', 'order id', 'orderid', 'order number', 'bestellnummer', 'pedido', 'ordine'],
  suivi: ['suivi', 'n suivi', 'numero de suivi', 'tracking', 'tracking number', 'trackingnumber', 'sendungsnummer', 'seguimiento', 'tracciamento'],
  transporteur: ['transporteur', 'carrier', 'shipping carrier', 'carrier code', 'versanddienstleister', 'transportista', 'corriere'],
});
export const ID_COMMANDE = /^[A-Za-z0-9-]{1,64}$/;
// La forme générale qu'accepte la route d'expédition (api/_lib/ebay-gestion.js `expedier`).
export const FORME_GENERALE = /^[A-Za-z0-9][A-Za-z0-9 -]{3,99}$/;
// Le n° international de l'UPU (S10) : 2 lettres, 9 chiffres, 2 lettres (pays).
const S10 = /^[A-Z]{2}\d{9}[A-Z]{2}$/;
// Les formes publiques, par famille de transporteur (le code d'eBay est rangé dans sa famille par son NOM).
export const FORMES = Object.freeze({
  colissimo: [/^\d[A-Z]\d{11}$/, S10, /^\d{13}$/],
  chronopost: [S10, /^[A-Z]{2}\d{9}[A-Z]{2}$/, /^[A-Z0-9]{13}$/],
  laposte: [/^\d[A-Z]\d{11}$/, S10, /^\d{13}$/],
  ups: [/^1Z[0-9A-Z]{16}$/, /^\d{9}$/, /^T\d{10}$/],
  fedex: [/^\d{12}$/, /^\d{15}$/, /^\d{20}$/, /^\d{22}$/],
  dhl: [/^\d{10,11}$/, /^JJD\d{16,20}$/, /^JVGL\d{10,20}$/, /^(GM|LX|RX)\d{16,20}$/, /^\d{12,14}$/, S10],
  dpd: [/^\d{14}$/, /^0\d{13}$/],
  gls: [/^\d{11,12}$/, /^[A-Z0-9]{8}$/],
  mondialrelay: [/^\d{8}$/, /^\d{10,12}$/],
  usps: [/^(9[1-5])\d{18,20}$/, /^\d{20,22}$/, S10],
  royalmail: [S10, /^[A-Z]{2}\d{9}GB$/],
  hermes: [/^\d{14,16}$/, /^H\d{15,19}$/i],
  posteitaliane: [S10, /^\d{12,13}$/, /^[A-Z0-9]{13}$/],
  correos: [S10, /^P[A-Z0-9]{15,22}$/],
  chine: [S10, /^(LP|YT|UJ|UF|CN|SF|YW|LY|UB|JD|EB)[A-Z0-9]{8,22}$/],
});
const FAMILLES = [
  ['colissimo', /colissimo/], ['chronopost', /chronopost/], ['laposte', /la ?poste|lettre ?suivie/],
  ['ups', /\bups\b|^ups/], ['fedex', /fedex|federal ?express/], ['dhl', /dhl|deutsche ?post/], ['dpd', /\bdpd\b|^dpd/],
  ['gls', /\bgls\b|^gls/], ['mondialrelay', /mondial ?relay|inpost/], ['usps', /usps|united ?states ?postal/],
  ['royalmail', /royal ?mail|parcelforce/], ['hermes', /hermes|evri/], ['posteitaliane', /poste ?italiane/], ['correos', /correos/],
  ['chine', /china ?post|yanwen|4px|cainiao|yunexpress|yun ?express|sf ?express|ems ?china|epacket/],
];
export function familleTransporteur(code) {
  const s = String(code || '').toLowerCase().replace(/[_-]+/g, ' ');
  for (const [f, re] of FAMILLES) if (re.test(s)) return f;
  return null;
}
export const normaliserSuivi = (v) => String(v == null ? '' : v).toUpperCase().replace(/[\s.-]+/g, '');

// La forme d'un n° pour un transporteur : 'ok' · 'mauvaise' · 'inconnue' (transporteur sans forme connue, mais forme générale bonne).
export function formeSuivi(numero, transporteur) {
  const n = normaliserSuivi(numero);
  if (!FORME_GENERALE.test(n)) return 'mauvaise';
  const f = familleTransporteur(transporteur);
  if (!f) return 'inconnue';
  return FORMES[f].some((re) => re.test(n)) ? 'ok' : 'mauvaise';
}

export const VERDICTS_SUIVI = Object.freeze(['pret', 'pret-forme', 'deja', 'commande', 'commande-inconnue', 'pas-a-expedier', 'transporteur', 'forme', 'doublon-fichier', 'deja-pris', 'vide']);
const ENVOYABLES = new Set(['pret', 'pret-forme']);
export const envoyable = (v) => ENVOYABLES.has(v);

// `lignes` : [{ orderId, suivi, transporteur, _ligne }] (fichier lu ou saisie) ;
// `contexte` : { commandes: Map(orderId → { etat: 'a-expedier' | 'expediee' | 'annulee' | 'non-payee', suivis: [n°] }) | null,
//                transporteurs: Set(codes d'eBay) | null (liste pas lue ⇒ tout transporteur refusé : on ne devine pas),
//                dejaEnvoyes: Map(n° normalisé → orderId) | null (journal pas lu ⇒ null) }.
// Rend { lignes: [{ …, numero, verdict }], prets, refuses, sansJournal }.
export function jugerSuivis(lignes, { commandes = null, transporteurs = null, dejaEnvoyes = null } = {}) {
  const L = Array.isArray(lignes) ? lignes : [];
  const compte = new Map();
  for (const l of L) { const n = normaliserSuivi(l && l.suivi); if (n) compte.set(n, (compte.get(n) || 0) + 1); }
  const out = L.map((l) => {
    const orderId = String((l && l.orderId) || '').trim();
    const numero = normaliserSuivi(l && l.suivi);
    const transporteur = String((l && l.transporteur) || '').trim();
    const base = { _ligne: l && l._ligne, orderId, numero, transporteur };
    if (!orderId && !numero) return { ...base, verdict: 'vide' };
    if (!ID_COMMANDE.test(orderId)) return { ...base, verdict: 'commande' };
    const c = commandes instanceof Map ? commandes.get(orderId) : null;
    if (commandes instanceof Map && !c) return { ...base, verdict: 'commande-inconnue' };
    if (c && Array.isArray(c.suivis) && c.suivis.map(normaliserSuivi).includes(numero)) return { ...base, verdict: 'deja' };
    if (c && c.etat !== 'a-expedier') return { ...base, verdict: 'pas-a-expedier', etat: c.etat };
    if (!(transporteurs instanceof Set) || !transporteurs.has(transporteur)) return { ...base, verdict: 'transporteur' };
    const forme = formeSuivi(numero, transporteur);
    if (forme === 'mauvaise') return { ...base, verdict: 'forme' };
    if ((compte.get(numero) || 0) > 1) return { ...base, verdict: 'doublon-fichier' };
    if (dejaEnvoyes instanceof Map && dejaEnvoyes.has(numero) && dejaEnvoyes.get(numero) !== orderId) return { ...base, verdict: 'deja-pris', autre: dejaEnvoyes.get(numero) };
    return { ...base, verdict: forme === 'ok' ? 'pret' : 'pret-forme' };
  });
  const prets = out.filter((x) => envoyable(x.verdict)).length;
  return { lignes: out, prets, refuses: out.filter((x) => !envoyable(x.verdict) && x.verdict !== 'deja' && x.verdict !== 'vide').length, sansJournal: !(dejaEnvoyes instanceof Map) };
}

// Le fichier ⇒ les lignes (colonnes reconnues par leur nom). Rend { lignes, manque: [champs absents] }.
export function lireFichierSuivis(texte) {
  const t = lireTableau(texte, COLONNES_SUIVI);
  const manque = ['orderId', 'suivi'].filter((k) => t.colonnes[k] == null);
  return { lignes: t.lignes, manque, transporteurColonne: t.colonnes.transporteur != null };
}

// L'état d'une commande eBay rangée, pour le jugement. `etatCommandeEbay` (api/_lib/ebay-etat-commande.js) est passé par
// l'appelant (une règle, un propriétaire).
export function etatPourSuivi(o, etatCommandeEbay) {
  if (!o || typeof o !== 'object') return null;
  const annul = o.cancelStatus && o.cancelStatus.cancelState;
  if (annul && !['NONE_REQUESTED', 'CANCEL_REJECTED'].includes(annul)) return 'annulee';
  if (String(o.orderPaymentStatus || '') !== 'PAID') return 'non-payee';
  const e = typeof etatCommandeEbay === 'function' ? etatCommandeEbay(o) : null;
  return e && e.peutExpedier ? 'a-expedier' : 'expediee';
}

// Les commandes SANS suivi, triées par date limite (la plus proche d'abord) ; `limiteDe` = `limiteEnvoiEbay`.
// Rend [{ orderId, limite, heures }] ; une commande sans limite connue vient à la fin (jamais cachée).
export function sansSuiviParLimite(commandes, { limiteDe, maintenant = Date.now() } = {}) {
  if (!Array.isArray(commandes)) return null;
  return commandes.map((o) => {
    const l = typeof limiteDe === 'function' ? limiteDe(o) : null;
    return { o, orderId: String((o && o.orderId) || ''), limite: Number.isFinite(l) ? l : null, heures: Number.isFinite(l) ? Math.floor((l - maintenant) / 3600000) : null };
  }).filter((x) => x.orderId).sort((a, b) => (a.limite ?? Infinity) - (b.limite ?? Infinity) || a.orderId.localeCompare(b.orderId));
}
