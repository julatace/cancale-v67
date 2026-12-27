// La page du banc scripts/bancs/publications-attente.cjs (27 déc., lot publications) : la VRAIE liste (src/enAttente/Publications.jsx)
// sur une base INVENTÉE ; la file est tenue ici par les VRAIES règles (fileAussi.js, publications.js). Aucune donnée réelle.
//   ?theme=dark · ?vide=1 (rien) · ?ko=1 (la file ne se lit pas) · window.__PH (photos dessinées, posées par le banc avant la page)
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frPub from '../../src/i18n/langues/fr/publications.js';
import frSC from '../../src/i18n/langues/fr/styleClarte.js';
import { poserIcone } from '../../src/natif/index.js';
import Publications from '../../src/enAttente/Publications.jsx';
import { faLigne, faDemande } from '../../src/enAttente/fileAussi.js';
import { pbGeste } from '../../src/enAttente/publications.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frPub); ajouterSourceApp(frSC);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; return d ? <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg> : null; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
const T0 = Date.now();
const A = [['31', 'Veste en jean bleue', 42, '111', {}], ['32', 'Robe midi à fleurs', 25, '111', {}], ['33', 'Sac à main en cuir', 60, '111', { prog: { a: T0 + 2 * 3600000, e: 0, j: 0, id: 'p' } }],
  ['34', 'Blouson court noir', 55, '222', {}], ['35', 'Robe longue verte', 38, '222', { sans: 'taille' }], ['36', 'Sac bandoulière beige', 30, '', {}], ['37', 'Livre de cuisine', 9, '111', { fait: true }], ['38', 'Lampe de chevet', 22, null, {}], ['39', 'Veste sans prix', null, null, { sans: 'prix' }]];
const fiches = {}, jobs = {};
if (P.get('vide') !== '1') A.forEach(([n, titre, prix, compte, o], i) => {
  const id = `ea${n}aaaaa`;
  fiches[id] = { id, numero: n, origine: 'en-attente', titre, description: 'Très bon état, propre.', categorie: 'Femmes > Divers', marque: 'Sans marque', taille: o.sans === 'taille' ? '' : 'M', etat: 'Très bon état', couleurs: ['Bleu'], colis: 'petit', prix: prix || undefined, min: '10', compte: compte || '', creeAt: new Date(T0 - i * 60000).toISOString(), depot: { photos: ['p1'], couverture: 'p1' } };
  if (compte === null) return;
  const d = faDemande({ site: 'vinted', brouillon: id, numero: n, compte, attendre: true }, null, T0 - (20 - i) * 60000, cleNum); jobs[d.cle] = { ...d.job, ...(o.prog ? { prog: o.prog } : {}), ...(o.fait ? { etat: 'fait', id: '7000001', lien: 'https://www.vinted.fr/items/7000001', maj: T0 - 60000 } : {}) };
});
let file = { v: 1, jobs };
const store = { vrm_fiches_neuves: fiches, vinted_buyprice_by_num: {} };
window.__file = () => JSON.parse(JSON.stringify(file.jobs)); window.__store = () => JSON.parse(JSON.stringify(store)); window.__majFile = (f) => { file = { v: 1, jobs: f(window.__file()) }; window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); };
const M = {
  banc: true, cleNum, load: (k, d) => (store[k] == null ? d : store[k]), save: (k, v) => { store[k] = v; },
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; },
  lireComptesVintedEA: async () => [{ uid: '111', nom: 'boutique_un' }, { uid: '222', nom: 'boutique_deux' }],
  lireFileAussi: async () => (P.get('ko') === '1' ? null : window.__file()),
  mettreEnFileAussi: async (dem) => { const L = faLigne(file); for (const d of dem) { const x = faDemande(d, L, Date.now(), cleNum); if (!x.ok) return { ok: false, raison: x.code }; L.jobs[x.cle] = x.job; } file = L; return { ok: true }; },
  gesteFileAussi: async (g, cles, p) => { const x = pbGeste(faLigne(file).jobs, g, cles, p, Date.now()); if (!x.ok) return { ok: false, raison: x.code }; file = { v: 1, jobs: x.jobs }; return { ok: true, n: x.n, refuses: x.refuses }; },
  STUDIO_BASE: { url: '', auth: () => ({}) },
};
// Le compte 111 est ouvert dans l'onglet de son ordinateur ; 222 ne l'est pas (la VRAIE porte lit ces faits).
window.__OUVERT = '111';   // outils/publications/porte-banc.js : la porte du banc lit CE compte
const fetchVrai = window.fetch.bind(window);
window.fetch = async (u, o) => (/studio_photos_/.test(String(u)) ? new Response(JSON.stringify(Object.entries(window.__PH || {}).map(([n, p]) => ({ id: 'studio_photos_' + n, p }))), { status: 200 }) : /\/rest\//.test(String(u)) ? new Response('[]', { status: 200 }) : fetchVrai(u, o));
window.addEventListener('vrm:atelier-vente', (e) => { window.__ouvert = e.detail; });
window.addEventListener('vrm:preparer-photos', () => { window.__preparer = true; });
function Page() { const [o, setO] = React.useState(true); return <div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh', background: 'var(--n-fond)' }}><Publications M={M} ouverte={o} onFermer={() => setO(false)}/></div>; }
createRoot(document.getElementById('r')).render(<Page/>);
