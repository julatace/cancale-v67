// La page du banc scripts/bancs/publier-deux-sites.cjs (23 déc., lot publier-deux-sites) : le VRAI formulaire src/publier/PublierDeuxSites.jsx
// sur une base INVENTÉE. eBay est SIMULÉ (aucun appel réel : `window.__ebay` note chaque appel ; un SKU publié une fois = une annonce) ;
// la file `vrm_aussi_file` est une table en mémoire avec la VRAIE règle de la file (`faDemande` : jamais deux tâches actives par site et N°).
// Le banc pose : la porte (`__poserPorte`), le propriétaire (`__proprio`), l'offre (`__plan`), les réponses d'eBay et de la file.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frCVE from '../../src/i18n/langues/fr/versEbay.js';   // (1er janv. 2027)
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frAgir from '../../src/i18n/langues/fr/agir.js';
import frP2 from '../../src/i18n/langues/fr/publierDeux.js';
import { poserIcone } from '../../src/natif/index.js';
import PublierDeuxSites from '../../src/publier/PublierDeuxSites.jsx';
import { EVT_PUBLICATION, EVT_PUBLICATION_LANCEE, ouvrirPublication } from '../../src/publier/ouvrirPublication.js';
import { poserProprioPlateformes, poserOuvertesServeur } from '../../src/plateformesOuvertesApp.js';
import { faLigne, faDemande } from '../../src/enAttente/fileAussi.js';
import { poserFaitsAgir } from '../atelier-publier/porte-banc.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frCVE); ajouterSourceApp(frEA); ajouterSourceApp(frAgir); ajouterSourceApp(frP2);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const cleNum = (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, '');

// Une photo inventée (un dégradé dessiné), jamais une photo réelle.
const photo = (teinte) => { const c = document.createElement('canvas'); c.width = 300; c.height = 380; const g = c.getContext('2d');
  const d = g.createLinearGradient(0, 0, 300, 380); d.addColorStop(0, `hsl(${teinte} 30% 86%)`); d.addColorStop(1, `hsl(${teinte} 25% 64%)`); g.fillStyle = d; g.fillRect(0, 0, 300, 380);
  g.fillStyle = `hsl(${teinte} 20% 30%)`; g.beginPath(); g.ellipse(150, 230, 110, 48, -0.2, 0, Math.PI * 2); g.fill(); return c.toDataURL('image/jpeg', 0.8); };

const ID = 'p2art214';
const ficheBase = () => ({ id: ID, numero: '214', origine: 'en-attente', creeAt: '2026-12-23T09:00:00Z',
  titre: 'Nike Air Max 90 Essential blanche et grise taille 42 très bon état, portée deux fois, boîte d’origine',
  marque: 'Nike', taille: '42', description: 'Très belle paire, portée deux fois. Semelle propre, aucune tache.', categorie: 'Hommes > Chaussures > Baskets',
  etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', prix: 65, depot: { photos: ['p1', 'p2', 'p3'] } });
const store = { vrm_fiches_neuves: {}, vinted_buyprice_by_num: { 214: 40 }, vinted_annonce_numeros: {} };
if (P.get('article') !== 'non') store.vrm_fiches_neuves[ID] = ficheBase();
if (P.get('taille') === 'vide' && store.vrm_fiches_neuves[ID]) store.vrm_fiches_neuves[ID].taille = '';
window.__store = store; window.__ebay = []; window.__file = { jobs: {} }; window.__fileMises = []; window.__crees = []; window.__lancees = [];
window.__fileReponse = null;      // { ok:false, raison } : la prochaine écriture de la file refusée (Vinted refusé)
window.__ebayReponses = [];       // les réponses de publierBrouillonEbayMaintenant, dans l'ordre
window.__ebaySkus = new Set();    // les annonces eBay simulées (une par SKU, jamais deux)
window.__vus = { vinted: [], ebay: [] };
const modifier = (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; };
const aspectsSim = (catId) => (catId === '15709' ? [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: ['Nike', 'Adidas'] }, ...(P.get('pointure') === 'requise' ? [{ nom: 'Pointure EU', requis: true, mode: 'SELECTION_ONLY', valeurs: ['41', '42', '43'] }, { nom: 'Technologie de semelle', requis: true, mode: 'SELECTION_ONLY', valeurs: ['Air', 'Mousse'] }] : []), { nom: 'Couleur', requis: false, mode: 'FREE_TEXT', valeurs: [] }] : []);
const M = {
  banc: true,
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; },
  cleNum, STUDIO_BASE: '',
  modifierArticleEnAttente: modifier,
  creerArticleEnAttente: async (ch) => { await new Promise((r) => setTimeout(r, 30)); window.__crees.push({ titre: ch.titre, n: (ch.photos || []).length });
    const f = { ...ficheBase(), id: 'neuf' + window.__crees.length, numero: String(300 + window.__crees.length), titre: ch.titre || '', prix: ch.prix };
    store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, [f.id]: f }; return { ok: true, fiche: f, numero: f.numero, photosOk: true }; },
  photosArticle: async () => [photo(210), photo(30), photo(160)],
  comptesPublier: async () => ({ vinted: [{ uid: '111', login: 'sneakers_julien' }], ebay: [{ uid: 'principal', login: 'vrm-ebay' }] }),
  vusPublier: async () => ({ vinted: new Set(window.__vus.vinted), numerosVinted: store.vinted_annonce_numeros, ebay: new Set(window.__vus.ebay) }),
  lireFileAussi: async () => window.__file.jobs,
  mettreEnFileAussi: async (dem) => { window.__fileMises.push(...dem.map((d) => ({ ...d })));
    if (window.__fileReponse) { const r = window.__fileReponse; window.__fileReponse = null; return r; }
    const L = faLigne(window.__file);
    for (const d of dem) { const x = faDemande(d, L, Date.now(), cleNum); if (!x.ok) return { ok: false, raison: x.code }; L.jobs[x.cle] = x.job; }
    window.__file = { jobs: L.jobs }; return { ok: true }; },
  categoriesEbayPour: async () => [{ id: '15709', nom: 'Baskets homme' }, { id: '95672', nom: 'Baskets femme' }],
  aspectsEbay: async (catId) => aspectsSim(catId),
  preparerEbayEnAttente: async (_M, f, o = {}) => { window.__ebay.push({ quoi: 'preparer', num: f.numero, titre: o.titre, prix: o.prix, etatEbay: o.etatEbay, categorie: o.categorie && o.categorie.id, aspects: o.aspects, cles: Object.keys(o) });
    return { ok: true, brouillonId: 'b-' + f.numero, manque: [] }; },
  publierBrouillonEbayMaintenant: async (id, { compte, fraisOk } = {}) => { window.__ebay.push({ quoi: 'publier', id, compte, fraisOk });
    const r = window.__ebayReponses.shift(); if (r) return r; const sku = 'VRM-' + id.replace(/^b-/, ''); window.__ebaySkus.add(sku); return { etat: 'en-ligne', itemId: '356000000' + id.replace(/\D/g, '').padStart(3, '0') }; },
};
window.__poserPorte = (p) => { window.__porte = p; poserFaitsAgir(); };
window.__proprio = (v) => poserProprioPlateformes(v);
// (28 déc.) Ce que le SERVEUR dit ouvert pour cette session (`ouvertes` de l'abonnement) : un site fermé au client se joue ainsi.
window.__ouvertesServeur = (l) => poserOuvertesServeur(l, '');
window.__plan = undefined;
M.planCourant = () => window.__plan;
window.__ouvrir = (o) => ouvrirPublication(o);
window.__signal = () => { try { window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'enligne' } })); } catch (_) {} };
window.addEventListener(EVT_PUBLICATION_LANCEE, (e) => window.__lancees.push(e.detail));

function Hote() {
  const [e, setE] = React.useState({ ouverte: false, depart: null, n: 0 });
  React.useEffect(() => { const f = (x) => setE((o) => ({ ouverte: true, depart: x.detail || {}, n: o.n + 1 })); window.addEventListener(EVT_PUBLICATION, f); return () => window.removeEventListener(EVT_PUBLICATION, f); }, []);
  if (!e.depart) return null;
  return <PublierDeuxSites key={e.n} M={M} ouverte={e.ouverte} depart={e.depart} onFermer={() => setE((o) => ({ ...o, ouverte: false }))}/>;
}
createRoot(document.getElementById('r')).render(<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh', background: 'var(--n-fond)' }}><span data-banc-pret="">·</span><Hote/></div>);
