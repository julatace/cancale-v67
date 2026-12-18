// ════════════════════════════════════════════════════════════════════════════
//  SQUELETTE — la FORME d'un écran avant ses données (6 nov., « de vrais écrans
//  de chargement, beaucoup plus beaux, moins de bug »).
//
//  Des briques (barre de texte, chiffre, vignette, carte, carte sombre, puces,
//  segmenté, lignes, grille) et, pour chaque écran, sa forme : les mêmes
//  conteneurs, les mêmes marges et à peu près les mêmes hauteurs que l'écran fini
//  (le titre est le VRAI titre, avec les classes du vrai titre). Une pulsation
//  douce, coupée par « réduire les animations ». Aucune couleur nouvelle : l'encre
//  à 8 %, le blanc à 14 % sur la carte sombre.
//  Rien ici ne lit une donnée : un squelette ne dit jamais « 0 », ni « pas su ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import './styles-attente.css';
import { Attente } from './natif/Attente.jsx';
import { tr } from './i18n/index.js';

const px = (v) => (typeof v === 'number' ? v + 'px' : v);
export function SqBarre({ l = '60%', h = 12, r = 6, style }) {
  return <span className="vrm-sq-barre" aria-hidden="true" style={{ width: px(l), height: h, borderRadius: r, ...(style || {}) }}/>;
}
export function SqChiffre({ l = 132, h = 34 }) { return <SqBarre l={l} h={h} r={9}/>; }
export function SqVignette({ t = 52, r = 12, style }) { return <span className="vrm-sq-barre vrm-sq-vignette" aria-hidden="true" style={{ width: t, height: t, borderRadius: r, ...(style || {}) }}/>; }

// Une carte blanche (surface de la coque) ou SOMBRE (la carte du mois, Fusion).
export function SqCarte({ sombre = false, h, className = '', style, children }) {
  return <div className={'vrm-sq-carte' + (sombre ? ' is-sombre' : '') + (className ? ' ' + className : '')} style={{ minHeight: h, ...(style || {}) }}>{children}</div>;
}
// La carte sombre du mois : une étiquette, un grand chiffre, sa légende, trois cases.
export function SqCarteMois({ cases = 3, titre = true, h }) {
  return <SqCarte sombre h={h}>
    {titre && <SqBarre l={84} h={11}/>}
    <SqChiffre l="46%" h={38}/>
    <SqBarre l={56} h={11}/>
    {cases > 0 && <div className="vrm-sq-cases" style={{ gridTemplateColumns: `repeat(${cases}, 1fr)` }}>
      {Array.from({ length: cases }, (_, i) => <div key={i} className="vrm-sq-case"><SqBarre l="55%" h={15}/><SqBarre l="70%" h={10}/></div>)}
    </div>}
  </SqCarte>;
}
export function SqSegmente({ n = 2 }) {
  return <div className="vrm-sq-segmente" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} className={i === 0 ? 'is-choisi' : ''}><SqBarre l={i === 0 ? 54 : 64} h={11}/></span>)}</div>;
}
export function SqPuces({ n = 4 }) {
  return <div className="vrm-sq-puces" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} className="vrm-sq-puce" style={{ width: i === 0 ? 52 : 92 }}/>)}</div>;
}
// Des lignes dans une carte : vignette (ou pastille ronde), titre, détail, montant.
export function SqLignes({ n = 5, vignette = 'carre', montant = true }) {
  return <SqCarte className="vrm-sq-lignes">
    {Array.from({ length: n }, (_, i) => <div key={i} className="vrm-sq-ligne">
      {vignette && <SqVignette t={vignette === 'rond' ? 40 : 48} r={vignette === 'rond' ? 20 : 10}/>}
      <span className="vrm-sq-ligne-texte"><SqBarre l={['62%', '48%', '70%', '55%', '66%', '44%'][i % 6]} h={13}/><SqBarre l={['38%', '52%', '30%', '45%', '34%', '50%'][i % 6]} h={10}/></span>
      {montant && <SqBarre l={58} h={13}/>}
    </div>)}
  </SqCarte>;
}
// Une grille de fiches (photo, titre, prix) — Annonces.
export function SqGrille({ n = 6 }) {
  return <div className="vrm-sq-grille" aria-hidden="true">{Array.from({ length: n }, (_, i) => <div key={i} className="vrm-sq-fiche">
    <span className="vrm-sq-barre vrm-sq-photo"/>
    <span className="vrm-sq-fiche-texte"><SqBarre l="40%" h={11}/><SqBarre l="80%" h={13}/><SqBarre l="30%" h={13}/></span>
  </div>)}</div>;
}
export function SqTitreSection({ l = 96 }) { return <div className="vrm-sq-titre-section"><SqBarre l={l} h={17}/></div>; }

// La tête d'une TÂCHE (Ventes, Annonces, Achats, Messages, Colis) : le VRAI titre,
// avec les classes du vrai (src/App.jsx `rendreTache`) — il ne bouge pas quand l'écran arrive.
export function SqTeteTache({ titre, date = false }) {
  return <header className="vrm-market-heading vrm-tache-tete vrm-sq-tete">
    {date && <SqBarre l={128} h={11} style={{ display: 'block', marginBottom: 8 }}/>}
    <h1>{titre}</h1>
  </header>;
}

// (20 nov., affichage instantané) LA FORME NATIVE de chaque écran au tout premier lancement (aucune copie sur l'appareil) :
// les VRAIES rangées de VRM natif (src/natif/Attente.jsx : mêmes classes `n-rangee`, mêmes hauteurs 72 / 56 / 44), très
// pâles (≤ 6 %, `--n-squelette`), un reflet doux, coupé par « réduire les animations ». Le grand titre est celui de la coque
// (jamais redessiné ici), et aucun bouton d'action n'est posé au-dessus d'un squelette.
const recherche = <div style={{ padding: '4px 16px 8px' }}><span className="n-os" style={{ height: 36, borderRadius: 10 }}/></div>;
const segmente = <div style={{ padding: '4px 16px 8px' }}><span className="n-os" style={{ height: 32, borderRadius: 9 }}/></div>;
// (8 déc., v3 validée) Au téléphone, Ventes et Achats ont la forme de la v3 : la rangée de pilules (32, gouttière 16, 10 dessous),
// la carte d'action / les trois tuiles, puis la liste groupée — la rangée des pilules est À SA PLACE avant l'arrivée (rien ne bouge).
// (10 déc., chargement-rapide — vidéo de Julien : « toutes les cases bougent jusqu'à se former ») LA FORME V4, AU PIXEL. Au
// téléphone, Aujourd'hui et Argent attendaient sous une forme générique (une affiche, des faits, une liste) que l'écran v4
// remplaçait d'un bloc (pilules, héros, barres, bouton plein, deux cases). Chaque bloc est posé ici À LA PLACE MESURÉE de l'écran
// vrai (scripts/bancs/_sonde-blocs.cjs, 390 px, sombre ; y relatifs au haut du squelette) : quand l'écran arrive, ses blocs
// prennent la place des os, rien ne glisse. `data-sq-repere` : le nom du bloc (banc reperes-fixes).
// [repère, haut, gauche, largeur, hauteur, rayon]
const V4 = {
  compta: { h: 820, blocs: [
    // la rangée Mois · Année · Déclarer : UN os (la largeur de chaque pilule suit sa police — WebKit la mesure plus large)
    ['segment', 44, 22, 236, 30, 15],
    ['lab', 111, 22, 120, 13, 6], ['gros', 143, 22, 170, 52, 12], ['sous', 213, 22, 140, 14, 7],
    ...[22, 82, 141, 201, 261, 320].map((x) => ['barre', 347, x, 48, 60, 12]),
    ['repartition', 437, 22, 346, 216, 22], ['repli', 685, 22, 346, 56, 16],
  ] },
  journee: { h: 800, blocs: [
    ['lab', 27, 22, 120, 13, 6], ['gros', 59, 22, 150, 52, 12], ['sous', 129, 22, 130, 14, 7],
    ['graphe', 165, 22, 346, 115, 16], ['plein', 308, 22, 346, 54, 27],
    ['case', 396, 22, 167, 97, 22], ['case', 396, 201, 167, 97, 22],
    ['lab', 530, 22, 120, 13, 6], ...[0, 1, 2, 3].map((i) => ['photo', 556, 22 + i * 88, 81, 81, 14]),
    ['case', 690, 22, 167, 97, 22], ['case', 690, 201, 167, 97, 22],
  ] },
};
// « Retirée partout » (Aujourd'hui) : quand une liste est rangée sur l'appareil, l'écran réserve sa rangée de 72 px en tête
// (src/ecrans/Comptabilite.jsx `CarteRetraits`) — le squelette la réserve AUSSI, et tout le reste descend de 84 px (mesuré).
const DECAL_RETRAITS = 84;
const aDesRetraitsRanges = () => { try { const l = JSON.parse(localStorage.getItem('vrm_retirer_partout') || 'null'); return !!(l && ((Array.isArray(l.items) && l.items.length) || (Array.isArray(l.pasSurs) && l.pasSurs.length))); } catch (_) { return false; } };
// (10 déc., suite) Ventes et Achats : les QUATRE cases (2 × 2, #1927 achats-trois-etats), puis le bouton plein et la liste (Ventes)
// ou le titre de section (Achats : la suite dépend des points relais lus). Annonces : les puces des sites, puis les états.
const tuiles4 = (y) => [['tuile', y, 22, 168, 76, 18], ['tuile', y, 200, 168, 76, 18], ['tuile', y + 86, 22, 168, 76, 18], ['tuile', y + 86, 200, 168, 76, 18]];
// (12 déc.) la ligne d'état de Ventes (`LigneEtatVentes`) ne réserve plus rien quand elle n'a rien à dire (le cas courant) : la
// section suit le bouton plein, comme avant le 10 déc.
V4.ventes = { h: 700, blocs: [...tuiles4(28), ['plein', 212, 22, 346, 54, 27], ['lab', 303, 22, 120, 13, 6],
  ...[0, 1, 2, 3].map((i) => ['rangee', 329 + i * 76 + 8, 38, 314, 60, 14])] };
V4.achats = { h: 700, blocs: [...tuiles4(24), ['lab', 229, 22, 120, 13, 6]] };
V4.annonces = { h: 700, blocs: [['puces', 8, 16, 280, 28, 14], ['segment', 46, 22, 346, 28, 14]] };
// (17 déc., finitions — audit UX #21) Paramètres : il attendait sous la forme GÉNÉRIQUE (un bloc de rangées) puis l'écran posait la
// recherche, la rangée du compte et la liste groupée, d'un coup : tout sautait. La forme v4 au pixel (mesurée à 390, sombre,
// scripts/bancs/reglages-attente.cjs) : la recherche (44, rayon 22), le compte (60), la liste des huit rubriques (8 × 54).
V4.settings = { h: 640, blocs: [['recherche', 6, 22, 346, 44, 22], ['compte', 82, 22, 346, 60, 22], ['rubriques', 170, 22, 346, 432, 22, 8]] };
const formeV4 = (f, retraits = false) => { const d = retraits ? DECAL_RETRAITS : 0; return <div className="vrm-sq-v4" style={{ position: 'relative', height: f.h + d }}>
  {retraits ? <span className="n-os" data-sq-repere="retraits" style={{ position: 'absolute', top: 24, left: 22, width: 346, height: 72, borderRadius: 22, margin: 0 }}/> : null}
  {f.blocs.map(([repere, top, left, width, height, r], i) => <span key={i} className="n-os" data-sq-repere={repere} style={{ position: 'absolute', top: top + d, left, width, height, borderRadius: r, margin: 0 }}/>)}
  {/* (17 déc., finitions) Une liste groupée en attente : ses rangées dessinées (carré d'icône, filet) aux hauteurs réelles, pour
      qu'elle ne soit pas une dalle vide. Posées PAR-DESSUS le bloc, sans repère : la place du bloc reste celle de l'écran. */}
  {f.blocs.filter((b) => b[6]).map(([repere, top, left, width, height, , n]) => <span key={'l' + repere} aria-hidden="true" data-sq-lignes={repere}
    style={{ position: 'absolute', top: top + d, left, width, height, pointerEvents: 'none' }}>
    {Array.from({ length: n }, (_, k) => <React.Fragment key={repere + ':' + k}>
      <span style={{ position: 'absolute', top: k * (height / n) + (height / n - 28) / 2, left: 15, width: 28, height: 28, borderRadius: 8, background: 'var(--n-v3-plaque, rgb(127 127 127 / .14))' }}/>
      <span style={{ position: 'absolute', top: k * (height / n) + (height / n - 12) / 2, left: 58, width: [96, 78, 112, 64, 104, 92, 84, 52][k % 8], height: 12, borderRadius: 6, background: 'var(--n-v3-plaque, rgb(127 127 127 / .14))' }}/>
      {k ? <span style={{ position: 'absolute', top: k * (height / n), left: 58, right: 14, height: 1, background: 'var(--n-v3-trait, rgb(127 127 127 / .18))' }}/> : null}
    </React.Fragment>)}
  </span>)}
</div>; };
export const FORMES = {
  journee: ({ ordi } = {}) => (!ordi ? formeV4(V4.journee, aDesRetraitsRanges()) : <>
    <Attente forme="affiche"/>
    <Attente forme="faits" n={3} colonnes={3}/>
    <Attente forme="rangees" n={4} vignette={44} titre/>
  </>),
  ventes: ({ ordi } = {}) => (ordi ? <>{recherche}{segmente}<Attente forme="rangees" n={8} vignette={56} titre/></> : formeV4(V4.ventes)),
  // (8 déc., onglets v3) Au téléphone : les sites, les états (deux rangées de pilules de 32), puis la liste (vignette 48).
  annonces: ({ ordi } = {}) => (ordi ? <>{recherche}{segmente}<Attente forme="rangees" n={8} vignette={56} titre/></> : formeV4(V4.annonces)),
  achats: ({ ordi } = {}) => (ordi ? <>{recherche}<Attente forme="rangees" n={8} vignette={56} titre/></> : formeV4(V4.achats)),
  messages: () => <>{recherche}{segmente}<Attente forme="rangees" n={9} vignette={44} titre/></>,
  cat_bord: () => <><Attente forme="rangees" n={6} vignette={56} titre/></>,
  garage: () => <>{segmente}<Attente forme="rangees" n={6} vignette={56} titre/></>,
  // (30 nov., chargements) Les écrans de « Plus » chargés à la demande avaient pour attente un texte (« Lecture en cours… »)
  // qui s'effaçait d'un coup : ils ont leur forme, comme les onglets.
  emails: () => <>{recherche}{segmente}<Attente forme="rangees" n={9} vignette={44} titre/></>,
  extension: () => <><Attente forme="affiche"/><Attente forme="rangees" n={4} vignette={44} titre/><Attente forme="rangees" n={3} titre/></>,
  connexions: () => <><Attente forme="rangees" n={4} vignette={44} titre/><Attente forme="rangees" n={3} titre/></>,
  adistance: () => <><Attente forme="rangees" n={5} vignette={44} titre/></>,
  communaute: () => <>{segmente}<Attente forme="rangees" n={6} vignette={44} titre/></>,
  // (17 déc., finitions) Paramètres au téléphone : sa forme v4 (à l'ordinateur, deux colonnes : les rangées, comme avant).
  settings: ({ ordi } = {}) => (ordi ? FORME_GENERIQUE() : formeV4(V4.settings)),
  compta: ({ ordi } = {}) => (!ordi ? formeV4(V4.compta) : <>
    <Attente forme="affiche"/>
    <Attente forme="faits" n={3} colonnes={3}/>
    <Attente forme="rangees" n={5} titre/>
  </>),
};

// Un écran sans forme à lui : des rangées.
const FORME_GENERIQUE = () => <Attente forme="rangees" n={7} titre/>;

export function Squelette({ ecran, ordi = false, ...rest }) {
  const F = FORMES[ecran] || FORME_GENERIQUE;
  return <div className="vrm-squelette n-page-contenu" data-squelette={ecran} role="status" aria-busy="true" aria-label={tr('natif.attente')} {...rest}>{F({ ordi })}</div>;
}
export default Squelette;
