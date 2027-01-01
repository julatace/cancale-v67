// ── src/ventes/lotsVentes.js — LES LOTS LUS, PUBLIÉS POUR LA LISTE DES VENTES (1er janv. 2027) ────────────────────────────────
// « Terminées », « Annulées » et « Toutes » (src/ecrans/VentesToutes.jsx) montraient « Lot 2 articles » et la photo du seul premier : les lots
// sont lus par Comptabilite (`lotPourVue`, par n° de transaction). Elle les publie ici ; la liste prend CELUI de sa vente, par ce n°.
import React from 'react';
const VIDE = Object.freeze({});
let courant = VIDE;
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
export const lotsParTransaction = (ventes, lotDe) => {
  const m = {};
  for (const o of ventes || []) { if (!o || o.transaction_id == null) continue; const l = lotDe(o); if (l && l.articles && l.articles.length > 1) m[String(o.transaction_id)] = { n: l.n, lu: true, nums: l.nums || [], articles: l.articles.map((a) => ({ item: a.item, titre: a.titre, taille: a.taille, num: a.num, photo: a.photo })) }; }
  return m;
};
export function usePublierLots(x) {
  const s = x ? JSON.stringify(x) : '';
  React.useEffect(() => { if (!s) return undefined; courant = x; prevenir(); return () => { if (courant === x) { courant = VIDE; prevenir(); } }; }, [s]);   // eslint-disable-line react-hooks/exhaustive-deps
}
export const useLotsVentes = () => React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => courant, () => courant);
