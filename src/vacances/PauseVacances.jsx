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
import { load, save, vmrCmd, onCloudReady } from '../App.jsx';
import { Groupe, Rangee, Bouton } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import '../natif/complements.css';
import { CLE_PAUSE, avecVacances, etatPause } from '../pauseVacances.js';

const brut = () => { const b = load(CLE_PAUSE, null); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; };
export function usePauseVacances() {
  const [e, setE] = React.useState(() => etatPause(brut()));
  React.useEffect(() => {
    const f = (ev) => { if (!ev || !ev.detail || ev.detail.k === CLE_PAUSE) setE(etatPause(brut())); };
    window.addEventListener('vrm:save', f);
    const fin = onCloudReady(() => setE(etatPause(brut())));
    return () => { window.removeEventListener('vrm:save', f); fin(); };
  }, []);
  const poser = React.useCallback((on) => {
    const v = avecVacances(brut(), on, Date.now());
    save(CLE_PAUSE, v); setE(etatPause(v));
    try { vmrCmd({ cmd: 'toutArreter', on: on === true }); } catch (_) {}
  }, []);
  return [e, poser];
}

export function InterrupteurVacances() {
  const [e, poser] = usePauseVacances();
  return (
    <Groupe titre={tr('pvac.titre')} pied={tr(e.on ? 'pvac.pied.on' : 'pvac.pied.off')} attrs={{ 'data-pvac': e.on ? (e.vacances ? 'vacances' : 'arret') : 'marche' }}>
      <Rangee titre={tr('pvac.inter')} sousTitre={tr(e.on ? 'pvac.sous.on' : 'pvac.sous.off')}
        interrupteur={{ actif: e.on, onChange: (oui) => poser(oui), attrs: { 'data-pvac-inter': '', 'aria-label': tr('pvac.inter') } }}
        pied={<Pourquoi attrs={{ 'data-pvac-pourquoi': '' }}>{tr('pvac.pourquoi')}</Pourquoi>}/>
    </Groupe>
  );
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
