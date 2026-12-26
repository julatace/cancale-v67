// ── src/ebay/annulerModif.js — « ANNULER » DANS LES SECONDES QUI SUIVENT UNE MODIFICATION eBAY (23 déc., lot ebay-bases) ──────────
// Julien : « eBay n'était pas utilisable ». Une erreur de frappe sur un prix (72 → 7,2) doit se défaire d'un toucher.
// eBay n'a PAS de « défaire » : VRM renvoie les valeurs d'AVANT (prix, quantité) par la MÊME route (`modifierannonce`), avec les
// valeurs d'APRÈS comme valeurs attendues (`expectedPrice`, `expectedQuantity`) — si l'annonce a changé entre-temps chez eBay, la
// route refuse et rien n'est écrasé. Ce qu'eBay ne permet pas de défaire est DIT, jamais promis :
//   · une annonce TERMINÉE ne se rouvre pas (la remettre en vente crée une NOUVELLE annonce, avec ses frais) ⇒ 'impossible' ;
//   · le titre et la description : l'ancien texte n'est pas gardé ici ⇒ pas d'« Annuler » (la fiche garde l'avant/après) ;
//   · au-delà de `DELAI_ANNULER_MS`, le bouton disparaît (une offre a pu arriver sur le nouveau prix).
// Module PUR : scripts/audit-ebay-annuler-modif.cjs l'exécute (+ --prouve).
export const DELAI_ANNULER_MS = 10000;

// `avant` : { price, quantity } lus sur la carte AVANT l'envoi ; `changes` : ce qui est parti ({ price?, quantity? }).
// Rend { possible:true, corps } (le corps de `modifierannonce` qui remet l'avant) ou { possible:false, raison }.
export function retourModif(avant, changes, { itemId, at, maintenant = Date.now() } = {}) {
  const a = avant && typeof avant === 'object' ? avant : {}, c = changes && typeof changes === 'object' ? changes : {};
  if (!itemId || !/^\d{1,24}$/.test(String(itemId))) return { possible: false, raison: 'annonce' };
  if ('title' in c || 'description' in c) return { possible: false, raison: 'texte' };
  if (!Number.isFinite(at) || maintenant - at > DELAI_ANNULER_MS || maintenant < at) return { possible: false, raison: 'delai' };
  const corps = { action: 'modifierannonce', itemId: String(itemId), confirme: true, annulation: true };
  let n = 0;
  if ('price' in c) {
    const p = String(a.price == null ? '' : a.price).trim().replace(',', '.');
    if (!/^\d+(?:\.\d{1,2})?$/.test(p) || !(Number(p) > 0)) return { possible: false, raison: 'avant-inconnu' };
    corps.price = p; corps.expectedPrice = String(c.price); n++;
  }
  if ('quantity' in c) {
    const q = String(a.quantity == null ? '' : a.quantity).trim();
    if (!/^\d{1,6}$/.test(q)) return { possible: false, raison: 'avant-inconnu' };
    corps.quantity = q; corps.expectedQuantity = String(c.quantity); n++;
  }
  if (!n) return { possible: false, raison: 'rien' };
  // Sans changement de prix, le prix attendu reste celui d'avant (la route compare ce qu'elle relit).
  if (!('price' in c) && a.price != null) corps.expectedPrice = String(a.price);
  if (!('quantity' in c) && a.quantity != null) corps.expectedQuantity = String(a.quantity);
  return { possible: true, corps };
}

// Une annonce terminée : eBay ne la rouvre pas. La phrase dit le geste qui existe (remettre en vente = une nouvelle annonce).
export const finAnnulable = () => ({ possible: false, raison: 'impossible' });
