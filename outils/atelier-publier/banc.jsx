// La page du banc scripts/bancs/atelier-publier.cjs (9 déc., lot atelier-publier) : le VRAI atelier (src/atelier/Atelier.jsx) ouvert
// sur « Où vendre » d'un article INVENTÉ, le VRAI écran src/atelier/Publier.jsx, et — derrière la file `vrm_aussi_file` — le VRAI fond
// de l'extension (background.js dans une VM, côté Node : `window.__nodeMettre`, `__nodeLire`, `__nodeVus` sont posés par le banc).
// eBay : son API est simulée (chaque appel noté dans `window.__ebay`). ?theme=dark.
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
import frPG from '../../src/i18n/langues/fr/publierGuide.js';
import { poserIcone } from '../../src/natif/index.js';
import AtelierVente from '../../src/atelier/Atelier.jsx';
import { EVT_ATELIER_VENTE, ouvrirAtelierVente } from '../../src/atelier/ouvrir.js';
import { poserFaitsAgir } from './porte-banc.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frCVE); ajouterSourceApp(frEA); ajouterSourceApp(frATV); ajouterSourceApp(frAgir); ajouterSourceApp(frDepot); ajouterSourceApp(frPG);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');

const ID = 'emj3k2abc12';
const store = JSON.parse(localStorage.getItem('banc_store') || 'null') || {
  vrm_fiches_neuves: { [ID]: { id: ID, numero: '214', origine: 'en-attente', creeAt: '2026-12-09T09:00:00Z', titre: 'Nike Air Max 90 blanche 42', modele: 'Air Max 90', marque: 'Nike', taille: '42',
    description: 'Très belle paire, portée deux fois.', categorie: 'Baskets homme', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', prix: 65, min: '55', marquees: true,
    depot: { photos: ['p1', 'p2', 'p3', 'p4'], couverture: 'p1' } } },
  vinted_buyprice_by_num: { 214: 40 },
  vrm_slots: { 214: { m: 'meuble-a', i: 7 } }, vrm_meubles: [{ id: 'meuble-a', name: 'Étagère', cols: 8, rows: 4 }],
  vinted_annonce_numeros: {},
};
const garder = () => { try { localStorage.setItem('banc_store', JSON.stringify(store)); } catch (_) {} };
window.__store = store; window.__ebay = []; window.__modifs = [];
const modifier = (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; window.__modifs.push({ id, ...ch }); store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; garder(); return true; };
const M = {
  banc: true,
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; garder(); }, emettreClesRelues: () => {},
  cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, ''),
  modifierArticleEnAttente: modifier,
  comptesPublier: async () => window.__comptes,
  vusPublier: async () => { const v = await window.__nodeVus(); return { vinted: v.vinted ? new Set(v.vinted) : null, numerosVinted: store.vinted_annonce_numeros || {}, leboncoin: new Set(v.leboncoin || []), vestiaire: new Set(v.vestiaire || []), ebay: new Set(v.ebay || []) }; },
  lireFileAussi: async () => window.__nodeLire(),
  mettreEnFileAussi: async (d) => window.__nodeMettre(d),
  annulerFileAussi: async (c) => (window.__nodeAnnuler ? window.__nodeAnnuler(c) : { ok: false, raison: 'session' }),   // (14 déc., banc publier-article)
  preparerEbayEnAttente: async (_M, f, { categorie, aspects, etatEbay } = {}) => { window.__ebay.push({ quoi: 'preparer', categorie: categorie && categorie.id, num: f.numero, aspects: aspects || {}, etat: etatEbay || '' }); return { ok: true, brouillonId: 'brouillon-214', manque: [] }; },
  publierBrouillonEbayMaintenant: async (id, { compte, fraisOk } = {}) => { window.__ebay.push({ quoi: 'publier', id, compte, fraisOk }); const r = (window.__ebayReponses || []).shift(); return r || { etat: 'en-ligne', itemId: '356000000214' }; },
  // (1er janv. 2027) Ce qu'eBay exige (inventé) : « Département » dans SA liste, « Style » en texte libre. `__ebayChamps` : 'ok' · 'passu' · 'attend' ·
  // 'rien' (tout rempli). Les réponses arrivent par le VRAI chemin (sites.js `manquesEbayEnAttente`) : SES caractéristiques de la fiche.
  manquesEbayPour: async (p, { categorie, aspects } = {}) => { const mode = window.__ebayChamps || 'rien'; (window.__ebayLus = window.__ebayLus || []).push({ categorie: categorie && categorie.id, etat: p.etat, taille: p.taille, aspects: aspects || {} });
    if (mode === 'attend') return new Promise(() => {}); if (mode === 'passu') return null; if (mode === 'rien') return { manque: [], verifier: [] };
    return { manque: [{ champ: 'aspect:Département', nom: 'Département', valeurs: ['Homme', 'Femme', 'Unisexe'], libre: false }, { champ: 'aspect:Style', nom: 'Style', valeurs: ['Baskets'], libre: true }].filter((q) => !(aspects || {})[q.nom]), verifier: [] }; },
  aspectsEbayBanc: [{ nom: 'Département', requis: true, mode: 'SELECTION_ONLY', valeurs: ['Homme', 'Femme', 'Unisexe'] }, { nom: 'Style', requis: true, mode: 'FREE_TEXT', valeurs: ['Baskets'] }],
  categoriesEbayPour: async () => (window.__ebayCatsMuet ? null : [{ id: '15709', nom: 'Baskets homme' }, { id: '95672', nom: 'Baskets femme' }]),
  relierLbcFiche: (_M, f, id) => { modifier(f.id, { lienLbc: { adId: String(id) } }); return { ok: true }; },
  relierVcFiche: (_M, f, id) => { modifier(f.id, { lienVc: { productId: String(id) } }); return { ok: true }; },
  poserPrixMiniLigne: async () => {},
};
window.__poserPorte = (p) => { window.__porte = p; poserFaitsAgir(); };
window.__ouvrir = (o) => ouvrirAtelierVente(o);
window.__signal = () => { try { window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); } catch (_) {} };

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
