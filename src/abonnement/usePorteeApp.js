// (24 déc. 2026) La portée de l'app (complete · apercu · extension · ebay) lue sur la réponse du serveur, retenue sur l'appareil
// pour ce compte (la prochaine ouverture ne montre jamais un écran fermé une fraction de seconde). Règle : ./porteApp.js.
import React from 'react';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { cleVue } from './voirComme.js';
import { porteeAppLue, porteeDeLaReponse, retenirPortee } from './porteApp.js';

// (29 déc., revue compte) Seule la VALEUR dérivée est gardée (un mot) : une publication qui ne la change pas ne redessine pas
// la racine de l'app (React saute un état identique). Chaque publication est retenue pour ce compte, comme avant.
export function usePorteeApp(uidBrut) {
  const uid = uidBrut ? cleVue(uidBrut) : uidBrut;   // (31 déc.) « Voir comme » : la portée retenue du propriétaire n'est pas la sienne, et l'inverse
  const [portee, setPortee] = React.useState(() => porteeAppLue(abonnementPublie(), uid));
  React.useEffect(() => {
    const suivre = (x) => { const lue = porteeDeLaReponse(x); if (lue && uid) retenirPortee(uid, lue); setPortee(porteeAppLue(x, uid)); };
    suivre(abonnementPublie());
    return suivreAbonnement(suivre);
  }, [uid]);
  return portee;
}
