// ── GARDE DES OFFRES AUTOMATIQUES (2 novembre 2026) ─────────────────────────
// Audit « plateformes » P2 (GRAVE) : moteur allumé, prix mini posé à côté du N°,
// la paire se vend sur eBay, Leboncoin ou Vestiaire — l'annonce Vinted est encore
// en ligne, une offre arrive au-dessus du mini… et l'extension l'acceptait : la
// même paire vendue deux fois.
//
// L'app est la seule à savoir qu'une paire est vendue AILLEURS (§11 : la preuve de
// vente a un seul propriétaire). Elle publie donc, dans la ligne `main`
// (`vinted_offres_garde`), les annonces Vinted sur lesquelles l'extension ne doit
// JAMAIS accepter une offre, et si cette liste est COMPLÈTE. L'extension n'accepte
// que si la liste est complète, fraîche, et ne contient pas l'annonce.
// « Pas su » ne vaut pas « oui » : une plateforme pas relue ⇒ liste incomplète ⇒
// aucune acceptation (le refus sous le seuil, lui, reste permis : il ne vend rien).
//
// Identité seulement (§5) : les annonces viennent de `articlesVendusAilleurs`
// (N° par clé, lot éclaté, N° ambigu jamais deviné). Jamais le titre.
export const GARDE_OFFRES_VERSION = 1;
// L'extension refuse une garde plus vieille que ça (l'app n'a pas été rouverte).
export const GARDE_OFFRES_MAX_AGE_MS = 48 * 3600 * 1000;

// `data` : la sortie de `chargerRetraitsMulti` ({ annonces, ventes, manques }).
// `calcul` : la sortie de `articlesVendusAilleurs(data)` ({ lignes, ambigus }).
export function gardeOffres(data, calcul, maintenant = Date.now()) {
  const items = new Set();
  // 1. Vendue AILLEURS (eBay, Leboncoin, Vestiaire) : son annonce Vinted encore en ligne.
  for (const l of (calcul && calcul.lignes) || [])
    if (l && l.plateforme === 'Vinted' && l.id != null) items.add(String(l.id));
  // 2. Vendue sur Vinted même (vente prouvée) : l'annonce n'est plus active.
  for (const a of (data && data.annonces) || [])
    if (a && a.plateforme === 'Vinted' && a.active === false && a.masquee !== true && a.id != null) items.add(String(a.id));
  const manques = Array.isArray(data && data.manques) ? data.manques.map(String) : ['rien lu'];
  return {
    v: GARDE_OFFRES_VERSION,
    at: maintenant,
    items: [...items].sort(),
    complet: !!data && manques.length === 0,
    manques,
    ambigus: Number((calcul && calcul.ambigus) || 0),
    // (24 déc., proposition 109) Les annonces Vinted RETENUES (pas vendues : l'article est engagé ailleurs) — un champ À PART de
    // `items` (qui veut dire « vendue ailleurs ») : l'extension qui le connaît n'accepte ni ne contre-offre seule, et le dit
    // (docs/passation/2026-12-24-propositions-101.md) ; une plus ancienne l'ignore (rien ne change pour elle).
    retenues: retenuesEnchere(data),
  };
}

// (24 déc., proposition 109) UNE ENCHÈRE eBAY AVEC ENCHÉRISSEURS ENGAGE L'ARTICLE : son annonce Vinted (même N°, une IDENTITÉ,
// jamais le titre — le N° eBay vient du SKU `VRM-{n°}` par `numEbayLu`, la remise à zéro du 11 oct. comprise) est RETENUE tant que
// l'enchère court. `data.annonces` : la sortie de `chargerRetraitsMulti` (eBay : `type`, `encheres` lus dans la liste du vendeur,
// api/_lib/ebay-encheres.js). Une enchère sans enchère lue, ou un nombre pas lu, ne retient rien (« pas su » n'invente pas).
// Rend { [id Vinted]: { motif: 'enchere', n, ebay } } (objet vide si rien).
const cleNumGarde = (v) => { let t = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(t)) t = String(parseInt(t, 10)); else t = t.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return t; };
export function retenuesEnchere(data, cleNum = cleNumGarde) {
  const out = {};
  const A = (data && Array.isArray(data.annonces)) ? data.annonces : [];
  const encheres = new Map();
  for (const a of A) {
    if (!a || a.plateforme !== 'eBay' || a.active === false || a.type !== 'Chinese' || !Number.isInteger(a.encheres) || a.encheres <= 0) continue;
    const k = a.numero != null && String(a.numero).trim() ? cleNum(a.numero) : '';
    if (k) encheres.set(k, { n: a.encheres, ebay: String(a.id || '') });
  }
  if (!encheres.size) return out;
  for (const a of A) {
    if (!a || a.plateforme !== 'Vinted' || a.active === false || a.id == null) continue;
    const k = a.numero != null && String(a.numero).trim() ? cleNum(a.numero) : '';
    const e = k ? encheres.get(k) : null;
    if (e) out[String(a.id)] = { motif: 'enchere', n: e.n, ebay: e.ebay };
  }
  return out;
}
// La retenue d'une annonce Vinted (ou null) : la garde la porte, la confirmation d'acceptation à la main la DIT.
export const retenueDe = (garde, item) => (garde && garde.retenues && item != null && garde.retenues[String(item)]) || null;

// La MÊME décision que l'extension (copie dans background.js, `offreGardeDit`,
// comparée par `audit-offres-garde.cjs`) : peut-on accepter une offre sur `item` ?
// Rend `null` si oui, sinon la raison.
export function gardeRefuse(garde, item, maintenant = Date.now()) {
  if (!garde || typeof garde !== 'object' || garde.v !== GARDE_OFFRES_VERSION) return 'garde-absente';
  const at = Number(garde.at);
  if (!Number.isFinite(at) || maintenant - at > GARDE_OFFRES_MAX_AGE_MS || at > maintenant + 120000) return 'garde-perimee';
  if (garde.complet !== true) return 'garde-incomplete';
  if (!Array.isArray(garde.items)) return 'garde-absente';
  if (item == null || garde.items.includes(String(item))) return 'vendue-ailleurs';
  return null;
}

// ── ACCEPTER À LA MAIN (11 nov., revue robustesse) ──────────────────────────
// « Accepter » dans Messages ne regardait pas la garde (elle n'existait que pour
// le moteur automatique) : une paire vendue sur eBay, Leboncoin ou Vestiaire
// pouvait être vendue une 2e fois sur un clic. La MÊME règle (`gardeRefuse`) :
//   • vendue ailleurs (prouvé par identité, même si un AUTRE site n'est pas relu) ⇒
//     { bloque, texte } : rien ne part ;
//   • garde absente / périmée / incomplète ⇒ { pasSu, texte } : on le DIT dans la
//     confirmation (« pas su » ne vaut pas « oui »), c'est son clic qui décide ;
//   • sinon null.
export function avisAcceptationManuelle(garde, item, maintenant = Date.now()) {
  if (item == null || item === '') return { pasSu: true, texte: "VRM ne sait pas quelle annonce c'est : vérifie qu'elle n'est pas vendue ailleurs." };
  // Une vente AILLEURS déjà prouvée bloque même si un autre site n'est pas relu
  // (banc robustesse-metier A1 : eBay pas relu masquait une vente Leboncoin connue).
  const connue = !!(garde && garde.v === GARDE_OFFRES_VERSION && Array.isArray(garde.items) && garde.items.includes(String(item)));
  const r = connue ? 'vendue-ailleurs' : gardeRefuse(garde, item, maintenant);
  if (r == null) return null;
  if (r === 'vendue-ailleurs') return { bloque: true, texte: "Déjà vendue sur un autre site : je n'accepte pas. Retire l'annonce Vinted." };
  return { pasSu: true, texte: "VRM n'a pas pu vérifier tes autres sites : vérifie qu'elle n'y est pas vendue." };
}

// (27 déc., audit) UN SITE QU'IL N'UTILISE PAS N'EST PAS UN MANQUE. Leboncoin est fermé aux clients : sans aucune ligne, « jamais reçu » rendait la garde
// incomplète à chaque passage, et AUCUNE offre n'était jamais acceptée ni contrée chez un vendeur qui n'a que Vinted. Une lecture RÉUSSIE sans rien (ni ligne,
// ni lien posé) = pas utilisé ; une lecture ratée reste « pas su », donc un manque.
const plein = (o) => !!o && typeof o === 'object' && Object.keys(o).length > 0;
export const leboncoinUtilise = (lignes, liens) => (Array.isArray(lignes) && lignes.length > 0) || plein(liens);
// eBay : le seul compte est le principal SOUS-ENTENDU (aucun compte au registre, lu), et rien n'a jamais été rangé pour lui.
export function ebayPasUtilise(lecture, liens) {
  const l = lecture && Array.isArray(lecture.lignes) ? lecture.lignes : null;
  if (!l || !l.length || (lecture.illisibles && lecture.illisibles.length) || plein(liens)) return false;
  return l.every((x) => x && x.compte && x.compte.implicite === true && x.ligne == null);
}
