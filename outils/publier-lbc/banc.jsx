// La page du banc scripts/bancs/publier-lbc-progression.cjs (19 déc., ext. 5.722.0 `gesteappris`) : la feuille « Publier sur
// Leboncoin » (src/enAttente/PublierAussi.jsx) dans chacun de ses états, sur un article INVENTÉ (aucune donnée réelle).
// ?etat=pret|encours|fait|arrete&theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frAvant from '../../src/i18n/langues/fr/avantPublier.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import { poserIcone } from '../../src/natif/index.js';
import PublierAussi from '../../src/enAttente/PublierAussi.jsx';

ajouterSourceApp(frNatif); ajouterSourceApp(frAvant); ajouterSourceApp(frClarte);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const ETAT = P.get('etat') || 'pret';
const T0 = Date.now() - 600e3;
const brouillon = { id: 'e0banc', numero: '215', origine: 'en-attente', titre: 'Nike Air Max 90 blanc T42', marque: 'Nike', taille: '42', etat: 'Très bon état', prix: 59,
  categorie: 'Chaussures', couleur: 'Blanc', description: 'Portées quelques fois, très propres.', creeAt: new Date(T0).toISOString() };
const pas = (ks) => Object.fromEntries(ks.map((k, i) => [k, T0 + i * 20000]));
const TOUTES = ['verifie', 'onglet', 'compte', 'photos', 'champs', 'relu', 'publie', 'retenue'];
const tache = {
  pret: null,
  encours: { site: 'leboncoin', brouillon: 'e0banc', numero: '215', etat: 'en-cours', at: T0, maj: T0, etapes: pas(TOUTES.slice(0, 4)) },
  fait: { site: 'leboncoin', brouillon: 'e0banc', numero: '215', etat: 'fait', at: T0, maj: T0, id: '2999000101', lien: 'https://www.leboncoin.fr/ad/x/2999000101', etapes: pas(TOUTES) },
  arrete: { site: 'leboncoin', brouillon: 'e0banc', numero: '215', etat: 'arrete', code: 'bouton-absent', at: T0, maj: T0, etapes: pas(TOUTES.slice(0, 5)),
    raison: 'le bouton attendu n’est pas sur la page — arrêté avant « Publier » (Continuer)' },   // la phrase de l'extension : jamais montrée telle quelle
}[ETAT];
const taches = tache ? { 'leboncoin:215': tache } : {};
window.__mis = null;
createRoot(document.getElementById('r')).render(<PublierAussi seul="leboncoin" brouillon={brouillon} photosN={3} cleNum={(v) => String(v)} taches={taches}
  onMettre={async (l) => { window.__mis = l; return { ok: true }; }} onFermer={() => { window.__ferme = true; }}/>);
