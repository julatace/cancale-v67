// (22 déc., robot-ia) LA MÉMOIRE DU CONSEIL DU JOUR (`vrm_robot_conseil_jour`, synchronisée par SYNC_KEYS) : UN seul tenant
// dans la page, partagé par la rangée du robot (Ma journée), la feuille « Demander au robot » et Paramètres → Le robot.
// `undefined` tant que le nuage n'est pas arrivé : rien n'est dit avant (un autre appareil a peut-être déjà parlé).
import { load, save, isCloudReady, onCloudReady } from '../../App.jsx';
import { LIGNE_CONSEIL_JOUR, normaliserMemoire } from './jour.js';

const abonnes = new Set();
let pret = false;
const lire = () => normaliserMemoire(load(LIGNE_CONSEIL_JOUR, null));
export const memoireJour = () => (pret || isCloudReady() ? lire() : undefined);
export function poserMemoireJour(m) {
  const n = normaliserMemoire(m);
  try { save(LIGNE_CONSEIL_JOUR, n); } catch (_) { /* la copie en page reste */ }
  abonnes.forEach((f) => { try { f(n); } catch (_) {} });
  return n;
}
export function abonnerMemoireJour(f) {
  abonnes.add(f);
  if (!pret && !isCloudReady()) onCloudReady(() => { pret = true; try { f(lire()); } catch (_) {} });
  return () => abonnes.delete(f);
}
