// La page du banc scripts/bancs/ext-conseils.cjs (23 déc., ext-conseils) : « Venir de Vintex ou Bleam » (src/venirDe/VenirDe.jsx)
// et « Aide de l'extension » (src/aideExtension/AideExtension.jsx), dans une page native (src/natif). Tout est INVENTÉ : deux
// comptes, trois annonces, une base FAUSSE (window.fetch remplacé) — chaque écriture est relevée dans window.__ecrits, jamais envoyée.
//   ?vue=venir|aide &theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import fr from '../../src/i18n/langues/fr.js';
import { poserIcone, Page, Groupe } from '../../src/natif/index.js';
import VenirDe from '../../src/venirDe/VenirDe.jsx';
import AideExtension from '../../src/aideExtension/AideExtension.jsx';

ajouterSourceApp(fr);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
// La FAUSSE base : la ligne des réglages commence vide ; chaque écriture est gardée (et relue ensuite).
window.__ecrits = []; window.__ligne = null;
window.fetch = async (url, o = {}) => {
  const m = (o.method || 'GET').toUpperCase();
  const rep = (corps, st = 200) => ({ ok: st < 300, status: st, json: async () => corps, text: async () => JSON.stringify(corps) });
  if (m === 'GET') return rep(window.__ligne ? [{ data: window.__ligne }] : []);
  const b = JSON.parse(o.body || 'null');
  window.__ecrits.push({ m, url: String(url), b });
  const data = Array.isArray(b) ? b[0].data : b.data;
  window.__ligne = data;
  return rep([{ id: 'vrm_reglages_auto' }]);
};
const comptes = [{ vinted_user_id: 111, login: 'atelier.nord' }, { vinted_user_id: 444, login: 'nord.sneakers' }];
const ANN = { 111: [{ id: '4001', title: 'Nike Air Max 90 42', price: 80 }, { id: '4002', title: 'Nike Air Max 90 42', price: 80 }, { id: '4003', title: 'Adidas Samba 41', price: 50 }], 444: [] };
const dep = { base: 'https://banc.invalid', headers: () => ({}), owner: () => 'u-banc', load: () => null, cleNum: (x) => String(x),
  confirmer: async () => { window.__confirme = (window.__confirme || 0) + 1; return true; }, lireAnnonces: async (acc) => ANN[acc.vinted_user_id] || [] };
const vue = P.get('vue') || 'venir';
createRoot(document.getElementById('r')).render(
  <Page titre={vue === 'aide' ? 'Aide de l’extension' : 'Venir de Vintex ou Bleam'}>
    <Groupe nu>{vue === 'aide' ? <AideExtension/> : <VenirDe comptes={comptes} dep={dep}/>}</Groupe>
  </Page>
);
