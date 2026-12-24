// La page du banc scripts/bancs/robot-ia.cjs (22 déc., robot-ia) : la VRAIE zone du robot et la VRAIE feuille « Demander au
// robot », sur des données INVENTÉES posées par le banc (window.__local, __chiffres, __semaine). ?theme=dark · ?lundi=1
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frRobot from '../../src/i18n/langues/fr/robotIA.js';
import { poserIcone } from '../../src/natif/index.js';
import '../../src/natif/jetons.css';
import ZoneRobot from '../../src/robot/assistant/ZoneRobot.jsx';
import DemanderRobot from '../../src/robot/assistant/DemanderRobot.jsx';
import { robotDit, brancherJournal } from '../../src/robot/ia/robotDit.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frRobot);
const P = new URLSearchParams(location.search);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const sombre = P.get('theme') === 'dark';
document.documentElement.setAttribute('data-theme', sombre ? 'dark' : 'light');
if (sombre) document.documentElement.classList.add('vinted-dark');
window.__allers = [];
window.addEventListener('vrm:aller', (e) => window.__allers.push(e.detail));
const boite = {};
brancherJournal({ uid: () => 'compte-banc', stockage: { lire: (k) => boite[k] || null, ecrire: (k, v) => { boite[k] = v; } }, notifier: () => {}, signature: () => 'Robot VRM' });
robotDit({ type: 'negociation', texte: 'Je négocie avec un acheteur sur ta veste : 54 €, mon minimum', conversation: 'c1', gravite: 'geste' });
robotDit({ type: 'annonce', texte: '3 annonces prêtes, 1 question pour toi', gravite: 'geste' });

function Banc() {
  const [ouvert, setOuvert] = React.useState(false);
  React.useEffect(() => { const f = () => setOuvert(true); window.addEventListener('vrm:robot-demander', f); return () => window.removeEventListener('vrm:robot-demander', f); }, []);
  return (
    <main style={{ padding: '24px 16px', maxWidth: 720, margin: '0 auto', color: 'var(--n-encre)', fontFamily: 'system-ui' }}>
      <h1 style={{ margin: '0 0 12px', fontSize: 28 }}>Aujourd’hui</h1>
      {[1, 2].map((i) => <div key={i} data-banc-ligne={i} style={{ height: 64, borderRadius: 12, background: 'var(--n-carte)', marginBottom: 8 }}/>)}
      <ZoneRobot/>
      {ouvert ? <DemanderRobot ouverte onFermer={() => setOuvert(false)}/> : null}
      <span data-banc-pret=""/>
    </main>);
}
window.__monter = () => createRoot(document.getElementById('r')).render(<Banc/>);
