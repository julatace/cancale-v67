// ── « PRÉPARER MES PHOTOS », D'UN GESTE DEPUIS PARTOUT (30 nov., lot marque-lue) ──────────────────────────────────────
// Julien : « mets un plus en plein milieu en bas dans VRM, même sur téléphone, comme ça on peut préparer les photos et prendre
// les photos directement dans l'application ». Le « + » de la barre du bas (téléphone), l'entrée en tête de la barre latérale
// (ordinateur) et la tuile du Menu émettent `vrm:preparer-photos` (src/enAttente/preparer.js) ; cette feuille — la même que
// « Nouvel article » du dossier En attente (`Creer`, en mode `global`) — s'ouvre au-dessus de l'écran courant.
// Chargée à la demande (le premier toucher), rien n'est lu avant.
import React from 'react';
import { Creer } from './EnAttente.jsx';

export default function PreparerPhotos({ ouverte, onFermer, appareil = false, fichiers = null }) {
  const [M, setM] = React.useState(null);
  React.useEffect(() => { let vivant = true; import('../App.jsx').then((m) => { if (vivant) setM(m); }); return () => { vivant = false; }; }, []);
  if (!M) return null;
  return <Creer M={M} ouverte={ouverte} onFermer={onFermer} global appareil={appareil} fichiers={fichiers} onCree={() => {}}/>;
}
