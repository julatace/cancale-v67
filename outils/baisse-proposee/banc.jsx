// La page du banc scripts/bancs/baisse-proposee.cjs (1er déc., lot baisse-notif) : l'écran Annonces natif avec la carte
// « Baisses proposées » (src/natif/ecrans/BaissesProposees.jsx) en tête, nourrie par les VRAIES règles (src/articles/,
// src/plusVue.js, src/baisseProposee.js) sur une base INVENTÉE. Chaque geste est RELEVÉ (window.__gestes), jamais envoyé.
//   &theme=dark
//   &porte=non  (1er déc., agir-connecte-partout) l'extension n'est PAS connectée à ce compte : la porte refuse « Baisser ».
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp, tr } from '../../src/i18n/index.js';
import fr from '../../src/i18n/langues/fr.js';
import { poserIcone } from '../../src/natif/index.js';
import VueAnnonces from '../../src/natif/ecrans/Annonces.jsx';
import { BaissesProposees } from '../../src/natif/ecrans/BaissesProposees.jsx';
import { annoncesVinted } from '../../src/articles/sources.js';
import { construireArticles, filtrerArticles, compterArticles, trierArticles, NOM_SITE } from '../../src/articles/modele.js';
import { plusVue, jourParisMs } from '../../src/plusVue.js';
import { propositionsBaisse } from '../../src/baisseProposee.js';
import { LogoSite } from '../../src/natif/LogoSite.jsx';
import { cleCourte } from '../../src/agir/court.js';
import '../../src/agir/agir.css';

ajouterSourceApp(fr);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const J = 24 * 3600e3, NOW = Date.now();
const item = (i, prix, extra = {}) => ({ id: String(20000 + i), title: 'Nike Air Max 1 bleu marine taille 42', photo: `/photo/${i}.svg`, price: prix, size: '42',
  condition: 'Très bon état', brand: 'Nike', createdTs: NOW - 40 * J, favourites: 0, views: 30, url: '', ...extra });
// Six annonces au MÊME titre : 1 à 4 plus vues depuis 6 à 9 j (relevés LUS), 5 encore vue, 6 sans relevé (« pas su »).
const c111 = [item(1, 60), item(2, 45), item(3, 80), item(4, 38), item(5, 70), item(6, 55)];
const comptes = [{ uid: '111', pseudo: 'atelier.nord', ok: true, lu: NOW - 18 * 60e3, enLigne: c111, aConfirmer: [], masquees: [], brouillons: [] }];
const annonces = annoncesVinted(comptes);
// Achats et prix mini : 20001 achat 30 (plancher 33) ; 20002 prix mini 44 (−5 % ⇒ 42 remonté à 44) ; 20003 achat 50 ; 20004 ni l'un ni l'autre.
const fiches = { 20001: { numero: '1', buyPrice: '30' }, 20002: { numero: '2', buyPrice: '20', min: '44' }, 20003: { numero: '3', buyPrice: '50' }, 20004: { numero: '4', buyPrice: '' }, 20005: { numero: '5', buyPrice: '30' }, 20006: { numero: '6', buyPrice: '30' } };
const M = construireArticles({ annonces, fiches, faits: {}, achatsParNum: {}, slots: {}, aVinted: true });
const euros = (x) => (Math.round(x * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Math.round(x * 100) / 100) ? 0 : 2 }) + ' €';
const auj = jourParisMs(NOW);
const serie = (plat, vues) => [{ t: auj - (plat + 3) * J, v: vues - 9 }, { t: auj - plat * J, v: vues }, { t: auj, v: vues }];
const SERIES = { 20001: serie(9, 40), 20002: serie(6, 22), 20003: serie(7, 61), 20004: serie(8, 15), 20005: [{ t: auj - 6 * J, v: 10 }, { t: auj, v: 30 }] };
const joursDe = (x) => { const s = SERIES[x.id]; const r = s ? plusVue(s, { jours: 5, maintenant: NOW }) : null; return r && r.etat === 'plus' ? r.jours : null; };
window.__gestes = [];
window.__banc = {};

function Page() {
  const [jamais, setJamais] = React.useState({});
  const props = React.useMemo(() => propositionsBaisse(M.articles, { joursDe, jamais, maintenant: NOW }), [jamais]);
  window.__banc.props = props.map((p) => ({ cle: p.cle, prixC: p.prixC, vouluC: p.vouluC, jours: p.jours, plancher: p.plancher && p.plancher.c }));
  const opts = { maintenant: NOW, seuil: 30 };
  const [filtre, setFiltre] = React.useState({ site: 'tous', etat: 'enligne' });
  const liste = trierArticles(filtrerArticles(M.articles, { ...opts, ...filtre }));
  const porteNon = P.get('porte') === 'non';
  const juger = porteNon ? () => ({ ok: false, raison: 'pas-ouvert' }) : null;
  return <VueAnnonces enAttente={<BaissesProposees propositions={props} euros={euros} juger={juger} texteRaison={(v) => tr(cleCourte(v))} texteLong={() => 'phrase longue'}
      onBaisser={(p) => window.__gestes.push(['baisser', p.cle, p.vouluC])}
      onJamais={(p) => { window.__gestes.push(['jamais', p.cle]); setJamais((j) => ({ ...j, [p.cle]: NOW })); }}/>}
    articles={liste} comptes={compterArticles(M.articles, opts)} filtre={filtre} onFiltre={setFiltre} sites={['vinted']} filtreSite={false}
    actions={[]} onAction={() => {}} onFait={async () => ({ ok: true })} onPrix={() => {}} onRelier={() => {}} onFiche={() => {}}
    Logo={(s) => <LogoSite site={s}/>} euros={euros} depuisTexte={(ms) => tr('egalite.jours', { n: Math.floor((NOW - ms) / J) })} nomSite={(s) => NOM_SITE[s]} Icon={Icon}/>;
}
createRoot(document.getElementById('r')).render(<Page/>);
