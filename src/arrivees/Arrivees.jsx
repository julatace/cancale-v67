// ── LES ARRIVÉES : LE VOL, LE MOT DU ROBOT, LES NOMBRES SUR LES ONGLETS, « NOUVEAU » DANS L'ÉCRAN (20 déc.) ─────────────────
// Les règles : ./arrivees.js (pures). Monté une fois par la coque (App.jsx, à côté de `FeuilleArrivee`, qui lit le journal).
//   1. AU RETOUR (ouverture de VRM, onglet revenu) : ce que l'extension a rangé depuis la dernière visite de CET appareil arrive
//      en haut de l'écran — le robot dit « Pendant ton absence, j'ai rangé 6 nouveautés. », les cartes (photo, nature, titre ;
//      6 au plus, « +N » ensuite) entrent l'une après l'autre, puis chacune VOLE vers son onglet (Achats, Annonces, Ventes…),
//      où son nombre se pose. Environ 2,5 s ; rien ne se touche (`pointer-events: none`) : aucun geste n'est jamais bloqué.
//      Ce n'est ni une feuille ni un dialogue : une couche `role="status"` qui s'efface seule (banc sans-feuille-seule).
//   2. EN DIRECT (VRM ouvert pendant que l'extension capte) : le même vol, plus court, par lots — un au plus toutes les 4 s.
//   3. DANS L'ONGLET : ce qu'il n'a PAS ENCORE VU est surligné (voile, « Nouveau »), rangée par rangée, jusqu'à ce qu'il l'ait
//      VUE : la rangée est restée à moitié visible environ 1 s (IntersectionObserver), ou il l'a ouverte (un toucher). Alors
//      elle seule s'efface en fondu, et le nombre de l'onglet descend d'une unité. Ouvrir VRM ou l'onglet ne vaut JAMAIS « vu ».
//      La mémoire est celle de ./arrivees.js (`vrm_nonvus`, la même sur tous ses appareils : vue sur l'iPhone, vue partout).
// Mouvement réduit (`prefers-reduced-motion`) ⇒ aucun vol : les nombres et le surlignage seuls. Réglage « Dire ce que l'extension
// capte » coupé, saisie en cours, feuille ouverte, VRM caché ⇒ pas de vol (les nombres et le surlignage restent).
// Photos et titres : ce que les écrans ont DÉJÀ lu (`lireCopie`, sans aucune lecture de plus), par identité (./details.js) ;
// rien de su ⇒ la carte garde l'icône de sa nature (jamais un titre deviné).
import React from 'react';
import { tr } from '../i18n/index.js';
import Robot from '../robot/Robot.jsx';
import { detailsDepuis, detailDeCommande } from '../capteNotif/details.js';
import { cleEntree } from '../capteNotif/arrivee.js';
import { ICONE_SORTE } from '../capteNotif/CarteCapte.jsx';
import { capteCoupe } from '../capteNotif/regle.js';
import { EVT_ARRIVEES, prendreDernierLot, ongletDe, abonnerArrivees, comptesOnglets, enAttenteDe, marquerVus, selecteursDe, configurerNuage } from './arrivees.js';
import { courbe, bouger, bosse, poserNombre, entreeNouveau } from './mouvement.js';
import './arrivees.css';

export const CARTES_MAX = 6;
const ECART_DIRECT_MS = 4000;    // en direct : un lot au plus toutes les 4 s (nombres + pouls, l’île de CapteNotif annonce)
const DETAILS_MAX_MS = 1500;     // ce qui n'est pas su à temps garde son icône
const VU_MS = 1000;              // une rangée « Nouveau » à moitié visible 1 s d'affilée : vue — jamais l'onglet seulement ouvert
const VU_PART = 0.5;             // … au moins la moitié de la rangée (ou la moitié de l'écran pour une rangée plus haute que lui)
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const DECALE_MS = 40;            // les cartes et les rangées arrivent l'une après l'autre (30–50 ms)
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const visible = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
function saisieActive() {
  const a = document.activeElement; if (!a || a === document.body) return false;
  if (a.isContentEditable) return true;
  const t = String(a.tagName || '').toLowerCase();
  return t === 'textarea' || t === 'select' || (t === 'input' && !/^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/i.test(String(a.type || 'text')));
}
// L'onglet visible d'une nouveauté (la barre du bas, ou la colonne de l'ordinateur) ; aucun ⇒ la carte s'efface sur place.
// (`data-nav-cible` : l'onglet « Annonces » de la barre du bas s'appelle `paires` et ouvre `annonces`.)
const entreesDe = (tab) => [...document.querySelectorAll(`[data-nav-entree="${tab}"],[data-nav-cible="${tab}"]`)];
const ongletDeEntree = (el) => el.getAttribute('data-nav-cible') || el.getAttribute('data-nav-entree');
const cibleOnglet = (tab) => entreesDe(tab).find(visible) || null;

// Photo, titre, prix de chaque nouveauté, par identité, dans ce que l'app a DÉJÀ lu (commandes, boîtes, dressings).
export async function detailsCartes(entrees, lireCopie) {
  if (typeof lireCopie !== 'function') return {};
  const out = await detailsDepuis(entrees.filter((e) => e.s !== 'annonces' && e.p !== 'kops'), lireCopie).catch(() => ({}));
  const lus = new Map();
  await Promise.all(entrees.filter((e) => e.s === 'annonces' && e.p === 'vinted' && /^\d{1,20}$/.test(String(e.c)) && /^\d{1,20}$/.test(String(e.id))).map(async (e) => {
    if (!lus.has(e.c)) lus.set(e.c, Promise.resolve().then(() => lireCopie(e.c, 'listings')).catch(() => null));
    const l = await lus.get(e.c);
    if (!Array.isArray(l)) return;
    const memes = l.filter((x) => x && String(x.id) === String(e.id));
    if (memes.length !== 1) return;                     // aucune, ou deux sous la même identité : rien n'est affirmé
    const d = detailDeCommande(memes[0]); if (d) out[cleEntree(e)] = d;
  }));
  return out;
}

// ── les nombres posés sur les onglets ────────────────────────────────────────
// Un petit nombre (`.vrm-arr-n`) dans chaque entrée `[data-nav-entree]` de l'onglet ; `attente` : un onglet dont la carte est
// encore en vol (son nombre se pose à l'atterrissage).
function poserComptes(comptes, attente) {
  for (const el of document.querySelectorAll('[data-nav-entree]')) {
    const tab = ongletDeEntree(el);
    const n = comptes[tab] || 0;
    let sp = el.querySelector('.vrm-arr-n');
    if (!n) { if (sp) { sp.remove(); el.removeAttribute('aria-description'); } continue; }
    if (!sp) {
      sp = document.createElement('span'); sp.className = 'vrm-arr-n'; sp.setAttribute('aria-hidden', 'true');
      const hote = el.querySelector('.n-onglet-icone') || el;
      if (getComputedStyle(hote).position === 'static') hote.style.position = 'relative';
      hote.appendChild(sp);
    }
    const txt = n > 99 ? '99+' : String(n);
    // En vol, le nombre attend l'atterrissage (caché) : il défilera à ce moment-là, pas avant.
    if (!attente.has(tab)) poserNombre(sp, txt, n);
    sp.setAttribute('data-arrivees-n', String(n));
    if (attente.has(tab)) sp.setAttribute('data-arr-attente', ''); else sp.removeAttribute('data-arr-attente');
    el.setAttribute('aria-description', tr('arr.onglet', { n }));
  }
}
// L'atterrissage sur un onglet : la petite bosse de son icône, et son nombre qui défile jusqu'à sa valeur.
const pouls = (tab) => {
  const comptes = comptesOnglets();
  for (const e of entreesDe(tab)) {
    if (visible(e)) bosse(e.querySelector('.n-onglet-icone') || e.querySelector('svg') || null);
    for (const sp of e.querySelectorAll('.vrm-arr-n')) {
      sp.removeAttribute('data-arr-attente');
      const n = comptes[tab] || Number(sp.getAttribute('data-arrivees-n')) || 0;
      if (n) poserNombre(sp, n > 99 ? '99+' : String(n), n);
    }
  }
};

// ── le surlignage dans l'écran ───────────────────────────────────────────────
const ATTR = 'data-vrm-nouveau';
const AIR = 8;   // px d'air entre le voile et le contenu de la rangée
// Une rangée qui est ELLE-MÊME une carte (son propre fond, ses coins arrondis — les conversations Kops) : le voile prend SA
// forme, sans air (il déborderait de la carte) ; une rangée DANS une carte reçoit 8 px d'air (dans la carte).
const transparent = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
const chevauche = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
// L'étiquette ne couvre jamais un texte de la rangée : en bas à droite, sinon en haut à droite, sinon la diode seule dans
// la marge gauche (« Nouveau » reste lu par les lecteurs d'écran).
function placerEtiquette(el, tag) {
  const textes = () => [...el.querySelectorAll('*')].filter((x) => x !== tag && !tag.contains(x) && x.childElementCount === 0 && (x.textContent || '').trim()).map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
  for (const pos of ['', 'haut', 'bord']) {
    if (pos) tag.setAttribute('data-pos', pos); else tag.removeAttribute('data-pos');
    if (pos === 'bord') return;
    const r = tag.getBoundingClientRect();
    if (!r.width || !textes().some((t) => chevauche(r, t))) return;
  }
}
function marquer(el, lib, rang = -1) {
  if (el.hasAttribute(ATTR)) return false;
  const cs = getComputedStyle(el);
  const carte = !transparent(cs.backgroundColor) && parseFloat(cs.borderTopLeftRadius) >= 8;
  const rayon = cs.borderRadius;
  el.setAttribute(ATTR, '');
  if (cs.position === 'static') { el.style.position = 'relative'; el.__vrmArrPos = true; }
  const px = (v) => parseFloat(v) || 0;
  el.__vrmArrAir = { ml: el.style.marginLeft, mr: el.style.marginRight, pl: el.style.paddingLeft, pr: el.style.paddingRight, br: el.style.borderRadius };
  // La carte qui contient la rangée (le premier parent qui a un fond) : une rangée posée bord à bord (1512, Achats) n'a pas
  // la place de 8 px d'air dedans — elle garde son propre remplissage, le voile s'arrête au bord de la carte.
  let bordABord = false;
  if (!carte) {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (transparent(getComputedStyle(p).backgroundColor)) continue;
      const r = el.getBoundingClientRect(), q = p.getBoundingClientRect();
      bordABord = r.left - q.left < AIR || q.right - r.right < AIR;
      break;
    }
  }
  if (carte) {
    el.setAttribute('data-vrm-nouveau-carte', '');
    el.style.borderRadius = rayon;
  } else if (bordABord) {
    el.setAttribute('data-vrm-nouveau-bord', '');
  } else {
    // 8 px d'air autour du contenu : la rangée s'élargit de 8 px de chaque côté (marge négative = remplissage en plus),
    // son contenu reste exactement à sa place — rien ne bouge à l'apparition ni au départ.
    el.style.marginLeft = (px(cs.marginLeft) - AIR) + 'px'; el.style.marginRight = (px(cs.marginRight) - AIR) + 'px';
    el.style.paddingLeft = (px(cs.paddingLeft) + AIR) + 'px'; el.style.paddingRight = (px(cs.paddingRight) + AIR) + 'px';
  }
  const voile = document.createElement('span'); voile.className = 'vrm-nouveau-voile'; voile.setAttribute('data-vrm-nouveau-voile', ''); voile.setAttribute('aria-hidden', 'true');
  el.appendChild(voile);   // à la fin, comme l'étiquette : aucun « :first-child » de la rangée ne change
  const tag = document.createElement('span'); tag.className = 'vrm-nouveau-tag'; tag.setAttribute('data-vrm-nouveau-tag', '');
  const mot = document.createElement('span'); mot.className = 'vrm-nouveau-mot'; mot.textContent = lib; tag.appendChild(mot);
  el.appendChild(tag);
  placerEtiquette(el, tag);
  if (rang >= 0) entreeNouveau(el, tag, rang);   // seulement au premier passage (jamais rejoué sur une rangée redessinée)
  return true;
}
function demarquer(el) {
  el.removeAttribute(ATTR); el.removeAttribute('data-vrm-nouveau-fin'); el.removeAttribute('data-vrm-nouveau-carte'); el.removeAttribute('data-vrm-nouveau-bord');
  for (const t of el.querySelectorAll(':scope > [data-vrm-nouveau-tag], :scope > [data-vrm-nouveau-voile]')) t.remove();
  if (el.__vrmArrPos) { el.style.position = ''; delete el.__vrmArrPos; }
  const a = el.__vrmArrAir; if (a) { el.style.marginLeft = a.ml; el.style.marginRight = a.mr; el.style.paddingLeft = a.pl; el.style.paddingRight = a.pr; el.style.borderRadius = a.br; delete el.__vrmArrAir; }
}
const toutDemarquer = () => { for (const el of document.querySelectorAll(`[${ATTR}]`)) demarquer(el); };

function useSurlignage(tab) {
  React.useEffect(() => {
    if (!tab) return undefined;
    const lib = tr('arr.nouveau');
    let mort = false;
    const debut = Date.now();
    let rang = 0;
    let liste = [];                        // les nouveautés pas vues de CET onglet, avec leurs sélecteurs
    const minuteurs = new Map();           // rangée → minuterie « vue dans 1 s »
    // Les clés (identités) qu'une rangée montre : toutes les nouveautés dont un sélecteur la désigne (un achat lu par Kops ET par
    // l'extension est UNE rangée : la voir les voit toutes les deux).
    const clesDe = (el) => liste.filter((x) => x.sel.some((q) => { try { return el.matches(q); } catch (_) { return false; } })).map((x) => x.k);
    const vue = (el) => {
      if (mort || !el.hasAttribute(ATTR) || el.hasAttribute('data-vrm-nouveau-fin')) return;
      clearTimeout(minuteurs.get(el)); minuteurs.delete(el);
      const cles = clesDe(el);
      el.setAttribute('data-vrm-nouveau-fin', '');
      try { io && io.unobserve(el); } catch (_) { /* rien */ }
      setTimeout(() => { if (el.hasAttribute('data-vrm-nouveau-fin')) demarquer(el); }, reduit() ? 0 : 700);
      if (cles.length) marquerVus(cles);
    };
    // Vu = À L'ÉCRAN : sous la barre du haut (≈ 60 px), au-dessus de la barre d'onglets du bas (≈ 90 px), la moitié au moins.
    const assez = (en) => {
      if (!en.isIntersecting || document.visibilityState === 'hidden') return false;
      const h = en.boundingClientRect.height || 0, rb = en.rootBounds ? en.rootBounds.height : (window.innerHeight || 0);
      return en.intersectionRatio >= VU_PART || (h > 0 && en.intersectionRect.height >= Math.min(h, rb) * VU_PART);
    };
    let io = null;
    try {
      io = new IntersectionObserver((ens) => {
        for (const en of ens) {
          const el = en.target;
          if (assez(en)) { if (!minuteurs.has(el)) minuteurs.set(el, setTimeout(() => vue(el), VU_MS)); }
          else { clearTimeout(minuteurs.get(el)); minuteurs.delete(el); }
        }
      }, { rootMargin: '-60px 0px -90px 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
    } catch (_) { io = null; }
    // Un toucher sur une rangée « Nouveau » (l'ouvrir) : vue tout de suite.
    const surToucher = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest(`[${ATTR}]`) : null; if (el) vue(el); };
    document.addEventListener('click', surToucher, true);
    const relire = () => { liste = enAttenteDe(tab).map((e) => ({ k: cleEntree(e), sel: selecteursDe(e) })).filter((x) => x.sel.length); };
    const passe = () => {
      if (mort) return;
      relire();
      const sel = [...new Set(liste.flatMap((x) => x.sel))].join(',');
      // Ce qui n'est plus « pas vu » (vu sur un autre appareil, relu du nuage) s'efface en fondu.
      for (const el of document.querySelectorAll(`[${ATTR}]:not([data-vrm-nouveau-fin])`)) {
        if (!sel || !clesDe(el).length) { try { io && io.unobserve(el); } catch (_) { /* rien */ } el.setAttribute('data-vrm-nouveau-fin', ''); setTimeout(() => demarquer(el), reduit() ? 0 : 700); }
      }
      if (!sel) return;
      // Les rangées trouvées dans les 2 premières secondes arrivent en décalé ; celles qui naissent plus tard (défilement,
      // liste redessinée) se posent sans mouvement — rien ne rebondit sous le doigt.
      const anime = Date.now() - debut < 2000;
      try {
        for (const el of document.querySelectorAll(sel)) {
          if (el.closest('[inert],[hidden]') || el.hasAttribute('data-vrm-nouveau-fin')) continue;
          if (marquer(el, lib, anime ? rang : -1)) { rang++; try { io && io.observe(el); } catch (_) { /* rien */ } }
        }
      } catch (_) { /* rien */ }
    };
    passe();
    // Les écrans arrivent à la demande, les listes se redessinent et défilent : on repasse (léger : un querySelectorAll) tant
    // que l'onglet est ouvert ; un changement de la mémoire (ici ou sur un autre appareil) repasse tout de suite.
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') passe(); }, 800);
    const off = abonnerArrivees(passe);
    return () => {
      mort = true; clearInterval(t); off();
      document.removeEventListener('click', surToucher, true);
      for (const x of minuteurs.values()) clearTimeout(x);
      try { io && io.disconnect(); } catch (_) { /* rien */ }
      toutDemarquer();
    };
  }, [tab]);
}

// ── la couche d'arrivée ──────────────────────────────────────────────────────
function CarteVol({ c, Icon }) {
  const [ko, setKo] = React.useState(false);
  const d = c.d || {};
  return (
    <div className="vrm-arr-carte" data-arr-carte={c.s} data-arr-onglet={c.tab || ''} data-arr-photo={d.photo && !ko ? '1' : '0'}>
      <span className="vrm-arr-vignette">
        {Icon ? <Icon name={c.s === 'comptes' ? 'compte' : ICONE_SORTE[c.s] || 'bell2'} size={22}/> : null}
        {d.photo && !ko ? <img src={d.photo} alt="" decoding="async" onError={() => setKo(true)}/> : null}
      </span>
      <span className="vrm-arr-nature">{tr(c.s === 'comptes' ? 'arr.un.comptes' : `capte.arrivee.un.${c.s}`)}</span>
      {d.titre || d.nom ? <span className="vrm-arr-titre">{d.titre || d.nom}</span> : null}
    </div>
  );
}

export default function Arrivees({ tab = '', lireCopie = null, Icon = null, feuilleOuverte = () => false, save = null }) {
  // « Pas encore vu » voyage avec la ligne `main` (SYNC_KEYS) : la coque prête son `save`.
  if (typeof save === 'function') configurerNuage({ save });
  useSurlignage(tab);
  const [vol, setVol] = React.useState(null);   // { id, direct, kops, n, cartes: [{ k, s, tab, d }] }
  const file = React.useRef({ neuves: [], direct: true, kops: false, t: 0 });
  const enCours = React.useRef(false);
  const finPrec = React.useRef(0);
  const attente = React.useRef(new Set());
  const couche = React.useRef(null);
  const ref = React.useRef({}); ref.current = { lireCopie, feuilleOuverte };

  // Les nombres des onglets : à chaque changement, et repassés (un onglet redessiné les perdrait) tant qu'il y en a.
  React.useEffect(() => {
    const f = () => poserComptes(comptesOnglets(), attente.current);
    f();
    const off = abonnerArrivees(f);
    const t = setInterval(() => { if (Object.keys(comptesOnglets()).length || document.querySelector('.vrm-arr-n')) f(); }, 1500);
    return () => { off(); clearInterval(t); };
  }, []);
  React.useEffect(() => { poserComptes(comptesOnglets(), attente.current); }, [tab]);

  const jouer = React.useCallback(async () => {
    if (enCours.current) return;
    const lot = file.current; if (!lot.neuves.length) return;
    file.current = { neuves: [], direct: true, kops: false, t: 0 };
    const sansVol = reduit() || capteCoupe() || document.visibilityState === 'hidden' || saisieActive();
    if (sansVol) return;                                    // les nombres et le surlignage disent tout
    // EN DIRECT, l'île de CapteNotif annonce déjà chaque capture (une île par lot, `capte:` + clé) : pas de seconde
    // annonce par-dessus — les nombres se posent sur leurs onglets avec un pouls, le surlignage fait le reste.
    if (lot.direct) { poserComptes(comptesOnglets(), new Set()); for (const tab of new Set(lot.neuves.map(ongletDe).filter(Boolean))) pouls(tab); return; }
    enCours.current = true;
    let monte = false;
    try {
      // Le démarrage d'abord (l'écran d'ouverture), puis aucune feuille par-dessus.
      for (let i = 0; i < 40 && (() => { const d = document.getElementById('vrm-demarrage'); return d && !d.hasAttribute('data-sortie') && getComputedStyle(d).opacity !== '0'; })(); i++) await attendre(200);
      for (let i = 0; i < 40 && ref.current.feuilleOuverte(); i++) await attendre(250);
      if (ref.current.feuilleOuverte()) return;
      const entrees = lot.neuves.slice().sort((a, b) => b.t - a.t);
      const montrees = entrees.slice(0, CARTES_MAX);
      const det = await Promise.race([detailsCartes(montrees, ref.current.lireCopie), attendre(DETAILS_MAX_MS).then(() => ({}))]).catch(() => ({}));
      // Kops : la photo et le titre viennent de la ligne lue elle-même (`e.d`), jamais devinés.
      const cartes = montrees.map((e) => ({ k: cleEntree(e), s: e.s, tab: ongletDe(e), d: det[cleEntree(e)] || (e.d && (e.d.photo || e.d.titre || e.d.nom) ? e.d : null) }));
      attente.current = new Set(cartes.map((c) => c.tab).filter(Boolean));
      poserComptes(comptesOnglets(), attente.current);
      setVol({ id: Date.now(), direct: lot.direct, kops: !!lot.kops, n: entrees.length, cartes });
      monte = true;
    } catch (_) { /* rien : les nombres et le surlignage restent */ } finally { if (!monte) enCours.current = false; }
  }, []);

  // Une couche montée : elle joue (WAAPI : transform et opacité seulement), puis se retire.
  React.useLayoutEffect(() => {
    if (!vol || !couche.current) return undefined;
    let mort = false;
    const racine = couche.current;
    const bulle = racine.querySelector('.vrm-arr-bulle');
    const cartes = [...racine.querySelectorAll('.vrm-arr-carte')];
    const plus = racine.querySelector('.vrm-arr-plus');
    const fond = racine.querySelector('.vrm-arr-fond');
    const tenir = vol.direct ? 700 : 1300;
    const anims = [];
    const anim = (el, k, o) => { try { const a = el.animate(k, { fill: 'both', ...o }); anims.push(a); return a; } catch (_) { return null; } };
    const E = courbe('entree'), V = courbe('vol');
    anim(racine, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: EASE_OUT });
    if (fond) anim(fond, [{ transform: 'scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: E.duration, easing: E.easing });
    if (bulle) anim(bulle, [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: E.duration, delay: 40, easing: E.easing });
    cartes.forEach((el, i) => anim(el, [{ transform: 'translateY(16px) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: E.duration, delay: 120 + i * DECALE_MS, easing: E.easing }));
    if (plus) anim(plus, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 120 + cartes.length * DECALE_MS, easing: EASE_OUT });
    const departVol = 120 + cartes.length * DECALE_MS + E.duration + tenir;
    const minuteries = [];
    minuteries.push(setTimeout(() => {
      if (mort) return;
      cartes.forEach((el, i) => {
        const tab = el.getAttribute('data-arr-onglet');
        const cible = tab ? cibleOnglet(tab) : null;
        const r = el.getBoundingClientRect();
        let k;
        if (cible) {
          const ic = cible.querySelector('.n-onglet-icone') || cible;
          const q = ic.getBoundingClientRect();
          const dx = q.left + q.width / 2 - (r.left + r.width / 2), dy = q.top + q.height / 2 - (r.top + r.height / 2);
          // Le transform sur un ressort (il arrive sans rebond sur l'icône) ; l'opacité à part, qui ne s'efface qu'à la fin.
          k = [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(.16)` }];
          anim(el, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: V.duration, delay: i * DECALE_MS, easing: EASE_OUT });
        } else k = [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-16px) scale(.9)', opacity: 0 }];
        const a = anim(el, k, { duration: cible ? V.duration : 260, delay: i * DECALE_MS, easing: cible ? V.easing : EASE_OUT });
        const atterrit = () => { if (!mort && tab) { attente.current.delete(tab); pouls(tab); } };
        if (a) a.finished.then(atterrit, atterrit); else atterrit();
      });
      if (plus) anim(plus, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE_OUT });
      if (fond) anim(fond, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 320, easing: EASE_OUT });
      // La phrase part AVEC son fond : sans lui, elle flotterait sur l'écran d'en dessous (vu au film du banc).
      if (bulle) anim(bulle, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 220, easing: EASE_OUT });
      minuteries.push(setTimeout(() => { if (mort) return; attente.current.clear(); poserComptes(comptesOnglets(), attente.current); setVol(null); }, V.duration + cartes.length * DECALE_MS + 320));
    }, departVol));
    return () => { mort = true; for (const t of minuteries) clearTimeout(t); for (const a of anims) { try { a.cancel(); } catch (_) { /* rien */ } } };
  }, [vol]);

  React.useEffect(() => {
    if (vol) return undefined;
    finPrec.current = Date.now();
    enCours.current = false;
    if (file.current.neuves.length) { const t = setTimeout(() => jouer(), ECART_DIRECT_MS); return () => clearTimeout(t); }
    return undefined;
  }, [vol, jouer]);

  // Les lots annoncés par ./arrivees.js : au retour, tout de suite ; en direct, groupés, un vol au plus toutes les 4 s.
  React.useEffect(() => {
    let t = 0;
    const f = (ev) => {
      const d = ev && ev.detail; if (!d || !Array.isArray(d.neuves) || !d.neuves.length) return;
      if (ev.type) prendreDernierLot();   // reçu en direct : il ne sera pas rejoué
      const vus = new Set(file.current.neuves.map(cleEntree));
      const deja = file.current.neuves.length;
      file.current = { neuves: [...file.current.neuves, ...d.neuves.filter((e) => !vus.has(cleEntree(e)))], direct: deja ? file.current.direct && !!d.direct : !!d.direct, kops: (deja && file.current.kops) || !!d.kops, t: Date.now() };
      if (enCours.current) return;
      clearTimeout(t);
      const attente0 = d.direct ? Math.max(600, finPrec.current + ECART_DIRECT_MS - Date.now()) : 400;
      t = setTimeout(() => jouer(), attente0);
    };
    window.addEventListener(EVT_ARRIVEES, f);
    { const d = prendreDernierLot(); if (d) f({ detail: d }); }   // annoncé avant que la couche soit chargée
    return () => { window.removeEventListener(EVT_ARRIVEES, f); clearTimeout(t); };
  }, [jouer]);

  if (!vol) return null;
  const reste = vol.n - vol.cartes.length;
  return (
    <div ref={couche} className="vrm-arr-couche" role="status" aria-live="polite" data-arrivees={vol.direct ? 'direct' : 'retour'} data-arrivees-n={String(vol.n)} data-arrivees-kops={vol.kops ? '1' : undefined}>
      <div className="vrm-arr-panneau">
        <span className="vrm-arr-fond" aria-hidden="true"/>
        {/* Kops, c'est de la captation : ni robot ni fête — une ligne sobre (sa demande, 21 déc.). */}
        {vol.kops ? (
          <div className="vrm-arr-bulle" data-arr-kops="">
            <span className="vrm-arr-mot">{tr('arr.kops', { n: vol.n })}</span>
          </div>
        ) : (
          <div className="vrm-arr-bulle" data-arr-robot="">
            <Robot attitude="bien" taille={30}/>
            <span className="vrm-arr-mot">{tr(vol.direct ? 'arr.robot.direct' : 'arr.robot.retour', { n: vol.n })}</span>
          </div>
        )}
        <div className="vrm-arr-cartes" data-arr-cartes={String(vol.cartes.length)}>
          {vol.cartes.map((c) => <CarteVol key={c.k} c={c} Icon={Icon}/>)}
        </div>
        {reste > 0 ? <span className="vrm-arr-plus" data-arr-plus={String(reste)}>{tr('arr.plus', { n: reste })}</span> : null}
      </div>
    </div>
  );
}
