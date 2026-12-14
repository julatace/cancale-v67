// ── outils/fiche-frise/ecran.jsx — LA FICHE D'UNE PAIRE, SEULE (hors du paquet de prod) ──────────────────────────────────────
// Le VRAI adaptateur (src/FichePaire.jsx), la VRAIE vue (src/natif/ecrans/Fiche.jsx) et les VRAIES règles (`articleFiche`,
// `ligneDeTemps`, `friseFiche`) sur une paire INVENTÉE (le dépôt est public). `src/App.jsx` est remplacé par un bouchon (le banc
// ne lit aucune base). Jugé par scripts/bancs/fiche-frise.cjs.
//   ?cas=vendue (défaut : achetée → versée) | passu (prouvé sans date, sources pas lues) | double (deux paires sous ce N°) | neuve (rien de prouvé)
//   &theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr.js';
import { poserIcone, Coque } from '../../src/natif/index.js';
import FichePaire from '../../src/FichePaire.jsx';
import '../natif-galerie/galerie.css';

ajouterSourceApp(frNatif);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null; return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const CAS = P.get('cas') || 'vendue';
const photo = (teinte) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${teinte} 18% 84%)"/><path d="M60 270c40-14 76-58 104-94 22 30 52 44 96 52 44 8 80 22 80 50v14H60z" fill="hsl(${teinte} 22% 38%)"/></svg>`);
const Photo = (src) => <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}/>;
const J = 86400e3, T0 = Date.now() - 40 * J;
const iso = (j, h = 10) => new Date(T0 + j * J + h * 3600e3).toISOString();
const ID = '4100012', TX = '8800012';
const etapes = {
  vendue: [
    { cle: 'achat', etat: 'fait', titre: 'Achat', evenements: [{ at: iso(0), preuve: 'achat n° 5550012', vendeur: 'vendeur_invente' }], buyFromId: '5550012' },
    { cle: 'numero', etat: 'fait', titre: 'Numéro', evenements: [{ at: iso(2), preuve: 'fiche' }] },
    { cle: 'annonces', etat: 'fait', titre: 'Annonces', evenements: [{ cle: 'en-ligne', at: iso(3), preuve: `annonce ${ID}` }, { cle: 'leboncoin', at: iso(5), preuve: 'référence VRM 12' }] },
    { cle: 'prix', etat: 'fait', titre: 'Prix', evenements: [{ at: iso(14), avant: 95, apres: 85, site: 'vinted', preuve: `annonce ${ID}` }] },
    { cle: 'offres', etat: 'fait', titre: 'Offres', evenements: [{ cle: 'offre', at: iso(18), prix: 70, sens: 'recue', statut: 'refusee', item: ID, preuve: `annonce ${ID}` }] },
    { cle: 'vente', etat: 'fait', titre: 'Vente', evenements: [{ cle: 'vinted', at: iso(24), texte: 'Vinted · 85 € · boutique_test', preuve: `transaction ${TX}`, tx: TX }] },
    { cle: 'colis', etat: 'fait', titre: 'Livré', tx: TX, evenements: [{ cle: 'bordereau', at: iso(24, 14), preuve: `bordereau ${TX}` }, { cle: 'depot-transporteur', at: iso(25), preuve: 'suivi XY123456789FR' }, { cle: 'livre', at: iso(28), preuve: 'suivi XY123456789FR' }] },
    { cle: 'argent', etat: 'fait', titre: 'Versement', evenements: [{ cle: 'versement', at: iso(31), preuve: `transaction ${TX}` }] },
  ],
  passu: [
    { cle: 'achat', etat: 'fait', titre: 'Achat', evenements: [{ at: iso(0), preuve: 'prix saisi' }] },
    { cle: 'annonces', etat: 'fait', titre: 'Annonces', evenements: [{ cle: 'en-ligne', at: null, preuve: `annonce ${ID}` }] },
    { cle: 'vente', etat: 'fait', titre: 'Vente', evenements: [{ cle: 'vinted', at: iso(20), texte: 'Vinted · 60 € · boutique_test', preuve: `transaction ${TX}`, tx: TX }] },
    { cle: 'colis', etat: 'fait', titre: 'Au point relais', tx: TX, evenements: [] },
    { cle: 'argent', etat: 'passu', titre: 'Versement', evenements: [], detail: 'les versements pas lus' },
  ],
  neuve: [{ cle: 'numero', etat: 'absent', titre: 'Numéro', evenements: [] }],
};
etapes.double = etapes.vendue;
const p = { num: '12', titre: 'Nike Dunk Low Retro Panda blanc noir taille 42', taille: '42', photo: photo(210), double: CAS === 'double', ancienNumero: false, etat: 'trouve', manques: [], idFiche: ID,
  aPoster: false, etapes: etapes[CAS] || etapes.vendue,
  resume: { achat: 4000, vente: CAS === 'passu' ? 6000 : 8500, benefice: CAS === 'passu' ? null : 3100, benefPartiel: false, raisonBenef: '', siVendue: null, detail: null } };
const sites = CAS === 'neuve' ? [] : [{ site: 'vinted', etat: 'vendue', id: ID, compte: 'boutique_test', prix: CAS === 'passu' ? 6000 : 8500, date: Date.parse(iso(24)), titre: p.titre, photo: p.photo }];
const extra = { reception: CAS === 'vendue' ? { ms: Date.parse(iso(1)), source: 'livraison' } : undefined, crees: CAS === 'passu' ? null : { [ID]: Date.parse(iso(3)) },
  lireStudio: CAS === 'passu' ? () => Promise.resolve(null) : CAS === 'neuve' ? () => Promise.resolve([]) : () => Promise.resolve([{ a0: iso(2, 15), a1: iso(2, 15), a2: iso(2, 16) }]),
  ids: [ID], txs: [TX], fichesNeuves: CAS === 'passu' ? null : CAS === 'neuve' ? {} : { f12: { numero: '12', case: { m: 'm1', i: 3 }, caseAt: iso(2, 17) } }, cleNum: (x) => String(x).toUpperCase(), slots: {} };
const etat = null;
function Ecran() {
  return (
    <Coque onglets={[]} plus={[]} actif="annonces" onChoisir={() => {}} titre="Annonces">
      <FichePaire p={p} num="12" etat={etat} sites={sites} sitesManques={[]} sitesPasLus={[]} Photo={Photo} Icon={Icon} extraTemps={extra} taille="42" photos={[photo(210), photo(30)]}
        onFermer={() => {}} onRetour={() => {}} onPrix={() => {}} onPublierAilleurs={() => {}} onDupliquer={() => {}} onSource={() => {}}/>
    </Coque>
  );
}
createRoot(document.getElementById('r')).render(<Ecran/>);
