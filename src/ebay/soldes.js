// ════════════════════════════════════════════════════════════════════════════
// « SOLDES eBAY » — LA RÈGLE (9 déc. 2026, lot ebay-europe). Pure : l'app (src/ebay/SoldesEbay.jsx) ET la route
// (api/_lib/ebay-remises.js, `poser` d'une remise sur période ; api/_lib/ebay-soldes.js, l'aperçu).
//
// Une promotion « prix barré » (Marketing API, `item_price_markdown`) sur les annonces QU'IL choisit, à SON % et pour
// SA durée. Le prix barré ne descend JAMAIS sous le plancher — la règle de src/reglesAuto.js (`plancherBaisse` : prix
// mini, sinon ta règle générale), remontée de la majoration eBay (`plancherEbay`, src/ebay/automatismes.js). Ni l'un ni
// l'autre ⇒ la paire est EXCLUE et dite (jamais « sans plancher = sans limite »). Le prix soldé est estimé PAR DÉFAUT
// (arrondi au centime INFÉRIEUR) : le prix qu'eBay affichera n'est jamais plus bas que celui qu'on a comparé.
// Puis la garde de prix (src/gardePrix.js) : une chute au-delà de SON seuil ou une faute de frappe demande SA
// confirmation du chiffre (`confirmeC`) ; le plancher, lui, n'est JAMAIS confirmable ici.
// ════════════════════════════════════════════════════════════════════════════
import { gardePrixRegle } from '../gardePrix.js';

export const SOLDES_PCT_MIN = 5, SOLDES_PCT_MAX = 80;
export const SOLDES_JOURS = Object.freeze([3, 7, 14, 30]);
export const SOLDES_MAX = 200;

export function pctSoldes(v) { const n = Number(v); return Number.isInteger(n) && n >= SOLDES_PCT_MIN && n <= SOLDES_PCT_MAX ? n : null; }
export const prixSolde = (prixC, pct) => (Number.isInteger(prixC) && prixC > 0 && pctSoldes(pct) ? Math.floor(prixC * (100 - pct) / 100) : null);

// UNE ligne. `prixC` : le prix LU de l'annonce ; `plancher` : { c, de } ou null (aucun) ; `plancherLu` : false si les
// planchers n'ont pas pu être relus ; `devise` ; `confirmeC` : le prix soldé qu'il a confirmé. Rend
// { ok, apresC, raison, plancherC, aConfirmer, garde }. Raisons : prix-pas-lu · devise · planchers-pas-lus ·
// sans-plancher · sous-plancher · a-confirmer · pct.
export function ligneSolde({ prixC, pct, plancher = null, plancherLu = true, devise = 'EUR', seuil, confirmeC = null }) {
  const p = pctSoldes(pct);
  if (p == null) return { ok: false, raison: 'pct' };
  if (devise && devise !== 'EUR') return { ok: false, raison: 'devise' };
  if (!(Number.isInteger(prixC) && prixC > 0)) return { ok: false, raison: 'prix-pas-lu' };
  if (plancherLu === false) return { ok: false, raison: 'planchers-pas-lus' };
  const apresC = prixSolde(prixC, p);
  if (!plancher || !(Number.isInteger(plancher.c) && plancher.c > 0)) return { ok: false, raison: 'sans-plancher', apresC };
  if (apresC < plancher.c) return { ok: false, raison: 'sous-plancher', apresC, plancherC: plancher.c };
  const g = gardePrixRegle({ prixC: apresC, actuelC: prixC, plancher, mode: 'main', seuil, confirmeC });
  if (g.raisons.includes('plancher') || g.raisons.includes('zero')) return { ok: false, raison: 'sous-plancher', apresC, plancherC: plancher.c };
  if (!g.ok) return { ok: false, raison: 'a-confirmer', apresC, plancherC: plancher.c, aConfirmer: true, garde: g.raisons };
  return { ok: true, apresC, plancherC: plancher.c, raison: '' };
}
