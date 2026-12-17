// La page du banc scripts/bancs/vendre-partout.cjs (17 déc., vendre-partout) : la VRAIE feuille « Vendre partout »
// (src/vendrePartout/VendrePartout.jsx), la VRAIE feuille de chaque site (src/publier/FicheSites.jsx : l'arbre réel servi par
// le banc à la forme de PostgREST) et la VRAIE porte (src/agir/porte.js sur src/agir/peutAgir.js, faits INVENTÉS posés par
// le banc dans `window.__faits`). Ce qui part est noté : `window.__demandes` (la file `vrm_aussi_file`), `window.__ebay`
// (le brouillon eBay), `window.__store` (la ligne `vrm_partout_fiches`). ?theme=dark.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frATV from '../../src/i18n/langues/fr/atelierVente.js';
import frAgir from '../../src/i18n/langues/fr/agir.js';
import frVP from '../../src/i18n/langues/fr/vendrePartout.js';
import { poserIcone } from '../../src/natif/index.js';
import { poserFaitsAgir } from '../../src/agir/porte.js';
import VendrePartout from '../../src/vendrePartout/VendrePartout.jsx';

ajouterSourceApp(frNatif); ajouterSourceApp(frATV); ajouterSourceApp(frAgir); ajouterSourceApp(frVP);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');

const store = { vrm_partout_fiches: {} };
window.__store = store; window.__ebay = []; window.__demandes = []; window.__jobs = window.__jobs || {};
const M = {
  banc: true,
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; }, emettreClesRelues: () => {},
  cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, ''),
  lireFileAussi: async () => (window.__fileKO ? null : window.__jobs),
  mettreEnFileAussi: async (d) => { if (window.__fileKO || window.__fileEcritKO) return { ok: false, raison: 'ecriture' }; window.__demandes.push(...JSON.parse(JSON.stringify(d))); for (const x of d) window.__jobs[x.site + ':' + x.numero] = { site: x.site, numero: x.numero, etat: 'attente', compte: x.compte }; return { ok: true }; },
  preparerEbayEnAttente: async (_M, f, { categorie, aspects } = {}) => { window.__ebay.push({ categorie: categorie && categorie.id, aspects: aspects || null, num: f.numero, photos: f.photosOrigine }); return window.__ebayRefus ? { ok: false, raison: 'ebayRefus' } : { ok: true, brouillonId: 'brouillon-127', manque: [] }; },
};
// L'article INVENTÉ (forme de la fiche de l'app) : N°127, deux photos Vinted par adresse, prix mini 70 €, achat 40 €.
const SOURCE = { numero: P.get('num') || '127', titre: 'Baskets montantes cuir noir', description: 'Très bon état.', marque: 'Marque A', taille: '42', etat: 'Très bon état', couleur: 'Noir',
  prix: 85, min: 70, achat: 40, photos: ['https://images1.vinted.net/t/a/1.jpeg', 'https://images1.vinted.net/t/a/2.jpeg'], vinted: { id: '91020001', compte: '41000001' } };
if (P.get('sansPhoto')) SOURCE.photos = [];
const SUR = { leboncoin: P.get('lbcDeja') ? true : false, vestiaire: P.get('vcPasSu') ? null : false, ebay: false };

function Page() {
  const [n, setN] = React.useState(0);
  const [ouverte, setOuverte] = React.useState(true);
  React.useEffect(() => { window.__faits ? poserFaitsAgir({ ...window.__faits, maintenant: Date.now() }) : poserFaitsAgir(null); window.__rouvrir = () => { setOuverte(true); setN((x) => x + 1); }; }, []);
  return (<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh', background: 'var(--n-fond)' }}>
    <div style={{ padding: 16 }}><button type="button" data-banc-pret="" onClick={() => window.__rouvrir()}>·</button></div>
    {ouverte ? <VendrePartout key={n} M={M} source={SOURCE} sur={SUR} onFermer={() => setOuverte(false)} onUneAUne={() => { window.__uneAUne = true; }}/> : null}
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
