// ════════════════════════════════════════════════════════════════════════════
//  (28 déc. 2026, lot tampon2) LE N° TAMPONNÉ SUR L'ÉTIQUETTE eBAY D'UNE COMMANDE — par identité, jamais par le titre.
//  L'étiquette PRÉPAYÉE par l'acheteur (§2.8 : VRM n'en achète jamais) se tamponne comme un bordereau Vinted. Avant, le N°
//  était celui de la PREMIÈRE ligne de la commande seule (`lineItems[0]`) : une commande de deux annonces sortait avec le N°
//  d'un seul des deux articles du colis, et un lot `VRM-LOT-12-15` sans aucun N°.
//  La règle : chaque ARTICLE de SA commande, chacun par SON identité (`numLigne` : le lien posé par VRM, le SKU `VRM-{n°}`
//  strict avec ses gardes — App.jsx `numLigneEbay` ; `numSku` : un N° d'un SKU de lot, la même règle) ; puis LE texte du
//  tampon d'un lot de Vinted (src/venteLot.js `texteTamponLot` : « 12 · 15 », « 12 + 1 sans N° ») et les N° à vérifier
//  (`nums`, chacun passé à la question « N° à vérifier », comme un lot Vinted). Un seul article ⇒ son N°, sinon rien.
//  Pur : les deux lectures sont données par l'appelant (scripts/audit-tampon-sites.cjs l'exécute).
// ════════════════════════════════════════════════════════════════════════════
import { texteTamponLot } from '../venteLot.js';
import { numerosDeSkuLot } from './skuLot.js';

export function numeroTamponEbay(ordre, { numLigne, numSku } = {}) {
  const lignes = ordre && Array.isArray(ordre.lineItems) ? ordre.lineItems : [];
  const net = (v) => String(v == null ? '' : v).trim();
  const articles = [];
  for (const li of lignes) {
    const lot = numerosDeSkuLot(li && li.sku);
    if (lot) { for (const n of lot) { let k = ''; try { k = typeof numSku === 'function' ? net(numSku(n, ordre, li)) : ''; } catch (_) { k = ''; } articles.push({ num: k }); } continue; }
    let k = ''; try { k = typeof numLigne === 'function' ? net(numLigne(ordre, li)) : ''; } catch (_) { k = ''; }
    articles.push({ num: k });
  }
  if (articles.length <= 1) { const n = articles.length ? articles[0].num : ''; return { tampon: n, nums: n ? [n] : [], lot: false }; }
  return { tampon: texteTamponLot(articles), nums: articles.filter((a) => a.num).map((a) => a.num), lot: true };
}
