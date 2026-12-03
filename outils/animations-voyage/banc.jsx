// La page du banc scripts/bancs/animations-voyage.cjs (3 déc., lot animations-voyage).
// Monte les VRAIS écrans et les VRAIS modules, sur une base INVENTÉE (aucune donnée réelle, le dépôt est public) :
//   · le dossier « En attente » (src/enAttente/EnAttente.jsx) : la fiche N°215, « Autres sites », SA mise en file ; la file
//     `vrm_aussi_file` est tenue par la page (`window.__jobs`) et relue par l'app sur l'événement de l'extension
//     (`vrm:ext` { quoi: 'aussifile' }) — exactement le chemin réel ;
//   · « C'est la même paire » (src/AtelierPaire.jsx `FeuilleFusion`) branchée comme dans src/ecrans/FichePaire.jsx :
//     un geste annulable (src/gesteAnnulable.js, le vrai) puis `relierFusion` ; l'écriture réussit ou échoue (`__ecriture`) ;
//   · eBay : la séquence de src/ecrans/Ebay.jsx (`partir` puis `issueEbay` sur la réponse de la route), réponse inventée.
// Photos : des aplats gris dégradés (aucun dessin de chaussure).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp, tr } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import frAvant from '../../src/i18n/langues/fr/avantPublier.js';
import frAtelier from '../../src/i18n/langues/fr/atelier.js';
import frLiaison from '../../src/i18n/langues/fr/liaison.js';
import frRlf from '../../src/i18n/langues/fr/relierFiltres.js';
import { poserIcone, Groupe, Rangee, Feuille } from '../../src/natif/index.js';
import DossierEnAttente from '../../src/enAttente/EnAttente.jsx';
import { FeuilleFusion } from '../../src/AtelierPaire.jsx';
import RelierGlisser from '../../src/RelierGlisser.jsx';
import { creerGestes } from '../../src/gesteAnnulable.js';
import { relierFusion } from '../../src/natif/relier-anim.js';
import { partir, issueEbay } from '../../src/natif/voyage.js';
import { Ile } from '../../src/natif/Ile.jsx';   // l'île dynamique : le pop-up de l'app, montée ici comme dans src/App.jsx
import { viderIle } from '../../src/natif/ile.js';
window.__viderIle = viderIle;

ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frClarte); ajouterSourceApp(frAvant); ajouterSourceApp(frAtelier); ajouterSourceApp(frLiaison); ajouterSourceApp(frRlf);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
document.body.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Inter VRM", Inter, system-ui, sans-serif';
const SOMBRE = P.get('theme') === 'dark';
const C_RG = SOMBRE ? { bg: '#1C1C20', card: '#2A2A2F', text: '#F4F4F5', muted: '#A1A1AA', border: 'rgba(255,255,255,.10)', accent: '#F4F4F5', onAccent: '#16181D' }
  : { bg: '#DFE1E5', card: '#FFFFFF', text: '#16181D', muted: '#5F6670', border: 'rgba(0,0,0,.10)', accent: '#3D4B5B', onAccent: '#FFFFFF' };
// Une « photo » neutre : un studio gris, une lumière douce, un bloc arrondi flou (aucun dessin d'article) — rendue en PNG
// (l'île n'accepte que https, /exemple/ ou une image PNG/JPEG/WebP en base64).
const PNG = {};
const photo = (i) => { if (PNG[i]) return PNG[i]; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
  const g = x.createRadialGradient(80, 56, 4, 80, 64, 120); g.addColorStop(0, `hsl(${210 + i * 9},8%,${88 - i * 4}%)`); g.addColorStop(1, `hsl(${210 + i * 9},6%,${52 - i * 5}%)`);
  x.fillStyle = g; x.fillRect(0, 0, 160, 160); x.filter = 'blur(4px)'; x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(80, 122, 54, 9, 0, 0, 7); x.fill();
  x.fillStyle = `hsl(${200 + i * 20},5%,${30 + i * 18}%)`; x.beginPath(); x.roundRect(42, 52, 76, 64, 16); x.fill();
  return (PNG[i] = c.toDataURL('image/png')); };
const T0 = Date.now() - 3600e3;
const store = {
  vrm_fiches_neuves: { e1banc: { id: 'e1banc', numero: '215', origine: 'en-attente', titre: 'Samba OG noir T40', marque: 'Adidas', taille: '40', etat: 'Très bon état', couleurs: ['Noir'],
    prix: 45, posteAt: new Date(T0).toISOString(), creeAt: new Date(T0).toISOString(), photosOrigine: [photo(0), photo(1)] } },
  vinted_annonce_numeros: { '5200000001': { numero: '412', title: 'Gel-Lyte III gris T41', photo: photo(2) }, '5200000002': { numero: '412', title: 'Gel-Lyte III gris T41 (2e compte)', photo: photo(3) } },
  vinted_buyprice_by_num: {}, vinted_sale_overrides: {}, vrm_lbc_liens: {}, vrm_vc_liens: {}, vrm_vc_numeros: {}, vrm_en_attente_reponses: {}, vrm_marquer_photos: { actif: false },
};
window.__jobs = {};
const relireFile = () => { try { window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); } catch (_) {} };
window.__poserJob = (cle, champs) => { window.__jobs = { ...window.__jobs, [cle]: { ...(window.__jobs[cle] || {}), ...champs, maj: Date.now() } }; relireFile(); };
const deps = {
  load: (k, d) => (store[k] === undefined ? d : store[k]), save: (k, v) => { store[k] = v; },
  emettreClesRelues: () => {}, cleNum: (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; },
  STUDIO_BASE: { url: location.origin, auth: () => ({}) },
  lireSitesEA: async () => ({ leboncoin: { ids: new Set(), titres: {} }, vestiaire: { ids: new Set(), titres: {} }, ebay: new Set(), empreintes: { leboncoin: {}, vestiaire: {} } }),
  lireComptesVintedEA: async () => [{ uid: '9100001', nom: 'atelier.nord' }],
  useComptesBloques: () => ({ etats: {}, bloques: new Set() }),
  poserPrixMiniLigne: async () => true, askConfirm: async () => true,
  lireFileAussi: async () => window.__jobs,
  mettreEnFileAussi: async (d) => {
    window.__mis = d;
    await new Promise((ok) => setTimeout(ok, 350));   // l'écriture de la ligne, comme la base
    if (window.__fileRefuse) return { ok: false, raison: 'ecriture' };
    const j = { ...window.__jobs }; for (const x of d) j[x.site + ':' + x.numero] = { site: x.site, brouillon: x.brouillon, numero: x.numero, etat: 'attente', at: Date.now(), maj: Date.now(), reponses: x.reponses || {}, pct: 0, compte: '' };
    window.__jobs = j; return { ok: true };
  },
  vcCarte: (k) => store[k] || {}, vcPoser: (k, v) => { store[k] = v; },
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; const f = { ...t[id] }; for (const [k, v] of Object.entries(ch)) { if (v === undefined) delete f[k]; else f[k] = v; } store.vrm_fiches_neuves = { ...t, [id]: f }; return true; },
};

// Le geste annulable de l'app (le vrai moteur) ; l'écriture réussit ou échoue selon `window.__ecriture`.
const gestes = creerGestes({ delaiConfirmation: 3000 });
window.__gestes = gestes;
const FeuilleBanc = ({ onClose, titre, children, ...reste }) => <Feuille ouverte onFermer={onClose} titre={titre} detente="pleine" attrs={reste}>{children}</Feuille>;
const BoutonBanc = ({ children, onClick, disabled, variante, plein, ...reste }) => <button type="button" className="n-bouton" data-n-variante="teinte" disabled={disabled} onClick={onClick} style={{ minHeight: 44, width: '100%', marginTop: 8 }} {...reste}>{children}</button>;
const Segmente = () => null;
function Fusion({ onClose }) {
  return <FeuilleFusion idFiche="5200000001" autreInitial="5200000002" fiches={store.vinted_annonce_numeros} registre={{}} vendus={new Set()} caseDe={() => ''} cleNum={deps.cleNum} proposer={(t) => t}
    Photo={(src) => <img src={src} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12, display: 'block' }}/>} Feuille={FeuilleBanc} Bouton={BoutonBanc} Segmente={Segmente}
    onFusionner={(res, ap) => {   // le branchement de src/ecrans/FichePaire.jsx
      const id = gestes.lancer({ texte: 'Fiches réunies', cles: ['vrm_fusions'], vue: () => {}, ecrire: async () => { await new Promise((ok) => setTimeout(ok, 300)); return window.__ecriture === 'ko' ? { ok: false, definitif: true, raison: 'refusé' } : { ok: true }; } });
      relierFusion(ap, gestes, id); onClose(); }}
    onClose={onClose}/>;
}
// « Relier achats et ventes » (src/RelierGlisser.jsx) branché comme src/ecrans/Comptabilite.jsx : `onRelier` lance un geste
// annulable (le vrai moteur) puis rend vrai ; `__relier` = 'ok' | 'ko' (écriture refusée par la base) | 'refus' (rien d'écrit).
const ACHATS_RG = [{ transaction_id: '8800001', title: 'Air Max 90 blanc T42', date: new Date(T0 - 864e5 * 6).toISOString(), photo: photo(5), status: 'Commande finalisée', transaction_user_status: 'completed' }];
const CIBLES_RG = [{ key: 'v:7700001', genre: 'vente', num: '233', titre: 'Air Max 90 blanc T42', photo: photo(6), ts: T0, site: 'vinted' }];
function Relier({ onClose }) {
  return <RelierGlisser achats={ACHATS_RG} liens={new Map()} cibles={CIBLES_RG} prixDe={() => 24} photoDe={(a) => a.photo} recuDe={() => true} Photo={(p) => <img {...p}/>} Icon={Icon}
    gestes={gestes} zIndex={18500} C={C_RG} onFermer={onClose}
    onRelier={async () => {
      if (window.__relier === 'refus') return false;
      gestes.lancer({ texte: 'Achat relié', cles: ['vinted_sale_overrides'], vue: () => {}, ecrire: async () => { await new Promise((ok) => setTimeout(ok, 300)); return window.__relier === 'ko' ? { ok: false, definitif: true, raison: 'refusé' } : { ok: true }; } });
      return true; }}/>;
}
// eBay : la séquence de src/ecrans/Ebay.jsx, la réponse de la route inventée (`__ebayReponse`).
window.__publierEbay = async () => {
  const voy = partir({ source: document.querySelector('[data-ebay-photos]'), photo: photo(4), numero: '318', titre: 'Puma Suede T44', sites: ['ebay'] });
  await new Promise((ok) => setTimeout(ok, 1400));
  const { code, j } = window.__ebayReponse || { code: 0, j: null };
  if (issueEbay(code, j) === 'arrive') voy.arrive('ebay', { lien: (j && j.url) || '' });
  else { const refus = !!(j && j.ok === false && code !== 0 && code !== 504 && j.reason !== 'incertain'); voy.retour('ebay', tr(refus ? 'voy.ebay.refus' : 'voy.ebay.incertain'), { libelle: tr('voy.act.pourquoi'), faire: () => {} }); }
};
function Page() {
  const [fusion, setFusion] = React.useState(false);
  const [relier, setRelier] = React.useState(false);
  window.__ouvrirFusion = () => setFusion(true);
  window.__ouvrirRelier = () => setRelier(true);
  return (<div style={{ maxWidth: 720, margin: '0 auto', paddingTop: 12 }}>
    <h1 className="n-titre-page" style={{ padding: '0 16px', font: '700 22px/1.2 system-ui', color: 'var(--n-encre)' }}>Annonces</h1>
    <DossierEnAttente deps={deps}/>
    <Groupe titre="eBay"><div data-ebay-photos="" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 16px' }}><img src={photo(4)} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }}/><span style={{ color: 'var(--n-encre)' }}>N°318 · Puma Suede T44</span></div></Groupe>
    <Groupe titre="Atelier"><Rangee titre="C’est la même paire" sousTitre="N°412 sur deux comptes" onClick={() => setFusion(true)} attrs={{ 'data-banc-fusion': '' }}/></Groupe>
    {fusion ? <Fusion onClose={() => setFusion(false)}/> : null}
    {relier ? <Relier onClose={() => setRelier(false)}/> : null}
    <Ile/>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
