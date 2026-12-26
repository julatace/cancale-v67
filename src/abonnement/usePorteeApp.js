// (24 déc. 2026) La portée de l'app (complete · apercu · extension · ebay) lue sur la réponse du serveur, retenue sur l'appareil
// pour ce compte (la prochaine ouverture ne montre jamais un écran fermé une fraction de seconde). Règle : ./porteApp.js.
import React from 'react';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { porteeAppLue, porteeDeLaReponse, retenirPortee } from './porteApp.js';

export function usePorteeApp(uid) {
  const [x, setX] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setX), []);
  const portee = porteeAppLue(x, uid);
  React.useEffect(() => { const lue = porteeDeLaReponse(x); if (lue && uid) retenirPortee(uid, lue); }, [x, uid]);
  return portee;
}
