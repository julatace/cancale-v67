// ════════════════════════════════════════════════════════════════════════
//  LE PRIX PROPOSÉ À LA MISE EN LIGNE (22 déc. 2026) — décision de Julien du 22 déc., 18 h, écrite par lui, qui REMPLACE son
//  refus du 11 oct. « prix conseillé à la mise en ligne » : « je veux que l'IA donne un prix cohérent pour poster un article…
//  toute la publication peut être 100 % autonome ».
//
//  LA RÈGLE, PURE : `prixDepart(article, ventes, { prixAchat, prixMini, marge, estimationIA })`, dans CET ordre :
//   1. SES VENTES COMPARABLES — la règle de `baisseConseillee` / `statsVentes` : même MODÈLE SÛR (`modeleSur`), sinon même
//      MARQUE LUE, et au moins `N_MIN` (5) ventes DATÉES ⇒ le prix MÉDIAN de vente (arrondi « à la Vinted »). Source 'ventes'.
//   2. Sinon, SON prix d'achat relié × SA marge cible (réglage, 1,5 × par défaut, Réglages → Mise en ligne). Source 'marge'.
//   3. Sinon, l'ESTIMATION de l'IA (photos + texte : marque, modèle, état) — marquée « à vérifier », et JAMAIS assez seule pour
//      une publication autonome (`autonome: false`). Source 'ia'. (La source n'est jamais montrée comme « IA de Chrome / en ligne ».)
//   (24 déc., ia-prix-propose — Julien : « l'IA choisit le prix et après ça demande confirmation, juste avant de publier ») Quand
//   l'IA en ligne est permise, SON estimation COMPACTE (src/publier/prixIA.js : l'article + au plus 8 de SES comparables + ce calcul)
//   devient la proposition dans Créer une annonce et sur eBay ; cette règle reste le repli (et le calcul fourni à l'IA). Toujours
//   CONFIRMÉE avant publication (« Publier à ce prix ? »).
//   Dans TOUS les cas : jamais sous le PLANCHER (prix mini posé, sinon ta règle générale). Aucune recherche sur le web ni chez les
//   autres vendeurs (refusé). « Pas su » ⇒ aucun prix (jamais 0).
// Exécuté par scripts/audit-annonce-autonome.cjs (section C, mutations comprises) et scripts/audit-publier-seul.cjs.
// ════════════════════════════════════════════════════════════════════════
import { modeleSur, cleMarque } from '../ceQuiRapporte.js';

export const N_MIN = 5;                 // = SEUIL_COMPARABLES de src/baisseConseillee.js (au moins 5 ventes datées)
export const MARGE_CIBLE_DEFAUT = 1.5;  // SA marge cible par défaut (achat × 1,5)
export const MARGE_MIN = 1.1, MARGE_MAX = 4;
export const SOURCES_AUTONOMES = Object.freeze(['ventes', 'marge']);   // la seule base d'une publication sans validation

const num = (x) => { if (x == null || x === '' || typeof x === 'boolean') return null; const n = Number(String(typeof x === 'object' && x && 'amount' in x ? x.amount : x).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const mediane = (a) => { const s = a.slice().sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const quantile = (a, q) => { const s = a.slice().sort((x, y) => x - y); if (!s.length) return null; const p = (s.length - 1) * q; const b = Math.floor(p); return s[b] + (s[Math.min(s.length - 1, b + 1)] - s[b]) * (p - b); };

// L'arrondi « à la Vinted » : sous 20 €, à l'euro ; de 20 à 100 €, à 5 € près ; au-delà, à 10 € près.
export function arrondiVinted(x) {
  const n = Number(x); if (!Number.isFinite(n) || n <= 0) return null;
  const pas = n < 20 ? 1 : n < 100 ? 5 : 10;
  return Math.max(1, Math.round(n / pas) * pas);
}
// Le même arrondi, vers le HAUT (pour ne jamais passer sous un plancher).
function arrondiHaut(x) { const n = Number(x); const pas = n < 20 ? 1 : n < 100 ? 5 : 10; return Math.ceil(n / pas) * pas; }

// SA marge cible, bornée (1,1 à 4) ; absente ou fausse ⇒ 1,5.
export function margeCible(v) { const n = num(v); return n != null && n >= MARGE_MIN && n <= MARGE_MAX ? Math.round(n * 100) / 100 : MARGE_CIBLE_DEFAUT; }

// LE PLANCHER : le prix mini posé (> 0), sinon null (23 déc., Julien : l'achat + 10 % est RETIRÉ ; un prix posé seul n'a pas d'autre base).
export function plancherPrix({ prixMini = null, prixAchat = null } = {}) {
  const pm = num(prixMini); if (pm != null && pm > 0) return Math.round(pm * 100) / 100;
  return null;
}

// RÈGLE 1 — les ventes comparables : `ventes` = SES ventes [{ prix, ts (date de vente, ms), marque (lue), titre, photo, numero }].
// Même modèle sûr (au moins N_MIN datées), sinon même marque lue (au moins N_MIN datées). Rend { niveau, nom, l } ou null.
export function comparables(article, ventes) {
  const a = article || {};
  const datees = (Array.isArray(ventes) ? ventes : []).filter((v) => v && num(v.prix) > 0 && Number.isFinite(Number(v.ts)) && Number(v.ts) > 0);
  const ma = modeleSur(a.marque || '', [a.titre, a.marque, a.modele].filter(Boolean).join(' '));
  if (ma) {
    const l = datees.filter((v) => { const m = modeleSur(v.marque || '', v.titre || ''); return m && m.cle === ma.cle; });
    if (l.length >= N_MIN) return { niveau: 'modele', nom: ma.nom, l };
  }
  const bk = cleMarque(a.marque || '');
  if (bk) {
    const l = datees.filter((v) => cleMarque(v.marque || '') === bk);
    if (l.length >= N_MIN) return { niveau: 'marque', nom: String(a.marque).trim(), l };
  }
  return null;
}

// Rend toujours un objet : { prix (euros entiers) | null, source: 'ventes' | 'marge' | 'ia' | null, aVerifier, autonome,
// plancher, niveau?, n?, mediane?, min, max, preuve: [ventes], raison }.
export function prixDepart(article, ventes, { prixAchat = null, prixMini = null, marge = null, estimationIA = null } = {}) {
  const plancher = plancherPrix({ prixMini, prixAchat });
  const auPlancher = (p) => (plancher != null && p < plancher ? arrondiHaut(plancher) : p);
  const fin = (o) => Object.assign({ preuve: [], plancher, aVerifier: false, autonome: SOURCES_AUTONOMES.includes(o.source) }, o);
  // 1. SES ventes comparables
  const c = comparables(article, ventes);
  if (c) {
    const prix = c.l.map((v) => num(v.prix));
    const med = mediane(prix);
    const p = auPlancher(arrondiVinted(med));
    let min = arrondiVinted(quantile(prix, 0.25)), max = arrondiVinted(quantile(prix, 0.75));
    if (plancher != null && min < plancher) min = arrondiHaut(plancher);
    if (max < p) max = p; if (min > p) min = p;
    const preuve = c.l.slice().sort((x, y) => num(y.prix) - num(x.prix)).map((v) => ({ prix: num(v.prix), titre: String(v.titre || ''), photo: v.photo || '', numero: v.numero || '' }));
    return fin({ prix: p, source: 'ventes', niveau: c.niveau, nom: c.nom, n: c.l.length, mediane: Math.round(med * 100) / 100, min, max, preuve, raison: 'ok' });
  }
  // 2. SON prix d'achat × SA marge cible
  const achat = num(prixAchat);
  if (achat != null && achat > 0) {
    const k = margeCible(marge);
    const p = auPlancher(arrondiVinted(achat * k));
    return fin({ prix: p, source: 'marge', marge: k, achat, min: p, max: p, raison: 'marge' });
  }
  // 3. L'estimation de l'IA : « à vérifier », jamais seule pour publier sans validation
  const e = num(estimationIA);
  if (e != null && e >= 1 && e <= 5000) {
    const p = auPlancher(arrondiVinted(e));
    return fin({ prix: p, source: 'ia', aVerifier: true, autonome: false, min: p, max: p, raison: 'estimation' });
  }
  return fin({ prix: null, source: null, autonome: false, n: 0, raison: 'peu' });
}
