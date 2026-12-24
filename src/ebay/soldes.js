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

// (23 déc., lot idees-dix, « −10 % ce week-end sur tout ») « Ce week-end » : du samedi 0 h au dimanche 23 h 59, heure de
// l'appareil ; déjà samedi ou dimanche ⇒ dans une minute jusqu'à dimanche soir. Rend { debut, fin } en ms. PUR.
export const DUREE_WEEKEND = 'we';
export function fenetreWeekend(maintenant = Date.now()) {
  const d = new Date(maintenant);
  const jour = d.getDay();                       // 0 dimanche … 6 samedi
  const auPlusTot = maintenant + 60000;
  let debut;
  if (jour === 6 || jour === 0) debut = auPlusTot;
  else { const s = new Date(d); s.setDate(d.getDate() + (6 - jour)); s.setHours(0, 0, 0, 0); debut = Math.max(s.getTime(), auPlusTot); }
  const dim = new Date(debut); if (dim.getDay() === 6) dim.setDate(dim.getDate() + 1); dim.setHours(23, 59, 0, 0);
  return { debut, fin: dim.getTime() };
}
// Les dates d'une durée choisie : un nombre de jours depuis maintenant, ou « ce week-end ».
export function fenetreSoldes(duree, maintenant = Date.now()) {
  if (duree === DUREE_WEEKEND) return fenetreWeekend(maintenant);
  const n = Number(duree);
  if (!SOLDES_JOURS.includes(n)) return null;
  const debut = maintenant + 60000;
  return { debut, fin: debut + n * 86400000 };
}
// « Tout » : toutes les annonces soldables (au plus SOLDES_MAX, la limite d'une promotion), dans l'ordre de l'aperçu.
export function toutesSoldables(lignes) {
  const ok = (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.ok && l.itemId);
  return { ids: ok.slice(0, SOLDES_MAX).map((l) => l.itemId), laissees: Math.max(0, ok.length - SOLDES_MAX) };
}
