// ── src/premiersPas/etapesVide.js — les étapes de l'écran vide, SELON SES SITES (1er janv. 2027). Module pur. ──
// Un vendeur eBay seul n'a besoin ni de l'extension ni de Vinted : sa connexion officielle suffit. « Pas su » ou Vinted choisi ⇒ les trois
// étapes de Vinted (la règle de `plateformesAffichees` : sans choix posé, Vinted). Rend [[clé, lien ou ''], …] ; la dernière est l'arrivée.
import { lirePlateformes } from '../plateformesAffichage.js';
export function etapesVide(reglage) {
  const r = lirePlateformes(reglage), ebaySeul = !!r && r.sites.includes('ebay') && !r.sites.includes('vinted');
  return ebaySeul ? [['ebay', '?tab=settings&reglage=ebay'], ['arrive', '']] : [['extension', '?tab=extension'], ['ouvrir', '?tab=messites'], ['arrive', '']];
}
