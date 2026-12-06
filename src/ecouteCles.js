// ════════════════════════════════════════════════════════════════════════════
//  (30 nov., lot S2a de docs/passation/2026-11-30-structure-donnees.md) UNE écoute de `vrm:save`, distribuée PAR CLÉ.
//
//  Mesuré : 93 écouteurs `vrm:save` dans le code, dont beaucoup posés par des crochets montés plusieurs fois
//  (`useLigneSynchro` : une écoute par composant qui le lit). Chaque sauvegarde (des dizaines à l'ouverture) les appelait
//  TOUS, chacun pour vérifier « est-ce ma clé ? ». Ici : un seul écouteur sur la fenêtre, une table clé → abonnés ; une
//  sauvegarde n'appelle que les abonnés de SA clé (dans l'ordre où ils se sont abonnés). Le détail de l'évènement est
//  transmis tel quel (`e.detail.k`, `inchange`, `distant`).
//  Un écouteur qui réagit à TOUTE sauvegarde (sans clé) reste un `addEventListener` ordinaire.
// ════════════════════════════════════════════════════════════════════════════
const _par = new Map();   // clé → Set(fn)
let _pose = false;
const stats = { evenements: 0, appels: 0 };

const poser = () => {
  if (_pose || typeof window === 'undefined') return;
  _pose = true;
  window.addEventListener('vrm:save', (e) => {
    stats.evenements++;
    const k = e && e.detail && e.detail.k;
    const s = k != null ? _par.get(String(k)) : null;
    if (!s || !s.size) return;
    for (const fn of [...s]) { stats.appels++; try { fn(e); } catch (_) {} }
  });
};

// `cles` : une clé ou une liste ; `fn(e)` appelée à chaque sauvegarde d'une de ces clés. Rend de quoi se désabonner.
export function ecouterSauvegarde(cles, fn) {
  poser();
  const L = (Array.isArray(cles) ? cles : [cles]).filter((k) => k != null).map(String);
  for (const k of L) { let s = _par.get(k); if (!s) { s = new Set(); _par.set(k, s); } s.add(fn); }
  return () => { for (const k of L) { const s = _par.get(k); if (s) { s.delete(fn); if (!s.size) _par.delete(k); } } };
}

export const statsEcouteCles = () => ({ ...stats, cles: _par.size, abonnes: [..._par.values()].reduce((n, s) => n + s.size, 0) });
try { if (typeof window !== 'undefined') window.__vrmEcouteCles = { stats: statsEcouteCles }; } catch (_) {}
