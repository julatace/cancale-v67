// ── eBay : CE QUI RESTAIT À FAIRE SUR eBay, FAIT DEPUIS VRM (11 déc. 2026) ──────────────────────
// Julien, 11 déc. : « qu'il n'y ait rien à faire sur la vraie app eBay ».
// Inventaire et exceptions : docs/passation/2026-12-11-ebay-tout-dans-vrm.md.
//
// Gestes (api/ebay.js, actions du même nom), tous sur SON toucher ; `confirme:true` est exigé AVANT le jeton :
//   · `reclamations`          lecture : les réclamations « objet non reçu » ouvertes (Post-Order inquiry),
//                             avec le suivi de LA commande lu chez eBay (Fulfillment shipping_fulfillment) ;
//   · `reclamationsuivi`      donner à eBay le suivi DÉJÀ enregistré sur CETTE commande (jamais tapé, jamais
//                             deviné : un seul suivi lu ⇒ il part ; aucun ou plusieurs ⇒ rien, dit) ;
//   · `reclamationrembourser` rembourser l'acheteur : le montant VU doit être celui qu'eBay annonce ENCORE ;
//   · `retourrecu`            dire à eBay que l'article retourné est arrivé ;
//   · `annulerverif`          lecture : eBay accepte-t-il qu'il annule CETTE commande, et pour quel motif ;
//   · `annulervendeur`        annuler une commande payée (rupture, demande de l'acheteur, adresse) : eBay
//                             rembourse l'acheteur ; le total VU doit être celui de la commande relue.
// « Fait » se dit SEULEMENT relu chez eBay après l'envoi (état changé, suivi présent, commande CANCELED) ;
// envoyé mais pas encore relu ⇒ `fait:false, envoye:true`, dit tel quel. Pas de réponse ⇒ `incertain`
// (jamais « fait » ni « refusé »). Aucune étiquette achetée ici (§2.8), aucune donnée d'acheteur rangée.
// ⚠️ NON MESURÉ : chemins et corps de `provide_shipment_info`, `issue_refund` (réclamation),
//    `mark_as_received`, `cancellation/check_eligibility` et `cancellation` (motif vendeur) viennent de la
//    documentation Post-Order telle que je la connais : developer.ebay.com n'est pas joignable depuis la session.
import { entetesSignes, refusSignature } from './ebay-signature.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { reclamationsLues } from './ebay-crm.js';
import { RETOUR_FERME } from './ebay-apres-vente.js';

const ID = /^\d{1,24}$/;
const ID_COMMANDE = /^[A-Za-z0-9-]{1,64}$/;
export const LITIGE_FERME = /^(CLOSED|CS_CLOSED|RESOLVED|CANCELLED|EXPIRED|WON|LOST|CLOSED_.*)$/i;
// Les motifs qu'un VENDEUR peut donner (l'impayé a son geste : `annulerimpaye`).
export const MOTIFS_ANNULATION = Object.freeze(['OUT_OF_STOCK_OR_CANNOT_FULFILL', 'BUYER_ASKED_CANCEL', 'ADDRESS_ISSUES']);
const ANNULATION_LIBRE = /^(|NONE_REQUESTED|CANCEL_REJECTED)$/;
const maj = (v) => String(v == null ? '' : v).toUpperCase();
const enCentimes = (v) => { const s = String(v ?? '').trim().replace(',', '.'); if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null; return Math.round(Number(s) * 100); };
const montantDe = (m) => (m && typeof m === 'object' && enCentimes(m.value) != null && /^[A-Z]{3}$/.test(String(m.currency || '')) ? { value: String(m.value), currency: String(m.currency) } : null);
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const incertain = (quoi) => echec(`eBay n’a pas répondu — je ne sais pas si ${quoi}. Actualise dans un moment : VRM relit chez eBay avant de recommencer.`, 504, 'incertain');

// Le suivi d'UNE commande, lu chez eBay : { transporteur, numero } · 'aucun' · 'plusieurs' · null (pas su).
export function suiviUnique(data) {
  if (!data || typeof data !== 'object') return null;
  const l = Array.isArray(data.fulfillments) ? data.fulfillments : (data.total === 0 || data.total === '0' ? [] : null);
  if (!l) return null;
  const vus = new Map();
  for (const f of l) {
    const n = String((f && f.shipmentTrackingNumber) || '').trim(), t = String((f && f.shippingCarrierCode) || '').trim();
    if (n && t) vus.set(n.toUpperCase().replace(/\s+/g, ''), { transporteur: t, numero: n });
  }
  return vus.size === 1 ? [...vus.values()][0] : vus.size ? 'plusieurs' : 'aucun';
}
// L'état d'une réclamation relue (détail Post-Order) : { etat, montant, orderId } ou null.
export function reclamationDetail(d) {
  if (!d || typeof d !== 'object') return null;
  const etat = maj(d.inquiryStatusEnum || d.status || d.state);
  if (!etat) return null;
  const det = (d.inquiryDetails && typeof d.inquiryDetails === 'object') ? d.inquiryDetails : {};
  return { etat, montant: montantDe(d.claimAmount || det.claimAmount || det.totalAmount), orderId: String(d.orderId || d.legacyOrderId || det.orderId || '') };
}
// La commande relue : peut-elle être annulée par le vendeur ? Rend '' (oui) ou la raison.
export function commandeAnnulable(o) {
  if (!o || typeof o !== 'object') return 'pas-su';
  if (!ANNULATION_LIBRE.test(maj(o.cancelStatus && o.cancelStatus.cancelState))) return 'deja';
  if (maj(o.orderPaymentStatus) !== 'PAID') return 'pas-payee';
  if (maj(o.orderFulfillmentStatus) !== 'NOT_STARTED') return 'expediee';
  return '';
}
const datePaiement = (o) => { const p = (o && o.paymentSummary && Array.isArray(o.paymentSummary.payments)) ? o.paymentSummary.payments : []; for (const x of p) { const t = Date.parse((x && x.paymentDate) || ''); if (Number.isFinite(t)) return new Date(t).toISOString(); } return ''; };

export function creerToutEbay({ accessToken, apiOrigin = 'https://api.ebay.com', marketplace = 'EBAY_FR', signe = () => null, fetcher = (...a) => fetchAvecDelai(...a), marquerCommandeAnnulee = null, maintenant = () => Date.now(), lecturesMax = 12 }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const PO = `${apiOrigin}/post-order/v2`;
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, (r && r.reason) || 'jeton') }; };
  async function json(url, token, { method = 'GET', body, iaf = false, signer = false } = {}) {
    try {
      const corps = body !== undefined ? JSON.stringify(body) : undefined;
      const sig = signer ? entetesSignes(signe(), { methode: method, url, corps, maintenant: maintenant() }) : {};
      const r = await fetcher(url, { method, headers: { Authorization: (iaf ? 'IAF ' : 'Bearer ') + token, Accept: 'application/json', 'Content-Type': 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk(), ...sig }, ...(corps !== undefined ? { body: corps } : {}) });
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data, vide: !txt.trim() };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  // Une écriture qui n'a pas abouti : pas de réponse ⇒ incertain ; signature ; droit ; refus d'eBay.
  const ecritureRatee = (r, quoi, refus) => {
    if (r.coupure || r.status >= 500) return incertain(quoi);
    if (refusSignature(r)) return echec('eBay exige une signature que VRM n’a pas posée — rien n’a changé.', 200, 'signature');
    if (r.status === 401 || r.status === 403) return echec('eBay n’a pas autorisé VRM : reconnecte ton compte eBay (eBay → Compte).', 200, 'scope');
    return echec(refus, 200, 'refus');
  };
  const lireCommande = async (id, token) => {
    const r = await json(`${apiOrigin}/sell/fulfillment/v1/order/${encodeURIComponent(id)}`, token);
    return r.ok && r.data && String(r.data.orderId || '') === String(id) ? r.data : null;
  };
  const lireSuivi = async (orderId, token) => {
    if (!ID_COMMANDE.test(String(orderId || ''))) return null;
    const r = await json(`${apiOrigin}/sell/fulfillment/v1/order/${encodeURIComponent(orderId)}/shipping_fulfillment`, token);
    if (r.ok && (r.status === 204 || r.vide)) return 'aucun';
    return r.ok ? suiviUnique(r.data) : null;
  };
  const lireReclamation = async (id, token) => {
    const r = await json(`${PO}/inquiry/${encodeURIComponent(id)}`, token, { iaf: true });
    return r.ok ? { d: reclamationDetail(r.data), brut: r.data } : { d: null, r };
  };

  // ── Les réclamations « objet non reçu » ouvertes, avec le suivi de leur commande ──────────────
  async function reclamations(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${PO}/inquiry/search?limit=100`, a.token, { iaf: true });
    if (!r.ok) return r.status === 401 || r.status === 403 ? echec('eBay n’a pas autorisé VRM à lire tes réclamations : reconnecte ton compte eBay.', 200, 'scope') : echec('eBay n’a pas rendu tes réclamations.', r.status >= 400 ? r.status : 502, 'pas-su');
    const l = (r.status === 204 || r.vide) ? [] : reclamationsLues(r.data, 'reclamation');
    if (!l) return echec('eBay a rendu tes réclamations sous une forme que VRM ne sait pas lire.', 502, 'illisible');
    const ouvertes = l.filter((x) => x.ouvert);
    // Le suivi : une lecture par commande, bornée ; au-delà, « pas su » (dit), jamais « aucun ».
    let n = 0;
    for (const x of ouvertes) x.suivi = n++ < lecturesMax && x.orderId ? await lireSuivi(x.orderId, a.token) : null;
    return succes({ reclamations: ouvertes.map(({ acheteur, ...x }) => x) });
  }

  // ── Donner le suivi enregistré sur CETTE commande ───────────────────────────────────────────
  async function reclamationSuivi(b, ctx) {
    if (!b || b.confirme !== true) return echec('Confirme : rien n’a été envoyé.', 400, 'confirmation');
    const id = String(b.inquiryId || '');
    if (!ID.test(id)) return echec('Réclamation invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await lireReclamation(id, a.token);
    if (!v.d) return echec('Cette réclamation n’a pas pu être relue chez eBay — rien n’a été envoyé.', 409, 'pas-relue');
    if (LITIGE_FERME.test(v.d.etat)) return echec('Cette réclamation est close chez eBay.', 409, 'close');
    const orderId = v.d.orderId || String(b.orderId || '');
    const s = await lireSuivi(orderId, a.token);
    if (s === null) return echec('Le suivi de cette commande n’a pas pu être relu chez eBay — rien n’a été envoyé.', 409, 'suivi-pas-su');
    if (s === 'aucun') return echec('Aucun suivi n’est enregistré sur cette commande : enregistre d’abord l’expédition (Gérer la commande).', 409, 'sans-suivi');
    if (s === 'plusieurs') return echec('Cette commande porte plusieurs suivis : VRM ne choisit pas à ta place — rien n’a été envoyé.', 409, 'plusieurs-suivis');
    if (b.numeroVu != null && String(b.numeroVu).trim().toUpperCase().replace(/\s+/g, '') !== s.numero.toUpperCase().replace(/\s+/g, '')) return echec('Le suivi a changé chez eBay : relis-le avant d’envoyer.', 409, 'suivi-change');
    const w = await json(`${PO}/inquiry/${encodeURIComponent(id)}/provide_shipment_info`, a.token, { method: 'POST', iaf: true, body: { shippingCarrierName: s.transporteur, trackingNumber: s.numero } });
    if (!w.ok) return ecritureRatee(w, 'le suivi est parti', 'eBay a refusé ce suivi pour cette réclamation.');
    const apres = await lireReclamation(id, a.token);
    const vu = !!(apres.d && (apres.d.etat !== v.d.etat || JSON.stringify(apres.brut || {}).toUpperCase().includes(s.numero.toUpperCase())));
    return succes({ fait: vu, envoye: true, etat: apres.d ? apres.d.etat : null, suivi: s });
  }

  // ── Rembourser une réclamation : SON toucher, le montant VU = celui qu'eBay annonce encore ───────
  async function reclamationRembourser(b, ctx) {
    if (!b || b.confirme !== true) return echec('Confirme le remboursement : rien n’a été envoyé.', 400, 'confirmation');
    const id = String(b.inquiryId || '');
    if (!ID.test(id) || enCentimes(b.montantVu) == null || !/^[A-Z]{3}$/.test(String(b.devise || ''))) return echec('Montant ou réclamation invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await lireReclamation(id, a.token);
    if (!v.d) return echec('Cette réclamation n’a pas pu être relue chez eBay — rien n’a été envoyé.', 409, 'pas-relue');
    if (LITIGE_FERME.test(v.d.etat)) return echec('Cette réclamation est close chez eBay.', 409, 'close');
    const m = v.d.montant;
    if (!m) return echec('eBay n’annonce pas le montant de cette réclamation — rien n’a été envoyé.', 409, 'montant-inconnu');
    if (enCentimes(m.value) !== enCentimes(b.montantVu) || m.currency !== b.devise) return echec(`Le montant a changé chez eBay (${m.value} ${m.currency}). Relis-le avant de rembourser.`, 409, 'montant-change');
    const w = await json(`${PO}/inquiry/${encodeURIComponent(id)}/issue_refund`, a.token, { method: 'POST', iaf: true, signer: true, body: { comments: { content: 'Remboursement' } } });
    if (!w.ok) return ecritureRatee(w, 'le remboursement est parti', 'eBay a refusé le remboursement de cette réclamation.');
    const apres = await lireReclamation(id, a.token);
    return succes({ fait: !!(apres.d && LITIGE_FERME.test(apres.d.etat)), envoye: true, etat: apres.d ? apres.d.etat : null, montant: m });
  }

  // ── Le retour est arrivé chez lui ───────────────────────────────────────────────────────────
  const etatRetour = (d) => maj(d && ((d.summary && d.summary.state) || d.state || (d.summary && d.summary.status) || d.status));
  async function retourRecu(b, ctx) {
    if (!b || b.confirme !== true) return echec('Confirme : rien n’a été envoyé.', 400, 'confirmation');
    const id = String(b.returnId || '');
    if (!ID.test(id)) return echec('Retour invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await json(`${PO}/return/${encodeURIComponent(id)}`, a.token, { iaf: true });
    const avant = v.ok ? etatRetour(v.data) : '';
    if (!avant) return echec('Ce retour n’a pas pu être relu chez eBay — rien n’a été envoyé.', 409, 'pas-relu');
    if (RETOUR_FERME.test(avant)) return echec('Ce retour est déjà clos chez eBay.', 409, 'close');
    if (avant === 'RETURN_REQUESTED') return echec('Le retour n’est pas encore accepté : décide d’abord.', 409, 'etat');
    if (/RECEIVED/.test(avant)) return succes({ fait: true, deja: true, etat: avant });
    const w = await json(`${PO}/return/${encodeURIComponent(id)}/mark_as_received`, a.token, { method: 'POST', iaf: true, body: {} });
    if (!w.ok) return ecritureRatee(w, 'c’est parti', 'eBay a refusé : ce retour ne peut pas être marqué reçu maintenant.');
    const r2 = await json(`${PO}/return/${encodeURIComponent(id)}`, a.token, { iaf: true });
    const apres = r2.ok ? etatRetour(r2.data) : '';
    return succes({ fait: !!apres && apres !== avant, envoye: true, etat: apres || null });
  }

  // ── Annuler une commande payée, par le vendeur ──────────────────────────────────────────────
  const motifOk = (m) => MOTIFS_ANNULATION.includes(String(m || ''));
  async function eligible(o, token) {
    const r = await json(`${PO}/cancellation/check_eligibility`, token, { method: 'POST', iaf: true, body: { legacyOrderId: String(o.legacyOrderId || o.orderId) } });
    if (!r.ok || !r.data || typeof r.data.eligible !== 'boolean') return { su: false, r };
    return { su: true, oui: r.data.eligible === true, pourquoi: (Array.isArray(r.data.failureReason) ? r.data.failureReason : []).map(String).slice(0, 4) };
  }
  async function annulerVerif(b, ctx) {
    const id = String((b && b.orderId) || '');
    if (!ID_COMMANDE.test(id)) return echec('Commande invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const o = await lireCommande(id, a.token);
    if (!o) return echec('Commande pas relue chez eBay.', 502, 'pas-su');
    const pas = commandeAnnulable(o);
    const total = montantDe(o.pricingSummary && o.pricingSummary.total);
    if (pas) return succes({ annulable: false, raison: pas, total });
    const e = await eligible(o, a.token);
    if (!e.su) return succes({ annulable: null, raison: 'eligibilite-pas-sue', total });
    return succes({ annulable: e.oui, raison: e.oui ? '' : 'refus-ebay', pourquoi: e.pourquoi, total, motifs: MOTIFS_ANNULATION });
  }
  async function annulerVendeur(b, ctx) {
    if (!b || b.confirme !== true) return echec('Confirme l’annulation : rien n’a été envoyé.', 400, 'confirmation');
    const id = String(b.orderId || '');
    if (!ID_COMMANDE.test(id) || !motifOk(b.motif) || enCentimes(b.totalVu) == null) return echec('Commande, motif ou montant invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const avant = await lireCommande(id, a.token);
    if (!avant) return echec('Commande pas relue chez eBay : rien n’a été envoyé.', 502, 'pas-su');
    const pas = commandeAnnulable(avant);
    if (pas) return echec('eBay ne permet plus d’annuler cette commande ici — rien n’a été envoyé.', 409, pas);
    const total = montantDe(avant.pricingSummary && avant.pricingSummary.total);
    if (!total || enCentimes(total.value) !== enCentimes(b.totalVu)) return echec('Le total de la commande a changé chez eBay : relis-le avant d’annuler.', 409, 'montant-change');
    const e = await eligible(avant, a.token);
    if (!e.su) return echec('eBay n’a pas dit si cette commande peut être annulée — rien n’a été envoyé.', 409, 'eligibilite-pas-sue');
    if (!e.oui) return echec('eBay refuse l’annulation de cette commande.', 409, 'refus-ebay');
    const paye = datePaiement(avant);
    const w = await json(`${PO}/cancellation`, a.token, { method: 'POST', iaf: true, signer: true, body: { legacyOrderId: String(avant.legacyOrderId || id), cancelReason: String(b.motif), buyerPaid: true, ...(paye ? { buyerPaidDate: { value: paye } } : {}) } });
    if (!w.ok) return ecritureRatee(w, 'l’annulation est partie', 'eBay a refusé cette annulation.');
    const cancelId = String((w.data && w.data.cancelId) || '');
    const apres = await lireCommande(id, a.token);
    const fait = !!apres && maj(apres.cancelStatus && apres.cancelStatus.cancelState) === 'CANCELED';
    const commandeRangee = fait && marquerCommandeAnnulee ? await marquerCommandeAnnulee(id, ctx).catch(() => false) : null;
    return succes({ fait, envoye: true, orderId: id, cancelId, etat: apres ? maj(apres.cancelStatus && apres.cancelStatus.cancelState) : null, commandeRangee });
  }

  return { reclamations, reclamationSuivi, reclamationRembourser, retourRecu, annulerVerif, annulerVendeur };
}
