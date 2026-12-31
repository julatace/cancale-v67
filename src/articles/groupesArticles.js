// ══════════════════════════════════════════════════════════════════════════
//  ANNONCES : REGROUPER (31 déc. 2026) — « une vision plus globale de mes annonces […] trier par marque, par taille »
//
//  Une liste d'articles (déjà filtrée et triée par l'écran) rangée en groupes : marque, taille, compte, prix, ancienneté.
//  Chaque groupe porte SON nombre et SA valeur. Module PUR : rien n'est lu, rien n'est écrit, aucune règle neuve :
//   · la marque et la taille sont celles de src/articles/facettes.js (un champ LU de l'annonce, jamais le titre) ; sans valeur
//     lue ⇒ le groupe `NON` (« Sans marque lue »), compté, toujours en dernier ;
//   · le compte est celui de src/natif/ecrans/annoncesComptes.js (site:compte, jamais un pseudo) ; un article sur deux comptes
//     est sous les deux (c'est une liste d'annonces) — `partage` le dit (la somme des groupes dépasse alors le total) ;
//   · la valeur est `valeurStockAffiche` (src/stockValeurAffiche.js) : les articles EN LIGNE au prix lu, une fois chacun ;
//     { centimes: null } ⇒ aucun prix lu (« — ») ; `nSans` > 0 ⇒ « au moins » ;
//   · un prix ou une date pas lus ⇒ le groupe `NON`, jamais 0 € ni « aujourd'hui ».
//  L'ordre des articles DANS un groupe est celui reçu (le tri de l'écran).
// ══════════════════════════════════════════════════════════════════════════
import { NON, indexer } from './facettes.js';
import { valeurStockAffiche } from '../stockValeurAffiche.js';
import { groupesParCompte } from '../natif/ecrans/annoncesComptes.js';

export const REGROUPEMENTS = Object.freeze(['', 'marque', 'taille', 'compte', 'prix', 'anciennete']);
export const TRANCHES_PRIX = Object.freeze([[0, 20], [20, 50], [50, 100], [100, 200], [200, Infinity]]);   // borne basse comprise
export const TRANCHES_AGE = Object.freeze([[0, 7], [7, 30], [30, 60], [60, Infinity]]);                       // jours en ligne
const JOUR = 86400000;
const arr = (a) => (Array.isArray(a) ? a : []);
const nombreTaille = (t) => { const m = /(\d+(?:[.,]\d+)?)/.exec(String(t || '')); return m ? parseFloat(m[1].replace(',', '.')) : null; };

export const tranchePrix = (p) => (typeof p === 'number' && Number.isFinite(p) && p > 0 ? TRANCHES_PRIX.findIndex(([a, b]) => p >= a && p < b) : -1);
export const trancheAge = (depuis, maintenant) => { if (depuis == null || !Number.isFinite(Number(depuis))) return -1; const j = Math.max(0, (maintenant - Number(depuis)) / JOUR); return TRANCHES_AGE.findIndex(([a, b]) => j >= a && j < b); };

// Rend [{ cle, par, libelle, non, bornes, site, compte, articles, n, valeur, nSansPrix }] (libelle '' ⇒ l'écran le dit par ses textes).
export function grouperArticles(articles, par, { index = null, site = 'tous', etats = null, maintenant = Date.now() } = {}) {
  const L = arr(articles).filter(Boolean);
  if (!par || !REGROUPEMENTS.includes(par)) return [];
  let g = [];
  if (par === 'compte') {
    g = groupesParCompte(L, site, etats).map((x) => ({ cle: x.cle === 'sans' ? NON : x.cle, libelle: x.pseudo || (x.compte ? '#' + x.compte : ''), non: x.cle === 'sans', site: x.site, compte: x.compte, articles: x.articles }));
  } else {
    const idx = par === 'marque' || par === 'taille' ? (index || indexer(L)) : null;
    const m = new Map();
    const ranger = (cle, a, plus) => { if (!m.has(cle)) m.set(cle, { cle, libelle: '', non: cle === NON, articles: [], ...plus }); m.get(cle).articles.push(a); };
    for (const a of L) {
      if (idx) { const ent = idx.parArticle.get(a.cle); const k = ent ? ent[par][0] : NON; ranger(k, a, k === NON ? {} : { libelle: idx.libelles[par].get(k) || k }); continue; }
      const i = par === 'prix' ? tranchePrix(a.prix) : trancheAge(a.depuis, maintenant);
      ranger(i < 0 ? NON : par[0] + i, a, i < 0 ? {} : { rang: i, bornes: (par === 'prix' ? TRANCHES_PRIX : TRANCHES_AGE)[i] });
    }
    g = [...m.values()];
    g.sort((x, y) => (x.non - y.non) || (par === 'marque' ? (y.articles.length - x.articles.length) || x.libelle.localeCompare(y.libelle, 'fr')
      : par === 'taille' ? (() => { const a = nombreTaille(x.libelle), b = nombreTaille(y.libelle); return (a == null) - (b == null) || (a != null && b != null && a - b) || x.libelle.localeCompare(y.libelle, 'fr', { numeric: true }); })()
        : (x.rang || 0) - (y.rang || 0)));
  }
  return g.map((x) => { const v = valeurStockAffiche(x.articles); return { ...x, par, n: x.articles.length, nEnLigne: v.n, valeur: v.n ? v.centimes : null, nSansPrix: v.nSans + v.nDouble }; });
}

// Un article est-il sous deux groupes (deux comptes) ? Dit une fois : la somme des groupes dépasse alors le total.
export const partage = (groupes, total) => arr(groupes).reduce((n, g) => n + g.n, 0) > total;

// Le regroupement retenu sur CET appareil (une commodité d'affichage).
export const CLE_REGROUPE = 'vrm_annonces_regroupe';
export function lireRegroupe() { try { const v = localStorage.getItem(CLE_REGROUPE) || ''; return REGROUPEMENTS.includes(v) ? v : ''; } catch (_) { return ''; } }
export function ecrireRegroupe(v) { try { if (v) localStorage.setItem(CLE_REGROUPE, v); else localStorage.removeItem(CLE_REGROUPE); } catch (_) { /* le choix vit le temps de la page */ } }

// Les comptes d'un article dans l'état montré : [{ cle, site, compte, pseudo }], une fois chacun, vendues et retirées à part.
export function comptesArticle(a) {
  const vus = new Map();
  for (const x of arr(a && a.annonces)) {
    if (!x || !x.compte || (a.etat !== 'vendue' && x.etat === 'vendue') || (a.etat !== 'retiree' && x.etat === 'retiree')) continue;
    const cle = x.site + ':' + x.compte;
    if (!vus.has(cle)) vus.set(cle, { cle, site: x.site, compte: String(x.compte), pseudo: x.pseudo || '' });
  }
  return [...vus.values()];
}
// Les comptes AFFICHÉS par une liste : plus d'un ⇒ chaque rangée dit le sien ; un seul ⇒ dit une fois en tête.
export function comptesAffiches(articles) {
  const m = new Map();
  for (const a of arr(articles)) for (const c of comptesArticle(a)) if (!m.has(c.cle)) m.set(c.cle, c);
  return [...m.values()];
}
