// ── src/achats/detailMarques.js — LE DÉTAIL PAR MARQUE sous l'anneau de Ma journée (16 déc. 2026, lot achats-journee) ─────────────
// Julien : « Fais pour achat et vente le camembert », « fais plus qualitatif ». Sous l'anneau, pour les marques qui comptent : combien
// achetées, combien vendues, le prix d'achat moyen, le prix de vente moyen, la marge brute (€ par paire et coefficient), le délai moyen
// de vente. Module PUR (exécuté par scripts/audit-achats-journee.cjs) ; AUCUNE règle neuve :
//  · VENTES : les lignes de Statistiques (`lignesReleve`, src/aujourdhui/lectures.js) — ventes FINALISÉES, lots éclatés, la marque LUE
//    de l'annonce reliée par SA transaction (jamais le titre), le prix d'achat RELIÉ par identité (`achat`, null = pas su), la date de
//    mise en ligne LUE (`enLigne`) ; groupées par `margesPar` et `delaisPar` (src/statsVentes.js, LES règles de Statistiques) ;
//  · ACHATS : `achatsComptes` (LA règle de « Dépensé ») — seulement leur NOMBRE par marque (le champ marque de l'achat, jamais le titre).
//  Couverture (§5) : la marge et le prix d'achat moyen ne portent QUE sur les ventes au prix d'achat relié (`nCout`, « sur N ») ; aucun
//  relié ⇒ null (« — »), jamais 0. Le délai : les ventes à date de mise en ligne lue seulement (`nDelai`). La phrase ne se dit que
//  quand elle est vraie et assise : au moins deux marques comparables, chacune avec `MIN_PHRASE` ventes reliées (ou datées).
import { margesPar, delaisPar } from '../statsVentes.js';
import { achatsComptes, MARQUE_INCONNUE, cleMarqueStats } from './statsAchats.js';

export const MIN_PHRASE = 3;
const cle = cleMarqueStats;   // LA clé de l'anneau (src/achats/statsAchats.js `repartirMarques`)
const r2 = (x) => Math.round(x * 100) / 100;

// ventes : lignes de Statistiques (ou null = relevé pas lu) ; pub : `vrm_achats_stats` ; [de, a) : la période de l'anneau.
// Rend null (rien de lu) ou { n, nCout, nDelai, sansMarque, lignes: [{ k, nom, ventes, achats, ca, venteMoy, achatMoy, nCout,
// brutPaire, coef, jours, nDelai }], phrase: null | { type: 'marge'|'vite', k, nom, coef?, jours? } }.
export function detailMarques({ ventes = null, pub = null, de, a, max = 5 } = {}) {
  if (!Array.isArray(ventes)) return null;
  const V = ventes.filter((l) => l && Number.isFinite(l.ts) && l.ts >= de && l.ts < a);
  const noms = {};
  const kDe = (l) => { const m = String(l.marqueLue || '').trim(); if (!m) return ''; const k = cle(m); if (!noms[k]) noms[k] = m; return k; };
  // Les moyennes et la marge : les ventes au prix LU seulement (`margesPar` prend un prix absent pour 0 € : jamais ici).
  const aPrix = (l) => l.eur != null && l.eur !== '' && Number.isFinite(Number(l.eur));
  const M = margesPar(V.filter(aPrix), kDe);
  const D = delaisPar(V, kDe);
  if (!M) return null;
  const achatsPar = {};
  const A = achatsComptes(pub, de, a);
  // « achetées » : le nombre de l'anneau des achats (LA règle `partsMarques` : le CHAMP marque, sinon « non renseignée »).
  if (A) for (const l of A.comptes) { const k = (l.marqueLue ? cle(l.marque) : '') || MARQUE_INCONNUE; achatsPar[k] = (achatsPar[k] || 0) + 1; if (k !== MARQUE_INCONNUE && !noms[k]) noms[k] = l.marque; }
  const delai = {}; for (const g of (D ? D.groupes : [])) delai[g.k] = g;
  // « vendues » = TOUTES les ventes de la marque (un prix pas lu compte : le nombre de l'anneau) ; les moyennes, sur les prix lus.
  const nTous = {}; for (const l of V) { const k = kDe(l) || MARQUE_INCONNUE; nTous[k] = (nTous[k] || 0) + 1; }
  const ligne = (g) => {
    const d = delai[g.k];
    return { k: g.k, nom: noms[g.k] || g.k, ventes: nTous[g.k] || g.n, achats: A ? achatsPar[g.k] || 0 : null, ca: g.ca, venteMoy: g.n ? r2(g.ca / g.n) : null,
      nCout: g.nCout, achatMoy: g.nCout ? r2(g.cout / g.nCout) : null, brutPaire: g.parPaire, coef: g.nCout && g.cout > 0 ? Math.round(g.caCouvert / g.cout * 10) / 10 : null,
      jours: d && d.nDelai ? Math.round(d.moyenne) : null, nDelai: d ? d.nDelai : 0 };
  };
  // Une marque dont AUCUN prix n'est lu reste une rangée (ses ventes comptées, tout le reste « — ») : l'anneau la montre aussi.
  const vide = (k) => ({ k, n: 0, ca: 0, nCout: 0, caCouvert: 0, cout: 0, parPaire: null });
  const parK = new Map(M.groupes.map((g) => [g.k, g]));
  const cles = Object.keys(nTous).filter((k) => k !== MARQUE_INCONNUE);
  // Le même ordre et le même nombre de rangées que l'anneau en « Nombre » (src/achats/statsAchats.js `repartirMarques`) :
  // par ventes, puis par nom ; au plus `max` rangées, la marque non renseignée comprise ; le reste est dans « Autres » de l'anneau.
  const groupes = cles.map((k) => ligne(parK.get(k) || vide(k))).sort((p, q) => q.ventes - p.ventes || String(p.nom).localeCompare(String(q.nom), 'fr'));
  const sansN = nTous[MARQUE_INCONNUE] || 0;
  const lignes = groupes.slice(0, Math.max(0, max - (sansN ? 1 : 0)));
  // La marque non renseignée : une rangée à elle (jamais mêlée à une marque), ses ventes et ce qui est su d'elles.
  if (sansN) {
    const sans = V.filter((l) => !kDe(l));
    const S = margesPar(sans.filter(aPrix), () => MARQUE_INCONNUE), T = delaisPar(sans, () => MARQUE_INCONNUE);
    delai[MARQUE_INCONNUE] = T && T.groupes[0];
    lignes.push({ ...ligne((S && S.groupes[0]) || vide(MARQUE_INCONNUE)), nom: '' });
  }
  const autres = groupes.length - (lignes.length - (sansN ? 1 : 0));
  // LA PHRASE : la meilleure marge (coefficient) parmi les marques assez reliées ; sinon celle qui part le plus vite.
  let phrase = null;
  const parCoef = groupes.filter((g) => g.coef != null && g.nCout >= MIN_PHRASE).sort((p, q) => q.coef - p.coef);
  if (parCoef.length >= 2 && parCoef[0].coef > parCoef[1].coef) phrase = { type: 'marge', k: parCoef[0].k, nom: parCoef[0].nom, coef: parCoef[0].coef };
  else {
    const parJours = groupes.filter((g) => g.jours != null && g.nDelai >= MIN_PHRASE).sort((p, q) => p.jours - q.jours);
    if (parJours.length >= 2 && parJours[0].jours < parJours[1].jours) phrase = { type: 'vite', k: parJours[0].k, nom: parJours[0].nom, jours: parJours[0].jours };
  }
  return { n: V.length, nCout: M.nCout, nDelai: D ? D.nDelai : 0, sansMarque: sansN, autres, lignes, phrase };
}
