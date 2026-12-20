// Le verrou du champ de code, côté écran (20 déc., codes-anti-robot). Règle : ./verrouCode.js.
// Rend l'état, recalculé chaque seconde pendant un verrou, et les gestes qui le font évoluer.
import React from 'react';
import { etatVerrou, noterEchec, noterTrop, noterReussite, noterNouveauCode, stockageNavigateur } from './verrouCode.js';

export function useVerrouCode(cle) {
  const [, setTic] = React.useState(0);
  const st = stockageNavigateur();
  const etat = etatVerrou(st, cle, Date.now());
  React.useEffect(() => {
    if (!etat.verrouille) return undefined;
    const t = setInterval(() => setTic((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [etat.verrouille, cle]);
  const rafraichir = () => setTic((n) => n + 1);
  return {
    ...etat,
    echec: () => { const e = noterEchec(st, cle, Date.now()); rafraichir(); return e; },
    trop: (s) => { const e = noterTrop(st, cle, s, Date.now()); rafraichir(); return e; },
    reussite: () => { noterReussite(st, cle); rafraichir(); },
    nouveauCode: () => { const e = noterNouveauCode(st, cle, Date.now()); rafraichir(); return e; },
  };
}
