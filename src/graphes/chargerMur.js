// ── src/graphes/chargerMur.js — OÙ EST LE MUR DE GRAPHIQUES (27 déc.) : l'app le dit à son chargement (src/App.jsx), la porte le demande.
// Le mur lit l'app (SES réglages, SES dates) : nommé dans la porte, il faisait emporter l'app entière à un module léger comme la facture.
let charger = null;
export function poserMurGraphes(f) { charger = f; }
export const chargerMur = () => (charger ? charger() : Promise.reject(new Error('mur-graphes')));
