// La page du banc scripts/bancs/suivi-outil.cjs (7 déc., ext. 5.573 `outilsuivi`) : le VRAI composant SuiviOutil
// (src/kops/SuiviOutil.jsx) et la VRAIE règle (src/outilSuivi.js) nourris par des lignes de suivi INVENTÉES, posées pas à
// pas par le banc (`window.__poser({ suivi, resume, liens })`) comme l'extension les range. ?theme=light|dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import frOutils from '../../src/i18n/langues/fr/outils.js';
import { poserIcone, Groupe } from '../../src/natif/index.js';
import { SuiviOutil } from '../../src/kops/SuiviOutil.jsx';
import { OUTILS, suiviDeLignes } from '../../src/outilSuivi.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frClarte); ajouterSourceApp(frOutils);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icone={name}>{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'light' ? 'light' : 'dark');
const code = P.get('outil') === 't3' ? 't3' : 't2';
const outil = OUTILS.find((o) => o.code === code);

function Banc() {
  const [d, setD] = React.useState({ lignes: undefined, resume: undefined, liens: undefined });
  React.useEffect(() => { window.__poser = (x) => setD((a) => ({ ...a, ...x })); window.__pret = true; }, []);
  const suivi = suiviDeLignes(d.lignes);
  return <div data-banc-suivi="">
    <SuiviOutil outil={outil} suivi={suivi} resume={d.resume} liens={d.liens} Icon={Icon} maintenant={Date.now()}/>
    {suivi === undefined ? <Groupe titre="banc"><p data-banc-rien="">—</p></Groupe> : null}
  </div>;
}
createRoot(document.getElementById('r')).render(<Banc/>);
