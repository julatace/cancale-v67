// La page du banc scripts/bancs/rafale-plus.cjs (1er déc., lot rafale-plus) : la barre du bas et son « + » (la VRAIE BarreOnglets),
// la VRAIE feuille d'actions (src/enAttente/Nouveau.jsx) et la VRAIE feuille « Préparer mes photos » (`Creer`, avec l'appareil en
// rafale et la grille de src/enAttente/Rafale.jsx), sur une base INVENTÉE (aucune donnée réelle). Les gestes du « + » qui ouvrent
// un autre écran de l'app (Publier, Scanner, Relier) sont notés dans `window.__gestes` : le banc vérifie qu'ils partent.
// ?theme=dark · la caméra est simulée par le banc (getUserMedia ⇒ un flux de canvas inventé).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import { poserIcone, BarreOnglets } from '../../src/natif/index.js';
import { Creer } from '../../src/enAttente/EnAttente.jsx';
import Nouveau from '../../src/enAttente/Nouveau.jsx';
import { ouvrirPreparerPhotos, EVT_PREPARER, ouvrirNouveau, EVT_NOUVEAU, EVT_NOUVEAU_ETAT, EVT_NOUVEAU_FERMER, basculerNouveau } from '../../src/enAttente/preparer.js';
import { tr } from '../../src/i18n/index.js';
import { publierAbonnement } from '../../src/abonnement/etatAbonnement.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frClarte);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
// (1er janv. 2027) ?plan=pro : l'abonnement Tout VRM SERVI au banc, comme outils/en-attente/preparer.jsx — depuis le 21 déc. la marque
// est dans Tout VRM seul (src/abonnement/filigraneOffre.js) ; sans réponse de l'offre (« pas su ») aucune photo n'est marquée.
if (P.get('plan') === 'pro') publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active', obligatoire: true });
// Deux dossiers déjà préparés (inventés), pas encore publiés : « Mes N° en attente · 2 ».
const store = { vrm_fiches_neuves: { e228: { id: 'e228', numero: '228', origine: 'en-attente', titre: 'Asics Gel 1130', creeAt: '2026-11-30T10:00:00Z' }, e229: { id: 'e229', numero: '229', origine: 'en-attente', titre: 'New Balance 530', creeAt: '2026-11-30T11:00:00Z' } },
  vinted_used_numeros: ['1', '2', '5', '228', '229', '230'], vrm_lbc_liens: {}, vrm_vc_liens: {} };
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
window.__gestes = [];
const deps = {
  load: (k, d) => (store[k] === undefined ? d : store[k]), save: (k, v) => { store[k] = v; },
  emettreClesRelues: () => {}, cleNum, STUDIO_BASE: { url: location.origin, auth: () => ({}), withOwner: (o) => o },
  // La règle de l'app (src/App.jsx `creerArticleEnAttente`) : N° réservé (le plus haut + 1), PUIS `photosDe` (la marque), PUIS l'écriture.
  creerArticleEnAttente: async (c) => {
    const n = String(Math.max(0, ...store.vinted_used_numeros.map((x) => parseInt(x, 10)).filter(Number.isFinite)) + 1);
    store.vinted_used_numeros = [...store.vinted_used_numeros, n];
    const ids = (c.photos || []).map((_, i) => 'f' + n + '-' + i);
    const f = { id: 'f' + n, numero: n, origine: 'en-attente', titre: c.titre, creeAt: new Date().toISOString(), depot: { photos: ids, couverture: ids[0] || '' } };
    store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, [f.id]: f };
    let finales = c.photos;
    if (c.photos.length && c.photosDe) { const m = await c.photosDe(f); if (Array.isArray(m) && m.length === c.photos.length) { finales = m; f.marquees = true; } }
    window.__recu = { numero: n, photos: c.photos.slice(), finales: finales.slice() };
    if (window.__tenirEnreg) await window.__tenirEnreg();
    return { ok: true, numero: n, id: f.id, fiche: f, photosOk: !window.__enregRate };
  },
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; },
  lireComptesVintedEA: async () => [{ uid: '9100001', nom: 'atelier.nord' }],
  lireSitesEA: async () => ({ leboncoin: { ids: new Set(), titres: {} }, vestiaire: { ids: new Set(), titres: {} }, ebay: new Set(), empreintes: { leboncoin: {}, vestiaire: {} }, marques: { leboncoin: {}, vestiaire: {} } }),
  vcCarte: (k) => store[k] || {}, vcPoser: (k, v) => { store[k] = v; },
};
window.__lireStore = (k) => store[k];
// Les mêmes actions que la coque (src/App.jsx `actionsNouveau`) : Photos et Préparer ouvrent la vraie feuille ; les autres sont notées.
const noter = (k) => () => window.__gestes.push(k);
const ACTIONS = [
  { cle: 'photos', principal: true, libelle: tr('nv.photos'), sous: tr('nv.photosSous'), icone: <Icon name="camera" size={28}/>, onChoisir: () => ouvrirPreparerPhotos({ appareil: true }) },
  { cle: 'galerie', fichiers: true, libelle: tr('nv.galerie'), court: tr('nv.court.galerie'), sous: tr('nv.galerieSous'), icone: <Icon name="image" size={24}/>, onChoisir: (l) => ouvrirPreparerPhotos({ fichiers: l }) },
  { cle: 'publier', libelle: tr('nv.publier'), sous: tr('nv.publierSous'), icone: <Icon name="shop" size={24}/>, onChoisir: noter('publier') },
  { cle: 'scanner', libelle: tr('nv.scanner'), sous: tr('nv.scannerSous'), icone: <Icon name="scan" size={24}/>, onChoisir: noter('scanner') },
  { cle: 'relier', libelle: tr('nv.relier'), sous: tr('nv.relierSous'), icone: <Icon name="link" size={24}/>, onChoisir: noter('relier') },
];
function Hotes() {
  const [prep, setPrep] = React.useState({ ouverte: false, appareil: false, fichiers: null });
  const [nv, setNv] = React.useState(false);
  React.useEffect(() => { const f = (e) => { const d = (e && e.detail) || {}; setPrep({ ouverte: true, appareil: !!d.appareil, fichiers: d.fichiers || null }); }; const g = () => setNv(true); const h = () => setNv(false); window.addEventListener(EVT_NOUVEAU_FERMER, h);
    window.addEventListener(EVT_PREPARER, f); window.addEventListener(EVT_NOUVEAU, g); return () => { window.removeEventListener(EVT_PREPARER, f); window.removeEventListener(EVT_NOUVEAU, g); }; }, []);
  return (<>
    <Nouveau ouverte={nv} onFermer={() => setNv(false)} actions={ACTIONS} load={deps.load} onEnAttente={noter('en-attente')}/>
    <Creer M={deps} ouverte={prep.ouverte} appareil={prep.appareil} fichiers={prep.fichiers} onFermer={() => setPrep({ ouverte: false, appareil: false, fichiers: null })} global onCree={() => {}}/>
  </>);
}
const ONGLETS = [['journee', 'Aujourd’hui', 'home'], ['paires', 'Annonces', 'tag'], ['ventes', 'Ventes', 'truck'], ['achats', 'Achats', 'bag'], ['compta', 'Argent', 'euro']]
  .map(([cle, libelle, ic]) => ({ cle, libelle, icone: <Icon name={ic} size={24}/>, attrs: { 'data-nav-entree': cle } }));
function Page() {
  const [actif, setActif] = React.useState('journee');
  const [nvOuvert, setNvOuvert] = React.useState(false);
  React.useEffect(() => { const f = (e) => setNvOuvert(!!(e.detail && e.detail.ouvert)); window.addEventListener(EVT_NOUVEAU_ETAT, f); return () => window.removeEventListener(EVT_NOUVEAU_ETAT, f); }, []);
  const ordi = innerWidth >= 1024;
  return (<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh' }}>
    <div style={{ padding: '12px 16px 120px' }}>
      {ordi ? <div className="n-coque-marque" style={{ maxWidth: 260 }}><strong>VRM</strong>
        <button type="button" className="n-laterale-plus" data-nav-plus="" data-nv-ouvrir="" aria-haspopup="dialog" onClick={ouvrirNouveau}><span className="n-laterale-plus-disque" aria-hidden="true"><Icon name="plus" size={18}/></span><span className="n-laterale-plus-libelle">{tr('nv.nouveau')}</span></button></div> : null}
      <h1 style={{ font: '700 28px/1.2 system-ui', color: 'var(--n-encre)' }}>Aujourd’hui</h1>
      {Array.from({ length: 10 }, (_, i) => <p key={i} style={{ color: 'var(--n-encre-2)' }}>Ligne {i + 1}</p>)}</div>
    {ordi ? null : <BarreOnglets onglets={ONGLETS} actif={actif} onChoisir={setActif} centre={{ libelle: tr('nv.nouveau'), libelleOuvert: tr('nv.ile.fermer'), ouvert: nvOuvert, icone: <Icon name="plus" size={26}/>, onClick: basculerNouveau, attrs: { 'data-nav-plus': '', 'data-nv-ouvrir': '' } }}/>}
    <Hotes/>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
