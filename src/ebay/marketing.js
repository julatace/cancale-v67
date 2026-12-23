// ════════════════════════════════════════════════════════════════════════════
//  eBAY MARKETING (9 déc. 2026, lot ebay-marketing) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien veut trois fonctions eBay par l'API officielle Marketing (sell/marketing), toutes sur SON toucher ou
// éteintes par défaut :
//   1. « Promotion eBay rentable ? » : Promoted Listings STANDARD (taux en %, payé seulement à la vente) sur les
//      articles choisis. ÉTEINTE par défaut ; un PLAFOND de taux posé par lui (jamais un taux au-dessus) ; le tableau
//      « coût de la promotion / ventes promues / bénéfice après frais » avec sa couverture (§5 : « au moins », « sur N »,
//      « — » si pas su). JAMAIS Promoted Listings Advanced (coût au clic) : `fundingModel` vaut toujours COST_PER_SALE.
//   2. Les SOLDES de boutique (Markdown sale event : −x % pendant N jours) ;
//   3. La REMISE SUR PLUSIEURS ARTICLES (Volume pricing : −x % dès 2 articles).
//   Pour 2 et 3 : aucune remise ne fait passer un article sous SON plancher (prix mini, sinon ta règle générale — la règle
//   de src/gardePrix.js, remontée de la majoration eBay) ; un article qui passerait dessous est ÉCARTÉ et DIT, les
//   autres partent. Sans plancher (ni prix mini ni achat), sans N° (SKU `VRM-{n°}`), prix ou plancher pas lus ⇒ écarté.
// §2.8 : jamais « livraison gratuite » (`applyFreeShipping:false`), jamais d'étiquette.
//
// Ce module ne fait AUCUN appel : l'app (src/ebay/MarketingEbay.jsx) et le serveur (api/_lib/ebay-marketing.js,
// api/_lib/ebay-remises.js) l'importent ; scripts/audit-ebay-marketing.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { gardePrixRegle } from '../gardePrix.js';

// ── LES RÉGLAGES (par compte eBay) ─────────────────────────────────────────
// ⚠️ ÉTEINT par défaut, sans plafond : rien ne se promeut tant qu'il n'a pas allumé ET posé son plafond.
export const MARKETING_DEFAUT = Object.freeze({ promo: Object.freeze({ actif: false, plafond: null }) });
export const TAUX_MIN = 2, TAUX_MAX = 100;   // bornes d'eBay (bidPercentage), une décimale
export const FINANCEMENT = 'COST_PER_SALE';  // Standard SEULEMENT (Advanced = COST_PER_CLICK, refusé)

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// Un taux lu : de 2 à 100, une décimale, sinon null.
export function tauxLu(v) {
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (!/^\d{1,3}(?:\.\d)?$/.test(s)) return null;
  const n = Number(s);
  return n >= TAUX_MIN && n <= TAUX_MAX ? Math.round(n * 10) / 10 : null;
}
export function reglagesMarketing(v) {
  const p = obj(obj(v) && v.promo);
  const plafond = p ? tauxLu(p.plafond) : null;
  // Allumée seulement si SON réglage le dit ET qu'un plafond est posé ; sinon le défaut (éteint).
  const actif = p ? p.actif === true && plafond != null : MARKETING_DEFAUT.promo.actif;
  return { promo: { actif, plafond: plafond ?? MARKETING_DEFAUT.promo.plafond } };
}
// Un réglage demandé (SON geste) : rend { reglages } ou { err, raison }.
export function reglerMarketing(avant, demande) {
  const a = reglagesMarketing(avant);
  const d = obj(obj(demande) && demande.promo);
  if (!d) return { err: 'Réglage illisible — rien n\'a changé.', raison: 'reglages' };
  const plafond = d.plafond !== undefined ? tauxLu(d.plafond) : a.promo.plafond;
  if (d.plafond !== undefined && d.plafond !== null && plafond == null) return { err: `Plafond : de ${TAUX_MIN} à ${TAUX_MAX} %.`, raison: 'plafond' };
  const actif = d.actif !== undefined ? d.actif === true : a.promo.actif;
  if (actif && plafond == null) return { err: 'Pose ton plafond de taux avant d\'allumer.', raison: 'plafond-absent' };
  return { reglages: { promo: { actif, plafond } }, allume: actif && !a.promo.actif };
}
// Un taux de promotion : permis seulement promotion allumée, et jamais au-dessus de SON plafond.
export function jugerTaux(reglages, taux) {
  const r = reglagesMarketing(reglages);
  const t = tauxLu(taux);
  if (t == null) return { ok: false, raison: 'taux' };
  if (!r.promo.actif) return { ok: false, raison: 'eteint' };
  if (r.promo.plafond == null) return { ok: false, raison: 'plafond-absent' };
  if (t > r.promo.plafond) return { ok: false, raison: 'plafond', plafond: r.promo.plafond };
  return { ok: true, taux: t };
}

// ── LES REMISES ET LE PLANCHER ─────────────────────────────────────────────
// Le prix après une remise de `pct` %, en centimes, arrondi au centime INFÉRIEUR (le pire cas : jamais un plancher
// franchi d'un centime par un arrondi d'eBay).
export function prixApresRemise(prixC, pct) {
  const p = Number(pct);
  if (!Number.isInteger(prixC) || prixC <= 0 || !Number.isFinite(p) || p <= 0 || p >= 100) return null;
  return Math.floor(prixC * (100 - p) / 100);
}
export const RAISONS_ECART = Object.freeze(['prix-pas-su', 'devise', 'sans-numero', 'plancher-pas-su', 'sans-plancher', 'plancher']);
// Trier les articles choisis. `annonces` : [{ itemId, prixC, devise, num, plancher }] où `plancher` vaut { c, de },
// null (aucun plancher) ou undefined (pas su) ; `pct` : la remise la PLUS FORTE qui peut s'appliquer (la remise des
// soldes, ou le dernier palier de la remise par quantité) ; `devise` : celle du marché du compte.
// Rend { retenus: [itemId], ecartes: [{ itemId, raison, prixC, apresC, plancherC }] }.
export function trierRemise(annonces, pct, devise = 'EUR') {
  const retenus = [], ecartes = [];
  for (const a of Array.isArray(annonces) ? annonces : []) {
    const id = String((a && a.itemId) || '');
    if (!id) continue;
    const prixC = a && Number.isInteger(a.prixC) && a.prixC > 0 ? a.prixC : null;
    const ecarte = (raison, plus = {}) => ecartes.push({ itemId: id, raison, prixC, apresC: null, plancherC: null, ...plus });
    if (prixC == null) { ecarte('prix-pas-su'); continue; }
    if (a.devise && a.devise !== devise) { ecarte('devise'); continue; }
    if (!a.num) { ecarte('sans-numero'); continue; }
    if (a.plancher === undefined) { ecarte('plancher-pas-su'); continue; }
    if (!a.plancher) { ecarte('sans-plancher'); continue; }
    const apresC = prixApresRemise(prixC, pct);
    // LA garde du prix (src/gardePrix.js) : son plancher, jamais franchi — une remise est un prix qui part.
    const g = gardePrixRegle({ prixC: apresC == null ? 0 : apresC, actuelC: prixC, plancher: a.plancher, mode: 'main' });
    if (g.raisons.includes('zero') || g.raisons.includes('plancher')) { ecarte('plancher', { apresC, plancherC: a.plancher.c }); continue; }
    retenus.push(id);
  }
  return { retenus, ecartes };
}

// ── « PROMOTION eBAY RENTABLE ? » ──────────────────────────────────────────
// Une ligne par vente PROMUE (une vente qui a payé des frais de promotion, AD_FEE, lus chez eBay — Finances) :
// { orderId, devise, recuC (ce qu'eBay t'a crédité pour la vente), promoC (frais de promotion), achatC (prix d'achat
// du N°, null = pas su) }. Les totaux disent leur couverture :
//   · coût : la somme des frais de promotion lus (« au moins » si la lecture n'est pas complète) ;
//   · bénéfice après frais = reçu − promotion − achat, seulement sur les ventes dont TOUT est connu, « sur k/N » ;
//   · une autre devise est ÉCARTÉE et comptée à part, jamais convertie ni additionnée.
export function rentabilitePromo(lignes, { complet = true, devise = 'EUR' } = {}) {
  const l = Array.isArray(lignes) ? lignes : [];
  const bonnes = l.filter((x) => x && x.devise === devise && Number.isInteger(x.promoC));
  const ecartees = l.length - bonnes.length;
  const n = bonnes.length;
  const coutC = bonnes.reduce((s, x) => s + x.promoC, 0);
  const avecRecu = bonnes.filter((x) => Number.isInteger(x.recuC));
  const connus = avecRecu.filter((x) => Number.isInteger(x.achatC) && x.achatC > 0);
  const beneficeC = connus.reduce((s, x) => s + (x.recuC - x.promoC - x.achatC), 0);
  return {
    n, ecartees, complet: !!complet,
    cout: n ? { c: coutC, auMoins: !complet } : null,
    benefice: connus.length ? { c: beneficeC, sur: connus.length, de: n } : null,
    lignes: bonnes.map((x) => ({ ...x, beneficeC: Number.isInteger(x.recuC) && Number.isInteger(x.achatC) && x.achatC > 0 ? x.recuC - x.promoC - x.achatC : null })),
  };
}
