// (21 déc., landing-seo) LE BANDEAU DE CONSENTEMENT DE LA MESURE DES PARCOURS — demandé SEULEMENT quand une mesure est
// configurée (src/accueil/mesureParcours.js). « Refuser » et « Accepter » ont le même poids (CNIL) ; sans choix, rien ne
// tourne. Le pied de page rouvre le choix (`vrm-mesure-choisir`). Aucune couleur d'accent : deux touches neutres.
import React from 'react';
import { tr } from '../i18n/index.js';
import { choixMesure, poserChoixMesure, demarrerMesure, pagePubliqueMesurable, mesureChargee } from './mesureParcours.js';

export default function ConsentementMesure() {
  const [ouvert, setOuvert] = React.useState(() => pagePubliqueMesurable() && choixMesure() == null);
  React.useEffect(() => { demarrerMesure(); }, []);
  React.useEffect(() => {
    const rouvrir = () => setOuvert(true);
    window.addEventListener('vrm-mesure-choisir', rouvrir);
    return () => window.removeEventListener('vrm-mesure-choisir', rouvrir);
  }, []);
  if (!ouvert) return null;
  // Un refus APRÈS un accord : le script déjà chargé s'arrête par un rechargement de la page (rien ne le redémarre).
  const choisir = (c) => () => { const tournait = mesureChargee(); poserChoixMesure(c); setOuvert(false); if (c === 'non' && tournait) window.location.reload(); };
  return (
    <div className="av-mesure" role="dialog" aria-live="polite" aria-label={tr('accueil.mesure.gerer')} data-mesure-bandeau="">
      <p>{tr('accueil.mesure.texte')}</p>
      <div className="av-mesure-actions">
        <button type="button" className="av-btn av-btn-exemple" data-mesure="non" onClick={choisir('non')}>{tr('accueil.mesure.refuser')}</button>
        <button type="button" className="av-btn av-btn-exemple" data-mesure="oui" onClick={choisir('oui')}>{tr('accueil.mesure.accepter')}</button>
      </div>
    </div>
  );
}
