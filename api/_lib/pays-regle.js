// (22 déc. 2026, international-22dec) Le pays du vendeur, côté serveur : la même règle que src/pays.js (importée, pas
// recopiée). Hors de France, AUCUN rappel URSSAF, aucune échéance URSSAF, aucune ligne URSSAF dans un bilan.
// `main.vrm_pays` = { pays, at, source } (clé synchronisée de la ligne `main`) ; absent ⇒ la France (le défaut de l'app).
import { paysLu, horsFrance } from '../../src/pays.js';

export const CLE_PAYS_MAIN = 'vrm_pays';
export const paysDuMain = (main) => (main && typeof main === 'object' ? paysLu(main[CLE_PAYS_MAIN]) : null) || 'FR';
export const mainHorsFrance = (main) => horsFrance(paysDuMain(main));
