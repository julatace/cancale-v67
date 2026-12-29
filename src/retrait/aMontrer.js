// ── src/retrait/aMontrer.js — CE QUE LA RANGÉE « VENDUE SUR X » DE MA JOURNÉE A LE DROIT DE PROPOSER (20 déc. 2026) ────────────
// Julien (20 déc., à l'ordinateur) : « pourquoi vendu sur Vinted, Adidas Spezial vert 39,5, pareil les Shox […] ça fait que me
// proposer ça tout en haut en défilé. C'est assez chiant, faut que je mette fait, ça me propose même d'imprimer le bordereau
// […] alors que la vente a été expédiée depuis très longtemps. Si j'ouvre Le Bon Coin, ça va rien me faire […] alors que les
// annonces ne sont même plus en ligne. »
//
// LA CAUSE (mesurée dans le code) : la liste `vrm_retirer_partout` garde une annonce tant que la vente est engagée — exprès, pour que
// l'extension puisse la remettre si la vente est annulée. La rangée montrait CHAQUE vente de cette liste :
//   · une annonce Leboncoin « active » d'après son DERNIER état capté (parfois de septembre) passait pour « encore en ligne » :
//     `chargerRetraitsMulti` ne lui appliquait ni la lecture complète la plus récente de « Mes annonces », ni la borne de 24 h
//     (`etatEnLigneLbc`, src/enLigneLbc.js) ⇒ « Encore sur Leboncoin », et « Ouvrir Leboncoin » menait à une annonce morte ;
//   · une vente déjà retirée partout restait en carte « Fait » jusqu'à SON toucher, et sa feuille proposait « Imprimer le
//     bordereau » sans regarder si le colis était déjà parti.
//
// LA RÈGLE (pure ; la rangée, la feuille et scripts/audit-vendue-bandeau.cjs exécutent CES fonctions) :
//   1. on ne propose « retirer ailleurs » que pour une annonce PROUVÉE en ligne (`prouve === true`, posé par `preuve*` ci-dessous
//      sur la lecture COMPLÈTE la plus récente du site, < 24 h, par identité) ; jamais lue, vieille, partielle ⇒ `null` ⇒ RIEN
//      dans la rangée (« pas su » ne vaut pas « oui » ; la feuille de l'article et la notification le disent toujours) ;
//   2. une annonce prouvée partie (`prouve === false`) est un retrait CONSTATÉ (api/_lib/retrait-guide.js `etatLigne`) : la vente
//      disparaît seule, sans « Fait » ;
//   3. SON « C'est fait » (`note`), une ligne « pas sûr » (vente pas prouvée) : rien dans la rangée ;
//   4. « Imprimer le bordereau » seulement si CE N° est dans la liste des colis À EXPÉDIER publiée par son propriétaire (Ventes,
//      `vrm_colis_aposter.liste`, la règle `aExpedier`), fraîche (12 h) ; partie, livrée, finie, ou pas su ⇒ pas de bouton.
import { etatEnLigneLbc } from '../enLigneLbc.js';
import { cleNum } from '../../api/_lib/numerotation.js';
import { listeReserveLaPlace } from './placeReservee.js';

export const FRAIS_PREUVE_MS = 24 * 3600e3;          // la borne de « en ligne » (<enligne-regle>, LBC_FRAIS_MS)
export const PUB_COLIS_FRAICHE_MS = 12 * 3600e3;     // la publication des colis à expédier n'est crue que 12 h (comme le badge)
const fraiche = (at, maintenant) => Number(at) > 0 && maintenant - Number(at) <= FRAIS_PREUVE_MS && Number(at) <= maintenant + 120000;

// ── LA PREUVE « EN LIGNE », PAR SITE : true (prouvée en ligne) · false (prouvée partie) · null (pas su) ─────────────────────────
// Leboncoin : la règle « en ligne » de Leboncoin (lecture complète de « Mes annonces » de SON compte, < 24 h, l'annonce dans ses `ids`).
export function preuveLbc(ad, { enVente, lectures = null, maintenant = Date.now() } = {}) {
  const e = etatEnLigneLbc(ad, { enVente, lectures, maintenant });
  return e.etat === 'enligne' ? true : e.etat === 'sortie' ? false : null;
}
// eBay : l'annonce vient de la lecture de SON compte ; elle ne prouve « en ligne » que si cette lecture est COMPLÈTE et a < 24 h.
export function preuveEbay({ active, complet, capturedAt, maintenant = Date.now() } = {}) {
  if (active === false) return false;
  if (active !== true) return null;
  return complet === true && fraiche(capturedAt, maintenant) ? true : null;
}
// Vinted : ouverte (ni fermée, ni masquée, ni brouillon) dans la lecture COMPLÈTE de son dressing, < 24 h.
export function preuveVinted(it, { complete, lu, maintenant = Date.now() } = {}) {
  if (!it || typeof it !== 'object') return null;
  if (it.is_closed || it.is_hidden || it.is_draft) return false;
  return complete === true && fraiche(lu, maintenant) ? true : null;
}
// Vestiaire : `retraitsVestiaire` ne dit déjà « active » que sur une lecture de moins de 24 h (api/_lib/vestiaire-regle.js).
export const preuveVestiaire = (active) => (active === true ? true : active === false ? false : null);

// ── LA RANGÉE ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Une ligne du guide (api/_lib/retrait-guide.js) que la rangée peut proposer : encore à retirer, PROUVÉE en ligne, vente sûre.
export function ligneAProposer(l) {
  return !!l && !l.pasSur && l.prouve === true && (l.etat === 'aFaire' || l.etat === 'aToi' || l.etat === 'verifier');
}
// Les ventes à montrer, chacune avec ses lignes à proposer (`aProposer`). Guide pas su (`null`) ⇒ `null` (rien n'est montré).
export function ventesAMontrer(guide) {
  if (!Array.isArray(guide)) return null;
  return guide.filter((v) => v && !v.fini)
    .map((v) => ({ ...v, aProposer: (v.lignes || []).filter(ligneAProposer) }))
    .filter((v) => v.aProposer.length > 0);
}
// La liste rangée suffit-elle à réserver la place de la rangée (synchrone, à la 1re image) ? Une annonce prouvée en ligne, sur un
// site MONTRÉ, pas déjà marquée « C'est fait » (29 déc., revue colis : src/retrait/placeReservee.js, le même test que le squelette).
export function listeAProposer(liste, marques = null) {
  return listeReserveLaPlace(liste, marques);
}

// ── « IMPRIMER LE BORDEREAU » ──────────────────────────────────────────────────────────────────────────────────────────────
// `pub` : `vrm_colis_aposter` (Ventes) — `liste` = les colis Vinted À EXPÉDIER, chacun avec son N° (le tampon d'un lot « 12+15 »).
const cleN = (x) => cleNum(x) || '';
export function impressionProposee(num, pub, maintenant = Date.now()) {
  if (!num || !pub || typeof pub !== 'object' || !Array.isArray(pub.liste)) return false;
  const at = Number(pub.at);
  if (!(at > 0) || maintenant - at > PUB_COLIS_FRAICHE_MS || at > maintenant + 120000) return false;
  const voulus = String(num).split('+').map(cleN).filter(Boolean);
  return pub.liste.some((c) => c && String(c.num || '').split('+').map(cleN).some((k) => voulus.includes(k)));
}
