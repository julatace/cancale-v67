// LA RELANCE DES CALCULS (24 déc. 2026, lot passage-1999) : un compteur. La porte de l'app (`PorteAbonnement`, App.jsx) le met
// dans la clé de l'app : le monter remonte l'app entière — chaque mémo, chaque total, chaque publication se refait depuis les
// données, comme au changement de plan (`signaturePlan`). Appelé dans le même tour que la publication de l'abonnement : un seul
// remontage (React regroupe les deux changements).
let _gen = 0;
const _ecoutes = new Set();
export const generationCalculs = () => _gen;
export function relancerCalculs() { _gen += 1; for (const f of [..._ecoutes]) { try { f(_gen); } catch (_) {} } return _gen; }
export function suivreGeneration(f) { _ecoutes.add(f); return () => _ecoutes.delete(f); }
