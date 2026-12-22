// ── eBay : DONNER À L'ACHETEUR L'ÉTIQUETTE DE RETOUR QU'IL A DÉJÀ (22 déc. 2026, lot ebay-plus-22dec) ──────────────
// Julien : retours et litiges eBay dans VRM, « envoyer une étiquette de retour seulement par les routes officielles,
// toujours sur SON toucher avec confirmation, jamais automatique ».
//
// UNE action de api/ebay.js (aucune 13e fonction) : `etiquetteretour` (ÉCRITURE) — Post-Order v2
// `POST /post-order/v2/return/{returnId}/add_shipping_label` : le vendeur DONNE à eBay le transporteur et le n° de suivi
// de l'étiquette de retour qu'il s'est procurée LUI-MÊME ; eBay les transmet à l'acheteur.
//
// CE QUI NE CHANGE JAMAIS (tenu par scripts/audit-ebay-retour-etiquette.cjs, faux eBay, mutations) :
//   · §2.8 : VRM n'ACHÈTE AUCUNE étiquette. La route d'eBay qui GÉNÈRE (et facture) une étiquette de retour
//     (`initiate_shipping_label`) n'est JAMAIS appelée ; l'adresse est refusée ici avant tout envoi ;
//   · `confirme: true` exigé AVANT le jeton (son toucher + sa confirmation) ; aucun automatisme ne l'appelle ;
//   · le retour est RELU chez eBay juste avant : accepté, ni clos, ni déjà muni d'un suivi de retour (un suivi déjà là
//     ⇒ rien ne repart) ; pas relu ⇒ rien n'est envoyé ;
//   · le n° de suivi et le transporteur sont SAISIS par lui (6 à 40 lettres ou chiffres ; un transporteur de la liste) ;
//   · « fait » seulement RELU chez eBay après l'envoi (le suivi de retour lu = celui envoyé) ; envoyé mais pas encore
//     relu ⇒ `fait:false, envoye:true` ; pas de réponse ⇒ « incertain » (jamais « fait » ni « refusé ») ;
//   · le pays est un paramètre (`marketplace`, l'en-tête X-EBAY-C-MARKETPLACE-ID du compte).
// (22 déc., lot ebay-fini) RELU SUR LA DOC OFFICIELLE (Post-Order v2.10.1, lue le 22 déc. 2026) :
//   https://developer.ebay.com/devzone/post-order/post-order_v2_return-returnid_add_shipping_label__post.html
//   · `labelAction` est OBLIGATOIRE (LabelActionEnum) — il manquait. Une étiquette que le vendeur s'est procurée LUI-MÊME
//     (hors eBay) = `PURCHASE_LABEL` (« the seller has purchased their own (non-eBay) shipping label ») ;
//   · `carrierEnum` ne connaît que ShippingCarrierEnum (https://developer.ebay.com/devzone/post-order/types/ShippingCarrierEnum.html) :
//     ni CHRONOPOST, ni DPD, ni GLS ⇒ ceux-là partent en `OTHER` + `carrierName` (« used to show the name of the carrier ») ;
//   · « This method is not supported in the Sandbox environment » : aucun essai possible hors production.
// ⚠️ Toujours NON MESURÉ contre un vrai retour. eBay qui refuse (400) ⇒ « refusé », dit tel quel.
import { fetchAvecDelai } from './fetch-delai.js';
import { refusSignature } from './ebay-signature.js';
import { retoursEbay, RETOUR_FERME } from './ebay-apres-vente.js';

const ID = /^\d{1,24}$/;
export const SUIVI_RETOUR = /^[A-Za-z0-9]{6,40}$/;
// Les transporteurs proposés (valeurs de `ShippingCarrierEnum` de Post-Order telles que documentées ; « OTHER » si le
// sien n'y est pas). Une valeur hors liste ne part pas.
export const TRANSPORTEURS_RETOUR = Object.freeze(['COLISSIMO', 'CHRONOPOST', 'LA_POSTE', 'MONDIAL_RELAY', 'DHL', 'UPS', 'DPD', 'GLS', 'FEDEX', 'OTHER']);
// Les états où eBay attend l'étiquette du vendeur : le retour est ACCEPTÉ et l'article pas encore parti.
export const ATTEND_ETIQUETTE = /^(RETURN_ACCEPTED|AWAITING_ITEM|RETURN_LABEL_REQUESTED|RETURN_LABEL_PENDING|READY_FOR_SHIPPING|ITEM_READY_TO_SHIP)$/;
// Les valeurs que ShippingCarrierEnum connaît (doc officielle) ; les autres choix partent en OTHER + leur nom.
export const CARRIER_ENUM_DOC = Object.freeze(['AUSTRALIA_POST', 'BARTOLINI', 'CANADA_POST', 'COLISSIMO', 'COLLECT_PLUS', 'CORREOS', 'DEUTSCHE_POST', 'DHL', 'FEDEX', 'HERMES', 'LA_POSTE', 'MONDIAL_RELAY', 'MRW', 'NEXIVE', 'OTHER', 'PARCEL_FORCE', 'POSTE', 'ROYAL_MAIL', 'SEUR', 'UNKNOWN', 'UPS', 'USPS']);
const NOM_HORS_ENUM = Object.freeze({ CHRONOPOST: 'Chronopost', DPD: 'DPD', GLS: 'GLS' });
// Le corps envoyé à `add_shipping_label` (pur, exporté pour l'audit).
export function corpsEtiquetteRetour(j) {
  const dansEnum = CARRIER_ENUM_DOC.includes(j.transporteur);
  return {
    labelAction: 'PURCHASE_LABEL',
    carrierEnum: dansEnum ? j.transporteur : 'OTHER',
    ...(dansEnum ? {} : { carrierName: NOM_HORS_ENUM[j.transporteur] || j.transporteur }),
    trackingNumber: j.suivi,
    ...(j.commentaire ? { comments: { content: j.commentaire } } : {}),
  };
}
// La route qui ACHÈTE une étiquette chez eBay : interdite (§2.8). Exportée pour l'audit.
export const ROUTE_ACHAT_INTERDITE = /initiate_shipping_label/i;

const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });

// Ce que la route juge AVANT d'appeler eBay (pur). Rend { ok } ou { ok:false, raison }.
export function jugerEtiquette(b) {
  if (!b || b.confirme !== true) return { ok: false, raison: 'confirmation' };
  if (!ID.test(String(b.returnId || ''))) return { ok: false, raison: 'invalide' };
  const suivi = String(b.suivi || '').replace(/\s+/g, '');
  if (!SUIVI_RETOUR.test(suivi)) return { ok: false, raison: 'suivi-invalide' };
  if (!TRANSPORTEURS_RETOUR.includes(String(b.transporteur || ''))) return { ok: false, raison: 'transporteur' };
  const commentaire = String(b.commentaire || '').trim();
  if (commentaire.length > 500) return { ok: false, raison: 'invalide' };
  return { ok: true, suivi, transporteur: String(b.transporteur), commentaire };
}
// L'état relu d'un retour décide (pur) : { ok } ou { ok:false, raison }.
export function retourAttendEtiquette(r) {
  if (!r) return { ok: false, raison: 'pas-relu' };
  const e = String(r.etat || '').toUpperCase();
  if (RETOUR_FERME.test(e)) return { ok: false, raison: 'close' };
  if (r.suiviRetour) return { ok: false, raison: 'deja', suivi: r.suiviRetour };
  if (!ATTEND_ETIQUETTE.test(e)) return { ok: false, raison: 'etat' };
  return { ok: true };
}

export function creerEtiquetteRetourEbay({ accessToken, apiOrigin = 'https://api.ebay.com', marketplace = 'EBAY_FR', fetcher = (...a) => fetchAvecDelai(...a) }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const PO = `${apiOrigin}/post-order/v2`;
  async function json(url, token, { method = 'GET', body } = {}) {
    if (ROUTE_ACHAT_INTERDITE.test(url)) return { status: 0, ok: false, data: null, interdit: true };   // §2.8, même par erreur
    try {
      const corps = body !== undefined ? JSON.stringify(body) : undefined;
      const r = await fetcher(url, { method, headers: { Authorization: 'IAF ' + token, Accept: 'application/json', 'Content-Type': 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk() }, ...(corps !== undefined ? { body: corps } : {}) });
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  const relire = async (id, token) => {
    const r = await json(`${PO}/return/${encodeURIComponent(id)}`, token);
    if (!r.ok || !r.data) return null;
    const l = retoursEbay({ members: [r.data.summary || r.data] });
    return l && l[0] && l[0].returnId === String(id) ? l[0] : null;
  };
  async function etiquetteRetour(b, ctx) {
    const j = jugerEtiquette(b);
    if (!j.ok) {
      const dits = { confirmation: 'Confirme : rien n’a été envoyé.', invalide: 'Retour invalide.', 'suivi-invalide': 'N° de suivi illisible (6 à 40 lettres ou chiffres) — rien n’a été envoyé.', transporteur: 'Choisis le transporteur dans la liste — rien n’a été envoyé.' };
      return echec(dits[j.raison] || 'Rien n’a été envoyé.', 400, j.raison);
    }
    const a = await accessToken(ctx);
    if (!(a && a.ok && a.token)) return echec((a && a.error) || 'Compte eBay indisponible.', (a && a.status) || 502, (a && a.reason) || 'jeton');
    const avant = await relire(b.returnId, a.token);
    const v = retourAttendEtiquette(avant);
    if (!v.ok) {
      if (v.raison === 'deja') return succes({ fait: true, deja: true, suivi: v.suivi });
      const dits = { 'pas-relu': 'Ce retour n’a pas pu être relu chez eBay — rien n’a été envoyé.', close: 'Ce retour est déjà clos chez eBay.', etat: 'eBay n’attend pas d’étiquette pour ce retour (accepte-le d’abord, ou il est déjà parti).' };
      return echec(dits[v.raison], 409, v.raison);
    }
    const w = await json(`${PO}/return/${encodeURIComponent(b.returnId)}/add_shipping_label`, a.token, { method: 'POST', body: corpsEtiquetteRetour(j) });
    if (!w.ok) {
      if (w.coupure || w.status >= 500) return echec('eBay n’a pas répondu — je ne sais pas si l’étiquette est partie. Actualise dans un moment : VRM relit chez eBay avant de recommencer.', 504, 'incertain');
      if (refusSignature(w)) return echec('eBay exige une signature que VRM n’a pas posée — rien n’a changé.', 200, 'signature');
      if (w.status === 401 || w.status === 403) return echec('eBay n’a pas autorisé VRM : reconnecte ton compte eBay (eBay → Compte).', 200, 'scope');
      if (w.status === 404) return echec('eBay ne propose pas cette route pour ce retour : donne l’étiquette sur ebay.fr.', 200, 'route-absente');
      return echec('eBay a refusé cette étiquette (transporteur ou n° de suivi).', 200, 'refus');
    }
    const apres = await relire(b.returnId, a.token);
    const vu = !!(apres && apres.suiviRetour && apres.suiviRetour.toUpperCase() === j.suivi.toUpperCase());
    return succes({ fait: vu, envoye: true, suivi: j.suivi });
  }
  return { etiquetteRetour };
}
