// (19 déc., app intelligente) La mémoire du robot qui guide (`vrm_robot_guide`, synchronisée par SYNC_KEYS) :
// UN seul tenant dans la page, partagé par le robot (Intelligence.jsx) et Réglages → Le robot. Sans lui, un
// « Tout remettre à zéro » serait réécrit par la copie que le robot gardait en attente.
import { load, save } from '../App.jsx';
import { LIGNE_GUIDE, normaliserGuide } from './guide.js';

let memoire = null, sale = false;
const abonnes = new Set();
export const lireMemoire = () => normaliserGuide(load(LIGNE_GUIDE, null));
// Pas de changement en attente : la mémoire relue (un autre appareil a pu répondre).
export const memo = () => { if (!sale || !memoire) memoire = lireMemoire(); return memoire; };
export const vider = () => { if (!sale || !memoire) return; sale = false; try { save(LIGNE_GUIDE, memoire); } catch (_) {} };
export const poserMemo = (m, tout = false) => { memoire = normaliserGuide(m); sale = true; if (tout) vider(); abonnes.forEach((f) => { try { f(memoire); } catch (_) {} }); };
export const abonnerMemoire = (f) => { abonnes.add(f); return () => abonnes.delete(f); };
