// ════════════════════════════════════════════════════════════════════════════
//  « PUBLIER UN ARTICLE SEMBLABLE » (23 déc. 2026, lot ebay-publier-ia) — RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « reprend les champs, pas les photos ni le N° ».
//  · Repris : catégorie, état, caractéristiques, description, titre, réglages, livraison, prix, mesures.
//  · JAMAIS repris : les photos, le N° (SKU), l'article relié (pairId), l'identité eBay (itemId, envoi, programmation),
//    le lot, la règle d'offre (elle se juge contre SON prix, revue à chaque fois). Le N° viendra de la règle du N°
//    (src/ebay/numeroEbay.js, après publication).
//  · Ce qui CHANGE d'un article à l'autre (taille, pointure, couleur, mesures) reste repris mais est marqué « À vérifier »
//    tant qu'il ne l'a pas touché ; le prix aussi (la question « Tu es d'accord avec ce prix ? » sera reposée).
// ════════════════════════════════════════════════════════════════════════════

export const JAMAIS_REPRIS = Object.freeze(['id', 'photos', 'numero', 'pairId', 'itemId', 'programme', 'envoi', 'verif', 'etatBrouillon',
  'lot', 'lotTitres', 'offreAccepte', 'offreRefuse', 'offreSousMoitie', 'creeLe', 'majLe', 'publieLe', 'url', 'uuid', 'variantesEnvoi']);   // (29 déc.) l'identifiant d'envoi d'une annonce à variantes ne se recopie jamais
const VARIE = /taille|pointure|size|couleur|color|colour|tour de|longueur|largeur|entrejambe/i;

export function brouillonSemblable(d, { nouvelId = '' } = {}) {
  if (!d || typeof d !== 'object') return null;
  const out = {};
  for (const [k, v] of Object.entries(d)) if (!JAMAIS_REPRIS.includes(k)) out[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
  out.photos = [];
  if (nouvelId) out.id = nouvelId;
  const aspects = out.aspects && typeof out.aspects === 'object' ? out.aspects : {};
  const aVerifier = ['prix', ...Object.keys(aspects).filter((n) => VARIE.test(n) && String(aspects[n] || '').trim()).map((n) => 'asp:' + n)];
  if (out.ia && out.ia.mesures && typeof out.ia.mesures === 'object') for (const k of Object.keys(out.ia.mesures)) aVerifier.push('mes:' + k);
  out.ia = { ...(out.ia && typeof out.ia === 'object' ? out.ia : {}), touches: [], posees: {}, aVerifier, semblableDe: d.id || null };
  return out;
}
