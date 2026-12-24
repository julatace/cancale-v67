// ════════════════════════════════════════════════════════════════════════════
//  « RÉPONDRE » À UN RETOUR OU UN LITIGE eBAY : DANS VRM QUAND VRM SAIT LE FAIRE (24 déc. 2026, lot ebay-litiges)
// ════════════════════════════════════════════════════════════════════════════
// Avant : « Répondre sur eBay » (Ce matin, Litiges) ouvrait la page d'eBay même quand VRM savait répondre (eBay → Clients →
// Avis et litiges : accepter, refuser, rembourser un retour ; contester ou ACCEPTER un litige de paiement ; porter une
// réclamation devant eBay). Désormais le toucher ouvre l'écran de VRM pour CE retour / CE litige (identité = sa sorte et SON
// n° chez eBay, jamais un titre) ; ce que VRM ne sait pas faire (un « cas » eBay) garde le lien vers eBay.
// Le chemin : une demande posée ici (consommée UNE fois, 60 s au plus), l'onglet `ebay_litige` (App.jsx ⇒ eBay › Clients),
// puis ClientsEbay la prend pour SON compte et ouvre la feuille de ce litige. PUR sauf `ouvrirLitigeEbay` (un événement).
// ════════════════════════════════════════════════════════════════════════════
export const ONGLET_LITIGE_EBAY = 'ebay_litige';
export const SORTES_VRM = Object.freeze(['retour', 'paiement', 'reclamation']);
export const DEMANDE_MAX_MS = 60000;
const ID_RETOUR = /^\d{1,24}$/;
const ID_LITIGE = /^[A-Za-z0-9-]{1,64}$/;
const DEMANDE = { compte: null, sorte: null, id: null, at: 0 };

// VRM sait-il répondre à cette ligne ? (les gestes d'eBay › Clients › Avis et litiges, le même `id` que la route)
export function vrmSaitRepondre(l) {
  if (!l || !SORTES_VRM.includes(l.sorte)) return false;
  const id = String(l.id == null ? '' : l.id);
  return l.sorte === 'paiement' ? ID_LITIGE.test(id) : ID_RETOUR.test(id);
}

export function demanderLitigeEbay(l, maintenant = Date.now()) {
  if (!vrmSaitRepondre(l)) return false;
  DEMANDE.compte = String(l.compte || 'principal'); DEMANDE.sorte = l.sorte; DEMANDE.id = String(l.id); DEMANDE.at = maintenant;
  return true;
}
// La demande en cours, sans la consommer (l'App y lit le compte à ouvrir).
export function demandeLitigeEbay(maintenant = Date.now()) {
  return DEMANDE.id && maintenant - DEMANDE.at < DEMANDE_MAX_MS ? { compte: DEMANDE.compte, sorte: DEMANDE.sorte, id: DEMANDE.id } : null;
}
// ClientsEbay la prend pour SON compte : une fois, fraîche. Un autre compte ne la prend pas.
export function prendreLitigeEbay(compte = 'principal', maintenant = Date.now()) {
  const d = demandeLitigeEbay(maintenant);
  if (!d || d.compte !== String(compte || 'principal')) return null;
  DEMANDE.id = null; DEMANDE.sorte = null; DEMANDE.compte = null; DEMANDE.at = 0;
  return { sorte: d.sorte, id: d.id };
}

// Depuis n'importe quel écran : pose la demande, puis l'App ouvre eBay › Clients (`vrm:aller`, onglet connu).
export function ouvrirLitigeEbay(l) {
  if (!demanderLitigeEbay(l)) return false;
  try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: ONGLET_LITIGE_EBAY })); } catch (_) { return false; }
  return true;
}
