// La page du banc scripts/bancs/fiche-sites.cjs (16 déc., fiche-sites) : le VRAI atelier (src/atelier/Atelier.jsx) — sa fiche
// (catégorie de Vinted dans SON arbre, « Sur chaque site ») et son écran « Où vendre » (src/atelier/Publier.jsx) — sur une base
// INVENTÉE servie par le banc à la forme de PostgREST. Ce qui part est noté : `window.__demandes` (la file `vrm_aussi_file`),
// `window.__ebay` (le brouillon eBay : catégorie et caractéristiques), `window.__modifs` (la fiche enregistrée). ?theme=dark.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frCVE from '../../src/i18n/langues/fr/versEbay.js';   // (1er janv. 2027)
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frATV from '../../src/i18n/langues/fr/atelierVente.js';
import frAgir from '../../src/i18n/langues/fr/agir.js';
import frDepot from '../../src/i18n/langues/fr/depot.js';
import { poserIcone } from '../../src/natif/index.js';
import AtelierVente from '../../src/atelier/Atelier.jsx';
import { EVT_ATELIER_VENTE, ouvrirAtelierVente } from '../../src/atelier/ouvrir.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frCVE); ajouterSourceApp(frEA); ajouterSourceApp(frATV); ajouterSourceApp(frAgir); ajouterSourceApp(frDepot);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');

const ID = 'efs401abc';
const store = JSON.parse(localStorage.getItem('banc_store') || 'null') || {
  vrm_fiches_neuves: { [ID]: { id: ID, numero: '401', origine: 'en-attente', creeAt: '2026-12-16T09:00:00Z', titre: 'Nike Air Max 90 blanche', modele: 'Air Max 90', marque: 'Nike', taille: '',
    description: 'Très belle paire, portée deux fois.', categorie: '', etat: '', couleurs: [], colis: 'moyen', prix: 65, min: '55', marquees: true, depot: { photos: ['p1', 'p2', 'p3'], couverture: 'p1' } } },
  vinted_buyprice_by_num: { 401: 40 }, vinted_annonce_numeros: {},
};
const garder = () => { try { localStorage.setItem('banc_store', JSON.stringify(store)); } catch (_) {} };
window.__store = store; window.__ebay = []; window.__modifs = []; window.__demandes = [];
const modifier = (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; window.__modifs.push({ id, ...ch }); store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; garder(); return true; };
const M = {
  banc: true,
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; garder(); }, emettreClesRelues: () => {},
  cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, ''),
  modifierArticleEnAttente: modifier,
  comptesPublier: async () => ({ vinted: [{ uid: '111', login: 'julien.kicks' }], leboncoin: [{ uid: 'lbc-1', login: 'Julien S.' }], vestiaire: [{ uid: 'vc-1', login: 'julien_vc' }], ebay: [{ uid: 'principal', login: 'julkicks75' }] }),
  vusPublier: async () => ({ vinted: null, numerosVinted: {}, leboncoin: new Set(), vestiaire: new Set(), ebay: new Set() }),
  lireFileAussi: async () => window.__jobs || {},
  mettreEnFileAussi: async (d) => { window.__demandes.push(...JSON.parse(JSON.stringify(d))); return { ok: true }; },
  annulerFileAussi: async () => ({ ok: true }),
  preparerEbayEnAttente: async (_M, f, { categorie, aspects } = {}) => { window.__ebay.push({ quoi: 'preparer', categorie: categorie && categorie.id, aspects: aspects || null, num: f.numero }); return { ok: true, brouillonId: 'brouillon-401', manque: [] }; },
  publierBrouillonEbayMaintenant: async () => ({ etat: 'en-ligne', itemId: '356000000401' }),
  // (1er janv. 2027) ce qu'eBay exige encore (inventé), jugé sur SES caractéristiques de la fiche
  manquesEbayPour: async (_p, { aspects } = {}) => ({ manque: ['Marque', 'Pointure EU'].filter((n) => !(aspects || {})[n]).map((n) => ({ champ: 'aspect:' + n, nom: n, valeurs: [], libre: true })), verifier: [] }),
  categoriesEbayPour: async () => [],
  poserPrixMiniLigne: async () => {},
};
window.__ouvrir = (o) => ouvrirAtelierVente(o);
window.__porte = { 'vinted:111': true, 'leboncoin:lbc-1': true, 'vestiaire:vc-1': true, 'ebay:principal': true };

function Hote() {
  const [e, setE] = React.useState({ ouverte: false, depart: null, n: 0 });
  React.useEffect(() => { const f = (x) => setE((o) => ({ ouverte: true, depart: x.detail || {}, n: o.n + 1 })); window.addEventListener(EVT_ATELIER_VENTE, f); return () => window.removeEventListener(EVT_ATELIER_VENTE, f); }, []);
  return <AtelierVente key={e.n} M={M} ouverte={e.ouverte} depart={e.depart} onFermer={() => setE((o) => ({ ...o, ouverte: false }))}/>;
}
function Page() {
  return (<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh', background: 'var(--n-fond)' }}>
    <div style={{ padding: 16 }}><button type="button" data-banc-pret="" onClick={() => {}}>·</button></div>
    <Hote/>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
