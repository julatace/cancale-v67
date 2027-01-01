// La page du banc scripts/bancs/atelier-vente.cjs (9 déc., lot atelier-vente) : le VRAI atelier (src/atelier/Atelier.jsx), les VRAIES
// fonctions de photos (mise au format, marque à clé du vendeur : src/enAttente/photos.js, filigraneCle.js) et une base INVENTÉE.
// `creerArticleEnAttente` suit la règle de l'app (src/App.jsx) : N° = le plus haut servi + 1, puis la marque photo par photo
// (`surMarque`), chaque appel noté dans `window.__creations` (le banc vérifie que RIEN n'est créé avant SON geste).
// `window.__tenirMarque` : le banc retient chaque marque (une photo à la fois). `navigator.share` est noté (`window.__partages`).
// ?theme=dark · ?ia=1 : une API Prompt simulée (texte seul ; `window.__iaReponse`).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frATV from '../../src/i18n/langues/fr/atelierVente.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';   // (12 déc.) « Pourquoi ? » de la feuille des photos
import { poserIcone } from '../../src/natif/index.js';
import AtelierVente from '../../src/atelier/Atelier.jsx';
import { poserAppareilPartout } from '../../src/atelier/appareilPartout.js';   // (31 déc.) posé comme dans l'app (src/main.jsx)
import { EVT_ATELIER_VENTE, ouvrirAtelierVente } from '../../src/atelier/ouvrir.js';
import { marquerPhotosCle, lireMarqueCleImage } from '../../src/enAttente/photos.js';
import { marquerSortiesDossier } from '../../src/sortieMarquee.js';   // (12 déc.) la porte de sortie de l'app : marquées, relues
import { nouvelId } from '../../src/enAttente/filigraneCle.js';
import { publierAbonnement } from '../../src/abonnement/etatAbonnement.js';
import '../../src/abonnement/porteIa.js';   // (24 déc.) la porte de l'IA, posée comme dans l'app (src/main.jsx) : l'offre publiée ci-dessous l'ouvre

poserAppareilPartout();
ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frATV); ajouterSourceApp(frClarte);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
// (22 déc., train ext 11 — offres finales) le filigrane de VRM est dans Tout VRM (src/abonnement/filigraneOffre.js) : ce banc juge
// le MARQUAGE, il sert donc la réponse « Tout VRM » du serveur, comme outils/serie et outils/en-attente (?plan=aucun : pas lue).
if (P.get('plan') !== 'aucun') publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active', obligatoire: true });

// La caméra en direct n'est demandée QUE par le viseur du studio (11 déc.) : sans ?camera=1, elle est refusée (le banc compte
// les demandes) ; avec ?camera=1, la fausse caméra de Chromium (--use-fake-device-for-media-stream) répond.
// (12 déc., studio-qualite) chaque demande est notée TELLE QUELLE (`__contraintes` : le micro n'est jamais demandé).
window.__getUserMedia = 0; window.__flux = []; window.__contraintes = [];
// Aucun enregistrement : toute construction d'un MediaRecorder est comptée (le voyant d'enregistrement n'a aucune raison d'être).
window.__enregistreurs = 0; try { const MR = window.MediaRecorder; if (MR) window.MediaRecorder = function (...a) { window.__enregistreurs++; return new MR(...a); }; } catch (_) {}
try { if (navigator.mediaDevices) { const vrai = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async (c) => { window.__getUserMedia++; try { window.__contraintes.push(JSON.parse(JSON.stringify(c))); } catch (_) { window.__contraintes.push(null); } if (P.get('camera') === '1') { const f = await vrai(c); window.__flux.push(f); return f; } const e = new Error('interdit'); e.name = 'NotAllowedError'; throw e; }; } } catch (_) {}
// La feuille de partage du téléphone (« Enregistrer N images »).
window.__partages = [];
navigator.canShare = (d) => !!(d && d.files && d.files.length);
navigator.share = async (d) => { window.__partages.push((d.files || []).map((f) => f)); };

// L'IA simulée (Chrome d'ordinateur) : texte seul, la réponse posée par le banc.
if (P.get('ia') === '1') {
  window.LanguageModel = {
    availability: async (o) => (o && o.expectedInputs && o.expectedInputs.some((x) => x.type === 'image') ? 'unavailable' : 'available'),
    create: async () => ({ prompt: async (texte) => { window.__iaTextes = [...(window.__iaTextes || []), String(texte)]; return JSON.stringify(window.__iaReponse || {}); }, destroy() {} }),
  };
}

const CLE = 'a1'.repeat(32);
const store = { vrm_fiches_neuves: { e228: { id: 'e228', numero: '228', origine: 'en-attente', titre: 'Asics Gel 1130', marque: 'Asics', taille: '43', creeAt: '2026-11-30T10:00:00Z' } },
  vinted_used_numeros: ['1', '2', '5', '228', '229', '230'], vrm_cle_marque: { v: 1, cle: CLE }, vrm_marquer_photos: null,
  ...(P.get('moi') === '1' ? { vrm_numero_ecrit: { actif: true } } : {}) };
// (12 déc., studio-qualite) ?pel=1 : des articles en attente — 228 (à poster) et 231 (posté, pas vu) PAS en ligne ; 232 porté par
// une annonce (en ligne : jamais listé) ; 233 retiré ; 240 n'est pas une fiche du studio. Leurs photos sont servies par le banc.
if (P.get('pel') === '1') {
  store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves,
    e231: { id: 'e231', numero: '231', origine: 'en-attente', creeAt: '2026-12-10T10:00:00Z', posteAt: '2026-12-11T10:00:00Z', depot: { photos: ['a', 'b'] } },
    e232: { id: 'e232', numero: '232', origine: 'en-attente', creeAt: '2026-12-09T10:00:00Z', depot: { photos: ['a'] } },
    e233: { id: 'e233', numero: '233', origine: 'en-attente', creeAt: '2026-12-08T10:00:00Z', retireeAt: '2026-12-09T10:00:00Z', depot: { photos: ['a'] } },
    e240: { id: 'e240', numero: '240', origine: 'stock', creeAt: '2026-12-08T10:00:00Z', depot: { photos: ['a'] } } };
  store.vrm_fiches_neuves.e228 = { ...store.vrm_fiches_neuves.e228, depot: { photos: ['a', 'b', 'c'] } };
  store.vinted_annonce_numeros = { 9001: { numero: '232' } };
  store.vinted_used_numeros = [...store.vinted_used_numeros, '231', '232', '233', '240'];
}
window.__finales = [];
window.__creations = []; window.__modifs = [];
const M = {
  STUDIO_BASE: { url: location.origin, auth: (x) => ({ ...(x || {}) }), entete: () => ({}), withOwner: (r) => r, conflit: () => false },
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; }, emettreClesRelues: () => {},
  // (17 déc., studio-suite) Comme l'app : la valeur EN ATTENTE de `save` (le banc studio-suite écrit comme `save`, 500 ms : `window.__lirePublie`).
  chargerPublie: (k, d) => { const v = window.__lirePublie ? window.__lirePublie(k) : store[k]; return v === undefined || v === null ? d : v; },
  cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, ''),
  lireComptesVintedEA: async () => [{ uid: '9100001', nom: 'atelier.nord' }],
  // (14 déc.) `window.__creerReel` (banc atelier-filigrane-reel) : le VRAI `creerArticleEnAttente` d'App.jsx, sur CE magasin.
  creerArticleEnAttente: async (c) => { if (window.__creerReel) return window.__creerReel(c, store);
    window.__creations.push({ n: (c.photos || []).length, at: Date.now(), atelier: c.atelier || '', numeroSaisi: c.numeroSaisi || '', note: c.description || '' });
    // (11 déc., studio) « Je numérote » : SON N° tapé (refusé s'il est déjà servi), sinon le plus haut servi + 1 (prochainLibre).
    const saisi = String(c.numeroSaisi || '').trim();
    if (saisi && store.vinted_used_numeros.includes(saisi)) return { ok: false, raison: 'pris' };
    const numero = saisi || String(Math.max(0, ...store.vinted_used_numeros.map((x) => parseInt(x, 10)).filter(Number.isFinite)) + 1);
    store.vinted_used_numeros = [...store.vinted_used_numeros, numero];
    const id = 'f' + numero;
    const fiche = { id, numero, origine: 'en-attente', creeAt: new Date().toISOString(), titre: '', marque: '', description: c.description || '', marqueId: 400000 + Number(numero), atelier: c.atelier || '', numeroPar: saisi ? 'moi' : 'vrm', depot: { photos: (c.photos || []).map((_, i) => 'p' + i) } };
    store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, [id]: fiche };
    let finales = c.photos;
    if (c.marquer !== false && c.photos.length) {
      const out = [];
      for (let i = 0; i < c.photos.length; i++) {
        if (window.__tenirMarque) await window.__tenirMarque();
        const m = await marquerPhotosCle([c.photos[i]], { cle: CLE, id: fiche.marqueId });
        if (!m) { out.length = 0; break; }
        out.push(m[0]); if (c.surMarque) c.surMarque(i + 1, c.photos.length, m[0], numero);
      }
      if (out.length === c.photos.length) { finales = out; fiche.marquees = true; }
    }
    window.__creations[window.__creations.length - 1].numero = numero;
    window.__finales = finales;
    return { ok: true, numero, id, fiche, photosOk: true, finales };
  },
  // (12 déc., studio-qualite) LA porte de sortie (galerie, partage) : la VRAIE règle de l'app (src/sortieMarquee.js), comme App.jsx.
  marquerSortiesDossier: (numero, imgs) => marquerSortiesDossier({ imgs, numero, M: { load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; }, emettre: () => {} },
    cle: () => CLE, marquer: marquerPhotosCle, lire: lireMarqueCleImage, nouvelId }),
  // (14 déc.) « Mes articles » : la lecture des autres sites et les vignettes posées par le banc (`window.__sitesEA`, `window.__vignettes`).
  lireSitesEA: async () => (window.__sitesEA === undefined ? null : window.__sitesEA),
  lireVignettesArticles: async () => window.__vignettes || {},
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; window.__modifs.push({ id, ...ch }); store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; },
};
window.__store = store;
window.__ouvrir = (o) => ouvrirAtelierVente(o || { appareil: true });
// Relire la marque d'un fichier partagé (preuve que la marque à clé est VRAIMENT posée) : { etat, id } ou null.
window.__lireMarque = async (i, j) => { const f = window.__partages[i][j]; return lireMarqueCleImage(f, CLE); };
// (11 déc.) Relire la marque d'une image de la page (dataURL ou adresse) : l'image AFFICHÉE et celle ÉCRITE au dossier.
window.__lireMarqueSrc = async (src) => lireMarqueCleImage(src, CLE);

function Hote() {
  const [e, setE] = React.useState({ ouverte: false, depart: null, n: 0 });
  React.useEffect(() => { const f = (x) => setE((o) => ({ ouverte: true, depart: x.detail || {}, n: o.n + 1 })); window.addEventListener(EVT_ATELIER_VENTE, f); return () => window.removeEventListener(EVT_ATELIER_VENTE, f); }, []);
  return <AtelierVente key={e.n} M={M} ouverte={e.ouverte} depart={e.depart} onFermer={() => setE((o) => ({ ...o, ouverte: false }))}/>;
}
function Page() {
  return (<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh', background: 'var(--n-fond)' }}>
    <div style={{ padding: 16 }}><button type="button" data-banc-ouvrir="" onClick={() => window.__ouvrir()}>+</button></div>
    <Hote/>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
