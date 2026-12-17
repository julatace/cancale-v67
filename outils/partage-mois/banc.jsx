// La page du banc scripts/bancs/partage-mois.cjs (17 déc., « Partager mon mois ») : la feuille PartagerMois
// (src/natif/ecrans/PartagerMois.jsx) ouverte sur une vue d'Argent INVENTÉE dans la FORME de src/ecrans/Compta.jsx (`ArgentMoisV2`).
//   ?jeu=plein (4 sites) · pire (gros montants, un site pas lu, bénéfice pas su) · vide · seul (un site)   &theme=dark  &partage=non (pas de Web Share)
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import fr from '../../src/i18n/langues/fr.js';
import { poserIcone } from '../../src/natif/index.js';
import PartagerMois from '../../src/natif/ecrans/PartagerMois.jsx';

ajouterSourceApp(fr);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
document.documentElement.lang = 'fr';
const JEU = P.get('jeu') || 'plein';
const pts = (vals, auj) => Array.from({ length: 31 }, (_, i) => ({ cle: '2026-12-' + String(i + 1).padStart(2, '0'), j: i + 1, c: vals[i] || 0, n: vals[i] ? 1 : 0, futur: i > auj, courant: i === auj }));
const jours = [0, 12000, 0, 30000, 5000, 0, 9000, 22000, 0, 0, 41000, 8000, 15000, 0, 26000, 7000];
let V;
if (JEU === 'vide') V = { mode: 'mois', cle: '2026-12', periode: 'décembre', heros: { valeur: null }, vendu: null, R: null, graphe: { points: pts([], 16), pasPublie: true } };
else if (JEU === 'pire') V = { mode: 'mois', cle: '2026-12', periode: 'décembre 2026', heros: { valeur: null, manque: 214, notion: 'net' },
  vendu: { valeur: 1284999.9, n: 2417, partiel: true, couverture: 'lecture incomplète' },
  R: { ca: 1199000, n: 2300, nCout: 0, parSite: [{ site: 'Vinted', ca: 900000, n: 2000 }, { site: 'eBay', ca: null, n: 300 }] },
  graphe: { points: pts(Array.from({ length: 31 }, (_, i) => (i * 7919) % 900000), 30) } };
else if (JEU === 'seul') V = { mode: 'mois', cle: '2026-11', periode: 'novembre', heros: { valeur: 96.4, marge: 0.22, manque: 0, notion: 'net' }, vendu: null,
  R: { ca: 438, n: 5, nCout: 5, parSite: [{ site: 'Vinted', ca: 438, n: 5 }] }, graphe: { points: pts(jours, 30) } };
else V = { mode: 'mois', cle: '2026-12', periode: 'décembre', heros: { valeur: 1124.5, marge: 0.29, manque: 3, notion: 'net' },
  vendu: { valeur: 4230, n: 38, partiel: false, couverture: '' },
  R: { ca: 3900, n: 35, nCout: 32, parSite: [{ site: 'eBay', ca: 900, n: 4 }, { site: 'Vinted', ca: 2200, n: 25 }, { site: 'Vestiaire', ca: 450, n: 2 }, { site: 'Leboncoin', ca: 350, n: 4 }] },
  graphe: { points: pts(jours, 16) } };
window.__partages = [];
if (P.get('partage') === 'non') { try { delete navigator.share; } catch (_) {} Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); }
else {
  Object.defineProperty(navigator, 'canShare', { value: (d) => !!(d && d.files && d.files.length), configurable: true });
  Object.defineProperty(navigator, 'share', { value: async (d) => { window.__partages.push({ n: d.files.length, type: d.files[0].type, nom: d.files[0].name, taille: d.files[0].size }); }, configurable: true });
}
const montant = (x) => (Math.round(x * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Math.round(x * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
function Page() {
  const [ouverte, setOuverte] = React.useState(true);
  return <PartagerMois V={V} ouverte={ouverte} onFermer={() => setOuverte(false)} montant={montant}/>;
}
createRoot(document.getElementById('r')).render(<Page/>);
