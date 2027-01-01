// « NOUVEAU » — le branchement React de src/vu/nouveaute.js (21 déc. 2026). Voir la règle là-bas.
//
// API (pour les écrans — une ligne par liste, une marque par rangée) :
//   brancherNouveautes({ load, save, onCloudReady })   posé UNE fois par la coque (src/App.jsx)
//   useNouveautes(genre, items)   items = [{ id, t }] (t : ms, ou tout ce que `versMs` lit) ⇒ { nouveaux: Set, n, estNouveau(id) }
//                                 publie aussi le nombre du genre pour le menu (`useCompteNouveaux(ecran)`)
//   <MarqueNouveau genre id t forte? hote? />   dans la rangée : « • Nouveau », teinte la rangée hôte (data-vrm-nouveau),
//                                 vue ≥ 1 s à l'écran (ou rangée touchée) ⇒ notée vue (synchronisé) puis s'efface en fondu.
//                                 Sans `t` ou `t` illisible ⇒ rien (« pas su »). `forte` : la variante appuyée (arrivée animée,
//                                 teinte plus nette) — par défaut pour les genres de GENRES_FORTS (e-mails, retraits).
//   marquerOuvert(genre, id, t)   « il l'a ouverte » (une fiche, une conversation) : vue tout de suite.
//   useCompteNouveaux(ecran)      le nombre de nouveautés connues d'une entrée de navigation (null = pas su).
import React from 'react';
import { tr } from '../i18n/index.js';
import { CLE_CAPTES_VUS, VU_APRES_MS, ECRAN_DU_GENRE, amorcer, estAmorce, estNouveau, marquerVus, compteEcran, versMs, estFort, lireRegistre, listeACacher, journalVersGenres, comptesGenres, compteEspace, genreEnVisite, comptesEnVisite, marquesFinVisite } from './nouveaute.js';
import { CLE_ACHATS_CAPTES, noterCaptes, tempsCapteAchat } from './captureAchats.js';
import { planArrivee, cleArrivee } from './arrivee.js';
import './nouveaute.css';

let outils = null;
let achatsCaptes;   // undefined = nuage pas encore lu
let brut;   // undefined = nuage pas encore lu : rien n'est nouveau, rien n'est écrit
const abonnes = new Set();
const signaler = () => { [...abonnes].forEach((f) => { try { f(); } catch (_) { /* rien */ } }); };
const abonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };

// Les écritures sont regroupées (une rangée vue après l'autre ne fait pas dix sauvegardes).
let attente = null;
const ecrire = (r) => {
  if (!r) return;
  brut = r; signaler();
  if (attente) clearTimeout(attente);
  attente = setTimeout(() => { attente = null; try { outils && outils.save(CLE_CAPTES_VUS, brut); } catch (_) { /* rien */ } }, 1200);
};

const relire = () => { if (!outils) return; try { brut = outils.load(CLE_CAPTES_VUS, null); } catch (_) { brut = undefined; } try { achatsCaptes = outils.load(CLE_ACHATS_CAPTES, null); } catch (_) { achatsCaptes = undefined; } listes = null; };
// La première fois (nuage lu) : chaque genre connu est amorcé à « maintenant » — rien de ce qui existe ne s'allume.
const amorcerTout = (maintenant = Date.now()) => {
  let r = brut === undefined ? undefined : brut;
  if (r === undefined) return;
  let change = false;
  for (const g of Object.keys(ECRAN_DU_GENRE)) { const n = amorcer(r, g, maintenant); if (n) { r = n; change = true; } }
  if (change) ecrire(r);
};

export function brancherNouveautes(o) {
  if (!o || typeof o.load !== 'function' || typeof o.save !== 'function') return;
  outils = o;
  const pret = () => { relire(); amorcerTout(); signaler(); };
  if (typeof o.onCloudReady === 'function') o.onCloudReady(pret); else pret();
  try {
    window.addEventListener('vrm:save', (e) => {
      const k = e && e.detail && e.detail.k;
      if ((k === CLE_CAPTES_VUS || k === CLE_ACHATS_CAPTES) && e.detail.distant) { relire(); signaler(); }
    });
  } catch (_) { /* rien */ }
}
const useTick = () => { const [, maj] = React.useReducer((x) => x + 1, 0); React.useEffect(() => abonner(maj), []); };
// (27 déc. soir) Le temps de chaque achat = quand il est ENTRÉ dans VRM (./captureAchats.js), pas sa date d'achat. `items` : [{ id, compte, date }].
export function useTempsAchats(items, complet) {
  useTick();
  const etat = achatsCaptes;
  React.useEffect(() => {
    if (!complet || achatsCaptes === undefined || !outils) return;
    const n = noterCaptes(achatsCaptes, items, { complet }); if (!n) return;
    achatsCaptes = n; try { outils.save(CLE_ACHATS_CAPTES, n); } catch (_) { /* rien */ } signaler();
  }, [items, complet, etat]);
  return React.useMemo(() => new Map((items || []).map((x) => [String(x.id), tempsCapteAchat(etat, x)])), [items, etat]);
}
// Pour les bancs et l'audit : l'état lu (jamais écrit par eux).
export const registreNouveautes = () => brut;


// (23 déc.) Le nombre du menu (src/vu/nouveaute.js `compteGenre`) : recalculé sur le REGISTRE synchronisé à chaque changement,
// à partir de la LISTE que cet appareil a vue au dernier calcul de chaque écran (identité + temps, `vrm_captes_listes`, propre
// au vendeur connecté) et du journal de l'extension (lu par la coque, ../capteNotif/FeuilleArrivee.jsx). Plus jamais un nombre
// gardé d'hier (`vrm_captes_n`, retiré) : vu sur le téléphone ⇒ éteint ici ; nuage pas lu ⇒ aucune diode.
const CLE_LISTES = 'vrm_captes_listes';
try { localStorage.removeItem('vrm_captes_n'); } catch (_) { /* rien */ }
let listes = null;   // { genre: { at, items } } du vendeur connecté (lu au branchement)
let journal = null;  // journalVersGenres(…) ou null (pas lu)
const proprio = () => { try { return (outils && typeof outils.proprietaire === 'function' && outils.proprietaire()) || ''; } catch (_) { return ''; } };
const lireListes = () => {
  try { const o = JSON.parse(localStorage.getItem(CLE_LISTES) || 'null'); const p = proprio(); return o && o.owner && o.owner === p && o.l && typeof o.l === 'object' ? o.l : {}; } catch (_) { return {}; }
};
const publierListe = (genre, liste) => {
  if (brut == null) return;   // registre pas lu : rien n'est gardé (la liste se filtre sur l'amorce)
  if (!listes) listes = lireListes();
  const l = listeACacher(brut, genre, liste, Date.now());
  if (!l) return;
  const avant = listes[genre];
  const memes = avant && avant.items.length === l.items.length && avant.items.every((x, i) => x[0] === l.items[i][0] && x[1] === l.items[i][1]);
  if (memes && Date.now() - (Number(avant.at) || 0) < 60e3) return;
  listes = { ...listes, [genre]: l };
  try { const p = proprio(); if (p) localStorage.setItem(CLE_LISTES, JSON.stringify({ owner: p, l: listes })); } catch (_) { /* rien */ }
  signaler();
};
// Le journal de l'extension (toutes les lignes `capte_journal_*`, fusionnées, comptes retirés écartés) — null = pas lu : on garde
// ce qu'on savait (une lecture ratée n'éteint ni n'allume rien).
export function poserJournalCapte(entrees) {
  const j = journalVersGenres(entrees);
  if (!j) return;
  journal = j; signaler();
}
export function comptesNouveaux() { if (brut == null) return {}; if (!listes) listes = lireListes(); return comptesEnVisite(comptesGenres(brut, listes, journal), visite); }
// (24 déc.) LA VISITE D'UN ONGLET (la règle : ./nouveaute.js « LA VISITE D'UN ONGLET ») — posée par la coque à chaque changement
// d'onglet ; quitter l'onglet note vu tout ce qui y était, arrivées pendant la visite comprises.
let visite = null;
export const visiteEnCours = () => visite;
export function poserVisiteOnglet(cle, genres, maintenant = Date.now()) {
  const g = Array.isArray(genres) ? genres.filter((x) => ECRAN_DU_GENRE[x]) : [];
  const k = cle && g.length ? String(cle) : '';
  if ((visite ? visite.cle : '') === k) return;
  const avant = visite;
  visite = k ? Object.freeze({ cle: k, genres: Object.freeze(g), debut: maintenant }) : null;
  if (avant && brut != null) { if (!listes) listes = lireListes(); const r = marquesFinVisite(brut, listes, avant, maintenant); if (r) { ecrire(r); return; } }
  signaler();
}
export function useCompteNouveaux(ecran) { useTick(); return compteEcran(comptesNouveaux(), ecran); }

const normaliser = (items) => (Array.isArray(items) ? items.map((x) => (x ? { id: x.id == null ? '' : String(x.id), t: versMs(x.t) } : null)).filter((x) => x && x.id) : null);

export function useNouveautes(genre, items) {
  useTick();
  const liste = React.useMemo(() => normaliser(items), [items]);
  React.useEffect(() => { if (brut !== undefined && !estAmorce(brut, genre)) ecrire(amorcer(brut, genre)); });
  const ns = new Set();
  if (liste && brut != null) for (const x of liste) if (estNouveau(brut, genre, x.id, x.t)) ns.add(x.id);
  const n = liste && brut != null ? ns.size : null;
  React.useEffect(() => { if (liste && brut != null) publierListe(genre, liste); }, [genre, liste, brut]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { nouveaux: ns, n, estNouveau: (id) => ns.has(String(id)) };
}

// (21 déc., moment 8) Une scène d'arrivée RETIENT la note « vu » de ses rangées : elles restent allumées pendant qu'elles
// arrivent ; la scène les note vues elle-même après la pose (src/colis/ArriveeBordereau.jsx).
const retenus = new Set();
export function retenirVu(genre, ids, oui = true) { for (const id of ids || []) { const k = genre + ':' + String(id); if (oui) retenus.add(k); else retenus.delete(k); } }

export function marquerOuvert(genre, id, t) {
  const tm = versMs(t);
  if (brut == null || tm == null || id == null) return;
  if (genreEnVisite(visite, genre)) return;   // (24 déc.) l'onglet en visite garde sa surbrillance jusqu'à la sortie
  ecrire(marquerVus(brut, genre, [{ id: String(id), t: tm }]));
}

// Une seule observation pour toutes les marques.
let io = null;
const surVu = new WeakMap();
const observer = (el, f) => {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  if (!io) io = new IntersectionObserver((ents) => { for (const e of ents) { const g = surVu.get(e.target); if (g) g(e.isIntersecting && e.intersectionRatio > 0); } }, { threshold: [0, 0.6] });
  surVu.set(el, f); io.observe(el);
  return () => { surVu.delete(el); try { io.unobserve(el); } catch (_) { /* rien */ } };
};
// La rangée hôte : d'abord une rangée de liste (la plus proche), sinon le bouton qui porte la marque.
const HOTES = ['[data-nouveau-hote],li,tr,[role="row"],[role="listitem"],.n-rangee,.n-v3-ligne', 'button,a,[role="button"]'];
const hoteDe = (el, hote) => { const p = el && el.parentElement; if (!p) return null; if (hote) return p.closest(hote); for (const h of HOTES) { const x = p.closest(h); if (x) return x; } return null; };
const SANS_MOUVEMENT = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// (22 déc.) L'ARRIVÉE EN MOUVEMENT (règle pure : ./arrivee.js) — la ligne que cette marque allume glisse à sa place, une fois
// par ouverture. Aucune mémoire de plus que `arrivees` (en mémoire vive, jamais écrite) : le registre reste `vrm_captes_vus`.
const arrivees = new Set();
let rangLot = 0, lotMinuteur = 0;
const prochainRang = () => {
  const r = rangLot++;
  if (!lotMinuteur) { const fin = () => { rangLot = 0; lotMinuteur = 0; }; try { lotMinuteur = requestAnimationFrame(fin); } catch (_) { lotMinuteur = setTimeout(fin, 16); } }
  return r;
};
// (27 déc., Julien : « au chargement, les boutons ont une place précise ») Les lignes que l'écran montre EN S'OUVRANT ne glissent pas : leur
// marque apparaît en fondu, à sa place. Le glissement reste pour ce qui arrive ensuite, écran déjà posé.
const ecransPoses = new Map();
function seCharge(hote) {
  let ecran = ''; try { const m = hote.closest('[data-ecran]'); ecran = m ? m.getAttribute('data-ecran') || '' : ''; } catch (_) { /* rien */ }
  const t = Date.now(); if (!ecransPoses.has(ecran)) ecransPoses.set(ecran, t);
  return t - ecransPoses.get(ecran) < 2500;
}
function arriver(hote, marque, genre, id) {
  const cle = cleArrivee(genre, id);
  if (!cle || !hote) return;
  const deja = arrivees.has(cle);
  arrivees.add(cle);
  if (deja) return;
  if (retenus.has(cle)) return;   // une scène d'arrivée (le bordereau qui vole, src/colis/ArriveeBordereau.jsx) EST son arrivée : jamais deux mouvements
  let visible = false;
  try { const b = hote.getBoundingClientRect(); visible = b.width > 0 && b.bottom > 0 && b.top < (window.innerHeight || 0); } catch (_) { /* rien */ }
  const plan = planArrivee({ rang: visible ? prochainRang() : 0, reduit: SANS_MOUVEMENT() || seCharge(hote), visible, deja });
  for (const p of plan) {
    const el = p.cible === 'hote' ? hote : marque;
    if (el && typeof el.animate === 'function') { try { el.animate(p.images, p.options); } catch (_) { /* rien */ } }
  }
}
// (24 déc., revue-design-3 — Julien : « une vraie surbrillance », « bien entouré ») LA SURBRILLANCE DE L'HÔTE, posée en style de
// l'élément avec `!important` : les écrans repeignent leurs rangées dans des couches (`@layer`) dont les `!important` battaient
// la feuille partagée (Messages : aucune teinte, aucun anneau). Les VALEURS restent dans src/vu/nouveaute.css (jetons
// `--vrm-nouveau-*`, selon le thème) ; ici, seulement « où ». Une ligne de tableau n'est pas peinte ici : ses cellules le sont
// par la feuille (fond sur toute la rangée, barre à gauche). Des hôtes voisins collés (une liste) : la barre à gauche au lieu de
// l'anneau (`data-vrm-nouveau-suite`) — rien ne s'empile, rien ne double. Effacé à la fin (vu ⇒ le fondu de la feuille).
function peindreHote(h, allume) {
  if (!allume || !h || !h.style || h.tagName === 'TR') return () => {};
  // Une SUITE de rangées nouvelles collées (une liste) : ni boîtes empilées ni arêtes doublées — chacune prend la barre à gauche
  // (comme une ligne de tableau), la première aussi. Mesuré après la mise en page (l'image suivante, puis un peu après : une liste
  // se pose en plusieurs fois) ; des cartes espacées (≥ 2 px) gardent chacune leur anneau.
  const collee = () => {
    try {
      const prec = h.previousElementSibling;
      if (!h.isConnected || !prec || !prec.hasAttribute('data-vrm-nouveau') || prec.getAttribute('data-vrm-nouveau') === 'vu') return;
      const a = prec.getBoundingClientRect(), b = h.getBoundingClientRect();
      if (a.height > 0 && b.height > 0 && Math.abs(b.top - a.bottom) < 1.5) { h.setAttribute('data-vrm-nouveau-suite', '1'); prec.setAttribute('data-vrm-nouveau-suite', '1'); }
    } catch (_) { /* rien */ }
  };
  // Un hôte que son parent ROGNE au ras (une carte qui glisse dans sa coulisse) : le halo extérieur serait coupé en rectangle — il
  // rayonne alors DEDANS (`data-vrm-nouveau-dedans`). Rien n'est jamais coupé.
  const rogne = () => {
    try {
      const b = h.getBoundingClientRect();
      for (let p = h.parentElement, i = 0; p && i < 3; p = p.parentElement, i++) {
        const cs = getComputedStyle(p);
        if (!/hidden|clip|auto|scroll/.test(cs.overflow + cs.overflowX + cs.overflowY)) continue;
        const r = p.getBoundingClientRect();
        if (b.left - r.left < 14 || r.right - b.right < 14 || b.top - r.top < 10 || r.bottom - b.bottom < 10) { h.setAttribute('data-vrm-nouveau-dedans', '1'); return; }
      }
    } catch (_) { /* rien */ }
  };
  const mesurer = () => { collee(); rogne(); };
  mesurer();
  let image = 0, minuteur = 0;
  try { image = requestAnimationFrame(mesurer); } catch (_) { /* rien */ }
  minuteur = setTimeout(mesurer, 400);
  // Le fond : une IMAGE (un dégradé plein de la teinte) posée PAR-DESSUS la couleur de la carte — jamais sa couleur remplacée.
  const avant = { bg: h.style.getPropertyValue('background-image'), bgp: h.style.getPropertyPriority('background-image'), bs: h.style.getPropertyValue('box-shadow'), bsp: h.style.getPropertyPriority('box-shadow') };
  h.style.setProperty('background-image', 'linear-gradient(var(--vrm-nouveau-fond-hote), var(--vrm-nouveau-fond-hote))', 'important');
  h.style.setProperty('box-shadow', 'var(--vrm-nouveau-ombre-hote)', 'important');
  return () => {
    try { cancelAnimationFrame(image); } catch (_) { /* rien */ }
    clearTimeout(minuteur);
    h.removeAttribute('data-vrm-nouveau-suite');
    h.removeAttribute('data-vrm-nouveau-dedans');
    if (avant.bg) h.style.setProperty('background-image', avant.bg, avant.bgp); else h.style.removeProperty('background-image');
    if (avant.bs) h.style.setProperty('box-shadow', avant.bs, avant.bsp); else h.style.removeProperty('box-shadow');
  };
}
export const _arriveesPourBanc = () => [...arrivees];

export function MarqueNouveau({ genre, id, t, forte, hote, className = '' }) {
  useTick();
  const tm = versMs(t);
  const sid = id == null ? '' : String(id);
  const neuf = brut != null && sid !== '' && estNouveau(brut, genre, sid, tm);
  // allumée : 'oui' (nouvelle) → 'vu' (notée vue, s'efface en fondu) → 'non'
  const [phase, setPhase] = React.useState(neuf ? 'oui' : 'non');
  React.useEffect(() => { if (neuf && phase === 'non') setPhase('oui'); }, [neuf]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ref = React.useRef(null);
  const fort = forte == null ? estFort(genre) : !!forte;
  // La rangée hôte se teinte (sans toucher au style de l'écran) : un attribut, la feuille partagée fait le reste.
  React.useEffect(() => {
    const el = ref.current; if (!el || phase === 'non') return undefined;
    const h = hoteDe(el, hote);
    if (!h) return undefined;
    h.setAttribute('data-vrm-nouveau', phase === 'vu' ? 'vu' : (fort ? 'fort' : '1'));
    const efface = peindreHote(h, phase === 'oui');   // (24 déc.) la surbrillance, en style de l'hôte (aucune couche d'écran ne la recouvre)
    if (phase === 'oui') arriver(h, el, genre, sid);   // (22 déc.) la ligne arrive en mouvement (une fois par ouverture)
    const toucher = () => marquerOuvert(genre, sid, tm);
    h.addEventListener('click', toucher);
    return () => { h.removeEventListener('click', toucher); efface(); h.removeAttribute('data-vrm-nouveau'); };   // remis aussitôt par l'effet suivant (même image)
  }, [phase, fort, hote, genre, sid, tm]);
  // (24 déc.) Sur l'onglet en visite, rien n'est noté vu ici : la sortie de l'onglet note tout (`poserVisiteOnglet`).
  // Vue ≥ 1 s à l'écran (page visible) ⇒ notée ; puis le fondu. (21 déc.) Pas pendant l'arrivée d'un bordereau (« moment 8 »,
  // src/colis/ArriveeBordereau.jsx, `retenirVu`) : c'est la scène qui la note vue après sa pose.
  React.useEffect(() => {
    const el = ref.current; if (!el || phase !== 'oui') return undefined;
    let minuteur = null;
    const arreter = observer(el, (visible) => {
      if (minuteur) { clearTimeout(minuteur); minuteur = null; }
      if (visible && !(typeof document !== 'undefined' && document.hidden) ) minuteur = setTimeout(() => { minuteur = null; if (brut != null && !retenus.has(genre + ':' + sid) && !genreEnVisite(visite, genre)) ecrire(marquerVus(brut, genre, [{ id: sid, t: tm }])); }, VU_APRES_MS);
    });
    return () => { if (minuteur) clearTimeout(minuteur); arreter(); };
  }, [phase, genre, sid, tm]);
  // Notée vue (ici ou sur un autre appareil) : elle reste un instant, puis s'efface.
  React.useEffect(() => {
    if (phase !== 'oui' || neuf) return undefined;
    const a = setTimeout(() => setPhase('vu'), SANS_MOUVEMENT() ? 0 : 1600);
    return () => clearTimeout(a);
  }, [phase, neuf]);
  React.useEffect(() => {
    if (phase !== 'vu') return undefined;
    const a = setTimeout(() => setPhase('non'), SANS_MOUVEMENT() ? 0 : 700);
    return () => clearTimeout(a);
  }, [phase]);
  if (phase === 'non') return null;
  return (
    <span ref={ref} className={'vrm-nouveau' + (fort ? ' is-fort' : '') + (phase === 'vu' ? ' is-vu' : '') + (className ? ' ' + className : '')}
      data-nouveau={genre} data-nouveau-id={sid} data-nouveau-phase={phase}>
      <span className="vrm-nouveau-diode" aria-hidden="true"/><span className="vrm-nouveau-mot">{tr('vu.nouveau')}</span>
    </span>
  );
}

// La diode du menu : le nombre de nouveautés d'une entrée (jamais le même nombre que le badge « à faire » posé à côté).
export function DiodeNouveaux({ ecran, dejaN = null, place = '' }) {
  const n = useCompteNouveaux(ecran);
  if (!(n > 0)) return null;
  // (24 déc., Julien : « comme sur iPhone, des pastilles rouges avec un 1 ») Sur un onglet (barre du bas, tête de la colonne) : « 9+ » au-delà.
  const plafond = place === 'barre' || place === 'lat' ? 9 : 99;
  const nombre = n === dejaN ? null : (n > plafond ? plafond + '+' : String(n));
  return <><span className={'vrm-nav-nouveaux' + (place ? ' vrm-nav-nouveaux-' + place : '')} data-nav-nouveaux={ecran} data-n={String(n)} aria-hidden="true">
    <span className="vrm-nouveau-diode"/>{nombre}</span><span className="vrm-sr-seul"> · {tr('vu.nouveauxN', { n })}</span></>;
}

// (24 déc.) La diode d'un SITE (tête de la colonne) ou d'un onglet de son espace (src/navigation/espaces.js).
// (31 déc., v19) L'onglet Messages d'un site porte ses conversations À LIRE (la règle de l'écran, src/messagesNonLus.js) : le nombre que la
// bulle du haut disait pour tous les sites réunis. Posé par la coque ; pas su ⇒ les nouveautés, comme les autres onglets.
let aLire = {};
export function poserMessagesALire(o) {
  const n = {}; for (const [s, v] of Object.entries(o || {})) if (Number.isFinite(v)) n[s] = Math.max(0, v);
  if (JSON.stringify(n) === JSON.stringify(aLire)) return;
  aLire = n; signaler();
}
export function DiodeEspace({ site, onglet = null, place = '' }) {
  useTick();
  const lire = onglet === 'messages' && Number.isFinite(aLire[site]) ? aLire[site] : null;
  const nv = compteEspace(comptesNouveaux(), site, onglet);
  // eBay : ses questions sans réponse ne sont dans aucun registre de nouveautés, elles comptent telles quelles sur l'onglet du site.
  const n = lire != null ? lire : !onglet && site === 'ebay' && aLire.ebay > 0 ? (nv || 0) + aLire.ebay : nv;
  if (!(n > 0)) return null;
  const cle = onglet ? site + ':' + onglet : site;
  return <><span className={'vrm-nav-nouveaux' + (place ? ' vrm-nav-nouveaux-' + place : '')} data-nav-nouveaux={cle} data-n={String(n)} aria-hidden="true">
    <span className="vrm-nouveau-diode"/>{n > (place === 'barre' || place === 'lat' ? 9 : 99) ? (place === 'barre' || place === 'lat' ? '9+' : '99+') : String(n)}</span><span className="vrm-sr-seul"> · {lire != null ? tr('messages.messagesNonLus', { n }) : tr('vu.nouveauxN', { n })}</span></>;
}

// Les marques déjà vues, pour un audit qui lit l'état sans rien écrire.
export const _pourBanc = { lireRegistre: () => lireRegistre(brut) };
