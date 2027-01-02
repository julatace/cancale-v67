// ── src/ventes/retoursSuivisSites.js — LES RETOURS eBay SUIVIS, UNE SOURCE POUR LE CHIFFRE ET LA LISTE (1er janv. 2027) ─────────
// Dans Commandes, la case « Retours » disait 0 au-dessus de deux retours : la case comptait les ventes dont l'ÉTAT LU dit « retour »
// (une commande eBay ne le dit pas), le bloc montrait les retours lus chez eBay. Les cartes publient ici ce qu'elles suivent
// (`retoursEnCours`, src/retoursStock.js) ; la liste des ventes y range la commande (par SON n°, jamais un titre) et compte pareil.
//   `undefined` : personne ne publie (l'écran n'a pas ce bloc) · `{ su: false }` : pas lu, ou pas su ⇒ « — », jamais 0 · `{ su: true, rangs }`.
import React from 'react';
let courant;
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
const sig = (x) => (x ? (x.enCours ? 'l' : x.su ? '1|' + x.rangs.map((r) => r.cle + ':' + r.id).join('|') : '0') : '');
export const retoursSuivisDe = (res, ebayLu) => (res && res.etat === 'lu' && Array.isArray(ebayLu)
  ? { su: true, rangs: [...res.lignes, ...res.remises].filter((l) => l.plateforme === 'ebay').map((l) => ({ cle: String(l.cle), id: String(l.orderId || ''), site: 'ebay' })) }
  : { su: false, rangs: [], enCours: ebayLu === undefined || !!(res && res.etat === 'encours') });   // (2 janv. 2027) `enCours` : pas encore répondu (≠ refusé)
export function usePublierRetoursSuivis(x) {
  const s = sig(x);
  React.useEffect(() => { if (!s) return undefined; courant = x; prevenir(); return () => { if (courant === x) { courant = undefined; prevenir(); } }; }, [s]);   // eslint-disable-line react-hooks/exhaustive-deps
}
export const useRetoursSuivis = () => React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => courant, () => courant);

// Le nombre de la case « Retours » = ce que l'écran montre : les cartes (`rangs`, déjà filtrées comme elles), puis les ventes de la case
// qu'aucune carte ne montre. `null` = pas su : un « 0 » ne se dit que si tout est lu.
export function nombreRetours(ventes, suivis, garder = () => true) {
  const L = ventes || [];
  if (!suivis) return L.length;
  const rangs = suivis.rangs.filter(garder), couvertes = new Set(rangs.map((r) => r.site + ':' + r.id));
  const n = rangs.length + L.filter((l) => !couvertes.has(l.site + ':' + l.id)).length;
  return n || suivis.su ? n : null;
}
