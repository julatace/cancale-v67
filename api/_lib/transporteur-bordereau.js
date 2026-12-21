// ════════════════════════════════════════════════════════════════════════════
//  LE TRANSPORTEUR ÉCRIT DANS L'E-MAIL DU BORDEREAU (9 nov., Colis → Envoyés)
//  Julien (8 nov.) : « il n'y a pas que 1 Chronopost ». Ses ventes Vinted parties
//  tombaient dans « Autres » : la seule source lue pour le transporteur d'une
//  vente Vinted était la FORME du n° de suivi de son bordereau, et l'e-mail du
//  bordereau (« Bordereau d'envoi pour … », reçu pour CETTE transaction : sa
//  pièce « Bordereau-Vinted-{tx} ») n'était pas lu pour le transporteur.
//
//  Ici, une règle pure, importée par la route des e-mails (à la réception) ET
//  par l'app (bancs, audits) : le transporteur NOMMÉ dans le texte de CET e-mail
//  (sujet + corps, jamais le nom des pièces jointes).
//  ⚠️ JAMAIS DEVINÉ (§5) :
//    · un seul transporteur nommé ⇒ lui ; deux noms ou plus (un pied de page qui
//      liste les réseaux, « Mondial Relay ou Chronopost ») ⇒ rien ;
//    · « Vinted » seul n'est pas un transporteur (l'e-mail vient de Vinted) :
//      seul « Vinted Go » en est un ;
//    · « pickup », « relais », « point relais » ne nomment personne.
//  Forme du texte NON MESURÉE (aucun corps de bordereau n'est gardé en base) :
//  un texte qui ne nomme aucun transporteur rend '' — l'écran dit alors
//  « Transporteur inconnu », comme avant.
// ════════════════════════════════════════════════════════════════════════════

const sansAccents = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Des NOMS propres, en mots entiers. L'ordre ne compte pas : on compte les clés.
const NOMS = [
  ['mondialrelay', /\bmondial[\s-]?relay\b/],
  ['chronopost', /\bchronopost\b/],
  // (19 déc.) « Chrono Relais » (Europe) est le service de Chronopost (étiquette mesurée : n° XU…JF).
  ['chronopost', /\bchrono\s*relais\b/],
  ['shop2shop', /\bshop\s?2\s?shop\b/],
  ['relaiscolis', /\brelais[\s-]colis\b/],
  ['colissimo', /\bcolissimo\b/],
  ['vinted', /\bvinted[\s-]go\b/],
  // (11 nov., lot DJ3 — Julien : « tu mets InPost mais InPost appartient à Mondial Relay ») « Mondial Relay by InPost » :
  // en France, InPost est le réseau Mondial Relay ⇒ la MÊME clé (les deux noms ensemble = un seul transporteur).
  ['mondialrelay', /\binpost\b/],
  ['ups', /\bups\b/],
  ['dpd', /\bdpd\b/],
  ['gls', /\bgls\b/],
  ['colisprive', /\bcolis[\s-]prive\b/],
  // (19 déc., transporteur-juste) « MyDHL », « DHL Express », « DHLParcel », « DHL eCommerce » : le sigle n'est pas toujours
  // un mot seul (« MyDHL API 2.0 », mesuré sur une étiquette DHL Express de sa base) — DHL Express, DHL eCommerce et DHL
  // Parcel sont la MÊME clé `dhl` (le même logo, les mêmes stats).
  ['dhl', /(?:\b|my)dhl(?:\b|express|parcel|ecommerce|paket)/],
];

// (19 déc., transporteur-juste — Julien : « j'ai fait une vente sur DHL […] tu appelles ça GLS ») DES MOTS QUI NE NOMMENT
// PERSONNE. MESURÉ : l'étiquette DHL Express de sa vente du 19 déc. imprime « MyDHL API 2.0 / *GLS certified label* » —
// « GLS » y est le « Global Label Standard » de DHL (le gabarit d'étiquette certifié), pas le transporteur GLS. Ces
// phrases sont retirées du texte AVANT de compter les noms : sinon « GLS » était le seul nom lu (« MyDHL » n'est pas un
// mot entier) et la vente partait sous le logo de GLS.
const PAS_UN_NOM = [/\*?\s*gls\s+certified\s+label\s*\*?/g, /\bglobal\s+label\s+standard\b/g];
export const sansFauxNoms = (s) => PAS_UN_NOM.reduce((t, re) => t.replace(re, ' '), String(s == null ? '' : s));

// Les clés de transporteurs nommées dans un texte (Set).
export function transporteursNommes(texte) {
  const s = sansFauxNoms(sansAccents(texte).replace(/\s+/g, ' '));
  const out = new Set();
  if (!s.trim()) return out;
  for (const [cle, re] of NOMS) if (re.test(s)) out.add(cle);
  // (19 déc., transporteur-juste) MESURÉ : l'étiquette « Chrono Relais Europe » de Chronopost (n° XU…JF) nomme AUSSI
  // « DPD » — le partenaire du même groupe (Geopost) qui livre le point à l'étranger (« DPD Pakketautomaat », « submitted to
  // Geopost »). C'est une étiquette Chronopost : Chronopost + DPD avec « Chrono Relais » ou « Geopost » écrit = Chronopost.
  // Sans ces mots, deux noms restent deux noms (rien n'est choisi).
  if (out.has('chronopost') && out.has('dpd') && /\bchrono\s*relais\b|\bgeopost\b/.test(s)) out.delete('dpd');
  // Shop2Shop est le réseau de Chronopost : les deux noms ensemble = Chronopost.
  if (out.has('shop2shop') && out.has('chronopost')) out.delete('shop2shop');
  // (11 nov., Julien : « InPost est avec Mondial Relay ») InPost est le réseau de Mondial Relay :
  // l'un, l'autre ou les deux = Mondial Relay (plus jamais « deux noms ⇒ rien » sur ce couple).
  if (out.has('inpost')) { out.delete('inpost'); out.add('mondialrelay'); }
  return out;
}

// Le transporteur de l'e-mail : la clé si UN seul est nommé, sinon ''.
// La version de la règle des noms (19 déc. : « GLS certified label », « MyDHL », Chrono Relais + DPD, « vintedgo ») :
// une étiquette décidée sous une règle plus ancienne est relue UNE fois (api/_lib/transporteur-anciens.js), et ce qu'elle
// relit l'emporte sur la décision d'avant (`transporteurRelu`, src/colisEnvoyes.js). Légère : l'app la lit d'ici.
export const REGLE_NOMS_PDF = 4;

export function transporteurDeTexteBordereau(texte) {
  const t = transporteursNommes(texte);
  return t.size === 1 ? [...t][0] : '';
}

// (9 nov.) LE N° MONDIAL RELAY ÉCRIT DANS L'E-MAIL DU BORDEREAU : 8 chiffres après
// « N° de suivi » (cet e-mail = CETTE transaction : une identité, jamais devinée).
// La MÊME règle à la réception (`parseBordereauEmail`) et pour les anciens
// bordereaux (api/_lib/transporteur-anciens.js). Le premier n° écrit, comme la
// réception. Rend { n, fin } (fin = indice juste après le n°) ou null.
// (9 déc.) « *N° de suivi :* 12345678 » : le gras (astérisques) est sauté, comme les autres formes.
const RE_SUIVI_MR = /N[°ºo]?\s*de\s*suivi[\s:*_]*(\d{8})(?!\d)/i;
export function suiviMondialRelayLu(texte) {
  const s = String(texte == null ? '' : texte);
  const m = RE_SUIVI_MR.exec(s);
  return m ? { n: m[1], fin: m.index + m[0].length } : null;
}
export const suiviMondialRelayDuTexte = (texte) => { const l = suiviMondialRelayLu(texte); return l ? l.n : ''; };

// ── (9 déc., « colis déposé, encore à déposer ») LE N° DE SUIVI ÉCRIT DANS L'E-MAIL DU BORDEREAU — UNE règle ──────
// Julien (9 déc.) : « J'ai reçu par mail la confirmation que mon colis a été expédié (Colissimo) et le colis est encore
// marqué à déposer […] tu as dans les mails le numéro de suivi, tu ne dois pas pouvoir te tromper. » Mesuré (lecture
// seule) : le bordereau Colissimo du 26 nov. n'avait AUCUN n° rangé — l'e-mail disait « *N° de suivi :* 8B… » mais la
// réception d'alors ne lisait pas l'ID13 Colissimo (corrigé le 29 nov., pour les e-mails reçus APRÈS seulement), le PDF
// relu n'en donnait pas, et la relecture des anciens textes ne cherchait qu'un n° Mondial Relay. Les e-mails La Poste
// « Votre colis est déposé ! » / « livré » de CE n° ne pouvaient donc désigner aucune vente.
// ⇒ La MÊME règle à la réception (`parseBordereauEmail`, api/email-inbound.js) et pour les anciens bordereaux
//   (api/_lib/transporteur-anciens.js) : le n° qui suit « N° de suivi » dans l'e-mail de CETTE transaction (une
//   identité, jamais devinée), dans cet ordre :
//     1. deux lettres puis lettres/chiffres (Chronopost XW…TS, Vinted Go VGS…) — en MAJUSCULES, sinon c'est un mot ;
//     2. l'ID13 Colissimo (un chiffre de 5 à 9, une lettre, 11 chiffres : « 8B00000000000 ») ;
//     3. 8 chiffres (Mondial Relay).
//   Aucune autre forme (un code-barres de 26 chiffres n'est pas un n° que le transporteur écrit dans ses e-mails).
// Rend { n, fin } (fin = indice juste après le n°) ou null.
const RE_SUIVI_LETTRES = /N[°ºo]?\s*de\s*suivi[\s:*_]*([A-Z]{2}[A-Z0-9]{6,})/i;
const RE_SUIVI_MOT = /suivi[\s:*_]*([A-Z]{2}[A-Z0-9]{6,})/i;
const RE_SUIVI_ID13 = /N[°ºo]?\s*de\s*suivi[\s:*_]*([5-9][A-Z]\d{11})(?![0-9A-Z])/;
export function suiviBordereauLu(texte) {
  const s = String(texte == null ? '' : texte);
  const m = RE_SUIVI_LETTRES.exec(s) || RE_SUIVI_MOT.exec(s);
  if (m && /^[A-Z0-9]{8,}$/.test(m[1].trim())) return { n: m[1].trim(), fin: m.index + m[0].length };
  const c = RE_SUIVI_ID13.exec(s);
  if (c) return { n: c[1], fin: c.index + c[0].length };
  return suiviMondialRelayLu(s);
}
export const suiviBordereauDuTexte = (texte) => { const l = suiviBordereauLu(texte); return l ? l.n : ''; };
// Une forme que cette règle peut avoir rangée (l'app n'accepte rien d'autre de la relecture).
export const formeSuiviBordereau = (n) => { const s = String(n == null ? '' : n).trim(); return /^\d{8}$/.test(s) || /^[5-9][A-Z]\d{11}$/.test(s) || /^[A-Z]{2}[A-Z0-9]{6,}$/.test(s); };
