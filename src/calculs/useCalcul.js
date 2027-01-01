// L'état du calcul en fond, pour un écran (src/calculs/fond.js).
import React from 'react';
import { etatCalcul, EVT_CALCUL, demanderCalcul } from './fond.js';
// (1er janv. 2027) PATIENCE : au plus 2 s d'attente à l'écran. Passé ce temps, « — » et sa raison ; la lecture continue dessous et le chiffre prend la place.
export const PATIENCE_MS = 2000;
export function usePatience(cle = '', ms = PATIENCE_MS) {
  const [finie, setFinie] = React.useState(false);
  React.useEffect(() => { setFinie(false); const t = setTimeout(() => setFinie(true), ms); return () => clearTimeout(t); }, [cle, ms]);
  return !finie;
}
export function useCalcul() {
  const [e, setE] = React.useState(etatCalcul);
  React.useEffect(() => { const f = () => setE(etatCalcul()); f(); window.addEventListener(EVT_CALCUL, f); return () => window.removeEventListener(EVT_CALCUL, f); }, []);
  const [essai, setEssai] = React.useState(0), patience = usePatience(String(essai));
  return { etat: e, calcule: e !== 'fini' && patience, enCours: e !== 'fini', relancer: () => { setEssai((n) => n + 1); demanderCalcul(); } };
}
