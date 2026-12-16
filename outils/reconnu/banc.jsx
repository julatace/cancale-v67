// La page du banc scripts/bancs/reconnu-ile.cjs (14 déc., filigrane-dossiers) : la VRAIE île (src/natif/Ile.jsx), la VRAIE annonce
// « Reconnu par VRM » (src/reconnu/annoncer.js) et la vraie courte explication (src/reconnu/Explication.jsx), sur une base INVENTÉE
// (`window.__store`, load/save comme l'app). Un faux écran derrière (titre + liste) : l'île ne doit RIEN pousser.
// ?theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frATV from '../../src/i18n/langues/fr/atelierVente.js';
import frAP from '../../src/i18n/langues/fr/avantPublier.js';
import { poserIcone } from '../../src/natif/index.js';
import { Ile } from '../../src/natif/Ile.jsx';
import { annoncerReconnus } from '../../src/reconnu/annoncer.js';
import { EVT_ATELIER_VENTE } from '../../src/atelier/ouvrir.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frATV); ajouterSourceApp(frAP);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');

window.__store = {};
// Une photo INVENTÉE (une forme claire sur un dégradé), comme une couverture du studio.
window.__photo = (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 96; const g = c.getContext('2d'); const d = g.createLinearGradient(0, 0, 96, 96); d.addColorStop(0, 'hsl(210,30%,78%)'); d.addColorStop(1, 'hsl(210,25%,52%)'); g.fillStyle = d; g.fillRect(0, 0, 96, 96);
  g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.ellipse(48, 56, 30, 14, -0.2, 0, 6.3); g.fill(); return c.toDataURL('image/jpeg', 0.85); })();
window.__ecrits = [];
const M = {
  load: (k, d) => (k in window.__store ? JSON.parse(JSON.stringify(window.__store[k])) : d),
  save: (k, v) => { window.__store[k] = JSON.parse(JSON.stringify(v)); window.__ecrits.push(k); },
};
window.__ouvertures = [];
window.addEventListener(EVT_ATELIER_VENTE, (e) => window.__ouvertures.push(e.detail));
window.__annoncer = (args) => annoncerReconnus({ ...args, M, cle: (v) => String(v == null ? '' : v).trim().toUpperCase() }).then((l) => l.length);

function Ecran() {
  return (
    <main style={{ padding: '72px 16px 16px', color: 'var(--n-encre)', fontFamily: 'system-ui' }}>
      <h1 data-banc-titre="" style={{ margin: '0 0 12px', fontSize: 34 }}>Annonces</h1>
      {[1, 2, 3, 4, 5].map((i) => <div key={i} data-banc-ligne={i} style={{ height: 64, borderRadius: 12, background: 'var(--n-carte)', marginBottom: 8 }}/>)}
    </main>);
}
createRoot(document.getElementById('r')).render(<><Ecran/><Ile/><span data-banc-pret=""/></>);
