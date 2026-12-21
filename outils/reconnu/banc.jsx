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
import frEgalite from '../../src/i18n/langues/fr/egalite.js';   // (20 déc.) les mots des rangées (?rangees=1)
import frVisuel from '../../src/i18n/langues/fr/visuelAnnonces.js';
import frEbayParite from '../../src/i18n/langues/fr/ebayParite.js';   // (21 déc.) eBay « Supprimer » : la confirmation de terminerSurEbay
import { poserIcone } from '../../src/natif/index.js';
import { Ile } from '../../src/natif/Ile.jsx';
import { annoncerReconnus } from '../../src/reconnu/annoncer.js';
import { EVT_ATELIER_VENTE } from '../../src/atelier/ouvrir.js';
import '../../src/natif/jetons.css';
import '../../src/natif/ecrans/annonces.css';
import '../../src/natif/v4-annonces.css';   // (20 déc.) les rangées de ?rangees=1

ajouterSourceApp(frNatif); ajouterSourceApp(frATV); ajouterSourceApp(frAP); ajouterSourceApp(frEgalite); ajouterSourceApp(frVisuel); ajouterSourceApp(frEbayParite);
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
  // (20 déc.) « Supprimer » l'ancienne : SA confirmation (le banc dit oui et la note), le toast noté.
  askConfirm: async (o) => { (window.__confirmations = window.__confirmations || []).push(o); return window.__confirmeNon ? false : true; },
  toast: (t) => { (window.__toasts = window.__toasts || []).push(String(t)); },
  // (21 déc.) eBay « Supprimer » : la route serveur de l'app (`appelEbay`), INVENTÉE ici — chaque appel noté, rien ne part.
  appelEbay: async (c) => { (window.__appelsEbay = window.__appelsEbay || []).push(c); return { code: 200, j: { ok: true } }; },
  corpsCompteEbay: (ref) => (ref && ref !== 'principal' ? { compte: String(ref) } : {}),
};
window.__ouvertures = [];
window.addEventListener(EVT_ATELIER_VENTE, (e) => window.__ouvertures.push(e.detail));
window.__annoncer = (args) => annoncerReconnus({ ...args, M, cle: (v) => String(v == null ? '' : v).trim().toUpperCase() }).then((l) => l.length);

// (20 déc., repub-reconnu-20dec) ?rangees=1 : les VRAIES rangées de la liste Annonces (RangeeArticle v4) dans les états que la
// numérotation publie (src/filigraneAttente.js) — la nouvelle annonce n'est jamais muette.
const RANGEES = P.get('rangees') === '1';
const AR = (id, o) => ({ cle: 'vinted#' + id, numero: '', titre: 'Nike Shox TL Hyper Royal Blue', taille: '42', photo: window.__photo, sites: ['vinted'], annonces: [{ site: 'vinted', id: String(id) }], etat: 'enligne', prix: 105, favoris: 0, depuis: Date.now() - 3600e3, ...o });
function Rangees() {
  const [R, setR] = React.useState(null);
  React.useEffect(() => { import('../../src/natif/ecrans/AnnoncesCartes.jsx').then((m) => setR(() => m.RangeeArticle)); }, []);
  if (!R) return null;
  const etats = { 9501: { etat: 'lecture' }, 9502: { etat: 'ancienne', numero: '216', ancien: '8501' } };
  const l = [AR(9501, { filigrane: etats[9501] }), AR(9502, { filigrane: etats[9502], titre: 'Nike Air Max 90 blanche' }), AR(9503, { numPasSu: true, titre: 'Adidas Samba OG' }), AR(9504, { numero: '215', titre: 'New Balance 550', depuis: Date.now() - 3 * 864e5 })];
  const euros = (x) => (x == null ? '' : String(x).replace('.', ',') + ' €');
  return <div className="n-v4" data-banc-rangees="" style={{ padding: '72px 0 0' }}>{l.map((a) => <R key={a.cle} a={a} v4 onOuvrir={() => {}} euros={euros} depuisTexte={() => '3 j'} nomSite={() => 'Vinted'} attrs={{ 'data-banc-rangee': a.cle }}/>)}</div>;
}
function Ecran() {
  if (RANGEES) return <Rangees/>;
  return (
    <main style={{ padding: '72px 16px 16px', color: 'var(--n-encre)', fontFamily: 'system-ui' }}>
      <h1 data-banc-titre="" style={{ margin: '0 0 12px', fontSize: 34 }}>Annonces</h1>
      {[1, 2, 3, 4, 5].map((i) => <div key={i} data-banc-ligne={i} style={{ height: 64, borderRadius: 12, background: 'var(--n-carte)', marginBottom: 8 }}/>)}
    </main>);
}
createRoot(document.getElementById('r')).render(<><Ecran/><Ile/><span data-banc-pret=""/></>);
