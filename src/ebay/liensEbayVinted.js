// ════════════════════════════════════════════════════════════════════════════
//  UNE ANNONCE eBAY ↔ UNE ANNONCE VINTED, PAR IDENTIFIANTS (1er janv. 2027, lot v25-deux-sens) — module PUR, app et serveur
// ════════════════════════════════════════════════════════════════════════════
// Un article créé chez eBay peut n'avoir aucun N° VRM (offre sans numérotation). Son identité sûre est alors SON identifiant d'annonce
// eBay : la fiche envoyée à Vinted s'appelle `vxebay{itemId}`, l'extension range le brouillon créé avec CE nom
// (`vinted_brouillon_{id}` : `ficheId`), et Vinted garde ce même identifiant à la publication. Donc :
//   annonce eBay ⇔ annonce Vinted, sans titre, sans photo, sans N° (§5). Aucun N° n'est créé, pris ni redonné ici.
// Le lien est rangé dans `vrm_ebay_liens[itemId] = { pairId, deEbay: true }` (la carte que tout VRM lit déjà) ; le serveur le retrouve
// aussi dans les brouillons, VRM fermé. Une annonce Vinted republiée (`ancienId` du brouillon, `recreeDe` de la fiche) suit la chaîne.
const ID_EBAY = /^\d{9,19}$/, ID_VINTED = /^\d{4,15}$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export const ficheIdEbay = (itemId) => (ID_EBAY.test(String(itemId)) ? 'vxebay' + itemId : '');
export const itemDeFicheEbay = (ficheId) => { const m = /^(?:vxebay|ebay-)(\d{9,19})$/.exec(String(ficheId || '')); return m ? m[1] : ''; };
export const Q_BROUILLONS_EBAY = 'id=like.vinted_brouillon_*&or=(data->>ficheId.like.vxebay*,data->>ficheId.like.ebay-*)&select=id,f:data->>ficheId,uid:data->>uid';

// Les brouillons créés depuis eBay ⇒ [{ ebay, vinted, uid }].
export function liensDesBrouillons(rows) {
  const out = [], vus = new Set();
  for (const r of Array.isArray(rows) ? rows : []) {
    const v = /^vinted_brouillon_(\d{4,15})$/.exec(String((r && r.id) || '')), e = itemDeFicheEbay(r && r.f);
    if (v && e && !vus.has(v[1])) { vus.add(v[1]); out.push({ ebay: e, vinted: v[1], uid: String(r.uid || ''), sansNumero: /^vxebay/.test(String(r.f)) }); }
  }
  return out;
}
// Ce qu'il faut AJOUTER à `vrm_ebay_liens` : jamais par-dessus un lien (le sien gagne) ; seulement les articles SANS N° — un article
// numéroté se retrouve par son N°, et un lien vers un brouillon pas encore numéroté lui ferait perdre ce N°.
export function liensARanger(liens, brouillons) {
  const L = obj(liens), out = {};
  for (const b of brouillons || []) { const c = obj(L[b.ebay]); if (!b.sansNumero || Object.keys(c).length || out[b.ebay]) continue; out[b.ebay] = { ...(c.numero != null ? { numero: c.numero } : {}), pairId: b.vinted, deEbay: true, par: 'vers-vinted' }; }
  return out;
}

// Les annonces Vinted d'une même chaîne de republications : toutes désignent le même article. Une boucle ⇒ seule.
function chaine(id, fiches) {
  const F = obj(fiches), vus = [String(id)];
  for (let p = String(id), k = 0; k < 40; k++) { const f = obj(F[p]), q = String(f.recreeDe || f.repriseDe || ''); if (!q || vus.includes(q)) break; vus.push(q); p = q; }
  return vus;
}
// La carte d'identité : `deVinted(id)` et `deEbay(itemId)` rendent la même clé pour le même article, '' si aucun lien.
// Deux annonces eBay reliées à la MÊME annonce Vinted : deux articles ou une remise en vente, on ne sait pas ⇒ '' (rien d'automatique).
export function identiteParLien(liens, { brouillons = [], fiches = null } = {}) {
  const e2v = new Map();
  for (const [e, l] of Object.entries(obj(liens))) if (ID_EBAY.test(e) && l && ID_VINTED.test(String(l.pairId || ''))) e2v.set(e, String(l.pairId));
  for (const b of brouillons || []) if (!e2v.has(b.ebay)) e2v.set(b.ebay, b.vinted);
  const racine = (v) => { const c = chaine(v, fiches); return c[c.length - 1]; };
  const parRacine = new Map();
  for (const [e, v] of e2v) { const r = racine(v); parRacine.set(r, [...(parRacine.get(r) || []), e]); }
  const cle = (r) => { const l = parRacine.get(r) || []; return l.length === 1 ? 'lien:' + l[0] : ''; };
  return { deEbay: (e) => (e2v.has(String(e)) ? cle(racine(e2v.get(String(e)))) : ''), deVinted: (v) => (v == null ? '' : cle(racine(String(v)))), vintedDe: (e) => e2v.get(String(e)) || '', ebayDe: (v) => parRacine.get(racine(String(v))) || [],
    brouillon: (e) => (brouillons || []).some((b) => b.ebay === String(e)) };
}
