// ════════════════════════════════════════════════════════════════════════════
//  eBAY · GÉRER — LES RÈGLES PURES (23 déc. 2026, lot ebay-gestion — Julien : « lance tout », pour N'IMPORTE QUEL ARTICLE)
// ════════════════════════════════════════════════════════════════════════════
// La même source pour l'écran (src/ebay/gerer/GererEbay.jsx) et la route (api/_lib/ebay-gerer.js). Aucune lecture, aucun
// appel, aucune date prise en douce (`maintenant` est un paramètre).
// Règles de Julien qui tiennent ici :
//   · §2.8 : sur eBay l'ACHETEUR paie le port — aucun tarif à 0, jamais « livraison gratuite » (`politiqueParPays`) ;
//   · plancher (prix mini, sinon SA règle générale — sans-achat-10, 23 déc. : le prix d’achat ne sert jamais de plancher) jamais franchi par un geste de VRM (`paliersDegressifs`, `refusDepuisPlancher`,
//     `offreQuestion`) ; plancher PAS SU (undefined) ⇒ refusé, jamais deviné ;
//   · §5 : identité seulement (n° de commande, n° d'annonce, n° de suivi) — jamais le titre (`suivisAEnvoyer`) ;
//   · §3 : un automatisme est ÉTEINT par défaut (`REGLE_RETOUR_DEFAUT.actif === false`) ;
//   · « pas su » ≠ 0 : une valeur absente ⇒ null, une couverture partielle se dit (`tempsReponse`, `courbeAnnonce`).
// ⚠️ NON MESURÉ : les formes d'eBay viennent de la documentation officielle (pages citées à chaque règle) ; aucun appel réel.
// ════════════════════════════════════════════════════════════════════════════

import { jourParis } from '../../dateParis.js';
const ID = /^\d{1,19}$/;
const COMMANDE = /^\d{2}-\d{5}-\d{5}$/;
const entier = (v) => (Number.isInteger(v) ? v : (typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v.trim()) : null));
const centimes = (v) => {
  if (Number.isInteger(v)) return v;
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
};
export const enCentimes = centimes;
const euros = (c) => (c / 100).toFixed(2);
const ms = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) ? t : null; };

// ── 13. PRIX DÉGRESSIF SELON LA QUANTITÉ (Marketing API, promotion `VOLUME_DISCOUNT`) ─────────────────────────────────
// Doc : developer.ebay.com/api-docs/sell/marketing/resources/item_promotion/methods/createItemPromotion — « volume pricing » :
// la 1re règle est minQuantity 1 à 0 %, puis 2, 3, 4 (au plus) avec un pourcentage qui MONTE. L'annonce doit avoir au moins
// 2 exemplaires. Chaque prix unitaire remisé reste ≥ SON plancher.
// `paliers` : [{ min: 2, pourcent: 5 }, { min: 3, pourcent: 10 }, …] ; `plancherC` : undefined = pas su · null = aucun · nombre.
export function paliersDegressifs({ prixC, quantite, paliers, plancherC } = {}) {
  if (!Number.isInteger(prixC) || prixC <= 0) return { ok: false, raison: 'prix' };
  const q = entier(quantite);
  if (q == null || q < 2) return { ok: false, raison: 'quantite' };
  if (plancherC === undefined) return { ok: false, raison: 'plancher-pas-su' };
  const l = Array.isArray(paliers) ? paliers.map((p) => ({ min: entier(p && p.min), pourcent: entier(p && p.pourcent) })) : [];
  if (!l.length || l.length > 3) return { ok: false, raison: 'paliers' };
  let minAvant = 1, pAvant = 0;
  for (const p of l) {
    if (p.min == null || p.pourcent == null || p.min !== minAvant + 1 || p.min > 4 || p.pourcent <= pAvant || p.pourcent > 80) return { ok: false, raison: 'paliers' };
    minAvant = p.min; pAvant = p.pourcent;
  }
  if (l[l.length - 1].min > q) return { ok: false, raison: 'quantite' };
  const prix = l.map((p) => ({ ...p, prixC: Math.round(prixC * (100 - p.pourcent) / 100) }));
  const sous = Number.isInteger(plancherC) ? prix.find((p) => p.prixC < plancherC) : null;
  if (sous) return { ok: false, raison: 'sous-plancher', palier: sous.min, plancherC, prixC: sous.prixC };
  return { ok: true, paliers: prix };
}
export function corpsPromotionVolume({ listingId, paliers, marketplace, nom, debut, fin = null } = {}) {
  if (!ID.test(String(listingId || '')) || !Array.isArray(paliers) || !paliers.length || !/^EBAY_[A-Z]{2,3}$/.test(String(marketplace || ''))) return null;
  const d = ms(debut); const f = fin == null ? null : ms(fin);
  if (d == null || (f != null && f <= d)) return null;
  return {
    name: String(nom || 'VRM').slice(0, 90),
    marketplaceId: marketplace,
    promotionStatus: 'SCHEDULED',
    promotionType: 'VOLUME_DISCOUNT',
    startDate: new Date(d).toISOString(),
    ...(f != null ? { endDate: new Date(f).toISOString() } : {}),
    inventoryCriterion: { inventoryCriterionType: 'INVENTORY_BY_VALUE', listingIds: [String(listingId)] },
    discountRules: [
      { discountSpecification: { minQuantity: 1 }, discountBenefit: { percentageOffItem: '0' }, ruleOrder: 1 },
      ...paliers.map((p, i) => ({ discountSpecification: { minQuantity: p.min }, discountBenefit: { percentageOffItem: String(p.pourcent) }, ruleOrder: i + 2 })),
    ],
  };
}

// ── 14. HISTORIQUE DES OFFRES D'UNE ANNONCE (Trading GetBestOffers, BestOfferStatus=All) ─────────────────────────────
// `offres` : la forme de `offresEbay` (api/_lib/ebay-gestion.js) — { id, itemId, price, currency, status, expiresAt, quantity }.
// Aucun acheteur n'est rendu (son pseudo reste chez eBay) : des MONTANTS et des ÉTATS, la plus récente d'abord.
const ETATS_OFFRE = Object.freeze({ Accepted: 'acceptee', Declined: 'refusee', Expired: 'expiree', Countered: 'contre', AdminEnded: 'finie', Active: 'attente', Pending: 'attente', Retracted: 'retiree', Rejected: 'refusee' });
export function historiqueOffres(offres, itemId) {
  if (!Array.isArray(offres)) return null;
  const l = offres.filter((o) => o && String(o.itemId) === String(itemId) && o.id).map((o) => ({
    id: String(o.id), etat: ETATS_OFFRE[String(o.status)] || 'autre', prixC: centimes(o.price), devise: o.currency || null, quand: ms(o.expiresAt),
  })).sort((a, b) => (b.quand ?? 0) - (a.quand ?? 0));
  const n = (e) => l.filter((o) => o.etat === e).length;
  const eur = l.filter((o) => o.devise === 'EUR' && Number.isInteger(o.prixC));
  return { offres: l, total: l.length, acceptees: n('acceptee'), refusees: n('refusee'), expirees: n('expiree'), attente: n('attente'),
    meilleureC: eur.length ? Math.max(...eur.map((o) => o.prixC)) : null, autresDevises: l.length - eur.length };
}

// ── 15. REFUS AUTOMATIQUE NATIF (MinimumBestOfferPrice) RÉGLÉ DEPUIS SON PRIX MINIMUM ──────────────────────────────────
// eBay refuse SEUL toute offre sous ce montant (doc Trading : ListingDetails.MinimumBestOfferPrice). Le montant est SON
// plancher (prix mini, sinon sa règle générale (jamais le prix d’achat), `plancherEbay`) — jamais tapé au hasard. Il doit rester sous le prix et sous le
// seuil d'acceptation (eBay refuse sinon).
export function refusDepuisPlancher({ plancher, prixC, accepteC = null } = {}) {
  if (plancher === undefined) return { ok: false, raison: 'plancher-pas-su' };
  if (!plancher || !Number.isInteger(plancher.c) || plancher.c <= 0) return { ok: false, raison: 'aucun-plancher' };
  if (!Number.isInteger(prixC) || plancher.c >= prixC) return { ok: false, raison: 'au-dessus-prix', refuseC: plancher.c };
  if (Number.isInteger(accepteC) && plancher.c >= accepteC) return { ok: false, raison: 'au-dessus-acceptation', refuseC: plancher.c };
  return { ok: true, refuseC: plancher.c, de: plancher.de || null };
}
// Le XML de révision (Trading ReviseFixedPriceItem). `refuseC` null ⇒ le refus est RETIRÉ.
export function xmlRefus(itemId, refuseC, devise) {
  if (!ID.test(String(itemId || '')) || !/^[A-Z]{3}$/.test(String(devise || ''))) return null;
  return refuseC == null
    ? `<Item><ItemID>${itemId}</ItemID></Item><DeletedField>Item.ListingDetails.MinimumBestOfferPrice</DeletedField>`
    : Number.isInteger(refuseC) && refuseC > 0 ? `<Item><ItemID>${itemId}</ItemID><ListingDetails><MinimumBestOfferPrice currencyID="${devise}">${euros(refuseC)}</MinimumBestOfferPrice></ListingDetails></Item>` : null;
}

// ── 16. PRIX FERME / OFFRES ACCEPTÉES, EN UN TOUCHER (BestOfferDetails.BestOfferEnabled) ─────────────────────────────
// Couper les offres retire aussi les seuils (acceptation, refus) : eBay ne les garde pas sans offres.
export function xmlOffresActives(itemId, actives) {
  if (!ID.test(String(itemId || '')) || typeof actives !== 'boolean') return null;
  return `<Item><ItemID>${itemId}</ItemID><BestOfferDetails><BestOfferEnabled>${actives ? 'true' : 'false'}</BestOfferEnabled></BestOfferDetails></Item>`
    + (actives ? '' : '<DeletedField>Item.ListingDetails.BestOfferAutoAcceptPrice</DeletedField><DeletedField>Item.ListingDetails.MinimumBestOfferPrice</DeletedField>');
}

// ── 18. UNE OFFRE À L'ACHETEUR QUI A ÉCRIT (réponse à SA question, SON toucher) ───────────────────────────────────────
// eBay n'ouvre pas, par son API, l'envoi d'une offre privée à un acheteur choisi (seulement aux observateurs). VRM répond
// donc à SA question avec SON prix ; l'acheteur fait l'offre, il l'accepte en un toucher. Le prix est sous le prix affiché,
// jamais sous le plancher.
export function offreQuestion({ prixC, prixAnnonceC, plancherC } = {}) {
  if (!Number.isInteger(prixC) || prixC <= 0) return { ok: false, raison: 'prix' };
  if (!Number.isInteger(prixAnnonceC) || prixC >= prixAnnonceC) return { ok: false, raison: 'pas-moins-cher' };
  if (plancherC === undefined) return { ok: false, raison: 'plancher-pas-su' };
  if (Number.isInteger(plancherC) && prixC < plancherC) return { ok: false, raison: 'sous-plancher', plancherC };
  return { ok: true, prixC };
}

// ── 20. LE N° DE SUIVI ENVOYÉ À eBAY QUAND VRM LE CONNAÎT (par identité) ──────────────────────────────────────────────
// `etiquettes` : [{ orderId, suivi, transporteur }] — les bordereaux rangés PAR N° DE COMMANDE (`email_bordebay_{n°}` /
// `ebay_label_{n°}`, n° de suivi lu dans le PDF : `suiviPdf`). `suivisEbay` : `ebay_suivis.parCommande` ({ [orderId]:
// { suivis: [{ numero }] } }) — ce qu'eBay sait déjà. `transporteurs` : les codes d'eBay (GeteBayDetails) [{ code, label }].
// Un envoi n'est proposé que si : n° de commande valide, n° de suivi lisible, eBay n'a AUCUN suivi pour cette commande
// (lecture faite : `suivis` est un tableau), et le transporteur du PDF correspond à UN code d'eBay (jamais deviné).
const normTr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
export function codeTransporteur(nom, transporteurs) {
  const n = normTr(nom);
  if (!n || !Array.isArray(transporteurs)) return null;
  const t = transporteurs.filter((x) => x && (normTr(x.code) === n || normTr(x.label) === n));
  return t.length === 1 ? String(t[0].code) : null;
}
export function suivisAEnvoyer({ etiquettes, suivisEbay, transporteurs } = {}) {
  if (!Array.isArray(etiquettes) || !suivisEbay || typeof suivisEbay !== 'object' || !Array.isArray(transporteurs)) return null;
  const vus = new Map();
  for (const e of etiquettes) {
    const orderId = String((e && e.orderId) || ''), suivi = String((e && e.suivi) || '').replace(/\s+/g, '').toUpperCase();
    if (!COMMANDE.test(orderId) || !/^[A-Z0-9]{8,40}$/.test(suivi)) continue;
    const autre = vus.get(orderId);
    if (autre && autre.suivi !== suivi) { vus.set(orderId, { ...autre, conflit: true }); continue; }
    vus.set(orderId, { orderId, suivi, transporteur: String((e && e.transporteur) || '') });
  }
  const out = [], ecartes = [];
  for (const x of vus.values()) {
    if (x.conflit) { ecartes.push({ orderId: x.orderId, raison: 'deux-suivis' }); continue; }
    const lu = suivisEbay[x.orderId];
    if (!lu || !Array.isArray(lu.suivis)) { ecartes.push({ orderId: x.orderId, raison: 'ebay-pas-lu' }); continue; }
    if (lu.suivis.length) continue;   // eBay le sait déjà (l'étiquette d'eBay le pose elle-même)
    const code = codeTransporteur(x.transporteur, transporteurs);
    if (!code) { ecartes.push({ orderId: x.orderId, raison: 'transporteur' }); continue; }
    out.push({ orderId: x.orderId, trackingNumber: x.suivi, shippingCarrierCode: code });
  }
  return { envois: out, ecartes };
}

// ── 24. FRAIS DE PORT PAR PAYS, DEPUIS SES TARIFS (Account API fulfillment_policy, payés par l'ACHETEUR) ───────────────
// Doc : developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/createFulfillmentPolicy.
// `national` : { service, prix } ; `pays` : [{ code: 'DE', service, prix }] (5 au plus, eBay n'en prend pas plus par option).
// Chaque prix > 0 (§2.8 : jamais gratuit) ; codes pays ISO à deux lettres ; services en code eBay (lus chez eBay par l'écran).
export const PAYS_MAX = 5;
// (24 déc., ebay-finitions2, point 43) Les pays proposés pour le port par pays (codes ISO, ceux où eBay expédie depuis l'Europe) :
// une liste à choisir, chaque pays dit par son NOM (Intl.DisplayNames, la langue de l'app) — plus de « DE » à taper.
export const PAYS_PORT = Object.freeze(['AT', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'US', 'CA', 'AU']);
export function paysNommes(locale = 'fr-FR', codes = PAYS_PORT) {
  let dn = null; try { dn = new Intl.DisplayNames([locale], { type: 'region' }); } catch (_) { dn = null; }
  return codes.map((code) => { let nom = ''; try { nom = dn ? dn.of(code) : ''; } catch (_) { nom = ''; } return { code, nom: nom && nom !== code ? nom : code }; })
    .sort((a, b) => a.nom.localeCompare(b.nom, locale));
}
export function politiqueParPays({ nom, marketplace, devise = 'EUR', national, pays = [], delaiJours = 3 } = {}) {
  if (!/^EBAY_[A-Z]{2,3}$/.test(String(marketplace || '')) || !/^[A-Z]{3}$/.test(String(devise))) return { ok: false, raison: 'marche' };
  const n = String(nom || '').trim();
  if (!n || n.length > 64) return { ok: false, raison: 'nom' };
  const d = entier(delaiJours);
  if (d == null || d < 0 || d > 30) return { ok: false, raison: 'delai' };
  const service = (s) => /^[A-Za-z0-9_]{2,60}$/.test(String(s || ''));
  const nat = national ? { service: national.service, c: centimes(national.prix) } : null;
  if (!nat || !service(nat.service) || !Number.isInteger(nat.c)) return { ok: false, raison: 'national' };
  if (nat.c <= 0) return { ok: false, raison: 'gratuit' };
  const l = Array.isArray(pays) ? pays : [];
  if (l.length > PAYS_MAX) return { ok: false, raison: 'trop-de-pays' };
  const codes = new Set(), inter = [];
  for (const p of l) {
    const code = String((p && p.code) || '').toUpperCase(), c = centimes(p && p.prix);
    if (!/^[A-Z]{2}$/.test(code) || codes.has(code) || !service(p && p.service) || !Number.isInteger(c)) return { ok: false, raison: 'pays', code };
    if (c <= 0) return { ok: false, raison: 'gratuit', code };
    codes.add(code); inter.push({ code, service: p.service, c });
  }
  const cout = (c) => ({ value: euros(c), currency: devise });
  const corps = {
    name: n, marketplaceId: marketplace, categoryTypes: [{ name: 'ALL_EXCLUDING_MOTORS_VEHICLES' }],
    handlingTime: { value: d, unit: 'DAY' },
    shippingOptions: [
      { optionType: 'DOMESTIC', costType: 'FLAT_RATE', shippingServices: [{ shippingServiceCode: nat.service, shippingCost: cout(nat.c), sortOrder: 1, freeShipping: false, buyerResponsibleForShipping: false }] },
      ...(inter.length ? [{ optionType: 'INTERNATIONAL', costType: 'FLAT_RATE', shippingServices: inter.map((p, i) => ({ shippingServiceCode: p.service, shippingCost: cout(p.c), sortOrder: i + 1, freeShipping: false, shipToLocations: { regionIncluded: [{ regionName: p.code }] } })) }] : []),
    ],
    ...(inter.length ? { shipToLocations: { regionIncluded: inter.map((p) => ({ regionName: p.code })) } } : {}),
  };
  return { ok: true, corps };
}
// Garde de la route : aucun service gratuit dans un corps (ce que la règle a fabriqué, relu avant l'envoi).
export const corpsSansGratuit = (corps) => !!(corps && Array.isArray(corps.shippingOptions)) && corps.shippingOptions.every((o) => Array.isArray(o.shippingServices) && o.shippingServices.every((s) => s.freeShipping === false && Number(s.shippingCost && s.shippingCost.value) > 0));

// ── 25. FIN D'ENCHÈRE DANS L'HEURE, ET LE NOMBRE D'ENCHÉRISSEURS ──────────────────────────────────────────────────────
// `annonces` : [{ itemId, titre, type ('Chinese' = enchère), fin (ISO), encheres (BidCount, null = pas lu) }].
export const UNE_HEURE = 3600000;
export function encheresBientotFinies(annonces, maintenant) {
  if (!Array.isArray(annonces) || !Number.isFinite(maintenant)) return [];
  return annonces.filter((a) => a && ID.test(String(a.itemId)) && a.type === 'Chinese').map((a) => ({ a, f: ms(a.fin) }))
    .filter(({ f }) => f != null && f > maintenant && f - maintenant <= UNE_HEURE)
    .map(({ a, f }) => ({ itemId: String(a.itemId), titre: String(a.titre || ''), fin: f, minutes: Math.max(1, Math.ceil((f - maintenant) / 60000)), encheres: Number.isInteger(a.encheres) ? a.encheres : null }))
    .sort((x, y) => x.fin - y.fin);
}
// Prévenu une fois par annonce : `deja` = { [itemId]: instant } (rangé). Rend les annonces à notifier maintenant.
export const aNotifierEncheres = (finies, deja) => finies.filter((x) => !(deja && deja[x.itemId]));

// ── 26. RETOUR ACCEPTÉ SELON SA RÈGLE (ÉTEINTE PAR DÉFAUT) ────────────────────────────────────────────────────────────
// Doc Post-Order v2 (return/search, return/{id}/decide) : `state` RETURN_REQUESTED = eBay attend SA décision ; `motif`
// (creationInfo.reason). La règle n'accepte QUE ce qu'il a coché, sous SON montant, dans SON délai. Jamais refuser seule.
export const MOTIFS_RETOUR = Object.freeze(['NO_LONGER_NEED_ITEM', 'ORDERED_WRONG_ITEM', 'FOUND_BETTER_PRICE', 'ORDERED_ACCIDENTALLY', 'WRONG_SIZE', 'NOT_AS_DESCRIBED', 'ARRIVED_DAMAGED', 'DEFECTIVE_ITEM', 'MISSING_PARTS', 'DIFFERENT_FROM_LISTING', 'OTHER']);
export const REGLE_RETOUR_DEFAUT = Object.freeze({ actif: false, motifs: Object.freeze([]), montantMaxC: null });
export function regleRetourPropre(r) {
  const x = r && typeof r === 'object' ? r : {};
  const motifs = Array.isArray(x.motifs) ? [...new Set(x.motifs.filter((m) => MOTIFS_RETOUR.includes(m)))] : [];
  const m = x.montantMaxC == null ? null : entier(x.montantMaxC);
  return { actif: x.actif === true && motifs.length > 0, motifs, montantMaxC: m != null && m > 0 ? m : null };
}
export function decisionRetourAuto(retour, regle) {
  const r = regleRetourPropre(regle);
  if (!r.actif || !retour || typeof retour !== 'object') return null;
  if (String(retour.etat || '').toUpperCase() !== 'RETURN_REQUESTED') return null;
  if (!r.motifs.includes(String(retour.motif || ''))) return null;
  if (r.montantMaxC != null) {
    const m = retour.remboursementPrevu;
    const c = m && m.currency === 'EUR' ? centimes(m.value) : null;
    if (c == null || c > r.montantMaxC) return null;   // montant pas lu, autre devise ou au-dessus : rien d'automatique
  }
  return { returnId: String(retour.returnId || ''), decision: 'ACCEPT' };
}

// ── 31. AVIS NÉGATIFS ET NEUTRES SANS RÉPONSE (Trading GetFeedback, forme `avisRecus` d'api/_lib/ebay-crm.js) ──────────
export const avisARepondre = (avis) => (Array.isArray(avis) ? avis.filter((a) => a && (a.type === 'Negative' || a.type === 'Neutral') && !a.reponse && a.role !== 'Buyer') : null);

// ── 32. LES POLITIQUES À UN ENDROIT (Account API : fulfillment / payment / return_policy) ──────────────────────────────
export function politiquesResume(lus) {
  const p = (l, cle) => (Array.isArray(l) ? l.map((x) => ({ id: String(x[cle] || ''), nom: String(x.name || ''), defaut: !!(x.categoryTypes || []).some((c) => c && c.default) })).filter((x) => x.id) : null);
  const L = lus && typeof lus === 'object' ? lus : {};
  return { expedition: p(L.fulfillmentPolicies, 'fulfillmentPolicyId'), paiement: p(L.paymentPolicies, 'paymentPolicyId'), retour: p(L.returnPolicies, 'returnPolicyId') };
}

// ── 34. LA BOUTIQUE (Trading GetStore / SetStoreCategories) ────────────────────────────────────────────────────────────
export function rayonsDe(cats, profondeur = 0) {
  const l = Array.isArray(cats) ? cats : cats ? [cats] : [];
  return l.flatMap((c) => {
    const id = String((c && (c.CategoryID ?? c.id)) ?? ''), nom = String((c && (c.Name ?? c.nom)) ?? '');
    if (!/^\d{1,19}$/.test(id)) return [];
    return [{ id, nom, niveau: profondeur }, ...(profondeur < 2 ? rayonsDe(c.ChildCategory, profondeur + 1) : [])];
  });
}
const xmlEsc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const RAYON_MAX = 35;   // eBay : 35 caractères pour le nom d'un rayon de boutique (la feuille de saisie le dit)
export function xmlRayon({ action, id = null, nom = '' } = {}) {
  const n = String(nom || '').trim();
  if (action === 'ajouter' && n && n.length <= RAYON_MAX) return `<Action>Add</Action><StoreCategories><CustomCategory><Name>${xmlEsc(n)}</Name></CustomCategory></StoreCategories>`;
  if (action === 'renommer' && /^\d{1,19}$/.test(String(id || '')) && n && n.length <= RAYON_MAX) return `<Action>Rename</Action><StoreCategories><CustomCategory><CategoryID>${id}</CategoryID><Name>${xmlEsc(n)}</Name></CustomCategory></StoreCategories>`;
  return null;
}

// ── 36. LE JOURNAL ET « ANNULER SI POSSIBLE » ──────────────────────────────────────────────────────────────────────────
// Une entrée du journal (`ebay_agent_journal` : { id, action, entityId, ref, etat, at }) s'annule seulement si un geste
// INVERSE existe, sûr et sur la même identité. Le reste (message envoyé, remboursement, expédition) ne s'annule pas : dit.
export const INVERSES = Object.freeze({
  // `valeur` = l'état d'AVANT (rangé par la route à la fin du geste) : on y revient.
  gereroffres: (e) => (e.valeur === 'true' || e.valeur === 'false' ? { action: 'gereroffres', corps: { itemId: e.entityId, actives: e.valeur === 'true' } } : null),
  gererrefusmini: (e) => (e.valeur === 'null' ? { action: 'gererrefusmini', corps: { itemId: e.entityId, retirer: true } } : null),
  gererdegressif: (e) => (/^\d{1,19}$/.test(String(e.valeur || '')) ? { action: 'gererdegressifarreter', corps: { itemId: e.entityId, promotionId: e.valeur } } : null),
});
export function annulable(entree) {
  if (!entree || entree.etat !== 'reussi' || !ID.test(String(entree.entityId || ''))) return null;
  const f = INVERSES[entree.action];
  return f ? f(entree) : null;
}

// ── 37. LA COPIE GARDÉE D'UNE ANNONCE (pour la remettre en ligne) ──────────────────────────────────────────────────────
// Ce qui suffit à republier, rien d'une personne. Description bornée (le reste n'est pas gardé : dit par `tronquee`).
export const DESCRIPTION_MAX = 8000;
export function copieAnnonce(item, maintenant) {
  if (!item || !ID.test(String(item.itemId || '')) || !item.titre || !Number.isFinite(maintenant)) return null;
  const photos = (Array.isArray(item.photos) ? item.photos : []).filter((u) => /^https:\/\/i\.ebayimg\.com\//.test(String(u))).slice(0, 24);
  const d = String(item.description || '');
  const prixC = centimes(item.prix);
  return {
    itemId: String(item.itemId), titre: String(item.titre).slice(0, 80), description: d.slice(0, DESCRIPTION_MAX), tronquee: d.length > DESCRIPTION_MAX,
    photos, prixC, devise: /^[A-Z]{3}$/.test(String(item.devise || '')) ? item.devise : null, categorieId: /^\d{1,10}$/.test(String(item.categorieId || '')) ? String(item.categorieId) : null,
    etatId: /^\d{4}$/.test(String(item.etatId || '')) ? String(item.etatId) : null, sku: String(item.sku || '').slice(0, 50),
    caracteristiques: (Array.isArray(item.caracteristiques) ? item.caracteristiques : []).filter((c) => c && c.nom && Array.isArray(c.valeurs)).slice(0, 45).map((c) => ({ nom: String(c.nom).slice(0, 65), valeurs: c.valeurs.map((v) => String(v).slice(0, 65)).slice(0, 30) })),
    politiques: item.politiques && typeof item.politiques === 'object' ? { expedition: String(item.politiques.expedition || ''), paiement: String(item.politiques.paiement || ''), retour: String(item.politiques.retour || '') } : null,
    quantite: Math.max(1, entier(item.quantite) || 1), at: maintenant,
  };
}
// Peut-on la remettre en ligne telle quelle ? (tout ce qu'eBay exige pour AddFixedPriceItem avec SES politiques)
export function copieRepubliable(c) {
  if (!c) return { ok: false, raison: 'absente' };
  if (!c.categorieId || !c.etatId || !Number.isInteger(c.prixC) || c.prixC <= 0 || !c.photos.length) return { ok: false, raison: 'incomplete' };
  if (!c.politiques || !c.politiques.expedition || !c.politiques.paiement || !c.politiques.retour) return { ok: false, raison: 'politiques' };
  return { ok: true };
}

// ── 38. LA LISTE DE VÉRIFICATION DU COMPTE PRO (SIRET, TVA, identité) ─────────────────────────────────────────────────
// `facture` : SA fiche « Ma facture » ({ siret, forme, regimeTva, tva, email }) ; `identite` : Commerce Identity getUser
// ({ accountType, businessAccount }) ou null (pas su). Chaque ligne : 'ok' · 'manque' · 'pas-su'. Le SIRET : 14 chiffres
// et la clé de Luhn (INSEE) ; un n° de TVA français : FR + 2 caractères + le SIREN (9 chiffres du SIRET).
export function siretValide(s) {
  const d = String(s || '').replace(/\s+/g, '');
  if (!/^\d{14}$/.test(d)) return false;
  let t = 0;
  for (let i = 0; i < 14; i++) { let n = Number(d[13 - i]); if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } t += n; }
  return t % 10 === 0 || d.startsWith('356000000');   // La Poste : exception connue de l'INSEE (somme des chiffres multiple de 5)
}
export function tvaFrValide(tva, siret) {
  const t = String(tva || '').replace(/\s+/g, '').toUpperCase();
  if (!/^FR[0-9A-Z]{2}\d{9}$/.test(t)) return false;
  return !siret || String(siret).replace(/\s+/g, '').slice(0, 9) === t.slice(4);
}
export function listePro({ facture, identite } = {}) {
  const f = facture && typeof facture === 'object' ? facture : null;
  const l = [];
  l.push({ cle: 'siret', etat: !f ? 'pas-su' : siretValide(f.siret) ? 'ok' : 'manque' });
  l.push({ cle: 'forme', etat: !f ? 'pas-su' : String(f.forme || '').trim() ? 'ok' : 'manque' });
  l.push({ cle: 'regimeTva', etat: !f ? 'pas-su' : String(f.regimeTva || '').trim() ? 'ok' : 'manque' });
  const assujetti = f && /assujetti|normal|marge|reel|réel|simplifi/i.test(String(f.regimeTva || '')) && !/franchise|non/i.test(String(f.regimeTva || ''));
  if (assujetti) l.push({ cle: 'tva', etat: tvaFrValide(f.tva, f.siret) ? 'ok' : 'manque' });
  l.push({ cle: 'email', etat: !f ? 'pas-su' : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.email || '')) ? 'ok' : 'manque' });
  l.push({ cle: 'comptePro', etat: identite === undefined || identite === null ? 'pas-su' : identite.accountType === 'BUSINESS' ? 'ok' : 'manque' });
  return { lignes: l, manque: l.filter((x) => x.etat === 'manque').length, pasSu: l.filter((x) => x.etat === 'pas-su').length };
}

// ── 39. LA COURBE D'UNE ANNONCE (Analytics getTrafficReport, dimension=DAY, filtre listing_ids) ────────────────────────
// Doc : developer.ebay.com/api-docs/sell/analytics/resources/traffic_report/methods/getTrafficReport. Les métriques sont lues
// PAR CLÉ dans `header.metrics` (l'ordre des valeurs suit l'en-tête) ; `applicable:false` ou absente ⇒ null.
export const METRIQUES_COURBE = Object.freeze(['LISTING_IMPRESSION_TOTAL', 'LISTING_VIEWS_TOTAL', 'TRANSACTION']);
export function courbeAnnonce(rapport) {
  if (!rapport || typeof rapport !== 'object' || !Array.isArray(rapport.records)) return null;
  const cles = Array.isArray(rapport.header && rapport.header.metrics) ? rapport.header.metrics.map((m) => String(m && m.key)) : null;
  if (!cles) return null;
  const jours = rapport.records.map((r) => {
    const j = String((r.dimensionValues && r.dimensionValues[0] && r.dimensionValues[0].value) || '');
    if (!/^\d{8}$/.test(j)) return null;
    const v = {};
    METRIQUES_COURBE.forEach((k) => { const i = cles.indexOf(k); const m = i >= 0 && r.metricValues ? r.metricValues[i] : null; v[k] = m && m.applicable !== false && Number.isFinite(Number(m.value)) ? Number(m.value) : null; });
    return { jour: `${j.slice(0, 4)}-${j.slice(4, 6)}-${j.slice(6, 8)}`, affichages: v.LISTING_IMPRESSION_TOTAL, vues: v.LISTING_VIEWS_TOTAL, ventes: v.TRANSACTION };
  }).filter(Boolean).sort((a, b) => (a.jour < b.jour ? -1 : 1));
  const somme = (k) => { const l = jours.map((x) => x[k]); return l.some((x) => x == null) ? { n: l.reduce((s, x) => s + (x || 0), 0), partiel: true } : { n: l.reduce((s, x) => s + x, 0), partiel: false }; };
  return { jours, vues: somme('vues'), affichages: somme('affichages'), ventes: somme('ventes') };
}

// ── 43. TEMPS DE RÉPONSE AUX MESSAGES (Trading GetMemberMessages : CreationDate, LastModifiedDate, MessageStatus) ───────
// Une question RÉPONDUE (`Answered`) : réponse ≈ dernière modification − création (eBay ne donne pas l'heure de la réponse
// elle-même : la mesure est un MAJORANT, dit à l'écran). Sans réponse depuis plus de 24 h : compté à part.
// Effet sur le statut : eBay ne compte PAS ce délai dans le niveau vendeur (doc « Seller performance standards » : litiges,
// retards, annulations) — l'écran le dit au lieu d'inventer un effet.
export function tempsReponse(messages, maintenant) {
  if (!Array.isArray(messages) || !Number.isFinite(maintenant)) return null;
  const q = messages.filter((m) => m && (m.type === 'AskSellerQuestion' || !m.type));
  const delais = [], sansReponse = [];
  for (const m of q) {
    const c = ms(m.date), r = ms(m.modifie);
    if (c == null) continue;
    if (m.status === 'Answered' && r != null && r >= c) delais.push((r - c) / 3600000);
    else if (m.status !== 'Answered' && maintenant - c > 86400000) sansReponse.push(m.id);
  }
  delais.sort((a, b) => a - b);
  const med = delais.length ? (delais.length % 2 ? delais[(delais.length - 1) / 2] : (delais[delais.length / 2 - 1] + delais[delais.length / 2]) / 2) : null;
  return { n: delais.length, sur: q.length, medianeH: med == null ? null : Math.round(med * 10) / 10, sous24h: delais.filter((h) => h <= 24).length, sansReponse24h: sansReponse.length };
}

// ── 44. UN SEUL ENVOI PAR ARTICLE, MÊME SI LE RÉSEAU COUPE (UUID de AddFixedPriceItem) ────────────────────────────────
// eBay refuse un second AddFixedPriceItem avec le même <UUID> (erreur 488, doc Trading « UUID ») : l'identifiant est TIRÉ de
// l'identité de l'envoi (compte, N°/SKU, titre, prix, catégorie, 1re photo, jour de Paris) — le même formulaire renvoyé
// après une coupure porte le même UUID, un article changé en porte un autre. 32 caractères hexadécimaux, majuscules.
const fnv = (s, graine) => { let h = BigInt(graine); const P = 0x100000001b3n, M = (1n << 64n) - 1n; for (const ch of String(s)) { h ^= BigInt(ch.codePointAt(0)); h = (h * P) & M; } return h.toString(16).padStart(16, '0'); };
export function uuidPublication(cle) {
  const s = typeof cle === 'string' ? cle : JSON.stringify(cle == null ? '' : cle);
  return (fnv(s, 0xcbf29ce484222325n) + fnv('vrm|' + s, 0x84222325cbf29ce4n)).toUpperCase();
}
export function cleEnvoiEbay(item, compte, maintenant) {
  const it = item && typeof item === 'object' ? item : {};
  const jour = Number.isFinite(maintenant) ? jourParis(maintenant) : '';   // (24 déc.) le jour de Paris (src/dateParis.js), heure d'été comprise
  return ['ebay-publier', String(compte || 'principal'), String(it.numero || it.sku || ''), String(it.title || ''), String(it.price ?? ''), String(it.categoryId || ''), String((Array.isArray(it.photos) && it.photos[0]) || ''), jour].join('|');
}

// ════════════════════════════════════════════════════════════════════════════
//  (24 déc., lot ebay-lancement — Julien : « ajoute des automatisations, plein de choses ») TROIS AUTOMATISMES D'APRÈS-VENTE,
//  ÉTEINTS PAR DÉFAUT (§3), chacun réglé par compte dans `ebay_gerer` et passé par le cron horaire (api/_lib/ebay-gerer.js).
// ════════════════════════════════════════════════════════════════════════════

// ── 50. ANNULATION DEMANDÉE PAR L'ACHETEUR, ACCEPTÉE SEULE SI RIEN N'EST PARTI ───────────────────────────────────────────
// Doc Post-Order v2 : cancellation/search (role=SELLER) rend `cancelState` (CANCEL_REQUESTED / CANCEL_PENDING = eBay attend
// SA décision), `requestorType` (BUYER / SELLER), `legacyOrderId` ; cancellation/{id}/approve. Doc Fulfillment getOrder :
// `orderFulfillmentStatus` NOT_STARTED = rien d'expédié, `fulfillmentHrefs` = les envois déjà déclarés.
// La règle n'accepte QUE : une demande de l'ACHETEUR, qu'eBay attend, sur une commande LUE à l'instant chez eBay comme non
// expédiée (aucun envoi déclaré), et dont AUCUN bordereau n'est connu de VRM (il a peut-être déjà emballé ou déposé).
// Jamais refuser seule ; « pas su » (commande pas lue, état inconnu) ⇒ rien.
export const REGLE_ANNULATION_DEFAUT = Object.freeze({ actif: false });
export const ANNULATIONS_PAR_PASSAGE = 5;
export const regleAnnulationPropre = (r) => ({ actif: !!(r && typeof r === 'object' && r.actif === true) });
export function decisionAnnulationAuto(annulation, commande, regle, { bordereaux = null } = {}) {
  if (!regleAnnulationPropre(regle).actif) return { ok: false, raison: 'eteint' };
  if (!annulation || typeof annulation !== 'object' || !/^\d{1,19}$/.test(String(annulation.cancelId || ''))) return { ok: false, raison: 'illisible' };
  if (!/^(CANCEL_REQUESTED|CANCEL_PENDING)$/i.test(String(annulation.etat || ''))) return { ok: false, raison: 'pas-attendue' };
  if (String(annulation.demandeur || '').toUpperCase() !== 'BUYER') return { ok: false, raison: 'pas-acheteur' };
  const orderId = String(annulation.orderId || '');
  if (!orderId) return { ok: false, raison: 'sans-commande' };
  if (!commande || typeof commande !== 'object') return { ok: false, raison: 'commande-pas-lue' };
  if (String(commande.orderId || '') !== orderId && String(commande.legacyOrderId || '') !== orderId) return { ok: false, raison: 'commande-autre' };
  if (String(commande.orderFulfillmentStatus || '').toUpperCase() !== 'NOT_STARTED') return { ok: false, raison: 'deja-parti' };
  if (Array.isArray(commande.fulfillmentHrefs) && commande.fulfillmentHrefs.length) return { ok: false, raison: 'deja-parti' };
  if (!Array.isArray(bordereaux)) return { ok: false, raison: 'bordereaux-pas-lus' };
  if (bordereaux.some((b) => String(b || '') === orderId || String(b || '') === String(commande.orderId || ''))) return { ok: false, raison: 'bordereau' };
  return { ok: true, cancelId: String(annulation.cancelId), orderId };
}

// ── 51. ENCHÈRE FINIE SANS OFFRE ⇒ REMISE EN VENTE À PRIX FIXE ───────────────────────────────────────────────────────────
// Doc Trading GetMyeBaySelling (UnsoldList : les annonces finies invendues), GetItem (ListingType `Chinese` = enchère,
// SellingStatus.BidCount, ReservePrice — rendu au vendeur —, ListingDetails.RelistedItemID = déjà remise en vente),
// AddFixedPriceItem (ListingDuration GTC). SON choix du prix : `reserve` (le prix de réserve qu'il avait posé — avec le lot
// « enchère à départ bas », c'est SON prix mini) ou `depart` (le prix de départ). Le prix choisi n'est JAMAIS sous le plancher
// (prix mini, sinon SA règle générale — sans-achat-10, 23 déc. : le prix d’achat ne sert jamais de plancher) ; plancher PAS SU (undefined) ⇒ rien ; aucun plancher connu (null) ⇒ seulement `reserve`
// (posée par lui) ; ni réserve ni plancher ⇒ rien. Aucun prix conseillé (§3) : c'est un prix qu'il a lui-même posé.
export const PRIX_ENCHERE_FIXE = Object.freeze(['reserve', 'depart']);
export const REGLE_ENCHERE_FIXE_DEFAUT = Object.freeze({ actif: false, prix: 'reserve' });
export const ENCHERES_FIXE_PAR_PASSAGE = 3;
export const ENCHERE_FIXE_FENETRE_MS = 7 * 864e5;   // finie depuis 7 jours au plus (au-delà, il a sans doute décidé autre chose)
export const regleEnchereFixePropre = (r) => {
  const x = r && typeof r === 'object' ? r : {};
  return { actif: x.actif === true, prix: PRIX_ENCHERE_FIXE.includes(x.prix) ? x.prix : 'reserve' };
};
export function enchereVersPrixFixe(annonce, regle, { plancherC, devise, maintenant } = {}) {
  const r = regleEnchereFixePropre(regle);
  if (!r.actif) return { ok: false, raison: 'eteint' };
  const a = annonce && typeof annonce === 'object' ? annonce : null;
  if (!a || !ID.test(String(a.itemId || ''))) return { ok: false, raison: 'illisible' };
  if (a.type !== 'Chinese') return { ok: false, raison: 'pas-enchere' };
  if (a.statut === 'Active') return { ok: false, raison: 'pas-finie' };
  if (a.encheres !== 0) return { ok: false, raison: a.encheres == null ? 'encheres-pas-lues' : 'a-des-encheres' };
  if (a.relisteId) return { ok: false, raison: 'deja-remise' };
  const fin = ms(a.fin);
  if (fin == null || !Number.isFinite(maintenant) || fin > maintenant) return { ok: false, raison: 'fin-pas-lue' };
  if (maintenant - fin > ENCHERE_FIXE_FENETRE_MS) return { ok: false, raison: 'trop-ancienne' };
  if (!a.devise || a.devise !== devise) return { ok: false, raison: 'devise' };
  if (plancherC === undefined) return { ok: false, raison: 'plancher-pas-su' };
  const choisi = r.prix === 'depart' ? a.departC : a.reserveC;
  if (!Number.isInteger(choisi) || choisi <= 0) return { ok: false, raison: r.prix === 'depart' ? 'sans-depart' : 'sans-reserve' };
  if (plancherC === null && r.prix !== 'reserve') return { ok: false, raison: 'sans-plancher' };
  if (Number.isInteger(plancherC) && choisi < plancherC) return { ok: false, raison: 'sous-plancher', plancherC };
  return { ok: true, prixC: choisi, mode: r.prix };
}

// ── 52. IMPAYÉS : LE RÉGLAGE NATIF D'eBAY (Unpaid Item Preferences) ──────────────────────────────────────────────────────
// Doc : developer.ebay.com/api-docs/user-guides/static/trading-user-guide/unpaid-item-prefs.html (lue le 24 déc. 2026) —
// SetUserPreferences / GetUserPreferences, conteneur `UnpaidItemAssistancePreferences` : `OptInStatus` (annulation auto),
// `DelayBeforeOpeningDispute` (jours, « de 4 à 30 »), `AutoRelist` (eBay remet l'article en vente après l'annulation ; une
// annonce à quantité multiple voit sa quantité rajustée par eBay). C'est eBay qui annule et remet en vente, pas VRM : VRM lit,
// montre, change sur SON toucher et relit. Les délais proposés restent dans la plage documentée.
export const IMPAYES_DELAIS = Object.freeze([4, 7, 14, 30]);
export function impayesAutoVoulu(v) {
  if (!v || typeof v !== 'object' || typeof v.actif !== 'boolean') return null;
  if (!v.actif) return { actif: false, delai: null, remettre: false };
  const d = Number(v.delai);
  if (!IMPAYES_DELAIS.includes(d) || typeof v.remettre !== 'boolean') return null;
  return { actif: true, delai: d, remettre: v.remettre };
}
