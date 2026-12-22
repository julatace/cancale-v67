// ════════════════════════════════════════════════════════════════════════════
//  LA FRISE Vendue → Postée → Livrée → Payée POUR eBAY ET VESTIAIRE (3 nov.)
//
//  La même frise que Vinted (`friseVente`, src/recapVente.js, projetée par
//  `friseVenteFusion`) : ce module ne fait que dire QUELLES DONNÉES LUES
//  prouvent chaque étape. Aucune règle neuve sur la frise elle-même : une étape
//  n'est cochée que PROUVÉE (ou déduite d'une étape plus loin prouvée) ; ce qui
//  n'est pas lu reste « à venir » — jamais « en retard », jamais deviné d'une
//  date, d'un délai ou d'une absence.
//
//  VESTIAIRE — forme MESURÉE en lecture seule le 3 nov. (`vc_ventes`, 1 vente) :
//    `etapesVc` = { sellerSale, sellerShipment, sellerConformity, sellerDelivery,
//    sellerPayment } valant « done » / « pending » / « upcoming » (la frise du
//    vendeur telle que Vestiaire l'écrit) ; `etat` (« ACTION_NEEDED »),
//    `statutVc` (« shipmentInProgress »). Seul « done » prouve une étape.
//    + « Colis fait » posé par lui (`vrm_vc_colis_done`) prouve « Postée »,
//    + le mot de Vestiaire rangé par `etapeMotVc` (envoyée, livrée, versée…).
//  eBAY — `ebay_orders*` vide chez lui le 3 nov. (aucune commande rangée) : la
//    forme est celle de l'API Fulfillment `getOrders` que VRM range telle quelle.
//    Postée = `orderFulfillmentStatus` FULFILLED (ou SHIPPED) ; Payée =
//    l'argent LIBÉRÉ au vendeur (`paymentSummary.payments[].paymentHolds[]`
//    `holdState` RELEASED / RELEASE_CONFIRMED). ⚠️ `orderPaymentStatus: PAID`
//    veut dire que l'ACHETEUR a payé (avant l'envoi) : ce n'est PAS « Payée »
//    (sinon tout serait coché dès la vente). Livrée : l'API ne le dit pas ⇒
//    jamais cochée seule (déduite seulement si l'argent libéré est lu).
//  Une vente annulée / remboursée ⇒ `null` (pas de frise, l'état le dit).
//  Module PUR : `scripts/audit-frise-sites.cjs` l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { etapeMotVc, vcVenteAnnulee, vcVentePartie, dateVersementVc } from '../api/_lib/vestiaire-regle.js';
// (1er déc.) La date de versement LUE par la règle partagée, rendue en ISO comme les autres dates de la frise ; pas sue ⇒ null.
const verseIsoVc = (v) => { const t = dateVersementVc(v); return t > 0 ? new Date(t).toISOString() : null; };
import { etatCommandeEbay } from '../api/_lib/ebay-etat-commande.js';

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const fait = (etapes, k) => !!etapes && String(etapes[k] == null ? '' : etapes[k]).trim().toLowerCase() === 'done';

// Les preuves d'une vente Vestiaire (`v` = une ligne de `vc_ventes.ventes`,
// `colisFait` = la date du « Colis fait » posé par lui, ou rien).
export function preuvesFriseVc(v, colisFait = null) {
  if (!objet(v) || vcVenteAnnulee(v)) return null;
  const e = objet(v.etapesVc), mot = etapeMotVc(v);
  return {
    vendue: { lu: true, t: v.date || null },
    bordereau: { lu: !!(v.bordereau && v.bordereau.id), t: (v.bordereau && v.bordereau.at) || null },
    // (15 nov.) La preuve d'expédition passe par la règle partagée (`vcVentePartie` ⇐ `expeditionVc`,
    // l'état le plus frais gagne) : une liste « à expédier » relue APRÈS la frise ne coche pas « Postée ».
    deposee: { lu: !!colisFait || vcVentePartie(v), t: colisFait || null },
    livree: { lu: ['livree', 'terminee', 'versee'].includes(mot) || fait(e, 'sellerDelivery'), t: null },
    argent: { lu: mot === 'versee' || fait(e, 'sellerPayment'), t: verseIsoVc(v) },
  };
}

const LIBERE = /^(RELEASED|RELEASE_CONFIRMED)$/;
// L'argent libéré au vendeur : au moins une retenue lue, TOUTES libérées.
export function argentLibereEbay(o) {
  const pays = objet(o && o.paymentSummary) && Array.isArray(o.paymentSummary.payments) ? o.paymentSummary.payments : [];
  const holds = pays.flatMap((p) => (p && Array.isArray(p.paymentHolds) ? p.paymentHolds : []));
  if (!holds.length || !holds.every((h) => h && LIBERE.test(String(h.holdState || '').toUpperCase()))) return { lu: false, t: null };
  const dates = holds.map((h) => Date.parse(h.releaseDate || '')).filter(Number.isFinite);
  return { lu: true, t: dates.length ? new Date(Math.max(...dates)).toISOString() : null };
}
// Les preuves d'une commande eBay (forme `getOrders`).
export function preuvesFriseEbay(o) {
  if (!objet(o)) return null;
  const etat = etatCommandeEbay(o);
  if (etat.kind === 'cancelled' || etat.kind === 'refunded') return null;
  const ful = String(o.orderFulfillmentStatus || '').toUpperCase();
  return {
    vendue: { lu: true, t: o.creationDate || null },
    deposee: { lu: ful === 'FULFILLED' || ful === 'SHIPPED', t: null },
    livree: { lu: false, t: null },
    argent: argentLibereEbay(o),
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  (22 déc., lot lbc-vc-niveau) LA FRISE COMPLÈTE DE LEBONCOIN ET VESTIAIRE — la même que Vinted
//  (Vendue → Bordereau → Déposée → En route → [Contrôle] → Livrée → Finalisée → Versée, `friseProuvee`,
//  src/friseProuvee.js) : CHAQUE étape n'est cochée que si SA PROPRE donnée est lue. AUCUNE déduction (la
//  différence avec les 4 segments de la ligne ci-dessus) : une étape pas lue dit « pas lu » (« — »), jamais
//  « faite parce qu'une étape plus loin l'est », jamais devinée d'une date ou d'un délai.
//  `source` : un mot de la liste muette de src/FriseVente.jsx (transaction, extension, versement) ou '' — rien d'inventé
//  dans la bulle.
//  Rend { preuves, verification } pour `friseProuvee`, ou null (vente annulée, ou pas une vente).
// ════════════════════════════════════════════════════════════════════════════
import { lbcAnnulee } from '../api/_lib/ventes-regle.js';
import { ETAPE_CENTRE } from './verificationArticle.js';

const NON = Object.freeze({ lu: false });
const lueP = (t, source) => ({ lu: true, t: t == null || t === '' ? null : t, source });
const sans = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const motEtape = (e, k) => { const o = objet(e); return o && o[k] != null ? String(o[k]).trim().toLowerCase() : ''; };
const enCours = (x) => x === 'pending' || x === 'ongoing';
// La date du « Colis fait » (ms ou ISO) ; un simple drapeau (true, 1) prouve le dépôt sans date.
const dateFait = (c) => (typeof c === 'number' && c > 1e11) || (typeof c === 'string' && Number.isFinite(Date.parse(c))) ? c : null;

// LEBONCOIN — `o` : une transaction de `lbc_ventes.ventes` (vendeur) ; `colisFait` : la date (ou le drapeau) du
// « Colis fait » posé par LUI (`vrm_lbc_colis_done`) ; `bordereau` : SON bordereau relié par le n° de transaction
// ({ at }) ou rien — la transaction Leboncoin ne le dit pas : sans lui, « pas lu ».
//   Ce que Leboncoin ÉCRIT (mesuré, `lbcFinalisee` / `lbcExpediee` d'api/_lib/ventes-regle.js) : le statut du colis
//   (`parcelStatus` : in_transit, out_for_delivery, delivered…, `parcelColor` finished), le palier (`stepStatus`
//   done / cancelled) et son libellé (`stepLabel` : « Colis déposé », « Paiement effectué »…).
const RE_LBC_DEPOSE = /colis (?:depose|remis)|pris en charge|collecte|collected|dispatched|deposited/;
const RE_LBC_ROUTE = /in[_ -]?transit|out[_ -]?for[_ -]?delivery|shipped|en cours de livraison|expedie(?:e|s)?\b|en route/;
const RE_LBC_AVANT = /(?:a|avant) (?:envoyer|expedier)|attente (?:de |du )?(?:depot|expedition|prise en charge)/;
const RE_LBC_LIVRE = /\bdelivered\b|\blivre(?:e|s)?\b|colis recu/;
const RE_LBC_FIN = /termin|finalis|clotur|\bclos\b/;
const RE_LBC_PAYE = /paiement effectu|paiement verse|argent verse/;
export function preuvesFriseCompleteLbc(o, { colisFait = null, bordereau = null } = {}) {
  if (!objet(o) || o.isSeller === false || lbcAnnulee(o)) return null;
  const t = sans([o.parcelStatus, o.stepStatus, o.stepLabel].filter(Boolean).join(' '));
  const avant = RE_LBC_AVANT.test(t);
  const p = {};
  p.vendue = o.txId != null && String(o.txId) !== '' ? lueP(o.dateVente || o.date || null, 'transaction') : NON;
  p.bordereau = bordereau && objet(bordereau) ? lueP(bordereau.at || null, 'extension') : NON;
  p.deposee = colisFait ? lueP(dateFait(colisFait), '') : !avant && RE_LBC_DEPOSE.test(t) ? lueP(null, 'transaction') : NON;
  p.enroute = !avant && RE_LBC_ROUTE.test(t) ? lueP(null, 'transaction') : NON;
  p.livree = !avant && !/en cours de livraison|out[_ -]?for[_ -]?delivery/.test(t) && RE_LBC_LIVRE.test(t) ? lueP(null, 'transaction') : NON;
  p.finalisee = o.parcelColor === 'finished' || o.stepStatus === 'done' || RE_LBC_FIN.test(t) ? lueP(null, 'transaction') : NON;
  p.versee = RE_LBC_PAYE.test(t) ? lueP(null, 'transaction') : NON;
  return { preuves: p, verification: false };
}

// VESTIAIRE — `v` : une vente de `vc_ventes.ventes` ; `colisFait` : la date du « Colis fait » posé par LUI.
//   La frise du vendeur telle que Vestiaire l'écrit (`etapesVc` : sellerSale, sellerShipment, sellerConformity,
//   sellerDelivery, sellerPayment — « done » prouve, « pending » / « ongoing » dit « en cours »), son mot (`etapeMotVc`),
//   la date de versement LUE (`dateVersementVc`). Le contrôle de Vestiaire est l'étape « Au centre de vérification »
//   (comme une vente Vinted vérifiée), montrée seulement si Vestiaire l'écrit (frise ou mot).
export function preuvesFriseCompleteVc(v, colisFait = null) {
  if (!objet(v) || vcVenteAnnulee(v)) return null;
  const e = objet(v.etapesVc), mot = etapeMotVc(v);
  const s = (k) => motEtape(e, k);
  const p = {};
  p.vendue = s('sellerSale') === 'done' || v.date ? lueP(v.date || null, 'transaction') : NON;
  p.bordereau = v.bordereau && v.bordereau.id ? lueP(v.bordereau.at || null, 'extension') : NON;
  p.deposee = colisFait ? lueP(dateFait(colisFait), '') : s('sellerShipment') === 'done' ? lueP(null, 'transaction') : NON;
  p.enroute = enCours(s('sellerDelivery')) || /^deliveryInProgress$/i.test(String(v.statutVc || '').trim()) || mot === 'en-route' ? lueP(null, 'transaction') : NON;
  const verification = ['done', 'pending', 'ongoing'].includes(s('sellerConformity')) || mot === 'controle';
  if (verification) p[ETAPE_CENTRE.cle] = s('sellerConformity') === 'done' ? lueP(null, 'transaction') : NON;
  p.livree = s('sellerDelivery') === 'done' || mot === 'livree' ? lueP(null, 'transaction') : NON;
  p.finalisee = mot === 'terminee' ? lueP(null, 'transaction') : NON;
  const verse = verseIsoVc(v);
  p.versee = verse ? lueP(verse, 'versement') : s('sellerPayment') === 'done' || mot === 'versee' ? lueP(null, 'transaction') : NON;
  return { preuves: p, verification };
}
