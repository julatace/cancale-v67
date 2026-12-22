// La page du banc scripts/bancs/publier-seul.cjs (22 déc. soir, décision de Julien « 100 % autonome ») : Réglages → « Publier tout
// seul » (offre à 20 € : interrupteurs ; offre à 10 € : fermé), SA marge, le prix proposé (marge, estimation « à vérifier »), le
// brouillon « il reste : la taille », et la fin « Publié tout seul » avec « Annuler » (file INVENTÉE). ?theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp, tr } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frAV from '../../src/i18n/langues/fr/atelierVente.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import frAnn from '../../src/i18n/langues/fr/annonceVinted.js';
import { poserIcone } from '../../src/natif/index.js';
import ReglagesPublier from '../../src/publier/ReglagesPublier.jsx';
import FinPublication from '../../src/publier/FinPublication.jsx';
import { PrixPropose } from '../../src/publier/AnnonceAutonome.jsx';
import { prixDepart } from '../../src/publier/prixDepart.js';
import '../../src/enAttente/fiche-guidee.css';
import '../../src/natif/jetons.css';
import '../../src/natif/complements.css';

ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frAV); ajouterSourceApp(frClarte); ajouterSourceApp(frAnn);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const COMPTES = [{ site: 'vinted', uid: '101', login: 'boutique_lea' }, { site: 'vinted', uid: '202', login: 'lea_sneakers' }];
// Une file INVENTÉE (jamais la base) : `window.__file` — l'audit du banc la lit.
window.__file = {};
const M = { cleNum: (x) => String(x == null ? '' : x).trim().toUpperCase(), load: () => ({}),
  lireFileAussi: async () => window.__file,
  mettreEnFileAussi: async (dem) => { for (const d of dem) window.__file[d.site + ':' + String(d.numero).toUpperCase()] = { etat: 'attente', at: Date.now(), site: d.site, numero: d.numero, compte: d.compte }; return { ok: true }; },
  annulerFileAussi: async (cles) => { for (const k of cles) if (window.__file[k]) window.__file[k] = { ...window.__file[k], etat: 'annule' }; return { ok: true }; } };
function Page() {
  const [reg, setReg] = React.useState({ seul: ['vinted:101'], marge: 1.5 });
  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '16px 0', display: 'grid', gap: 12 }} data-banc-pret="">
      <div data-banc-offre="pro"><ReglagesPublier valeur={reg} onChange={setReg} comptes={COMPTES} abonnement={{ ok: true, plan: 'pro' }}/></div>
      <div data-banc-offre="extension"><ReglagesPublier valeur={{}} onChange={() => {}} comptes={COMPTES.slice(0, 1)} abonnement={{ ok: true, plan: 'extension' }}/></div>
      <PrixPropose p={prixDepart({ marque: 'Nike' }, [], { prixAchat: 30, marge: reg.marge })} onPrendre={() => {}}/>
      <PrixPropose p={prixDepart({ marque: 'Nike' }, [], { estimationIA: 62 })} onPrendre={() => {}}/>
      <p className="na-note na-seul" role="status" data-na-seul="brouillon" data-na-seul-champ="taille">{tr('na.seul.brouillon', { champ: tr('ea.pret.champ.taille') })}</p>
      <FinPublication M={M} fiche={{ id: 'f12', numero: '12', titre: 'Nike Air Max 90' }} compte="101" onMain={() => {}} auto onAuto={() => { window.__auto = (window.__auto || 0) + 1; }} onModifier={() => {}}/>
    </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
