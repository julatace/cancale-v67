// La page du banc scripts/bancs/retours-litiges-cas.cjs (17 déc., « Retours et litiges ») : la vue CasRetours
// (src/natif/ecrans/CasRetours.jsx) nourrie par la VRAIE règle (src/retoursLitigesCas.js) sur une base INVENTÉE, dans la FORME
// des deux résultats qu'elle assemble (`litigesDesVentes`, `retoursEnCours`). Chaque geste est RELEVÉ (window.__gestes).
//   ?jeu=plein (défaut) · vide · passu · pire   &theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import fr from '../../src/i18n/langues/fr.js';
import { poserIcone } from '../../src/natif/index.js';
import CasRetours from '../../src/natif/ecrans/CasRetours.jsx';
import { casRetoursLitiges } from '../../src/retoursLitigesCas.js';
import { retourAReceptionner } from '../../src/retoursStock.js';

ajouterSourceApp(fr);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const JEU = P.get('jeu') || 'plein';
const TITRE = 'Nike Air Max 1 bleu marine taille 42';
const carte = (tx, o = {}) => ({ cle: 'v:' + tx, plateforme: 'vinted', genre: 'probleme', tx: String(tx), num: '', titre: TITRE, limite: null, limiteTexte: '', presse: false, depassee: false, aConfirmer: false,
  preuves: { photo: { etat: 'ok', src: `/photo/${Number(String(tx).slice(-2)) || 1}.svg` } }, geste: { url: 'https://www.vinted.fr/inbox/' + tx }, ...o });
const ligne = (tx, o = {}) => ({ cle: String(tx), plateforme: 'vinted', tx: String(tx), num: null, titre: TITRE, etape: 'initie', recu: false, ancien: false, ...o });
const PLATEFORMES = [{ site: 'vinted', etat: 'lu' }, { site: 'ebay', etat: 'lu' }, { site: 'leboncoin', etat: 'jamais-vu' }, { site: 'vestiaire', etat: 'jamais-vu' }];
const L = (cartes, anciennes = []) => ({ etat: 'lu', cartes, anciennes, plateformes: PLATEFORMES, manques: ['Leboncoin', 'Vestiaire'] });
let litiges, retours;
if (JEU === 'vide') { litiges = L([]); retours = { etat: 'lu', lignes: [] }; }
else if (JEU === 'passu') { litiges = { etat: 'passu', cartes: [], anciennes: [], plateformes: [], manques: [] }; retours = null; }
else if (JEU === 'pire') {
  // Le pire cas : 40 litiges au MÊME titre, titres très longs, N° à lettres, dates limites pressées.
  const c = []; for (let i = 0; i < 40; i++) c.push(carte(String(7000 + i), { num: i % 5 ? String(100 + i) : 'B' + (2000 + i), titre: i % 3 ? TITRE : 'Jordan 1 Retro High OG Chicago Lost and Found édition 2022 taille 44,5 état neuf avec boîte d’origine',
    limite: '2026-12-' + String(18 + (i % 10)).padStart(2, '0'), limiteTexte: (18 + (i % 10)) + ' déc.', presse: i % 7 === 0 }));
  litiges = L(c); retours = { etat: 'lu', lignes: [] };
} else {
  litiges = L([
    carte('4101', { num: '12', genre: 'retour', limite: '2026-12-19', limiteTexte: '19 déc.', presse: true }),
    carte('4102', { num: '13', genre: 'probleme', limite: '2026-12-22', limiteTexte: '22 déc.' }),
    carte('4103', { num: '14', genre: 'annulation' }),
    carte('4104', { num: '15', aConfirmer: true }),
    carte('', { cle: 'mail:abc', num: '', titre: 'Asics Gel-Kayano 14 argent 42', geste: null }),
    carte('', { cle: 'ebay:R77', plateforme: 'ebay', genre: 'retour', num: '31', titre: 'Jordan 1 Retro High OG Chicago 44,5', preuves: { photo: { etat: 'ok', src: '/photo/31.svg' } }, geste: { url: 'https://www.ebay.fr/rt/R77' } }),
  ], [carte('4090', { num: '9' })]);
  retours = { etat: 'lu', lignes: [
    ligne('4101', { num: '12', etape: 'en-route' }),
    ligne('4105', { num: '16', recu: true, titre: 'New Balance 550 blanc vert 43' }),
    ligne('4106', { num: null, recu: true, titre: 'Salomon XT-6 gris 41' }),
    ligne('4107', { num: '18', etape: 'rembourse' }),
    ligne('4108', { num: '19', etape: 'initie' }),
    ligne('', { cle: 'ebay:R77', plateforme: 'ebay', returnId: 'R77', num: '31', etape: 'en-route', titre: 'Jordan 1 Retro High OG Chicago 44,5' }),
    ligne('4080', { num: '8', etape: 'rembourse', ancien: true }),
  ] };
}
const res = casRetoursLitiges({ litiges, retours, aReceptionner: retourAReceptionner });
window.__gestes = [];
window.__banc = { res: { etat: res.etat, n: res.n, groupes: Object.fromEntries(Object.entries(res.groupes).map(([g, l]) => [g, l.map((c) => ({ cle: c.cle, num: c.num, geste: c.geste, prochain: c.prochain }))])) } };
function Page() {
  return (
    <main className="n-page" style={{ maxWidth: 760, margin: '0 auto', paddingTop: 16 }}>
      <CasRetours res={res} Photo={(src) => <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>}
        onStock={(l) => window.__gestes.push(['stock', l.cle, l.num])} onRecu={(l) => window.__gestes.push(['recu', l.cle, l.num])}
        onPasAPas={(c) => window.__gestes.push(['pasapas', c.cle, null])}/>
    </main>
  );
}
window.open = (u) => { window.__gestes.push(['ouvrir', u, null]); return null; };
createRoot(document.getElementById('r')).render(<Page/>);
