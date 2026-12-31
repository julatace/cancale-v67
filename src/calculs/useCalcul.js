// L'état du calcul en fond, pour un écran (src/calculs/fond.js).
import React from 'react';
import { etatCalcul, EVT_CALCUL, demanderCalcul } from './fond.js';
export function useCalcul() {
  const [e, setE] = React.useState(etatCalcul);
  React.useEffect(() => { const f = () => setE(etatCalcul()); f(); window.addEventListener(EVT_CALCUL, f); return () => window.removeEventListener(EVT_CALCUL, f); }, []);
  return { etat: e, calcule: e !== 'fini', relancer: demanderCalcul };
}
