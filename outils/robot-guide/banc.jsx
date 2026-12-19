// La page du banc scripts/bancs/robot-guide.cjs (19 déc., app-intelligente) : la VRAIE île (src/natif/Ile.jsx), le VRAI message
// du robot qui guide (src/robot/ileMessage.js) choisi par les VRAIES règles (src/robot/profil.js, guide.js, anomalies.js), sur
// des profils INVENTÉS. Un faux écran derrière (titre + liste) : l'île ne doit rien pousser. ?theme=dark (l'anglais : audit-robot-conseils)
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frGuide from '../../src/i18n/langues/fr/robotGuide.js';
import { poserIcone } from '../../src/natif/index.js';
import { Ile } from '../../src/natif/Ile.jsx';
import { montrerIle } from '../../src/natif/ile.js';
import { profilVendeur } from '../../src/robot/profil.js';
import { candidats, choisir } from '../../src/robot/guide.js';
import { ileDuMessage } from '../../src/robot/ileMessage.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frGuide);
const P = new URLSearchParams(location.search);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
if (P.get('theme') === 'dark') document.documentElement.classList.add('vinted-dark');

window.__reponses = [];
window.__allers = [];
window.addEventListener('vrm:sante-aller', (e) => window.__allers.push(e.detail));
// Le tour du robot, comme dans l'app : le profil, les candidats, UN message, l'île.
window.__tour = ({ faits, entree = null, ecran = 'journee', maintenant = Date.now(), memoire = null }) => {
  const cs = candidats({ profil: profilVendeur(faits, maintenant), anomaliesEntree: entree, maintenant });
  const msg = choisir({ candidats: cs, memoire, ecran, maintenant, calme: true });
  if (!msg) return null;
  montrerIle(ileDuMessage(msg, { surReponse: (x, etat) => window.__reponses.push({ id: x.id, ev: x.evenement, etat }) }));
  return { id: msg.id, sorte: msg.sorte };
};
function Ecran() {
  return (
    <main style={{ padding: '72px 16px 16px', color: 'var(--n-encre)', fontFamily: 'system-ui' }}>
      <h1 data-banc-titre="" style={{ margin: '0 0 12px', fontSize: 28 }}>Aujourd’hui</h1>
      {[1, 2, 3, 4, 5].map((i) => <div key={i} data-banc-ligne={i} style={{ height: 64, borderRadius: 12, background: 'var(--n-carte)', marginBottom: 8 }}/>)}
    </main>);
}
createRoot(document.getElementById('r')).render(<><Ecran/><Ile/><span data-banc-pret=""/></>);
