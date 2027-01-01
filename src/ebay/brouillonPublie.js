// ── LE BROUILLON eBAY D'UN ARTICLE PUBLIÉ (28 déc. 2026, lot v18-ebay) — RÈGLE PURE ──────────────────────────────────────────
// Constat (dossier du 28 déc., « brouillon pas effacé après une publication ») : « Vendre sur eBay » publié depuis le formulaire
// (l'article choisi dans la liste, pas le brouillon rouvert) laissait le brouillon de CE même article — fait par « Importer mes
// annonces Vinted », « Publier partout » ou un « Enregistrer » d'avant — dans « Brouillons ». Il y restait « à publier » : le
// rouvrir et le publier mettait l'article DEUX fois en ligne sur eBay, et l'import l'écartait pour toujours (« déjà en brouillon »).
//   · Il ne sort qu'avec la PREUVE : eBay a rendu l'ItemID de l'annonce créée. Une coupure, un « peut-être », un refus : rien ne bouge.
//   · Le brouillon ouvert (`brouillonId`), puis ceux du MÊME article par IDENTITÉ : son identifiant d'annonce Vinted (`pairId`) ou
//     son N° (`cleNum`, « 007 » = « 7 »), jamais un titre. Un lot (plusieurs N°) n'est jamais pris pour un article seul.
//   · Seul un brouillon encore « brouillon » change (un programmé, un déjà en ligne gardent leur état) ; il passe « en-ligne »
//     avec l'ItemID (« programmee » si eBay la met en ligne plus tard — 29 déc., revue : la valeur que lisent la liste, le planificateur et le serveur), comme un brouillon publié depuis la liste (même forme :
//     `programme.itemId`) — il sort de « Brouillons ».
// Rend la liste des identifiants changés (vide : rien à faire) ; `items` est modifié en place (la forme de modifierBrouillonsEbay).
export function brouillonsPublies(items, { brouillonId = null, pairId = '', numero = '', itemId = '', sku = '', at = Date.now(), programmee = false, cle = (x) => String(x || '').trim() } = {}) {
  const id = String(itemId || '').trim();
  if (!items || typeof items !== 'object' || !/^\d{6,20}$/.test(id)) return [];
  const p = String(pairId || '').trim(), k = numero != null && String(numero).trim() ? cle(numero) : '';
  const change = [];
  for (const [bid, b] of Object.entries(items)) {
    if (!b || typeof b !== 'object') continue;
    if (b.etatBrouillon && b.etatBrouillon !== 'brouillon') continue;
    const ouvert = brouillonId != null && String(bid) === String(brouillonId);
    const lot = Array.isArray(b.lot) && b.lot.length > 0;
    const meme = !lot && ((p && String(b.pairId || '') === p) || (k && b.numero != null && String(b.numero).trim() && cle(b.numero) === k));
    if (!ouvert && !meme) continue;
    items[bid] = { ...b, etatBrouillon: programmee ? 'programmee' : 'en-ligne', programme: { ...(b.programme && typeof b.programme === 'object' ? b.programme : {}), itemId: id, sku: sku || null, enLigneMaintenant: !programmee, at }, publieAilleurs: ouvert ? undefined : true };
    change.push(String(bid));
  }
  return change;
}
