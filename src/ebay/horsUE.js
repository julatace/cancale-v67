// ════════════════════════════════════════════════════════════════════════════
//  L'ENVOI HORS UNION EUROPÉENNE, EXPLIQUÉ SUR LA VENTE (23 déc. 2026, lot ebay-innov, chantier 12) — module PUR.
//  Où part le colis : `destinationEbay` (api/_lib/ebay-a-expedier.js, la règle existante, lue sur la commande eBay).
//  Ce module dit QUOI FAIRE, étape par étape, pour CE cas — rien n'est deviné :
//    · programme international d'eBay (`programme: 'international'`) : on poste à l'adresse de l'étiquette d'eBay (en
//      France) ; eBay fait la douane, l'acheteur a payé droits et taxes ⇒ aucun papier de douane ;
//    · garantie d'authenticité : ce n'est pas un envoi à l'étranger ⇒ rien ;
//    · Union européenne : aucune douane ;
//    · HORS Union européenne en direct (`douane: true`) : la déclaration en douane (CN22 jusqu'à 425 €, CN23 au-delà —
//      règle de l'Union postale universelle reprise par La Poste), une facture (c'est une vente : envoi commercial), le
//      contenu précis, la valeur = le prix payé, le code SH du produit ; droits et taxes à la charge de l'acheteur ; SAUF
//      quand eBay a DÉJÀ encaissé la TVA du pays (champ `ebayCollectAndRemitTaxes[].ebayReference` de la commande, API
//      Fulfillment) : son numéro (IOSS, TVA britannique, VOEC…) se recopie sur la déclaration — lu, jamais inventé.
//    · Délais : AUCUN chiffre inventé — le dédouanement s'ajoute au transport ; la date limite d'envoi d'eBay ne change pas.
//  La valeur déclarée est un FAIT de la commande (`pricingSummary.priceSubtotal`, la devise lue) ; sans elle, le seuil
//  CN22/CN23 n'est pas tranché (« vérifie la valeur »).
//  Les sources sont officielles (La Poste, douane française, gouvernement britannique, douane américaine, eBay) ; les
//  règles sont datées (`VERIFIE_LE`) : elles changent (États-Unis, 2025) — l'écran le dit et renvoie à la source.
//  scripts/audit-ebay-hors-ue.cjs l'exécute sur des commandes à la forme de l'API Fulfillment.
// ════════════════════════════════════════════════════════════════════════════
export const VERIFIE_LE = '2026-12-23';
export const SEUIL_CN23_C = 42500;      // 425,00 € (UPU / La Poste : au-delà, CN23)
// Les sources : la page d'accueil du site officiel et la rubrique à ouvrir (une adresse profonde change souvent).
export const SOURCES = Object.freeze({
  laposte: Object.freeze({ url: 'https://www.laposte.fr', rubrique: 'laposte' }),
  douane: Object.freeze({ url: 'https://www.douane.gouv.fr', rubrique: 'douane' }),
  ebay: Object.freeze({ url: 'https://www.ebay.fr/help', rubrique: 'ebay' }),
  uk: Object.freeze({ url: 'https://www.gov.uk/guidance/vat-and-overseas-goods-sold-directly-to-customers-in-the-uk', rubrique: 'uk' }),
  us: Object.freeze({ url: 'https://www.cbp.gov', rubrique: 'us' }),
});
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Les numéros de taxe qu'eBay a encaissés pour CETTE commande (lus, jamais devinés) : [{ nom, valeur }].
export function taxesEncaisseesParEbay(o) {
  const out = [], vus = new Set();
  for (const l of Array.isArray(o && o.lineItems) ? o.lineItems : []) {
    for (const t of Array.isArray(l && l.ebayCollectAndRemitTaxes) ? l.ebayCollectAndRemitTaxes : []) {
      const r = obj(t && t.ebayReference);
      const nom = r ? String(r.name || '').trim().slice(0, 20) : '';
      const valeur = r ? String(r.value || '').trim().slice(0, 40) : '';
      if (!nom || !valeur || !/^[A-Za-z0-9 _-]+$/.test(valeur) || vus.has(nom + valeur)) continue;
      vus.add(nom + valeur); out.push({ nom, valeur });
    }
  }
  return out;
}
// La valeur de la marchandise (le prix payé, sans le port) : { c, devise } ou null.
export function valeurDeclaree(o) {
  const p = obj(o && o.pricingSummary) && obj(o.pricingSummary.priceSubtotal);
  if (!p || p.value == null || !isFinite(Number(p.value)) || Number(p.value) <= 0) return null;
  const devise = String(p.currency || '').toUpperCase();
  return /^[A-Z]{3}$/.test(devise) ? { c: Math.round(Number(p.value) * 100), devise } : null;
}

// Ce qu'il faut faire pour CETTE vente. `d` : `destinationEbay(o)` ; `o` : la commande (forme Fulfillment).
// Rend null (rien à dire : France, authentification, pays illisible) ou
//   { cas: 'programme'|'ue'|'douane', pays, etapes:[{ cle, vars? }], sources:[cle], verifieLe }.
export function envoiHorsUE(d, o) {
  if (!d || d.programme === 'authentification') return null;
  if (d.programme === 'international') return { cas: 'programme', pays: d.pays || null, etapes: [{ cle: 'programme.adresse' }, { cle: 'programme.douane' }, { cle: 'programme.delai' }], sources: ['ebay'], verifieLe: VERIFIE_LE };
  if (d.international !== true || !d.pays) return null;
  if (!d.douane) return { cas: 'ue', pays: d.pays, etapes: [{ cle: 'ue.rien' }], sources: [], verifieLe: VERIFIE_LE };
  const v = valeurDeclaree(o);
  const taxes = taxesEncaisseesParEbay(o);
  const etapes = [];
  // La déclaration : CN22 ou CN23 selon la valeur EN EUROS ; une autre devise ⇒ seuil pas tranché (rien n'est converti).
  if (v && v.devise === 'EUR') etapes.push({ cle: v.c > SEUIL_CN23_C ? 'douane.cn23' : 'douane.cn22', vars: { valeurC: v.c } });
  else etapes.push({ cle: 'douane.cn-valeur' });
  etapes.push({ cle: 'douane.facture' });
  etapes.push({ cle: 'douane.contenu', vars: v ? { valeurC: v.c, devise: v.devise } : null });
  if (taxes.length) etapes.push({ cle: 'douane.numeroEbay', vars: { numeros: taxes } });
  else etapes.push({ cle: 'douane.droits' });
  etapes.push({ cle: 'douane.delai' });
  const sources = ['laposte', 'douane'];
  if (d.pays === 'GB') { sources.push('uk'); etapes.push({ cle: 'douane.gb' }); }
  if (d.pays === 'US') { sources.push('us'); etapes.push({ cle: 'douane.us' }); }
  sources.push('ebay');
  return { cas: 'douane', pays: d.pays, etapes, sources, taxes, valeur: v, verifieLe: VERIFIE_LE };
}
