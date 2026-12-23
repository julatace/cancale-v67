// La page du banc scripts/bancs/ia-cinq-idees.cjs (22 déc.) : les pièces de src/iaCinq/IaCinq.jsx nourries par les VRAIES
// règles (src/iaCinq/*.js) sur des données INVENTÉES. Chaque geste est RELEVÉ (window.__gestes), jamais envoyé.  ?theme=dark &porte=non
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import fr from '../../src/i18n/langues/fr.js';
import { poserIcone } from '../../src/natif/index.js';
import { ReglageFormatColis, FormatPropose, VerifierAvantPublier, RelancerAnnonces, DoublonsAnnonces, LotsProposes, ReglageRemiseApprise } from '../../src/iaCinq/IaCinq.jsx';
import { proposerFormat } from '../../src/iaCinq/formatColis.js';
import { annoncesALancer, propositionParRegles, couvertureProposee, diagnosticAnnonce } from '../../src/iaCinq/annoncesALancer.js';
import { doublonsAnnonces } from '../../src/iaCinq/doublonsAnnonces.js';
import { lotsPossibles } from '../../src/iaCinq/lotsPossibles.js';

ajouterSourceApp(fr);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const porteEtat = P.get('porte') === 'non' ? { ok: false, raison: 'Extension pas connectée' } : { ok: true };
const porte = () => porteEtat;   // la porte de l'app (src/agir/peutAgir.js) : une fonction par ligne
window.__gestes = [];
const geste = (k) => (x) => window.__gestes.push({ k, x: x && (x.cle || x.id || '') });
const J = 864e5, NOW = Date.now();

let reglage = null;
const proposition = proposerFormat({ article: { categorie: 'Femmes > Hauts > T-shirts' } });
const annonceBrute = { titre: 'BASKET BLANCHE STYLE NIKE', description: 'Très bon état. Écris-moi au 06 12 34 56 78.', marque: 'Adidas', categorie: 'Hommes > Chaussures > Baskets', etat: 'Très bon état', prix: 45, photos: [] };
const arts = [
  { site: 'vinted', compte: '11', id: '501', enLigne: true, depuis: NOW - 34 * J, favoris: 0, vues: 120, titre: 'nike air max 90 42', description: 'Très bon état.', marque: 'Nike', modele: 'Air Max 90', couleur: 'Blanc', taille: '42', categorie: 'Baskets', photos: ['a', 'b', 'c'], prix: 64 },
  { site: 'vinted', compte: '11', id: '502', enLigne: true, depuis: NOW - 25 * J, favoris: 0, vues: null, titre: 'veste levis jean M', description: 'Porté deux fois.', marque: "Levi's", couleur: 'Bleu', taille: 'M', categorie: 'Vestes', photos: ['a', 'b'], prix: 30, scorePhoto: 0.3 },
];
const ventes = [50, 48, 52, 47, 49].map((p) => ({ prix: p, marque: 'Nike', categorie: 'Baskets' }));
const lignes = annoncesALancer(arts, { maintenant: NOW }).map((l) => { const a = arts.find((x) => x.id === l.id); return { ...l, annonce: a, proposition: propositionParRegles(a), couverture: couvertureProposee(a), diagnostic: diagnosticAnnonce(a, ventes) }; });
const groupes = doublonsAnnonces([
  { site: 'vinted', compte: '11', compteNom: 'julien.sneakers', id: '9001', enLigne: true, photos: ['p/1.jpg'] },
  { site: 'vinted', compte: '22', compteNom: 'jul.shop', id: '9002', enLigne: true, photos: ['p/1.jpg'] },
  { site: 'vinted', compte: '11', compteNom: 'julien.sneakers', id: '9003', enLigne: true, photos: ['q/1.jpg'], marqueVrm: 'K12' },
  { site: 'leboncoin', compte: 'lbc', compteNom: 'Leboncoin', id: 'L1', enLigne: true, photos: ['r/1.jpg'], marqueVrm: 'k12' },
]);
const fav = (it, prix, mini) => ({ compte: '11', receiver: '7', pseudo: 'marie', itemId: it, prix, mini, enVente: true });
const { lots } = lotsPossibles([fav('1', 40, 30), fav('2', 35, 25), fav('3', 25, 18)], { taux: 10 });
const hist = (taux, n, v) => Array.from({ length: n }, (_, i) => ({ taux, resultat: i < v ? 'vendu' : 'refuse' }));
const historique = [...hist(10, 10, 6), ...hist(15, 10, 7)];

function Page() {
  const [a, setA] = React.useState(annonceBrute);
  const [rr, setRr] = React.useState({ taux: 15, ajuster: true, min: 5, max: 30 });
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 24 }} data-ia5-banc="">
      <section data-banc="reglage"><ReglageFormatColis lire={() => reglage} ecrire={(v) => { reglage = v; window.__gestes.push({ k: 'reglage', x: v.mode }); }}/></section>
      <section data-banc="format"><FormatPropose proposition={proposition}/></section>
      <section data-banc="verifier"><VerifierAvantPublier annonce={a} onChange={(n) => { setA(n); window.__gestes.push({ k: 'corriger' }); }}/></section>
      <section data-banc="relancer"><RelancerAnnonces lignes={lignes} porte={porte} onValider={geste('valider')} onNonMerci={geste('non')} onAjusterPrix={geste('prix')}/></section>
      <section data-banc="doublons"><DoublonsAnnonces groupes={groupes} onOuvrir={geste('ouvrir')}/></section>
      <section data-banc="lots"><LotsProposes lots={lots} porte={porte} onProposer={geste('lot')}/></section>
      <section data-banc="remise"><ReglageRemiseApprise reglage={rr} historique={historique} ecrire={(v) => { setRr(v); window.__gestes.push({ k: 'remise', x: String(v.ajuster) }); }}/></section>
    </main>
  );
}
createRoot(document.getElementById('r')).render(<Page/>);
