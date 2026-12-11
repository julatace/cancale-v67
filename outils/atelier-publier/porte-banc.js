// La porte `peutAgir` du banc scripts/bancs/atelier-publier.cjs (9 déc.) : le verdict de CHAQUE compte est posé par le banc
// (`window.__porte = { 'vinted:111': true, ... }`) — la règle elle-même est vérifiée par scripts/audit-agir-si-connecte.cjs.
// Un compte absent de la carte ⇒ le verdict « l'extension n'a pas ce compte dans un onglet » (eBay : « jeton absent »).
import React from 'react';

const abonnes = new Set();
export function poserFaitsAgir() { for (const f of abonnes) { try { f(); } catch (_) {} } }
export function faitsAgir() { return window.__faits || { noms: {} }; }
export function useFaitsAgir() {
  const [, set] = React.useState(0);
  React.useEffect(() => { const f = () => set((x) => x + 1); abonnes.add(f); return () => abonnes.delete(f); }, []);
  return window.__faits || { noms: {} };
}
export function agirMaintenant(site, compte) {
  const p = window.__porte || {};
  if (p[site + ':' + compte]) return { ok: true, voie: site === 'ebay' ? 'api' : 'ici', par: null };
  const raison = site === 'ebay' ? 'ebay-jeton' : 'ici-absente';
  return { ok: false, lecture: true, raison, cle: 'agir.raison.' + raison, vars: { compte: String(compte), site }, geste: null };
}
