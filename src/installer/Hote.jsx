// L'hôte du tuto « VRM sur l'écran d'accueil » (17 déc.) : quelques octets dans la page qui l'accueille (« Premiers pas »,
// Paramètres → Aide) ; la feuille et ses dessins (TutoInstaller.jsx + CSS) ne se chargent qu'au premier toucher.
// Rien ne s'ouvre seul : `ouvrirTutoInstaller()` (un toucher, ou UNE fois à l'inscription sur iPhone Safari —
// `tutoAOffrirInscription`, src/installer/tuto.js) ouvre la feuille.
import React from 'react';

const TutoInstaller = React.lazy(() => import('./TutoInstaller.jsx'));
const EV = 'vrm:tuto-installer';
export const ouvrirTutoInstaller = () => { try { window.dispatchEvent(new Event(EV)); } catch (_) {} };

// Plusieurs pages peuvent poser un hôte en même temps (le parcours et sa page Extension, Premiers pas…) : SEUL le dernier
// monté ouvre la feuille (jamais deux feuilles l'une sur l'autre).
const PILE = [];
export function HoteTutoInstaller() {
  const [ouverte, setOuverte] = React.useState(false);
  const [monte, setMonte] = React.useState(false);
  const moi = React.useRef({});
  React.useEffect(() => {
    const id = moi.current;
    PILE.push(id);
    const f = () => { if (PILE[PILE.length - 1] !== id) return; setMonte(true); setOuverte(true); };
    window.addEventListener(EV, f);
    return () => { window.removeEventListener(EV, f); const i = PILE.indexOf(id); if (i >= 0) PILE.splice(i, 1); };
  }, []);
  if (!monte) return null;
  return <React.Suspense fallback={null}><TutoInstaller ouverte={ouverte} onFermer={() => setOuverte(false)}/></React.Suspense>;
}
