// La page du banc scripts/bancs/publier-refonte.cjs (21 déc., lot publier-refonte) : le VRAI atelier (src/atelier/Atelier.jsx)
// ouvert sur « Publier cet article » (src/atelier/Publier.jsx, src/atelier/PublierGuide.jsx) d'un article INVENTÉ ; derrière la
// file `vrm_aussi_file`, le VRAI fond (background.js dans une VM, côté Node). L'offre (`window.__plan`) et les comptes hors offre
// (`window.__horsPlan`) sont posés par le banc ; l'arbre de Vinted est servi par le serveur du banc (forme de Vinted, inventé).
// `window.__pur` : les règles pures, prises du MÊME paquet (une mutation du banc s'y applique). ?theme=dark.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frCVE from '../../src/i18n/langues/fr/versEbay.js';   // (1er janv. 2027)
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frATV from '../../src/i18n/langues/fr/atelierVente.js';
import frPG from '../../src/i18n/langues/fr/publierGuide.js';
import frAgir from '../../src/i18n/langues/fr/agir.js';
import frDepot from '../../src/i18n/langues/fr/depot.js';
import { poserIcone } from '../../src/natif/index.js';
import AtelierVente from '../../src/atelier/Atelier.jsx';
import { EVT_ATELIER_VENTE, ouvrirAtelierVente } from '../../src/atelier/ouvrir.js';
import { categorieVersArbre } from '../../src/publier/categorieIA.js';
import { friseSite, verrouOffre, suitePublication } from '../../src/atelier/publier.js';
import { propositions } from '../../src/enAttente/remplirFiche.js';
import { plateformeDansOffre } from '../../api/_lib/plan-regle.js';
import { poserFaitsAgir } from '../atelier-publier/porte-banc.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frCVE); ajouterSourceApp(frEA); ajouterSourceApp(frATV); ajouterSourceApp(frPG); ajouterSourceApp(frAgir); ajouterSourceApp(frDepot);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
window.__pur = { categorieVersArbre, friseSite, verrouOffre, suitePublication, propositions, plateformeDansOffre };

const ID = 'emj3k2abc12';
const store = {
  vrm_fiches_neuves: { [ID]: { id: ID, numero: '214', origine: 'en-attente', creeAt: '2026-12-21T09:00:00Z', titre: 'Nike Air Max 90 blanche 42', modele: 'Air Max 90', marque: 'Nike', taille: '42',
    description: 'Très belle paire, portée deux fois.', categorie: 'Hommes > Chaussures > Baskets', etat: 'Très bon état', couleurs: ['Blanc'], matieres: ['Cuir'], colis: 'moyen', prix: 65, min: '55', marquees: true,
    remplisVRM: { taille: 'sur', etat: 'verifier', colis: 'verifier' }, parIA: true,
    depot: { photos: ['p1', 'p2', 'p3', 'p4'], couverture: 'p1' } } },
  vinted_buyprice_by_num: { 214: 40 },
  vrm_slots: { 214: { m: 'meuble-a', i: 7 } }, vrm_meubles: [{ id: 'meuble-a', name: 'Étagère', cols: 8, rows: 4 }],
  vinted_annonce_numeros: {},
};
window.__store = store; window.__ebay = []; window.__modifs = [];
const modifier = (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; window.__modifs.push({ id, ...ch }); store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; };
const M = {
  banc: true,
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; }, emettreClesRelues: () => {},
  cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, ''),
  modifierArticleEnAttente: modifier,
  comptesPublier: async () => window.__comptes,
  vusPublier: async () => { const v = await window.__nodeVus(); return { vinted: v.vinted ? new Set(v.vinted) : null, numerosVinted: store.vinted_annonce_numeros || {}, leboncoin: new Set(v.leboncoin || []), vestiaire: new Set(v.vestiaire || []), ebay: new Set(v.ebay || []) }; },
  lireFileAussi: async () => window.__nodeLire(),
  mettreEnFileAussi: async (d) => window.__nodeMettre(d),
  annulerFileAussi: async (c) => (window.__nodeAnnuler ? window.__nodeAnnuler(c) : { ok: false, raison: 'session' }),
  preparerEbayEnAttente: async (_M, f, { categorie } = {}) => { window.__ebay.push({ quoi: 'preparer', categorie: categorie && categorie.id, num: f.numero }); return { ok: true, brouillonId: 'brouillon-214', manque: [] }; },
  publierBrouillonEbayMaintenant: async (id, { compte, fraisOk } = {}) => { window.__ebay.push({ quoi: 'publier', id, compte, fraisOk }); return { etat: 'en-ligne', itemId: '356000000214' }; },
  // (1er janv. 2027) ce qu'eBay exige encore (inventé), jugé sur SES caractéristiques de la fiche
  manquesEbayPour: async (_p, { aspects } = {}) => ({ manque: [].filter((n) => !(aspects || {})[n]).map((n) => ({ champ: 'aspect:' + n, nom: n, valeurs: [], libre: true })), verifier: [] }),
  categoriesEbayPour: async () => [{ id: '15709', nom: 'Baskets homme' }, { id: '95672', nom: 'Baskets femme' }],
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
