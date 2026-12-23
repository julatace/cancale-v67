// La page du banc scripts/bancs/ia-trois-idees.cjs (22 déc., lot ia-trois-idees) : les VRAIS composants de src/iaConseils/
// sur des données INVENTÉES. &theme=dark. Les photos sont dessinées dans la page (canvas) : rien ne se charge du réseau.
//   1. trois conversations : un faux problème de livraison (prudence), une pression seule (douteux), un acheteur normal (rien) ;
//   2. un litige : le brouillon avec les faits inventés de l'annonce ;
//   3. « Au meilleur moment » : 25 ventes inventées (dimanche 18-21 h part en 5 j) et 12 ventes (pas assez : aucun conseil) ;
//   4. « Mettre celle-ci en premier ? » : la couverture actuelle est floue et coupée, la 2e est nette et entière ;
//   5. « Publier 20 annonces » : les cinq façons, le résumé, « Lancer » (relevé dans window.__lance, jamais envoyé).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import fr from '../../src/i18n/langues/fr.js';
import { poserIcone } from '../../src/natif/index.js';
import '../../src/design/studio.css';
import { DrapeauPrudence, ChoixMeilleurMoment, CouvertureProposee, BrouillonLitige, PublierGroupe } from '../../src/iaConseils/IaConseils.jsx';
import { meilleuresHeures } from '../../src/iaConseils/meilleuresHeures.js';

ajouterSourceApp(fr);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
window.__choisi = []; window.__ordre = []; window.__lance = []; window.__reponse = [];

const J = 86400000;
const dim19 = new Date(2026, 9, 4, 19, 0).getTime();
const ventes = [];
for (let i = 0; i < 10; i++) ventes.push({ item: 'a' + i, enLigne: dim19 + i * 7 * J, ts: dim19 + i * 7 * J + 5 * J });
for (let i = 0; i < 15; i++) { const pub = new Date(2026, 9, 6 + (i % 5), 9, 0).getTime() + Math.floor(i / 5) * 7 * J; ventes.push({ item: 'b' + i, enLigne: pub, ts: pub + 12 * J }); }
const MM = meilleuresHeures(ventes);

function photo(net) {
  const cv = document.createElement('canvas'); cv.width = 120; cv.height = 150; const c = cv.getContext('2d');
  c.fillStyle = net ? '#ECECEC' : '#B9B4AA'; c.fillRect(0, 0, 120, 150);
  if (!net) for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${(i * 37) % 255},${(i * 91) % 255},90,0.5)`; c.fillRect((i * 13) % 120, (i * 29) % 150, 6, 6); }
  c.save(); if (!net) c.filter = 'blur(4px)';
  c.fillStyle = '#20242C'; const [x, y, w, h] = net ? [18, 50, 84, 50] : [-20, 40, 160, 120];
  c.fillRect(x, y, w, h);
  c.fillStyle = '#FFFFFF'; for (let k = 0; k < 6; k++) c.fillRect(x + 10 + k * (w / 7), y + 14, 4, h - 28);
  c.restore();
  return cv;
}
const P1 = photo(false), P2 = photo(true);
const liste = [{ k: 'k1', u: P1.toDataURL() }, { k: 'k2', u: P2.toDataURL() }];
const chargerU = async (u) => { const cv = u === liste[0].u ? P1 : u === liste[1].u ? P2 : null; if (!cv) return null; return { cv, W: cv.width, H: cv.height, pixels: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }; };
const ARTICLES = Array.from({ length: 20 }, (_, i) => ({ id: 'n' + i, prix: 30 + i * 3 }));
const LITIGE = { messages: [{ t: 'Bonjour, la paire est arrivée abîmée, ce n’est pas conforme', deMoi: false }] };
const FAITS = { titre: 'Nike Air Max 1 blanc taille 42', defauts: [], photos: [liste[1].u], suivi: { numero: 'MR12345678', depot: '2026-12-15T09:00:00Z', livraison: '2026-12-17T15:00:00Z' } };
const H2 = { fontSize: 17, margin: '20px 0 8px' };

function Page() {
  const [ordre, setOrdre] = React.useState(['k1', 'k2']);
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px' }}>
      <h2 style={H2}>Conversations</h2>
      <section data-banc-conv="livraison"><DrapeauPrudence cle="c1" messages={[{ t: 'Bonjour, toujours dispo ?', deMoi: false }, { t: 'Il y a un problème avec la livraison, cliquez sur le lien pour confirmer', deMoi: false }]}/></section>
      <section data-banc-conv="pression"><DrapeauPrudence cle="c2" messages={[{ t: 'C’est urgent, dernière chance sinon je prends ailleurs', deMoi: false }]}/></section>
      <section data-banc-conv="normal"><DrapeauPrudence cle="c3" messages={[{ t: 'Elle taille grand ?', deMoi: false }]}/></section>
      <section data-banc-litige=""><BrouillonLitige conversation={LITIGE} faits={FAITS} ton="vous" onUtiliser={(t) => window.__reponse.push(t)}/></section>
      <h2 style={H2}>Republier plus tard</h2>
      <section data-banc-mm="ok"><ChoixMeilleurMoment r={MM} onChoisir={(t) => window.__choisi.push(t)}/></section>
      <section data-banc-mm="peu"><ChoixMeilleurMoment r={meilleuresHeures(ventes.slice(0, 12))} onChoisir={() => {}}/></section>
      <h2 style={H2}>Photos</h2>
      <section data-banc-photos={ordre.join(',')} style={{ display: 'flex', gap: 8, padding: '0 12px' }}>
        {ordre.map((k) => <img key={k} src={liste.find((x) => x.k === k).u} width="72" height="90" alt="" data-banc-photo={k}/>)}
      </section>
      <CouvertureProposee liste={liste} ordre={ordre} charger={chargerU} onOrdre={(k) => { window.__ordre.push(k); setOrdre((o) => [k, ...o.filter((x) => x !== k)]); }}/>
      <h2 style={H2}>Prêt à publier</h2>
      <PublierGroupe compte="111" articles={ARTICLES} creneaux={MM} onLancer={(plan, R) => window.__lance.push({ n: plan.plan.length, mode: R.mode })}/>
    </main>
  );
}
createRoot(document.getElementById('r')).render(<Page/>);
