// L'hôte du tuto « VRM sur l'écran d'accueil » (17 déc.) : quelques octets dans la page qui l'accueille (« Premiers pas »,
// Paramètres → Aide) ; la feuille et ses dessins (TutoInstaller.jsx + CSS) ne se chargent qu'au premier toucher.
// Rien ne s'ouvre seul : seul `ouvrirTutoInstaller()` (un toucher) ouvre la feuille.
import React from 'react';

const TutoInstaller = React.lazy(() => import('./TutoInstaller.jsx'));
const EV = 'vrm:tuto-installer';
export const ouvrirTutoInstaller = () => { try { window.dispatchEvent(new Event(EV)); } catch (_) {} };

export function HoteTutoInstaller() {
  const [ouverte, setOuverte] = React.useState(false);
  const [monte, setMonte] = React.useState(false);
  React.useEffect(() => {
    const f = () => { setMonte(true); setOuverte(true); };
    window.addEventListener(EV, f);
    return () => window.removeEventListener(EV, f);
  }, []);
  if (!monte) return null;
  return <React.Suspense fallback={null}><TutoInstaller ouverte={ouverte} onFermer={() => setOuverte(false)}/></React.Suspense>;
}
