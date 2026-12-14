// ════════════════════════════════════════════════════════════════════════════
//  eBAY : RETIRER UNE ANNONCE VENDUE AILLEURS — EN PAUSE SI ON PEUT, SINON TERMINÉE
//  (9 déc. 2026, décision de Julien, mot pour mot : « tu enlèves sur eBay, ou alors tu mets en pause sur eBay
//  jusqu'à ce qu'on valide »)
//
//  Une seule règle, pour la route (`api/ebay.js`, action `retirer` et `remettreretrait`) et pour le serveur qui retire
//  à l'arrivée de l'e-mail de la vente (`api/_lib/ebay-retrait-serveur.js`) :
//    · « En rupture de stock » (Out-of-stock control) ACTIVÉ sur le compte eBay — LU chez eBay à chaque fois
//      (`GetUserPreferences` + `ShowOutOfStockControlPreference`) — ET l'annonce n'a encore rien vendu ⇒ PAUSE :
//      quantité 0 (`ReviseInventoryStatus`) ; l'annonce reste chez eBay, invisible, et revient à sa quantité
//      d'avant si la vente est annulée (`remettreretrait`). La fin définitive passe par SA validation (« Terminer »).
//    · sinon (option éteinte, ou « pas su ») ⇒ FIN de l'annonce (`EndFixedPriceItem`, motif « plus disponible ») —
//      le chemin d'avant ; une remise en vente est SON geste (eBay → Invendus → Remettre en vente).
//      « Pas su » ne vaut pas « oui » : une quantité 0 sans l'option TERMINE l'annonce chez eBay, donc sans
//      lecture sûre de l'option, VRM ne pose jamais 0.
//  VRM n'achète jamais d'étiquette et ne touche ni au port ni à la livraison (§2.8).
//  Le réglage `vrm_ebay_retrait_auto` est ALLUMÉ par défaut depuis le 9 déc. (absent = allumé, `'false'` = éteint).
// ════════════════════════════════════════════════════════════════════════════

export const REGLAGE_RETRAIT_EBAY = 'vrm_ebay_retrait_auto';
// La valeur relue par `lireReglageVendeur` (`undefined` pas su · '' absente · texte) : allumé ? (undefined = pas su).
export function retraitEbayAllume(v) {
  if (v === undefined) return undefined;
  return String(v == null ? '' : v).trim() !== 'false';
}

const balise = (xml, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(xml || '')); return m ? m[1].trim() : ''; };
const sansVariations = (xml) => String(xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');

// La préférence « en rupture de stock » d'une réponse GetUserPreferences : true · false · null (pas su).
export function lireRupture(rep) {
  if (!rep || !rep.ok) return null;
  const v = balise(rep.xml, 'OutOfStockControlPreference').toLowerCase();
  return v === 'true' ? true : v === 'false' ? false : null;
}
export const XML_PREFERENCES_RUPTURE = '<ShowOutOfStockControlPreference>true</ShowOutOfStockControlPreference>';

// La quantité d'une annonce d'après GetItem : { total, vendus } (entiers) ou null (pas su).
export function quantitesItem(xml) {
  const x = sansVariations(xml);
  const total = Number(balise(x, 'Quantity'));
  const ss = balise(x, 'SellingStatus');
  const vendus = Number(balise(ss, 'QuantitySold'));
  if (!Number.isInteger(total) || total < 0 || !Number.isInteger(vendus) || vendus < 0) return null;
  return { total, vendus };
}

// Le choix (pur) : 'pause' seulement si l'option est LUE activée et l'annonce n'a RIEN vendu (sa quantité se lit sans
// ambiguïté : total = disponible) ; sinon 'fin'.
export function modeRetrait({ rupture, quantites }) {
  return rupture === true && quantites && quantites.vendus === 0 && quantites.total >= 1 ? 'pause' : 'fin';
}

// Le geste chez eBay. `appel(nom, inner)` rend { ok, status, xml, ack, err } (tradingCall). `xmlItem` : le GetItem déjà
// relu par l'appelant, sinon relu ici. Rend :
//   { ok:true, mode:'pause'|'fin', rupture, quantiteAvant, fin } · { ok:false, incertain:true } · { ok:false, err, ack }
export async function retirerOuPauser(appel, itemId, { xmlItem = null } = {}) {
  const pref = await appel('GetUserPreferences', XML_PREFERENCES_RUPTURE);
  const rupture = lireRupture(pref);
  let xml = xmlItem;
  if (rupture === true && !xml) { const g = await appel('GetItem', `<ItemID>${itemId}</ItemID>`); xml = g && g.ok ? g.xml : null; }
  const quantites = rupture === true && xml ? quantitesItem(xml) : null;
  // Déjà à 0 avec l'option activée : elle est DÉJÀ en pause (par VRM ou par lui) — rien n'est renvoyé (jamais terminée pour ça).
  if (quantites && quantites.total - quantites.vendus <= 0) return { ok: true, mode: 'pause', deja: true, rupture, quantiteAvant: null, fin: null };
  const mode = modeRetrait({ rupture, quantites });
  const r = mode === 'pause'
    ? await appel('ReviseInventoryStatus', `<InventoryStatus><ItemID>${itemId}</ItemID><Quantity>0</Quantity></InventoryStatus>`)
    : await appel('EndFixedPriceItem', `<ItemID>${itemId}</ItemID><EndingReason>NotAvailable</EndingReason>`);
  if (!r || r.status === 0 || (!r.ok && !r.ack)) return { ok: false, incertain: true, mode, rupture };
  if (!r.ok) return { ok: false, err: r.err || '', ack: r.ack, mode, rupture };
  return { ok: true, mode, rupture, quantiteAvant: mode === 'pause' ? quantites.total : null, fin: mode === 'fin' ? (balise(r.xml, 'EndTime') || null) : null };
}

// La remise (vente annulée) d'une annonce que VRM a mise en PAUSE (journal) : sa quantité d'avant. `entree` : la ligne
// du journal (`mode:'pause'`, `quantiteAvant`). Rend { ok } · { ok:false, incertain } · { ok:false, err }.
export async function remettreQuantite(appel, itemId, entree) {
  const q = Number(entree && entree.quantiteAvant);
  if (!entree || entree.mode !== 'pause' || !Number.isInteger(q) || q < 1 || q > 999) return { ok: false, err: 'pas-une-pause' };
  const r = await appel('ReviseInventoryStatus', `<InventoryStatus><ItemID>${itemId}</ItemID><Quantity>${q}</Quantity></InventoryStatus>`);
  if (!r || r.status === 0 || (!r.ok && !r.ack)) return { ok: false, incertain: true };
  if (!r.ok) return { ok: false, err: r.err || '', ack: r.ack };
  return { ok: true, quantite: q };
}

// L'entrée du journal encore EN PAUSE (pas remise, pas terminée ensuite) pour une annonce, ou null.
export function pauseEnCours(items, itemId) {
  for (const e of Array.isArray(items) ? items : []) if (e && String(e.itemId) === String(itemId) && e.mode === 'pause' && !e.remisAt && !e.termineeAt) return e;
  return null;
}
