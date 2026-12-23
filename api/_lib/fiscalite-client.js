// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE PAYS ET LA TVA D'UN CLIENT QUI S'ABONNE (22 déc. 2026) — règles PURES, sans réseau.
//  Source : docs/passation/2026-12-22-tva-clients.md (fiche factures-vrm du 22 déc.).
//
//  1. Particulier du ROYAUME-UNI : PAS ENCORE (choix sûr, en attendant la décision de Julien sur la TVA britannique :
//     un vendeur non établi au Royaume-Uni doit s'y immatriculer dès la 1re vente de service numérique à un
//     particulier). Un client dont l'adresse de facturation est en GB et qui n'a donné AUCUN n° de TVA britannique
//     (`gb_vat`) est refusé : l'abonnement est annulé et remboursé par le webhook. Un pro britannique (n° gb_vat) passe.
//  2. La facture porte « Autoliquidation » SEULEMENT si DEUX conditions sont vraies, sinon elle reste en 293 B :
//       a) VRM a SON n° de TVA intracommunautaire (`tvaIntracom` de public/legal/editeur.js ; null aujourd'hui :
//          sans lui, VRM ne peut ni autoliquider ni déposer la DES) ;
//       b) le client est un professionnel d'un AUTRE pays de l'UE dont le n° de TVA (`eu_vat`) est VÉRIFIÉ par VIES
//          (`verification.status === 'verified'` chez Stripe ; « pending », « unverified », « unavailable » ⇒ non).
//  « Pas su » ne vaut pas « oui » : un pays ou un n° illisible ⇒ 293 B, et jamais un refus deviné (un refus exige le
//  pays GB LU).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════

export const PAYS_PARTICULIERS_FERMES = Object.freeze(['GB']);
export const PAYS_UE = Object.freeze(['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK']);
// Le type de n° de TVA qui fait d'un client de ce pays un professionnel, chez Stripe.
const TYPE_PRO = Object.freeze({ GB: ['gb_vat'] });
export const MENTION_293B = 'TVA non applicable, art. 293 B du CGI';
export const MOTIF_REFUS_PAYS = 'pays-particulier';

const pays2 = (p) => { const s = String(p || '').trim().toUpperCase(); return /^[A-Z]{2}$/.test(s) ? s : null; };
const listeIds = (ids) => (Array.isArray(ids) ? ids : (ids && Array.isArray(ids.data) ? ids.data : [])).filter((x) => x && typeof x === 'object');

// Ce que Stripe donne d'une session : `customer_details.address.country` et `customer_details.tax_ids` [{ type, value }].
export function clientDeSession(session) {
  const d = (session && session.customer_details) || {};
  return { pays: pays2(d.address && d.address.country), taxIds: listeIds(d.tax_ids) };
}

// Un particulier d'un pays fermé ⇒ { ok: false, raison }. Pays pas lu ⇒ ok (jamais un refus deviné).
export function decisionPays({ pays, taxIds } = {}) {
  const p = pays2(pays);
  if (!p || !PAYS_PARTICULIERS_FERMES.includes(p)) return { ok: true, pays: p };
  const types = TYPE_PRO[p] || [];
  const pro = listeIds(taxIds).some((t) => types.includes(String(t.type || '')) && String(t.value || '').trim());
  return pro ? { ok: true, pays: p, pro: true } : { ok: false, pays: p, raison: MOTIF_REFUS_PAYS };
}

// Le n° de TVA intracommunautaire de VRM, s'il est posé (format : 2 lettres + 2 à 13 caractères). Sinon null.
export function tvaIntracomVrm(editeur) {
  const v = editeur && typeof editeur.tvaIntracom === 'string' ? editeur.tvaIntracom.replace(/\s+/g, '').toUpperCase() : '';
  return /^[A-Z]{2}[0-9A-Z]{2,13}$/.test(v) ? v : null;
}

// Le régime de la facture : 'autoliquidation' (les deux conditions) ou '293B' (tout le reste).
export function regimeFacture({ pays, taxIds, editeur } = {}) {
  const p = pays2(pays);
  const vrm = tvaIntracomVrm(editeur);
  const idVerifie = listeIds(taxIds).find((t) => String(t.type || '') === 'eu_vat' && String(t.value || '').trim()
    && t.verification && String(t.verification.status || '') === 'verified');
  if (vrm && p && p !== 'FR' && PAYS_UE.includes(p) && idVerifie) {
    return { regime: 'autoliquidation', tvaVrm: vrm, tvaClient: String(idVerifie.value).replace(/\s+/g, '').toUpperCase() };
  }
  return { regime: '293B', raison: !vrm ? 'sans-tva-vrm' : !idVerifie ? 'client-non-verifie' : 'hors-ue-ou-france' };
}

// Le pied de facture (Stripe : `invoice_settings.footer` du client, `footer` d'une facture brouillon).
export function piedFacture(r) {
  if (r && r.regime === 'autoliquidation') return `Autoliquidation. N° de TVA de VRM : ${r.tvaVrm}. N° de TVA du client : ${r.tvaClient}.`;
  return MENTION_293B;
}
// `tax_exempt` du client chez Stripe : « reverse » seulement en autoliquidation.
export const exemptionStripe = (r) => (r && r.regime === 'autoliquidation' ? 'reverse' : 'none');
