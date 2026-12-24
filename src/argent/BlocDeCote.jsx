// ═══════════════════════════════════════════════════════════════════════════
// « MIS DE CÔTÉ » SUR LA FICHE D'UN N° (24 déc. 2026, lot constats-decisions — proposition 183, validée par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Un article présent mais PAS À VENDRE (défaut, à réparer, retour abîmé) : posé par SON toucher, par le N° de la fiche (une
// identité, §5), dans `vrm_de_cote` (synchronisé). Annonces le sort de « dorment » et des taux de vente, et compte sa valeur
// À PART (src/argent/constatsDecisions.js `stockConstats`). Un toucher sur la puce allumée la retire. Rien n'est posé tout seul.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Puce } from '../natif/index.js';
import { cleNum } from '../App.jsx';
import { CLE_DE_COTE, MOTIFS_DE_COTE, deCoteDuNumero, poserDeCote } from './constatsDecisions.js';

export default function BlocDeCote({ num, load, save }) {
  const [reg, setReg] = React.useState(() => (load ? load(CLE_DE_COTE, {}) || {} : {}));
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.k === CLE_DE_COTE) setReg(load(CLE_DE_COTE, {}) || {}); };
    window.addEventListener('vrm:save', f);
    return () => window.removeEventListener('vrm:save', f);
  }, [load]);
  const actuel = deCoteDuNumero(reg, num, cleNum);
  const poser = (m) => { const n = poserDeCote(load ? load(CLE_DE_COTE, {}) || {} : reg, num, actuel === m ? '' : m, cleNum); setReg(n); if (save) save(CLE_DE_COTE, n); };
  return (
    <Groupe titre={tr('argcd.dc.fiche')} pied={actuel ? tr('argcd.dc.fichePied') : ''} attrs={{ 'data-de-cote': actuel || '' }}>
      <div className="snk-tags" role="group" aria-label={tr('argcd.dc.fiche')}>
        {MOTIFS_DE_COTE.map((m) => <Puce key={m} presse={actuel === m} actif={actuel === m} onClick={() => poser(m)} attrs={{ 'data-de-cote-motif': m }}>{tr('argcd.dc.motif.' + m)}</Puce>)}
      </div>
    </Groupe>
  );
}
