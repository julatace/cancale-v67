// ── src/ventes/periodeVue.js — LA PÉRIODE CHOISIE DE « TERMINÉES » (31 déc., lot v19-ventes) ────────────────────────────────
// Posée dans la ligne du haut de Ventes (src/natif/ecrans/Ventes.jsx) ou à côté des chiffres (ordinateur), lue par la liste
// (src/ecrans/VentesToutes.jsx) : UN choix, gardé le temps de la visite ; « Tout » à l'ouverture (jamais une liste réduite sans l'avoir demandé).
import React from 'react';
import { periodeTerminees } from './bandeTerminees.js';
let courante = 'tout';
const abonnes = new Set();
export function choisirPeriode(p) { const v = periodeTerminees(p); if (v === courante) return; courante = v; for (const f of [...abonnes]) f(); }
export const usePeriodeVue = () => React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => courante, () => courante);
