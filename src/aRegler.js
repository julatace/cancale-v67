// ── src/aRegler.js — « N choses à régler » : UN propriétaire (12 déc., une-verite) ─────────────────────────────────────────
// Avant : trois écrans comptaient chacun « ce qui est à régler » à leur façon (Aide 1, « Tout va bien ? » 2 ou 3, Aujourd'hui 1).
// Le propriétaire est « Tout va bien ? » (src/ToutVaBien.jsx : `pointsEcran` + les gestes des sondes) : il PUBLIE son nombre ici ;
// la rangée d'Aide (src/parametres/AlerteParametres.jsx) le LIT, jamais recalculé. Pas encore publié (ou plus vieux que 24 h, ou
// d'un autre compte VRM) ⇒ `null` : la rangée dit « À vérifier », jamais un nombre deviné (§5 : pas su ≠ 0).
// Aujourd'hui compte autre chose — ses ALERTES (cartes) — et le dit avec un autre mot (« 1 alerte »).
import React from 'react';

const CLE = 'vrm_a_regler';
const VALIDE_MS = 24 * 3600000;
const abonnes = new Set();
const proprio = () => { try { return localStorage.getItem('vrm_local_owner') || ''; } catch (_) { return ''; } };

export function lireARegler(maintenant = Date.now()) {
  try {
    const m = JSON.parse(localStorage.getItem(CLE) || 'null');
    if (!m || m.o !== proprio() || !Number.isFinite(m.n) || m.n < 0 || !(maintenant - Number(m.at) < VALIDE_MS)) return null;
    return { n: m.n, at: Number(m.at) };
  } catch (_) { return null; }
}

export function publierARegler(n, maintenant = Date.now()) {
  // (31 déc., v20) `null` = « Tout va bien ? » n'a pas pu lire : le nombre d'avant ne vaut plus, la case dit « — », jamais « 0 ».
  if (n === null) { try { if (localStorage.getItem(CLE) != null) { localStorage.removeItem(CLE); for (const f of abonnes) { try { f(); } catch (_) {} } } } catch (_) {} return; }
  if (!Number.isFinite(n) || n < 0) return;
  try {
    const avant = lireARegler(maintenant);
    localStorage.setItem(CLE, JSON.stringify({ o: proprio(), n, at: maintenant }));
    if (!avant || avant.n !== n) for (const f of abonnes) { try { f(); } catch (_) {} }
  } catch (_) {}
}

export function useARegler() {
  const [v, setV] = React.useState(() => lireARegler());
  React.useEffect(() => { const f = () => setV(lireARegler()); abonnes.add(f); f(); return () => { abonnes.delete(f); }; }, []);
  return v;
}

// Posé dans le rendu de « Tout va bien ? » : publie le nombre qu'il AFFICHE (le même, une source).
export function PublierARegler({ n }) {
  React.useEffect(() => { publierARegler(n); }, [n]);
  return null;
}
