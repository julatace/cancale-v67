// La page du banc scripts/bancs/annonce-autonome.cjs (22 déc.) : la carte « Défaut repéré », le prix proposé, « Prêt à publier »
// (src/publier/AnnonceAutonome.jsx) sur des données INVENTÉES. ?theme=dark&q=etiquette|defaut|aucune
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import frAtelierVente from '../../src/i18n/langues/fr/atelierVente.js';   // (23 déc.) `atvp.champ.*` de CompleterIA : l'app les charge (fr.js), le banc ne les chargeait pas ⇒ clés brutes
import { poserIcone } from '../../src/natif/index.js';
import { CarteDefauts, PrixPropose, PretAPublier, BoutonDictee, CompleterIA } from '../../src/publier/AnnonceAutonome.jsx';
import { deciderDefaut, defautsProposes, incoherenceEtat } from '../../src/publier/defauts.js';
import { prixDepart } from '../../src/publier/prixDepart.js';
import '../../src/enAttente/fiche-guidee.css';
import '../../src/natif/jetons.css';

ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frClarte); ajouterSourceApp(frAtelierVente);
// (23 déc.) Ce que l'app pose autour de l'écran et que le banc n'avait pas : la police du `body` (index.html) et la couleur
// du texte de la coque (`color: C.text`, App.jsx CoqueRacine). Sans elles : serif par défaut, texte noir sur la carte sombre.
document.body.style.fontFamily = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter',system-ui,'Segoe UI',sans-serif";
document.body.style.color = 'var(--n-encre)';
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const photo = (h) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="200"><rect width="160" height="200" fill="hsl(${h},18%,80%)"/><rect x="30" y="30" width="100" height="140" rx="14" fill="hsl(${h},30%,38%)"/><circle cx="62" cy="80" r="8" fill="#d9c9a3"/></svg>`)}`;
const PHOTOS = [photo(210), photo(30), photo(120)];
const VUS = defautsProposes([{ type: 'tache', phrase: 'Petite tache sur la manche gauche', confiance: 0.92, photo: 1, zone: { x: 0.28, y: 0.32, w: 0.22, h: 0.18 } }, { type: 'trou', phrase: 'Trou au dos, près de la couture', confiance: 0.85, photo: 2 }], 3);
const V = (prix, t) => ({ prix, marque: 'Carhartt', categorie: 'Hommes > Vêtements > Vestes', taille: 'M', etat: 'Très bon état', titre: t, numero: String(prix), ts: Date.UTC(2026, 10, 1) + prix * 864e5, photo: photo(prix * 3) });
const PRIX = prixDepart({ marque: 'Carhartt', categorie: 'Hommes > Vêtements > Vestes', taille: 'M', etat: 'Très bon état' }, [V(45, 'Veste Carhartt Detroit M'), V(52, 'Carhartt WIP Michigan M'), V(60, 'Veste Carhartt Active L'), V(48, 'Carhartt Chore M'), V(55, 'Carhartt Santa Fe M')], { prixAchat: 20 });
const Q = { etiquette: { type: 'etiquette', champ: 'marque', champs: ['marque', 'taille'] }, defaut: { type: 'defaut', defaut: VUS[0] }, categorie: { type: 'choix-categorie', champ: 'categorie', propositions: ['Hommes > Vêtements > Vestes', 'Hommes > Vêtements > Manteaux'] }, aucune: null };
function Page() {
  const [d, setD] = React.useState(VUS);
  const [compl, setCompl] = React.useState('pret');
  const [etat] = React.useState(P.get('etat') || 'Très bon état');
  const q = Q[P.get('q') || 'defaut'];
  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '16px 0', display: 'grid', gap: 12 }} data-banc-pret="">
      <PretAPublier question={q} onModifier={() => {}} onRepondre={() => {}} onEtiquette={() => {}}
        resume={[{ cle: 'titre', libelle: 'Titre', valeur: 'Carhartt veste Detroit taille M marron' }, { cle: 'marque', libelle: 'Marque', valeur: q && q.type === 'etiquette' ? '' : 'Carhartt' }, { cle: 'taille', libelle: 'Taille', valeur: q && q.type === 'etiquette' ? '' : 'M' }, { cle: 'etat', libelle: 'État', valeur: etat }, { cle: 'prix', libelle: 'Prix', valeur: PRIX.prix + ' € · proposé' }]}/>
      <CompleterIA etat={compl} manquants={compl === 'rien' ? ['marque'] : ['marque', 'etat']} onCompleter={() => { setCompl('encours'); setTimeout(() => setCompl('rien'), 300); }}/>
      <CarteDefauts defauts={d} photos={PHOTOS} onDecider={(id, s) => setD((o) => deciderDefaut(o, id, s))} incoherence={incoherenceEtat(etat, d, '')}/>
      <PrixPropose p={PRIX} onPrendre={() => {}}/>
      <PrixPropose p={{ prix: null, raison: 'peu', n: 1 }}/>
      <BoutonDictee onTexte={() => {}}/>
    </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
