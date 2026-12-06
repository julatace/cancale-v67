// ── outils/avant-publier/banc.jsx — le banc de « Avant de publier » (hors du paquet de prod) ──
// Les VRAIS composants (src/publier/, src/depot/PreparerFiche.jsx) avec des données INVENTÉES (aucune vraie donnée : le dépôt
// est public). Construit par esbuild et servi par `node scripts/bancs/avant-publier.cjs`. (30 nov.) Le dossier « À publier »
// est remplacé par « En attente » : son article (bloc + file « Autres sites ») est jugé par scripts/bancs/en-attente.cjs.
//   ?vue=preparer · feuille · annonce   &theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frDepot from '../../src/i18n/langues/fr/depot.js';
import frAvant from '../../src/i18n/langues/fr/avantPublier.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import { poserIcone, Page } from '../../src/natif/index.js';
import PreparerFiche from '../../src/depot/PreparerFiche.jsx';
import { BlocAvantPublier, RelierAchatFeuille } from '../../src/publier/AvantPublier.jsx';
import { poserOutilsAchat } from '../../src/publier/outilsAchat.js';
import '../natif-galerie/galerie.css';

ajouterSourceApp({ ...frNatif, ...frClarte, ...frDepot, ...frAvant });
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null; return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const VUE = P.get('vue') || 'preparer';
const photo = (t, f = 0) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><rect width="90" height="120" fill="hsl(${t} 30% 84%)"/><path d="M10 78c8-3 16-13 23-21 5 7 12 10 21 11 10 2 18 5 18 11v4H10z" fill="hsl(${t} 36% ${f ? 34 : 46}%)"/></svg>`);

// Des achats inventés : 50 « identiques », deux autres.
const achats = [
  ...Array.from({ length: 6 }, (_, i) => ({ transaction_id: String(9000000 + i), title: 'Nike Air Force 1 blanc 42', date: new Date(Date.UTC(2026, 10, 20 - i)).toISOString(), price: { amount: '40.00', currency_code: 'EUR' }, status: 'Commande finalisée', ph: photo(200 + i * 9) })),
  { transaction_id: '9100000', title: 'Adidas Samba OG blanc 42', date: '2026-11-02T10:00:00Z', price: { amount: '52.00', currency_code: 'EUR' }, status: 'Commande finalisée', ph: photo(30) },
  { transaction_id: '9100001', title: 'Asics Gel-Kayano 14 argent 43', date: '2026-10-28T10:00:00Z', price: { amount: '61.50', currency_code: 'EUR' }, status: 'Commande finalisée', ph: photo(120) },
];
const outils = { charger: () => Promise.resolve(achats), liens: new Map(), marqueDe: (t) => ['nike', 'adidas', 'asics'].find((m) => String(t).toLowerCase().includes(m)) || null,
  couleursDe: (t) => ['blanc', 'argent'].filter((c) => String(t).toLowerCase().includes(c)), modeleDe: null, proposition: (a) => ({ source: 'recu', tx: a.transaction_id, centimes: 4590 }),
  accNom: () => 'compte_banc', photoDe: (a) => a.ph, estLot: () => false };
poserOutilsAchat(outils);
const reglages = { autoAccepte: true, paliers: { actif: true, paliers: [50, 80, 100] }, agentActif: false };
const confirmer = () => Promise.resolve(true);
const at = '2026-11-28T09:00:00Z';
function Vue() {
  if (VUE === 'preparer') return <PreparerFiche fiche={{ id: 'n1', numero: '217', titre: 'Nike Air Force 1 blanche', marque: 'Nike', taille: '42', prix: 80, etat: 'Très bon état', depot: { photos: ['a', 'b'], couverture: 'a' } }}
    lireStudio={() => Promise.resolve({ photos: [{ id: 'a', img: photo(210) }, { id: 'b', img: photo(212, 1) }] })} modeles={[]} onEnregistrer={() => true} onFermer={() => {}} onAvant={() => true} lireReglage={(k, d) => ({ vinted_offres_auto: true, vinted_offres_paliers: { actif: true } })[k] ?? d} confirmer={confirmer}/>;
  if (VUE === 'feuille') return <RelierAchatFeuille outils={outils} cible={{ titre: 'Nike Air Force 1 blanc 42', taille: '42', dateRef: '2026-11-28T10:00:00Z' }} onRelier={() => true} onFermer={() => {}}/>;
  if (VUE === 'annonce') return <Page titre="N° 217"><BlocAvantPublier fiche={{ numero: '217', buyFromId: '9000000', buyFrom: { recu: true }, buyPrice: '45,90', buyPriceSource: 'recu', min: '60', minAt: at }} prixC={8000} reglages={reglages} confirmer={confirmer} onRelier={() => {}} onMini={() => true}/></Page>;
  return null;
}
createRoot(document.getElementById('r')).render(<Vue/>);
