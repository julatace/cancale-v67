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
import { AttenteListe, AttenteMessages } from './natif/panneau/AttenteListe.jsx';   // (1er janv.) la forme des listes à l'ordinateur : le grand chiffre, les onglets, les outils
import { Attente } from './natif/Attente.jsx';
import { tr } from './i18n/index.js';
import { ongletVentesDepart } from './ventes/caseVentes.js';
import { lireEspacePage } from './navigation/espaces.js';
import { listeReserveLaPlace } from './retrait/placeReservee.js';
import { MQ_ORDINATEUR } from './coque.js';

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
  journee: { h: 850, blocs: [
    ['lab', 27, 22, 120, 13, 6], ['gros', 59, 22, 150, 52, 12], ['sous', 129, 22, 130, 14, 7],
    ['graphe', 149, 0, 390, 131, 0], ['plein', 336, 22, 346, 54, 12], ['jcreer', 424, 38, 314, 50, 25],   // (26 déc.) remesuré : « Créer une nouvelle annonce » est entrée sous le bouton blanc, tout ce qui suit descend ; (1er janv.) la courbe va d'un bord à l'autre (16 px plus haut, sans arrondi)
    ['case', 502, 22, 167, 97, 12], ['case', 502, 201, 167, 97, 12],
    ['lab', 636, 22, 120, 13, 6], ...[22, 111, 199, 288].map((x) => ['photo', 659, x, 81, 81, 14]),
    // (17 déc., squelette-a-sa-place) sous les photos, le choix Jour · Semaine · Mois des indicateurs (plus deux cases : mesuré)
    ['indseg', 795, 22, 346, 38, 19],
  ] },
};
// « Retirée partout » (Aujourd'hui) : quand une liste est rangée sur l'appareil, l'écran réserve sa rangée de 72 px en tête
// (src/ecrans/Comptabilite.jsx `CarteRetraits`) — le squelette la réserve AUSSI, et tout le reste descend de 84 px (mesuré).
const DECAL_RETRAITS = 84;
// (27 déc., banc reperes-fixes `journee:retraits`) LA MÊME RÈGLE que l'écran (src/retrait/aMontrer.js `listeAProposer`, 20 déc.) : seulement une
// annonce PROUVÉE en ligne ailleurs. Avant, toute liste rangée — même vieille — réservait la rangée : l'écran remontait de 84 px à chaque ouverture.
// (29 déc., revue colis) Le MÊME test que Ma journée (src/retrait/placeReservee.js) : site montré, pas déjà « C'est fait ».
const aDesRetraitsRanges = () => { try { const l = JSON.parse(localStorage.getItem('vrm_retirer_partout') || 'null'); const m = JSON.parse(localStorage.getItem('vrm_retraits_main') || 'null'); return listeReserveLaPlace(l, m); } catch (_) { return false; } };
// ⚠️⚠️ (26 déc., Julien : « Au chargement, c'est pas possible, les boutons ont une place précise ») LES ÉCRANS D'UN SITE au téléphone
// (Annonces, Ventes, Achats, Messages, Favoris) : leur forme n'est plus une seconde table ici. C'est CELLE d'avant l'app, au pixel près —
// `window.__vrmFormeEcran` (public/demarrage-titres.js, fabriqué par scripts/audit-demarrage-titres.cjs `formes`, styles `.fe` dans
// index.html) : les vrais boutons, les vrais noms, les nombres et les lignes gris. Une seule source ⇒ rien ne bouge entre l'écran de
// démarrage, le squelette et l'écran vrai (banc squelette-a-sa-place, ± 4 px). Script absent ⇒ `secoursSite`.
// (27 déc., capture de Julien : Ventes → « Terminées », le squelette PAR-DESSUS les onglets) Le script qui donne la forme peut manquer (le
// matin d'une mise en ligne, le service worker servait celui de la veille ; public/sw.js le relit maintenant). Le secours était une liste
// posée tout en haut, là où l'écran montre déjà ses vrais onglets. Ses rangées commencent maintenant SOUS les parties fixes de l'écran
// (places de `formes`, scripts/audit-demarrage-titres.cjs) : des cartes grises, aucun bouton, rien sous un onglet (banc attente-fixe, `version`).
const SOUS_FIXE = { ventes: [160, 92, 84], annonces: [302, 76, 68], achats: [300, 356, 242], messages: [161, 83, 82], compta: [74, 372, 358], emails: [96, 133, 132] };   // [haut, pas, hauteur]
const secoursSite = (ecran) => { const [haut, pas, h] = SOUS_FIXE[ecran] || SOUS_FIXE.ventes; return <div aria-hidden="true" data-sq-secours="" style={{ position: 'relative', height: 700 }}>
  {Array.from({ length: Math.max(1, Math.ceil((700 - haut) / pas)) }, (_, k) => <span key={k} className="n-os" style={{ position: 'absolute', left: 16, right: 16, top: haut + k * pas, height: h, borderRadius: 10, margin: 0 }}/>)}
</div>; };
const ECRANS_SITE = new Set(['annonces', 'ventes', 'achats', 'messages', 'compta', 'emails']);
const zoneFavoris = () => { try { return window.__vrmMsgZone === 'favoris' || window.__vrmMsgZoneEspace === 'favoris'; } catch (_) { return false; } };
// (2 janv., ouverture au téléphone) AUJOURD'HUI aussi : ses mots fixes (`F.journee`, la même source), pour que son premier contenu soit peint AVEC
// la barre du bas. Script absent ⇒ les os de `V4.journee`, aux mêmes places.
const formeJournee = () => {
  const r = aDesRetraitsRanges(); let html = '';
  try { html = window.__vrmFormeEcran ? window.__vrmFormeEcran('journee', r ? '1' : '') : ''; } catch (_) { html = ''; }
  return html ? <div className="vrm-boot-sq fe-app" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }}/> : formeV4(V4.journee, r);
};
const formeSite = (ecran) => {
  let html = '';
  try {
    const cle = ecran === 'messages' && zoneFavoris() ? 'favoris' : ecran;
    const esp = lireEspacePage().espace;
    html = window.__vrmFormeEcran ? window.__vrmFormeEcran(cle, esp ? esp.site : (document.documentElement.getAttribute('data-vrm-espace') === 'attente' || document.documentElement.getAttribute('data-vrm-boot-espace') === 'attente') ? 'vinted' : '') : '';
  } catch (_) { html = ''; }
  // Messages et Favoris (leur grand titre sous la barre) : la page commence 4 px plus bas que leur contenu vrai.
  return html ? <div className="vrm-boot-sq fe-app" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }}/> : secoursSite(ecran);
};
// (27 déc.) LA SUITE de la même forme (titres et rangées seulement), dans l'écran déjà posé dont la liste se lit encore : exactement à la
// place des rangées de l'écran de démarrage — avant, une dalle arrondie d'un autre dessin les remplaçait, puis les cartes vraies.
export function AttenteSuite({ ecran, secours = null }) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const e = ref.current, main = e && e.closest('.vrm-main'), t = main && main.querySelector('.n-barre-titre.n-v3-tete'); if (!t) return undefined;
    // (27 déc.) Tenue à sa place tant qu'elle est là : une ligne qui part au-dessus d'elle (l'état d'une lecture) la laissait 100 px trop bas.
    let marge = 0, image = 0; e.style.overflowAnchor = 'none';   // le navigateur ne « rattrape » pas la marge en faisant défiler la page
    const caler = () => {
      const r = e.getBoundingClientRect(); const y = (t.closest('.n-v3-bloc') || t).getBoundingClientRect().bottom + 4 - main.scrollTop, d = Math.round(y - r.top);
      if (r.width && !main.scrollTop && !window.scrollY && Math.abs(d) >= 1) { marge += d; e.style.marginTop = marge + 'px'; }
      image = requestAnimationFrame(caler);
    };
    caler(); return () => cancelAnimationFrame(image);
  }, []);
  const forme = formeSite(ecran);
  return forme.type === 'div' ? <div ref={ref} className="fe-suite" data-attente-suite={ecran}>{forme}</div> : secours || forme;
}
// (17 déc., finitions — audit UX #21) Paramètres : il attendait sous la forme GÉNÉRIQUE (un bloc de rangées) puis l'écran posait la
// recherche, la rangée du compte et la liste groupée, d'un coup : tout sautait. La forme v4 au pixel (mesurée à 390, sombre,
// scripts/bancs/reglages-attente.cjs) : la recherche (44, rayon 22), le compte (60), la liste des huit rubriques (8 × 54).
// (1er janv., v20-réglages) REMESURÉ : depuis la refonte du 26 déc. l'écran a sa recherche à 16 px du bord, la carte du compte, trois
// cases d'état, puis trois cadres (7 · 1 · 2 catégories de 52 px) ; l'attente gardait la liste d'avant ⇒ tout descendait de 82 px à
// l'arrivée. Largeur : toute la page moins 16 px de chaque côté (un téléphone plus large que 390 garde la même place).
const PLEINE = 'calc(100% - 32px)', R10 = 'calc(10px)';   // (calc : src/styles-systeme.css change un `border-radius: 10px` posé en ligne en 12)
V4.settings = { h: 812, blocs: [['recherche', 8, 16, PLEINE, 44, 8], ['compte', 80, 16, PLEINE, 62, R10], ['etats', 158, 16, PLEINE, 78, R10],
  ['rubriques', 252, 16, PLEINE, 366, R10, 7], ['affichage', 634, 16, PLEINE, 54, R10, 1], ['rarement', 704, 16, PLEINE, 106, R10, 2]] };
const formeV4 = (f, retraits = false) => { const d = retraits ? DECAL_RETRAITS : 0; return <div className="vrm-sq-v4" style={{ position: 'relative', height: f.h + d }}>
  {retraits ? <span className="n-os" data-sq-repere="retraits" style={{ position: 'absolute', top: 24, left: 22, width: 346, height: 72, borderRadius: 22, margin: 0 }}/> : null}
  {f.blocs.map((b) => {
    const [repere, top, left, width, height, r] = b;   // [repère, haut, gauche, largeur, hauteur, rayon]
    const style = { position: 'absolute', top: top + d, left, width, height, borderRadius: r, margin: 0 };
    return <span key={String(b)} className="n-os" data-sq-repere={repere || undefined} style={style}/>;
  })}
  {/* (17 déc., finitions) Une liste groupée en attente : ses rangées dessinées (carré d'icône, filet) aux hauteurs réelles, pour
      qu'elle ne soit pas une dalle vide. Posées PAR-DESSUS le bloc, sans repère : la place du bloc reste celle de l'écran. */}
  {f.blocs.filter((b) => b[6]).map(([repere, top, left, width, height, , n]) => <span key={'l' + repere} aria-hidden="true" data-sq-lignes={repere}
    style={{ position: 'absolute', top: top + d, left, width, height, pointerEvents: 'none' }}>
    {Array.from({ length: n }, (_, k) => <React.Fragment key={repere + ':' + k}>
      <span style={{ position: 'absolute', top: k * (height / n) + (height / n - 22) / 2, left: 15, width: 22, height: 22, borderRadius: 6, background: 'var(--n-v3-plaque, rgb(127 127 127 / .14))' }}/>
      <span style={{ position: 'absolute', top: k * (height / n) + (height / n - 12) / 2, left: 50, width: [96, 78, 112, 64, 104, 92, 84, 52][k % 8], height: 12, borderRadius: 6, background: 'var(--n-v3-plaque, rgb(127 127 127 / .14))' }}/>
      {k ? <span style={{ position: 'absolute', top: k * (height / n), left: 15, right: 14, height: 1, background: 'var(--n-v3-trait, rgb(127 127 127 / .18))' }}/> : null}
    </React.Fragment>)}
  </span>)}
</div>; };
// (2 janv., chargement stable) STATISTIQUES. Mesuré sur l'écran vrai à 390 et 1512 (banc chargement-stable, `dashboard`). `mur` : dessinée DANS
// l'écran déjà posé, à partir du choix de la période. Le nombre de phrases de « Ce que tes chiffres disent » est celui de la dernière fois
// (src/graphes/Graphes.jsx `CLE_N_DIT`).
export const estOrdiSquelette = () => { try { return window.matchMedia(MQ_ORDINATEUR).matches; } catch (_) { return false; } };
export function FormeStats({ ordi = false, mur = false }) {
  let n = 2; try { const g = localStorage.getItem('vrm_gx_conclusions'); if (g != null) n = Math.min(3, Number(g) || 0); } catch (_) { n = 2; }
  const x = mur ? 0 : ordi ? 0 : 16, y = mur ? 0 : ordi ? 127 : 28, large = `calc(100% - ${2 * x}px)`, L = [];
  const pose = (cle, top, left, width, height, r = 12) => L.push(<span key={cle} className="n-os" data-sq-repere={cle} style={{ position: 'absolute', top: y + top, left: typeof left === 'number' ? left + x : left, width, height, borderRadius: r, margin: 0 }}/>);
  if (ordi && !mur) pose('nav', 65 - y, 0, 420, 36, 10);
  const pilules = ordi ? [62, 74, 135, 91] : [62, 74, 135, 69];
  pilules.reduce((a, w, i) => { pose('periode' + i, 0, a, w, ordi ? 36 : 44, 10); return a + w + 6; }, 0);
  const hDit = n ? (ordi ? 61 + 62 * n : 44 + 58 * n) : 0, h0 = ordi ? 50 : 58, b = h0 + (n ? hDit + 14 : 0);
  if (n) pose('dit', h0, 0, large, hDit);
  pose('titre', b + 7, 0, 170, 18, 9); pose('comptes', b + (ordi ? 2 : 0), `calc(100% - ${153 + x}px)`, 153, 32, 16);
  const [g1, h1, g2, h2, p, hp] = ordi ? [75, 142, 255, 142, 419, 742] : [70, 185, 293, 127, 442, 542];
  pose('achatsT', b + g1 - 23, 0, 80, 12, 6); pose('achats', b + g1, 0, large, h1);
  pose('argentT', b + g2 - 23, 0, 80, 12, 6); pose('argent', b + g2, 0, large, h2);
  pose('courbe', b + p, 0, ordi ? 'calc(100% - 376px)' : large, hp);
  if (ordi) pose('liste', b + p, 'calc(100% - 360px)', 360, hp);
  return <div aria-hidden="true" data-sq-stats="" style={{ position: 'relative', height: y + b + p + hp }}>{L}</div>;
}
export const FORMES = {
  journee: ({ ordi } = {}) => (!ordi ? formeJournee() : <>
    <Attente forme="affiche"/>
    <Attente forme="faits" n={3} colonnes={3}/>
    <Attente forme="rangees" n={4} vignette={44} titre/>
  </>),
  // (1er janv.) Une case de liste (Terminées, Litiges, Retours, Annulées) n'a pas le grand chiffre : ses onglets sont en haut, tout de suite.
  ventes: ({ ordi } = {}) => (ordi ? <AttenteListe geste={263} chiffre={!ongletVentesDepart()}/> : formeSite('ventes')),
  // (8 déc., onglets v3) Au téléphone : les sites, les états (deux rangées de pilules de 32), puis la liste (vignette 48).
  annonces: ({ ordi } = {}) => (ordi ? <AttenteListe photos/> : formeSite('annonces')),
  achats: ({ ordi } = {}) => (ordi ? <AttenteListe geste={250}/> : formeSite('achats')),
  messages: ({ ordi } = {}) => (!ordi ? formeSite('messages') : !zoneFavoris() ? <AttenteMessages tete/> : <>{recherche}{segmente}<Attente forme="rangees" n={9} vignette={44} titre/></>),
  cat_bord: () => <><Attente forme="rangees" n={6} vignette={56} titre/></>,
  garage: () => <>{segmente}<Attente forme="rangees" n={6} vignette={56} titre/></>,
  // (30 nov., chargements) Les écrans de « Plus » chargés à la demande avaient pour attente un texte (« Lecture en cours… »)
  // qui s'effaçait d'un coup : ils ont leur forme, comme les onglets.
  emails: ({ ordi } = {}) => !ordi ? formeSite('emails') : <>{recherche}{segmente}<Attente forme="rangees" n={9} vignette={44} titre/></>,
  extension: () => <><Attente forme="affiche"/><Attente forme="rangees" n={4} vignette={44} titre/><Attente forme="rangees" n={3} titre/></>,
  connexions: () => <><Attente forme="rangees" n={4} vignette={44} titre/><Attente forme="rangees" n={3} titre/></>,
  adistance: () => <><Attente forme="rangees" n={5} vignette={44} titre/></>,
  communaute: () => <>{segmente}<Attente forme="rangees" n={6} vignette={44} titre/></>,
  // (17 déc., finitions) Paramètres au téléphone : sa forme v4 (à l'ordinateur, deux colonnes : les rangées, comme avant).
  settings: ({ ordi } = {}) => (ordi ? FORME_GENERIQUE() : formeV4(V4.settings)),
  // (2 janv., chargement stable) Statistiques : UNE forme, aux places de l'écran vrai (période, deux phrases, tuiles, courbe), du premier squelette au contenu.
  dashboard: ({ ordi } = {}) => <FormeStats ordi={ordi}/>,
  compta: ({ ordi } = {}) => (!ordi ? formeSite('compta') : <>
    <Attente forme="affiche"/>
    <Attente forme="faits" n={3} colonnes={3}/>
    <Attente forme="rangees" n={5} titre/>
  </>),
};

// Un écran sans forme à lui : des rangées.
const FORME_GENERIQUE = () => <Attente forme="rangees" n={7} titre/>;

export function Squelette({ ecran, ordi = false, ...rest }) {
  const F = FORMES[ecran] || FORME_GENERIQUE;
  // (26 déc.) Une forme qui porte de VRAIS boutons ne pulse pas : ils pâlissaient puis revenaient (les os gardent leur reflet).
  const vrais = !ordi && (ecran === 'journee' || ECRANS_SITE.has(ecran));
  return <div className="vrm-squelette n-page-contenu" data-squelette={ecran} role="status" aria-busy="true" aria-label={tr('natif.attente')} style={vrais ? { animation: 'none' } : undefined} {...rest}>{F({ ordi })}</div>;
}
export default Squelette;
