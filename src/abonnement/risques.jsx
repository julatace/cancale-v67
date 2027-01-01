// ════════════════════════════════════════════════════════════════════════════
//  LE RISQUE LIÉ AUX PLATEFORMES, CÔTÉ APP (27 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
//  Julien : « la personne, quand elle prend le paiement, elle accepte bien de prendre les risques ».
//   · `CaseRisques` : la case, JAMAIS précochée, distincte de celle des CGV (paiement : CaseCgv, src/App.jsx) ;
//   · `avecRisques(entetes, ou)` : avant le PREMIER automatisme allumé (Automatismes, automatismes eBay). Déjà acceptée (au paiement
//     ou une autre fois) ⇒ rien ne se voit, true ; sinon la feuille ; « Annuler » ⇒ false, rien n'est allumé. La preuve est rangée
//     par le SERVEUR (`mode=risques`) AVANT que l'automatisme s'allume ; pas enregistrée ⇒ dit, et rien n'est allumé.
//  Le texte vient d'UN fichier, le même que le serveur : api/_lib/risques.js.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, langueCourante } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { RISQUES_VERSION, LIEN_RISQUES, texteRisques } from '../../api/_lib/risques.js';
import { lienCgv } from './lienLegal.js';   // (29 déc., revue abonnement) l'article des risques dans la langue de VRM
import './risques.css';

export function CaseRisques({ coche = false, onChange, className = '' }) {
  return (
    <label className={'vrm-risque ' + className} data-case-risques={coche ? 'cochee' : 'vide'}>
      <input type="checkbox" checked={!!coche} onChange={(e) => onChange(e.target.checked)}/>
      <span>{texteRisques(langueCourante())} <a href={lienCgv(LIEN_RISQUES.slice(LIEN_RISQUES.indexOf('#')))} target="_blank" rel="noopener noreferrer">{tr('risque.lire')}</a></span>
    </label>
  );
}

let _accepte = null;   // { owner, version } : cette page l'a déjà lu — le serveur reste la vérité
const appel = async (entetes, corps) => {
  try {
    const r = await fetch('/api/compte?mode=risques', { method: corps ? 'POST' : 'GET', headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(typeof entetes === 'function' ? entetes() : entetes || {}) }, ...(corps ? { body: JSON.stringify(corps) } : {}) });
    const j = await r.json().catch(() => null);
    return r.ok && j && j.ok === true ? j : { ok: false, message: j && typeof j.message === 'string' ? j.message : '' };
  } catch (_) { return { ok: false, message: '' }; }
};

function FeuilleRisques({ entetes, ou, onFin }) {
  const [coche, setCoche] = React.useState(false);
  const [envoi, setEnvoi] = React.useState(false);
  const [mot, setMot] = React.useState('');
  const accepter = async () => {
    if (!coche || envoi) return;
    setEnvoi(true); setMot('');
    const j = await appel(entetes, { accepte: true, version: RISQUES_VERSION, langue: langueCourante(), ou });
    if (j.ok && j.accepte) { onFin(true); return; }
    setEnvoi(false); setMot(j.message || tr('risque.ko'));
  };
  return (
    <Feuille ouverte onFermer={() => onFin(false)} titre={tr('risque.titre')} attrs={{ 'data-risques-feuille': '' }}
      pied={<div className="vrm-risque-pied">
        <Bouton variante="teinte" large onClick={() => onFin(false)} attrs={{ 'data-risques-non': '' }}>{tr('risque.non')}</Bouton>
        <Bouton variante="plein" large indisponible={!coche} chargement={envoi} onClick={accepter} attrs={{ 'data-risques-oui': '' }}>{tr('risque.oui')}</Bouton>
      </div>}>
      <p className="vrm-risque-note">{tr('risque.note')}</p>
      <CaseRisques coche={coche} onChange={setCoche} className="vrm-risque-cadre"/>
      {mot ? <p className="vrm-risque-note" role="alert" data-risques-ko="">{mot}</p> : null}
    </Feuille>
  );
}

export async function avecRisques(entetes, ou = 'automatisme-app') {
  if (_accepte === RISQUES_VERSION) return true;
  const lu = await appel(entetes, null);
  if (lu.ok && lu.accepte === true && lu.version === RISQUES_VERSION) { _accepte = RISQUES_VERSION; return true; }
  const { createRoot } = await import('react-dom/client');
  return new Promise((rendre) => {
    const hote = document.createElement('div'); document.body.appendChild(hote);
    const racine = createRoot(hote);
    const fin = (ok) => { if (ok) _accepte = RISQUES_VERSION; setTimeout(() => { try { racine.unmount(); } catch (_) {} try { hote.remove(); } catch (_) {} }, 0); rendre(ok === true); };
    racine.render(createPortal(<FeuilleRisques entetes={entetes} ou={ou} onFin={fin}/>, hote));
  });
}
