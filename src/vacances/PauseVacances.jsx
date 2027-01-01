// ═══════════════════════════════════════════════════════════════════════════
// MODE VACANCES — « TOUT EN PAUSE » (22 déc. 2026, lot bilan-vacances) — LA FORME
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/pauseVacances.js (pure). Deux pièces :
//   · `InterrupteurVacances` : la rangée en tête de Réglages → Mode vacances ; un toucher pose, un toucher lève ;
//     aucune confirmation (rien d'irréversible : rien n'est supprimé ni masqué, reprendre rend ce qui était) ;
//   · `BandeauVacances` : UNE ligne en haut de chaque écran tant que tout est en pause, avec « Reprendre » (un toucher).
// L'écriture : `save('vinted_discretion', …)` (réglage synchronisé, le même que « Tout arrêter ») et la commande
// `toutArreter` à l'extension de ce navigateur (elle s'applique aussi seule, par la ligne synchronisée).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useArretTout } from '../useArretTout.jsx';
import { Bouton } from '../natif/index.js';
import { PorteArret } from '../PorteArret.jsx';
import '../natif/complements.css';

// (1er janv. 2027) L'état COMMUN (src/arretTout.js) : un arrêt posé depuis l'extension ou une autre porte se lit ici aussi.
export function usePauseVacances() {
  const [e, poserTout] = useArretTout();
  const poser = React.useCallback((on) => { poserTout(on === true, { vacances: on === true }); }, [poserTout]);
  return [e, poser];
}

// Mode vacances : LA porte commune ; ici l'arrêt porte son motif (« vacances »), levé avec lui. `second` : l'écran a déjà SON bouton
// plein (« Je suis rentré », qui lève aussi l'arrêt) — un seul par écran (§7).
export function InterrupteurVacances({ second = false } = {}) {
  const [e] = usePauseVacances();
  return <div data-pvac={e.on ? (e.vacances ? 'vacances' : 'arret') : 'marche'}><PorteArret porte="vacances" vacances attrsBouton={{ 'data-pvac-inter': '', ...(second ? { variante: 'secondaire' } : {}) }}/></div>;
}

export function BandeauVacances({ cache = false }) {
  const [e, poser] = usePauseVacances();
  if (!e.on || cache) return null;
  return (
    <div className="vrm-pvac-ligne" role="status" data-pvac-ligne={e.vacances ? 'vacances' : 'arret'}>
      <span className="vrm-pvac-texte">{tr(e.vacances ? 'pvac.ligne.vacances' : 'pvac.ligne.arret')}</span>
      <Bouton variante="teinte" taille="compact" onClick={() => poser(false)} attrs={{ 'data-pvac-reprendre': '' }}>{tr('pvac.reprendre')}</Bouton>
    </div>
  );
}
export default BandeauVacances;
