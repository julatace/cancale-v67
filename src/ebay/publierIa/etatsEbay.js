// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTAT D'UN ARTICLE AVEC LES MOTS OFFICIELS D'eBAY (23 déc. 2026, lot ebay-publier-ia)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « l'IA décrit l'état avec les mots officiels d'eBay (définition affichée) ».
//  · LE NOM de l'état est TOUJOURS celui qu'eBay rend pour la catégorie (`conditionDescription` de
//    getItemConditionPolicies, lu par api/_lib/ebay-parametres.js `lireConditions`) : rien n'est réécrit.
//  · LA DÉFINITION vient de la page officielle d'eBay.fr « États des objets par catégorie »
//    (https://www.ebay.fr/help/selling/listings/creating-managing-listings/item-conditions-category?id=4765, lue le
//    23 déc. 2026), RÉSUMÉE fidèlement, par famille (vêtements, chaussures, bijoux et montres, sous-vêtements).
//    Un état dont le nom n'est pas dans la famille de la catégorie ⇒ AUCUNE définition (jamais une définition d'une
//    autre famille ni une phrase inventée) ; le nom officiel reste affiché.
// Module PUR. Exécuté par scripts/audit-ebay-publier-ia.cjs.
// ════════════════════════════════════════════════════════════════════════════

export const SOURCE_ETATS = 'https://www.ebay.fr/help/selling/listings/creating-managing-listings/item-conditions-category?id=4765';
export const ETATS_LUS_LE = '2026-12-23';

const norme = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

// Famille → { nom normalisé : définition }.
const DEFINITIONS = Object.freeze({
  vetements: Object.freeze({
    'neuf avec etiquettes': 'Jamais porté, avec ses étiquettes et/ou son emballage d’origine.',
    'neuf sans etiquettes': 'Jamais porté et sans défaut, mais sans étiquettes ni emballage d’origine.',
    'neuf avec imperfections': 'Jamais porté, avec des défauts. Les étiquettes d’origine peuvent manquer.',
    'occasion parfait etat': 'Déjà porté, en parfait état. Toute trace d’usure doit être signalée dans l’annonce.',
    'occasion etat correct': 'Peu utilisé, quelques marques d’usure à mentionner dans l’annonce.',
    'occasion etat convenable': 'Défauts et usure nettement visibles, à détailler dans l’annonce.',
  }),
  chaussures: Object.freeze({
    'neuf avec emballage': 'Neuves, jamais utilisées, avec étiquettes et/ou boîte d’origine.',
    'neuf sans emballage': 'Neuves, jamais utilisées, sans boîte ni étiquettes, sans défaut.',
    'neuf avec defauts': 'Neuves, jamais utilisées, avec des défauts. Les étiquettes peuvent manquer.',
    'occasion parfait etat': 'Déjà portées, impeccables. Toute usure doit être décrite.',
    'occasion tres bon etat': 'Légèrement utilisées, peu de signes d’usure, à signaler.',
    'occasion bon etat': 'Imperfections et usure bien visibles, à décrire.',
  }),
  bijoux: Object.freeze({
    'neuf avec emballage': 'Neuf, jamais porté, dans son emballage d’origine.',
    'neuf sans emballage': 'Neuf, jamais porté, sans emballage d’origine et sans défaut.',
    'neuf avec imperfections': 'Neuf, jamais porté, petites traces possibles de stock ou de vitrine.',
    'occasion parfait etat': 'Déjà porté, impeccable. Les signes d’usure doivent être montrés et décrits.',
    'occasion tres bon etat': 'Peu utilisé, légères rayures ou léger ternissement possibles, à signaler.',
    'occasion bon etat': 'Usure nette (rayures, chocs, pièces cassées ou manquantes), à détailler.',
  }),
  sousvetements: Object.freeze({
    'neuf avec etiquette': 'Neuf, jamais porté, dans son emballage d’origine et/ou avec ses étiquettes.',
    'neuf sans etiquette': 'Neuf, jamais porté, sans emballage complet ni étiquettes.',
    'neuf avec des defauts': 'Neuf, jamais porté, petits défauts d’aspect. Emballage ou étiquettes peuvent manquer.',
  }),
});
export const FAMILLES_ETATS = Object.freeze(Object.keys(DEFINITIONS));

// La famille d'une catégorie eBay, d'après le CHEMIN de sa catégorie (« Mode:Homme:Chaussures:Baskets »). Pas sûr ⇒ ''.
export function familleCategorie(chemin) {
  const c = norme(chemin);
  if (!c) return '';
  if (/\b(lingerie|sous vetements?|culottes?|soutiens? gorge|boxers?|calecons?)\b/.test(c)) return 'sousvetements';
  if (/\b(chaussures?|baskets?|sneakers?|bottes?|bottines?|sandales?|escarpins?|mocassins?)\b/.test(c)) return 'chaussures';
  if (/\b(bijoux|montres?|bagues?|colliers?|bracelets?|boucles d oreilles?)\b/.test(c)) return 'bijoux';
  if (/\b(vetements?|mode|manteaux|vestes?|pulls?|robes?|jeans?|pantalons?|t shirts?|chemises?|sweats?|jupes?|shorts?|hauts?)\b/.test(c)) return 'vetements';
  return '';
}

// La définition d'un état (nom OFFICIEL rendu par eBay) dans la famille de la catégorie, sinon null.
export function definitionEtat(label, chemin) {
  const f = familleCategorie(chemin);
  if (!f) return null;
  const d = DEFINITIONS[f][norme(label)];
  return d ? { texte: d, famille: f, source: SOURCE_ETATS, lu: ETATS_LUS_LE } : null;
}

// L'état choisi par l'IA : SEULEMENT un état de la liste d'eBay pour cette catégorie (id ou nom exact) ; sinon ''.
export function etatDeLaListe(valeurIa, conditions) {
  const l = Array.isArray(conditions) ? conditions.filter((c) => c && c.id && c.label) : [];
  const v = String(valeurIa == null ? '' : valeurIa).trim();
  if (!v || !l.length) return '';
  const parId = l.find((c) => String(c.id) === v);
  if (parId) return String(parId.id);
  const parNom = l.filter((c) => norme(c.label) === norme(v));
  return parNom.length === 1 ? String(parNom[0].id) : '';
}
