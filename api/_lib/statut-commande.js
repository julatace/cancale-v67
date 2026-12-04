// ════════════════════════════════════════════════════════════════════════════
//  LE STATUT D'UNE COMMANDE VESTIAIRE OU LEBONCOIN — UNE RÈGLE, L'APP ET LE PANNEAU (4 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Capture de Julien (panneau de l'extension sur vestiairecollective.com → « Commandes ») : une vente
// Vestiaire du 2 nov., prise en charge par Chronopost le 7 nov. et LIVRÉE le 18 nov., restait « À expédier »
// (« à expédier et annulée c'est la même, tu dois pas faire d'erreur comme ça »). Le panneau lisait le drapeau
// `aExpedier` (posé par la liste « à expédier » du 2 nov., jamais relue en entier) AVANT tout le reste, sans la
// preuve du transporteur ni les étapes lues.
//
// LA RÈGLE (dans cet ordre) :
//   annulee   — la plateforme le dit (règles du site : `vcVenteAnnulee`, `lbcAnnulee`) ;
//   finalisee — terminée / versée (étapes lues, mot du site) ;
//   livree    — le TRANSPORTEUR l'a livrée ou l'acheteur l'a retirée, par SON n° de suivi EXACT (ligne
//               `depart_*`, api/_lib/depart-colis.js) ; ou les étapes lues le disent ;
//   en_route  — le transporteur l'a prise en charge (même ligne), ou les étapes lues le disent ;
//   a_verifier— encore « à expédier » d'après le site, la date limite est PASSÉE et rien ne prouve l'envoi ;
//   a_expedier— encore « à expédier », date limite pas passée (ou pas dite) ;
//   pas_su    — rien de tout ça n'est su. Jamais deviné, jamais par le titre (§5).
// La preuve du transporteur passe AVANT le drapeau « à expédier » : c'est le fait le plus sûr. Un n° porté par
// deux ventes (ou deux transporteurs) ne prouve rien.
//
// ⚠️ Fichier PUR, importé par l'app (src/etatVenteVc.js) et RECOPIÉ tel quel dans l'extension
//    (bloc <statut-commande-regle> de background.js, `node scripts/audit-statut-commandes.cjs --recopie`) avec les
//    règles de site qu'il lit. Ne pas modifier la copie : modifier ici, puis recopier.
// ════════════════════════════════════════════════════════════════════════════
import { aExpedierVc, vcVenteAnnulee, etapeMotVc, expeditionVc } from './vestiaire-regle.js';
import { lbcAnnulee, lbcFinalisee, lbcExpediee } from './ventes-regle.js';

export const STATUTS_COMMANDE = Object.freeze(['a_expedier', 'a_verifier', 'en_route', 'livree', 'finalisee', 'annulee', 'pas_su']);
const objSc = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const msSc = (x) => { if (Number.isFinite(x)) return x; const t = Date.parse(String(x == null ? '' : x)); return Number.isFinite(t) && t > 0 ? t : null; };
export const normSuiviSc = (v) => String(v == null ? '' : v).toUpperCase().replace(/[\s -]+/g, '').trim();
export const TOLERANCE_DEPART_SC_MS = 24 * 3600000;

// La date limite est-elle PASSÉE ? Jours CALENDAIRES à l'heure de Paris : la règle de `joursAvant` (< 0), celle de l'app
// (api/_lib/ebay-a-expedier.js) — le même jour bascule au même instant dans l'app et dans le panneau. Pas dite ⇒ non.
const jourParisSc = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
export function limiteDepasseeSc(limite, maintenant) {
  const s = String(limite == null ? '' : limite).trim();
  if (!s) return false;
  const t = Date.parse(s);
  if (!Number.isFinite(t)) return false;
  return jourParisSc(maintenant) > jourParisSc(t);
}

// La preuve du transporteur pour UN n° : `lignes` = les lignes `depart_*` lues en scalaires
// ({ suivi, priseAt, etat, arriveeAt, etatAt }), en tableau, Map ou objet. Rend { at, livre, livreAt } ou null.
// Deux lignes pour le même n° (deux transporteurs) ⇒ ambigu ⇒ null. Prise en charge datée de plus d'un jour avant
// la vente ⇒ l'identité est contredite ⇒ null. `ambigus` : les n° portés par plusieurs ventes.
export function preuveDepartSc(suivi, lignes, { venteMs = null, ambigus = null } = {}) {
  const k = normSuiviSc(suivi);
  if (!k || !lignes) return null;
  if (ambigus && typeof ambigus.has === 'function' && ambigus.has(k)) return null;
  const toutes = Array.isArray(lignes) ? lignes : lignes instanceof Map ? [...lignes.values()] : Object.values(objSc(lignes) || {});
  const miennes = toutes.filter((l) => l && normSuiviSc(l.suivi) === k);
  if (miennes.length !== 1) return null;
  const l = miennes[0];
  const at = msSc(l.priseAt);
  if (at == null) return null;
  const v = msSc(venteMs);
  if (v != null && at < v - TOLERANCE_DEPART_SC_MS) return null;
  const livre = l.etat === 'livre' || l.etat === 'retire';
  return { at, livre, livreAt: livre ? (msSc(l.arriveeAt) != null ? msSc(l.arriveeAt) : msSc(l.etatAt)) : null };
}

// LE VERDICT, à partir des faits d'un site (voir l'en-tête).
export function statutCommande(f, maintenant = Date.now()) {
  if (!objSc(f)) return 'pas_su';
  if (f.annulee) return 'annulee';
  if (f.finalisee) return 'finalisee';
  const d = objSc(f.depart);
  if ((d && d.livre) || f.livreeLue) return 'livree';
  if ((d && d.at != null) || f.partieLue) return 'en_route';
  if (f.aExpedier) return limiteDepasseeSc(f.limite, maintenant) ? 'a_verifier' : 'a_expedier';
  return 'pas_su';
}

// ── VESTIAIRE ── `v` : une vente de `vc_ventes.ventes` ; `departs` : lignes `depart_*` ; `ambigus` : Set de n°.
// Les étapes lues ne comptent que si la vente n'est plus « à expédier » d'après la règle la plus fraîche
// (`aExpedierVc` : une liste « à expédier » relue APRÈS la frise gagne). La preuve du transporteur compte toujours.
// `preuve` : la preuve DÉJÀ établie par l'appelant ({ at, livre }, `departProuve` de l'app) — elle remplace la lecture
// des lignes ; `null` = aucune.
export function faitsVenteVc(v, { departs = null, ambigus = null, lectures = null, preuve } = {}) {
  if (!objSc(v)) return null;
  const aExp = aExpedierVc(v, lectures);
  const e = objSc(v.etapesVc);
  const mot = (k) => (e && e[k] != null ? String(e[k]).trim().toLowerCase() : '');
  const m = etapeMotVc(v);
  const lu = !aExp;
  return {
    annulee: vcVenteAnnulee(v),
    finalisee: lu && (mot('sellerPayment') === 'done' || m === 'versee' || m === 'terminee'),
    livreeLue: lu && (mot('sellerDelivery') === 'done' || mot('sellerConformity') === 'done' || ['pending', 'ongoing'].includes(mot('sellerConformity')) || m === 'livree'),
    partieLue: lu && (expeditionVc(v).prouvee || m === 'en-route' || m === 'controle'),
    aExpedier: aExp,
    limite: v.limite || '',
    depart: preuve !== undefined ? (objSc(preuve) && preuve.at != null ? { at: preuve.at, livre: preuve.livre === true } : null)
      : v.suivi ? preuveDepartSc(v.suivi, departs, { venteMs: msSc(v.date), ambigus }) : null,
  };
}
export const statutVenteVc = (v, opts = {}, maintenant = Date.now()) => statutCommande(faitsVenteVc(v, opts), maintenant);

// ── LEBONCOIN ── `o` : une vente de `lbc_ventes.ventes` (les règles du site : `lbcAnnulee`, `lbcFinalisee`,
// `lbcExpediee`, api/_lib/ventes-regle.js). « À expédier » : l'étape `validation` seulement si rien ne dit qu'elle
// est partie, finie ou annulée.
export function faitsVenteLbc(o, { departs = null, ambigus = null } = {}) {
  if (!objSc(o)) return null;
  const annulee = lbcAnnulee(o), finalisee = !annulee && lbcFinalisee(o), partie = !annulee && !finalisee && lbcExpediee(o);
  const suivi = o.suivi || o.trackingNumber || '';
  return {
    annulee, finalisee, livreeLue: false, partieLue: partie,
    aExpedier: !annulee && !finalisee && !partie && o.stepStatus === 'validation',
    limite: '',
    depart: suivi ? preuveDepartSc(suivi, departs, { venteMs: msSc(o.dateVente || o.at), ambigus }) : null,
  };
}
export const statutVenteLbc = (o, opts = {}, maintenant = Date.now()) => statutCommande(faitsVenteLbc(o, opts), maintenant);
