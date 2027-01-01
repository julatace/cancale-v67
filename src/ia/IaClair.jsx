// ── L'IA, DITE PARTOUT PAREIL (27 déc., Julien : « on ne sait pas trop ce que l'IA fait… il faut qu'on soit au courant de tout ») ──
// La bande posée partout où l'IA écrit : elle ENVOIE seule ou PROPOSE, ce qu'elle fait, ce qu'elle ne fera jamais, QUELLE IA et ce qui est
// utilisé ce mois-ci ; le reste sous « Pourquoi ? ». Et la flèche qui refait CE texte seul. Règles : ./iaClair.js ; l'extension porte les mêmes
// (vrm-ui.js `iaClair`). Rien n'est deviné : pas encore lu ⇒ dit tel quel.
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { Glyphe, Pourquoi } from '../natif/index.js';
import { etatModele, chromePermisIci } from '../iaNavigateur.js';
import { etatEnLigneMemo } from '../publier/moteurIA.js';
import { iaHorsOffre } from '../abonnement/IaHorsOffre.jsx';
import { modeIa, moteurIa, LIEUX_IA } from './iaClair.js';
import './iaClair.css';

// Le moteur de CET endroit : { k, u, t } (iaClair.js). `{ k: 'passu' }` pendant la lecture ; la place ne bouge pas à l'arrivée.
export function useMoteurIa(lieu) {
  const [m, setM] = React.useState({ k: lieu === 'absence' ? 'sans' : 'passu', u: null, t: null });
  React.useEffect(() => {
    let vif = true; if (lieu === 'absence') return undefined;
    const porte = LIEUX_IA[lieu] && LIEUX_IA[lieu].compte === 'annonces' ? () => true : undefined;   // 9,99 € : Chrome sert aux annonces comptées
    Promise.all([chromePermisIci() ? etatModele({ langue: langueCourante(), ...(porte ? { porte } : {}) }).catch(() => 'absente') : 'absente', etatEnLigneMemo().catch(() => null)])
      .then(([chrome, etat]) => { if (vif) setM(moteurIa({ lieu, chrome, etat, hors: iaHorsOffre() && !(etat && etat.offertes) })); });
    return () => { vif = false; };
  }, [lieu]);
  return m;
}
export const moteurDit = (m) => (m ? tr('iaC.moteur.' + m.k, { u: m.u, t: m.t }) : '');

// `sobre` (1er janv. 2027, « tout pu la merde ici ») : dans une petite carte, quelle IA et combien ; ce qu'elle fait et ne fait jamais, sous « Pourquoi ? ».
// `actif` / `essai` / `seul` : l'état LU (modeIa) ; `sans="fera"` : l'écran le dit déjà juste au-dessus ; `moteur` : déjà connu de l'écran.
export function IaClair({ lieu, actif = null, essai = false, seul = null, sans = '', moteur = null, pqPlus = '', sobre = false }) {
  const lu = useMoteurIa(lieu), m = moteur || lu, mode = modeIa(lieu, { actif, essai, seule: seul });
  return (
    <div className="iac" data-iac={lieu} data-iac-mode={mode} data-iac-moteur={m.k}>
      {sobre ? <small className="iac-sobre">{moteurDit(m)}</small> : <div className="iac-l">
        <em className="iac-m" data-m={mode}>{tr('iaC.mode.' + mode)}</em>
        {sans === 'fera' ? null : <b><Glyphe nom="spark" taille={15}/>{tr('iaC.l.' + lieu + '.fera')}</b>}
        <span>{tr('iaC.l.' + lieu + '.jamais')}</span>
        <small>{moteurDit(m)}</small>
      </div>}
      <Pourquoi attrs={{ 'data-iac-pourquoi': lieu }}>{[...(sobre ? [tr('iaC.l.' + lieu + '.fera'), tr('iaC.l.' + lieu + '.jamais')] : []), tr('iaC.l.' + lieu + '.pq'), pqPlus].filter(Boolean).join(' ')}</Pourquoi>
    </div>
  );
}

// « Refaire ce texte » : une flèche, 44 px, nommée ; pendant l'écriture elle le dit (aria-busy), jamais deux demandes à la fois.
export function RefaireIa({ onRefaire, enVol = false, attrs = null }) {
  const nom = tr(enVol ? 'iaC.refaire.vol' : 'iaC.refaire');
  return (
    <button type="button" className="iac-r" title={nom} aria-label={nom} disabled={enVol} aria-busy={enVol || undefined} data-vol={enVol ? '' : undefined} onClick={onRefaire} {...(attrs || {})}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>
    </button>
  );
}
export default IaClair;
