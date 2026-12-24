// ── outils/maq-espace/ecran.jsx — MAQUETTE « tableau de bord en tête d'un espace » (24 déc. 2026), hors du paquet de prod ──
// Monte les VRAIS composants (src/navigation/EspaceUI.jsx `BandeauEspace`, src/navigation/TableauBordEspace.jsx) avec des DONNÉES
// INVENTÉES (le dépôt est public) — textes en dur TOLÉRÉS pour la maquette (consigne du 24 déc.). ?vue=vinted|ebay · ?theme=dark|light.
// Jugé / photographié par scripts/bancs/maq-espace.cjs.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr.js';
import { poserIcone } from '../../src/natif/index.js';
import '../../src/natif/jetons.css';
import '../../src/natif/index.js';
import { BandeauEspace } from '../../src/navigation/EspaceUI.jsx';
import { TableauBordEspace } from '../../src/navigation/TableauBordEspace.jsx';

ajouterSourceApp(frNatif);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null; return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
const sombre = P.get('theme') === 'dark';
document.documentElement.setAttribute('data-theme', sombre ? 'dark' : 'light');
const vue = P.get('vue') === 'ebay' ? 'ebay' : 'vinted';

// Les cases inventées de chaque site (maquette). `n` : undefined (on lit) · null (« — », pas su) · nombre. `action` : un geste à faire.
const CASES = {
  vinted: {
    autres: ['ebay'],
    titre: 'Sur Vinted — tout en détail (maquette)',
    cases: [
      { cle: 'annonces', lib: 'En ligne', n: 142, sous: '4 à confirmer', icone: 'tag' },
      { cle: 'ventes', lib: 'À envoyer', n: 3, action: true, icone: 'truck' },
      { cle: 'achats', lib: 'À retirer', n: 2, icone: 'box' },
      { cle: 'encours', lib: 'Ventes en cours', n: 6 },
      { cle: 'attente', lib: 'Argent en attente', n: 318, unite: '€' },
      { cle: 'messages', lib: 'Messages non lus', n: 5, icone: 'chat' },
      { cle: 'offres', lib: 'Offres sans réponse', n: 4 },
      { cle: 'favoris', lib: 'Nouveaux favoris', n: 12 },
      { cle: 'republier', lib: 'À republier', n: null },
    ],
  },
  ebay: {
    autres: ['vinted'],
    titre: 'Sur eBay — tout en détail (maquette)',
    cases: [
      { cle: 'annonces', lib: 'En ligne', n: 58, sous: 'à jour', icone: 'tag' },
      { cle: 'ventes', lib: 'À envoyer', n: 1, action: true, icone: 'truck' },
      { cle: 'encours', lib: 'Ventes en cours', n: 3 },
      { cle: 'litiges', lib: 'Retours et litiges', n: 1 },
      { cle: 'attente', lib: 'Argent en attente', n: 540, unite: '€' },
      { cle: 'messages', lib: 'Messages non lus', n: 3, icone: 'chat' },
      { cle: 'offres', lib: 'Offres', n: 2 },
      { cle: 'observateurs', lib: 'Observateurs', n: 14 },
      { cle: 'verse', lib: 'Versé ce mois', n: 1240, unite: '€' },
    ],
  },
};
const D = CASES[vue];

// Un rappel (muet) de la barre du site, pour le contexte — ce n'est pas l'objet de la maquette.
const ONGLETS = vue === 'ebay'
  ? ['Annonces', 'Commandes', 'Messages', 'Offres', 'Retours']
  : ['Annonces', 'Ventes', 'Achats', 'Messages', 'Favoris'];

function Maquette() {
  return (
    <div className="vrm-app-shell" style={{ background: 'var(--n-fond)', minHeight: '100vh' }}>
      <div className="vrm-main" style={{ maxWidth: 1200, margin: '0 auto' }}>
        <BandeauEspace site={vue} autres={D.autres} onRetour={() => {}} onAutre={() => {}} onPlus={() => {}} plusOuvert={false} Icone={Icon}/>
        <TableauBordEspace site={vue} titre={D.titre} cases={D.cases} onOuvrir={() => {}} Icone={Icon}/>
        <div aria-hidden="true" style={{ display: 'flex', gap: 18, padding: '18px 16px 8px', flexWrap: 'wrap' }}>
          {ONGLETS.map((o, i) => (
            <span key={o} style={{ font: 'var(--n-t-controle)', color: i === 0 ? 'var(--n-accent)' : 'var(--n-encre-3)', fontWeight: i === 0 ? 600 : 400 }}>{o}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById('r')).render(<Maquette/>);
